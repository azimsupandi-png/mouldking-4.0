"""Runs the functions of a UI test file and says, function by function, what failed. Used by the publish gate (tools/gate.py, release/README.md).

  python tests/ui/gate_ui.py --part 1/8                              these tests on this app
  python tests/ui/gate_ui.py --only t_b349_boxes --app /tmp/base     these tests on another copy of the app (a bug's test must fail on the build before)
  python tests/ui/gate_ui.py --old /tmp/base/tests/ui/test_ui.py     the build before's own tests, as they were, on this app: only those that were changed or removed since

A function that fails is run once more on its own, because slow GitHub machines now and then miss a moment; one that passes only then is
reported as shaky. --json FILE keeps the result. Exit code 0 = everything passed (after that second try)."""
import argparse, ast, asyncio, contextvars, json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE))
FILES = ('test_ui.py', 'test_bugs.py')


def load(path):
    """name -> source of the test with everything it uses in the file, the tests main() runs, and the source"""
    src = open(path, encoding='utf-8').read(); tree = ast.parse(src); defs = {}
    for n in tree.body:
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)): defs[n.name] = n
        elif isinstance(n, ast.Assign):
            for t in n.targets:
                if isinstance(t, ast.Name): defs[t.id] = n
        elif isinstance(n, ast.AugAssign) and isinstance(n.target, ast.Name): defs[n.target.id + '+'] = n
    uses = {k: {x.id for x in ast.walk(n) if isinstance(x, ast.Name) and x.id in defs} - {k} for k, n in defs.items()}
    text = {k: ast.unparse(n) for k, n in defs.items()}
    def whole(k):
        seen, todo = set(), [k]
        while todo:
            x = todo.pop()
            if x not in seen: seen.add(x); todo += uses[x]
        return '\n'.join(text[x] for x in sorted(seen))
    tests = [k for k in defs if k.startswith('t_')]
    listed = [x.id for x in ast.walk(defs['main']) if isinstance(x, ast.Name) and x.id.startswith('t_')] if 'main' in defs else tests
    return {k: whole(k) for k in tests}, list(dict.fromkeys(listed)), src


def changed(old, new):
    """tests the old file ran that the new files no longer hold, or hold in another form"""
    a, la, _ = load(old); b = {}
    for p in new:
        if os.path.exists(p): t, l, _ = load(p); b.update({k: t[k] for k in l if k in t})
    return [k for k in la if a.get(k) != b.get(k)]


def split(names, part, times):
    """parts of about the same length, the longest tests first"""
    k, n = map(int, part.split('/')); bins = [[0, []] for _ in range(n)]
    for t in sorted(names, key=lambda x: (-times.get(x, 20), x)):
        b = min(bins, key=lambda x: x[0]); b[0] += times.get(t, 20); b[1].append(t)
    return bins[k - 1][1]


async def reload(page, **k):
    """The test browser itself now and then forgets everything a page has kept when the page is loaded again (3 of 48 times on an empty page, without the app;
    seen in 376 and 377). A mark shows it: then what was kept is put back and the page is loaded once more. What the app forgets by itself is still found."""
    try: was = await page.evaluate("localStorage.setItem('gate_mark','1'),JSON.stringify(Object.assign({},localStorage))")
    except Exception: was = None
    await took(page)
    for i in range(3):
        r = await page.reload0(**k)
        if not was or await page.evaluate("s=>{if(localStorage.getItem('gate_mark')){localStorage.removeItem('gate_mark');return 1}localStorage.clear();s=JSON.parse(s);for(var k in s) localStorage.setItem(k,s[k]);return 0}", was): break
        print('the test browser forgot what the page had kept; loaded once more', flush=True)
    return r


RAN = set()  # where in app.js the functions start that ran in these tests: what no finger of the explorer reaches may still have a test of its own


async def took(page):
    """adds what this page has run so far"""
    c = getattr(page, 'cov0', None)
    if not c: return
    try:
        for s in (await asyncio.wait_for(c.send('Profiler.takePreciseCoverage'), 8))['result']:
            if s['url'].endswith('/app.js'): RAN.update(f['ranges'][0]['startOffset'] for f in s['functions'] if f['ranges'][0]['count'])
    except Exception: pass  # a page that was closed in the middle


def watch():
    """every page a test opens also says which functions of the app ran"""
    from playwright.async_api import BrowserContext, Page
    if hasattr(BrowserContext, 'new_page0'): return
    BrowserContext.new_page0, BrowserContext.close0 = BrowserContext.new_page, BrowserContext.close
    async def new_page(ctx, **k):
        p = await ctx.new_page0(**k)
        try: c = await ctx.new_cdp_session(p); await c.send('Profiler.enable'); await c.send('Profiler.startPreciseCoverage', {'callCount': False, 'detailed': False}); p.cov0 = c
        except Exception: pass
        return p
    async def close(ctx, **k):
        for p in ctx.pages: await took(p)
        return await ctx.close0(**k)
    BrowserContext.new_page, BrowserContext.close = new_page, close


async def run(jobs, app, par):
    """jobs: [(path of the test file, [names])] -> {name: {'t': seconds, 'ok': n, 'fail': [...]}}"""
    from playwright.async_api import async_playwright, Page
    if not hasattr(Page, 'reload0'): Page.reload0, Page.reload = Page.reload, reload
    out = {}; cur = contextvars.ContextVar('t')
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['MK6_CHROME'], 'args': ['--no-sandbox']} if os.environ.get('MK6_CHROME') else {}
        b = await p.chromium.launch(**kw); sem = asyncio.Semaphore(par); todo = []
        for path, names in jobs:
            src = load(path)[2].rsplit('asyncio.run(main())', 1)[0]
            g = {'__file__': os.path.join(app, 'tests', 'ui', os.path.basename(path)), '__name__': 'gate'}; exec(compile(src, path, 'exec'), g)
            def check(name, ok, info=''):
                r = out[cur.get()]; r['ok'] += bool(ok)
                if not ok: r['fail'].append([name, repr(info)[:400]])
            g['check'] = check; todo += [(n, g[n]) for n in names]
        async def one(n, f):
            async with sem:
                cur.set(n); out[n] = {'t': 0, 'ok': 0, 'fail': []}; t0 = time.time()
                try: await f(b)
                except Exception as e: out[n]['fail'].append([n + ' ran', str(e)[:400]])
                out[n]['t'] = round(time.time() - t0, 1)
                print(('ok   ' if not out[n]['fail'] else 'FAIL ') + '%-22s %5.1f s  %d checks' % (n, out[n]['t'], out[n]['ok'] + len(out[n]['fail'])) + ''.join('\n       %s -> %s' % tuple(x) for x in out[n]['fail']), flush=True)
        await asyncio.gather(*[asyncio.create_task(one(n, f)) for n, f in todo])
        for c in b.contexts:
            for q in c.pages: await took(q)
        await b.close()
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--app', default=REPO); ap.add_argument('--part'); ap.add_argument('--only'); ap.add_argument('--old'); ap.add_argument('--json'); ap.add_argument('--res', help='name of the result for the gate')
    a = ap.parse_args(); par = int(os.environ.get('MK6_PAR', '4')); new = [os.path.join(HERE, f) for f in FILES if os.path.exists(os.path.join(HERE, f))]
    if a.old:
        files = [a.old, os.path.join(os.path.dirname(a.old), 'test_bugs.py')]; jobs = [(f, changed(f, new)) for f in files if os.path.exists(f)]
    else: jobs = [(f, load(f)[1]) for f in new]
    if a.only:
        want = a.only.split(','); jobs = [(f, [n for n in names if n in want]) for f, names in jobs]; gone = set(want) - {n for _, l in jobs for n in l}
        if gone: sys.exit('no such test: ' + ', '.join(sorted(gone)))
    if a.part:
        tj = os.path.join(HERE, 'times.json'); mine = set(split([n for _, l in jobs for n in l], a.part, json.load(open(tj)) if os.path.exists(tj) else {}))
        jobs = [(f, [n for n in l if n in mine]) for f, l in jobs]
    if a.res: watch()
    r = asyncio.run(run(jobs, a.app, par)); bad = [n for n in r if r[n]['fail']]; shaky = []
    if bad:
        print('\nOnce more, one at a time: ' + ', '.join(bad)); s = asyncio.run(run([(f, [n for n in l if n in bad]) for f, l in jobs], a.app, 1))
        for n in bad:
            if s[n]['fail']: r[n] = s[n]
            else: shaky.append(n); s[n]['first'] = r[n]['fail']; r[n] = s[n]
        bad = [n for n in bad if n not in shaky]
    print('\n%d tests, %d checks; failed: %s; passed only at the second try: %s' % (len(r), sum(x['ok'] + len(x['fail']) for x in r.values()), ', '.join(bad) or 'none', ', '.join(shaky) or 'none'))
    if a.json: json.dump({'tests': r, 'failed': bad, 'shaky': shaky}, open(a.json, 'w'), indent=0)
    if a.res:
        sys.path.insert(0, os.path.join(REPO, 'tools')); import gate
        print('%d functions of the app ran in these tests' % len(RAN))
        gate.result(a.res, not bad, ran=sorted(RAN), checks=sum(x['ok'] for x in r.values()), shaky=shaky, times={n: x['t'] for n, x in r.items()}, faults=['%s: %s -> %s' % (n, y[0], y[1][:160]) for n in bad for y in r[n]['fail'][:4]])
    sys.exit(1 if bad else 0)


if __name__ == '__main__': main()

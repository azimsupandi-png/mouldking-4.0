#!/usr/bin/env python3
"""The publish gate of MK6 Console (release/README.md). .github/workflows/pre-release.yml runs these steps; none of them can be skipped.

  python3 tools/gate.py plan            does this build say what it changes, with the owner's yes, and does it keep every promise and test? (also before a push)
  python3 tools/gate.py base            tag of the build it is measured against: the last pre-release that the owner did not reject
  python3 tools/gate.py compare 3/12    its share of the side-by-side runs     (OLD=<build before>)
  python3 tools/gate.py bugproof        every bug fixed here has a test that fails on the build before (OLD=)
  python3 tools/gate.py oldtests        the build before's tests that were changed since, as they were (OLD=)
  python3 tools/gate.py audit A B       new faults in the check of every page: A = the build before, B = this one
  python3 tools/gate.py explore K/10     a finger that finds every control by itself (tests/ui/explore.py); what it never reached is added up in the verdict
  python3 tools/gate.py drive A B       ordinary driving on the emulator, same two
  python3 tools/gate.py pictures RUN    the pictures of the differences a run found, into /tmp/pictures
  python3 tools/gate.py verdict DIR     every result is there, green and about this very APK; writes the report
Exit code 0 = go on, 1 = refused."""
import base64, glob, hashlib, json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); sys.path.insert(0, 'tests/ui')
import gate_ui
UI_PARTS, CMP_PARTS, EXP_PARTS = 8, 12, 10
P3 = ['home,drive,models,settings,tpl,medit,m-ch,h-prob', 'h-help,h-wire,h-cal,h-wck,h-diag,h-hubs,d-rec,d-qa', 'd-seq,m-tilt,m-pad,s-disp,s-saf,s-snd,s-hub,s-vib,s-bat,s-abt,safety,backup']


def runs():
    """(size theme hub, pages, settings of the app, REST: this build with itself, Animations On next to Off or Auto; seconds it took, so that the parts are about equally long)"""
    r = [(x, p, '', '', t) for x in ('oppo dark mi', 'oppo dark off', 'oppo light mk', 'oppo dark lego', 'oppo light c1', 'redmi dark mk', 'redmi light mi', 'redmi dark c1', 'redmi light off', 'redmi light lego',
         'narrow dark mi', 'narrow light off', 'narrow dark lego') for p, t in zip(P3, (140, 90, 230))]
    r += [(x, '', '', '', 85) for x in ('oppo-side dark mi', 'oppo-side light lego', 'oppo-side dark off', 'redmi-side light mi', 'redmi-side dark mk', 'redmi-side dark c1', 'narrow-side dark mi', 'narrow-side light off')]
    r += [('hole dark mi', p, '', '', t) for p, t in zip(P3, (140, 90, 230))] + [('hole-side light mi', '', '', '', 85), ('hole-right dark mk', '', '', '', 85)]  # build 377: beside a front camera hole
    r += [('oppo dark mi', '', s, '', 390) for s in ('{"hc":true}', '{"cb":true,"font":"sys"}')] + [('oppo-side dark mi', '', '{"hc":true}', '', 105)]
    r += [(x, '', '', '1', 65 if 'side' in x else 230) for x in ('oppo dark mk', 'redmi light mi', 'narrow dark lego', 'oppo-side dark mi', 'redmi-side light off')] + [('oppo dark mi', 'home,drive,models,d-seq', '', 'auto', 60)]
    return r


def sh(*c): return subprocess.run(c, capture_output=True, text=True)
def show(ref, path):
    r = sh('git', 'show', ref + ':' + path); return r.stdout if r.returncode == 0 else None
def load(path, d): return json.load(open(path, encoding='utf-8')) if os.path.exists(path) else d
def build(): return int(open('BUILD').read())
def tags(): return sorted((int(m.group(1)), int(m.group(2)), t) for t in sh('git', 'tag').stdout.split() for m in [re.fullmatch(r'pre-(\d+)-r(\d+)', t)] if m)
def base():
    no = {int(k) for k in load('release/rejected.json', {})}; t = [x for x in tags() if x[0] < build() and x[0] not in no]
    if not t: sys.exit('no build to measure against: fetch the tags first (git fetch --tags)')
    return t[-1]


def changes(src):
    """the What's new list: [{'b': 367, 'items': [['fix', 'text'], ...]}, ...]"""
    js = r"""const s=require('fs').readFileSync(0,'utf8');const j=s.indexOf('[',s.indexOf('var CHANGES='));let d=0,k=j,q=null;for(;k<s.length;k++){const c=s[k];if(q){if(c==='\\')k++;else if(c===q)q=null;continue}
      if(c==="'"||c==='"'||c==='`'){q=c;continue}if(c==='[')d++;if(c===']'&&!--d)break}console.log(JSON.stringify(eval(s.slice(j,k+1))))"""
    r = subprocess.run(['node', '-e', js], input=src, capture_output=True, text=True)
    if r.returncode: sys.exit("What's new could not be read: " + r.stderr[-300:])
    return json.loads(r.stdout)


JS = 'app/src/main/js/09-extras.js'
def new_items(cur, b): return [(e['b'], k, t) for e in cur if b < e['b'] <= build() for k, t in e['items']]


def plan(quiet=False):
    """-> list of reasons to refuse"""
    bad = []; no = bad.append; B = build(); b, _, tag = base(); cur = changes(open(JS, encoding='utf-8').read()); old = changes(show(tag, JS)); pl = load('release/plan.json', None); bugs = load('release/bugs.json', [])
    if not pl: return ['release/plan.json is missing']
    if pl.get('build') != B: no('release/plan.json is for build %s, the file BUILD says %d' % (pl.get('build'), B))
    if not cur or cur[0]['b'] != B: no("the first entry of What's new is build %s, not %d" % (cur and cur[0]['b'], B))
    if not os.environ.get('TRIAL') and [t for t in tags() if t[0] >= B]: no('build %d is out already, or a higher one: raise BUILD' % B)
    # 1 only what the owner agreed to
    its = new_items(cur, b); used = set()
    for n, k, t in its:
        m = [i for i, x in enumerate(pl.get('items', [])) if x.get('news') and t.startswith(x['news'])]
        if not m: no("What's new of build %d says «%s», but release/plan.json has no yes of the owner for it" % (n, t[:90])); continue
        used.add(m[0]); x = pl['items'][m[0]]
        if len(x.get('yes', '')) < 12: no('«%s»: write the owner\'s own words and the day in "yes"' % t[:60])
        if k == 'fix':
            g = [y for y in bugs if y['id'] == x.get('bug')]
            if not g: no('«%s» is a fix: name its bug from release/bugs.json in "bug"' % t[:60])
            elif not b < g[0].get('fixed', 0) <= B: no('bug %s: "fixed" has to be the build that fixes it' % g[0]['id'])
    for i, x in enumerate(pl.get('items', [])):
        if i not in used: no("release/plan.json has «%s», which What's new does not say" % x.get('news', '?')[:80])
    # 2 every bug is a test, for good
    names, listed = set(), set()
    for f in gate_ui.FILES:
        p = os.path.join('tests/ui', f)
        if os.path.exists(p): t, l, _ = gate_ui.load(p); names |= set(t); listed |= set(l)
    if names - listed: no('tests that nothing runs: ' + ', '.join(sorted(names - listed)))
    for y in bugs:
        if not all(y.get(k) for k in ('id', 'said', 'cause', 'fixed', 'tests')): no('release/bugs.json: %s is not complete (id, said, cause, fixed, tests)' % y.get('id', y)); continue
        for t in y['tests']:
            if not (t in listed if t.startswith('t_') else os.path.exists(t.split()[0])): no('bug %s: its test %s is not there' % (y['id'], t))
    was = json.loads(show(tag, 'release/bugs.json') or '[]')
    for y in was:
        z = [x for x in bugs if x['id'] == y['id']]
        if not z or set(y['tests']) - set(z[0]['tests']): no('bug %s, or one of its tests, was taken out of release/bugs.json' % y['id'])
    # 3 no promise and no test goes without a yes
    gone = pl.get('retired', []); ok = lambda s: any(re.search(x['match'], s) and len(x.get('yes', '')) >= 12 for x in gone)
    now = {e['b']: e['items'] for e in cur}
    for e in old:
        for it in e['items']:
            if it not in now.get(e['b'], []) and not ok('news %d %s' % (e['b'], it[1])): no("What's new of build %d lost or changed «%s»" % (e['b'], it[1][:80]))
    for p in sh('git', 'ls-tree', '-r', '--name-only', tag, 'tests/jvm', 'tests/prog', 'tests/emu', 'tests/ui').stdout.split():
        if not os.path.exists(p) and not re.search(r'/(shot|probe|perf|what_moves|same_look|run_some)[\w.]*\.py$', p) and not ok('file ' + p): no('test file %s was removed' % p)
    # 4 differences that are meant
    for x in pl.get('looks', []):
        m = x.get('match', '')
        if not re.match(r'\^?\(?(LOOK|TAP|SCROLL|PARTS|DRIVE|AUDIT)', m) or re.search(m, m.lstrip('^(').split()[0].rstrip('|') + ' | zz | zz'): no('looks: «%s» allows too much. Start with LOOK, TAP, SCROLL, PARTS, DRIVE or AUDIT and name the page' % m)
        if not any(x.get('news') and i.get('news', '').startswith(x['news']) for i in pl.get('items', [])): no('looks: «%s» has to name the item of the plan ("news") that it belongs to' % m)
    if not quiet:
        print('build %d, measured against %s; %d promises, %d bugs on the list, %d differences meant' % (B, tag, len(its), len(bugs), len(pl.get('looks', []))))
        for x in bad: print('REFUSED: ' + x)
    return bad


def looks(*kinds):
    """the meant differences that start with one of these words: a check gets only its own"""
    return [x['match'] for x in load('release/plan.json', {}).get('looks', []) if set(re.findall('LOOK|TAP|SCROLL|PARTS|DRIVE|AUDIT', x['match'].split(' ')[0])) & set(kinds)]


def allow():  # compare.py reads the differences that are meant from here
    json.dump([{'match': m} for m in looks('LOOK', 'TAP', 'SCROLL', 'PARTS')], open('tests/ui/compare_allow.json', 'w'))


def compare(part):
    """A page that differs is opened once more in both builds: a clock or a live graph may be a moment apart once. What differs both times counts."""
    allow(); k, n = map(int, part.split('/')); bins = [[0, []] for _ in range(n)]
    for r in sorted(runs(), key=lambda x: -x[4]): m = min(bins, key=lambda x: x[0]); m[0] += r[4]; m[1].append(r)
    out = []; red = 0; once = []
    for spec, pages, prefs, twin, _ in bins[k - 1][1]:
        env = dict(os.environ, PAR='4', PREFS=prefs, REST=twin, MAXB=os.environ.get('MAXB') or ('8' if twin else '20' if prefs else '60'), OUT=os.environ.get('OUT', '/tmp/shots'))
        def go(p):
            r = subprocess.run([sys.executable, 'tests/ui/compare.py'] + spec.split() + ([p] if p else []), env=env, capture_output=True, text=True)
            d = re.search(r'^COMPARED \S+ (\d+) screens.*?(\d+) allowed', r.stdout, re.M); a = re.search(r'^ALL (.*)', r.stdout, re.M); return r, d, {(x, w) for x, ws in json.loads(a.group(1)) for w in ws} if d and a else None
        def dif(r): return [l for l in r.stdout.splitlines() if l.startswith('DIFF ')][:12]  # where on the screen, in pixels
        r, done, f1 = go(pages); what = ' '.join([spec, pages[:18], prefs, twin and 'Animations ' + {'1': 'Off', 'auto': 'Auto'}[twin]]).strip(); both = f1
        if f1:
            r, d2, f2 = go(','.join(sorted({re.split(r'[ >]', w)[0] for _, w in f1}))); both = f1 & f2 if f2 is not None else f1; once += ['%s: %s | %s' % (what, w, x[:120]) for x, w in sorted(f1 - both)]
        good = both is not None and not both; red += not good; kinds = {}
        for x, w in sorted(both or []): kinds.setdefault(x, []).append(w)
        print('%s %s: %s%s' % ('ok  ' if good else 'FAIL', what, done.group(0) if done else 'did not finish: ' + (r.stderr or r.stdout)[-600:], '; %d of %d differences again the second time' % (len(both), len(f1)) if f1 else ''), flush=True)
        if both: print('\n'.join('  %d x %s | first: %s' % (len(w), x[:200], w[0]) for x, w in list(kinds.items())[:40]) + '\n' + '\n'.join('  ' + l[:260] for l in dif(r)), flush=True)
        out.append({'run': what, 'ok': good, 'screens': int(done.group(1)) if done else 0, 'allowed': int(done.group(2)) if done else 0, 'faults': ['%d x %s | first: %s' % (len(w), x[:180], w[0]) for x, w in kinds.items()]})
    if once: print('Only once, so not counted:\n' + '\n'.join('  ' + x for x in once[:60]))
    shots = sorted(glob.glob(os.environ.get('OUT', '/tmp/shots') + '/*.jpg'), key=lambda f: ('allowed-' in f, f))[:14]
    for f in shots: print('SHOT %s %s' % (os.path.basename(f), base64.b64encode(open(f, 'rb').read()).decode()), flush=True)  # the log is the one place every session can read
    return result('compare-%d' % k, not red, runs=out, once=once[:100], screens=sum(x['screens'] for x in out))


def bugproof():
    """bugs fixed since the build before: their test must fail there, or on the build named in "seen" when a rejected build in between brought the bug.
    The emulator proves its own (tests/emu/gate.sh)."""
    b = base()[0]; bugs = [y for y in load('release/bugs.json', []) if y.get('fixed', 0) > b]; where = {}; r = {}; bad = []
    for y in bugs: where.setdefault(y['seen'] if y.get('seen', 0) > b else b, set()).update(t for t in y['tests'] if t.startswith('t_'))
    for n, ts in where.items():
        app = os.environ['OLD']
        if n != b:
            t = [x[2] for x in tags() if x[0] == n]; app = '/tmp/seen-%d' % n
            if not t: bad.append('build %d in "seen" was never published' % n); continue
            sh('git', 'worktree', 'add', app, t[-1])
        if ts:
            f = '/tmp/proof-%d.json' % n; print('on build %d:' % n, flush=True)
            subprocess.run([sys.executable, 'tests/ui/gate_ui.py', '--only', ','.join(sorted(ts)), '--app', app, '--json', f]); r[n] = load(f, {'tests': {}})['tests']
    for y in bugs:
        n = y['seen'] if y.get('seen', 0) > b else b; t = [x for x in y['tests'] if x.startswith('t_')]; red = [x for x in t if any(not m.endswith(' ran') for m, _ in r.get(n, {}).get(x, {}).get('fail', []))]
        if t and not red and not [x for x in y['tests'] if x.startswith('tests/emu')]: bad.append('%s: %s does not show the bug on build %d' % (y['id'], ', '.join(t), n))
        print(('proved on %d: ' % n if red else 'left to the emulator: ' if len(t) < len(y['tests']) else 'NOT PROVED: ') + y['id'], red)
    for x in bad: print('REFUSED: ' + x)
    return result('bugproof', not bad, bugs=[y['id'] for y in bugs], faults=bad)


def oldtests():
    """the build before's own tests, as they were: those that were changed or removed since still have to pass here, or carry a yes in "retired" (test t_name)"""
    o = os.path.join(os.environ['OLD'], 'tests/ui/test_ui.py'); new = [os.path.join('tests/ui', f) for f in gate_ui.FILES]; n = []
    for f in (o, o.replace('test_ui.py', 'test_bugs.py')):
        if os.path.exists(f): n += gate_ui.changed(f, new)
    n = [t for t in n if not any(re.search(x['match'], 'test ' + t) and len(x.get('yes', '')) >= 12 for x in load('release/plan.json', {}).get('retired', []))]
    print('%d tests changed or removed since %s: %s' % (len(n), base()[2], ', '.join(n) or 'none'))
    return subprocess.run([sys.executable, 'tests/ui/gate_ui.py', '--old', o, '--only', ','.join(n), '--res', 'oldtests']).returncode if n else result('oldtests', True)


def pictures(run, out='/tmp/pictures'):
    """the pictures of a run's differences, build before on the left, taken from its logs (needs gh)"""
    os.makedirs(out, exist_ok=True); R = 'repos/azimsupandi-png/mouldking-4.0/actions/'; ids = sh('gh', 'api', R + 'runs/%s/jobs?per_page=100' % run, '--jq', '.jobs[]|select(.name|test("compare"))|.id').stdout.split()
    for i in ids:
        for n, b in re.findall(r'SHOT (\S+) (\S+)', sh('gh', 'api', R + 'jobs/%s/logs' % i).stdout): open(os.path.join(out, n), 'wb').write(base64.b64decode(b))
    print(len(os.listdir(out)), 'pictures in', out); return 0


def seen(path): return open(path, encoding='utf-8', errors='replace').read()
def judge(name, a, c, kind, extra):
    """faults only this build has, less those that are meant"""
    al = looks(kind); fresh = [x for x in c if x not in a and not any(re.search(m, '%s | %s' % (kind, x)) for m in al)]; both = [x for x in c if x in a]
    for x in fresh: print('REFUSED: %s | %s' % (kind, x))
    for x in both: print('known, in the build before too: ' + x)
    return result(name, not fresh and not extra, faults=fresh + extra, known=both)


def audit(a, c):
    def f(p):
        o = []
        for l in re.findall(r'^AUD (.*)', seen(p), re.M):
            if re.search(r"over: \[[^\]]|errs: \[[^\]]|NO \+|FAILED|no menu|late: \[[^\]]", l): o.append(re.sub(r'@-?\d+--?\d+', '', l)[:260])
        return o
    n = len(re.findall(r'^AUD ', seen(c), re.M)); m = len(re.findall(r'^AUD ', seen(a), re.M)); short = [] if n >= m > 50 else ['only %d of %d checks were made' % (n, m)]
    for x in short: print('REFUSED: ' + x)
    return judge('audit-' + os.environ.get('AUD_LAY', 'all').split(',')[0], f(a), f(c), 'AUDIT', short)


def drive(a, c):
    """the USE lines of tests/emu/use368.py, without their times: which way the screen went, and which way the motor was driven"""
    def f(p):
        o = {}
        for l in re.findall(r'^USE (?!start|pad)(.*)', seen(p), re.M):
            m = re.match(r'(.*?) (\[\[\[.*)$', l)
            if not m: o[(l.split(' | ')[0] if l.startswith('Tilt drive') else l.split(' [')[0].split(' c0=')[0])] = re.sub(r'c0=-?\d+', '', l); continue
            try: d = json.loads(m.group(2))
            except ValueError: continue
            # the emulator needs 0.1 to 0.2 s to turn after the tilt page, in either build. With his yes (Dec 31: "Betulkan ujian tilt drive") the first 0.3 s are
            # left out, only while the motor stands still. The way of the screen after that, the motor and the end are compared as before
            if len(d[0]) > 1 and not d[0][0][2] and d[0][1][0] <= .3: d[0].pop(0)
            way = []; pw = []
            for _, side, v in d[0]:
                if not way or way[-1] != side: way.append(side)
                z = 1 if v > 20 else -1 if v < -20 else 0
                if z and z not in pw: pw.append(z)
            o[m.group(1)] = 'screen %s; motor %s; ends %s' % ('>'.join(way), pw or 'still', d[1:-1])
        return o
    def near(x, y):
        """a motor's power is read off a live sensor, 61 one time and 63 the next: the same if every one goes the same way and is at most 5 off"""
        n = [[int(v) for v in re.findall(r'=([+-]?\d+)%', t)] for t in (x, y)]; bare = [re.sub(r'=[+-]?\d+%', '=', t) for t in (x, y)]
        return bare[0] == bare[1] and all(abs(i - j) <= 5 and (i > 0) == (j > 0) and (i < 0) == (j < 0) for i, j in zip(*n))
    A, C = f(a), f(c); C = {k: A[k] if k.startswith('Tilt drive') and k in A and near(A[k], v) else v for k, v in C.items()}; lost = [] if len(C) >= len(A) > 5 else ['the drive did not finish: %d of %d parts' % (len(C), len(A))]
    if C.get('crash', '').endswith('True'): lost.append('the app crashed')
    for x in lost: print('REFUSED: ' + x)
    return judge('drive', ['%s | %s' % x for x in A.items()], ['%s | %s' % x for x in C.items()], 'DRIVE', lost)


def result(name, good, **more):
    os.makedirs('/tmp/res', exist_ok=True); json.dump(dict(name=name, ok=bool(good), apk=os.environ.get('APK_SHA', ''), key=json.loads(os.environ.get('KEYS') or '{}').get(name, ''), **more), open('/tmp/res/%s.json' % name, 'w'), ensure_ascii=False); return 0 if good else 1


def told(kind): return {i: x['why'] for x in load('release/explored.json', {}).get(kind, []) for i in x['items'] if len(x.get('why', '')) >= 12}


def explore(part):
    """The finger that nobody tells which buttons there are. A fault counts when a second walk over the same part finds it too, and it is not on release/explored.json"""
    import asyncio, explore as E; k, n = map(int, part.split('/')); known = told('faults'); secs = int(os.environ.get('SECS') or 240)
    R = asyncio.run(E.walk(ROOT, E.runs(k, n), secs)); bad, once = [], []
    odd = {(r['scope'], r['world'], r['size'], r['linked']): [f for f in r['faults'] if f not in known] for r in R}; T = {(r['scope'], r['world'], r['size'], r['linked']): r for r in asyncio.run(E.walk(ROOT, [w for w, f in odd.items() if f], secs))} if any(odd.values()) else {}
    for r in list(R):
        w = (r['scope'], r['world'], r['size'], r['linked'])
        for f in odd[w]: (bad if f in T[w]['faults'] else once).append('%s   [%s %s %s: %s]' % (f, *w[:3], r['faults'][f]))
    R += T.values()
    for f in bad: print('REFUSED: ' + f)
    for f in once: print('only once: ' + f)
    H = E.handlers(ROOT, R); F, M = E.unreached(ROOT, R); runs = [dict({a: r[a] for a in ('scope', 'world', 'size', 'presses', 'controls', 'left', 'lost', 'secs')}, windows=sorted(r['states'])) for r in R]
    return result('explore-%d' % k, not bad, faults=bad, once=once, walks=runs, reached=sorted({'%s %s' % (f, c) for f, c, z in H if z}), silent=['%s %s' % (f, w) for f, w in M], words={s: sorted({w for r in R for w in r['words'].get(s, [])}) for s in {s for r in R for s in r['words']}}, known=sorted({f for r in R for f in r['faults'] if f in known}))


def unexplored(R):
    """-> (what neither a finger nor a test of its own reached and nobody gave a reason for, how many controls the app has, how many a finger reached, how many only a test pressed, what has a reason)"""
    import explore as E; X = [x for n, x in R.items() if n.startswith('explore-')]
    al = ['%s %s' % (f, c) for f, c, _ in E.handlers(ROOT, [])]; got = {c for x in X for c in x.get('reached', [])}; why = told('controls'); tests = ''.join(open(f, encoding='utf-8').read() for f in glob.glob('tests/ui/test_*.py'))
    ran = {'%s %s' % (f, c) for f, c, z in E.handlers(ROOT, [{'cov': [(q, 0, '', 1) for n, x in R.items() if n.startswith('ui-') for q in x.get('ran', [])]}]) if z}; own = [c for c in al if c not in got and c in ran]; left = [c for c in al if c not in got and c not in ran]; mute = set.intersection(*[set(x.get('silent', [])) for x in X]) if X else set(); wm = told('messages')
    mute = [m for m in sorted(mute) if m.split(' says: ', 1)[-1].strip()[:28] not in tests]  # a message that a test reads word for word is tested
    bad = ['page never opened: ' + p for p in E.pages(ROOT, [w for x in X for w in x.get('walks', [])]) if p not in why] + ['neither a finger nor a test reached: ' + c for c in left if c not in why] + ['never seen: ' + m for m in mute if m not in wm] + ['no such button: %s %s' % z for z in E.ways(ROOT, [x for x in X]) if '(looked on' in z[1]]
    return bad, len(al), len(al) - len(left) - len(own), own, [(c, why[c]) for c in left if c in why] + [(m, wm[m]) for m in mute if m in wm]


NEED = ['plan', 'jvm', 'leak', 'programs', 'gaps', 'oldtests', 'bugproof', 'audit-oppo-port', 'audit-redmi-port', 'audit-narrow-port', 'turn', 'backup', 'drive', 'claude'] + ['ui-%d' % i for i in range(1, UI_PARTS + 1)] + ['compare-%d' % i for i in range(1, CMP_PARTS + 1)] + ['explore-%d' % i for i in range(1, EXP_PARTS + 1)]
NAMES = {'plan': 'Janji dan persetujuan', 'jvm': 'Protokol hub', 'leak': 'Kebocoran memori', 'programs': 'Program blok', 'gaps': 'Jarak pada setiap page', 'oldtests': 'Ujian build lama pada build ini', 'bugproof': 'Ujian bug terbukti gagal pada build lama',
         'audit': 'Semakan setiap page, setiap saiz', 'turn': 'Telefon diputar (emulator)', 'backup': 'Backup 3 MB (emulator)', 'drive': 'Memandu biasa (emulator)', 'claude': 'Ask Claude, salin dan tampal (emulator)', 'ui': 'Ujian UI', 'compare': 'Setiap page dibandingkan dengan build lama', 'explore': 'Jari yang mencari sendiri setiap kawalan'}


def verdict(d):
    B = build(); tag = base()[2]; apk = hashlib.sha256(open(os.environ['APK'], 'rb').read()).hexdigest() if os.environ.get('APK') else os.environ.get('APK_SHA', ''); R = {}
    import reuse; K = reuse.keys()  # worked out again here: a result counts only for the app and the check as they stand in this commit
    for f in glob.glob(d + '/**/*.json', recursive=True): x = json.load(open(f)); R[x.get('name')] = x  # keys.json has no name
    R.pop(None, None); why = []; groups = {}
    for n in NEED:
        x = R.get(n); g = re.sub(r'-.*', '', n); s = 'tiada hasil' if not x else 'APK lain' if x['apk'] != apk else 'kod semakan lain' if n != 'plan' and x.get('key') != K[n] else '' if x['ok'] else 'GAGAL'; groups.setdefault(g, []).append(s)
        if s: why += ['%s: %s' % (n, s)] + ['    ' + str(y) for r in [x or {}] for y in (r.get('faults') or [z for q in r.get('runs', []) if not q['ok'] for z in [q['run']] + q['faults'][:6]])[:30]]
    un, al, got, own, rest = unexplored(R)
    if un: why += ['belum pernah disentuh, tanpa sebab: %d' % len(un)] + ['    ' + u for u in un[:400]]
    pl = load('release/plan.json', {}); cur = changes(open(JS, encoding='utf-8').read()); shaky = [t for x in R.values() for t in x.get('shaky', [])]; known = sorted({k for x in R.values() for k in x.get('known', []) if 'audit' in x['name']})
    checks = sum(x.get('checks', 0) for n, x in R.items() if n.startswith('ui')); screens = sum(x.get('screens', 0) for x in R.values()); bug = [y for y in load('release/bugs.json', []) if y.get('fixed', 0) > base()[0]]
    o = ['**Build %d %s.** Diukur dengan %s.' % (B, 'DITOLAK' if why else 'lulus semua sekatan', tag), '', '## Janji build ini'] + ['- %s%s' % (t, ''.join(' (%s)' % x['yes'] for x in pl.get('items', []) if t.startswith(x['news']))) for _, _, t in new_items(cur, base()[0])]
    o += ['', '## Yang diuji'] + ['- %s %s%s' % ('❌' if any(s) else '✅', NAMES[g], {'ui': ': %d semakan' % checks, 'compare': ': %d skrin' % screens, 'explore': ': %d daripada %d kawalan dalam kod app disentuh jari, %d lagi hanya ditekan oleh ujiannya sendiri; %d sentuhan' % (got, al, len(own), sum(w['presses'] for x in R.values() for w in x.get('walks', [])))}.get(g, '')) for g, s in groups.items()]
    o += ['', '## Pepijat yang dibaiki, kini ujian kekal'] + ['- %s' % y['said'] for y in bug] if bug else []
    o += ['', '## Belum diuji'] + ['- ' + x for x in ['Hub sebenar, motor, servo dan sensor', 'Telefon sebenar: rasa sentuhan, getaran, Bluetooth, dan Android selain versi 11', 'Text size Small dan Large pada setiap page'] + pl.get('not_checked', [])]
    wy = {}
    for c, w in rest: wy.setdefault(w, []).append(c)
    o += ['- %s: %d' % (w, len(c)) for w, c in sorted(wy.items(), key=lambda z: -len(z[1]))]
    old = {}
    for n, x in R.items():
        if x.get('from'): old.setdefault((x['at'], x['from']), []).append(n)
    if old: o += ['', '## Sudah lulus pada APK yang sama, tidak diulang'] + ['- %s UTC, larian %s: %s' % (t[:16].replace('T', ' '), i, ', '.join(sorted(l))) for (t, i), l in sorted(old.items())]
    if known: o += ['', '## Kelemahan lama yang masih ada'] + ['- `%s`' % k for k in known]
    if shaky: o += ['', '## Lulus pada cubaan kedua sahaja', '- ' + ', '.join(sorted(shaky))]
    once = [y for x in R.values() for y in x.get('once', [])]
    if once: o += ['', '## Perbezaan yang muncul sekali sahaja, tidak pada semakan kedua', '```'] + once[:40] + ['```']
    if why: o += ['', '## Sebab ditolak', '```'] + why + ['```']
    t = '\n'.join(o) + '\n'; open('/tmp/report.md', 'w', encoding='utf-8').write(t); print(t)
    if os.environ.get('GITHUB_STEP_SUMMARY'): open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8').write(t)
    return 1 if why else 0


if __name__ == '__main__':
    a = sys.argv[1:] or ['plan']
    if a[0] == 'base': print(base()[2])
    elif a[0] == 'plan': bad = plan(); sys.exit(result('plan', not bad, faults=bad))
    elif a[0] == 'result': sys.exit(result(a[1], a[2] == '0', faults=[] if a[2] == '0' else ['exit code ' + a[2]]))
    else: sys.exit({'compare': compare, 'explore': explore, 'bugproof': bugproof, 'oldtests': oldtests, 'audit': audit, 'drive': drive, 'verdict': verdict, 'pictures': pictures}[a[0]](*a[1:]))

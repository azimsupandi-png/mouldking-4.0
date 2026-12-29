"""Light theme audit of the app as it is: every page, everything a tap on it opens (the crawl of tests/ui/compare.py, one app only),
the contrast of every word, field and icon, and every dark surface. Prints one JSON line per new finding and a small picture of where."""
import re, os, sys, json, asyncio, base64, io
H = os.path.dirname(os.path.abspath(__file__)); UI = os.path.join(H, '..', '..', 'tests', 'ui', 'compare.py')
sys.argv = ['compare.py'] + sys.argv[1:]
src = open(UI, encoding='utf-8').read(); i = src.rindex('asyncio.run(main())'); src = re.sub(r"(?m)^REC = .*$", "REC = [{'id': 'r%d' % k, 'name': n, 'at': 1766800000000, 'btn': k == 1, 'pts': [[0] + [0] * 18, [1500, 50] + [0] * 17, [3000, 50, -40] + [0] * 16, [4000] + [0] * 18]} for k, n in ((1, 'Garden lap'), (2, 'Crane lift'))]", src); i = src.rindex('asyncio.run(main())'); G = {'__file__': UI, '__name__': 'x'}; exec(src[:i], G)
AUD = open(os.path.join(H, 'audit.js'), encoding='utf-8').read(); CSS = os.environ.get('CSS'); CSS = open(CSS, encoding='utf-8').read() if CSS else ''
OUTD = os.environ.get('OUTD', '/tmp/out'); TAG = G['TAG']; found = {}; cnt = [0]; MB = int(os.environ.get('MAXB', '45')); MS = int(os.environ.get('MAXS', '6'))
async def look(pg, where):
    cnt[0] += 1; fresh = False
    for k, s, t, r, f, b in await pg.evaluate(AUD):
        q = (k, s, f if k[:4] != 'dark' else '', b)
        if q in found: found[q][4] += 1; continue
        found[q] = [where, t, r, f, 1]; fresh = True
    if fresh:
        fn = '%s_%03d.jpg' % (TAG, cnt[0]); 
        for q in found:
            if found[q][0] == where and len(found[q]) == 5: found[q].append(fn)
        await pg.screenshot(path=os.path.join(OUTD, fn), type='jpeg', quality=45)
async def run(b, v):
    step, page_to, start = G['step'], G['page_to'], G['start']; c, pg = await G['opn'](b, G['NEW']); P = [pg]
    async def st():
        await start(P)
        if CSS: await pg.add_style_tag(content=CSS)
    try:
        await st(); await page_to(P, v); await look(pg, v)
        for k in range(1, 12):
            m = await step(P, "()=>{const s=document.scrollingElement,y=s.scrollTop;s.scrollTop+=innerHeight*.7;return s.scrollTop!==y}", ms=200)
            if not m[0]: break
            await look(pg, v + ' scroll %d' % k)
        UNF = "()=>{document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true});scrollTo(0,0)}"
        await step(P, UNF); await look(pg, v + ' unfolded'); clean = await pg.evaluate(G['OVER'])
        can = (await step(P, '__can(false)', ms=50))[0]; IS = "([i,n])=>{const e=document.querySelector('[data-cmp=\"'+i+'\"]');return !!e&&__nm(e)===n}"
        async def fresh(): await st(); await page_to(P, v); await step(P, UNF, ms=100); await step(P, '__can(false)', ms=50)
        for i, nm in can[:MB]:
            w = v + ' > ' + nm
            if not await pg.evaluate(IS, [i, nm]): await fresh()
            r = (await step(P, G['CLICK'], i, 700))[0]
            if r != 1: continue
            if await pg.evaluate("document.documentElement.getAttribute('data-ui')") != 'light': await fresh(); continue
            await look(pg, w); over = await pg.evaluate(G['OVER']); sub = []
            if over != clean and over.split(' ')[0] == v: sub = (await step(P, '__can(true)', ms=50))[0]
            for j, n2 in sub[:MS]:
                if await pg.evaluate(G['OVER']) != over or not await pg.evaluate(IS, [j, n2]): await fresh(); await step(P, G['CLICK'], i, 700); await step(P, '__can(true)', ms=50)
                if (await step(P, G['CLICK'], j, 700))[0] == 1 and await pg.evaluate("document.documentElement.getAttribute('data-ui')") == 'light': await look(pg, w + ' > ' + n2)
            if sub or await pg.evaluate(G['OVER']) != clean: await fresh()
    except Exception as e: print('FAILED', TAG, v, str(e)[:300], flush=True)
    await c.close()
async def main():
    async with G['async_playwright']() as p:
        b = await p.chromium.launch(args=['--disable-lcd-text']); sem = asyncio.Semaphore(int(os.environ.get('PAR', '3')))
        async def one(v):
            async with sem: await run(b, v); print('done', TAG, v, cnt[0], flush=True)
        await asyncio.gather(*[one(v) for v in G['PAGES']]); await b.close()
    json.dump([[*k, *v] for k, v in found.items()], open(os.path.join(OUTD, TAG + '.json'), 'w'), indent=0); print('END', TAG, cnt[0], 'screens', len(found), 'kinds')
asyncio.run(main())

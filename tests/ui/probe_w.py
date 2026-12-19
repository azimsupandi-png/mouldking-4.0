"""Widget ideas (Azim, Dec 19): render each widget kind once on the landscape dashboard and take a picture of each."""
import asyncio, os, base64, json
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'probe'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'); os.makedirs(OUT, exist_ok=True)
KINDS = [{'k': 'l', 'c': 4}, {'k': 't', 'c': 0}, {'k': 'w', 'c': 0}, {'k': 'b', 'c': 0}, {'k': 'ps', 'c': 0}, {'k': 'rs', 'c': 0, 'd': 1},
         {'k': 'xf', 'c': 0, 'd': 1}, {'k': 'a', 'c': 0}, {'k': 'g', 'c': 0}, {'k': 'lv', 'c': 0}, {'k': 'dp', 'c': 0, 'd': 1}, {'k': 'n', 'c': 0}]
def shot(fn):
    t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
    for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 924, 'height': 413}, device_scale_factor=2)
        pg = await ctx.new_page()
        await pg.add_init_script(g['STUB'])
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        for i in range(0, len(KINDS), 4):
            items = []
            for j, it in enumerate(KINDS[i:i + 4]):
                q = dict(it, w=1); q['g'] = [j * 12, 0, 12, 10]; items.append(q)
            await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.ch[4].kind='light';__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", items)
            await pg.wait_for_timeout(1200)
            await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
            print('KINDS', json.dumps(await pg.evaluate("[...document.querySelectorAll('#boardGrid .dw')].map(e=>[e.dataset.k,e.className,[...e.children].map(c=>c.className||c.tagName).join(' | ')])")))
            fn = 'w-%d.png' % i; await pg.screenshot(path=os.path.join(OUT, fn)); shot(fn)
        await b.close()
asyncio.run(main2())

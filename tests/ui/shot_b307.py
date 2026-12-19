"""Build 307 pictures: Azim's landscape dashboard (like his screenshot) before/after at OPPO and Redmi sizes, plus portrait and 320 px."""
import asyncio, os, base64
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'probe'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = [{'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [12, 0, 6, 16]},
       {'k': 'j', 'c': 1, 'd': 0, 'm': 'axis', 'w': 1, 'g': [18, 0, 16, 16]}, {'k': 'a', 'c': 0, 's': 60, 'w': 1, 'g': [34, 0, 11, 8]},
       {'k': 't', 'c': 0, 'y': 'dir', 'w': 1, 'g': [34, 8, 11, 8]}, {'k': 'l', 'c': 4, 'w': 1, 'g': [45, 0, 6, 5]},
       {'k': 't', 'c': 0, 'y': 'latch', 'w': 1, 'g': [45, 5, 6, 5]}, {'k': 't', 'c': 0, 'y': 'latch', 'w': 1, 'g': [45, 10, 6, 5]},
       {'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 12, 6]}, {'k': 't', 'c': 0, 'y': 'led', 'w': 1, 'g': [45, 15, 6, 6]}]
def shot(fn):
    t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
    for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))
async def run(p, tag, vw, vh, dpr):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr)
    pg = await ctx.new_page()
    await pg.add_init_script(g['STUB'])
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.ch[4].kind='light';__t.C.ch[4].name='Lights';__t.C.ch[0].name='Drive';__t.C.ch[1].name='Steering';__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", LAY)
    await pg.wait_for_timeout(1800)
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
    await pg.screenshot(path=os.path.join(OUT, tag + '.png')); shot(tag + '.png')
    await b.close()
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        await run(p, 'oppo-landskap', 924, 413, 3)
        await run(p, 'redmi-landskap', 873, 393, 2.75)
        await run(p, 'oppo-potret', 413, 924, 3)
        await run(p, 'redmi-potret', 393, 873, 2.75)
        await run(p, 'sempit-320', 320, 700, 2)
asyncio.run(main2())

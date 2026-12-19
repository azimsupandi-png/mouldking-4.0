"""Azim, Dec 19: 'Swipe to other pairs' stopped working after 306. Try swipes on the Joystick, XY pad and D-pad cards
with mouse and with touch, at the header, at the empty card area and at the pair dots, and print what moved."""
import asyncio, os, json
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'probe'}
exec(compile(src, 'test_ui.py', 'exec'), g)
LAY = [{'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1, 'g': [0, 0, 12, 16]}, {'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'sw': 1, 'g': [18, 0, 16, 16]},
       {'k': 'dp', 'c': 0, 'd': 1, 'w': 1, 'sw': 1, 'g': [34, 0, 12, 12]}]
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for touch in (False, True):
          for VW, VH in ((924, 413), (413, 924)):
            ctx = await b.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=3, has_touch=touch, is_mobile=touch)
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.add_init_script(g['STUB'])
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=%s;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}" % ('true' if VW > VH else 'false'), LAY)
            await pg.wait_for_timeout(1500)
            cdp = await ctx.new_cdp_session(pg) if touch else None
            async def swipe(x0, y0, x1, y1):
                if touch:
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
                    for k in range(1, 7):
                        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * k / 6, 'y': y0 + (y1 - y0) * k / 6}]}); await pg.wait_for_timeout(16)
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                else:
                    await pg.mouse.move(x0, y0); await pg.mouse.down(); await pg.mouse.move(x1, y1, steps=6); await pg.mouse.up()
                await pg.wait_for_timeout(500)
            for kind in ('xy', 'j', 'dp'):
                info = await pg.evaluate("""(k)=>{const sel=k==='xy'?'svg.xwv':k==='j'?'.pad':'.dpbox';const w=[...document.querySelectorAll('#boardGrid .bdw')].find(e=>e.dataset.k===k);if(!w) return null;w.scrollIntoView({block:'center'});
                   const r=w.getBoundingClientRect(),h=w.querySelector('.bdw-h').getBoundingClientRect(),c=w.querySelector(sel).getBoundingClientRect(),d=w.querySelector('.dialdots');const dr=d?d.getBoundingClientRect():null;
                   const pts={head:[h.left+h.width*0.8,h.top+h.height/2]};
                   if(c.left-r.left>30) pts.leftgap=[r.left+(c.left-r.left)/2,r.top+r.height/2];
                   if(r.bottom-c.bottom>20) pts.below=[r.left+r.width/2,(c.bottom+r.bottom)/2];
                   if(dr) pts.dots=[dr.left+dr.width/2,dr.top+dr.height/2];
                   pts.inctl=[c.left+c.width*0.15,c.top+c.height*0.15];
                   const hit={};for(const n in pts){const e=document.elementFromPoint(pts[n][0],pts[n][1]);hit[n]=e?(e.tagName+'.'+(typeof e.className==='string'?e.className:(e.className.baseVal||''))).slice(0,40):null}
                   return {r:[r.left,r.top,r.width,r.height].map(Math.round),c:[c.left,c.top,c.width,c.height].map(Math.round),pts,hit,ta:getComputedStyle(w).touchAction}}""", kind)
                res = {}
                for n, (x, y) in (info or {}).get('pts', {}).items():
                    c0 = await pg.evaluate("(k)=>__t.C.board.find(x=>x.k===k).c", kind)
                    await swipe(x + 40, y, x - 40, y)
                    c1 = await pg.evaluate("(k)=>__t.C.board.find(x=>x.k===k).c", kind)
                    res[n] = '%s->%s' % (c0, c1)
                print('SW', 'touch' if touch else 'mouse', '%dx%d' % (VW, VH), kind, json.dumps(info), json.dumps(res))
            print('ERR', errs[:3])
            await ctx.close()
        await b.close()
asyncio.run(main2())

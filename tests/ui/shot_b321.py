"""Build 321 pictures: Hubs & names with the yellow + in the tab bar, at Azim's phone sizes. Prints PNGs as SHOT lines."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
ERRS = []

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: ERRS.append(nm + ': ' + str(e)))
            await pg.add_init_script(g['STUB'])
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(1200)
            await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
            print('CHECK', nm, await pg.evaluate("getComputedStyle(document.getElementById('tabPlus')).display"))
            await pg.screenshot(path=os.path.join(OUT, 'b321-hubs-%s.png' % nm), animations='disabled')
            await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b321-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

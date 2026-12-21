"""Build 323 pictures: Hubs & names card title with two Mi hubs, the Board header (Tilt drive + lock) and Tilt drive,
at Azim's phone sizes. Prints PNGs as SHOT lines."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2), 'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3)}
ERRS = []
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Xiaomi Hub',cfg:{layout:'board',dgv:2,hubs:[0,1,-1],hubT:[30,30,6],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},null],board:[{k:'j',c:0,d:2,m:'car',w:1,lbl:'Mi 4x4',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
HIDE = "document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})"

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: ERRS.append(nm + ': ' + str(e)))
            await pg.add_init_script(g['STUB'] + SEED)
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
            if nm.endswith('port'):
                await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(1000); await pg.evaluate(HIDE)
                print('CHECK', nm, 'title', await pg.evaluate("document.querySelector('.v2-hch h2').textContent"))
                await pg.locator('#hubCard').screenshot(path=os.path.join(OUT, 'b323-hubcard-%s.png' % nm), animations='disabled')
                await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1000); await pg.evaluate(HIDE)
                await pg.screenshot(path=os.path.join(OUT, 'b323-drive-%s.png' % nm), animations='disabled')
            else:
                await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1000)
            await pg.evaluate("var t=[...document.querySelectorAll('.mic-ib[data-mic=tilt]')].find(e=>e.offsetParent);t&&t.click()"); await pg.wait_for_timeout(600); await pg.evaluate(HIDE)
            print('CHECK', nm, 'tilt open', await pg.evaluate("!!document.getElementById('micTilt')"))
            await pg.screenshot(path=os.path.join(OUT, 'b323-tilt-%s.png' % nm), animations='disabled')
            await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b323-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

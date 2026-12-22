"""Build 328 sketch pictures (sketch/mi-328): three ways to show all three hubs in the top bar (A rings, B chips,
C a strip), next to the top bar as it is now, and the quick panel (pull the pill down) with three hubs, at Azim's
phone sizes. Prints PNGs as SHOT lines."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'mi-328', 'sk_328.js'), encoding='utf-8').read()
LAY = {'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3), 'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],misv:[{n:25},{n:-1},{n:25}],"
        "board:[{k:'j',c:0,c2:6,d:2,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,16,24]},{k:'j',c:12,c2:13,d:14,m:'axis',w:1,vh:'car',lbl:'C1 car',g:[16,0,16,24]}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]},{mi:1,mv:12350,bat:88,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[-1,0,-1]},"
      "{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
ERRS = []

async def page(b, W, H, D, opt):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI + ("window.__skOpt='%s';" % opt if opt else ''))
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1500)
    if opt: await pg.add_script_tag(content=SK)
    await pg.wait_for_timeout(600)
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    return ctx, pg

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            for opt in ('', 'A', 'B', 'C'):
                ctx, pg = await page(b, W, H, D, opt)
                print('PILL', nm, opt or 'now', await pg.evaluate("(function(){var p=document.getElementById('v2Pill');var r=p.getBoundingClientRect();return [Math.round(r.width),Math.round(r.right),innerWidth,p.getAttribute('data-st')]})()"))
                await pg.screenshot(path=os.path.join(OUT, 's328-top-%s-%s.png' % (opt or 'now', nm)), animations='disabled')
                await ctx.close()
            # the quick panel (hold the pill), as built for 328 (E-Stop always in view)
            ctx, pg = await page(b, W, H, D, '')
            r = await pg.evaluate("(function(){var p=document.getElementById('v2Pill').getBoundingClientRect();return [p.left+p.width/2,p.top+p.height/2]})()")
            await pg.mouse.move(r[0], r[1]); await pg.mouse.down(); await pg.wait_for_timeout(800); await pg.mouse.up(); await pg.wait_for_timeout(500)
            print('QS', nm, await pg.evaluate("(function(){var o=document.querySelector('.qs-in');if(!o) return null;var e=o.querySelector('.qs-es').getBoundingClientRect();return [[...o.querySelectorAll('.qs-hub i')].map(x=>x.textContent),Math.round(e.bottom),innerHeight,e.bottom<=innerHeight]})()"))
            await pg.screenshot(path=os.path.join(OUT, 's328-qs-%s.png' % nm), animations='disabled')
            await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('s328-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

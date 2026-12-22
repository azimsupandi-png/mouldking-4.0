"""Build 335 built pictures (no sketch: the app as built), same scenes as the sketch pictures (sketch/mi-335): Type chip "Mi Builder C1", the top pill naming the hub that failed, and
Connect hubs asking which row a found hub replaces, next to the app as it is (build 333), at Azim's phone sizes and
310 px. Prints PNGs as SHOT lines."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
PORT = {'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
LAND = {'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3)}
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
        "hubA:[{a:'CB:AC:19:F8:40:8A',n:'Mibot'},{a:'DA:DD:EF:76:24:33',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C'}],misv:[{n:19},{n:19},{n:19}],"
        "board:[{k:'j',c:0,c2:1,m:'axis',w:1,vh:'tank',g:[0,0,16,24]},{k:'j',c:6,c2:7,d:8,m:'axis',w:1,vh:'car',g:[16,0,16,24]},{k:'j',c:12,c2:13,d:14,m:'axis',w:1,vh:'custom',g:[32,0,16,24]}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[19,0,-1]},{mi:1,mv:12350,bat:88,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[19,0,-1]},"
      "{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[19,0,-1]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
DEVS = ("window.__devs=[{n:'Mibot',a:'C4:7F:51:00:00:0A',r:-47,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e',m:''},{n:'Mibot',a:'CB:AC:19:F8:40:8A',r:-55,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e',m:''},"
        "{n:'Mi_Builder_C1B',a:'F3:7F:0C:70:DB:EF',r:-61,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e',m:''}];")
ERRS = []

async def page(b, W, H, D):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI + DEVS)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    return ctx, pg

async def hide_toast(pg):
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")

async def sketch(pg, opt):
    if opt == 'err':
        await pg.evaluate("__t.store.prefs.relink=false;onHubState('connecting');onHubState('error:2')")
    if opt == 'conn':
        await pg.evaluate("[...document.querySelectorAll('#wizSheet .v2-ins li')].find(l=>/C4:7F/.test(l.textContent)).click()")
        await pg.evaluate("var a=document.querySelector('#wizSheet .wz-ask');a&&a.scrollIntoView({block:'center'})")
    await pg.wait_for_timeout(700)

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        # 1 Type chips (sub pages exist only upright)
        for nm, (W, H, D) in PORT.items():
            for go in ('h-hubs',):
                for opt in ('type',):
                    ctx, pg = await page(b, W, H, D)
                    await pg.evaluate("mk6Go('%s')" % go); await pg.wait_for_timeout(900)
                    if opt: await sketch(pg, opt)
                    await hide_toast(pg)
                    r = await pg.evaluate("(function(){var g=document.querySelector('.hchg[data-for=hubT2]');if(!g) return 'none';var c=g.closest('.hubc')||g;c.scrollIntoView({block:'center'});var r=g.getBoundingClientRect();return [Math.round(r.top),Math.round(r.height),g.offsetParent!==null,[...g.children].map(b=>b.textContent+(b.getAttribute('aria-checked')==='true'?'*':''))]})()")
                    print('TYPE', nm, go, opt or 'now', r)
                    await pg.wait_for_timeout(300)
                    await pg.screenshot(path=os.path.join(OUT, 'b335-type-%s-%s-%s.png' % (go, opt or 'now', nm)), animations='disabled')
                    await ctx.close()
        # 2 Bluetooth error in the top pill
        for nm, (W, H, D) in list(LAND.items()) + list(PORT.items()):
            for opt in ('err',):
                ctx, pg = await page(b, W, H, D)
                await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
                if opt: await sketch(pg, opt)
                else:
                    await pg.evaluate("onHubState('error')"); await pg.wait_for_timeout(500)
                    await pg.evaluate("var t=document.getElementById('toast');t.hidden=false")
                await pg.wait_for_timeout(500)
                print('ERR', nm, opt or 'now', await pg.evaluate("(function(){var p=document.getElementById('v2Pill');var r=p.getBoundingClientRect();return [Math.round(r.width),Math.round(r.right),innerWidth,p.querySelector('.ptx').textContent,[...p.querySelectorAll('.pring')].map(x=>x.getAttribute('data-st')),document.getElementById('toast').textContent.slice(0,60)]})()"))
                await pg.screenshot(path=os.path.join(OUT, 'b335-err-%s-%s.png' % (opt or 'now', nm)), animations='disabled')
                await ctx.close()
        # 3 Connect hubs: Find with all three rows taken
        for nm, (W, H, D) in PORT.items():
            for opt in ('conn',):
                ctx, pg = await page(b, W, H, D)
                await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(600)
                ok = await pg.evaluate("(function(){var b=document.getElementById('hubGo');if(!b) return false;b.click();return !!document.getElementById('wizSheet')})()")
                await pg.wait_for_timeout(400)
                await pg.evaluate("(function(){var bs=[...document.querySelectorAll('#wizSheet button')].filter(b=>/Find/.test(b.textContent));bs[0]&&bs[0].click()})()")
                await pg.wait_for_timeout(1600)
                if opt: await sketch(pg, opt)
                else: await pg.evaluate("var l=document.querySelector('#wizSheet .v2-ins');l&&l.scrollIntoView({block:'center'})")
                await hide_toast(pg); await pg.wait_for_timeout(400)
                print('CONN', nm, opt or 'now', ok, await pg.evaluate("[...document.querySelectorAll('#wizSheet .v2-ins li, #wizSheet .wz-ask button')].map(e=>e.textContent.slice(0,40))"))
                await pg.screenshot(path=os.path.join(OUT, 'b335-conn-%s-%s.png' % (opt or 'now', nm)), animations='disabled')
                await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b335-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

"""Build 325 pictures: Tilt setting with Motor C and D on a Mi Builder C1 as built, at Azim's phone sizes, and Hubs & names
with three Mi hubs (his photo). Prints PNGs as SHOT lines."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3), 'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'C1',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[31,6,6],"
        "hubA:[{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'},null,null],board:[{k:'j',c:0,d:4,m:'axis',w:1,vh:'car',c2:1,lbl:'C1 car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
HI = "window.__hi=[{mi:1,c1:1,mv:7400,bat:80,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,25]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};"
ERRS = []

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            for sk in (False,):
                ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
                pg = await ctx.new_page()
                pg.on('pageerror', lambda e: ERRS.append(nm + ': ' + str(e)))
                await pg.add_init_script(g['STUB'] + SEED + HI)
                await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
                await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
                await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(900)
                await pg.evaluate("var t=[...document.querySelectorAll('.mic-ib[data-mic=tilt]')].find(e=>e.offsetParent);t&&t.click()"); await pg.wait_for_timeout(500)
                await pg.evaluate("var gg=document.querySelector('.mic-gear');gg&&gg.click()"); await pg.wait_for_timeout(500)
                await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
                print('CHECK', nm, sk, await pg.evaluate("(function(){var o=document.getElementById('micTs');if(!o) return null;var W=innerWidth;return [[...o.querySelectorAll('.mic-seg')].length,[...o.querySelectorAll('button')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1)}).length,o.scrollHeight>o.clientHeight]})()"))
                await pg.screenshot(path=os.path.join(OUT, 'b325-tiltset-%s.png' % nm), animations='disabled')
                await ctx.close()
        # Hubs & names with three Mi hubs (two 01 and the C1 saved as 01 before 324), as in Azim's photo
        seed3 = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,30],"
                 "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],board:[{k:'j',c:0,d:1,m:'axis',w:1,vh:'car',c2:-1,lbl:'Mi car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
        for nm in ('redmi-port', 'oppo-port'):
            W, H, D = LAY[nm]
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: ERRS.append(nm + ': ' + str(e)))
            await pg.add_init_script(g['STUB'] + seed3 + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};")
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-hubs')"); await pg.wait_for_timeout(900)
            await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
            print('HUBS', nm, await pg.evaluate("[document.querySelector('.v2-hch h2').textContent,[...document.querySelectorAll('#hubSlots .v2-slot b')].map(e=>e.textContent)]"))
            await pg.screenshot(path=os.path.join(OUT, 'b325-hubs-%s.png' % nm), animations='disabled')
            await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b325-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

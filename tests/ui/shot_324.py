"""Build 324 sketch pictures (sketch/mi-324): Tilt drive with a gear button and Tilt setting page, the C1 row in Find hub
and the C1 test box, in the real app at Azim's phone sizes. Prints PNGs as SHOT lines."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'mi-324', 'sk_324.js'), encoding='utf-8').read()
LAY = {'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2), 'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3)}
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Xiaomi Hub',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[30,6,6],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],board:[{k:'j',c:0,d:2,m:'car',w:1,lbl:'Mi 4x4',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{mi:1,mv:12310,bat:86,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[120,0],sv:[25,0,25]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};"
      "window.MK6Bridge.scanStart=function(){};window.MK6Bridge.scanStop=function(){};"
      "window.MK6Bridge.scanResults=function(){return JSON.stringify({scanning:true,list:[{a:'C4:7F:51:00:00:09',n:'Mibot',r:-58,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B',r:-99,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e'}]})};")
HIDE = "document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})"
ERRS = []

async def page(b, nm, sk):
    W, H, D = LAY[nm]
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(nm + ': ' + str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(800)
    if sk: await pg.add_script_tag(content=SK)
    return ctx, pg

async def shot(pg, name, el=None):
    await pg.evaluate(HIDE); await pg.wait_for_timeout(200)
    p = os.path.join(OUT, name)
    if el: await pg.locator(el).first.screenshot(path=p, animations='disabled')
    else: await pg.screenshot(path=p, animations='disabled')

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm in LAY:
            for sk in (False, True):
                if not sk and nm not in ('redmi-land', 'redmi-port'): continue
                ctx, pg = await page(b, nm, sk)
                await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
                await pg.evaluate("var t=[...document.querySelectorAll('.mic-ib[data-mic=tilt]')].find(e=>e.offsetParent);t&&t.click()"); await pg.wait_for_timeout(700)
                print('CHECK', nm, sk, 'tilt', await pg.evaluate("[!!document.getElementById('micTilt'),!!document.querySelector('.sk-gear')]"))
                await shot(pg, 'b324-tilt-%s-%s.png' % ('sketch' if sk else 'now', nm))
                if sk:
                    await pg.evaluate("window.skTiltSet(false)"); await pg.wait_for_timeout(300)
                    await shot(pg, 'b324-tiltset-rover-%s.png' % nm)
                    if nm in ('redmi-land', 'redmi-port', 'narrow-port'):
                        await pg.evaluate("window.skTiltSet(true)"); await pg.wait_for_timeout(300)
                        await shot(pg, 'b324-tiltset-car-%s.png' % nm)
                await ctx.close()
        for nm in ('redmi-port', 'oppo-port', 'narrow-port'):
            ctx, pg = await page(b, nm, True)
            await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(900)
            await pg.evaluate("var b=[...document.querySelectorAll('#hAddr button')].find(e=>e.textContent==='Find hub');b&&b.click()"); await pg.wait_for_timeout(1600)
            print('CHECK', nm, 'find rows', await pg.evaluate("[...document.querySelectorAll('#hFindList li')].map(l=>l.textContent)"))
            if await pg.evaluate("!!document.querySelector('#hFindList li')"):
                await pg.evaluate("document.getElementById('hAddr').scrollIntoView({block:'center'})")
                await shot(pg, 'b324-c1find-%s.png' % nm, '#hAddr')
            await pg.evaluate("var b=[...document.querySelectorAll('#hAddr button')].find(e=>e.textContent==='Stop');b&&b.click()"); await pg.wait_for_timeout(400)
            ok = await pg.evaluate("!!document.querySelector('.sk-c1')")
            print('CHECK', nm, 'c1 box', ok)
            if ok:
                await pg.evaluate("document.querySelector('.sk-c1').scrollIntoView({block:'center'})")
                await shot(pg, 'b324-c1box-%s.png' % nm, '.sk-c1')
            await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b324-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

"""Build 280 widgets, pro style (Azim, Dec 18): sketches only. Takes the real build 294 app (checked out by the workflow into
$B294) and draws each of the 11 sketches in sketch/s280pro/sk280.js inside that same page, so left (now) and right (pro sketch)
use the app's own fonts, pictures and colours. Prints PNGs as SHOT lines. Not part of the tests, nothing goes in the APK."""
import asyncio, os, base64
B = os.environ['B294']
TU = os.path.join(B, 'tests', 'ui', 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
HERE = os.path.dirname(os.path.abspath(__file__))
SKD = os.path.join(HERE, '..', '..', 'sketch', 's280pro')
SK = open(os.path.join(SKD, 'icons.js'), encoding='utf-8').read() + open(os.path.join(SKD, 'sk280.js'), encoding='utf-8').read()
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
HIDE = "[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest(%s)) e.style.visibility='hidden'})"
SHOW = "[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})"
PF = "['','','','','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'hl',w:1},{k:'s',c:0,w:1},{k:'k',c:0,w:2,km:30}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:15,rssi:-90,dev:[46,47,48,0],spd:[1440,0,0,0],pos:[100,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0,al:[0,0,0,0],mv:6420,ma:860,tc:null,abs:[0,0,0,0]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hubRename=function(){return true};"
      "window.MK6Bridge.hallConfig=function(){};window.MK6Bridge.hallPos=function(){};window.MK6Bridge.remoteConnect=function(){};window.MK6Bridge.remoteState=function(){return JSON.stringify({st:1,bat:70})};"
      "window.MK6Bridge.sysVol=function(){return 60};window.MK6Bridge.setSysVol=function(){};")
ERRS = []

async def fresh(ctx):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(2400)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    return pg

async def full(pg, name):
    await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'screen')

async def el(pg, sel, name):
    await pg.wait_for_timeout(400)
    if not await pg.evaluate("s=>!!document.querySelector(s)", sel):
        print('missing', name, sel); return
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'start'})", sel); await pg.wait_for_timeout(200)
    await pg.evaluate(HIDE % repr(sel))
    try:
        await pg.locator(sel).first.screenshot(path=os.path.join(OUT, name), animations='disabled', timeout=8000); print(name, 'ok')
    except Exception as e:
        print(name, 'failed', str(e)[:120])
    await pg.evaluate(SHOW)

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        # now: build 294 as it is
        pg = await fresh(ctx)
        await full(pg, 'n280-home.png')                       # 1 battery on the top bar and the hub card
        await pg.wait_for_timeout(2500); await pg.evaluate("mk6Go('home');window.scrollTo(0,0)")
        await full(pg, 'n280-weak.png')                       # 11 weak signal
        await pg.evaluate("window.__hi[0].stall=[0,1,0,0];onHubEvent(0,'stall',1)"); await pg.wait_for_timeout(1300)
        await pg.evaluate("mk6Go('home');window.scrollTo(0,0)")
        await full(pg, 'n280-stall.png')                      # 3 stuck motor
        await pg.evaluate("window.__hi[0].stall=[0,0,0,0];document.querySelectorAll('.toast').forEach(e=>e.remove())")
        await pg.evaluate("if(__t.S.estop) document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1600)
        await full(pg, 'n280-wire.png')                       # 2 and 10 hub wiring
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)
        await pg.evaluate("var b=document.querySelector('#lgBox .lg-port');b&&b.click()"); await pg.wait_for_timeout(1200)
        await el(pg, '#lgBox', 'n280-lgbox.png')              # 4, 5, 8 LEGO hubs box
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1600)
        await el(pg, '#boardGrid', 'n280-board.png')          # 6 and 7 board
        await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(600)
        await pg.evaluate("onLegoRemote('state',1);var d=document.querySelector('#lgRemBox details');if(d) d.open=true"); await pg.wait_for_timeout(700)
        await el(pg, '#lgRemBox', 'n280-remote.png')          # 9 LEGO remote
        await pg.close()
        # pro sketches, drawn in the same page
        pg = await fresh(ctx)
        await pg.add_script_tag(content=SK)
        await pg.evaluate("(function(){var s=document.createElement('style');s.textContent=SK280.css;document.head.appendChild(s);"
                          "var w=document.createElement('div');w.id='skw';w.style.cssText='position:absolute;left:0;top:0;width:390px;z-index:2147483000';document.body.appendChild(w);"
                          "[...document.body.children].forEach(function(e){if(e!==w&&!/^(STYLE|SCRIPT|LINK)$/.test(e.tagName)) e.style.display='none'});window.scrollTo(0,0)})()")
        for n in range(1, 12):
            await pg.evaluate("n=>{document.getElementById('skw').innerHTML=SK280.html(n)}", n)
            await pg.wait_for_function("[...document.querySelectorAll('#skw img')].every(i=>i.complete)", timeout=8000)
            await pg.wait_for_timeout(250)
            await pg.locator('#sk%d' % n).screenshot(path=os.path.join(OUT, 'p280-%02d.png' % n), animations='disabled')
            bad = await pg.evaluate("[...document.querySelectorAll('#skw img')].filter(i=>!i.naturalWidth).map(i=>i.src)")
            print('p280-%02d' % n, 'ok', bad)
        print('errors:', ERRS)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not (n.startswith('n280-') or n.startswith('p280-')): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

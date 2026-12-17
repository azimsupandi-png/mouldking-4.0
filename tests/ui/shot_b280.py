"""Pictures of the real app (Playwright, fake Android bridge): build 280, live LEGO hub news.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
HIDE = "[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest(%s)) e.style.visibility='hidden'})"
PF = "['','','','','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'s',c:0,w:1},{k:'hl',w:1},{k:'k',c:0,w:2,km:30}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:15,rssi:-90,dev:[46,47,48,0],spd:[1440,0,0,0],pos:[100,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hubRename=function(){return true};"
      "window.MK6Bridge.hallConfig=function(){};window.MK6Bridge.remoteConnect=function(){};window.MK6Bridge.remoteState=function(){return JSON.stringify({st:1,bat:70})};")

async def shot(pg, sel, name, keep):
    await pg.wait_for_timeout(500)
    el = await pg.query_selector(sel)
    if not el:
        print('missing', sel); return
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'start'})", sel); await pg.wait_for_timeout(300)
    await pg.evaluate(HIDE % repr(keep))
    bx = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight]}", sel)
    print(name, 'box', [round(v) for v in bx])
    x, y = max(0, bx[0]), max(0, bx[1])
    w, h = min(bx[2], bx[4] - x), min(bx[3], bx[5] - y)
    if w < 2 or h < 2:
        print('empty', sel); return
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': x, 'y': y, 'width': w, 'height': h}, animations='disabled')
    await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})")

async def full(pg, name):
    await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    print(name, 'full')

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(g['STUB'] + SEED + HI)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
        await pg.wait_for_timeout(2200)
        # 1 + 2: Home with the battery on the top bar and the hub card, and the note naming the motors found
        await full(pg, 'b280-1-home-battery.png')
        await pg.wait_for_timeout(2500)
        # 3: alerts after 3 s of weak signal, a stuck motor and a tip-over
        await pg.evaluate("window.__hi[0].stall=[0,1,0,0];onHubEvent(0,'stall',1)"); await pg.wait_for_timeout(1300)
        await pg.evaluate("mk6Go('home');window.scrollTo(0,0)")
        await full(pg, 'b280-2-alerts.png')
        await pg.evaluate("window.__hi[0].stall=[0,0,0,0];window.__hi[0].tip=1;onHubEvent(0,'tip',-1)"); await pg.wait_for_timeout(1300)
        await full(pg, 'b280-3-tip-over.png')
        await pg.evaluate("window.__hi[0].tip=0;onHubEvent(0,'tipok',-1)"); await pg.wait_for_timeout(300)
        await pg.evaluate("if(__t.S.estop) document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
        # 4: Settings > Hubs: the LEGO hubs box
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1400)
        await pg.evaluate("var b=document.querySelector('#lgBox .lg-port');b&&b.click()"); await pg.wait_for_timeout(1300)
        await shot(pg, '#lgBox', 'b280-4-lego-hubs-box.png', '#lgBox')
        # 5: Hub wiring with the motors the hub reported
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1500)
        await shot(pg, '#wrHost', 'b280-5-wiring-auto.png', '#wrHost')
        # 6: board: tilt meter and km/h meter with the real speed
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
        await shot(pg, '#boardGrid', 'b280-6-board-tilt-kmh.png', '#boardGrid')
        # 7: Gamepad screen: LEGO remote section
        await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(500)
        await pg.evaluate("onLegoRemote('state',1);var d=document.querySelector('#lgRemBox details');if(d) d.open=true"); await pg.wait_for_timeout(600)
        await shot(pg, '#lgRemBox', 'b280-7-lego-remote.png', '#lgRemBox')
        print('errors:', pg.errors)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b280-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

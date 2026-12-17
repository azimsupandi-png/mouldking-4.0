"""Build 292: the 8 built features in the real app (Playwright, fake Android bridge), cropped like the sketch pictures
(sketch/b292/sk292.js) so the two can be put side by side. Prints the PNGs as SHOT lines. Not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'b292', 'sk292.js'), encoding='utf-8').read()
HIDE = "[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest(%s)) e.style.visibility='hidden'})"
SHOW = "[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})"
PF = "['lg_xl','lg_l','lg_xl','lg_cd','','','lg_m','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Excavator',cfg:{layout:'board',hubs:[0,1,-1],hubT:[24,22,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null],"
        "pf:" + PF + ",lg:{ds:1,mk:[{c:3,a:'wait'},{c:7,a:'slow'},{c:9,a:'rev'}]},ch:[{name:'Left track',lra:600,lrd:400,lend:2},{name:'Swing',labs:true},{name:'Right track'},{name:'Sensor'},{name:''},{name:''},{name:'Boom'}],board:[{k:'hl',w:1},{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:78,rssi:-60,dev:[47,46,47,37],spd:[0,0,0,0],pos:[0,12,0,null],stall:[0,0,0,0],btn:0,tilt:[3,-2],tip:0,sen:[null,null,null,[3,120]],"
      "al:[1,0,0,0],mv:8300,ma:860,tc:310,abs:[0,1,0,0],hd:0,ds:[1,3,1],fe:null},"
      "{lego:1,bat:70,rssi:-62,dev:[38,0],spd:[0,0],pos:[0,null],stall:[0,0],btn:0,al:[0,0,0,0],mv:8120,ma:120,tc:null,abs:[0,0]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallPos=function(){};window.MK6Bridge.hallConfig=function(){};window.MK6Bridge.hubFindEnds=function(){};")
TAP = "document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=%s]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"
ERRS = []

async def fresh(ctx):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    # the settings shown in the sketches: hub ramp 0.6 s / 0.4 s and Hold on A1, the motor's own mark on B1,
    # drive straight on, and three track markers (Blue wait, Yellow slow, Red reverse)
    await pg.evaluate("(function(){var C=__t.C;['Left track','Swing','Right track','Sensor'].forEach(function(n,k){C.ch[k].name=n});"
                      "C.ch[0].lra=600;C.ch[0].lrd=400;C.ch[0].lend=2;C.ch[1].labs=true;C.lg=C.lg||{};C.lg.ds=1;"
                      "C.lg.mk=[{c:3,a:'wait'},{c:7,a:'slow'},{c:9,a:'rev'}];__t.save()})()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    return pg

async def eshot(pg, sel, name):
    await pg.wait_for_timeout(400)
    if sel is None:
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'screen'); return
    n = await pg.evaluate("s=>document.querySelectorAll(s).length", sel)
    if not n:
        print('missing', name, sel); return
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'start'})", sel); await pg.wait_for_timeout(200)
    await pg.evaluate(HIDE % repr(sel))
    try:
        await pg.locator(sel).first.screenshot(path=os.path.join(OUT, name), animations='disabled', timeout=8000)
    except Exception as e:
        bx = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight]}", sel)
        print(name, 'element shot failed, clip', [round(v) for v in bx], str(e)[:80])
        x, y = max(0, bx[0]), max(0, bx[1]); w, h = min(bx[2], bx[4] - x), min(bx[3], bx[5] - y)
        if w > 0 and h > 0: await pg.screenshot(path=os.path.join(OUT, name), clip={'x': x, 'y': y, 'width': w, 'height': h}, animations='disabled')
        else: await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    await pg.evaluate(SHOW)
    print(name, 'ok')

async def channels(pg, servo=False):
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(1200)
    await pg.evaluate("(function(){[...document.querySelectorAll('article.ch')].forEach(function(a){a.id='sk'+a.querySelector('.tag').textContent})})()")
    for t in ['A1', 'B1']:
        await pg.evaluate("t=>{var a=document.getElementById('sk'+t);if(a) a.querySelector('details.adv').open=true}", t)
    if servo:
        await pg.evaluate("(function(){var m=document.querySelector('#skB1 .hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))})()"); await pg.wait_for_timeout(300)
        await pg.evaluate("onHallPos(0,1,12)"); await pg.wait_for_timeout(500)
    # the A1 pictures end at Smart motor mode (the rest of the settings are the same before and after)
    await pg.evaluate("(function(){var h=document.querySelector('#skA1 .hmbox'),n=h&&h.nextElementSibling;while(n){n.style.display='none';n=n.nextElementSibling}})()")
    print('cards', await pg.evaluate("[...document.querySelectorAll('article.ch')].map(a=>a.id+':'+!a.querySelector('.hmbox').hidden)"))

async def hubs(pg):
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        # 1 hub warnings, 5 readings, 6 drive straight: Settings, Hubs; then the warning message on Drive
        pg = await fresh(ctx); await hubs(pg)
        await eshot(pg, '#lgBox', 'b292-01a-real.png')
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
        await pg.evaluate("onHubEvent(0,'alert',1)"); await pg.wait_for_timeout(300)
        await eshot(pg, None, 'b292-01b-real.png')
        await pg.close()
        # 2 hub ramp and 10 when you let go (A1, Motor XL)
        pg = await fresh(ctx); await channels(pg)
        await eshot(pg, '#skA1 .adv-grid', 'b292-02-real.png')
        await pg.close()
        # 3 find ends (found both ends) and 4 the motor's own mark (B1, Motor L in servo mode)
        pg = await fresh(ctx); await channels(pg, True)
        await pg.evaluate("document.querySelector('#skB1 .hfe').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__hi[0].fe=[1,3,-92,88]"); await pg.wait_for_timeout(1600)
        await eshot(pg, '#skB1 .hmlim', 'b292-03-real.png')
        await eshot(pg, '#skB1 .hmbox', 'b292-04-real.png')
        await pg.close()
        # 9 track markers (D1, the colour & distance sensor)
        pg = await fresh(ctx); await channels(pg)
        await eshot(pg, '#skD1', 'b292-09-real.png')
        await pg.close()
        print('errors:', ERRS)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b292'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

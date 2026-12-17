"""Pictures of the real app (Playwright, fake Android bridge): build 282, the Tilt meter as a bubble level.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
PF = "['','','','','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'hl',w:2}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:82,rssi:-60,dev:[0,0,0,0],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")
CARD = "document.querySelector('#boardGrid .hlw').parentElement"

async def snap(pg, name):
    await pg.evaluate("(" + CARD + ").scrollIntoView({block:'center'})"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var r=(" + CARD + ").getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': r[0] - 6, 'y': r[1] - 6, 'width': r[2] + 12, 'height': r[3] + 12}, animations='disabled')
    print(name, [round(v) for v in r])

async def tilt(pg, x, y, n=6):
    # a few readings on the way, so the trail shows where the bubble came from
    for k in range(1, n + 1):
        await pg.evaluate("(function(x,y){window.__hi[0].tilt=[x,y]})(%.1f,%.1f)" % (x * k / n, y * k / n)); await pg.wait_for_timeout(260)
    await pg.wait_for_timeout(500)

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(g['STUB'] + SEED + HI)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.__hi[0].tilt=[0,0];mk6Go('drive')"); await pg.wait_for_timeout(800)
        await snap(pg, 'b282-0-no-hub.png')
        await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1500)
        await tilt(pg, 14, -6)
        await snap(pg, 'b282-1-leaning.png')
        await tilt(pg, 29, 9)
        await snap(pg, 'b282-2-near-stop.png')
        await pg.evaluate("document.querySelector('#boardGrid .hlw .hl-lv').click()"); await pg.wait_for_timeout(900)
        await snap(pg, 'b282-3-level-here.png')
        await pg.evaluate("document.querySelector('#boardGrid .hlw .hl-clr').click()"); await pg.wait_for_timeout(300)
        # drag the knob to 25 and hold it there for the picture
        await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw'),k=w.querySelector('.hl-knob'),sv=w.querySelector('svg').getBoundingClientRect(),s=sv.width/320,a=-Math.PI/4;"
                          "function ev(t,d){k.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:sv.left+(160+d*2.2*Math.cos(a))*s,clientY:sv.top+(108+d*2.2*Math.sin(a))*s,pointerId:7}))}"
                          "ev('pointerdown',35);ev('pointermove',30);ev('pointermove',25)})()"); await pg.wait_for_timeout(500)
        await snap(pg, 'b282-4-drag-stop.png')
        await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw'),k=w.querySelector('.hl-knob');k.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:0,clientY:0,pointerId:7}))})()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__hi[0].tip=1;onHubEvent(0,'tip',-1)"); await tilt(pg, 38, 12, 3)
        await snap(pg, 'b282-5-stopped.png')
        print('errors:', errs)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b282-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

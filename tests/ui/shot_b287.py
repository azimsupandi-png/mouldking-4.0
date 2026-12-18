"""Pictures of the real app (Playwright, fake Android bridge): build 287, LEGO Move Hub and the BOOST colour & distance sensor.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
HIDE = "[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest(%s)) e.style.visibility='hidden'})"
PF = "['','','lg_cd','lg_m','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'BOOST rover',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[25,6,6],hubA:[{a:'00:16:53:00:00:07',n:'LEGO Move Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35},board:[{k:'hl',w:1},{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:78,rssi:-58,dev:[39,39,37,38],spd:[0,0,0,0],pos:[0,0,null,0],stall:[0,0,0,0],btn:0,tilt:[12,-5],tip:0,sen:[null,null,[3,68],null]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")

async def shot(pg, sel, name, keep, full=False):
    await pg.wait_for_timeout(500)
    if full:
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'full'); return
    el = await pg.query_selector(sel)
    if not el:
        print('missing', sel); return
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'start'})", sel); await pg.wait_for_timeout(300)
    await pg.evaluate(HIDE % repr(keep))
    bx = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight]}", sel)
    print(name, 'box', [round(v) for v in bx])
    x, y = max(0, bx[0]), max(0, bx[1])
    w, h = min(bx[2], bx[4] - x), min(bx[3], bx[5] - y)
    if w <= 0 or h <= 0:
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'hidden, took the screen')
        await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})"); return
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': x, 'y': y, 'width': w, 'height': h}, animations='disabled')
    await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})")

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(g['STUB'] + SEED + HI)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
        await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
        await shot(pg, None, 'b287-1-drive-after-connect.png', None, True)
        # Hub wiring: Move Hub, sensor on C seeing blue, motor M on D, built-in motors A and B spinning
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1600)
        await shot(pg, '#wrHost', 'b287-2-wiring-blue.png', '#wrHost')
        await pg.evaluate("window.__hi[0].sen=[null,null,[9,40],null]"); await pg.wait_for_timeout(1200)
        await shot(pg, '#wrHost', 'b287-3-wiring-red.png', '#wrHost')
        await pg.evaluate("window.__hi[0].sen=[null,null,[255,234],null]"); await pg.wait_for_timeout(1200)
        await shot(pg, '#wrHost', 'b287-4-wiring-nothing.png', '#wrHost')
        # port cards (tap the sensor)
        await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=C]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(600)
        await shot(pg, '#wrPanel', 'b287-5-port-cards.png', '#wrPanel')
        # Settings, Hubs: the LEGO box with battery, ports, sensor reading and Move Hub tip-over stop
        await pg.evaluate("window.__hi[0].sen=[null,null,[3,68],null];mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)
        print('lgBox', await pg.evaluate("(function(){var b=document.getElementById('lgBox');return [b.hidden,b.innerHTML.length,document.documentElement.dataset.v]})()"))
        await shot(pg, '#lgBox', 'b287-6-settings-lego-box.png', '#lgBox')
        print('hub card title', await pg.evaluate("document.querySelector('.v2-hch h2').textContent"))
        # Drive: tilt meter reads the Move Hub
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
        await shot(pg, None, 'b287-7-drive-tilt.png', None, True)
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1200)
        print('view', await pg.evaluate("document.documentElement.dataset.v"))
        await shot(pg, None, 'b287-9-home.png', None, True)
        print('errors:', errs)
        await ctx.close()
        # Find hub list and hub type chips with a Move Hub nearby (no model hub connected)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page()
        await pg.add_init_script(g['STUB'])
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.__devs=[{a:'00:16:53:00:00:07',n:'LEGO Move Hub',r:-50,c:6,ago:40,m:'0397: 00 40 06 00 41 00',u:''},{a:'90:84:2B:00:00:01',n:'Technic Hub',r:-58,c:4,ago:60,m:'0397: 00 80 06 00 41 00',u:''}]")
        await pg.evaluate("mk6Go('h-hubs');document.getElementById('hubAdv').open=true;var t=document.getElementById('hubT0');t.value='25';t.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(1500)
        await shot(pg, '#hubAdv .hubcards', 'b287-8-find-hub.png', '#hubAdv')
        await ctx.close()
        # build 288: the sensor on a Technic hub and a City hub, and the sensor settings
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        PF2 = "['lg_m','lg_cd','','','','','lg_cd','lg_m','','','','','','','','','','']"
        seed2 = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                 "{id:'m1',name:'Sensor test',cfg:{layout:'board',hubs:[0,1,-1],hubT:[24,22,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null],"
                 "pf:" + PF2 + ",lg:{guard:true,tip:0,sd:50,sc:9,sa:'estop'},board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
        hi2 = ("window.__hi=[{lego:1,bat:80,rssi:-60,dev:[38,37,0,0],spd:[0,0,0,0],pos:[0,null,0,0],stall:[0,0,0,0],btn:0,tilt:[0,0],tip:0,sen:[null,[3,120],null,null]},"
               "{lego:1,bat:70,rssi:-62,dev:[37,38],spd:[0,0],pos:[null,0],stall:[0,0],btn:0,sen:[[6,null],null]}];"
               "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")
        await pg.add_init_script(g['STUB'] + seed2 + hi2)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
        await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(800)
        await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[0]&&t[0].click()"); await pg.wait_for_timeout(1400)
        await shot(pg, '#wrHost', 'b288-1-wiring-technic-sensor.png', '#wrHost')
        await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[1]&&t[1].click()"); await pg.wait_for_timeout(1400)
        await shot(pg, '#wrHost', 'b288-2-wiring-city-sensor.png', '#wrHost')
        await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=A]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(800)
        await shot(pg, '#wrPanel', 'b288-3-sensor-port-settings.png', '#wrPanel')
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)
        await shot(pg, '#lgBox', 'b288-4-settings-lego-box.png', '#lgBox')
        # something comes 4 cm close to the Technic hub's sensor: E-Stop and a note
        await pg.evaluate("mk6Go('drive');window.__hi[0].sen=[null,[3,40],null,null]"); await pg.wait_for_timeout(1500)
        await shot(pg, None, 'b289-1-estop-banner-sensor.png', None, True)
        print('estop', await pg.evaluate("__t.S.estop"), await pg.evaluate("document.getElementById('toast').textContent"))
        print('errors 288:', errs)
        await ctx.close()
        # build 290: Azim's model (Technic: XL, L, XL, sensor on D; City: motor M on A); cables into the back of each part,
        # and the sensor's settings on its card in Channels & motors
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        PF3 = "['lg_xl','lg_l','lg_xl','lg_cd','','','lg_m','','','','','','','','','','','']"
        seed3 = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                 "{id:'m1',name:'Excavator',cfg:{layout:'board',hubs:[0,1,-1],hubT:[24,22,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null],"
                 "pf:" + PF3 + ",ch:[{name:'Left track'},{name:'Right track'},{name:'Boom'},{name:'Bucket'}],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
        hi3 = ("window.__hi=[{lego:1,bat:80,rssi:-60,dev:[47,46,47,37],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[0,0],tip:0,sen:[null,null,null,[3,120]]},"
               "{lego:1,bat:70,rssi:-62,dev:[38,0],spd:[0,0],pos:[0,null],stall:[0,0],btn:0}];"
               "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")
        await pg.add_init_script(g['STUB'] + seed3 + hi3)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
        await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
        print('pf 290', await pg.evaluate("__t.C.pf.slice(0,8)"))
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(800)
        await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[0]&&t[0].click()"); await pg.wait_for_timeout(1400)
        await shot(pg, '#wrHost', 'b290-1-wiring-technic-cables.png', '#wrHost')
        await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[1]&&t[1].click()"); await pg.wait_for_timeout(1400)
        await shot(pg, '#wrHost', 'b290-2-wiring-city-cable.png', '#wrHost')
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(1200)
        await pg.evaluate("(function(){var a=[...document.querySelectorAll('article.ch')].find(x=>x.querySelector('.tag').textContent==='D1');if(a) a.id='shotD1'})()")
        await shot(pg, '#shotD1', 'b290-3-channel-card-sensor.png', '#shotD1')
        print('errors 290:', errs)
        await ctx.close()
        # build 291: Azim's one-hub model, not connected (as in his picture): set 5 cm in Hub wiring after the channel cards
        # were built, then the D card in Channels & motors; then the tilt meter not connected and connected
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        PF4 = "['lg_xl','','lg_xl','lg_cd','','','','','','','','','','','','','','']"
        seed4 = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                 "{id:'m1',name:'Excavator',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
                 "pf:" + PF4 + ",ch:[{name:'Left track'},{name:'Right track'},{name:'Boom'},{name:'Bucket'}],board:[{k:'hl',w:1},{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
        hi4 = ("window.__hi=[{lego:1,bat:99,rssi:-60,dev:[47,0,47,37],spd:[0,0,0,0],pos:[0,null,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0,sen:[null,null,null,[255,180]]}];"
               "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")
        await pg.add_init_script(g['STUB'] + seed4 + hi4)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(1000)
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1400)
        await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=D]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(700)
        await pg.evaluate("(function(){var s=[...document.querySelectorAll('#wrPanel .wr-sen select')].find(x=>x.getAttribute('aria-label')==='Stop when closer than');s.value='50';s.dispatchEvent(new Event('change'));s.blur()})()"); await pg.wait_for_timeout(600)
        await shot(pg, '#wrPanel', 'b291-1-wiring-D-5cm.png', '#wrPanel')
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(900)
        await pg.evaluate("(function(){var a=[...document.querySelectorAll('article.ch')].find(x=>x.querySelector('.tag').textContent==='D');if(a) a.id='shotD'})()")
        print('D card', await pg.evaluate("(function(){var a=document.getElementById('shotD');return a?[...a.querySelectorAll('.ch-sen select')].map(x=>x.value):null})()"))
        await shot(pg, '#shotD', 'b291-2-channels-D-5cm.png', '#shotD')
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
        await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw');if(w) w.parentElement.id='shotHL'})()")
        await pg.evaluate("document.querySelector('#boardGrid .hlw svg').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await pg.wait_for_timeout(300)
        print('tilt off', await pg.evaluate("[document.querySelector('#boardGrid .hlw small').textContent,document.getElementById('toast').textContent]"))
        await shot(pg, None, 'b291-3-tilt-not-connected.png', None, True)
        await pg.evaluate("document.querySelector('#bdNoHub .bl-x').click();document.querySelector('#boardGrid .hlw svg').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await pg.wait_for_timeout(400)
        await shot(pg, None, 'b291-3b-tilt-not-connected-closed.png', None, True)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2400)
        await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw');if(w) w.parentElement.id='shotHL'})()")
        print('tilt on', await pg.evaluate("[document.querySelector('#boardGrid .hlw small').textContent,document.querySelector('#boardGrid .hlw b').textContent]"))
        await shot(pg, '#shotHL', 'b291-4-tilt-connected.png', '#shotHL')
        print('errors 291:', errs)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b291'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

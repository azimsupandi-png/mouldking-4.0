"""Pictures of the real app (Playwright, fake Android bridge): build 284, machine icons and the backhoe on the tilt meter.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
PF = "['','','','','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Backhoe',cfg:{icon:'backhoe',layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'hl',w:2},{k:'s',c:0,w:1},{k:'s',c:1,w:1}]}},"
        "{id:'m2',name:'Excavator',cfg:{icon:'exc',layout:'board',board:[{k:'s',c:0,w:1}]}},"
        "{id:'m3',name:'Roller',cfg:{icon:'roller',layout:'board',board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:62,rssi:-60,dev:[46,47,48,0],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")

async def shot(pg, sel, name, full=False):
    await pg.wait_for_timeout(600)
    if full:
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'full'); return
    el = await pg.query_selector(sel)
    if not el: print('missing', sel); return
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center'})", sel); await pg.wait_for_timeout(400)
    r = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]}", sel)
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': max(0, r[0] - 6), 'y': max(0, r[1] - 6), 'width': r[2] + 12, 'height': r[3] + 12}, animations='disabled')
    print(name, [round(v) for v in r])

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
        # 1: Drive board: the tilt meter with the backhoe in place of the bubble, and the model chip with its picture
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
        await shot(pg, '', 'b284-1-drive.png', True)
        await shot(pg, '#boardGrid .hlw', 'b284-2-tilt-backhoe.png')
        # 3: near the stop: amber halo, front lean tips the machine
        await pg.evaluate("window.__hi[0].tilt=[22,20]"); await pg.wait_for_timeout(1600)
        await shot(pg, '#boardGrid .hlw', 'b284-3-tilt-warn.png')
        await pg.evaluate("window.__hi[0].tilt=[14,-6]")
        # 4: My models: the machine badge on each card
        await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(900)
        await shot(pg, '', 'b284-4-models.png', True)
        # 5: model settings, Icon & photo with the five machines
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(900)
        await shot(pg, '#mIcons', 'b284-5-icon-picker.png')
        # 6: Home with the model knob
        await pg.evaluate("mk6Go('home');window.scrollTo(0,0)"); await pg.wait_for_timeout(900)
        await shot(pg, '', 'b284-6-home.png', True)
        print('errors:', pg.errors)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b284-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

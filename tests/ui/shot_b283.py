"""Pictures of the real app (Playwright, fake Android bridge): build 283, the Tilt meter bubble level filling its card.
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
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:BOARD}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:82,rssi:-60,dev:[0,0,0,0],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")
CARD = "document.querySelector('#boardGrid .hlw').parentElement"

async def snap(pg, name, full=False):
    await pg.evaluate("(" + CARD + ").scrollIntoView({block:'center'})"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var r=(" + CARD + ").getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
    if full:
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'full'); return
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': r[0] - 6, 'y': r[1] - 6, 'width': r[2] + 12, 'height': r[3] + 12}, animations='disabled')
    print(name, [round(v) for v in r])

async def tilt(pg, x, y, n=6):
    # a few readings on the way, so the trail shows where the bubble came from
    for k in range(1, n + 1):
        await pg.evaluate("(function(x,y){window.__hi[0].tilt=[x,y]})(%.1f,%.1f)" % (x * k / n, y * k / n)); await pg.wait_for_timeout(260)
    await pg.wait_for_timeout(500)

async def one(p, vp, dsf, board, shots):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport=vp, device_scale_factor=dsf)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED.replace('BOARD', board) + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.__hi[0].tilt=[0,0];window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1500)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    await tilt(pg, 29, 9)
    for name, full in shots:
        await snap(pg, name, full)
    r = await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw'),c=w.parentElement.getBoundingClientRect(),g=w.querySelector('.hl-gl').getBoundingClientRect();return [w.classList.contains('col'),Math.round(g.height),Math.round(c.width),Math.round(c.height)]})()")
    print('size [col, level px, card w, card h]:', r)
    print('errors:', errs)
    await ctx.close(); await b.close()

async def main():
    async with g['async_playwright']() as p:
        await one(p, {'width': 915, 'height': 412}, 3, "[{k:'k',c:3,w:1},{k:'hl',w:1},{k:'k',c:2,w:1},{k:'k',c:0,w:1},{k:'k',c:1,w:1}]",
                  [('b283-1-landscape-screen.png', True), ('b283-2-landscape-card.png', False)])
        await one(p, {'width': 390, 'height': 844}, 3, "[{k:'hl',w:1},{k:'k',c:0,w:1}]", [('b283-3-portrait-half.png', False)])
        await one(p, {'width': 390, 'height': 844}, 3, "[{k:'hl',w:2}]", [('b283-4-portrait-full.png', False)])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b283'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

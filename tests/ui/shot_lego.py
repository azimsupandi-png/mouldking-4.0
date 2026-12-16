"""Pictures of the real app (Playwright, fake Android bridge): LEGO Powered Up / Control+ hubs of build 277.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
HIDE = "[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest(%s)) e.style.visibility='hidden'})"
PF = "['lg_l','lg_xl','lg_m','lg_xl','','','lg_m','lg_l','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Technic car',cfg:{layout:'board',hubs:[0,1,-1],hubT:[24,22,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null],"
        "pf:" + PF + ",board:[{k:'s',c:0,w:1}]}},{id:'m2',name:'City train',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[22,6,6],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")

async def shot(pg, sel, name, keep):
    await pg.wait_for_timeout(500)
    el = await pg.query_selector(sel)
    if not el:
        print('missing', sel); return
    # the page has live parts (Find hub list), so take the picture of the area without waiting for the element to keep still
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'start'})", sel); await pg.wait_for_timeout(300)
    await pg.evaluate(HIDE % repr(keep))
    bx = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight]}", sel)
    print(name, 'box', [round(v) for v in bx])
    x, y = max(0, bx[0]), max(0, bx[1])
    w, h = min(bx[2], bx[4] - x), min(bx[3], bx[5] - y)
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': x, 'y': y, 'width': w, 'height': h}, animations='disabled')
    await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})")

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(g['STUB'] + SEED)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        # Hub wiring: LEGO Technic hub with the LEGO motors (hub connected, so its button glows blue)
        await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(1200)
        await shot(pg, '#wrHost', 'lego-1-wiring-technic.png', '#wrHost')
        # the second hub of the model: LEGO City hub
        print('hub tabs:', await pg.evaluate("[...document.querySelectorAll('#wrTabs button')].map(b=>b.textContent)"))
        await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[1]&&t[1].click()"); await pg.wait_for_timeout(1200)
        await shot(pg, '#wrHost', 'lego-2-wiring-city.png', '#wrHost')
        await pg.evaluate("document.getElementById('hubConn').click()"); await pg.wait_for_timeout(400)
        # Settings, Hubs: hub types and Find hub with LEGO hubs nearby
        await pg.evaluate("window.__devs=[{a:'90:84:2B:00:00:01',n:'Technic Hub',r:-48,c:6,ago:40,m:'0397: 00 80 06 00 41 00',u:''},{a:'90:84:2B:00:00:02',n:'HUB NO.4',r:-55,c:4,ago:60,m:'0397: 00 41 07 00 41 00',u:''}]")
        await pg.evaluate("mk6Go('h-hubs');document.getElementById('hubAdv').open=true"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(1500)
        await shot(pg, '#hubAdv .hubcards', 'lego-3-settings-find-hub.png', '#hubAdv')
        await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(300)
        # Connect sheet with the hub type list
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300)
        await pg.evaluate("var h=document.getElementById('hubGo');h&&!h.hidden&&h.click()"); await pg.wait_for_timeout(600)
        await shot(pg, '#wizSheet', 'lego-4-connect-sheet.png', '#wizSheet')
        await pg.evaluate("var x=document.getElementById('wizSheet');x&&x.close&&x.open&&x.close()"); await pg.wait_for_timeout(300)
        # Channels & motors: the longer power slider
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('mCh').click()"); await pg.wait_for_timeout(600)
        await shot(pg, '#chCard', 'lego-5-channel-slider.png', '#chCard')
        # Models: the model in use wears the red metal ring
        await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(700)
        await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{if(!e.children.length&&/Hold a model for Pin/.test(e.textContent)){var p=e;while(p.parentElement&&p.parentElement.id!=='mList'&&getComputedStyle(p).position==='static') p=p.parentElement;p.style.display='none'}})")
        await shot(pg, '#mList', 'lego-6-models-red-ring.png', '#mList')
        print('errors:', pg.errors)
        await ctx.close(); await b.close()
    print(sorted(os.listdir(OUT)))
    import base64
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('lego-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

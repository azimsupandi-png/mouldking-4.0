"""Build 260 pictures from the real app (Azim's picks 1-7 after build 259).
Before = build 259 (_before.html + _before_app.js) where the screen existed, after = this branch.
Run: python tests/ui/shot_b260.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b251 import STUB
from shot_b252 import HTML

ASSETS = os.path.dirname(HTML)
BEFORE = os.path.join(ASSETS, '_before.html')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/b260')
APPINFO = "window.MK6Bridge.appInfo=function(){return JSON.stringify({name:'1.4',build:260,date:'',label:'MK6 Widgets',upd:false})};"
CH = ("ch:[{name:'Left track'},{name:'Right track'},{name:'Boom'},{name:'Turret'},{name:'Arm'},{name:'Bucket'},"
      "{name:'Winch'},{name:'Swing'},{name:'Lights',kind:'light'},{name:'Outrigger'},{name:'Hook'},{name:'Cab'}]")
BOARD = "[{k:'f',c:0,w:2},{k:'wn',c:6,w:2,r:40,ps:[10,null,60]},{k:'sw',c:7,w:2,a:20,ps:[0,45,null]},{k:'s',c:2,w:1},{k:'s',c:3,w:1}]"
PAD = "pad:{on:true,map:{0:'q:1:0',1:'q:1:2',2:'cz',3:'md',12:'f2',13:'r2'},mt:{12:'s25',13:'s25'}}"
PAD2 = "pad2:{on:true,map:{0:'f9',1:'r9',2:'l8'}}"


def seed(cfg):
    return ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Mobile crane',cfg:{layout:'board',limit:100,ramp:0,%s}}],"
            "prefs:{seen:true,wn:999,tour:true}}))})();") % cfg


SIX = "hubs:[0,1,2,0,1,2],hubT:[6,6,6,4,4,4],hubNames:['Chassis','Crane','Cab','Outriggers','Hook','Lights'],hubId:'ae18'," + CH + ",board:" + BOARD + "," + PAD + "," + PAD2
TWO = "hubs:[0,1],hubT:[6,6],hubNames:['Chassis','Crane']," + CH + ",board:" + BOARD + "," + PAD


async def open_page(b, html, cfg, vp=(390, 844), conn=True):
    ctx = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion='reduce')
    pg = await ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.add_init_script(STUB + APPINFO + seed(cfg))
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    js = "var g=document.getElementById('gSkip');if(g)g.click();"
    if conn: js += "document.getElementById('hubConn').click();onHubState('ready');"
    await pg.evaluate(js)
    await pg.wait_for_timeout(600)
    return ctx, pg


async def clean(pg):
    await pg.evaluate("document.querySelectorAll('.toast,#toast,.tst').forEach(e=>e.remove())")
    await pg.wait_for_timeout(150)


async def el_shot(pg, sel, path):
    await clean(pg)
    loc = pg.locator(sel).first
    await loc.scroll_into_view_if_needed()
    await pg.wait_for_timeout(300)
    await loc.screenshot(path=path, animations='disabled', caret='hide')


async def shots(b, info):
    os.makedirs(OUT, exist_ok=True)
    for tag, html in (('before', BEFORE), ('after', HTML)):
        if not os.path.exists(html): continue
        cfg = SIX if tag == 'after' else TWO
        ctx, pg = await open_page(b, html, cfg)
        try:
            # 4 + 5: hub cards in Settings (six hubs, hub ID AE 18)
            await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a)a.open=true"); await pg.wait_for_timeout(1200)
            await el_shot(pg, "#hubAdv", os.path.join(OUT, f'{tag}-hub-cards.png'))
            await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(1000)
            # 7: the app name and the builds page at the top of Settings
            await clean(pg); await pg.evaluate("window.scrollTo(0,0);var m=document.querySelector('main');if(m)m.scrollTop=0"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-settings-top.png'), animations='disabled')
            # 4: Home with every hub
            await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1200); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-home.png'), full_page=True, animations='disabled')
            await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(1000); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-hubs-page.png'), full_page=True, animations='disabled')
            # 1 + 2 + 3: Gamepad page (buttons with P1-P3, Cruise, drive mode, Step 25%; Pad 2 tab)
            await pg.evaluate("mk6Go('m-pad');window.mk6GpTab&&mk6GpTab('all')"); await pg.wait_for_timeout(1200); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-gamepad.png'), full_page=True, animations='disabled')
            if tag == 'after':
                await pg.evaluate("document.querySelector('#gpPads [data-pk=\"1\"]').click()"); await pg.wait_for_timeout(1000); await clean(pg)
                await pg.screenshot(path=os.path.join(OUT, 'after-gamepad-pad2.png'), full_page=True, animations='disabled')
                await pg.evaluate("window.mk6PadEdit(0)")
                # What's new for build 260
                await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(600)
                await pg.evaluate("document.getElementById('sNew').click()"); await pg.wait_for_timeout(900)
                await pg.screenshot(path=os.path.join(OUT, 'after-whats-new.png'), animations='disabled')
                await pg.keyboard.press('Escape')
            # Drive in landscape (six hubs: the top bar rings)
            await ctx.close()
            ctx, pg = await open_page(b, html, cfg, vp=(844, 390))
            await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-drive-landscape.png'), animations='disabled')
        except Exception as e:
            print(tag, 'failed', e); info.setdefault('failed', []).append([tag, str(e)[:200]])
        info[tag] = {'errors': pg.errs[:3]}
        print(tag, 'errors', pg.errs[:3])
        await ctx.close()


async def main():
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await shots(b, info)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'), indent=1)

if __name__ == '__main__':
    asyncio.run(main())

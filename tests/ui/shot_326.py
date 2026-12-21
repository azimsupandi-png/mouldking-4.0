"""Build 326 sketch pictures (sketch/mi-326): a C1 with four channels in the Tilt setting (hub row), the joystick
Custom outputs and the channel list; now (325) and as sketched, in the real app at Azim's phone sizes. Prints PNGs as SHOT lines."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'mi-326', 'sk_326.js'), encoding='utf-8').read()
LAY = {'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3), 'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
MP = "{u:[1,1,0],d:[-1,-1,0],l:[0,0,-1],r:[0,0,1]}"
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],misv:[{n:25},{n:-1},{n:25}],"
        "board:[{k:'j',c:12,c2:13,d:14,m:'axis',w:1,vh:'own',mp:" + MP + ",lbl:'C1 custom',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
HI = "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};"
ERRS = []

async def page(b, W, H, D, sk):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(900)
    if sk: await pg.add_script_tag(content=SK)
    return ctx, pg

async def shot(pg, name):
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            for sk in (False, True):
                tag = 'sk' if sk else 'now'
                # 1 Tilt setting (now: it opens on the first Mi hub, as in Azim's photo; sketch: the C1 picked in the hub row)
                ctx, pg = await page(b, W, H, D, sk)
                if sk:
                    await pg.evaluate("var h=__t.C.hubs.slice();__t.C.hubs[0]=-1;__t.C.hubs[1]=-1;window.mk6TiltSetOpen();__t.C.hubs.splice(0,3,h[0],h[1],h[2])")
                else:
                    await pg.evaluate("window.mk6TiltSetOpen()")
                await pg.wait_for_timeout(500)
                print('TILT', nm, tag, await pg.evaluate("(function(){var o=document.getElementById('micTs');if(!o) return null;var W=innerWidth;return [[...o.querySelectorAll('.mic-hd')].map(e=>e.textContent),[...o.querySelectorAll('button')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1)}).length,[...o.querySelectorAll('.mic-seg button')].filter(e=>e.scrollWidth>e.clientWidth+1).length]})()"))
                await shot(pg, 's326-tilt-%s-%s.png' % (tag, nm))
                await ctx.close()
                if nm == 'oppo-land' or nm == 'oppo-port':
                    continue
                # 2 Joystick Custom
                ctx, pg = await page(b, W, H, D, sk)
                await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(600)
                await pg.evaluate("var v=document.querySelector('#gEdit .veh');v&&v.scrollIntoView({block:'start'})"); await pg.wait_for_timeout(300)
                print('CUSTOM', nm, tag, await pg.evaluate("(function(){var v=document.querySelector('#gEdit .veh');if(!v) return null;var W=innerWidth;return [[...v.querySelectorAll('.veh-row .bdw-chip')].map(e=>e.textContent),[...v.querySelectorAll('.veh-grid .mic-hd,.veh-grid .sk-cap')].map(e=>e.textContent),[...v.querySelectorAll('.veh-grid .mic-seg button')].filter(e=>e.scrollWidth>e.clientWidth+1).length,[...v.querySelectorAll('button')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1)}).length]})()"))
                await shot(pg, 's326-custom-%s-%s.png' % (tag, nm))
                await ctx.close()
                # 3 channel list on the C1 (hub M3)
                ctx, pg = await page(b, W, H, D, sk)
                await pg.evaluate("document.getElementById('dbEdit')&&document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(500)
                await pg.evaluate("var c=document.querySelector('#boardGrid .bdw-chip.tap');c&&c.click()"); await pg.wait_for_timeout(400)
                print('PICK', nm, tag, await pg.evaluate("(function(){var p=document.getElementById('chPop');if(!p) return null;return [[...p.querySelectorAll('.chp-h .btn')].map(e=>e.textContent),[...p.querySelectorAll('.chp-g .btn b')].map(e=>e.textContent)]})()"))
                await shot(pg, 's326-pick-%s-%s.png' % (tag, nm))
                await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('s326-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

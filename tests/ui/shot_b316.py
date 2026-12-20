"""Build 316 pictures: the built Mi Controller, Stick setting and Tilt drive at the sketch sizes, to set beside the approved
sketches (sketch/mi-ctl). Prints PNGs as SHOT lines. Not a test."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'oppo-land': (924, 413, 3), 'redmi-land': (873, 393, 2.75), 'narrow-land': (690, 310, 2), 'redmi-port': (393, 873, 2.75)}
NOW = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'tank', 'w': 1}]
NEW = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'tank', 'w': 1, 'jc': {'ax': 'y'}, 'g': [0, 0, 14, 24]},
       {'k': 'f', 'c': 0, 'w': 1, 'g': [14, 0, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'g': [24, 0, 10, 12]},
       {'k': 'b', 'c': 0, 'w': 1, 'g': [14, 12, 20, 12]},
       {'k': 'j', 'c': 0, 'd': 1, 'm': 'tank', 'w': 1, 'jc': {'ax': 'x'}, 'g': [34, 0, 14, 24]}]
def seed(board):
    cfg = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [30, 6, 6], 'hubA': [{'a': 'C4:7F:51:00:00:09', 'n': 'Mibot'}, None, None], 'board': board}
    cfg['dgv'] = 2
    st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'Mi robot', 'cfg': cfg}], 'prefs': {'seen': True}}
    return "localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");"
HI = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:1,test:0,xy:[128,128],wm:1,wr:[120,0]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
ERRS = []

async def one(b, nm, W, H, D, board, fn, name):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(name + ': ' + str(e)))
    await pg.add_init_script(g['STUB'] + seed(board) + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(1800)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove();document.querySelectorAll('.toast,#toast').forEach(e=>e.hidden=true)})()")
    if fn == 'ctl':
        await pg.evaluate("mk6MiTpl()"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("(function(){var p=document.querySelector('.padw .pad');if(!p) return null;var b=p.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,b.height/2]})()")
        if r:
            await pg.mouse.move(r[0], r[1]); await pg.mouse.down(); await pg.mouse.move(r[0], r[1] - r[2] * 0.45, steps=5)
            await pg.wait_for_timeout(900)
    elif fn == 'set':
        await pg.evaluate("[...document.querySelectorAll('.mic-tb [data-mic=sl]')].filter(b=>b.offsetParent)[0].click()")
    elif fn == 'tilt':
        # flat where it opens, then 14 degrees forward and 11 degrees to the right (the sketch's numbers)
        await pg.evaluate("window.onTilt(0,0,90);[...document.querySelectorAll('.mic-tb [data-mic=tilt]')].filter(b=>b.offsetParent)[0].click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.onTilt(9.81*Math.sin(14*Math.PI/180),-9.81*Math.sin(11*Math.PI/180),90)"); await pg.wait_for_timeout(400)
    await pg.wait_for_timeout(500)
    over = await pg.evaluate("(function(){return [...document.querySelectorAll('.mic-pg *, .bdw')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className).slice(0,5)})()")
    print('CHECK', name, 'overflow:', over)
    print('XDBG', name, await pg.evaluate("(function(){var g=document.getElementById('boardGrid');return document.documentElement.className+' | grid '+(g?JSON.stringify(g.getBoundingClientRect())+' '+g.getAttribute('style'):'none')+' | '+[...document.querySelectorAll('.bdw')].map(w=>w.dataset.k+':'+Math.round(w.getBoundingClientRect().width)+'x'+Math.round(w.getBoundingClientRect().height)+' '+(w.getAttribute('style')||'')).join(' ; ')+''})()"))
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            land = W > H
            for board, fn, tag in ([(NOW, 'ctl', '1-ctl')] + ([(NOW, 'set', '2-set'), (NOW, 'tilt', '3-tilt')] if land else [])):
                try:
                    await one(b, nm, W, H, D, board, fn, 'b316-%s-%s.png' % (tag, nm))
                except Exception as e:
                    print('failed', tag, nm, str(e)[:300])
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b316-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

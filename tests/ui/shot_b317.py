"""Build 317 pictures: the built servo parts (Mi Controller, Stick setting, Settings > Hubs) at the sketch sizes, to set
beside the approved sketches (sketch/mi-servo). Prints PNGs as SHOT lines. Not a test."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'oppo-land': (924, 413, 3), 'redmi-land': (873, 393, 2.75), 'narrow-land': (690, 310, 2), 'redmi-port': (393, 873, 2.75),
       'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
NOW = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'tank', 'w': 1}]
JC = {'dz': 0, 'sn': 100, 'lm': 100}
NEW = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'mx': 1, 'jc': dict(JC, ax='y'), 'g': [0, 0, 14, 24]},
       {'k': 'f', 'c': 0, 'w': 1, 'g': [14, 0, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'g': [24, 0, 10, 12]},
       {'k': 'b', 'c': 0, 'w': 1, 'g': [14, 12, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'lbl': 'Servo 19', 'g': [24, 12, 10, 12]},
       {'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'mx': 1, 'jc': dict(JC, ax='x'), 'g': [34, 0, 14, 24]}]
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
        # a finger holds the left/right stick a little to the left, so the servo meter shows where the servo is
        pads = await pg.evaluate("[...document.querySelectorAll('.padw .pad')].map(p=>{var b=p.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,b.width/2]})")
        print('PADS', name, len(pads))
        if len(pads) >= 2:
            await pg.evaluate("[...document.querySelectorAll('.padw')].pop().querySelector('.pad').scrollIntoView({block:'center'})")
            p1 = await pg.evaluate("(function(){var b=[...document.querySelectorAll('.padw')].pop().querySelector('.pad').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,b.width/2]})()")
            await pg.mouse.move(p1[0], p1[1]); await pg.mouse.down(); await pg.mouse.move(p1[0] - p1[2] * 0.5, p1[1], steps=5)
            await pg.wait_for_timeout(900)
            print('SERVO', name, await pg.evaluate("[...document.querySelectorAll('.mtrw')].map(w=>w.innerText.replace(/\\s+/g,' ')).join(' | ')"))
    elif fn == 'set':
        await pg.evaluate("[...document.querySelectorAll('.mic-tb [data-mic=sl]')].filter(b=>b.offsetParent)[0].click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('#micSet .mic-row .btn')].filter(b=>/car/.test(b.textContent))[0].click()"); await pg.wait_for_timeout(300)
    elif fn == 'box':
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(900)
        await pg.evaluate("var e=document.querySelector('#miBox .mi-sv');e&&e.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(500)
    over = await pg.evaluate("(function(){return [...document.querySelectorAll('.mic-pg *, .bdw, #miBox .mi-sv *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className).slice(0,5)})()")
    print('CHECK', name, 'overflow:', over, 'servo box:', await pg.evaluate("!!document.querySelector('#miBox .mi-sv')"))
    print('XDBG', name, await pg.evaluate("(function(){var g=document.getElementById('boardGrid');return document.documentElement.className+' | grid '+(g?JSON.stringify(g.getBoundingClientRect())+' '+g.getAttribute('style'):'none')+' | '+[...document.querySelectorAll('.bdw')].map(w=>w.dataset.k+':'+Math.round(w.getBoundingClientRect().width)+'x'+Math.round(w.getBoundingClientRect().height)+' '+(w.getAttribute('style')||'')).join(' ; ')+''})()"))
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            land = W > H
            jobs = ([(NOW, 'ctl', '1-ctl'), (NOW, 'set', '2-set')] if land else []) + ([(NOW, 'box', '3-box')] if nm in ('redmi-port', 'oppo-port', 'narrow-port', 'redmi-land') else [])
            if nm == 'redmi-port': jobs.insert(0, (NOW, 'ctl', '1-ctl'))
            for board, fn, tag in jobs:
                try:
                    await one(b, nm, W, H, D, board, fn, 'b317-%s-%s.png' % (tag, nm))
                except Exception as e:
                    print('failed', tag, nm, str(e)[:300])
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b317-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

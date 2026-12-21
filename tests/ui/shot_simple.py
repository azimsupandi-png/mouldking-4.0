"""Simpler Mi setup sketches (after build 317): one "Mi robot" choice in Joystick settings (sketch/mi-simple), drawn in
the real app at Azim's phone sizes. Prints PNGs as SHOT lines. Not a test."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'mi-simple', 'sk_simple.js'), encoding='utf-8').read()
LAY = {'oppo-land': (924, 413, 3), 'redmi-land': (873, 393, 2.75), 'narrow-land': (690, 310, 2), 'redmi-port': (393, 873, 2.75),
       'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
# Azim's own board (his picture, Dec 21): one joystick "Mi Tank" (up/down A, left/right C/D, Car), Pick Up on A, Steering on C/D
NOW = [{'k': 'j', 'c': 0, 'd': 2, 'm': 'car', 'w': 1, 'lbl': 'Mi Tank', 'g': [0, 0, 16, 24]},
       {'k': 'f', 'c': 0, 'w': 1, 'lbl': 'Pick Up', 'g': [16, 0, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'lbl': 'Right wheel', 'g': [26, 0, 10, 12]},
       {'k': 'f', 'c': 2, 'w': 1, 'lbl': 'Steering', 'g': [16, 12, 10, 12]}, {'k': 'b', 'c': 0, 'w': 1, 'g': [26, 12, 10, 12]}]
# a Mould King 6.0 hub with the same joystick, to show the same settings on another brand
MKB = [{'k': 'j', 'c': 0, 'd': 2, 'm': 'car', 'w': 1, 'lbl': 'Truck', 'g': [0, 0, 16, 24]}, {'k': 'f', 'c': 0, 'w': 1, 'g': [16, 0, 10, 12]}]
def seed(board):
    cfg = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [30, 6, 6], 'hubA': [{'a': 'C4:7F:51:00:00:09', 'n': 'Mibot'}, None, None], 'board': board}
    if board is MKB:
        cfg = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'board': board}
    cfg['dgv'] = 2
    st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'Mi robot', 'cfg': cfg}], 'prefs': {'seen': True}}
    return "localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");"
HI = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:1,test:0,xy:[128,128],wm:1,wr:[120,0]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
ERRS = []

async def one(b, nm, W, H, D, board, fn, name):
    # the dialog opens from the upright board's edit mode; a sideways picture turns the phone after it is open
    turn = fn == 'dlg' and W > H
    ctx = await b.new_context(viewport={'width': H, 'height': W} if turn else {'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(name + ': ' + str(e)))
    await pg.add_init_script(g['STUB'] + seed(board) + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(1800)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove();document.querySelectorAll('.toast,#toast').forEach(e=>e.hidden=true)})()")
    if fn in ('dlg', 'board'):
        await pg.add_script_tag(content=SK)
    if fn == 'dlg':
        await pg.evaluate("__ed();var w=document.querySelector('#boardGrid .padw');[...w.querySelectorAll('.bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()"); await pg.wait_for_timeout(500)
        print('SK', name, await pg.evaluate("k=>window.mk6SkSimple.dlg(k)", 'mk' if board is MKB else 'mi'))
        if turn:
            await pg.set_viewport_size({'width': W, 'height': H}); await pg.wait_for_timeout(700)
    elif fn == 'board':
        print('SK', name, await pg.evaluate("window.mk6SkSimple.board()"))
        p1 = await pg.evaluate("(function(){var b=document.querySelector('.padw .pad').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,b.width/2]})()")
        await pg.mouse.move(p1[0], p1[1]); await pg.mouse.down(); await pg.mouse.move(p1[0] - p1[2] * 0.3, p1[1] - p1[2] * 0.45, steps=5)
        await pg.wait_for_timeout(900)
        print('SK2', name, await pg.evaluate("window.mk6SkSimple.meters()"))
    await pg.wait_for_timeout(500)
    over = await pg.evaluate("(function(){return [...document.querySelectorAll('#gEdit *, .bdw')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className).slice(0,5)})()")
    print('CHECK', name, 'overflow:', over, 'dialog:', await pg.evaluate("!!document.querySelector('#gEdit .sks-cards')"))
    print('XDBG', name, await pg.evaluate("(function(){var g=document.getElementById('boardGrid');return document.documentElement.className+' | grid '+(g?JSON.stringify(g.getBoundingClientRect())+' '+g.getAttribute('style'):'none')+' | '+[...document.querySelectorAll('.bdw')].map(w=>w.dataset.k+':'+Math.round(w.getBoundingClientRect().width)+'x'+Math.round(w.getBoundingClientRect().height)+' '+(w.getAttribute('style')||'')).join(' ; ')+''})()"))
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            land = W > H
            jobs = [(NOW, 'dlg', '1-dlg'), (NOW, 'board', '2-board')] if land or nm == 'redmi-port' else [(NOW, 'dlg', '1-dlg')]
            if nm in ('redmi-land', 'redmi-port'): jobs.append((MKB, 'dlg', '3-dlgmk'))
            for board, fn, tag in jobs:
                try:
                    await one(b, nm, W, H, D, board, fn, 'sm-%s-%s.png' % (tag, nm))
                except Exception as e:
                    print('failed', tag, nm, str(e)[:300])
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('sm-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

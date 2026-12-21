"""Build 320 pictures (as build 319's, plus a menu open on a card that is not the active model): the built Mi box and model card ring, set beside the sketch (sketch/mi-319): the Mi box in Settings > Hubs (Rover and Balancing robot) and the model
card menu ring, each now (build 318) and as sketched, in the real app at Azim's phone sizes. Prints PNGs as SHOT lines."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2), 'redmi-land': (873, 393, 2.75)}
BOARD = [{'k': 'j', 'c': 0, 'd': 2, 'm': 'car', 'w': 1, 'lbl': 'Mi Tank', 'g': [0, 0, 16, 24]},
         {'k': 'f', 'c': 0, 'w': 1, 'lbl': 'Pick Up', 'g': [16, 0, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'lbl': 'Right wheel', 'g': [26, 0, 10, 12]},
         {'k': 'f', 'c': 2, 'w': 1, 'lbl': 'Steering', 'g': [16, 12, 10, 12]}, {'k': 'b', 'c': 0, 'w': 1, 'g': [26, 12, 10, 12]}]
def seed():
    cfg = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [30, 6, 6], 'hubA': [{'a': 'C4:7F:51:00:00:09', 'n': 'Mibot'}, None, None], 'board': BOARD, 'dgv': 2,
           'miarm': [1, 0, 0], 'miwm': [0, 1, 1], 'mi313': 1}
    cfg2 = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'board': [], 'dgv': 2}
    st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'My board', 'cfg': cfg}, {'id': 'm2', 'name': 'Truck', 'cfg': cfg2}], 'prefs': {'seen': True}}
    return "localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");"
HI = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:0,test:0,xy:[128,128],wm:0,wr:[120,0],sv:[25,0,25]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
ERRS = []

async def one(b, W, H, D, fn, sk, name):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(name + ': ' + str(e)))
    await pg.add_init_script(g['STUB'] + seed() + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(1200)
    if fn in ('rover', 'bal'):
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(900)
        if fn == 'bal':
            await pg.evaluate("var s=[...document.querySelectorAll('#miBox select')].find(e=>e.getAttribute('aria-label')==='Robot type');s.focus();s.value='0';s.dispatchEvent(new Event('change',{bubbles:true}))")
            await pg.wait_for_timeout(120)
        await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
        print('CHECK', name, await pg.evaluate("[...document.querySelectorAll('#miBox .hst-row span')].map(e=>e.textContent).join(',')+' | port:'+!!document.querySelector('#miBox .mi-port')+' | help:'+!!document.querySelector('.sk319-help')"))
        over = await pg.evaluate("[...document.querySelectorAll('#miBox *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length")
        print('OVER', name, over)
        await pg.evaluate("[...document.querySelectorAll('body *')].filter(e=>/^(fixed|sticky)$/.test(getComputedStyle(e).position)&&!e.contains(document.getElementById('miBox'))).forEach(e=>e.style.visibility='hidden')")
        await pg.locator('#miBox').screenshot(path=os.path.join(OUT, name), animations='disabled')
    else:
        await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(900)
        await pg.evaluate("window.mk6ModelMenu(%d)" % (1 if fn == 'ring2' else 0)); await pg.wait_for_timeout(600)
        print('CHECK', name, await pg.evaluate("(function(){var c=document.querySelector('.v2-mcard.mm-on');return c?c.className+' '+getComputedStyle(c).boxShadow:'none'})()"))
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            jobs = ['ring', 'ring2'] if nm == 'redmi-land' else ['rover', 'bal', 'ring', 'ring2']
            for fn in jobs:
                for sk in (False,):
                    n = 'b320-%s-%s.png' % (fn, nm)
                    try:
                        await one(b, W, H, D, fn, sk, n)
                    except Exception as e:
                        print('failed', n, str(e)[:300])
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b320-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

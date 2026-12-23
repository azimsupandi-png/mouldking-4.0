"""Build 339 pictures (Azim picked sketch 7, ideas 1 and 2): still frames of the real animations, to put beside the sketch.
Every animation on the page is paused at the same moment as the sketch frame (Web Animations currentTime), so the frame is
what the phone shows at that time. My models and Model settings are upright pages only. Pictures only: prints SHOT lines."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots_339'); os.makedirs(OUT, exist_ok=True)
SIZES = {'redmi-port': (393, 873), 'oppo-port': (413, 924), 'narrow-port': (310, 690)}
SEED = ("(function(){localStorage.setItem('mk6hint_mhold','1');if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Race car',cfg:{layout:'board',hubs:[0],pf:['xl','xl','sv','lt'],wckAt:Date.now(),calAt:Date.now(),board:[{k:'pv'},{k:'j',c:0,d:1,m:'axis'}]}},"
        "{id:'m2',name:'Bulldozer',cfg:{layout:'board',hubs:[0]}},{id:'m3',name:'Tower crane',cfg:{layout:'board',hubs:[0]}},"
        "{id:'m4',name:'Mi Rover',cfg:{layout:'board',hubs:[0]}}],prefs:{seen:true}}))})();")
# list: Delete on the second card (fade 0-170 ms, slide 110-370 ms); view: Model settings from the first card's menu (320 ms)
FRAMES = {'list': [0, 100, 240, 420], 'view': [0, 110, 220, 420]}
MID = {'list': 240, 'view': 160}
ERRS = []
PAUSE = "(function(t){var a=document.getAnimations();a.forEach(function(x){try{x.pause();x.currentTime=t}catch(_){}});return a.length})"

async def shot(b, idea, size, t):
    W, H = SIZES[size]
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(1300)
    await pg.evaluate("document.querySelectorAll('.toast,#toast,.hint1').forEach(e=>{e.hidden=true;e.style.display='none'})")
    n = 0
    if t > 0:
        if idea == 'list':
            js = "mk6ModelMenu(1);var b=document.querySelector('.mm-pop [data-a=del]');b.click();b.click();"
        else:
            js = "mk6ModelMenu(0);document.querySelector('.mm-pop [data-a=set]').click();"
        n = await pg.evaluate("(function(){" + js + "return " + PAUSE + "(%d)})()" % t)
        await pg.evaluate("document.querySelectorAll('.undo-t').forEach(e=>e.style.visibility='hidden')")
    info = await pg.evaluate("""(function(){var o=[];document.querySelectorAll('.mc-ghost,.mc-grow,.mc-grow-bg').forEach(function(e){var r=e.getBoundingClientRect();
        o.push([e.className,Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),getComputedStyle(e).opacity])});return {v:document.documentElement.getAttribute('data-v'),el:o}})()""")
    name = 'b339-%s-%s-%03d.jpg' % (idea, size, t)
    print('INFO', name, 'animations:', n, json.dumps(info))
    await pg.screenshot(path=os.path.join(OUT, name), type='jpeg', quality=90)
    await ctx.close()

async def main():
    async with g['async_playwright']() as pw:
        b = await pw.chromium.launch()
        for idea, frames in FRAMES.items():
            for t in frames:
                await shot(b, idea, 'redmi-port', t)
            for size in ('oppo-port', 'narrow-port'):
                await shot(b, idea, size, MID[idea])
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

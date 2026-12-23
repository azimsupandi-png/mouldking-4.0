"""Sketch pictures for the 7 animation ideas (sketch/anim-7/sk_anim.js) on the real app (build 338), as still frames of each
animation at Azim's phone sizes and 310 px, upright and sideways. Pictures only: no APK, no release. Prints JPEGs as SHOT lines."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots_a7'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'anim-7', 'sk_anim.js'), encoding='utf-8').read()
SIZES = {'redmi-port': (393, 873), 'oppo-port': (413, 924), 'narrow-port': (310, 690), 'redmi-land': (873, 393), 'oppo-land': (924, 413)}
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Race car',cfg:{layout:'board',hubs:[0],pf:['xl','xl','sv','lt'],wckAt:Date.now(),calAt:Date.now(),board:[{k:'pv'},{k:'j',c:0,d:1,m:'axis'}]}},"
        "{id:'m2',name:'Bulldozer',cfg:{layout:'board',hubs:[0]}},{id:'m3',name:'Tower crane',cfg:{layout:'board',hubs:[0]}},"
        "{id:'m4',name:'Mi Rover',cfg:{layout:'board',hubs:[0]}}],prefs:{seen:true}}))})();")
# idea: (page setup JS, frames for the main size, mid frame for the other sizes, needs a linked hub)
IDEAS = {
    'list': ("mk6Go('models')", [0, .3, .7, 1], .7, False),
    'view': ("mk6Go('models')", [0, .35, .7, 1], .5, False),
    'connect': ("mk6Go('home')", [.25, .6, 1], .6, False),
    'confetti': ("mk6Go('home')", [.12, .4, .8], .4, True),
    'speed': ("mk6Go('drive')", [0, .5, 1], 1, True),
    'empty': ("mk6Go('drive')", [.1, .45, .8, 1], .45, False),
}
ERRS = []

async def shot(b, idea, size, p):
    W, H = SIZES[size]
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    setup, _, _, hub = IDEAS[idea]
    if hub:
        await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
    await pg.evaluate(setup); await pg.wait_for_timeout(900)
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    await pg.add_script_tag(content=SK)
    res = 'base'
    if idea == 'list':  # the one-time "Hold a model" tip is hidden in every list frame
        await pg.wait_for_timeout(600); await pg.evaluate("[...document.querySelectorAll('body *')].filter(e=>/^\\s*Hold a model for/.test(e.textContent)).pop()?.style.setProperty('visibility','hidden')")
    if not (p == 0 and idea in ('list', 'view')):
        res = await pg.evaluate("skFrame('%s',%s)" % (idea, p))
        await pg.wait_for_timeout(250)
        res = await pg.evaluate("skFrame('%s',%s)" % (idea, p))  # again, after the page settles (pill text, layout)
    await pg.wait_for_timeout(200)
    info = await pg.evaluate("""(function(){var out=[];['#skHubDraw','#skEmpty','#skStreak','#skViewOv','#skSpd','#skConf'].forEach(function(q){var e=document.querySelector(q);if(!e) return;
        var r=e.getBoundingClientRect();out.push([q,Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),r.right<=innerWidth+1&&r.left>=-1])});
        var over=[].slice.call(document.querySelectorAll('#bdNoHub b,#bdNoHub p,#skHubDraw b,#skHubDraw small')).filter(function(e){return e.offsetParent&&e.scrollWidth>e.clientWidth+1}).map(function(e){return e.textContent.slice(0,30)});
        var pill=document.querySelector('#v2Pill .ptx');return {el:out,clip:over,pill:pill?pill.textContent:''}})()""")
    name = 'a7-%s-%s-%03d.jpg' % (idea, size, int(round(p * 100)))
    print('INFO', name, res, json.dumps(info))
    await pg.screenshot(path=os.path.join(OUT, name), type='jpeg', quality=90, animations='disabled')
    await ctx.close()

async def main():
    async with g['async_playwright']() as pw:
        b = await pw.chromium.launch()
        for idea, (_, frames, mid, _) in IDEAS.items():
            for p in frames:
                await shot(b, idea, 'redmi-port', p)
            # My models, Model settings and Home are upright pages only (sideways the app shows Drive)
            for size in ('oppo-port', 'narrow-port') + (() if idea in ('list', 'view', 'connect') else ('redmi-land', 'oppo-land')):
                await shot(b, idea, size, mid)
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

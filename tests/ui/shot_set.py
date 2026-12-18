"""Settings menu sketches: the real Settings pages now, and the proposed sub menus (sketch/settings-menu/sk_set.js)
injected into the same real app. Each picture is the whole page (the window is made as tall as the page).
Prints the PNGs as SHOT lines. Not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'settings-menu', 'sk_set.js'), encoding='utf-8').read()
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Excavator',cfg:{layout:'board',board:[{k:'hl',w:1},{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
ERRS = []

async def fresh(ctx):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home')"); await pg.wait_for_timeout(1500)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    await pg.add_script_tag(content=SK)
    return pg

async def page(pg, view, fn, name):
    await pg.set_viewport_size({'width': 390, 'height': 844})
    await pg.evaluate("v=>mk6Go(v)", view); await pg.wait_for_timeout(700)
    if fn:
        await pg.evaluate("f=>window.mk6SkSet[f]()", fn); await pg.wait_for_timeout(300)
    await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{if(e.children.length<2&&e.textContent.trim()==='Tap + to make a new model') e.style.display='none'})")
    await pg.evaluate("window.scrollTo(0,0)")
    h = await pg.evaluate("Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)")
    h = max(844, min(int(h) + 8, 3000))
    await pg.set_viewport_size({'width': 390, 'height': h}); await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    print(name, 'ok', h, 'errors so far', len(ERRS))

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        for view, fn, name in [
                ('settings', None, 'set-0-now-main.png'),
                ('s-ctl', None, 'set-0-now-sound-conn.png'),
                ('s-disp', None, 'set-0-now-display.png'),
                ('safety', None, 'set-0-now-limits.png'),
                ('settings', 'main', 'set-1-new-main.png'),
                ('s-ctl', 'vibe', 'set-2-new-vibe.png'),
                ('s-ctl', 'conn', 'set-3-new-conn.png'),
                ('s-ctl', 'ctl', 'set-4-new-controls.png'),
                ('s-ctl', 'safety', 'set-5-new-safety.png'),
                ('s-ctl', 'data', 'set-6-new-data.png'),
                ('s-ctl', 'about', 'set-7-new-about.png'),
                ('s-disp', 'disp', 'set-8-new-display.png')]:
            pg = await fresh(ctx)
            try:
                await page(pg, view, fn, name)
            except Exception as e:
                print('failed', name, str(e)[:200])
            await pg.close()
        print('errors:', ERRS)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('set-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

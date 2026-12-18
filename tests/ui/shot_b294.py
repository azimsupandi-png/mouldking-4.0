"""Build 294 pictures: the real Settings pages after the change, for side-by-side with the sketch.
Prints the PNGs as SHOT lines. Not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Excavator',cfg:{layout:'board',board:[{k:'hl',w:1},{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
ERRS = []

async def fresh(ctx):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + "window.MK6Bridge.sysVol=function(){return 60};window.MK6Bridge.setSysVol=function(){};window.MK6Bridge.wdStart=function(){};window.MK6Bridge.wdStop=function(){};window.MK6Bridge.wdFind=function(){};")
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home')"); await pg.wait_for_timeout(1500)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    return pg

async def shot(pg, view, js, name):
    await pg.set_viewport_size({'width': 390, 'height': 844})
    await pg.evaluate("v=>mk6Go(v)", view); await pg.wait_for_timeout(700)
    if js:
        await pg.evaluate(js); await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove());[...document.querySelectorAll('body *')].forEach(e=>{if(e.children.length<2&&e.textContent.trim()==='Tap + to make a new model') e.style.display='none'});window.scrollTo(0,0)")
    h = await pg.evaluate("Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)")
    h = max(844, min(int(h) + 8, 3000))
    await pg.set_viewport_size({'width': 390, 'height': h}); await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    print(name, 'ok', h, 'errors so far', len(ERRS))

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        WD = ("document.getElementById('sWd').click();mk6Wd({type:'state',state:'on',name:'DIRECT-MK-Camera',pass:__t.store.prefs.wdPass});"
              "mk6Wd({type:'cam',addr:'192.168.49.23:8080'})")
        for view, js, name in [
                ('settings', None, 'b294-1-main.png'),
                ('s-disp', None, 'b294-2-display.png'),
                ('s-snd', None, 'b294-3-sound.png'),
                ('s-vib', None, 'b294-4-vibration.png'),
                ('s-hub', WD, 'b294-5-connection.png'),
                ('s-bat', None, 'b294-6-battery.png'),
                ('s-saf', None, 'b294-7-safety.png'),
                ('s-abt', None, 'b294-8-about.png'),
                ('drive', "var t=document.getElementById('dTools');t&&t.scrollIntoView({block:'start'})", 'b294-9-drive-voice.png')]:
            pg = await fresh(ctx)
            try:
                await shot(pg, view, js, name)
            except Exception as e:
                print('failed', name, str(e)[:200])
            await pg.close()
        print('errors:', ERRS)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b294-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

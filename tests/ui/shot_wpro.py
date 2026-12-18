"""Pro-style sketches of every widget in the widget list (Azim, Dec 18): sketches only, nothing goes in the APK.
Takes the real build 299 app and (1) photographs each widget as it is now, alone on a portrait board, and the widget list,
(2) draws each pro sketch from sketch/widgets-pro/skw.js inside that same page (app fonts and pictures), at 390 px and at
320 px with wider letters (checks nothing runs past the right edge). Prints the PNGs as SHOT lines."""
import asyncio, os, base64, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
HERE = os.path.dirname(os.path.abspath(__file__))
SKD = os.path.join(HERE, '..', '..', 'sketch', 'widgets-pro')
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
ITEMS = json.load(open(os.path.join(SKD, 'items.json'), encoding='utf-8'))
ONLY = os.environ.get('ONLY', '')          # 'now', 'sk' or '' for both
ERRS = []

async def fresh(ctx):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script(g['STUB'])
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};onHubState('ready')")
    await pg.wait_for_timeout(600)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove();document.querySelectorAll('.toast').forEach(e=>e.remove())})()")
    return pg

async def now(ctx):
    pg = await fresh(ctx)
    # the widget list itself (board editor)
    await pg.evaluate("__t.C.layout='board';__t.C.board=[];__t.syncBoard();mk6Go('drive')"); await pg.wait_for_timeout(500)
    await pg.evaluate("window.__ed()"); await pg.wait_for_timeout(700)
    ok = await pg.evaluate("!!document.querySelector('#bdEditor .bd-types')")
    names = await pg.evaluate("[...document.querySelectorAll('#bdEditor .bd-types button')].map(b=>b.id+'|'+b.textContent.trim())")
    print('GALLERY', len(names), json.dumps(names))
    if ok:
        await pg.evaluate("document.querySelector('#bdEditor .bd-types').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(300)
        try:
            await pg.locator('#bdEditor .bd-types').screenshot(path=os.path.join(OUT, 'wn-00-list.png'), animations='disabled'); print('list ok')
        except Exception as e: print('list failed', str(e)[:150])
    await pg.evaluate("window.__ed()"); await pg.wait_for_timeout(400)
    for n, it in enumerate(ITEMS, 1):
        pre = it.get('pre', '')
        await pg.evaluate("(a)=>{eval(a[1]);__t.C.layout='board';__t.C.board=__t.cleanBoard([a[0]]);__t.syncBoard();mk6Go('drive');window.scrollTo(0,0)}", [it['w'], pre])
        await pg.wait_for_timeout(700)
        if it.get('after'):
            await pg.evaluate(it['after']); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
        sel = '#boardGrid > *'
        cnt = await pg.evaluate("document.querySelectorAll('#boardGrid > *').length")
        name = 'wn-%02d.png' % n
        try:
            await pg.locator(sel).first.screenshot(path=os.path.join(OUT, name), animations='disabled', timeout=8000)
            box = await pg.evaluate("(()=>{var r=document.querySelector('#boardGrid > *').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()")
            print(name, it['name'], 'ok', cnt, box)
        except Exception as e:
            print(name, it['name'], 'failed', cnt, str(e)[:150])
    await pg.close()

async def sketches(b):
    SK = open(os.path.join(SKD, 'icons.js'), encoding='utf-8').read() + open(os.path.join(SKD, 'skw.js'), encoding='utf-8').read()
    for wid, tag, extra in ((390, 'wp', ''), (320, 'wq', 'letter-spacing:.07em')):
        ctx = await b.new_context(viewport={'width': wid, 'height': 844}, device_scale_factor=2)
        pg = await fresh(ctx)
        await pg.add_script_tag(content=SK)
        await pg.evaluate("(a)=>{var s=document.createElement('style');s.textContent=SKW.css+(a[1]?'#skw *{'+a[1]+'}':'');document.head.appendChild(s);"
                          "var w=document.createElement('div');w.id='skw';w.style.cssText='position:absolute;left:0;top:0;width:'+a[0]+'px;z-index:2147483000';document.body.appendChild(w);"
                          "[...document.body.children].forEach(function(e){if(e!==w&&!/^(STYLE|SCRIPT|LINK)$/.test(e.tagName)) e.style.display='none'});window.scrollTo(0,0)}", [wid, extra])
        for n in range(1, len(ITEMS) + 1):
            if not await pg.evaluate("n=>!!SKW.has(n)", n): print('no sketch', n); continue
            await pg.evaluate("n=>{document.getElementById('skw').innerHTML=SKW.html(n)}", n)
            try: await pg.wait_for_function("[...document.querySelectorAll('#skw img')].every(i=>i.complete)", timeout=6000)
            except Exception: pass
            await pg.wait_for_timeout(150)
            over = await pg.evaluate("(W)=>[...document.querySelectorAll('#skw *')].filter(e=>{var r=e.getBoundingClientRect();return r.width>0&&r.right>W+0.5&&!e.closest('svg')}).slice(0,4).map(e=>e.tagName+'.'+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)+':'+Math.round(e.getBoundingClientRect().right))", wid)
            name = '%s-%02d.png' % (tag, n)
            await pg.locator('#sk%d' % n).screenshot(path=os.path.join(OUT, name), animations='disabled')
            cut = await pg.evaluate("()=>[...document.querySelectorAll('#skw *')].filter(e=>!e.closest('svg')&&e.children.length==0&&e.scrollWidth>e.clientWidth+1&&e.textContent.trim()).slice(0,6).map(e=>e.textContent.trim().slice(0,30))")
            print(name, 'over' if over else 'fits', over, 'cut', cut)
        await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        if ONLY != 'sk':
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
            await now(ctx); await ctx.close()
        if ONLY != 'now' and os.path.exists(os.path.join(SKD, 'skw.js')):
            await sketches(b)
        print('errors:', ERRS[:10])
        await b.close()
    for n in sorted(os.listdir(OUT)):
        if not (n.startswith('wn-') or n.startswith('wp-') or n.startswith('wq-')): continue
        if ONLY == 'sk' and n.startswith('wn-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

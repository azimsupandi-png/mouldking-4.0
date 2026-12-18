"""Build 300 (Azim, Dec 18): Deadzone on the Joystick, Double joystick and XY pad.
Runs the build 300 test, takes pictures of the three widgets in the real app (Deadzone Off, 10, 20, 40; portrait 390 px,
320 px with wider letters, and Azim's landscape dashboard), then draws the 15 upgrade sketches (sketch/deadzone/skd.js)
inside the same page. Prints the PNGs as SHOT lines (the artifacts host is blocked for the reader)."""
import asyncio, os, base64, json, sys
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
HERE = os.path.dirname(os.path.abspath(__file__))
SKD = os.path.join(HERE, '..', '..', 'sketch', 'deadzone', 'skd.js')
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
ERRS = []
JC = lambda dz: {'dz': dz, 'sn': 100, 'lm': 100, 'ax': 'f'}
W_J = lambda dz: {'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'jc': JC(dz)}
W_D = lambda dz: {'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2, 'jc': JC(dz)}
W_X = lambda dz: {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'jc': JC(dz)}

async def fresh(ctx, extra=''):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script(g['STUB'])
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};onHubState('ready')")
    if extra:
        await pg.evaluate("(c)=>{var s=document.createElement('style');s.textContent=c;document.head.appendChild(s)}", extra)
    await pg.wait_for_timeout(500)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove();document.querySelectorAll('.toast').forEach(e=>e.remove())})()")
    return pg

async def board(pg, items, dash=False):
    await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=a[1];__t.C.zone=100;__t.C.board=__t.cleanBoard(a[0]);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", [items, dash])
    await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")

async def hold_pad(pg, i, fx, fy):
    p = await pg.evaluate("(i)=>{const p=document.querySelectorAll('#boardGrid .pad')[i],k=p.querySelector('.knob'),r=p.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,Math.max(8,(r.width-k.offsetWidth*0.6)/2-7)]}", i)
    await pg.mouse.move(p[0], p[1]); await pg.mouse.down(); await pg.mouse.move(p[0] + fx * p[2], p[1] - fy * p[2], steps=4); await pg.wait_for_timeout(250)

async def hold_xy(pg, fx, fy, n=0):
    a = await pg.evaluate("([fx,fy,n])=>{const s=document.querySelectorAll('#boardGrid svg.xwv')[n];const m=s.getScreenCTM(),p=s.createSVGPoint();p.x=158+fx*74;p.y=112-fy*74;const q=p.matrixTransform(m);const c=s.createSVGPoint();c.x=158;c.y=112;const o=c.matrixTransform(m);return [o.x,o.y,q.x,q.y]}", [fx, fy, n])
    await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(a[2], a[3], steps=3); await pg.wait_for_timeout(300)

async def snap(pg, name, sel='#boardGrid > *'):
    try:
        await pg.locator(sel).first.screenshot(path=os.path.join(OUT, name), animations='disabled', timeout=8000)
        over = await pg.evaluate("()=>{const W=innerWidth;return [...document.querySelectorAll('#boardGrid *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+0.5}).length}")
        print(name, 'ok', 'over-right:', over)
    except Exception as e:
        print(name, 'failed', str(e)[:160])

async def now(b):
    for wid, tag, extra in ((390, 'n', ''), (320, 'q', '#boardGrid *{letter-spacing:.07em}')):
        ctx = await b.new_context(viewport={'width': wid, 'height': 844}, device_scale_factor=2)
        pg = await fresh(ctx, extra)
        for dz in (0, 10, 20, 40):
            await board(pg, [W_J(dz)]); await snap(pg, '%s-j-%02d.png' % (tag, dz))
            await board(pg, [W_X(dz)]); await snap(pg, '%s-x-%02d.png' % (tag, dz))
            await board(pg, [W_D(dz)]); await snap(pg, '%s-d-%02d.png' % (tag, dz))
        # Deadzone 20 with the knob pushed (the left half of each side by side)
        await board(pg, [W_J(20)]); await hold_pad(pg, 0, .35, .45); await snap(pg, '%s-j-push.png' % tag); await pg.mouse.up()
        await board(pg, [W_X(20)]); await hold_xy(pg, .62, .5); await snap(pg, '%s-x-push.png' % tag); await pg.mouse.up()
        await board(pg, [W_D(20)]); await hold_pad(pg, 0, .35, .5); await snap(pg, '%s-d-push.png' % tag); await pg.mouse.up()
        await ctx.close()
    # Azim's landscape dashboard: Joystick and XY pad side by side, Deadzone 20
    ctx = await b.new_context(viewport={'width': 858, 'height': 384}, device_scale_factor=2, has_touch=False)
    pg = await fresh(ctx)
    await board(pg, [W_J(20), W_X(20)], True)
    await pg.screenshot(path=os.path.join(OUT, 'l-dash-20.png')); print('l-dash-20.png')
    await board(pg, [W_J(0), W_X(0)], True)
    await pg.screenshot(path=os.path.join(OUT, 'l-dash-00.png')); print('l-dash-00.png')
    await board(pg, [W_D(20)], True)
    await pg.screenshot(path=os.path.join(OUT, 'l-dash-d20.png')); print('l-dash-d20.png')
    await ctx.close()

async def sketches(b):
    SK = open(SKD, encoding='utf-8').read()
    for wid, tag, extra in ((390, 's', ''), (320, 'r', 'letter-spacing:.07em')):
        ctx = await b.new_context(viewport={'width': wid, 'height': 844}, device_scale_factor=2)
        pg = await fresh(ctx)
        await pg.add_script_tag(content=SK)
        await pg.evaluate("(a)=>{var s=document.createElement('style');s.textContent=SKD.css+(a[1]?'#skw *{'+a[1]+'}':'');document.head.appendChild(s);"
                          "var w=document.createElement('div');w.id='skw';w.style.cssText='position:absolute;left:0;top:0;width:'+a[0]+'px;z-index:2147483000';document.body.appendChild(w);"
                          "[...document.body.children].forEach(function(e){if(e!==w&&!/^(STYLE|SCRIPT|LINK)$/.test(e.tagName)) e.style.display='none'});window.scrollTo(0,0)}", [wid, extra])
        for k in await pg.evaluate("SKD.order"):
            await pg.evaluate("k=>{document.getElementById('skw').innerHTML=SKD.html(k)}", k); await pg.wait_for_timeout(120)
            over = await pg.evaluate("(W)=>[...document.querySelectorAll('#skw *')].filter(e=>{var r=e.getBoundingClientRect();return r.width>0&&r.right>W+0.5&&!e.closest('svg')}).slice(0,4).map(e=>e.tagName+':'+Math.round(e.getBoundingClientRect().right))", wid)
            cut = await pg.evaluate("()=>[...document.querySelectorAll('#skw *')].filter(e=>!e.closest('svg')&&e.children.length==0&&e.scrollWidth>e.clientWidth+1&&e.textContent.trim()).slice(0,6).map(e=>e.textContent.trim().slice(0,30))")
            name = '%s-%s.png' % (tag, k)
            await pg.locator('#sk-' + k).screenshot(path=os.path.join(OUT, name), animations='disabled')
            print(name, 'over' if over else 'fits', over, 'cut', cut)
        await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        if os.environ.get('SKIP_TEST') != '1':
            await g['t_b300_dz'](b)
        await now(b)
        await sketches(b)
        print('errors:', ERRS[:10])
        await b.close()
    R = g['RESULTS']; print('test: %d/%d passed' % (sum(1 for _, ok in R if ok), len(R)))
    for n in sorted(os.listdir(OUT)):
        if n[:2] not in ('n-', 'q-', 'l-', 's-', 'r-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

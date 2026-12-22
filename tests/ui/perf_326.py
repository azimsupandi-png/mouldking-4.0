"""Speed check (Azim: "app terasa berat, kurang responsive" and "Susah nak edit dalam landscape dashbord").
Not a test and changes nothing in the app: it measures the real page (index.html + app.js, fake Android bridge) in
headless Chromium at Azim's two phone sizes, portrait and landscape, at full speed and with the CPU slowed 4x
(closer to a phone). Prints PERF lines that Claude reads, and a few pictures of landscape edit mode (SHOT).
"""
import asyncio, os, json, time
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'perf'}
exec(compile(src, 'test_ui.py', 'exec'), g)
if os.environ.get('PERF_ROOT'): g['HTML'] = 'file://' + os.path.join(os.environ['PERF_ROOT'], 'app', 'src', 'main', 'assets', 'index.html')
WHO = os.environ.get('PERF_WHO', 'new')
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'oppo-port': (413, 924, 3), 'oppo-land': (924, 413, 3), 'redmi-port': (393, 873, 2.75), 'redmi-land': (873, 393, 2.75)}
BOARD = [{'k': 'j', 'c': 0, 'd': 2, 'm': 'car', 'w': 1, 'lbl': 'Drive', 'g': [0, 0, 16, 24]},
         {'k': 'f', 'c': 0, 'w': 1, 'lbl': 'Left', 'g': [16, 0, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'lbl': 'Right', 'g': [26, 0, 10, 12]},
         {'k': 'f', 'c': 2, 'w': 1, 'lbl': 'Steering', 'g': [16, 12, 10, 12]}, {'k': 'b', 'c': 0, 'w': 1, 'g': [26, 12, 10, 12]},
         {'k': 'k', 'c': 0, 'w': 1, 'g': [36, 0, 12, 12]}, {'k': 'e', 'w': 1, 'g': [36, 12, 12, 12]}]
def seed():
    cfg = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [30, 6, 6], 'hubA': [{'a': 'C4:7F:51:00:00:09', 'n': 'Mibot'}, None, None], 'board': BOARD, 'dgv': 2}
    st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'My board', 'cfg': cfg}], 'prefs': {'seen': True}}
    return "localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");"
HI = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:0,test:0,xy:[128,128],wm:1,sv:[25,0,25]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
# frame and input recorders, put in before the app starts
REC = """window.__pf={fr:[],ev:[],lt:[],on:false};
(function(){var last=0;function f(t){if(__pf.on){if(last) __pf.fr.push(t-last);last=t}else last=0;requestAnimationFrame(f)}requestAnimationFrame(f);
 try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(__pf.on) __pf.ev.push([e.name,Math.round(e.duration),Math.round(e.processingEnd-e.processingStart),Math.round(e.processingStart-e.startTime)])})}).observe({type:'event',buffered:false,durationThreshold:16})}catch(_){}
 try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(__pf.on) __pf.lt.push(Math.round(e.duration))})}).observe({type:'longtask',buffered:false})}catch(_){}})();"""
MET = ['TaskDuration', 'ScriptDuration', 'RecalcStyleDuration', 'LayoutDuration', 'RecalcStyleCount', 'LayoutCount', 'Nodes', 'JSHeapUsedSize', 'JSEventListeners']
async def metrics(cdp):
    r = await cdp.send('Performance.getMetrics'); return {m['name']: m['value'] for m in r['metrics']}
def diff(a, b, secs):
    d = {k: b.get(k, 0) - a.get(k, 0) for k in MET}
    return ('busy %.0f%% (js %.0f%%, style %.0f%% x%d, layout %.0f%% x%d)' % (100 * d['TaskDuration'] / secs, 100 * d['ScriptDuration'] / secs,
            100 * d['RecalcStyleDuration'] / secs, d['RecalcStyleCount'], 100 * d['LayoutDuration'] / secs, d['LayoutCount']))
def frames(fr):
    if not fr: return 'no frames'
    s = sorted(fr); n = len(s)
    return 'frames %d, median %.1f ms, p95 %.1f ms, >33ms %d, >50ms %d' % (n, s[n // 2], s[int(n * .95)], sum(1 for x in s if x > 33), sum(1 for x in s if x > 50))
async def pfStart(pg): await pg.evaluate("__pf.fr=[];__pf.ev=[];__pf.lt=[];__pf.on=true")
async def pfStop(pg): return await pg.evaluate("(function(){__pf.on=false;return {fr:__pf.fr,ev:__pf.ev,lt:__pf.lt}})()")
def evs(ev):
    if not ev: return 'input: none over 16 ms'
    by = {}
    for nm, d, p, w in ev: by.setdefault(nm, []).append((d, p, w))
    return 'input: ' + ', '.join('%s n%d worst %dms (code %dms, wait %dms)' % (k, len(v), max(x[0] for x in v), max(x[1] for x in v), max(x[2] for x in v)) for k, v in by.items())
async def profile(cdp, coro, tag, top=14):
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {'interval': 200}); await cdp.send('Profiler.start')
    await coro
    p = (await cdp.send('Profiler.stop'))['profile']
    nodes = {n['id']: n for n in p['nodes']}; self_ = {}
    dts = p.get('timeDeltas', []); smp = p.get('samples', [])
    for i, s in enumerate(smp):
        n = nodes[s]; cf = n['callFrame']; dt = dts[i] if i < len(dts) else 0
        key = '%s %s:%d' % (cf['functionName'] or '(anon)', os.path.basename(cf['url']) or cf['url'][:12], cf['lineNumber'] + 1)
        self_[key] = self_.get(key, 0) + dt
    tot = sum(self_.values()) or 1
    for k, v in sorted(self_.items(), key=lambda x: -x[1])[:top]:
        print('PROF', tag, '%5.1f%% %6.1fms' % (100 * v / tot, v / 1000), k)
    # who calls the browser's own heavy helpers (querySelectorAll and the like): one level up, then two
    par = {}
    for n in p['nodes']:
        for c in n.get('children', []): par[c] = n['id']
    def nm(i):
        cf = nodes[i]['callFrame']; return '%s:%d' % (cf['functionName'] or '(anon)', cf['lineNumber'] + 1)
    up = {}
    for i, s_ in enumerate(smp):
        cf = nodes[s_]['callFrame']
        if cf['url'] or cf['functionName'] in ('(idle)', '(program)', '(garbage collector)', '(root)'): continue
        a = par.get(s_); b_ = par.get(a) if a else None
        key = cf['functionName'] + ' <- ' + (nm(a) if a else '?') + ' <- ' + (nm(b_) if b_ else '?')
        up[key] = up.get(key, 0) + (dts[i] if i < len(dts) else 0)
    for k, v in sorted(up.items(), key=lambda x: -x[1])[:10]:
        print('CALLER', tag, '%6.1fms' % (v / 1000), k)

async def open_page(b, W, H, dpr, rate, touch=True):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)[:160]))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script(g['STUB'] + seed() + HI + REC)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send('Performance.enable')
    if rate > 1: await cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
    t0 = time.time()
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=60000)
    ready = time.time() - t0
    nav = await pg.evaluate("(function(){var n=performance.getEntriesByType('navigation')[0]||{};var r=performance.getEntriesByType('resource').filter(e=>/app\\.js/.test(e.name))[0]||{};return [Math.round(n.domContentLoadedEventEnd||0),Math.round(n.loadEventEnd||0),Math.round(r.responseEnd||0)]})()")
    m = await metrics(cdp)
    print('PERF', W, H, 'cpu/%d' % rate, 'start: ready after %.2f s (html parsed %d ms, page loaded %d ms), js %.0f ms, style %.0f ms, layout %.0f ms, nodes %d, js heap %.1f MB, listeners %d'
          % (ready, nav[0], nav[1], 1000 * m['ScriptDuration'], 1000 * m['RecalcStyleDuration'], 1000 * m['LayoutDuration'], m['Nodes'], m['JSHeapUsedSize'] / 1e6, m['JSEventListeners']))
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')")
    await pg.wait_for_timeout(1200)
    return ctx, pg, cdp

async def idle(pg, cdp, tag, pages):
    for v in pages:
        await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(1500)
        a = await metrics(cdp); await pfStart(pg); await pg.wait_for_timeout(4000); r = await pfStop(pg); b = await metrics(cdp)
        print('PERF', WHO, tag, 'idle', v, diff(a, b, 4.0), '|', frames(r['fr']), '| long tasks', len(r['lt']), max(r['lt'] or [0]), 'ms')

async def stick(pg, cdp, tag, secs=3.0, prof=False):
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
    box = await pg.evaluate("(function(){var e=[...document.querySelectorAll('#boardGrid .pad,#boardGrid .stk,#boardGrid .bdv')].find(x=>x.getBoundingClientRect().width>30);if(!e) return null;var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height,e.className.baseVal===undefined?e.className:'svg']})()")
    if not box: print('PERF', tag, 'stick: no joystick found'); return
    cx, cy, R = box[0] + box[2] / 2, box[1] + box[3] / 2, min(box[2], box[3]) * .35
    async def drive():
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy, 'id': 1}]})
        n = int(secs * 60); import math
        for i in range(n):
            a = i / 30 * math.pi
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx + R * math.cos(a), 'y': cy + R * math.sin(a), 'id': 1}]})
            await asyncio.sleep(1 / 60)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    a = await metrics(cdp); await pfStart(pg)
    if prof: await profile(cdp, drive(), tag + ' stick')
    else: await drive()
    r = await pfStop(pg); b = await metrics(cdp)
    print('PERF', WHO, tag, 'stick (%s)' % box[4][:30], diff(a, b, secs), '|', frames(r['fr']), '|', evs(r['ev']), '| long tasks', len(r['lt']), max(r['lt'] or [0]), 'ms')

async def lite(pg, cdp, tag):
    # the same joystick drag with the app's own "lite" level 3 (fewer effects), to see what the effects cost
    await pg.evaluate("window.mk6Lite&&mk6Lite.set(3)"); await pg.wait_for_timeout(500)
    await stick(pg, cdp, tag + ' lite3')
    await pg.evaluate("window.mk6Lite&&mk6Lite.set(0)"); await pg.wait_for_timeout(300)

async def edit(pg, cdp, tag, shot):
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(800)
    dash = await pg.evaluate("document.documentElement.classList.contains('dash')")
    btn = '#dbEdit' if dash else '#bdEdit'
    await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(300)
    await pfStart(pg); t = await pg.evaluate("b=>{var t=performance.now();document.querySelector(b).click();return performance.now()-t}", btn); await pg.wait_for_timeout(400); r = await pfStop(pg)
    print('PERF', tag, 'edit on (dash=%s): click handler %.0f ms |' % (dash, t), evs(r['ev']))
    if shot: await pg.screenshot(path=os.path.join(OUT, 'perf-%s-edit.jpg' % tag.replace(' ', '_').replace('/', '')), type='jpeg', quality=45)
    # what can be touched in edit mode, and how big it is
    tg = await pg.evaluate("""(function(){var o=[];[...document.querySelectorAll('#boardGrid button,#boardGrid [role=button],#boardGrid .dw-rs,#boardGrid select,#boardGrid .bdw-lbl,#boardGrid .bdw-chip,button,[role=button],select')].filter(function(e){var r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&getComputedStyle(e).visibility!=='hidden'}).forEach(function(e){var r=e.getBoundingClientRect();if(r.width<1||r.height<1) return;o.push([(e.getAttribute('aria-label')||e.title||e.className||e.textContent||'').toString().slice(0,22),Math.round(r.width),Math.round(r.height)])});return o})()""")
    small = [x for x in tg if min(x[1], x[2]) < 40]
    print('PERF', tag, 'edit targets: %d, under 40 px: %d' % (len(tg), len(small)), small[:30])
    # tap a widget to pick it (the whole board is redrawn), then drag it and drag its resize corner
    w = await pg.evaluate("(function(){var e=[...document.querySelectorAll('#boardGrid .bdw')].find(x=>x.getBoundingClientRect().width>40&&!x.querySelector('.pad,.stk'));if(!e) return null;var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    if not w: print('PERF', tag, 'edit: no widget'); return
    x, y = w[0] + w[2] * .5, w[1] + w[3] * .6
    await pfStart(pg)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 2}]})
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(600)
    r = await pfStop(pg); print('PERF', WHO, tag, 'edit tap to pick:', evs(r['ev']), '| long tasks', r['lt'])
    if shot: await pg.screenshot(path=os.path.join(OUT, 'perf-%s-picked.jpg' % tag.replace(' ', '_').replace('/', '')), type='jpeg', quality=45)
    for mode in ('move', 'resize'):
        w = await pg.evaluate("(function(){var e=document.querySelector('#boardGrid .bdw.sel')||[...document.querySelectorAll('#boardGrid .bdw')].find(x=>x.getBoundingClientRect().width>40&&!x.querySelector('.pad,.stk'));var r=e.getBoundingClientRect(),q=e.querySelector('.dw-rs');var s=q?q.getBoundingClientRect():null;return [r.left,r.top,r.width,r.height,s?[s.left+s.width/2,s.top+s.height/2,s.width]:null]})()")
        if mode == 'move': sx, sy = w[0] + w[2] * .5, w[1] + w[3] * .6
        elif w[4]: sx, sy = w[4][0], w[4][1]
        else: print('PERF', tag, 'edit resize: no corner handle'); continue
        a = await metrics(cdp); await pfStart(pg)
        async def go():
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': sx, 'y': sy, 'id': 3}]})
            for i in range(40):
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': sx - i * 3, 'y': sy + i * 1.5, 'id': 3}]}); await asyncio.sleep(1 / 60)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await profile(cdp, go(), tag + ' edit ' + mode, top=8)
        await pg.wait_for_timeout(500); r = await pfStop(pg); b = await metrics(cdp)
        moved = await pg.evaluate("(function(){var e=document.querySelector('#boardGrid .bdw.sel');return e?e.getAttribute('style').slice(0,80):'-'})()")
        print('PERF', WHO, tag, 'edit', mode, diff(a, b, 1.2), '|', frames(r['fr']), '|', evs(r['ev']), '| long tasks', r['lt'], '| after:', moved, '| corner', w[4] and round(w[4][2]))
    await pg.evaluate("b=>document.querySelector(b).click()", btn)

async def css(pg, tag):
    r = await pg.evaluate("""(function(){var n=0,kf=0,sel=0;for(var s of document.styleSheets){try{for(var r of s.cssRules){n++;if(r.type===7) kf++;if(r.selectorText) sel+=r.selectorText.split(',').length}}catch(_){}}
      var all=document.querySelectorAll('*'),inf=0,shadow=0,blur=0,shown=0;for(var e of all){if(!e.getClientRects().length) continue;shown++;var c=getComputedStyle(e);
        if(c.animationName!=='none'&&c.animationIterationCount==='infinite'&&c.animationPlayState==='running') inf++;if(c.boxShadow!=='none') shadow++;if((c.backdropFilter||c.webkitBackdropFilter||'none')!=='none'||(c.filter&&c.filter!=='none')) blur++}
      var t=performance.now();document.documentElement.classList.add('__x');document.body.offsetHeight;document.documentElement.classList.remove('__x');document.body.offsetHeight;var full=performance.now()-t;
      return [n,kf,sel,all.length,shown,inf,shadow,blur,Math.round(full*10)/10]})()""")
    print('PERF', tag, 'css: rules %d (keyframes %d, selectors %d), elements %d (on screen %d), endless animations %d, shadows %d, blur/filter %d, one full restyle %.1f ms' % tuple(r))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--enable-blink-features=LayoutInstabilityAPI'])
        for nm, (W, H, dpr) in LAY.items():
            if os.environ.get('PERF_QUICK') and 'land' not in nm: continue
            for rate in ((1, 4) if not os.environ.get('PERF_QUICK') else (4,)):
                tag = '%s cpu/%d' % (nm, rate)
                try:
                    ctx, pg, cdp = await open_page(b, W, H, dpr, rate)
                    await css(pg, tag)
                    await idle(pg, cdp, tag, ['drive'] if os.environ.get('PERF_QUICK') else (['home', 'drive', 'models', 'settings', 'h-hubs'] if rate == 4 else ['drive']))
                    await stick(pg, cdp, tag, prof=(rate == 4))
                    if rate == 4: await lite(pg, cdp, tag)
                    if 'land' in nm or rate == 4: await edit(pg, cdp, tag, shot=('land' in nm and (rate == 1 or os.environ.get('PERF_QUICK'))))
                    if pg.errs: print('PERF', tag, 'page errors', pg.errs[:5])
                    await ctx.close()
                except Exception as e:
                    print('PERF', tag, 'FAILED', repr(e)[:300])
        # idle profile on the Drive page, slowed: what runs when nobody touches the phone
        try:
            ctx, pg, cdp = await open_page(b, 873, 393, 2.75, 4)
            await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
            await profile(cdp, asyncio.sleep(5), 'redmi-land cpu/4 idle drive', top=20)
            await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(1500)
            await profile(cdp, asyncio.sleep(5), 'redmi-land cpu/4 idle h-hubs', top=12)
            await ctx.close()
        except Exception as e:
            print('PERF idle profile FAILED', repr(e)[:300])
        await b.close()
    import base64
    for f in sorted(os.listdir(OUT)):
        if f.startswith('perf-'): print('SHOT', f, base64.b64encode(open(os.path.join(OUT, f), 'rb').read()).decode())

asyncio.run(main())

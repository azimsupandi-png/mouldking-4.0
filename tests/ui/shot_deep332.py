"""Build 332 study (Azim: "Boleh buat 1,2 & 3?"): measure only, changes nothing.
1) Where the page's elements live at start (per screen), and where start-up time goes.
2) Which code makes the browser work out styles or layout again in the middle of a frame (forced), while the joystick
   is pushed and while the board sits still, from a Chrome trace with call stacks."""
import asyncio, os, json, math, collections
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'deep'}; exec(compile(src, 'test_ui.py', 'exec'), g)
P = {'__file__': os.path.join(HERE, 'perf_326.py'), '__name__': 'pm'}
exec(compile(open(os.path.join(HERE, 'perf_326.py')).read().rsplit('asyncio.run(main())', 1)[0].replace("exec(compile(src, 'test_ui.py', 'exec'), g)", "pass"), 'perf', 'exec'), P)
CENSUS = """(function(){var o=[];function cnt(e){return e.getElementsByTagName('*').length}
  [...document.body.children].forEach(function(e){o.push(['body>'+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:''),cnt(e),e.hidden||getComputedStyle(e).display==='none'?'hidden':'shown'])});
  var m=document.querySelector('main');if(m)[...m.children].forEach(function(e){o.push(['main>'+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:''),cnt(e),e.hidden||getComputedStyle(e).display==='none'?'hidden':'shown'])});
  o.sort(function(a,b){return b[1]-a[1]});return [document.getElementsByTagName('*').length,o.slice(0,30)]})()"""
async def startup_profile(b, W, H):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); await pg.add_init_script(g['STUB'] + P['seed']() + P['HI'])
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {'interval': 200}); await cdp.send('Profiler.start')
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=60000); await pg.wait_for_timeout(500)
    p = (await cdp.send('Profiler.stop'))['profile']
    nodes = {n['id']: n for n in p['nodes']}; par = {}
    for n in p['nodes']:
        for c in n.get('children', []): par[c] = n['id']
    dts = p.get('timeDeltas', []); tot = collections.Counter(); self_ = collections.Counter()
    for i, s in enumerate(p.get('samples', [])):
        dt = dts[i] if i < len(dts) else 0; cf = nodes[s]['callFrame']
        self_['%s:%d' % (cf['functionName'] or '(anon)', cf['lineNumber'] + 1)] += dt
        seen = set(); x = s
        while x is not None:
            c = nodes[x]['callFrame']; k = '%s:%d' % (c['functionName'] or '(anon)', c['lineNumber'] + 1)
            if c['url'] and k not in seen: seen.add(k); tot[k] += dt
            x = par.get(x)
    for k, v in self_.most_common(15): print('START self %7.1fms %s' % (v / 1000, k))
    for k, v in tot.most_common(30): print('START total %7.1fms %s' % (v / 1000, k))
    c = await pg.evaluate(CENSUS); print('CENSUS elements', c[0])
    for r in c[1]: print('CENSUS', r)
    await ctx.close()
CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'blink.user_timing', 'disabled-by-default-blink.debug']
def forced(trace, tag):
    ev = json.loads(trace)['traceEvents'] if isinstance(trace, (bytes, str)) else trace
    by = collections.Counter(); dur = collections.Counter(); kinds = collections.Counter()
    for e in ev:
        if e.get('name') not in ('UpdateLayoutTree', 'Layout') or e.get('ph') not in ('X', 'B'): continue
        bd = (e.get('args') or {}).get('beginData') or {}; st = bd.get('stackTrace') or (e.get('args') or {}).get('data', {}).get('stackTrace')
        kinds[e['name'] + (' forced' if st else ' frame')] += 1
        if not st: continue
        top = ' <- '.join('%s:%d' % (f.get('functionName') or '(anon)', (f.get('lineNumber') or 0) + 1) for f in st[:3])
        by[e['name'] + ' ' + top] += 1; dur[e['name'] + ' ' + top] += e.get('dur', 0)
    print('FORCED', tag, dict(kinds))
    ec = [((e.get('args') or {}).get('elementCount') or ((e.get('args') or {}).get('data') or {}).get('elementCount') or 0) for e in ev if e.get('name') == 'UpdateLayoutTree']
    ec = [x for x in ec if x]
    if ec: ec.sort(); print('RESTYLE', tag, 'elements per restyle: n %d, median %d, p90 %d, max %d, total %d' % (len(ec), ec[len(ec) // 2], ec[int(len(ec) * .9)], ec[-1], sum(ec)))
    ss = collections.Counter(); sa = collections.Counter()
    for e in ev:
        if e.get('name') != 'SelectorStats': continue
        for r in ((e.get('args') or {}).get('selector_stats') or {}).get('selector_timings', []):
            ss[r.get('selector')] += r.get('elapsed (us)', 0); sa[r.get('selector')] += r.get('match_attempts', 0)
    for k, v in ss.most_common(20): print('SELECTOR', tag, '%7.1fms attempts %d' % (v / 1000, sa[k]), (k or '')[:150])
    for k, n in by.most_common(25): print('FORCED', tag, n, 'x', '%.1fms' % (dur[k] / 1000), k)
async def traced(b, W, H, tag, board=None, hi=None):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); await pg.add_init_script(g['STUB'] + (board or P['seed']()) + (hi or P['HI']))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=60000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(1500)
    await b.start_tracing(page=pg, categories=CATS); await pg.wait_for_timeout(3000); forced(await b.stop_tracing(), tag + ' idle drive')
    box = await pg.evaluate("(function(){var e=[...document.querySelectorAll('#boardGrid .pad,#boardGrid .stk')].find(x=>x.getBoundingClientRect().width>30);if(!e) return null;var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    if box:
        cx, cy, R = box[0] + box[2] / 2, box[1] + box[3] / 2, min(box[2], box[3]) * .35
        await b.start_tracing(page=pg, categories=CATS)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy, 'id': 1}]})
        for i in range(120):
            a = i / 30 * math.pi
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx + R * math.cos(a), 'y': cy + R * math.sin(a), 'id': 1}]}); await asyncio.sleep(1 / 60)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        forced(await b.stop_tracing(), tag + ' stick')
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await startup_profile(b, 873, 393)
        await traced(b, 873, 393, 'redmi-land')
        await traced(b, 393, 873, 'redmi-port')
        await b.close()
asyncio.run(main())

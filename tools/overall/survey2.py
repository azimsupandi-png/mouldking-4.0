"""Second overall review (build 258): full pictures of every page and a few numbers from the real app, to ground new
recommendations. Read-only: the app code is not changed. Run: python tools/overall/survey2.py OUTDIR
Expects _min.html + _min_app.js (terser copy) beside index.html when the minified start-up time should be measured."""
import asyncio, os, sys, json, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import open_app, HTML, BUSY_PORT, BUSY_LAND, ASSETS

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/c2survey')
MIN = os.path.join(ASSETS, '_min.html')
VIEWS = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'safety', 'backup', 'h-prob', 'h-help', 'h-wire', 'h-bud', 'h-cal',
         'h-wck', 'h-diag', 'h-hubs', 'd-rec', 'd-seq', 'd-qa', 's-disp', 's-ctl', 'm-tilt', 'm-pad']
NOHINT = "localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6hint_mhold','1');"
# things you can tap that are smaller than 40 px either way (Android asks for 48 dp)
SMALL = """(()=>{const out=[];document.querySelectorAll('main button, main input, main select, main [role=button], main a, header button').forEach(e=>{
  const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;
  if(e.type==='range'){if(r.height<28)out.push('range '+Math.round(r.height));return}
  if(r.width<40||r.height<40)out.push((e.textContent||e.getAttribute('aria-label')||e.id||e.tagName).trim().slice(0,24)+' '+Math.round(r.width)+'x'+Math.round(r.height))});
  return {n:out.length,list:out.slice(0,12),h:document.scrollingElement.scrollHeight}})()"""
DRAWS = """(async()=>{const g=document.getElementById('boardGrid');let n=0;const mo=new MutationObserver(m=>n+=m.length);
  mo.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
  const st=Date.now();while(Date.now()-st<1200){await new Promise(r=>setTimeout(r,150))}mo.disconnect();return n})()"""

async def shot(pg, name, full=True):
    await pg.wait_for_timeout(400)
    await pg.screenshot(path=os.path.join(OUT, name), full_page=full)

async def startup(b, html, label, info, throttle=4, runs=3):
    ts = []
    for i in range(runs):
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        pg = await ctx.new_page()
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': throttle})
        await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        from common import STUB, seed
        await pg.add_init_script(STUB + NOHINT + seed(BUSY_PORT))
        t0 = time.time()
        await pg.goto('file://' + html + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=60000)
        ts.append(round((time.time() - t0) * 1000))
        await ctx.close()
    info['startup_' + label] = ts
    print('startup', label, ts, flush=True)

async def coverage(b, info):
    """Which CSS rules ever match, and how much of app.js runs, during a tour of every page."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    pg = await ctx.new_page()
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.startPreciseCoverage', {'callCount': False, 'detailed': False})
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); await cdp.send('CSS.startRuleUsageTracking')
    sheets = {}
    cdp.on('CSS.styleSheetAdded', lambda e: sheets.__setitem__(e['header']['styleSheetId'], e['header']))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    from common import STUB, seed
    await pg.add_init_script(STUB + NOHINT + seed(BUSY_PORT))
    await pg.goto('file://' + HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=30000)
    await pg.wait_for_timeout(800)
    js0 = await cdp.send('Profiler.takePreciseCoverage')
    await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();document.getElementById('hubConn').click();onHubState('ready')")
    for v in VIEWS:
        try:
            await pg.evaluate("v=>{document.querySelectorAll('.gedit').forEach(e=>e.remove());mk6Go(v)}", v); await pg.wait_for_timeout(400)
        except Exception as e: print('tour', v, e)
    try:
        await pg.evaluate("mk6Go('drive');document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.getElementById('bdAdd').click()"); await pg.wait_for_timeout(500)
    except Exception as e: print('tour edit', e)
    js1 = await cdp.send('Profiler.takePreciseCoverage')
    use = await cdp.send('CSS.stopRuleUsageTracking')
    def js_used(cov):
        for s in cov['result']:
            if s['url'].endswith('app.js'):
                fn = s['functions']; total = fn[0]['ranges'][0]['endOffset'] if fn and fn[0]['ranges'] else 0
                # block-level ranges are not asked for, so a function counts as run when its own range has count > 0
                unused = 0
                for f in fn:
                    r = f['ranges'][0]
                    if r['count'] == 0: unused += r['endOffset'] - r['startOffset']
                return {'total': total, 'unused_fn_bytes': unused}
        return None
    info['js_startup'] = js_used(js0); info['js_tour'] = js_used(js1)
    used = {}; tot = {}
    for r in use['ruleUsage']:
        sid = r['styleSheetId']; n = r['endOffset'] - r['startOffset']
        tot[sid] = tot.get(sid, 0) + n
        if r['used']: used[sid] = used.get(sid, 0) + n
    info['css'] = [{'len': sheets.get(s, {}).get('length'), 'rule_bytes': tot[s], 'used_bytes': used.get(s, 0),
                    'rules': sum(1 for r in use['ruleUsage'] if r['styleSheetId'] == s),
                    'rules_used': sum(1 for r in use['ruleUsage'] if r['styleSheetId'] == s and r['used'])} for s in tot]
    print('coverage', json.dumps({k: info[k] for k in ('js_startup', 'js_tour', 'css')}), flush=True)
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # every page, full length, with the busy board
        ctx, pg = await open_app(b, HTML, BUSY_PORT, dsf=1, go='home', extra=NOHINT)
        small = {}
        for v in VIEWS:
            try:
                await pg.evaluate("v=>{document.querySelectorAll('.gedit').forEach(e=>e.remove());mk6Go(v);window.scrollTo(0,0)}", v)
                await pg.wait_for_timeout(700)
                small[v] = await pg.evaluate(SMALL)
                await shot(pg, 'v-%s.png' % v)
            except Exception as e: print('view', v, e)
        info['small'] = small
        # off-Drive drawing with a joystick on the board
        for v in ['home', 'settings', 'drive']:
            await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(1500)
            info.setdefault('draws', {})[v] = await pg.evaluate(DRAWS)
        # edit mode and the widget picker
        try:
            await pg.evaluate("mk6Go('drive');window.scrollTo(0,0);document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(600)
            await shot(pg, 'e-edit.png')
            await pg.evaluate("document.getElementById('bdAdd').click()"); await pg.wait_for_timeout(600)
            await shot(pg, 'e-add.png')
        except Exception as e: print('edit', e)
        info['errors'] = pg.errors[:5]
        await ctx.close()
        ctx, pg = await open_app(b, HTML, BUSY_LAND, 858, 384, dash=True, dsf=1, extra=NOHINT)
        await shot(pg, 'v-drive-land.png', full=False); await ctx.close()
        for v in ['home', 'settings', 'models']:
            ctx, pg = await open_app(b, HTML, BUSY_LAND, 858, 384, dsf=1, go=v, extra=NOHINT)
            await shot(pg, 'land-%s.png' % v, full=False); await ctx.close()
        try: await coverage(b, info)
        except Exception as e: print('coverage failed', e)
        await startup(b, HTML, 'full', info)
        if os.path.exists(MIN): await startup(b, MIN, 'min', info)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'survey.json'), 'w'), indent=1)
    print(json.dumps(info, indent=1))

if __name__ == '__main__':
    asyncio.run(main())

"""Real screenshots of the silver pulse as the board comes in (fix on build 250).

Renders the real app (index.html + app.js) in headless Chromium, puts every widget in its entry state and
holds the animations at the peak of the pulse (150 ms of 500 ms), then saves:
  before-landscape.png  landscape Dashboard build 250 as shipped (build 250 as shipped)
  after-landscape.png   landscape Dashboard with the fix
  before-portrait.png / after-portrait.png   portrait Drive board, build 250 and with the fix
  before-models.png / after-models.png       My Models cards stepping in, build 250 and with the fix
  before-models-rim.png / after-models-rim.png  My Models at rest: build 250, and with the Board's steel rim
Run: python tests/ui/shot_silver_pulse.py OUTDIR
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, 'app', 'src', 'main', 'assets')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots')
# build 250 as shipped (written by the workflow with: git show db08255:app/src/main/assets/index.html)
before = os.path.join(ASSETS, '_before_fix.html')

HOLD = """(()=>{var g=document.getElementById('boardGrid');g.classList.add('bd-in');
  var ws=[...g.querySelectorAll(':scope > .bdw')].filter(x=>x.getClientRects().length);ws.forEach(x=>x.classList.add('bd-on'));
  document.getAnimations().forEach(a=>{var n=a.animationName||'';a.pause();a.currentTime=(n==='bdPulse'||n==='bdGlow')?150:(n==='bdIn'?420:0)});
  return ws.length})()"""

async def shot(b, html, w, h, name):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page()
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();mk6Go('drive')")
    await pg.wait_for_timeout(1800)
    n = await pg.evaluate(HOLD)
    await pg.wait_for_timeout(100)
    await pg.screenshot(path=os.path.join(OUT, name))
    print(name, w, h, 'widgets', n, 'dash', await pg.evaluate("document.documentElement.classList.contains('dash')"))
    await ctx.close()

MHOLD = """(()=>{var cs=[...document.querySelectorAll('#mList .v2-mcard')].filter(x=>x.getClientRects().length);
  cs.forEach(x=>{x.classList.remove('mc-wait');x.classList.add('mc-on')});
  document.getAnimations().forEach(a=>{var n=a.animationName||'';a.pause();a.currentTime=(n==='bdPulse'||n==='bdGlow')?150:(n==='mcIn'?420:0)});
  return cs.length})()"""

async def models_shot(b, html, w, h, name):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page()
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("(()=>{var g=document.getElementById('gSkip');if(g)g.click();var S=__t.store,p=S.profiles[0];['Bulldozer','Crane'].forEach((n,i)=>{var q=JSON.parse(JSON.stringify(p));q.id='px'+i;q.name=n;S.profiles.push(q)});__t.save();mk6Go('models')})()")
    await pg.wait_for_timeout(1800)
    n = await pg.evaluate(MHOLD)
    await pg.wait_for_timeout(100)
    await pg.screenshot(path=os.path.join(OUT, name))
    print(name, w, h, 'cards', n)
    await ctx.close()

async def models_rest(b, html, w, h, name):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page()
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("(()=>{var g=document.getElementById('gSkip');if(g)g.click();var S=__t.store,p=S.profiles[0];['Bulldozer','Crane','Car / Truck','Excavator'].forEach((n,i)=>{var q=JSON.parse(JSON.stringify(p));q.id='px'+i;q.name=n;q.cfg=Object.assign({},q.cfg,{accent:i+1});S.profiles.push(q)});__t.save();mk6Go('models')})()")
    await pg.wait_for_timeout(2000)
    await pg.screenshot(path=os.path.join(OUT, name))
    print(name, w, h)
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        after = os.path.join(ASSETS, 'index.html')
        await shot(b, before, 915, 412, 'before-landscape.png')
        await shot(b, after, 915, 412, 'after-landscape.png')
        await shot(b, before, 412, 915, 'before-portrait.png')
        await shot(b, after, 412, 915, 'after-portrait.png')
        await models_shot(b, before, 412, 915, 'before-models.png')
        await models_shot(b, after, 412, 915, 'after-models.png')
        await models_rest(b, before, 412, 915, 'before-models-rim.png')
        await models_rest(b, after, 412, 915, 'after-models-rim.png')
        await b.close()
    os.remove(before)

asyncio.run(main())

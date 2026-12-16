"""Build 258 pictures and numbers from the real app: the gap between the top bar and the first thing on every page,
before (build 257, _before.html + _before_app.js written by the workflow) and after. Run: python tests/ui/shot_b258.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b251 import STUB
from shot_b252 import seed, ROOT, HTML

ASSETS = os.path.dirname(HTML)
BEFORE = os.path.join(ASSETS, '_before.html')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b258'))
VIEWS = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'safety', 'backup', 'h-prob', 'h-help', 'h-wire', 'h-bud', 'h-cal',
         'h-wck', 'h-diag', 'h-hubs', 'd-rec', 'd-seq', 'd-qa', 's-disp', 's-ctl', 'm-tilt', 'm-pad']
# the top of the first thing drawn in main, against the bottom of the top bar; and the chain of blocks that leads to it
GAP = """(()=>{const bar=document.querySelector('header.bar').getBoundingClientRect().bottom;let best=1e9,who='';
  document.querySelectorAll('main *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return;const cs=getComputedStyle(e);
    if(cs.visibility==='hidden'||+cs.opacity===0)return;if(r.top<best-0.5){best=r.top;who=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')}});
  const m=document.querySelector('main'),chain=[];let box=m;
  for(let l=0;l<5&&box;l++){const f=[...box.children].find(c=>!c.hidden&&c.offsetHeight>0);if(!f)break;const cs=getComputedStyle(f);
    chain.push((f.id||f.className.split(' ')[0]||f.tagName)+' mt'+parseFloat(cs.marginTop)+' pt'+parseFloat(cs.paddingTop)+' '+cs.display);box=f}
  return {gap:Math.round(best-bar),first:who,mainPad:parseFloat(getComputedStyle(m).paddingTop),chain:chain.join(' > ')}})()"""

async def run(b, html, tag, info):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.add_init_script(STUB + seed("[{k:'f',c:0,w:2},{k:'s',c:1,w:1},{k:'s',c:2,w:1}]", False))
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(500)
    res = {}
    for v in VIEWS:
        try:
            await pg.evaluate("v=>{document.querySelectorAll('.gedit').forEach(e=>e.remove());mk6Go(v)}", v)
            await pg.wait_for_timeout(700)
            r = await pg.evaluate(GAP); r['v'] = await pg.evaluate("document.documentElement.getAttribute('data-v')")
            res[v] = r
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-{v}.png'), clip={'x': 0, 'y': 0, 'width': 390, 'height': 300})
            print(tag, v, json.dumps(r))
        except Exception as e:
            print(tag, v, 'failed', e)
    res['errors'] = errs[:3]
    info[tag] = res
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if os.path.exists(BEFORE):
            try: await run(b, BEFORE, 'before', info)
            except Exception as e: print('before failed', e)
        await run(b, HTML, 'after', info)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'jarak.json'), 'w'), indent=1)

if __name__ == '__main__':
    asyncio.run(main())

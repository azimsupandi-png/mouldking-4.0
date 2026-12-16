"""Build 256 pictures from the real app: the phone camera widget on a landscape FPV-style board
(the side buttons must be whole), and the WiFi camera. Run: python tests/ui/shot_b256.py OUTDIR"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b251 import STUB
from shot_b252 import seed, ROOT, HTML

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b256'))
BTN = """(()=>{const x=document.querySelector('#boardGrid .bdw[data-k=cam] .camx'),q=x.getBoundingClientRect();
  return Math.round(q.width)+'x'+Math.round(q.height)+' '+[...x.querySelectorAll('.cam-b')].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)+(r.right<=q.right+.5?'':' CUT')+(()=>{const e=document.elementFromPoint(r.left+r.width*.8,r.top+r.height/2);return e&&b.contains(e)?' tap-ok':' tap-'+(e?e.tagName+'.'+(e.className.baseVal!==undefined?e.className.baseVal:e.className):'none')})()}).join(',')})()"""
FPV = """(()=>{const z={cam:[220,8,417,240]};document.querySelectorAll('#boardGrid .dw').forEach(e=>{const v=z[e.dataset.k];if(!v)return;
  Object.assign(e.style,{left:v[0]+'px',top:v[1]+'px',width:v[2]+'px',height:v[3]+'px'})})})()"""

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        board = "[{k:'s',c:4,w:1},{k:'s',c:5,w:1},{k:'cam',c:0,d:1,w:2},{k:'s',c:2,w:1},{k:'s',c:3,w:1},{k:'j',c:4,d:5,w:2},{k:'j',c:2,d:3,w:2}]"
        ctx = await b.new_context(viewport={'width': 858, 'height': 384}, device_scale_factor=2, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        await pg.add_init_script(STUB + seed(board, True))
        await pg.goto('file://' + HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
        try: await pg.wait_for_function("(()=>{var v=document.querySelector('#boardGrid video.camv');return v&&v.videoWidth>0})()", timeout=10000)
        except Exception: pass
        await pg.wait_for_timeout(800)
        print('phone cam as laid out:', await pg.evaluate(BTN))
        await pg.screenshot(path=os.path.join(OUT, 'landskap-fpv.png'))
        await pg.evaluate(FPV); await pg.wait_for_timeout(400)
        print('phone cam 417x240:', await pg.evaluate(BTN))
        await pg.locator('#boardGrid .dw[data-k=cam], #boardGrid .bdw[data-k=cam]').first.screenshot(path=os.path.join(OUT, 'kamera-417x240.png'))
        print('errors', errs[:3]); await ctx.close(); await b.close()

if __name__ == '__main__':
    asyncio.run(main())

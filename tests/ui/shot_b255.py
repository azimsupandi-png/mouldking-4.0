"""Build 255 pictures from the real app: the new pedals with the value at the top right
(idle, BRAKE held, reversing, GAS pressed), portrait like Azim's phone and landscape at his sizes.
Run: python tests/ui/shot_b255.py OUTDIR"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b252 import page, AZ, ROOT

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b255'))
PD = """([s,y,up])=>{const b=document.querySelector('#boardGrid .bdw[data-k=pd] .pd-p.'+s),r=b.getBoundingClientRect();
  b.dispatchEvent(new PointerEvent(up?'pointerup':'pointerdown',{bubbles:true,cancelable:true,pointerId:9,clientX:r.left+r.width/2,clientY:r.top+r.height*y,buttons:up?0:1}))}"""
W = "[...document.querySelectorAll('#boardGrid .bdw[data-k=pd] .pd-p')].map(e=>Math.round(e.getBoundingClientRect().width)).join('/')+' '+document.querySelector('#boardGrid .bdw[data-k=pd] .pd-v').textContent"

async def states(pg, tag):
    loc = pg.locator('#boardGrid .dw[data-k=pd], #boardGrid .bdw[data-k=pd]').first
    await loc.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
    print(tag, 'idle', await pg.evaluate(W)); await loc.screenshot(path=os.path.join(OUT, tag + '-1-diam.png'))
    await pg.evaluate(PD, ['brk', .6, False]); await pg.wait_for_timeout(300)
    print(tag, 'brake', await pg.evaluate(W)); await loc.screenshot(path=os.path.join(OUT, tag + '-2-brake.png'))
    await pg.wait_for_timeout(1300)
    print(tag, 'reverse', await pg.evaluate(W)); await loc.screenshot(path=os.path.join(OUT, tag + '-3-undur.png'))
    await pg.evaluate(PD, ['brk', .6, True]); await pg.wait_for_timeout(500)
    await pg.evaluate(PD, ['gas', .85, False]); await pg.wait_for_timeout(900)
    print(tag, 'gas', await pg.evaluate(W)); await loc.screenshot(path=os.path.join(OUT, tag + '-4-gas.png'))
    await pg.evaluate(PD, ['gas', .85, True]); await pg.wait_for_timeout(300)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg = await page(b, "[{k:'wn',c:0,w:2,r:30},{k:'pd',c:1,w:2}]", 384, 800, False)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
        await states(pg, 'potret')
        print('errors', pg.errors[:3]); await ctx.close()
        land = "[{k:'wn',c:0,w:2,r:45},{k:'pd',c:1,w:2},{k:'dm',w:1},{k:'jg',c:2,w:2},{k:'sw',c:3,w:2,dps:90,a:-35,ps:[0,91,150]}]"
        ctx, pg = await page(b, land, 858, 384, True)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
        await pg.evaluate(AZ); await pg.wait_for_timeout(400)
        await states(pg, 'landskap')
        await pg.screenshot(path=os.path.join(OUT, 'landskap-penuh.png'))
        print('errors', pg.errors[:3]); await ctx.close()
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())

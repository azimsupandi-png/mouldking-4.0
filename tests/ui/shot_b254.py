"""Build 254 pictures from the real app: the new winch crane (rope in, half out, all out),
the turret dial while saving P1-P3 (it keeps its size) and the board at Azim's sizes.
Run: python tests/ui/shot_b254.py OUTDIR"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b252 import page, AZ, ROOT

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b254'))
DIAL = "Math.round(document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').ownerSVGElement.getBoundingClientRect().height)"

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        land = ("[{k:'wn',c:0,w:2,r:45},{k:'pd',c:1,w:2},{k:'dm',w:1},{k:'jg',c:2,w:2},"
                "{k:'sw',c:3,w:2,dps:90,a:-35,ps:[0,91,150]}]")
        ctx, pg = await page(b, land, 858, 384, True)
        await pg.evaluate(AZ); await pg.wait_for_timeout(500)
        await pg.screenshot(path=os.path.join(OUT, 'landskap-az.png'))
        for r, tag in [(0, 'win-tali-masuk'), (45, 'win-separuh'), (100, 'win-semua-keluar')]:
            await pg.evaluate("__t.C.board[0].r=%d" % r); await pg.wait_for_timeout(900)
            await pg.locator('#boardGrid .dw[data-k=wn]').first.screenshot(path=os.path.join(OUT, tag + '.png'))
        h0 = await pg.evaluate(DIAL)
        await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=sw] .swp-sv').click()"); await pg.wait_for_timeout(400)
        h1 = await pg.evaluate(DIAL)
        await pg.locator('#boardGrid .dw[data-k=sw]').first.screenshot(path=os.path.join(OUT, 'turret-simpan.png'))
        print('dial height before/while saving', h0, h1)
        print('errors', pg.errors[:3])
        await ctx.close()
        port = "[{k:'wn',c:0,w:2,r:60},{k:'pd',c:1,w:2},{k:'sw',c:3,w:2,dps:90,a:40,ps:[0,91,null]}]"
        ctx, pg = await page(b, port, 384, 800, False)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(OUT, 'potret.png'), full_page=True)
        print('errors', pg.errors[:3])
        await ctx.close()
        await b.close()

asyncio.run(main())

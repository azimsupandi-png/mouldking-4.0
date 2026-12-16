"""Build 262 pictures from the real app: back to 3 hubs per model (Azim's pick after the 6-hub research).
Before = build 261 (_before.html + _before_app.js), after = this branch. Both open Azim's own six-hub model.
Run: python tests/ui/shot_b262.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b260 import open_page, clean, CH, BOARD, HTML, BEFORE

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/b262')
VP = (384, 854)  # Azim's phone in CSS pixels
# Azim's screenshot from build 261: O/O M1, 6.0 M2, 4.0 M3, 6.0 M1, 6.0 M3, 4.0 M1
AZIM = "hubs:[0,1,2,0,2,0],hubT:[40,6,4,6,6,4],hubId:'ae18'," + CH + ",board:" + BOARD


async def shots(b, info):
    os.makedirs(OUT, exist_ok=True)
    for tag, html in (('before', BEFORE), ('after', HTML)):
        if not os.path.exists(html): continue
        ctx, pg = await open_page(b, html, AZIM, vp=VP)
        try:
            await pg.evaluate("var h=document.getElementById('hbat');if(h){h.hidden=false;h.textContent='91%'}mk6Go('home')"); await pg.wait_for_timeout(1500); await clean(pg)
            await pg.evaluate("window.scrollTo(0,0)")
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-home.png'), animations='disabled')
            await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(900); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-hubs.png'), animations='disabled')
            await ctx.close()
            ctx, pg = await open_page(b, html, AZIM, vp=(VP[1], VP[0]))
            await pg.evaluate("var h=document.getElementById('hbat');if(h){h.hidden=false;h.textContent='91%'}mk6Go('drive')"); await pg.wait_for_timeout(1300); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-drive-landscape.png'), animations='disabled')
        except Exception as e:
            print(tag, 'failed', e); info.setdefault('failed', []).append([tag, str(e)[:200]])
        info[tag] = {'errors': pg.errs[:3]}
        print(tag, 'errors', pg.errs[:3])
        await ctx.close()
    ctx, pg = await open_page(b, HTML, AZIM, vp=VP)
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(600)
    await pg.evaluate("document.getElementById('sNew').click()"); await pg.wait_for_timeout(900)
    await pg.screenshot(path=os.path.join(OUT, 'after-whats-new.png'), animations='disabled')
    await ctx.close()


async def main():
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await shots(b, info)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'), indent=1)

if __name__ == '__main__':
    asyncio.run(main())

"""Build 261 pictures from the real app: the fixes after Azim tried build 260 on his phone.
Before = build 260 (_before.html + _before_app.js), after = this branch. Both with the same 6-hub model.
Run: python tests/ui/shot_b261.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b260 import open_page, clean, SIX, HTML, BEFORE

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/b261')
VP = (384, 854)  # Azim's phone in CSS pixels


async def shots(b, info):
    os.makedirs(OUT, exist_ok=True)
    for tag, html in (('before', BEFORE), ('after', HTML)):
        if not os.path.exists(html): continue
        ctx, pg = await open_page(b, html, SIX, vp=VP)
        try:
            await pg.evaluate("var h=document.getElementById('hbat');if(h){h.hidden=false;h.textContent='62%'}mk6Go('home')"); await pg.wait_for_timeout(1500); await clean(pg)
            # 1: top bar and hub tabs on Home with 6 hubs
            await pg.evaluate("window.scrollTo(0,0)")
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-home-6hubs.png'), animations='disabled')
            # 3: Gamepad page after looking at Pad 2 and going back to Pad 1
            await pg.evaluate("mk6Go('m-pad');window.mk6GpTab&&mk6GpTab('s')"); await pg.wait_for_timeout(800)
            await pg.evaluate("document.querySelector('#gpPads [data-pk=\"1\"]').click()"); await pg.wait_for_timeout(600)
            await pg.evaluate("window.mk6NoteFold&&mk6NoteFold()"); await pg.wait_for_timeout(300)
            await pg.evaluate("var n=document.querySelector('#padCard .nf-row .nf-i');if(n) n.click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('#gpPads [data-pk=\"0\"]').click()"); await pg.wait_for_timeout(600); await clean(pg)
            await pg.evaluate("document.getElementById('padCard').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-gamepad-pad1.png'), animations='disabled')
            # 4: a button-job picker caught while it closes (the stutter Azim filmed)
            await pg.evaluate("mk6GpTab('b')"); await pg.wait_for_timeout(600)
            ok = await pg.evaluate("""(()=>{__t.store.prefs.anim='on';var b=document.querySelector('#gpMap .pk-btn');if(!b) return false;b.scrollIntoView({block:'center'});b.click();
              var l=document.querySelector('.pk-ov .pk-list');if(l) l.scrollTop=120;mk6PickClose();var g=document.querySelector('.ex-ghost');if(!g) return false;g.remove=function(){};
              document.getAnimations().forEach(a=>{try{a.pause();a.currentTime=60}catch(_){}});return true})()""")
            await pg.wait_for_timeout(200)
            if ok:
                await pg.screenshot(path=os.path.join(OUT, f'{tag}-picker-closing.png'))
            await pg.evaluate("document.querySelectorAll('.ex-ghost').forEach(g=>Element.prototype.remove.call(g))")
            # top bar in landscape on Drive
            await ctx.close()
            ctx, pg = await open_page(b, html, SIX, vp=(VP[1], VP[0]))
            await pg.evaluate("var h=document.getElementById('hbat');if(h){h.hidden=false;h.textContent='62%'}mk6Go('drive')"); await pg.wait_for_timeout(1300); await clean(pg)
            await pg.screenshot(path=os.path.join(OUT, f'{tag}-drive-landscape.png'), animations='disabled')
        except Exception as e:
            print(tag, 'failed', e); info.setdefault('failed', []).append([tag, str(e)[:200]])
        info[tag] = {'errors': pg.errs[:3]}
        print(tag, 'errors', pg.errs[:3])
        await ctx.close()
    if True:
        # What's new for build 261
        ctx, pg = await open_page(b, HTML, SIX, vp=VP)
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

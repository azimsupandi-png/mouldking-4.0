"""Build 263 pictures from the real app: one build number, and Check for updates in builds from main.
Run: python tests/ui/shot_b263.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b260 import open_page, clean, CH, BOARD, HTML

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/b263')
VP = (384, 854)  # Azim's phone in CSS pixels
MODEL = "hubs:[0,1,2],hubT:[6,6,6]," + CH + ",board:" + BOARD
MAIN = ("window.MK6Bridge.appInfo=function(){return JSON.stringify({name:'1.4',build:263,date:'2026-12-15',label:'MK6 Widgets',upd:true})};"
        "window.MK6Bridge.openUrl=function(){};"
        "window.MK6Bridge.checkUpdate=function(){setTimeout(function(){onUpdate(JSON.stringify({name:'MK6 Widgets (build 264)',apk:'https://github.com/azimsupandi-png/x.apk',page:'',"
        "notes:'An example of the note a newer build shows.'}))},50)};")


async def shots(b, info):
    os.makedirs(OUT, exist_ok=True)
    ctx, pg = await open_page(b, HTML, MODEL, vp=VP)
    try:
        await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(700); await clean(pg)
        await pg.evaluate("var e=document.getElementById('sUpd');if(e) e.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, 'after-settings-test-build.png'), animations='disabled')
        await pg.evaluate(MAIN + "document.getElementById('sUpd').click()"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=os.path.join(OUT, 'after-update-found.png'), animations='disabled')
        await pg.evaluate("[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent==='Later'}).forEach(function(x){x.click()})"); await pg.wait_for_timeout(200)
        await pg.evaluate("var e=document.getElementById('sUpd');if(e) e.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, 'after-settings-main-build.png'), animations='disabled')
        await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('sNew').click()"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=os.path.join(OUT, 'after-whats-new.png'), animations='disabled')
    except Exception as e:
        print('failed', e); info['failed'] = str(e)[:200]
    info['errors'] = pg.errs[:3]
    print('errors', pg.errs[:3])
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

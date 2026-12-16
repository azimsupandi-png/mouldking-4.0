"""Pictures of the real app (Playwright, fake Android bridge): the smart motor servo box of build 271.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml (by hand), not part of the tests."""
import asyncio, os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)

async def box(pg, name):
    await pg.wait_for_timeout(400)
    el = await pg.query_selector('#chCard details.adv')
    await el.scroll_into_view_if_needed()
    # bars and toasts that float over the page would cover the box in a tall picture
    await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest('#chCard')) e.style.visibility='hidden'})")
    await el.screenshot(path=os.path.join(OUT, name))

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx, pg = await g['page'](b, 390, 844)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("__t.C.hubs=[0,1,2];__t.save();__t.switchProfile(__t.store.active)"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.MK6Bridge.hallPos=function(){};window.MK6Bridge.hallZero=function(){}")
        await pg.evaluate("document.getElementById('hubT0').value='16';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('mCh').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(400)
        set_ = "([c,v])=>{var x=document.querySelector('.hmbox '+c);x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}))}"
        await pg.evaluate(set_, ['.hm', '1'])
        await pg.evaluate(set_, ['.ha', '-60']); await pg.evaluate(set_, ['.hb', '90'])
        await box(pg, '1-servo-not-connected.png')
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
        await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(500)
        await pg.evaluate("onHallPos(0,0,32917)")
        await pg.evaluate("var x=document.querySelector('.hmbox .hsym');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))")
        await pg.evaluate("var x=document.querySelector('.hmbox .ht');x.value='45';x.dispatchEvent(new Event('input',{bubbles:true}))")
        await box(pg, '2-servo-connected-test.png')
        await pg.evaluate("var x=document.querySelector('.hmbox .ht');x.dispatchEvent(new Event('change',{bubbles:true}))")
        await pg.evaluate(set_, ['.hm', '2'])
        await box(pg, '3-end-stops.png')
        await pg.evaluate(set_, ['.hm', '1'])
        await pg.evaluate("document.querySelector('.hmbox .hmr [data-r=\"1\"]').click()")
        await box(pg, '4-servo-high-range.png')
        # build 272: Home with three hubs, Hub 2 chosen (the yellow pill slid there)
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelectorAll('#nhTabs button')[1]&&document.querySelectorAll('#nhTabs button')[1].click()"); await pg.wait_for_timeout(700)
        await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')) e.style.visibility='hidden'})")
        el = await pg.query_selector('#nhTabs')
        if el:
            await el.screenshot(path=os.path.join(OUT, '5-home-hub-tabs.png'))
        print('errors:', pg.errors)
        await ctx.close(); await b.close()
    print(sorted(os.listdir(OUT)))
    # the pictures also go into the log as base64 lines (SHOT name:part:text), for readers who can't open the artifact
    import base64
    for n in sorted(os.listdir(OUT)):
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

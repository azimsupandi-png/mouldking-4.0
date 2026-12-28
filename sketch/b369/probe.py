"""Where the scroll bars of the block editor stand, build by build (369: two grey lines on the canvas)."""
import asyncio, json, os, sys
sys.path.insert(0, 'tests/ui'); import test_bugs as T
from playwright.async_api import async_playwright
STEPS = [dict(t='drive', d=1)]
M = """()=>{var g=__t.pge(),ws=g.ws,R=e=>{if(!e) return null;var r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>Math.round(v))},q=s=>document.querySelector('.pge '+s),m=ws.getMetrics(),t=ws.getToolbox();
 return {box:R(q('.pge-ws')),svg:R(q('.blocklySvg')),cached:ws.getCachedParentSvgSize(),tool:R(q('.blocklyToolbox')),toolH:t.getHeight(),toolW:t.getWidth(),view:[m.viewWidth,m.viewHeight],scr:[m.scrollWidth,m.scrollHeight],
  h:R(q('.blocklyMainWorkspaceScrollbar.blocklyScrollbarHorizontal .blocklyScrollbarHandle')),v:R(q('.blocklyMainWorkspaceScrollbar.blocklyScrollbarVertical .blocklyScrollbarHandle')),foot:R(q('.pge-foot')),
  bars:[...document.querySelectorAll('.pge .blocklyScrollbarHandle')].map(e=>e.closest('svg').getAttribute('class')+' '+R(e)+' '+getComputedStyle(e.closest('svg')).display+' '+getComputedStyle(e).opacity)}}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tag, root in [x.split('=') for x in sys.argv[1:]]:
            T.HTML = 'file://' + root + '/app/src/main/assets/index.html'
            for w, h, light in ((360, 805, 0), (413, 924, 0), (393, 873, 1), (310, 690, 0), (873, 393, 0)):
                if tag != 'new' and (w, h) not in ((360, 805), (873, 393)): continue
                try:
                    ctx, pg, finger = await T.opened(b, w, h, link=False)
                    await pg.evaluate("l=>{if(l){__t.store.prefs.ui='light';__t.save()}__t.C.seq=[{id:'a1',name:'My route',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[0,1,2,3,4,5,6,7,8,9].map(i=>({t:'wait',d:i+1}))}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')}", light)
                    await pg.wait_for_timeout(400); await pg.evaluate("(document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks')||document.getElementById('seqBlocks')).click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=15000)
                    for ms in (50, 1500):
                        await pg.wait_for_timeout(ms); print(tag, w, h, 'open+%d' % ms, json.dumps(await pg.evaluate(M)), flush=True)
                    await pg.screenshot(path='/tmp/out/%s-%d-open.png' % (tag, w))
                    await pg.evaluate("Blockly.svgResize(__t.pge().ws)"); await pg.wait_for_timeout(200); print(tag, w, h, 'svgResize', json.dumps(await pg.evaluate(M)))
                    await finger('touchStart', w * .7, h * .3)
                    for i in range(12): await finger('touchMove', w * .7 - i * 10, h * .3 - i * 9); await pg.wait_for_timeout(16)
                    await pg.screenshot(path='/tmp/out/%s-%d-drag.png' % (tag, w)); await finger('touchEnd'); await pg.wait_for_timeout(2500); print(tag, w, h, 'pan', json.dumps(await pg.evaluate(M)))
                    await pg.evaluate("window.dispatchEvent(new Event('resize'))"); await pg.wait_for_timeout(300); print(tag, w, h, 'resize', json.dumps(await pg.evaluate(M)))
                    await pg.screenshot(path='/tmp/out/%s-%d-pan.png' % (tag, w)); await ctx.close()
                except Exception as e: print(tag, w, h, 'ERR', str(e)[:400], flush=True)
        await b.close()
asyncio.run(main())

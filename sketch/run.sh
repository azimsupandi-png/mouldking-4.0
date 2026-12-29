#!/bin/bash
# What to draw goes here (see .github/workflows/pictures.yml). Real app screens only; files into /tmp/out.
cat > /tmp/p.py <<'P'
import asyncio, sys, json
sys.path.insert(0,'tests/ui'); import test_bugs as T
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w,h,ui,an in ((393,873,'light','on'),(393,873,'dark','on'),(393,873,'dark','off'),(393,873,'light','off'),(413,924,'light','on'),(924,413,'dark','on')):
            ctx,pg,finger=await T.opened(b,w,h,link=False)
            await pg.evaluate("([u,a])=>{__t.store.prefs.ui=u;__t.store.prefs.anim=a;__t.C.seq=[{id:'a1',name:'My route',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[0,1,2,3,4,5,6,7,8,9].map(i=>({t:'wait',d:i+1}))}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')}",[ui,an]); await pg.wait_for_timeout(500)
            await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws"); await pg.wait_for_timeout(700)
            x,y=await pg.evaluate("()=>{var t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),a=document.querySelector('.pge-ws').getBoundingClientRect(),y=(innerWidth>innerHeight?a.bottom:t.top)-24;return [a.right-40,y]}")
            await pg.evaluate("()=>{window.__e=[];['pointerdown','pointermove','pointerup','pointercancel'].forEach(t=>addEventListener(t,e=>__e.push(t.slice(7)+':'+(e.target.id||e.target.getAttribute&&e.target.getAttribute('class')||e.target.tagName)),true))}")
            e=await pg.evaluate("([x,y])=>document.elementsFromPoint(x,y).slice(0,5).map(e=>e.tagName+'.'+(e.getAttribute('class')||e.id))",[x,y])
            await finger('touchStart',x,y)
            for i in range(1,13): await finger('touchMove',x-i*5,y-i*8); await pg.wait_for_timeout(16)
            await pg.screenshot(path='/tmp/out/%d-%s-%s.png'%(w,ui,an)); await finger('touchEnd'); await pg.wait_for_timeout(200)
            print('PR',w,h,ui,an,await pg.evaluate("[__t.pge().ws.scrollX,__t.pge().ws.scrollY]"),e,json.dumps(await pg.evaluate("__e.slice(0,4).concat(__e.slice(-2))")),flush=True); await ctx.close()
asyncio.run(main())
P
cp /tmp/p.py tests/ui/zz_p.py; python3 tests/ui/zz_p.py

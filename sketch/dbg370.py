import asyncio,sys
sys.path.insert(0,'tests/ui')
src=open('tests/ui/test_bugs.py',encoding='utf-8').read(); G={'__file__':'tests/ui/test_bugs.py'}; exec(compile(src,'tb','exec'),G)
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for first in (0,1):
            ctx,pg,finger=await G['opened370'](b,360,805,'dark','off',(6,4,6))
            if first: await G['scene370'](pg,'drive',["T('#bdLock')"])
            await pg.evaluate("window.__e=[];['pointerdown','pointermove','pointerup','pointercancel','touchstart','click'].forEach(t=>addEventListener(t,e=>__e.push(t+' '+e.target.tagName+'.'+(e.target.getAttribute&&e.target.getAttribute('class')||e.target.id)+' '+Math.round(e.clientY||0)),true))")
            for page,st,sel in (('drive',["__t.wsEdit(__t.C.board.find(x=>x.k==='s')||{k:'s',c:0,d:1,w:1})","TO('#gEdit .cved-g','center')"],'#gEdit .cved-h[data-i="1"]'),('d-rec',["TO('#recDeck','center')"],'#recDeck .rp-knob')):
                await G['scene370'](pg,page,st); q=await pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,e=document.elementFromPoint(x,y);return [x,y,e&&e.outerHTML.slice(0,200),r.width]}",sel); print(first,page,q)
                R="[document.querySelector('#gEdit .cved-p')&&document.querySelector('#gEdit .cved-p').getAttribute('d').slice(0,300),document.querySelector('#recBar .rp-knob').style.left,document.getElementById('recPos').textContent,document.getElementById('recDur').textContent]"
                print(await pg.evaluate(R)); await finger('touchStart',q[0],q[1])
                for i in range(1,9): await finger('touchMove',q[0]+(12*i if page!='drive' else 0),q[1]+(3*i if page=='drive' else 0)); await pg.wait_for_timeout(16)
                print(await pg.evaluate(R)); await finger('touchEnd'); print(await pg.evaluate("__e.splice(0).slice(0,14)"))
            print(pg.errors); await ctx.close()
asyncio.run(main())

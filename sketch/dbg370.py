import asyncio,sys
sys.path.insert(0,'tests/ui')
src=open('tests/ui/test_bugs.py',encoding='utf-8').read(); G={'__file__':'tests/ui/test_bugs.py'}; exec(compile(src,'tb','exec'),G)
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx,pg,finger=await G['opened370'](b,360,805,'dark','off',(6,4,6))
        R="JSON.stringify([__t.C.rec.map(r=>[r.id,r.dur,r.pts&&r.pts.length]),!!__t.S.play,__t.S.play&&__t.S.play.paused,!!__t.S.rec,document.querySelector('#recBar .rp-knob').style.left,document.getElementById('recPos').textContent,document.getElementById('recDur').textContent,document.getElementById('recStat').textContent,document.getElementById('recDeck').dataset.s])"
        async def bar(n):
            await G['scene370'](pg,'d-rec',["TO('#recDeck','center')"]); q=await pg.evaluate("(()=>{const r=document.querySelector('#recDeck .rp-knob').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,e=document.elementFromPoint(x,y);return [x,y,e&&e.outerHTML.slice(0,90)]})()"); a=await pg.evaluate(R)
            await finger('touchStart',q[0],q[1])
            for i in range(1,9): await finger('touchMove',q[0]+11*i,q[1]); await pg.wait_for_timeout(16)
            await pg.wait_for_timeout(100); print('A',n,q,a,await pg.evaluate(R)); await finger('touchEnd'); await pg.wait_for_timeout(100)
        await bar('start')
        for n,(page,st) in list(G['S370'].items())+[('ws s',('drive',["__t.wsEdit(__t.C.board.find(x=>x.k==='s')||{k:'s',c:0,d:1,w:1})"]))]:
            await G['scene370'](pg,page,st); await finger('touchStart',180,483)
            for i in range(1,9): await finger('touchMove',180,483-30*i); await pg.wait_for_timeout(16)
            await finger('touchEnd'); await pg.wait_for_timeout(100); await bar(n)
        await ctx.close()
asyncio.run(main())

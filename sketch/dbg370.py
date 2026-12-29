import asyncio,sys
sys.path.insert(0,'tests/ui')
src=open('tests/ui/test_bugs.py',encoding='utf-8').read(); G={'__file__':'tests/ui/test_bugs.py'}; exec(compile(src,'tb','exec'),G)
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx,pg,finger=await G['opened370'](b,360,805,'dark','off',(6,4,6))
        R="JSON.stringify([__t.C.rec.map(r=>[r.id,r.dur,r.pts&&r.pts.length]),!!__t.S.play,__t.S.play&&__t.S.play.paused,!!__t.S.rec,document.querySelector('#recBar .rp-knob').style.left,document.getElementById('recPos').textContent,document.getElementById('recDur').textContent,document.getElementById('recStat').textContent,document.getElementById('recDeck').dataset.s])"
        for k in range(2):
            await G['scene370'](pg,'d-rec',["TO('#recDeck','center')"]); q=await pg.evaluate("(()=>{const r=document.querySelector('#recDeck .rp-knob').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); print('A',q,await pg.evaluate(R))
            await finger('touchStart',*q)
            for i in range(1,9): await finger('touchMove',q[0]+12*i,q[1]); await pg.wait_for_timeout(16)
            await pg.wait_for_timeout(100); print('B',await pg.evaluate(R)); await finger('touchEnd'); await pg.wait_for_timeout(500); print('C',await pg.evaluate(R))
            await G['scene370'](pg,'d-rec',["T('.rp-main')"]); print('D',await pg.evaluate(R))
        await ctx.close()
asyncio.run(main())

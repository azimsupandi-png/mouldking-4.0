import asyncio,sys,os
sys.path.insert(0,os.path.dirname(__file__))
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'test_ui.py');__file__=P;exec(open(P).read().rsplit('asyncio.run(main())',1)[0])
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx,pg=await page(b,413,924,True); cdp=await ctx.new_cdp_session(pg)
        await pg.goto(HTML+'?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
        await pg.evaluate("__t.C.seq=[{id:'a1',name:'All',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:"+"[{t:'run',c:0,p:60,d:2,e:0},{t:'run',c:0,p:60,d:2,e:1},{t:'set',c:0,p:50},{t:'stop',c:-1},{t:'light',c:5,p:100,d:2,e:0,m:1},{t:'light',c:5,p:60,d:2,e:0,m:0},{t:'wait',d:1},{t:'all',s:[{t:'wait',d:1},{t:'grp',s:[{t:'wait',d:1}]}]},{t:'if',q:{k:'tilt',v:1},s:[{t:'wait',d:1}]},{t:'if',q:{k:'dist',c:3,v:10},s:[{t:'wait',d:1}],x:[{t:'wait',d:1}]},{t:'if',q:{k:'col',c:3,v:9},s:[{t:'wait',d:1}]},{t:'rep',n:3,s:[{t:'wait',d:1}]},{t:'for',s:[{t:'wait',d:1}]}]"+"}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById('seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__ev=[];['pointerdown','pointerup','pointercancel','click','touchstart'].forEach(k=>document.addEventListener(k,e=>__ev.push(k+' '+Math.round(e.clientX||0)+','+Math.round(e.clientY||0)+' '+(e.target.getAttribute&&e.target.getAttribute('class')||e.target.nodeName).slice(0,40)),true))")
        async def T(t,x=0,y=0): await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
        for center in (1,):
            for ty in ('p_start','p_run','p_runs','p_set','p_stop','p_light','p_lights','p_wait','p_all','p_grp','p_if','p_tilt','p_ife','p_dist','p_col','p_rep','p_for'):
                at=await pg.evaluate("([ty,c])=>{var W=__t.pge().ws,b=W.getAllBlocks(true).find(b=>b.type===ty);if(c)W.centerOnBlock(b.id);var i=b.getSvgRoot().querySelector('image').getBoundingClientRect();return [i.left+i.width/2,i.top+i.height/2]}",[ty,center]); await pg.wait_for_timeout(150)
                pre=await pg.evaluate("([x,y])=>[(e=>e.getAttribute('class')||e.nodeName)(document.elementFromPoint(x,y)),!!document.querySelector('.pk-ov'),Blockly.Gesture.inProgress(),document.activeElement.className.baseVal||document.activeElement.className||document.activeElement.nodeName]",at)
                await T('touchStart',*at); await pg.wait_for_timeout(120); d=await pg.evaluate("document.querySelectorAll('.blocklyPathSelected').length"); await T('touchEnd'); await pg.wait_for_timeout(450)
                o=await pg.evaluate("[(document.querySelector('.pk-ov h3,.pk-ov b')||{}).textContent,document.querySelectorAll('.pk-ov').length]")
                c=0
                while c<4 and await pg.evaluate("!!document.querySelector('.pk-ov')&&(mk6Back(),true)"): c+=1; await pg.wait_for_timeout(250)
                print('DBG',center,ty,[round(v) for v in at],pre,'sel',d,'sheet',o,'closes',c,await pg.evaluate("__ev.splice(0).join(' | ')"),pg.errors[-1:],flush=True)
asyncio.run(main())

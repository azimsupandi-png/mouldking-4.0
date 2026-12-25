"""temporary: what stays behind after the block editor closes; the finger swipe in the block list"""
import asyncio,os,json,base64
HERE=os.path.dirname(os.path.abspath(__file__));src=open(os.path.join(HERE,'test_ui.py'),encoding='utf-8').read().rsplit('asyncio.run(main())',1)[0]
g={'__file__':os.path.join(HERE,'test_ui.py'),'__name__':'x'};exec(compile(src,'t','exec'),g)
async def main():
    async with g['async_playwright']() as p:
        b=await p.chromium.launch();ctx,pg=await g['page'](b);await pg.goto(g['HTML']+'?mk6test');await pg.wait_for_function('window.mk6Ready===true');cdp=await ctx.new_cdp_session(pg)
        await pg.evaluate("window.__dis=[]")
        for i in range(8):
            await pg.evaluate("mk6Go('d-seq');document.getElementById('seqBlocks').click()");await pg.wait_for_selector('.pge .blocklyToolboxCategory');await pg.wait_for_timeout(60)
            await pg.evaluate("(()=>{var W=__t.pge().ws,d=W.dispose;W.dispose=function(){try{return d.call(W)}catch(e){__dis.push(String(e.stack).slice(0,300));throw e}}})()")
            await pg.evaluate("mk6Back()");await pg.wait_for_timeout(100)
            for _ in range(2): await cdp.send('HeapProfiler.collectGarbage')
            print('N',i,(await cdp.send('Memory.getDOMCounters'))['nodes'],await pg.evaluate("document.querySelectorAll('*').length"))
        print('DIS',await pg.evaluate("__dis"))
        try:
            d=await cdp.send('DOM.getDetachedDomNodes')
            def walk(n):
                a=n.get('attributes',[]);return n['nodeName']+'.'+dict(zip(a[::2],a[1::2])).get('class','')[:40]+'('+','.join(walk(c) for c in n.get('children',[]))[:300]+')'
            c={}
            for x in d['detachedNodes']:
                k=walk(x['treeNode']);c[k]=c.get(k,0)+1
            for k,v in sorted(c.items(),key=lambda q:-q[1])[:40]: print('DET',v,k[:300])
        except Exception as e: print('DET err',str(e)[:300])
        await ctx.close()
        ctx,pg=await g['page'](b,413,924,touch=True);await pg.goto(g['HTML']+'?mk6test');await pg.wait_for_function('window.mk6Ready===true');cdp=await ctx.new_cdp_session(pg)
        await pg.evaluate("__t.C.seq=[{id:'s1',name:'Dig',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[0],z:null,mk:[]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')");await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById('seqBlocks').click()");await pg.wait_for_function("__t.pge().ws");await pg.wait_for_timeout(300)
        fly="(()=>{var W=__t.pge().ws,f=W.getFlyout(),b=f.getWorkspace().getTopBlocks(true)[0],q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),x=[q.left+18,q.top+q.height/2],h=document.elementFromPoint(x[0],x[1]);return [x[0],x[1],b.type,f.isVisible(),h&&h.outerHTML.slice(0,160),!!W.isDragging(),W.getAllBlocks().length]})()"
        async def cat(i):
            c=await pg.evaluate("i=>{var q=document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]}",i);await pg.touchscreen.tap(*c);await pg.wait_for_timeout(450)
        st="(()=>{var W=__t.pge().ws;return [W.getGesture&&!!W.currentGesture_,Blockly.Gesture.inProgress&&Blockly.Gesture.inProgress(),W.getToolbox().getSelectedItem()&&W.getToolbox().getSelectedItem().getName(),W.getFlyout().getWorkspace().currentGesture_&&1]})()"
        await pg.evaluate("window.__ev=[];['pointerdown','pointerup','pointercancel','click'].forEach(k=>document.addEventListener(k,e=>__ev.push(k+' '+Math.round(e.clientX)+' '+(e.target.getAttribute&&e.target.getAttribute('class')||e.target.nodeName).slice(0,30)),true))")
        for end in (30,20,4):
            await cat(3);a=await pg.evaluate(fly);print('F1',end,a[:4],await pg.evaluate(st))
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':200,'y':a[1]}]})
            for i in range(1,15): await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':200+(end-200)*i/14,'y':a[1]}]});await pg.wait_for_timeout(16)
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});await pg.wait_for_timeout(450);print('F2',end,(await pg.evaluate(fly))[:4],await pg.evaluate(st))
            await cat(1);print('F3',end,(await pg.evaluate(fly))[:4],await pg.evaluate(st),await pg.evaluate("__ev.splice(0).join(' | ')"))
        await b.close()
asyncio.run(main())

"""Widget ideas (Azim, Dec 19): Azim's landscape dashboard (OPPO Reno10 Pro+ size) in the real app.
For each idea: a picture of the widget now, then the same widget with the idea put into the page (mockup)."""
import asyncio, os, base64, json
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'probe'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = [{'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 'l', 'c': 4, 'w': 1, 'g': [12, 0, 6, 5]},
       {'k': 't', 'c': 0, 'y': 'latch', 'w': 1, 'g': [12, 5, 6, 5]}, {'k': 't', 'c': 0, 'y': 'led', 'w': 1, 'g': [12, 10, 6, 6]},
       {'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [18, 0, 16, 16]}, {'k': 'w', 'c': 0, 'd': 1, 'w': 1, 'g': [34, 0, 11, 6]},
       {'k': 'a', 'c': 0, 's': 60, 'w': 1, 'g': [34, 6, 10, 7]}, {'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 12, 6]},
       {'k': 't', 'c': 0, 'y': 'dir', 'w': 1, 'g': [18, 16, 16, 6]}]
def shot(fn):
    t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
    for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 924, 'height': 413}, device_scale_factor=3)
        pg = await ctx.new_page()
        await pg.add_init_script(g['STUB'])
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.ch[4].kind='light';__t.C.ch[0].name='Drive';__t.C.ch[1].name='Steering';__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", LAY)
        await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
        print('KINDS', json.dumps(await pg.evaluate("[...document.querySelectorAll('#boardGrid .dw')].map(e=>[e.dataset.k,e.innerText.replace(/\\s+/g,' ').slice(0,60),[...e.querySelectorAll('*')].slice(0,30).map(c=>c.tagName+'.'+(typeof c.className==='string'?c.className:'')).join(' ')])")))
        SEL = {'xy': ".dw[data-k=xy]", 'l': ".dw[data-k=l]", 'latch': ".dw:has(.tgl.latch)", 'led': ".dw:has(.tgl.led)", 'j': ".dw[data-k=j]", 'w': ".dw[data-k=w]", 'a': ".dw[data-k=a]", 's': ".dw[data-k=s]"}
        W = "(q)=>document.querySelector('#boardGrid '+q)"
        async def el_shot(i, fn):
            h = await pg.evaluate_handle(W, SEL[i]); await h.as_element().screenshot(path=os.path.join(OUT, fn)); shot(fn)
        async def both_shot(idx, fn):
            # a box around several widgets
            r = await pg.evaluate("(ix)=>{let a=1e9,b=1e9,c=0,d=0;ix.forEach(i=>{const q=document.querySelector('#boardGrid '+i).getBoundingClientRect();a=Math.min(a,q.left);b=Math.min(b,q.top);c=Math.max(c,q.right);d=Math.max(d,q.bottom)});return [a-4,b-4,c-a+8,d-b+8]}", idx)
            await pg.screenshot(path=os.path.join(OUT, fn), clip={'x': r[0], 'y': r[1], 'width': r[2], 'height': r[3]}); shot(fn)
        # switch some on so they look like Azim's
        await pg.evaluate("__t.rt.t[0]=60;__t.rt.t[4]=100")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(OUT, 'all-now.png')); shot('all-now.png')
        # 1: one on/off design: light (1), latch (2), led (3)
        await pg.evaluate("[['.dw[data-k=l]','1'],['.dw:has(.tgl.latch)','2'],['.dw:has(.tgl.led)','3']].forEach(([q,v])=>document.querySelector('#boardGrid '+q).setAttribute('data-i',v))")
        await both_shot(['.dw[data-i="1"]', '.dw[data-i="2"]', '.dw[data-i="3"]'], 'i1-now.png')
        await pg.evaluate("""()=>{const q=s=>document.querySelector('#boardGrid '+s);const src=q('.dw:has(.tgl.latch)').querySelector('.tgl.latch');
          [['.dw[data-i="1"]','BLINK','.qbtn'],['.dw[data-i="3"]','ON','.tgl.led']].forEach(([w,t,old])=>{const c=src.cloneNode(true);q(w).querySelector(old).replaceWith(c);
            const l=c.querySelector('.lbl');if(l){l.textContent=t;if(t.length>3) l.style.fontSize='.72em'}})}""")
        await pg.wait_for_timeout(300)
        await both_shot(['.dw[data-i="1"]', '.dw[data-i="2"]', '.dw[data-i="3"]'], 'i1-new.png')
        # 2: A/B switch (5): Joystick knob, full names
        await el_shot('w', 'i2-now.png')
        print('W5', json.dumps(await pg.evaluate("""()=>[...document.querySelector('#boardGrid .dw[data-k=w]').querySelectorAll('*')].map(e=>{const s=getComputedStyle(e);return [e.tagName,typeof e.className==='string'?e.className:'',s.backgroundImage.slice(0,40),s.textOverflow,e.childElementCount?'':e.textContent.slice(0,20)]})""")))
        await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw[data-k=w]');const kb=w.querySelector('.spsw>i');if(kb){kb.style.background='var(--kimg)';kb.style.boxShadow='0 6px 10px rgba(0,0,0,.6)'}
          w.querySelectorAll('*').forEach(e=>{const s=getComputedStyle(e);if(/url\\(/.test(s.backgroundImage)&&parseFloat(s.borderRadius)>0){e.style.background='var(--kimg)';e.style.backgroundSize='100% 100%'}
            if(s.textOverflow==='ellipsis'){e.style.whiteSpace='normal';e.style.overflow='visible';e.style.fontSize='calc('+s.fontSize+' * .82)';e.style.lineHeight='1.05'}})}""")
        await pg.wait_for_timeout(300)
        await el_shot('w', 'i2-new.png')
        # 3: auto-stop text that fits
        await el_shot('a', 'i3-now.png')
        await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw[data-k=a]');const sm=w.querySelector('.sesst small');if(!sm) return;
          const n=document.createElement('small');n.textContent='Limit 60 s \u270e';n.style.cssText=getComputedStyle(sm).cssText;n.style.whiteSpace='nowrap';sm.style.display='none';sm.after(n)}""")
        await pg.wait_for_timeout(300)
        await el_shot('a', 'i3-new.png')
        # 4: Joystick pushed all the way up: knob past the ring now; kept inside the ring
        c = await pg.evaluate("(()=>{const p=document.querySelector('#boardGrid .dw[data-k=j] .pad'),r=p.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.height]})()")
        await pg.mouse.move(c[0], c[1]); await pg.mouse.down(); await pg.mouse.move(c[0], c[1] - c[2], steps=5); await pg.wait_for_timeout(300)
        await el_shot('j', 'i4-now.png')
        await pg.evaluate("""()=>{const p=document.querySelector('#boardGrid .dw[data-k=j] .pad'),k=p.querySelector('.knob');const w=p.clientWidth,kw=k.offsetWidth;
          const inner=w/2-w*0.085;k.style.transform='translate(0px,'+(-(inner-kw/2-3)).toFixed(1)+'px)'}""")
        await pg.wait_for_timeout(100)
        await el_shot('j', 'i4-new.png')
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        # 5: slider at 100: knob past the end of the track now; kept inside the track
        await pg.evaluate("""()=>{const i=document.querySelector('#boardGrid .dw[data-k=s] input[type=range]:not(.ovr)');i.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));i.value=100;i.dispatchEvent(new Event('input',{bubbles:true}))}""")
        await pg.wait_for_timeout(500)
        await el_shot('s', 'i5-now.png')
        await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw[data-k=s]'),o=w.querySelector('.ovk'),t=w.querySelector('input.ovr').getBoundingClientRect(),r=o.getBoundingClientRect();
          const want=t.right-8-r.width/2,have=r.left+r.width/2,m=/translate\\(([-\\d.]+)px/.exec(o.style.transform),x=m?+m[1]:0;o.style.transform='translate('+(x+want-have).toFixed(1)+'px,0)'}""")
        await pg.wait_for_timeout(100)
        await el_shot('s', 'i5-new.png')
        await b.close()
asyncio.run(main2())

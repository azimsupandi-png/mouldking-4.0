"""Widget ideas set 2 (Azim, Dec 19: "Beri cadangan lain"): Azim's landscape dashboard (OPPO Reno10 Pro+ size) in the real app.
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

async def run(p, tag, vw, vh, dpr):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr)
    pg = await ctx.new_page()
    await pg.add_init_script(g['STUB'])
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.ch[4].kind='light';__t.C.ch[0].name='Drive';__t.C.ch[1].name='Steering';__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", LAY)
    await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
    await pg.evaluate("__t.rt.t[0]=60;__t.rt.t[4]=100")
    await pg.wait_for_timeout(600)
    print('DIR', json.dumps(await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw:has(.tgdir)');return w?[...w.querySelectorAll('*')].slice(0,25).map(e=>e.tagName+'.'+(typeof e.className==='string'?e.className:'')):null}""")))
    async def sh(q, fn):
        fn = tag + '-' + fn
        r = await pg.evaluate("(q)=>{const e=document.querySelector('#boardGrid '+q);e.scrollIntoView({block:'nearest',inline:'nearest'});const b=e.getBoundingClientRect(),t=Math.max(b.top,0),l=Math.max(b.left,0);return [l,t,Math.min(b.right,innerWidth)-l,Math.min(b.bottom,innerHeight)-t,b.top,b.bottom,scrollY]}", q)
        print('RECT', fn, r)
        await pg.screenshot(path=os.path.join(OUT, fn), clip={'x': r[0], 'y': r[1], 'width': r[2], 'height': r[3]}); shot(fn)
    J, S, A, D = '.dw[data-k=j]', '.dw[data-k=s]', '.dw[data-k=a]', '.dw:has(.tgdir)'
    # helper: a label at the right end of a widget's title row
    await pg.evaluate("""()=>{window.__hdr=(w,txt)=>{if(getComputedStyle(w).position==='static')w.style.position='relative';const t=w.querySelector('.bdw-h span')||w.querySelector('.bdw-h');
       const wr=w.getBoundingClientRect(),tr=t.getBoundingClientRect();let s=w.querySelector('.__hv');if(!s){s=document.createElement('span');s.className='__hv';w.appendChild(s)}
       s.textContent=txt;s.style.cssText='position:absolute;right:14px;top:'+(tr.top-wr.top)+'px;line-height:'+tr.height+'px;font:700 '+getComputedStyle(t).fontSize+' system-ui,sans-serif;color:#ffd84a;text-shadow:0 0 6px rgba(255,196,0,.45);z-index:9;pointer-events:none;letter-spacing:.02em'}}""")
    # Joystick held at about 70% up and to the right
    c = await pg.evaluate("(()=>{const p=document.querySelector('#boardGrid .dw[data-k=j] .pad'),r=p.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.height]})()")
    await pg.mouse.move(c[0], c[1]); await pg.mouse.down()
    await pg.mouse.move(c[0] + c[2] * 0.12, c[1] - c[2] * 0.2, steps=6); await pg.wait_for_timeout(400)
    await sh(J, 'j-now.png')
    info = await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw[data-k=j]'),p=w.querySelector('.pad'),k=p.querySelector('.knob');
       const pr=p.getBoundingClientRect(),kr=k.getBoundingClientRect(),wr=w.getBoundingClientRect();const R=pr.width/2,dx=kr.left+kr.width/2-(pr.left+R),dy=kr.top+kr.height/2-(pr.top+R);
       const T=R*0.915-kr.width/2,m=Math.min(1,Math.hypot(dx,dy)/T),a=Math.atan2(dy,dx);
       const ns='http://www.w3.org/2000/svg',sv=document.createElementNS(ns,'svg');sv.setAttribute('viewBox','-100 -100 200 200');
       sv.style.cssText='position:absolute;left:'+(pr.left-wr.left)+'px;top:'+(pr.top-wr.top)+'px;width:'+pr.width+'px;height:'+pr.height+'px;pointer-events:none;z-index:1';
       const N=48,col=m>0.8?'#E24B4A':m>0.55?'#EF9F27':'#1D9E75',half=m*Math.PI*0.5;
       for(let i=0;i<N;i++){const b=i/N*2*Math.PI-Math.PI;let d=Math.abs(((b-a+3*Math.PI)%(2*Math.PI))-Math.PI);const on=d<=half;
         const r1=90,r2=95,x1=Math.cos(b)*r1,y1=Math.sin(b)*r1,x2=Math.cos(b)*r2,y2=Math.sin(b)*r2,l=document.createElementNS(ns,'line');
         l.setAttribute('x1',x1);l.setAttribute('y1',y1);l.setAttribute('x2',x2);l.setAttribute('y2',y2);l.setAttribute('stroke-width','3.2');l.setAttribute('stroke-linecap','round');
         l.setAttribute('stroke',on?col:'rgba(150,160,175,.28)');if(on)l.setAttribute('style','filter:drop-shadow(0 0 3px '+col+')');sv.appendChild(l)}
       if(getComputedStyle(w).position==='static')w.style.position='relative';w.appendChild(sv);k.style.zIndex=3;
       return [Math.round(-dy/T*100),Math.round(dx/T*100),Math.round(m*100)]}""")
    print('JOY', tag, info)
    await pg.wait_for_timeout(100)
    await sh(J, 'j1-new.png')
    await pg.evaluate("document.querySelector('#boardGrid .dw[data-k=j] svg:last-of-type').remove()")
    await pg.evaluate("(v)=>__hdr(document.querySelector('#boardGrid .dw[data-k=j]'),'Y '+v[0]+'%  X '+v[1]+'%')", info)
    await pg.wait_for_timeout(100)
    await sh(J, 'j5-new.png')
    await pg.mouse.up(); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelectorAll('#boardGrid .__hv').forEach(e=>e.remove())")
    # slider at 62
    await pg.evaluate("""()=>{const i=document.querySelector('#boardGrid .dw[data-k=s] input[type=range]:not(.ovr)');i.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));i.value=62;i.dispatchEvent(new Event('input',{bubbles:true}))}""")
    await pg.wait_for_timeout(500)
    await sh(S, 's-now.png')
    await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw[data-k=s]'),o=w.querySelector('.ovk'),t=w.querySelector('input.ovr').getBoundingClientRect(),r=o.getBoundingClientRect(),wr=w.getBoundingClientRect();
       const f=document.createElement('div');f.className='__fill';const ih=t.height*0.44,x0=t.left+t.height*0.3,x1=r.left+r.width/2;
       f.style.cssText='position:absolute;pointer-events:none;z-index:1;left:'+(x0-wr.left)+'px;top:'+(t.top+(t.height-ih)/2-wr.top)+'px;width:'+(x1-x0)+'px;height:'+ih+'px;border-radius:'+ih+'px;background:linear-gradient(180deg,#ffd84a,#e0a400);box-shadow:0 0 10px rgba(255,196,0,.45)';
       if(getComputedStyle(w).position==='static')w.style.position='relative';w.appendChild(f);o.style.zIndex=4}""")
    await pg.wait_for_timeout(100)
    await sh(S, 's2-new.png')
    await pg.evaluate("document.querySelector('#boardGrid .__fill').remove()")
    await pg.evaluate("()=>__hdr(document.querySelector('#boardGrid .dw[data-k=s]'),'62%')")
    await pg.wait_for_timeout(100)
    await sh(S, 's5-new.png')
    # auto-stop: shrinking bar under the seconds
    await pg.mouse.up(); await pg.evaluate("window.scrollTo(0,0);document.querySelectorAll('#boardGrid,.board,main,body').forEach(e=>e.scrollTop=0)"); await pg.wait_for_timeout(300)
    await sh(A, 'a-now.png')
    await pg.evaluate("""()=>{const s=document.querySelector('#boardGrid .dw[data-k=a] .sesst');const n=parseInt(s.innerText)||60,v=Math.max(0,Math.min(1,n/60));
       const sm=s.querySelector('small');const w=s.closest('.dw'),sr=s.getBoundingClientRect(),wr=w.getBoundingClientRect();if(getComputedStyle(w).position==='static')w.style.position='relative';const bar=document.createElement('div');bar.style.cssText='position:absolute;z-index:3;left:'+(sr.left-wr.left+sr.width*0.08)+'px;width:'+(sr.width*0.84)+'px;top:'+(sr.bottom-wr.top+4)+'px;height:5px;border-radius:3px;background:rgba(150,160,175,.25);overflow:hidden';
       const col=v>0.45?'#1D9E75':v>0.2?'#EF9F27':'#E24B4A';bar.innerHTML='<i style="display:block;height:100%;width:'+(v*100).toFixed(0)+'%;background:'+col+';box-shadow:0 0 6px '+col+'"></i>';
       w.appendChild(bar)}""")
    await pg.wait_for_timeout(50)
    await sh(A, 'a3-new.png')
    # direction: red STOP
    await sh(D, 'd-now.png')
    await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw:has(.tgdir)');const bs=[...w.querySelectorAll('.tgdir > *')];const s=bs.find(e=>/STOP/i.test(e.textContent))||bs[1];
       s.style.borderColor='#E24B4A';s.style.boxShadow='0 0 10px rgba(226,75,74,.55), inset 0 0 0 1px rgba(226,75,74,.6)';s.style.background='linear-gradient(180deg,#3a1c1f,#22121a)';s.style.color='#ff8d8b';
       s.querySelectorAll('*').forEach(e=>{e.style.color='#ff8d8b';if(getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)')e.style.backgroundColor='#ff6b69'})}""")
    await pg.wait_for_timeout(100)
    await sh(D, 'd4-new.png')
    await b.close()
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        await run(p, 'oppo', 924, 413, 3)
        await run(p, 'redmi', 873, 393, 2.75)
asyncio.run(main2())

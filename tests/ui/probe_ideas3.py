"""Widget ideas set 3 (from the web: RC radios, BuWizz) (Azim, Dec 19: "Beri cadangan lain"): Azim's landscape dashboard (OPPO Reno10 Pro+ size) in the real app.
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

    await pg.evaluate("""()=>{window.__btn=(w,txt,css,on)=>{if(getComputedStyle(w).position==='static')w.style.position='relative';const b=document.createElement('div');b.className='__b';b.textContent=txt;
       b.style.cssText='position:absolute;z-index:6;pointer-events:none;display:flex;align-items:center;justify-content:center;border-radius:12px;font:800 12px system-ui,sans-serif;letter-spacing:.05em;'+
       (on?'background:linear-gradient(180deg,#ffd84a,#e0a400);color:#1a1405;box-shadow:0 0 10px rgba(255,196,0,.5),inset 0 1px 0 rgba(255,255,255,.6);border:1px solid #8a6a00;':
           'background:linear-gradient(180deg,#2e343f,#1a1e25);color:#d8dbe0;box-shadow:0 3px 6px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.14);')+css;w.appendChild(b);return b}}""")
    jw = "document.querySelector('#boardGrid .dw[data-k=j]')"
    clean = "document.querySelectorAll('#boardGrid .__b,#boardGrid .__hv,#boardGrid .__sv').forEach(e=>e.remove())"
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(500)
    await sh(J, 'j-now.png')
    # 1 trim buttons for steering (RC radios)
    await pg.evaluate("()=>{const w=" + jw + ";__btn(w,'\u25c0','left:10px;bottom:12px;width:36px;height:36px;font-size:15px');__btn(w,'\u25b6','right:10px;bottom:12px;width:36px;height:36px;font-size:15px');__hdr(w,'TRIM +3')}")
    await pg.wait_for_timeout(100); await sh(J, 't1-new.png'); await pg.evaluate(clean)
    # 2 dual rate chip (RC radios)
    await pg.evaluate("()=>{const w=" + jw + ",t=w.querySelector('.bdw-h').getBoundingClientRect(),wr=w.getBoundingClientRect();__btn(w,'D/R 50%','right:12px;top:'+(t.top-wr.top+t.height/2-13)+'px;height:26px;padding:0 10px',true);__btn(w,'100%','right:12px;top:'+(t.top-wr.top+t.height/2+18)+'px;height:22px;padding:0 8px;font-size:10px;opacity:.9')}")
    await pg.wait_for_timeout(100); await sh(J, 't2-new.png'); await pg.evaluate(clean)
    # 3 cruise: hold throttle after letting go (BuWizz constant speed)
    c = await pg.evaluate("(()=>{const p=document.querySelector('#boardGrid .dw[data-k=j] .pad'),r=p.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.height]})()")
    await pg.mouse.move(c[0], c[1]); await pg.mouse.down(); await pg.mouse.move(c[0], c[1] - c[2] * 0.14, steps=5); await pg.wait_for_timeout(300)
    tr = await pg.evaluate("document.querySelector('#boardGrid .dw[data-k=j] .knob').style.transform")
    await pg.mouse.up(); await pg.wait_for_timeout(700)
    await pg.evaluate("(tr)=>{const w=" + jw + ";const k=w.querySelector('.knob');k.style.transition='none';k.style.transform=tr;const t=w.querySelector('.bdw-h').getBoundingClientRect(),wr=w.getBoundingClientRect();__btn(w,'CRUISE','right:12px;top:'+(t.top-wr.top+t.height/2-13)+'px;height:26px;padding:0 10px',true);__btn(w,'Y 40%','right:12px;top:'+(t.top-wr.top+t.height/2+18)+'px;height:22px;padding:0 8px;font-size:10px;opacity:.9')}", tr)
    await pg.wait_for_timeout(30); await sh(J, 't3-new.png'); await pg.evaluate(clean)
    await pg.evaluate("()=>{const k=" + jw + ".querySelector('.knob');k.style.transform='';k.style.transition=''}")
    # 4 expo curve preview in the corner (RC radios)
    await pg.evaluate("""()=>{const w=document.querySelector('#boardGrid .dw[data-k=j]');if(getComputedStyle(w).position==='static')w.style.position='relative';
       const ns='http://www.w3.org/2000/svg',sv=document.createElementNS(ns,'svg');sv.setAttribute('class','__sv');sv.setAttribute('viewBox','0 0 64 44');
       sv.style.cssText='position:absolute;right:12px;top:8px;width:64px;height:44px;z-index:6;pointer-events:none;background:rgba(10,12,16,.75);border:1px solid rgba(255,255,255,.12);border-radius:8px';
       let d='';for(let i=0;i<=20;i++){const x=i/20,y=Math.pow(x,1.8);d+=(i?'L':'M')+(6+x*52).toFixed(1)+' '+(38-y*32).toFixed(1)}
       sv.innerHTML='<path d="M6 38H58M6 38V6" stroke="rgba(150,160,175,.4)" stroke-width="1"/><path d="M6 38L58 6" stroke="rgba(150,160,175,.35)" stroke-dasharray="2 2"/><path d="'+d+'" fill="none" stroke="#ffd84a" stroke-width="2"/><circle cx="'+(6+0.6*52)+'" cy="'+(38-Math.pow(0.6,1.8)*32)+'" r="3" fill="#fff" stroke="#ffd84a"/>';
       w.appendChild(sv)}""")
    await pg.wait_for_timeout(100); await sh(J, 't4-new.png'); await pg.evaluate(clean)
    await b.close()
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        await run(p, 'oppo', 924, 413, 3)
        await run(p, 'redmi', 873, 393, 2.75)
asyncio.run(main2())

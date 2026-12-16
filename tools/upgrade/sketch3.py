"""Upgrade ideas after build 259: pictures of the real app now, and the same screen with each idea put into the page
(a mock-up inside the real app; the app code is not changed). Run: python tools/upgrade/sketch3.py OUTDIR"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'overall'))
from common import open_app as _open, HTML

NOHINT = "localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6hint_mhold','1');"
async def open_app(*a, **k):
    k['extra'] = NOHINT + k.get('extra', '')
    return await _open(*a, **k)

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/up3')
CSS = """(css)=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}"""
BOARD = "[{k:'pd',c:1,w:2},{k:'sw',c:3,w:2,dps:90,a:-40,ps:[0,90,150],lbl:'Turret'},{k:'wn',c:0,w:2,r:35,lbl:'Hook',ps:[0,35,80]},{k:'s',c:2,w:2}]"
# a mapping for the cross button, so the row shows a forward job and its type
PADMAP = "(()=>{const C=window.__t.C;C.pad=C.pad||{};C.pad.map=C.pad.map||{};C.pad.map[0]='f2';C.pad.mt=C.pad.mt||{};})()"
OPENBTN = """(async()=>{mk6Go('m-pad');await new Promise(r=>setTimeout(r,500));
  const t=document.querySelector('#gpTabs button[data-gt=b]');if(t)t.click();await new Promise(r=>setTimeout(r,300));
  if(window.v2GpPress) window.v2GpPress(0);
  const g=document.querySelector('#gpPic g.gp-b[data-b="0"]');if(g)g.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  await new Promise(r=>setTimeout(r,500));
  const row=document.querySelector('#gpMap .pm.v2sel')||document.querySelector('#gpMap .pm');row.scrollIntoView({block:'center'});
  document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})})()"""

# 1 the cross button's job list with new jobs: Turret / Winch P1-P3, Cruise, drive mode
JOBS = """(()=>{const row=document.querySelector('#gpMap .pm.v2sel')||document.querySelector('#gpMap .pm');
  const p=document.createElement('div');p.className='zz-jl';
  const it=(t,n,on)=>'<div class="zz-ji'+(on?' on':'')+'">'+t+(n?'<i>NEW</i>':'')+'</div>';
  p.innerHTML='<div class="zz-jh">Cross does</div>'+it('C · Boom forward',0)+it('Turret: go to P1',1)+it('Turret: go to P2',1,1)+it('Turret: go to P3',1)
   +it('Hook winch: go to P1',1)+it('Hook winch: go to P2',1)+it('Hook winch: go to P3',1)+it('Cruise on / off',1)+it('Drive mode: Eco › Normal › Sport',1);
  row.after(p);p.scrollIntoView({block:'center'})})()"""
JOBS_CSS = """.zz-jl{margin:6px 0 10px;border:1.5px solid #ffc400;border-radius:14px;background:#15181e;padding:6px;box-shadow:0 8px 28px rgba(0,0,0,.5)}
.zz-jh{font:700 12px system-ui,sans-serif;color:#8a93a0;padding:4px 8px 6px;text-transform:uppercase;letter-spacing:.06em}
.zz-ji{display:flex;align-items:center;justify-content:space-between;padding:9px 10px;border-radius:10px;color:#e8e8ea;font:600 14px system-ui,sans-serif}
.zz-ji.on{background:rgba(255,196,0,.12);color:#ffd84a}
.zz-ji i{font:800 10px system-ui,sans-serif;font-style:normal;color:#111;background:#ffc400;border-radius:6px;padding:2px 6px}"""

# 2 a Step button type: each press moves the channel one step (here 25 %)
STEP = """(()=>{const row=document.querySelector('#gpMap .pm.v2sel')||document.querySelector('#gpMap .pm');
  const sel=row.querySelector('select');if(sel&&[...sel.options].some(o=>o.value==='f2'))sel.value='f2';
  const p=document.createElement('div');p.className='zz-st';
  p.innerHTML='<div class="zz-sc"><span>Hold</span><span>Toggle</span><span>PingPong</span><span>Accelerator</span><span class="on">Step<i>NEW</i></span></div>'
   +'<div class="zz-sr"><b>Each press</b><span>+10%</span><span class="on">+25%</span><span>+50%</span></div>'
   +'<div class="zz-sb"><b>Boom</b><div class="zz-bar"><u style="width:50%"></u><em>50% · step 2 of 4</em></div></div>'
   +'<p class="zz-sn">Cross: one step up. Circle on "Boom reverse": one step down. Stop all channels returns it to 0.</p>';
  row.after(p);p.scrollIntoView({block:'center'})})()"""
STEP_CSS = """.zz-st{margin:6px 0 10px;border:1.5px solid #ffc400;border-radius:14px;background:#15181e;padding:10px}
.zz-sc{display:flex;flex-wrap:wrap;gap:6px}.zz-sc span,.zz-sr span{border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:6px 11px;color:#cfd3da;font:600 13px system-ui,sans-serif}
.zz-sc span.on,.zz-sr span.on{border-color:#ffc400;color:#ffd84a;background:rgba(255,196,0,.12)}
.zz-sc i{font:800 9px system-ui,sans-serif;font-style:normal;color:#111;background:#ffc400;border-radius:5px;padding:1px 5px;margin-left:6px}
.zz-sr{display:flex;align-items:center;gap:6px;margin-top:10px}.zz-sr b,.zz-sb b{color:#e8e8ea;font:700 13px system-ui,sans-serif;margin-right:4px}
.zz-sb{display:flex;align-items:center;gap:8px;margin-top:12px}.zz-bar{position:relative;flex:1;height:22px;border-radius:8px;background:#232831;overflow:hidden}
.zz-bar u{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#1D9E75,#EF9F27);text-decoration:none}
.zz-bar em{position:relative;display:block;text-align:center;font:700 12px/22px system-ui,sans-serif;font-style:normal;color:#fff}
.zz-sn{margin:10px 2px 0;color:#8a93a0;font:12.5px/1.4 system-ui,sans-serif}"""

# 3 two gamepads at once: each pad has its own channels
TWO = """(()=>{const box=document.getElementById('gpBox');const p=document.createElement('div');p.className='zz-two';
  const pad=(n,nm,ch,on)=>'<div class="zz-pd'+(on?' on':'')+'"><div class="zz-pn">'+n+'</div><div class="zz-pi"><b>'+nm+'</b><span>'+ch+'</span></div><div class="zz-pb">● connected</div></div>';
  p.innerHTML='<div class="zz-th">Gamepads in use<i>NEW</i></div>'+pad('1','Wireless Controller (PS4)','Drives: Left wheel, Right wheel · Lights',1)
   +pad('2','8BitDo Pro 2','Drives: Boom, Turret, Arm, Bucket',0)
   +'<p class="zz-tn">Each pad sets up its own sticks and buttons. Stop all channels works from either pad.</p>';
  box.before(p);box.style.display='none';const hw=document.getElementById('gpHow');if(hw)hw.style.display='none';window.scrollTo(0,0)})()"""
TWO_CSS = """.zz-two{margin:0 0 10px;border:1.5px solid #ffc400;border-radius:14px;background:#15181e;padding:10px}
.zz-th{display:flex;align-items:center;gap:8px;color:#e8e8ea;font:800 14px system-ui,sans-serif;margin-bottom:8px}
.zz-th i{font:800 9px system-ui,sans-serif;font-style:normal;color:#111;background:#ffc400;border-radius:5px;padding:1px 5px}
.zz-pd{display:flex;align-items:center;gap:10px;padding:9px;border-radius:12px;background:#1b1f26;margin-top:6px;border:1px solid rgba(255,255,255,.08)}
.zz-pd.on{border-color:rgba(255,196,0,.5)}
.zz-pn{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#ffc400;color:#111;font:800 15px system-ui,sans-serif;flex:none}
.zz-pi{flex:1;min-width:0}.zz-pi b{display:block;color:#e8e8ea;font:700 13.5px system-ui,sans-serif}.zz-pi span{display:block;color:#8a93a0;font:12px/1.35 system-ui,sans-serif}
.zz-pb{color:#1D9E75;font:700 11.5px system-ui,sans-serif;white-space:nowrap}.zz-tn{margin:8px 2px 0;color:#8a93a0;font:12.5px/1.4 system-ui,sans-serif}"""

async def shot(pg, name):
    await pg.wait_for_timeout(400)
    await pg.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})")
    await pg.screenshot(path=os.path.join(OUT, name))
    print('saved', name, 'errors', pg.errors[:2], flush=True)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for key, js, css in [('g1-butang-kerja', JOBS, JOBS_CSS), ('g2-jenis-step', STEP, STEP_CSS)]:
            for tag in ['now', 'new']:
                try:
                    ctx, pg = await open_app(b, HTML, BOARD, go='drive')
                    await pg.evaluate(PADMAP); await pg.evaluate(OPENBTN); await pg.wait_for_timeout(500)
                    if tag == 'new': await pg.evaluate(CSS, css); await pg.evaluate(js)
                    await shot(pg, '%s-%s.png' % (key, tag)); await ctx.close()
                except Exception as e: print('failed', key, tag, e, flush=True)
        for tag in ['now', 'new']:
            try:
                ctx, pg = await open_app(b, HTML, BOARD, go='m-pad')
                if tag == 'new': await pg.evaluate(CSS, TWO_CSS); await pg.evaluate(TWO)
                await pg.evaluate("window.scrollTo(0,0)")
                await shot(pg, 'g3-dua-gamepad-%s.png' % tag); await ctx.close()
            except Exception as e: print('failed two', tag, e, flush=True)
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())

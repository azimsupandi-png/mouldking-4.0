"""Second overall review (build 258): pictures of the real app now, and the same screen with each proposal put into
the page (a mock-up inside the real app; the app code is not changed), plus a few timings.
Run: python tools/overall/sketch2.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import open_app as _open, HTML, BUSY_PORT, BUSY_LAND

NOHINT = "localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6hint_mhold','1');"
async def open_app(*a, **k):
    k['extra'] = NOHINT + k.get('extra', '')
    return await _open(*a, **k)

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/c2')
TOP = "window.scrollTo(0,0);document.scrollingElement&&(document.scrollingElement.scrollTop=0)"
CSS = """(css)=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}"""
NOTOAST = """(()=>{document.querySelectorAll('.toast,#toast,[role=status]').forEach(e=>{if(getComputedStyle(e).position==='fixed')e.style.visibility='hidden'});
  [...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&/Tap a widget to show|wiring filled in/.test(e.textContent)).forEach(e=>{let p=e;while(p&&getComputedStyle(p).position!=='fixed')p=p.parentElement;(p||e).style.visibility='hidden'})})()"""

# U1 landscape board: grow each widget into the empty cells next to it, so the board has no holes
PACK = """(()=>{const C=window.__t.C,K='g',X=48,Y=24;const L=C.board.filter(o=>o[K]);
  const hit=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];
  const free=(o,g)=>g[0]>=0&&g[1]>=0&&g[0]+g[2]<=X&&g[1]+g[3]<=Y&&!L.some(p=>p!==o&&hit(p[K],g));
  let grew=true,n=0;while(grew&&n++<200){grew=false;L.forEach(o=>{const g=o[K];
    for(const t of [[g[0],g[1],g[2]+1,g[3]],[g[0]-1,g[1],g[2]+1,g[3]],[g[0],g[1],g[2],g[3]+1],[g[0],g[1]-1,g[2],g[3]+1]]){if(free(o,t)){o[K]=t;grew=true;break}}})}
  window.__t.syncBoard()})()"""
HOLES = """(()=>{const g=document.getElementById('boardGrid').getBoundingClientRect();let cov=0;const W=Math.round(g.width),H=Math.round(g.height);
  const m=new Uint8Array(W*H);document.querySelectorAll('#boardGrid > .bdw').forEach(e=>{const r=e.getBoundingClientRect();
  for(let y=Math.max(0,Math.round(r.top-g.top));y<Math.min(H,Math.round(r.bottom-g.top));y++)for(let x=Math.max(0,Math.round(r.left-g.left));x<Math.min(W,Math.round(r.right-g.left));x++)m[y*W+x]=1});
  for(const v of m)cov+=v;return Math.round(100-100*cov/(W*H))})()"""

# U2 Settings rows: the state goes on a second line under the name, so nothing is cut off
ROWS_CSS = """#scrSet .v2-li{flex-wrap:wrap;row-gap:0}
#scrSet .v2-li > small{order:3;flex:1 0 100%;max-width:none!important;margin:0 0 0 46px!important;text-align:left!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;font-size:12.5px;padding-bottom:2px}
#scrSet .v2-li > .v2ch{order:2;margin-left:auto}"""

# U3 the greyed 'Stop the hub to edit the board' becomes a real button that stops the motors and opens editing
EDITBTN = """(()=>{const b=document.getElementById('bdEdit');b.classList.add('zz-eb');b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg><span>Stop motors &amp; edit board</span>';
  const n=document.createElement('div');n.className='zz-ebn';n.textContent='The hub stays connected. Motors stop until you tap Done.';b.after(n)})()"""
EDITBTN_CSS = """#bdEdit.zz-eb{display:flex!important;align-items:center;justify-content:center;gap:8px;opacity:1!important;border:1.5px solid #ffc400!important;border-style:solid!important;color:#ffd84a!important;background:rgba(255,196,0,.08)!important;font-weight:800!important}
.zz-ebn{margin:6px 4px 0;color:#8a93a0;font:12px system-ui,sans-serif;text-align:center}"""

# W1 winch: save rope lengths as P1-P3 like the swing widget, tap one to wind there
WPOS = """(()=>{const w=document.querySelector('#boardGrid .bdw[data-k=wn]');const r=document.createElement('div');r.className='zz-wp';
  r.innerHTML='<button class="sv"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 3h12v18l-6-4-6 4z"/></svg>Save</button>'+
   '<button><b>P1</b><span>0 cm</span></button><button class="on"><b>P2</b><span>35 cm</span></button><button><b>P3</b><span>80 cm</span></button>';
  w.appendChild(r);const t=document.createElement('div');t.className='zz-wpt';t.textContent='Tap P1-P3 to wind there · hold to clear';w.appendChild(t)})()"""
WPOS_CSS = """.zz-wp{display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr;gap:6px;margin-top:8px}
.zz-wp button{border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,#232831,#181b21);color:#e8e8ea;border-radius:12px;padding:6px 2px;display:grid;justify-items:center;gap:1px;font:700 13px system-ui,sans-serif}
.zz-wp button span{font:600 11px system-ui,sans-serif;color:#8a93a0}.zz-wp button.sv{display:flex;align-items:center;justify-content:center;gap:5px;color:#ffd84a}
.zz-wp button.on{border-color:#ffc400;box-shadow:0 0 10px rgba(255,196,0,.35)}.zz-wp button.on span{color:#ffd84a}
.zz-wpt{margin-top:6px;text-align:center;color:#8a93a0;font:12px system-ui,sans-serif}"""

# W2 section title widget: a full-width heading that groups the board into parts (no pages to swipe)
HEADS = """(()=>{const g=document.getElementById('boardGrid');const ks=[...g.children];
  const mk=(t,s)=>{const h=document.createElement('div');h.className='zz-hd';h.innerHTML='<span class="ln"></span><b>'+t+'</b><em>'+s+'</em><span class="ln"></span>';return h};
  g.insertBefore(mk('DRIVE','2 widgets'),ks[0]);
  const c=ks.find(e=>e.dataset.k==='s');if(c)g.insertBefore(mk('CRANE','3 widgets'),c);
  const f=ks.find(e=>e.dataset.k==='l');if(f)g.insertBefore(mk('LIGHTS','1 widget'),f)})()"""
HEADS_CSS = """.zz-hd{grid-column:1 / -1;display:flex;align-items:center;gap:10px;margin:6px 2px 0;color:#ffc400}
.zz-hd b{font:900 13px system-ui,sans-serif;letter-spacing:.12em}.zz-hd em{font-style:normal;font:600 12px system-ui,sans-serif;color:#8a93a0}
.zz-hd .ln{flex:1;height:1px;background:linear-gradient(90deg,rgba(255,196,0,.5),rgba(255,196,0,0))}.zz-hd .ln:first-child{flex:0 0 14px;background:#ffc400}"""

# F1 copy a board from another model while editing
COPY = """(()=>{const s=document.createElement('div');s.className='zz-sh';
  s.innerHTML='<div class="gb"><div class="hd"><b>Add from another model</b><i>×</i></div><p>Pick a model, then the widgets to copy. Channels are matched by name.</p>'+
  '<div class="m on"><span class="k">CR</span><div><b>Crane</b><small>7 widgets · 4 channels</small></div><em>✓</em></div>'+
  '<div class="w"><label><i class="c on"></i>Winch · A Hook</label><label><i class="c on"></i>Swing angle · D Turret</label><label><i class="c"></i>Slider · B Boom</label><label><i class="c"></i>Pedals · C Drive</label></div>'+
  '<div class="m"><span class="k">TR</span><div><b>Truck</b><small>5 widgets · 3 channels</small></div></div>'+
  '<div class="bt"><button>Copy whole board</button><button class="p">Add 2 widgets</button></div></div>';document.body.appendChild(s)})()"""
COPY_CSS = """.zz-sh{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;z-index:9999}
.zz-sh .gb{width:100%;padding:16px 16px 22px;border-radius:22px 22px 0 0;background:linear-gradient(180deg,#1d222b,#12151b);border-top:1px solid rgba(255,255,255,.12);color:#e8e8ea;font:14px system-ui,sans-serif;display:grid;gap:10px}
.zz-sh .hd{display:flex;justify-content:space-between;align-items:center}.zz-sh .hd b{font-size:17px}.zz-sh .hd i{font-style:normal;color:#8a93a0;font-size:22px}
.zz-sh p{margin:0;color:#8a93a0;font-size:13px}
.zz-sh .m{display:flex;align-items:center;gap:10px;padding:10px;border-radius:14px;background:#14171c;border:1px solid rgba(255,255,255,.08)}.zz-sh .m.on{border-color:#ffc400}
.zz-sh .m small{display:block;color:#8a93a0;font-size:12px}.zz-sh .m em{margin-left:auto;font-style:normal;color:#ffc400;font-weight:900}
.zz-sh .k{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#ffe27a,#ffc400 50%,#a87b00);color:#111;font:900 11px system-ui,sans-serif}
.zz-sh .w{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;padding:0 4px}.zz-sh label{display:flex;align-items:center;gap:7px;font-size:13px;color:#c9ced6}
.zz-sh .c{width:18px;height:18px;border-radius:5px;border:1.5px solid #5a6376;flex:none}.zz-sh .c.on{background:#ffc400;border-color:#ffc400;box-shadow:inset 0 0 0 3px #1d222b}
.zz-sh .bt{display:flex;gap:8px}.zz-sh .bt button{flex:1;border:1px solid rgba(255,255,255,.18);background:#1b1f26;color:#e8e8ea;border-radius:14px;padding:12px 6px;font:700 14px system-ui,sans-serif}
.zz-sh .bt button.p{background:#ffc400;color:#111;border-color:#ffc400}"""

# F2 undo after deleting a model
UNDO = """(()=>{const cs=[...document.querySelectorAll('#scrModels *')].filter(e=>e.offsetHeight>60&&/Crane/.test(e.textContent)&&!/Excavator|Truck/.test(e.textContent));
  cs.sort((a,b)=>b.offsetHeight*b.offsetWidth-a.offsetHeight*a.offsetWidth);if(cs[0])cs[0].style.display='none';
  const s=document.createElement('div');s.className='zz-snk';s.innerHTML='<span>Crane deleted with its board and photo.</span><button>UNDO</button><i style="--p:.62"></i>';document.body.appendChild(s)})()"""
UNDO_CSS = """.zz-snk{position:fixed;left:14px;right:14px;bottom:96px;z-index:9999;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#262b34;border:1px solid rgba(255,255,255,.14);color:#e8e8ea;font:14px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5);overflow:hidden}
.zz-snk span{flex:1}.zz-snk button{border:0;background:none;color:#ffd84a;font:900 14px system-ui,sans-serif;letter-spacing:.06em}
.zz-snk i{position:absolute;left:0;bottom:0;height:3px;width:calc(var(--p)*100%);background:#ffc400}"""

async def shot(pg, name, full=False, clip=None):
    await pg.wait_for_timeout(500)
    await pg.evaluate(NOTOAST)
    kw = {'clip': clip} if clip else {'full_page': full}
    await pg.screenshot(path=os.path.join(OUT, name), **kw)
    print('saved', name, 'errors', pg.errors[:2], flush=True)

async def timings(b, info):
    # how long a tap on a tab takes to show the page, with the phone made 4 times slower
    ctx, pg = await open_app(b, HTML, BUSY_PORT, dsf=1, go='home')
    cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    res = {}
    for v in ['home', 'drive', 'models', 'settings', 'h-wire', 'h-help', 'm-pad', 'safety', 'home', 'drive', 'settings', 'models']:
        dt = await pg.evaluate("""async v=>{const t=performance.now();mk6Go(v);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.round(performance.now()-t)}""", v)
        res.setdefault(v, []).append(dt)
        await pg.wait_for_timeout(600)
    info['tab_ms_4x'] = res
    # a touch after the app has been idle: how soon the first new frame goes to the hub
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(800)
    await pg.evaluate("""(()=>{window.__f=[];let last='';window.MK6Bridge.send=function(f){f=String(f);if(f!==last){window.__f.push(performance.now());last=f}};
      window.__td=0;document.addEventListener('pointermove',()=>{if(!window.__td)window.__td=performance.now()},true)})()""")
    lat = []
    for i in range(3):
        await pg.wait_for_timeout(4500)
        box = await pg.evaluate("""(()=>{const w=[...document.querySelectorAll('#boardGrid .bdw[data-k=s]')][0];w.scrollIntoView({block:'center'});const r=w.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.62,r.width]})()""")
        await pg.evaluate("window.__td=0;window.__f=[]")
        await pg.mouse.move(box[0], box[1]); await pg.mouse.down()
        for s in range(1, 8): await pg.mouse.move(box[0] + s * box[2] * .05, box[1])
        await pg.wait_for_timeout(600)
        r = await pg.evaluate("(()=>{const f=window.__f.find(t=>t>=window.__td);return f?Math.round(f-window.__td):null})()")
        await pg.mouse.up(); lat.append(r)
    info['touch_to_frame_ms_4x'] = lat
    print('timings', json.dumps(info), flush=True)
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # U1 landscape board without holes
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, BUSY_LAND, 858, 384, dash=True)
            if tag == 'new': await pg.evaluate(PACK); await pg.wait_for_timeout(800)
            await pg.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})")
            info['holes_' + tag] = await pg.evaluate(HOLES)
            await shot(pg, 'u1-landskap-%s.png' % tag); await ctx.close()
        # U2 settings rows
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, BUSY_PORT, go='settings')
            if tag == 'new': await pg.evaluate(CSS, ROWS_CSS)
            await pg.evaluate(TOP); await shot(pg, 'u2-tetapan-%s.png' % tag); await ctx.close()
        # U3 edit button while the hub is connected
        board = "[{k:'pd',c:1,w:2},{k:'s',c:2,w:2}]"
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, board)
            if tag == 'new': await pg.evaluate(CSS, EDITBTN_CSS); await pg.evaluate(EDITBTN)
            await pg.evaluate("document.getElementById('bdEdit').scrollIntoView({block:'end'})"); await pg.wait_for_timeout(300)
            await shot(pg, 'u3-sunting-%s.png' % tag); await ctx.close()
        # W1 winch positions
        board = "[{k:'wn',c:0,w:2,r:35,lbl:'Hook'},{k:'s',c:2,w:2}]"
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, board)
            if tag == 'new': await pg.evaluate(CSS, WPOS_CSS); await pg.evaluate(WPOS)
            await pg.evaluate(TOP); await shot(pg, 'w1-win-%s.png' % tag); await ctx.close()
        # W2 section titles
        board = "[{k:'pd',c:1,w:2},{k:'j',c:4,d:5,w:2},{k:'s',c:2,w:1},{k:'s',c:3,w:1},{k:'wn',c:0,w:2,r:20},{k:'l',c:5,w:2}]"
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, board)
            if tag == 'new': await pg.evaluate(CSS, HEADS_CSS); await pg.evaluate(HEADS)
            await pg.evaluate("document.getElementById('boardGrid').scrollIntoView({block:'start'});window.scrollBy(0,-60)"); await pg.wait_for_timeout(300)
            await shot(pg, 'w2-tajuk-%s.png' % tag); await ctx.close()
        # F1 copy from another model (editing, hub not connected)
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, "[{k:'s',c:0,w:2},{k:'s',c:2,w:2}]", conn=False, models=3)
            await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(500)
            if tag == 'new': await pg.evaluate(CSS, COPY_CSS); await pg.evaluate(COPY)
            await pg.evaluate(TOP); await shot(pg, 'f1-salin-%s.png' % tag); await ctx.close()
        # F2 undo after deleting a model
        for tag in ['now', 'new']:
            ctx, pg = await open_app(b, HTML, "[{k:'s',c:0,w:2}]", models=3, go='models')
            if tag == 'new': await pg.evaluate(CSS, UNDO_CSS); await pg.evaluate(UNDO)
            await pg.evaluate(TOP); await shot(pg, 'f2-batal-%s.png' % tag); await ctx.close()
        try: await timings(b, info)
        except Exception as e: print('timings failed', e)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'ukuran.json'), 'w'), indent=1)
    print(json.dumps(info, indent=1))

if __name__ == '__main__':
    asyncio.run(main())

"""Real-app pictures for the overall recommendations: the app as it is now (build 256) and the same screen with the
proposal put into the page (a mock-up inside the real app; the app code is not changed). Run: python tools/overall/sketch.py OUTDIR"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import open_app as _open, HTML, DUET, BUSY_PORT, BUSY_LAND
NOHINT = "localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6hint_mhold','1');"
async def open_app(*a, **k):
    k['extra'] = NOHINT + k.get('extra', '')
    return await _open(*a, **k)

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/overall')
TOP = "window.scrollTo(0,0);document.scrollingElement&&(document.scrollingElement.scrollTop=0)"
CSS = """(css)=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}"""

# 1 board pages: the board split into pages you swipe between, so one page fits the phone without scrolling
PAGES = """(()=>{const g=document.getElementById('boardGrid');const kids=[...g.children];const keep=new Set([3,7,8]);
  kids.forEach((e,i)=>{if(!keep.has(i))e.style.display='none'});
  const t=document.createElement('div');t.className='zz-pages';t.innerHTML='<button class="on">1 · Pandu</button><button>2 · Kren</button><button>3 · Lampu</button><button class="add">+</button>';
  g.parentNode.insertBefore(t,g);
  const d=document.createElement('div');d.className='zz-dots';d.innerHTML='<i class="on"></i><i></i><i></i><span>Leret kiri atau kanan untuk halaman lain</span>';
  g.parentNode.insertBefore(d,g.nextSibling);
  const m=document.createElement('div');m.className='zz-mini';m.innerHTML='<span class="k">EX</span><b>Excavator</b><i>▾</i>';const dm=document.getElementById('dMode');dm.insertBefore(m,dm.firstChild)})()"""
PAGES_CSS = """html[data-v] main > #dHead.v2-dhead{display:none!important}#boardCard>.wr-head{display:none!important}#boardCard{padding-top:10px!important}
#dMode{gap:6px!important;margin-top:6px!important}#dMode .v2-seg3 button{padding-top:4px!important;padding-bottom:4px!important;min-height:0!important}#dMode .v2-seg3 small{display:none!important}
#dMode .v2-cruise{padding:6px 10px!important;min-height:0!important}#dMode .v2-cruise span{display:none}
.zz-mini{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:14px;background:#0b0d10;border:1px solid rgba(255,255,255,.1);color:#e8e8ea;font:700 13px system-ui,sans-serif;white-space:nowrap}
.zz-mini .k{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#ffe27a,#ffc400 50%,#a87b00);color:#111;font:900 10px system-ui,sans-serif}.zz-mini i{font-style:normal;color:#8a93a0}
.zz-pages{display:flex;gap:6px;margin:2px 0 10px;padding:4px;border-radius:16px;background:#14171c;border:1px solid rgba(255,255,255,.08)}
.zz-pages button{flex:1;border:0;border-radius:12px;padding:9px 4px;background:transparent;color:#c9ced6;font:600 13px system-ui,sans-serif}
.zz-pages button.on{background:#ffc400;color:#111;font-weight:800}.zz-pages button.add{flex:0 0 40px;color:#ffc400;font-size:18px}
.zz-dots{display:flex;align-items:center;justify-content:center;gap:7px;margin:10px 0 2px;color:#8a93a0;font:12px system-ui,sans-serif}
.zz-dots i{width:7px;height:7px;border-radius:50%;background:#4a515c}.zz-dots i.on{background:#ffc400;width:18px;border-radius:4px}.zz-dots span{margin-left:6px}"""

# 2 a channel used by two widgets is shown while arranging the board, with a one-tap fix
SHARE = """(()=>{const g=document.getElementById('boardGrid');
  const b=document.createElement('div');b.className='zz-share';b.innerHTML='<b>⚠ Saluran A dipakai oleh 2 widget</b><span>Win dan Turret gerakkan motor yang sama, jadi had kedudukan kedua-duanya dimatikan.</span><div><button class="p">Tukar saluran Turret</button><button>Biar</button></div>';
  g.parentNode.insertBefore(b,g);
  document.querySelectorAll('#boardGrid .bdw[data-k=wn], #boardGrid .bdw[data-k=sw]').forEach(w=>{w.classList.add('zz-dup');const h=w.querySelector('.bdw-h');if(h){const t=document.createElement('em');t.className='zz-tag';t.textContent='⚠ A dikongsi';h.appendChild(t)}})})()"""
SHARE_CSS = """.zz-share{margin:0 0 10px;padding:10px 12px;border-radius:14px;background:rgba(239,159,39,.12);border:1px solid rgba(239,159,39,.55);color:#f3d9ae;font:13px/1.35 system-ui,sans-serif;display:grid;gap:6px}
.zz-share b{color:#ffcf6e}.zz-share div{display:flex;gap:8px}.zz-share button{border:1px solid rgba(255,255,255,.2);background:#1b1f26;color:#e8e8ea;border-radius:10px;padding:7px 10px;font:600 12px system-ui,sans-serif}
.zz-share button.p{background:#ffc400;color:#111;border-color:#ffc400}
.zz-dup{outline:2px solid rgba(239,159,39,.85)!important;outline-offset:-2px}.zz-tag{font-style:normal;font:700 11px system-ui,sans-serif;color:#111;background:#EF9F27;border-radius:6px;padding:1px 6px;margin-left:auto}"""

# 3 Horn and engine sound widget (sound from the phone, engine pitch follows a channel's power)
HORN = """(()=>{const g=document.getElementById('boardGrid');const src=g.querySelector('.bdw[data-k=pd]');const w=src.cloneNode(false);w.removeAttribute('data-k');w.className='bdw zz-horn';
  const h=src.querySelector('.bdw-h').cloneNode(true);h.querySelectorAll('*').forEach(e=>{if(e.className==='bdw-chip'){e.textContent='B'}});
  const nm=[...h.querySelectorAll('span,b')].find(e=>/Right wheel/.test(e.textContent));if(nm){[...nm.childNodes].forEach(n=>{if(n.nodeType===3&&/Right wheel/.test(n.textContent))n.textContent='Hon & enjin'})}
  h.querySelectorAll('.pd-v').forEach(e=>e.remove());w.style.gridColumn='1 / -1';
  w.appendChild(h);
  const body=document.createElement('div');body.className='zz-hb';
  body.innerHTML='<button class="zz-hn"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4h3l5 4V6L6 10z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></svg><b>HON</b></button>'+
   '<div class="zz-hs"><div class="zz-row"><span>Bunyi enjin</span><i class="zz-sw on"></i></div><div class="zz-row"><span>Ikut kuasa</span><em>B · Right wheel</em></div>'+
   '<div class="zz-eng"><span>Enjin</span><div class="zz-bar">'+Array.from({length:14},(_,i)=>'<i class="'+(i<9?(i<6?'g':'y'):'')+'"></i>').join('')+'</div><em>62%</em></div>'+
   '<div class="zz-snd"><button class="on">Lori</button><button>Jengkaut</button><button>Kereta api</button></div></div>';
  w.appendChild(body);src.after(w)})()"""
HORN_CSS = """.zz-horn{display:grid;gap:8px}.zz-hb{display:grid;grid-template-columns:118px 1fr;gap:12px;align-items:center}
.zz-hn{width:112px;height:112px;border-radius:50%;border:3px solid #0d1015;display:grid;place-items:center;align-content:center;gap:2px;
 background:radial-gradient(circle at 35% 30%,#ffe27a,#ffc400 45%,#b98a00 100%);box-shadow:0 0 0 4px #2b303a,0 6px 16px rgba(0,0,0,.5),inset 0 2px 6px rgba(255,255,255,.5)}
.zz-hn b{font:900 14px system-ui,sans-serif;color:#111;letter-spacing:.08em}
.zz-hs{display:grid;gap:8px;font:13px system-ui,sans-serif;color:#c9ced6}.zz-row{display:flex;justify-content:space-between;align-items:center}
.zz-row em{font-style:normal;color:#e8e8ea;font-weight:600}.zz-sw{width:38px;height:22px;border-radius:11px;background:#3a414c;position:relative}
.zz-sw.on{background:#1D9E75}.zz-sw::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff}.zz-sw.on::after{left:19px}
.zz-eng{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center}.zz-eng em{font-style:normal;color:#ffd84a;font-weight:700}
.zz-bar{display:flex;gap:2px}.zz-bar i{flex:1;height:12px;border-radius:2px;background:rgba(150,160,175,.32)}.zz-bar i.g{background:#1D9E75}.zz-bar i.y{background:#EF9F27}
.zz-snd{display:flex;gap:5px}.zz-snd button{flex:1;border:1px solid rgba(255,255,255,.15);background:#1b1f26;color:#c9ced6;border-radius:9px;padding:6px 2px;font:600 11px system-ui,sans-serif}
.zz-snd button.on{background:#ffc400;color:#111;border-color:#ffc400}"""

NOTOAST = """(()=>{[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&/Tap a widget to show/.test(e.textContent)).forEach(e=>{let p=e;while(p&&getComputedStyle(p).position!=='fixed')p=p.parentElement;(p||e).style.visibility='hidden'})})()"""

async def shot(pg, name, full=False):
    await pg.wait_for_timeout(500)
    await pg.evaluate(NOTOAST)
    await pg.screenshot(path=os.path.join(OUT, name), full_page=full)
    print('saved', name, 'errors', pg.errors[:2], flush=True)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # screens as they are now (for the review)
        ctx, pg = await open_app(b, HTML, BUSY_PORT, conn=True, go='home')
        for s in ['home', 'models', 'settings']:
            await pg.evaluate("mk6Go('%s')" % s); await pg.wait_for_timeout(900); await pg.evaluate(TOP)
            await shot(pg, 'now-%s.png' % s, full=True)
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900); await pg.evaluate(TOP)
        await shot(pg, 'now-drive-port-full.png', full=True)
        await ctx.close()
        ctx, pg = await open_app(b, HTML, BUSY_LAND, 858, 384, dash=True, conn=True)
        await shot(pg, 'now-drive-land.png'); await ctx.close()

        # 1 board pages
        for tag, mod in [('now', None), ('new', PAGES)]:
            ctx, pg = await open_app(b, HTML, BUSY_PORT, conn=True)
            if mod: await pg.evaluate(CSS, PAGES_CSS); await pg.evaluate(mod)
            await pg.evaluate(TOP); await shot(pg, 's1-halaman-%s.png' % tag); await ctx.close()

        # 2 shared channel shown while arranging
        board = "[{k:'wn',c:0,w:2,r:1,lbl:'Win'},{k:'sw',c:0,w:2,dps:90,a:-150,ps:[0,91,null],lbl:'Turret'},{k:'s',c:2,w:2}]"
        for tag, mod in [('now', None), ('new', SHARE)]:
            ctx, pg = await open_app(b, HTML, board, conn=False)
            await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(600)
            if mod: await pg.evaluate(CSS, SHARE_CSS); await pg.evaluate(mod)
            await pg.evaluate(TOP); await shot(pg, 's2-saluran-%s.png' % tag); await ctx.close()

        # 3 horn and engine sound widget
        board = "[{k:'pd',c:1,w:2},{k:'s',c:2,w:2},{k:'j',c:4,d:5,w:2}]"
        for tag, mod in [('now', None), ('new', HORN)]:
            ctx, pg = await open_app(b, HTML, board, conn=True)
            if mod: await pg.evaluate(CSS, HORN_CSS); await pg.evaluate(mod)
            await pg.evaluate(TOP); await shot(pg, 's3-hon-%s.png' % tag); await ctx.close()

        # 4 start-up safety lock: MK6 Widgets (now) vs MK6 Duet (has it), a slider held when the hub comes up
        board = "[{k:'s',c:0,w:2},{k:'s',c:2,w:2},{k:'j',c:4,d:5,w:2}]"
        for tag, html in [('now', HTML), ('new', DUET)]:
            if not os.path.exists(html): print('missing', html); continue
            ctx, pg = await open_app(b, html, board, conn=False)
            await pg.evaluate("window.__sent=[];window.MK6Bridge.send=function(f){window.__sent.push(String(f))};__t.rt.t[0]=60;document.getElementById('hubConn').click();onHubState('ready')")
            await pg.wait_for_timeout(900)
            print(tag, 'last frame', await pg.evaluate("String(window.__sent.slice(-1)[0]||'')"), 'lock', await pg.evaluate("String(__t.S.lock)"))
            await pg.evaluate(TOP); await shot(pg, 's4-kunci-%s.png' % tag); await ctx.close()
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())

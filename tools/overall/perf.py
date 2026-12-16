"""Measure the real MK6 Widgets app (build 256) in headless Chromium with the CPU slowed 4x (a mid-range phone).
Prints JSON lines and writes OUT/perf.json. Run: python tools/overall/perf.py OUTDIR"""
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import open_app, HTML, PERF, BUSY_PORT, BUSY_LAND

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/overall')
R = {}
# counts every interval/timeout callback and every rAF by the code line that made it (measurement only)
COUNT = """(function(){var si=window.setInterval,st=window.setTimeout,ra=window.requestAnimationFrame;window.__tm={iv:0,to:0,raf:0,ivn:0,live:{}};
window.setInterval=function(f,ms){var k=(new Error().stack.split('\\n')[2]||'').replace(/.*\\//,'').replace(/\\)$/,'');window.__tm.ivn++;var id=si(function(){window.__tm.iv++;window.__tm.live[k]=(window.__tm.live[k]||0)+1;return f.apply(this,arguments)},ms);return id};
window.setTimeout=function(f,ms){return st(function(){window.__tm.to++;if(typeof f==='function')return f.apply(this,arguments)},ms)};
window.requestAnimationFrame=function(f){return ra(function(t){window.__tm.raf++;return f(t)})};
var ls=Storage.prototype.setItem;window.__ls={n:0,ms:0,bytes:0};Storage.prototype.setItem=function(k,v){var t=performance.now();var r=ls.apply(this,arguments);if(k==='mk6v2'){window.__ls.n++;window.__ls.ms+=performance.now()-t;window.__ls.bytes=String(v).length}return r};
})();"""
PHOTO = """((seed)=>{const c=document.createElement('canvas');c.width=c.height=1080;const g=c.getContext('2d');let s=seed;
  const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
  for(let i=0;i<5000;i++){g.fillStyle='hsl('+Math.floor(rnd()*360)+','+Math.floor(30+rnd()*50)+'%,'+Math.floor(20+rnd()*60)+'%)';g.fillRect(rnd()*1080,rnd()*1080,4+rnd()*60,4+rnd()*60)}
  let q=.86,du=c.toDataURL('image/jpeg',q);while(du.length>600000&&q>.55){q-=.06;du=c.toDataURL('image/jpeg',q)}return du})"""
MOVE = """(()=>{let t=0;window.__mv=setInterval(()=>{t+=1;const v=Math.round(Math.sin(t/6)*80);__t.rt.t[2]=v;__t.rt.t[4]=-v;__t.rt.t[1]=Math.abs(v)},50)})()"""
FRAMES = """(ms)=>new Promise(res=>{const d=[];let last=performance.now(),end=last+ms;const lt=[];
  let po;try{po=new PerformanceObserver(l=>l.getEntries().forEach(e=>lt.push(e.duration)));po.observe({entryTypes:['longtask']})}catch(_){}
  const f=(t)=>{d.push(t-last);last=t;if(t<end)requestAnimationFrame(f);else{try{po&&po.disconnect()}catch(_){}d.sort((a,b)=>a-b);
    const n=d.length,avg=d.reduce((a,b)=>a+b,0)/n;res({frames:n,fps:Math.round(1000/avg*10)/10,p95:Math.round(d[Math.floor(n*.95)]),slow33:Math.round(d.filter(x=>x>33.4).length/n*1000)/10,longtasks:lt.length,longms:Math.round(lt.reduce((a,b)=>a+b,0))})}};
  requestAnimationFrame(f)})"""
LITE = """(()=>{const s=document.createElement('style');s.id='__lite';s.textContent='*,*::before,*::after{box-shadow:none!important;text-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;filter:none!important}';document.head.appendChild(s)})()"""

async def throttle(pg, rate=4):
    cdp = await pg.context.new_cdp_session(pg)
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
    return cdp

def put(k, v):
    R[k] = v; print(k, json.dumps(v), flush=True)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c0 = await b.new_context(); p0 = await c0.new_page(); await p0.goto('file://' + HTML)
        photos = [await p0.evaluate(PHOTO, s) for s in (7, 11, 23)]; await c0.close()
        put('photo_chars', [len(x) for x in photos])

        # 1 start-up: page load -> app ready, CPU 4x, with and without 3 model photos in the store
        for tag, ph, models in [('start_no_photos', None, 3), ('start_3_photos', photos, 3)]:
            ts = []
            for _ in range(3):
                ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
                pg = await ctx.new_page(); await throttle(pg)
                from common import seed, STUB
                await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
                await pg.add_init_script(STUB + seed(BUSY_PORT, False, ph, models))
                t0 = time.time(); await pg.goto('file://' + HTML + '?mk6test')
                await pg.wait_for_function('window.mk6Ready===true', timeout=60000)
                ts.append(round((time.time() - t0) * 1000))
                await ctx.close()
            put(tag + '_ms', ts)

        # 2 one save(): whole store to text + localStorage, CPU 4x
        for tag, ph in [('save_no_photos', None), ('save_3_photos', photos)]:
            ctx, pg = await open_app(b, PERF, BUSY_PORT, photos=ph, models=3, extra=COUNT, conn=False, go='drive')
            await throttle(pg)
            r = await pg.evaluate("""(()=>{const a=[];for(let i=0;i<15;i++){const t=performance.now();__t.save();a.push(performance.now()-t)}a.sort((x,y)=>x-y);
              return {median_ms:Math.round(a[7]*10)/10,max_ms:Math.round(a[14]*10)/10,store_kb:Math.round((localStorage.getItem('mk6v2')||'').length/1024)}})()""")
            put(tag, r); await ctx.close()

        # 3 background work on each screen (hub connected, nothing touched), CPU 1x: timer callbacks, rAF, paintBoard, saves per 10 s
        ctx, pg = await open_app(b, PERF, BUSY_PORT, photos=photos, models=3, extra=COUNT, conn=True, go='home')
        for scr in ['home', 'models', 'settings', 'drive']:
            await pg.evaluate("mk6Go('%s')" % scr); await pg.wait_for_timeout(1500)
            await pg.evaluate("window.__tm.iv=0;window.__tm.to=0;window.__tm.raf=0;window.__tm.live={};window.__pbN=0;window.__ls.n=0;window.__ls.ms=0")
            await pg.wait_for_timeout(10000)
            r = await pg.evaluate("({interval_calls:__tm.iv,timeouts:__tm.to,raf:__tm.raf,paintBoard:window.__pbN||0,store_saves:__ls.n,save_ms:Math.round(__ls.ms),"
                                  "intervals_made:__tm.ivn,top:Object.entries(__tm.live).sort((a,b)=>b[1]-a[1]).slice(0,8)})")
            put('idle10s_' + scr, r)
        # driving: three channels moving for 10 s
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(800); await pg.evaluate(MOVE)
        await pg.evaluate("window.__tm.iv=0;window.__tm.raf=0;window.__pbN=0;window.__ls.n=0;window.__ls.ms=0"); await pg.wait_for_timeout(10000)
        put('drive10s_moving', await pg.evaluate("({interval_calls:__tm.iv,raf:__tm.raf,paintBoard:window.__pbN||0,store_saves:__ls.n})"))
        put('errors_bg', pg.errors[:3]); await ctx.close()

        # 4 frames on a busy board while driving, CPU 4x: as built vs without shadows/blur (the "light mode" idea)
        for tag, board, w, h, dash in [('port', BUSY_PORT, 390, 844, False), ('land', BUSY_LAND, 858, 384, True)]:
            for lite in (False, True):
                ctx, pg = await open_app(b, HTML, board, w, h, dash=dash, conn=True, dsf=2.75)
                if lite: await pg.evaluate(LITE)
                await pg.evaluate(MOVE); await throttle(pg)
                await pg.wait_for_timeout(1000)
                r = await pg.evaluate(FRAMES, 8000)
                put('frames_%s_%s' % (tag, 'lite' if lite else 'asbuilt'), r); await ctx.close()

        # 5 one dial tap's cost while driving (dial selector tap = save + repaint), CPU 4x, with photos
        ctx, pg = await open_app(b, PERF, BUSY_PORT, photos=photos, models=3, extra=COUNT, conn=True)
        await throttle(pg)
        r = await pg.evaluate("""(()=>{const a=[];for(let i=0;i<10;i++){const t=performance.now();__t.save();__t.syncBoard();a.push(performance.now()-t)}a.sort((x,y)=>x-y);return {save_plus_rebuild_median_ms:Math.round(a[5]),max_ms:Math.round(a[9])}})()""")
        put('save_and_rebuild_board', r); await ctx.close()
        await b.close()
    json.dump(R, open(os.path.join(OUT, 'perf.json'), 'w'), indent=1)

if __name__ == '__main__':
    asyncio.run(main())

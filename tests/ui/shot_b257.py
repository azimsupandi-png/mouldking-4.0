"""Build 257 pictures from the real app, before (build 256, _before.html + _before_app.js written by the workflow)
and after (this branch). Run: python tests/ui/shot_b257.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b251 import STUB
from shot_b252 import seed, ROOT, HTML

ASSETS = os.path.dirname(HTML)
BEFORE = os.path.join(ASSETS, '_before.html')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b257'))

GAP = """(()=>{var b=document.querySelector('.bar-in'),h=document.getElementById('dHead');return h&&b?Math.round(h.getBoundingClientRect().top-b.getBoundingClientRect().bottom):null})()"""
SAVE = """(()=>{var c=document.createElement('canvas');c.width=c.height=400;var g=c.getContext('2d');
  function ph(s){for(var i=0;i<4000;i++){g.fillStyle='hsl('+((i*s)%360)+',70%,'+(30+(i*7)%40)+'%)';g.fillRect((i*37*s)%400,(i*91)%400,9,9)}return c.toDataURL('image/jpeg',.9)}
  var S=__t.store;S.profiles.push({id:'m2',name:'B',label:'',cfg:JSON.parse(JSON.stringify(__t.C))},{id:'m3',name:'C',label:'',cfg:JSON.parse(JSON.stringify(__t.C))});
  S.profiles.forEach((p,i)=>{p.cfg.photo=ph(i+3)});__t.C.photo=S.profiles[0].cfg.photo;
  var t=[];for(var i=0;i<15;i++){var a=performance.now();__t.save();if(window.mk6Flush)mk6Flush();t.push(performance.now()-a)}t.sort((x,y)=>x-y);
  return {save_ms_median:+t[7].toFixed(2),main_store_kb:Math.round(localStorage.getItem('mk6v2').length/1024)}})()"""
ED = """window.__ed=function(){var b=document.getElementById('bdEdit');if(b.getAttribute('aria-pressed')==='true'){b.click();if(window.__edOn)onHubState('ready');window.__edOn=0}else{window.__edOn=b.disabled;if(b.disabled)onHubState('off');b.click()}};"""
PAINT = """new Promise(res=>{mk6Go('home');setTimeout(()=>{var n=0,k=0,mo=new MutationObserver(m=>{n+=m.length});mo.observe(document.getElementById('boardGrid'),{subtree:true,attributes:true,characterData:true,childList:true});
  var iv=setInterval(()=>{__t.rt.t[0]=(++k%2)?60:-60},150);setTimeout(()=>{clearInterval(iv);mo.disconnect();mk6Go('drive');res(n)},1200)},1500)})"""

async def open_app(b, html, board, vp=(390, 844), dash=False):
    ctx = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.add_init_script(STUB + seed(board, dash) + ED)
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(700)
    return ctx, pg

async def one(b, html, tag, info):
    r = {}
    # (b) the gap under the top bar, on the board Drive screen
    board = "[{k:'f',c:0,w:2,km:12},{k:'s',c:1,w:1},{k:'s',c:2,w:1},{k:'j',c:0,d:1,w:2}]"
    ctx, pg = await open_app(b, html, board)
    await pg.evaluate("__t.rt.t[0]=50"); await pg.wait_for_timeout(1200)
    r['gap_px'] = await pg.evaluate(GAP)
    await pg.screenshot(path=os.path.join(OUT, tag + '-drive.png'))
    await pg.locator('#boardGrid .bdw[data-k=f]').first.screenshot(path=os.path.join(OUT, tag + '-meter.png'))
    r['board_changes_on_home_1_2s'] = await pg.evaluate(PAINT)
    r.update(await pg.evaluate(SAVE))
    r['errors'] = pg.errs[:3]; await ctx.close()
    # winch and swing on one channel
    ctx, pg = await open_app(b, html, "[{k:'wn',c:0,w:2,r:1},{k:'sw',c:0,w:2,dps:90,a:0},{k:'s',c:2,w:2}]")
    await pg.screenshot(path=os.path.join(OUT, tag + '-saluran.png'))
    await ctx.close()
    # swing P1-P3 in landscape, small
    ctx, pg = await open_app(b, html, "[{k:'sw',c:3,w:1,dps:90,a:-120,ps:[0,91,-150]},{k:'s',c:0,w:1},{k:'s',c:1,w:2}]", vp=(360, 740))
    r['p1p3'] = await pg.evaluate("[...document.querySelectorAll('#boardGrid .swp-p span')].filter(s=>s.offsetParent).map(s=>s.textContent+(s.scrollWidth>s.clientWidth+1?' CUT':''))")
    await pg.locator('#boardGrid .bdw[data-k=sw]').first.screenshot(path=os.path.join(OUT, tag + '-p1p3.png'))
    await ctx.close()
    # winch settings
    ctx, pg = await open_app(b, html, "[{k:'wn',c:0,w:2,r:0},{k:'s',c:2,w:2}]")
    await pg.evaluate("__ed();[...document.querySelectorAll('#boardGrid .bdw[data-k=wn] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()")
    await pg.wait_for_timeout(400)
    await pg.evaluate("(()=>{var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent==='Measure the rope speed');if(f)f.scrollIntoView({block:'center'})})()")
    await pg.wait_for_timeout(300)
    await pg.screenshot(path=os.path.join(OUT, tag + '-winch.png'))
    await ctx.close()
    # start-up lock with a stick held
    ctx, pg = await open_app(b, html, "[{k:'s',c:0,w:2},{k:'s',c:1,w:2}]")
    await pg.evaluate("__t.rt.t[0]=60;if(window.mk6ArmLock)mk6ArmLock()"); await pg.wait_for_timeout(500)
    r['pill'] = await pg.evaluate("document.querySelector('#v2Pill .ptx').textContent")
    await pg.screenshot(path=os.path.join(OUT, tag + '-kunci.png'), clip={'x': 0, 'y': 0, 'width': 390, 'height': 260})
    await ctx.close()
    info[tag] = r
    print(tag, json.dumps(r))

async def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if os.path.exists(BEFORE):
            try: await one(b, BEFORE, 'before', info)
            except Exception as e: print('before failed', e)
        await one(b, HTML, 'after', info)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'ukuran.json'), 'w'), indent=1)

if __name__ == '__main__':
    asyncio.run(main())

"""Build 252 check: the new widgets at small sizes, portrait and landscape, in use and while editing
(the tools of the picked widget must show and nothing may be cut off).
Run: python tests/ui/shot_b252.py OUTDIR"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b251 import STUB, JPEG, CAM

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HTML = os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'index.html')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b252'))

def seed(board, dash):
    return ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Excavator',cfg:{layout:'board',%slimit:100,ramp:0,"
            "ch:[{name:'Left wheel'},{name:'Right wheel'},{name:'Boom'},{name:'Turret'},{name:'Arm'},{name:'Bucket'}],board:%s}}],prefs:{seen:true,wn:99,tour:true}}))})();") % ('dash:true,' if dash else '', board)

# how much of each widget's content spills out of it (0 = fits)
SPILL = """(()=>{const out=[];document.querySelectorAll('#boardGrid .bdw').forEach(w=>{const r=w.getBoundingClientRect();let worst=0,who='';
  w.querySelectorAll('button,.dm-st,.pd-v,.swp-st,.jg-n,svg').forEach(e=>{if(e.closest('.bdw-ed')||e.offsetParent===null)return;const q=e.getBoundingClientRect();if(!q.width)return;
    const s=Math.max(q.right-r.right,r.left-q.left,q.bottom-r.bottom,r.top-q.top);if(s>worst){worst=s;who=(e.className.baseVal!==undefined?'svg':e.className)+' '+(e.getAttribute('aria-label')||e.textContent||'').slice(0,18)}});
  out.push(w.dataset.k+':'+Math.round(r.width)+'x'+Math.round(r.height)+(worst>1?' SPILL '+Math.round(worst)+'px '+who:' ok'))});return out.join('\\n')})()"""
TOOLS = """(()=>{const e=document.querySelector('#boardGrid .bdw.sel .bdw-ed, #boardGrid .bdw.psel .bdw-ed');if(!e)return 'no tools';const cs=getComputedStyle(e),w=e.closest('.bdw').getBoundingClientRect(),r=e.getBoundingClientRect();
  return 'tools '+cs.position+' '+cs.display+' '+cs.flexDirection+' w='+Math.round(r.width)+' h='+Math.round(r.height)+' at '+Math.round(r.left-w.left)+','+Math.round(r.top-w.top)+' in '+Math.round(w.width)+'x'+Math.round(w.height)+' btns '+[...e.children].map(b=>Math.round(b.getBoundingClientRect().width)+'@'+Math.round(b.getBoundingClientRect().left-w.left)+','+Math.round(b.getBoundingClientRect().top-w.top)).join(' ')})()"""

# the sizes the widgets had on Azim's phone (858 x 384 landscape), in CSS px
AZ = """(()=>{const z={wn:[10,8,209,143],pd:[10,160,209,143],dm:[232,8,139,143],jg:[232,165,244,86],sw:[490,8,244,315]};
  document.querySelectorAll('#boardGrid .dw').forEach(e=>{const v=z[e.dataset.k];if(!v)return;Object.assign(e.style,{left:v[0]+'px',top:v[1]+'px',width:v[2]+'px',height:v[3]+'px'})})})()"""

async def page(b, board, w, h, dash, jpeg=None):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    async def rt(r):
        u = r.request.url
        if u.startswith(CAM) and jpeg:
            import base64; await r.fulfill(status=200, content_type='image/jpeg', body=base64.b64decode(jpeg))
        elif u.startswith('http'): await r.abort()
        else: await r.continue_()
    await pg.route('**/*', rt)
    await pg.add_init_script(STUB + seed(board, dash))
    await pg.goto('file://' + HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();mk6Go('drive')")
    await pg.wait_for_timeout(1200)
    await pg.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})")
    return ctx, pg

async def pick(pg, k):
    await pg.evaluate("""(k)=>{const e=document.querySelector('#boardGrid .bdw[data-k='+k+']');if(!e)return;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const t=document.elementFromPoint(x,y);const tg=e.contains(t)?t:e;
      tg.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y,pointerId:31}));e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:x,clientY:y,pointerId:31}))}""", k)
    await pg.wait_for_timeout(300)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c0 = await b.new_context(); p0 = await c0.new_page(); await p0.goto('file://' + HTML); jpeg = await p0.evaluate(JPEG); await c0.close()
        # landscape: the smallest sizes each widget allows, like the phone in the report (858 x 384)
        land = ("[{k:'wn',c:0,w:2,r:1,g:[0,0,12,10]},{k:'pd',c:1,w:2,g:[0,11,12,10]},{k:'dm',w:1,g:[16,0,8,10]},{k:'jg',c:2,w:2,g:[16,12,14,6]},"
                "{k:'sw',c:3,w:2,dps:90,a:-150,ps:[0,91,150],g:[34,0,14,22]}]")
        for W, H, tag in [(858, 384, 'land-az'), (858, 384, 'land'), (740, 360, 'land-small')]:
            ctx, pg = await page(b, land, W, H, True)
            az = tag == 'land-az'
            if az: await pg.evaluate(AZ); await pg.wait_for_timeout(300)
            print(tag, 'dash', await pg.evaluate("document.documentElement.classList.contains('dash')"))
            print(await pg.evaluate(SPILL))
            await pg.screenshot(path=os.path.join(OUT, '%s.png' % tag))
            await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400)
            for k in ['dm', 'wn', 'pd', 'jg', 'sw']:
                await pick(pg, k)
                if az: await pg.evaluate(AZ); await pg.wait_for_timeout(200)
                print(tag, k, await pg.evaluate(TOOLS))
                if az: print(await pg.evaluate(SPILL))
                if az: await pg.screenshot(path=os.path.join(OUT, '%s-edit-%s.png' % (tag, k)))
                else: await pg.locator('#boardGrid .dw[data-k=%s]' % k).first.screenshot(path=os.path.join(OUT, '%s-edit-%s.png' % (tag, k)))
            await ctx.close()
        # portrait at the phone's width, half-width widgets too
        port = ("[{k:'wn',c:0,w:2,r:1},{k:'dm',w:1},{k:'sw',c:3,w:1,dps:90,a:-150,ps:[0,91,null]},{k:'pd',c:1,w:2},{k:'jg',c:2,w:1,n:-12},{k:'pd',c:4,w:1},"
                "{k:'wn',c:5,w:1,r:62},{k:'cam',c:1,d:3,w:1,src:'wifi',url:'192.168.43.20:8080'}]")
        for W in [384, 360]:
            ctx, pg = await page(b, port, W, 800, False, jpeg)
            await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
            print('port', W); print(await pg.evaluate(SPILL))
            await pg.screenshot(path=os.path.join(OUT, 'port-%d.png' % W), full_page=True)
            await pg.evaluate("onHubState('off');__ed()") if await pg.evaluate("typeof __ed!=='undefined'") else await pg.evaluate("onHubState('off');document.getElementById('bdEdit').click()")
            await pg.wait_for_timeout(400)
            for k in ['sw', 'dm', 'jg']:
                await pg.evaluate("(k)=>{const e=document.querySelector('#boardGrid .bdw[data-k='+k+']');e.scrollIntoView({block:'center'});e.click()}", k)
                await pg.wait_for_timeout(300)
                print('port', W, k, await pg.evaluate(TOOLS))
                await pg.locator('#boardGrid .bdw[data-k=%s]' % k).first.screenshot(path=os.path.join(OUT, 'port-%d-edit-%s.png' % (W, k)))
            print('errors', pg.errors[:3])
            await ctx.close()
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())

"""Hub page (Settings > Hubs & names) after build 295: Azim, Dec 18: "Window bertindih. Cari jalan mcm mana nak optimize page hub
yg panjang ni." Pictures of the real page now (portrait screens as a phone scrolls, the whole page, landscape) and a list of every
place where two things on the page cover each other. Sketches of the proposals (sketch/hub-page/sk_hub.js) when that file exists.
Prints PNGs as SHOT lines and the checks as HUBCHK lines. Not part of the tests."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
TU = os.path.join(HERE, 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SKF = os.path.join(HERE, '..', '..', 'sketch', 'hub-page', 'sk_hub.js')
SK = ''  # build 296: the sketches are built; the pictures are of the real page
PF = "['','','','','','','','','','','','','','','','','','']"
def seed(two):
    hubs = "[0,1,-1]" if two else "[0,-1,-1]"
    ht = "[24,23,6]" if two else "[24,6,6]"
    ha = "[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'City Hub'},null]" if two else "[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null]"
    return ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:" + hubs + ",hubT:" + ht + ",hubA:" + ha + ","
            "pf:" + PF + ",lg:{guard:true,gt:600,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'hl',w:2},{k:'s',c:0,w:1}]}}],"
            "prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:78,rssi:-62,dev:[46,47,0,0],spd:[0,0,0,0],pw:[0,0,null,null],pos:[100,0,null,null],stall:[0,0,0,0],btn:0,tilt:[2,-1],tip:0,al:[0,0,0,0],mv:7420,ma:120,tc:310,abs:[0,0,0,0]},"
      "{lego:1,bat:64,rssi:-70,dev:[46,0],spd:[0,0],pw:[0,null],pos:[0,null],stall:[0,0],btn:0,tilt:null,tip:0,al:[0,0,0,0],mv:7100,ma:60,tc:null,abs:[0,0]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hubRename=function(){return true};"
      "window.MK6Bridge.hallConfig=function(){};window.MK6Bridge.hallPos=function(){};")
ERRS = []
# every place on the page where two things cover each other (neither inside the other), and what the fixed bars cover
CHK = r"""(()=>{
 const R=e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top+scrollY),Math.round(r.width),Math.round(r.height)]};
 const shown=e=>{if(!e.getClientRects().length) return false;const r=e.getBoundingClientRect();if(r.width<3||r.height<3) return false;let x=e;while(x&&x.nodeType===1){const c=getComputedStyle(x);if(c.visibility==='hidden'||c.display==='none'||+c.opacity===0) return false;x=x.parentElement}return true};
 const own=e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
 const ctl=e=>/^(BUTTON|SELECT|INPUT|TEXTAREA|SUMMARY|A)$/.test(e.tagName)||e.getAttribute('role')==='button';
 const name=e=>{let s=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'');const t=(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,46);return s+' "'+t+'"'};
 const all=[...document.querySelectorAll('body *')].filter(e=>!e.closest('svg')||e.tagName==='svg').filter(e=>(own(e)||ctl(e)||e.tagName==='svg'||e.tagName==='IMG')&&shown(e));
 const fx=e=>{let x=e;while(x&&x.nodeType===1){const p=getComputedStyle(x).position;if(p==='fixed'||p==='sticky') return x;x=x.parentElement}return null};
 const items=all.map(e=>({e,r:e.getBoundingClientRect(),f:fx(e)}));
 const hit=[],bar=[];
 for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j];
   if(a.e.contains(b.e)||b.e.contains(a.e)) continue;
   const w=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),h=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
   if(w<4||h<4) continue;
   if(!!a.f!==!!b.f){bar.push([name(a.f?a.e:b.e),name(a.f?b.e:a.e)]);continue}
   if(a.f&&b.f) continue;
   hit.push([name(a.e),R(a.e),name(b.e),R(b.e),Math.round(w)+'x'+Math.round(h)])}
 return {hit:hit.slice(0,60),bar:bar.slice(0,40),fixed:[...new Set(items.filter(x=>x.f).map(x=>x.f))].map(f=>name(f)+' '+JSON.stringify(R(f)))}
})()"""
OUTLINE = r"""(()=>{const out=[];const walk=(el,d)=>{[...el.children].forEach(c=>{if(!c.getClientRects().length) return;const r=c.getBoundingClientRect();if(r.height<2) return;
  const t=(c.querySelector('h2,b,.lbl,.hst-h,span,label')||c).textContent.trim().replace(/\s+/g,' ').slice(0,50);
  out.push('  '.repeat(d)+c.tagName.toLowerCase()+(c.id?'#'+c.id:'')+(typeof c.className==='string'&&c.className?'.'+c.className.trim().split(/\s+/).slice(0,2).join('.'):'')+' h='+Math.round(r.height)+' "'+t+'"');
  if(d<2&&(c.id==='lgBox'||c.id==='hubAdv'||c.id==='hubRows'||c.id==='scrHome'||c.classList.contains('set-row'))) walk(c,d+1)})};walk(document.getElementById('scrHome'),0);return out})()"""

async def fresh(ctx, two=False, live=True):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + seed(two) + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home')")
    if live:
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(2200)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    if SK:
        await pg.add_script_tag(content=SK)
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)
    return pg

async def shots(pg, tag, w=390, h=844, frames=True):
    await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(600)
    await pg.evaluate("window.scrollTo(0,0)")
    H = await pg.evaluate("Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)")
    print('HUBCHK', tag, 'page height', H, 'screens', round(H / h, 1))
    if frames:
        y, k = 0, 0
        while y < H and k < 14:
            await pg.evaluate("y=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(350)
            c = await pg.evaluate(CHK)
            if c['hit']:
                print('HUBCHK', tag, 'screen', k, 'overlaps', json.dumps(c['hit']))
            if k == 0:
                print('HUBCHK', tag, 'fixed', json.dumps(c['fixed']))
            print('HUBCHK', tag, 'screen', k, 'under bars', json.dumps(c['bar']))
            await pg.screenshot(path=os.path.join(OUT, '%s-s%02d.png' % (tag, k)), animations='disabled')
            y += h - 140; k += 1
        await pg.evaluate("window.scrollTo(0,1e6)"); await pg.wait_for_timeout(350)
        c = await pg.evaluate(CHK)
        print('HUBCHK', tag, 'bottom under bars', json.dumps(c['bar']))
        await pg.screenshot(path=os.path.join(OUT, '%s-end.png' % tag), animations='disabled')
    print('HUBCHK', tag, 'outline', json.dumps(await pg.evaluate(OUTLINE)))

async def whole(pg, name, w=390):
    # the whole page in one picture: the window as tall as the page, the bars hidden
    await pg.set_viewport_size({'width': w, 'height': 844}); await pg.wait_for_timeout(400)
    await pg.evaluate("window.scrollTo(0,0)")
    H = await pg.evaluate("Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)")
    await pg.set_viewport_size({'width': w, 'height': max(844, min(int(H) + 8, 9000))}); await pg.wait_for_timeout(700)
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled')
    print(name, 'ok', H)
    await pg.set_viewport_size({'width': w, 'height': 844})

async def view(pg, name):
    await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'ok')

async def sec(pg, k):
    await pg.evaluate("k=>{mk6Go('h-hubs');if(k!=='') mk6HubSec(k)}", k); await pg.wait_for_timeout(900)

# build 296: the real page after the change (list, each sub page, the whole page with the fixes, landscape Tilt meter)
B296_WARN = """(()=>{const r=[...document.querySelectorAll('#lgBox label.hst-row')].find(x=>x.querySelector('span').textContent.indexOf('When a hub warns')===0);if(!r) return 'no row';
  let n=r.nextElementSibling;if(n&&n.classList.contains('nf-row')&&!n.classList.contains('open')) n.querySelector('.nf-i').click();
  const t=[...document.querySelectorAll('#lgBox label.hst-row')].find(x=>x.querySelector('span').textContent.indexOf('Tip-over')===0)||r;
  const y=t.getBoundingClientRect().top+scrollY-(innerHeight-150);window.scrollTo(0,Math.max(0,y));return 'ok'})()"""
B296_GAP = """(k=>{const c=[...document.querySelectorAll('#lgBox>.p2')].filter(e=>e.getBoundingClientRect().height>0);const e=c[k];if(!e) return 'none';
  const y=e.getBoundingClientRect().bottom+scrollY-420;window.scrollTo(0,Math.max(0,y));return 'ok'})"""

WIDE = r"""(()=>{const W=innerWidth,out=[];const all=[...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&!e.closest('svg'));
 for(const e of all){const r=e.getBoundingClientRect();if(r.width<2||r.height<2) continue;if(r.right<=W+1&&r.left>=-1) continue;
  let x=e.parentElement,clip=false;while(x&&x!==document.body){const c=getComputedStyle(x);if(c.overflowX!=='visible'&&x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=W+1){clip=true;break}x=x.parentElement}
  if(clip) continue;const kids=[...e.children].filter(k=>k.getClientRects().length&&k.getBoundingClientRect().right>W+1);
  const c=getComputedStyle(e);const n=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,3).join('.'):'');
  out.push([n,Math.round(r.left),Math.round(r.right),c.width,c.minWidth,c.display,kids.length,(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,30)])}
 return {sw:document.documentElement.scrollWidth,bw:document.body.scrollWidth,W,n:out.length,leaf:out.filter(o=>o[6]===0).slice(0,30),top:out.slice(0,25)}})()"""

STICK = r"""(()=>{const out=[];const root=document.getElementById('scrHome');
 for(const e of root.querySelectorAll('*')){if(e.closest('svg')&&e.tagName!=='svg') continue;if(!e.getClientRects().length) continue;const p=e.parentElement;if(!p) continue;
  const r=e.getBoundingClientRect(),q=p.getBoundingClientRect();if(r.width<2) continue;
  const pc=getComputedStyle(p);const over=r.right-(q.right-parseFloat(pc.paddingRight)-parseFloat(pc.borderRightWidth));
  if(over>1.5){const c=getComputedStyle(e);const nm=x=>x.tagName.toLowerCase()+(x.id?'#'+x.id:'')+(typeof x.className==='string'&&x.className?'.'+x.className.trim().split(/\s+/).slice(0,3).join('.'):'');
   out.push([nm(e),'in '+nm(p),Math.round(over),Math.round(r.width),c.width,c.minWidth,c.whiteSpace,pc.display,(e.textContent||e.value||'').trim().replace(/\s+/g,' ').slice(0,28)])}}
 return out.slice(0,45)})()"""

WIDEN = "(()=>{const s=document.createElement('style');s.textContent='*{letter-spacing:.07em!important}';document.head.appendChild(s)})()"
RK = r"""(()=>{const b=document.querySelector('#boardGrid .p2rk');if(!b) return 'none';const d=b.closest('.dw')||b.parentElement,cd=b.firstChild;const R=e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};
 const vis=s=>{const e=b.querySelector(s);return e?getComputedStyle(e).display:'-'};
 return {dw:R(d),b:R(b),bcw:b.clientWidth,bch:b.clientHeight,sm:b.classList.contains('sm'),cdH:cd&&cd.offsetHeight,cdR:cd&&R(cd),tf:cd&&cd.style.transform,pxt:vis('.pxt'),od:vis('.p2od'),kvr:vis('.kvr'),bdw:R(b.parentElement),par:b.parentElement.className}})()"""
async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 858, 'height': 384}, device_scale_factor=3, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: ERRS.append(str(e)))
        await pg.add_init_script(g['STUB'])
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("(()=>{__t.C.layout='board';__t.C.dash=true;__t.C.board=__t.cleanBoard([{k:'kn',c:1},{k:'kn',c:3},{k:'kn',c:2},{k:'kn',c:0},{k:'hl',w:2},{k:'rk',w:2}]);__t.syncBoard();mk6Go('drive')})()")
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
        await pg.wait_for_timeout(1500)
        print('RK natural', json.dumps(await pg.evaluate(RK)))
        await pg.screenshot(path=os.path.join(OUT, 'b299-rk-natural.png'))
        for W, H in [(238, 300)]:
            await pg.evaluate("([W,H])=>{const e=document.querySelector('#boardGrid .p2rk'),d=e.closest('.dw');Object.assign(d.style,{width:W+'px',height:H+'px'})}", [W, H])
            await pg.wait_for_timeout(500)
            print('RK', W, H, json.dumps(await pg.evaluate(RK)))
        await pg.screenshot(path=os.path.join(OUT, 'b299-rk-sized.png'))
        print('errors:', ERRS)
        await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b299-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

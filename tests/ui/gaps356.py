"""Build 356: the space round the titles of every page, measured as the eye sees it (from the letters and painted boxes, not
from invisible touch areas). a = top bar to the title, b = title to the first thing under it, both also inside each card
(card edge to its title, title to the content), c = how far an icon on the title's line sits off its middle."""
import asyncio, os, json, sys
HERE = os.path.dirname(os.path.abspath(__file__))
from playwright.async_api import async_playwright
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read(); G = {}; exec(src[src.index('STUB = """'):src.index('RESULTS = []')], G)
ROOT = os.path.dirname(os.path.dirname(HERE)); P = '/app/src/main/assets/index.html'
PAGES = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'm-ch', 'h-prob', 'h-help', 'h-wire', 'h-bud', 'h-cal', 'h-wck', 'h-diag', 'h-hubs',
         'd-rec', 'd-seq', 'd-qa', 's-disp', 's-saf', 's-snd', 's-hub', 's-vib', 's-bat', 's-abt', 'safety', 'backup', 'm-tilt', 'm-pad']
SEED = "(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'MkV Control+',cfg:{layout:'board',limit:100,hubs:[0,1,2],hubT:[40,6,4],board:[{k:'f',c:3,w:1},{k:'f',c:1,w:1},{k:'xy',c:0,d:1,w:1,sw:1},{k:'xy',c:2,d:3,w:1,sw:1}]}},{id:'m2',name:'Tow truck',cfg:{}}],prefs:{seen:true,wn:99,tour:true}}));localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6wnSeen','999')})();"
JS = r"""window.__gaps=function(){
 const cv=document.createElement('canvas').getContext('2d');
 const vis=e=>{if(!e.getClientRects().length) return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&+s.opacity>.05};
 const ink=t=>{const p=t.parentElement,s=getComputedStyle(p),r=document.createRange();r.selectNodeContents(t);const q=[...r.getClientRects()].filter(x=>x.width>0);if(!q.length) return null;const f=q[0],l=q[q.length-1];
  cv.font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily;let x=t.nodeValue.trim();if(s.textTransform==='uppercase') x=x.toUpperCase();if(!x) return null;const m=cv.measureText(x),c=cv.measureText('H');
  const b=y=>y.top+(y.height-(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent))/2+m.fontBoundingBoxAscent;return {top:b(f)-c.actualBoundingBoxAscent,bot:b(l),l:f.left}};
 const txt=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()) if(n.nodeValue.trim()&&vis(n.parentElement)){const i=ink(n);if(i) return i}return null};
 const painted=e=>{const s=getComputedStyle(e),T='rgba(0, 0, 0, 0)';return s.backgroundColor!==T||s.backgroundImage!=='none'||(parseFloat(s.borderTopWidth)>0&&s.borderTopColor!==T&&s.borderTopStyle!=='none')};
 // the first thing the eye meets under y, inside box
 const under=(box,y,skip)=>{let best=1e9,who='';const w=document.createTreeWalker(box,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){let t=null,e=n.nodeType===1?n:n.parentElement;if(skip&&skip.contains(e)) continue;if(!vis(e)) continue;
   if(n.nodeType===3){if(!n.nodeValue.trim()) continue;const i=ink(n);t=i&&i.top}else{const g=n.closest('svg');if(g&&g!==n) continue;if(n.tagName.toLowerCase()==='svg'||n.tagName==='IMG'||painted(n)){const r=n.getBoundingClientRect();if(r.width>3&&r.height>1) t=r.top}}
   if(t!==null&&t>=y+1&&t<best){best=t;who=(e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+String(e.className&&e.className.baseVal===undefined?e.className:'').split(' ')[0])}}return best<1e9?[best,who]:[null,'']};
 const R=x=>x==null?null:Math.round(x*10)/10,bar=document.querySelector('.bar').getBoundingClientRect().bottom,m=document.querySelector('main'),o={cards:[]};
 let h=[...document.querySelectorAll('#subHead h2,.v2-big')].find(vis);if(h){const i=txt(h);o.a=R(i.top-bar);const u=under(m,i.bot,document.getElementById('subHead'));o.b=R(u[0]-i.bot);o.bw=u[1];const ic=document.querySelector('#subBack svg');if(vis(ic)){const r=ic.getBoundingClientRect();o.c=R((r.top+r.bottom)/2-(i.top+i.bot)/2)}}
 let first=[...m.querySelectorAll('.card,.v2-li,.ts-tabs,.v2-search')].filter(vis).map(e=>e.getBoundingClientRect().top);o.first=first.length?R(Math.min(...first)-bar):null;
 [...m.querySelectorAll('.card')].filter(vis).forEach(c=>{const h=[...c.querySelectorAll('h2,h3')].find(x=>vis(x)&&x.closest('.card')===c);if(!h) return;const r=c.getBoundingClientRect(),i=txt(h);if(!i||i.top-r.top>90) return;const u=under(c,i.bot,h.closest('.wr-head,.v2-hch')||h);
  const hd=h.closest('.wr-head'),q={id:c.id,t:h.textContent.trim().slice(0,18),a:R(i.top-r.top),b:R(u[0]===null?null:u[0]-i.bot),w:u[1]};if(hd){const g=[...hd.querySelectorAll('button svg')].find(vis);if(g){const z=g.getBoundingClientRect();q.c=R((z.top+z.bottom)/2-(i.top+i.bot)/2)}}o.cards.push(q)});return o};"""
async def gaps(b, html, W, H, pages=PAGES, css=''):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); out = {}
    await pg.add_init_script(G['STUB'] + SEED); await pg.goto(html + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate(JS)
    if css: await pg.add_style_tag(content=css)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    for v in pages:
        await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(750); out[v] = await pg.evaluate("__gaps()")
    await ctx.close(); return out
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); V = [('baru', 'file://' + ROOT + P)] + ([('lama', 'file://' + os.path.abspath(os.environ['OLD']) + P)] if os.environ.get('OLD') else [])
        J = [(n, u, w, h) for n, u in V for w, h in ((413, 924), (393, 873), (320, 700))]
        for (n, u, w, h), r in zip(J, await asyncio.gather(*(gaps(b, u, w, h) for n, u, w, h in J))):
            for k, x in r.items(): print('GAP', n, w, k, json.dumps(x, ensure_ascii=False))
        await b.close()
if __name__ == '__main__': asyncio.run(main())

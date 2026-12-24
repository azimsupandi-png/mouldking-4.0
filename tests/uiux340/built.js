// Build 341 as built: the same pages and sizes as the approved sketches, nothing injected. Fix 1 draws each control's real
// touch area (its own box plus the invisible layer) and checks it by asking the page what sits under points 22 px from its centre.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8'));
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const OUT = path.join(__dirname, 'out-built'); fs.mkdirSync(OUT, { recursive: true });
const ICON = n => { try { return fs.readFileSync(path.join(__dirname, 'node_modules/lucide-static/icons/' + n + '.svg'), 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim(); } catch (e) { return ''; } };
const ICONS = { '🔋': ICON('battery-full'), '⏱': ICON('timer'), '◀': ICON('arrow-left'), '▶': ICON('arrow-right'), '■': ICON('square'), '✓': ICON('check'), '✕': ICON('x'), '⚠': ICON('triangle-alert') };
const FONTDIR = path.join(__dirname, 'fonts');
const FF = (fam, file, w) => { const f = [file, file.replace('.ttf', '.otf')].map(x => path.join(FONTDIR, x)).find(x => fs.existsSync(x)); return f ? `@font-face{font-family:'${fam}';src:url('file://${f}');font-weight:${w}}` : ''; };
const FONTS_AFTER = [FF('MK Plex', 'IBMPlexSans-Regular.ttf', 400), FF('MK Plex', 'IBMPlexSans-Medium.ttf', 500), FF('MK Plex', 'IBMPlexSans-SemiBold.ttf', 600), FF('MK Plex', 'IBMPlexSans-Bold.ttf', 700),
  FF('MK Plex Mono', 'IBMPlexMono-Regular.ttf', 400), FF('MK Plex Mono', 'IBMPlexMono-SemiBold.ttf', 600),
  FF('MK Barlow', 'BarlowCondensed-Regular.ttf', 400), FF('MK Barlow', 'BarlowCondensed-Medium.ttf', 500), FF('MK Barlow', 'BarlowCondensed-SemiBold.ttf', 600), FF('MK Barlow', 'BarlowCondensed-Bold.ttf', 700)].join('') +
  ":root,html{--f-body:'MK Plex',sans-serif!important;--f-mono:'MK Plex Mono',monospace!important;--f-display:'MK Barlow',sans-serif!important}body{font-family:'MK Plex',sans-serif}";
// The phone does not have IBM Plex / Barlow, so it falls back to its system font (Roboto on stock Android).
const FONTS_PHONE = ":root,html{--f-body:Roboto,sans-serif!important;--f-mono:'Roboto Mono',monospace!important;--f-display:'Roboto Condensed',Roboto,sans-serif!important}body{font-family:Roboto,sans-serif}";
const WIDE = ":root,html{--f-body:'DejaVu Sans',sans-serif!important;--f-display:'DejaVu Sans Condensed','DejaVu Sans',sans-serif!important}body{font-family:'DejaVu Sans',sans-serif}";

const SIZES = { 'redmi-port': [393, 873, 2], 'oppo-port': [413, 924, 1.25], 'redmi-land': [873, 393, 1.25], 'oppo-land': [924, 413, 1.25], 'narrow-port': [310, 690, 2] };
// fix -> pages [mode, page, scroll target]
const FIX = {
  f1: [['mi', 'drive', null], ['mk', 'm-ch', '.stp'], ['mk', 'safety', '#limit'], ['mi', 'h-hubs', null]],
  f2: [['mk', 'home', null], ['mk', 'drive', null], ['mi', 'drive', null], ['mk', 'settings', null]],
  f3: [['mi', 'drive', null], ['mi', 'h-hubs', null], ['mi', 'models', null], ['mk', 'drive', '.tgd']],
};

const LIB = `window.__ux={
 INT:'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=slider],[role=checkbox],[role=radio],.bdw-chip.tap',
 vis(e){if(e.closest('[hidden],[aria-hidden=true]'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth},
 parse(c){const m=c&&c.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);return[p[0],p[1],p[2],p.length>3?p[3]:1]},
 lum(c){const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},
 bg(e){let L=[];for(let a=e;a;a=a.parentElement){const cs=getComputedStyle(a);if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/url\\(/.test(cs.backgroundImage)){const m=cs.backgroundImage.match(/rgba?\\([^)]+\\)/g);if(m){const c=this.parse(m[0]);if(c&&c[3]>.9){L.push(c);break}}}const c=this.parse(cs.backgroundColor);if(c&&c[3]>0){L.push(c);if(c[3]>=.99)break}}let b=[0,0,0];for(let i=L.length-1;i>=0;i--){const l=L[i];b=[0,1,2].map(k=>l[k]*l[3]+b[k]*(1-l[3]))}return b},
 op(e){let o=1;for(let a=e;a;a=a.parentElement)o*=+getComputedStyle(a).opacity;return o},
 ratio(e){const cs=getComputedStyle(e),fg=this.parse(cs.color);if(!fg)return 21;const bg=this.bg(e),a=fg[3]*this.op(e),col=[0,1,2].map(k=>fg[k]*a+bg[k]*(1-a));const A=this.lum(col),B=this.lum(bg);return(Math.max(A,B)+.05)/(Math.min(A,B)+.05)},
 texts(){const out=[];document.querySelectorAll('body *').forEach(e=>{if(!this.vis(e))return;if(e.closest('#uxov'))return;const own=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();if(!own)return;out.push(e)});return out},
 stats(){const ints=[...document.querySelectorAll(this.INT)].filter(e=>this.vis(e)&&!e.disabled&&!e.closest('#uxov'));let small=0;ints.forEach(e=>{const r=this.hit(e);if(Math.min(r.width,r.height)<47.5)small++});
  let t12=0,low=0;this.texts().forEach(e=>{const cs=getComputedStyle(e);let fs=parseFloat(cs.fontSize);if(e instanceof SVGElement){const r=e.getBoundingClientRect();fs=Math.min(fs,r.height/1.15)}if(fs<11.9)t12++;if(e.closest('button:disabled,[aria-disabled=true]'))return;const big=fs>=24||(fs>=18.66&&+cs.fontWeight>=700);if(this.ratio(e)<(big?3:4.5))low++});
  const W=innerWidth;let over=0;document.querySelectorAll('body *').forEach(e=>{if(!this.vis(e)||e.closest('#uxov'))return;const r=e.getBoundingClientRect();if(r.right>W+1||r.left<-1){for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const s=getComputedStyle(a);if(/(auto|scroll|hidden|clip)/.test(s.overflowX)){const ar=a.getBoundingClientRect();if(ar.right<=W+1&&ar.left>=-1)return}}over++}});
  let clip=0;document.querySelectorAll('body *').forEach(e=>{if(!this.vis(e)||e.closest('#uxov'))return;const cs=getComputedStyle(e);if(cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1)clip++});
  return{ints:ints.length,small,t12,low,over,clip}},
 hit(e){let r=e.getBoundingClientRect();if((e.type==='checkbox'||e.type==='radio'||e.type==='range')&&e.closest('label'))r=e.closest('label').getBoundingClientRect();const x=e.__hit;if(x)return{left:r.left-x[0],top:r.top-x[1],width:r.width+2*x[0],height:r.height+2*x[1],right:r.right+x[0],bottom:r.bottom+x[1]};return r},
 ovl(){let o=document.getElementById('uxov');if(!o){o=document.createElement('div');o.id='uxov';o.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647';document.body.appendChild(o)}return o},
 box(r,col,txt){const d=document.createElement('div');d.style.cssText='position:fixed;box-sizing:border-box;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;border:2px solid '+col+';background:'+col.replace(')',',.16)').replace('rgb','rgba')+';border-radius:6px';if(txt){const s=document.createElement('span');s.textContent=txt;s.style.cssText='position:absolute;left:0;top:-15px;font:700 11px/14px sans-serif;color:#fff;background:'+col+';padding:0 3px;border-radius:3px;white-space:nowrap';d.appendChild(s)}this.ovl().appendChild(d)},
 real(){const ints=[...document.querySelectorAll(this.INT)].filter(e=>this.vis(e)&&!e.disabled);let bad=0,miss=0,ok=0;const RED='rgb(226,75,74)',GRN='rgb(29,158,117)',AMB='rgb(239,159,39)';
  ints.forEach(e=>{let r=this.hit(e);let L=r.left,T=r.top,R=r.right,B=r.bottom;
   ['::before','::after'].forEach(p=>{const cs=getComputedStyle(e,p);if(cs.content==='none'||cs.position!=='absolute')return;const er=e.getBoundingClientRect();const w=parseFloat(cs.width),h=parseFloat(cs.height),l=parseFloat(cs.left),t=parseFloat(cs.top);if(!(w>0&&h>0))return;let tx=0,ty=0;const m=cs.transform.match(/matrix\(([^)]+)\)/);if(m){const v=m[1].split(',').map(Number);tx=v[4];ty=v[5]}
    const bl=parseFloat(getComputedStyle(e).borderLeftWidth)||0,bt=parseFloat(getComputedStyle(e).borderTopWidth)||0;const x=er.left+bl+(isNaN(l)?0:l)+tx,y=er.top+bt+(isNaN(t)?0:t)+ty;L=Math.min(L,x);T=Math.min(T,y);R=Math.max(R,x+w);B=Math.max(B,y+h)});
   const W=R-L,H=B-T,m=Math.min(W,H);if(m<47.5){bad++;this.box({left:L,top:T,width:W,height:H},RED,Math.round(W)+'x'+Math.round(H));return}
   const cx=(L+R)/2,cy=(T+B)/2;let hits=0,tot=0;[[0,-22],[0,22],[-22,0],[22,0]].forEach(([dx,dy])=>{const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=innerWidth||y>=innerHeight)return;tot++;const t=document.elementFromPoint(x,y);if(t&&(t===e||e.contains(t)||(e.labels&&[...e.labels].some(l=>l.contains(t)))||(e.closest('label')&&e.closest('label').contains(t))))hits++});
   const er=e.getBoundingClientRect();if(Math.min(er.width,er.height)>=47.5)return;
   if(tot&&hits<tot){miss++;this.box({left:L,top:T,width:W,height:H},AMB,hits+'/'+tot)}else{ok++;this.box({left:L,top:T,width:W,height:H},GRN,'')}});
  return{bad,miss,ok}},
 // FIX 1: every control gets at least a 48 px touch area; the look stays the same (invisible padding).
 fix1(after){const ints=[...document.querySelectorAll(this.INT)].filter(e=>this.vis(e)&&!e.disabled);const RED='rgb(226,75,74)',GRN='rgb(29,158,117)',AMB='rgb(239,159,39)';
  ints.forEach(e=>{e.__hit=null;const r=this.hit(e);if(!after||Math.min(r.width,r.height)>=47.5)return;e.__hit=[Math.max(0,(48-r.width)/2),Math.max(0,(48-r.height)/2)]});
  const hs=ints.map(e=>[e,this.hit(e)]);let bad=0,clash=0;
  hs.forEach(([e,r],i)=>{const m=Math.min(r.width,r.height);if(!after){if(m<47.5){bad++;this.box(r,RED,m<32?Math.round(r.width)+'x'+Math.round(r.height):'')}return}
   if(!e.__hit)return;let hit=false;hs.forEach(([f,q],j)=>{if(j===i||f.contains(e)||e.contains(f))return;const ix=Math.min(r.right,q.right)-Math.max(r.left,q.left),iy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(ix>2&&iy>2)hit=true});
   if(hit){clash++;(this.cl=this.cl||[]).push((e.id||e.tagName+'.'+(typeof e.className==='string'?e.className.split(' ')[0]:''))+' '+Math.round(r.width)+'x'+Math.round(r.height));this.box(r,AMB,'')}else this.box(r,GRN,'')});return{bad,clash,cl:(this.cl||[]).slice(0,12)}},
 // FIX 2: no text under 12 px, sentences 14 px, every text at least 4.5:1 (3:1 for big text).
 fix2(){let n12=0,n14=0,nc=0,nd=0;this.texts().forEach(e=>{const cs=getComputedStyle(e);const own=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
   if(e instanceof SVGElement){const r=e.getBoundingClientRect(),fs=parseFloat(cs.fontSize),seen=r.height/1.15;if(seen>0&&seen<11.9){const k=12/seen;e.style.fontSize=(fs*k)+'px';n12++}}
   else{const fs=parseFloat(cs.fontSize);if(fs<11.9){e.style.setProperty('font-size','12px','important');n12++}else if(fs<13.9&&own.length>24&&!/^(BUTTON|LABEL)$/.test(e.tagName)&&!e.closest('button,.v2-nav')){e.style.setProperty('font-size','14px','important');n14++}}});
  this.texts().forEach(e=>{if(e.closest('button:disabled,[aria-disabled=true]'))return;const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize),big=fs>=24||(fs>=18.66&&+cs.fontWeight>=700),need=big?3:4.5;if(this.ratio(e)>=need)return;const fg0=this.parse(cs.color);if(!fg0||Math.max(...fg0.slice(0,3))-Math.min(...fg0.slice(0,3))>40)return;if(/text/.test(cs.backgroundClip+cs.webkitBackgroundClip)||(cs.webkitTextFillColor&&cs.webkitTextFillColor!==cs.color))return;if(e.closest('.estop,[class*=estop],[class*=e-stop]'))return;
   const bt=e.closest('button');if(bt){const bb=this.bg(bt);if(Math.max(...bb)-Math.min(...bb)>60)return}
   for(let a=e;a&&a!==document.body;a=a.parentElement){const o=+getComputedStyle(a).opacity;if(o<.8&&a.classList&&a.classList.contains('off')){a.style.setProperty('opacity','.8','important');nd++}}
   const fg=this.parse(getComputedStyle(e).color),bg=this.bg(e),light=this.lum(bg)<.4;let c=fg.slice(0,3);for(let s=0;s<40&&this.ratio(e)<need;s++){c=c.map(v=>light?v+(255-v)*.08:v*.92);e.style.setProperty('color','rgb('+c.map(Math.round).join(',')+')','important')}nc++});
  return{n12,n14,nc,nd}},
 // FIX 3: the app's own fonts bundled, and text symbols swapped for Lucide icons.
 fix3(icons){let n=0;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const hits=[];let t;while(t=w.nextNode()){if(/[🔋⏱◀▶■✓✕⚠]/u.test(t.textContent)&&t.parentElement&&!t.parentElement.closest('script,style,#uxov'))hits.push(t)}
  hits.forEach(t=>{const sp=document.createElement('span');sp.innerHTML=t.textContent.replace(/\\uFE0F/g,'').replace(/[🔋⏱◀▶■✓✕⚠]/gu,ch=>{n++;return '<i class="uxic" aria-hidden="true">'+(icons[ch]||ch)+'</i>'});t.replaceWith(...sp.childNodes)});
  const st=document.createElement('style');st.textContent='.uxic{display:inline-flex;vertical-align:-.15em;width:1.05em;height:1.05em;margin:0 .12em}.uxic svg{width:100%;height:100%;stroke-width:2.2}';document.head.appendChild(st);return{icons:n}}
};`;

async function open(b, W, H, dpr, mode, css) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(String(e).slice(0, 140))); pg.on('dialog', d => d.dismiss());
  await pg.addInitScript(cfg.STUB + (mode === 'mi' ? cfg.MISEED + cfg.HI : ''));
  await pg.addInitScript(`document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.id='uxfont';s.textContent=${JSON.stringify(css)};document.head.appendChild(s)})`);
  await pg.route('**/*', r => r.request().url().startsWith('http') ? r.abort() : r.continue());
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()");
  await pg.evaluate(LIB);
  if (mode === 'mi') { await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.waitForTimeout(900); }
  return [ctx, pg];
}
async function goPage(pg, v, sel) {
  await pg.evaluate(v => { document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim,#uxov').forEach(e => e.remove()); mk6Go(v); }, v); await pg.waitForTimeout(700);
  if (sel) { await pg.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await pg.waitForTimeout(300); }
  await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.style.display='none'})");
}

(async () => {
  let b; try { b = await chromium.launch(); } catch (e) { b = await chromium.launch({ channel: 'chrome' }); }
  const res = {};
  for (const [fx, pages] of Object.entries(FIX)) {
    for (const [sz, [W, H, dpr]] of Object.entries(SIZES)) {
      const land = W > H;
      const list = land ? pages.filter(p => p[1] === 'drive').slice(0, 1) : pages; // landscape shows the drive board on every tab
      for (const [mode, v, sel] of list) {
        for (const side of ['before', 'built']) {
          if (side === 'before') continue;
          const css = '';
          const [ctx, pg] = await open(b, W, H, dpr, mode, css);
          try {
            await goPage(pg, v, sel);
            let info = {};
            if (fx === 'f1') info = await pg.evaluate(() => __ux.real());
            const stats = await pg.evaluate(() => __ux.stats());
            const c1 = await pg.evaluate('window.__lcxN||0'); await pg.waitForTimeout(1500); stats.churn = (await pg.evaluate('window.__lcxN||0')) - c1;
            const key = [fx, sz, mode + '-' + v, side].join('|');
            res[key] = { ...info, ...stats, errs: pg.errs.slice(0, 3) };
            await pg.evaluate("document.querySelectorAll('.hint1,.toast,#toast').forEach(e=>{e.style.display='none'})");
            await pg.screenshot({ path: path.join(OUT, `${fx}-${sz}-${mode}-${v}-${side}.jpg`), type: 'jpeg', quality: 66 });
          } catch (e) { res[[fx, sz, mode + '-' + v, side].join('|')] = { fail: String(e).slice(0, 200) }; }
          await ctx.close();
        }
      }
    }
  }
  // Fix 2 at 310 px with a wider font (phone fonts are often wider than the test server's): does anything spill out or get cut?
  for (const [mode, v, sel] of FIX.f2) for (const side of ['built']) {
    const [ctx, pg] = await open(b, 310, 690, 2, mode, WIDE);
    try { await goPage(pg, v, sel); let info = {}; res[['f2wide', 'narrow-port', mode + '-' + v, side].join('|')] = { ...info, ...(await pg.evaluate(() => __ux.stats())) };
      await pg.evaluate("document.querySelectorAll('.hint1,.toast,#toast').forEach(e=>{e.style.display='none'})"); await pg.screenshot({ path: path.join(OUT, `f2wide-narrow-port-${mode}-${v}-${side}.jpg`), type: 'jpeg', quality: 66 });
    } catch (e) { res[['f2wide', 'narrow-port', mode + '-' + v, side].join('|')] = { fail: String(e).slice(0, 200) }; }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, 'sketch.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
  console.log('fonts', fs.existsSync(FONTDIR) ? fs.readdirSync(FONTDIR).join(',') : 'none');
  console.log('icons found', Object.entries(ICONS).map(([k, v]) => k + (v ? 'ok' : 'MISSING')).join(' '));
})();

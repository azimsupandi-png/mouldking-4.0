// Lists every control under 48 px on every page (both phones, 310 px, landscape), unique by kind. Read only.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8'));
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const SIZES = { 'redmi-port': [393, 873], 'narrow-port': [310, 690], 'redmi-land': [873, 393] };
const P = `(()=>{const INT='button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=slider],[role=checkbox],[role=radio],.bdw-chip.tap,[onclick]';
 const vis=e=>{if(e.closest('[hidden],[aria-hidden=true]'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1};
 const out=[];document.querySelectorAll(INT).forEach(e=>{if(!vis(e)||e.disabled)return;let r=e.getBoundingClientRect();if((e.type==='checkbox'||e.type==='radio'||e.type==='range')&&e.closest('label'))r=e.closest('label').getBoundingClientRect();
  if(Math.min(r.width,r.height)>=47.5)return;const cs=getComputedStyle(e),b=getComputedStyle(e,'::before').content,a=getComputedStyle(e,'::after').content,p=e.parentElement;
  out.push({k:e.tagName.toLowerCase()+(e.type&&e.tagName==='INPUT'?'['+e.type+']':'')+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/).join('.'):''),par:p?(p.tagName.toLowerCase()+(p.id?'#'+p.id:'')+(typeof p.className==='string'&&p.className?'.'+p.className.trim().split(/\\s+/).slice(0,2).join('.'):'')):'',w:Math.round(r.width),h:Math.round(r.height),b,a,d:cs.display,pos:cs.position,ov:cs.overflow,lab:(e.getAttribute('aria-label')||e.innerText||e.value||'').slice(0,20)})});return out})()`;
(async () => {
  let b; try { b = await chromium.launch(); } catch (e) { b = await chromium.launch({ channel: 'chrome' }); }
  const seen = {};
  for (const [sz, [W, H]] of Object.entries(SIZES)) for (const mode of ['mk', 'mi']) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const pg = await ctx.newPage(); pg.on('dialog', d => d.dismiss());
    await pg.addInitScript(cfg.STUB + (mode === 'mi' ? cfg.MISEED + cfg.HI : ''));
    await pg.route('**/*', r => r.request().url().startsWith('http') ? r.abort() : r.continue());
    await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 }); await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()");
    if (mode === 'mi') { await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.waitForTimeout(900); }
    for (const v of cfg.PAGES) {
      try { await pg.evaluate(v => { document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e => e.remove()); mk6Go(v) }, v); await pg.waitForTimeout(500);
        await pg.evaluate("document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true})"); await pg.waitForTimeout(150);
        for (const x of await pg.evaluate(P)) { const s = seen[x.k] || (seen[x.k] = { ...x, pages: [], n: 0 }); s.n++; const t = sz + ':' + v; if (!s.pages.includes(t) && s.pages.length < 6) s.pages.push(t); s.w = Math.min(s.w, x.w); s.h = Math.min(s.h, x.h); }
      } catch (e) { console.log('FAIL', v, String(e).slice(0, 100)); }
    }
    // board edit sheet too
    try { await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(600); } catch (e) {}
    await ctx.close();
  }
  await b.close();
  console.log('PROBE ' + JSON.stringify(Object.values(seen)));
})();

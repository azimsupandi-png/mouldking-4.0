// Build 342: details of controls whose centre tap lands on another control (new build only): sizes, the layer, a crop.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8'));
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const OUT = path.join(__dirname, 'out-miss'); fs.mkdirSync(OUT, { recursive: true });
const D = `(()=>{const INT='button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=slider],[role=checkbox],[role=radio],.bdw-chip.tap';
 const vis=e=>{if(e.closest('[hidden],[aria-hidden=true]'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05||cs.pointerEvents==='none')return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth};
 const nm=e=>e?(e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/).join('.'):''))+'['+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,14)+']':'none';
 const rr=r=>[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];
 const out=[];document.querySelectorAll(INT).forEach(e=>{if(!vis(e)||e.disabled)return;const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  if(!t||t===e||e.contains(t)||t.contains(e))return;if(e.labels&&[...e.labels].some(l=>l.contains(t)))return;const tb=t.closest(INT);if(!tb||tb===e||tb.id==='tabPlus')return;
  const a=getComputedStyle(tb,'::after'),b=getComputedStyle(tb,'::before');
  out.push({e:nm(e),er:rr(r),pe:e.parentElement&&nm(e.parentElement),hit:nm(tb),hr:rr(tb.getBoundingClientRect()),hcs:getComputedStyle(tb).minHeight+'/'+getComputedStyle(tb).position,after:a.content!=='none'?a.width+'x'+a.height+' '+a.position:'',before:b.content!=='none'?b.width+'x'+b.height:''})});return out})()`;
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  const all = [];
  for (const [sz, W, H] of [['oppo', 413, 924], ['narrow', 310, 690]]) for (const mode of ['mk', 'mi']) {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage(); pg.on('dialog', d => d.dismiss());
    await pg.addInitScript(cfg.STUB + (mode === 'mi' ? cfg.MISEED + cfg.HI : ''));
    await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
    await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 }); await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()");
    if (mode === 'mi') { await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.waitForTimeout(800); }
    for (const v of ['m-ch', 'h-hubs', 'm-pad', 'h-diag', 's-disp', 'safety', 'h-wire']) {
      await pg.evaluate(v => { document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e => e.remove()); mk6Go(v) }, v); await pg.waitForTimeout(500);
      await pg.evaluate("document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true})"); await pg.waitForTimeout(150);
      for (let k = 0; k < 6; k++) {
        for (const m of await pg.evaluate(D)) { const key = m.e + '>' + m.hit; if (all.some(x => x.key === key)) continue; m.key = key; m.at = sz + ':' + mode + ':' + v; all.push(m);
          const c = { x: Math.max(0, Math.min(m.er[0], m.hr[0]) - 20), y: Math.max(0, Math.min(m.er[1], m.hr[1]) - 20) }; c.width = Math.min(W - c.x, Math.max(m.er[0] + m.er[2], m.hr[0] + m.hr[2]) - c.x + 20); c.height = Math.min(H - c.y, Math.max(m.er[1] + m.er[3], m.hr[1] + m.hr[3]) - c.y + 20);
          await pg.evaluate(([a, b]) => { const o = document.createElement('div'); o.id = 'mx'; o.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;left:' + a[0] + 'px;top:' + a[1] + 'px;width:' + a[2] + 'px;height:' + a[3] + 'px;outline:2px solid #e24b4a'; const p = o.cloneNode(); p.style.left = b[0] + 'px'; p.style.top = b[1] + 'px'; p.style.width = b[2] + 'px'; p.style.height = b[3] + 'px'; p.style.outline = '2px dashed #1d9e75'; p.id = 'mx2'; document.body.append(o, p); }, [m.er, m.hr]);
          await pg.screenshot({ path: path.join(OUT, 'm' + all.length + '.jpg'), type: 'jpeg', quality: 70, clip: c }); await pg.evaluate("document.getElementById('mx').remove();document.getElementById('mx2').remove()"); }
        const more = await pg.evaluate(() => { const s = document.scrollingElement; const y = s.scrollTop; s.scrollTop += innerHeight * .8; return s.scrollTop !== y; }); if (!more) break; await pg.waitForTimeout(150);
      }
      await pg.evaluate('document.scrollingElement.scrollTop=0');
    }
    await ctx.close();
  }
  await br.close();
  console.log('MISS ' + JSON.stringify(all));
})();

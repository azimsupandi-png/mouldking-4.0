// Group B sketches (Azim: "Buat lakaran kumpulan B"), drawn on the real app with his board: now (342) and proposals.
// Proposals are only CSS/JS injected for the picture; nothing here changes the app.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8')); const { SEED } = require('./seed342');
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const OUT = path.join(__dirname, 'out-b'); fs.mkdirSync(OUT, { recursive: true });
const RES = {};
// 4: bigger readings. A = % POWER 1.6x with tighter spacing, XY labels 16 (was 12) moved into free corners. B = A + number 1.15x.
const P4 = n => `(()=>{if(${n}>0)document.querySelectorAll('.dw svg text, .bdw svg text').forEach(t=>{const s=t.textContent.trim();
  if(s==='% POWER'){const f=+t.getAttribute('font-size');if(!t.__f0)t.__f0=f;t.setAttribute('font-size',(t.__f0*1.6).toFixed(1));t.setAttribute('letter-spacing','.06em');
    t.setAttribute('y',(+t.getAttribute('y')+t.__f0*.35).toFixed(1))}
  if(${n}===2&&t.classList.contains('mv')){const f=+t.getAttribute('font-size');t.setAttribute('font-size',(f*1.15).toFixed(1))}
  if(t.closest('svg.xwv')&&t.getAttribute('fill')==='#cfd4db'&&t.getAttribute('font-size')==='12'){t.setAttribute('font-size','16');
    if(+t.getAttribute('y')<40){t.setAttribute('x','25');t.setAttribute('y','15')}else{t.setAttribute('x','258');t.setAttribute('y','233')}}});
 const o=[];document.querySelectorAll('.dw svg text, .bdw svg text').forEach(t=>{if(t.getAttribute('display')==='none'||!t.textContent.trim())return;const a=t.getBoundingClientRect();const c=t.closest('.dw,.bdw').getBoundingClientRect();
  if(a.left<c.left||a.right>c.right||a.top<c.top||a.bottom>c.bottom)o.push('out '+t.textContent);t.closest('svg').querySelectorAll('text').forEach(u=>{if(u===t||u.getAttribute('display')==='none'||!u.textContent.trim())return;const b=u.getBoundingClientRect();
  if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1&&t.textContent<u.textContent)o.push('on '+t.textContent+'|'+u.textContent)})});
 const px=[...document.querySelectorAll('.dw svg text, .bdw svg text')].filter(t=>/POWER|^[A-F]\\d$/.test(t.textContent.trim())).slice(0,6).map(t=>t.textContent.trim()+':'+Math.round(t.getBoundingClientRect().height*.8));
 return {spill:[...new Set(o)],px}})()`;
// 5: sideways bar buttons 48 px (A), and the same with the hub pill shortened to its rings while the bar is open (B)
const P5 = n => `(()=>{const st=document.createElement('style');st.textContent='html.dash-l.v2-dbopen #dashBar>.btn:not([hidden]),html.dash-l #dashBar>#dbMore,html.dash-l #dashBar>#dbLock{min-width:48px!important;height:48px!important;min-height:48px!important;border-radius:24px!important}html.dash-l.v2-dbopen #dashBar select{min-height:48px!important}html.dash-l.v2-dbopen #dashBar{height:56px!important;margin-top:-12px!important;align-items:center!important}'
  +(${n}===2?'html.dash-l.v2-dbopen .v2-pill .ptx,html.dash-l.v2-dbopen .v2-pill .psig,html.dash-l.v2-dbopen .v2-pill .pdv,html.dash-l.v2-dbopen .v2-pill .pbats{display:none!important}':'');document.head.appendChild(st);return 1})()`;
// 6: picker names: two tiles a row on screens under 340 px
const P6 = `(()=>{const st=document.createElement('style');st.textContent='@media (max-width:339px){.bd-types.v2-gal2{grid-template-columns:repeat(2,minmax(0,1fr))!important}}';document.head.appendChild(st);dispatchEvent(new Event('resize'));return 1})()`;
// 7: sideways edit: A = tools 44 px in the corner + bigger channel chip; B = tools in a strip above the widget, outside it
const P7 = n => `(()=>{const st=document.createElement('style');st.textContent=':root.dash .dw .bdw-ed .btn{min-width:44px!important;width:44px!important;flex:0 0 44px!important;height:44px!important;min-height:44px!important;font-size:18px}:root.dash .dw .bdw-chip{font-size:1.12em;padding:.06em .4em!important;border-radius:7px}'
  +(${n}===2?'#edStrip{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:10px!important;transform:translateX(-50%);display:flex!important;gap:8px!important;padding:6px 10px!important;border-radius:18px;background:rgba(14,16,20,.94);box-shadow:0 8px 24px rgba(0,0,0,.7);border:1px solid rgba(255,196,0,.5);z-index:9999!important;max-width:none!important;flex-wrap:nowrap!important}':'');document.head.appendChild(st);return 1})()`;
async function page(br, W, H, opts = {}) {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage(); pg.on('dialog', d => d.dismiss());
  await pg.addInitScript(cfg.STUB + SEED); await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());window.MK6Bridge.send=function(){}");
  if (opts.conn) { await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(600); }
  await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(1300); return { ctx, pg };
}
const shot = (pg, n, clip) => pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 72, clip });
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  // 4 readings: portrait OPPO and Redmi, sideways OPPO, narrow 310
  for (const [sz, W, H] of [['oppo-port', 413, 924], ['oppo-land', 924, 413], ['narrow-port', 310, 690]]) for (const v of [0, 1, 2]) {
    const { ctx, pg } = await page(br, W, H, { conn: true });
    if (W < H) await pg.evaluate("var g=document.getElementById('boardGrid');g&&g.scrollIntoView({block:'start'})");
    await pg.waitForTimeout(300); const r = await pg.evaluate(P4(v));
    RES['4-' + sz + '-' + v] = r; await shot(pg, '4-' + sz + '-' + v); await ctx.close();
  }
  // 5 bar: open More, then Edit, at OPPO, Redmi and 690 sideways
  for (const [sz, W, H] of [['oppo-land', 924, 413], ['redmi-land', 873, 393], ['narrow-land', 690, 310]]) for (const v of [0, 1, 2]) {
    const { ctx, pg } = await page(br, W, H); if (v) await pg.evaluate(P5(v));
    await pg.evaluate("var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('dbMore').click()"); await pg.waitForTimeout(400);
    await shot(pg, '5-' + sz + '-more-' + v, { x: 0, y: 0, width: W, height: 70 });
    await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.waitForTimeout(500);
    await shot(pg, '5-' + sz + '-edit-' + v, { x: 0, y: 0, width: W, height: 70 });
    RES['5-' + sz + '-' + v] = await pg.evaluate(() => { const b = document.getElementById('dashBar'); const o = []; [...b.children].forEach(e => { const q = e.getBoundingClientRect(); if (q.width > 2) o.push((e.id || e.className.split(' ')[0]) + ':' + Math.round(q.left) + '-' + Math.round(q.right) + 'x' + Math.round(q.height)); });
      const p = document.querySelector('.v2-pill'); return { scroll: b.scrollWidth > b.clientWidth + 1, pill: p ? Math.round(p.getBoundingClientRect().right) : null, bar: Math.round(b.getBoundingClientRect().left), items: o }; });
    await ctx.close();
  }
  // 6 picker at 310 px, Text size Large (names 1.2x)
  for (const v of [0, 1]) {
    const { ctx, pg } = await page(br, 310, 690);
    await pg.evaluate("document.getElementById('bdEdit')&&document.getElementById('bdEdit').click()"); await pg.waitForTimeout(400);
    await pg.evaluate("var e=document.getElementById('bdEditor');if(e){e.hidden=false;e.scrollIntoView({block:'start'})}");
    await pg.evaluate(() => { const st = document.createElement('style'); st.textContent = '.bd-types.v2-gal2 .gl{font-size:14.4px}'; document.head.appendChild(st); dispatchEvent(new Event('resize')); });
    if (v) await pg.evaluate(P6); await pg.waitForTimeout(600);
    RES['6-' + v] = await pg.evaluate(() => [...document.querySelectorAll('.bd-types.v2-gal2 .gl')].filter(g => g.offsetWidth && g.getBoundingClientRect().height > parseFloat(getComputedStyle(g).fontSize) * 1.8).map(g => g.textContent.trim()));
    await shot(pg, '6-narrow-' + v); await ctx.close();
  }
  // 7 sideways edit with the XY pad picked
  for (const [sz, W, H] of [['oppo-land', 924, 413], ['narrow-land', 690, 310]]) for (const v of [0, 1, 2]) {
    const { ctx, pg } = await page(br, W, H); if (v) await pg.evaluate(P7(v));
    await pg.evaluate("var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('dbMore').click();document.getElementById('dbEdit').click()"); await pg.waitForTimeout(500);
    const c = await pg.evaluate(() => { const d = [...document.querySelectorAll('.dw.dw-ed')][4]; const q = d.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height * .7]; });
    await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(500);
    if (v === 2) await pg.evaluate(() => { const e = document.querySelector('.dw.sel .bdw-ed'); if (e) { e.id = 'edStrip'; document.body.appendChild(e); } }); await pg.waitForTimeout(200);
    RES['7-' + sz + '-' + v] = await pg.evaluate(() => { const e = document.querySelector('.dw.sel .bdw-ed') || document.getElementById('edStrip'); if (!e) return 'no tools'; const q = e.getBoundingClientRect(); return [...e.querySelectorAll('.btn')].map(b => Math.round(b.getBoundingClientRect().width)).join(',') + ' at ' + Math.round(q.left) + ',' + Math.round(q.top); });
    await shot(pg, '7-' + sz + '-' + v); await ctx.close();
  }
  await br.close(); fs.writeFileSync(path.join(__dirname, 'resB.json'), JSON.stringify(RES)); console.log(JSON.stringify(RES));
})();

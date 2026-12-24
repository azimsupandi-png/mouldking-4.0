// Build 344 checks on the real app with Azim's board: A4 (Stay pads hold the start lock, a tap on the pill frees it),
// A2 (a tap on a greyed Edit says why), the Hubs & names title with Mi hubs, and pictures for the report.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8')); const { B } = require('./seed342');
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const OUT = path.join(__dirname, 'out-344'); fs.mkdirSync(OUT, { recursive: true });
const RES = {}, ERR = [];
const seed = (board, hubT) => "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [{ id: 'm1', name: 'MkV Control+',
  cfg: { layout: 'board', hubs: [0, 1, 2], hubT, board, dgv: 2 } }], prefs: { seen: true } })) + ");";
const STAY = B.map(it => it.k === 'xy' ? Object.assign({}, it, { hd: 1 }) : it);
async function page(br, W, H, sd) {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss()); pg.on('pageerror', e => ERR.push(W + 'x' + H + ' ' + e));
  await pg.addInitScript(cfg.STUB + sd); await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());window.MK6Bridge.send=function(){}");
  await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(500);
  await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(1300); return { ctx, pg };
}
const shot = (pg, n) => pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 74 });
const state = pg => pg.evaluate(() => { const p = document.getElementById('v2Pill'), t = document.getElementById('toast');
  return { pill: (p.querySelector('.ptx') || {}).textContent, lock: p.getAttribute('data-lock'), lks: p.getAttribute('data-lks'), st: p.getAttribute('data-st'),
    toast: t && !t.hidden ? t.textContent.trim() : '', pads: [...document.querySelectorAll('svg.xwv .xy-kn')].map(k => k.getAttribute('transform')) }; });
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  for (const [sz, W, H] of [['oppo-port', 413, 924], ['oppo-land', 924, 413], ['redmi-port', 393, 873], ['narrow-port', 310, 690]]) {
    const { ctx, pg } = await page(br, W, H, seed(STAY, [6, 4, 6]));
    if (W < H) await pg.evaluate("var g=document.getElementById('boardGrid');g&&g.scrollIntoView({block:'start'})");
    await pg.waitForTimeout(300);
    // push both pads to the top right corner and let go (they stay there)
    const pads = await pg.evaluate(() => [...document.querySelectorAll('svg.xwv')].map(s => { const r = s.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }));
    for (const [x, y, w, h] of pads) { const cx = x + w * .53, cy = y + h * .5; await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + w * .3, cy - h * .35, { steps: 6 }); await pg.mouse.move(x + w * .95, y + h * .05, { steps: 4 }); await pg.mouse.up(); }
    await pg.waitForTimeout(300);
    const r = { before: await state(pg) };
    await pg.evaluate("window.mk6ArmLock()"); await pg.waitForTimeout(700);   // the lock armed again (link ready, model switch)
    r.locked = await state(pg); await shot(pg, 'a4-' + sz + '-1-locked');
    await pg.evaluate(() => document.getElementById('v2Pill').scrollIntoView({ block: 'nearest' })); await pg.waitForTimeout(700);
    const pb = await pg.evaluate(() => { const q = document.getElementById('v2Pill').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    r.hit = await pg.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.id || e.className.baseVal || e.className) + ' in ' + (e.closest('#v2Pill') ? 'pill' : 'other') : null; }, pb);
    r.ev = await pg.evaluate(() => { window.__ev = []; const p = document.getElementById('v2Pill'); ['pointerdown', 'pointerup', 'click'].forEach(n => p.addEventListener(n, e => window.__ev.push(n + (e.defaultPrevented ? '!' : '')))); document.addEventListener('click', e => window.__ev.push('doc-click:' + (e.target.id || e.target.tagName)), true); return 1; });
    await pg.touchscreen.tap(pb[0], pb[1]); await pg.waitForTimeout(900); r.ev = await pg.evaluate(() => window.__ev);
    r.after = await state(pg); await shot(pg, 'a4-' + sz + '-2-tapped');
    RES['a4-' + sz] = r; await ctx.close();
  }
  // A2: hub running, tap the greyed Edit (sideways bar and upright board header)
  for (const [sz, W, H] of [['oppo-land', 924, 413], ['oppo-port', 413, 924]]) {
    const { ctx, pg } = await page(br, W, H, seed(B, [6, 4, 6]));
    const id = W > H ? 'dbEdit' : 'bdEdit';
    if (W > H) { await pg.evaluate("var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('dbMore').click()"); await pg.waitForTimeout(400); }
    else { await pg.evaluate("var g=document.getElementById('boardGrid');g&&g.scrollIntoView({block:'start'})"); await pg.waitForTimeout(300); }
    const q = await pg.evaluate(i => { const b = document.getElementById(i); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { dis: b.disabled, vis: r.width > 0, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
    if (q && q.vis) { await pg.touchscreen.tap(q.x, q.y); await pg.waitForTimeout(500); }
    RES['a2-' + sz] = { id, q, toast: await pg.evaluate(() => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent.trim() : ''; }) };
    await shot(pg, 'a2-' + sz); await ctx.close();
  }
  // B4: % POWER and XY labels, measured as in the sketch (text out of its card, or on other text)
  const MEAS = `(()=>{const o=[];document.querySelectorAll('.dw svg text, .bdw svg text').forEach(t=>{if(t.getAttribute('display')==='none'||!t.textContent.trim())return;const a=t.getBoundingClientRect();const c=t.closest('.dw,.bdw').getBoundingClientRect();
  if(a.left<c.left||a.right>c.right||a.top<c.top||a.bottom>c.bottom)o.push('out '+t.textContent);t.closest('svg').querySelectorAll('text').forEach(u=>{if(u===t||u.getAttribute('display')==='none'||!u.textContent.trim())return;const b=u.getBoundingClientRect();
  if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1&&t.textContent<u.textContent)o.push('on '+t.textContent+'|'+u.textContent)})});
  const px=[...document.querySelectorAll('.dw svg text, .bdw svg text')].filter(t=>/POWER|^[A-F]\\d$/.test(t.textContent.trim())).slice(0,6).map(t=>t.textContent.trim()+':'+Math.round(t.getBoundingClientRect().height*.8));
  return {spill:[...new Set(o)],px}})()`;
  for (const [sz, W, H] of [['oppo-port', 413, 924], ['oppo-land', 924, 413], ['redmi-port', 393, 873], ['redmi-land', 873, 393], ['narrow-port', 310, 690]]) {
    const { ctx, pg } = await page(br, W, H, seed(B, [6, 4, 6]));
    if (W < H) await pg.evaluate("var g=document.getElementById('boardGrid');g&&g.scrollIntoView({block:'start'})");
    await pg.waitForTimeout(400); RES['b4-' + sz] = await pg.evaluate(MEAS); await shot(pg, 'b4-' + sz); await ctx.close();
  }
  // A3: Hubs & names title with two Mi hubs and a C1
  { const { ctx, pg } = await page(br, 393, 873, seed(B, [30, 30, 31])); await pg.evaluate("mk6Go('h-hubs')"); await pg.waitForTimeout(900);
    RES['a3'] = await pg.evaluate(() => { const h = document.querySelector('.v2-hch h2'); return h ? h.textContent : null; }); await shot(pg, 'a3-redmi-hubs'); await ctx.close(); }
  await br.close(); RES.errors = ERR; fs.writeFileSync(path.join(__dirname, 'res344.json'), JSON.stringify(RES)); console.log(JSON.stringify(RES));
})();

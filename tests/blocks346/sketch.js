// Sketches (Azim: "Buat scratch sahaja"): a Scratch-style block editor in place of Sequences, drawn on the real app (build 345)
// with the real Blockly 13.5.1 library running inside the page. Nothing here changes the app.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../uiux340/cfg.json'), 'utf8')); const { B } = require('../uiux340/seed342');
const ICO = JSON.parse(fs.readFileSync(path.join(__dirname, 'icons.json'), 'utf8'));
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const BL = p => fs.readFileSync(path.join(__dirname, 'node_modules/blockly', p), 'utf8');
const MEDIA = 'file://' + path.resolve(__dirname, 'node_modules/blockly/media') + '/';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const RES = {}, ERR = [];
const TK = { b: [{ c: 0, t: 0, d: 2, p: 60, e: 0, m: 0 }, { c: 1, t: 0, d: 2, p: 60, e: 0, m: 0 }, { c: 2, t: 2.5, d: 1.5, p: 40, e: 0, m: 0 }, { c: 5, t: 4.5, d: 2, p: 100, e: 0, m: 1 }], l: [0, 1, 2, 5], z: { a: 0, b: 4, n: 3 }, mk: [] };
const seed = (hubT, extra) => "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [{ id: 'm1', name: 'My board',
  cfg: Object.assign({ layout: 'board', hubs: [0, 1, 2], hubT, board: B, dgv: 2, seq: [{ id: 'sq1', name: 'Dig and dump', loop: false, reps: 1, speed: 1, delay: 0, tk: TK }] }, extra) }], prefs: { seen: true } })) + ");";
async function page(br, W, H, o = {}) {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss()); pg.on('pageerror', e => ERR.push(W + 'x' + H + ' ' + e));
  await pg.addInitScript(cfg.STUB + seed(o.hubT || [6, 4, 6])); await pg.route('**/*', q => { if (q.request().url().startsWith('http')) { ERR.push('net ' + q.request().url()); q.abort(); } else q.continue(); });
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());window.MK6Bridge.send=function(){}");
  await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(500);
  await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(1300); return { ctx, pg, W, H };
}
const shot = (pg, n) => pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 78 });
const CSS = fs.readFileSync(path.join(__dirname, 'sketch.css'), 'utf8');
async function editor(p, o) {
  const { pg } = p; await pg.addStyleTag({ content: CSS });
  for (const f of ['blockly_compressed.js', 'msg/en.js']) await pg.addScriptTag({ content: BL(f) });
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'convert.js'), 'utf8') }); await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'editor.js'), 'utf8') });
  const r = await pg.evaluate(([I, M, T, q]) => window.pgOpen(I, M, T, q), [ICO, MEDIA, TK, o]); await pg.waitForTimeout(700); return r;
}
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  const S = { oppo: [413, 924], redmi: [393, 873], narrow: [310, 690], oppoL: [924, 413], redmiL: [873, 393], narrowL: [690, 310] };
  const one = async (n, sz, o, f) => { const p = await page(br, ...S[sz], o); try { RES[n + '-' + sz] = await f(p); } catch (e) { ERR.push(n + sz + ' ' + e); } await shot(p.pg, n + '-' + sz); await p.ctx.close(); };
  // now: the Sequence editor of build 345
  for (const z of ['oppo', 'oppoL']) await one('now', z, {}, async p => { await p.pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await p.pg.waitForTimeout(600); return 1; });
  for (const z of Object.keys(S)) {
    await one('edit', z, {}, p => editor(p, { prog: 'conv' }));
    await one('run', z, {}, p => editor(p, { prog: 'conv', run: 1 }));
    await one('pick', z, {}, p => editor(p, { prog: 'conv', cat: 1 }));
  }
  for (const z of ['oppo', 'narrow', 'oppoL']) await one('sense', z, { hubT: [21, 4, 6] }, p => editor(p, { prog: 'sense', cat: 4 }));
  // drive: the real board, a program tile added in place of the winch widget; the program really runs as the saved sequence
  for (const z of Object.keys(S)) for (const run of [0, 1]) await one(run ? 'drive-run' : 'drive-idle', z, {}, async p => {
    await p.pg.addStyleTag({ content: CSS }); await p.pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'editor.js'), 'utf8') });
    if (p.W < p.H) await p.pg.evaluate("var g=document.getElementById('boardGrid');g&&g.scrollIntoView({block:'start'})");
    if (run) await p.pg.evaluate("document.querySelector('#quick .qa-t').click()"); await p.pg.waitForTimeout(500);
    return p.pg.evaluate(([I, r]) => window.pgTile(I, r), [ICO, run]); });
  await one('list', 'oppo', {}, async p => { await p.pg.evaluate("mk6Go('d-seq')"); await p.pg.waitForTimeout(700); return 1; });
  await one('quick', 'oppo', {}, async p => { await p.pg.evaluate("document.querySelector('#quickCard').scrollIntoView({block:'center'})"); await p.pg.waitForTimeout(400); return 1; });
  // touch check: open Motors with a finger, drag a block into the program, change nothing else
  { const p = await page(br, 413, 924); await editor(p, { prog: 'conv' }); const { pg } = p; const cdp = await pg.context().newCDPSession(pg);
    const T = (t, x, y) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y }] });
    const c = await pg.evaluate(() => { const q = document.querySelectorAll('.blocklyToolboxCategory')[1].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; });
    await T('touchStart', c[0], c[1]); await T('touchEnd'); await pg.waitForTimeout(500);
    const b = await pg.evaluate(() => { const f = Blockly.getMainWorkspace().getFlyout().getWorkspace().getTopBlocks(true)[0]; const q = f.getSvgRoot().getBoundingClientRect(); return [q.left + 12, q.top + q.height / 2, Blockly.getMainWorkspace().getAllBlocks().length]; });
    await T('touchStart', b[0], b[1]); for (let i = 1; i <= 14; i++) { await T('touchMove', b[0] + i * 6, b[1] - i * 22); await pg.waitForTimeout(16); } await shot(pg, 'touch-drag'); await T('touchEnd'); await pg.waitForTimeout(400);
    RES.touch = { cat: c, before: b[2], after: await pg.evaluate(() => Blockly.getMainWorkspace().getAllBlocks().length) }; await shot(pg, 'touch-after'); await p.ctx.close(); }
  await br.close(); fs.writeFileSync(path.join(__dirname, 'res.json'), JSON.stringify({ RES, ERR })); console.log(JSON.stringify({ RES, ERR }, null, 0).slice(0, 12000));
})();

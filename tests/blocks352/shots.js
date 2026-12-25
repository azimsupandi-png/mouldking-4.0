const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../uiux340/cfg.json'), 'utf8')); const { B } = require('../uiux340/seed342');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const RES = {}, ERR = [];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const E0 = { b: [], l: [], z: null, mk: [] }, q0 = { loop: false, reps: 1, speed: 1, delay: 0, tk: E0 };
const seed = o => "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [{ id: 'm1', name: 'My board', cfg: { layout: 'board', hubs: [0, 1, 2], hubT: o.lego ? [25, 4, 6] : [6, 4, 6], board: o.lego ? B.filter(q => q.c < 4 && !(q.d > 2)) : B, dgv: 2, ch: ['Left wheel', 'Right wheel', 'Arm', 'Scoop', 'Winch', 'Lights'].map((name, i) => ({ name, kind: i === 5 ? 'light' : 'motor' })), seq: [{ id: 'sq1', name: o.name || 'My program', pg: { v: 1, s: [{ x: 10, y: 10, h: 1, s: [o.board ? { t: 'tap', tx: 'Load the bricks' } : { t: 'wait', d: 1 }] }] }, ...q0 }] } }], prefs: { seen: true } })) + ");";
// little program language: [type, fields, {input: list or cond}]
const link = l => l.reduceRight((n, b) => { const j = mk(b); if (n) j.next = { block: n }; return j; }, null);
const mk = b => { const j = { type: 'p_' + b[0], fields: b[1] || {} }; if (b[2]) { j.inputs = {}; for (const k in b[2]) j.inputs[k] = { block: k === 'B' || k === 'C' ? mk(b[2][k]) : link(b[2][k]) }; } return j; };
const prog = (...st) => ({ blocks: { languageVersion: 0, blocks: st.map((l, i) => Object.assign(link(l), { x: 10, y: l.y || 10 })) } });
const at = (y, l) => Object.assign(l, { y });
const run = (C, P, D) => ['run', { C: String(C), P, D }], keep = (C, P) => ['set', { C: String(C), P }], wait = D => ['wait', { D }], stop = ['stop', { C: '-1' }], S = ['start'];
const all = (...s) => ['all', {}, { S: s }], dist = (V = 10) => ['dist', { C: '3', V }], tilt = V => ['tilt', { V: String(V) }], drive = (M, P, D) => ['drive', { J: 'a', M: String(M), P, D }], light = (M, D) => ['light', { C: '5', M: String(M), D }];
async function page(br, W, H, o) {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss()); pg.on('pageerror', e => ERR.push(o.n + ' ' + e));
  const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
  await pg.addInitScript(cfg.STUB + seed(o)); await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim,.tp-tip').forEach(e=>e.remove());window.MK6Bridge.send=function(){};window.__hi=[{lego:1,bat:80,rssi:-50,dev:[39,39,46,37],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:null,tip:0,sen:[null,null,null,[-1,200]],sa:[-1,-1,-1,-1]},null,null];" + (o.lego ? "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)}" : ''));
  await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(500);
  await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(1100);
  await pg.evaluate(() => [...document.querySelectorAll('body *')].forEach(e => { if (!e.children.length && /^Tap \+ to make/.test(e.textContent.trim())) (e.closest('[class*=tip],[class*=coach]') || e).style.display = 'none'; })); return { ctx, pg, W, H };
}
// "now" pictures use the untouched app: the program goes in as saved steps, never through the patched copy
const step = b => { const f = b[1] || {}, i = b[2] || {}, n = k => +f[k], c = q => q[0] === 'tilt' ? { k: 'tilt', v: +q[1].V } : { k: q[0], c: +q[1].C, v: +q[1].V };
  return b[0] === 'run' ? { t: 'run', c: n('C'), p: f.P, d: f.D, e: 0 } : b[0] === 'set' ? { t: 'set', c: n('C'), p: f.P } : b[0] === 'stop' ? { t: 'stop', c: n('C') } : b[0] === 'wait' ? { t: 'wait', d: f.D } : b[0] === 'light' ? { t: 'light', c: n('C'), p: 100, d: f.D, e: 0, m: n('M') } : b[0] === 'rep' ? { t: 'rep', n: f.N, s: i.S.map(step) } : b[0] === 'if' || b[0] === 'ife' ? { t: 'if', q: c(i.B), s: i.S.map(step), ...(i.E ? { x: i.E.map(step) } : {}) } : { t: b[0], s: i.S.map(step) }; };
const CND = q => !q ? null : q[0] === 'stk' ? { k: 'stk', c: +q[1].C } : q[0] === 'tilt' ? { k: 'tilt', v: +q[1].V } : q[0] === 'cnt' ? { k: 'cnt', v: q[1].V } : q[0] === 'dist2' ? { k: 'dist', c: +q[1].C, v: q[1].V, o: +q[1].O } : { k: q[0], c: +q[1].C, v: +q[1].V };
const STEP = b => { const f = b[1] || {}, i = b[2] || {}, n = k => +f[k], t = b[0], L = l => (l || []).map(STEP);
  return t === 'untl' ? { t: 'until', q: CND(i.B), u: f.D } : t === 'end' ? { t } : t === 'wrnd' ? { t: 'rnd', d: f.D, u: f.E } : t === 'fol' ? { t, c: n('C'), a: n('A'), p: f.P } : t === 'tap' ? { t, tx: f.T } : t === 'drive' ? { t, j: [[0, 100, -100, -100, 100, 0], [1, 100, -100, 100, -100, 0]], m: n('M'), p: f.P, d: f.D } : t === 'until' ? { t, q: CND(i.B) } : t === 'prog' ? { t, id: f.Q ? 'p' + f.Q : '' } : t === 'ru' ? { t, q: CND(i.B), s: L(i.S) } : t === 'if2' ? { t, o: n('O'), q: CND(i.B), r: CND(i.C), s: L(i.S) } : t === 'cset' ? { t, v: f.V } : t === 'cadd' ? { t, v: n('O') ? -1 : 1 } : t === 'if' || t === 'ife' ? { t: 'if', q: CND(i.B), s: L(i.S), ...(i.E ? { x: L(i.E) } : {}) } : i.S ? { t, n: f.N, s: L(i.S) } : step(b); };
const pgOf = st => ({ v: 1, s: st.map(l => l[0][0] === 'when' ? { x: 10, y: l.y || 10, h: 2, q: CND((l[0][2] || {}).B), s: l.slice(1).map(STEP) } : { x: 10, y: l.y || 10, h: 1, s: l.slice(1).map(STEP) }) });
// the drive block holds its joystick as text
const J = JSON.stringify([[0, 100, -100, -100, 100, 0], [1, 100, -100, 100, -100, 0]]), fix = o => JSON.parse(JSON.stringify(o, (k, v) => k === 'J' ? J : v));
async function editor(p, o) { const { pg } = p; const F = s => pgOf([[S, ...s]]), dig = [wait(1)];
  await pg.evaluate(([j, oth]) => { const C = __t.C; C.board = C.board.concat([{ k: 'j', c: 0, d: 1, m: 'tank', vh: 'tank', w: 1 }]); C.seq[0].pg = j; oth.forEach(q => C.seq.push(Object.assign({}, C.seq[0], q))); }, [pgOf(o.st), o.alone ? [] : [{ id: 'p0', name: 'Dig and dump', pg: F(dig) }, { id: 'p1', name: 'Load the truck', pg: F([wait(1)]) }, { id: 'p2', name: 'Park', pg: F([wait(1)]) }]]);
  await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.waitForFunction("__t.pge().ws", null, { timeout: 8000 }); await pg.waitForTimeout(600);
  if (!o.toast) await pg.addStyleTag({ content: '#toast{display:none!important}' });
  const r = await pg.evaluate(() => { const w = document.querySelector('.pge-ws').getBoundingClientRect(); return __t.pge().ws.getAllBlocks(true).map(b => { const q = b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(); return [b.type, Math.round(q.left - w.left), Math.round(w.right - q.right), Math.round(q.height)]; }).filter(x => /drive|until|tap|prog|when|ramp|turn/.test(x[0]) || x[2] < 0); });
  await pg.evaluate('onTilt(0,9.8,0)');
  if (o.act) await o.act(pg, p); await pg.waitForTimeout(350); return r; }
const cat = i => async pg => { const c = await pg.evaluate(i => { const q = document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, i); await pg.touchscreen.tap(...c); await pg.waitForTimeout(500); };
const field = (t, f) => pg => pg.evaluate(([t, f]) => __t.pge().ws.getAllBlocks(true).find(b => b.type === t).getField(f).showEditor(), [t, f]);
const lit = (t, foot, k = 0) => pg => pg.evaluate(([t, foot, k]) => { __t.pge().ws.getAllBlocks(true).filter(b => b.type === t)[k].getSvgRoot().classList.add('now'); const el = document.querySelector('.pge'); el.classList.add('on'); const r = el.querySelector('.pge-run'); r.classList.add('stop'); r.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>Stop'; document.querySelector('.pge-foot').innerHTML = '<svg class="ic" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/></svg><span>' + foot + '</span>'; document.querySelector('.pge-ti').innerHTML = foot; }, [t, foot, k]);
const menu = sk => async (pg, p) => {
  const c = await pg.evaluate(() => { const b = __t.pge().ws.getAllBlocks(true).filter(b => b.type === 'p_run').slice(-1)[0], q = b.inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  const cdp = await p.ctx.newCDPSession(pg); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await pg.waitForTimeout(1000); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(300); };
const bar = async pg => pg.evaluate(() => { const d = document.createElement('div'), land = innerWidth > innerHeight; d.id = 'skbar'; d.innerHTML = '<style>#skbar{position:fixed;left:12px;right:12px;bottom:' + (land ? 12 : 96) + 'px;z-index:9800;display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:#171b22;border:2px solid #8a55cf;box-shadow:0 12px 30px rgba(0,0,0,.65);font-family:var(--f-body);color:#e8e8ea}#skbar .i{width:44px;height:44px;border-radius:13px;background:#8a55cf;display:grid;place-items:center;flex:none}#skbar svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#skbar .t{flex:1;min-width:0}#skbar b{display:block;font-size:16px}#skbar small{font-size:13px;color:#b9bec7}#skbar button{height:52px;padding:0 18px;border:0;border-radius:14px;font:800 16px var(--f-body);background:linear-gradient(180deg,#ffd54a,#f2b600);color:#141414}</style><span class="i"><svg viewBox="0 0 24 24"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg></span><span class="t"><b>Load the bricks</b><small>My program is waiting</small></span><button type="button">Continue</button>'; document.body.appendChild(d); });
const P = {}, stk = c => ['stk', { C: String(c) }], until = c => ['until', {}, { B: c }], d2 = (O, V = 10) => ['dist2', { C: '3', O: String(O), V }];
const foot = h => pg => pg.evaluate(h => { document.querySelector('.pge-foot').innerHTML = h; }, h);
const say = t => async pg => { await pg.evaluate(t => { const s = document.createElement('style'); s.textContent = '#toast{display:block!important}'; document.head.appendChild(s); __t.toast ? __t.toast(t) : 0; }, t); };
const play = async (pg, ms = 400) => { const c = await pg.evaluate("(()=>{var r=document.querySelector('.pge-run').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await pg.touchscreen.tap(...c); await pg.waitForTimeout(ms); };
const hold = (t, info, low) => async (pg, p) => { await pg.evaluate(([t, low]) => { const W = __t.pge().ws, i = W.getAllBlocks(true).find(b => b.type === t).inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(), q = document.querySelector('.pge-ws').getBoundingClientRect(); W.scroll(W.scrollX, W.scrollY + q.top + q.height * low - i.top); }, [t, low || .3]); await pg.waitForTimeout(300);
  const c = await pg.evaluate(t => { const r = __t.pge().ws.getAllBlocks(true).find(b => b.type === t).inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, t), cdp = await p.ctx.newCDPSession(pg); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await pg.waitForTimeout(1000); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(300);
  if (info) { const wd = info === 1 ? 'Info' : info; const m = await pg.evaluate(w=>{var r=[...document.querySelectorAll('.pge .blocklyMenuItem')].find(e=>e.innerText.trim()===w).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},wd); await pg.touchscreen.tap(...m); await pg.waitForTimeout(500); } };
// real app, build 352 (the sketches are in sketch.js)
P['1-new'] = { lego: 1, st: [[S, keep(0, 60), ['untl', { D: 5 }, { B: dist() }], stop, light(1, 2)]] };
P['1-use'] = { st: [[S, drive(0, 60, 1), ['untl', { D: 10 }, { B: tilt(3) }], drive(1, 50, 1), stop]] };
P['2-new'] = { lego: 1, st: [[S, ['for', {}, { S: [run(0, 60, 1), ['if', {}, { B: dist(), S: [['end']] }]] }]]] };
P['2-use'] = { st: [[S, ['for', {}, { S: [run(0, 60, 1), run(0, -60, 1)] }]], at(330, [['when', {}, { B: tilt(3) }], ['end']])] };
P['3-new'] = { lego: 1, st: [[S, keep(2, 40), ['until', {}, { B: stk(2) }], stop, wait(1), run(2, -40, 1)]] };
P['3-use'] = { lego: 1, st: [[S, keep(0, 50), keep(1, 50)], at(260, [['when', {}, { B: stk(0) }], stop, drive(1, 50, 1)])] };
P['4-new'] = { st: [[S, ['fol', { C: '2', A: '0', P: 60 }], ['tap', { T: 'Finished?' }], stop]] };
P['4-use'] = { st: [[S, ['fol', { C: '0', A: '1', P: 80 }], ['fol', { C: '2', A: '0', P: 40 }], ['tap', { T: 'Finished?' }], stop]], act: field('p_fol', 'A') };
const T5 = [[S, light(1, 2), run(0, 60, 2), drive(0, 60, 2), run(2, 40, 1), stop]];
P['5-new'] = { st: T5, act: menu() };
P['5-use'] = { st: T5, act: hold('p_drive', 'Turn off this block') };
P['5-in'] = { lego: 1, st: [[S, light(1, 2), ['rep', { N: 3 }, { S: [run(0, 60, 1), ['if', {}, { B: dist(), S: [stop] }]] }], run(2, 40, 1), stop]], act: hold('p_rep', 'Turn off this block') };
P['5-on'] = { ...P['5-in'], act: async (pg, p) => { await hold('p_rep', 'Turn off this block')(pg, p); await hold('p_run')(pg, p); } };
P['6-new'] = { st: [[S, ['for', {}, { S: [drive(0, 60, 1), ['wrnd', { D: 1, E: 4 }], drive(2, 50, 0.5), ['wrnd', { D: 0.5, E: 2 }]] }]]] };
P['6-use'] = { st: [[S, ['for', {}, { S: [['wrnd', { D: 1, E: 5 }], light(1, 1), ['wrnd', { D: 1, E: 5 }], run(2, 30, 0.5)] }]]], act: pg => play(pg, 500) };
P['7-untl'] = { ...P['1-new'], act: hold('p_untl', 1) }; P['7-end'] = { ...P['2-new'], act: hold('p_end', 1) }; P['7-stk'] = { ...P['3-new'], act: hold('p_stk', 1) }; P['7-fol'] = { ...P['4-new'], act: hold('p_fol', 1) }; P['7-wrnd'] = { ...P['6-new'], act: hold('p_wrnd', 1) };
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  const Z = { oppo: [413, 924], redmi: [393, 873], narrow: [310, 690], oppoL: [924, 413], redmiL: [873, 393] }, jobs = [];
  for (const n in P) for (const z in Z) { if (ONLY && !ONLY.includes(n[0])) continue; if (/now/.test(n) && z !== 'oppo') continue;
    jobs.push(async () => { const o = { ...P[n], n: n + '-' + z }; let p; try { p = await page(br, ...Z[z], o); if (o.board) { await p.pg.evaluate("document.querySelector('#quick .qa-t').click()"); await p.pg.waitForTimeout(400); } else RES[o.n] = await editor(p, o); } catch (e) { ERR.push(o.n + ' ' + String(e).slice(0, 300)); } if (p) { await p.pg.waitForTimeout(200); await p.pg.screenshot({ path: path.join(OUT, o.n + '.jpg'), type: 'jpeg', quality: 80 }); await p.ctx.close(); } }); }
  let ix = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (ix < jobs.length) await jobs[ix++](); }));
  await br.close(); fs.writeFileSync(path.join(__dirname, 'res.json'), JSON.stringify({ RES, ERR })); console.log(JSON.stringify({ ERR }));
})();

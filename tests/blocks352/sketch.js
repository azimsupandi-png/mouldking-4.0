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
  const HTML = 'file://' + path.resolve(__dirname, o.now ? '../../app/src/main/assets/index.html' : 'app/index.html') + '?mk6test';
  await pg.addInitScript(cfg.STUB + seed(o)); await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim,.tp-tip').forEach(e=>e.remove());window.MK6Bridge.send=function(){};window.__hi=[{lego:1,bat:80,rssi:-50,dev:[39,39,0,37],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:null,tip:0,sen:[null,null,null,[-1,200]],sa:[-1,-1,-1,-1]},null,null];" + (o.lego ? "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)}" : ''));
  await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(500);
  await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(1100);
  await pg.evaluate('window.onTilt&&window.onTilt(0,0,0)');
  await pg.evaluate(() => [...document.querySelectorAll('body *')].forEach(e => { if (!e.children.length && /^Tap \+ to make/.test(e.textContent.trim())) (e.closest('[class*=tip],[class*=coach]') || e).style.display = 'none'; })); return { ctx, pg, W, H };
}
// "now" pictures use the untouched app: the program goes in as saved steps, never through the patched copy
const step = b => { const f = b[1] || {}, i = b[2] || {}, n = k => +f[k], c = q => q[0] === 'tilt' ? { k: 'tilt', v: +q[1].V } : { k: q[0], c: +q[1].C, v: +q[1].V };
  return b[0] === 'run' ? { t: 'run', c: n('C'), p: f.P, d: f.D, e: 0 } : b[0] === 'set' ? { t: 'set', c: n('C'), p: f.P } : b[0] === 'stop' ? { t: 'stop', c: n('C') } : b[0] === 'wait' ? { t: 'wait', d: f.D } : b[0] === 'light' ? { t: 'light', c: n('C'), p: 100, d: f.D, e: 0, m: n('M') } : b[0] === 'rep' ? { t: 'rep', n: f.N, s: i.S.map(step) } : b[0] === 'if' || b[0] === 'ife' ? { t: 'if', q: c(i.B), s: i.S.map(step), ...(i.E ? { x: i.E.map(step) } : {}) } : { t: b[0], s: i.S.map(step) }; };
const STEP = b => { const f = b[1] || {}, i = b[2] || {}, n = k => +f[k], c = q => q ? step(['if', {}, { B: q, S: [] }]).q : null;
  return b[0] === 'drive' ? { t: 'drive', j: [[0, 100, -100, -100, 100, 0], [1, 100, -100, 100, -100, 0]], m: n('M'), p: f.P, d: f.D } : b[0] === 'until' ? { t: 'until', q: c(i.B) } : b[0] === 'tap' ? { t: 'tap', tx: f.T } : b[0] === 'ramp' ? { t: 'ramp', c: 0, p: f.P, z: f.Q, d: f.D } : b[0] === 'prog' ? { t: 'prog', id: f.Q ? 'p' + f.Q : '' } : b[0] === 'turn' ? { t: 'turn', c: 0, v: f.V, p: f.P } : i.S ? { ...step([b[0], f, { ...i, S: [], ...(i.E ? { E: [] } : {}) }]), s: i.S.map(STEP), ...(i.E ? { x: i.E.map(STEP) } : {}) } : step(b); };
const pgOf = st => ({ v: 1, s: st.map(l => l[0][0] === 'when' ? { x: 10, y: l.y || 10, h: 2, q: STEP(['until', {}, l[0][2]]).q, s: l.slice(1).map(STEP) } : { x: 10, y: l.y || 10, h: 1, s: l.slice(1).map(STEP) }) });
// the drive block holds its joystick as text
const J = JSON.stringify([[0, 100, -100, -100, 100, 0], [1, 100, -100, 100, -100, 0]]), fix = o => JSON.parse(JSON.stringify(o, (k, v) => k === 'J' ? J : v));
async function editor(p, o) { const { pg } = p; const F = s => pgOf([[S, ...s]]), dig = [wait(1)]; if (!o.now) await pg.evaluate(j => { window.__sk = j; }, fix(prog(...o.st)));
  await pg.evaluate(([j, oth]) => { const C = __t.C; C.board = C.board.concat([{ k: 'j', c: 0, d: 1, m: 'tank', vh: 'tank', w: 1 }]); C.seq[0].pg = j; oth.forEach(q => C.seq.push(Object.assign({}, C.seq[0], q))); }, [o.now ? pgOf(o.st) : pgOf([[S, wait(1)]]), o.alone ? [] : [{ id: 'p0', name: 'Dig and dump', pg: F(dig) }, { id: 'p1', name: 'Load the truck', pg: F([wait(1)]) }, { id: 'p2', name: 'Park', pg: F([wait(1)]) }]]);
  await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.waitForFunction("__t.pge().ws", null, { timeout: 8000 }); await pg.waitForTimeout(600);
  await pg.addStyleTag({ content: '#toast{display:none!important}' });
  const r = await pg.evaluate(() => { const w = document.querySelector('.pge-ws').getBoundingClientRect(); return __t.pge().ws.getAllBlocks(true).map(b => { const q = b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(); return [b.type, Math.round(q.left - w.left), Math.round(w.right - q.right), Math.round(q.height)]; }).filter(x => /drive|until|tap|prog|when|ramp|turn/.test(x[0]) || x[2] < 0); });
  if (o.foot) await pg.evaluate(f => { document.querySelector('.pge-foot span').innerHTML = f; document.querySelector('.pge-ti').innerHTML = f; }, o.foot);
  if (o.act) await o.act(pg, p); await pg.waitForTimeout(350); return r; }
const cat = i => async pg => { const c = await pg.evaluate(i => { const q = document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, i); await pg.touchscreen.tap(...c); await pg.waitForTimeout(500); };
const field = (t, f) => pg => pg.evaluate(([t, f]) => __t.pge().ws.getAllBlocks(true).find(b => b.type === t).getField(f).showEditor(), [t, f]);
const lit = (t, foot, k = 0) => pg => pg.evaluate(([t, foot, k]) => { __t.pge().ws.getAllBlocks(true).filter(b => b.type === t)[k].getSvgRoot().classList.add('now'); const el = document.querySelector('.pge'); el.classList.add('on'); const r = el.querySelector('.pge-run'); r.classList.add('stop'); r.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>Stop'; document.querySelector('.pge-foot').innerHTML = '<svg class="ic" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/></svg><span>' + foot + '</span>'; document.querySelector('.pge-ti').innerHTML = foot; }, [t, foot, k]);
const menu = () => async (pg, p) => {
  const c = await pg.evaluate(() => { const b = __t.pge().ws.getAllBlocks(true).filter(b => b.type === 'p_run').slice(-1)[0], q = b.inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  const cdp = await p.ctx.newCDPSession(pg); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await pg.waitForTimeout(1000); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(300); };
const bar = async pg => pg.evaluate(() => { const d = document.createElement('div'), land = innerWidth > innerHeight; d.id = 'skbar'; d.innerHTML = '<style>#skbar{position:fixed;left:12px;right:12px;bottom:' + (land ? 12 : 96) + 'px;z-index:9800;display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:#171b22;border:2px solid #8a55cf;box-shadow:0 12px 30px rgba(0,0,0,.65);font-family:var(--f-body);color:#e8e8ea}#skbar .i{width:44px;height:44px;border-radius:13px;background:#8a55cf;display:grid;place-items:center;flex:none}#skbar svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#skbar .t{flex:1;min-width:0}#skbar b{display:block;font-size:16px}#skbar small{font-size:13px;color:#b9bec7}#skbar button{height:52px;padding:0 18px;border:0;border-radius:14px;font:800 16px var(--f-body);background:linear-gradient(180deg,#ffd54a,#f2b600);color:#141414}</style><span class="i"><svg viewBox="0 0 24 24"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg></span><span class="t"><b>Load the bricks</b><small>My program is waiting</small></span><button type="button">Continue</button>'; document.body.appendChild(d); });
const P = {}, until = c => ['until', {}, { B: c }], d2 = (O, V = 10) => ['dist2', { C: '3', O: String(O), V }];
const foot = h => pg => pg.evaluate(h => { document.querySelector('.pge-foot').innerHTML = h; }, h);
const say = t => async pg => { await pg.evaluate(t => { const s = document.createElement('style'); s.textContent = '#toast{display:block!important}'; document.head.appendChild(s); __t.toast ? __t.toast(t) : 0; }, t); };
const DM = 'How long it takes depends on the sensor', inf = 'Runs until you tap Stop';
// 1 until with a time limit
P['1-now'] = { now: 1, lego: 1, st: [[S, keep(0, 60), until(dist()), stop, light(1, 2)]] };
P['1-new'] = { lego: 1, st: [[S, keep(0, 60), ['untl', { D: 5 }, { B: dist() }], stop, light(1, 2)]], foot: DM };
P['1-use'] = { st: [[S, drive(0, 60, 1), ['untl', { D: 10 }, { B: tilt(3) }], drive(1, 50, 1), stop]], foot: DM };
// 2 end the program
P['2-now'] = { now: 1, lego: 1, st: [[S, ['for', {}, { S: [run(0, 60, 1), ['if', {}, { B: dist(), S: [stop] }]] }]]] };
P['2-new'] = { lego: 1, st: [[S, ['for', {}, { S: [run(0, 60, 1), ['if', {}, { B: dist(), S: [['end']] }]] }]]], foot: inf };
P['2-use'] = { st: [[S, ['for', {}, { S: [run(0, 60, 1), run(0, -60, 1)] }]], at(330, [['when', {}, { B: tilt(3) }], ['end']])], foot: inf };
// 3 a motor that is stuck
P['3-now'] = { now: 1, lego: 1, st: [[S, run(2, 40, 3), wait(1), run(2, -40, 3)]] };
P['3-new'] = { lego: 1, st: [[S, keep(2, 40), ['until', {}, { B: ['stk', { C: '2' }] }], stop, wait(1), run(2, -40, 1)]], foot: DM };
P['3-use'] = { lego: 1, st: [[S, keep(0, 50), keep(1, 50)], at(260, [['when', {}, { B: ['stk', { C: '0' }] }], stop, drive(1, 50, 1)])], foot: 'Listens until you tap Stop' };
// 4 a motor that follows the phone
P['4-now'] = { now: 1, st: [[S, ['for', {}, { S: [['ife', {}, { B: tilt(0), S: [run(2, -60, 0.5)], E: [['if', {}, { B: tilt(1), S: [run(2, 60, 0.5)] }]] }]] }]]] };
P['4-new'] = { st: [[S, ['fol', { C: '2', A: '0', P: 60 }], ['tap', { T: 'Finished?' }], stop]], foot: 'Waits for your tap' };
P['4-use'] = { st: [[S, ['fol', { C: '0', A: '1', P: 80 }], ['fol', { C: '2', A: '0', P: 40 }], ['tap', { T: 'Finished?' }], stop]], act: field('p_fol', 'A'), foot: 'Waits for your tap' };
// 5 switch a block off without deleting it
const T5 = [[S, light(1, 2), run(0, 60, 2), drive(0, 60, 2), run(2, 40, 1), stop]];
const off = pg => pg.evaluate(() => { const b = __t.pge().ws.getAllBlocks(true).filter(b => b.type === 'p_drive')[0]; const s = document.createElement('style'); s.textContent = '.pge .bk.skoff>.blocklyPath:not(.blocklyPathSelected){fill:#2a303a!important;stroke:#5a6473!important;stroke-dasharray:6 5;filter:none!important}.pge .bk.skoff>:not(.blocklyPath):not(.bk){opacity:.45}'; document.head.appendChild(s); b.getSvgRoot().classList.add('skoff'); });
const more = async (pg, p) => { await menu()(pg, p); await pg.evaluate(() => { const m = document.querySelector('.blocklyContextMenu'), r = [...m.querySelectorAll('.blocklyMenuItem')], c = r[2].cloneNode(true); (c.querySelector('.blocklyMenuItemContent') || c).textContent = 'Turn off this block'; r[2].after(c); const d = m.closest('.blocklyWidgetDiv'); d.style.height = m.scrollHeight + 2 + 'px'; const h = m.scrollHeight + 10; if (d.getBoundingClientRect().top + h > innerHeight) d.style.top = innerHeight - h + 'px'; }); };
P['5-now'] = { now: 1, st: T5, act: menu() };
P['5-new'] = { st: T5, act: more, foot: 'Takes 7 s' };
P['5-use'] = { st: T5, act: off, foot: 'Takes 5 s \u00b7 1 block off' };
// 6 a wait that differs each time
P['6-now'] = { now: 1, st: [[S, ['for', {}, { S: [drive(0, 60, 1), wait(2), drive(2, 50, 0.5), wait(2)] }]]] };
P['6-new'] = { st: [[S, ['for', {}, { S: [drive(0, 60, 1), ['wrnd', { D: 1, E: 4 }], drive(2, 50, 0.5), ['wrnd', { D: 0.5, E: 2 }]] }]]], foot: inf };
P['6-use'] = { st: [[S, ['for', {}, { S: [['wrnd', { D: 1, E: 5 }], light(1, 1), ['wrnd', { D: 1, E: 5 }], run(2, 30, 0.5)] }]]], act: lit('p_wrnd', '<b>Running</b> \u00b7 Waiting 3.2 s') };
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  const Z = { oppo: [413, 924], redmi: [393, 873], narrow: [310, 690], oppoL: [924, 413], redmiL: [873, 393] }, jobs = [];
  for (const n in P) for (const z in Z) { if (ONLY && !ONLY.includes(n[0])) continue; if (/now/.test(n) && z !== 'oppo') continue;
    jobs.push(async () => { const o = { ...P[n], n: n + '-' + z }; let p; try { p = await page(br, ...Z[z], o); if (o.board) { await p.pg.evaluate("document.querySelector('#quick .qa-t').click()"); await p.pg.waitForTimeout(400); } else RES[o.n] = await editor(p, o); } catch (e) { ERR.push(o.n + ' ' + String(e).slice(0, 300)); } if (p) { await p.pg.waitForTimeout(200); await p.pg.screenshot({ path: path.join(OUT, o.n + '.jpg'), type: 'jpeg', quality: 80 }); await p.ctx.close(); } }); }
  let ix = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (ix < jobs.length) await jobs[ix++](); }));
  await br.close(); fs.writeFileSync(path.join(__dirname, 'res.json'), JSON.stringify({ RES, ERR })); console.log(JSON.stringify({ ERR }));
})();

// Build 380 as it is, at every screen size, to lay beside the approved sketches mk6-lakaran-setara-mocpilot 1 and 2. Nothing is drawn here: the app itself is photographed.
const fs0 = require('fs'), path0 = require('path'), F = path0.join(__dirname, '../tests/ideas357/sketch.js'), src = fs0.readFileSync(F, 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const mine = String.raw`
const NOH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' });
const L = ['realL'], U = ['real'], B = ['real', 'realL'], ALL = ['real', 'realL', 'narrow', 'redmi', 'redmiL', 'oppo', 'oppoL'];
const pick = (id, o) => seqf(ev(() => { onHubState('off'); }), wt(300), ev(() => document.getElementById(innerWidth > innerHeight ? 'dbEdit' : 'bdEdit').click()), wt(700), ev(() => document.getElementById(innerWidth > innerHeight ? 'dbAdd' : 'bdPk').click()), wt(300),
  async ({ p }) => { await p.evaluate(([id, o]) => { document.querySelector('#p3 .p3-li[data-i=bdT' + id + ']').click(); if (o.look !== undefined) document.querySelectorAll('#p3 .p3-k')[o.look].click(); if (o.top) document.querySelector('.p3-bd').scrollTop = o.top; if (o.q) { const i = document.querySelector('.p3-se input'); i.value = o.q; i.dispatchEvent(new Event('input')); } }, [id, o || {}]); await p.waitForTimeout(600); });
const car = sk => [{ k: 'dd', c: 0, g: [32, 1, 16, 6] }, { k: 'tc', c: 0, sk, g: [16, 0, 8, 11] }, { k: 'hk', c: 0, sk, g: [25, 0, 6, 11] }, { k: 'mg', c: 0, sk, g: [16, 11, 8, 13] }, { k: 'sl', c: 5, sk, g: [24, 12, 8, 5] }, { k: 'e', w: 1, sk, g: [25, 17, 6, 7] }, { k: 'st', c: 1, sk, g: [0, 0, 16, 24] }, { k: 'pd', c: 0, w: 2, sk, g: [32, 7, 16, 17] }];
const train = [{ k: 'tn', c: 0, sk: 2, g: [0, 0, 17, 24] }, { k: 'dd', c: 0, g: [18, 1, 16, 6] }, { k: 'sl', c: 5, sk: 2, g: [18, 8, 15, 8] }, { k: 'dd', c: 0, v: 1, g: [18, 17, 10, 6] }, { k: 'e', w: 1, sk: 2, g: [28, 16, 6, 8] }, { k: 'hk', c: 0, sk: 2, g: [36, 0, 12, 24] }];
const joys = [{ k: 'j', c: 0, d: 1, m: 'axis', w: 1, sk: 2, g: [0, 0, 16, 24] }, { k: 'd', c: 0, d: 1, e: 2, f: 3, m: 'axis', w: 2, sk: 3, g: [16, 0, 24, 14] }, { k: 'ag', c: 4, sk: 1, g: [40, 0, 8, 16] }, { k: 's', c: 2, w: 1, g: [16, 14, 12, 10] }, { k: 'e', w: 1, sk: 1, g: [40, 16, 8, 8] }, { k: 'mg', c: 2, n: 4, sk: 3, cl: 3, g: [30, 14, 8, 10] }];
const fing = (sel, fx, fy, tx, ty) => async ({ p }) => { const q = await p.evaluate(s => { const e = document.querySelector(s); if (innerHeight > innerWidth) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, sel); const c = await p.context().newCDPSession(p), P = (x, y) => [{ x: q[0] + q[2] * x, y: q[1] + q[3] * y }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(fx, fy) }); if (tx !== undefined) for (let i = 1; i <= 5; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(fx + (tx - fx) * i / 5, fy + (ty - fy) * i / 5) }); await p.waitForTimeout(500); };
const set = o => async ({ p }) => { await p.evaluate(o => { for (const i of __t.C.board) if (o[i.k]) Object.assign(i, o[i.k]); }, o); await p.waitForTimeout(900); };
const S = (z, brd, ...f) => ({ z, brd, act: seqf(NOH, ...f) });
P['1a'] = { ...S(ALL, null, pick('ST', { look: 1 })), off: 1 }; P['1b'] = { ...S(B, null, pick('J', { look: 2 })), off: 1 };
P['1c'] = { ...S(['real', 'narrow'], null, pick('TC', { top: 420 })), off: 1 }; P['1d'] = { ...S(B, null, pick('S')), off: 1 }; P['1e'] = { ...S([ 'realL', 'narrow'], null, pick('TC')), off: 1 }; P['1f'] = { ...S(B, null, pick('L')), off: 1 }; P['1g'] = { ...S(B, null, pick('MG', { q: 'gear' })), off: 1 };
const GO = [set({ mg: { _g: '3' }, sl: { _s: 1 } }), fing('.c3ped.gas', .5, .5)];
P['2a'] = S(ALL, car(1), ...GO); P['2b'] = S(B, car(2), ...GO); P['2c'] = S(B, car(3), ...GO); P['2d'] = S(B, train, fing('.bdw[data-k=tn] .c3', .52, .25), set({ sl: { _s: -1 } }));
P['2e'] = { ...S(B, car(1), ev(() => { onHubState('off'); document.getElementById(innerWidth > innerHeight ? 'dbEdit' : 'bdEdit').click(); }), wt(900)), off: 1 };
P['2f'] = S(['real', 'realL', 'narrow'], joys, set({ mg: { _g: '4' } }), fing('.bdw[data-k=j] .c3', .5, .5, .9, .1));
P['2g'] = S(B, joys, ev(() => document.querySelector('.bdw[data-k=e] .dw-es').click()), wt(1200));
`;
let code = src.slice(0, a) + mine + src.slice(b);
const R = (x, y) => { if (!code.includes(x)) throw Error('gone: ' + x); code = code.replace(x, y); };
R("if (ONLY && !ONLY.includes(n[0])) continue;", "if (P[n].z && !P[n].z.includes(z)) continue; if (ONLY && !ONLY.includes(n)) continue;"); R("OUT = path.join(__dirname, 'out')", "OUT = '/tmp/out'"); R('board, dgv: 2, ch:', 'board: o.brd || board, dgv: 2, ch:');
R("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'#p3 *,.c3w,.c3dd *'"); R("r.width && (r.left < 0 || r.right > W + 1 || e.scrollWidth > e.clientWidth + 2)", "r.width && !e.closest('svg') && !e.closest('.c3a') && (r.left < -1 || r.right > W + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.matches('.p3-op,select')))");
R('oppoL: [924, 413]', 'oppoL: [924, 413], real: [360, 805], realL: [805, 360]');
const m = new module.constructor(F, module); m.filename = F; m.paths = module.constructor._nodeModulePaths(__dirname); m._compile(code, F);

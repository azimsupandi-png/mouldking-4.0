// Build 362 next to its sketch: the same sizes and model as sketch.js, but nothing is drawn on top: the route is drawn with a real touch.
const fs0 = require('fs'), path0 = require('path'); const src = fs0.readFileSync(path0.join(__dirname, '../ideas357/sketch.js'), 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const mine = String.raw`
const T = async (x, t, c) => { x.cdp = x.cdp || await x.p.context().newCDPSession(x.p); await x.cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: c ? [{ x: c[0], y: c[1] }] : [] }); };
const tap = q => async x => { const c = await x.p.evaluate(q => { const e = document.querySelector(q); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); if (!c) { ERR.push('no ' + q); return; } await T(x, 'touchStart', c); await x.p.waitForTimeout(60); await T(x, 'touchEnd'); await x.p.waitForTimeout(450); };
const MEAS = ev(() => { const C = __t.C, j = __t.pgDrives()[0]; C.cmr = { j, p: 60, cm: 30, dg: 60, s: JSON.stringify([C.limit, C.ramp, 0, j.map(e => { const c = C.ch[e[0]]; return [60, 60, c.rmp, c.inv ? 1 : 0, c.trim || 0]; })]) }; __t.save(); });
const OPEN = async x => { if (x.land) { await x.p.evaluate(() => __t.rt362.open()); await x.p.waitForTimeout(500); } else await seqf(go('d-seq'), tap('#seqNew'), tap('.pk-it[data-v=r]'), wt(300))(x); };
// the same finger line as in the sketch, in the units of the floor
const STROKE = curve => async x => { const L = await x.p.evaluate(L => { const s = document.querySelector('.rt-c'), m = s.getScreenCTM(), l = innerWidth > innerHeight, u = l ? 50 : 60, x0 = l ? 110 : 70, y0 = l ? 205 : 290, up = l ? 3.7 : 4, P = [[x0, y0], [x0, y0 - 2 * u], [x0 + 3 * u, y0 - 2 * u], [x0 + 3 * u, y0 - up * u]];
  const r = 9, w = 5, d = L ? 'M' + P[0] + 'C' + [x0, y0 - 160] + ' ' + [x0 + 190, y0 - 190] + ' ' + [x0 + 190, y0 - 60] : 'M' + P[0] + 'Q' + [x0 - w, y0 - u] + ' ' + [x0, P[1][1] + r] + 'Q' + P[1] + ' ' + [x0 + r, P[1][1]] + 'Q' + [x0 + 1.5 * u, P[1][1] + w] + ' ' + [P[2][0] - r, P[2][1]] + 'Q' + P[2] + ' ' + [P[2][0], P[2][1] - r] + 'Q' + [P[2][0] + w, (P[2][1] + P[3][1]) / 2] + ' ' + P[3];
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const n = e.getTotalLength(), o = []; for (let i = 0; i <= 90; i++) { const q = e.getPointAtLength(n * i / 90); o.push([m.e + q.x * m.a, m.f + q.y * m.d]); } return o; }, curve);
  await T(x, 'touchStart', L[0]); for (const q of L.slice(1)) await T(x, 'touchMove', q); await T(x, 'touchEnd'); await x.p.waitForTimeout(300); };
P['1-menu'] = { up: 1, act: seqf(go('d-seq'), tap('#seqNew')) };
P['2-route'] = { act: seqf(MEAS, OPEN, STROKE(0)) };
P['3-blocks'] = { act: seqf(MEAS, OPEN, STROKE(0), tap('.rt-go'), async ({ p }) => { await p.waitForFunction('__t.pge().ws', null, { timeout: 8000 }); await p.waitForTimeout(700); }) };
P['4-curve'] = { act: seqf(OPEN, STROKE(1)) };
P['5-empty'] = { act: OPEN };
`;
let code = src.slice(0, a) + mine + src.slice(b);
const m = new module.constructor(path0.join(__dirname, '../ideas357/sketch.js'), module); m.filename = path0.join(__dirname, 'gen2.js'); m.paths = module.paths; m._compile(code, m.filename);

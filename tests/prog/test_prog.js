// Programs (build 346): the blocks made from a saved sequence must move every channel exactly as the sequence did.
// Compares the app's own sequence player (compileTk + the table walk of stepPlay) with the block runner, on random sequences.
// Run: node tests/prog/test_prog.js [how many]
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../app/src/main/js/01-core-models.js'), 'utf8');
const a = src.indexOf('  var TK_MAXB=80'), b = src.indexOf('  function cleanRecs(r){');
const ctx = { console, NMAX: 18, MAX_REC_MS: 90000, MAX_PTS: 1e9, C: { ch: [] }, TILT: { g: [0, 0], has: false }, isActive: () => true, lgSen: () => ctx.SEN, micGrav: () => ctx.G, SEN: null, G: [0, 0],
  tkLight: c => ctx.C.ch[c].kind === 'light', num: (v, lo, hi, d) => { v = +v; return v >= lo && v <= hi ? v : d; }, pickOf: (v, l, d) => { v = +v; return l.indexOf(v) >= 0 ? v : d; }, uid: () => 'x', fmtTime: ms => ms + '' };
for (let i = 0; i < 18; i++) ctx.C.ch.push({ kind: i % 6 === 5 ? 'light' : 'motor' });
vm.createContext(ctx); vm.runInContext(src.slice(a, b) + ';this.F={cleanTk:cleanTk,tkEnd:tkEnd,tkVal:tkVal,tkRunLen:tkRunLen,tkFromRun:tkFromRun,compileTk:compileTk,cleanPg:cleanPg,pgConv:pgConv,pgNew:pgNew,pgStep:pgStep,pgVal:pgVal,pgLen:pgLen,pgCount:pgCount,pgNow:pgNow,pgOf:pgOf}', ctx);
const F = ctx.F, N = +process.argv[2] || 2000; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), r1 = v => Math.round(v * 10) / 10;
let bad = 0, cut = 0, ease = 0, uneven = 0, loops = 0, slip = 0, checks = 0; const fail = (m, q) => { if (bad++ < 5) console.log('FAIL', m, JSON.stringify(q)); };
for (let n = 0; n < N; n++) {
  const bl = []; for (let k = ri(1, 14); k--;) bl.push({ c: [0, 1, 2, 5, 11][ri(0, 4)], t: r1(rnd() * 12), d: r1(.1 + rnd() * (rnd() < .3 ? .6 : 4)), p: ri(-100, 100), e: ri(0, 3) % 3, m: ri(0, 2) });
  const tk = F.cleanTk({ b: bl, z: null }), end = F.tkEnd(tk); if (rnd() < .6) { const z0 = r1(rnd() * end), z1 = r1(z0 + .2 + rnd() * end); tk.z = { a: z0, b: rnd() < .7 ? Math.min(z1, end) : z1, n: [2, 3, 5, 10][ri(0, 3)] }; if (tk.z.b - tk.z.a < .2) tk.z = null; }
  const q = { id: 'a', name: 'a', tk, loop: rnd() < .15, reps: [1, 1, 2, 3][ri(0, 3)], speed: [.5, .75, 1, 1.5, 2][ri(0, 4)] };
  const z = tk.z; if (z && tk.b.some(x => (x.t < z.a && x.t + x.d > z.a) || (x.t < z.b && x.t + x.d > z.b))) cut++; if (tk.b.some(x => x.e)) ease++;
  const pg = F.cleanPg(F.pgConv(q)); if (JSON.stringify(pg) !== JSON.stringify(F.pgConv(q))) fail('saved and read back differs', q); if (JSON.stringify(pg).includes('grp')) uneven++;
  const one = F.tkRunLen(tk), len = F.pgLen(pg); if (q.loop ? !len.inf : Math.abs(len.s - one * q.reps) > .02) fail('length ' + len.s + ' / ' + one * q.reps, q); if (len.v) fail('varies', q);
  // the old player: a table (compileTk) walked by time, started again for each repeat or loop
  const rec = F.compileTk(q), dur = rec.dur, runs = q.loop ? 3 : q.reps, R = F.pgNew(pg, q.speed); if (q.loop) loops++;
  if (one / q.speed > 89) continue; let idx = 0, rep = 0, stop = false;
  for (let ms = 7; ms < dur * runs + 60 && !stop; ms += ri(35, 90)) { // the app's timer: about every 50 ms, never exactly even
    const rp = Math.floor(ms / dur), el = ms % dur; if (rp !== rep) { rep = rp; idx = 0; } const T = ms / 1000 * q.speed; F.pgStep(R, T, ms);
    if (rp >= runs) { if (!q.loop && !(R.done && T >= R.end - 1e-9) && ms - dur * runs > 3) fail('does not end', q); break; }
    if (R.done && T >= R.end - 1e-9) { if (Math.abs(ms - dur * runs) > 3) fail('ends early at ' + ms, q); break; }
    // close to a row (5 ms) old and new may be one tick apart by rounding: compare away from the edges, with the old formula at the same moment
    while (idx + 1 < rec.pts.length && rec.pts[idx + 1][0] <= el) idx++; const row = rec.pts[idx], nx = rec.pts[idx + 1]; if (el - row[0] < 3 || (nx && nx[0] - el < 3)) continue;
    const u = el / 1000 * q.speed, t = F.tkFromRun(tk, u); for (let c = 0; c < 18; c++) { const v = F.pgVal(R, c, T), lt = ctx.tkLight(c), old = x => lt ? Math.max(0, x) || 0 : x, was = old(F.tkVal(tk, c, t)); checks++; /* a light below 0 is simply off */ if (Math.abs(v - was) > 3 && ![-.005, .005].some(e => Math.abs(old(F.tkVal(tk, c, F.tkFromRun(tk, Math.max(0, u + e)))) - v) <= 3)) { // 5 ms either side: the old table rounds each run to a whole ms
      fail('ch ' + c + ' at ' + ms + ' ms: was ' + was + ', now ' + v, q); stop = true; break; }
      // the table itself holds a value for up to 50 ms while it ramps; for steady blocks it must be equal
      if (!tk.b.some(x => x.e || x.m || Math.abs(t - x.t) < .005 || Math.abs(t - x.t - x.d) < .005) && old(row[c + 1]) !== v) { if (was === v) { slip++; stop = true; break; } /* the old table missed a block by a rounding slip (its own formula agrees with the blocks) */ fail('table ch ' + c + ' ' + row[c + 1] + ' / ' + v, q); stop = true; break; } }
  }
}
// programs of their own: sensors, endless loops, empty loops, too many steps at once
const ok = (n, c, d) => { checks++; if (!c) { bad++; console.log('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } };
const run = (s, T, sp) => { const R = F.pgNew({ v: 1, s: [{ h: 1, x: 0, y: 0, s }] }, sp); for (let t = 0; t <= T + 1e-9; t += .05) F.pgStep(R, t, t * 1000); return R; };
let R = run([{ t: 'for', s: [] }], 5); ok('empty endless loop goes on', !R.done && R.th.length === 1); R = run([{ t: 'for', s: [{ t: 'rep', n: 99, s: [{ t: 'rep', n: 99, s: [{ t: 'rep', n: 99, s: [{ t: 'set', c: 0, p: 50 }] }] }] }] }], 1); ok('millions of steps at once do not hang', !R.done);
ctx.SEN = { c: 9, d: 60 }; const wall = [{ t: 'for', s: [{ t: 'if', q: { k: 'dist', c: 3, v: 10 }, s: [{ t: 'stop', c: -1 }, { t: 'wait', d: 1 }], x: [{ t: 'set', c: 0, p: 60 }, { t: 'set', c: 5, p: 40 }] }] }];
R = run(wall, 1); ok('near: motors stay off', F.pgVal(R, 0, 1) === 0); ctx.SEN = { c: 9, d: 180 }; F.pgStep(R, 2.2, 2200); ok('far: motor goes', F.pgVal(R, 0, 2.2) === 60); ctx.SEN = { c: 9, d: 60 }; F.pgStep(R, 2.3, 2300); ok('stop all motors leaves the light on', F.pgVal(R, 0, 2.3) === 0 && F.pgVal(R, 5, 2.3) === 40);
ctx.SEN = null; F.pgStep(R, 3.6, 3600); ok('no sensor reading counts as no', F.pgVal(R, 0, 3.6) === 60); ok('length of a sensor program', F.pgLen({ s: [{ h: 1, s: wall }] }).inf);
ok('two starts run together', (() => { const R = F.pgNew({ v: 1, s: [{ h: 1, s: [{ t: 'run', c: 0, p: 50, d: 1, e: 0 }] }, { h: 1, s: [{ t: 'wait', d: .5 }, { t: 'run', c: 1, p: 30, d: 1, e: 0 }] }, { s: [{ t: 'run', c: 2, p: 99, d: 9, e: 0 }] }] }, 1); F.pgStep(R, .7, 700); return F.pgVal(R, 0, .7) === 50 && F.pgVal(R, 1, .7) === 30 && F.pgVal(R, 2, .7) === 0; })());
ok('now line', (() => { const R = run([{ t: 'rep', n: 3, s: [{ t: 'all', s: [{ t: 'run', c: 0, p: 60, d: 2, e: 0 }, { t: 'run', c: 1, p: 60, d: 2, e: 0 }] }] }], 2.5); const w = F.pgNow(R, 2.5, 2500); return JSON.stringify([w.on, w.rep, w.ids.slice().sort()]) === '[[0,1],[2,3],[3,4]]' ? 1 : (console.log(JSON.stringify(w)), 0); })());
const junk = F.cleanPg({ s: [{ h: 1, s: [{ t: 'run', c: 99, p: 'x', d: -4 }, { t: 'zap' }, null, { t: 'for', s: [{ t: 'if', q: { k: 'nope' }, s: 7 }] }, { t: 'wait', d: 3 }] }, 5, { q: { k: 'tilt', v: 9 } }] }); ok('odd data is made safe', JSON.stringify(junk.s[0].s) === '[{"t":"run","c":0,"p":60,"d":1,"e":0},{"t":"for","s":[{"t":"if","q":null,"s":[]}]}]' && junk.s.length === 2, junk);
let deep = { t: 'wait', d: 1 }; for (let i = 0; i < 60; i++) deep = { t: 'rep', n: 2, s: [deep] }; ok('too deep is cut', JSON.stringify(F.cleanPg({ s: [{ h: 1, s: [deep] }] })).split('rep').length < 20);
console.log(JSON.stringify({ sequences: N, cutByRepeatZone: cut, softOrSlow: ease, unevenOverlap: uneven, loops, oldTableSlips: slip, checks, bad })); process.exit(bad ? 1 : 0);

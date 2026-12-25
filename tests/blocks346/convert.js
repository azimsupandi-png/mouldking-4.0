// Sequence (tracks) -> program steps, for the block sketches only. Also run in Node to prove that motion stays the same.
// steps: {t:'run',c,p,d,e,m} (waits until done) · {t:'wait',d} · {t:'rep',n,s:[]} · {t:'all',s:[run...]} (together, waits for the longest)
//        {t:'par',s:[[...],[...]]} rows that start together, one per motor (used when blocks overlap unevenly)
(function (g) {
  const r1 = v => Math.round(v * 10) / 10;
  function span(bl, a, z) { // blocks lying inside a..z, as steps that take exactly z-a
    const out = []; let t = a, i = 0; bl = bl.slice().sort((p, q) => p.t - q.t || p.c - q.c);
    const wait = d => { if (d > 0.049) out.push({ t: 'wait', d: r1(d) }); };
    const run = q => ({ t: 'run', c: q.c, p: q.p, d: q.d, e: q.e || 0, m: q.m || 0 });
    while (i < bl.length) {
      const cl = [bl[i]]; let e = bl[i].t + bl[i].d; i++;
      while (i < bl.length && bl[i].t < e - 0.049) { cl.push(bl[i]); e = Math.max(e, bl[i].t + bl[i].d); i++; }
      const s = cl[0].t; wait(s - t);
      if (cl.length === 1) out.push(run(cl[0]));
      else if (cl.every(q => Math.abs(q.t - s) < 0.05)) out.push({ t: 'all', s: cl.map(run) });
      else { const by = {}; cl.forEach(q => (by[q.c] = by[q.c] || []).push(q));
        out.push({ t: 'par', s: Object.keys(by).map(c => { const o = []; let u = s; by[c].forEach(q => { if (q.t - u > 0.049) o.push({ t: 'wait', d: r1(q.t - u) }); o.push(run(q)); u = q.t + q.d; }); return o; }) }); }
      t = e;
    }
    wait(z - t); return out;
  }
  function cut(tk) { const b = []; tk.b.forEach(q => { let p = [Object.assign({}, q)]; [tk.z.a, tk.z.b].forEach(x => { const o = []; p.forEach(s => {
    if (s.t < x - 0.049 && s.t + s.d > x + 0.049) { o.push(Object.assign({}, s, { d: r1(x - s.t) }), Object.assign({}, s, { t: x, d: r1(s.t + s.d - x) })); } else o.push(s); }); p = o; }); b.push(...p); });
    return { b, z: tk.z }; }
  function convert(tk) {
    const end = Math.max(0, ...tk.b.map(q => q.t + q.d)), z = tk.z && tk.z.b <= end + 0.05 ? tk.z : null;
    if (!z) return span(tk.b, 0, end);
    const cross = tk.b.some(q => (q.t < z.a - 0.049 && q.t + q.d > z.a + 0.049) || (q.t < z.b - 0.049 && q.t + q.d > z.b + 0.049));
    if (cross) return convert(cut(tk)); // a block is cut by the edge of the repeat zone: split it there
    const inn = (a, b) => tk.b.filter(q => q.t >= a - 0.049 && q.t + q.d <= b + 0.049);
    return span(inn(0, z.a), 0, z.a).concat([{ t: 'rep', n: z.n, s: span(inn(z.a, z.b), z.a, z.b) }], z.b < end ? span(inn(z.b, end), z.b, end) : []);
  }
  // when every run starts and ends, as the phone would play it
  function play(steps, t, out) { steps.forEach(s => {
    if (s.t === 'wait') t += s.d; else if (s.t === 'run') { out.push([r1(t), s.c, s.p, s.d, s.e, s.m]); t += s.d; }
    else if (s.t === 'rep') for (let i = 0; i < s.n; i++) t = play(s.s, t, out);
    else if (s.t === 'all') { let m = t; s.s.forEach(q => { m = Math.max(m, play([q], t, out)); }); t = m; }
    else { let m = t; s.s.forEach(q => { m = Math.max(m, play(q, t, out)); }); t = m; } }); return t; }
  function truth(tk) { const z = tk.z, o = []; tk.b.forEach(q => { const row = u => o.push([r1(u), q.c, q.p, q.d, q.e || 0, q.m || 0]);
    if (!z || q.t < z.a - 0.049) row(q.t); else if (q.t >= z.b - 0.049) row(q.t + (z.n - 1) * (z.b - z.a)); else for (let i = 0; i < z.n; i++) row(q.t + i * (z.b - z.a)); }); return o; }
  g.BK = { convert, play, truth, cut };
  if (typeof module !== 'undefined') module.exports = g.BK;
})(typeof window !== 'undefined' ? window : globalThis);

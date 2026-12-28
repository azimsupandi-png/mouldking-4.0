const NH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' });
const A = (...f) => seqf(NH, ...f), UP = ['oppo', 'redmi', 'narrow'], ALL = [...UP, 'oppoL', 'redmiL'], O = ['oppo'];
const PREF = o => ({ p }) => p.evaluate(o => { Object.assign(__t.store.prefs, o); __t.save(); mk6Go('home'); mk6Go('s-disp'); }, o);
const VAL = ev(() => { __t.C.seq[0].fr = true; __t.C.seq[0].pg = __t.cleanPg({ v: 1, va: ['speed'], li: ['route'], s: [{ x: 10, y: 10, h: 1, s: [{ t: 'var', n: 'speed', w: { a: '40' } }, { t: 'ladd', n: 'route', w: { a: '1.1' } }, { t: 'ladd', n: 'route', w: { a: '2.1' } }, { t: 'wait', d: 30 }] }] }); __t.save(); __t.runSeq('sq1'); });
P['r-drive'] = { z: ALL, act: A() }; P['r-vals'] = { z: ALL, act: A(VAL, wt(700)) }; P['r-mi'] = { mi: 1, z: ALL, act: A() };
P['r-edit'] = { off: 1, z: UP, act: A(ev(() => { onHubState('off'); }), wt(200), ev(() => document.getElementById('bdEdit').click()), wt(700)) };
P['r-nohub'] = { off: 1, z: O, act: A() }; P['r-empty'] = { z: UP, act: A(ev(() => { onHubState('off'); __t.switchProfile('m2'); mk6Go('drive'); }), wt(1200)) };
P['r-tilt'] = { mi: 1, z: O, act: A(ev(() => document.querySelector('#micTbP .mic-ib').click()), wt(500)) };
for (const g of ['home', 'models', 'settings', 's-disp', 'medit', 'backup', 'safety', 'h-cal']) P['r-' + g] = { z: UP, act: A(go(g)) };
for (const g of ['m-ch', 'm-pad', 'h-wire', 's-vib', 's-bat', 'tpl', 'd-seq']) P['r-' + g] = { z: O, act: A(go(g)) };
P['r-prog'] = { z: ['oppo', 'oppoL'], act: A(editor) };
for (const [k, o] of [['light', { ui: 'light' }], ['out', { hc: true }]]) { P['r-' + k + 'drive'] = { z: ['oppo', 'oppoL'], act: A(PREF(o), wt(600), go('drive'), wt(700)) }; for (const g of ['s-disp', 'models', 'medit']) P['r-' + k + g] = { z: O, act: A(PREF(o), wt(600), go(g)) }; }
P['r-kid'] = { z: UP, act: A(ev(() => { __t.store.prefs.kid = { on: true, lim: 40, pin: '2580' }; __t.save(); mk6Go('home'); mk6Go('drive'); }), wt(1500)) };

// build 364: sideways with one, two and three hubs (Mi, LEGO), and the small screen
const NHUB = (t, lego) => ({ p }) => p.evaluate(([t, lego]) => { onHubState('off'); __t.C.hubT = t.concat([6, 6, 6]).slice(0, 3); __t.C.hubs = [0, 1, 2].map(i => i < t.length ? i : -1); window.__hi = t.map((k, i) => k === 24 ? { lego: 1, bat: 80, rssi: -50, dev: [46, 46, 0, 0], spd: [0, 0, 0, 0], pos: [0, 0, null, null], stall: [0, 0, 0, 0], btn: 0, tilt: null, tip: 0, sen: [null, null, null, null], sa: [-1, -1, -1, -1] } : window.__hi[i]); __t.save(); mk6Go('home'); mk6Go('drive'); document.getElementById('hubConn').click(); onHubState('ready'); }, [t, lego]);
for (const [k, t] of [['mi1', [30]], ['mi2', [30, 30]], ['mix3', [24, 30, 31]]]) P['r-' + k] = { mi: 1, z: ['oppoL', 'redmiL', 'narrowL'], act: A(NHUB(t), wt(2200)) };
P['r-mi'].z = [...ALL, 'narrowL'];
P['r-mi0'] = { mi: 1, off: 1, z: ['oppoL', 'redmiL', 'narrowL'], act: A(ev(() => onHubState('off')), wt(1200)) };

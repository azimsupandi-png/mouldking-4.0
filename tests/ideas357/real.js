// Build 357 next to its sketches: the same scenes, sizes and seeds as sketch.js, but nothing is drawn: every picture is what the app itself
// shows after the same steps, done with real touches. Pictures go to out/ under the same names as the sketches.
const fs = require('fs'), path = require('path'); const src = fs.readFileSync(path.join(__dirname, 'sketch.js'), 'utf8');
const b = src.indexOf('(async () => {'), FIX = src.indexOf('// 1 fix a channel on the spot');
const mine = String.raw`
const box = q => p => p.evaluate(q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
const T = async (x, t, c) => { x.cdp = x.cdp || await x.p.context().newCDPSession(x.p); await x.cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: c ? [{ x: c[0], y: c[1] }] : [] }); };
const tap = q => async x => { const c = await box(q)(x.p); if (!c) { ERR.push('no ' + q); return; } await T(x, 'touchStart', c); await x.p.waitForTimeout(70); await T(x, 'touchEnd'); await x.p.waitForTimeout(260); };
const FAIL = ev(() => { onHubState('off'); onHubState('connecting'); onHubState('error:2'); });
P['1-new'] = { act: hold('Winch') }; P['1-use'] = { act: seqf(hold('Wheels'), ev(() => $$('.winfo .b7-r')[1].setAttribute('id', 'r2')), tap('#r2 .b7-b'), ...[1, 2, 3, 4].map(() => tap('#r2 .b7-s button')), wt(400)) };
P['2-new'] = { mi: 1, act: seqf(FAIL, wt(500)) };
P['2-use'] = { mi: 1, act: seqf(FAIL, wt(500), tap('#bdSkipGo'), ev(() => { window.__hi = window.__hi.slice(0, 2); window.MK6Bridge.stats = () => JSON.stringify({ mode: 'parallel', hubs: 2, ok: 20, fail: 0, frames: 22, watchdog: 0, up: 9000, lastFrameAgo: 30, tx: 1, err: 0, errAgo: -1, mods: [0, 1], alive: [1, 1], lat: 60 }); onHubState('ready'); })), ms: 2600 };
const AWAKE = ev(() => { __t.C.seq[0].fr = true; __t.save(); });
const push = async x => { const c = await x.p.evaluate(() => { const r = wid('Wheels').querySelector('svg').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, Math.min(r.width, r.height)]; }); await T(x, 'touchStart', c); await x.p.waitForTimeout(80); for (let i = 1; i <= 6; i++) { await T(x, 'touchMove', [c[0] + c[2] * .2 * i / 6, c[1] - c[2] * .16 * i / 6]); await x.p.waitForTimeout(30); } };
P['3-new'] = { act: seqf(AWAKE, runTile(1100), push, wt(300)) };
P['3-use'] = { up: 1, act: seqf(go('d-seq'), ev(() => document.querySelector('.sq-chip[data-k=fr]').scrollIntoView({ block: 'center' })), wt(200), tap('.sq-chip[data-k=fr]')) };
P['4-new'] = { act: seqf(runTile(2700), tap('.pgt-pa')) }; P['4-use'] = { act: seqf(editor, erun(2900), tap('.pge-pa')) };
P['5-new'] = { act: seqf(editor, erun(2900), ev(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); })), ms: 900 };
P['5-use'] = { up: 1, act: seqf(ev(() => { localStorage.setItem('mk6runs', JSON.stringify({ m1: { sq1: { at: 1, k: 'fault', w: 'you left the app', s: 2.9, sg: 0 }, sq2: { at: 1, k: 'ok', w: '', s: 3, sg: 0 }, sq3: { at: 1, k: 'fault', w: 'Hub 1 lost', s: 1.2, sg: 0 } } })); __t.syncSeq(); }), go('d-seq')) };
const WN = seqf(go('settings'), ev(() => document.getElementById('sNew').click()), wt(400));
P['6-new'] = { up: 1, act: WN }; P['6-use'] = { up: 1, act: seqf(WN, ev(() => { const r = $$('.wn-c'); r[0].children[0].click(); r[1].children[1].click(); r[2].children[0].click(); const n = document.querySelector('.wn-nt'); n.value = 'Record time sits under the camera hole'; n.dispatchEvent(new Event('input')); }), wt(300)) };
const TWO = ev(() => { const q = __t.store.profiles; q[1].cfg.ch[0].name = 'Drive'; q[1].cfg.ch[1].name = 'Boom'; q[1].cfg.ch[2].name = 'Hook'; __t.save(); });
const MENU = seqf(TWO, go('d-seq'), tap('#sqList .sq-it .sq-mo')); P['7-new'] = { up: 1, act: MENU };
P['7-use'] = { up: 1, act: seqf(MENU, tap('.sq-menu [data-a=to]'), wt(300), tap('.b7-pk'), wt(300), tap('.pk-it[data-v="1"]'), wt(400)) };
const EDIT = seqf(ev(() => { onHubState('off'); }), wt(200), ev(() => document.getElementById(innerWidth > innerHeight ? 'dbEdit' : 'bdEdit').click()), wt(700));
P['8-new'] = { off: 1, act: EDIT };
P['8-use'] = { off: 1, act: seqf(ev(() => { const B = __t.C.board, c = x => JSON.parse(JSON.stringify(x)), a = c([B[0], B[2], B[3], B[4], B[5]]), d = c([B[0], B[2], B[3]]); [a, d].forEach(l => { l[0].gp = [0, 0, 24, 14]; }); d[1].gp = [0, 14, 12, 12]; d[2].gp = [12, 14, 12, 12]; const n = new Date(), t = (dd, h, m) => new Date(n.getFullYear(), n.getMonth(), n.getDate() - dd, h, m).getTime(); localStorage.setItem('mk6.boardsnaps', JSON.stringify([{ p: 'm1', t: t(0, 0, 1), b: a }, { p: 'm1', t: t(1, 22, 40), b: d }])); }), EDIT, tap('#unH'), wt(400)) };
`;
let code = src.slice(0, FIX) + mine + src.slice(b);
code = code.replace('.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run', '.b7-b,.b7-s,.b7-tag,.b7-row,.pge-run,.pge-pa,.pge-foot,.pge-ti,.sq-run,.wn-pr,.sq-menu button,.sq-chip');
if (process.env.PRINT) console.log(code); else new Function('require', '__dirname', 'process', code)(require, __dirname, process);

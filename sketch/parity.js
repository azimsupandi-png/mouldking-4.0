// Sketches only: what a rival app has and this one lacks, drawn on the real app in the browser. No app file is changed.
// The page, seed and helpers are the ones of tests/ideas357/sketch.js; the pictures of the controls are in sketch/art.
const fs0 = require('fs'), path0 = require('path'), F = path0.join(__dirname, '../tests/ideas357/sketch.js'), src = fs0.readFileSync(F, 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const ART = {}; for (const f of fs0.readdirSync(path0.join(__dirname, 'art'))) ART[f.replace('.webp', '')] = 'data:image/webp;base64,' + fs0.readFileSync(path0.join(__dirname, 'art', f)).toString('base64');
const QR = fs0.readFileSync(path0.join(__dirname, 'qr.txt'), 'utf8').trim();
const mine = String.raw`
const X0 = require('${path0.join(__dirname, 'parity-page.js')}');
const NOH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' + X0.CSS });
const LOAD = async ({ p }) => { await p.evaluate(([A, Q]) => { window.ART = A; window.QR = Q; }, [__ART, __QR]); await p.evaluate(X0.lib); };
const EDITB = seqf(ev(() => { onHubState('off'); }), wt(300), ev(() => document.getElementById(innerWidth > innerHeight ? 'dbEdit' : 'bdEdit').click()), wt(800));
const cat = n => async ({ p }) => { const r = p.locator('.blocklyToolboxCategory').nth(n); await r.scrollIntoViewIfNeeded(); const q = await r.boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(700); };
const call = (f, ...a) => async ({ p }) => { await p.evaluate(([f, a]) => window.PQ[f](...a), [f, a]); await p.waitForTimeout(500); };
const L = ['realL'], U = ['real'], B = ['real', 'realL'], ALL = ['real', 'realL', 'narrow', 'redmi', 'redmiL', 'oppo', 'oppoL'];
const S = (z, ...f) => ({ z, act: seqf(NOH, LOAD, ...f) });
P['1a'] = { ...S(ALL, EDITB, call('picker', 'wheel', 'keluli')), off: 1 };
P['1b'] = { ...S(B, EDITB, call('picker', 'joy', 'kabin')), off: 1 };
P['2a'] = S(ALL, call('car', 'keluli')); P['2b'] = S(L, call('car', 'kabin')); P['2c'] = S(L, call('car', 'karbon')); P['2d'] = S(L, call('train', 'kabin'));
P['3a'] = S(ALL, call('feel'));
P['4a'] = S(ALL, call('links'));
const PAUSE = seqf(editor, erun(1500), ev(() => { const b = document.querySelector('.pge-pa'); b && b.click(); }), wt(500));
P['5a'] = S(ALL, PAUSE, call('step'));
P['6a'] = S(ALL, editor, cat(7), call('pieces'));
P['7a'] = S(ALL, call('host')); P['7b'] = S(B, call('guest'));
P['8a'] = S(['real', 'narrow', 'redmi', 'oppo'], go('tpl'), call('tpl')); P['8b'] = S(U, go('models'), call('share'));
`;
let code = src.slice(0, a) + mine + src.slice(b);
code = code.replace("if (ONLY && !ONLY.includes(n[0])) continue;", "if (P[n].z && !P[n].z.includes(z)) continue;").replace("OUT = path.join(__dirname, 'out')", "OUT = '/tmp/out'").replace("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'.pq *'")
  .replace("r.width && (r.left < 0 || r.right > W + 1 || e.scrollWidth > e.clientWidth + 2)", "r.width && !e.closest('[data-sc]') && !e.closest('svg') && (r.left < -1 || r.right > W + 1 || r.bottom > H + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline'))");
const m = new module.constructor(F, module); m.filename = F; m.paths = module.constructor._nodeModulePaths(__dirname); code = code.replace('oppoL: [924, 413]', 'oppoL: [924, 413], real: [360, 805], realL: [805, 360]'); global.__ART = ART; global.__QR = QR; m._compile(code, F);

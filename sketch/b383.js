// Build 383 as it is, at every screen size, to lay beside the approved sketches mk6-lakaran-setara-mocpilot 8. Nothing is drawn here: the app itself is photographed.
const fs0 = require('fs'), path0 = require('path'), F = path0.join(__dirname, '../tests/ideas357/sketch.js'), src = fs0.readFileSync(F, 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const mine = String.raw`
const NOH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' });
const L = ['realL'], U = ['real'], B = ['real', 'realL'], UP = ['real', 'narrow', 'redmi', 'oppo'];
const S = (z, ...f) => ({ z, act: seqf(NOH, ...f) });
const lite = ev(() => { __t.store.prefs.ui = 'light'; document.documentElement.setAttribute('data-ui', 'light'); });
const tpl = seqf(go('tpl'), wt(500), ev(() => { const h = document.querySelector('.t3-h'); h.scrollIntoView({ block: 'start' }); scrollBy(0, -120); }), wt(400));
const mk = i => async ({ p }) => { await p.evaluate(i => { onHubState('off'); __t.store.prefs.practice = true; document.querySelectorAll('.t3-c')[i].click(); setTimeout(() => document.getElementById('hubConn').click(), 300); }, i); await p.waitForTimeout(1500); await p.evaluate(() => { document.querySelectorAll('.toast,#toast').forEach(e => e.style.visibility = 'hidden'); }); };
const share = seqf(go('models'), wt(500), ev(() => mk6ModelMenu(0)), wt(200), ev(() => document.querySelector('.mm-pop [data-a=qr]').click()), wt(500));
P['8a'] = S(UP, tpl); P['8b'] = S(UP, share); P['8c'] = S(U, lite, tpl); P['8d'] = S(U, lite, share); P['8e'] = S(U, go('models'), wt(500), ev(() => mk6ModelMenu(0)), wt(300));
[0, 1, 2, 3].forEach(i => { P['8' + 'fghi'[i]] = S(['real', 'realL', 'redmiL'], mk(i)); });
`;
let code = src.slice(0, a) + mine + src.slice(b);
const R = (x, y) => { if (!code.includes(x)) throw Error('gone: ' + x); code = code.replace(x, y); };
R("if (ONLY && !ONLY.includes(n[0])) continue;", "if (P[n].z && !P[n].z.includes(z)) continue; if (ONLY && !ONLY.includes(n)) continue;"); R("OUT = path.join(__dirname, 'out')", "OUT = '/tmp/out'"); R('board, dgv: 2, ch:', 'board: o.brd || board, dgv: 2, ch:');
R("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'.t3-c,.t3-c>*,.sh383 *'"); R("r.width && (r.left < 0 || r.right > W + 1 || e.scrollWidth > e.clientWidth + 2)", "r.width && !e.closest('svg') && !e.closest('.c3a') && (r.left < -1 || r.right > W + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.matches('.p3-op,select')))");
R('oppoL: [924, 413]', 'oppoL: [924, 413], real: [360, 805], realL: [805, 360]');
const m = new module.constructor(F, module); m.filename = F; m.paths = module.constructor._nodeModulePaths(__dirname); m._compile(code, F);

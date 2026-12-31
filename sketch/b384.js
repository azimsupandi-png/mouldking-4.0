// Build 384 as it is, at every screen size, to lay beside the approved sketches mk6-lakaran-setara-mocpilot 7. Nothing is drawn here: the app itself is photographed.
const fs0 = require('fs'), path0 = require('path'), F = path0.join(__dirname, '../tests/ideas357/sketch.js'), src = fs0.readFileSync(F, 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const mine = String.raw`
const NOH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' });
const L = ['realL'], U = ['real'], B = ['real', 'realL'], ALL = ['real', 'realL', 'narrow', 'redmi', 'redmiL', 'oppo', 'oppoL'];
const brd = [{ k: 'j', c: 0, d: 1, m: 'axis', w: 1, lbl: 'Wheels', g: [0, 0, 14, 24] }, { k: 's', c: 2, w: 1, g: [14, 0, 17, 11] }, { k: 's', c: 3, w: 1, g: [14, 11, 17, 13] }, { k: 's', c: 4, w: 1, g: [31, 11, 17, 13] }, { k: 'l', c: 5, w: 1, g: [31, 0, 9, 11] }, { k: 'e', w: 1, g: [40, 0, 8, 11] }];
const S = (z, ...f) => ({ z, brd, act: seqf(NOH, ...f) });
const lite = ev(() => { __t.store.prefs.ui = 'light'; document.documentElement.setAttribute('data-ui', 'light'); });
const br = ev(() => { Object.assign(MK6Bridge, { phoneHost: () => setTimeout(() => onPhone('ready', '482715 192.168.1.20 47382'), 30), phoneJoin: () => {}, phoneSend: () => {}, phoneDrop: () => {}, phoneStop: () => {}, phoneName: () => 'Redmi' }); });
const some = ev(() => { const l = __t.p2.list().filter(i => /^(Arm|Scoop)$/.test(__t.p2.nm(i))); if (l.length) __t.C.p2 = l.map(i => i.k + ':' + i.c); });
const hide = ev(() => { document.querySelectorAll('.toast,#toast').forEach(e => e.style.visibility = 'hidden'); });
const host = seqf(br, some, ev(() => __t.p2.open()), wt(700)), inn = seqf(host, ev(() => onPhone('join', 'Redmi')), wt(400), hide);
const guest = seqf(br, some, async ({ p }) => { await p.evaluate(() => { const on = __t.p2.list().filter(i => /^(Arm|Scoop)$/.test(__t.p2.nm(i))).map(i => __t.C.board.indexOf(i)), cfg = JSON.parse(JSON.stringify(__t.C)); __t.p2.open(1); document.querySelector('.p2-k').value = '482715'; document.querySelector('.p2-in .p3-pri').click(); onPhone('join', ''); onPhone('line', 'S ' + JSON.stringify({ cfg, name: 'Excavator', on })); onPhone('line', 'H {"e":0,"c":1}'); __t.gst().ms = 18; }); await p.waitForTimeout(900); }, hide);
P['7a'] = S(ALL, inn); P['7b'] = S(B, host); P['7c'] = S(ALL, guest); P['7d'] = S(['real', 'realL', 'narrow'], br, ev(() => __t.p2.open(1)), wt(400)); P['7e'] = S(U, lite, inn); P['7f'] = S(U, lite, guest); P['7g'] = S(B, inn, ev(() => document.querySelector('.p2-n').click()), wt(400)); P['7h'] = S(B, inn, ev(() => document.querySelector('#p4Phone .p3-ib').click()), wt(500));
`;
let code = src.slice(0, a) + mine + src.slice(b);
const R = (x, y) => { if (!code.includes(x)) throw Error('gone: ' + x); code = code.replace(x, y); };
R("if (ONLY && !ONLY.includes(n[0])) continue;", "if (P[n].z && !P[n].z.includes(z)) continue; if (ONLY && !ONLY.includes(n)) continue;"); R("OUT = path.join(__dirname, 'out')", "OUT = '/tmp/out'"); R('board, dgv: 2, ch:', 'board: o.brd || board, dgv: 2, ch:');
R("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'#p4Phone *,#p2Pill *,.p2s *'"); R("r.width && (r.left < 0 || r.right > W + 1 || e.scrollWidth > e.clientWidth + 2)", "r.width && !e.closest('svg') && !e.closest('.c3a') && (r.left < -1 || r.right > W + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.matches('.p3-op,select')))");
R('oppoL: [924, 413]', 'oppoL: [924, 413], real: [360, 805], realL: [805, 360]');
const m = new module.constructor(F, module); m.filename = F; m.paths = module.constructor._nodeModulePaths(__dirname); m._compile(code, F);

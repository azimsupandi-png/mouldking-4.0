// Build 382 as it is, at every screen size, to lay beside the approved sketches mk6-lakaran-setara-mocpilot 5 and 6. Nothing is drawn here: the app itself is photographed.
const fs0 = require('fs'), path0 = require('path'), F = path0.join(__dirname, '../tests/ideas357/sketch.js'), src = fs0.readFileSync(F, 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const mine = String.raw`
const NOH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' });
const L = ['realL'], U = ['real'], B = ['real', 'realL'], ALL = ['real', 'realL', 'narrow', 'redmi', 'redmiL', 'oppo', 'oppoL'];
const cat = n => async ({ p }) => { const r = p.locator('.blocklyToolboxCategory').nth(n); const q = await r.boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(700); };
const S = (z, ...f) => ({ z, act: seqf(NOH, ...f) });
const tilt = ev(() => { window.onTilt(0, 0, 0, 0); }), click = q => ev(new Function("document.querySelector('" + q + "').click()"));
const PZ = seqf(editor, tilt, erun(900), click('.pge-pa'), wt(400), click('.pge-st'), wt(1500));
const piece = (n, k, name) => async ({ p }) => { await p.evaluate(([n, k, name]) => { __t.pc.save(__t.pge().ws.getAllBlocks(true).filter(b => /^p_(run|rep)/.test(b.type))[n]); for (; k--;) document.querySelector('.pcsh [data-d="-1"]').click(); const i = document.querySelector('.pcsh .pgn-t'); i.value = name; }, [n, k, name]); await p.waitForTimeout(300); };
const ok = seqf(click('.pcsh .pgn-ok'), wt(300)), lite = ev(() => { __t.store.prefs.ui = 'light'; document.documentElement.setAttribute('data-ui', 'light'); }), notoast = ev(() => { document.querySelectorAll('.toast,#toast').forEach(e => e.style.visibility = 'hidden'); });
const two = seqf(editor, piece(0, 3, 'Dig'), ok, piece(2, 2, 'Shake'), ok, cat(7), click('.pc-s button:last-child'), notoast, wt(500));
P['5a'] = S(ALL, PZ); P['5b'] = S(['real'], lite, PZ); P['5c'] = S(B, PZ, click('.pge-st'), wt(400));
P['6a'] = S(ALL, two); P['6b'] = S(['real', 'realL', 'narrow'], editor, piece(0, 3, 'Dig')); P['6c'] = S(B, editor, cat(7)); P['6d'] = S(['real'], lite, two); P['6e'] = S(U, editor, cat(7), click('.pc-s button:last-child'), wt(300));
P['6f'] = S(B, editor, async ({ p }) => { await p.evaluate(() => { const b = __t.pge().ws.getAllBlocks(true)[1]; b.showContextMenu(new PointerEvent('contextmenu', { clientX: 120, clientY: 130 })); }); await p.waitForTimeout(400); });
`;
let code = src.slice(0, a) + mine + src.slice(b);
const R = (x, y) => { if (!code.includes(x)) throw Error('gone: ' + x); code = code.replace(x, y); };
R("if (ONLY && !ONLY.includes(n[0])) continue;", "if (P[n].z && !P[n].z.includes(z)) continue; if (ONLY && !ONLY.includes(n)) continue;"); R("OUT = path.join(__dirname, 'out')", "OUT = '/tmp/out'"); R('board, dgv: 2, ch:', 'board: o.brd || board, dgv: 2, ch:');
R("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'.st-p *,.pc-s *,.pc-c>b,.pge-top *,.pcsh *'"); R("r.width && (r.left < 0 || r.right > W + 1 || e.scrollWidth > e.clientWidth + 2)", "r.width && !e.closest('svg') && !e.closest('.c3a') && (r.left < -1 || r.right > W + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.matches('.p3-op,select')))");
R('oppoL: [924, 413]', 'oppoL: [924, 413], real: [360, 805], realL: [805, 360]');
const m = new module.constructor(F, module); m.filename = F; m.paths = module.constructor._nodeModulePaths(__dirname); m._compile(code, F);

// Pictures of build 374 only, for a study of other apps: the real app is opened and tapped, nothing is drawn on it and no app file is changed.
// The page, seed and helpers are the ones of tests/ideas357/sketch.js.
const fs0 = require('fs'), path0 = require('path'), F = path0.join(__dirname, '../tests/ideas357/sketch.js'), src = fs0.readFileSync(F, 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
const mine = String.raw`
const NOH = ({ p }) => p.addStyleTag({ content: '.hint1,.tp-tip{display:none!important}' });
const cat = n => async ({ p }) => { const r = p.locator('.blocklyToolboxCategory').nth(n); await r.scrollIntoViewIfNeeded(); const q = await r.boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2).catch(() => p.mouse.click(q.x + q.width / 2, q.y + q.height / 2)); await p.waitForTimeout(700); };
const EDIT = seqf(ev(() => { onHubState('off'); }), wt(300), ev(() => document.getElementById(innerWidth > innerHeight ? 'dbEdit' : 'bdEdit').click()), wt(800));
const A = ['real', 'realL', 'oppoL'];
const MEAS = async x => { const r = await x.p.evaluate(() => { const q = s => { const e = [...document.querySelectorAll(s)].find(e => e.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }; const y = [...document.querySelectorAll('.pge .blocklyBlockCanvas > .blocklyDraggable, .pge .blocklyBlockCanvas .blocklyDraggable')].map(e => Math.round(e.getBoundingClientRect().top)); return { W: innerWidth, H: innerHeight, ws: q('.pge-ws'), box: q('.pge .blocklyToolbox'), fly: q('.pge .blocklyFlyout'), y: y.slice(0, 40), scale: __t.pge().ws.scale }; }); console.log('NOTE M ' + JSON.stringify(r)); };
P['ed'] = { z: A, act: seqf(NOH, editor, MEAS) };
P['motors'] = { z: A, act: seqf(NOH, editor, cat(1), MEAS) };
P['flow'] = { z: A, act: seqf(NOH, editor, cat(3), MEAS) };
P['find'] = { z: A, act: seqf(NOH, editor, ev(() => { const b = [...document.querySelectorAll('.pge button')].find(b => /search|add a block|find/i.test((b.getAttribute('aria-label') || '') + b.id + b.className) && b.offsetWidth); console.log('FIND ' + (b && b.outerHTML.slice(0, 120))); b && b.click(); }), wt(700)) };
P['edit'] = { z: A, off: 1, act: seqf(NOH, EDIT) };
P['add'] = { z: A, off: 1, act: seqf(NOH, EDIT, ev(() => { if (innerWidth > innerHeight) { const m = document.getElementById('dbMore'); m && m.click(); document.getElementById('dbAdd').click(); } else document.getElementById('bdEditor').scrollIntoView({ block: 'start' }); }), wt(900)) };
P['drive'] = { z: A, act: seqf(NOH, wt(300)) };
`;
let code = src.slice(0, a) + mine + src.slice(b);
code = code.replace("if (ONLY && !ONLY.includes(n[0])) continue;", "if (P[n].z && !P[n].z.includes(z)) continue;").replace("OUT = path.join(__dirname, 'out')", "OUT = '/tmp/out'");
const m = new module.constructor(F, module); m.filename = F; m.paths = module.constructor._nodeModulePaths(__dirname); code = code.replace('oppoL: [924, 413]', 'oppoL: [924, 413], real: [360, 805], realL: [805, 360]'); m._compile(code, F);

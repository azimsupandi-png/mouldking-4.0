const css = t => ({ p }) => p.addStyleTag({ content: t });
const NOHINT = '.hint1,.tp-tip{display:none!important}';
const seqAll = (...f) => seqf(css(NOHINT), ...f);
const UP = ['oppo', 'redmi', 'narrow'], ALL = [...UP, 'oppoL', 'redmiL'], O = ['oppo'];
// 1 the upright board without its outer frame: wider widgets, the padlock goes up beside Record
const S1 = seqAll(css(`html:not(.dash) #boardCard{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin-top:4px}
html:not(.dash) #boardCard>.wr-head{display:none!important}#skLock{width:48px;height:42px;background:none;border:0;color:#fff;display:grid;place-items:center;padding:0}@media (max-width:340px){#skLock{width:40px}.v2-pill .pbats{display:none!important}}#skLock svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`),
  ev(() => { if (innerWidth > innerHeight) return; const b = document.createElement('button'), r = document.getElementById('dRec'); b.id = 'skLock'; b.setAttribute('data-chk', 1); b.innerHTML = document.querySelector('#bdLock svg').outerHTML; r.before(b); window.dispatchEvent(new Event('resize')); }), wt(500));
P['1-now'] = { z: O, act: seqAll() }; P['1-new'] = { z: UP, act: S1 };
P['1-run'] = { z: O, act: seqf(S1, ev(() => { ['Wheels', 'Arm'].forEach(t => wid(t).classList.add('lv-run')); })) };
// 2 the sideways board: the same gap between widgets as upright
const S2 = seqAll(ev(() => { const g = 4; $$('#boardGrid>.dw').forEach(e => { const w = e.offsetWidth, h = e.offsetHeight, l = e.offsetLeft, t = e.offsetTop; e.style.setProperty('width', w - g * 2 + 'px', 'important'); e.style.setProperty('height', h - g * 2 + 'px', 'important'); e.style.setProperty('left', l + g + 'px', 'important'); e.style.setProperty('top', t + g + 'px', 'important'); }); }), wt(500));
P['2-now'] = { z: ['oppoL'], act: seqAll() }; P['2-new'] = { z: ['oppoL', 'redmiL'], act: S2 };
// 3 one look for every row of choices: the one of Eco / Normal / Sport on Home
const S3 = css(`.set-seg,#limSeg,#bkFreq,#calDur,#mSort{display:flex!important;gap:4px!important;padding:3px!important;border:1px solid var(--line)!important;border-radius:26px!important;background:var(--well)!important;margin-left:0!important;margin-right:0!important;box-sizing:border-box}
.set-seg button,#limSeg .btn,#bkFreq .btn,#calDur .btn,#mSort .btn{flex:1 1 0!important;min-width:0!important;width:auto!important;margin:0!important;min-height:44px!important;border:0!important;border-radius:22px!important;background:none!important;box-shadow:none!important;color:var(--fg)!important;font:700 14px var(--f-body)!important;text-shadow:none!important}
.set-seg button[aria-pressed=true],#limSeg .btn[aria-pressed=true],#bkFreq .btn[aria-pressed=true],#calDur .btn[aria-pressed=true],#mSort .btn[aria-pressed=true]{background:#ffc400!important;color:#141414!important}
#limSeg .btn::before,#limSeg .btn::after,.sg-pill{display:none!important}.set-seg button span,#limSeg .btn span{font:inherit!important;color:inherit!important}#limSeg .btn small{font:600 12px var(--f-body)!important;color:inherit!important;opacity:.8}#mSort .btn{display:flex;align-items:center;justify-content:center;flex:1 1 auto!important;padding:0 10px!important}`);
// 4 each page says its name once
const S4 = seqAll(css(`.sk-off{display:none!important}`), ev(() => { const T = /^(backup|channels|gamepad|limits & auto-stop|new model|hub wiring)$/i; $$('main .card h2').filter(e => e.offsetWidth && T.test(e.textContent.trim())).forEach(e => { const n = e.nextElementSibling; e.classList.add('sk-off'); if (n && n.classList) { n.style.marginTop = '0'; } }); $$('main .card>:first-child').forEach(() => 0); }));
for (const [k, g] of [['disp', 's-disp'], ['medit', 'medit'], ['bk', 'backup'], ['lim', 'safety'], ['cal', 'h-cal']]) { P['3-now' + k] = { z: O, act: seqAll(go(g)) }; P['3-new' + k] = { z: UP, act: seqAll(go(g), S3, S4) }; }
// 5 a calmer background
const BG = { a: 'radial-gradient(120% 70% at 50% 0,#262c36 0,#15181e 55%,#0d0f13 100%)', b: "linear-gradient(115deg,transparent 30%,rgba(255,255,255,.055) 48%,transparent 66%),repeating-linear-gradient(90deg,rgba(255,255,255,.018) 0 1px,transparent 1px 3px,rgba(0,0,0,.10) 3px 4px,transparent 4px 7px),linear-gradient(180deg,#22262d,#14171c)" };
const S5 = k => css(`:root:not(#a) body{background-image:${BG[k]}!important;background-size:auto!important;background-color:#0d0f13!important}`);
for (const g of ['settings', 'models', 'drive']) { P['4-now' + g] = { z: O, act: seqAll(g === 'drive' ? wt(10) : go(g)) }; P['4-new' + g] = { z: UP, act: seqAll(g === 'drive' ? wt(10) : go(g), S5('a')) }; }
P['4-land'] = { z: ['oppoL', 'redmiL'], act: seqAll(S5('a')) };
// 6 the app's main colour can be chosen: every yellow turns, the status colours (green, amber, red) and the letters of the ports stay
const S6 = (hue, sat) => ({ p }) => p.evaluate(([H, S]) => {
  const cv = (r, g, b) => { const R = r / 255, G = g / 255, B = b / 255, M = Math.max(R, G, B), m = Math.min(R, G, B), d = M - m; if (!d) return null; let h = M === R ? (G - B) / d % 6 : M === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360; const l = (M + m) / 2, s = d / (1 - Math.abs(2 * l - 1)); if (h < 37.5 || h > 56 || s < .45) return null;
    let L = l, s2 = s * S; if (S === 0) { const v = Math.round((l < .3 ? l : .62 + l * .36) * 255); return [v, v, Math.min(255, v + 6)]; } if (H > 180) { L = l < .3 ? l : l * .9 + .09; } const C = (1 - Math.abs(2 * L - 1)) * s2, X = C * (1 - Math.abs(H / 60 % 2 - 1)), n = L - C / 2, k = Math.floor(H / 60); return [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][k].map(v => Math.round((v + n) * 255)); };
  const sub = t => t.replace(/(#|%23)([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi, (a, p, x) => { if (x.length === 3) x = x.replace(/./g, c => c + c); const c = cv(...[0, 2, 4].map(i => parseInt(x.substr(i, 2), 16))); return c ? p + c.map(v => v.toString(16).padStart(2, '0')).join('') : a; }).replace(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/g, (a, r, g, b) => { const c = cv(+r, +g, +b); return c ? a.replace(/\d+[ ,]+\d+[ ,]+\d+/, c.join(',')) : a; });
  const keep = $$('.bdw-h *').filter(e => !e.closest('svg') && e.textContent.trim().startsWith('D') && e.textContent.trim().length < 4).map(e => [e, getComputedStyle(e).background, getComputedStyle(e).borderColor]); console.log('NOTE keep ' + keep.map(k => k[0].className));
  $$('style').forEach(s => { s.textContent = sub(s.textContent); });
  $$('body *').forEach(e => { if (e.closest('.bdw-h button,.tag,#swatches,.nh-chip,.cal-ptags')) return; for (const a of ['fill', 'stroke', 'stop-color', 'style']) { const v = e.getAttribute(a); if (v && /#|rgb/.test(v)) { const n = sub(v); if (n !== v) e.setAttribute(a, n); } } });
  keep.forEach(([e, b, c]) => { e.style.setProperty('background', b, 'important'); e.style.setProperty('border-color', c, 'important'); });
}, [hue, sat]);
const COL = { blu: [207, .92], slv: [0, 0] };
for (const c in COL) for (const [k, g] of [['home', 'home'], ['drive', 'drive'], ['prog', 'd-seq']]) P['6-' + c + k] = { z: c === 'blu' && k !== 'prog' ? UP : O, act: seqAll(k === 'drive' ? wt(10) : go(g), S6(...COL[c]), wt(300)) };
P['6-nowhome'] = { z: O, act: seqAll(go('home')) }; P['6-nowprog'] = { z: O, act: seqAll(go('d-seq')) };
P['6-bluland'] = { z: ['oppoL', 'redmiL'], act: seqAll(S6(...COL.blu), wt(300)) };
// 7 the model cards get the same picture as Home
const S7 = seqAll(go('models'), css(`#mList .v2-mmain{padding:0!important;position:relative;overflow:hidden;border-radius:13px;display:flex;flex-direction:column;justify-content:flex-end}
#mList .skp{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 28%,#3f4857,#161a20 85%)}#mList .skp img{position:absolute;left:12%;top:8px;width:76%;height:92px;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.55))}#mList .skp:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,rgba(10,12,16,.94) 72%)}
#mList .v2-thw{display:none}#mList .v2-mmain b,#mList .v2-mmain small,#mList .v2-mmain .v2-mst{position:relative;z-index:1;margin-left:10px}#mList .v2-mmain .v2-mst{margin-bottom:9px}#mList .v2-mcard:not(.v2-madd) .v2-mmain{min-height:182px}
#mList .skb{position:absolute;left:9px;top:9px;z-index:2;width:32px;height:32px;border-radius:10px;background:rgba(10,12,16,.72);border:1px solid rgba(255,255,255,.2);display:grid;place-items:center;color:#ffd84a}#mList .skb svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}`),
  ev(() => { const im = ['hubpic', 'hub4', 'lg_hubT'], ico = $$('#mIcons .v2-icb svg').map(s => s.innerHTML), vb = $$('#mIcons .v2-icb svg').map(s => s.getAttribute('viewBox')), n = [1, 3, 2]; $$('#mList .v2-mcard:not(.v2-madd)').forEach((c, i) => { const m = c.querySelector('.v2-mmain'), s = document.createElement('span'); s.className = 'skp'; s.innerHTML = '<img src="img/pf/' + im[i] + '.webp">'; m.prepend(s); if (ico[n[i]]) { const b = document.createElement('span'); b.className = 'skb'; b.innerHTML = '<svg viewBox="' + vb[n[i]] + '">' + ico[n[i]] + '</svg>'; m.append(b); } }); }), wt(500));
P['5-now'] = { z: O, act: seqAll(go('models')) }; P['5-new'] = { z: UP, act: S7 };
P['1-mi'] = { mi: 1, z: ['oppo', 'narrow'], act: S1 };
// 1 to 5 together
const mix = g => seqAll(g === 'models' ? S7 : g === 'drive' ? S1 : go(g), S3, S4, S5('a'));
for (const g of ['home', 'drive', 'models', 's-disp']) P['7-all' + g] = { z: UP, act: mix(g) };
P['7-land'] = { z: ['oppoL', 'redmiL'], act: seqf(S2, S5('a')) };
// how 362 looks with three Mi hubs sideways (to compare with 363)
P['8-mi362'] = { mi: 1, z: ['oppoL', 'redmiL'], act: wt(300) };

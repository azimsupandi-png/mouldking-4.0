// what the pages are made of (read only)
const O = ['oppo'];
const DOM = s => async ({ p }) => { FINGX.push(await p.evaluate(s => { const o = [], w = (e, d) => { if (d > 7 || !e.offsetWidth && e.tagName !== 'svg' || o.length > 150) return; const c = getComputedStyle(e), r = e.getBoundingClientRect(); o.push(' '.repeat(d) + e.tagName + (e.id ? '#' + e.id : '') + '.' + (e.getAttribute('class') || '') + ' ' + [r.left, r.top, r.width, r.height].map(Math.round) + ' r' + c.borderRadius + ' p' + c.padding + ' g' + c.gap + ' ' + c.display + ' ' + (e.children.length ? '' : e.textContent.slice(0, 20))); if (e.tagName !== 'svg' && !e.classList.contains('bdw')) for (const k of e.children) w(k, d + 1); }; $$(s).slice(0, 4).forEach(e => w(e, 0)); return o.join('\n'); }, s)); };
const FINGX = []; process.on('exit', () => FINGX.forEach(t => t.split('\n').forEach(l => console.log('DOM ' + l))));
P['b-home'] = { z: O, act: seqf(go('home'), DOM('body>header,#scrHome')) };
P['b-models'] = { z: O, act: seqf(go('models'), DOM('#mList')) };
P['b-drive'] = { z: ['oppo', 'oppoL'], act: seqf(DOM('header.bar'), async x => x.p.evaluate(() => { let e = document.querySelector('.bdw'); while (e.parentElement && e.parentElement.tagName !== 'MAIN' && e.parentElement.tagName !== 'BODY') e = e.parentElement; e.id2 = 1; e.setAttribute('data-root', 1); }), DOM('[data-root]')) };
P['b-disp'] = { z: O, act: seqf(go('s-disp'), DOM('main')) };
P['b-medit'] = { z: O, act: seqf(go('medit'), DOM('main')) };
P['b-backup'] = { z: O, act: seqf(go('backup'), DOM('main')) };
P['b-cal'] = { z: O, act: seqf(go('h-cal'), DOM('main')) };
P['b-prog'] = { z: O, act: seqf(go('d-seq'), DOM('main')) };

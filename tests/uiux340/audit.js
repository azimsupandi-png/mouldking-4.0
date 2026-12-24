// UI/UX audit of MK6 Console build 340 (read only). Renders the real index.html with the fake Android bridge.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8'));
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const LAY = { 'oppo-port': [413, 924, 3], 'oppo-land': [924, 413, 3], 'redmi-port': [393, 873, 2.75], 'redmi-land': [873, 393, 2.75], 'narrow-port': [310, 690, 2] };
const MAIN = ['home', 'drive', 'models', 'settings', 'h-hubs', 's-disp', 's-saf', 's-hub', 'h-wire', 'medit', 'tpl', 'backup', 'h-diag', 's-bat', 's-abt', 'safety', 'h-help', 'h-prob', 'm-ch'];
const SHOT = { 'redmi-port': ['home', 'drive', 'models', 'settings', 'h-hubs', 's-saf', 'medit'], 'oppo-land': ['drive', 'home', 'settings'], 'narrow-port': ['drive', 'home', 'h-hubs'] };

const MEASURE = `(() => {
  const W = innerWidth, H = innerHeight;
  const vis = e => { if (e.closest('[hidden],[aria-hidden=true]')) return false; const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 0 && r.left < W; };
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/)[0] : ''));
  const lab = e => (e.getAttribute('aria-label') || e.getAttribute('title') || (e.innerText || e.value || '').trim()).replace(/\\s+/g, ' ').slice(0, 24);
  const parse = c => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const bgOf = e => { let layers = []; for (let a = e; a; a = a.parentElement) { const cs = getComputedStyle(a);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && !/url\\(/.test(cs.backgroundImage) && a !== document.documentElement) { const m = cs.backgroundImage.match(/rgba?\\([^)]+\\)/g); if (m) { const c = parse(m[0]); if (c && c[3] > 0.9) { layers.push(c); break; } } }
      const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; } }
    let base = [0, 0, 0]; for (let i = layers.length - 1; i >= 0; i--) { const l = layers[i]; base = [0, 1, 2].map(k => l[k] * l[3] + base[k] * (1 - l[3])); } return base; };
  const INT = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=slider],[role=checkbox],[role=radio],[tabindex="0"]';
  const ints = [...document.querySelectorAll(INT)].filter(vis).filter(e => !e.disabled);
  const small = [], tiny = [], unl = [];
  ints.forEach(e => { let r = e.getBoundingClientRect();
    if ((e.type === 'checkbox' || e.type === 'radio' || e.type === 'range') && e.closest('label')) r = e.closest('label').getBoundingClientRect();
    const m = Math.min(r.width, r.height);
    if (m < 44) small.push(name(e) + '[' + lab(e) + ']' + Math.round(r.width) + 'x' + Math.round(r.height));
    if (m < 32) tiny.push(name(e) + '[' + lab(e) + ']' + Math.round(r.width) + 'x' + Math.round(r.height));
    const has = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.getAttribute('title') || (e.innerText || '').trim() || (e.labels && e.labels.length) || e.closest('label') || (e.tagName === 'INPUT' && /button|submit/.test(e.type) && e.value);
    if (!has) unl.push(name(e) + (e.querySelector('svg') ? '(svg)' : '')); });
  const texts = [], sizes = {}, fams = {}, lowC = [], emo = [];
  document.querySelectorAll('body *').forEach(e => { if (!vis(e)) return; const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(); if (!own) return;
    if (e.closest('button:disabled,[aria-disabled=true],.dis,.disabled')) return;
    const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize); sizes[fs] = (sizes[fs] || 0) + 1; const f = cs.fontFamily.split(',')[0].replace(/["']/g, ''); fams[f] = (fams[f] || 0) + 1;
    const fg = parse(cs.color); if (!fg) return; let op = 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity;
    const bg = bgOf(e), a = fg[3] * op, col = [0, 1, 2].map(k => fg[k] * a + bg[k] * (1 - a));
    const L1 = lum(col), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const big = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700), need = big ? 3 : 4.5;
    texts.push(1); if (cr < need) lowC.push(own.slice(0, 18) + ' ' + cr.toFixed(1) + ' ' + fs + 'px');
    if (/\\p{Extended_Pictographic}/u.test(own)) emo.push(own.slice(0, 16)); });
  const nText = texts.length, under12 = Object.entries(sizes).filter(([k]) => +k < 12).reduce((s, [, v]) => s + v, 0);
  const sw = document.documentElement.scrollWidth > W + 1;
  return { ints: ints.length, small: small.length, tiny: tiny.length, smallList: small.slice(0, 14), tinyList: tiny.slice(0, 10), unl, nText, lowC: lowC.length, lowList: lowC.slice(0, 12), under12,
    sizes: Object.keys(sizes).map(Number).sort((a, b) => a - b), fams, emo: emo.slice(0, 6), hscroll: sw, docH: document.documentElement.scrollHeight };
})()`;

(async () => {
  let b; try { b = await chromium.launch(); } catch (e) { console.log('fallback chrome'); b = await chromium.launch({ channel: 'chrome' }); }
  const all = {};
  for (const [nm, [W, H, dpr]] of Object.entries(LAY)) {
    for (const mode of ['mk', 'mi']) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SHOT[nm] && mode === 'mi' ? 2 : 1, hasTouch: true, isMobile: true });
      const pg = await ctx.newPage(); const errs = [];
      pg.on('pageerror', e => errs.push(String(e).slice(0, 140))); pg.on('dialog', d => d.dismiss());
      await pg.addInitScript(cfg.STUB + (mode === 'mi' ? cfg.MISEED + cfg.HI : ''));
      await pg.route('**/*', r => r.request().url().startsWith('http') ? r.abort() : r.continue());
      const t0 = Date.now(); await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 }); const boot = Date.now() - t0;
      await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()");
      if (mode === 'mi') { await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.waitForTimeout(1000); }
      const pages = mode === 'mi' ? ['home', 'drive', 'models', 'settings', 'h-hubs', 's-saf', 'medit', 's-hub', 'h-wire'] : MAIN;
      for (const v of pages) {
        const n0 = errs.length;
        try {
          const nav = await pg.evaluate(v => new Promise(res => { document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e => e.remove()); const t = performance.now(); mk6Go(v); requestAnimationFrame(() => requestAnimationFrame(() => res(Math.round(performance.now() - t)))); }), v);
          await pg.waitForTimeout(650);
          const cur = await pg.evaluate("document.documentElement.getAttribute('data-v')");
          const m = await pg.evaluate(MEASURE); const over = await pg.evaluate(cfg.OVER + '()');
          all[[nm, mode, v].join('|')] = { cur, nav, boot, over, errs: errs.slice(n0), ...m };
          if (mode === 'mi' && SHOT[nm] && SHOT[nm].includes(v)) {
            await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.style.display='none'})");
            await pg.screenshot({ path: path.join(OUT, `${nm}-${v}.jpg`), type: 'jpeg', quality: 62 });
          }
        } catch (e) { all[[nm, mode, v].join('|')] = { fail: String(e).slice(0, 200) }; }
      }
      await ctx.close();
    }
  }
  await b.close();
  fs.writeFileSync(path.join(__dirname, 'res.json'), JSON.stringify(all, null, 1));
  console.log('done', Object.keys(all).length);
})();

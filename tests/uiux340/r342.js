// Build 342: Azim's bug photos (Dec 24) rebuilt on his own board, old build (dir A) next to the new one (dir B).
// Pictures: portrait drive, sideways drive, sideways edit mode, widget picker. Checks: sideways top bar (what a tap at the
// centre of each button really hits), Edit on/off by a real touch tap, and a real touch drag of a widget in edit mode.
// usage: node r342.js <rootA> <rootB>   (each root holds app/src/main/assets/index.html)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8'));
const OUT = path.join(__dirname, 'out-342'); fs.mkdirSync(OUT, { recursive: true });
const ROOTS = process.argv.slice(2).map(r => path.resolve(r));
const NAMES = (process.env.NAMES || 'old,new').split(',');
// Azim's board from his photos: 3 hubs (6.0, 4.0, 6.0), LED meters A and C, XY pads A/B and C/D, meters B and D, dials E and F
const G = { // landscape grid 48 x 24 (g), upright grid 24 x 48 (gp)
  a: [[0, 0, 12, 6], [12, 26, 12, 6]], b: [[12, 0, 12, 12], [12, 14, 12, 12]], d: [[24, 0, 12, 12], [0, 14, 12, 12]], c: [[36, 0, 12, 6], [0, 26, 12, 6]],
  ab: [[0, 6, 12, 18], [0, 0, 12, 14]], e: [[12, 12, 12, 12], [0, 32, 12, 12]], f: [[24, 12, 12, 12], [12, 32, 12, 12]], cd: [[36, 6, 12, 18], [12, 0, 12, 14]] };
const W_ = (o, k) => Object.assign(o, { g: G[k][0], gp: G[k][1] });
const B = [
  W_({ k: 'i', c: 0, hz: 1, w: 1, lbl: 'Left wheel' }, 'a'), W_({ k: 'f', c: 1, w: 1, lbl: 'Right wheel' }, 'b'),
  W_({ k: 'f', c: 3, w: 1, lbl: 'Scoop' }, 'd'), W_({ k: 'i', c: 2, hz: 1, w: 1, lbl: 'Arm' }, 'c'),
  W_({ k: 'xy', c: 0, d: 1, w: 1, sw: 1, lbl: 'Left wheel / Right wheel' }, 'ab'), W_({ k: 'n', c: 4, w: 1, lbl: 'Winch' }, 'e'),
  W_({ k: 'n', c: 5, w: 1, lbl: 'Lights' }, 'f'), W_({ k: 'xy', c: 2, d: 3, w: 1, sw: 1, lbl: 'Arm / Scoop' }, 'cd')];
const SEED = "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [{ id: 'm1', name: 'My board',
  cfg: { layout: 'board', hubs: [0, 1, 2], hubT: [6, 4, 6], board: B, dgv: 2 } }], prefs: { seen: true } })) + ");";
const SIZES = { 'oppo-port': [413, 924], 'oppo-land': [924, 413], 'redmi-land': [873, 393], 'narrow-port': [310, 690], 'narrow-land': [690, 310] };

// Every page: a tap at the centre of each visible control must reach that control (not an invisible layer of another one)
const MISS = `(()=>{const INT='button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=slider],[role=checkbox],[role=radio],.bdw-chip.tap';
 const vis=e=>{if(e.closest('[hidden],[aria-hidden=true]'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05||cs.pointerEvents==='none')return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth};
 const nm=e=>e?(e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:'')):'none';
 const out=[];document.querySelectorAll(INT).forEach(e=>{if(!vis(e)||e.disabled)return;const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  if(!t||t===e||e.contains(t)||t.contains(e))return;const lab=e.labels&&[...e.labels].some(l=>l.contains(t));if(lab)return;const tb=t.closest(INT);if(tb&&tb!==e)out.push(nm(e)+'>'+nm(tb))});return [...new Set(out)]})()`;
async function tapAll(br, V, HTML) {
  const res = {};
  for (const [sz, [W, H]] of Object.entries({ 'oppo-port': [413, 924], 'narrow-port': [310, 690], 'oppo-land': [924, 413], 'narrow-land': [690, 310] })) {
    for (const mode of ['mk', 'mi']) {
      const ctx = await br.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const pg = await ctx.newPage(); pg.on('dialog', d => d.dismiss());
      await pg.addInitScript(cfg.STUB + (mode === 'mi' ? cfg.MISEED + cfg.HI : SEED));
      await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
      await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 }); await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()");
      await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(700);
      const pages = W > H ? ['drive', 'drive+more'] : cfg.PAGES;
      for (const v of pages) {
        try { await pg.evaluate(v => { document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e => e.remove()); mk6Go(v.split('+')[0]); if (v.endsWith('+more')) { const m = document.getElementById('dbMore'); m && m.click(); } }, v); await pg.waitForTimeout(500);
          await pg.evaluate("document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true})"); await pg.waitForTimeout(120);
          for (let k = 0; k < 4; k++) { (await pg.evaluate(MISS)).forEach(m => { res[m] = res[m] || []; const t = sz + ':' + mode + ':' + v; if (res[m].length < 4 && !res[m].includes(t)) res[m].push(t); });
            const more = await pg.evaluate(() => { const s = document.scrollingElement; const y = s.scrollTop; s.scrollTop += innerHeight * .8; return s.scrollTop !== y; }); if (!more) break; await pg.waitForTimeout(150); }
          await pg.evaluate('document.scrollingElement.scrollTop=0');
        } catch (e) { res['FAIL ' + v] = [String(e).slice(0, 80)]; }
      }
      await ctx.close();
    }
  }
  return res;
}
const RES = {};
const shot = async (pg, n, full) => { const f = path.join(OUT, n + '.jpg'); await pg.screenshot({ path: f, type: 'jpeg', quality: 62, fullPage: !!full }); };
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  for (let vi = 0; vi < ROOTS.length; vi++) {
    const V = NAMES[vi], HTML = 'file://' + path.join(ROOTS[vi], 'app/src/main/assets/index.html') + '?mk6test';
    for (const [sz, [W, H]] of Object.entries(SIZES)) {
      const land = W > H, r = RES[V + ':' + sz] = {};
      const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      const pg = await ctx.newPage(); pg.on('dialog', d => d.dismiss()); const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
      await pg.addInitScript(cfg.STUB + SEED);
      await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
      await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
      await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());window.MK6Bridge.send=function(){};mk6Go('home');var hc=document.getElementById('hubConn');hc&&hc.click();onHubState('ready')");
      await pg.waitForTimeout(700); await pg.evaluate("mk6Go('drive')");
      await pg.waitForTimeout(1500);
      await shot(pg, V + '-' + sz + '-drive', !land);
      // widget text that spills out of its drawing or sits on another text
      r.spill = await pg.evaluate(() => { const out = []; document.querySelectorAll('.dw svg text, .bdw svg text').forEach(t => {
        if (t.getAttribute('display') === 'none' || !t.textContent.trim()) return; const tr = t.getBoundingClientRect(); if (!tr.width) return;
        const card = t.closest('.dw,.bdw'), cr = card.getBoundingClientRect();
        if (tr.left < cr.left - 1 || tr.right > cr.right + 1 || tr.top < cr.top - 1 || tr.bottom > cr.bottom + 1) out.push('out ' + t.textContent.slice(0, 12));
        card.querySelectorAll('svg text').forEach(u => { if (u === t || u.getAttribute('display') === 'none' || !u.textContent.trim()) return; const q = u.getBoundingClientRect();
          const ix = Math.min(tr.right, q.right) - Math.max(tr.left, q.left), iy = Math.min(tr.bottom, q.bottom) - Math.max(tr.top, q.top);
          if (ix > 2 && iy > 2 && t.textContent < u.textContent) out.push('on ' + t.textContent.slice(0, 10) + '|' + u.textContent.slice(0, 10)); }); });
        return [...new Set(out)]; });
      r.fs = await pg.evaluate(() => [...document.querySelectorAll('.dw svg text, .bdw svg text')].filter(t => t.textContent.trim()).slice(0, 40).map(t => t.textContent.slice(0, 8) + ':' + Math.round(t.getBoundingClientRect().height)));
      if (land) {
        const bar = () => pg.evaluate(() => { const o = []; document.querySelectorAll('#dashBar > *, #dbMore').forEach(e => { const cs = getComputedStyle(e); if (e.hidden || cs.display === 'none' || cs.visibility === 'hidden') return;
          const q = e.getBoundingClientRect(); if (q.width < 2) return; const t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); const hit = t && (t === e || e.contains(t)) ? 'ok' : (t ? (t.id || t.className && String(t.className.baseVal != null ? t.className.baseVal : t.className).split(' ')[0] || t.tagName) : 'none');
          o.push((e.id || e.className.split(' ')[0]) + ' ' + Math.round(q.left) + '-' + Math.round(q.right) + ' pos=' + cs.position + ' hit=' + hit); }); return o; });
        r.bar = await bar();
        const cdp = await ctx.newCDPSession(pg);
        const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await pg.waitForTimeout(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(500); };
        const ctr = sel => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel);
        const editing = () => pg.evaluate(() => !!document.querySelector('.dw.dw-ed'));
        // editing needs the hubs stopped (by design: Edit is greyed while a hub runs); stop, hide the hint, then edit
        await pg.evaluate("onHubState('stopped');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.waitForTimeout(600);
        r.edit = []; let c = await ctr('#dbMore'); if (c) { await tap(c[0], c[1]); r.barMore = await bar();
          // paint where a tap along the open bar really lands: red = the Lock button, green = the button under the finger
          await pg.evaluate(() => { const b = document.getElementById('dashBar').getBoundingClientRect(); const o = document.createElement('div'); o.id = 'tapmap'; o.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
            for (let x = 0; x < innerWidth; x += 3) { const y = b.top + b.height / 2; const t = document.elementFromPoint(x, y); const btn = t && t.closest('button,select'); if (!btn || !btn.closest('#dashBar')) continue;
              const mine = (() => { const q = btn.getBoundingClientRect(); return x >= q.left && x <= q.right; })(); const d = document.createElement('i');
              d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + (y + 14) + 'px;width:3px;height:8px;background:' + (btn.id === 'dbLock' && !mine ? '#e24b4a' : '#1d9e75'); o.appendChild(d); }
            document.body.appendChild(o); });
          await shot(pg, V + '-' + sz + '-more'); await pg.evaluate("document.getElementById('tapmap').remove()"); }
        c = await ctr('#dbEdit');
        if (c) { await tap(c[0], c[1]); r.edit.push(await editing()); await shot(pg, V + '-' + sz + '-edit'); r.barEdit = await bar(); }
        // real touch drag of the first widget: 2 columns right and 2 rows down, finger moving the whole time
        if (await editing()) {
          await pg.evaluate(() => { window.__pc = []; ['pointercancel', 'pointerup', 'lostpointercapture'].forEach(n => window.addEventListener(n, e => window.__pc.push(n), true)); });
          const st = await pg.evaluate(() => { const d = [...document.querySelectorAll('.dw.dw-ed')][4] || document.querySelector('.dw.dw-ed'); const q = d.getBoundingClientRect();
            d.id = d.id || 'dragme'; return { x: q.left + q.width / 2, y: q.top + q.height * .6, id: d.id, l: q.left, t: q.top, ta: getComputedStyle(d).touchAction }; });
          r.dragTouchAction = st.ta;
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: st.x, y: st.y }] }); await pg.waitForTimeout(80);
          for (let i = 1; i <= 24; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: st.x + i * 4, y: st.y + i * 2.2 }] }); await pg.waitForTimeout(25); }
          r.dragMid = await pg.evaluate(() => window.__pc.slice());
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(500);
          r.drag = await pg.evaluate(id => window.__pc.slice(), st.id);
          r.dragGrid = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.map(o => (o.g || []).join(',')).join(' '); } catch (e) { return 'x'; } });
          // picker: + Add, then close it, then Done (leave edit) by a real tap
          const ad = await ctr('#dbAdd'); if (ad) { await tap(ad[0], ad[1]); await pg.waitForTimeout(500); await shot(pg, V + '-' + sz + '-picker');
            r.pickL = await pg.evaluate(() => [...document.querySelectorAll('.bd-types button')].filter(b => b.offsetWidth).map(b => b.textContent.trim().slice(0, 14) + ':' + b.offsetHeight).slice(0, 60));
            const x = await ctr('#bdAddX'); if (x) await tap(x[0], x[1]); }
          r.barEdit2 = await bar();
          c = await ctr('#dbEdit'); if (c) { await tap(c[0], c[1]); r.edit.push(await editing()); await shot(pg, V + '-' + sz + '-done'); }
        }
      } else {
        await pg.evaluate("document.getElementById('bdEdit')&&document.getElementById('bdEdit').click()"); await pg.waitForTimeout(500);
        await pg.evaluate("var e=document.getElementById('bdEditor');if(e){e.hidden=false;e.scrollIntoView({block:'start'})}"); await pg.waitForTimeout(600);
        await shot(pg, V + '-' + sz + '-picker');
        r.pick = await pg.evaluate(() => [...document.querySelectorAll('.bd-types button')].filter(b => b.offsetWidth).map(b => { const cs = getComputedStyle(b); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
          const sp = b.querySelector('span:last-child,b') || b; return b.textContent.trim().slice(0, 16) + ':' + Math.round(b.offsetHeight) + ':' + (sp.scrollWidth > sp.clientWidth + 1 ? 'clip' : ''); }).filter(s => /clip|Message|Turn|Steering|Swing|Dial sel/.test(s)));
      }
      if (!land) { // Settings > Text size Large (120 %): picker names 1.2x bigger, then let the app react
        await pg.evaluate(() => { const st = document.createElement('style'); st.textContent = '.bd-types.v2-gal2 .gl{font-size:14.4px}'; document.head.appendChild(st); dispatchEvent(new Event('resize')); });
        await pg.waitForTimeout(500); await shot(pg, V + '-' + sz + '-picker120');
        r.wrap120 = await pg.evaluate(() => [...document.querySelectorAll('.bd-types.v2-gal2 .gl')].filter(g => g.offsetWidth && g.getBoundingClientRect().height > parseFloat(getComputedStyle(g).fontSize) * 1.8).map(g => g.textContent.trim()));
      }
      r.err = errs; await ctx.close();
    }
  }
  for (let vi = 0; vi < ROOTS.length; vi++) RES['tap:' + NAMES[vi]] = await tapAll(br, NAMES[vi], 'file://' + path.join(ROOTS[vi], 'app/src/main/assets/index.html') + '?mk6test');
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'res342.json'), JSON.stringify(RES));
  console.log(JSON.stringify(RES, null, 1).slice(0, 20000));
})();

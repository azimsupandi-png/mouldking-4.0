// Build 345 (Azim: "Terasa vibration semasa scrolling. Sepatutnya hanya semasa tap, long press & warning"):
// a real touch swipe (CDP touch events) starting on a row, card or button of every page, old build vs new, counting vibrations;
// then a tap, a long press and a warning must still vibrate. Usage: node check345.js <oldRoot> <newRoot>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'cfg.json'), 'utf8')); const { B } = require('./seed342');
const ROOTS = { b344: process.argv[2], b345: process.argv[3] };
const SEED = "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [
  { id: 'm1', name: 'MkV Control+', cfg: { layout: 'board', hubs: [0, 1, 2], hubT: [6, 4, 6], board: B, dgv: 2 } },
  { id: 'm2', name: 'Excavator', cfg: { layout: 'board', hubs: [0, -1, -1], hubT: [6, 6, 6], board: B.slice(0, 4), dgv: 2 } },
  { id: 'm3', name: 'Xiaomi Hub', cfg: { layout: 'board', hubs: [0, 1, 2], hubT: [30, 30, 31], board: B.slice(0, 3), dgv: 2 } },
  { id: 'm4', name: 'Mouldking 6.0', cfg: { layout: 'board', hubs: [0, -1, -1], hubT: [6, 6, 6], board: B.slice(2, 6), dgv: 2 } },
  { id: 'm5', name: 'Car', cfg: { layout: 'board', hubs: [0, -1, -1], hubT: [6, 6, 6], board: B.slice(1, 5), dgv: 2 } },
  { id: 'm6', name: 'Crane', cfg: { layout: 'board', hubs: [0, -1, -1], hubT: [6, 6, 6], board: B.slice(0, 2), dgv: 2 } }],
  prefs: { seen: true } })) + ");";
const PAGES = ['home', 'models', 'settings', 'tpl', 'medit', 'm-ch', 'h-prob', 'h-help', 'h-wire', 'h-hubs', 'h-diag', 'd-rec', 'd-seq', 's-disp', 's-hub', 's-vib', 's-bat', 's-abt', 'safety', 'backup', 'm-pad', 'drive'];
const RES = {};
const hp = pg => pg.evaluate(() => window.__calls.filter(c => c.startsWith('haptic:')));
async function open(br, root, W, H) {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss()); await pg.addInitScript(cfg.STUB + SEED); await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
  await pg.goto('file://' + path.resolve(root, 'app/src/main/assets/index.html') + '?mk6test'); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());window.MK6Bridge.send=function(){}");
  const cdp = await ctx.newCDPSession(pg); return { ctx, pg, cdp };
}
const touch = (cdp, type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
async function swipe(pg, cdp, x, y, dy) { await touch(cdp, 'touchStart', x, y); for (let k = 1; k <= 12; k++) { await touch(cdp, 'touchMove', x, y - dy * k / 12); await pg.waitForTimeout(16); } await touch(cdp, 'touchEnd'); }
// the row, card or button nearest the middle of the screen, outside the tab bar and the top bar
const pick = pg => pg.evaluate(() => { const H = innerHeight; const c = [...document.querySelectorAll('.v2-li, .v2-mmain, .v2-scr .btn, .card .btn, .gbox .btn, .v2-ib, button, .bdw, .dw')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.width > 30 && r.height > 20 && r.top > H * .3 && r.bottom < H * .72 && !e.closest('#tabbar,.bar-in,#v2Pill') && getComputedStyle(e).visibility !== 'hidden'; });
  c.sort((a, b) => Math.abs(a.getBoundingClientRect().top - H * .45) - Math.abs(b.getBoundingClientRect().top - H * .45)); const e = c[0]; if (!e) return null; const r = e.getBoundingClientRect();
  return { x: Math.round(r.left + Math.min(40, r.width / 2)), y: Math.round(r.top + r.height / 2), what: (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().split(' ')[0] + (e.id ? '#' + e.id : '') + ' "' + e.textContent.trim().slice(0, 24) + '"' }; });
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  for (const [nm, root] of Object.entries(ROOTS)) {
    const R = RES[nm] = { swipe: {}, land: {}, keep: {} };
    for (const [W, H, key] of [[413, 924, 'swipe'], [924, 413, 'land']]) {
      const { ctx, pg, cdp } = await open(br, root, W, H);
      await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(400);
      for (const v of (W > H ? ['drive'] : PAGES)) {
        await pg.evaluate(v => { try { mk6Go(v); } catch (_) { } scrollTo(0, 0); }, v); await pg.waitForTimeout(700);
        const p = await pick(pg); if (!p) { R[key][v] = 'no target'; continue; }
        const before = (await hp(pg)).length, sy0 = await pg.evaluate(() => scrollY);
        await swipe(pg, cdp, p.x, p.y, 260); await pg.waitForTimeout(900);
        const got = (await hp(pg)).slice(before), sy1 = await pg.evaluate(() => scrollY);
        R[key][v] = { on: p.what, scrolled: sy1 - sy0, vib: got };
      }
      await ctx.close();
    }
    // still vibrates: tap on a Settings row, tap on a tab, long press on a model card, a warning (E-Stop)
    { const { ctx, pg, cdp } = await open(br, root, 413, 924);
      await pg.evaluate("mk6Go('settings')"); await pg.waitForTimeout(600);
      let n = (await hp(pg)).length; const row = await pg.evaluate(() => { const e = [...document.querySelectorAll('.v2-li')].find(e => e.getBoundingClientRect().top > 200); const r = e.getBoundingClientRect(); return [r.left + 40, r.top + r.height / 2]; });
      await touch(cdp, 'touchStart', row[0], row[1]); await pg.waitForTimeout(80); await touch(cdp, 'touchEnd'); await pg.waitForTimeout(400); R.keep.tapRow = (await hp(pg)).slice(n);
      await pg.evaluate("mk6Go('home')"); await pg.waitForTimeout(500); n = (await hp(pg)).length;
      const tab = await pg.evaluate(() => { const r = document.querySelector('#tabbar [data-tab=settings]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await touch(cdp, 'touchStart', tab[0], tab[1]); await pg.waitForTimeout(80); await touch(cdp, 'touchEnd'); await pg.waitForTimeout(400); R.keep.tapTab = (await hp(pg)).slice(n);
      await pg.evaluate("mk6Go('models')"); await pg.waitForTimeout(700); n = (await hp(pg)).length;
      const card = await pg.evaluate(() => { const r = document.querySelector('.v2-mmain').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await touch(cdp, 'touchStart', card[0], card[1]); await pg.waitForTimeout(800); await touch(cdp, 'touchEnd'); await pg.waitForTimeout(400); R.keep.longPress = (await hp(pg)).slice(n);
      await pg.evaluate("document.querySelectorAll('.mm-pop,.mm-dim').forEach(e=>e.remove());mk6Go('drive')"); await pg.waitForTimeout(500); n = (await hp(pg)).length;
      await pg.evaluate("window.mk6VolUp()"); await pg.waitForTimeout(300); R.keep.warnEstop = (await hp(pg)).slice(n);
      await ctx.close(); }
  }
  await br.close(); fs.writeFileSync(path.join(__dirname, 'res345.json'), JSON.stringify(RES)); console.log(JSON.stringify(RES));
})();

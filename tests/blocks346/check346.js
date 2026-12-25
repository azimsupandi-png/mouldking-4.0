// Build 346, the real app: the same screens as the approved sketches (round 1 sheets 3, 4, 5, 6 and "butang-timbul"), plus finger checks.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../uiux340/cfg.json'), 'utf8')); const { B } = require('../uiux340/seed342');
const HTML = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html') + '?mk6test';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const RES = {}, ERR = [];
const TK = { b: [{ c: 0, t: 0, d: 2, p: 60, e: 0, m: 0 }, { c: 1, t: 0, d: 2, p: 60, e: 0, m: 0 }, { c: 2, t: 2.5, d: 1.5, p: 40, e: 0, m: 0 }, { c: 5, t: 4.5, d: 2, p: 100, e: 0, m: 1 }], l: [0, 1, 2, 5], z: { a: 0, b: 4, n: 3 }, mk: [] };
const S1 = s => ({ v: 1, s: [{ x: 10, y: 10, h: 1, s }] }), E0 = { b: [], l: [], z: null, mk: [] };
const WALL = S1([{ t: 'for', s: [{ t: 'if', q: { k: 'dist', c: 3, v: 10 }, s: [{ t: 'stop', c: -1 }, { t: 'wait', d: 1 }], x: [{ t: 'set', c: 0, p: 60 }, { t: 'set', c: 1, p: 60 }] }] }]);
const SOFT = S1([{ t: 'all', s: [{ t: 'run', c: 0, p: 60, d: 4, e: 1 }, { t: 'grp', s: [{ t: 'wait', d: 1 }, { t: 'run', c: 2, p: 40, d: 2, e: 0 }] }] }, { t: 'stop', c: -1 }]);
const q0 = { loop: false, reps: 1, speed: 1, delay: 0 }, SEQ = [{ id: 'sq1', name: 'Dig and dump', tk: TK, ...q0 }], P2 = [{ id: 'sq2', name: 'Stop at wall', tk: E0, pg: WALL, ...q0 }], P3 = [{ id: 'sq3', name: 'Lift while driving', tk: E0, pg: SOFT, ...q0 }];
const BP = B.map(o => o.lbl === 'Winch' ? { k: 'pg', q: 'sq1', w: 1, ...(o.g ? { g: o.g } : {}), ...(o.gp ? { gp: o.gp } : {}) } : o);
const seed = o => "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [{ id: 'm1', name: 'My board', cfg: { layout: 'board', hubs: [0, 1, 2], hubT: o.hubT || [6, 4, 6], board: o.lego ? B.filter(q => q.c < 4) : o.tile ? BP : B, dgv: 2, ch: ['Left wheel', 'Right wheel', 'Arm', 'Scoop', 'Winch', 'Lights'].map((name, i) => ({ name, kind: i === 5 ? 'light' : 'motor' })), seq: o.seq || SEQ } }], prefs: { seen: true } })) + ");";
async function page(br, W, H, o = {}) {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
  pg.on('dialog', d => d.dismiss()); pg.on('pageerror', e => ERR.push(W + 'x' + H + ' ' + e)); pg.on('requestfailed', r => /^file/.test(r.url()) && ERR.push('missing ' + r.url().split('/').pop()));
  await pg.addInitScript(cfg.STUB + seed(o)); await pg.route('**/*', q => q.request().url().startsWith('http') ? q.abort() : q.continue());
  await pg.goto(HTML); await pg.waitForFunction('window.mk6Ready===true', null, { timeout: 15000 });
  await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim,.tp-tip').forEach(e=>e.remove());window.MK6Bridge.send=function(){};window.__hi=[{lego:1,bat:80,rssi:-50,dev:[46,46,46,37],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:null,tip:0,sen:[null,null,null,[-1,200]],sa:[-1,-1,-1,-1]},null,null];" + (o.lego ? "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)}" : ''));
  await pg.evaluate("mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.waitForTimeout(500);
  await pg.evaluate("mk6Go('drive')"); await pg.waitForTimeout(1100);
  await pg.evaluate(() => [...document.querySelectorAll('body *')].forEach(e => { if (!e.children.length && /^Tap \+ to make/.test(e.textContent.trim())) (e.closest('[class*=tip],[class*=coach]') || e).style.display = 'none'; })); return { ctx, pg, W, H };
}
const shot = (pg, n) => pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 78 });
const open = async pg => { const t = Date.now(); await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.waitForFunction("__t.pge().ws", null, { timeout: 8000 }); const ms = Date.now() - t; await pg.waitForTimeout(500);
  return pg.evaluate(ms => { const W = __t.pge().ws, bx = document.querySelector('.pge-ws').getBoundingClientRect(), p = W.getTopBlocks()[0].getSvgRoot().getBoundingClientRect(), r = W.getAllBlocks().filter(b => /^p_(run|set)$/.test(b.type)).slice(-1)[0];
    return { ms, blocks: W.getAllBlocks().length, prog: [p.left, p.top, p.right, p.bottom].map(Math.round), ws: [bx.left, bx.top, bx.right, bx.bottom].map(Math.round), row: r ? Math.round(r.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect().height) : 0, foot: document.querySelector('.pge-foot').textContent, fs: getComputedStyle(document.querySelector('.pge .blocklyText')).fontSize }; }, ms); };
const cat = (pg, i) => pg.evaluate(i => { const q = document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, i).then(c => pg.touchscreen.tap(...c)).then(() => pg.waitForTimeout(500));
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ channel: 'chrome' }); }
  const S = { oppo: [413, 924], redmi: [393, 873], narrow: [310, 690], oppoL: [924, 413], redmiL: [873, 393], narrowL: [690, 310] }, A = Object.keys(S), jobs = [];
  const one = (n, sz, o, f) => jobs.push(async () => { let p; try { p = await page(br, ...S[sz], o); RES[n + '-' + sz] = await f(p.pg, p); } catch (e) { ERR.push(n + '-' + sz + ' ' + String(e).slice(0, 300)); } if (p) { await shot(p.pg, n + '-' + sz); await p.ctx.close(); } });
  for (const z of A) {
    one('edit', z, {}, open); one('pick', z, {}, async pg => { await open(pg); await cat(pg, 1); return 1; });
    one('run', z, {}, async pg => { await open(pg); await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.waitForFunction("/C1 Arm.*2 of 3/.test(document.querySelector('.pge-foot').textContent)", null, { timeout: 15000 }); await pg.waitForTimeout(200); return pg.evaluate("[document.querySelector('.pge-foot').textContent,document.querySelectorAll('.bk.now').length]"); });
    one('wall', z, { seq: P2, hubT: [24, 4, 6], lego: 1 }, open); one('soft', z, { seq: P3 }, open);
    one('drive-idle', z, { tile: 1 }, async pg => { await pg.evaluate("innerWidth<innerHeight&&document.querySelector('.pgt').scrollIntoView({block:'center'})"); await pg.waitForTimeout(300); return pg.evaluate("(()=>{var q=document.querySelector('.pgt').closest('.bdw').getBoundingClientRect(),k=document.querySelector('.pgt-k').getBoundingClientRect();return [q.width,q.height,k.width,k.height].map(Math.round)})()"); });
    one('drive-run', z, { tile: 1 }, async pg => { await pg.evaluate("innerWidth<innerHeight&&document.querySelector('.pgt').scrollIntoView({block:'center'})"); await pg.tap('.pgt'); await pg.waitForTimeout(700); return pg.evaluate("document.querySelector('.pgt').innerText"); });
  }
  const gone = "window.__hi[0].dev[3]=0;window.__hi[0].sen[3]=null";
  for (const z of A) { one('nosens', z, { seq: P2, hubT: [24, 4, 6], lego: 1 }, async pg => { await open(pg); await pg.evaluate(gone); await pg.waitForTimeout(5500); await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.waitForTimeout(600); return pg.evaluate("[!!__t.S.play,document.getElementById('toast').textContent]"); });
    one('lost', z, { seq: P2, hubT: [24, 4, 6], lego: 1 }, async pg => { await open(pg); await pg.waitForTimeout(4500); await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.waitForTimeout(1200); const on = await pg.evaluate("[!!__t.S.play,__t.rt.t[0]]"); await pg.evaluate(gone); await pg.waitForTimeout(700); return on.concat(await pg.evaluate("[!!__t.S.play,__t.rt.t[0],document.getElementById('toast').textContent]")); }); }
  for (const z of ['oppo', 'oppoL', 'narrow']) { one('sens-mk', z, {}, async pg => { await open(pg); await cat(pg, 4); }); one('sens-lego', z, { seq: P2, hubT: [24, 4, 6], lego: 1 }, async pg => { await open(pg); await cat(pg, 4); }); one('flow', z, {}, async pg => { await open(pg); await cat(pg, 3); });
    one('num', z, {}, async pg => { await open(pg); await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_run');b.getField('P').showEditor()})()"); await pg.waitForTimeout(500); });
    one('list', z, {}, async pg => { await open(pg); await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_run');b.getField('C').showEditor()})()"); await pg.waitForTimeout(500); }); }
  for (const z of ['oppo', 'redmi', 'narrow']) { one('programs', z, {}, async pg => { await pg.evaluate("mk6Go('d-seq')"); await pg.waitForTimeout(700); return pg.evaluate("[...document.querySelectorAll('#sqList small')].map(x=>x.textContent)"); });
    one('quick', z, { seq: SEQ.concat(P2, P3) }, async pg => { await pg.evaluate("document.querySelector('#quickCard').scrollIntoView({block:'center'});document.querySelectorAll('#quick .qa-t')[1].click()"); await pg.waitForTimeout(500); return pg.evaluate("[...document.querySelectorAll('#quick .qa-t')].map(x=>x.innerText+'|'+x.classList.contains('on')+'|'+getComputedStyle(x).getPropertyValue('--p'))"); }); }
  one('light-edit', 'oppo', {}, async pg => { await pg.evaluate("document.documentElement.setAttribute('data-ui','light')"); await open(pg); await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_run');b.getField('P').showEditor()})()"); await pg.waitForTimeout(500); });
  one('add', 'oppo', {}, async pg => { await pg.evaluate("document.getElementById('hubConn').click();onHubState('off');mk6Go('drive');document.getElementById('bdEdit').click()"); await pg.waitForTimeout(600); return pg.evaluate("(()=>{var b=document.getElementById('bdTPG');b.scrollIntoView({block:'center'});var q=b.getBoundingClientRect();return [q.width,q.height,b.offsetParent!==null]})()"); });
  // a finger: taps on a row beside the boxes, a tap on a block in the list, a drag out of the list, a drag back onto the list, undo
  one('touch', 'oppo', {}, async (pg, p) => { await open(pg); const R = {}, n = () => pg.evaluate("__t.pge().ws.getAllBlocks().length"), cdp = await p.ctx.newCDPSession(pg);
    const T = (t, x, y) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y }] });
    const drag = async (a, b) => { await T('touchStart', ...a); for (let i = 1; i <= 14; i++) { await T('touchMove', a[0] + (b[0] - a[0]) * i / 14, a[1] + (b[1] - a[1]) * i / 14); await pg.waitForTimeout(16); } await T('touchEnd'); await pg.waitForTimeout(500); };
    const row = await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_wait'),q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect();return [q.left+16,q.top+q.height*.5]})()");
    await pg.touchscreen.tap(...row); await pg.waitForTimeout(400); R.rowTap = await pg.evaluate("(document.querySelector('.pgn h3')||{}).textContent||''"); await pg.evaluate("mk6Back()"); await pg.waitForTimeout(200);
    R.n0 = await n(); await cat(pg, 1); const f = () => pg.evaluate("(()=>{var b=__t.pge().ws.getFlyout().getWorkspace().getTopBlocks(true)[0],q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect();return [q.left+16,q.top+q.height/2]})()");
    await pg.touchscreen.tap(...await f()); await pg.waitForTimeout(600); R.afterTap = await n(); R.tapPlace = await pg.evaluate("__t.C.seq[0].pg&&__t.C.seq[0].pg.s.map(k=>k.s.map(q=>q.t).join())"); await shot(pg, 'touch-tapadd');
    await cat(pg, 1); if (!await pg.evaluate("__t.pge().ws.getFlyout().isVisible()")) await cat(pg, 1); const a = await f(); await drag(a, [a[0] + 60, a[1] - 160]); R.afterDrag = await n();
    const lo = await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).filter(b=>b.type==='p_light')[0],q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect();return [q.left+16,q.top+q.height/2]})()");
    const c = await pg.evaluate("(()=>{var q=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]})()"); await drag(lo, c); R.afterBin = await n();
    await pg.click('.pge [data-a=undo]'); await pg.waitForTimeout(300); R.afterUndo = await n(); R.back = await pg.evaluate("[mk6Back(),!!document.querySelector('.pge')]"); return R; });
  // several pages at once, each in its own context
  const par = 5; let ix = 0; await Promise.all(Array.from({ length: par }, async () => { while (ix < jobs.length) await jobs[ix++](); }));
  await br.close(); fs.writeFileSync(path.join(__dirname, 'res.json'), JSON.stringify({ RES, ERR })); console.log(JSON.stringify({ RES, ERR }).slice(0, 9000));
})();

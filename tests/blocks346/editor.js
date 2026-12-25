(function () {
  const ic = (I, n) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
  const CH = [['A1 Left wheel', '0'], ['B1 Right wheel', '1'], ['C1 Arm', '2'], ['D1 Scoop', '3'], ['E1 Winch', '4']], LT = [['F1 Lights', '5']];
  const COL = { start: '#8a6a00', motor: '#2a6db5', light: '#a85f0a', flow: '#7a4bb8', sense: '#147a59' };
  window.pgOpen = function (I, media, TK, o) {
    const t0 = performance.now(), land = innerWidth > innerHeight, nar = Math.min(innerWidth, innerHeight) < 340, F = Blockly.FieldDropdown, N = Blockly.FieldNumber;
    const st = f => function () { f.call(this); };
    const num = (v, a, b, p) => new N(v, a, b, p);
    const def = (k, c, f) => { Blockly.Blocks[k] = { init: function () { this.setColour(COL[c]); f(this); } }; };
    const chain = b => { b.setPreviousStatement(true); b.setNextStatement(true); };
    def('p_start', 'start', b => { b.appendDummyInput().appendField('when').appendField(new Blockly.FieldLabel('▶')).appendField('is tapped'); b.setNextStatement(true); b.hat = 'cap'; });
    def('p_run', 'motor', b => { b.appendDummyInput().appendField('run').appendField(new F(CH), 'C').appendField(num(60, -100, 100, 5), 'P').appendField('%').appendField(num(2, .1, 90, .1), 'D').appendField('s'); chain(b); });
    def('p_set', 'motor', b => { b.appendDummyInput().appendField('keep').appendField(new F(CH), 'C').appendField('at').appendField(num(60, -100, 100, 5), 'P').appendField('%'); chain(b); });
    def('p_stop', 'motor', b => { b.appendDummyInput().appendField('stop').appendField(new F([['all motors', '-1']].concat(CH)), 'C'); chain(b); });
    def('p_light', 'light', b => { b.appendDummyInput().appendField('light').appendField(new F(LT), 'C').appendField(new F([['on', '0'], ['blink', '1'], ['pulse', '2'], ['off', '3']]), 'M').appendField(num(2, .1, 90, .1), 'D').appendField('s'); chain(b); });
    def('p_wait', 'flow', b => { b.appendDummyInput().appendField('wait').appendField(num(1, .1, 90, .1), 'D').appendField('s'); chain(b); });
    def('p_rep', 'flow', b => { b.appendDummyInput().appendField('repeat').appendField(num(3, 1, 99, 1), 'N').appendField('times'); b.appendStatementInput('S'); chain(b); });
    def('p_for', 'flow', b => { b.appendDummyInput().appendField('repeat until stopped'); b.appendStatementInput('S'); b.setPreviousStatement(true); });
    def('p_all', 'flow', b => { b.appendDummyInput().appendField('at the same time'); b.appendStatementInput('S'); chain(b); });
    def('p_if', 'flow', b => { b.appendValueInput('B').setCheck('Boolean').appendField('if'); b.appendStatementInput('S'); chain(b); });
    def('p_ife', 'flow', b => { b.appendValueInput('B').setCheck('Boolean').appendField('if'); b.appendStatementInput('S'); b.appendDummyInput().appendField('else'); b.appendStatementInput('E'); chain(b); });
    def('p_dist', 'sense', b => { b.appendDummyInput().appendField('sensor').appendField(new F([['D1', '2']]), 'C').appendField('closer than').appendField(num(10, 1, 25, 1), 'V').appendField('cm'); b.setOutput(true, 'Boolean'); });
    def('p_col', 'sense', b => { b.appendDummyInput().appendField('sensor').appendField(new F([['D1', '2']]), 'C').appendField('sees').appendField(new F([['Red', '9'], ['Blue', '3'], ['Green', '6'], ['Yellow', '7']]), 'V'); b.setOutput(true, 'Boolean'); });
    def('p_tilt', 'sense', b => { b.appendDummyInput().appendField('phone tilts').appendField(new F([['left', '0'], ['right', '1'], ['forward', '2'], ['back', '3']]), 'V'); b.setOutput(true, 'Boolean'); });
    const theme = Blockly.Theme.defineTheme('mk6', { base: Blockly.Themes.Zelos, fontStyle: { family: '"IBM Plex Sans",sans-serif', weight: '600', size: 12 }, startHats: true,
      componentStyles: { workspaceBackgroundColour: '#10141a', toolboxBackgroundColour: '#171b22', toolboxForegroundColour: '#e8e8ea', flyoutBackgroundColour: '#1b212a', flyoutForegroundColour: '#b9bec7', flyoutOpacity: 1, scrollbarColour: '#4a5363', scrollbarOpacity: .8 } });
    const cats = [['Start', 'start', 'play', ['p_start']], ['Motors', 'motor', 'cog', ['p_run', 'p_set', 'p_stop']], ['Lights', 'light', 'lightbulb', ['p_light']], ['Flow', 'flow', 'repeat', ['p_wait', 'p_rep', 'p_for', 'p_all', 'p_if', 'p_ife']], ['Sensors', 'sense', 'smartphone', ['p_tilt', 'p_dist', 'p_col']]];
    const el = document.createElement('div'); el.className = 'pg' + (land ? ' land' : '') + (o.run ? ' on' : '');
    const nm = o.prog === 'sense' ? 'Stop at wall' : 'Dig and dump';
    el.innerHTML = '<div class="pg-top"><button class="pg-ib">' + ic(I, 'arrow-left') + '</button><div class="pg-nm"><span>' + nm + '</span></div>' + (o.run || nar && !land ? '' : '<button class="pg-ib">' + ic(I, 'undo-2') + '</button>' + (nar ? '' : '<button class="pg-ib">' + ic(I, 'redo-2') + '</button>')) +
      (land ? '<span class="pg-ti">' + (o.run ? '<b>Running</b> · C1 Arm, repeat 2 of 3' : o.prog === 'sense' ? 'Runs until you tap Stop' : 'Takes 14.5 s') + '</span>' : '') + '<button class="pg-run' + (o.run ? ' stop' : '') + '">' + ic(I, o.run ? 'square' : 'play') + (o.run ? 'Stop' : 'Play') + '</button></div><div class="pg-ws"></div>' +
      '<div class="pg-foot">' + (o.run ? ic(I, 'square') + '<span><b>Running</b> · C1 Arm, repeat 2 of 3</span>' : ic(I, 'clock') + '<span>' + (o.prog === 'sense' ? 'Runs until you tap Stop' : 'Takes 14.5 s') + '</span>') + '</div>';
    document.body.appendChild(el);
    Blockly.Scrollbar.scrollbarThickness = 7; const ws = Blockly.inject(el.querySelector('.pg-ws'), { renderer: 'zelos', theme, media, sounds: false, horizontalLayout: !land, toolboxPosition: land ? 'start' : 'end', trashcan: false, move: { scrollbars: true, drag: true, wheel: false }, zoom: { pinch: true, controls: false, startScale: nar ? .64 : land ? .72 : .8, minScale: .4, maxScale: 1.6 },
      toolbox: { kind: 'categoryToolbox', contents: cats.map(c => ({ kind: 'category', name: c[0], colour: COL[c[1]], contents: c[1] === 'sense' && !o.lego ? [{ kind: 'block', type: 'p_tilt' }, { kind: 'label', text: 'Need a LEGO hub:' }, { kind: 'block', type: 'p_dist', disabledReasons: ['NOHUB'] }, { kind: 'block', type: 'p_col', disabledReasons: ['NOHUB'] }] : c[3].map(t => ({ kind: 'block', type: t })) })) } });
    el.querySelectorAll('.blocklyToolboxCategory').forEach((r, i) => { const h = r.querySelector('.blocklyToolboxCategoryIcon,.blocklyTreeIcon'); const d = document.createElement('span'); d.className = 'pgc'; d.style.background = COL[cats[i][1]]; d.innerHTML = ic(I, cats[i][2]); if (h) h.replaceWith(d); else r.prepend(d); });
    const mk = (t, f, s) => { const j = { type: t, fields: f || {} }; if (s) j.inputs = s; return j; }, link = a => { for (let i = a.length - 2; i >= 0; i--) a[i].next = { block: a[i + 1] }; return a[0]; };
    const js = x => x.t === 'wait' ? mk('p_wait', { D: x.d }) : x.t === 'run' ? (x.c === 5 ? mk('p_light', { C: '5', M: String(x.m), D: x.d }) : mk('p_run', { C: String(x.c), P: x.p, D: x.d })) : x.t === 'rep' ? mk('p_rep', { N: x.n }, { S: { block: link(x.s.map(js)) } }) : mk('p_all', {}, { S: { block: link(x.s.map(js)) } });
    let top;
    if (o.prog === 'sense') top = [mk('p_start'), mk('p_for', {}, { S: { block: mk('p_ife', {}, { B: { block: mk('p_dist', { C: '2', V: 10 }) }, S: { block: link([mk('p_stop', { C: '-1' }), mk('p_wait', { D: 1 })]) }, E: { block: link([mk('p_set', { C: '0', P: 60 }), mk('p_set', { C: '1', P: 60 })]) } }) } })];
    else top = [mk('p_start')].concat(BK.convert(TK).map(js), [mk('p_stop', { C: '-1' })]);
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [Object.assign(link(top), { x: 14, y: 14 })] } }, ws);
    const place = () => { const m = ws.getMetrics(); ws.scroll(m.toolboxPosition != null && land ? 0 + 14 : 14, 14); }; place();
    if (o.run) { const b = ws.getAllBlocks(true).filter(b => b.type === 'p_run' && b.getFieldValue('C') === '2')[0]; b.getSvgRoot().classList.add('pg-now'); }
    if (o.cat != null) ws.getToolbox().selectItemByPosition(o.cat);
    const bx = ws.getTopBlocks()[0].getSvgRoot().getBoundingClientRect(), wr = el.querySelector('.pg-ws').getBoundingClientRect();
    const hs = ws.getAllBlocks().filter(b => b.type === 'p_run').map(b => Math.round(b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect().height));
    return { ms: Math.round(performance.now() - t0), blocks: ws.getAllBlocks().length, prog: [bx.left, bx.top, bx.right, bx.bottom].map(Math.round), ws: [wr.left, wr.top, wr.right, wr.bottom].map(Math.round), rowH: hs[0], tb: [...el.querySelectorAll('.blocklyToolboxCategory')].map(e => { const q = e.getBoundingClientRect(); return Math.round(q.width) + 'x' + Math.round(q.height); }), html: o.cat === 1 && !land ? el.querySelector('.blocklyToolbox,.blocklyToolboxDiv').outerHTML.slice(0, 900) : '' };
  };
  window.pgList = function () { const S = document.querySelector('#seqCard'), t = (e, x) => { if (e) e.textContent = x; };
    document.querySelectorAll('h1,h2,b,span').forEach(e => { if (!e.children.length && e.textContent.trim() === 'Sequences') e.textContent = 'Programs'; });
    t(S.querySelector('.sq-hd b'), 'Your programs'); t(S.querySelector('.sq-tx small'), '10 blocks · 14.5 s · made from your sequence'); const tl = S.querySelector('.sq-tl'); tl && tl.remove();
    S.querySelectorAll('.sq-chip').forEach(c => { if (/reps|loop/.test(c.dataset.k)) c.remove(); }); t(S.querySelector('#seqInfo'), 'Repeat and loop are now blocks in the program.'); t(S.querySelector('#seqBlocks'), 'Open blocks'); return 1; };
  window.pgTile = function (I, run) {
    const c = [...document.querySelectorAll('.dw,.bdw')].filter(e => /Winch/.test(e.textContent) && e.offsetWidth)[0]; if (!c) return 'no cell';
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; const d = document.createElement('div'); d.className = 'pgt' + (run ? ' on' : '');
    d.innerHTML = '<div class="pgt-h">' + ic(I, 'puzzle') + '<span>Program</span></div><div class="pgt-b"><div class="pgt-k">' + ic(I, run ? 'square' : 'play') + '</div></div><div class="pgt-n">Dig and dump</div>' + (run ? '<div class="pgt-s">A1 + B1 · 1 of 3</div><div class="pgt-p"><i></i></div>' : '<div class="pgt-s">Tap to start</div>');
    c.appendChild(d); const q = c.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(Math.round);
  };
})();

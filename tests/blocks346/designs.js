// Three block looks for the Program editor, each made only with what Blockly itself offers (own renderer constants, own fields, colours by CSS).
(function () {
  const ic = (I, n) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
  const CH = [['A1 Left wheel', '0'], ['B1 Right wheel', '1'], ['C1 Arm', '2'], ['D1 Scoop', '3'], ['E1 Winch', '4']], LT = [['F1 Lights', '5']];
  const HUE = { a: { start: '#ffc400', motor: '#4aa3f0', light: '#ff9d2e', flow: '#b07cf5', sense: '#2fcf95' },
    b: { start: '#ffd23a', motor: '#45b4ff', light: '#ffa23d', flow: '#c08bff', sense: '#35e0a4' },
    c: { start: '#b98a00', motor: '#2f7fd0', light: '#c06a10', flow: '#8a55cf', sense: '#17906a' } };
  const PORT = ['#E24B4A', '#1D9E75', '#378ADD', '#d9a300', '#9B6BD8', '#9C6B3F'];
  window.dsOpen = function (I, media, TK, o) {
    const D = o.d, H = HUE[D], S = {}; Object.keys(H).forEach(k => { S['k_' + k] = { colourPrimary: H[k] }; });
    // ---- shapes ----
    class C extends Blockly.zelos.ConstantProvider {
      constructor() { super(4); this.MIN_BLOCK_HEIGHT = 56; this.FIELD_BORDER_RECT_HEIGHT = 40; this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT = 40; this.CORNER_RADIUS = D === 'a' ? 5 : D === 'b' ? 14 : 12; this.FIELD_BORDER_RECT_RADIUS = D === 'a' ? 5 : D === 'b' ? 20 : 11;
        this.NOTCH_WIDTH = D === 'a' ? 28 : D === 'b' ? 34 : 38; this.NOTCH_HEIGHT = D === 'c' ? 9 : 7; this.FIELD_DROPDOWN_COLOURED_DIV = false; this.START_HAT_HEIGHT = 22; this.START_HAT_WIDTH = 96;
        this.STATEMENT_INPUT_PADDING_LEFT = D === 'b' ? 18 : 16; this.EMPTY_STATEMENT_INPUT_HEIGHT = 32; this.BOTTOM_ROW_MIN_HEIGHT = 18; this.BOTTOM_ROW_AFTER_STATEMENT_MIN_HEIGHT = 22; }
      setFontConstants_(t) { super.setFontConstants_(t); this.FIELD_BORDER_RECT_HEIGHT = 40; this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT = 40; this.TOP_ROW_MIN_HEIGHT = 9; this.TOP_ROW_PRECEDES_STATEMENT_MIN_HEIGHT = 9; this.BOTTOM_ROW_MIN_HEIGHT = 9; }
      makeNotch() { const w = this.NOTCH_WIDTH, h = this.NOTCH_HEIGHT; const p = s => D === 'a' ? `l ${s * 6},${h} h ${s * (w - 12)} l ${s * 6},${-h} ` : D === 'b' ? `c ${s * 6},0 ${s * 6},${h} ${s * w / 2},${h} c ${s * (w / 2 - 6)},0 ${s * (w / 2 - 6)},${-h} ${s * w / 2},${-h} ` : `c ${s * 4},0 ${s * 3},${h} ${s * 11},${h} h ${s * (w - 22)} c ${s * 8},0 ${s * 7},${-h} ${s * 11},${-h} `;
        return { type: this.SHAPES.NOTCH, width: w, height: h, pathLeft: p(1), pathRight: p(-1) }; }
    }
    class R extends Blockly.zelos.Renderer { makeConstants_() { return new C(); } }
    try { Blockly.blockRendering.register('mk6' + D, R); } catch (e) {}
    // ---- fields: unit inside the box, power bar, channel in its port colour ----
    const fCls = (f, c) => { const g = f.getSvgRoot(); g && g.classList.add(c); };
    class Num extends Blockly.FieldNumber { constructor(v, a, b, p, u, bar) { super(v, a, b, p); this.u_ = u; this.bar_ = bar; }
      initView() { super.initView(); fCls(this, 'fv'); if (this.bar_ && D === 'a') { this.led_ = Blockly.utils.dom.createSvgElement('g', { 'class': 'fled' }, this.fieldGroup_); for (let i = 0; i < 6; i++) Blockly.utils.dom.createSvgElement('rect', { width: 5, height: 18, rx: 1.5 }, this.led_); } }
      getText_() { return this.isBeingEdited_ ? null : this.getValue() + (this.u_ || ''); }
      updateSize_(m) { super.updateSize_(m); if (!this.led_) return; const w = this.size_.width, v = Math.round(Math.abs(this.getValue()) / 100 * 6); this.size_ = new Blockly.utils.Size(w + 48, this.size_.height); this.positionBorderRect_();
        [...this.led_.children].forEach((r, i) => { r.setAttribute('x', w + i * 7); r.setAttribute('y', (this.size_.height - 18) / 2); r.setAttribute('fill', i < v ? (i < 4 ? '#1fd08f' : i < 5 ? '#EF9F27' : '#E24B4A') : 'rgba(150,160,175,.28)'); }); } }
    class Port extends Blockly.FieldDropdown { initView() { super.initView(); fCls(this, 'fp'); this.pc_(); } doValueUpdate_(v) { super.doValueUpdate_(v); this.pc_(); }
      pc_() { const g = this.getSvgRoot(); if (g) g.style.setProperty('--pc', PORT[+this.getValue()] || '#59616f'); } }
    class Drop extends Blockly.FieldDropdown { initView() { super.initView(); fCls(this, 'fd'); } }
    const N = (v, a, b, p, u, bar) => new Num(v, a, b, p, u, bar);
    const icon = (n, k) => { const c = H[k]; const solid = D === 'c' && n === 'play' ? '<path d="M11.5 8.4v15.2a1 1 0 0 0 1.5.86l12.4-7.6a1 1 0 0 0 0-1.72L13 7.54a1 1 0 0 0-1.5.86z" fill="#0f9d58"/>' : D === 'c' && n === 'square' ? '<rect x="9" y="9" width="14" height="14" rx="2.4" fill="#d92f2e"/>' : ''; const body = solid ? `<circle cx="16" cy="16" r="16" fill="#fff"/>${solid}` : D === 'c' ? `<circle cx="16" cy="16" r="16" fill="#fff"/><g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${I[n]}</g>` : `<g transform="translate(3 3) scale(1.08)" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</g>`;
      return new Blockly.FieldImage('data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + body + '</svg>'), 30, 30, ''); };
    const def = (t, k, ico, f) => { Blockly.Blocks[t] = { init: function () { this.setStyle('k_' + k); const r = this.appendDummyInput(); if (ico) r.appendField(icon(ico, k)); f(this, r); const g = this.getSvgRoot && this.getSvgRoot(); g && g.classList.add('bk', 'k-' + k); } }; };
    const chain = b => { b.setPreviousStatement(true); b.setNextStatement(true); };
    def('p_start', 'start', 'play', (b, r) => { r.appendField('when tapped'); b.setNextStatement(true); });
    def('p_run', 'motor', 'cog', (b, r) => { r.appendField(new Port(CH), 'C').appendField(N(60, -100, 100, 5, '%', 1), 'P').appendField(N(2, .1, 90, .1, ' s'), 'D'); chain(b); });
    def('p_set', 'motor', 'rotate-cw', (b, r) => { r.appendField('keep').appendField(new Port(CH), 'C').appendField(N(60, -100, 100, 5, '%', 1), 'P'); chain(b); });
    def('p_stop', 'motor', 'square', (b, r) => { r.appendField('stop').appendField(new Drop([['all motors', '-1']].concat(CH)), 'C'); chain(b); });
    def('p_light', 'light', 'lightbulb', (b, r) => { r.appendField(new Port(LT), 'C').appendField(new Drop([['on', '0'], ['blink', '1'], ['pulse', '2'], ['off', '3']]), 'M').appendField(N(2, .1, 90, .1, ' s'), 'D'); chain(b); });
    def('p_wait', 'flow', 'timer', (b, r) => { r.appendField('wait').appendField(N(1, .1, 90, .1, ' s'), 'D'); chain(b); });
    def('p_rep', 'flow', 'repeat', (b, r) => { r.appendField('repeat').appendField(N(3, 1, 99, 1, '×'), 'N'); b.appendStatementInput('S'); chain(b); });
    def('p_all', 'flow', 'layers', (b, r) => { r.appendField('at the same time'); b.appendStatementInput('S'); chain(b); });
    def('p_runs', 'motor', 'cog', (b, r) => { r.appendField(new Port(CH), 'C').appendField(N(60, -100, 100, 5, '%', 1), 'P').appendField(N(2, .1, 90, .1, ' s'), 'D').appendField(new Drop([['soft', '1'], ['slow', '2']]), 'E'); chain(b); });
    def('p_grp', 'flow', 'arrow-down', (b, r) => { r.appendField('one by one'); b.appendStatementInput('S'); chain(b); });
    def('p_for', 'flow', 'infinity', (b, r) => { r.appendField('repeat until stopped'); b.appendStatementInput('S'); b.setPreviousStatement(true); });
    const iff = (t, e) => { Blockly.Blocks[t] = { init: function () { this.setStyle('k_flow'); this.appendValueInput('B').setCheck('Boolean').appendField(icon('git-branch', 'flow')).appendField('if'); this.appendStatementInput('S'); if (e) { this.appendDummyInput().appendField('else'); this.appendStatementInput('E'); } chain(this); const g = this.getSvgRoot && this.getSvgRoot(); g && g.classList.add('bk', 'k-flow'); } }; }; iff('p_if', 0); iff('p_ife', 1);
    const sen = (t, ico, f) => def(t, 'sense', ico, (b, r) => { f(r); b.setOutput(true, 'Boolean'); });
    sen('p_tilt', 'smartphone', r => r.appendField('tilts').appendField(new Drop([['left', '0'], ['right', '1'], ['forward', '2'], ['back', '3']]), 'V'));
    sen('p_dist', 'ruler', r => r.appendField(new Drop([['D1', '3']]), 'C').appendField('closer than').appendField(N(10, 1, 25, 1, ' cm'), 'V'));
    sen('p_col', 'palette', r => r.appendField(new Drop([['D1', '3']]), 'C').appendField('sees').appendField(new Drop([['Red', '9'], ['Blue', '3'], ['Green', '6'], ['Yellow', '7']]), 'V'));
    const land = innerWidth > innerHeight;
    const theme = Blockly.Theme.defineTheme('mk6t' + D, { base: Blockly.Themes.Zelos, blockStyles: S, startHats: false, fontStyle: { family: '"IBM Plex Sans",sans-serif', weight: D === 'c' ? '700' : '600', size: 12.5 },
      componentStyles: { workspaceBackgroundColour: '#10141a', toolboxBackgroundColour: '#171b22', flyoutBackgroundColour: '#161b22', flyoutOpacity: 1, scrollbarColour: '#4a5363' } });
    const cats = [['Start', 'start', 'play', ['p_start']], ['Motors', 'motor', 'cog', D === 'c' ? ['p_run', 'p_runs', 'p_set', 'p_stop'] : ['p_run', 'p_set', 'p_stop']], ['Lights', 'light', 'lightbulb', ['p_light']], ['Flow', 'flow', 'repeat', ['p_wait', 'p_rep', 'p_for', 'p_all', 'p_grp', 'p_if', 'p_ife']], ['Sensors', 'sense', 'smartphone', ['p_tilt', 'p_dist', 'p_col']]];
    const el = document.createElement('div'); el.className = 'pg ds ds-' + D + (o.run ? ' on' : '') + (land ? ' land' : '');
    el.innerHTML = '<div class="pg-top"><button class="pg-ib">' + ic(I, 'arrow-left') + '</button><div class="pg-nm"><span>' + (o.prog === 'wall' ? 'Stop at wall' : o.prog === 'soft' ? 'Lift while driving' : 'Dig and dump') + '</span></div>' + (o.run ? '' : '<button class="pg-ib">' + ic(I, 'undo-2') + '</button><button class="pg-ib">' + ic(I, 'redo-2') + '</button>') +
      (land ? '<span class="pg-ti">' + (o.run ? '<b>Running</b> · C1 Arm, repeat 2 of 3' : 'Takes 14.5 s') + '</span>' : '') + '<button class="pg-run' + (o.run ? ' stop' : '') + '">' + ic(I, o.run ? 'square' : 'play') + (o.run ? 'Stop' : 'Play') + '</button></div><div class="pg-ws"></div><div class="pg-foot">' + (o.run ? ic(I, 'square') + '<span><b>Running</b> · C1 Arm, repeat 2 of 3</span>' : ic(I, 'clock') + '<span>' + (o.prog === 'wall' ? 'Runs until you tap Stop' : o.prog === 'soft' ? 'Takes 4 s' : 'Takes 14.5 s') + '</span>') + '</div>';
    document.body.appendChild(el); Blockly.Scrollbar.scrollbarThickness = 7;
    const ws = Blockly.inject(el.querySelector('.pg-ws'), { renderer: 'mk6' + D, theme, media, sounds: false, horizontalLayout: !land, toolboxPosition: land ? 'start' : 'end', trashcan: false, grid: D === 'b' ? { spacing: 28, length: 2, colour: '#27303c', snap: false } : undefined,
      move: { scrollbars: true, drag: true, wheel: false }, zoom: { pinch: true, controls: false, startScale: innerWidth < 340 ? (D === 'a' ? .72 : .8) : land ? .8 : .86, minScale: .4, maxScale: 1.6 }, toolbox: { kind: 'categoryToolbox', contents: cats.map(c => ({ kind: 'category', name: c[0], colour: H[c[1]], contents: c[3].map(t => ({ kind: 'block', type: t })) })) } });
    // the paint: gradients in block units, so a tall block keeps its shine on the first row only
    const df = ws.getParentSvg().querySelector('defs'); const mix = (c, k, p) => { const h = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16)), a = h(c), b = h(k); return 'rgb(' + a.map((v, i) => Math.round(v * p + b[i] * (1 - p))).join(',') + ')'; };
    const st = document.createElement('style'); let css = '', gr = '';
    Object.keys(H).forEach(k => { const c = H[k], id = 'g' + D + k; const G = (x2, y2, s) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${x2}" y2="${y2}">${s.map(q => `<stop offset="${q[0]}" stop-color="${q[1]}"/>`).join('')}</linearGradient>`;
      if (D === 'a') gr += G(140, 0, [[0, c], [.043, c], [.044, mix(c, '#1d232c', .42)], [.16, mix(c, '#1f252f', .16)], [1, '#232a35']]);
      if (D === 'b') gr += G(0, 56, [[0, mix(c, '#10141a', .34)], [1, mix(c, '#10141a', .17)]]);
      if (D === 'c') gr += G(0, 56, [[0, mix(c, '#ffffff', .72)], [.07, mix(c, '#ffffff', .86)], [.5, c], [1, mix(c, '#000000', .8)]]);
      const sk = D === 'a' ? '#59616f' : D === 'b' ? c : mix(c, '#000000', .5);
      css += `.ds-${D} .k-${k}>.blocklyPath{fill:url(#${id})!important;stroke:${sk}!important;stroke-width:${D === 'b' ? 2.2 : 1.4}px!important;${D === 'c' ? `filter:drop-shadow(0 3px 0 ${mix(c, '#000000', .38)})` : ''}}`; });
    df.insertAdjacentHTML('beforeend', gr); st.textContent = css; document.head.appendChild(st);
    const cp = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); cp.setAttribute('style', 'position:absolute;width:0;height:0'); cp.innerHTML = '<defs>' + gr + '</defs>'; el.appendChild(cp);
    el.querySelectorAll('.blocklyToolboxCategory').forEach((r, i) => { const h = r.querySelector('.blocklyToolboxCategoryIcon,.blocklyTreeIcon'); const d = document.createElement('span'); d.className = 'pgc'; d.style.setProperty('--c', H[cats[i][1]]); d.innerHTML = ic(I, cats[i][2]); if (h) h.replaceWith(d); else r.prepend(d); });
    const mk = (t, f, s) => { const j = { type: t, fields: f || {} }; if (s) j.inputs = s; return j; }, link = a => { for (let i = a.length - 2; i >= 0; i--) a[i].next = { block: a[i + 1] }; return a[0]; };
    const js = x => x.t === 'wait' ? mk('p_wait', { D: x.d }) : x.t === 'run' ? (x.c === 5 ? mk('p_light', { C: '5', M: String(x.m), D: x.d }) : mk('p_run', { C: String(x.c), P: x.p, D: x.d })) : x.t === 'rep' ? mk('p_rep', { N: x.n }, { S: { block: link(x.s.map(js)) } }) : mk('p_all', {}, { S: { block: link(x.s.map(js)) } });
    const wall = [mk('p_start'), mk('p_for', {}, { S: { block: mk('p_ife', {}, { B: { block: mk('p_dist', { C: '3', V: 10 }) }, S: { block: link([mk('p_stop', { C: '-1' }), mk('p_wait', { D: 1 })]) }, E: { block: link([mk('p_set', { C: '0', P: 60 }), mk('p_set', { C: '1', P: 60 })]) } }) } })];
    const soft = [mk('p_start'), mk('p_all', {}, { S: { block: link([mk('p_runs', { C: '0', P: 60, D: 4, E: '1' }), mk('p_grp', {}, { S: { block: link([mk('p_wait', { D: 1 }), mk('p_run', { C: '2', P: 40, D: 2 })]) } })]) } }), mk('p_stop', { C: '-1' })];
    const top = o.prog === 'wall' ? wall : o.prog === 'soft' ? soft : [mk('p_start')].concat(BK.convert(TK).map(js), [mk('p_stop', { C: '-1' })]);
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [Object.assign(link(top), { x: 10, y: 10 })] } }, ws); ws.scroll(D === 'c' ? 4 : 4, 4);
    if (o.run) { const b = ws.getAllBlocks(true).filter(b => b.type === 'p_run' && b.getFieldValue('C') === '2')[0]; b.getSvgRoot().classList.add('ds-now'); }
    if (o.cat != null) ws.getToolbox().selectItemByPosition(o.cat);
    const q = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
    const f = ws.getAllBlocks().filter(b => /^p_(run|set)$/.test(b.type)).slice(-1)[0];
    const cc = ws.getRenderer().getConstants(); return { top: cc.TOP_ROW_MIN_HEIGHT, bot: cc.BOTTOM_ROW_MIN_HEIGHT, fh: f.getField('P').getSize().height, bh: f.height, prog: q(ws.getTopBlocks()[0].getSvgRoot()), ws: q(el.querySelector('.pg-ws')), row: q(f.getSvgRoot().querySelector('.blocklyPath')), fields: ['C', 'P'].map(n => q(f.getField(n).getSvgRoot())) };
  };
})();

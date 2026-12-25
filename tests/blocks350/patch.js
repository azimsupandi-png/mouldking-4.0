// Sketches only (Azim: "Apa lagi yg boleh ditambah? ... dalam block scratch"). Writes a copy of the app with extra blocks
// drawn by the app's own editor code. The app's files are not changed and nothing runs these blocks.
const fs = require('fs'), path = require('path'); const A = path.resolve(__dirname, '../../app/src/main/assets'), T = path.join(__dirname, 'app');
fs.rmSync(T, { recursive: true, force: true }); fs.cpSync(A, T, { recursive: true });
let s = fs.readFileSync(path.join(T, 'app.js'), 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw Error('anchor ' + a.slice(0, 60)); s = s.replace(a, () => b); };
const ico = {
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  pointer: '<path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  trend: '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>', zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>' };
rep("    'clock':'<circle", Object.keys(ico).map(k => '    ' + JSON.stringify(k) + ':' + JSON.stringify(ico[k]) + ',\n').join('') + "    'clock':'<circle");
rep("['p_start']]", "['p_start'].concat(SK?['p_when']:[])]"); rep("['p_run','p_runs','p_set','p_stop']]", "(SK?['p_drive']:[]).concat(['p_run','p_runs','p_set','p_stop'],SK?['p_ramp','p_turn']:[])]");
rep("['p_wait','p_rep',", "(SK?['p_wait','p_until','p_tap','p_prog']:['p_wait']).concat(['p_rep',"); rep("'p_if','p_ife']]", "'p_if','p_ife'])]");
rep("  var PGCAT=[[", "  var SK=/sk=1/.test(location.search);\n  var PGCAT=[[");
rep("    [['p_if',0],['p_ife',1]]", `
    class Txt extends B.FieldTextInput{initView(){super.initView();cls(this,'fv')}}
    var pct=function(){return P()},two=[['A1 + B1','a'],['C1 + D1','c'],['A2 + B2','b']];
    def('p_drive','motor','car',function(b,r){r.appendField(drop(two,'Which joystick'),'J').appendField(drop([['forward','0'],['back','1'],['turn left','2'],['turn right','3']],'Drive'),'M').appendField(P(1),'P').appendField(D(),'D');chain(b)});
    def('p_ramp','motor','trend',function(b,r){r.appendField(ch(pgeMot),'C').appendField(P(),'P').appendField('to').appendField(P(),'Q').appendField(D(),'D');chain(b)});
    def('p_turn','motor','rotate-cw',function(b,r){r.appendField('turn').appendField(ch(pgeMot),'C').appendField(new Num(90,-3600,3600,1,'\\u00b0',{t:'Turn',a:-360,b:360,s:5,c:[45,90,180,360]}),'V').appendField(P(1),'P');chain(b)});
    def('p_tap','flow','pointer',function(b,r){r.appendField('wait for tap').appendField(new Txt('Load the bricks'),'T');chain(b)});
    def('p_prog','flow','puzzle',function(b,r){r.appendField('run').appendField(drop([['Dig and dump','0'],['Load the truck','1'],['Park','2']],'Program'),'Q');chain(b)});
    B.Blocks.p_until={init:function(){this.setStyle('k_flow');this.appendValueInput('B').setCheck('Boolean').appendField(icon('hourglass','flow')).appendField('wait until');chain(this);paint(this,'flow')}};
    B.Blocks.p_when={init:function(){this.setStyle('k_start');this.appendValueInput('B').setCheck('Boolean').appendField(icon('zap','start')).appendField('when');this.setNextStatement(true);paint(this,'start')}};
    [['p_if',0],['p_ife',1]]`);
rep("B.serialization.workspaces.load(pgeJson(pg),ws,", "B.serialization.workspaces.load(window.__sk||pgeJson(pg),ws,");
fs.writeFileSync(path.join(T, 'app.js'), s); console.log('patched');

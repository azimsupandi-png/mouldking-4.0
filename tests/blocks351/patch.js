// Sketches only (Azim: "Ada cadangan lagi untuk scratch?"). Writes a copy of the app with extra blocks drawn by the app's
// own editor code. The app's files are not changed and nothing runs these blocks.
const fs = require('fs'), path = require('path'); const A = path.resolve(__dirname, '../../app/src/main/assets'), T = path.join(__dirname, 'app');
fs.rmSync(T, { recursive: true, force: true }); fs.cpSync(A, T, { recursive: true });
let s = fs.readFileSync(path.join(T, 'app.js'), 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw Error('anchor ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("    'clock':'<circle", `    'hash':'<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="m16 3-2 18"/>',\n    'clock':'<circle`);
rep("'p_prog','p_rep','p_for'", "'p_prog','p_rep','p_ru','p_for'"); rep("'p_if','p_ife']]", "'p_if','p_ife','p_if2','p_cadd','p_cset']]"); rep("['p_tilt','p_dist','p_col']]", "['p_tilt','p_dist','p_col','p_cnt']]");
rep("    [['p_if',0],['p_ife',1]]", `
    var CN=function(v,t){return new Num(v,0,999,1,'',{t:t||'Count',a:0,b:20,s:1,c:[1,3,5,10]})};
    B.Blocks.p_ru={init:function(){this.setStyle('k_flow');this.appendDummyInput().appendField(icon('repeat','flow')).appendField('repeat');this.appendStatementInput('S');this.appendValueInput('B').setCheck('Boolean').appendField('until');chain(this);paint(this,'flow')}};
    B.Blocks.p_if2={init:function(){this.setStyle('k_flow');this.setInputsInline(false);this.appendValueInput('B').setCheck('Boolean').appendField(icon('git-branch','flow')).appendField('if');this.appendEndRowInput&&this.appendEndRowInput();
      this.appendValueInput('C').setCheck('Boolean').appendField(drop([['and','0'],['or','1']],'Both or either'),'O');this.appendStatementInput('S');chain(this);paint(this,'flow')}};
    def('p_cadd','flow','hash',function(b,r){r.appendField('count').appendField(drop([['+1','0'],['\\u22121','1']],'Count'),'O');chain(b)});
    def('p_cset','flow','hash',function(b,r){r.appendField('set count to').appendField(CN(0),'V');chain(b)});
    [['p_if',0],['p_ife',1]]`);
rep("    var S={};Object.keys(PGK)", `    sen('p_cnt','hash',function(r){r.appendField('count reaches').appendField(CN(5),'V')});
    sen('p_dist2','ruler',function(r){r.appendField(ch(pgeSen,'Sensor port'),'C').appendField(drop([['under','0'],['over','1']],'Distance'),'O').appendField(new Num(10,1,25,1,' cm',{t:'Distance',a:1,b:25,s:1,c:[5,10,15,20]}),'V')});
    def('p_ex','start','play',function(b,r){r.appendField(drop([['Blank program','0'],['Drive and stop at a wall','1'],['Patrol back and forth','2'],['Lift, wait, lower','3'],['Tilt left to raise the arm','4'],['Count 5 laps','5']],'New program'),'E')});
    var S={};Object.keys(PGK)`);
rep("B.serialization.workspaces.load(pgeJson(pg),ws,", "B.serialization.workspaces.load(window.__sk||pgeJson(pg),ws,");
fs.writeFileSync(path.join(T, 'app.js'), s); console.log('patched');

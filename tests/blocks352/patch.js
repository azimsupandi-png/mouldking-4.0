// Sketches only (Azim: "Cadangan scratch", after 351). Writes a copy of the app with extra blocks drawn by the app's
// own editor code. The app's files are not changed and nothing runs these blocks.
const fs = require('fs'), path = require('path'); const A = path.resolve(__dirname, '../../app/src/main/assets'), T = path.join(__dirname, 'app');
fs.rmSync(T, { recursive: true, force: true }); fs.cpSync(A, T, { recursive: true });
let s = fs.readFileSync(path.join(T, 'app.js'), 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw Error('anchor ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("    'clock':'<circle", `    'flag':'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',\n    'dice':'<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',\n    'lock':'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',\n    'clock':'<circle`);
rep("    [['p_if',0],['p_ife',1]]", `
    B.Blocks.p_untl={init:function(){this.setStyle('k_flow');this.setInputsInline(false);this.appendValueInput('B').setCheck('Boolean').appendField(icon('hourglass','flow')).appendField('until');this.appendDummyInput().appendField('or after').appendField(D(5),'D');chain(this);paint(this,'flow')}};
    def('p_end','flow','flag',function(b,r){r.appendField('end the program');b.setPreviousStatement(true)});
    def('p_wrnd','flow','dice',function(b,r){r.appendField('wait').appendField(D(1),'D').appendField('to').appendField(D(4),'E');chain(b)});
    B.Blocks.p_fol={init:function(){this.setStyle('k_motor');this.appendDummyInput().appendField(icon('smartphone','motor')).appendField(ch(pgeMot),'C').appendField('follows the phone');this.appendDummyInput().appendField('tilt').appendField(drop([['left/right','0'],['forward/back','1']],'Phone tilt'),'A').appendField('up to').appendField(PP(),'P');this.setInputsInline(false);chain(this);paint(this,'motor')}};
    [['p_if',0],['p_ife',1]]`);
rep("    var S={};Object.keys(PGK)", `    sen('p_stk','lock',function(r){r.appendField(ch(pgeMot),'C').appendField('is stuck')});
    var S={};Object.keys(PGK)`);
rep("B.serialization.workspaces.load(pgeJson(pg),ws,", "B.serialization.workspaces.load(window.__sk||pgeJson(pg),ws,");
fs.writeFileSync(path.join(T, 'app.js'), s); console.log('patched');

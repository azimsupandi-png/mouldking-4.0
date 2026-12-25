// Sketches only (Azim: "Beri cadangan baru scratch", after 353). Writes a copy of the app with extra blocks drawn by the app's
// own editor code. The app's files are not changed and nothing runs these blocks.
const fs = require('fs'), path = require('path'); const A = path.resolve(__dirname, '../../app/src/main/assets'), T = path.join(__dirname, 'app');
fs.rmSync(T, { recursive: true, force: true }); fs.cpSync(A, T, { recursive: true });
let s = fs.readFileSync(path.join(T, 'app.js'), 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw Error('anchor ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("    'clock':'<circle", `    'step':'<path d="M6 4v16"/><path d="M10 5.5v13a1 1 0 0 0 1.5.86l9-6.5a1 1 0 0 0 0-1.72l-9-6.5a1 1 0 0 0-1.5.86z"/>',\n    'note':'<path d="M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/><path d="M15 3v5a1 1 0 0 0 1 1h5"/>',\n    'chev':'<path d="m9 18 6-6-6-6"/>',\n    'servo':'<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/><circle cx="12" cy="18" r="1.6"/>',\n    'lean':'<path d="M3 20h18"/><path d="m5 16 11-7 3 5-11 5z"/>',\n    'clock':'<circle`);
rep("start:'#b98a00',motor", "note:'#5b6473',start:'#b98a00',motor");
rep("    [['p_if',0],['p_ife',1]]", `
    window.__pgi=PGI;window.__pgk=PGK;
    B.Blocks.p_note={init:function(){this.setStyle('k_note');this.appendDummyInput().appendField(icon('note','note')).appendField(new Txt('Note'),'T');chain(this);paint(this,'note')}};
    [['p_fold','repeat'],['p_foldi','git-branch']].forEach(function(q){def(q[0],'flow',q[1],function(b,r){r.appendField(new B.FieldLabel(''),'T').appendField(new B.FieldLabel(''),'N').appendField(icon('chev','flow'));chain(b)})});
    def('p_servo','motor','servo',function(b,r){r.appendField('servo').appendField(ch(pgeMot),'C').appendField('to').appendField(new Num(45,-90,90,1,'\\u00b0',{t:'Servo position',a:-90,b:90,s:5,c:[-90,-45,0,45,90]}),'V');chain(b)});
    [['p_if',0],['p_ife',1]]`);
rep("    var S={};Object.keys(PGK)", `    sen('p_lean','lean',function(r){r.appendField('model leans').appendField(drop([['left','0'],['right','1'],['forward','2'],['back','3'],['any way','4']],'Model leans'),'V')});
    var S={};Object.keys(PGK)`);
rep("B.serialization.workspaces.load(pgeJson(pg),ws,", "B.serialization.workspaces.load(window.__sk||pgeJson(pg),ws,");
fs.writeFileSync(path.join(T, 'app.js'), s); console.log('patched');

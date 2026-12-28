// Build 363 as it is (nothing drawn on top), same sizes and model as the sketches of look.js.

const fs0 = require('fs'), path0 = require('path'); const src = fs0.readFileSync(path0.join(__dirname, '../ideas357/sketch.js'), 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
let code = src.slice(0, a) + fs0.readFileSync(path0.join(__dirname, 'real-scenes.js'), 'utf8') + src.slice(b);
code = code.replace("ONLY.includes(n[0])", "ONLY.includes(n.split('-')[0])").replace("if (/now/.test(n) && !/^oppo/.test(z)) continue;", "if (P[n].z && !P[n].z.includes(z)) continue;")
  .replace("e.scrollWidth > e.clientWidth + 2)", "e.scrollWidth > e.clientWidth + 2) || document.documentElement.scrollWidth > W + 1").replace("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'.sk-b,.sk-s,.sk-tag,.sk-row,[data-chk]'");
code = code.replace('redmiL: [873, 393]', 'redmiL: [873, 393], narrowL: [690, 310]');
const m = new module.constructor(path0.join(__dirname, '../ideas357/sketch.js'), module); m.filename = path0.join(__dirname, 'gen.js'); m.paths = module.paths; m._compile(code, m.filename);

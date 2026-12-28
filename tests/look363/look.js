// Sketches only (Azim: "Beri saya cadangan baru dari segi rupa app", after 362). The real app opens as it is; each look is put on it in the browser only. No app file is changed.
// The page, seed and helpers are the ones of tests/ideas357/sketch.js; the scenes are in scenes.js.
const fs0 = require('fs'), path0 = require('path'); const src = fs0.readFileSync(path0.join(__dirname, '../ideas357/sketch.js'), 'utf8');
const a = src.indexOf('// 1 fix a channel on the spot'), b = src.indexOf('(async () => {');
let code = src.slice(0, a) + fs0.readFileSync(path0.join(__dirname, 'scenes.js'), 'utf8') + src.slice(b);
code = code.replace("ONLY.includes(n[0])", "ONLY.includes(n.split('-')[0])").replace("if (/now/.test(n) && !/^oppo/.test(z)) continue;", "if (P[n].z && !P[n].z.includes(z)) continue;")
  .replace("e.scrollWidth > e.clientWidth + 2)", "e.scrollWidth > e.clientWidth + 2) || document.documentElement.scrollWidth > W + 1").replace("'.sk-b,.sk-s,.sk-tag,.sk-row,.pge-run'", "'.sk-b,.sk-s,.sk-tag,.sk-row,[data-chk]'");
const m = new module.constructor(path0.join(__dirname, '../ideas357/sketch.js'), module); m.filename = path0.join(__dirname, 'gen.js'); m.paths = module.paths; m._compile(code, m.filename);

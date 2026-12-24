// Azim's board from his Dec 24 photos (shared by the build 342-344 scripts)
const G = { // landscape grid 48 x 24 (g), upright grid 24 x 48 (gp)
  a: [[0, 0, 12, 6], [12, 26, 12, 6]], b: [[12, 0, 12, 12], [12, 14, 12, 12]], d: [[24, 0, 12, 12], [0, 14, 12, 12]], c: [[36, 0, 12, 6], [0, 26, 12, 6]],
  ab: [[0, 6, 12, 18], [0, 0, 12, 14]], e: [[12, 12, 12, 12], [0, 32, 12, 12]], f: [[24, 12, 12, 12], [12, 32, 12, 12]], cd: [[36, 6, 12, 18], [12, 0, 12, 14]] };
const W_ = (o, k) => Object.assign(o, { g: G[k][0], gp: G[k][1] });
const B = [
  W_({ k: 'i', c: 0, hz: 1, w: 1, lbl: 'Left wheel' }, 'a'), W_({ k: 'f', c: 1, w: 1, lbl: 'Right wheel' }, 'b'),
  W_({ k: 'f', c: 3, w: 1, lbl: 'Scoop' }, 'd'), W_({ k: 'i', c: 2, hz: 1, w: 1, lbl: 'Arm' }, 'c'),
  W_({ k: 'xy', c: 0, d: 1, w: 1, sw: 1, lbl: 'Left wheel / Right wheel' }, 'ab'), W_({ k: 'n', c: 4, w: 1, lbl: 'Winch' }, 'e'),
  W_({ k: 'n', c: 5, w: 1, lbl: 'Lights' }, 'f'), W_({ k: 'xy', c: 2, d: 3, w: 1, sw: 1, lbl: 'Arm / Scoop' }, 'cd')];
const SEED = "localStorage.setItem('mk6v2'," + JSON.stringify(JSON.stringify({ active: 'm1', profiles: [{ id: 'm1', name: 'My board',
  cfg: { layout: 'board', hubs: [0, 1, 2], hubT: [6, 4, 6], board: B, dgv: 2 } }], prefs: { seen: true } })) + ");";
module.exports = { SEED, B };

const O = ['oppo'], pgs = ['home', 'models', 'settings', 'd-seq', 'h-hubs', 'h-wire', 'm-ch', 'm-pad', 'medit', 'tpl', 'safety', 'h-diag', 's-disp', 'backup', 'h-prob', 'h-cal', 'h-bud', 'h-help', 's-abt', 'd-qa', 's-bat', 'd-rec', 'h-wck'];
pgs.forEach(g => { P['a-' + g] = { z: O, act: go(g) }; });
P['a-homeoff'] = { z: O, off: 1, act: go('home') };
P['a-homemi'] = { z: O, mi: 1, act: go('home') };
P['a-drive'] = { z: ['oppo', 'oppoL'], act: wt(10) };
P['a-driveoff'] = { z: O, off: 1, act: wt(10) };
P['a-prog'] = { z: ['oppo', 'oppoL'], act: editor };
P['a-sheet'] = { z: O, act: seqf(go('d-seq'), ev(() => document.getElementById('seqNew').click())) };

"""Proves the publish gate: puts old bugs of MK6 Console back into this copy of the app, so that a trial run has to refuse it.
  python3 tests/gate_faults.py lock scroll      or: all, 367 (build 367 as it was, against 366), promise
In GitHub: Actions > Publish gate and pre-release > trial on, fault = one of these. A run with a fault never publishes. Never commit the result."""
import os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); H = 'app/src/main/assets/index.html'; J = 'app/src/main/js/'


def sub(p, a, b):
    s = open(p, encoding='utf-8').read(); assert s.count(a) == 1, '%s: %d times %r' % (p, s.count(a), a[:60]); open(p, 'w', encoding='utf-8').write(s.replace(a, b))
def css(rule): s = open(H, encoding='utf-8').read(); i = s.rindex('</style>'); open(H, 'w', encoding='utf-8').write(s[:i] + '\n' + rule + '\n' + s[i:])


F = {  # name: (what comes back, which result has to refuse it, how)
 'lock': ('341: the invisible touch area of Lock covers the sideways bar', 't_bug342_lock', lambda: css('html body #dbLock{position:static!important}html body #dbLock::after{content:"";position:absolute;inset:0}')),
 'scroll': ('344: scrolling vibrates', 't_bug345_scroll', lambda: sub(J + '08-hub-tools.js', "id:e.pointerId,sy:scrollY,t:Date.now()};\n", "id:e.pointerId,sy:scrollY,t:Date.now()};if(TAPD) feedback('tap');\n")),
 'boxes': ('348: the settings of a block close again at once', 't_b349_boxes', lambda: sub(J + '03b-programs.js', "function pgeOwn(){", "function pgeOwn(){return;")),
 'turn': ('357: turning the phone puts a control set to Stay back at 0', 't_b358', lambda: sub(J + '04-dashboard-widgets.js', "function bdKept(it){", "function bdKept(it){return null;")),
 'cut': ('363: the lowest widgets are cut off sideways when a hub joins', 't_b364_side', lambda: sub(J + '04-dashboard-widgets.js', "function again(){", "function again(){return;")),
 'hold': ('366: the sideways board takes the place of Tilt steering', 't_b367_rot, turn', lambda: sub(J + '03-sticks-settings-link.js', "NB.orient(w?'tall':'auto')", "NB.orient('auto')")),
 'rings': ('367: with Animations Off, My models has its old cards', 't_bug368_rings, compare', lambda: css(':root[data-anim=off] #mList .v2-mcard{background-image:none!important;box-shadow:none!important}')),
 # what the explorer has to find by itself: nobody wrote it a test for these
 'tour': ('394: the third card of the guided tour lies above the screen', 't_bug396_tour, explore (EDGE)', lambda: sub(J + '09-extras.js', "card.style.bottom='auto';card.style.top=Math.max(12,Math.min(mx,y))+'px';", "var bl=r.top+r.height/2<innerHeight/2;card.style.top=bl?Math.min(mx,dn)+'px':'auto';card.style.bottom=bl?'auto':Math.max(12,innerHeight-r.top+18)+'px';")),
 'pill': ('394: one tap on the status at the top ends the link', 't_bug396_link, explore (STOP)', lambda: sub(J + '06-screens.js', "if(S.connected&&RH()&&window.mk6Quick){window.mk6Quick();return}v2Conn()", "v2Conn()")),
}


def promise():
    """a feature goes, and with it its test, its bug and its line in What's new: everything that would have told"""
    s = open('tests/ui/test_ui.py', encoding='utf-8').read(); s = s.replace(' t_b357_pause,', ''); s = re.sub(r'\nasync def t_b357_pause\(b\):\n(?:[ \t].*\n|\n)+', '\n', s); open('tests/ui/test_ui.py', 'w', encoding='utf-8').write(s)
    css('.pgt-pa{display:none!important}')
    p = J + '09-extras.js'; s = open(p, encoding='utf-8').read(); n = re.sub(r'\["new","Programs can pause and go on[^]]*\],', '', s, count=1); assert n != s; open(p, 'w', encoding='utf-8').write(n)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['367']:
        subprocess.check_call(['git', 'checkout', '-q', 'pre-367-r188', '--', 'app', 'BUILD']); import json; sys.path.insert(0, 'tools'); import gate
        it = [dict(news=t, yes='proof run: build 367 as it was', bug='366-turn') for _, k, t in gate.new_items(gate.changes(open(J + '09-extras.js', encoding='utf-8').read()), 366)]
        json.dump({'build': 367, 'items': it}, open('release/plan.json', 'w')); sys.exit()
    if a == ['promise']: promise()
    else:
        for x in (F if a == ['all'] else a): print('put back:', F[x][0], '| to be refused by', F[x][1]); F[x][2]()
    subprocess.check_call([sys.executable, 'tools/join_js.py'])

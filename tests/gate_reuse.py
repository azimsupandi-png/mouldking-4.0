"""Proves that the publish gate uses a passed check again only on exactly the same thing (tools/reuse.py). About 15 seconds; runs before every publish.
  python3 tests/gate_reuse.py"""
import contextlib, datetime, io, json, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); sys.path.insert(0, 'tools')
import gate, reuse as R
bad = []; n = 0
def eq(what, got, want):
    global n; n += 1
    if got != want: bad.append(what); print('FAIL %s\n     got    %s\n     wanted %s' % (what, got, want))


# 1 a change makes exactly the checks run again that it can touch
D = tempfile.mkdtemp(); gate.sh('git', 'worktree', 'add', '--detach', D, 'HEAD')
for f in gate.sh('git', 'ls-files', '-m', '-o', '--exclude-standard').stdout.split():  # as it stands here, committed or not
    if os.path.exists(f): os.makedirs(os.path.dirname(D + '/' + f) or D, exist_ok=True); open(D + '/' + f, 'wb').write(open(f, 'rb').read())
gate.sh('git', '-C', D, 'add', '-A', '-N')
def keys():
    r = subprocess.run([sys.executable, 'tools/reuse.py', 'keys'], cwd=D, capture_output=True, text=True); assert r.returncode == 0, r.stderr[-500:]; return dict(l.split() for l in r.stdout.splitlines())
def edit(p, f): s = open(D + '/' + p, encoding='utf-8').read(); t = f(s); assert t != s, p; open(D + '/' + p, 'w', encoding='utf-8').write(t); return s
def looks(m): return lambda s: json.dumps(dict(json.loads(s), looks=json.loads(s).get('looks', []) + [{'match': m, 'news': 'x'}]))
def into(name, line): return lambda s: s.replace('\ndef %s(' % name, '\n%s\ndef %s(' % (line, name), 1) if name == 'result' else s.replace(line, line + ' ', 1)
K0 = keys(); eq('nothing changed', keys(), K0); ALL = set(R.ALL); G = {'ui': set(R.UI), 'cmp': set(R.CMP), 'aud': set(R.AUD), 'tests': set(R.TESTS)}
for what, p, f, want in [
    ('one letter of the app', 'app/src/main/js/09-extras.js', lambda s: s + ' ', ALL), ('the Java of the app', 'app/src/main/AndroidManifest.xml', lambda s: s + ' ', ALL), ('the number in BUILD', 'BUILD', lambda s: str(int(s) + 1), ALL),
    ('the steps of the workflow', '.github/workflows/pre-release.yml', lambda s: s + '#\n', ALL), ('the rules of reuse itself', 'tools/reuse.py', lambda s: s + '#\n', ALL),
    ('a build turned down (366), so another one to measure against', 'release/rejected.json', lambda s: json.dumps(dict(json.loads(s), **{str(gate.base()[0]): 'x'})), ALL),
    ('compare.py', 'tests/ui/compare.py', lambda s: s + '#\n', G['cmp']), ('the compare step of gate.py', 'tools/gate.py', lambda s: s.replace("env = dict(os.environ, PAR='4'", "env = dict(os.environ, PAR='3'"), G['cmp']),
    ('the drive step of gate.py (the last fix of 368)', 'tools/gate.py', lambda s: s.replace('v > 20 else', 'v > 30 else'), {'drive'}), ('what every step of gate.py uses', 'tools/gate.py', lambda s: s.replace("ok=bool(good)", "ok=True"), ALL),
    ('an allowed look', 'release/plan.json', looks('LOOK home | x'), G['cmp']), ('an allowed drive', 'release/plan.json', looks('DRIVE | x'), {'drive'}), ('an allowed page fault', 'release/plan.json', looks('AUDIT | x'), G['aud']),
    ('a retired test', 'release/plan.json', lambda s: json.dumps(dict(json.loads(s), retired=[{'match': 'test t_x', 'yes': 'x' * 12}])), {'oldtests'}),
    ('a bug of this build', 'release/bugs.json', lambda s: json.dumps(json.loads(s) + [{'id': 'x', 'fixed': gate.build(), 'tests': ['t_x']}]), {'bugproof', 'turn', 'backup'}),
    ('a UI test', 'tests/ui/test_ui.py', lambda s: s.replace('\nasync def t_', '\n#\nasync def t_', 1).replace('async def t_b368_centre(b):\n', 'async def t_b368_centre(b):\n    pass\n'), None), ('the emulator drive', 'tests/emu/use368.py', lambda s: s + '#\n', {'drive'}),
    ('the hub protocol tests', 'tests/jvm/run.sh', lambda s: s + '#\n', {'jvm'}), ('the guide', 'CLAUDE.md', lambda s: s + 'x', set())]:
    old = edit(p, f); k = keys(); open(D + '/' + p, 'w', encoding='utf-8').write(old); got = {c for c in ALL if k[c] != K0[c]}
    if want is None: eq(what + ': at least the UI tests', G['tests'] <= got, True)
    else: eq(what, sorted(got), sorted(want))
open(D + '/tests/ui/new_helper.py', 'w').write('1'); gate.sh('git', '-C', D, 'add', '-A'); k = keys(); eq('a file nobody listed counts for everything', {c for c in ALL if k[c] != K0[c]}, ALL)
gate.sh('git', 'worktree', 'remove', '--force', D)

# 2 which results count
K = {c: 'k-' + c for c in ALL}; K['app'] = 'a'; NOW = datetime.datetime(2026, 12, 29, tzinfo=datetime.timezone.utc); JOBS = {'%s (%s)' % (g, j): 'success' for g in R.JOBS for j in R.JOBS[g]}
def run(i, ok=True, sha='S', keys={}, res={}, drop=(), **m): return dict({'id': i, 'status': 'completed', 'conclusion': 'failure', 'created_at': '2026-12-28T20:00:00Z', 'jobs': dict(JOBS), 'keys': dict(K, **keys)}, **m), {c: dict({'name': c, 'ok': ok, 'apk': sha, 'key': dict(K, **keys)[c]}, **res) for c in ALL if c not in drop}
def pick(*rs): return set(R.choose(K, [r for r, _ in rs], 'S', NOW, lambda r: {x['id']: y for x, y in rs}[r['id']]))
eq('a good run on the same thing', pick(run(1)), ALL); eq('no earlier run', pick(), set())
eq('a cancelled run', pick(run(1, conclusion='cancelled')), set()); eq('a run still going', pick(run(1, status='in_progress', conclusion=None)), set()); eq('a run that timed out', pick(run(1, conclusion='timed_out')), set())
eq('another APK', pick(run(1, sha='T')), set()); eq('other app code', pick(run(1, keys={'app': 'b'})), set()); eq('a run with an old bug put back', pick(run(1, keys={'fault': 'all'})), set())
eq('another check code for one check', pick(run(1, keys={'drive': 'z'})), ALL - {'drive'}); eq('a result that does not carry the key it should', pick(run(1, res={'key': ''})), set()); eq('a result without a clear yes', pick(run(1, res={'ok': 1})), set())
eq('a result that is missing', pick(run(1, drop=['ui-3'])), ALL - {'ui-3'}); eq('a job that broke off after its result', pick(run(1, jobs=dict(JOBS, **{'check (ui 3)': 'failure'}))), ALL - {'ui-3'}); eq('a job that was cancelled', pick(run(1, jobs=dict(JOBS, **{'check (ui 3)': 'cancelled'}))), ALL - {'ui-3'})
eq('older than two days', pick(run(1, created_at='2026-12-26T20:00:00Z')), set()); eq('used again, but first passed more than two days ago', pick(run(1, res={'from': 9, 'at': '2026-12-26T20:00:00Z'})), set())
eq('failed later: the older pass is gone', pick(run(2, ok=False), run(1)), set()); eq('failed later in a cancelled run: gone too', pick(run(2, ok=False, conclusion='cancelled'), run(1)), set())
eq('crashed later without a result: gone too', pick(run(2, drop=ALL, jobs={j: 'failure' for j in JOBS}), run(1)), set()); eq('passed later: counts again', pick(run(2), run(1, ok=False)), ALL)
eq('used again by a run that did not have to run it', pick(run(2, res={'from': 1, 'at': '2026-12-28T20:00:00Z'}, jobs={}), run(1)), ALL)
# 3 the verdict works the keys out again by itself: what doesn't belong to this app and these checks refuses the build
k = R.keys(); os.environ['APK_SHA'] = 'S'; os.environ.pop('APK', None); os.environ.pop('GITHUB_STEP_SUMMARY', None)
import explore; ALLC = ['%s %s' % (f, c) for f, c, _ in explore.handlers(gate.ROOT, [])]
def says(change=None, **m):
    d = tempfile.mkdtemp(); json.dump(k, open(d + '/keys.json', 'w'))
    for c in gate.NEED:
        x = {'name': c, 'ok': True, 'apk': 'S', 'key': k.get(c, '')}
        if c.startswith('explore-'): x.update(reached=ALLC if c == 'explore-1' else [], silent=[], walks=[{'presses': 1, 'windows': explore.pages(gate.ROOT, [])}])
        if c == change: x.update(m)
        if not (c == change and m.get('lost')): json.dump(x, open(d + '/%s.json' % c, 'w'))
    with contextlib.redirect_stdout(io.StringIO()): return gate.verdict(d)
eq('verdict: everything right', says(), 0); eq('verdict: a control that no finger ever reached', says('explore-1', reached=ALLC[1:]), 0 if ALLC[0] in gate.told('controls') else 1); eq('verdict: a result of other check code', says('compare-3', key='old'), 1); eq('verdict: a result without a key', says('drive', key=''), 1)
eq('verdict: a result of another APK', says('ui-2', apk='T'), 1); eq('verdict: a result that is not there', says('turn', lost=1), 1); eq('verdict: a check that failed', says('jvm', ok=False), 1)
# 4 the drive on the emulator: a motor's power off a live sensor may be a little off, a wrong strength or way may not
def tilt(*was_now, name='upright'):
    o = []
    for v in was_now:
        f = tempfile.mktemp(); o.append(f); L = ['part %d | x' % i for i in range(9)] + ['Tilt drive %s, right side down | a=0%% b=0%% v=0%% s=0 up | a=%s%% b=%s%% v=0%% s=20 up' % ((name,) + tuple(v)), 'crash False']
        open(f, 'w').write('\n'.join('USE ' + l for l in L))
    with contextlib.redirect_stdout(io.StringIO()): return gate.drive(*o)
for what, now, want in [('61 next to 63', ('+63', '+63'), 0), ('the same', ('+61', '+61'), 0), ('the wrong way', ('-61', '-61'), 1), ('one motor the wrong way', ('+61', '-61'), 1), ('10 too weak', ('+51', '+51'), 1), ('8 too strong', ('+69', '+69'), 1), ('one motor weaker', ('+61', '+53'), 1), ('still', ('0', '0'), 1)]:
    eq('tilt drive, 61 before: ' + what, tilt(('+61', '+61'), now), want)
# 385: the first 0.3 s after the tilt page count only when the motor moves; everything after it counts as before
def held(rec, end='"now","side","drive","",[]'):
    o = []
    for f, r, e in (('/tmp/use-a1.txt', '[0.2,"side",0]', '"now","side","drive","",[]'), ('/tmp/use-c1.txt', rec, end)):
        o.append(f); L = ['part %d [[[0.1,"side",0]],"now","side","drive","",[]]' % i for i in range(6)] + ['then Drive, phone sideways and level, joystick held [[%s],%s]' % (r, e)]; open(f, 'w').write('\n'.join('USE ' + l for l in L))
    with contextlib.redirect_stdout(io.StringIO()): return gate.drive(*o)
for what, a, want in [('the same', ('[0.1,"side",0]',), 0), ('upright for 0.2 s first, motor still', ('[0.1,"up",0],[0.2,"side",0]',), 0), ('upright for 0.3 s first, motor still', ('[0.1,"up",0],[0.3,"side",0]',), 0),
    ('upright for 0.4 s', ('[0.1,"up",0],[0.4,"side",0]',), 1), ('upright all the time', ('[0.1,"up",0]',), 1), ('turned away again later', ('[0.1,"side",0],[2,"up",0],[3,"side",0]',), 1), ('two turns, the second later', ('[0.1,"up",0],[0.2,"side",0],[2,"up",0]',), 1),
    ('the motor moves in the first moment', ('[0.1,"up",40],[0.2,"side",0]',), 1), ('the motor moves after it', ('[0.1,"up",0],[0.2,"side",0],[1,"side",40]',), 1), ('the motor backwards after it', ('[0.1,"side",0],[1,"side",-40]',), 1),
    ('ends upright', ('[0.1,"side",0]', '"now","up","drive","",[]'), 1), ('ends on another page', ('[0.1,"side",0]', '"now","side","home","",[]'), 1), ('ends in E-Stop', ('[0.1,"side",0]', '"now","side","drive","estop",[]'), 1)]:
    eq('after the tilt page: ' + what, held(*a), want)
print('reuse: %d proofs, %d failed' % (n, len(bad))); sys.exit(1 if bad else 0)

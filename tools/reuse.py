#!/usr/bin/env python3
"""Which checks of the publish gate have passed already on exactly the same thing, so that they don't have to run a second time (release/README.md).

  python3 tools/reuse.py keys              the key of every check, for this copy of the repo
  python3 tools/reuse.py why COMMIT        which checks a change since that commit makes run again
  python3 tools/reuse.py find              in GitHub, before the checks: what can be used again; writes /tmp/reused and the lists of jobs to run

A key is a fingerprint of everything that can change the answer of a check: the app with its build number, the build it is measured against,
the code of the check, and its list of meant differences. A result counts again only if all of this holds:
  the key is the same to the last letter, and it is about the very same APK file; its run was on this branch, ran to the end (not cancelled),
  and put no old bug back; its job ended well; it is the newest answer to that key, so a later failure takes an older pass away; it is less than 48 hours old.
A file this script doesn't know counts for every check. The plan and the verdict always run."""
import ast, datetime, hashlib, json, os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); sys.path.insert(0, 'tools')
import gate
HOURS, RUNS = 48, 15
UI = ['ui-%d' % i for i in range(1, gate.UI_PARTS + 1)]; CMP = ['compare-%d' % i for i in range(1, gate.CMP_PARTS + 1)]; EXP = ['explore-%d' % i for i in range(1, gate.EXP_PARTS + 1)]; AUD = ['audit-%s-port' % s for s in ('oppo', 'redmi', 'narrow')]
CODE = ['jvm', 'leak', 'programs', 'gaps', 'bugproof', 'oldtests']; EMU = ['turn', 'backup', 'drive', 'claude']; TESTS = UI + ['bugproof', 'oldtests']
ALL = [n for n in gate.NEED if n != 'plan']
JOBS = {'check': {**{'ui %d' % i: ['ui-%d' % i] for i in range(1, gate.UI_PARTS + 1)}, **{'compare %d' % i: ['compare-%d' % i] for i in range(1, gate.CMP_PARTS + 1)},
                  **{'explore %d' % i: ['explore-%d' % i] for i in range(1, gate.EXP_PARTS + 1)},
                  **{'audit ' + n.split('-')[1]: [n] for n in AUD}, 'code': CODE}, 'phone': {'drive': ['drive'], 'turn': ['turn', 'backup'], 'claude': ['claude']}}
assert sorted(n for g in JOBS.values() for l in g.values() for n in l) == sorted(ALL), 'a check without a job'

# the first line that fits says which checks a file belongs to; no line = all of them
FILES = [(r'app/|gradle|[\w.]*\.gradle$|BUILD$|keystore/|tools/(join_js|min_html)\.py$', 'APP'),
         (r'(docs|design|sketch)/|[\w]+\.md$|NOTICE$|\.gitignore$|release/README\.md$|\.github/workflows/pictures\.yml$', []),
         (r'tests/(android|blocks\d+|ideas\d+|look\d+|uiux\d+)/|tests/gate_(faults|reuse)\.py$|tools/quick_check\.py$', []),  # quick_check runs every time
         (r'tests/ui/(shot_audit321)\.py$', AUD), (r'tests/ui/((shot|probe|perf|what_moves|same_look|run_some)[\w]*)\.py$', []),
         (r'\.github/workflows/build-apk\.yml$', TESTS), (r'tests/jvm/', ['jvm']), (r'tests/prog/', ['programs']),
         (r'tests/ui/(gate_ui|test_bugs)\.py$', TESTS), (r'tests/ui/times\.json$', UI), (r'tests/ui/gaps356\.py$', TESTS + ['gaps']), (r'tests/ui/test_leak\.py$', ['leak']), (r'tests/ui/compare\.py$', CMP), (r'(tests/ui/explore\.(py|js)|release/explored\.json)$', EXP),
         (r'tests/emu/use\d+\.py$', ['drive']), (r'tests/emu/(rot|cab)\d+\.py$', ['turn', 'backup']), (r'tests/emu/(claude|text|errlog|hole|carousel|cards)\d+\.py$', ['claude']), (r'tests/emu/', EMU),
         (r'(tests/ui/test_ui\.py|tools/gate\.py|release/(plan|bugs|rejected)\.json)$', 'PIECES')]  # taken apart in pieces()
# the functions of gate.py that belong to some checks only; the rest of that file counts for all
OWN = {**{f: CMP for f in ('runs', 'compare', 'allow', 'P3')}, 'explore': EXP, 'told': EXP, 'unexplored': [], 'bugproof': ['bugproof'], 'oldtests': ['oldtests'], 'audit': AUD, 'drive': ['drive'], 'judge': AUD + ['drive'], 'seen': AUD + ['drive'],
       **{f: [] for f in ('plan', 'verdict', 'pictures', 'changes', 'new_items', 'JS', 'NAMES')}}  # plan and verdict run every time


def read(p): return open(p, 'rb').read() if os.path.isfile(p) else b'gone'
def split(src):
    """name -> source of each function and constant at the top of a Python file; '' = all the rest"""
    lines = src.splitlines(True); out = {}; left = [True] * len(lines)
    for n in ast.parse(src).body:
        name = n.name if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) else n.targets[0].id if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name) else None
        if not name or name in out: continue
        out[name] = ''.join(lines[n.lineno - 1:n.end_lineno])
        for i in range(n.lineno - 1, n.end_lineno): left[i] = False
    out[''] = ''.join(l for l, k in zip(lines, left) if k); return out


def pieces():
    """[(what, text, checks)] of the files that more than one check reads a part of"""
    src = read('tests/ui/test_ui.py').decode(); t = split(src); o = [('test_ui.py', src, TESTS), ('test_ui.py: the stand-in for the phone', src[src.index('STUB = """'):src.index('RESULTS = []')], CMP + ['gaps']),
        ('test_ui.py: all but the tests', ''.join(v for k, v in t.items() if not k.startswith('t_') and k != 'main'), AUD + ['leak'])]
    g = split(read('tools/gate.py').decode()); lost = [f for f in OWN if f not in g]; assert not lost, 'gate.py no longer has ' + ', '.join(lost)
    o += [('gate.py: ' + (f or 'the rest'), v, OWN.get(f, ALL)) for f, v in g.items()]
    pl = gate.load('release/plan.json', {}); b = gate.base()[0]; J = lambda x: json.dumps(x, sort_keys=True)
    o += [('plan.json: meant differences', J(gate.looks('LOOK', 'TAP', 'SCROLL', 'PARTS')), CMP), ('plan.json: meant differences', J(gate.looks('AUDIT')), AUD), ('plan.json: meant differences', J(gate.looks('DRIVE')), ['drive']),
          ('plan.json: retired', J([[x['match'], len(x.get('yes', '')) >= 12] for x in pl.get('retired', [])]), ['oldtests'])]
    o += [('bugs.json: fixed since the build before', J([[y.get(k) for k in ('id', 'fixed', 'seen', 'tests')] for y in gate.load('release/bugs.json', []) if y.get('fixed', 0) > b]), ['bugproof', 'turn', 'backup'])]
    return o


def parts():
    """-> what the app is made of, and for each check what else it rests on: {name: fingerprint}"""
    H = lambda x: hashlib.sha256(x if isinstance(x, bytes) else x.encode()).hexdigest(); t = gate.base(); app = {'base': '%s %s' % (t[2], gate.sh('git', 'rev-list', '-n1', t[2]).stdout.strip())}; own = {n: {} for n in ALL}
    for p in gate.sh('git', '-c', 'core.quotepath=off', 'ls-files').stdout.splitlines():
        to = next((c for r, c in FILES if re.match(r, p)), ALL)
        if to == 'APP': app[p] = H(read(p))
        elif to != 'PIECES':
            for n in to: own[n][p] = H(read(p))
    for i, (w, text, to) in enumerate(pieces()):
        for n in to: own[n][w] = H(own[n].get(w, '') + H(text))
    return app, own


def keys():
    H = lambda d: hashlib.sha256(json.dumps(sorted(d.items())).encode()).hexdigest(); app, own = parts(); a = H(app)
    return {'app': a, **{n: H({**own[n], 'app': a, 'check': n}) for n in ALL}}


def why(commit):
    """which checks run again after the changes since a commit, and because of what"""
    d = tempfile.mkdtemp(); gate.sh('git', 'worktree', 'add', '--detach', d, commit)
    try:
        r = subprocess.run([sys.executable, 'tools/reuse.py', 'parts'], cwd=d, capture_output=True, text=True)
        if r.returncode: return print('that commit has no list of keys yet, so everything runs')
        a0, o0 = json.loads(r.stdout); a, o = parts(); f = lambda x, y: sorted(k for k in {*x, *y} if x.get(k) != y.get(k)); app = f(a0, a); n = 0
        if app: print('the app itself changed, so everything runs: ' + ', '.join(app[:8]))
        for c in ALL:
            x = f(o0[c], o[c]); n += bool(x or app)
            if x: print('%-18s %s' % (c, ', '.join(x[:6])))
        print('%d of %d checks run again' % (n, len(ALL)))
    finally: gate.sh('git', 'worktree', 'remove', '--force', d)


def choose(K, runs, sha, now, get):
    """runs, newest first: {id, status, conclusion, created_at, jobs: {job name: conclusion}, keys: {...}}; get(run) -> its results. -> {check: result}"""
    out, seen = {}, set()
    for r in runs:
        k = r.get('keys') or {}
        if k.get('app') != K['app'] or k.get('fault'): continue
        same = [n for n in ALL if n not in seen and k.get(n) == K[n]]
        if not same: continue
        res = get(r); whole = r['status'] == 'completed' and r['conclusion'] in ('success', 'failure')
        for n in same:
            g, j = next((g, j) for g in JOBS for j, l in JOBS[g].items() if n in l); x = res.get(n); again = bool(x and x.get('from')); end = r['jobs'].get('%s (%s)' % (g, j))
            if not x and end in (None, 'skipped', 'cancelled'): continue  # this run says nothing about it
            if x and x.get('ok') and not whole: continue                    # a run that was stopped proves nothing good
            seen.add(n)                                                    # the newest answer decides, also when it is a no
            if not (x and x.get('ok') is True and x.get('key') == K[n] and x.get('apk') == sha and (again or end == 'success')): continue
            at = x.get('at') or r['created_at']; age = now - datetime.datetime.fromisoformat(at.replace('Z', '+00:00'))
            if age < datetime.timedelta(hours=HOURS): out[n] = dict(x, **{'from': x.get('from') or r['id'], 'at': at})
    return out


def find():
    K = keys(); fault = os.environ.get('FAULT', ''); repo = 'repos/%s/actions/' % os.environ['GITHUB_REPOSITORY']; me = int(os.environ['GITHUB_RUN_ID']); T = tempfile.mkdtemp()
    def api(p, q): return json.loads(gate.sh('gh', 'api', repo + p, '--jq', q).stdout or 'null')
    def down(run, *names):
        d = tempfile.mkdtemp(dir=T); r = gate.sh('gh', 'run', 'download', str(run), '-R', os.environ['GITHUB_REPOSITORY'], '-D', d, *[y for n in names for y in ('-p', n)]); return d if r.returncode == 0 else None
    def files(d): return [os.path.join(a, f) for a, _, l in os.walk(d or '/nowhere') for f in l if f.endswith('.json')]
    def get(r):
        o = {}
        for f in files(down(r['id'], 'res *', 'reused')): x = json.load(open(f)); o[x['name']] = x
        return o
    runs = []; pack = None; found = {}
    if not os.environ.get('FRESH'):
        for r in api('workflows/pre-release.yml/runs?branch=%s&per_page=%d' % (os.environ['GITHUB_REF_NAME'], RUNS), '[.workflow_runs[]|{id,status,conclusion,created_at,event}]') or []:
            if r['id'] == me or r['event'] != 'workflow_dispatch': continue
            k = files(down(r['id'], 'keys'))
            if k: runs.append(dict(r, keys=json.load(open(k[0])), jobs=dict(api('runs/%d/jobs?per_page=100' % r['id'], '[.jobs[]|[.name,.conclusion]]') or [])))
        for r in runs:  # the APK of an earlier run on the same app code: tested, and then published, as that one file
            if r['keys'].get('app') == K['app'] and not r['keys'].get('fault') and r['jobs'].get('apk') == 'success':
                d = down(r['id'], 'pack', 'debug')
                if d and os.path.exists(d + '/pack/MK6-Console.apk') and os.path.exists(d + '/debug/new.apk'):
                    shutil.rmtree(d + '/pack/res', ignore_errors=True); shutil.move(d + '/pack', '/tmp/pack'); shutil.move(d + '/debug', '/tmp/debug'); pack = r['id']; break
        if pack: found = choose(K, runs, hashlib.sha256(open('/tmp/pack/MK6-Console.apk', 'rb').read()).hexdigest(), datetime.datetime.now(datetime.timezone.utc), get)
    os.makedirs('/tmp/reused', exist_ok=True); os.makedirs('/tmp/keys', exist_ok=True); json.dump(dict(K, fault=fault), open('/tmp/keys/keys.json', 'w'))
    todo = {g: [j for j, l in JOBS[g].items() if not all(n in found for n in l)] for g in JOBS}
    for n, x in found.items():
        if not any(n in l for g in JOBS for j, l in JOBS[g].items() if j in todo[g]): json.dump(x, open('/tmp/reused/%s.json' % n, 'w'), ensure_ascii=False); print('passed before, run %s, %s: %s' % (x['from'], x['at'], n))
    print('APK: ' + ('the one of run %s' % pack if pack else 'built now')); print('to run: ' + ', '.join(j for l in todo.values() for j in l) if any(todo.values()) else 'nothing left to run')
    with open(os.environ['GITHUB_OUTPUT'], 'a') as f: f.write('pack=%s\nkeys=%s\ncheck=%s\nphone=%s\n' % (pack or '', json.dumps(K), json.dumps(todo['check']), json.dumps(todo['phone'])))


if __name__ == '__main__':
    a = sys.argv[1:] or ['keys']
    if a[0] == 'keys': print('\n'.join('%-18s %s' % x for x in keys().items()))
    elif a[0] == 'parts': print(json.dumps(parts()))
    elif a[0] == 'why': why(a[1])
    else: find()

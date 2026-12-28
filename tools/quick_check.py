#!/usr/bin/env python3
"""Quick check of MK6 Console before a push: about 10 seconds, no browser, no phone, nothing to install.

    python3 tools/quick_check.py

It comes BEFORE the publish checks on GitHub (hub protocol, memory leak, UI, screen-size pictures) and replaces none
of them: it can't see the screen. What it looks at:
  parts      app.js is the joined app/src/main/js parts
  syntax     app.js, the scripts in index.html, and every JS and Python file in tests, sketch and tools
  css        no CSS class the app's scripts still use was dropped since the build before (names made in JS, like pkx-, too)
  protocol   the hub protocol tests (Java), the same list as .github/workflows/pre-release.yml
  programs   tests/prog/*.js, on builds that have them

Exit code: 0 all passed, 1 something failed, 2 nothing failed but a part could not be checked (a tool is missing).
A class that was dropped on purpose: --css-ok name,name"""
import argparse, concurrent.futures as cf, glob, os, re, shutil, subprocess, sys, tempfile, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = 'app/src/main/assets/'
os.chdir(ROOT)
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--css-ok', default='', help='classes dropped on purpose, comma separated')
ARG = ap.parse_args()
TMP = tempfile.mkdtemp(prefix='mk6check')


class Skip(Exception):
    pass


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def run(*cmd):
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120)
    return r.returncode, r.stdout.decode('utf-8', 'replace')


def need(tool):
    if not shutil.which(tool):
        raise Skip('%s is not installed on this computer' % tool)


def files(*ext):
    return sorted(p for d in ('tests', 'sketch', 'tools') for e in ext
                  for p in glob.glob(d + '/**/*' + e, recursive=True) if 'node_modules' not in p)


def parts():
    return sorted(glob.glob('app/src/main/js/*.js'))


def c_parts():
    if ''.join(map(read, parts())) != read(A + 'app.js'):
        return ['app.js is not the joined parts. Edit app/src/main/js/*.js, then run: python3 tools/join_js.py']
    return []


def where(line):
    """line of the joined app.js -> file and line of the part"""
    for p in parts():
        n = read(p).count('\n')
        if line <= n + 1:
            return '%s:%d' % (p, line)
        line -= n
    return 'app.js'


def node_check(path, name):
    code, out = run('node', '--check', path)
    if code:
        m = re.search(r':(\d+)\n', out)
        line = int(m.group(1)) if m else 0
        err = re.search(r'^\w*Error: .*', out, re.M)
        return '%s: %s' % (where(line) if name == 'app.js' else '%s:%d' % (name, line), err.group(0) if err else out[:300])


def c_syntax():
    bad = []
    for p in files('.py'):
        try:
            compile(read(p), p, 'exec')
        except SyntaxError as e:
            bad.append('%s:%s: %s' % (p, e.lineno, e.msg))
    if not shutil.which('node'):
        if bad:
            return bad
        need('node')
    joined = os.path.join(TMP, 'app.js')
    with open(joined, 'w', encoding='utf-8') as f:
        f.write(''.join(map(read, parts())))
    jobs = [(joined, 'app.js')] + [(p, p) for p in files('.js', '.mjs', '.cjs')]
    html = read(A + 'index.html')
    for i, m in enumerate(re.finditer(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>', html, re.S)):
        if 'json' in m.group(1) or 'module' in m.group(1):
            continue
        p = os.path.join(TMP, 'inline%d.js' % i)
        with open(p, 'w', encoding='utf-8') as f:
            f.write('\n' * html.count('\n', 0, m.start(2)) + m.group(2))   # keeps the line numbers of index.html
        jobs.append((p, A + 'index.html'))
    with cf.ThreadPoolExecutor(4) as ex:
        return bad + [r for r in ex.map(lambda j: node_check(*j), jobs) if r]


def classes(html):
    css = '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', html, re.S))
    css = re.sub(r'/\*.*?\*/|url\([^)]*\)|"[^"\n]*"|\'[^\'\n]*\'', ' ', css, flags=re.S)
    return set(re.findall(r'\.(-?[A-Za-z_][\w-]*)', css))


def before():
    """the last commit of the build before this one, else the last commit"""
    code, out = run('git', 'log', '-1', '--format=%H', '--', 'BUILD')
    if code or not out.strip():
        raise Skip('no git history here to compare with')
    if run('git', 'diff', '--quiet', 'HEAD', '--', 'BUILD')[0]:
        return 'HEAD'                                   # BUILD was raised and is not committed yet
    c = out.strip().split()[-1]
    return c + '^' if run('git', 'rev-parse', '-q', '--verify', c + '^')[0] == 0 else 'HEAD'


def c_css():
    need('git')
    base = before()
    r = subprocess.run(['git', 'show', base + ':' + A + 'index.html'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if r.returncode:
        raise Skip('the build before this one is not in the git history here')
    html = read(A + 'index.html')
    gone = classes(r.stdout.decode('utf-8')) - classes(html) - set(ARG.css_ok.split(','))
    js = ''.join(map(read, parts()))
    body = re.sub(r'<style[^>]*>.*?</style>', '', html, flags=re.S)
    bad = []
    for c in sorted(gone):
        used = re.search(r'(?<![\w-])' + re.escape(c) + r'(?![\w-])', js + body)
        made = [c[:i + 1] for i, ch in enumerate(c) if ch == '-' and i and re.search(r'(?<![\w-])' + re.escape(c[:i + 1]) + r'(?=[\'"`$])', js)]
        if used or made:
            bad.append('.%s has no CSS any more, but %s' % (c, 'the app still uses the name' if used else 'JS makes names that start with ' + made[-1]))
    return bad and bad + ['compared with %s; if a name really is unused: --css-ok %s' % (base[:10], ','.join(b.split()[0][1:] for b in bad))]


def c_protocol():
    wf = '.github/workflows/pre-release.yml'
    text = read(wf) if os.path.exists(wf) else ''
    src = [p for p in dict.fromkeys(re.findall(r'app/src/main/java/\S+?\.java', text))]
    tests = list(dict.fromkeys(re.findall(r'java -cp \S+ (com\.\S+)', text)))
    if not src or not tests:
        raise Skip('no protocol test list found in ' + wf)
    need('javac')
    need('java')
    out = os.path.join(TMP, 'jvm')
    os.mkdir(out)
    code, log = run('javac', '-encoding', 'UTF-8', '-nowarn', '-d', out, *glob.glob('tests/jvm/**/*.java', recursive=True), *src)
    if code:
        return ['Java does not compile: ' + ' | '.join(re.findall(r'^\S+\.java:\d+: error: .*', log, re.M)[:5] or [log[-400:]])]
    bad = []
    with cf.ThreadPoolExecutor(4) as ex:
        for t, (code, log) in zip(tests, ex.map(lambda t: run('java', '-cp', out, t), tests)):
            if code:
                lines = [l for l in log.splitlines() if re.search(r'FAIL|Error|Exception', l)]
                bad.append('%s: %s' % (t.split('.')[-1], ' | '.join(lines[:4]) or log[-300:]))
    return bad


def c_programs():
    ts = sorted(glob.glob('tests/prog/test_*.js'))
    if not ts:
        return None                                     # builds before 346 have no programs
    need('node')
    bad = []
    with cf.ThreadPoolExecutor(2) as ex:
        res = dict(zip(ts, ex.map(lambda t: run('node', t), ts)))
    for t, (code, log) in res.items():
        if code:                                        # one of these tests is timed and slips on a busy computer: once more, alone
            code, log = run('node', t)
            if code:
                bad.append('%s: %s' % (t, ' | '.join([l for l in log.splitlines() if 'FAIL' in l or 'Error' in l][:4]) or log[-300:]))
    return bad


def main():
    t0 = time.time()
    checks = [('parts', c_parts), ('syntax', c_syntax), ('css', c_css), ('protocol', c_protocol), ('programs', c_programs)]
    failed = skipped = 0
    print('MK6 quick check, build ' + read('BUILD').strip())
    with cf.ThreadPoolExecutor(len(checks)) as ex:
        for name, f in [(n, ex.submit(fn)) for n, fn in checks]:
            try:
                bad = f.result()
            except Skip as e:
                skipped += 1
                print('NOT CHECKED  %-9s %s' % (name, e))
                continue
            if bad is None:
                print('%-12s %s' % ('-', name + ' (none in this build)'))
                continue
            failed += bool(bad)
            print('%-12s %s' % ('FAIL' if bad else 'ok', name))
            for b in bad or []:
                print('     ' + b)
    print('%s in %.1f s. The four publish checks on GitHub still have to run.' % (
        'FAILED' if failed else 'Passed, but not everything could be checked' if skipped else 'Passed', time.time() - t0))
    return 1 if failed else 2 if skipped else 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    finally:
        shutil.rmtree(TMP, ignore_errors=True)

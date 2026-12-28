# Build 367 on an Android emulator that really turns (its motion sensor is turned, auto-rotate on): which pages keep the screen as it is, and when it is given back.
# argument: "before" only shows what an older build does (nothing fails), "after" checks build 367 and later.
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
_r = subprocess.run
def quick(a, **k):
    k.setdefault('timeout', 45)
    try: return _r(a, **k)
    except subprocess.TimeoutExpired: print('TIMEOUT', str(a)[:140], flush=True); return subprocess.CompletedProcess(a, 1, '' if k.get('text') else b'', '')
subprocess.run = quick
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; AFTER = sys.argv[1] == 'after'; TAG = sys.argv[1] + sys.argv[2]; bad = []
sh = lambda *a: subprocess.run(['adb', 'shell'] + list(a), capture_output=True, text=True).stdout
def check(n, ok, info=''): print(('PASS ' if ok else 'FAIL ' if AFTER else 'BEFORE ') + n + ('' if ok else ' -> ' + repr(info)[:400]), flush=True); ok or bad.append(n)
def shot(n):
    p = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout; open('/tmp/%s.png' % n, 'wb').write(p)
    subprocess.run('convert /tmp/%s.png -resize 640x640 -quality 75 /tmp/%s.jpg' % (n, n), shell=True); print('SHOT %s-%s.jpg %s' % (TAG, n, base64.b64encode(open('/tmp/%s.jpg' % n, 'rb').read()).decode()), flush=True)
def phone(side):  # turn the phone itself: 0 upright, 1 on its left side, 2 on its right side
    if int(sys.argv[2]) > 30:  # the newer emulators die when their sensor is turned (366 too): Android is told which way the phone lies instead
        sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', str([0, 1, 3][side])); return time.sleep(4)
    subprocess.run(['adb', 'emu', 'sensor', 'set', 'acceleration', ['0:9.81:0', '9.81:0:0', '-9.81:0:0'][side]], capture_output=True); time.sleep(4)
def rot():
    for l in sh('dumpsys', 'window', 'displays').splitlines():
        if 'mCurrentRotation=' in l or ' rotation=' in l and 'mRotation' in l: return l.split('otation=')[1].split()[0].replace('ROTATION_', '')
    return sh('dumpsys input | grep -m1 -o "orientation=[0-9]*"').strip()
def st(): return json.loads(run("JSON.stringify([innerWidth>innerHeight?'side':'up',document.documentElement.dataset.v,document.documentElement.classList.contains('dash')?'board':'page',!!document.getElementById('tiltCard').offsetParent])") or '[]')
def at(n, want, pic=None):
    a = st(); print('  ', n, a, 'rotation', rot(), flush=True); pic and shot(pic); check(n, a[:len(want)] == want, a)
def go(v): run("mk6Go('%s');'ok'" % v); time.sleep(1)
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): sh('pm', 'grant', PK, 'android.permission.' + p)
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); sh('settings', 'put', 'system', 'accelerometer_rotation', '1'); phone(0)
BOARD = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'lbl': 'Drive'}]
SEQ = [{'id': 'a1', 'name': 'P', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [0], 'z': None, 'mk': []}, 'pg': {'s': [{'x': 10, 'y': 10, 'h': 1, 's': [{'t': 'for', 's': [{'t': 'if', 'q': {'k': 'tilt', 'v': 0}, 's': [{'t': 'run', 'c': 0, 'p': 50, 'd': .3, 'e': 0}]}]}]}]}}]
ST = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'T', 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [30, 6, 6], 'dgv': 2, 'tilt': {'on': True}, 'board': BOARD, 'seq': SEQ}}], 'prefs': {'seen': True, 'practice': True}}
subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(12)
run("window.mk6Flush&&mk6Flush();localStorage.setItem('mk6v2',atob('%s'));localStorage.setItem('mk6guide','1');location.href='index.html?mk6test';'ok'" % base64.b64encode(json.dumps(ST).encode()).decode()); time.sleep(8)
run("var g=document.getElementById('gSkip');g&&g.click();'ok'"); print('phone', run("[innerWidth,innerHeight,devicePixelRatio,navigator.userAgent].join(' ')"), 'seeded:', run("__t.C.tilt.on+' '+__t.C.board.length"))
go('home'); phone(1); at('the emulator really turns: Home gives way to the sideways board', ['side', 'home', 'board']); phone(0); at('and back', ['up', 'home', 'page', False])
go('m-tilt'); at('Tilt steering, upright', ['up', 'm-tilt', 'page', True], 'tilt-up')
phone(1); at('Tilt steering stays when the phone lies on its left side', ['up', 'm-tilt', 'page', True], 'tilt-left'); phone(2); at('and on its right side', ['up', 'm-tilt', 'page', True], 'tilt-right')
phone(1); sh('am', 'start', '-W', '-a', 'android.settings.SETTINGS'); time.sleep(4); print('   other app, rotation', rot()); subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(4)
at('back from another app, the phone still sideways: the page is still there, upright', ['up', 'm-tilt', 'page', True])
if st()[:1] == ['up']: sh('input', 'keyevent', '4'); time.sleep(4); at('Back leaves the page: the sideways board comes at once', ['side', 'drive', 'board'], 'after-back')
phone(1); go('m-tilt'); at('the page asked for while the phone is sideways: the board stays', ['side', 'm-tilt', 'board']); phone(0); at('phone upright: the page shows', ['up', 'm-tilt', 'page', True]); phone(1); at('and now it stays', ['up', 'm-tilt', 'page', True])
run("document.querySelector('#tabbar [data-tab=home]').click();'ok'"); time.sleep(4); at('another tab gives the screen back', ['side', 'home', 'board']); phone(0)
# A program that reads the phone's tilt. Every run() opens the app again, which stops a program (safety), so the page keeps its own record here.
# (A finger on a control needs no test: Android itself does not turn the screen while it is touched, before and after.)
import threading
SIDE = [0]; END = [0]
def hand():  # a hand is never quite still; the program needs fresh readings of the tilt
    k = 0
    while not END[0]:
        if int(sys.argv[2]) > 30 and SIDE[0] == 1: SIDE[0] = 2; phone(1)
        k += 1; _r(['adb', 'emu', 'sensor', 'set', 'acceleration', ('9.7%d:0.%d:0' if SIDE[0] else '0.%d:9.7%d:0') % (k % 9, k % 9)], capture_output=True); time.sleep(.12)
th = threading.Thread(target=hand); th.start(); time.sleep(3)
run("mk6Go('home');document.getElementById('hubConn').click();mk6Go('drive');window.__g=[];window.__g0=performance.now();setTimeout(function(){__t.runSeq('a1')},3000);setTimeout(function(){__t.stopPlay(true)},16000);window.__gi=setInterval(function(){__g.push([Math.round((performance.now()-__g0)/100)/10,innerWidth>innerHeight,!!__t.S.play])},250);'ok'")
time.sleep(6); SIDE[0] = 1; time.sleep(18); shot('program'); G = json.loads(run("clearInterval(__gi);JSON.stringify(__g)") or '[]'); END[0] = 1; th.join()
mid = [g for g in G if 11 < g[0] < 15.8]; end = [g for g in G if g[0] > 20]; print('   record', G[::6])
check('the program runs all the time', mid and all(g[2] for g in mid), mid[:3]); check("a program that reads the phone's tilt runs: the screen still turns with the phone, as in 366 (367 held it)", mid and all(g[1] for g in mid), mid[:3]); check('after Stop it still does', end and end[-1][1], end[-3:]); phone(1); time.sleep(3)
# Tilt drive (build 323), opened sideways
r = run("var b=document.querySelector('#micTbL button');b?(b.click(),!!document.getElementById('micTilt')+''):'no button'"); print('   Tilt drive', r); time.sleep(1); phone(0); a = st(); shot('tiltdrive'); check('Tilt drive opened sideways stays sideways', a[:1] == ['side'], a)
run("var x=document.querySelector('#micTilt .mic-x');x&&x.click();'ok'"); time.sleep(4); at('its X gives the screen back', ['up', 'drive', 'page'])
L = subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True, text=True).stdout; check('no crash', 'FATAL EXCEPTION' not in L, L[-400:])
print('%d not as wanted' % len(bad)); sys.exit(1 if bad and AFTER else 0)

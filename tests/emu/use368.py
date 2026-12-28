# Build 368: ordinary driving on an Android emulator that really turns, with real touches: the phone held sideways as a wheel, tilt steering on.
# Every build prints the same USE lines, so the build before and this one can be read side by side.
# argument: "before" only shows what an older build does (nothing fails), "after" checks build 367.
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

import math, threading
def wheel(deg):  # the phone held sideways and turned like a wheel: 0 level, 90 upright
    a = math.radians(deg); subprocess.run(['adb', 'emu', 'sensor', 'set', 'acceleration', '%.2f:%.2f:0' % (9.81 * math.cos(a), 9.81 * math.sin(a))], capture_output=True)
REC = "window.__g=[];window.__g0=performance.now();clearInterval(window.__gi);window.__gi=setInterval(function(){var o=innerWidth>innerHeight?'side':'up',r=__t.rt.t[1];var l=__g[__g.length-1];if(!l||l[1]!==o||Math.abs(l[2]-r)>15) __g.push([Math.round((performance.now()-__g0)/100)/10,o,r])},60);"
def use(name, js, act, pic=None):
    print('USE start', name, run("(function(){%s;%s})();'ok'" % (js, REC)), flush=True); time.sleep(2); act(); pic and shot(pic)
    print('USE', name, run("JSON.stringify([window.__g,'now',innerWidth>innerHeight?'side':'up',document.documentElement.dataset.v,__t.S.estop?'estop':'',(window.__mk6e||[]).slice(-2)])"), flush=True)
def hold(sec, x, y): return subprocess.Popen(['adb', 'shell', 'input', 'swipe', str(x), str(y), str(x), str(y), str(int(sec * 1000))])
wheel(0); time.sleep(4); run("mk6Go('home');document.getElementById('hubConn').click();mk6Go('drive');'ok'"); time.sleep(4)
P = json.loads(run("(function(){var r=document.querySelector('#boardGrid .pad').getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2,innerWidth,innerHeight].map(Math.round))})()") or '[320,200]'); print('USE pad', P, flush=True); shot('board')
for d in (30, 50, 60, 70):
    def act(d=d):
        h = hold(5, P[0], P[1]); time.sleep(1); wheel(d // 2); time.sleep(1); wheel(d); h.wait(); time.sleep(4); wheel(0); time.sleep(3)
    use('steer to %d degrees, let go there, 4 s, level again' % d, 'mk6Go("drive")', act)
def taps():
    wheel(45); time.sleep(2)
    for i in range(6): hold(.5, P[0], P[1]).wait(); time.sleep(.6)
    time.sleep(2); wheel(0); time.sleep(3)
use('six short holds with the phone at 45 degrees', 'mk6Go("drive")', taps)
def away():
    h = hold(4, P[0], P[1]); time.sleep(1); sh('input', 'keyevent', 'KEYCODE_HOME'); h.wait(); time.sleep(2); subprocess.run(['adb', 'shell', 'am', 'start', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(3); phone(0); time.sleep(2)
use('another app opened while the finger holds, back, then the phone upright', 'mk6Go("drive")', away)
def turns():
    for s in (1, 0, 2, 0, 1): phone(s)
use('turned five times on Drive', 'mk6Go("drive")', turns)
run("mk6Go('m-tilt');'ok'"); phone(0); time.sleep(2); phone(1); shot('page-side'); print('USE tilt page, phone sideways', st(), run("JSON.stringify([document.getElementById('tgD').textContent,document.getElementById('tgV').textContent])"))
if st()[2:3] == ['page']: print('USE Set centre', run("document.getElementById('tlCentre').click();'c0='+__t.C.tilt.c0"))
def lvl(): h = hold(4, P[0], P[1]); h.wait(); time.sleep(1)
use('then Drive, phone sideways and level, joystick held', 'mk6Go("drive")', lvl, 'after-centre')
run("__t.C.tilt.c0=null;'ok'"); wheel(0)
def prog(): time.sleep(3); phone(0); time.sleep(3); phone(1); time.sleep(3)
use('a program that reads the tilt runs; phone upright, sideways', "mk6Go('drive');setTimeout(function(){__t.runSeq('a1')},500)", prog)
def tdrive(nm, side, flat, lean):  # Tilt drive: flat where it opens, then the right side of the screen 20 degrees down. Every run() brings the app to the front again, which closes Tilt drive (safety), so the page keeps its own record
    def g(v): subprocess.run(['adb', 'emu', 'sensor', 'set', 'acceleration', ':'.join('%.2f' % x for x in v)], capture_output=True)
    phone(side); run("mk6Go('drive');'ok'"); time.sleep(3)
    run("window.__td=[];setTimeout(function(){var b=[].slice.call(document.querySelectorAll('[data-mic=tilt]')).filter(function(b){return b.offsetParent})[0];if(b) b.click();else __td.push('no button')},4000);window.__tdi=setInterval(function(){var o=document.getElementById('micTilt');if(o) __td.push([].map.call(o.querySelectorAll('[data-o]'),function(e){return e.getAttribute('data-o')+'='+e.textContent}).join(' ')+' '+(innerWidth>innerHeight?'side':'up'))},400);'ok'")
    g(flat); time.sleep(6); g(lean); time.sleep(6)
    r = json.loads(run("(function(){clearInterval(__tdi);var o=document.getElementById('micTilt');if(o) o.querySelector('.mic-x:not(.mic-gear)').click();return JSON.stringify(__td)})()") or '[]'); print('USE Tilt drive', nm, '|', r[0] if r else 'nothing', '|', r[-1] if r else 'nothing', flush=True)
tdrive('upright, right side down', 0, (0, 0, 9.81), (-3.35, 0, 9.22)); tdrive('sideways, right side down', 1, (.4, 0, 9.8), (.4, 3.35, 9.2))
L = subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True, text=True).stdout; print('USE crash', 'FATAL EXCEPTION' in L)

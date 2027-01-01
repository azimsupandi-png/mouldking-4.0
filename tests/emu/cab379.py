# Build 379 on a real Android: the camera of the yellow cab, with Android's own question for the camera, and the sliders of the cards after the cab.
# Both faults needed the way the owner used it: the look picked in Model settings, then the phone turned sideways. Exit code 1 = no.
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; bad = []; HERE = os.path.dirname(os.path.abspath(__file__))
sh = lambda *a: subprocess.run(['adb', 'shell'] + list(a), capture_output=True, text=True).stdout
def check(n, ok, info=''): print(('PASS ' if ok else 'FAIL ') + n + ('' if ok else ' -> ' + repr(info)[:600]), flush=True); ok or bad.append(n)
def shot(n):
    p = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout; open('/tmp/%s.png' % n, 'wb').write(p)
    subprocess.run('convert /tmp/%s.png -resize 640x640 -quality 75 /tmp/%s.jpg' % (n, n), shell=True); print('SHOT cab-%s.jpg %s' % (n, base64.b64encode(open('/tmp/%s.jpg' % n, 'rb').read()).decode()), flush=True)
def turn(r): sh('settings', 'put', 'system', 'user_rotation', str(r)); time.sleep(4)
def answer(*names): return subprocess.run([sys.executable, os.path.join(HERE, 'tap.py')] + list(names), capture_output=True, text=True).stdout.strip()
# the page writes down what the cab shows, since each look from outside brings the app to the front again
REC = """window.__cs=[];clearInterval(window.__ci);window.__ci=setInterval(function(){var b=document.querySelector('.cab-x'),v=document.querySelector('.cab-cw video'),m=document.querySelector('.cab-msg'),l=__cs[__cs.length-1],
 s=!b?'no cab':b.classList.contains('cab-live')&&v&&v.videoWidth>0?'live':b.classList.contains('cab-lost')?'lost':b.classList.contains('cab-wait')?'wait':'off',k=[s,b?document.querySelector('.cab-chp s').textContent:'',m&&s!=='live'?m.textContent:''];if(!l||l.join()!==k.join()) __cs.push(k)},100);"""
def seen():
    for _ in range(4):  # the first look after Android's question can come back empty
        r = run("JSON.stringify(window.__cs||[])")
        if r: return json.loads(r)
    return []
def live(t=16):
    """waits for the picture as long as the app itself does (15 s, then it says so), and prints how long it took: this Android has no graphics chip and opens its camera in 3 to 12 s"""
    t0 = time.time(); s = seen()
    while not any(x[0] == 'live' for x in s) and time.time() - t0 < t: time.sleep(1); s = seen()
    print('    the picture came after %.0f s' % (time.time() - t0) if any(x[0] == 'live' for x in s) else '    no picture in %d s' % t, flush=True); return s
def pick(n): run(REC + "document.querySelector('.cab-hot').click();document.querySelectorAll('.cab-pk button')[%d].click();var o=document.querySelector('.cab-pk .cab-ok');o&&o.click();'ok'" % n)
def look(v): run("mk6Go('medit');document.querySelector('#lookSeg [data-cab=\"%s\"]').click();'ok'" % v); time.sleep(1)
BOARD = [{'k': 's', 'c': 5, 'w': 1, 'v': True, 'g': [0, 0, 7, 24]}, {'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2, 'g': [7, 0, 34, 24]}, {'k': 's', 'c': 4, 'w': 1, 'v': True, 'g': [41, 0, 7, 24]}]
ST = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'T', 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'dgv': 2, 'board': BOARD}}], 'prefs': {'seen': True, 'practice': True, 'wn': 9999}}
def start(seed):
    subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(12)
    if seed: run("window.mk6Flush&&mk6Flush();localStorage.setItem('mk6v2',atob('%s'));localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999');location.href='index.html?mk6test';'ok'" % base64.b64encode(json.dumps(ST).encode()).decode())
    else: run("location.href='index.html?mk6test';'ok'")
    time.sleep(8); run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});mk6Go('home');document.getElementById('hubConn').click();'ok'"); time.sleep(3)
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): sh('pm', 'grant', PK, 'android.permission.' + p)
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); turn(0)
print('cameras of this Android:', [l.strip() for l in sh('dumpsys', 'media.camera').splitlines() if 'Number of camera' in l], flush=True)
start(True); look('p'); turn(1); print('   ', run("[innerWidth,innerHeight,document.documentElement.dataset.v,!!document.querySelector('.cab-x')].join()"), flush=True)
# the first time: Android asks, he says no, then yes
pick(1); time.sleep(3); shot('ask'); a = answer('Deny'); time.sleep(3); top = (sh('dumpsys', 'activity', 'activities').split('mResumedActivity')[-1].splitlines() or [''])[0]; again = PK not in top; check('refused: Android is not asked again by itself', not again, top)
if again: answer('Deny', 'Deny & don’t ask again'); time.sleep(3)
s = seen(); print('   no:', a, s, flush=True); check('Android asks for the camera', a == 'tapped Deny', a)
check('refused: the cab says what to do, no endless Wait', bool(s) and s[-1][0] == 'lost' and 'not allowed' in s[-1][2], s); shot('refused')
run(REC + "document.querySelector('.cab-msg').click();'ok'"); time.sleep(3); a = answer('While using the app', 'Allow', 'Only this time'); time.sleep(6); s = seen(); print('   yes:', a, s, flush=True)
check('asked again and allowed: the picture of this phone is in the cab', a.startswith('tapped') and any(x[0] == 'live' and x[1] == 'This phone' for x in s), s); shot('live')
# with the permission given: turned back to Model settings the camera is off, sideways it is on again, on both sides
turn(0); time.sleep(2); r = run("[document.documentElement.dataset.v,document.documentElement.classList.contains('cam-live')].join()"); check('upright on Model settings: no camera behind the page', r == 'medit,false', r)
for side in (1, 3):
    run(REC + "'ok'"); turn(side); time.sleep(3); s = live(); check('turned sideways again (%d): the picture comes by itself' % side, any(x[0] == 'live' for x in s), s); turn(0)
run("mk6Go('drive');" + REC + "'ok'"); time.sleep(1); s = live(); check('upright on Drive: the picture too', any(x[0] == 'live' for x in s), s)
# a restart as he does it: the app is closed with the camera on, opened again, and goes to Drive
sh('input', 'keyevent', 'HOME'); time.sleep(3); sh('am', 'force-stop', PK); subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(12); run(REC + "var g=document.getElementById('gSkip');g&&g.click();mk6Go('drive');'ok'"); time.sleep(1); s = live()
if not any(x[0] == 'live' for x in s):
    print('   ', run("[document.documentElement.dataset.v,document.hidden,navigator.mediaDevices?1:0,(document.querySelector('.cab-msg')||{}).textContent].join('|')")); print(subprocess.run("adb logcat -d | grep -i 'camera\\|VideoCapture\\|permission' | tail -40", shell=True, capture_output=True, text=True).stdout[-5000:]); print(sh('dumpsys', 'media.camera')[:1800], flush=True); shot('restart')
check('after a restart: the picture comes by itself', any(x[0] == 'live' for x in s), s); start(False)
# back to the cards, sideways from Model settings: the sliders are drawn and drive by finger, three times there and back
for n in range(3):
    turn(0); look('p'); turn(1); turn(0); look(''); turn(1 if n % 2 == 0 else 3)
    r = json.loads(run("JSON.stringify([innerWidth>innerHeight,!!document.querySelector('.cab-x'),window.devicePixelRatio].concat([].map.call(document.querySelectorAll('#boardGrid .bdw[data-k=s]'),function(e){var i=e.querySelector('input'),q=e.querySelector('.bdv').getBoundingClientRect();return [i.style.getPropertyValue('--g').trim(),q.left+q.width/2,q.top+q.height/2]})))") or '[]'); at = ' (time %d)' % (n + 1)
    check('cards sideways, no trace of the cab' + at, r[:2] == [True, False], r); check('both sliders are drawn' + at, len(r) == 5 and all(x[0] != '' for x in r[3:]), r); n == 0 and shot('cards')
    for x, c in zip(r[3:], (5, 4)):
        d = r[2]; run("window.__m=0;clearInterval(window.__mi);window.__mi=setInterval(function(){__m=Math.max(__m,__t.rt.t[%d])},40);'ok'" % c); X, Y = int(x[1] * d), int(x[2] * d); sh('input', 'swipe', str(X), str(Y), str(X), str(Y - int(60 * d)), '900'); time.sleep(1); m = run("[Math.round(__m),__t.rt.t[%d]].join()" % c)
        check('slider %s drives by finger and is 0 again%s' % ('ABCDEF'[c], at), m and int(m.split(',')[0]) > 10 and m.split(',')[1] == '0', m)
print('%d faults' % len(bad)); turn(0); sys.exit(1 if bad else 0)

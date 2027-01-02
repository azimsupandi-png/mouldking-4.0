# Build 395 on a real Android 11 with its own old WebView: My models by finger. The fling and the snap are the phone's own, and so is the long press,
# whose end must not press a row of the menu that opens under the finger. Exit code 1 = no.
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; bad = []
sh = lambda *a: subprocess.run(['adb', 'shell'] + [str(x) for x in a], capture_output=True, text=True).stdout
def check(n, ok, info=''): print(('PASS ' if ok else 'FAIL ') + n + ('' if ok else ' -> ' + repr(info)[:600]), flush=True); ok or bad.append(n)
def shot(n):
    p = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout; open('/tmp/%s.png' % n, 'wb').write(p)
    subprocess.run('convert /tmp/%s.png -resize 640x640 -quality 75 /tmp/%s.jpg' % (n, n), shell=True); print('SHOT carousel-%s.jpg %s' % (n, base64.b64encode(open('/tmp/%s.jpg' % n, 'rb').read()).decode()), flush=True)
N = ['MkV Control+', 'Excavator', 'Xiaomi Hub', 'Mouldking 6.0', 'Car', 'Crane', 'Truck', 'Robot']
ST = {'active': 'm3', 'profiles': [{'id': 'm%d' % (i + 1), 'name': n, 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'dgv': 2, 'board': []}} for i, n in enumerate(N)], 'prefs': {'seen': True, 'wn': 9999}}
LOOK = """(function(){var l=document.getElementById('mList'),c=[].slice.call(l.querySelectorAll('.cf-s')),o={ver:(navigator.userAgent.match(/Chrome\\/(\\d+)/)||[])[1],v:document.documentElement.getAttribute('data-v'),act:__t.store.active,n:c.length,w:innerWidth,h:innerHeight,r:devicePixelRatio,pop:!!document.querySelector('.mm-pop'),ov:!!document.querySelector('.pk-ov'),down:window.__dn||null};if(!c.length) return JSON.stringify(o);
 var p=c[0].getBoundingClientRect().width,f=c.findIndex(function(e){return e.classList.contains('cf-on')}),k=c[f].querySelector('.v2-mcard'),b=k.getBoundingClientRect(),t=k.querySelector('.v2-thw');t=t?t.getBoundingClientRect():b;
 o.at=l.scrollLeft/p;o.front=f;o.id=k.getAttribute('data-pid');o.card=[b.left,b.top,b.right,b.bottom].map(Math.round);o.pic=[Math.round(t.width),Math.round(t.height)];o.side=f+1<c.length?getComputedStyle(c[f+1].firstChild).transform.indexOf('matrix3d')===0:null;return JSON.stringify(o)})()"""
def look(name=''):
    r = {}
    for _ in range(3):
        r = json.loads(run(LOOK) or '{}')
        if r: break
    print('  ', name, json.dumps(r), flush=True); return r
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): sh('pm', 'grant', PK, 'android.permission.' + p)
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', '0')
sh('am', 'start', '-W', '-n', PK + '/.MainActivity'); time.sleep(12)
run("window.mk6Flush&&mk6Flush();localStorage.setItem('mk6v2',atob('%s'));localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999');localStorage.setItem('mk6hint_mhold','1');location.href='index.html?mk6test';'ok'" % base64.b64encode(json.dumps(ST).encode()).decode()); time.sleep(9)
run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});mk6Go('models');document.addEventListener('pointerdown',function(e){window.__dn=[e.clientX,e.clientY]},true);'ok'"); time.sleep(2)
r = look('opened'); shot('open'); check('My models stands as a carousel, the model in use in front', r.get('n') == 9 and r.get('id') == 'm3', r)
if r.get('n'):
    check('the picture of the front card is square and the card beside is turned', abs(r['pic'][0] - r['pic'][1]) < 30 and r['side'], r)
    d = r['r']; sh('input', 'tap', int(r['w'] * d * .3), int(60 * d)); time.sleep(1); q = look('a tap to measure'); oy = 60 - (q['down'] or [0, 60])[1]
    X = lambda x: int(x * d); Y = lambda y: int((y + oy) * d); cy = (r['card'][1] + r['card'][3]) / 2; mid = r['w'] / 2
    sh('input', 'swipe', X(r['w'] * .8), Y(cy), X(r['w'] * .35), Y(cy), 700); time.sleep(2); s = look('a slow swipe'); shot('swipe'); check('a slow swipe moves the cards, rests on one and changes no model', s['front'] > r['front'] and abs(s['at'] - s['front']) < .05 and s['act'] == 'm3' and s['v'] == 'models', s)
    sh('input', 'swipe', X(r['w'] * .3), Y(cy), X(r['w'] * .9), Y(cy), 90); time.sleep(2.5); q = look('a quick swipe'); check('a quick swipe flings back and rests on a card', q['front'] < s['front'] and abs(q['at'] - q['front']) < .05, q)
    run("mk6Go('models');'ok'"); time.sleep(1.5); q = look('the model in use again')
    sh('input', 'swipe', X(mid), Y(cy), X(mid), Y(cy), 1100); time.sleep(1.5); m = look('held'); shot('menu'); check('hold opens the menu; the lift of the finger presses nothing', m['pop'] and not m['ov'] and m['v'] == 'models' and m['n'] == 9, m)
    run("document.querySelector('.mm-dim').click();'ok'"); time.sleep(1); i = q['front']
    sh('input', 'tap', X(r['w'] * .95), Y(cy)); time.sleep(2); s = look('a tap beside'); check('a tap on the card beside brings it to the front, no more', s['front'] == i + 1 and s['v'] == 'models' and s['act'] == 'm3', s)
    sh('input', 'tap', X(mid), Y(cy)); time.sleep(2); t = look('a tap in front'); check('a tap on the front card opens its model', t['v'] == 'drive' and t['act'] == s['id'], t)
print('%d faults' % len(bad)); sys.exit(1 if bad else 0)

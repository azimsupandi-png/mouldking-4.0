# Build 365 on a real Android WebView: copy, open Claude (app missing, then on the phone), and paste, with real taps and Android's own clipboard.
# A second copy of this app under Claude's package name stands in for the Claude app: it opens, and it puts the answer on the clipboard itself.
import json, os, subprocess, sys, time, base64
sys.path.insert(0, os.path.dirname(__file__))
_r = subprocess.run
def quick(a, **k):
    k.setdefault('timeout', 45)
    try: return _r(a, **k)
    except subprocess.TimeoutExpired: print('TIMEOUT', str(a)[:140], flush=True); return subprocess.CompletedProcess(a, 1, '' if k.get('text') else b'', '')
subprocess.run = quick
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; CL = 'com.anthropic.claude'; STUB = sys.argv[1]; bad = []
sh = lambda *a: subprocess.run(['adb', 'shell'] + list(a), capture_output=True, text=True).stdout
def check(n, ok, info=''): print(('PASS ' if ok else 'FAIL ') + n + ('' if ok else ' -> ' + repr(info)[:600]), flush=True); ok or bad.append(n)
def top(): 
    l = [x for x in sh('dumpsys', 'activity', 'activities').splitlines() if 'ResumedActivity' in x]; return l[0].strip() if l else ''
def shot(n):
    p = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout; open('/tmp/%s.png' % n, 'wb').write(p)
    subprocess.run('convert /tmp/%s.png -resize 360x -quality 70 /tmp/%s.jpg' % (n, n), shell=True); print('SHOT %s.jpg %s' % (n, base64.b64encode(open('/tmp/%s.jpg' % n, 'rb').read()).decode()) if os.path.exists('/tmp/%s.jpg' % n) else 'no picture', flush=True)
OFF = [0, 0]; OLDWV = False
def rect(q, t=''): return json.loads(run("(function(){var e=[].filter.call(document.querySelectorAll(%s),function(e){return e.getClientRects().length&&e.textContent.trim().indexOf(%s)===0}).pop();if(!e) return 'null';e.scrollIntoView({block:'nearest'});var r=e.getBoundingClientRect();return JSON.stringify([(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio])})()" % (json.dumps(q), json.dumps(t))) or 'null')
def tap(q, t='', wait=2):
    r = rect(q, t)
    if not r: check('there is a ' + q + ' ' + t, False); return
    # the WebView of the Android 11 image is version 83 (2020): it cannot draw the app's sheets where they belong, so there the button is pressed by the page
    if OLDWV: run("[].filter.call(document.querySelectorAll(%s),function(e){return e.getClientRects().length&&e.textContent.trim().indexOf(%s)===0}).pop().click();'ok'" % (json.dumps(q), json.dumps(t))); time.sleep(wait); return
    sh('input', 'tap', str(int(r[0] + OFF[0])), str(int(r[1] + OFF[1]))); time.sleep(wait)
def start(fresh=True):
    subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(12 if fresh else 3)
    # a cold start on a busy emulator can take longer: wait for the page itself, at most a minute
    for i in range(20):
        if run("String(!!(window.mk6Go&&document.getElementById('seqNew')))") == 'true': break
        print('the page is not ready yet', flush=True); time.sleep(3)
def prep():
    run("window.onerror=function(m){(window.__er=window.__er||[]).push(m)};var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});mk6Go('d-seq');'ok'")
    run("window.__pt=null;document.addEventListener('pointerdown',function(e){window.__pt=[e.clientX*devicePixelRatio,e.clientY*devicePixelRatio]},true);'ok'")
    # where the page starts on the screen: a tap on the empty title row
    r = rect('#seqCard .sq-hd'); sh('input', 'tap', str(int(r[0])), str(int(r[1] + 100))); time.sleep(1); p = json.loads(run('JSON.stringify(window.__pt)') or 'null'); OFF[0], OFF[1] = (r[0] - p[0], r[1] + 100 - p[1]) if p else (0, 0); print('page offset', OFF, flush=True)
def ask(): run("document.getElementById('seqNew').scrollIntoView({block:'center'});'ok'"); tap('#seqNew'); shot('emu-new'); tap('.pk-it', 'Ask Claude'); print('sheets', run("JSON.stringify([[].map.call(document.querySelectorAll('.pk-ov'),function(e){return e.textContent.slice(0,40)}),window.__pt,window.__er,document.documentElement.dataset.v])"))
sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', '0')
# a new phone shows 'Viewing full screen, Got it' once over a full-screen app; until it is gone Android gives no app behind it the clipboard (seen on 15 and 16)
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): sh('pm', 'grant', PK, 'android.permission.' + p)
subprocess.run(['adb', 'uninstall', CL], capture_output=True); start(); prep()
PH = run("[innerWidth,innerHeight,devicePixelRatio,navigator.userAgent.replace(/.*(Android [0-9]+).*(Chrome.[0-9]+).*/,'$1 $2')].join(' ')") or ''; OLDWV = int((PH.split('Chrome/') + ['0'])[1][:3] or 0) < 90; print('phone', PH, 'old WebView, no real taps' if OLDWV else 'real taps')
W = 'Pandu segi empat, kemudian angkat lengan'
# 1 the Claude app is not on the phone
ask(); run("var t=document.getElementById('clW');t.value=%s;t.dispatchEvent(new Event('input',{bubbles:true}));'ok'" % json.dumps(W)); shot('emu-ask'); tap('.cl-b', 'Copy and open Claude', 4); a = top(); shot('emu-web')
check('no Claude app: another app (the browser) gets the website, MK6 does not crash', PK not in a and a != '', a); check('MK6 is still alive', sh('pidof', PK).strip() != '')
L = subprocess.run(['adb', 'logcat', '-d'], capture_output=True, text=True).stdout; check('it is the address of Claude', 'dat=https://claude.ai/' in L, [x for x in L.splitlines() if 'act=android.intent.action.VIEW' in x][-3:])
start(False); a = run("[document.getElementById('clW')&&document.getElementById('clW').value,MK6Bridge.clipRead().length,MK6Bridge.clipRead().slice(-%d)].join('|')" % len(W)) or ''; check('back in MK6: the sheet and the wish are still there, the text is on the clipboard', a.startswith(W) and a.endswith(W) and int(a.split('|')[1]) > 2500, a)
# 2 the Claude app is on the phone; Android closes MK6 behind it
subprocess.run(['adb', 'install', '-r', STUB], capture_output=True); tap('.cl-b', 'Copy and open Claude', 6); a = top(); check('with the Claude app: that app opens', CL + '/' in a, a)
P0 = "MK6Bridge.clipRead()"
ANS = 'Model akan memandu.\n\n```\nprogram("From the app")\nstart():\n  repeat(2):\n    drive(forward, 50, 1)\n  stop(all)\nend\n```\nSelamat mencuba!'
def stub(code):
    js_ = base64.b64encode(code.encode()).decode(); subprocess.run(['adb', 'shell', "am start -W -n %s/%s.MainActivity --es mk6_js \"eval(atob('%s'))\"" % (CL, PK, js_)], capture_output=True); time.sleep(4)
time.sleep(8); subprocess.run(['adb', 'logcat', '-c']); stub("'got:'+MK6Bridge.clipRead().length"); L = subprocess.run(['adb', 'logcat', '-d', '-s', 'MK6TEST:I'], capture_output=True, text=True).stdout; check('the other app can paste what MK6 copied', 'got:' in L and int(L.split('got:')[1].split('"')[0]) > 2500, L[-300:])
stub("MK6Bridge.clipWrite(%s)" % json.dumps(ANS)); sh('am', 'kill', PK); start(); 
k = run("String(!!document.getElementById('clW'))"); print('after am kill the sheet is open:', k)
if k != 'true': prep(); ask()
a = run("document.getElementById('clW').value"); check('the wish is kept', a == W, a)
n = run("document.querySelectorAll('#sqList .sq-it').length"); tap('.cl-b', 'Paste the answer', 5); shot('emu-check')
a = run("[!!document.querySelector('.pge.clk'),document.querySelector('.pge-nm')&&document.querySelector('.pge-nm').value,document.querySelector('.cl-k .t')&&document.querySelector('.cl-k .t').textContent,document.querySelector('.pge-run')&&document.querySelector('.pge-run').offsetWidth,document.querySelectorAll('.pge .blocklyDraggable').length>3].join('|')") or ''
check('a real tap on Paste reads the answer another app copied, text around it and all; blocks, no Play', a.startswith('true|From the app|From Claude.') and a.endswith('|0|true'), a)
tap('.cl-k .cl-b', 'Keep', 3); a = run("[!document.querySelector('.pge.clk'),document.querySelector('.pge-run').offsetWidth>0,document.querySelector('.pge-run').textContent].join('|')"); shot('emu-kept'); check('Keep: saved, Play is there, not running', a == 'true|true|Play', a)
sh('am', 'force-stop', PK); start(); prep(); a = run("document.getElementById('sqList').textContent"); check('it is still there after the app was closed', 'From the app' in (a or ''), a)
# 3 a wrong answer, then a clipboard with no text
stub("MK6Bridge.clipWrite('program(\"X\")\\nstart():\\n  fly(9)\\nend')"); start(False); ask(); tap('.cl-b', 'Paste the answer', 3); a = run("document.querySelector('.cl-e')&&document.querySelector('.cl-e').textContent"); shot('emu-bad'); check('a wrong answer is refused with its line', 'no block called fly' in (a or '') and 'Line 3' in a, a)
tap('.cl-b', 'Copy the fix', 5); a = top(); check('the fix goes back to the Claude app', CL + '/' in a, a); start(False); a = run(P0); check('the fix is on the clipboard', 'Send the whole program again' in (a or ''), a)
a = run('JSON.stringify(window.__er||[])'); check('no page errors', a == '[]', a); L = subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True, text=True).stdout; check('no crash', 'FATAL EXCEPTION' not in L, L[-500:])
print('%d failed' % len(bad)); sys.exit(1 if bad else 0)

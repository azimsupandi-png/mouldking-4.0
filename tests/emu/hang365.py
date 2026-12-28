# Does the phone stop answering when the block editor opens? The same loop for a ready example (edit) and for a pasted answer (paste).
import base64, json, subprocess, sys, time, os
sys.path.insert(0, os.path.dirname(__file__))
_r = subprocess.run
def quick(a, **k):
    k.setdefault('timeout', 30)
    try: return _r(a, **k)
    except subprocess.TimeoutExpired: print('TIMEOUT', str(a)[:110], flush=True); return subprocess.CompletedProcess(a, 1, '' if k.get('text') else b'', '')
subprocess.run = quick
import js
run = js.run; MODE = sys.argv[1]; PK = 'com.azimsupandi.mk6console'
ANS = 'program("From the app")\nstart():\n  repeat(2):\n    drive(forward, 50, 1)\n  stop(all)\nend\n'
def alive():
    t = time.time(); r = subprocess.run(['adb', 'shell', 'echo', 'ok'], capture_output=True, text=True); return r.stdout.strip() == 'ok', round(time.time() - t, 1)
def dead(n):
    print('HANG', MODE, 'round', n, flush=True); print(_r('adb devices; top -bn1 | head -15; free -m; df -h / | tail -1', shell=True, capture_output=True, text=True, timeout=60).stdout, flush=True); sys.exit(1)
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): subprocess.run(['adb', 'shell', 'pm', 'grant', PK, 'android.permission.' + p])
subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True)
for i in range(30):
    if run("String(!!(window.mk6Go&&document.getElementById('seqNew')))") == 'true': break
    time.sleep(2)
run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});mk6Go('d-seq');'ok'")
PICK = "[].filter.call(document.querySelectorAll('.pk-it'),function(e){return e.textContent.indexOf(%s)>=0})[0].click();'ok'"
for n in range(1, 11):
    t = time.time(); run("document.getElementById('seqNew').click();'ok'"); time.sleep(.8)
    if MODE == 'paste':
        run(PICK % "'Ask Claude'"); time.sleep(.8); run("MK6Bridge.clipWrite(%s);'ok'" % json.dumps(ANS))
        run("[].filter.call(document.querySelectorAll('.cl-b'),function(e){return e.textContent.indexOf('Paste the answer')===0})[0].click();'ok'")
    else: run(PICK % "'Patrol'")
    a, d = alive(); time.sleep(1.5); s = run("[!!document.querySelector('.pge'),document.querySelectorAll('.pge .blocklyDraggable').length].join()") if a else None
    p = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    if s is None or len(p) < 1000: dead(n)
    print('round', n, s, 'answer in', d, 's, round', round(time.time() - t, 1), 's, picture', len(p), flush=True)
    run("mk6Back();'ok'"); time.sleep(.5); a, d = alive()
    if not a: dead(n)
print('OK', MODE, 'ten rounds', flush=True)

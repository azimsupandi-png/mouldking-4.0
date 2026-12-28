# Where does the clipboard stop on Android 15: at MK6's write, at its read, or in the test phone itself?
import os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
_r = subprocess.run
def quick(a, **k):
    k.setdefault('timeout', 30)
    try: return _r(a, **k)
    except subprocess.TimeoutExpired: print('TIMEOUT', str(a)[:110], flush=True); return subprocess.CompletedProcess(a, 1, '' if k.get('text') else b'', '')
subprocess.run = quick
import js
run = js.run; PK = 'com.azimsupandi.mk6console'
ad = lambda *a: subprocess.run(['adb', 'shell'] + list(a), capture_output=True, text=True).stdout
say = lambda *a: print('CLIP', *a, flush=True)
def log(n):
    o = subprocess.run(['adb', 'logcat', '-d'], capture_output=True, text=True).stdout.splitlines()
    for x in [x for x in o if 'lipboard' in x or 'ClipData' in x][-25:]: say(n, x[:260])
ad('pm', 'grant', PK, 'android.permission.ACCESS_FINE_LOCATION')
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE'): ad('pm', 'grant', PK, 'android.permission.' + p)
ad('am', 'start', '-W', '-n', PK + '/.MainActivity')
for i in range(30):
    if run("String(!!(window.mk6Go&&document.getElementById('seqNew')))") == 'true': break
    time.sleep(2)
say('android', ad('getprop', 'ro.build.version.release').strip(), 'focus:', [x.strip()[:120] for x in ad('dumpsys', 'window').splitlines() if 'mCurrentFocus' in x], 'page focus', run('document.hasFocus()'))
say('appops', ad('cmd', 'appops', 'get', PK, 'READ_CLIPBOARD').strip(), ad('cmd', 'appops', 'get', PK, 'WRITE_CLIPBOARD').strip())
say('1 write and read at once:', run("var w=MK6Bridge.clipWrite('hello one');w+' / '+MK6Bridge.clipRead()")); log('1')
time.sleep(3); say('2 read 3 s later:', run("'['+MK6Bridge.clipRead()+']'")); log('2')
say('3 again:', run("var w=MK6Bridge.clipWrite('hello two');w+' / '+MK6Bridge.clipRead()"))
# the phone's own copy and paste, without MK6's code: a text box, select all, cut, paste
run("var t=document.createElement('textarea');t.id='zz';t.style.cssText='position:fixed;left:0;top:200px;width:300px;height:80px;z-index:99999';document.body.appendChild(t);t.focus();t.value='own text';t.select();'ok'")
ad('input', 'tap', '100', '240'); time.sleep(1); run("zz.focus();zz.select();'ok'"); ad('input', 'keyevent', '277'); time.sleep(1); a = run("'['+zz.value+']'"); ad('input', 'keyevent', '279'); time.sleep(1)
say('4 the phone cuts, box is', a, 'and pastes, box is', run("'['+zz.value+']'"), 'MK6 reads', run("'['+MK6Bridge.clipRead()+']'")); log('4')
say('5 clipboard service:', ad('dumpsys', 'clipboard')[:600])

# The Error log on a real Android WebView: does an error in the app's own file say what broke, where, and in which build, and does it fit at every Text size? Exit code 1 = no.
import json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; bad = []
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): subprocess.run(['adb', 'shell', 'pm', 'grant', PK, 'android.permission.' + p], capture_output=True)
subprocess.run(['adb', 'shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0']); subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(14)
if run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});mk6Go('h-diag');document.getElementById('errClear').click();'ok'") != 'ok': print('the app did not start'); sys.exit(2)
def check(name, ok, info=''): print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else ' -> %s' % json.dumps(info)[:600]), flush=True); ok or bad.append(name)
# a tap: Share report cannot read the phone's name for a moment
run("Object.defineProperty(navigator,'userAgent',{configurable:true,get:function(){return null}});setTimeout(function(){document.getElementById('diagShare').click()},50);setTimeout(function(){delete navigator.userAgent},400);'ok'"); time.sleep(1)
# a message of the hub, called by Android itself: the page finds none of its parts for a moment
run("mk6Go('home');window.__q=document.querySelector;document.querySelector=function(){return null};setTimeout(function(){document.querySelector=window.__q.bind(document)},0);window.onHubState('connecting');'ok'", wait=1); time.sleep(1)
run("onHubState('stopped');'ok'")
SEE = "(function(){document.getElementById('errBox').open=true;return JSON.stringify([].map.call(document.querySelectorAll('#errCards .err-card'),function(c){return [c.querySelector('b').textContent,c.querySelector('.err-t > span').textContent]}))})()"
run("mk6Go('h-diag');'ok'"); time.sleep(1); run(SEE); time.sleep(2); c = json.loads(run(SEE) or '[]'); print('Error log', json.dumps(c), flush=True)
if not c: print('nothing broke, so there is nothing to read'); sys.exit(2)
check('a tap: the page, what broke and what the error was', any(x[0] == 'Link diagnostics' and x[1].startswith('A tap or swipe did not finish.') and "'replace'" in x[1] for x in c), c)
check('a hub message: the page, what broke and what the error was', any(x[0] == 'Home' and x[1].startswith('A hub message was not handled.') and 'null' in x[1] for x in c), c)
check('no entry says only Script error.', not any('Script error' in x[1] for x in c), c)
t = run("var z='';document.execCommand=function(){z=document.activeElement.value;return true};document.getElementById('errCopy').click();JSON.stringify(z)") or ''; print('Copy errors', t, flush=True)
check('Copy errors: phone, build, page and place in the code', all(x in t for x in ('MK6 Console build', 'Android', 'Chrome/', 'page h-diag', '(app.js:')), t)
FIT = """(function(){var o=[],n=0;document.querySelectorAll('#errCards .err-card').forEach(function(c){var q=c.getBoundingClientRect();c.querySelectorAll('b,span,small').forEach(function(e){[].forEach.call(e.getClientRects(),function(k){n++;if(k.right>q.right-6||k.left<q.left+6||k.bottom>q.bottom||k.top<q.top) o.push(e.textContent.slice(0,20))})})});return JSON.stringify([n,innerWidth,document.documentElement.scrollWidth<=innerWidth,o])})()"""
for f in (90, 100, 120):
    run("mk6Go('s-disp');document.querySelector('#sTextSeg [data-f=\"%d\"]').click();mk6Go('h-diag');'ok'" % f); time.sleep(2); r = json.loads(run(FIT) or '[0]'); check('fits at Text size %d' % f, r[0] > 0 and r[2] and not r[3], r)
run("mk6Go('s-disp');document.querySelector('#sTextSeg [data-f=\"100\"]').click();mk6Go('h-diag');document.getElementById('errClear').click();'ok'")
print('%d faults' % len(bad)); sys.exit(1 if bad else 0)

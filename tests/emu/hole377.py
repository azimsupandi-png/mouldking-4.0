# The front camera on a real Android: does the phone tell the page where the hole is, and does Programs use the strip beside it, upright, on both sides,
# and turned straight from one side to the other, which changes no size? Android's own pretend camera holes are switched on. Exit code 1 = no.
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; bad = []; seen = set()
sh = lambda *a: subprocess.run(['adb', 'shell'] + list(a), capture_output=True, text=True).stdout
def check(n, ok, info=''): print(('PASS ' if ok else 'FAIL ') + n + ('' if ok else ' -> ' + repr(info)[:500]), flush=True); ok or bad.append(n)
def shot(n):
    p = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout; open('/tmp/%s.png' % n, 'wb').write(p)
    subprocess.run('convert /tmp/%s.png -resize 640x640 -quality 75 /tmp/%s.jpg' % (n, n), shell=True); print('SHOT hole-%s.jpg %s' % (n, base64.b64encode(open('/tmp/%s.jpg' % n, 'rb').read()).decode()), flush=True)
def turn(r): sh('settings', 'put', 'system', 'user_rotation', str(r)); time.sleep(4)
LOOK = """(function(){var p=document.querySelector('.pge.pgl'),b=window.MK6Bridge,c=b&&b.cutout?JSON.parse(b.cutout()):null;if(!p) return JSON.stringify({no:1});var s=getComputedStyle(document.querySelector('.pgl-safe')),
 K=[].slice.call(document.querySelectorAll('.pge-top button,.pge-find,.pgl-nm')).filter(function(e){return e.getClientRects().length}).map(function(e){var r=e.getBoundingClientRect();return [(e.getAttribute('aria-label')||'name').slice(0,8),r.left,r.top,r.right,r.bottom].map(function(v){return typeof v==='number'?Math.round(v):v})}),
 u=[];(c||[]).forEach(function(q){K.forEach(function(k){if(k[1]<q[2]&&k[3]>q[0]&&k[2]<q[3]&&k[4]>q[1]) u.push(k[0])})});var t=document.querySelector('.pge-top').getBoundingClientRect(),d=document.querySelector('.pgl-d').getBoundingClientRect();
 return JSON.stringify({w:innerWidth,h:innerHeight,safe:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft].map(parseFloat).map(Math.round),hole:c,cut:p.dataset.cut||'',sd:p.dataset.sd||'',bar:[t.left,t.top,t.right,t.bottom].map(Math.round),d:[d.left,d.top,d.right,d.bottom].map(Math.round),under:u})})()"""
def look(name):
    r = json.loads(run(LOOK) or '{}'); print('  ', name, json.dumps(r), flush=True); shot(name.replace(' ', '-')); return r
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): sh('pm', 'grant', PK, 'android.permission.' + p)
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); turn(0)
ALL = [l.split()[-1] for l in sh('cmd', 'overlay', 'list').splitlines() if 'cutout.emulation' in l]; print('pretend holes:', ALL, flush=True); HOLES = [x for x in ALL if x.split('.')[-1] in ('hole', 'narrow', 'tall', 'corner')]
if not HOLES: print('this Android has no pretend camera hole'); sys.exit(2)
def off():
    for x in ALL: sh('cmd', 'overlay', 'disable', x)
try:
    for o in HOLES:
        n = o.split('.')[-1]; off(); sh('am', 'force-stop', PK); sh('cmd', 'overlay', 'enable', o); time.sleep(3); turn(0); subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(14)
        run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});mk6Go('d-seq');'ok'"); time.sleep(1); run("document.getElementById('seqBlocks').click();'ok'"); time.sleep(5)
        for rot, way in ((0, 'upright'), (1, 'one side'), (3, 'the other side'), (1, 'and back'), (0, 'upright again')):
            turn(rot); r = look(n + ' ' + way); at = ' (%s, %s)' % (n, way); side = rot != 0
            if r.get('no') or not r: check('Programs is still open' + at, False, r); break
            check('the phone tells where the hole is' + at, bool(r['hole']) and all(q[0] < q[2] <= r['w'] + 1 and q[1] < q[3] <= r['h'] + 1 for q in r['hole']), r)
            if not r['hole']: continue
            q = r['hole'][0]
            # the pretend "hole" is 136 px wide and high, a fifth of this small screen; no phone has that. It shows that the place is told right when the phone turns, no more
            if q[2] - q[0] > 100 and q[3] - q[1] > 100: check('a hole this large: the screen stays as it was' + at, r['cut'] == '', r); continue
            check('no key under the hole' + at, not r['under'], r)
            if side and r['cut']:
                right = q[0] > r['w'] / 2; check('the keys stand on the side of the hole, over the whole height' + at, r['cut'] == 'strip' and r['sd'] == ('r' if right else 'l') and (r['bar'][2] >= r['w'] - 1 if right else r['bar'][0] <= 0) and r['bar'][3] - r['bar'][1] >= r['h'] - 1, r); seen.add('r' if right else 'l')
            elif r['cut']: check('the bar stands in the strip' + at, r['bar'][1] == 0 and r['bar'][3] <= max(54, r['safe'][0] + 1), r); seen.add('up')
            elif not side: check('no room beside the hole: the bar stands under it' + at, r['bar'][3] >= q[3] + 50, r)
    check('the strip was used upright, on the left and on the right', seen == {'up', 'l', 'r'}, seen)
    # Full screen off: the page lies beside the hole, so there is nothing to go round
    r = json.loads(run("MK6Bridge.immersive(false);'ok'") and (time.sleep(3) or run(LOOK)) or '{}'); print('   full screen off', json.dumps(r), flush=True); check('Full screen off: as without a hole', r.get('hole') == [] and r.get('cut') == '', r); run("MK6Bridge.immersive(true);'ok'")
finally: off(); turn(0)
print('%d faults' % len(bad)); sys.exit(1 if bad else 0)

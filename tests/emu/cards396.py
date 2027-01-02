# Build 396 on a real Android 11 with its own WebView: 20 models with photos of 1080 px on a page as wide as on Azim's OPPO. On 395 his phone had
# no graphics memory left, and cards stood there without a part of their frame. After every swipe the frame of the front card has to be there, all the way round,
# and the pictures have to be the small copies. Exit code 1 = no. The emulator can't show his 1240x2772 pixels (Android allows twice its own screen at most), so
# the lack of memory itself is made in tests/ui (t_bug395_frame), and how smooth it is only a real phone tells: this computer has no graphics chip.
import base64, io, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import js
run = js.run; PK = 'com.azimsupandi.mk6console'; bad = []
sh = lambda *a: subprocess.run(['adb', 'shell'] + [str(x) for x in a], capture_output=True, text=True).stdout
def check(n, ok, info=''): print(('PASS ' if ok else 'FAIL ') + n + ('' if ok else ' -> ' + repr(info)[:600]), flush=True); ok or bad.append(n)
def screen():
    open('/tmp/cards.png', 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
    r = subprocess.run('convert /tmp/cards.png -depth 8 rgb:/tmp/cards.rgb; identify -format "%w %h" /tmp/cards.png', shell=True, capture_output=True, text=True).stdout.split(); return int(r[0]), int(r[1]), open('/tmp/cards.rgb', 'rb').read()
ST = {'active': 'm10', 'profiles': [{'id': 'm%d' % (i + 1), 'name': 'Model %d' % (i + 1), 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'dgv': 2, 'board': []}} for i in range(20)], 'prefs': {'seen': True, 'wn': 9999}}
LOOK = """(function(){var l=document.getElementById('mList'),c=[].slice.call(l.querySelectorAll('.cf-s')),f=c.findIndex(function(e){return e.classList.contains('cf-on')}),o={n:c.length,w:innerWidth,r:devicePixelRatio,f:f,down:window.__dn||null};if(f<0) return JSON.stringify(o);
 var b=c[f].querySelector('.v2-mcard').getBoundingClientRect();o.at=l.scrollLeft/c[0].getBoundingClientRect().width;o.card=[b.left,b.top,b.right,b.bottom];o.pic=[].slice.call(l.querySelectorAll('.v2-mph')).map(function(e){return e.naturalWidth});o.px=Math.ceil(c[f].querySelector('.v2-thw').clientWidth*devicePixelRatio);return JSON.stringify(o)})()"""
look = lambda: json.loads(run(LOOK) or '{}')
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): sh('pm', 'grant', PK, 'android.permission.' + p)
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', '0')
try:
    sh('wm', 'size', '640x1280'); sh('wm', 'density', '284'); time.sleep(3); sh('am', 'start', '-W', '-n', PK + '/.MainActivity'); time.sleep(14)
    run("window.mk6Flush&&mk6Flush();localStorage.setItem('mk6v2',atob('%s'));localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999');localStorage.setItem('mk6hint_mhold','1');location.href='index.html?mk6test';'ok'" % base64.b64encode(json.dumps(ST).encode()).decode()); time.sleep(10)
    run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit').forEach(function(e){e.remove()});__t.store.profiles.forEach(function(p,i){var c=document.createElement('canvas'),g,k;c.width=c.height=1080;g=c.getContext('2d');for(k=0;k<700;k++){g.fillStyle='hsl('+(i*37+k*5)%360+',60%,'+(15+k%40)+'%)';g.fillRect(Math.random()*1080,Math.random()*1080,90,90)}p.cfg.photo=c.toDataURL('image/jpeg',.85)});mk6Go('home');mk6Go('models');document.addEventListener('pointerdown',function(e){window.__dn=[e.clientX,e.clientY]},true);'ok'", wait=20); time.sleep(20)
    r = look(); print('  ', json.dumps(r)[:500], screen()[:2], flush=True); check('20 models with photos stand as a carousel, as wide as on his phone', r.get('n') == 21 and 355 <= r['w'] <= 365, r)
    if r.get('card'):
        check('the cards show small copies of the photos', max(r['pic'][:8]) <= r['px'] * 1.2, [r['pic'], r['px']])
        # the tap goes to the empty part of the top bar
        d = r['r']; sh('input', 'tap', int(r['w'] * d * .75), int(36 * d)); time.sleep(1.5); q = look(); oy = 36 - (q['down'] or [0, 36])[1]; y = int(((r['card'][1] + r['card'][3]) / 2 + oy) * d); sh('dumpsys', 'gfxinfo', PK, 'reset')
        for k in range(6):
            a, c = (.2, .9) if k % 3 == 2 else (.85, .2); sh('input', 'swipe', int(r['w'] * d * a), y, int(r['w'] * d * c), y, 260); time.sleep(3); q = look(); W, H, D = screen()
            if not q.get('card'): check('swipe %d: My models is still there' % (k + 1), False, q); break
            L, T, R_, B = q['card']
            lum = lambda x, yy: max(D[(min(H - 1, int((yy + oy) * d)) * W + int(x * d)) * 3 + i] for i in range(3))
            miss = []
            for i in range(1, 24):
                yy = T + 20 + (B - T - 40) * i / 24
                for n, x in (('left', L + 1.5), ('right', R_ - 1.5)):
                    if max(lum(x + e, yy) for e in (-.6, 0, .6)) < 46: miss.append([n, round(yy - T)])
                xx = L + 20 + (R_ - L - 40) * i / 24
                if max(lum(xx, T + 1.5 + e) for e in (-.6, 0, .6)) < 46: miss.append(['top', round(xx - L)])
            check('swipe %d: the front card has its whole frame' % (k + 1), abs(q['at'] - q['f']) < .05 and len(miss) <= 3, [q['f'], q['at'], miss])
            if miss or k == 5: subprocess.run('convert /tmp/cards.png -resize 620x -quality 70 /tmp/cards.jpg', shell=True); print('SHOT cards-%d.jpg %s' % (k + 1, base64.b64encode(open('/tmp/cards.jpg', 'rb').read()).decode()), flush=True)
        print('\n'.join('   ' + l for l in sh('dumpsys', 'gfxinfo', PK).splitlines() if any(w in l for w in ('Total frames', 'Janky', 'percentile', 'Total GPU', 'Texture'))), flush=True); print('\n'.join('   ' + l for l in sh('dumpsys', 'meminfo', PK).splitlines() if any(w in l for w in ('Gfx', 'GL mtrack', 'EGL', 'TOTAL', 'Graphics')))[:900], flush=True)
except Exception:
    import traceback; traceback.print_exc(); sh('wm', 'size', 'reset'); sh('wm', 'density', 'reset'); sys.exit(2)  # the test itself broke: neither a pass nor a fault of the app
finally: sh('wm', 'size', 'reset'); sh('wm', 'density', 'reset'); time.sleep(3)
print('%d faults' % len(bad)); sys.exit(1 if bad else 0)

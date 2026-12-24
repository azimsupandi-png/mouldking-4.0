# Real touch drag of a widget in edit mode, sideways, on the Android emulator's own WebView (adb input swipe).
# Run twice: with build 342's touch rule, and with the rule as before 342 (touch-action pan-y), and print what the page saw.
import json, subprocess, time, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from js import run
sh = lambda *a: subprocess.run(['adb', 'shell'] + list(a), capture_output=True, text=True).stdout
sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', '1')
G = {'a': [0, 0, 12, 6], 'b': [12, 0, 12, 12], 'd': [24, 0, 12, 12], 'c': [36, 0, 12, 6], 'ab': [0, 6, 12, 18], 'e': [12, 12, 12, 12], 'cd': [36, 6, 12, 18]}
B = [dict(k='i', c=0, hz=1, w=1, lbl='Left wheel', g=G['a']), dict(k='f', c=1, w=1, lbl='Right wheel', g=G['b']), dict(k='f', c=3, w=1, lbl='Scoop', g=G['d']),
     dict(k='i', c=2, hz=1, w=1, lbl='Arm', g=G['c']), dict(k='xy', c=0, d=1, w=1, sw=1, lbl='Left wheel / Right wheel', g=G['ab']), dict(k='n', c=4, w=1, lbl='Winch', g=G['e']),
     dict(k='xy', c=2, d=3, w=1, sw=1, lbl='Arm / Scoop', g=G['cd'])]
seed = json.dumps({'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'My board', 'cfg': {'layout': 'board', 'hubs': [0, 1, 2], 'hubT': [6, 4, 6], 'board': B, 'dgv': 2}}], 'prefs': {'seen': True}})
time.sleep(8)
print('seed', run("localStorage.setItem('mk6v2',%s);setTimeout(function(){location.reload()},50);'ok'" % json.dumps(seed)))
time.sleep(9)
print('edit', run("""(function(){var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});
 mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();var m=document.getElementById('dbMore');m&&m.click();var e=document.getElementById('dbEdit');e&&e.click();
 return [document.documentElement.className.indexOf('dash')>=0,!!document.querySelector('.dw.dw-ed'),innerWidth,innerHeight,devicePixelRatio].join(' ')})()""", 1500, 6))
for mode in ['before342', 'build342']:
    css = "html:root.dash .dw.dw-ed{touch-action:pan-y!important}" if mode == 'before342' else ""
    r = run("""(function(){var s=document.getElementById('t342');if(!s){s=document.createElement('style');s.id='t342';document.head.appendChild(s)}s.textContent=%s;
 window.__ev=[];['pointerdown','pointermove','pointerup','pointercancel'].forEach(function(n){if(!window['__h'+n]){window['__h'+n]=1;window.addEventListener(n,function(e){var l=window.__ev;if(n!=='pointermove'||!l.length||l[l.length-1]!=='pointermove')l.push(n)},true)}});
 var d=[].slice.call(document.querySelectorAll('.dw.dw-ed'))[5];if(!d)return 'no widget';var q=d.getBoundingClientRect();window.__d=d;window.__q0=[q.left,q.top];
 return JSON.stringify({x:(q.left+q.width/2)*devicePixelRatio,y:(q.top+q.height/2)*devicePixelRatio,ta:getComputedStyle(d).touchAction,lbl:d.textContent.slice(0,12),dpr:devicePixelRatio})})()""" % json.dumps(css), 0, 4)
    print(mode, 'start', r)
    try: o = json.loads(r)
    except Exception: print('bad', r); continue
    # the WebView fills the screen sideways; finger moves right and a bit down over 1.2 s, like a real drag
    x, y = int(o['x']), int(o['y'])
    # like a finger: a little down first, then right and down, 30 steps over about 1.5 s
    pts = [(x, y + 4), (x + 1, y + 10), (x + 3, y + 16)] + [(x + 3 + i * 9, y + 16 + i * 4) for i in range(1, 28)]
    cmd = 'input motionevent DOWN %d %d; ' % (x, y) + ''.join('sleep 0.05; input motionevent MOVE %d %d; ' % p for p in pts) + 'input motionevent UP %d %d' % pts[-1]
    subprocess.run(['adb', 'shell', cmd])
    time.sleep(1.5)
    print(mode, 'events', run("JSON.stringify({ev:window.__ev,moving:window.__d.classList.contains('moving')})", 0, 4))
    run("location.reload();'r'", 0, 2); time.sleep(8)
    run("""(function(){mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();var m=document.getElementById('dbMore');m&&m.click();var e=document.getElementById('dbEdit');e&&e.click();return 'ok'})()""", 1500, 6)
sh('settings', 'put', 'system', 'user_rotation', '0')

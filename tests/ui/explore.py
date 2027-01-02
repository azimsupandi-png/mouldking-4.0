"""The explorer: goes through MK6 Console with a finger, as somebody who has never seen it, and says what is wrong and WHAT IT HAS NOT SEEN.
Nobody tells it which buttons there are: it finds every page, window and control in the app itself, presses each one with a real touch at the spot
where it lies, and follows where that leads. It was made after 394, when a fault in the guided tour had been there since build 270: 1,016 steps of the
older tests press with code, which also works on a button that lies outside the screen.

Rules that hold everywhere:  EDGE  a control or window lies inside the screen on all four sides, or can be scrolled to
  HIT   the finger really lands on it    EXIT  every window has a way out that a finger reaches    DEAD  a press does something
  STOP  a tap that stops the hub says so on the button    LOSS  a window with Save asks before it throws a change away
  QUIET something new was kept, and the screen says so    ERR   no error in the app
What it has not seen: every function and every message of the app that never ran while a finger was going round (Chromium counts them). Those are on
release/unreached.json with the reason; one that is not on that list makes the gate refuse the build, so a new part can't stay untested unnoticed.

  python3 tests/ui/explore.py                              everything
  python3 tests/ui/explore.py --world first --size oppo    one part            --app DIR another build            --json FILE"""
import argparse, asyncio, glob, json, os, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SIZES = {'oppo': (360, 805), 'wide': (413, 924), 'redmi': (393, 873), 'narrow': (310, 690), 'oppo-side': (805, 360), 'redmi-side': (873, 393), 'narrow-side': (690, 310)}
JS = open(os.path.join(HERE, 'explore.js'), encoding='utf-8').read()
CALLS = 'start send idle hallConfig hallPos hubFindEnds hubTurn hubLight hallZero hubId clearLog voiceStart voicePrep voiceStop logNote scanStop haptic volBoth setSysVol btEnable wdStart wdStop wdFind hapticLevel tilt immersive orient theme textZoom phoneHost phoneJoin phoneJoinAt phoneSend phoneDrop phoneStop shareFile shareImage keepAwake padRumble padLight padTilt padTouch btSettings exportFile importFile layoutDone lockAuth pickWallpaper autoBackup backupTo checkUpdate openUrl shortcuts remoteConnect appSettings'.split()
BRIDGE = """(function(){var C=window.__calls=[],b=window.MK6Bridge={};%s.forEach(function(n){b[n]=function(){C.push(n)}});
function ev(f,a,t){setTimeout(function(){try{window[f]&&window[f].apply(null,a)}catch(e){}},t||60)}
b.start=function(m){C.push('start:'+m);window.__on=1;ev('onHubState',['connecting'],40);ev('onHubState',['ready'],160)};b.stop=function(){C.push('stop');window.__on=0;ev('onHubState',['off'],30)};
b.stats=function(){return JSON.stringify({mode:'single',hubs:1,ok:120,fail:0,frames:130,watchdog:0,up:65000,lastFrameAgo:40,tx:1,err:0})};b.hubInfo=function(){return '[]'};b.remoteState=function(){return ''};
b.licence=function(n){return 'Licence text of '+n};b.lastCrash=function(){return ''};b.log=function(){return '12:00:01 Connect\\n12:00:02 Ready'};b.voiceAvail=function(){return true};b.sysVol=function(){return 60};b.cutout=function(){return ''};b.phoneName=function(){return 'Test phone'};
b.scanStart=function(){C.push('scanStart');window.__scan=1};b.scanStop=function(){C.push('scanStop');window.__scan=0};b.scanResults=function(){return JSON.stringify({scanning:!!window.__scan,err:0,list:window.__scan?[{a:'AA:BB:CC:DD:EE:01',n:'Technic Hub',r:-50,t:24},{a:'AA:BB:CC:DD:EE:02',n:'Mi_Builder_C1B',r:-60,t:31}]:[]})};
b.padCaps=function(){return '{}'};b.padBattery=function(){return ''};b.battery=function(){return 84};b.btOn=function(){return window.__bt!==false};b.lockCan=function(){return '{"bio":true,"pin":true}'};b.backupWhy=b.fileWhy=function(){return ''};b.backupList=function(){return '[]'};b.appInfo=function(){return '{"v":"1.4"}'};
b.clipWrite=function(t){window.__clip=t;C.push('clipWrite');return true};b.clipRead=function(){return window.__clip||''};b.openClaude=function(){C.push('openClaude');return 1};b.mediaBegin=function(){return 1};b.mediaChunk=b.mediaEnd=b.hubRename=b.hubTest=b.hubMotorTest=b.hubSendRaw=function(){C.push('hub');return true};
window.__log=[];})();""" % json.dumps(CALLS)
STOPWORDS = r'stop|disconnect|release|off\b|cancel|exit|delete|reset|e-stop|practice|restore|use|switch|type|^m\d|mk |lego|mi |h4|h6|template|×|close|remove|load|open|connect again'


def board(*w): return [dict({'w': 1, 'g': [0, 0, 12, 12]}, **x, lbl=x.get('lbl', 'W%d' % i)) for i, x in enumerate(w)]
def prof(i, name, b, hubT=(6, 6, 6), hubs=(0, -1, -1), **c): return {'id': 'm%d' % i, 'name': name, 'cfg': dict({'layout': 'board', 'hubs': list(hubs), 'hubT': list(hubT), 'board': b, 'dgv': 2}, **c)}


CAR = [{'k': 's', 'c': 0, 'w': 1}, {'k': 'j', 'c': 0, 'd': 1, 'w': 1}, {'k': 'l', 'c': 2, 'w': 1}, {'k': 'b', 'c': 0, 'w': 1}, {'k': 'e', 'w': 1}]
EXC = [{'k': 's', 'c': 0, 'w': 1}, {'k': 's', 'c': 1, 'w': 1}, {'k': 'd', 'c': 2, 'd': 5, 'e': 3, 'f': 4, 'w': 2}]
WORLDS = {  # where the finger starts. None = the app as it is just after it was installed
    'first': None,
    'car': dict(active='m1', profiles=[prof(1, 'Car', CAR), prof(2, 'Digger', EXC)], prefs={'seen': True, 'wn': 9999}),
    'lego': dict(active='m1', profiles=[prof(1, 'Lego car', CAR, (24, 6, 6))], prefs={'seen': True, 'wn': 9999}),
    'mi': dict(active='m1', profiles=[prof(1, 'Mi robot', CAR, (30, 31, 6), (0, 1, -1), hubA=[{'a': 'AA:BB:CC:DD:EE:03', 'n': 'Mibot'}, {'a': 'AA:BB:CC:DD:EE:02', 'n': 'Mi_Builder_C1B'}, None])], prefs={'seen': True, 'wn': 9999}),
    'cab': dict(active='m1', profiles=[prof(1, 'Digger', EXC, blook=2)], prefs={'seen': True, 'wn': 9999}),
}
# every kind of widget there is, as the code names them, eight to a board: a new kind is on a board here by itself
KINDS = list(dict.fromkeys(k for f in sorted(glob.glob(os.path.join(ROOT, 'app/src/main/js/*.js'))) for q in re.findall(r"(?:var KNAME=\{.*?\};|bdTypes *=.*?;|bdTypes\.push.*)", open(f, encoding='utf-8').read()) for k in re.findall(r"\['([a-z]{1,3})',|[{,]([a-z]{1,3}):'", q) for k in k if k and k not in ('lx', 'xy')))
PART = 7
for n in range(0, len(KINDS), PART):
    WORLDS['k%d' % (n // PART)] = dict(active='m1', prefs={'seen': True, 'wn': 9999}, profiles=[prof(1, 'Kinds', [dict({'k': k, 'c': 5 if k == 'l' else j % 6, 'd': (j + 1) % 6, 'w': 1}, **({'q': 'a1'} if k == 'pg' else {})) for j, k in enumerate(KINDS[n:n + PART])])])
KW = ' '.join(w for w in WORLDS if w[0] == 'k')


FULL = dict(rec=[{'id': 'r1', 'name': 'Garden lap', 'at': 1766800000000, 'btn': True, 'pts': [[0] + [0] * 18, [1500, 50] + [0] * 17, [3000, 50, -40] + [0] * 16, [4000] + [0] * 18]}, {'id': 'r2', 'name': 'Crane lift', 'at': 1766800000000, 'btn': False, 'pts': [[0] + [0] * 18, [4000] + [0] * 18]}], tilt={'on': True},
    seq=[{'id': 'a1', 'name': 'Patrol', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [], 'z': None, 'mk': []}, 'pg': {'v': 1, 's': [{'x': 10, 'y': 10, 'h': 1, 's': [{'t': 'wait', 'd': 1}]}]}}])
WORLDS['full'] = dict(active='m1', profiles=[prof(1, 'Car', CAR, **FULL), prof(2, 'Digger', EXC)], prefs={'seen': True, 'wn': 9999})
WORLDS['tech'] = dict(active='m1', profiles=[prof(1, 'Lego car', CAR, (24, 6, 6), (0, -1, -1), hubA=[{'a': 'AA:BB:CC:DD:EE:01', 'n': 'Technic Hub'}, None, None], pf=['lg_l', 'lg_l', 'lg_cd', 'lg_xl'])], prefs={'seen': True, 'wn': 9999})
SCOPES = {  # the app in parts, so that they can go side by side: which pages, which starts, the way in, and (size, hub linked). A page that no part holds is found by pages()
    'news': (r'^(home|drive)', 'car tech mi', []), 'guide': (r'guide', 'first', []), 'home': (r'^home(?!.*guide)', 'car', []), 'homel': (r'^home(?!.*guide)', 'full', ['Home'], 'oppo', True), 'hubs': (r'^h-hubs', 'car tech mi', ['Hubs & names']), 'tests': (r'^h-(wck|cal|bud|prob|help)', 'car', ['Home', 'Tests'], 'oppo', True), 'wire': (r'^h-(wire|diag)', 'car tech', ['Hub wiring']),
    'drive': (r'^drive(?!/edit)(?!.*(p3|pge|gEdit|chList|p4Feel))', 'car cab', ['Drive']), 'drivel': (r'^drive(?!/edit)(?!.*(p3|pge|gEdit|chList|p4Feel))', 'full tech mi', ['Drive'], 'oppo', True), 'side': (r'^\w+/side(?!/edit)', 'full cab', [], 'oppo-side', True), 'sedit': (r'^\w+/side/edit', 'full', ['More', 'Edit board'], 'oppo-side'), 'sbar': (r'^\w+/side/edit(?!.*(p3|msBar|gEdit|ch[LPS]|p4Feel|v2QS|pge|d-seq))', 'bar', ['More', 'Edit board'], 'oppo-side'), 'edit': (r'^drive(/edit|.*(gEdit|chList|p4Feel))(?!.*p3)', 'car', ['Drive', 'Edit board']),
    'kinds': (r'^drive(?!/edit)(?!.*(p3|pge|gEdit|chList|p4))', KW, ['Drive'], 'oppo', True), 'kset': (r'^drive(/edit|.*(gEdit|p4Feel|vsSheet|dsSheet|jc))(?!.*p3)', KW, ['Drive', 'Edit board']), 'pick': (r'p3', 'car', ['Drive', 'Edit board', 'Add a widget']),
    'models': (r'^(models|tpl)', 'car', ['Models']), 'medit': (r'^medit', 'car', ['Models', 'hold Car', 'Model settings']), 'chans': (r'^m-ch', 'car tech', ['Models', 'hold ', 'Model settings', 'Channels & motors']),
    'set': (r'^(settings|s-|m-app|m-log)', 'car', ['Settings']), 'safe': (r'^safety', 'car', ['Settings', 'Safety', 'Limits & auto-stop']), 'backup': (r'^backup', 'car', ['Settings', 'Backup & data']),
    'rec': (r'^(d-rec)', 'full', ['Drive', 'Record 2 recordings'], 'oppo', True), 'tools': (r'^m-tilt', 'full', ['Drive', 'Tilt steer On'], 'oppo', True), 'quick': (r'^d-qa', 'full', ['Drive', 'Quick actions 2'], 'oppo', True), 'pad': (r'^m-pad', 'car', ['Drive', 'Gamepad']), 'prog': (r'^d-seq(?!.*pge)', 'full', ['Drive', 'Programs'], 'oppo', True), 'block': (r'pge', 'full', ['Drive', 'Programs'])}

WORLDS['bar'] = dict(active='m1', profiles=[prof(1, 'Car', board({'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3}), **FULL), prof(2, 'Digger', EXC)], prefs={'seen': True, 'wn': 9999})  # one widget: what the tool bar of the phone held sideways leads to


class Explorer:
    def __init__(x, browser, app, world, size, secs, log=lambda *a: None, pre='', scope='', entry=(), linked=False, name=''):
        x.name = name; x.b, x.app, x.world, x.size, x.secs, x.log, x.pre, x.scope, x.entry = browser, app, world, size, secs, log, pre, scope, entry; x.first = WORLDS[world]['profiles'][0]['name'] if WORLDS[world] else ''
        x.faults = {}; x.states = {}; x.pressed = set(); x.found = {}; x.msgs = set(); x.cov = {}; x.resets = 0; x.presses = 0; x.linked = linked; x.hidden = {}; x.dead = set(); x.dull = {}; x.edited = ''; x.data = None; x.edge = {}; x.live = set(); x.shy = 0; x.bared = set(); x.T = {}
    def fault(x, kind, where, what):
        where = re.sub(r'^.* > ', '', where) if kind in ('EDGE', 'CUT') else where; k = '%s | %s | %s' % (kind, where, what) if kind != 'CUT' else 'CUT | %s | %s' % ('the narrowest screen' if 'narrow' in x.size else 'every screen', what)  # a window is the same window whatever page is under it
        if k not in x.faults: x.faults[k] = ' > '.join(a[1][:40] for a in x.path[-6:]) or 'start'; x.log('  ' + k)
    async def open(x):
        w, h = SIZES[x.size]; x.ctx = await x.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True)
        x.p = p = await x.ctx.new_page(); x.errs = []; x.dlg = []; x.path = []
        p.on('pageerror', lambda e: x.errs.append(str(e)[:160]))
        async def dialog(d):
            x.dlg.append(d.type + ': ' + d.message[:80]); await (d.accept('abc') if x.yes else d.dismiss())
        x.yes = False; p.on('dialog', lambda d: asyncio.ensure_future(dialog(d)))
        seed = '' if WORLDS[x.world] is None else "if(!localStorage.getItem('mk6v2')){localStorage.setItem('mk6v2',%s);localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999')}" % json.dumps(json.dumps(WORLDS[x.world]))
        back = "var s=sessionStorage.getItem('__back');if(s){sessionStorage.removeItem('__back');localStorage.clear();s=JSON.parse(s);for(var k in s) localStorage.setItem(k,s[k])}"
        await p.add_init_script(JS + BRIDGE + '{' + back + '}' + seed + x.pre); await p.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        x.cdp = await x.ctx.new_cdp_session(p); await x.cdp.send('Profiler.enable'); await x.cdp.send('Profiler.startPreciseCoverage', {'callCount': True, 'detailed': True})
        x.url = 'file://' + os.path.join(x.app, 'app/src/main/assets/index.html'); await p.goto(x.url); await x.ready()
        x.keep = await p.evaluate('JSON.stringify(Object.assign({},localStorage))')
        if not await x.go(x.entry): x.fault('ROUTE', x.scope, 'the way in is not there any more: ' + ' > '.join(x.entry))
        x.start = list(x.path)
    async def go(x, labels):
        """a way in by the words on the buttons, pressed by the finger like all the rest"""
        for w in labels:
            l = await x.p.evaluate('__look()'); how = 'hold' if w.startswith('hold ') else 'tap'; w = w.removeprefix('hold ') or x.first
            i = next((q for q in l['items'] if q['w'] == w), None) or next((q for q in l['items'] if q['w'].startswith(w)), None)
            if i and not await x.press(i, how):  # a message stands on it: closed first, as a person would
                hide = x.last.get('toast') and next((q for q in l['items'] if re.match(r'Hide this message|Close|×', q['w'])), None)
                if not hide or not await x.press(hide): return False
                l = await x.p.evaluate('__look()'); i = next((q for q in l['items'] if q['k'] == i['k']), None)
                if not i or not await x.press(i, how): return False
            elif not i: return False
        return True
    async def ready(x):
        await x.p.wait_for_function('window.mk6Ready===true', timeout=20000)
        if 'narrow' in x.size: await x.p.add_style_tag(content='body *{letter-spacing:.02em}')
        await x.p.wait_for_timeout(250); await x.still()
        if x.linked: await x.p.evaluate("document.getElementById('hubConn').click()"); await x.p.wait_for_timeout(500)
        await x.p.evaluate("window.__barB=(document.querySelector('header.bar')||{getBoundingClientRect:function(){return {bottom:0}}}).getBoundingClientRect().bottom")
    async def count(x):
        """which functions and messages of the app have run since the last time"""
        for s in (await x.cdp.send('Profiler.takePreciseCoverage'))['result']:
            if s['url'].endswith('/app.js'):
                for f in s['functions']:
                    for r in f['ranges']:
                        k = (r['startOffset'], r['endOffset'], f['functionName'] if r is f['ranges'][0] else None); x.cov[k] = x.cov.get(k, 0) + r['count']
    async def reset(x, path):
        """back to the start with everything as it was, and again along the way that led here"""
        x.resets += 1; await x.count(); x.path = []
        x.dlg = []
        await x.p.evaluate("s=>sessionStorage.setItem('__back',s)", x.keep); await x.p.reload(); await x.ready(); x.errs.clear()
        for key, label, how in path:
            if how == 'back': x.path.append((key, label, how)); await x.p.evaluate('window.mk6Back&&mk6Back()'); await x.still(); continue
            l = await x.p.evaluate('__look()'); i = next((q for q in l['items'] if q['k'] == key), None)
            if i and not await x.press(i, how):  # a message stands on it: closed first, as a person would
                hide = x.last.get('toast') and next((q for q in l['items'] if re.match(r'Hide this message|Close|×', q['w'])), None)
                if not hide or not await x.press(hide): return False
                l = await x.p.evaluate('__look()'); i = next((q for q in l['items'] if q['k'] == i['k']), None)
                if not i or not await x.press(i, how): return False
            elif not i: return False
        return True
    async def touch(x, px, py, ms=45, feel=False):
        await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': px, 'y': py, 'id': 1}]}); await x.p.wait_for_timeout(ms); x.felt = await x.p.evaluate('__sig()') if feel else None; await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    async def press(x, i, how='tap'):
        r = await x.p.evaluate('i=>__reach(i)', i['i'])
        if not r.get('gone') and not r['ok'] and not r.get('by'):  # the bar at the top slides away while the page goes down: a finger goes up first
            await x.p.evaluate('scrollTo(0,0)'); await x.still(); r = await x.p.evaluate('i=>__reach(i)', i['i'])
        if r.get('gone') or not r['ok']: x.last = r; return False
        x.presses += 1; x.path = x.path + [(i['k'], i['w'], how)]; x.last = r
        if i['tag'] == 'SELECT':
            await x.p.evaluate("i=>{var e=__els[i],n=e.selectedIndex;e.selectedIndex=(n+1)%e.options.length;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}", i['i'])
        elif i['t'] in ('text', 'search', 'number', 'tel', 'textarea', 'password'):
            await x.touch(r['x'], r['y']); await x.p.evaluate("()=>{var a=document.activeElement;if(a&&a.type==='number') a.select()}"); await x.p.keyboard.type('12' if i['t'] in ('number', 'tel') else 'abc')
            await x.p.evaluate("()=>document.activeElement&&document.activeElement.blur()")
        elif i['t'] == 'range':
            a, b = r['r'][0] + 6, r['r'][2] - 6; y = (r['r'][1] + r['r'][3]) / 2; n = {'id': 1}
            await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': (a + b) / 2, 'y': y, **n}]})
            for q in (.55, .65, .75): await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': a + (b - a) * q, 'y': y, **n}]})
            await x.p.wait_for_timeout(40); await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        elif i['t'] == 'drag' and how == 'tap':  # a stick, a wheel, a lever: pushed aside and let go
            n = {'id': 1}; await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': r['x'], 'y': r['y'], **n}]})
            for q in (8, 18, 30): await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': r['x'] + q * .6, 'y': r['y'] - q, **n}]}); await x.p.wait_for_timeout(16)
            await x.p.wait_for_timeout(60); x.felt = await x.p.evaluate('__sig()'); await x.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else: await x.touch(r['x'], r['y'], 45 if how == 'tap' else 760, i['bd'] or i['hold'])
        await x.still(); return True
    async def still(x):
        """until the screen has come to rest, a second and a half at most"""
        a = None
        for _ in range(20):
            await x.p.wait_for_timeout(65); b, m = await x.p.evaluate('[__sig(),__moving()]')
            if a == b and not m: return
            a = b
    async def look(x):
        l = await x.p.evaluate('__look()'); s = l['state']; new = s not in x.states
        for f in l['faults']: x.fault('EDGE', s, re.sub(r'(past the screen: \w+).*', r'\1', f[6:]))
        for i in l['items']:
            if i['bad']: x.fault('EDGE', s, i['k'] + ' ' + re.sub(r' \(.*?\)', '', i['bad'][6:]))
        if not new and len(x.path) < len(x.states[s]): x.states[s] = list(x.path)
        if new:
            x.states[s] = list(x.path)
            for c in await x.p.evaluate('__cut()'): x.fault('CUT', s, c)
            if l['modal']:
                ok = False
                for i in l['items']:
                    if not i['bad'] and (await x.p.evaluate('i=>__reach(i)', i['i'])).get('ok'): ok = True; break
                if not ok: await x.p.wait_for_timeout(700); ok = (await x.p.evaluate('__look()'))['state'] != s  # a window that was just leaving
                if not ok: x.fault('EXIT', s, 'no control in the window on top can be reached: the app is stuck')
        if any(i['bar'] and i['k'] != 'v2Pill' and 'tab' in i['k'] + i['cls'] + i['tag'] for i in l['items']): x.bared.add(s)
        for i in l['items']: x.found.setdefault('bar' if i['bar'] else s, {})[i['k']] = i['w']
        return l
    def todo(x, l):
        o = []
        for i in l['items']:
            if i['bad']: x.pressed.add(((l['state'], i['k']) if not i['bar'] else ('bar', i['k']), 'tap')); continue  # it has its EDGE fault; no finger gets there
            k = (l['state'], i['k']) if not i['bar'] else ('bar', i['k'])  # the bar is the same on every page: once in each part
            if x.name == 'kinds' and not i['bd'] or x.name == 'kset' and not l['modal'] and not (i['ed'] and not re.search(r'Earlier|Later|Duplicate|Copy|Remove|Rename|earlier|later', i['w'])): x.pressed.add((k, 'tap')); continue  # these parts are about the widgets alone
            if i['n'] > 3: continue  # a long row of the same thing: the first three stand for it
            if (k, 'tap') not in x.pressed: o.append((i, 'tap'))
            elif i['hold'] and (k, 'hold') not in x.pressed and i['tag'] not in ('INPUT', 'SELECT'): o.append((i, 'hold'))
        LAST = lambda q: 2 if re.fullmatch(r'Save( changes)?|Done|OK', q[0]['w']) else 1 if re.fullmatch(r'×|✕|Close|Cancel|Back|the dark beside the window', q[0]['w']) else 0
        if l['modal']: o.sort(key=LAST)  # first everything in the window, then the ways out: so × meets a window with something changed in it
        return o
    def way(x, a, goals):
        """the shortest way from window a to one that still has something to press, over what has been pressed before"""
        Q, seen = [(a, [])], {a}
        for s, p in Q:
            if s in goals: return p, s
            if len(p) < 6:
                for (k, how), (t, w) in list(x.edge.get(s, {}).items()) + (list(x.edge.get('bar', {}).items()) if s in x.bared else []):
                    if t not in seen: seen.add(t); Q.append((t, p + [(k, w, how)]))
        return None, None
    async def run(x):
        """depth first, one finger: press what this state has not had pressed, and go on from wherever that leads"""
        t0 = time.time(); await x.open(); l = await x.look(); tries = back = 0
        while time.time() - t0 < x.secs:
            T = x.todo(l) if re.search(x.scope, l['state']) else []
            if not T:  # nothing left here: the nearest known state that still has something
                s = l['state']; rest = [k for k in x.found.get(s, {}) if ((s, k), 'tap') not in x.pressed]
                if rest:
                    x.T['at ' + s] = x.T.get('at ' + s, 0) + 1
                    if x.T['at ' + s] > 2: x.pressed.update(((s, k), 'tap') for k in rest); x.shy += len(rest)  # it was there once and not again, three times over: words that changed, a row that went
                open_ = {s for s in x.states if s != l['state'] and s not in x.dead and re.search(x.scope, s) and any(((s, k), 'tap') not in x.pressed and not re.search(r'~([4-9]|\d\d)$', k) for k in x.found.get(s, {}))}
                if not open_: break
                way, to = x.way(l['state'], open_)
                if way and tries < 3:  # by the way a person would walk back
                    for key, label, how in way:
                        i = next((q for q in l['items'] if q['k'] == key), None); was = 'bar' if i and i['bar'] and i['k'][:6] != 'v2Pill' else l['state']
                        if not i or not await x.press(i, how): x.edge.get(was, {}).pop((key, how), None); break
                        l = await x.look()
                        if l['state'] != x.edge.get(was, {}).get((key, how), ('',))[0]: x.edge.get(was, {}).pop((key, how), None); break
                    tries = 0 if l['state'] == to else tries + 1
                    continue
                if not way and back < 4:  # the phone's own Back: it has to lead out of everything
                    back += 1; was = l['state']; x.path = x.path + [('~back', 'phone Back', 'back')]; await x.p.evaluate('window.mk6Back&&mk6Back()'); await x.still(); l = await x.look()
                    if l['state'] != was: continue
                x.log('  RESET from %s (way %s, back %s) to %s' % (l['state'], bool(way), back, sorted(open_)[:4])); tries = back = 0; n = min(open_, key=lambda s: len(x.states[s])); ok = await x.reset(list(x.states[n])); l = await x.look()
                if not ok or l['state'] != n:
                    x.T[n] = x.T.get(n, 0) + 1
                    if x.T[n] > 2: x.dead.add(n)  # three times on the way and never there: it counts as not reached
                continue
            back = 0; i, how = T[0]; s = l['state']; key = ('bar' if i['bar'] else s, i['k']); x.pressed.add((key, how)); before = await x.p.evaluate('[__sig(),__calls.filter(c=>c!=="send"&&!/^(haptic|logNote|idle|keepAwake|hapticLevel)/.test(c)).length,__toast(),__calls.length,!!window.__on]'); n0 = len(x.errs); d0 = len(x.dlg); x.yes = False
            x.log('  %s | %s %s' % (s, how, i['k'])); ok = await x.press(i, how)
            if not ok:
                if not x.last.get('gone') and not x.last.get('toast'): x.fault('HIT', s, '%s lies under %s' % (i['k'], x.last.get('by') or 'something, or outside the screen'))
                l = await x.look(); continue
            after = await x.p.evaluate('[__sig(),__calls.filter(c=>c!=="send"&&!/^(haptic|logNote|idle|keepAwake|hapticLevel)/.test(c)).length,__toast(),__calls.slice(%d),!!window.__on]' % before[3])
            if len(x.errs) > n0: x.fault('ERR', s, i['k'] + ': ' + x.errs[-1])
            if after[2]: x.msgs.add(after[2])
            same = after[:2] == before[:2] and len(x.dlg) == d0 and after[2] == before[2]
            if not same: x.live.add(i['k'].split('|')[0] + ('' if '|' in i['k'] and not i['cls'] else '|' + i['cls']))
            if how == 'tap' and same and i['t'] not in ('range', 'drag', 'text', 'search', 'number', 'tel', 'textarea', 'password') and not i['on'] and not ((i['bd'] or i['hold']) and x.felt != before[0]): x.dull[key] = (i, list(x.path))
            if how == 'hold' and not same and key in x.dull: x.hidden[key] = x.dull.pop(key)[0]['w']
            if 'stop' in after[3] and before[4] and not re.search(STOPWORDS, i['w'], re.I): x.fault('STOP', s, '%s: one tap ends the link to the hub, and the button does not say so' % i['k'])
            a = l; l = await x.look(); x.edge.setdefault('bar' if i['bar'] and i['k'][:6] != 'v2Pill' else s, {})[(i['k'], how)] = (l['state'], i['w']); saves = any(re.fullmatch(r'Save( changes)?', q['w']) for q in a['items'])
            if l['state'] == s and saves and not same and i['t'] != 'search': x.edited = s
            elif re.fullmatch(r'×|✕|Close|Back|the dark beside the window', i['w']) and s == x.edited and l['state'] != s:
                if len(x.dlg) == d0 and not after[2] and await x.p.evaluate('__data()') == x.data: x.fault('LOSS', s, '%s throws the change away without a word (the window has Save)' % i['k'])
            if l['state'] != s: x.edited = ''; x.data = await x.p.evaluate('__data()') if not x.edited else x.data
            g = await x.p.evaluate('__grown()')
            if g and after[2] == before[2] and not await x.p.evaluate('__toast()') and l['state'] == s: x.fault('QUIET', s, '%s: something new was kept (%s) and the screen does not say so' % (i['k'], g))
        for (s, k), (i, p) in x.dull.items():
            if i['k'].split('|')[0] + ('' if '|' in i['k'] and not i['cls'] else '|' + i['cls']) in x.live: continue  # its like did something: this one was at its end, or had nothing to do just then
            if re.search(r'^(sqList|pk-list|wrTidy|pge-ib\.pgl-fit)\||\|Stop$', k.split('~')[0]): continue  # a list already on this line, a table already tidy, a program that already fills the screen, nothing running: nothing to see
            x.path = p; x.fault('DEAD', s, k + ' does nothing that can be seen')
        await x.count(); x.t = time.time() - t0; x.left = sum(1 for s in x.found for k in x.found[s] if re.search(x.scope, s) and s not in x.dead and ((s, k), 'tap') not in x.pressed and not re.search(r'~([4-9]|\d\d)$', k)); await x.ctx.close()
        return x


# what the hub and the phone can tell the app by themselves. Nobody presses anything for these, so the finger can't find them: they are sent one by one
DENY = "window.MK6Bridge.start=function(){__calls.push('start');setTimeout(()=>onHubState('denied'),60)};"
NEWS = {'the permission is refused': DENY + "document.getElementById('hubConn').click()", 'the link fails': "window.MK6Bridge.start=function(){__calls.push('start');setTimeout(()=>onHubState('error'),60)};document.getElementById('hubConn').click()",
        'linked': "document.getElementById('hubConn').click()", 'the link is lost': "document.getElementById('hubConn').click();setTimeout(()=>onHubState('error'),500)", 'hub 1 is lost': "document.getElementById('hubConn').click();setTimeout(()=>onHubState('error:0'),500)", 'Bluetooth goes off': "window.__bt=false;onAppEvent('bt0')", 'Bluetooth comes back': "onAppEvent('bt0');setTimeout(()=>onAppEvent('bt1'),200)",
        'Bluetooth goes off while linked': "document.getElementById('hubConn').click();setTimeout(()=>{window.__bt=false;onAppEvent('bt0');onAppEvent('btoff')},500)", 'the phone battery is low': "window.MK6Bridge.battery=()=>9;document.getElementById('hubConn').click()", 'a shared model arrives': "window.onSharedModel&&onSharedModel('abc')", 'an update is there': "window.onUpdate&&onUpdate('{\"v\":\"9.9\",\"u\":\"\"}')", 'a file could not be read': "window.onFileResult&&onFileResult('import','error')",
        'a file is saved': "window.onFileResult&&onFileResult('export','ok')", 'a volume key': "window.mk6VolUp&&mk6VolUp('Volume Down')", 'Bluetooth comes back after a link': "document.getElementById('hubConn').click();setTimeout(()=>{window.__bt=false;onAppEvent('bt0');onAppEvent('btoff')},500);setTimeout(()=>{window.__bt=true;onAppEvent('bt1')},700)", 'E-Stop from outside': "window.onAppEvent&&onAppEvent('estop')", 'a second phone asks': "window.onPhoneLink&&onPhoneLink('192.168.1.5',8123,'ABCD')"}
CARDS = """()=>[...document.querySelectorAll('#bdNoHub,#hAlerts>*,[role=alert],[role=alertdialog],.cab-msg,#nhConn,.v2-al')].filter(e=>e.getClientRects().length&&(e.innerText||'').trim()).map(e=>[e.innerText.replace(/\\s+/g,' ').trim(),[...e.querySelectorAll('button')].filter(b=>b.getClientRects().length&&!/^(×|✕|Close|Hide.*)$/.test((b.innerText||b.getAttribute('aria-label')||'').trim())).map(b=>b.innerText.replace(/\\s+/g,' ').trim())])"""


async def news(x, part=None):
    """CARD: a message whose own words fit its button; LOOP: a message whose only button brings the same message back, with no other way out"""
    t0 = time.time(); pages = ['drive'] if 'side' in x.size else ['home', 'drive']
    if part is None:  # four at a time
        xs = [Explorer(x.b, x.app, x.world, x.size, x.secs, x.log, scope=x.scope, linked=False, name='news') for _ in range(4)]; await asyncio.gather(*[news(y, n) for n, y in enumerate(xs)])
        for y in xs:
            for a in ('faults', 'states', 'found'): getattr(x, a).update(getattr(y, a))
            x.msgs |= y.msgs; x.presses += y.presses; x.resets += y.resets
            for k, v in y.cov.items(): x.cov[k] = x.cov.get(k, 0) + v
        x.t = time.time() - t0; x.left = 0; return x
    await x.open()
    for name, js in list(NEWS.items())[part::4]:
        for pg in pages:
            await x.reset([]); await x.p.evaluate("p=>{window.__on=0;mk6Go(p)}", pg); await x.still(); await x.p.evaluate("j=>{new Function(j)()}", js); await x.p.wait_for_timeout(900); await x.still()
            x.path = [('', name, 'news'), ('', 'on ' + pg, 'news')]; t = await x.p.evaluate('__toast()'); t and x.msgs.add(t); l = await x.look()
            for text, btn in await x.p.evaluate(CARDS):
                if re.search(r'\b(tap|press) below\b', text) and btn and all(re.match(r'(Stop|Cancel)', b) for b in btn): x.fault('CARD', pg, '%s: says "tap below" over the button "%s"' % (name, btn[0]))
                if len(btn) == 1:
                    i = next((q for q in l['items'] if q['w'] == btn[0]), None); n = await x.p.evaluate('__calls.length')
                    if i and await x.press(i):
                        await x.p.wait_for_timeout(700); again = await x.p.evaluate(CARDS); l = await x.look()
                        if [text, btn] in again and re.search(r'try again', btn[0], re.I): x.fault('LOOP', pg, '%s: "%s" brings the same message back, and there is no other way out' % (name, btn[0]))
            if x.errs: x.fault('ERR', pg, name + ': ' + x.errs[-1]); x.errs.clear()
    await x.count(); x.t = time.time() - t0; x.left = 0; await x.ctx.close(); return x


def report(x): return dict(world=x.world, size=x.size, secs=round(x.t, 1), presses=x.presses, resets=x.resets, states={s: [a[1][:30] for a in p] for s, p in x.states.items()}, controls=sum(len(v) for v in x.found.values()), left=x.left, lost=sorted(x.dead), hidden=sorted('%s | %s' % k for k in x.hidden), faults=x.faults, msgs=sorted(x.msgs), words={s: sorted(set(v.values())) for s, v in x.found.items()})


PAGES = {'Settings': r'^(settings|s-)', 'Home': r'^home', 'Drive': r'^drive|^d-', 'Models': r'^models', 'My models': r'^models', 'Hub wiring': r'^h-wire', 'Hubs & names': r'^h-hubs', 'Channels & motors': r'^m-ch', 'Limits & auto-stop': r'^safety', 'Edit board': r'^drive', 'Model settings': r'^medit'}


def ways(app, runs):
    """WAY: a message that sends somebody to a button: is there a button of that name, and is it on the page that the message names? ("Open Settings, tap Find
    hub" stood there from 260 to 394, and Settings has no Find hub). Only what the finger has seen counts"""
    W = {}
    for r in runs:
        for st, ws in r.get('words', {}).items(): W.setdefault(st, set()).update(re.sub(r'^[^A-Za-z]+', '', w).lower() for w in ws)
    every = {w for v in W.values() for w in v}; bad = []; known = lambda text, names: any(len(n) > 2 and (text.startswith(n) or n.startswith(re.split(r'[.,;:!?)]| to | and | at | in | on | then ', text)[0].strip())) for n in names)
    for f in sorted(glob.glob(os.path.join(app, 'app/src/main/js/*.js'))):
        for line in open(f, encoding='utf-8'):
            if re.match(r'\s*(//|\{b:\d)', line): continue
            for m in re.finditer(r"toast\('((?:[^'\\]|\\.)*)'|'((?:[^'\\]|\\.)*)'", line):
                t = (m.group(1) or m.group(2) or '').replace("\\'", "'").replace('\\u203a', '›')
                if ' ' not in t or '<' in t: continue
                pg = next((p for p in sorted(PAGES, key=len, reverse=True) if re.search(r'\b(?:[Oo]pen|[Ii]n|[Gg]o to) %s\b' % re.escape(p), t)), None)
                names = set().union(*[v for st, v in W.items() if re.search(PAGES[pg], st)]) if pg else every
                for c in re.findall(r'\b(?:[Tt]ap|[Pp]ress) (?:the )?(?=[A-Z+])(.{3,40})', t):
                    c = re.sub(r'^[^A-Za-z]+', '', c).lower()
                    if len(c) > 2 and not known(c, names): bad.append((os.path.basename(f), t[:120] + (' (looked on %s)' % pg if pg else '')))
    return sorted(set(bad))


def unreached(app, runs):
    """the functions and the messages of the app that never ran in any of these runs: [(file, what)]. Chromium counted, this only reads it"""
    src = open(os.path.join(app, 'app/src/main/assets/app.js'), encoding='utf-8').read(); N = {}; best = {}
    for r in runs:
        for a, b, n, c in r['cov']: N[a, b] = N.get((a, b), 0) + c; best.setdefault((a, b), n)
    at, pos = [], 0
    for f in sorted(glob.glob(os.path.join(app, 'app/src/main/js/*.js'))): at.append((pos, os.path.basename(f))); pos += len(open(f, encoding='utf-8').read())
    where = lambda o: next(f for p, f in reversed(at) if p <= o)
    fn = sorted(k for k in N if best[k] is not None); dead = [k for k in fn if not N[k]]; out = set(); ends = -1
    for a, b in dead:
        if a < ends: continue  # inside one that never ran either
        ends = b; out.add((where(a), best[a, b] or re.sub(r'\s+', ' ', src[max(0, a - 50):a + 40]).strip()))
    # a message: the smallest counted stretch round it says whether it ever came
    R = sorted(N, key=lambda k: k[1] - k[0]); import bisect
    big = [k for k in R if not N[k]]; said = []
    for m in re.finditer(r"toast\((.{0,12}?)(['\"])(.{6,70}?)\2", src):
        z = next((k for k in R if k[0] <= m.start() < k[1]), None)
        if z and not N[z] and not any(a <= m.start() < b for a, b in dead): said.append((where(m.start()), 'says: ' + m.group(3)))
    return sorted(out), sorted(set(said))


def handlers(app, runs):
    """THE INVENTORY: everything in the app that waits for a finger or for typing, taken from its own code, and whether the finger ever got there. [(file, words of the code, reached)]"""
    src = open(os.path.join(app, 'app/src/main/assets/app.js'), encoding='utf-8').read(); N, at, pos, o, seen = {}, [], 0, [], {}
    for r in runs:
        for a, b, n, c in r['cov']: N[a] = max(N.get(a, 0), c)
    for f in sorted(glob.glob(os.path.join(app, 'app/src/main/js/*.js'))): at.append((pos, os.path.basename(f))); pos += len(open(f, encoding='utf-8').read())
    for m in re.finditer(r"([\w$.'\[\]\-# ()\"=]{0,40})\.?addEventListener\('(click|change|input|pointerdown)',\s*(?=function)", src):
        t = re.sub(r'\s+', ' ', src[m.end():m.end() + 150]); body = re.sub(r'^function\(\w*\)\{', '', t)
        if re.match(r'(e\.(preventDefault|stopPropagation)\(\);?)*\}', body): continue  # it only keeps the touch to itself
        f = next(f for p, f in reversed(at) if p <= m.start()); k = '%s %s %s' % (m.group(1).strip()[-24:], m.group(2), body[:60]); seen[f, k] = n = seen.get((f, k), 0) + 1
        o.append((f, k + ('~%d' % n if n > 1 else ''), N.get(m.end(), 0) > 0))
    return o


EXTRA = 'guide news home homel drivel side edit medit set pick chans prog kinds kset models'.split()  # also on the narrowest screen, with letters a little wider than here
def runs(part=1, n=1):
    """all there is to walk, shared out over the jobs: (scope, world, size, linked)"""
    o = [(k, w, (v + ('oppo',))[3], len(v) > 4) for k, v in SCOPES.items() for w in v[1].split()]; o += [(k, w, 'narrow-side' if 'side' in s else 'narrow', l) for k, w, s, l in o if k in EXTRA]; return o[part - 1::n]


def pages(app, runs):
    """the pages that the app knows (its own list, V2PARENT) and that no walk has opened"""
    src = open(os.path.join(app, 'app/src/main/assets/app.js'), encoding='utf-8').read(); m = re.search(r'V2PARENT=\{(.*?)\}', src).group(1); al = set(re.findall(r"'?([\w-]+)'?:'", m)) | {'home', 'drive', 'models', 'settings'}
    seen = {re.split(r'[/ ]', w)[0] for r in runs for w in r.get('windows', r.get('states', ()))}; return sorted(al - seen - set(re.findall(r"if\(v==='([\w-]+)'\)\{?v='", src)))  # some names only lead on to another page


async def walk(app, todo, secs=300, par=3, say=print, v=False):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['MK6_CHROME'], 'args': ['--no-sandbox']} if os.environ.get('MK6_CHROME') else {})); sem = asyncio.Semaphore(par); out = []
        async def one(sc, w, s, linked):
            async with sem:
                x = Explorer(b, app, w, s, secs, print if v else (lambda *q: None), scope=SCOPES[sc][0], entry=SCOPES[sc][2], linked=linked, name=sc)
                try: await (news(x) if sc == 'news' else x.run())
                except Exception as e: x.fault('RUN', w, str(e)[:300]); x.t = 0; x.left = -1
                r = report(x); r['scope'] = sc; r['linked'] = linked; say(sc + ' %s %s%s: %d windows, %d controls, %d presses, %d times from the start again, %d left, %d faults, %.0f s' % (w, s, ' linked' if linked else '', len(r['states']), r['controls'], r['presses'], r['resets'], r['left'], len(r['faults']), r['secs']), flush=True); r['cov'] = [[*k, v] for k, v in x.cov.items()]; out.append(r)
        await asyncio.gather(*[one(*t) for t in todo]); await b.close()
    return out


async def main(a):
    o = [(k, w, s, l) for k in (a.scope.split(',') if a.scope else SCOPES) for w in (a.world.split(',') if a.world else SCOPES[k][1].split()) for s in (a.size or (SCOPES[k] + ('oppo',))[3]).split(',') for l in ([False, True] if a.link == 'both' else [a.link == 'on'] if a.link else [len(SCOPES[k]) > 4])]
    if a.part: o = runs(*map(int, a.part.split('/')))
    return await walk(a.app, o, a.secs, a.par, v=a.v)


if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('--app', default=ROOT); q.add_argument('--world'); q.add_argument('--scope'); q.add_argument('--part'); q.add_argument('--size'); q.add_argument('--secs', type=float, default=60); q.add_argument('--par', type=int, default=4); q.add_argument('--json'); q.add_argument('--link'); q.add_argument('-v', action='store_true')
    a = q.parse_args(); r = asyncio.run(main(a))
    if a.json: json.dump(r, open(a.json, 'w'), ensure_ascii=False)
    if not os.environ.get('MK6_MIN'):
        h = handlers(a.app, r); print('FINGER: %d of %d controls in the code reached' % (sum(z[2] for z in h), len(h)))
        f, m = unreached(a.app, r); print('NEVER RAN: %d functions, %d messages' % (len(f), len(m)))
        if a.json: json.dump({'controls': [z[:2] for z in h if not z[2]], 'functions': f, 'messages': m}, open(a.json + '.never', 'w'), ensure_ascii=False, indent=0)
    for f, t in ways(a.app, r): print('FOUND WAY | %s | no such button: %s' % (f, t))
    F = {}
    for z in r:
        for k, v in z['faults'].items(): F.setdefault(k, '%s %s %s: %s' % (z['scope'], z['world'], z['size'], v))
    for k in sorted(F): print('FOUND %s   [%s]' % (k, F[k]))

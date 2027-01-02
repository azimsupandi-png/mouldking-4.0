"""Build 368 (Azim: "Bukankah awak akan buat ujian semakan visual dengan build 366?"): the build before and this one, side by side.
Every page, and everything a tap on it opens (sheets, menus, the board, the block editor), is brought to the same state in both,
with the same clock and no animation. Compared: every pixel, what a finger hits (a grid of 7 px over the whole screen), and how
far each part scrolls. Any difference that is not in tests/ui/compare_allow.json is a fault.
Hidden in both, because they show the running time: the frame log and the 60-second line of Link diagnostics, the signal lines on Home.
With REST=1: Animations On next to Off in this build; REST=auto: next to Auto on a phone set to less motion (Azim, Dec 28 2026: Off showed the old cards).
PREFS='{"hc":true}': both under that setting of the app.
usage: OLD=<root of the build before> python tests/ui/compare.py <size> <dark|light> <off|mk|mi|c1|lego> [first letters of pages]"""
import asyncio, base64, io, json, os, re, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__)); NEW = os.environ.get('NEW', os.path.dirname(os.path.dirname(HERE))); OLD = os.environ.get('OLD', '')
OUT = os.environ.get('OUT', os.path.join(HERE, 'shots')); os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read(); G = {}; exec(src[src.index('STUB = """'):src.index('RESULTS = []')], G)
SIZE = {'oppo': (413, 924), 'redmi': (393, 873), 'narrow': (310, 690), 'oppo-side': (924, 413), 'redmi-side': (873, 393), 'narrow-side': (690, 310), 'hole': (360, 805), 'hole-side': (805, 360), 'hole-right': (805, 360)}
# build 377: a phone with a front camera hole, measured on the owner's OPPO: the strip it takes [top, right, bottom, left], and the hole in it. No size had one, so nobody saw that the strip stayed empty
HOLE = {'hole': ([41, 0, 0, 0], [162, 0, 193, 41]), 'hole-side': ([0, 0, 0, 41], [2, 159, 35, 192]), 'hole-right': ([0, 41, 0, 0], [770, 168, 803, 201])}
size, theme, hub = sys.argv[1:4]; W, H = SIZE[size]; TAG = '%s-%s-%s' % (size, theme, hub)
PAGES = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'm-ch', 'h-prob', 'h-help', 'h-wire', 'h-cal', 'h-wck', 'h-diag', 'h-hubs', 'd-rec', 'd-seq', 'd-qa',
         's-disp', 's-saf', 's-snd', 's-hub', 's-vib', 's-bat', 's-abt', 'safety', 'backup', 'm-tilt', 'm-pad', 'estop', 'cab']
if W > H: PAGES = ['drive', 'home', 'd-seq', 'm-tilt', 'blocks', 'estop', 'cab']  # sideways the app always shows the board; blocks: the block editor, opened from its bar. Until build 377 nobody looked at it sideways
if len(sys.argv) > 4: PAGES = [p for p in PAGES if p in sys.argv[4].split(',')]
PG = {'s': [{'x': 10, 'y': 10, 'h': 1, 's': [{'t': 'for', 's': [{'t': 'run', 'c': 0, 'p': 60, 'd': 1, 'e': 0}, {'t': 'wait', 'd': 1}, {'t': 'run', 'c': 1, 'p': -40, 'd': 1, 'e': 0}, {'t': 'wait', 'd': 2}]}]}]}
SEQ = [{'id': 'a1', 'name': 'Patrol', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [0], 'z': None, 'mk': []}, 'pg': PG}, {'id': 'a2', 'name': 'Empty', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [0], 'z': None, 'mk': []}}]
REC = [{'id': 'r1', 'name': 'Lap', 't': 1766800000000, 'dur': 4000, 'ev': [[0, 0, 50], [1500, 1, -40], [3000, 0, 0], [3900, 1, 0]]}]
BOARD = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'lbl': 'Drive'}, {'k': 'f', 'c': 0, 'w': 1, 'lbl': 'Left wheel'}, {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}, {'k': 'n', 'c': 1, 'w': 1}, {'k': 'pd', 'c': 0, 'w': 1}, {'k': 'dp', 'c': 0, 'd': 1, 'w': 1}, {'k': 'b', 'c': 0, 'w': 1}, {'k': 'st', 'c': 1, 'w': 1, 'gy': 1}]
T = {'off': [6, 40, 6], 'mk': [6, 40, 6], 'mi': [30, 30, 31], 'c1': [31, 6, 6], 'lego': [24, 25, 6]}[hub]
MI = '{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}'; C1 = '{mi:1,c1:1,mv:7400,bat:80,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,25]}'
LG = '{lego:1,bat:78,rssi:-60,dev:[47,46,47,37],spd:[0,0,0,0],pos:[0,12,0,null],stall:[0,0,0,0],btn:0,tilt:[3,-2],tip:0,sen:[null,null,null,[9,120]],al:[0,0,0,0],mv:7698,ma:120,tc:31,abs:[0,0,0,0]}'
INFO = {'off': '[]', 'mk': '[]', 'mi': '[%s,%s,%s]' % (MI, MI, C1), 'c1': '[%s]' % C1, 'lego': '[%s,%s]' % (LG, LG.replace('47,46,47,37', '46,46').replace('-60', '-70'))}[hub]
def state():
    cfg = {'layout': 'board', 'hubs': [0, 1, 2] if hub in ('off', 'mk', 'mi') else [0, 1, -1] if hub == 'lego' else [0, -1, -1], 'hubT': T, 'dgv': 2, 'board': BOARD, 'seq': SEQ, 'rec': REC, 'tilt': {'on': True}}
    if hub in ('mi', 'c1', 'lego'): cfg['hubA'] = [{'a': 'C4:7F:51:00:00:0%d' % i, 'n': n} for i, n in enumerate(['Mibot', 'Mibot', 'Mi_Builder_C1B'] if hub == 'mi' else ['Mi_Builder_C1B', '', ''] if hub == 'c1' else ['Technic Hub', 'City hub', ''])]
    return {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'Crane', 'cfg': cfg}, {'id': 'm2', 'name': 'Truck', 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'board': [], 'dgv': 2}}], 'prefs': dict({'seen': True, 'anim': 'ANIM', 'ui': theme}, **json.loads(os.environ.get('PREFS') or '{}'))}
# the one-time hint on My models goes at the first touch and comes back when a card's picture is drawn later: left out here; test_ui.py checks it (228)
INIT = G['STUB'] + "localStorage.clear();localStorage.setItem('mk6v2'," + json.dumps(json.dumps(state())) + ");localStorage.setItem('mk6guide','1');localStorage.setItem('mk6hint_mhold','1');" + """
MK6Bridge.orient=function(){};MK6Bridge.hallConfig=function(){};MK6Bridge.send=function(){};window.__hi=%s;MK6Bridge.hubInfo=function(){return JSON.stringify(__hi)};
(function(){var s=7;Math.random=function(){s=(s*16807)%%2147483647;return s/2147483647};if(window.crypto) crypto.getRandomValues=function(a){for(var i=0;i<a.length;i++) a[i]=Math.floor(Math.random()*256);return a}})();
(function(){var f=Element.prototype.animate;if(f) Element.prototype.animate=function(){var a=f.apply(this,arguments);try{a.finish()}catch(e){}return a}})(); /* moves made by the script end at once too; they run in real time */
if(navigator.mediaDevices) navigator.mediaDevices.getUserMedia=function(){return new Promise(function(){})};
window.open=function(){};HTMLAnchorElement.prototype.click=function(){};HTMLInputElement.prototype.showPicker=function(){};
addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}.toast,#toast,#lkSpark path,#log,.p2sig .well :is(path,polyline){visibility:hidden!important}';document.head.appendChild(s)});
window.__q='button,a[href],input,select,textarea,summary,label,[role=button],[role=tab],[role=switch],[role=slider],[role=radio],[onclick],.bdw,.v2-mcard';
window.__nm=function(e){return (e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:''))+'['+((e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,22))+']'};
window.__hits=function(){var o=[];for(var y=3;y<innerHeight;y+=7) for(var x=3;x<innerWidth;x+=7){var t=document.elementFromPoint(x,y);t=t&&t.closest(__q);o.push(t?__nm(t):'')}return o};
window.__scr=function(){var o=[];document.querySelectorAll('*').forEach(function(e){if(!e.clientHeight||e.closest('svg')) return;var s=getComputedStyle(e);if(/(auto|scroll)/.test(s.overflowX+s.overflowY)||e===document.scrollingElement){var a=e.scrollWidth-e.clientWidth,b=e.scrollHeight-e.clientHeight;if(/(auto|scroll)/.test(s.overflowX)&&a>0||b>0) o.push(__nm(e).split('[')[0]+' '+(/(auto|scroll)/.test(s.overflowX)?a:0)+','+b)}});return o};
/* what can be tapped now, on top; one or two of each kind. Numbered by their place in this list, not in the whole page: a new button on another, hidden page moved every number (374) */
window.__can=function(inSheet){document.querySelectorAll('[data-cmp]').forEach(function(e){delete e.dataset.cmp});var o=[],n={},root=inSheet?[].slice.call(document.querySelectorAll('.pk-ov,.gedit,#gEdit,.mm-pop,.lpmenu,.sq-menu,.qr-sh,.pge,#micTilt,[role=dialog]')).filter(function(e){return e.getClientRects().length&&!/block(ly)/i.test(e.getAttribute('class')||'')}).pop():document;if(!root) return o;
 [].slice.call(root.querySelectorAll('button,summary,[role=button],[role=tab],select,textarea,input[type=text],.v2-mcard,.bdw-chip.tap')).forEach(function(e,i){if(!e.getClientRects().length||e.disabled||e.closest('.v2-nav')&&document.documentElement.dataset.v!=='home') return;
  if(!inSheet&&e.closest('.v2-scr')&&e.closest('.v2-scr').hidden) return;var k=(e.id||'')+(typeof e.className==='string'?e.className.replace(/\\b(on|sel|used)\\b/g,''):'')+(e.parentElement.className||'');if(e.id?0:(n[k]=(n[k]||0)+1)>2) return;i=o.length;e.dataset.cmp=i;o.push([i,__nm(e)])});return o};
""" % INFO
REST = os.environ.get('REST')  # REST=1: this build only, Animations On next to Off; at rest nothing may differ but the setting itself
# What differs in every build, and in Animations On next to Off: the list of What's new; the setting's own row. All else comes from
# release/plan.json ("looks", written here by tools/gate.py). A line ends with " @size-theme-hub", so a difference can be meant for Light only.
ALWAYS = [r"\| s-abt > #sNew\["] if not REST else [r"#sAnim\[", r"^LOOK \| s-disp"]
_al = os.path.join(HERE, 'compare_allow.json')
if REST: INIT = INIT.replace("s.textContent='", "s.textContent='.v2-hubpic i,.tlh-ph{display:none!important}:root:not(#a):not(#b) .lv-stop{animation:none!important;filter:none!important}", 1)  # what never rests: the waves round the hub, the phone that rocks on Tilt steering and the red cards that blink while E-Stop is on; with motion off they stand still, drawn on purpose
ALLOW = [{'match': x} for x in ALWAYS] + (json.load(open(_al)) if os.path.exists(_al) and not REST else [])
found = {}; count = [0, 0]
async def opn(b, root, anim='on'):
    ctx = await b.new_context(reduced_motion='reduce' if anim == 'auto' else 'no-preference', viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=True, is_mobile=True, color_scheme=theme, timezone_id='UTC')
    pg = await ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)[:160])); pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.clock.install(time='2026-12-28T08:00:00Z'); await pg.clock.pause_at('2026-12-28T08:00:01Z'); await pg.add_init_script(INIT.replace('ANIM', anim))
    if size in HOLE:
        await pg.add_init_script('MK6Bridge.cutout=function(){return "[%s]"}' % json.dumps(HOLE[size][1])); pg.hole = await ctx.new_cdp_session(pg)
        await pg.hole.send('Emulation.setSafeAreaInsetsOverride', {'insets': dict(zip(('top', 'right', 'bottom', 'left'), HOLE[size][0]))})
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    pg.root = root; return ctx, pg
async def both(P, f): return await asyncio.gather(*[f(p) for p in P])
async def start(P):  # the two take the same number of steps, whichever loads faster, so every timer and every reading of a hub falls on the same moment in both
    async def load(pg):
        await pg.goto('file://' + pg.root + '/app/src/main/assets/index.html?mk6test')
        await pg.evaluate("Promise.all([...document.fonts].map(f=>f.load().catch(()=>0))).then(()=>1)")  # a note is folded by how wide its letters are
    await both(P, load); await asyncio.sleep(.4)  # the page's own files load in real time, its clock stands still until they are in
    for i in range(400):
        await both(P, lambda p: p.clock.run_for(500))
        if i >= 19 and all(await both(P, lambda p: p.evaluate('window.mk6Ready===true'))): break
        if i >= 19: await asyncio.sleep(.1)
    await both(P, lambda p: p.evaluate("var x=document.getElementById('gSkip');x&&x.click()"))
    if hub != 'off': await both(P, lambda p: p.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"))
    await both(P, lambda p: p.clock.run_for(6000))  # a LEGO hub's motors are named after its first readings
def small(im): im = im.convert('RGB'); im.thumbnail((1000, 1000)); q = io.BytesIO(); im.save(q, 'JPEG', quality=60); return q.getvalue()
def save(where, pics):
    a, c = pics; im = Image.new('RGB', (a.width * 2 + 10, max(a.height, c.height)), '#f0f'); im.paste(a, (0, 0)); im.paste(c, (a.width + 10, 0))
    bx = ImageChops.difference(a, c).convert('L').point(lambda v: 255 if v > 12 else 0).getbbox() if a.size == c.size else None
    if bx and bx[2] - bx[0] < 330 and bx[3] - bx[1] < 140:  # a small spot: also enlarged, one above the other
        z = [x.crop(bx).resize(((bx[2] - bx[0]) * 3, (bx[3] - bx[1]) * 3), Image.NEAREST) for x in (a, c)]; h = im.height
        o = Image.new('RGB', (max(im.width, z[0].width), h + z[0].height * 2 + 20), '#f0f'); o.paste(im, (0, 0)); o.paste(z[0], (0, h + 10)); o.paste(z[1], (0, h + 20 + z[0].height)); im = o
    f = '%s-%s.jpg' % (TAG, re.sub(r'[^\w]+', '_', where)[:80]); open(os.path.join(OUT, f), 'wb').write(small(im))
def note(kind, where, what, pics=None):
    line = '%s | %s | %s' % (kind, where, what)
    for a in ALLOW:
        if re.search(a['match'], line + ' @' + TAG):  # a difference that is meant: the first of each still goes into the pictures, to be looked at
            count[1] += 1
            if pics and not a.get('shown'): a['shown'] = 1; save('allowed-' + where, pics)
            return
    k = kind + re.sub(r'\d+', '#', what); found.setdefault(k, []).append(where)
    if len(found[k]) > 2: return
    print('DIFF', TAG, line, flush=True)
    if pics: save(where, pics)
async def see(p): return await p.screenshot(type='png'), await p.evaluate('__hits()'), await p.evaluate('__scr()')
def spots(a, c):
    d = ImageChops.difference(*(Image.open(io.BytesIO(x)).convert('RGB') for x in (a, c))).convert('L').point(lambda v: 255 if v > 12 else 0); return d.histogram()[255], d.getbbox()
def near(a, c):  # the same parts scroll, equally far (4 px either way is a line of live text)
    f = lambda x: (x.rsplit(' ', 1)[0], [int(v) for v in x.rsplit(' ', 1)[1].split(',')]); a, c = [f(x) for x in a], [f(x) for x in c]
    return [x[0] for x in a] == [x[0] for x in c] and all(abs(p - q) <= 4 for x, y in zip(a, c) for p, q in zip(x[1], y[1]))
async def look(P, where):
    count[0] += 1
    await both(P, lambda p: p.evaluate('window.mk6NoteFold&&mk6NoteFold()'))  # long notes fold at a moment that depends on when a hub's box was drawn, in every build
    for i in range(5):  # a clock, a battery or a reading can be a moment later in one of the two: more time for both, and a fault only if it stays
        A, C = await both(P, see); n = (0, None) if A[0] == C[0] else spots(A[0], C[0])
        if n[0] <= 60 and A[1] == C[1] and near(A[2], C[2]): return
        await both(P, lambda p: p.clock.run_for([1100, 700, 2500, 5200, 1900][i]))
        await both(P, lambda p: p.evaluate('window.mk6NoteFold&&mk6NoteFold()'))  # a hub's box that was drawn again meanwhile has its notes open until the next fold (377: seen in both directions)
    if n[0] > 60: note('LOOK', where, '%d px differ in %s' % n, tuple(Image.open(io.BytesIO(x[0])).convert('RGB') for x in (A, C)))
    if A[1] != C[1]:
        ch = {}; nx = len(range(3, W, 7))
        for i, (x, y) in enumerate(zip(A[1], C[1])):
            if x != y: ch.setdefault((x or 'nothing', y or 'nothing'), []).append((3 + i % nx * 7, 3 + i // nx * 7))
        for (x, y), at in ch.items(): note('TAP', where, '%s now %s, %d places at %s' % (x, y, len(at), at[0]))
    if not near(A[2], C[2]):
        t = await both(P, lambda p: p.evaluate("[...document.querySelectorAll('.v2-scr:not([hidden]) *,.pk-ov *,.gedit *')].filter(e=>e.getClientRects().length&&!e.closest('svg')).map(e=>e.tagName+'.'+(e.id||e.getAttribute('class')||'')+' '+Math.round(e.getBoundingClientRect().height)+' '+(e.children.length?'':e.textContent.slice(0,60)))"))
        print('  sizes that differ:', [x for x in zip(*t) if x[0] != x[1]][-4:], flush=True)
        note('SCROLL', where, '%s now %s' % ([x for x in A[2] if x not in C[2]], [x for x in C[2] if x not in A[2]]))
async def step(P, js, arg=None, ms=900):
    async def f(p):
        try: r = await p.evaluate(js, arg)
        except Exception as e: r = 'ERR ' + str(e)[:100]
        await p.clock.run_for(ms)
        for _ in range(100):  # the block editor loads its own files in real time
            if not await p.evaluate("!!document.querySelector('.pge-wait')&&document.querySelector('.pge-wait').getClientRects().length>0"): break
            await asyncio.sleep(.1); await p.clock.run_for(200)
        return r
    return await both(P, f)
CLICK = "i=>{const e=document.querySelector('[data-cmp=\"'+i+'\"]');if(!e||!e.getClientRects().length) return 0;e.scrollIntoView({block:'center'});if(e.matches('textarea,input,select')) e.focus();else{const r=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,composed:true,pointerId:9,pointerType:'touch',isPrimary:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0};['pointerdown','pointerup'].forEach(t=>e.dispatchEvent(new PointerEvent(t,o)));e.click()}return 1}"
HOLD = "i=>{const e=document.querySelector('[data-cmp=\"'+i+'\"]');if(!e) return 0;const r=e.getBoundingClientRect();e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:9,pointerType:'touch',isPrimary:true,clientX:r.left+20,clientY:r.top+12}));return 1}"
UP = "()=>{document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9,pointerType:'touch'}))}"
async def page_to(P, v): await step(P, "v=>{document.querySelectorAll('.pk-ov,.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());mk6Go(v);scrollTo(0,0)}", v)
# what stands over the page: menus, the block editor, Tilt drive, a banner. If anything of it is left after a tap, both start afresh, so nothing hides the next one
OVER = "()=>document.documentElement.dataset.v+' '+document.documentElement.className+'|'+[...document.querySelectorAll('body *')].filter(e=>{const c=getComputedStyle(e);return (c.position==='fixed'||(c.position==='absolute'&&+c.zIndex>50))&&c.visibility!=='hidden'&&c.opacity!=='0'&&e.getClientRects().length}).map(e=>e.id||e.tagName+'.'+(e.getAttribute('class')||'')).join()"
async def run_blocks(b, v):
    C = [await opn(b, OLD), await opn(b, NEW)] if not REST else [await opn(b, NEW, 'on'), await opn(b, NEW, 'off' if REST == '1' else 'auto')]; P = [x[1] for x in C]
    async def fresh(): await start(P); await page_to(P, 'drive'); await step(P, "document.getElementById('dbBlocks').click()", ms=2500); return await step(P, '__can(true)', ms=50)
    try:
        can = await fresh(); assert await P[1].evaluate("!!document.querySelector('.pge .blocklySvg')"), 'the block editor did not open'; await look(P, v)
        if can[0] != can[1]: note('PARTS', v, 'different buttons: %s' % [x for x in can[1] if x not in can[0]][:4])
        for name, js in [(nm, None) for i, nm in can[1] if re.match(r'(#|button|input|select)', nm) and '_field_blockly' not in nm] + [('group %d' % i, i) for i in range(8)]:
            can = await fresh(); at = [next((i for i, n in c if n == name), None) for c in can]
            if js is None:
                if None in at: note('PARTS', v + ' > ' + name, 'only in one of the two'); continue
                await asyncio.gather(*[p.evaluate(CLICK, i) for p, i in zip(P, at)])
            else: await both(P, lambda p: p.evaluate("i=>{const e=document.querySelectorAll('.pge .blocklyToolboxCategory')[i];e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,pointerType:'touch',isPrimary:true}))}", js))
            await step(P, '1', ms=900); await look(P, v + ' > ' + name)
        if P[0].errs != P[1].errs: note('ERRORS', v, '%s now %s' % (P[0].errs[:2], P[1].errs[:2]))
    except Exception as e: note('FAILED', v, str(e)[:300])
    for c, _ in C: await c.close()
# build 378: a board with E-Stop on it, as cards and with its look (the yellow cab until 388, Pro yellow since), open and locked. BOARD above has no E-Stop, and the cab was never in the comparison
EXC = [{'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [0, 0, 7, 24]}, {'k': 'd', 'c': 1, 'd': 2, 'e': 0, 'f': 1, 'm': 'axis', 'w': 2, 'g': [7, 0, 27, 24]}, {'k': 's', 'c': 2, 'w': 1, 'v': True, 'g': [41, 0, 7, 24]}, {'k': 'e', 'w': 1, 'g': [34, 8, 7, 8]}]
async def run_board(b, v):
    C = [await opn(b, OLD), await opn(b, NEW)] if not REST else [await opn(b, NEW, 'on'), await opn(b, NEW, 'off' if REST == '1' else 'auto')]; P = [x[1] for x in C]; LOCK = "document.querySelector(innerWidth>innerHeight?'#dbLock':'#bdLock').click()"
    try:
        await start(P); await step(P, "([o,c])=>{__t.C.board=o;if(c) __t.C.cab='p';__t.save();__t.syncBoard()}", [EXC, v == 'cab']); await page_to(P, 'drive'); await step(P, '1', ms=1500)
        for p in P: assert await p.evaluate("document.documentElement.classList.contains('cab-on')") == (v == 'cab') and await p.evaluate("!!document.querySelector('#boardGrid .dw-es')"), 'the board was not drawn'
        await look(P, v); await step(P, LOCK, ms=5000); await look(P, v + ' locked'); await step(P, "document.querySelector('#boardGrid .dw-es').click()", ms=5000); 
        # with E-Stop on, the cards blink red with Animations On and glow without a blink with Off, on purpose (lvBlink in index.html): no picture at rest, so only build next to build
        if not REST or v == 'cab': await look(P, v + ' locked, E-Stop on')
        await step(P, "document.querySelector('#boardGrid .dw-es').click()", ms=2000); await step(P, LOCK, ms=5000); await look(P, v + ' open again')
        if P[0].errs != P[1].errs: note('ERRORS', v, '%s now %s' % (P[0].errs[:2], P[1].errs[:2]))
    except Exception as e: note('FAILED', v, str(e)[:300])
    for c, _ in C: await c.close()
def pairs(can):
    """build 384: a button is found by its name (and by which one of that name it is), not by its place in the list: a new row above it used to make the
    build before tap its neighbour. A button that only the new build has is told once (PARTS) and has nothing to be compared with."""
    n = {}; old = {}
    for i, nm in can[0]: k = n[nm] = n.get(nm, 0) + 1; old[(nm, k)] = i
    n = {}; o = []
    for i, nm in can[1]:
        k = n[nm] = n.get(nm, 0) + 1
        if (nm, k) in old: o.append(((old[(nm, k)], i), nm))
    return o
async def run_page(b, v):
    if v == 'blocks': return await run_blocks(b, v)
    if v in ('estop', 'cab'): return await run_board(b, v)
    C = [await opn(b, OLD), await opn(b, NEW)] if not REST else [await opn(b, NEW, 'on'), await opn(b, NEW, 'off' if REST == '1' else 'auto')]; P = [x[1] for x in C]
    try:
        await start(P); await page_to(P, v); await look(P, v)
        for k in range(1, 9):
            m = await step(P, "()=>{const s=document.scrollingElement,y=s.scrollTop;s.scrollTop+=innerHeight*.7;return s.scrollTop!==y}", ms=200)
            if not m[1]: break
            await look(P, v + ' scroll %d' % k)
        await step(P, "()=>{document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true});scrollTo(0,0)}"); await look(P, v + ' unfolded')
        clean = await P[1].evaluate(OVER)
        can = await step(P, '__can(false)', ms=50)
        if can[0] != can[1]: note('PARTS', v, 'different buttons: %s' % [x for x in can[1] if x not in can[0]][:4])
        async def fresh(): await start(P); await page_to(P, v); await step(P, "()=>{document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true})}", ms=100); await step(P, '__can(false)', ms=50)
        IS = "([i,n])=>{const e=document.querySelector('[data-cmp=\"'+i+'\"]');return !!e&&__nm(e)===n}"
        async def same(i, nm): return all(await asyncio.gather(*[p.evaluate(IS, [k, nm]) for p, k in zip(P, i)]))
        async def click(i):
            await asyncio.gather(*[p.evaluate("i=>{window.__ci=i}", k) for p, k in zip(P, i)]); return await step(P, '()=>(' + CLICK + ')(window.__ci)', None, 700)
        for i, nm in pairs(can)[:int(os.environ.get('MAXB', '60'))]:
            w = v + ' > ' + nm
            if not await same(i, nm): await fresh()  # an earlier tap changed the page
            r = await click(i)
            if r[0] != r[1]:  # once more, from a fresh page
                await fresh(); r = await click(i)
                if r[0] != r[1]: note('PARTS', w, 'tap: %s now %s' % tuple(r)); continue
            if not r[1]: continue
            await look(P, w); over = await P[1].evaluate(OVER); sub = []
            if over != clean and over.split(' ')[0] == v: sub = pairs(await step(P, '__can(true)', ms=50))
            for j, n2 in sub[:int(os.environ.get('MAXS', '8'))]:  # a sheet or menu: also what each of its own buttons does
                if await P[1].evaluate(OVER) != over or not await same(j, n2):
                    await fresh(); await click(i); await step(P, '__can(true)', ms=50)
                r = await click(j)
                if r[1]: await look(P, w + ' > ' + n2)
            if sub or await P[1].evaluate(OVER) != clean: await fresh()
        if P[0].errs != P[1].errs: note('ERRORS', v, '%s now %s' % (P[0].errs[:2], P[1].errs[:2]))
    except Exception as e: note('FAILED', v, str(e)[:300])
    for c, _ in C: await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--disable-lcd-text']); sem = asyncio.Semaphore(int(os.environ.get('PAR', '3')))
        async def one(v):
            async with sem: n = count[0]; await run_page(b, v); print('done', v, count[0], flush=True)
        await asyncio.gather(*[one(v) for v in PAGES]); await b.close()
    print('ALL', json.dumps([[k, w] for k, w in found.items()]))  # for the gate, which looks at the pages that differ once more
    for k, w in found.items(): print('SUM', TAG, len(w), 'x', k[:200], '| first:', w[0])
    print('COMPARED', TAG, count[0], 'screens;', len(found), 'kinds of difference;', count[1], 'allowed'); sys.exit(1 if found else 0)
asyncio.run(main())

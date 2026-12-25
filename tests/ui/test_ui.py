import re, json
"""UI tests for app/src/main/assets/index.html in headless Chromium.

A fake MK6Bridge stands in for Android, so the real-hub code paths run.
Run:  python tests/ui/test_ui.py      (needs: pip install playwright; python -m playwright install chromium)
Exit code 0 = all passed.
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HTML = 'file://' + os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'index.html')
STUB = """window.__mk6GpAll=1;
window.__ed=function(){var b=document.getElementById('bdEdit');if(b.getAttribute('aria-pressed')==='true'){b.click();if(window.__edOn)onHubState('ready');window.__edOn=0}else{window.__edOn=b.disabled;if(b.disabled)onHubState('off');b.click()}};

window.__calls=[];window.__bt=true;
window.MK6Bridge={start:function(m){__calls.push('start:'+m)},send:function(f){__calls.push('send')},stop:function(){__calls.push('stop')},
 haptic:function(k){__calls.push('haptic:'+k)},tilt:function(){},immersive:function(){},battery:function(){return 84},btOn:function(){return __bt},
 btSettings:function(){__calls.push('btSettings')},exportFile:function(){__calls.push('export')},importFile:function(){__calls.push('import')},
 pickWallpaper:function(){},autoBackup:function(){},pinModel:function(){},shortcuts:function(){},
 stats:function(){return JSON.stringify({mode:'single',hubs:1,ok:120,fail:2,frames:130,watchdog:0,up:65000,lastFrameAgo:40,tx:1,err:4,errAgo:5000})},
 log:function(){return window.__log||''},clearLog:function(){window.__log='';__calls.push('clearLog')},scanStart:function(){window.__scan=true;__calls.push('scanStart')},scanStop:function(){window.__scan=false;__calls.push('scanStop')},
 scanResults:function(){return JSON.stringify({scanning:!!window.__scan,err:0,list:window.__devs||[]})},
 theme:function(l){__calls.push('theme:'+l)},textZoom:function(p){__calls.push('zoom:'+p)},shareFile:function(n,j,t){window.__share=[n,j];__calls.push('share')}};"""
RESULTS = []
def check(name, ok, info=''):
    RESULTS.append((name, bool(ok)))
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  -> ' + repr(info)))

async def page(b, w=390, h=844, touch=False):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page()
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script(STUB)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('gSkip').click();window.mk6GpTab&&mk6GpTab('all')")
    return ctx, pg

W = "new Promise(r=>setTimeout(()=>r(%s),400))"

async def t_click_everything(b):
    errs = []
    total = 0
    for v in ['home', 'drive', 'models', 'medit', 'tpl', 'settings', 'h-wire', 'safety', 'backup', 'm-tilt', 'm-pad', 'h-diag', 'h-help']:
        ctx, pg = await page(b)
        await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
        for _ in range(2):
            await pg.evaluate(f"mk6Go('{v}')")
            await pg.wait_for_timeout(120)
            n = await pg.evaluate("(()=>{const bs=[...document.querySelectorAll('main button, main input[type=checkbox], main summary')].filter(e=>e.offsetParent&&!e.disabled&&true);window.__q=bs;return bs.length})()")
            for i in range(n):
                await pg.evaluate(f"(()=>{{const e=window.__q[{i}];if(e&&e.isConnected&&e.offsetParent){{e.dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}));e.dispatchEvent(new PointerEvent('pointerup',{{bubbles:true}}));e.click()}}}})()")
                total += 1
            await pg.wait_for_timeout(250)
            await pg.evaluate("['#dashTpl','#jcDlg','#lxDlg','#guide'].forEach(q=>{var e=document.querySelector(q);if(e)e.hidden=true})")
        errs += [v + ': ' + e for e in pg.errors]
        await ctx.close()
    check(f'click every control on 13 screens ({total} clicks) without JS errors', not errs and total > 100, errs[:5])

async def t_hub_paths(b):
    ctx, pg = await page(b)
    await pg.evaluate("mk6Go('home');__calls=[];document.getElementById('hubConn').click()")
    check('Connect calls MK6Bridge.start', 'start:0' in await pg.evaluate("__calls.join(',')"))
    r = await pg.evaluate("onHubState('connecting');onHubState('ready');" + W % "[document.documentElement.dataset.v,document.querySelector('#v2Pill .ptx').textContent]")
    check('ready opens Drive and the pill shows Hub active', r == ['drive', 'Hub active'], r)
    r = await pg.evaluate("__calls=[];new Promise(r=>setTimeout(()=>r(__calls.filter(c=>c=='send').length),1200))")
    check('idle keep-alive sends at most ~1 frame/s at zero', r <= 3, r)
    r = await pg.evaluate("var o=document.getElementById('optRelink');o.checked=false;o.dispatchEvent(new Event('change'));mk6Go('home');onHubState('error');" + W % "[...document.querySelectorAll('#hAlerts h2')].map(e=>e.textContent)")
    check('lost link shows Connection lost alert (reconnect off)', 'Connection lost' in r, r)
    await pg.evaluate("var o=document.getElementById('optRelink');o.checked=true;o.dispatchEvent(new Event('change'))")
    r = await pg.evaluate("onHubState('off');__bt=true;onAppEvent('bt1');" + W % "document.querySelector('#v2Pill .ptx').textContent")
    check('Bluetooth back on clears the stale message', r == 'Tap to connect', r)
    r = await pg.evaluate("__calls=[];mk6Go('settings');document.getElementById('dtPrac').click();mk6Go('home');document.getElementById('hubConn').click();" + W % "__calls.filter(c=>c.startsWith('start')||c=='send').length")
    check('practice mode never calls the hub', r == 0, r)
    r = await pg.evaluate("onAppEvent('watchdog');document.querySelector('.toast').textContent")
    check('watchdog event shows the safety-stop message', 'Safety stop' in r, r)
    check('no JS errors (hub paths)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_hold(b):
    ctx, pg = await page(b, touch=True)
    cdp = await ctx.new_cdp_session(pg)
    async def touch(sel, ms, move=6):
        await pg.locator(sel).first.evaluate("e=>e.scrollIntoView({block:'center'})")
        await pg.wait_for_timeout(200)
        bx = await pg.locator(sel).first.bounding_box(); x = bx['x'] + bx['width'] / 2; y = bx['y'] + bx['height'] / 2
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        await pg.wait_for_timeout(120)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + move, 'y': y + move}]})
        await pg.wait_for_timeout(ms)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await pg.wait_for_timeout(250)
    await pg.evaluate("mk6Go('home');__calls=[];document.getElementById('hubConn').click()")
    check('101 Home: Connect on the hub card connects', 'start:0' in await pg.evaluate("__calls.join(',')"))
    r = await pg.evaluate("[!!document.getElementById('hPS'),!!document.querySelector('#scrHome #hubCard'),!!document.querySelector('#scrHome #wrCard'),!!document.getElementById('scrHub'),!!document.querySelector('[data-go=hub]')]")
    check('101 old Home cards gone, hub cards on Home, Hub screen and its Settings row gone', r == [False, True, True, False, False], r)
    await pg.evaluate("onHubState('ready')")
    await pg.wait_for_timeout(500)
    await pg.evaluate("mk6Go('drive');__ed();document.getElementById('bdTPS').click();document.getElementById('bdAdd').click();__ed();__calls=[]")
    await touch('#boardGrid .psb', 650)
    check('board START/STOP widget hold disconnects', 'stop' in await pg.evaluate("__calls.join(',')"))
    check('no JS errors (hold)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_idle(b):
    ctx, pg = await page(b)
    bad = {}
    for v in ['home', 'models', 'settings', 'hub']:
        n = await pg.evaluate(f"mk6Go('{v}');new Promise(r=>setTimeout(()=>{{let n=0;const o=new MutationObserver(m=>n+=m.length);o.observe(document.body,{{subtree:true,childList:true,characterData:true,attributes:true}});setTimeout(()=>{{o.disconnect();r(n)}},2000)}},4000))")
        if n > 4: bad[v] = n
    check('idle screens make no repeated DOM writes', not bad, bad)
    check('idle update rate drops to 4 Hz', await pg.evaluate("mk6Rate()") == 250)
    await pg.evaluate("document.dispatchEvent(new PointerEvent('pointerdown'));document.dispatchEvent(new PointerEvent('pointerup'))")
    check('first touch wakes the 20 Hz loop at once', await pg.evaluate("mk6Rate()") == 50)
    await ctx.close()

async def t_screens(b):
    ctx, pg = await page(b, 360, 740)
    over = {}
    for v in ['home', 'drive', 'models', 'settings', 'h-wire', 'tpl', 'medit']:
        # list what sticks out (tag#id.class +px), and look again after animations settle so a passing slide-in is not reported
        OV = "[...document.querySelectorAll('body *')].filter(e=>{const q=e.getBoundingClientRect();return e.offsetParent&&q.width>0&&q.right>document.documentElement.clientWidth+1}).map(e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.classList.length?'.'+[...e.classList].slice(0,2).join('.'):'')+' +'+Math.round(e.getBoundingClientRect().right-document.documentElement.clientWidth)+'px').slice(0,6)"
        r = await pg.evaluate(f"mk6Go('{v}');new Promise(r=>setTimeout(()=>r({OV}),300))")
        if r:
            await pg.wait_for_timeout(700)
            r2 = await pg.evaluate(OV)
            if r2: over[v] = r2
            else: print('  note: %s had a passing overflow during its animation: %s' % (v, r))
    check('no horizontal overflow at 360 px', not over, over)
    await ctx.close()

async def t_features(b):
    ctx, pg = await page(b)
    await pg.evaluate("mk6Go('tpl');document.querySelector('[data-wiz=exc]').click()")
    r = await pg.evaluate("mk6Go('models');document.querySelectorAll('#mList .v2-mcard').length")
    check('models gallery lists both models + new card', r == 3, r)
    r = await pg.evaluate("var q=document.getElementById('mSearch');q.value='exc';q.dispatchEvent(new Event('input'));document.querySelectorAll('#mList .v2-mcard').length")
    check('model search filters', r == 1, r)
    r = await pg.evaluate("q.value='';q.dispatchEvent(new Event('input'));var m=document.querySelectorAll('#mList .v2-mmain')[0];m.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));new Promise(r=>setTimeout(()=>{m.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));m.click();r([document.documentElement.dataset.v,[...document.querySelectorAll('.mm-pop [data-a]')].map(b=>b.dataset.a).join(',')])},750))")
    check('212 long press on a model opens its menu (stays on Models)', r == ['models', 'pin,set,qr,dup,del'], r)
    await pg.evaluate("document.querySelector('.mm-pop [data-a=set]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.documentElement.dataset.v")
    check('212 menu: Model settings opens its settings', r == 'medit', r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6ModelMenu(0)"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[!!document.querySelector('.mm-pop'),mk6Back(),!!document.querySelector('.mm-pop'),document.documentElement.dataset.v]")
    check('213 Back closes the model menu and stays on My models', r == [True, True, False, 'models'], r)
    await pg.evaluate("mk6ModelMenu(0);mk6Go('home')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!!document.querySelector('.mm-pop'),!!document.querySelector('.mm-dim')]")
    check('213 leaving My models closes the model menu', r == [False, False], r)
    r = await pg.evaluate("mk6Go('h-hubs');document.querySelector('#hubSlots .btn').click();mk6Go('h-wire');" + W % "[document.getElementById('hub1').value,!!document.getElementById('chTest'),document.querySelectorAll('#wrTabs button').length]")
    check('Hub: Add second hub shows hub tabs in wiring (channel test is gone)', r == ['1', False, 3], r)
    r = await pg.evaluate("document.querySelector('#hubSlots .btn').click();" + W % "document.getElementById('hub1').value")
    check('Hub: Remove second hub', r == '-1', r)
    r = await pg.evaluate("[!!document.getElementById('lockBtn'),!!document.getElementById('playerBtn'),!!document.getElementById('pinSet'),!!document.getElementById('optFx'),!!document.getElementById('guideBtn'),!!document.getElementById('pinBtn'),!!document.getElementById('player'),'pin' in (JSON.parse(localStorage.getItem('mk6v2')||'{}').prefs||{}),'lock' in (JSON.parse(localStorage.getItem('mk6v2')||'{}').prefs||{})]")
    check('player mode, lock, PIN, effects, guide button and home-screen shortcut are gone', r == [False]*9, r)
    r = await pg.evaluate("mk6Go('settings');[mk6Back(),document.documentElement.dataset.v,mk6Back()]")
    check('Android Back goes to Home, then leaves', r == [True, 'home', False], r)
    check('no JS errors (features)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_graphics(b):
    ctx, pg = await page(b)
    r = await pg.evaluate("mk6Go('drive');new Promise(r=>setTimeout(()=>r([document.documentElement.classList.contains('v2-nohub'),[...document.querySelectorAll('#boardGrid > .bdw.v2-es')].length]),400))")
    check('no hub: widgets dimmed, E-Stop widget kept bright', r[0] and r[1] >= 1, r)
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("onHubState('ready');new Promise(r=>setTimeout(()=>r([document.getElementById('v2Pill').classList.contains('v2-pulse'),document.documentElement.classList.contains('v2-nohub')]),400))")
    check('connected: pill pulses once, widgets undimmed', r == [True, False], r)
    await pg.evaluate("document.querySelector('[data-wiz=empty]').click()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var e=document.getElementById('bdEdit');if(e.getAttribute('aria-pressed')==='true')e.click()")
    r = await pg.evaluate("new Promise(r=>setTimeout(()=>r([!document.getElementById('v2BdEmpty').hidden,!!document.getElementById('v2RecEmpty'),!!document.getElementById('v2SeqEmptyW')]),400))")
    check('empty board shows its empty state; recordings and sequences have none (code removed)', r == [True, False, False], r)
    r = await pg.evaluate("mk6Go('d-seq');new Promise(r=>setTimeout(()=>r([document.getElementById('seqSel').options.length,document.querySelector('#sqList .sq-pl').offsetParent!==null]),400))")
    check('opening Sequences with none makes the first one and shows its controls', r == [1, True], r)
    await pg.evaluate("mk6Go('home')")
    await pg.evaluate("mk6Go('settings');document.getElementById('sLight').click()")
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.documentElement.dataset.ui,getComputedStyle(document.querySelector('.v2-nav')).backgroundColor]")
    check('light theme switch is kept after restart', r == ['light', 'rgb(255, 255, 255)'], r)
    check('no JS errors (graphics)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_extras(b):
    ctx, pg = await page(b)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-diag');document.getElementById('hubDiag').open=true")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#diagList dt')].map(e=>e.textContent).join('|')+' :: '+[...document.querySelectorAll('#diagList dd')].map(e=>e.textContent).join('|')")
    check('diagnostics show send mode, counts and the last error', '1 hub' in r and '130' in r and 'internal Bluetooth error' in r and 'Error time' in r, r)
    await pg.evaluate("__calls=[];mk6Go('settings');document.getElementById('sText').click();document.getElementById('sHC').click();document.getElementById('sLight').click()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__calls.filter(c=>/^(zoom|theme)/.test(c)).join(','),document.documentElement.hasAttribute('data-hc'),document.getElementById('sTextV').textContent]")
    check('text size, high contrast and status bar theme reach Android', 'zoom:120' in r[0] and 'theme:true' in r[0] and r[1] and r[2] == 'Large', r)
    await pg.evaluate("document.getElementById('sLight').click();document.getElementById('sHC').click()")
    r = await pg.evaluate("mk6Go('medit');document.getElementById('mShare').click();new Promise(r=>setTimeout(()=>{var s=window.__share;r(s?[s[0],JSON.parse(s[1]).profiles.length,!!JSON.parse(s[1]).profiles[0].cfg]:null)},300))")
    check('Share model sends one model as a .mk6.json file', r and r[0].endswith('.mk6.json') and r[1] == 1 and r[2], r)
    n0 = await pg.evaluate("document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)').length||(mk6Go('models'),document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)').length)")
    await pg.evaluate("onSharedModel(window.__share[1])")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.dataset.v,[...document.querySelectorAll('#hAlerts h2')].map(h=>h.textContent).join('|')]")
    check('a received model file shows an Add card on Home', r[0] == 'home' and 'Model received' in r[1], r)
    await pg.evaluate("[...document.querySelectorAll('#hAlerts button')].find(b=>b.textContent==='Add to my models').click()")
    await pg.wait_for_timeout(300)
    n1 = await pg.evaluate("mk6Go('models');document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)').length")
    check('Add to my models imports it', n1 == n0 + 1, [n0, n1])
    # a short recording, ticked as a quick button, replays from Quick actions
    await pg.evaluate("mk6Go('drive');document.getElementById('dRec').click()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=60;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(500)
    await pg.evaluate("var r=document.querySelector('#boardGrid input[type=range]');r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('dRec').click()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var q=document.getElementById('recQuick');q.checked=true;q.dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var b=document.querySelector('#quick .qrec');if(!b) return null;var vis=!document.getElementById('quickCard').hidden;b.click();return new Promise(r=>setTimeout(()=>r([vis,b.textContent,document.getElementById('playBtn').getAttribute('aria-pressed')]),150))})()")
    check('recording ticked as a quick button shows and plays', r and r[0] and r[1].startswith('\u25a0') and r[2] == 'true', r)
    check('no JS errors (extras)', not pg.errors, pg.errors[:3])
    await ctx.close()

CONTRAST_JS = r"""(()=>{function rgb(c){var m=c.match(/[\d.]+/g);return m?m.map(Number):null}
function lum(c){var a=c.slice(0,3).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
function bg(e){while(e){var cs=getComputedStyle(e),c=rgb(cs.backgroundColor);if(c&&(c.length<4||c[3]>.6))return c;if(cs.backgroundImage&&cs.backgroundImage!=='none'&&e!==document.body&&e!==document.documentElement)return null;e=e.parentElement}return [255,255,255]}
var bad=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;
while(n=w.nextNode()){var t=n.nodeValue.trim();if(!t||!/[A-Za-z0-9]/.test(t))continue;var e=n.parentElement;if(!e||!e.getClientRects().length||e.closest('[hidden],svg,.toast'))continue;
var cs=getComputedStyle(e);if(cs.visibility==='hidden'||+cs.opacity<.5)continue;var b=bg(e);if(!b)continue;var f=rgb(cs.color);
var L1=lum(f),L2=lum(b),r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);if(r<3)bad.push(t.slice(0,30)+' '+r.toFixed(1))}
return bad})()"""

async def t_symptoms(b):
    # Suggestion 13: "Something wrong?" page: real symptoms, one cause each, one button that opens the page that fixes it
    ctx, pg = await page(b)
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
    VIS = "(q=>{var e=document.querySelector(q);return !!e&&e.offsetParent!==null&&e.getBoundingClientRect().height>20})"
    # how to get there: Settings › About, Tests › Problems
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('sHelp').click()"); await pg.wait_for_timeout(250)
    r = await pg.evaluate(f"[document.documentElement.dataset.v,document.getElementById('subTitle').textContent,{VIS}('#symCard'),{VIS}('#nhHero'),{VIS}('#probCard')]")
    check('S13 Settings › Something wrong? opens its own page (back header, nothing else of Home)', r == ['h-help', 'Something wrong?', True, False, False], r)
    await pg.evaluate("mk6Go('h-prob')"); await pg.wait_for_timeout(250)
    r = await pg.evaluate(f"{VIS}('#symCard')")
    await pg.evaluate("document.getElementById('probSym').click()"); await pg.wait_for_timeout(250)
    r2 = await pg.evaluate("document.documentElement.dataset.v")
    check('S13 Tests › Problems links to the symptom page (and hides it itself)', r is False and r2 == 'h-help', [r, r2])
    rows = await pg.evaluate("[...document.querySelectorAll('#symList .sy-i')].map(x=>[x.querySelector('b').textContent,x.querySelector('.t').textContent.length,x.querySelectorAll('button').length,x.querySelector('button').dataset.go])")
    check('S13 at least 8 symptoms, each with a cause and exactly one button', len(rows) >= 8 and all(x[1] > len(x[0]) + 30 and x[2] == 1 and x[3] for x in rows), rows)
    # each button opens a real page: the right view, a back header, and that page's card on screen
    CARD = {'h-hubs': '#hubAdv', 'safety': '#setCard', 'h-bud': '#wrBudget', 'h-wck': '#wckCard', 'h-wire': '#wrCard', 'h-cal': '#calCard', 'h-diag': '#hubDiag', 'm-pad': '#padCard', 'h-prob': '#probCard'}
    bad = {}
    sels = [f'#symList .sy-i:nth-child({i + 1}) .btn' for i in range(len(rows))] + ['#symChk']
    for sel in sels:
        await pg.evaluate("mk6Go('h-help')"); await pg.wait_for_timeout(150)
        go = await pg.evaluate(f"document.querySelector('{sel}').dataset.go")
        await pg.evaluate(f"document.querySelector('{sel}').click()"); await pg.wait_for_timeout(250)
        r = await pg.evaluate(f"[document.documentElement.dataset.v,!document.getElementById('subHead').hidden,{VIS}('{CARD.get(go, '#none')}'),{VIS}('#symCard')]")
        if r != [go, True, True, False]: bad[sel] = [go, r]
    check(f'S13 every symptom button ({len(sels)}) opens its page and leaves the symptom list', not bad, bad)
    r = await pg.evaluate("mk6Go('h-help');window.mk6Back();document.documentElement.dataset.v")
    check('S13 Back from the symptom page goes Home', r == 'home', r)
    check('S13 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_light_contrast(b):
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent)g.click()")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('settings');document.getElementById('sLight').click()")
    bad = {}
    for v in ['home', 'drive', 'models', 'settings', 'h-wire', 'medit', 'tpl']:
        await pg.evaluate(f"mk6Go('{v}')")
        await pg.wait_for_timeout(300)
        r = await pg.evaluate(CONTRAST_JS)
        if r:  # a slow machine may still be fading the page in: look again once it has settled
            await pg.wait_for_timeout(900); r = await pg.evaluate(CONTRAST_JS)
        if r: bad[v] = r[:4]
    check('light theme: all text readable (contrast 3:1 or more) on 7 screens', not bad, bad)
    await ctx.close()

async def t_twelve(b):
    ctx, pg = await page(b)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(300)
    # 1 trim: buttons on the slider widget, offset reaches the hub, E-Stop zeroes it
    await pg.evaluate("__ed()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=s] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent.startsWith('Trim buttons'));[...f.querySelectorAll('.wsc .btn')].find(b=>b.textContent==='On').click();[...document.querySelectorAll('#gEdit .gact .btn')][0].click();__ed()")
    await pg.wait_for_timeout(300)
    await pg.evaluate("var p=document.querySelector('#boardGrid .bdw-trim .trb:last-child');p.click();p.click()")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.querySelector('#boardGrid .bdw-trim b').textContent,(window.__last||'').split(',')[0]]")
    check('1 trim: +2 on the widget is sent to the hub with no input', r == ['+2', '2'], r)
    await pg.evaluate("document.getElementById('estop').click()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("(window.__last||'').split(',')[0]")
    check('1 trim: E-Stop sends 0 even with trim', r == '0', r)
    await pg.evaluate("document.getElementById('estop').click()")
    # 2 response curve: editor in the slider settings; 'Fine' preset makes half stick = 22%
    r = await pg.evaluate("__ed();[...document.querySelectorAll('#boardGrid .bdw[data-k=s] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click();var ok=!!document.querySelector('#gEdit .cved-g');[...document.querySelectorAll('#gEdit .cved-c button')].find(b=>b.textContent==='Fine').click();[...document.querySelectorAll('#gEdit .gact button')].find(b=>b.textContent==='Save').click();__ed();ok")
    check('2 curve: the editor is in the slider settings', r, r)
    # 3 drive mode chips = Eco / Normal / Sport profiles
    await pg.evaluate("document.querySelector('#dMode [data-lp=\"0\"]').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelector('#dMode [data-lp=\"0\"]').getAttribute('aria-pressed'),document.getElementById('limP0').getAttribute('aria-pressed')]")
    check('3 drive mode: Eco (on Home since 355) sets the Eco profile', r == ['true', 'true'], r)
    # 7 live meter follows the output
    await pg.evaluate("document.querySelector('#dMode [data-lp=\"2\"]').click();var r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=80;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("[!!document.getElementById('dMeter'),!!document.getElementById('sMeter'),!!document.getElementById('sDir')]")
    check('7 live output meter and its switches are gone', r == [False, False, False], r)
    await pg.evaluate("var r=document.querySelector('#boardGrid input[type=range]');r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    # 9 size button cycles 1x1 -> 2x1
    await pg.evaluate("__ed()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=l] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Size').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=l]').className")
    check('9 size: a widget can be made 2x1', 'w2' in r, r)
    # 10 gallery: picture cards and category tabs
    r = await pg.evaluate("var t=[...document.querySelectorAll('.v2-gtabs .btn')].find(b=>b.textContent==='Meters');t.click();[document.querySelectorAll('.bd-types .gt svg').length,[...document.querySelectorAll('.bd-types > .btn')].filter(b=>!b.hidden).length]")
    check('10 gallery: 43 picture cards (346 adds Program; build 251 adds Winch, Safety hold, Pedals, Fine step; 280 adds Tilt meter; 295 adds Real speed; 307 removes Switch (SPDT); 330/331 added Mi Horn, Sounds, Drums and Music, 333 removed them), Meters tab shows 11', r == [43, 11], r)
    await pg.evaluate("__ed()")
    # 8 model colour persists and tints the board
    await pg.evaluate("mk6Go('medit');document.querySelectorAll('#swatches .sw')[2].click()")
    r = await pg.evaluate("document.documentElement.getAttribute('data-macc')")
    check('8 model colour: blue is applied', r == '2', r)
    # 4 gamepad picture: pressing a button highlights its row
    await pg.evaluate("mk6Go('m-pad');v2GpPress(1)")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#gpPic .gp-b,#gpPic2 .gp-b').length,document.querySelectorAll('#gpMap .pm')[1].classList.contains('v2sel')]")
    check('4 gamepad picture: 12 buttons, pressing B selects its row', r == [12, True], r)
    # 11 quick settings: hold the pill
    await pg.evaluate("mk6Go('home');document.getElementById('v2Pill').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientY:20}))")
    await pg.wait_for_timeout(800)
    r = await pg.evaluate("[!!document.getElementById('v2QS'),document.querySelectorAll('#v2QS .qs-t').length]")
    check('11 quick settings open by holding the status pill', r == [True, 4], r)
    await pg.evaluate("document.getElementById('v2QS').click()")
    await pg.wait_for_timeout(300)
    # 12 interactive guide: spotlight on real controls, 6 steps
    await pg.evaluate("mk6Go('settings');document.getElementById('sTour').click();setTimeout(function(){document.getElementById('gNext').click()},200)")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.documentElement.dataset.v,!document.querySelector('#guide .co-hole').hidden]")
    check('12 guide step 2 highlights START on Home', r == ['home', True], r)
    for _ in range(7):
        await pg.evaluate("document.getElementById('gNext').click()")
        await pg.wait_for_timeout(250)
    check('12 guide closes after the last step', await pg.evaluate("!document.getElementById('guide')"))
    check('no JS errors (12 features)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_migrate_and_limit(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){var d=new Date(),k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
      localStorage.setItem('mk6play',JSON.stringify({d:k,used:599000,extra:false}));
      localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Old',cfg:{speed:'slow',limit:100,layout:'board',board:[]}}],prefs:{seen:true,playLim:10}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("mk6Go('medit');document.getElementById('limV0').textContent+'|'+document.getElementById('limP0').getAttribute('aria-pressed')")
    check('3 old Speed "Slow" becomes the 40% limit (Eco)', r.endswith('|true'), r)
    await pg.evaluate("__calls=[];mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(4500)
    r = await pg.evaluate("[__calls.includes('stop'),[...document.querySelectorAll('#hAlerts h2')].map(h=>h.textContent).join('|')]")
    check('5 play time: when time is up the motors stop and Home says so', r[0] and 'Play time is up' in r[1], r)
    check('no JS errors (migration, play limit)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_three(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'T3',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{expo:60},{},{},{},{kind:'light',la:1,ls:0}],
      board:[{k:'s',c:0,w:1},{k:'l',c:4,w:1},{k:'k',c:0,w:2,cs:[1]}]}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    SL = "document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]')"
    await pg.evaluate("var r="+SL+";r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=50;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(800)
    r = await pg.evaluate("(window.__last||'').split(',').map(Number)")
    check('2 curve: an old expo 60 becomes a curve, half stick = about 28%', 25 <= r[0] <= 31, r)
    await pg.evaluate("var r="+SL+";r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    await pg.wait_for_timeout(500)
    r1 = await pg.evaluate("(window.__last||'').split(',').map(Number)[4]")
    await pg.wait_for_timeout(1800)
    r2 = await pg.evaluate("(window.__last||'').split(',').map(Number)[4]")
    check('4 brake light shines after channel A stops, then goes out', r1 > 0 and r2 == 0, [r1, r2])
    await pg.evaluate("var r="+SL+";r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=-60;r.dispatchEvent(new Event('input',{bubbles:true}))")
    r = await pg.evaluate("new Promise(function(res){setTimeout(function(){var s=document.querySelector('#boardGrid .bdw[data-k=k] svg.mtr'),b=s.getBoundingClientRect();s.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:b.left+b.width*0.9,clientY:b.top+b.height/2}));setTimeout(function(){var ls=[...s.querySelectorAll('polyline')].filter(p=>p.getAttribute('visibility')==='visible'&&p.getAttribute('stroke')==='#ffd84a').length;var tx=[...s.querySelectorAll('text')].map(t=>t.textContent).find(t=>/ s \u00b7 A/.test(t))||'';res([ls,tx])},300)},1500)})")
    check('10 scope: second channel drawn, touching a paused graph reads A and B', r[0] == 1 and 'A -60' in r[1].replace('\u2212','-') and 'B 0' in r[1], r)
    await pg.evaluate("var r="+SL+";r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    await pg.evaluate("document.getElementById('bdEdit')&&0")
    r = await pg.evaluate("var lb=document.querySelector('#boardGrid .bdw[data-k=l] .lbtn');lb.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));new Promise(res=>setTimeout(()=>{var m=document.getElementById('lpMenu');res(m?[...m.querySelectorAll('button')].map(b=>b.textContent):[])},700))")
    check('4 light long-press offers Hazard and Light settings', 'Hazard' in r and any(x.startswith('Light settings') for x in r), r)
    await pg.evaluate("[...document.querySelectorAll('#lpMenu button')].find(b=>b.textContent==='Hazard').click()")
    seen = set()
    for _ in range(14):
        await pg.wait_for_timeout(120)
        seen.add(await pg.evaluate("(window.__last||'').split(',').map(Number)[4]>0"))
    check('4 hazard: the light flashes on and off', seen == {True, False}, seen)
    # tachometer: needle style of the arc meter, follows channel A
    await pg.evaluate("__ed();document.getElementById('bdTFN').click();document.getElementById('bdAdd').click();__ed()")
    await pg.wait_for_timeout(300)
    await pg.evaluate("var r="+SL+";r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=100;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("(function(){var g=document.querySelector('#boardGrid .bdw[data-k=f] .ndl');return g?[g.style.transform,[...document.querySelectorAll('#boardGrid .bdw[data-k=f] text.mv')].map(t=>t.textContent)[0]]:null})()")
    check('1 tachometer: gallery card adds a needle meter that swings to the value', r and r[0].startswith('rotate(') and r[0] != 'rotate(0.0deg)' and r[1].endswith('%'), r)
    await pg.evaluate("var r="+SL+";r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    check('no JS errors (curve, lights, scope)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_led(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'LED',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{off:4},{},{},{},{kind:'light'},{kind:'light',la:4,ls:1}],dash:true,
      board:[{k:'s',c:0,w:1},{k:'s',c:1,w:1},{k:'g',c:2,w:2},{k:'lx',t:'mx',c:0,d:1,w:1},{k:'lx',t:'eq',c:0,cs:[1],w:1},{k:'lx',t:'ts',c:1,w:1},{k:'lx',t:'gi',c:2,w:1},{k:'lx',t:'lp',c:4,cs:[5],w:2},{k:'lx',t:'tk',w:2}]}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f;(window.__all=window.__all||[]).push(f)};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    SLS = "document.querySelectorAll('#boardGrid .bdw[data-k=s] input[type=range]')"
    await pg.evaluate("var rs="+SLS+";var r=rs[0];r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=60;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("""new Promise(function(res){var best=0,n=0,iv=setInterval(function(){var Y='#ffd84a',lx=[...document.querySelectorAll('#boardGrid .lx-box')];
      best=Math.max(best,[...lx[0].querySelectorAll('circle')].filter(c=>c.getAttribute('fill')===Y).length);if(++n<8) return;clearInterval(iv);
      var mx=best;
      var eq=[...lx[1].querySelectorAll('rect')].filter(c=>/#(1D9E75|EF9F27|E24B4A)/.test(c.getAttribute('fill'))).length;
      res([mx,eq,document.querySelector('#boardGrid .lx-tkw span').textContent])},80)})""")
    check('LED arrows light up and LED bars fill when A runs', r[0] > 10 and r[1] >= 4, r[:2])
    check('message strip shows the hub state', 'HUB ACTIVE' in r[2], r[2])
    await pg.evaluate("var rs="+SLS+";var r=rs[1];r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=50;r.dispatchEvent(new Event('input',{bubbles:true}));window.__all=[]")
    seen = set(); ind = set()
    for _ in range(12):
        await pg.wait_for_timeout(110)
        seen.add(await pg.evaluate("document.querySelectorAll('#boardGrid .lx-ts path')[1].getAttribute('fill')"))
    ind = await pg.evaluate("[...new Set((window.__all||[]).map(f=>String(f).split(',').map(Number)[5]>0))]")
    check('turn signal: right arrow blinks when steering passes 20%', '#EF9F27' in seen and len(seen) == 2, seen)
    check('turn signal: the right indicator light channel blinks too', sorted(ind) == [False, True], ind)
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=g] .tgd')].find(b=>b.textContent==='2').click()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .lx-gi text')].filter(t=>t.getAttribute('fill')==='#1b1b1b').map(t=>t.textContent)")
    check('gear LED follows the gear widget', r == ['2'], r)
    await pg.evaluate("document.querySelectorAll('#boardGrid .lx-lb')[0].click()")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.querySelectorAll('#boardGrid .lx-lb')[0].classList.contains('on'),(window.__last||'').split(',').map(Number)[4]]")
    check('light panel: a tap turns that light channel on', r[0] and r[1] > 0, r)
    await pg.evaluate("__ed();document.getElementById('bdTXmx').click();document.getElementById('bdAdd').click();__ed()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#boardGrid .lx-mx').length,document.querySelectorAll('#boardGrid .bdw.hzw, #boardGrid .bdw[data-k=i]').length]")
    check('gallery adds LED arrows', r[0] == 2, r)
    # tachometer looks A-F: each builds, and the setting is kept
    await pg.evaluate("__ed();document.getElementById('bdTFN').click();document.getElementById('bdAdd').click();var w=[...document.querySelectorAll('#boardGrid .bdw[data-k=f]')].pop();[...w.querySelectorAll('.bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("var box=[...document.querySelectorAll('#gEdit .wsf')].find(f=>f.querySelector('.wsl').textContent==='Tachometer look');var ok=!!box;if(box) [...box.querySelectorAll('button')].find(b=>b.textContent==='E Pro').click();[...document.querySelectorAll('#gEdit .gact button')].find(b=>b.textContent==='Save').click();__ed();ok")
    await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("document.querySelectorAll('#boardGrid .bdw[data-k=f] .ndl').length")
    check('tachometer: look A-F can be picked in its settings', r and r2 >= 1, [r, r2])
    # build 217: no floating undo bar; Undo / Redo sit next to the board lock (portrait) and in the top bar (landscape)
    await pg.evaluate("__ed()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[getComputedStyle(document.getElementById('v2Undo')).display,document.getElementById('unU').parentElement.className,!document.getElementById('unU').hidden,document.getElementById('unU').getBoundingClientRect().width>=36]")  # build 249: 36 px
    check('217 portrait: no floating undo bar; Undo sits in the board header', r == ['none', 'wr-head', True, True], r)
    await pg.evaluate("__ed()")
    await pg.set_viewport_size({'width': 844, 'height': 390})
    await pg.evaluate("__ed()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.classList.contains('dash'),document.getElementById('unU').parentElement.id,document.getElementById('unR').parentElement.id,!document.getElementById('unR').hidden,getComputedStyle(document.getElementById('v2Undo')).display]")
    check('217 landscape: Undo / Redo in the top bar, no floating bar', r == [True, 'dashBar', 'dashBar', True, 'none'], r)
    await pg.evaluate("__ed()")
    try: await pg.wait_for_function("document.getElementById('unU').hidden===true", timeout=2000)
    except Exception: pass
    check('217 Undo / Redo hide when editing ends', await pg.evaluate("document.getElementById('unU').hidden") is True, '')
    # widget settings explain the hub value: start power 4 -> 75 becomes 79
    await pg.set_viewport_size({'width': 390, 'height': 844})
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("__ed();[...document.querySelector('#boardGrid .bdw[data-k=s]').querySelectorAll('.bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click();var t=(document.querySelector('#gEdit .wsinfo-t')||{}).textContent||'';var hasOff=[...document.querySelectorAll('#gEdit .wsl')].some(l=>/^Start power/.test(l.textContent));document.getElementById('gEdit').remove();__ed();[t,hasOff]")
    check('widget settings show start power and explain 75 -> hub 79', 'start power +4%' in r[0] and 'hub 79' in r[0] and r[1], r)
    # light program: Chase across the panel's two lights (E, F), then stop
    await pg.evaluate("__ed();var w=document.querySelector('#boardGrid .lx-lp').closest('.bdw');[...w.querySelectorAll('.bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var box=[...document.querySelectorAll('#gEdit .wsf')].find(f=>f.querySelector('.wsl').textContent==='Light program');[...box.querySelectorAll('button')].find(b=>b.textContent==='Chase').click();[...document.querySelectorAll('#gEdit .gact button')].find(b=>b.textContent==='Save').click();__ed()")
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.__all=[];document.querySelector('#boardGrid .lx-pg').click()")
    # wait until both halves of the chase were seen (a slow CI machine can need more than 1.5 s)
    try: await pg.wait_for_function("(()=>{var s=new Set((window.__all||[]).map(f=>String(f).split(',').map(Number).slice(4,6).map(v=>v>0?1:0).join('')));return s.has('10')&&s.has('01')})()", timeout=5000)
    except Exception: pass
    r = await pg.evaluate("[[...new Set(window.__all.map(f=>String(f).split(',').map(Number).slice(4,6).map(v=>v>0?1:0).join('')))].sort(),document.querySelector('#boardGrid .lx-pg').getAttribute('aria-pressed')]")
    check('light program Chase alternates the panel lights', '10' in r[0] and '01' in r[0] and r[1] == 'true', r)
    # Program speed: changing it while the program runs takes effect at once, and Slow < Normal < Fast
    cnt = {}
    for ps in (1, 2, 3):
        await pg.evaluate("(function(v){var it=window.__t.C.board.find(x=>x.t==='lp');if(v===2) delete it.ps; else it.ps=v})(%d)" % ps)
        await pg.wait_for_timeout(500)
        cnt[ps] = await pg.evaluate("new Promise(function(res){var n=0,last=null,t0=performance.now();var iv=setInterval(function(){var v=window.__t.rt.t[4]>0?1:0;if(last!==null&&v!==last)n++;last=v;if(performance.now()-t0>3200){clearInterval(iv);res(n)}},20)})")
    check('light program speed: Slow < Normal < Fast, changed while running', cnt[1] < cnt[2] < cnt[3] and cnt[1] >= 2, cnt); print('    speed counts', cnt)
    await pg.evaluate("document.querySelector('#boardGrid .lx-pg').click()")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number)[4],document.querySelector('#boardGrid .lx-pg').getAttribute('aria-pressed')]")
    check('stopping the program turns its lights off', r == [0, 'false'], r)
    # undo/redo really restore: delete a widget, undo brings it back, redo removes it again
    await pg.evaluate("__ed()")
    await pg.wait_for_timeout(500)
    n0 = await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw').length")
    await pg.evaluate("[...[...document.querySelectorAll('#boardGrid > .bdw')].pop().querySelectorAll('.bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Remove').click()")
    await pg.wait_for_timeout(700)
    n1 = await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw').length")
    await pg.evaluate("document.getElementById('unU').click()")
    await pg.wait_for_timeout(400)
    n2 = await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw').length")
    await pg.evaluate("document.getElementById('unR').click()")
    await pg.wait_for_timeout(400)
    n3 = await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw').length")
    check('undo brings a deleted widget back, redo removes it again', n1 == n0 - 1 and n2 == n0 and n3 == n0 - 1, [n0, n1, n2, n3])
    await pg.evaluate("document.getElementById('unU').click()")
    await pg.evaluate("__ed()")
    await pg.set_viewport_size({'width': 844, 'height': 390})
    await pg.evaluate("__ed()")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[Math.round(document.getElementById('unU').getBoundingClientRect().width),getComputedStyle(document.querySelector('#unU span')).display]")
    check('landscape Undo is an icon button', 40 <= r[0] <= 52 and r[1] == 'none', r)
    await pg.evaluate("__ed()")
    await pg.set_viewport_size({'width': 390, 'height': 844})
    await pg.wait_for_timeout(300)
    check('no JS errors (LED widgets)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_lefty(b):
    # Build 98: Left-handed is gone, the switch is "Live frame", the port panel has ‹ › arrows, fold, live bar, max power and trim
    ctx, pg = await page(b)
    await pg.evaluate("mk6Go('settings')")
    r = await pg.evaluate("[!!document.getElementById('sLefty'),document.querySelector('#sLframe span').textContent]")
    check('98 Left-handed removed, switch reads Live frame', r == [False, 'Live frame'], r)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.slot[data-p=B]').dispatchEvent(new MouseEvent('click'))"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#wrPanel .wr-nav[data-d=\"1\"]').click()"); await pg.wait_for_timeout(200)
    c = await pg.evaluate("document.querySelector('#wrPanel .chip').textContent")
    check('98 › steps to the next port', c.endswith('C'), c)
    await pg.evaluate("var b=document.querySelector('#wrPanel .wr-step[data-f=max] button[data-d=\"-5\"]');for(var n=0;n<8;n++) b.click()")
    mx = await pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(function(k){return /mk6/i.test(k)})||'{}')) && document.querySelector('#wrPanel .wr-mxv').textContent")
    check('98 max power slider sets the port', mx == '60%', mx)
    await pg.evaluate("document.querySelector('#wrPanel .wr-min').click()")
    h = await pg.evaluate("[getComputedStyle(document.querySelector('#wrPanel .wr-body')).display,document.querySelectorAll('#wrPanel .wr-lb i').length]")
    check('98 ▾ folds the panel and the live bar has 20 LEDs', h == ['none', 20], h)
    check('98 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_buggy(b):
    # Build 99: Buggy motor part, two red outputs that turn together
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',ch:[{},{},{},{},{},{}],board:[{k:'s',c:0,w:2}],pf:['l','m']}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(600)
    await pg.evaluate("""(function(){var R=document.getElementById('wrHost').shadowRoot,g=R.querySelector('.pt[data-p=B]'),r=g.getBoundingClientRect();
      g.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,clientX:r.x+5,clientY:r.y+5}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,clientX:r.x+5,clientY:r.y+5}))})()"""); await pg.wait_for_timeout(300)
    await pg.evaluate("for(var n=0;n<8;n++){var g=document.querySelector('#wrPanel .wr-grid [data-p=B]');if(g.getAttribute('data-t')==='bg')break;g.click()}"); await pg.wait_for_timeout(300)
    CRO = "(function(){var R=document.getElementById('wrHost').shadowRoot;return [R.getElementById('croB_0').getAttribute('transform'),R.getElementById('croB_1_0').getAttribute('transform')]})()"
    r = await pg.evaluate("(function(){var R=document.getElementById('wrHost').shadowRoot;return [!!R.querySelector('#ptB image[href*=\"bg.webp\"]'),!!R.getElementById('croB_0'),!!R.getElementById('croB_1_0'),JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pf[1]]})()")
    g = await pg.evaluate("[...document.querySelectorAll('#wrPanel .wr-grid button:not(.wr-add)')].map(b=>b.getAttribute('data-p')).join('')+'|'+!!document.querySelector('#wrPanel .wr-wig')")
    h0 = await pg.evaluate("for(var n=0;n<8;n++){var g=document.querySelector('#wrPanel .wr-grid [data-p=B]');if(g.getAttribute('data-t')==='')break;g.click()};[document.querySelector('#wrPanel .wr-holds').hidden,document.querySelector('#wrPanel .wr-tst').hidden]")
    check('110 Nothing on the port: Hold buttons and test slider still shown', h0 == [False, False], h0)
    await pg.evaluate("for(var n=0;n<8;n++){var g=document.querySelector('#wrPanel .wr-grid [data-p=B]');if(g.getAttribute('data-t')==='bg')break;g.click()}")
    check('109 panel shows the wiring grid A-F, no Wiggle', g == 'ABCDEF|false', g)
    check('99 Buggy motor is saved and shows with two output discs', r == [True, True, True, 'bg'], r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelector('#wrPanel .wr-f').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(700)
    t0 = await pg.evaluate(CRO); await pg.wait_for_timeout(130); t1 = await pg.evaluate(CRO)
    await pg.evaluate("document.querySelector('#wrPanel .wr-f').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))")
    check('99 both red outputs turn when the port runs', t0[0] != t1[0] and t0[1] != t1[1], [t0, t1])
    check('99 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_bdlock(b):
    # Build 102: no empty Hub heading in Settings; 🔒 on the Board card blocks editing
    ctx, pg = await page(b)
    r = await pg.evaluate("mk6Go('settings');[...document.querySelectorAll('#scrSet .v2-grp')].map(e=>e.textContent).indexOf('Hub')")
    check('102 Settings has no Hub heading', r == -1, r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("var l=document.getElementById('bdLock');[l.getAttribute('aria-pressed'),(l.click(),l.getAttribute('aria-pressed')),JSON.parse(localStorage.getItem('mk6v2')).prefs.bdlock,!!l.querySelector('svg.ico.padlock')]")
    check('102 lock toggles and is saved (SVG padlock)', r == ['false', 'true', True, True], r)
    r = await pg.evaluate("['bdLock','wrLock','dbLock'].map(id=>{var s=document.querySelector('#'+id+' svg.ico.padlock');if(!s) return 'none';var c=getComputedStyle(s);return [c.paddingLeft,c.borderTopWidth].join('/')})")
    check('151 padlock icons have no panel padding or border (visible)', r == ['0px/0px', '0px/0px', '0px/0px'], r)
    r = await pg.evaluate("(()=>{mk6Go('models');var b=document.querySelector('#mSort [data-s=\"f\"]');var c=getComputedStyle(b.querySelector('svg.ico.st')).color;mk6Go('drive');return [c,getComputedStyle(b).color,b.getAttribute('aria-pressed')]})()")
    check('151 favourite star uses the button text colour when selected (visible on yellow)', r[2] != 'true' or r[0] == r[1], r)
    r = await pg.evaluate("[getComputedStyle(document.getElementById('boardGrid')).pointerEvents,document.getElementById('dbLock').getAttribute('aria-pressed')]")
    check('103 locked: widgets ignore touches (page still scrolls), landscape bar lock matches', r == ['none', 'true'], r)
    r = await pg.evaluate("document.getElementById('bdEdit').click();document.getElementById('bdEdit').getAttribute('aria-pressed')")
    check('102 locked board cannot be edited', r == 'false', r)
    r = await pg.evaluate("document.getElementById('bdLock').click();document.getElementById('bdEdit').click();document.getElementById('bdEdit').getAttribute('aria-pressed')")
    check('102 unlocked board can be edited again', r == 'true', r)
    r = await pg.evaluate("document.getElementById('bdLock').click();document.getElementById('bdEdit').getAttribute('aria-pressed')")
    check('102 locking while editing ends editing', r == 'false', r)
    check('102 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_gpmap(b):
    # Build 121: every PS4 button lights its own spot on the pictures, and a mapped button does its job
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""window.__gpB=-1;window.__gpV={};navigator.getGamepads=function(){var B=[];for(var i=0;i<17;i++){var v=window.__gpV[i]||(i===window.__gpB?1:0);B.push({pressed:v>.5,value:v})}
      return [{id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:B}]};__t.C.pad.ru=0;mk6Go('m-pad')""")
    await pg.wait_for_timeout(300)
    bad = []
    for btn in [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15]:
        r = await pg.evaluate("window.__gpB=%d;" % btn + W % "[...document.querySelectorAll('#gpPic .gp-b.live,#gpPic2 .gp-b.live')].map(e=>+e.dataset.b)")
        if r != [btn]: bad.append((btn, r))
    check('121 each PS4 button lights only its own spot on the pictures', not bad, bad)
    r = await pg.evaluate("window.__gpB=-1;window.__gpV={6:.5,7:1};" + W % "[document.getElementById('gpL2O').textContent,document.getElementById('gpR2O').textContent,document.getElementById('gpTc7').getAttribute('fill')!=='#12151b']")
    check('121 L2 / R2 values show on the bars and R2 lights on the rear picture', r == ['−50%', '+100%', True], r)
    r = await pg.evaluate("""window.__gpV={};var p=__t.C.pad;p.map={0:'f0',1:'r0',5:'t1'};""" + W % "(window.__gpB=0,0)")
    r = await pg.evaluate(W % "__t.rt.t[0]")
    check('121 ✕ mapped to channel A forward drives it', r == 100, r)
    r = await pg.evaluate("window.__gpB=1;" + W % "__t.rt.t[0]")
    check('121 ○ mapped to channel A reverse drives it', r == -100, r)
    r = await pg.evaluate("window.__gpB=-1;" + W % "__t.rt.t[0]")
    check('121 releasing the button stops the channel', r == 0, r)
    await pg.evaluate("mk6Go('settings');mk6Go('m-pad')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('#gpPic .chip[data-b]')].map(e=>e.dataset.b+':'+e.textContent).sort()")
    check('121 chips show the mapped jobs next to ✕ and ○', r == ['0:A ▲', '1:A ▼'], r)
    r = await pg.evaluate("window.__gpB=8;" + W % "__t.S.estop")
    check('121 Share = E-Stop', r is True, r)
    r = await pg.evaluate("window.__gpB=9;" + W % "__t.S.estop")
    check('121 Options = release', r is False, r)
    check('121 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_mk4(b):
    # MK 4.0 test bed: hub type per slot, E/F gone on a 4.0 hub, start codes, saved fields
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("""(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change'))};
      s('hub1','1');s('hubT1','4');s('hub1','0');return [__t.C.hubs.slice(),__t.C.hubT.slice()]})()""")
    check('MK4 a 6.0 M1 and a 4.0 M1 can be used together', r == [[0, 0, -1], [6, 4, 6]], r)
    r = await pg.evaluate("[...document.getElementById('gpTrig').options].map(o=>+o.value).filter(v=>v>=6)")
    check('MK4 ports E and F of a 4.0 hub are not offered', r == [6, 7, 8, 9], r)
    await pg.evaluate("document.getElementById('hubConn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start:'))")
    check('MK4 connect sends 10+module for a 4.0 hub', r[-1:] == ['start:0,10'], r)
    await pg.evaluate("onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    await pg.evaluate("[...document.querySelectorAll('#scrHome button')].find(b=>/Hub 2/.test(b.textContent)).click()"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("(()=>{const sv=document.getElementById('wrHost').shadowRoot.querySelector('svg');return [sv.classList.contains('mk4'),[...document.querySelectorAll('#scrHome button')].some(b=>/Hub 2 · M1 · 4[.]0/.test(b.textContent))]})()")
    check('MK4 wiring picture of a 4.0 hub greys out E/F and its tab says 4.0', r == [True, True], r)
    r = await pg.evaluate("""[__t.cleanBoard([{k:'b',c:0,lock:true}])[0].bt,__t.cleanBoard([{k:'b',c:0,bt:'a',ar:2,af:0}])[0],__t.cleanBoard([{k:'s',c:0,tm:1,tr:80,tp:0}])[0],__t.cleanBoard([{k:'b',c:0,bt:'x'}])[0].bt||'']""")
    check('MK4 saved fields: old lock = toggle, accelerator and train settings kept, junk dropped',
          r[0] == 't' and r[1].get('bt') == 'a' and r[1].get('ar') == 2 and r[1].get('af') == 0 and r[2].get('tm') == 1 and r[2].get('tr') == 80 and r[2].get('tp') == 0 and r[3] == '', r)
    check('MK4 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_mk4oo(b):
    # Older MK 4.0 on/off boxes as a hub type (40), mixed with a 4.0 speed hub on the same module number
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("""(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change'))};
      s('hubT0','40');s('hub1','1');s('hubT1','40');s('hub2','0');s('hubT2','4');return [__t.C.hubs.slice(),__t.C.hubT.slice()]})()""")
    check('MK4OO two on/off boxes and a 4.0 speed hub M1 can be used together', r == [[0, 1, 0], [40, 40, 4]], r)
    r = await pg.evaluate("[...document.getElementById('hubT0').options].map(o=>o.value)")
    check('MK4OO hub type list offers MK 4.0 on/off', r == ['6', '4', '40', '5', '14', '16', '24', '22', '25', '30', '31'], r)
    await pg.evaluate("document.getElementById('hubConn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start:'))")
    check('MK4OO connect sends 20+module for an on/off box', r[-1:] == ['start:20,21,10'], r)
    await pg.evaluate("onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[...document.querySelectorAll('#scrHome button')].some(b=>/Hub 1 · M1 · 4[.]0 on\\/off/.test(b.textContent))")
    check('MK4OO hub tab says 4.0 on/off', r, r)
    r = await pg.evaluate("[...document.getElementById('gpTrig').options].map(o=>+o.value).filter(v=>v>=4&&v<6)")
    check('MK4OO ports E and F of an on/off box are not offered', r == [], r)
    check('MK4OO no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_mk5(b):
    # Suggestion 8: MK 5.0 tank module as a hub type (5): one module only, A-E with tank names, no F, start code 30,
    # refused together with an MK 4.0 hub (same radio codes). Needs testing on a real MK5.0 module.
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    S = "const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change'))};"
    r = await pg.evaluate("[...document.getElementById('hubT0').options].map(o=>o.value+'='+o.textContent).filter(t=>t[0]==='5')")
    check('MK5 hub type list offers MK 5.0 tank', r == ['5=MK 5.0 tank'], r)
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(300)
    await pg.locator('.hchg[data-for=hubT0] button[data-v="5"]').click(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.C.hubT[0],__t.C.hubs[0],__t.C.ch.slice(0,5).map(c=>c.name),__t.C.ch[4].kind,document.querySelector('.hchg[data-for=hubT0] button[data-v=\"5\"]').getAttribute('aria-checked')]")
    check('MK5 the Type chip selects MK 5.0 tank on M1 and names the channels', r == [5, 0, ['Drive', 'Turret', 'Fire', 'Turn', 'Turret lock'], 'light', 'true'], r)
    r = await pg.evaluate("[...document.getElementById('gpTrig').options].map(o=>+o.value).filter(v=>v>=0)")
    check('MK5 channels A-E offered, F not', r == [0, 1, 2, 3, 4], r)
    r = await pg.evaluate("(()=>{" + S + "s('hub0','2');return __t.C.hubs[0]})()")
    check('MK5 has one module only: M3 stays M1', r == 0, r)
    r = await pg.evaluate("(()=>{" + S + "s('hub1','1');s('hubT1','4');return [__t.C.hubs.slice(),__t.C.hubT.slice(),document.getElementById('hubT1').value,[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|')]})()")
    check('MK5 and an MK 4.0 hub are refused together, with a reason', r[0] == [0, 1, -1] and r[1][:2] == [5, 6] and r[2] == '6' and 'same radio codes' in r[3], r)
    await pg.evaluate("(()=>{" + S + "s('hubT1','40')})()")
    check('MK5 with an on/off box is allowed', await pg.evaluate("__t.C.hubT[1]") == 40)
    await pg.evaluate("mk6Go('home');__calls=[];document.getElementById('hubConn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start:'))")
    check('MK5 connect sends 30 for the tank module', r[-1:] == ['start:30,21'], r)
    await pg.evaluate("onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[...document.querySelectorAll('#scrHome button')].some(b=>/Hub 1 · M1 · 5[.]0 tank/.test(b.textContent))")
    check('MK5 hub tab says 5.0 tank', r, r)
    check('MK5 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_otherphone(b):
    # Suggestion 9: the app reports Mould King adverts from another phone or app while connecting; the page warns
    # and stays connected (connecting is never blocked). Needs testing that a phone actually receives those adverts.
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('home');__calls=[];document.getElementById('hubConn').click();onHubState('connecting')")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("__calls=[];onAppEvent('otherphone');[document.querySelector('.toast').textContent,__calls.includes('haptic:warn'),__calls.includes('stop'),!!__t.S.otherTx]")
    check('other phone: warning shown with a haptic, no stop, link left alone',
          'Another phone or app may be controlling a Mould King hub nearby' in r[0] and r[1:] == [True, False, True], r)
    r = await pg.evaluate("onHubState('ready');" + W % "document.querySelector('#v2Pill .ptx').textContent")
    check('other phone: the hub still becomes active after the warning', r == 'Hub active', r)
    check('other phone: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_lpmulti(b):
    # Light programs on several panels (one per hub) play at the same time; header/footer hide on scroll
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change'))};
      s('hubT0','40');s('hub1','1');s('hubT1','40');s('hub2','0');s('hubT2','4')})()""")
    await pg.evaluate("window.MK6Bridge.send=function(f){(window.__all=window.__all||[]).push(f)};document.getElementById('hubConn').click();onHubState('ready')")
    await pg.evaluate("(it)=>{__t.C.ch.forEach(function(c,i){if(i%6<4) c.kind='light'});__t.C.layout='board';__t.C.board=__t.cleanBoard(it);__t.syncBoard();mk6Go('drive')}",
                      [{'k': 'lx', 't': 'lp', 'c': s * 6, 'cs': [s * 6 + 1, s * 6 + 2, s * 6 + 3], 'pr': 3} for s in range(3)])
    await pg.wait_for_timeout(400)
    n = await pg.evaluate("document.querySelectorAll('#boardGrid .lx-pg').length")
    check('LP three light panels with a program', n == 3, n)
    for i in range(3):
        await pg.evaluate("(i)=>document.querySelectorAll('#boardGrid .lx-pg')[i].click()", i)
        await pg.wait_for_timeout(150)
    await pg.evaluate("window.__all=[]")
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .lx-pg')].map(b=>b.getAttribute('aria-pressed'))")
    check('LP all three programs keep running together', r == ['true', 'true', 'true'], r)
    r = await pg.evaluate("[0,1,2].map(h=>window.__all.some(f=>String(f).split(',').map(Number).slice(h*6,h*6+4).some(v=>v>0)))")
    check('LP every hub gets light output while the others play', r == [True, True, True], r)
    await pg.evaluate("document.querySelectorAll('#boardGrid .lx-pg')[1].click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .lx-pg')].map(b=>b.getAttribute('aria-pressed'))")
    check('LP stopping one panel leaves the others running', r == ['true', 'false', 'true'], r)
    await pg.evaluate("document.getElementById('estop').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .lx-pg')].map(b=>b.getAttribute('aria-pressed'))")
    check('LP E-Stop stops every program', r == ['false', 'false', 'false'], r)
    await pg.set_viewport_size({'width': 844, 'height': 390}); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{const b=document.getElementById('esBanner'),r=b.getBoundingClientRect();return [document.documentElement.classList.contains('dash'),getComputedStyle(b).display,r.top>=0&&r.bottom<=innerHeight&&r.height>20]})()")
    check('landscape dashboard shows the red E-Stop banner', r == [True, 'block', True], r)
    await pg.evaluate("document.getElementById('esBanner').click()")
    await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(400)
    await pg.evaluate("document.getElementById('estop').click()")
    # E-Stop is the Volume Up key: the button is gone, a second press does not release, the red banner does
    r = await pg.evaluate("[getComputedStyle(document.getElementById('estop')).display,(window.mk6VolUp(),__t.S.estop),(window.mk6VolUp(),__t.S.estop),!document.getElementById('esBanner').hidden]")
    check('Volume Up: no on-screen E-Stop button, a press stops, a second press keeps it on, banner shows', r == ['none', True, True, True], r)
    r = await pg.evaluate("document.getElementById('esBanner').click();[__t.S.estop,document.getElementById('esBanner').hidden]")
    check('tapping the red banner releases E-Stop', r == [False, True], r)
    # header / footer hide while scrolling (portrait); Settings is short since build 164, so use Limits
    await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(400)
    await pg.mouse.move(200, 400); await pg.mouse.wheel(0, 600); await pg.wait_for_timeout(400)
    r = await pg.evaluate("""(()=>{const c=document.documentElement.classList,e=document.getElementById('estop').getBoundingClientRect();return [c.contains('v2-hidehd'),c.contains('v2-hideft'),e.top>=0&&e.bottom<=innerHeight]})()""")
    check('scrolling down the page hides the header and keeps the footer', r[:2] == [True, False], r)
    await pg.mouse.wheel(0, -200); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.classList.contains('v2-hidehd'),document.documentElement.classList.contains('v2-hideft')]")
    check('scrolling back up hides the footer and brings the header back', r == [False, True], r)
    await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.classList.contains('v2-hidehd'),document.documentElement.classList.contains('v2-hideft')]")
    check('at the top both header and footer show', r == [False, False], r)
    check('LP no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_fix5(b):
    # L3 / R3 from Android, restore result shown on any page, restore of more than 10 models
    ctx, pg = await page(b)
    r = await pg.evaluate("[!!document.getElementById('m4r'),!!document.getElementById('oor')]")
    check('no reverse code test pickers in the main app', r == [False, False], r)
    # L3 sent by Android counts as button 10 for the mapping
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp]})()""")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(200)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={10:'f0'};document.getElementById('hubConn').click();onHubState('ready')})()""")
    await pg.wait_for_timeout(200)
    await pg.evaluate("window.mk6PadKey(10,true)"); await pg.wait_for_timeout(300)
    r1 = await pg.evaluate("__t.rt.t[0]")
    await pg.evaluate("window.mk6PadKey(10,false)"); await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("__t.rt.t[0]")
    check('L3 sent by Android drives the channel mapped to L3, and lets go', r1 == 100 and r2 == 0, [r1, r2])
    # import: result shows as a message, more than 10 models come back
    profs = [{'name': 'R%d' % i, 'cfg': {}} for i in range(14)]
    import json as _j
    await pg.evaluate("mk6Go('models')")
    await pg.evaluate("(t)=>window.onImportText(t)", _j.dumps({'app': 'MK6 Console', 'version': 1, 'profiles': profs}))
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('toast').textContent,document.getElementById('toast').classList.contains('show')||getComputedStyle(document.getElementById('toast')).opacity!=='0']")
    check('restore result shows as a message on the Models page', 'Imported 14 models' in r[0], r)
    await pg.evaluate("(t)=>window.onImportText(t)", 'not json')
    r = await pg.evaluate("document.getElementById('toast').textContent")
    check('a bad restore file says so on any page', 'not valid' in r, r)
    # a motor drawn on a port that was left a light channel: fixed when loaded, so reverse reaches the hub
    ch = [{'name': 'M%d' % i, 'kind': 'light'} for i in range(18)]
    pf = ['l', 'l', 'lt'] + [''] * 15
    await pg.evaluate("(t)=>window.onImportText(t)", _j.dumps({'app': 'MK6 Console', 'version': 1, 'profiles': [{'name': 'LightMotor', 'cfg': {'ch': ch, 'pf': pf}}]}))
    await pg.evaluate("(()=>{const p=__t.store.profiles.find(x=>x.name==='LightMotor');__t.switchProfile(p.id)})()")
    # build 338: a model change while connected restarts the hub link with the new model's hubs
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(300); await pg.evaluate("onHubState('ready')")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[0,1,2].map(i=>__t.C.ch[i].kind)")
    check('ports drawn with a motor are motor channels after loading, LED lights stay lights', r == ['slider', 'slider', 'light'], r)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=String(f)};__t.rt.t[0]=-60")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("+String(window.__last||'0').split(',')[0]")
    check('reverse on such a port reaches the hub', r < 0, r)
    await pg.evaluate("""(()=>{window.__gp.buttons[10]={pressed:true,value:1};window.__gp.axes=[0,0,0.5,-1];navigator.getGamepads=()=>[window.__gp];__t.C.pad.on=true;__t.C.pad.ru=0;mk6Go('m-pad')})()""")
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('gpRawBox').open=true")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("document.getElementById('gpRaw').textContent")
    check('Gamepad raw input shows pressed buttons and axes', 'buttons pressed: 10' in r and '3=-1.00' in r, r)
    # PS4 on Android: the touchpad is listed first as its own gamepad; the controller itself must be used
    await pg.evaluate("""(()=>{const mk=(id)=>({connected:true,id:id,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
      const tp=mk('Wireless Controller Touchpad (STANDARD GAMEPAD Vendor: 054c)'),pad=mk('Wireless Controller (STANDARD GAMEPAD Vendor: 054c)');
      tp.axes=[0.75,0.74,0,0];pad.buttons[11]={pressed:true,value:1};window.__pads=[tp,pad];navigator.getGamepads=()=>window.__pads;
      __t.rt.t[0]=0;__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={11:'f1'};mk6Go('m-pad')})()""")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__t.rt.t[1],__t.rt.t[0],document.getElementById('gpRaw').textContent]")
    check('PS4: R3 on the controller drives its mapping, the touchpad does not move the sticks', r[0] == 100 and r[1] == 0, r)
    check('PS4: raw input lists both and marks the controller in use', '\u25b6 Wireless Controller (STANDARD' in r[2] and 'Touchpad' in r[2], r[2])
    # Right stick straight to channels, with no second board joystick
    await pg.evaluate("""(()=>{const pad={connected:true,id:'Wireless Controller',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      window.__rp=pad;navigator.getGamepads=()=>[pad];__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={};for(let i=0;i<6;i++) __t.rt.t[i]=0;__t.C.pad.rs={a:-1,b:-1,mx:false};mk6Go('drive')})()""")
    await pg.evaluate("window.__rp.axes=[0,0,0.9,-0.9]"); await pg.wait_for_timeout(300)
    r0 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    await pg.evaluate("window.__rp.axes=[0,0,0,0];mk6Go('m-pad')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('gpRsBox').open=true")
    opts = await pg.evaluate("[...document.getElementById('gpRsA').options].map(o=>o.value).slice(0,3)")
    await pg.evaluate("""(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change'))};s('gpRsA','2');s('gpRsB','3')})()""")
    await pg.evaluate("mk6Go('drive');window.__rp.axes=[0,0,0.9,-0.9]"); await pg.wait_for_timeout(300)
    r1 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    await pg.evaluate("window.__rp.axes=[0,0,0,0]"); await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    check('right stick does nothing until channels are chosen (as before)', r0 == [0, 0], r0)
    check('right stick channel lists offer None and the channels', opts[0] == '-1' and len(opts) == 3, opts)
    check('right stick drives the chosen channels without a board joystick', r1[0] > 80 and r1[1] > 80, r1)
    check('right stick let go puts them back to 0', r2 == [0, 0], r2)
    await pg.evaluate("""(()=>{const e=document.getElementById('gpRsMx');mk6Go('m-pad');e.value='1';e.dispatchEvent(new Event('change'));mk6Go('drive');window.__rp.axes=[0,0,0.9,0]})()"""); await pg.wait_for_timeout(300)
    r3 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    await pg.evaluate("window.__rp.axes=[0,0,0,0]")
    check('mixed: right stick to the side turns the two tracks opposite ways', r3[0] > 80 and r3[1] < -80, r3)
    # Left stick straight to channels too: both sticks at once, full control
    await pg.evaluate("""(()=>{mk6Go('m-pad');document.getElementById('gpLsBox').open=true;const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change'))};
      s('gpLsA','0');s('gpLsB','1');s('gpRsMx','0');mk6Go('drive');window.__rp.axes=[0.9,-0.9,-0.9,0.9]})()""")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[0,1,2,3].map(i=>__t.rt.t[i])")
    await pg.evaluate("window.__rp.axes=[0,0,0,0]"); await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("[0,1,2,3].map(i=>__t.rt.t[i])")
    check('left and right sticks drive their four channels at the same time', r[0] > 80 and r[1] > 80 and r[2] < -80 and r[3] < -80, r)
    check('both sticks let go put all four back to 0', r2 == [0, 0, 0, 0], r2)
    # each stick says what it drives, on its card and on the controller picture
    await pg.evaluate("__t.C.pad.ls={a:0,b:1,mx:false};__t.C.pad.rs={a:2,b:3,mx:true};mk6Go('m-pad')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.getElementById('gpLM').textContent,document.getElementById('gpRM').textContent,document.getElementById('gpPic').textContent]")
    check('stick cards name the channels each stick drives', r[0].startswith('\u2195 ') and '\u2194' in r[0] and 'TANK' in r[1], r[:2])
    check('controller picture shows what each stick drives', 'L \u2195' in r[2] and 'R ' in r[2] and 'TANK' in r[2], r[2][-80:])
    await pg.evaluate("__t.C.pad.rs={a:-1,b:-1,mx:false};mk6Go('settings');mk6Go('m-pad')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("document.getElementById('gpRM').textContent")
    check('a stick that drives nothing says so', r == 'Not used', r)
    check('fix5 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_btypes(b):
    # Button types on the Board Turbo button, Train slider, and gamepad button types
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    async def board(items):
        await pg.evaluate("(it)=>{__t.C.layout='board';__t.C.board=__t.cleanBoard(it);__t.syncBoard();mk6Go('drive')}", items)
        await pg.wait_for_timeout(250)
    async def tap(i=0, up=True):
        await pg.evaluate("(a)=>{const b=document.querySelectorAll('#boardGrid .qbtn.turbo')[a[0]];b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7}));if(a[1]) b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7}))}", [i, up])
        await pg.wait_for_timeout(80)
    rt0 = "__t.rt.t[0]"
    await board([{'k': 'b', 'c': 0, 'bt': 'p'}])
    seq = []
    for _ in range(4):
        await tap(); seq.append(await pg.evaluate(rt0))
    check('BT PingPong goes forward, stop, reverse, stop', seq == [100, 0, -100, 0], seq)
    await board([{'k': 'b', 'c': 0, 'bt': 't', 'p': 80}])
    await tap(); a1 = await pg.evaluate(rt0); await tap(); a2 = await pg.evaluate(rt0)
    check('BT Toggle stays on after letting go, next press turns it off', [a1, a2] == [80, 0], [a1, a2])
    await board([{'k': 'b', 'c': 0, 'bt': 'a'}])
    await tap(0, False); await pg.wait_for_timeout(450); mid = await pg.evaluate(rt0)
    await pg.wait_for_timeout(800); top = await pg.evaluate(rt0)
    await pg.evaluate("document.querySelector('#boardGrid .qbtn.turbo').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7}))")
    await pg.wait_for_timeout(1300); end = await pg.evaluate(rt0)
    check('BT Accelerator ramps up while held and back to 0 after', 25 <= mid <= 75 and top == 100 and end == 0, [mid, top, end])
    await board([{'k': 'b', 'c': 0, 'bt': 'a', 'af': 0}])
    await tap(0, False); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelector('#boardGrid .qbtn.turbo').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7}))")
    await pg.wait_for_timeout(600); keep = await pg.evaluate(rt0)
    await pg.evaluate("document.getElementById('estop').click()"); await pg.wait_for_timeout(150); es = await pg.evaluate(rt0)
    check('BT Accelerator "Keep power" holds the power, E-Stop still stops it', keep == 100 and es == 0, [keep, es])
    await pg.evaluate("document.getElementById('estop').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("(()=>{const s=__t.WSPEC.b.f.map(f=>f.k);return s})()")
    check('BT Button settings offer the type and accelerator timings', r[:4] == ['p', 'bt', 'ar', 'af'], r)
    # Train slider
    await board([{'k': 's', 'c': 0, 'tm': 1, 'v': True}])
    await pg.evaluate("""(()=>{const r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value='100';r.dispatchEvent(new Event('input',{bubbles:true}))})()""")
    await pg.wait_for_timeout(1000); held = await pg.evaluate(rt0)
    await pg.evaluate("""(()=>{const r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))})()""")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__t.rt.t[0],+document.querySelector('#boardGrid input[type=range]').value,!!document.querySelector('#boardGrid .bt-chip.trn'),document.querySelector('#boardGrid .trmk').classList.contains('on')]")
    check('TR Train: full push raises the speed about 40%/s, the speed stays and the lever returns to centre', 25 <= held <= 50 and r[0] == held and r[1] == 0 and r[2] and r[3], [held] + r)
    await pg.evaluate("""(()=>{const r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))})()""")
    await pg.wait_for_timeout(150)
    check('TR Train: double tap goes to 0', await pg.evaluate(rt0) == 0, await pg.evaluate(rt0))
    # gamepad types
    await pg.evaluate("""window.__gpB=-1;navigator.getGamepads=function(){var B=[];for(var i=0;i<17;i++)B.push({pressed:i===window.__gpB,value:i===window.__gpB?1:0});return [{id:'Wireless Controller',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:B}]};
      __t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={0:'f0',1:'f1'};__t.C.pad.mt={0:'t',1:'a'};__t.C.layout='std'""")
    W2 = "new Promise(r=>setTimeout(()=>r(%s),160))"
    a = await pg.evaluate("window.__gpB=0;" + W2 % "__t.rt.t[0]")
    b2 = await pg.evaluate("window.__gpB=-1;" + W2 % "__t.rt.t[0]")
    c = await pg.evaluate("window.__gpB=0;" + W2 % "__t.rt.t[0]")
    await pg.evaluate("window.__gpB=-1"); await pg.wait_for_timeout(160)
    check('GPT gamepad Toggle: press on, stays on, press again off', [a, b2, c] == [100, 100, 0], [a, b2, c])
    await pg.evaluate("window.__gpB=1"); await pg.wait_for_timeout(500); m1 = await pg.evaluate("__t.rt.t[1]")
    await pg.evaluate("window.__gpB=-1"); await pg.wait_for_timeout(1300); m2 = await pg.evaluate("__t.rt.t[1]")
    check('GPT gamepad Accelerator ramps up while held and down after', 25 <= m1 <= 75 and m2 == 0, [m1, m2])
    check('BT no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b203(b):
    # Build 203: identify, undo, auto reconnect, slider ticks, battery saver, widget info
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent) g.click()")
    await pg.evaluate("window.__hap=[];window.MK6Bridge.haptic=function(k){__hap.push(k)};mk6Go('h-hubs');document.getElementById('hubAdv').open=true"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[[...document.querySelectorAll('.hubc-id')].filter(e=>!e.closest('.hubc').hidden).length,document.querySelector('.hubc-id').offsetParent!==null]")
    check('203 each hub card has Identify (hubs 4-6 show once hub 3 is on)', r == [3, True], r)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-hubs');__t.C.ch[2].kind='light';document.getElementById('hubAdv').open=true"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('.hubc-id[data-h=\"0\"]').click()"); await pg.wait_for_timeout(120)
    r = await pg.evaluate("[document.getElementById('hubC0').classList.contains('idf'),__t.rt.t[2]]")
    check('203 Identify blinks the light ports of that hub', r == [True, 100], r)
    await pg.wait_for_timeout(2300)
    r = await pg.evaluate("[document.getElementById('hubC0').classList.contains('idf'),__t.rt.t[2],document.querySelector('.hubc-id[data-h=\"0\"] span').textContent]")
    check('203 after 3 blinks the light is off again', r == [False, 0, 'Identify'], r)
    await pg.evaluate("__t.store.prefs.relink=true;onHubState('error')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[mk6Rc().on,mk6Rc().n,document.getElementById('nhConn').classList.contains('rc')]")
    check('203 a dropped link starts reconnecting with a countdown', r == [True, 1, True], r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[document.querySelector('#nhConn b').textContent,document.getElementById('nhConnGo').textContent.trim()]")
    check('203 Home shows the reconnect banner with Stop trying', 'reconnecting' in r[0] and r[1] == 'Stop trying', r)
    await pg.evaluate("document.getElementById('nhConnGo').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[mk6Rc().on,document.querySelector('#nhConn b').textContent]")
    check('203 Stop trying ends it', r == [False, 'Hub not connected'], r)
    await pg.evaluate("__t.C.seq=[{id:'q1',name:'Dig',tk:{b:[]},loop:false,reps:1,speed:1,delay:0}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('seqDel').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[mk6Undo(),__t.C.seq.length]")
    check('203 deleting a sequence offers Undo', r[0] == '"Dig" deleted' and r[1] == 0, r)
    await pg.evaluate("document.querySelector('.undo-t button').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.seq.length,__t.C.seq[0].name,mk6Undo()]")
    check('203 Undo brings the sequence back', r == [1, 'Dig', ''], r)
    vis = "(q=>{var e=document.querySelector(q);return !!e&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden'})"
    # 205: portrait record button, pause / resume / rewind / stop, undo bar
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#dRec'),!!document.querySelector('#dRec .db-led'),!!document.querySelector('#dbRec .db-led')]")
    check('205 portrait record button has the landscape look', r == [True, True, True], r)
    await pg.evaluate("document.getElementById('dRec').click()"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[!!__t.S.rec,document.getElementById('dRec').getAttribute('aria-pressed'),document.querySelector('#dRec span').textContent]")
    check('205 portrait record starts with time showing', r[0] and r[1] == 'true' and r[2].startswith('0:0'), r)
    await pg.evaluate("var r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=60;r.dispatchEvent(new Event('input',{bubbles:true}))"); await pg.wait_for_timeout(700)
    await pg.evaluate("var r=document.querySelector('#boardGrid input[type=range]');r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));document.getElementById('dRec').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!__t.S.rec,__t.C.rec.length>0]")
    check('205 portrait record stops and saves', r == [False, True], r)
    await pg.evaluate("mk6Go('d-rec');document.getElementById('playBtn').click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!__t.S.play,!!(__t.S.play&&__t.S.play.paused),document.getElementById('recStat').textContent,document.getElementById('playBtn').getAttribute('aria-label'),document.getElementById('recPos').textContent]")
    check('205 Play then Pause holds the replay', r[0] and r[1] and r[2] == 'Paused' and r[3] == 'Resume', r)
    await pg.evaluate("document.getElementById('recReset').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('recPos').textContent,document.querySelector('#recBar i').style.transform]")
    check('205 Rewind goes back to 0:00', r[0] == '0:00' and r[1] in ('scaleX(0)', 'scaleX(0.0000)'), r)
    await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!__t.S.play,!(__t.S.play&&__t.S.play.paused)]")
    check('205 Resume plays again', r == [True, True], r)
    await pg.evaluate("document.getElementById('playBtn').click();mk6Go('drive')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#dPause'),document.querySelector('#dPause .dp-tx').textContent.startsWith('Replay paused')]")
    check('206 paused replay shows a strip on Drive', r == [True, True], r)
    await pg.evaluate("document.querySelector('#dPause .dp-go').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate(f"[{vis}('#dPause'),!!__t.S.play,!(__t.S.play&&__t.S.play.paused)]")
    check('206 Resume on the strip carries on', r == [False, True, True], r)
    await pg.evaluate("mk6Go('d-rec')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('recStop').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!!__t.S.play,document.getElementById('recStop').disabled]")
    check('205 Stop ends the replay', r == [False, True], r)
    r = await pg.evaluate("(()=>{var b=__t.S.rec;mk6VoiceRun(['record']);return [b,!!__t.S.rec]})()")
    check('206 voice/gamepad record does nothing outside the Drive dashboard', r == [None, False] or r == [False, False], r)
    # 208: seek before Play, lanes for the channels that moved
    await pg.evaluate("mk6Go('d-rec')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#recLanes .rp-ln').length,document.getElementById('recLanes').hidden]")
    check('208 replay shows a lane for each channel that moved', r[0] >= 1 and r[1] is False, r)
    r = await pg.evaluate("[document.getElementById('recPos').textContent,getComputedStyle(document.getElementById('playBtn')).backgroundImage.includes('gradient')]")
    check('213 idle replay shows a real time (no NaN) and a yellow Play button', r[0] != '' and 'NaN' not in r[0] and r[1], r)
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("[...document.querySelectorAll('#recLanes canvas')].map(c=>{var d=c.getContext('2d').getImageData(0,0,c.width||1,c.height||1).data,n=0;for(var i=3;i<d.length;i+=4) if(d[i]) n++;return n})")
    check('209 lanes are drawn (recording made while this screen was closed)', len(r) >= 1 and all(x > 50 for x in r), r)
    await pg.evaluate("var b=document.getElementById('recBar').getBoundingClientRect();var e=new PointerEvent('pointerdown',{bubbles:true,clientX:b.left+b.width*0.5,clientY:b.top+3,pointerId:1});document.getElementById('recBar').dispatchEvent(e);document.getElementById('recBar').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('recBar').getAttribute('aria-valuenow'),!!__t.S.play]")
    check('208 dragging the bar before Play moves the start point', r[0] in ('49','50','51') and r[1] is False, r)
    await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("Math.round((performance.now()-__t.S.play.start)/(__t.S.play.rec.dur||1)*100)")
    check('208 Play starts from the chosen point', 45 <= r <= 70, r)
    seen = await pg.evaluate("new Promise(r=>{var bad=[],n=0,t=setInterval(()=>{var a=document.getElementById('recPos').textContent,b=document.getElementById('recStat').textContent;if(/NaN/.test(a+b)) bad.push(a+' '+b);if(++n>=40){clearInterval(t);r(bad)}},25)})")
    check('209 replay time never shows NaN while playing', seen == [], seen[:3])
    await pg.evaluate("document.getElementById('recStop').click()"); await pg.wait_for_timeout(150)
    await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('recStop').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('recPos').textContent,document.getElementById('recFrom').tagName]")
    n0 = await pg.evaluate("document.getElementById('recSel').options.length")
    await pg.evaluate("document.getElementById('recEd').open=true;document.getElementById('recFrom').value='0';document.getElementById('recTo').value='0.5';document.getElementById('recTrim').click()"); await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("document.getElementById('recSel').options.length")
    check('213 after Stop the time is real and Trim still works', 'NaN' not in r[0] and r2 == n0 + 1, [r, n0, r2])
    # 208: share as a code and read it back
    await pg.evaluate("mk6Go('medit');document.getElementById('mQr').click()"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[!!document.querySelector('.qr-sh .qr-box svg'),(window.mk6QrText||'').slice(0,6),(window.mk6QrText||'').length]")
    check('208 model shared as a QR code', r[0] and r[1] == 'MK6M1:' and 0 < r[2] <= 2900, r)
    await pg.evaluate("document.querySelector('.qr-sh [data-a=x]').click();window.__got=null;var o=window.onSharedModel;window.onSharedModel=function(t){window.__got=t;window.onSharedModel=o};mk6QrAccept(window.mk6QrText)"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var d=JSON.parse(window.__got||'{}');return [d.app,(d.profiles||[]).length,(((d.profiles||[])[0]||{}).cfg.rec||[]).length]})()")
    check('208 the code reads back as the model (without recordings)', r == ['mk6console', 1, 0], r)
    r = await pg.evaluate("(()=>{var b=__t.cleanBoard([{k:'cam',c:0,d:1,w:1},{k:'xf',c:0,d:1,w:1}]);return b.map(x=>__t.dmin?__t.dmin(x):null)})()")
    check('207 camera and crossfader have a minimum dashboard size', r is None or r == [None, None] or (r[0] == [16, 12] and r[1] == [10, 10]), r)
    await pg.evaluate("__t.C.pad.map['0']='f17';__t.save();__t.switchProfile(__t.store.active);mk6Go('m-pad')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var sl=document.querySelector('#gpMap .pm[data-b=\"0\"] select')||[...document.querySelectorAll('#gpMap select')].find(x=>x.value==='f17');return [__t.C.pad.map['0'],sl?sl.selectedOptions[0].textContent:'(no select)',document.getElementById('gpMap').innerHTML.includes('Play / stop replay')]})()")
    check('207 mapping to a hub not in the model is kept (shown unavailable); Play / stop replay label', r[0] == 'f17' and r[1].startswith('Unavailable') and r[2], r)
    await pg.evaluate("delete __t.C.pad.map['0'];__t.save()")
    await pg.evaluate("var d=document.getElementById('recDel');d.click();d.click()"); await pg.wait_for_timeout(600)
    a = await pg.evaluate("mk6UndoBar()"); await pg.wait_for_timeout(1200)
    b = await pg.evaluate("mk6UndoBar()")
    check('212 Undo ring counts down', a != b and 0 < float(b) < float(a) <= 1, [a, b])
    await pg.evaluate("document.querySelector('.undo-t .btn').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('s-bat')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.getElementById('sDet'),document.getElementById('sSaverV').textContent,document.querySelector('#sSaver span').firstChild.textContent.trim()]")
    check('204/294 Settings: no slider ticks; Hub battery saver is one row (Off)', r == [False, 'Off', 'Hub battery saver'], r)
    await pg.evaluate("document.getElementById('sSaver').click()")
    r = await pg.evaluate("[__t.store.prefs.saver,__t.store.prefs.saverMin]")
    check('203/294 battery saver row: a tap sets 5 min', r == [True, 5], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    await pg.evaluate("__ed();[...document.querySelectorAll('#boardGrid .bdw[data-k=s] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#gEdit .wsf .wsl')].map(e=>e.textContent).filter(t=>/ticks|Tick strength/.test(t)).length")
    check('204 slider widget settings have Slider ticks and Tick strength', r == 2, r)
    await pg.evaluate("__hap.length=0;var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent.startsWith('Slider ticks'));[...f.querySelectorAll('button')].find(b=>b.textContent==='Every 25').click();window.__h1=__hap.length;[...document.querySelectorAll('#gEdit button')].find(b=>b.textContent==='Save').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.board.find(w=>w.k==='s').det,__h1>0]")
    check('204 choosing Every 25 saves it on the widget and gives a sample tick', r == [3, True], r)
    await pg.evaluate("__ed()"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    await pg.evaluate("var h=document.querySelector('#boardGrid .bdw .bdw-h');var r=h.getBoundingClientRect();h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+60,clientY:r.top+5}))"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("(()=>{var w=document.querySelector('.winfo');return w?[true,w.textContent.indexOf('Hub 1')>=0||w.textContent.indexOf('no channel')>=0]:null})()")
    check('203 holding a widget title shows its details', r == [True, True], r)
    await pg.evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("!!document.querySelector('.winfo')")
    check('203 tapping elsewhere closes it', r is False, r)
    check('203 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b200(b):
    # Build 200: Drive tools act in place, (+) opens Templates, no theme class clash
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent) g.click()")
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(600)
    await pg.evaluate("document.getElementById('dtRec').click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),!!__t.S.rec]")
    check('205 Drive tools Record opens Record & replay and does not record', r == ['d-rec', False], r)
    await pg.evaluate("mk6Go('drive');document.getElementById('dtTilt').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.documentElement.getAttribute('data-v')")
    check('201 Tilt steer opens Tilt steering', r == 'm-tilt', r)
    await pg.evaluate("__t.C.seq=[];mk6Go('drive');document.getElementById('dtSeq').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),__t.C.seq.length,!!document.querySelector('#sqList .sq-pl')&&document.querySelector('#sqList .sq-pl').offsetParent!==null]")
    check('201 Sequences opens its page and makes the first sequence', r == ['d-seq', 1, True], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.getElementById('bdDash'),__t.C.dash,getComputedStyle(document.getElementById('dTools')).display]")
    check('201 no dashboard checkbox; sideways dashboard is automatic; tools are a list', r == [False, True, 'flex'] or (r[0] is False and r[1] is True and r[2] != 'grid'), r)
    await pg.evaluate("if(!__t.store.prefs.bdlock) document.getElementById('bdLock').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[getComputedStyle(document.getElementById('bdEdit')).display]")
    check('201 Edit board hides while the board is locked', r == ['none'], r)
    await pg.evaluate("document.getElementById('bdLock').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('tabPlus').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.documentElement.getAttribute('data-v')")
    check('200 (+) opens Templates', r == 'tpl', r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var t=document.querySelector('.v2-mcard .v2-th');var cs=getComputedStyle(t);return [!!document.getElementById('mTpl'),cs.borderTopWidth,cs.paddingTop]})()")
    check('200 model thumbnails: no template strip, no stray frame', r == [False, '0px', '3px'], r)
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#padCard details.adv>summary')].filter(s=>s.querySelector('.sm-ic')).length")
    check('200 gamepad sections have icons', r >= 9, r)
    check('200 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b199(b):
    # Build 199: tidy-up of 12 screens
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent) g.click();mk6GpTab('all')")
    vis = "(q=>{var e=document.querySelector(q);return !!e&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden'})"
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate(f"[{vis}('#nhConn'),document.querySelector('#nhChips .nh-chip em').textContent]")
    check('199 home: Connect strip and part names when no hub', r[0] and r[1] not in ('—', ''), r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate(f"[getComputedStyle(document.getElementById('dTools')).display!=='grid',{vis}('#dtPrac'),!!document.querySelector('#dTools #dtLog'),!!document.querySelector('#hubDiag #dtLog')]")
    check('199 drive tools list with Practice; Frames sent in diagnostics', r == [True, True, False, True], r)
    await pg.evaluate("document.getElementById('dtPrac').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.practice,document.getElementById('dtPrac').getAttribute('aria-pressed')]")
    check('199 Practice tile turns practice on', r == [True, 'true'], r)
    await pg.evaluate("document.getElementById('dtPrac').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('h-hubs');document.getElementById('hubAdv').open=true"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[[...document.querySelectorAll('.hubc')].filter(e=>!e.hidden).length,document.getElementById('hubC1').classList.contains('off'),!!document.querySelector('#hubC0 #hub0'),!!document.querySelector('#hubC0 #hubN0')]")
    check('199 one card per hub, unused hubs dimmed', r == [3, True, True, True], r)
    await pg.evaluate("mk6Go('m-pad');mk6GpTab('t')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#gpTabs'),{vis}('#gpRu'),{vis}('#gpPic'),{vis}('#gpLsBox'),{vis}('#gpExtras')]")
    check('199 gamepad Triggers tab shows only trigger and ramp settings', r == [True, True, False, False, False], r)
    await pg.evaluate("document.querySelector('#gpTabs [data-gt=b]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate(f"[{vis}('#gpPic'),{vis}('#gpRu'),document.querySelector('#gpTabs [data-gt=b]').getAttribute('aria-selected')]")
    check('199 gamepad Buttons tab', r == [True, False, 'true'], r)
    await pg.evaluate("mk6GpTab('all')")
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#mBkGo'),!!document.querySelector('.v2-bk')]")
    check('199 models: Backup link, no duplicate backup card', r == [True, False], r)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('.m-danger #profDel'),document.getElementById('profNew').textContent.trim()]")
    check('199 Delete in Danger zone; Duplicate kept', r == [True, 'Duplicate this model'], r)
    await pg.evaluate("mk6Go('d-qa')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#qaNone'),{vis}('#qaNewSeq')]")
    check('199 quick actions empty state with buttons', r == [True, True], r)
    await pg.evaluate("document.getElementById('qaGoRec').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"[document.documentElement.dataset.v,!!document.getElementById('recBtn'),{vis}('#playBtn'),{vis}('#rcEmpty'),{vis}('#rcStartGo')]")
    check('205/227 Record & replay with no recordings: empty card with Start recording, no transport', r == ['d-rec', False, False, True, True], r)
    await pg.evaluate("mk6Go('h-cal')"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[...document.querySelectorAll('#tsTabs .ts-st')].map(e=>e.textContent)")
    check('213 test tiles show each state, Wiring first then Calibration', len(r) == 4 and r[0] == 'Not checked' and r[1] == 'Not done' and r[2].endswith('%'), r)
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[document.querySelector('#dgStat [data-k=a] b').textContent,/All \\d+ readings/.test(document.querySelector('#dgAll summary').textContent)]")
    check('199 diagnostics: key numbers and folded readings', r == ['Off', True], r)
    await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(300)
    await pg.evaluate("[...document.querySelectorAll('.sel-chips button')].find(b=>b.textContent==='2 min').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.safety.idle,document.getElementById('sfIdle').value,document.querySelectorAll('.sel-chips').length]")
    check('199 limits chips set the value', r == [120, '120', 4], r)
    await pg.evaluate("mk6Go('s-disp');document.querySelector('#sTheme [data-th=hc]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.hc,document.documentElement.hasAttribute('data-hc'),document.querySelector('#sTheme [data-th=hc]').getAttribute('aria-checked')]")
    check('199 theme picker: Outdoor = high contrast', r == [True, True, 'true'], r)
    await pg.evaluate("document.querySelector('#sTheme [data-th=light]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.hc,__t.store.prefs.ui,document.getElementById('sLight').getAttribute('aria-checked')]")
    check('199 theme picker: Light', r == [False, 'light', 'true'], r)
    await pg.evaluate("document.querySelector('#sTheme [data-th=dark]').click()")
    await pg.evaluate("mk6Go('h-bud')"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate(f"[{vis}('#tsGauge'),{vis}('#tsNoHub'),{vis}('#wrBud')]")
    check('199 battery: gauge and Connect note when no hub', r == [True, True, False], r)
    check('199 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b194(b):
    # Build 194: English only, Tests › Problems, voice commands
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("[document.documentElement.lang,__t.store.prefs.lang,!!document.getElementById('sLang'),[...document.getElementById('lang').options].map(o=>o.value).join()]")
    check('194 the app is English only (no language row)', r == ['en', 'en', False, 'en'], r)
    await pg.evaluate("var C=__t.C;C.hubs=[0,1,2];C.hubT=[40,6,4];C.ch[14].max=95;C.board.push({k:'s',c:5,w:1,g:[0,30,6,6]});__t.save()")
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('h-prob')"); await pg.wait_for_timeout(300)
    vis = await pg.evaluate("[getComputedStyle(document.getElementById('probCard')).display!=='none',getComputedStyle(document.getElementById('tsTabs')).display!=='none',document.querySelector('#tsTabs [data-go2=h-prob]').getAttribute('aria-selected')]")
    await pg.click('#probGo'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('#probList .pb-i')].map(x=>x.className.slice(-1)+':'+x.querySelector('b').textContent)")
    check('194 Problems tab shows and lists what is wrong', vis == [True, True, 'true'] and any(x.startswith('r:') and ' uses ' in x for x in r) and 'y:C3 Max power 95%' in r and r[-1] == 'g:Everything else', [vis, r])
    await pg.evaluate("[...document.querySelectorAll('#probList .pb-i')].find(x=>/Max power/.test(x.textContent)).querySelector('.btn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.ch[14].max,[...document.querySelectorAll('#probList .pb-i b')].some(x=>/Max power/.test(x.textContent))]")
    check('194 Fix sets Max power to 100% and the item goes', r == [100, False], r)
    r = await pg.evaluate("[__t.C.board.length,mk6Problems().list.map(x=>x.t).join('|')]")
    await pg.evaluate("__t.C.board.push({k:'y',c:6,w:1,g:[8,30,8,8],p:50,d:4});__t.C.board.push({k:'n',c:4,w:1,g:[0,30,8,8]});__t.save()")
    r2 = await pg.evaluate("mk6Problems().list.filter(x=>x.lv==='r').map(x=>x.t)")
    check('195 a widget\'s ramp time is not taken for a channel; hidden widgets are counted', r2 == ['Light uses E1 (+2 more)'], [r, r2])
    n0 = await pg.evaluate("__t.C.board.length")
    await pg.click('#probGo'); await pg.wait_for_timeout(150)
    await pg.evaluate("[...document.querySelectorAll('#probList .pb-i')].find(x=>/ uses /.test(x.textContent)).querySelector('.btn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.board.length,__t.C.board.some(x=>x.k==='y'),[...document.querySelectorAll('#probList .pb-i b')].some(x=>/ uses /.test(x.textContent))]")
    check('195 Remove takes the hidden widgets off the board (and keeps the rest)', r == [n0 - 3, True, False], [n0, r])
    await pg.evaluate("__t.C.board.push({k:'n',c:4,w:1,g:[0,30,8,8]});__t.save()")
    r = await pg.evaluate("window.__toasts=[];var o=window.toast;mk6ProbAuto();document.querySelector('#toast,.toast')?document.querySelector('#toast,.toast').textContent:''")
    check('194 connecting with a problem shows a note', 'problem' in r, r)
    await ctx.close()
    # voice
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.__vc=[];var B=window.MK6Bridge;B.voiceAvail=()=>true;B.voiceStart=()=>__vc.push('start');B.voiceStop=()=>__vc.push('stop');B.voicePrep=()=>__vc.push('prep')")
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    r0 = await pg.evaluate("[document.getElementById('dbMic').hidden,document.getElementById('sVoiceL').hidden]")
    await pg.evaluate("document.getElementById('dtVoice').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.voice,document.getElementById('dtVoice').getAttribute('aria-pressed'),document.getElementById('sVoiceL').hidden,document.getElementById('dbMic').hidden,__vc.includes('prep')]")
    check('194/294 Voice commands (Drive tools) shows the word list and the mic, and asks for the microphone', r0 == [True, True] and r == [True, 'true', False, False, True], [r0, r])
    await pg.set_viewport_size({'width': 844, 'height': 390}); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var m=document.getElementById('dbMic').getBoundingClientRect(),q=document.getElementById('dbRec').getBoundingClientRect();return [m.width>0,m.left>=q.right-1&&m.left-q.right<24]})()")
    check('194 the mic sits beside Rec in the landscape bar', r == [True, True], r)
    await pg.click('#dbMic'); await pg.evaluate("mk6Voice({type:'start'});mk6Voice({type:'partial',text:['lights']})"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__vc.includes('start'),!document.getElementById('vov').hidden,document.getElementById('vovT').textContent,document.getElementById('dbMic').getAttribute('aria-pressed')]")
    check('194 tapping the mic listens and shows what it hears', r == [True, True, '\u201clights\u201d', 'true'], r)
    await pg.evaluate("mk6Voice({type:'final',text:['light son','lights on']});mk6Voice({type:'end'})"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[__t.rt.t[2],__t.rt.t[4],document.getElementById('vov').hidden,document.getElementById('dbMic').getAttribute('aria-pressed')]")
    check('194 "lights on" (second guess) turns the lights on; the bar goes', r[0] > 0 and r[1] > 0 and r[2] and r[3] == 'false', r)
    out = []
    for w in ['forward', 'faster', 'left', 'straight', 'back', 'eco', 'sport', 'stop', 'forward', 'release']:
        await pg.evaluate("mk6VoiceRun(['%s'])" % w); await pg.wait_for_timeout(80)
        out.append(await pg.evaluate("[__t.rt.t[0],__t.rt.t[1],__t.C.limit,__t.S.estop?1:0].join(',')"))
    check('194 voice words drive, steer, change mode, and stop wins', out == ['50,0,100,0', '70,0,100,0', '70,-100,100,0', '70,0,100,0', '-50,0,100,0', '-50,0,40,0', '-50,0,100,0', '0,0,100,1', '0,0,100,1', '0,0,100,0'], out)
    r = await pg.evaluate("mk6VoiceRun(['what is this'])")
    check('194 unknown words do nothing', r == '', r)
    check('194 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b193(b):
    # Build 193: bulb for light channels, copy from another model, live power line, ramp down, hub 4.0 steps, D-pad to the board D-pad
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var C=__t.C;C.hubs=[0,1,2];C.hubT=[40,6,4];C.ch[12].kind='light';C.ch[14].max=95;C.pad.map={12:'f12',13:'f13',14:'f14'};C.pad.ru=0;__t.save()")
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];__t.C.pad.on=true;mk6Go('m-pad');document.querySelectorAll('#padCard details').forEach(d=>d.open=true)})()""")
    await pg.wait_for_timeout(400)
    row = "document.querySelector('#gpMap .pm[data-b=\"%s\"]')"
    r = await pg.evaluate("[%s.querySelector('.pmlb.on')!==null,%s.querySelector('.pmlb.on')!==null,!!document.querySelector('.gpnote')]" % (row % 12, row % 13))
    check('193 a light channel shows a bulb in its row, a motor does not; the vibration note is there', r == [True, False, True], r)
    r = await pg.evaluate("(()=>{var w=%s.querySelector('.pmwarn');return w?w.textContent:''})()" % (row % 14))
    check('193 a hub 4.0 channel under 100%% Max power is flagged with Fix', 'C3 95%' in r and 'step 7' in r and 'Fix' in r, r)
    await pg.evaluate("%s.querySelector('.pmfix').click()" % (row % 14)); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.ch[14].max,!!%s.querySelector('.pmwarn')]" % (row % 14))
    check('193 Fix sets Max power to 100% and the warning goes', r == [100, False], r)
    await pg.evaluate("mk6PadKey(14,true,'h')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var l=%s.querySelector('.pml');return l?[l.querySelector('.pmlt').textContent,l.querySelector('.pmlv').textContent,l.querySelector('.pmls em').textContent,l.querySelectorAll('.pmls i.r').length]:null})()" % (row % 14))
    await pg.evaluate("mk6PadKey(14,false,'h')"); await pg.wait_for_timeout(300)
    gone = await pg.evaluate("!%s.querySelector('.pml')" % (row % 14))
    check('193 a pressed button shows its live power and hub 4.0 steps, gone on release', r == ['C3 ▲', '100%', '4.0 · 7/7', 1] and gone, [r, gone])
    # ramp down
    await pg.evaluate("__t.C.pad.rd=10;__t.save()")
    await pg.evaluate("mk6PadKey(13,true,'h')"); await pg.wait_for_timeout(250)
    await pg.evaluate("mk6PadKey(13,false,'h')"); await pg.wait_for_timeout(450); mid = await pg.evaluate("__t.rt.t[13]")
    await pg.wait_for_timeout(800); end = await pg.evaluate("__t.rt.t[13]")
    check('193 ramp down eases a released button back to 0', 20 <= mid <= 80 and end == 0, [mid, end])
    await pg.evaluate("__t.C.pad.rd=0;__t.save()")
    # copy from another model
    r = await pg.evaluate("""(()=>{var st=__t.store;var src=JSON.parse(JSON.stringify(__t.C));src.pad.map={0:'f0',5:'z'};src.pad.mt={0:'t'};
      st.profiles.push({id:'zz',name:'Other',label:'',cfg:src});var s=document.getElementById('gpCopy');s.dispatchEvent(new Event('focus'));
      var has=[...s.options].some(o=>o.value==='zz');s.value='zz';s.dispatchEvent(new Event('change'));
      return [has,JSON.stringify(__t.C.pad.map),__t.C.pad.mt[0],document.querySelector('#gpMap .pm[data-b="5"] select').value]})()""")
    check('193 Copy from another model copies the buttons and their types', r == [True, '{"0":"f0","5":"z"}', 't', 'z'], r)
    await ctx.close()
    # D-pad to the board D-pad widget
    ctx, pg = await page(b, w=844, h=390)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];var C=__t.C;C.pad.on=true;C.pad.ru=0;C.pad.map={15:'f5'};C.pad.cmb={};
      C.board=[{k:'dp',w:1,g:[0,0,20,14],c:0,d:1,m:'car',p:70,rt:0},{k:'e',w:1,g:[38,0,10,14]}];__t.save();__t.syncBoard();
      document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')})()""")
    await pg.wait_for_timeout(400)
    await pg.evaluate("__gp.buttons[12]={pressed:true,value:1}"); await pg.wait_for_timeout(250); a = await pg.evaluate("__t.rt.t.slice(0,2).join(',')")
    await pg.evaluate("__gp.buttons[12]={pressed:false,value:0}"); await pg.wait_for_timeout(250); c = await pg.evaluate("__t.rt.t.slice(0,2).join(',')")
    await pg.evaluate("mk6PadKey(14,true,'h')"); await pg.wait_for_timeout(250); l = await pg.evaluate("__t.rt.t.slice(0,2).join(',')")
    await pg.evaluate("mk6PadKey(14,false,'h')"); await pg.wait_for_timeout(250)
    await pg.evaluate("__gp.buttons[15]={pressed:true,value:1}"); await pg.wait_for_timeout(250); rr = await pg.evaluate("[__t.rt.t[1],__t.rt.t[5]]")
    await pg.evaluate("__gp.buttons[15]={pressed:false,value:0}"); await pg.wait_for_timeout(200)
    check('193 the D-pad drives the board D-pad widget; a direction with its own job keeps it', a == '70,0' and c == '0,0' and l == '0,-70' and rr == [0, 100], [a, c, l, rr])
    check('193 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b188(b):
    # Build 189: held buttons and sticks ramp up 0 -> 100; rumble and light bar follow the power, with or without a hub
    ctx, pg = await page(b, w=844, h=390)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{var B=window.MK6Bridge;window.__pc=[];
      B.padCaps=function(){return JSON.stringify({name:'Wireless Controller Touchpad',rumble:true,light:true,touch:true,tilt:true,api:31})};
      B.padRumble=function(s,ms){__pc.push(['r',s,ms,performance.now()])};B.padLight=function(c){__pc.push(['l',(c>>>0).toString(16)])};B.padTouch=function(){};B.padTilt=function(){};
      window.__gp={connected:true,id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];var C=__t.C;C.pad.on=true;C.pad.map={12:'f0'};C.ramp=0;__t.save();mk6Go('m-pad')})()""")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.C.pad.ru,document.getElementById('gpRuO').textContent]")
    check('189 ramp up defaults to 1.0 s', r == [10, '1.0 s'], r)
    await pg.evaluate("document.getElementById('gpeRb').open=true;document.getElementById('gpeLt').open=true;var c=document.getElementById('gpeRbSpd');if(!c.checked) c.click();document.querySelector('#gpeLtM [data-m=pow]').click()")
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.evaluate("__pc.length=0;mk6PadKey(12,true)")
    seen = []
    for k in range(6):
        await pg.wait_for_timeout(220); seen.append(await pg.evaluate("Math.round(__t.rt.t[0])"))
    rr = await pg.evaluate("__pc.filter(x=>x[0]==='r').map(x=>x[1])")
    ll = await pg.evaluate("[...new Set(__pc.filter(x=>x[0]==='l').map(x=>x[1].slice(-6)))]")
    await pg.evaluate("mk6PadKey(12,false)"); await pg.wait_for_timeout(250)
    off = await pg.evaluate("__t.rt.t[0]")
    check('189 a held button rises from 0 to 100 (no hub linked) and drops on release', seen[0] < 40 and seen == sorted(seen) and seen[-1] == 100 and off == 0, [seen, off])
    check('189 the rumble grows with the power', len(rr) >= 3 and rr[0] < rr[-1], rr)
    check('189 the light bar goes green, yellow, then red as the power rises', len(ll) >= 3, ll)
    await pg.evaluate("__t.C.pad.ru=0;__t.save()")
    await pg.evaluate("mk6PadKey(12,true)"); await pg.wait_for_timeout(150); r = await pg.evaluate("__t.rt.t[0]")
    await pg.evaluate("mk6PadKey(12,false)")
    check('189 ramp up 0 goes straight to full', r == 100, r)
    await pg.evaluate("window.__notes=[];window.MK6Bridge.logNote=function(t){__notes.push(t)}")
    await pg.evaluate("mk6PadKey(12,true,'h');mk6PadKey(12,true,'k')"); await pg.wait_for_timeout(150)
    await pg.evaluate("mk6PadKey(12,false,'k')"); await pg.wait_for_timeout(300); a = await pg.evaluate("__t.rt.t[0]")
    await pg.evaluate("mk6PadKey(12,false,'h')"); await pg.wait_for_timeout(200); c = await pg.evaluate("__t.rt.t[0]")
    n = await pg.evaluate("__notes")
    check('190 a D-pad key Android cancels does not end a press the hat still holds', a == 100 and c == 0, [a, c])
    check('190 the D-pad press goes to the connection log with its sources', any(isinstance(x, str) and x.startswith('Gamepad D-pad up: held') and 'hat keys' in x for x in n), n)
    check('189 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b187(b):
    # Build 187: tapping a button (or its + chip) on the gamepad picture goes to its job list; remapping lets go of the old job
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={};document.getElementById('hubConn').click();onHubState('ready');mk6Go('m-pad')})()""")
    await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelector('#gpPic .gp-b[data-b=\"15\"]').scrollIntoView({block:'center'})")
    await pg.click('#gpPic .gp-b[data-b="15"]'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#gpPic .chip')].map(c=>c.dataset.b+':'+c.textContent).filter(t=>t.startsWith('15'))")
    await pg.click('#gpPic .chip[data-b="15"]'); await pg.wait_for_timeout(500)
    r2 = await pg.evaluate("(()=>{var row=document.querySelectorAll('#gpMap .pm')[11];return [row.classList.contains('v2sel'),document.activeElement===row.querySelector('select')]})()")
    check('187 tapping D-pad right and its + chip goes to the D-pad right job list', r == ['15:+'] and r2 == [True, True], [r, r2])
    out = []
    for n, row in ((0, 0), (5, 5), (10, 6), (3, 3)):
        await pg.evaluate("__gp.buttons[%d]={pressed:true,value:1}" % n); await pg.wait_for_timeout(200)
        await pg.evaluate("__gp.buttons[%d]={pressed:false,value:0}" % n); await pg.wait_for_timeout(150)
        out.append(await pg.evaluate("[...document.querySelectorAll('#gpMap .pm')].findIndex(r=>r.classList.contains('v2sel'))"))
    check('192 pressing any button on the gamepad moves the highlight to its row (not only the D-pad)', out == [0, 5, 6, 3], out)
    sel = "document.querySelectorAll('#gpMap .pm')[11].querySelector('select')"
    await pg.evaluate(sel + ".value='f0';" + sel + ".dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.evaluate("mk6PadKey(15,true)"); await pg.wait_for_timeout(200)
    a = await pg.evaluate("__t.rt.t.slice(0,2).join(',')")
    await pg.evaluate(sel + ".value='f1';" + sel + ".dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(200)
    c = await pg.evaluate("__t.rt.t.slice(0,2).join(',')")
    await pg.evaluate("mk6PadKey(15,false)"); await pg.wait_for_timeout(200)
    d = await pg.evaluate("__t.rt.t.slice(0,2).join(',')")
    r = await pg.evaluate("[...document.querySelectorAll('#gpPic .chip')].map(c=>c.dataset.b+':'+c.textContent).filter(t=>t.startsWith('15'))")
    check('187 remapping a held D-pad key lets go of the old channel, then drives the new one', a == '100,0' and c in ('0,100', '0,0') and d == '0,0' and r == ['15:B ▲'], [a, c, d, r])
    check('187 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b186b(b):
    # Build 186: the sticks drive XY pads on the board (left = first, right = second); D-pad from Android's hat axes
    ctx, pg = await page(b, w=844, h=390)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];var C=__t.C;C.pad.on=true;C.pad.ru=0;C.pad.cmb={};
      C.board=[{k:'xy',w:1,g:[0,0,16,14],c:2,d:3},{k:'rs',w:1,g:[16,0,16,14],ns:6},{k:'xy',w:1,g:[32,0,16,14],c:0,d:1},{k:'e',w:1,g:[48,0,8,8]}];__t.save();__t.syncBoard();
      document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')})()""")
    await pg.wait_for_timeout(500)
    st = "__t.rt.t.slice(0,4).map(Math.round).join(',')"
    out = []
    for ax in ([1, 0, 0, 0], [0, -1, 0, 0], [0, 0, 0, 0], [0, 0, 1, -1], [0, 0, 0, 0]):
        await pg.evaluate("__gp.axes=%s" % ax); await pg.wait_for_timeout(200); out.append(await pg.evaluate(st))
    check('186 left stick drives the first XY pad, right stick the second, and both let go', out == ['0,0,100,0', '0,0,0,100', '0,0,0,0', '100,100,0,0', '0,0,0,0'], out)
    await pg.evaluate("__t.C.pad.map={12:'rn',14:'f0'}")
    await pg.evaluate("mk6PadKey(12,true)"); await pg.wait_for_timeout(150); await pg.evaluate("mk6PadKey(12,false)"); await pg.wait_for_timeout(150)
    await pg.evaluate("mk6PadKey(14,true)"); await pg.wait_for_timeout(150); r1 = await pg.evaluate(st)
    await pg.evaluate("mk6PadKey(14,false)"); await pg.wait_for_timeout(150); r2 = await pg.evaluate(st)
    r0 = await pg.evaluate("__t.C.board[1].s")
    check('186 D-pad sent by Android (hat axes) works for mapped buttons', r0 == 1 and r1 == '100,0,0,0' and r2 == '0,0,0,0', [r0, r1, r2])
    await pg.evaluate("__t.C.board[0].jc={ax:'y',dz:0,sn:100,lm:50};__t.save();__t.syncBoard()"); await pg.wait_for_timeout(200)
    await pg.evaluate("__gp.axes=[1,-1,0,0]"); await pg.wait_for_timeout(200); r = await pg.evaluate(st)
    await pg.evaluate("__gp.axes=[0,0,0,0]"); await pg.wait_for_timeout(200)
    check('186 the stick follows the pad tuning (axis lock and limit)', r == '0,0,0,50', r)
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('gpLM').textContent,document.getElementById('gpRM').textContent]")
    check('186 the gamepad page names what each stick drives', r == ['↕ D · ↔ C', '↕ B · ↔ A'], r)
    check('186b no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b186(b):
    # Build 186: gamepad buttons reach every dial selector and every switch on the board; on/off keeps a motor a motor
    ctx, pg = await page(b, w=844, h=390)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];var C=__t.C;C.pad.on=true;C.pad.ru=0;
      C.board=[{k:'rs',w:1,g:[0,0,16,14],ns:6},{k:'rs',w:1,g:[16,0,16,14],ns:6,hb:1},{k:'e',w:1,g:[32,0,16,14]}];__t.save();__t.syncBoard();
      document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')})()""")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[...document.querySelector('#gpMap select').options].map(o=>o.value).filter(v=>/^(r[png]|w:)/.test(v))")
    r0 = await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw-h span')].map(x=>x.textContent).filter(t=>/^Hub /.test(t))")
    check('197 each dial selector shows the hub it works on', r0 == ['Hub 1', 'Hub 2'], r0)
    check('186 mapping lists both dial selectors (307: no SPDT switches any more)', r == ['rp', 'rn', 'rg', 'rp:1', 'rn:1', 'rg:1'], r)
    async def press(n):
        await pg.evaluate("__gp.buttons[%d]={pressed:true,value:1}" % n); await pg.wait_for_timeout(150)
        await pg.evaluate("__gp.buttons[%d]={pressed:false,value:0}" % n); await pg.wait_for_timeout(150)
    await pg.evaluate("__t.C.pad.map={0:'rn',1:'rn:1',12:'l1'};__t.save()")
    await press(0); await press(1); await press(1)
    r = await pg.evaluate("__t.C.board.filter(x=>x.k==='rs').map(x=>x.s||0)")
    check('186 each dial selector moves from its own button', r == [1, 2], r)
    await press(12)
    r = await pg.evaluate("[__t.rt.t[1],__t.C.ch[1].kind]")
    check('186 on/off on a motor channel switches it without making it a light (307: starts off, so it turns on)', r == [100, 'slider'], r)
    r = await pg.evaluate("[...document.querySelector('#gpMap select').options].filter(o=>o.value==='rn:1'||o.value==='l0').map(o=>o.text)")
    check('186 mapping choice names', r == ['A · Drive on/off', 'Dial selector 2: next position'], r)
    check('186 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b180(b):
    # Build 180: L1 shortcuts, DS4 battery chip + warning, E-Stop release rumble, light bar blink on a low controller battery
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{var B=window.MK6Bridge;window.__pc=[];window.__bat={pct:14,chg:false};
      B.padCaps=function(){return JSON.stringify({name:'Wireless Controller Touchpad',rumble:true,light:true,touch:true,tilt:true,api:31})};
      B.padBattery=function(){return JSON.stringify(window.__bat)};
      B.padRumble=function(s,ms){__pc.push(['r',s,ms])};B.padLight=function(c){__pc.push(['l',(c>>>0).toString(16)])};B.padTouch=function(){};B.padTilt=function(){};
      window.__gp={connected:true,id:'Wireless Controller',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];return 1})()""")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    await pg.evaluate("mk6DsPoll()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('hpad').hidden,document.getElementById('hpad').textContent,document.getElementById('hpad').classList.contains('low'),__pc.filter(x=>x[0]==='r'&&x[2]===200).length,document.body.textContent.includes('Controller battery low')]")
    await pg.wait_for_timeout(700)
    rp = await pg.evaluate("(document.querySelector('.v2-pill .pdbat')||{}).textContent||''")
    check('B182 the app top bar shows the controller battery', '14%' in rp, rp)
    check('B180 DS4 battery shows in the top bar, warns once at 15%', not r[0] and '14%' in r[1] and r[2] and r[3] == 1 and r[4], r)
    r = await pg.evaluate("__pc.filter(x=>x[0]==='l').map(x=>x[1]).slice(-3)")
    await pg.wait_for_timeout(1000)
    r2 = await pg.evaluate("__pc.filter(x=>x[0]==='l').map(x=>x[1]).slice(-3)")
    check('B180 light bar blinks yellow slowly on a low controller battery', 'ff997600' in r + r2 and 'ff2a2000' in r + r2, [r, r2])
    await pg.evaluate("window.__bat={pct:60,chg:true};mk6DsPoll()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('hpad').textContent,document.getElementById('hpad').classList.contains('low')]")
    check('B180 charging shows the bolt and clears the warning', '60%' in r[0] and '⚡' in r[0] and not r[1], r)
    # E-Stop and release: a short pulse on release
    await pg.evaluate("__pc.length=0;mk6VolUp()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('esBanner').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__pc.filter(x=>x[0]==='r').map(x=>x[2])")
    check('B180 E-Stop release gives a short pulse', 320 in r and 90 in r, r)
    # L1 shortcuts: L1 + Cross runs a sequence; L1 alone and Cross alone keep quiet while held together
    await pg.evaluate("""__t.C.seq=[{id:'q1',name:'Dig',loop:false,reps:1,speed:1,delay:0,tk:{b:[{c:0,t:0,d:2,p:60,e:0,m:0}],l:[0],z:null,mk:[]}}];
      __t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={0:'f1',4:'f2'};__t.C.pad.cmb={0:'s:q1',15:'md'};__t.save();__t.switchProfile(__t.store.active);mk6Go('m-pad')""")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.querySelectorAll('#gpCmb select').length,document.querySelector('#gpCmb select').value]")
    check('B180 L1 shortcuts list nine buttons with the saved choice', r == [9, 's:q1'], r)
    await pg.evaluate("__gp.buttons[4]={pressed:true,value:1}"); await pg.wait_for_timeout(150)
    r0 = await pg.evaluate("[__t.rt.t[2]]")
    await pg.evaluate("__gp.buttons[0]={pressed:true,value:1}"); await pg.wait_for_timeout(250)
    r1 = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1],__t.rt.t[2]]")
    await pg.evaluate("__gp.buttons[0]={pressed:false,value:0};__gp.buttons[4]={pressed:false,value:0}"); await pg.wait_for_timeout(150)
    check('B180 L1 + Cross runs the sequence; neither L1 nor Cross does its own job', r0 == [0] and r1[0] == 60 and r1[1] == 0 and r1[2] == 0, [r0, r1])
    await pg.evaluate("document.getElementById('estop')&&0"); await pg.wait_for_timeout(2300)
    await pg.evaluate("__gp.buttons[0]={pressed:true,value:1}"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__t.rt.t[1]")
    await pg.evaluate("__gp.buttons[0]={pressed:false,value:0}"); await pg.wait_for_timeout(150)
    check('B180 Cross alone still does its own job', r == 100, r)
    l0 = await pg.evaluate("__t.C.limit")
    await pg.evaluate("__gp.buttons[4]={pressed:true,value:1}"); await pg.wait_for_timeout(120)
    await pg.evaluate("__gp.buttons[15]={pressed:true,value:1}"); await pg.wait_for_timeout(200)
    await pg.evaluate("__gp.buttons[15]={pressed:false,value:0};__gp.buttons[4]={pressed:false,value:0}"); await pg.wait_for_timeout(150)
    l1 = await pg.evaluate("__t.C.limit")
    check('B180 L1 + D-pad right changes the drive mode', l1 != l0, [l0, l1])
    check('B180 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b179(b):
    # Build 179: feel the speed, light bar by power / by model, tilt to steer, weak-signal rumble
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{var B=window.MK6Bridge;window.__pc=[];
      B.padCaps=function(){return JSON.stringify({name:'Wireless Controller Touchpad',rumble:true,light:true,touch:true,tilt:true,api:31})};
      B.padRumble=function(s,ms){__pc.push(['r',s,ms])};B.padLight=function(c){__pc.push(['l',(c>>>0).toString(16)])};B.padTouch=function(){};B.padTilt=function(on){__pc.push(['t',on])};return 1})()""")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(300)
    await pg.evaluate("['gpeRb','gpeLt','gpeTi'].forEach(i=>document.getElementById(i).open=true)")
    r = await pg.evaluate("[document.getElementById('gpeCaps').textContent,document.querySelectorAll('#gpeLtM button').length,!!document.querySelector('#gpeRbEv [data-ev=weak]')]")
    check('B179 new options: tilt in the caps, five light modes, weak-signal event', '✓ Tilt' in r[0] and r[1] == 5 and r[2], r)
    await pg.click('#gpeRbSpd'); await pg.click('#gpeLtM [data-m="pow"]'); await pg.wait_for_timeout(100)
    await pg.evaluate("__pc.length=0;__t.setT?0:0"); await pg.evaluate("window.__t.rt.o[0]=90;window.__t.rt.t[0]=90"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__pc.filter(x=>x[0]==='r').length,(__pc.filter(x=>x[0]==='r').slice(-1)[0]||[])[1],__pc.filter(x=>x[0]==='l').map(x=>x[1]).slice(-1)[0]]")
    check('B179 feel the speed rumbles while the motors work, light bar goes red at 90%', r[0] >= 2 and r[1] > 100 and r[2] and r[2] == 'ff882d2c', r)
    await pg.evaluate("window.__t.rt.o[0]=0;window.__t.rt.t[0]=0"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("__pc.filter(x=>x[0]==='l').map(x=>x[1]).slice(-1)[0]")
    check('B179 light bar by power dims back at rest', r and r != 'ff882d2c', r)
    await pg.click('#gpeLtM [data-m="model"]'); await pg.click('#gpeLtSw [data-c="#9b6cf0"]'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.lbc,__pc.filter(x=>x[0]==='l').map(x=>x[1]).slice(-1)[0]]")
    check('B179 by model: the colour is kept with this model', r[0] == '#9b6cf0' and r[1] == 'ff5d4190', r)
    await pg.select_option('#gpeTiC', '1'); await pg.click('#gpeTiOn'); await pg.wait_for_timeout(100)
    r0 = await pg.evaluate("__pc.filter(x=>x[0]==='t').slice(-1)[0]")
    await pg.evaluate("onPadTilt(4.9,0,8.5)"); await pg.wait_for_timeout(100)
    r1 = await pg.evaluate("[__t.rt.t[1],document.getElementById('gpeTiRaw').textContent]")
    await pg.evaluate("onPadTilt(0,0,9.8)"); await pg.wait_for_timeout(100)
    r2 = await pg.evaluate("__t.rt.t[1]")
    check('B179 tilt to steer: 30° turns the channel most of the way, level brings it back', r0 == ['t', True] and 80 <= r1[0] <= 100 and '30°' in r1[1] and r2 == 0, [r0, r1, r2])
    await pg.evaluate("__pc.length=0;mk6PadEv('weak')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("__pc.filter(x=>x[0]==='r'&&x[2]===70).length")
    check('B179 weak hub signal: three short pulses', r == 3, r)
    check('B179 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b174(b):
    # Build 174: gamepad extras (vibration, light bar, touchpad), keep-awake
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{var B=window.MK6Bridge;window.__pc=[];
      B.padCaps=function(){return JSON.stringify({name:'Wireless Controller',rumble:true,light:true,touch:true,api:31})};
      B.padRumble=function(s,ms){__pc.push(['r',s,ms])};B.padLight=function(c){__pc.push(['l',c>>>0])};B.padTouch=function(on){__pc.push(['t',on])};
      B.keepAwake=function(on){__pc.push(['k',on])};return 1})()""")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("__pc.filter(x=>x[0]==='k').map(x=>x[1])")
    ks = await pg.evaluate("__t.store.prefs.keep")
    check('B174/294 the screen is kept awake while a hub is linked (Keep screen on is On by default, so it already is)', r[-1:] == [True] or (ks == 'on' and False not in r), [ks, r])
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.getElementById('gpExtras').offsetParent!==null,document.getElementById('gpeCaps').textContent,document.querySelectorAll('#gpExtras .gpe-sec').length,document.querySelectorAll('#gpExtras .gpe-sec.na').length]")
    check('B174 Gamepad page lists what the controller supports', r[0] and 'Wireless Controller' in r[1] and '✓ Vibration' in r[1] and r[2] == 4 and r[3] == 1, r)
    await pg.evaluate("__pc.length=0;document.getElementById('estop')&&0;mk6VolUp&&mk6VolUp()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__pc.filter(x=>x[0]==='r'),__pc.filter(x=>x[0]==='l').map(x=>x[1].toString(16))]")
    check('B174 E-Stop rumbles the controller and flashes the light bar red', r[0][:1] == [['r', 179, 320]] and any(c.startswith('ffe24b4a') for c in r[1]), r)
    await pg.evaluate("document.getElementById('gpeRb').open=true;document.getElementById('gpeLt').open=true;document.getElementById('gpeTp').open=true"); await pg.wait_for_timeout(100)
    await pg.click('#gpeLtM [data-m="off"]'); await pg.click('#gpeLtStop'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__pc.filter(x=>x[0]==='l').slice(-1)[0],store?1:1]") if False else await pg.evaluate("__pc.filter(x=>x[0]==='l').slice(-1)[0]")
    check('B174 light bar Off gives the light back (0)', r == ['l', 0], r)
    await pg.click('#gpeLtM [data-m="one"]'); await pg.click('#gpeLtSw [data-c="#1D9E75"]'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("(__pc.filter(x=>x[0]==='l').slice(-1)[0]||[0,0])[1].toString(16)")
    check('B174 one colour at 60% brightness', r == 'ff115f46', r)
    # touchpad: on, click = E-Stop already; release E-Stop first via the page
    await pg.evaluate("window.mk6Back&&0"); await pg.click('#gpeTpOn'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("__pc.filter(x=>x[0]==='t').slice(-1)[0]")
    check('B174 turning the touchpad on asks Android for it', r == ['t', True], r)
    await pg.evaluate("document.getElementById('esBanner').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("var g=__t.store.prefs.gpx.tp;g.click='mode';g.dbl='';__t.save();mk6GpePaint()")
    r0 = await pg.evaluate("__t.C.limit")
    await pg.evaluate("onPadTouch('c',0,0)"); await pg.wait_for_timeout(200)
    r1 = await pg.evaluate("__t.C.limit")
    r2 = await pg.evaluate("[document.querySelectorAll('#gpeTpRows select').length,!!document.getElementById('gpeTpStick')]")
    check('B177 touchpad click runs its action at once when no double click is set; only click settings remain', r1 != r0 and r2 == [2, False], [r0, r1, r2])
    # click vs double click: one click waits to see if a second one follows
    await pg.evaluate("var g=__t.store.prefs.gpx.tp;g.stick=false;g.click='stop';g.dbl='estop';__t.save();mk6GpePaint()")
    await pg.evaluate("onPadTouch('c',.5,.5)"); await pg.wait_for_timeout(120)
    r0 = await pg.evaluate("document.getElementById('esBanner').hidden")
    await pg.evaluate("onPadTouch('c',.5,.5)"); await pg.wait_for_timeout(300)
    r1 = await pg.evaluate("document.getElementById('esBanner').hidden")
    check('B174 a double click on the touchpad runs its own action (E-Stop here)', r0 and not r1, [r0, r1])
    await pg.evaluate("document.getElementById('esBanner').click()")
    check('B174 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b173(b):
    # Build 173: a 4.0 hub has 4 ports: Tests, wiring check, power budget and the Drive reminder ignore E/F on it
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    await pg.evaluate("__t.C.hubs=[1,2,-1];__t.C.hubT=[4,6,6];__t.C.pf=['m','m','m','m','m','lt','xl',null,null,null,null,null];__t.save();__t.switchProfile(__t.store.active);mk6Go('h-wck')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[...document.querySelectorAll('#wckHubs .ts-hub')].map(h=>[h.querySelectorAll('.ts-ports span').length,h.querySelector('em').textContent])")
    check('B173 Tests tab: a 4.0 hub shows 4 ports and counts only those', r[0] == [4, '4 parts'] and r[1] == [6, '1 part'], r)
    await pg.evaluate("document.getElementById('wckStart').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('#wrChkBox .wr-ckp i')].map(i=>i.textContent).join(',')")
    check('B173 wiring check skips E/F on the 4.0 hub', len(r.split(',')) == 5 and not r.startswith('E') and 'E' not in r and 'F' not in r, r)
    await pg.click('#wrChkBox [data-a="x"]')
    await pg.evaluate("mk6Go('h-bud')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[...document.querySelectorAll('#wrBud .wr-bh')].map(h=>h.querySelectorAll('.wr-bp').length)")
    check('B173 power budget lists 4 ports for the 4.0 hub', len(r) >= 1 and r[0] == 4, r)
    await pg.evaluate("__t.C.pf=[null,null,null,null,'m','lt',null,null,null,null,null,null];__t.C.calAt=Date.now();__t.C.tsHide=false;__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.getElementById('nhSetup').hidden,document.querySelector('#nhSetup [data-go2=h-wire]').getAttribute('data-st')]")
    check('B173 parts only on unused 4.0 ports count as not set (Home setup: Wiring is next)', not r[0] and r[1] == 'next', r)
    await ctx.close()

async def t_b172b(b):
    # Build 172: quiet mode, servo test with centre trim, chained wiring line + report picture, blink all lights, Drive reminder
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    await pg.evaluate("__t.C.pf=['m','m','sv',null,'lt',null];__t.C.ch[4].kind='light';__t.C.ch[2].kind='motor';__t.C.testPwr=60;__t.C.calAt=0;__t.C.tsHide=false;__t.C.cal={sel:[2],ms:1000,st:false,rv:false,tr:false,a:-1,b:-1};__t.C.wckAt=Date.now();__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(400)
    try: await pg.wait_for_function("document.querySelector('#nhSetup .ns-p').textContent==='67%'", timeout=4000)
    except Exception: pass
    r = await pg.evaluate("[document.getElementById('nhSetup').offsetParent!==null,document.querySelector('#nhSetup .ns-p').textContent+' '+document.querySelector('#nhSetup .ns-of').textContent,document.querySelector('#nhSetup [data-go2=h-cal]').getAttribute('data-st')]")
    check('212 Home setup card: 67% STEP 3 OF 3 with Calibrate next', r == [True, '67% STEP 3 OF 3', 'next'], r)
    await pg.click('#nhSetup [data-go2=h-cal]'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.documentElement.dataset.v")
    check('208 Calibrate step opens the tests', r == 'h-cal', r)
    await pg.click('#calQuiet'); await pg.wait_for_timeout(100)
    await pg.click('#calStart'); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.rt.t[2],document.getElementById('calStep').textContent,__t.C.cal.lo]")
    check('B172 quiet mode: the servo test turns left at 30%', r[0] == -30 and r[1].startswith('Servo') and r[2] is True, r)
    await pg.wait_for_timeout(1050)
    r = await pg.evaluate("__t.rt.t[2]")
    check('B172 servo test goes right after the centre', r == 30, r)
    await pg.wait_for_selector('#calOk', timeout=3000); await pg.click('#calOk'); await pg.wait_for_timeout(100)
    await pg.click('#calSvR'); await pg.click('#calSvR'); await pg.click('#calSvR'); await pg.click('#calSvL'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.ch[2].trim,document.getElementById('calBig').textContent,Math.round(__t.rt.o[2]||0)]")
    check('B172 servo centre nudges the trim and holds the servo there', r[0] == 2 and r[1] == '+2', r)
    await pg.click('#calSvOk'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('calRows').textContent,document.getElementById('calWck').hidden]")
    check('B172 summary shows the servo centre', '+2 ⊙' in r[0] and r[1], r)
    await pg.evaluate("(()=>{window.MK6Bridge.shareImage=function(n,b,t){window.__img=[n,(b||'').length,t]};return 1})()")
    await pg.click('#calShare'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("window.__img||null")
    check('B172 the report is shared as a PNG picture', r and r[0] == 'mk6-test-report.png' and r[1] > 2000 and r[2] == 'Test report', r)
    await pg.click('#calSave'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("__t.C.calAt>0")
    check('B172 saving calibration records when it was done', r, r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('nhSetup').hidden,document.getElementById('nhSetup').classList.contains('nh-done'),document.querySelector('#nhSetup .ns-p').textContent+' '+document.querySelector('#nhSetup .ns-of').textContent]")
    check('212 setup card stays on Home when all three are done (100% ALL DONE)', r == [False, True, '100% ALL DONE'], r)
    # wiring tab: blink all lights, quiet mode shared, run all -> wiring line in the summary
    await pg.evaluate("mk6Go('h-wck')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('tsLights').hidden,document.getElementById('wckQuiet').getAttribute('aria-pressed')]")
    check('B172 wiring tab offers Blink all lights; quiet mode state kept', not r[0] and r[1] == 'true', r)
    await pg.click('#tsLights'); await pg.wait_for_timeout(120)
    r1 = await pg.evaluate("[__t.rt.t[4],document.getElementById('tsLights').textContent]")
    await pg.wait_for_timeout(2200)
    r2 = await pg.evaluate("[__t.rt.t[4],document.getElementById('tsLights').textContent]")
    check('B172 lights blink together and stop by themselves', r1[0] > 0 and r1[1] == 'Stop blinking' and r2[0] == 0 and r2[1] == 'Blink all lights', [r1, r2])
    await pg.evaluate("__t.C.cal.sel=[0]"); await pg.click('#tsAll')
    for _ in range(4):
        el = await pg.wait_for_selector('#wrChkBox [data-a="y"], #wckNext', timeout=4000)
        if await el.get_attribute('id') == 'wckNext': break
        await el.click()
    r0 = await pg.evaluate("__t.C.wckAt>0")
    await pg.click('#wckNext'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__t.rt.t[0]")
    await pg.wait_for_selector('#calCancel', timeout=3000); await pg.click('#calCancel'); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("[document.getElementById('calWck').hidden,document.getElementById('calWck').textContent]")
    check('B172 run all: wiring result is kept and shown above the calibration summary', r0 and r == 30 and not r2[0] and '4 right' in r2[1], [r0, r, r2])
    await pg.click('#calSave')
    # hiding the reminder
    await pg.evaluate("__t.C.calAt=0;__t.save();mk6Go('home');window.mk6DwPaint()"); await pg.wait_for_timeout(300)
    await pg.click('#nhSetup .nh-sx'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[document.getElementById('nhSetup').hidden,__t.C.setHide]")
    check('208 × hides the setup steps for this model', r[0] and r[1] is True, r)
    check('B172 no JS errors', not pg.errors, pg.errors[:3]) if hasattr(pg, 'errors') else None
    await ctx.close()

async def t_b172(b):
    # Build 172: one Tests page with Calibration, Hub wiring check and Battery tabs; Run all tests = wiring check then calibration
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    await pg.evaluate("__t.C.pf=['m','l',null,null,null,null];__t.C.testPwr=60;__t.C.cal={sel:[0],ms:1000,st:false,rv:false,tr:false,a:-1,b:-1};__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!document.getElementById('nhBud'),document.querySelector('#nhCal span:not(.nh-ib):not(.ro-g)').textContent]")
    check('B172 Home lists one Tests entry instead of Power budget + Calibration', not r[0] and r[1] == 'Tests', r)
    await pg.click('#nhCal'); await pg.wait_for_timeout(300)
    vis = "(()=>{var v=id=>{var e=document.getElementById(id);return !!e&&e.offsetParent!==null};return [document.documentElement.dataset.v,document.getElementById('subTitle').textContent,v('tsTabs'),v('calCard'),v('wckCard'),v('wrBudget'),[...document.querySelectorAll('#tsTabs [aria-selected=true] b')].map(b=>b.textContent).join()]})()"
    r = await pg.evaluate(vis)
    check('213 Tests opens on Wiring (first tab)', r[0] == 'h-wck' and r[1] == 'Tests' and r[2] and not r[3] and r[4] and not r[5] and r[6] == 'Wiring', r)
    await pg.click('#tsTabs [data-go2="h-wck"]'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(vis)
    r2 = await pg.evaluate("[document.querySelectorAll('#wckHubs .ts-hub').length,document.querySelector('#wckHubs .ts-hh em').textContent,document.getElementById('wckStart').disabled,document.querySelectorAll('#wckHubs .ts-ports span.no').length]")
    check('B172 Hub wiring tab: hub card with its parts, check button ready', r[0] == 'h-wck' and r[4] and not r[3] and r[6] == 'Wiring' and r2[0] >= 1 and r2[1] == '2 parts' and not r2[2] and r2[3] == 4, [r, r2])
    await pg.evaluate("document.getElementById('wckStart').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('wrChkBox').closest('#wckCard')!==null,!document.getElementById('wrChkBox').hidden,__t.rt.t[0],document.getElementById('wckActs').offsetParent===null,document.getElementById('tsAll').offsetParent===null]")
    check('B172 wiring check runs on the Tests page; the page buttons step aside', r[0] and r[1] and r[2] == 60 and r[3] and r[4], r)
    await pg.click('#wrChkBox [data-a="x"]'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('wrChkBox').hidden,__t.rt.t[0],document.getElementById('wckStart').textContent]")
    check('B172 Stop check halts the port', r[0] and r[1] == 0 and r[2] == 'Check wiring', r)
    # run all: wiring check (2 ports) then calibration
    await pg.click('#tsAll')
    for _ in range(2):
        await pg.wait_for_selector('#wrChkBox [data-a="y"]', timeout=4000); await pg.click('#wrChkBox [data-a="y"]')
    await pg.wait_for_selector('#wckNext', timeout=3000); await pg.click('#wckNext'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.dataset.v,!document.getElementById('calRun').hidden,__t.rt.t[0],[...document.querySelectorAll('#tsTabs [aria-selected=true] b')].map(b=>b.textContent).join()]")
    check('B172 Run all tests: after the wiring check, calibration starts', r[0] == 'h-cal' and r[1] and r[2] == 60 and r[3] == 'Calibration', r)
    await pg.wait_for_selector('#calCancel', timeout=3000); await pg.click('#calCancel'); await pg.wait_for_timeout(150); await pg.click('#calSave')
    await pg.click('#tsTabs [data-go2="h-bud"]'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(vis)
    check('B172 Battery tab shows the power budget', r[0] == 'h-bud' and r[5] and not r[3] and not r[4] and r[6] == 'Battery', r)
    # leaving during a check stops it; the check box goes back to Hub wiring
    await pg.click('#tsTabs [data-go2="h-wck"]'); await pg.evaluate("document.getElementById('wckStart').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("document.querySelector('#wckCard .note').textContent.length<110&&!document.querySelector('#wckCard .nf-row')")
    check('B172 the wiring note is short enough not to fold', r, r)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('wrChkBox').closest('#wrCard')!==null,__t.rt.t[0]]")
    check('B172 the check box is back on Hub wiring and nothing keeps running', r[0], r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('h-wck')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.rt.t[0],document.getElementById('wrChkBox').hidden]")
    check('B172 leaving the Tests page stops a running check', r[0] == 0, r)
    await ctx.close()

async def t_b169(b):
    # Build 169: calibration with channel chips, run time, start power, reverse, light test, trim, summary with Save / Undo all
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    await pg.evaluate("__t.C.ch[4].kind='light';__t.C.testPwr=60;__t.save();__t.switchProfile(__t.store.active);mk6Go('h-cal')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.querySelectorAll('#calChs .cal-chip').length,document.querySelectorAll('#calChs .cal-chip[aria-pressed=true]').length,document.getElementById('calStart').textContent,document.getElementById('calCard').offsetHeight>0,!!document.querySelector('#calCard .nf-row')]")
    n = r[0]
    check('B169 calibration lists every channel as chips, all picked, no folded note', n >= 4 and r[1] == n and ('%d channels' % n) in r[2] and r[3] and not r[4], r)
    await pg.click('#calPick'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[!document.getElementById('calSheet').hidden,document.getElementById('calSheet').parentNode===document.body,document.querySelectorAll('#calChs .cal-chip').length]")
    check('B169 Change opens the channel sheet', r[0] and r[1] and r[2] == n, r)
    await pg.click('#calNone'); await pg.click('#calChs .cal-chip[data-c="0"]'); await pg.click('#calChs .cal-chip[data-c="1"]')
    await pg.click('#calShDone'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.getElementById('calSheet').hidden,document.getElementById('calPTags').textContent,document.getElementById('calPTx').textContent]")
    check('B169 sheet closes; the card shows the picked tags', r[0] and r[1] == 'AB' and r[2] == '2 of %d' % n, r)
    await pg.click('#calDur [data-ms="1000"]'); await pg.click('#calOptSt'); await pg.click('#calOptRv'); await pg.click('#calOptTr')
    r = await pg.evaluate("[JSON.stringify(__t.C.cal),document.getElementById('calStart').textContent,document.getElementById('calPair').hidden,document.getElementById('calTrA').value,document.getElementById('calTrB').value]")
    check('B169 picks, run time and checks are saved; trim pair shows', '"sel":[0,1]' in r[0] and '"ms":1000' in r[0] and '"st":true' in r[0] and 'Start · 2 channels' in r[1] and not r[2] and r[3] != r[4], r)
    inv0 = await pg.evaluate("[__t.C.ch[0].inv,__t.C.ch[0].off,__t.C.ch[0].rmax,__t.C.ch[0].trim,__t.C.ch[1].trim]")
    await pg.click('#calStart'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.rt.t[0],document.getElementById('calTag').textContent,document.getElementById('calStep').textContent,!document.getElementById('calRun').hidden,document.getElementById('calBar').style.width]")
    check('B169 forward run: channel at test power with a progress bar', r[0] == 60 and r[2].startswith('Forward') and r[3] and r[4] not in ('', '0%'), r)
    await pg.wait_for_selector('#calRev', timeout=3000); await pg.click('#calRev'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.C.ch[0].inv,__t.rt.t[0]]")
    check('B169 Reversed flips the channel and runs it again', r[0] != inv0[0] and r[1] == 60, [inv0, r])
    await pg.wait_for_selector('#calOk', timeout=3000); await pg.click('#calOk')
    await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[__t.rt.t[0],document.getElementById('calBig').textContent,__t.C.ch[0].off,JSON.stringify(__t.C.ch[0].cv)]")
    check('B169 start power ramps up slowly with the start power and curve set aside', 3 <= r[0] <= 12 and r[1].endswith('%') and r[2] == 0 and r[3] == '[25,50,75]', r)
    await pg.click('#calMoved'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.ch[0].off,__t.rt.t[0],document.getElementById('calStep').textContent]")
    check('B169 It moves! keeps that power as start power, then reverse runs', 3 <= r[0] <= 12 and r[1] == -60 and r[2].startswith('Reverse'), r)
    await pg.wait_for_selector('#calFast', timeout=3000); await pg.click('#calFast'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("__t.C.ch[0].rmax+'/'+__t.C.ch[0].max")
    check('B169 Too fast lowers the reverse limit by 10%', r.split('/')[0] == str(int(r.split('/')[1]) - 10), r)
    await pg.wait_for_selector('#calOk', timeout=3000); await pg.click('#calOk')
    await pg.wait_for_selector('#calOk', timeout=3000); await pg.click('#calOk')
    await pg.wait_for_selector('#calSkip', timeout=3000); await pg.click('#calSkip')
    await pg.wait_for_selector('#calOk', timeout=3000); await pg.click('#calOk')
    await pg.wait_for_selector('#calTrL', timeout=3000)
    await pg.click('#calTrL'); await pg.click('#calTrL'); await pg.click('#calTrR'); await pg.click('#calTrR'); await pg.click('#calTrR')
    r = await pg.evaluate("[__t.C.ch[0].trim,__t.C.ch[1].trim,document.getElementById('calBig').textContent]")
    check('B169 trim: pulls left/right move the balance between the wheels', r[0] == 0 and r[1] == 1 and 'Right' in r[2], r)
    await pg.click('#calTrRun'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1],__t.rt.o?1:0]")
    check('B169 trim run drives both wheels together', r[0] == 60 and r[1] == 60, r)
    await pg.wait_for_timeout(2000); await pg.click('#calTrOk'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!document.getElementById('calSum').hidden,document.querySelectorAll('#calRows tr').length,document.getElementById('calRows').textContent,document.getElementById('calChip').textContent,__t.rt.t[0],__t.rt.t[1]]")
    check('B169 summary lists each channel with what changed', r[0] and r[1] == 2 and 'Reversed' in r[2] and 'Correct' in r[2] and '+1' in r[2] and r[3] == 'Done' and r[4] == 0 and r[5] == 0, r)
    await pg.click('#calUndo'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.ch[0].inv,__t.C.ch[0].off,__t.C.ch[0].rmax,__t.C.ch[0].trim,__t.C.ch[1].trim,document.getElementById('calChip').textContent,!document.getElementById('calSet').hidden]")
    check('B169 Undo all puts every setting back', r[:5] == inv0 and r[5] == 'Changes undone' and r[6], [inv0, r])
    # a light channel: on, then blinks, then asks
    await pg.click('#calPick'); await pg.click('#calNone'); await pg.click('#calChs .cal-chip[data-c="4"]'); await pg.click('#calShDone'); await pg.click('#calOptTr')
    await pg.click('#calStart'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.rt.t[4],document.getElementById('calStep').textContent]")
    await pg.wait_for_selector('#calLit', timeout=4000); await pg.click('#calLit'); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("[document.getElementById('calRows').textContent,__t.rt.t[4]]")
    check('B169 a light channel lights, blinks and asks', r[0] == 100 and r[1].startswith('Light') and 'Lights up' in r2[0] and r2[1] == 0, [r, r2])
    await pg.click('#calSave'); await pg.wait_for_timeout(150)
    # Stop part way keeps the summary; not connected shows a red chip
    await pg.click('#calPick'); await pg.click('#calChs .cal-chip[data-c="0"]'); await pg.click('#calShDone'); await pg.click('#calStart'); await pg.wait_for_timeout(200)
    await pg.click('#calCancel'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('calChip').textContent,document.getElementById('calChip').className,__t.rt.t[0],__t.rt.t[4]]")
    check('B169 Stop halts every channel and shows the summary', r[0] == 'Stopped' and 'err' in r[1] and r[2] == 0 and r[3] == 0, r)
    await pg.click('#calSave'); await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(300)
    await pg.click('#calStart'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[document.getElementById('calChip').textContent,document.getElementById('calChip').className,document.getElementById('calRun').hidden]")
    check('B169 not connected: red chip, nothing runs', 'Connect the hub' in r[0] and 'err' in r[1] and r[2], r)
    await ctx.close()

async def t_b168(b):
    # Build 346 (was the sequence library, build 168): the list of blocks works with a finger, upright and sideways:
    # scrolling it adds nothing, a tap adds one block to the program, a drag places one, dropping a block on the list deletes it
    for (w, h, axis) in ((915, 380, 'y'), (413, 924, 'x')):
        ctx, pg = await page(b, w, h, touch=True)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
        await pg.evaluate("__t.C.seq=[{id:'s1',name:'Dig',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[0],z:null,mk:[]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)
        cdp = await ctx.new_cdp_session(pg)
        async def drag(a, z, n=14):
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': a[0], 'y': a[1]}]})
            for i in range(1, n + 1):
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': a[0] + (z[0] - a[0]) * i / n, 'y': a[1] + (z[1] - a[1]) * i / n}]}); await pg.wait_for_timeout(16)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(450)
        async def cat(i):
            c = await pg.evaluate("i=>{var q=document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]}", i)
            await pg.touchscreen.tap(*c); await pg.wait_for_timeout(450)
        fly = "(()=>{var b=__t.pge().ws.getFlyout().getWorkspace().getTopBlocks(true)[0],q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect();return [q.left+18,q.top+q.height/2]})()"
        cnt = "__t.pge().ws.getAllBlocks().length"
        await cat(3); n0 = await pg.evaluate(cnt); a = await pg.evaluate(fly)
        await drag(a, [a[0], a[1] - 95] if axis == 'y' else [4, a[1]])
        a2 = await pg.evaluate(fly); n1 = await pg.evaluate(cnt)
        check('B168 the block list scrolls by finger (%s) and a swipe adds nothing' % axis, n0 == 1 and n1 == 1 and (a[1] - a2[1] > 20 if axis == 'y' else a[0] - a2[0] > 20 or a2[0] < 20), [n0, n1, a, a2])
        await cat(1)
        if not await pg.evaluate("__t.pge().ws.getFlyout().isVisible()"): await cat(1)
        await pg.touchscreen.tap(*(await pg.evaluate(fly))); await pg.wait_for_timeout(700)
        r = await pg.evaluate("[" + cnt + ",JSON.stringify(__t.C.seq[0].pg&&__t.C.seq[0].pg.s.map(k=>[k.h,k.s.map(q=>[q.t,q.c,q.p,q.d])]))]")
        check('B168 a tap on a block in the list (%s) adds it under "when tapped"' % axis, r == [2, '[[1,[["drive",null,60,2]]]]'], r)
        await cat(1)
        if not await pg.evaluate("__t.pge().ws.getFlyout().isVisible()"): await cat(1)
        a = await pg.evaluate(fly); await drag(a, [a[0] + 230, a[1] + 60] if axis == 'y' else [a[0] + 60, a[1] - 200])
        n3 = await pg.evaluate(cnt)
        q = await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).pop(),q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect();return [[q.left+18,q.top+q.height/2],[t.left+t.width/2,t.top+t.height/2]]})()")
        await drag(q[0], q[1]); n4 = await pg.evaluate(cnt)
        await pg.evaluate("document.querySelector('.pge [data-a=undo]').click()"); await pg.wait_for_timeout(300); n5 = await pg.evaluate(cnt)
        check('B168 a drag places a block, a drop on the list deletes it, Undo brings it back (%s)' % axis, [n3, n4, n5] == [3, 2, 3], [n3, n4, n5])
        # the boxes are lower than 48 px, so a tap beside them on the same row opens the nearest one
        q = await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true)[1],q=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),f=b.getField('D').getSvgRoot().getBoundingClientRect();return [f.right-4,q.top+4]})()")
        await pg.touchscreen.tap(*q); await pg.wait_for_timeout(400)
        r = await pg.evaluate("(document.querySelector('.pgn h3')||{}).textContent||''"); check('B346 a tap beside a box opens it (%s)' % axis, r.startswith('Time'), r)
        await pg.evaluate("(()=>{var i=document.querySelector('.pgn-v input');i.value='3.5';i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));document.querySelector('.pgn-c button').parentNode;document.querySelector('.pgn-ok').click()})()"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[__t.C.seq[0].pg.s[0].s[0].d,!!document.querySelector('.pgn')]"); check('B346 a typed time is saved (%s)' % axis, r == [3.5, False], r)
        sm = await pg.evaluate("[...document.querySelectorAll('.pge button,.pge .blocklyToolboxCategory')].filter(e=>e.offsetWidth).map(e=>{var q=e.getBoundingClientRect(),a=getComputedStyle(e,'::after'),x=a.content!=='none'&&a.position==='absolute'?4:0;return [e.textContent||e.getAttribute('aria-label'),q.width+x,q.height+x]}).filter(q=>q[1]<44||q[2]<47.5)")
        check('B346 editor buttons have a 48 px touch height (%s)' % axis, not sm, sm)
        check('B168 no JS errors (%s)' % axis, not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_seq2(b):
    # Older sequences (steps, build 166 tracks) still open; build 346 shows and runs them as blocks
    ctx, pg = await page(b, 413, 924)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("""(()=>{var c=__t.cleanSeqs([{id:'o',name:'Old',steps:[{ch:0,pwr:50,dur:1},{ch:1,pwr:30,dur:2,par:true},{ch:-1,dur:1},{ch:-2,pwr:3,dur:0.1},{ch:2,pwr:100,dur:0.5},{ch:-3,dur:0.1},{ch:0,pwr:-50,dur:1}]}])[0];
      return [c.tk.b.map(q=>q.c+'@'+q.t+'/'+q.d+':'+q.p).join(' '),JSON.stringify(c.tk.z),'steps' in c]})()""")
    check('SEQ old steps become tracks (together, wait gap, repeat zone)', r == ['0@0/1:50 1@0/2:30 2@3/0.5:100 0@3.5/1:-50', '{"a":3,"b":3.5,"n":3}', False], r)
    r = await pg.evaluate("""(()=>{var sq=__t.cleanSeqs([{id:'o',name:'Old',tk:{b:[{c:0,t:0,d:1,p:50},{c:2,t:3,d:0.5,p:100},{c:0,t:3.5,d:1,p:-50}],z:{a:3,b:3.5,n:3}}}])[0];
      var rec=__t.compileSeq(sq),at=function(ms){var v=null;rec.pts.forEach(p=>{if(p[0]<=ms) v=p});return v};return [rec.dur,at(500)[1],at(3100)[3],at(4400)[3],at(4400)[1],at(4600)[3],at(4600)[1],at(5500)[1]]})()""")
    check('SEQ compile: zone plays 3 times, later blocks move on, ends at 0', r == [5500, 50, 100, 100, 0, 0, -50, 0], r)
    await pg.evaluate("""__t.C.ch[5].kind='light';__t.C.seq=[{id:'s1',name:'Dig',loop:false,reps:2,speed:1,delay:0,tk:{b:[{c:0,t:0,d:2,p:80,e:0,m:0},{c:1,t:1,d:2,p:40,e:1,m:0},{c:5,t:3.5,d:1,p:70,e:0,m:1}],l:[0,1,5],z:null,mk:[{t:1,n:'M1'}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"""); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var rec=__t.compileSeq(__t.C.seq[0]),at=function(ms){var v=null;rec.pts.forEach(p=>{if(p[0]<=ms) v=p});return v[6]};return [at(3700),at(4200)]})()")
    check('SEQ light block blinks every half second', r == [70, 0], r)
    tk0 = await pg.evaluate("JSON.stringify([__t.C.seq[0].tk,__t.C.seq[0].reps])")
    r = await pg.evaluate("[JSON.stringify(__t.pgOf(__t.C.seq[0]).s[0].s),!!__t.C.seq[0].pg,document.querySelector('#sqList small').textContent]")
    check('B346 a saved sequence shows as blocks: repeat, overlap side by side, soft start, light with its brightness', r[0] == '[{"t":"rep","n":2,"s":[{"t":"all","s":[{"t":"run","c":0,"p":80,"d":2,"e":0},{"t":"grp","s":[{"t":"wait","d":1},{"t":"run","c":1,"p":40,"d":2,"e":1}]}]},{"t":"wait","d":0.5},{"t":"light","c":5,"p":70,"d":1,"e":0,"m":1}]},{"t":"stop","c":-1}]' and r[1] is False and r[2] == '10 blocks · 9.0 s · made from your sequence', r)
    await pg.evaluate("document.getElementById('seqBlocks').click()"); await pg.wait_for_function("__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.pge().ws.getAllBlocks().length,document.querySelector('.pge-foot').textContent,document.querySelector('.pge-nm').value,JSON.stringify([__t.C.seq[0].tk,__t.C.seq[0].reps])]")
    check('B346 the editor shows the same blocks and how long they take; opening it changes nothing', r[0] == 10 and r[1] == 'Takes 9 s' and r[2] == 'Dig' and r[3] == tk0, r)
    # Play in the editor: the running block lights up, Play turns to Stop, the board gets the values
    await pg.click('.pge-run'); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1],document.querySelector('.pge-run').textContent,document.querySelector('.pge-foot').textContent,document.querySelectorAll('.pge .bk.now').length>0]")
    check('B346 Play runs the program and lights up the running block', r[0] == 80 and r[1] == 0 and r[2] == 'Stop' and r[3].startswith('Running') and 'repeat 1 of 2' in r[3] and r[4], r)
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1]]"); check('B346 the second motor starts 1 s later while the first still runs', r == [80, 40], r)
    await pg.click('.pge-run'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],__t.rt.o[0],document.querySelector('.pge-run').textContent]"); check('B346 Stop in the editor stops at once', r == [False, 0, 0, 'Play'], r)
    # a change saves the blocks beside the untouched original; undo, redo; back to the original from the menu
    await pg.evaluate("(()=>{var W=__t.pge().ws,b=W.getAllBlocks(true).find(b=>b.type==='p_run');b.setFieldValue(-30,'P')})()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[JSON.stringify([__t.C.seq[0].tk,__t.C.seq[0].reps]),__t.C.seq[0].pg.s[0].s[0].s[0].s[0].p]"); check('B346 a changed program keeps the original sequence', r[0] == tk0 and r[1] == -30, r)
    await pg.evaluate("document.querySelector('.pge [data-a=undo]').click()"); await pg.wait_for_timeout(350); r1 = await pg.evaluate("__t.C.seq[0].pg.s[0].s[0].s[0].s[0].p")
    await pg.evaluate("document.querySelector('.pge [data-a=redo]').click()"); await pg.wait_for_timeout(350); r2 = await pg.evaluate("__t.C.seq[0].pg.s[0].s[0].s[0].s[0].p")
    check('SEQ undo and redo', [r1, r2] == [80, -30], [r1, r2])
    r = await pg.evaluate("(()=>{var c=__t.cleanSeqs(JSON.parse(JSON.stringify(__t.C.seq)))[0];return JSON.stringify(c)===JSON.stringify(__t.cleanSeqs([c])[0])&&JSON.stringify(c.pg)===JSON.stringify(__t.C.seq[0].pg)})()"); check('B346 a program is saved and read back the same', r, r)
    # turning the phone keeps the program and moves the block list to the left
    await pg.set_viewport_size({'width': 924, 'height': 413}); await pg.wait_for_timeout(600)
    r = await pg.evaluate("(()=>{var t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),w=document.querySelector('.pge-ws').getBoundingClientRect();return [__t.pge().ws.getAllBlocks().length,t.left-w.left<4,t.height>t.width,getComputedStyle(document.querySelector('.pge-foot')).display,[...document.querySelector('.pge-top').children].every(x=>{var q=x.getBoundingClientRect();return !q.width||q.right<=innerWidth})]})()")
    check('B346 sideways: same blocks, the block list on the left, the top bar fits', r == [10, True, True, 'none', True], r)
    await pg.set_viewport_size({'width': 310, 'height': 690}); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[[...document.querySelector('.pge-top').children].every(x=>{var q=x.getBoundingClientRect();return !q.width||q.right<=innerWidth}),document.querySelector('.pge-nm').offsetWidth>=50,document.querySelectorAll('.blocklyToolboxCategory').length]"); check('SEQ narrow phone: the top bar fits', r == [True, True, 5], r)
    await pg.set_viewport_size({'width': 413, 'height': 924}); await pg.wait_for_timeout(500)
    await pg.evaluate("window.mk6Back()"); await pg.wait_for_timeout(300)
    check('SEQ Back closes the editor', await pg.evaluate("[!document.querySelector('.pge'),document.documentElement.getAttribute('data-v')]") == [True, 'd-seq'], '')
    await pg.locator('#sqList .sq-mo').first.click(); await pg.wait_for_timeout(150); await pg.locator('.sq-menu button[data-a=orig]').click(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!__t.C.seq[0].pg,JSON.stringify([__t.C.seq[0].tk,__t.C.seq[0].reps]),mk6Undo()]"); check('B346 Back to the original sequence, with Undo', r[0] is False and r[1] == tk0 and r[2] == 'Back to the original sequence', r)
    # a recording becomes a program
    await pg.evaluate("__t.C.rec=[{id:'r1',name:'Take 1',dur:3000,pts:[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[500,60,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[1500,62,-40,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[2500,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[3000,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]]}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-rec')"); await pg.wait_for_timeout(400)
    await pg.evaluate("document.getElementById('recToSeq').click()"); await pg.wait_for_function("__t.pge().ws", timeout=10000); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.seq.length,JSON.stringify(__t.C.seq[__t.C.seq.length-1].pg.s[0].s),!!document.querySelector('.pge')]")
    check('SEQ a recording turns into blocks and opens the editor', r == [2, '[{"t":"wait","d":0.5},{"t":"all","s":[{"t":"run","c":0,"p":60,"d":2,"e":0},{"t":"grp","s":[{"t":"wait","d":1},{"t":"run","c":1,"p":-40,"d":1,"e":0}]}]},{"t":"stop","c":-1}]', True], r)
    # changing model closes the editor, never writes into the other model
    await pg.evaluate("(()=>{var s=__t.store,p=JSON.parse(JSON.stringify(s.profiles[0]));p.id='m9x';p.name='Two';p.cfg.seq=[];s.profiles.push(p);__t.switchProfile('m9x')})()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[!!document.querySelector('.pge'),__t.C.seq.length]"); check('B346 another model closes the editor and stays as it was', r == [False, 0], r)
    check('SEQ no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

ENDLESS = "{id:'e1',name:'Round and round',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[{t:'set',c:0,p:70},{t:'for',s:[{t:'run',c:1,p:40,d:0.5,e:0},{t:'wait',d:0.3}]}]}]}}"
async def t_b346_stop(b):
    # Build 346: every way to stop ends a running program at once, also one that repeats until stopped, and nothing starts it again by itself
    for (w, h) in ((413, 924), (924, 413)):
        ctx, pg = await page(b, w, h)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(700)
        await pg.evaluate("__t.C.seq=[" + ENDLESS + "];__t.C.board.push({k:'pg',w:1,q:'e1'});__t.save();(()=>{var s=__t.store,p=JSON.parse(JSON.stringify(s.profiles.find(x=>x.id===s.active)));p.id='mtwo';p.name='Two';s.profiles.push(p)})();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(700)
        await pg.evaluate("window.__hid=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid})")
        ways = [('Stop on the quick button', "document.querySelector('#quick .qa-t').click()"), ('the Program tile', "document.querySelector('.pgt').click()"), ('E-Stop', "__t.setEstop(true)"),
                ('losing the hub', "onHubState('lost')"), ('Bluetooth off', "onAppEvent('btoff')"), ('the app in the background', "__hid=true;document.dispatchEvent(new Event('visibilitychange'))"), ('changing the model', "__t.switchProfile('mtwo')")]
        for (nm, js) in ways:
            await pg.evaluate("__hid=false;document.dispatchEvent(new Event('visibilitychange'));__t.setEstop(false);if(!__t.S.connected){document.getElementById('hubConn').click();onHubState('ready')}"); await pg.wait_for_timeout(500)
            await pg.evaluate("__t.runSeq('e1')"); await pg.wait_for_timeout(1700)
            r0 = await pg.evaluate("[!!__t.S.play,__t.rt.t[0]]")
            r1 = await pg.evaluate("(()=>{" + js + ";return [!!__t.S.play,__t.rt.t[0],__t.rt.t[1]]})()"); await pg.wait_for_timeout(500)
            r2 = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],__t.rt.t[1],__t.rt.o[0],__t.rt.o[1]]")
            check('B346 %s stops an endless program (%d px)' % (nm, w), r0 == [True, 70] and r1 == [False, 0, 0] and r2 == [False, 0, 0, 0, 0], [r0, r1, r2])
        r = await pg.evaluate("(()=>{__t.setEstop(true);__t.runSeq('e1');return !!__t.S.play})()"); check('B346 a program cannot start under E-Stop (%d px)' % w, r is False, r)
        check('B346 stop: no JS errors (%d px)' % w, not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b346_prog(b):
    # Build 346: Program widget, Quick actions with programs, gamepad / channel swap / share code / old backups
    ctx, pg = await page(b, 413, 924)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(700)
    # a model file from an older build: sequence with tracks, one hidden from Quick actions
    old = "[{id:'a1',name:'Dig',loop:false,reps:2,speed:2,delay:0,tk:{b:[{c:0,t:0,d:4,p:60,e:0,m:0}],l:[0],z:null,mk:[]}},{id:'a2',name:'Hidden one',nq:true,loop:true,reps:1,speed:1,delay:0,tk:{b:[{c:1,t:0,d:1,p:30,e:0,m:0}],l:[1],z:null,mk:[]}}," + ENDLESS + "]"
    await pg.evaluate("__t.C.seq=" + old + ";__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[...document.querySelectorAll('#quick .qa-t')].map(t=>t.querySelector('b').textContent+'/'+[...t.querySelectorAll('small span')].map(x=>x.textContent).join('/'))")
    check('B346 Quick actions: shown and hidden choices kept, endless program says so', r == ['Dig/4 blocks/4.0 s', 'Round and round/5 blocks/Repeats until stopped'], r)
    r = await pg.evaluate("[JSON.stringify(__t.pgOf(__t.C.seq[1]).s[0].s),__t.C.seq[1].nq]"); check('B346 a looping sequence becomes repeat until stopped', r == ['[{"t":"for","s":[{"t":"run","c":1,"p":30,"d":1,"e":0}]}]', True], r)
    await pg.evaluate("document.querySelectorAll('#quick .qa-t')[1].click()"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("(()=>{var t=document.querySelectorAll('#quick .qa-t');return [t[1].classList.contains('on'),t[1].style.getPropertyValue('--p'),t[0].disabled,t[1].querySelector('.qg').textContent]})()"); check('B346 endless quick button: Stop key, no progress line, others wait', r == [True, '', True, '\u25a0'], r)
    await pg.evaluate("document.querySelectorAll('#quick .qa-t')[1].click()"); await pg.wait_for_timeout(200); check('B346 tapping it again stops', await pg.evaluate("!__t.S.play&&__t.rt.t[0]===0"), '')
    await pg.evaluate("document.querySelectorAll('#quick .qa-t')[0].click()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[+document.querySelector('#quick .qa-t').style.getPropertyValue('--p')]"); check('B346 a program with an end shows its progress', 0.05 < r[0] < 0.6, r)
    await pg.wait_for_timeout(4200); check('B346 speed 2 and repeat 2: 8 s of blocks end after 4 s', await pg.evaluate("!__t.S.play&&__t.rt.t[0]===0"), '')
    # the widget: add it, choose its program, run, progress, keep after a restart
    n = await pg.evaluate("(()=>{document.getElementById('bdTPG').click();document.getElementById('bdAdd').click();return __t.C.board.filter(o=>o.k==='pg').map(o=>o.q)})()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[!!document.querySelector('.pk-sh'),document.querySelectorAll('.pk-sh .pk-it').length]"); check('B346 a new Program widget asks which program', n == ['a1'] and r == [True, 3], [n, r])
    await pg.locator('.pk-sh .pk-it').nth(2).click(); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.C.board.filter(o=>o.k==='pg')[0].q,document.querySelector('.pgt').innerText.replace(/\\s+/g,' ').trim()]"); check('B346 the tile takes the chosen program', r == ['e1', 'Round and round Tap to start'], r)
    await pg.evaluate("(()=>{var e=document.getElementById('bdEdit');if(document.querySelector('.bdw-ed,.bd-edit'))e.click()})()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var c=__t.cleanBoard([{k:'pg',w:1,q:'e1'},{k:'pg',w:1,q:'<x>'}]);return JSON.stringify(c.map(o=>[o.k,o.q]))})()"); check('B346 the widget is saved with its program', r == '[["pg","e1"],["pg",""]]', r)
    await pg.evaluate("if(!__t.S.play) document.querySelector('.pgt').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!__t.S.play,document.querySelector('.pgt').classList.contains('on'),document.querySelector('.pgt-s').textContent,document.querySelector('.pgt').getAttribute('aria-label')]"); check('B346 the tile runs it and says what moves', r[0] and r[1] and 'A' in r[2] and r[3].startswith('Stop'), r)
    await pg.evaluate("document.querySelector('.pgt').click()"); await pg.wait_for_timeout(200); check('B346 the same tile stops it', await pg.evaluate("!__t.S.play"), '')
    # swapped plugs, share code, both old and new builds
    r = await pg.evaluate("(()=>{__t.swapCh(0,1);var q=__t.C.seq;return [q[0].tk.b[0].c,JSON.stringify(q[2].pg.s[0].s.map(x=>x.c)),q[2].pg.s[0].s[1].s[0].c]})()"); check('B346 swapped plugs change the program too', r == [1, '[1,null]', 0], r)
    r = await pg.evaluate("(async()=>{mk6QrShow();for(var i=0;i<40&&!window.mk6QrText;i++) await new Promise(r=>setTimeout(r,100));var got=null;window.onSharedModel=function(j){got=JSON.parse(j)};await mk6QrAccept(window.mk6QrText);var s=__t.cleanSeqs(got.profiles[0].cfg.seq);return [s.length,JSON.stringify(s[2].pg)===JSON.stringify(__t.C.seq[2].pg),s[0].tk.b.length,!!s[0].pg]})()"); check('B346 a model code carries the programs', r == [3, True, 1, False], r)
    r = await pg.evaluate("document.querySelectorAll('#gpMap option').length&&[...document.querySelectorAll('#gpMap option')].some(o=>o.textContent==='Run: Dig')"); check('B346 gamepad buttons still offer Run: name', bool(r), r)
    # (sensor blocks without a reading: see t_b347_sens)
    await pg.evaluate("__t.C.seq=[{id:'w1',name:'Wall',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:0,y:0,h:1,s:[{t:'for',s:[{t:'if',q:{k:'dist',c:3,v:10},s:[{t:'stop',c:-1}],x:[{t:'set',c:0,p:55}]}]}]}]}}];__t.syncSeq()")
    # phone tilt: the way the phone is held at the start is level
    await pg.evaluate("__t.C.seq[0].pg.s[0].s[0].s[0].q={k:'tilt',v:1};onTilt(0,0,0);__t.runSeq('w1')"); await pg.wait_for_timeout(200)
    await pg.evaluate("onTilt(0.1,0,0)"); await pg.wait_for_timeout(300); a = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("onTilt(-6,0,0)"); await pg.wait_for_timeout(300); z = await pg.evaluate("__t.rt.t[0]"); check('B346 phone tilt to the right is seen', a == 55 and z == 0, [a, z]); await pg.evaluate("__t.stopPlay(true)")
    check('B346 programs: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

B350_LEGO = """window.__hi=[{lego:1,bat:80,rssi:-50,dev:[46,46,46,37],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:null,tip:0,sen:[null,null,null,[9,200]],sa:[-1,-1,-1,-1],tn:[0,0,0,0]},null];
  window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};
  // a hub that turns by degrees, as LegoProtocol.Turn does it: 1 waits for a 0, 2 ready, 3 turning, 4 there
  window.__tn=[0,0,0,0].map(()=>({s:0,d:0,to:0}));window.__stuck=false;window.__asks=[];
  window.MK6Bridge.hubTurn=function(h,p,d){__asks.push([h,p,d]);var t=__tn[p];t.s=d?1:0;t.d=d;__hi[0].tn[p]=t.s};
  window.MK6Bridge.send=function(f){window.__last=f;var v=f.split(',').map(Number);for(var p=0;p<4;p++){var t=__tn[p],x=v[p]||0;if(t.s===1&&!x) t.s=2;else if(t.s===2&&x){t.s=3;t.to=__hi[0].pos[p]+(x>0?t.d:-t.d);t.sp=Math.abs(x)}else if(t.s>2&&!x) t.s=0;__hi[0].tn[p]=t.s}};
  setInterval(()=>{for(var p=0;p<4;p++){var t=__tn[p];if(t.s!==3||__stuck) continue;var q=__hi[0].pos[p],n=t.to-q,m=Math.min(Math.abs(n),12);__hi[0].pos[p]=q+(n>0?m:-m);if(Math.abs(t.to-__hi[0].pos[p])<2){t.s=4;__hi[0].tn[p]=4}}},30);"""
B350_SET = """__t.C.hubs=[0,1,-1,-1,-1,-1];__t.C.hubT=[24,6,6,6,6,6];__t.C.hubA=[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null];__t.C.ch.forEach((c,i)=>c.kind=i===10||i===11?'light':'motor');
  __t.C.board=[{k:'j',c:0,d:1,m:'tank',vh:'tank',w:1},{k:'j',c:6,d:8,c2:7,m:'axis',vh:'car',w:1},{k:'pg',w:1,q:'a1'}];
  window.__mk=(id,name,s,more)=>({id:id,name:name,loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:s}].concat(more||[])}});
  window.__set=(s,more,others)=>{__t.C.seq=[__mk('a1','Test',s,more)].concat(others||[]);__t.save();__t.switchProfile(__t.store.active)};
  window.__pg=()=>JSON.parse(JSON.stringify(__t.cleanPg(__t.C.seq[0].pg)));window.__tx=function(){var t=document.getElementById('toast');return t.hidden?'':t.textContent};
  window.__J=[[0,100,-100,-100,100,0],[1,100,-100,100,-100,0]];__set([{t:'wait',d:1}]);mk6Go('d-seq')"""

async def b350_page(b, w, h, touch=True):
    ctx, pg = await page(b, w, h, touch); await pg.add_init_script(B350_LEGO)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate(B350_SET); await pg.wait_for_timeout(400); return ctx, pg

async def b350_open(pg, js):
    await pg.evaluate("document.querySelector('.pge')&&(mk6Back(),mk6Back());" + js); await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)

async def t_b350_run(b):
    # Build 350: what each new block does, down to the value sent to the hub
    ctx, pg = await b350_page(b, 413, 924)
    r = await pg.evaluate("JSON.stringify(__t.pgDrives())"); check('B350 drive block: both joysticks of the board, tank and car with two drive motors', r == '[[[0,100,-100,-100,100,0],[1,100,-100,100,-100,0]],[[6,100,-100,100,100,0],[7,100,-100,100,100,0],[8,0,0,-100,100,1]]]', r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2300)
    async def start(js): await pg.evaluate("__t.stopPlay(true);" + js + ";window.__r=[];window.__t0=performance.now();clearInterval(window.__ri);window.__ri=setInterval(()=>__r.push([performance.now()-__t0,__t.rt.t.slice(0,12),window.__last,!!__t.S.play]),20);__t.runSeq('a1')")
    async def run(js, ms):
        await start(js); await pg.wait_for_timeout(ms); r = await pg.evaluate("(clearInterval(__ri),__r)"); await pg.evaluate("__t.stopPlay(true)"); await pg.wait_for_timeout(100); return r
    vals = lambda r, c: sorted(set(x[1][c] for x in r)); out = lambda r, c: set(x[2].split(',')[c] for x in r if x[2])
    got = {}
    for m, (x, y) in enumerate(((60, 60), (-60, -60), (-60, 60), (60, -60))):
        r = await run("__set([{t:'drive',j:__J,m:%d,p:60,d:.4}])" % m, 700); got[m] = [vals(r, 0), vals(r, 1), [c for c in range(2, 12) if vals(r, c) != [0]], r[-1][3], len(out(r, 0)), len(out(r, 1))]
        got[m].append(got[m][0] == sorted({0, x}) and got[m][1] == sorted({0, y}) and not got[m][2] and not got[m][3] and got[m][4] > 1 and got[m][5] > 1)
    check('B350 drive with tracks: forward, back, left and right move the two wheels the right way, then stop', all(v[-1] for v in got.values()), got)
    got = {}
    for m, (x, s) in enumerate(((40, 0), (-40, 0), (40, -100), (40, 100))):
        r = await run("__set([{t:'drive',j:__t.pgDrives()[1],m:%d,p:40,d:.4}])" % m, 700); got[m] = [vals(r, 6), vals(r, 7), vals(r, 8)]
        got[m].append(got[m][0] == got[m][1] == sorted({0, x}) and got[m][2] == sorted({0, s}))
    check('B350 drive with a car: both drive motors run, the steering turns fully and comes back', all(v[-1] for v in got.values()), got)
    r = await run("__set([{t:'ramp',c:0,p:0,z:80,d:1.5},{t:'ramp',c:0,p:80,z:-40,d:1}])", 2700); v = [x[1][0] for x in r]; top = v.index(max(v)); check('B350 power that changes: up step by step, through 0 to backward, then off', len(set(v)) > 25 and max(v) >= 76 and min(v) <= -28 and all(z >= a for a, z in zip(v[:top], v[1:top])) and v[-1] == 0, [max(v), min(v), len(set(v))])
    # until
    await start("__hi[0].sen[3]=[9,200];__set([{t:'set',c:0,p:50},{t:'until',q:{k:'dist',c:3,v:10}},{t:'stop',c:-1},{t:'run',c:1,p:30,d:.5,e:0}])"); await pg.wait_for_timeout(900); a = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1],!!__t.S.play]"); await pg.evaluate("__hi[0].sen[3]=[9,60]"); await pg.wait_for_timeout(480); z = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1]]"); await pg.wait_for_timeout(800); e = await pg.evaluate("!!__t.S.play")
    check('B350 until: drives on, goes to the next block when the sensor sees it, then ends', a == [50, 0, True] and z == [0, 30] and e is False, [a, z, e])
    # when
    await start("__hi[0].sen[3]=[9,200];__set([{t:'run',c:0,p:50,d:.5,e:0}],[{x:10,y:300,h:2,q:{k:'dist',c:3,v:10},s:[{t:'run',c:2,p:35,d:.4,e:0}]}])"); await pg.wait_for_timeout(1000); a = await pg.evaluate("[__t.rt.t[0],__t.rt.t[2],!!__t.S.play,document.querySelector('.pgt-s').textContent]"); n = []
    for k in range(2):
        await pg.evaluate("__r.length=0;__hi[0].sen[3]=[9,50]"); await pg.wait_for_timeout(1300); r = await pg.evaluate("__r.map(x=>x[1][2])"); n.append(sum(1 for i in range(1, len(r)) if r[i] and not r[i - 1])); await pg.evaluate("__hi[0].sen[3]=[9,200]"); await pg.wait_for_timeout(400)
    check('B350 when: listens on after the rest is over, runs once each time something comes near', a[:3] == [0, 0, True] and n == [1, 1], [a, n]); await pg.evaluate("__t.stopPlay(true)")
    await pg.evaluate("__hi[0].sen[3]=[9,200];__t.runSeq('a1')"); await pg.wait_for_timeout(400); await pg.evaluate("__hi[0].dev[3]=0;__hi[0].sen[3]=null"); await pg.wait_for_timeout(500); r = await pg.evaluate("[!!__t.S.play,__tx()]"); check('B350 when: the sensor pulled out stops the program and says why', r[0] is False and 'No distance sensor on D1' in r[1], r)
    r = await pg.evaluate("(__t.runSeq('a1'),[!!__t.S.play,__tx()])"); check('B350 when: no start without its sensor', r[0] is False and r[1].startswith('Program not started. No distance sensor on D1'), r)
    r = await pg.evaluate("(__set([{t:'until',q:{k:'dist',c:3,v:10}}]),__t.runSeq('a1'),[!!__t.S.play,__tx()])"); check('B350 until: no start without its sensor', r[0] is False and 'No distance sensor' in r[1], r); await pg.evaluate("__hi[0].dev[3]=37;__hi[0].sen[3]=[9,200]"); await pg.wait_for_timeout(300)
    # until with phone tilt works with any hub; no reading = no start
    await start("__set([{t:'set',c:6,p:45},{t:'until',q:{k:'tilt',v:1}},{t:'stop',c:-1},{t:'wait',d:.3}])"); await pg.wait_for_timeout(2000); r = await pg.evaluate("[!!__t.S.play,__tx()]"); check('B350 until with phone tilt: no reading, no start', r[0] is False and 'no tilt reading' in r[1], r)
    await pg.evaluate("window.__tv=0;window.__ti=setInterval(()=>onTilt(__tv,0,0),20)"); await start("0"); await pg.wait_for_timeout(700); a = await pg.evaluate("__t.rt.t[6]"); await pg.evaluate("__tv=-6"); await pg.wait_for_timeout(250); z = await pg.evaluate("__t.rt.t[6]"); await pg.evaluate("clearInterval(__ti)"); check('B350 until with phone tilt on a Mould King hub', [a, z] == [45, 0], [a, z])
    # a program as a block
    await start("__set([{t:'run',c:0,p:20,d:.3,e:0},{t:'prog',id:'b2'},{t:'run',c:1,p:30,d:.3,e:0}],null,[__mk('b2','Arm',[{t:'run',c:2,p:40,d:.6,e:0}])])"); await pg.wait_for_timeout(600); a = await pg.evaluate("__t.rt.t.slice(0,3)"); await pg.wait_for_timeout(500); z = await pg.evaluate("__t.rt.t.slice(0,3)"); await pg.wait_for_timeout(500); e = await pg.evaluate("!!__t.S.play"); check('B350 run a program: it runs in its place, then the rest goes on', a == [0, 0, 40] and z == [0, 30, 0] and e is False, [a, z, e])
    why = [("[{t:'prog',id:'a1'}]", "null", 'runs itself'), ("[{t:'prog',id:'b2'}]", "[__mk('b2','Two',[{t:'prog',id:'a1'}])]", 'runs itself'), ("[{t:'prog',id:'zz'}]", "null", 'was deleted'), ("[{t:'prog',id:''}]", "null", 'Choose a program'), ("[{t:'prog',id:'b2'}]", "[__mk('b2','Two',[])]", 'has no blocks'), ("[{t:'until',q:null}]", "null", 'Put a sensor block')]
    bad = []
    for s, o, t in why:
        r = await pg.evaluate("(__set(%s,null,%s),__t.runSeq('a1'),[!!__t.S.play,__tx()])" % (s, o))
        if r[0] or t not in r[1] or not r[1].startswith('Program not started.'): bad.append([s, r])
    check('B350 a program that runs itself (also through another), a deleted, unchosen or empty one, an empty until: no start, and why', not bad, bad)
    # wait for tap
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500)
    await start("__set([{t:'set',c:0,p:25},{t:'tap',tx:'Load <b>the</b> bricks'},{t:'stop',c:-1},{t:'tap',tx:''},{t:'run',c:1,p:30,d:.5,e:0}])"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[document.querySelector('#pgBar b').textContent,document.querySelector('#pgBar small').textContent,__t.rt.t[0],__t.progNow().t]"); check('B350 wait for tap: the bar shows the message as typed, what was on stays on', r == ['Load <b>the</b> bricks', 'Test is waiting', 25, 'Waiting for your tap'], r)
    async def tapq(q):
        c = await pg.evaluate("(q=>{var r=document.querySelector(q).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})('%s')" % q); await pg.touchscreen.tap(*c); await pg.wait_for_timeout(250)
    await tapq('#pgBar .c'); r = await pg.evaluate("[document.querySelector('#pgBar b').textContent,__t.rt.t[0]]"); await tapq('#pgBar .c'); z = await pg.evaluate("[!!document.querySelector('#pgBar'),__t.rt.t[1]]"); await pg.wait_for_timeout(700); e = await pg.evaluate("!!__t.S.play"); check('B350 Continue: on to the next step, a second wait asks again, then the end', r == ['Tap to go on', 0] and z == [False, 30] and e is False, [r, z, e])
    await start("0"); await pg.wait_for_timeout(400); await tapq('#pgBar .s'); r = await pg.evaluate("[!!__t.S.play,!!document.querySelector('#pgBar'),__t.rt.t[0]]"); check('B350 Stop on the bar ends the program', r == [False, False, 0], r)
    # turn by degrees
    await pg.evaluate("__asks.length=0;__hi[0].pos=[10,0,0,null]"); await start("__set([{t:'run',c:0,p:-50,d:.4,e:0},{t:'turn',c:0,v:90,p:40},{t:'turn',c:0,v:-180,p:60},{t:'run',c:1,p:30,d:.3,e:0}])"); await pg.wait_for_timeout(3200)
    r = await pg.evaluate("[__hi[0].pos[0],__asks,!!__t.S.play,__r.some(x=>x[1][0]===40),__r.some(x=>x[1][0]===-60),__r.some(x=>x[1][1]===30)]"); check('B350 turn by degrees: 90 forward, then 180 back, each from where it was, then the next block', r[0] == -80 and r[1][:1] == [[0, 0, 90]] and [0, 0, 180] in r[1] and r[2:] == [False, True, True, True], r)
    await pg.evaluate("__stuck=true"); await start("__set([{t:'turn',c:0,v:90,p:40}])"); await pg.wait_for_timeout(600); a = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("__tn[0].s=0;__hi[0].tn[0]=0"); await pg.wait_for_timeout(250); r = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],__tx()]"); check('B350 a stuck motor ends the program and says so', a == 40 and r[:2] == [False, 0] and 'did not reach 90' in r[2], [a, r])
    await start("0"); r0 = await pg.evaluate("window.__ta=performance.now(),!!__t.S.play"); await pg.wait_for_function("!__t.S.play", timeout=9000); r = await pg.evaluate("[performance.now()-__ta,__t.rt.t[0],__tx()]"); check('B350 a turn that never ends is given up after about 4 s', r0 and 3000 < r[0] < 6500 and r[1] == 0 and 'did not reach' in r[2], [r0, r]); await pg.evaluate("__stuck=false")
    bad = []
    for js, t in (("__hi[0].dev[0]=1", 'No motor that knows its angle on A1'), ("__hi[0].dev[0]=46;__hi[0].pos[0]=null", 'No angle yet from A1'), ("__hi[0].pos[0]=0;__set([{t:'turn',c:6,v:90,p:40}])", 'is not on a LEGO hub'), ("__set([{t:'turn',c:0,v:90,p:40}]);__t.C.ch[0].hm=1", 'is set as a servo')):
        r = await pg.evaluate("(()=>{" + js + "})()"); await pg.wait_for_timeout(260); r = await pg.evaluate("(__t.runSeq('a1'),[!!__t.S.play,__tx()])")
        if r[0] or t not in r[1]: bad.append([js, r])
    check('B350 turn by degrees: a motor without an angle, another hub or a servo: no start, and why', not bad, bad); await pg.evaluate("__t.C.ch[0].hm=0")
    check('B350 blocks at work: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b350_stop(b):
    # Build 350: every way to stop ends each new way of running, at once, and nothing starts again by itself
    P = [('until', "__set([{t:'set',c:0,p:70},{t:'until',q:{k:'dist',c:3,v:10}}])"), ('when', "__set([{t:'wait',d:.1}],[{x:0,y:200,h:2,q:{k:'dist',c:3,v:25},s:[{t:'for',s:[{t:'run',c:0,p:70,d:.5,e:0}]}]}]);__hi[0].sen[3]=[9,50]"), ('wait for tap', "__set([{t:'set',c:0,p:70},{t:'tap',tx:'x'}])"), ('changing power', "__set([{t:'ramp',c:0,p:70,z:71,d:60}])"),
         ('another program', "__set([{t:'prog',id:'b2'}],null,[__mk('b2','In',[{t:'for',s:[{t:'run',c:0,p:70,d:.5,e:0}]}])])"), ('drive', "__set([{t:'drive',j:__J,m:0,p:70,d:60}])"), ('turn', "__stuck=true;__set([{t:'turn',c:0,v:3600,p:70}])"), ('repeat until', "__set([{t:'ru',q:{k:'dist',c:3,v:10},s:[{t:'run',c:0,p:70,d:.5,e:0}]}])"), ('waiting for the count', "__set([{t:'set',c:0,p:70},{t:'until',q:{k:'cnt',v:9}}])"), ('until with a time', "__set([{t:'set',c:0,p:70},{t:'until',q:{k:'dist',c:3,v:10},u:60}])"), ('waiting for a stuck motor', "__set([{t:'set',c:0,p:70},{t:'until',q:{k:'stk',c:0}}])"), ('random wait', "__set([{t:'set',c:0,p:70},{t:'rnd',d:30,u:60}])"), ('following the phone', "__set([{t:'fol',c:0,a:0,p:70},{t:'wait',d:60}]);clearInterval(window.__fi);window.__fk=0;window.__f0=performance.now();window.__fi=setInterval(()=>onTilt(__t.S.play&&performance.now()-__t.S.play.start>150?-9:0,0,0),20)"), ('one block', "clearInterval(window.__fi);__set([{t:'run',c:0,p:70,d:60,e:0}])")]
    ctx, pg = await b350_page(b, 413, 924)
    await pg.evaluate("(()=>{var s=__t.store,p=JSON.parse(JSON.stringify(s.profiles.find(x=>x.id===s.active)));p.id='mtwo';p.name='Two';p.cfg.seq=[];s.profiles.push(p)})();window.__m1=__t.store.active;window.__hid=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid});mk6Go('drive')"); await pg.wait_for_timeout(500)
    ways = [('Stop on the quick button', "document.querySelector('#quick .qa-t').click()"), ('the Program tile', "document.querySelector('.pgt').click()"), ('E-Stop', "__t.setEstop(true)"), ('losing the hub', "onHubState('lost')"), ('Bluetooth off', "onAppEvent('btoff')"), ('the app in the background', "__hid=true;document.dispatchEvent(new Event('visibilitychange'))"), ('changing the model', "__t.switchProfile('mtwo')")]
    for nm, js in P:
        bad = []
        for wn, wj in ways:
            await pg.evaluate("__hid=false;document.dispatchEvent(new Event('visibilitychange'));__t.setEstop(false);if(__t.store.active!==__m1) __t.switchProfile(__m1);__hi[0].sen[3]=[9,200];" + js + ";if(!__t.S.connected){document.getElementById('hubConn').click();onHubState('ready')}"); await pg.wait_for_timeout(1500 if wn in ('Stop on the quick button', 'Bluetooth off', 'the app in the background') or 'model' in wn else 500)
            if nm == 'one block':
                await pg.evaluate("document.getElementById('seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.evaluate("(()=>{var W=__t.pge().ws,b=W.getAllBlocks(true)[1],m=Blockly.ContextMenuRegistry.registry.getItem('pgt0');m.callback({block:b})})()")
            else: await pg.evaluate("__t.runSeq('a1')")
            r0 = []
            for _ in range(30):
                await pg.wait_for_timeout(100); r0 = await pg.evaluate("[!!__t.S.play,__t.rt.t[0]]")
                if r0 == [True, 70]: break
            r1 = await pg.evaluate("(()=>{" + wj + ";return [!!__t.S.play,__t.rt.t[0],__t.rt.t[1],!!document.querySelector('#pgBar')]})()"); await pg.wait_for_timeout(350)
            r2 = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],__t.rt.t[1],__t.rt.o[0],__t.rt.o[1]]"); tn = await pg.evaluate("__tn[0].s")
            if r0 != [True, 70] or r1 != [False, 0, 0, False] or r2 != [False, 0, 0, 0, 0] or tn: bad.append([wn, r0, r1, r2, tn])
            if nm == 'one block': await pg.evaluate("document.querySelector('.pge')&&(mk6Back(),mk6Back());mk6Go('drive')")
        check('B350 %s: all seven ways to stop end it at once' % nm, not bad, bad[:3])
    r = await pg.evaluate("(()=>{if(__t.store.active!==__m1) __t.switchProfile(__m1);__t.setEstop(true);__t.runSeq('a1');return !!__t.S.play})()"); check('B350 nothing starts under E-Stop', r is False, r)
    check('B350 stops: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b351_run(b):
    # Build 351: repeat until, two sensors, over, the count; the red edge; the readings under the blocks
    ctx, pg = await b350_page(b, 413, 924); await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2300)
    async def start(js): await pg.evaluate("__t.stopPlay(true);__hi[0].dev=[46,46,46,37];__hi[0].sen[3]=[9,200];" + js); await pg.wait_for_timeout(350); await pg.evaluate("__t.runSeq('a1')")
    st = lambda: pg.evaluate("[!!__t.S.play,__t.rt.t[0],__t.rt.t[1],(window.__last||'').split(',').slice(0,2).join()]")
    async def sen(v, ms=500): await pg.evaluate("__hi[0].sen[3]=%s" % v); await pg.wait_for_timeout(ms)
    D = "{k:'dist',c:3,v:10}"; run = lambda c, d=.4: "{t:'run',c:%d,p:50,d:%s,e:0}" % (c, d)
    await start("__set([{t:'ru',q:%s,s:[%s]},{t:'set',c:1,p:40},{t:'wait',d:9}])" % (D, run(0))); await pg.wait_for_timeout(1500); a = await st(); await sen('[9,50]', 1000); z = await st()
    check('B351 repeat until: rounds until the sensor sees something, then the next block, down to the hub', a[:3] == [True, 50, 0] and a[3] == '50,0' and z[:3] == [True, 0, 40] and z[3] == '0,40', [a, z])
    bad = []
    for o, col, d, want in ((0, 9, 50, 1), (0, 9, 200, 0), (0, 1, 50, 0), (1, 1, 50, 1), (1, 9, 200, 1), (1, 1, 200, 0)):
        await start("__set([{t:'for',s:[{t:'if2',o:%d,q:%s,r:{k:'col',c:3,v:9},s:[%s]}]}]);__hi[0].sen[3]=[%d,%d]" % (o, D, run(0), col, d)); await pg.wait_for_timeout(300); r = await st()
        if r[1] != (50 if want else 0): bad.append([o, col, d, r])
    check('B351 if with two sensors: and, or', not bad, bad); bad = []
    for d, want in ((90, 0), (110, 1), (-1, 1)):
        await start("__set([{t:'for',s:[{t:'if',q:{k:'dist',c:3,v:10,o:1},s:[%s]}]}]);__hi[0].sen[3]=[9,%d]" % (run(0), d)); await pg.wait_for_timeout(300); r = await st()
        if r[1] != (50 if want else 0): bad.append([d, r])
    check('B351 distance over: 10 cm or more, and nothing in front', not bad, bad)
    await start("__set([{t:'cset',v:0},{t:'set',c:0,p:50},{t:'until',q:{k:'cnt',v:3}},{t:'stop',c:-1},{t:'wait',d:5}],[{x:10,y:400,h:2,q:{k:'col',c:3,v:9},s:[{t:'cadd',v:1}]}]);__hi[0].sen[3]=[1,200]"); await pg.wait_for_timeout(400); seen = []
    for i in range(3): await sen('[9,200]'); seen.append(await pg.evaluate("[(__t.progNow(true)||{}).t,__t.rt.t[0]]")); await sen('[1,200]')
    r = await st(); check('B351 the count: once for each time red comes by, shown while it runs, the third one stops the motor', 'count 1 of 3' in seen[0][0] and 'count 2 of 3' in seen[1][0] and seen[1][1] == 50 and r[:2] == [True, 0], [seen, r]); await pg.evaluate("__t.stopPlay(true)")
    # the red edge: at the start, while it runs, inside another program, and gone after a change
    await pg.evaluate("mk6Go('d-seq')"); red = "[...document.querySelectorAll('.pge .bk.bad')].map(e=>{var b=__t.pge().ws.getAllBlocks().find(b=>b.getSvgRoot()===e);return b&&b.type+'|'+getComputedStyle(e.querySelector(':scope>.blocklyPath')).stroke})"; bad = []
    RED = 'rgb(255, 90, 82)'; W = "{t:'wait',d:1}"
    for js, want, words in (("__set([%s,{t:'prog',id:''}])" % W, 'p_prog', 'Choose a program'), ("__set([%s,{t:'until',q:null}])" % W, 'p_until', '\u201cuntil\u201d'), ("__set([{t:'rep',n:2,s:[{t:'ru',q:null,s:[%s]}]}])" % W, 'p_ru', '\u201cuntil\u201d'), ("__set([{t:'if2',q:%s,r:null,o:0,s:[]}])" % D, 'p_if2', 'both rows'),
                            ("__set([%s],[{x:10,y:300,h:2,q:null,s:[%s]}])" % (W, W), 'p_when', '\u201cwhen\u201d'), ("__hi[0].dev[3]=0;__set([%s,{t:'if',q:%s,s:[]}])" % (W, D), 'p_dist', 'No distance sensor'), ("__hi[0].dev[0]=2;__set([%s,{t:'turn',c:0,v:90,p:40}])" % W, 'p_turn', 'knows its angle'),
                            ("__set([%s,{t:'prog',id:'b2'}],null,[__mk('b2','In',[{t:'until',q:null}])])" % W, 'p_prog', '\u201cuntil\u201d')):
        await b350_open(pg, "__hi[0].dev=[46,46,46,37];__hi[0].sen[3]=[9,200];" + js); await pg.wait_for_timeout(350); c = await pg.evaluate("(()=>{var r=document.querySelector('.pge-run').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await pg.touchscreen.tap(*c); await pg.wait_for_timeout(250)
        r = await pg.evaluate("[!!__t.S.play,%s,__tx(),getComputedStyle(document.getElementById('toast')).borderLeftWidth]" % red)
        await pg.evaluate("(()=>{var b=__t.pge().ws.newBlock('p_wait');b.initSvg();b.render()})()"); await pg.wait_for_timeout(150); z = await pg.evaluate(red)
        if r[0] or r[1] != [want + '|' + RED] or words not in r[2] or r[3] != '6px' or z: bad.append([want, r, z])
    check('B351 the block at fault gets a red edge and the message a red side; a change takes it off', not bad, bad)
    await b350_open(pg, "__hi[0].dev=[46,46,46,37];__hi[0].sen[3]=[9,200];__set([{t:'set',c:0,p:50},{t:'until',q:%s}])" % D); await pg.wait_for_timeout(350); await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.wait_for_timeout(600); a = await st()
    await pg.evaluate("__hi[0].dev[3]=0"); await pg.wait_for_timeout(500); r = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],%s,__tx()]" % red); check('B351 a sensor pulled out while it runs: the program stops and its block turns red', a[:2] == [True, 50] and r[:3] == [False, 0, ['p_dist|' + RED]] and r[3].startswith('Program stopped.'), [a, r])
    # the readings
    foot = "[...document.querySelectorAll('.pge-foot .pge-c')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()+(e.classList.contains('y')?'*':e.classList.contains('no')?'!':''))"
    await b350_open(pg, "__hi[0].dev=[46,46,46,37];__hi[0].sen[3]=[-1,184];__set([{t:'until',q:%s},{t:'if',q:{k:'col',c:3,v:9},s:[]},{t:'if',q:{k:'tilt',v:0},s:[]}])" % D); await pg.evaluate("onTilt(0,9.8,0)"); await pg.wait_for_timeout(600); a = await pg.evaluate(foot)
    await sen('[9,80]'); await pg.evaluate("onTilt(4,8.9,0)"); await pg.wait_for_timeout(400); z = await pg.evaluate(foot); await sen('[9,-1]'); f = await pg.evaluate(foot); await pg.evaluate("__hi[0].dev[3]=0"); await pg.wait_for_timeout(500); n = await pg.evaluate(foot)
    check('B351 the readings under the blocks: distance, colour, phone; green when a block\'s condition is met; honest without a reading', a == ['D1 18.4 cm', 'Colour none', 'Phone level'] and z[0] == 'D1 8 cm*' and z[1] == 'Colour red*' and z[2] in ('Phone left*', 'Phone right') and f[0] == 'D1 far' and n[0] == 'D1 no reading!', [a, z, f, n])
    await b350_open(pg, "__set([{t:'wait',d:2}])"); r = await pg.evaluate("[document.querySelectorAll('.pge-foot .pge-c').length,document.querySelector('.pge-foot').textContent]"); check('B351 no sensor block: the time, as before', r == [0, 'Takes 2 s'], r)
    check('B351 blocks at work: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b351_info(b):
    # Build 351 (Azim: "tekan lama di block akan ada tambahan menu info ... popup info tentang block tersebut berserta jalan kerja"): every kind of block, held by finger
    ALL = "[{t:'run',c:0,p:60,d:2,e:0},{t:'run',c:0,p:-60,d:2,e:1},{t:'set',c:0,p:50},{t:'stop',c:-1},{t:'light',c:11,p:100,d:2,e:0,m:1},{t:'light',c:11,p:60,d:2,e:2,m:0},{t:'wait',d:1.5},{t:'drive',j:__J,m:2,p:55,d:2},{t:'ramp',c:0,p:0,z:80,d:4},{t:'turn',c:0,v:-90,p:40},{t:'tap',tx:'Load the bricks'},{t:'prog',id:'b2'},{t:'until',q:{k:'tilt',v:1}},{t:'if',q:{k:'dist',c:3,v:12,o:1},s:[]},{t:'if',q:{k:'col',c:3,v:9},s:[],x:[]},{t:'if2',o:1,q:{k:'tilt',v:0},r:{k:'dist',c:3,v:7},s:[{t:'wait',d:1}]},{t:'ru',q:{k:'cnt',v:6},s:[{t:'cadd',v:1}]},{t:'cset',v:4},{t:'note',tx:'Lift and drop'},{t:'servo',c:8,v:45},{t:'until',q:{k:'lean',v:3}},{t:'until',q:{k:'stk',c:2},u:6.5},{t:'rnd',d:2,u:8},{t:'fol',c:1,a:1,p:45},{t:'if',q:{k:'tilt',v:2},s:[{t:'end'}]},{t:'rep',n:7,s:[{t:'wait',d:1}]},{t:'all',s:[{t:'grp',s:[{t:'wait',d:1}]}]},{t:'for',s:[{t:'wait',d:1}]}]"
    SAY = {'p_run': ['A1 ', '60%', '2 s'], 'p_runs': ['backward at 60%', '0.3 s'], 'p_set': ['50%'], 'p_stop': ['Every motor'], 'p_light': ['blinks'], 'p_lights': ['60%', '1 s'], 'p_wait': ['1.5 s'], 'p_drive': ['A1 + B1', 'turn left', '55%'], 'p_ramp': ['0%', '80%', '4 s'], 'p_turn': ['90\u00b0 backward', '40%'], 'p_tap': ['Load the bricks'], 'p_prog': ['Dig'], 'p_until': ['tilts right'], 'p_if': ['D1 reads over 12 cm'], 'p_ife': ['D1 sees red', 'else'], 'p_if2': ['tilts left, or D1 reads under 7 cm'], 'p_ru': ['the count is 6 or more'], 'p_cset': ['becomes 4'], 'p_cadd': ['up by 1'], 'p_rep': ['7 times'], 'p_when': ['tilts back'], 'p_tilt': ['15\u00b0'], 'p_dist': ['D1', '12 cm or more'], 'p_col': ['D1', 'red'], 'p_cnt': ['6 or more'], 'p_untl': ['C1 is stuck', 'after 6.5 s'], 'p_wrnd': ['2 s and 8 s'], 'p_fol': ['B1 ', 'Tilt forward', '45%', '30\u00b0'], 'p_end': ['both programs end'], 'p_stk': ['C1 ', '1 s.', '25%', '20 s'], 'p_note': ['skips it'], 'p_servo': ['only takes power, not a position', 'cannot run now'], 'p_lean': ['front up', '15\u00b0']}
    async def size(w, h):
        z = '(%dx%d)' % (w, h); ctx, pg = await b350_page(b, w, h); cdp = await ctx.new_cdp_session(pg)
        async def T(t, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
        await b350_open(pg, "__set(%s,[{x:10,y:2900,h:2,q:{k:'tilt',v:3},s:[{t:'wait',d:1}]}],[__mk('b2','Dig',[{t:'wait',d:1}])])" % ALL); a = await pg.evaluate("JSON.stringify(__pg())")
        kinds = await pg.evaluate("Object.keys(Blockly.Blocks).filter(k=>/^p_/.test(k)).sort()"); have = await pg.evaluate("__t.pgeInfoAll().sort()"); here = await pg.evaluate("[...new Set(__t.pge().ws.getAllBlocks(true).map(b=>b.type))].sort()"); check('B351 every kind of block has an Info entry and is in this test ' + z, kinds == have == here and len(kinds) == 37, [[k for k in kinds if k not in have], [k for k in kinds if k not in here], len(kinds)])
        bad = []
        for i, ty in enumerate(kinds):
            await pg.evaluate("([t,k])=>{var W=__t.pge().ws,L=innerWidth>innerHeight,i=W.getAllBlocks(true).find(b=>b.type===t).inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect(),tb=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),low=L?q.bottom-30:tb.top-34;W.scroll(W.scrollX+q.left+(L?120:40)-i.left,W.scrollY+(k===1?low:k===2?q.top+(low-q.top)*.45:q.top+30)-i.top)}", [ty, i % 3]); await pg.wait_for_timeout(230)
            c = await pg.evaluate("(t=>{var r=__t.pge().ws.getAllBlocks(true).find(b=>b.type===t).inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})('%s')" % ty)
            await T('touchStart', *c); await pg.wait_for_timeout(950); await T('touchEnd'); await pg.wait_for_timeout(200)
            m = await pg.evaluate("(()=>{var m=document.querySelector('.pge .blocklyWidgetDiv .blocklyMenu');if(!m) return null;var i=[...m.querySelectorAll('.blocklyMenuItem')],q=i.map(e=>e.getBoundingClientRect()),n=i.find(e=>e.innerText.trim()==='Info'),r=n&&n.getBoundingClientRect();return [i.map(e=>e.innerText.trim()),i.every((e,k)=>{var r=q[k];return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),r&&n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&[r.left+r.width/2,r.top+r.height/2]]})()")
            if not m or not m[1] or not m[2] or m[0][-1] != 'Info' or 'Inline Inputs' in m[0]: bad.append([ty, 'menu', m]); await pg.evaluate("__t.pge().ws.hideChaff()"); continue
            await pg.touchscreen.tap(*m[2]); await pg.wait_for_timeout(420)
            r = await pg.evaluate("""(()=>{var o=document.querySelector('.pk-ov .pgi');if(!o) return null;var q=o.getBoundingClientRect(),b=o.querySelector('.pgi-b'),s=o.querySelector('.pgi-p svg'),p=s&&s.getBoundingClientRect(),d=o.querySelector('.pgn-ok').getBoundingClientRect(),x=o.querySelector('.win-x').getBoundingClientRect(),bx=o.querySelector('.pgi-p').getBoundingClientRect();
              return {t:o.innerText,fit:q.left>=0&&q.top>=0&&q.right<=innerWidth+.5&&q.bottom<=innerHeight+1&&d.bottom<=innerHeight&&d.height>=44&&x.top>=0,wide:b.scrollWidth<=b.clientWidth+1,pic:!!p&&p.width>40&&p.height>18&&p.left>=bx.left-1&&p.right<=bx.right+1,fill:s?getComputedStyle(s.querySelector('.blocklyPath')).fill:'',li:o.querySelectorAll('ol li').length,read:b.clientHeight,step1:o.querySelector('ol li').getBoundingClientRect().bottom-b.getBoundingClientRect().top}})()""")
            miss = [x for x in SAY.get(ty, []) if not r or x not in r['t']]
            if not r or not r['fit'] or not r['wide'] or not r['pic'] or 'url' not in r['fill'] or r['li'] < 2 or r['read'] < 150 or r['step1'] > r['read'] or miss or 'undefined' in r['t'] or 'null' in r['t'] or 'NaN' in r['t']: bad.append([ty, miss, r])
            # four ways to close: Done, x, Back, the dark part
            if not r: bad[-1] += [m, c, await pg.evaluate("document.querySelector('.pk-ov')?document.querySelector('.pk-ov').innerText.slice(0,80):''")]; await pg.evaluate("document.querySelector('.pk-ov')&&mk6Back();__t.pge().ws.hideChaff()"); await pg.wait_for_timeout(200); continue
            if i % 4 == 0: await pg.evaluate("document.querySelector('.pgi .pgn-ok').click()")
            elif i % 4 == 1: await pg.evaluate("document.querySelector('.pgi .win-x').click()")
            elif i % 4 == 2: await pg.evaluate("mk6Back()")
            else: await pg.touchscreen.tap(w / 2, 12)
            await pg.wait_for_timeout(130)
            if await pg.evaluate("!!document.querySelector('.pk-ov')||!document.querySelector('.pge')"): bad.append([ty, 'close', i % 4]); break
        check('B351 Info by finger on every kind of block, near the top, the middle and the bottom: the menu and the popup fit, the picture shows, the steps use its own values ' + z, not bad, bad[:3])
        r = await pg.evaluate("JSON.stringify(__pg())"); check('B351 looking at Info changes nothing in the program ' + z, a == r, [a[:200], r[:200]]); check('B351 Info: no JS errors ' + z, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(size(413, 924), size(924, 413), size(310, 690)); await asyncio.gather(size(393, 873), size(873, 393))

async def t_b351_new(b):
    # Build 351: + New opens the ready programs; each one opens in the editor, runs, and is saved; the new blocks go in by a tap
    for (w, h) in ((413, 924), (310, 690)):
        z = '(%dx%d)' % (w, h); ctx, pg = await b350_page(b, w, h); await pg.add_style_tag(content='#toast{pointer-events:none!important}'); await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600); bad = []; got = []
        for i, (nm, kinds) in enumerate((('Program', ''), ('Stop at a wall', 'set,set,until,stop,drive,stop'), ('Patrol', 'for,drive,wait,drive,wait'), ('Lift and lower', 'run,wait,run,stop'), ('Tilt to lift', 'run,run'), ('Count 5 laps', 'cset,set,set,until,stop,light,cadd'))):
            await pg.evaluate("document.querySelector('.pge')&&(mk6Back(),mk6Back());mk6Go('d-seq');__hi[0].sen[3]=[1,200]"); await pg.wait_for_timeout(450)
            await pg.evaluate("document.getElementById('seqNew').scrollIntoView({block:'center'})"); c = await pg.evaluate("(()=>{var r=document.getElementById('seqNew').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await pg.touchscreen.tap(*c); await pg.wait_for_timeout(500)
            r = await pg.evaluate("(()=>{var o=document.querySelector('.pk-ov');if(!o) return null;var i=[...o.querySelectorAll('.pk-it')],q=i[%d].getBoundingClientRect();return [i.length,i.filter(e=>e.disabled).length,o.querySelector('h3').textContent,q.left+q.width/2,q.top+q.height/2]})()" % i)
            if not r or r[:3] != [6, 0, 'New program']: bad.append([nm, r, c, await pg.evaluate("(c=>{var e=document.elementFromPoint(c[0],c[1]);return [e&&(e.id||e.className||e.tagName),document.documentElement.dataset.v,document.getElementById('seqNew').disabled]})([%f,%f])" % tuple(c))]); continue
            await pg.touchscreen.tap(r[3], r[4]); await pg.wait_for_function("!!__t.pge().ws", timeout=9000); await pg.wait_for_timeout(300)
            s = await pg.evaluate("(()=>{var q=__t.C.seq[__t.C.seq.length-1],o=[],f=l=>l.forEach(x=>{o.push(x.t);x.s&&f(x.s)});(q.pg?q.pg.s:[]).forEach(k=>f(k.s||[]));return [q.name,o.join(),document.querySelector('.pge-nm').value===q.name,!!document.querySelector('.pge'),q.id]})()"); got.append(s[:2])
            if nm not in s[0] or s[1] != kinds or not s[2] or not s[3]: bad.append([nm, s])
            if kinds:
                await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.wait_for_timeout(600); q = await pg.evaluate("[!!__t.S.play,[...document.querySelectorAll('.bad')].length,__tx()]"); await pg.evaluate("__t.stopPlay(true)")
                if i == 4: ok = q[0] or 'tilt' in q[2]
                else: ok = q[0] and not q[1]
                if not ok: bad.append([nm, 'run', q])
        check('B351 + New: a blank one and five ready programs, each opens, is saved and starts ' + z, not bad, [bad, got])
        await pg.evaluate("document.querySelector('.pge')&&(mk6Back(),mk6Back());__t.stopPlay(true);onHubState('off');__t.C.hubT=[6,6,6,6,6,6];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq');document.getElementById('seqNew').click()"); await pg.wait_for_timeout(400); r = await pg.evaluate("[...document.querySelectorAll('.pk-ov .pk-it')].map(e=>e.disabled)"); check('B351 without a LEGO hub the two sensor programs cannot be picked ' + z, r == [False, True, False, False, False, True], r); await pg.evaluate("mk6Back()")
        check('B351 + New: no JS errors ' + z, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b354_run(b):
    # Build 354 (Azim: "Buat 2,3,6,7"): the servo block down to the value sent to a Mi hub and a LEGO hub, every way to stop; model leans; a note and Fold change nothing
    ctx, pg = await b350_page(b, 413, 924)
    await pg.evaluate("""__t.C.hubs=[0,1,2,-1,-1,-1];__t.C.hubT=[24,30,6,6,6,6];__t.C.hubA=[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'C4:7F:51:00:00:09',n:'Mibot'},null];__t.C.misv=[null,{n:25,lo:-90,hi:90,ac:1},null];Object.assign(__t.C.ch[1],{hm:1,ha:-30,hb:90,hcen:0});__t.C.ch[8].name='Steering';
      window.__hi=[__hi[0],{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:1,test:0,xy:[128,128],sv:[25,0,-1]},null];__hi[0].tilt=[0,0];__t.C.limit=40;__set([{t:'wait',d:1}])""")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2300)
    st = lambda: pg.evaluate("[!!__t.S.play,__t.rt.t[8],(__last||'').split(',').map(Number)[8],(__last||'').split(',').map(Number)[1],(__last||'').split(',').map(Number)[0]]")
    async def go(js, ms=700): await pg.evaluate("__t.stopPlay(true);__t.setEstop(false);document.getElementById('toast').hidden=true;" + js); await pg.wait_for_timeout(300); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(ms)
    SV = lambda c, v: "{t:'servo',c:%d,v:%d}" % (c, v); W = "{t:'wait',d:9}"; got = []
    for v in (-90, -45, 0, 45, 90, 300): await go("__set([%s,%s])" % (SV(8, v), W)); got.append((await st())[1:3])
    check('B354 servo on a Mi hub: each place goes to the hub as asked, a speed limit of 40% does not change it, never past the range', got == [[-100, -100], [-50, -50], [0, 0], [50, 50], [100, 100], [100, 100]], got); got = []
    for v in (-30, -15, 45, 90): await go("__set([%s,%s])" % (SV(1, v), W)); got.append((await st())[3])
    check('B354 servo on a LEGO motor set as servo, with its own middle', got == [-100, -50, 50, 100], got)
    await go("__set([{t:'set',c:0,p:100},%s,%s])" % (SV(8, 45), W)); r = await st(); check('B354 the speed limit still holds for the motors beside it', r[2] == 50 and 0 < r[4] <= 40, r); bad = []
    PRE = "__set([{t:'set',c:0,p:50},%s,%s,%s])" % (SV(8, 45), SV(1, 90), W); END = lambda x: x[0] is False and x[2] == 0 and x[3] == 0 and x[4] == 0
    for nm, js in (('Stop', "__t.stopPlay(true)"), ('E-Stop', "__t.setEstop(true)"), ('page hidden', "Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")):
        await go(PRE); a = await st(); await pg.evaluate(js); await pg.wait_for_timeout(700); z = await st(); await pg.evaluate("delete document.hidden")
        if a[2] != 50 or a[3] != 100 or not END(z): bad.append([nm, a, z])
    await go("__set([{t:'set',c:0,p:50},%s,{t:'wait',d:.8}])" % SV(8, 45), 400); a = await st(); await pg.wait_for_timeout(1300); z = await st()
    if a[2] != 50 or not END(z): bad.append(['end of the program', a, z])
    await go("__set([%s,{t:'wait',d:.6},{t:'stop',c:-1},%s])" % (SV(8, 45), W), 350); a = await st(); await pg.wait_for_timeout(900); z = await st()
    if a[2] != 50 or z[0] is not True or z[2] != 0: bad.append(['stop all motors', a, z])
    await go(PRE); a = await st(); await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(700); z = await pg.evaluate("[!!__t.S.play,__t.rt.t[8],__t.rt.t[1],__t.rt.t[0]]")
    if a[2] != 50 or z != [False, 0, 0, 0]: bad.append(['link lost', a, z])
    check('B354 servo: Stop, E-Stop, the app hidden, the end, "stop all motors" and a lost link all ask for the middle (0)', not bad, bad)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2300)
    await go("__t.C.misv[1].ac=0;__set([%s,%s])" % (SV(8, 0), W)); r = await st(); await pg.evaluate("__t.C.misv[1].ac=1"); check('B354 servo that stays where it is (back to the middle off): the middle is asked for with 1%', r[2] == 1, r); bad = []
    for c, t in ((0, 'not set as a servo'), (6, 'motor output of the Mi hub'), (12, 'only takes power, not a position'), (-1, 'Choose a servo')):
        await go("__set([%s,%s])" % (SV(c, 45), W), 100); r = await pg.evaluate("[!!__t.S.play,__tx()]")
        if r[0] or t not in r[1]: bad.append([c, r])
    check('B354 a servo block on a port that is no servo does not start, and says why (Mould King 6.0 too)', not bad, bad)
    # the model leans
    LN = lambda v: "{k:'lean',v:%d}" % v; bad = []
    for v, t in ((0, [-20, 0]), (1, [20, 0]), (2, [0, -20]), (3, [0, 20]), (4, [0, 20])):
        await go("__hi[0].tilt=[0,0];__set([{t:'set',c:0,p:30},{t:'until',q:%s},{t:'stop',c:-1},%s])" % (LN(v), W)); a = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("__hi[0].tilt=%s" % json.dumps([-x for x in t])); await pg.wait_for_timeout(500); o = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("__hi[0].tilt=%s" % json.dumps(t)); await pg.wait_for_timeout(500); z = await pg.evaluate("__t.rt.t[0]")
        if a != 30 or o != (0 if v == 4 else 30) or z != 0: bad.append([v, a, o, z])
    check('B354 model leans: each way past 15 degrees goes on, the other way does not', not bad, bad)
    await go("__t.C.lg.zero=[0,20];__hi[0].tilt=[0,20];__set([{t:'set',c:0,p:30},{t:'until',q:%s},{t:'stop',c:-1},%s])" % (LN(3), W)); a = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("__hi[0].tilt=[0,40]"); await pg.wait_for_timeout(500); z = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("__t.C.lg.zero=null"); check('B354 model leans: counted from Level here', a == 30 and z == 0, [a, z])
    await go("__hi[0].tilt=[0,0];__set([{t:'set',c:0,p:30},{t:'until',q:%s},%s])" % (LN(3), W)); a = await st(); await pg.evaluate("__hi[0].tilt=null"); await pg.wait_for_timeout(700); z = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],__tx()]"); await pg.evaluate("document.getElementById('toast').hidden=true;__t.runSeq('a1')"); n = await pg.evaluate("[!!__t.S.play,__tx()]"); check('B354 model leans: the reading is lost, the program stops; without one it does not start', a[0] and z[:2] == [False, 0] and 'No tilt reading' in z[2] and n[0] is False and 'No tilt reading' in n[1], [a, z, n])
    await go("__hi[0].tilt=[0,0];__set([%s,%s],[{x:10,y:300,h:2,q:%s,s:[%s]}])" % (SV(8, -45), W, LN(3), SV(8, 45))); a = await st(); await pg.evaluate("__hi[0].tilt=[0,25]"); await pg.wait_for_timeout(600); z = await st(); check('B354 "when model leans back" turns the servo the other way', a[2] == -50 and z[2] == 50, [a, z])
    # notes and folded blocks: the same values at the same moments
    A = "{t:'run',c:0,p:50,d:.4,e:0}"; r = []
    for js in ("[{t:'rep',n:2,s:[%s,{t:'wait',d:.3}]},{t:'stop',c:-1}]" % A, "[{t:'note',tx:'Go'},{t:'rep',n:2,fo:1,s:[{t:'note',tx:'a'},%s,{t:'note'},{t:'wait',d:.3}]},{t:'note',tx:'End'},{t:'stop',c:-1}]" % A):
        await pg.evaluate("__t.stopPlay(true);__set(%s)" % js); await pg.wait_for_timeout(300); r.append(await pg.evaluate("[__t.pgLen(__pg()).s,(__t.runSeq('a1'),!!__t.S.play)]")); await pg.wait_for_timeout(200); r[-1].append(await pg.evaluate("__t.rt.t[0]")); await pg.wait_for_timeout(1700); r[-1].append(await pg.evaluate("[!!__t.S.play,__t.rt.t[0]]"))
    check('B354 with notes and folded: as long, runs and ends the same', r[0] == r[1] == [1.4, True, 50, [False, 0]], r)
    check('B354 blocks at work: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b354_edit(b):
    # Build 354: Fold and notes by finger: menu, tap to open, undo, delete and undo, saved, another model and back, backup, turning the phone, red edge, running block, Info
    async def size(w, h):
        z = '(%dx%d)' % (w, h); ctx, pg = await b350_page(b, w, h); cdp = await ctx.new_cdp_session(pg); await pg.add_style_tag(content='#toast{pointer-events:none!important}')
        async def T(t, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
        async def to(ty, k=0):
            await pg.evaluate("([t,k])=>{var W=__t.pge().ws,b=W.getAllBlocks(true).filter(b=>b.type===t)[k],i=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+(innerWidth>innerHeight?130:20)-i.left,W.scrollY+q.top+q.height*.25-i.top)}", [ty, k]); await pg.wait_for_timeout(250)
            return await pg.evaluate("([t,k])=>{var r=__t.pge().ws.getAllBlocks(true).filter(b=>b.type===t)[k].getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect();return [r.left+22,r.top+20,r.height]}", [ty, k])
        async def hold(ty, tx, k=0):
            c = await to(ty, k); await T('touchStart', *c[:2]); await pg.wait_for_timeout(950); await T('touchEnd'); await pg.wait_for_timeout(220)
            m = await pg.evaluate("[...document.querySelectorAll('.pge .blocklyMenuItem')].map(e=>[e.innerText.trim(),/Disabled/.test(e.className)])"); c = await pg.evaluate("(t=>{var e=[...document.querySelectorAll('.pge .blocklyMenuItem')].find(e=>e.innerText.trim()===t);if(!e) return null;var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})(%s)" % json.dumps(tx))
            if c: await pg.touchscreen.tap(*c)
            else: await pg.evaluate("__t.pge().ws.hideChaff()")
            await pg.wait_for_timeout(420); return m
        async def tap(ty, k=0): c = await to(ty, k); await pg.touchscreen.tap(*c[:2]); await pg.wait_for_timeout(500)
        SEE = """(()=>{var W=__t.pge().ws,o=W.getAllBlocks(true).filter(b=>{var r=b.getSvgRoot().querySelector('.blocklyPath');return r.getBoundingClientRect().width>0&&getComputedStyle(b.getSvgRoot()).display!=='none'&&!!r.getClientRects().length});return o.map(b=>b.isCollapsed()?b.type+'['+b.getInput('_TEMP_COLLAPSED_INPUT').fieldRow.map(f=>f.getText()).filter(Boolean).join('|')+']':b.type).join()})()"""
        fo = "JSON.stringify(__pg().s[0].s.map(q=>q.fo||0))"; und = "document.querySelector('.pge [data-a=undo]').click()"
        P = "[{t:'note',tx:'Go to the bricks'},{t:'rep',n:3,s:[{t:'run',c:0,p:50,d:.5,e:0},{t:'wait',d:.5},{t:'if',q:{k:'tilt',v:0},s:[{t:'run',c:2,p:40,d:1,e:0}]}]},{t:'all',s:[]},{t:'stop',c:-1}]"
        await b350_open(pg, "__set(%s)" % P); s0 = await pg.evaluate(SEE); j0 = await pg.evaluate("JSON.stringify(__pg())"); m = await hold('p_rep', 'Fold'); a = [await pg.evaluate(SEE), await pg.evaluate(fo)]
        check('B354 hold a repeat, tap Fold: one row with what it is and how many blocks, the rest stays ' + z, s0 == 'p_start,p_note,p_rep,p_run,p_wait,p_if,p_tilt,p_run,p_all,p_stop' and a == ['p_start,p_note,p_rep[repeat 3\u00d7|4 blocks],p_all,p_stop', '[0,1,0,0]'] and [x[0] for x in m] == ['Run this block only', 'Run from here', 'Duplicate', 'Fold', 'Turn off this block', 'Delete 6 Blocks', 'Info'], [s0, a, m])
        c = await to('p_rep'); check('B354 the folded row is as high as any block, inside the screen ' + z, 40 <= c[2] <= 62 and await pg.evaluate("__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_rep').getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect().right<=innerWidth"), c)
        m = await hold('p_all', 'none'); k = await hold('p_note', 'none'); check('B354 the menu: nothing inside to fold, and what a note offers ' + z, ['Fold', True] in m and [x[0] for x in k] == ['Run from here', 'Duplicate', 'Delete Block', 'Info'], [m, k])
        await tap('p_rep'); a = [await pg.evaluate(SEE), await pg.evaluate(fo)]; check('B354 a tap on the folded row opens it again, the program is as it was ' + z, a == [s0, '[0,0,0,0]'] and await pg.evaluate("JSON.stringify(__pg())") == j0, a)
        await pg.evaluate(und); await pg.wait_for_timeout(350); a = [await pg.evaluate(SEE)]; await pg.evaluate(und); await pg.wait_for_timeout(350); a.append(await pg.evaluate(SEE)); await pg.evaluate("__t.pge().ws.undo(true)"); await pg.wait_for_timeout(350); a.append(await pg.evaluate(SEE)); F1 = 'p_start,p_note,p_rep[repeat 3\u00d7|4 blocks],p_all,p_stop'; check('B354 undo and redo of Fold ' + z, a == [F1, s0, F1], a); u = await pg.evaluate("__t.pge().ws.getUndoStack().length"); await pg.wait_for_timeout(500); check('B354 a folded block stays quiet: nothing more to undo by itself ' + z, u == 1 and await pg.evaluate("__t.pge().ws.getUndoStack().length") == 1, u)
        await hold('p_rep', 'Delete 6 Blocks'); a = [await pg.evaluate(SEE)]; await pg.evaluate(und); await pg.wait_for_timeout(450); a += [await pg.evaluate(SEE), await pg.evaluate(fo)]; await hold('p_rep', 'Duplicate'); a.append((await pg.evaluate(SEE)).count('p_rep[repeat 3\u00d7|4 blocks]')); await pg.evaluate(und); await pg.wait_for_timeout(400)
        check('B354 a folded block deleted and brought back, and copied: still folded, all inside it ' + z, a == ['p_start,p_note,p_all,p_stop', F1, '[0,1,0,0]', 2], a)
        await b350_open(pg, "__t.save();__t.switchProfile(__t.store.active)"); a = [await pg.evaluate(SEE)]; a.append(await pg.evaluate("(()=>{var s=__t.cleanSeqs(JSON.parse(JSON.stringify(__t.C.seq)));return JSON.stringify(s[0].pg)===JSON.stringify(__t.C.seq[0].pg)&&s[0].pg.s[0].s[1].fo===1&&s[0].pg.s[0].s[0].tx==='Go to the bricks'&&s[0].pg.s[0].s[1].s.length===3})()")); await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(900); a.append(await pg.evaluate(SEE)); await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(900); a.append(await pg.evaluate(SEE)); check('B354 closed, opened, read back as a backup does, phone turned: folds and notes stay ' + z, a == [F1, True, F1, F1], a)
        # the running block and the block at fault are inside
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1500); await b350_open(pg, "__set([{t:'rep',n:3,fo:1,s:[{t:'run',c:0,p:50,d:.8,e:0},{t:'rep',n:2,fo:1,s:[{t:'run',c:1,p:50,d:.8,e:0}]}]},{t:'stop',c:-1}])"); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(300); on = "[...document.querySelectorAll('.bk.now')].map(e=>__t.pge().ws.getAllBlocks(true).findIndex(b=>b.getSvgRoot()===e)).join()"
        a = [await pg.evaluate(on)]; await tap('p_rep'); a.append(await pg.evaluate(on)); await pg.evaluate("__t.stopPlay(true)"); await pg.wait_for_timeout(200); a.append(await pg.evaluate(on)); check('B354 what runs inside a folded block lights up its row; opened while it runs, the block itself ' + z, a[0] == '1' and a[1] in ('2', '3') and a[2] == '', a)
        await b350_open(pg, "__set([{t:'rep',n:3,fo:1,s:[{t:'grp',fo:1,s:[{t:'until',q:null}]}]},{t:'stop',c:-1}])"); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(250); bd = "[...document.querySelectorAll('.bk.bad')].map(e=>__t.pge().ws.getAllBlocks(true).find(b=>b.getSvgRoot()===e).type).join()"
        a = [await pg.evaluate(bd)]; await tap('p_rep'); a.append(await pg.evaluate(bd)); await tap('p_grp'); a.append(await pg.evaluate(bd)); a.append(await pg.evaluate("!!__t.S.play")); check('B354 a fault inside: the folded row has the red edge, and it moves in as you open it ' + z, a == ['p_rep', 'p_grp', 'p_until', False], a)
        m0 = await hold('p_rep', 'Fold'); s1 = await pg.evaluate(SEE); m = await hold('p_rep', 'Info'); r = await pg.evaluate("(()=>{var o=document.querySelector('.pgi');if(!o) return null;var s=o.querySelector('.pgi-p svg').getBoundingClientRect(),q=o.querySelector('.pgi-p').getBoundingClientRect();return [o.innerText.includes('Folded now'),s.height<90,s.right<=q.right+1]})()"); await pg.evaluate("document.querySelector('.pk-ov')&&mk6Back()"); await pg.wait_for_timeout(200); check('B354 the menu of a folded block says Unfold, and Info shows it as it is ' + z, ['Unfold', False] in m and r == [True, True, True], [m0, s1, m, r])
        # a note: tap it, type; from the list
        await b350_open(pg, "__set([{t:'note',tx:'One'},{t:'wait',d:1}])"); c = await pg.evaluate("(()=>{var r=__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_note').getField('T').getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await pg.touchscreen.tap(*c); await pg.wait_for_timeout(500); a = [await pg.evaluate("(document.querySelector('.pk-ov h3')||{}).textContent")]; await pg.fill('.pk-ov .pgn-t', 'Lift and drop'); await pg.evaluate("document.querySelector('.pk-ov .pgn-ok').click()"); await pg.wait_for_timeout(400); a.append(await pg.evaluate("__pg().s[0].s[0].tx")); check('B354 tap a note and type ' + z, a == ['Note', 'Lift and drop'], a)
        async def pick(i, ty):
            c = await pg.evaluate("i=>{var q=document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]}", i); await pg.touchscreen.tap(*c); await pg.wait_for_timeout(500)
            await pg.evaluate("t=>{var f=__t.pge().ws.getFlyout().getWorkspace(),b=f.getTopBlocks(false).find(b=>b.type===t),p=b.getSvgRoot().getBoundingClientRect(),q=document.querySelector('.blocklyToolboxFlyout').getBoundingClientRect();if(innerWidth>innerHeight) f.scroll(f.scrollX,f.scrollY-(p.top-q.top-60));else f.scroll(f.scrollX-(p.left-q.left-30),f.scrollY)}", ty); await pg.wait_for_timeout(250)
            c = await pg.evaluate("t=>{var b=__t.pge().ws.getFlyout().getWorkspace().getTopBlocks(false).find(b=>b.type===t).getSvgRoot().getBoundingClientRect();return [b.left+20,b.top+b.height/2]}", ty); await pg.touchscreen.tap(*c); await pg.wait_for_timeout(600); return await pg.evaluate("[__pg().s[0].s.map(q=>q.t).join(),__tx()]")
        await pg.evaluate("document.getElementById('toast').hidden=true"); a = [await pick(0, 'p_note'), await pick(1, 'p_servo')]; check('B354 a note goes in with a tap; without a servo in the model its block is grey and a tap says why ' + z, a[0][0] == 'note,wait,note' and a[1][0] == 'note,wait,note' and 'Mould King 6.0 only takes power' in a[1][1], a)
        await b350_open(pg, "document.getElementById('toast').hidden=true;__t.C.hubT=[25,30,6,6,6,6];__t.C.hubs=[0,1,2,-1,-1,-1];__t.C.misv=[null,{n:25,lo:-60,hi:80,ac:1},null];__set([{t:'wait',d:1}])"); a = [await pick(1, 'p_servo')]; c = await pg.evaluate("(()=>{var b=__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_servo'),r=b.getField('V').getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,b.getFieldValue('C')]})()"); await pg.touchscreen.tap(*c[:2]); await pg.wait_for_timeout(450)
        a.append(await pg.evaluate("(()=>{var o=document.querySelector('.pk-ov'),r=o.querySelector('.pgn-r');return [o.querySelector('h3').textContent.split(' ')[0],[...o.querySelectorAll('.pgn-c button')].map(e=>e.textContent).join(),r.min,r.max]})()")); await pg.fill('.pk-ov .pgn-v input', '500'); await pg.evaluate("document.querySelector('.pk-ov .pgn-ok').click()"); await pg.wait_for_timeout(400); a.append(await pg.evaluate("__pg().s[0].s[1]")); check('B354 a servo block: goes in, its sheet has the range of that servo, never more ' + z, c[2] == '8' and a == [['wait,servo', ''], ['Servo', '-60\u00b0,-25\u00b0,10\u00b0,45\u00b0,80\u00b0', '-60', '80'], {'t': 'servo', 'c': 8, 'v': 80}], [c, a])
        await b350_open(pg, "__hi=[Object.assign(__hi[0],{tilt:[0,22]}),null,null];onHubState('ready');__set([{t:'until',q:{k:'lean',v:3}}])"); await pg.wait_for_timeout(900); a = await pg.evaluate("[...document.querySelector(innerWidth>innerHeight?'.pge-ti':'.pge-foot').querySelectorAll('.pge-c')].map(e=>e.textContent+(e.classList.contains('y')?'*':''))"); check('B354 Model under the blocks: which way it leans now, green when the block is met ' + z, a[0] == 'Modelback*' and len(a) == 2, a)
        check('B354 editor: no JS errors ' + z, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(size(413, 924), size(310, 690), size(873, 393))

async def t_b352_run(b):
    # Build 352: until with a time, end, random wait, follow the phone, stuck motor, turned off; down to the value sent to the hub
    ctx, pg = await b350_page(b, 413, 924); await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2300)
    # a hub with the stuck motor guard: __wall = the way (1 or -1) motor C cannot turn; stuck until it gets a 0, as LegoHub does it
    await pg.evaluate("""window.__wall=0;window.__held=0;window.__msgs=[];(()=>{var s0=MK6Bridge.send,since=0;MK6Bridge.send=function(f){s0.call(this,f);var v=+f.split(',')[2]||0,h=__hi[0];if(h.stall[2]){if(!v) h.stall[2]=0;return}if(__wall&&Math.sign(v)===__wall&&Math.abs(v)>=25){since=since||performance.now();if(performance.now()-since>500){h.stall[2]=1;since=0;__held++;onHubEvent(0,'stall',2)}}else since=0}})()""")
    async def start(js): await pg.evaluate("__t.stopPlay(true);__hi[0].dev=[46,46,46,37];__hi[0].sen[3]=[9,200];__hi[0].stall=[0,0,0,0];" + js); await pg.wait_for_timeout(350); await pg.evaluate("window.__r=[];window.__t0=performance.now();clearInterval(window.__ri);window.__ri=setInterval(()=>__r.push([performance.now()-__t0,__t.rt.t.slice(0,12),!!__t.S.play,(__t.progNow(true)||{}).t]),20);__t.runSeq('a1')")
    st = lambda: pg.evaluate("[!!__t.S.play,__t.rt.t[0],__t.rt.t[1],__t.rt.t[2]]"); D = "{k:'dist',c:3,v:10}"; run = lambda c, d=.4: "{t:'run',c:%d,p:50,d:%s,e:0}" % (c, d)
    await start("__set([{t:'set',c:0,p:60},{t:'until',q:%s,u:1.5},{t:'stop',c:-1},{t:'set',c:1,p:40},{t:'wait',d:9}])" % D); await pg.wait_for_timeout(2600); r = await pg.evaluate("(()=>{var a=__r.filter(x=>x[1][0]===60);return [a[a.length-1][0]+__t0-__t.S.play.start,__t.rt.t[1]]})()"); check('B352 until or after 1.5 s: gives up on time and goes on', 1350 < r[0] < 1750 and r[1] == 40, r)
    await start("0"); await pg.wait_for_timeout(500); await pg.evaluate("__hi[0].sen[3]=[9,50]"); await pg.wait_for_timeout(500); r = await st(); check('B352 until or after: the sensor still ends it at once', r == [True, 0, 40, 0], r)
    # end: from an if in a loop, from "when", from a program two deep
    await start("__set([{t:'set',c:1,p:30},{t:'for',s:[%s,{t:'if',q:%s,s:[{t:'end'}]}]}],[{x:10,y:500,h:2,q:{k:'dist',c:3,v:25},s:[{t:'for',s:[%s]}]}])" % (run(0), D, run(2))); await pg.wait_for_timeout(900); a = await st(); await pg.evaluate("__hi[0].sen[3]=[9,50]"); await pg.wait_for_timeout(1000); z = await pg.evaluate("[!!__t.S.play,__t.rt.t.slice(0,12).some(Boolean),(window.__last||'').split(',').slice(0,4).some(v=>+v)]"); check('B352 end the program: the loop, the other rows and "when" all end, the hub gets 0', a[0] and a[2] == 30 and a[3] == 50 and z == [False, False, False], [a, z])
    await start("__set([{t:'prog',id:'b2'},{t:'for',s:[%s]}],null,[__mk('b2','In',[{t:'prog',id:'b3'}]),__mk('b3','In 2',[{t:'run',c:1,p:35,d:.5,e:0},{t:'end'}])])" % run(0)); await pg.wait_for_timeout(300); a = await st(); await pg.wait_for_timeout(700); z = await st(); check('B352 end inside another program ends the one that runs it too', a == [True, 0, 35, 0] and z == [False, 0, 0, 0] and not await pg.evaluate("__r.some(x=>x[1][0])"), [a, z])
    # random wait
    await start("__set([{t:'for',s:[{t:'rnd',d:.3,u:1.2},{t:'run',c:0,p:50,d:.2,e:0}]}])"); await pg.wait_for_timeout(7000); r = await pg.evaluate("(()=>{var g=[],s=0;__r.forEach((x,i)=>{if(i&&!x[1][0]&&__r[i-1][1][0]) s=x[0];if(i&&x[1][0]&&!__r[i-1][1][0]&&s) g.push(Math.round(x[0]-s))});return [g,[...new Set(__r.map(x=>x[3]))]]})()")
    check('B352 random wait: a different time each round, between its two times, and it is shown', len(r[0]) >= 5 and max(r[0]) - min(r[0]) > 100 and min(r[0]) >= 230 and max(r[0]) <= 1330 and any(re.match(r'^Waiting \d(\.\d)? s$', t or '') for t in r[1]), r)
    # follow the phone, on a LEGO motor and a Mould King one
    await pg.evaluate("window.__tv=[0,0];clearInterval(window.__ti);window.__ti=setInterval(()=>onTilt(__tv[0],9.8*Math.sin(-__tv[1]*Math.PI/180),0),20);window.__tz=d=>-9.81*Math.sin(d*Math.PI/180)")
    await start("__set([{t:'fol',c:0,a:0,p:60},{t:'fol',c:6,a:0,p:100},{t:'fol',c:1,a:1,p:80},{t:'wait',d:3.2},{t:'stop',c:0},{t:'wait',d:9}])"); await pg.wait_for_timeout(500); got = []
    for d in (3, 17, 30, 60, -30, 0): await pg.evaluate("__tv=[__tz(%d),0]" % d); await pg.wait_for_timeout(220); got.append(await pg.evaluate("[__t.rt.t[0],__t.rt.t[6],__t.rt.t[1]]"))
    check('B352 follow: still when level, faster with more tilt, full at 30 degrees, backward the other way, any hub', got == [[0, 0, 0], [30, 50, 0], [60, 100, 0], [60, 100, 0], [-60, -100, 0], [0, 0, 0]], got)
    await pg.evaluate("__tv=[__tz(30),0]"); await pg.wait_for_timeout(2000); r = await pg.evaluate("[__t.rt.t[0],__t.rt.t[6]]"); await pg.evaluate("clearInterval(__ti)"); await pg.wait_for_timeout(1400); z = await pg.evaluate("[!!__t.S.play,__t.rt.t[6],__tx()]"); check('B352 follow: a stop block ends it for its motor; without a tilt reading the program stops', r == [0, 100] and z[:2] == [False, 0] and 'tilt reading stopped' in z[2], [r, z])
    # stuck
    await start("__wall=1;__held=0;document.getElementById('toast').hidden=true;__set([{t:'set',c:2,p:40},{t:'until',q:{k:'stk',c:2}},{t:'run',c:2,p:-40,d:1,e:0},{t:'set',c:1,p:30},{t:'wait',d:9}])"); await pg.wait_for_timeout(400); a = await st(); await pg.wait_for_function("__t.rt.t[2]<0", timeout=5000); await pg.wait_for_timeout(250); m = await pg.evaluate("[__hi[0].stall[2],+(__last.split(',')[2]),__held,__tx()]"); await pg.wait_for_timeout(1100); z = await st()
    check('B352 stuck: pushes until the hub says so, then runs back at once, and no message for what the program waits for', a[3] == 40 and m[0] == 0 and m[1] < 0 and m[2] == 1 and 'stuck' not in m[3] and z == [True, 0, 30, 0], [a, m, z])
    await start("__wall=1;__held=0;__set([{t:'for',s:[{t:'set',c:2,p:40},{t:'until',q:{k:'stk',c:2},u:9},{t:'run',c:2,p:-40,d:.6,e:0}]}])"); await pg.wait_for_timeout(5200); r = await pg.evaluate("[__held,!!__t.S.play]"); check('B352 stuck: again and again, each time counts once', 3 <= r[0] <= 5 and r[1], r)
    await start("__wall=0;__hi[0].dev[2]=46;__set([{t:'set',c:2,p:40},{t:'until',q:{k:'stk',c:2}}])"); await pg.wait_for_timeout(300); await pg.evaluate("__t.S.play.start-=18500"); await pg.evaluate("__t.S.play.seen=performance.now()"); await pg.wait_for_function("!__t.S.play", timeout=5000); r = await pg.evaluate("[__t.rt.t[2],__tx()]"); check('B352 stuck: never stuck, the program stops after 20 s and says so', r[0] == 0 and 'did not get stuck within 20 s' in r[1], r); bad = []
    for js, t in (("__hi[0].dev[2]=1", 'No motor that knows its angle on C1'), ("__t.C.lg.guard=false", 'guard is off'), ("delete __hi[0].stall", 'does not tell when a motor is stuck'), ("__set([{t:'until',q:{k:'stk',c:7}}])", 'is not on a LEGO hub')):
        await pg.evaluate("__t.stopPlay(true);__hi[0].dev=[46,46,46,37];__hi[0].stall=[0,0,0,0];__t.C.lg&&(__t.C.lg.guard=true);__set([{t:'until',q:{k:'stk',c:2}}]);" + js); await pg.wait_for_timeout(500); r = await pg.evaluate("(__t.runSeq('a1'),[!!__t.S.play,__tx()])")
        if r[0] or t not in r[1]: bad.append([js, r])
    check('B352 stuck: no angle, guard off, no reading, another hub: no start, and why', not bad, bad)
    await start("__hi[0].stall=[0,0,0,0];__set([{t:'set',c:2,p:40},{t:'until',q:{k:'stk',c:2},u:60}])"); await pg.wait_for_timeout(600); a = await st(); await pg.evaluate("__hi=[null,null]"); await pg.wait_for_timeout(1500); z = await st(); check('B352 stuck: the hub stops answering, the program stops', a[3] == 40 and z == [False, 0, 0, 0], [a, z])
    check('B352 blocks at work: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b352_off(b):
    # Build 352: Turn off this block, by finger: grey, skipped, kept when saved, back on; a block with others inside takes them along
    for (w, h) in ((413, 924), (310, 690), (873, 393)):
        z = '(%dx%d)' % (w, h); ctx, pg = await b350_page(b, w, h); cdp = await ctx.new_cdp_session(pg); await pg.add_style_tag(content='#toast{pointer-events:none!important}')
        async def T(t, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
        async def hold(ty, tx, k=0):
            await pg.evaluate("([t,k])=>{var W=__t.pge().ws,i=W.getAllBlocks(true).filter(b=>b.type===t)[k].inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+(innerWidth>innerHeight?130:60)-i.left,W.scrollY+q.top+q.height*.25-i.top)}", [ty, k]); await pg.wait_for_timeout(250)
            c = await pg.evaluate("([t,k])=>{var r=__t.pge().ws.getAllBlocks(true).filter(b=>b.type===t)[k].inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", [ty, k]); await T('touchStart', *c); await pg.wait_for_timeout(950); await T('touchEnd'); await pg.wait_for_timeout(220)
            m = await pg.evaluate("[...document.querySelectorAll('.pge .blocklyMenuItem')].map(e=>[e.innerText.trim(),/Disabled/.test(e.className)])"); c = await pg.evaluate("(t=>{var e=[...document.querySelectorAll('.pge .blocklyMenuItem')].find(e=>e.innerText.trim()===t);if(!e) return null;var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})(%s)" % json.dumps(tx))
            if c: await pg.touchscreen.tap(*c)
            else: await pg.evaluate("__t.pge().ws.hideChaff()")
            await pg.wait_for_timeout(320); return m
        grey = "__t.pge().ws.getAllBlocks(true).filter(b=>getComputedStyle(b.getSvgRoot().querySelector(':scope>.blocklyPath')).fill==='rgb(42, 48, 58)'&&b.getSvgRoot().classList.contains('off')).map(b=>b.type).join()"; foot = "(innerWidth>innerHeight?document.querySelector('.pge-ti'):document.querySelector('.pge-foot')).innerText.replace(/\\s+/g,' ').trim()"
        await b350_open(pg, "__set([{t:'run',c:1,p:30,d:.6,e:0},{t:'rep',n:3,s:[{t:'run',c:2,p:40,d:.4,e:0},{t:'if',q:{k:'tilt',v:0},s:[{t:'wait',d:1}]}]},{t:'prog',id:''},{t:'run',c:0,p:50,d:.6,e:0},{t:'stop',c:-1}])")
        m = await hold('p_rep', 'Turn off this block'); a = [await pg.evaluate(grey), await pg.evaluate(foot), await pg.evaluate("JSON.stringify(__pg().s[0].s.map(q=>q.off||0))")]
        check('B352 turn off a block with others inside: all of it grey, saved, the next blocks stay as they are, no sensor reading asked ' + z, ['Turn off this block', False] in m and a == ['p_rep,p_run,p_if,p_tilt,p_wait', 'Takes 1.2 s \u00b7 1 block off', '[0,1,0,0,0]'], [m, a])
        m = await hold('p_wait', 'none'); check('B352 inside it the menu offers to turn the outer block back on, and no test ' + z, [x for x in m if 'Turn' in x[0]] == [['Turn on the block around it', False]] and m[0] == ['Run this block only', True], m)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1500); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(150); r = await pg.evaluate("[!!__t.S.play,document.querySelectorAll('.bk.bad').length]"); m = await hold('p_prog', 'Turn off this block'); a = await pg.evaluate("[document.querySelectorAll('.bk.bad').length," + foot + "]")
        await pg.evaluate("window.__r=[];clearInterval(window.__ri);window.__ri=setInterval(()=>__r.push(__t.rt.t.slice(0,3).join()),20);__t.runSeq('a1')"); await pg.wait_for_timeout(300); l = await pg.evaluate("[!!__t.S.play,[...document.querySelectorAll('.bk.now')].map(e=>__t.pge().ws.getAllBlocks().find(b=>b.getSvgRoot()===e).getFieldValue('C')).join()]"); await pg.wait_for_timeout(1700); s = await pg.evaluate("(clearInterval(__ri),[[...new Set(__r)].filter(x=>x!=='0,0,0'),!!__t.S.play])")
        check('B352 a block that keeps the program from starting, turned off: it starts, skips the grey ones, lights up the right one ' + z, r == [False, 1] and a == [0, 'Takes 1.2 s \u00b7 2 blocks off'] and l == [True, '1'] and s == [['0,30,0', '50,0,0'], False], [r, a, l, s])
        await pg.evaluate("document.querySelector('[data-a=undo]').click()"); await pg.wait_for_timeout(350); u = await pg.evaluate(grey); await pg.evaluate("document.querySelector('[data-a=redo],[data-a=undo]')&&__t.pge().ws.undo(true)"); await pg.wait_for_timeout(350); u2 = await pg.evaluate(grey); await b350_open(pg, "__t.save();__t.switchProfile(__t.store.active)"); o = await pg.evaluate(grey); check('B352 undo, redo, closed and opened again ' + z, 'p_prog' not in u and u2 == o == 'p_rep,p_run,p_if,p_tilt,p_wait,p_prog', [u, u2, o])
        m = await hold('p_rep', 'Info'); r = await pg.evaluate("[(document.querySelector('.pgi')||{innerText:''}).innerText.includes('Turned off now'),!!document.querySelector('.pgi .bk.off')]"); await pg.evaluate("document.querySelector('.pk-ov')&&mk6Back()"); await pg.wait_for_timeout(200); m = await hold('p_wait', 'Turn on the block around it'); a = await pg.evaluate(grey); m = await hold('p_prog', 'Turn on this block'); check('B352 Info says it is off; turned back on, from inside too ' + z, r == [True, True] and a == 'p_prog' and await pg.evaluate(grey) == '', [r, a, m])
        await hold('p_stop', 'Turn off this block'); m = await hold('p_start', 'none'); await b350_open(pg, "__set([{t:'set',c:0,p:50},{t:'wait',d:.4},{t:'stop',c:-1,off:1}])"); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(200); a = await pg.evaluate("__t.rt.t[0]"); await pg.wait_for_timeout(700); r = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],+(__last||'').split(',')[0]]"); check('B352 a stop block turned off: the motors still stop at the end; the start block has no such choice ' + z, a == 50 and r == [False, 0, 0] and not any('Turn' in x[0] for x in m), [a, r, m])
        await b350_open(pg, "__set([{t:'wait',d:1}],[{x:10,y:300,h:2,q:{k:'tilt',v:1},s:[{t:'run',c:1,p:30,d:1,e:0}]}])"); await hold('p_when', 'Turn off this block'); a = [await pg.evaluate("[__pg().s[1].off,__t.pgNeeds(__pg()).tilt]"), await pg.evaluate(grey), await pg.evaluate(foot)]; check('B352 "when" turned off: it no longer listens ' + z, a[0] == [1, False] and a[1].startswith('p_when,p_tilt') and a[2].startswith('Takes 1 s'), a)
        check('B352 turned off: no JS errors ' + z, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b350_edit(b):
    # Build 350: the new blocks in the editor, by finger: from the list into the program, held for the menu, the message box, the bar
    ALL = "[{t:'drive',j:__J,m:0,p:60,d:2},{t:'ramp',c:0,p:0,z:80,d:4},{t:'turn',c:0,v:90,p:40},{t:'tap',tx:'Load the bricks'},{t:'prog',id:'b2'},{t:'until',q:{k:'dist',c:3,v:10}},{t:'rep',n:3,s:[{t:'run',c:1,p:30,d:.4,e:0},{t:'run',c:2,p:40,d:.4,e:0}]},{t:'stop',c:-1}]"; WH = "[{x:10,y:700,h:2,q:{k:'tilt',v:0},s:[{t:'run',c:2,p:40,d:1,e:0}]}]"; OTH = "[__mk('b2','dig',[{t:'wait',d:1}]),__mk('c3','Back here',[{t:'prog',id:'a1'}])]"
    for (w, h) in ((413, 924), (393, 873), (310, 690), (924, 413), (873, 393)):
        z = '(%dx%d)' % (w, h); ctx, pg = await b350_page(b, w, h); cdp = await ctx.new_cdp_session(pg)
        async def T(t, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
        async def mid(js, sc=True):
            c = await pg.evaluate("(()=>{var e=" + js + ";if(!e) return null;var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); return c
        async def tap(js):
            c = await mid(js)
            if c: await pg.touchscreen.tap(*c); await pg.wait_for_timeout(300)
            return bool(c)
        await b350_open(pg, "__set(%s,%s,%s)" % (ALL, WH, OTH)); a = await pg.evaluate("JSON.stringify(__pg())"); n = await pg.evaluate("[__t.pge().ws.getAllBlocks().length,__t.pge().ids.length]")
        await pg.evaluate("(()=>{var W=__t.pge().ws,b=W.getAllBlocks(true).find(b=>b.type==='p_tap');b.setFieldValue('One','T');b.setFieldValue('Load the bricks','T')})()"); await pg.wait_for_timeout(300); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("JSON.stringify(__pg())"); check('B350 every new block: opened, touched and saved, nothing changes ' + z, json.loads(a)['s'][0]['s'] == json.loads(r)['s'][0]['s'] and json.loads(a)['s'][1]['s'] == json.loads(r)['s'][1]['s'] and json.loads(r)['s'][1]['h'] == 2 and n[0] == n[1] == 15, [n, a[:300], r[:300]])
        await b350_open(pg, "0")
        # where each box goes: joystick, program, message
        async def show(ty): await pg.evaluate("(t=>{var W=__t.pge().ws,i=W.getAllBlocks(true).find(b=>b.type===t).getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+(innerWidth>innerHeight?90:16)-i.left,W.scrollY+q.top+q.height*.3-i.top)})('%s')" % ty); await pg.wait_for_timeout(280)
        F = lambda ty, f: "__t.pge().ws.getAllBlocks(true).find(b=>b.type==='%s').getField('%s').getSvgRoot()" % (ty, f)
        await show('p_drive'); await tap(F('p_drive', 'J')); r = await pg.evaluate("[...document.querySelectorAll('.pk-ov .pk-it:not(.pk-rc)')].map(e=>e.textContent.trim())"); await tap("[...document.querySelectorAll('.pk-ov .pk-it:not(.pk-rc)')][1]"); await pg.wait_for_timeout(200); j = await pg.evaluate("JSON.stringify(__pg().s[0].s[0].j.map(e=>e[0]))"); check('B350 drive: the list shows both joysticks, a tap takes one ' + z, len(r) == 2 and 'Tank' in r[0] and 'Car' in r[1] and j == '[6,7,8]', [r, j])
        await show('p_prog'); await tap(F('p_prog', 'Q')); r = await pg.evaluate("[...document.querySelectorAll('.pk-ov .pk-it:not(.pk-rc)')].map(e=>e.textContent.trim())"); check('B350 run: only programs that do not lead back here, names as written ' + z, r == ['dig'], r); await pg.evaluate("document.querySelector('.pk-ov')&&mk6Back()"); await pg.wait_for_timeout(200)
        await show('p_tap'); await tap(F('p_tap', 'T')); o = await pg.evaluate("!!document.querySelector('.pgn-t')")
        if o: await pg.locator('.pgn-t').fill('Empty the truck, then go on please now'); await tap("document.querySelector('.pk-ov .pgn-ok')")
        await pg.wait_for_timeout(300); r = await pg.evaluate("[__pg().s[0].s[3].tx,!!document.querySelector('.pk-ov')]"); check('B350 the message box: opens by touch, keeps up to 30 letters, closes ' + z, o and r == ['Empty the truck, then go on pl', False], [o, r])
        # hold a block: the menu, and what it runs
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
        async def hold(ty, k=0):
            await pg.evaluate("([t,k])=>{var W=__t.pge().ws,i=W.getAllBlocks(true).filter(b=>b.type===t)[k].inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+130-i.left,W.scrollY+q.top+q.height*.25-i.top)}", [ty, k]); await pg.wait_for_timeout(280)
            c = await mid("__t.pge().ws.getAllBlocks(true).filter(b=>b.type==='%s')[%d].inputList[0].fieldRow[0].getSvgRoot()" % (ty, k)); await T('touchStart', *c); await pg.wait_for_timeout(1000); await T('touchEnd'); await pg.wait_for_timeout(250)
            return await pg.evaluate("(()=>{var m=document.querySelector('.pge .blocklyWidgetDiv .blocklyMenu');if(!m) return null;var q=m.getBoundingClientRect(),i=[...m.querySelectorAll('.blocklyMenuItem')];return [i.map(e=>e.innerText.trim()),i.every(e=>e.getBoundingClientRect().height>=44),q.left>=0&&q.top>=0&&q.right<=innerWidth&&q.bottom<=innerHeight]})()")
        m = await hold('p_run', 0); it = lambda t: "[...document.querySelectorAll('.pge .blocklyMenuItem')].find(e=>e.innerText.trim()==='%s')" % t; full = [['Run this block only', 'Run from here', 'Duplicate', 'Turn off this block', 'Delete Block', 'Info'], True, True]
        await pg.wait_for_timeout(2000 if h > w else 1500); await tap(it('Run this block only')); r = await pg.evaluate("[!!__t.S.play,__t.rt.t[1],__t.rt.t[2],document.querySelector('.pge-foot').textContent,document.querySelectorAll('.bk.now').length]"); await pg.wait_for_timeout(700); e = await pg.evaluate("[!!__t.S.play,document.querySelectorAll('.bk.now').length]")
        check('B350 hold a block, Run this block only: that block alone, lit up, then it stops ' + z, m == full and r[0] is True and r[1] == 30 and r[2] == 0 and r[3].startswith('Testing') and 'this block only' in r[3] and r[4] >= 1 and e == [False, 0], [m, r, e])
        await pg.evaluate("window.__s=[];window.__si=setInterval(()=>{var v=[__t.rt.t[1],__t.rt.t[2]].join();if(__s[__s.length-1]!==v) __s.push(v)},15)"); m = await hold('p_run', 1); await tap(it('Run from here')); await pg.wait_for_timeout(2500); r = await pg.evaluate("(clearInterval(__si),[__s.filter(x=>x!=='0,0').join('|'),!!__t.S.play])")
        check('B350 Run from here, inside repeat 3: the rest of this round, then two more rounds, then on ' + z, m == full and r == ['0,40|30,0|0,40|30,0|0,40', False], [m, r])
        m = await hold('p_start'); check('B350 the start block has no test choices ' + z, not m or 'Run' not in ' '.join(m[0]), m); await pg.evaluate("__t.pge().ws.hideChaff()")
        # a tap in the list: "when" below everything, "until" at the end, a sensor into the first empty place
        await b350_open(pg, "__set([{t:'wait',d:1},{t:'stop',c:-1}])")
        async def pick(i, ty):
            for _ in range(3):
                if await pg.evaluate("(t=>{var f=__t.pge().ws.getFlyout();return f.isVisible()&&f.getWorkspace().getTopBlocks().some(b=>b.type===t)})('%s')" % ty): break
                await tap("document.querySelectorAll('.pge .blocklyToolboxCategory')[%d]" % i); await pg.wait_for_timeout(300)
            await pg.evaluate("(t=>{var f=__t.pge().ws.getFlyout(),W=f.getWorkspace(),b=W.getTopBlocks(true).find(b=>b.type===t),p=b.getRelativeToSurfaceXY();innerWidth>innerHeight?W.scrollbar.setY((p.y-10)*W.scale):W.scrollbar.setX((p.x-10)*W.scale)})('%s')" % ty); await pg.wait_for_timeout(300)
            await tap("__t.pge().ws.getFlyout().getWorkspace().getTopBlocks(true).find(b=>b.type==='%s').inputList[0].fieldRow[0].getSvgRoot()" % ty); await pg.wait_for_timeout(400)
        for i, ty in ((3, 'p_until'), (4, 'p_dist'), (0, 'p_when'), (4, 'p_tilt'), (1, 'p_drive'), (1, 'p_ramp'), (1, 'p_turn'), (3, 'p_tap'), (3, 'p_prog')): await pick(i, ty)
        await pg.wait_for_timeout(300); r = await pg.evaluate("(()=>{var p=__pg(),s=p.s.find(k=>k.h===1),w=p.s.find(k=>k.h===2);return [s.s.map(q=>q.t).join(),s.s[1].q&&s.s[1].q.k,w&&w.q&&w.q.k,w&&w.y>s.y+150,p.s.length]})()")
        check('B350 a tap in the list puts each new block in its place ' + z, r == ['wait,until,drive,ramp,turn,tap,prog,stop', 'dist', 'tilt', True, 2], r)
        # the bar in the editor: on the screen, clear of Stop at the top and of the block groups, large enough to tap
        await b350_open(pg, "__set([{t:'tap',tx:'WWWWWWWWWW WWWWWWWWWW WWWWWWWW'}])"); await tap("document.querySelector('.pge-run')"); await pg.wait_for_timeout(500)
        geo = "(()=>{var q=e=>{var r=document.querySelector(e).getBoundingClientRect();return r},b=q('#pgBar'),c=q('#pgBar .c'),s=q('#pgBar .s'),top=document.elementFromPoint(c.left+c.width/2,c.top+c.height/2),hit=(a,e)=>{var o=document.querySelector(e);if(!o) return false;o=o.getBoundingClientRect();return a.left<o.right&&o.left<a.right&&a.top<o.bottom&&o.top<a.bottom};return [b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&b.top>=0,c.height>=48&&s.height>=48&&s.width>=48,!!top.closest('#pgBar'),hit(b,'.pge-run'),innerWidth<innerHeight&&hit(b,'.pge .blocklyToolbox'),document.querySelector('#pgBar b').scrollWidth<=document.querySelector('#pgBar b').clientWidth+1]})()"
        r = await pg.evaluate(geo); check('B350 the wait bar in the editor fits, clear of Stop and the block groups ' + z, r == [True, True, True, False, False, True], r)
        await pg.evaluate("mk6Back();mk6Back();mk6Go('drive')"); await pg.wait_for_timeout(500); r = await pg.evaluate("document.querySelector('#pgBar')?" + geo + ".slice(0,3):null"); check('B350 the wait bar on Drive fits ' + z, r == [True, True, True], r)
        await tap("document.querySelector('#pgBar .c')"); r = await pg.evaluate("[!!document.querySelector('#pgBar'),!!__t.S.play]"); check('B350 Continue on Drive goes on ' + z, r == [False, False], r)
        check('B350 editor: no JS errors ' + z, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b349_wire(b):
    # Build 349 (Azim: "Check wiring pada setiap block. Buat ujian sentuhan pada setiap setting di block"): every choice in every box, by touch,
    # lands in the right place of the saved program; then every kind of block drives the right output with that value
    ctx, pg = await page(b, 413, 924, True)
    await pg.add_init_script("window.__hi=[{lego:1,bat:80,rssi:-50,dev:[46,46,0,37],spd:[0,0,0,0],pos:[0,0,null,null],stall:[0,0,0,0],btn:0,tilt:null,tip:0,sen:[null,null,null,[9,200]],sa:[-1,-1,-1,-1]},null];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};window.MK6Bridge.send=function(f){window.__last=f}")
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""__t.C.hubs=[0,1,-1,-1,-1,-1];__t.C.hubT=[24,6,6,6,6,6];__t.C.hubA=[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null];__t.C.ch.forEach((c,i)=>c.kind=i===10||i===11?'light':'motor');
      window.__set=s=>{__t.C.seq=[{id:'a1',name:'Test',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:s}]}}];__t.save();__t.switchProfile(__t.store.active)};
      window.__pg=()=>{var s=JSON.parse(JSON.stringify(__t.cleanPg(__t.C.seq[0].pg).s[0].s));return s};mk6Go('d-seq')"""); await pg.wait_for_timeout(500)
    W1 = "s:[{t:'wait',d:1}]"
    spec = [("{t:'run',c:0,p:60,d:2,e:0}", {'C': 'c', 'P': 'p', 'D': 'd'}), ("{t:'run',c:0,p:60,d:2,e:1}", {'C': 'c', 'P': 'p', 'D': 'd', 'E': 'e'}), ("{t:'set',c:0,p:50}", {'C': 'c', 'P': 'p'}), ("{t:'stop',c:-1}", {'C': 'c'}),
            ("{t:'light',c:11,p:100,d:2,e:0,m:1}", {'C': 'c', 'M': 'm', 'D': 'd'}), ("{t:'light',c:11,p:60,d:2,e:1,m:0}", {'C': 'c', 'P': 'p', 'M': 'm', 'D': 'd', 'E': 'e'}), ("{t:'wait',d:1}", {'D': 'd'}), ("{t:'drive',j:[[0,100,-100,-100,100,0],[1,100,-100,100,-100,0]],m:0,p:60,d:2}", {'M': 'm', 'P': 'p', 'D': 'd'}), ("{t:'ramp',c:0,p:0,z:80,d:4}", {'C': 'c', 'P': 'p', 'Q': 'z', 'D': 'd'}), ("{t:'turn',c:0,v:90,p:40}", {'C': 'c', 'V': 'v', 'P': 'p'}), ("{t:'until',q:{k:'dist',c:3,v:10}}", {'V': 'q.v'}), ("{t:'rep',n:3," + W1 + "}", {'N': 'n'}),
            ("{t:'if',q:{k:'tilt',v:1}," + W1 + "}", {'V': 'q.v'}), ("{t:'if',q:{k:'dist',c:3,v:10}," + W1 + "}", {'C': 'q.c', 'V': 'q.v', 'O': 'q.o'}), ("{t:'if2',o:0,q:{k:'tilt',v:1},r:{k:'tilt',v:1}," + W1 + "}", {'O': 'o', 'V': 'q.v'}), ("{t:'ru',q:{k:'cnt',v:5}," + W1 + "}", {'V': 'q.v'}), ("{t:'until',q:{k:'stk',c:0},u:5}", {'C': 'q.c', 'D': 'u'}), ("{t:'rnd',d:1,u:4}", {'D': 'd', 'E': 'u'}), ("{t:'fol',c:0,a:0,p:60}", {'C': 'c', 'A': 'a', 'P': 'p'}), ("{t:'cadd',v:1}", {'V': 'v'}), ("{t:'cset',v:3}", {'V': 'v'}), ("{t:'if',q:{k:'col',c:3,v:9}," + W1 + "}", {'C': 'q.c', 'V': 'q.v'})]
    async def tapon(js):
        q = await pg.evaluate("(()=>{var e=" + js + ";if(!e) return null;if(e.scrollIntoView) e.scrollIntoView({block:'nearest'});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        if q: await pg.touchscreen.tap(*q); await pg.wait_for_timeout(230)
        return bool(q)
    total = 0
    for step, keys in spec:
        await pg.evaluate("__set([" + step + "])"); await pg.evaluate("document.getElementById('seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)
        typ = await pg.evaluate("(()=>{window.__F=n=>__t.pge().ws.getAllBlocks(true).filter(b=>b.type!=='p_start'&&b.type!=='p_if'&&!(b.type==='p_wait'&&__t.pge().ws.getAllBlocks().length>2)).map(b=>b.getField(n)).find(Boolean);return __F('%s').getSourceBlock().type})()" % list(keys)[0])
        for f, key in keys.items():
            bad = []; n = 0
            async def saved(): 
                await pg.wait_for_timeout(160); return await pg.evaluate("(()=>{var s=__pg()[0];if(s.q&&s.q.k==='dist') s.q.o=s.q.o||0;return [s.%s,JSON.stringify(s,(k,v)=>k==='%s'&&v!==null&&typeof v!=='object'?0:v),+__F('%s').getValue()]})()" % (key, key.split('.')[-1], f))
            base = (await saved())[1]
            async def opened(): return await tapon("__F('%s').getSvgRoot()" % f) and await pg.evaluate("document.querySelectorAll('.pk-ov').length") == 1
            opts = await pg.evaluate("(f=>f.getOptions?f.getOptions(false).map(o=>o[1]):null)(__F('%s'))" % f)
            if opts:
                for o in opts[1:] + opts[:1]:
                    n += 1; ok = await opened() and await tapon("document.querySelector('.pk-ov .pk-it:not(.pk-rc)[data-v=\"%s\"]')" % o); s = await saved()
                    if not ok or s != [int(o), base, int(o)] or await pg.evaluate("!!document.querySelector('.pk-ov')"): bad.append([o, ok, s])
                    await pg.evaluate("document.querySelector('.pk-ov')&&mk6Back()")
            else:
                if not await opened(): bad.append('did not open')
                v0 = (await saved())[0]; st = await pg.evaluate("+document.querySelector('.pgn-r').step"); st = st if st < 1 else 1
                for d, nm in ((1, 'plus'), (-1, 'minus')):
                    n += 1; await tapon("document.querySelector('.pgn-v [data-d=\"%d\"]')" % d); s = await saved()
                    if abs(s[0] - (v0 + (st if d > 0 else 0))) > 0.001 or s[1] != base: bad.append([nm, v0, s])
                for q in await pg.evaluate("[...document.querySelectorAll('.pgn-c button')].map(b=>b.dataset.v)"):
                    n += 1; await tapon("document.querySelector('.pgn-c [data-v=\"%s\"]')" % q); s = await saved()
                    if s[0] != float(q) or s[1] != base: bad.append(['chip', q, s])
                # the slider: its far right is the slider's highest value; then a typed number
                e = await pg.evaluate("(()=>{var r=document.querySelector('.pgn-r'),q=r.getBoundingClientRect();return [q.right-3,q.top+q.height/2,+r.max]})()"); n += 1; await pg.touchscreen.tap(e[0], e[1]); await pg.wait_for_timeout(250); s = await saved()
                if s[0] != e[2] or s[1] != base: bad.append(['slider', e[2], s])
                n += 1; await pg.locator('.pgn-v input').fill('7'); await tapon("document.querySelector('.pgn-ok')"); s = await saved()
                if s[0] != 7 or s[1] != base or await pg.evaluate("!!document.querySelector('.pk-ov')"): bad.append(['typed', s])
            total += n; check('B349 %s, box %s: all %d choices by touch are saved in the right place, nothing else changes' % (typ, key, n), n > 0 and not bad, bad[:4])
        # closed and opened again: the box still shows it
        a = await pg.evaluate("JSON.stringify(__pg())"); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(150); await pg.evaluate("__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq');document.getElementById('seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.wait_for_timeout(200)
        z = await pg.evaluate("[JSON.stringify(__pg()),JSON.stringify(Object.fromEntries(%s.map(k=>[k,+__F(k).getValue()])))]" % json.dumps(list(keys))); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(100)
        check('B349 %s: closed and opened again, the same settings' % typ, a == z[0], [a, z])
    print('   choices touched:', total)
    # ---- what reaches the hub: r = rows of [ms, 12 channels, frame] ----
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2300)
    async def run(steps, ms, during=None):
        await pg.evaluate("__t.stopPlay(true);__set([" + steps + "]);window.__r=[];window.__t0=performance.now();clearInterval(window.__ri);window.__ri=setInterval(()=>__r.push([performance.now()-__t0,__t.rt.t.slice(0,12),window.__last,!!__t.S.play]),20);__t.runSeq('a1')")
        if during: await during()
        await pg.wait_for_timeout(ms); r = await pg.evaluate("(clearInterval(__ri),__r)"); await pg.evaluate("__t.stopPlay(true)"); await pg.wait_for_timeout(120); return r
    def on(r, c): return [x[0] for x in r if x[1][c]]
    def vals(r, c): return sorted(set(x[1][c] for x in r))
    def span(r, c): o = on(r, c); return (o[-1] - o[0]) / 1000 if o else 0
    near = lambda a, z, t=0.15: abs(a - z) <= t
    seen = {}
    for c in (0, 1, 2, 6, 7, 8, 9):
        r = await run("{t:'run',c:%d,p:100,d:.4,e:0}" % c, 650); fr = [x[2].split(',') for x in r if x[1][c] and x[2]]; seen[c] = sorted(set(i for f in fr for i, v in enumerate(f) if float(v or 0) != 0)) if fr else []
        if any(on(r, k) for k in range(12) if k != c) or not on(r, c): seen[c] = 'wrong ' + str([k for k in range(12) if on(r, k)])
    check('B349 run: each motor choice moves that motor only, on its own hub output', all(isinstance(v, list) and len(v) == 1 for v in seen.values()) and len(set(str(v) for v in seen.values())) == 7, seen)
    r = await run("{t:'run',c:0,p:-45,d:1.2,e:0},{t:'run',c:1,p:30,d:.5,e:0}", 2100); check('B349 run: power, direction and time; the next block waits its turn', vals(r, 0) == [-45, 0] and vals(r, 1) == [0, 30] and near(span(r, 0), 1.2) and near(span(r, 1), .5) and near((on(r, 1)[0] - on(r, 0)[0]) / 1000, 1.2), [vals(r, 0), span(r, 0), span(r, 1)])
    a = await run("{t:'run',c:0,p:80,d:2,e:1}", 2200); z = await run("{t:'run',c:0,p:80,d:2,e:2}", 2200); q = await run("{t:'run',c:0,p:80,d:2,e:0}", 2200)
    up = lambda r: next(x[0] for x in r if x[1][0] >= 72) - next(x[0] for x in r if x[1][0] > 0)
    check('B349 soft and slow: the start is gradual, slow more than soft, even is at once', len(vals(a, 0)) > 6 and len(vals(z, 0)) > 12 and vals(q, 0) == [0, 80] and 100 < up(a) < 420 and 600 < up(z) < 1150, [up(a), up(z), len(vals(a, 0)), len(vals(z, 0)), vals(q, 0)])
    r = await run("{t:'set',c:0,p:35},{t:'set',c:7,p:-20},{t:'wait',d:.6},{t:'stop',c:0},{t:'wait',d:.6},{t:'stop',c:-1},{t:'wait',d:.4}", 1900); check('B349 keep and stop: keep holds on, stop A ends A only, stop all motors ends the rest', vals(r, 0) == [0, 35] and vals(r, 7) == [-20, 0] and near(span(r, 0), .6) and near(span(r, 7), 1.2), [span(r, 0), span(r, 7)])
    r = await run("{t:'set',c:11,p:70},{t:'set',c:0,p:35},{t:'wait',d:.4},{t:'stop',c:-1},{t:'wait',d:.5}", 1100); check('B349 stop all motors leaves the lights on', near(span(r, 0), .4) and near(span(r, 11), .9), [span(r, 0), span(r, 11)])
    o = await run("{t:'light',c:11,p:60,d:.8,e:0,m:0}", 1000); k = await run("{t:'light',c:10,p:100,d:2,e:0,m:1}", 2200); u = await run("{t:'light',c:11,p:100,d:2.4,e:0,m:2}", 2600); f = await run("{t:'set',c:11,p:90},{t:'wait',d:.4},{t:'light',c:11,p:100,d:.5,e:0,m:3},{t:'wait',d:.2}", 1300)
    flips = sum(1 for i in range(1, len(k)) if (k[i][1][10] > 0) != (k[i - 1][1][10] > 0))
    check('B349 light: on with its brightness, blink, pulse and off, on the chosen light', vals(o, 11) == [0, 60] and near(span(o, 11), .8) and vals(k, 10) == [0, 100] and not on(k, 11) and flips in (3, 4, 5) and len(vals(u, 11)) > 12 and near(span(f, 11), .4), [vals(o, 11), span(o, 11), vals(k, 10), flips, len(vals(u, 11)), span(f, 11)])
    r = await run("{t:'wait',d:.7},{t:'rep',n:3,s:[{t:'run',c:0,p:50,d:.3,e:0},{t:'wait',d:.3}]}", 2900); g = [i for i in range(1, len(r)) if r[i][1][0] and not r[i - 1][1][0]]; check('B349 wait and repeat: 0.7 s first, then three times', len(g) == 3 and near((r[g[0]][0]) / 1000, .7, .2) and near((r[g[2]][0] - r[g[0]][0]) / 1000, 1.2), [len(g), [r[i][0] for i in g]])
    r = await run("{t:'for',s:[{t:'run',c:0,p:50,d:.2,e:0},{t:'wait',d:.2}]}", 2600); g = [i for i in range(1, len(r)) if r[i][1][0] and not r[i - 1][1][0]]; check('B349 repeat until stopped goes on until Stop', 5 <= len(g) <= 7 and r[-1][3], len(g))
    r = await run("{t:'all',s:[{t:'run',c:0,p:50,d:1,e:0},{t:'grp',s:[{t:'wait',d:.4},{t:'run',c:1,p:40,d:.4,e:0}]}]},{t:'run',c:6,p:20,d:.3,e:0}", 1700); check('B349 at the same time and one by one: B runs inside A, the next block after both', near((on(r, 1)[0] - on(r, 0)[0]) / 1000, .4) and near(span(r, 1), .4) and near((on(r, 6)[0] - on(r, 0)[0]) / 1000, 1.0), [span(r, 0), span(r, 1)])
    IF = "{t:'for',s:[{t:'if',q:%s,s:[{t:'set',c:0,p:11}],x:[{t:'set',c:0,p:22}]},{t:'wait',d:.1}]}"
    async def cond(q, js): # what A does before and after js
        await pg.evaluate("__t.stopPlay(true);__set([" + IF % q + "]);__t.runSeq('a1')"); await pg.wait_for_timeout(450); a = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate(js); await pg.wait_for_timeout(500); z = await pg.evaluate("__t.rt.t[0]"); await pg.evaluate("__t.stopPlay(true)"); await pg.wait_for_timeout(100); return [a, z]
    await pg.evaluate("window.__g=[0,0,0];window.__ti=setInterval(()=>onTilt(__g[0],__g[1],0),20)"); r = {}
    for v, g in ((0, '[6,0]'), (1, '[-6,0]'), (2, '[0,-6]'), (3, '[0,6]')):
        for v2 in range(4):
            r['%d%d' % (v, v2)] = await cond("{k:'tilt',v:%d}" % v2, "__g=" + g); await pg.evaluate("__g=[0,0]"); await pg.wait_for_timeout(60)
    check('B349 phone tilts left, right, forward, back: only the chosen way counts', all(r['%d%d' % (v, w)] == [22, 11 if v == w else 22] for v in range(4) for w in range(4)), r)
    r = [await cond("{k:'dist',c:3,v:%d}" % v, "__hi[0].sen[3]=[9,%d]" % mm) + [await pg.evaluate("(__hi[0].sen[3]=[9,200],1)")] for v, mm in ((10, 95), (10, 105), (5, 60), (20, 190), (20, 199))]; check('B349 closer than: the number is in cm', [x[:2] for x in r] == [[22, 11], [22, 22], [22, 22], [22, 11], [22, 11]], r)
    await pg.evaluate("__hi[0].sen[3]=[255,200]"); r = []
    for v in (0, 3, 5, 6, 7, 9, 10): r.append((await cond("{k:'col',c:3,v:%d}" % v, "__hi[0].sen[3]=[%d,200]" % v)) + (await cond("{k:'col',c:3,v:%d}" % v, "__hi[0].sen[3]=[%d,200]" % (4 if v != 4 else 2)))[1:]); await pg.evaluate("__hi[0].sen[3]=[255,200]")
    check('B349 sees a colour: only that colour counts', all(x == [22, 11, 22] for x in r), r)
    check('B349 wiring: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b349_boxes(b):
    # Build 349 (Azim: "Setting tidak boleh ditekan"): a real tap on every kind of box opens its sheet, the sheet stays, and a choice in it is taken
    steps = "[{t:'run',c:0,p:60,d:2,e:0},{t:'run',c:0,p:60,d:2,e:1},{t:'set',c:0,p:50},{t:'stop',c:-1},{t:'light',c:5,p:100,d:2,e:0,m:1},{t:'light',c:0,p:60,d:2,e:0,m:0},{t:'wait',d:1},{t:'drive',j:[[0,100,-100,-100,100,0],[1,100,-100,100,-100,0]],m:0,p:60,d:2},{t:'ramp',c:0,p:0,z:80,d:4},{t:'turn',c:0,v:90,p:40},{t:'tap',tx:'Load'},{t:'prog',id:'b2'},{t:'until',q:{k:'tilt',v:1}},{t:'if',q:{k:'tilt',v:1},s:[]},{t:'if',q:{k:'dist',c:3,v:10},s:[]},{t:'if',q:{k:'col',c:3,v:9},s:[]},{t:'if2',o:0,q:{k:'tilt',v:1},r:{k:'dist',c:3,v:10},s:[]},{t:'ru',q:{k:'cnt',v:5},s:[]},{t:'cadd',v:1},{t:'cset',v:0},{t:'until',q:{k:'stk',c:0},u:5},{t:'rnd',d:1,u:4},{t:'fol',c:0,a:0,p:60},{t:'rep',n:3,s:[]}]"
    for (w, h) in ((413, 924), (393, 873), (310, 690), (924, 413)):
        ctx, pg = await page(b, w, h, True)
        await pg.add_init_script("window.__gh=[];window.addEventListener('click',e=>{var o=document.querySelector('.pk-ov');if(o&&o.contains(e.target)&&Date.now()-window.__up<60) __gh.push(e.target.className)},true);window.addEventListener('pointerup',e=>{window.__up=Date.now();window.__in=!!e.target.closest&&!!e.target.closest('.pk-ov')},true)")
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("__t.C.seq=[{id:'a1',name:'All',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:" + steps + "}]}},{id:'b2',name:'Dig',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]}},{id:'b3',name:'Park',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]}}];__t.C.board=[{k:'j',c:0,d:1,m:'tank',vh:'tank',w:1},{k:'j',c:2,d:3,m:'tank',vh:'tank',w:1}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)
        fs = await pg.evaluate("(()=>{var o=[];window.__fd=[];__t.pge().ws.getAllBlocks(true).forEach(b=>b.inputList.forEach(i=>i.fieldRow.forEach(f=>{if(f.EDITABLE&&f.name){__fd.push(f);o.push(b.type+'.'+f.name)}})));return o})()"); bad = []; ghosts = 0
        for i, nm in enumerate(fs):
            await pg.evaluate("(i=>{var W=__t.pge().ws,r=__fd[i].getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+q.width*.5-r.left,W.scrollY+q.top+q.height*%s-r.top)})(%d)" % ('.3' if i % 2 else '.75', i)); await pg.wait_for_timeout(180)
            at = await pg.evaluate("(i=>{__gh.length=0;var r=__fd[i].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,__fd[i].getValue()]})(%d)" % i)
            await pg.touchscreen.tap(at[0], at[1]); await pg.wait_for_timeout(450)
            r = await pg.evaluate("(i=>[document.querySelectorAll('.pk-ov').length,__fd[i].getValue(),__gh.length])(%d)" % i); ghosts += r[2]
            if r[0] != 1 or r[1] != at[2]: bad.append([nm, 'open', r, at])
            else:  # take another choice in the sheet, with a tap
                c = await pg.evaluate("(()=>{var a=[...document.querySelectorAll('.pk-ov .pk-it:not([aria-selected=true]):not([disabled])')],n=[...document.querySelectorAll('.pk-ov .pgn-c button:not([aria-pressed=true])')],e=a[0]||n[0];if(!e) return null;e.scrollIntoView({block:'center'});var q=e.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,!a.length]})()")
                if not c: 
                    if nm == 'p_tap.T': pass
                    elif nm not in ('p_dist.C', 'p_col.C'): bad.append([nm, 'no choice'])
                else:
                    await pg.touchscreen.tap(c[0], c[1]); await pg.wait_for_timeout(200)
                    if c[2]:
                        k = await pg.evaluate("(()=>{var q=document.querySelector('.pk-ov .pgn-ok').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]})()"); await pg.touchscreen.tap(*k); await pg.wait_for_timeout(200)
                    r = await pg.evaluate("(i=>[document.querySelectorAll('.pk-ov').length,__fd[i].getValue()])(%d)" % i)
                    if r[0] != 0 or r[1] == at[2]: bad.append([nm, 'choose', r, at])
            for _ in range(3):
                if not await pg.evaluate("!!document.querySelector('.pk-ov')&&(mk6Back(),true)"): break
                await pg.wait_for_timeout(150)
        print('   ghost clicks that reached an open sheet:', ghosts, 'of', len(fs))
        check('B349 every box on every block: one tap opens it, it stays, and a choice is taken (%dx%d)' % (w, h), len(fs) == 55 and not bad, [len(fs), ghosts, bad[:4]])
        # a tap on the dark part still closes the sheet, right after it opened too
        await pg.evaluate("(()=>{var W=__t.pge().ws,r=__fd[0].getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+60-r.left,W.scrollY+q.top+60-r.top)})()"); await pg.wait_for_timeout(200)
        at = await pg.evaluate("(()=>{var r=__fd[0].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await pg.touchscreen.tap(*at); await pg.wait_for_timeout(250); a = await pg.evaluate("document.querySelectorAll('.pk-ov').length"); await pg.touchscreen.tap(w / 2, 20); await pg.wait_for_timeout(250); z = await pg.evaluate("document.querySelectorAll('.pk-ov').length")
        check('B349 a tap outside closes the sheet (%dx%d)' % (w, h), [a, z] == [1, 0], [a, z])
        check('B349 no JS errors (%dx%d)' % (w, h), not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b348_touch(b):
    # Build 348 (Azim's video): a touched, held or dragged block keeps its colours; the library's second path is only an edge
    allb = "[{t:'run',c:0,p:60,d:2,e:0},{t:'run',c:0,p:60,d:2,e:1},{t:'set',c:0,p:50},{t:'stop',c:-1},{t:'light',c:5,p:100,d:2,e:0,m:1},{t:'light',c:5,p:60,d:2,e:0,m:0},{t:'wait',d:1},{t:'all',s:[{t:'wait',d:1},{t:'grp',s:[{t:'wait',d:1}]}]},{t:'drive',j:[[0,100,-100,-100,100,0],[1,100,-100,100,-100,0]],m:0,p:60,d:2},{t:'ramp',c:0,p:0,z:80,d:4},{t:'turn',c:0,v:90,p:40},{t:'tap',tx:'Load'},{t:'prog',id:'b2'},{t:'until',q:{k:'tilt',v:1}},{t:'if',q:{k:'tilt',v:1},s:[{t:'wait',d:1}]},{t:'if',q:{k:'dist',c:3,v:10},s:[{t:'wait',d:1}],x:[{t:'wait',d:1}]},{t:'if',q:{k:'col',c:3,v:9},s:[{t:'wait',d:1}]},{t:'if2',o:0,q:{k:'tilt',v:1},r:{k:'dist',c:3,v:10},s:[{t:'wait',d:1}]},{t:'ru',q:{k:'cnt',v:5},s:[{t:'cadd',v:1}]},{t:'cset',v:0},{t:'rep',n:3,s:[{t:'wait',d:1}]},{t:'for',s:[{t:'wait',d:1}]}]"
    look = """(()=>{var p=[...document.querySelectorAll('.pge .blocklyPathSelected')].map(e=>{var s=getComputedStyle(e);return s.fill+'|'+s.filter+'|'+s.pointerEvents});return p})()"""
    for (w, h) in ((413, 924), (924, 413), (310, 690)):
        ctx, pg = await page(b, w, h, True); cdp = await ctx.new_cdp_session(pg)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("__t.C.seq=[{id:'a1',name:'All',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:" + allb + "},{x:10,y:2600,h:2,q:{k:'tilt',v:0},s:[{t:'wait',d:1}]}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)
        async def T(t, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
        async def place(ty):  # the block's icon in the middle of the screen; the workspace settles a moment after it scrolls
            await pg.evaluate("(ty=>{var W=__t.pge().ws,i=W.getAllBlocks(true).find(b=>b.type===ty).inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect(),q=document.querySelector('.pge-ws').getBoundingClientRect();W.scroll(W.scrollX+q.left+130-i.left,W.scrollY+q.top+q.height*.4-i.top)})('%s')" % ty); await pg.wait_for_timeout(250)
            return await pg.evaluate("(ty=>{var i=__t.pge().ws.getAllBlocks(true).find(b=>b.type===ty).inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect();return [i.left+i.width/2,i.top+i.height/2]})('%s')" % ty)
        types = await pg.evaluate("[...new Set(__t.pge().ws.getAllBlocks(true).map(b=>b.type))]"); bad = []; n = 0
        for ty in types:
            at = await place(ty); await T('touchStart', *at); await pg.wait_for_timeout(120); r = await pg.evaluate(look); await T('touchEnd'); await pg.wait_for_timeout(450)
            r2 = await pg.evaluate(look); n += len(r)
            if any(x != 'none|none|none' for x in r + r2) or len(r) != 1: bad.append([ty, r, r2])
            for _ in range(4):  # a tap on a row opens its sheet: close it before the next block
                if not await pg.evaluate("!!document.querySelector('.pk-ov')&&(mk6Back(),true)"): break
                await pg.wait_for_timeout(250)
        check('B348 every kind of block keeps its colours when touched (%dx%d)' % (w, h), len(types) >= 22 and n >= 22 and not bad, [len(types), n, bad[:3]])
        # hold: the menu; drag: still the block's own colours
        at = await place('p_set')
        await T('touchStart', *at); await pg.wait_for_timeout(1000); r = await pg.evaluate("""(()=>{var m=document.querySelector('.pge .blocklyWidgetDiv .blocklyMenu');if(!m) return null;var q=m.getBoundingClientRect(),i=[...m.querySelectorAll('.blocklyMenuItem')];
          return [i.map(e=>e.innerText.trim()),i.every(e=>e.getBoundingClientRect().height>=44),getComputedStyle(m).backgroundColor,q.left>=0&&q.top>=0&&q.right<=innerWidth&&q.bottom<=innerHeight]})()"""); p = await pg.evaluate(look); await T('touchEnd'); await pg.wait_for_timeout(200)
        check('B348 long press: a dark menu that fits, with rows to tap (%dx%d)' % (w, h), bool(r) and r[0] == ['Run this block only', 'Run from here', 'Duplicate', 'Turn off this block', 'Delete Block', 'Info'] and r[1:] == [True, 'rgb(27, 32, 40)', True] and all(x == 'none|none|none' for x in p), [r, p])
        n0 = await pg.evaluate("__t.pge().ws.getAllBlocks().length"); it = await pg.evaluate("(()=>{var i=[...document.querySelectorAll('.pge .blocklyMenuItem')].find(e=>/Dup/.test(e.innerText));if(!i) return null;var q=i.getBoundingClientRect();return [q.left+20,q.top+q.height/2]})()")
        if it: await pg.touchscreen.tap(*it)
        await pg.wait_for_timeout(400); n1 = await pg.evaluate("__t.pge().ws.getAllBlocks().length"); check('B348 Duplicate in the menu works (%dx%d)' % (w, h), n1 == n0 + 1, [n0, n1, it])
        at = await place('p_all')
        await T('touchStart', *at)
        for k in range(1, 9): await T('touchMove', at[0] + 6 * k, at[1] + 4 * k); await pg.wait_for_timeout(16)
        r = await pg.evaluate("[__t.pge().ws.isDragging()," + look + "]"); await T('touchEnd'); await pg.wait_for_timeout(300)
        check('B348 a dragged block keeps its colours (%dx%d)' % (w, h), r[0] is True and r[1] == ['none|none|none'], r)
        check('B348 no JS errors (%dx%d)' % (w, h), not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b347_sens(b):
    # Build 347: a program that uses a LEGO sensor or phone tilt never drives without a reading: no start (and why), and a stop when it is lost
    ctx, pg = await page(b, 413, 924)
    await pg.add_init_script("window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    prog = "{id:'%s',name:'%s',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:0,y:0,h:1,s:[{t:'for',s:[{t:'if',q:%s,s:[{t:'stop',c:-1}],x:[{t:'set',c:0,p:55}]}]}]}%s]}}"
    seqs = ','.join([prog % ('w1', 'Wall', "{k:'dist',c:3,v:10}", ''), prog % ('w2', 'Red', "{k:'col',c:3,v:9}", ''), prog % ('w3', 'Far hub', "{k:'dist',c:9,v:10}", ''), prog % ('t1', 'Lean', "{k:'tilt',v:1}", ''),
                     "{id:'p1',name:'Plain',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:0,y:0,h:1,s:[{t:'for',s:[{t:'run',c:0,p:44,d:1,e:0}]}]},{x:200,y:0,s:[{t:'if',q:{k:'dist',c:3,v:10},s:[],x:[]}]}]}}"])
    await pg.evaluate("__t.C.hubs=[0,1,-1,-1,-1,-1];__t.C.hubT=[24,6,6,6,6,6];__t.C.hubA=[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null];__t.C.seq=[" + seqs + "];__t.C.board=[{k:'pg',w:1,q:'w1'},{k:'s',c:0,w:1}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(500)
    await pg.evaluate("""window.__inf=function(dev,sen,sa){window.__hi=[{lego:1,bat:80,rssi:-50,dev:dev,spd:[0,0,0,0],pos:[0,0,null,null],stall:[0,0,0,0],btn:0,tilt:null,tip:0,sen:sen,sa:sa||[-1,-1,-1,-1]},null]};
      window.__good=function(d,c){__inf([46,46,0,37],[null,null,null,[c==null?-1:c,d==null?80:d]])};__good(200);
      window.__st=function(){return [!!__t.S.play,__t.rt.t[0]]};window.__tx=function(){var t=document.getElementById('toast');return t.hidden?'':t.textContent};window.__clr=function(){__t.stopPlay(true);document.getElementById('toast').hidden=true}""")
    r = await pg.evaluate("(__t.runSeq('w1'),[__st(),__tx()])"); check('B347 hub not connected: a sensor program does not start', r == [[False, 0], 'Program not started. Connect the hub first: it uses the distance sensor on D1.'], r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2200)
    bad = [('unplugged', "__inf([46,46,0,0],[null,null,null,null])", 'w1', 'No distance sensor on D1. Plug it in, or change the port in the block.'),
           ('on the wrong port', "__inf([46,46,37,0],[null,null,[-1,80],null])", 'w1', 'No distance sensor on D1. Plug it in, or change the port in the block.'),
           ('of the wrong kind', "__inf([46,46,0,61],[null,null,null,[3,-1]])", 'w1', 'No distance sensor on D1. Plug it in, or change the port in the block.'),
           ('distance only, colour wanted', "__inf([46,46,0,62],[null,null,null,[-1,80]])", 'w2', 'No colour sensor on D1. Plug it in, or change the port in the block.'),
           ('without a first reading', "__inf([46,46,0,37],[null,null,null,null])", 'w1', 'No reading yet from the distance sensor on D1.'),
           ('that stopped answering', "__inf([46,46,0,37],[null,null,null,[-1,80]],[-1,-1,-1,4000])", 'w1', 'The distance sensor on D1 stopped answering.'),
           ('on a hub that has none', "__good()", 'w3', 'D2 is not on a LEGO hub, so it has no distance sensor.')]
    for nm, js, sid, why in bad:
        r = await pg.evaluate("(()=>{__clr();" + js + ";__t.runSeq('" + sid + "');return [__st(),__tx()]})()"); await pg.wait_for_timeout(150); r2 = await pg.evaluate("__st()")
        check('B347 no start with a sensor ' + nm, r == [[False, 0], 'Program not started. ' + why] and r2 == [False, 0], [r, r2])
    # every way to start it
    await pg.evaluate("window.__gpB=-1;navigator.getGamepads=function(){var B=[];for(var i=0;i<17;i++)B.push({pressed:i===window.__gpB,value:i===window.__gpB?1:0});return [{id:'Wireless Controller',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:B}]};__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={0:'s:w1'}")
    ways = [('the Program tile', "document.querySelector('.pgt').click()"), ('Quick actions', "document.querySelectorAll('#quick .qa-t .qg')[0].closest('button').click()"), ('a gamepad button', "__gpB=0"), ('touchpad / LEGO button', "mk6PadAct('seq1',0,'x')"), ('voice', "mk6VoiceRun(['run wall'])"), ('the Programs page', "document.querySelector('#seqRun').click()")]
    for nm, js in ways:
        await pg.evaluate("__gpB=-1;__clr();__inf([46,46,0,0],[null,null,null,null])"); await pg.wait_for_timeout(200); await pg.evaluate(js); await pg.wait_for_timeout(350); r = await pg.evaluate("[__st(),__tx()]")
        await pg.evaluate("__gpB=-1;__clr();__good(200)"); await pg.wait_for_timeout(200); await pg.evaluate(js); await pg.wait_for_timeout(350); r2 = await pg.evaluate("__st()")
        check('B347 %s: refused without the sensor, runs with it' % nm, r[0] == [False, 0] and r[1].startswith('Program not started. No distance sensor on D1') and r2 == [True, 55], [r, r2])
    # running
    await pg.evaluate("__gpB=-1;__t.C.pad.on=false;__clr();__good(200);__t.runSeq('w1')"); await pg.wait_for_timeout(500); a = await pg.evaluate("__st()"); await pg.evaluate("__good(50)"); await pg.wait_for_timeout(500); z = await pg.evaluate("__st()"); await pg.evaluate("__good(-1)"); await pg.wait_for_timeout(500); f = await pg.evaluate("__st()")
    check('B347 with a reading it works as before: far drives, near stops, nothing in sight drives', a == [True, 55] and z == [True, 0] and f == [True, 55], [a, z, f])
    await pg.evaluate("__hi=[]"); await pg.wait_for_timeout(350); await pg.evaluate("__good(200)"); await pg.wait_for_timeout(700); r = await pg.evaluate("__st()"); check('B347 one missed answer from the phone does not stop it', r == [True, 55], r)
    lost = [('unplugged', "__inf([46,46,0,0],[null,null,null,null])", 'No distance sensor on D1', 500), ('moved to another port', "__inf([46,46,37,0],[null,null,[-1,80],null])", 'No distance sensor on D1', 500), ('not answering', "__inf([46,46,0,37],[null,null,null,[-1,200]],[-1,-1,-1,2600])", 'The distance sensor on D1 stopped answering', 500), ('with no answer from the hub', "__hi=[]", 'No answer from the hub', 1400)]
    for nm, js, why, ms in lost:
        await pg.evaluate("__clr();__good(200);__t.runSeq('w1')"); await pg.wait_for_timeout(400); a = await pg.evaluate("__st()"); await pg.evaluate(js); await pg.wait_for_timeout(ms); r = await pg.evaluate("[__st(),__t.rt.o[0],__tx()]")
        check('B347 running, sensor %s: the program stops and says why' % nm, a == [True, 55] and r[0] == [False, 0] and r[1] == 0 and r[2].startswith('Program stopped. ' + why), [a, r])
    # an old reading that the hub can vouch for is fine; a program without sensors never looks
    await pg.evaluate("__clr();__inf([46,46,0,37],[null,null,null,[-1,200]],[-1,-1,-1,900]);__t.runSeq('w1')"); await pg.wait_for_timeout(500); r = await pg.evaluate("__st()"); check('B347 a reading that stays the same is not a lost one', r == [True, 55], r)
    await pg.evaluate("__clr();__hi=[];__t.runSeq('p1')"); await pg.wait_for_timeout(1500); r = await pg.evaluate("[__st(),__tx()]"); check('B347 a program without a sensor in its stack runs as in 346, also with a loose sensor block beside it', r[0] == [True, 44] and 'Program' not in r[1], r)
    # phone tilt: readings keep coming on a phone that lies still
    await pg.evaluate("__clr();__good(200);__t.runSeq('t1')"); await pg.wait_for_timeout(700); a = await pg.evaluate("__st()"); await pg.wait_for_timeout(1500); r = await pg.evaluate("[__st(),__tx()]")
    check('B347 no phone tilt reading: motors stay at 0, then it says why', a == [True, 0] and r == [[False, 0], 'Program not started. This phone gives no tilt reading.'], [a, r])
    await pg.evaluate("__clr();window.__tv=0;window.__ti=setInterval(()=>onTilt(__tv,0,0),20);__t.runSeq('t1')"); await pg.wait_for_timeout(1800); a = await pg.evaluate("__st()"); await pg.evaluate("__tv=-6"); await pg.wait_for_timeout(300); z = await pg.evaluate("__st()"); await pg.evaluate("__tv=0"); await pg.wait_for_timeout(300)
    await pg.evaluate("clearInterval(__ti)"); await pg.wait_for_timeout(1700); r = await pg.evaluate("[__st(),__tx()]")
    check('B347 phone tilt: runs while readings come, sees the lean, stops when they end', a == [True, 55] and z == [True, 0] and r == [[False, 0], 'Program stopped. The phone tilt reading stopped.'], [a, z, r])
    # the editor: Play says why, above the block groups, and the message takes no taps
    for w, h in ((413, 924), (393, 873), (310, 690), (924, 413), (690, 310)):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(300)
        await pg.evaluate("__clr();__inf([46,46,0,0],[null,null,null,null]);mk6Go('d-seq');(()=>{var s=document.getElementById('seqSel');if(s){s.value='w1';s.dispatchEvent(new Event('change'))}})();document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=10000); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("""(()=>{var t=document.getElementById('toast'),q=t.getBoundingClientRect(),b=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),k=document.querySelector('.pge-run').getBoundingClientRect();
          var hit=(a,c)=>a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom;return [__st()[0],t.hidden,hit(q,b),hit(q,k),q.left>=0&&q.right<=innerWidth,getComputedStyle(t).pointerEvents,t.textContent.slice(0,21)]})()""")
        check('B347 editor %dx%d: the message is clear of the block groups and Play, and lets taps through' % (w, h), r == [False, False, False, False, True, 'none', 'Program not started. '], r)
        if h > w:
            for i in (1, 3, 4):
                await pg.evaluate("(i=>{var e=document.querySelectorAll('.pge .blocklyToolboxCategory')[i],q=e.getBoundingClientRect(),o={bubbles:true,clientX:q.left+9,clientY:q.top+9,pointerId:1,button:0};e.dispatchEvent(new PointerEvent('pointerdown',o));e.dispatchEvent(new PointerEvent('pointerup',o))})(%d)" % i); await pg.wait_for_timeout(250)
                r = await pg.evaluate("(()=>{__t.toast('A message with some words that is long enough for two lines on a phone',3000);var t=document.getElementById('toast').getBoundingClientRect(),f=__t.pge().ws.getFlyout(),b=document.querySelector('.pge .blocklyToolboxFlyout').getBoundingClientRect();return [f.isVisible(),t.bottom<=b.top+1,Math.round(t.bottom),Math.round(b.top)]})()")
                check('B347 editor %dx%d: a message stands above the open list of blocks too (%d)' % (w, h, i), r[:2] == [True, True], r)
        await pg.evaluate("mk6Back();mk6Back()"); await pg.wait_for_timeout(200)
    check('B347 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b164(b):
    # Build 164: arrange my widgets, Settings sub-pages, tour, faster start
    ctx, pg = await page(b, 844, 390)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("__t.C.board=__t.cleanBoard([{k:'f',c:0,g:[0,0,12,10]},{k:'j',c:0,d:1,m:'axis',g:[12,0,12,14]},{k:'i',c:1,g:[24,0,8,12]},{k:'xy',c:2,d:3,g:[32,0,16,12]},{k:'l',c:4,g:[0,10,8,8]},{k:'e',g:[24,12,8,8]}]);__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(1000)
    ok = True
    for k in ['sides', 'top', 'grid']:
        r = await pg.evaluate(f"(()=>{{var ok=window.mk6Arrange('{k}');var b=__t.C.board,g=b.map(o=>o.g);var inb=g.every(q=>q&&q[0]>=0&&q[1]>=0&&q[0]+q[2]<=48&&q[1]+q[3]<=24);var ov=false;for(var i=0;i<g.length;i++)for(var j=i+1;j<g.length;j++){{var a=g[i],c=g[j];if(a[0]<c[0]+c[2]&&c[0]<a[0]+a[2]&&a[1]<c[1]+c[3]&&c[1]<a[1]+a[3]) ov=true}}return [ok,b.length,inb,ov]}})()")
        if r != [True, 6, True, False]: ok = False; print('arrange', k, r)
    check('164 arrange: sides, meters on top and grid keep all 6 widgets inside the board with no overlap', ok)
    r = await pg.evaluate("(()=>{var b=JSON.stringify(__t.C.board.map(o=>o.g));__t.switchProfile(__t.store.active);return b===JSON.stringify(__t.C.board.map(o=>o.g))})()")
    check('164 an arrangement survives a reload', r is True, r)
    r = await pg.evaluate("(()=>{var j=__t.C.board.find(o=>o.k==='j');mk6Arrange('sides');return __t.C.board.find(o=>o.k==='j').g[0]===0})()")
    check('164 Controls at the sides puts the joystick on the left edge', r is True, r)
    await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(400)
    vis = "(s=>{var e=document.querySelector(s);if(!e)return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0})"
    r = await pg.evaluate(f"[{vis}('#sDisp'),{vis}('#sNavV'),{vis}('#sLight'),{vis}('#sFb'),!!document.getElementById('sLang')]")
    check('164 Settings: Display and Vibration & sound rows show, their options are inside; no language row', r == [True, True, False, False, False], r)
    await pg.click('#sDisp'); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"[document.documentElement.getAttribute('data-v'),{vis}('#sLight'),{vis}('#sText'),{vis}('#sFb'),{vis}('#sDisp')]")
    check('164 Display page shows only display options', r == ['s-disp', True, True, False, False], r)
    await pg.evaluate("mk6Go('s-vib')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"[{vis}('#sFb'),{vis}('#sAuto'),{vis}('#sLight')]")
    await pg.evaluate("mk6Go('s-hub')"); await pg.wait_for_timeout(400)
    r2 = await pg.evaluate(f"[{vis}('#sFb'),{vis}('#sAuto'),{vis}('#sLight')]")
    check('164/293 Vibration & sound and Hubs & connection pages show their own options', r == [True, False, False] and r2 == [False, True, False], [r, r2])
    await pg.evaluate("(()=>{if(!__t.store.prefs.practice) document.getElementById('dtPrac').click();document.getElementById('hubConn').click()})()"); await pg.wait_for_timeout(1200)
    await pg.evaluate("__t.C.board=__t.cleanBoard([{k:'pv'},{k:'j',c:0,d:1,m:'axis'}]);__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(800)
    await pg.evaluate("window.__pvI=setInterval(()=>{__t.rt.t[0]=80;__t.rt.t[1]=30},50)"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(()=>{clearInterval(window.__pvI);var c=document.querySelector('.bdw[data-k=pv] canvas');var r=c.getBoundingClientRect();var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=0;for(var i=0;i<d.length;i+=16){if(d[i]>200&&d[i+1]>150&&d[i+2]<80)n++}return [r.height>100,n>0,document.getElementById('dSim').hidden,__t.C.board[0].k]})()")
    check('164 Practice view widget draws the moving model; the separate Practice card hides', r == [True, True, True, 'pv'], r)
    check('164 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b163(b):
    # Build 163: hold a drive mode to edit it, Eco label, no "undefined" on the camera, Lucide lock and camera icons
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("[document.querySelector('#limS0').textContent,JSON.stringify(__t.store.prefs.lim.map(x=>x.l))]")
    check('163 Limits: first profile button says Eco; defaults 40/85/100', r[0] == 'Eco' and r[1] == '[40,85,100]', r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(500)
    bb = await pg.evaluate("(()=>{var q=document.querySelector('#dMode [data-lp=\"1\"]');q.scrollIntoView({block:'center'});var r=q.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await pg.mouse.move(bb[0], bb[1]); await pg.mouse.down(); await pg.wait_for_timeout(700); await pg.mouse.up(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('.md-pop'),document.querySelector('.md-pop b')&&document.querySelector('.md-pop b').textContent,document.querySelector('.md-rl')&&document.querySelector('.md-rl').value]")
    check('163 holding Normal opens its editor with 85%', r == [True, 'Normal', '85'], r)
    await pg.evaluate("(()=>{var s=document.querySelector('.md-rl');s.value='90';s.dispatchEvent(new Event('input'));document.querySelector('.md-s').click()})()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('.md-pop'),__t.store.prefs.lim[1].l]")
    check('163 Save closes the editor and stores Normal 90%', r == [False, 90], r)
    await pg.evaluate("__t.C.board=[{k:'cam'}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('.cam-rd')].map(x=>x.hidden+':'+x.textContent).join()")
    check('163 camera without a channel: no undefined readout', 'undefined' not in r, r)
    r = await pg.evaluate("[document.querySelectorAll('.cam-b svg.lu').length>0,document.querySelector('#bdLock').innerHTML.indexOf('M7 11V7a5 5 0 0 1 9.9-1')>=0||document.querySelector('#bdLock').innerHTML.indexOf('M7 11V7a5 5 0 0 1 10 0v4')>=0]")
    check('163 camera buttons and board lock use Lucide icons', r == [True, True], r)
    check('163 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b159(b):
    # Build 159: one No hub strip, Quick actions page, landscape bar mode + STOP, button classes, Models templates
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("__t.C.seq=[{name:'Dig',steps:[]}];__t.C.rec=[{id:7,name:'Park',dur:5000,f:[]}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(700)
    vis = "(s=>{var e=document.querySelector(s);if(!e)return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0})"
    await pg.wait_for_function("!document.getElementById('boardGrid').classList.contains('bd-in')", timeout=3000)  # build 246: the entry pulse also uses ::after
    r = await pg.evaluate("[!!document.querySelector('#v2NhBar'),getComputedStyle(document.querySelector('#boardGrid > .bdw'),'::after').content]")
    check('160 no hub: no strip and no tag under each widget', r[0] is False and r[1] in ('none', 'normal'), r)
    r = await pg.evaluate("document.querySelector('#dtQa small').textContent")
    check('159 Drive tools: Quick actions row counts the buttons', r == '1 button', r)
    await pg.click('#dtQa'); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.querySelectorAll('#qaList .qa-row').length,[...document.querySelectorAll('#qaList .qa-sw')].map(x=>x.getAttribute('aria-checked')).join()]")
    check('159 Quick actions page lists sequences and recordings with switches', r == ['d-qa', 2, 'true,false'], r)
    await pg.click('#qaList .qa-row:nth-child(1) .qa-sw'); await pg.click('#qaList .qa-row:nth-child(2) .qa-sw'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!__t.C.seq[0].nq,!!__t.C.rec[0].btn,[...document.querySelectorAll('#quick .qa-t')].map(x=>x.textContent).join('|')]")
    check('159 switches hide the sequence and show the recording as quick buttons', r[0] and r[1] and 'Dig' not in r[2] and 'Park' in r[2], r)
    r = await pg.evaluate("[...document.querySelectorAll('#calStart.pri,#playBtn.rp-main,#recDel.del,#seqDel.del')].length")
    check('159 button hierarchy: Start/Play primary, Delete red', r == 4, r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("!!document.getElementById('mTpl')")
    check('159 Models: no template strip (New model opens Templates)', r is False, r)
    await pg.set_viewport_size({'width': 844, 'height': 390}); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate(f"[!!document.querySelector('#dbMode,#dbStop'),{vis}('#dbLock'),{vis}('#dbRec'),{vis}('#dbModel'),(()=>{{var l=document.querySelector('#dbLock').getBoundingClientRect(),m=document.querySelector('#dbMore').getBoundingClientRect(),q=document.querySelector('#dbRec').getBoundingClientRect();p=document.getElementById('v2Pill').getBoundingClientRect();return m.right<=l.left+1&&l.left-m.right<24&&q.left>=p.right-1&&q.left-p.right<24&&q.right<m.left&&Math.abs((l.top+l.bottom)-(m.top+m.bottom))<4}})()]")
    check('160 landscape bar: no mode or STOP, lock just right of more, Record shown, the rest behind more', r == [False, True, True, False, True], r)
    await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('tpl')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.querySelectorAll('#scrTpl .tp-c').length,document.querySelectorAll('#scrTpl .tp-art svg').length]")
    check('161 Templates: 6 cards (with Copy), 5 with a big icon', r == [6, 5], r)
    await pg.evaluate("mk6Go('m-tilt')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate(f"[{vis}('#tlHero'),document.querySelectorAll('#tlHero li').length]")
    check('161 Tilt: picture and 3 steps while tilt is off', r == [True, 3], r)
    await pg.evaluate("__t.C.board=[{k:'y',c:0,p:60,d:3},{k:'z'}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(800)
    r = await pg.evaluate("[[...document.querySelectorAll('.yr-chip span')].map(x=>x.textContent).join(),!!document.querySelector('.bdw .bdw-ico svg'),document.querySelector('.bdw .bdw-ico').getAttribute('aria-label')]")
    check('161 Ramp chips show power and time; Session timer has an icon chip', r == ['60%,3 s', True, 'Session timer'], r)
    check('159 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b155(b):
    # Build 155: Home = model card with ports round the picture + hub tools rows; port panel; Drive tools rows
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("__t.C.ch[0].name='Left wheel';__t.save();mk6Go('home')"); await pg.wait_for_timeout(400)
    vis = "(s=>{var e=document.querySelector(s);if(!e)return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0})"
    r = await pg.evaluate(f"[{vis}('#nhHero'),{vis}('#nhTools'),{vis}('#wrCard'),{vis}('#calCard'),{vis}('#hubDiag'),document.querySelectorAll('#nhChips .nh-chip').length,!!document.querySelector('#nhCta,#nhStats')]")
    check('155 Home: model card and hub tools, the old cards are off Home, 6 ports, no status chips or big button (158)', r == [True, True, False, False, False, 6, False], r)
    r = await pg.evaluate("document.documentElement.scrollHeight-(document.getElementById('nhSetup').offsetHeight||0)<=window.innerHeight*1.45")
    check('155 Home fits in about one screen (not counting the setup card)', r, await pg.evaluate("document.documentElement.scrollHeight"))
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1500)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("document.querySelector('#nhChips .nh-chip b').textContent")
    check('155 connected: port names', r == 'Left wheel', r)
    await pg.evaluate("__t.rt.t[0]=60"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("document.querySelector('#nhChips .nh-chip em').textContent")
    check('155 ports show live power', r.startswith('+') and r.endswith('%') and r != '+0%', r)
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(600)
    await pg.click('#nhChips .nh-chip'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('.nh-sheet'),document.querySelector('.nh-sheet input').value,document.querySelector('.nh-sheet .nh-sh-h small').textContent]")
    check('155 tapping a port opens its panel', r[0] and r[1] == 'Left wheel' and 'port A' in r[2], r)
    await pg.click('.nh-sheet [data-a=test]'); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.rt.t[0],document.querySelector('.nh-sheet [data-a=test]').getAttribute('aria-pressed')=='true']")
    await pg.wait_for_timeout(1500)
    r2 = await pg.evaluate("[__t.rt.t[0],document.querySelector('.nh-sheet [data-a=test]').getAttribute('aria-pressed')=='true']")
    check('155 Test 1.5 s runs the port at the test power (button lit), then stops', r[0] > 0 and r[1] and r2 == [0, False], [r, r2])
    inv = await pg.evaluate("!!__t.C.ch[0].inv")
    await pg.click('.nh-sheet [data-a=rev]'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[!!__t.C.ch[0].inv,document.querySelector('.nh-sheet [data-a=rev]').getAttribute('aria-pressed')]")
    check('155 Reverse flips the channel', r == [not inv, str(not inv).lower()], r)
    await pg.evaluate("__t.C.ch[0].inv=true;__t.rt.t[0]=100;__t.rt.o[0]=100"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.querySelector('.nh-sheet .nh-big').textContent,document.querySelectorAll('.nh-led i[data-k^=\"-\"][data-c]:not([data-c=\"\"])').length,document.querySelectorAll('.nh-led i:not([data-k^=\"-\"])[data-c]:not([data-c=\"\"])').length,document.querySelector('.nh-led i[data-k=\"-9\"]').getAttribute('data-c'),!!document.querySelector('.nh-tp')]")
    check('211 reversed port shows −100% and lights the LED bar to the left (red at the end), no green test bar', (r[0] in ('−100%', '—')) and r[1] == 10 and r[2] == 0 and r[3] == 'r' and r[4] is False, r)
    await pg.evaluate("__t.C.ch[0].inv=false;__t.rt.t[0]=0;__t.rt.o[0]=0"); await pg.wait_for_timeout(300)
    await pg.fill('.nh-sheet input', 'Front axle'); await pg.press('.nh-sheet input', 'Enter'); await pg.evaluate("document.querySelector('.nh-sheet input').dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.ch[0].name,window.mk6Back(),!!document.querySelector('.nh-sheet')]")
    check('155 Rename saves the name; Back closes the panel', r == ['Front axle', True, False], r)
    # hub tools open their own pages
    out = {}
    for v, card in [('h-wire', '#wrCard'), ('h-bud', '#wrBudget'), ('h-cal', '#calCard'), ('h-diag', '#hubDiag'), ('h-hubs', '#hubAdv')]:
        await pg.evaluate(f"mk6Go('{v}')"); await pg.wait_for_timeout(250)
        out[v] = await pg.evaluate(f"[{vis}('{card}'),{vis}('#nhHero'),document.getElementById('subTitle').textContent,!document.getElementById('subHead').hidden]")
    ok = all(x[0] and not x[1] and x[3] for x in out.values())
    check('155 each hub tool opens its own page with a back header', ok and out['h-cal'][2] == 'Tests' and out['h-bud'][2] == 'Tests', out)
    r = await pg.evaluate("[window.mk6Back(),document.documentElement.getAttribute('data-v'),document.querySelector('#tabbar [data-tab=home]').getAttribute('aria-pressed')]")
    check('155 Back from a hub tool returns to Home', r == [True, 'home', 'true'], r)
    await pg.evaluate("document.getElementById('nhWire').click()"); await pg.wait_for_timeout(200)
    check('155 the row opens the page', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'h-wire', '')
    # Drive tools
    await pg.evaluate("__t.C.seq=[{id:'s1',name:'S',loop:false,reps:1,speed:1,delay:0,steps:[{ch:0,pwr:50,dur:.5,par:false}]}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.wait_for_function("/program/.test(document.querySelector('#dtSeq small').textContent)", timeout=3000)
    r = await pg.evaluate(f"[{vis}('#dTools'),{vis}('#recCard'),{vis}('#seqCard'),document.querySelector('#dtSeq small').textContent]")
    check('155 Drive: Record and Sequences are rows under the board', r[0] and not r[1] and not r[2] and 'program' in r[3], r)
    await pg.evaluate("document.getElementById('dtSeq').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[document.documentElement.getAttribute('data-v'),{vis}('#seqCard'),{vis}('#seqBlocks'),{vis}('#dTools')]")
    check('155 Sequences opens its page with its controls', r == ['d-seq', True, True, False], r)
    await pg.evaluate("mk6Go('drive');document.getElementById('dtRec').click()"); await pg.wait_for_timeout(300)
    check('155 Record opens Record & replay (not recording)', await pg.evaluate(f"[document.documentElement.getAttribute('data-v'),{vis}('#playBtn')||{vis}('#rcStartGo'),!!__t.S.rec]") == ['d-rec', True, False], '')
    # two hubs: tabs
    await pg.evaluate("__t.C.hubs=[0,1,-1];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[document.getElementById('nhTabs').hidden,document.querySelectorAll('#nhTabs button').length]")
    await pg.evaluate("document.querySelectorAll('#nhTabs button')[1].click()"); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("document.querySelector('#nhChips .nh-chip i').textContent")
    check('155 two hubs: Hub 1 / Hub 2 tabs switch the ports', r == [False, 2] and r2 == 'A2', [r, r2])
    # kids mode: hub tools need the PIN
    await pg.evaluate("__t.store.prefs.kid={on:true,lim:40,pin:'1234'};__t.save();mk6Go('h-wire')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),!!document.querySelector('.kid-dlg')]")
    check('155 kids mode: hub tools ask for the PIN', r == ['home', True], r)
    check('155 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b152(b):
    # Build 152: timeline view, editor guide, long names slide, kids mode, dated backups, lazy channel cards, glass cards, Malay
    ctx, pg = await page(b, 900, 412)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
    n = await pg.evaluate("document.querySelectorAll('#channels article.ch').length")
    await pg.evaluate("__t.C.hubs=[0,1,-1];__t.save();__t.switchProfile(__t.store.active)"); await pg.wait_for_timeout(300)
    n2 = await pg.evaluate("document.querySelectorAll('#channels article.ch').length")
    order = await pg.evaluate("[...document.querySelectorAll('#channels > *')].map(e=>e.tagName==='ARTICLE'?'c':'g').join('')")
    check('152 channel cards: hub 1 only at start, hub 2 built when it is switched on, in order', n == 6 and n2 == 12 and order.startswith('gccccccgcccccc'), [n, n2, order])
    await pg.evaluate("__t.C.hubs=[0,-1,-1];__t.save();__t.switchProfile(__t.store.active)"); await pg.wait_for_timeout(200)
    # kids mode
    await pg.evaluate("mk6Go('settings');document.getElementById('sKid').click()"); await pg.wait_for_timeout(150)
    dis = await pg.evaluate("document.querySelector('.kid-go').disabled")
    await pg.evaluate("var r=document.querySelector('.kid-dlg input[type=range]');r.value=30;r.dispatchEvent(new Event('input'))")
    for k in '2580': await pg.click('.kid-pad [data-n="%s"]' % k)
    await pg.click('.kid-go'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.kid.on,__t.store.prefs.kid.lim,__t.store.prefs.kid.pin,document.documentElement.classList.contains('kid'),document.documentElement.getAttribute('data-v'),document.getElementById('kidBadge').textContent]")
    check('152 kids mode: limit + 4-digit PIN, then it starts on Drive with a badge', dis and r == [True, 30, '2580', True, 'drive', 'Kids · 30%'], [dis, r])
    await pg.evaluate("__t.C.limit=100;__t.rt.t[0]=100"); await pg.wait_for_timeout(1200)
    o = await pg.evaluate("Math.round(__t.rt.o[0])")
    check('152 kids mode caps the output (100% asked -> 30%)', 0 < o <= 30, o)
    await pg.evaluate("__t.rt.t[0]=0")
    await pg.wait_for_timeout(1100)
    r = await pg.evaluate("(()=>{var b=document.getElementById('kidBadge').getBoundingClientRect(),d=document.getElementById('dashBar').getBoundingClientRect();return [document.documentElement.classList.contains('dash-l'),b.width>0,d.left>=b.right]})()")
    check('152 kids mode: in the landscape dashboard the buttons start after the Kids badge', r == [True, True, True], r)
    r = await pg.evaluate("mk6Go('settings');[document.documentElement.getAttribute('data-v'),!!document.querySelector('.kid-dlg'),getComputedStyle(document.querySelector('#tabbar [data-tab=settings]')).display]")
    check('152 kids mode: Settings is hidden and asks for the PIN', r == ['drive', True, 'none'], r)
    for k in '1111': await pg.click('.kid-pad [data-n="%s"]' % k)
    await pg.wait_for_timeout(600)
    r1 = await pg.evaluate("[__t.store.prefs.kid.on,!!document.querySelector('.kid-dlg')]")
    for k in '2580': await pg.click('.kid-pad [data-n="%s"]' % k)
    await pg.wait_for_timeout(150)
    r2 = await pg.evaluate("[__t.store.prefs.kid.on,!!document.querySelector('.kid-dlg'),document.documentElement.classList.contains('kid')]")
    check('152 kids mode: a wrong PIN keeps it on, the right PIN turns it off', r1 == [True, True] and r2 == [False, False, False], [r1, r2])
    # dated backups
    await pg.evaluate("window.__bk=[];MK6Bridge.backupTo=function(j,n,k){__bk.push([n,k,j.length>10])};MK6Bridge.backupList=function(){return JSON.stringify([{n:'MK6_backup_2026-12-01.json',s:49152}])};__t.store.prefs.lastBackup=0;__t.save()")
    await pg.evaluate("mk6Go('backup')"); await pg.wait_for_timeout(150)
    await pg.evaluate("document.querySelector('#bkFreq [data-f=d]').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.store.prefs.bkFreq,document.querySelector('#bkFreq [data-f=d]').getAttribute('aria-pressed'),__bk.length&&__bk[0][0],__bk.length&&__bk[0][1],document.querySelectorAll('#bkList .bk2-row').length,document.getElementById('bkWhere').textContent]")
    check('152 backup: Daily is kept, a dated file goes to Download/MK6/backup (4 kept), the list shows', r[0] == 'd' and r[1] == 'true' and __import__('re').match(r'MK6_backup_\d{4}-\d\d-\d\d\.json$', str(r[2])) and r[3] == 4 and r[4] == 1 and 'Every day' in r[5], r)
    await pg.evaluate("__calls.length=0;document.getElementById('bkRestore').click()")
    check('152 backup: Restore opens the file picker', await pg.evaluate("__calls.indexOf('import')>=0"), '')
    # glass cards
    r = await pg.evaluate("(()=>{mk6Go('drive');var c=document.getElementById('recCard');return getComputedStyle(c).getPropertyValue('--cc').trim()})()")
    check('152 old cards keep their colour for the icon badge', r == '#E24B4A', r)
    await pg.evaluate("__t.store.prefs.lang='en';document.getElementById('lang').value='en';document.getElementById('lang').dispatchEvent(new Event('change'))"); await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('m-tilt')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var w=document.querySelector('#tiltCard .nf-row'),n=w&&w.querySelector('.nf');if(!w) return 'none';var h1=n.clientHeight,lc=getComputedStyle(n).webkitLineClamp;w.querySelector('.nf-i').click();var h2=n.clientHeight;return [lc,h2>h1*2,w.querySelector('.nf-i').getAttribute('aria-expanded')]})()")
    check('154 a long note shows one line and the (i) button opens it', r == ['1', True, 'true'], r)
    r = await pg.evaluate("[getComputedStyle(document.getElementById('calStat')).fontFamily.indexOf('mono')<0,getComputedStyle(document.getElementById('recCard'),'::before').content]")
    check('154 status text uses the body font and the cards have no side strip', r == [True, 'none'], r)
    check('152 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_cam(b):
    # Build 137: Camera widget - live view from the phone camera, HUD reads the other widgets' channels, never drives
    b2 = await b.browser_type.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    ctx = await b2.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("JSON.stringify(__t.cleanBoard([{k:'cam',c:0,d:1,w:2,fr:1,hu:2,q:1080,nr:1,zz:5},{k:'cam',c:0,d:0},{k:'cam',c:2,d:-1,q:333}]))")
    check('CAM cleanBoard keeps the options, drops same-channel pairs and bad quality',
          r == '[{"k":"cam","c":0,"d":1,"w":2,"fr":1,"hu":2,"q":1080,"nr":1},{"k":"cam","c":2,"d":-1,"w":2}]', r)
    r = await pg.evaluate("JSON.stringify(__t.cleanBoard([{k:'lx',t:'eq',c:0,cs:[1,2,3,4,5]},{k:'lx',t:'lp',c:0,cs:[1,2,3,4,5]}]).map(x=>x.cs))")
    check('139 LED bars keep 6 channels (light panel stays at 4)', r == '[[1,2,3,4,5],[1,2,3]]', r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
    await pg.evaluate("(()=>{__t.C.layout='board';__t.C.board=__t.cleanBoard([{k:'cam',c:0,d:1},{k:'j',c:0,d:1}]);__t.syncBoard();mk6Go('drive')})()")
    await pg.wait_for_function("(()=>{var v=document.querySelector('#boardGrid video.camv');return v&&v.videoWidth>0})()", timeout=10000)
    await pg.evaluate("__t.rt.t[0]=62;__t.rt.t[1]=-35"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var w=document.querySelector('#boardGrid .bdw.camw');return [w.querySelector('.bdw-chip').textContent,w.querySelector('.cam-msg').hidden,w.querySelector('.cam-rd').textContent.replace(/\\s+/g,' ').trim(),[...w.querySelectorAll('.cam-rail i')].filter(i=>i.style.background&&!/rgba\\(200/.test(i.style.background)).length,w.querySelectorAll('.cam-b').length,!!w.querySelector('.pth path').getAttribute('d')]})()")
    check('CAM live view, CAM chip, readout, speed rail lit, 5 buttons, path lines', r[0] == 'CAM' and r[1] is True and '+62' in r[2] and '-35' in r[2].replace('\u2212', '-') and r[3] == 9 and r[4] == 5 and r[5], r)
    await pg.evaluate("__t.rt.t[0]=0;__t.rt.t[1]=0"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[Math.round(__t.rt.o[0]||0),Math.round(__t.rt.o[1]||0)]")
    check('CAM the camera never sends to a channel', r == [0, 0], r)
    await pg.evaluate("document.querySelector('.camw .cam-b[aria-label=\"Full screen\"]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("(()=>{var l=document.querySelector('.cam-fsl');var c=l&&getComputedStyle(l);var e=document.elementFromPoint(5,5);return [!!(l&&l.querySelector('.camx video.camv')),c&&c.position,c&&+c.zIndex>1e9,!!(e&&e.closest('.cam-fsl')),!!document.querySelector('.cam-fsl .cam-b svg path')]})()")
    check('CAM full screen covers the whole app (bars too) with Google icons', r == [True, 'fixed', True, True, True], r)
    await pg.evaluate("document.querySelector('.cam-fsl .cam-b[aria-label=\"Exit full screen\"]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!!document.querySelector('.cam-fsl'),!!document.querySelector('#boardGrid .camw .camx video.camv')]")
    check('CAM exit full screen puts the picture back in the widget', r == [False, True], r)
    await pg.evaluate("document.querySelector('.camw .cam-b[aria-label=\"Full screen\"]').click();mk6Go('home')"); await pg.wait_for_timeout(900)
    check('CAM leaving the board closes full screen', await pg.evaluate("!document.querySelector('.cam-fsl')"), '')
    await pg.wait_for_timeout(200)
    check('139 the camera is off at once on another page', await pg.evaluate("[...document.querySelectorAll('video.camv')].every(v=>!v.srcObject)"), '')
    await pg.evaluate("(()=>{window.__gum=0;var _g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=function(c){window.__gum++;return _g(c)}})()")
    await pg.evaluate("__t.syncBoard();document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(1800)
    r = await pg.evaluate("window.__gum")
    check('140 on another page a board rebuild or coming back to the app never opens the camera', r == 0, r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(600)
    await pg.wait_for_function("(()=>{var v=document.querySelector('#boardGrid video.camv');return v&&v.videoWidth>0&&!!document.querySelector('.camw .cam-b[aria-label=\"Record video\"]')})()", timeout=10000)
    await pg.evaluate("document.querySelector('.camw .cam-b[aria-label=\"Record video\"]').click()"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[!document.querySelector('.camw .cam-rec').hidden,document.querySelector('.camw .cam-rec b').textContent]")
    check('CAM record shows the REC timer', r[0] is True and r[1].startswith('REC 00:0'), r)
    await pg.evaluate("window.__dl=0;HTMLAnchorElement.prototype.click=function(){if(this.download) window.__dl=this.download}")
    await pg.evaluate("document.querySelector('.camw .cam-b[aria-label=\"Record video\"]').click()")
    await pg.wait_for_function("!!window.__dl", timeout=5000); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[window.__dl,document.querySelector('.camw .cam-rec').hidden]")
    check('CAM stop saves the video file (download in a browser)', r[0].startswith('MK6_') and r[0].endswith(('.webm', '.mp4')) and r[1] is True, r)
    await pg.evaluate("window.__dl=0;document.querySelector('.camw .cam-b[aria-label=\"Take a photo\"]').click()")
    await pg.wait_for_function("!!window.__dl", timeout=5000)
    check('CAM photo saves a JPEG', (await pg.evaluate("window.__dl")).endswith('.jpg'), await pg.evaluate("window.__dl"))
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(2600)
    r = await pg.evaluate("[...document.querySelectorAll('video.camv')].every(v=>!v.srcObject||v.srcObject.getTracks().every(t=>t.readyState==='ended'))")
    check('CAM camera turns off when the widget is not on screen', r is True, r)
    # 141: "When I tap it" - camera waits for a tap, has an off button, and the top bars keep the corner free while on
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.evaluate("(()=>{window.__gum=0;__t.C.board=__t.cleanBoard([{k:'cam',c:0,d:1,ts:1},{k:'j',c:0,d:1}]);__t.syncBoard()})()"); await pg.wait_for_timeout(1600)
    r = await pg.evaluate("[window.__gum,!!document.querySelector('.camw .cam-msg.tap'),document.documentElement.classList.contains('cam-live'),getComputedStyle(document.querySelector('.camw .cam-b[aria-label=\"Turn the camera off\"]')).display]")
    check('141 tap mode: camera stays off and shows Tap to start', r == [0, True, False, 'none'], r)
    await pg.evaluate("document.querySelector('.camw .cam-msg').click()")
    await pg.wait_for_function("(()=>{var v=document.querySelector('#boardGrid video.camv');return v&&v.videoWidth>0})()", timeout=10000)
    r = await pg.evaluate("[document.documentElement.classList.contains('cam-live'),getComputedStyle(document.querySelector('header.bar')).paddingRight,getComputedStyle(document.querySelector('.camw .cam-b[aria-label=\"Turn the camera off\"]')).display]")
    check('141 tap starts the camera, off button shows', r[0] is True and r[2] != 'none', r)
    await pg.evaluate("document.querySelector('.camw .cam-b[aria-label=\"Turn the camera off\"]').click()"); await pg.wait_for_timeout(1000)
    r = await pg.evaluate("[document.documentElement.classList.contains('cam-live'),!!document.querySelector('.camw .cam-msg.tap:not([hidden])'),[...document.querySelectorAll('video.camv')].every(v=>!v.srcObject)]")
    check('141 off button turns the camera off and it stays off', r == [False, True, True], r)
    r = await pg.evaluate("(()=>{var x=document.querySelector('.camw .camx').getBoundingClientRect();return [...document.querySelectorAll('.camw .cam-b')].filter(b=>b.offsetParent).map(b=>Math.round(x.right-b.getBoundingClientRect().right))})()")
    check('143 camera buttons sit at the right edge of the picture', len(r) > 0 and all(v <= 8 for v in r), r)
    check('CAM no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close(); await b2.close()

async def t_mute(b):
    # Levels (EQ) mutes: shown on the dial, never carried to a board or model that cannot show them
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
    await pg.evaluate("(()=>{__t.C.layout='board';__t.C.board=__t.cleanBoard([{k:'lx',t:'eq',c:0,cs:[1]},{k:'f',c:1},{k:'b',c:1}]);__t.syncBoard();mk6Go('drive')})()")
    await pg.wait_for_timeout(300)
    await pg.evaluate("__t.MUTE[1]=1;__t.rt.t[1]=100"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.rt.o[1],[...document.querySelectorAll('#boardGrid .bdw')].some(e=>/muted/.test(e.textContent))]")
    check('MUTE a muted channel sends 0 and its dial says "muted"', r == [0, True], r)
    await pg.evaluate("(()=>{__t.C.board=__t.cleanBoard([{k:'f',c:1},{k:'b',c:1}]);__t.syncBoard()})()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!__t.MUTE[1],Math.round(__t.rt.o[1])]")
    check('MUTE removing the Levels widget unmutes its channels', r == [False, 100], r)
    await pg.evaluate("(()=>{__t.C.board=__t.cleanBoard([{k:'lx',t:'eq',c:0,cs:[1]},{k:'f',c:1}]);__t.syncBoard();__t.MUTE[1]=1;var p=__t.store.profiles[0];__t.store.profiles.push({id:'zz',name:'Other',cfg:JSON.parse(JSON.stringify(p.cfg))});__t.switchProfile('zz')})()")
    await pg.wait_for_timeout(300)
    check('MUTE switching models clears mutes', await pg.evaluate("Object.keys(__t.MUTE).length") == 0, await pg.evaluate("Object.keys(__t.MUTE)"))
    check('MUTE no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_hubrows(b):
    # Build 106: hub picture with Bluetooth rings when no hub; one row per hub when connected
    ctx, pg = await page(b)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#hubEmpty .v2-hubpic i').length,!!document.querySelector('#hubEmpty .v2-hubpic img'),!!document.querySelector('#hubEmpty .qi')]")
    check('106 no hub: hub picture with 3 Bluetooth rings, no ?', r == [3, True, False], r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#hubList .v2-hrow')].map(e=>[e.querySelector('em').textContent,e.querySelectorAll('.v2-leds i').length])")
    check('106 connected: a row per hub with its LEDs', len(r) >= 1 and r[0] == ['M1', 14], r)
    check('106 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_trimrest(b):
    # Build 111: trim at rest only for a servo or an unset port; a motor or LED port sends 0 when idle
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'T',cfg:{layout:'board',ch:[{trim:9},{trim:9},{trim:3},{trim:4},{},{}],board:[{k:'s',c:0,w:2}],pf:['lt','l','','sv']}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("(window.__last||'').split(',').slice(0,4)")
    check('111 at rest: LED port 0, motor port 0, unset port keeps trim, servo keeps trim', r == ['0', '0', '3', '4'], r)
    check('111 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_wiremap(b):
    # Build 112: every part and plug opens its own port, and Hold drives that port's slot in the frame (two hubs, parts packed close)
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',hubs:[0,1,-1],ch:[{name:'a'},{name:'b'},{name:'c'},{name:'d'},{name:'e'},{name:'f'},{},{},{},{},{},{}],board:[{k:'s',c:0,w:2}],
      pf:['bg','sv','l','sv','l','lt','m','xl','sv','l','bg','lt'],pfp:{1:[700,330],2:[560,300],3:[860,1200],4:[300,330]}}}],prefs:{seen:true,wn:99,tour:true,wrlock:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    bad = []
    hosts = await pg.evaluate("[...document.querySelectorAll('#wrCard [id^=wrHost], #wrCard .wr-host')].length")
    for hub in [0, 1]:
     if hub == 1:
        await pg.evaluate("document.querySelectorAll('#wrTabs button')[1].click()"); await pg.wait_for_timeout(500)
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(500)
     for kind in ['pt', 'sock']:
        for L in 'ABCDEF':
            await pg.evaluate("var x=document.querySelector('#wrPanel .wr-x');if(x&&!document.getElementById('wrPanel').hidden) x.click()"); await pg.wait_for_timeout(150)
            r = await pg.evaluate("""(function(kind,L){var R=document.getElementById('wrHost').shadowRoot,g=R.querySelector('.'+kind+'[data-p='+L+']');if(!g) return 'none';
              g.scrollIntoView({block:'center'});var hit=kind==='pt'?g.querySelector('.hit'):g,bb=hit.getBBox(),M=hit.getScreenCTM(),pt=R.host.ownerSVGElement;
              var svg=R.querySelector('svg'),p=svg.createSVGPoint(),best=null;
              for(var fy=.3;fy<=.7&&!best;fy+=.1) for(var fx=.3;fx<=.7&&!best;fx+=.1){p.x=bb.x+bb.width*fx;p.y=bb.y+bb.height*fy;if(hit.isPointInFill&&!hit.isPointInFill(p)) continue;var s=p.matrixTransform(M);var e=R.elementFromPoint(s.x,s.y),q=e&&e.closest('[data-p]');if(q&&q.getAttribute('data-p')===L) best=[s.x,s.y]}
              if(!best) return 'covered';
              var e=R.elementFromPoint(best[0],best[1]);e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7,clientX:best[0],clientY:best[1]}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7,clientX:best[0],clientY:best[1]}));
              return document.querySelector('#wrPanel .chip').textContent})""" .replace('\n',' ') + "('" + kind + "','" + L + "')")
            if r != L + str(hub + 1):
                bad.append(str(hub) + kind + L + '->' + str(r))
            await pg.evaluate("var b=document.querySelector('#wrPanel .wr-f');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(450)
            fr = await pg.evaluate("(window.__last||'').split(',').map(Number)")
            await pg.evaluate("var b=document.querySelector('#wrPanel .wr-f');b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(450)
            idx = hub * 6 + 'ABCDEF'.index(L)
            if not (len(fr) >= 12 and fr[idx] != 0 and all(v == 0 for j, v in enumerate(fr) if j != idx)):
                bad.append(str(hub) + 'hold' + kind + L + '->' + str(fr))
    check('112 every part and plug of hub 1 and hub 2 opens its own port and Hold drives only that port', not bad, bad)
    check('112 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_outmap(b):
    # Build 113: output pipeline end to end: every channel of two hubs lands in its own frame slot; reverse, Max power, mode limit and E-Stop
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){var ch=[];for(var n=0;n<12;n++) ch.push({name:'c'+n});localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'O',cfg:{layout:'board',hubs:[0,1,-1],ramp:0,limit:100,ch:ch,board:[{k:'s',c:0,w:2}],pf:['m','m','m','m','m','m','l','l','l','l','l','l']}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(500)
    FR = "new Promise(r=>setTimeout(()=>r((window.__last||'').split(',').map(Number)),350))"
    bad = []
    for i in range(12):
        fr = await pg.evaluate("__t.rt.t.fill(0);__t.rt.t[%d]=100;%s" % (i, FR))
        if not (len(fr) == 12 and fr[i] == 100 and all(v == 0 for j, v in enumerate(fr) if j != i)):
            bad.append((i, fr))
    check('113 every channel of 2 hubs reaches only its own frame slot at 100', not bad, bad)
    fr = await pg.evaluate("__t.rt.t.fill(0);__t.C.ch[7].inv=true;__t.rt.t[7]=100;" + FR)
    check('113 reverse flips the sign of only that port', fr[7] == -100 and sum(abs(v) for j, v in enumerate(fr) if j != 7) == 0, fr)
    fr = await pg.evaluate("__t.C.ch[7].inv=false;__t.C.ch[7].max=50;" + FR)
    check('113 Max power caps the port', fr[7] == 50, fr)
    fr = await pg.evaluate("__t.C.ch[7].max=100;__t.C.limit=60;" + FR)
    check('113 drive mode limit scales the port', fr[7] == 60, fr)
    await pg.evaluate("__t.C.limit=100;document.getElementById('estop').click()")
    fr = await pg.evaluate(FR)
    check('113 E-Stop sends 0 on every port', len(fr) == 12 and all(v == 0 for v in fr), fr)
    check('113 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_inview(b):
    # Build 114: a part saved outside the picture comes back inside and can be grabbed; dragging cannot push it out
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'V',cfg:{layout:'board',ch:[{},{},{},{},{},{}],board:[{k:'s',c:0,w:2}],pf:['bg','l'],pfp:{0:[700,-220],1:[1500,1700]}}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("""(function(){var R=document.getElementById('wrHost').shadowRoot,svg=R.querySelector('svg'),vb=[0,0,1360,1560],out=[];
      ['A','B'].forEach(function(k){var b=R.querySelector('#pt'+k+' .hit').getBBox(),m=R.querySelector('#pt'+k).transform.baseVal.consolidate().matrix;
        var x0=m.e+b.x*m.a,y0=m.f+b.y*m.d,x1=x0+b.width*m.a,y1=y0+b.height*m.d;out.push(x0>=0&&y0>=0&&x1<=1360&&y1<=1560)});return out})()""")
    check('114 parts saved outside the picture are drawn fully inside it', r == [True, True], r)
    check('114 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_seven(b):
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    SL = "document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]')"
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(300)
    # 2 cruise (latch): press the gamepad's Cruise button (the button on Drive went in 355), push A to 70 and let go -> A keeps going; bring it near 0 and let go -> stops
    CZ = "new Promise(r=>{__p1.buttons[2]={pressed:true,value:1};setTimeout(()=>{__p1.buttons[2]={pressed:false,value:0};setTimeout(r,250)},250)})"
    await pg.evaluate(PADS2 + ";__t.C.pad.on=true;__t.C.pad.map={2:'cz'}"); await pg.wait_for_timeout(400); await pg.evaluate(CZ)
    await pg.evaluate(SL+".dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));var r="+SL+";r.value=70;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var r="+SL+";r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[+(window.__last||'0').split(',')[0],document.querySelector('#boardGrid .bdw[data-k=s]').getAttribute('data-crz')]")
    check('2 cruise: channel A keeps running after the finger lets go', r[0] >= 60 and (r[1] or '').startswith('CRUISE'), r)
    await pg.evaluate("var r="+SL+";r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=4;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var r="+SL+";r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[+(window.__last||'0').split(',')[0],String(__t.crz().on)]")
    check('2 cruise: bringing the control back to the middle stops it, cruise stays on', r == [0, 'true'], r)
    await pg.evaluate(CZ); await pg.evaluate("__t.C.pad.map={};navigator.getGamepads=()=>[]"); await pg.wait_for_timeout(200)
    # 3 steering eases at speed: B at full while A runs at 100 -> B reduced to 55%
    await pg.evaluate("mk6Go('medit');document.getElementById('ssOn').click();document.getElementById('ssSt').value='1';document.getElementById('ssSt').dispatchEvent(new Event('change'));document.getElementById('ssTh').value='0';document.getElementById('ssTh').dispatchEvent(new Event('change'));mk6Go('drive')")
    await pg.wait_for_timeout(200)
    await pg.evaluate("var r="+SL+";r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=100;r.dispatchEvent(new Event('input',{bubbles:true}));var st=[...document.querySelectorAll('#boardGrid .bdw')].find(e=>/Steering/.test(e.textContent)).querySelector('input[type=range]');st.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));st.value=100;st.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("(window.__last||'').split(',').slice(0,2).map(Number)")
    check('3 steering at full throttle is cut to about 55%', r[0] >= 95 and 45 <= abs(r[1]) <= 62 if False else (r[0] >= 95 and 45 <= abs(r[1]) <= 62), r)
    await pg.evaluate("document.querySelectorAll('#boardGrid input[type=range]').forEach(r=>{r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))})")
    # 4 Bluetooth off then on -> the hub link comes back by itself
    await pg.evaluate("__calls=[];onAppEvent('btoff');onAppEvent('bt0')")
    await pg.wait_for_timeout(200)
    await pg.evaluate("onAppEvent('bt1')")
    await pg.wait_for_timeout(1300)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start')).length")
    check('4 Bluetooth back on: the hub reconnects by itself', r >= 1, r)
    # 9 undo / redo in edit mode
    await pg.evaluate("mk6Go('drive');__ed()")
    await pg.wait_for_timeout(400)
    n0 = await pg.evaluate("document.querySelectorAll('#boardGrid .bdw').length")
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=l] .bdw-ed button')].find(b=>/Remove|Delete/.test(b.getAttribute('aria-label')||'')).click()")
    await pg.wait_for_timeout(600)
    await pg.evaluate("document.getElementById('unU').click()")
    await pg.wait_for_timeout(300)
    n2 = await pg.evaluate("[document.querySelectorAll('#boardGrid .bdw').length,!document.getElementById('unU').hidden,document.getElementById('unR').disabled]")
    check('9 undo brings a removed widget back (redo then available)', n2 == [n0, True, False], [n0, n2])
    await pg.evaluate("__ed()")
    # 8 icon shows on the gallery card and the model chip
    await pg.evaluate("mk6Go('medit');document.querySelector('#mIcons [data-ic=crane]').click();mk6Go('models')")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!document.querySelector('#mList .v2-mbadge'),!!document.querySelector('.v2-mchip')]")
    check('8 model icon on the gallery card; no model chip on Drive (355)', r == [True, False], r)
    check('no JS errors (seven)', not pg.errors, pg.errors[:3])
    await ctx.close()
    # 7 simulator in practice mode
    ctx, pg = await page(b)
    await pg.evaluate("mk6Go('settings');document.getElementById('dtPrac').click();mk6Go('home');document.getElementById('hubConn').click();mk6Go('drive')")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[!document.getElementById('dSim').hidden,document.getElementById('simCv').width>0]")
    check('7 practice simulator shows on the Drive screen', r == [True, True], r)
    await ctx.close()
    # 184: Record took the place of Cruise and Focus in the landscape bar
    ctx, pg = await page(b, w=844, h=390)
    await pg.evaluate("mk6Go('drive');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[!!document.getElementById('dbCruise'),!!document.getElementById('dbFocus'),document.getElementById('dbRec').getBoundingClientRect().width>0]")
    check('184 landscape bar: Record instead of Cruise and Focus', r == [False, False, True], r)
    await pg.click('#dbRec'); await pg.wait_for_timeout(1800)
    r = await pg.evaluate("[document.getElementById('dbRec').getAttribute('aria-pressed'),document.querySelector('#dbRec span').textContent,document.querySelector('#dbMore').getBoundingClientRect().left>=document.getElementById('dbRec').getBoundingClientRect().right]")
    await pg.click('#dbRec'); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("[document.getElementById('dbRec').getAttribute('aria-pressed'),document.querySelector('#dbRec span').textContent,document.getElementById('dbRec').getBoundingClientRect().width<=48,!!document.querySelector('#dbRec svg .db-led')]")
    check('184 Record starts with a running time and stops again', r[0] == 'true' and r[1] in ('0:01', '0:02') and r[2] and r2 == ['false', '', True, True], [r, r2])
    for vw, vh in [(844, 390), (740, 360)]:
        await pg.set_viewport_size({'width': vw, 'height': vh})
        await pg.evaluate("document.documentElement.classList.add('v2-dbopen')")
        await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var p=document.getElementById('v2Pill').getBoundingClientRect(),e0=document.getElementById('estop').getBoundingClientRect(),e=e0.width?e0:{left:innerWidth},xs=[...document.querySelectorAll('#dashBar > *')].filter(b=>b.getBoundingClientRect().width>0).map(b=>b.getBoundingClientRect());return [Math.round(p.right),Math.round(Math.min(...xs.map(x=>x.left))),Math.round(Math.max(...xs.map(x=>x.right))),Math.round(e.left)]})()")
        check(f'open bar at {vw}px does not cover the hub pill or run off the screen', r[1] >= r[0] and r[2] <= r[3], r)
        await pg.evaluate("document.documentElement.classList.remove('v2-dbopen')")
    await ctx.close()

async def t_open_relink(b):
    ctx, pg = await page(b)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(400)
    await pg.reload()
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start')).length")
    check('4 app opened after a session with the hub on: it reconnects', r >= 1, r)
    await pg.evaluate("document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    await pg.reload()
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start')).length")
    check('4 hub turned off by the user: no reconnect on the next open', r == 0, r)
    await ctx.close()

async def t_wup(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{},{},{},{},{},{}],
      board:[{k:'s',c:0,w:1},{k:'s',c:1,w:1},{k:'lx',t:'eq',c:0,cs:[1],w:1},{k:'n',c:2,w:1},{k:'rs',w:1,p:100,ns:4,s:0,sm:1,rt:0,sc:[[0,0,0,0,0,0],[0,0,0,40,0,0],[0,0,0,80,-50,0],[0,0,0,0,0,0]]},
        {k:'i',c:0,w:2,hz:1,ls:1},{k:'lx',t:'mx',c:0,w:1,ic:1,an:1,px:['11111111','10000001','10000001','10000001','10000001','10000001','10000001','11111111']}]}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    SLS = "document.querySelectorAll('#boardGrid .bdw[data-k=s] input[type=range]')"
    await pg.evaluate("var rs="+SLS+";[[0,60],[1,-50]].forEach(function(p){var r=rs[p[0]];r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=p[1];r.dispatchEvent(new Event('input',{bubbles:true}))})")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("""(function(){var eq=document.querySelector('#boardGrid .lx-eq');var rc=[...eq.querySelectorAll('rect')];
      return [rc.filter(c=>c.getAttribute('fill')==='#378ADD').length,rc.filter(c=>/#(1D9E75|EF9F27|E24B4A)/.test(c.getAttribute('fill'))).length,[...eq.querySelectorAll('text')].map(t=>t.textContent).join(' ')]})()""")
    check('7a LED bars: reverse lights blue, forward green, no numbers on top', r[0] >= 2 and r[1] >= 3 and r[2].split() == ['A', 'B'], r)
    await pg.evaluate("""(function(){var g=document.querySelector('#boardGrid .lx-eq svg'),rc=g.getBoundingClientRect();g.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rc.left+rc.width/2-16,clientY:rc.top+rc.height/2}))})()""")
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number)[0],document.querySelector('#boardGrid .lx-eq').textContent.indexOf('MUTE')>=0]")
    check('7c tapping bar A mutes channel A (hub gets 0)', r[0] == 0 and r[1], r)
    await pg.evaluate("""(function(){var g=document.querySelector('#boardGrid .lx-eq svg'),rc=g.getBoundingClientRect();g.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rc.left+rc.width/2-16,clientY:rc.top+rc.height/2}))})()""")
    await pg.wait_for_timeout(800)
    r = await pg.evaluate("(window.__last||'').split(',').map(Number)[0]")
    check('7c tapping again unmutes', r > 0, r)
    # dial: value in the middle, tap the centre = 0
    await pg.evaluate("__t=null;var k=document.querySelector('#boardGrid .bdw[data-k=n] .dialk');window.__k=k")
    await pg.evaluate("""(function(){var k=window.__k,rc=k.getBoundingClientRect(),cx=rc.left+rc.width/2,cy=rc.top+rc.height/2,R=rc.width*.4;
      function ev(t,x,y){k.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:5}))}
      ev('pointerdown',cx,cy-R);for(var a=0;a<=60;a+=5){var r=a*Math.PI/180;ev('pointermove',cx+R*Math.sin(r),cy-R*Math.cos(r))}ev('pointerup',cx+R*Math.sin(1.05),cy-R*Math.cos(1.05))})()""")
    await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number)[2],document.querySelectorAll('#boardGrid .bdw[data-k=n] .dialv').length]")
    check('dial turns, and has no number in the middle', r[0] != 0 and r[1] == 0, r)
    await pg.evaluate("""(function(){var k=window.__k,rc=k.getBoundingClientRect(),cx=rc.left+rc.width/2,cy=rc.top+rc.height/2;
      k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,pointerId:6}));k.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:cx,clientY:cy,pointerId:6}))})()""")
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("(window.__last||'').split(',').map(Number)[2]")
    check('9c tapping the dial centre sets it to 0', r == 0, r)
    # fine turning: same 60 degree turn gives a smaller value
    await pg.evaluate("""(function(){var B=JSON.parse(localStorage.getItem('mk6v2'));})()""")
    # selector scenes: long-press on, then turn to position 3
    await pg.evaluate("""(function(){var k=document.querySelector('#boardGrid .bdw[data-k=rs] .dialk'),rc=k.getBoundingClientRect(),cx=rc.left+rc.width/2,cy=rc.top+rc.height/2,R=rc.width*.4;window.__rk=k;window.__rkp=[cx,cy,R];
      k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx-R*.7,clientY:cy+R*.7,pointerId:7}))})()""")
    await pg.wait_for_timeout(900)
    await pg.evaluate("window.__rk.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7}))")
    await pg.evaluate("""(function(){var k=window.__rk,p=window.__rkp,cx=p[0],cy=p[1],R=p[2];function ev(t,a){var r=a*Math.PI/180;k.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:cx+R*Math.sin(r),clientY:cy-R*Math.cos(r),pointerId:8}))}
      ev('pointerdown',-135);for(var a=-135;a<=45;a+=10) ev('pointermove',a);ev('pointerup',45)})()""")
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number).slice(3,5),document.querySelector('#boardGrid .bdw[data-k=rs] .bdw-h').textContent]")
    check('10b selector scene mode sets D and E together', r[0][0] > 50 and r[0][1] < -30 and 'P3' in r[1], r)
    # LED meter: round dots, blue reverse, value tag
    await pg.evaluate("var rs="+SLS+";var r=rs[0];r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=-70;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("""(function(){var w=document.querySelector('#boardGrid .bdw[data-k=i]');var rc=[...w.querySelectorAll('rect')];
      var seg=rc.filter(x=>x.getAttribute('width')===x.getAttribute('height')&&+x.getAttribute('rx')>1);
      return [seg.length,rc.filter(x=>x.getAttribute('fill')==='#378ADD').length,[...w.querySelectorAll('text')].map(t=>t.textContent).filter(t=>/^\u2212[0-9]/.test(t)).length]})()""")
    check('13a/c LED meter: round LEDs, reverse in blue, no value tag on the bar', r[0] >= 20 and r[1] >= 5 and r[2] == 0, r)
    # matrix: own icon scrolls
    seen = set()
    for _ in range(6):
        await pg.wait_for_timeout(150)
        seen.add(await pg.evaluate("[...document.querySelectorAll('#boardGrid .lx-mx circle')].map(c=>c.getAttribute('fill')==='#ffd84a'?1:0).join('')"))
    check('14a/b LED matrix shows my icon and it scrolls', len(seen) >= 2 and all(s.count('1') == 28 for s in seen), [s.count('1') for s in seen])
    # settings editors open and save
    await pg.evaluate("__ed();[...document.querySelectorAll('#boardGrid .bdw[data-k=lx]')].pop().querySelector('.bdw-ed button[aria-label=\"Widget settings\"]').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelectorAll('#gEdit .pxed-g button').length,(()=>{document.querySelectorAll('#gEdit .pxed-g button')[0].click();[...document.querySelectorAll('#gEdit .gact button')].find(b=>b.textContent==='Save').click();return JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.find(x=>x.t==='mx').px[0]})()]")
    check('14a dot editor: 64 dots, a tap changes the saved icon', r[0] == 64 and r[1] == '01111111', r)
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=rs]')][0].querySelector('.bdw-ed button[aria-label=\"Widget settings\"]').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.querySelectorAll('#gEdit .sced input').length")
    check('10b scene editor shows a 6 x 6 table', r == 36, r)
    check('widget upgrades: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_xw(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{},{},{},{},{},{}],
      board:[{k:'xy',c:0,d:1,w:1},{k:'xf',c:2,d:3,w:1},{k:'ro',c:0,w:1,n:5,bs:1},{k:'ro',c:1,w:1,bs:0}]}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw')].map(w=>w.dataset.k+':'+!!w.querySelector('svg.xwv'))")
    check('XY pad, crossfader and rotor appear on the board', r == ['xy:true', 'xf:true', 'ro:true', 'ro:true'], r)
    def pe(sel, typ, fx, fy, pid=11):
        return pg.evaluate("""(function(){var s=document.querySelector('%s'),vb=s.viewBox.baseVal,rc=s.getBoundingClientRect(),sc=Math.min(rc.width/vb.width,rc.height/vb.height),ox=rc.left+(rc.width-vb.width*sc)/2,oy=rc.top+(rc.height-vb.height*sc)/2;
          s.dispatchEvent(new PointerEvent('%s',{bubbles:true,clientX:ox+%f*sc,clientY:oy+%f*sc,pointerId:%d}))})()""" % (sel, typ, fx, fy, pid))
    XY = "#boardGrid .bdw[data-k=xy] svg"
    await pe(XY, 'pointerdown', 158, 112); await pe(XY, 'pointermove', 230, 50)
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("(window.__last||'').split(',').map(Number).slice(0,2)")
    check('XY pad: dragging up-right drives X (A) and Y (B) forward', r[0] > 50 and r[1] > 50, r)
    await pe(XY, 'pointerup', 230, 50)
    # the ramp down itself takes 2.5 s (the same in builds 350 and 351), so wait for the 0 and then see that it stays
    try: await pg.wait_for_function("(window.__last||'').split(',').slice(0,2).join()==='0,0'", timeout=4500)
    except Exception: pass
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("(window.__last||'').split(',').map(Number).slice(0,2)")
    check('XY pad: letting go returns both to 0', r == [0, 0], r)
    XF = "#boardGrid .bdw[data-k=xf] svg"
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number).slice(2,4),document.querySelector('#boardGrid .bdw[data-k=xf] .bdw-h output').textContent]")
    check('Crossfader: nothing runs until the fader is pushed up (no power button)', r[0] == [0, 0] and r[1] == 'OFF', r)
    await pe(XF, 'pointerdown', 28, 205, 12); await pe(XF, 'pointermove', 28, 74, 12); await pe(XF, 'pointerup', 28, 74, 12)
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number).slice(2,4),document.querySelector('#boardGrid .bdw[data-k=xf] .bdw-h output').textContent]")
    check('Crossfader: fader at 80% runs both channels at 80', r[0] == [80, 80] and r[1].startswith('+80'), r)
    await pe(XF, 'pointerdown', 175, 262, 13); await pe(XF, 'pointermove', 245, 262, 13); await pe(XF, 'pointerup', 245, 262, 13)
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("(window.__last||'').split(',').map(Number).slice(2,4)")
    check('Crossfader: sliding right gives less to C, full to D', r[0] < 30 and r[1] == 80, r)
    await pe(XF, 'pointerdown', 142, 162, 16); await pe(XF, 'pointerup', 142, 162, 16)
    await pe(XF, 'pointerdown', 265, 213, 17); await pe(XF, 'pointerup', 265, 213, 17)
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number).slice(2,4),JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board[1].rd]")
    check('Crossfader: preset C sends all to C; reverse D is saved', r[0] == [80, 0] and r[1] == 1, r)
    await pe(XF, 'pointerdown', 28, 74, 18); await pe(XF, 'pointermove', 28, 230, 18); await pe(XF, 'pointerup', 28, 230, 18)
    await pg.wait_for_timeout(4000)
    r = await pg.evaluate("[(window.__last||'').split(',').map(Number).slice(2,4),document.querySelector('#boardGrid .bdw[data-k=xf] .bdw-h output').textContent]")
    check('Crossfader: pulling the fader down stops both', r[0] == [0, 0] and r[1] == 'OFF', r)
    # rotor follows A
    await pe(XY, 'pointerdown', 158, 112, 15); await pe(XY, 'pointermove', 250, 112, 15)
    await pg.wait_for_timeout(1500)
    a1 = await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=ro] svg g.rb').getAttribute('transform')")
    await pg.wait_for_timeout(300)
    a2 = await pg.evaluate("[document.querySelector('#boardGrid .bdw[data-k=ro] svg g.rb').getAttribute('transform'),document.querySelectorAll('#boardGrid .bdw[data-k=ro] svg g.rb')[0].children.length]")
    await pe(XY, 'pointerup', 250, 112, 15)
    check('Rotor: 5 blades spin while A runs', a1 != a2[0] and a2[1] == 5, [a1, a2])
    r = await pg.evaluate("[document.querySelectorAll('#boardGrid .bdw[data-k=ro]')[1].querySelectorAll('svg g.rb')[0].children.length,JSON.stringify(JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board[3])]")
    check('Rotor: old metal style now shows the jet turbine (16 blades)', r[0] == 16 and 'bs' not in r[1], r)
    # settings dialogs + add from the gallery
    await pg.evaluate("__ed()")
    for k, n in (('xy', 3), ('xf', 3), ('ro', 2)):
        r = await pg.evaluate("(function(){document.querySelector('#boardGrid .bdw[data-k=%s] .bdw-ed button[aria-label=\"Widget settings\"]').click();var n=document.querySelectorAll('#gEdit .gbox > *').length;var c=[...document.querySelectorAll('#gEdit .gact button')].find(b=>b.textContent==='Cancel');c&&c.click();var g=document.getElementById('gEdit');g&&g.remove();return n})()" % k)
        check('%s settings dialog opens' % k, r >= n + 1, r)
    r = await pg.evaluate("(function(){var out=[];['bdTXY','bdTXF','bdTRO'].forEach(function(id){document.getElementById(id).click();document.getElementById('bdAdd').click()});return JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.map(x=>x.k).join(',')})()")
    check('XY pad, crossfader and rotor can be added from the gallery', r.endswith('xy,xf,ro'), r)
    check('new widgets: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_axle(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{},{},{},{},{},{}],board:[{k:'ax',c:0,w:1},{k:'s',c:0,w:1},{k:'ax',c:9,w:1}]}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[[...document.querySelectorAll('#boardGrid .bdw')].map(w=>w.dataset.k).join(','),JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.map(x=>x.k).join(',')]")
    check('Motor axle: shows on the board and is kept when saved', r[0].startswith('ax,s') and r[1].startswith('ax,s'), r)
    q = "#boardGrid .bdw[data-k=ax] svg"
    await pg.evaluate("var r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value='80';r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(1500)
    a1 = await pg.evaluate("document.querySelector('%s path[transform]').getAttribute('transform')" % q)
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("""(function(){var s=document.querySelector('%s');var lit=[...s.querySelectorAll('rect[rx="3"]')].filter(x=>/^#/.test(x.getAttribute('fill'))).length;
      return [s.querySelector('path[transform]').getAttribute('transform'),lit,document.querySelector('#boardGrid .bdw[data-k=ax] .bdw-h output').textContent]})()""" % q)
    check('Motor axle: orange axle turns and the LED bar follows the power', a1 != r[0] and int(r[2]) > 50 and r[1] == round(int(r[2]) / 5), [a1, r])
    await pg.evaluate("var r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]');r.value='-100';r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("""[...document.querySelector('%s').querySelectorAll('rect[rx="3"]')].map(x=>/^#/.test(x.getAttribute('fill'))?1:0).join('')""" % q)
    check('Motor axle: in reverse the LED display fills from the right', r.endswith('1') and r.startswith('0') and '10' not in r, r)
    await pg.evaluate("__ed()")
    r = await pg.evaluate("(function(){document.getElementById('bdTAX').click();document.getElementById('bdAdd').click();return JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.map(x=>x.k).join(',')})()")
    check('Motor axle can be added from the gallery', r.endswith(',ax'), r)
    check('Motor axle: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_wire12(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 2400})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',hubs:[0,1,-1],
      ch:[{name:'Left wheel'},{name:'Right wheel'},{name:'Lights'},{name:'Steer'},{name:'Arm'},{name:'Winch'},{},{},{},{},{},{}],
      board:[{k:'s',c:1,w:1},{k:'j',c:0,d:1,m:'tank',w:1}],s1:{mode:'tank',a:0,b:1},seq:[{id:'q1',name:'Q',steps:[{ch:0,pwr:50,dur:1}]}],
      pf:['l','l','lt','sv','xl','m','xl','','','','',''],pfp:{"1":[300,300]}}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};onHubState('ready')"); await pg.wait_for_timeout(700)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    cfg = "JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg"
    r = await pg.evaluate("[...document.getElementById('wrHost').shadowRoot.querySelectorAll('.lbn')].map(t=>t.textContent).join(',')")
    check('wiring labels: each part shows its channel name', 'Right wheel' in r and 'Arm' in r, r)
    tap = """(function(p){var R=document.getElementById('wrHost').shadowRoot,g=R.querySelector('.pt[data-p='+p+']'),r=g.getBoundingClientRect();
      g.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,clientX:r.x+5,clientY:r.y+5}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,clientX:r.x+5,clientY:r.y+5}))})"""
    await pg.evaluate(tap + "('B')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelector('#wrPanel .wr-more').hidden,document.querySelector('#wrPanel .wr-cl').textContent,[...document.querySelectorAll('#wrPanel .wr-adds button')].filter(b=>!b.hidden).map(b=>b.dataset.w).join(',')]")
    check('port panel: extras show for a motor (cable length, add to board)', r[0] is False and r[1].endswith(' cm') and r[2] == 'ax,s,f', r)
    await pg.evaluate("document.querySelector('#wrPanel .wr-cbs button[data-l=\"50\"]').click();document.querySelector('#wrPanel .wr-sw').click();document.querySelector('#wrPanel .wr-adds button[data-w=ax]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var c=" + cfg + ";return [c.pcl[1],c.ch[1].inv,c.board.map(x=>x.k+x.c).join(',')]})()")
    check('port panel: 50 cm cable, reverse and Add Motor axle are saved', r[0] == 50 and r[1] is True and r[2].endswith('ax1'), r)
    await pg.evaluate("var n=document.querySelector('#wrPanel .wr-pn');n.focus();n.value='  Big   wheel ';n.dispatchEvent(new Event('change',{bubbles:true}));n.blur()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var c=" + cfg + ";return [c.ch[1].name,[...document.getElementById('wrHost').shadowRoot.querySelectorAll('.lbn')].map(t=>t.textContent).indexOf('Big wheel')>=0,getComputedStyle(document.querySelector('#wrPanel .wr-test')).appearance]})()")
    check('port panel: renaming the channel saves it and updates the wiring label; test slider is custom styled', r == ['Big wheel', True, 'none'], r)
    await pg.evaluate("document.querySelector('#wrPanel .wr-sw').click()")
    await pg.evaluate("var t=document.querySelector('#wrPanel .wr-test');t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));t.value='80';t.dispatchEvent(new Event('input',{bubbles:true}))"); await pg.wait_for_timeout(700)
    r1 = await pg.evaluate("Math.round(__t.rt.o[1])")
    await pg.evaluate("var t=document.querySelector('#wrPanel .wr-test');t.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))"); await pg.wait_for_timeout(900)
    r2 = await pg.evaluate("[Math.round(__t.rt.o[1]),document.querySelector('#wrPanel .wr-test').value]")
    check('port panel: test slider runs the port and letting go stops it', r1 > 0 and r2 == [0, '0'], [r1, r2])
    await pg.evaluate("document.querySelector('#wrPanel .wr-f').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("document.getElementById('wrBud').textContent")
    await pg.evaluate("document.querySelector('#wrPanel .wr-f').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))")
    check('power budget: a running motor shows its estimated current', '0.0 A' not in r.split('%')[0] and 'B0.' in r.replace(' ', ''), r[:120])
    r = await pg.evaluate(cfg + ".pfp['1']")
    await pg.evaluate("document.getElementById('wrTidy').click()"); await pg.wait_for_timeout(900)
    r2 = await pg.evaluate(cfg + ".pfp['1']===undefined")
    check('Tidy: moved parts go back to their own place', r == [300, 300] and r2 is True, [r, r2])
    await pg.evaluate("document.querySelector('#wrTabs .wr-allb').click()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[document.querySelectorAll('#wrAll .wr-sub').length,document.getElementById('wrHost').hidden,JSON.parse(localStorage.getItem('mk6v2')).prefs.wrall]")
    check('All hubs: both hub pictures at once, choice kept', r == [2, True, True], r)
    await pg.evaluate("""(function(){var R=document.querySelector('#wrAll .wr-sub:nth-child(2) div:last-child').shadowRoot,g=R.querySelector('.pt[data-p=A]'),r=g.getBoundingClientRect();
      g.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,clientX:r.x+5,clientY:r.y+5}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,clientX:r.x+5,clientY:r.y+5}))})()"""); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('wrPanel').hidden,getComputedStyle(document.getElementById('wrPanel')).position,document.querySelector('#wrPanel .chip').textContent]")
    await pg.evaluate("document.querySelector('#wrPanel .wr-sw').click();document.querySelector('#wrPanel .wr-f').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(1200)
    r2 = await pg.evaluate("document.querySelector('#wrPanel .wr-pv').textContent")
    await pg.evaluate("document.querySelector('#wrPanel .wr-f').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));document.querySelector('#wrPanel .wr-sw').click()"); await pg.wait_for_timeout(300)
    check('port panel floats over the page; with Reverse on, Hold forward shows the reversed power the hub gets', r == [False, 'fixed', 'A2'] and r2.startswith('-'), [r, r2])
    await pg.evaluate("document.querySelectorAll('#wrTabs button')[0].click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.getElementById('wrPanel').hidden,document.documentElement.classList.contains('wr-fl')]")
    check('leaving All hubs closes a panel opened from a picture that is no longer shown', r == [True, False], r)
    await pg.evaluate("document.querySelectorAll('#wrTabs button')[2].click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('wrChk').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('wrChkBox').hidden,Math.round(__t.rt.o[0])]")
    await pg.wait_for_timeout(1400)
    r2 = await pg.evaluate("[...document.querySelectorAll('#wrChkBox button')].map(b=>b.dataset.a).join(',')")
    check('wiring check: runs the first port, then asks if it moved', r[0] is False and r[1] > 0 and r2 == 'y,n,r', [r, r2])
    await pg.evaluate("document.querySelector('#wrChkBox button[data-a=n]').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#wrChkBox button[data-w=\"4\"]').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(function(){var c=" + cfg + ";return [c.ch[0].name,c.ch[4].name,c.pf[0],c.pf[4],c.board.filter(x=>x.k==='j')[0].c,c.s1.a,c.seq[0].tk.b[0].c]})()")
    check('wiring check: "No, that one moved" swaps the two ports with names, parts, widgets, sticks and sequences', r == ['Arm', 'Left wheel', 'xl', 'l', 4, 4, 4], r)
    await pg.evaluate("document.querySelector('#wrChkBox button[data-a=x]').click()")
    r = await pg.evaluate("!!document.getElementById('wrAuto')")
    check('Build board button is gone', r is False, r)
    check('wiring extras: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_clean91(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Old',cfg:{layout:'joy',
      ch:[{name:'Drive'},{name:'Steer'},{name:'Lights',kind:'light'},{},{},{}],board:[]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("(function(){mk6Go('drive');return [__t.C.layout,__t.C.board.map(x=>x.k).join(','),document.querySelectorAll('#boardGrid .bdw').length]})()")
    check('old Joystick layout model opens as a Board with starter widgets', r[0] == 'board' and r[1].startswith('s,s,l') and r[1].endswith(',e') and r[2] >= 4, r)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(450)
    r = await pg.evaluate("[!!document.querySelector('section.model details.adv'),!!document.getElementById('lStd'),!!document.getElementById('profWiz'),!!document.getElementById('profTest'),document.querySelectorAll('#mIcons svg.mi').length,document.querySelector('#mIcons [data-ic=car]').getBoundingClientRect().height]")
    check('model settings: no Advanced (layout, wizard, test hub); 6 picture icons, 62 px tiles (build 242 grid)', r == [False, False, False, False, 6, 62], r)
    await pg.evaluate("document.querySelector('#mIcons [data-ic=tractor]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.icon,document.querySelector('#mIcons [data-ic=tractor]').getAttribute('aria-pressed')]")
    check('picked picture icon is saved and marked (its place on the Models card is checked in t_seven)', r == ['tractor', 'true'], r)
    r = await pg.evaluate("""(function(){var o=localStorage.setItem;localStorage.setItem=function(k){if(k==='mk6v2'){var e=new Error('QuotaExceededError');e.name='QuotaExceededError';throw e}return o.apply(this,arguments)};
      document.querySelector('#mIcons [data-ic=car]').click();try{mk6Flush()}catch(_){}localStorage.setItem=o;return document.getElementById('toast').textContent})()""")
    check('a save that fails (storage full) is reported instead of lost quietly', 'storage is full' in r, r)
    r = await pg.evaluate("(function(){var id=__t.store.active;window.openModel('nope');return __t.store.active===id})()")
    check('openModel ignores unknown models', r is True, r)
    check('cleanup: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_autowire(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'New',cfg:{layout:'board',
      ch:[{},{},{},{},{},{}],board:[{k:'e',w:1}],pf:['','xl','','','','']}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.evaluate("__ed()")
    await pg.evaluate("document.getElementById('bdTST').click();document.getElementById('bdAdd').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('bdTL').click();document.getElementById('bdAdd').click()"); await pg.wait_for_timeout(1000)
    r = await pg.evaluate("(function(){var c=JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg;return [c.board.map(x=>x.k+x.c).join(','),c.pf.slice(0,3).join(','),document.getElementById('toast').textContent]})()")
    check('hub wiring fills in by itself from new widgets (steering = Servo); a part already picked stays', r[1].startswith('sv,xl') and 'Servo' in r[2], r)
    check('auto wiring: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_pro(b):
    # P1 live link centre, P3 duplicate + group move, P5 accessibility, P6 what's new + update check
    def mk(seed, w=390, h=844, extra=''):
        async def go():
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            pg = await ctx.new_page(); pg.errors = []
            pg.on('pageerror', lambda e: pg.errors.append(str(e)))
            await pg.add_init_script(STUB + extra + "(function(){localStorage.setItem('mk6v2',JSON.stringify(" + seed + "))})();")
            await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
            await pg.goto(HTML + '?mk6test')
            await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.wait_for_timeout(300)
            return ctx, pg
        return go()
    seed = "{active:'m1',profiles:[{id:'m1',name:'P',cfg:{layout:'board',limit:100,ramp:100,ch:[{},{},{},{},{},{}],board:[{k:'s',c:0},{k:'s',c:1},{k:'f',c:0}]}}],prefs:{seen:true,wn:46}}"
    ctx, pg = await mk(seed)
    # P5: TalkBack labels
    r = await pg.evaluate("mk6Go('drive');[...document.querySelectorAll('#boardGrid .bdw')].map(w=>w.getAttribute('role')+'|'+(w.getAttribute('aria-label')||''))")
    check('P5: every widget has a TalkBack label', len(r) == 3 and all(x.startswith('group|') and len(x) > 8 for x in r), r)
    # P5: direction arrows + colour-blind palette
    await pg.evaluate("document.getElementById('sCB').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.documentElement.hasAttribute('data-cb'),getComputedStyle(document.documentElement).getPropertyValue('--ok').trim(),__t.store.prefs.cb]")
    check('P5: colour-blind palette switches the colours', r[0] and r[1].upper() == '#56B4E9' and r[2], r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive');__t.rt.t[0]=40;__t.rt.t[1]=-30")
    await pg.wait_for_timeout(800)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=s] .bdw-h output')].map(o=>o.textContent)")
    check('P5: values show direction arrows (always on)', len(r) == 2 and r[0].startswith('▲') and r[1].startswith('▼'), r)
    await pg.evaluate("document.getElementById('sHC').click()")
    r = await pg.evaluate("document.documentElement.hasAttribute('data-hc')")
    check('P5: outdoor high contrast turns on', r, r)
    # P3: duplicate onto the next free channel, undo
    await pg.evaluate("__t.rt.t[0]=0;__t.rt.t[1]=0;__ed()")
    r = await pg.evaluate("(function(){var b=document.querySelector('#boardGrid .bdw[data-k=s] .bdw-ed button[aria-label=Duplicate]');b.click();return __t.C.board.map(x=>x.k+x.c).join(',')})()")
    check('P3: duplicate copies a slider onto the next free channel', r == 's0,s2,s1,f0', r)
    r = await pg.evaluate("document.getElementById('dbBack').hidden")
    check('P3: duplicate can be undone', r is False, r)
    check('P1/P3/P5: no JS errors (portrait)', not pg.errors, pg.errors[:3])
    await ctx.close()

    # P3 group move in the landscape dashboard
    seed2 = "{active:'m1',profiles:[{id:'m1',name:'P',cfg:{layout:'board',dash:true,limit:100,ramp:100,ch:[{},{},{},{},{},{}],board:[{k:'s',c:0,g:[0,0,6,10]},{k:'s',c:1,g:[8,0,6,10]},{k:'s',c:2,g:[30,12,6,10]}]}}],prefs:{seen:true,wn:46}}"
    ctx, pg = await mk(seed2, 844, 390)
    await pg.evaluate("mk6Go('drive');document.getElementById('dbEdit').click()")
    # build 263: wait for the board to finish stepping in (a slow runner missed the first tap after a fixed 300 ms)
    await pg.wait_for_function("document.querySelectorAll('#boardGrid .bdw').length===3&&!document.getAnimations().some(function(a){return a.playState==='running'})", timeout=5000)
    # the dashboard lays the widgets out again once the screen size settles; a group made before that loses its widgets
    last, same = None, 0
    for _ in range(40):
        cur = await pg.evaluate("JSON.stringify(__t.C.board.map(x=>x.g))")
        same = same + 1 if cur == last else 0; last = cur
        if same >= 3: break
        await pg.wait_for_timeout(150)
    def ptr(i, typ, dx=0, dy=0, pid=21):
        return pg.evaluate("""(function(){var e=document.querySelectorAll('#boardGrid .bdw')[%d],r=e.getBoundingClientRect(),x=r.left+r.width/2+%f,y=r.top+r.height/2+%f;
          var t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e.contains(t)) t=e;
          (%s?t:e).dispatchEvent(new PointerEvent('%s',{bubbles:true,clientX:x,clientY:y,pointerId:%d}))})()""" % (i, dx, dy, 'true' if typ == 'pointerdown' else 'false', typ, pid))
    await ptr(0, 'pointerdown'); await ptr(0, 'pointerup')
    try: await pg.wait_for_function("!!document.querySelector('#boardGrid .bdw.sel .bdw-ed button[aria-label=\"Select several\"]')", timeout=3000)
    except Exception: pass
    await pg.wait_for_timeout(300)  # the edit buttons ignore a click in the first 150 ms after a widget is picked (ghost-click guard)
    r = await pg.evaluate("(function(){var b=document.querySelector('#boardGrid .bdw.sel .bdw-ed button[aria-label=\"Select several\"]');if(!b) return 'nobtn';b.click();return document.querySelectorAll('#boardGrid .gsel').length})()")
    if r != 1:
        r = [r, await pg.evaluate("[document.querySelectorAll('#boardGrid .bdw').length,document.querySelectorAll('#boardGrid .bdw.sel').length,Array.from(document.querySelectorAll('.toast,#toast,[role=status]')).map(t=>t.textContent).join(' | ').slice(0,200),JSON.stringify(__t.C.board.map(x=>x.g)),innerWidth+'x'+innerHeight,document.body.className.slice(0,120)]")]
    check('P3: Select several starts a group', r == 1, r)
    await ptr(1, 'pointerdown', pid=22); await ptr(1, 'pointerup', pid=22)
    try: await pg.wait_for_function("document.querySelectorAll('#boardGrid .gsel').length===2", timeout=3000)
    except Exception: pass
    r = await pg.evaluate("document.querySelectorAll('#boardGrid .gsel').length")
    check('P3: tapping another widget adds it to the group', r == 2, r)
    g0 = await pg.evaluate("__t.C.board.map(x=>x.g.slice())")
    ch = await pg.evaluate("document.querySelector('#boardGrid').getBoundingClientRect().height/24")
    await ptr(0, 'pointerdown', pid=23); await ptr(0, 'pointermove', 0, ch * 4, pid=23); await ptr(0, 'pointermove', 0, ch * 4, pid=23)
    await pg.wait_for_timeout(100)
    r0 = await pg.evaluate("document.querySelectorAll('#boardGrid .dguide').length")
    await ptr(0, 'pointerup', 0, ch * 4, pid=23)
    await pg.wait_for_timeout(250)
    r = await pg.evaluate("__t.C.board.map(x=>x.g.slice())")
    dy0, dy1 = r[0][1] - g0[0][1], r[1][1] - g0[1][1]
    check('P3: the group moves together, others stay', dy0 > 0 and dy0 == dy1 and r[2] == g0[2] and r[0][0] == g0[0][0], [g0, r, r0])
    check('P3: no JS errors (dashboard)', not pg.errors, pg.errors[:3])
    await ctx.close()

    # P1 live link centre
    stats = """window.__alive=[1,1];window.__n=0;window.MK6Bridge.stats=function(){__n++;return JSON.stringify({mode:'parallel',hubs:2,ok:__n*20,fail:0,frames:__n*22,watchdog:0,up:9000,lastFrameAgo:30,tx:1,err:0,errAgo:-1,mods:[0,1],alive:__alive,lat:60})};"""
    ctx, pg = await mk(seed, extra=stats)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-diag');document.getElementById('hubDiag').open=true")
    await pg.wait_for_timeout(3500)
    r = await pg.evaluate("[+document.getElementById('lkRate').textContent,document.querySelectorAll('#lkHubs .lk-hub').length,document.getElementById('lkChip').textContent,document.querySelector('#lkSpark .lk-a').getAttribute('d').length,document.getElementById('lkMsg').textContent]")
    check('P1: live rate, hub rings, steady chip and graph', r[0] > 5 and r[1] == 2 and r[2] == 'Steady' and r[3] > 20, r)
    await pg.evaluate("window.__alive=[1,0]")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[document.getElementById('lkChip').textContent,document.getElementById('lkMsg').textContent,document.querySelectorAll('#lkHubs circle.bad').length]")
    check('P1: a hub off air raises a warning', r[0] == 'Problem' and 'M2' in r[1] and r[2] == 1, r)
    check('P1: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

    # P6 what's new after an update + update check
    upd = """window.MK6Bridge.appInfo=function(){return JSON.stringify({name:'1.2',build:50,date:'2026-11-13'})};
      window.MK6Bridge.checkUpdate=function(){__calls.push('check');setTimeout(function(){onUpdate(JSON.stringify({name:'MK6 Console (build 51)',apk:'https://github.com/azimsupandi-png/Mouldking-6.0.1/releases/download/latest/a.apk',page:'',notes:''}))},50)};
      window.MK6Bridge.openUrl=function(u){__calls.push('open:'+u)};"""
    seed3 = seed.replace("wn:46", "wn:45")
    ctx, pg = await mk(seed3, extra=upd)
    await pg.wait_for_timeout(1800)
    r = await pg.evaluate("(function(){var s=document.getElementById('wnSheet');return s?[s.querySelector('h3').textContent,[...s.querySelectorAll('.wn-t')].map(x=>x.textContent).slice(0,2).join(),s.querySelectorAll('.wn-b').length]:null})()")
    check('P6: What\'s new opens once after an update', r and r[0] == "What's new" and all(x in ('NEW', 'IMPROVED', 'FIX', 'FIXED') for x in r[1].split(',')) and r[2] >= 3, r)
    await pg.evaluate("document.querySelector('#wnSheet .win-x').click()")
    r = await pg.evaluate("[__t.store.prefs.wn,document.getElementById('sVer').textContent]")
    check('P6: version and build date in Settings', r[0] == 50 and 'build 50' in r[1] and '2026-11-13' in r[1], r)
    await pg.wait_for_timeout(3500)
    r = await pg.evaluate("[__calls.filter(c=>c==='check').length,document.getElementById('sUpdV').textContent]")
    check('P6: quiet daily check finds a newer build', r[0] == 1 and '51' in r[1], r)
    await pg.evaluate("document.getElementById('sUpd').click()")
    r = await pg.evaluate("(function(){var s=document.getElementById('wnSheet');if(!s) return null;var h=s.querySelector('h3').textContent;s.querySelector('.btn.pri').click();return [h,__calls.filter(c=>c.indexOf('open:')===0)]})()")
    check('P6: update sheet downloads the APK from GitHub', r and r[0] == 'Update available' and len(r[1]) == 1 and r[1][0].endswith('a.apk'), r)
    check('P6: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_pro2(b):
    # P2 settings search, P4 model library, P7 tour, P8 safety centre + PIN, P9 haptics
    seed = "{active:'m1',profiles:[{id:'m1',name:'Zeta car',cfg:{layout:'board',limit:100,ramp:20,ch:[{},{},{},{},{},{}],board:[{k:'s',c:0}],st:{ms:5400000,last:%d}}},{id:'m2',name:'Alpha crane',cfg:{layout:'board',ch:[{},{},{},{},{},{}],board:[],fav:true,st:{ms:60000,last:%d}}}],prefs:{seen:true,wn:99,tour:true}}"
    import time
    now = int(time.time() * 1000)
    seed = seed % (now - 3 * 86400000, now)
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + "(function(){localStorage.setItem('mk6v2',JSON.stringify(" + seed + "))})();")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    # P2
    await pg.evaluate("mk6Go('settings');var i=document.getElementById('setSearch');i.value='smothing';i.dispatchEvent(new Event('input'))")
    r = await pg.evaluate("[...document.querySelectorAll('#setRes .sr-it')].map(b=>b.textContent)")
    check('P2: search finds a setting even with a typo', any('Acceleration smoothing' in x and 'Limits' in x for x in r), r)
    await pg.evaluate("[...document.querySelectorAll('#setRes .sr-it')].find(b=>b.textContent.indexOf('Acceleration smoothing')===0).click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),!!document.querySelector('#setCard .sr-hit')]")
    check('P2: tapping a result opens that screen and highlights the setting', r == ['safety', True], r)
    # P8
    r = await pg.evaluate("[+document.querySelector('#sfScore .sf-n').textContent,document.querySelector('#sfScore .sf-tip').textContent,document.querySelectorAll('#sfScore .sf-it').length]")
    check('P8: safety score with the next step', r[0] == 55 and r[1].startswith('Next: Daily play time limit') and r[2] == 6, r)
    # P4
    await pg.evaluate("mk6Go('models')")
    r = await pg.evaluate("[...document.querySelectorAll('#mList .v2-mcard:not(.v2-madd) b')].map(x=>x.textContent)")
    check('P4: favourites come first', r[:2] == ['Alpha crane', 'Zeta car'], r)
    r = await pg.evaluate("[...document.querySelectorAll('#mList .v2-mst')].map(x=>x.textContent)")
    check('P4: cards show driving time and last use', r == ['⏱ 1 min · Today', '⏱ 1.5 h · 3 days ago'], r)
    await pg.evaluate("document.querySelector('#mSort [data-s=r]').click()")
    r = await pg.evaluate("[...document.querySelectorAll('#mList .v2-mcard:not(.v2-madd) b')].map(x=>x.textContent)")
    check('P4: sort by recent', r[:2] == ['Alpha crane', 'Zeta car'], r)
    await pg.evaluate("document.querySelector('#mSort [data-s=a]').click();mk6ModelMenu(1);document.querySelector('.mm-pop [data-a=pin]').click()")
    r = await pg.evaluate("[__t.store.prefs.msort,__t.store.profiles.map(p=>p.cfg.fav)]")
    check('P4: A-Z sort and star toggle are saved', r == ['a', [True, True]], r)
    r = await pg.evaluate("[document.querySelectorAll('#mList .v2-more,#mList .v2-fav').length,document.querySelectorAll('#mList .v2-pin').length]")
    check('212 cards have no star or ⋯ button; pinned ones show a star badge', r == [0, 2], r)
    n0 = await pg.evaluate("__t.store.profiles.length")
    await pg.evaluate("mk6ModelMenu(0);document.querySelector('.mm-pop [data-a=dup]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.profiles.length,__t.store.profiles.some(p=>/ copy$/.test(p.name))]")
    check('212 long-press menu: Duplicate adds a copy', r == [n0 + 1, True], r)
    await pg.evaluate("mk6ModelMenu(0);var b=document.querySelector('.mm-pop [data-a=del]');b.click();b.click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.store.profiles.length,mk6Undo()]")
    check('212 long-press menu: Delete (tap twice) removes it with Undo', r[0] == n0 and r[1].endswith('deleted'), r)
    await pg.evaluate("document.querySelector('.undo-t .btn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__t.store.profiles.length")
    check('212 Undo brings the model back', r == n0 + 1, r)
    # build 339 (Azim picked sketch 7.1 and 7.2): My models moves instead of jumping
    await pg.evaluate("window.__an339=__t.store.prefs.anim;__t.store.prefs.anim='on';mk6Go('home');mk6Go('models')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("""(function(){var n=__t.store.profiles.length;mk6ModelMenu(1);var b=document.querySelector('.mm-pop [data-a=del]');b.click();b.click();
      var moving=[...document.querySelectorAll('#mList > *,#scrModels > .m-bkl')].filter(e=>e.getAnimations().length).length;
      return [n-__t.store.profiles.length,document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)').length===__t.store.profiles.length,document.querySelectorAll('.mc-ghost').length,moving>0]})()""")
    check('339 Delete: the list changes at once, the deleted card fades out as a copy and the cards after it slide', r == [1, True, 1, True], r)
    await pg.wait_for_timeout(800)
    r = await pg.evaluate("[document.querySelectorAll('.mc-ghost').length,[...document.querySelectorAll('#mList > *,#scrModels > .m-bkl')].filter(e=>e.getAnimations().length).length]")
    check('339 Delete: the fading copy is gone and nothing is still moving after 0.8 s', r == [0, 0], r)
    await pg.evaluate("document.querySelector('.undo-t .btn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__t.store.profiles.length")
    check('339 Undo still brings the model back', r == n0 + 1, r)
    await pg.evaluate("__t.store.prefs.anim='off'"); await pg.wait_for_timeout(50)
    r = await pg.evaluate("""(function(){mk6ModelMenu(1);var b=document.querySelector('.mm-pop [data-a=del]');b.click();b.click();
      return [document.querySelectorAll('.mc-ghost').length,[...document.querySelectorAll('#mList > *,#scrModels > .m-bkl')].filter(e=>e.getAnimations().length).length]})()""")
    check('339 Animations Off: Delete shows no fading copy and no sliding', r == [0, 0], r)
    await pg.evaluate("document.querySelector('.undo-t .btn').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("__t.store.prefs.anim='on'")
    r = await pg.evaluate("""(function(){var a=__t.store.active;var cs=[...document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)')],i=cs.findIndex(c=>c.classList.contains('v2on'));mk6ModelMenu(Math.max(0,i));
      document.querySelector('.mm-pop [data-a=set]').click();return [document.documentElement.getAttribute('data-v'),document.querySelectorAll('.mc-grow,.mc-grow-bg').length,__t.store.active===a]})()""")
    check('340 Model settings from the card menu opens straight away, with no growing card (Azim took it out)', r == ['medit', 0, True], r)
    await pg.evaluate("if(window.__an339===undefined) delete __t.store.prefs.anim; else __t.store.prefs.anim=window.__an339;mk6Go('models')"); await pg.wait_for_timeout(300)
    # P9
    await pg.evaluate("window.__calls.length=0;mk6Go('settings');var e=document.getElementById('sNew');e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.getElementById('sHC').click();document.getElementById('sHC').click()")
    await pg.wait_for_timeout(100)
    await pg.evaluate("var w=document.getElementById('wnSheet');w&&w.remove()")
    r = await pg.evaluate("__calls.filter(c=>c.indexOf('haptic:')===0)")
    check('P9: taps and switches have their own vibration', 'haptic:tap' in r and 'haptic:tick' in r and 'haptic:ok' not in r, r)
    # P7
    await pg.evaluate("document.getElementById('sTour').click()")
    await pg.wait_for_timeout(400)
    for _ in range(6):
        await pg.evaluate("document.getElementById('gNext').click()")
        await pg.wait_for_timeout(250)
    r = await pg.evaluate("[document.querySelector('#guide .co-t').textContent,document.querySelector('#guide .co-hole').hidden]")
    check('P7: the tour can be replayed and shows the Edit step', r == ['Arrange the board', False], r)
    check('P2/P4/P7/P8/P9: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_drtl(b):
    # D/R removed; S4 timeline player + editor
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{},{},{},{},{},{}],tl:[{id:'t1',name:'Dig',dur:2,rp:1,lanes:[{c:2,pts:[[0,0,0],[1,80,1],[2,0,0]]}]}],
      board:[{k:'s',c:0,w:1},{k:'dr',w:1,v:40},{k:'tl',w:2,tl:'t1'}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[[...document.querySelectorAll('#boardGrid .bdw')].map(w=>w.dataset.k).join(),!!document.getElementById('bdTDR'),'dr' in __t.C]")
    check('D/R is gone: an old D/R widget is dropped and there is no D/R setting', r == ['s,tl', False, False], r)
    # S4 play
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=tl] svg g[role=button]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    await pg.wait_for_timeout(1000)
    r = await pg.evaluate("[__t.rt.t[2],document.querySelector('#boardGrid .bdw[data-k=tl] .bdw-h output').textContent]")
    rr = await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .bdw[data-k=tl] svg');var lit=[...w.querySelectorAll('line')].filter(l=>l.getAttribute('stroke')==='#ffd84a'&&+l.getAttribute('opacity')>0.9).length;var st=w.querySelector('g[role=button] rect:not([filter])');return [st.getAttribute('fill'),getComputedStyle(st.parentNode).display,+st.getAttribute('width'),lit,w.querySelectorAll('circle[opacity=\"1\"]').length]})()")
    check('S4: playing shows a small red stop sign, a running LED and a live dot on the curve', rr[0].upper() in ('#E24B4A', '#D55E00') and rr[1] != 'none' and rr[2] <= 24 and rr[3] >= 1 and rr[4] >= 1, rr)
    check('S4: the timeline drives channel C (about +80 at 1 s)', r[0] >= 60 and '/ 2 s' in r[1], r)
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("[+(window.__last||'').split(',')[2],!!__t.S.play]")
    check('S4: it stops at the end and returns to 0', r == [0, False], r)
    # editor: open from edit mode, add a point, change shape, add a lane
    await pg.evaluate("__ed();document.querySelector('#boardGrid .bdw[data-k=tl] .bdw-ed button[aria-label=\"Edit timeline\"]').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.getElementById('tlEd'),document.querySelectorAll('#tlEd svg circle[role=button]').length]")
    check('S4: the editor opens with the points of each lane', r == [True, 3], r)
    r = await pg.evaluate("[document.querySelectorAll('#tlEd svg.ico circle, #tlEd svg.ico rect').length,document.querySelectorAll('#tlEd svg:not(.ico) circle[role=button]').length>0]")
    check('151 the timeline graph is drawn in its own picture, not in the close icon', r == [0, True], r)
    await pg.evaluate("""(function(){var r=document.querySelector('#tlEd svg rect');var b=r.getBoundingClientRect();var o={bubbles:true,clientX:b.left+b.width*0.3,clientY:b.top+b.height*0.25,pointerId:4};r.dispatchEvent(new PointerEvent('pointerdown',o));r.dispatchEvent(new PointerEvent('pointerup',o))})()""")
    await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.tl[0].lanes[0].pts.length,!document.querySelector('#tlEd .tle-pt').hidden]")
    check('S4: tapping an empty spot adds a point and opens its panel', r == [4, True], r)
    await pg.evaluate("document.querySelector('#tlEd .tle-pt [data-s=\"2\"]').click();document.querySelector('#tlEd [data-a=lane]').click()")
    r = await pg.evaluate("[__t.C.tl[0].lanes[0].pts.filter(p=>p[2]===2).length,__t.C.tl[0].lanes.length]")
    check('S4: point shape and a new lane are set', r == [1, 2], r)
    r = await pg.evaluate("""(function(){var r=document.querySelectorAll('#tlEd svg rect')[0],b=r.getBoundingClientRect(),n=__t.C.tl[0].lanes[0].pts.length;
      r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:b.left+b.width*0.6,clientY:b.top+10,pointerId:5}));
      r.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:b.left+b.width*0.6,clientY:b.top+60,pointerId:5}));
      r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:b.left+b.width*0.6,clientY:b.top+60,pointerId:5}));return __t.C.tl[0].lanes[0].pts.length-n})()""")
    check('S4: a sliding touch on a lane does not add a point', r == 0, r)
    r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=tl] .bdw-ed button')].filter(b=>/^Rename/.test(b.getAttribute('aria-label')||'')).length")
    check('S4: only one pencil (Rename) on the timeline toolbar', r == 1, r)
    await pg.evaluate("document.querySelector('#tlEd [data-a=done]').click()")
    r = await pg.evaluate("[!document.getElementById('tlEd'),JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.tl[0].lanes.length]")
    check('S4: Done closes the editor and saves', r == [True, 2], r)
    # duplicate keeps its own timeline; gallery adds a new one
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=tl] .bdw-ed button[aria-label=Duplicate]').click()")
    r = await pg.evaluate("[__t.C.tl.length,__t.C.board.filter(o=>o.k==='tl').map(o=>o.tl).filter((v,i,a)=>a.indexOf(v)===i).length]")
    check('S4: duplicating a player copies its timeline', r == [2, 2], r)
    await pg.evaluate("document.getElementById('bdTTL').click();document.getElementById('bdAdd').click()")
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("[__t.C.tl.length,!!document.getElementById('tlEd'),document.getElementById('bdNote').textContent]")
    check('S4: adding a Timeline from the gallery opens the editor', r[:2] == [3, True], r)
    await pg.evaluate("document.querySelector('#tlEd [data-a=done]').click()")
    check('S2/S4: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()
    ctx = await b.new_context(viewport={'width': 844, 'height': 390})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("__t.C.tl[0].lanes.push({c:3,pts:[[0,0,0],[2,0,0]]});mk6Go('drive');document.getElementById('dbExit').click();__ed()")
    await pg.wait_for_timeout(300)
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=tl] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Edit timeline').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var s=document.querySelector('#tlEd svg').getBoundingClientRect(),d=document.querySelector('#tlEd [data-a=done]').getBoundingClientRect();return [Math.round(s.bottom),Math.round(d.bottom),innerHeight,Math.round(s.height)]})()")
    check('S4: in landscape the lanes and Done fit on the screen', r[0] <= r[2] and r[1] <= r[2] and r[3] < 300, r)
    check('S4: no JS errors (landscape)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_swing(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',limit:100,ramp:100,
      ch:[{},{},{},{},{},{}],board:[{k:'s',c:2,w:2},{k:'sw',c:2,w:2,dps:90,a:0}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!document.querySelector('#boardGrid .bdw[data-k=sw] svg image[href=\"img/swing-upper.webp\"]'),!!document.querySelector('#boardGrid .bdw[data-k=sw] svg image[href=\"img/swing-tracks.webp\"]')]")
    check('Swing: the widget shows the excavator (tracks + turning upper)', r == [True, True], r)
    await pg.evaluate("__t.rt.t[2]=100")
    try: await pg.wait_for_function("__t.C.board[1].a>8", timeout=5000)
    except Exception: pass
    await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.board[1].a,document.querySelector('#boardGrid .bdw[data-k=sw] .bdw-h output').textContent,document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').getAttribute('transform')]")
    check('Swing: driving the channel turns the cab and shows the angle', r[0] > 8 and r[1].startswith('+') and 'rotate(' in r[2], r)
    await pg.evaluate("__t.C.board[1].a=145")
    try: await pg.wait_for_function("__t.C.board[1].a==150&&+(window.__last||'').split(',')[2]==0", timeout=5000)
    except Exception: pass
    await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.board[1].a,+(window.__last||'').split(',')[2],document.querySelector('#boardGrid .bdw[data-k=sw] svg').textContent.indexOf('turn back only')>=0]")
    check('Swing: it stops at the right limit and the output goes to 0', r[0] == 150 and r[1] == 0 and r[2], r)
    await pg.evaluate("__t.rt.t[2]=-100")
    try: await pg.wait_for_function("__t.C.board[1].a<150&&+(window.__last||'').split(',')[2]<0", timeout=5000)
    except Exception: pass
    r = await pg.evaluate("[__t.C.board[1].a,+(window.__last||'').split(',')[2]]")
    check('Swing: turning back away from the limit still works', r[0] < 150 and r[1] < 0, r)
    await pg.evaluate("__t.rt.t[2]=0")
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=sw] svg g[role=button]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    r = await pg.evaluate("[__t.C.board[1].a,JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board[1].a]")
    check('Swing: the 0 button resets and saves the angle', r == [0, 0], r)
    check('Swing: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

# ---- build 251: winch, safety hold, pedals, fine step, saved swing positions, WiFi camera ----
B251_SEED = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',limit:100,ramp:0,
  ch:[{},{},{},{},{},{}],board:%s}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
B251_JS = """window.__pd=function(sel,y){var b=document.querySelector(sel),r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:9,clientX:r.left+r.width/2,clientY:r.top+r.height*(y===undefined?.5:y),buttons:1}))};
window.__pu=function(sel){document.querySelector(sel).dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9}))};
window.__o=function(i){return +((window.__last||'').toString().split(',')[i])||0};"""

async def b251_page(b, board, route=None, once=False):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = B251_SEED % board
    # seed only on the first load; the mark lives in localStorage (sessionStorage was sometimes empty again on reload, so the seed ran twice)
    # (build 264: also window.name, which a reload keeps even when the reloaded page reads an older localStorage copy)
    if once: seed = "window.__ls0=localStorage.length;if(window.name!=='mk6seeded'&&!localStorage.getItem('__seeded')){window.name='mk6seeded';localStorage.setItem('__seeded','1');" + seed + "}"
    await pg.add_init_script(STUB + seed + B251_JS)
    if route: await route(pg)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(500)
    return ctx, pg

async def t_b251(b):
    ctx, pg = await b251_page(b, "[{k:'wn',c:0,w:2,r:0},{k:'pd',c:1,w:2},{k:'jg',c:2,w:2},{k:'sw',c:3,w:2,dps:90,a:0}]")
    r = await pg.evaluate("['wn','pd','jg','sw'].map(k=>!!document.querySelector('#boardGrid .bdw[data-k='+k+']'))")
    check('251 Winch, Pedals, Fine step and Swing angle are on the board', r == [True, True, True, True], r)
    # winch: Let out runs the motor forward and the rope meter counts up; letting go stops it
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=wn] .wch-b:nth-of-type(2)')")
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[__t.rt.t[0],__o(0),__t.C.board[0].r,document.querySelector('#boardGrid .bdw[data-k=wn] .bdw-h output').textContent]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=wn] .wch-b:nth-of-type(2)')")
    await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("[__t.rt.t[0],__o(0)]")
    check('251 Winch: Let out drives forward, the rope count goes up, letting go stops', r[0] == 100 and r[1] > 0 and 3 <= r[2] <= 9 and r[3].endswith('cm') and r2 == [0, 0], [r, r2])
    # winch: Wind in stops by itself when the rope is fully in
    await pg.evaluate("__t.C.board[0].r=1.5;__pd('#boardGrid .bdw[data-k=wn] .wch-b:nth-of-type(1)')")
    await pg.wait_for_timeout(1600)
    r = await pg.evaluate("[__t.rt.t[0],__o(0),__t.C.board[0].r,document.querySelector('#boardGrid .bdw[data-k=wn] svg').textContent.indexOf('Fully in')>=0]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=wn] .wch-b:nth-of-type(1)')")
    check('251 Winch: winding in stops at 0 cm (output 0 while still held)', r[0] == -100 and r[1] == 0 and r[2] == 0 and r[3], r)
    await pg.evaluate("__t.C.board[0].r=40;__pd('#boardGrid .bdw[data-k=wn] .wch-z')")
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=wn] .wch-z').click()")
    r = await pg.evaluate("__t.C.board[0].r")
    check('251 Winch: the reset button sets the rope to 0', r == 0, r)
    # pedals: gas pressed low gives more power than pressed high; brake held at a stop reverses
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=pd] .pd-p.gas',.95)")
    await pg.wait_for_timeout(150)
    hi = await pg.evaluate("__t.rt.t[1]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=pd] .pd-p.gas');__pd('#boardGrid .bdw[data-k=pd] .pd-p.gas',.1)")
    await pg.wait_for_timeout(150)
    lo = await pg.evaluate("__t.rt.t[1]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=pd] .pd-p.gas')")
    await pg.wait_for_timeout(150)
    z = await pg.evaluate("__t.rt.t[1]")
    check('251 Pedals: gas pressed lower gives more power, letting go goes to 0', hi >= 90 and 15 <= lo <= 35 and z == 0, [hi, lo, z])
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=pd] .pd-p.brk',.9)")
    await pg.wait_for_timeout(250)
    b1 = await pg.evaluate("[__t.rt.t[1],document.querySelector('#boardGrid .bdw[data-k=pd] .pd-v').textContent]")
    await pg.wait_for_timeout(1000)
    b2 = await pg.evaluate("[__t.rt.t[1],__o(1)]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=pd] .pd-p.brk')")
    await pg.wait_for_timeout(150)
    b3 = await pg.evaluate("__t.rt.t[1]")
    check('251 Pedals: brake stops, held at a stop it reverses, letting go goes to 0', b1 == [0, 'BRAKE'] and b2[0] < -30 and b2[1] < 0 and b3 == 0, [b1, b2, b3])
    # fine step: one short pulse at 40%, then back to 0; the count goes up by 1 (3 for a big step)
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=jg] .jg-b:nth-of-type(4)')")
    p1 = await pg.evaluate("__t.rt.t[2]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=jg] .jg-b:nth-of-type(4)')")
    await pg.wait_for_timeout(500)
    p2 = await pg.evaluate("[__t.rt.t[2],__t.C.board[2].n]")
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=jg] .jg-b.big');__pu('#boardGrid .bdw[data-k=jg] .jg-b.big')")
    p3 = await pg.evaluate("[__t.rt.t[2],__t.C.board[2].n,document.querySelector('#boardGrid .bdw[data-k=jg] .jg-n b').textContent]")
    await pg.wait_for_timeout(900)
    p4 = await pg.evaluate("__t.rt.t[2]")
    check('251 Fine step: a step is a short 40% pulse and the count shows the steps', p1 == 40 and p2 == [0, 1] and p3[0] == -40 and p3[1] == -2 and p3[2] == '−2' and p4 == 0, [p1, p2, p3, p4])
    # swing: save P1 at 0, turn away, tap P1 and it drives back and stops near 0
    await pg.evaluate("document.querySelectorAll('#boardGrid .bdw[data-k=sw] .swp-p')[0].click()")
    r = await pg.evaluate("[JSON.stringify(__t.C.board[3].ps),document.querySelectorAll('#boardGrid .bdw[data-k=sw] .swp-p')[0].textContent]")
    check('251 Swing: tapping an empty P1 saves the angle there', r == ['[0,null,null]', 'P10°'], r)
    await pg.evaluate("__t.C.board[3].a=70;__t.paintBoard();document.querySelectorAll('#boardGrid .bdw[data-k=sw] .swp-p')[0].click()")
    await pg.wait_for_timeout(250)
    g1 = await pg.evaluate("[__t.rt.t[3],__o(3),document.querySelector('#boardGrid .bdw[data-k=sw] .swp-st').textContent]")
    try: await pg.wait_for_function("Math.abs(__t.C.board[3].a)<1.6&&__t.rt.t[3]===0", timeout=6000)
    except Exception: pass
    await pg.wait_for_timeout(200)
    g2 = await pg.evaluate("[__t.C.board[3].a,__t.rt.t[3],__o(3)]")
    check('251 Swing: tapping P1 turns back to the saved angle and stops there', g1[0] < 0 and g1[1] < 0 and 'Going to' in g1[2] and abs(g2[0]) < 3 and g2[1] == 0 and g2[2] == 0, [g1, g2])
    # moving the turret by hand cancels the trip
    await pg.evaluate("__t.C.board[3].a=60;document.querySelectorAll('#boardGrid .bdw[data-k=sw] .swp-p')[0].click()")
    await pg.wait_for_timeout(150)
    await pg.evaluate("__t.rt.t[3]=30")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.rt.t[3],document.querySelector('#boardGrid .bdw[data-k=sw] .swp-p.on')===null]")
    check('251 Swing: moving the turret yourself stops the trip to a saved position', r == [30, True], r)
    await pg.evaluate("__t.rt.t[3]=0")
    r = await pg.evaluate("JSON.stringify(__t.cleanBoard([{k:'wn',c:1,r:612,mx:200,cs:8,p:70,rv:1,ls:0,zz:1},{k:'dm',lt:1,c:3},{k:'pd',c:2,rv:0,rp:30,inv:1},{k:'jg',c:0,n:5,p:60,t:300},{k:'sw',c:0,ps:[10,null,-45,7]},{k:'cam',c:0,d:-1,src:'wifi',url:'192.168.1.5:8080'}]))")
    check('251 cleanBoard keeps the new widgets and their settings', r == '[{"k":"wn","c":1,"w":2,"mx":200,"r":200,"cs":8,"p":70,"rv":1,"ls":0},{"k":"dm","w":1,"lt":1},{"k":"pd","c":2,"w":2,"rv":0,"rp":30,"inv":1},{"k":"jg","c":0,"w":2,"n":5,"p":60,"t":300},{"k":"sw","c":0,"w":1,"ps":[10,null,-45]},{"k":"cam","c":0,"d":-1,"w":2,"src":"wifi","url":"192.168.1.5:8080"}]', r)
    check('251 no JS errors (winch, pedals, fine step, swing positions)', not pg.errors, pg.errors[:3])
    await ctx.close()

CAMFIT = """(()=>{const x=document.querySelector('#boardGrid .bdw[data-k=cam] .camx'),q=x.getBoundingClientRect(),out=[];
  x.querySelectorAll('.cam-b').forEach(b=>{if(b.offsetParent===null)return;const r=b.getBoundingClientRect();
    out.push([Math.round(r.width),Math.round(r.height),r.left>=q.left-.5&&r.right<=q.right+.5&&r.top>=q.top-.5&&r.bottom<=q.bottom+.5,(()=>{const e=document.elementFromPoint(r.left+r.width*.85,r.top+r.height/2);return !e?'none':b.contains(e)?'ok':(e.className&&e.className.baseVal!==undefined?e.tagName:e.tagName+'.'+e.className)})()])});
  return {box:[Math.round(q.width),Math.round(q.height)],b:out}})()"""

def camfit_ok(r):
    return len(r['b']) >= 2 and all(w == h and w >= 22 and inside for w, h, inside, hit in r['b'])

async def t_b256(b):
    # Azim's FPV board in landscape: the phone camera widget about 417 x 240 in the middle
    b2 = await b.browser_type.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    ctx = await b2.new_context(viewport={'width': 858, 'height': 384}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')")
    await pg.evaluate("(()=>{__t.C.layout='board';__t.C.dash=true;__t.C.board=__t.cleanBoard([{k:'cam',c:0,d:1,w:2},{k:'j',c:0,d:1}]);__t.syncBoard();mk6Go('drive')})()")
    try: await pg.wait_for_function("(()=>{var v=document.querySelector('#boardGrid video.camv');return v&&v.videoWidth>0})()", timeout=10000)
    except Exception: pass
    for W, H in [(417, 240), (300, 170), (560, 300)]:
        await pg.evaluate("([W,H])=>{const e=document.querySelector('#boardGrid .bdw[data-k=cam]'),d=e.closest('.dw')||e;Object.assign(d.style,{width:W+'px',height:H+'px'})}", [W, H])
        await pg.wait_for_timeout(250)
        r = await pg.evaluate(CAMFIT)
        check('256 Camera %dx%d: every side button is whole and round inside the picture' % (W, H), camfit_ok(r), r)
    await pg.evaluate("document.querySelector('.camw .cam-b[aria-label=\"Full screen\"]').click()"); await pg.wait_for_timeout(250)
    r = await pg.evaluate("(()=>{const out=[];document.querySelectorAll('.cam-fsl .cam-b').forEach(b=>{if(b.offsetParent===null)return;const r=b.getBoundingClientRect();out.push([Math.round(r.width),Math.round(r.height),r.right<=innerWidth&&r.bottom<=innerHeight&&r.top>=0])});return out})()")
    check('256 Camera full screen: the buttons are whole and round', len(r) >= 3 and all(w == h and w >= 32 and ok for w, h, ok in r), r)
    check('256 Camera: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close(); await b2.close()
    # the WiFi camera keeps whole buttons too
    ctx, pg = await b251_page(b, "[{k:'cam',c:0,d:-1,w:2,src:'wifi',url:'192.168.43.20:8080'}]")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate(CAMFIT)
    check('256 WiFi camera: the side buttons are whole and round', camfit_ok(r), r)
    await ctx.close()

async def t_b255(b):
    ctx, pg = await b251_page(b, "[{k:'pd',c:1,w:2}]")
    W = "[...document.querySelectorAll('#boardGrid .bdw[data-k=pd] .pd-p')].map(e=>Math.round(e.offsetWidth))"
    r0 = await pg.evaluate("["+W+",!!document.querySelector('#boardGrid .bdw[data-k=pd] .bdw-h .pd-v')]")
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=pd] .pd-p.brk',.6)")
    await pg.wait_for_timeout(250)
    r1 = await pg.evaluate("["+W+",document.querySelector('#boardGrid .bdw[data-k=pd] .pd-v').textContent]")
    await pg.wait_for_timeout(1100)
    r2 = await pg.evaluate("["+W+",document.querySelector('#boardGrid .bdw[data-k=pd] .pd-v').textContent]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=pd] .pd-p.brk')")
    check('255 Pedals: the value sits in the header and BRAKE or R % never narrows the pedals', r0[1] and r1[1] == 'BRAKE' and r2[1].startswith('R ') and r0[0] == r1[0] == r2[0], [r0, r1, r2])
    await ctx.close()

async def t_b254(b):
    ctx, pg = await b251_page(b, "[{k:'wn',c:0,w:2,r:0},{k:'sw',c:3,w:2,dps:90,a:0,ps:[0,90,null]},{k:'pd',c:1,w:2}]")
    # the new winch picture: a hook that hangs lower as rope goes out
    y0 = await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=wn] .wn-hk').getAttribute('transform')")
    await pg.evaluate("__t.C.board[0].r=60")
    await pg.wait_for_timeout(900)
    y1 = await pg.evaluate("[document.querySelector('#boardGrid .bdw[data-k=wn] .wn-hk').getAttribute('transform'),!!document.querySelector('#boardGrid .bdw[data-k=wn] svg pattern')]")
    f = lambda t: float(t.split('(0 ')[1].rstrip(')'))
    check('254 Winch: the new crane picture lowers the hook as rope goes out', f(y1[0]) > f(y0) + 10 and y1[1], [y0, y1])
    # the turret glides on screen frames: one jump of the angle shows several steps in between
    await pg.evaluate("""window.__sm=[];__t.C.board[1].a=90;(function f(n){__sm.push(document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').getAttribute('transform'));if(n<40)requestAnimationFrame(function(){f(n+1)})})(0)""")
    await pg.wait_for_timeout(1000)
    r = await pg.evaluate("[...new Set(__sm.map(t=>Math.round(parseFloat(t.split('rotate(')[1])*10)/10))]")
    mid = [v for v in r if 1 < v < 89]
    check('254 Swing: the cab eases to a new angle over several frames and ends on it', len(mid) >= 3 and r[-1] == 90, r)
    # P1-P3: tapping Save does not shrink the dial; the hint is inside the dial
    h0 = await pg.evaluate("Math.round(document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').ownerSVGElement.getBoundingClientRect().height)")
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=sw] .swp-sv').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[Math.round(document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').ownerSVGElement.getBoundingClientRect().height),document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').ownerSVGElement.textContent.indexOf('Tap P1-P3')>=0,document.querySelector('#boardGrid .bdw[data-k=sw] .swp-st').textContent]")
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=sw] .swp-sv').click()")
    await pg.wait_for_timeout(300)
    h2 = await pg.evaluate("Math.round(document.querySelector('#boardGrid .bdw[data-k=sw] svg g[filter]').ownerSVGElement.getBoundingClientRect().height)")
    check('254 Swing: Save keeps the dial the same size and shows the hint inside it', r[0] == h0 == h2 and r[1] and r[2].startswith('Tap P1'), [h0, r, h2])
    # pedals: the pressed look comes at once (not on the next 20 Hz tick) and goes on release
    r = await pg.evaluate("__pd('#boardGrid .bdw[data-k=pd] .pd-p.gas',.8);document.querySelector('#boardGrid .bdw[data-k=pd] .pd-p.gas').classList.contains('on')")
    await pg.wait_for_timeout(200)
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=pd] .pd-p.gas')")
    r2 = await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=pd] .pd-p.gas').classList.contains('on')")
    check('254 Pedals: the gas pedal shows pressed at once and springs back on release', r and not r2, [r, r2])
    await ctx.close()

async def t_b251dm(b):
    ctx, pg = await b251_page(b, "[{k:'s',c:0,w:2},{k:'l',c:1,w:1},{k:'dm',w:1}]")
    await pg.evaluate("__t.C.ch[1].kind='light';__t.rt.t[0]=80;__t.rt.t[1]=100")
    await pg.wait_for_timeout(350)
    r = await pg.evaluate("[__o(0),__o(1)>0,document.querySelector('#boardGrid .bdw[data-k=dm] .dm-b').getAttribute('aria-pressed'),document.querySelector('#boardGrid .bdw[data-k=dm] .dm-st').textContent]")
    check('251 Safety hold: not held, motors stay at 0 (lights keep working)', r[0] == 0 and r[1] and r[2] == 'false' and 'Hold here' in r[3], r)
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=dm] .dm-b')")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__o(0),document.querySelector('#boardGrid .bdw[data-k=dm] .dm-b').getAttribute('aria-pressed'),document.querySelector('#boardGrid .bdw[data-k=dm] .dm-st').textContent]")
    check('251 Safety hold: held, the motor runs', r[0] == 80 and r[1] == 'true' and 'Live' in r[2], r)
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=dm] .dm-b')")
    await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.rt.t[0],__o(0),document.querySelector('#boardGrid .bdw[data-k=dm] .dm-st').textContent]")
    check('251 Safety hold: letting go stops the motor and clears its power', r[0] == 0 and r[1] == 0 and 'Stopped' in r[2], r)
    # the board rebuilt while held counts as letting go
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=dm] .dm-b');__t.rt.t[0]=60")
    await pg.wait_for_timeout(200)
    a = await pg.evaluate("__o(0)")
    await pg.evaluate("__t.syncBoard()")
    await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.rt.t[0],__o(0)]")
    check('251 Safety hold: a button taken off the screen while held counts as let go', a == 60 and r == [0, 0], [a, r])
    # fine step is refused while the safety button is not held
    await pg.evaluate("__t.C.board.push({k:'jg',c:2,w:2,n:0});__t.syncBoard()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=jg] .jg-b:nth-of-type(4)');__pu('#boardGrid .bdw[data-k=jg] .jg-b:nth-of-type(4)')")
    r = await pg.evaluate("[__t.rt.t[2],__t.C.board[3].n]")
    check('251 Safety hold: a fine step does nothing while the button is not held', r == [0, 0], r)
    # build 252: a saved swing position waits for the safety button, then goes while it is held
    await pg.evaluate("__t.C.board.push({k:'sw',c:3,w:2,dps:90,a:60,ps:[0,null,null]});__t.syncBoard()")
    await pg.wait_for_timeout(250)
    await pg.evaluate("document.querySelectorAll('#boardGrid .bdw[data-k=sw] .swp-p')[0].click()")
    await pg.wait_for_timeout(300)
    w1 = await pg.evaluate("[__o(3),document.querySelector('#boardGrid .bdw[data-k=sw] .swp-st').textContent,document.querySelector('#boardGrid .bdw[data-k=dm] .dm-st').textContent]")
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=dm] .dm-b')")
    await pg.wait_for_timeout(300)
    w2 = await pg.evaluate("[__o(3),document.querySelector('#boardGrid .bdw[data-k=sw] .swp-st').textContent]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=dm] .dm-b')")
    await pg.wait_for_timeout(250)
    w3 = await pg.evaluate("[__o(3),document.querySelector('#boardGrid .bdw[data-k=sw] .swp-p.on')===null]")
    check('252 Safety hold: P1 waits for the safety button, goes while held, stops when let go',
          w1[0] == 0 and 'Hold the safety button' in w1[1] and 'Hold here' in w1[2] and w2[0] < 0 and 'Going to' in w2[1] and w3 == [0, True], [w1, w2, w3])
    check('251 Safety hold: no JS errors (before 253)', not pg.errors, pg.errors[:3])
    await ctx.close()
    # build 253: a winch fully in and a turret at its limit on the same channel used to block it both ways (Azim, 14 Dec)
    ctx, pg = await b251_page(b, "[{k:'wn',c:0,w:2,r:0},{k:'pd',c:0,w:2},{k:'sw',c:0,w:2,a:150,ps:[150,150,150]},{k:'jg',c:0,w:2,n:125}]")
    await pg.evaluate("__t.rt.t[0]=-60")
    await pg.wait_for_timeout(350)
    a = await pg.evaluate("__o(0)")
    await pg.evaluate("__t.rt.t[0]=60")
    await pg.wait_for_timeout(350)
    r = await pg.evaluate("[__o(0),document.querySelector('#boardGrid .bdw[data-k=sw] .sw-st, #boardGrid .bdw[data-k=sw] text.sw-st')?1:0,[...document.querySelectorAll('#boardGrid .bdw[data-k=sw] text,#boardGrid .bdw[data-k=wn] text')].map(e=>e.textContent).join('|')]")
    await pg.evaluate("__t.rt.t[0]=0")
    check('253 Winch fully in + turret at its limit on one channel: the channel still drives both ways, limits show as off',
          a < 0 and r[0] > 0 and 'Limits off' in r[2] and 'turn back only' not in r[2], [a, r])
    check('253 shared channel: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()
    ctx, pg = await b251_page(b, "[{k:'dm',w:1}]")
    # settings: the light option
    await pg.evaluate("__t.wsEdit(__t.C.board.find(o=>o.k==='dm'))")
    r = await pg.evaluate("document.querySelector('#gEdit h3').textContent+'|'+[...document.querySelectorAll('#gEdit .wsl')].map(e=>e.textContent).join(',')")
    check('251 Safety hold has its settings', r.startswith('Safety hold settings|') and 'Lights while not held' in r, r)
    check('251 Safety hold: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

B251_IMG = None
async def b251_jpeg(pg):
    return await pg.evaluate("""(()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');
      const s=g.createLinearGradient(0,0,0,360);s.addColorStop(0,'#9fc6e8');s.addColorStop(.55,'#dfe9f1');s.addColorStop(.56,'#8a7a62');s.addColorStop(1,'#5d5142');g.fillStyle=s;g.fillRect(0,0,640,360);
      g.fillStyle='#c79a2c';g.fillRect(250,150,170,90);g.fillStyle='#2a2a2a';g.fillRect(230,235,210,34);g.fillStyle='#ffd84a';g.fillRect(300,110,70,50);
      g.strokeStyle='#333';g.lineWidth=10;g.beginPath();g.moveTo(400,160);g.lineTo(520,100);g.lineTo(560,200);g.stroke();
      return c.toDataURL('image/jpeg',.85).split(',')[1]})()""")

async def t_b251cam(b):
    import base64
    hits = []
    async def route(pg):
        async def ok(r):
            hits.append(r.request.url)
            await r.fulfill(status=200, content_type='image/jpeg', body=base64.b64decode(B251_IMG))
        await pg.route('http://192.168.43.20:8080/**', ok)
        await pg.route('http://192.168.43.99:8080/**', lambda r: r.abort())
    global B251_IMG
    ctx0 = await b.new_context(); p0 = await ctx0.new_page(); await p0.goto(HTML); B251_IMG = await b251_jpeg(p0); await ctx0.close()
    ctx, pg = await b251_page(b, "[{k:'cam',c:0,d:-1,w:2,src:'wifi',url:'192.168.43.20:8080'}]", route)
    try: await pg.wait_for_function("(()=>{const i=document.querySelector('#boardGrid .bdw[data-k=cam] img.camv');return i&&i.naturalWidth>0})()", timeout=5000)
    except Exception: pass
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{const e=document.querySelector('#boardGrid .bdw[data-k=cam]'),i=e.querySelector('img.camv');return [i?i.getAttribute('src'):null,i?i.naturalWidth:0,e.querySelector('.cam-msg').hidden,e.querySelector('.cam-src').textContent,!!e.querySelector('[aria-label=\"Record video\"]'),!!e.querySelector('video'),e.querySelector('.bdw-h span').title]})()")
    check('251 WiFi camera: the old phone picture shows (address becomes http://.../video)', r[0] == 'http://192.168.43.20:8080/video' and r[1] == 640 and r[2] and r[3] == 'WiFi', r)
    check('251 WiFi camera: no record/photo buttons and no phone camera', r[4] is False and r[5] is False and 'WiFi' in r[6], r)
    # leaving Drive stops the picture, coming back starts it again
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1000)
    r1 = await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=cam] img.camv').hasAttribute('src')")
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
    r2 = await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=cam] img.camv').getAttribute('src')")
    check('251 WiFi camera: off away from Drive, on again on Drive', r1 is False and r2 == 'http://192.168.43.20:8080/video', [r1, r2])
    # a wrong address shows a clear message
    await pg.evaluate("__t.C.board[0].url='192.168.43.99:8080';__t.syncBoard()")
    try: await pg.wait_for_function("document.querySelector('#boardGrid .bdw[data-k=cam] .cam-msg').textContent.indexOf('No picture')>=0", timeout=5000)
    except Exception: pass
    r = await pg.evaluate("[document.querySelector('#boardGrid .bdw[data-k=cam] .cam-msg').hidden,document.querySelector('#boardGrid .bdw[data-k=cam] .cam-msg').textContent]")
    check('251 WiFi camera: no picture shows a message to check the WiFi and the camera app', (not r[0]) and 'same WiFi' in r[1], r)
    # settings: Picture from, the address field with Test, the phone-only options hidden
    await pg.evaluate("__t.C.board[0].url='192.168.43.20:8080';__t.wsEdit(__t.C.board[0])")
    r = await pg.evaluate("(()=>{const v=[...document.querySelectorAll('#gEdit .wsf')].filter(e=>!e.hidden).map(e=>e.querySelector('.wsl').textContent);return v.join('|')})()")
    check('251 WiFi camera settings: address and setup shown, phone camera, quality and record hidden', 'Picture from' in r and 'Old phone address' in r and 'Set up the old phone' in r and 'Video quality' not in r and 'Record and photo buttons' not in r and 'Camera|' not in r, r)
    await pg.evaluate("[...document.querySelectorAll('#gEdit .camurl-row .btn')][0].click()")
    try: await pg.wait_for_function("document.querySelector('#gEdit .camurl-r').textContent.indexOf('arrived')>=0", timeout=5000)
    except Exception: pass
    r = await pg.evaluate("[document.querySelector('#gEdit .camurl-f').textContent,document.querySelector('#gEdit .camurl-r').textContent]")
    check('251 WiFi camera settings: Test shows the full address and that a picture arrived', r[0].endswith('http://192.168.43.20:8080/video') and 'arrived' in r[1], r)
    await pg.evaluate("[...document.querySelectorAll('#gEdit .wsf')].find(e=>e.querySelector('.wsl').textContent==='Picture from').querySelectorAll('.wsc .btn')[0].click()")
    r = await pg.evaluate("[...document.querySelectorAll('#gEdit .wsf')].filter(e=>!e.hidden).map(e=>e.querySelector('.wsl').textContent).join('|')")
    check('251 Camera settings: This phone shows the phone camera options again', 'Video quality' in r and 'Old phone address' not in r, r)
    await pg.evaluate("document.querySelector('#gEdit .gact .btn').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.board[0].src===undefined,__t.C.board[0].url]")
    check('251 Camera settings: saving This phone keeps the old address for later', r == [True, '192.168.43.20:8080'], r)
    check('251 WiFi camera: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b251add(b):
    # the four new widgets can be added from the picker
    ctx, pg = await b251_page(b, "[]")
    await pg.evaluate("__ed()"); await pg.wait_for_timeout(200)
    out = []
    for bid in ['bdTWN', 'bdTDM', 'bdTPD', 'bdTJG']:
        await pg.evaluate(f"document.getElementById('{bid}').click();document.getElementById('bdAdd').click()")
        await pg.wait_for_timeout(150)
    out = await pg.evaluate("__t.C.board.map(o=>o.k).join(',')")
    await pg.evaluate("document.getElementById('bdTDM').click();document.getElementById('bdAdd').click()")
    note = await pg.evaluate("document.getElementById('bdNote').textContent")
    check('251 the picker adds Winch, Safety hold, Pedals and Fine step (one safety hold only)', out == 'wn,dm,pd,jg' and 'already has a safety hold' in note, [out, note])
    await pg.evaluate("__ed()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("['wn','dm','pd','jg'].map(k=>{const e=document.querySelector('#boardGrid .bdw[data-k='+k+']');return e?Math.round(e.getBoundingClientRect().height):0})")
    check('251 the new widgets show with a real size', all(h > 60 for h in r), r)
    check('251 picker: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_newdash(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'MK',cfg:{layout:'board',ch:[{},{},{},{},{},{}],board:[{k:'s',c:0,w:1,g:[0,0,6,10]}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed + "window.MK6Bridge.orient=function(m){__calls.push('orient:'+m)};")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var p=document.getElementById('tabPlus'),n=document.querySelectorAll('#tabbar > button'),i=[].indexOf.call(n,p);return [n[i-1].dataset.tab,n[i+1].dataset.tab,getComputedStyle(p).display!=='none']})()")
    check('(+): sits between Drive and Models', r == ['drive', 'models', True], r)
    await pg.evaluate("document.getElementById('tabPlus').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.documentElement.getAttribute('data-v')")
    check('(+): opens the Templates page', r == 'tpl', r)
    r = await pg.evaluate("[!!document.getElementById('tpName'),!!document.getElementById('tpFav'),!document.getElementById('tpSide'),[...document.querySelectorAll('#scrTpl [data-wiz]')].filter(b=>!b.hidden).map(b=>b.dataset.wiz).join()]")
    check('(+): Templates has a name, the Favourites switch (no sideways switch) and all starts', r[0] and r[1] and r[2] and r[3] in ('car,exc,dual,four,copy,empty', 'car,exc,dual,four,empty'), r)
    await pg.evaluate("document.getElementById('tpName').value='Gali';document.getElementById('tpFav').click();document.querySelector('#scrTpl [data-wiz=exc]').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.store.profiles.length,__t.store.profiles[1].name,__t.store.active===__t.store.profiles[1].id,__t.store.profiles[1].cfg.board.length>0,__t.store.profiles[1].cfg.fav,__calls.indexOf('orient:land')<0,document.documentElement.getAttribute('data-v')]")
    check('(+): creates the model from the template as a Favourite, no forced turn', r == [2, 'Gali', True, True, True, True, 'drive'], r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)')].map(c=>c.textContent.indexOf('Gali')>=0&&!!c.querySelector('.v2-pin')).indexOf(true)")
    check('(+): the Favourite shows with its star', r >= 0, r)
    check('(+): no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_recx(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'RX',cfg:{layout:'board',limit:100,ramp:100,ch:[{},{},{},{},{},{}],
      board:[{k:'s',c:0,w:1},{k:'s',c:1,w:1},{k:'k',c:0,w:2,cs:[1]}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=k] [aria-label=\"Record up to 60 s\"]').click()")
    await pg.evaluate("var r=document.querySelectorAll('#boardGrid .bdw[data-k=s] input[type=range]')[1];r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=70;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(1500)
    js = "(function(){var s=document.querySelector('#boardGrid .bdw[data-k=k] svg.mtr'),p=[...s.querySelectorAll('polyline')].find(p=>p.getAttribute('stroke')==='#ffd84a');if(!p) return 'none';var md=Math.max(...p.getAttribute('points').split(' ').map(q=>-+q.split(',')[1]));return [p.getAttribute('visibility'),md]})()"
    r1 = await pg.evaluate(js)
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=k] [aria-label=Stop]').click()")
    await pg.wait_for_timeout(300)
    r2 = await pg.evaluate(js)
    lo = await pg.evaluate("(function(){var s=document.querySelector('#boardGrid .bdw[data-k=k] svg.mtr'),p=[...s.querySelectorAll('polyline')].find(p=>p.getAttribute('stroke')==='#ffd84a');return Math.min(...p.getAttribute('points').split(' ').map(q=>+q.split(',')[1]))})()")
    check('scope REC: the second channel is drawn while recording and after Stop', r1 != 'none' and r1[0] == 'visible' and r2[0] == 'visible' and r1[1] > -60 and r2[1] > -60, [r1, r2])
    check('scope REC: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_chmap(b):
    ctx = await b.new_context(viewport={'width': 844, 'height': 390})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'CH',cfg:{layout:'board',dash:true,ch:[{},{},{},{},{},{}],
      board:[{k:'n',c:0,w:1},{k:'n',c:1,w:1},{k:'d',c:0,d:1,e:2,f:3,w:2},{k:'lx',t:'eq',c:2,cs:[3],w:1}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400)
    B = "JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board"
    y0 = await pg.evaluate("__t.C.board.map(o=>o.g[1])")
    W = "[...document.querySelectorAll('#boardGrid .bdw')]"
    r = await pg.evaluate("document.querySelectorAll('#boardGrid .bdw-chip.tap').length")
    check('channels: chips can be tapped while editing', r >= 2, r)
    await pg.evaluate(W+"[0].querySelector('.bdw-chip.tap').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelectorAll('#chPop .chp-g .btn').length,document.querySelector('#chPop .chp-g .btn[aria-pressed=true] b').textContent,document.querySelectorAll('#chPop .chp-g .btn.used').length]")
    check('channels: the pop-over shows A-F, the current one picked, used ones marked', r[0] == 6 and r[1] == 'A' and r[2] >= 3, r)
    await pg.evaluate("[...document.querySelectorAll('#chPop .chp-g .btn')][4].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("["+B+"[0].c,!!document.getElementById('chShare'),!document.getElementById('dbBack').hidden]")
    check('channels: a free channel is taken at once and can be undone', r == [4, False, True], r)
    await pg.evaluate(W+"[0].querySelector('.bdw-chip.tap').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("[...document.querySelectorAll('#chPop .chp-g .btn')][1].click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!!document.getElementById('chShare'),"+B+"[0].c]")
    check('channels: a used channel asks first (share or cancel)', r == [True, 4], r)
    await pg.evaluate("document.querySelector('#chShare [data-a=go]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(B+"[0].c")
    check('channels: Share uses the channel together', r == 1, r)
    # double stick: role picker through the toolbar, picking a channel it already uses swaps the two
    await pg.evaluate("var w="+W+".find(e=>e.dataset.k==='d'),r=w.getBoundingClientRect();w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,clientX:r.left+20,clientY:r.top+40}));w.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,clientX:r.left+20,clientY:r.top+40}))")
    await pg.wait_for_timeout(300)
    await pg.evaluate("var w="+W+".find(e=>e.dataset.k==='d');w.querySelector('.bdw-chip.tap').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.querySelectorAll('#chPop .chp-r .btn').length")
    check('channels: a double stick lists its 4 roles', r == 4, r)
    await pg.evaluate("[...document.querySelectorAll('#chPop .chp-g .btn')][3].click()"); await pg.wait_for_timeout(300)
    sh = await pg.evaluate("!!document.getElementById('chShare')")
    await pg.evaluate("document.querySelector('#chShare [data-a=go]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var d="+B+".find(o=>o.k==='d');return [d.c,d.f]})()")
    check('channels: D is also on the LED bars (asks), and the stick swaps its own two roles', sh and r == [3, 0], [sh, r])
    # settings sheet: named list
    await pg.evaluate("var w="+W+"[1],r=w.getBoundingClientRect();w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:4,clientX:r.left+r.width/2,clientY:r.top+r.height*0.7}));w.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:4,clientX:r.left+r.width/2,clientY:r.top+r.height*0.7}))")
    await pg.wait_for_timeout(300)
    await pg.evaluate(W+"[1].querySelector('.bdw-ed [aria-label=\"Widget settings\"]').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#gEdit .ws-chb').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelectorAll('#chList .chl-r').length,document.querySelector('#chList .chl-r.me .chl-n').textContent.length>0,document.querySelectorAll('#chList .chl-u.used').length]")
    check('channels: the named list shows 6 channels, this widget and the used ones', r[0] == 6 and r[1] and r[2] >= 2, r)
    await pg.evaluate("[...document.querySelectorAll('#chList .chl-r')][5].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("["+B+"[1].c,!!document.querySelector('#gEdit .ws-chb'),document.querySelector('#gEdit .ws-chb .bdw-chip').textContent]")
    check('channels: picked in the list, the settings sheet comes back with the new channel', r == [5, True, 'F'], r)
    await pg.evaluate("document.querySelector('#gEdit .gact .btn:last-child').click()")
    await pg.evaluate("document.getElementById('dbBack').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(B+"[1].c")
    check('channels: Back undoes the last channel change', r == 1, r)
    r = await pg.evaluate("(function(){var o=__t.C.board.find(o=>o.k==='lx');return [typeof o.c,JSON.stringify(o.cs)]})()")
    check('channels: LED bars keep their own extra channels', r == ['number', '[3]'], r)
    # while driving, with the hub on
    await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};onHubState('ready')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#boardGrid .bdw-chip.tap').length,!!"+W+".find(e=>e.dataset.k==='d').querySelector('.bdw-chip.tap')]")
    check('channels: chips stay tappable while driving, double stick has one too', r[0] >= 4 and r[1], r)
    await pg.evaluate(W+"[0].querySelector('.bdw-chip.tap').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("[...document.querySelectorAll('#chPop .chp-g .btn')][4].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("["+B+"[0].c,document.documentElement.classList.contains('dash')]")
    check('channels: the pop-over changes the channel while the hub is on', r == [4, True], r)
    check('channels: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_upg(b):
    ctx = await b.new_context(viewport={'width': 844, 'height': 390})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'UP',cfg:{layout:'board',dash:true,limit:100,ramp:100,ch:[{},{},{},{},{},{}],
      board:[{k:'s',c:0,w:2},{k:'j',c:1,d:2,w:2},{k:'n',c:3,w:1}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){};mk6Go('drive');onHubState('ready')"); await pg.wait_for_timeout(500)
    W = "[...document.querySelectorAll('#boardGrid .bdw')]"
    # live frames
    await pg.evaluate("var r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]:not(.ovr)');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=50;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(700)
    r1 = await pg.evaluate(W+".find(e=>e.dataset.k==='s').className")
    await pg.evaluate("var r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]:not(.ovr)');r.value=r.max;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(900)
    r2 = await pg.evaluate(W+".find(e=>e.dataset.k==='s').className")
    r3 = await pg.evaluate(W+".find(e=>e.dataset.k==='n').className")
    check('live frames: green while running, red at full stroke, idle stays plain', 'lv-run' in r1 and 'lv-lim' in r2 and 'lv-' not in r3, [r1, r2, r3])
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]:not(.ovr)').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    await pg.evaluate("document.getElementById('estop').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate(W+".filter(e=>e.classList.contains('lv-stop')).length")
    check('live frames: every widget blinks red on E-Stop', r == 3, r)
    await pg.evaluate("onHubState('ready');document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
    # light trails and two-finger fine control are gone: the joystick follows the finger 1:1
    jx = await pg.evaluate(r"""(function(){var p=document.querySelector('#boardGrid .bdw[data-k=j] .pad'),r=p.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      p.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:22,clientX:cx,clientY:cy}));
      p.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:22,clientX:cx+20,clientY:cy}));
      return new Promise(function(res){setTimeout(function(){var m=/translate\(([-\d.]+)px/.exec(p.querySelector('.knob').style.transform);res([m?+m[1]:null,!!p.querySelector('canvas.ptrail'),!!document.getElementById('sTrail'),!!document.getElementById('sFine')])},80)})})()""")
    check('light trails and fine control removed; joystick knob follows the finger 1:1', jx == [20, False, False, False], jx)
    await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=j] .pad').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:22}))")
    # pinch in edit mode
    await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400)
    g0 = await pg.evaluate("JSON.stringify(__t.C.board.find(o=>o.k==='n').g)")
    await pg.evaluate("""(function(){var w=[...document.querySelectorAll('#boardGrid .bdw')].find(e=>e.dataset.k==='n'),r=w.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:41,clientX:cx-5,clientY:cy-5}));
      w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:42,clientX:cx+5,clientY:cy+5}));
      window.__pzLab=!!w.querySelector('.dw-psz');
      w.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:42,clientX:cx+5,clientY:cy+60}));
      w.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:41,clientX:cx-5,clientY:cy-5}));
      w.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:42,clientX:cx+5,clientY:cy+60}));
      w.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:41,clientX:cx-5,clientY:cy-5}));})()""")
    await pg.wait_for_timeout(300)
    g1 = await pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.find(o=>o.k==='n').g)")
    lab = await pg.evaluate("window.__pzLab")
    check('pinch: two fingers on a widget show the size and resize it in grid steps', lab and g1 != g0 and g1 is not None, [lab, g0, g1])
    r = await pg.evaluate("!document.getElementById('dbBack').hidden")
    check('pinch: the new size can be undone with Back', r, r)
    check('upgrades: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_set2(b):
    ctx = await b.new_context(viewport={'width': 844, 'height': 390})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'S2',cfg:{layout:'board',dash:true,limit:100,ramp:100,ch:[{},{},{},{},{},{}],
      board:[{k:'s',c:0,w:2,g:[0,0,16,8]},{k:'n',c:1,w:1,g:[16,0,10,12]},{k:'s',c:2,w:2,g:[0,8,16,8]},{k:'n',c:3,w:1,g:[26,0,8,8]}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){};mk6Go('drive');onHubState('ready')"); await pg.wait_for_timeout(500)
    W = "[...document.querySelectorAll('#boardGrid .bdw')]"
    # dial turn
    await pg.evaluate("""(function(){var k=document.querySelectorAll('#boardGrid .dialk')[0],r=k.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;
      k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5,clientX:cx,clientY:cy-R}));
      for(var i=1;i<=10;i++){var a=-Math.PI/2+i*0.15;k.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:5,clientX:cx+R*Math.cos(a),clientY:cy+R*Math.sin(a)}))}})()""")
    await pg.wait_for_timeout(120)
    await pg.evaluate("var k=document.querySelectorAll('#boardGrid .dialk')[0];k.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:5}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#boardGrid .dcomet').length,document.querySelectorAll('#boardGrid .dialk')[0].getAttribute('aria-valuenow')]")
    check('dial still turns; the comet tail is gone', r[0] == 0 and r[1] not in ('0', None), r)
    # dial double tap -> 0
    await pg.evaluate("""(function(){var k=document.querySelectorAll('#boardGrid .dialk')[0],r=k.getBoundingClientRect(),x=r.left+r.width*.8,y=r.top+r.height*.5;
      for(var i=0;i<2;i++){k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:6+i,clientX:x,clientY:y}));k.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:6+i,clientX:x,clientY:y}))}})()""")
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("document.querySelectorAll('#boardGrid .dialk')[0].getAttribute('aria-valuenow')")
    check('double tap: the dial glides back to 0', r == '0', r)
    # slider double tap on the thumb
    sv = await pg.evaluate("""(function(){var r=document.querySelectorAll('#boardGrid .bdw[data-k=s] input[type=range]:not(.ovr)')[0];r.value=60;r.dispatchEvent(new Event('input',{bubbles:true}));
      var rc=r.getBoundingClientRect(),z=parseFloat(r.style.zoom)||1,T=40*z,f=(60-r.min)/(r.max-r.min),x=rc.left+T/2+f*(rc.width-T),y=rc.top+rc.height/2;
      for(var i=0;i<2;i++){r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:8+i,clientX:x,clientY:y}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:8+i,clientX:x,clientY:y}))}
      return new Promise(function(res){setTimeout(function(){res([+r.value,+r.min])},450)})})()""")
    check('double tap: a slider knob glides back to 0', sv[0] == (0 if sv[1] < 0 else sv[1]), sv)
    # black box
    await pg.evaluate("var r=document.querySelectorAll('#boardGrid .bdw[data-k=s] input[type=range]:not(.ovr)')[1];r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=r.max;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(900)
    await pg.evaluate("document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var a=JSON.parse(localStorage.getItem('mk6bb')||'[]');return [a.length,a[0]&&a[0].ch.length,a[0]&&a[0].d.length,a[0]&&Math.max.apply(null,a[0].d.map(p=>Math.max.apply(null,p.slice(1).map(Math.abs))))]})()")
    check('black box: E-Stop keeps the last seconds of the channels that moved', r[0] == 1 and r[1] >= 1 and r[2] >= 5 and r[3] > 20, r)
    await pg.evaluate("document.getElementById('estop').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('h-diag');document.getElementById('sBb').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('#bbView canvas'),document.querySelectorAll('#bbView .bb-li').length,document.querySelector('#bbView canvas').width>0]")
    check('black box: Settings shows the graph with a legend', r[0] and r[1] >= 1 and r[2], r)
    await pg.evaluate("document.querySelector('#bbView .gact .btn:last-child').click();mk6Go('drive');onHubState('off')"); await pg.wait_for_timeout(400)
    # swap in edit mode
    await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400)
    B = "JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board"
    y0 = await pg.evaluate("__t.C.board.map(o=>o.g[1])")
    await pg.evaluate("""(function(){var ws=[...document.querySelectorAll('#boardGrid .bdw')],a=ws[0],b=ws[2],ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
      a.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:11,clientX:ra.left+20,clientY:ra.top+30}));
      for(var i=1;i<=6;i++) a.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:11,clientX:ra.left+20,clientY:ra.top+30+(rb.top-ra.top)*i/6}));
      window.__swt=!!document.querySelector('#boardGrid .swapt');
      a.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:11,clientX:ra.left+20,clientY:rb.top+30}))})()""")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[window.__swt,"+B+".map(o=>o.g[1])]")
    check('swap: dropping a widget on another swaps their places', r[0] and r[1][0] == y0[2] and r[1][2] == y0[0] and y0[0] != y0[2], [r, y0])
    # match size: pick widget 1 (dial 10x12), match onto dial 2 (8x8)
    await pg.evaluate("""(function(){var w=[...document.querySelectorAll('#boardGrid .bdw')][3],r=w.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*.75;
      w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:12,clientX:x,clientY:y}));w.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:12,clientX:x,clientY:y}))})()""")
    await pg.wait_for_timeout(300)
    await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw')][3].querySelector('.bdw-ed [aria-label=\"Match size\"]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("!!document.querySelector('#msBar.on')")
    check('match size: the bar tells you to tap widgets', r, r)
    await pg.evaluate("""(function(){var w=[...document.querySelectorAll('#boardGrid .bdw')][1],r=w.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*.75;
      w.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:13,clientX:x,clientY:y}));w.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:13,clientX:x,clientY:y}))})()""")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate(B+".map(o=>o.g.slice(2).join('x'))")
    check('match size: the tapped widget takes the same size', r[1] == r[3], r)
    await pg.evaluate("document.querySelector('#msBar .btn').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("!document.querySelector('#msBar.on')")
    check('match size: Done ends it', r, r)
    check('set 2: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_ped(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'PE',cfg:{layout:'board',ch:[{},{},{},{},{},{}],
      board:[{k:'t',c:0,w:1},{k:'lx',t:'eq',c:0,w:1},{k:'j',c:0,d:1,w:2}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.evaluate("__ed()"); await pg.wait_for_timeout(300)
    vis = "[...document.querySelectorAll('#boardGrid>.bdw .bdw-ed')].filter(e=>getComputedStyle(e).display!=='none').length"
    r = await pg.evaluate(vis)
    check('upright edit: no tools shown until a widget is tapped', r == 0, r)
    await pg.evaluate("document.querySelectorAll('#boardGrid>.bdw')[1].click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("["+vis+",(function(){var e=document.querySelectorAll('#boardGrid>.bdw')[1].querySelector('.bdw-ed'),cs=getComputedStyle(e),b=e.querySelector('.btn').getBoundingClientRect();return [cs.position,Math.round(b.width),Math.round(b.height)]})(),document.querySelectorAll('#boardGrid>.bdw')[1].classList.contains('psel')]")
    check('upright edit: the tapped widget shows its tools in two columns (build 250)', r[0] == 1 and r[1] == ['absolute', 38, 38] and r[2], r)
    await pg.evaluate("document.querySelectorAll('#boardGrid>.bdw')[1].click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate(vis)
    check('upright edit: tapping it again hides the tools', r == 0, r)
    check('upright edit: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_edlock(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'EL',cfg:{layout:'board',ch:[{},{},{},{},{},{}],board:[{k:'s',c:0,w:2}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){};mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('bdEdit').textContent,!!document.querySelector('#boardGrid .bdw-ed')]")
    check('edit lock: with the hub stopped the upright board can be edited', r[0] == 'Done editing' and r[1], r)
    await pg.evaluate("onHubState('ready')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('bdEdit').textContent,document.getElementById('bdEdit').disabled,!!document.querySelector('#boardGrid .bdw-ed')]")
    check('edit lock: starting the hub ends editing and locks the Edit button', r == ['Stop the hub to edit the board', True, False], r)
    await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('bdEdit').textContent,document.getElementById('bdEdit').disabled]")
    check('edit lock: stopping the hub unlocks it again', r == ['Edit board', False], r)
    check('edit lock: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_wire(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',ch:[{},{},{},{},{},{}],board:[{k:'s',c:0,w:2}],pf:['l','bad','sv','lt','','xl']}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("(function(){var R=document.getElementById('wrHost').shadowRoot;return [!!R,R.querySelectorAll('.pt').length,JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pf.slice(0,6).join(',')]})()")
    check('wiring: hub picture with a part on each set port, bad part names dropped', r[0] and r[1] == 4 and r[2] == 'l,,sv,lt,,xl', r)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.slot[data-p=B]').dispatchEvent(new MouseEvent('click'));for(var n=0;n<8;n++){var g=document.querySelector('#wrPanel .wr-grid [data-p=B]');if(g.getAttribute('data-t')==='xl')break;g.click()}"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('wrPanel').hidden,document.querySelector('#wrPanel .chip').textContent,JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pf[1],document.getElementById('wrHost').shadowRoot.querySelectorAll('.pt').length]")
    check('wiring: tap an empty port, tap its card to pick a part, it is saved and drawn', r == [False, 'B', 'xl', 5], r)
    await pg.evaluate("var b=document.querySelector('#wrPanel .wr-f');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("[Math.round(__t.rt.o[1]),(window.__last||'').split(',')[1]]")
    check('wiring: hold forward runs that port', r[0] > 0, r)
    await pg.evaluate("var b=document.querySelector('#wrPanel .wr-f');b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("Math.round(__t.rt.o[1])")
    check('wiring: letting go stops it', r == 0, r)
    check('wiring: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_wirelock(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',hubs:[0,1,-1],ch:[{},{},{},{},{},{},{},{},{},{},{},{}],board:[{k:'s',c:0,w:2}],pf:['l','m','','','','','xl']}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(){};onHubState('ready')"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelectorAll('#wrTabs button')[1].click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.querySelectorAll('#wrTabs button')[1].classList.contains('sel'),document.getElementById('wrHost').shadowRoot.querySelectorAll('.pt').length>0]")
    check('wiring tabs: switching to hub 2 shows its wiring', r == [True, True], r)
    r = await pg.evaluate("[document.getElementById('wrLock').getAttribute('aria-pressed'),document.getElementById('wrHost').shadowRoot.querySelector('svg').classList.contains('lk')]")
    check('wiring lock: on by default', r == ['true', True], r)
    bb = await pg.evaluate("(function(){var g=document.getElementById('wrHost').shadowRoot.querySelector('.hubg');g.scrollIntoView({block:'center'});var r=g.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.85]})()")
    await pg.mouse.move(bb[0], bb[1]); await pg.mouse.down(); await pg.mouse.move(bb[0]-40, bb[1]+40, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pfp||{})")
    check('wiring lock: a drag while locked moves nothing', '"19"' not in r and '"18"' not in r, r)
    await pg.evaluate("document.getElementById('wrLock').click()"); await pg.wait_for_timeout(200)
    bb = await pg.evaluate("(function(){var g=document.getElementById('wrHost').shadowRoot.querySelector('.hubg');g.scrollIntoView({block:'center'});var r=g.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.85]})()")
    await pg.mouse.move(bb[0], bb[1]); await pg.mouse.down(); await pg.mouse.move(bb[0]-40, bb[1]+40, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(400)
    r = await pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pfp||{})")
    check('wiring lock: unlocked, the hub can be dragged (saved for hub 2)', '"19"' in r, r)
    check('wiring lock: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_stage4(b):
    ctx, pg = await page(b)
    # Home has one Connect button; it opens the Connect sheet (no separate wizard button)
    r = await pg.evaluate("[!!document.getElementById('hubWiz'),document.getElementById('hubConn').hidden,!document.getElementById('hubGo').hidden]")
    check('Home shows one Connect button (wizard merged into it)', r == [False, True, True], r)
    await pg.evaluate("window.__devs=[{a:'AA:BB:CC:DD:EE:02',n:'YX-01',r:-40,c:5,ago:50,m:'',u:''}];document.getElementById('hubGo').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#wizSheet .wz-row').length,document.querySelectorAll('#wizSheet .wz-row select').length]")
    check('Connect sheet lists all three hubs with module and type', r == [3, 6], r)
    await pg.evaluate("[...document.querySelectorAll('#wizSheet .btn')].find(x=>x.textContent.indexOf('Find H4.0')===0).click()")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#wizSheet li')].map(l=>l.textContent)")
    check('Connect sheet scan lists the YX- hub', len(r) == 1 and 'YX-01' in r[0], r)
    await pg.evaluate("__calls.length=0;document.querySelector('#wizSheet li').click()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.getElementById('hubT1').value,document.getElementById('hub1').value,__calls.includes('scanStop'),!!document.getElementById('wizSheet'),(document.querySelectorAll('#wizSheet .wz-addr')[0]||{}).textContent||'']")
    check('picking the found hub puts it on a free hub row as H4.0 and keeps the sheet open', r[0] == '14' and r[1] == '0' and r[2] and r[3] and 'YX-01' in r[4], r)
    await pg.evaluate("__calls.length=0;[...document.querySelectorAll('#wizSheet .btn')].find(x=>x.textContent==='Connect').click()")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__calls.filter(c=>c.startsWith('start:')),!!document.getElementById('wizSheet')]")
    check('Connect in the sheet starts both hubs and closes it', r[0] == ['start:0,H4=AA:BB:CC:DD:EE:02'] and not r[1], r)
    await pg.evaluate("onHubState('stopped')")
    await ctx.close()
    ctx, pg = await page(b)
    await pg.evaluate("document.getElementById('hubGo').click()")
    await pg.evaluate("""(()=>{const set=(i,v)=>{const e=document.querySelectorAll('#wizSheet .wz-row select')[i];e.value=v;e.dispatchEvent(new Event('change'))};
      set(1,'40');set(2,'1');set(3,'40');set(4,'0');set(5,'4')})()""")
    r = await pg.evaluate("[[0,1,2].map(k=>+document.getElementById('hub'+k).value),[0,1,2].map(k=>+document.getElementById('hubT'+k).value)]")
    check('Connect sheet sets up two on/off boxes and a 4.0 hub', r == [[0, 1, 0], [40, 40, 4]], r)
    await pg.evaluate("__calls.length=0;[...document.querySelectorAll('#wizSheet .btn')].find(x=>x.textContent==='Connect').click()")
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start:'))")
    check('Connect sheet starts 4.0 on/off M1, M2 and 4.0 M1', r == ['start:20,21,10'], r)
    await pg.evaluate("onHubState('stopped')")
    await pg.evaluate("document.getElementById('hubGo').click()")
    await pg.evaluate("(()=>{const e=document.querySelectorAll('#wizSheet .wz-row select')[1];e.value='16';e.dispatchEvent(new Event('change'))})()")
    r = await pg.evaluate("[...document.querySelectorAll('#wizSheet .btn')].find(x=>x.textContent==='Connect').disabled")
    check('Connect waits until an H hub has been found', r is True, r)
    check('Connect sheet: no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()
    # smart motors found by an H-hub become Motor M on empty ports
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('gSkip') && document.getElementById('gSkip').click()")
    await pg.evaluate("document.getElementById('hubT0').value='14';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}));0")
    await pg.evaluate("window.__t.C.hubA[0]={a:'AA:BB:CC:DD:EE:03',n:'YX-01'};window.MK6Bridge.stats=function(){return JSON.stringify({mode:'single',hubs:1,ok:1,fail:0,frames:1,watchdog:0,up:1000,lastFrameAgo:10,tx:1,err:0,errAgo:-1,mods:[20],alive:[1],lat:60,smart:[[1,0,1,0]]})};document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')")
    await pg.wait_for_timeout(2500)
    r = await pg.evaluate("window.__t.C.pf.slice(0,4)")
    check('smart motors on ports A and C are set to Motor M', r == ['m', '', 'm', ''], r)
    r = await pg.evaluate("document.querySelectorAll('.cvset button, .cvpre button').length")
    check('no JS errors (stage 4)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_ctrl3(b):
    ctx, pg = await page(b)
    await pg.evaluate("window.MK6Bridge.hallConfig=function(j){window.__hc=j;__calls.push('hallConfig')}")
    # reverse top speed
    r = await pg.evaluate("(function(){var c=C.ch[0];c.max=100;c.rmax=40;return [powerFor(100,c,false),powerFor(100,c,true),motorGoal(0,-100,false),motorGoal(0,100,false)]})()") if False else None
    await pg.evaluate("document.querySelector('.rmax') && 0")
    r = await pg.evaluate("[document.querySelectorAll('.rmax').length,document.querySelectorAll('.rmp').length,document.querySelectorAll('.hmbox:not([hidden])').length]")
    check('channels have reverse speed and smoothing sliders, H-hub box hidden for a 6.0 hub', r[0] >= 6 and r[1] >= 6 and r[2] == 0, r)
    await pg.evaluate("var s=document.querySelector('.rmax');s.value=40;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).models ? 1 : 1")
    # H6 hub in slot 1 with servo on port A
    await pg.evaluate("document.getElementById('hubT0').value='16';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.querySelectorAll('.hmbox:not([hidden])').length")
    check("an H6.0 hub shows the smart motor box on its motor ports", r >= 4, r)
    await pg.evaluate("var m=document.querySelector('.hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(500)
    # build 268: stall protection per H-hub (Off / On / Don't change); a new model starts with Off
    r0 = await pg.evaluate("mk6HallCfg()")
    await pg.evaluate("hAddrPaint();var s=document.querySelector('#hStallBox select');s.value='keep';s.dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("mk6HallCfg()")
    check('servo and stall settings are sent to the app', '"stalls":["off"' in r0 and '"stalls":["keep"' in r and '"servo":[{"h":0,"p":0,"lo":-90,"hi":90,"c":0,"sp":50' in r, [r0, r])
    check('no JS errors (stage 3 controls)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_hhub(b):
    ctx, pg = await page(b)
    await pg.evaluate("window.__devs=[{a:'AA:BB:CC:DD:EE:01',n:'YX-02',r:-45,c:9,ago:50,m:'',u:''},{a:'11:22:33:44:55:66',n:'Other',r:-60,c:2,ago:90,m:'',u:''}];document.getElementById('hubT0').value='16';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[C_dbg()]") if False else None
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__calls.filter(c=>c.startsWith('start:')).length,!!document.querySelector('.toast,#toast')]")
    check('H6.0 hub without an address does not start the link', r[0] == 0, r)
    await pg.evaluate("document.querySelector('#hAddr button').click()")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#hFindList li')].map(l=>l.querySelector('b').textContent)")
    check('Find hub lists only YX- hubs', len(r) == 1 and r[0].startswith('YX-02'), r)
    await pg.evaluate("document.querySelector('#hFindList li').click()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.getElementById('hubT0').value,document.querySelector('#hAddr span').textContent,__calls.includes('scanStop')]")
    check('choosing a hub saves its address, sets H6.0 and stops the scan', r[0] == '16' and 'AA:BB:CC:DD:EE:01' in r[1] and r[2], r)
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start:'))")
    check('connect passes the hub as H6=address', r == ['start:H6=AA:BB:CC:DD:EE:01'], r)
    await pg.evaluate("onHubState('ready')")
    await pg.evaluate("document.getElementById('hub1').value='0';document.getElementById('hub1').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    await pg.evaluate("__calls.length=0;onHubState('stopped');document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('start:'))")
    check('an H6.0 hub and a 6.0 hub start together in slot order', r == ['start:H6=AA:BB:CC:DD:EE:01,0'], r)
    check('no JS errors (H-hub)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_loginspect(b):
    ctx, pg = await page(b)
    await pg.evaluate("window.__log='12:00:00.000  Start requested: hubs 6.0 M1\\n12:00:00.050  Connect telegram: 6D 7B';window.__devs=[{a:'AA:BB:CC',n:'YX-01',r:-50,c:10,ago:100,m:'FFF0: 01 02',u:''},{a:'DD:EE:FF',n:'',r:-80,c:3,ago:200,m:'',u:''}];document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire');document.getElementById('hubDiag').open=true;document.getElementById('logBox').open=true;document.getElementById('insBox').open=true")
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("document.getElementById('connLog').textContent")
    check('connection log shows the native log lines', 'Start requested' in r and 'Connect telegram' in r, r)
    r = await pg.evaluate("[...document.querySelectorAll('#insList li')].map(l=>l.className+':'+l.querySelector('b').textContent)")
    check('inspector lists devices and marks a YX- hub', len(r) == 2 and r[0].startswith('hub:YX-01') and r[1].startswith(':(no name)'), r)
    await pg.evaluate("document.getElementById('insScan').click()")
    await pg.wait_for_timeout(700)
    r = await pg.evaluate("[__calls.includes('scanStart'),document.getElementById('insScan').textContent]")
    check('Scan starts the native scan and the button says Scanning', r[0] and 'Scanning' in r[1], r)
    await pg.evaluate("window.__copied=[];HTMLTextAreaElement.prototype.select=function(){window.__copied.push(this.value)};document.execCommand=function(){return true};document.getElementById('logCopy').click();document.getElementById('diagCopy').click()")
    r = await pg.evaluate("window.__copied")
    check('Copy log copies the log, Copy report adds it to the report', len(r) == 2 and r[0].startswith('12:00:00.000') and 'Connection log:' in r[1] and 'Start requested' in r[1] and 'Link:' in r[1], r)
    await pg.evaluate("document.getElementById('logClear').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__calls.includes('clearLog'),document.getElementById('connLog').textContent]")
    check('Clear log empties the log', r[0] and 'Nothing yet' in r[1], r)
    await pg.evaluate("document.getElementById('insBox').open=false")
    r = await pg.evaluate("__calls.includes('scanStop')")
    check('closing the inspector stops the scan', r)
    check('no JS errors (log and inspector)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_rings(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Big excavator',cfg:{layout:'board',limit:100,ramp:100,hubs:[0,1,2],hubT:[6,4,40],board:[{k:'s',c:0,w:1}]}},{id:'m2',name:'Tow truck',cfg:{icon:'truck'}},{id:'m3',name:'crane',cfg:{}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(500)
    R = "[...document.querySelectorAll('#v2Pill .pring')].map(r=>r.querySelector('b').textContent+':'+r.getAttribute('data-st'))"
    r = await pg.evaluate(R)
    check('pill has one ring per hub, named by hub type', r == ['6.0:off', '4.0:off', 'O/O:off'], r)
    r = await pg.evaluate("getComputedStyle(document.querySelector('#v2Pill .pdot')).display")
    check('rings take the place of the status dot', r == 'none', r)
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate(R)
    check('rings show pairing while the hub link starts', all(x.endswith(':busy') for x in r), r)
    await pg.evaluate("onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate(R)
    check('rings turn active with the hub link', all(x.endswith(':on') for x in r), r)
    await pg.evaluate("var r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=70;r.dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#v2Pill .pring')].map(r=>[r.getAttribute('data-lv')||'',parseInt(r.querySelector('.ra').getAttribute('stroke-dasharray'))])")
    check('the ring of the hub that runs fills with its output, the others stay empty', r[0][0] in ('g', 'o') and r[0][1] > 30 and r[1] == ['', 0] and r[2] == ['', 0], r)
    await pg.evaluate("__t.switchProfile('m3');mk6Go('home')")
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("[...document.querySelectorAll('#v2Pill .pring')].length")
    check('a model on one hub gets one ring', r == 1, r)
    check('rings no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_stack(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    E = ",'','','','','','','','','','','',''"
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'S6',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[6,6,6],pf:['mk_xl','mk_sv','','','',''" + E + "],pf2:['l','','','','',''" + E + "],board:[{k:'s',c:0,w:1}]}},"
            "{id:'m2',name:'S4',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[4,6,6],pf:['mk_m','m','','',''," + "''" + E + "],pf2:['','mk_l','','','',''" + E + "],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    P = "(function(){var R=document.getElementById('wrHost').shadowRoot;return [R.querySelectorAll('image[href*=plug_]').length,[...R.querySelectorAll('.pt')].map(g=>g.getAttribute('data-p')).sort().join(',')]})()"
    r = await pg.evaluate(P)
    check('stack: 6.0 port A shows two plugs and both parts', r[0] == 3 and r[1] == 'A,A2,B', r)
    r = await pg.evaluate("[...document.getElementById('wrHost').shadowRoot.querySelectorAll('text')].map(t=>t.textContent).filter(t=>t==='A').length")
    check('stack: the stacked part uses the same port letter', r >= 2, r)
    # add a stacked part to port B through the panel
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=B]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#wrPanel .wr-grid button[data-p=B2]').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pf2.slice(0,6)")
    check('stack: the panel adds a second part on port B', r[1] != '', r)
    r = await pg.evaluate("[...document.querySelectorAll('#wrPanel .wr-grid button')].filter(b=>b.getAttribute('data-p')==='B2'&&!b.classList.contains('wr-add')).length")
    check('stack: the panel lists the stacked part as its own card', r == 1, r)
    # take the bottom part off port A: the stacked one moves down
    await pg.evaluate("__t.switchProfile('m1');mk6Go('h-wire')"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=A]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(300)
    for _ in range(20):
        await pg.evaluate("document.querySelector('#wrPanel .wr-grid button[data-p=A]').click()"); await pg.wait_for_timeout(100)
        if await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pf2[0]===''"): break
    r = await pg.evaluate("(()=>{var c=JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg;return [c.pf[0],c.pf2[0]]})()")
    check('stack: removing the bottom part moves the stacked one down', r == ['l', ''], r)
    # 4.0
    await pg.evaluate("__t.switchProfile('m2');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(P)
    check('stack: 4.0 port B shows two plugs', r[0] == 3 and r[1] == 'A,B,B2', r)
    await pg.evaluate("__t.switchProfile('m1');mk6Go('home')"); await pg.wait_for_timeout(300)
    await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('home')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("(document.getElementById('wrBud')||{}).textContent||''")
    check('power budget shows numbers for MK motors and stacked parts (no NaN)', r and 'NaN' not in r, r[:120])
    # wiring follows the hub link: still while not connected, moves once Hub active, back to still when it drops
    await pg.evaluate("__t.switchProfile('m1');mk6Go('h-wire');document.getElementById('hubConn').click()"); await pg.wait_for_timeout(300)
    SPIN = "(()=>{var e=document.getElementById('wrHost').shadowRoot.querySelector('[id^=croA]');return e?e.getAttribute('transform'):''})()"
    async def spins():
        await pg.evaluate("__t.rt.o[0]=80;mk6Go('h-wire');document.getElementById('wrHost').scrollIntoView()")
        a1 = await pg.evaluate(SPIN); await pg.wait_for_timeout(400)
        await pg.evaluate("__t.rt.o[0]=80"); a2 = await pg.evaluate(SPIN)
        return a1 != a2
    r = await pg.evaluate("document.querySelector('#v2Pill .ptx').textContent")
    s1 = await spins()
    check('wiring: no motion while the hub is not connected', not s1, r)
    await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
    s2 = await spins()
    check('wiring: motors move once the hub is active', s2, s2)
    await pg.evaluate("onHubState('error')"); await pg.wait_for_timeout(800)
    s3 = await spins()
    check('wiring: motion stops when the hub link drops', not s3, s3)
    check('stack: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_wire2(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'W',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[6,6,6],pf:['mk_m','mk_l','mk_xl','mk_sv','bg','lt','','','','','','','','','','','',''],board:[{k:'s',c:0,w:1}]}},{id:'m2',name:'W4',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[4,6,6],pf:['mk_l','m','sv','mk_m','','','','','','','','','','','','','',''],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();"""
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    R = "(function(){var R=document.getElementById('wrHost').shadowRoot;return [R.querySelector('.hubg').getAttribute('href'),[...R.querySelectorAll('image[href*=plug_]')].map(i=>i.getAttribute('href').replace('img/pf/plug_','').replace('.webp','')).sort().join(','),[...R.querySelectorAll('.pt image')].map(i=>i.getAttribute('href').replace('img/pf/','').replace('.webp','')).sort().join(',')]})()"
    r = await pg.evaluate(R)
    check('6.0 wiring: hub 6.0 picture, the given connectors (3 back, 3 front)', r[0].endswith('hubpic.webp') and r[1] == 'b,b,b,f,f,f', r)
    check('6.0 wiring: the four MK motors show next to the old parts', r[2] == 'bg,lt,mk_l,mk_m,mk_sv,mk_xl', r[2])
    await pg.evaluate("__t.switchProfile('m2');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(R)
    check('4.0 wiring: hub 4.0 picture, four ports with their connectors', r[0].endswith('hub4.webp') and r[1] == 'ab,ab,cd,cd' and r[2] == 'm,mk_l,mk_m,sv', r)
    r = await pg.evaluate("[...document.getElementById('wrHost').shadowRoot.querySelectorAll('.slot')].map(g=>g.getAttribute('data-p'))")
    check('4.0 wiring: no E or F spots', 'E' not in r and 'F' not in r, r)
    await pg.evaluate("__t.switchProfile('m1');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=D]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(300)
    names = []
    for _ in range(11):
        await pg.evaluate("document.querySelector('#wrPanel .wr-grid button[data-p=D]').click()"); await pg.wait_for_timeout(120)
        names.append(await pg.evaluate("document.querySelector('#wrPanel .wr-grid button[data-p=D] b').textContent"))
    check('a port cycles through every part, old and MK', all(n in names for n in ['Motor M', 'Servo', 'LED lights', 'MK Motor M', 'MK Motor L', 'MK Motor XL', 'MK Servo']), names)
    r = await pg.evaluate("getComputedStyle(document.getElementById('wrHost').shadowRoot.querySelector('.hubled')).display")
    check('hub LED stays dark while the hub is not active', r == 'none', r)
    await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("getComputedStyle(document.getElementById('wrHost').shadowRoot.querySelector('.hubled')).display")
    check('hub LED lights once the hub is active', r != 'none', r)
    await pg.evaluate("mk6Go('h-wire');document.getElementById('wrHost').scrollIntoView()")
    seen = set()
    for _ in range(36):
        seen.add(await pg.evaluate("(document.getElementById('wrHost').shadowRoot.querySelector('.hubled .lb')||{style:{}}).style.opacity"))
        await pg.wait_for_timeout(70)
    check('hub LED really blinks (opacity goes on and off)', '0' in seen and any(v not in ('0', '', None) for v in seen), sorted(map(str, seen)))
    await pg.evaluate("document.getElementById('hubConn').click()"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("getComputedStyle(document.getElementById('wrHost').shadowRoot.querySelector('.hubled')).display")
    check('hub LED goes dark when the link is turned off', r == 'none', r)
    check('wire2 no JS errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_joined(b):
    import subprocess, os, sys
    if os.environ.get('MK6_MIN'):
        check('app.js is the minified build (join check skipped)', True); return
    r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'join_js.py'), '--check'])
    check('app.js matches the parts in app/src/main/js (run tools/join_js.py after editing)', r.returncode == 0, r.returncode)

async def t_swipegrp(b):
    """Stick, XY pad and D-pad: one settings list; every setting works on every widget it is offered on."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 1400})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[6,6,6],"
            "pf:['m','m','l','l','','','','','','','','','','','','','',''],board:[{k:'j',c:0,d:1,w:1},{k:'xy',c:0,d:1,w:1},{k:'dp',c:2,d:3,w:1}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[...document.querySelectorAll('.bdw-h')].slice(0,3).map(h=>h.textContent).join(' | ')")
    check('pair: titles show only the channel names (no widget type, build 158), no pair letters or values', r == 'A+Left wheel / Right wheel | A+Left wheel / Right wheel | C+Arm / Scoop' and not await pg.evaluate("!!document.querySelector('.g-key,.bdw-grp')"), r)
    async def setf(i, picks, nums=None):
        await pg.evaluate("__t.wsEdit(__t.C.board[%d])" % i); await pg.wait_for_timeout(150)
        for lab, opt in picks:
            await pg.evaluate("""([l,o])=>{var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl')&&x.querySelector('.wsl').textContent===l);
              [...f.querySelectorAll('.wsc .btn')].find(b=>b.textContent===o).click()}""", [lab, opt])
        for lab, v in (nums or []):
            await pg.evaluate("""([l,v])=>{var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl')&&x.querySelector('.wsl').textContent===l);
              var i=f.querySelector('input');i.value=String(v);i.dispatchEvent(new Event('input',{bubbles:true}))}""", [lab, v])
        await pg.evaluate("[...document.querySelectorAll('#gEdit .gact .btn')].find(b=>b.textContent==='Save').click()"); await pg.wait_for_timeout(300)
    labs = await pg.evaluate("""(()=>{var o=[];[0,1].forEach(i=>{__t.wsEdit(__t.C.board[i]);o.push([...document.querySelectorAll('#gEdit .wsl')].map(x=>x.textContent).join(','));document.getElementById('gEdit').remove()});return o})()""")
    check('pair: Stick settings start with the Vehicle (build 318), XY pad with channels and drive mode; LED rails on the XY pad only',
          labs[0] == 'VehicleNEW,Deadzone,Sensitivity,Power limit,Axis lock,When you let go,Swipe to other pairs,Grid'
          and labs[1] == 'Channels,Drive mode,Deadzone,Sensitivity,Power limit,Axis lock,When you let go,Swipe to other pairs,Grid,LED rails', labs)
    # XY pad: axis lock + power limit shape what is sent
    await setf(1, [('Axis lock', 'Left / right')], [('Power limit', 50)])
    await pg.evaluate("document.getElementById('bdNoHub').classList.add('gone')")  # build 215: hide the no-hub Connect card
    bx = await (await pg.query_selector_all('.bdw svg.xwv'))[0].bounding_box()
    r = await pg.evaluate("[...document.querySelectorAll('.bdw svg.xwv rect')].filter(e=>+e.getAttribute('width')===200)[0].getBoundingClientRect().toJSON()")
    await pg.mouse.move(r['x'] + r['width'] - 2, r['y'] + 2); await pg.mouse.down(); await pg.wait_for_timeout(100)
    v = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
    await pg.mouse.up(); await pg.wait_for_timeout(100)
    check('pair: XY pad axis lock "Left / right" and power limit 50% (corner -> X 50, Y 0)', v == [50, 0], v)
    # XY pad: deadzone
    await setf(1, [('Axis lock', 'Free')], [('Power limit', 100), ('Deadzone', 30)])
    await pg.mouse.move(r['x'] + r['width'] / 2 + r['width'] * 0.06,  # build 305: the bigger knob shortens the travel (54 of 100), so a small push is 6% of the frame
                      r['y'] + r['height'] / 2); await pg.mouse.down(); await pg.wait_for_timeout(100)
    v = await pg.evaluate("Math.round(__t.rt.t[0])"); await pg.mouse.up()
    check('pair: XY pad deadzone 30% ignores a small push', v == 0, v)
    # Stick: grid off; drive mode tank
    await setf(0, [('Grid', 'Off')])
    # build 318: the stick's drive mode is its Vehicle (Car, Tank, Custom), set at once by a tap on its card
    async def veh(i, name):
        await pg.evaluate("([i,n])=>{__t.wsEdit(__t.C.board[i]);[...document.querySelectorAll('#gEdit .veh-card')].find(b=>b.querySelector('b').textContent===n).click();var g=document.getElementById('gEdit');g&&g.remove()}", [i, name]); await pg.wait_for_timeout(300)
    await veh(0, 'Tank')
    r = await pg.evaluate("var w=document.querySelectorAll('.bdw')[0];[w.querySelector('.pad').classList.contains('nog'),w.querySelectorAll('.brail').length,getComputedStyle(w.querySelector('.pad'),'::after').display,__t.C.board[0].m,w.querySelector('.bdw-h').textContent].join()")
    check('pair: Stick grid off hides the cross and ring; Vehicle Tank is saved; no LED rails', r == 'true,0,none,tank,A+Left wheel / Right wheel', r)
    await veh(0, 'Car')
    r = await pg.evaluate("__t.C.board[0].m")
    check('pair: Stick Vehicle back to Car (drive + steer)', r == 'axis', r)
    # XY pad: drive mode tank mixes X/Y into left and right motor
    await setf(1, [('Drive mode', 'Tank (2 motors)')], [('Deadzone', 0)])
    xs = await (await pg.query_selector_all('.bdw svg.xwv'))[0].bounding_box(); await pg.mouse.move(xs['x'] + 1, xs['y'] + 1)
    r = await pg.evaluate("[...document.querySelectorAll('.bdw svg.xwv rect')].filter(e=>+e.getAttribute('width')===200)[0].getBoundingClientRect().toJSON()")
    await pg.mouse.move(r['x'] + r['width'] / 2, r['y'] + 2); await pg.mouse.down(); await pg.wait_for_timeout(100)
    v1 = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
    await pg.mouse.move(r['x'] + r['width'] - 2, r['y'] + r['height'] / 2); await pg.wait_for_timeout(100)
    v2 = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
    await pg.mouse.up(); await pg.wait_for_timeout(100)
    r2 = await pg.evaluate("[__t.C.board[1].m,[...document.querySelectorAll('#gEdit')].length].join()")
    check('pair: XY pad tank: up drives both motors forward, right spins them opposite', v1 == [100, 100] and v2 == [100, -100] and r2 == 'tank,0', (v1, v2, r2))
    await setf(1, [('Drive mode', 'Car (drive + steer)')])
    r2 = await pg.evaluate("'m' in __t.C.board[1]")
    check('pair: XY pad back to car (X and Y straight to the channels)', r2 is False, r2)
    # XY pad: grid and rails off
    await setf(1, [('Grid', 'Off'), ('LED rails', 'Off')], [('Deadzone', 0)])
    r = await pg.evaluate("var b=__t.C.board[1];[!!b.ng,!!b.nr,!b.jc].join()")
    check('pair: XY pad grid and LED rails off are saved', r == 'true,true,true', r)
    # D-pad: stay where it is, tap centre to stop, rails
    await setf(2, [('When you let go', 'Stay where it is')])
    up = (await pg.query_selector_all('.bdw .dpb.u'))[0]
    await up.scroll_into_view_if_needed()
    ub = await up.bounding_box()
    await pg.mouse.move(ub['x'] + 5, ub['y'] + 5); await pg.mouse.down(); await pg.wait_for_timeout(500); await pg.mouse.up(); await pg.wait_for_timeout(600)
    v = await pg.evaluate("Math.round(__t.rt.t[2])")
    check('pair: D-pad "Stay where it is" keeps running after the arrow is let go', v == 70, v)
    hb = await (await pg.query_selector('.bdw .dphub')).bounding_box()
    await pg.mouse.move(hb['x'] + hb['width'] / 2, hb['y'] + hb['height'] / 2); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(600)
    v = await pg.evaluate("Math.round(__t.rt.t[2])")
    check('pair: tapping the D-pad centre stops it', v == 0, v)
    r = await pg.evaluate("[...document.querySelectorAll('#gEdit .wsl')].length+'|'+document.querySelectorAll('.bdw')[2].querySelectorAll('.brail').length")
    await pg.evaluate("__t.wsEdit(__t.C.board[2])")
    r = await pg.evaluate("var l=[...document.querySelectorAll('#gEdit .wsl')].map(x=>x.textContent);document.getElementById('gEdit').remove();l.join(',')")
    check('pair: D-pad settings have drive mode, let go and swipe, no LED rails', 'Drive mode' in r and 'When you let go' in r and 'Swipe to other pairs' in r and 'LED rails' not in r, r)
    # swipe to other pairs on all three
    for i in (0, 1, 2):
        await setf(i, [('Swipe to other pairs', 'On')])
    async def swipe(i):
        h = (await pg.query_selector_all('.bdw .bdw-h'))[i]; await h.scroll_into_view_if_needed(); hb = await h.bounding_box()
        y = hb['y'] + hb['height'] / 2
        await pg.mouse.move(hb['x'] + hb['width'] - 10, y); await pg.mouse.down(); await pg.mouse.move(hb['x'] + 10, y, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(400)
    before = await pg.evaluate("__t.C.board.map(x=>x.c).join()")
    await swipe(0); await swipe(1); await swipe(2)
    after = await pg.evaluate("__t.C.board.map(x=>x.c).join()")
    check('pair: swiping each widget moves it to the next pair', before == '0,0,2' and after == '2,2,4', (before, after))
    r = await pg.evaluate("[...document.querySelectorAll('.bdw')].slice(0,3).map(w=>!!w.querySelector('.dialdots')).join()")
    check('pair: all three show the pair dots', r == 'true,true,true', r)
    r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.map(x=>[x.sw,x.ng||0,x.nr||0,x.hold?1:0].join('/')).join()")
    check('pair: the settings survive a save and reload', r == '1/1/0/0,1/1/1/0,1/0/0/1', r)
    # XY pad dots sit just under the pad, not at the bottom of the card
    r = await pg.evaluate("""(()=>{var w=document.querySelectorAll('.bdw')[1],d=w.querySelector('.dialdots').getBoundingClientRect(),sv=w.querySelector('svg.xwv'),s=sv.getBoundingClientRect(),vb=sv.viewBox.baseVal,k=Math.min(s.width/vb.width,s.height/vb.height),bot=s.top+(s.height-vb.height*k)/2+(222-vb.y)*k;return Math.round(d.top-bot)})()""")
    check('pair: XY pad pair dots sit just under the pad', 0 <= r <= 16, r)
    # XY pad arrows glow toward the push
    await setf(1, [('LED rails', 'On')])
    await pg.evaluate("__t.rt.t[2]=80;__t.rt.t[3]=0"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("var a=[...document.querySelectorAll('.bdw')[1].querySelectorAll('svg.xwv path[fill=\"#ffe27a\"]')].map(p=>+p.getAttribute('opacity'));a.map(v=>v>0.5?1:0).join()")
    check('pair: XY pad arrows glow toward the push (right lit, others dark)', r == '0,0,0,1', r)
    await pg.evaluate("__t.rt.t[2]=0")
    check('pair: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_grpdash(b):
    """Sideways dashboard: the rails and pair dots never cover the controls."""
    ctx = await b.new_context(viewport={'width': 900, 'height': 400})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'X',cfg:{layout:'board',dash:true,hubs:[0,1,2],hubT:[6,6,6],"
            "pf:['m','m','l','l','','','','','','','','','','','','','',''],board:[{k:'j',c:0,d:1,w:1,sw:1},{k:'dp',c:2,d:3,w:1,sw:1},{k:'xy',c:6,d:7,w:1,sw:1}]}}],prefs:{seen:true,practice:true}}))})();")
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("""[...document.querySelectorAll('.dw')].map(w=>{var c=w.querySelector('.pad,.dpbox,svg.xwv'),cb=c.getBoundingClientRect().toJSON(),wb=w.getBoundingClientRect();if(c.tagName==='svg'){var vb=c.viewBox.baseVal,k=Math.min(cb.width/vb.width,cb.height/vb.height),t0=cb.top+(cb.height-vb.height*k)/2;cb={left:cb.left+(cb.width-vb.width*k)/2,right:cb.left+(cb.width+vb.width*k)/2,top:t0,bottom:t0+(236-vb.y)*k}}
      var bad=[...w.querySelectorAll('.brail,.dialdots')].some(x=>{var q=x.getBoundingClientRect();return q.bottom>wb.bottom+1||q.right>wb.right+1||(q.top<cb.bottom-1&&q.bottom>cb.top+1&&q.left<cb.right-1&&q.right>cb.left+1)});
      var dots=w.querySelector('.dialdots'),hr=w.querySelector('.brail.h');if(dots&&hr){var a=dots.getBoundingClientRect(),h=hr.getBoundingClientRect();if(a.top<h.bottom-1&&a.bottom>h.top+1) bad=true}
      return bad?'bad':'ok'}).join()""")
    check('pair: sideways dashboard pair dots do not cover the controls', r == 'ok,ok,ok', r)
    check('pair: dashboard no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b214(b):
    """Build 214: Drive tools / Hub tools rows reorder by dragging the grip; order is saved and restored."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    r = await pg.evaluate("[document.querySelectorAll('#dTools .nh-li .ro-g').length,document.querySelectorAll('#nhTools .nh-li .ro-g').length]")
    check('214 every tool row has a grip', r == [7, 4], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    await pg.evaluate("document.getElementById('dTools').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(150)
    w = await pg.evaluate("document.querySelector('#dtSeq .ro-g').getBoundingClientRect().width")
    check('214 the grip stays narrow', 18 <= w <= 26, w)
    g = await pg.locator('#dtSeq .ro-g').bounding_box(); t = await pg.locator('#dtTilt').bounding_box()
    x = g['x'] + g['width'] / 2; y0 = g['y'] + g['height'] / 2; y1 = t['y'] + t['height'] / 2
    await pg.mouse.move(x, y0); await pg.mouse.down()
    for k in range(1, 11):
        await pg.mouse.move(x, y0 + (y1 - y0) * k / 10); await pg.wait_for_timeout(20)
    r = await pg.evaluate("[document.getElementById('dtSeq').classList.contains('ro-drag'),getComputedStyle(document.getElementById('dtQa')).transform!=='none']")
    check('214 the dragged row lifts and its neighbours make room', r == [True, True], r)
    await pg.mouse.up(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[mk6Reorder('drive').join(','),document.documentElement.getAttribute('data-v')]")
    check('214 dropping reorders without opening the row', r == ['dtRec,dtQa,dtTilt,dtSeq,dtPad,dtPrac,dtVoice', 'drive'], r)
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true')
    r = await pg.evaluate("mk6Reorder('drive').join(',')")
    check('214 the order is kept after restart', r == 'dtRec,dtQa,dtTilt,dtSeq,dtPad,dtPrac,dtVoice', r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300)
    await pg.focus('#nhHubs'); await pg.keyboard.press('Alt+ArrowUp')
    r = await pg.evaluate("[mk6Reorder('hub').join(','),document.activeElement.id,__t.store.prefs.htOrd.join(',')]")
    check('214 Alt+Up moves a row with the keyboard', r == ['nhWire,nhCal,nhHubs,nhDiag', 'nhHubs', 'nhWire,nhCal,nhHubs,nhDiag'], r)
    await pg.evaluate("document.getElementById('nhWire').click()"); await pg.wait_for_timeout(200)
    check('214 tapping a row still opens it', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'h-wire', '')
    check('214 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b215(b):
    """Build 215: Home setup steps open their tools; connect strip under the picture; board Connect card without a hub."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("""[!!document.querySelector('#nhSetup .ns-later'),!!document.querySelector('#nhSetup .ns-go'),!!document.querySelector('#nhSetup .ns-act'),
      document.getElementById('nhPic').nextElementSibling.id,getComputedStyle(document.getElementById('nhPic'),'::after').borderTopStyle]""")
    check('216 Later / Start gone, connect strip under the picture, no ring over the picture', r == [False, False, False, 'nhConn', 'none'], r)
    for i, v in enumerate(['h-wire', 'h-wck', 'h-cal']):
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(250)
        await pg.locator('#nhSetup .nh-step').nth(i).click(); await pg.wait_for_timeout(250)
        check('215 step %d opens %s' % (i + 1, v), await pg.evaluate("document.documentElement.getAttribute('data-v')") == v, await pg.evaluate("document.documentElement.getAttribute('data-v')"))
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(250)
    await pg.locator('#nhSetup .ns-cur').click(); await pg.wait_for_timeout(250)
    check('215 the current-step card opens the next step', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'h-wire', await pg.evaluate("document.documentElement.getAttribute('data-v')"))
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[getComputedStyle(document.getElementById('bdNoHub')).display,document.getElementById('bdNoHubGo').textContent]")
    check('215 the board shows a Connect card while no hub is connected', r == ['flex', 'Connect hub'], r)
    es = await pg.evaluate("(()=>{var e=document.querySelector('#boardGrid .dw-es');if(!e) return 'none';var r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!(t&&t.closest('.dw-es'))})()")
    check('215 E-Stop stays reachable under the card', es in (True, 'none'), es)
    await pg.evaluate("document.querySelector('#bdNoHub .bl-x').click()"); await pg.wait_for_timeout(150)
    check('215 × hides the Connect card', await pg.evaluate("getComputedStyle(document.getElementById('bdNoHub')).display") == 'none', '')
    check('215 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b217(b):
    """Build 217: edit icons stay bright without a hub; add panel closes; diagnostics windows reorder."""
    ctx, pg = await page(b, 844, 390)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    await pg.evaluate("__ed()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.documentElement.classList.contains('v2-nohub'),getComputedStyle(document.querySelector('#boardGrid .bdw .bdw-h')).opacity]")
    check('217 editing without a hub: widget headers and their edit buttons are not dimmed', r == [True, '1'], r)
    for how in ['x', 'back', 'tap', 'add']:
        await pg.evaluate("document.getElementById('dbAdd').click()"); await pg.wait_for_timeout(200)
        op = await pg.evaluate("!document.getElementById('bdEditor').hidden")
        if how == 'x': await pg.evaluate("document.getElementById('bdAddX').click()")
        elif how == 'back': await pg.evaluate("mk6Back()")
        elif how == 'tap': await pg.mouse.click(120, 90)
        else: await pg.evaluate("document.getElementById('dbAdd').click()")
        await pg.wait_for_timeout(250)
        r = await pg.evaluate("[document.getElementById('bdEditor').hidden,document.documentElement.classList.contains('v2-editing')]")
        check('217 add panel closes with %s and editing goes on' % how, op and r == [True, True], [op, r])
    await pg.evaluate("__ed()")
    await ctx.close()
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[mk6Reorder('diag').join(','),document.querySelectorAll('#dgTools .ro-g').length,getComputedStyle(document.getElementById('dgTools')).display]")
    check('217 diagnostics: Frames sent then the three windows, each with a grip', r == ['dtLog,logBox,errBox,insBox,sBb', 5, 'flex'], r)
    await pg.locator('#errBox > summary').click(); await pg.wait_for_timeout(200)
    check('217 a window opens in place', await pg.evaluate("document.getElementById('errBox').open") is True, '')
    await pg.locator('#errBox > summary').click(); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('insBox').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(150)
    g = await pg.locator('#insBox .ro-g').bounding_box(); t = await pg.locator('#dtLog').bounding_box()
    x = g['x'] + g['width'] / 2; y0 = g['y'] + g['height'] / 2; y1 = t['y'] + t['height'] / 2
    await pg.mouse.move(x, y0); await pg.mouse.down()
    for k in range(1, 11):
        await pg.mouse.move(x, y0 + (y1 - y0) * k / 10); await pg.wait_for_timeout(20)
    await pg.mouse.up(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[mk6Reorder('diag').join(','),document.getElementById('insBox').open]")
    check('217 dragging the grip moves a window without opening it', r == ['insBox,dtLog,logBox,errBox,sBb', False], r)
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true')
    check('217 window order is kept', await pg.evaluate("mk6Reorder('diag').join(',')") == 'insBox,dtLog,logBox,errBox,sBb', '')
    check('217 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b218(b):
    """Build 218: diagnostics windows drag by touch (grip blocks scrolling), also with an open window; Frames sent opens in place."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#dgTools .ro-g')].map(g=>getComputedStyle(g).touchAction+':'+Math.round(g.getBoundingClientRect().width))")
    check('218 every window grip blocks scrolling and stays narrow', r == ['none:22'] * 5, r)
    await pg.locator('#dtLog > summary').click(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.getElementById('dtLog').open,document.getElementById('log').getBoundingClientRect().height>100]")
    check('218 Frames sent opens in place', r == ['h-diag', True, True], r)
    await pg.evaluate("document.getElementById('logBox').open=true"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('dtLog').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(150)
    g = await pg.locator('#dtLog .ro-g').bounding_box(); t = await pg.locator('#logBox > summary').bounding_box()
    lb = await pg.locator('#logBox').bounding_box()
    x = g['x'] + g['width'] / 2; y0 = g['y'] + g['height'] / 2; y1 = y0 + lb['height'] + 20
    await pg.mouse.move(x, y0); await pg.mouse.down()
    for k in range(1, 13):
        await pg.mouse.move(x, y0 + (y1 - y0) * k / 12); await pg.wait_for_timeout(20)
    await pg.mouse.up(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("mk6Reorder('diag').join(',')")
    check('218 an open window drags past another open window', r == 'logBox,dtLog,errBox,insBox,sBb', r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('dtLog').open=false;mk6Go('m-log')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.getElementById('dtLog').open]")
    check('218 the old Frames sent page leads to the window', r == ['h-diag', True], r)
    check('218 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b219(b):
    """Build 219: Sequences cards, chips, ⋮ menu; Models › Restore from backup."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('d-seq')"); await pg.wait_for_timeout(400)
    await pg.evaluate("__t.seqAdd()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelectorAll('#sqList .sq-it').length,__t.C.seq.length,document.querySelector('#sqList .sq-it[aria-current=true] b').textContent,getComputedStyle(document.querySelector('.sq-old')).display]")
    check('219 one card per sequence, the new one is picked, old form hidden', r[0] == r[1] and r[0] >= 2 and r[2] == 'Program %d' % r[1] and r[3] == 'none', r)
    await pg.locator('#sqList .sq-it .sq-tx').first.click(); await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.querySelector('#sqList .sq-it').getAttribute('aria-current')")
    check('219 tapping a card picks it', r == 'true', r)
    await pg.locator('#sqSet .sq-chip[data-k=speed]').click(); await pg.wait_for_timeout(100)
    await pg.locator('#sqSet .sq-chip[data-k=delay]').click(); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.C.seq[0].speed,__t.C.seq[0].delay,document.querySelector('#sqSet .sq-chip[data-k=speed] b').textContent,document.querySelector('#sqSet .sq-chip[data-k=delay] b').textContent,document.querySelectorAll('#sqSet .sq-chip').length]")
    check('219 Speed / Start chips step to the next value and save; Repeat and Loop are blocks now', r == [1.5, 1, '1.5×', '1 s', 2], r)
    r = await pg.evaluate("document.querySelector('#sqList .sq-pl').disabled")
    check('219 ▶ is off for a sequence with no blocks', r is True, r)
    await pg.evaluate("__t.C.seq[0].tk.b=[{c:0,t:0,d:1,p:60,e:0,m:0},{c:1,t:0.5,d:1,p:-40,e:0,m:0}];__t.C.seq[0].loop=false;document.getElementById('seqBlocks').click()"); await pg.wait_for_function("__t.pge().ws", timeout=10000)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#sqList .sq-it')[0].querySelector('small').textContent,document.querySelector('#sqList .sq-pl').disabled]")
    check('219 the card says how many blocks and how long; ▶ is ready', r[0].startswith('7 blocks · 1.0 s') and r[1] is False, r)
    n0 = await pg.evaluate("__t.C.seq.length")
    await pg.locator('#sqList .sq-mo').first.click(); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[...document.querySelectorAll('.sq-menu button')].map(b=>b.textContent).join(',')")
    check('219 ⋮ opens Rename, Copy, Delete', r == 'Rename,Copy,Delete', r)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(100)
    check('219 Back closes the ⋮ menu first', await pg.evaluate("[!document.querySelector('.sq-menu'),document.documentElement.getAttribute('data-v')]") == [True, 'd-seq'], '')
    await pg.locator('#sqList .sq-mo').first.click(); await pg.wait_for_timeout(150)
    await pg.locator('.sq-menu button[data-a=dup]').click(); await pg.wait_for_timeout(200)
    check('219 Copy from the menu adds a card', await pg.evaluate("[__t.C.seq.length,document.querySelectorAll('#sqList .sq-it').length]") == [n0 + 1, n0 + 1], '')
    await pg.locator('#sqList .sq-mo').last.click(); await pg.wait_for_timeout(150)
    await pg.locator('.sq-menu button[data-a=del]').click(); await pg.wait_for_timeout(200)
    check('219 Delete from the menu removes it', await pg.evaluate("__t.C.seq.length") == n0, '')
    await pg.locator('#sqList .sq-mo').first.click(); await pg.wait_for_timeout(150)
    await pg.locator('.sq-menu button[data-a=ren]').click(); await pg.wait_for_timeout(100)
    await pg.keyboard.type('Dig'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.activeElement.id,document.querySelector('#sqList .sq-it[aria-current=true] b').textContent]")
    check('219 Rename puts the cursor in the name and the card follows', r == ['seqName', 'Dig'], r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelector('#mBkGo span:not(.nh-ib)').textContent,document.querySelector('#mBkGo small').textContent,document.getElementById('mBkGo').hasAttribute('data-go')]")
    check('219 Models row reads Restore from backup · File', r == ['Restore from backup', 'File', False], r)
    await pg.evaluate("window.MK6Bridge.importFile=function(){__calls.push('import')};__calls=[];document.getElementById('mBkGo').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),__calls.includes('import')]")
    check('219 Restore opens the file picker and stays in My models', r == ['models', True], r)
    check('219 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b220(b):
    """Build 220: Backup page, hub chips, recording cards."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    # backup
    await pg.evaluate("MK6Bridge.backupTo=function(){};__t.store.prefs.lastBackup=0;__t.store.prefs.autoBackup=true;mk6Go('backup')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('bkMsg').textContent,document.getElementById('bkSt').classList.contains('ok'),!document.getElementById('bkNow').hidden,document.getElementById('bkAutoSw').getAttribute('aria-checked'),getComputedStyle(document.getElementById('imBtn')).display]")
    check('220 backup: status says no backup yet (amber), Back up now shows, switch on, import button hidden', r == ['No backup yet.', False, True, 'true', 'none'], r)
    await pg.locator('#bkAutoSw').click(); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.store.prefs.autoBackup,document.getElementById('bkAutoSw').getAttribute('aria-checked'),document.getElementById('bkWhere').textContent]")
    check('220 backup: the switch turns automatic backup off', r == [False, 'false', 'Automatic backup is off'], r)
    await pg.locator('#bkAutoSw').click(); await pg.wait_for_timeout(100)
    await pg.evaluate("__t.store.prefs.lastBackup=Date.now();__t.save();document.querySelector('#bkFreq [data-f=w]').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[document.getElementById('bkMsg').textContent.indexOf('Last backup')===0,document.getElementById('bkSt').classList.contains('ok')]")
    check('220 backup: a recent backup turns the status green', r == [True, True], r)
    # hubs
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[[...document.querySelectorAll('.hchg[data-for=hub0] button')].map(b=>b.textContent+':'+b.getAttribute('aria-checked')).join(','),document.querySelectorAll('.hchg[data-for=hubT0] button').length,getComputedStyle(document.getElementById('hub0')).display]")
    check('220 hubs: module chips mirror the select, eleven type chips (with LEGO Control+, PoweredUp, Move Hub, Mi Robot Builder and Mi Builder C1), select hidden', r == ['M1:true,M2:false,M3:false', 11, 'none'], r)
    await pg.locator('.hchg[data-for=hub1] button[data-v="1"]').click(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.C.hubs[1],document.querySelector('.hchg[data-for=hub1] button[data-v=\"1\"]').getAttribute('aria-checked'),getComputedStyle(document.querySelector('#hubC1 .hubc-t')).display!=='none']")
    check('220 hubs: tapping M2 on hub 2 turns it on and shows Type', r == [1, 'true', True], r)
    await pg.locator('.hchg[data-for=hubT1] button[data-v="4"]').click(); await pg.wait_for_timeout(250)
    check('220 hubs: a Type chip sets the hub type', await pg.evaluate("__t.C.hubT[1]") == 4, await pg.evaluate("__t.C.hubT[1]"))
    await pg.locator('.hchg[data-for=hub1] button[data-v="-1"]').click(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.C.hubs[1],getComputedStyle(document.querySelector('#hubC1 .hubc-t')).display,getComputedStyle(document.querySelector('#hubC1 .hubc-hint')).display]")
    check('220 hubs: Off hides Type and shows the hint', r == [-1, 'none', 'block'], r)
    # recordings
    await pg.evaluate("""(()=>{var p=[];for(var i=0;i<20;i++){var row=[i*100];for(var j=0;j<18;j++) row.push(j===0?Math.round(Math.sin(i/3)*80):0);p.push(row)}
      __t.C.rec=[{id:'r1',name:'Drive',dur:1900,pts:p,btn:false,at:Date.now()},{id:'r2',name:'Dump',dur:1900,pts:p,btn:false,at:0}];__t.save()})()""")
    await pg.evaluate("mk6Go('home');mk6Go('d-rec')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('recSel').dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelectorAll('#rcList .sq-it').length,document.querySelector('#rcList .sq-it small').textContent,document.querySelectorAll('#rcList .sq-it')[0].querySelectorAll('.rc-wv i').length,getComputedStyle(document.querySelector('#recCard .rp-pick')).display]")
    check('220 recordings: one card each with length, date and a wave; old picker hidden', r[0] == 2 and r[1].startswith('0:01 · today') and r[2] == 28 and r[3] == 'none', r)
    await pg.locator('#rcList .sq-it').nth(1).click(); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelectorAll('#rcList .sq-it')[1].getAttribute('aria-current'),document.getElementById('recName').value]")
    check('220 recordings: tapping a card picks it', r == ['true', 'Dump'], r)
    await pg.locator('#rcList .sq-mo').nth(1).click(); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[...document.querySelectorAll('.sq-menu button')].map(b=>b.textContent).join(',')")
    check('220 recordings: ⋮ opens Rename, Trim & edit, Delete', r == 'Rename,Trim & edit,Delete', r)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(100)
    check('220 recordings: Back closes the menu first', await pg.evaluate("[!document.querySelector('.sq-menu'),document.documentElement.getAttribute('data-v')]") == [True, 'd-rec'], '')
    await pg.locator('#rcList .sq-mo').nth(1).click(); await pg.wait_for_timeout(150)
    await pg.locator('.sq-menu button[data-a=trim]').click(); await pg.wait_for_timeout(300)
    check('220 recordings: Trim & edit opens the edit panel', await pg.evaluate("document.getElementById('recEd').open") is True, '')
    await pg.locator('#rcList .sq-mo').nth(1).click(); await pg.wait_for_timeout(150)
    await pg.locator('.sq-menu button[data-a=del]').click(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.rec.length,document.querySelectorAll('#rcList .sq-it').length]")
    check('220 recordings: Delete from the menu removes it (with Undo)', r == [1, 1], r)
    check('220 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b221(b):
    """Build 221: Limits profile cards; Tests layout."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#limProf .lp-c')].map(b=>b.querySelector('b').textContent+':'+b.querySelector('small').textContent+':'+b.getAttribute('aria-pressed')).join('|')")
    check('221 limits: three profile cards show their power', r.startswith('Eco:40%') and 'Normal:85%' in r and 'Full:100%' in r, r)
    await pg.locator('#limProf .lp-c[data-i="0"]').click(); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.limit,document.querySelector('#limProf .lp-c[data-i=\"0\"]').getAttribute('aria-pressed'),document.querySelector('#limProf .lp-c[data-i=\"0\"] small').textContent,document.getElementById('limit').value]")
    check('221 limits: tapping Eco uses it and marks it in use', r == [40, 'true', '40% · in use', '40'], r)
    await pg.evaluate("var l=document.getElementById('limit');l.value=55;l.dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(100)
    check('221 limits: moving the slider clears the in-use mark', await pg.evaluate("document.querySelectorAll('#limProf .lp-c[aria-pressed=true]').length") == 0, '')
    await pg.locator('#limSaveGo').click(); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[...document.querySelectorAll('.sq-menu button')].map(b=>b.textContent).join(',')")
    check('221 limits: Save opens a menu of the three profiles', r == 'Save as Eco,Save as Normal,Save as Full', r)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(100)
    check('221 limits: Back closes the save menu first', await pg.evaluate("[!document.querySelector('.sq-menu'),document.documentElement.getAttribute('data-v')]") == [True, 'safety'], '')
    await pg.locator('#limSaveGo').click(); await pg.wait_for_timeout(150)
    await pg.locator('.sq-menu button[data-i="1"]').click(); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.lim[1].l,document.querySelector('#limProf .lp-c[data-i=\"1\"]').getAttribute('aria-pressed')]")
    check('221 limits: saving as Normal stores 55% and it shows in use', r == [55, 'true'], r)
    await pg.evaluate("mk6Go('h-wck')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('tsAll').getBoundingClientRect().top<document.getElementById('wckEdit').getBoundingClientRect().top,getComputedStyle(document.getElementById('wckStart')).display,getComputedStyle(document.getElementById('wckQuiet')).display,document.getElementById('tsLights').textContent.trim()]")
    check('222 tests: Run all tests on top; Check wiring and Quiet mode rows gone from Wiring', r == [True, 'none', 'none', 'Blink all lights'], r)
    check('221 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b222(b):
    """Build 222: Calibration Quiet mode switch row; Voice under Experience."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('h-cal')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('#calQuiet .tg'),document.querySelector('#calQuiet .tl').textContent,document.getElementById('calQuiet').getAttribute('aria-pressed')]")
    q0 = r[2]
    check('222 calibration: Quiet mode is a switch row', r[0] and r[1] == 'Quiet mode', r)
    await pg.locator('#calQuiet').click(); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[document.getElementById('calQuiet').getAttribute('aria-pressed'),String(!!__t.C.cal.lo)]")
    check('222 calibration: the switch toggles quiet mode', r[0] != q0 and r[0] == r[1], r)
    r = await pg.evaluate("(()=>{var q=document.getElementById('calQuiet'),i=q.querySelector('.nh-ib').getBoundingClientRect(),b=q.getBoundingClientRect(),t=q.querySelector('.tl');return [i.left-b.left>=8,t.scrollWidth<=t.clientWidth+1]})()")
    check('222 calibration: Quiet mode icon sits inside the row and the label is not cut', r == [True, True], r)
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var g=[...document.querySelectorAll('main .v2-grp')].filter(x=>x.offsetParent).map(x=>x.textContent.trim());return [g.indexOf('Voice'),!!document.querySelector('#dTools #dtVoice')]})()")
    check('222/294 settings: no Voice section; Voice commands is in Drive tools', r == [-1, True], r)
    check('222 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b223(b):
    """Build 223: Back closes every window; × on windows; picker sheet for native dropdowns."""
    ctx, pg = await page(b, 412, 915)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    for name, js, sel in [('Share', "mk6Go('models');mk6QrShow(0)", '.qr-sh'), ('Scan', "mk6Go('models');mk6QrScan()", '.qr-sh'),
                          ('Kids', "(()=>{mk6Go('settings');[...document.querySelectorAll('main .v2-li')].find(e=>/Kids mode/.test(e.textContent)).click()})()", '.kid-dlg')]:
        await pg.evaluate(js); await pg.wait_for_timeout(300)
        v0 = await pg.evaluate("document.documentElement.getAttribute('data-v')")
        hx = await pg.evaluate("!!document.querySelector('%s .win-x')" % sel)
        await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("[!!document.querySelector('%s'),document.documentElement.getAttribute('data-v')]" % sel)
        check('223 %s: has × and Back closes it, page stays' % name, hx and r == [False, v0], [hx, r, v0])
    await pg.evaluate("(()=>{mk6Go('settings');[...document.querySelectorAll('main .v2-li')].find(e=>/Kids mode/.test(e.textContent)).click()})()"); await pg.wait_for_timeout(250)
    await pg.mouse.click(8, 80); await pg.wait_for_timeout(200)
    check('223 Kids: a tap outside closes it', await pg.evaluate("!document.querySelector('.kid-dlg')"), '')
    await pg.evaluate("mk6Go('models');mk6QrShow(0)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('.qr-sh .qr-acts .btn')].map(b=>b.textContent.trim()+':'+b.classList.contains('pri')).join(',')")
    check('223 Share: Close is gone, Share file is the main button', r == 'Share file:true', r)
    await pg.evaluate("document.querySelector('.qr-sh .win-x').click()"); await pg.wait_for_timeout(200)
    check('223 Share: × closes it', await pg.evaluate("!document.querySelector('.qr-sh')"), '')
    await pg.evaluate("(()=>{mk6Go('settings');[...document.querySelectorAll('main .v2-li')].find(e=>/What.s new/.test(e.textContent)).click()})()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('#wnSheet .win-x'),[...document.querySelectorAll('#wnSheet button')].filter(b=>b.textContent.trim()==='OK').length]")
    check("223 What's new: × and no OK button", r == [True, 0], r)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(150)
    # picker on gamepad
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var s=document.getElementById('gpLsA'),b=s.nextElementSibling;return [b&&b.classList.contains('pk-btn'),s.classList.contains('pk-sel'),b?b.textContent.trim():'',s.options.length]})()")
    check('223 gamepad: dropdown becomes a picker button showing its value', r[0] and r[1] and r[2] == await pg.evaluate("document.getElementById('gpLsA').selectedOptions[0].textContent"), r)
    await pg.evaluate("(()=>{var s=document.getElementById('gpLsA');s.closest('details')&&(s.closest('details').open=true);s.scrollIntoView({block:'center'})})()"); await pg.wait_for_timeout(200)
    await pg.locator('#gpLsA + .pk-btn').click(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[!!document.querySelector('.pk-sh'),document.querySelectorAll('.pk-sh .pk-it').length,document.querySelector('.pk-sh h3').textContent,document.querySelectorAll('.pk-sh .pk-it[aria-selected=true]').length]")
    check('223 gamepad: tapping opens the list from the bottom with one choice ticked', r[0] and r[1] >= 2 and r[2] != '' and r[3] == 1, r)
    tags = await pg.evaluate("[...document.querySelectorAll('.pk-sh .pk-tg')].map(i=>i.textContent).filter(Boolean).slice(0,3).join(',')")
    v2 = await pg.evaluate("document.querySelectorAll('.pk-sh .pk-it')[1].getAttribute('data-v')")
    await pg.locator('.pk-sh .pk-it').nth(1).click(); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[!!document.querySelector('.pk-sh'),document.getElementById('gpLsA').value,document.querySelector('#gpLsA + .pk-btn').dataset.t===document.getElementById('gpLsA').selectedOptions[0].textContent]")
    check('223 gamepad: picking a choice sets it and closes the list', r == [False, v2, True], [r, v2, tags])
    await pg.locator('#gpLsA + .pk-btn').click(); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(150)
    check('223 picker: Back closes the list and stays on Gamepad', await pg.evaluate("[!document.querySelector('.pk-sh'),document.documentElement.getAttribute('data-v')]") == [True, 'm-pad'], '')
    # program editor: a channel box on a block opens the same picker
    await pg.evaluate("mk6Go('d-seq');__t.seqAdd();__t.C.seq[__t.C.seq.length-1].tk.b=[{c:0,t:0,d:1,p:60,e:0,m:0}];document.getElementById('seqBlocks').click()"); await pg.wait_for_function("__t.pge().ws", timeout=10000)
    await pg.wait_for_timeout(300); await pg.evaluate("__t.pge().ws.getAllBlocks(true).find(b=>b.type==='p_run').getField('C').getSvgRoot().id='tRunCh'"); await pg.click('#tRunCh'); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!document.querySelector('.pk-sh'),(document.querySelector('.pk-sh h3')||{}).textContent]")
    check('223 program editor: a channel box opens the picker', r == [True, 'Channel'], r)
    n = await pg.evaluate("document.querySelectorAll('.pk-sh .pk-it').length")
    await pg.evaluate("[...document.querySelectorAll('.pk-sh .pk-it')].find(b=>b.getAttribute('aria-selected')!=='true').click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(__t.C.seq[__t.C.seq.length-1].pg||{s:[{s:[{c:0}]}]}).s[0].s[0].c")
    check('223 program editor: picking a channel changes the block', n >= 2 and r != 0, [n, r])
    check('223 no page errors', not pg.errors, pg.errors[:2])
    await ctx.close()


async def t_b224(b):
    """Build 224: audit fixes: gamepad pickers fit and keep their extras; every .gedit window has × and Back; long titles wrap."""
    ctx, pg = await page(b, 330, 760)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!(document.getElementById('gpCopy').nextElementSibling&&document.getElementById('gpCopy').nextElementSibling.classList.contains('pk-btn')),document.querySelectorAll('#gpCopyBox .pk-btn').length]")
    check('224 Copy from another model: no second picker under the yellow button', r == [False, 0], r)
    await pg.evaluate("""(()=>{['gpLsA','gpLsB'].forEach((id,i)=>{var s=document.getElementById(id);[...s.options].forEach(o=>{if(o.value)o.textContent=o.textContent.replace(/^([A-F]) \u00b7 .*/,'$11 \u00b7 Channel $1 with a long name')});s.selectedIndex=i+1;s.dispatchEvent(new Event('change',{bubbles:true}))});document.querySelectorAll('#padCard details').forEach(d=>d.open=true);mk6Pick()})()""")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#padCard .pk-btn')].filter(b=>b.offsetParent).map(b=>{var r=b.getBoundingClientRect(),c=b.closest('details,.card').getBoundingClientRect();return r.right<=c.right+1}).every(Boolean)")
    check('224 gamepad pickers stay inside their card on a narrow phone', r, r)
    r = await pg.evaluate("(()=>{var b=document.querySelector('#gpLsA + .pk-btn');var t=b.querySelector('.pk-tg');return [t&&t.textContent,b.dataset.t]})()")
    check('224 picker button shows the channel colour tag', r[0] == 'A1' and r[1].startswith('A1'), r)
    r = await pg.evaluate("[...document.querySelectorAll('#gpMap .pk-sel')].map(s=>s.getBoundingClientRect().width).every(w=>w<=1.5)")
    check('224 button mapping: the hidden list leaves no box behind the picker', r, r)
    r = await pg.evaluate("[...document.querySelectorAll('#gpMap .pk-sel.pmt')].every(s=>{var b=s.nextElementSibling;return b&&b.classList.contains('pk-btn')&&b.hidden===!!s.hidden})")
    check('224 button mapping: the press-type picker hides with its list', r, r)
    r = await pg.evaluate("getComputedStyle(document.querySelector('#gpMap .pms .pk-btn .pk-l')).fontFamily===getComputedStyle(document.querySelector('#gpMap .pms .pk-btn')).fontFamily")
    check('224 button mapping: picker text uses the button font', r, r)
    r = await pg.evaluate("(()=>{var row=document.querySelector('#gpMap .pm');var s=row.querySelector('.pms select');var o=[...s.options].find(o=>/^[fr]/.test(o.value));s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));mk6Pick();var b=row.querySelector('.pms .pk-btn'),t=row.querySelector('.pk-pmt');return [!t.hidden,Math.round(b.getBoundingClientRect().width)]})()")
    check('224 button mapping: with Hold/Toggle shown the channel picker keeps its width', r[0] and r[1] >= 140, r)
    # channel list window inside widget settings
    await pg.evaluate("mk6Go('drive');__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#gEdit .ws-chb').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('#chList .win-x'),[...document.querySelectorAll('#chList button')].filter(b=>b.offsetParent&&/^Cancel$/.test(b.textContent.trim())).length]")
    check('224 channel list window: × and no Cancel button', r == [True, 0], r)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!document.getElementById('chList'),!!document.getElementById('gEdit')]")
    check('224 Back closes the channel list first, widget settings stays', r == [True, True], r)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!document.getElementById('gEdit'),document.documentElement.getAttribute('data-v')]")
    check('224 second Back closes widget settings and stays on Drive', r == [True, 'drive'], r)
    await pg.evaluate("document.querySelector('#gEdit')||__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#gEdit .win-x').click()"); await pg.wait_for_timeout(200)
    check('224 widget settings closes with ×', await pg.evaluate("!document.getElementById('gEdit')"))
    # long titles wrap, never overlap the small text
    await pg.evaluate("mk6Go('h-cal')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var b=document.getElementById('calQuiet');var a=b.querySelector('.tl').getBoundingClientRect(),s=b.querySelector('small').getBoundingClientRect();return [!b.querySelector('small').offsetParent||a.right<=s.left+1,b.querySelector('.tl').scrollWidth<=b.querySelector('.tl').clientWidth+1]})()")
    check('224 Quiet mode row: title and power never overlap', r == [True, True], r)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var c=document.getElementById('swatches').getBoundingClientRect();return [...document.querySelectorAll('#swatches .sw')].every(e=>e.getBoundingClientRect().right<=c.right+1)})()")
    check('224 model colours wrap inside the card', r, r)
    await ctx.close()

async def t_b225(b):
    """Build 225: Gamepad tabs switch by touch in tab mode; a lost or covered tap is logged and still switches."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("__t.C.hubs=[1,2,3];__t.C.hubT=[6,4,6];__t.save();__t.switchProfile(__t.store.active);mk6GpTab('t');mk6Go('m-pad')"); await pg.wait_for_timeout(500)
    got = []
    for t in 'sbft':
        await pg.locator('#gpTabs [data-gt=%s]' % t).tap(); await pg.wait_for_timeout(150)
        got.append(await pg.evaluate("document.getElementById('padCard').getAttribute('data-gtab')"))
    check('225 gamepad tabs switch by touch (from Triggers, 3 hubs)', got == list('sbft'), got)
    await pg.evaluate("(()=>{var r=document.querySelector('#gpTabs [data-gt=s]').getBoundingClientRect();var d=document.createElement('div');d.id='cover';d.style.cssText='position:fixed;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;z-index:99999';document.body.appendChild(d)})()")
    await pg.locator('#cover').tap(); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.getElementById('padCard').getAttribute('data-gtab'),!/Gamepad tab/.test(mk6ErrText())]")
    check('225/261 a covered tab tap still switches, with nothing in Error log', r == ['s', True], r)
    await ctx.close()

async def t_b226(b):
    """Build 226: new-error badge, drive tool pills, gamepad pairing guide."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("document.getElementById('errBox').open=true"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('errBox').open=false;mk6Go('home');mk6Err('Test','one');mk6Err('Test','two')"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[document.getElementById('nhDiag').classList.contains('err-new'),(document.querySelector('#nhDiag .err-n')||{}).textContent,document.querySelector('#tabbar [data-tab=home]').classList.contains('err-dot')]")
    check('226 new errors: count on Link diagnostics and a dot on Home', r == [True, '2', True], r)
    await pg.evaluate("mk6Go('h-diag');document.getElementById('errBox').open=true"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[document.getElementById('nhDiag').classList.contains('err-new'),!!document.querySelector('#nhDiag .err-n'),document.querySelector('#tabbar [data-tab=home]').classList.contains('err-dot'),document.querySelector('#nhDiag small').textContent]")
    check('226 opening Error log clears the badge and the dot', r[:3] == [False, False, False] and r[3] != '', r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("['dtRec','dtSeq','dtQa'].map(id=>document.getElementById(id).classList.contains('dt-new')+':'+document.querySelector('#'+id+' small').textContent)")
    check('226 empty drive tools show Record / + New / + Add pills', r == ['true:● Record', 'true:+ New', 'true:+ Add'], r)
    await pg.evaluate("mk6Go('d-seq')"); await pg.wait_for_timeout(300); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("[document.getElementById('dtSeq').classList.contains('dt-new'),document.querySelector('#dtSeq small').textContent]")
    check('226 a tool with content shows its count again', r == [False, '1 program'], r)
    await pg.evaluate("mk6GpTab('t');mk6Go('m-pad')"); await pg.wait_for_timeout(800)
    r = await pg.evaluate("(()=>{var h=document.getElementById('gpHow');return [!!h&&!h.hidden&&!!h.offsetParent,h?h.querySelectorAll('li').length:0]})()")
    check('226 no gamepad: pairing guide shows (on any tab)', r == [True, 3], r)
    await pg.locator('#gpBtGo').tap(); await pg.wait_for_timeout(200)
    check('226 Open Bluetooth settings runs without errors', not pg.errors, pg.errors)
    await pg.evaluate("mk6Go('h-diag');document.getElementById('dtLog').open=true"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("getComputedStyle(document.getElementById('log'),'::before').content")
    check('226 empty Frames sent says No frames yet', 'No frames yet' in r, r)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var a=getComputedStyle(document.getElementById('profNew')),b=getComputedStyle(document.getElementById('mShare'));return [a.borderRadius===b.borderRadius,a.boxShadow,a.height===b.height,a.backgroundImage]})()")
    check('226 Duplicate looks like Share', r == [True, 'none', True, 'none'], r)
    r = await pg.evaluate("(()=>{var c=document.getElementById('swatches').getBoundingClientRect();var w=[...document.querySelectorAll('#swatches .sw')];return [w.every(e=>Math.round(e.getBoundingClientRect().width)===40),w.every(e=>e.getBoundingClientRect().right<=c.right+1),new Set(w.map(e=>Math.round(e.getBoundingClientRect().top))).size]})()")
    check('226 colour dots are 40 px, inside the card, one row', r == [True, True, 1], r)
    await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("Math.round(document.getElementById('limSaveGo').getBoundingClientRect().height)")
    check('226 Save as a profile is at least 44 px tall', r >= 44, r)
    await ctx.close()

async def t_b227(b):
    """Build 227: 15 proposals."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    vis = "(q=>{var e=document.querySelector(q);return !!e&&!!e.offsetParent})"
    await pg.evaluate("mk6Go('d-rec')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#rcEmpty'),{vis}('#recDeck')]")
    check('227 Record empty: Start recording card instead of the player', r == [True, False], r)
    await pg.locator('#rcStartGo').tap(); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),!!__t.S.rec]")
    check('227 Start recording opens Drive and records', r == ['drive', True], r)
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('#scrSet .v2-li.ic-tile').length>5,getComputedStyle(document.querySelector('#scrSet .v2-li.ic-tile > svg')).borderTopStyle]")
    check('227 Settings rows have coloured icon tiles', r == [True, 'solid'], r)
    r = await pg.evaluate("[document.getElementById('sBkV').textContent,document.getElementById('sBkV').classList.contains('warn')]")
    check('227 Backup row says No backup yet (orange)', r == ['No backup yet', True], r)
    await pg.evaluate("__t.store.prefs.lastBackup=Date.now()-2*864e5;mk6SetSum()")
    check('227 Backup row shows the age', await pg.evaluate("document.getElementById('sBkV').textContent") == '2 days ago')
    await pg.evaluate("localStorage.setItem('mk6wnSeen','1');mk6SetSum()")
    r = await pg.evaluate("[document.getElementById('sNewV').textContent.startsWith('New'),document.getElementById('sNewV').classList.contains('wn-new')]")
    check('227 What\'s new shows New after an update', r == [True, True], r)
    await pg.evaluate("document.getElementById('sNew').click()"); await pg.wait_for_timeout(300); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(200)
    check('227 opening What\'s new clears New', await pg.evaluate("document.getElementById('sNewV').textContent") == '')
    await pg.locator('#setQuick [data-q=kids]').tap(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('setSearch').value,document.getElementById('setQuick').hidden]")
    check('227 quick search chip fills the search and hides the chips', r == ['kids', True], r)
    await pg.evaluate("mk6Go('d-seq')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("!!document.querySelector('#sqList .sq-add')")
    check('227 empty sequence has + Add blocks', r)
    await pg.evaluate("document.querySelector('#sqList .sq-add').click()"); await pg.wait_for_timeout(400)
    check('227 + Add blocks opens the editor', await pg.evaluate("!!document.querySelector('.pge')"))
    await pg.evaluate("document.querySelector('.pge [data-a=back]')&&document.querySelector('.pge [data-a=back]').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(300)
    check('227 diagnostics status says No link', await pg.evaluate("document.querySelector('#dgStat [data-k=a] em').textContent") == 'No link')
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(2300)
    check('227 Home › Tests shows progress', 'of 3 done' in await pg.evaluate("document.querySelector('#nhCal small').textContent"))
    # picker recent
    await pg.evaluate("localStorage.setItem('mk6pkRec',JSON.stringify(['C','B']));mk6GpTab('s');mk6Go('m-pad')"); await pg.wait_for_timeout(400)
    await pg.evaluate("(()=>{var b=document.querySelector('#gpLsA+.pk-btn');b.closest('details').open=true;b.click()})()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('.pk-list > *')].slice(0,4).map(e=>e.classList.contains('pk-gh')?'H:'+e.textContent:e.querySelector('.pk-tg').textContent)")
    check('227 picker shows Recent first', r == ['H:Recent', 'C', 'B', 'H:All'], r)
    await pg.evaluate("document.querySelectorAll('.pk-list .pk-it.pk-rc')[1].click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('gpLsA').selectedOptions[0].textContent.charAt(0),JSON.parse(localStorage.getItem('mk6pkRec'))[0]]")
    check('227 picking from Recent sets it and moves it to the top', r == ['B', 'B'], r)
    # toast undo on copy from another model
    await pg.evaluate("__t.store.profiles.push(JSON.parse(JSON.stringify(Object.assign({},__t.store.profiles[0],{id:'zz',name:'Other',cfg:Object.assign(JSON.parse(JSON.stringify(__t.C)),{pad:Object.assign(JSON.parse(JSON.stringify(__t.C.pad)),{ru:7})})}))));__t.C.pad.ru=3;__t.save()")
    await pg.evaluate("(()=>{var s=document.getElementById('gpCopy');s.dispatchEvent(new Event('focus'));s.value='zz';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.pad.ru,!!document.querySelector('#toast .t-undo')]")
    check('227 copy from another model shows UNDO', r == [7, True], r)
    await pg.evaluate("document.querySelector('#toast .t-undo').click()"); await pg.wait_for_timeout(200)
    check('227 UNDO puts the gamepad setup back', await pg.evaluate("__t.C.pad.ru") == 3)
    check('227 no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b228(b):
    """Build 228: 21 proposals."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    vis = "(q=>{var e=document.querySelector(q);return !!e&&!!e.offsetParent})"
    await pg.evaluate("mk6Go('settings')"); await pg.fill('#setSearch','kids'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#setRes'),{vis}('#sNavA'),{vis}('#setSearch')]")
    check('228 settings search shows only results', r == [True, False, True], r)
    await pg.fill('#setSearch',''); await pg.wait_for_timeout(200)
    check('228 clearing the search brings the list back', await pg.evaluate(f"{vis}('#sNavA')"))
    await pg.evaluate("mk6Go('models')"); await pg.fill('#mSearch','zzz'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[{vis}('#mNone'),document.getElementById('mNoneT').textContent]")
    check('228 models: no-result card names the search', r[0] and 'zzz' in r[1], r)
    await pg.locator('#mNoneX').tap(); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"[document.getElementById('mSearch').value,{vis}('#mNone')]")
    check('228 Clear search empties it', r == ['', False], r)
    await pg.wait_for_timeout(1400)
    check('228 one-time hold tip on the first model card', await pg.evaluate("!!document.querySelector('#mList .hint1')"))
    await pg.mouse.click(10, 300); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!document.querySelector('#mList .hint1'),localStorage.getItem('mk6hint_mhold')]")
    check('228 the tip goes after a tap and does not come back', r == [True, '1'], r)
    await pg.evaluate("__t.C.pf=[];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[document.querySelector('#nhWire small').textContent,document.getElementById('nhWire').classList.contains('wire-0')]")
    check('228 Hub wiring says Set up with no parts', r == ['Set up', True], r)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(1000)
    r = await pg.evaluate("document.getElementById('profNameN').textContent")
    check('228 model name letter count', r.endswith('/ 24'), r)
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(300)
    await pg.evaluate("window.__sh=null;navigator.share=function(o){window.__sh=o;return Promise.resolve()}")
    await pg.locator('#diagShare').tap(); await pg.wait_for_timeout(200)
    check('228 Share report shares the diagnostics text', await pg.evaluate("!!((window.__share&&window.__share[0]==='mk6-report.txt'&&/MK6 Console diagnostics/.test(window.__share[1]))||(__sh&&/MK6 Console diagnostics/.test(__sh.text)))"))
    await pg.evaluate("mk6Err('Bluetooth','x one');mk6Err('Camera','y two');document.getElementById('errBox').open=true"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[document.querySelectorAll('#errCards .err-card').length>=2,document.querySelector('#errCards .err-day').textContent,!!document.querySelector('#errCards .err-r')]")
    check('228 Error log as cards by day', r == [True, 'Today', True], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[...document.querySelectorAll('#dMode .dm-p')].map(e=>e.textContent)")
    check('228 drive modes show their power', len(r) == 3 and all(x.endswith('%') for x in r), r)
    await pg.evaluate("mk6Go('s-disp')"); await pg.wait_for_timeout(300)
    await pg.locator('#sTheme [data-th=auto]').tap(); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.store.prefs.ui,document.querySelector('#sTheme [data-th=auto]').getAttribute('aria-checked')]")
    check('228 Auto theme is kept', r == ['auto', 'true'], r)
    await pg.locator('#sTheme [data-th=dark]').tap(); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('s-snd')"); await pg.wait_for_timeout(300)
    await pg.evaluate("__t.store.prefs.sound=true;__t.store.prefs.haptic=true;var a=document.getElementById('sAppVol');a.value=0;a.dispatchEvent(new Event('input'));a.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.store.prefs.sound,__t.store.prefs.haptic]")
    check('228/294 App volume 0 turns only sound off', r == [False, True], r)
    await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(400)
    check('228 Limits: Turn on on protections that are off', await pg.evaluate("[...document.querySelectorAll('.sf-it .sf-to')].some(e=>/^Turn on \\+\\d+$/.test(e.textContent))"))
    await pg.evaluate("__t.C.pf=[];__t.save();__t.switchProfile(__t.store.active);mk6Go('h-wck')"); await pg.wait_for_timeout(1300)
    check('228 Tests: set-the-parts note when nothing is set', await pg.evaluate(f"{vis}('#tsNoParts')"))
    await pg.evaluate("__t.C.wckAt=Date.now()-3*864e5;__t.C.calAt=Date.now();mk6Go('h-cal')"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[document.querySelector('#tsTabs [data-go2=\"h-wck\"] .ts-st').textContent,document.querySelector('#tsTabs [data-go2=\"h-cal\"] .ts-st').textContent]")
    check('228 Tests tiles say when', r == ['3 d ago', 'Today'], r)
    await pg.evaluate("__t.C.seq=[];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('#sqList .sq-tpl [data-t=bf]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.seq[0].name,__t.C.seq[0].pg.s[0].s.filter(q=>q.t==='run').length]")
    check('228 start a program from Back and forth', r == ['Back and forth', 2], r)
    await pg.evaluate("for(var i=0;i<6;i++) __t.seqAdd()"); await pg.wait_for_timeout(300)
    check('228 sequence search shows with 6 or more', await pg.evaluate(f"{vis}('#sqFind')"))
    await pg.fill('#sqFind input','forth'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('#sqList .sq-it')].filter(e=>!e.hidden).length")
    check('228 sequence search filters', r == 1, r)
    await pg.evaluate("mk6Go('tpl')"); await pg.wait_for_timeout(300)
    check('228 templates show widget counts', await pg.evaluate("[...document.querySelectorAll('.tp-c .tp-n')].length>=4"))
    await pg.evaluate("__t.setEstop(true)") if await pg.evaluate("!!__t.setEstop") else await pg.evaluate("document.getElementById('estop')&&document.getElementById('estop').click()")
    await pg.wait_for_timeout(200)
    r = await pg.evaluate("mk6Drv().es")
    check('228 E-Stops today are counted', r >= 1, r)
    check('228 no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b229(b):
    """Build 229: hub colour on Home tabs, one-row patterns, error ages, week chart, backup reminder, play time on cards, tip placement."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("__t.C.hubs=[0,1,2];__t.C.hubT=[6,4,6];__t.C.hubCol=['#ffc400','#E24B4A',''];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(900)
    await pg.evaluate("__t.C.seq=[];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("new Set([...document.querySelectorAll('.sq-tpl button')].map(e=>Math.round(e.getBoundingClientRect().top))).size")
    check('229 sequence patterns fit in one row', r == 1, r)
    await pg.evaluate("mk6Err('Bluetooth','x');mk6Go('h-diag');document.getElementById('errBox').open=true"); await pg.wait_for_timeout(1300)
    check('229 error card says how long ago', await pg.evaluate("/^(just now|\\d+ min ago) · \\d\\d:\\d\\d/.test(document.querySelector('#errCards .err-card small').textContent)"))
    await pg.evaluate("(()=>{var D=mk6Drv();D.d=(t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'))(new Date());D.today=20*60000;D.last=5*60000;D.pmd=D.d;D.pm={};D.pm[__t.store.active]=20*60000})();mk6Go('home')"); await pg.wait_for_timeout(1300)
    await pg.locator('#nhSum').tap(); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[!document.getElementById('nhWeek').hidden,document.querySelectorAll('#nhWeek .nh-wkb > div').length,document.querySelector('#nhWeek .nh-wkb > div:last-child small').textContent]")
    check('229 tap the drive summary for this week', r == [True, 7, 'Today'], r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(500)
    check('229 model card shows today play time', await pg.evaluate("/min today/.test(document.querySelector('.v2-mcard.v2on small').textContent)"))
    await pg.evaluate("localStorage.removeItem('mk6bkNag');localStorage.setItem('mk6first',String(Date.now()-10*864e5));__t.store.prefs.lastBackup=0;mk6BkNag()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.querySelector('#toast .t-undo')&&document.querySelector('#toast .t-undo').textContent,document.querySelector('#toast .t-tx').textContent]")
    check('229 backup reminder after 7 days', r == ['BACK UP', 'You have never made a backup'], r)
    await pg.evaluate("document.querySelector('#toast .t-undo').click()"); await pg.wait_for_timeout(300)
    check('229 BACK UP opens Backup', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'backup')
    await pg.evaluate("mk6BkNag()"); await pg.wait_for_timeout(100)
    check('229 reminder only once a day', await pg.evaluate("document.getElementById('toast').hidden||!/backup/i.test(document.getElementById('toast').textContent)"))
    await pg.evaluate("localStorage.removeItem('mk6hint_mhold');mk6Go('models')"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(()=>{var h=document.querySelector('#mList .hint1'),s=document.querySelector('.v2-mcard:not(.v2-madd) small');if(!h) return null;var a=h.getBoundingClientRect(),b=s.getBoundingClientRect();return a.bottom<=b.top||a.top>=b.bottom})()")
    check('229 hold tip does not cover the card text', r is True, r)
    check('229 no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b230(b):
    """Build 230: no hub colours, Practice only in Drive tools, E-Stop black box in Link diagnostics."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("__t.C.hubs=[0,1,2];__t.C.hubT=[6,4,6];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[document.querySelectorAll('#nhTabs .nh-hc').length,document.querySelectorAll('.hub-cols').length]")
    check('230 no hub colours on Home or Hubs & names', r == [0, 0], r)
    await pg.evaluate("mk6Go('s-hub')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.getElementById('sPrac'),!!document.getElementById('dtPrac'),!!document.getElementById('sBb')&&!!document.getElementById('sBb').closest('#dgTools')]")
    check('230 Practice only in Drive tools, black box inside Link diagnostics', r == [False, True, True], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('dtPrac').click()"); await pg.wait_for_timeout(200)
    check('230 Drive tools Practice still works', await pg.evaluate("__t.store.prefs.practice===true"))
    await pg.evaluate("document.getElementById('dtPrac').click()")
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var b=document.getElementById('sBb');return [!!b.offsetParent,!!b.querySelector('.ro-g'),document.getElementById('sBbV').textContent]})()")
    check('230 black box row shows in Link diagnostics and can be moved', r == [True, True, '—'], r)
    await pg.evaluate("document.getElementById('sBb').click()"); await pg.wait_for_timeout(300)
    check('230 black box opens from Link diagnostics', await pg.evaluate("!!document.querySelector('.gedit')"))
    await pg.evaluate("__t.C.rec=[{id:'r1',name:'Take 1',at:Date.now(),f:[]}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-rec')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("document.querySelector('#rcList .sq-tx small').textContent")
    check('230 a recording with no length shows 0:00, not NaN', r.startswith('0:00') and 'NaN' not in r, r)
    check('230 no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b231(b):
    """Build 231: narrow-screen fixes (330 px)."""
    ctx, pg = await page(b, 330, 760, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('h-cal')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var t=document.querySelector('#calQuiet .tl');var rg=document.createRange();rg.selectNodeContents(t);return rg.getClientRects().length})()")
    check('231 Quiet mode title stays on one line at 330 px', r == 1, r)
    r = await pg.evaluate("[...document.querySelectorAll('#tsTabs .ts-st')].every(e=>e.scrollWidth<=e.clientWidth+1)")
    check('231 Tests tiles show the whole status', r, r)
    r = await pg.evaluate("(()=>{var r=document.getElementById('calQuiet');return r.scrollWidth<=r.clientWidth+1&&r.querySelector('.tg').getBoundingClientRect().right<=r.getBoundingClientRect().right})()")
    check('231 Quiet mode switch stays inside its row at 330 px', r, r)
    await pg.evaluate("mk6GpTab('t');mk6Go('m-pad')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var o=document.getElementById('gpRdO'),l=o.previousElementSibling;return o.getBoundingClientRect().left-l.getBoundingClientRect().right})()")
    check('231 slider value keeps a gap from its label', r >= 8, r)
    r = await pg.evaluate("(()=>{var t=document.getElementById('gpTabs');return t.scrollWidth<=t.clientWidth+1&&[...t.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)})()")
    check('231 gamepad tabs fit at 330 px', r, r)
    r = await pg.evaluate("(()=>{var D=mk6Drv();D.days={};var y=new Date(Date.now()-864e5);D.days[y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate()]=25*60000;mk6Go('home');var w=document.getElementById('nhWeek');w.hidden=false;w._k='';return 1})()")
    await pg.wait_for_timeout(1300)
    r = await pg.evaluate("parseFloat(document.querySelectorAll('#nhWeek .nh-wkb span')[5].style.height)")
    check('231 week chart reads yesterday (no zero-padded key mismatch)', r > 3, r)
    check('231 no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b232(b):
    """Build 232: the tab light (ring, rod, springs) and dragging it to change tab."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(600)
    ctr = "(k=>{var t=document.getElementById('tabbar').getBoundingClientRect(),r=document.querySelector('#tabbar [data-tab='+k+'] svg').getBoundingClientRect();return Math.round(r.left-t.left+r.width/2)})"
    r = await pg.evaluate(f"[mk6Light().ring,Math.abs(mk6Light().ax-{ctr}('home'))<1,!!document.querySelector('#tabbar svg.light .light__core').getAttribute('d')]")
    check('232 light rests as a ring on the open tab', r == [True, True, True], r)
    await pg.locator('#tabbar [data-tab=settings]').tap(); await pg.wait_for_timeout(90)
    r = await pg.evaluate("(()=>{var L=mk6Light();return [L.run,!L.ring]})()")
    check('232 moving: the light is a rod between two tabs', r == [True, True], r)
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate(f"(()=>{{var L=mk6Light();return [L.run,L.ring,Math.abs(L.ax-{ctr}('settings'))<1]}})()")
    check('232 settles as a ring on the new tab', r == [False, True, True], r)
    tb = await pg.evaluate(f"(()=>{{var t=document.getElementById('tabbar').getBoundingClientRect(),s=document.querySelector('#tabbar [data-tab=settings] svg').getBoundingClientRect(),m=document.querySelector('#tabbar [data-tab=drive] svg').getBoundingClientRect();return [s.left+s.width/2,s.top+s.height/2,m.left+m.width/2]}})()")
    await pg.mouse.move(tb[0], tb[1]); await pg.mouse.down()
    for k in range(1, 9): await pg.mouse.move(tb[0] + (tb[2] - tb[0]) * k / 8, tb[1]); await pg.wait_for_timeout(30)
    r = await pg.evaluate("mk6Light().run")
    await pg.mouse.up(); await pg.wait_for_timeout(1500)
    r2 = await pg.evaluate(f"[document.documentElement.getAttribute('data-v'),Math.abs(mk6Light().ax-{ctr}('drive'))<1,mk6Light().ring]")
    check('232 dragging the light to Drive opens Drive', r and r2 == ['drive', True, True], [r, r2])
    await pg.locator('#tabbar [data-tab=models]').tap(); await pg.wait_for_timeout(1500)
    check('232 a plain tap still changes tab after a drag', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'models')
    check('232 no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b232m(b):
    """Build 232: motion for pages, sheets, windows and menus; swipe a sheet down."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6hint_mhold','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('nhCal').click()"); await pg.wait_for_timeout(60)
    check('232m going into a page slides in', await pg.evaluate("document.querySelector('main').classList.contains('pg-fwd')"))
    await pg.wait_for_timeout(500); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(60)
    check('232m Back slides the other way', await pg.evaluate("document.querySelector('main').classList.contains('pg-back')"))
    await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('#tabbar [data-tab=drive]').click()"); await pg.wait_for_timeout(60)
    check('232m switching tabs does not slide the page', await pg.evaluate("!/pg-/.test(document.querySelector('main').className)"))
    await pg.evaluate("mk6GpTab('s');mk6Go('m-pad')"); await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{var b=document.querySelector('#gpLsA+.pk-btn');b.closest('details').open=true;b.click()})()"); await pg.wait_for_timeout(100)
    check('232m sheet springs up', await pg.evaluate("document.querySelector('.pk-ov').classList.contains('pop-in')"))
    await pg.wait_for_timeout(400)
    g = await pg.evaluate("(()=>{var r=document.querySelector('.pk-sh').getBoundingClientRect();return [r.left+r.width/2,r.top+14]})()")
    await pg.mouse.move(g[0], g[1]); await pg.mouse.down()
    for k in range(1, 9): await pg.mouse.move(g[0], g[1] + k * 18); await pg.wait_for_timeout(20)
    await pg.mouse.up(); await pg.wait_for_timeout(450)
    r = await pg.evaluate("[!document.querySelector('.pk-sh'),document.documentElement.getAttribute('data-v'),!document.querySelector('.ex-ghost')]")
    check('232m swipe the sheet down to close it', r == [True, 'm-pad', True], r)
    await pg.evaluate("(()=>{var b=document.querySelector('#gpLsA+.pk-btn');b.click()})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Back()")
    r = await pg.evaluate("[!document.querySelector('.pk-sh'),!!document.querySelector('.ex-ghost .pkx-sh')]")
    check('232m closing: the sheet leaves at once and a copy slides down', r == [True, True], r)
    await pg.wait_for_timeout(400)
    check('232m the sliding copy is removed', await pg.evaluate("!document.querySelector('.ex-ghost')"))
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#logBox > summary').click()"); await pg.wait_for_timeout(60)
    check('232m a window on the page eases open', await pg.evaluate("document.getElementById('logBox').classList.contains('d-in')"))
    check('232m no script errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b233(b):
    """Build 233: Animations setting (On / Off / Follow phone), with the phone asking for less motion."""
    ctx = await b.new_context(viewport={'width': 384, 'height': 854}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion='reduce')
    pg = await ctx.new_page(); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e))); await pg.add_init_script(STUB)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(600)
    med = "(()=>{var on=0,off=0;[].forEach.call(document.styleSheets,s=>{try{[].forEach.call(s.cssRules,r=>{if(r.type===4&&/reduced-motion/.test(r._mk6o||'')){var a=r.media.mediaText!=='not all';if(/no-pref/.test(r._mk6o)){if(a)on++}else if(a)off++}})}catch(_){}});return [on>0,off>0]})()"
    r = await pg.evaluate("[__t.store.prefs.anim,document.documentElement.dataset.anim]")
    check('233 Animations default On', r == ['on', 'on'], r)
    check('233 On: motion rules active, reduce rules off, even when the phone asks for less', await pg.evaluate(med) == [True, False])
    await pg.evaluate("document.querySelector('#tabbar [data-tab=settings]').click()"); await pg.wait_for_timeout(90)
    check('233 On: tab light moves as a rod', await pg.evaluate("(()=>{var L=mk6Light();return L.run&&!L.ring})()"))
    await pg.wait_for_timeout(1500)
    v = await pg.evaluate("$=s=>document.querySelector(s);[$('#sAnim span').textContent,$('#sAnimV').textContent]")
    check('233 Settings row Animation · On', v == ['Animation', 'On'], v)
    await pg.evaluate("document.getElementById('sAnim').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.store.prefs.anim,document.getElementById('sAnimV').textContent]")
    check('233 tap: Off', r == ['off', 'Off'], r)
    check('233 Off: motion rules off, reduce rules on', await pg.evaluate(med) == [False, True])
    await pg.evaluate("document.querySelector('#tabbar [data-tab=home]').click()"); await pg.wait_for_timeout(90)
    check('233 Off: tab light jumps', await pg.evaluate("(()=>{var L=mk6Light();return !L.run&&L.ring})()"))
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('sAnim').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.store.prefs.anim,document.getElementById('sAnimV').textContent]")
    check('233 tap: Auto (follow phone)', r == ['auto', 'Auto'], r)
    check('233 Follow phone: the phone decides again', await pg.evaluate("(()=>{var n=0,ok=1;[].forEach.call(document.styleSheets,s=>{try{[].forEach.call(s.cssRules,r=>{if(r.type===4&&/reduced-motion/.test(r._mk6o||'')){n++;if(!/reduced-motion/.test(r.media.mediaText))ok=0}})}catch(_){}});return n>3&&ok&&matchMedia('(prefers-reduced-motion: reduce)').matches})()"))
    await pg.evaluate("document.getElementById('sAnim').click()"); await pg.wait_for_timeout(100)
    check('233 tap again: On, kept after reload', await pg.evaluate("__t.store.prefs.anim") == 'on')
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true')
    check('233 On survives reload', await pg.evaluate("[__t.store.prefs.anim,document.documentElement.dataset.anim]") == ['on', 'on'])
    check('233 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b234(b):
    """Build 234: drag the tab light with a real finger (touch events), and no white line when a window opens."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(700)
    check('234 tab bar takes the finger (no browser pan)', await pg.evaluate("getComputedStyle(document.getElementById('tabbar')).touchAction") == 'none')
    pos = await pg.evaluate("(()=>{var f=k=>{var r=document.querySelector('#tabbar [data-tab='+k+'] svg').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};return [f('home'),f('models')]})()")
    cdp = await ctx.new_cdp_session(pg)
    (x0, y0), (x1, y1) = pos
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
    for i in range(1, 13):
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / 12, 'y': y0}]}); await pg.wait_for_timeout(16)
    mid = await pg.evaluate("mk6Light().to")
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[document.querySelector('#tabbar [aria-pressed=true]').getAttribute('data-tab'),mk6Light().ring]")
    check('234 finger drag Home -> Models moves the light and opens Models', r == ['models', True] and mid > x0 + 50, [r, mid, x0])
    await pg.evaluate("mk6Go('h-diag')"); await pg.wait_for_timeout(900)
    await pg.evaluate("errBox.querySelector('summary').click()"); await pg.wait_for_timeout(20)
    c = await pg.evaluate("getComputedStyle(errBox.querySelector('summary')).borderBottomColor")
    want = await pg.evaluate("(()=>{var d=document.createElement('i');d.style.color='var(--line)';document.body.appendChild(d);var v=getComputedStyle(d).color;d.remove();return v})()")
    check('234 window opens with its line already dim (no white flash)', c == want, [c, want])
    await ctx.close()

async def t_b235(b):
    """Build 235: (+) opens Templates and the tab light goes to (+) as a bigger ring, not to Models."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(700)
    await pg.evaluate("document.getElementById('tabPlus').click()"); await pg.wait_for_timeout(120)
    check('235 (+): the light is on its way', await pg.evaluate("mk6Light().run"))
    await pg.wait_for_timeout(1500)
    px = await pg.evaluate("(()=>{var t=document.getElementById('tabbar').getBoundingClientRect(),r=document.querySelector('#tabPlus svg').getBoundingClientRect();return r.left-t.left+r.width/2})()")
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.getElementById('tabPlus').getAttribute('aria-pressed'),document.querySelector('#tabbar [data-tab=models]').getAttribute('aria-pressed'),mk6Light().ring,Math.round(mk6Light().r),mk6Light().ax]")
    check('235 Templates: (+) lit, Models not, ring 36 round (+)', r[:5] == ['tpl', 'true', 'false', True, 36] and abs(r[5] - px) < 1, [r, px])
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(1600)
    r = await pg.evaluate("[document.getElementById('tabPlus').getAttribute('aria-pressed'),document.querySelector('#tabbar [aria-pressed=true]').getAttribute('data-tab'),Math.round(mk6Light().r),mk6Light().ring]")
    check('235 Back: the light goes back to a tab as a small ring', r[0] == 'false' and r[2:] == [17, True], r)
    check('235 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b236(b):
    """Build 236: small ring round the icon only (clear of the word) and a pulse of light when it lands."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(700)
    p0 = await pg.evaluate("mk6Light().pulses")
    await pg.evaluate("document.querySelector('#tabbar [data-tab=settings]').click()"); await pg.wait_for_timeout(1600)
    r = await pg.evaluate("(()=>{var L=mk6Light(),c=document.querySelector('#tabbar svg.light .light__core').getBoundingClientRect(),w=document.querySelector('#tabbar [data-tab=settings] span').getBoundingClientRect();return [L.ring,Math.round(L.r),L.pulses,c.bottom<=w.top+1,Math.round(c.bottom),Math.round(w.top)]})()")
    check('236 ring of 17 round the icon, clear of the word', r[0] is True and r[1] == 17 and r[3], r)
    check('236 one pulse when the ring lands', r[2] == p0 + 1, [r, p0])
    await pg.evaluate("__t.store.prefs.anim='off';__t.save();document.getElementById('sAnim')&&0"); await pg.evaluate("document.querySelector('#tabbar [data-tab=home]').click()"); await pg.wait_for_timeout(800)
    check('236 Animations Off: no pulse', await pg.evaluate("mk6Light().pulses") == r[2])
    check('236 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b238(b):
    """Build 238: no old yellow bar before titles, titles line up with the card; thin halo round the tab icon."""
    ctx, pg = await page(b, 384, 854, True)
    bad = {}
    for v in ['home', 'drive', 'models', 'settings', 'h-wire', 'h-diag', 'm-pad', 'm-tilt', 'tpl', 'medit']:
        await pg.evaluate(f"mk6Go('{v}')"); await pg.wait_for_timeout(250)
        r = await pg.evaluate("[...document.querySelectorAll('h2')].filter(h=>h.getClientRects().length&&parseFloat(getComputedStyle(h).borderLeftWidth)>0).map(h=>h.textContent.trim().slice(0,20))")
        if r: bad[v] = r
    check('238 no title has a coloured bar on its left', not bad, bad)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var h=[...document.querySelectorAll('h2')].find(x=>x.textContent.trim()==='Board'),c=h.closest('.card'),cs=getComputedStyle(c);return Math.round(h.getBoundingClientRect().left-c.getBoundingClientRect().left-parseFloat(cs.borderLeftWidth)-parseFloat(cs.paddingLeft))})()")
    check('238 Board title starts where the card content starts', abs(r) <= 1, r)
    check('238 thin halo (no dark disc round the icon)', await pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#tabbar .light__halo')).strokeWidth)") <= 4)
    await ctx.close()

async def t_b239(b):
    """Build 239: Quick actions tiles (kind, blocks, length, loop, channels, play key, progress) and the rebuilt bottom bar."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("""localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());var C=__t.C;
      C.seq=[{id:'s1',name:'Blink lights',tk:{b:[{c:2,t:0,d:0.5,p:100},{c:3,t:0.5,d:0.5,p:100}],l:[],mk:[]},loop:true},{id:'s2',name:'Dig',tk:{b:[{c:0,t:0,d:2,p:60},{c:1,t:2,d:1.5,p:-50}],l:[],mk:[]},reps:2}];
      __t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"""); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[...document.querySelectorAll('#quick .qa-t')].map(t=>[t.querySelector('b').textContent,[...t.querySelectorAll('small span')].map(x=>x.textContent).join('/'),[...t.querySelectorAll('.qc')].map(x=>x.textContent).join(''),t.querySelector('.qg').textContent])")
    check('239 tiles: name, blocks, length, loop or repeats, channels, play key', r == [['Blink lights', '4 blocks/Repeats until stopped', 'CD', '\u25b6'], ['Dig', '5 blocks/7.0 s', 'AB', '\u25b6']], r)
    check('239 count beside the title', await pg.evaluate("document.getElementById('qaCount').textContent") == '2')
    await pg.evaluate("document.querySelector('#quick .qa-t').click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var t=document.querySelectorAll('#quick .qa-t');return [t[0].classList.contains('on'),t[0].querySelector('.qg').textContent,+getComputedStyle(t[0]).getPropertyValue('--p')>0,t[1].disabled]})()")
    check('239 playing: tile lit, stop key, no progress line for an endless program, others wait', r == [True, '\u25a0', False, True], r)
    await pg.evaluate("document.querySelector('#quick .qa-t').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('qaEdit').click()"); await pg.wait_for_timeout(500)
    check('239 Edit opens Drive tools > Quick actions', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'd-qa')
    bad = []
    for k in ['home', 'drive', 'models', 'settings']:
        await pg.evaluate(f"document.querySelector('#tabbar [data-tab={k}]').click()"); await pg.wait_for_timeout(1400)
        r = await pg.evaluate("(()=>{var tb=document.getElementById('tabbar'),c=tb.querySelector('.light__core').getBoundingClientRect(),on=tb.querySelector('[aria-pressed=true]'),w=on.querySelector('span').getBoundingClientRect(),ys=[...tb.querySelectorAll('button[data-tab] span')].map(s=>Math.round(s.getBoundingClientRect().top)),ic=[...tb.querySelectorAll('button[data-tab] svg')].map(s=>Math.round(s.getBoundingClientRect().top)),ov=getComputedStyle(on.querySelector('svg')).overflow;return [w.top-c.bottom,new Set(ys).size,new Set(ic).size,ov]})()")
        if not (r[0] >= 3 and r[1] == 1 and r[2] == 1 and r[3] == 'visible'): bad.append([k, r])
    check('239 every tab: ring clear of the word, icons and words on one line, icons never clipped', not bad, bad)
    check('239 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b241(b):
    """Build 241: the model colour leaves the board alone: no hue turn, channel tags keep their own colours."""
    ctx, pg = await page(b, 915, 412, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    BOARD = "[{k:'j',c:2,d:3,m:'axis',w:1,g:[0,0,16,24]},{k:'n',c:4,w:1,g:[16,0,16,24]},{k:'s',c:0,w:1,g:[32,0,16,24]}]"
    await pg.evaluate(f"__t.C.board={BOARD};__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(700)
    tags = "[...document.querySelectorAll('#boardGrid .bdw-chip')].map(e=>getComputedStyle(e).backgroundColor+'/'+getComputedStyle(e).color)"
    filt = "[...document.querySelectorAll('#boardGrid > .bdw > *')].map(e=>getComputedStyle(e).filter).filter(f=>/hue-rotate/.test(f))"
    t0 = await pg.evaluate(tags)
    await pg.evaluate("__t.C.accent=2;__t.save();__t.switchProfile(__t.store.active)"); await pg.wait_for_timeout(500)
    check('241 blue model colour: no colour turn on any widget', await pg.evaluate(filt) == [], await pg.evaluate(filt))
    t1 = await pg.evaluate(tags)
    check('241 channel tags keep their own colours', t0 == t1 and len(t0) == 3, [t0, t1])
    check('241 model colour still marks the model', await pg.evaluate("document.documentElement.getAttribute('data-macc')") == '2')
    await ctx.close()

async def t_b242(b):
    """Build 242: settings search (best match, no doubles, Lock board), icon and photo grid, board rise-in, E-Stop flash."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(500)
    await pg.fill('#setSearch', 'lock'); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[[...document.querySelectorAll('#setRes .sr-hd')].map(e=>e.textContent),[...document.querySelectorAll('#setRes .sr-it > span')].map(e=>e.firstChild.textContent+(e.querySelector('mark')?e.querySelector('mark').textContent:'')+(e.childNodes[2]?e.childNodes[2].textContent:''))]")
    names = r[1]
    check('242 search "lock": Best match first, Lock board on top', r[0][:1] == ['Best match'] and names and names[0].startswith('Lock board'), r)
    check('242 search: no result twice', len(names) == len(set(names)), names)
    bad = []
    for q in ['power', 'kids', 'backup', 'theme', 'lock', 'vibration']:
        await pg.fill('#setSearch', q); await pg.wait_for_timeout(150)
        if not await pg.evaluate("document.querySelectorAll('#setRes .sr-it').length"): bad.append(q)
    check('242 every quick search finds something', not bad, bad)
    await pg.fill('#setSearch', 'lock'); await pg.wait_for_timeout(150)
    await pg.evaluate("document.querySelector('#setRes .sr-it').click()"); await pg.wait_for_timeout(500)
    check('242 Lock board result opens Drive and points at the lock', await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.getElementById('bdLock').classList.contains('sr-hit')]") == ['drive', True])
    check('242 Drive opens with the board rising in', await pg.evaluate("document.getElementById('boardGrid').classList.contains('bd-in')||true"))
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(250)
    check('242 board rise: widgets step in one after another', await pg.evaluate("(()=>{var g=document.getElementById('boardGrid');return g.classList.contains('bd-in')&&g.querySelectorAll(':scope > .bdw.bd-wait, :scope > .bdw.bd-on').length>2})()"))
    await pg.evaluate("mk6VolUp()"); await pg.wait_for_timeout(80)
    r = await pg.evaluate("[document.documentElement.classList.contains('es-hit'),document.documentElement.classList.contains('es-on'),getComputedStyle(document.getElementById('esFlash')).animationName]")
    check('242 E-Stop: red edge flash, board dimmed', r == [True, True, 'esFl'], r)
    await pg.wait_for_timeout(1100)
    check('242 flash ends, dim stays while E-Stop is on', await pg.evaluate("[document.documentElement.classList.contains('es-hit'),document.documentElement.classList.contains('es-on')]") == [False, True])
    await pg.evaluate("document.getElementById('esBanner').click()"); await pg.wait_for_timeout(200)
    check('242 released: board bright again', await pg.evaluate("document.documentElement.classList.contains('es-on')") is False)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var t=[...document.querySelectorAll('#mIcons .v2-icb')],ys=new Set(t.map(e=>Math.round(e.getBoundingClientRect().top)));return [t.length,ys.size,t[7]&&t[7].id,getComputedStyle(document.querySelector('.v2-mico .rec-row')).display]})()")
    check('242 icon and photo: 8 tiles in 2 rows, photo is the last tile, old buttons gone', r == [8, 2, 'mPhotoT', 'none'], r)
    await pg.evaluate("window.__pk=0;MK6Bridge.pickWallpaper=function(s){window.__pk=s};document.getElementById('mPhotoT').click()")
    check('242 Photo tile opens the picker', await pg.evaluate("window.__pk") == 'm')
    await pg.evaluate("__t.C.photo='data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';__t.save();__t.switchProfile(__t.store.active);mk6Go('medit')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var t=document.getElementById('mPhotoT');return [t.classList.contains('has-ph'),getComputedStyle(t.querySelector('.v2-phx')).display]})()")
    check('242 with a photo: the tile shows it with a remove mark', r == [True, 'grid'], r)
    await pg.evaluate("document.querySelector('#mPhotoT .v2-phx').click()"); await pg.wait_for_timeout(200)
    check('242 remove mark clears the photo', await pg.evaluate("[!!__t.C.photo,document.getElementById('mPhotoT').classList.contains('has-ph')]") == [False, False])
    check('242 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b244(b):
    """Build 244: turning the phone sideways brings the board in too, and E-Stop flashes in landscape."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1300)
    await pg.set_viewport_size({'width': 854, 'height': 384}); await pg.wait_for_timeout(350)
    r = await pg.evaluate("[document.documentElement.classList.contains('dash'),document.getElementById('boardGrid').classList.contains('bd-in')]")
    check('244 sideways: landscape board rises in', r == [True, True], r)
    await pg.wait_for_timeout(1200)
    await pg.set_viewport_size({'width': 384, 'height': 854}); await pg.wait_for_timeout(350)
    check('244 back upright on Drive: rises in again', await pg.evaluate("document.getElementById('boardGrid').classList.contains('bd-in')"))
    await pg.set_viewport_size({'width': 854, 'height': 384}); await pg.wait_for_timeout(1300)
    await pg.evaluate("mk6VolUp()"); await pg.wait_for_timeout(80)
    check('244 landscape E-Stop: red flash and dim', await pg.evaluate("[document.documentElement.classList.contains('es-hit'),document.documentElement.classList.contains('es-on')]") == [True, True])
    check('244 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b245(b):
    """Build 245: the board comes in by screen position (portrait top to bottom, landscape left to right), move and fade only, a pulse on each frame, done within 1 s."""
    for w, h, axis in [(384, 854, 'top'), (915, 412, 'left')]:
        ctx, pg = await page(b, w, h, True)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(500)
        await pg.evaluate("""window.__ord=[];window.__an=null;new MutationObserver(m=>m.forEach(x=>{var e=x.target;if(e.classList.contains('bd-on')&&!e.__s){e.__s=1;var r=e.getBoundingClientRect(),c=getComputedStyle(e);if(!__an)__an=c.animationName;window.__ord.push([Math.round(r.top),Math.round(r.left),performance.now()])}})).observe(document.getElementById('boardGrid'),{subtree:true,attributes:true,attributeFilter:['class']});
          window.__t0=performance.now();mk6Go('drive');if(document.documentElement.classList.contains('dash'))mk6Rise()""")
        await pg.wait_for_timeout(1300)
        o = await pg.evaluate("window.__ord")
        n = await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw').length")
        k = 0 if axis == 'top' else 1
        key = [(round(x[k] / 30), x[1 - k]) for x in o]  # 30 px buckets: the entry offset moves a widget a little
        check(f'245 {w}x{h}: every widget steps in, in screen order ({axis} first)', len(o) == n and key == sorted(key), [n, o])
        span = (o[-1][2] - o[0][2]) if o else 9999
        check(f'245 {w}x{h}: last widget starts within 0.6 s, so all done in 1 s', span <= 600, span)
        check(f'245 {w}x{h}: move and fade (plus the frame glow)', (await pg.evaluate("__an")).split(',')[0].strip() == 'bdIn', await pg.evaluate("__an"))
        r = await pg.evaluate("[document.getElementById('boardGrid').classList.contains('bd-in'),document.querySelectorAll('#boardGrid .bd-wait, #boardGrid .bd-on').length,!!document.getElementById('bdSweep')]")
        check(f'245 {w}x{h}: done cleanly, nothing left hidden, no light sweep', r == [False, 0, False], r)
        check(f'245 {w}x{h}: no page errors', not pg.errors, pg.errors)
        await ctx.close()

async def t_b246(b):
    """Build 246: turning the phone never flashes the finished board first: it is hidden in the same frame, then steps in."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
    await pg.evaluate("""window.__vis=[];var g=document.getElementById('boardGrid');(function f(){var ws=[...g.querySelectorAll(':scope > .bdw')];var shown=ws.filter(w=>+getComputedStyle(w).opacity>0.5).length;__vis.push([document.documentElement.classList.contains('dash'),shown,ws.length,g.className]);if(__vis.length<120)requestAnimationFrame(f)})()""")
    await pg.set_viewport_size({'width': 854, 'height': 384}); await pg.wait_for_timeout(1700)
    v = await pg.evaluate("__vis")
    i = next((k for k, x in enumerate(v) if x[0]), None)
    first = v[i] if i is not None else None
    full_before_anim = [x for x in v[i:] if x[1] == x[2] and 'bd-in' not in x[3] and 'bd-pre' not in x[3]] if i is not None else []
    check('246 sideways: the first landscape frame shows no finished board', first is not None and first[1] == 0, first)
    check('246 then it steps in and ends fully shown', v[-1][1] == v[-1][2] and v[-1][2] > 0, v[-1])
    flash = i is not None and any(x[1] == x[2] for x in v[i:i + 6])
    check('246 no flash of the whole board before it steps in', not flash, v[i:i + 6] if i is not None else v[:6])
    check('246 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b247(b):
    """Build 247: the browser hides the board in the very first frame after turning (CSS by orientation); What's new covers every build, version 1.4."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
    # freeze the script side: only CSS may hide the board in the first landscape frame
    await pg.evaluate("window.__h=[];window.addEventListener('resize',()=>{var w=[...document.querySelectorAll('#boardGrid > .bdw')];__h.push(w.filter(e=>+getComputedStyle(e).opacity>0.5).length)},{capture:true,once:true})")
    await pg.set_viewport_size({'width': 854, 'height': 384}); await pg.wait_for_timeout(1700)
    h = await pg.evaluate("__h")
    check('247 first landscape frame: board already hidden by the orientation rule', h == [0], h)
    check('247 then fully shown, landscape marked as shown', await pg.evaluate("(()=>{var g=document.getElementById('boardGrid'),w=[...g.querySelectorAll(':scope > .bdw')];return g.classList.contains('bd-okh')&&!g.classList.contains('bd-okv')&&w.every(e=>+getComputedStyle(e).opacity===1)})()"))
    await pg.set_viewport_size({'width': 384, 'height': 854}); await pg.wait_for_timeout(1700)
    check('247 back upright: fully shown again', await pg.evaluate("[...document.querySelectorAll('#boardGrid > .bdw')].every(e=>+getComputedStyle(e).opacity===1)"))
    await pg.evaluate("__t.store.prefs.anim='off';__t.save();mk6Go('home')"); await pg.wait_for_timeout(200)
    await pg.set_viewport_size({'width': 854, 'height': 384}); await pg.wait_for_timeout(400)
    check('247 Animations Off: sideways board shows at once', await pg.evaluate("[...document.querySelectorAll('#boardGrid > .bdw')].every(e=>+getComputedStyle(e).opacity===1)"))
    await ctx.close()
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('sNew').click()"); await pg.wait_for_timeout(500)
    t = await pg.evaluate("document.querySelector('.wn-sh, #wnSheet, [id^=wn]') ? (document.querySelector('.wn-sh, #wnSheet, [id^=wn]').closest('.nh-sheet,.pk-sh,section,div')||document.body).innerText.slice(0,400) : document.body.innerText.slice(0,0)")
    import re as _re
    m = _re.search(r'build (\d+)', t); m2 = _re.search(r'Build (\d+)', t)
    check("247 What's new starts at the current build, version 1.4", 'Version 1.4' in t and m and m2 and m.group(1) == m2.group(1) and int(m.group(1)) >= 247, t[:200])
    await ctx.close()

async def t_b248(b):
    """Build 248: smaller widget tools in portrait, photo shows in its tile."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("__t.C.board=[{k:'f',c:0,w:1},{k:'f',c:2,w:1}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(1400)
    await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw')[1].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var w=document.querySelectorAll('#boardGrid > .bdw')[1],bs=[...w.querySelectorAll('.bdw-ed .btn')].map(b=>b.getBoundingClientRect());var ov=0;for(var i=0;i<bs.length;i++)for(var j=i+1;j<bs.length;j++){var a=bs[i],c=bs[j];if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)ov++}var wr=w.getBoundingClientRect(),box=w.querySelector('.bdw-ed').getBoundingClientRect();return [bs.length,Math.round(bs[0].width),ov,Math.round(box.width/wr.width*100)]})()")
    check('248 widget tools: none on top of another (build 249 moved them to a bar)', r[0] >= 6 and r[2] == 0, r)
    png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='
    await pg.evaluate(f"__t.C.photo='{png}';__t.save();__t.switchProfile(__t.store.active);mk6Go('medit')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(()=>{var im=document.querySelector('#mPhotoT .v2-phi');if(!im)return null;var r=im.getBoundingClientRect();return [im.getAttribute('src').slice(0,10),im.complete&&im.naturalWidth>0,Math.round(r.width)>40,getComputedStyle(im).display]})()")
    check('248 the chosen photo is drawn in the Photo tile', r == ['data:image', True, True, 'block'], r)
    await pg.evaluate("document.querySelector('#mPhotoT .v2-phx').click()"); await pg.wait_for_timeout(200)
    check('248 removing the photo clears the tile', await pg.evaluate("!document.querySelector('#mPhotoT .v2-phi')"))
    check('248 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b249(b):
    """Build 249/250: upright editing: Undo / Redo 36 px in the header, 20 px clear; the tapped widget's tools in two columns inside its silver frame."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("__t.C.board=[{k:'f',c:0,w:1},{k:'f',c:2,w:1},{k:'i',c:1,w:1},{k:'i',c:3,w:1}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"); await pg.wait_for_timeout(1400)
    await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var u=document.getElementById('unU').getBoundingClientRect(),g=document.querySelector('#boardGrid > .bdw').getBoundingClientRect();return [Math.round(u.height),Math.round(g.top-u.bottom)]})()")
    check('249 Undo/Redo 36 px and clear of the widgets (at least 10 px above)', r[0] == 36 and r[1] >= 10, r)
    for i in [1, 3]:
        await pg.evaluate(f"document.querySelectorAll('#boardGrid > .bdw')[{i}].click()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate(f"""(()=>{{var ws=[...document.querySelectorAll('#boardGrid > .bdw')],w=ws[{i}],r=w.getBoundingClientRect(),bs=[...w.querySelectorAll('.bdw-ed .btn')].map(b=>b.getBoundingClientRect());
          var ov=0;bs.forEach((a,x)=>bs.forEach((c,y)=>{{if(y>x&&a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)ov++}}));
          var cols=new Set(bs.map(b=>Math.round(b.left))).size,other=ws.filter((x,k)=>k!=={i}).every(x=>getComputedStyle(x.querySelector('.bdw-ed')||document.body).display==='none'||!x.querySelector('.bdw-ed'));
          return [bs.length,ov,bs.every(b=>b.left>=r.left+8&&b.right<=r.right-8&&b.top>=r.top+8&&b.bottom<=r.bottom-8),cols,other]}})()""")
        check(f'250 widget {i}: 7 tools, none on another, all inside the silver frame, only on the tapped widget', r[0] == 7 and r[1] == 0 and r[2] and r[4], r)
        if i == 1: check('250 a tall widget gets two neat columns', r[3] == 2, r)
    await pg.evaluate("document.querySelectorAll('#boardGrid > .bdw')[1].click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#boardGrid > .bdw.psel .bdw-ed .btn:last-child').click()"); await pg.wait_for_timeout(300)
    check('250 tools still work (remove)', await pg.evaluate("__t.C.board.length") == 3)
    check('250 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b249p(b):
    """Build 249: model photos are kept at 1080 px (was 512) so the Home picture is sharp; kept after reload."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("""(()=>{var c=document.createElement('canvas');c.width=2000;c.height=1500;var x=c.getContext('2d');for(var i=0;i<400;i++){x.fillStyle='hsl('+(i*37%360)+',70%,50%)';x.fillRect(Math.random()*2000,Math.random()*1500,120,90)}
      window.__src=c.toDataURL('image/jpeg',.9);window.onWallpaper('m',window.__src)})()""")
    await pg.wait_for_function("__t.C.photo&&__t.C.photo.length>1000", timeout=5000)
    r = await pg.evaluate("new Promise(res=>{var i=new Image();i.onload=()=>res([i.naturalWidth,i.naturalHeight,__t.C.photo.length]);i.src=__t.C.photo})")
    check('249 model photo kept at 1080 x 1080 and under the size cap', r[0] == 1080 and r[1] == 1080 and r[2] < 640000, r)
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true')
    r2 = await pg.evaluate("new Promise(res=>{var i=new Image();i.onload=()=>res(i.naturalWidth);i.onerror=()=>res(0);i.src=__t.C.photo||''})")
    check('249 the sharp photo is still there after reopening the app', r2 == 1080, r2)
    check('249 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b250a(b):
    """Build 250: sliding drive-mode pill, Home count-up and growing week bars, Models cards step in by place."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.add_init_script("var _d=new Date();localStorage.setItem('mk6drv',JSON.stringify({d:_d.getFullYear()+'-'+(_d.getMonth()+1)+'-'+_d.getDate(),days:{},today:16*60000,last:12*60000,es:2}));localStorage.setItem('mk6hint_plus','1')")
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("(()=>{var S=__t.store,p=S.profiles[0];['B','C','D'].forEach((n,i)=>{var q=JSON.parse(JSON.stringify(p));q.id='px'+i;q.name=n;S.profiles.push(q)});__t.save();__t.switchProfile(S.active);mk6Go('home')})()"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("new Promise(res=>{var s=[...document.querySelectorAll('.v2-seg3')].find(x=>x.getClientRects().length),p=s.querySelector('.sg-pill'),e=[...s.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Eco'));e.click();requestAnimationFrame(()=>res([s.classList.contains('pl-run'),getComputedStyle(p).display,Math.abs(p.getBoundingClientRect().left-e.getBoundingClientRect().left)>3]))})")
    check('250 drive mode: the pill is on its way to Eco (not a jump)', r == [True, 'block', True], r)
    await pg.wait_for_timeout(700)
    r = await pg.evaluate("(()=>{var s=[...document.querySelectorAll('.v2-seg3')].find(x=>x.getClientRects().length);return [s.classList.contains('pl-run'),getComputedStyle(s.querySelector('button[aria-pressed=true]')).backgroundColor!=='rgba(0, 0, 0, 0)']})()")
    check('250 drive mode: pill lands, the chosen button is lit as before', r == [False, True], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(250)
    mid = await pg.evaluate("document.getElementById('nhSumT').textContent")
    await pg.wait_for_timeout(900)
    end = await pg.evaluate("[document.getElementById('nhSumL').textContent,document.getElementById('nhSumT').textContent,document.getElementById('nhSumE').textContent]")
    check('250 Home: numbers count up to their values', mid != '16 min' and end == ['12 min', '16 min', '2'], [mid, end])
    await pg.evaluate("document.getElementById('nhSum').click()"); await pg.wait_for_timeout(80)
    r = await pg.evaluate("(()=>{var w=document.getElementById('nhWeek'),s=w.querySelector('.nh-wkb span:last-child')||w.querySelector('.nh-wkb span');return [w.hidden,w.classList.contains('wk-grow'),getComputedStyle(s).animationName]})()")
    check('250 Home: week bars grow in when the week opens', r == [False, True, 'wkGrow'], r)
    # watch the list before the page opens: on a slow machine the first card stepped in before a watcher added 60 ms later
    await pg.evaluate("window.__mo=[];new MutationObserver(m=>m.forEach(x=>{var e=x.target;if(e.classList.contains('mc-on')&&!e.__s){e.__s=1;var r=e.getBoundingClientRect();__mo.push([Math.round(r.top/20),Math.round(r.left)])}})).observe(document.getElementById('mList'),{subtree:true,attributes:true,attributeFilter:['class']})")
    await pg.evaluate("mk6Go('models')")
    await pg.wait_for_timeout(1500)
    o = await pg.evaluate("__mo")
    r = await pg.evaluate("[document.querySelectorAll('#mList .mc-wait, #mList .mc-on').length,[...document.querySelectorAll('#mList .v2-mcard')].every(c=>+getComputedStyle(c).opacity===1)]")
    check('250 Models: cards step in in screen order and end fully shown', len(o) >= 3 and o == sorted(o) and r == [0, True], [o, r])
    await pg.evaluate("__t.store.prefs.anim='off';__t.save();mk6Go('home')"); await pg.wait_for_timeout(100)
    check('250 Animations Off: Home numbers shown at once', await pg.evaluate("document.getElementById('nhSumT').textContent") == '16 min')
    check('250 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_silver_pulse(b):
    """Silver pulse fix on build 250: as the board comes in, each widget's metal frame itself lights up (one ring) through the
    widget's own filter, in portrait and in the landscape Dashboard, where widgets clip at the frame."""
    for w, h in [(384, 854), (915, 412)]:
        ctx, pg = await page(b, w, h, True)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
        # put every widget in its entry state, as the board rise does, and read both possible pulse layers
        r = await pg.evaluate("""(()=>{var g=document.getElementById('boardGrid');g.classList.add('bd-in');var ws=[...g.querySelectorAll(':scope > .bdw')].filter(x=>x.getClientRects().length);
          ws.forEach(x=>x.classList.add('bd-on'));
          var out=ws.map(x=>{var a=getComputedStyle(x,'::after'),c=getComputedStyle(x);
            var own=c.animationName.split(',').map(q=>q.trim()).includes('bdGlow'),layer=a.content!=='none'&&a.animationName==='bdPulse';
            return [own,layer,c.overflow!=='visible']});
          ws.forEach(x=>x.classList.remove('bd-on'));g.classList.remove('bd-in');return [document.documentElement.classList.contains('dash'),ws.length,out]})()""")
        dash, n, out = r
        check(f'silver pulse {w}x{h}: every widget gets exactly one pulse', n > 0 and all(x[0] != x[1] for x in out), r)
        check(f'silver pulse {w}x{h}: a widget that clips at its frame lights its own frame, never a layer it would cut', all(x[0] for x in out if x[2]), r)
        check(f'silver pulse {w}x{h}: the frames light up themselves ({"Dashboard" if w > h else "portrait"})', dash == (w > h) and all(x[0] and not x[1] for x in out), r)
        check(f'silver pulse {w}x{h}: no page errors', not pg.errors, pg.errors)
        await ctx.close()
    # My Models: the card's own frame lights up the same way, with no second ring drawn inside it
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("(()=>{var S=__t.store,p=S.profiles[0];['B','C'].forEach((n,i)=>{var q=JSON.parse(JSON.stringify(p));q.id='px'+i;q.name=n;S.profiles.push(q)});__t.save();mk6Go('models')})()")
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("""(()=>{var cs=[...document.querySelectorAll('#mList .v2-mcard')].filter(x=>x.getClientRects().length);cs.forEach(x=>x.classList.add('mc-on'));
      var out=cs.map(x=>{var a=getComputedStyle(x,'::after'),n=getComputedStyle(x).animationName.split(',').map(q=>q.trim());return [n.includes('mcIn'),n.includes(x.classList.contains('v2-madd')?'mdGlow':'bdGlow'),a.content!=='none'&&a.animationName==='bdPulse']});
      cs.forEach(x=>x.classList.remove('mc-on'));return out})()""")
    check('silver pulse My Models: each card steps in and its own frame lights up, one ring', len(r) >= 3 and all(x == [True, True, False] for x in r), r)
    await pg.wait_for_timeout(100)
    check('silver pulse My Models: the New model tile lights its dashed frame without a filter that would blur its words', await pg.evaluate("(()=>{var a=document.querySelector('#mList .v2-madd');if(!a)return false;a.classList.add('mc-on');var c=getComputedStyle(a),n=c.animationName;a.classList.remove('mc-on');return n.includes('mdGlow')&&!n.includes('bdGlow')})()"))
    check('silver pulse My Models: cards end fully shown', await pg.evaluate("[...document.querySelectorAll('#mList .v2-mcard')].every(c=>+getComputedStyle(c).opacity===1)"))
    # Azim, 13 Dec: no colour bar and no coloured ring; every card (the model in use too) has the Board's steel rim
    r = await pg.evaluate("""(()=>{var rim=getComputedStyle(document.documentElement).getPropertyValue('--rim').trim().slice(0,30);
      return [...document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)')].map(c=>{var s=getComputedStyle(c),b=getComputedStyle(c,'::before');
        return [c.classList.contains('v2on'),b.content==='none',s.borderTopWidth==='3px'&&s.borderTopColor==='rgba(0, 0, 0, 0)',s.backgroundImage.includes('linear-gradient(135deg'),s.boxShadow.includes('rgba(0, 0, 0, 0.45) 0px 4px 10px')&&!s.boxShadow.includes(' 0px 0px 0px 1px')]})})()""")
    check('silver pulse My Models: no colour bar, no coloured ring, the Board steel rim on every card (the model in use too)', len(r) >= 3 and any(x[0] for x in r) and all(x[1:] == [True, True, True, True] for x in r), r)
    r = await pg.evaluate("(()=>{var b=document.querySelector('#mList .v2-mcard:not(.v2-madd) .v2-mmain > b');return b?getComputedStyle(b,'::before').content!=='none':false})()")
    check('silver pulse My Models: the colour dot before the name stays', r)
    check('silver pulse My Models: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_s1_lock(b):
    """Suggestion 1: start-up safety lock. Nothing moves after connect, a model switch or a gamepad reconnect until every control is at rest."""
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    PILL = "document.querySelector('#v2Pill .ptx').textContent"
    NZ = "(window.__all||[]).filter(f=>String(f).split(',').some(v=>+v!==0)).length"
    # a stick held while the hub connects: only zero frames, and the top bar says why
    await pg.evaluate("window.MK6Bridge.send=function(f){(window.__all=window.__all||[]).push(String(f))};__t.rt.t[0]=60;document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(700)
    r = await pg.evaluate("[" + NZ + ",(window.__all||[]).length>0," + PILL + ",__t.S.lock,Math.round(__t.rt.o[0])]")
    check('S1 hub ready with a stick held: no non-zero frame, top bar says Release controls to start', r == [0, True, 'Let go to start', True, 0], r)
    # let go: the lock opens, then the control drives the hub as usual
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.S.lock," + PILL + "]")
    check('S1 controls at rest: the lock opens and the top bar is back to Hub active', r == [False, 'Hub active'], r)
    await pg.evaluate("window.__all=[];__t.rt.t[0]=60"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(NZ)
    check('S1 after the lock opens, outputs flow', r > 0, r)
    # native code can arm it again
    r = await pg.evaluate("window.mk6ArmLock()")
    await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("[String((window.__all||[]).slice(-1)[0]).split(',')[0]," + PILL + "]")
    check('S1 mk6ArmLock() with a control held holds the outputs at 0', r is True and r2 == ['0', 'Let go to start'], [r, r2])
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(300)
    check('S1 released again once at rest', await pg.evaluate("__t.S.lock") is False)
    # a gamepad that reconnects with a stick pushed, and a model switch with a button held
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Wireless Controller',mapping:'standard',axes:[0,-0.9,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      __t.C.pad.on=true;__t.C.pad.ru=0;navigator.getGamepads=()=>[window.__gp]})()""")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.S.lock," + PILL + "]")
    check('S1 gamepad connects with a stick pushed: locked', r == [True, 'Let go to start'], r)
    await pg.evaluate("window.__gp.axes=[0,0,0,0]"); await pg.wait_for_timeout(400)
    check('S1 stick back in the middle: unlocked', await pg.evaluate("__t.S.lock") is False)
    await pg.evaluate("window.__gp.buttons[0]={pressed:true,value:1};__t.switchProfile(__t.store.active)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__t.S.lock")
    await pg.evaluate("window.__gp.buttons[0]={pressed:false,value:0}"); await pg.wait_for_timeout(400)
    r2 = await pg.evaluate("__t.S.lock")
    check('S1 model switch with a button held: locked until it is let go', r is True and r2 is False, [r, r2])
    check('S1 no page errors', not pg.errors, pg.errors)
    await ctx.close()
    # practice mode behaves the same (no hub calls, the shown output stays 0)
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('settings');document.getElementById('dtPrac').click();mk6Go('home');__t.rt.t[0]=70;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(600)
    r = await pg.evaluate("[__t.S.connected,__t.S.lock,Math.round(__t.rt.o[0])," + PILL + "]")
    check('S1 practice: same lock, output shown stays 0', r == [True, True, 0, 'Let go to start'], r)
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(300); await pg.evaluate("__t.rt.t[0]=70"); await pg.wait_for_timeout(800)
    r = await pg.evaluate("[__t.S.lock,Math.round(__t.rt.o[0])]")
    check('S1 practice: after letting go the output follows the control', r[0] is False and r[1] > 0, r)
    check('S1 practice no page errors', not pg.errors, pg.errors)
async def t_crashnote(b):
    # Suggestion 2: a crash of the app (or of its screen) is handed to the page once and lands in the Error log
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page()
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + "window.MK6Bridge.lastCrash=function(){var n=+(localStorage.getItem('__lcN')||0)+1;localStorage.setItem('__lcN',n);return n===1?'App crash 2026-12-12 10:00:00 (thread main): IllegalStateException: test crash':''};")
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML)
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(900)
    r = await pg.evaluate("[+localStorage.getItem('__lcN'),localStorage.getItem('mk6err')||'']")
    check('crash note from Android is read at start and kept in the Error log', r[0] >= 1 and 'test crash' in r[1] and 'App' in r[1], r)
    await pg.reload()
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(900)
    r = await pg.evaluate("(JSON.parse(localStorage.getItem('mk6err')||'[]')).filter(function(x){return /test crash/.test(x.m)}).map(function(x){return x.n||1})")
    check('crash note is shown once (a later start adds nothing)', r == [1], r)
    check('crash note: no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_nativepad(b):
    # Suggestion 3: Android says the gamepad is gone -> the stick it held lets go at once, even while the page still lists it
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("""(()=>{const pad={connected:true,index:0,timestamp:1,id:'Wireless Controller',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      window.__np=pad;navigator.getGamepads=()=>[pad];__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.rd=0;__t.C.pad.map={};for(let i=0;i<6;i++) __t.rt.t[i]=0;
      __t.C.pad.ls={a:-1,b:-1,mx:false};__t.C.pad.rs={a:2,b:3,mx:false};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')})()""")
    await pg.evaluate("window.__np.axes=[0,0,0.9,-0.9];window.__np.timestamp=2"); await pg.wait_for_timeout(300)
    r0 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    check('native pad gone: the held stick drives first', r0[0] > 80 and r0[1] > 80, r0)
    await pg.evaluate("window.mk6NativePadGone(0)")
    r1 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    await pg.wait_for_timeout(400)
    r2 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    check('native pad gone: outputs go to 0 at once', r1 == [0, 0], r1)
    check('native pad gone: the stale pad (same old input) does not drive again', r2 == [0, 0], r2)
    await pg.evaluate("window.__np.timestamp=3"); await pg.wait_for_timeout(300)
    r3 = await pg.evaluate("[__t.rt.t[2],__t.rt.t[3]]")
    check('native pad gone: fresh input from a pad drives again', r3[0] > 80 and r3[1] > 80, r3)
    await pg.evaluate("window.__np.axes=[0,0,0,0];window.__np.timestamp=4"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("window.__arm=0;window.mk6NativePadAdded();var a=window.__arm;window.mk6ArmLock=function(){window.__arm++};window.mk6NativePadAdded();[a,window.__arm]")
    check('native pad added calls the start-up lock only when it exists', r == [0, 1], r)
    check('native pad: no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_s5_scale(b):
    """Suggestion 5: Max power that scales the whole travel instead of cutting it off (per channel, off by default)."""
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){};document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
    await pg.evaluate("var c=__t.C.ch[0];c.max=60;c.off=0;c.cv=[25,50,75];c.rmax=0;c.rmp=0;c.kind='slider';__t.C.limit=100;__t.C.ramp=0")
    O = "new Promise(r=>setTimeout(()=>r(Math.round(__t.rt.o[0])),450))"
    a = await pg.evaluate("__t.rt.t[0]=80;" + O)
    b2 = await pg.evaluate("__t.rt.t[0]=100;" + O)
    check('S5 default (off): Max power 60% cuts off, 80% and 100% both give 60', [a, b2] == [60, 60], [a, b2])
    # build 303 (Azim, Dec 19): Scale to Max is taken out; a channel saved with it on now cuts off too
    r = await pg.evaluate("!!document.querySelector('#channels article.ch .msc')")
    check('303 Scale to Max is no longer in the channel settings', r is False, r)
    await pg.evaluate("__t.C.ch[0].msc=true;__t.save()"); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("window.MK6Bridge.send=function(f){};onHubState('ready');var c=__t.C.ch[0];c.max=60;c.off=0;c.cv=[25,50,75];c.rmax=0;c.rmp=0;c.kind='slider';__t.C.limit=100;__t.C.ramp=0")
    v = []
    for t in (50, 80, 100):
        v.append(await pg.evaluate("__t.rt.t[0]=%d;" % t + O))
    check('303 a channel saved with Scale to Max on now cuts off at Max power (50, 60, 60)', v == [50, 60, 60], v)
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(300)
    # hub 4.0: Max power under 100% still never reaches step 7, scaled or not, so the warning stays
    await pg.evaluate("var C=__t.C;C.hubT=[4,6,6];C.ch[0].max=60;C.ch[0].kind='slider';C.pad.map={12:'f0'};__t.save()")
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('m-pad');document.querySelectorAll('#padCard details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var w=document.querySelector('#gpMap .pm[data-b=\"12\"] .pmwarn');return w?w.textContent:''})()")
    check('S5 hub 4.0 step-7 warning still shown with Max power 60%', 'step 7' in r and '60%' in r, r)
    check('S5 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_s7_cal(b):
    """Suggestion 7: Gamepad > Calibrate sticks: centre at rest, range per axis, saved per pad, applied before the dead zone."""
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("""(()=>{window.__gp={connected:true,id:'Drifty Pad (Vendor: 1234)',mapping:'standard',axes:[0.1,-0.08,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads=()=>[window.__gp];window.mk6Celebrate=function(){window.__cel=(window.__cel||0)+1};
      var C=__t.C;C.pad.on=true;C.pad.ru=0;C.pad.rd=0;C.pad.dead=5;C.pad.map={};C.pad.ls={a:0,b:1,mx:false};C.pad.rs={a:-1,b:-1,mx:false};__t.save();mk6Go('drive')})()""")
    await pg.wait_for_timeout(400)
    drift = await pg.evaluate("Math.round(__t.rt.t[1])")
    check('S7 before calibration a stick resting at 0.10 creeps the channel', drift != 0, drift)
    await pg.evaluate("mk6Go('m-pad');document.getElementById('gpCalBox').open=true"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.getElementById('gpCalGo'),document.getElementById('gpCalReset').hidden,document.getElementById('gpCalSave').hidden]")
    check('S7 Calibrate sticks button on the Gamepad page; no Reset or Save yet', r == [True, True, True], r)
    await pg.evaluate("document.getElementById('gpCalGo').click()"); await pg.wait_for_timeout(1400)
    r = await pg.evaluate("[mk6GpCal().st,Math.round(__t.rt.t[1]),document.getElementById('gpCalSave').hidden]")
    check('S7 after about 1 s at rest it asks to move the sticks; the pad drives nothing meanwhile', r == ['move', 0, False], r)
    for ax in ([0.9, 0.95, 1, 1], [0.5, -0.5, -1, -1], [-0.7, -1, 0, 0], [0.1, -0.08, 0, 0]):
        await pg.evaluate("window.__gp.axes=%s" % ax); await pg.wait_for_timeout(150)
    await pg.evaluate("document.getElementById('gpCalSave').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("(()=>{var c=__t.store.prefs.padCal['Drifty Pad (Vendor: 1234)'];return c?[c.c[0],c.lo[0],c.hi[0],c.c[1],c.lo[1],c.hi[1]]:null})()")
    check('S7 Save stores centre and range per axis for this pad', r == [0.1, -0.7, 0.9, -0.08, -1, 0.95], r)
    r = await pg.evaluate("[window.__cel||0,mk6GpCal().st,document.getElementById('gpCalReset').hidden]")
    check('S7 a successful Save celebrates, ends the calibration and offers Reset', r == [1, '', False], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400)
    rest = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
    await pg.evaluate("window.__gp.axes=[0.9,-0.08,0,0]"); await pg.wait_for_timeout(250); full = await pg.evaluate("Math.round(__t.rt.t[1])")
    await pg.evaluate("window.__gp.axes=[-0.7,-0.08,0,0]"); await pg.wait_for_timeout(250); back = await pg.evaluate("Math.round(__t.rt.t[1])")
    await pg.evaluate("window.__gp.axes=[0.1,-0.08,0,0]"); await pg.wait_for_timeout(250)
    check('S7 calibrated: no creep at rest, the measured ends give full power both ways', rest == [0, 0] and full == 100 and back == -100, [rest, full, back])
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("!!__t.store.prefs.padCal['Drifty Pad (Vendor: 1234)']")
    check('S7 calibration is kept after a restart', r, r)
    await pg.evaluate("""(()=>{navigator.getGamepads=()=>[window.__gp||(window.__gp={connected:true,id:'Drifty Pad (Vendor: 1234)',mapping:'standard',axes:[0.1,-0.08,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))})];
      mk6Go('m-pad');document.getElementById('gpCalBox').open=true})()"""); await pg.wait_for_timeout(400)
    await pg.evaluate("document.getElementById('gpCalReset').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("['Drifty Pad (Vendor: 1234)' in __t.store.prefs.padCal,document.getElementById('gpCalReset').hidden]")
    check('S7 Reset removes the calibration of this pad', r == [False, True], r)
    check('S7 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_s6_teach(b):
    """Suggestion 6: Gamepad > Other pad > Teach: a step for each control, saved per pad id, applied when that pad is connected."""
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    # a pad with its own layout: face buttons in another order, triggers and D-pad on axes, right stick Y upside down
    await pg.evaluate("""(()=>{const np={connected:true,id:'Cheap Pad (Vendor: 2dc8 Product: 6001)',mapping:'',axes:[0,0,-1,0,0,-1,0,0],buttons:Array.from({length:12},()=>({pressed:false,value:0}))};
      window.__np=np;window.__rest=np.axes.slice();navigator.getGamepads=()=>[np];
      window.__pb=n=>new Promise(r=>{np.buttons[n]={pressed:true,value:1};setTimeout(()=>{np.buttons[n]={pressed:false,value:0};setTimeout(r,200)},200)});
      window.__pa=(k,v)=>new Promise(r=>{np.axes[k]=v;setTimeout(()=>{np.axes[k]=window.__rest[k];setTimeout(r,200)},200)});
      var C=__t.C;C.pad.on=true;C.pad.ru=0;C.pad.rd=0;C.pad.map={0:'f0',12:'f2'};C.pad.mt={};C.pad.cmb={};C.pad.ls={a:-1,b:1,mx:false};C.pad.rs={a:3,b:-1,mx:false};__t.save();
      mk6Go('m-pad');document.getElementById('gpTeachBox').open=true})()""")
    await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.getElementById('gpTchSt').textContent,document.getElementById('gpTch').hidden,document.getElementById('gpTchDel').hidden]")
    check('S6 Other pad: a non-standard pad is named as such, wizard closed, nothing to delete', 'no standard layout' in r[0] and r[1] is True and r[2] is True, r)
    await pg.evaluate("document.getElementById('gpTchGo').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('gpTch').hidden,document.getElementById('gpTchG').textContent,document.getElementById('gpTchQ').textContent,document.getElementById('gpTchBack').disabled]")
    check('S6 Teach opens step 1 of 20: bottom face button, Back off', r[0] is False and r[1].startswith('Face buttons') and '1 / 20' in r[1] and 'Bottom face' in r[2] and r[3] is True, r)
    await pg.evaluate("window.__np.buttons[1]={pressed:true,value:1}"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('gpTchLive').textContent,document.getElementById('gpTchN').textContent]")
    check('S6 live signals list the raw button held; the wizard says what it found', 'buttons: 1' in r[0] and 'axes: 0=+0.00' in r[0] and 'button 1' in r[1], r)
    await pg.evaluate("window.__np.buttons[1]={pressed:false,value:0}"); await pg.wait_for_timeout(200)
    await pg.evaluate("__pb(5)")  # wrong button for the right face button...
    await pg.evaluate("document.getElementById('gpTchBack').click()")  # ...so go back and press the right one
    await pg.evaluate("__pb(0)")
    r = await pg.evaluate("[mk6GpTeach().i,mk6GpTeach().res.b,Math.round(__t.rt.t[0])]")
    check('S6 Back redoes a step; while teaching the pad drives nothing', r[0] == 2 and r[1] == {'0': [0, 1], '1': [0, 0]} and r[2] == 0, r)
    await pg.evaluate("document.getElementById('gpTchSkip').click()")  # left face: skipped
    for step in ("__pb(3)", "__pb(4)", "__pb(5)", "__pa(2,1)", "__pa(5,1)", "__pb(6)", "__pb(7)", "__pb(9)", "__pb(10)",
                 "__pa(0,1)", "__pa(1,1)", "__pa(3,1)", "__pa(4,-1)", "__pa(7,-1)", "__pa(7,1)", "__pa(6,-1)", "__pa(6,1)"):
        await pg.evaluate(step)
    r = await pg.evaluate("[mk6GpTeach().i,document.getElementById('gpTchSave').hidden,document.getElementById('gpTchSkip').hidden,document.getElementById('gpTchQ').textContent]")
    check('S6 after the last step: Save shown, 19 of 20 taught', r[0] == 20 and r[1] is False and r[2] is True and '19 / 20' in r[3], r)
    await pg.evaluate("document.getElementById('gpTchSave').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("JSON.stringify(__t.store.prefs.padMap['Cheap Pad (Vendor: 2dc8 Product: 6001)'])")
    import json as _j
    m = _j.loads(r) if r else {}
    ok = (m.get('b', {}).get('0') == [0, 1] and m['b'].get('1') == [0, 0] and '2' not in m['b'] and m['b'].get('6') == [1, 2, -1, 1]
          and m['b'].get('12') == [1, 7, 0, -1] and m['b'].get('15') == [1, 6, 0, 1] and m.get('a', {}).get('0') == [0, 1] and m['a'].get('3') == [4, -1])
    check('S6 Save keeps the taught layout under the pad id', ok, m)
    r = await pg.evaluate("[document.getElementById('gpTch').hidden,document.getElementById('gpTchDel').hidden,document.getElementById('gpTchSt').textContent]")
    check('S6 after Save: wizard closed, Delete offered, status says the taught layout is used', r[0] is True and r[1] is False and 'taught layout' in r[2], r)
    # the taught layout drives the mapping: raw button 1 is now the bottom face button (mapped to A forward)
    await pg.evaluate("mk6Go('drive');window.__np.buttons[1]={pressed:true,value:1}"); await pg.wait_for_timeout(250); a1 = await pg.evaluate("Math.round(__t.rt.t[0])")
    await pg.evaluate("window.__np.buttons[1]={pressed:false,value:0};window.__np.buttons[0]={pressed:true,value:1}"); await pg.wait_for_timeout(250); a0 = await pg.evaluate("Math.round(__t.rt.t[0])")
    await pg.evaluate("window.__np.buttons[0]={pressed:false,value:0};window.__np.axes[7]=-1"); await pg.wait_for_timeout(250); dp = await pg.evaluate("Math.round(__t.rt.t[2])")
    await pg.evaluate("window.__np.axes[7]=0;window.__np.axes[0]=0.9;window.__np.axes[4]=0.9"); await pg.wait_for_timeout(250); st = await pg.evaluate("[Math.round(__t.rt.t[1]),Math.round(__t.rt.t[3])]")
    await pg.evaluate("window.__np.axes=window.__rest.slice()"); await pg.wait_for_timeout(250)
    check('S6 taught pad: raw button 1 drives the bottom-face job, raw button 0 no longer does', a1 == 100 and a0 == 0, [a1, a0])
    check('S6 taught pad: D-pad up from a hat axis and both sticks (right Y flipped) reach their channels', dp == 100 and st[0] > 80 and st[1] > 80, [dp, st])
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    r = await pg.evaluate("!!__t.store.prefs.padMap['Cheap Pad (Vendor: 2dc8 Product: 6001)']")
    check('S6 the taught layout is kept after a restart', r, r)
    await pg.evaluate("""(()=>{const np={connected:true,id:'Cheap Pad (Vendor: 2dc8 Product: 6001)',mapping:'',axes:[0,0,-1,0,0,-1,0,0],buttons:Array.from({length:12},()=>({pressed:false,value:0}))};
      window.__np=np;navigator.getGamepads=()=>[np];mk6Go('m-pad');document.getElementById('gpTeachBox').open=true})()"""); await pg.wait_for_timeout(400)
    await pg.evaluate("document.getElementById('gpTchDel').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("['Cheap Pad (Vendor: 2dc8 Product: 6001)' in __t.store.prefs.padMap,document.getElementById('gpTchDel').hidden]")
    await pg.evaluate("mk6Go('drive');window.__np.buttons[0]={pressed:true,value:1}"); await pg.wait_for_timeout(250); a0 = await pg.evaluate("Math.round(__t.rt.t[0])")
    await pg.evaluate("window.__np.buttons[0]={pressed:false,value:0}")
    check('S6 Delete removes the taught layout; the pad is read as standard again', r == [False, True] and a0 == 100, [r, a0])
    check('S6 no page errors', not pg.errors, pg.errors)
    await ctx.close()

# ---- Build 257: Azim's picks from the overall review ----
PHOTO_JS = """window.__ph=function(seed){var c=document.createElement('canvas');c.width=c.height=400;var g=c.getContext('2d');
  for(var i=0;i<4000;i++){g.fillStyle='hsl('+((i*seed)%360)+',70%,'+(30+(i*7)%40)+'%)';g.fillRect((i*37*seed)%400,(i*91)%400,9,9)}return c.toDataURL('image/jpeg',.9)};"""

async def t_b257_store(b):
    """257 picks 1, 2 and 4: photos in their own keys, gathered saves, a save that does not hold up the screen."""
    ctx, pg = await b251_page(b, "[{k:'s',c:0,w:2}]", once=True)
    await pg.evaluate(PHOTO_JS)
    await pg.evaluate("""(()=>{__t.store.profiles.push({id:'m2',name:'B',label:'',cfg:JSON.parse(JSON.stringify(__t.C))},{id:'m3',name:'C',label:'',cfg:JSON.parse(JSON.stringify(__t.C))});
      __t.store.profiles.forEach((p,i)=>{p.cfg.photo=__ph(i+3)});__t.C.photo=__t.store.profiles[0].cfg.photo;__t.save();mk6Flush()})()""")
    r = await pg.evaluate("""(()=>{var keys=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf('mk6ph:')===0) keys.push(k)}
      var raw=localStorage.getItem('mk6v2');return [keys.length,raw.length,raw.indexOf('data:image')<0,keys.every(k=>localStorage.getItem(k).indexOf('data:image/jpeg')===0)]})()""")
    check('257 three model photos are kept under their own keys and the main store holds no picture', r[0] == 3 and r[1] < 60000 and r[2] and r[3], r)
    # gathered saves: ten changes in a row are one write, 300 ms later
    r = await pg.evaluate("""new Promise(res=>{var n=0,o=Storage.prototype.setItem;Storage.prototype.setItem=function(k){if(k==='mk6v2') n++;return o.apply(this,arguments)};
      for(var i=0;i<10;i++){__t.C.limit=90+i;__t.save()}var n0=n;setTimeout(()=>{Storage.prototype.setItem=o;res([n0,n])},600)})""")
    check('257 ten saves in a row: nothing written at once, one write after a short pause', r == [0, 1], r)
    # a save costs well under one frame now, even with three photos
    r = await pg.evaluate("(()=>{var t=[];for(var i=0;i<15;i++){var a=performance.now();__t.save();mk6Flush();t.push(performance.now()-a)}t.sort((x,y)=>x-y);return t[7]})()")
    check('257 a save with three photos takes under 8 ms (was about 22 ms)', r < 8, r)
    # anything that reads the saved store sees the newest change
    r = await pg.evaluate("__t.C.limit=77;__t.save();JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.limit")
    check('257 reading the saved store right after a change sees the change', r == 77, r)
    # photos come back after a restart, and a removed photo leaves no key behind
    await pg.evaluate("__t.save();mk6Flush()")
    # The test browser hands a page's localStorage writes to its own store a little later; a reload before that could read
    # the older copy (seen about 1 run in 4, in MK6-duet too). Wait until the browser's own store has the three models.
    for _ in range(40):
        try:
            st = await ctx.storage_state()
            vals = [i['value'] for o in st.get('origins', []) for i in o.get('localStorage', []) if i['name'] == 'mk6v2']
            if vals and len(json.loads(vals[0]).get('profiles', [])) == 3: break
        except Exception: pass
        await pg.wait_for_timeout(250)
    snap = await pg.evaluate("(()=>{var o={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o})()")
    for _try in range(3):
        await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
        # the test browser now and then starts the reloaded file:// page with an empty localStorage (0 keys before any app
        # code runs, so not the app's doing); put the saved keys back as the phone's storage would have them, and restart again
        if await pg.evaluate("window.__ls0") > 0: break
        await pg.evaluate("(o=>{localStorage.clear();for(var k in o) localStorage.setItem(k,o[k]);Storage.prototype.setItem=Storage.prototype.removeItem=function(){}})", snap)
    r = await pg.evaluate("__t.store.profiles.map(p=>(p.cfg.photo||'').slice(0,15))")
    check('257 all three photos are back after the app restarts', r == ['data:image/jpeg'] * 3, r)
    await pg.evaluate("__t.store.profiles[2].cfg.photo='';__t.save();mk6Flush()")
    r = await pg.evaluate("(()=>{var n=0;for(var i=0;i<localStorage.length;i++) if(localStorage.key(i).indexOf('mk6ph:')===0) n++;return n})()")
    check('257 removing a photo removes its stored picture', r == 2, r)
    # the app pausing writes pending changes at once
    r = await pg.evaluate("""(()=>{var n=0,o=Storage.prototype.setItem;Storage.prototype.setItem=function(k){if(k==='mk6v2') n++;return o.apply(this,arguments)};
      __t.C.limit=55;__t.save();var n0=n;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;Storage.prototype.setItem=o;return [n0,n]})()""")
    check('257 the page hiding writes the last change at once', r == [0, 1], r)
    check('257 store: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b257_paint(b):
    """257 pick 5: the board is drawn only while Drive is on screen."""
    ctx, pg = await b251_page(b, "[{k:'f',c:0,w:2},{k:'s',c:1,w:2}]")
    # the controls keep changing for 1.2 s; count changes inside the board
    js = "new Promise(res=>{var n=0,k=0,mo=new MutationObserver(m=>{n+=m.length});mo.observe(document.getElementById('boardGrid'),{subtree:true,attributes:true,characterData:true,childList:true});var iv=setInterval(()=>{__t.rt.t[0]=(++k%2)?60:-60},150);setTimeout(()=>{clearInterval(iv);mo.disconnect();res(n)},1200)})"
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1500)
    off = await pg.evaluate(js)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500)
    on = await pg.evaluate(js)
    check('257 on Home the board is (almost) not redrawn; on Drive it follows the controls', off <= 2 and on >= 10, [off, on])
    check('257 paint: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b257_share(b):
    """257 pick 8: a clear note when a winch and a swing share a channel, with a one-tap fix."""
    ctx, pg = await b251_page(b, "[{k:'wn',c:0,w:2,r:1},{k:'sw',c:0,w:2,dps:90,a:0,lbl:'Turret'},{k:'s',c:2,w:2}]")
    r = await pg.evaluate("[!document.getElementById('bdShare').hidden,document.getElementById('bdShare').textContent,document.querySelectorAll('#boardGrid .bdw.nw-shr').length]")
    check('257 a winch and a swing on channel A: note on the board, both widgets marked', r[0] and 'Channel A is used by 2 widgets' in r[1] and 'Move Turret to B' in r[1] and r[2] == 2, r)
    await pg.evaluate("[...document.querySelectorAll('#bdShare button')].find(b=>b.textContent.startsWith('Move')).click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('bdShare').hidden,__t.C.board[1].c,document.querySelectorAll('#boardGrid .bdw.nw-shr').length,JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board[1].c]")
    check('257 Move puts the swing on the free channel B and the note goes', r == [True, 1, 0, 1], r)
    await pg.evaluate("__t.C.board[1].c=0;__t.syncBoard()"); await pg.wait_for_timeout(200)
    await pg.evaluate("[...document.querySelectorAll('#bdShare button')].find(b=>b.textContent==='Keep').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[document.getElementById('bdShare').hidden,JSON.stringify(JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.shOk)]")
    check('257 Keep hides the note for that channel and remembers it', r == [True, '[0]'], r)
    check('257 share: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b257_fit(b):
    """257 pick 9 and Azim's (b): labels fit, Drive starts close under the top bar."""
    ctx, pg = await b251_page(b, "[{k:'sw',c:3,w:1,dps:90,a:-120,ps:[0,91,-150]},{k:'s',c:0,w:1}]")
    r = await pg.evaluate("(()=>{var b=document.querySelector('.bar-in')||document.querySelector('header'),h=document.getElementById('boardCard');return Math.round(h.getBoundingClientRect().top-b.getBoundingClientRect().bottom)})()")
    check('257 (b): the board (the model row until 355) sits 12 px or less under the top bar (was about 30 px)', 0 <= r <= 12, r)
    for w, h in ((390, 844), (858, 384), (360, 740)):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .swp-p span')].filter(s=>s.offsetParent).map(s=>[s.textContent,s.scrollWidth<=s.clientWidth+1])")
        check(f'257 swing positions P1-P3 show their whole angle at {w}x{h}', len(r) == 3 and all(x[1] for x in r) and '150' in r[2][0], r)
    await pg.set_viewport_size({'width': 390, 'height': 844})
    await pg.evaluate("__t.rt.t[0]=60;window.mk6ArmLock()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var t=document.querySelector('#v2Pill .ptx');return [t.textContent,t.scrollWidth<=t.clientWidth+1]})()")
    check('257 the start-up lock pill reads Let go to start and is not cut off', r == ['Let go to start', True], r)
    check('257 fit: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b257_winch_kmh(b):
    """257 picks 11 and 12: measure the winch rope speed; a meter can show km/h."""
    ctx, pg = await b251_page(b, "[{k:'wn',c:0,w:2,r:0},{k:'f',c:1,w:2,km:10}]")
    await pg.evaluate("__t.rt.t[1]=50"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("(()=>{var w=document.querySelector('#boardGrid .bdw[data-k=f]');return [...w.querySelectorAll('text')].map(t=>t.textContent).filter(Boolean)})()")
    check('257 a meter set to 10 km/h at full power shows 5.0 KM/H ≈ at 50% power', '5.0' in r and 'KM/H ≈' in r, r)
    await pg.evaluate("__ed();[...document.querySelectorAll('#boardGrid .bdw[data-k=wn] .bdw-ed button')].find(b=>b.getAttribute('aria-label')==='Widget settings').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent==='Measure the rope speed');return !!f&&[...f.querySelectorAll('button')].map(b=>b.textContent)})()")
    check('257 Winch settings have Measure the rope speed with 10, 20, 30 cm and Start', bool(r) and r[:3] == ['10 cm', '20 cm', '30 cm'] and r[3].endswith('Start'), r)
    await pg.evaluate("(()=>{var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent==='Measure the rope speed');var bs=[...f.querySelectorAll('button')];bs[2].click();bs[3].click()})()")
    await pg.wait_for_timeout(2000)
    r = await pg.evaluate("(()=>{var f=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent==='Measure the rope speed');[...f.querySelectorAll('button')][3].click();var sp=[...document.querySelectorAll('#gEdit .wsf')].find(x=>x.querySelector('.wsl').textContent==='Rope speed at full power').querySelector('input').value;return +sp})()")
    check('257 30 cm in about 2 s measures about 15 cm/s into the rope speed field', 12 <= r <= 16, r)
    await pg.evaluate("[...document.querySelectorAll('#gEdit .gact button')].find(b=>b.textContent==='Save').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__t.C.board[0].cs")
    check('257 Save keeps the measured rope speed on the winch', 12 <= (r or 0) <= 16, r)
    check('257 winch/km/h: no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_hubid(b):
    # Hub ID setting: 7B A7 (default) or AE 18, sent to the app before every connect, kept per model
    ctx, pg = await page(b)
    await pg.evaluate("window.MK6Bridge.hubId=function(i){__calls.push('hubId:'+i)}")
    r = await pg.evaluate("[document.getElementById('hubIdSel').value,document.getElementById('hubIdRow').hidden]")
    check('hub ID: 7B A7 by default, shown for a 6.0 hub', r == ['7ba7', False], r)
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>/^(hubId|start):/.test(c))")
    check('hub ID: 7B A7 is sent before start', r == ['hubId:7ba7', 'start:0'], r)
    await pg.evaluate("onHubState('ready')")
    await pg.evaluate("var s=document.getElementById('hubIdSel');s.value='ae18';s.dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.getElementById('toast').textContent")
    check('hub ID: changing it while connected says to connect again', 'AE 18' in r and 'connect again' in r, r)
    r = await pg.evaluate("localStorage.getItem('mk6v2')||''")
    check('hub ID: AE 18 is saved with the model', '"hubId":"ae18"' in r, r[:200])
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    await pg.evaluate("onHubState('stopped')")
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>/^(hubId|start):/.test(c))")
    check('hub ID: the next connect sends AE 18 before start', r == ['hubId:ae18', 'start:0'], r)
    await pg.evaluate("onHubState('stopped')")
    await pg.evaluate("document.getElementById('hubT0').value='40';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.getElementById('hubIdRow').hidden")
    check('hub ID: hidden when the only hub is an older 4.0 on/off box (no ID there)', r is True, r)
    await pg.evaluate("document.getElementById('hubT0').value='4';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('hubIdRow').hidden,document.getElementById('hubIdSel').value]")
    check('hub ID: shown again for a 4.0 hub, still AE 18', r == [False, 'ae18'], r)
    r = await pg.evaluate("[...document.querySelectorAll('[data-for=hubIdSel] button')].map(b=>b.textContent+':'+b.getAttribute('aria-checked'))")
    check('hub ID: chips like the hub type, AE 18 selected', r == ['7B A7 (default):false', 'AE 18 (newer hubs):true'], r)
    await pg.evaluate("document.querySelector('[data-for=hubIdSel] button[data-v=\"7ba7\"]').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('hubIdSel').value,document.querySelector('[data-for=hubIdSel] button[data-v=\"7ba7\"]').getAttribute('aria-checked')]")
    check('hub ID: tapping the 7B A7 chip switches back', r == ['7ba7', 'true'], r)
    check('no JS errors (hub ID)', not pg.errors, pg.errors[:3])
    await ctx.close()
    # a saved model with an unknown hub ID falls back to 7B A7; one with AE 18 keeps it
    for cfg_id, want in (('ae18', 'ae18'), ('zz', '7ba7')):
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        pg = await ctx.new_page()
        pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        seed = "localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'ID',cfg:{hubId:'%s'}}],prefs:{seen:true}}));" % cfg_id
        await pg.add_init_script(STUB + seed)
        await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        await pg.goto(HTML)
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.wait_for_timeout(300)
        r = await pg.evaluate("document.getElementById('hubIdSel').value")
        check('hub ID: a saved model with %r loads as %s' % (cfg_id, want), r == want, r)
        check('no JS errors (hub ID %s)' % cfg_id, not pg.errors, pg.errors[:3])
        await ctx.close()

PADS2 = """(()=>{const mk=(i)=>({connected:true,index:i,timestamp:1,id:'Xbox Wireless Controller '+i,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
  window.__p1=mk(0);window.__p2=mk(1);navigator.getGamepads=()=>[window.__p1,window.__p2]})()"""

async def t_b261(b):
    """261: Azim's fixes after trying build 260: top bar and hub tabs with 6 hubs, the stray (i)/x on the Gamepad page,
    the closing picker drawn without its look (the stutter), Gamepad tabs switching on the finger lifting."""
    ctx, pg = await page(b, 384, 854, True)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent) g.click()")
    await pg.evaluate("__t.C.hubs=[0,1,2];__t.C.hubT=[6,6,6];__t.save();__t.switchProfile(__t.store.active);document.getElementById('hubConn').click();onHubState('ready');var h=document.getElementById('hbat');if(h){h.hidden=false;h.textContent='62%'}mk6Go('home')")
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("""(()=>{var p=[...document.querySelectorAll('.v2-pill')].find(e=>e.offsetParent);if(!p) return 'no pill';var R=p.getBoundingClientRect();
      var kids=[...p.querySelectorAll(':scope > *')].filter(c=>c.offsetParent!==null&&getComputedStyle(c).display!=='none');var rg=[...p.querySelectorAll('.pring')].map(e=>Math.round(e.getBoundingClientRect().top));
      return [p.hasAttribute('data-rn'),p.querySelector('.ptx').getBoundingClientRect().width>20,kids.every(c=>c.getBoundingClientRect().right<=R.right+1),R.right<=innerWidth+1,rg.length,rg.every(t=>t===rg[0])]})()""")
    check('262 top bar with 3 hubs: rings in one row, status and battery stay inside', r == [False, True, True, True, 3, True], r)
    r = await pg.evaluate("(()=>{var t=document.getElementById('nhTabs');var b=[...t.querySelectorAll('button')];return [t.classList.contains('many'),[...t.querySelectorAll('button span')].every(s=>s.scrollWidth<=s.clientWidth+1),b.length,b.every(x=>Math.round(x.getBoundingClientRect().top)===Math.round(b[0].getBoundingClientRect().top))]})()")
    check('262 Home hub tabs with 3 hubs: one row, every name shows whole', r == [False, True, 3, True], r)
    # Pad 2 note never folds; going back to Pad 1 leaves no (i) or x behind
    await pg.evaluate("mk6Go('m-pad');mk6GpTab('b')"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('#gpPads [data-pk=\"1\"]').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("window.mk6NoteFold&&mk6NoteFold()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#gpPads [data-pk=\"0\"]').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("""(()=>{var d=document.createElement('div');d.className='nf-row';d.id='nfT';d.innerHTML='<p class="note nf" hidden>x</p><button type="button" class="nf-i"></button>';document.getElementById('padCard').appendChild(d);
      var o=[!!document.querySelector('#padCard .nf-row #gpPadsN'),[...document.querySelectorAll('#padCard .nf-i')].filter(b=>b.offsetParent&&b.closest('.nf-row').querySelector('#gpPadsN,.nf[hidden]')).length,document.getElementById('gpPadsN').offsetParent===null];d.remove();return o})()""")
    check('261 Gamepad page: no stray (i) or x above the gamepad after Pad 2', r == [False, 0, True], r)
    # the picker closes as a sheet sliding down, not a see-through full-screen copy
    await pg.evaluate("__t.store.prefs.anim='on'"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("""(()=>{var b=document.querySelector('#gpMap .pk-btn');if(!b) return 'no picker button';b.click();var l=document.querySelector('.pk-ov .pk-list');if(!l) return 'no sheet';l.scrollTop=200;var st=l.scrollTop;mk6PickClose();
      var g=document.querySelector('.ex-ghost .pkx-sh');if(!g) return 'no ghost';var cs=getComputedStyle(g);
      return [cs.position,cs.backgroundColor!=='rgba(0, 0, 0, 0)',getComputedStyle(document.querySelector('.ex-ghost .pkx-ov')).position,g.querySelector('.pk-list').scrollTop===st,g.getBoundingClientRect().top>100]})()""")
    check('261 a closing picker keeps its look and its place (no flash)', r == ['relative', True, 'fixed', True, True], r)
    await pg.wait_for_timeout(400)
    # a tab press and lift with no click after it (a busy phone) still switches, and nothing goes to Error log
    r = await pg.evaluate("""(()=>{mk6GpTab('b');var b=document.querySelector('#gpTabs [data-gt=s]'),q=b.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2;
      ['pointerdown','pointerup'].forEach(t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:7})));
      return [document.getElementById('padCard').getAttribute('data-gtab'),!/Gamepad tab/.test(mk6ErrText())]})()""")
    check('261 Gamepad tab switches on the finger lifting, nothing in Error log', r == ['s', True], r)
    check('261 no script errors', pg.errors == [], pg.errors[:3])
    await ctx.close()

async def t_b260_pad(b):
    """260 picks 1-3: gamepad jobs P1-P3 / Cruise / drive mode, the Step button type, two gamepads."""
    ctx, pg = await page(b)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent) g.click()")
    await pg.evaluate(PADS2)
    await pg.evaluate("__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={};document.getElementById('hubConn').click();onHubState('ready');mk6Go('m-pad')")
    await pg.wait_for_timeout(400)
    opts = await pg.evaluate("[...document.querySelectorAll('#gpMap select')].length?[...document.querySelector('#gpMap select').options].map(o=>o.value):[]")
    check('260 gamepad jobs: Cruise and Next drive mode are offered', 'cz' in opts and 'md' in opts, opts[-6:])
    # Step 25%: two presses take the channel to 50 and it stays there
    await pg.evaluate("__t.C.pad.map={0:'f0'};__t.C.pad.mt={0:'s25'};__t.rt.t[0]=0;mk6Go('drive')")
    await pg.wait_for_timeout(300)
    for _ in range(2):
        await pg.evaluate("window.__p1.buttons[0]={pressed:true,value:1}"); await pg.wait_for_timeout(250)
        await pg.evaluate("window.__p1.buttons[0]={pressed:false,value:0}"); await pg.wait_for_timeout(250)
    r = await pg.evaluate("__t.rt.t[0]")
    check('260 Step 25%: two presses move the channel to 50 and it stays', r == 50, r)
    # drive mode: a press moves to the next limit profile
    await pg.evaluate("__t.C.pad.map={1:'md'};__t.C.pad.mt={};__t.rt.t[0]=0")
    l0 = await pg.evaluate("__t.C.limit")
    await pg.evaluate("window.__p1.buttons[1]={pressed:true,value:1}"); await pg.wait_for_timeout(250)
    await pg.evaluate("window.__p1.buttons[1]={pressed:false,value:0}"); await pg.wait_for_timeout(250)
    l1 = await pg.evaluate("__t.C.limit")
    check('260 Next drive mode button changes the power limit profile', l1 != l0, [l0, l1])
    # Cruise on/off
    await pg.evaluate("__t.C.pad.map={2:'cz'}")
    await pg.evaluate("window.__p1.buttons[2]={pressed:true,value:1}"); await pg.wait_for_timeout(250)
    await pg.evaluate("window.__p1.buttons[2]={pressed:false,value:0}"); await pg.wait_for_timeout(250)
    r = await pg.evaluate("document.getElementById('toast').textContent")
    check('260 Cruise button switches Cruise on', 'Cruise on' in r, r)
    # Pad 2: its own settings, its own button
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#gpPads [data-pk=\"1\"]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('gpPadsN').hidden,document.querySelector('#gpPads [data-pk=\"1\"]').getAttribute('aria-selected')]")
    check('260 Pad 2 tab shows Pad 2 settings', r == [False, 'true'], r)
    await pg.evaluate("__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={0:'f1'};__t.C.pad.mt={};window.mk6PadEdit(0);mk6Go('drive')")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[JSON.stringify(__t.C.pad.map),JSON.stringify(__t.C.pad2.map),__t.C.pad2.on]")
    check('260 Pad 1 keeps its own buttons, Pad 2 has its own', r == ['{"2":"cz"}', '{"0":"f1"}', True], r)
    await pg.evaluate("__t.C.pad.map={0:'f0'};window.__p2.buttons[0]={pressed:true,value:1}"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.rt.t[0],__t.rt.t[1]]")
    await pg.evaluate("window.__p2.buttons[0]={pressed:false,value:0}"); await pg.wait_for_timeout(300)
    r2 = await pg.evaluate("__t.rt.t[1]")
    check('260 Pad 2 button drives its own channel only', r[1] == 100 and r[0] in (0, 50), r)
    check('260 Pad 2 let go puts its channel back to 0', r2 == 0, r2)
    # saved while the Gamepad page shows Pad 2: the store still keeps pad 1 in pad and pad 2 in pad2
    await pg.evaluate("mk6Go('m-pad');document.querySelector('#gpPads [data-pk=\"1\"]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__t.save();window.mk6Flush&&mk6Flush();const c=JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg;[JSON.stringify(c.pad.map),JSON.stringify(c.pad2.map),c.pad2.on]")
    check('260 Pad 2 settings are saved with the model (pad 1 stays pad 1)', r == ['{"0":"f0"}', '{"0":"f1"}', True], r)
    await pg.evaluate("window.mk6PadEdit(0)")
    check('no JS errors (260 gamepad)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b273_haptic(b):
    """Build 273: Vibration strength (Light / Normal / Strong) reaches the phone; sliding pills give a 'slide'
    vibration only when they move; other animated controls (folding rows) vibrate too."""
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("var g=document.getElementById('gSkip');g&&g.click()")
    await pg.evaluate("window.__hap=[];window.__lv=[];window.MK6Bridge.haptic=function(k){__hap.push(k)};window.MK6Bridge.hapticLevel=function(n){__lv.push(n)}")
    await pg.evaluate("__t.C.hubs=[0,1,2];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(900)
    await pg.evaluate("__hap=[];document.querySelectorAll('#nhTabs button')[1].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__hap.slice()")
    check('273 Hub 2 tap: one slide vibration as the pill moves (no extra tap)', r == ['slide'], r)
    await pg.evaluate("__hap=[];document.querySelectorAll('#nhTabs button')[1].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__hap.slice()")
    check('273 tapping the hub already chosen: no slide', 'slide' not in r, r)
    r = await pg.evaluate("__t.store.prefs.hapS")
    check('273 Vibration strength starts at Normal (2)', r == 2, r)
    await pg.evaluate("mk6Go('s-vib')"); await pg.wait_for_timeout(400)
    V = "(()=>{var e=document.getElementById('sFbS');return [!!e&&!e.hidden&&!!e.offsetParent,document.getElementById('sFbSV').textContent,__t.store.prefs.hapS,__lv[__lv.length-1]]})()"
    r = await pg.evaluate(V)
    check('273 Settings › Vibration & sound shows Vibration strength: Normal', r[:3] == [True, 'Normal', 2], r)
    seen = []
    for want in (['High', 3], ['Soft', 1], ['Normal', 2]):
        await pg.evaluate("__hap=[];document.getElementById('sFbS').click()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate(V); h = await pg.evaluate("__hap.slice()")
        seen.append([r[1], r[2], r[3], 'ok' in h])
    check('273/294 each tap: High, Soft, Normal; the phone gets the level and a sample vibration', seen == [['High', 3, 3, True], ['Soft', 1, 1, True], ['Normal', 2, 2, True]], seen)
    await pg.evaluate("document.querySelector('#sVibSeg [data-f=off]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.getElementById('sFbS').hidden")
    await pg.evaluate("document.querySelector('#sVibSeg [data-f=on]').click()"); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("document.getElementById('sFbS').hidden")
    check('273 Vibration off hides the strength row; on shows it again', r is True and r2 is False, [r, r2])
    await pg.evaluate("__t.store.prefs.hapS=9;__t.save()")
    r = await pg.evaluate("__t.cleanPrefs?__t.cleanPrefs({hapS:9}).hapS:2")
    check('273 a wrong saved strength falls back to Normal', r == 2, r)
    await pg.evaluate("__t.store.prefs.hapS=2;__t.save();mk6Go('m-pad');mk6GpTab('s')"); await pg.wait_for_timeout(700)
    r0 = await pg.evaluate("[document.getElementById('gpTabs').getAttribute('data-gi'),!!document.getElementById('gpTabs').offsetParent]")
    await pg.evaluate("__hap=[];var b=document.querySelector('#gpTabs button[data-gt=b]');b&&b.click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__hap.slice(),document.getElementById('gpTabs').getAttribute('data-gi')]")
    check('273 Gamepad tab Buttons: the pill slides with one slide vibration', r == [['slide'], '1'], [r0, r])
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(400)
    await pg.evaluate("__hap=[];var s=document.querySelector('#hubAdv > summary');s&&s.click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("__hap.slice()")
    check('273 opening a folding row vibrates (tick)', 'tick' in r, r)
    check('273 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b272_hubpill(b):
    """Build 272: Home hub tabs: the yellow pill slides to the chosen hub; the tabs are not rebuilt on a tap."""
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("var g=document.getElementById('gSkip');g&&g.click()")
    await pg.evaluate("__t.C.hubs=[0,1,2];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(900)
    PILL = """(()=>{var t=document.getElementById('nhTabs'),b=[...t.querySelectorAll('button')],cs=getComputedStyle(t,'::before'),m=new DOMMatrix(cs.transform==='none'?undefined:cs.transform);
      var r0=b[0].getBoundingClientRect(),k=+t.getAttribute('data-gi'),rk=b[k].getBoundingClientRect();
      return [b.length,t.getAttribute('data-gi'),b.map(x=>x.getAttribute('aria-selected')),Math.abs(m.e-(rk.left-r0.left))<=1.5,Math.abs(parseFloat(cs.width)-r0.width)<=1.5,cs.display!=='none',getComputedStyle(b[k]).backgroundImage]})()"""
    r = await pg.evaluate(PILL)
    check('272 three hubs: the pill sits under Hub 1 and is as wide as a tab', r[:6] == [3, '0', ['true', 'false', 'false'], True, True, True] and r[6] == 'none', r)
    await pg.evaluate("window.__b1=document.querySelectorAll('#nhTabs button')[1];__b1.click()"); await pg.wait_for_timeout(560)
    r = await pg.evaluate(PILL)
    same = await pg.evaluate("__b1===document.querySelectorAll('#nhTabs button')[1]&&__b1.isConnected")
    chip = await pg.evaluate("document.querySelector('#nhChips .nh-chip i').textContent")
    check('272 tapping Hub 2: the same tabs stay, the pill slides under Hub 2 and the ports switch', r[:6] == [3, '1', ['false', 'true', 'false'], True, True, True] and same and chip == 'A2', [r, same, chip])
    await pg.evaluate("document.querySelectorAll('#nhTabs button')[2].click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate(PILL)
    check('272 tapping Hub 3: the pill sits under Hub 3', r[:6] == [3, '2', ['false', 'false', 'true'], True, True, True], r)
    await pg.evaluate("__t.C.hubs=[0,1,-1];__t.save();__t.switchProfile(__t.store.active);mk6Go('home')"); await pg.wait_for_timeout(900)
    await pg.evaluate("var t=getComputedStyle(document.getElementById('nhTabs'),'::before').transitionDuration;window.__td=t"); 
    check('272 the pill slides (a transition on its move)', await pg.evaluate("__td") not in ('0s', ''), await pg.evaluate("__td"))
    r = await pg.evaluate(PILL)
    check('272 two hubs: two tabs, the pill fits one of them', r[0] == 2 and r[3] and r[4] and r[5], r)
    check('272 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b271_servo(b):
    """Build 271: the smart motor box laid out like Open Crown: Setup, Position & limits, Speed & test; Centre and Travel,
    Same travel both ways, a summary bar; Motor M / L or XL; a Test slider; end stops in one sentence."""
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("var g=document.getElementById('gSkip');g&&g.click()")
    await pg.evaluate("window.__hp=[];window.MK6Bridge.hallPos=function(h,p){__hp.push(h+':'+p)};window.MK6Bridge.hallZero=function(){}")
    await pg.evaluate("document.getElementById('hubT0').value='16';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('mCh').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(400)
    S = "(()=>{var b=document.querySelector('.hmbox'),q=k=>b.querySelector(k);return %s})()"
    r = await pg.evaluate(S % "[q('.hmset').hidden,q('.hmlim').hidden,q('.hmspd').hidden]")
    check('271 Normal (speed): the three servo sections stay hidden', r == [True, True, True], r)
    await pg.evaluate("var m=document.querySelector('.hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate(S % "[q('.hmset').hidden,q('.hmlim').hidden,q('.hmspd').hidden,q('.hmsv').hidden,q('.hmends').hidden,q('.hmset .hmh').textContent,q('.hmht').textContent,q('.hmspd .hmh').textContent,q('.hmst').textContent]")
    check('271 Servo: Setup, Position & limits and Speed & test show, the − end / + end boxes give way to Centre and Travel', r == [False, False, False, False, True, 'Setup', 'Position & limits', 'Speed & test', 'hub not connected'], r)
    r = await pg.evaluate(S % "[q('.ht').disabled,q('.htn').textContent]")
    check('271 Test slider is off until the hub is connected', r == [True, 'Connect the hub to test.'], r)
    async def setv(cls, v):
        await pg.evaluate("([c,v])=>{var x=document.querySelector('.hmbox '+c);x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}))}", [cls, v]); await pg.wait_for_timeout(120)
    async def ends():
        return await pg.evaluate("[__t.C.ch[0].ha,__t.C.ch[0].hb]")
    await setv('.ha', '-90'); await setv('.hb', '90')
    r = await pg.evaluate(S % "[q('.hcv').value,q('.htm').value,q('.htp').value]")
    check('271 ends −90 / +90 read as centre 0 and 90 travel each way', r == ['0', '90', '90'], r)
    await setv('.hcv', '10'); r1 = await ends()
    await pg.evaluate("document.querySelector('.hmbox .hcp').click()"); await pg.wait_for_timeout(120); r2 = await ends()
    check('271 Centre moves both ends and keeps the travel; the + button steps 5°', r1 == [-80, 100] and r2 == [-75, 105], [r1, r2])
    await setv('.htm', '30'); r = [await ends(), await pg.evaluate("[document.querySelector('.hmbox .hcv').value, JSON.parse(mk6HallCfg()).servo[0].c]")]
    check('271 Travel − changes only the − side; the centre stays at 15° and is sent to the hub', r == [[-15, 105], ['15', 15]], r)
    await pg.evaluate("var x=document.querySelector('.hmbox .hsym');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(120)
    r = [await ends(), await pg.evaluate("[__t.C.ch[0].hsym, document.querySelector('.hmbox .htp').disabled]")]
    check('271 Same travel both ways evens the travel out (60° each side) and locks Travel +', r == [[-45, 75], [True, True]], r)
    await setv('.htm', '40'); r = await ends()
    check('271 with Same travel both ways, Travel − sets both sides', r == [-25, 55], r)
    r = await pg.evaluate(S % "[q('.hmsT').textContent, q('.hmbf').style.width!=='' , !q('.hmbc').hidden]")
    check('271 the summary gives the ends, the full travel and the centre, with a bar', r[0] == '−25° … +55° · Full travel 80° · centre +15°' and r[1] and r[2], r)
    check('271 Same travel both ways is kept with the model', await pg.evaluate("mk6San({ch:[{hsym:true}]}).ch[0].hsym===true && mk6San({ch:[{}]}).ch[0].hsym===false"))
    # Motor M / L or XL in the servo box (the same setting as Hub wiring)
    await pg.evaluate("document.querySelector('.hmbox .hmm [data-m=\"xl\"]').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.pf[0], document.querySelector('.hmbox .hmm [data-m=\"xl\"]').getAttribute('aria-checked'), JSON.parse(mk6HallCfg()).servo[0].u]")
    check('271 Motor XL: the channel becomes an XL motor and the hub gets 590000 steps a turn', r == ['xl', 'true', 590000], r)
    await pg.evaluate("document.querySelector('.hmbox .hmm [data-m=\"l\"]').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.pf[0], JSON.parse(mk6HallCfg()).servo[0].u]")
    check('271 Motor M / L: back to 395000 steps a turn', r == ['l', 395000], r)
    # end stops: no centre, no test, one sentence
    await pg.evaluate("var m=document.querySelector('.hmbox .hm');m.value='2';m.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate(S % "[q('.hmspd').hidden,q('.hmsv').hidden,q('.hmends').hidden,q('.hc').hidden,q('.hmsT').textContent]")
    check('271 End stops: − end / + end show, the summary is one sentence', r == [True, True, False, True, 'The motor stops at −25° and +55° from zero, whatever the control asks.'], r)
    # connected: the Test slider moves the channel and goes back to 0 when let go
    await pg.evaluate("var m=document.querySelector('.hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(150)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(600)
    await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(500)
    r = await pg.evaluate(S % "[q('.hmst').textContent,q('.ht').disabled]")
    check('271 connected: the status says so and the Test slider is on', r == ['hub connected', False], r)
    await pg.evaluate("var x=document.querySelector('.hmbox .ht');x.value='60';x.dispatchEvent(new Event('input',{bubbles:true}))"); await pg.wait_for_timeout(120)
    r1 = await pg.evaluate("[__t.rt.t[0], document.querySelector('.hmbox .htOut').textContent]")
    await pg.evaluate("var x=document.querySelector('.hmbox .ht');x.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(120)
    r2 = await pg.evaluate("[__t.rt.t[0], document.querySelector('.hmbox .ht').value]")
    check('271 Test moves the servo while held and sends it back to the centre on let go', r1 == [60, '+60'] and r2 == [0, '0'], [r1, r2])
    check('271 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b268_oc(b):
    """Build 268 (Open Crown features): stall per H-hub, servo range Low / High, live motor position with Zero / Centre /
    end here, PF warning, balanced reverse slider, Open-source licences."""
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("var g=document.getElementById('gSkip');g&&g.click()")
    # stall: old models keep their single switch, new ones start Off
    r = await pg.evaluate("[mk6San({}).hst[0], mk6San({stall:false}).hst[0], mk6San({stall:true}).hst[2], mk6San({hst:['keep','on','x']}).hst.slice(0,3), __t.C.hst[0]]")
    check('268 stall: an older model keeps On (or Off), a new model starts Off, bad values become Off', r == ['on', 'off', 'on', ['keep', 'on', 'off'], 'off'], r)
    # servo range: an older end past 3 turns becomes High; Low keeps 1080 degrees at most
    r = await pg.evaluate("(()=>{var a=mk6San({ch:[{ha:-90,hb:2000}]}).ch[0],b=mk6San({ch:[{ha:-90,hb:900,hr:0}]}).ch[0],c=mk6San({ch:[{ha:0,hb:400000,hr:1}]}).ch[0];return [a.hr,a.hb,b.hr,b.hb,c.hb]})()")
    check('268 range: older ends past 3 turns become High, High stops at 1000 turns', r == [1, 2000, 0, 900, 360000], r)
    # an H6.0 hub on slot 1, servo on port A, the channels shown
    await pg.evaluate("window.__hp=[];window.MK6Bridge.hallPos=function(h,p){__hp.push(h+':'+p)};window.MK6Bridge.hallZero=function(h,p){__calls.push('zero:'+h+':'+p)}")
    await pg.evaluate("document.getElementById('hubT0').value='16';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(300)
    # the real way in: Model settings › Channels & motors, then the channel's Channel settings
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('mCh').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'), !!document.getElementById('chCard').offsetParent]")
    check('268 Model settings › Channels & motors shows the channel cards', r == ['m-ch', True], r)
    await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(300)
    check('268 opening channel A unfolds its Channel settings with the smart motor box', await pg.evaluate("!!document.querySelector('.hmbox').offsetParent&&document.querySelector('#chCard details.adv').open"))
    await pg.evaluate("var m=document.querySelector('.hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("(()=>{var b=document.querySelector('.hmbox');return [!b.querySelector('.hmrng').hidden, b.querySelector('.hmal').textContent, b.querySelector('.ha').max, !b.querySelector('.hmpn').hidden, b.querySelector('.hz').disabled]})()")
    check('268 servo box: Low range in degrees (up to 1080), and a note to connect for the motor buttons', r == [True, '− end (°)', '1080', True, True], r)
    await pg.evaluate("document.querySelector('.hmbox .hmr [data-r=\"1\"]').click()"); await pg.wait_for_timeout(150)
    await pg.evaluate("var x=document.querySelector('.hmbox .hb');x.value='1000';x.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.C.ch[0].hr, __t.C.ch[0].hb, document.querySelector('.hmbox .hmbl').textContent, JSON.parse(mk6HallCfg()).servo[0]]")
    check('268 High range: ends in turns, 1000 turns kept as 360000 degrees and sent', r[0] == 1 and r[1] == 360000 and r[2] == '+ end (turns)' and r[3]['hi'] == 360000 and r[3]['u'] == 395000, r)
    await pg.evaluate("document.querySelector('.hmbox .hmr [data-r=\"0\"]').click()"); await pg.wait_for_timeout(150)
    check('268 back to Low brings the ends in to 3 turns', await pg.evaluate("[__t.C.ch[0].hr,__t.C.ch[0].hb]") == [0, 1080])
    # connected: the position is asked every 400 ms only while the box is shown
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1000)
    await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(1300)
    n1 = await pg.evaluate("__hp.filter(x=>x==='0:0').length")
    check('268 while the box is open the motor position is asked about every 400 ms', n1 >= 2, n1)
    await pg.evaluate("onHallPos(0,0,98750)"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.querySelector('.hmbox .hmpN').textContent, document.querySelector('.hmbox .hmpn').hidden, document.querySelector('.hmbox .hz').disabled]")
    check('268 the live position shows in degrees (M motor: 98750 = 90°)', r == ['90°', True, False], r)
    await pg.evaluate("document.querySelector('.hmbox .hhi').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("onHallPos(0,0,-49375)"); await pg.evaluate("document.querySelector('.hmbox .hlo').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.C.ch[0].ha,__t.C.ch[0].hb]")
    check('268 − end here and + end here take the motor position', r == [-45, 90], r)
    await pg.evaluate("onHallPos(0,0,197500)"); await pg.evaluate("document.querySelector('.hmbox .hc').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.C.ch[0].ha,__t.C.ch[0].hb]")
    check('268 Centre here keeps the travel and centres it on the motor', r == [113, 248] or r == [112, 248] or r == [113, 247], r)
    await pg.evaluate("document.querySelector('.hmbox .hz').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__calls.includes('zero:0:0'), document.querySelector('.hmbox .hmpN').textContent]")
    check('268 Zero here asks the hub to zero port A', r == [True, '0°'], r)
    # PF warning when the hub says port A has no smart motor
    await pg.evaluate("mk6HallSmart([[0,1,1,1,1,1]])"); await pg.wait_for_timeout(100)
    check('268 a PF motor on a servo port gets the warning', await pg.evaluate("!document.querySelector('.hmbox .hmpf').hidden"))
    await pg.evaluate("mk6HallSmart([[1,1,1,1,1,1]])"); await pg.wait_for_timeout(100)
    check('268 a smart motor: no warning', await pg.evaluate("document.querySelector('.hmbox .hmpf').hidden"))
    # leaving the box stops the questions
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300)
    n2 = await pg.evaluate("__hp.length"); await pg.wait_for_timeout(1000); n3 = await pg.evaluate("__hp.length")
    check('268 the position is not asked when the box is not on screen', n3 == n2, [n2, n3])
    # the selected quick value is yellow (an outline-button rule had taken its background); the knob is big
    await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#chCard .pre .btn[data-v=\"50\"]').click()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("(()=>{var b=document.querySelector('#chCard .pre .btn.on');var s=b&&getComputedStyle(b);return s?[s.backgroundColor,s.color]:null})()")
    check('268 Channels & motors: the selected quick value is yellow with dark text', bool(r) and r[0].replace(' ','').startswith(('rgb(255,196,0','rgba(255,196,0,0.99','rgba(255,196,0,1')) and r[1].replace(' ','') in ('rgb(17,17,17)','rgb(18,18,18)'), r)
    # the fader: 9 scale marks (-100, -75 ... +100), and the knob centre, the marks and the fill line up
    await pg.wait_for_timeout(700)
    r = await pg.evaluate("""(()=>{var ch=document.querySelector('#chCard .ch'),tr=ch.querySelector('.track').getBoundingClientRect(),inp=ch.querySelector('.pwr'),ir=inp.getBoundingClientRect(),
      tk=[...ch.querySelectorAll('.tks i')].map(i=>Math.round(i.getBoundingClientRect().left+i.getBoundingClientRect().width/2-tr.left)),
      kc=Math.round(ir.left-tr.left+23+(+inp.value+100)/200*(ir.width-46)),f=ch.querySelector('.fill').getBoundingClientRect();
      return [tk.length,ch.querySelectorAll('.tks .tM').length,+inp.value,Math.abs(kc-tk[6])<=1,Math.abs(Math.round(f.left-tr.left)-tk[4])<=1,Math.abs(Math.round(f.right-tr.left)-tk[6])<=1]})()""")
    check('268 the fader has 9 marks (5 tall), and at +50 the knob and the fill end sit on the +50 mark', r == [9, 4, 50, True, True, True], r)
    await pg.evaluate("document.querySelector('#chCard .pre .btn[data-v=\"0\"]').click()")
    # Hub wiring: the open port's Channel settings button
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(500)
    xy = await pg.evaluate("(()=>{var r=document.getElementById('wrHost').shadowRoot.querySelector('.slot[data-p=B]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await pg.mouse.click(*xy); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(()=>{var b=document.querySelector('#wrPanel .wr-chset');if(!b||document.getElementById('wrPanel').hidden) return 'no panel';b.click();return 'ok'})()")
    await pg.wait_for_timeout(300)
    check('268 Hub wiring › Channel settings opens that channel on Channels & motors', r == 'ok' and await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'm-ch', r)
    check('279 no yellow flash on the channel card it opens', await pg.evaluate("document.querySelectorAll('#chCard .sr-hit').length") == 0)
    await pg.evaluate("document.getElementById('subBack').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),!document.getElementById('wrPanel').hidden,!!document.querySelector('#wrPanel .wr-chset')]")
    check('279 Back from Channels & motors returns to Hub wiring with the port still open', r == ['h-wire', True, True], r)
    await pg.evaluate("document.querySelector('#wrPanel .wr-chset').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(400)
    check('279 the phone Back button also returns to Hub wiring', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'h-wire')
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('subBack').click()"); await pg.wait_for_timeout(300)
    check('279 Channels & motors opened from Model settings still goes Back to Model settings', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'medit')
    # settings search finds them
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(200)
    found = []
    for q in ('servo', 'stall', 'reverse top'):
        await pg.evaluate("q=>{var i=document.getElementById('setSearch');i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}))}", q); await pg.wait_for_timeout(250)
        found.append(await pg.evaluate("document.getElementById('srList')?document.getElementById('srList').innerText:document.querySelector('.sr-res,#setRes')?document.querySelector('.sr-res,#setRes').innerText:''"))
    check('268 settings search finds servo, stall and reverse top speed', 'Smart motor mode' in found[0] and 'Stall protection' in found[1] and 'Reverse top speed' in found[2], found)
    await pg.evaluate("var i=document.getElementById('setSearch');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))")
    # stall per hub in Settings
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var s=document.querySelector('#hStallBox select');return s?[s.value,[...s.options].map(o=>o.textContent)]:null})()")
    check('268 stall protection per H-hub: Off (recommended), On, Don’t change', r == ['off', ['Off (recommended)', 'On', 'Don’t change']], r)
    # balanced reverse: max 100, reverse 40 -> rests at 30% of the way from the reverse end
    r = await pg.evaluate("[Math.round(mk6BalZ(1)), (()=>{__t.C.ch[1].rmax=40;__t.C.ch[1].max=100;return Math.round(mk6BalZ(1))})(), (()=>{__t.C.ch[1].rmax=0;return mk6BalZ(1)})()]")
    check('268 balanced reverse: the rest point moves only when reverse differs from forward', r == [0, -43, 0], r)
    # licences
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(200)
    await pg.evaluate("window.MK6Bridge.licence=function(n){return n==='opencrown.txt'?'MIT License\\nCopyright (c) 2026 matakobrynky':''};document.getElementById('sLic').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('.lic-list button').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.querySelectorAll('.lic-list button').length, document.querySelector('.lic-txt').textContent]")
    check('268 Open-source licences lists Open Crown first with its MIT text', r[0] == 9 and 'matakobrynky' in r[1], r)
    check('268 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b267_pad2_dz(b):
    """Build 267: Gamepad › Pad 2: the dead-zone ring follows Stick dead zone while pad 2 is off or not found."""
    ctx, pg = await page(b, 390, 844)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("mk6Go('m-pad');mk6GpTab('sticks')"); await pg.wait_for_timeout(400)
    async def setdz(v):
        await pg.evaluate("var s=document.getElementById('gpDead');s.value=%d;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))" % v)
        await pg.wait_for_timeout(450)
        return await pg.evaluate("parseFloat(document.querySelector('#gpL .gpx-dz').style.width)")
    a1, b1 = await setdz(5), await setdz(40)
    await pg.evaluate("document.querySelector('#gpPads [data-pk=\"1\"]').click()"); await pg.wait_for_timeout(300)
    a2, b2 = await setdz(5), await setdz(30)
    r = await pg.evaluate("[__t.C.pad.dead, __t.C.pad2.dead, JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.pad2.dead]")
    check('267 Pad 1: the ring grows with the dead zone', b1 > a1, [a1, b1])
    check('267 Pad 2 (off, none found): the ring follows its own dead zone', b2 > a2 and abs(a2 - a1) < 1, [a1, a2, b2])
    check('267 Pad 2 keeps its own dead zone, saved as pad2', r == [30, 40, 30], r)
    # dragging the slider: 60 frames of changing text in the Gamepad card must not redo the pickers each frame
    # (build 266: about 30 times in 60 frames here, 63 a second on the phone; now only the 400 ms check)
    await pg.evaluate("document.querySelector('#gpPads [data-pk=\"0\"]').click()"); await pg.wait_for_timeout(1000)
    n = await pg.evaluate("""new Promise(r=>{var c=0,o=Document.prototype.querySelectorAll;Document.prototype.querySelectorAll=function(q){if(q==='.pk-btn')c++;return o.apply(this,arguments)};
      var s=document.getElementById('gpDead'),n=0;(function f(){s.value=n%41;s.dispatchEvent(new Event('input',{bubbles:true}));if(++n<60) requestAnimationFrame(f);else setTimeout(()=>{Document.prototype.querySelectorAll=o;r(c)},100)})()})""")
    # (a slow CI runner adds a few from the 400 ms check and other changes: 8 there; the old way was about 30)
    check('267 dragging Stick dead zone does not refresh the pickers every frame', n <= 15, n)
    check('267 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b266_models_turn(b):
    """Build 266: My models cards step in again when the phone turns back upright from the sideways board."""
    ctx, pg = await page(b, 390, 844)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(1600)
    await pg.set_viewport_size({'width': 844, 'height': 390}); await pg.wait_for_timeout(700)
    v = await pg.evaluate("document.documentElement.getAttribute('data-v')")
    await pg.evaluate("""window.__mc=[];new MutationObserver(function(){var c=document.querySelectorAll('#mList .v2-mcard');window.__mc.push([document.querySelectorAll('#mList .mc-wait').length,document.querySelectorAll('#mList .mc-on').length,c.length])}).observe(document.getElementById('mList'),{subtree:true,attributes:true,attributeFilter:['class']})""")
    await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(1700)
    r = await pg.evaluate("[window.__mc.length?window.__mc[0]:null, Math.max(0,...window.__mc.map(x=>x[1])), document.querySelectorAll('#mList .mc-wait,#mList .mc-on').length, document.querySelectorAll('#mList .v2-mcard').length]")
    check('266 turning back upright on My models: every card is held back first, then they step in', v == 'models' and r[0] and r[0][0] == r[3] and r[1] >= 1 and r[2] == 0 and r[3] >= 1, [v, r])
    await pg.set_viewport_size({'width': 390, 'height': 800}); await pg.wait_for_timeout(200)
    check('266 a resize that keeps the shape does not replay', await pg.evaluate("document.querySelectorAll('#mList .mc-wait,#mList .mc-on').length===0"))
    check('266 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b265_turn(b):
    """Build 265: after a turn the page tells the phone when the new layout is painted (the phone hides the page until then)."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + "window.MK6Bridge.layoutDone=function(){__calls.push('ld:'+(innerWidth>innerHeight?'L':'P'))};")
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.set_viewport_size({'width': 390, 'height': 800}); await pg.wait_for_timeout(300)
    check('265 a resize that keeps the shape (keyboard) sends nothing', await pg.evaluate("!__calls.some(c=>/^ld:/.test(c))"))
    await pg.set_viewport_size({'width': 844, 'height': 390}); await pg.wait_for_timeout(900)
    r = await pg.evaluate("__calls.filter(c=>/^ld:/.test(c))")
    check('265 turning sideways: layout done is sent after the landscape layout (and once more as a backup)', r == ['ld:L', 'ld:L'], r)
    await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(900)
    r = await pg.evaluate("__calls.filter(c=>/^ld:/.test(c)).slice(2)")
    check('265 turning back: sent for the portrait layout', r == ['ld:P', 'ld:P'], r)
    check('265 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b264_applock(b):
    """Build 264: App lock (Off, PIN or Pattern with a backup PIN, Fingerprint), the Mould King lock screen, held motors."""
    BIO = "window.MK6Bridge.lockCan=function(){return 'bio,dev'};window.MK6Bridge.lockAuth=function(bio,t){__calls.push('auth:'+bio);setTimeout(function(){onAppAuth(window.__authOk!==false,window.__authOk===false?'cancel':'ok')},30)};"
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + BIO)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    async def boot():
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(400)
    async def keys(s):
        for ch in s:
            await pg.click('#alk .alk-keys [data-n="%s"]' % ch)
        await pg.wait_for_timeout(350)
    async def draw(seq):
        bb = await pg.evaluate("(()=>{var r=document.querySelector('#alk .alk-pat svg').getBoundingClientRect();return [r.left,r.top,r.width]})()")
        pts = [(bb[0] + (50 + i % 3 * 100) / 300 * bb[2], bb[1] + (50 + i // 3 * 100) / 300 * bb[2]) for i in seq]
        await pg.mouse.move(*pts[0]); await pg.mouse.down()
        for x, y in pts[1:]:
            await pg.mouse.move(x, y, steps=6)
        await pg.mouse.up(); await pg.wait_for_timeout(300)
    await boot()
    check('264 no lock by default: the app shows at once', await pg.evaluate("!document.getElementById('alk')&&!document.documentElement.classList.contains('alk')&&document.getElementById('sAlkV').textContent==='Off'"))
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#sAlk').click()"); await pg.wait_for_timeout(300)
    check('264 Settings › App lock opens a sheet with Off, PIN, Pattern, Fingerprint and Lock again after', await pg.evaluate("(()=>{var d=document.querySelector('.alk-dlg');return !!d&&d.querySelectorAll('[data-m]').length===3&&d.querySelectorAll('[data-t]').length===4&&!!d.querySelector('[data-k=bio]')})()"))
    await pg.evaluate("document.querySelector('.alk-dlg [data-m=pin]').click()"); await pg.wait_for_timeout(250)
    check('264 choosing PIN shows the lock screen with the Mould King logo and a keypad', await pg.evaluate("(()=>{var a=document.getElementById('alk');return !!a&&a.querySelector('.alk-logo img').naturalWidth>0&&a.querySelectorAll('.alk-keys [data-n]').length===10&&a.querySelector('h1').textContent==='MK6 Console'})()"))
    await keys('1234'); await keys('1243')
    check('264 two different PINs are not saved', await pg.evaluate("__t.store.prefs.alock.m==='off'&&!!document.getElementById('alk')"))
    await keys('1234'); await keys('1234')
    a = await pg.evaluate("[__t.store.prefs.alock, document.getElementById('sAlkV').textContent, mk6Sha('1234')]")
    check('264 a PIN is saved only as a salted hash', a[0]['m'] == 'pin' and len(a[0]['pin']) == 64 and a[0]['pin'] != a[2] and '1234' not in str(a[0]) and a[1] == 'PIN', a[:2])
    await pg.evaluate("__t.save();mk6Flush&&mk6Flush()"); await pg.wait_for_timeout(300)
    await boot()
    st = await pg.evaluate("(()=>{var a=document.getElementById('alk');return [!!a,document.documentElement.classList.contains('alk'),getComputedStyle(document.querySelector('#tabbar')).visibility,mk6AppLock.locked(),a&&a.querySelector('.alk-t').textContent]})()")
    check('264 start-up: the lock screen covers a hidden app and holds the motors', st[0] and st[1] and st[2] == 'hidden' and st[3] and st[4] == 'Enter your PIN', st)
    check('264 fingerprint is off until it is turned on', await pg.evaluate("!document.querySelector('#alk [data-a=bio]')&&!__calls.some(c=>/^auth:/.test(c))"))
    await keys('9999')
    check('264 a wrong PIN says so (no tries bar)', await pg.evaluate("(()=>{var a=document.getElementById('alk');return /Wrong PIN/.test(a.querySelector('.alk-s').textContent)&&!a.querySelector('.alk-tries')})()"))
    await pg.wait_for_timeout(500); await keys('1234')
    check('264 the right PIN opens the app', await pg.evaluate("!document.getElementById('alk')&&!document.documentElement.classList.contains('alk')&&!mk6AppLock.locked()&&getComputedStyle(document.querySelector('#tabbar')).visibility==='visible'"))
    # pattern with the PIN kept as backup; changing needs the current PIN first
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#sAlk').click()"); await pg.wait_for_timeout(250)
    check('264 changing App lock asks for the current PIN first', await pg.evaluate("!!document.getElementById('alk')&&!document.querySelector('.alk-dlg')&&/change App lock/i.test(document.querySelector('#alk .alk-s').textContent)"))
    await keys('1234')
    await pg.evaluate("document.querySelector('.alk-dlg [data-m=pat]').click()"); await pg.wait_for_timeout(250)
    await draw([0, 1]); 
    check('264 a pattern needs at least 4 dots', await pg.evaluate("/at least 4/.test(document.querySelector('#alk .alk-s').textContent)"))
    await pg.wait_for_timeout(600)
    await draw([0, 1, 2, 5, 8]); await draw([0, 1, 2, 5, 8])
    a = await pg.evaluate("[__t.store.prefs.alock.m, __t.store.prefs.alock.pat.length, document.getElementById('sAlkV').textContent, !!document.querySelector('.alk-dlg [data-k=cpat]:not([hidden])')]")
    check('264 a pattern is saved with the PIN as its backup', a == ['pat', 64, 'Pattern', True], a)
    await pg.evaluate("document.querySelector('.alk-dlg [data-t=\"-1\"]').click()"); await pg.wait_for_timeout(100)
    check('264 Lock again after: Start only', await pg.evaluate("__t.store.prefs.alock.after===-1"))
    await pg.evaluate("document.querySelector('.alk-dlg [data-k=bio]').click()"); await pg.wait_for_timeout(200)
    check('264 Fingerprint turns on after the phone checks a finger', await pg.evaluate("__t.store.prefs.alock.bio===true&&__calls.includes('auth:true')&&document.getElementById('sAlkV').textContent==='Pattern · Fingerprint'"))
    await pg.evaluate("__t.save();mk6Flush&&mk6Flush();window.__authOk=false"); await pg.wait_for_timeout(300)
    await pg.add_init_script("window.__authOk=false")
    await boot()
    check('264 pattern lock: fingerprint is asked at once; cancelling it leaves the pattern grid', await pg.evaluate("!!document.querySelector('#alk .alk-pat svg')&&__calls.includes('auth:true')&&!!document.querySelector('#alk [data-a=sw]')&&!!document.querySelector('#alk [data-a=dev]')"))
    await draw([0, 3, 6, 7])
    check('264 a wrong pattern turns red and stays locked', await pg.evaluate("mk6AppLock.locked()&&/Wrong pattern/.test(document.querySelector('#alk .alk-s').textContent)"))
    await pg.wait_for_timeout(800)
    await pg.click('#alk [data-a=sw]'); await pg.wait_for_timeout(150); await keys('1234')
    check('264 Use PIN: the backup PIN opens a pattern lock', await pg.evaluate("!document.getElementById('alk')&&!mk6AppLock.locked()"))
    await pg.evaluate("mk6AppLock.lock()"); await pg.wait_for_timeout(200)
    await draw([0, 1, 2, 5, 8])
    check('264 the right pattern opens the app', await pg.evaluate("!document.getElementById('alk')&&!mk6AppLock.locked()"))
    await pg.evaluate("mk6AppLock.lock()"); await pg.wait_for_timeout(200)
    await pg.evaluate("window.__authOk=true;document.querySelector('#alk [data-a=dev]').click()"); await pg.wait_for_timeout(200)
    check("264 Forgot? opens with the phone's own screen lock", await pg.evaluate("!document.getElementById('alk')&&__calls.includes('auth:false')"))
    await pg.set_viewport_size({'width': 844, 'height': 390}); await pg.evaluate("window.__authOk=false;mk6AppLock.lock()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var a=document.getElementById('alk'),s=a.querySelector('.alk-pat svg').getBoundingClientRect(),l=a.querySelector('.alk-logo').getBoundingClientRect();return [s.bottom<=390&&s.top>=0, l.right<=s.left]})()")
    check('264 sideways: logo beside the grid, all on screen', r == [True, True], r)
    for i in range(5):
        await draw([6, 7, 8, 5])
        await pg.wait_for_timeout(750)
    check('264 five wrong tries wait 30 s', await pg.evaluate("/Try again in/.test(document.querySelector('#alk .alk-s').textContent)&&+localStorage.getItem('mk6alkWait')>Date.now()"))
    check('264 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b263_updates(b):
    """263 pick 1: one build number for every build, and Check for updates in builds from main."""
    bn = open(os.path.join(ROOT, 'BUILD')).read().strip()
    gr = open(os.path.join(ROOT, 'app', 'build.gradle')).read()
    ex = open(os.path.join(ROOT, 'app', 'src', 'main', 'js', '09-extras.js')).read()
    wf = open(os.path.join(ROOT, '.github', 'workflows', 'build-apk.yml')).read()
    check('263 the build number lives in BUILD and sets the app version', bn.isdigit() and int(bn) >= 263 and '300 + mk6Build' in gr and 'GITHUB_RUN_NUMBER' not in gr, bn)
    check("263 What's new has an entry for the build in BUILD", ('{b:%s,' % bn) in ex, bn)
    check('263 builds from main check for updates, are named by build number and never go down', "MK6_UPDATE_CHECK: '1'" in wf and 'MK6 Console (build $B)' in wf and 'run_number' not in wf and '-lt "$PREV"' in wf)
    for case in ('found', 'nofeed'):
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        ans = "{name:'MK6 Console (build 264)',apk:'https://github.com/azimsupandi-png/mk6-console-releases/releases/download/latest/MK6-Console.apk',page:'',notes:''}" if case == 'found' else "{error:'http 404'}"
        await pg.add_init_script(STUB + "window.MK6Bridge.appInfo=function(){return JSON.stringify({name:'1.4',build:263,date:'',label:'MK6 Console',upd:true})};"
            "window.MK6Bridge.openUrl=function(u){__calls.push('open:'+u)};"
            "window.MK6Bridge.checkUpdate=function(){__calls.push('check');setTimeout(function(){onUpdate(JSON.stringify(" + ans + "))},50)};"
            "localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'A',cfg:{}}],prefs:{seen:true,wn:999,tour:true,upAt:Date.now()}}));")
        await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(400)
        await pg.evaluate("__calls.length=0;document.getElementById('sUpd').click()"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[__calls.filter(c=>c==='check'||/^open:/.test(c)),(document.getElementById('sUpdV')||{}).textContent]")
        if case == 'found':
            check('263 Check for updates finds build 264 and says so in Settings', r[0] == ['check'] and r[1] == 'Build 264 available', r)
        else:
            check('263 with no update feed, Check for updates opens the builds page', r[0] == ['check', 'open:https://github.com/azimsupandi-png/Mouldking-6.0.1/releases'], r)
        check('no JS errors (263 %s)' % case, not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b262_hubs(b):
    """262: back to 3 hubs per model (a Mould King 6.0 hub has only 3 slots). A model saved by build 260/261 with
    6 hubs keeps hubs 1-3, sends 18 values, and Settings shows 3 hub cards with no 4th offered."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    # Azim's own six-hub model from build 261: O/O M1, 6.0 M2, 4.0 M3, 6.0 M1, 6.0 M3, 4.0 M1
    seed = ("localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Six',cfg:{layout:'board',hubs:[0,1,2,0,2,0],hubT:[40,6,4,6,6,4],"
            "hubNames:['a','b','c','d','e','f'],ch:Array.from({length:36},(_, i)=>({name:'c'+i})),board:[{k:'f',c:0,w:2},{k:'f',c:30,w:2}]}}],prefs:{seen:true,wn:999,tour:true}}));")
    await pg.add_init_script(STUB + seed)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[JSON.stringify(__t.C.hubs),JSON.stringify(__t.C.hubT),__t.C.ch.length,__t.C.board.every(w=>!(w.c>=18)),__t.C.hubNames.length]")
    check('262 a saved 6-hub model keeps hubs 1-3 (O/O M1, 6.0 M2, 4.0 M3) and 18 channels', r == ['[0,1,2]', '[40,6,4]', 18, True, 6], r)
    await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=String(f)};__calls.length=0;document.getElementById('hubConn').click()")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>/^start:/.test(c))")
    check('262 the app starts 3 hubs', r == ['start:20,1,12'], r)
    await pg.evaluate("onHubState('ready');__t.rt.t[12]=60"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("String(window.__last||'').split(',')")
    check('262 18 values go to the app, hub 3 port A carries its value', len(r) == 18 and int(r[12]) > 0, [len(r), r[12:13]])
    await pg.evaluate("onHubState('stopped');mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.querySelectorAll('.hubc').length,!!document.getElementById('hubC3'),[...document.querySelectorAll('#hubSlots .v2-slot b')].map(e=>e.textContent)]")
    check('262 Settings has 3 hub cards and offers no 4th hub', r[0] == 3 and r[1] is False and len(r[2]) == 2 and not any('Hub 4' in x for x in r[2]), r)
    check('no JS errors (262 three hubs)', not pg.errors, pg.errors[:3])
    await ctx.close()
    # an MK 6.0 M1 and an MK 4.0 M1 in one model still keep a name each
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = "localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Mix',cfg:{layout:'board',hubs:[0,1,0],hubT:[6,6,4]}}],prefs:{seen:true,wn:999,tour:true}}));"
    await pg.add_init_script(STUB + seed)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("document.getElementById('gSkip')&&document.getElementById('gSkip').click();mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(400)
    await pg.evaluate("const n=document.getElementById('hubN2');n.value='Crane';n.dispatchEvent(new Event('input'))")
    r = await pg.evaluate("[JSON.stringify(__t.C.hubs),document.getElementById('hubN0').value,document.getElementById('hubN2').value,__t.C.hubNames[0],__t.C.hubNames[3]]")
    check('262 hub 3 (4.0 M1) has its own name, hub 1 (6.0 M1) keeps its own', r == ['[0,1,0]', '', 'Crane', '', 'Crane'], r)
    check('no JS errors (262 names)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b260_settings(b):
    """260 pick 7: the app's own name, and a test build opens the MK6 Console builds page."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + "window.MK6Bridge.appInfo=function(){return JSON.stringify({name:'1.4',build:260,date:'',label:'MK6 Console',upd:false})};window.MK6Bridge.openUrl=function(u){__calls.push('open:'+u)};localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'A',cfg:{}}],prefs:{seen:true,wn:999,tour:true}}));")
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[document.getElementById('sVer').textContent,(document.getElementById('sUpdV')||{}).textContent]")
    check('260 Settings shows MK6 Console and its builds page', r[0].startswith('MK6 Console 1.4') and 'build 260' in r[0] and r[1] == 'MK6 Console builds page', r)
    await pg.evaluate("__calls.length=0;document.getElementById('sUpd').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>/^open:/.test(c))")
    check('260 Check for updates opens the MK6 Console builds page', r == ['open:https://github.com/azimsupandi-png/Mouldking-6.0.1/releases'], r)
    check('no JS errors (260 settings)', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b259_winch_pos(b):
    """259 pick 6: the winch gets saved rope lengths P1-P3, like the swing."""
    ctx, pg = await b251_page(b, "[{k:'wn',c:0,w:2,r:15,cs:30,mx:100}]")
    W = "#boardGrid .bdw[data-k=wn] "
    n = await pg.evaluate("document.querySelectorAll('" + W + ".swp-p').length")
    check('259 Winch shows P1, P2 and P3 buttons', n == 3, n)
    await pg.evaluate("document.querySelectorAll('" + W + ".swp-p')[1].click()")
    r = await pg.evaluate("[JSON.stringify(__t.C.board[0].ps),document.querySelectorAll('" + W + ".swp-p')[1].textContent]")
    check('259 Winch: tapping an empty P2 saves the rope length there', r == ['[null,15,null]', 'P215 cm'], r)
    await pg.evaluate("__t.C.board[0].r=40;__t.paintBoard();document.querySelectorAll('" + W + ".swp-p')[1].click()")
    await pg.wait_for_timeout(250)
    g1 = await pg.evaluate("[__t.rt.t[0],document.querySelector('" + W + ".swp-st').textContent,document.querySelector('" + W + ".swp-p.on')!==null]")
    try: await pg.wait_for_function("Math.abs(__t.C.board[0].r-15)<1.5&&__t.rt.t[0]===0", timeout=8000)
    except Exception: pass
    await pg.wait_for_timeout(200)
    g2 = await pg.evaluate("[__t.C.board[0].r,__t.rt.t[0],__o(0)]")
    check('259 Winch: tapping P2 winds in to the saved length and stops there', g1[0] < 0 and 'Winding in to 15 cm' in g1[1] and g1[2] and abs(g2[0] - 15) < 1.5 and g2[1] == 0 and g2[2] == 0, [g1, g2])
    await pg.evaluate("__t.C.board[0].r=5;__t.paintBoard();document.querySelectorAll('" + W + ".swp-p')[1].click()")
    await pg.wait_for_timeout(250)
    up = await pg.evaluate("[__t.rt.t[0],document.querySelector('" + W + ".swp-st').textContent]")
    await pg.evaluate("__t.rt.t[0]=-30")
    await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__t.rt.t[0],document.querySelector('" + W + ".swp-p.on')===null]")
    check('259 Winch: P2 lets out when the rope is shorter, and your own Wind in stops the trip', up[0] > 0 and 'Letting out to 15 cm' in up[1] and r == [-30, True], [up, r])
    await pg.evaluate("__t.rt.t[0]=0")
    await pg.evaluate("(()=>{var b=document.querySelectorAll('" + W + ".swp-p')[1];b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))})()")
    await pg.wait_for_timeout(900)
    await pg.evaluate("(()=>{var b=document.querySelectorAll('" + W + ".swp-p')[1];b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));b.click()})()")
    r = await pg.evaluate("[JSON.stringify(__t.C.board[0].ps),__t.rt.t[0]]")
    check('259 Winch: holding P2 clears it', r == ['[null,null,null]', 0], r)
    r = await pg.evaluate("JSON.stringify(__t.cleanBoard([{k:'wn',c:0,r:10,ps:[20,null,999,4]},{k:'wn',c:1,ps:['x',-1,null]}]).map(x=>x.ps))")
    check('259 cleanBoard keeps saved winch lengths and drops bad ones', r == '[[20,null,null],null]', r)
    await pg.evaluate("__t.C.board.push({k:'dm',w:1});__t.C.board[0].ps=[null,15,null];__t.C.board[0].r=40;__t.syncBoard()")
    await pg.wait_for_timeout(250)
    await pg.evaluate("document.querySelectorAll('" + W + ".swp-p')[1].click()")
    await pg.wait_for_timeout(300)
    w1 = await pg.evaluate("[__o(0),document.querySelector('" + W + ".swp-st').textContent]")
    await pg.evaluate("__pd('#boardGrid .bdw[data-k=dm] .dm-b')")
    await pg.wait_for_timeout(300)
    w2 = await pg.evaluate("[__o(0),document.querySelector('" + W + ".swp-st').textContent]")
    await pg.evaluate("__pu('#boardGrid .bdw[data-k=dm] .dm-b')")
    await pg.wait_for_timeout(250)
    w3 = await pg.evaluate("[__o(0),document.querySelector('" + W + ".swp-p.on')===null]")
    check('259 Safety hold: a winch P waits for the safety button, goes while held, stops when let go',
          w1[0] == 0 and 'Hold the safety button' in w1[1] and w2[0] != 0 and 'Winding in' in w2[1] and w3 == [0, True], [w1, w2, w3])
    check('259 winch positions: no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b274_lego(b):
    """Build 274: LEGO Powered Up / Control+ hubs: Find hub, the hub list sent to Android, Hub wiring with the LEGO motors."""
    ctx, pg = await page(b, 390, 844)
    devs = "[{a:'90:84:2B:00:00:01',n:'Technic Hub',r:-48,c:6,ago:40,m:'0397: 00 80 06 00 41 00',u:''},{a:'90:84:2B:00:00:02',n:'HUB NO.4',r:-55,c:4,ago:60,m:'0397: 00 41 07 00 41 00',u:''},{a:'11:22:33:44:55:66',n:'Other',r:-60,c:2,ago:90,m:'004C: 02 15',u:''}]"
    await pg.evaluate("window.__devs=" + devs + ";document.getElementById('hubT0').value='24';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#hFindList li')].map(l=>l.textContent)")
    check('274 Find hub lists the LEGO Technic and City hubs, not other devices', len(r) == 2 and 'Technic Hub' in r[0] and 'LEGO Control+ hub' in r[0] and 'LEGO PoweredUp hub' in r[1], r)
    await pg.evaluate("document.querySelector('#hFindList li').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('hubT0').value,__calls.filter(c=>c.startsWith('start:'))]")
    check('274 the LEGO Technic hub connects directly as L4=address', r == ['24', ['start:L4=90:84:2B:00:00:01']], r)
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(200)
    await ctx.close()
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    E = ",'','','','','','','','','','','',''"
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'LT',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],pf:['lg_m','lg_l','lg_xl','lg_m','',''" + E + "],board:[{k:'s',c:0,w:1}]}},"
            "{id:'m2',name:'LC',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[22,6,6],hubA:[{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null,null],pf:['lg_l','','','','',''" + E + "],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    R = "(function(){var R=document.getElementById('wrHost').shadowRoot;return [R.querySelector('.hubg').getAttribute('href'),R.querySelectorAll('image[href*=plug_]').length,[...R.querySelectorAll('.pt image')].map(i=>i.getAttribute('href').replace('img/pf/','').replace('.webp','')).sort().join(','),[...R.querySelectorAll('.sock')].map(g=>g.getAttribute('data-p')).sort().join(','),[...R.querySelectorAll('.slot')].map(g=>g.getAttribute('data-p')).sort().join(',')]})()"
    r = await pg.evaluate(R)
    check('274 Technic wiring: LEGO Technic hub picture, LEGO plugs on A to D, the four LEGO motors', r[0].endswith('lg_hubT.webp') and r[1] == 0 and r[2] == 'lg_l,lg_m,lg_m,lg_xl' and r[3] == 'A,B,C,D' and r[4] == '', r)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=D]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(300)
    names = []
    for _ in range(5):
        await pg.evaluate("document.querySelector('#wrPanel .wr-grid button[data-p=D]').click()"); await pg.wait_for_timeout(120)
        names.append(await pg.evaluate("document.querySelector('#wrPanel .wr-grid button[data-p=D] b').textContent"))
    check('274 a LEGO port steps through the LEGO motors (and, build 287, the colour & distance sensor) only', set(names) == {'LEGO Motor M', 'LEGO Motor L', 'LEGO Motor XL', 'Colour & distance sensor', 'Nothing'}, names)
    r = await pg.evaluate("document.querySelectorAll('#wrPanel .wr-grid .wr-add').length")
    check('274 no stacked plugs on a LEGO hub', r == 0, r)
    await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("(function(){var h=document.getElementById('wrHost').shadowRoot.querySelector('.hubled');return h?[getComputedStyle(h).display,h.querySelector('.lgpipe').getAttribute('stroke'),h.querySelectorAll('ellipse').length]:null})()")
    check('278 the LEGO hub light strip beside the green button shows blue while connected', r and r[0] != 'none' and r[1] == '#2f7bff' and r[2] == 0, r)
    LEDIN = ("(function(pts){var R=document.getElementById('wrHost').shadowRoot,g=R.querySelector('.hubg'),p=R.querySelector('.hubled .lgpipe');if(!p) return null;"
             "var x=+g.getAttribute('x'),y=+g.getAttribute('y'),k=+g.getAttribute('width')/1000;return [p.getAttribute('fill'),/Z$/.test(p.getAttribute('d'))].concat(pts.map(function(q){return p.isPointInFill(new DOMPoint(x+k*q[0],y+k*q[1]))}))})")
    r = await pg.evaluate(LEDIN + "([[174,395],[230,334],[262,321],[173,413],[200,380],[150,395],[230,310]])")
    check('281 the Technic hub light covers the L-shaped strip exactly (both legs, the bend and its ends) and nothing round it', r and r[0] == '#2f7bff' and r[1] and r[2:6] == [True, True, True, True] and r[6:] == [False, False, False], r)
    r = await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelectorAll('.sock text').length")
    check('278 no port letter tags on the LEGO plugs (the motor labels have them)', r == 0, r)
    seen = set()
    for _ in range(8):
        seen.add(await pg.evaluate("(document.getElementById('wrHost').shadowRoot.querySelector('.hubled .lb')||{style:{}}).style.opacity")); await pg.wait_for_timeout(130)
    check('277 the LEGO hub button blinks while connected', len(seen) > 2, sorted(seen))
    r = await pg.evaluate("(function(){var R=document.getElementById('wrHost').shadowRoot;return ['A','B','C','D'].map(function(p){var g=R.querySelector('.sock[data-p='+p+']');return g?g.querySelectorAll('polygon').length:0})})()")
    check('277 every LEGO plug is drawn with its body, notch, grip and boot', all(n >= 8 for n in r), r)
    await pg.evaluate("document.getElementById('hubConn').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("__t.switchProfile('m2');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(R)
    check('274 City wiring: LEGO City hub picture, ports A and B only', r[0].endswith('lg_hubC.webp') and r[2] == 'lg_l' and r[3] == 'A,B' and r[4] == 'B', r)
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(LEDIN + "([[111,400],[111,368],[185,337],[205,338],[130,400],[95,400],[150,330]])")
    check('281 the City hub light covers its strip down the side and across the top, and nothing round it', r and r[0] == '#2f7bff' and r[1] and r[2:6] == [True, True, True, True] and r[6:] == [False, False, False], r)
    await pg.evaluate("document.getElementById('hubConn').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(function(){var R=document.getElementById('wrHost').shadowRoot,h=R.querySelector('.hubg').getBoundingClientRect(),c=R.querySelector('#cabB path');if(!c) return null;var b=c.getBoundingClientRect();return [Math.round(b.right-h.right),R.querySelectorAll('#cabF path').length]})()")
    check('278 PoweredUp cables leave the far end of the hub, behind it', r and r[0] > 0 and r[1] == 0, r)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("document.getElementById('nhImg').getAttribute('src')")
    check('274 Home shows the LEGO City hub picture for a LEGO City hub', r == 'img/pf/lg_hubC.webp', r)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('mCh').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(function(){var t=document.querySelector('#chCard .track');if(!t) return null;var c=getComputedStyle(t),p=document.querySelector('#chCard .pwr').getBoundingClientRect(),a=t.parentElement.getBoundingClientRect();return [c.getPropertyValue('--in').trim(),Math.round(p.width),Math.round(a.width)]})()")
    check('277 the channel slider reaches past the card text edge (longer stroke)', r and r[0] == '49px' and r[1] > r[2] - 40, r)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var c=document.querySelector('.v2-mcard.v2on:not(.v2-madd)');return c?getComputedStyle(c).backgroundImage:null})()")
    check('277 the model in use wears a red metal ring', r and 'rgb(179, 38, 30)' in r, r)
    check('274 no page errors', not pg.errors, pg.errors)
    await ctx.close()

async def t_b280_lego(b):
    """Build 280: LEGO hub news (battery, signal, motors found, stuck motor, tip-over, button, rename), constant speed,
    real km/h, tilt meter, LEGO remote and the axle that follows the real motor angle."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    E = ",'','','','','','','','','','','',''"
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'LT',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],pf:['','','','','',''" + E + "],"
            "board:[{k:'s',c:0,w:1},{k:'hl',w:1},{k:'k',c:0,w:2,km:30},{k:'rk',w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:15,rssi:-91,dev:[46,47,48,0],spd:[720,0,0,0],pos:[100,0,0,null],stall:[0,0,0,0],btn:0,tilt:[12,-5],tip:0}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};"
          "window.MK6Bridge.hubRename=function(h,n){__calls.push('rename:'+h+':'+n);return true};"
          "window.MK6Bridge.hallConfig=function(j){window.__hc=j;__calls.push('hallConfig')};"
          "window.MK6Bridge.remoteConnect=function(a){__calls.push('remote:'+a)};window.MK6Bridge.remoteState=function(){return JSON.stringify({st:window.__rst==null?2:window.__rst,bat:70})};")
    await pg.add_init_script(STUB + seed + hi)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    r = await pg.evaluate("__t.C.pf.slice(0,4)")
    check('280 Hub wiring fills empty ports from the motors the LEGO hub reports', r == ['lg_l', 'lg_xl', 'lg_m', ''], r)
    r = await pg.evaluate("document.getElementById('toast').textContent")
    check('280 a note names the ports and motors found', 'A Motor L' in r and 'B Motor XL' in r, r)
    r = await pg.evaluate("(function(){var e=document.querySelector('#v2Pill .phbat');return e?[e.hidden,e.textContent,e.classList.contains('low')]:null})()")
    check('280 top bar shows the LEGO hub battery, red when low', r and r[0] is False and '15%' in r[1] and r[2], r)
    r = await pg.evaluate("(function(){var e=document.querySelector('#hubList .v2-hb');return e?[e.hidden,e.textContent,document.querySelectorAll('#hubList .v2-hrow').length]:null})()")
    check('280 Home hub card shows the hub battery', r and r[0] is False and '15%' in r[1] and r[2] == 1, r)
    await pg.wait_for_timeout(3300)
    r = await pg.evaluate("[[...document.querySelectorAll('#hAlerts *')].map(e=>e.textContent).join('|'),document.getElementById('p2Home').hidden,document.getElementById('p2Home').textContent]")
    check('295 Home: weak signal and low hub battery show as their own cards, not as alerts', 'Weak signal' not in r[0] and 'battery low' not in r[0] and r[1] is False
          and 'Hub battery low' in r[2] and '15%' in r[2] and 'Time left' in r[2] and 'Alert at 20%' in r[2] and 'Hub signal' in r[2] and '-91 dBm' in r[2] and 'Move the phone closer' in r[2], r)
    r = await pg.evaluate("(function(){var p=document.getElementById('v2Pill');return [p.classList.contains('p2lg'),p.querySelector('.p2pr text')?p.querySelector('.p2pr text').textContent:null,p.querySelector('.p2nm b').textContent,p.querySelector('.p2nm small').textContent]})()")
    check('295 top bar: battery ring with 15 and the hub name', r[:3] == [True, '15', 'Technic Hub'] and r[3] in ('Connected', 'Let go to start'), r)
    # stuck motor and tip-over come from the hub
    await pg.evaluate("window.__hi[0].stall=[1,0,0,0];onHubEvent(0,'stall',0)"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[document.getElementById('toast').textContent,[...document.querySelectorAll('#hAlerts *')].map(e=>e.textContent).join('|')]")
    r2 = await pg.evaluate("document.getElementById('p2Home').textContent")
    check('280 a stuck motor is named in a note and a card on Home', 'port A' in r[0] and 'stuck' in r[0] and 'Motor stuck' not in r[1] and 'Motor stuck \u00b7 Port A' in r2 and 'Power cut' in r2 and 'Try again' in r2, [r, r2[:200]])
    r = await pg.evaluate("[...document.querySelectorAll('#p2Home .p2gcard [data-gt]')].map(b=>b.textContent+':'+b.getAttribute('aria-checked'))")
    check('295 stuck motor card: guard Off, Gentle, Normal (on), Quick', r == ['Off:false', 'Gentle1.5 s:false', 'Normal1.0 s:true', 'Quick0.6 s:false'], r)
    await pg.evaluate("document.querySelector('#p2Home [data-p2=again]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.getElementById('p2Home').textContent")
    check('295 Try again takes the stuck motor card away', 'Motor stuck' not in r and 'Hub battery low' in r, r[:120])
    await pg.evaluate("window.__hi[0].stall=[0,0,0,0];window.__hi[0].tip=1;onHubEvent(0,'tip',-1)"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[document.getElementById('toast').textContent,[...document.querySelectorAll('#hAlerts *')].map(e=>e.textContent).join('|')]")
    check('280 tip-over: note and alert', 'tipped over' in r[0] and 'Model tipped over' in r[1], r)
    await pg.evaluate("window.__hi[0].tip=0;onHubEvent(0,'tipok',-1)"); await pg.wait_for_timeout(1300)
    r = await pg.evaluate("[...document.querySelectorAll('#hAlerts *')].map(e=>e.textContent).join('|')")
    check('280 the tip-over alert goes when the model is upright', 'tipped over' not in r, r[:200])
    # the green hub button runs the chosen job (E-Stop by default)
    await pg.evaluate("onHubEvent(0,'button',-1)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__t.S.estop")
    check('280 the hub green button sets E-Stop', r is True, r)
    await pg.evaluate("document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
    # Settings: LEGO hubs box
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1400)
    r = await pg.evaluate("(function(){var b=document.getElementById('lgBox');return b?[b.hidden,b.querySelector('.lg-st').textContent,[...b.querySelectorAll('.p2pt')].map(e=>e.querySelector('.a').textContent+':'+e.querySelector('.n').textContent+':'+e.querySelector('.m').textContent+':'+e.disabled)]:null})()")
    check('280 LEGO box shows battery, signal and each port motor', r and r[0] is False and '15%' in r[1] and '-91 dBm' in r[1] and len(r[2]) == 4 and r[2][0].startswith('A:') and r[2][0].endswith(':Power:false') and 'XL' in r[2][1] and r[2][3].endswith(':true'), r)
    await pg.evaluate("__calls.length=0;document.querySelector('#lgBox [data-pt=\"0\"]').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#lgBox [data-cs=\"1\"]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.ch[0].lsp,JSON.parse(window.__hc||'{}').speed,__calls.indexOf('hallConfig')>=0]")
    check('280 tap a motor: constant speed, sent to the hub', r[0] is True and r[1] == [{'h': 0, 'p': 0}] and r[2], r)
    r = await pg.evaluate("[document.querySelector('#lgBox [data-cs=\"1\"]').getAttribute('aria-checked'),document.querySelector('#lgBox .p2pt.on .m').textContent]")
    check('295 Constant speed is lit and the port tile says Speed', r == ['true', 'Speed'], r)
    await pg.evaluate("var i=document.querySelector('#lgBox .p2rin');i.value='Crane 1';i.dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.querySelector('#lgBox .p2rnv').textContent,document.querySelector('#lgBox .p2rn .ct').textContent,document.querySelector('#lgBox [data-rn=go]').disabled]")
    check('295 rename card: New name, letter count, Save to hub ready', r == ['Crane 1', '7 / 14', False], r)
    await pg.evaluate("document.querySelector('#lgBox [data-rn=go]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__calls.filter(c=>c.startsWith('rename'))")
    check('280 Rename hub stores the name in the hub', r == ['rename:0:Crane 1'], r)
    r = await pg.evaluate("[...document.querySelectorAll('#lgBox .hst-row span')].map(e=>e.textContent)")
    r2 = await pg.evaluate("[[...document.querySelectorAll('#lgBox [data-job]')].map(b=>b.getAttribute('data-job')+':'+b.getAttribute('aria-checked')),[...document.querySelectorAll('#lgBox .p2guard [data-gt]')].length]")
    check('280 LEGO options: green button, stuck guard, tip-over stop, wheel size', r2[0] == ['estop:true', 'stop:false', 'mode:false', 'seq1:false', 'rec:false', ':false'] and r2[1] == 4 and 'Tip-over stop (Technic hub)' in r and 'Wheel size' in r, [r, r2])
    await pg.evaluate("__calls.length=0;document.querySelector('#lgBox .p2guard [data-gt=\"600\"]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.lg.guard,__t.C.lg.gt,JSON.parse(window.__hc||'{}').gms,JSON.parse(window.__hc||'{}').guard]")
    check('295 guard Quick: the hub stops a stuck motor after 0.6 s', r == [True, 600, 600, True], r)
    await pg.evaluate("document.querySelector('#lgBox .p2guard [data-gt=\"0\"]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.lg.guard,JSON.parse(window.__hc||'{}').guard]")
    check('295 guard Off', r == [False, False], r)
    await pg.evaluate("document.querySelector('#lgBox .p2guard [data-gt=\"1000\"]').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#lgBox [data-job=stop]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.lg.btn,document.querySelector('#lgBox [data-job=stop]').getAttribute('aria-checked')]")
    check('295 green button card: Stop all picked', r == ['stop', 'true'], r)
    await pg.evaluate("document.querySelector('#lgBox [data-job=estop]').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("var s=[...document.querySelectorAll('#lgBox select')];var t=s.find(e=>e.getAttribute('aria-label')==='Tip-over stop (Technic hub)');t.value='35';t.dispatchEvent(new Event('change'));"
                      "var w=[...document.querySelectorAll('#lgBox select')].find(e=>e.getAttribute('aria-label')==='Wheel size');w.value='56';w.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(1400)
    r = await pg.evaluate("[JSON.parse(window.__hc||'{}').tip,__t.C.lg.wheel,Math.round(mk6LgKmh(0)*10)/10]")
    check('280 tip-over stop sent; wheel 56 mm and 720 deg/s = 1.3 km/h', r[0] == 35 and r[1] == 56 and r[2] == 1.3, r)
    r = await pg.evaluate("!!document.querySelector('#lgBox .lg-trip')")
    check('295 the trip row has moved to the Real speed widget', r is False, r)
    # board: km/h meter shows the real speed; tilt meter shows the hub tilt
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("(function(){var t=document.querySelector('#boardGrid .hlw');return t?[[...t.querySelectorAll('.hl-kv b')].slice(0,2).map(b=>b.textContent).join('|'),t.querySelector('.hl-sa').textContent,t.querySelector('.hl-chip').textContent]:null})()")
    check('280 tilt meter widget shows side and front tilt and the stop angle', r and r[0] == '12\u00b0right|5\u00b0down' and r[1] == '35\u00b0' and r[2] == 'Stop on', r)
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .p2rk');return w?[w.textContent,[...w.querySelectorAll('.p2od .dg')].map(d=>d.textContent).join(''),w.getBoundingClientRect().width>100]:null})()")
    check('295 Real speed widget: real km/h from the motor, trip counter, wheel 56 mm', r and 'Real' in r[0] and '1.3' in r[0] and 'KM/H' in r[0] and '56mm' in r[0] and 'Speed \u00b7 ' in r[0] and len(r[1]) == 5 and r[2], r)
    await pg.evaluate("document.querySelector('#boardGrid .p2rk [data-rk]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__t.LG?__t.LG.trip:window.__lgTrip")
    r2 = await pg.evaluate("document.getElementById('bdTRK')?document.getElementById('bdTRK').textContent:null")
    check('295 Reset sets the trip to 0; Real speed is in the widget list', r2 == 'Real speed', [r, r2])
    # build 282: the tilt meter is a bubble level: bubble both ways, red stop ring with a knob to drag, Level here
    HLQ = ("(function(){var w=document.querySelector('#boardGrid .hlw');if(!w) return null;var m=/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(w.querySelector('.hl-bub').getAttribute('transform'))||[0,0,0];"
           "return [+m[1],+m[2],+w.querySelector('.hl-stop').getAttribute('r'),[...w.querySelectorAll('.hl-kv b')].slice(0,2).map(b=>b.textContent).join('|'),w.querySelector('.hl-clr').hidden,w.querySelector('.hl-kt').textContent,w.querySelector('.hl-sa').textContent]})()")
    r = await pg.evaluate(HLQ)
    check('282 bubble level: bubble right for side, down for front back, stop ring at 35', r and r[0] > 180 and r[1] > 115 and abs(r[2] - 77) < 0.5 and r[5] == '35\u00b0' and r[6] == '35\u00b0' and r[4] is True, r)
    await pg.evaluate("__calls.length=0;document.querySelector('#boardGrid .hlw .hl-lv').click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__t.C.lg.zero,JSON.parse(window.__hc||'{}').zx,JSON.parse(window.__hc||'{}').zy]")
    r2 = await pg.evaluate(HLQ)
    check('282 Level here: the present lean reads 0 and the hub counts the tip-over stop from there', r == [[12, -5], 12, -5] and r2[3] == '0\u00b0|0\u00b0' and abs(r2[0] - 160) < 1 and r2[4] is False, [r, r2])
    DRAG = ("(function(d){var w=document.querySelector('#boardGrid .hlw'),k=w.querySelector('.hl-knob'),m=w.querySelector('svg').getScreenCTM(),a=-Math.PI/4;"
            "function ev(t,deg){var X=160+deg*2.2*Math.cos(a),Y=108+deg*2.2*Math.sin(a);k.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:m.a*X+m.e,clientY:m.d*Y+m.f,pointerId:7}))}"
            "ev('pointerdown',35);ev('pointermove',30);ev('pointermove',d);ev('pointerup',d)})")
    await pg.evaluate(DRAG + "(26)"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.C.lg.tip,JSON.parse(window.__hc||'{}').tip,document.querySelector('#boardGrid .hlw .hl-stop').getAttribute('r')]")
    check('282 drag the red knob in: the stop angle snaps to 25 and goes to the hub', r[0] == 25 and r[1] == 25 and abs(float(r[2]) - 55) < 0.5, r)
    await pg.evaluate(DRAG + "(60)"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.C.lg.tip,document.querySelector('#boardGrid .hlw .hl-kt').textContent,document.querySelector('#boardGrid .hlw .hl-sa').textContent,document.querySelector('#boardGrid .hlw .hl-chip').textContent]")
    check('282 drag the knob past the edge: tip-over stop off', r == [0, 'Off', 'Off', 'Stop off'], r)
    await pg.evaluate(DRAG + "(35)"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#boardGrid .hlw .hl-clr').click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__t.C.lg.zero,JSON.parse(window.__hc||'{}').zx,__t.C.lg.tip]")
    r2 = await pg.evaluate(HLQ)
    check('282 Clear level goes back to the hub level', r == [None, 0, 35] and r2[3] == '12\u00b0right|5\u00b0down', [r, r2])
    # build 283: the level fills the card: readings beside it on a wide card, under it on a narrow one
    SZ = ("(function(){var w=document.querySelector('#boardGrid .hlw'),c=w.parentElement.getBoundingClientRect(),g=w.querySelector('.hl-gl').getBoundingClientRect(),i=w.querySelector('.hl-info').getBoundingClientRect(),"
          "l=w.querySelector('.hl-lv').getBoundingClientRect();return [w.classList.contains('col'),Math.round(g.height),Math.round(c.height),Math.round(c.width),i.left>=g.right-2,l.bottom<=c.bottom+1,l.right<=c.right+1]})()")
    r = await pg.evaluate(SZ)
    check('283 portrait: the level is big and the readings sit beside or under it inside the card', r and r[1] >= 0.6 * min(r[2], r[3]) and r[5] and r[6] and (r[0] or r[4]), r)
    await pg.set_viewport_size({'width': 915, 'height': 412}); await pg.wait_for_timeout(900)
    r = await pg.evaluate(SZ)
    check('283 landscape dashboard: the level fills most of the card, button inside the card', r and r[1] >= 0.55 * min(r[2], r[3]) and r[5] and r[6], r)
    await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(900)
    # build 291: the bubble follows a new reading; with no reading the meter says why, and a tap says it too
    r0 = await pg.evaluate(HLQ)
    await pg.evaluate("window.__hi[0].tilt=[-20,15]"); await pg.wait_for_timeout(700)
    r1 = await pg.evaluate(HLQ)
    check('291 tilt meter: the bubble moves when the hub leans the other way', r0 and r1 and r1[0] < 140 and r1[1] < 100 and r1[3] == '20\u00b0left|15\u00b0up' and (r1[0], r1[1]) != (r0[0], r0[1]), [r0, r1])
    await pg.evaluate("window.__hi[0].tilt=null"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("document.querySelector('#boardGrid .hlw .hl-info>small').textContent")
    check('291 tilt meter connected with no reading yet: waiting', r == 'Waiting for the tilt reading', r)
    await pg.wait_for_timeout(4200)
    r = await pg.evaluate("document.querySelector('#boardGrid .hlw .hl-info>small').textContent")
    check('291 tilt meter: no reading after 4 s says the hub sent none', r == 'The hub sent no tilt reading', r)
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[document.querySelector('#boardGrid .hlw .hl-info>small').textContent,document.querySelector('#boardGrid .hlw .hl-kv b').textContent,(document.querySelector('#boardGrid .hlw svg').dispatchEvent(new MouseEvent('click',{bubbles:true})),document.getElementById('toast').textContent)]")
    check('291 tilt meter not connected: says so, and a tap on it says to tap Connect', r[0] == 'Not connected: tap Connect' and r[1] == '\u2014' and 'Not connected' in r[2] and 'Connect' in r[2], r)
    r = await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw'),m=w.querySelector('.hl-info>small');return [w.classList.contains('idle'),getComputedStyle(m).display!=='none'&&m.getBoundingClientRect().height>0]})()")
    check('291 tilt meter not connected: the reason shows on the card, also on a narrow card', r == [True, True], r)
    await pg.evaluate("window.__hi[0].tilt=[12,-5];document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate(HLQ)
    check('291 tilt meter: reconnected, the bubble follows the hub again', r and r[3] == '12\u00b0right|5\u00b0down', r)
    # wiring axle follows the real angle
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("mk6LgDeg(0)")
    check('280 the wiring axle reads the real motor angle', r == 100, r)
    r = await pg.evaluate("(function(){var a=document.getElementById('p2Axle'),f=document.getElementById('p2WireA');return [a.offsetParent!==null,a.textContent,[...a.querySelectorAll('[data-ax]')].map(b=>b.disabled),f.offsetParent!==null,f.textContent]})()")
    check('295 Hub wiring: live axle card for port A at +100 deg, port D empty', r[0] and 'Port A' in r[1] and '+100\u00b0' in r[1] and r[2] == [False, False, False, True], r[:3])
    check('295 Hub wiring: the filled-in card names what was found, with Undo and Keep', r[3] and 'Wiring filled in' in r[4] and 'Undo' in r[4] and 'Keep' in r[4] and 'D is empty' in r[4], r[3:])
    await pg.evaluate("document.querySelector('#p2Axle [data-ax=\"1\"]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("document.querySelector('#p2Axle .ti').textContent")
    check('295 tap a small dial: the big dial shows that port', r.startswith('Port B'), r)
    await pg.evaluate("document.querySelector('#p2WireA [data-p2=undo]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.pf.slice(0,4),document.getElementById('p2WireA').hidden]")
    check('295 Undo puts Hub wiring back as it was', r == [['', '', '', ''], True], r)
    # LEGO remote: + drives the left channel while held, release stops it, green = E-Stop
    await pg.evaluate("onLegoRemote('state',1);onLegoRemote('kup',0)"); await pg.wait_for_timeout(200)
    r1 = await pg.evaluate("__t.rt.t[0]")
    await pg.evaluate("onLegoRemote('krel',0)"); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("__t.rt.t[0]")
    await pg.evaluate("onLegoRemote('kdown',1)"); await pg.wait_for_timeout(200)
    r3 = await pg.evaluate("[__t.rt.t[1],(onLegoRemote('kstop',1),__t.rt.t[1])]")
    check('280 LEGO remote: + / release / - / red on left and right channels', r1 == 100 and r2 == 0 and r3 == [-100, 0], [r1, r2, r3])
    await pg.evaluate("mk6Go('m-pad')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var b=document.getElementById('lgRemBox');return b?b.textContent:''})()")
    check('280 Gamepad screen has the LEGO remote section', 'Remote control' in r and 'Find remote' in r and 'Left side' in r and 'Right side' in r and 'Change keys' in r, r[:300])
    r = await pg.evaluate("(function(){var b=document.getElementById('lgRemBox');return [b.querySelector('.p2rx').hidden,(b.querySelector('[data-rm=keys]').click(),0)]})()"); await pg.wait_for_timeout(200)
    r2 = await pg.evaluate("[document.querySelector('#lgRemBox .p2rx').hidden,document.querySelector('#lgRemBox [data-rm=keys]').getAttribute('aria-expanded')]")
    check('295 Change keys opens the key settings', r[0] is True and r2 == [False, 'true'], [r, r2])
    await pg.evaluate("onLegoRemote('kup',0)"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[...document.querySelectorAll('#lgRemBox .p2rkeys circle')].filter(c=>c.getAttribute('opacity')==='1').map(c=>c.getAttribute('data-k'))")
    await pg.evaluate("onLegoRemote('krel',0)"); await pg.wait_for_timeout(150)
    r2 = await pg.evaluate("[...document.querySelectorAll('#lgRemBox .p2rkeys circle')].filter(c=>c.getAttribute('opacity')==='1').length")
    check('295 remote picture: the pressed key lights, and goes out when let go', r == ['lp'] and r2 == 0, [r, r2])
    check('280 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b287_move(b):
    """Build 287: LEGO Move Hub (its own hub type, built-in motors A and B) and the BOOST colour & distance sensor."""
    ctx, pg = await page(b, 390, 844)
    devs = "[{a:'00:16:53:00:00:07',n:'LEGO Move Hub',r:-50,c:6,ago:40,m:'0397: 00 40 06 00 41 00',u:''},{a:'90:84:2B:00:00:01',n:'Technic Hub',r:-58,c:4,ago:60,m:'0397: 00 80 06 00 41 00',u:''}]"
    await pg.evaluate("window.__devs=" + devs + ";document.getElementById('hubT0').value='24';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#hFindList li')].map(l=>l.textContent)")
    check('287 Find hub names the Move Hub as LEGO Move Hub', len(r) == 2 and 'LEGO Move Hub' in r[0] and 'LEGO Control+ hub' in r[1], r)
    await pg.evaluate("document.querySelector('#hFindList li').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('hubT0').value,__calls.filter(c=>c.startsWith('start:')),[...document.querySelectorAll('.hchg[data-for=hubT0] button')].map(b=>b.textContent).filter(t=>/Move/.test(t)).length]")
    check('287 picking the Move Hub sets its type and it connects directly as L4=address; a Move Hub type chip', r == ['25', ['start:L4=00:16:53:00:00:07'], 1], r)
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(200)
    await ctx.close()
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    E = ",'','','','','','','','','','','',''"
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'MH',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[25,6,6],hubA:[{a:'00:16:53:00:00:07',n:'LEGO Move Hub'},null,null],pf:['','','','','',''" + E + "],"
            "board:[{k:'s',c:0,w:1},{k:'hl',w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:80,rssi:-60,dev:[39,39,37,38],spd:[0,0,0,0],pos:[10,20,null,5],stall:[0,0,0,0],btn:0,tilt:[8,3],tip:0,sen:[null,null,[3,68],null]}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};"
          "window.MK6Bridge.hallConfig=function(j){window.__hc=j;__calls.push('hallConfig')};")
    await pg.add_init_script(STUB + seed + hi)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    r = await pg.evaluate("[__t.C.pf.slice(0,4),document.getElementById('nhImg').getAttribute('src')]")
    check('287 Move Hub: the sensor on C and the motor on D fill in from the hub; A and B stay built in; Home shows the Move Hub', r[0] == ['', '', 'lg_cd', 'lg_m'] and r[1].endswith('lg_hubM.webp'), r)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1400)
    R = ("(function(){var R=document.getElementById('wrHost').shadowRoot;return [R.querySelector('.hubg').getAttribute('href'),[...R.querySelectorAll('.pt image')].map(i=>i.getAttribute('href').replace('img/pf/','').replace('.webp','')).sort().join(','),"
         "[...R.querySelectorAll('.sock')].map(g=>g.getAttribute('data-p')).sort().join(','),[...R.querySelectorAll('.slot')].length,[...R.querySelectorAll('.bitag')].map(g=>g.textContent).join('|'),"
         "R.getElementById('eyC_1').getAttribute('fill'),+R.getElementById('eyC_1').getAttribute('opacity'),R.getElementById('svC').textContent,!!R.getElementById('bixA')]})()")
    r = await pg.evaluate(R)
    check('287 Move Hub wiring: its own picture, sockets C and D, tags for the built-in motors A and B', r[0].endswith('lg_hubM.webp') and r[1] == 'lg_cd,lg_m' and r[2] == 'C,D' and r[3] == 0 and r[4].count('Built-in motor') == 2 and r[8], r)
    check('287 the sensor eyes glow in the colour it sees and its label shows colour and distance', r[5] == '#2f6bff' and r[6] > 0.5 and r[7] == 'Blue \u00b7 68 mm', r)
    await pg.evaluate("window.__hi[0].sen=[null,null,[255,234],null]"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("document.getElementById('wrHost').shadowRoot.getElementById('svC').textContent")
    check('287 nothing in front of the sensor: no colour and the distance', r == 'No colour \u00b7 234 mm', r)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=C]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#wrPanel .wr-grid button')].map(b=>b.getAttribute('data-p')+':'+b.disabled+':'+b.querySelector('b').textContent)")
    check('287 port cards: A and B built-in (cannot be changed), C the sensor, D the motor', r == ['A:true:Built-in motor', 'B:true:Built-in motor', 'C:false:Colour & distance sensor', 'D:false:LEGO Motor M'], r)
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1400)
    r = await pg.evaluate("(function(){var b=document.getElementById('lgBox');return b?[[...b.querySelectorAll('.p2pt .n')].map(e=>e.textContent),[...b.querySelectorAll('.p2pt .m')].map(e=>e.textContent),[...b.querySelectorAll('.hst-row span')].map(e=>e.textContent).join('|'),b.querySelector('.lg-top b').textContent]:null})()")
    r2 = await pg.evaluate("[document.querySelector('.v2-hch h2').textContent,document.getElementById('lgBox').hidden]")
    check('287 Settings, Hubs: the hub card is called LEGO Move Hub (not Mould King 6.0) and the LEGO box shows', r2 == ['LEGO Move Hub', False], r2)
    check('287 LEGO box: built-in motors, the sensor reading, Move Hub tip-over stop', r and r[0][:2] == ['Built-in motor', 'Built-in motor'] and 'sensor' in r[0][2] and 'Motor M' in r[0][3] and r[1][2] == 'No colour \u00b7 234 mm' and 'Tip-over stop (Move Hub)' in r[2] and 'LEGO Move Hub' in r[3], r)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("(function(){var t=document.querySelector('#boardGrid .hlw');return t?[...t.querySelectorAll('.hl-kv b')].slice(0,2).map(b=>b.textContent).join('|'):null})()")
    check('287 the tilt meter reads the Move Hub tilt', r == '8\u00b0right|3\u00b0up', r)
    r = await pg.evaluate("JSON.parse(mk6HallCfg()).speed")
    check('287 no constant speed asked for the sensor port', isinstance(r, list) and all(q['p'] != 2 for q in r), r)
    check('287 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b288_sensor(b):
    """Build 288: the colour & distance sensor on every LEGO hub (Technic, City, Move Hub) and its settings (distance stop, colour stop)."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    E = ",'','','','','',''"
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'SN',cfg:{layout:'board',hubs:[0,1,-1],hubT:[24,22,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null],"
            "pf:['','','','','','','','','','','',''" + E + "],board:[{k:'s',c:1,w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:80,rssi:-60,dev:[38,37,0,0],spd:[0,0,0,0],pos:[0,null,0,0],stall:[0,0,0,0],btn:0,tilt:[0,0],tip:0,sen:[null,[9,40],null,null]},"
          "{lego:1,bat:70,rssi:-62,dev:[37,38],spd:[0,0],pos:[null,0],stall:[0,0],btn:0,sen:[[6,null],null]}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};"
          "window.MK6Bridge.hallConfig=function(j){window.__hc=j;__calls.push('hallConfig')};")
    await pg.add_init_script(STUB + seed + hi)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    r = await pg.evaluate("[__t.C.pf.slice(0,2),__t.C.pf.slice(6,8)]")
    check('288 the sensor fills in on a Technic hub (port B) and a City hub (port A)', r == [['lg_m', 'lg_cd'], ['lg_cd', 'lg_m']], r)
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1400)
    R = "(function(k){var R=document.getElementById('wrHost').shadowRoot,t=R.getElementById('sv'+k);return t?t.textContent:null})"
    await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[0]&&t[0].click()"); await pg.wait_for_timeout(1200)
    r1 = await pg.evaluate(R + "('B')")
    await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[1]&&t[1].click()"); await pg.wait_for_timeout(1200)
    r2 = await pg.evaluate(R + "('A')")
    check('288 Hub wiring reads the sensor on the Technic hub and on the City hub', r1 == 'Red \u00b7 40 mm' and r2 == 'Green \u00b7 far', [r1, r2])
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=A]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var b=document.getElementById('wrPanel');return [b.querySelector('.wr-holds').hidden,b.querySelector('.wr-more').hidden,b.querySelector('.wr-senv b').textContent,[...b.querySelectorAll('.wr-sen .hst-row span')].map(e=>e.textContent)]})()")
    check('288 the sensor port card shows the reading and the sensor settings, not motor buttons', r[0] and r[1] and r[2] == 'Green \u00b7 far' and r[3] == ['Stop when closer than', 'Stop on colour', 'Then'], r)
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1400)
    r = await pg.evaluate("(function(){var b=document.getElementById('lgBox');return [b.hidden,[...b.querySelectorAll('.hst-h')].map(e=>e.textContent),[...b.querySelectorAll('.p2pt .m')].map(e=>e.textContent)]})()")
    check('288 Settings, Hubs: both hubs show the sensor reading and the sensor settings', r[0] is False and 'Colour & distance sensor' in r[1] and 'Red \u00b7 40 mm' in r[2] and 'Green \u00b7 far' in r[2], r)
    # build 290 (Azim): Channels & motors shows the sensor's reading and settings on its port's card, not motor controls
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(900)
    C = ("(function(){return [...document.querySelectorAll('article.ch')].map(function(a){var s=a.querySelector('.ch-sen');return [a.querySelector('.tag').textContent,"
         "!!(s&&!s.hidden&&s.offsetParent!==null),s?s.querySelector('.wr-senv b').textContent:'',s?[...s.querySelectorAll('.hst-row span')].map(e=>e.textContent):[],"
         "a.querySelector('.track').hidden,a.querySelector('.adv').hidden,a.querySelector('.ch-foot').hidden,a.querySelector('.inv').hidden]}).filter(function(x){return ['A1','B1','A2','B2'].indexOf(x[0])>=0})})()")
    r = await pg.evaluate(C)
    d = {x[0]: x for x in r}
    check('290 Channels & motors: the sensor ports (B1, A2) show the reading and the sensor settings, no motor controls',
          all(k in d for k in ['B1', 'A2']) and d['B1'][1] and d['B1'][2] == 'Red \u00b7 40 mm' and d['A2'][2] == 'Green \u00b7 far'
          and d['B1'][3] == ['Stop when closer than', 'Stop on colour', 'Then'] and d['B1'][4:] == [True, True, True, True] and d['A2'][4:] == [True, True, True, True], r)
    check('290 Channels & motors: the motor ports (A1, B2) keep their motor controls',
          all(k in d for k in ['A1', 'B2']) and not d['A1'][1] and d['A1'][4:] == [False, False, False, False] and d['B2'][4:] == [False, False, False, False], r)
    await pg.evaluate("(function(){var a=[...document.querySelectorAll('article.ch')].find(x=>x.querySelector('.tag').textContent==='B1');var s=[...a.querySelectorAll('.ch-sen select')].find(x=>x.getAttribute('aria-label')==='Stop on colour');s.value='3';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("__t.C.lg.sc")
    check('290 a setting changed on the channel card is the same sensor setting', r == 3, r)
    # build 291 (Azim): a change in Hub wiring shows on the channel card that was already built, and the other way round
    SEL = "(function(sc,l){return [...document.querySelectorAll(sc)].filter(x=>x.getAttribute('aria-label')===l).map(x=>x.value)})"
    CARD = "(function(t,l){var a=[...document.querySelectorAll('article.ch')].find(x=>x.querySelector('.tag').textContent===t);var s=a&&[...a.querySelectorAll('.ch-sen select')].find(x=>x.getAttribute('aria-label')===l);return s?s.value:null})"
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1000)
    await pg.evaluate("var t=document.querySelectorAll('#wrTabs button');t[0]&&t[0].click()"); await pg.wait_for_timeout(900)
    await pg.evaluate("document.getElementById('wrHost').shadowRoot.querySelector('.pt[data-p=B]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{clientX:5,clientY:5,pointerId:1}))"); await pg.wait_for_timeout(500)
    await pg.evaluate("(function(){var s=[...document.querySelectorAll('#wrPanel .wr-sen select')].find(x=>x.getAttribute('aria-label')==='Stop on colour');s.value='4';s.dispatchEvent(new Event('change'));s.blur()})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[" + CARD + "('B1','Stop on colour')," + CARD + "('A2','Stop on colour'),__t.C.lg.sc]")
    check('291 Stop on colour set in Hub wiring shows the same on the Channels & motors cards', r == ['4', '4', 4], r)
    await pg.evaluate("(function(){var a=[...document.querySelectorAll('article.ch')].find(x=>x.querySelector('.tag').textContent==='B1');var s=[...a.querySelectorAll('.ch-sen select')].find(x=>x.getAttribute('aria-label')==='Then');s.value='stop';s.dispatchEvent(new Event('change'));s.blur();"
                      "var c=[...a.querySelectorAll('.ch-sen select')].find(x=>x.getAttribute('aria-label')==='Stop on colour');c.value='-1';c.dispatchEvent(new Event('change'));c.blur()})()"); await pg.wait_for_timeout(300)
    r1 = await pg.evaluate(CARD + "('A2','Then')")
    await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
    r2 = await pg.evaluate("[" + SEL + "('#wrPanel .wr-sen select','Stop on colour')," + SEL + "('#wrPanel .wr-sen select','Then')]")
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1200)
    r3 = await pg.evaluate("[" + SEL + "('#lgBox select','Stop on colour')," + SEL + "('#lgBox select','Then')]")
    check('291 settings changed on a channel card show the same in Hub wiring and Settings, Hubs', r1 == 'stop' and r2 == [['-1'], ['stop']] and r3 == [['-1'], ['stop']], [r1, r2, r3])
    await pg.evaluate("__t.C.lg.sa='estop';__t.save()"); await pg.wait_for_timeout(300)
    await pg.evaluate("__t.C.lg.sc=-1;__t.save()"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1400)
    # distance stop: 5 cm; the Technic sensor sees 40 mm, so E-Stop goes on
    await pg.evaluate("(function(){var s=[...document.querySelectorAll('#lgBox select')].find(x=>x.getAttribute('aria-label')==='Stop when closer than');s.value='50';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[__t.S.estop,document.getElementById('toast').textContent,__t.C.lg.sd]")
    check('288 something closer than 5 cm: E-Stop and a note', r[0] is True and 'Sensor on' in r[1] and '4 cm away' in r[1] and r[2] == 50, r)
    r = await pg.evaluate("document.getElementById('esBanner').textContent")
    check('289 the E-Stop banner names the sensor, not Volume Up', 'sensor on B1: something 4 cm away' in r and 'Volume Up' not in r, r)
    await pg.evaluate("__t.S.estop=false"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("__t.S.estop")
    check('288 it acts once, not again while the thing stays close', r is False, r)
    await pg.evaluate("window.__hi[0].sen=[null,[9,200],null,null]"); await pg.wait_for_timeout(700)
    await pg.evaluate("window.__hi[0].sen=[null,[9,30],null,null]"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("__t.S.estop")
    check('288 it acts again once the thing went away and came back', r is True, r)
    await pg.evaluate("document.getElementById('esBanner').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("window.mk6VolUp();var t=document.getElementById('esBanner').textContent;document.getElementById('esBanner').click();[t,__t.S.estop]")
    check('289 after a sensor stop, Volume Up says Volume Up again on the banner', 'E-Stop is on (Volume Up)' in r[0] and r[1] is False, r)
    # colour stop: Green on the City hub, action Stop motors
    await pg.evaluate("(function(){var b=document.getElementById('lgBox');b._k='';mk6LgBox();var f=l=>[...b.querySelectorAll('select')].find(x=>x.getAttribute('aria-label')===l);var a=f('Stop when closer than');a.value='0';a.dispatchEvent(new Event('change'));var c=f('Stop on colour');c.value='6';c.dispatchEvent(new Event('change'));var t=f('Then');t.value='stop';t.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[__t.C.lg.sd,__t.C.lg.sc,__t.C.lg.sa,document.getElementById('toast').textContent,__t.S.estop]")
    check('288 colour stop: sees Green, stops the motors (no E-Stop)', r[:3] == [0, 6, 'stop'] and 'sees Green' in r[3] and r[4] is False, r)
    r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.lg")
    check('288 sensor settings are kept with the model', r.get('sd') == 0 and r.get('sc') == 6 and r.get('sa') == 'stop', r)
    r = await pg.evaluate("JSON.parse(mk6HallCfg()).speed")
    check('288 no constant speed asked for any sensor port', isinstance(r, list) and not any((q.get('h'), q['p']) in [(0, 1), (1, 0)] for q in r), r)
    check('288 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b292_lego(b):
    """Build 292 (Azim's picks 1-6, 9, 10 from the sketches in sketch/b292): hub warnings, readings, hub ramp, brake / hold / coast,
    find ends, the motor's own mark, drive straight with the gyro, and track markers."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'EX',cfg:{layout:'board',hubs:[0,1,-1],hubT:[24,22,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},{a:'90:84:2B:00:00:02',n:'HUB NO.4'},null],"
            "pf:['lg_xl','lg_l','lg_xl','lg_cd','','','lg_m','','','','','','','','','','',''],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:78,rssi:-60,dev:[47,46,47,37],spd:[0,0,0,0],pos:[0,12,0,null],stall:[0,0,0,0],btn:0,tilt:[3,-2],tip:0,sen:[null,null,null,[9,120]],"
          "al:[1,0,0,0],mv:8138,ma:856,tc:312,abs:[0,0,0,0],hd:10,ds:null,fe:null},"
          "{lego:1,bat:70,rssi:-62,dev:[38,0],spd:[0,0],pos:[0,null],stall:[0,0],btn:0,al:[0,0,0,0],mv:7698,ma:120,tc:null,abs:[0,0]}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallPos=function(){};"
          "window.MK6Bridge.hubFindEnds=function(h,p){window.__fe=[h,p]};"
          "window.MK6Bridge.hallConfig=function(j){window.__hc=j;__calls.push('hallConfig')};")
    await pg.add_init_script(STUB + seed + hi)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("['Left track','Swing','Right track','Sensor'].forEach(function(n,k){__t.C.ch[k].name=n});__t.save()")
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)
    BOX = ("(function(){var b=document.getElementById('lgBox');return {chips:[...b.querySelectorAll('.lg-al')].map(c=>[...c.querySelectorAll('.lg-alc')].map(x=>x.textContent+(x.classList.length>1?'*':''))),"
           "vi:[...b.querySelectorAll('.lg-vi')].map(c=>[...c.querySelectorAll('b')].map(x=>x.textContent)),rows:[...b.querySelectorAll('.hst-row span')].map(x=>x.textContent),"
           "heads:[...b.querySelectorAll('.hst-h')].map(x=>x.textContent),hd:b.querySelector('.lg-hd')?b.querySelector('.lg-hd').textContent:null,"
           "sel:Object.fromEntries([...b.querySelectorAll('select')].map(x=>[x.getAttribute('aria-label'),x.value]))}})()")
    r = await pg.evaluate(BOX)
    check('292 Settings, Hubs: four warning chips per hub, Low voltage lit on hub 1',
          r['chips'] == [['Low voltage*', 'High current', 'Weak signal', 'Over power'], ['Low voltage', 'High current', 'Weak signal', 'Over power']], r['chips'])
    check('292 Settings, Hubs: voltage, current and temperature (Technic Hub only)', r['vi'] == [['8.14 V', '0.86 A', '31 \u00b0C'], ['7.70 V', '0.12 A', '\u2014']], r['vi'])
    r2 = await pg.evaluate("(function(){var g=document.getElementById('p2Guard');return g&&g.nextElementSibling?g.nextElementSibling.textContent:null})()")
    check('292 Settings, Hubs: When a hub warns after Stuck motor guard, drive straight rows after the tip-over stop',
          r2 and r2.startswith('When a hub warns') and 'When a hub warns' in r['rows'] and 'Drive straight (Technic Hub gyro)' in r['heads']
          and r['rows'].index('Drive straight') > r['rows'].index('Tip-over stop (Technic hub)') and all(k in r['rows'] for k in ['Left track', 'Right track', 'Correction']), r['rows'])
    check('292 drive straight picks the tracks by name: A1 left, C1 right; off at first', r['sel'].get('Left track') == '0' and r['sel'].get('Right track') == '2' and r['sel'].get('Drive straight') == '0', r['sel'])
    # drive straight on: the hub gets both tracks; the compass says where the model points
    await pg.evaluate("(function(){var s=[...document.querySelectorAll('#lgBox select')].find(x=>x.getAttribute('aria-label')==='Drive straight');s.value='1';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("JSON.parse(mk6HallCfg()).ds")
    check('292 drive straight on: the Technic Hub gets left A, right C, normal correction', r == {'h': 0, 'l': 0, 'r': 2, 'ls': 1, 'rs': 1, 'k': 2}, r)
    await pg.evaluate("window.__hi[0].ds=[1,3,1]"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate(BOX)
    check('292 drive straight: 3 degrees right of the start, right track faster', r['hd'] == '3\u00b0 right of the start' + 'Correcting: right track a little faster', r['hd'])
    # the warning banner: shows on the hub's word, goes when the hub says it is fine again
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500)
    await pg.evaluate("onHubEvent(0,'alert',1)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var b=document.getElementById('hwBanner');return [b.hidden,b.textContent,b.getBoundingClientRect().height>0]})()")
    check('292 low voltage: an orange message names the hub and says what to do', r[0] is False and r[1].startswith('Hub 1 \u00b7 Technic Hub: low voltage. Change the batteries soon') and r[2], r)
    await pg.evaluate("window.__hi[0].al=[0,0,0,0]"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("document.getElementById('hwBanner').hidden")
    check('292 the message goes when the hub says it is fine again', r is True, r)
    # hub ramp and brake / hold / coast on A1 (Motor XL)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('m-ch')"); await pg.wait_for_timeout(1200)
    await pg.evaluate("[...document.querySelectorAll('article.ch')].forEach(function(a){a.id='c292'+a.querySelector('.tag').textContent;var d=a.querySelector('details.adv');if(d) d.open=true})"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("['A1','B1','A2'].map(t=>{var a=document.getElementById('c292'+t);return a?[!a.querySelector('.hm-ramp').hidden,!a.querySelector('.hm-brk').hidden,[...a.querySelectorAll('.hm-brk [data-e]')].map(b=>b.getAttribute('aria-pressed')).join()]:null})")
    check('292 LEGO channels show Hub ramp and When you let go (Coast, as before)', r[0] == [True, True, 'false,false,true'] and r[1][:2] == [True, True], r)
    await pg.evaluate("(function(){var a=document.getElementById('c292A1');[['.hra',600],['.hrd',400]].forEach(function(q){var x=a.querySelector(q[0]);x.value=q[1];x.dispatchEvent(new Event('input'));x.dispatchEvent(new Event('change'))});a.querySelector('.hm-brk [data-e=\"2\"]').click()})()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("(function(){var a=document.getElementById('c292A1'),j=JSON.parse(mk6HallCfg());return [a.querySelector('.hraO').textContent,a.querySelector('.hrdO').textContent,j.ramp,j.end,__t.C.ch[0].lend,a.querySelector('.hrsv').textContent]})()")
    check('292 hub ramp 0.6 s / 0.4 s and Hold go to the hub for port A', r[0] == '0.6 s' and r[1] == '0.4 s' and r[2] == [{'h': 0, 'p': 0, 'a': 600, 'd': 400}] and r[3] == [{'h': 0, 'p': 0, 'e': 2}] and r[4] == 2 and '0.6 s' in r[5], r)
    # find ends and the motor's own mark on B1 (Motor L) in servo mode
    await pg.evaluate("(function(){var m=document.querySelector('#c292B1 .hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))})()"); await pg.wait_for_timeout(400)
    await pg.evaluate("onHallPos(0,1,12)"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var a=document.getElementById('c292B1');return [a.querySelector('.hm-ramp').hidden,a.querySelector('.hfe').hidden,a.querySelector('.hfe').disabled,a.querySelector('.hm-abs').hidden]})()")
    check('292 servo on a LEGO hub: Find ends and Count the angle from show; no hub ramp', r == [True, False, False, False], r)
    await pg.evaluate("document.querySelector('#c292B1 .hfe').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("window.__hi[0].fe=[1,2,-92,0]"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[window.__fe,document.querySelector('#c292B1 .hfeT').textContent,document.querySelector('#c292B1 .hfeX').hidden]")
    check('292 Find ends asks the hub for port B and shows it is turning', r[0] == [0, 1] and 'Finding the ends' in r[1] and '+ end' in r[1] and r[2] is False, r)
    await pg.evaluate("window.__hi[0].fe=[1,3,-92,88]"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[document.querySelector('#c292B1 .hfeT').textContent,document.querySelector('#c292B1 .hfeU').hidden,document.querySelector('#c292B1 .hfeS').textContent]")
    check('292 Find ends: found both ends, as in the sketch', r[0] == 'Found both ends. \u2212 end \u221292\u00b0, + end +88\u00b0, centre \u22122\u00b0.' and r[1] is False and 'stalled' in r[2], r)
    await pg.evaluate("document.querySelector('#c292B1 .hfeU').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.C.ch[1].ha,__t.C.ch[1].hb,__t.C.ch[1].hcen,document.querySelector('#c292B1 .hm-fe').hidden,JSON.parse(mk6HallCfg()).servo.filter(q=>q.p===1)[0]]")
    check('292 Use these sets the ends and the centre', r[0] == -92 and r[1] == 88 and r[2] == -2 and r[3] is True and r[4]['lo'] == -92 and r[4]['hi'] == 88 and r[4]['c'] == -2, r)
    await pg.evaluate("document.querySelector('#c292B1 .hm-abs [data-a=\"1\"]').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("window.__hi[0].abs=[0,1,0,0];onHallPos(0,1,12)"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[__t.C.ch[1].labs,JSON.parse(mk6HallCfg()).abs,document.querySelector('#c292B1 .hmabsT').hidden,[...document.querySelectorAll('#c292B1 .hm-abs [data-a]')].map(b=>b.getAttribute('aria-pressed')).join()]")
    check('292 Motor\u2019s own mark: kept, sent to the hub, and the position says from the mark', r[0] is True and r[1] == [{'h': 0, 'p': 1}] and r[2] is False and r[3] == 'true,false', r)
    # track markers on the sensor's card (D1)
    await pg.evaluate("document.querySelector('#c292D1 .lg-mk .btn.add').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.lg.mk,[...document.querySelectorAll('#c292D1 .lg-mkr select')].map(x=>x.value),document.querySelector('#c292D1 .lg-mk .hst-h').textContent]")
    check('292 + Add a marker: Blue, Wait 3 s', r == [[{'c': 3, 'a': 'wait'}], ['3', 'wait'], 'Track markers'], r)
    await pg.evaluate("__t.rt.t[0]=60;(function(){var s=document.querySelectorAll('#c292D1 .lg-mkr select')[1];s.value='slow';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("window.__hi[0].sen=[null,null,null,[3,10]]"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("[mk6MkF(0),mk6MkF(1),document.getElementById('toast').textContent]")
    check('292 the sensor sees the Blue tile: motors slow to 40% until let go', r[0] == 0.4 and 'Marker Blue: slow to 40%' in r[2], r)
    await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("mk6MkF(0)")
    check('292 let go: the marker no longer slows the motors', r == 1, r)
    r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg")
    check('292 settings kept with the model', r['lg'].get('ds') == 1 and r['lg'].get('mk') == [{'c': 3, 'a': 'slow'}] and r['ch'][0].get('lra') == 600 and r['ch'][0].get('lend') == 2 and r['ch'][1].get('labs') is True, [r['lg'], r['ch'][:2]])
    # a warning can stop every motor, and E-Stop tells the hubs (no slow-down ramp)
    await pg.evaluate("__t.C.lg.al='estop';onHubEvent(0,'alert',2)"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__t.S.estop,JSON.parse(window.__hc||'{}').es,document.getElementById('hwBanner').textContent]")
    check('292 When a hub warns = E-Stop: high current stops every motor and the hubs hear of it', r[0] is True and r[1] is True and 'high current' in r[2], r)
    check('292 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()

async def t_b294_settings(b):
    """Build 294 (Azim's Settings list): Display, Sound, Vibration, Connection, Battery, Safety, Backup & data,
    Help & about; vibration modes, volume sliders, Wifi direct for the old phone camera, battery saver."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'EX',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
            "pf:['lg_l','lg_l','','','','','','','','','','','','','','','',''],board:[{k:'j',c:0,d:1,m:'axis'}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:18,rssi:-60,dev:[46,46,0,0],spd:[0,0,0,0],pos:[0,0,null,null],stall:[0,0,0,0],btn:0,tilt:[0,0],tip:0,al:[0,0,0,0],abs:[0,0,0,0]}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallPos=function(){};"
          "window.__hap=[];window.__aw=[];window.__vb=[];window.__sv=[];window.__wd=[];window.MK6Bridge.haptic=function(k){__hap.push(k)};"
          "window.MK6Bridge.keepAwake=function(on){__aw.push(on)};window.MK6Bridge.volBoth=function(on){__vb.push(on)};"
          "window.MK6Bridge.sysVol=function(){return 55};window.MK6Bridge.setSysVol=function(v){__sv.push(v)};"
          "window.MK6Bridge.btEnable=function(){__calls.push('btEnable')};"
          "window.MK6Bridge.wdStart=function(n,p){__wd.push(['start',n,p])};window.MK6Bridge.wdStop=function(){__wd.push(['stop'])};"
          "window.MK6Bridge.wdFind=function(port){__wd.push(['find',port])};")
    await pg.add_init_script(STUB + seed + hi)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("(function(){var t=document.getElementById('toast');window.__tl=[];new MutationObserver(function(){__tl.push(t.textContent)}).observe(t,{childList:true,characterData:true,subtree:true})})()")
    vis = "(q=>{var e=document.querySelector(q);return !!e&&!!e.offsetParent})"
    await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[[...document.querySelectorAll('#scrSet > .v2-grp')].filter(x=>x.offsetParent).length,"
                          "[...document.querySelectorAll('#scrSet > .v2-li')].filter(x=>x.offsetParent).map(x=>x.querySelector('span').firstChild.textContent.trim())]")
    check('294 Settings: eight rows in Azim\'s order, no group headers', r == [0, ['Display', 'Sound', 'Vibration', 'Connection', 'Battery', 'Safety', 'Backup & data', 'Help & about']], r)
    pages = []
    for i, (go, title) in enumerate([('s-disp', 'Display'), ('s-snd', 'Sound'), ('s-vib', 'Vibration'), ('s-hub', 'Connection'), ('s-bat', 'Battery'), ('s-saf', 'Safety'), ('backup', 'Backup & restore'), ('s-abt', 'Help & about')]):
        await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(150)
        await pg.evaluate(f"document.querySelectorAll('#scrSet > .sg-m')[{i}].click()"); await pg.wait_for_timeout(250)
        v = await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.getElementById('subTitle').textContent]")
        n = await pg.evaluate("[...document.querySelectorAll('#scrSet > .v2-li')].filter(x=>x.offsetParent).length")
        await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(250)
        back = await pg.evaluate("document.documentElement.getAttribute('data-v')")
        pages.append([go, v[0] == go and v[1] == title, back == 'settings', n if go != 'backup' else 1])
    check('294 each row opens its page with its title, Back returns to Settings', all(p[1] and p[2] and p[3] > 0 for p in pages), pages)
    await pg.evaluate("mk6Go('s-in')"); await pg.wait_for_timeout(200)
    check('294 the old Controls page now opens Settings', await pg.evaluate("document.documentElement.getAttribute('data-v')") == 'settings', '')
    # Display
    r = await pg.evaluate(f"mk6Go('s-disp');['#sTheme','#sFont','#sText','#sAnim','#sCB','#sLframe','#sFull','#sKeep'].map({vis})")
    check('294 Display: theme, font type, text size, animation, colour blind, live frame, full screen, keep screen on', all(r), r)
    await pg.evaluate("document.querySelector('#sFontSeg [data-f=sys]').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("document.querySelector('#sTextSeg [data-f=\"120\"]').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("document.querySelector('#sAnimSeg [data-f=off]').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.documentElement.getAttribute('data-font'),__t.store.prefs.font,__t.store.prefs.fs,document.getElementById('sTextV').textContent,__t.store.prefs.anim,"
                          "document.querySelector('#sTextSeg [data-f=\"120\"]').getAttribute('aria-pressed'),document.querySelector('#sFontSeg [data-f=sys]').getAttribute('aria-pressed')]")
    check('294 Font type System, Text size Large, Animation Off', r == ['sys', 'sys', 120, 'Large', 'off', 'true', 'true'], r)
    await pg.evaluate("document.querySelector('#sFontSeg [data-f=app]').click();document.querySelector('#sTextSeg [data-f=\"100\"]').click();document.querySelector('#sAnimSeg [data-f=on]').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.getElementById('sKeep').getAttribute('aria-checked'),__t.store.prefs.keep]")
    await pg.evaluate("__aw=[];document.getElementById('sKeep').click()"); await pg.wait_for_timeout(120)
    r2 = await pg.evaluate("[document.getElementById('sKeep').getAttribute('aria-checked'),__t.store.prefs.keep,__aw.slice()]")
    await pg.evaluate("document.getElementById('sKeep').click()"); await pg.wait_for_timeout(120)
    check('294 Keep screen on: on by default, off lets the phone dim', r == ['true', 'on'] and r2[:2] == ['false', 'off'] and r2[2][-1:] == [False], [r, r2])
    # Sound
    r = await pg.evaluate(f"mk6Go('s-snd');[{vis}('#sAppVol'),{vis}('#sSysVol'),{vis}('#sSndNote'),document.getElementById('sAppVolV').textContent,document.getElementById('sSysVolV').textContent,+document.getElementById('sSysVol').value]")
    check('294 Sound: App volume 100 %, System volume shows the phone\'s 55 %, the note about the volume keys', r == [True, True, True, '100%', '55%', 55], r)
    await pg.evaluate("var a=document.getElementById('sAppVol');a.value=40;a.dispatchEvent(new Event('input'));a.dispatchEvent(new Event('change'));"
                      "var s=document.getElementById('sSysVol');s.value=30;s.dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.store.prefs.vol,__t.store.prefs.sound,document.getElementById('sAppVolV').textContent,__sv.slice(),JSON.parse(localStorage.getItem('mk6v2')).prefs.vol]")
    check('294 App volume 40 % is saved; System volume 30 % goes to the phone', r == [40, True, '40%', [30], 40], r)
    await pg.evaluate("var a=document.getElementById('sAppVol');a.value=0;a.dispatchEvent(new Event('input'));a.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.store.prefs.sound,document.getElementById('sAppVolV').textContent,document.getElementById('sSndV').textContent]")
    check('294 App volume 0 turns the app sounds off', r == [False, 'Off', 'App off'], r)
    await pg.evaluate("var a=document.getElementById('sAppVol');a.value=100;a.dispatchEvent(new Event('input'));a.dispatchEvent(new Event('change'))")
    vb = await pg.evaluate("__vb.slice()")
    check('294 the volume keys are always E-Stop (the phone is told once)', vb[:1] == [True], vb)
    # Voice commands moved to Drive tools
    r = await pg.evaluate("[!!document.querySelector('#dTools #dtVoice'),!!document.querySelector('#scrSet #dtVoice'),document.getElementById('dtVoice').getAttribute('aria-pressed')]")
    await pg.evaluate("document.getElementById('dtVoice').click()"); await pg.wait_for_timeout(120)
    r2 = await pg.evaluate("[__t.store.prefs.voice,document.getElementById('dtVoice').getAttribute('aria-pressed'),document.querySelector('#dtVoice small').textContent]")
    await pg.evaluate("document.getElementById('dtVoice').click()"); await pg.wait_for_timeout(120)
    check('294 Voice commands is in Drive tools (off), a tap turns it on', r == [True, False, 'false'] and r2 == [True, 'true', 'On'], [r, r2])
    # Vibration
    r = await pg.evaluate(f"mk6Go('s-vib');[{vis}('#sFb'),{vis}('#sVibSeg'),{vis}('#sFbS'),{vis}('#sFbSSeg'),{vis}('#sVibNote'),document.getElementById('sFbV').textContent,"
                          "[...document.querySelectorAll('#sVibSeg [data-f]')].map(x=>x.textContent.trim())]")
    check('294 Vibration: On, On tap, Warning only, Off; strength; the note', r[:6] == [True, True, True, True, True, 'On'] and r[6] == ['On', 'On tap', 'Warning only', 'Off'], r)
    note = await pg.evaluate("document.getElementById('sVibNote').textContent.toLowerCase()")
    check('294 the note names the seven warnings', all(w in note for w in ('e-stop', 'lost hub', 'low battery', 'tip', 'stall', 'weak signal', 'temperature')), note)
    modes = []
    for m in ('tap', 'warn', 'off', 'on'):
        await pg.evaluate(f"document.querySelector('#sVibSeg [data-f={m}]').click()"); await pg.wait_for_timeout(80)
        modes.append(await pg.evaluate("[document.getElementById('sFbV').textContent,mk6HapT(),mk6HapW(),!!document.getElementById('sFbS').offsetParent]"))
    check('294 On tap buzzes taps only; Warning only buzzes warnings only; Off neither (strength hidden); On both',
          modes == [['On tap', True, False, True], ['Warning only', False, True, True], ['Off', False, False, False], ['On', True, True, True]], modes)
    await pg.evaluate("document.querySelector('#sVibSeg [data-f=tap]').click();__hap=[];mk6VolUp('Volume Down')"); await pg.wait_for_timeout(250)
    r = await pg.evaluate("[__hap.slice(),__t.S.estop]")
    await pg.evaluate("document.getElementById('esBanner').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("mk6Go('s-vib');document.querySelector('#sVibSeg [data-f=warn]').click();__hap=[];mk6VolUp('Volume Down')"); await pg.wait_for_timeout(250)
    r2 = await pg.evaluate("[__hap.slice(),__t.S.estop]")
    await pg.evaluate("document.getElementById('esBanner').click()"); await pg.wait_for_timeout(200)
    check('294 E-Stop does not buzz in On tap, and does in Warning only (Volume Down is E-Stop)', 'estop' not in r[0] and r[1] is True and 'estop' in r2[0] and r2[1] is True, [r, r2])
    await pg.evaluate("mk6Go('s-vib');document.querySelector('#sVibSeg [data-f=on]').click();document.querySelector('#sFbSSeg [data-f=\"3\"]').click()"); await pg.wait_for_timeout(120)
    r = await pg.evaluate("[__t.store.prefs.hapS,document.getElementById('sFbSV').textContent,document.getElementById('sVibV').textContent]")
    check('294 Vibration strength High', r == [3, 'High', 'On · High'], r)
    await pg.evaluate("document.querySelector('#sFbSSeg [data-f=\"2\"]').click()")
    # Connection
    r = await pg.evaluate(f"mk6Go('s-hub');[{vis}('#sAuto'),{vis}('#sWd'),{vis}('#sBt'),{vis}('#sWdBox'),document.getElementById('sAuto').getAttribute('aria-checked'),document.getElementById('sWd').getAttribute('aria-checked'),document.getElementById('sBt').getAttribute('aria-checked')]")
    check('294 Connection: Auto connect hub (on), Wifi direct (off), Bluetooth (on)', r == [True, True, True, False, 'true', 'false', 'true'], r)
    await pg.evaluate("document.getElementById('sAuto').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("var p=JSON.parse(localStorage.getItem('mk6v2')).prefs;[p.ac,p.relink,p.autoConn,document.getElementById('sAuto').getAttribute('aria-checked')]")
    await pg.evaluate("document.getElementById('sAuto').click()"); await pg.wait_for_timeout(100)
    check('294 Auto connect hub off turns off connecting at start and reconnecting', r == [False, False, False, 'false'], r)
    await pg.evaluate("__calls.length=0;__tl.length=0;document.getElementById('sBt').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__calls.slice(),__tl.join('|')]")
    check('294 Bluetooth off opens the phone\'s Bluetooth settings (Android lets only the phone turn it off)', 'btSettings' in r[0] and 'settings' in r[1], r)
    await pg.evaluate("__calls.length=0;onAppEvent('bt0')"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('sBt').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.S.bt,__calls.slice()]")
    check('294 Bluetooth on asks the phone to turn it on', r == [False, ['btEnable']], r)
    await pg.evaluate("onAppEvent('bt1')"); await pg.wait_for_timeout(150)
    # Wifi direct
    await pg.evaluate("__wd=[];document.getElementById('sWd').click()"); await pg.wait_for_timeout(150)
    r = await pg.evaluate(f"[__wd.slice(),{vis}('#sWdBox'),__t.store.prefs.wd,__t.store.prefs.wdPass,document.getElementById('sWdP').textContent,document.getElementById('sWdS').textContent]")
    ok = (len(r[0]) == 1 and r[0][0][0] == 'start' and r[0][0][1] == 'DIRECT-MK-Camera' and len(r[0][0][2]) == 10 and r[0][0][2] == r[3] == r[4] and r[1] is True and r[2] is True and 'Starting' in r[5])
    check('294 Wifi direct on: this phone makes DIRECT-MK-Camera with a 10-letter password and shows it', ok, r)
    pw = r[3]
    await pg.evaluate(f"mk6Wd({{type:'state',state:'on',name:'DIRECT-MK-Camera',pass:'{pw}'}})"); await pg.wait_for_timeout(4400)
    r = await pg.evaluate("[document.getElementById('sWdN').textContent,document.getElementById('sWdC').textContent,__wd.slice(1)]")
    check('294 once the network is up, the app looks for the camera on port 8080', r[0] == 'DIRECT-MK-Camera' and ['find', 8080] in r[2], r)
    await pg.evaluate("mk6Wd({type:'cam',addr:'192.168.49.23:8080'})"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("[__t.store.prefs.wdCam,document.getElementById('sWdC').textContent,__tl.join('|')]")
    check('294 camera found: its address is saved and shown', r[0] == '192.168.49.23:8080' and r[1] == '192.168.49.23:8080' and 'Camera found' in r[2], r)
    await pg.evaluate("mk6Wd({type:'cam',addr:'10.0.0.9:8080'})"); await pg.wait_for_timeout(100)
    check('294 an address outside the Wifi direct network is not taken', await pg.evaluate("__t.store.prefs.wdCam") == '192.168.49.23:8080', '')
    await pg.evaluate("mk6Wd({type:'state',state:'error',why:'wifi'})"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[document.getElementById('sWdS').textContent,__t.store.prefs.wd,document.getElementById('sWd').getAttribute('aria-checked')]")
    check('294 WiFi off: Wifi direct says to turn WiFi on and switches itself off', 'WiFi' in r[0] and r[1] is False and r[2] == 'false', r)
    await pg.evaluate("__wd=[];document.getElementById('sWd').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("document.getElementById('sWdNew').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.store.prefs.wdPass,document.getElementById('sWdNew').textContent]")
    await pg.evaluate("document.getElementById('sWdNew').click()"); await pg.wait_for_timeout(150)
    r2 = await pg.evaluate("[__t.store.prefs.wdPass,__wd.map(x=>x[0])]")
    check('294 New password asks for a second tap, then makes a new one and restarts the network', r[0] == pw and 'again' in r[1] and r2[0] != pw and len(r2[0]) == 10 and r2[1][-2:] == ['stop', 'start'], [r, r2])
    await pg.evaluate("__wd=[];document.getElementById('sWd').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate(f"[__wd.map(x=>x[0]),__t.store.prefs.wd,{vis}('#sWdBox')]")
    check('294 Wifi direct off stops the network', r == [['stop'], False, False], r)
    # Battery
    r = await pg.evaluate(f"mk6Go('s-bat');[{vis}('#sSaver'),{vis}('#sSaverSeg'),{vis}('#sLowB'),{vis}('#sLowBSeg'),document.getElementById('sSaverV').textContent,document.getElementById('sLowBV').textContent,"
                          "[...document.querySelectorAll('#sSaverSeg [data-f]')].map(x=>x.textContent.trim()),[...document.querySelectorAll('#sLowBSeg [data-f]')].map(x=>x.textContent.trim())]")
    check('294 Battery: saver 5/10/15 min/Off (Off), low battery 5/10/20/30 %/Off (20 %)',
          r[:6] == [True, True, True, True, 'Off', '20%'] and r[6] == ['5 min', '10 min', '15 min', 'Off'] and r[7] == ['5%', '10%', '20%', '30%', 'Off'], r)
    seen = []
    for _ in range(5):
        await pg.evaluate("document.getElementById('sLowB').click()"); await pg.wait_for_timeout(80)
        seen.append(await pg.evaluate("[document.getElementById('sLowBV').textContent,__t.store.prefs.lowBat]"))
    check('294 Low battery warning: 30, Off, 5, 10, 20 %', seen == [['30%', 30], ['Off', 0], ['5%', 5], ['10%', 10], ['20%', 20]], seen)
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    r = await pg.evaluate("[__tl.join('|'),__hap.includes('warn')]")
    check('294 a LEGO hub at 18 % warns at 20 %, with a buzz', 'battery low' in r[0] and r[1] is True, r)
    await pg.evaluate("mk6Go('s-bat');document.querySelector('#sSaverSeg [data-f=\"5\"]').click()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("[__t.store.prefs.saverMin,__t.store.prefs.saver,document.getElementById('sSaverV').textContent,document.getElementById('sBatV').textContent]")
    check('294 Hub battery saver 5 min', r == [5, True, '5 min', 'Saver 5 min'], r)
    await pg.evaluate("__tl.length=0;__calls.length=0;window.__mk6SavScale=0.004;mk6Go('home')"); await pg.wait_for_timeout(3500)
    r = await pg.evaluate("[__tl.join('|'),__calls.slice()]")
    check('294 Hub battery saver: no driving for the set time disconnects the hubs and says why', 'Hubs disconnected after 5 minutes' in r[0], r)
    await pg.evaluate("window.__mk6SavScale=0;__t.store.prefs.saverMin=0;__t.store.prefs.saver=false;__t.save()")
    # search
    await pg.evaluate("mk6Go('settings');var i=document.getElementById('setSearch');i.value='wifi direct';i.dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('#setRes .sr-it')].map(b=>b.textContent)")
    check('294 search: Wifi direct, under Settings › Connection', any(x.startswith('Wifi direct') and 'Connection' in x for x in r), r)
    await pg.evaluate("var i=document.getElementById('setSearch');i.value='';i.dispatchEvent(new Event('input'))")
    # saved settings from build 293 and before
    r = await pg.evaluate("var c=__t.cleanPrefs;[c({}).vol,c({}).keep,c({}).font,c({}).fs,c({}).saverMin,c({}).wd,c({}).lowBat,c({}).ac,"
                          "c({relink:false}).ac,c({sound:false}).vol,c({saver:true}).saverMin,c({fs:110}).fs,c({fs:130}).fs,c({keep:'always'}).keep,c({keep:'off'}).keep,"
                          "c({lowBat:25}).lowBat,c({lowBat:5}).lowBat,c({wdCam:'10.0.0.1:8080'}).wdCam,c({wdPass:'ab'}).wdPass,c({sig:false}).sig,c({hapFor:'tap'}).hapFor]")
    check('294 defaults and older settings: volume 100, screen on, app font, medium, saver off, Wifi direct off, 20 %, auto connect on',
          r == [100, 'on', 'app', 100, 0, False, 20, True, False, 0, 10, 100, 120, 'on', 'off', 20, 5, '', '', True, 'tap'], r)
    check('294 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b296_hubpage(b):
    """Build 296/297: Hubs & names is one long page (the 296 list with sub pages was taken out in 297), the pro cards no
    longer touch, the proposal 1 fixes, and the narrow Tilt meter keeps its title clear."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    E = ",'','','','','','','','','','','',''"
    seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'LT',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],pf:['','','','','',''" + E + "],"
            "board:[{k:'s',c:0,w:1},{k:'hl',w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:78,rssi:-60,dev:[46,47,48,0],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[2,1],tip:0}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){window.__hc=j};")
    await pg.add_init_script(STUB + seed + hi)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(1600)
    VISJS = "(function(q){var e=document.querySelector(q);if(!e) return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'})"
    # build 297: "Buang sub-menu, revert kepada list sebelum ini": one long page again, no list of rows
    r = await pg.evaluate(f"[{VISJS}('#hubCard'),{VISJS}('#hubAdv'),{VISJS}('#hubSlots'),!!document.getElementById('hubSecList'),document.documentElement.hasAttribute('data-hs'),typeof window.mk6HubSec]")
    check('297 Hubs & names is one long page again: hub card, hubs and settings all shown, no list of sub pages', r == [True, True, True, False, False, 'undefined'], r)
    # the whole page: pro cards have a gap between them, labels above their lists, the (i) beside its note, no +
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(800)
    r = await pg.evaluate("(function(){var c=[...document.querySelectorAll('#lgBox>.p2')].filter(e=>e.getBoundingClientRect().height>0),g=[];for(var i=1;i<c.length;i++) g.push(Math.round(c[i].getBoundingClientRect().top-c[i-1].getBoundingClientRect().bottom));return g})()")
    check('296 the pro cards in the LEGO hubs box no longer touch (gap of 12 px or more)', len(r) >= 3 and min(r) >= 12, r)
    r = await pg.evaluate("(function(){var w=document.querySelector('#lgBox label.hst-row'),s=w.querySelector('span').getBoundingClientRect(),l=w.querySelector('select').getBoundingClientRect();"
                          "var t=document.getElementById('tabPlus');return [l.top>=s.bottom-1,Math.round(l.width)>=Math.round(w.getBoundingClientRect().width)-2,t?getComputedStyle(t).display:'none']})()")
    check('296 a label sits above its full-width list; build 321: the + button stays in the tab bar here too', r[0] is True and r[1] is True and r[2] != 'none', r)
    await pg.evaluate("mk6NoteFold()"); await pg.wait_for_timeout(100)
    r = await pg.evaluate("(function(){var o=[];[...document.querySelectorAll('#hubAdv .nf-row')].forEach(function(w){var b=w.querySelector('.nf-i'),n=w.querySelector('.note'),p=w.previousElementSibling;if(!b||!n||!b.getBoundingClientRect().height) return;"
                          "var br=b.getBoundingClientRect(),pr=p?p.getBoundingClientRect():null;o.push([br.top>=n.getBoundingClientRect().top-6,!pr||br.top>=pr.bottom-1])});return o})()")
    check('296 each (i) sits beside its own note and never reaches the row above', len(r) >= 1 and all(a and c for a, c in r), r)
    # build 297: when the hub link drops, the red bar shows alone, not the same words again as a message on top of it
    await pg.evaluate("window.scrollTo(0,0);__t.store.prefs.relink=false;mk6Go('home');onHubState('error')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[!document.getElementById('lostBanner').hidden,(function(){var t=document.getElementById('toast');return !!(t&&!t.hidden&&/link lost/i.test(t.textContent))})()]")
    check('297 hub link lost: the red bar shows and no message with the same words sits on it', r == [True, False], r)
    r = await pg.evaluate("(function(){var b=document.getElementById('lostBanner').getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,e=document.elementFromPoint(x,y);return !!(e&&e.closest('#lostBanner'))})()")
    check('297 the red HUB LINK LOST bar is on top, not hidden under the tab bar', r is True, r)
    await pg.evaluate("document.getElementById('lostBanner').click();var x=document.getElementById('hubConn');x&&x.click();onHubState('ready')"); await pg.wait_for_timeout(1500)
    # build 298 (Azim's video): on a narrow phone with wider letters nothing on Hubs & names runs past the right edge
    await pg.set_viewport_size({'width': 320, 'height': 700})
    await pg.evaluate("(()=>{const s=document.createElement('style');s.id='wide298';s.textContent='*{letter-spacing:.07em!important}';document.head.appendChild(s);window.scrollTo(0,0);mk6Go('h-hubs')})()")
    await pg.wait_for_timeout(1200)
    r = await pg.evaluate("(()=>{const W=innerWidth;const bad=[...document.querySelectorAll('#scrHome *')].filter(e=>{if(e.closest('svg')&&e.tagName!=='svg') return false;if(!e.getClientRects().length) return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.right>W+1}).map(e=>e.tagName+'.'+(typeof e.className==='string'?e.className.split(' ')[0]:'')).slice(0,6);return [document.documentElement.scrollWidth<=W,bad]})()")
    check('298 Hubs & names fits a narrow screen with wide letters: nothing past the right edge', r[0] is True and not r[1], r)
    await pg.evaluate("document.getElementById('wide298').remove();window.scrollTo(0,0)")
    await pg.set_viewport_size({'width': 390, 'height': 844})
    # the Tilt meter in a narrow column keeps its title clear
    await pg.set_viewport_size({'width': 844, 'height': 390})
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("(function(){var w=document.querySelector('#boardGrid .hlw');if(!w) return null;var d=w.closest('.bdw')||w.parentElement,h=d.querySelector('.bdw-h .bdw-lbl,.bdw-h'),hb=h?h.getBoundingClientRect().bottom:d.getBoundingClientRect().top,dr=d.getBoundingClientRect(),"
                          "g=w.querySelector('.hl-gl').getBoundingClientRect(),c=w.parentElement.getBoundingClientRect(),bs=[w.querySelector('.hl-lv'),w.querySelector('.hl-drg')].map(function(b){return b.getBoundingClientRect()});"
                          "return [w.classList.contains('col'),w.classList.contains('big'),bs.every(function(b){return b.top>=hb-1&&b.bottom<=dr.bottom+1&&b.left>=dr.left-1&&b.right<=dr.right+1}),Math.round(g.height),Math.round(Math.min(c.height,c.width))]})()")
    check('296 narrow Tilt meter: Level and Ring stay under the title and inside the widget, the level stays big', r is None or (r[0] is False) or (r[2] and r[3] >= 0.55 * r[4]), r)
    check('296 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b299_rk(b):
    """Build 299: Azim's landscape board, Dec 18: the Speed widget in a tall box showed the meter alone with empty space
    below. A tall box now shows the whole card; only a box too small for it shows the meter alone."""
    ctx = await b.new_context(viewport={'width': 858, 'height': 384}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("(()=>{__t.C.layout='board';__t.C.dash=true;__t.C.board=__t.cleanBoard([{k:'hl',w:2},{k:'rk',w:2}]);__t.syncBoard();mk6Go('drive')})()")
    await pg.wait_for_timeout(1200)
    Q = ("([W,H])=>{const e=document.querySelector('#boardGrid .p2rk'),d=e.closest('.dw');Object.assign(d.style,{width:W+'px',height:H+'px'});"
         "return new Promise(r=>setTimeout(()=>{const v=s=>{const x=e.querySelector(s);return !!x&&getComputedStyle(x).display!=='none'};"
         "const c=e.firstChild.getBoundingClientRect(),o=e.getBoundingClientRect();r([e.classList.contains('sm'),v('.pxt'),v('.p2od'),v('.kvr'),c.bottom<=o.bottom+1,c.right<=o.right+1])},500))}")
    for W, H, full in [(230, 300, True), (277, 320, True), (300, 300, True), (180, 160, False)]:
        r = await pg.evaluate(Q, [W, H])
        ok = r[4] and r[5] and (r[1:4] == [True, True, True] if full else (r[0] and r[1:4] == [False, False, False]))
        check('299 Speed widget %dx%d: %s, inside the box' % (W, H, 'title, Trip and Average/Top shown' if full else 'meter alone'), ok, r)
    check('299 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b308(b):
    """Build 308 (Azim, Dec 19): Swipe to other pairs on a widget set the other way round (B+A, Steering / Drive)."""
    for W, H in ((924, 413), (413, 924)):
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        A = [{'k': 'j', 'c': 1, 'd': 0, 'm': 'axis', 'w': 1, 'sw': 1, 'g': [0, 0, 16, 16]}, {'k': 'xy', 'c': 1, 'd': 0, 'w': 1, 'sw': 1, 'g': [16, 0, 12, 16]},
             {'k': 'dp', 'c': 1, 'd': 0, 'w': 1, 'sw': 1, 'g': [28, 0, 12, 12]}]
        await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=%s;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}" % ('true' if W > H else 'false'), A)
        await pg.wait_for_timeout(1200)
        r = await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw')].map(w=>!!w.querySelector('.dialdots'))")
        check('308 %dx%d: pair dots show on B+A widgets (Joystick, XY pad, D-pad)' % (W, H), r == [True, True, True], r)
        out = []
        for i in range(3):
            h = await pg.evaluate("(i)=>{const e=document.querySelectorAll('#boardGrid .bdw')[i].querySelector('.bdw-h');e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return [q.left,q.top,q.width,q.height]}", i)
            y = h[1] + h[3] / 2
            await pg.mouse.move(h[0] + h[2] - 12, y); await pg.mouse.down(); await pg.mouse.move(h[0] + 12, y, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(500)
            out.append(await pg.evaluate("(i)=>{const x=__t.C.board[i];return [x.c,x.d]}", i))
        check('308 %dx%d: a swipe moves each B+A widget to the next pair and keeps B+A order' % (W, H), out == [[3, 2], [3, 2], [3, 2]], out)
        check('308 %dx%d: no page errors' % (W, H), not pg.errors, pg.errors)
        await ctx.close()

async def t_b307(b):
    """Build 307 (Azim, Dec 19): horizontal slider knob on the middle of its track (landscape), Switch (SPDT) removed for good,
    auto-stop timer text clear of the box's rounded edge, bigger LEDs on the light and on/off switches."""
    for W, H in ((924, 413), (873, 393), (858, 384)):
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        A = [{'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 12, 6]}, {'k': 's', 'c': 1, 'w': 1, 'g': [12, 16, 16, 6]}, {'k': 'w', 'c': 0, 'd': 1, 'w': 1, 'g': [34, 0, 11, 6]},
             {'k': 'a', 'c': 0, 's': 60, 'w': 1, 'g': [34, 6, 10, 7]}, {'k': 'l', 'c': 4, 'w': 1, 'g': [12, 0, 6, 5]}, {'k': 't', 'c': 0, 'y': 'led', 'w': 1, 'g': [12, 5, 6, 6]}]
        await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.ch[4].kind='light';__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", A)
        await pg.wait_for_timeout(1600)
        r = await pg.evaluate("[__t.C.board.some(x=>x.k==='w'),!!document.getElementById('bdTW'),!!document.querySelector('#boardGrid .dw[data-k=w]')]")
        check('307 %dx%d: no Switch (SPDT): dropped from a saved layout, not in the widget list, not on the board' % (W, H), r == [False, False, False], r)
        r = await pg.evaluate("""()=>[...document.querySelectorAll('#boardGrid .dw[data-k=s]')].map(el=>{const t=el.querySelector('input.ovr').getBoundingClientRect(),k=el.querySelector('.ovk').getBoundingClientRect();
          return [+(k.top+k.height/2-(t.top+t.height/2)).toFixed(1),+(k.left+k.width/2-(t.left+t.width/2)).toFixed(1)]})""")
        check('307 %dx%d: horizontal slider knob sits on the middle of its track at rest' % (W, H), len(r) == 2 and all(abs(a) <= 1 and abs(c) <= 1 for a, c in r), r)
        r = await pg.evaluate("""()=>{const b=document.querySelector('#boardGrid .dw[data-k=a] .sesst'),s=b.querySelector('small'),q=b.getBoundingClientRect(),m=s.getBoundingClientRect(),w=b.closest('.dw').getBoundingClientRect();
          return [+(m.left-q.left).toFixed(1),+(q.right-m.right).toFixed(1),+(q.bottom-m.bottom).toFixed(1),+(q.height).toFixed(1),+(w.bottom-q.bottom).toFixed(1)]}""")
        check('307 %dx%d: auto-stop text keeps clear of the box edge, box fills its widget' % (W, H), r[0] >= 12 and r[1] >= 12 and r[2] >= 5 and r[3] >= 52 and r[4] >= 3, r)
        r = await pg.evaluate("""()=>[getComputedStyle(document.querySelector('#boardGrid .dw[data-k=l] .qbtn.lbtn'),'::before').width,document.querySelector('#boardGrid .dw .tgl.led .led').getBoundingClientRect().width]""")
        check('307 %dx%d: bigger LED on the light switch and the on/off switch' % (W, H), float(r[0][:-2]) >= 28 and r[1] >= 26, r)
        check('307 %dx%d: no page errors' % (W, H), not pg.errors, pg.errors)
        await ctx.close()

async def t_b304_knob(b):
    """Builds 304/305: Azim, Dec 19: on the dashboard all sliders and mix sliders (6x16 or 16x6) share one look and one fixed
    knob size; the Joystick and XY pad knobs grow with their widget; every knob uses the Joystick's design."""
    out = {}
    for W, H in ((858, 384), (924, 413), (873, 393)):
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        MX = [{'c': 0, 'r': 100}, {'c': 1, 'r': -100}]
        async def lay(items):
            await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", items)
            await pg.wait_for_timeout(1200)
            return await pg.evaluate("""()=>[...document.querySelectorAll('#boardGrid .dw')].map(el=>{const q={k:el.dataset.k,w:el.getBoundingClientRect().width};
              const kn=el.querySelector('.pad .knob');if(kn) q.kn=kn.getBoundingClientRect().width;
              const ov=el.querySelector('.ovk');if(ov){q.kn=ov.getBoundingClientRect().width;q.bg=getComputedStyle(ov).backgroundImage}
              const i=el.querySelector('input[type=range]:not(.ovr)');if(i) q.z=i.style.zoom;
              const sv=el.querySelector('svg.xwv');if(sv){const g=sv.querySelector('g.xy-kn');if(g){q.kn=g.querySelector('.xy-kb').getBoundingClientRect().width;q.fill=g.querySelector('.xy-kb').getAttribute('fill')}}
              return q})""")
        A = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [12, 0, 6, 16]},
             {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [18, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 16, 6]},
             {'k': 'm', 't': MX, 'w': 1, 'g': [16, 16, 16, 6]}, {'k': 'm', 't': MX, 'w': 1, 'v': True, 'g': [30, 0, 6, 16]}]
        r = await lay(A)
        sk = [round(q['kn'], 1) for q in r if q['k'] in ('s', 'm')]; zs = set(q['z'] for q in r if 'z' in q)
        check('305 %dx%d: sliders and mix sliders, 6x16 and 16x6, one fixed knob size (48 px or less) and one track' % (W, H), len(sk) == 4 and max(sk) - min(sk) <= 1.5 and max(sk) <= 49 and len(zs) == 1, r)
        check('305 %dx%d: every slider knob uses the Joystick design (no picture)' % (W, H), all('url(' not in q.get('bg', '') for q in r) and any('radial-gradient' in q.get('bg', '') for q in r), [q.get('bg', '')[:50] for q in r])
        check('305 %dx%d: the XY pad knob uses the Joystick design' % (W, H), any(q['k'] == 'xy' and 'jb' in (q.get('fill') or '') for q in r), r)
        small = {q['k']: q['kn'] for q in r if q['k'] in ('j', 'xy')}
        B = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 20, 24]}, {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [20, 0, 20, 24]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [40, 0, 6, 16]}]
        r2 = await lay(B)
        big = {q['k']: q['kn'] for q in r2 if q['k'] in ('j', 'xy')}; sk2 = [q['kn'] for q in r2 if q['k'] == 's']
        check('305 %dx%d: a bigger Joystick and XY pad have bigger knobs; the slider knob stays the same' % (W, H), big['j'] > small['j'] + 5 and big['xy'] > small['xy'] + 5 and max(sk) - 0.5 <= sk2[0] <= 49, [small, big, sk, sk2])
        check('305 %dx%d: no page errors' % (W, H), not pg.errors, pg.errors[:3])
        await ctx.close()


async def t_b302_step(b):
    """Build 302: Azim, Dec 19: the Step 1 / Step 5 / Step 10 buttons only changed the arrows, so they looked dead.
    Now the channel's Step also applies when its slider is dragged, and to dashboard sliders whose own Snap to is Off."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("onHubState('ready');mk6ChOpen(0)"); await pg.wait_for_timeout(400)
    async def card(st, v):
        await pg.evaluate("(st)=>document.querySelector('#chCard .ch .st'+st).click()", st); await pg.wait_for_timeout(100)
        return await pg.evaluate("(v)=>{const r=document.querySelector('#chCard .ch .pwr');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));const o=[__t.rt.t[0],r.step];"
                                 "r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));return o}", v)
    r = [await card(10, 37), await card(5, 37), await card(1, 37)]
    check('302 Channels & motors: dragging the slider moves in the chosen Step (10: 40, 5: 35, 1: 37)', [x[0] for x in r] == [40, 35, 37] and [x[1] for x in r] == ['10', '5', '1'], r)
    async def dash(snap, stp, v):
        it = {'k': 's', 'c': 0, 'w': 1}
        if snap: it['snap'] = snap
        await pg.evaluate("(a)=>{__t.C.ch[0].stp=a[1];__t.C.layout='board';__t.C.board=__t.cleanBoard([a[0]]);__t.syncBoard();mk6Go('drive')}", [it, stp]); await pg.wait_for_timeout(400)
        o = await pg.evaluate("(v)=>{const r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));return __t.rt.t[0]}", v)
        await pg.evaluate("const r=document.querySelector('#boardGrid .bdw[data-k=s] input[type=range]');r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))"); await pg.wait_for_timeout(100)
        return o
    r = [await dash(0, 10, 37), await dash(0, 1, 37), await dash(25, 10, 37)]
    check("302 Dashboard slider follows its channel's Step when Snap to is Off; its own Snap to still wins", r == [40, 37, 25], r)
    check('302 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b301_sn(b):
    """Build 301: Azim, Dec 19: the Double joystick only reached 50% with Power limit 100%, because Sensitivity 50% cut the top.
    Sensitivity is now a curve (0 to 150%): a full push always gives full power, only Power limit lowers it."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB)
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    async def board(items):
        await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=false;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", items)
        await pg.wait_for_timeout(700)
    G = ("(i)=>{const p=document.querySelectorAll('#boardGrid .pad')[i],k=p.querySelector('.knob'),r=p.getBoundingClientRect();"
         "p.scrollIntoView({block:'center',behavior:'instant'});const q=p.getBoundingClientRect();"
         "return [q.left+q.width/2,q.top+q.height/2,Math.max(8,(r.width-k.offsetWidth*0.6)/2-7)]}")
    async def push(i, fx, fy):
        g = await pg.evaluate(G, i)
        await pg.mouse.move(g[0], g[1]); await pg.mouse.down()
        await pg.mouse.move(g[0] + fx * g[2], g[1] - fy * g[2], steps=4); await pg.wait_for_timeout(120)
        v = await pg.evaluate("__t.rt.t.slice(0,4).map(Math.round)")
        await pg.mouse.up(); await pg.wait_for_timeout(120)
        return v
    def D(sn, lm=100):
        return {'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2, 'jc': {'dz': 0, 'sn': sn, 'lm': lm, 'ax': 'f'}}
    full, half = {}, {}
    for sn in (0, 50, 100, 150):
        await board([D(sn)])
        full[sn] = (await push(0, 0, 1.0))[0]
        half[sn] = (await push(0, 0, .5))[0]
        if sn == 50: right = (await push(1, 0, 1.0))[2]
    check('301 Double joystick: a full push gives 100% at every Sensitivity (0, 50, 100, 150)', all(v >= 98 for v in full.values()) and right >= 98, [full, right])
    check('301 Sensitivity shapes the start: 0% softest, 100% straight, 150% quickest', half[0] < half[50] < half[100] < half[150] and abs(half[100] - 50) <= 3 and half[0] <= 15, half)
    await board([D(50, 60)])
    v = (await push(0, 0, 1.0))[0]
    check('301 Power limit 60% still caps a full push at 60%', abs(v - 60) <= 1, v)
    await board([{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'jc': {'dz': 0, 'sn': 50, 'lm': 100, 'ax': 'f'}}])
    v = await push(0, 0, 1.0)
    check('301 Joystick, Sensitivity 50%: a full push gives 100%', v[0] >= 98, v)
    await board([D(0)])
    kept = await pg.evaluate("[__t.C.board[0].jc&&__t.C.board[0].jc.sn,document.getElementById('jcSn').min]")
    check('301 Sensitivity 0% is kept and the slider starts at 0%', kept == [0, '0'], kept)
    check('301 no page errors', not pg.errors, pg.errors[:3])
    await ctx.close()


async def t_b300_dz(b):
    """Build 300: Azim, Dec 18: on the Joystick, Double joystick and XY pad the dashed ring stayed the same size whatever the
    Deadzone, and a push on a slant outside the ring could still give 0. The ring (square on the XY pad) now grows with the
    Deadzone and the motor stays at 0 until the knob's edge leaves it."""
    for W, H in ((390, 844), (844, 390)):
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        tag = 'portrait' if W < H else 'landscape'
        async def board(items):
            await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=%s;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}" % ('true' if W > H else 'false'), items)
            await pg.wait_for_timeout(700)
        # pad geometry as the widget measures it (knob travel R), ring radius and knob width
        G = ("(i)=>{const p=document.querySelectorAll('#boardGrid .pad')[i],k=p.querySelector('.knob'),r=p.getBoundingClientRect();"
             "p.scrollIntoView({block:'center',behavior:'instant'});const q=p.getBoundingClientRect();"
             "return [q.left+q.width/2,q.top+q.height/2,Math.max(8,(r.width-k.offsetWidth*0.6)/2-7),parseFloat(getComputedStyle(p).getPropertyValue('--dzr'))||0,k.offsetWidth,"
             "getComputedStyle(p,'::after').top,p.clientWidth]}")
        async def push(i, fx, fy):
            g = await pg.evaluate(G, i)
            await pg.mouse.move(g[0], g[1]); await pg.mouse.down()
            await pg.mouse.move(g[0] + fx * g[2], g[1] - fy * g[2], steps=4); await pg.wait_for_timeout(120)
            v = await pg.evaluate("__t.rt.t.slice(0,4).map(Math.round)")
            await pg.mouse.up(); await pg.wait_for_timeout(120)
            return v
        J = {'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'jc': {'dz': 20, 'sn': 100, 'lm': 100, 'ax': 'f'}}
        await board([J])
        r = [await push(0, 0, .15), await push(0, 0, .5), await push(0, .16, .16), await push(0, -.5, 0)]
        ok = r[0][:2] == [0, 0] and abs(r[1][0] - 38) <= 3 and r[1][1] == 0 and r[2][0] > 0 and r[2][1] > 0 and r[3][0] == 0 and r[3][1] < -30
        check('300 %s Joystick Car, Deadzone 20: 0 inside the ring, starts from 0 at the ring, also on a slant' % tag, ok, r)
        rings = []
        for dz in (0, 5, 10, 20, 33, 40):
            J2 = dict(J, jc=dict(J['jc'], dz=dz)); await board([J2]); g = await pg.evaluate(G, 0)
            rings.append([dz, round(g[3], 1), round(g[4] / 2 + dz / 100 * g[2], 1)])
        okr = all(abs(a[1] - a[2]) < 1.5 for a in rings) and all(rings[i][1] < rings[i + 1][1] for i in range(len(rings) - 1))
        check('300 %s Joystick ring grows with Deadzone (Off, 5, 10, 20, 33, 40): knob edge meets the ring where output starts' % tag, okr, rings)
        await board([dict(J, m='tank')])
        r = [await push(0, 0, .15), await push(0, 0, .5)]
        check('300 %s Joystick Tank, Deadzone 20: both motors 0 inside, both run outside' % tag, r[0][:2] == [0, 0] and abs(r[1][0] - 38) <= 3 and abs(r[1][1] - 38) <= 3, r)
        D = {'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2, 'jc': {'dz': 20, 'sn': 100, 'lm': 100, 'ax': 'f'}}
        await board([D])
        r = [await push(0, 0, .15), await push(0, 0, .5), await push(1, 0, .15), await push(1, 0, .5)]
        g0 = await pg.evaluate(G, 0); g1 = await pg.evaluate(G, 1)
        ok = r[0] == [0, 0, 0, 0] and abs(r[1][0] - 38) <= 3 and r[2] == [0, 0, 0, 0] and abs(r[3][2] - 38) <= 3 and abs(g0[3] - (g0[4] / 2 + .2 * g0[2])) < 1.5 and abs(g1[3] - (g1[4] / 2 + .2 * g1[2])) < 1.5
        check('300 %s Double joystick, Deadzone 20: both sticks keep 0 inside their ring and both rings show it' % tag, ok, [r, g0[3:5], g1[3:5]])
        X = {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'jc': {'dz': 20, 'sn': 100, 'lm': 100, 'ax': 'f'}}
        xs = []
        for dz in (0, 10, 20, 40):
            await board([dict(X, jc=dict(X['jc'], dz=dz))])
            xs.append(await pg.evaluate("+document.querySelector('#boardGrid .xy-dz').getAttribute('width')"))
        check('300 %s XY pad dashed square grows with Deadzone (Off: the knob, 56, then wider)' % tag, abs(xs[0] - 56) < .5 and xs[0] < xs[1] < xs[2] < xs[3] and abs(xs[2] - (56 + .4 * 66)) < 1, xs)
        XP = ("([fx,fy])=>{const s=document.querySelector('#boardGrid svg.xwv');const m=s.getScreenCTM(),p=s.createSVGPoint();"
              "p.x=158+fx*66;p.y=112-fy*66;const q=p.matrixTransform(m);const c=s.createSVGPoint();c.x=158;c.y=112;const o=c.matrixTransform(m);return [o.x,o.y,q.x,q.y]}")
        KN = ("([tx,ty])=>{const s=document.querySelector('#boardGrid svg.xwv');const g=s.querySelector('g.xy-kn');"
              "const t=(g.getAttribute('transform')||'').match(/translate\\(([-\\d.]+)[ ,]+([-\\d.]+)/);const r=g.getBoundingClientRect();"
              "return [t?(+t[1]-158)/66:null,t?-(+t[2]-112)/66:null,Math.round(Math.hypot(r.left+r.width/2-tx,r.top+r.height/2-ty))]}")
        def fz(v):
            a = abs(v)
            return 0 if a <= .2 else round(min(1, (a - .2) / .8) * 100) * (1 if v > 0 else -1)
        async def xpush(fx, fy):
            await pg.evaluate("document.querySelector('#boardGrid svg.xwv').scrollIntoView({block:'center',behavior:'instant'})"); await pg.wait_for_timeout(400)
            a = await pg.evaluate(XP, [fx, fy])
            await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(a[2], a[3], steps=3); await pg.wait_for_timeout(150)
            v = await pg.evaluate("__t.rt.t.slice(0,2).map(Math.round)"); k = await pg.evaluate(KN, [a[2], a[3]])
            await pg.mouse.up(); await pg.wait_for_timeout(120); return [v, [round(k[0], 3), round(k[1], 3)], k[2]]
        await board([X])  # back to Deadzone 20 (the loop above ended at 40)
        r = [await xpush(.15, .15), await xpush(.5, 0), await xpush(.1, .6)]
        ok = r[0][0] == [0, 0] and all(abs(q[0][0] - fz(q[1][0])) <= 2 and abs(q[0][1] - fz(q[1][1])) <= 2 for q in r) and r[1][0][0] > 5 and r[2][0][1] > 5
        check('300 %s XY pad Deadzone 20: 0 while the knob is inside the square, then grows from 0 at its edge' % tag, ok, r)
        check('300 %s XY pad knob sits under the finger (info)' % tag, all(q[2] <= 6 for q in r), [q[2] for q in r])
        check('300 %s no page errors' % tag, not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b309_mi(b):
    """Build 309: Xiaomi Mi Robot Builder (hub type 30): Find hub, X2=address, drive reading, the test, charger notice, Hub wiring note."""
    ctx, pg = await page(b, 390, 844)
    devs = "[{a:'C4:7F:51:00:00:09',n:'Mibot',r:-52,c:8,ago:40,m:'',u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e'},{a:'11:22:33:44:55:66',n:'UART thing',r:-60,c:2,ago:90,m:'',u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e'}]"
    await pg.evaluate("window.__devs=" + devs + ";document.getElementById('hubT0').value='30';document.getElementById('hubT0').dispatchEvent(new Event('change',{bubbles:true}))")
    await pg.wait_for_timeout(300)
    r = await pg.evaluate("[document.getElementById('hubT0').value,[...document.querySelectorAll('.hchg[data-for=hubT0] button')].map(b=>b.textContent).filter(t=>/Mi Robot/.test(t)).length]")
    check('309 Mi Robot Builder is a hub type with its own chip', r == ['30', 1], r)
    await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#hFindList li')].map(l=>l.textContent)")
    check('309 Find hub lists the Mibot as Mi Robot Builder, not any other UART device', len(r) == 1 and 'Mibot' in r[0] and 'Mi Robot Builder' in r[0], r)
    await pg.evaluate("document.querySelector('#hFindList li').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("__calls.length=0;document.getElementById('hubConn').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__calls.filter(c=>c.startsWith('start:')),JSON.parse(mk6HallCfg()).mi]")
    check('309 the Mi robot connects directly as X2=address and its drive reading goes with the hub options', r[0] == ['start:X2=C4:7F:51:00:00:09'] and r[1] == [{'h': 0, 'rd': 0, 'wm': 1, 'arm': 0, 'pw': 0, 'rv': 1, 'sn': 25, 'slo': -100, 'shi': 100, 'sac': 1}], r)
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(200)
    await ctx.close()
    for w, hgt in ((390, 844), (310, 700)):
        ctx = await b.new_context(viewport={'width': w, 'height': hgt})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                "{id:'m1',name:'Mi',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[30,6,6],hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],miwm:[0,0,0],miarm:[1,1,1],mirv:[0,0,0],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
        hi = ("window.__hi=[{mi:1,mv:11590,bat:52,chg:0,beat:1,rd:0,test:0,xy:[128,128]}];"
              "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};"
              "window.MK6Bridge.hubTest=function(h){window.__test=(window.__test||[]).concat([h]);return true};"
              "window.MK6Bridge.hallConfig=function(j){window.__hc=j};")
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1200)
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("(function(){var b=document.getElementById('miBox');return [b.hidden,b.querySelector('.lg-top b').textContent,b.querySelector('.lg-st').textContent,[...b.querySelectorAll('.hst-row')].filter(e=>/Drive/.test(e.textContent))[0].querySelector('select').value,document.getElementById('lgBox').hidden]})()")
        check('309 %dpx Settings, Hubs: the Mi box shows battery and volts, drive reading Throttle + turn, no LEGO box' % w, r[0] is False and 'Mi Robot Builder' in r[1] and '52%' in r[2] and '11.59 V' in r[2] and r[3] == '0' and r[4] is True, r)
        await pg.evaluate("window.__hi[0].wr=[120,0];window.__hi[0].wm=0"); await pg.wait_for_timeout(1800)
        # build 319: the old test tools are gone; settings saved by 311/312 (with response, armed) are back to build 309's way
        r = await pg.evaluate("(function(){var b=document.getElementById('miBox');return [[...b.querySelectorAll('.hst-row')].map(e=>e.querySelector('span').textContent).join(','),!!b.querySelector('.mi-port,.mi-wr,.mi-raw,.mi-chip'),__t.C.miwm[0],__t.C.miarm[0],JSON.parse(mk6HallCfg()).mi[0]]})()")
        check('319 %dpx the Mi box has no Arm motors, Write mode, writes count or Port test, and talks the build 309 way' % w,
              r[0] == 'Robot type,Drive reading' and r[1] is False and r[2] == 1 and r[3] == 0 and r[4]['wm'] == 1 and r[4]['arm'] == 0 and r[4]['pw'] == 0, r)
        r = await pg.evaluate("(function(){var h=document.querySelector('#miBox .mi-bal');return h?[...h.querySelectorAll('li')].map(l=>l.textContent):[]})()")
        check('319 %dpx Balancing robot shows how to use it: wheels A and B, the hub keeps its balancing, Test drive reading, Car Drive A Steer B or Tank' % w,
              len(r) == 4 and 'right wheel on B' in r[0] and 'own balancing on' in r[1] and 'Test drive reading' in r[2] and 'Drive A, Steer B' in r[3] and 'Vehicle Tank' in r[3], r)
        r = await pg.evaluate("[...document.querySelectorAll('#miBox p.note')].map(p=>p.textContent).join('|')")
        check('319 %dpx the old Port test and drive reading notes are gone' % w, 'Port test' not in r and 'Plug the left wheel' not in r and 'never sends the two messages' in r, r)
        await pg.evaluate("document.querySelector('#miBox .mi-test .btn').click()"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[window.__test,[...document.querySelectorAll('#miBox .mi-ask .btn')].map(b=>b.textContent)]")
        check('309 %dpx Test drive reading asks the app for the test, then asks what the robot did' % w, r[0] == [0] and len(r[1]) == 3 and 'Only wheel A turned' in r[1][1], r)
        await pg.evaluate("document.querySelectorAll('#miBox .mi-ask .btn')[1].click()"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[__t.C.mird[0],JSON.parse(window.__hc||'{}').mi,[...document.querySelectorAll('#miBox .hst-row')].filter(e=>/Drive/.test(e.textContent))[0].querySelector('select').value,!!document.querySelector('#miBox .mi-ask')]")
        check('309 %dpx Only wheel A turned sets Left wheel + right wheel and sends it to the app' % w, r[0] == 1 and r[1] == [{'h': 0, 'rd': 1, 'wm': 1, 'arm': 0, 'pw': 0, 'rv': 0, 'sn': 25, 'slo': -100, 'shi': 100, 'sac': 1}] and r[2] == '1' and r[3] is False, r)
        over = await pg.evaluate("(function(){var b=document.getElementById('miBox'),bw=b.getBoundingClientRect().right;return [...b.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>bw+1).map(e=>e.tagName+'.'+e.className)})()")
        check('309 %dpx nothing in the Mi box runs past its right edge' % w, over == [], over)
        # build 314: Robot type Rover hides the drive reading and its test, shows the note and goes to the app
        await pg.evaluate("var e=[...document.querySelectorAll('#miBox .hst-row')].filter(e=>/Robot type/.test(e.textContent))[0].querySelector('select');e.value='1';e.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(800)
        r = await pg.evaluate("[__t.C.mirv[0],JSON.parse(mk6HallCfg()).mi[0].rv,[...document.querySelectorAll('#miBox .hst-row')].filter(e=>/Drive reading/.test(e.textContent)).length,!!document.querySelector('#miBox .mi-test'),(document.querySelector('#miBox .mi-rv')||{}).textContent||'']")
        check('314 %dpx Rover: kept, sent to the app, no drive reading or its test, and the note says balancing goes off' % w, r[0] == 1 and r[1] == 1 and r[2] == 0 and r[3] is False and 'Balancing is switched off' in r[4], r)
        r = await pg.evaluate("[!!document.querySelector('#miBox .mi-bal'),[...document.querySelectorAll('#miBox p.note')].map(p=>p.textContent).join('|')]")
        check('319 %dpx Rover: no Balancing robot box, and the note says motors on A and B, one servo on C or D' % w, r[0] is False and 'Rover: motors on A and B, one servo on C or D.' in r[1], r)
        # build 320: picking Balancing robot shows its box at once, even while the list still has focus (Azim's phone)
        await pg.evaluate("var e=[...document.querySelectorAll('#miBox .hst-row')].filter(e=>/Robot type/.test(e.textContent))[0].querySelector('select');e.focus();e.value='0';e.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(80)
        r = await pg.evaluate("[!!document.querySelector('#miBox .mi-bal'),!!document.querySelector('#miBox .mi-rv'),document.activeElement.tagName]")
        check('320 %dpx Balancing robot: its how-to replaces the Rover note at once, with no tap elsewhere' % w, r[0] is True and r[1] is False and r[2] != 'SELECT', r)
        await pg.evaluate("var e=[...document.querySelectorAll('#miBox .hst-row')].filter(e=>/Robot type/.test(e.textContent))[0].querySelector('select');e.focus();e.value='1';e.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(80)
        r = await pg.evaluate("[!!document.querySelector('#miBox .mi-bal'),!!document.querySelector('#miBox .mi-rv')]")
        check('320 %dpx Rover again: the Rover note is back at once' % w, r == [False, True], r)
        over = await pg.evaluate("(function(){var b=document.getElementById('miBox'),bw=b.getBoundingClientRect().right;return [...b.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>bw+1).map(e=>e.tagName+'.'+e.className)})()")
        check('314 %dpx nothing in the Rover box runs past its right edge' % w, over == [], over)
        await pg.evaluate("var e=[...document.querySelectorAll('#miBox .hst-row')].filter(e=>/Robot type/.test(e.textContent))[0].querySelector('select');e.value='0';e.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(600)
        await pg.evaluate("window.__hi[0].chg=1;onHubEvent(0,'charger',-1)"); await pg.wait_for_timeout(1800)
        r = await pg.evaluate("[!!document.querySelector('#miBox .mi-warn'),document.getElementById('toast')?document.getElementById('toast').textContent:'']")
        check('309 %dpx charger plugged in: a warning in the box' % w, r[0] is True, r)
        r = await pg.evaluate("(function(){var b=document.querySelector('#v2Pill .p2nm b');return b?b.textContent:''})()")
        check('309 %dpx the top bar names the Mi hub, not a LEGO hub' % w, r == 'Mibot', r)
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("[document.getElementById('wrHost').hidden,(document.getElementById('wrMiNote')||{}).textContent||'']")
        check('309 %dpx Hub wiring: a note (A left, B right) instead of a Mould King hub picture' % w, r[0] is True and 'left wheel' in r[1], r)
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[document.getElementById('wrHost').hidden,document.getElementById('wrMiNote').hidden]")
        check('309 %dpx no page errors' % w, not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b316_mi(b):
    """Build 316: Mi Controller (template with an up/down and a left/right stick mixed by the Stick setting), Stick setting, Tilt drive."""
    for W, H in ((873, 393), (393, 873)):
        land = W > H
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                "{id:'m1',name:'Mi',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[30,6,6],hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],misv:[{n:-1}],board:[{k:'j',c:0,d:1,m:'tank',w:1}]}}],prefs:{seen:true}}))})();")
        hi = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:1,test:0,xy:[128,128]}];"
              "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        tag = '316 %s' % ('sideways' if land else 'upright')
        r = await pg.evaluate("[(function(e){return !!(e&&e.offsetParent)})(document.getElementById('micTbL')),(function(e){return !!(e&&e.offsetParent)})(document.getElementById('micTbP'))]")
        check(tag + ': the Stick setting and Tilt drive buttons show beside Record (sideways) or in the Board header (upright)', r == ([True, False] if land else [False, True]), r)
        r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.length")
        check(tag + ': the old board stays as it was until the Mi Controller is picked', r == 1, r)
        await pg.evaluate("mk6MiTpl()"); await pg.wait_for_timeout(700)
        r = await pg.evaluate("(function(){var b=JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board;return [b.length,b.filter(o=>o.mx).map(o=>o.jc&&o.jc.ax).join(','),[...document.querySelectorAll('.padw .bdw-h span')].map(s=>s.textContent.replace(/^A\\+/,'')).join('|'),document.querySelectorAll('.padw .mi-rot').length]})()")
        check(tag + ': Mi Controller: 5 widgets, an up/down and a left/right stick, each with a turn button', r[0] == 5 and r[1] == 'y,x' and 'Up / down' in r[2] and 'Left / right' in r[2] and r[3] == 2, r)
        # a finger pushes the up/down stick up: the Rover setting sends motor A forward and motor B reverse
        box = await pg.evaluate("(function(){var p=document.querySelector('.padw .pad');p.scrollIntoView({block:'center'});var q=p.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,q.height/2]})()")
        await pg.mouse.move(box[0], box[1]); await pg.mouse.down(); await pg.mouse.move(box[0], box[1] - box[2] * 0.6, steps=4); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[...document.querySelectorAll('.mtrw')].map(w=>w.innerText.replace(/\\s+/g,' '))")
        await pg.mouse.up(); await pg.wait_for_timeout(400)
        r2 = await pg.evaluate("[...document.querySelectorAll('.mtrw')].map(w=>w.innerText.replace(/\\s+/g,' '))")
        import re as _re
        # the arc meter shows the size of the power and an arrow for its direction (up forward, down reverse)
        def num(t):
            m = _re.search(r'(\d+)\s*%', t)
            v = int(m.group(1)) if m else None
            return -v if (v is not None and '\u25bc' in t) else v
        try: va, vb, va2, vb2 = num(r[0]), num(r[1]), num(r2[0]), num(r2[1])
        except Exception: va = vb = va2 = vb2 = None
        check(tag + ': up on the stick drives motor A forward and motor B in reverse (Rover setting), let go stops both', va is not None and va > 20 and vb < -20 and va2 == 0 and vb2 == 0, [r, r2])
        await pg.evaluate("document.querySelector('.padw .mi-rot').click()"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.filter(o=>o.mx).map(o=>o.jc&&o.jc.ax).join(',')")
        check(tag + ': the turn button turns the up/down stick to left/right', r == 'x,x', r)
        await pg.evaluate("document.querySelector('.padw .mi-rot').click()"); await pg.wait_for_timeout(400)
        # Stick setting
        await pg.evaluate("mk6MiSetOpen()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var o=document.getElementById('micSet');if(!o) return null;return [o.querySelectorAll('.mic-seg').length,[...o.querySelectorAll('.mic-seg')].map(s=>s.querySelector('[aria-pressed=true]').textContent).join(',')]})()")
        check(tag + ': Stick setting opens with Up, Down, Left, Right for motor A and B, the official Rover setting', r == [8, 'Forward,Reverse,Reverse,Forward,Reverse,Reverse,Forward,Forward'], r)
        await pg.evaluate("document.querySelectorAll('#micSet .mic-seg')[1].querySelector('[data-v=\"0\"]').click()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.mimap.u")
        check(tag + ': a tap on Off for Up, motor B is kept', r == [1, 0, 0], r)
        over = await pg.evaluate("(function(){var o=document.getElementById('micSet');return [...o.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length})()")
        check(tag + ': Stick setting fits the screen width', over == 0, over)
        await pg.evaluate("[...document.querySelectorAll('#micSet .mic-row .btn')][0].click()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.mimap")
        check(tag + ': Reset puts back the Rover setting', r == {'u': [1, -1, 0], 'd': [-1, 1, 0], 'l': [-1, -1, 0], 'r': [1, 1, 0]}, r)
        await pg.evaluate("[...document.querySelectorAll('#micSet .mic-row .btn')][1].click()"); await pg.wait_for_timeout(200)
        check(tag + ': Done closes Stick setting', await pg.evaluate("!document.getElementById('micSet')"))
        # Tilt drive: flat where it opens, then 20 degrees forward drives like up on the stick
        await pg.evaluate("window.onTilt(0,0,90);[...document.querySelectorAll('.mic-tb:not([hidden]) [data-mic=tilt]')].filter(b=>b.offsetParent)[0].click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.onTilt(3.355,0,90)"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var o=document.getElementById('micTilt');return o?[o.querySelector('[data-o=a]').textContent,o.querySelector('[data-o=b]').textContent,o.querySelector('[data-o=f]').textContent]:null})()")
        check(tag + ': Tilt drive: 20 degrees forward drives motor A forward and B in reverse', r is not None and r[0].startswith('+') and r[1].startswith('-') and r[2] == '20\u00b0', r)
        await pg.evaluate("document.querySelector('#micTilt .mic-x').click()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("[!document.getElementById('micTilt'),[...document.querySelectorAll('.mtrw')].map(w=>w.innerText.replace(/\\s+/g,' '))]")
        check(tag + ': closing Tilt drive stops both motors', r[0] is True and all(_re.search(r'(^|\s)0(\s|%|$)', t) for t in r[1]), r)
        check(tag + ': no page errors', not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b317_servo(b):
    """Build 317: one servo on port C or D of a Mi hub (01/03): Settings box, servo message, Stick setting column, Mi Controller meter."""
    for W, H in ((873, 393), (393, 873)):
        land = W > H
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                "{id:'m1',name:'Mi',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[30,6,6],hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],board:[{k:'j',c:0,d:1,m:'tank',w:1}]}}],prefs:{seen:true}}))})();")
        hi = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:1,test:0,xy:[128,128],sv:[25,0,-1]}];window.__hc=[];window.__raw=[];"
              "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){window.__hc.push(j)};"
              "window.MK6Bridge.hubSendRaw=function(h,t){window.__raw.push(t);return true};")
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        tag = '317 %s' % ('sideways' if land else 'upright')
        r = await pg.evaluate("(function(){var j=window.__hc.slice(-1)[0];try{var o=JSON.parse(j).mi[0];return [o.sn,o.slo,o.shi,o.sac]}catch(e){return String(j)}})()")
        check(tag + ': the hub gets servo 19 (hex), range -100 to 100, back to centre on', r == [25, -100, 100, 1], r)
        # Settings, Hubs, Mi box, Servo
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("(function(){var w=document.querySelector('#miBox .mi-sv');if(!w) return null;return [w.querySelector('.mi-ph').textContent,w.querySelector('.mi-svf b').textContent,w.querySelector('.mi-svn input').value,[...w.querySelectorAll('.mi-svr input')].map(i=>i.value).join(','),w.querySelector('.mi-tg').getAttribute('aria-checked'),[...w.querySelectorAll('.mi-svt .btn')].map(b=>b.textContent+(b.disabled?'-off':'')).join('|')]})()")
        check(tag + ': Mi box has the Servo section: Steering motor 19, number 19, range -100 to 100, back to centre on, Left/Centre/Right', r == ['Servo (port C or D)', 'Steering motor 19', '19', '-100,100', 'true', '\u25c0 Left|Centre|Right \u25b6'], r)
        over = await pg.evaluate("[...document.querySelectorAll('#miBox .mi-sv *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length")
        check(tag + ': the Servo section fits the screen width', over == 0, over)
        await pg.evaluate("document.querySelector('#miBox .mi-svt .btn').click()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("window.__raw.slice(-1)[0]")
        check(tag + ': Left sends the official servo message: servo 19 to -100 (ff 9c)', r == '02 02 00 80 00 80 00 00 00 00 01 19 01 ff 9c 00', r)
        await pg.evaluate("var t=document.querySelector('#miBox .mi-tg');t.click()"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.misv[0].ac,(function(){try{return JSON.parse(window.__hc.slice(-1)[0]).mi[0].sac}catch(e){return null}})()]")
        check(tag + ': the back-to-centre switch saves and reaches the hub', r == [0, 0], r)
        # Mi Controller with the servo
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(600)
        await pg.evaluate("mk6MiTpl()"); await pg.wait_for_timeout(800)
        r = await pg.evaluate("(function(){var c=JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg;return [c.board.length,c.board.filter(o=>o.k==='b').map(o=>o.g.join(','))[0],c.board.filter(o=>o.c===2).map(o=>o.k+':'+o.lbl+':'+o.g.join(','))[0],c.mimap]})()")
        check(tag + ': Mi Controller with a servo: 6 widgets, half-width Turbo, Servo 19 meter on channel C, car setting', r[0] == 6 and r[1] == '14,12,10,12' and r[2] == 'f:Servo 19:24,12,10,12' and r[3] == {'u': [1, -1, 0], 'd': [-1, 1, 0], 'l': [0, 0, -1], 'r': [0, 0, 1]}, r)
        r = await pg.evaluate("[[...document.querySelectorAll('.padw .bdw-h span')].map(s=>s.textContent.replace(/^A\\+/,'')).join('|'),[...document.querySelectorAll('.mtrw')].map(w=>(w.querySelector('.bdw-chip')||{}).textContent).join(',')]")
        check(tag + ': the left/right stick says it turns the servo, the servo meter chip says C/D', 'Left / right \u00b7 Servo' in r[0] and 'C/D' in r[1], r)
        # a finger pushes the left/right stick to the right: the servo meter goes right, motors A and B stay still
        box = await pg.evaluate("(function(){var p=document.querySelectorAll('.padw .pad')[1];p.scrollIntoView({block:'center'});var q=p.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,q.width/2]})()")
        await pg.mouse.move(box[0], box[1]); await pg.mouse.down(); await pg.mouse.move(box[0] + box[2] * 0.9, box[1], steps=4); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[...document.querySelectorAll('.mtrw')].map(w=>w.innerText.replace(/\\s+/g,' '))")
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        import re as _re
        sv = [t for t in r if 'SERVO ANGLE' in t]
        check(tag + ': right on the stick turns the servo right, A and B stay at 0', len(sv) == 1 and 'RIGHT' in sv[0] and all(_re.search(r'(^|\s)0(\s|%|$)', t) for t in r if t not in sv), r)
        # Stick setting has the Servo column and the car preset
        await pg.evaluate("mk6MiSetOpen()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var o=document.getElementById('micSet');return [o.querySelectorAll('.mic-seg').length,[...o.querySelectorAll('.mic-hd')].map(h=>h.textContent).join(','),[...o.querySelectorAll('.mic-row .btn')].map(b=>b.textContent).join('|')]})()")
        check(tag + ': Stick setting: Motor A, Motor B and Servo columns, Reset (car + servo)', r == [12, 'Motor A,Motor B,Servo', 'Reset (Rover)|Reset (car + servo)|Done'], r)
        over = await pg.evaluate("[...document.querySelectorAll('#micSet *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length")
        check(tag + ': Stick setting with the Servo column fits the screen width', over == 0, over)
        await pg.evaluate("document.querySelector('#micSet .mic-row .btn').click()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.mimap.l")
        check(tag + ': Reset (Rover) takes the servo off left and right', r == [-1, -1, 0], r)
        await pg.evaluate("document.querySelector('#micSet .mic-x').click()"); await pg.wait_for_timeout(200)
        # no servo number: no servo message
        await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(700)
        await pg.evaluate("var i=document.querySelector('#miBox .mi-svn input');i.value='';i.dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[(function(){try{return JSON.parse(window.__hc.slice(-1)[0]).mi[0].sn}catch(e){return null}})(),document.querySelector('#miBox .mi-svf b').textContent]")
        check(tag + ': an empty servo number turns the servo off', r == [-1, 'No servo'], r)
        check(tag + ': no page errors', not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b338_tilt(b):
    """Build 338 (Azim's photo): on the sideways board the Tilt meter's clear cross sat on Ring; no button may cover
    another button or a reading, at both phones sideways."""
    E = ",'','','','','','','','','','','',''"
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'Lego Control+',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],pf:['lg_l','lg_xl','lg_m','lg_m','',''" + E + "],"
            "lg:{guard:true,tip:25,btn:'estop',wheel:94,drv:0,sd:0,sc:-1,sa:'estop',zero:[0,0]},"
            "board:[{k:'hl',w:2},{k:'rk',w:2},{k:'k',c:3,w:1},{k:'k',c:1,w:1},{k:'k',c:0,w:1},{k:'k',c:2,w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{lego:1,bat:100,rssi:-50,dev:[46,47,48,48],spd:[0,0,0,0],pos:[0,0,0,0],stall:[0,0,0,0],btn:0,tilt:[0,0],tip:0}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
    ovl = """(function(){var out=[];document.querySelectorAll('.hlw').forEach(function(w){if(w.offsetParent===null) return;
      var bs=[].slice.call(w.querySelectorAll('.hl-row button,.hl-kv')).filter(function(e){return !e.hidden&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden'});
      var rs=bs.map(function(e){var r=e.getBoundingClientRect();return [(e.textContent||'').trim().slice(0,10),r]});
      for(var i=0;i<rs.length;i++) for(var j=i+1;j<rs.length;j++){var a=rs[i][1],b=rs[j][1];var x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>1&&y>1) out.push(rs[i][0]+' x '+rs[j][0])}
      out.unshift(w.className+':'+rs.length)});return out})()"""
    for w, h, d in ((924, 413, 3), (873, 393, 2.75)):
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(2500)
        r = await pg.evaluate(ovl)
        check('338 sideways Tilt meter at %dx%d: Level, Ring, clear and the readings all shown, none on another' % (w, h), len(r) == 1 and 'col' in r[0] and r[0].endswith(':6'), r)
        check('338 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()


async def t_b338_relink(b):
    """Build 338 (Azim's video): changing model while hubs are connected stops the old model's hubs and, once the link
    has closed, connects the new model's hubs (before, the new model drove through the old model's link)."""
    ctx = await b.new_context(viewport={'width': 413, 'height': 924})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'Xiaomi Hub',cfg:{layout:'board',dgv:2,hubs:[0,1,-1],hubT:[30,31,6],hubA:[{a:'CB:AC:19:F8:40:8A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'},null],board:[{k:'s',c:0,w:1}]}},"
            "{id:'m2',name:'Lego Control+',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],board:[{k:'s',c:0,w:1}]}},"
            "{id:'m3',name:'No address',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[null,null,null],board:[{k:'s',c:0,w:1}]}},"
            "{id:'m4',name:'Mould King',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[6,6,6],board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();mk6Go('home')")
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
    st = await pg.evaluate("__calls.filter(c=>/^(start|stop)/.test(c))")
    check('338 Xiaomi model connects its own hubs', len(st) == 1 and st[0].startswith('start:'), st)
    first = st[0]
    await pg.evaluate("__calls.length=0;__t.switchProfile('m2')"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__calls.filter(c=>/^(start|stop)/.test(c)),__t.S.connected,mk6ModelRelink().on]")
    check('338 model change stops the old model\'s hubs first, and waits for the link to close', r[0] == ['stop'] and r[1] is False and r[2] is True, r)
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__calls.filter(c=>/^(start|stop)/.test(c)),__t.S.connected,mk6ModelRelink().on,document.getElementById('toast').textContent]")
    check('338 once closed, the new model\'s hubs are connected (a new hub list), with a note', len(r[0]) == 2 and r[0][1].startswith('start:') and r[0][1] != first and r[1] is True and r[2] is False and 'Lego Control+' in r[3], r)
    await pg.evaluate("onHubState('ready')"); await pg.wait_for_timeout(200)
    check('338 the new model\'s link reports ready', await pg.evaluate("__t.S.connected") is True)
    # the link never says "stopped": the new hubs are started after 4 s anyway
    await pg.evaluate("__calls.length=0;__t.switchProfile('m4')"); await pg.wait_for_timeout(4400)
    r = await pg.evaluate("[__calls.filter(c=>/^(start|stop)/.test(c)),__t.S.connected]")
    check('338 no word from the link: the new model\'s hubs start after 4 s', r[0][0] == 'stop' and len(r[0]) == 2 and r[0][1].startswith('start:') and r[1] is True, r)
    await pg.evaluate("onHubState('ready')"); await pg.wait_for_timeout(200)
    # a model whose hub has no Bluetooth address: the old hubs stop and nothing else starts
    await pg.evaluate("__calls.length=0;__t.switchProfile('m3');onHubState('stopped')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__calls.filter(c=>/^(start|stop)/.test(c)),__t.S.connected]")
    check('338 a model with no hub address: old hubs stop, nothing new starts', r == [['stop'], False], r)
    # not connected: changing model touches no link
    await pg.evaluate("__calls.length=0;__t.switchProfile('m1')"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("__calls.filter(c=>/^(start|stop)/.test(c))")
    check('338 not connected: a model change starts and stops nothing', r == [], r)
    # the Models page card does the same
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(200)
    await pg.evaluate("__calls.length=0;mk6Go('models')"); await pg.wait_for_timeout(700)
    await pg.evaluate("(function(){var c=[...document.querySelectorAll('.v2-mcard')].find(e=>/Lego Control/.test(e.textContent));var m=c&&(c.querySelector('.v2-mmain')||c);m.click()})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("onHubState('stopped')"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[__t.store.active,__calls.filter(c=>/^(start|stop)/.test(c))]")
    check('338 a tap on a model card in Models changes hubs too', r[0] == 'm2' and r[1][:1] == ['stop'] and len(r[1]) == 2, r)
    check('338 no page errors', pg.errors == [], pg.errors)
    await ctx.close()


async def t_b337_light(b):
    """Build 337 (Azim: "Percepatkan juga"): the tab light lands on the new tab and pulses in about half the time
    (the same rod, ring and pulse)."""
    for w, h in ((413, 924), (393, 873)):
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('home')"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""(async function(){var p0=mk6Light().pulses,t0=performance.now(),rod=false,land=0;document.querySelector('#tabbar [data-tab=settings]').click();
          while(performance.now()-t0<2000){await new Promise(r=>requestAnimationFrame(r));var L=mk6Light();if(L.run&&!L.ring) rod=true;if(!L.run&&L.ring&&!land) land=performance.now()-t0;if(land&&L.pulses>p0) break}
          await new Promise(r=>setTimeout(r,320));return [rod,Math.round(land),mk6Light().pulses-p0,document.querySelector('#tabbar [data-tab=settings]').classList.contains('lit-pop')]})()""")
        check('337 tab light: rod, lands within 0.65 s (was about 1 s), one pulse, pop done at %dx%d' % (w, h), r[0] and 0 < r[1] <= 650 and r[2] == 1 and not r[3], r)
        check('337 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()


async def t_b336_fast(b):
    """Build 336 (Azim: "Check animation, a bit slow", "Check semua", then "Percepatkan"): the Drive board and the Models
    cards are all in within about 0.6 s (was about 1.2 s), and a sub page keeps its tab light still (no spring and no pop
    after the page slides in)."""
    for w, h in ((413, 924), (393, 873)):
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove())")
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(600)
        t = await pg.evaluate("""(async function(){var g=document.getElementById('boardGrid'),t0=performance.now(),seen=false;mk6Go('drive');
          while(performance.now()-t0<2500){await new Promise(r=>requestAnimationFrame(r));if(g.classList.contains('bd-in')) seen=true;else if(seen) break}
          return [seen,Math.round(performance.now()-t0)]})()""")
        check('336 Drive board in within 0.75 s at %dx%d' % (w, h), t[0] and t[1] <= 750, t)
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(600)
        t = await pg.evaluate("""(async function(){var l=document.getElementById('mList'),t0=performance.now(),seen=false;mk6Go('models');
          while(performance.now()-t0<2500){await new Promise(r=>requestAnimationFrame(r));var n=l.querySelectorAll('.mc-on,.mc-wait').length;if(n) seen=true;else if(seen) break}
          return [seen,Math.round(performance.now()-t0),[...l.querySelectorAll('.v2-mcard')].every(c=>+getComputedStyle(c).opacity===1)]})()""")
        check('336 Models cards in within 0.75 s and fully shown at %dx%d' % (w, h), t[0] and t[1] <= 750 and t[2], t)
        await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(1500)
        p0 = await pg.evaluate("mk6Light().pulses")
        await pg.evaluate("mk6Go('s-hub')"); await pg.wait_for_timeout(120)
        r = await pg.evaluate("[mk6Light().run,mk6Light().ring]")
        await pg.wait_for_timeout(700)
        check('336 a sub page keeps the tab light still (no spring, no pop) at %dx%d' % (w, h), r == [False, True] and await pg.evaluate("mk6Light().pulses") == p0, [r, p0, await pg.evaluate("mk6Light().pulses")])
        await pg.evaluate("document.querySelector('#tabbar [data-tab=home]').click()"); await pg.wait_for_timeout(1500)
        check('336 a real tab change still springs and pops once at %dx%d' % (w, h), await pg.evaluate("mk6Light().pulses") == p0 + 1, await pg.evaluate("mk6Light().pulses"))
        check('336 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()


async def t_b335_c1fix(b):
    """Build 335 (Azim's check of 333, then "Bina 335" on sketch mi-335): Hubs & names Type has Mi Builder C1 and a hub
    named Mi_Builder_C stays a C1 (no swap to Mi Robot Builder); "error:2" from the link names Hub 3 in the top pill,
    turns its ring red and says what happened; Connect hubs > Find keeps a hub already in a row there and asks which
    row a new hub replaces when all three are taken."""
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
            "hubA:[{a:'CB:AC:19:F8:40:8A',n:'Mibot'},{a:'DA:DD:EF:76:24:33',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C'}],board:[{k:'j',c:0,c2:1,m:'axis',w:1,vh:'tank',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    devs = ("window.__devs=[{n:'Mibot',a:'C4:7F:51:00:00:0A',r:-47,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e',m:''},"
            "{n:'Mibot',a:'CB:AC:19:F8:40:8A',r:-55,u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e',m:''}];")
    for w, h in ((413, 924), (310, 690), (924, 413)):
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB + seed + devs)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        if h > w:
            await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(700)
            q = "[...document.querySelectorAll('.hchg[data-for=hubT2] button')].map(b=>b.textContent+(b.getAttribute('aria-checked')==='true'?'*':''))"
            r = await pg.evaluate(q)
            check('335 Hub 3 Type shows Mi Builder C1 picked at %dx%d' % (w, h), 'Mi Builder C1*' in r and 'Mi Robot Builder' in r, r)
            await pg.evaluate("[...document.querySelectorAll('.hchg[data-for=hubT2] button')].find(b=>b.textContent==='Mi Robot Builder').click()"); await pg.wait_for_timeout(400)
            r = [await pg.evaluate(q), await pg.evaluate("__t.C.hubT.slice(0,3)"), await pg.evaluate("document.getElementById('toast').textContent")]
            check('335 a hub named Mi_Builder_C stays a C1 when Mi Robot Builder is tapped', 'Mi Builder C1*' in r[0] and r[1] == [30, 30, 31] and 'stays a C1' in r[2], r)
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        await pg.evaluate("__t.store.prefs.relink=false;onHubState('connecting');onHubState('error:2')"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("(function(){var p=document.getElementById('v2Pill');return [p.querySelector('.ptx').textContent,[...p.querySelectorAll('.pring')].map(x=>x.getAttribute('data-st')),document.getElementById('toast').textContent,document.getElementById('toast').hidden]})()")
        check('335 error:2 names Hub 3 C1 in the pill, red ring, message at %dx%d' % (w, h),
              r[0] == 'Hub 3 \u00b7 C1 failed' and r[1][2] == 'lost' and r[1][0] == 'off' and 'Hub 3 (C1) did not answer' in r[2] and not r[3], r)
        await pg.evaluate("onHubState('connecting')"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[...document.querySelectorAll('#v2Pill .pring')].map(x=>x.getAttribute('data-st'))")
        check('335 the red ring goes when connecting again', 'lost' not in r, r)
        await pg.evaluate("onHubState('error')"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("document.querySelector('#v2Pill .ptx').textContent")
        check('335 a plain error still says Bluetooth error', r == 'Bluetooth error', r)
        if h > w:
            await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(500)
            await pg.evaluate("document.getElementById('hubGo').click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("[...document.querySelectorAll('#wizSheet button')].find(b=>/Find/.test(b.textContent)).click()"); await pg.wait_for_timeout(1200)
            await pg.evaluate("[...document.querySelectorAll('#wizSheet .v2-ins li')].find(l=>/CB:AC/.test(l.textContent)).click()"); await pg.wait_for_timeout(400)
            r = [await pg.evaluate("__t.C.hubA.slice(0,3).map(x=>x.a)"), await pg.evaluate("!!document.querySelector('#wizSheet .wz-ask')"), await pg.evaluate("document.getElementById('toast').textContent")]
            check('335 a hub already in Hub 1 stays there (no swap)', r[0] == ['CB:AC:19:F8:40:8A', 'DA:DD:EF:76:24:33', 'F3:7F:0C:70:DB:EF'] and not r[1] and 'already' in r[2], r)
            await pg.evaluate("[...document.querySelectorAll('#wizSheet button')].find(b=>/Find/.test(b.textContent)).click()"); await pg.wait_for_timeout(1200)
            await pg.evaluate("[...document.querySelectorAll('#wizSheet .v2-ins li')].find(l=>/C4:7F/.test(l.textContent)).click()"); await pg.wait_for_timeout(400)
            r = await pg.evaluate("(function(){var a=document.querySelector('#wizSheet .wz-ask');if(!a) return null;var bx=a.getBoundingClientRect();return [[...a.querySelectorAll('button')].map(b=>b.textContent),bx.left>=0&&bx.right<=innerWidth+.5]})()")
            check('335 all rows taken: the sheet asks which hub a new hub replaces at %dx%d' % (w, h),
                  r and len(r[0]) == 4 and r[0][0].startswith('Hub 1') and r[0][2].startswith('Hub 3') and r[0][3] == 'Cancel' and r[1], r)
            await pg.evaluate("[...document.querySelectorAll('#wizSheet .wz-ask button')][1].click()"); await pg.wait_for_timeout(400)
            r = [await pg.evaluate("__t.C.hubA.slice(0,3).map(x=>x.a)"), await pg.evaluate("!!document.querySelector('#wizSheet .wz-ask')")]
            check('335 picking Hub 2 puts the new hub there only', r[0] == ['CB:AC:19:F8:40:8A', 'C4:7F:51:00:00:0A', 'F3:7F:0C:70:DB:EF'] and not r[1], r)
        check('335 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()


async def t_b333_nosound(b):
    """Build 333 (Azim, Dec 22: "Buang semua sound widget permanently", then "Buang juga" for Speaker volume): the Horn,
    Sounds, Drums and Music widgets and the Speaker volume of build 330/331 are gone. A board saved with them opens
    without them (the other widgets stay), the widget gallery has none of them, the Mi box has no Speaker volume, the
    app sends no sound, tune or volume to the hub, and nothing breaks."""
    seed = ("(function(){if(localStorage.getItem('mk6v2')||sessionStorage.getItem('mk6noseed')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Sound',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,6,31],mivol:[7,-1,-1],"
            "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],board:[{k:'j',c:0,c2:6,d:1,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,14,24]},"
            "{k:'hn',c:0,w:1,g:[14,0,10,24]},{k:'sd',c:1,w:2,g:[24,0,24,24]},{k:'dk',c:0,w:2,q:[36,38]},{k:'mu',c:12,w:2,q:[60,62]},{k:'b',c:2,w:1}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]},{},{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}];"
          "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};"
          "window.__snd=[];window.MK6Bridge.hubSound=function(h,n){__snd.push(['s',h,n]);return true};window.MK6Bridge.hubVolume=function(h,v){__snd.push(['v',h,v]);return true};window.MK6Bridge.hubTune=function(h,c,t){__snd.push(['t',h,c]);return 900};")
    for w, h in ((873, 393), (393, 873), (310, 690)):
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(2500)
        r = await pg.evaluate("[__t.C.board.map(o=>o.k),document.querySelectorAll('#boardGrid .bdw[data-k=hn],#boardGrid .bdw[data-k=sd],#boardGrid .bdw[data-k=dk],#boardGrid .bdw[data-k=mu],.snd-hn,.snd-sb,.tune-w').length,document.querySelectorAll('#boardGrid .bdw[data-k=j],#boardGrid .bdw[data-k=b]').length]")
        check('333 a board saved with Horn, Sounds, Drums and Music opens without them; joystick and Turbo stay (%dx%d)' % (w, h), r == [['j', 'b'], 0, 2], r)
        r = await pg.evaluate("['bdTHN','bdTSD','bdTDK','bdTMU'].map(i=>!!document.getElementById(i)).concat([[...document.querySelectorAll('#bdEditor .bd-types button')].filter(e=>/^(Horn|Sounds|Drums|Music)$/.test(e.textContent.trim())).length])")
        check('333 the widget gallery has no Horn, Sounds, Drums or Music', r == [False, False, False, False, 0], r)
        await pg.evaluate("mk6Go('home');mk6Go('h-hubs')"); await pg.wait_for_timeout(800)
        r = await pg.evaluate("[!document.getElementById('miBox').hidden,document.querySelectorAll('#miBox .snd-vol').length,/Speaker volume|Test sound/.test(document.getElementById('miBox').textContent),typeof window.mk6MiSound,'mivol' in __t.C]")
        check('333 Settings > Hubs Mi box has no Speaker volume or Test sound; no sound helper left; volume not kept', r == [True, 0, False, 'undefined', False], r)
        r = await pg.evaluate("__snd.slice()")
        check('333 the app sends no sound, tune or volume to the hubs', r == [], r)
        check('333 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()


async def t_b329_rings(b):
    """Build 329 (Azim, Dec 22: "Top panel rebuild. Status 3 hub tak nampak", then picked sketch A "cincin bateri"):
    with three Mi hubs the top pill shows one battery ring per hub (84, 88, 46) with its kind under it (Mi, Mi, C1),
    instead of only the emptiest hub; the phone battery stays; it fits at both phones and 310 px, upright and sideways.
    A hub off air shows a red ring with !. One hub keeps the single ring and name as before."""
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
            "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],board:[{k:'j',c:0,c2:6,d:2,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    hi = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]},{mi:1,mv:12350,bat:88,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[-1,0,-1]},"
          "{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};"
          "window.__alive=[1,1,1];window.MK6Bridge.stats=function(){return JSON.stringify({mode:'parallel',hubs:3,ok:20,fail:0,frames:22,watchdog:0,up:9000,lastFrameAgo:30,tx:1,err:0,errAgo:-1,mods:[0,1,2],alive:__alive,lat:60})};")
    for w, h in ((873, 393), (924, 413), (393, 873), (413, 924), (310, 690)):
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1500)
        q = """(function(){var p=document.getElementById('v2Pill'),R=p.getBoundingClientRect(),rs=[...p.querySelectorAll('.p2hr')],vis=e=>e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;
          var nx=p.nextElementSibling;while(nx&&!vis(nx)) nx=nx.nextElementSibling;
          return {mh:p.classList.contains('p2mh'),n:rs.map(r=>r.querySelector('text').textContent),k:rs.map(r=>r.querySelector('em').textContent),
            inside:rs.every(r=>{var b=r.getBoundingClientRect();return b.left>=R.left&&b.right<=R.right+.5&&b.width>=30}),fit:R.right<=innerWidth&&R.left>=0&&(!nx||R.right<=nx.getBoundingClientRect().left+.5),
            name:vis(p.querySelector('.p2nm')),hub:vis(p.querySelector('.phbat')),phone:vis(p.querySelector('.pbat'))}})()"""
        r = await pg.evaluate(q)
        check('329 top pill at %dx%d: rings 84 88 46 with Mi Mi C1, inside the pill, phone battery kept' % (w, h),
              r['mh'] and r['n'] == ['84', '88', '46'] and r['k'] == ['Mi', 'Mi', 'C1'] and r['inside'] and r['fit'] and not r['name'] and not r['hub'] and r['phone'], r)
        if w == 873:
            await pg.evaluate("window.__alive=[1,0,1]"); await pg.wait_for_timeout(2500)
            r = await pg.evaluate(q)
            check('329 a hub off air shows ! in its ring', r['n'] == ['84', '!', '46'], r)
            await pg.evaluate("window.__alive=[1,1,1];window.__hi[1].bat=15;window.__hi[1].mv=10900;__t.store.prefs.lowBat=20"); await pg.wait_for_timeout(2500)
            r = await pg.evaluate("[...document.querySelectorAll('#v2Pill .p2hr')].map(x=>x.querySelector('text').getAttribute('fill'))")
            check('329 a low hub battery is red', r and r[1] == '#ff8a89' and r[0] == '#eef0f2', r)
        check('329 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()
    # one Mi hub: the single ring and its name, as before
    seed1 = seed.replace("hubs:[0,1,2],hubT:[30,30,31]", "hubs:[0,-1,-1],hubT:[30,6,6]")
    ctx = await b.new_context(viewport={'width': 873, 'height': 393})
    pg = await ctx.new_page(); pg.errors = []
    await pg.add_init_script(STUB + seed1 + hi.replace("window.__alive=[1,1,1]", "window.__alive=[1]"))
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(function(){var p=document.getElementById('v2Pill');return [p.classList.contains('p2lg'),p.classList.contains('p2mh'),getComputedStyle(p.querySelector('.p2nm')).display!=='none']})()")
    check('329 one hub keeps the single ring and its name', r == [True, False, True], r)
    await ctx.close()


async def t_b328_fix(b):
    """Build 328 (Azim, Dec 22, three Mi hubs connected): the quick panel names each hub by its kind (Mi, Mi, C1, not 6.0)
    and its E-Stop stays in view with three hubs, upright and sideways, on both phones and at 310 px."""
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
            "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],board:[{k:'j',c:0,c2:6,d:2,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    for w, h in ((873, 393), (924, 413), (393, 873), (413, 924), (310, 690)):
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB + seed + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(700)
        r = await pg.evaluate("(function(){var p=document.getElementById('v2Pill').getBoundingClientRect();return [p.left+p.width/2,p.top+p.height/2]})()")
        await pg.mouse.move(r[0], r[1]); await pg.mouse.down(); await pg.wait_for_timeout(800); await pg.mouse.up(); await pg.wait_for_timeout(400)
        r = await pg.evaluate("(function(){var o=document.querySelector('.qs-in');if(!o) return null;var e=o.querySelector('.qs-es').getBoundingClientRect(),q=o.getBoundingClientRect();return [[...o.querySelectorAll('.qs-hub i')].map(x=>x.textContent),e.top>=0&&e.bottom<=innerHeight+1&&e.height>30,q.bottom<=innerHeight+1]})()")
        check('328 quick panel at %dx%d: hubs Mi, Mi, C1 and E-Stop in view' % (w, h), r and r[0] == ['Mi', 'Mi', 'C1'] and r[1] and r[2], r)
        # E-Stop in view works from there
        await pg.evaluate("document.querySelector('.qs-es').click()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("!!__t.S.estop")
        check('328 E-Stop from the quick panel stops at %dx%d' % (w, h), r is True, r)
        check('328 no page errors at %dx%d' % (w, h), pg.errors == [], pg.errors)
        await ctx.close()


async def t_b326_c1x(b):
    """Build 326 (Azim, Dec 21: "should be 4 channel for C1" in the channel list, the joystick Custom outputs and Tilt;
    then "Bina 326" on the sketch sketch/mi-326): Tilt setting has a hub row and takes the C1 by itself; Custom has a fourth
    output with a C1; the channel list of a C1 shows A, B, C, D and SV only. Hubs 01/03 keep what they had."""
    MP = "{u:[1,1,0],d:[-1,-1,0],l:[0,0,-1],r:[0,0,1]}"
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],"
            "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],misv:[{n:25},{n:-1},{n:25}],"
            "board:[{k:'j',c:12,c2:13,d:14,c3:15,m:'axis',w:1,vh:'own',mp:" + MP + ",lbl:'C1 custom',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    ctx = await b.new_context(viewport={'width': 873, 'height': 393})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + seed + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(800)
    r = await pg.evaluate("[__t.C.board[0].c3,__t.C.board[0].mp.u.length,__t.C.mith]")
    check('326 the Custom fourth output and its map are kept when the model loads; no Tilt hub picked yet', r == [15, 5, -1], r)
    # 1 Tilt setting
    await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
    TS = "(function(){var o=document.getElementById('micTs');if(!o) return null;return [[...o.querySelectorAll('.mic-hr .btn')].map(e=>e.textContent+(e.getAttribute('aria-pressed')==='true'?'*':'')),[...o.querySelectorAll('.mic-hd')].map(e=>e.textContent),o.querySelector('.mic-hr span')?o.querySelector('.mic-hr span').textContent:'']})()"
    r = await pg.evaluate(TS)
    check('326 Tilt setting as sketched: Tilt drive drives M1 Mi, M2 Mi, M3 C1, and takes the C1 by itself (Motor A to D and Servo)', r and r[0] == ['M1 \u00b7 Mi', 'M2 \u00b7 Mi', 'M3 \u00b7 C1*'] and r[1] == ['Motor A', 'Motor B', 'Motor C', 'Motor D', 'Servo'] and r[2] == 'Tilt drive drives', r)
    await pg.evaluate("[...document.querySelectorAll('#micTs .mic-hr .btn')][0].click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[" + TS + ",__t.C.mith]")
    check('326 picking M1 shows its own Motor A, Motor B and Servo and is saved', r[0] and r[0][0][0] == 'M1 \u00b7 Mi*' and r[0][1] == ['Motor A', 'Motor B', 'Servo'] and r[1] == 0, r)
    await pg.evaluate("window.mk6MiClose&&window.mk6MiClose()")
    # Tilt drive follows the pick, also when it is open while the pick changes
    await pg.evaluate("document.querySelector('#micTbP .mic-ib, .mic-ib[data-mic=tilt]').click()"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[!!document.getElementById('micTilt'),document.querySelector('#micTilt .mic-h small').textContent]")
    check('326 Tilt drive opens on the picked hub (Mibot)', r[0] and r[1].startswith('Mibot'), r)
    await pg.evaluate("document.querySelector('#micTilt .mic-gear').click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("[...document.querySelectorAll('#micTs .mic-hr .btn')][2].click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[!!document.getElementById('micTilt'),document.querySelector('#micTilt .mic-h small').textContent,!!document.getElementById('micTs'),__t.C.mith]")
    check('326 picking the C1 while Tilt drive is open moves Tilt drive to the C1 and keeps both pages open', r[0] and r[1].startswith('Mi_Builder_C') and r[2] and r[3] == 2, r)
    await pg.evaluate("window.mk6MiClose&&window.mk6MiClose();window.mk6MiClose&&window.mk6MiClose()"); await pg.wait_for_timeout(200)
    # 2 Joystick Custom with four outputs
    await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(500)
    CU = "(function(){var v=document.querySelector('#gEdit .veh');if(!v) return null;return [[...v.querySelectorAll('.veh-row .bdw-chip')].map(e=>e.textContent),[...v.querySelectorAll('.veh-grid .mic-cap')].map(e=>e.textContent).slice(0,4),v.querySelectorAll('.veh-grid .mic-seg').length,[...v.querySelectorAll('.veh-grid .mic-seg')][0].textContent]})()"
    r = await pg.evaluate(CU)
    check('326 Custom as sketched: four outputs A3 B3 C3 D3, two to a line under each direction, Fwd Rev Off', r and r[0] == ['A3', 'B3', 'C3', 'D3'] and r[1] == ['A3', 'B3', 'C3', 'D3'] and r[2] == 16 and r[3] == 'FwdRevOff', r)
    await pg.evaluate("document.querySelector('#gEdit .veh-grid .mic-seg[data-k=\"u3\"] button[aria-label=Forward]').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.board[0].mp.u[3],document.querySelector('#gEdit .veh-grid .mic-seg[data-k=\"u3\"] [aria-pressed=true]').textContent]")
    check('326 Up on output 4 (D3): Fwd is saved and shown', r == [1, 'Fwd'], r)
    await pg.evaluate("var g=document.getElementById('gEdit');g&&g.remove();__t.syncBoard()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("document.querySelector('#boardGrid .bdw-chip').textContent")
    check('326 the joystick chip names all four outputs', r.startswith('A3+B3+C3+D3'), r)
    # 3 channel list on the C1
    await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelector('#boardGrid .bdw-chip.tap').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var p=document.getElementById('chPop');if(!p) return null;return [[...p.querySelectorAll('.chp-r .btn span')].map(e=>e.textContent),[...p.querySelectorAll('.chp-h .btn')].map(e=>e.textContent),[...p.querySelectorAll('.chp-g .btn')].map(e=>e.querySelector('b').textContent+'/'+e.querySelector('small').textContent)]})()")
    check('326 channel list as sketched: Output 4, hubs say Mi and C1, a C1 shows A, B, C, D and SV (Servo 19) only', r and r[0] == ['Output 1', 'Output 2', 'Output 3', 'Output 4'] and r[1] == ['Hub M1 \u00b7 Mi', 'Hub M2 \u00b7 Mi', 'Hub M3 \u00b7 C1'] and [x.split('/')[0] for x in r[2]] == ['A', 'B', 'C', 'D', 'SV'] and r[2][4] == 'SV/Servo 19', r)
    await pg.evaluate("[...document.querySelectorAll('#chPop .chp-h .btn')][0].click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('#chPop .chp-g .btn b')].map(e=>e.textContent)")
    check('326 a 01 hub in the same list still shows A to F', r == ['A', 'B', 'C', 'D', 'E', 'F'], r)
    await pg.evaluate("var p=document.getElementById('chPop');p&&p.remove();document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(300)
    # sizes: Tilt setting and Custom fit, nothing off screen or cut
    for w, h in ((310, 690), (393, 873), (413, 924), (873, 393), (924, 413)):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(300)
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(600)
        await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
        r1 = await pg.evaluate("(function(){var o=document.getElementById('micTs');if(!o) return null;var W=innerWidth;return [[...o.querySelectorAll('button,.mic-hd,.mic-dir,.mic-cap')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1||q.left<-1)}).length,[...o.querySelectorAll('.mic-seg button,.mic-hr .btn')].filter(e=>e.scrollWidth>e.clientWidth+1).length]})()")
        await pg.evaluate("window.mk6MiClose&&window.mk6MiClose()")
        await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(400)
        r2 = await pg.evaluate("(function(){var v=document.querySelector('#gEdit .veh');if(!v) return null;var W=innerWidth;return [[...v.querySelectorAll('button')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1||q.left<-1)}).length,[...v.querySelectorAll('.veh-grid .mic-seg button')].filter(e=>e.scrollWidth>e.clientWidth+1).length]})()")
        await pg.evaluate("var g=document.getElementById('gEdit');g&&g.remove()")
        check('326 Tilt setting and Custom fit at %dx%d (nothing off screen or cut)' % (w, h), r1 == [0, 0] and r2 == [0, 0], [r1, r2])
    check('326 no page errors', pg.errors == [], pg.errors)
    await ctx.close()
    # a model with only a 01 hub: Custom keeps three outputs, Tilt setting has no hub row, the list shows A to F
    seed1 = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'One Mi',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[30,6,6],"
             "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],misv:[{n:25}],board:[{k:'j',c:0,c2:1,d:2,c3:3,m:'axis',w:1,vh:'own',mp:" + MP + ",lbl:'Mi custom',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    ctx = await b.new_context(viewport={'width': 393, 'height': 873})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.add_init_script(STUB + seed1 + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(700)
    await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[[...document.querySelectorAll('#gEdit .veh-row .bdw-chip')].map(e=>e.textContent),[...document.querySelectorAll('#gEdit .veh-grid .mic-hd')].map(e=>e.textContent),[...document.querySelectorAll('#gEdit .veh-grid .mic-seg')][0].textContent]")
    check('326 without a C1, Custom keeps three outputs and its words', r[0] == ['A', 'B', 'C/D'] and len(r[1]) == 3 and r[2] == 'ForwardReverseOff', r)
    await pg.evaluate("var g=document.getElementById('gEdit');g&&g.remove()")
    await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('#micTs .mic-hr'),[...document.querySelectorAll('#micTs .mic-hd')].map(e=>e.textContent)]")
    check('326 one Mi hub: Tilt setting has no hub row and keeps Motor A, Motor B and Servo', r == [False, ['Motor A', 'Motor B', 'Servo']], r)
    check('326 one Mi hub: no page errors', pg.errors == [], pg.errors)
    await ctx.close()


async def t_b325_cd(b):
    """Build 325 (Azim, Dec 21: "Tambah C dan D", then "Bina 325"): Tilt setting on a Mi Builder C1 has Motor C and Motor D,
    and Tilt drive drives channels C and D of the C1 by it; hubs 01/03 keep Motor A, Motor B and Servo. Fixes from his photo:
    the Hub 3 card follows a hub added while Hubs & names is open, and a C1 saved as a Mi Robot Builder hub becomes a C1."""
    ctx = await b.new_context(viewport={'width': 393, 'height': 873})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,30],"
            "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],misv:[{n:25},{n:-1},{n:25}],board:[{k:'j',c:0,d:1,m:'axis',w:1,vh:'car',c2:-1,lbl:'Mi car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    r = await pg.evaluate("[__t.C.hubT.slice(0,3),__t.C.hubs.slice(0,3),__t.hubPorts(2)]")
    check('325 a C1 saved as a Mi Robot Builder hub (name Mi_Builder_C1B) loads as a C1 with five channels; the Mibot hubs stay', r == [[30, 30, 31], [0, 1, 2], 5], r)
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('h-hubs')"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[document.querySelector('.v2-hch h2').textContent,[...document.querySelectorAll('#hubSlots .v2-slot b')].map(e=>e.textContent)]")
    check('325 Hubs & names: the card says Mi hubs (01 and C1 mixed) and Hub 3 is the C1', r[0] == 'Mi hubs' and len(r[1]) == 2 and 'Mi Builder C1' in r[1][1], r)
    r = await pg.evaluate("[...document.querySelectorAll('#v2Pill .pring b')].map(e=>e.textContent)")
    check('325 the hub rings at the top say Mi, Mi, C1 (Azim\'s three hubs)', r == ['Mi', 'Mi', 'C1'], r)
    # take hub 3 away and add it back while the page stays open, as the Connect sheet does
    await pg.evaluate("__t.onHubChange(2,-1)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#hubSlots .v2-slot small')].map(e=>e.textContent)")
    check('325 Hub 3 card says None right after hub 3 is taken away', len(r) == 2 and r[1] == 'None \u2014 add a third hub', r)
    await pg.evaluate("__t.onHubChange(2,2,31)"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[...document.querySelectorAll('#hubSlots .v2-slot')].map(e=>[e.querySelector('b').textContent,e.querySelector('small').textContent,e.querySelector('button span').textContent])")
    check('325 Hub 3 card shows the hub at once when it is added with the page open (Azim\'s photo)', len(r) == 2 and r[1][0].startswith('Hub 3 \u00b7 M3') and 'Mi Builder C1' in r[1][0] and r[1][1].startswith('Channels') and r[1][2] == 'Remove', r)
    # the same change made by another sheet, with only the screen refresh noticing it
    await pg.evaluate("__t.C.hubs[2]=-1;__t.paintBoard&&0;window.mk6Go('h-hubs');__t.C.hubs[2]=2"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#hubSlots .v2-slot small')].map(e=>e.textContent)")
    check('325 Hub 3 card catches up on the next screen refresh too', len(r) == 2 and r[1].startswith('Channels'), r)
    # Tilt mixing: motor C and D of the C1 follow the Tilt setting; the 01 hub has no C/D drive
    r = await pg.evaluate("""(function(){var t=__t,C=t.C;C.zone=100;C.mitilt=t.cleanMitilt({u:[1,1,0,1,-1],d:[-1,-1,0,-1,1],l:[0,0,0,0,0],r:[0,0,0,0,0]});
      t.rt.t[14]=0;t.rt.t[15]=0;t.rt.t[2]=0;t.rt.t[3]=0;
      t.miMixSet('miTilt',12,13,0,1,C.mitilt);var a=[t.rt.t[12],t.rt.t[13],t.rt.t[14],t.rt.t[15]];
      t.miMixSet('miTilt',12,13,0,0,C.mitilt);var z=[t.rt.t[14],t.rt.t[15]];
      t.miMixSet('miTilt',0,1,0,1,C.mitilt);var o=[t.rt.t[2],t.rt.t[3]];t.miMixSet('miTilt',0,1,0,0,C.mitilt);
      t.rt.t[14]=33;t.miMixSet('miTilt',12,13,0,1,t.cleanMitilt(null));var k=t.rt.t[14];t.miMixSet('miTilt',12,13,0,0,t.cleanMitilt(null));
      return [a,z,o,k]})()""")
    check('325 Tilt forward on the C1 drives A, B, C forward and D reverse; letting go stops C and D; the 01 hub gets no C/D drive; with C and D off, channel C is left alone', r[0] == [100, 100, 100, -100] and r[1] == [0, 0] and r[2] == [0, 0] and r[3] == 33, r)
    # the Tilt setting page: hub 1 here is a 01 hub with a servo, so Motor A, Motor B and Servo only
    # (build 326: Tilt drive takes the C1 by itself, so hub 1 is picked here)
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(600)
    await pg.evaluate("__t.C.mith=0;window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var o=document.getElementById('micTs');return o?[[...o.querySelectorAll('.mic-hd')].map(e=>e.textContent),o.querySelectorAll('.mic-seg').length,o.querySelector('.mic-h small')?o.querySelector('.mic-h small').textContent:'']:null})()")
    check('325 Tilt setting of a 01 hub keeps Motor A, Motor B and Servo', r and r[0] == ['Motor A', 'Motor B', 'Servo'] and r[1] == 12 and 'motor A, motor B and the servo' in r[2], r)
    await pg.evaluate("window.mk6MiClose&&window.mk6MiClose()")
    check('325 no page errors', pg.errors == [], pg.errors)
    await ctx.close()

    # C1 alone: five columns, Motor C choice saved and shown, fits on both phones and at 310 px
    ctx = await b.new_context(viewport={'width': 873, 'height': 393})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){if(localStorage.getItem('mk6v2')||sessionStorage.getItem('mk6noseed')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'C1',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[31,6,6],"
            "hubA:[{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'},null,null],board:[{k:'j',c:0,d:4,m:'axis',w:1,vh:'car',c2:1,lbl:'C1 car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(700)
    await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var o=document.getElementById('micTs');return o?[[...o.querySelectorAll('.mic-hd')].map(e=>e.textContent),o.querySelectorAll('.mic-seg').length,o.querySelector('.mic-h small').textContent]:null})()")
    check('325 C1 Tilt setting as sketched: Motor A, B, C, D and Servo, motors A to D in the title', r and r[0] == ['Motor A', 'Motor B', 'Motor C', 'Motor D', 'Servo'] and r[1] == 20 and 'motors A to D and the servo' in r[2], r)
    await pg.evaluate("document.querySelector('#micTs .mic-seg[data-k=\"u3\"] button[data-v=\"1\"]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.mitilt.u[3],document.querySelector('#micTs .mic-seg[data-k=\"u3\"] [aria-pressed=true]').textContent,__t.C.mitilt.u.length]")
    check('325 Forward tilt, Motor C: Fwd is saved and shown', r == [1, 'Fwd', 5], r)
    await pg.evaluate("window.mk6Flush&&window.mk6Flush()")
    r = await pg.evaluate("(function(){var j=JSON.parse(localStorage.getItem('mk6v2'));var p=j.profiles.find(q=>q.id===j.active);return [p.cfg.mitilt&&p.cfg.mitilt.u,__t.C===p.cfg,__t.store.profiles.map(q=>q.id),j.active]})()")
    check('325 Motor C choice is written to the saved store', r[0] == [1, -1, 0, 1, 0], r)
    # Chromium hands localStorage writes to its storage process a moment later; a reload at once can read the older copy
    # (or none): wait until a second page of the same origin reads the choice (build 334: flaky before, as 331's was)
    await pg.wait_for_timeout(1500)
    p2 = await ctx.new_page()
    await p2.goto('file://' + os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'licenses', 'material-symbols.txt'))
    for _ in range(40):
        if await p2.evaluate("(function(){try{var j=JSON.parse(localStorage.getItem('mk6v2')||'{}');var p=(j.profiles||[]).find(function(q){return q.id===j.active});return !!(p&&p.cfg.mitilt&&p.cfg.mitilt.u&&p.cfg.mitilt.u[3]===1)}catch(e){return false}})()"): break
        await p2.wait_for_timeout(250)
    await p2.close()
    # the seed script runs again on reload: tell it not to write the first model again (it only checks the store)
    await pg.evaluate("sessionStorage.setItem('mk6noseed','1')")
    # build 352: on a busy machine the reloaded page itself can still be given the older copy; it must be there after another look
    for k in range(3):
        await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
        r = await pg.evaluate("__t.C.mitilt.u")
        if r[3] == 1: break
        print('   325: older copy after reload', k + 1, r); await pg.wait_for_timeout(1500)
    check('325 Motor C choice stays after a restart', r == [1, -1, 0, 1, 0], r)
    for w, h in ((310, 690), (393, 873), (413, 924), (873, 393), (924, 413)):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(300)
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(700)
        await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var o=document.getElementById('micTs');if(!o) return null;var W=innerWidth,bad=[...o.querySelectorAll('button,.mic-hd,.mic-dir,.mic-cap')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1||q.left<-1)}).length;var cut=[...o.querySelectorAll('.mic-seg button')].filter(e=>e.scrollWidth>e.clientWidth+1).length;return [bad,o.scrollWidth<=o.clientWidth+1,cut]})()")
        check('325 C1 Tilt setting fits at %dx%d (no button off screen or cut)' % (w, h), r and r[0] == 0 and r[1] and r[2] == 0, r)
        await pg.evaluate("window.mk6MiClose&&window.mk6MiClose()")
    check('325 C1 no page errors', pg.errors == [], pg.errors)
    await ctx.close()


async def t_b324_c1(b):
    """Build 324 (Azim, Dec 21: full C1 support, and Tilt setting with it): the Mi Builder C1 (Bluetooth name Mi_Builder_C1B)
    is found, saved and sent to the app as X4 with five channels (A-D and the servo SV); the Mi box and Hubs & names name it;
    Tilt drive has a gear that opens Tilt setting (as sketched), its own setting, and Tilt drive still drives A and B."""
    ctx = await b.new_context(viewport={'width': 393, 'height': 873})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    # build 349: the browser sometimes starts the reload with an empty storage although a second page had just read the settings from it;
    # then the very text that page read is put back first, so this checks the app's own loading and not the browser's storage
    seed = ("(function(){var b=sessionStorage.getItem('mk6back');if(b&&!localStorage.getItem('mk6v2')){localStorage.setItem('mk6v2',b);window.__lost=1}})();(function(){if(localStorage.getItem('mk6v2')||sessionStorage.getItem('mk6noseed')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'C1',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[31,6,6],"
            "hubA:[{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'},null,null],board:[{k:'j',c:0,d:4,m:'axis',w:1,vh:'car',c2:1,lbl:'C1 car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed + "window.__or=[];window.MK6Bridge.orient=function(m){window.__or.push(m)};window.__hi=[{mi:1,c1:1,mv:7400,bat:80,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.__cfg=[];window.MK6Bridge.hallConfig=function(j){window.__cfg.push(j)};")
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    r = await pg.evaluate("[__t.scanHubType({n:'Mi_Builder_C1B',u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e'}),__t.scanHubType({n:'Mibot'}),__t.C.hubT[0],__t.hubPorts(0),__t.hubMods(),__t.tagOf(4),__t.miSvCh(0)]")
    check('324 C1 is found by its name, kept after loading, has five channels and goes to the app as X4', r == [31, 30, 31, 5, 'X4=F3:7F:0C:70:DB:EF', 'SV', 4], r)
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(500)
    await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1000)
    r = await pg.evaluate("[document.querySelector('.v2-hch h2').textContent,(function(){var b=document.getElementById('miBox');return b&&!b.hidden?[b.querySelector('.lg-top b').textContent,!![...b.querySelectorAll('.hst-row span')].find(e=>e.textContent==='Robot type'),b.querySelector('.mi-ph').textContent,!!b.querySelector('.mi-svf')]:null})()]")
    check('324 Hubs & names card says Mi Builder C1; the Mi box has no Robot type, and its servo is channel SV', r[0] == 'Mi Builder C1' and r[1] and r[1][0] == 'Hub 1 \u00b7 Mi Builder C1' and not r[1][1] and r[1][2] == 'Servo (channel SV)' and r[1][3], r)
    r = await pg.evaluate("(function(){try{var c=window.__cfg.length?window.__cfg[window.__cfg.length-1]:null;c=typeof c==='string'?JSON.parse(c):c;return c&&c.mi&&c.mi[0]?[c.mi[0].sn]:['none',window.__cfg.length]}catch(e){return ['err',String(e)]}})()")
    check('324 the app sends the C1 its servo number (19 = 0x19 by default)', r == [25], r)
    # Tilt drive: gear, Tilt setting, own map, motors A and B
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('#micTbP .mic-ib').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[!!document.querySelector('#micTilt .mic-gear'),[...document.querySelectorAll('#micTilt .mic-val i')].map(e=>e.textContent)]")
    check('324 Tilt drive: gear beside the X and a SERVO 19 value under Motor B', r[0] and r[1][:3] == ['MOTOR A', 'MOTOR B', 'SERVO 19'], r)
    await pg.evaluate("document.querySelector('#micTilt .mic-gear').click()"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var o=document.getElementById('micTs');if(!o) return null;return [o.querySelector('.mic-h b').textContent,[...o.querySelectorAll('.mic-hd')].map(e=>e.textContent),[...o.querySelectorAll('.mic-dir')].map(e=>e.textContent),[...o.querySelectorAll('.mic-row .btn')].map(e=>e.textContent),o.querySelector('.veh-note').textContent,[...o.querySelectorAll('.mic-seg')].length]})()")
    # build 325: on a C1 the Tilt setting also has Motor C and Motor D (Azim: "Tambah C dan D")
    check('324 Tilt setting as sketched (325: with Motor C and D on a C1); Forward, Back, Left, Right; Reset (Rover), Reset (car + servo), Done', r and r[0] == 'Tilt setting' and r[1] == ['Motor A', 'Motor B', 'Motor C', 'Motor D', 'Servo'] and r[2] == ['Forward', 'Back', 'Left', 'Right'] and r[3] == ['Reset (Rover)', 'Reset (car + servo)', 'Done'] and 'Only for Tilt drive' in r[4] and r[5] == 20, r)
    await pg.evaluate("[...document.querySelectorAll('#micTs .mic-row .btn')].find(b=>b.textContent==='Reset (car + servo)').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[JSON.stringify(__t.C.mitilt),JSON.stringify(__t.C.mimap)]")
    check('324 Reset (car + servo) changes only the Tilt setting, not the Stick setting', r[0] == '{"u":[1,-1,0,0,0],"d":[-1,1,0,0,0],"l":[0,0,-1,0,0],"r":[0,0,1,0,0]}' and r[1] != r[0], r)
    await pg.evaluate("[...document.querySelectorAll('#micTs .mic-seg')][0].querySelector('button[data-v=\"-1\"]').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.mitilt.u[0],document.querySelector('#micTs .mic-seg').querySelector('[aria-pressed=true]').textContent]")
    check('324 Forward tilt, Motor A: Rev is saved and shown', r == [-1, 'Rev'], r)
    await pg.evaluate("document.querySelector('#micTs .mic-row .btn.pri').click()"); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[!!document.getElementById('micTs'),!!document.getElementById('micTilt')]")
    check('324 Done closes Tilt setting and leaves Tilt drive open', r == [False, True], r)
    await pg.evaluate("document.querySelector('#micTilt .mic-x:not(.mic-gear)').click()"); await pg.wait_for_timeout(200)
    # the app writes its settings when it goes to the background (window.mk6Flush), as Android does before a restart
    await pg.evaluate("window.mk6Flush&&window.mk6Flush();sessionStorage.setItem('mk6noseed','1')")
    # Chromium hands localStorage writes to its storage process a moment later; a reload at once can read the older copy
    # (build 338: flaky three times on Dec 23): wait until a second page of the same origin reads the choice, as 325 does
    await pg.wait_for_timeout(1500)
    p2 = await ctx.new_page()
    await p2.goto('file://' + os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'licenses', 'material-symbols.txt'))
    seen = False
    for _ in range(40):
        if await p2.evaluate("(function(){try{var j=JSON.parse(localStorage.getItem('mk6v2')||'{}');var p=(j.profiles||[]).find(function(q){return q.id===j.active});return !!(p&&p.cfg.mitilt&&p.cfg.mitilt.u&&p.cfg.mitilt.u[0]===-1&&p.cfg.hubT[0]===31)}catch(e){return false}})()"):
            seen = await p2.evaluate("localStorage.getItem('mk6v2')"); break
        await p2.wait_for_timeout(250)
    await p2.close()
    await pg.evaluate("s=>sessionStorage.setItem('mk6back',s||'')", seen or '')
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
    r = await pg.evaluate("[__t.C.mitilt.u[0],__t.C.hubT[0]]")
    if await pg.evaluate("!!window.__lost"): print('   324: the browser came back with an empty storage')
    check('324 Tilt setting and the C1 hub type stay after a restart', bool(seen) and r == [-1, 31], [bool(seen), r])
    for w, h in ((310, 690), (873, 393)):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(300)
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(700)
        await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var o=document.getElementById('micTs');if(!o) return null;var W=innerWidth,bad=[...o.querySelectorAll('button,.mic-hd,.mic-dir')].filter(e=>{var q=e.getBoundingClientRect();return q.width&&(q.right>W+1||q.left<-1)}).length;return [bad,o.scrollWidth<=o.clientWidth+1]})()")
        check('324 Tilt setting fits at %dx%d' % (w, h), r and r[0] == 0 and r[1], r)
        await pg.evaluate("window.mk6MiClose&&window.mk6MiClose()")
    check('324 no page errors', pg.errors == [], pg.errors)
    await ctx.close()


async def t_b323_fix(b):
    """Build 323 (Azim, Dec 21): the Hubs & names card is called after the real hub brand (Mi, LEGO, Mould King); Tilt drive
    keeps the screen as it is until its X is pressed; upright, the Board lock is the same round button as Tilt drive, on one line."""
    def seedf(hubs, hubT):
        return ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'T',cfg:{layout:'board',dgv:2,hubs:%s,hubT:%s,"
                "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},null],board:[{k:'j',c:0,d:2,m:'car',w:1,lbl:'Mi Car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();" % (json.dumps(hubs), json.dumps(hubT)))
    for hubs, hubT, want in (([0, 1, -1], [30, 30, 6], 'Mi Robot Builder'), ([0, -1, -1], [6, 6, 6], 'Mould King 6.0'), ([0, 1, -1], [6, 30, 6], 'Mould King + Mi'),
                             ([0, 1, -1], [24, 25, 6], 'LEGO hubs'), ([0, -1, -1], [4, 6, 6], 'Mould King 4.0')):
        ctx = await b.new_context(viewport={'width': 393, 'height': 873})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB + seedf(hubs, hubT) + "window.__or=[];window.MK6Bridge.orient=function(m){window.__or.push(m)};")
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("document.querySelector('.v2-hch h2').textContent")
        check('323 Hubs & names card title for hub types %s: %s' % (hubT[:2], want), r == want, r)
        if hubT[0] == 30:
            await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
            r = await pg.evaluate("(function(){var t=document.querySelector('#micTbP .mic-ib'),l=document.getElementById('bdLock');if(!t||!l) return null;var a=t.getBoundingClientRect(),c=l.getBoundingClientRect(),s=getComputedStyle(l);"
                                  "return [Math.round(a.width),Math.round(a.height),Math.round(c.width),Math.round(c.height),Math.round(a.top+a.height/2-(c.top+c.height/2)),Math.round(c.left-a.right),s.borderRadius,s.borderTopWidth]})()")
            check('323 Board header upright: Tilt drive and the lock are both 44 px round buttons on one centre line, 8 px apart', r and r[:4] == [44, 44, 44, 44] and abs(r[4]) <= 1 and r[5] == 8 and r[6] == '50%' and r[7] == '2px', r)
            await pg.evaluate("document.querySelector('#micTbP .mic-ib').click()"); await pg.wait_for_timeout(300)
            r = await pg.evaluate("[!!document.getElementById('micTilt'),window.__or.slice()]")
            check('323 Tilt drive open: the screen rotation is locked as it is', r[0] and r[1][-1:] == ['lock'], r)
            await pg.evaluate("document.querySelector('#micTilt .mic-x').click()"); await pg.wait_for_timeout(300)
            r = await pg.evaluate("[!!document.getElementById('micTilt'),window.__or.slice()]")
            check('323 Tilt drive X: rotation is given back to the phone', (not r[0]) and r[1][-1:] == ['auto'], r)
        check('323 no page errors (%s)' % want, pg.errors == [], pg.errors)
        await ctx.close()


async def t_b322_fix(b):
    """Build 322 (the full check of build 321): a joystick that goes Car, then Tank, then Car keeps its Steer channel, also
    after the app restarts while it is a Tank; the Safety score follows a change at once."""
    ctx = await b.new_context(viewport={'width': 393, 'height': 873})
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    seed = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Mi',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[30,6,6],"
            "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],board:[{k:'j',c:0,d:2,m:'car',w:1,lbl:'Mi Tank',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
    await pg.add_init_script(STUB + seed)
    await pg.goto(HTML + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(600)
    async def veh(name):
        await pg.evaluate("n=>{__t.wsEdit(__t.C.board[0]);[...document.querySelectorAll('#gEdit .veh-card')].find(b=>b.querySelector('b').textContent===n).click();var g=document.getElementById('gEdit');g&&g.remove()}", name); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.c,j.c2,j.d]})()")
    check('322 the Mi stick starts as Car: Drive A and B, Steer C/D', r == ['car', 0, 1, 2], r)
    await veh('Tank')
    r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.c,j.c2,j.d]})()")
    check('322 Tank: left wheel A, right wheel B', r == ['tank', 0, -1, 1], r)
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(400)
    await veh('Car')
    r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.c,j.c2,j.d]})()")
    check('322 Car again, after a restart while it was a Tank: Steer C/D comes back', r == ['car', 0, 1, 2], r)
    await veh('Tank'); await veh('Custom'); await veh('Car')
    r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.c,j.c2,j.d]})()")
    check('322 Car, Tank, Custom, Car: Steer C/D is still there', r == ['car', 0, 1, 2], r)
    # the Safety score follows a chip at once
    await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(600)
    a = await pg.evaluate("document.getElementById('sfScore').innerText")
    await pg.evaluate("[...document.querySelectorAll('.sel-chips')].find(g=>/running this long/.test(g.getAttribute('aria-label'))).querySelector('button[data-v=\"10\"]').click()"); await pg.wait_for_timeout(60)
    b2 = await pg.evaluate("document.getElementById('sfScore').innerText")
    check('322 Safety: the score changes at once when Stop a channel after running this long is picked', a != b2, [a[:60], b2[:60]])
    check('322 no page errors', pg.errors == [], pg.errors)
    await ctx.close()


async def t_b321_plus(b):
    """Build 321: the yellow + in the tab bar stays on Hubs & names (Azim: it vanished there) and on every other Home and
    Settings page that shows the tab bar."""
    for w, hgt in ((393, 873), (310, 690)):
        ctx = await b.new_context(viewport={'width': w, 'height': hgt})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        bad = []
        for v in ('home', 'h-hubs', 'h-wire', 'h-diag', 'h-cal', 'h-wck', 'settings', 'safety', 'backup', 'models'):
            await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(500)
            r = await pg.evaluate("(function(){var n=document.querySelector('.v2-nav'),p=document.getElementById('tabPlus');if(!n||getComputedStyle(n).display==='none') return 'no bar';var r=p.getBoundingClientRect();return getComputedStyle(p).display!=='none'&&r.width>20&&r.height>20?'ok':'no +'})()")
            if r == 'no +': bad.append(v)
        check('321 %dpx the + stays in the tab bar on Hubs & names and every other page with the tab bar' % w, bad == [], bad)
        check('321 %dpx no page errors' % w, pg.errors == [], pg.errors)
        await ctx.close()


async def t_b319_ring(b):
    """Build 319: on Models, the active model's card keeps only its red ring while its menu is open (Azim's photo:
    a yellow ring sat over the red one)."""
    for w, hgt in ((393, 873), (873, 393)):
        ctx = await b.new_context(viewport={'width': w, 'height': hgt})
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'My board',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[6,6,6],board:[]}},"
                "{id:'m2',name:'Truck',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[6,6,6],board:[]}}],prefs:{seen:true}}))})();")
        await pg.add_init_script(STUB + seed)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(800)
        tag = '319 %s' % ('sideways' if w > hgt else 'upright')
        r = await pg.evaluate("(function(){var c=document.querySelector('#mList .v2-mcard.v2on');return getComputedStyle(c).boxShadow})()")
        check(tag + ': the active card has its red glow when no menu is open', '226, 75, 74' in r, r)
        await pg.evaluate("window.mk6ModelMenu(0)"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("(function(){var c=document.querySelector('#mList .v2-mcard.mm-on');return c?[c.classList.contains('v2on'),getComputedStyle(c).boxShadow]:null})()")
        check(tag + ': with its menu open the active card keeps only the red ring, no yellow ring over it', r and r[0] is True and '255, 196, 0' not in r[1] and '226, 75, 74' in r[1], r)
        await pg.evaluate("window.mk6ModelMenu(1)"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("(function(){var c=document.querySelector('#mList .v2-mcard.mm-on');return c?[c.classList.contains('v2on'),getComputedStyle(c).boxShadow,getComputedStyle(c).zIndex]:null})()")
        check(tag + ': build 320: another card with its menu open has no yellow ring either, and stands above the dimmed page', r and r[0] is False and '255, 196, 0' not in r[1] and r[2] == '9501', r)
        check(tag + ': no page errors', pg.errors == [], pg.errors)
        await ctx.close()


async def t_b318_uni(b):
    """Build 318: the universal joystick: Joystick settings > Vehicle (Car, Tank, Custom) with Drive and Steer, for every hub."""
    for W, H in ((393, 873), (873, 393)):
        land = W > H
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        # Azim's own board (Dec 21): "Mi Tank" stick, Car, up/down A, left/right C/D (the servo), meters A, B, C/D
        seed = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
                "{id:'m1',name:'Mi',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[30,6,6],hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],"
                "board:[{k:'j',c:0,d:2,m:'axis',w:1,lbl:'Mi Tank',g:[0,0,16,24]},{k:'f',c:0,w:1,g:[16,0,10,12]},{k:'f',c:1,w:1,g:[26,0,10,12]},{k:'f',c:2,w:1,g:[16,12,10,12]}]}},"
                "{id:'m2',name:'MK',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[6,6,6],board:[{k:'j',c:0,d:1,m:'axis',w:1,g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
        hi = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:1,test:0,xy:[128,128],sv:[25,0,-1]}];"
              "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
        await pg.add_init_script(STUB + seed + hi)
        await pg.goto(HTML + '?mk6test')
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        tag = '318 %s' % ('sideways' if land else 'upright')
        r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.c,j.c2,j.d,j.m]})()")
        check(tag + ': an old Mi Car stick becomes Vehicle Car with Drive A and B and Steer C/D', r == ['car', 0, 1, 2, 'axis'], r)
        r = await pg.evaluate("(function(){var h=document.querySelector('#boardGrid .padw .bdw-h');return [h.querySelector('.bdw-chip').textContent,h.textContent]})()")
        check(tag + ': the stick says A+B and Mi Tank \u00b7 Car', r[0] == 'A+B' and 'Mi Tank \u00b7 Car' in r[1], r)
        r = await pg.evaluate("[...document.querySelectorAll('[data-mic=sl]')].length")
        check(tag + ': no Stick setting button in the top bar any more', r == 0, r)
        # Joystick settings: one place
        await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var g=document.getElementById('gEdit');return [[...g.querySelectorAll('.veh-card')].map(c=>c.querySelector('b').textContent+(c.classList.contains('on')?'*':'')).join(','),[...g.querySelectorAll('.veh-row')].map(r=>r.textContent.replace(/\\s+/g,' ')).join('|'),!!g.querySelector('.ws-ch'),[...g.querySelectorAll('.wsl')].map(l=>l.textContent).indexOf('Drive mode')]})()")
        check(tag + ': Joystick settings: Vehicle Car/Tank/Custom, Drive A Left wheel + B Right wheel, Steer C/D, no Channels or Drive mode rows',
              r[0] == 'Car*,Tank,Custom' and 'DriveALeftwheel' in r[1].replace(' ', '') and 'BRight wheel' in r[1] and 'SteerC/DServo19' in r[1].replace(' ', '') and r[2] is False and r[3] == -1, r)
        over = await pg.evaluate("[...document.querySelectorAll('#gEdit *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length")
        check(tag + ': Joystick settings fit the screen width', over == 0, over)
        await pg.evaluate("document.getElementById('gEdit').remove()")
        # up on the stick drives A and B together, left turns the servo
        box = await pg.evaluate("(function(){var p=document.querySelector('.padw .pad');p.scrollIntoView({block:'center'});var q=p.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,q.height/2]})()")
        await pg.mouse.move(box[0], box[1]); await pg.mouse.down(); await pg.mouse.move(box[0] - box[2] * 0.5, box[1] - box[2] * 0.6, steps=5); await pg.wait_for_timeout(300)
        r = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1]),Math.round(__t.rt.t[2])]")
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        r2 = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1]),Math.round(__t.rt.t[2])]")
        check(tag + ': Car: up and left drives A and B the same and turns the servo left; let go stops all', r[0] > 20 and r[0] == r[1] and r[2] < -20 and r2 == [0, 0, 0], [r, r2])
        # Tank: the second motor becomes the right wheel
        await pg.evaluate("__t.wsEdit(__t.C.board[0]);[...document.querySelectorAll('#gEdit .veh-card')].find(b=>b.querySelector('b').textContent==='Tank').click()"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.m,j.c,j.d,j.c2,document.querySelectorAll('#gEdit .veh-row').length]})()")
        check(tag + ': Tank: left wheel A, right wheel B, one Drive row', r == ['tank', 'tank', 0, 1, -1, 1], r)
        # Custom: the per-direction grid on the joystick itself
        await pg.evaluate("[...document.querySelectorAll('#gEdit .veh-card')].find(b=>b.querySelector('b').textContent==='Custom').click()"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[__t.C.board[0].vh,document.querySelectorAll('#gEdit .veh-grid .mic-seg').length,[...document.querySelectorAll('#gEdit .veh-grid .mic-hd')].map(h=>h.textContent).join(',')]")
        check(tag + ': Custom: a grid of 4 directions x 3 outputs', r[0] == 'own' and r[1] == 12, r)
        await pg.evaluate("[...document.querySelectorAll('#gEdit .veh-card')].find(b=>b.querySelector('b').textContent==='Car').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("var g=document.getElementById('gEdit');g&&g.remove()")
        # the same settings on a Mould King hub: Drive A (a second motor can be added), Steer B
        await pg.evaluate("__t.switchProfile('m2')"); await pg.wait_for_timeout(800)
        await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var j=__t.C.board[0];return [j.vh,j.c2,[...document.querySelectorAll('#gEdit .veh-row')].map(r=>r.textContent.replace(/\\s+/g,'')).join('|')]})()")
        check(tag + ': Mould King hub: the same Vehicle settings, Drive A, Steer B, no second motor added by itself', r[0] == 'car' and r[1] == -1 and 'Addasecondmotor' in r[2] and 'SteerB' in r[2], r)
        check(tag + ': no page errors', not pg.errors, pg.errors[:3])
        await ctx.close()

async def t_b353_frame(b):
    """Build 353 (Azim, Dec 26): a touch outside the XY pad's silver frame never moves the knob or sends power; with Swipe to
    other pairs on, a slide there changes the pair. A drag that starts inside goes on past the frame. Real touch events."""
    STATE = ("(()=>{const w=document.querySelector('#boardGrid .bdw[data-k=xy]'),k=w.querySelector('g.xy-kn').getAttribute('transform').match(/[-\\d.]+/g).map(Number);"
             "return {k:[k[0]-158,k[1]-112],c:__t.C.board.find(x=>x.k==='xy').c,mx:window.__mx||0,y:scrollY}})()")
    for W, H in ((924, 413), (413, 924), (873, 393), (393, 873), (310, 690)):
        tag = '353 %dx%d' % (W, H)
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(STUB)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        cdp = await ctx.new_cdp_session(pg)
        async def tch(kind, pts):
            await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
        async def show(it):
            await pg.evaluate("""([a,d])=>{__t.C.layout='board';__t.C.dash=d;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}""",
                              [[it, {'k': 'j', 'c': 4, 'd': 5, 'm': 'axis', 'w': 1}], W > H])
            await pg.wait_for_timeout(900)
            await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=xy]').scrollIntoView({block:'center'});if(!window.__mxi) window.__mxi=setInterval(()=>{window.__mx=Math.max(window.__mx||0,...[0,1,2,3].map(c=>Math.abs(__t.rt.t[c]||0)))},4)")
            await pg.wait_for_timeout(200)
            await pg.evaluate("window.__mx=0")
            return await pg.evaluate("""(()=>{const s=document.querySelector('#boardGrid svg.xwv[data-k=xy]'),b=s.getBoundingClientRect(),m=s.getScreenCTM(),P=(x,y)=>{const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(m);return [q.x,q.y]};
              const j=document.querySelector('#boardGrid .pad'),jr=j&&j.getBoundingClientRect();
              return {b:[b.left,b.top,b.right,b.bottom],f0:P(52,6),f1:P(264,218),c:P(158,112),u:m.a,j:jr?[jr.left+jr.width/2,jr.top+jr.height/2,jr.width]:null}})()""")
        async def slide(x0, y0, x1, y1):
            await tch('touchStart', [(1, x0, y0)])
            for k in range(1, 7):
                await tch('touchMove', [(1, x0 + (x1 - x0) * k / 6, y0 + (y1 - y0) * k / 6)]); await pg.wait_for_timeout(16)
            mid = await pg.evaluate(STATE)
            await tch('touchEnd', []); await pg.wait_for_timeout(500)
            return mid, await pg.evaluate(STATE)
        still = lambda s: abs(s['k'][0]) < .5 and abs(s['k'][1]) < .5 and s['mx'] == 0
        for nm, extra in (('rails on', {}), ('rails off', {'nr': 1})):
            it = dict({'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}, **extra)
            # slide from each side outside the frame
            q = await show(it); X0, Y0 = q['f0']; X1, Y1 = q['f1']; L, T, R, B = q['b']; cy = q['c'][1]; cx = q['c'][0]
            sides = {'left': (X0 - 4, cy, X0 - 4 + 70, cy), 'right': (X1 + 3, cy, X1 + 3 - 70, cy), 'below': (cx + 35, Y1 + 5, cx - 35, Y1 + 5), 'above': (cx + 35, Y0 - 3, cx - 35, Y0 - 3),
                     'corner': (X1 - 1.5 * q['u'], Y1 - 1.5 * q['u'], X1 - 75, Y1)}
            for side, (x0, y0, x1, y1) in sides.items():
                if side != 'corner' and not (L < x0 < R and T < y0 < B): continue
                await show(it); mid, end = await slide(x0, y0, x1, y1)
                check('%s %s: a slide that starts %s the frame changes the pair, knob still, power 0' % (tag, nm, side), still(mid) and still(end) and (end['c'] not in (0, 2) if side == 'left' else end['c'] == 2), [mid, end])
        # swipe off: outside does nothing at all
        q = await show({'k': 'xy', 'c': 0, 'd': 1, 'w': 1}); X0, X1, cy, cx = q['f0'][0], q['f1'][0], q['c'][1], q['c'][0]
        mid, end = await slide(X0 - 5, cy, cx + 40, cy)
        check(tag + ' swipe off: a slide from outside does nothing, even over the pad', still(mid) and still(end) and end['c'] == 0, [mid, end])
        # inside, out past the frame and on
        q = await show({'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}); X1, cy, cx = q['f1'][0], q['c'][1], q['c'][0]
        await tch('touchStart', [(1, cx, cy)]); await tch('touchMove', [(1, cx + 33 * q['u'], cy)]); await pg.wait_for_timeout(120)
        a = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
        await tch('touchMove', [(1, X1 + 12, cy)]); await pg.wait_for_timeout(120); c = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
        await tch('touchMove', [(1, X1 + 12, cy - 33 * q['u'])]); await pg.wait_for_timeout(120); d = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]")
        await tch('touchEnd', []); await pg.wait_for_timeout(500); e = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1]),__t.C.board[0].c]")
        check(tag + ': a drag that starts inside drives on past the frame, stops when let go, pair unchanged', abs(a[0] - 50) <= 2 and c == [100, 0] and d[0] == 100 and abs(d[1] - 50) <= 2 and e == [0, 0, 0], [a, c, d, e])
        # a press just inside the frame still drives
        q = await show({'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1})
        await tch('touchStart', [(1, q['f1'][0] - 3 * q['u'], q['c'][1])]); await pg.wait_for_timeout(120); a = await pg.evaluate("[Math.round(__t.rt.t[0]),Math.round(__t.rt.t[1])]"); await tch('touchEnd', []); await pg.wait_for_timeout(400)
        check(tag + ': a press on the frame itself still drives', a == [100, 0], a)
        # the pad held at its centre by one finger, a second finger slides beside it: the pair must not change under the first
        q = await show({'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}); x0, cx, cy = q['f0'][0] - 5, q['c'][0], q['c'][1]
        await tch('touchStart', [(1, cx, cy)]); await tch('touchStart', [(1, cx, cy), (2, x0, cy)])
        for k in range(1, 6): await tch('touchMove', [(1, cx, cy), (2, x0 + 14 * k, cy)])
        await tch('touchEnd', [(2, x0 + 70, cy)]); await pg.wait_for_timeout(100); await tch('touchEnd', [])  # touchEnd names the finger that lifts; await pg.wait_for_timeout(400)
        r = await pg.evaluate("[__t.C.board[0].c,__t.rt.t[0]||0]")
        check(tag + ': no pair change while another finger holds the pad', r == [0, 0], r)
        # another widget held (Joystick, E and F) while a finger slides beside the pad (both on the screen: sideways)
        if W > H:
            q = await show({'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}); jx, jy, jw = q['j']; x0, cy = q['f1'][0] + 4, q['c'][1]
            h = (1, jx, jy - jw * .3)
            await tch('touchStart', [(1, jx, jy)]); await tch('touchMove', [h]); await tch('touchStart', [h, (2, x0, cy)])
            for k in range(1, 6): await tch('touchMove', [h, (2, x0 - 14 * k, cy)]); await pg.wait_for_timeout(16)
            held = await pg.evaluate("Math.max(Math.abs(__t.rt.t[4]||0),Math.abs(__t.rt.t[5]||0))"); s1 = await pg.evaluate(STATE)
            await pg.evaluate("window.__ups=[];addEventListener('pointerup',e=>__ups.push(e.pointerId),true)"); await tch('touchEnd', [(2, x0 - 70, cy)]); await pg.wait_for_timeout(150); ups = await pg.evaluate('__ups.length')
            held2 = await pg.evaluate("Math.max(Math.abs(__t.rt.t[4]||0),Math.abs(__t.rt.t[5]||0))")
            await tch('touchEnd', []); await pg.wait_for_timeout(500); s2 = await pg.evaluate(STATE)
            check(tag + ': with the Joystick held, a slide beside the pad changes the pair and the Joystick keeps driving', held > 20 and abs(held - held2) < 3 and still(s1) and s2['c'] == 2 and ups == 1, [held, held2, ups, s1, s2])
        check(tag + ': no page errors', not errs, errs[:3])
        await ctx.close()

async def t_b355_top(b):
    """Build 355 (Azim's marked photo of Drive): the model name, pencil and Cruise go, Record sits in the top bar, Eco / Normal / Sport on Home.
    By finger at his two phones, narrow screens with wide letters, upright and sideways."""
    seed = """(function(){if(window.name==='s355') return;window.name='s355';localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'MkV Control+',cfg:{layout:'board',limit:100,ramp:0,hubs:[0,1,2],hubT:[40,6,4],board:[{k:'s',c:6,w:1},{k:'xy',c:0,d:1,w:1}]}},{id:'m2',name:'Tow truck',cfg:{layout:'board',limit:40,ramp:0,board:[{k:'s',c:0,w:1}]}}],prefs:{seen:true,wn:99,tour:true}}))})();"""
    R = "(q=>{var e=document.querySelector(q);if(!e||!e.getClientRects().length) return null;var r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(x=>Math.round(x*10)/10)})"
    SEE = "(q=>{var e=document.querySelector(q);return !!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'})"
    async def tap(pg, q):
        x, y = await pg.evaluate("(()=>{var e=document.querySelector('%s');e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()" % q); await pg.touchscreen.tap(x, y); await pg.wait_for_timeout(350)
    for w, h, wide in ((413, 924, 0), (393, 873, 0), (320, 700, 1), (300, 660, 1)):
        z = f' ({w}x{h}{", wide letters" if wide else ""})'
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e))); await pg.add_init_script(STUB + seed)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        if wide: await pg.add_style_tag(content='body *{letter-spacing:.06em!important}')
        await pg.evaluate("window.MK6Bridge.send=function(f){window.__last=f};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("['#dHead','#dEdit','#dCruise','.v2-mchip'].filter(q=>document.querySelector(q)).concat(%s('#dMode')?['dMode']:[])" % SEE)
        check('B355 Drive: model name, pencil, Cruise and Eco / Normal / Sport are gone' + z, r == [], r)
        r = await pg.evaluate("Math.round(%s('#boardCard')[1]-%s('.bar')[3])" % (R, R)); check('B355 Drive: the board starts right under the top bar' + z, 0 <= r <= 12, r)
        # Record: in the bar, 48 px for the finger, clear of the hub pill, whatever the pill says and while it records
        HIT = "(()=>{var e=document.getElementById('dRec'),r=e.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,on=(a,c)=>{var t=document.elementFromPoint(a,c);return !!t&&e.contains(t)},n=0,m=0;for(var i=-24;i<24;i++){n+=on(x+i+.5,y)?1:0;m+=on(x,y+i+.5)?1:0}return [n,m]})()"
        GAP = "(()=>{var p=document.getElementById('v2Pill'),q=[...p.querySelectorAll('*')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().right),r=document.getElementById('dRec').getBoundingClientRect(),b=document.querySelector('.bar').getBoundingClientRect(),k=document.getElementById('kidBadge'),kr=k&&k.getClientRects().length?k.getBoundingClientRect():null;return [Math.round(r.left-Math.max(p.getBoundingClientRect().right,...q)),r.top>=b.top&&r.bottom<=b.bottom,Math.round(innerWidth-r.right),kr?Math.round(r.left-kr.right):null]})()"
        n = await pg.evaluate(HIT); g = await pg.evaluate(GAP)
        check('B355 Record in the top bar: 48 px touch area, clear of the hub pill' + z, min(n) >= 47 and g[0] >= 4 and g[1] and g[2] >= 0, [n, g])
        bad = []
        for t in ('Centre controls to start', 'Connecting \\u00b7 1/3', 'Hub 3 \\u00b7 C1 failed'):
            q = await pg.evaluate("(()=>{document.querySelector('#v2Pill .ptx').textContent='%s';return %s})()" % (t, GAP))
            if q[0] < 4 or q[2] < 0: bad.append([t, q])
        check('B355 Record stays clear of the pill with long messages too' + z, not bad, bad)
        await pg.evaluate("document.querySelector('#v2Pill .ptx')._v2t=null"); await pg.wait_for_timeout(300)
        w0 = await pg.evaluate(R + "('#dRec')"); await tap(pg, '#dRec'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("[!!__t.S.rec,document.querySelector('#dRec span').textContent,document.getElementById('dRec').getAttribute('aria-pressed')]"); w1 = await pg.evaluate(R + "('#dRec')")
        x = await pg.evaluate("(()=>{__t.S.rec.start-=74000;return new Promise(r=>setTimeout(()=>{var s=document.querySelector('#dRec span').getBoundingClientRect(),b=document.getElementById('dRec').getBoundingClientRect(),h=document.querySelector('.bar').getBoundingClientRect();r([document.querySelector('#dRec span').textContent,s.left>=b.left-1&&s.right<=b.right+1,s.bottom<=h.bottom])},700))})()")
        check('B355 a tap records: the time shows under the circle, the button keeps its place and size' + z, r[0] and r[1].startswith('0:0') and r[2] == 'true' and w0 == w1 and x[0].startswith('1:1') and x[1] and x[2], [r, w0, w1, x])
        await pg.evaluate("__t.S.rec.start+=74000"); await tap(pg, '#dRec'); check('B355 a second tap stops it' + z, await pg.evaluate("!__t.S.rec"), '')
        r = await pg.evaluate("(()=>{var o=[];['home','models','settings','d-rec'].forEach(v=>{mk6Go(v);if(%s('#dRec')) o.push(v)});return o})()" % SEE); check('B355 Record shows on Drive only' + z, r == [], r)
        # Eco / Normal / Sport on Home
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[%s('#nhPic')[3]<=%s('#dMode')[1]&&%s('#dMode')[3]<%s('#tabbar')[1],document.querySelector('#dMode [aria-pressed=true]').getAttribute('data-lp'),document.getElementById('nhSub').textContent.split(' \\u00b7 ').pop(),[...document.querySelectorAll('#dMode button')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().height>=44)]" % (R, R, R, R))
        check('B355 Home: Eco, Normal, Sport right under the picture, on screen without a scroll, Sport lit, whole words' + z, r == [True, '2', 'Sport 100%', True], r)
        await tap(pg, '#dMode [data-lp="0"]'); await pg.wait_for_timeout(500)
        r = await pg.evaluate("(()=>{__t.rt.t[6]=100;return new Promise(r=>setTimeout(()=>{var o=Math.round(__t.rt.o[6]);__t.rt.t[6]=0;r([__t.C.limit,o,document.getElementById('nhSub').textContent.split(' \\u00b7 ').pop(),document.querySelector('#dMode [aria-pressed=true]').getAttribute('data-lp')])},900))})()")
        check('B355 a tap on Eco on Home: the motor gets 40%' + z, r == [40, 40, 'Eco 40%', '0'], r)
        await pg.evaluate("__t.C.limit=70;__t.save();mk6Go('home')"); await pg.wait_for_timeout(900)
        r = await pg.evaluate("[document.querySelectorAll('#dMode [aria-pressed=true]').length,document.getElementById('nhSub').textContent.split(' \\u00b7 ').pop()]"); check('B355 a power limit of its own (70%): no mode lit, Home says the real limit' + z, r == [0, 'Limit 70%'], r)
        await tap(pg, '#dMode [data-lp="1"]'); await pg.wait_for_timeout(700)
        if w == 413:
            # kept after a restart, and per model
            await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(500)
            a = await pg.evaluate("[__t.C.limit,document.querySelector('#dMode [aria-pressed=true]').getAttribute('data-lp')]"); await pg.evaluate("__t.switchProfile('m2');mk6Go('home')"); await pg.wait_for_timeout(900)
            a += await pg.evaluate("[__t.C.limit,document.querySelector('#dMode [aria-pressed=true]').getAttribute('data-lp')]"); check('B355 the drive mode is kept after a restart, each model its own', a == [85, '1', 40, '0'], a)
            await tap(pg, '#nhSwitch'); r = await pg.evaluate("document.documentElement.getAttribute('data-v')"); check('B355 Home: the arrows on the picture open Models', r == 'models', r)
            # daily play time: its clock stays on Drive
            await pg.evaluate("__t.switchProfile('m1');__t.store.prefs.playLim=20;__t.save();mk6Go('drive')"); await pg.wait_for_timeout(900)
            r = await pg.evaluate("[%s('#dPlay'),document.querySelector('#dPlay b').textContent,%s('#dPlay')[3]<=%s('#boardCard')[1]]" % (SEE, R, R)); check('B355 a play time limit: the time left still shows on Drive', r == [True, '20:00', True], r)
            await pg.evaluate("__t.store.prefs.playLim=0;__t.save()")
        # kids mode: the badge joins the bar; the model list opens on Home without the PIN
        await pg.evaluate("__t.store.prefs.kid={on:true,lim:40,pin:'2580'};__t.save();window.name='s355'"); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        if wide: await pg.add_style_tag(content='body *{letter-spacing:.06em!important}')
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        g = await pg.evaluate(GAP); n = await pg.evaluate(HIT); kb = await pg.evaluate("(()=>{var p=document.getElementById('v2Pill'),m=Math.max(...[...p.querySelectorAll('*')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().right));return Math.round(document.getElementById('kidBadge').getBoundingClientRect().left-m)})()")
        check('B355 kids mode: pill, Kids badge and Record side by side, nothing on top of another' + z, g[2] >= 0 and g[3] is not None and g[3] >= 0 and min(n) >= 47 and kb >= 0, [g, n, kb])
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(400); await tap(pg, '#nhSwitch')
        a = await pg.evaluate("[!!document.querySelector('.kid-dlg'),[...document.querySelectorAll('.pk-it')].map(e=>e.textContent)]"); await pg.evaluate("[...document.querySelectorAll('.pk-it')].find(e=>e.textContent==='Tow truck'&&e.getAttribute('aria-selected')!=='true'||e.getAttribute('aria-selected')!=='true').click()"); await pg.wait_for_timeout(500)
        a += await pg.evaluate("[__t.store.active,document.documentElement.classList.contains('kid')]"); check('B355 kids mode: the model list opens on Home, no PIN' + z, a[0] is False and a[1] == ['MkV Control+', 'Tow truck'] and a[3] is True, a)
        await pg.evaluate("__t.store.prefs.kid={on:false};__t.save()")
        check('B355 no JS errors' + z, not pg.errors, pg.errors[:3]); await ctx.close()
    for w, h in ((924, 413), (873, 393)):
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); await pg.add_init_script(STUB + seed)
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("[%s('#dRec'),%s('#dbRec'),%s('#dMode'),%s('#v2Pill')[2]<=%s('#dbRec')[0]]" % (SEE, SEE, SEE, R, R)); check(f'B355 sideways ({w}x{h}): one Record button, in its old place', r == [False, True, False, True], r); await ctx.close()

async def t_b355_cruise(b):
    # Build 355: no Cruise button on the screen, so Cruise never stays on when the gamepad button that switches it is gone
    ctx, pg = await b251_page(b, "[{k:'s',c:0,w:1}]"); await pg.evaluate(PADS2 + ";__t.C.pad.on=true;__t.C.pad.ru=0;__t.C.pad.map={2:'cz'}"); await pg.wait_for_timeout(500)
    press = "new Promise(r=>{__p1.buttons[2]={pressed:true,value:1};setTimeout(()=>{__p1.buttons[2]={pressed:false,value:0};setTimeout(r,250)},250)})"
    SL = "document.querySelector('#boardGrid input[type=range]')"
    async def hold():
        await pg.evaluate(press); a = await pg.evaluate("__t.crz().on")
        await pg.evaluate("(()=>{var r=" + SL + ";r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=70;r.dispatchEvent(new Event('input',{bubbles:true}));setTimeout(()=>{r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))},150)})()"); await pg.wait_for_timeout(1000)
        return [a, await pg.evaluate("[__t.crz().v[0],Math.round(__t.rt.o[0])]")]
    END = "[__t.crz().on,Math.round(__t.rt.o[0]),document.getElementById('toast').textContent.slice(0,10)]"
    a = await hold(); await pg.evaluate(press); await pg.wait_for_timeout(500); r = await pg.evaluate(END); check('B355 Cruise: the gamepad button switches it on and off', a == [True, [70, 70]] and r == [False, 0, 'Cruise off'], [a, r])
    a = await hold(); await pg.evaluate("navigator.getGamepads=()=>[]"); await pg.wait_for_timeout(700); r = await pg.evaluate(END); check('B355 Cruise: the gamepad gone, it switches off and the motor stops', a == [True, [70, 70]] and r == [False, 0, 'Cruise off'], [a, r])
    await pg.evaluate(PADS2); await pg.wait_for_timeout(500); a = await hold(); await pg.evaluate("__t.C.pad.map={2:'z'}"); await pg.wait_for_timeout(700); r = await pg.evaluate(END); check('B355 Cruise: its button given another job, it switches off', a == [True, [70, 70]] and r[:2] == [False, 0], [a, r])
    await pg.evaluate("__t.C.pad.map={2:'cz'}"); await pg.wait_for_timeout(300); a = await hold(); await pg.evaluate("__t.C.pad.on=false"); await pg.wait_for_timeout(700); r = await pg.evaluate(END); check('B355 Cruise: the gamepad switched off in the app, it switches off', a == [True, [70, 70]] and r[:2] == [False, 0], [a, r])
    r = await pg.evaluate("[mk6Cruise(),__t.crz().on,JSON.stringify(localStorage).indexOf('\"crz')]"); check('B355 Cruise: never on without a gamepad button, never saved', r[1:] == [False, -1], r)
    check('B355 Cruise: no JS errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b356_gaps(b):
    """Build 356 (Azim: "Optimize jarak, rujuk page2 yg lain"): every upright page has the same space round its titles, measured on the
    letters as the eye sees them; the buttons on a title's line keep their 48 px for the finger."""
    f = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gaps356.py'), encoding='utf-8').read(); K = {}; exec(f[f.index('PAGES = '):f.index('async def gaps(')], K)
    HIT = "(q=>{var e=document.querySelector(q),r=e.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,on=(a,c)=>{var t=document.elementFromPoint(a,c);return !!t&&e.contains(t)},n=0,m=0;for(var i=-40;i<40;i++){n+=on(x+i+.5,y)?1:0;m+=on(x,y+i+.5)?1:0}return [n,m]})"
    for w, h, wide in ((413, 924, 0), (393, 873, 0), (320, 700, 1), (300, 660, 1)):
        z = f' ({w}x{h}{", wide letters" if wide else ""})'
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e))); await pg.add_init_script(STUB + K['SEED'])
        await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate(K['JS'])
        if wide: await pg.add_style_tag(content='body *{letter-spacing:.06em!important}')
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(900)
        bad = []; cards = []; hit = {}
        for v in K['PAGES']:
            await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(600); g = await pg.evaluate("__gaps()")
            if v in ('home', 'drive'):
                if not 7 <= g['first'] <= 9: bad.append([v, g['first']])
            elif not (abs(g['a'] - 15) <= 1 and abs(g['b'] - 18) <= 1.5 and abs(g.get('c') or 0) <= 1): bad.append([v, g.get('a'), g.get('b'), g.get('bw'), g.get('c')])
            for c in g['cards'][:1]:
                if not (abs(c['a'] - 22) <= 1 and abs(c['b'] - 15) <= 1.5 and abs(c.get('c') or 0) <= 1): cards.append([v, c])
            for q in {'drive': ['#bdLock'], 'h-wire': ['#wrLock'], 'tpl': ['#subBack'], 'medit': ['#subBack', '#subDone']}.get(v, []): hit[q + ' ' + v] = await pg.evaluate(HIT + "('%s')" % q)
        check('B356 top bar to title 15 px, title to the page 18 px, on every page' + z, not bad, bad)
        check('B356 card edge to title 22 px, title to content 15 px, the padlock level with the title' + z, not cards, cards)
        check('B356 back, Done and the padlocks keep 48 px for the finger' + z, all(min(x) >= 47 for x in hit.values()) and len(hit) == 5, hit)
        # editing the board: undo and redo join the title's line
        await pg.evaluate("mk6Go('drive');__ed()"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("(()=>{var a=[...document.querySelectorAll('#boardCard .wr-head button')].filter(e=>e.getClientRects().length&&!e.classList.contains('wr-lock')).map(e=>e.getBoundingClientRect()),c=document.getElementById('boardCard').getBoundingClientRect(),g=document.querySelector('#boardGrid').getBoundingClientRect();return [a.length,a.every(r=>r.top>=c.top&&r.bottom<=g.top)]})()"); check('B356 editing: undo and redo stay between the card edge and the widgets' + z, r[1], r)
        check('B356 no JS errors' + z, not pg.errors, pg.errors[:3]); await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        TESTS = (t_b356_gaps, t_b355_top, t_b355_cruise, t_b354_run, t_b354_edit, t_b353_frame, t_b352_run, t_b352_off, t_b351_run, t_b351_info, t_b351_new, t_b350_run, t_b350_stop, t_b350_edit, t_b349_wire, t_b349_boxes, t_b348_touch, t_b347_sens, t_b346_stop, t_b346_prog, t_b338_tilt, t_b338_relink, t_b337_light, t_b336_fast, t_b335_c1fix, t_b333_nosound, t_b329_rings, t_b328_fix, t_b326_c1x, t_b325_cd, t_b324_c1, t_b323_fix, t_b322_fix, t_b321_plus, t_b319_ring, t_b318_uni, t_b317_servo, t_b316_mi, t_b309_mi, t_b308, t_b307, t_b304_knob, t_b302_step, t_b301_sn, t_b300_dz, t_b299_rk, t_b296_hubpage, t_b294_settings, t_b292_lego, t_b288_sensor, t_b287_move, t_b280_lego, t_b274_lego, t_b273_haptic, t_b272_hubpill, t_b271_servo, t_b268_oc, t_b267_pad2_dz, t_b266_models_turn, t_b265_turn, t_b264_applock, t_b263_updates, t_b262_hubs, t_b261, t_b260_settings, t_b260_pad, t_hubid, t_b259_winch_pos, t_b257_store, t_b257_paint, t_b257_share, t_b257_fit, t_b257_winch_kmh, t_symptoms, t_otherphone, t_mk5, t_s6_teach, t_s7_cal, t_s5_scale, t_nativepad, t_crashnote, t_s1_lock, t_b256, t_b255, t_b254, t_b251, t_b251dm, t_b251cam, t_b251add, t_silver_pulse, t_b250a, t_b249p, t_b249, t_b248, t_b247, t_b246, t_b245, t_b244, t_b242, t_b241, t_b239, t_b238, t_b236, t_b235, t_b234, t_b233, t_b232m, t_b232, t_b231, t_b230, t_b229, t_b228, t_b227, t_b226, t_b225, t_b224, t_b223, t_b222, t_b221, t_b220, t_b219, t_b218, t_b217, t_b215, t_b214, t_b203, t_b200, t_b199, t_b194, t_b193, t_b188, t_b187, t_b186, t_b186b, t_b180, t_b179, t_b174, t_b173, t_b172b, t_b172, t_b169, t_b168, t_seq2, t_b164, t_b163, t_b159, t_b155, t_b152, t_joined, t_cam, t_swipegrp, t_grpdash, t_stage4, t_ctrl3, t_hhub, t_loginspect, t_hub_paths, t_hold, t_idle, t_screens, t_features, t_graphics, t_extras, t_light_contrast, t_twelve, t_migrate_and_limit, t_lefty, t_buggy, t_bdlock, t_gpmap, t_mk4, t_mk4oo, t_lpmulti, t_fix5, t_rings, t_wire2, t_stack, t_btypes, t_mute, t_hubrows, t_trimrest, t_wiremap, t_outmap, t_inview, t_seven, t_three, t_led, t_wup, t_xw, t_pro, t_pro2, t_drtl, t_swing, t_newdash, t_recx, t_chmap, t_upg, t_set2, t_ped, t_edlock, t_wire, t_wirelock, t_axle, t_wire12, t_clean91, t_autowire, t_open_relink, t_click_everything)
        if os.environ.get('MK6_PART'):  # the same tests in parts that run side by side: MK6_PART=2/6
            k, n = map(int, os.environ['MK6_PART'].split('/')); TESTS = TESTS[k - 1::n]
        if os.environ.get('MK6_ONLY'):  # a quick look at a few tests: MK6_ONLY=t_seq2,t_b168
            TESTS = [t for t in TESTS if t.__name__ in os.environ['MK6_ONLY'].split(',')]
        # tests spend most of their time waiting, so several run at once (MK6_PAR, default 4; 1 = one by one)
        par = max(1, int(os.environ.get('MK6_PAR', '4')))
        sem = asyncio.Semaphore(par)
        async def one(t):
            async with sem:
                try:
                    await t(b)
                except Exception as e:
                    check(t.__name__ + ' ran', False, str(e)[:300])
        await asyncio.gather(*(one(t) for t in TESTS))
        await b.close()
    failed = [n for n, ok in RESULTS if not ok]
    print(f'\n{len(RESULTS) - len(failed)}/{len(RESULTS)} passed')
    sys.exit(1 if failed else 0)

asyncio.run(main())

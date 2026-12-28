"""Build 321 full check (Azim: "Check, jangan ada bugs lagi"): every bottom-bar tab and every sub page at his two phone
sizes, portrait and landscape, and narrow 310 px. Per page: page errors, the tab bar and its +, anything past the screen
edge, and every list (select) that only updates after a tap elsewhere. Also the Models card rings, the Mi box and the
joystick settings. Prints AUD lines and small JPEG pictures (SHOT). Not a test: Claude reads the results."""
import asyncio, os, base64, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {'oppo-port': (413, 924), 'oppo-land': (924, 413), 'redmi-port': (393, 873), 'redmi-land': (873, 393), 'narrow-port': (310, 690), 'narrow-land': (690, 310)}
if os.environ.get('AUD_LAY'): LAY = {k: v for k, v in LAY.items() if k in os.environ['AUD_LAY'].split(',')}  # the publish gate runs the sizes side by side
PAGES = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'm-ch', 'h-prob', 'h-help', 'h-wire', 'h-bud', 'h-cal', 'h-wck', 'h-diag', 'h-hubs',
         'd-rec', 'd-seq', 'd-qa', 's-disp', 's-saf', 's-snd', 's-hub', 's-vib', 's-bat', 's-abt', 'safety', 'backup', 'm-tilt', 'm-pad']
SHOTS = ('redmi-port', 'redmi-land')
MIB = [{'k': 'j', 'c': 0, 'd': 2, 'm': 'car', 'w': 1, 'lbl': 'Mi Tank', 'g': [0, 0, 16, 24]},
       {'k': 'f', 'c': 0, 'w': 1, 'lbl': 'Pick Up', 'g': [16, 0, 10, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'lbl': 'Right wheel', 'g': [26, 0, 10, 12]},
       {'k': 'f', 'c': 2, 'w': 1, 'lbl': 'Steering', 'g': [16, 12, 10, 12]}, {'k': 'b', 'c': 0, 'w': 1, 'g': [26, 12, 10, 12]}]
def miseed():
    cfg = {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [30, 6, 6], 'hubA': [{'a': 'C4:7F:51:00:00:09', 'n': 'Mibot'}, None, None], 'board': MIB, 'dgv': 2}
    st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'My board', 'cfg': cfg}, {'id': 'm2', 'name': 'Truck', 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'hubT': [6, 6, 6], 'board': [], 'dgv': 2}}], 'prefs': {'seen': True}}
    return "localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");"
HI = ("window.__hi=[{mi:1,mv:12400,bat:94,chg:0,beat:1,rd:0,test:0,xy:[128,128],wm:1,sv:[25,0,25]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
OVER = """(function(root){root=root||document.body;var W=innerWidth,o=[];[...root.querySelectorAll('*')].forEach(function(e){var r=e.getBoundingClientRect();if(r.width<2||r.height<2) return;
  var cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none'||cs.position==='fixed'&&e.closest('.toast,#toast')) return;
  if(r.right<=W+1&&r.left>=-1) return;for(var a=e.parentElement;a&&a!==document.body;a=a.parentElement){var s=getComputedStyle(a);if(/(auto|scroll|hidden|clip)/.test(s.overflowX)){var ar=a.getBoundingClientRect();if(ar.right<=W+1&&ar.left>=-1) return}}
  if(e.closest('[aria-hidden=true],.v2-scr[hidden]')) return;o.push((e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+(e.className&&e.className.baseVal===undefined?String(e.className).split(' ')[0]:''))+'@'+Math.round(r.left)+'-'+Math.round(r.right))});return o.slice(0,6)})"""
BAR = "(function(){var n=document.querySelector('.v2-nav');if(!n||getComputedStyle(n).display==='none'||n.getBoundingClientRect().top>=innerHeight) return 'no bar';var p=document.getElementById('tabPlus'),r=p.getBoundingClientRect();return getComputedStyle(p).display!=='none'&&r.width>20&&r.top<innerHeight?'bar+':'bar NO +'})()"
SELS = """(function(){return [...document.querySelectorAll('select')].filter(s=>{var r=s.getBoundingClientRect();return r.width>0&&r.height>0&&!s.disabled&&s.options.length>1&&getComputedStyle(s).visibility!=='hidden'}).slice(0,10).map((s,i)=>{s.dataset.aud=i;return (s.getAttribute('aria-label')||(s.closest('label')||{}).textContent||s.id||'?').slice(0,40)})})()"""
async def selcheck(pg, tag):
    names = await pg.evaluate(SELS)
    res = []
    for i, nm in enumerate(names):
        r = await pg.evaluate("""i=>{var s=document.querySelector('select[data-aud="'+i+'"]');if(!s) return null;var box=s.closest('.lg-hub,.p2,.hst,details,section,.gbox')||document.body;
          window.__aud={s:s,old:s.value,box:box};s.focus();s.selectedIndex=(s.selectedIndex+1)%s.options.length;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));return 1}""", i)
        if r is None: continue
        await pg.wait_for_timeout(180)
        a = await pg.evaluate("(function(){var b=window.__aud.box;return b&&b.isConnected?b.innerText:'(gone)'})()")
        await pg.evaluate("(function(){var s=window.__aud.s;if(s&&s.isConnected) s.blur();var a=document.activeElement;if(a&&a.blur) a.blur()})()")
        await pg.wait_for_timeout(900)
        b = await pg.evaluate("(function(){var b=window.__aud.box;return b&&b.isConnected?b.innerText:'(gone)'})()")
        if a != b: res.append(nm)
        await pg.evaluate("""(function(){var q=window.__aud,s=q.s;if(!s||!s.isConnected){s=null}if(s){s.value=q.old;s.dispatchEvent(new Event('change',{bubbles:true}));s.blur()}})()""")
        await pg.wait_for_timeout(300)
    print('AUD', tag, 'lists', len(names), 'late:', res)

async def page_run(b, nm, W, H, seed, pages, prefix):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script(g['STUB'] + (seed or '') + (HI if seed else ''))
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    if seed:
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1000)
    for v in pages:
        n0 = len(errs)
        try:
            await pg.evaluate("v=>{document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());mk6Go(v)}", v); await pg.wait_for_timeout(700)
            await pg.evaluate("var a=document.getElementById('hubAdv');if(a) a.open=true;document.querySelectorAll('details').forEach(d=>{if(d.closest('.v2-scr:not([hidden])')) d.open=true})"); await pg.wait_for_timeout(200)
            cur = await pg.evaluate("document.documentElement.getAttribute('data-v')")
            bar = await pg.evaluate(BAR)
            over = await pg.evaluate(OVER + "()")
            print('AUD', prefix, nm, v, 'at', cur, bar, 'over:', over, 'errs:', errs[n0:])
            if nm in SHOTS:
                await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
                await pg.screenshot(path=os.path.join(OUT, 'aud-%s-%s-%s.jpg' % (prefix, nm, v)), type='jpeg', quality=55, full_page=False)
            await selcheck(pg, '%s %s %s' % (prefix, nm, v))
        except Exception as e:
            print('AUD', prefix, nm, v, 'FAILED', str(e)[:200])
    await ctx.close()

async def rings(b, nm, W, H):
    ctx = await b.new_context(viewport={'width': W, 'height': H})
    pg = await ctx.new_page()
    await pg.add_init_script(g['STUB'] + miseed() + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    out = []
    for i in (0, 1):
        await pg.evaluate("mk6Go('home')"); await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(600)
        await pg.evaluate("i=>window.mk6ModelMenu(i)", i); await pg.wait_for_timeout(400)
        out.append(await pg.evaluate("(function(){var c=document.querySelector('#mList .v2-mcard.mm-on');return c?[c.classList.contains('v2on'),/255, 196, 0/.test(getComputedStyle(c).boxShadow+getComputedStyle(c).borderColor),!!document.querySelector('.mm-pop')]:'no menu'})()"))
    print('AUD rings', nm, out)
    await ctx.close()

async def joy(b, nm, W, H):
    turn = W > H
    ctx = await b.new_context(viewport={'width': H, 'height': W} if turn else {'width': W, 'height': H})
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    await pg.add_init_script(g['STUB'] + miseed() + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200)
    await pg.evaluate("__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(400)
    if turn:
        await pg.set_viewport_size({'width': W, 'height': H}); await pg.wait_for_timeout(600)
    for card in ('Tank', 'Custom', 'Car'):
        await pg.evaluate("n=>{var b=[...document.querySelectorAll('#gEdit .veh-card')].find(b=>b.querySelector('b').textContent===n);b&&b.click()}", card); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[[...document.querySelectorAll('#gEdit .veh-card')].map(c=>c.querySelector('b').textContent+(c.classList.contains('on')?'*':'')).join(','),[...document.querySelectorAll('#gEdit .veh-row')].map(r=>r.innerText.replace(/\\s+/g,' ')).join('|')]")
        over = await pg.evaluate(OVER + "(document.getElementById('gEdit'))")
        print('AUD joy', nm, card, r, 'over:', over)
    await selcheck(pg, 'joy ' + nm)
    print('AUD joy', nm, 'errs:', errs)
    await pg.screenshot(path=os.path.join(OUT, 'aud-joy-%s.jpg' % nm), type='jpeg', quality=55) if nm in SHOTS else None
    await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H) in LAY.items():
            await page_run(b, nm, W, H, None, PAGES, 'mk')
            await page_run(b, nm, W, H, miseed(), ['home', 'drive', 'models', 'h-hubs', 'h-wire', 'h-diag', 's-hub'], 'mi')
            await rings(b, nm, W, H)
            await joy(b, nm, W, H)
        await b.close()
    for n in [] if os.environ.get('AUD_LAY') else sorted(os.listdir(OUT)):
        if not n.startswith('aud-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

"""Build 332 check (was 327) that the speed fixes change nothing on screen: the same pages, drawn by build 326 (OLD root) and by
this branch, at Azim's Redmi size upright and sideways, with animations frozen, compared pixel by pixel. Also the
sideways board in edit mode after tapping a widget (327 changes only the two widgets; 326 drew the whole board).
Prints LOOK lines; pictures of any page that differs go into the log as SHOT lines (base64 JPEG)."""
import asyncio, os, sys, json, io, base64
from playwright.async_api import async_playwright
from PIL import Image, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__))
NEW = os.path.dirname(os.path.dirname(HERE)); OLD = os.environ['OLD']
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'look'}
exec(compile(src, 'test_ui.py', 'exec'), g)
P = {'__file__': os.path.join(HERE, 'perf_326.py'), '__name__': 'perfmod'}; exec(compile(open(os.path.join(HERE, 'perf_326.py')).read().rsplit('asyncio.run(main())', 1)[0].replace("exec(compile(src, 'test_ui.py', 'exec'), g)", "pass"), 'perf', 'exec'), P)
FREEZE = "addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';document.head.appendChild(s)});Date.now=(function(){var t0=1766390400000,r0=performance.now();return function(){return t0+(performance.now()-r0)}})();"
PAGES = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'm-ch', 'h-prob', 'h-help', 'h-wire', 'h-bud', 'h-cal', 'h-wck', 'h-diag', 'h-hubs', 'd-rec', 'd-seq', 'd-qa', 's-disp', 's-saf', 's-snd', 's-hub', 's-vib', 's-bat', 's-abt', 'safety', 'backup', 'm-tilt', 'm-pad']
SND1 = ("localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Tune',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,6,31],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],board:[{k:'j',c:0,c2:6,d:1,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,14,24]},"
        "{k:'dk',c:0,w:2,g:[14,0,17,24]},{k:'mu',c:12,w:2,g:[31,0,17,24]}]}}],prefs:{seen:true}}));")
SND2 = ("localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Sound',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,6,31],mivol:[7,-1,-1],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],board:[{k:'j',c:0,c2:6,d:1,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,14,24]},"
        "{k:'hn',c:0,w:1,g:[14,0,10,24]},{k:'sd',c:1,w:2,g:[24,0,24,24]}]}}],prefs:{seen:true}}));")
HI3 = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]},{},{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}];"
       "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
async def boards(b, root, W, H, tag):
    out = {}
    for nm, sd in (('tune', SND1), ('sound', SND2)):
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=True, is_mobile=True)
        pg = await ctx.new_page()
        await pg.add_init_script(g['STUB'] + sd + HI3 + FREEZE)
        await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
        await pg.goto('file://' + os.path.join(root, 'app/src/main/assets/index.html') + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=30000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')"); await pg.wait_for_timeout(1500)
        for v in ('drive', 'h-hubs', 'home'):
            await pg.evaluate("v=>{mk6Go(v);scrollTo(0,0)}", v); await pg.wait_for_timeout(1200)
            await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.style.visibility='hidden'})")
            out['%s-%s' % (nm, v)] = await pg.screenshot(type='png')
        await ctx.close()
    return out
async def rotate(b, root, W, H):
    # start upright, turn sideways, then upright again: the board follows each turn
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); await pg.add_init_script(g['STUB'] + P['seed']() + P['HI'] + FREEZE)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto('file://' + os.path.join(root, 'app/src/main/assets/index.html') + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=30000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1500)
    out = {}
    for k, (w, h) in enumerate(((H, W), (W, H), (H, W))):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.style.visibility='hidden'})")
        out['turn%d-%dx%d' % (k, w, h)] = await pg.screenshot(type='png')
        out['turn%d-state' % k] = await pg.evaluate("JSON.stringify([document.documentElement.classList.contains('dash'),document.querySelectorAll('#boardGrid .bdw').length])")
    await ctx.close(); return out
async def shots(b, root, W, H, tag):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    await pg.add_init_script(g['STUB'] + P['seed']() + P['HI'] + FREEZE)
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto('file://' + os.path.join(root, 'app/src/main/assets/index.html') + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=30000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready')")
    await pg.wait_for_timeout(1500)
    out = {}
    for v in PAGES:
        await pg.evaluate("v=>{mk6Go(v);scrollTo(0,0)}", v); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.style.visibility='hidden'})")
        out[v] = await pg.screenshot(type='png')
    if W > H:
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(800)
        await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector(document.documentElement.classList.contains('dash')?'#dbEdit':'#bdEdit').click()"); await pg.wait_for_timeout(800)
        cdp = await ctx.new_cdp_session(pg)
        for k, pick in enumerate((1, 3, 3, 2)):
            r = await pg.evaluate("i=>{var e=document.querySelectorAll('#boardGrid .bdw')[i];var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.6]}", pick)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': r[0], 'y': r[1], 'id': 5}]})
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(700)
            await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.style.visibility='hidden'})")
            out['edit-pick%d-w%d' % (k, pick)] = await pg.screenshot(type='png')
        # a tool on the picked widget still works after the quick pick: Duplicate adds a widget
        n0 = await pg.evaluate("document.querySelectorAll('#boardGrid .bdw').length")
        await pg.evaluate("var b=[...document.querySelectorAll('#boardGrid .bdw.sel .bdw-ed button')].find(x=>x.innerHTML.indexOf('copy')>=0||/Duplicate/.test(x.title+x.getAttribute('aria-label')));b&&setTimeout(function(){b.click()},200)")
        await pg.wait_for_timeout(800)
        n1 = await pg.evaluate("document.querySelectorAll('#boardGrid .bdw').length")
        print('LOOK', tag, root == NEW and 'new' or 'old', 'duplicate after pick: widgets %d -> %d' % (n0, n1))
    print('LOOK', tag, root == NEW and 'new' or 'old', 'page errors', errs[:4])
    await ctx.close(); return out
def small(png):
    im = Image.open(io.BytesIO(png)).convert('RGB'); im.thumbnail((900, 900)); bb = io.BytesIO(); im.save(bb, 'JPEG', quality=50); return base64.b64encode(bb.getvalue()).decode()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        bad = 0
        for tag, (W, H) in {'redmi-port': (393, 873), 'redmi-land': (873, 393), 'oppo-port': (413, 924), 'oppo-land': (924, 413), 'narrow-port': (310, 690), 'narrow-land': (690, 310)}.items():
            a = await shots(b, OLD, W, H, tag); n = await shots(b, NEW, W, H, tag)
            if 'narrow' not in tag:
                a.update(await boards(b, OLD, W, H, tag)); n.update(await boards(b, NEW, W, H, tag))
            if tag in ('redmi-port', 'oppo-port'):
                ra = await rotate(b, OLD, W, H); rn = await rotate(b, NEW, W, H)
                for k in list(ra):
                    if k.endswith('-state'): print('LOOK', tag, k, 'old', ra.pop(k), 'new', rn.pop(k))
                a.update(ra); n.update(rn)
            for k in a:
                if not isinstance(a[k], (bytes, bytearray)): continue
                ia = Image.open(io.BytesIO(a[k])).convert('RGB'); ib = Image.open(io.BytesIO(n[k])).convert('RGB')
                if ia.size != ib.size: print('LOOK', tag, k, 'SIZE DIFFERS', ia.size, ib.size); bad += 1; continue
                d = ImageChops.difference(ia, ib).convert('L').point(lambda x: 255 if x > 24 else 0)
                px = sum(1 for v in d.getdata() if v); pc = 100.0 * px / (ia.size[0] * ia.size[1])
                print('LOOK', tag, k, 'same' if px == 0 else 'differs %.3f%% (%d px) box %s' % (pc, px, d.getbbox()))
                if px: bad += 1; print('SHOT', 'old-%s-%s.jpg' % (tag, k), small(a[k])); print('SHOT', 'new-%s-%s.jpg' % (tag, k), small(n[k]))
        print('LOOK pages that differ:', bad)
        await b.close()
asyncio.run(main())

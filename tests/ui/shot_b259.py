"""Build 259 pictures and numbers from the real app.
1. CSS check: every view and several states drawn with the old styles (build 258, _cssbefore.html) and the new, smaller
   styles, both with the same app.js. Any pixel that differs is counted and a diff picture is kept.
2. Winch P1-P3: before (build 258, _before.html + _before_app.js) and after, portrait and landscape.
Run: python tests/ui/shot_b259.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
from PIL import Image, ImageChops
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot_b251 import STUB
from shot_b252 import ROOT, HTML

ASSETS = os.path.dirname(HTML)
BEFORE = os.path.join(ASSETS, '_before.html')
CSSBEFORE = os.path.join(ASSETS, '_cssbefore.html')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b259'))
VIEWS = ['home', 'drive', 'models', 'settings', 'tpl', 'medit', 'safety', 'backup', 'h-prob', 'h-help', 'h-wire', 'h-bud', 'h-cal',
         'h-wck', 'h-diag', 'h-hubs', 'd-rec', 'd-seq', 'd-qa', 's-disp', 's-ctl', 'm-tilt', 'm-pad']
ED = "window.__ed=function(){var b=document.getElementById('bdEdit');if(b.getAttribute('aria-pressed')==='true'){b.click()}else{if(b.disabled)onHubState('off');b.click()}};"
BOARD = ("[{k:'f',c:0,w:2},{k:'s',c:1,w:1},{k:'s',c:2,w:1},{k:'wn',c:3,w:2,r:40,ps:[10,null,60]},{k:'sw',c:4,w:2,a:20,ps:[0,45,null]},"
         "{k:'pd',c:5,w:2},{k:'jg',c:2,w:2},{k:'dm',w:1}]")
WINCH = "[{k:'wn',c:0,w:2,r:40,ps:[10,null,60]},{k:'f',c:1,w:2},{k:'sw',c:2,w:2,a:20,ps:[0,45,null]}]"


def seed(board, dash=False, prefs=''):
    return ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Excavator',cfg:{layout:'board',%slimit:100,ramp:0,"
            "ch:[{name:'Left wheel'},{name:'Right wheel'},{name:'Boom'},{name:'Turret'},{name:'Arm'},{name:'Bucket'}],board:%s}}],prefs:{seen:true,wn:99,tour:true%s}}))})();") % (
        'dash:true,' if dash else '', board, prefs)

# state name, viewport, prefs, dash board, views, then what to do after mk6Go
STATES = [
    ('p', (390, 844), '', False, VIEWS, None),
    ('land', (844, 390), '', True, ['drive', 'home', 'settings'], None),
    ('edit', (390, 844), '', False, ['drive'], "__ed()"),
    ('editland', (844, 390), '', True, ['drive'], "__ed()"),
    ('light', (390, 844), ",ui:'light'", False, ['home', 'drive', 'models', 'settings', 's-disp', 'h-wire'], None),
    ('hc', (390, 844), ',hc:true', False, ['home', 'drive', 'models', 'settings'], None),
    ('kid', (390, 844), ",kid:{on:true,lim:50,pin:'1234'}", False, ['home', 'drive', 'models'], None),
    ('cb', (390, 844), ',cb:true', False, ['drive'], None),
]


async def page(b, html, vp, board, dash, prefs, appjs_hook=None):
    ctx = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=1, has_touch=True, is_mobile=True, reduced_motion='reduce')
    pg = await ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.add_init_script(STUB + ED + seed(board, dash, prefs))
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(600)
    return ctx, pg


SWAP = """t=>{const st=document.querySelector('style');if(!window.__newCss)window.__newCss=st.textContent;st.textContent=t===null?window.__newCss:t}"""


async def snap(pg, path):
    await pg.evaluate("document.querySelectorAll('.toast,#toast,.tst').forEach(e=>e.remove())")
    await pg.wait_for_timeout(150)
    await pg.screenshot(path=path, full_page=True, animations='disabled', caret='hide')


async def css_check(b, info):
    """Same page, same moment: draw it with the new styles, swap the style text for the old one, draw again, swap back.
    Two separate page loads differ by timing (hints, animations), so the swap keeps the comparison fair."""
    d = os.path.join(OUT, 'css'); os.makedirs(d, exist_ok=True)
    h = open(CSSBEFORE).read(); old = h[h.index('>', h.index('<style')) + 1:h.index('</style>')]
    res = []
    for name, vp, prefs, dash, views, act in STATES:
        ctx, pg = await page(b, HTML, vp, BOARD, dash, prefs)
        for v in views:
            a, z = os.path.join(d, f'{name}-{v}-old.png'), os.path.join(d, f'{name}-{v}-new.png')
            try:
                await pg.evaluate("v=>{document.querySelectorAll('.gedit').forEach(e=>e.remove());mk6Go(v)}", v)
                await pg.wait_for_timeout(1500)
                if act: await pg.evaluate(act); await pg.wait_for_timeout(1200)
                await snap(pg, z)
                await pg.evaluate(SWAP, old); await pg.wait_for_timeout(300)
                await snap(pg, a)
                await pg.evaluate(SWAP, None); await pg.wait_for_timeout(300)
                await snap(pg, z + '2.png')
                if act: await pg.evaluate(act); await pg.wait_for_timeout(200)
            except Exception as e:
                print('css', name, v, 'failed', e); res.append([name, v, 'failed', str(e)[:120]]); continue
            A, Z, Z2 = (Image.open(x).convert('RGB') for x in (a, z, z + '2.png'))
            noise = Z.size == Z2.size and ImageChops.difference(Z, Z2).getbbox() is not None
            os.remove(z + '2.png')
            if A.size != Z.size:
                res.append([name, v, 'size', A.size, Z.size, noise]); continue
            diff = ImageChops.difference(A, Z); box = diff.getbbox()
            n = 0 if not box else sum(1 for p in diff.crop(box).getdata() if p != (0, 0, 0))
            res.append([name, v, n, box, noise])
            if n:
                m = diff.point(lambda x: 255 if x else 0)
                out = Image.new('RGB', (A.width * 3, A.height)); out.paste(A, (0, 0)); out.paste(Z, (A.width, 0)); out.paste(m, (A.width * 2, 0))
                out.save(os.path.join(d, f'DIFF-{name}-{v}.png'))
            os.remove(a)
            if not n: os.remove(z)
            print('css', name, v, n, box, 'noise' if noise else '')
        if pg.errs: info.setdefault('errors', []).append([name, pg.errs[:2]])
        await ctx.close()
    info['css'] = res


async def winch(b, info):
    d = os.path.join(OUT, 'winch'); os.makedirs(d, exist_ok=True)
    for tag, html in (('before', BEFORE), ('after', HTML)):
        if not os.path.exists(html): continue
        for name, vp, dash in (('portrait', (390, 844), False), ('landscape', (844, 390), True)):
            ctx = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=2, has_touch=True, is_mobile=True)
            pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
            await pg.add_init_script(STUB + ED + seed(WINCH, dash))
            await pg.goto('file://' + html + '?mk6test')
            await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var g=document.getElementById('gSkip');if(g)g.click();document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
            await pg.wait_for_timeout(900)
            await pg.screenshot(path=os.path.join(d, f'{tag}-{name}.png'))
            r = await pg.evaluate("""(()=>{const w=document.querySelector('#boardGrid .bdw[data-k=wn]');if(!w)return null;const q=w.getBoundingClientRect();
              const ps=[...w.querySelectorAll('.swp-p,.swp-sv')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),r.right<=q.right+1&&r.bottom<=q.bottom+1]});
              return {w:Math.round(q.width),h:Math.round(q.height),buttons:ps,texts:[...w.querySelectorAll('.swp-p')].map(e=>e.textContent)}})()""")
            if tag == 'after':
                await pg.evaluate("document.querySelectorAll('#boardGrid .bdw[data-k=wn] .swp-p')[0].click()")
                await pg.wait_for_timeout(700)
                await pg.screenshot(path=os.path.join(d, f'{tag}-{name}-going.png'))
                r = r or {}
                r['going'] = await pg.evaluate("[__t.C.board[0].r,document.querySelector('#boardGrid .bdw[data-k=wn] .swp-st').textContent]")
            info.setdefault('winch', {})[tag + '-' + name] = [r, errs[:2]]
            print('winch', tag, name, json.dumps(r))
            await ctx.close()


async def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        try: await winch(b, info)
        except Exception as e: print('winch failed', e)
        if os.path.exists(CSSBEFORE):
            try: await css_check(b, info)
            except Exception as e: print('css failed', e)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'ukuran.json'), 'w'), indent=1)

if __name__ == '__main__':
    asyncio.run(main())

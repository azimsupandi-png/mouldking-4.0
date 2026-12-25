"""Build 355: Drive and Home before (354) and after (355), the real app at Azim's phone sizes. OLD = folder with 354's app."""
import asyncio, os, json, base64
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read(); G = {}; exec(src[src.index('STUB = """'):src.index('RESULTS = []')], G)
P = '/app/src/main/assets/index.html'; NEW = 'file://' + ROOT + P; OLD = 'file://' + os.path.abspath(os.environ['OLD']) + P
CH = ','.join("{name:'Channel %s'}" % 'ABCDEF'[i % 6] for i in range(18))
BOARD = "[{k:'f',c:3,w:1},{k:'f',c:1,w:1},{k:'xy',c:0,d:1,w:1,sw:1},{k:'xy',c:2,d:3,w:1,sw:1},{k:'i',c:2,w:1},{k:'i',c:0,w:1}]"
SEED = "(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'MkV Control+',cfg:{layout:'board',limit:100,hubs:[0,1,2],hubT:[40,6,4],ch:[" + CH + "],board:" + BOARD + "}},{id:'m2',name:'Tow truck',cfg:{}}],prefs:{seen:true,wn:99,tour:true}}));localStorage.setItem('mk6hint_plus','1');localStorage.setItem('mk6wnSeen','999')})();"
SZ = {'oppo-tegak': (413, 924, 3), 'redmi-tegak': (393, 873, 2.75), 'sempit-320': (320, 700, 3), 'oppo-melintang': (924, 413, 3), 'redmi-melintang': (873, 393, 2.75)}
async def snap(b, html, nm, state):
    W, H, D = SZ[nm]; ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, has_touch=True, is_mobile=True); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); await pg.add_init_script(G['STUB'].replace('battery:function(){return 84}', 'battery:function(){return 70}') + SEED)
    await pg.goto(html + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    if nm.startswith('sempit'): await pg.add_style_tag(content='body *{letter-spacing:.06em!important}')
    if state == 'kids': await pg.evaluate("__t.store.prefs.kid={on:true,lim:40,pin:'2580'};__t.save()"); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready');mk6Go('%s')" % ('home' if state == 'home' else 'drive')); await pg.wait_for_timeout(1500)
    if state == 'home': await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1500)  # a hub that connects opens Drive by itself
    if state.startswith('p-'): await pg.evaluate("v=>mk6Go(v)", state[2:]); await pg.wait_for_timeout(1000)
    if state == 'rakam': await pg.evaluate("(document.getElementById(innerWidth>innerHeight?'dbRec':'dRec')).click()"); await pg.wait_for_timeout(300); await pg.evaluate("__t.S.rec.start-=83000"); await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>e.hidden=true)"); await pg.wait_for_timeout(300)
    im = await pg.screenshot(animations='disabled'); await ctx.close()
    if errs: print('ERR', nm, state, errs[:3])
    return base64.b64encode(im).decode()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); sem = asyncio.Semaphore(4)
        async def pair(nm, state):
            async with sem:
                W, H, D = SZ[nm]; two = [await snap(b, OLD, nm, state), await snap(b, NEW, nm, state)]; wide = W > H
                pg = await b.new_page(viewport={'width': (W if wide else 2 * W + 24) + 40, 'height': 300}, device_scale_factor=2)
                await pg.set_content('<body style="margin:0;padding:16px 20px;background:#2a2f38;font:700 17px sans-serif;color:#fff"><div style="display:flex;gap:24px;flex-direction:%s">%s</div></body>' % ('column' if wide else 'row',
                    ''.join('<div><div style="margin-bottom:8px">%s</div><img style="display:block;width:%dpx" src="data:image/png;base64,%s"></div>' % (t, W, im) for t, im in zip(('Sebelum (354)', 'Selepas (355)'), two))))
                await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'd355-%s-%s.jpg' % (state, nm)), type='jpeg', quality=88, full_page=True); await pg.close()
        await asyncio.gather(*(pair(n, s) for n, s in [('oppo-tegak', 'drive'), ('redmi-tegak', 'drive'), ('oppo-tegak', 'home'), ('redmi-tegak', 'home'), ('oppo-tegak', 'rakam'), ('sempit-320', 'drive'), ('sempit-320', 'home'), ('redmi-tegak', 'kids'), ('sempit-320', 'kids'), ('oppo-melintang', 'drive'), ('redmi-melintang', 'drive')]))
        await b.close()
asyncio.run(main())

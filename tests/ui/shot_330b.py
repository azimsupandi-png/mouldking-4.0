"""Build 330 pictures as built (for the side-by-side with sketch/mi-330): sound on the Mi hubs (Azim picked all three): a Horn widget and a Sounds
widget on the Drive board, and Speaker volume for each Mi hub in Settings > Hubs, at Azim's phone sizes and 310 px.
Prints PNGs as SHOT lines."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
SK = open(os.path.join(HERE, '..', '..', 'sketch', 'mi-330', 'sk_330.js'), encoding='utf-8').read()
LAY = {'redmi-land': (873, 393, 2.75), 'oppo-land': (924, 413, 3), 'redmi-port': (393, 873, 2.75), 'oppo-port': (413, 924, 3), 'narrow-port': (310, 690, 2)}
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Three Mi',cfg:{layout:'board',dgv:2,hubs:[0,1,2],hubT:[30,30,31],mivol:[10,10,8],"
        "hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},{a:'C4:7F:51:00:00:0A',n:'Mibot'},{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'}],misv:[{n:25},{n:-1},{n:25}],"
        "board:[{k:'j',c:0,c2:6,d:1,m:'axis',w:1,vh:'car',lbl:'Mi car',g:[0,0,14,24]},{k:'hn',c:0,w:1,g:[14,0,10,24]},{k:'sd',c:1,w:2,g:[24,0,24,24]}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]},{mi:1,mv:12350,bat:88,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[-1,0,-1]},"
      "{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[25,0,-1]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
ERRS = []

async def page(b, W, H, D, tab, go):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI + "window.__skTab='%s';" % tab + "window.MK6Bridge.hubSound=function(){return true};window.MK6Bridge.hubVolume=function(){return true};")
    pg.on('console', lambda m: ERRS.append('console: ' + m.text) if m.type in ('error', 'warning') else None)
    await pg.goto(g['HTML'] + '?mk6test')
    try:
        await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    except Exception as e:
        print('NOT READY', ERRS[:10]); raise
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('%s')" % go); await pg.wait_for_timeout(1500)
    if tab == 'piano': await pg.evaluate("[...document.querySelectorAll('.snd-tb button')].find(e=>e.textContent==='Piano').click()")
    await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
    return ctx, pg

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            for tab in ('robot', 'piano'):
                ctx, pg = await page(b, W, H, D, tab, 'drive')
                print('BOARD', nm, tab, await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw')].map(w=>{var r=w.getBoundingClientRect();return [w.dataset.k,Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]})"),
                      await pg.evaluate("(function(){var t=[...document.querySelectorAll('.snd-t,.snd-pk button,.snd-hn button')];return t.filter(e=>{var r=e.getBoundingClientRect(),w=e.closest('.bdw').getBoundingClientRect();return r.right>w.right+1||r.bottom>w.bottom+1||r.width<20||r.height<16}).length})()"))
                await pg.evaluate("(function(){var t=document.querySelectorAll('.snd-t,.snd-pk button')[2];t&&t.classList.add('hit')})()")  # a tapped sound, as the sketch shows
                await pg.screenshot(path=os.path.join(OUT, 's330b-drive-%s-%s.png' % (tab, nm)), animations='disabled')
                if tab == 'robot':
                    await pg.screenshot(path=os.path.join(OUT, 's330b-drivefull-%s.png' % nm), animations='disabled', full_page=True)
                await ctx.close()
            if 'port' in nm:
                ctx, pg = await page(b, W, H, D, 'robot', 'h-hubs')
                await pg.evaluate("var v=document.querySelector('.snd-vol');v&&v.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(400)
                print('VOL', nm, await pg.evaluate("[...document.querySelectorAll('.snd-vol')].map(v=>{var r=v.getBoundingClientRect();return [Math.round(r.width),Math.round(r.right),innerWidth]})"))
                await pg.screenshot(path=os.path.join(OUT, 's330b-hubs-%s.png' % nm), animations='disabled')
                await ctx.close()
        await b.close()
    print('errors:', ERRS[:10])
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('s330b-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

"""Real screenshots of the six build 251 widgets (Winch, Safety hold, Pedals, Fine step, saved Swing positions,
WiFi camera), from the real app (index.html + app.js) in headless Chromium.

  before-*.png  build 250 as it was (written by the workflow: _before.html + _before_app.js from commit 03e0d97)
  after-*.png   with the new widgets
  compare-*.png the two side by side, captions in Malay
Run: python tests/ui/shot_b251.py OUTDIR
"""
import asyncio, base64, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, 'app', 'src', 'main', 'assets')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'shots', 'b251'))
AFTER = os.path.join(ASSETS, 'index.html')
BEFORE = os.path.join(ASSETS, '_before.html')
CAM = 'http://192.168.43.20:8080/video'

SEED = """(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'Excavator',cfg:{layout:'board',limit:100,ramp:0,
  ch:[{name:'Winch'},{name:'Drive'},{name:'Boom'},{name:'Turret'},{name:'Arm'},{name:'Bucket'}],board:%s}}],prefs:{seen:true,wn:99,tour:true}}))})();
window.__pd=function(sel,y,id){var b=document.querySelector(sel);if(!b)return;var r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:id||9,clientX:r.left+r.width/2,clientY:r.top+r.height*(y===undefined?.5:y),buttons:1}))};
window.MK6Bridge&&0;"""
STUB = """window.__mk6GpAll=1;window.MK6Bridge={start:function(){},send:function(){},stop:function(){},haptic:function(){},tilt:function(){},immersive:function(){},battery:function(){return 84},btOn:function(){return true},
 btSettings:function(){},exportFile:function(){},importFile:function(){},pickWallpaper:function(){},autoBackup:function(){},pinModel:function(){},shortcuts:function(){},stats:function(){return '{}'},log:function(){return ''},clearLog:function(){},
 scanStart:function(){},scanStop:function(){},scanResults:function(){return '{"list":[]}'},theme:function(){},textZoom:function(){},shareFile:function(){}};"""
JPEG = """(()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');
  const s=g.createLinearGradient(0,0,0,360);s.addColorStop(0,'#8fb8de');s.addColorStop(.5,'#dfe9f1');s.addColorStop(.52,'#9a8a70');s.addColorStop(1,'#5d5142');g.fillStyle=s;g.fillRect(0,0,640,360);
  g.fillStyle='#4a5260';g.fillRect(0,250,640,110);g.fillStyle='#d8b23a';g.fillRect(230,150,180,80);g.fillStyle='#262626';g.fillRect(205,228,230,38);
  g.fillStyle='#ffd84a';g.fillRect(290,104,80,52);g.fillStyle='#bcd7ef';g.fillRect(300,112,40,30);
  g.strokeStyle='#2b2b2b';g.lineWidth=12;g.lineCap='round';g.beginPath();g.moveTo(400,165);g.lineTo(520,95);g.lineTo(575,205);g.stroke();
  g.fillStyle='#2b2b2b';g.beginPath();g.moveTo(560,200);g.lineTo(600,215);g.lineTo(585,245);g.lineTo(552,232);g.fill();
  g.fillStyle='rgba(255,255,255,.85)';g.font='bold 16px sans-serif';g.fillText('IP Webcam  192.168.43.20:8080',14,24);
  return c.toDataURL('image/jpeg',.88).split(',')[1]})()"""

async def open_page(b, html, board, w=390, h=844, jpeg=None, conn=True):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = await ctx.new_page()
    async def rt(r):
        u = r.request.url
        if u.startswith(CAM) and jpeg:
            await r.fulfill(status=200, content_type='image/jpeg', body=base64.b64decode(jpeg))
        elif u.startswith('http'):
            await r.abort()
        else:
            await r.continue_()
    await pg.route('**/*', rt)
    await pg.add_init_script(STUB + (SEED % board))
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    js = "var g=document.getElementById('gSkip');if(g)g.click();"
    if conn: js += "document.getElementById('hubConn').click();onHubState('ready');"
    await pg.evaluate(js + "mk6Go('drive')")
    await pg.wait_for_timeout(1800)
    await pg.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})")
    return ctx, pg

async def el_shot(pg, sel, name, pad=0):
    loc = pg.locator(sel).first
    if await loc.count() == 0:
        print('missing', sel, name); return False
    await pg.evaluate("(s)=>document.querySelector(s).scrollIntoView({block:'center'})", sel)
    await pg.wait_for_timeout(250)
    await loc.screenshot(path=os.path.join(OUT, name))
    bb = await loc.bounding_box()
    print('saved', name, bb and int(bb['width']), bb and int(bb['height']))
    return True

async def gallery(b, html, name):
    ctx, pg = await open_page(b, html, "[{k:'s',c:0,w:2}]", conn=False)
    await pg.evaluate("document.getElementById('bdEdit').click()")
    await pg.wait_for_timeout(400)
    await pg.evaluate("var t=[...document.querySelectorAll('.v2-gtabs .btn')].find(b=>b.textContent==='Drive');if(t)t.click()")
    await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('#bdEditor .bd-types').scrollIntoView({block:'start'})")
    await el_shot(pg, '#bdEditor .bd-types', name)
    await pg.evaluate("var t=[...document.querySelectorAll('.v2-gtabs .btn')].find(b=>b.textContent==='Safety');if(t)t.click()")
    await pg.wait_for_timeout(200)
    await el_shot(pg, '#bdEditor .bd-types', name.replace('gallery', 'gallery-safety'))
    await ctx.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx0 = await b.new_context(); p0 = await ctx0.new_page(); await p0.goto('file://' + AFTER)
        jpeg = await p0.evaluate(JPEG); await ctx0.close()
        have_before = os.path.exists(BEFORE)

        # 1 the widget gallery (Add a widget), Drive and Safety tabs
        if have_before: await gallery(b, BEFORE, 'before-gallery.png')
        await gallery(b, AFTER, 'after-gallery.png')

        # 2 Swing angle: build 250 vs saved positions
        sw = "[{k:'sw',c:3,w:2,dps:90,a:35,ps:[0,90,-60]}]"
        if have_before:
            ctx, pg = await open_page(b, BEFORE, sw)
            await el_shot(pg, '#boardGrid .bdw[data-k=sw]', 'before-swing.png'); await ctx.close()
        ctx, pg = await open_page(b, AFTER, sw)
        await pg.evaluate("document.querySelectorAll('#boardGrid .bdw[data-k=sw] .swp-p')[1].click()")
        await pg.wait_for_timeout(450)
        await el_shot(pg, '#boardGrid .bdw[data-k=sw]', 'after-swing.png'); await ctx.close()

        # 3 Camera: the phone's own camera (no camera in the test browser) vs an old phone over WiFi
        cam = "[{k:'cam',c:1,d:3,w:2,src:'wifi',url:'192.168.43.20:8080'},{k:'s',c:1,w:2}]"
        if have_before:
            ctx, pg = await open_page(b, BEFORE, cam)
            await el_shot(pg, '#boardGrid .bdw[data-k=cam]', 'before-camera.png'); await ctx.close()
        ctx, pg = await open_page(b, AFTER, cam, jpeg=jpeg)
        await pg.evaluate("__t.rt.t[1]=55;__t.rt.t[3]=-30")
        try: await pg.wait_for_function("(()=>{const i=document.querySelector('#boardGrid .bdw[data-k=cam] img.camv');return i&&i.naturalWidth>0})()", timeout=6000)
        except Exception: print('wifi picture did not load')
        await pg.wait_for_timeout(500)
        print('cam layout', await pg.evaluate("(()=>{const x=document.querySelector('#boardGrid .bdw[data-k=cam] .camx');const b=x.querySelector('.cam-btns');return x.className+' box='+Math.round(x.getBoundingClientRect().width)+' btns='+(b?Math.round(b.getBoundingClientRect().width)+':'+[...b.children].map(c=>Math.round(c.getBoundingClientRect().width)+'x'+Math.round(c.getBoundingClientRect().height)).join(','):'none')})()"))
        await el_shot(pg, '#boardGrid .bdw[data-k=cam]', 'after-camera.png')
        await pg.evaluate("__t.wsEdit(__t.C.board[0])")
        await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('#gEdit .camurl-row .btn')][0].click()")
        await pg.wait_for_timeout(800)
        await el_shot(pg, '#gEdit .gbox', 'after-camera-settings.png')
        await ctx.close()

        # 4 the four new widgets on one board, each in use
        board = "[{k:'wn',c:0,w:2,r:42},{k:'dm',w:1},{k:'jg',c:2,w:2,n:3},{k:'pd',c:1,w:2}]"
        ctx, pg = await open_page(b, AFTER, board)
        await pg.evaluate("__pd('#boardGrid .bdw[data-k=dm] .dm-b',.5,7)")
        await pg.evaluate("__pd('#boardGrid .bdw[data-k=wn] .wch-b:nth-of-type(2)')")
        await pg.wait_for_timeout(500)
        await el_shot(pg, '#boardGrid .bdw[data-k=wn]', 'after-winch.png')
        print('dm layout', await pg.evaluate("(()=>{const w=document.querySelector('#boardGrid .bdw[data-k=dm]');return [...w.children].map(c=>c.className+':'+Math.round(c.getBoundingClientRect().width)+'x'+Math.round(c.getBoundingClientRect().height)).join(' | ')+' w='+getComputedStyle(w).gridTemplateRows})()"))
        await el_shot(pg, '#boardGrid .bdw[data-k=dm]', 'after-safety-held.png')
        await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=wn] .wch-b:nth-of-type(2)').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9}))")
        await pg.evaluate("__pd('#boardGrid .bdw[data-k=pd] .pd-p.gas',.85)")
        await pg.wait_for_timeout(400)
        await el_shot(pg, '#boardGrid .bdw[data-k=pd]', 'after-pedals.png')
        await pg.evaluate("document.querySelector('#boardGrid .bdw[data-k=pd] .pd-p.gas').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9}))")
        await pg.wait_for_timeout(200)
        await el_shot(pg, '#boardGrid .bdw[data-k=jg]', 'after-finestep.png')
        await pg.evaluate("window.scrollTo(0,0)")
        await pg.screenshot(path=os.path.join(OUT, 'after-board.png'))
        await ctx.close()
        ctx, pg = await open_page(b, AFTER, "[{k:'s',c:0,w:2},{k:'dm',w:1}]")
        await pg.evaluate("__t.rt.t[0]=70")
        await pg.wait_for_timeout(400)
        await el_shot(pg, '#boardGrid .bdw[data-k=dm]', 'after-safety-not-held.png')
        await ctx.close()

        # 5 landscape Dashboard with the new widgets
        ctx, pg = await open_page(b, AFTER, "[{k:'wn',c:0,w:2,r:42},{k:'pd',c:1,w:2},{k:'jg',c:2,w:2,n:-2},{k:'dm',w:1},{k:'sw',c:3,w:2,dps:90,a:-20,ps:[0,null,45]}]", w=844, h=390)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(OUT, 'after-landscape.png'))
        print('saved after-landscape.png dash', await pg.evaluate("document.documentElement.classList.contains('dash')"))
        await ctx.close()

        # 6 side-by-side comparisons, captions in Malay
        pairs = [('gallery', 'Pilih widget (tab Drive)'), ('gallery-safety', 'Pilih widget (tab Safety)'), ('swing', 'Swing angle'), ('camera', 'Kamera')]
        for key, title in pairs:
            bf, af = os.path.join(OUT, 'before-%s.png' % key), os.path.join(OUT, 'after-%s.png' % key)
            if not (os.path.exists(bf) and os.path.exists(af)): continue
            html = ("<html><body style='margin:0;background:#101318;font:600 15px sans-serif;color:#e8e8ea'>"
                    "<div style='padding:10px 14px;font-size:18px;font-weight:800'>%s</div><div style='display:flex;gap:14px;padding:0 14px 14px;align-items:flex-start'>"
                    "<figure style='margin:0;flex:1'><figcaption style='padding:4px 0 8px;color:#aab1bb'>Sebelum (build 250)</figcaption><img src='file://%s' style='width:100%%'></figure>"
                    "<figure style='margin:0;flex:1'><figcaption style='padding:4px 0 8px;color:#ffc400'>Selepas (build 251)</figcaption><img src='file://%s' style='width:100%%'></figure></div></body></html>") % (title, bf, af)
            hp = os.path.join(OUT, '_cmp.html'); open(hp, 'w').write(html)
            ctx = await b.new_context(viewport={'width': 820, 'height': 400}, device_scale_factor=1)
            pg = await ctx.new_page(); await pg.goto('file://' + hp); await pg.wait_for_timeout(300)
            await pg.screenshot(path=os.path.join(OUT, 'compare-%s.png' % key), full_page=True)
            await ctx.close(); os.remove(hp)
            print('saved compare-%s.png' % key)
        await b.close()

if __name__ == "__main__":
    asyncio.run(main())

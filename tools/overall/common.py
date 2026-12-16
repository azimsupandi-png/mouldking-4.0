"""Shared helpers for the overall-recommendation measurements and sketches (read-only use of the real app)."""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tests', 'ui'))
from shot_b251 import STUB  # noqa: E402  (the native-bridge stub the app's own screenshot scripts use)
ASSETS = os.path.join(ROOT, 'app', 'src', 'main', 'assets')
HTML = os.path.join(ASSETS, 'index.html')          # MK6 Widgets build 256 (Azim's current line)
DUET = os.path.join(ASSETS, '_duet.html')           # MK6 Duet (main), for the start-up lock picture
PERF = os.path.join(ASSETS, '_perf.html')           # build 256 with call counters (measurement copy only)

NAMES = ['Left wheel', 'Right wheel', 'Boom', 'Turret', 'Arm', 'Bucket']

def seed(board, dash=False, photos=None, models=1, prefs="seen:true,wn:99,tour:true"):
    """localStorage store like the app's own: `models` models with the same board, optional photo dataURL each."""
    ch = ','.join("{name:'%s'}" % n for n in NAMES)
    profs = []
    for m in range(models):
        ph = (",photo:window.__ph%d" % m) if photos else ''
        profs.append("{id:'m%d',name:'%s',cfg:{layout:'board',%slimit:100,ramp:0,ch:[%s],board:%s%s}}" % (
            m + 1, ['Excavator', 'Crane', 'Truck', 'Loader'][m % 4], 'dash:true,' if dash else '', ch, board, ph))
    pre = ''
    if photos:
        pre = ''.join("window.__ph%d=%s;" % (i, repr(photos[i % len(photos)])) for i in range(models))
    return pre + ("(function(){if(localStorage.getItem('__seeded'))return;localStorage.setItem('__seeded','1');"
                  "localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[%s],prefs:{%s}}))})();") % (','.join(profs), prefs)

BUSY_PORT = ("[{k:'wn',c:0,w:2,r:1},{k:'dm',w:1},{k:'sw',c:3,w:1,dps:90,a:-150,ps:[0,91,null]},{k:'pd',c:1,w:2},{k:'jg',c:2,w:1,n:-12},"
             "{k:'pd',c:4,w:1},{k:'wn',c:5,w:1,r:62},{k:'s',c:2,w:2},{k:'j',c:4,d:5,w:2}]")
BUSY_LAND = ("[{k:'s',c:4,w:1},{k:'s',c:5,w:1},{k:'s',c:2,w:1},{k:'s',c:3,w:1},{k:'j',c:4,d:5,w:2},{k:'j',c:2,d:3,w:2},"
             "{k:'wn',c:0,w:2,r:1},{k:'pd',c:1,w:2},{k:'sw',c:3,w:2,dps:90,a:-150,ps:[0,91,150]}]")

async def open_app(b, html, board, w=390, h=844, dash=False, photos=None, models=1, conn=True, extra='', dsf=2, go='drive', prefs=None):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    kw = {} if prefs is None else {'prefs': prefs}
    await pg.add_init_script(STUB + extra + seed(board, dash, photos, models, **kw))
    await pg.goto('file://' + html + '?mk6test')
    await pg.wait_for_function('window.mk6Ready===true', timeout=30000)
    js = "var g=document.getElementById('gSkip');if(g)g.click();"
    if conn: js += "document.getElementById('hubConn').click();onHubState('ready');"
    if go: js += "mk6Go('%s')" % go
    await pg.evaluate(js)
    await pg.wait_for_timeout(1500)
    await pg.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})")
    return ctx, pg

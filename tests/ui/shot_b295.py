"""Build 295 (Azim, Dec 18: "Buat semua. No.9 guna gambar yg diberi"): pictures of the 11 pro widgets as built, in the real app
page with the fake Android bridge, to set beside the approved sketches. Prints PNGs as SHOT lines. Not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
TU = os.path.join(HERE, 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
HIDE = "[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position;if((p==='fixed'||p==='sticky')&&!e.closest(%s)&&!e.contains(document.querySelector(%s))) e.style.visibility='hidden'})"
SHOW = "[...document.querySelectorAll('body *')].forEach(e=>{if(e.style.visibility==='hidden') e.style.visibility=''})"
PF = "['','','','','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,gt:1000,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'hl',w:2},{k:'rk',w:2},{k:'s',c:0,w:1}]}}],"
        "prefs:{seen:true,lgr:{a:'A0:E6:F8:00:00:10',n:'Handset',l:0,r:1,g:'estop',on:false}}}))})();")
# a live hub: the speed, power and signal move a little every 200 ms so the graphs have a line
HI = ("window.__hi=[{lego:1,bat:15,rssi:-62,dev:[46,47,48,0],spd:[620,0,0,0],pw:[55,0,0,null],pos:[100,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0,al:[0,0,0,0],mv:6420,ma:860,tc:null,abs:[0,0,0,0]}];"
      "window.__ph=0;setInterval(function(){var h=window.__hi[0];window.__ph+=.2;var p=window.__ph;h.rssi=Math.round(Math.max(-90,-62-p*5)-2*Math.sin(p*1.7));"
      "if(window.__cs){window.__cs++;h.pw[0]=59;h.spd[0]=Math.round(600+6*Math.sin(p*2.1));h.ma=Math.round(Math.min(2250,950+Math.max(0,window.__cs-12)*55))}else if(window.__stk){h.pw[0]=62;h.spd[0]=Math.max(0,h.spd[0]-120)}else{h.spd[0]=Math.round(600+40*Math.sin(p*1.3));h.pw[0]=Math.round(55+12*Math.sin(p/1.6+1));h.ma=Math.round(820+140*Math.sin(p/1.6+1))}h.pos[0]=Math.round(100+30*Math.sin(p/5))},200);"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hubRename=function(){return true};"
      "window.MK6Bridge.hallConfig=function(){};window.MK6Bridge.hallPos=function(){};window.MK6Bridge.remoteConnect=function(){};window.MK6Bridge.remoteState=function(){return JSON.stringify({st:1,bat:70})};"
      "window.MK6Bridge.sysVol=function(){return 60};window.MK6Bridge.setSysVol=function(){};")
ERRS = []

async def fresh(ctx):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
    await pg.wait_for_timeout(2400)
    await pg.evaluate("(function(){var x=document.querySelector('.v2-onb,.onb,#gOv');x&&x.remove()})()")
    return pg

async def el(pg, sel, name, pad=0):
    # a clip of the page, not an element shot: the Home cards are drawn again 5 times a second
    await pg.wait_for_timeout(400)
    if not await pg.evaluate("s=>!!document.querySelector(s)", sel):
        print('missing', name, sel); return
    h = await pg.evaluate("s=>document.querySelector(s).getBoundingClientRect().height", sel)
    if h < 4:
        print('empty', name, sel, h); return
    if h + 2 * pad + 20 > 844:
        await pg.set_viewport_size({'width': 390, 'height': int(h + 2 * pad + 40)}); await pg.wait_for_timeout(500)
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center'})", sel); await pg.wait_for_timeout(300)
    await pg.evaluate(HIDE % (repr(sel), repr(sel)))
    try:
        bb = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height]}", sel)
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled',
                            clip={'x': max(0, bb[0] - pad), 'y': max(0, bb[1] - pad), 'width': bb[2] + 2 * pad, 'height': bb[3] + 2 * pad})
        print(name, 'ok', [round(x) for x in bb])
    except Exception as e:
        print(name, 'failed', str(e)[:160])
    await pg.evaluate(SHOW)
    await pg.set_viewport_size({'width': 390, 'height': 844})

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await fresh(ctx)
        await pg.wait_for_timeout(9000)                                   # the signal falls below -85 for 3 s; graph history
        await pg.evaluate("mk6Go('home');window.scrollTo(0,0)")
        await el(pg, '#v2Pill', 'b295-01a.png', 6)                         # 1 top bar ring
        await el(pg, '#p2Home .p2bat', 'b295-01.png')                      # 1 battery card
        await el(pg, '#p2Home .p2sig', 'b295-11.png')                      # 11 signal card
        await pg.evaluate("window.__stk=1"); await pg.wait_for_timeout(2200)  # power held at 62 %, the motor slows to a stop
        await pg.evaluate("window.__hi[0].stall=[1,0,0,0];onHubEvent(0,'stall',0)"); await pg.wait_for_timeout(1300)
        await pg.evaluate("window.__stk=0")
        await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
        await el(pg, '#p2Home .p2stall', 'b295-03.png')                    # 3 stuck motor
        await el(pg, '#p2Home .p2gcard', 'b295-03b.png')                   # 3 the guard's timing
        await pg.evaluate("window.__hi[0].stall=[0,0,0,0];if(__t.S.estop) document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(1600)
        await el(pg, '#p2WireA', 'b295-02.png')                            # 2 hub wiring filled in
        await el(pg, '#p2Axle', 'b295-10.png')                             # 10 live axle
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1500)
        await pg.evaluate("var b=document.querySelector('#lgBox [data-cs=\"1\"]');b&&b.click();window.__cs=1"); await pg.wait_for_timeout(9000)
        await el(pg, '#lgBox .p2cs', 'b295-04.png')                        # 4 constant speed
        await pg.evaluate("window.__cs=0")
        await pg.evaluate("onHubEvent(0,'button',-1);if(__t.S.estop) document.getElementById('estop').click()"); await pg.wait_for_timeout(300)
        await el(pg, '#lgBox .p2job', 'b295-05.png')                       # 5 green hub button
        await pg.evaluate("var i=document.querySelector('#lgBox .p2rin');i.value='Crane 1';i.dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(300)
        await el(pg, '#lgBox .p2rn', 'b295-08.png')                        # 8 rename
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(2200)
        await el(pg, '#boardGrid :is(.bdw,.dw):has(.p2rk)', 'b295-06.png')           # 6 Real speed widget
        await el(pg, '#boardGrid :is(.bdw,.dw):has(.hlw)', 'b295-07.png')            # 7 tilt meter
        await pg.set_viewport_size({'width': 915, 'height': 412}); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=os.path.join(OUT, 'b295-06L.png'), animations='disabled'); print('b295-06L.png ok')   # 6 and 7 on the landscape dashboard
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(800)
        await pg.evaluate("__t.store.prefs.lgr={a:'A0:E6:F8:00:00:10',n:'Handset',l:0,r:1,g:'estop',on:false};mk6Go('m-pad')"); await pg.wait_for_timeout(600)
        await pg.evaluate("onLegoRemote('state',1)"); await pg.wait_for_timeout(3300)
        await pg.evaluate("onLegoRemote('kup',0)"); await pg.wait_for_timeout(200)
        await el(pg, '#lgRemBox .p2rem', 'b295-09.png')                    # 9 LEGO remote (Azim's picture)
        await pg.evaluate("onLegoRemote('krel',0)")
        print('errors:', ERRS)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b295-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

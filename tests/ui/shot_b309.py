"""Build 309 pictures: Xiaomi Mi Robot Builder in the real app (fake Android bridge) at Azim's phone sizes
(OPPO Reno10 Pro+ and Redmi Note 14, portrait and landscape) and a narrow 310 px phone. Printed as SHOT lines and saved in shots/."""
import asyncio, os, base64
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {
  # Azim's phones (Dec 19): OPPO Reno10 Pro+ 1240x2772 (density 3) and Redmi Note 14 1080x2400 (density 2.75), plus a narrow phone
  'oppo-port': (413, 924, 3), 'redmi-port': (393, 873, 2.75), 'oppo-land': (924, 413, 3), 'redmi-land': (873, 393, 2.75), 'narrow-310': (310, 690, 2),
}
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Mi robot',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[30,6,6],hubA:[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null],"
        "board:[{k:'j',c:0,d:1,m:'tank',w:1}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{mi:1,mv:11590,bat:52,chg:0,beat:1,rd:0,test:0,xy:[128,128],wm:0,wr:[120,0]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};"
      "window.MK6Bridge.hubTest=function(h){return true};window.MK6Bridge.hubMotorTest=function(h,id,d){return true};window.MK6Bridge.hubSendRaw=function(h,t){return true};window.MK6Bridge.hallConfig=function(j){};"
      "window.__devs=[{a:'C4:7F:51:00:00:09',n:'Mibot',r:-52,c:8,ago:40,m:'',u:'6e400001-b5a3-f393-e0a9-e50e24dcca9e'}];")

def emit(fn):
    t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
    for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))

async def shot(pg, fn, sel=None):
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.hidden=true)")
    if sel:
        await pg.evaluate("s=>{var e=document.querySelector(s);if(e) e.scrollIntoView({block:'start'});window.scrollBy(0,-70)}", sel)
    await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, fn), animations='disabled')
    over = await pg.evaluate("(function(){var b=document.getElementById('miBox');if(!b||b.hidden) return [];var bw=b.getBoundingClientRect().right;return [...b.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>bw+1).map(e=>e.tagName+'.'+e.className)})()")
    print('CHECK', fn, 'overflow:', over, 'errors:', pg.errors[:2])
    emit(fn)

async def main2():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in LAY.items():
            land = W > H
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
            pg = await ctx.new_page(); pg.errors = []
            pg.on('pageerror', lambda e: pg.errors.append(str(e)))
            await pg.add_init_script(g['STUB'] + SEED + HI)
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            if land:
                # landscape is the driving screen: the joystick and the top bar with the Mi hub's battery
                await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1800)
                await shot(pg, 'b309-6-drive-%s.png' % nm)
                await ctx.close(); continue
            # 1 · Find hub lists the robot
            await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(500)
            await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(1500)
            await shot(pg, 'b309-1-find-%s.png' % nm, '#hAddr')
            await pg.evaluate("document.querySelector('#hAddr button').click()"); await pg.wait_for_timeout(300)
            # 2 · connected: the Mi box with battery and the drive reading
            await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1200)
            await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(900)
            await shot(pg, 'b309-2-box-%s.png' % nm, '#miBox')
            # 3 · after Test drive reading: what did the robot do?
            await pg.evaluate("document.querySelector('#miBox .mi-test .btn').click();window.__hi[0].test=1;window.__hi[0].xy=[168,128]"); await pg.wait_for_timeout(700)
            await shot(pg, 'b309-3-test-%s.png' % nm, '#miBox')
            # build 310 · Port test on C: sent, then the hub's answer and what-did-you-see buttons
            await pg.evaluate("document.querySelectorAll('#miBox .mi-ask .btn')[1].click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("[...document.querySelectorAll('#miBox .mi-chip')][2].click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("[...document.querySelectorAll('#miBox .mi-prow .btn')][0].click();window.__hi[0].pt=[3,0,3];window.__hi[0].rx=['> 55 02 05 01 01 00 00 00 00 00 00 00 00 00 00 00 00 00 52 aa','> 55 02 02 04 03 3c 00 5a 00 00 00 00 00 00 00 00 00 00 34 aa','< 55 02 02 05 03 00 00 00 00 00 00 00 00 00 00 00 00 00 51 aa','> 55 02 05 01 00 00 00 00 00 00 00 00 00 00 00 00 00 00 53 aa']"); await pg.wait_for_timeout(900)
            await pg.evaluate("var d=document.querySelector('#miBox .mi-rx');if(d){d.open=true;d.dispatchEvent(new Event('toggle'))};var r=document.querySelector('#miBox .mi-raw');if(r){r.open=true;r.dispatchEvent(new Event('toggle'))}"); await pg.wait_for_timeout(600)
            await shot(pg, 'b312-7-porttest-%s.png' % nm, '#miBox .mi-port')
            await pg.evaluate("window.__hi[0].test=0;window.__hi[0].xy=[128,128];window.__hi[0].chg=1"); await pg.wait_for_timeout(500)
            if nm in ('oppo-port', 'narrow-310'):
                await shot(pg, 'b309-4-charger-%s.png' % nm, '#miBox')
                # 5 · Hub wiring: a note in place of a Mould King picture
                await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(900)
                await shot(pg, 'b309-5-wiring-%s.png' % nm)
            await ctx.close()
        await b.close()
asyncio.run(main2())

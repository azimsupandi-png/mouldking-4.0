"""Pictures of the real app (Playwright, fake Android bridge): build 285, slope hold, bump stop, current and voltage, trip log, find ends, tilt buzz.
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
PF = "['','','','','','','','','','','','','','','','','','']"
NOW = "Date.now()"
TRIPS = ("[{t:Date.now()-3600e3,n:'Rover',m:412,v:2.1,l:14,s:96},{t:Date.now()-7200e3,n:'Rover',m:655,v:2.6,l:22,s:150},"
         "{t:Date.now()-86400e3,n:'Rover',m:230,v:1.8,l:9,s:61},{t:Date.now()-90000e3,n:'Rover',m:780,v:2.9,l:27,s:182},"
         "{t:Date.now()-172800e3,n:'Rover',m:120,v:1.2,l:6,s:40},{t:Date.now()-180000e3,n:'Rover',m:505,v:2.3,l:18,s:121}]")
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Rover',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1,hold:true,bump:300,buzz:10},"
        "board:[{k:'sh',w:1},{k:'bu',w:1},{k:'pw',w:2},{k:'tp',w:2},{k:'hl',w:2}]}}],prefs:{seen:true,trips:" + TRIPS + "}}))})();")
HI = ("window.__hi=[{lego:1,bat:62,rssi:-60,dev:[46,47,0,0],spd:[600,0,0,0],pos:[0,40,null,null],stall:[0,0,0,0],btn:0,tilt:[6,12],tip:0,"
      "hold:1,bump:0,mv:8300,ma:600,acc:110,pk:240,find:-1,fnd:[null,null,null,null]}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};"
      "window.MK6Bridge.hubFindEnds=function(){return true};"
      "(function(){var k=0;setInterval(function(){k++;var h=window.__hi[0];h.ma=Math.round(500+350*Math.abs(Math.sin(k/9))+(k%23<3?900:0));h.mv=Math.round(8350-h.ma*.35);h.acc=Math.round(100+30*Math.abs(Math.sin(k/5)))},250)})();")

async def shot(pg, sel, name, full=False):
    await pg.wait_for_timeout(600)
    if full:
        await pg.screenshot(path=os.path.join(OUT, name), animations='disabled'); print(name, 'full'); return
    el = await pg.query_selector(sel)
    if not el: print('missing', sel); return
    await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center'})", sel); await pg.wait_for_timeout(400)
    r = await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]}", sel)
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': max(0, r[0] - 6), 'y': max(0, r[1] - 6), 'width': r[2] + 12, 'height': r[3] + 12}, animations='disabled')
    print(name, [round(v) for v in r])

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)))
        await pg.add_init_script(g['STUB'] + SEED + HI)
        await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
        await pg.wait_for_timeout(2200)
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(16000)
        await shot(pg, '', 'b285-1-drive.png', True)
        await shot(pg, '#boardGrid .l5sh', 'b285-2-slope-hold.png')
        await shot(pg, '#boardGrid .l5bu', 'b285-3-bump.png')
        await shot(pg, '#boardGrid .l5pw', 'b285-4-power.png')
        print('TPDBG', await pg.evaluate("""(function(){var e=document.querySelector('#boardGrid .l5tp'),o=[];while(e&&e.id!=='boardGrid'){var c=getComputedStyle(e),r=e.getBoundingClientRect();o.push([e.tagName,e.className,c.display,c.position,c.width,c.height,Math.round(r.width),Math.round(r.height),e.style.cssText.slice(0,80)]);e=e.parentElement}return JSON.stringify(o)})()"""))
        await shot(pg, '#boardGrid .l5tp', 'b285-5-trip.png')
        # tilt buzz: lean near the stop, the amber band on the tilt meter
        await pg.evaluate("window.__hi[0].tilt=[28,8]"); await pg.wait_for_timeout(1600)
        await shot(pg, '#boardGrid .hlw', 'b285-6-tilt-buzz.png')
        await pg.evaluate("window.__hi[0].tilt=[6,12]")
        # a hard bump: every motor stops, the widget turns red
        await pg.evaluate("window.__hi[0].bump=1;window.__hi[0].pk=430;onHubEvent(0,'bump',-1)"); await pg.wait_for_timeout(1500)
        await shot(pg, '#boardGrid .l5bu', 'b285-7-bump-stop.png')
        await pg.evaluate("window.__hi[0].bump=0;onHubEvent(0,'bumpok',-1)"); await pg.wait_for_timeout(600)
        # Find ends in the motor box
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.getElementById('mCh').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6ChOpen(1)"); await pg.wait_for_timeout(500)
        await pg.evaluate("var m=([...document.querySelectorAll('.hmbox')].find(b=>b.offsetParent)).querySelector('.hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('.hmbox')].find(b=>b.offsetParent).id='hmVis'")
        await shot(pg, '#hmVis .hmpb', 'b285-8-find-ends.png')
        print('FE', await pg.evaluate("[__t.S.connected,document.getElementById('toast').textContent]"))
        await pg.evaluate("([...document.querySelectorAll('.hmbox')].find(b=>b.offsetParent)).querySelector('.hfe').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__hi[0].fnd=[null,[-118,124],null,null];onHubEvent(0,'ends',1)"); await pg.wait_for_timeout(500)
        print('FE2', await pg.evaluate("[document.getElementById('toast').textContent,__t.C.ch[1].ha,__t.C.ch[1].hb]"))
        await shot(pg, '#hmVis', 'b285-9-ends-found.png')
        # Settings, Hubs: the new LEGO options
        await pg.evaluate("mk6Go('h-hubs');var a=document.getElementById('hubAdv');if(a) a.open=true"); await pg.wait_for_timeout(1400)
        await shot(pg, '#lgBox', 'b285-10-settings.png')
        # model icon picker without the machines
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(900)
        await shot(pg, '#mIcons', 'b285-11-icon-picker.png')
        # widget gallery
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(600)
        await pg.evaluate("var e=document.getElementById('bdEdit')||document.querySelector('[data-act=bdEdit]');e&&e.click()"); await pg.wait_for_timeout(600)
        await pg.evaluate("var t=[...document.querySelectorAll('.v2-gtabs button')].find(b=>/safe/i.test(b.textContent));t&&t.click()"); await pg.wait_for_timeout(400)
        await shot(pg, '#bdEditor .bd-types', 'b285-12-gallery.png')
        print('errors:', pg.errors)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b285-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

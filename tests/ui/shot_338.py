"""Build 338 pictures: the Tilt meter on the board with a level set (Azim's photo: Level, Ring and the clear button
on top of each other and on Stops at), at Azim's phone sizes upright and sideways and at 310 px. Prints PNGs as SHOT
lines and the boxes that overlap."""
import asyncio, os, base64, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
TAG = (sys.argv[1] if len(sys.argv) > 1 else '') or 'before'
SIZES = {'oppo-land': (924, 413, 3), 'redmi-land': (873, 393, 2.75), 'oppo-port': (413, 924, 3), 'redmi-port': (393, 873, 2.75), 'narrow-port': (310, 690, 2)}
E = ",'','','','','','','','','','','',''"
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Lego Control+',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],pf:['lg_l','lg_xl','lg_m','lg_m','',''" + E + "],"
        "lg:{guard:true,tip:25,btn:'estop',wheel:94,drv:0,sd:0,sc:-1,sa:'estop',zero:[0,0]},"
        "board:[{k:'hl',w:2},{k:'rk',w:2},{k:'k',c:3,w:1},{k:'k',c:1,w:1},{k:'k',c:0,w:1},{k:'k',c:2,w:1}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:100,rssi:-50,dev:[46,47,48,48],spd:[0,0,0,0],pos:[0,0,0,0],stall:[0,0,0,0],btn:0,tilt:[0,0],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
OVL = """(function(){var out=[];document.querySelectorAll('.hlw').forEach(function(w){if(w.offsetParent===null) return;
  var bs=[].slice.call(w.querySelectorAll('.hl-row button,.hl-kv,.hl-chip')).filter(function(e){return !e.hidden&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden'});
  var rs=bs.map(function(e){var r=e.getBoundingClientRect();return [e.className+':'+(e.textContent||'').trim().slice(0,10),r]});
  for(var i=0;i<rs.length;i++) for(var j=i+1;j<rs.length;j++){var a=rs[i][1],b=rs[j][1];var x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>1&&y>1) out.push(rs[i][0]+' x '+rs[j][0])}
  var W=w.getBoundingClientRect();rs.forEach(function(q){var r=q[1];if(r.right>W.right+1||r.left<W.left-1||r.bottom>W.bottom+1) out.push(q[0]+' outside')});
  out.unshift(w.className)});return out})()"""

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D) in SIZES.items():
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.add_init_script(g['STUB'] + SEED + HI)
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(2500)
            await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>{e.hidden=true;e.style.display='none'})")
            await pg.evaluate("(function(){var w=document.querySelector('.hlw');if(w) w.scrollIntoView({block:'center'})})()"); await pg.wait_for_timeout(500)
            r = await pg.evaluate(OVL)
            print('OVL', TAG, nm, r, errs)
            f = os.path.join(OUT, 's338-tilt-%s-%s.png' % (TAG, nm))
            await pg.screenshot(path=f, animations='disabled')
            d = base64.b64encode(open(f, 'rb').read()).decode()
            for k in range(0, len(d), 60000): print('SHOT %s:%d:%s' % (os.path.basename(f), k // 60000, d[k:k + 60000]))
            await ctx.close()
        await b.close()

asyncio.run(main())

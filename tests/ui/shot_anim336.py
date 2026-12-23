"""Animation check (Azim, Dec 23: "Check animation, a bit slow", then "Check semua"). Not a test and changes nothing:
it plays every main animation of the real page in headless Chromium with the CPU slowed 4x (closer to a phone) at
Azim's phone sizes and prints ANIM lines: how long the animation runs until it stops (settle), how long the first
frame after the tap took, and the frames (median, slowest, how many over 33 ms = visible stutter)."""
import asyncio, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'anim'}
exec(compile(src, 'test_ui.py', 'exec'), g)
LAY = {'oppo-port': (413, 924, 3), 'redmi-port': (393, 873, 2.75), 'oppo-land': (924, 413, 3)}
BOARD = [{'k': 'j', 'c': 0, 'c2': 1, 'm': 'axis', 'w': 1, 'vh': 'tank', 'g': [0, 0, 16, 24]},
         {'k': 'j', 'c': 6, 'c2': 7, 'd': 8, 'm': 'axis', 'w': 1, 'vh': 'car', 'g': [16, 0, 16, 24]},
         {'k': 'f', 'c': 12, 'w': 1, 'lbl': 'Lift', 'g': [32, 0, 8, 12]}, {'k': 'b', 'c': 13, 'w': 1, 'g': [40, 0, 8, 12]},
         {'k': 'k', 'c': 14, 'w': 1, 'g': [32, 12, 8, 12]}, {'k': 'e', 'w': 1, 'g': [40, 12, 8, 12]}]
def seed():
    cfg = {'layout': 'board', 'dgv': 2, 'hubs': [0, 1, 2], 'hubT': [30, 30, 31],
           'hubA': [{'a': 'CB:AC:19:F8:40:8A', 'n': 'Mibot'}, {'a': 'DA:DD:EF:76:24:33', 'n': 'Mibot'}, {'a': 'F3:7F:0C:70:DB:EF', 'n': 'Mi_Builder_C'}], 'board': BOARD}
    st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'Three Mi', 'cfg': cfg}, {'id': 'm2', 'name': 'Second', 'cfg': cfg}], 'prefs': {'seen': True}}
    return "if(!localStorage.getItem('mk6v2')) localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");"
HI = ("window.__hi=[{mi:1,mv:12270,bat:84,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[19,0,-1]},{mi:1,mv:12350,bat:88,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[19,0,-1]},"
      "{mi:1,c1:1,mv:11470,bat:46,chg:0,beat:1,rd:0,test:0,xy:[128,128],wr:[1,0],sv:[19,0,-1]}];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(j){};")
REC = """window.__af={fr:[],on:false,t0:0,first:0};
(function(){var last=0;function f(t){if(__af.on){if(!__af.first) __af.first=t-__af.t0;if(last) __af.fr.push(t-last);last=t}else last=0;requestAnimationFrame(f)}requestAnimationFrame(f)})();
window.__afRun=function(){return document.getAnimations().filter(function(a){var t=a.effect&&a.effect.getComputedTiming?a.effect.getComputedTiming():{};return a.playState==='running'&&t.iterations!==Infinity}).map(function(a){var e=a.effect&&a.effect.target;return (a.animationName||a.transitionProperty||'anim')+'@'+(e?(e.id||e.className||e.tagName):'')})};"""
async def run(pg, name, js, wait=3000):
    await pg.evaluate("__af.fr=[];__af.first=0;__af.t0=performance.now();__af.on=true;" + js)
    t = await pg.evaluate("""(async function(lim){var t0=__af.t0,seen=[],lastR=[];while(performance.now()-t0<lim){await new Promise(r=>requestAnimationFrame(r));var r=__afRun();r.forEach(x=>{if(seen.indexOf(x)<0) seen.push(x)});if(r.length) lastR=[Math.round(performance.now()-t0)].concat(r.slice(0,5));if(!r.length&&performance.now()-t0>60) break}
      __af.on=false;var fr=__af.fr.slice().sort((a,b)=>a-b),n=fr.length;return {settle:Math.round(performance.now()-t0),first:Math.round(__af.first),n:n,med:n?Math.round(fr[n>>1]):0,max:n?Math.round(fr[n-1]):0,j33:fr.filter(x=>x>33).length,j50:fr.filter(x=>x>50).length,anims:seen.slice(0,6),last:lastR}})(%d)""" % wait)
    print('ANIM %-26s settle %4d ms, first frame %3d ms, frames %3d (median %2d ms, slowest %3d ms, >33ms %d, >50ms %d) %s' % (name, t['settle'], t['first'], t['n'], t['med'], t['max'], t['j33'], t['j50'], t['anims']))
    print('     last still running:', t['last'])
    await pg.wait_for_timeout(250)
    return t

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for slow in (4, 1):
            for nm, (W, H, D) in LAY.items():
                ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
                pg = await ctx.new_page()
                await pg.add_init_script(g['STUB'] + seed() + HI + REC)
                await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=20000)
                await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
                await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1500)
                cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': slow})
                print('== %s CPU x%d' % (nm, slow))
                tab = "document.querySelector('#tabbar button[data-tab=%s]').click()"
                if 'port' in nm:
                    for t in ('drive', 'models', 'settings', 'home'):
                        await run(pg, 'tab -> ' + t, tab % t)
                    await run(pg, 'page Settings > Connection', "mk6Go('settings')"); await run(pg, 'open sub page s-hub', "mk6Go('s-hub')")
                    await run(pg, 'back to Settings', "mk6Go('settings')")
                    await run(pg, 'Hubs & names page', "mk6Go('h-hubs')")
                    await run(pg, 'Home again', tab % 'home')
                    await run(pg, 'Connect hubs sheet open', "document.getElementById('hubGo').click()")
                    await run(pg, 'Connect hubs sheet close', "var w=document.getElementById('wizSheet');w&&w.querySelector('button').click();w&&w.remove()")
                    await run(pg, 'Models tab', tab % 'models')
                    await run(pg, 'switch model', "__t.switchProfile('m2');__t.paintBoard&&__t.paintBoard()")
                    await run(pg, 'switch model back', "__t.switchProfile('m1');__t.paintBoard&&__t.paintBoard()")
                await run(pg, 'Drive tab' if 'port' in nm else 'Drive (landscape)', tab % 'drive' if 'port' in nm else "mk6Go('drive')")
                await run(pg, 'Edit board on', "var e=document.getElementById('bdEdit');e&&e.click()")
                await run(pg, 'Edit board off', "var e=document.getElementById('bdEdit');e&&e.click()")
                await run(pg, 'toast', "__t.toast('Hub 1: Mibot',2000)", 900)
                await run(pg, 'E-Stop on', "document.getElementById('estop').click()")
                await run(pg, 'E-Stop off', "document.getElementById('estop').click()")
                # joystick drag: frames while the knob follows the finger
                k = await pg.evaluate("(function(){var j=document.querySelector('#boardGrid .bdw[data-k=j] .jpad, #boardGrid .bdw[data-k=j] .joy, #boardGrid .bdw[data-k=j]');if(!j) return null;j.scrollIntoView({block:'center'});var r=j.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width]})()")
                if k:
                    await pg.evaluate("__af.fr=[];__af.first=0;__af.t0=performance.now();__af.on=true")
                    await pg.mouse.move(k[0], k[1]); await pg.mouse.down()
                    for i in range(40):
                        await pg.mouse.move(k[0] + (i % 20 - 10) * k[2] / 30, k[1] - (i % 10) * k[2] / 30); await pg.wait_for_timeout(16)
                    await pg.mouse.up()
                    t = await pg.evaluate("(function(){__af.on=false;var fr=__af.fr.slice().sort((a,b)=>a-b),n=fr.length;return [n,n?Math.round(fr[n>>1]):0,n?Math.round(fr[n-1]):0,fr.filter(x=>x>33).length]})()")
                    print('ANIM %-26s frames %d (median %d ms, slowest %d ms, >33ms %d)' % ('joystick drag', t[0], t[1], t[2], t[3]))
                    await run(pg, 'joystick spring back', "", 1500)
                await ctx.close()
        await b.close()

asyncio.run(main())

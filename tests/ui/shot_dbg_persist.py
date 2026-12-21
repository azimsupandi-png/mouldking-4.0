"""Debug only: repeat Tilt setting Motor C change, flush, reload, and log every store write, to find why the change
is sometimes gone after a restart (build 325 test flake)."""
import asyncio, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'dbg'}
exec(compile(src, 'test_ui.py', 'exec'), g)
SEED = ("(function(){if(localStorage.getItem('mk6v2')) return;localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:[{id:'m1',name:'C1',cfg:{layout:'board',dgv:2,hubs:[0,-1,-1],hubT:[31,6,6],"
        "hubA:[{a:'F3:7F:0C:70:DB:EF',n:'Mi_Builder_C1B'},null,null],board:[{k:'j',c:0,d:4,m:'axis',w:1,vh:'car',c2:1,lbl:'C1 car',g:[0,0,16,24]}]}}],prefs:{seen:true}}))})();")
LOG = ("window.__raw0=localStorage.getItem('mk6v2');window.__sv=[];(function(){var si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='mk6v2'){try{var j=JSON.parse(v),p=j.profiles.find(q=>q.id===j.active);"
       "window.__sv.push([Math.round(performance.now()),p.cfg.mitilt&&p.cfg.mitilt.u.join(','),(new Error().stack||'').split('\\n').slice(2,6).map(s=>s.trim().slice(0,90)).join(' < ')])}catch(e){window.__sv.push(['err',String(e)])}}return si.apply(this,arguments)}})();")
UMI = "(function(){var w=window.__raw0?JSON.parse(window.__raw0):null,p=w&&w.profiles.find(q=>q.id===w.active);return [p&&p.cfg.mitilt?p.cfg.mitilt.u.join(','):'none',__t.C.mitilt.u.join(','),window.__sv]})()"

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        bad = 0
        for run in range(12):
            ctx = await b.new_context(viewport={'width': 873, 'height': 393})
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.add_init_script(g['STUB'] + SEED + LOG + "window.__hi=[];window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};")
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(700)
            await pg.evaluate("window.mk6TiltSetOpen()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('#micTs .mic-seg[data-k=\"u3\"] button[data-v=\"1\"]').click()"); await pg.wait_for_timeout(200)
            await pg.evaluate("window.mk6Flush&&window.mk6Flush()")
            before = await pg.evaluate(UMI)
            await pg.wait_for_timeout(1500)
            after_wait = await pg.evaluate(UMI)
            await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.wait_for_timeout(300)
            after = await pg.evaluate(UMI)
            ok = after[1].split(',')[3] == '1'
            if not ok: bad += 1
            print('RUN', run, 'OK' if ok else 'LOST')
            if not ok:
                print('  before-reload writes:', json.dumps(before[2]))
                print('  after-wait writes   :', json.dumps(after_wait[2][len(before[2]):]))
                print('  new page raw at start:', after[0], ' in memory:', after[1])
                print('  new page writes:', json.dumps(after[2]))
                print('  errors:', errs[:3])
            await ctx.close()
        await b.close()
        print('LOST', bad, 'of 12')

asyncio.run(main())

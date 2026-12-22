"""Debug for build 332: why '331 instrument, octave and tune stay after a restart' fails on this branch. Runs only that
test with prints of the saved store just before and after the restart."""
import asyncio, os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
old = """            await pg.evaluate("sessionStorage.setItem('mk6noseed','1')"); await pg.reload()"""
new = """            print('DBG before', await pg.evaluate("(function(){var s=JSON.parse(localStorage.getItem('mk6v2')||'{}');var p=(s.profiles||[])[0]||{};return JSON.stringify(((p.cfg||{}).board||[]).filter(o=>o.k==='mu'))+' mem '+JSON.stringify(__t.C.board.filter(o=>o.k==='mu'))+' active '+s.active+' n '+(s.profiles||[]).length})()"))
            await pg.evaluate("window.__dbgW=[];var _si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='mk6v2') __dbgW.push((new Error().stack||'').split('\\\\n').slice(1,4).join(' / '));return _si.apply(this,arguments)}")
            await pg.evaluate("sessionStorage.setItem('mk6noseed','1')"); await pg.reload()"""
assert src.count(old) == 1
src = src.replace(old, new)
old2 = """            r = await pg.evaluate("(function(){var o=__t.C.board.find(o=>o.k==='mu');return [o.n,o.o,o.q]})()")
            check('331 instrument, octave and tune stay after a restart'"""
new2 = """            print('DBG after', await pg.evaluate("(function(){var s=JSON.parse(localStorage.getItem('mk6v2')||'{}');var p=(s.profiles||[])[0]||{};return JSON.stringify(((p.cfg||{}).board||[]).filter(o=>o.k==='mu'))+' mem '+JSON.stringify(__t.C.board.filter(o=>o.k==='mu'))})()"))
            print('DBG errors', pg.errors[:5])
            r = await pg.evaluate("(function(){var o=__t.C.board.find(o=>o.k==='mu');return [o.n,o.o,o.q]})()")
            check('331 instrument, octave and tune stay after a restart'"""
assert src.count(old2) == 1
src = src.replace(old2, new2)
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'dbg'}
exec(compile(src, 'test_ui.py', 'exec'), g)
async def go():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for i in range(2): await g['t_b331_tune'](b)
        await b.close()
asyncio.run(go())

"""Debug for build 332: why '331 instrument, octave and tune stay after a restart' fails now and then on this branch.
Runs only that test (3 times), records every write of the saved store after the restart with where it came from."""
import asyncio, os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
old = """            await pg.evaluate("sessionStorage.setItem('mk6noseed','1')"); await pg.reload()"""
assert src.count(old) == 1
src = src.replace(old, "            await __dbg_before(pg)\n" + old)
old2 = """            r = await pg.evaluate("(function(){var o=__t.C.board.find(o=>o.k==='mu');return [o.n,o.o,o.q]})()")"""
assert src.count(old2) == 1
src = src.replace(old2, "            await __dbg_after(pg)\n" + old2)
HOOK = open(os.path.join(HERE, 'dbg_hook.js')).read() if os.path.exists(os.path.join(HERE, 'dbg_hook.js')) else ''
MU = "(function(){var s=JSON.parse(localStorage.getItem('mk6v2')||'{}');var p=(s.profiles||[])[0]||{};return JSON.stringify(((p.cfg||{}).board||[]).filter(function(o){return o.k==='mu'}))+' mem '+JSON.stringify(__t.C.board.filter(function(o){return o.k==='mu'}))})()"
async def __dbg_before(pg):
    print('DBG before', await pg.evaluate(MU))
    await pg.add_init_script(HOOK)
async def __dbg_after(pg):
    print('DBG after', await pg.evaluate(MU))
    print('DBG writes', await pg.evaluate("sessionStorage.getItem('dbgw')"))
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'dbg', '__dbg_before': __dbg_before, '__dbg_after': __dbg_after}
exec(compile(src, 'test_ui.py', 'exec'), g)
async def go():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        for i in range(3): await g['t_b331_tune'](b)
        await b.close()
asyncio.run(go())

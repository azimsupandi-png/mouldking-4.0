"""Which parts of the arc meter widget change by themselves over time (no touch, no redraw)? Run on build 326 (OLD)
to explain the small picture differences seen after the build 327 quick pick."""
import asyncio, os, json
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OLD = os.environ['OLD']
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'mv'}; exec(compile(src, 'test_ui.py', 'exec'), g)
P = {'__file__': os.path.join(HERE, 'perf_326.py'), '__name__': 'pm'}; exec(compile(open(os.path.join(HERE, 'perf_326.py')).read().rsplit('asyncio.run(main())', 1)[0].replace("exec(compile(src, 'test_ui.py', 'exec'), g)", "pass"), 'perf', 'exec'), P)
SNAP = """(function(){var o=[];document.querySelectorAll('#boardGrid .bdw[data-k=f] *').forEach(function(e,i){var r=e.getBoundingClientRect();o.push([i,(e.tagName+'.'+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)).slice(0,40),Math.round(r.width),Math.round(r.height),(e.getAttribute('d')||e.getAttribute('points')||e.getAttribute('style')||'').slice(0,60),e.children.length?'':(e.textContent||'').slice(0,12)])});return o})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 873, 'height': 393}, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); await pg.add_init_script(g['STUB'] + P['seed']() + P['HI'])
        await pg.goto('file://' + os.path.join(OLD, 'app/src/main/assets/index.html') + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=30000)
        await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
        await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');var h=document.getElementById('hubConn');h&&h.click();onHubState('ready');mk6Go('drive')")
        await pg.wait_for_timeout(1000); a = await pg.evaluate(SNAP)
        await pg.wait_for_timeout(6000); c = await pg.evaluate(SNAP)
        for x, y in zip(a, c):
            if x != y: print('MOVES', x, '->', y[2:])
        print('MOVES done', len(a), len(c))
        await b.close()
asyncio.run(main())

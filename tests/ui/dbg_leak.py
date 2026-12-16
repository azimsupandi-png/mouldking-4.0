"""Temporary helper (build 274): find what adds event listeners during the leak test rounds. Not a test."""
import ast, asyncio, os, json
from playwright.async_api import async_playwright
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
_tree = ast.parse(open(UI).read())
_keep = [n for n in _tree.body if isinstance(n, (ast.Import, ast.ImportFrom))
         or (isinstance(n, ast.Assign) and any(getattr(t, 'id', '') in ('ROOT', 'HTML', 'STUB') for t in n.targets))
         or (isinstance(n, ast.AsyncFunctionDef) and n.name == 'page')]
_ns = {'__file__': UI, '__name__': 'mk6_ui_setup'}
exec(compile(ast.Module(body=_keep, type_ignores=[]), UI, 'exec'), _ns)
page, HTML = _ns['page'], _ns['HTML']
SCREENS = ['drive', 'models', 'medit', 'tpl', 'settings', 'safety', 'backup', 'h-wire', 'h-wck', 'h-cal', 'h-prob', 'h-diag', 'h-hubs', 'm-pad', 'm-tilt']
WRAP = """(function(){var a=EventTarget.prototype.addEventListener;window.__adds={};
EventTarget.prototype.addEventListener=function(t){try{var s=(new Error().stack||'').split('\\n').slice(2,5).map(function(x){return x.trim().replace(/https?:[^ )]*\\//,'')}).join(' < ');
var n=this&&this.nodeType===1?(this.tagName+(this.id?'#'+this.id:'')+(this.className&&this.className.baseVal==null?'.'+String(this.className).split(' ')[0]:'')):(this===window?'window':this===document?'document':'x');
var k=t+' @'+n+' | '+s;window.__adds[k]=(window.__adds[k]||0)+1}catch(_){}return a.apply(this,arguments)}})();"""
SIG = "(function(){var m={};document.querySelectorAll('*').forEach(function(e){var k=e.tagName+(e.id?'#'+e.id:'')+(e.className&&e.className.baseVal==null&&e.className?'.'+String(e.className).split(' ')[0]:'');var p=e.parentElement;k=(p?(p.id?'#'+p.id:p.tagName)+'>':'')+k;m[k]=(m[k]||0)+1});return m})()"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg = await page(b)
        await pg.add_init_script(WRAP)
        await pg.goto(HTML); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.wait_for_timeout(300)
        await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent)g.click();mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
        await pg.wait_for_timeout(800)
        cdp = await ctx.new_cdp_session(pg)
        async def sample():
            await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(400)
            for _ in range(2): await cdp.send('HeapProfiler.collectGarbage')
            d = await cdp.send('Memory.getDOMCounters')
            return d['jsEventListeners'], d['nodes'], await pg.evaluate(SIG), await pg.evaluate("JSON.parse(JSON.stringify(window.__adds))")
        async def one_round():
            for v in SCREENS:
                await pg.evaluate(f"mk6Go('{v}')"); await pg.wait_for_timeout(60)
                await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(30)
        for _ in range(5): await one_round()
        prev = await sample(); seq = []
        for r in range(16):
            await one_round()
            cur = await sample()
            print(f'round {r}: listeners {cur[0]} nodes {cur[1]}')
            if cur[0] != prev[0]:
                print('  JUMP listeners', cur[0] - prev[0], 'nodes', cur[1] - prev[1])
                for k in sorted(set(cur[2]) | set(prev[2])):
                    dv = cur[2].get(k, 0) - prev[2].get(k, 0)
                    if dv: print('   dom', dv, k)
            seq.append({k: cur[3][k] - prev[3].get(k, 0) for k in cur[3]})
            prev = cur
        keys = set().union(*seq)
        for k in sorted(keys):
            v = [d.get(k, 0) for d in seq]
            if len(set(v)) > 1: print('VARY', v, k[:400])
        await ctx.close(); await b.close()
asyncio.run(main())

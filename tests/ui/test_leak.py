"""Page memory-leak test for app/src/main/assets/index.html in headless Chromium.

Idea from nolanlawson/fuite (Apache-2.0): go back and forth between screens many times and
look for memory that is never released. MK6 is one long-lived page with many timers and
widgets, so after a warm-up the JS heap, DOM node count, event listeners and live
setInterval timers must stay level (small noise allowed). The fuite package itself is not used.

Run:  python tests/ui/test_leak.py      (same needs as test_ui.py)
Exit code 0 = passed. The numbers are printed so CI logs show them.
"""
import ast, asyncio, os, sys
from playwright.async_api import async_playwright

# reuse the page setup and fake MK6Bridge (STUB) of test_ui.py without running its tests
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
_tree = ast.parse(open(UI).read())
_keep = [n for n in _tree.body if isinstance(n, (ast.Import, ast.ImportFrom))
         or (isinstance(n, ast.Assign) and any(getattr(t, 'id', '') in ('ROOT', 'HTML', 'STUB') for t in n.targets))
         or (isinstance(n, ast.AsyncFunctionDef) and n.name == 'page')]
_ns = {'__file__': UI, '__name__': 'mk6_ui_setup'}
exec(compile(ast.Module(body=_keep, type_ignores=[]), UI, 'exec'), _ns)
page, HTML = _ns['page'], _ns['HTML']

# counts live setInterval timers (clearTimeout can also clear an interval)
COUNT_IV = """(function(){var si=window.setInterval,ci=window.clearInterval,ct=window.clearTimeout,live=new Set();
window.setInterval=function(){var id=si.apply(window,arguments);live.add(id);return id};
window.clearInterval=function(id){live.delete(id);return ci.call(window,id)};
window.clearTimeout=function(id){live.delete(id);return ct.call(window,id)};
window.__ivLive=function(){return live.size}})();"""

SCREENS = ['drive', 'models', 'medit', 'tpl', 'settings', 'safety', 'backup', 'h-wire', 'h-wck', 'h-cal', 'h-prob', 'h-diag', 'h-hubs', 'm-pad', 'm-tilt']
WARM, ROUNDS = 5, 30
MB = 1024 * 1024

RESULTS = []
def check(name, ok, info=''):
    RESULTS.append((name, bool(ok)))
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  -> ' + repr(info)))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg = await page(b)
        await pg.add_init_script(COUNT_IV)
        await pg.goto(HTML); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.wait_for_timeout(300)
        await pg.evaluate("var g=document.getElementById('gSkip');if(g&&g.offsetParent)g.click();mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')")
        await pg.wait_for_timeout(800)
        cdp = await ctx.new_cdp_session(pg)

        async def sample():
            await pg.evaluate("mk6Go('home')")
            await pg.wait_for_timeout(400)  # let screen timeouts and animations end
            for _ in range(2):
                await cdp.send('HeapProfiler.collectGarbage')
            h = await cdp.send('Runtime.getHeapUsage')
            d = await cdp.send('Memory.getDOMCounters')
            iv = await pg.evaluate("window.__ivLive()")
            return {'heap': h['usedSize'], 'nodes': d['nodes'], 'lis': d['jsEventListeners'], 'iv': iv}

        async def one_round():
            for v in SCREENS:
                await pg.evaluate(f"mk6Go('{v}')")
                await pg.wait_for_timeout(60)
                await pg.evaluate("mk6Go('home')")
                await pg.wait_for_timeout(30)
            # build 346: the block editor is built when it opens and must be gone again when it closes
            await pg.evaluate("mk6Go('d-seq');document.getElementById('seqBlocks').click()")
            await pg.wait_for_function("!!document.querySelector('.pge .blocklyToolboxCategory')", timeout=10000)  # true/false only: a handle to the element would keep it alive
            await pg.wait_for_timeout(60)
            await pg.evaluate("mk6Back()")
            await pg.wait_for_timeout(30)

        for _ in range(WARM):
            await one_round()
        s = [await sample()]
        print(f"after warm-up ({WARM} rounds): heap {s[0]['heap']/MB:.2f} MB, nodes {s[0]['nodes']}, listeners {s[0]['lis']}, live intervals {s[0]['iv']}")
        for r in range(1, ROUNDS + 1):
            await one_round()
            s.append(await sample())
            if r % 5 == 0 or r == ROUNDS:
                x = s[-1]
                print(f"round {r:2d}: heap {x['heap']/MB:.2f} MB, nodes {x['nodes']}, listeners {x['lis']}, live intervals {x['iv']}")

        a, z, mid = s[0], s[-1], s[len(s) // 3]
        grow = z['heap'] - a['heap']
        print(f"heap growth {grow/MB:+.2f} MB ({grow/a['heap']*100:+.1f} %) over {ROUNDS} rounds of {len(SCREENS)} screens")
        check(f'heap growth after warm-up under 3 MB or 15 % ({grow/MB:+.2f} MB)', grow < max(3 * MB, 0.15 * a['heap']), [a['heap'], z['heap']])
        # per-round slope over the last two thirds (the first third may still fill capped lists such as logs)
        k = ROUNDS - len(s) // 3
        sn = (z['nodes'] - mid['nodes']) / k
        sl = (z['lis'] - mid['lis']) / k
        check(f'DOM nodes do not keep growing per round ({sn:+.1f}/round)', sn < 10, [x['nodes'] for x in s])
        check(f'event listeners do not keep growing per round ({sl:+.2f}/round)', sl < 2, [x['lis'] for x in s])
        ivs = [x['iv'] for x in s]
        check(f'live setInterval timers do not grow ({a["iv"]} -> {z["iv"]})', max(ivs[len(ivs) // 3:]) <= a['iv'] + 1, ivs)
        check('no JS errors while switching screens', not pg.errors, pg.errors[:3])
        await ctx.close()
        await b.close()
    failed = [n for n, ok in RESULTS if not ok]
    print(f'\n{len(RESULTS) - len(failed)}/{len(RESULTS)} passed')
    sys.exit(1 if failed else 0)

asyncio.run(main())

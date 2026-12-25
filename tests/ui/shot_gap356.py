"""Build 356: the space round the titles before (355) and after (356), the real app at Azim's phone sizes. OLD = folder with 355's app."""
import asyncio, os
HERE = os.path.dirname(os.path.abspath(__file__)); f = os.path.join(HERE, 'shot_drive355.py')
T = {'__file__': f, '__name__': 'x'}; exec(open(f, encoding='utf-8').read().split('async def main():')[0], T)
PG = ['drive', 'tpl', 'medit', 'h-wire', 's-disp', 'safety', 'h-prob', 'm-pad']
async def main():
    async with T['async_playwright']() as p:
        b = await p.chromium.launch(); sem = asyncio.Semaphore(4)
        async def pair(nm, v):
            async with sem:
                W, H, D = T['SZ'][nm]; wide = W > H; two = [await T['snap'](b, u, nm, 'p-' + v) for u in (T['OLD'], T['NEW'])]
                pg = await b.new_page(viewport={'width': (W if wide else 2 * W + 24) + 40, 'height': 300}, device_scale_factor=2)
                await pg.set_content('<body style="margin:0;padding:16px 20px;background:#2a2f38;font:700 17px sans-serif;color:#fff"><div style="display:flex;gap:24px;flex-direction:%s">%s</div></body>' % ('column' if wide else 'row',
                    ''.join('<div><div style="margin-bottom:8px">%s</div><img style="display:block;width:%dpx" src="data:image/png;base64,%s"></div>' % (t, W, im) for t, im in zip(('Sebelum (355)', 'Selepas (356)'), two))))
                await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(T['OUT'], 'g356-%s-%s.jpg' % (v, nm)), type='jpeg', quality=86, full_page=True); await pg.close()
        await asyncio.gather(*(pair(n, v) for n, v in [(n, v) for v in ('drive', 'tpl') for n in ('oppo-tegak', 'redmi-tegak', 'sempit-320')] + [('redmi-tegak', v) for v in PG[2:]] + [('oppo-melintang', 'drive')]))
        await b.close()
asyncio.run(main())

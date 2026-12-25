"""Build 353: the area of the XY pad that drives it, before (352) and after (353), found with real presses on a grid and marked
over the real app; and the same measurement on the Joystick, Double joystick and D-pad (not changed). OLD = folder with 352's app."""
import asyncio, os, json, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'shot_dz.py'), encoding='utf-8').read().split('async def now(b)')[0]
T = {'__file__': os.path.join(HERE, 'shot_dz.py'), '__name__': 'x'}
exec(compile(src, 'shot_dz.py', 'exec'), T)
G = T['g']; OUT = T['OUT']; NEW = G['HTML']; OLD = 'file://' + os.path.abspath(os.environ['OLD']) + '/app/src/main/assets/index.html'
LAY = {'oppo-melintang': (924, 413, 3), 'oppo-tegak': (413, 924, 3), 'redmi-melintang': (873, 393, 2.75), 'redmi-tegak': (393, 873, 2.75)}
XY = {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}
# every 3 px: press, was the press taken by the control or any power sent?
GRID = """(k)=>{const w=[...document.querySelectorAll('#boardGrid .bdw')].find(e=>e.dataset.k===k),c=w.getBoundingClientRect(),on=[],off=[];
 for(let y=c.top+1.5;y<c.bottom;y+=3)for(let x=c.left+1.5;x<c.right;x+=3){const e=document.elementFromPoint(x,y);if(!e||!w.contains(e)){continue}
  const o={bubbles:true,cancelable:true,pointerId:77,isPrimary:true,pointerType:'touch',clientX:x,clientY:y,button:0,buttons:1};
  const d=new PointerEvent('pointerdown',o);e.dispatchEvent(d);const t=[0,1,2,3].some(q=>Math.abs(__t.rt.t[q]||0)>0);
  e.dispatchEvent(new PointerEvent('pointerup',Object.assign(o,{buttons:0})));[0,1,2,3].forEach(q=>{__t.rt.t[q]=0});
  ((d.defaultPrevented||t)?on:off).push([x,y])}
 const s=w.querySelector('svg.xwv'),R={card:[c.left,c.top,c.right,c.bottom],on,off};
 if(s){const m=s.getScreenCTM(),P=(x,y)=>{const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(m);return [q.x,q.y]};R.full=[...P(92,46),...P(224,178)];R.frame=[...P(52,6),...P(264,218)]}
 else R.ctl=[...w.querySelectorAll('.pad,.dpbox')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,getComputedStyle(e).borderRadius,getComputedStyle(e).boxShadow.slice(0,160)]});
 return R}"""
DRAW = """(q)=>{const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:none';const [a,b,c,d]=q.full;
 const sq=(z,f)=>z.map(p=>'<rect x="'+(p[0]-1.5)+'" y="'+(p[1]-1.5)+'" width="3" height="3" fill="'+f+'"/>').join('');
 o.innerHTML='<svg width="100%" height="100%" shape-rendering="crispEdges" style="position:absolute;inset:0">'+sq(q.on.filter(p=>!(p[0]>a&&p[0]<c&&p[1]>b&&p[1]<d)),'rgba(255,70,68,.38)')+sq(q.off,'rgba(90,150,255,.34)')
 +'<rect x="'+a+'" y="'+b+'" width="'+(c-a)+'" height="'+(d-b)+'" fill="rgba(29,200,130,.28)" stroke="#2ee59d" stroke-width="2"/></svg>';document.body.appendChild(o)}"""
async def one(b, nm, W, H, D, html):
    T['g']['HTML'] = html
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await T['fresh'](ctx); await T['board'](pg, [XY], W > H); await pg.wait_for_timeout(900)
    q = await pg.evaluate(GRID, 'xy'); await pg.wait_for_timeout(700)
    f = q['frame']; out = [p for p in q['on'] if p[0] < f[0] - 1 or p[0] > f[2] + 1 or p[1] < f[1] - 1 or p[1] > f[3] + 1]
    print('XY', nm, '352' if html == OLD else '353', 'press points taken', len(q['on']), 'outside the silver frame', len(out), 'not taken', len(q['off']))
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())"); await pg.evaluate(DRAW, q)
    c = q['card']; cl = {'x': max(0, c[0] - 8), 'y': max(0, c[1] - 6), 'width': c[2] - c[0] + 16, 'height': c[3] - c[1] + 12}
    im = await pg.screenshot(animations='disabled', clip=cl); await ctx.close()
    return base64.b64encode(im).decode(), cl
async def others(b):
    T['g']['HTML'] = NEW
    for nm in ('oppo-melintang', 'oppo-tegak'):
        W, H, D = LAY[nm]
        for it in ({'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'sw': 1}, {'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2}, {'k': 'dp', 'c': 0, 'd': 1, 'w': 1, 'sw': 1}):
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
            pg = await T['fresh'](ctx); await T['board'](pg, [it], W > H); await pg.wait_for_timeout(700)
            q = await pg.evaluate(GRID, it['k']); res = []
            for r in q['ctl']:
                cx, cy, R = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2
                near = [p for p in q['on'] if r[0] - 20 < p[0] < r[2] + 20 and r[1] - 20 < p[1] < r[3] + 20]
                dist = [((p[0] - cx) ** 2 + (p[1] - cy) ** 2) ** .5 - R for p in near]
                res.append({'size': round(2 * R), 'taken': len(near), 'furthest past the round edge px': round(max(dist), 1) if dist else None, 'points past the round edge': sum(1 for x in dist if x > 1.5),
                            'points outside its box': sum(1 for p in near if p[0] < r[0] or p[0] > r[2] or p[1] < r[1] or p[1] > r[3]), 'css': r[4:]})
            print('OTHER', nm, it['k'], json.dumps(res)); await ctx.close()
async def main():
    async with G['async_playwright']() as p:
        b = await p.chromium.launch(); S = {}
        for html in (OLD, NEW):
            for nm, v in LAY.items(): S.setdefault(nm, []).append(await one(b, nm, *v, html))
        await others(b)
        for nm, two in S.items():
            w = two[0][1]['width']; pg = await b.new_page(viewport={'width': int(w * 2 + 60), 'height': 300}, device_scale_factor=3)
            leg = ''.join('<div style="display:flex;gap:8px;align-items:center"><i style="flex:none;width:15px;height:15px;border-radius:4px;background:%s"></i>%s</div>' % x for x in
                          (('#17794f', 'Hijau: kuasa 0 hingga 100%'), ('#9c3132', 'Merah: dikesan, sudah 100%'), ('#3d5f9e', 'Biru: slide di sini tukar channel, butang tidak bergerak')))
            await pg.set_content('<body style="margin:0;padding:16px 20px;background:#0d1014;font:600 13px sans-serif;color:#eceef2"><div style="display:flex;gap:20px">%s</div><div style="display:grid;gap:7px;margin-top:14px">%s</div></body>' % (
                ''.join('<div><div style="margin-bottom:8px;font-size:15px">%s</div><img style="display:block;width:%dpx" src="data:image/png;base64,%s"></div>' % (t, w, im[0]) for t, im in zip(('Sebelum (352)', 'Selepas (353)'), two)), leg))
            await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'xyf-%s.png' % nm), full_page=True); await pg.close()
        print('errors', T['ERRS'][:5]); await b.close()
asyncio.run(main())

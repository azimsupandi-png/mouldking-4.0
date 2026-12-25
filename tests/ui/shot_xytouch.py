"""XY pad as built (build 352, no app change): measure which points of the widget reach the pad, and mark them over the real app."""
import asyncio, os, json, base64
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'shot_dz.py'), encoding='utf-8').read().split('async def now(b)')[0]
g = {'__file__': os.path.join(HERE, 'shot_dz.py'), '__name__': 'x'}
exec(compile(src, 'shot_dz.py', 'exec'), g)
T = g['g']; OUT = g['OUT']
LAY = {'oppo-melintang': (924, 413, 3, 450), 'oppo-tegak': (413, 924, 3, 450), 'redmi-melintang': (873, 393, 2.75, 394), 'redmi-tegak': (393, 873, 2.75, 394)}
XY = {'k': 'xy', 'c': 0, 'd': 1, 'w': 1}
MEAS = """()=>{const s=document.querySelector('#boardGrid svg.xwv[data-k=xy]'),b=s.getBoundingClientRect(),c=s.closest('.bdw').getBoundingClientRect();
 const hit=(x,y)=>{const e=document.elementFromPoint(x,y);return !!e&&(e===s||s.contains(e))};
 let n=0,h=0,x0=1e9,y0=1e9,x1=-1,y1=-1,miss=[],runs=[];
 for(let y=Math.max(0,c.top)+1;y<Math.min(innerHeight,c.bottom);y+=2){let st=null;
  for(let x=c.left+1;x<c.right+2;x+=2){const q=x<c.right&&hit(x,y);if(x<c.right)n++;
   if(q){h++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
   if(!q&&x<c.right){if(st===null)st=x;if(x>b.left+1&&x<b.right-1&&y>b.top+1&&y<b.bottom-1){const e=document.elementFromPoint(x,y);miss.push([Math.round(x),Math.round(y),e?String(e.className.baseVal||e.className||e.tagName):'none'])}}
   else if(st!==null){runs.push([st-1,y-1,x-st]);st=null}}}
 const m=s.getScreenCTM(),P=(x,y)=>{const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(m);return [q.x,q.y]};
 return {vb:s.getAttribute('viewBox'),scale:m.a,card:[c.left,c.top,c.width,c.height],svg:[b.left,b.top,b.width,b.height],hit:[x0-1,y0-1,x1+1,y1+1],share:h/n,miss:miss.length,missEx:miss.filter((_,i)=>i%60===0).slice(0,8),runs,
  frame:[...P(58,12),...P(258,212)],full:[...P(158-66,112-66),...P(158+66,112+66)],ctr:P(158,112)}}"""
DRAW = """(q)=>{const o=document.createElement('div');o.id='xyt';o.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:none';
 const [l,t,r,bt]=q.hit,w=r-l,h=bt-t,[a,b,c,d]=q.full;
 o.innerHTML='<svg width="100%" height="100%" style="position:absolute;inset:0"><path fill-rule="evenodd" fill="rgba(255,70,68,.34)" d="M'+l+' '+t+'h'+w+'v'+h+'h-'+w+'zM'+a+' '+b+'V'+d+'H'+c+'V'+b+'z"/>'
 +q.runs.map(z=>'<rect x="'+z[0]+'" y="'+z[1]+'" width="'+z[2]+'" height="2" fill="rgba(120,170,255,.30)"/>').join('')
 +'<rect x="'+(l+1)+'" y="'+(t+1)+'" width="'+(w-2)+'" height="'+(h-2)+'" fill="none" stroke="#ff5a58" stroke-width="2" stroke-dasharray="7 5"/>'
 +'<rect x="'+a+'" y="'+b+'" width="'+(c-a)+'" height="'+(d-b)+'" fill="rgba(29,200,130,.28)" stroke="#2ee59d" stroke-width="2.5"/></svg>';document.body.appendChild(o)}"""
VAL = "()=>{const s=document.querySelector('#boardGrid svg.xwv[data-k=xy]'),k=s.querySelector('.xy-kn').getAttribute('transform').match(/[-\\d.]+/g).map(Number);return [Math.round((k[0]-158)/66*100),Math.round((112-k[1])/66*100),Math.round(__t.rt?__t.rt.t[0]:NaN),Math.round(__t.rt?__t.rt.t[1]:NaN)]}"
LEG = [('rgba(29,200,130,.55)', '#2ee59d', 'Hijau: kuasa naik 0 hingga 100%'), ('rgba(255,70,68,.55)', '#ff5a58', 'Merah: sentuhan dikesan, tapi sudah 100%'), ('rgba(120,170,255,.5)', '#8fb4ff', 'Biru: tidak menggerakkan pad')]
async def one(b, nm, W, H, D, ppi, R):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
    pg = await g['fresh'](ctx); land = W > H
    await g['board'](pg, [{'k': 'j', 'c': 2, 'd': 3, 'm': 'axis', 'w': 1}, XY] if land else [XY], land)
    await pg.wait_for_timeout(800)
    q = await pg.evaluate(MEAS); mm = 25.4 * D / ppi; R[nm] = q
    async def press(x, y):
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.wait_for_timeout(120)
        v = await pg.evaluate(VAL); await pg.mouse.up(); await pg.wait_for_timeout(500); return v
    l, t, w, h = q['svg']; a, bb, c, d = q['full']; cx, cy = q['ctr']; f = q['frame']
    q['press'] = {'centre': await press(cx, cy), 'half right': await press((cx + c) / 2, cy), 'green right edge': await press(c, cy), 'frame right edge': await press(f[2] - 2, cy),
                  'box right': await press(l + w - 3, cy), 'box left': await press(l + 3, cy), 'box bottom': await press(cx, t + h - 3), 'box top': await press(cx, t + 3), 'box top left': await press(l + 3, t + 3),
                  'title row': await press(cx, (q['card'][1] + t) / 2), 'blank after': await pg.evaluate(VAL)}
    # slide from the centre to the right, 1 px at a time: first px with 100
    await pg.mouse.move(cx, cy); await pg.mouse.down(); first = None
    for i in range(0, int(l + w - cx), 1):
        await pg.mouse.move(cx + i, cy)
        if (await pg.evaluate(VAL))[0] >= 100: first = i; break
    await pg.mouse.up(); await pg.wait_for_timeout(500)
    z = lambda v: '%.0f px = %.1f mm' % (v, v * mm)
    q['size'] = {'touch box': [z(w), z(h)], 'black square': z(f[2] - f[0]), 'green': z(c - a), '100% starts from centre': z(first or -1), 'black edge from centre': z(f[2] - cx),
                 'knob diameter': z(56 * q['scale']), 'card': [z(q['card'][2]), z(q['card'][3])]}
    await pg.mouse.move(1, 1)
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
    await pg.screenshot(path=os.path.join(OUT, 'xyt-%s-app.png' % nm), animations='disabled')
    await pg.evaluate(DRAW, q)
    im = base64.b64encode(await pg.screenshot(animations='disabled')).decode()
    q.pop('runs')
    p2 = await ctx.new_page()
    await p2.set_content('<body style="margin:0;background:#0d1014;font:600 %dpx sans-serif;color:#eceef2"><img style="display:block;width:%dpx" src="data:image/png;base64,%s"><div style="padding:12px 14px;display:flex;flex-wrap:wrap;gap:9px 22px">%s</div></body>' % (15, W, im,
        ''.join('<div style="display:flex;gap:9px;align-items:center"><i style="width:18px;height:18px;border-radius:4px;background:%s;border:2px solid %s"></i>%s</div>' % x for x in LEG)))
    await p2.wait_for_timeout(300)
    await p2.screenshot(path=os.path.join(OUT, 'xyt-%s.png' % nm), full_page=True)
    await ctx.close()
async def main():
    async with T['async_playwright']() as p:
        b = await p.chromium.launch(); R = {}
        await asyncio.gather(*[one(b, nm, *v, R) for nm, v in LAY.items()])
        print(json.dumps(R, indent=1)); print('errors', g['ERRS'][:5]); await b.close()
asyncio.run(main())

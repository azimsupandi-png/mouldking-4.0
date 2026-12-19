"""Build 304 prep (Azim, Dec 19): measure the knob and track sizes of Joystick, sliders (6x16, 16x6), mix sliders and XY pad
on his landscape dashboard, and print the CSS that draws the slider tracks. Pictures are printed as SHOT lines."""
import asyncio, os, base64, json
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'probe'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'); os.makedirs(OUT, exist_ok=True)
A305 = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 14, 24]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [14, 0, 5, 17]},
        {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [19, 0, 5, 17]}, {'k': 's', 'c': 0, 'w': 1, 'g': [14, 17, 10, 7]},
        {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [24, 0, 14, 24]}]
LAY = {
  # Azim's phones (Dec 19): OPPO Reno10 Pro+ 1240x2772 (density 3) and Redmi Note 14 1080x2400 (density 2.75), plus a narrow 320 px phone
  'oppo-land': (924, 413, 3, True), 'redmi-land': (873, 393, 2.75, True),
  'oppo-port': (413, 924, 3, False), 'redmi-port': (393, 873, 2.75, False), 'narrow-320': (320, 700, 2, False),
}
M = r"""()=>{const o=[];document.querySelectorAll('#boardGrid .dw').forEach(el=>{const k=el.dataset.k||'',r=el.getBoundingClientRect(),q={k:k,box:[Math.round(r.width),Math.round(r.height)]};
 const kn=el.querySelector('.pad .knob');if(kn){q.knob=Math.round(kn.getBoundingClientRect().width)}
 const ov=el.querySelector('.ovk');if(ov){const b=ov.getBoundingClientRect();q.knob=Math.round(b.width);q.ovk=ov.className}
 const ins=[...el.querySelectorAll('input[type=range]')];q.inputs=ins.map(i=>{const b=i.getBoundingClientRect();return [i.className,Math.round(b.width),Math.round(b.height),i.style.zoom||'',i.offsetHeight]});
 const sv=el.querySelector('svg.xwv');if(sv){const g=sv.querySelector('g.xy-kn');if(g){const c=g.querySelector('.xy-kb').getBoundingClientRect();q.knob=Math.round(c.width);q.svg=Math.round(sv.getBoundingClientRect().width)}}
 o.push(q)});return o}"""
CSS = r"""()=>{const out=[];for(const s of document.styleSheets){let rs;try{rs=s.cssRules}catch(e){continue}for(const r of rs){const t=r.selectorText||'';if(/(bdv|hsl|bdhz|bdw input\[type=range\]|\.ovk)/.test(t)&&/(track|thumb|ovk|\.ovr|hsl|bdv input)/.test(t)) out.push(r.cssText.slice(0,600))}}return out}"""
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nm, (W, H, D, dash) in LAY.items():
            ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D)
            pg = await ctx.new_page()
            await pg.add_init_script(g['STUB'])
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=a[1];__t.C.zone=100;__t.C.board=__t.cleanBoard(a[0]);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", [A305, dash])
            await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
            print('MEASURE', nm, json.dumps(await pg.evaluate(M)))
            fn = 'p-%s.png' % nm
            await pg.screenshot(path=os.path.join(OUT, fn), full_page=not dash)
            t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
            for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))
            await ctx.close()
        await b.close()
asyncio.run(main2())

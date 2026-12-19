"""Build 304 prep (Azim, Dec 19): measure the knob and track sizes of Joystick, sliders (6x16, 16x6), mix sliders and XY pad
on his landscape dashboard, and print the CSS that draws the slider tracks. Pictures are printed as SHOT lines."""
import asyncio, os, base64, json
TU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test_ui.py')
src = open(TU, encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': TU, '__name__': 'probe'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'); os.makedirs(OUT, exist_ok=True)
LAY = {
  'azim': [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [12, 0, 6, 16]},
           {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [18, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 12, 6]},
           {'k': 't', 'c': 0, 'w': 1, 'g': [12, 16, 6, 6]}, {'k': 's', 'c': 0, 'w': 1, 'g': [18, 16, 12, 6]}],
  'h16': [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [12, 0, 6, 16]},
           {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [18, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 16, 6]}],
  'h8': [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [12, 0, 6, 16]},
          {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [18, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'g': [30, 0, 16, 8]}, {'k': 'm', 't': [{'c': 0, 'r': 100}, {'c': 1, 'r': -100}], 'w': 1, 'g': [30, 8, 16, 8]}],
  'mix': [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1, 'g': [0, 0, 12, 16]}, {'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [12, 0, 6, 16]},
          {'k': 'm', 't': [{'c': 0, 'r': 100}, {'c': 1, 'r': -100}], 'w': 1, 'v': True, 'g': [18, 0, 6, 16]}, {'k': 's', 'c': 0, 'w': 1, 'g': [0, 16, 16, 6]},
          {'k': 'm', 't': [{'c': 0, 'r': 100}, {'c': 1, 'r': -100}], 'w': 1, 'g': [16, 16, 16, 6]}, {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'g': [24, 0, 12, 16]}],
}
M = r"""()=>{const o=[];document.querySelectorAll('#boardGrid .dw').forEach(el=>{const k=el.dataset.k||'',r=el.getBoundingClientRect(),q={k:k,box:[Math.round(r.width),Math.round(r.height)]};
 const kn=el.querySelector('.pad .knob');if(kn){q.knob=Math.round(kn.getBoundingClientRect().width)}
 const ov=el.querySelector('.ovk');if(ov){const b=ov.getBoundingClientRect();q.knob=Math.round(b.width);q.ovk=ov.className}
 const ins=[...el.querySelectorAll('input[type=range]')];q.inputs=ins.map(i=>{const b=i.getBoundingClientRect();return [i.className,Math.round(b.width),Math.round(b.height),i.style.zoom||'',i.offsetHeight]});
 const sv=el.querySelector('svg.xwv');if(sv){const g=[...sv.querySelectorAll('g')].find(g=>g.firstChild&&g.firstChild.getAttribute&&g.firstChild.getAttribute('r')==='28');if(g){const c=g.children[1].getBoundingClientRect();q.knob=Math.round(c.width);q.svg=Math.round(sv.getBoundingClientRect().width)}}
 o.push(q)});return o}"""
CSS = r"""()=>{const out=[];for(const s of document.styleSheets){let rs;try{rs=s.cssRules}catch(e){continue}for(const r of rs){const t=r.selectorText||'';if(/(bdv|hsl|bdhz|bdw input\[type=range\]|\.ovk)/.test(t)&&/(track|thumb|ovk|\.ovr|hsl|bdv input)/.test(t)) out.push(r.cssText.slice(0,600))}}return out}"""
async def main2():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nm, lay in LAY.items():
            ctx = await b.new_context(viewport={'width': 858, 'height': 384}, device_scale_factor=2)
            pg = await ctx.new_page()
            await pg.add_init_script(g['STUB'])
            await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
            await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
            await pg.evaluate("(a)=>{__t.C.layout='board';__t.C.dash=true;__t.C.zone=100;__t.C.board=__t.cleanBoard(a);__t.syncBoard();onHubState('ready');mk6Go('drive');window.scrollTo(0,0)}", lay)
            await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")
            print('MEASURE', nm, json.dumps(await pg.evaluate(M)))
            if nm == 'azim':
                for c in await pg.evaluate(CSS): print('CSSRULE', c)
            fn = 'p-%s.png' % nm
            await pg.screenshot(path=os.path.join(OUT, fn))
            t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
            for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))
            await pg.evaluate("__t.rt.t[0]=60;__t.rt.t[1]=40;document.querySelectorAll('#boardGrid input[type=range]:not(.ovr)').forEach(i=>{i.value=60;i.dispatchEvent(new Event('input'))})")
            await pg.wait_for_timeout(800)
            fn = 'p-%s-60.png' % nm; await pg.screenshot(path=os.path.join(OUT, fn))
            t = base64.b64encode(open(os.path.join(OUT, fn), 'rb').read()).decode()
            for k in range(0, len(t), 4000): print('SHOT %s:%d:%s' % (fn, k // 4000, t[k:k + 4000]))
            await ctx.close()
        await b.close()
asyncio.run(main2())

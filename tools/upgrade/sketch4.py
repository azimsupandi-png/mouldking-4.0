"""Top bar ideas for 4 to 6 hubs (Azim, Dec 15): the real app with Azim's own six hubs, and the same top bar with each
idea put into the page (a mock-up inside the real app; the app code is not changed). Run: python tools/upgrade/sketch4.py OUTDIR"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tests', 'ui'))
from shot_b260 import open_page, clean, CH, BOARD, HTML

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'shots/up4')
VP = (384, 854)
# Azim's screenshot: Hub 1 O/O M1, Hub 2 6.0 M2, Hub 3 4.0 M3, Hub 4 6.0 M1, Hub 5 6.0 M3, Hub 6 4.0 M1
AZIM = "hubs:[0,1,2,0,2,0],hubT:[40,6,4,6,6,4],hubId:'ae18'," + CH + ",board:" + BOARD
# sketch state per hub: status and how hard it is driven (0-100)
HUBS = [('O/O', 'on', 0), ('6.0', 'on', 62), ('4.0', 'on', 0), ('6.0', 'on', 70), ('6.0', 'on', 30), ('4.0', 'lost', 0)]

CSS = r"""
.v2-pill.zx-on .prings:not(.zx-cl),.v2-pill.zx-on .ptx:not(.zx-tx){display:none!important}
.zx{display:flex;align-items:center;gap:6px;flex:none}
.zx svg{display:block;overflow:visible}
.zx .t{font:800 9px var(--f-body);fill:var(--fg)}
.zx .seg{fill:none;stroke-width:3.4;stroke-linecap:butt}
.zx .on{stroke:#1D9E75}.zx .lost{stroke:#E24B4A}.zx .off{stroke:rgba(150,160,175,.4)}
.zx .lvg{stroke:#2fd39c}.zx .lvo{stroke:#EF9F27}.zx .lvr{stroke:#E24B4A}
.zx-n{position:relative;width:30px;height:30px;flex:none}
.zx-x{position:absolute;right:-5px;bottom:-4px;min-width:14px;height:13px;padding:0 3px;border-radius:7px;background:var(--well);border:1px solid var(--line);font:800 8px/11px var(--f-body);color:var(--fg);text-align:center}
.zx-x.bad{background:#E24B4A;border-color:#E24B4A;color:#fff}
.zx-dots{display:grid;grid-template-columns:repeat(3,8px);gap:4px}
.zx-dots i{width:8px;height:8px;border-radius:50%;background:#1D9E75}
.zx-dots i.lost{background:#E24B4A;box-shadow:0 0 0 2px rgba(226,75,74,.25)}
.zx-dots i.lvo{background:#EF9F27}.zx-dots i.lvg{background:#2fd39c}
.zx-dl{font:800 12px var(--f-body);color:var(--fg)}
.zx-st{display:flex;align-items:center}
.zx-st .zx-n{width:28px;height:28px;margin-left:-5px;border-radius:50%;background:var(--well);box-shadow:0 0 0 2px var(--well)}
.zx-st .zx-n:first-child{margin-left:0}
.zx-more{margin-left:-3px;position:relative;z-index:0;height:22px;min-width:26px;padding:0 6px;border-radius:11px;background:#2a2f38;box-shadow:0 0 0 2px var(--well);font:800 10px/22px var(--f-body);color:var(--fg);text-align:center}
.zx-more.bad{background:#E24B4A;color:#fff}
"""

JS = r"""(([opt,hubs])=>{
 const NS='http://www.w3.org/2000/svg';
 const cls=h=>h[1]==='lost'?'lost':h[2]>80?'lvr':h[2]>55?'lvo':h[2]>0?'lvg':'on';
 // a ring cut into n pieces, one per hub, each coloured by that hub's state
 const ring=(list,label,size)=>{size=size||30;const n=list.length,r=12.5,gap=n>1?14:0;let s='';
   list.forEach((h,i)=>{const a0=-90+i*360/n+gap/2,a1=-90+(i+1)*360/n-gap/2;
     const p=a=>[15+r*Math.cos(a*Math.PI/180),15+r*Math.sin(a*Math.PI/180)];const[x0,y0]=p(a0),[x1,y1]=p(a1);
     s+=n===1?'<circle class="seg '+cls(h)+'" cx="15" cy="15" r="12.5"/>':'<path class="seg '+cls(h)+'" d="M'+x0.toFixed(2)+' '+y0.toFixed(2)+' A12.5 12.5 0 '+((a1-a0)>180?1:0)+' 1 '+x1.toFixed(2)+' '+y1.toFixed(2)+'"/>'});
   return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12.5" fill="#0a0c10"/>'+s+'<text class="t" x="15" y="15.5" text-anchor="middle" dominant-baseline="middle">'+label+'</text></svg>'};
 const pl=document.getElementById('v2Pill');if(!pl) return 'no pill';
 pl.querySelectorAll('.zx,.zx-tx').forEach(e=>e.remove());
 pl.classList.add('zx-on');const box=document.createElement('span');box.className='zx';
 const pr=pl.querySelector('.prings:not(.zx-cl)'),pt=pl.querySelector('.ptx:not(.zx-tx)');let txt=pt.textContent;
 if(opt==='now'){const cl=pr.cloneNode(true);cl.classList.add('zx-cl');
   [...cl.children].forEach((r,i)=>{const h=hubs[i];if(!h) return;r.setAttribute('data-st',h[1]);r.setAttribute('data-lv',h[1]==='on'&&h[2]>0?(h[2]<=55?'g':h[2]<=80?'o':'r'):'');
     r.querySelector('.ra').setAttribute('stroke-dasharray',(h[1]==='on'?h[2]:0)+' 100')});box.appendChild(cl)}
 const bad=hubs.filter(h=>h[1]==='lost').length;
 if(opt==='1'){box.innerHTML='<span class="zx-n">'+ring(hubs,String(hubs.length))+(bad?'<b class="zx-x bad">!</b>':'')+'</span>'}
 if(opt==='2'){const g={};hubs.forEach(h=>{(g[h[0]]=g[h[0]]||[]).push(h)});
   box.innerHTML=['6.0','4.0','O/O'].filter(t=>g[t]).map(t=>'<span class="zx-n">'+ring(g[t],t)+(g[t].length>1?'<b class="zx-x">×'+g[t].length+'</b>':'')+'</span>').join('')}
 if(opt==='3'){box.innerHTML='<span class="zx-dots">'+hubs.map(h=>'<i class="'+(h[1]==='lost'?'lost':h[2]>55?'lvo':h[2]>0?'lvg':'')+'"></i>').join('')+'</span>'}
 if(opt==='4'){const lostFirst=hubs.slice().sort((a,b)=>(b[1]==='lost')-(a[1]==='lost'));
   box.innerHTML='<span class="zx-st">'+lostFirst.slice(0,3).map((h,i)=>'<span class="zx-n" style="z-index:'+(5-i)+'">'+ring([h],h[0],28)+'</span>').join('')+'<b class="zx-more">+'+(hubs.length-3)+'</b></span>'}
 pr.parentNode.insertBefore(box,pr.nextSibling);
 if(opt==='3') txt='6 hubs · 1 lost';if(opt==='1'||opt==='2'||opt==='4') txt='Active · 1 lost';
 const tx=pt.cloneNode(false);tx.classList.add('zx-tx');tx.textContent=txt;pt.parentNode.insertBefore(tx,pt.nextSibling);
 return 'ok'})"""

OPTS = [('now', 'Sekarang (build 261)'), ('1', '1. Satu cincin, 6 bahagian'), ('2', '2. Satu cincin bagi setiap jenis hub'),
        ('3', '3. Titik status'), ('4', '4. Tiga cincin bertindih dan +3')]


async def stop_rings(pg):
    # freeze the app's own ring painting so the mock-up stays put, then show the sketch state on the real rings too
    await pg.evaluate("""(hubs)=>{const pl=document.getElementById('v2Pill');const box=pl&&pl.querySelector('.prings');if(!box) return;
      [...box.children].forEach((r,i)=>{const h=hubs[i];if(!h) return;r.setAttribute('data-st',h[1]);const lv=h[1]==='on'&&h[2]>0?(h[2]<=55?'g':h[2]<=80?'o':'r'):'';
        r.setAttribute('data-lv',lv);r._lv=lv;const a=r.querySelector('.ra');a.setAttribute('stroke-dasharray',(h[1]==='on'?h[2]:0)+' 100');a._da='x'})}""", HUBS)


async def main():
    os.makedirs(OUT, exist_ok=True)
    info = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for orient, vp in (('portrait', VP), ('landscape', (VP[1], VP[0]))):
            ctx, pg = await open_page(b, HTML, AZIM, vp=vp)
            await pg.add_style_tag(content=CSS)
            page = 'home' if orient == 'portrait' else 'drive'
            await pg.evaluate("var h=document.getElementById('hbat');if(h){h.hidden=false;h.textContent='91%'}mk6Go('" + page + "')")
            await pg.wait_for_timeout(1400); await clean(pg)
            # stop the app repainting the pill while we take the pictures
            await pg.evaluate("document.getAnimations().forEach(a=>{try{a.finish()}catch(_){}})")
            for key, label in OPTS:
                r = await pg.evaluate(JS, [key, HUBS])
                await pg.wait_for_timeout(250)
                box = await pg.evaluate("(()=>{const r=document.getElementById('v2Pill').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
                clip = {'x': 0, 'y': 0, 'width': vp[0], 'height': min(vp[1], box[3] + 14)}
                await pg.screenshot(path=os.path.join(OUT, f'{orient}-{key}.png'), clip=clip, animations='disabled')
                if orient == 'portrait':
                    await pg.screenshot(path=os.path.join(OUT, f'full-{key}.png'), animations='disabled')
                info[f'{orient}-{key}'] = {'js': r, 'pill': box}
            info[orient + '-errors'] = pg.errs[:3]
            await ctx.close()
        # one sheet with every idea under the other, for each orientation
        for orient, w in (('portrait', VP[0]), ('landscape', VP[1])):
            rows = ''.join('<h2>%s</h2><img src="%s-%s.png" width="%d">' % (lbl, orient, k, w) for k, lbl in OPTS)
            html = os.path.join(OUT, f'_sheet-{orient}.html')
            open(html, 'w').write('<html><body style="margin:0;padding:14px;background:#14171c;font:700 15px system-ui;color:#e8e8ea;width:'
                                  + str(w) + 'px">' + rows + '</body></html>')
            ctx = await b.new_context(viewport={'width': w + 28, 'height': 800}, device_scale_factor=2)
            pg = await ctx.new_page(); await pg.goto('file://' + html); await pg.wait_for_timeout(400)
            await pg.screenshot(path=os.path.join(OUT, f'pilihan-{orient}.png'), full_page=True)
            await ctx.close(); os.remove(html)
        await b.close()
    json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'), indent=1)
    print(json.dumps(info, indent=1))

if __name__ == '__main__':
    asyncio.run(main())

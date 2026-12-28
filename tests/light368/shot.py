"""Sketches for the Programs page in the Light theme (pictures only). The app of this branch (367) with trial CSS laid over it:
nothing in app/ is changed. now = the app as it is; gelap = list + bars light, blocks on dark; cerah = everything light."""
import asyncio, os, json, sys
from playwright.async_api import async_playwright
H = os.path.dirname(os.path.abspath(__file__)); UI = os.path.join(H, '..', 'ui', 'test_ui.py')
G = {'__file__': UI, '__name__': 'x'}; exec(open(UI, encoding='utf-8').read().split('async def main():')[0], G)
R = lambda f: open(os.path.join(H, f), encoding='utf-8').read()
CSS = {'now': '', 'gelap': R('list.css') + R('bars.css'), 'cerah': R('list.css') + R('bars.css') + R('board.css')}
SZ = {'oppo': (413, 924), 'redmi': (393, 873), 's310': (310, 690), 'oppoL': (924, 413), 'redmiL': (873, 393)}
OUT = os.path.join(H, 'out'); os.makedirs(OUT, exist_ok=True); CFG = json.loads(R('only.json'))
PROG = "[{t:'note',tx:'Lift and drop'},{t:'drive',j:__J,m:0,p:60,d:2},{t:'rep',n:3,s:[{t:'run',c:2,p:40,d:1,e:0},{t:'wait',d:.5},{t:'run',c:2,p:-40,d:1,e:0,off:1}]},{t:'light',c:11,p:100,d:2,e:0,m:1},{t:'if',q:{k:'tilt',v:0},s:[{t:'stop',c:-1}],x:[{t:'wait',d:1}]},{t:'var',n:'speed',w:{a:'40'}},{t:'sayk',w:{a:{k:'join',a:'Load ',b:{k:'var',n:'speed'}}}}]"
OPEN = "document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"
CAT = "document.querySelectorAll('.pge .blocklyToolboxCategory')[%d].scrollIntoView({block:'nearest',inline:'nearest'});__t.pge().ws.getToolbox().selectItemByPosition(%d)"
BLK = "__t.pge().ws.getAllBlocks(true).find(b=>b.type==='%s')"
AUD = r"""(()=>{var P=c=>{var m=(c||'').match(/rgba?\(([^)]+)\)/);if(!m) return null;var a=m[1].split(/[ ,\/]+/).map(Number);return [a[0],a[1],a[2],a.length>3?a[3]:1]},mix=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3])).concat(1),
 lum=c=>{var a=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]},cr=(a,b)=>{a=lum(a);b=lum(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)},hex=c=>'#'+c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 var bgs=e=>{var L=[];while(e&&e.nodeType===1){var s=getComputedStyle(e),g=(s.backgroundImage||'').match(/rgba?\([^)]+\)/g),c=P(s.backgroundColor);if(g&&/gradient/.test(s.backgroundImage)&&e!==document.body) L.push(g.map(P));if(c&&c[3]>0) L.push([c]);if((c&&c[3]===1)||(g&&g.every(x=>P(x)[3]===1)&&e!==document.body)) break;e=e.parentElement}
   var o=[[232,235,239,1]];L.reverse().forEach(l=>{o=[].concat.apply([],l.map(f=>o.map(b=>mix(f,b)))).slice(0,12)});return o};
 var out={},add=(k,t,f,B,min)=>{var r=Math.min.apply(null,B.map(b=>cr(mix(f,b),b))),b=B.reduce((x,y)=>cr(mix(f,x),x)<cr(mix(f,y),y)?x:y);if(r<min){var q=k+'|'+t;if(!out[q]||out[q][0]>r) out[q]=[+r.toFixed(2),hex(mix(f,b)),hex(b)]}};
 var seen=e=>{var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!r.width||!r.height||x<0||y<0||x>innerWidth||y>innerHeight) return false;var h=document.elementFromPoint(x,y);return !h||h===e||h.contains(e)||e.contains(h)||getComputedStyle(e).pointerEvents==='none'};
 var op=e=>{var o=1;while(e&&e.nodeType===1){o*=+getComputedStyle(e).opacity;e=e.parentElement}return o};
 var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while(n=w.nextNode()){var t=n.nodeValue.trim(),e=n.parentElement;if(!t||!e||e.closest('svg,script,style,[hidden]')||!seen(e)) continue;var s=getComputedStyle(e);if(s.visibility==='hidden'||/^0/.test(s.fontSize)) continue;var f=P(s.color);if(!f) continue;f[3]*=op(e);var d=e.closest('button,input,select');if(f[3]<.1) continue;add('teks'+(d&&d.disabled?' (mati)':''),t.slice(0,34),f,bgs(e),4.5)}
 document.querySelectorAll('input,textarea').forEach(e=>{if(!seen(e)||!/^(text|search|number|)$/.test(e.type==='textarea'?'':e.type||'')) return;add('kotak',(e.id||e.className)+'',P(getComputedStyle(e).color),bgs(e),4.5)});
 document.querySelectorAll('svg').forEach(e=>{if(e.closest('.blocklySvg,.blocklyFlyout,[hidden]')||!seen(e)) return;var q=e.querySelector('path,rect,circle')||e,s=getComputedStyle(q),f=P(s.stroke)||P(s.fill);if(!f) return;var d=e.closest('button');f[3]*=op(e);add('ikon'+(d&&d.disabled?' (mati)':''),((d&&(d.getAttribute('aria-label')||d.className))||e.parentElement.className||'')+'',f,bgs(e.parentElement),3)});
 return out})()"""
async def scene(b, st, var, sz):
    W, HH = SZ[sz]; land = W > HH; ctx, pg = await G['b360_page'](b, W, HH); ev = pg.evaluate; wt = pg.wait_for_timeout
    dark = var == 'dark' or var.startswith('dark-'); v = var[5:] if var.startswith('dark-') else var
    if not dark: await ev("document.getElementById('sLight').click()")
    await ev("onTilt(0,0,0);clearInterval(window.__ti);window.__ti=setInterval(()=>onTilt(0,0,0),200)")
    await pg.add_style_tag(content='.hint-plus,.hintb,[class*=hint-plus]{display:none!important}')
    if sz == 's310': await pg.add_style_tag(content='body *{letter-spacing:.04em!important}')
    if CSS.get(v): await pg.add_style_tag(content=CSS[v])
    await ev(G['B365_STUB']); port = 'A1'
    await ev("p=>{__put(p,[{x:10,y:900,h:2,q:{k:'tilt',v:1},s:[{t:'wait',d:1}]}]);__t.C.seq[0].name='Dig and dump';var a=__mk('b2','Drive a square',[{t:'rep',n:4,s:[{t:'drive',j:__J,m:0,p:50,d:2},{t:'drive',j:__J,m:3,p:50,d:.8}]}]);var c=__mk('b3','Program 3',[]);delete c.pg;__t.C.seq=[__t.C.seq[0],a,c];__t.save();__t.switchProfile(__t.store.active)}", None) if False else await ev("()=>{__put(%s,[{x:10,y:900,h:2,q:{k:'tilt',v:1},s:[{t:'wait',d:1}]}]);__t.C.seq[0].name='Dig and dump';var a=__mk('b2','Drive a square',[{t:'rep',n:4,s:[{t:'drive',j:__J,m:0,p:50,d:2},{t:'drive',j:__J,m:3,p:50,d:.8}]}]);var c={id:'b3',name:'Program 3',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[0],z:null,mk:[]}};__t.C.seq=[__t.C.seq[0],a,c];__t.save();__t.switchProfile(__t.store.active)}" % PROG)
    await wt(300)
    if st == 'p-d-rec': await ev("(()=>{var r={id:'r1',name:'Garden lap',dur:4000,ev:[[0,[50,0]],[2000,[0,0]]]};try{__t.C.rec=[r];__t.save();__t.switchProfile(__t.store.active)}catch(e){}})()")
    if st == 'drive': await ev("mk6Go('drive')"); await wt(600)
    elif st.startswith('p-'): await ev("v=>mk6Go(v)", st[2:]); await wt(900)
    else: await ev("mk6Go('d-seq')"); await wt(700)
    async def opn():
        await ev(OPEN); await pg.wait_for_function("!!__t.pge().ws", timeout=12000); await wt(700)
    S = G['SETTLE']
    if st == 'list2': await ev("document.getElementById('sqSet').scrollIntoView({block:'center'})"); await wt(300)
    if st == 'ran': await ev("__t.C.seq[1].pg.s[0].s=[{t:'wait',d:.2}];__t.runSeq('b2')"); await wt(1800); await ev("document.querySelectorAll('#sqList .sq-pl')[0].click()"); await wt(500)
    if st == 'menu': await ev("document.querySelectorAll('#sqList .sq-mo')[0].click()"); await wt(500)
    if st == 'new': await ev("document.getElementById('seqNew').click()"); await wt(300); await ev(S)
    if st == 'ask': await ev("__t.cl.open()"); await ev(S)
    if st == 'askbad': await ev("__t.cl.paste(null,'program(\"X\")\\nstart():\\n  lift(1)\\n  run(Z9, 40, 1)')"); await wt(300); await ev(S)
    if st == 'asknone': await ev("__t.cl.paste(null,'')"); await wt(300); await ev(S)
    if st == 'askok': await ev("t=>__t.cl.paste(null,t)", G['B365_OK'] % port); await pg.wait_for_function("!!__t.pge().ws", timeout=9000); await wt(900)
    if st == 'route': await ev("document.getElementById('seqNew').click()"); await wt(300); await ev(S); await pg.locator('.pk-it[data-v=r]').click(); await wt(500); await ev(S)
    if st.startswith('ed') or st in ('sel', 'hold', 'num', 'lst', 'txt', 'info', 'mkb', 'run', 'tap', 'askb', 'bad', 'edoff'):
        await opn()
        if st.startswith('ed-c'): await ev(CAT % (int(st[4:]), int(st[4:]))); await wt(600)
        if st == 'edoff': await ev("(()=>{var W=__t.pge().ws;W.getAllBlocks(true).filter(b=>b.type==='p_rep'||b.type==='p_light').forEach(b=>b.setDisabledReason(true,'OFF'))})()"); await wt(400)
        if st == 'sel': await ev("Blockly.common.setSelected?Blockly.common.setSelected(%s):%s.select()" % (BLK % 'p_drive', BLK % 'p_drive')); await wt(300)
        if st == 'hold':
            c = await ev("(()=>{var r=%s.inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()" % (BLK % 'p_drive')); cdp = await ctx.new_cdp_session(pg)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': c[0], 'y': c[1]}]}); await wt(950); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await wt(400)
        F = {'num': ('p_drive', 'P'), 'lst': ('p_drive', 'M'), 'txt': ('p_note', 'T')}.get(st)
        if F: await ev("%s.getField('%s').showEditor_()" % (BLK % F[0], F[1])); await wt(300); await ev(S)
        if st == 'info': await ev("__t.pgx.show(%s)" % (BLK % 'p_rep')); await wt(300); await ev(S)
        if st == 'mkb': await ev(CAT % (7, 7)); await wt(500); await ev("document.querySelector('.blocklyFlyoutButton').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('.blocklyFlyoutButton').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))"); await wt(400); await ev(S); await ev("document.querySelector('.qsd [data-k=n]')&&document.querySelector('.qsd [data-k=n]').click()"); await wt(200)
        if st == 'run': await ev("document.querySelector('.pge-run').click()"); await wt(1300)
        if st == 'bad': await ev("(()=>{var b=%s;b.getInputTargetBlock('B').dispose(false)})()" % (BLK % 'p_ife')); await wt(300); await ev("document.querySelector('.pge-run').click()"); await wt(700)
        if st in ('tap', 'askb'): await ev("mk6Back()"); await wt(300); await ev("__t.C.seq[0].pg.s[0].s=%s;__t.save()" % ("[{t:'tap',tx:'Load the bricks'}]" if st == 'tap' else "[{t:'ask',w:{a:'How many laps?'}}]")); await opn(); await ev("document.querySelector('.pge-run').click()"); await wt(900)
    if st not in ('bad',): await ev("document.querySelectorAll('#toast,.undo-t').forEach(e=>e.style.display='none')")
    await wt(200); r = await ev(AUD); nm = '%s-%s-%s' % (st, var, sz)
    await pg.screenshot(path=os.path.join(OUT, nm + '.jpg'), type='jpeg', quality=CFG.get('q', 62), animations='disabled'); cl = await ev("document.documentElement.className")
    print('AUD ' + nm + ' ' + json.dumps({'cls': cl, 'err': pg.errors[:2], 'bad': r}, ensure_ascii=False)); await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); sem = asyncio.Semaphore(6)
        async def one(j):
            async with sem:
                for k in (0, 1):
                    try: await scene(b, *j); return
                    except Exception as e: print('FAILED', j, str(e)[:300].replace('\n', ' '))
        await asyncio.gather(*(one((s, v, z)) for g in CFG['do'] for s in g['s'] for v in g['v'] for z in g['z'])); await b.close()
asyncio.run(main())

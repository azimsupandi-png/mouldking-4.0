"""Bugs Azim found on his phone, each kept as a test that failed on the build that had it. Never remove one.
The list with builds, causes and tests is release/bugs.json; the publish gate reads it. Newer bugs may also have their test in test_ui.py.
Run:  python tests/ui/gate_ui.py --only t_bug345_scroll"""
import asyncio, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); G = {'__file__': os.path.join(HERE, 'test_ui.py')}
_s = open(G['__file__'], encoding='utf-8').read(); exec(_s[:_s.index('async def t_click_everything')], G)
STUB, HTML = G['STUB'], G['HTML']
def check(name, ok, info=''): G['check'](name, ok, info)
B = [{'k': 'f', 'c': 0, 'w': 1, 'lbl': 'Left wheel', 'g': [0, 0, 12, 12]}, {'k': 'f', 'c': 1, 'w': 1, 'lbl': 'Right wheel', 'g': [12, 0, 12, 12]}, {'k': 'n', 'c': 4, 'w': 1, 'lbl': 'Winch', 'g': [12, 12, 12, 12]},
     {'k': 'xy', 'c': 0, 'd': 1, 'w': 1, 'sw': 1, 'g': [0, 12, 12, 12]}, {'k': 'xy', 'c': 2, 'd': 3, 'w': 1, 'sw': 1, 'g': [24, 0, 12, 24]}]


async def opened(b, w, h, board=B, hubT=(6, 4, 6), link=True):
    names = ['MkV Control+', 'Excavator', 'Xiaomi Hub', 'Mouldking 6.0', 'Car', 'Crane']
    st = {'active': 'm1', 'profiles': [{'id': 'm%d' % (i + 1), 'name': n, 'cfg': {'layout': 'board', 'hubs': [0, 1, 2], 'hubT': list(hubT), 'board': board, 'dgv': 2}} for i, n in enumerate(names)], 'prefs': {'seen': True, 'wn': 9999}}
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)[:160]))
    await pg.add_init_script(STUB + "if(!localStorage.getItem('mk6v2')){localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999')}")
    await pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove())")
    if link: await pg.evaluate("mk6Go('home');var c=document.getElementById('hubConn');c&&c.click();onHubState('ready')"); await pg.wait_for_timeout(500)
    cdp = await ctx.new_cdp_session(pg)
    async def finger(kind, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]})
    return ctx, pg, finger


async def t_bug342_lock(b):
    """341: the invisible touch area of Lock lay over the whole open bar sideways: Edit, Done and Exit locked the board instead."""
    for w, h in ((924, 413), (873, 393), (690, 310)):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d)' % (w, h)
        await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('dbMore').click()"); await pg.wait_for_timeout(700)
        r = await pg.evaluate("""()=>{var m=document.getElementById('dbMore').parentElement.parentElement,o=[];document.querySelectorAll('button').forEach(e=>{var q=e.getBoundingClientRect();if(q.width<8||q.top>70||q.left<0||q.right>innerWidth||e.disabled||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).opacity==='0') return;
          var t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2),z=t&&t.closest('button');if(z&&z!==e) o.push((e.id||e.className)+' gives '+(z.id||z.className))});return o}""")
        check('342 sideways bar open: a tap in the middle of each button hits that button' + at, not r, r)
        q = await pg.evaluate("(()=>{var r=document.getElementById('dbEdit').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        await finger('touchStart', *q); await pg.wait_for_timeout(60); await finger('touchEnd'); await pg.wait_for_timeout(600)
        check('342 a finger on Edit opens Edit' + at, await pg.evaluate("!!document.querySelector('.dw.dw-ed')"), await pg.evaluate("document.documentElement.className")); await ctx.close()


async def t_bug342_drag(b):
    """341: a widget dragged sideways in Edit was let go as soon as the finger drifted up or down."""
    ctx, pg, finger = await opened(b, 924, 413, link=False)
    await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('dbMore').click();document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate("""()=>{window.__ev=[];addEventListener('pointercancel',()=>__ev.push('cancel'),true);return [...document.querySelectorAll('.dw.dw-ed')].map(d=>{var q=d.getBoundingClientRect(),bad=[];
      for(var i=1;i<6;i++) for(var j=1;j<6;j++){var e=document.elementFromPoint(q.left+q.width*i/6,q.top+q.height*j/6);if(!e||!d.contains(e)) continue;for(var a=e,t='auto';a;a=a.parentElement){t=getComputedStyle(a).touchAction;if(t!=='auto'||a===d) break}if(t!=='none') bad.push(t)}return [bad.length,bad[0]]})}""")
    check('342 Edit sideways: Android may not take the finger away anywhere on a widget', len(r) == 5 and not any(x[0] for x in r), r)
    q = await pg.evaluate("(()=>{var r=document.querySelectorAll('.dw.dw-ed')[2].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await finger('touchStart', *q)
    for i in range(20): await finger('touchMove', q[0] + i * 4, q[1] + 6 + i * 3); await pg.wait_for_timeout(16)
    ev = await pg.evaluate("__ev"); await finger('touchEnd'); check('342 Edit sideways: a slanted drag is not cut off', not ev, ev); await ctx.close()


async def t_bug344_stay(b):
    """342 and before: a pad set to Stay kept the motors at 0 after connecting, and nothing said how to get out."""
    ctx, pg, finger = await opened(b, 413, 924, [dict(x, hd=1) if x['k'] == 'xy' else x for x in B]); await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('drive')"); await pg.wait_for_timeout(1200)
    q = await pg.evaluate("(()=>{var s=document.querySelector('svg.xwv');s.scrollIntoView({block:'center'});var r=s.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); x, y, w, h = q
    await pg.mouse.move(x + w * .53, y + h * .5); await pg.mouse.down(); await pg.mouse.move(x + w * .8, y + h * .2, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
    S = "(()=>{var p=document.getElementById('v2Pill');return [p.querySelector('.ptx').textContent,document.querySelector('svg.xwv .xy-kn').getAttribute('transform')]})()"
    a = await pg.evaluate(S); await pg.evaluate("window.mk6ArmLock()"); await pg.wait_for_timeout(700); l = await pg.evaluate(S)
    check('344 a control set to Stay that holds the start lock: the pill says what to do', 'Centre' in l[0], [a, l])
    await pg.evaluate("document.getElementById('v2Pill').scrollIntoView({block:'nearest'})"); await pg.wait_for_timeout(300)
    p = await pg.evaluate("(()=>{var r=document.getElementById('v2Pill').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await finger('touchStart', *p); await pg.wait_for_timeout(60); await finger('touchEnd'); await pg.wait_for_timeout(900)
    e = await pg.evaluate(S); check('344 one tap on it frees the board and puts the control back at 0', 'Centre' not in e[0] and e[1] != a[1], [a, l, e]); await ctx.close()


async def t_bug345_scroll(b):
    """344 and before: scrolling vibrated whenever the finger started on a row, card or button. Only a tap, a long press and a warning may."""
    P = """()=>{var H=innerHeight,c=[...document.querySelectorAll('.v2-li,.v2-mmain,.v2-scr .btn,.card .btn,.gbox .btn,button')].filter(e=>{var r=e.getBoundingClientRect();return r.width>30&&r.height>20&&r.top>H*.3&&r.bottom<H*.72&&!e.closest('#tabbar,.bar-in,#v2Pill')&&getComputedStyle(e).visibility!=='hidden'});
      c.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-H*.45)-Math.abs(b.getBoundingClientRect().top-H*.45));if(!c[0]) return null;var r=c[0].getBoundingClientRect();return [r.left+Math.min(40,r.width/2),r.top+r.height/2]}"""
    ctx, pg, finger = await opened(b, 393, 873); await pg.evaluate("window.MK6Bridge.send=function(){}"); H = "__calls.filter(c=>c.startsWith('haptic:')).length"; bad = []; n = 0
    for v in ('home', 'models', 'settings', 'tpl', 'medit', 'm-ch', 'h-prob', 'h-help', 'h-hubs', 'd-seq', 's-disp', 's-vib', 's-bat', 's-abt', 'safety', 'backup', 'm-pad'):
        await pg.evaluate("v=>{mk6Go(v);scrollTo(0,0)}", v); await pg.wait_for_timeout(450); q = await pg.evaluate(P)
        if not q: continue
        n += 1; h0 = await pg.evaluate(H); await finger('touchStart', *q)
        for k in range(1, 13): await finger('touchMove', q[0], q[1] - 260 * k / 12); await pg.wait_for_timeout(16)
        await finger('touchEnd'); await pg.wait_for_timeout(450); d = await pg.evaluate(H) - h0
        if d: bad.append([v, d])
    check('345 a scroll that starts on a row, card or button does not vibrate', n > 10 and not bad, [n, bad])
    await pg.evaluate("mk6Go('settings');scrollTo(0,0)"); await pg.wait_for_timeout(500); h0 = await pg.evaluate(H); q = await pg.evaluate("(()=>{var r=[...document.querySelectorAll('.v2-li')].find(e=>e.getBoundingClientRect().top>200).getBoundingClientRect();return [r.left+40,r.top+r.height/2]})()")
    await finger('touchStart', *q); await pg.wait_for_timeout(80); await finger('touchEnd'); await pg.wait_for_timeout(300); t = await pg.evaluate(H) - h0
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(600); h0 = await pg.evaluate(H); q = await pg.evaluate("(()=>{var r=document.querySelector('.v2-mmain').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await finger('touchStart', *q); await pg.wait_for_timeout(800); await finger('touchEnd'); await pg.wait_for_timeout(300); l = await pg.evaluate(H) - h0
    check('345 a tap and a long press still vibrate', t >= 1 and l >= 1, [t, l]); check('345 no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug368_rings(b):
    """367 and before, since the steel rims came: with Animations Off the cards of My models had their old look. The setting may only stop movement.
    Every page is compared On against Off in the publish gate (compare.py, TWIN)."""
    S = "()=>[...document.querySelectorAll('#mList .v2-mcard')].slice(0,3).map(e=>{var o='';[null,'::before','::after'].forEach(p=>{var c=getComputedStyle(e,p);o+=[c.content,c.display,c.backgroundImage,c.boxShadow.replace(/[\\d.]+/g,''),c.borderTopWidth,c.borderTopColor,c.padding,c.inset].join(';')+'|'});return o})"
    ctx, pg, _ = await opened(b, 413, 924, link=False); got = {}
    for a in ('on', 'off', 'on'):
        await pg.evaluate("a=>{var s=JSON.parse(localStorage.getItem('mk6v2'));mk6Go('s-disp');document.querySelector('#sAnimSeg [data-v=\"'+a+'\"],#sAnimSeg button:nth-child('+({auto:1,on:2,off:3})[a]+')').click();mk6Go('models')}", a); await pg.wait_for_timeout(2500)
        got[a] = [await pg.evaluate("document.documentElement.dataset.anim"), await pg.evaluate(S)]
    check('368 My models: with Animations Off the cards keep their silver ring, and the active one its own ring', got['on'][0] == 'on' and got['off'][0] == 'off' and len(got['on'][1]) == 3 and got['on'][1] == got['off'][1], [got['on'][0], got['off'][0], [x[:200] for x in got['off'][1][:2]], [x[:200] for x in got['on'][1][:2]]]); await ctx.close()


async def t_bug369_score(b):
    """294 to 368: Turn on beside Daily play time limit in the Safety score opened the main Settings page, where the row of the limit is hidden.
    Every button of the score has to bring the finger to its own setting: on the open page, lit, inside the screen and with nothing over it."""
    AT = """s=>{var e=document.querySelector(s);if(!e) return null;var r=e.getBoundingClientRect();if(!r.width||!r.height) return null;return [r.left+r.width/2,r.top+r.height/2,r.top,r.bottom]}"""
    GOT = """s=>{var e=document.querySelector(s),q=e.closest('.set-row,label')||e,r=q.getBoundingClientRect(),t=r.width&&document.elementFromPoint(r.left+r.width/2,r.top+Math.min(r.height/2,24));
      return {page:document.documentElement.dataset.v,shown:r.width>40&&r.height>10,lit:q.classList.contains('sr-hit'),inside:r.top>=0&&r.bottom<=innerHeight,free:!!(t&&(q.contains(t)||t.contains(q)))}}"""
    WANT = [('Daily play time limit', '#sPlay', 's-saf'), ('Auto-stop when idle', '#sfIdle', 'safety'), ('Stop a channel after a long run', '#sfRun', 'safety'), ('Warn after long full power', '#sfWarn', 'safety'), ('Acceleration smoothing at 30 or more', '#ramp', 'safety')]
    for w, h in ((413, 924), (393, 873), (310, 690)):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d)' % (w, h)
        async def tap(q, ms=60): await finger('touchStart', q[0], q[1]); await pg.wait_for_timeout(ms); await finger('touchEnd')
        async def press(name):  # the button of the score with this name, as a finger does it
            await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(500)
            await pg.evaluate("n=>{document.querySelectorAll('.t369,.sr-hit').forEach(e=>e.classList.remove('t369','sr-hit'));var e=[...document.querySelectorAll('#sfScore .sf-it')].find(x=>x.querySelector('span').textContent===n);e.classList.add('t369');e.scrollIntoView({block:'center'})}", name); await pg.wait_for_timeout(150)
            await tap(await pg.evaluate(AT, '.t369')); await pg.wait_for_timeout(450)
        names = await pg.evaluate("mk6Go('safety'),[...document.querySelectorAll('#sfScore .sf-it:not([disabled]) span')].map(e=>e.textContent)")
        check('369 the test knows every button of the Safety score' + at, sorted(names) == sorted(x[0] for x in WANT), names)
        for name, sel, page in WANT:
            await press(name); g = await pg.evaluate(GOT, sel)
            check('369 Safety score, %s: opens the place where it is turned on' % name + at, g == {'page': page, 'shown': True, 'lit': True, 'inside': True, 'free': True}, g)
        await press('Daily play time limit'); q = await pg.evaluate(AT, '#sPlay')
        if q: await pg.wait_for_timeout(300); await tap(q, 2300); await pg.wait_for_timeout(300)
        await pg.evaluate("mk6Go('safety')"); await pg.wait_for_timeout(400)
        s = await pg.evaluate("[JSON.parse(localStorage.getItem('mk6v2')).prefs.playLim||0,[...document.querySelectorAll('#sfScore .sf-it.on span')].some(e=>e.textContent==='Daily play time limit')]")
        check('369 holding the row it opened turns the limit on, and the score counts it' + at, s == [10, True], s)
        await press('Daily play time limit'); g = await pg.evaluate(GOT, '#sPlay'); check('369 the same button leads there when the limit is on' + at, g['page'] == 's-saf' and g['shown'] and g['lit'], g)
        await pg.evaluate("document.getElementById('subBack').click()"); await pg.wait_for_timeout(300); v = await pg.evaluate("document.documentElement.dataset.v"); check('369 Back from there goes to Settings' + at, v == 'settings', v)
        check('369 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug369_lines(b):
    """346 to 368: two grey scroll lines always stood on the canvas of the block editor, and after the phone had hidden its own bars the canvas kept
    its old height: the lower line floated and the strip under it was dead. The bars change the padding of the page (safe area), not the window."""
    PG = "l=>{if(l) __t.store.prefs.ui='light';if(l) __t.store.prefs.anim='off';__t.C.seq=[{id:'a1',name:'My route',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[0,1,2,3,4,5,6,7,8,9].map(i=>({t:'wait',d:i+1}))}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')}"
    LINES = "()=>[...document.querySelectorAll('.pge .blocklyMainWorkspaceScrollbar .blocklyScrollbarHandle')].filter(e=>{var r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&+c.opacity>0}).length"
    FIT = "()=>{var a=document.querySelector('.pge-ws'),v=document.querySelector('.pge .blocklySvg').getBoundingClientRect(),m=__t.pge().ws.getMetrics(),t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),p=document.documentElement.classList.contains('bars369')?46:0;return [a.clientWidth-v.width,a.clientHeight-v.height,innerHeight-p-t.bottom].map(x=>Math.round(x))}"  # build 375: the groups end where the phone's bars begin
    AT = "()=>{var w=__t.pge().ws;return [Math.round(w.scrollX),Math.round(w.scrollY)]}"
    for w, h, light in ((413, 924, 0), (393, 873, 1), (310, 690, 0), (360, 805, 0), (873, 393, 0), (924, 413, 1)):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d%s)' % (w, h, ' Light, Animations Off' if light else ''); side = w > h
        await pg.add_style_tag(content='.bars369 .pgl-safe{padding-bottom:46px!important}'); await pg.evaluate("document.documentElement.classList.add('bars369')")
        await pg.evaluate(PG, light); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(500)
        n0 = await pg.evaluate(LINES); s0 = await pg.evaluate(AT)
        await pg.evaluate("document.documentElement.classList.remove('bars369')"); await pg.wait_for_timeout(400); f = await pg.evaluate(FIT)
        check('369 Programs: the canvas takes the whole room after the phone hides its bars' + at, all(abs(x) <= 1 for x in f), f)
        # a finger on an empty spot, on the right (beside the search button, since 372) and in the strip that was dead, moves the canvas; the lines stay away all the time
        x, y = await pg.evaluate("()=>{var t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),a=document.querySelector('.pge-ws').getBoundingClientRect(),y=(innerWidth>innerHeight?a.bottom:t.top)-24;var f=document.querySelector('.pge > .pge-find:not([hidden])'),k=f&&!f.closest('.fd-bar')?f.getBoundingClientRect().left-14:1e9;return [Math.min(a.right-40,k),y]}")
        await finger('touchStart', x, y); mid = []
        for i in range(1, 13):
            await finger('touchMove', x - i * 5, y - i * 8); await pg.wait_for_timeout(16)
            if i % 4 == 0: mid.append(await pg.evaluate(LINES))
        await finger('touchEnd'); await pg.wait_for_timeout(100); n1 = await pg.evaluate(LINES); s1 = await pg.evaluate(AT); await pg.wait_for_timeout(700); n2 = await pg.evaluate(LINES)
        check('369 Programs: a finger still moves the canvas, sideways and up' + at, s1[0] < s0[0] - 8 and s1[1] < s0[1] - 40, [s0, s1])
        await pg.evaluate("document.querySelectorAll('.pge .blocklyToolboxCategory')[1].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,pointerType:'touch',isPrimary:true}))"); await pg.wait_for_timeout(500); n3 = await pg.evaluate(LINES)
        check('369 Programs: no scroll line on the canvas at rest, while it moves, after it, or with a group open' + at, not any([n0, n1, n2, n3] + mid), [n0, mid, n1, n2, n3])
        await pg.evaluate("document.documentElement.classList.add('bars369')"); await pg.wait_for_timeout(400); f = await pg.evaluate(FIT)
        check('369 Programs: and fits when the bars are back' + at, all(abs(x) <= 1 for x in f), f)
        check('369 Programs: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

# ---- build 370 (the owner: "Masukkan semua"): the Light theme of every other page, from the approved sketches 1 to 9 ----
A370 = r"""(()=>{var P=c=>{var m=(c||'').match(/rgba?\(([^)]+)\)/);if(m){var a=m[1].split(/[ ,\/]+/).map(Number);return [a[0],a[1],a[2],a.length>3?a[3]:1]}m=(c||'').match(/color\(srgb ([^)]+)\)/);if(m){var a=m[1].split(/[ \/]+/).map(Number);return [a[0]*255,a[1]*255,a[2]*255,a.length>3?a[3]:1]}return null},
 mix=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3])).concat(1),
 lum=c=>{var a=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]},
 cr=(a,b)=>{a=lum(a);b=lum(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)},hex=c=>'#'+c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 var RX=/(?:rgba?\([^)]+\)|color\(srgb [^)]+\))/g;
 var bgs=e=>{var L=[];while(e&&e.nodeType===1){var s=getComputedStyle(e),g=(s.backgroundImage||'').match(RX),c=P(s.backgroundColor),i=/gradient/.test(s.backgroundImage)&&g&&e!==document.body;if(i) L.push(g.map(P));if(c&&c[3]>0) L.push([c]);if((c&&c[3]===1)||(i&&g.every(x=>P(x)[3]===1))) break;e=e.parentElement}
   var o=[[232,235,239,1]];L.reverse().forEach(l=>{o=[].concat.apply([],l.map(f=>o.map(b=>mix(f,b)))).slice(0,12)});return o};
 var nm=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+(e.getAttribute('class')?'.'+e.getAttribute('class').trim().split(/\s+/).slice(0,3).join('.'):'');
 var sel=e=>{var o=[],k=0;while(e&&e!==document.body&&k<5){o.unshift(nm(e));if(e.id&&k) break;e=e.parentElement;k++}return o.join(' > ')};
 var out=[],add=(k,e,t,f,B,min)=>{var w=B.reduce((x,y)=>cr(mix(f,x),x)<cr(mix(f,y),y)?x:y),r=cr(mix(f,w),w);if(r<min) out.push([k,sel(e),t.slice(0,40),+r.toFixed(2),hex(mix(f,w)),hex(w)])};
 var seen=e=>{var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(r.width<2||r.height<2||x<0||y<0||x>innerWidth||y>innerHeight) return false;var h=document.elementFromPoint(x,y);return !h||h===e||h.contains(e)||e.contains(h)||getComputedStyle(e).pointerEvents==='none'};
 var op=e=>{var o=1;while(e&&e.nodeType===1){o*=+getComputedStyle(e).opacity;e=e.parentElement}return o};
 var off=e=>{var d=e.closest('button,input,select,.btn,[aria-disabled=true]');return d&&(d.disabled||d.getAttribute('aria-disabled')==='true')?'-off':''},bd=e=>e.closest('.bdw,.dash')?'-bd':'';
 var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;
 while(n=w.nextNode()){var t=n.nodeValue.trim(),e=n.parentElement;if(!t||!e||e.closest('script,style,[hidden],.blocklySvg')) continue;var vg=e.closest('svg');if(!seen(vg?e:e)) continue;var s=getComputedStyle(e);if(s.visibility==='hidden'||parseFloat(s.fontSize)<4) continue;
  var f=P(vg?s.fill:s.color);if(!f) continue;f[3]*=op(e);if(f[3]<.08) continue;add((vg?'svgtext':'text')+off(e)+bd(e),e,t,f,bgs(vg?vg.parentElement:e),4.5)}
 document.querySelectorAll('input,textarea,select').forEach(e=>{if(!seen(e)||/^(checkbox|radio|range|color|file)$/.test(e.type)) return;var B=bgs(e);if(e.value) add('field'+off(e)+bd(e),e,String(e.value),P(getComputedStyle(e).color),B,4.5);if(e.placeholder&&!e.value) add('hint'+bd(e),e,e.placeholder,P(getComputedStyle(e,'::placeholder').color),B,4.5)});
 document.querySelectorAll('svg').forEach(e=>{if(e.closest('.blocklySvg,.blocklyFlyout,[hidden]')||!seen(e)) return;var r=e.getBoundingClientRect();if(r.width>48) return;var q=e.querySelector('path,rect,circle,line,polyline')||e,s=getComputedStyle(q),f=P(s.stroke)||P(s.fill);if(!f) return;f[3]*=op(q);if(f[3]<.05) return;add('icon'+off(e)+bd(e),e,((e.closest('button')||e).getAttribute('aria-label')||'')+'',f,bgs(e.parentElement),3)});
 document.querySelectorAll('body *').forEach(e=>{if(e.closest('svg,.bdw,[hidden]')||!seen(e)) return;var s=getComputedStyle(e),r=e.getBoundingClientRect();if(r.width*r.height<1800) return;var c=P(s.backgroundColor),g=/gradient/.test(s.backgroundImage)?(s.backgroundImage.match(RX)||[]).map(P):[];var d=(c&&c[3]>.6&&lum(c)<.12)||g.some(x=>x[3]>.6&&lum(x)<.12);if(d) out.push(['dark'+bd(e),sel(e),(e.textContent||'').trim().slice(0,40),0,Math.round(r.width)+'x'+Math.round(r.height),c?hex(c):''])});
 return out})()"""
K370 = "const $=s=>document.querySelector(s),T=e=>{if(typeof e==='string') e=$(e);if(!e) throw new Error('missing');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,composed:true,pointerId:9,pointerType:'touch',isPrimary:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2};['pointerdown','pointerup'].forEach(t=>e.dispatchEvent(new PointerEvent(t,o)));e.click()},B=(t,r)=>[...(r?$(r):document).querySelectorAll('button,summary')].find(b=>b.getClientRects().length&&b.textContent.includes(t)),TO=(s,b)=>$(s).scrollIntoView({block:b||'start'}),UP=n=>document.scrollingElement.scrollTop-=n;"
P370 = 'home drive models settings tpl medit m-ch h-prob h-help h-wire h-cal h-wck h-diag h-hubs d-rec d-seq d-qa s-disp s-saf s-snd s-hub s-vib s-bat s-abt safety backup m-tilt m-pad'.split()
S370 = {  # what opens over a page, or shows only after a tap: (page, steps)
    'lock': ('drive', ["T('#bdLock')"]), 'channel menu': ('drive', ["T('i.bdw-chip.tap')"]), 'names': ('drive', ["T('i.bdw-chip.tap')", "T('.chp-n')"]), 'channel in use': ('drive', ["T('i.bdw-chip.tap')", "T([...document.querySelectorAll('#chPop .chp-g .btn')][1])"]),
    'quick settings': ('home', ["$('#v2Pill').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientY:20}))"]), 'channel sheet': ('home', ["T('.nh-chip')"]), 'model menu': ('models', ["mk6ModelMenu(0)"]), 'share': ('medit', ["T(B('Share as a code'))"]),
    'channel settings': ('m-ch', ["document.querySelectorAll('details').forEach(d=>d.open=true)", "TO('.hm-ramp')"]), 'problems': ('h-prob', ["(b=>b&&T(b))(B('Check now'))", "scrollTo(0,0)"]), 'calibration channels': ('h-cal', ["T('#calPick')"]),
    'logs': ('h-diag', ["document.querySelectorAll('#dgTools details').forEach(d=>d.open=true)", "TO('#dgTools');UP(80)"]), 'black box': ('h-diag', ["T('#sBb')"]), 'recording playing': ('d-rec', ["T('.rp-main')"]), 'recording menu': ('d-rec', ["T([...document.querySelectorAll('#recCard button')].find(b=>/more|menu/i.test(b.getAttribute('aria-label')||''))||'#recCard .sq-mo')"]),
    'gamepad rows': ('m-pad', ["document.querySelectorAll('#padCard details').forEach(d=>d.open=true)", "scrollTo(0,9999)"]), 'limits saved': ('safety', ["T('.lp-c')", "T('#limSaveGo')"]), "What's new": ('s-abt', ["T('#sNew')"])}
W370 = 'j xy s f b n st pd dp sw'.split()  # the settings window of a widget
# left dark on purpose, or drawn on a picture: the board and its widgets, the cards of a LEGO hub and of a model, the picture of the gamepad, the letter on the lit yellow or red key of the 3D auto gears (384: also small, on a template's card); white letters on a channel's own colour, as in Dark
OK370 = r"\.bdw|\.pxc|\.pxi|\.ts-ring|\.v2-mcard|#gpPic|\.p2hr > svg|\.pring > svg|\.dis\b|hrsv|bdw-chip|\.tag$|chip[^>]* > i$|pk-tg$|ts-ports > span > i$|calPTags|nh-sh-h > i$|qs-es$|#sSysVolR|\.c3ak\.on$"


async def fresh370(pg):
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=20000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove());mk6Go('home');var c=document.getElementById('hubConn');c&&c.click();onHubState('ready')"); await pg.wait_for_timeout(500)
async def opened370(b, w, h, ui, anim, hubT):
    rec = [{'id': 'r1', 'name': 'Garden lap', 'at': 1766800000000, 'btn': True, 'pts': [[0] + [0] * 18, [1500, 50] + [0] * 17, [3000, 50, -40] + [0] * 16, [4000] + [0] * 18]}, {'id': 'r2', 'name': 'Crane lift', 'at': 1766800000000, 'btn': False, 'pts': [[0] + [0] * 18, [4000] + [0] * 18]}]
    seq = [{'id': 'a1', 'name': 'Patrol', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [], 'z': None, 'mk': []}, 'pg': {'v': 1, 's': [{'x': 10, 'y': 10, 'h': 1, 's': [{'t': 'wait', 'd': 1}]}]}}]
    ctx, pg, finger = await opened(b, w, h, hubT=hubT, link=False)
    await pg.evaluate("([u,a,r,q])=>{const s=JSON.parse(localStorage.getItem('mk6v2')),c=s.profiles[0].cfg;s.prefs.ui=u;s.prefs.anim=a;c.rec=r;c.seq=q;c.tilt={on:true};localStorage.clear();localStorage.setItem('mk6v2',JSON.stringify(s));localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999');window.onpagehide=null}", [ui, anim, rec, seq]); keep = await pg.evaluate("localStorage.getItem('mk6v2')")
    await pg.add_init_script("localStorage.setItem('mk6v2'," + json.dumps(keep) + ")")  # every load starts from the same model
    await fresh370(pg)
    if await pg.evaluate("__t.C.rec.length!==2||__t.C.seq.length!==1"): raise Exception('the two recordings or the program are not there')
    await pg.wait_for_function("u=>(document.documentElement.dataset.ui||'dark')===u", arg=ui, timeout=5000); return ctx, pg, finger
async def scene370(pg, page, steps=()):
    await pg.evaluate("v=>{document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim,.lpmenu,.sq-menu,.chpop,.chpop-ov,.nh-sheet,.nh-dim,#v2QS,.pk-ov').forEach(e=>e.remove());__t.setEstop(false);mk6Go(v);scrollTo(0,0)}", page); await pg.wait_for_timeout(330)
    for js in steps: await pg.evaluate("()=>{" + K370 + js + "}"); await pg.wait_for_timeout(330)
async def read370(b, w, h, anim, hubT, wide, names):
    import re
    ctx, pg, finger = await opened370(b, w, h, 'light', anim, hubT); bad = {}; at = ' (%dx%d, Animations %s)' % (w, h, anim); lost = []
    if wide: await pg.add_style_tag(content='body *{letter-spacing:.04em!important}')
    for n, page, st in names:
        try: await scene370(pg, page, st)
        except Exception as e: lost.append([n, str(e)[:120]]); continue
        for k in range(12):
            for _ in range(4):  # what still fades in is looked at again
                r = [x for x in await pg.evaluate(A370) if x[0] in ('text', 'svgtext', 'icon', 'field', 'hint') and x[3] < 2.9 and not re.search(OK370, x[1])]
                if not r: break
                await pg.wait_for_timeout(350)
            for x in r: bad.setdefault(n, []).append([x[1][-60:], x[2], x[3]])
            if st or not await pg.evaluate("(()=>{const s=document.scrollingElement,y=s.scrollTop;s.scrollTop+=innerHeight*.6;return s.scrollTop!==y})()"): break
            await pg.wait_for_timeout(120)
    check('370 Light: every screen could be opened' + at, not lost, lost)
    check('370 Light: every word and icon of %d screens stands out from what is behind it (2.9 to 1 or more)' % len(names) + at, not bad, {k: v[:3] for k, v in bad.items()}); check('370 Light: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b370_read1(b): await read370(b, 360, 805, 'on', (6, 4, 6), False, [(p, p, ()) for p in P370])
async def t_b370_read2(b): await read370(b, 393, 873, 'off', (6, 4, 6), False, [(k, v[0], v[1]) for k, v in S370.items()] + [('settings of ' + k, 'drive', ["__t.wsEdit(__t.C.board.find(x=>x.k==='%s')||{k:'%s',c:0,d:1,w:1})" % (k, k), "if(!$('#gEdit')) throw new Error('no window')"]) for k in W370])
async def t_b370_read3(b): await read370(b, 310, 690, 'off', (31, 24, 6), True, [(p, p, ()) for p in P370])


async def touch370(b, w, h, anim, part):
    """368 made Programs light and a finger on its canvas did nothing any more: a colour can take the touch away. So on every Light page and window: with
    the colours of 370 and without them a finger meets the very same part at every spot; what a swipe scrolls in Dark it scrolls in Light; and sliders,
    the curve and the bar of a recording follow the finger as far as in Dark. Real touches."""
    HIT = """()=>{const at=()=>{const o=[];for(let y=4;y<innerHeight;y+=12) for(let x=4;x<innerWidth;x+=12){const e=document.elementFromPoint(x,y);o.push([e,e?getComputedStyle(e).touchAction:''])}return o};
      const sh=[...document.styleSheets].find(q=>!q.href&&[...q.cssRules].some(r=>(r.cssText||'').includes('--ce-g:'))),R=sh?[...sh.cssRules]:[],i=R.findIndex(r=>r.cssText.includes('--ce-g:')),L=i<0?[]:R.slice(i).filter(r=>/^html(\\[data-(cb|hc)[^\\]]*\\])?\\[data-ui="?light"?\\]:not\\(\\.dash\\)/.test(r.selectorText||''));
      const B=e=>e&&e.closest('button,a,label,input,select')||e,a=at(),K=L.map(r=>[r,r.style.cssText]);K.forEach(k=>k[0].style.cssText='');const c=at();K.forEach(k=>k[0].style.cssText=k[1]);const n=e=>e?e.tagName+'#'+e.id+'.'+(e.getAttribute('class')||''):'';
      return [L.length,a.map((x,j)=>B(x[0])!==B(c[j][0])||x[1]!==c[j][1]?[n(x[0]),n(c[j][0]),x[1],c[j][1]]:0).filter(Boolean).slice(0,4)]}"""
    POS = "()=>[document.scrollingElement,...document.querySelectorAll('.gbox,.gedit,.pk-list,.pk-sh,.nh-sheet,.nh-sheet *,.chl-l,.cal-sh,.wn-l,.log')].map(e=>e.scrollTop)"
    at = ' (%dx%d, Animations %s)' % (w, h, anim); got = {}
    todo = [(p, p, ()) for p in P370] if part == 'pages' else [(k, v[0], v[1]) for k, v in S370.items() if k != 'gamepad rows'] + [('settings of ' + k, 'drive', ["__t.wsEdit(__t.C.board.find(x=>x.k==='%s')||{k:'%s',c:0,d:1,w:1})" % (k, k)]) for k in ('xy', 'j', 's')]
    hits = {}; n370 = 0
    for ui in ('dark', 'light'):
        ctx, pg, finger = await opened370(b, w, h, ui, anim, (6, 4, 6)); g = got[ui] = {}
        async def drag(x, y, dx, dy, read, n=8):
            await finger('touchStart', x, y)
            for i in range(1, n + 1): await finger('touchMove', x + dx * i / n, y + dy * i / n); await pg.wait_for_timeout(16)
            await pg.wait_for_timeout(100); r = await pg.evaluate(read); await finger('touchEnd'); await pg.wait_for_timeout(200); return r
        for n, page, st in todo:
            if st: await fresh370(pg)  # nothing left over from the window before
            await scene370(pg, page, st)
            if ui == 'light':
                r = await pg.evaluate(HIT); n370 = r[0]
                if r[1]: hits[n] = r[1]
            # swiped up along the edge, and if a slider stands there a little higher
            for y in (.6, .72, .5):
                a = await pg.evaluate(POS); c = await drag(w / 2 if st else 6, h * y, 0, -h * .3, POS); g[n] = round(max([abs(p - q) for p, q in zip(a, c)] or [0]))
                if g[n] > 20: break
        SL = {'power for calibration': ('h-cal', '#calPwr', .2), 'dead zone of the gamepad': ('m-pad', '#gpDead', .3), 'acceleration smoothing': ('safety', '#ramp', -.3), 'power of a channel': ('m-ch', '#channels .pwr', .25), 'dead zone of tilt': ('m-tilt', '#tlDz', .3), 'app volume': ('s-snd', '#sAppVol', -.4)}
        for n, (page, sel, dx) in (SL.items() if part == 'pages' else ()):  # from the knob, as a finger does it
            await scene370(pg, page); q = await pg.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e) return null;document.querySelectorAll('.t370').forEach(x=>x.classList.remove('t370'));e.classList.add('t370');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),f=(e.value-e.min)/(e.max-e.min);return [r.left+10+(r.width-20)*f,r.top+r.height/2,r.width,e.value]}", sel); await pg.wait_for_timeout(250)
            g['slide ' + n] = q and [q[3], await drag(q[0], q[1], dx * q[2], 0, "document.querySelector('.t370').value")]
        if part != 'pages':
            await fresh370(pg)
            await scene370(pg, 'drive', ["__t.wsEdit(__t.C.board.find(x=>x.k==='s')||{k:'s',c:0,d:1,w:1})", "TO('#gEdit .cved-g','center')"]); D = "document.querySelector('#gEdit .cved-p').getAttribute('d')"; q = await pg.evaluate("(()=>{const r=document.querySelector('#gEdit .cved-h[data-i=\"1\"]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
            v = await pg.evaluate(D); g['slide curve of a slider'] = [v, await drag(q[0], q[1], 0, 24, D)]
            await scene370(pg, 'd-rec', ["TO('#recDeck','center')"]); X = "(()=>{const r=document.querySelector('#recDeck .rp-knob').getBoundingClientRect();return Math.round(r.left+r.width/2)})()"; q = await pg.evaluate("(()=>{const r=document.querySelector('#recDeck .rp-knob').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
            v = await pg.evaluate(X); g['slide bar of a recording'] = [v, await drag(q[0], q[1], 90, 0, X)]
        errs = pg.errors; await ctx.close(); check('370 %s, %s: no page errors' % (ui, part) + at, not errs, errs[:3])
    d, l = got['dark'], got['light']; sw = [n for n in d if not n.startswith('slide')]
    check('370 Light: the colours take no touch away on %d %s' % (len(sw), part) + at, n370 > 100 and not hits, [n370, dict(list(hits.items())[:4])])
    check('370 Light: a swipe scrolls whatever it scrolls in Dark, %s' % part + at, sum(d[n] > 20 for n in sw) >= (10 if part == 'pages' else 4) and not [n for n in sw if d[n] > 20 >= l[n]], {n: [d[n], l[n]] for n in sw if d[n] <= 20 or l[n] <= 20})
    d.update({n: [0, v[1] - v[0]] for n, v in d.items() if n.endswith('recording')}); l.update({n: [0, v[1] - v[0]] for n, v in l.items() if n.endswith('recording')})  # how far: the edge of the card is 2 px wider in Dark
    dr = {n: [d[n], l[n]] for n in d if n.startswith('slide')}; check('370 Light: sliders, curve and bar follow the finger as in Dark, %s' % part + at, all(x and y and x == y and x[0] != x[1] for x, y in dr.values()), {k: [str(z)[-60:] for z in v] for k, v in dr.items()})
async def t_b370_touch1(b): await touch370(b, 360, 805, 'on', 'pages')
async def t_b370_touch2(b): await touch370(b, 360, 805, 'off', 'windows')
async def t_b370_touch3(b): await touch370(b, 393, 873, 'off', 'pages')
async def t_b370_touch4(b): await touch370(b, 413, 924, 'on', 'windows')
async def t_b370_touch5(b): await touch370(b, 310, 690, 'off', 'pages')
async def t_b370_touch6(b): await touch370(b, 310, 690, 'off', 'windows')


async def t_bug370_listline(b):
    """346 to 369: the open list of blocks had a grey scroll line of its own. It never shows now, and a finger still scrolls the list to its end."""
    BAR = "()=>[...document.querySelectorAll('.pge .blocklyScrollbarHandle')].filter(e=>{var r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&+c.opacity>0}).length"
    AT = "()=>{var w=__t.pge().ws.getFlyout().getWorkspace(),m=w.getMetrics();return [Math.round(w.scrollX),Math.round(w.scrollY),Math.round(m.scrollWidth-m.viewWidth),Math.round(m.scrollHeight-m.viewHeight)]}"
    for w, h, ui, anim in ((360, 805, 'dark', 'on'), (393, 873, 'light', 'off'), (310, 690, 'light', 'on'), (805, 360, 'dark', 'on'), (924, 413, 'light', 'off')):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d %s, Animations %s)' % (w, h, ui, anim); side = w > h
        await pg.evaluate("([u,a])=>{__t.store.prefs.ui=u;__t.store.prefs.anim=a;__t.C.seq=[{id:'a1',name:'My route',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[{t:'wait',d:1}]}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')}", [ui, anim]); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(500); seen = []; moved = []; stuck = []
        for i in range(await pg.evaluate("document.querySelectorAll('.pge .blocklyToolboxCategory').length")):
            await pg.evaluate("i=>document.querySelectorAll('.pge .blocklyToolboxCategory')[i].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,pointerType:'touch',isPrimary:true}))", i); await pg.wait_for_timeout(350)
            q = await pg.evaluate("(()=>{var f=__t.pge().ws.getFlyout();if(!f||!f.isVisible()) return null;var r=document.querySelector('.pge .blocklyToolboxFlyout .blocklyFlyoutBackground').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
            if not q: continue
            n = [await pg.evaluate(BAR)]; a = await pg.evaluate(AT); room = max(a[2], a[3]); flat = a[2] > a[3]
            if room > 60:
                x, y = q[0] + q[2] * (.8 if flat else .93), q[1] + q[3] * (.93 if flat else .8); dx, dy = (-q[2] * .6, 0) if flat else (0, -q[3] * .6)
                await finger('touchStart', x, y)
                for k in range(1, 11):
                    await finger('touchMove', x + dx * k / 10, y + dy * k / 10); await pg.wait_for_timeout(16)
                    if k % 5 == 0: n.append(await pg.evaluate(BAR))
                await finger('touchEnd'); await pg.wait_for_timeout(200); c = await pg.evaluate(AT); (moved if abs(c[0] - a[0]) + abs(c[1] - a[1]) > 30 else stuck).append([i, a, c]); n.append(await pg.evaluate(BAR))
            if any(n): seen.append([i, n])
        check('370 Programs: no scroll line in any open list of blocks, at rest, while it moves or after' + at, not seen, seen)
        check('370 Programs: a finger still scrolls every list that is longer than its room' + at, len(moved) >= 1 and not stuck, [len(moved), stuck[:3]]); check('370 Programs lists: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 371 ----
P371 = """([ui,anim,s])=>{__t.store.prefs.ui=ui;__t.store.prefs.anim=anim;__t.C.seq=[{id:'a1',name:'My route',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:s||[].concat.apply([],[0,1,2,3,4,5,6,7,8].map(i=>[{t:'cm',o:0,w:{a:20+i*5}},{t:'deg',o:i%2,w:{a:90}}]))}]}}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')}"""
OPEN371 = "()=>{if(!__t.pge().el) document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()}"
# Text size on Android: the page is told another font size, but words inside a drawing keep theirs. A computer's browser has no such setting, so it is copied here.
ZOOM371 = "window.__tz=%s;(()=>{var o=window.getComputedStyle;window.getComputedStyle=function(e,p){var c=o.call(window,e,p);return new Proxy(c,{get:(t,k)=>{if(k==='fontSize') return parseFloat(t.fontSize)*window.__tz+'px';var v=t[k];return typeof v==='function'?v.bind(t):v}})}})();"


# the front camera, as the phone tells the page (build 377): the strip it takes [top, right, bottom, left], and the hole in it. OPPO: measured on the
# owner's own photos (360 wide); the others stand for phones he doesn't have. By the size of the window, or by name
HOLE377 = {'360x805': ([41, 0, 0, 0], [162, 0, 193, 41]), '805x360': ([0, 0, 0, 41], [2, 159, 35, 192]), '805x360r': ([0, 41, 0, 0], [770, 168, 803, 201]), '393x873': ([36, 0, 0, 0], [183, 4, 210, 32]), '873x393': ([0, 0, 0, 36], [4, 183, 32, 210]),
           'left': ([36, 0, 0, 0], [14, 4, 42, 32]), 'right': ([36, 0, 0, 0], [318, 4, 346, 32]), 'top': ([0, 0, 0, 36], [4, 14, 32, 42]), 'low': ([0, 0, 0, 36], [4, 318, 32, 346]), 'notch': ([34, 0, 0, 0], [75, 0, 285, 34]), 'none': ([0, 0, 0, 0], None),
           # an older WebView: the page lies under the hole and is not told how wide the strip is
           'old': ([0, 0, 0, 0], [162, 0, 193, 41]), 'old-side': ([0, 0, 0, 0], [0, 159, 41, 192]), 'old-notch': ([0, 0, 0, 0], [75, 0, 285, 34]), 'emu': ([0, 0, 0, 0], [272, 0, 320, 48]), 'emu-left': ([0, 0, 0, 0], [0, 0, 48, 48]), 'emu-right': ([0, 0, 0, 0], [592, 272, 640, 320])}
CUT377 = "window.__cut=%s;document.addEventListener('DOMContentLoaded',()=>{MK6Bridge.cutout=()=>JSON.stringify(__cut?[__cut]:[])})"


async def hole377(pg, name):
    i, c = HOLE377[name]
    if not hasattr(pg, 'cdp377'): pg.cdp377 = await pg.context.new_cdp_session(pg); await pg.add_init_script(CUT377 % json.dumps(c))
    else: await pg.evaluate("c=>{window.__cut=c}", c)
    await pg.cdp377.send('Emulation.setSafeAreaInsetsOverride', {'insets': dict(zip(('top', 'right', 'bottom', 'left'), i))})


async def opened371(b, w, h, ui='dark', anim='on', steps=None, hubT=(6, 4, 6), zoom=1, font=0, board=B, hole=None):
    """the editor open on a program of 19 blocks; zoom: Android's Text size; font: seconds before the letters of the blocks arrive"""
    import asyncio
    class C:
        async def new_context(self, **k):
            c = await b.new_context(**k); op = c.new_page
            async def np():
                q = await op(); r0 = q.route
                if hole: await hole377(q, hole)
                if zoom != 1: await q.add_init_script(ZOOM371 % zoom)
                async def slow(r): await asyncio.sleep(font); await r.continue_()
                async def route(p, f):
                    await r0(p, f)
                    if font: await r0('**/IBMPlexSans-Bold.woff2', slow)
                q.route = route; return q
            c.new_page = np; return c
    ctx, pg, _ = await opened(C(), w, h, hubT=hubT, link=False, board=board); cdp = await ctx.new_cdp_session(pg)
    async def finger(kind, x=0, y=0): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y, 'id': 1, 'radiusX': 12, 'radiusY': 12}]})
    await pg.evaluate(P371, [ui, anim, steps]); await pg.wait_for_timeout(100 if font else 350); await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(500)
    return ctx, pg, finger


async def tap371(pg, finger, x, y, ms=45): await finger('touchStart', x, y); await pg.wait_for_timeout(ms); await finger('touchEnd')


async def bug371_reopen(b, w, h, ui, anim):
    ctx, pg, finger = await opened371(b, w, h, ui, anim); at = ' (%dx%d %s, Animations %s)' % (w, h, ui, anim); side = w > h
    p0 = await pg.evaluate("JSON.stringify(__t.C.seq)"); bad = []; hit = 0
    async def again(name):
        await pg.evaluate("()=>{for(var i=0;i<4&&(__t.pge().el||document.querySelector('.pk-ov'));i++) mk6Back()}"); await pg.wait_for_timeout(120); await pg.evaluate(OPEN371)
        try: await pg.wait_for_function("!!__t.pge().ws&&document.querySelectorAll('.pge .blocklyBlockCanvas .blocklyDraggable').length>18", timeout=4000)
        except Exception: bad.append([name, await pg.evaluate("[!!__t.pge().el,window.mk6ErrText?mk6ErrText():'']")]); return
        await pg.wait_for_timeout(250); x = await pg.evaluate("[Blockly.getFocusManager().lockFocusStateChanges,JSON.stringify(__t.C.seq)]")
        if x[0]: bad.append([name, 'still locked'])
        if x[1] != p0: bad.append([name, 'the program changed'])
    # what he did: hold a block in the list, tap Info; the end of that tap lands on a group under the menu
    for cat, k in ((4, 0), (0, 1), (2, 1), (5, 1)):
        q = await pg.evaluate("n=>{var e=document.querySelectorAll('.pge .blocklyToolboxCategory')[n];e.scrollIntoView({inline:'nearest',block:'nearest'});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(20,r.height/2)]}", cat); await tap371(pg, finger, *q); await pg.wait_for_timeout(350)
        q = await pg.evaluate("n=>{var l=[...document.querySelectorAll('.pge .blocklyFlyout .blocklyDraggable > .blocklyPath')].map(e=>e.getBoundingClientRect()).filter(r=>r.left>0&&r.left<innerWidth-60&&r.top>0&&r.top<innerHeight-10);if(!l.length) return null;var r=l[n%l.length];return [r.left+22,r.top+r.height*.9]}", k)
        if q: await finger('touchStart', *q); await pg.wait_for_timeout(800); await finger('touchEnd'); await pg.wait_for_timeout(250)
        m = await pg.evaluate("[...document.querySelectorAll('.blocklyMenuItem')].map(e=>{var r=e.getBoundingClientRect();return [r.left+30,r.bottom-6]}).pop()||null")
        if m: hit += 1; await tap371(pg, finger, *m); await pg.wait_for_timeout(300); seen = await pg.evaluate("!!document.querySelector('.pk-ov .pgi')"); seen or bad.append(['Info opens', cat])
        await again('Info in list %d' % cat)
        if bad: break
    # every other way out, twice each
    async def cat(n): q = await pg.evaluate("n=>{var r=document.querySelectorAll('.pge .blocklyToolboxCategory')[n].getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(20,r.height/2)]}", n); await tap371(pg, finger, *q); await pg.wait_for_timeout(200)
    async def hold():
        q = await pg.evaluate("()=>{var r=document.querySelector('.pge .blocklySvg .blocklyDraggable > .blocklyPath').getBoundingClientRect();return [r.left+30,r.top+16]}"); await finger('touchStart', *q); await pg.wait_for_timeout(800); await finger('touchEnd'); await pg.wait_for_timeout(150)
    async def name(): await pg.evaluate("document.querySelector('.pge-nm').focus()")
    async def box(): await pg.evaluate("()=>{var b=__t.pge().ws.getAllBlocks(true)[1];b.getField('O').showEditor()}"); await pg.wait_for_timeout(150)
    async def play(): await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.wait_for_timeout(200)
    async def turn(): await cat(1); await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(350); await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(350)
    async def away(): await cat(1); await pg.evaluate("()=>{var a=document.activeElement;a&&a.blur();setTimeout(()=>a&&a.focus&&a.focus(),40)}"); await pg.wait_for_timeout(120)
    async def held(): q = await pg.evaluate("()=>{var r=document.querySelector('.pge .blocklySvg .blocklyDraggable > .blocklyPath').getBoundingClientRect();return [r.left+30,r.top+16]}"); await finger('touchStart', *q); await pg.wait_for_timeout(40); await pg.evaluate("mk6Back()"); await finger('touchEnd')
    # the library fails inside its own focus step: it may cost that one tap, never the editor
    async def broken(): await cat(1); await pg.evaluate("()=>{var f=__t.pge().ws.getFlyout().getWorkspace(),m=Blockly.getFocusManager(),k=f.getTopBlocks(true)[0],o=k.onNodeFocus;k.onNodeFocus=()=>{throw Error('test371')};try{m.focusNode(k)}catch(e){}k.onNodeFocus=o}")
    for f in () if bad else ((lambda: cat(1)), hold, name, box, play, turn, away, held, broken):
        for i in (1, 2):
            n = getattr(f, '__name__', '?').replace('<lambda>', 'list open')
            try: await f()
            except Exception as e: bad.append([n, str(e)[:120]])
            await again(n + ' %d' % i)
    er = [e for e in pg.errors if 'test371' not in e]
    check('371 Programs: the editor opens again after every way out, the program unchanged' + at, not bad, bad[:4]); check('371 Programs: Info in the list was really tapped' + at, hit >= 3 or bad, hit); check('371 Programs reopen: no page errors' + at, not er, er[:3]); await ctx.close()


async def t_bug371_reopen(b):
    """351 to 370: hold a block in the list and tap Info: the end of that tap gave the focus to a group under the menu, the library failed and stayed locked, and no program opened any more."""
    import asyncio
    await asyncio.gather(bug371_reopen(b, 360, 805, 'dark', 'on'), bug371_reopen(b, 393, 873, 'light', 'off'))
async def t_bug371_reopen2(b):
    import asyncio
    await asyncio.gather(bug371_reopen(b, 805, 360, 'light', 'on'), bug371_reopen(b, 310, 690, 'dark', 'off'))


# every word of every block, in the program and in the open lists, against the place cut for it: [block, words, drawn width, place]
OUT371 = """async()=>{var W=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],n=0,wide=[],p=__t.pge(),ws=p.ws;
 var look=(w,t)=>w.getAllBlocks(true).forEach(b=>b.inputList.forEach(i=>i.isVisible()&&i.fieldRow.forEach(f=>{var e=f.getSvgRoot&&f.getSvgRoot(),x=e&&e.querySelector('text');if(!x||!x.textContent.trim()||!x.getComputedTextLength) return;
   var l=x.getComputedTextLength(),s=f.getSize().width,box=!!e.querySelector('rect,.blocklyFieldRect'),ar=!!e.querySelector('image,.blocklyDropdownArrow,use'),room=s-(box?14:0)-(ar?12:0);n++;if(l>room+1.5) bad.push([t+b.type,x.textContent,Math.round(l),Math.round(room)]);
   if(!box&&s>l*1.12+9) wide.push([t+b.type,x.textContent,Math.round(l),Math.round(s)]);
   var r=x.getBoundingClientRect(),q=b.getRootBlock()===b?b.pathObject.svgPath.getBoundingClientRect():null;if(q&&q.width&&r.right>q.right+.5) bad.push([t+b.type,x.textContent,'past the edge',Math.round(r.right-q.right)])})));
 look(ws,'');for(var c of ws.getToolbox().getToolboxItems()){ws.getToolbox().setSelectedItem(c);await W(40);look(ws.getFlyout().getWorkspace(),'list ')}ws.getToolbox().clearSelection();
 for(var k of __t.pgx.kinds()){var x=null;try{x=__t.pgx.of(k)}catch(e){}if(!x) continue;ws.clear();Blockly.serialization.workspaces.load(__t.pgx.json(__t.pgx.clean(x.pg)),ws);await W(0);look(ws,'in '+k+': ');
   // every choice of every box
   if(window.__all) ws.getAllBlocks(true).filter(b=>b.type===k).slice(0,1).forEach(b=>b.inputList.forEach(i=>i.fieldRow.forEach(f=>{if(f.getOptions) f.getOptions(false).forEach(o=>{if(String(o[1]).charCodeAt(0)<9) return;try{f.setValue(o[1])}catch(e){return}Blockly.renderManagement.triggerQueuedRenders();look(ws,'choice ')})})))}
 return [n,bad.slice(0,8),wide.slice(0,4),bad.length]}"""


async def bug371_words(b, w, h, zoom, ui='dark', font=0, every=False, hubT=(6, 4, 6)):
    long = [dict(x, lbl='Very long motor name') for x in B]; steps = [{'t': 'tzero'}, {'t': 'fol', 'c': 0, 'a': 0, 'p': 60}, {'t': 'cm', 'o': 0, 'w': {'a': 100}}]
    ctx, pg, finger = await opened371(b, w, h, ui, 'on', steps, hubT, zoom, font, long); at = ' (%dx%d %s, Text size %d%%%s%s)' % (w, h, ui, zoom * 100, ', letters %s s late' % font if font else '', ', hubs %s' % (hubT,) if hubT[0] != 6 else '')
    if font: await pg.wait_for_function("document.fonts.check('700 16px \"IBM Plex Sans\"')", timeout=9000); await pg.wait_for_timeout(400)
    if every: await pg.evaluate("window.__all=1")
    n, bad, wide, k = await pg.evaluate(OUT371); check('371 Programs: the words of every block stay in their place' + at, n > 900 and not bad, [n, k, bad]); check('371 Programs: and no block is much wider than its words' + at, not wide, wide)
    check('371 Programs words: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug371_small(b):
    """346 to 370: with Text size Small the blocks were cut 10% too narrow, and words stood outside them (Large: 20% too wide)."""
    import asyncio
    await asyncio.gather(bug371_words(b, 360, 805, .9), bug371_words(b, 393, 873, .9, 'light'), bug371_words(b, 805, 360, .9))
async def t_bug371_small2(b):
    import asyncio
    await asyncio.gather(bug371_words(b, 310, 690, 1.2), bug371_words(b, 360, 805, 1.2, 'light'), bug371_words(b, 360, 805, .9, hubT=(30, 31, 30)), bug371_words(b, 360, 805, .9, hubT=(20, 6, 6)))
async def t_bug371_every(b):
    """every choice of every box on every block"""
    import asyncio
    await asyncio.gather(bug371_words(b, 360, 805, .9, every=True), bug371_words(b, 360, 805, 1, every=True))
async def t_bug371_late(b):
    """the blocks opened before their own letters had come: cut to other letters, and never again"""
    import asyncio
    await asyncio.gather(bug371_words(b, 360, 805, 1, font=2), bug371_words(b, 393, 873, .9, 'light', font=2))


async def b371_double(b, w, h, ui, anim, many):
    """the owner: "Tambah option, double tap untuk zoom & unzoom" """
    steps = [{'t': 'wait', 'd': i + 1} for i in range(12)] + [{'t': 'reset'}] if many else [{'t': 'tzero'}, {'t': 'wait', 'd': 1}]; steps = [s for s in steps if s['t'] != 'reset']
    ctx, pg, finger = await opened371(b, w, h, ui, anim, steps); at = ' (%dx%d %s, Animations %s, %s program)' % (w, h, ui, anim, 'long' if many else 'short'); p0 = await pg.evaluate("JSON.stringify(__t.C.seq)")
    S = "()=>{var w=__t.pge().ws;return [+w.scale.toFixed(3),Math.round(w.scrollX),Math.round(w.scrollY)]}"
    # everything in view, or as small as the editor goes
    ALL = "()=>{var a=document.querySelector('.pge-ws').getBoundingClientRect(),t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),p=innerWidth>innerHeight,w=__t.pge().ws;var r=w.getAllBlocks(false).map(b=>b.pathObject.svgPath.getBoundingClientRect()),in_=r.every(q=>q.left>=(p?t.right:a.left)-1&&q.top>=a.top-1&&q.right<=a.right+1&&q.bottom<=(p?a.bottom:t.top)+8);return in_||w.scale<=.401&&r.some(q=>q.top>=a.top-1&&q.top<a.top+40)}"
    x, y = await pg.evaluate("()=>{var t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),a=document.querySelector('.pge-ws').getBoundingClientRect();var f=document.querySelector('.pge > .pge-find:not([hidden])'),k=f&&!f.closest('.fd-bar')?f.getBoundingClientRect().left-14:1e9;return [Math.min(a.right-30,k),(innerWidth>innerHeight?a.bottom:t.top)-40]}")
    async def two(X, Y, gap=90): await tap371(pg, finger, X, Y); await pg.wait_for_timeout(gap); await tap371(pg, finger, X + 3, Y + 2); await pg.wait_for_timeout(450)
    s0 = await pg.evaluate(S); s0a = await pg.evaluate(ALL); await two(x, y); s1 = await pg.evaluate(S); a1 = await pg.evaluate(ALL)
    if many and not s0a: check('371 double tap shows the whole program' + at, a1 and s1[0] < s0[0], [s0, s1, a1])
    else: check('371 double tap zooms in on a program that is all there' + at, s1[0] > s0[0] * 1.3, [s0, s1])
    P = "([x,y])=>{var w=__t.pge().ws,r=w.getParentSvg().getBoundingClientRect(),m=w.getCanvas().getCTM().inverse();return [(x-r.left)*m.a+m.e,(y-r.top)*m.d+m.f]}"
    b0 = await pg.evaluate(P, [x, y]); await two(x, y); s2 = await pg.evaluate(S); b1 = await pg.evaluate(P, [x, y]); a2 = await pg.evaluate(ALL)
    if s2[0] > s1[0]: check('371 double tap again zooms in, and the left edge of the blocks stays in view' + at, await pg.evaluate("()=>{var a=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),q=__t.pge().ws.getTopBlocks()[0].pathObject.svgPath.getBoundingClientRect();return q.left>=(innerWidth>innerHeight?a.right:0)}")); check('371 double tap again zooms in where the finger is' + at, abs(b0[1] - b1[1]) < 8, [s1, s2, b0, b1])  # sideways a program that fits keeps its left edge in view
    else: check('371 double tap again shows the whole program' + at, a2, [s1, s2])
    if s2[0] > s1[0]: await two(x, y); s2 = await pg.evaluate(S); check('371 and out again' + at, await pg.evaluate(ALL), s2)
    # what must not zoom: slow taps, taps far apart, one tap, a drag, a pinch with a tap, the boxes of a block, the groups
    async def same(n, f):
        a = await pg.evaluate(S); await f(); await pg.wait_for_timeout(420); c = await pg.evaluate(S); check('371 no zoom: ' + n + at, a[0] == c[0], [a, c])
        await pg.evaluate("()=>{for(var i=0;i<3&&document.querySelector('.pk-ov');i++) mk6Back();var t=__t.pge().ws.getToolbox();t.clearSelection()}"); await pg.wait_for_timeout(380)
    await same('two slow taps', lambda: two(x, y, 420)); await same('one tap', lambda: tap371(pg, finger, x, y))
    async def far(): await tap371(pg, finger, x, y); await pg.wait_for_timeout(80); await tap371(pg, finger, x - 90, y)
    async def drag():
        await tap371(pg, finger, x, y); await finger('touchStart', x, y)
        for i in range(6): await finger('touchMove', x - i * 6, y - i * 6)
        await finger('touchEnd')
    async def box():
        q = await pg.evaluate("()=>{var f=__t.pge().ws.getAllBlocks(true).filter(b=>b.type==='p_wait')[0].getField('D').getSvgRoot().getBoundingClientRect();return [f.left+f.width/2,f.top+f.height/2]}"); t0 = await pg.evaluate("performance.now()"); await tap371(pg, finger, *q, ms=20)
        await pg.wait_for_function("!!document.querySelector('.pk-ov')", timeout=2000); t1 = await pg.evaluate("performance.now()"); check('371 a tap on a box still opens it at once' + at, t1 - t0 < 250, t1 - t0); await tap371(pg, finger, *q, ms=20)
    async def group(): q = await pg.evaluate("()=>{var r=document.querySelectorAll('.pge .blocklyToolboxCategory')[1].getBoundingClientRect();return [r.left+r.width/2,r.top+15]}"); await two(*q)
    for n, f in (('two taps far apart', far), ('a tap and a swipe', drag), ('two taps on a box', box), ('two taps on a group', group)): await same(n, f)
    check('371 double tap changes nothing in the program' + at, await pg.evaluate("JSON.stringify(__t.C.seq)") == p0); check('371 double tap: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b371_double(b):
    import asyncio
    await asyncio.gather(b371_double(b, 360, 805, 'dark', 'on', 1), b371_double(b, 393, 873, 'light', 'off', 0), b371_double(b, 805, 360, 'light', 'on', 1))
async def t_b371_double2(b):
    import asyncio
    await asyncio.gather(b371_double(b, 310, 690, 'light', 'off', 1), b371_double(b, 924, 413, 'dark', 'off', 0), b371_double(b, 413, 924, 'dark', 'on', 0))


FOL371 = "{t:'fol',c:0,a:0,p:60}"


async def t_b371_follow(b):
    """the owner: "Ya, terus berjalan": a program whose last block is "follows the phone" goes on until Stop. It ended at once, with 0.0 s on its card. Every other program ends as before."""
    ctx, pg, finger = await opened(b, 360, 805)
    await pg.evaluate("""()=>{var s=__t.store,p=JSON.parse(JSON.stringify(s.profiles.find(x=>x.id===s.active)));p.id='mtwo';p.name='Two';p.cfg.seq=[];s.profiles.push(p);window.__m1=s.active;window.__hid=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid});
      window.__x=0;window.__set=(a,more,subs)=>{__t.stopPlay(true);__t.C.seq=[{id:'a1',name:'Program 1',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:a}].concat(more||[])}}].concat(subs||[]);__t.save();__t.switchProfile(__t.store.active)};
      window.__tilt=()=>{clearInterval(window.__fi);window.__f0=performance.now();window.__fi=setInterval(()=>{if(!window.__quiet) onTilt(__t.S.play&&performance.now()-__t.S.play.start>150?-__x:0,0,0)},20)};__tilt();mk6Go('drive')}"""); await pg.wait_for_timeout(500)
    UP = "()=>{__hid=false;__quiet=false;document.dispatchEvent(new Event('visibilitychange'));__t.setEstop(false);if(__t.store.active!==__m1) __t.switchProfile(__m1);if(!__t.S.connected){document.getElementById('hubConn').click();onHubState('ready')}mk6Go('drive')}"
    NOW = "[!!__t.S.play,__t.rt.t[0]]"
    async def go(js): await pg.evaluate(UP); await pg.evaluate("__x=0;" + js); await pg.wait_for_timeout(600)
    async def press():
        q = await pg.evaluate("()=>{var e=document.querySelector('#quick .qa-t');e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return [r.right-30,r.top+r.height/2]}"); await tap371(pg, finger, *q)
    # his own program, with his own tap on Quick actions
    await go("__set([{t:'tzero'},%s])" % FOL371); card = await pg.evaluate("document.querySelector('#quick .qa-t small').textContent"); check('371 the card of such a program does not say 0.0 s', card == '3 blocksRepeats until stopped', card)
    await press(); await pg.wait_for_timeout(900); a = await pg.evaluate(NOW); await pg.evaluate("__x=20"); await pg.wait_for_timeout(500); r = await pg.evaluate(NOW); await pg.evaluate("__x=-20"); await pg.wait_for_timeout(500); l = await pg.evaluate(NOW); await pg.evaluate("__x=0"); await pg.wait_for_timeout(1500); z = await pg.evaluate(NOW)
    check('371 last block "follows the phone": it goes on, and the motor follows both ways and back to 0', a == [True, 0] and r[0] and l[0] and r[1] * l[1] < 0 and abs(r[1]) > 20 and z == [True, 0], [a, r, l, z])
    # every way a running program stops, and nothing starts again by itself
    bad = []
    ways = [('a finger on the card', None), ('the hub button', "__t.stopPlay(true)"), ('E-Stop', "__t.setEstop(true)"), ('losing the hub', "onHubState('lost')"), ('Bluetooth off', "onAppEvent('btoff')"), ('the app in the background', "__hid=true;document.dispatchEvent(new Event('visibilitychange'))"), ('changing the model', "__t.switchProfile('mtwo')")]
    for n, js in ways:
        await go("__set([%s])" % FOL371); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(350); await pg.evaluate("__x=20"); await pg.wait_for_timeout(500); r0 = await pg.evaluate(NOW)
        if js: await pg.evaluate("(()=>{" + js + "})()")
        else: await press()
        await pg.wait_for_timeout(120); r1 = await pg.evaluate(NOW); await pg.wait_for_timeout(450); r2 = await pg.evaluate("[!!__t.S.play,__t.rt.t[0],__t.rt.o[0]]")
        if not r0[0] or abs(r0[1]) < 20 or r1 != [False, 0] or r2 != [False, 0, 0]: bad.append([n, r0, r1, r2])
    check('371 every way to stop ends it at once, motor at 0', not bad, bad)
    r = await pg.evaluate("(()=>{__t.setEstop(true);__t.runSeq('a1');return !!__t.S.play})()"); check('371 it cannot start under E-Stop', r is False, r)
    await go("__set([%s])" % FOL371); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(350); await pg.evaluate("__x=20"); await pg.wait_for_timeout(400); await pg.evaluate("__quiet=true"); await pg.wait_for_timeout(1700); r = await pg.evaluate(NOW); check('371 the tilt reading is lost: it stops', r == [False, 0], r)
    # the play time limit runs out: the motors slow down and the hub is let go, also here
    await go("__set([%s])" % FOL371); await pg.evaluate("__t.runSeq('a1')"); await pg.wait_for_timeout(350); await pg.evaluate("__x=20"); await pg.wait_for_timeout(400); r0 = await pg.evaluate(NOW); await pg.evaluate("__t.store.prefs.playLim=.005"); await pg.wait_for_timeout(4600); r1 = await pg.evaluate("[!!__t.S.play,__t.rt.o[0],!!__t.S.connected]"); await pg.evaluate("__t.store.prefs.playLim=0"); check('371 the play time limit still stops it', r0[0] and abs(r0[1]) > 20 and r1 == [False, 0, False], [r0, r1])
    # the editor's Play and Stop
    await go("__set([%s])" % FOL371); await pg.evaluate("mk6Go('d-seq')"); await pg.wait_for_timeout(300); await pg.evaluate("document.getElementById('seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws"); await pg.wait_for_timeout(400); f = await pg.evaluate("[...document.querySelectorAll('.pge-ti,.pge-foot')].map(e=>e.textContent).join(' ')")
    async def key(): q = await pg.evaluate("()=>{var r=document.querySelector('.pge-run').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"); await tap371(pg, finger, *q); await pg.wait_for_timeout(1200)
    await key(); a = await pg.evaluate(NOW); await key(); z = await pg.evaluate(NOW); check('371 the editor: says that it runs until Stop, Play and Stop work', 'ntil you tap Stop' in f or 'Phone' in f, f); check('371 the editor: it goes on after Play and ends at Stop', a[0] is True and z == [False, 0], [a, z]); await pg.evaluate("mk6Back()")
    # the others: how long each runs, as in 370
    W = "{t:'wait',d:%s}"; sub = "{id:'b2',name:'In',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[%s]}]}}" % FOL371; bad = []
    for n, js, sec in (('then wait', "__set([%s,%s])" % (FOL371, W % .6), .6), ('keep last', "__set([%s,{t:'set',c:1,p:50}])" % FOL371, 0), ('stopped', "__set([%s,%s,{t:'stop',c:0}])" % (FOL371, W % .5), .5), ('end the program', "__set([%s,{t:'end'}])" % FOL371, 0), ('in another program', "__set([{t:'prog',id:'b2'}],null,[%s])" % sub, 0),
                       ('another row stops the motor', "__set([%s],[{x:0,y:300,h:1,s:[%s,{t:'stop',c:-1}]}])" % (FOL371, W % .5), .5), ('turned off', "__set([%s,%s])" % (W % .4, FOL371.replace("{t:", "{off:1,t:")), .4), ('keep only', "__set([{t:'set',c:0,p:50}])", 0)):
        await go(js); t = await pg.evaluate("()=>new Promise(r=>{var t0=performance.now();__t.runSeq('a1');var i=setInterval(()=>{var d=performance.now()-t0;if(!__t.S.play||d>3000){clearInterval(i);r([!!__t.S.play,d/1000,document.querySelector('#quick .qa-t small').textContent])}},10)})")
        if t[0] or not sec <= t[1] < sec + .7 or ('Repeats' in t[2] and 'row' not in n): bad.append([n, t])
    check('371 every other program ends as before', not bad, bad); check('371 follow: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 372 ----
# The owner's log said only "Script error.": the browser hides errors of scripts that come from files of their own, on the phone and here alike.
# So the errors below are made inside the app's own files, by breaking something they use, never inside the test's own code.
SEE372 = "()=>{mk6Go('h-diag');var b=document.getElementById('errBox');b.open=true}"
CARDS372 = "()=>[...document.querySelectorAll('#errCards .err-card')].map(c=>[c.querySelector('b').textContent,c.querySelector('.err-t > span').textContent])"
COPY372 = "()=>{window.__cp='';document.execCommand=function(){var a=document.activeElement;window.__cp=a&&a.value||'';return true};document.getElementById('errCopy').click();return window.__cp}"


async def cards372(pg): await pg.evaluate(SEE372); await pg.wait_for_timeout(1300); return await pg.evaluate(CARDS372), await pg.evaluate(COPY372)


MODEL372 = "Kereta merah Aiman"
BREAK372 = "([k,js])=>{var o=__t.C[k];__t.C[k]=null;var back=()=>{__t.C[k]=o};window.__stop=setTimeout(back,700);if(js) setTimeout(()=>{setTimeout(back,0);(0,eval)(js)},0)}"


async def t_bug372_says(b):
    """371 and before: the Error log said "Script error." and nothing else. Now: what broke, on which page, and in Copy errors the build and the place in the code."""
    ctx, pg, finger = await opened(b, 360, 805); await pg.evaluate(P371, ['dark', 'on', None])
    async def tap(sel, n=0):
        q = await pg.evaluate("([s,n])=>{var e=document.querySelectorAll(s)[n];e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", [sel, n]); await pg.wait_for_timeout(200); await tap371(pg, finger, *q); await pg.wait_for_timeout(500)
    async def go(v): await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(500)
    # each error happens inside the app's own file (or the block library's), started the way the phone starts it
    async def a_tap(): await go('h-diag'); await pg.evaluate("Object.defineProperty(navigator,'userAgent',{configurable:true,get:()=>null})"); await tap('#diagShare'); await pg.evaluate("delete navigator.userAgent")
    async def a_timer(): await go('home'); await pg.evaluate(BREAK372, ['ch', '']); await pg.wait_for_timeout(1000)
    async def a_hub(): await go('drive'); await pg.evaluate(BREAK372, ['hubs', "onHubEvent(0,'tip',0)"]); await pg.wait_for_timeout(900)
    async def a_choice(): await go('m-ch'); await pg.evaluate("__t.C.ch[0].name='Only one';window.o1='Only one';__t.save();__t.switchProfile(__t.store.active);mk6Go('m-ch')"); await pg.wait_for_timeout(500); await pg.evaluate(BREAK372, ['ch', "var e=[...document.querySelectorAll('input')].find(x=>x.value===o1);e.dispatchEvent(new Event('input',{bubbles:true}))"]); await pg.wait_for_timeout(900)
    async def a_block():
        await go('d-seq'); await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(500)
        await pg.evaluate("Blockly.getFocusManager().ensureManagerIsUnlocked=null"); await tap('.pge .blocklyToolboxCategory', 1); await pg.evaluate("delete Blockly.getFocusManager().ensureManagerIsUnlocked;mk6Back();mk6Back()")
    WANT = [('a tap', a_tap, 'Link diagnostics', 'A tap or swipe did not finish.', 'app.js'), ('a timer', a_timer, 'Home', 'A background step did not finish.', 'app.js'), ('a message of the hub', a_hub, 'Drive', 'A hub message was not handled.', 'app.js'),
            ('a typed name', a_choice, 'Channels & motors', 'A choice or typed text was not taken.', 'app.js'), ('the block editor', a_block, 'Block editor', 'A tap or swipe did not finish.', 'blockly.min.js')]
    for what, f, page, say, file in WANT:
        await pg.evaluate("document.getElementById('errClear').click()"); k = len(pg.errors); await f(); real = pg.errors[k:]; c, t = await cards372(pg)
        check('372 Error log, %s: the test did break something' % what, len(real) > 0, real[:2])
        m = [x for x in c if x[0] == page and x[1].startswith(say) and any(r[:60] in x[1] for r in real)]
        check('372 Error log, %s: the entry names the page, says what broke and what the error was' % what, bool(m) and not any('Script error' in x[1] for x in c), [c, real[:2]])
        check('372 Copy errors, %s: the build, the page and the place in the code' % what, all(x in t for x in ('MK6 Console build ', '\n    build ', ' \u00b7 page ', 'text 100%')) and any(' (%s:' % file in l for l in t.split('\n')), t[:700])
    await ctx.close()


async def t_bug372_private(b):
    """What he copies he sends to someone: no names, program, hub address, Wi-Fi or file may be in it, whatever an error quotes."""
    ctx, pg, _ = await opened(b, 393, 873); await pg.evaluate(P371, ['light', 'off', None])
    await pg.evaluate("""m=>{__t.store.profiles[0].name=m;__t.C.seq[0].name='hantar pizza';__t.C.ch[0].name='lengan';__t.C.board[0].lbl='Rumah nenek';__t.save();
      mk6Err('Save',new Error('Could not write model '+m+' with hantar pizza, lengan and Rumah nenek'));
      try{JSON.parse('{"name":"Rahsia saya",oops')}catch(e){mk6Err('Blocks',e)} mk6Err('Blocks','Unexpected token in "secret words here": bad');
      mk6Err('Bluetooth send',new Error('GATT 133 at F3:7F:0C:70:DB:EF over 192.168.49.182:8080'));mk6Err('backup',new Error('EACCES /storage/emulated/0/Download/Aiman punya.json: denied'));
      mk6Err('Camera',new Error('No answer from http://192.168.1.5/cam?key=abc nor azman@mail.example.com'))}""", MODEL372)
    c, t = await cards372(pg); a = json.dumps(c, ensure_ascii=False) + t; bad = [x for x in (MODEL372, 'Aiman', 'hantar', 'lengan', 'nenek', 'Rahsia', 'secret', 'F3:7F', '192.168', 'Download', 'key=abc', 'azman') if x in a]
    check('372 Error log and Copy errors hold no name, program text, address or file', not bad and len(c) == 6, [bad, t[:900]])
    check('372 the technical words stay readable', 'GATT 133' in t and 'EACCES' in t and 'Your last change was not saved.' in t, t[:900])
    check('372 no program or name in the saved log either', not await pg.evaluate("m=>new Promise(r=>setTimeout(()=>r((localStorage.getItem('mk6err')||'').indexOf(m)>=0),700))", MODEL372))
    # a log written by an older build: same words as then, and what is copied is cleaned too
    await pg.evaluate("m=>localStorage.setItem('mk6err',JSON.stringify([{t:'2026-12-28 12:56:03',w:'Script',m:'Script error.',n:1},{t:'2026-12-28 12:59:00',w:'Save',m:'bad '+m,n:20}]))", MODEL372)
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()"); c, t = await cards372(pg)
    check('372 entries of an older build are still shown', len(c) == 2 and c[1] == ['Script', 'Script error.'] and MODEL372 not in json.dumps(c) + t and 'build 371 or older' in t, [c, t]); check('372 private: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b372_same(b):
    """The app calls its touches and timers through a note-taker now; they must work exactly as the browser's own."""
    ctx, pg, _ = await opened(b, 360, 805, link=False)
    r = await pg.evaluate("""async()=>{var o={},n=0,f=function(){n++;o.self=this===d},d=document.createElement('div'),z=ms=>new Promise(r=>setTimeout(r,ms));document.body.appendChild(d);
      d.addEventListener('x1',f);d.addEventListener('x1',f);d.dispatchEvent(new Event('x1'));o.once=n;d.addEventListener('x1',f,true);d.removeEventListener('x1',f);d.dispatchEvent(new Event('x1'));o.capture=n;d.removeEventListener('x1',f,true);d.dispatchEvent(new Event('x1'));o.off=n;
      n=0;d.addEventListener('x2',f,{once:true});d.dispatchEvent(new Event('x2'));d.dispatchEvent(new Event('x2'));o.once2=n;n=0;var h={handleEvent(){n++}};d.addEventListener('x3',h);d.dispatchEvent(new Event('x3'));d.removeEventListener('x3',h);d.dispatchEvent(new Event('x3'));o.object=n;d.addEventListener('x4',null);
      var c=new AbortController();n=0;d.addEventListener('x5',f,{signal:c.signal});c.abort();d.dispatchEvent(new Event('x5'));o.signal=n;
      o.args=await new Promise(r=>setTimeout((a,b)=>r(a+b),1,'a','b'));var t=setTimeout(()=>{o.cleared=1},5);clearTimeout(t);var i=0,iv=setInterval(()=>{if(++i===3) clearInterval(iv)},5),q=requestAnimationFrame(()=>{o.raf=1});cancelAnimationFrame(q);await z(150);o.interval=i;o.frame=await new Promise(r=>requestAnimationFrame(t=>r(typeof t)));
      var ro=new ResizeObserver((e,x)=>{o.ro=e[0].target===d&&x===ro});ro.observe(d);var mo=new MutationObserver(e=>{o.mo=e.length});mo.observe(d,{childList:true});d.append('x');await z(100);o.is=ro instanceof ResizeObserver&&mo instanceof MutationObserver;ro.disconnect();
      window.removeEventListener('never',f);d.remove();return o}""")
    check('372 touches, timers and observers behave as the browser made them', r == {'self': True, 'once': 1, 'capture': 2, 'off': 2, 'once2': 1, 'object': 1, 'signal': 0, 'args': 'ab', 'interval': 3, 'frame': 'number', 'ro': True, 'mo': 1, 'is': True}, r)
    check('372 same: no page errors, nothing in the log', not pg.errors and not await pg.evaluate("mk6ErrText()"), [pg.errors[:3], await pg.evaluate("mk6ErrText()")]); await ctx.close()


async def t_b372_fits(b):
    """Every entry fits at each Text size, in both themes, down to 310 px with wide letters."""
    LONG = "FocusManager state changes cannot happen in a tree/node focus/blur callback. aVeryLongNameOfAFunctionWithoutAnySpaceThatCouldRunOutOfItsCard"
    for w, h, wide in ((360, 805, 0), (413, 924, 0), (393, 873, 0), (310, 690, 1)):
        ctx, pg, _ = await opened(b, w, h)
        await pg.evaluate("m=>{mk6Go('m-ch');mk6Err('Script',new Error(m),'click');mk6Go('drive');for(var i=0;i<130;i++) mk6Err('Blocks',new Error(m));mk6Err('Shared channel note',new Error(m));mk6Err('Script','Script error.')}", LONG); await pg.evaluate(SEE372); await pg.wait_for_timeout(1300)
        for ui in ('dark', 'light'):
            await pg.evaluate("ui=>{__t.store.prefs.ui=ui;__t.save();document.documentElement.setAttribute('data-ui',ui)}", ui)
            for z in (.9, 1, 1.2):
                r = await pg.evaluate("""([z,wide])=>{var o=[],s=document.getElementById('s372')||document.head.appendChild(Object.assign(document.createElement('style'),{id:'s372'}));s.textContent='.err-t{font-size:'+13*z+'px!important;'+(wide?'letter-spacing:.06em;':'')+'}.err-day{font-size:'+12*z+'px!important}';
                  document.querySelectorAll('#errCards .err-card').forEach(c=>{var q=c.getBoundingClientRect();c.querySelectorAll('b,span,small').forEach(e=>{[...e.getClientRects()].forEach(k=>{if(k.right>q.right-6||k.left<q.left+6||k.bottom>q.bottom||k.top<q.top) o.push([e.textContent.slice(0,30),Math.round(k.right-q.right)])})})});
                  return [document.querySelectorAll('#errCards .err-card').length,document.documentElement.scrollWidth<=innerWidth,o.slice(0,4)]}""", [z, wide])
                check('372 Error log fits (%dx%d, %s, Text size x%s)' % (w, h, ui, z), r == [4, True, []], r)
        check('372 fits: no page errors (%d)' % w, not pg.errors, pg.errors[:3]); await ctx.close()


# Azim's picks 1 to 4 for build 372: Record & replay on a narrow screen, the words of the tour, a search for blocks, one port changed everywhere.
S372 = "[{t:'light',c:5,p:100,d:1,e:0,m:1},{t:'set',c:1,p:60},{t:'run',c:0,p:60,d:2,e:0},{t:'wait',d:1},{t:'run',c:0,p:-60,d:2,e:0},{t:'rep',n:2,s:[{t:'run',c:0,p:40,d:1,e:0},{t:'run',c:0,p:-40,d:1,e:0}]},{t:'set',c:1,p:0},{t:'stop',c:-1}]"
NAMES372 = "['Left wheel','Right wheel','Arm','Scoop','Winch','Lights'].forEach((n,i)=>{__t.C.ch[i].name=n;__t.C.ch[i].kind=i===5?'light':'motor'});"
WS372 = "__t.pge().ws"
MID372 = "s=>{var e=typeof s==='string'?document.querySelector(s):s,r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"
# what the search button lies on: a block, the open list, a group, any other button; and whether a finger in its middle and at its corners finds it
FIND372 = """()=>{var b=document.querySelector('.pge-find');if(!b||b.hidden) return ['hidden'];var r=b.getBoundingClientRect(),o=[],on=q=>q.width&&q.right>r.left+1&&q.left<r.right-1&&q.bottom>r.top+1&&q.top<r.bottom-1;
  var ws=document.querySelector('.pge-ws').getBoundingClientRect(),ly=document.elementsFromPoint(r.left+r.width/2,r.top+r.height/2),inBar=ly.slice(0,6).some(e=>e.matches('.pge-top,.pge .blocklyToolbox')),inWs=!inBar&&r.top<ws.bottom&&r.bottom>ws.top;document.querySelectorAll('.pge .blocklyBlockCanvas .blocklyDraggable > .blocklyPath').forEach(e=>{if(inWs&&on(e.getBoundingClientRect())&&!e.closest('.blocklyFlyout')) o.push('block')});document.querySelectorAll('.pge .blocklyToolboxFlyout').forEach(e=>{var c=getComputedStyle(e);if(c.display!=='none'&&on(e.getBoundingClientRect())) o.push('open list')});
  document.querySelectorAll('.pge button,.pge .blocklyToolboxCategory,.pge input').forEach(e=>{if(e!==b&&getComputedStyle(e).visibility!=='hidden'&&on(e.getBoundingClientRect())) o.push(e.className)});
  [[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]].forEach(k=>{var t=document.elementFromPoint(r.left+r.width*k[0],r.top+r.height*k[1]);if(!t||t.closest('button')!==b) o.push('not hit '+k)});if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight) o.push('outside');[-17,17].forEach(d=>{var a=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2+d),c=document.elementFromPoint(r.left+r.width/2+d,r.top+r.height/2);if(!a||a.closest('button')!==b||!c||c.closest('button')!==b) o.push('small')});
  return o.concat(inBar?['bar']:['corner'])}"""


async def open372(b, w, h, ui='dark', anim='on', steps=S372, extra='', **k):
    ctx, pg, finger = await opened371(b, w, h, ui, anim, **k)
    await pg.evaluate("([ui,anim])=>{mk6Back();%s;%s;__t.C.seq[0].name='My program';__t.C.seq[0].pg={v:1,s:[{x:10,y:10,h:1,s:%s}]};__t.save();__t.switchProfile(__t.store.active);mk6Go('d-seq')}" % (NAMES372, extra or '0', steps), [ui, anim]); await pg.wait_for_timeout(300)
    await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(700); return ctx, pg, finger


async def press372(pg, finger, sel, ms=45, wait=450, dy=None):
    """a finger on the middle of what sel finds, or dy pixels from its lower edge"""
    q = await pg.evaluate("([s,dy])=>{var e=document.querySelector(s);if(!e) return null;var r=e.getBoundingClientRect();return [r.left+r.width/2,dy===null?r.top+r.height/2:r.bottom-dy]}", [sel, dy])
    if not q: return False
    await tap371(pg, finger, *q, ms=ms); await pg.wait_for_timeout(wait); return True


async def menu372(pg, finger, typ='p_start'):
    q = await pg.evaluate("t=>{var b=%s.getAllBlocks(true).find(b=>b.type===t),r=b.inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}" % WS372, typ); await tap371(pg, finger, *q, ms=900); await pg.wait_for_timeout(350)
    return await pg.evaluate("[...document.querySelectorAll('.blocklyMenuItem')].map(e=>[...e.querySelectorAll('.blocklyMenuItemContent')].map(x=>(x.firstChild.textContent||'')).join('').replace(/ (D|Delete)$/,'').trim()+(e.classList.contains('blocklyMenuItemDisabled')?' (off)':''))")


async def item372(pg, finger, text, dy=None):
    await pg.evaluate("t=>{document.querySelectorAll('.t372').forEach(e=>e.classList.remove('t372'));[...document.querySelectorAll('.blocklyMenuItem,.pk-ov:last-child .pk-it')].find(e=>e.textContent.indexOf(t)>=0).classList.add('t372')}", text); await pg.evaluate("document.querySelector('.t372').scrollIntoView({block:'nearest'})"); await press372(pg, finger, '.t372', dy=dy)


async def t_b372_find(b):
    """Search blocks: every kind the groups offer, and a tap on + puts it where the group's own list would."""
    for w, h, ui, anim in ((360, 805, 'dark', 'on'), (393, 873, 'light', 'off')):
        ctx, pg, finger = await open372(b, w, h, ui, anim); at = ' (%dx%d, %s, Animations %s)' % (w, h, ui, anim)
        # an own block with a number box and a yes-or-no box, a variable and a list, so that every group is full
        await pg.evaluate("localStorage.removeItem('mk6pgUsed')"); await pg.evaluate("window.__n=()=>%s.getAllBlocks(false).length" % WS372)
        types = await pg.evaluate("()=>{var ws=%s,o={};ws.options.languageTree.contents.forEach(c=>(c.custom?ws.getToolboxCategoryCallback(c.custom)(ws):c.contents).forEach(j=>{if(j.kind==='block') o[j.type]=1}));return Object.keys(o)}" % WS372)
        check('372 search: the button is there and lies on nothing' + at, (await pg.evaluate(FIND372)) in (['corner'], ['bar']), await pg.evaluate(FIND372))
        await press372(pg, finger, '.pge-find'); r = await pg.evaluate("[...document.querySelectorAll('.fd-i')].map(e=>[e.querySelector('b').textContent,e.querySelector('small').textContent,e.disabled])")
        names = [x[0] for x in r]; dup = [n for n in set(names) if names.count(n) > 1]
        check('372 search: every entry has a name of its own and says what it does' + at, len(r) >= 98 and not dup and all(x[0] and x[1] and 'undefined' not in x[0] + x[1] and '\u201c\u201d' not in x[1] and '_' not in x[0] for x in r), [len(r), dup, r[:3]])
        # every kind of the lists: each entry is added once and leaves the kind the list has
        await press372(pg, finger, '.fd-sh .win-x'); got = {}; n = len(r); await pg.evaluate("window.__add=i=>{document.querySelector('.pge-find').click();var e=document.querySelectorAll('.fd-i:not([disabled])')[i];return e?(e.querySelector('b').textContent):''}")
        got = await pg.evaluate("""async()=>{var ws=__t.pge().ws,o={},z=ms=>new Promise(r=>setTimeout(r,ms)),bad=[];document.querySelector('.pge-find').click();var L=[...document.querySelectorAll('.fd-i')].map(e=>[+e.dataset.i,e.disabled,e.querySelector('b').textContent]);document.querySelector('.fd-sh .win-x').click();
          for(var [i,off,name] of L){if(name==='define your block') continue;document.querySelector('.pge-find').click();var e=[...document.querySelectorAll('.fd-i')].filter(x=>+x.dataset.i===i).pop(),k=ws.getAllBlocks(false).length,ids=new Set(ws.getAllBlocks(false).map(b=>b.id));if(off){o['off:'+name]=1;document.querySelector('.fd-sh .win-x').click();continue}
            e.click();var nw=ws.getAllBlocks(false).filter(b=>!ids.has(b.id));if(!nw.length) bad.push(name);nw.slice(0,1).forEach(b=>{o[b.type]=1});await z(30);ws.undo(false);await z(30);var left=ws.getAllBlocks(false).length;if(left!==k) bad.push('undo '+name+' '+k+' '+left);while(ws.getAllBlocks(false).length>k&&ws.getUndoStack().length) ws.undo(false)}return [Object.keys(o),bad]}""")
        off = [x for x in got[0] if x.startswith('off:')]; miss = [t for t in types if t not in got[0]]
        check('372 search: every kind of the groups can be added, and one Undo takes it away' + at, len(miss) <= len(off) and not got[1], [len(types), 'missing', miss, off, got[1][:6]])
        # with a finger: type, tap a row, and at its lowest edge
        await pg.evaluate("localStorage.removeItem('mk6pgUsed')"); await press372(pg, finger, '.pge-find'); await press372(pg, finger, '.fd-sh input'); await pg.keyboard.type('wait'); await pg.wait_for_timeout(250)
        r = await pg.evaluate("[...document.querySelectorAll('.fd-i')].map(e=>e.querySelector('b').textContent)"); check('372 search: \u201cwait\u201d gives wait first, then the others that wait' + at, r[0] == 'wait' and all(x in r for x in ('random wait', 'wait for tap', 'until', 'until, or after a time')) and len(r) < 25, r)
        tops = await pg.evaluate("[__n(),%s.getTopBlocks(false).length]" % WS372); await press372(pg, finger, '.fd-i', dy=3); r = await pg.evaluate("[__n(),%s.getTopBlocks(false).length,!!document.querySelector('.pk-ov'),%s.getFlyout().isVisible()]" % (WS372, WS372))
        check('372 search: a finger on a row, at its lowest edge, adds that one block to the program and touches nothing under the sheet' + at, r == [tops[0] + 1, tops[1], False, False], [tops, r])
        await pg.evaluate("%s.undo(false)" % WS372); await pg.wait_for_timeout(100); check('372 search: one Undo takes the block away again' + at, await pg.evaluate("__n()") == tops[0])
        await press372(pg, finger, '.pge-find'); r = await pg.evaluate("[[...document.querySelectorAll('.fd-sh .pk-gh')].map(e=>e.textContent),document.querySelector('.fd-i b').textContent]"); check('372 search: what he used last stands on top' + at, r == [['Used last', 'All blocks'], 'wait'], r)
        await pg.locator('.fd-sh input').fill('zzz'); await pg.wait_for_timeout(200); r = await pg.evaluate("[document.querySelectorAll('.fd-i').length,document.querySelector('.fd-no').textContent]"); check('372 search: nothing found says so' + at, r[0] == 0 and 'zzz' in r[1], r)
        await pg.locator('.fd-sh input').fill('<b>'); await pg.wait_for_timeout(100); check('372 search: what he types is only text' + at, await pg.evaluate("document.querySelector('.fd-no b')===null"))
        await pg.locator('.fd-sh input').fill('hub light'); await pg.wait_for_timeout(200); k = await pg.evaluate("__n()"); r = await pg.evaluate("[document.querySelector('.fd-i').disabled,document.querySelector('.fd-i small').textContent]"); await press372(pg, finger, '.fd-i')
        check('372 search: a block this model cannot use says why and is not added' + at, r == [True, 'Needs a LEGO hub'] and await pg.evaluate("__n()") == k and await pg.evaluate("!!document.querySelector('.fd-sh')"), r)
        # just above the sheet: it closes, and nothing under the finger is pressed
        q = await pg.evaluate("(()=>{var r=document.querySelector('.fd-sh').getBoundingClientRect();return [innerWidth/2,r.top-4]})()"); await tap371(pg, finger, *q); await pg.wait_for_timeout(400); r = await pg.evaluate("[!!document.querySelector('.pk-ov'),__n(),!!document.querySelector('.blocklyMenu')]"); check('372 search: a finger beside the sheet only closes it' + at, r == [False, k, False], r)
        await press372(pg, finger, '.pge-find'); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(300); r = await pg.evaluate("[!!document.querySelector('.fd-sh'),!!__t.pge().el]"); check('372 search: Back closes the search, not the editor' + at, r == [False, True], r)
        await press372(pg, finger, '.pge-find'); await pg.locator('.fd-sh input').fill('define'); await pg.wait_for_timeout(200); await press372(pg, finger, '.fd-i'); r = await pg.evaluate("(document.querySelector('.pk-ov h3')||{}).textContent"); check('372 search: define your block opens its page' + at, r == 'Make a block', r); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(300)
        check('372 search: no page errors, nothing in the Error log' + at, not pg.errors and not await pg.evaluate("mk6ErrText()"), [pg.errors[:3], (await pg.evaluate("mk6ErrText()"))[:300]]); await ctx.close()


async def t_b372_button(b):
    """The search button never lies on a block, the open list of a group or another button, wherever the program is moved."""
    for w, h, ui in ((360, 805, 'dark'), (413, 924, 'light'), (310, 690, 'dark'), (805, 360, 'dark'), (873, 393, 'light'), (690, 310, 'light')):
        ctx, pg, finger = await open372(b, w, h, ui); at = ' (%dx%d)' % (w, h); bad = []; seen = set()
        if w == 310: await pg.add_style_tag(content='.pge *{letter-spacing:.03em}')
        async def look(what):
            await pg.wait_for_timeout(420); r = await pg.evaluate(FIND372); seen.add(r[-1])
            if len(r) != 1 or r[0] == 'hidden': bad.append([what, r])
        await look('open')
        for y in (0, -60, -130, -210, -300, 80, 170, 260): await pg.evaluate("y=>%s.scroll(4,y)" % WS372, y); await look('moved %d' % y)
        for x in (60, 120, 200, 320): await pg.evaluate("x=>%s.scroll(x,120)" % WS372, x); await look('sideways %d' % x)
        await pg.evaluate("%s.scroll(4,4)" % WS372)
        for n in (0, 1, 3): q = await pg.evaluate("n=>{var r=document.querySelectorAll('.pge .blocklyToolboxCategory')[n].getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(20,r.height/2)]}", n); await tap371(pg, finger, *q); await look('group %d open' % n)
        await pg.evaluate("%s.hideChaff();%s.getToolbox().clearSelection()" % (WS372, WS372)); await look('group closed')
        await pg.evaluate("%s.clear()" % WS372); await look('empty'); k = seen.copy()
        check('372 search button: in the bar, on nothing, wherever the blocks and the lists are (373: one place)' + at, not bad and k == {'bar'}, [bad[:5], sorted(k)])
        await pg.evaluate("%s.undo(false)" % WS372); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.wait_for_timeout(600); r = [await pg.evaluate("document.querySelector('.pge-find').hidden"), await pg.evaluate("!!__t.S.play")]; await pg.evaluate("document.querySelector('.pge-run').click()"); await look('after Stop')
        check('372 search button: away while the program runs, back after Stop' + at, r == [True, True] and not bad, [r, bad[-1:]])
        await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(500); await look('turned'); await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(500); await look('turned back')
        check('372 search button: still right after the phone was turned' + at, not bad, bad[-2:]); check('372 search button: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


PORTS372 = "()=>{var o={};%s.getAllBlocks(false).forEach(b=>{['C','J'].forEach(n=>{var v=b.getFieldValue(n);if(v) (o[b.type]=o[b.type]||[]).push(v)})});return JSON.stringify(o)}" % WS372


async def t_b372_ports(b):
    """Hold “when tapped” > Change ports: one port, a trade of two, a drive block, a sensor; one Undo puts it all back."""
    for w, h, ui, anim in ((360, 805, 'dark', 'on'), (393, 873, 'light', 'off'), (805, 360, 'dark', 'off')):
        ctx, pg, finger = await open372(b, w, h, ui, anim); at = ' (%dx%d, %s)' % (w, h, ui)
        async def pick(row, text): await press372(pg, finger, '.cp-r:nth-child(%d) .cp-b' % row); await item372(pg, finger, text)
        async def rows(): return await pg.evaluate("[...document.querySelectorAll('.cp-r')].map(e=>[...e.querySelectorAll('b,small,.cp-b span')].map(x=>x.textContent))")
        m = await menu372(pg, finger); check('372 ports: the menu of “when tapped” has Change ports first, and the old rows after it' + at, m[0] == 'Change ports' and m[1:] == ['Run step by step', 'Duplicate', 'Delete Block', 'Info'], m)
        await item372(pg, finger, 'Change ports', dy=3); r = await rows(); check('372 ports: every port of the program with its number of blocks' + at, r == [['A1 Left wheel', '4 blocks', 'A1 stays'], ['B1 Right wheel', '2 blocks', 'B1 stays'], ['F1 Lights', '1 block', 'F1 stays']], r)
        check('372 ports: nothing to change yet, so the button rests' + at, await pg.evaluate("document.querySelector('.cp-sh .pgn-ok').disabled"))
        was = await pg.evaluate(PORTS372); await pick(1, 'C1'); r = [(await rows())[0][2], await pg.evaluate("document.querySelector('.cp-sh .pgn-ok').textContent"), await pg.evaluate("getComputedStyle(document.querySelector('.cp-sh .pgn-ok')).backgroundImage.indexOf('gradient')>0")]; check('372 ports: the new port and how many blocks change' + at, r == ['C1 Arm', 'Change 4 blocks', True], r)
        await press372(pg, finger, '.cp-sh .pgn-ok', dy=3); now = json.loads(await pg.evaluate(PORTS372)); r = await pg.evaluate("[!!document.querySelector('.pk-ov'),document.body.innerText.indexOf('A1 Left wheel changed to C1 Arm in 4 blocks. Undo puts it back.')>=0,%s.getFlyout().isVisible()]" % WS372)
        check('372 ports: all four blocks, also those inside repeat, now use C1; the others stay' + at, now['p_run'] == ['2'] * 4 and now['p_set'] == ['1', '1'] and now['p_light'] == ['5'] and r == [False, True, False], [now, r])
        await pg.evaluate("%s.undo(false)" % WS372); await pg.wait_for_timeout(150); check('372 ports: one Undo puts all of them back' + at, await pg.evaluate(PORTS372) == was, await pg.evaluate(PORTS372)); await pg.evaluate("%s.undo(true)" % WS372); await pg.wait_for_timeout(150); check('372 ports: Redo changes them again' + at, json.loads(await pg.evaluate(PORTS372))['p_run'] == ['2'] * 4); await pg.evaluate("%s.undo(false)" % WS372)
        await menu372(pg, finger); await item372(pg, finger, 'Change ports'); await pick(1, 'B1'); await pick(2, 'A1'); await press372(pg, finger, '.cp-sh .pgn-ok'); now = json.loads(await pg.evaluate(PORTS372)); check('372 ports: two ports trade places' + at, now['p_run'] == ['1'] * 4 and now['p_set'] == ['0', '0'], now)
        await pg.wait_for_timeout(700); s = json.dumps(await pg.evaluate("__t.C.seq[0].pg.s[0].s")); check('372 ports: the change is saved in the program' + at, s.count('"c": 1') == 4, s[:300]); await ctx.close()
        # a drive block needs two different ports; a sensor on the same letter is a row of its own
        ctx, pg, finger = await open372(b, w, h, ui, anim, steps="[{t:'drive',j:[[0,0],[1,0]],m:0,p:60,d:1},{t:'run',c:0,p:60,d:1,e:0},{t:'if',q:{k:'dist',c:0,v:10},s:[{t:'run',c:1,p:50,d:1,e:0}]}]", hubT=(4, 6, 6)); r = await pg.evaluate(PORTS372); m = await menu372(pg, finger)
        if 'Change ports' in m:
            await item372(pg, finger, 'Change ports'); r = await rows(); was = await pg.evaluate(PORTS372); await pick(1, r[1][0][:2]); await press372(pg, finger, '.cp-sh .pgn-ok'); e = await pg.evaluate("[document.querySelector('.cp-sh .qs-e').textContent,!!document.querySelector('.cp-sh')]")
            check('372 ports: a drive block never gets one port for both motors; it says so' + at, 'Pick two different ports' in e[0] and e[1] and await pg.evaluate(PORTS372) == was, [r, e]); check('372 ports: a sensor has a row of its own' + at, [x[0] for x in r].count(r[0][0][:2] + ' sensor') == 1, r)
        else: check('372 ports: Change ports is offered with a drive block' + at, False, [m, r])
        check('372 ports: no page errors, nothing in the Error log' + at, not pg.errors and not await pg.evaluate("mk6ErrText()"), [pg.errors[:3], (await pg.evaluate("mk6ErrText()"))[:300]]); await ctx.close()
    ctx, pg, finger = await open372(b, 360, 805, steps="[{t:'wait',d:1}]"); m = await menu372(pg, finger); check('372 ports: in a program without ports the row rests', m == ['Change ports (off)', 'Run step by step', 'Duplicate', 'Delete Block', 'Info'], m); await ctx.close()


async def t_b372_sheets(b):
    """Both sheets fit on every size, in both themes, at each Text size, upright and sideways."""
    OUT = """sel=>{var s=document.querySelector(sel).getBoundingClientRect(),o=[];if(s.left<-1||s.right>innerWidth+1||s.top<0||s.bottom>innerHeight+1) o.push('sheet outside');
      document.querySelectorAll(sel+' h3,'+sel+' p,'+sel+' b,'+sel+' small,'+sel+' em,'+sel+' button,'+sel+' .cp-b span,'+sel+' input').forEach(e=>{var r=e.getBoundingClientRect();if(!r.width) return;if(r.left<s.left+4||r.right>s.right-4) o.push('past the side '+e.textContent.slice(0,30));if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&e.tagName!=='INPUT') o.push('cut '+e.textContent.slice(0,30))});
      document.querySelectorAll(sel+' .fd-i,'+sel+' .cp-r').forEach(e=>{var b=[...e.querySelectorAll('b,small')].flatMap(x=>[...x.getClientRects()]),k=e.querySelector('em,.cp-b');if(k&&b.some(x=>x.right>k.getBoundingClientRect().left+1)) o.push('words on the button: '+e.textContent.slice(0,40));if(b.some(x=>x.bottom>e.getBoundingClientRect().bottom+1)) o.push('low '+e.textContent.slice(0,40))});
      document.querySelectorAll(sel+' button').forEach(e=>{var r=e.getBoundingClientRect();if(r.height<40) o.push('too small '+e.textContent.slice(0,20))});return [...new Set(o)].slice(0,5)}"""
    for w, h, wide in ((360, 805, 0), (413, 924, 0), (393, 873, 0), (300, 640, 1), (320, 690, 1), (805, 360, 0), (924, 413, 0), (640, 300, 1)):
        ctx, pg, finger = await open372(b, w, h, anim='off', extra="__t.C.ch[0].name='Kiri depan panjang'"); bad = []
        for ui in ('dark', 'light'):
            await pg.evaluate("ui=>{__t.store.prefs.ui=ui;document.documentElement.setAttribute('data-ui',ui)}", ui)
            for z in (.9, 1, 1.2):
                await pg.evaluate("([z,wide])=>{var s=document.getElementById('s372')||document.head.appendChild(Object.assign(document.createElement('style'),{id:'s372'}));s.textContent='.fd-sh b{font-size:'+15*z+'px!important}.fd-sh small,.cp-sh small{font-size:'+12*z+'px!important}.cp-sh b,.cp-b span{font-size:'+14*z+'px!important}'+(wide?'.pk-sh *{letter-spacing:.05em}':'')}", [z, wide])
                await pg.evaluate("document.querySelector('.pge-find').click()"); await pg.wait_for_timeout(150); r = await pg.evaluate(OUT, '.fd-sh')
                if r: bad.append(['search', ui, z, r])
                await pg.evaluate("document.querySelector('.fd-sh .win-x').click()"); await pg.evaluate("Blockly.ContextMenuRegistry.registry.getItem('pgc').callback({block:%s.getAllBlocks(true).find(b=>b.type==='p_start')})" % WS372); await pg.wait_for_timeout(150); r = await pg.evaluate(OUT, '.cp-sh')
                if r: bad.append(['ports', ui, z, r])
                await pg.evaluate("document.querySelector('.cp-sh .win-x').click()")
        check('372 search and ports: everything fits (%dx%d)' % (w, h), not bad, bad[:4]); check('372 sheets: no page errors (%d)' % w, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug372_record(b):
    """371: on a very narrow screen the four round buttons of Record & replay ran out of their card. His OPPO and Redmi keep the size they had."""
    for w, h in ((300, 640), (310, 690), (320, 690), (345, 740), (360, 805), (393, 873), (413, 924)):
        for ui, anim in (('dark', 'on'), ('light', 'off')):
            ctx, pg, finger = await opened(b, w, h, link=False)
            if w < 330: await pg.add_style_tag(content='body *{letter-spacing:.04em!important}')
            await pg.evaluate("([ui,anim])=>{__t.store.prefs.ui=ui;__t.store.prefs.anim=anim;__t.C.rec=[{id:'r1',name:'Take 1',btn:false,frames:[[0,0,40],[1000,0,60],[3000,0,0]],dur:3000}];__t.save();__t.switchProfile(__t.store.active);mk6Go('d-rec')}", [ui, anim]); await pg.wait_for_timeout(900)
            r = await pg.evaluate("""()=>{var d=document.getElementById('recDeck').getBoundingClientRect(),t=document.querySelector('.rp-tr').getBoundingClientRect(),o=[],z=[];document.querySelectorAll('.rp-tr .rp-b').forEach(e=>{var q=e.getBoundingClientRect();z.push(Math.round(q.width));if(q.left<t.left||q.right>t.right||t.left<d.left+6||t.right>d.right-6) o.push('outside '+[q.left,q.right,t.left,t.right,d.left,d.right].map(Math.round));
              if(e.disabled) return;[-2,q.width/2,q.width+2].forEach(x=>{if(innerWidth>345&&(x<0||x>q.width)) return;var k=document.elementFromPoint(q.left+x,q.top+q.height/2);if(!k||k.closest('.rp-b')!==e) o.push('a finger misses '+(e.id||e.className)+' '+x+' '+(k&&(k.id||k.className||k.tagName)))})});return [o,z,document.documentElement.scrollWidth<=innerWidth]}""")
            want = [42] if w <= 345 else None
            check('372 Record & replay: the buttons stay in their card and a finger finds each (%dx%d, %s)' % (w, h, ui), not r[0] and r[2] and (sorted(set(r[1])) == want if want else min(r[1]) >= 46), r); check('372 record: no page errors (%d)' % w, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug372_tour(b):
    """371: the guided tour named things of Hub tools that are no longer there."""
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("mk6Go('settings');document.getElementById('sTour').click()"); await pg.wait_for_timeout(400); t = ''
    for _ in range(12):
        s = await pg.evaluate("(document.getElementById('guide')||{}).innerText||''")
        if 'Hub tools (' in s: t = s; break
        if not await pg.evaluate("(()=>{var b=document.getElementById('gNext');if(b) b.click();return !!b})()"): break
        await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{var g=document.querySelector('#guide .co-c,#guide > div:not(.co-hole)');var q=g&&g.getBoundingClientRect();return q?[q.left>=0,q.right<=innerWidth,q.bottom<=innerHeight]:null})()"); await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();mk6Go('hubs')"); await pg.wait_for_timeout(400)
    inside = t[t.find('Hub tools (') + 11:].split(')')[0] if t else ''; have = (await pg.evaluate("(document.querySelector('#scrHubs,[data-s=hubs]')||document.body).innerText")).lower()
    check('372 tour: the words about Hub tools name what is there', inside == 'wiring, tests, link diagnostics, hubs and names', [t[:300], have[:300]]); check('372 tour: the card stays inside the screen', r and all(r), r); check('372 tour: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 373 ----
async def t_bug373_place(b):
    """372: the search button jumped from the corner of the canvas to the bar when a list opened or a block came near. "Cari tempat yg paling sesuai untuk butang, sekarang ia berubah tempat" """
    AT = "()=>{var e=document.querySelector('.pge-find');if(!e||e.hidden||getComputedStyle(e).visibility==='hidden') return null;var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)}"
    for w, h, ui, anim in ((360, 805, 'dark', 'on'), (393, 873, 'light', 'off'), (413, 924, 'dark', 'off'), (300, 640, 'light', 'on'), (805, 360, 'dark', 'on'), (924, 413, 'light', 'off'), (640, 300, 'dark', 'off')):
        ctx, pg, finger = await open372(b, w, h, ui, anim); at = ' (%dx%d, %s)' % (w, h, ui); seen = {}
        if w == 300: await pg.add_style_tag(content='.pge *{letter-spacing:.04em}')
        async def see(what, ms=450): await pg.wait_for_timeout(ms); seen[what] = await pg.evaluate(AT)
        await see('open')
        for n in (0, 1, 3): q = await pg.evaluate("n=>{var r=document.querySelectorAll('.pge .blocklyToolboxCategory')[n].getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(20,r.height/2)]}", n); await tap371(pg, finger, *q); await see('list %d open' % n)
        await pg.evaluate("%s.hideChaff();%s.getToolbox().clearSelection()" % (WS372, WS372)); await see('list closed')
        for x, y in ((4, 80), (200, 170), (320, -210)): await pg.evaluate("([x,y])=>%s.scroll(x,y)" % WS372, [x, y]); await see('blocks at %d,%d' % (x, y))
        await pg.evaluate("%s.scroll(4,4)" % WS372); q = await pg.evaluate("()=>{var r=%s.getAllBlocks(true)[3].inputList[0].fieldRow[0].getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}" % WS372)
        await finger('touchStart', *q)
        for i in range(1, 9): await finger('touchMove', q[0] + i * 8, q[1] + i * 5); await pg.wait_for_timeout(16)
        await see('a block in the hand', 200); await finger('touchEnd'); await see('dropped'); await pg.evaluate("%s.clear()" % WS372); await see('empty')
        await pg.evaluate("%s.undo(false)" % WS372); await see('full again'); await press372(pg, finger, '.pge-find'); await press372(pg, finger, '.fd-sh .win-x'); await see('after the search')
        await pg.evaluate("document.querySelector('.pge-run').click()"); await pg.wait_for_timeout(500); await pg.evaluate("document.querySelector('.pge-run').click()"); await see('after Stop')
        check('373 the search button keeps its one place' + at, seen['open'] and all(v == seen['open'] for k, v in seen.items() if k != 'a block in the hand') and seen['a block in the hand'] in (seen['open'], None), seen)  # build 375: upright its place is part of the bin while a block is in the hand; check('373 place: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 374: Azim picked 1, 2, 3 of the sketches mk6-cadangan-374 ("1236"): the camera behind the controls, a slider for a program's variable, the Distance widget ----
WHITE374 = b'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#fff"/></svg>'
CAM374 = "http://192.168.49.182:8080/video"
CB374 = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'tank', 'vh': 'tank', 'w': 1, 'lbl': 'Rover', 'g': [0, 0, 14, 24]}, {'k': 'cam', 'c': 0, 'd': 2, 'w': 2, 'src': 'wifi', 'url': CAM374, 'bg': 1, 'g': [14, 0, 20, 24]}, {'k': 'f', 'c': 2, 'w': 1, 'lbl': 'Arm', 'g': [34, 0, 14, 12]}, {'k': 'e', 'w': 1, 'g': [34, 12, 14, 12]}]
LEGO374 = "window.__hi=[{lego:1,bat:80,rssi:-60,dev:[39,39,0,37],spd:[0,0,0,0],pos:[10,20,null,null],stall:[0,0,0,0],btn:0,tilt:[2,1],tip:0,sen:[null,null,null,[3,-1]]}];MK6Bridge.hubInfo=()=>JSON.stringify(__hi);MK6Bridge.hallConfig=()=>{};"
DB374 = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'tank', 'vh': 'tank', 'w': 1, 'lbl': 'Wheels', 'hold': True, 'g': [0, 0, 14, 24]}, {'k': 'di', 'w': 1, 'sf': 15, 'st': 5, 'bz': 1, 'g': [14, 0, 14, 24]}, {'k': 's', 'c': 2, 'w': 1, 'hold': True, 'g': [28, 0, 20, 6]}, {'k': 'e', 'w': 1, 'g': [34, 12, 14, 12]}]
PV374 = "{v:1,va:['speed'],s:[{x:10,y:10,h:1,s:[{t:'var',n:'speed',w:{a:'60'}},{t:'for',s:[{t:'vset',c:0,w:{a:{k:'var',n:'speed'}}},{t:'wait',d:.1}]}]}]}"
SB374 = [{'k': 'pg', 'q': 'pA', 'w': 1, 'g': [0, 0, 12, 24]}, {'k': 's', 'c': 2, 'w': 1, 'hold': True, 'g': [12, 6, 20, 6]}]
SIZES374 = ((360, 805, 'dark', 'on'), (393, 873, 'light', 'off'), (413, 924, 'dark', 'off'), (310, 690, 'light', 'on'), (805, 360, 'light', 'on'), (924, 413, 'dark', 'off'))
OUT374 = """sel=>{var o=[];document.querySelectorAll(sel).forEach(w=>{var q=w.getBoundingClientRect();w.querySelectorAll('.bdw-h>span,b,small,em,button,.bdhz').forEach(e=>{var r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).visibility==='hidden') return;
  if(r.left<q.left-1||r.right>q.right+1||r.top<q.top-1||r.bottom>q.bottom+1) o.push('outside: '+e.className+' '+e.textContent.slice(0,20));if(e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!=='inline') o.push('cut: '+e.textContent.slice(0,20))});
  if(q.left<-1||q.right>innerWidth+1) o.push('past the screen')});return o.slice(0,5)}"""


async def open374(b, w, h, board, ui='dark', anim='on', hubT=(6, 6, 6), before='0', link=True):
    ctx, pg, finger = await opened(b, w, h, board=board, hubT=hubT, link=False)
    await pg.route('**/*:8080/**', lambda r: r.fulfill(status=200, content_type='image/svg+xml', body=WHITE374) if not getattr(pg, 'dead', 0) else r.abort())
    if w < 330: await pg.add_style_tag(content='body *{letter-spacing:.04em!important}')
    await pg.evaluate("([ui,anim])=>{%s;__t.store.prefs.ui=ui;__t.store.prefs.anim=anim;__t.C.hubs=[0,-1,-1];__t.save();__t.switchProfile(__t.store.active)}" % before, [ui, anim])
    if link: await pg.evaluate("mk6Go('home');var c=document.getElementById('hubConn');c&&c.click();onHubState('ready')")
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1300); return ctx, pg, finger


async def pull374(pg, finger, sel, dx, dy, up=True, hold=250):
    """a finger on the middle of sel, dragged by dx, dy in small steps"""
    q = await pg.evaluate(MID372, sel); await finger('touchStart', *q)
    for i in range(1, 7): await finger('touchMove', q[0] + dx * i / 6, q[1] + dy * i / 6); await pg.wait_for_timeout(16)
    await pg.wait_for_timeout(hold)
    if up: await finger('touchEnd')


async def clean374(pg, ctx, name, at):
    check('374 %s: no page errors, nothing in the Error log' % name + at, not pg.errors and not await pg.evaluate("mk6ErrText()"), [pg.errors[:3], (await pg.evaluate("mk6ErrText()"))[:300]]); await ctx.close()


async def camera374(b, sizes):
    """The picture lies behind every widget and the controls work as before; a camera that drops leaves the board and the hub alone."""
    LIVE = "()=>{var g=document.getElementById('boardGrid'),c=g.querySelector('.cam-bg');if(!c) return null;var a=g.getBoundingClientRect(),r=c.getBoundingClientRect(),w=[...g.querySelectorAll(':scope>.bdw')].filter(e=>!e.matches('.camw,.v2-es')).map(e=>getComputedStyle(e).backgroundColor);return [document.documentElement.classList.contains('cam-behind'),getComputedStyle(c).visibility,Math.abs(a.width-r.width)<2&&Math.abs(a.height-r.height)<2,w]}"
    PILL = "()=>{var p=document.querySelector('.cbg-p');if(!p||p.hidden||!p.getClientRects().length) return null;var r=p.getBoundingClientRect(),g=document.getElementById('boardGrid').getBoundingClientRect();return [p.textContent,Math.abs(r.left+r.width/2-g.left-g.width/2)<2,Math.round(r.top-g.top)]}"
    for w, h, ui, anim in sizes:
        at = ' (%dx%d, %s)' % (w, h, ui); side = w > h; ctx, pg, finger = await open374(b, w, h, CB374, ui, anim); r = await pg.evaluate(LIVE)
        check('374 camera: the picture fills the board and the widgets are see-through' + at, r and r[0] and r[1] == 'visible' and r[2] and len(r[3]) == 2 and all(x.startswith('rgba(') and .4 < float(x.split(',')[-1][:-1]) < .7 for x in r[3]), r)
        p = await pg.evaluate(PILL); check('374 camera: its name stands at the top in the middle, sideways only' + at, p == ['WiFi camera', True, 10] if side else p is None, p)
        await pull374(pg, finger, '.pad', 0, -60, up=False); a = await pg.evaluate("__t.rt.t.slice(0,2)"); await finger('touchEnd'); await pg.wait_for_timeout(250); z = await pg.evaluate("__t.rt.t.slice(0,2)")
        check('374 camera: a finger on the joystick drives both wheels over the picture, and letting go stops them' + at, a[0] > 30 and a[1] > 30 and z == [0, 0], [a, z])
        await press372(pg, finger, '.dw-es,.bdw .es,#boardGrid .v2-es button', wait=300); s = await pg.evaluate("__t.S.estop"); o = await pg.evaluate("getComputedStyle(document.querySelector('#boardGrid .v2-es button')).backgroundImage+getComputedStyle(document.querySelector('#boardGrid .v2-es button')).backgroundColor")
        check('374 camera: E-Stop works over the picture and stays solid' + at, s and 'rgba(0, 0, 0, 0)' != o, [s, o]); await press372(pg, finger, '#boardGrid .v2-es button', ms=1300, wait=300); await pg.evaluate("__t.S.estop&&document.querySelector('#boardGrid .v2-es button').click()")
        # the clear window: a tap shows the camera's buttons; full screen takes the picture along and brings it back
        B = "[...document.querySelectorAll('.cam-b')].filter(e=>e.getClientRects().length).length"; n = [await pg.evaluate(B)]; await press372(pg, finger, '.camx'); n.append(await pg.evaluate(B)); await press372(pg, finger, '.cam-b[aria-label="Full screen"]')
        f = await pg.evaluate("[!!document.querySelector('.cam-fsl .camv'),!!document.querySelector('.cam-bg .camv')]"); await press372(pg, finger, '.cam-b[aria-label="Exit full screen"]'); f += await pg.evaluate("[!!document.querySelector('.cam-fsl'),!!document.querySelector('.cam-bg .camv')]"); await pg.wait_for_timeout(200)
        check('374 camera: a tap in the clear window shows its buttons' + at, n[0] == 0 and n[1] >= 2, n); check('374 camera: full screen and back' + at, f == [True, False, False, True] and (await pg.evaluate(LIVE))[0], f)
        # the picture drops while a finger drives
        pg.dead = 1; await pull374(pg, finger, '.pad', 0, -60, up=False, hold=60); await pg.evaluate("document.querySelector('.camv').onerror()"); await pg.wait_for_timeout(300)
        a = await pg.evaluate("[__t.rt.t[0]>30,document.documentElement.classList.contains('cam-behind'),getComputedStyle(document.querySelector('.cam-bg')).visibility,(document.querySelector('.cam-msg')||{}).innerText||'',__t.S.connected,__t.S.estop]"); await finger('touchEnd'); await pg.wait_for_timeout(200)
        check('374 camera: when the picture drops the finger goes on driving, the board looks as always and says why' + at, a[0] and not a[1] and a[2] == 'hidden' and 'No picture' in a[3] and a[4] and not a[5] and await pg.evaluate("__t.rt.t[0]") == 0, a)
        pg.dead = 0; await press372(pg, finger, '.cam-msg', wait=900); check('374 camera: a tap brings the picture back' + at, (await pg.evaluate(LIVE))[0], await pg.evaluate(LIVE))
        await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(1200); check('374 camera: still behind the controls after the phone is turned' + at, (r2 := await pg.evaluate(LIVE)) and r2[0] and r2[2], r2); await clean374(pg, ctx, 'camera', at)


async def t_b374_camera1(b): await camera374(b, SIZES374[:3])
async def t_b374_camera2(b): await camera374(b, SIZES374[3:])
async def t_b374_camera_set(b):
    """The picture goes behind the controls only when that is chosen, and stays so."""
    LIVE = "[document.documentElement.classList.contains('cam-behind'),!!document.querySelector('.cam-bg.on .camv')]"
    # only when it is chosen: the setting, saved, and the same board without it
    ctx, pg, finger = await open374(b, 360, 805, [dict(x) for x in CB374[:1]] + [{k: v for k, v in CB374[1].items() if k != 'bg'}] + CB374[2:]); r = await pg.evaluate("[!!document.querySelector('.cam-bg'),document.documentElement.classList.contains('cam-behind'),!!document.querySelector('.camx .camv')]"); check('374 camera: a camera that is not set so stays in its widget', r == [False, False, True], r)
    await pg.evaluate("__t.wsEdit(__t.C.board.find(x=>x.k==='cam'))"); r = await pg.evaluate("[...document.querySelectorAll('#gEdit .wsf')].filter(e=>e.textContent.indexOf('Where the picture shows')===0).map(e=>[...e.querySelectorAll('.wsc button')].map(b=>b.textContent+b.getAttribute('aria-pressed')))"); check('374 camera: the setting', r == [['In the widgettrue', 'Behind the controlsfalse']], r)
    await pg.evaluate("[...document.querySelectorAll('#gEdit button')].find(b=>b.textContent==='Behind the controls').click();[...document.querySelectorAll('#gEdit button')].find(b=>/^(Save|Done)$/.test(b.textContent)).click()"); await pg.wait_for_timeout(900); a = await pg.evaluate(LIVE)
    await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); check('374 camera: chosen, shown at once and kept', a and a[0] and await pg.evaluate("__t.C.board.find(x=>x.k==='cam').bg") == 1, a); await clean374(pg, ctx, 'camera setting', '')


async def slider374(b, sizes):
    """A variable of a program as a slider on Drive: chosen in the block editor, read by the program while it runs, kept for the next run."""
    PLAY = "__t.S.play&&__t.S.play.pg?__t.S.play.pg.va.speed:null"; TILE = "(()=>{var t=document.querySelector('.vsw .vs-t');return t&&[t.querySelector('b').textContent,t.querySelector('small').textContent,+document.querySelector('.vsw input.hsl:not(.ovr)').value]})()"
    for w, h, ui, anim in sizes:
        at = ' (%dx%d, %s)' % (w, h, ui); side = w > h
        ctx, pg, finger = await open374(b, w, h, SB374, ui, anim, before="__t.C.seq=[{id:'pA',name:'Sweep',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:%s}]" % PV374)
        async def run(on=True): await press372(pg, finger, '.pgt', wait=600)
        await run(); r = await pg.evaluate("[%s,__t.rt.t[0],!!document.querySelector('.vsw'),(document.getElementById('pgVals')||{}).textContent||'']" % PLAY); check('374 slider: without it the value is a number, as before' + at, str(r[0]) == '60' and r[1:3] == [60, False] and 'speed' in r[3], r); await run()
        # chosen with fingers in the block editor: the list of the variable > Show on Drive > Slider
        await pg.evaluate("mk6Go('d-seq')"); await pg.wait_for_timeout(300); await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(700)
        q = await pg.evaluate("()=>{var b=%s.getAllBlocks(true).find(b=>b.type==='q_vset'),f=b.getField('N'),r=f.getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}" % WS372); await tap371(pg, finger, *q); await pg.wait_for_timeout(400)
        L = await pg.evaluate("[...document.querySelectorAll('.pk-ov .pk-it')].map(e=>e.textContent.trim())"); check('374 slider: the list of a variable has Show on Drive before New, Rename and Delete' + at, any('Show on Drive' in x for x in L) and any('New variable' in x for x in L) and any('Delete this' in x for x in L), L)
        if any('Show on Drive' in x for x in L): await item372(pg, finger, 'Show on Drive')
        rows = "[...document.querySelectorAll('.vs-sh .c3-w')].map(e=>[e.querySelector('p').textContent,[...e.querySelectorAll('button')].map(b=>b.textContent),(e.querySelector('[aria-pressed=true]')||{}).textContent])"
        r = await pg.evaluate(rows); check('374 slider: the sheet starts at Number' + at, r == [['Show on Drive as', ['Hidden', 'Number', 'Slider'], 'Number']], r)
        await press372(pg, finger, '.vs-sh .c3-w:nth-child(1) button:nth-child(3)'); r = [await pg.evaluate(rows), await pg.evaluate("[document.querySelector('.vs-sh .c3-s').innerText.replace(/\\n+/g,'|'),document.querySelector('.vs-sh .c3-s').getAttribute('aria-checked')]"), await pg.evaluate("JSON.stringify(__t.C.board.find(x=>x.k==='vs'))")]
        check('374 slider: Slider shows From, To and Keep, as in the sketch, and puts the widget on Drive' + at, r[0][1:] == [['From', ['−100', '0'], '0'], ['To', ['10', '50', '100'], '100']] and r[1] == ['Keep the value after Stop|The next run starts with it', 'true'] and json.loads(r[2])['q'] == 'pA' and json.loads(r[2])['n'] == 'speed', r)
        f = await pg.evaluate("()=>{var s=document.querySelector('.vs-sh'),q=s.getBoundingClientRect(),o=[];if(q.top<0||q.bottom>innerHeight+1||q.left<0||q.right>innerWidth) o.push('sheet');s.querySelectorAll('button').forEach(e=>{var r=e.getBoundingClientRect();if(r.height<40||e.scrollWidth>e.clientWidth+1||r.right>q.right-6) o.push(e.textContent)});return o}"); check('374 slider: the sheet fits, every button is big enough' + at, not f, f)
        await press372(pg, finger, '.vs-sh .win-x'); await pg.evaluate("mk6Back();mk6Go('drive')"); await pg.wait_for_timeout(900)
        r = await pg.evaluate(TILE); check('374 slider: on Drive, at rest' + at, r == ['–', '0 to 100', 0], r); o = await pg.evaluate(OUT374, '.vsw'); check('374 slider: its words fit' + at, not o, o)
        # the program reads it while it runs
        await run(); r = await pg.evaluate("[%s,(document.getElementById('pgVals')||{}).textContent||'']" % TILE); check('374 slider: the run shows 60 and the number above the board is gone' + at, r == [['60', '0 to 100', 60], ''], r)
        q = await pg.evaluate("()=>{var r=document.querySelector('.vsw input.hsl:not(.ovr)').getBoundingClientRect();return [r.left,r.width,r.top+r.height/2]}"); x0 = q[0] + 22 + (q[1] - 44) * .6
        await finger('touchStart', x0, q[2])
        for i in range(1, 9): await finger('touchMove', x0 - (q[1] - 44) * .3 * i / 8, q[2]); await pg.wait_for_timeout(16)
        await pg.wait_for_timeout(350); r = await pg.evaluate("[%s,__t.rt.t[0],%s,!!__t.S.play]" % (PLAY, TILE)); await finger('touchEnd'); check('374 slider: a finger on it changes the motor while the program runs' + at, 20 <= r[0] <= 40 and r[1] == r[0] and r[2][0] == str(r[0]) and r[3], r); v = r[0]
        await run(); r = await pg.evaluate("[%s,__t.rt.t[0]]" % TILE); check('374 slider: after Stop the value stays on it, the motor is at 0' + at, r[0][0] == str(v) and r[1] == 0, r)
        await run(); r = await pg.evaluate("[%s,__t.rt.t[0]]" % PLAY); check('374 slider: the next run starts with it' + at, r == [v, v], [v, r]); await run()
        # turned, E-Stop, restart
        await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(700); r = await pg.evaluate("[%s,(%s)('.vsw')]" % (TILE, OUT374)); check('374 slider: the same value after the phone is turned, and it fits' + at, r[0] and r[0][0] == str(v) and not r[1], r)
        await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); r = await pg.evaluate("JSON.stringify([__t.C.board.filter(x=>x.k==='vs'),__t.C.seq.length,__t.store.active])"); check('374 slider: kept after a restart' + at, '"v":%d' % v in r, [v, r]); await clean374(pg, ctx, 'slider', at)


async def t_b374_slider1(b): await slider374(b, SIZES374[:2])
async def t_b374_slider2(b): await slider374(b, SIZES374[2:4])
async def t_b374_slider3(b): await slider374(b, SIZES374[4:])
async def t_b374_slider_rules(b):
    """Hidden, Number, Keep off, a value the program sets itself, a program that is gone."""
    PLAY = "__t.S.play&&__t.S.play.pg?__t.S.play.pg.va.speed:null"; TILE = "(()=>{var t=document.querySelector('.vsw .vs-t');return t&&[t.querySelector('b').textContent,t.querySelector('small').textContent,+document.querySelector('.vsw input.hsl:not(.ovr)').value]})()"
    # Keep off, Hidden, Number, a program that sets the value itself, renaming and deleting the variable, the program deleted
    ctx, pg, finger = await open374(b, 360, 805, SB374 + [{'k': 'vs', 'q': 'pA', 'n': 'speed', 'a': -100, 'b': 50, 'w': 1}], before="__t.C.seq=[{id:'pA',name:'Sweep',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:%s}]" % PV374)
    r = await pg.evaluate("[%s,document.querySelector('.vsw input.hsl:not(.ovr)').disabled]" % TILE); check('374 slider: with Keep off it rests until the program runs', r == [['–', 'Works while it runs', 0], True], r)
    await press372(pg, finger, '.pgt', wait=600); r = await pg.evaluate(TILE); check('374 slider: a value past its end shows as it is, the knob at the end', r == ['60', '−100 to 50', 50], r)
    await pg.evaluate("__t.S.play.pg.va.speed=-40"); await pg.wait_for_timeout(300); r = await pg.evaluate("[%s,__t.rt.t[0]]" % TILE); check('374 slider: it follows the program too', r == [['−40' if r[0][0] == '−40' else '-40', '−100 to 50', -40], -40], r)
    await press372(pg, finger, '.pgt', wait=400); await press372(pg, finger, '.pgt', wait=600); check('374 slider: with Keep off the next run starts as the program says', str(await pg.evaluate(PLAY)) == '60', await pg.evaluate(PLAY)); await press372(pg, finger, '.pgt', wait=400)
    await press372(pg, finger, '.vs-c'); check('374 slider: its chip opens the same sheet', await pg.evaluate("!!document.querySelector('.vs-sh')")); await press372(pg, finger, '.vs-sh .c3-w:nth-child(1) button:nth-child(1)'); await press372(pg, finger, '.vs-sh .win-x')
    await press372(pg, finger, '.pgt', wait=600); r = await pg.evaluate("[!!document.querySelector('.vsw'),!!document.getElementById('pgVals'),JSON.stringify(__t.C.seq[0].pg.hv),__t.rt.t[0]]"); check('374 slider: Hidden takes both away and the program still runs', r == [False, False, '["speed"]', 60], r); await press372(pg, finger, '.pgt', wait=400)
    await pg.evaluate("__t.vsSheet('pA','speed')"); await pg.wait_for_timeout(450); await press372(pg, finger, '.vs-sh .c3-w:nth-child(1) button:nth-child(3)'); await press372(pg, finger, '.vs-sh .win-x'); await pg.evaluate("__t.save();__t.C.seq=[];__t.save();__t.switchProfile(__t.store.active)"); await pg.wait_for_timeout(500); r = await pg.evaluate("[%s,document.querySelector('.vsw input.hsl:not(.ovr)').disabled]" % TILE); check('374 slider: its program deleted: it says so and does nothing', r == [['–', 'Its program is gone', 0], True] or r[0][1:] == ['Its program is gone', 0], r)
    await clean374(pg, ctx, 'slider rules', '')


async def t_b374_slider_names(b):
    """Renaming or deleting the variable in the editor takes its slider along."""
    ctx, pg, finger = await open374(b, 360, 805, SB374 + [{'k': 'vs', 'q': 'pA', 'n': 'speed', 'a': 0, 'b': 100, 'kp': 1, 'w': 1}], before="__t.C.seq=[{id:'pA',name:'Sweep',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:%s}]" % PV374)
    await pg.evaluate("mk6Go('d-seq')"); await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(700)
    Q = "()=>{var b=%s.getAllBlocks(true).find(b=>b.type==='q_vset'),r=b.getField('N').getSvgRoot().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}" % WS372
    await tap371(pg, finger, *await pg.evaluate(Q)); await pg.wait_for_timeout(400); await item372(pg, finger, 'Rename this'); await pg.evaluate("var i=document.querySelector('.pk-ov .pgn-t');i.value='tempo';document.querySelector('.pk-ov .pgn-ok').click()"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[__t.C.board.filter(x=>x.k==='vs').map(x=>x.n),__t.C.seq[0].pg.va]"); check('374 slider: a renamed variable keeps its slider', r == [['tempo'], ['tempo']], r)
    await pg.evaluate("%s.clear();%s.getAllBlocks(false).length" % (WS372, WS372)); await pg.evaluate("Blockly.serialization.blocks.append({type:'q_vset',fields:{N:'tempo'},x:10,y:80},%s)" % WS372); await pg.wait_for_timeout(500)
    await tap371(pg, finger, *await pg.evaluate(Q)); await pg.wait_for_timeout(400); await item372(pg, finger, 'Delete this'); await pg.wait_for_timeout(500); r = await pg.evaluate("__t.C.board.filter(x=>x.k==='vs').length"); check('374 slider: a deleted variable takes its slider along', r == 0, r); await clean374(pg, ctx, 'slider names', '')


async def distance374(b, sizes):
    """The Distance widget: arcs, cm and words; it slows and stops driving forward only, at once, and says when the reading is lost."""
    TILE = "[...document.querySelectorAll('.dsw .ds-n b,.dsw em,.dsw .ds-l')].map(e=>e.textContent).concat([document.querySelectorAll('.ds-a [class=r],.ds-a [class=o],.ds-a [class=g]').length])"
    for w, h, ui, anim in sizes:
        at = ' (%dx%d, %s)' % (w, h, ui); ctx, pg, finger = await open374(b, w, h, DB374, ui, anim, hubT=(25, 6, 6), before=LEGO374)
        async def far(mm, ms=350): await pg.evaluate("mm=>{__hi[0].sen=mm===null?[null,null,null,null]:[null,null,null,[3,mm]]}", mm); await pg.wait_for_timeout(ms); return await pg.evaluate(TILE)
        async def out(): return await pg.evaluate("__t.rt.o.slice(0,3).map(Math.round)")
        r = await far(-1); check('374 distance: nothing in front' + at, r == ['25+', 'Clear', 'Top speed 100%', 7], r); check('374 distance: the port of the sensor on its chip' + at, await pg.evaluate("document.querySelector('.ds-c').textContent") == 'D')
        await press372(pg, finger, '.bdw input[type=range]:not(.ovr)'); await pull374(pg, finger, '.pad', 0, -90); o = await out(); check('374 distance: with a clear way the wheels get what the finger asks' + at, o[0] > 60 and o[1] > 60, o); full = o
        r = await far(120); o = await out(); check('374 distance: at 12 cm the picture of the sketch, and the wheels at 45%' + at, r == ['12', 'Slowing down', 'Top speed 45%', 4] and abs(o[0] - full[0] * .45) <= 2 and abs(o[1] - full[1] * .45) <= 2, [r, o, full])
        x = await pg.evaluate(OUT374, '.dsw'); check('374 distance: its words fit' + at, not x, x)
        n = await pg.evaluate("__calls.filter(x=>x==='haptic:drop').length"); await pg.wait_for_timeout(1500); n1 = await pg.evaluate("__calls.filter(x=>x==='haptic:drop').length") - n; await far(60, 200); n = await pg.evaluate("__calls.filter(x=>x==='haptic:drop').length"); await pg.wait_for_timeout(1500); n2 = await pg.evaluate("__calls.filter(x=>x==='haptic:drop').length") - n
        check('374 distance: the phone buzzes, faster when closer' + at, 2 <= n1 < n2 <= 14, [n1, n2])
        t = await pg.evaluate("async()=>{var t0=performance.now();__hi[0].sen=[null,null,null,[3,40]];while(__t.rt.o[0]||__t.rt.o[1]){await new Promise(r=>setTimeout(r,5));if(performance.now()-t0>2000) break}return Math.round(performance.now()-t0)}"); r = await far(40, 100); check('374 distance: at 4 cm the wheels stop at once, within a quarter of a second' + at, t < 260 and r == ['4', 'Stopped', 'Back is free', 1], [t, r])
        await pull374(pg, finger, '.pad', 0, 90); o = await out(); check('374 distance: back is free' + at, o[0] < -60 and o[1] < -60, o); await pull374(pg, finger, '.pad', 90, 0); o = await out(); check('374 distance: turning on the spot is free' + at, abs(o[0]) > 40 and abs(o[1]) > 40 and o[0] * o[1] < 0, o)
        await pull374(pg, finger, '.pad', 0, -90); r = [await out(), await pg.evaluate("(()=>{__t.rt.t[2]=70;return 1})()")]; await pg.wait_for_timeout(300); o = await out(); check('374 distance: forward stays stopped, another motor is left alone' + at, o[:2] == [0, 0] and o[2] == 70, [r, o])
        r = await far(None, 1300); o = await out(); check('374 distance: a lost reading says so and never lets the wheels run on at full speed' + at, r == ['–', 'No reading', 'Top speed 40%', 0] and 0 < o[0] <= round(full[0] * .4) + 1, [r, o])
        r = await far(-1); o = await out(); check('374 distance: free again when the reading is back and the way is clear' + at, r[1] == 'Clear' and o[0] > 60, [r, o])
        await press372(pg, finger, '#boardGrid .v2-es button', wait=300); check('374 distance: E-Stop stops everything' + at, await out() == [0, 0, 0]); await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(500); r = await pg.evaluate(TILE); check('374 distance: without a link it says so' + at, r[:2] == ['–', 'Not connected'], r)
        await clean374(pg, ctx, 'distance', at)


async def t_b374_distance1(b): await distance374(b, SIZES374[:2])
async def t_b374_distance2(b): await distance374(b, SIZES374[2:4])
async def t_b374_distance3(b): await distance374(b, SIZES374[4:])


async def t_b374_distance_set(b):
    """Distance settings, the widget in the gallery, a sensor that was never there, and saving."""
    ctx, pg, finger = await open374(b, 360, 805, DB374[:1], hubT=(25, 6, 6), before=LEGO374 + "__hi[0].dev[3]=0;__hi[0].sen[3]=null", link=False)
    await pg.evaluate("__ed()"); await pg.wait_for_timeout(300); r = await pg.evaluate("(()=>{var b=document.getElementById('bdTDIS');return [b.textContent,b.getAttribute('data-cat'),!!b.querySelector('svg path')]})()"); check('374 distance: in the gallery under Meters, with a picture', r == ['Distance', 'meter', True], r)
    await pg.evaluate("document.getElementById('bdTDIS').click();document.getElementById('bdAdd').click();document.getElementById('bdTDIS').click();document.getElementById('bdAdd').click()"); r = await pg.evaluate("[JSON.stringify(__t.C.board.filter(x=>x.k==='di').map(x=>[x.sf,x.st,x.bz,x.fw])),document.getElementById('bdNote').textContent]"); check('374 distance: added once, 15 cm, 5 cm, buzz on, Follow my hand off', r == ['[[15,5,1,null]]', 'The board already has a Distance widget.'], r)
    await pg.evaluate("__t.dsSheet(__t.C.board.find(x=>x.k==='di'))"); await pg.wait_for_timeout(400)
    r = await pg.evaluate("[[...document.querySelectorAll('.ds-sh .c3-w')].map(e=>[e.querySelector('p').textContent,[...e.querySelectorAll('button')].map(b=>b.textContent).join(),e.querySelector('[aria-pressed=true]').textContent]),[...document.querySelectorAll('.ds-sh .c3-s')].map(e=>[e.querySelector('b').textContent,e.querySelector('small').textContent,e.getAttribute('aria-checked')])]")
    check('374 distance: the sheet of the sketch, word for word', r == [[['Slow down from', 'Off,10 cm,15 cm,20 cm', '15 cm'], ['Stop at', 'Off,3 cm,5 cm,8 cm', '5 cm']], [['Buzz faster when closer', 'The phone buzzes, so you can watch the model', 'true'], ['Follow my hand', 'Keeps 10 cm away: forward when you move off, back when you come close', 'false']]], r)
    for s in ('.c3-w:nth-child(1) button:nth-child(4)', '.c3-w:nth-child(2) button:nth-child(1)', '.c3-s:nth-child(3)', '.c3-s:nth-child(4)'): await press372(pg, finger, '.ds-sh ' + s)
    await press372(pg, finger, '.ds-sh .win-x'); r = await pg.evaluate("JSON.stringify((x=>[x.sf,x.st,x.bz,x.fw])(__t.C.board.find(x=>x.k==='di')))"); check('374 distance: every choice counts', r == '[20,0,null,1]', r); await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); check('374 distance: kept after a restart', await pg.evaluate("(x=>JSON.stringify([x.sf,x.st,x.bz,x.fw]))(__t.C.board.find(x=>x.k==='di'))") == '[20,0,null,1]')
    await pg.evaluate(LEGO374 + "__hi[0].dev[3]=0;__hi[0].sen[3]=null;mk6Go('home');document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')"); await pg.wait_for_timeout(1200); await pg.evaluate("__t.rt.t[0]=80;__t.rt.t[1]=80"); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[document.querySelector('.dsw em').textContent,Math.round(__t.rt.o[0])]"); check('374 distance: a hub without the sensor drives as always', r[0] == 'No sensor yet' and r[1] >= 75, r); await clean374(pg, ctx, 'distance settings', '')


async def t_b374_follow(b):
    """Follow my hand: starts only with a tap on the widget, keeps 10 cm, and every other touch, E-Stop, a lost reading or another page ends it with the wheels at 0."""
    bd = [dict(x) for x in DB374]; bd[1]['fw'] = 1; ctx, pg, finger = await open374(b, 393, 873, bd, hubT=(25, 6, 6), before=LEGO374); N = "[!!__t.ds().fol,__t.rt.t[0],__t.rt.t[1]]"
    async def far(mm, ms=400): await pg.evaluate("mm=>{__hi[0].sen[3]=mm===null?null:[3,mm]}", mm); await pg.wait_for_timeout(ms); return await pg.evaluate(N)
    r = await far(200); check('374 follow: nothing moves before the tap', r == [False, 0, 0], r); await press372(pg, finger, '.ds-b'); r = await far(200); check('374 follow: the hand moves off, the model comes after it, gently', r[0] and 20 <= r[1] <= 45 and r[1] == r[2], r)
    r = await far(100); check('374 follow: at 10 cm it stands still', r == [True, 0, 0], r); r = await far(50); check('374 follow: the hand comes close, it backs up', r[0] and -45 <= r[1] <= -20, r); r = await far(-1); check('374 follow: no hand, no movement', r == [True, 0, 0], r)
    for name, act in (('another tap on it', None), ('a touch on the joystick', '.pad'), ('E-Stop', '#boardGrid .v2-es button')):
        if not await pg.evaluate("!!__t.ds().fol"): await press372(pg, finger, '.ds-b')
        r0 = await far(200); await press372(pg, finger, act or '.ds-b'); r = await pg.evaluate(N); check('374 follow: %s ends it' % name, r0[0] and r0[1] > 0 and r == [False, 0, 0], [r0, r])
    await press372(pg, finger, '.ds-b'); check('374 follow: not while E-Stop is on', not await pg.evaluate("!!__t.ds().fol")); await press372(pg, finger, '#boardGrid .v2-es button', ms=1300); await pg.evaluate("__t.S.estop&&document.querySelector('#boardGrid .v2-es button').click()"); await pg.wait_for_timeout(300)
    await press372(pg, finger, '.ds-b'); r0 = await far(200); r = await far(None, 1300); check('374 follow: a lost reading ends it', r0[0] and r == [False, 0, 0], [r0, r]); await far(200); await press372(pg, finger, '.ds-b'); r0 = await far(200); await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300); r = await pg.evaluate(N); check('374 follow: leaving Drive ends it', r0[0] and r == [False, 0, 0], [r0, r])
    await clean374(pg, ctx, 'follow', '')


# ---- build 375 (the owner: "Bina layout baharu"): the programming screen on one grid, from the approved sketch mk6-program-pro ----
# the keys of the editor: inside the screen, not over each other, nothing on top of them, their words whole
KEYS375 = """()=>{var o=[],l=[...document.querySelectorAll('.pge>.pge-top button,.pge-find:not([hidden]),.pgl-x,.pgl-nm,.pge .blocklyToolboxCategory')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>[e,(e.getAttribute('aria-label')||e.textContent||e.className).trim(),e.getBoundingClientRect()]);
 l.forEach((a,i)=>{var r=a[2],t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5) o.push(a[1]+' off the screen');if(!t||!a[0].contains(t)) o.push(a[1]+' covered by '+(t&&t.getAttribute('class')));var c=window.__cut;if(c&&r.left<c[2]&&r.right>c[0]&&r.top<c[3]&&r.bottom>c[1]) o.push(a[1]+' under the camera');
  l.slice(i+1).forEach(b=>{var s=b[2];if(r.left<s.right-1&&s.left<r.right-1&&r.top<s.bottom-1&&s.top<r.bottom-1) o.push(a[1]+' over '+b[1])})});
 document.querySelectorAll('.pge .blocklyToolboxCategoryLabel,.pgl-fit>span,.pge-find>span,.pgl-hd span,.pge-run,.cl-k .cl-b').forEach(e=>{var h=e.closest('.blocklyToolboxCategory')||e,k=document.createRange();k.selectNodeContents(e);var r=k.getBoundingClientRect(),q=h.getBoundingClientRect();if(e.getClientRects().length&&(r.left<q.left-.5&&e.matches('span')||r.left<q.left-.5||r.right>q.right+.5||r.bottom>q.bottom+.5)) o.push('cut: '+e.textContent)});return o}"""
# the part of the screen that is left to the program, by what is really drawn, and the program's first block against it
ROOM375 = """()=>{var g=__t.pge(),q=s=>{var e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');return e?e.getBoundingClientRect():null},L=innerWidth>innerHeight,d=q('.pgl-d'),K=q('.pge-top'),col=K.height>innerHeight/2,W=innerWidth-(col&&K.left>9?K.width:0),top=Math.max(...[col?'i.none':'.pge-top','.pge-foot:not([hidden])','.cl-k'].map(s=>{var r=q(s);return r?r.bottom:0})),b=g.ws.getTopBlocks(true)[0].getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),f=g.ws.getFlyout(),
 s=f.isVisible()?q('.pge .blocklyToolboxFlyout'):null;return {open:g.el.classList.contains('lst'),share:Math.round((L?(W-d.right)*(innerHeight-top):innerWidth*(d.top-top))/innerWidth/innerHeight*100),l:Math.round(b.left-(L?d.right:0)),t:Math.round(b.top-top),fly:s?[s.left>=d.left-1,s.top>=d.top-1,s.right<=d.right+1,s.bottom<=d.bottom+1,Math.round(s.right-Math.max(...f.getWorkspace().getTopBlocks().map(b=>b.getSvgRoot().getBoundingClientRect().right)))]:null}}"""
CNT375 = "__t.pge().ws.getAllBlocks(false).filter(b=>!b.isShadow()).length"
# a block, by its kind: in the program or in the open list
AT375 = "([t,fly])=>{var w=__t.pge().ws;if(fly) w=w.getFlyout().getWorkspace();var b=w.getAllBlocks(true).find(b=>b.type===t),r=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect();return [r.left+22*w.scale,r.top+27*w.scale]}"


async def pull375(pg, finger, pts, still=0):
    """a finger down on the first point, still for a moment, then along the others, and up"""
    await finger('touchStart', *pts[0]); await pg.wait_for_timeout(still)
    for a, z in zip(pts, pts[1:]):
        for i in range(1, 9): await finger('touchMove', a[0] + (z[0] - a[0]) * i / 8, a[1] + (z[1] - a[1]) * i / 8); await pg.wait_for_timeout(16)
    await pg.wait_for_timeout(140); await finger('touchEnd'); await pg.wait_for_timeout(700)  # as a hand does: still, then up. After a flick the browser swallows the next tap (374 too)


async def layout375(b, w, h, ui, anim, zoom=1, hole=None):
    ctx, pg, finger = await opened371(b, w, h, ui, anim, zoom=zoom, hole=hole); at = ' (%dx%d%s %s, Animations %s%s)' % (w, h, ' camera hole ' + hole if hole else '', ui, anim, ', Text size %d%%' % (zoom * 100) if zoom != 1 else ''); side = w > h
    async def group(i): q = await pg.evaluate("i=>{var r=document.querySelectorAll('.pge .blocklyToolboxCategory')[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", i); await tap371(pg, finger, *q); await pg.wait_for_timeout(420)
    async def room(): return await pg.evaluate(ROOM375)
    async def n(): return await pg.evaluate(CNT375)
    r = await room(); k = await pg.evaluate(KEYS375); check('375 layout: a program opens with the list closed, every key free' + at, not r['open'] and not k, [r, k])
    check('375 layout: the program has the room of the sketch, and starts clear of the bars' + at, r['share'] >= ((86 if side else 80) if hole else 78 if side else 74) and r['l'] >= 6 and 4 <= r['t'] <= 40, r)
    CAN = "()=>{var L=innerWidth>innerHeight,e=document.elementFromPoint(innerWidth-20,innerHeight*(L?.8:.7)),o=[];for(;e;e=e.parentElement){var b=getComputedStyle(e).backgroundColor.match(/[\\d.]+/g).map(Number);if(b.length<4||b[3]>.5) return b.slice(0,3);}return null}"
    async def canvas(name): c = await pg.evaluate(CAN); check('375 layout: the canvas has the colour of the theme, ' + name + at, c and (min(c) > 225 if ui == 'light' else max(c) < 40), c)
    await canvas('list closed')
    # every group: the list stands in its place, no block is cut at its side
    bad = []
    for i in range(8):
        await group(i); r = await room(); k = await pg.evaluate(KEYS375); t = await pg.evaluate("[document.querySelector('.pgl-hd span').textContent,document.querySelectorAll('.pge .blocklyToolboxCategoryLabel')[%d].textContent]" % i)
        t += [await pg.evaluate("getComputedStyle(__t.pge().el).padding+getComputedStyle(__t.pge().el).backgroundImage")]  # the dashboard's rules do not reach the editor
        if t[2] != '0pxnone' or not r['open'] or not r['fly'] or not all(r['fly'][:4]) or r['fly'][4] < 0 or k or t[0] != t[1]: bad.append([i, r, k, t])
    check('375 layout: all eight lists fit, with their name' + at, not bad, bad[:3]); await group(1); r = await room(); await canvas('list open'); check('375 layout: with the list open the program keeps its room, and nothing hides its first block' + at, r['share'] >= ((52 if side else 50) if hole else 48 if side else 44) and r['l'] >= 6, r)
    # out of the list: the group again, x, the phone's Back; Back closes the list first, then the editor
    await group(1); a = (await room())['open']; await group(2); b1 = (await room())['open']; await press372(pg, finger, '.pgl-x'); c = (await room())['open']; await group(2); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(350); d = [(await room())['open'], await pg.evaluate("!!__t.pge().el")]
    check('375 layout: the group again, x and Back close the list; Back does not leave the program' + at, [a, b1, c, d] == [False, True, False, [False, True]], [a, b1, c, d])
    # the list by finger
    await group(1); n0 = await n(); y0 = await pg.evaluate("__t.pge().ws.getFlyout().getWorkspace().scrollY"); q = await pg.evaluate(AT375, ['p_run', 1])
    for i in range(3): await tap371(pg, finger, *q); await pg.wait_for_timeout(420)
    r = await room(); n1 = await n(); check('375 list: three taps add three blocks and the list stays' + at, n1 == n0 + 3 and r['open'], [n0, n1, r])
    see = await pg.evaluate("()=>{var p=__t.pge(),r=p.ws.getBlockById(p.cur).getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),e=document.elementFromPoint(r.left+20,r.top+16);return !!e&&!!e.closest('.blocklyBlockCanvas')&&!e.closest('.blocklyFlyout')}"); check('375 list: the added block is in view' + at, see)
    await pull375(pg, finger, [q, [q[0] + 4, q[1] - 70]]); y1 = await pg.evaluate("__t.pge().ws.getFlyout().getWorkspace().scrollY"); check('375 list: a swipe moves the list and adds nothing' + at, await n() == n1 and y1 < y0 - 30, [y0, y1, await n(), n1]); await pull375(pg, finger, [q, [q[0] + 4, q[1] + 110]])
    q = await pg.evaluate(AT375, ['p_run', 1]); to = [w * .78, h * .5] if side else [w * .45, h * .3]; v = await pg.evaluate("__calls.filter(x=>/^haptic/.test(x)).length")
    await pull375(pg, finger, [q, [q[0] + 3, q[1] - 25], to], still=420); n2 = await n(); check('375 list: held for a moment, then pulled: the block comes along' + at, n2 == n1 + 1 and (await room())['open'], [n1, n2])
    await pull375(pg, finger, [q, [q[0] + 45, q[1]], to]); n3 = await n(); check('375 list: pulled sideways, too' + at, n3 == n2 + 1, [n2, n3])
    # the groups, and the open list, are the bin
    bin = await pg.evaluate("()=>{var r=document.querySelector('.pgl-d').getBoundingClientRect();return innerWidth>innerHeight?[30,r.top+r.height/2]:[r.left+r.width/2,innerHeight-40]}"); await pull375(pg, finger, [q, [q[0] + 45, q[1] - 6], to, bin]); check('375 bin: a new block that is taken back leaves nothing' + at, await n() == n3, [n3, await n()])
    await press372(pg, finger, '.pgl-x'); await press372(pg, finger, '.pgl-fit'); q = await pg.evaluate("""()=>{for(var b of __t.pge().ws.getAllBlocks(true)){if(b.type==='p_start') continue;var r=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),x=r.left+9,y=r.top+10,e=document.elementFromPoint(x,y);if(e&&e.closest('.blocklyDraggable')===b.getSvgRoot()) return [x,y]}return null}"""); n0 = await n()
    if q: await pull375(pg, finger, [q, [q[0] + 30, q[1] - 10], bin]); n1 = await n(); await pg.evaluate("document.querySelector('.pge [data-a=undo]').click()"); await pg.wait_for_timeout(350); n2 = await n(); check('375 bin: with the list closed, a block dropped on the groups goes, Undo brings it back' + at, n1 < n0 == n2, [n0, n1, n2])
    else: check('375 bin: a block to take' + at, False)
    # Fit: all of it, and again its usual size from the top
    BOX = "()=>{var w=__t.pge().ws,q=w.getBlocksBoundingBox(),k=w.scale,d=document.querySelector('.pgl-d').getBoundingClientRect(),t=document.querySelector('.pge-top').getBoundingClientRect();if(t.height>innerHeight/2) t={bottom:0};return [+k.toFixed(3),q.left*k+w.scrollX>=(innerWidth>innerHeight?d.right:0),q.top*k+w.scrollY>=t.bottom,q.right*k+w.scrollX<=innerWidth,q.bottom*k+w.scrollY<=(innerWidth>innerHeight?innerHeight:d.top),k<=w.options.zoomOptions.minScale+.01]}"
    await pg.evaluate("()=>{var w=__t.pge().ws;w.setScale(w.options.zoomOptions.startScale);w.scroll(-300,-900)}"); await press372(pg, finger, '.pgl-fit'); a = await pg.evaluate(BOX); await press372(pg, finger, '.pgl-fit'); c = await pg.evaluate(BOX); r = await room()
    check('375 Fit: one tap shows the whole program, or as small as it goes; the next its usual size from the top' + at, a[1] and a[2] and (a[3] and a[4] or a[5]) and c[0] > a[0] and r['l'] >= 6 and 4 <= r['t'] <= 40, [a, c, r])
    # the phone is turned with the list open, and back
    await group(1); n0 = await n()
    if hole: await hole377(pg, '%dx%d' % (h, w))
    await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(900); r = await room(); k = await pg.evaluate(KEYS375); check('375 layout: turned, the same program and the list still open, nothing cut' + at, await n() == n0 and r['open'] and r['l'] >= 6 and not k, [n0, r, k])
    if hole: await hole377(pg, hole)
    await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(900); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(300); await press372(pg, finger, '.pge [data-a=back]'); check('375 layout: the arrow leaves the program' + at, not await pg.evaluate("!!__t.pge().el"))
    check('375 layout: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b375_layout1(b): await layout375(b, 360, 805, 'dark', 'on', .9)
async def t_b375_layout2(b): await layout375(b, 805, 360, 'light', 'off', .9)
async def t_b375_layout3(b): await layout375(b, 393, 873, 'light', 'off')
async def t_b375_layout4(b): await layout375(b, 873, 393, 'dark', 'on')
async def t_b375_layout5(b): await layout375(b, 310, 690, 'dark', 'on', 1.12)
async def t_b375_layout6(b): await layout375(b, 924, 413, 'light', 'on')


async def t_b375_strips(b):
    """What the program says: one line under the name; values, the reason why it stopped and Ask Claude's check get a strip under the bar, and the program makes room for it. The keyboard moves nothing."""
    VA = [{'t': 'var', 'n': 'speed', 'w': {'a': '60'}}, {'t': 'var', 'n': 'lap', 'w': {'a': '3'}}, {'t': 'wait', 'd': 9}]
    SAY = "[...document.querySelectorAll('.pgl-t1,.pge-ti,.pge-foot')].map(e=>e.getClientRects().length?e.innerText.replace(/\\s+/g,' ').trim():'')"
    HID = "Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{configurable:true,get:()=>false})"
    for w, h, ui, anim in ((360, 805, 'dark', 'on'), (805, 360, 'light', 'off'), (310, 690, 'light', 'on')):
        at = ' (%dx%d %s)' % (w, h, ui); side = w > h; ctx, pg, finger = await opened371(b, w, h, ui, anim, VA)
        await pg.evaluate("mk6Back();__t.C.seq[0].pg.va=['speed','lap'];1"); await pg.wait_for_timeout(200); await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=9000); await pg.wait_for_timeout(500)
        async def ok(name, want=lambda s: True):
            await pg.wait_for_timeout(350); s = await pg.evaluate(SAY); r = await pg.evaluate(ROOM375); k = await pg.evaluate(KEYS375); check('375 strips: ' + name + at, want(s) and r['l'] >= 6 and 4 <= r['t'] <= 40 and not k, [s, r, k])
        await ok('at rest, how long it takes', lambda s: s[1].startswith('Takes 9') and not s[2])
        await press372(pg, finger, '.pge .blocklyToolboxCategoryContainer:nth-child(2)'); await press372(pg, finger, '.pge-run', wait=900)
        await ok('Play closes the list; the values of the variables show while it runs', lambda s: 'speed 60' in ' '.join(s) and 'lap 3' in ' '.join(s))
        check('375 strips: the list is closed' + at, not (await pg.evaluate(ROOM375))['open']); await pg.evaluate(HID); await ok('why it stopped', lambda s: 'you left the app' in ' '.join(s))
        await pg.evaluate("__t.pge().ws.getAllBlocks().find(b=>b.type==='p_wait').setFieldValue('3','D')"); await pg.wait_for_timeout(700); await ok('a change takes the strip away', lambda s: s[1].startswith('Takes 3') and not s[2])
        # the keyboard makes the window low while the name is typed: the groups and the bar stay as they were
        PL = "[...document.querySelectorAll('.pge-top,.pge .blocklyToolbox')].map(e=>{var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round).join()}).join(' ')"
        p0 = await pg.evaluate(PL); await pg.evaluate("document.querySelector('.pge-nm').focus()"); await pg.set_viewport_size({'width': w, 'height': 170 if side else 460}); await pg.wait_for_timeout(500); p1 = await pg.evaluate(PL); m = await pg.evaluate("!!__t.pge().ws"); await pg.evaluate("document.activeElement.blur()"); await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(800); p2 = await pg.evaluate(PL)
        check('375 strips: the keyboard moves nothing' + at, m and p0 == p1 == p2, [p0, p1, p2])
        # Ask Claude's program: its check is a strip too
        await pg.evaluate("()=>{for(var i=0;i<3&&__t.pge().el;i++) mk6Back();window.__cb='```\\nprogram(\"Square\")\\nstart():\\n  repeat(4):\\n    wait(1)\\n  wait(3)\\nend\\n```';MK6Bridge.clipWrite=()=>true;MK6Bridge.clipRead=()=>__cb;MK6Bridge.openClaude=()=>1;__t.cl.open()}"); await pg.wait_for_timeout(500); await pg.evaluate("[...document.querySelectorAll('.cl-b')].find(e=>/Paste/.test(e.textContent)).click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=9000); await pg.wait_for_timeout(700)
        await ok("Ask Claude's program, with Discard and Keep", lambda s: True); x = await pg.evaluate("[...document.querySelectorAll('.cl-k .cl-b')].map(e=>{var r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return [e.textContent.trim(),r.height>=38,!!t&&e.contains(t),r.right<=innerWidth]})"); check('375 strips: Discard and Keep by finger' + at, x == [['Discard', True, True, True], ['Keep', True, True, True]], x)
        await press372(pg, finger, '.cl-k .cl-b:last-child', wait=700); await ok('kept: the strip goes, the program moves up', lambda s: not s[2]); check('375 strips: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug376_held(b):
    """270-375: a slider held under one finger stopped following it as soon as another finger touched a joystick, or let go of anything (dropFocus blurred it)."""
    BD = [{'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [0, 0, 7, 24], 'gp': [0, 0, 6, 16]}, {'k': 'd', 'c': 2, 'd': 4, 'e': 5, 'f': 3, 'm': 'axis', 'w': 2, 'g': [7, 0, 34, 24], 'gp': [0, 16, 24, 11]}, {'k': 's', 'c': 1, 'w': 1, 'v': True, 'g': [41, 0, 7, 24], 'gp': [18, 0, 6, 16]}]
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, _ = await opened(b, w, h, BD, (6, 6, 6)); at = ' (%dx%d)' % (w, h); cdp = await ctx.new_cdp_session(pg)
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900)
        async def touch(kind, pts): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts.items()]}); await pg.wait_for_timeout(90)
        C1 = "(s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})"
        a = await pg.evaluate(C1 + "('#boardGrid .bdw[data-c=\"0\"] input[type=range]')"); j = await pg.evaluate(C1 + "('#boardGrid .bdw .pad')"); T = "Math.round(__t.rt.t[0])"
        P = {1: a}; await touch('touchStart', P); P[1] = (a[0], a[1] - 25); await touch('touchMove', P); v1 = await pg.evaluate(T)
        P[2] = j; await touch('touchStart', P); P[1] = (a[0], a[1] - 45); await touch('touchMove', P); P[1] = (a[0], a[1] - 50); await touch('touchMove', P); v2 = await pg.evaluate(T)
        check('376 a held slider follows its finger after a joystick is touched' + at, v1 > 5 and v2 > v1 + 8, [v1, v2])
        P[2] = (j[0], j[1] - 30); await touch('touchMove', P); check('376 both work at the same time' + at, await pg.evaluate("Math.abs(__t.rt.t[2])+Math.abs(__t.rt.t[4])") > 5)
        await touch('touchEnd', {}); await pg.wait_for_timeout(300); check('376 both let go: everything back to 0' + at, await pg.evaluate("__t.rt.t.slice(0,6).every(v=>!v)")); check('376 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 376: the yellow cab, a look of the board (approved sketch mk6-kokpit-3-meter, meter 1)
EX376 = [{'k': 's', 'c': 0, 'w': 1, 'v': True, 'g': [0, 0, 7, 24]}, {'k': 'd', 'c': 2, 'd': 5, 'e': 3, 'f': 4, 'm': 'axis', 'w': 2, 'g': [7, 0, 34, 24]}, {'k': 's', 'c': 1, 'w': 1, 'v': True, 'g': [41, 0, 7, 24]}]
MID376 = "(s=>{var e=document.querySelector(s),r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]})"
OUT376 = "__t.rt.t.slice(0,6).map(Math.round)"


async def opened376(b, w, h, board=EX376, cab='y', anim='on', hubs=(0, -1, -1), names=('Left', 'Right', 'Boom', 'Bucket', 'Swing', 'Arm'), extra=None, setup='', font=0, link=True, route=None):
    cfg = {'layout': 'board', 'hubs': list(hubs), 'hubT': [6, 6, 6], 'board': board, 'dgv': 2, 'ch': [{'name': n, 'kind': 'slider'} for n in names]}
    if cab: cfg['cab'] = cab
    cfg.update(extra or {}); st = {'active': 'm1', 'profiles': [{'id': 'm1', 'name': 'Excavator', 'cfg': cfg}, {'id': 'm2', 'name': 'Car', 'cfg': {'layout': 'board', 'hubs': [0, -1, -1], 'board': [], 'dgv': 2}}], 'prefs': {'seen': True, 'wn': 9999, 'anim': anim}}
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = await ctx.new_page(); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e)[:200]))
    await pg.add_init_script(STUB + "if(!localStorage.getItem('mk6v2')){localStorage.setItem('mk6v2'," + json.dumps(json.dumps(st)) + ");localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999')}" + setup)
    await pg.route('**/*', route or (lambda r: r.abort() if r.request.url.startswith('http') else r.continue_()))
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(e=>e.remove())")
    if font: await pg.add_style_tag(content='html{-webkit-text-size-adjust:%d%%!important}' % font)
    if link: await pg.evaluate("mk6Go('home');var c=document.getElementById('hubConn');c&&c.click();onHubState('ready')"); await pg.wait_for_timeout(400)
    await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.wait_for_timeout(700); cdp = await ctx.new_cdp_session(pg)
    async def touch(kind, pts=None, wait=70): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in (pts or {}).items()]}); await pg.wait_for_timeout(wait)
    return ctx, pg, touch
def slid(w, h, c, v): return (c[0] + v, c[1])  # build 389 ("Dua slider disusun di sebelah atas kanan", "Buat perubahan juga pada screen potrait"): the sliders of Pro yellow lie, both ways of the phone, and right is forward
SIZES376 = ((805, 360, 0), (873, 393, 0), (360, 805, 0), (393, 873, 0), (310, 690, 112), (690, 310, 112))


async def t_b376_stop(b):
    """What stops the motors on the cards stops them in the cab: a lost hub, another page, the phone turned, the app in the background, Exit."""
    HID = "Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('blur'))"
    for w, h in ((805, 360), (360, 805)):
        for name, act in (('a lost hub', "onHubState('error')"), ('the Home page', "mk6Go('home')"), ('the app in the background', HID), ('another model', "__t.switchProfile('m2')"), ('the phone turned', None), ('Exit full screen', "document.getElementById('dbExit').click()")):
            if name.startswith('Exit') and h > w: continue
            ctx, pg, touch = await opened376(b, w, h); at = ', %s (%dx%d)' % (name, w, h); L, S = await pg.evaluate(MID376 + "('.cab-p0')"), await pg.evaluate(MID376 + "('.cab-s1 .bdv')")
            await touch('touchStart', {1: L[:2]}); await touch('touchMove', {1: (L[0], L[1] - 30)}); await touch('touchStart', {1: (L[0], L[1] - 30), 2: S[:2]}); await touch('touchMove', {1: (L[0], L[1] - 30), 2: slid(w, h, S, 40)}); o = await pg.evaluate(OUT376); check('376 two controls run' + at, o[2] > 5 and o[1] > 5, o)
            if act: await pg.evaluate(act)
            else: await pg.set_viewport_size({'width': h, 'height': w})
            await pg.wait_for_timeout(700); HELD = name in ('a lost hub', 'the Home page', 'the app in the background')  # Android takes the fingers away then; until it does, the cards keep the value too
            if HELD: await touch('touchCancel')
            await pg.wait_for_timeout(300); o = await pg.evaluate("__t.rt.t.map(Math.round)"); check('376 every port at 0 after' + at, not any(o), o[:8])
            if not HELD: await touch('touchCancel')
            await pg.wait_for_timeout(200)
            if not act: check('376 the cab is there the other way round' + at, await pg.evaluate("document.documentElement.classList.contains(innerWidth>innerHeight?'cab-l':'cab-u')&&!!document.querySelector('.cab-x')"))
            if name == 'the Home page': check('376 Home looks as always' + at, h < w or await pg.evaluate("document.querySelector('header.bar').getBoundingClientRect().height>40"))
            check('376 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b376_pick(b):
    """The choice stands in Model settings. The cab asks for the Excavator controls, Edit shows the cards, and Cards brings them back as they were."""
    ctx, pg, touch = await opened376(b, 360, 805, [{'k': 's', 'c': 0, 'w': 2, 'g': [0, 0, 16, 6]}], cab='', link=False)
    await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(400); Y = "document.querySelector('#lookSeg [data-cab=p]')"
    check('376 Model settings: Cards is on', await pg.evaluate("document.querySelector('#lookSeg [data-cab=\"\"]').getAttribute('aria-pressed')") == 'true'); await pg.evaluate(Y + '.click()'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.cab||'',__t.C.board.length,document.querySelector('.ck-sh .ck-go').textContent]"); check('376 another board: it says what the cab needs and changes nothing', r == ['', 1, 'Use Excavator'], r)
    await pg.evaluate("document.querySelector('.ck-sh .ck-go').click()"); await pg.wait_for_timeout(300); r = await pg.evaluate("[__t.C.cab,__t.C.board.map(o=>o.k).join()]"); check('376 Use Excavator gives the controls and the cab', r == ['p', 's,s,d,e'], r)  # 397: with an E-Stop
    await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); check('376 the cab is on Drive', await pg.evaluate("!!document.querySelector('.cab-x')")); await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(300)
    check('376 Edit board shows the cards', await pg.evaluate("!document.querySelector('.cab-x')&&!document.documentElement.classList.contains('cab-on')")); await pg.evaluate("document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(300); check('376 Done brings the cab back', await pg.evaluate("!!document.querySelector('.cab-x')"))
    await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); check('376 the choice stays after a restart', await pg.evaluate("!!document.querySelector('.cab-x')"))
    await pg.evaluate("mk6Go('medit');document.querySelector('#lookSeg [data-cab=\"\"]').click()"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400); check('376 Cards: the cab is gone without a trace', await pg.evaluate("!document.querySelector('.cab-x,.cab-mnu')&&!/cab/.test(document.documentElement.className)&&!('cab' in __t.C)")); check('376 pick: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    # a program's values, the menu of the three dots, and Animations Off
    PG = [{'id': 'q1', 'name': 'Dig', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [], 'z': None, 'mk': []}, 'pg': {'v': 1, 'va': ['speed'], 's': [{'x': 10, 'y': 10, 'h': 1, 's': [{'t': 'var', 'n': 'speed', 'w': {'a': '60'}}, {'t': 'wait', 'd': 9}]}]}}]
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, anim='off', extra={'seq': PG}); at = ' (%dx%d)' % (w, h); await pg.evaluate("__t.runSeq('q1')"); await pg.wait_for_timeout(500); v = await pg.evaluate("(()=>{var e=document.querySelector('.cab-vals #pgVals'),p=document.querySelector('.cab-cam').getBoundingClientRect();if(!e) return 0;var r=e.firstChild.getBoundingClientRect();return [e.textContent,r.top>p.top&&r.bottom<=p.bottom&&r.left>=p.left]})()")
        check("376 a program's values stand on the screen of the cab" + at, v and v[0].startswith('speed60') and v[1], v); await pg.evaluate("__t.stopPlay()"); L = await pg.evaluate(MID376 + "('.cab-p0')"); await touch('touchStart', {1: L[:2]}); await touch('touchMove', {1: (L[0], L[1] - 40)}, 120)
        check('376 Animations Off: the meter is there at once' + at, await pg.evaluate("(c=>{var e=[...document.querySelectorAll('.pr-pc')].find(e=>+e.getAttribute('data-c')===c);return e&&e.classList.contains('on')&&+e.querySelector('.pr-v').textContent===Math.round(Math.abs(__t.rt.t[c]))})(2)")); await touch('touchEnd', wait=200)
        if w > h:
            q = await pg.evaluate(MID376 + "('#dbMore')"); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=300); r = await pg.evaluate("[...document.querySelectorAll('.cab-mm>*')].map(e=>e.tagName==='SELECT'?e.selectedOptions[0].textContent:e.textContent)"); check('376 the three dots open the rows of the sketch', r[:4] == ['Exit full screen', 'Excavator', 'Edit board', 'Programs'], r)
            await pg.evaluate("document.querySelector('.cab-mm>button').click()"); await pg.wait_for_timeout(400); check('376 Exit full screen leaves the cab for the cards', await pg.evaluate("!document.querySelector('.cab-x')&&!document.documentElement.classList.contains('dash')"))
        check('376 menu: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b376_cam(b):
    """The picture on the screen: this phone's camera and an old phone over WiFi, through the Camera widget's own code, and the words when the picture is lost."""
    b2 = await b.browser_type.launch(**dict({'executable_path': os.environ['MK6_CHROME']} if os.environ.get('MK6_CHROME') else {}, args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])); JPG = open(os.path.join(HERE, '..', '..', 'app/src/main/assets/img/knob.webp'), 'rb').read(); up = {'on': True, 'vid': 0}
    async def route(r):
        u = r.request.url
        if not u.startswith('http'): return await r.continue_()
        if '192.168.1.20' not in u or not up['on']: return await r.abort()
        up['vid'] += '/video' in u; await r.fulfill(status=200, body=JPG, headers={'content-type': 'image/webp', 'cache-control': 'no-store'})
    ST = "(()=>{var b=document.querySelector('.cab-x'),m=document.querySelector('.cab-msg');return [b.classList.contains('cab-live')?'live':b.classList.contains('cab-lost')?'lost':b.classList.contains('cab-wait')?'wait':'off',document.querySelector('.cab-chp s').textContent,getComputedStyle(m).display==='none'?'':m.textContent]})()"
    for w, h in ((805, 360), (310, 690)):
        up.update(on=True); ctx, pg, touch = await opened376(b2, w, h, route=route); at = ' (%dx%d)' % (w, h); check('376 no camera is asked for by itself' + at, (await pg.evaluate(ST))[:2] == ['off', '3D'], await pg.evaluate(ST))
        async def tap(s, wait=300): q = await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=wait)
        await tap('.cab-hot'); await tap('.cab-pk button:nth-of-type(2)', 1500); s = await pg.evaluate(ST); check("376 this phone's camera is on the screen" + at, s == ['live', 'This phone', ''] and await pg.evaluate("document.querySelector('.cab-cw video').videoWidth>0"), s)
        await pg.evaluate("document.querySelector('.cab-cw video').srcObject.getTracks()[0].stop()"); await pg.wait_for_timeout(500); s = await pg.evaluate(ST); check('376 the camera of the phone is taken away: it says so' + at, s[0] == 'lost' and s[2].startswith('Camera picture lost. The controls still work'), s)
        await tap('.cab-pk button:nth-of-type(3)'); check('376 the phone camera is off again' + at, await pg.evaluate("!document.documentElement.classList.contains('cam-live')")); await pg.fill('.cab-pk input', '192.168.1.20:8080'); await pg.wait_for_timeout(1600); s = await pg.evaluate(ST); check('376 the old phone is on the screen' + at, s == ['live', 'WiFi', ''], s)
        fit = await pg.evaluate("(()=>{var r=document.querySelector('.cab-pk').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()"); check('376 the list of pictures fits the screen' + at, fit); await tap('.cab-pk .cab-ok'); await pg.wait_for_timeout(2600)
        up['on'] = False; L = await pg.evaluate(MID376 + "('.cab-p0')"); await touch('touchStart', {1: L[:2]}); await touch('touchMove', {1: (L[0], L[1] - 30)}); await pg.wait_for_timeout(5200); s = await pg.evaluate(ST); o = await pg.evaluate(OUT376); check('376 the old phone goes away: the frozen picture is not shown as live' + at, s[0] == 'lost' and s[1] == 'No picture' and s[2].startswith('Camera picture lost'), s)
        check('376 the controls go on without a picture' + at, o[2] > 5, o); await touch('touchEnd'); up['on'] = True; await (tap('.cab-msg', 900) if w > h else pg.wait_for_timeout(5500)); s = await pg.evaluate(ST); check('376 the picture comes back, %s%s' % ('with a tap' if w > h else 'by itself', at), s[0] == 'live', s)
        await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(1200); check('376 no camera behind another page' + at, w > h or await pg.evaluate("!document.querySelector('.cab-cw img[src]')")); check('376 camera: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await b2.close()


async def t_b376_light(b):
    """The hub's words on the dark screen of the cab can be read in the Light theme and with High contrast too."""
    LUM = "(()=>{var L=c=>{var m=c.match(/[\\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*m[0]+.7152*m[1]+.0722*m[2]};return [...document.querySelectorAll('#v2Pill .pring b,#v2Pill .ptx,#v2Pill .pbat')].filter(e=>e.getClientRects().length).map(e=>[e.className||'ring',+((L(getComputedStyle(e).color)+.05)/.0535).toFixed(1)])})()"
    for w, h in ((360, 805), (805, 360)):
        for ui, hc in (('light', False), ('light', True), ('dark', True)):
            for st in ('ready', 'error'):
                ctx, pg, touch = await opened376(b, w, h); await pg.evaluate("p=>{__t.store.prefs.ui=p[0];__t.store.prefs.hc=p[1];onHubState(p[2]);mk6Go('drive')}", [ui, hc, st]); await pg.wait_for_timeout(600); r = await pg.evaluate(LUM)
                check('376 the hub status is readable, %s%s, %s (%dx%d)' % (ui, ' high contrast' if hc else '', st, w, h), len(r) >= 3 and all(v >= 4.5 or (n == 'ring' and st == 'error' and v >= 3) for n, v in r), r); await ctx.close()


# ---- build 377 (the owner: "Bina Cara 1"): the strip beside the front camera carries the keys, from the approved sketch mk6-lubang-kamera ----
async def t_b377_layout1(b): await layout375(b, 360, 805, 'dark', 'on', .9, hole='360x805')
async def t_b377_layout2(b): await layout375(b, 805, 360, 'light', 'off', .9, hole='805x360')
async def t_b377_layout3(b): await layout375(b, 805, 360, 'dark', 'on', .9, hole='805x360r')
async def t_b377_layout4(b): await layout375(b, 393, 873, 'light', 'off', hole='393x873')
async def t_b377_layout5(b): await layout375(b, 873, 393, 'dark', 'on', hole='873x393')


async def t_bug377_hole(b):
    """375: "Lubang Camera depan ... Mcm mana nak optimize kan ruang": beside the front camera a strip as wide as the phone stayed empty, upright and sideways. No test screen had a hole, so no check saw it."""
    VA = [{'t': 'var', 'n': 'speed', 'w': {'a': '60'}}, {'t': 'wait', 'd': 9}]
    for w, h, hole, how, least in ((360, 805, '360x805', 'split', 80), (805, 360, '805x360', 'strip', 86), (805, 360, '805x360r', 'strip', 86), (393, 873, '393x873', 'split', 81), (873, 393, '873x393', 'strip', 87),
                                   (360, 805, 'left', 'lead', 80), (360, 805, 'right', 'trail', 80), (805, 360, 'top', 'strip', 86), (805, 360, 'low', 'strip', 86), (360, 805, 'notch', '', 75), (360, 805, 'none', '', 80), (360, 805, 'old', 'split', 80), (805, 360, 'old-side', 'strip', 86), (360, 805, 'old-notch', '', 75), (320, 640, 'emu', 'trail', 75), (640, 320, 'emu-left', 'strip', 82), (640, 320, 'emu-right', 'strip', 82)):
        at = ' (%dx%d, %s)' % (w, h, hole); ctx, pg, finger = await opened371(b, w, h, 'dark', 'on', VA, hole=hole)
        await pg.evaluate("mk6Back();__t.C.seq[0].pg.va=['speed'];1"); await pg.wait_for_timeout(200); await pg.evaluate(OPEN371); await pg.wait_for_function("!!__t.pge().ws", timeout=9000); await pg.wait_for_timeout(500)
        r = await pg.evaluate(ROOM375); k = await pg.evaluate(KEYS375); c = await pg.evaluate("__t.pge().el.dataset.cut||''")
        check('377 camera hole: the keys stand beside it, none under it, the program has the room' + at, c == how and r['share'] >= least and r['l'] >= 6 and 4 <= r['t'] <= 40 and not k, [c, r, k])
        q = await pg.evaluate("[...document.querySelectorAll('.pge-top button,.pge-find')].filter(e=>e.getClientRects().length).map(e=>{var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,n=0,m=0,h=(a,b)=>{var t=document.elementFromPoint(a,b);return !!t&&e.contains(t)};while(h(x-n,y)) n++;while(h(x+m,y)) m++;var a=n+m,u=0,d=0;while(h(x,y-u)) u++;while(h(x,y+d)) d++;return [e.getAttribute('aria-label'),a,u+d]})")
        check('377 camera hole: every key is as large as a finger' + at, len(q) >= 5 and all(x[1] >= 42 and x[2] >= 39 for x in q), q)
        await press372(pg, finger, '.pge-run', wait=900); k = await pg.evaluate(KEYS375); r = await pg.evaluate(ROOM375); s = await pg.evaluate("[...document.querySelectorAll('.pgl-t1,.pge-ti,.pge-foot')].map(e=>e.getClientRects().length?e.innerText.replace(/\\s+/g,' ').trim():'').join(' | ')")
        check('377 camera hole: Play, then Pause and Stop beside it, and the values show' + at, await pg.evaluate("__t.S.play?1:0") and not k and r['l'] >= 6 and 4 <= r['t'] <= 40 and 'speed 60' in s, [k, r, s])
        await press372(pg, finger, '.pge-pa'); z = await pg.evaluate("[!!__t.S.play&&!!__t.S.play.paused]"); k = await pg.evaluate(KEYS375)
        # 384: paused and upright, the panel of Step by step stands where the groups are, as drawn; only the groups and Fit, which stands among them, may lie behind it, never a key of the bar
        beh = await pg.evaluate("(()=>{var p=document.querySelector('.st-p');if(!p) return [];var s=p.getBoundingClientRect();return [...document.querySelectorAll('.pge .blocklyToolboxCategory,.pge .pgl-fit')].filter(e=>{var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return x>s.left&&x<s.right&&y>s.top&&y<s.bottom}).map(e=>(e.getAttribute('aria-label')||e.textContent||e.className).trim())})()"); k = [x for x in k if x.split(' covered by ')[0] not in beh]; await press372(pg, finger, '.pge-run'); z += [await pg.evaluate("!__t.S.play")]; check('377 camera hole: Pause and Stop by finger' + at, z == [True, True] and not k, [z, k])
        # a long name: whole or cut with dots, never over a key; and what is typed shows
        await pg.evaluate("()=>{var n=document.querySelector('.pge-nm');n.focus();n.value='Excavator dig and load it';n.dispatchEvent(new Event('input',{bubbles:true}));n.blur()}"); await pg.wait_for_timeout(300); k = await pg.evaluate(KEYS375); v = await pg.evaluate("(()=>{var e=document.querySelector('.pge-nm').getBoundingClientRect();return [e.left>=0,e.right<=innerWidth,e.width>=56]})()"); check('377 camera hole: a long name' + at, not k and all(v), [k, v])
        check('377 camera hole: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b377_flip(b):
    """The phone turned from one side straight to the other: the window keeps its size, only the hole moves. And what lies on the screen beside the strip: Ask Claude's check, a message, the size of the blocks, the keyboard."""
    ctx, pg, finger = await opened371(b, 805, 360, 'dark', 'on', hole='805x360'); IN = "JSON.stringify(__t.C.seq[0].pg)"; p0 = await pg.evaluate(IN)
    async def ok(name, share):
        r = await pg.evaluate(ROOM375); k = await pg.evaluate(KEYS375); check('377 flip: ' + name, r['share'] >= share and 6 <= r['l'] <= 40 and 4 <= r['t'] <= 40 and not k, [r, k])
    await ok('the hole on the left', 86); await hole377(pg, '805x360r'); await pg.evaluate("mk6Cutout()"); await pg.wait_for_timeout(700); await ok('turned: the hole on the right, the program came along', 86)
    await press372(pg, finger, '.pge .blocklyToolboxCategoryContainer:nth-child(2)'); await hole377(pg, '805x360'); await pg.evaluate("mk6Cutout()"); await pg.wait_for_timeout(700); await ok('and back, with the list open', 52); check('377 flip: the list is open', (await pg.evaluate(ROOM375))['open']); check('377 flip: the same program', await pg.evaluate(IN) == p0)
    await press372(pg, finger, '.pgl-x'); PL = "[...document.querySelectorAll('.pge-top,.pge .blocklyToolbox,.pge-top button')].map(e=>{var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round).join()}).join(' ')"
    for side in ('805x360', '805x360r'):
        await hole377(pg, side); await pg.evaluate("mk6Cutout()"); await pg.wait_for_timeout(600); a = ' ' + side
        a0 = await pg.evaluate(PL); await pg.evaluate("document.querySelector('.pge-nm').focus()"); await pg.set_viewport_size({'width': 805, 'height': 170}); await pg.wait_for_timeout(500); a1 = await pg.evaluate(PL); await pg.evaluate("document.activeElement.blur()"); await pg.set_viewport_size({'width': 805, 'height': 360}); await pg.wait_for_timeout(700); check('377 flip: the keyboard moves nothing' + a, a0 == a1 == await pg.evaluate(PL), [a0, a1])
        await press372(pg, finger, '.pgl-fit', wait=300); z = await pg.evaluate("(()=>{var r=document.querySelector('.pgl-pc').getBoundingClientRect(),n=document.querySelector('.pgl-nm').getBoundingClientRect(),k=document.querySelector('.pge-top').getBoundingClientRect();return [r.top>=n.bottom,r.right<=(k.left>9?k.left:innerWidth)]})()"); check('377 flip: the size of the blocks shows under the name' + a, all(z), z); await press372(pg, finger, '.pgl-fit')
    await pg.evaluate("()=>{for(var i=0;i<3&&__t.pge().el;i++) mk6Back();window.__cb='```\\nprogram(\"Square\")\\nstart():\\n  repeat(4):\\n    wait(1)\\n  wait(3)\\nend\\n```';MK6Bridge.clipWrite=()=>true;MK6Bridge.clipRead=()=>__cb;MK6Bridge.openClaude=()=>1;__t.cl.open()}"); await pg.wait_for_timeout(500); await pg.evaluate("[...document.querySelectorAll('.cl-b')].find(e=>/Paste/.test(e.textContent)).click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=9000); await pg.wait_for_timeout(700)
    for side in ('805x360r', '805x360'):
        await hole377(pg, side); await pg.evaluate("mk6Cutout()"); await pg.wait_for_timeout(500); r = await pg.evaluate(ROOM375); k = await pg.evaluate(KEYS375); x = await pg.evaluate("[...document.querySelectorAll('.cl-k .cl-b')].map(e=>{var r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&e.contains(t)})"); check("377 flip: Ask Claude's check beside the strip " + side, r['l'] >= 6 and 4 <= r['t'] <= 40 and not k and x == [True, True], [r, k, x])
    check('377 flip: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 377: what the owner found in the yellow cab on his phone (his video of build 376), on his own board: sliders Arm and Swing, sticks Left/Right track and Boom/Bucket
AZ377 = [{'k': 's', 'c': 5, 'w': 1, 'v': True, 'g': [0, 0, 7, 24]}, {'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2, 'g': [7, 0, 34, 24]}, {'k': 's', 'c': 4, 'w': 1, 'v': True, 'g': [41, 0, 7, 24]}]
NM377 = ('Left track', 'Right track', 'Boom', 'Bucket', 'Swing', 'Arm')
async def spots377(pg): return [await pg.evaluate(MID376 + '(' + json.dumps(s) + ')') for s in ('.cab-p0', '.cab-p1', '.cab-s0 .bdv', '.cab-s1 .bdv', '.cab-e .dw-es')]


# what a locked cab shows: the key pressed and lit, no badge, no darker control, no message
CLEAN378 = "(k=>{var t=document.getElementById('toast'),v=e=>e.getClientRects().length>0;return [document.querySelector(k).getAttribute('aria-pressed'),document.querySelector('.pr-ky[data-key=lock]').classList.contains('on'),[...document.querySelectorAll('.cab-bg')].filter(v).length,document.querySelectorAll('.cab-dm').length,t&&t.classList.contains('show')?t.textContent:'']})"


async def t_bug377_lock(b):
    """376: "Lock tidak mengunci": the lock key said that the controls ignore touches, but the cab's own rules gave the sticks and sliders every touch, so the motors ran. The outputs are read here, not the rules. The same rules let a finger through while a program holds a control, and on a hub that is left out."""
    for w, h in ((805, 360), (360, 805), (393, 873), (690, 310)):
        ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, anim='off' if w == 393 else 'on'); at = ' (%dx%d)' % (w, h); L, R, S0, S1, ES = await spots377(pg); KEY = '#dbLock' if w > h else '#bdLock'
        await pg.evaluate("window.__most=0;(function f(){__most=Math.max(__most,...__t.rt.t.map(Math.abs));requestAnimationFrame(f)})()")
        async def push(c, dx, dy): await touch('touchStart', {1: c[:2]}); await touch('touchMove', {1: (c[0] + dx * .5, c[1] + dy * .5)}); await touch('touchMove', {1: (c[0] + dx, c[1] + dy)}, 260); o = await pg.evaluate(OUT376); await touch('touchEnd', wait=200); return o
        async def tap(s): q = await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=350)
        ALL = ((L, 20, -30), (R, -20, 30), (S0, 40, 0), (S1, -40, 0)); free = [await push(*x) for x in ALL]; check('377 unlocked: all four controls drive' + at, all(any(o) for o in free), free)
        await tap(KEY); check('377 the lock key locks' + at, await pg.evaluate('!!__t.store.prefs.bdlock')); await pg.evaluate('__most=0'); got = [await push(*x) for x in ALL]
        for c in (S0, S1): await touch('touchStart', {1: slid(w, h, c, 50)}); await touch('touchEnd')  # a tap on the rail makes a slider jump
        check('377 locked: no stick and no slider moves an output' + at, not await pg.evaluate('__most') and not any(any(o) for o in got), [await pg.evaluate('__most'), got])
        s = await pg.evaluate(CLEAN378 + '(' + json.dumps(KEY) + ')'); check('378 locked, and all four controls tried: only the lit key says so, no sign, no message, no darker control' + at, s == ['true', True, 0, 0, ''], s)
        await touch('touchStart', {1: ES[:2]}); await touch('touchEnd', wait=300); check('377 locked: E-Stop still works' + at, await pg.evaluate('__t.S.estop')); await touch('touchStart', {1: ES[:2]}); await touch('touchEnd', wait=300); check('377 locked: and releases' + at, not await pg.evaluate('__t.S.estop'))
        await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(900); q = await spots377(pg); await pg.evaluate('__most=0'); got = [await push(*x) for x in ((q[0], 20, -30), (q[1], -20, 30), (q[2], 40, 0), (q[3], -40, 0))]; check('377 locked, and the phone turned: still locked' + at, not await pg.evaluate('__most'), got)
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(900); await tap(KEY); check('377 the lock key unlocks' + at, not await pg.evaluate('!!__t.store.prefs.bdlock')); free = [await push(*x) for x in ALL]; check('377 unlocked again: all four drive, nothing is marked' + at, all(any(o) for o in free) and await pg.evaluate("[...document.querySelectorAll('.cab-bg')].every(e=>!e.getClientRects().length)"), free)
        check('377 lock: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug377_held(b):
    """The other two guards of the cards count in the cab as well: a control that a running program holds, and one whose hub is left out ("Drive without Hub 2")."""
    PG = [{'id': 'q1', 'name': 'Dig', 'loop': False, 'reps': 1, 'speed': 1, 'delay': 0, 'tk': {'b': [], 'l': [], 'z': None, 'mk': []}, 'fr': True, 'pg': {'v': 1, 's': [{'x': 10, 'y': 10, 'h': 1, 's': [{'t': 'run', 'c': 5, 'p': 30, 'd': 8, 'e': 0}]}]}}]
    ST = "[...document.querySelectorAll('.cab-bg')].map(e=>e.getClientRects().length?e.className.replace(/cab-bg|on(?= )| /g,'')+':'+e.textContent:'')"
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, extra={'seq': PG}); at = ' (%dx%d)' % (w, h); L, R, S0, S1, ES = await spots377(pg)
        await pg.evaluate("__t.runSeq('q1')"); await pg.wait_for_timeout(700); s = await pg.evaluate(ST); own = await pg.evaluate("[...document.querySelectorAll('#boardGrid>.bdw')].map(e=>e.classList.contains('b7-own'))"); f = await pg.evaluate("__t.S.play&&__t.S.play.fr?1:0")
        await touch('touchStart', {1: S0[:2]}); await touch('touchMove', {1: (S0[0], S0[1] + 45)}, 250); o = await pg.evaluate(OUT376); await touch('touchEnd')
        check('377 a program holds Arm: the finger does not take it' + at, 25 <= o[5] <= 35, [o, own, f]); check('377 and the slider says Program' + at, 'own' in s[2] and 'Program' in s[2] and f and s[:2] == ['', ''] and s[3] == '', s); await pg.evaluate("__t.stopPlay()"); await pg.wait_for_timeout(400); check('377 the program is over: nothing says so any more' + at, not any(await pg.evaluate(ST))); await ctx.close()
        BD = [dict(x) for x in AZ377]; BD[2]['c'] = 7; ctx, pg, touch = await opened376(b, w, h, BD, hubs=(0, 1, -1), names=NM377 + ('G', 'Swing')); L, R, S0, S1, ES = await spots377(pg); await pg.evaluate("__t.S.skip={1:1};window.__bdGen=(window.__bdGen||0)+1"); await pg.wait_for_timeout(1300)
        await touch('touchStart', {1: S1[:2]}); await touch('touchMove', {1: (S1[0], S1[1] - 45)}, 250); o = await pg.evaluate("Math.round(__t.rt.t[7])"); await touch('touchEnd'); s = await pg.evaluate(ST); check('377 a hub that is left out: its slider does nothing and says so' + at, o == 0 and s[:3] == ['', '', ''] and 'off' in s[3], [o, s]); check('377 held: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug377_parts(b):
    """376: "bila anda tolak Arm, anak panah trek yang menyala. Bila trek bergerak, tiada tanda langsung": the tracks were always the two sliders. Each channel moves its own part of the machine and no other, by its name; without names by the places of the Excavator template."""
    NO = ('', '', '', '', '', ''); ALL = ('tracks', 'tracks', 'b', 'k', 's', 'a')
    for board, names, want in ((AZ377, NM377, ALL), (EX376, ('Left', 'Right', 'Boom', 'Bucket', 'Swing', 'Arm'), ALL), (EX376, NO, ALL), (AZ377, ('Trek kiri', 'Trek kanan', 'Boom', 'Bucket', 'Swing', 'Arm'), ALL), (AZ377, ('Boom', '', 'Tracks', '', '', 'Stick'), ('b', '', 'tracks', 's', '', 'a'))):
        ctx, pg, touch = await opened376(b, 805, 360, board, names=names); at = ' (%s)' % ', '.join(n or '-' for n in names); await pg.evaluate("__x3.again({force:1,nd:1,fix:1})"); await pg.wait_for_function("!!document.querySelector('.cab-3d')", timeout=20000); await pg.wait_for_timeout(300); P = "(()=>{var p=__x3.pose();return {b:p.b,a:p.a,k:p.k,s:p.s,l:p.l,r:p.r}})()"
        for c in range(6):
            for v in (60, -60):
                if not want[c]: continue
                a = await pg.evaluate(P); await pg.evaluate("([c,v])=>{__t.rt.t[c]=v}", [c, v]); await pg.wait_for_timeout(450); await pg.evaluate("c=>{__t.rt.t[c]=0}", c); await pg.wait_for_timeout(450); q = await pg.evaluate(P); d = {'tracks' if k in 'lr' else k for k in q if abs(q[k] - a[k]) > (.5 if k in 'bak' else .03)}
                check('377 parts: channel %s at %d moves its own part only%s' % ('ABCDEF'[c], v, at), d == {want[c]}, [d, want[c], a, q])
        check('377 parts: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug377_dials(b):
    """376: the dials changed sides with whichever control was pushed first, and lay over each other while one set gave way to another. The yellow cab is gone since 389; its two faults are looked for at the meters of Pro yellow: each port has its place, whatever was pushed first, and no two are ever drawn over each other."""
    REC = "window.__ov=[];(function f(){var l=[...document.querySelectorAll('.pr-pc')].filter(e=>+getComputedStyle(e).opacity>.04).map(e=>{var t=[...e.querySelectorAll('text')].filter(x=>x.textContent&&x.getClientRects().length).map(x=>x.getBoundingClientRect());return [e.getAttribute('data-c'),Math.min(...t.map(r=>r.left)),Math.max(...t.map(r=>r.right)),Math.min(...t.map(r=>r.top)),Math.max(...t.map(r=>r.bottom))]});l.forEach((a,i)=>l.slice(i+1).forEach(c=>{var x=Math.min(a[2],c[2])-Math.max(a[1],c[1]),y=Math.min(a[4],c[4])-Math.max(a[3],c[3]);if(x>1.5&&y>1.5&&__ov.length<9) __ov.push(a[0]+c[0]+' '+Math.round(x))}));requestAnimationFrame(f)})()"
    SEE = "[...document.querySelectorAll('.pr-pc')].filter(e=>+getComputedStyle(e).opacity>.5).map(e=>['ABCDEF'[+e.getAttribute('data-c')],Math.round(e.getBoundingClientRect().left),Math.round(e.getBoundingClientRect().top)])"
    for w, h, anim in ((805, 360, 'on'), (360, 805, 'on'), (690, 310, 'off')):
        ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, anim=anim); at = ' (%dx%d, Animations %s)' % (w, h, anim); await pg.evaluate(REC); home = {}
        async def put(**k): await pg.evaluate("o=>{for(var c in o) __t.rt.t['ABCDEF'.indexOf(c)]=o[c]}", k)
        for c in 'ABCDEF':
            await put(**{c: 50}); await pg.wait_for_timeout(300); s = await pg.evaluate(SEE); check('377 meters: %s alone%s' % (c, at), [x[0] for x in s] == [c], s); home[c] = s[0][1:] if s else None; await put(**{c: 0}); await pg.wait_for_timeout(300)
        check('377 meters: every port has a place of its own' + at, len(set(map(tuple, home.values()))) == 6, home)
        for first, then in (('D', 'C'), ('C', 'D'), ('B', 'A'), ('A', 'B'), ('A', 'F'), ('E', 'C'), ('C', 'A')):
            await put(**{first: 60}); await pg.wait_for_timeout(300); await put(**{then: -40}); await pg.wait_for_timeout(300); s = await pg.evaluate(SEE); check('377 meters: %s, then %s: both in their own places%s' % (first, then, at), {x[0]: x[1:] for x in s} == {k: home[k] for k in (first, then)}, [s, home]); await put(A=0, B=0, C=0, D=0, E=0, F=0); await pg.wait_for_timeout(300)
        for wait in (0, 60, 160, 300):
            await put(A=70, B=40); await pg.wait_for_timeout(300); await put(A=0, B=0); await pg.wait_for_timeout(wait); await put(F=-90); await pg.wait_for_timeout(300); s = await pg.evaluate(SEE); check('377 meters: Arm after the tracks, %d ms later: Arm alone%s' % (wait, at), [x[0] for x in s] == ['F'], s); await put(F=0); await pg.wait_for_timeout(300)
        check('377 meters: no two were ever drawn over each other' + at, not await pg.evaluate('__ov'), await pg.evaluate('__ov')); check('377 meters: gone again at rest' + at, await pg.evaluate(SEE) == []); check('377 meters: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug378_estop(b):
    """377 and before, on the cards: a locked board gave no touch to any widget, E-Stop included, so only Volume Up could stop a motor that kept running. The outputs are read. Everything else on the board stays locked."""
    BD = [{'k': 's', 'c': 0, 'w': 1, 'v': True, 'st': 1, 'g': [0, 0, 7, 24], 'gp': [0, 0, 7, 20]}, {'k': 'd', 'c': 2, 'd': 5, 'e': 3, 'f': 4, 'm': 'axis', 'w': 2, 'g': [7, 0, 24, 24]}, {'k': 'e', 'w': 1, 'g': [31, 4, 10, 14]}, {'k': 't', 'c': 1, 'w': 1, 'g': [41, 0, 7, 12]}]
    for w, h, ui in ((805, 360, 'dark'), (360, 805, 'dark'), (873, 393, 'light'), (393, 873, 'light'), (690, 310, 'dark'), (310, 690, 'dark')):
        ctx, pg, touch = await opened376(b, w, h, BD, cab=None); at = ' (%dx%d)' % (w, h); KEY = '#dbLock' if w > h else '#bdLock'
        if ui == 'light': await pg.evaluate("document.documentElement.dataset.ui='light'")
        async def at_(s): await pg.evaluate("s=>{var e=document.querySelector(s),r=e.getBoundingClientRect();if(r.bottom>innerHeight-90||r.top<70) e.scrollIntoView({block:'center'})}", s); await pg.wait_for_timeout(250); return await pg.evaluate(MID376 + '(' + json.dumps(s) + ')')
        async def tap(s): q = await at_(s); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=350)
        E = '#boardGrid .dw-es'; pic = "(s=>{var c=getComputedStyle(document.querySelector(s));return [c.opacity,c.filter,c.backgroundImage,c.boxShadow].join()})('%s')" % E; p0 = await pg.evaluate(pic)
        await tap(KEY); check('378 cards: the lock key locks' + at, await pg.evaluate("!!__t.store.prefs.bdlock&&!document.documentElement.classList.contains('cab-on')")); check('378 cards: E-Stop looks the same on a locked board' + at, await pg.evaluate(pic) == p0)
        await pg.evaluate("__t.rt.t[1]=60"); await pg.wait_for_timeout(120); run = await pg.evaluate(OUT376); await tap(E); o = await pg.evaluate(OUT376); check('378 cards locked: E-Stop by finger stops a motor that runs' + at, run[1] == 60 and await pg.evaluate('__t.S.estop') and not any(o), [run, o])
        await tap(E); check('378 cards locked: E-Stop lets go with a second tap' + at, not await pg.evaluate('__t.S.estop'))
        await pg.evaluate("window.__most=0;(function f(){__most=Math.max(__most,...__t.rt.t.map(Math.abs));requestAnimationFrame(f)})()")
        for s in ('#boardGrid .bdw[data-k=s] input', '#boardGrid .bdw[data-k=d] .pad', '#boardGrid .bdw[data-k=t]'):
            q = await at_(s); await touch('touchStart', {1: q[:2]}); await touch('touchMove', {1: (q[0] + 4, q[1] - 30)}, 120); await touch('touchEnd', wait=150); await touch('touchStart', {1: (q[0], q[1] + 6)}); await touch('touchEnd', wait=200)
        check('378 cards locked: nothing else moves an output' + at, not await pg.evaluate('__most'), await pg.evaluate('__most'))
        # one finger rests on a stick (it does nothing), the other taps E-Stop; a swipe that starts on E-Stop scrolls the page and stops nothing
        a = await pg.evaluate(MID376 + "('#boardGrid .bdw[data-k=d] .pad')"); q = await pg.evaluate(MID376 + '(' + json.dumps(E) + ')')
        if 0 < a[1] < h and 0 < q[1] < h: await touch('touchStart', {1: a[:2]}); await touch('touchStart', {1: a[:2], 2: q[:2]}); await touch('touchEnd', {1: a[:2]}, 300); await touch('touchEnd', wait=200); check('378 cards locked: E-Stop feels a second finger' + at, await pg.evaluate('__t.S.estop')); await tap(E)
        q = await at_(E); await touch('touchStart', {1: q[:2]}); await touch('touchMove', {1: (q[0], q[1] - 40)}); await touch('touchMove', {1: (q[0], q[1] - 90)}); await touch('touchEnd', wait=300); check('378 cards locked: a swipe over E-Stop does not press it' + at, not await pg.evaluate('__t.S.estop'))
        q = await at_(E); await touch('touchStart', {1: q[:2]}, 900); await touch('touchEnd', wait=300); r = await pg.evaluate("[document.querySelectorAll('.pk-ov,.gedit,.mm-pop').length,document.getElementById('boardGrid').classList.contains('editing')]"); check('378 cards locked: a long press opens nothing' + at, r == [0, False], r)
        if await pg.evaluate('__t.S.estop'): await tap(E)
        await pg.set_viewport_size({'width': h, 'height': w}); await pg.wait_for_timeout(900); await tap(E); check('378 cards locked, and the phone turned: E-Stop works' + at, await pg.evaluate('__t.S.estop&&!!__t.store.prefs.bdlock')); await tap(E)
        check('378 cards: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b378_cab(b):
    """"Buang locked dalam bulatan merah": the five signs he circled are gone from a locked cab, whatever is touched and also while a program runs; the unlocked cab is as it was."""
    for w, h, anim in ((805, 360, 'on'), (360, 805, 'on'), (924, 413, 'off'), (310, 690, 'on')):
        ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, anim=anim); at = ' (%dx%d)' % (w, h); KEY = '#dbLock' if w > h else '#bdLock'; L, R, S0, S1, ES = await spots377(pg)
        LOOKS = "[...document.querySelectorAll('.cab-x img')].map(e=>{var c=getComputedStyle(e);return c.filter+c.opacity}).join()"; a0 = await pg.evaluate(LOOKS)
        await pg.evaluate("window.__say=[];new MutationObserver(()=>{var t=document.getElementById('toast');if(t&&t.classList.contains('show')&&t.textContent) __say.push(t.textContent)}).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})")
        q = await pg.evaluate(MID376 + '(' + json.dumps(KEY) + ')'); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=500)
        for c in (L, R, S0, S1): await touch('touchStart', {1: c[:2]}); await touch('touchMove', {1: slid(w, h, c, 30) if c in (S0, S1) else (c[0] + 5, c[1] - 30)}, 200); await touch('touchEnd', wait=150)
        s = await pg.evaluate(CLEAN378 + '(' + json.dumps(KEY) + ')'); check('378 cab locked: the lit key alone' + at, s == ['true', True, 0, 0, ''], s); y = await pg.evaluate('__say'); check('378 cab locked: no message came and went' + at, not any('ock' in x for x in y), y); check('378 cab locked: the controls keep their colours' + at, await pg.evaluate(LOOKS) == a0)
        await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(250)  # upright the tools stand under the cab, and a swipe on a locked control scrolls to them, as on the cards
        await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=500); check('378 cab unlocked: drives again' + at, not await pg.evaluate('!!__t.store.prefs.bdlock')); await touch('touchStart', {1: S0[:2]}); await touch('touchMove', {1: slid(w, h, S0, 40)}, 260); o = await pg.evaluate(OUT376); await touch('touchEnd'); check('378 cab unlocked: a slider moves its output' + at, o[5] > 10, o); check('378 cab: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 379: the two faults the owner found in 377 ("camera tidak boleh dibuka & peralihan dari yellow cab ke card menyebabkan masalah pada slider") ----
async def turned379(pg, w, h, wait=1100): await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(wait)
async def same379(pg, ref, clip):
    """how far the board on screen is from the picture ref, in parts of the picture where any colour is off by more than 40"""
    from PIL import Image, ImageChops
    import io
    a = Image.open(io.BytesIO(ref)).convert('RGB'); b = Image.open(io.BytesIO(await pg.screenshot(clip=clip))).convert('RGB'); d = ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > 40 else 0); n = sum(1 for v in d.getdata() if v); return round(n / (d.width * d.height), 4)
STILL379 = "()=>{window.__cl=window.__cl||document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#toast,#v2Pill,.cab-msg,.v2-hint,.hintb,[class*=hint]{visibility:hidden!important}'}));return new Promise(r=>setTimeout(r,250))}"


async def t_bug379_turn(b):
    """Sideways the Drive board is on screen whatever page the phone was turned on, but the page's name stayed "medit", "home" and so on, and whatever asked for the page "drive" left the board alone: no sliders were drawn, the meters stood still, the camera never started. So the phone is turned here on every page, with the cards and with the cab, and the board has to look and work as when it was turned on Drive."""
    PAGES = ['home', 'models', 'medit', 'm-ch', 'settings', 'tpl', 's-disp', 's-saf', 's-hub', 's-vib', 's-bat', 's-abt', 'h-hubs', 'h-wire', 'h-cal', 'h-prob', 'h-help', 'h-diag', 'd-rec', 'd-seq', 'd-qa', 'm-pad', 'safety', 'backup']
    BD = AZ377[:1] + [{'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'm': 'axis', 'w': 2, 'g': [7, 0, 24, 24]}, {'k': 'f', 'c': 4, 'w': 1, 'g': [31, 0, 10, 12]}] + AZ377[2:]
    for cab, board in (('', BD), ('y', AZ377)):
        ctx, pg, touch = await opened376(b, 360, 805, board, cab=cab, names=NM377); clip = {'x': 0, 'y': 0, 'width': 805, 'height': 360}; await turned379(pg, 805, 360); await pg.evaluate(STILL379); ref = await pg.screenshot(clip=clip)
        for v in PAGES:
            at = ' (%s, turned on %s)' % ('cab' if cab else 'cards', v); await turned379(pg, 360, 805, 500); await pg.evaluate("v=>mk6Go(v)", v); await pg.wait_for_timeout(350); await turned379(pg, 805, 360); await pg.evaluate(STILL379)
            d = await same379(pg, ref, clip); check('379 turned sideways: the board looks as from Drive' + at, d < .004, d)
            if v not in ('home', 'medit', 'settings', 'd-seq'): continue
            q = await pg.evaluate(MID376 + "('#boardGrid .bdw[data-k=s] .bdv')"); await touch('touchStart', {1: q[:2]}); await touch('touchMove', {1: slid(0, 0, q, 30) if cab else (q[0], q[1] - 30)}); await touch('touchMove', {1: slid(0, 0, q, 55) if cab else (q[0], q[1] - 55)}, 350); o = await pg.evaluate(OUT376); d = await same379(pg, ref, clip); await touch('touchEnd', wait=1300); z = await pg.evaluate(OUT376)
            check('379 a slider drives, the board shows it, and it is 0 again' + at, o[5] > 20 and d > (.002 if cab else .004) and not any(z), [o, d, z])
            if not cab: await pg.evaluate("__t.rt.t[4]=80"); await pg.wait_for_timeout(500); d = await same379(pg, ref, clip); await pg.evaluate("__t.rt.t[4]=0"); await pg.wait_for_timeout(700); check('379 the meter card moves' + at, d > .004, d)
        check('379 turn: no page errors (%s)' % (cab or 'cards'), not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug379_ways(b):
    """Every way out of the cab, several times there and back: Board look, Edit board, Exit full screen, Kids mode, another model, and the phone turned in between. The cards look as before the cab, their sliders and sticks drive, and nothing is left held or running."""
    for w, h, anim in ((805, 360, 'on'), (873, 393, 'off'), (690, 310, 'on')):
        ctx, pg, touch = await opened376(b, w, h, AZ377, cab='', names=NM377, anim=anim); at0 = '%dx%d' % (w, h); L = {'x': 0, 'y': 0, 'width': w, 'height': h}; U = {'x': 0, 'y': 0, 'width': h, 'height': w}; await pg.evaluate(STILL379)
        ref = await pg.screenshot(clip=L); await turned379(pg, h, w); await pg.evaluate("mk6Go('drive')"); await pg.evaluate(STILL379); upr = await pg.screenshot(clip=U); LOOK = "v=>{mk6Go('medit');document.querySelector('#lookSeg [data-cab=\"'+v+'\"]').click()}"
        async def cards(way, side=True, r=None):
            at = ' (%s, %s)' % (way, at0); await pg.evaluate(STILL379); s = await pg.evaluate("[!!document.querySelector('.cab-x,.cab-mnu'),/cab-/.test(document.documentElement.className)]"); check('379 the cab is gone without a trace' + at, s == [False, False], s)
            if side: d = await same379(pg, r or ref, L); check('379 the cards look as before the cab' + at, d < .004, d)
            else: d = await same379(pg, upr, U); check('379 the cards look as before the cab' + at, d < .004, d)
            for sel, dx, ch in (('#boardGrid .bdw[data-k=s] .bdv', 0, 5), ('#boardGrid .pad', 0, 0)):
                q = await pg.evaluate(MID376 + '(' + json.dumps(sel) + ')'); await touch('touchStart', {1: q[:2]}); await touch('touchMove', {1: (q[0], q[1] - 20)}); await touch('touchMove', {1: (q[0], q[1] - 40)}, 260); o = await pg.evaluate(OUT376); await touch('touchEnd', wait=300); z = await pg.evaluate(OUT376); check('379 %s drives and is 0 again%s' % ('ABCDEF'[ch], at), o[ch] > 10 and not any(z), [o, z])
        for n in range(3):
            await pg.evaluate(LOOK, 'p'); await turned379(pg, w, h); check('379 the cab is there (%d, %s)' % (n, at0), await pg.evaluate("!!document.querySelector('.cab-x')")); q = await spots377(pg)
            await touch('touchStart', {1: q[2][:2]}); await touch('touchMove', {1: slid(w, h, q[2], 40)}, 200); o = await pg.evaluate(OUT376); await turned379(pg, h, w); await touch('touchEnd', wait=300); z = await pg.evaluate(OUT376); check('379 the phone turned with a finger on the slider of the cab: 0 once it lets go (%d, %s)' % (n, at0), o[5] > 10 and not any(z), [o, z])
            await pg.evaluate(LOOK, ''); await turned379(pg, w, h); await cards('Board look back to Cards, turned on Model settings, time %d' % (n + 1)); await turned379(pg, h, w)
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400); await cards('and upright on Drive', False); await pg.evaluate(LOOK, 'p'); await pg.evaluate("mk6Go('drive')"); await turned379(pg, w, h)
        await pg.evaluate("onHubState('off')"); await pg.wait_for_timeout(500)  # Edit works only without a hub
        await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400); s = await pg.evaluate("[!!document.querySelector('.cab-x'),[...document.querySelectorAll('#boardGrid .bdw[data-k=s] input')].map(e=>e.getBoundingClientRect().height>60&&e.style.getPropertyValue('--g')!=='')]"); check('379 Edit board: cards with their sliders (%s)' % at0, s[0] is False and len(s[1]) >= 2 and all(s[1]), s)
        await pg.evaluate("document.getElementById('dbEdit').click()"); await pg.wait_for_timeout(400); check('379 Done: the cab again (%s)' % at0, await pg.evaluate("!!document.querySelector('.cab-x')"))
        await pg.evaluate("__t.store.prefs.kid={on:1};__t.syncBoard?__t.syncBoard():onHubState('ready');mk6Go('drive')"); await turned379(pg, h, w); await turned379(pg, w, h)
        if not await pg.evaluate("!!document.querySelector('.cab-x')"): s = await pg.evaluate("[...document.querySelectorAll('#boardGrid .bdw[data-k=s] input')].map(e=>e.getBoundingClientRect().height>60&&e.style.getPropertyValue('--g')!=='')"); check('379 Kids mode: cards with their sliders (%s)' % at0, len(s) >= 2 and all(s), s)
        else: check('379 Kids mode shows the cards (%s)' % at0, False)
        await pg.evaluate("__t.store.prefs.kid=null"); await turned379(pg, h, w); await turned379(pg, w, h); check('379 out of Kids mode: the cab again (%s)' % at0, await pg.evaluate("!!document.querySelector('.cab-x')"))
        await pg.evaluate("document.getElementById('dbExit').click()"); await pg.wait_for_timeout(600); s = await pg.evaluate("[!!document.querySelector('.cab-x'),document.documentElement.classList.contains('dash'),[...document.querySelectorAll('#boardGrid .bdw[data-k=s] input')].map(e=>e.style.getPropertyValue('--g')!=='')]"); check('379 Exit full screen: cards with their sliders (%s)' % at0, s == [False, False, [True, True]], s)
        check('379 ways: no page errors (%s)' % at0, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug379_cam(b):
    """The camera opened from a board that was turned sideways on Model settings, in the cab and as a card. First time with a question that takes a while, then refused, then without any answer: the cab never waits for ever, and a tap starts it afresh."""
    b2 = await b.browser_type.launch(**dict({'executable_path': os.environ['MK6_CHROME']} if os.environ.get('MK6_CHROME') else {}, args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])); ST = "(()=>{var b=document.querySelector('.cab-x'),m=document.querySelector('.cab-msg');return [b.classList.contains('cab-live')?'live':b.classList.contains('cab-lost')?'lost':b.classList.contains('cab-wait')?'wait':'off',document.querySelector('.cab-chp s').textContent,getComputedStyle(m).display==='none'?'':m.textContent]})()"
    # the phone's answer: how long it takes, and what it is
    ASK = "window.__ask={ms:0,no:0,n:0};(()=>{var g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>{__ask.n++;var a=Object.assign({},__ask);return new Promise((r,j)=>{if(a.ms<0) return;setTimeout(()=>a.no?j(new DOMException('no','NotAllowedError')):g(c).then(r,j),a.ms)})}})();"
    up = {'on': True}; JPG = open(os.path.join(HERE, '..', '..', 'app/src/main/assets/img/knob.webp'), 'rb').read()
    async def route(r):
        u = r.request.url
        if not u.startswith('http'): return await r.continue_()
        if '192.168.1.20' not in u: return await r.abort()
        await r.fulfill(status=200, body=JPG, headers={'content-type': 'image/webp', 'cache-control': 'no-store'})
    for w, h in ((805, 360), (690, 310)):
        at = ' (%dx%d)' % (w, h); ctx, pg, touch = await opened376(b2, h, w, AZ377, cab='', names=NM377, setup=ASK, route=route); await pg.evaluate("mk6Go('medit');document.querySelector('#lookSeg [data-cab=p]').click()"); await turned379(pg, w, h)
        async def tap(s, wait=300): q = await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=wait)
        await pg.evaluate("__ask.ms=2500"); await tap('.cab-hot:not(.pr-hot):not(.cab-rst)'); await tap('.cab-pk button:nth-of-type(2)', 700); s = await pg.evaluate(ST); check('379 while the phone asks: Wait, and why' + at, s[1] == 'Wait' and 'Starting' in s[2], s); await pg.wait_for_timeout(3200); s = await pg.evaluate(ST)
        check("379 the look picked in Model settings, the phone turned: this phone's camera opens" + at, s == ['live', 'This phone', ''] and await pg.evaluate("document.querySelector('.cab-cw video').videoWidth>0"), s); await tap('.cab-pk .cab-ok')
        await turned379(pg, h, w); s = await pg.evaluate("[document.documentElement.dataset.v,document.documentElement.classList.contains('cam-live')]"); check('379 upright on Model settings again: no camera behind the page' + at, s == ['medit', False], s); await pg.evaluate("__ask.ms=0"); await turned379(pg, w, h, 1800); s = await pg.evaluate(ST); check('379 sideways again: the picture comes by itself' + at, s[0] == 'live', s)
        await tap('.cab-hot:not(.pr-hot):not(.cab-rst)'); await tap('.cab-pk button:nth-of-type(3)'); await pg.fill('.cab-pk input', '192.168.1.20:8080'); await pg.wait_for_timeout(2000); s = await pg.evaluate(ST); check('379 the old phone over WiFi opens too' + at, s == ['live', 'WiFi', ''], s)
        await pg.evaluate("__ask.no=1"); await tap('.cab-pk button:nth-of-type(2)', 900); s = await pg.evaluate(ST); check('379 refused: it says what to do, no Wait' + at, s[0] == 'lost' and s[1] == 'No picture' and 'not allowed' in s[2], s); await tap('.cab-pk .cab-ok')
        # Android's question takes the app out of sight; back in sight it may not ask by itself again
        n0 = await pg.evaluate("__ask.n"); await pg.evaluate("window.__hid=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid})")
        for _ in range(3): await pg.evaluate("__hid=true;document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(200); await pg.evaluate("__hid=false;document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(900)
        await turned379(pg, h, w); await turned379(pg, w, h); s = await pg.evaluate(ST); n = await pg.evaluate("__ask.n") - n0; check('379 refused: the phone is not asked again until a tap' + at, n == 0 and s[0] == 'lost' and 'not allowed' in s[2], [n, s])
        await pg.evaluate("__ask.no=0"); await tap('.cab-msg', 1200); s = await pg.evaluate(ST); check('379 allowed after all: a tap opens it' + at, s[0] == 'live', s)
        await tap('.cab-hot:not(.pr-hot):not(.cab-rst)'); await tap('.cab-pk button:nth-of-type(1)'); await pg.evaluate("__ask.ms=-1"); await tap('.cab-pk button:nth-of-type(2)', 500); await tap('.cab-pk .cab-ok'); await pg.wait_for_timeout(15500); s = await pg.evaluate(ST); check('379 no answer at all: after 15 s it says so' + at, s == ['lost', 'No picture', 'The camera did not start. Tap to try again.'], s)
        await pg.evaluate("__ask.ms=0"); await tap('.cab-msg', 1500); s = await pg.evaluate(ST); check('379 and a tap starts it afresh' + at, s[0] == 'live', s); check('379 camera: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
        # the Camera widget among the cards had the same fault
        ctx, pg, touch = await opened376(b2, h, w, AZ377[:1] + [{'k': 'cam', 'w': 2, 'c': 0, 'd': 1, 'g': [10, 0, 28, 24]}], cab='', names=NM377); await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(900); await turned379(pg, w, h, 2200); s = await pg.evaluate("[document.querySelector('.cam-msg').hidden,document.querySelector('video.camv').videoWidth>0]"); check('379 the Camera card, turned on Home: it opens' + at, s == [True, True], s); await ctx.close()
    await b2.close()


# ---- build 384: his video of 380 (Dec 31): a joystick with a 3D look was dead in the yellow cab, and Save in its settings made a Car drive as a Tank
def az384(sk=0, vh='car', cl=0):
    MP = {'u': [1, 1, 0], 'd': [-1, -1, 0], 'l': [0, 0, -1], 'r': [0, 0, 1]}
    j = lambda c, c2, d, g: dict({'k': 'j', 'c': c, 'd': c2 if vh == 'tank' else d, 'c2': -1 if vh == 'tank' else c2, 'vh': vh, 'm': 'tank' if vh == 'tank' else 'axis', 'w': 1, 'g': g}, **({'mp': MP} if vh == 'own' else {}), **({'sk': sk} if sk else {}), **({'cl': cl} if cl else {}))
    return [{'k': 's', 'c': 4, 'w': 1, 'v': True, 'g': [0, 0, 7, 20]}, j(0, 1, 4, [7, 0, 17, 20]), j(2, 5, 3, [24, 0, 17, 20]), {'k': 's', 'c': 4, 'w': 1, 'v': True, 'g': [41, 0, 7, 20]}, dict({'k': 'e', 'w': 1, 'g': [20, 20, 8, 4]}, **({'sk': sk} if sk else {}))]
HEAD384 = "(i=>{var e=[...document.querySelectorAll('.cab-x>img.cab-k'+i)].pop();return e?e.style.transform.replace(/0\\.00/g,'0'):null})"
async def push384(pg, touch, i, dx, dy):
    """A real finger on the drawn stick: what goes to the ports, and where the drawn head went."""
    c = await pg.evaluate("(i=>{var e=[...document.querySelectorAll('.cab-x>img.cab-k'+i)].pop().getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]})(%d)" % i)
    a = await pg.evaluate(HEAD384 + '(%d)' % i); await touch('touchStart', {1: c}); await touch('touchMove', {1: (c[0] + dx, c[1] + dy)}, 260); o = await pg.evaluate(OUT376); b = await pg.evaluate(HEAD384 + '(%d)' % i)
    await touch('touchEnd', wait=160); z = await pg.evaluate(OUT376); return o, a != b, z
async def cab384(b, w, h):
    ctx, pg, touch = await opened376(b, w, h, az384(), cab='p', names=NM377); at = ' (%dx%d)' % (w, h); want = {}
    SET = "(b=>{__t.C.board=__t.cleanBoard(b);__t.save();__t.syncBoard()})"
    for vh in ('car', 'tank', 'own'):
        for sk in (0, 1, 2, 3):
            await pg.evaluate(SET + '(' + json.dumps(az384(sk, vh, 2 if sk == 2 else 0)) + ')'); await pg.wait_for_timeout(260); bad = []
            for i in (0, 1):
                for dx, dy in ((0, -40), (34, 0)):
                    o, mv, z = await push384(pg, touch, i, dx, dy); k = (vh, i, dx, dy)
                    if not sk: want[k] = o
                    if not mv or not any(o) or any(z) or any(abs(p - q) > 6 for p, q in zip(o, want[k])): bad.append([i, dx, dy, o, mv, z, want[k]])
            check('384 cab: both sticks follow the finger and send what the card look sends, look %d, %s%s' % (sk, vh, at), not bad, bad[:3])
        if vh == 'car': check('384 cab: up drives both motors of a Car, right only the steering' + at, want[('car', 1, 0, -40)][2] == want[('car', 1, 0, -40)][5] > 20 and abs(want[('car', 1, 0, -40)][3]) < 7 and want[('car', 1, 34, 0)][3] > 20 and abs(want[('car', 1, 34, 0)][2]) < 7, want)
    # the double joystick, and E-Stop, with every look
    for sk in (1, 2, 3):
        B = [dict(x) for x in AZ377]; B[1]['sk'] = sk; B.append({'k': 'e', 'w': 1, 'g': [20, 20, 8, 4], 'sk': sk}); B[1]['g'] = [7, 0, 34, 20]
        await pg.evaluate(SET + '(' + json.dumps(B) + ')'); await pg.wait_for_timeout(260); r = [await push384(pg, touch, i, 0, -40) for i in (0, 1)]
        check('384 cab: the double joystick works, look %d%s' % (sk, at), r[0][0][0] > 20 and r[0][1] and r[1][0][2] > 20 and r[1][1], r)
        c = await pg.evaluate("(()=>{var r=document.querySelector('.cab-est').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await touch('touchStart', {1: c}); await touch('touchEnd', wait=250); on = await pg.evaluate("__t.S.estop"); await touch('touchStart', {1: c}); await touch('touchEnd', wait=250)
        check('384 cab: E-Stop works, look %d%s' % (sk, at), on is True and await pg.evaluate("__t.S.estop") is False, on)
    # back to Card, and out to the cards: the 3D stick on the card works too
    await pg.evaluate(SET + '(' + json.dumps(az384(2)) + ')'); await pg.wait_for_timeout(200); await pg.evaluate("delete __t.C.board[2].sk;__t.save();__t.syncBoard()"); await pg.wait_for_timeout(260); o = await push384(pg, touch, 1, 0, -40); check('384 cab: one stick set back to Card works beside one with a 3D look' + at, o[0][2] > 20 and o[1], o)
    await pg.evaluate("__t.C.cab='';__t.save();__t.syncBoard()"); await pg.wait_for_timeout(300); r = await pg.evaluate("(()=>{var e=document.querySelectorAll('.bdw .pad')[0],p=e.closest('.c3a');if(!p) return null;e.scrollIntoView({block:'center'});var a=e.getBoundingClientRect(),b=p.getBoundingClientRect();return [Math.round(a.width-b.width),Math.round(a.left-b.left),a.left+a.width/2,a.top+a.height/2]})()")
    ok = r and abs(r[0]) < 2 and abs(r[1]) < 2
    if ok: await touch('touchStart', {1: r[2:]}); await touch('touchMove', {1: (r[2], r[3] - 30)}, 200); ok = (await pg.evaluate(OUT376))[0] > 20; await touch('touchEnd')
    check('384 on the cards the 3D stick has its touch area back in its picture' + at, ok, r); check('384 cab: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_bug384_cab3d(b): await cab384(b, 805, 360)
async def t_bug384_cab3dup(b): await cab384(b, 360, 805)

async def t_bug384_car(b):
    """Exactly what he did: Look to Yellow cab in Joystick settings, Save, and drive. A Car stays a Car, on the cards and in the cab."""
    ctx, pg, touch = await opened376(b, 805, 360, az384(), names=NM377); tags = "[...document.querySelectorAll('.pr-tx textPath')].map(e=>e.textContent).join()"; t0 = await pg.evaluate(tags); o0 = await push384(pg, touch, 1, 0, -40)
    for lab, keep in (('Yellow cab', 2), ('Card', None)):
        await pg.evaluate("__t.wsEdit(__t.C.board[2])"); await pg.wait_for_timeout(150)
        await pg.evaluate("l=>{var g=document.getElementById('gEdit');[...g.querySelectorAll('.wsc .btn')].find(b=>b.textContent===l).click();[...g.querySelectorAll('.gact .btn')].find(b=>/^(Save|Done)$/.test(b.textContent)).click()}", lab); await pg.wait_for_timeout(350)
        r = await pg.evaluate("[__t.C.board[2].m,__t.C.board[2].vh,__t.C.board[2].c2,__t.C.board[2].sk]"); check('384 Save with Look %s: a Car stays a Car' % lab, r == ['axis', 'car', 5, keep], r)
        t = await pg.evaluate(tags); check('384 the ports printed by the sticks stay the same after Save, %s' % lab, t == t0, [t0, t])
        o = await push384(pg, touch, 1, 0, -40); check('384 the stick drives the same ports as before Save, %s' % lab, o[0] == o0[0] and o[0][2] == o[0][5] > 20 and o[1], [o0, o])
    await ctx.close()

async def t_b384_glass(b):
    """The hub panel and the camera button of the cab have no fill; their outlines, places and touch areas stay."""
    for w, h in ((805, 360), (360, 805), (310, 690)):
        ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, link=False); at = ' (%dx%d)' % (w, h)
        r = await pg.evaluate("['.cab-plt','.cab-chp','#v2Pill'].filter(s=>document.querySelector(s)).map(s=>{var c=getComputedStyle(document.querySelector(s));return [c.backgroundColor,c.backgroundImage]})"); check('384 cab: the panel and the button are see-through' + at, all(x == ['rgba(0, 0, 0, 0)', 'none'] for x in r), r)
        r = await pg.evaluate("[getComputedStyle(document.querySelector('#v2Pill .ptx')).textShadow,getComputedStyle(document.querySelector('.cab-chp s')).textShadow]"); check('384 cab: the letters have a dark edge' + at, all('rgb(0, 0, 0)' in x for x in r), r); await ctx.close()


# ---- build 385 (his photo of the camera in the cab: "Buang cincin hijau & silver") ----
CAM385 = "navigator.mediaDevices.getUserMedia=async()=>{var c=document.createElement('canvas');c.width=1280;c.height=720;var x=c.getContext('2d'),f=()=>{x.fillStyle='#ff00ff';x.fillRect(0,0,1280,720)};f();setInterval(f,100);return c.captureStream(10)};"
async def t_b385_rings(b):
    """No outline on the hub panel and the camera button in any state; the camera picture reaches the dark frame on every side: no pale edge, measured in the picture itself."""
    import io
    from PIL import Image
    for w, h in ((805, 360), (873, 393), (360, 805), (310, 690)):
        ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, setup=CAM385); at = ' (%dx%d)' % (w, h)
        RING = "['.cab-plt','.cab-chp','#v2Pill'].filter(s=>document.querySelector(s)).map(s=>{var c=getComputedStyle(document.querySelector(s));return c.borderTopWidth+c.outlineStyle+c.boxShadow})"
        async def rings(st): r = await pg.evaluate(RING); check('385 cab: no ring, %s%s' % (st, at), all(x == '0pxnonenone' for x in r), r)
        await rings('3D'); await pg.evaluate("document.querySelector('.cab-hot:not(.pr-hot):not(.cab-rst)').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('.cab-pk button:nth-of-type(2)').click()"); await pg.wait_for_timeout(1200); await pg.evaluate("document.querySelector('.cab-pk .cab-ok').click()"); await pg.wait_for_timeout(600); await rings('camera')
        g = await pg.evaluate("['.cab-cam','.cab-cw','.cab-cw .camx','.cab-cw video','.pr-gls'].map(s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>+v.toFixed(1))})"); check('385 cab: the camera picture is as large as its screen' + at, all(abs(a - c) < 1 for q in g[1:4] for a, c in zip(q, g[0])), g)
        im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); L, T, R, B = [v * 2 for v in g[0]]; bad = []
        for n, (x, y, dx, dy) in {'left': (L, (T + B) / 2, 1, 0), 'right': (R, (T + B) / 2, -1, 0), 'top': ((L + R) / 2 + (60 if w > h else 30), T, 0, 1), 'bottom': ((L + R) / 2, B, 0, -1)}.items():
            for i in range(-3, 7):
                p = im.getpixel((int(x + dx * i), int(y + dy * i))); pink = p[0] - p[1] > 20 and p[2] - p[1] > 20; dark = max(p) < 110
                if not pink and not dark or i > 3 and not pink: bad.append([n, i, p])
        check('385 cab: the picture meets the dark frame, no pale edge' + at, not bad, [bad[:6], g])
        await pg.evaluate("document.querySelector('.cab-cw video').srcObject.getTracks()[0].stop();document.querySelector('.cab-cw video').srcObject.getTracks()[0].dispatchEvent(new Event('ended'))"); await pg.wait_for_timeout(700); await rings('lost')
        r = await pg.evaluate("[document.querySelector('.cab-chp s').textContent,getComputedStyle(document.querySelector('.cab-chp svg')).color,getComputedStyle(document.querySelector('.cab-msg')).display]"); check('385 cab: a lost camera is still said by word, icon and message' + at, r == ['No picture', 'rgb(255, 122, 114)', 'block'], r); check('385 cab: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 385 ("Adakah awak boleh buat full animasi 3d excavator? Contoh track berpusing, body swing kiri kanan"): the machine on the screen of the cab is a model in 3D that moves ----
# The computers that test have no graphics chip, and then the app keeps its still picture. So the tests ask for the model: nd counts the drawings without making them, force makes them
# his board: the left stick is both tracks, the right one boom + arm and bucket, both sliders the swing
AZ385 = [{'k': 's', 'c': 4, 'w': 1, 'v': True, 'g': [0, 0, 7, 20]}, {'k': 'j', 'c': 0, 'd': 1, 'c2': -1, 'vh': 'tank', 'm': 'tank', 'w': 1, 'g': [7, 0, 17, 20]}, {'k': 'j', 'c': 2, 'c2': 5, 'd': 3, 'vh': 'car', 'm': 'axis', 'w': 1, 'g': [24, 0, 17, 20]}, {'k': 's', 'c': 4, 'w': 1, 'v': True, 'g': [41, 0, 7, 20]}]
MESH385 = """(src)=>new Promise((ok,no)=>{var s=document.createElement('script');s.src=src||'vendor/exc3d-p.js';s.onerror=no;s.onload=()=>{var d=window.MK6EXC;window.MK6EXC=null;var b=atob(d.b),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i);var v=new DataView(u.buffer),V={};
  Object.keys(d.p).forEach(n=>{var p=d.p[n],o=[];for(var i=p.v;i<p.v+p.n;i++) o.push([0,2,4].map(k=>v.getInt16(i*12+k,true)/32767*p.s));V[n]=o});
  // the middle of the pin nearest to a point: its outermost cap on the near side
  var pin=(n,x,z)=>{var q=V[n].filter(p=>Math.hypot(p[0]-x,p[2]-z)<(n==='cC'?.12:.17)&&(n!=='bucket'||p[1]>-.35));if(!q.length) return null;var m=Math.min(...q.map(p=>p[1]));q=q.filter(p=>p[1]<m+.004);var a=q.map(p=>p[0]),c=q.map(p=>p[2]);return [(Math.min(...a)+Math.max(...a))/2,(Math.min(...c)+Math.max(...c))/2]},J=__x3.J,off=(n,p)=>{var c=pin(n,p[0],p[1]);return c?+Math.hypot(c[0]-p[0],c[1]-p[1]).toFixed(4):9},mx=n=>Math.max(...V[n].map(p=>p[0]));
  var L=V.link,z=L.map(p=>p[2]);
  ok({pins:{'rocker on the arm':off('rocker',J.R),'rocker at the rod':off('rocker',J.J),'arm at the bucket':off('arm',J.at),'bucket on the arm':off('bucket',J.at),'bucket at the link':off('bucket',J.K),'rod end':off('cCr',[0,0]),'sleeve end':off('cC',[0,0]),'link, upper end':+Math.abs(Math.max(...z)-J.K[1]-.051).toFixed(4),'link, lower end':+Math.abs(Math.min(...z)-J.J[1]+.051).toFixed(4)},len:{cA:[mx('cA'),mx('cAr')],cB:[mx('cB'),mx('cBr')],cC:[mx('cC'),mx('cCr')]}})};document.head.appendChild(s)})"""
JOIN385 = """len=>{var X=__x3,J=X.J,bad={},far={},n=0,ap=(M,p)=>[M[0]*p[0]+M[8]*p[1]+M[12],M[2]*p[0]+M[10]*p[1]+M[14]];
  for(var b=X.lim.b[0];b<=X.lim.b[1];b+=8) for(var a=X.lim.a[0];a<=X.lim.a[1];a+=6) for(var k=X.lim.k[0];k<=X.lim.k[1]+.1;k+=X.lim.k[1]-k>0&&X.lim.k[1]-k<6?X.lim.k[1]-k:6){n++;var P={b:b,a:a,k:k,s:0,l:0,r:0},L=X.list(P),m=q=>L.find(x=>x[0]===q)[1],O=[0,0];
    [['rocker on the arm','arm',J.R,'rocker',J.R],['rod on the rocker','rocker',J.J,'cCr',O],['link on the rocker','rocker',J.J,'link',J.J],['link on the bucket','link',J.K,'bucket',J.K],['bucket on the arm','arm',J.at,'bucket',J.at],['bucket cylinder on the arm','arm',J.kb,'cC',O],
     ['arm on the boom','boom',J.af,'arm',J.af],['arm cylinder on the boom','boom',J.ar,'cB',O],['arm cylinder on the arm','arm',J.rp,'cBr',O],['boom cylinder on the body','upper',J.cb,'cA',O],['boom cylinder on the boom','boom',J.bc,'cAr',O]].forEach(q=>{var u=ap(m(q[1]),q[2]),v=ap(m(q[3]),q[4]),d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(d>.004) bad[q[0]]=[b,a,k,+d.toFixed(3)]});
    // the rod stays in its sleeve and never comes out at the back; the rocker and the link stay on the outer side of the arm
    Object.keys(P.cy).forEach(c=>{var l=P.cy[c];if(l>len[c][0]+len[c][1]-.1||l<Math.max(len[c][0],len[c][1])+.02) far[c]=[b,a,k,+l.toFixed(2)]});var R=ap(m('arm'),J.R),T=ap(m('arm'),J.at),Q=ap(m('rocker'),J.J),ux=R[0]-T[0],uz=R[1]-T[1],s=((Q[0]-T[0])*uz-(Q[1]-T[1])*ux)/Math.hypot(ux,uz);if(s<.17) far.rocker=[b,a,k,+s.toFixed(2)]}return {n:n,bad:bad,far:far}}"""
async def t_b385_link(b):
    """"saya lihat ada kecacatan pada penyambung cylinder yg menghubungkan bucket", in the video of the trial. No published build has had this fault, so there is none to prove it on and it isn't in release/bugs.json; the model of commit a85bacd fails here. The parts were stored 2 % too small, so the farther a pin lay from the middle of the machine, the more it missed its hole; and the link had its hinge inside the bucket. Every pin has to sit where it turns, in every pose."""
    ctx, pg, touch = await opened376(b, 805, 360, AZ385, names=NM377); r = await pg.evaluate(MESH385); bad = {k: v for k, v in r['pins'].items() if v > .03}; check('385 excavator: every pin of the bucket linkage is made where it turns', len(r['pins']) == 9 and not bad, bad)
    q = await pg.evaluate(JOIN385, r['len']); check('385 excavator: rod, rocker, link, bucket, arm and cylinders stay joined in every pose', q['n'] > 1500 and not q['bad'], q); check('385 excavator: no rod leaves its sleeve, the linkage stays clear of the arm', not q['far'], q['far']); await ctx.close()

POSE385 = "(()=>{var p=__x3.pose(),g=__x3.g();return {b:p.b,a:p.a,k:p.k,s:p.s,l:p.l,r:p.r,h:p.h,nd:g?g.nd||0:-1,btn:!document.querySelector('.cab-rst').hidden,n:document.querySelectorAll('.cab-3d').length}})()"
async def opened385(b, w, h, how, **k):
    ctx, pg, touch = await opened376(b, w, h, AZ385, names=NM377, **k); await pg.evaluate("o=>__x3.again(o)", how); await pg.wait_for_function("!!document.querySelector('.cab-3d')", timeout=15000); await pg.wait_for_timeout(400); return ctx, pg, touch
async def still385(pg):  # a machine that rests is not drawn again
    for _ in range(12):
        a = await pg.evaluate(POSE385); await pg.wait_for_timeout(400); c = await pg.evaluate(POSE385)
        if a['nd'] == c['nd']: return c
    return None
async def exc385(b, w, h):
    at = ' (%dx%d)' % (w, h); ctx, pg, touch = await opened385(b, w, h, {'force': 1, 'nd': 1, 'fix': 1}); a = await still385(pg); check('385 excavator: at rest it is drawn once and then left alone' + at, a and 0 < a['nd'] < 60 and a['n'] == 1 and not a['btn'], a)
    mid = {n: await pg.evaluate("s=>{var r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", q) for n, q in (('L', '.cab-p0'), ('R', '.cab-p1'), ('S', '.cab-s0 .bdv'))}; u = 60 if w > h else 45
    for nm, n, dx, dy, want in (('left stick up: both tracks forward', 'L', 0, -u, {'l': 1, 'r': 1}), ('left stick down: both back', 'L', 0, u, {'l': -1, 'r': -1}), ('left stick right: it turns on the spot', 'L', u, 0, {'l': 1, 'r': -1, 'h': -1}),
                                ('right stick up: boom and arm', 'R', 0, -u, {'b': 1, 'a': 1}), ('right stick right: bucket opens', 'R', u, 0, {'k': 1}), ('right stick left: bucket closes', 'R', -u, 0, {'k': -1}), ('slider forward: the body swings right', 'S', u, 0, {'s': 1}), ('slider back: it swings left', 'S', -u, 0, {'s': -1})):
        a = await still385(pg); x, y = mid[n]; await touch('touchStart', {1: (x, y)}); await touch('touchMove', {1: (x + dx / 2, y + dy / 2)}); await touch('touchMove', {1: (x + dx, y + dy)}, 900); await touch('touchEnd'); c = await still385(pg)
        d = {k: round(c[k] - a[k], 3) for k in 'baksrlh'} if a and c else None; check('385 excavator: ' + nm + at, d and all((d[k] > .02) if s > 0 else (d[k] < -.02) for k, s in want.items()) and all(abs(d[k]) < .02 for k in d if k not in want), d)
    a = await pg.evaluate(POSE385); check('385 excavator: moved away from rest, the button that puts it back is there' + at, a['btn'], a)
    r = await pg.evaluate("(()=>{var m=document.querySelector('.cab-rst').getBoundingClientRect(),g=document.querySelector('.pr-gls').getBoundingClientRect(),t=document.elementFromPoint(m.left+22,m.top+22);return [m.width,m.height,m.left>=g.left&&m.right<=g.right+1&&m.top>=g.top&&m.bottom<=g.bottom+1,!!t.closest('.cab-rst')]})()"); check('385 excavator: that button is 44 px, inside the screen and free' + at, r == [44, 44, True, True], r)
    x, y = await pg.evaluate("(()=>{var r=document.querySelector('.cab-rst').getBoundingClientRect();return [r.left+22,r.top+22]})()"); await touch('touchStart', {1: (x, y)}); await touch('touchEnd', wait=2600); c = await still385(pg); check('385 excavator: one tap puts it back' + at, c and all(c[k] == 0 for k in 'baks') and not c['btn'], c)
    check('385 excavator: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b385_exc(b): await exc385(b, 805, 360)
async def t_b385_exc_up(b): await exc385(b, 360, 805)
async def t_b385_exc_nar(b): await exc385(b, 310, 690)

async def t_b385_exc_stop(b):
    """It shows what is really sent: E-Stop and a lost link stop it at once, also under a held finger; a program or gamepad, which only sets the output, moves it; page changes and turning the phone keep its pose; with Animations Off it stands still; behind the camera it is not drawn."""
    ctx, pg, touch = await opened385(b, 805, 360, {'force': 1, 'nd': 1, 'fix': 1}, setup=CAM385); x, y = await pg.evaluate("(()=>{var r=document.querySelector('.cab-p0').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    P = lambda: pg.evaluate(POSE385); same = lambda a, c: all(a[k] == c[k] for k in 'baksrlh')
    await pg.wait_for_function("(__x3.set(4,70),__x3.pose().s>.1)", timeout=9000, polling=200); await pg.evaluate("__x3.set(4,0)"); a = await still385(pg); check('385 excavator: an output set without a finger moves it', a and a['s'] > .1, a)
    await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(300); await pg.evaluate("mk6Go('drive')"); await pg.set_viewport_size({'width': 360, 'height': 805}); await pg.wait_for_timeout(1200); c = await still385(pg); check('385 excavator: another page and turning the phone keep its pose', c and same(a, c) and c['n'] == 1, [a, c]); await pg.set_viewport_size({'width': 805, 'height': 360}); await pg.wait_for_timeout(900)
    for nm, js in (('E-Stop', "__t.setEstop(true)"), ('a lost link', "onHubState('error')")):
        await touch('touchStart', {1: (x, y)}); await touch('touchMove', {1: (x, y - 60)}, 500); m = await P(); await pg.evaluate(js); await pg.wait_for_timeout(120); a = await P(); await touch('touchMove', {1: (x, y - 50)}, 700); c = await P(); check('385 excavator: %s stops it at once, also under a held finger' % nm, m['l'] != 0 and same(a, c), [m, a, c]); await touch('touchEnd'); await pg.evaluate("__t.setEstop(false)")
    await pg.evaluate("onHubState('ready')"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('.cab-hot:not(.pr-hot):not(.cab-rst)').click()"); await pg.wait_for_timeout(200); await pg.evaluate("document.querySelectorAll('.cab-pk button')[1].click()"); await pg.wait_for_function("document.querySelector('.cab-x').classList.contains('cab-live')", timeout=15000)
    a = await P(); await pg.evaluate("__x3.set(0,60)"); await pg.wait_for_timeout(600); c = await P(); v = await pg.evaluate("getComputedStyle(document.querySelector('.cab-3d')).visibility"); check('385 excavator: not drawn behind the camera picture', a['nd'] == c['nd'] and v == 'hidden', [a, c, v]); await pg.evaluate("__x3.set(0,0)"); await ctx.close()
    ctx, pg, touch = await opened385(b, 805, 360, {'force': 1, 'nd': 1, 'fix': 1}, anim='off'); await still385(pg); await pg.evaluate("__x3.set(2,80)"); await pg.wait_for_timeout(700); c = await P(); l = await pg.evaluate("__x3.g().lit"); check('385 excavator: Animations Off: it stands still and lights the part that is driven', all(c[k] == 0 for k in 'baksrl') and l['o'] == 1 and l['k'] < .6, [c, l]); await ctx.close()

async def t_b385_exc_draw(b):
    """The model really is on the screen: painted, another picture after a swing, close to the still picture at rest; and without a graphics chip, or when the phone takes it away, the still picture stands there."""
    import io
    from PIL import Image, ImageChops
    ctx, pg, touch = await opened376(b, 805, 360, AZ385, names=NM377); g = await pg.evaluate("(()=>{var r=document.querySelector('.pr-gls').getBoundingClientRect();return {x:r.left,y:r.top+34,width:r.width,height:r.height-34}})()")
    async def pic(): return Image.open(io.BytesIO(await pg.screenshot(clip=g))).convert('RGB').resize((300, 150))
    yel = lambda im: sum(1 for p in im.getdata() if p[0] > 150 and p[1] > 90 and p[2] < 90)
    r = await pg.evaluate("[__x3.s.off||'',getComputedStyle(document.querySelector('.cab-mach')).display]"); s = await pic(); check('385 excavator: no graphics chip, so the still picture stays', r == ['no WebGL 2', 'block'] and yel(s) > 1000, [r, yel(s)])
    await pg.evaluate("__x3.again({force:1,fix:1})"); await pg.wait_for_function("!!document.querySelector('.cab-3d')&&!!__x3.g()&&__x3.g().nd>0", timeout=20000); await pg.wait_for_timeout(2500); a = await pic()
    def where(im): q = [(i % 300, i // 300) for i, p in enumerate(im.getdata()) if p[0] > 150 and p[1] > 90 and p[2] < 90]; return [min(x for x, _ in q), min(y for _, y in q), max(x for x, _ in q), max(y for _, y in q)]
    check('385 excavator: the model stands where the still picture stood', yel(a) > 1000 and all(abs(m - n) <= 6 for m, n in zip(where(s)[:3], where(a)[:3])), [where(s), where(a), yel(a)])
    await pg.evaluate("(()=>{var p=__x3.pose();p.s=1.4;p.b=10;__x3.cab().x3.f=1})()"); await pg.wait_for_timeout(2500); c = await pic(); d = sum(1 for p in ImageChops.difference(a, c).getdata() if max(p) > 40); check('385 excavator: the body turned on the screen', d > 4000, d)
    await pg.evaluate("__x3.g().g.getExtension('WEBGL_lose_context').loseContext()"); await pg.wait_for_timeout(900); r = await pg.evaluate("[__x3.s.off,getComputedStyle(document.querySelector('.cab-mach')).display,document.querySelectorAll('.cab-3d').length]"); check('385 excavator: the graphics chip is taken away: the still picture comes back', r == ['lost', 'block', 0], r); check('385 excavator: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 385: the app did not start with a saved 4x4 truck or Sports car board (384). Every ready board, and every kind of widget in every look, is started from a saved model ----
async def start385(pg, board, cab=''):
    """Puts the board in the saved model, starts the app anew, and says what went wrong."""
    pg.errors.clear(); await pg.evaluate("p=>{window.mk6Flush&&mk6Flush();var s=JSON.parse(localStorage.getItem('mk6v2')),c=s.profiles.filter(x=>x.id===s.active)[0].cfg;c.board=p[0];if(p[1]) c.cab=p[1];else delete c.cab;window.mk6Flush=null;var o=Storage.prototype.setItem;o.call(localStorage,'mk6v2',JSON.stringify(s));Storage.prototype.setItem=function(k,v){if(k!=='mk6v2') o.call(this,k,v)}}", [board, cab])
    await pg.reload()
    try: await pg.wait_for_function('window.mk6Ready===true', timeout=9000)
    except Exception: return ['does not start'] + pg.errors[:2]
    await pg.wait_for_timeout(250); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(200); n = await pg.evaluate("[__t.C.board.length,document.querySelectorAll('#boardGrid>.bdw,#boardGrid>.dw').length]")
    return pg.errors[:2] + ([] if n[0] and n[1] >= n[0] else ['empty Drive %s' % n])
async def t_bug384_start(b):
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, [{'k': 'dd', 'c': 0, 'w': 1}], cab=''); await pg.evaluate("mk6Go('tpl')"); await pg.wait_for_timeout(400); n = await pg.evaluate("[document.querySelectorAll('.t3-c').length,document.querySelectorAll('.tp-grid .tp-c').length]"); boards = []
        for sel, k in (('.t3-c', n[0]), ('.tp-grid .tp-c', n[1])):
            for i in range(k):
                await pg.evaluate("__t.switchProfile('m2');mk6Go('tpl')"); await pg.wait_for_timeout(150)
                boards.append((sel, i, await pg.evaluate("p=>{var a=document.querySelectorAll(p[0])[p[1]],n=a.textContent.slice(0,24);a.click();var c=__t.store.profiles.filter(p=>p.id===__t.store.active)[0].cfg;return [n,JSON.parse(JSON.stringify(c.board||[]))]}", [sel, i]))); await pg.wait_for_timeout(250)
        check('384 the ready boards are found (%dx%d)' % (w, h), n[0] >= 4 and n[1] >= 5 and sum(1 for x in boards if x[2][1]) == 10, [n, [x[2][0] for x in boards if not x[2][1]]])
        for sel, i, (nm, bd) in boards:
            if not bd: continue
            r = await start385(pg, bd); check('384 the app starts with the ready board %s (%dx%d)' % (nm, w, h), not r, r)
        await ctx.close()
# ---- build 386 ("bina gaya kuning", "background power meter transparent & hanya muncul bila suis ditolak", "balance kan ruang slider bahagian atas & bawah", "Guna logo mk6"): Pro yellow, one more look ----
PRO386 = "(()=>{var on=[...document.querySelectorAll('.pr-pc')].filter(e=>+getComputedStyle(e).opacity>.02).map(e=>[[...e.querySelectorAll('text')].map(t=>t.textContent).filter(t=>/^[A-F]\\d?$/.test(t))[0],+e.querySelector('.pr-v').textContent]);return on})()"
async def pro386(b, w, h, font=0, anim='on'):
    import math
    ctx, pg, touch = await opened376(b, w, h, cab='p', font=font, anim=anim); at = ' (%dx%d)' % (w, h); M = lambda s: pg.evaluate(MID376 + '(' + json.dumps(s) + ')')
    check('386 Pro yellow is on Drive' + at, await pg.evaluate("!!document.querySelector('.cab-x')&&document.documentElement.classList.contains('cab-pro')")); check('386 at rest nothing of the power meter is on the screen' + at, await pg.evaluate(PRO386) == [])
    L, R, S0, S1, ES = await M('.cab-p0'), await M('.cab-p1'), await M('.cab-s0 .bdv'), await M('.cab-s1 .bdv'), await M('.cab-e .dw-es')
    for n, c, dx, dy, ch, sg in (('A', S0, 40, 0, 0, 1), ('B', S1, -40, 0, 1, -1), ('C', L, 0, -30, 2, 1), ('F', L, 30, 0, 5, 1), ('D', R, 0, 30, 3, -1), ('E', R, -30, 0, 4, -1)):
        await touch('touchStart', {1: c[:2]}); await touch('touchMove', {1: (c[0] + dx, c[1] + dy)}, 420); o = await pg.evaluate(OUT376); m = await pg.evaluate(PRO386)
        check('386 %s moves only its own port%s' % (n, at), sum(1 for v in o if v) == 1 and o[ch] * sg > 5, o); check('386 the meter shows only %s, with its figure%s' % (n, at), m == [[n, abs(o[ch])]], [m, o]); await touch('touchEnd', wait=700); check('386 %s let go: 0, and the meter is gone%s' % (n, at), not any(await pg.evaluate(OUT376)) and await pg.evaluate(PRO386) == [])
    K = "(i=>{var q=[...document.querySelectorAll('.cab-x>img.cab-k'+i)],h=q.pop().getBoundingClientRect(),l=__x3.cab(),D=l.D,c=D.stk[i],x=document.querySelector('.cab-x').getBoundingClientRect(),X=x.left+(l.w-D.W*l.k)/2+c[0]*l.k,Y=x.top+l.dy+c[1]*l.k;return [(h.left+h.width/2-X)/l.k/D.Ri,(h.top+h.height/2-Y)/l.k/D.Ri]})"
    for i, c in ((0, L), (1, R)):
        p = await pg.evaluate(K + '(%d)' % i); check('386 stick %d rests in the middle of its base%s' % (i, at), abs(p[0]) < .012 and abs(p[1]) < .012, p)
        for a in range(0, 360, 45):
            x, y = math.cos(math.radians(a)), math.sin(math.radians(a)); await touch('touchStart', {1: c[:2]}); await touch('touchMove', {1: (max(2, min(w - 2, c[0] + 200 * x)), max(2, min(h - 2, c[1] + 200 * y)))}, 90); p = await pg.evaluate(K + '(%d)' % i); await touch('touchEnd', wait=30)
            check('386 stick %d stays in its ring at %d degrees%s' % (i, a, at), .2 < math.hypot(*p) <= .535, p)
    # both sliders: the grip in the middle at rest, in the slot at full power, and as much panel above the slot as below it
    g = await pg.evaluate("[0,1].map(i=>{var A=__x3.cab(),r=document.querySelector('img.cab-v'+i).getBoundingClientRect(),x=document.querySelector('.cab-x').getBoundingClientRect(),T=x.top+A.dy;return Math.hypot((r.top+r.height/2-T)/A.k-A.D.lv[i][1],(r.left+r.width/2-x.left-(A.w-A.D.W*A.k)/2)/A.k-A.D.lv[i][0])})"); check('386 the grips rest in the middle of their slots' + at, all(abs(v) < .3 for v in g), g)
    await pg.wait_for_timeout(300); await touch('touchStart', {1: S0[:2]}); await touch('touchMove', {1: slid(w, h, S0, 20)}); await touch('touchStart', {1: slid(w, h, S0, 20), 2: R[:2]}); await touch('touchMove', {1: slid(w, h, S0, 45), 2: (R[0] + 20, R[1] - 25)}); o = await pg.evaluate(OUT376); check('386 a slider and a stick at the same time' + at, o[0] > 25 and o[3] > 5 and o[4] > 5 and not o[1] and not o[2] and not o[5], o)
    await pg.evaluate("document.querySelector('.cab-e .dw-es').click()"); await pg.wait_for_timeout(500); check('386 E-Stop: every port at 0, the button is down and ALARM is lit' + at, await pg.evaluate("__t.S.estop&&" + OUT376 + ".every(v=>!v)&&document.querySelector('.pr-es').classList.contains('on')&&[...document.querySelectorAll('.pr-lp')].map(e=>+e.classList.contains('on')).join('')==='001'")); await touch('touchEnd')
    await touch('touchStart', {1: ES[:2]}); await touch('touchEnd', wait=500); check('386 a tap on the red button releases it, READY is lit' + at, await pg.evaluate("!__t.S.estop&&[...document.querySelectorAll('.pr-lp')].map(e=>+e.classList.contains('on')).join('')==='100'"))
    r = await pg.evaluate("""l=>{var o=[],B=[];(l?['#dbLock','#dbRec','#dbMore']:['#bdLock','#dRec']).concat('.cab-e .dw-es','#v2Pill','.cab-hot:not(.pr-hot)','.pr-hot','.cab-s0 .bdv','.cab-s1 .bdv').forEach(s=>{var e=document.querySelector(s),q=e.getBoundingClientRect(),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
        if(!t||!(e.contains(t)||t===e)) o.push(s+' is covered by '+(t&&(t.id||t.className)));if(q.left<-1||q.right>innerWidth+1||q.top<-1||q.bottom>innerHeight+1&&!/cab-s/.test(s)) o.push(s+' is cut '+[q.left,q.top,q.right,q.bottom].map(Math.round));if(s!=='#v2Pill'&&(q.width<(innerWidth<750&&l?37:43.5)||q.height<43.5)) o.push(s+' is small '+q.width+'x'+q.height);B.push([s,q])});
        for(var i=0;i<B.length;i++) for(var j=0;j<i;j++){var a=B[i][1],c=B[j][1],x=Math.min(a.right,c.right)-Math.max(a.left,c.left),y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(x>4&&y>4) o.push(B[i][0]+' lies on '+B[j][0]+' '+Math.round(x)+'x'+Math.round(y))}
        // each key is drawn under its own touch area
        var A=__x3.cab();[...document.querySelectorAll('.pr-ky')].forEach(e=>{var n=e.dataset.key,t=document.querySelector({lock:l?'#dbLock':'#bdLock',rec:l?'#dbRec':'#dRec',more:'#dbMore',cam:'.cab-hot:not(.pr-hot)',prog:'.pr-hot'}[n]).getBoundingClientRect(),c=e.querySelector('.pr-on').getBoundingClientRect();if(Math.abs(t.left+t.width/2-c.left-c.width/2)>1.5||Math.abs(t.top+t.height/2-c.top-c.height/2)>1.5) o.push(n+' is drawn beside its touch area')});return o}""", w > h)
    check('386 every button is reached, none lies on another, each is drawn where it is touched' + at, not r, r); check('386 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b386_pro(b): await pro386(b, 805, 360); await pro386(b, 360, 805)
async def t_b386_pro2(b): await pro386(b, 873, 393, anim='off'); await pro386(b, 393, 873, anim='off')
async def t_b386_pro3(b): await pro386(b, 310, 690, 112); await pro386(b, 690, 310, 112)
async def t_b386_pro4(b): await pro386(b, 1024, 600); await pro386(b, 413, 924); await pro386(b, 924, 413); await pro386(b, 320, 640, 112)

async def t_b386_words(b):
    """Names keep to their place, whatever they are; the ports are the board's own; the clock runs from when the hub joined; lost and not connected are said."""
    LONG = ['Left track motor', 'Right track motor', 'Big boom with a very long name', 'Grab bucket', 'Swing of the cabin', 'Arm extension']
    for w, h, nm, fs in ((805, 360, LONG, 0), (360, 805, LONG, 0), (310, 690, LONG, 112), (805, 360, NM377, 0), (360, 805, NM377, 0)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=nm, hubs=(0, 1, 2), font=fs); at = ' (%dx%d, %s)' % (w, h, nm[0]); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(300)
        bad = await pg.evaluate("[...document.querySelectorAll('.pr-ft')].filter(e=>e.tagName==='text'&&e.getComputedTextLength()>+e.dataset.mx+.6).map(e=>e.textContent).concat([...document.querySelectorAll('.pr-sl')].filter(e=>{var a=e.getBoundingClientRect();return [...e.querySelectorAll('span *')].some(x=>{var r=x.getBoundingClientRect();return r.left<a.left-.5||r.right>a.right+.5})}).map(e=>e.textContent))"); check('386 long names stay inside their place' + at, not bad, bad)
        # words on a curve: the last letter is drawn, so nothing fell off the end
        end = await pg.evaluate("[...document.querySelectorAll('textPath')].filter(e=>{var t=e.parentNode,n=t.getNumberOfChars();try{var a=t.getExtentOfChar(0),z=t.getExtentOfChar(n-1);return !(a.width>0&&z.width>0)||e.getComputedTextLength()>1.05*+e.dataset.mx}catch(_){return true}}).map(e=>e.textContent)"); check('386 the names round the sticks are whole' + at, not end, end)
        t = await pg.evaluate("[...document.querySelectorAll('textPath')].map(e=>e.textContent)")
        if nm is NM377: check('386 the names of his board are written out' + at, t == ['A1 Left track', 'B1 Right track', 'C1 Boom + F1 Arm', 'D1 Bucket'] and await pg.evaluate("[...document.querySelectorAll('.pr-sl span')].map(e=>e.textContent).join()") == 'E1Swing,E1Swing', t)
        c = await pg.evaluate("document.querySelector('.pr-tm').textContent"); check('386 the clock runs' + at, 'sending' in c.lower() and ':' in c, c); hb = await pg.evaluate("document.querySelector('.pr-hu').textContent"); check('386 one lamp for each hub' + at, all('HUB %d' % i in hb for i in (1, 2, 3)), hb)
        await pg.evaluate("onHubState('error')"); await pg.wait_for_timeout(600); r = await pg.evaluate("[document.querySelector('.pr-tm').textContent.toLowerCase().replace(/\\s/g,''),[...document.querySelectorAll('.pr-lp')].map(e=>+e.classList.contains('on')).join('')]"); check('386 a lost link: not connected, READY is off, WARN is lit while the app reconnects' + at, r[1] == '010' and (r[0] == 'notconnected' or r[0].startswith('reconnectingin')), r); check('386 words: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b386_keys(b):
    """LOCK, RECORD, CAMERA, PROGRAMS and MORE do what they say, and a lit key shows it."""
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, setup=CAM385); at = ' (%dx%d)' % (w, h); lit = lambda n: pg.evaluate("n=>document.querySelector('.pr-ky[data-key='+n+']').classList.contains('on')", n)
        async def tap(s, wait=350): q = await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'); await touch('touchStart', {1: q[:2]}); await touch('touchEnd', wait=wait)
        LK, RC = ('#dbLock', '#dbRec') if w > h else ('#bdLock', '#dRec'); await tap(LK); check('386 LOCK is lit' + at, await lit('lock')); S = await pg.evaluate(MID376 + "('.cab-s0 .bdv')"); await touch('touchStart', {1: S[:2]}); await touch('touchMove', {1: (S[0], S[1] - 40)}, 300); o = await pg.evaluate(OUT376); await touch('touchEnd'); check('386 a locked board moves nothing' + at, not any(o), o); await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(250); await tap(LK); check('386 LOCK is out again' + at, not await lit('lock'))
        await tap('.cab-hot:not(.pr-hot)'); await pg.evaluate("document.querySelectorAll('.cab-pk button')[1].click()"); await pg.wait_for_function("document.querySelector('.cab-x').classList.contains('cab-live')", timeout=15000); await pg.evaluate("document.querySelector('.cab-pk .cab-ok').click()"); await pg.wait_for_timeout(500)
        import io
        from PIL import Image
        await pg.add_style_tag(content='#toast{visibility:hidden!important}'); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); q = await pg.evaluate("(()=>{var A=__x3.cab(),D=A.D,g=D.gl,X=v=>((A.w-D.W*A.k)/2+v*A.k)*2,Y=v=>(A.dy+v*A.k)*2,c=D.stk[0];return [[X((g[0]+g[2])/2),Y((g[1]+g[3])/2)],[X(c[0]),Y(c[1])]]})()"); a, z = [im.getpixel((int(x), int(y))) for x, y in q]
        pink = lambda p: p[0] - p[1] > 60 and p[2] - p[1] > 60; check('386 the camera picture fills the screen and leaves the sticks free' + at, pink(a) and not pink(z), [a, z])
        await tap(RC); check('386 RECORD is lit' + at, await lit('rec')); await tap(RC, 500); check('386 RECORD is out again' + at, not await lit('rec')); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(300)
        await tap('.pr-hot', 700); check('386 PROGRAMS opens the block editor' + at, await pg.evaluate("document.documentElement.classList.contains('pge-open')")); check('386 keys: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b386_even(b):
    """"Pastikan balance & sesuai", "Pastikan skrin segi empat tidak terpotong", "menu terlalu rapat", "Joystick C", "buang perkataan e-stop putih", green hub lamps, the logo under Camera. Measured, not judged: left and right mirror each other, the screen is a whole rectangle clear of the joysticks, the keys have room, nothing is under the edge."""
    for w, h, mm in ((805, 360, 5.15), (873, 393, 5.59), (360, 805, 5.15), (393, 873, 5.59)):  # px to a mm on the OPPO and the Redmi
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, hubs=(0, 1, 2)); at = ' (%dx%d)' % (w, h)
        d = await pg.evaluate("(()=>{var A=__x3.cab(),D=A.D;return JSON.parse(JSON.stringify({k:A.k,W:D.W,H:D.H,stk:D.stk,lv:D.lv,lh:D.lh,lw:D.lw,Ri:D.Ri,es:D.es,lo:D.lo,gl:D.gl,keys:D.ky.map(q=>q[1])}))})()"); W = d['W']; near = lambda a, c, t=.6: abs(a - c) <= t
        check('386 left and right mirror each other' + at, near(d['stk'][0][0] + d['stk'][1][0], W) and d['stk'][0][1] == d['stk'][1][1] and near(d['gl'][0] + d['gl'][2], W, 1.1), d)
        d.update(await pg.evaluate("(()=>{var D=__x3.cab().D;return {Ro:D.Ro,ky:D.ky[0][2],kr:D.kr}})()")); X, Y = d['stk'][0]; g = d['gl']; dx, dy = max(g[0] - X, 0), max(Y - g[3], 0)
        check('386 the joysticks never cut into the screen' + at, (dx * dx + dy * dy) ** .5 >= d['Ro'] - .01, [dx, dy, d['Ro']]); check('386 the screen is a whole rectangle' + at, await pg.evaluate("(()=>{var A=__x3.cab(),g=A.D.gl,p=document.querySelector('.pr-gls clipPath path'),b=p.getBBox(),q=document.querySelector('.pr-gls').createSVGPoint();return [[g[0]+6,g[1]+6],[g[2]-6,g[1]+6],[g[0]+6,g[3]-6],[g[2]-6,g[3]-6]].every(c=>{q.x=c[0];q.y=c[1];return p.isPointInFill(q)})})()"))
        lo = d['lv'][1][1] + 22; top = d['stk'][1][1] - d['Ro']  # the lower panel stands over the right joystick
        check('386 the slider ends above the joystick' + at, top - lo >= 5, [lo, top])
        sp = min(b - a for a, b in zip(d['keys'], d['keys'][1:])) - 2 * d['kr']; check('386 the keys stand apart, and clear of the screen' + at, sp >= (30 if w > h else 14) and d['ky'] - d['kr'] - (g[3] if w > h else lo + 8) >= 8, [sp, d['ky'] - d['kr'], g[3], lo])
        # the joystick he picked: a plate and seven parts, from the dome that stands still to the knob that goes the whole way
        p = await pg.evaluate("[...document.querySelectorAll('.cab-x>img.cab-k0')].map(e=>+e.dataset.f)"); check('386 the joystick is made of its parts' + at, len(p) == 6 and p == sorted(p) and p[-1] == 1 and await pg.evaluate("[...document.querySelectorAll('.cab-x>img')].every(e=>e.naturalWidth>0)"), p)
        check('389 the keys and the logo stand in the middle, the logo under Camera' + at, near(sum(d['keys']) / len(d['keys']), W / 2) and near(d['lo'][0], W / 2) and abs(d['lo'][0] - d['keys'][2]) < d['lo'][2] / 2 and d['lo'][1] - d['lo'][2] * .206 > d['ky'] + d['kr'] + 16, d)
        q = await pg.evaluate("(()=>{var A=__x3.cab(),D=A.D,R=e=>e.getBoundingClientRect(),g=R(document.querySelector('.pr-gls')),e=R(document.querySelector('.cab-est')||document.querySelector('.pr-es')),l=[...document.querySelectorAll('.pr-lp')].map(R),s=[0,1].map(i=>R(document.querySelector('.cab-s'+i+' .bdv'))),n=[...document.querySelectorAll('.pr-bt,.pr-tm text,.pr-hu>g>g')].map(R);return {g:[g.left,g.top,g.right,g.bottom],es:[D.es[0]*A.k,D.es[1]*A.k],l:l.map(r=>[r.left,r.top,r.right,r.bottom]),s:s.map(r=>[r.left,r.top,r.right,r.bottom]),n:n.map(r=>[r.left,r.top,r.right,r.bottom])}})()"); G = q['g']; A_ = await pg.evaluate('__x3.cab().dy')
        check('389 E-Stop is at the top left, its three lamps one under another beside it' + at, q['es'][0] < w * .2 and (q['es'][1] < h / 3 if w > h else G[3] < q['es'][1] + A_ < h / 2) and all(near((a[0] + a[2]) / 2, (q['l'][0][0] + q['l'][0][2]) / 2) and q['es'][0] < a[0] and a[2] < (G[0] if w > h else q['s'][0][0]) for a in q['l']) and q['l'][0][3] + 12 < q['l'][1][1] and q['l'][1][3] + 12 < q['l'][2][1], q)
        check('389 the two sliders lie one over the other at the top right' + at, all(a[0] > (G[2] - 30 if w > h else w * .45) and (w > h or a[1] > G[3]) and a[2] - a[0] > a[3] - a[1] for a in q['s']) and near(q['s'][0][0], q['s'][1][0]) and q['s'][0][3] < q['s'][1][1] and q['s'][0][1] >= 0 and q['s'][0][2] <= w, q)
        check('389 the battery, the clock and the hubs are inside the screen, at its top, apart' + at, len(q['n']) >= 3 and all(a[0] > G[0] and a[2] < G[2] and a[1] > G[1] and a[3] < G[1] + 56 for a in q['n']) and q['n'][0][0] > max(a[2] for a in q['n'][1:]), q)
        e = await pg.evaluate("[getComputedStyle(document.querySelector('.cab-est b')).opacity,document.querySelector('.cab-e .dw-es').getAttribute('aria-label')||document.querySelector('.cab-e .dw-es').textContent,[...document.querySelectorAll('.pr-tx text')].some(t=>t.textContent==='EMERGENCY STOP')]"); check('386 no white word on the red button; its label under it and its spoken name stay' + at, e[0] == '0' and e[1].strip() and e[2], e)
        c = await pg.evaluate("[...document.querySelectorAll('.pr-hu>g>g:first-child>g')].map(g=>g.lastElementChild.previousElementSibling.getAttribute('fill'))"); check('386 the lamps of the hubs are green when they are connected' + at, len(c) == 3 and set(c) == {'#2ee66b'}, c)
        # the longer way of the grip: the whole power at both ends, 0 in the middle, and finer steps between
        S = await pg.evaluate(MID376 + "('.cab-s0 .bdv')"); n = d['lh'] / 2 * d['k']; got = []  # a shorter way makes each px worth more, so the finger and the grip are compared in px
        for q in (1, .5, .25, -.5, -1): await touch('touchStart', {1: S[:2]}); await touch('touchMove', {1: slid(w, h, S, n * (.5 if q > 0 else -.5))}); await touch('touchMove', {1: slid(w, h, S, n * q)}, 250); got.append(await pg.evaluate("(()=>{return +__x3.cab().lv[0].rng.value})()")); await touch('touchEnd', wait=250)
        check('386 full, half, a quarter and back: the grip is under the finger' + at, all(abs(g - 100 * q) * n / 100 <= 5 for g, q in zip(got, (1, .5, .25, -.5, -1))), got); await touch('touchStart', {1: S[:2]}); await touch('touchMove', {1: slid(w, h, S, -n * .5)}); await touch('touchMove', {1: slid(w, h, S, -n - 8)}, 250); v = await pg.evaluate("+__x3.cab().lv[0].rng.value"); await touch('touchEnd', wait=250); check('389 a finger that goes on a little gives the whole power backwards too' + at, v == -100, v); check('386 let go: 0 in the middle' + at, await pg.evaluate("+__x3.cab().lv[0].rng.value===0")); check('386 even: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b386_logo(b):
    """Upright the machine never lies on the battery and the clock or runs out of the screen, however it stands (until 388 the logo was there)."""
    ctx, pg, touch = await opened376(b, 360, 805, AZ385, cab='p', names=NM377); await pg.evaluate("__x3.again({force:1,fix:1})"); await pg.wait_for_function("!!document.querySelector('.cab-3d')", timeout=60000); await pg.wait_for_timeout(800)
    r = await pg.evaluate("""()=>{var G=__x3.g(),A=__x3.cab(),D=A.D,P=__x3.pose(),bad=[],c=document.createElement('canvas'),x,g=D.gl,W=170,H=127;G.dpr=.6;c.width=W;c.height=H;x=c.getContext('2d',{willReadFrequently:true});var L=[(D.hb[0]-g[0])/(g[2]-g[0])*W,(D.hb[1]-7-g[1])/(g[3]-g[1])*H,80/(g[2]-g[0])*W,30/(g[3]-g[1])*H],n=0;
      for(var s=-180;s<180;s+=30) [[0,0,0],[20,30,0],[22,56,-40],[22,-20,30],[-30,-30,0]].forEach(q=>{P.s=s*Math.PI/180;P.b=q[0];P.a=q[1];P.k=q[2];__x3.draw(G,P,A.x3.V,true);x.clearRect(0,0,W,H);x.drawImage(G.cv,0,0,W,H);var d=x.getImageData(L[0],L[1],L[2],L[3]).data,m=0,t=x.getImageData(0,0,W,1).data,u=0;for(var i=3;i<d.length;i+=4) if(d[i]>150) m++;for(i=3;i<t.length;i+=4) if(t[i]>150) u++;n++;if(m/(d.length/4)>.02||u>2) bad.push([s,q,+(m/(d.length/4)).toFixed(3),u])});return [n,bad]}"""); check('386 the battery and the clock are free in every pose, and the machine stays under the top edge', r[0] == 60 and not r[1], r); await ctx.close()

async def t_b386_exc(b):
    """Its excavator: pins where they turn, painted without a floor over the landscape; the model takes the place of the still picture."""
    import io
    from PIL import Image, ImageChops
    ctx, pg, touch = await opened376(b, 805, 360, AZ385, cab='p', names=NM377); r = await pg.evaluate(MESH385, 'vendor/exc3d-p.js'); bad = {k: v for k, v in r['pins'].items() if v > .03}; check('386 excavator: every pin of the bucket linkage is made where it turns', len(r['pins']) == 9 and not bad, r['pins'])
    q = await pg.evaluate(JOIN385, r['len']); check('386 excavator: rods, rocker and link stay joined in every pose', q['n'] > 1500 and not q['bad'], q)
    s = await pg.evaluate("[__x3.s.off||'',getComputedStyle(document.querySelector('.cab-mach')).display,document.querySelector('.cab-mach img').naturalWidth]"); check('386 excavator: no graphics chip: its still picture stands there', s[0] and s[1] != 'none' and s[2] > 500, s)
    async def pic(): return Image.open(io.BytesIO(await pg.screenshot(clip={'x': 290, 'y': 40, 'width': 230, 'height': 150}))).convert('RGB')
    a = await pic(); await pg.evaluate("__x3.again({force:1,fix:1})"); await pg.wait_for_function("!!document.querySelector('.cab-3d')", timeout=60000); await pg.wait_for_timeout(2500); c = await pic(); d = ImageChops.difference(a, c).convert('L'); n = sum(d.histogram()[60:]) / (d.width * d.height); check('386 excavator: the model at rest is the still picture', n < .05, n)
    await pg.evaluate("__x3.set(4,90)"); await pg.wait_for_function("__x3.pose().s>.25", timeout=60000); await pg.evaluate("__x3.set(4,0)"); await pg.wait_for_timeout(1500); e = await pic(); d = ImageChops.difference(c, e).convert('L'); n = sum(d.histogram()[60:]) / (d.width * d.height); check('386 excavator: it swings', n > .05, n)
    src = "[__x3.g()&&__x3.g().src,__x3.s.off||'',document.querySelectorAll('.cab-3d').length]"
    g = await pg.evaluate(src); check('386 excavator: it is its own machine', g == ['vendor/exc3d-p.js', '', 1], g)
    check('386 excavator: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()

# ---- build 387, his words on 386 with two marked photos ----
async def t_b387_estop(b):
    """"Buatkan gelang kuning luar untuk e-stop button. Button ini perlu ada animation apabila ditekan": a yellow ring all round the button; its head goes down under the finger at once, stays down while everything is stopped and comes up on release, also with Animations Off."""
    import io, math
    from PIL import Image
    for w, h, an in ((805, 360, 'on'), (360, 805, 'off')):
        ctx, pg, touch = await opened376(b, w, h, cab='p', anim=an); at = ' (%dx%d, animations %s)' % (w, h, an); await pg.wait_for_timeout(500)
        c = await pg.evaluate("(()=>{var A=__x3.cab(),D=A.D,x=document.querySelector('.cab-x').getBoundingClientRect();return [x.left+(A.w-D.W*A.k)/2+D.es[0]*A.k,x.top+A.dy+D.es[1]*A.k,D.eR*A.k]})()")
        im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w; bad = []
        for a in range(0, 360, 15):
            q = im.getpixel((int((c[0] + 1.445 * c[2] * math.cos(math.radians(a))) * z), int((c[1] + 1.445 * c[2] * math.sin(math.radians(a))) * z)))
            if not (q[0] > 190 and q[1] > 110 and q[2] < 140): bad.append((a, q))
        check('387 E-Stop has a yellow ring all round' + at, not bad, bad)
        S = "(()=>{var e=document.querySelector('.pr-es img');return e?[new DOMMatrix(getComputedStyle(e).transform).a,+getComputedStyle(document.querySelector('.pr-er')).opacity]:null})()"
        r = await pg.evaluate(S); await touch('touchStart', {1: c[:2]}, 0); await pg.wait_for_timeout(200); d = await pg.evaluate(S); check('387 E-Stop goes down under the finger, and its ring lights up' + at, r and d and r[0] == 1 and r[1] == 0 and d[0] < .95 and d[1] > .5, [r, d])
        await touch('touchEnd', wait=700); u = await pg.evaluate(S); check('387 E-Stop stays down while everything is stopped' + at, u and u[0] < .97 and u[1] > .1 and await pg.evaluate("__t.S.estop"), u)
        await touch('touchStart', {1: c[:2]}); await touch('touchEnd', wait=900); u = await pg.evaluate(S); check('387 E-Stop released: the head is up again, the light is out' + at, u and abs(u[0] - 1) < .01 and u[1] < .02 and not await pg.evaluate("__t.S.estop"), u); check('387 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b387_ball(b):
    """"Bola di bawah stick tidak bergerak, hanya stick yg bergerak": the ball under the stick turns with it, its marks go the way of the push, and it comes back."""
    for w, h, an in ((805, 360, 'on'), (360, 805, 'off')):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, anim=an); at = ' (%dx%d, animations %s)' % (w, h, an); c = (await pg.evaluate(MID376 + "('.cab-p0')"))[:2]; await pg.wait_for_timeout(400)
        # what is drawn on the ball: how much, and where its middle lies, from -1 to 1
        B = "(()=>{var e=document.querySelector('.pr-ball');if(!e) return null;var d=e.getContext('2d').getImageData(0,0,e.width,e.height).data,n=0,x=0,y=0;for(var i=3,j=0;i<d.length;i+=4,j++) if(d[i]>40){n++;x+=j%e.width;y+=j/e.width|0}return [n/(e.width*e.height),x/n/e.width*2-1,y/n/e.height*2-1]})()"
        r = await pg.evaluate(B); check('387 the ball has marks that show how it turns' + at, r and r[0] > .02 and abs(r[1]) < .02 and abs(r[2]) < .02, r)
        for n, x, y in (('left', -1, 0), ('right', 1, 0), ('up', 0, -1), ('down', 0, 1), ('up and right', .7, -.7)):
            await touch('touchStart', {1: c}); await touch('touchMove', {1: (c[0] + 34 * x, c[1] + 34 * y)}, 450); q = await pg.evaluate(B); k = await pg.evaluate("(()=>{var e=[...document.querySelectorAll('.cab-x>img.cab-k0')].pop().style.transform;return e})()"); await touch('touchEnd', wait=700); u = await pg.evaluate(B)
            m = q and [q[1] - r[1], q[2] - r[2]]; check('387 pushed %s: the ball turns with the stick%s' % (n, at), q and abs(m[0]) + abs(m[1]) > .03 and (m[0] * x + m[1] * y) ** 2 > .8 * (m[0] ** 2 + m[1] ** 2), [r, q, k]); check('387 let go after %s: the ball is back%s' % (n, at), u and all(abs(p - o) < .002 for p, o in zip(u, r)), [r, u])
        check('387 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b387_slider(b):
    """"value pada slider tidak diperlukan sebab value sudah ada pada paparan power bar": a pushed slider shows its name and no figure; the figure is on the meter. A name of two words fits under its meter."""
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377); at = ' (%dx%d)' % (w, h); s = (await pg.evaluate(MID376 + "('.cab-s0 .bdv')"))[:2]; L = (await pg.evaluate(MID376 + "('.cab-p0')"))[:2]
        await touch('touchStart', {1: s, 2: L}); await touch('touchMove', {1: slid(w, h, s, 60), 2: (L[0], L[1] - 30)}, 500)
        q = await pg.evaluate("[...document.querySelectorAll('.pr-sl')].map(e=>[e.textContent.trim(),!!e.querySelector('b,svg'),+getComputedStyle(e.querySelector('span')).opacity])"); check('387 a pushed slider shows its name and no figure' + at, len(q) == 2 and all('Swing' in t and not any(x.isdigit() for x in t) and not v and o == 1 for t, v, o in q), q)
        m = await pg.evaluate(PRO386); check('387 the figure is on the meter' + at, any(v[1] > 20 for v in m), m)
        t = await pg.evaluate("(()=>{var o=[],l=[...document.querySelectorAll('.pr-pc.on :is(.pr-t,.pr-n)')].filter(e=>e.textContent).map(e=>[e.textContent,e.getBoundingClientRect()]);l.forEach((a,i)=>{if(/\u2026/.test(a[0])) o.push('cut: '+a[0]);l.slice(0,i).forEach(c=>{if(Math.min(a[1].right,c[1].right)-Math.max(a[1].left,c[1].left)>.5&&Math.min(a[1].bottom,c[1].bottom)-Math.max(a[1].top,c[1].top)>4) o.push(a[0]+' on '+c[0])})});return [l.map(a=>a[0]),o]})()"); check('387 the names under the meters are whole and apart' + at, t[0] and not t[1], t)
        await touch('touchEnd', wait=500); check('387 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b387_tracks(b):
    """"Ketika stick excavator track di tolak ke kanan @ kiri, track perlu berpusing ke kanan@kiri juga. Body stay, track berpusing"."""
    for v in ('p',):
        ctx, pg, touch = await opened376(b, 805, 360, AZ385, cab=v, names=NM377); await pg.evaluate("__x3.again({force:1,fix:1,nd:1})"); await pg.wait_for_function("!!document.querySelector('.cab-3d')", timeout=60000); await pg.wait_for_timeout(500); c = (await pg.evaluate(MID376 + "('.cab-p0')"))[:2]
        # the angle that the undercarriage, a wheel and the body are drawn at, seen from above, in degrees
        A = "(()=>{var P=__x3.pose(),l=__x3.list(P),f=(n,i)=>{var m=l.filter(e=>e[0]===n)[0][1];return Math.atan2(m[i+1],m[i])*57.2958};return {base:f('base',0),shoe:f('shoe',0),upper:f('upper',0),away:!!document.querySelector('.cab-rst')&&!document.querySelector('.cab-rst').hidden}})()"; r = await pg.evaluate(A); check('387 %s: at rest the tracks point the way of the body' % v, abs(r['base']) < .1 and abs(r['upper']) < .1, r)
        for n, dx, sg in (('right', 34, -1), ('left', -34, 1)):
            await touch('touchStart', {1: c}); await touch('touchMove', {1: (c[0] + dx, c[1])}, 700); q = await pg.evaluate(A); await touch('touchEnd', wait=900); u = await pg.evaluate(A)
            check('387 stick to the %s: the tracks turn %s' % (n, n), q['base'] * sg > 3 and abs(q['base'] - q['shoe']) < .01, q); check('387 stick to the %s: the body stays' % n, abs(q['upper']) < .1 and abs(u['upper']) < .1, [q, u])
            check('387 the round button is there', u['away'], u); await pg.evaluate("document.querySelector('.cab-rst').click()"); await pg.wait_for_timeout(2500); u = await pg.evaluate(A); check('387 the round button puts the tracks back', abs(u['base']) < .3, u)
        await touch('touchStart', {1: c}); await touch('touchMove', {1: (c[0], c[1] - 34)}, 600); q = await pg.evaluate(A); await touch('touchEnd', wait=300); check('387 straight on: nothing turns', abs(q['base']) < .3, q)
        k = await pg.evaluate("(()=>{var L=__x3.lim,n=0,bad=0,P=__x3.pose();for(var h=-3.1;h<3.1;h+=.2) for(var s=-3;s<3;s+=.5){n++;if(Math.abs(__x3.hit(0,0,0,s+h)-__x3.hit(0,0,0,s+h+2*Math.PI))>1e-6) bad++}return [n,bad]})()"); check('387 the bucket minds the tracks at every angle between them', k[0] > 100 and not k[1], k)
        check('387 no page errors ' + v, not pg.errors, pg.errors[:3]); await ctx.close()

# ---- build 388, his words on 387 with a marked photo ----
async def t_b388_stop(b):
    """"Photo1, buang release & kotak e-stop": in Pro yellow neither the word nor the red box is there while E-Stop is on. It must still be plain that all is stopped, and a tap on the red button must release it, also when Volume Up set it. The yellow cab and other pages keep the box."""
    V = "(()=>{var e=document.querySelector('#esBanner'),q=e.getBoundingClientRect(),c=getComputedStyle(e);return !e.hidden&&q.width>0&&+c.opacity>.1&&c.visibility!=='hidden'})()"
    for w, h, an in ((805, 360, 'on'), (360, 805, 'off'), (310, 690, 'on')):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, anim=an); at = ' (%dx%d, animations %s)' % (w, h, an); E = (await pg.evaluate(MID376 + "('.cab-e .dw-es')"))[:2]; L = (await pg.evaluate(MID376 + "('.cab-p0')"))[:2]
        for how, on in (('Volume Up', "window.mk6VolUp()"), ('a gamepad', "window.mk6VolUp('Gamepad')"), ('the red button', None)):
            if on: await pg.evaluate(on)
            else: await touch('touchStart', {1: E}); await touch('touchEnd')
            await pg.wait_for_timeout(500); q = await pg.evaluate("[__t.S.estop," + V + ",+getComputedStyle(document.querySelector('.cab-est b')).opacity,document.querySelector('.pr-es').classList.contains('on'),+getComputedStyle(document.querySelector('.pr-er')).opacity>.15,document.querySelector('.pr-lp[data-l=ALARM]').classList.contains('on')]")
            check('388 stopped by %s: no box, no word RELEASE; the button is down, its ring and ALARM are lit%s' % (how, at), q == [True, False, 0, True, True, True], q)
            t = await pg.evaluate("(()=>{var q=document.querySelector('.cab-cam').getBoundingClientRect(),e=document.elementFromPoint(q.left+q.width/2,q.top+q.height*.3);return e&&e.id})()"); check('388 nothing unseen lies over the screen' + at, t != 'esBanner', t)
            await touch('touchStart', {1: L}); await touch('touchMove', {1: (L[0], L[1] - 34)}, 300); o = await pg.evaluate("[" + OUT376 + ".every(v=>!v),document.querySelectorAll('.pr-ar.on').length]"); await touch('touchEnd', wait=300); check('388 a stick pushed while stopped drives nothing, and its arrows stay white' + at, o == [True, 0], o)
            await touch('touchStart', {1: E}); await touch('touchEnd', wait=500); q = await pg.evaluate("[__t.S.estop,document.querySelector('.pr-es').classList.contains('on')]"); check('388 a tap on the red button releases it after %s%s' % (how, at), q == [False, False], q)
        await pg.evaluate("window.mk6VolUp()"); await pg.evaluate("window.mk6VolUp()"); q = await pg.evaluate("[__t.S.estop,document.querySelector('#toast').textContent]"); check('388 a second Volume Up releases nothing and names the red button' + at, q[0] and 'red button' in q[1], q)
        check('388 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b388_arrows(b):
    """"Buang lengkung kuning & gantikan anak panah putih dengan warna kuning glow apabila joystick aktif" (388); "anak panah dalam bulatan merah tidak boleh berubah warna, default putih" (390): the four on the plate turn yellow, the two curved ones beside it never change."""
    import io
    from PIL import Image, ImageChops
    for w, h, an in ((805, 360, 'on'), (360, 805, 'off')):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, anim=an); at = ' (%dx%d, animations %s)' % (w, h, an); c = [(await pg.evaluate(MID376 + "('.cab-p%d')" % i))[:2] for i in (0, 1)]; await pg.wait_for_timeout(300)
        A = "[...document.querySelectorAll('.pr-ar')].map(e=>[+(+getComputedStyle(e).opacity).toFixed(2),Object.fromEntries([...e.querySelectorAll('[data-a]')].map((g,i)=>[g.dataset.a,+g.firstChild.style.opacity]))])"
        async def curved():  # the band between the plate and the edge of the housing, left and right of each stick: its picture (the light of the plate's own arrows may just touch its edge)
            im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w; o = []
            for m in await pg.evaluate("(()=>{var A=__x3.cab(),x=document.querySelector('.cab-x').getBoundingClientRect(),D=A.D;return D.stk.map(c=>[x.left+(A.w-D.W*A.k)/2+c[0]*A.k,x.top+A.dy+c[1]*A.k,(D.Ri+D.Ro)/2*A.k])})()"):
                for a in (-1, 1): q = im.crop([int((m[0] + a * m[2] - 5) * z), int((m[1] - 8) * z), int((m[0] + a * m[2] + 5) * z), int((m[1] + m[2] * .3) * z)]); o.append(q)
            return o
        rest = await curved(); q = await pg.evaluate(A); check('388 at rest the arrows are white' + at, len(q) == 2 and all(v[0] == 0 for v in q), q); check('388 the yellow arc is gone' + at, await pg.evaluate("!document.querySelector('.cab-x :is(.cab-g0,.cab-g1),.cab-x img[src*=beam]')"))
        for i in (0, 1):
            for n, x, y, top in (('up', 0, -1, 'u'), ('right', 1, 0, 'r'), ('down', 0, 1, 'd'), ('left', -1, 0, 'l'), ('up and right', .7, -.7, 'ur')):
                await touch('touchStart', {1: c[i]}); await touch('touchMove', {1: (c[i][0] + 30 * x, c[i][1] + 30 * y)}, 450); q = await pg.evaluate(A); d = [(max(v for _, v in ImageChops.difference(a, e).getextrema()), sum(1 for p in e.getdata() if min(p) > 205)) for a, e in zip(rest, await curved())]; check('390 stick %d pushed %s: the curved arrows stay as they are, white%s' % (i, n, at), len(d) == 4 and all(v < 24 and k > 30 for v, k in d), d); await touch('touchEnd', wait=500); u = await pg.evaluate(A); g = q[i][1] if len(q) == 2 else {}
                check('388 stick %d pushed %s: its arrows are yellow, the ones it goes to glow most, the other stick stays white%s' % (i, n, at), len(q) == 2 and q[i][0] > .95 and q[1 - i][0] == 0 and len(g) == 4 and all((v >= .55) == (k[0] in top) for k, v in g.items()), q); check('388 let go: white again' + at, len(u) == 2 and u[i][0] < .05, u)
        # each lit arrow lies on the white one that is in the picture
        d = await pg.evaluate("(()=>{var A=__x3.cab(),x=document.querySelector('.cab-x').getBoundingClientRect(),D=A.D;return [...document.querySelectorAll('.pr-ar')].map((e,i)=>[...e.querySelectorAll('[data-a]')].map(g=>{var q=g.lastChild.getBoundingClientRect(),X=x.left+(A.w-D.W*A.k)/2+D.stk[i][0]*A.k,Y=x.top+A.dy+D.stk[i][1]*A.k;return Math.hypot(q.left+q.width/2-X,q.top+q.height/2-Y)/A.k/D.Ri}))})()"); check('388 the lit arrows lie on the white ones' + at, len(d) == 2 and all(.80 < v < .87 for l in d for v in l), d)
        check('388 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b388_keys(b):
    """"Masukkan animasi pada 5 butang": each key goes down under the finger, its icon moves, a ring runs out; it comes back. With Animations Off it only goes down. The dot of Record keeps beating while it records."""
    for w, h, an in ((805, 360, 'on'), (360, 805, 'on'), (805, 360, 'off')):
        l = w > h; ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, anim=an); at = ' (%dx%d, animations %s)' % (w, h, an); await pg.wait_for_timeout(300)
        S = "k=>{var e=document.querySelector('.pr-ky[data-key='+k+']');if(!e||!e.querySelector('.pr-kb')) return null;return [new DOMMatrix(getComputedStyle(e.querySelector('.pr-kb')).transform).a,e.getAnimations({subtree:true}).filter(a=>a.animationName).length]}"
        for k, s in (('lock', '#dbLock' if l else '#bdLock'), ('rec', '#dbRec' if l else '#dRec'), ('cam', '.cab-hot:not(.pr-hot):not(.cab-rst)'), ('prog', '.pr-hot')) + ((('more', '#dbMore'),) if l else ()):
            c = (await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'))[:2]; r = await pg.evaluate(S, k); await touch('touchStart', {1: c}, 0); await pg.wait_for_timeout(120); d = await pg.evaluate(S, k); await touch('touchCancel', wait=900); u = await pg.evaluate(S, k)
            check('388 %s goes down under the finger%s%s' % (k, ' and moves' if an == 'on' else ', without movement', at), r and d and r == [1, 0] and d[0] < .93 and (d[1] >= 2 if an == 'on' else d[1] == 0), [r, d]); check('388 %s is back after it%s' % (k, at), u and abs(u[0] - 1) < .01 and u[1] == 0, u)
        check('388 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b390_warn(b):
    """"Ya, nyalakan WARN": WARN is lit while the app gets a lost hub back: the seconds before a try and the try itself. Not at the first connection, not after it is back, not once the app gives up or is told to stop."""
    LP = "[[...document.querySelectorAll('.pr-lp')].map(e=>+e.classList.contains('on')).join(''),document.querySelector('.pr-tm').textContent]"
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, hubs=(0, 1, 2), link=False); at = ' (%dx%d)' % (w, h)
        async def lamps(ms=600): await pg.wait_for_timeout(ms); return await pg.evaluate(LP)
        r = await lamps(); check('390 before the first connection no lamp is lit' + at, r[0] == '000', r)
        await pg.evaluate("document.getElementById('hubConn').click();onHubState('connecting')"); r = await lamps(); check('390 the first connection is no warning' + at, r[0] == '000', r)
        await pg.evaluate("onHubState('ready')"); r = await lamps(); check('390 connected: READY alone' + at, r[0] == '100', r)
        await pg.evaluate("onHubState('error')"); r = await lamps(); check('390 reconnecting: WARN alone' + at, r[0] == '010' and 'econnecting' in r[1], r)
        r = await lamps(3300); check('390 during the try itself WARN stays lit' + at, r[0] == '010' and 'econnecting' not in r[1], r)
        await pg.evaluate("onHubState('ready')"); r = await lamps(); check('390 the hub is back: READY alone' + at, r[0] == '100', r)
        await pg.evaluate("onHubState('error')"); await lamps(); await pg.evaluate("document.getElementById('nhConnGo').click()"); r = await lamps(); check('390 told to stop: WARN goes out' + at, r[0] == '000', r)
        check('390 warn: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b390_ask(b):
    """"cantikkan popup window": Pro yellow on a board with other controls opens a window that fits every screen, waits for the answer, and does what its buttons say. The message with a button (Undo and others) keeps its button inside the box."""
    BD = [{'k': 'j', 'c': 0, 'd': 1, 'm': 'axis', 'w': 1}]
    for w, h, ui, font in ((360, 805, 'dark', 85), (393, 873, 'light', 0), (413, 924, 'dark', 0), (300, 640, 'dark', 112), (805, 360, 'dark', 0)):
        ctx, pg, touch = await opened376(b, w, h, BD, cab='', names=NM377, font=font, link=False); at = ' (%dx%d, %s, letters %d)' % (w, h, ui, font or 100); await pg.evaluate("u=>{__t.store.prefs.ui=u;__t.save();mk6Go('medit')}", ui); await pg.wait_for_timeout(300)
        PICK = "document.querySelector('#lookSeg [data-cab=p]').click()"; ST = "[(__t.C.cab||''),__t.C.board.map(w=>w.k).join(''),document.querySelectorAll('.ck-ov').length]"
        await pg.evaluate(PICK); await pg.wait_for_timeout(500); r = await pg.evaluate("(()=>{var b=[...document.querySelectorAll('.ck-sh .ck-go,#toast .t-undo')].filter(e=>e.offsetWidth)[0],o=b.closest('.ck-sh,#toast').getBoundingClientRect(),r=b.getBoundingClientRect();return [r.left-o.left,o.right-r.right,!!b.closest('.ck-sh')]})()"); check('390 the button Use Excavator is inside its window' + at, r[0] >= 8 and r[1] >= 8 and r[2], r)
        if not r[2]: await ctx.close(); continue
        r = await pg.evaluate("(()=>{var s=document.querySelector('.ck-sh'),b=s.getBoundingClientRect(),o=[];s.querySelectorAll('.ck-im,h3,li,p,button').forEach(e=>{var r=e.getBoundingClientRect();if(r.left<b.left-1||r.right>b.right+1||e.scrollWidth>e.clientWidth+1) o.push(e.textContent||e.className)});return [o,b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight,s.querySelector('img').naturalWidth>0,[...s.querySelectorAll('button')].every(e=>e.getBoundingClientRect().height>=40),s.scrollHeight-s.clientHeight]})()")
        check('390 the window and all in it fit' + at, not r[0] and r[1] and r[2] and r[3] and (w > h or r[4] <= 1), r)
        await pg.wait_for_timeout(200); await pg.evaluate("document.querySelector('.ck-no').click()"); r = await pg.evaluate(ST); check('390 Not now: nothing changes' + at, r == ['', 'j', 0], r)
        await pg.evaluate(PICK); await pg.evaluate("mk6WinClose()"); r = await pg.evaluate(ST); check('390 the Back key of the phone closes it, nothing changes' + at, r == ['', 'j', 0], r)
        await pg.evaluate(PICK); await pg.evaluate("document.querySelector('.ck-go').click()"); await pg.wait_for_timeout(300); r = await pg.evaluate(ST); check('390 Use Excavator: the controls and the look are there' + at, r[0] == 'p' and r[1].count('s') == 2 and r[2] == 0, r)
        await pg.evaluate("(()=>{var p=__t.store.profiles;p.push(JSON.parse(JSON.stringify(Object.assign({},p[0],{id:'zz',name:'A model with a very long name'}))));__t.save();mk6Go('m-pad');var s=document.getElementById('gpCopy');s.dispatchEvent(new Event('focus'));s.value='zz';s.dispatchEvent(new Event('change'))})()"); await pg.wait_for_timeout(500); r = await pg.evaluate("(()=>{var t=document.querySelector('#toast'),a=t.getBoundingClientRect(),b=t.querySelector('.t-undo').getBoundingClientRect();return [a.left,a.right,b.left,b.right,a.width/innerWidth]})()"); check('390 a message with a button: the button is inside the box, the box on the screen' + at, r[0] >= 0 and r[1] <= w and r[2] > r[0] and r[3] <= r[1] - 8, r)
        await pg.evaluate("b=>{delete __t.C.cab;__t.C.board=__t.cleanBoard(b);__t.save();__t.syncBoard();mk6Go('medit');document.querySelector('#lookSeg [data-cab=c]').click()}", BD); await pg.wait_for_timeout(500); r = await pg.evaluate("(()=>{var s=document.querySelector('.ck-sh'),i=s.querySelector('img');return [s.querySelector('h3').textContent,i.getAttribute('src'),i.naturalWidth>0]})()"); await pg.evaluate("document.querySelector('.ck-go').click()"); await pg.wait_for_timeout(300); q = await pg.evaluate(ST); check('390 the same window for Dark carbon, with its own picture and name' + at, r == ['Dark carbon needs the Excavator controls', 'img/cab-c/look.webp', True] and q[0] == 'c' and q[1].count('s') == 2, [r, q])
        check('390 ask: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b390_carbon(b):
    """"Tambah tema dark carbon": the board of Pro yellow in other colours. Every place is Pro yellow's own, every picture is there, every word on the carbon is light and easy to read, it drives, it can be picked and left again, and it stays after a restart and in a backup."""
    import io
    from PIL import Image
    lum = lambda c: sum(k * ((v / 255 / 12.92) if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), c))
    PL = "(()=>{var A=__x3.cab(),o=[];document.querySelectorAll('.cab-x img,.cab-x svg,.cab-x text,.pr-lp,.pr-sl').forEach(e=>{if(e.closest('.pr-tm,.pr-hu,.pr-pc')) return;var r=e.getBoundingClientRect();o.push([e.tagName,r.left,r.top,r.width,r.height].map(v=>typeof v==='number'?Math.round(v):v).join())});return [JSON.stringify(A.D),o]})()"
    async def size(w, h):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, hubs=(0, 1, 2)); at = ' (%dx%d)' % (w, h); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(500); y = await pg.evaluate(PL); miss = []; pg.on('response', lambda r: r.status >= 400 and miss.append(r.url)); pg.on('requestfailed', lambda r: 'cab-' in r.url and miss.append(r.url))
        await pg.evaluate("mk6Go('medit');document.querySelector('#lookSeg [data-cab=c]').click();mk6Go('drive')"); await pg.wait_for_timeout(900); c = await pg.evaluate(PL); check('390 carbon: every part stands where it stands in Pro yellow' + at, y[0] == c[0] and len(y[1]) > 40 and len(y[1]) == len(c[1]) and all(m.split(',')[0] == n.split(',')[0] and all(abs(int(k) - int(l)) <= 1 for k, l in zip(m.split(',')[1:], n.split(',')[1:])) for m, n in zip(y[1], c[1])), [q for q in zip(y[1], c[1]) if q[0] != q[1]][:3])
        r = await pg.evaluate("[document.documentElement.classList.contains('cab-ca'),[...document.querySelectorAll('.cab-x img')].filter(e=>!e.naturalWidth).map(e=>e.src),[...document.querySelectorAll('.cab-x img')].some(e=>/cab-c.body/.test(e.src))]"); check('390 carbon: every picture is there' + at, r == [True, [], True] and not miss, [r, miss[:3]])
        T = await pg.evaluate("""()=>{var s=document.querySelector('.pr-gls').getBoundingClientRect(),o=[];[...document.querySelectorAll('.cab-x text')].forEach(e=>{if(!e.textContent.trim()||e.closest('.pr-pc,.pr-es')) return;var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!r.width||x>s.left&&x<s.right&&y>s.top&&y<s.bottom) return;for(var q=e,v=1;q&&q.nodeType===1;q=q.parentElement) v*=+getComputedStyle(q).opacity;if(v<.05||e.getAttribute('visibility')) return;o.push([e.textContent.trim(),getComputedStyle(e).fill,[r.left,r.top,r.right,r.bottom]])});return o}"""); await pg.evaluate("document.querySelectorAll('.pr-tx text').forEach(e=>e.style.visibility='hidden')"); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); await pg.evaluate("document.querySelectorAll('.pr-tx text').forEach(e=>e.style.visibility='')"); z = im.width / w; bad = []
        for t, f, q in T:
            f = tuple(int(float(v)) for v in f[f.index('(') + 1:f.index(')')].split(',')[:3]); p = sorted(im.crop([int(v * z) for v in q]).getdata(), key=lum); g = p[int(len(p) * .8)]; k = (lum(f) + .05) / (lum(g) + .05)
            if min(f) < 200 or k < 4.5: bad.append([t, f, g, round(k, 1)])
        check('390 carbon: every word is light and easy to read, the paint behind it too dark to hide it' + at, len(T) >= 10 and not bad, bad or len(T))
        P = (await pg.evaluate(MID376 + "('.cab-p0')"))[:2]; await touch('touchStart', {1: P}); await touch('touchMove', {1: (P[0], P[1] - 40)}, 350); o = await pg.evaluate(OUT376); a = await pg.evaluate("getComputedStyle(document.querySelector('.pr-ar.on path')).fill"); await touch('touchEnd', wait=250); check('390 carbon: it drives, and the arrows of the plate light up yellow' + at, o[0] > 5 and o[1] > 5 and a == 'rgb(240, 176, 24)', [o, a])
        await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); check('390 carbon: it stays after a restart' + at, await pg.evaluate("__t.C.cab==='c'&&document.documentElement.classList.contains('cab-ca')"))
        cfg = await pg.evaluate("JSON.parse(JSON.stringify(__t.C))"); await pg.evaluate("t=>onImportText(t)", json.dumps({'app': 'mk6console', 'version': 3, 'profiles': [{'name': 'Carbon digger', 'label': 'Carbon digger', 'cfg': cfg}]})); await pg.wait_for_timeout(500); q = await pg.evaluate("(()=>{var p=__t.store.profiles.filter(p=>p.name==='Carbon digger'||p.label==='Carbon digger')[0];return p&&p.cfg.cab})()"); check('390 carbon: it stays in a backup' + at, q == 'c', q)
        await pg.evaluate("mk6Go('medit');document.querySelector('#lookSeg [data-cab=p]').click();mk6Go('drive')"); await pg.wait_for_timeout(700); r = await pg.evaluate("[__t.C.cab,document.documentElement.classList.contains('cab-ca'),[...document.querySelectorAll('.cab-x img')].some(e=>/cab-c/.test(e.src)),getComputedStyle([...document.querySelectorAll('.pr-tx text')].pop()).fill]"); check('390 back to Pro yellow: nothing of the carbon stays' + at, r == ['p', False, False, 'rgb(22, 18, 12)'], r)
        # a name that needs the room has no line beside it: wider letters than this computer's leave three
        q = await pg.evaluate("[...document.querySelectorAll('.pr-da')].map(g=>[...g.children].map(e=>[getComputedStyle(e).stroke,+e.getAttribute('stroke-width')]))"); check('390 the short white lines above the sticks look like the curved arrows: white with a thin dark edge' + at, 3 <= len(q) <= 4 and all(len(x) == 2 and x[0][0] == 'rgb(20, 13, 4)' and x[1][0] == 'rgb(255, 253, 248)' and 1.4 <= x[0][1] - x[1][1] <= 1.8 for x in q), q)
        check('390 carbon: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(size(805, 360), size(360, 805)); await asyncio.gather(size(924, 413), size(310, 690))

async def t_b391_ring(b):
    """"Line screen nampak bertindih": on Dark carbon no bright line of a joystick's ring runs under or beside the frame of the screen, and upright the two rings stay apart. Measured in the picture of the body: along the ring, from the frame outwards, there is only dark carbon. "tukar warna Oren kepada warna kuning": nothing on the body is orange."""
    ctx, pg, touch = await opened376(b, 805, 360, AZ385, cab='c', names=NM377)
    import math, re, urllib.parse
    from PIL import Image
    at = os.path.dirname(urllib.parse.unquote(re.sub('^file://', '', HTML.split('?')[0]))) + '/img/cab-c/body-%s.webp'
    for v in 'lp':
        D = await pg.evaluate("v=>{var D=__x3.cab().K[v==='l'?'land':'port'];return {W:D.W,H:D.H,gl:D.gl,stk:D.stk,es:D.es,eR:D.eR}}", v); im = Image.open(at % v).convert('RGB'); z = im.width / D['W']; px = lambda x, y: im.getpixel((int(x * z), int(y * z))); near = []; orange = 0; g = D['gl']
        for sx, sy in D['stk']:
            for a in range(720):
                for k in range(11):
                    R = (107.5 if v == 'l' else 84) + k * .4; x, y = sx + R * math.cos(math.radians(a / 2)), sy + R * math.sin(math.radians(a / 2))
                    if not (1 < x < D['W'] - 1 and 1 < y < D['H'] - 1): continue
                    if v == 'l':
                        e = math.hypot(max(g[0] + 20 - x, 0, x - g[2] + 20), max(y - g[3] + 20, 0)) - 20  # how far outside the screen
                        if not 9.5 < e < 13: continue
                    elif abs(x - 180) > .8 or abs(y - sy) > 10: continue
                    near.append(max(px(x, y)))
        for y in range(2, D['H'] - 2):
            for x in range(2, D['W'] - 2):
                if g[0] - 8 < x < g[2] + 8 and y < g[3] + 8 or math.hypot(x - D['es'][0], y - D['es'][1]) < D['eR'] * 1.2: continue
                p = px(x, y); orange += p[0] > 150 and p[1] < p[0] * .62 and p[2] < p[0] * .5
        near.sort(reverse=True); r = [len(near), near[0], near[len(near) // 20], orange]
        check('391 no ring line beside the frame, or between the two rings (%s)' % v, r[0] > 20 and r[2] < 105, r); check('391 nothing on the carbon is orange (%s)' % v, r[3] < 120, r)  # a few points at the edge of yellow on black; 390 had over 2000
    check('391 ring: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b392_yellow(b):
    """"Untuk warna kuning, gunakan warna kuning dari dalam slider. Pastikan quality FHD": on both boards every yellow is the one of the line in the sliders, in the words and in the pictures, every picture has the pixels of the owner's OPPO (1240 across), and upright the frame of the screen touches nothing below it."""
    import colorsys, io
    from PIL import Image
    Y = 'rgb(240, 176, 24)'; HUE = colorsys.rgb_to_hsv(240, 176, 24)[0] * 360
    async def one(cab, w, h):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab=cab, names=NM377, hubs=(0, 1, 2)); at = ' (%s, %dx%d)' % (cab, w, h); await pg.wait_for_timeout(600)
        r = await pg.evaluate("""()=>{var c=(s,k)=>[...document.querySelectorAll(s)].map(e=>getComputedStyle(e)[k]),A=__x3.cab(),z=[...document.querySelectorAll('.cab-x img')].map(e=>[e.src.split('/').pop(),+(e.naturalWidth/e.offsetWidth).toFixed(2)]);
          return {tag:c('.pr-sl i','color'),arrow:c('.pr-ar path','fill'),logo:[...document.querySelectorAll('.pr-tx path[d^="M612 520"]')].map(e=>e.getAttribute('fill')),thin:z.filter(q=>q[1]<3.4),n:z.length}}""")
        check('392 words, arrows and logo have the yellow of the sliders, the slash of the logo is white on the yellow body' + at, len(r['tag']) == 2 and len(r['arrow']) >= 16 and set(r['tag'] + r['arrow']) == {Y} and r['logo'] == ['#f0b018' if cab == 'c' else '#fffdf8'], r)
        check('392 every picture has a pixel for each pixel of the phone' + at, r['n'] > 20 and not r['thin'], r['thin'])
        q = await pg.evaluate("""()=>{var A=__x3.cab(),D=A.D,X=v=>(A.w-D.W*A.k)/2+v*A.k,Y=v=>A.dy+v*A.k;return {k:A.k,gl:D.gl.map((v,i)=>i%2?Y(v):X(v)),es:[X(D.es[0]),Y(D.es[1]),D.eR*A.k],stk:D.stk.map(c=>[X(c[0]),Y(c[1]),D.Ri*A.k]),key:D.ky.map(c=>[X(c[1]),Y(c[2]),D.kr*A.k]),lv:D.lv.map(c=>[X(c[0]),Y(c[1]),D.lh*A.k])}}""")
        im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w; import math
        def hues(c, r0, r1):
            o = []
            for a in range(0, 360, 2):
                for k in range(9):
                    R = r0 + (r1 - r0) * k / 8; p = im.getpixel((min(im.width - 1, max(0, int((c[0] + R * math.cos(math.radians(a))) * z))), min(im.height - 1, max(0, int((c[1] + R * math.sin(math.radians(a))) * z)))))
                    if p[0] > 130 and max(p) - min(p) > 80 and p[1] > p[2] + 40: o.append(colorsys.rgb_to_hsv(*p)[0] * 360)
            o.sort(); return o
        S = [('E-Stop ring', q['es'], q['es'][2] * 1.41, q['es'][2] * 1.47), ('knob', q['stk'][0], q['stk'][0][2] * .33, q['stk'][0][2] * .41), ('key', q['key'][0], q['key'][0][2] * .78, q['key'][0][2] * .93)] + ([('ring of the joystick', q['stk'][0], (107 if w > h else 82.6) * q['k'], (108.6 if w > h else 84.2) * q['k'])] if cab == 'c' else [])
        for n, c, r0, r1 in S:
            o = hues(c, r0, r1); check('392 %s: the yellow of the sliders' % n + at, len(o) > 60 and abs(o[len(o) // 2] - HUE) < 2.5 and abs(o[len(o) // 20] - HUE) < 7 and abs(o[-len(o) // 20] - HUE) < 7, [len(o), HUE] + (o and [o[len(o) // 20], o[len(o) // 2], o[-len(o) // 20]]))
        if h > w and cab == 'c':
            # from the frame down to what stands below it there is a quiet band of dark carbon
            k = q['k']; bad = []
            for x in (q['es'][0], q['lv'][0][0] - 50 * k, q['lv'][0][0], q['lv'][0][0] + 50 * k):
                y0 = q['gl'][3] + 7.6 * k; row = [max(im.getpixel((int(x * z), int((y0 + d * k / 4) * z)))) for d in range(20)]; n = m = 0
                for v in row: n = n + 1 if v < 90 else 0; m = max(m, n)
                if m < 16: bad.append([round(x), row])
            check('392 upright the frame of the screen touches nothing below it' + at, not bad, bad)
        check('392 yellow: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    for cab in 'cp': await asyncio.gather(one(cab, 805, 360), one(cab, 360, 805))

async def t_b393_back(b):
    """"Masukkan transparent return to default switch, sekarang berwarna kuning": on both boards, both ways of the phone, the button that puts the excavator back has no plate of its own, only a white arrow with a dark edge; it keeps its 44 px, answers the finger and still puts the machine back."""
    for cab, w, h in (('p', 805, 360), ('p', 360, 805), ('c', 805, 360), ('c', 360, 805)):
        at = ' (%s, %dx%d)' % (cab, w, h); ctx, pg, touch = await opened385(b, w, h, {'force': 1, 'nd': 1, 'fix': 1}, cab=cab); await pg.evaluate("(()=>{var p=__x3.pose();p.b-=8;p.k+=20})()"); x, y = (await pg.evaluate(MID376 + "('.cab-p1')"))[:2]; await touch('touchStart', {1: (x, y)}); await touch('touchMove', {1: (x + 5, y + 30)}, 400); await touch('touchEnd', wait=300); await still385(pg)
        Q = """()=>{var e=document.querySelector('.cab-rst'),i=e.firstElementChild,s=i.firstElementChild,r=e.getBoundingClientRect(),c=getComputedStyle(i),v=getComputedStyle(s);return {off:e.hidden,at:[r.left+22,r.top+22],size:[r.width,r.height],plate:[c.backgroundColor,c.backgroundImage,c.borderTopColor,getComputedStyle(e).backgroundColor],ink:v.stroke,edge:v.filter,turn:v.transform}}"""
        r = await pg.evaluate(Q); check('393 no plate, a white arrow with a dark edge, 44 px' + at, not r['off'] and r['size'] == [44, 44] and r['plate'] == ['rgba(0, 0, 0, 0)', 'none', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'] and r['ink'] == 'rgb(255, 255, 255)' and r['edge'].count('drop-shadow(rgb(7, 8, 10)') == 4, r)
        if r['off']: await ctx.close(); continue
        await touch('touchStart', {1: r['at']}, 150); d = await pg.evaluate(Q); await touch('touchEnd', wait=2600); q = await pg.evaluate(POSE385)
        check('393 it lights up and turns under the finger' + at, d['ink'] == 'rgb(240, 176, 24)' and d['turn'] not in ('none', r['turn']), [d['ink'], d['turn']]); check('393 one tap puts the excavator back' + at, not q['btn'] and q['b'] == 0 and q['k'] == 0, q); check('393 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b393_cam(b):
    """The camera's message on the screen of both boards, whatever it says: no box behind it, white words with a dark edge, whole, inside the screen and clear of the battery, the clock and the hub lamps. One that waits for a tap keeps an outline and 44 px, answers the finger, and a tap starts the camera again."""
    ASK = "window.__ask={e:sessionStorage.askE||''};navigator.mediaDevices.getUserMedia=()=>new Promise((y,n)=>{__ask.n=(__ask.n||0)+1;if(__ask.e) setTimeout(()=>n(Object.assign(new Error(__ask.e),{name:__ask.e})),30)});"
    Q = """()=>{var b=document.querySelector('.cab-x'),m=document.querySelector('.cab-msg'),c=getComputedStyle(m),r=m.getBoundingClientRect(),g=document.querySelector('.pr-gls').getBoundingClientRect(),t=document.createRange();t.selectNodeContents(m);var x=t.getBoundingClientRect(),h=[...document.querySelectorAll('.pr-tm text,.pr-hu text,.pr-bt')].map(e=>e.getBoundingClientRect()).filter(q=>q.width&&q.left<x.right&&q.right>x.left&&q.top<x.bottom&&q.bottom>x.top).length;
      return {st:b.classList.contains('cab-lost')?'lost':b.classList.contains('cab-wait')?'wait':'',tx:m.textContent,bg:[c.backgroundColor,c.backgroundImage],ink:c.color,edge:(c.textShadow.match(/rgb.7, 8, 10./g)||[]).length,line:c.borderTopColor,h:r.height,in:x.left>=g.left+6&&x.right<=g.right-6&&x.top>=g.top+6&&x.bottom<=g.bottom-6&&r.bottom<=g.bottom-4,over:h,at:[r.left+r.width/2,r.top+r.height/2]}}"""
    async def one(cab, w, h):
        at = ' (%s, %dx%d)' % (cab, w, h); ctx, pg, touch = await opened376(b, w, h, AZ385, cab=cab, names=NM377, hubs=(0, 1, 2), extra={'cabp': 'phone'}, setup=ASK); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(500); r = await pg.evaluate(Q)
        ok = lambda r: r['bg'] == ['rgba(0, 0, 0, 0)', 'none'] and r['ink'] == 'rgb(255, 255, 255)' and r['edge'] >= 8 and r['in'] and not r['over']
        check('393 while the camera starts: white words, no box' + at, r['st'] == 'wait' and 'Starting' in r['tx'] and ok(r) and r['line'] == 'rgba(0, 0, 0, 0)', r)
        for e, say in (('NotAllowedError', 'not allowed'), ('NotFoundError', 'No camera found'), ('AbortError', 'could not start')):
            await pg.evaluate("e=>{__ask.e=e}", e)
            if e == 'NotAllowedError': await pg.evaluate("e=>{sessionStorage.askE=e}", e); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("mk6Go('home');var c=document.getElementById('hubConn');c&&c.click();onHubState('ready');mk6Go('drive')"); await pg.evaluate("document.fonts.ready")
            else: await touch('touchStart', {1: r['at']}); await touch('touchEnd', wait=300)
            for _ in range(30):
                r = await pg.evaluate(Q)
                if r['st'] == 'lost' and say in r['tx']: break
                await pg.wait_for_timeout(200)
            check('393 %s: it says what to do, without a box, and looks like a button' % say + at, r['st'] == 'lost' and say in r['tx'] and ok(r) and r['line'] == 'rgb(255, 122, 114)' and r['h'] >= 44, r)
        n = await pg.evaluate("__ask.n"); await pg.evaluate("__ask.e=''"); await touch('touchStart', {1: r['at']}, 150); d = await pg.evaluate(Q); await touch('touchEnd', wait=500); q = await pg.evaluate(Q)
        check('393 it lights up under the finger, and the tap starts the camera again' + at, d['ink'] == 'rgb(240, 176, 24)' and q['st'] == 'wait' and await pg.evaluate("__ask.n") > n, [d['ink'], q['st'], n]); check('393 camera message: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    for cab in 'pc': await asyncio.gather(one(cab, 805, 360), one(cab, 360, 805)); await asyncio.gather(one(cab, 690, 310), one(cab, 310, 690))

async def t_b394_line(b):
    """"Bina 394" on the sketch of a slider line that is bright from the middle to where the grip is pushed: on both boards, both ways of the phone, both directions, as far as the grip and no further, with Animations On and Off, on a port that runs in reverse too; dark again when it is let go and under Emergency Stop, also while the finger still holds the grip."""
    import io
    from PIL import Image
    async def one(cab, w, h, an):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab=cab, names=NM377, anim=an, extra={'ch': [{'name': n, 'kind': 'slider', **({'inv': True} if n == 'Swing' else {})} for n in NM377]}); at = ' (%s, %dx%d, animations %s)' % (cab, w, h, an); await pg.wait_for_timeout(300)
        async def lit(i):
            g = await pg.evaluate("i=>{var A=__x3.cab(),x=document.querySelector('.cab-x').getBoundingClientRect(),c=A.D.lv[i],r=document.querySelector('img.cab-v'+i).getBoundingClientRect(),X=x.left+(A.w-A.D.W*A.k)/2+c[0]*A.k,l=A.D.lh/2*A.k;return [X,x.top+A.dy+c[1]*A.k,l,(r.left+r.width/2-X)/l,r.width/2/l]}", i); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w; o = []
            for n in range(-48, 49):
                f = n / 50
                if abs(f - g[3]) < g[4] * .85 or abs(f) < .03: continue
                p = im.getpixel((int((g[0] + g[2] * f) * z), int(g[1] * z))); o.append((f, 1 if p[0] > 215 and p[1] > 150 else 0 if 70 < p[0] < 150 and p[2] < 50 else -1))
            return g[3], [f for f, v in o if v == 1], [f for f, v in o if v == 0], [f for f, v in o if v < 0]
        for i in (0, 1):
            c = (await pg.evaluate(MID376 + "('.cab-s%d .bdv')" % i))[:2]; L = (await pg.evaluate("__x3.cab().tr"))
            p, a, d, x = await lit(i); check('394 slider %d at rest: all of the line is dark%s' % (i, at), abs(p) < .02 and not a and len(d) > 50 and not x, [p, a, x])
            for sg in (1, -1):
                for far in (.5, 1):
                    await touch('touchStart', {1: c}); await touch('touchMove', {1: (c[0] + sg * L * far * .5, c[1])}, 60); await touch('touchMove', {1: (c[0] + sg * L * far * (1.2 if far == 1 else 1), c[1])}, 500); p, a, d, x = await lit(i); n = '%s %s' % ('half' if far < 1 else 'all the way', 'right' if sg > 0 else 'left')
                    check('394 slider %d pushed %s: bright from the middle to the grip, dark everywhere else%s' % (i, n, at), p * sg > .35 * far and len(a) > 5 * far and all(0 < f * sg < p * sg for f in a) and all(f * sg < 0 or f * sg > p * sg for f in d) and len(d) > 20 and not x, [p, x, len(d), a])
                    if far == 1:
                        o = (await pg.evaluate(OUT376))[4]; check('394 slider %d pushed %s drives%s' % (i, n, at), abs(o) > 90, o)
                        if sg > 0: await pg.evaluate("__t.setEstop(true)"); await pg.wait_for_timeout(300); p, a, d, x = await lit(i); check('394 slider %d: Emergency Stop makes the line dark, with the finger still on the grip%s' % (i, at), not a and not x, [p, a, x])
                    await touch('touchEnd', wait=500); await pg.evaluate("__t.setEstop(false)"); await pg.wait_for_timeout(500); p, a, d, x = await lit(i); check('394 slider %d let go: dark again%s' % (i, at), abs(p) < .02 and not a and not x, [p, a, x])
        check('394 slider line: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    for cab in 'pc': await asyncio.gather(one(cab, 805, 360, 'on'), one(cab, 360, 805, 'off'))
    await asyncio.gather(one('p', 360, 805, 'on'), one('c', 805, 360, 'off'))

async def t_b394_looks(b):
    """The other finishes of the sketch, in the pictures as the phone shows them: the grip stands out from its black panel with an edge that catches the light, the slot has a dark upper and a lighter lower wall, the shade of the yellow on a joystick is gold and not green, and sideways it is calm on both sides of the logo."""
    import io, colorsys
    from PIL import Image
    for cab in 'pc':
        for w, h in ((805, 360), (360, 805)):
            ctx, pg, touch = await opened376(b, w, h, AZ385, cab=cab, names=NM377); at = ' (%s, %dx%d)' % (cab, w, h); await pg.wait_for_timeout(400)
            q = await pg.evaluate("""()=>{var A=__x3.cab(),D=A.D,X=v=>(A.w-D.W*A.k)/2+v*A.k,Y=v=>A.dy+v*A.k,r=document.querySelector('img.cab-v0').getBoundingClientRect();return {k:A.k,lv:[X(D.lv[0][0]),Y(D.lv[0][1])],g:[r.left,r.top,r.right,r.bottom],stk:[X(D.stk[0][0]),Y(D.stk[0][1]),D.Ri*A.k],lo:[X(D.lo[0]),Y(D.lo[1])]}}"""); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w; px = lambda x, y: im.getpixel((int(x * z), int(y * z))); k = q['k']
            col = [max(px(q['lv'][0] + 4 * k, q['g'][1] + n * .25)) for n in range(int((q['lv'][1] - q['g'][1]) * 4))]; check('394 the upper edge of the grip catches the light' + at, max(col) > 85, max(col))
            up = [max(px(q['lv'][0] - 35 * k, q['lv'][1] - d * k)) for d in (3.4, 4.2, 5)]; lo = [max(px(q['lv'][0] - 35 * k, q['lv'][1] + d * k)) for d in (4.6, 5.4, 6.2, 7)]; check('394 the slot is deep: dark above the line, light on its lower wall' + at, max(up) < 30 and max(lo) > max(up) + 18, [up, lo])
            sh = []
            x0, y0, R = q['stk']
            for a in range(int((x0 - R * .75) * z), int((x0 + R * .75) * z)):
                for e in range(int((y0 - R * .75) * z), int((y0 + R * .75) * z)):
                    p = im.getpixel((a, e))
                    if 60 < max(p) < 170 and max(p) - min(p) > .7 * max(p): sh.append(colorsys.rgb_to_hsv(*p)[0] * 360)
            sh.sort(); check('394 the shade of the yellow on a joystick is gold, neither green nor orange' + at, len(sh) > 80 and 34 < sh[len(sh) // 2] < 41.6 and sh[-len(sh) // 20] < 44.5, [len(sh), sh and [round(v, 1) for v in (sh[len(sh) // 20], sh[len(sh) // 2], sh[-len(sh) // 20])]])
            if w > h:
                for n, xs in (('left', (-170, -75)), ('right', (75, 170))):
                    v = [sum(sum(px(q['lo'][0] + x * k, q['lo'][1] + y * k)) / 3 for y in (-2, 0, 2, 4, 6)) / 5 for x in range(*xs, 1)]; sm = [sum(v[i:i + 7]) / 7 for i in range(len(v) - 6)]; check('394 it is calm on the %s of the logo%s' % (n, at), max(sm) - min(sm) < (30 if cab == "p" else 26), [round(min(sm)), round(max(sm))])
            check('394 looks: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b389_hole(b):
    """The front camera looks through the board in full screen: no word, lamp or key of Pro yellow lies under it, whichever corner it is in. A hole is round; a letter on a curve is turned, so there its middle and 4.5 px round it count. HOLE377 has the hole of the owner's OPPO, measured."""
    BOX = "(()=>{var o=[],a=(n,r)=>{if(r.width>0) o.push([n,r.left,r.top,r.right,r.bottom])};document.querySelectorAll('.pr-tm text,.pr-bt,.pr-hu>g>g>*,.pr-tx>text:not(.pr-ms),.pr-tx .pr-ky .pr-kb,.pr-lp,.pr-es,.pr-sl span').forEach(e=>{var c=e.querySelector('textPath'),m;if(!c) return a(e.textContent||e.getAttribute('class'),e.getBoundingClientRect());m=e.getScreenCTM();for(var i=0;i<e.getNumberOfChars();i++){var q=e.getExtentOfChar(i);var x=(q.x+q.width/2)*m.a+m.e,y=(q.y+q.height/2)*m.d+m.f;a(c.textContent+' '+i,new DOMRect(x-4.5,y-4.5,9,9))}});return o})()"
    for name, w, h in (('360x805', 360, 805), ('393x873', 393, 873), ('left', 360, 805), ('right', 360, 805), ('notch', 360, 805), ('805x360', 805, 360), ('805x360r', 805, 360), ('873x393', 873, 393), ('low', 805, 360), ('none', 360, 805)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, hubs=(0, 1, 2)); c = HOLE377[name][1]; await pg.evaluate("c=>{MK6Bridge.cutout=()=>JSON.stringify(c?[c]:[]);mk6Cutout()}", c); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(500)
        for st in ('connected', 'lost'):
            if st == 'lost': await pg.evaluate("onHubState('error')"); await pg.wait_for_timeout(600)
            q = await pg.evaluate(BOX); bad = [x for x in q if c and (x[1] < c[2] and x[3] > c[0] and x[2] < c[3] and x[4] > c[1] if name == 'notch' else sum(((min(max(m, lo), hi) - m) / r) ** 2 for m, r, lo, hi in (((c[0] + c[2]) / 2, (c[2] - c[0]) / 2, x[1], x[3]), ((c[1] + c[3]) / 2, (c[3] - c[1]) / 2, x[2], x[4]))) < 1)]; check('389 nothing of the board lies under the camera, %s (%s)' % (st, name), len(q) > 40 and not bad, [len(q), bad[:4]])
            if w < h: g = await pg.evaluate("(()=>{var R=e=>{var r=document.querySelector(e).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};return [R('.pr-tm text'),R('.pr-hu>g>g'),R('.pr-bt'),R('.pr-gls')]})()"); check('389 battery, clock and hubs apart, and inside the screen, %s (%s)' % (st, name), g[0][2] < g[1][0] and g[2][3] <= g[0][1] + 5 and all(x[0] > g[3][0] and x[2] < g[3][2] and x[1] > g[3][1] for x in g[:3]), g)
        check('389 hole: no page errors (%s)' % name, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b389_gone(b):
    """"Buang yellow cab": the look is gone from Model settings, and a model that wore it wears Pro yellow: after an update, from a backup and from a friend's file, with its controls, names and settings as they were; Cards stay Cards. None of its pictures is asked for."""
    for w, h in ((805, 360), (360, 805)):
        want = []; ctx, pg, touch = await opened376(b, w, h, AZ385, cab='y', names=NM377, extra={'limit': 80, 'cabp': 'off'}); pg.on('request', lambda r: want.append(r.url)); at = ' (%dx%d)' % (w, h)
        S = "(c=>[c.cab||'',c.limit,c.cabp||'',c.ch.slice(0,6).map(x=>x.name).join(),c.board.map(o=>[o.k,o.c,o.d,o.vh,o.v].join(' ')).join('|')])"; r = await pg.evaluate(S + '(__t.C)'); check('389 a model saved with the yellow cab has Pro yellow, and all of its own settings' + at, r[:4] == ['p', 80, 'off', ','.join(NM377)] and len(r[4].split('|')) == 4, r)
        check('389 it is Pro yellow on Drive' + at, await pg.evaluate("!!document.querySelector('.pr-tx')&&document.documentElement.classList.contains('cab-pro')")); c = (await pg.evaluate(MID376 + "('.cab-p0')"))[:2]; await touch('touchStart', {1: c}); await touch('touchMove', {1: (c[0], c[1] - 30)}, 300); o = await pg.evaluate(OUT376); await touch('touchEnd'); check('389 and it drives' + at, o[0] > 5 and o[1] > 5, o)
        await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); q = await pg.evaluate(S + '(__t.C)'); check('389 the same after a restart' + at, q == r, [r, q])
        for way, fn in (('a backup', 'onImportText'), ("a friend's file", 'onSharedModel')):
            for cab, to in (('y', 'p'), ('p', 'p'), (None, '')):
                cfg = await pg.evaluate("JSON.parse(JSON.stringify(__t.C))"); cfg.pop('cab', None); cfg.update({'cab': cab} if cab else {}); n = 'Digger ' + (cab or 'none') + fn[2]; J = {'app': 'mk6console', 'version': 3, 'profiles': [{'name': n, 'label': n, 'cfg': cfg}]}
                if fn == 'onSharedModel': J['share'] = 1
                await pg.evaluate("([f,t])=>{window[f](t)}", [fn, json.dumps(J)]); await pg.wait_for_timeout(500); await pg.evaluate("[...document.querySelectorAll('#hAlerts button')].filter(b=>b.textContent==='Add to my models').forEach(b=>b.click())"); await pg.wait_for_timeout(300)
                q = await pg.evaluate("n=>{var p=__t.store.profiles.filter(p=>p.name===n||p.label===n)[0];return p?" + S + "(p.cfg):null}", n); check('389 %s with look %s comes in with %s%s' % (way, cab or 'Cards', to or 'Cards', at), q and q[0] == to and q[3:] == r[3:], q)
        await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(300); t = await pg.evaluate("[...document.querySelectorAll('#lookSeg button')].map(e=>e.textContent)"); check('389 Model settings: Cards, Pro yellow and Dark carbon' + at, t == ['Cards', 'Pro yellow', 'Dark carbon'], t)
        check('389 nothing of the yellow cab is asked for' + at, not [u for u in want if 'cab-y' in u or u.endswith('/exc3d.js')], want[:5]); check('389 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

async def t_b389_slider(b):
    """"butang slider adalah jenis pegun yg hanya boleh diseret. Ia tidak bekerja seperti joystick yg ada leher", "Pendekkan slider sedikit supaya duduk dalam panel", "Pendekkan slider sedikit lagi", "Kecilkan slider": the grip of Pro yellow is one rigid piece that only slides. It never leans, goes the whole way, and stays on its black panel and clear of its name."""
    import io
    from PIL import Image
    for w, h, an in ((805, 360, 'on'), (360, 805, 'off'), (310, 690, 'on'), (690, 310, 'on')):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, anim=an); at = ' (%dx%d, animations %s)' % (w, h, an); await pg.wait_for_timeout(300)
        G = "i=>{var A=__x3.cab(),x=document.querySelector('.cab-x').getBoundingClientRect(),c=A.D.lv[i];return [...document.querySelectorAll('.cab-v'+i)].map(e=>{var r=e.getBoundingClientRect(),t=new DOMMatrix(getComputedStyle(e).transform);var X=(r.left+r.width/2-x.left-(A.w-A.D.W*A.k)/2)/A.k-c[0],Y=c[1]-(r.top+r.height/2-x.top-A.dy)/A.k,z=A.D.hz;return [e.tagName,+(z?Y:X).toFixed(2),+((z?X:Y)/(A.D.lh/2)).toFixed(3),+t.a.toFixed(3),+t.b.toFixed(3)]})}"
        ok = await pg.evaluate("[...document.querySelectorAll('.cab-x img')].every(e=>e.naturalWidth>0)&&[0,1].every(i=>document.querySelectorAll('img.cab-v'+i).length===1)"); check('389 the grip of each slider is one piece, and every picture is there' + at, ok, ok)
        for i in (0, 1):
            c = (await pg.evaluate(MID376 + "('.cab-s%d .bdv')" % i))[:2]; r = [v for v in await pg.evaluate(G, i) if v[0] == 'IMG']; check('389 slider %d rests in the middle%s' % (i, at), len(r) == 1 and abs(r[0][1]) < .5 and abs(r[0][2]) < .01, r)
            for sg in (1, -1):
                await touch('touchStart', {1: c}); o = (0, 9); await touch('touchMove', {1: slid(w, h, (c[0] + o[0], c[1] + o[1]), sg * 25)}, 60); await touch('touchMove', {1: slid(w, h, (c[0] + o[0], c[1] + o[1]), sg * 150)}, 700); q = await pg.evaluate(G, i); g = [v for v in q if v[0] == 'IMG'][0]; n = 'forward' if sg > 0 else 'back'
                check('389 slider %d %s: the grip goes the whole way, straight, and does not lean%s' % (i, n, at), abs(g[2] * sg - 1) < .02 and abs(g[1]) < .5 and all(v[3] == 1 and v[4] == 0 for v in q), q)
                z = await pg.evaluate("i=>{var A=__x3.cab(),u=document.querySelectorAll('.pr-sl u')[i],m=document.createRange();m.selectNodeContents(u);var t=m.getBoundingClientRect(),g=document.querySelector('img.cab-v'+i).getBoundingClientRect();var p=A.D.hz?.13:.17;return [t.bottom,g.top+g.height*p,g.bottom-g.height*p,g.left+g.width/2,A.k,g.left+g.width*.17,g.right-g.width*.17,g.top+g.height/2]}", i); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); s = im.width / w
                check('389 slider %d pushed: the grip is clear of the name%s' % (i, at), z[1] - z[0] > -2.5 * z[4], z)
                # from the lower edge of the grip at its lowest: panel first, the yellow only after it
                m = [max(im.getpixel((int(((z[6] + 3 * z[4]) if sg > 0 else (z[5] - 3 * z[4])) * s), int((z[7] + dy) * s)))) for dy in (-12, 12)] + [max(im.getpixel((int((z[3] + dx) * s), int((z[2] + 2 * z[4]) * s)))) for dx in (-5, 5)]
                check('389 slider %d at its end: the grip stays on its black panel%s' % (i, at), max(m) < 110, m)
                await touch('touchEnd', wait=900); u = [v for v in await pg.evaluate(G, i) if v[0] == 'IMG']; check('389 slider %d let go: back in the middle%s' % (i, at), abs(u[0][2]) < .01, u)
        check('389 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b389_logo(b):
    """388: "Tampal logo di belakang Dan sisi excavator. Buang tulisan mk6 hitam Dari excavator"; 389: "Tukar logo pada excavator": black letters with the yellow slash on a white plate, on the back and on both sides, never mirrored; since 398 on the boom too."""
    import base64, struct
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app/src/main/assets/vendor/exc3d-p.js'), encoding='utf-8').read(); d = json.loads(t[t.index('{'):t.rindex('}') + 1]); raw = base64.b64decode(d['b'])
    def part(n):
        p = d['p'][n]; o = []
        for i in range(p['v'], p['v'] + p['n']): x, y, z, m, ao, a, b_, c, _ = struct.unpack_from('<hhhBBbbbb', raw, i * 12); o.append((x / 32767 * p['s'], y / 32767 * p['s'], z / 32767 * p['s'], m, a, b_, c))
        return o
    U = part('upperd')
    # which way is right for someone who looks at that face
    for n, on, right in (('right side', lambda v: v[1] < -1.2 and v[5] < -100, lambda v: v[0]), ('left side', lambda v: v[1] > 1.2 and v[5] > 100, lambda v: -v[0]), ('back', lambda v: v[0] < -2.3 and v[4] < -100, lambda v: -v[1])):
        e = [v for v in U if v[3] == 10 and on(v)]; check('389 a white plate is on the ' + n, len(e) >= 4, len(e))
        if not e: continue
        a0, a1, c0, c1 = min(map(right, e)), max(map(right, e)), min(v[2] for v in e), max(v[2] for v in e)
        g = [v for v in U if v[3] == 2 and on(v) and a0 < right(v) < a1 and c0 < v[2] < c1]; check('389 the logo is black, on its plate on the ' + n, len(g) > 60, len(g))
        if not g: continue
        x0, x1 = min(map(right, g)), max(map(right, g)); z0, z1 = min(v[2] for v in g), max(v[2] for v in g); check('389 the logo on the %s is large' % n, x1 - x0 > {'right side': 1.1, 'left side': .5, 'back': .8}[n] and z1 - z0 > .12, [x0, x1, z0, z1])
        s = [v for v in U if v[3] == 0 and on(v) and x0 < right(v) < x1 and z0 - .02 < v[2] < z1 + .12 and abs(v[1] if n == 'back' else right(v) - (x0 + x1) / 2) < (x1 - x0) / 2]; a, c = min(s, key=lambda v: v[2]), max(s, key=lambda v: v[2]); check('389 its slash rises to the right on the %s: not mirrored' % n, right(c) - right(a) > .2, [a, c])
# build 398: "Tukar [nama pembuat] kepada MK6": where his drawing has the maker's name on the boom, the same plate now stands on both sides of it, never mirrored
    for n, sd in (('right side', -1), ('left side', 1)):
        B = [v for v in part('boomd') if v[5] * sd > 100 and v[1] * sd > 0]; e = [v for v in B if v[3] == 10]; check('398 the boom carries a white plate on its ' + n, len(e) >= 4, len(e))
        if not e: continue
        lo, hi = min(v[0] for v in e), max(v[0] for v in e); g = [v for v in B if v[3] == 2 and lo < v[0] < hi]; y = [v for v in B if v[3] == 0 and lo < v[0] < hi]; check('398 black letters with a yellow slash on the plate of the boom, ' + n, len(g) > 60 and len(y) >= 4, [len(g), len(y)])
        # the boom leans: along the plate from its lower end to its upper end, and across it
        import math
        c = [sum(v[q] for v in e) / len(e) for q in (0, 2)]; sxx = sum((v[0] - c[0]) ** 2 for v in e); szz = sum((v[2] - c[1]) ** 2 for v in e); sxz = sum((v[0] - c[0]) * (v[2] - c[1]) for v in e); an = .5 * math.atan2(2 * sxz, sxx - szz); ax = (math.cos(an), math.sin(an))
        u = lambda v: -sd * ((v[0] - c[0]) * ax[0] + (v[2] - c[1]) * ax[1]); w = lambda v: -(v[0] - c[0]) * ax[1] + (v[2] - c[1]) * ax[0]
        hw, hu = max(map(w, e)), max(map(u, e)); y = [v for v in y if abs(w(v)) < hw and abs(u(v)) < hu]; check('398 the slash lies on the plate of the boom, ' + n, len(y) >= 4, len(y))
        if y: a, b_ = min(y, key=w), max(y, key=w); check('398 its slash rises to the right on the %s of the boom: not mirrored' % n, u(b_) - u(a) > .1, [a, b_])

# ---- build 398: the new excavator, made to his drawings ----
def mesh398():
    """{part: [(x, y, z, material, normal x, y, z)]}, its triangles too, in metres; x forward, y left, z up"""
    import base64, struct
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app/src/main/assets/vendor/exc3d-p.js'), encoding='utf-8').read(); d = json.loads(t[t.index('{'):t.rindex('}') + 1]); raw = base64.b64decode(d['b']); V, T = {}, {}
    for n, p in d['p'].items():
        V[n] = [(lambda q: (q[0] / 32767 * p['s'], q[1] / 32767 * p['s'], q[2] / 32767 * p['s'], q[3], q[5], q[6], q[7]))(struct.unpack_from('<hhhBBbbbb', raw, i * 12)) for i in range(p['v'], p['v'] + p['n'])]
        ix = struct.unpack_from('<%dH' % p['c'], raw, d['nv'] * 12 + p['i'] * 2); T[n] = [tuple(ix[i:i + 3]) for i in range(0, p['c'], 3)]
    return V, T
def cover398(V, T, parts, pts, sd, mats=None):
    """which of the points (x, z), seen from the side sd, hit a face that looks to that side"""
    F = [[V[n][i] for i in t] for n in parts for t in T[n]]; F = [f for f in F if sum(v[5] for v in f) * sd > 90 and (mats is None or f[0][3] in mats)]
    def on(f, x, z):
        k = lambda a, b: (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]); q = [k(f[0], f[1]), k(f[1], f[2]), k(f[2], f[0])]; return min(q) >= -1e-6 or max(q) <= 1e-6
    return [any(on(f, x, z) for f in F) for x, z in pts]
async def t_b398_model(b):
    """"Bulatan merah, ada bahagian yg awak tidak masukkan": the plate at the end of the boom is whole all round the pin of the arm, on both sides. "Buang tubing hydraulic ... Buang 3 plate": nothing but paint, black lines and the logo on the sides of boom and arm. "Tebalkan sedikit garisan hitam": the lines are there on both sides. "Nampak kemik ke dalam?": the counterweight never turns inwards."""
    import math
    V, T = mesh398(); ctx, pg, _ = await opened376(b, 805, 360, AZ385, cab='p', names=NM377); J = await pg.evaluate("[__x3.J.af,__x3.J.R,__x3.J.at,__x3.J.kb,__x3.J.rp]"); await ctx.close(); af = J[0]
    for n, sd in (('right', -1), ('left', 1)):
        P = [(af[0] + r * math.cos(a * math.pi / 180), af[1] + r * math.sin(a * math.pi / 180)) for r in (.075, .095) for a in range(0, 360, 10)]; h = cover398(V, T, ('boom', 'boomd'), P, sd); check('398 the end of the boom is whole round the pin of the arm, %s side' % n, all(h), [(round(x, 2), round(z, 2)) for (x, z), q in zip(P, h) if not q])
        P = [(af[0] - .1 - .5 * i / 9, af[1] + (.1 + .5 * i / 9) * .48) for i in range(10)]; h = cover398(V, T, ('boom', 'boomd'), P, sd); check('398 and it runs on into the boom without a gap, %s side' % n, all(h), h)
        for m in ('boom', 'arm'):
            q = [v for v in V[m + 'd'] if v[3] == 2 and v[5] * sd > 100]; check('398 black lines on the %s, %s side' % (m, n), len(q) > 20, len(q))
    for m in ('arm', 'armd'):
        q = sorted({v[3] for v in V.get(m, [])} - {0, 1, 2, 3, 4}); check('398 the arm carries no plate of another colour (%s)' % m, not q, q)
    # the plates were grey and lay on the sides of the arm; the hoses were black pipes beside boom and arm
    w = max(abs(v[1]) for v in V['arm']); far = [v for v in V['armd'] if abs(v[1]) > w + .03]; check('398 nothing stands beside the arm', not far, far[:3])
    G = [v for v in V['arm'] + V['armd'] if v[3] in (1, 3, 4) and abs(v[5]) > 110 and all(math.hypot(v[0] - p[0], v[2] - p[1]) > .16 for p in J)]; check('398 no grey plate on the sides of the arm', not G, G[:3])
async def t_b398_still(b):
    """The picture that stands in for the model (no graphics chip, or while it loads), upright and sideways, is the new machine in the same place."""
    import io
    from PIL import Image, ImageChops
    for w, h, clip in ((805, 360, {'x': 260, 'y': 14, 'width': 290, 'height': 190}), (360, 805, {'x': 70, 'y': 45, 'width': 270, 'height': 195})):
        ctx, pg, _ = await opened376(b, w, h, AZ385, cab='p', names=NM377); await pg.wait_for_timeout(900)
        async def pic(): return Image.open(io.BytesIO(await pg.screenshot(clip=clip))).convert('RGB')
        a = await pic(); await pg.evaluate("__x3.again({force:1,fix:1})"); await pg.wait_for_function("!!document.querySelector('.cab-3d')", timeout=60000); await pg.wait_for_timeout(2500); c = await pic()
        d = ImageChops.difference(a, c).convert('L'); n = sum(d.histogram()[60:]) / (d.width * d.height); check('398 the still picture is the model at rest (%dx%d)' % (w, h), n < .03, n); await ctx.close()

# the pieces of the machine that touch nothing of their own part. r: the widest gap that still counts as touching (.025 = less than a pixel on the phone)
LOOSE388 = r"""([src,r])=>{function loose(d,r){var b=Uint8Array.from(atob(d.b),c=>c.charCodeAt(0)),dv=new DataView(b.buffer),out=[],I0=d.nv*12,
  G=[['base','based'],['upper','upperd','glass'],['boom','boomd'],['arm','armd'],['bucket','bucketd'],['shoe'],['wheel'],['idler'],['roll'],['rocker'],['link'],['cA'],['cAr'],['cB'],['cBr'],['cC'],['cCr']];
  G.forEach(function(g){var P=[],T=[],own=[],key={},par=[],find=function(a){while(par[a]!==a) a=par[a]=par[par[a]];return a};
    g.forEach(function(n){var p=d.p[n];if(!p) return;var id=[];for(var i=0;i<p.n;i++){var o=(p.v+i)*12,v=[0,2,4].map(q=>dv.getInt16(o+q,true)/32767*p.s),k=v.map(q=>Math.round(q*2500)).join();if(key[k]===undefined){key[k]=P.length;P.push(v);par.push(P.length-1)}id.push(key[k])}
      for(i=0;i<p.c;i+=3){var t=[0,1,2].map(q=>id[dv.getUint16(I0+(p.i+i+q)*2,true)]);T.push(t);par[find(t[0])]=find(t[1]);par[find(t[1])]=find(t[2])}});
    var C=.12,grid={},cell=v=>Math.floor(v/C);T.forEach(function(t,j){var lo=[0,1,2].map(a=>cell(Math.min(...t.map(q=>P[q][a]))-r)),hi=[0,1,2].map(a=>cell(Math.max(...t.map(q=>P[q][a]))+r));for(var x=lo[0];x<=hi[0];x++) for(var y=lo[1];y<=hi[1];y++) for(var z=lo[2];z<=hi[2];z++) (grid[x+','+y+','+z]=grid[x+','+y+','+z]||[]).push(j)});
    var sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
      dist=function(p,t){var a=P[t[0]],b=P[t[1]],c=P[t[2]],ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap),at=(u,v)=>Math.hypot(...[0,1,2].map(i=>a[i]+ab[i]*u+ac[i]*v-p[i]));if(d1<=0&&d2<=0) return at(0,0);var bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3) return at(1,0);var vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0) return at(d1/(d1-d3),0);var cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6) return at(0,1);var vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0) return at(0,d2/(d2-d6));var va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){var w=(d4-d3)/(d4-d3+d5-d6);return at(1-w,w)}var n=1/(va+vb+vc);return at(vb*n,vc*n)};
    var try1=function(p,i){var l=grid[p.map(cell).join()];if(l) for(var j=0;j<l.length;j++){var t=T[l[j]];if(find(t[0])!==find(i)&&dist(p,t)<=r) par[find(t[0])]=find(i)}};
    T.forEach(function(t){for(var e=0;e<3;e++){var a=P[t[e]],b=P[t[(e+1)%3]],L=Math.hypot(...sub(a,b)),n=Math.max(1,Math.ceil(L/.05));for(var k=0;k<n;k++) try1([0,1,2].map(q=>a[q]+(b[q]-a[q])*k/n),t[e])}});
    var S={};P.forEach(function(p,i){var q=S[find(i)]=S[find(i)]||{n:0,lo:[9,9,9],hi:[-9,-9,-9]};q.n++;[0,1,2].forEach(a=>{q.lo[a]=Math.min(q.lo[a],p[a]);q.hi[a]=Math.max(q.hi[a],p[a])})});
    var l=Object.values(S).sort((a,b)=>b.n-a.n);l.slice(1).forEach(q=>out.push([g[0],q.n,q.lo.map(v=>+v.toFixed(2)),q.hi.map(v=>+v.toFixed(2))]))});return out};return loose(JSON.parse(src),r)}"""
async def t_b388_loose(b):
    """"buang bug pada arm excavator dlm bulatan merah": two hoses hung in the air beside the arm. No piece of the machine stands apart from its part, so nothing floats in any pose; the meshes are measured, not looked at."""
    pg = await b.new_page()
    for f in ('exc3d-p.js',):
        t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app/src/main/assets/vendor', f), encoding='utf-8').read(); i = t.index('{', t.index('MK6EXC'))
        l = await pg.evaluate(LOOSE388, [t[i:t.rindex('}') + 1], .025]); check('388 %s: no piece hangs in the air' % f, l == [], l)
    await pg.close()
async def t_b389_line(b):
    """"Buang glow di dalam slider" (388), then "Kembalikan line kuning di dalam line seretan slider, tiada glowing": one flat yellow line in the slot, and nothing shines beside it. Since 394 it is bright only from the middle to the grip and dark yellow elsewhere."""
    import io
    from PIL import Image
    for w, h in ((805, 360), (360, 805)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377); at = ' (%dx%d)' % (w, h); await pg.wait_for_timeout(300)
        for i in (0, 1):
            c = (await pg.evaluate(MID376 + "('.cab-s%d .bdv')" % i))[:2]
            for n, dy in (('at rest', 0), ('pushed forward', -150), ('pulled back', 150)):
                if dy: await touch('touchStart', {1: c}); await touch('touchMove', {1: slid(w, h, c, -dy)}, 600)
                g = await pg.evaluate("i=>{var A=__x3.cab(),x=document.querySelector('.cab-x').getBoundingClientRect(),c=A.D.lv[i];return [x.left+(A.w-A.D.W*A.k)/2+c[0]*A.k,x.top+A.dy+c[1]*A.k,A.D.lh/2*A.k]}", i); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w
                F = () if not dy else (-.7, -.45, -.25, -.08) if dy < 0 else (.08, .25, .45, .7); O = (-.75, -.6, .6, .75) if not dy else (.08, .3, .5, .75) if dy < 0 else (-.75, -.5, -.3, -.08); px = (lambda dx, f: im.getpixel((int((g[0] - g[2] * f) * z), int((g[1] + dx) * z)))) 
                l = [px(0, f) for f in F]; u = [px(0, f) for f in O]; m = [max(px(dx, f)) for f in F + O for dx in (-4, -3, 3, 4)]
                check('389 slider %d %s: a yellow line in its slot, bright and even from the middle to the grip, dark and even elsewhere%s' % (i, n, at), all(p[0] > 225 and 150 < p[1] < 200 and p[2] < 70 for p in l) and all(70 < p[0] < 150 and p[1] < p[0] * .8 and p[2] < 50 for p in u) and max(p[0] for p in u) - min(p[0] for p in u) < 25, [l, u]); check('389 slider %d %s: nothing shines beside the line%s' % (i, n, at), max(m) < 130, m)
                if dy: await touch('touchEnd', wait=600)
        await ctx.close()
async def t_b389_words(b):
    """"Buang background dibelakang button & panel notifikasi. Tukar tulisan kepada warna hitam": every word that stands on the yellow is black and easy to read, and there is yellow, not a black plate, between the keys and between the lamps. Also with a low battery and with a lost hub, which are red."""
    import io
    from PIL import Image
    lum = lambda c: sum(k * ((v / 255 / 12.92) if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), c))
    for w, h in ((805, 360), (360, 805), (310, 690), (924, 413)):
        ctx, pg, touch = await opened376(b, w, h, AZ385, cab='p', names=NM377, hubs=(0, 1, 2)); at = ' (%dx%d)' % (w, h); await pg.wait_for_timeout(500)
        async def words(n):
            T = await pg.evaluate("""()=>{var A=__x3.cab(),s=document.querySelector('.pr-gls').getBoundingClientRect(),o=[];[...document.querySelectorAll('.cab-x text,.cab-x textPath')].forEach(e=>{if(!e.textContent.trim()||e.querySelector('textPath')||e.closest('.pr-pc,.pr-es')) return;var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!r.width||x>s.left&&x<s.right&&y>s.top&&y<s.bottom) return;
                for(var q=e,v=1;q&&q.nodeType===1;q=q.parentElement) v*=+getComputedStyle(q).opacity;if(v<.05) return;o.push([e.textContent.trim(),getComputedStyle(e.querySelector('tspan')||e).fill,[r.left,r.top,r.right,r.bottom]])});return o}"""); im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); z = im.width / w; bad = []
            for t, f, r in T:
                c = tuple(int(float(v)) for v in f[f.index('(') + 1:f.index(')')].split(',')[:3]); q = im.crop([int(v * z) for v in r]); p = sorted(q.getdata(), key=lum); g = p[int(len(p) * .75)]; k = (lum(g) + .05) / (lum(c) + .05)
                red = c[0] > 150 and max(c[1:]) < 60
                if not (max(c) < 50 and k >= 7 or red and k >= 3): bad.append([t, c, g, round(k, 1)])
            check('389 %s: every word on the yellow is black and easy to read%s' % (n, at), len(T) >= 10 and not bad, bad or [t[0] for t in T]); return T, im, z
        T, im, z = await words('connected'); P = await pg.evaluate("""()=>{var o=[],m=e=>{var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.left,r.right,r.top,r.bottom]},k=[...document.querySelectorAll('.pr-ky .pr-on')].map(m).sort((a,b)=>a[0]-b[0]);for(var i=1;i<k.length;i++) o.push(['between two keys',(k[i][0]+k[i-1][0])/2,k[i][1]]);
            var l=[...document.querySelectorAll('.pr-lp')].map(m);for(i=1;i<l.length;i++) o.push(['beside a lamp',Math.abs(l[i][1]-l[0][1])<4?(l[i][0]+l[i-1][0])/2:l[i][3]+7,l[i][1]]);return o}""")
        q = [[n, im.getpixel((int(x * z), int(y * z)))] for n, x, y in P]; check('389 yellow, and no black plate, between the keys and the lamps' + at, len(q) >= 5 and all(c[0] > 170 and c[1] > 100 for _, c in q), q)
        # "Status panel transparent dimasukkan ke dalam screen": the words stand on the scene itself. Without them the picture there is the same, so nothing lies behind them
        r = await pg.evaluate("[...document.querySelectorAll('.pr-tm text,.pr-hu text')].filter(e=>e.textContent.trim()).map(e=>[e.textContent,getComputedStyle(e).fill,getComputedStyle(e).strokeWidth])"); check('389 inside the screen every word is white with a dark edge' + at, len(r) >= 5 and all(x[1] == 'rgb(244, 243, 239)' and float(x[2].replace('px', '')) >= 2 for x in r), r)
        g = await pg.evaluate("(()=>{var b=document.querySelector('.pr-bt').getBoundingClientRect(),h=document.querySelector('.pr-hu>g>g').getBoundingClientRect();return [[b.left-6,b.top+b.height/2],[b.right+10,b.top+b.height/2],[h.left-10,h.top+h.height/2]]})()"); await pg.evaluate("document.querySelectorAll('.pr-in').forEach(e=>e.style.visibility='hidden')"); j = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); await pg.evaluate("document.querySelectorAll('.pr-in').forEach(e=>e.style.visibility='')")
        d = [max(abs(a - c) for a, c in zip(im.getpixel((int(x * z), int(y * z))), j.getpixel((int(x * z), int(y * z))))) for x, y in g]; check('389 inside the screen nothing lies behind the battery, the clock and the hubs' + at, max(d) < 8, d)
        await pg.evaluate("onHubState('error')"); await pg.wait_for_timeout(600); await words('not connected'); check('389 no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_b386_pick(b):
    """Model settings > Board look has three looks; Cards stays the start; each is kept; the one word that says which is on is right."""
    for w in (360, 310):
        ctx, pg, touch = await opened376(b, w, 805 if w == 360 else 690, cab='', font=0 if w == 360 else 112, link=False); at = ' (%d)' % w; await pg.evaluate("mk6Go('medit')"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("[...document.querySelectorAll('#lookSeg button')].map(e=>[e.textContent,e.getAttribute('aria-pressed'),e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().height>=43.5])"); check('386 three looks, Cards is on, every word fits' + at, r == [['Cards', 'true', True], ['Pro yellow', 'false', True], ['Dark carbon', 'false', True]], r)
        await pg.evaluate("document.querySelector('#lookSeg [data-cab=p]').click()"); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); check('386 the choice stays after a restart' + at, await pg.evaluate("__t.C.cab==='p'&&!!document.querySelector('.pr-tx')"))
        await pg.evaluate("mk6Go('medit');document.querySelector('#lookSeg [data-cab=\"\"]').click();mk6Go('drive')"); await pg.wait_for_timeout(500); check('386 Cards: gone without a trace' + at, await pg.evaluate("!document.querySelector('.cab-x')&&!/cab/.test(document.documentElement.className)&&!('cab' in __t.C)")); check('386 pick: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def kinds385(b, sk):
    """Every kind of widget, in one look, beside manual gears or auto gears on the same channel, with Vehicle feel on, as cards and in the cab."""
    ctx, pg, touch = await opened376(b, 805, 360, EX376, cab=''); have = set(); K = 'a ax b cam di dm dp e f g hl i jg k l lv n pd pg ps pv rk ro rs s j st sw t tl vs wn xf xy y z mg ag hk tc tn sl dd'.split()
    ALL = [dict({'k': k, 'c': 0, 'd': 1}, **{'tl': {'tl': 'a1'}, 'vs': {'q': 'a1', 'n': 'Speed'}}.get(k, {})) for k in K] + [{'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3}, {'k': 'm', 'c': 0, 't': [{'c': 0, 'r': 100}, {'c': 1, 'r': -50}]}] + [{'k': 'lx', 't': t, 'c': 0, 'd': 1, 'cs': [0, 1]} for t in ('mx', 'eq', 'ts', 'gi', 'lp', 'tk')]
    for n in range(0, len(ALL), 10):
        for gear in ('mg', 'ag'):
            part = ALL[n:n + 10]; bd = [dict(x, w=1, g=[4 * i, 0, 4, 12], **({'sk': sk} if sk else {}), **({'fl': {'m': 1, 'u': 10, 'd': 15, 'b': 5, 'g': 1}} if x['k'] in ('s', 'j', 'pd') else {})) for i, x in enumerate(part)]
            bd += [dict({'k': gear, 'c': 0, 'w': 1, 'g': [0, 12, 8, 12]}, **({'sk': sk} if sk else {})), {'k': 'dd', 'c': 0, 'w': 1, 'g': [8, 12, 16, 6]}, {'k': 'pd', 'c': 0, 'w': 2, 'g': [26, 12, 14, 12], 'fl': {'m': 4, 'u': 24, 'd': 30, 'b': 6, 'g': 1}}]
            r = await start385(pg, bd); have |= set(await pg.evaluate("window.__t?__t.C.board.map(x=>x.k):[]")); check('384 the app starts with %s and %s, look %d' % (' '.join(x['k'] for x in part), gear, sk), not r, r)
    left = sorted({x['k'] for x in ALL} - have); check('384 every kind of widget was on the board', not left, left)
    B = [dict(x, **({'sk': sk} if sk and x['k'] == 'd' else {})) for x in EX376]; r = await start385(pg, B, 'y'); check('384 the app starts with Pro yellow, look %d' % sk, not r and await pg.evaluate("!!document.querySelector('.cab-x')"), r); await ctx.close()
async def t_bug384_kinds1(b): await kinds385(b, 0)
async def t_bug384_kinds2(b): await kinds385(b, 1)
async def t_bug384_kinds3(b): await kinds385(b, 2)
async def t_bug384_kinds4(b): await kinds385(b, 3)


# ---- build 385: a slider of the yellow cab, held up, could jump to full reverse for a moment when the words of the hub panel changed ----
async def slide385(b, w, h):
    """A finger holds each control of the cab while everything round it changes: no output may leave what the finger asks for, not for one moment."""
    ctx, pg, touch = await opened376(b, w, h, AZ377, names=NM377, hubs=(0, 1, 2)); at = ' (%dx%d)' % (w, h)
    await pg.evaluate("""()=>{window.__rec=null;var f=()=>{if(!window.__rec) return;__t.rt.t.slice(0,6).forEach((v,i)=>{__rec.lo[i]=Math.min(__rec.lo[i],v);__rec.hi[i]=Math.max(__rec.hi[i],v)})};
      setInterval(f,4);document.addEventListener('input',f);['pointermove','touchmove'].forEach(e=>document.addEventListener(e,f))}""")
    NEW = "window.__rec={lo:[999,999,999,999,999,999],hi:[-999,-999,-999,-999,-999,-999]}"
    WORDS = "n=>{var p=document.querySelector('#v2Pill .ptx');p.style.paddingRight=(n%2?14:0)+'px'}"
    MORE = ["onHubState('ready')", "__t.toast('A message that comes up while you drive',900)", "__t.syncBoard()", "__t.save()", "window.dispatchEvent(new Event('resize'))", "document.querySelector('#v2Pill .ptx').style.paddingRight='30px'"]
    for s, ch in (('.cab-s0 .bdv', 5), ('.cab-s1 .bdv', 4), ('.cab-p0', 0), ('.cab-p1', 2)):
        bad = []; to = lambda v: (a[0] + v, a[1]) if '-s' in s else (a[0], a[1] - v)  # a slider of Pro yellow lies, right is forward
        for n in range(14 if '-s' in s else 6):
            a = await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'); await touch('touchStart', {1: a[:2]}, 20); await touch('touchMove', {1: to(30)}, 60); v = await pg.evaluate("Math.round(__t.rt.t[%d])" % ch); await pg.evaluate(NEW); await pg.evaluate(WORDS, n)
            for d in range(9): await touch('touchMove', {1: to(30 + d % 3)}, 45)
            r = await pg.evaluate("__rec"); lo, hi = r['lo'][ch], r['hi'][ch]; oth = [i for i in range(6) if i != ch and (abs(r['lo'][i]) > 9 or abs(r['hi'][i]) > 9)]
            if v < 15 or lo < v - 12 or hi > v + 20 or oth: bad.append([n, v, round(lo), round(hi), oth])
            await touch('touchEnd', wait=60)
        check('384 %s held forward while the hub panel changes: never reverse, never a jump%s' % (s, at), not bad, bad[:5]); bad = []
        for js in MORE:
            a = await pg.evaluate(MID376 + '(' + json.dumps(s) + ')'); await touch('touchStart', {1: a[:2]}, 20); await touch('touchMove', {1: to(30)}, 60); v = await pg.evaluate("Math.round(__t.rt.t[%d])" % ch); await pg.evaluate(NEW); await pg.evaluate("()=>{" + js + "}")
            for d in range(9): await touch('touchMove', {1: to(30 + d % 3)}, 45)
            r = await pg.evaluate("__rec"); lo, hi = r['lo'][ch], r['hi'][ch]
            # a board that is drawn anew under the finger lets go of it: 0 is right there, another value is not
            if v < 15 or lo < (-1 if 'syncBoard' in js else v - 12) or hi > v + 20: bad.append([js[:30], v, round(lo), round(hi)])
            await touch('touchEnd', wait=90)
        check('384 %s held forward while the app does other things: never reverse, never a jump%s' % (s, at), not bad, bad)
    # after the finger is off, the panel fits its place again
    await pg.wait_for_timeout(600); r = await pg.evaluate("['#v2Pill','.cab-hot'].map(q=>{var r=document.querySelector(q).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})"); check('384 the hub panel stays clear of the camera button' + at, r[0][2] <= r[1][0] + 1 or r[0][3] <= r[1][1] + 1, r); check('384 slide: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
async def t_bug384_slide1(b): await slide385(b, 360, 805)
async def t_bug384_slide2(b): await slide385(b, 393, 873)
async def t_bug384_slide3(b): await slide385(b, 805, 360)


# ---- build 397: what the review of 394 found. Every step here is a real finger on the spot where the thing lies, never a click by code ----
import re
SPOT397 = """s=>{var e=typeof s==='string'&&s[0]==='='?[...document.querySelectorAll('button,[role=button]')].filter(b=>b.getClientRects().length&&((b.innerText||'').replace(/\\s+/g,' ').trim()===s.slice(1)||b.getAttribute('aria-label')===s.slice(1))).pop():document.querySelector(s);if(!e) return null;
      var r=e.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-70){e.scrollIntoView({block:'center',behavior:'instant'});r=e.getBoundingClientRect()}for(var p of [[.5,.5],[.25,.5],[.75,.5]]){var x=r.left+r.width*p[0],y=r.top+r.height*p[1],t=document.elementFromPoint(x,y);if(t&&(t===e||e.contains(t))) return [x,y]}return null}"""
async def press397(pg, finger, sel, ms=45, wait=450):
    """A person's tap: the thing is brought into view as a person scrolls, and the finger must land on it. False = it can't be pressed there."""
    r = await pg.evaluate(SPOT397, sel)
    if not r:  # a person whose button lies under a message or the bar scrolls a little, or waits until the message has gone
        await pg.evaluate("s=>{var e=s[0]==='='?null:document.querySelector(s);e&&e.scrollIntoView({block:'center',behavior:'instant'})}", sel)
        for _ in range(12):
            if r: break
            await pg.wait_for_timeout(250); r = await pg.evaluate(SPOT397, sel)
    if not r: return False
    await finger('touchStart', *r); await pg.wait_for_timeout(ms); await finger('touchEnd'); await pg.wait_for_timeout(wait); return True
IN397 = "s=>{var e=document.querySelector(s);if(!e) return null;var r=e.getBoundingClientRect();return r.top>=-.5&&r.left>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5?'':[r.left,r.top,r.right,r.bottom].map(Math.round).join()}"
SIZES397 = ((360, 805), (393, 873), (413, 924), (310, 690), (805, 360), (873, 393), (690, 310))


async def t_bug397_tour(b):
    """394 and before: the third card of the guided tour lay above the screen, with Skip and Next on it. Nobody could go on."""
    async def one(w, h):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d)' % (w, h); await pg.evaluate("mk6Go('settings')"); await pg.wait_for_timeout(400)
        if w == 310: await pg.add_style_tag(content='#guide *{letter-spacing:.05em}')
        bad = []; n = 0; await press397(pg, finger, '#sTour') or await pg.evaluate("document.getElementById('sTour').click()"); await pg.wait_for_timeout(500)
        while n < 12 and await pg.evaluate("!!document.getElementById('guide')"):
            n += 1; o = await pg.evaluate(IN397, '#guide .co-card'); hid = await pg.evaluate("(()=>{var c=document.querySelector('#guide .co-card');return c.scrollHeight>c.clientHeight+2})()")
            if o or hid: bad.append([n, o, hid])
            if not await press397(pg, finger, '#gNext', wait=650): bad.append([n, 'Next out of reach']); break
        check('397 tour: every card lies whole on the screen and a finger gets to its end' + at, not bad and n >= 7, [n, bad]); check('397 tour: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(*[one(*s) for s in SIZES397[:4]]); await asyncio.gather(*[one(*s) for s in SIZES397[4:]])


async def t_bug397_connect(b):
    """394 and before: Connect with a LEGO or Mi hub that was never found said "Open Settings, tap Find hub", and Settings has no such button."""
    for ty, name in ((24, 'LEGO'), (30, 'Mi'), (16, 'H6.0')):
        for page, go in (('home', '#nhConnGo'), ('drive', '#bdNoHubGo'), ('drive', '#v2Pill')):
            ctx, pg, finger = await opened(b, 360, 805, hubT=(ty, 6, 6), link=False); at = ' (%s, %s on %s)' % (name, go, page)
            await pg.evaluate("window.MK6Bridge.scanStart=()=>{window.__sc=1};window.MK6Bridge.scanStop=()=>{window.__sc=0};window.MK6Bridge.scanResults=()=>JSON.stringify({scanning:!!window.__sc,err:0,list:[%s]})" % {24: "{a:'AA:BB:CC:DD:EE:01',n:'Technic Hub',r:-50,m:'0397: 00 80'}", 30: "{a:'AA:BB:CC:DD:EE:02',n:'Mibot',r:-50}", 16: "{a:'AA:BB:CC:DD:EE:03',n:'YX-06',r:-50}"}[ty])
            await pg.evaluate("p=>mk6Go(p)", page); await pg.wait_for_timeout(500); ok = await press397(pg, finger, go); r = await pg.evaluate("[!!document.getElementById('wizSheet'),(document.querySelector('.toast')||{}).innerText||'']")
            check('397 Connect opens the sheet that finds the hub, and sends nobody elsewhere' + at, ok and r[0] and 'Settings' not in r[1], r)
            f = await pg.evaluate("(()=>{var b=[...document.querySelectorAll('#wizSheet button')].find(x=>/^Find/.test(x.textContent));return b?b.textContent:''})()"); ok = bool(f) and await press397(pg, finger, '=' + f, wait=900); li = await pg.evaluate("document.querySelectorAll('#wizSheet li.hub').length")
            check('397 the find button names every brand and finds the hub' + at, ok and li == 1 and all(x in f for x in ('LEGO', 'Mi', 'H4.0', 'H6.0')), [f, li]); ok = await press397(pg, finger, '#wizSheet li.hub') and await press397(pg, finger, '#wizSheet .btn.pri')
            check('397 then Connect connects' + at, ok and await pg.evaluate("__t.S.connected&&!document.getElementById('wizSheet')"), ok); check('397 connect: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug397_lost(b):
    """394 and before: while the app tried again by itself, the card on Drive said "Hold the hub button, then tap below" over a button "Stop trying"."""
    for w, h in ((360, 805), (310, 690), (805, 360)):
        ctx, pg, finger = await opened(b, w, h); at = ' (%dx%d)' % (w, h); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(400); await pg.evaluate("__t.store.prefs.relink=true;onHubState('error')"); await pg.wait_for_timeout(600)
        C = "(()=>{var b=document.getElementById('bdNoHub');return [b.innerText.replace(/\\s+/g,' '),document.getElementById('bdNoHubGo').textContent]})()"; r = await pg.evaluate(C)
        check('397 link lost: the card says that it reconnects and which try it is' + at, r[1] == 'Stop trying' and 'Hub link lost: try 1 of 5' in r[0] and 'tap below' not in r[0], r)
        await press397(pg, finger, '#bdNoHubGo'); r = await pg.evaluate(C); check('397 after Stop trying the card is the old one again' + at, r[1] == 'Connect hub' and ('tap below' in r[0]) == (w < h) and 'of 5' not in r[0], r); check('397 lost: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug397_permission(b):
    """394 and before: with the Bluetooth permission refused there was only Try again, and after two refusals Android does not ask any more."""
    for w, h in ((360, 805), (310, 690), (805, 360)):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d)' % (w, h); await pg.evaluate("window.__as=0;window.MK6Bridge.appSettings=()=>{__as++};document.getElementById('hubConn').click();onHubState('denied')")
        for page, root in (('home', '#hAlerts'), ('drive', '#bdNoHub')):
            if page == 'home' and w > h: continue  # sideways the app shows the board
            await pg.evaluate("p=>mk6Go(p)", page); await pg.wait_for_timeout(900); n = await pg.evaluate('__as'); t = await pg.evaluate("s=>document.querySelector(s).innerText.replace(/\\s+/g,' ')", root); ok = await press397(pg, finger, '=App settings')
            check('397 permission refused: %s says so, and a finger on App settings opens them%s' % (page, at), ok and await pg.evaluate('__as') == n + 1 and 'permission is off' in t.lower() and (w > h or 'Nearby devices' in t), [ok, t])  # sideways the card has no second line
        check('397 permission: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    J = open(os.path.join(HERE, '../../app/src/main/java/com/azimsupandi/mk6console/MainActivity.java'), encoding='utf-8').read(); check('397 the phone side opens this app\'s own page in Android settings', 'public void appSettings()' in J and 'ACTION_APPLICATION_DETAILS_SETTINGS' in J)


async def t_bug397_record(b):
    """394 and before: a recording stopped on Drive was kept without a word; only the Record page said so."""
    for w, h in ((360, 805), (805, 360)):
        ctx, pg, finger = await opened(b, w, h); at = ' (%dx%d)' % (w, h); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); T = "(()=>{var t=document.querySelector('.toast');return t&&!t.hidden?t.innerText.replace(/\\s+/g,' '):''})()"
        REC = "(()=>{var b=[...document.querySelectorAll('#dbRec,#recPill,.v2-rec,[aria-label=Record],[aria-label^=\"Stop recording\"]')].filter(e=>e.getClientRects().length)[0];if(!b) return 0;b.setAttribute('data-r397','1');return 1})()"
        async def rec(): return bool(await pg.evaluate(REC)) and await press397(pg, finger, '[data-r397]', wait=300)
        ok = [await rec(), await pg.evaluate('!!__t.S.rec'), await rec(), not await pg.evaluate('!!__t.S.rec')]; r = await pg.evaluate(T); check('397 nothing moved: it says that nothing was recorded' + at, all(ok) and 'Nothing was recorded' in r, [ok, r])
        await rec(); await pg.evaluate("__t.rt.t[0]=40"); await pg.wait_for_timeout(500); await pg.evaluate("__t.rt.t[0]=0"); await pg.wait_for_timeout(200); await rec(); r = await pg.evaluate(T)
        check('397 the recording is kept and the board says so' + at, 'is saved' in r and 'Replay' in r, r); ok = await press397(pg, finger, '.toast .t-undo', wait=250); check('397 a finger on Replay plays it' + at, ok and await pg.evaluate('!!__t.S.play'), ok); check('397 record: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug397_words(b):
    """394 and before: nothing said that the volume keys are E-Stop; words that only make sense to somebody who knew the older builds; NEW on things of build 294."""
    ctx, pg, finger = await opened(b, 360, 805); T = "(()=>{var t=document.querySelector('.toast');return t&&!t.hidden?t.innerText:''})()"; await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1500); await pg.evaluate("window.mk6VolUp('Volume Down')"); await pg.wait_for_timeout(600); r = await pg.evaluate(T)
    check('397 the first press of a volume key: E-Stop is on, and it says what both keys do', 'volume keys' in r and await pg.evaluate('__t.S.estop'), r); await pg.evaluate("__t.setEstop(false);document.querySelector('.toast').hidden=true;window.mk6VolUp('Volume Up')"); await pg.wait_for_timeout(600); r = await pg.evaluate(T); check('397 it says so once', 'volume keys' not in r, r); await ctx.close()
    import glob, re
    A = os.path.join(HERE, '../../app/src/main'); src = ''.join(re.sub(r'(?m)^\s*(//|\{b:\d).*$', '', open(f, encoding='utf-8').read()) for f in sorted(glob.glob(A + '/js/*.js'))); src = re.sub(r'/\*.*?\*/', '', src, flags=re.S); html = re.sub(r'<style.*?</style>|<!--.*?-->', '', open(A + '/assets/index.html', encoding='utf-8').read(), flags=re.S)
    said = [x for x in re.findall(r"'((?:[^'\\\n]|\\.)*)'", src) if re.search(r'\bas before\b|\bare now\b.*\bblocks?\b|needs its Bluetooth address', x)] + re.findall(r'>([^<]*\bas before\b[^<]*)<', html)
    check('397 no words that lean on an older build', not said, said[:6]); new = re.findall(r'>\s*(?:New|NEW)\s*<', html) + re.findall(r"'(?:NEW)'", src.replace("{new:'NEW'", '')); check('397 no NEW label that stays for good', not new, new[:6])


async def t_bug397_link(b):
    """394 and before: "Hub active" in green with signal bars on a hub that never answers, and one tap on the pill ended the link."""
    async def one(ty, name, one):
        ctx, pg, finger = await opened(b, 360, 805, hubT=(ty, 6, 6), link=False); at = ' (%s)' % name
        await pg.evaluate("t=>{var c=__t.C;c.hubs=[t===6?0:-1,-1,-1];if(t!==6){c.hubA=c.hubA||['','',''];c.hubA[0]='AA:BB:CC:DD:EE:01'}__t.save();mk6Go('drive');document.getElementById('hubConn').click();onHubState('ready')}", ty); await pg.wait_for_timeout(700)
        t = await pg.evaluate("(()=>{var p=document.getElementById('v2Pill');return [p.innerText.replace(/\\s+/g,' '),[...p.querySelectorAll('.pbars,.v2-bars,[class*=bars]')].some(e=>e.getClientRects().length),[...p.querySelectorAll('.pwv')].some(e=>e.getClientRects().length)]})()")
        if one: check('397 a hub that never answers: the app says what it does, and shows no signal it cannot know' + at, 'Sending' in t[0] and 'active' not in t[0].lower() and not t[1] and t[2], t)
        else: check('397 a hub that answers keeps its words' + at, 'Sending' not in t[0] and not t[2], t)
        ok = await press397(pg, finger, '#v2Pill'); r = await pg.evaluate("[__t.S.connected,!!document.getElementById('v2QS')]"); check('397 one tap on the pill shows the hub and ends nothing' + at, ok and r == [True, True], r)
        txt = await pg.evaluate("document.getElementById('v2QS').innerText"); ok = await press397(pg, finger, '=Disconnect'); check('397 a button that says Disconnect ends the link' + at, ok and not await pg.evaluate('__t.S.connected'), txt[:120]); check('397 link: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(*[one(*q) for q in ((6, 'MK 6.0', True), (24, 'LEGO', False), (30, 'Mi', False))])
    ctx, pg, finger = await opened(b, 360, 805, hubT=(6, 6, 6), link=False); await pg.evaluate("window.__hubAsk=1;mk6Go('drive');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(1900)
    r = await pg.evaluate("(document.getElementById('hubAsk')||{}).innerText||''"); i = await pg.evaluate("(()=>{var e=document.getElementById('hubAsk'),r=e.getBoundingClientRect(),b=document.getElementById('boardCard').getBoundingClientRect();return [getComputedStyle(e).position,r.top>=b.bottom-1,r.left>=0&&r.right<=innerWidth]})()"); check('397 the first link asks whether the light is steady, under the board and never over a control', 'blinking' in r and i == ['static', True, True], [r, i]); ok = await press397(pg, finger, '#hubAsk button:first-of-type'); r = await pg.evaluate("document.body.innerText"); check('397 Not yet: it says what to do', ok and 'The light still blinks' in r and 'Connect again' in r, ok)
    await pg.evaluate("document.querySelectorAll('.pk-ov').forEach(e=>e.remove());window.mk6HubAsk()"); ok = await press397(pg, finger, '=Yes, it is steady'); await pg.evaluate("window.mk6HubAsk()"); check('397 after Yes it does not ask for this model again', ok and not await pg.evaluate("!!document.getElementById('hubAsk')"), ok); await ctx.close()


async def t_bug397_power(b):
    """394 and before: Home said Sport 100% while the motors got half: five limits, and nowhere one figure. The figure is held against what the motors get when a finger pushes."""
    BD = [{'k': 'j', 'c': 0, 'd': 1, 'w': 1, 'lbl': 'Stick', 'g': [0, 0, 24, 24]}]
    async def one(name, js, line):
        ctx, pg, finger = await opened(b, 360, 805, board=BD, hubT=(6, 6, 6)); at = ' (%s)' % name; await pg.evaluate("j=>{var c=__t.C;c.limit=100;new Function('c',j)(c);__t.save();mk6Go('home')}", js); await pg.wait_for_timeout(1000)
        L = await pg.evaluate("(()=>{var b=document.getElementById('pwrLn');return b&&!b.hidden&&b.getClientRects().length?[b.innerText.replace(/\\s+/g,' '),b.scrollWidth<=b.clientWidth+1]:null})()"); said = [int(x) for x in re.findall(r'(\d+)%', L[0].split(name and 'Stick range')[0])[:1]] if L else [100]
        await pg.evaluate("mk6Go('drive');window.__mx=0;window.__iv=setInterval(()=>{for(var i=0;i<2;i++) __mx=Math.max(__mx,Math.abs(__t.rt.o[i]||0))},30)"); await pg.wait_for_timeout(600)
        x, y = await pg.evaluate("(()=>{var r=(document.querySelector('#boardGrid .joy,#boardGrid [class*=joy],#boardGrid .stk')||document.querySelector('#boardGrid .bdw')).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        await finger('touchStart', x, y)
        for q in (20, 60, 110, 160): await finger('touchMove', x, y - q); await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(1500); mx = await pg.evaluate('__mx'); await finger('touchEnd'); check('397 the figure on Home is what the motors get' + at, mx > 5 and abs(mx - said[0]) <= 3, [L, mx])
        check('397 the line is there only when something lowers the power, and names it' + at, (L is None) if line is None else L and line in L[0] and L[1], L)
        if line:
            await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(700); ok = await press397(pg, finger, '#pwrLn'); n = await pg.evaluate("document.querySelectorAll('.pw-r').length"); ok2 = await press397(pg, finger, '.pw-r:last-of-type', wait=900); r = await pg.evaluate("[!!document.querySelector('.pw-r'),document.querySelector('.v2-pg:not([hidden])')&&1,document.body.dataset.v||'']"); check('397 a tap lists the limits, and Change leads on' + at, ok and ok2 and n >= 2 and not r[0], [n, r])
        check('397 power: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(*[one(*q) for q in (('nothing else lowers it', '', None), ('stick range 50', "c.zone=50", 'Stick range'), ('two limits', "c.zone=50;c.board[0].jc={dz:0,sn:100,lm:50,ax:'f'}", 'and 1 more'), ('maximum of both ports', "c.ch[0].max=60;c.ch[1].max=60", 'Maximum of'), ('kids mode', "__t.store.prefs.kid={on:1,lim:50}", 'Kids mode'))])


async def t_bug397_keep(b):
    """394 and before: × on Joystick settings threw every change away without a word, and Save lay under eight screens of choices."""
    async def one(w, h):
        ctx, pg, finger = await opened(b, w, h); at = ' (%dx%d)' % (w, h); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); ok = await pg.evaluate("(()=>{var t=document.querySelector('#boardGrid .bdw[data-k=xy] .bdw-h,#boardGrid .bdw[data-k=xy]');t.scrollIntoView({block:'center'});var r=t.getBoundingClientRect();return [r.left+r.width/2,r.top+12]})()")
        await finger('touchStart', *ok); await pg.wait_for_timeout(760); await finger('touchEnd'); await pg.wait_for_timeout(500); a = await press397(pg, finger, '=Settings'); op = await pg.evaluate("!!document.getElementById('gEdit')"); check('397 settings of a stick: hold its name, one tap, also with the hub on' + at, a and op, [a, op])
        if not op: await ctx.close(); return
        was = await pg.evaluate("JSON.stringify(__t.C.board)"); D = "(()=>{var b=[...document.querySelectorAll('#gEdit .ws-act button')].filter(x=>x.getClientRects().length).pop(),r=b&&b.getBoundingClientRect();return b?[b.textContent,r.top>=0&&r.bottom<=innerHeight+.5]:null})()"; r = await pg.evaluate(D); check('397 Done is in view at once' + at, r == ['Done', True], r)
        ok = await pg.evaluate("(()=>{var b=[...document.querySelectorAll('#gEdit button[aria-pressed=false]')].filter(x=>x.getClientRects().length&&!x.closest('.ws-act'))[0];if(!b) return 0;b.setAttribute('data-t397','1');return b.textContent||1})()"); await press397(pg, finger, '[data-t397]'); now = await pg.evaluate("JSON.stringify(__t.C.board)"); check('397 a change holds at once' + at, ok and now != was, ok)
        x = await press397(pg, finger, '#gEdit [aria-label=Close]') or await press397(pg, finger, '=×'); r = await pg.evaluate("[!!document.getElementById('gEdit'),JSON.stringify(__t.C.board),JSON.parse(localStorage.getItem('mk6v2')).profiles[0].cfg.board.length>0]"); check('397 × keeps what was changed' + at, x and not r[0] and r[1] == now, [x, r[0]]); check('397 keep: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(*[one(*q) for q in ((360, 805), (805, 360))])
    # found by the explorer in 397 itself: a ring drawn as a needle stopped the board behind the window, and with it every choice after
    ctx, pg, finger = await opened(b, 360, 805, board=[{'k': 'f', 'c': 0, 'w': 1}], link=False); await pg.evaluate("mk6Go('drive');__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(400); n = 0
    for w in ('LED ring', 'Needle (tachometer)', 'C Chrome', 'LED ring', 'Needle (tachometer)'): n += await press397(pg, finger, '=' + w)
    r = await pg.evaluate("[__t.C.board[0].nd,document.querySelectorAll('#boardGrid .bdw svg').length>0]"); check('397 the widget behind its settings changes with them, and nothing stops', n == 5 and r == [1, True] and not pg.errors, [n, r, pg.errors[:2]]); await ctx.close()


async def t_bug397_edit(b):
    """394 and before, upright: eight small buttons on the widget itself, half of them past the edge, Done under the whole board, and a board of 3D controls put itself in another order."""
    async def one(w, h):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d)' % (w, h); PL = "JSON.stringify([...document.querySelectorAll('#boardGrid>.bdw')].map(e=>{var r=e.getBoundingClientRect(),g=document.getElementById('boardGrid').getBoundingClientRect();return [Math.round((r.left-g.left)/12),Math.round(r.top-g.top)]}).map((v,i,a)=>[v[0],a.filter(q=>q[1]<v[1]-30).length]))"
        if w == 310: await pg.add_style_tag(content='#edBar *{letter-spacing:.04em}')
        await pg.evaluate("mk6Go('tpl')"); await pg.wait_for_timeout(500); ok = await press397(pg, finger, '[data-wiz=t4x4]', wait=900); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(700); three = await pg.evaluate("document.querySelectorAll('#boardGrid .c3').length"); a = await pg.evaluate(PL)
        await press397(pg, finger, '#bdEdit', wait=700); c = await pg.evaluate(PL); check('397 Edit leaves a board of 3D controls as it was' + at, ok and three > 1 and a == c, [three, a, c])
        r = await pg.evaluate("(()=>{var d=document.getElementById('edDone').getBoundingClientRect();return [d.width>0,d.top>=0,d.right<=innerWidth,d.bottom<80]})()"); check('397 Done is in the top bar' + at, all(r), r); bad = []; n = await pg.evaluate("document.querySelectorAll('#boardGrid>.bdw').length")
        for i in range(n):
            await pg.evaluate("i=>{var e=document.querySelectorAll('#boardGrid>.bdw')[i];e.scrollIntoView({block:'center'})}", i); await pg.wait_for_timeout(60); q = await pg.evaluate("i=>{var r=document.querySelectorAll('#boardGrid>.bdw')[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", i)
            await finger('touchStart', *q); await pg.wait_for_timeout(40); await finger('touchEnd'); await pg.wait_for_timeout(350)
            o = await pg.evaluate("""()=>{var o=[],b=document.getElementById('edBar');if(!document.querySelector('.bdw.psel')) return ['not picked'];[...b.querySelectorAll('button')].forEach(e=>{var r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(r.left<0||r.right>innerWidth||r.bottom>innerHeight||r.top<60) o.push('outside: '+e.textContent);else if(!t||!e.contains(t)) o.push('covered: '+e.textContent);
              if(r.height<40) o.push('low: '+e.textContent);[...e.querySelectorAll('span')].forEach(s=>{if(s.scrollWidth>s.clientWidth+1||s.getBoundingClientRect().right>r.right) o.push('cut: '+s.textContent)})});[...document.querySelectorAll('.bdw-ed')].forEach(e=>{if(e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>1) o.push('old buttons on the widget')});return o}""")
            if o: bad.append([i, o])
        check('397 every widget: its tools are in the bar, whole and under the finger' + at, not bad and n > 3, bad[:4]); await press397(pg, finger, '#boardGrid>.bdw'); BN = "document.querySelectorAll('#boardGrid>.bdw').length"; k = await pg.evaluate(BN); ok = await press397(pg, finger, '#edBar .eb-b[aria-label=Duplicate]'); k2 = await pg.evaluate(BN); ok2 = await press397(pg, finger, '#edBar [aria-label=Undo]', wait=700)
        check('397 Copy and Undo in the bar do it' + at, ok and ok2 and k2 == k + 1 and await pg.evaluate(BN) == k, [k, k2]); ok = await press397(pg, finger, '#edDone'); r = await pg.evaluate("[document.documentElement.classList.contains('eb-on'),document.getElementById('bdEdit').getAttribute('aria-pressed')]"); check('397 Done ends it' + at, ok and r == [False, 'false'], r)
        await pg.evaluate("__t.store.prefs.ui='light';document.documentElement.setAttribute('data-ui','light');document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(500); r = await pg.evaluate("getComputedStyle(document.getElementById('edBar')).backgroundColor"); check('397 the bar is light in the Light theme' + at, r == 'rgb(255, 255, 255)', r)
        check('397 edit: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(*[one(*q) for q in ((360, 805), (393, 873), (413, 924), (310, 690))])


async def t_bug397_wire(b):
    """394 and before: a port was filled by stepping through eleven parts, one way round; and nothing was filled in of what the board already knew."""
    async def one(w, h):
        ctx, pg, finger = await opened(b, w, h, link=False, hubT=(6, 6, 6)); at = ' (%dx%d)' % (w, h); await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(900); r = await pg.evaluate("(()=>{var e=document.getElementById('wrFill');return e&&!e.hidden?e.innerText:''})()"); ok = await press397(pg, finger, '=Fill in'); pf = await pg.evaluate("(__t.C.pf||[]).slice(0,6)")
        check('397 the parts that the board knows are filled in by one tap' + at, 'Fill in the parts' in r and ok and pf[0] and pf[1] and pf[4] and not pf[5], [r, pf])
        S = "(()=>{var s=document.querySelector('#wrHost').shadowRoot.querySelectorAll('.pt,.sock')[1];s.scrollIntoView({block:'center'});var r=s.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"; p = await pg.evaluate(S); await finger('touchStart', *p); await pg.wait_for_timeout(45); await finger('touchEnd'); await pg.wait_for_timeout(600); await press397(pg, finger, '.wr-grid button.sel')
        n = await pg.evaluate("[...document.querySelectorAll('.wp-b')].map(e=>e.innerText.trim())"); i = await pg.evaluate("[...document.querySelectorAll('.wp-b')].filter(e=>{var r=e.getBoundingClientRect(),t=e.querySelector('b');return r.left<0||r.right>innerWidth||t.scrollWidth>t.clientWidth+1}).length"); ok = await press397(pg, finger, '.wp-b:nth-child(6)'); q = await pg.evaluate("__t.C.pf.join()")
        check('397 a tap on a port shows all the parts as pictures, and one tap picks' + at, len(n) >= 8 and not i and ok and 'sv' in q.split(','), [n, i, q]); await pg.evaluate("__t.C.pf=[];__t.save();mk6Go('home');mk6Go('h-wire')"); await pg.wait_for_timeout(700); ok = await press397(pg, finger, '=No'); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true'); await pg.evaluate("mk6Go('h-wire')"); await pg.wait_for_timeout(700)
        check('397 No stays no, also after a restart' + at, ok and not await pg.evaluate("(()=>{var e=document.getElementById('wrFill');return !!e&&!e.hidden})()"), ok); check('397 wiring: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    await asyncio.gather(*[one(*q) for q in ((360, 805), (310, 690))])


async def t_bug397_new(b):
    """394 and before: Pro yellow lay seven taps away in Model settings; and the ready boards Excavator and Robot had no E-Stop."""
    for k, cab in (('exc-p', 'p'), ('exc-c', 'c')):
        ctx, pg, finger = await opened(b, 360, 805, link=False); ok = [await press397(pg, finger, '#tabPlus', wait=700), await press397(pg, finger, '[data-wiz="%s"]' % k, wait=1200)]; r = await pg.evaluate("[__t.store.profiles.find(p=>p.id===__t.store.active).cfg.cab,!!document.querySelector('.cab-e')]"); check('397 two taps from the + to the machine screen (%s)' % k, all(ok) and r[0] and r[1], [ok, r]); check('397 new model: no page errors (%s)' % k, not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("mk6Go('tpl')"); await pg.wait_for_timeout(500); K = await pg.evaluate("[...document.querySelectorAll('[data-wiz]')].map(e=>e.getAttribute('data-wiz'))"); no = []
    for k in K:
        await pg.evaluate("mk6Go('tpl')"); await pg.wait_for_timeout(250); await pg.evaluate("k=>document.querySelector('[data-wiz=\"'+k+'\"]').click()", k); await pg.wait_for_timeout(500); r = await pg.evaluate("(()=>{var c=__t.store.profiles.find(p=>p.id===__t.store.active).cfg;return [c.board.length,c.board.some(x=>x.k==='e')]})()")
        if r[0] and not r[1]: no.append(k)
        n0 = await pg.evaluate('__t.store.profiles.length'); await pg.evaluate("__t.store.profiles.length>8&&__t.store.profiles.splice(1,4)")
    no = [k for k in no if k not in ('copy', 'empty')]; check('397 every ready board has E-Stop', len(K) > 5 and not no, [K, no]); await ctx.close()


# ---- Azim on 394: "Saya rasa sound mcm ada masalah, app volume dah 100%": at 100 % a beep used 7 % of the loudness a phone can play ----
SND395 = """(function(){var P=OfflineAudioContext.prototype;window.__off=null;window.__rs=0;window.__state='';window.__sec=1.5;P.resume=function(){__rs++;return Promise.resolve()};
  window.AudioContext=window.webkitAudioContext=function(){var R=new OfflineAudioContext(1,48000*__sec,48000);window.__off=R;var c={destination:R.destination,get currentTime(){return window.__at||0},get state(){return __state||'running'},
    resume:function(){__rs++;return Promise.resolve()},createGain:function(){return __off.createGain()},createOscillator:function(){return __off.createOscillator()}};window.__ctx=c;return c};
  // what was played since the last call: the loudest point, the loudest 100 ms (both in dB under full scale) and how long it sounds (ms)
  window.__heard=async function(){var R=__off;if(!R) return [-120,-120,0];window.__off=new OfflineAudioContext(1,48000*__sec,48000);__ctx.destination=__off.destination;
    var a=(await R.startRendering()).getChannelData(0),pk=0,e=0,best=0,W=4800,f=-1,l=0;for(var i=0;i<a.length;i++){var v=Math.abs(a[i]);if(v>pk) pk=v;if(v>1e-3){if(f<0) f=i;l=i}e+=a[i]*a[i];if(i>=W) e-=a[i-W]*a[i-W];if(e>best) best=e}
    var d=x=>x>0?Math.round(200*Math.log10(x))/10:-120;return [d(pk),d(Math.sqrt(best/W)),f<0?0:Math.round((l-f)/48)]}})();"""


async def t_bug394_loud(b):
    """Each sound is started the way a player starts it, and what the app really plays is measured."""
    ctx, pg, finger = await opened(b, 393, 873); await pg.close(); pg = await ctx.new_page(); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e)[:160]))
    await pg.add_init_script(STUB + SND395 + "localStorage.setItem('mk6guide','1');localStorage.setItem('mk6wnSeen','9999');"); await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    async def heard(js, wait=200):
        await pg.evaluate("__heard()"); await pg.evaluate("()=>{" + js + "}"); await pg.wait_for_timeout(wait); return await pg.evaluate("__heard()")
    vol = lambda v: "var a=document.getElementById('sAppVol');a.value=%d;a.dispatchEvent(new Event('input'));a.dispatchEvent(new Event('change'))" % v
    await pg.evaluate("mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
    ok = await heard(vol(100)); check('394 App volume 100 %: an ordinary beep starts at a quarter of full or more', -12.5 <= ok[0] <= -6, ok)
    es = await heard("mk6VolUp()"); check('394 App volume 100 %: E-Stop is as loud as music', -7 <= es[0] <= -1 and es[1] >= -10 and es[2] >= 180, es)
    re = await heard("document.getElementById('esBanner').click()"); check('394 E-Stop released: one short beep, not two over each other', re[0] <= ok[0] + 1 and 150 <= re[2] <= 220 and re[0] > -13, re)
    await pg.evaluate("onHubState('ready')"); lo = await heard("onHubState('lost')"); check('394 App volume 100 %: a lost hub is as loud as music', -7 <= lo[0] <= -1 and lo[1] >= -10, lo)
    wa = await heard("mk6Go('s-vib');document.querySelector('#sVibSeg [data-f=warn]').click()"); check('394 App volume 100 %: a warning is as loud as music', -7 <= wa[0] <= -1 and wa[1] >= -10, wa)
    half = await heard(vol(50)); check('394 App volume 50 % is half of 100 %', abs(half[0] - (ok[0] - 6)) < .6, [ok, half])
    off = await heard(vol(0)); check('394 App volume 0 is silent', off[0] == -120, off)
    await heard(vol(100)); two = await heard("mk6VolUp();onHubState('lost')"); check('394 two warnings at once do not crackle', two[0] <= 0, two)
    # a phone call or another app can leave the sound of the page "interrupted"; the next beep wakes it up
    r = await pg.evaluate("()=>new Promise(d=>{__state='interrupted';__rs=0;" + vol(100) + ";setTimeout(()=>{var n=__rs;__state='';d(n)},250)})"); check('394 sound that the phone paused is woken up by the next beep', r >= 1, r)
    check('394 sounds: no errors', not pg.errors, pg.errors[:3]); await ctx.close()


# ---- build 395: carousel depth on My models ----
CF395 = "(()=>{var l=document.getElementById('mList'),c=[...l.querySelectorAll('.cf-s')],p=c[0]?c[0].getBoundingClientRect().width:1,f=c.findIndex(e=>e.classList.contains('cf-on'));return {n:c.length,at:l.scrollLeft/p,front:f,id:f<0?null:c[f].querySelector('.v2-mcard').getAttribute('data-pid'),act:__t.store.active,v:document.documentElement.getAttribute('data-v'),n2:document.getElementById('cfN').textContent}})()"
PIC395 = "(()=>{var c=document.createElement('canvas');c.width=c.height=%d;var g=c.getContext('2d');g.fillStyle='hsl('+%s+',60%%,45%%)';g.fillRect(0,0,2000,2000);g.fillStyle='#fff';g.fillRect(c.width*.2,c.width*.2,c.width*.3,c.width*.3);return c.toDataURL('image/jpeg',.8)})()"


# ---- build 397: controls that no finger of the explorer and no older test had ever pressed (release/explored.json tells of the rest) ----
async def t_reach_timeline(b):
    """The timeline editor: name, length, repeat, a lane, a point that is moved, typed exactly and removed, and what is kept."""
    TL = {'id': 't1', 'name': 'Timeline 1', 'dur': 4, 'rp': 1, 'lanes': [{'c': 0, 'pts': [[0, 0, 0], [2, 60, 0], [4, 0, 0]]}]}
    ctx, pg, finger = await opened(b, 360, 805, board=[{'k': 'e', 'w': 1}], link=False)
    await pg.evaluate("t=>{__t.C.tl=[t];__t.C.board=[{k:'tl',w:2,tl:'t1'},{k:'e',w:1}];__t.save();__t.switchProfile(__t.store.active);mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()}", TL); await pg.wait_for_timeout(900)
    ok = await press397(pg, finger, '#boardGrid .bdw svg g[role=button]', ms=750, wait=700); r = await pg.evaluate("!!document.querySelector('.tle-svg')"); check('397 timeline: a hold on its button opens the editor', ok and r, [ok, r])
    if not r: await ctx.close(); return
    await pg.fill('.tle-nm', 'Lift and turn'); d = await pg.evaluate("[...document.querySelector('[data-f=dur]').options].map(o=>o.value)"); await pg.select_option('[data-f=dur]', d[-1]); await pg.select_option('[data-f=rp]', '3'); n0 = await pg.evaluate("document.querySelectorAll('.tle-svg [role=button]').length")
    await press397(pg, finger, '.tle [data-a=lane], [data-a=lane]'); n1 = await pg.evaluate("document.querySelectorAll('.tle-svg [role=button]').length"); check('397 timeline: + Lane adds a lane', n1 > n0, [n0, n1])
    P = "(()=>{var c=[...document.querySelectorAll('.tle-svg circle')].filter(c=>c.getAttribute('fill')==='transparent'),r=c[%d].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"
    q = await pg.evaluate("(()=>{var l=[...document.querySelectorAll('.tle-svg rect')].sort((a,b)=>b.getBoundingClientRect().height*b.getBoundingClientRect().width-a.getBoundingClientRect().height*a.getBoundingClientRect().width)[0],r=l.getBoundingClientRect();l.scrollIntoView({block:'center'});r=l.getBoundingClientRect();return [r.left+r.width*.45,r.top+r.height*.35]})()"); await finger('touchStart', *q); await pg.wait_for_timeout(50); await finger('touchEnd'); await pg.wait_for_timeout(400)
    n2 = await pg.evaluate("document.querySelectorAll('.tle-svg [role=button]').length"); pt = await pg.evaluate("!document.querySelector('.tle-pt').hidden"); check('397 timeline: a tap in a lane adds a point and shows it', n2 == n1 + 1 and pt, [n1, n2, pt])
    k = await pg.evaluate("(()=>{var c=[...document.querySelectorAll('.tle-svg circle')].filter(c=>c.getAttribute('fill')==='transparent').map(c=>c.getBoundingClientRect());var m=[%f,%f],b=0,e=1e9;c.forEach((r,i)=>{var d=Math.hypot(r.left+r.width/2-m[0],r.top+r.height/2-m[1]);if(d<e){e=d;b=i}});return b})()" % tuple(q)); a = await pg.evaluate(P % k); t0 = await pg.evaluate("JSON.stringify(__t.C.tls||__t.C)")
    await finger('touchStart', *a); await finger('touchMove', a[0] + 12, a[1] + 14); await finger('touchMove', a[0] + 24, a[1] + 26); await finger('touchEnd'); await pg.wait_for_timeout(300); z = await pg.evaluate(P % k); check('397 timeline: a point follows the finger', abs(z[0] - a[0]) + abs(z[1] - a[1]) > 8, [a, z])
    v = await pg.evaluate("!!document.querySelector('.tle-pt [data-f=v]')")
    if v:
        await pg.fill('.tle-pt [data-f=v]', '55'); await pg.fill('.tle-pt [data-f=t]', '1.5'); await pg.wait_for_timeout(200); r = await pg.evaluate("[...document.querySelectorAll('.tle-svg [role=button]')].map(e=>e.getAttribute('aria-label')).filter(x=>/ 1\\.5 s 55$/.test(x)).length"); check('397 timeline: a point typed exactly stands there', r == 1, r)
        await press397(pg, finger, '.tle-pt [data-a=del]'); n3 = await pg.evaluate("document.querySelectorAll('.tle-svg [role=button]').length"); check('397 timeline: Delete takes the point away', n3 == n2 - 1, [n2, n3])
    else: check('397 timeline: the point can be typed', False)
    l0 = await pg.evaluate("[...document.querySelectorAll('.tle-svg text')].filter(t=>t.textContent==='\u2715').length"); x = await pg.evaluate("(()=>{var t=[...document.querySelectorAll('.tle-svg text')].filter(t=>t.textContent==='\u2715').pop();t.scrollIntoView({block:'center'});var r=t.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await finger('touchStart', *x); await finger('touchEnd'); await pg.wait_for_timeout(300)
    l1 = await pg.evaluate("[...document.querySelectorAll('.tle-svg text')].filter(t=>t.textContent==='\u2715').length"); check('397 timeline: × takes the lane away', l1 == l0 - 1, [l0, l1]); await press397(pg, finger, '[data-a=done]', wait=700)
    r = await pg.evaluate("[!!document.querySelector('.tle-svg'),localStorage.getItem('mk6v2').includes('Lift and turn')]"); check('397 timeline: Done keeps it', r == [False, True], r); check('397 timeline: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_pad(b):
    """Gamepad: dead zone, triggers, ramps, what a button does, L1 + button, and Cancel while a pad is being taught."""
    PAD = "window.__p=i=>({connected:true,index:0,timestamp:1,id:'Xbox Wireless Controller',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});navigator.getGamepads=()=>[window.__p(0)]"
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate(PAD); await pg.evaluate("dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:navigator.getGamepads()[0]}));mk6Go('m-pad')"); await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); S = "q=>{var e=document.querySelector(q);return e&&e.options?[...e.options].map(o=>o.value):null}"; await pg.evaluate("[...document.querySelectorAll('#scrDrive button,.v2-scr:not([hidden]) button')].filter(b=>/Show more/.test(b.textContent)).forEach(b=>b.click())")
    o = await pg.evaluate(S, '#gpTrig'); await pg.evaluate("v=>{var e=document.getElementById('gpTrig');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}", o[-1]); check('397 pad: what the triggers do is kept', str(await pg.evaluate("__t.C.pad.trig")) == o[-1], o)
    for i, k in (('gpRu', 'ru'), ('gpRd', 'rd')):
        await pg.evaluate("i=>{var e=document.getElementById(i);e.scrollIntoView({block:'center'})}", i); r = await pg.evaluate("i=>{var r=document.getElementById(i).getBoundingClientRect();return [r.left,r.top+r.height/2,r.width]}", i)
        if r[2]: await finger('touchStart', r[0] + 12, r[1]); await finger('touchMove', r[0] + r[2] * .3, r[1]); await finger('touchMove', r[0] + r[2] * .6, r[1]); await finger('touchEnd'); await pg.wait_for_timeout(200)
        v = await pg.evaluate("k=>__t.C.pad[k]", k); check('397 pad: the ramp %s follows the finger' % k, v and v > 0, [v, r])
    r = await pg.evaluate("(()=>{var t=document.querySelectorAll('select.pmt')[2],q=[...document.querySelectorAll('select')],p=q[q.indexOf(t)-1];p.value=[...p.options].find(o=>/^f\\d/.test(o.value)).value;p.dispatchEvent(new Event('change',{bubbles:true}));t.value='s50';t.dispatchEvent(new Event('change',{bubbles:true}));return [p.value,t.hidden]})()"); r = await pg.evaluate("Object.keys(__t.C.pad.mt||{}).length"); check('397 pad: a button that runs a motor keeps how it does it', r >= 1, r)
    r = await pg.evaluate("(()=>{var q=[...document.querySelectorAll('select')].filter(s=>[...s.options].some(o=>o.value==='mn')&&[...s.options].some(o=>o.value==='mp')&&![...s.options].some(o=>/^f\\d/.test(o.value)))[0];if(!q) return 'no list';q.value='mn';q.dispatchEvent(new Event('change',{bubbles:true}));return Object.values(__t.C.pad.cmb).join()})()"); check('397 pad: L1 and a button: the choice is kept', r == 'mn', r)
    ok = await press397(pg, finger, '#gpTchGo', wait=600); ok2 = await press397(pg, finger, '#gpTchX', wait=500); r = await pg.evaluate("document.getElementById('gpTch').hidden||!document.getElementById('gpTchX').getClientRects().length"); check('397 pad: Cancel ends the teaching', ok and ok2 and r, [ok, ok2, r]); check('397 pad: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_panel(b):
    """The panel from the top with E-Stop on, Kids mode left with the PIN, the black box of the last stops, and a list with a search."""
    ctx, pg, finger = await opened(b, 360, 805, hubT=(6, 6, 6)); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500)
    for _ in range(2): await pg.evaluate("__t.setEstop(true)"); await pg.wait_for_timeout(700); await pg.evaluate("__t.setEstop(false)"); await pg.wait_for_timeout(300)
    await pg.evaluate("__t.setEstop(true)"); await pg.wait_for_timeout(300); await press397(pg, finger, '#v2Pill', wait=700); q = await pg.evaluate("(()=>{var r=document.querySelector('.qs-es').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,document.querySelector('.qs-es').textContent]})()")
    await finger('touchStart', q[0], q[1]); await pg.wait_for_timeout(300); await finger('touchEnd'); await pg.wait_for_timeout(200); a = await pg.evaluate("__t.S.estop"); await finger('touchStart', q[0], q[1]); await pg.wait_for_timeout(1250); await finger('touchEnd'); await pg.wait_for_timeout(300); z = await pg.evaluate("__t.S.estop"); check('397 panel: E-Stop is released by a hold of a second, not by a tap', a and not z and 'hold' in q[2], [a, z, q[2]])
    await pg.evaluate("document.getElementById('v2QS')&&document.getElementById('v2QS').remove()"); await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(200); await press397(pg, finger, '#v2Pill', wait=700); h = await pg.evaluate("(()=>{var r=document.querySelector('.qs-h').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await finger('touchStart', *h)
    for i in range(1, 7): await finger('touchMove', h[0], h[1] - i * 12); await pg.wait_for_timeout(16)
    await finger('touchEnd'); await pg.wait_for_timeout(700); r = await pg.evaluate("!!document.querySelector('.qs-h')&&document.querySelector('.qs-h').getClientRects().length>0"); check('397 panel: pushed up by its handle it goes', not r, r); await pg.evaluate("document.querySelectorAll('#v2QS').forEach(e=>e.remove())")
    await pg.evaluate("document.getElementById('sBb').click()"); await pg.wait_for_timeout(500); n = await pg.evaluate("document.querySelectorAll('#bbView .bb-tabs button').length"); ok = await press397(pg, finger, '#bbView .bb-tabs button:nth-child(2)'); r = await pg.evaluate("[...document.querySelectorAll('#bbView .bb-tabs button')].map(b=>b.getAttribute('aria-pressed')).indexOf('true')"); check('397 the last stops: each has its own tab', n >= 2 and ok and r == 1, [n, ok, r])
    ok = await press397(pg, finger, '=Clear'); await pg.evaluate("document.querySelectorAll('#bbView').forEach(e=>e.remove());document.getElementById('sBb').click()"); await pg.wait_for_timeout(400); r = await pg.evaluate("document.querySelectorAll('#bbView .bb-tabs button').length"); check('397 the last stops: Clear empties them', ok and r == 0, [ok, r]); check('397 panel: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_kids(b):
    """Kids mode: in with a PIN, out by the button at the top with the same PIN, and by the long hold for who forgot it."""
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("document.getElementById('sKid').click()"); await pg.wait_for_timeout(500)
    async def pin(p):
        for c in p: await press397(pg, finger, '=' + c, wait=80)
    await pin('1234'); ok = await pg.evaluate("(()=>{var g=document.querySelector('.kid-go');if(!g) return 0;var r=g.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    if ok: await finger('touchStart', *ok); await pg.wait_for_timeout(40); await finger('touchEnd'); await pg.wait_for_timeout(600)
    on = await pg.evaluate("!!(__t.store.prefs.kid&&__t.store.prefs.kid.on)"); check('397 kids: a PIN of four starts it', on, [ok, on]); k = await pg.evaluate("(()=>{var b=[...document.querySelectorAll('header button,.bar button')].filter(b=>b.getClientRects().length&&/kid/i.test((b.id||'')+b.className+(b.getAttribute('aria-label')||'')))[0];if(!b) return null;b.setAttribute('data-k397','1');return b.outerHTML.slice(0,90)})()")
    await press397(pg, finger, '[data-k397]', wait=500); h = await pg.evaluate("(()=>{var e=document.querySelector('.kid-fg');if(!e) return null;var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); check('397 kids: the button at the top asks for the PIN', bool(h), [k, h])
    if h:
        await finger('touchStart', *h); await pg.wait_for_timeout(1500); await finger('touchEnd'); await pg.wait_for_timeout(200); s = await pg.evaluate("__t.store.prefs.kid.on"); await finger('touchStart', *h); await pg.wait_for_timeout(10400); await finger('touchEnd'); await pg.wait_for_timeout(400); z = await pg.evaluate("__t.store.prefs.kid.on"); check('397 kids: a hold of ten seconds lets out who forgot the PIN, a shorter one does not', s and not z, [s, z])
    check('397 kids: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_widgets(b):
    """D-pad, a dial that is swiped to the next output, trim buttons, lights held."""
    bd = [{'k': 'dp', 'c': 0, 'd': 1, 'm': 'car', 'p': 70, 'rt': 0, 'w': 1}, {'k': 'n', 'c': 2, 'sw': 1, 'w': 1}, {'k': 's', 'c': 3, 'tb': 1, 'hold': True, 'w': 1}, {'k': 'lx', 't': 'lp', 'c': 4, 'cs': [5], 'w': 2}]
    ctx, pg, finger = await opened(b, 393, 873, board=bd); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900); T = "JSON.stringify([0,1,2,3,4,5].map(c=>__t.rt.t[c]))"
    async def spot(sel, fx=.5, fy=.5):
        await pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'})", sel); await pg.wait_for_timeout(120)
        return await pg.evaluate("([s,x,y])=>{var r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width*x,r.top+r.height*y]}", [sel, fx, fy])
    async def tap(sel, fx=.5, fy=.5): q = await spot(sel, fx, fy); await finger('touchStart', *q); await pg.wait_for_timeout(45); await finger('touchEnd'); await pg.wait_for_timeout(200); return await pg.evaluate(T)
    q = await spot('.dpb.u'); await finger('touchStart', *q); await pg.wait_for_timeout(350); a = await pg.evaluate(T); await finger('touchEnd'); await pg.wait_for_timeout(350); z = await pg.evaluate(T); check('397 D-pad: drives while it is held, and stops when the finger is lifted', a.startswith('[70,') and z.startswith('[0,0'), [a, z])
    c0 = await pg.evaluate("__t.C.board.find(x=>x.k==='n').c"); q = await pg.evaluate("(()=>{var d=document.querySelector('.bdw .dialdots');d.scrollIntoView({block:'center'});var r=d.closest('.bdw').getBoundingClientRect(),e=d.getBoundingClientRect();return [r.left+r.width*.85,e.top+e.height/2,r.width]})()"); await finger('touchStart', q[0], q[1])
    for i in range(1, 9): await finger('touchMove', q[0] - i * q[2] * .08, q[1]); await pg.wait_for_timeout(16)
    await finger('touchEnd'); await pg.wait_for_timeout(300); c1 = await pg.evaluate("__t.C.board.find(x=>x.k==='n').c"); check('397 dial: a swipe beside the knob moves it to the next output', c1 != c0, [c0, c1])
    for i in (1, 1, 1): await tap('.bdw-trim .trb:last-child')
    await tap('.bdw-trim .trb:first-child'); a = await pg.evaluate("__t.C.ch[3].trim"); await tap('.bdw-trim b'); z = await pg.evaluate("__t.C.ch[3].trim||0"); check('397 trim: ▶ three times and ◀ once is +2, and a tap on the number is 0', [a, z] == [2, 0], [a, z])
    q = await spot('.lx-lb'); await finger('touchStart', *q); await pg.wait_for_timeout(700); await finger('touchEnd'); await pg.wait_for_timeout(200); a = await pg.evaluate("[__t.rt.t[4],__t.rt.t[5]]"); check('397 lights: a hold lights them all', a[0] > 0 and a[1] > 0, a)
    check('397 widgets: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_side(b):
    """The phone sideways, board being edited: the settings of a Double joystick, ready layouts, own layouts, the picture behind, export and import, and the list of models in the bar."""
    ctx, pg, finger = await opened(b, 873, 393, link=False, board=[{'k': 'd', 'c': 0, 'd': 1, 'e': 2, 'f': 3, 'w': 1}, {'k': 'e', 'w': 1}]); await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.wait_for_timeout(700)
    await press397(pg, finger, '#dbMore'); await press397(pg, finger, '#dbEdit', wait=900); q = await pg.evaluate("(()=>{var r=document.querySelectorAll('#boardGrid>.bdw')[0].getBoundingClientRect();return [r.left+r.width/2,r.top+12]})()"); await finger('touchStart', *q); await finger('touchEnd'); await pg.wait_for_timeout(600)
    ok = await press397(pg, finger, '[aria-label="Joystick settings"]', wait=600); r = await pg.evaluate("(()=>{var x=document.querySelector('#jcDlg .win-x').getBoundingClientRect();return [...document.querySelectorAll('#jcDlg button:not(.win-x),#jcDlg input')].filter(e=>{var r=e.getBoundingClientRect();return r.width&&r.left<x.right-1&&r.right>x.left+1&&r.top<x.bottom-1&&r.bottom>x.top+1}).length})()"); check('397 sideways: the × of Joystick settings lies over no other button', ok and r == 0, [ok, r])
    for i in range(3): await press397(pg, finger, '#jcDlg [data-for=jcDz]:last-child,#jcDlg .jc-row button:last-of-type', wait=90)
    await press397(pg, finger, '#jcAx button:nth-child(2)'); J = "JSON.stringify((__t.C.board.find(x=>x.k==='d')||{}).jc||null)"; a = await pg.evaluate(J); s = await pg.evaluate("(()=>{var r=document.getElementById('jcSn').getBoundingClientRect();return [r.left,r.top+r.height/2,r.width]})()"); await finger('touchStart', s[0] + s[2] * .66, s[1]); await finger('touchMove', s[0] + s[2] * .5, s[1]); await finger('touchMove', s[0] + s[2] * .3, s[1]); await finger('touchEnd'); await pg.wait_for_timeout(200)
    m = await pg.evaluate(J); await press397(pg, finger, '#jcReset'); z = await pg.evaluate(J); check('397 sideways: dead zone, axis lock and sensitivity are kept, and Reset takes them back', a != 'null' and '"ax"' in a and m != a and z == 'null', [a, m, z]); await press397(pg, finger, '#jcDlg .win-x'); check('397 sideways: × closes it', await pg.evaluate("document.getElementById('jcDlg').hidden"))
    await press397(pg, finger, '#dbTpl', wait=500); await pg.fill('#dtplName', 'My digger'); ok = await press397(pg, finger, '#dtplSave', wait=500); n = await pg.evaluate("(__t.store.prefs.tpls||[]).map(t=>t.name).join()"); check('397 sideways: an own layout is saved by name', ok and n == 'My digger', [ok, n])
    await pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.hidden||e.click())"); await press397(pg, finger, '#dashTpl [data-tpl]', wait=600); k1 = await pg.evaluate("__t.C.board.map(x=>x.k).join()"); await press397(pg, finger, '#dbTpl', wait=500); await press397(pg, finger, '#dtplMine [data-my]', wait=600); k2 = await pg.evaluate("__t.C.board.map(x=>x.k).join()"); check('397 sideways: a ready layout changes the board, the own one brings it back', k1 != k2 and sorted(k2.split(',')) == ['d', 'e'], [k1, k2])
    await press397(pg, finger, '#dbTpl', wait=500); ok = [await press397(pg, finger, '#wallFit'), await press397(pg, finger, '#wallClr')]; check('397 sideways: Stretch and Remove of the picture behind can be pressed', all(ok), ok)
    await press397(pg, finger, '#lxExp', wait=500); t = await pg.evaluate("document.getElementById('lxText').value"); ok = await press397(pg, finger, '#lxCopy'); check('397 sideways: Export shows the board as text, with Copy', ok and '"k"' in t, [ok, t[:80]]); await press397(pg, finger, '#lxDlg .win-x')
    await press397(pg, finger, '#dbTpl', wait=500); await press397(pg, finger, '#lxImp', wait=500); await pg.fill('#lxText', 'nonsense'); await press397(pg, finger, '#lxImport', wait=500); k = await pg.evaluate("__t.C.board.map(x=>x.k).join()"); check('397 sideways: text that is no layout changes nothing', k == k2, [k, k2]); await pg.fill('#lxText', t); await press397(pg, finger, '#lxImport', wait=600); k = await pg.evaluate("[__t.C.board.map(x=>x.k).join(),document.getElementById('lxDlg').hidden]"); check('397 sideways: Import reads what Export wrote', k == [k2, True], k)
    await press397(pg, finger, '#dbTpl', wait=500); await press397(pg, finger, '#dtplMine [data-del]', wait=250); await press397(pg, finger, '#dtplMine [data-del]', wait=400); n = await pg.evaluate("(__t.store.prefs.tpls||[]).length"); check('397 sideways: an own layout goes at the second tap', n == 0, n); await press397(pg, finger, '#dashTpl .win-x'); await press397(pg, finger, '#dbEdit', wait=600)
    if not await pg.evaluate("document.documentElement.classList.contains('v2-dbopen')"): await press397(pg, finger, '#dbMore')
    ok = await press397(pg, finger, '#dbModel'); await pg.select_option('#dbModel', index=1); await pg.wait_for_timeout(500); r = await pg.evaluate("__t.store.active"); check('397 sideways: the list in the bar changes the model', ok and r == 'm2', [ok, r]); check('397 sideways: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_setup(b):
    """Stop on the card of a paused replay, tilt Expo, the two keys of an empty board, Connect on the page of limits, and the list of models in the cab's own menu."""
    ctx, pg, finger = await opened(b, 360, 805); await pg.evaluate("mk6Go('m-tilt')"); await pg.wait_for_timeout(500)
    if await pg.evaluate("document.getElementById('tlOpt').hidden"): await pg.evaluate("document.getElementById('tlOn').click()"); await pg.wait_for_timeout(200)
    q = await pg.evaluate("(()=>{var e=document.getElementById('tlEx');e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return [r.left,r.top+r.height/2,r.width]})()"); await finger('touchStart', q[0] + 14, q[1]); await finger('touchMove', q[0] + q[2] * .4, q[1]); await finger('touchMove', q[0] + q[2] * .7, q[1]); await finger('touchEnd'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[__t.C.tilt.ex,document.getElementById('tlExO').textContent]"); check('397 tilt: Expo follows the finger and shows its number', r[0] > 20 and r[1] == '%d%%' % r[0], [q, r]); await pg.evaluate("document.getElementById('tlOn').click()")
    await pg.evaluate("__t.C.rec=[{id:'r1',name:'Lap',at:1766800000000,btn:true,pts:[[0].concat(Array(18).fill(0)),[1500,50].concat(Array(17).fill(0)),[30000].concat(Array(18).fill(0))]}];__t.save();__t.switchProfile('m1')"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('d-rec');document.getElementById('playBtn').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.getElementById('playBtn').click()"); await pg.wait_for_timeout(200); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(500); r = await pg.evaluate("!!(__t.S.play&&__t.S.play.paused)"); ok = await press397(pg, finger, '#dPause .dp-x'); z = await pg.evaluate("[!__t.S.play,document.getElementById('dPause').hidden]"); check('397 a paused replay: Stop on its card ends it', r and ok and z == [True, True], [r, ok, z]); check('397 setup: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    for w, to in (('Templates', 'tpl'), ('Add widget', 'edit')):
        ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("__t.C.board=[];__t.save();__t.syncBoard();mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.wait_for_timeout(600); ok = await press397(pg, finger, '#v2BdEmpty button:%s-child' % ('first' if to == 'tpl' else 'last'), wait=700); r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),document.documentElement.classList.contains('eb-on')||document.getElementById('bdEdit').getAttribute('aria-pressed')==='true']"); check('397 an empty board: its key %s leads there' % w, ok and (r[0] == 'tpl' if to == 'tpl' else r[1]), [ok, r]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("__calls.length=0;mk6Go('h-bud')"); await pg.wait_for_timeout(500); ok = await press397(pg, finger, '#tsNoHubGo', wait=600); r = await pg.evaluate("[document.documentElement.getAttribute('data-v'),__calls.filter(c=>/^start/.test(c)).length]"); check('397 limits without a hub: Connect connects', ok and (r[1] > 0 or r[0] != 'h-bud'), [ok, r]); await ctx.close()
    ctx, pg, touch = await opened376(b, 805, 360, link=False); finger = lambda k, x=0, y=0: touch(k, {} if k == 'touchEnd' else {1: (x, y)}, 5)
    ok = await press397(pg, finger, '#dbMore', wait=500); n = await pg.evaluate("document.querySelectorAll('.cab-mm select').length"); ok2 = n and await press397(pg, finger, '.cab-mm select'); n and await pg.select_option('.cab-mm select', index=1); await pg.wait_for_timeout(500); r = await pg.evaluate("__t.store.active"); check('397 cab: the list of models in its menu changes the model', ok and ok2 and r == 'm2', [ok, ok2, r]); check('397 cab: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_hubs(b):
    """What only some hubs show: the Mi test that moved nothing, a LEGO remote found and chosen, the travel of a smart motor typed on its + side, and finding its ends stopped half way."""
    ctx, pg, finger = await opened(b, 360, 805, hubT=(30, 6, 6), link=False); await pg.evaluate("window.MK6Bridge.hubInfo=()=>JSON.stringify([{mi:1,mv:11590,bat:52,chg:0,beat:1,rd:0,test:0,xy:[128,128]}]);window.MK6Bridge.hubTest=h=>{window.__test=1;return true};__t.C.hubA=[{a:'C4:7F:51:00:00:09',n:'Mibot'},null,null];__t.C.mirv=[0,0,0];__t.save();mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(800)
    await pg.evaluate("mk6Go('h-hubs');document.querySelectorAll('details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(1300); ok = await press397(pg, finger, '=Test drive reading', wait=1600); ok2 = await press397(pg, finger, '=Nothing moved', wait=1500); r = await pg.evaluate("[window.__test,!!document.querySelector('.mi-ask'),[...document.querySelectorAll('.toast,#toast')].map(e=>e.textContent).join(' ')]"); check('397 Mi: Nothing moved says what to look at and puts the question away', ok and ok2 and r[0] == 1 and not r[1] and 'charger' in r[2], [ok, ok2, r]); check('397 Mi: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, hubT=(24, 6, 6), link=False); await pg.evaluate("window.__rc=[];window.MK6Bridge.remoteConnect=a=>{__rc.push(a)};window.MK6Bridge.remoteState=()=>'{}';window.MK6Bridge.scanStart=()=>{__rc.push('scan')};window.MK6Bridge.scanStop=()=>{__rc.push('end')};window.MK6Bridge.scanResults=()=>JSON.stringify({list:[{a:'90:84:2B:00:00:07',n:'Handset',r:-50,m:'0397: 00 42'}]});mk6Go('m-pad')"); await pg.wait_for_timeout(3500)
    await press397(pg, finger, '#lgRemBox [data-rm=keys]', wait=300); ok = [await press397(pg, finger, '=Find remote', wait=1300)]; ok.append(await press397(pg, finger, '#lgRemBox li.hub', wait=500)); r = await pg.evaluate("__rc.join()"); ok.append(await press397(pg, finger, '=Disconnect', wait=400)); z = await pg.evaluate("__rc.join()"); check('397 LEGO remote: found, chosen with a tap, and let go again', all(ok) and r == 'scan,end,90:84:2B:00:00:07' and z == r + ',', [ok, r, z]); check('397 remote: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, hubT=(24, 6, 6)); await pg.evaluate("__t.C.pf=['lg_l','lg_l','lg_xl','lg_m'];__t.save();window.__fe=[];window.MK6Bridge.hallPos=function(){};window.MK6Bridge.hallZero=function(){};window.MK6Bridge.hubFindEnds=(h,p)=>{__fe.push([h,p])};mk6Go('m-ch')"); await pg.wait_for_timeout(400); await pg.evaluate("mk6ChOpen(0)"); await pg.wait_for_timeout(400); await pg.evaluate("(()=>{var m=document.querySelector('.hmbox .hm');m.value='1';m.dispatchEvent(new Event('change',{bubbles:true}))})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("['.ha','-90','.hb','90'].forEach((c,i,a)=>{if(i%2) return;var x=document.querySelector('.hmbox '+c);x.value=a[i+1];x.dispatchEvent(new Event('change',{bubbles:true}))})"); await pg.fill('.hmbox .htp', '40'); await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(200); r = await pg.evaluate("[__t.C.ch[0].ha,__t.C.ch[0].hb]"); check('397 smart motor: the travel typed on the + side moves only that end', r == [-90, 40], r)
    s = await pg.evaluate("(()=>{var b=[...document.querySelectorAll('.hmbox button')].filter(b=>/find.*end/i.test(b.textContent)&&b.getClientRects().length)[0];if(!b) return [...document.querySelectorAll('.hmbox button')].map(b=>b.textContent).join('|');b.setAttribute('data-f397','1');return 1})()"); ok = await press397(pg, finger, '[data-f397]', wait=500); ok2 = await press397(pg, finger, '.hfeX', wait=400); r = await pg.evaluate("[JSON.stringify(__fe),__t.C.ch[0].ha,__t.C.ch[0].hb]"); check('397 smart motor: Stop ends the search of its ends and keeps what was set', ok and ok2 and r == ['[[0,0],[0,-1]]', -90, 40], [s, ok, ok2, r]); check('397 smart motor: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_more(b):
    """A new build that is put off, the search in a long list, the time of one turn measured, None in a list of outputs, and the code of the second phone typed."""
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 'sw', 'c': 4, 'a': 0, 'w': 1}, {'k': 'dp', 'c': 0, 'd': 1, 'm': 'car', 'p': 70, 'w': 1}]); await pg.evaluate("onUpdate(JSON.stringify({name:'MK6 Console build 9999',apk:'https://example.com/a.apk',page:'https://example.com/',notes:'New things.'}))"); await pg.wait_for_timeout(500); ok = await press397(pg, finger, '=Later', wait=400); r = await pg.evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent==='Later').length"); check('397 a new build: Later puts it away', ok and r == 0, [ok, r])
    await pg.evaluate("__t.wsEdit(__t.C.board.find(x=>x.k==='sw'))"); await pg.wait_for_timeout(500); ok = await press397(pg, finger, '.swcal .btn', wait=2300); ok2 = await press397(pg, finger, '.swcal .btn', wait=300); r = await pg.evaluate("document.querySelector('.swcal b').textContent"); check('397 swing angle: Start and Done measure one turn', ok and ok2 and re.match(r'1\d\d(\.\d)? °/s', r), [ok, ok2, r]); await pg.evaluate("document.querySelectorAll('.gedit,#gEdit').forEach(e=>e.remove())")
    await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(600); await pg.evaluate("document.querySelectorAll('.bdw-chip')[1].setAttribute('data-c397','1')"); ok = await press397(pg, finger, '[data-c397]', wait=500); await pg.evaluate("(()=>{var t=[...document.querySelectorAll('.chpop button')].filter(b=>/Steer/.test(b.textContent))[0];t&&t.setAttribute('data-r397','1')})()"); await press397(pg, finger, '[data-r397]', wait=300); ok2 = await press397(pg, finger, '=None', wait=400); r = await pg.evaluate("__t.C.board.find(x=>x.k==='dp').d"); check('397 outputs: None takes the steering motor off a D-pad', ok and ok2 and r == -1, [ok, ok2, r]); await pg.keyboard.press('Escape'); check('397 more: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_last(b):
    """The code of the second phone as it is typed, a saved piece of a program held for its menu, and the search in a long list of outputs."""
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("window.__pj=[];window.MK6Bridge.phoneJoin=function(){__pj.push([].join.call(arguments,'/'));return true};window.MK6Bridge.phoneHost=()=>true;window.MK6Bridge.phoneStop=()=>true;__t.p2.open()"); await pg.wait_for_timeout(600); ok = await press397(pg, finger, '=I have a code', wait=400); await pg.fill('.p2-k', ''); await pg.focus('.p2-k'); await pg.keyboard.type('12a34x56789', delay=15); v = await pg.evaluate("document.querySelector('.p2-k').value"); ok2 = await press397(pg, finger, '=Join', wait=400); r = await pg.evaluate("__pj.join()"); check('397 second phone: only six numbers stay, three and three, and Join asks for them', ok and v == '123 456' and ok2 and '123456' in r, [ok, v, ok2, r]); check('397 second phone: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("__t.C.hubs=[0,1,2];__t.save();__t.switchProfile('m1')"); await pg.evaluate("window.__sq=1;__t.C.seq=[{id:'a1',name:'Patrol',loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:[],z:null,mk:[]},pg:{v:1,s:[{x:10,y:10,h:1,s:[{t:'wait',d:1}]}]}}];__t.save();__t.switchProfile('m1');mk6Go('d-seq')"); await pg.wait_for_timeout(400); await pg.evaluate("document.getElementById('seqBlocks').click()"); await pg.wait_for_function("__t.pge()&&__t.pge().ws", timeout=10000); await pg.wait_for_timeout(500)
    await pg.evaluate("__t.pge().ws.getToolbox().selectItemByPosition(7)"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelectorAll('.pc-s button')[1].click()"); await pg.wait_for_timeout(300); await pg.evaluate("__t.pc.save(__t.pge().ws.getAllBlocks(true).find(b=>/wait/.test(b.type)))"); await pg.wait_for_timeout(400); await pg.fill('.pcsh .pgn-t', 'Pause'); await pg.evaluate("document.activeElement.blur()"); ok = await press397(pg, finger, '.pcsh .pgn-ok', wait=600) and await press397(pg, finger, '.pc-c', ms=700, wait=500); m = await pg.evaluate("[...document.querySelectorAll('.pcsh button')].map(b=>b.textContent.trim())"); ok2 = await press397(pg, finger, '=' + next((x for x in m if re.match('Delete|Remove', x)), 'Delete'), wait=400); n = await pg.evaluate("__t.store.prefs.pcs.length"); check('397 a saved piece: a hold opens its menu, and it can be thrown away', ok and ok2 and len(m) >= 2 and n == 0, [ok, m, ok2, n]); check('397 piece: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("mk6Go('m-pad');document.querySelectorAll('details').forEach(d=>d.open=true)"); await pg.wait_for_timeout(500); await pg.evaluate("(()=>{var s=document.getElementById('gpLsA'),b=s.nextElementSibling;b&&b.tagName==='BUTTON'||(b=s.previousElementSibling);b.setAttribute('data-s397','1')})()"); ok = await press397(pg, finger, '[data-s397]', wait=700); q = await pg.evaluate("!!document.querySelector('.pk-q')")
    if q: await pg.focus('.pk-q'); await pg.keyboard.type('winch', delay=15); await pg.wait_for_timeout(200)
    r = await pg.evaluate("[...document.querySelectorAll('.pk-list>*')].filter(e=>e.getClientRects().length).map(e=>e.textContent)"); check('397 a long list: what is typed leaves only the rows that hold it', ok and q and r and all('inch' in x for x in r), [ok, q, r[:5]]); await ctx.close()


async def t_bug397_voice(b):
    """396 and before: "record" said when it can't record just then was answered with "Didn't catch that"; the reason was written over at once."""
    R = "__t.C.rec=[{id:'r1',name:'Lap',at:1766800000000,btn:true,pts:[[0].concat(Array(18).fill(0)),[1500,50].concat(Array(17).fill(0)),[9000].concat(Array(18).fill(0))]}];__t.save();__t.switchProfile('m1')"
    for name, want, steps in (('away from Drive', 'Recording starts from the Drive dashboard.', ["mk6Go('home')"]), ('with E-Stop on', 'Release E-Stop first.', ["mk6Go('drive')", "__t.setEstop(true)"]), ('during a replay', 'Stop the replay first.', [R, "mk6Go('d-rec')", "document.getElementById('playBtn').click()", "mk6Go('drive')"])):
        ctx, pg, finger = await opened(b, 360, 805, link=True)
        for x in steps: await pg.evaluate(x); await pg.wait_for_timeout(350)
        await pg.evaluate("mk6VoiceRun(['record'])"); await pg.wait_for_timeout(250); r = await pg.evaluate("document.getElementById('toast').textContent"); check('397 voice: record %s says why not' % name, want in r and not pg.errors, [r, pg.errors[:2]]); await ctx.close()


async def t_reach_gears(b):
    """The gears of a Gearbox: a gear is added and taken away, its power goes up and down, the window keeps it, also when it is closed by a tap beside it."""
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 'g', 'c': 0, 'w': 1}]); OPEN = "mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();if(!document.querySelector('.bdw.sel'))document.getElementById('bdEdit').click()"
    G = "JSON.stringify([__t.C.board[0].gr,__t.C.board[0].gf])"; await pg.evaluate(OPEN); await pg.wait_for_timeout(500); await press397(pg, finger, '.bdw'); ok = [await press397(pg, finger, '=Settings')]; BX = ".wsov .gbox,#gEdit .gbox"
    n0 = await pg.evaluate("document.querySelectorAll('#gEdit label.grow').length"); ok.append(await press397(pg, finger, '=Add gear')); n1 = await pg.evaluate("document.querySelectorAll('#gEdit label.grow').length"); ok.append(await press397(pg, finger, '=Remove gear')); n2 = await pg.evaluate("document.querySelectorAll('#gEdit label.grow').length")
    check('397 gears: one is added and taken away again', all(ok) and n1 == n0 + 1 and n2 == n0, [ok, n0, n1, n2]); V = "+document.querySelectorAll('#gEdit label.grow input')[1].value"
    a = await pg.evaluate(V); ok = [await press397(pg, finger, '#gEdit label.grow:nth-of-type(2) [aria-label=Increase]')]; u = await pg.evaluate(V); ok.append(await press397(pg, finger, '#gEdit label.grow:nth-of-type(2) [aria-label=Decrease]')); ok.append(await press397(pg, finger, '#gEdit label.grow:nth-of-type(2) [aria-label=Decrease]')); d = await pg.evaluate(V)
    await finger('touchStart', 180, 8); await pg.wait_for_timeout(45); await finger('touchEnd'); await pg.wait_for_timeout(400); r = await pg.evaluate("[!!document.getElementById('gEdit'),(__t.C.board[0].gf||[])[0]]"); check('397 gears: + and - change the power, and a tap beside the window closes it and keeps it', all(ok) and u == a + 5 and d == a - 5 and r == [False, d], [ok, a, u, d, r])
    await press397(pg, finger, '=Settings'); ok = await press397(pg, finger, '=Direction & limit'); r = await pg.evaluate("(document.querySelector('#gEdit h3')||{}).textContent||''"); check('397 gears: Direction & limit opens the other settings', ok and r and r != 'Gear settings', [ok, r]); check('397 gears: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_reach_sim(b):
    """Practice: the little model drives away on its card, and a tap puts it back in the middle."""
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 's', 'c': 0, 'hold': True, 'w': 1}, {'k': 's', 'c': 1, 'hold': True, 'w': 1}]); await pg.evaluate("mk6Go('settings');document.getElementById('dtPrac').click();mk6Go('home');document.getElementById('hubConn').click();mk6Go('drive')"); await pg.wait_for_timeout(600)
    AT = "(()=>{var c=document.getElementById('simCv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,x=0,y=0,n=0;for(var i=0;i<d.length;i+=4)if(d[i]===17&&d[i+1]===17&&d[i+2]===17&&d[i+3]>250){x+=(i/4)%c.width;y+=Math.floor(i/4/c.width);n++}return n?[x/n/c.width,y/n/c.height]:null})()"
    o = await pg.evaluate(AT); await pg.evaluate("document.querySelectorAll('#boardGrid input[type=range]').forEach((r,i)=>{r.value=i?30:60;r.dispatchEvent(new Event('input',{bubbles:true}))})"); await pg.wait_for_timeout(900); await pg.evaluate("document.querySelectorAll('#boardGrid input[type=range]').forEach(r=>{r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}))})"); await pg.wait_for_timeout(900)
    a = await pg.evaluate(AT); ok = await press397(pg, finger, '#simCv', wait=400); z = await pg.evaluate(AT); far = lambda p: abs(p[0] - .5) + abs(p[1] - .6) if p else -1
    check('397 practice: a tap on the card puts the model back in the middle', ok and far(a) > .08 and 0 <= far(z) < .05, [o, a, ok, z]); check('397 practice: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_bug397_more(b):
    """Six faults that the walk found beside the sixteen, and that the owner asked for on Jan 2 ("Ya, guna semua"), each as a finger meets it."""
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 'e', 'w': 1}, {'k': 's', 'c': 0, 'w': 1}]); await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click();document.getElementById('bdEdit').click()"); await pg.wait_for_timeout(700); ok = await press397(pg, finger, '.dw-es', wait=500); r = await pg.evaluate("[__t.S.estop,document.querySelector('.ebar,.msBar,#ebar')?document.querySelector('.ebar,.msBar,#ebar').textContent:'']"); check('397 Edit: a tap on E-Stop picks it and does not set it off', ok and not r[0], [ok, r]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 'e', 'w': 1, 'g': [0, 0, 8, 6]}]); await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(900); r = await pg.evaluate("(()=>{var c=document.querySelector('#bdNoHub .bl-c').getBoundingClientRect(),e=document.getElementById('bdEdit').getBoundingClientRect();return [c.height>0,Math.round(c.bottom),Math.round(e.top)]})()"); check('397 a board with one small widget: the card Connect to drive lies above Edit board, not on it', r[0] and r[1] <= r[2], r); ok = await press397(pg, finger, '#bdEdit', wait=500); check('397 and Edit board can be pressed', ok and await pg.evaluate("document.documentElement.classList.contains('v2-editing')"), ok); await ctx.close()
    for w, h in ((690, 310), (805, 360)):
        ctx, pg, finger = await opened(b, w, h, link=False, board=[{'k': 'j', 'c': 0, 'd': 1, 'w': 1}]); await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.wait_for_timeout(600); await press397(pg, finger, '.bdw-chip', wait=500); r = await pg.evaluate("(()=>{var p=document.querySelector('.chpop');if(!p) return null;var r=p.getBoundingClientRect(),n=p.querySelector('.chp-n');n.scrollIntoView();var q=n.getBoundingClientRect();return [r.top>=0,r.bottom<=innerHeight,q.bottom<=innerHeight]})()"); ok = await press397(pg, finger, '.chp-n', wait=400); check('397 sideways %dx%d: the list of channels stays on the screen, Names can be pressed' % (w, h), r == [True] * 3 and ok, [r, ok]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, hubT=(6, 6, 6)); await pg.evaluate("__t.C.hubs=[0,-1,-1];__t.save();__t.switchProfile('m1')"); await pg.wait_for_timeout(300)
    if not await pg.evaluate("__t.S.connected"): await pg.evaluate("document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(300)
    await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(500); ok = await press397(pg, finger, '.v2-slot .v2-icbtn', wait=300); r = await pg.evaluate("[__t.S.connected,document.getElementById('toast').textContent]"); check('397 a hub added while linked: the app says that the link stopped and how to go on', ok and not r[0] and 'Tap Connect' in r[1], [ok, r]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False, hubT=(6, 6, 6)); bad = []
    for st in ('denied', 'btoff', 'error'):
        await pg.evaluate("s=>{mk6Go('home');onHubState(s)}", st); await pg.wait_for_timeout(500); r = await pg.evaluate("(()=>{var e=document.querySelector('#v2Pill .ptx');return [e.textContent,e.scrollWidth-e.clientWidth]})()"); r[1] > 0 and bad.append(r)
    for w, h in ((413, 924), (393, 873), (360, 805), (320, 690)):
        c3, p3, _ = await opened(b, w, h, link=False, hubT=(6, 6, 6)); await p3.evaluate("__t.C.hubs=[0,1,2];__t.save();__t.switchProfile('m1');mk6Go('drive')"); await p3.wait_for_timeout(500)
        for st in ('Connect', 'Connecting'):
            if st != 'Connect': await p3.evaluate("document.getElementById('hubConn').click()"); await p3.wait_for_timeout(350)
            r = await p3.evaluate("(()=>{var e=document.querySelector('#v2Pill .ptx');return [e.textContent,e.scrollWidth-e.clientWidth]})()"); (r[1] > 0 or not r[0].startswith(st)) and bad.append([w] + r)
        await c3.close()
    check('397 what the status at the top says fits it', not bad, bad); check('397 more: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 'cam', 'w': 2, 'c': 0, 'd': 1}]); await pg.evaluate("mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.wait_for_timeout(700); ok = await press397(pg, finger, '.cam-b[aria-label="Full screen"]', wait=500); a = await pg.evaluate("!!document.querySelector('.cam-fsl')"); await pg.evaluate("mk6Back()"); await pg.wait_for_timeout(300); r = await pg.evaluate("[!!document.querySelector('.cam-fsl'),document.documentElement.getAttribute('data-v')]"); check('397 the camera fills the screen: Back ends that and stays on Drive', ok and a and r == [False, 'drive'], [ok, a, r]); await ctx.close()


async def t_reach_edit(b):
    """Own picture of the LED matrix, the table of a dial's positions, and a picture behind the board that is stretched and taken away."""
    ctx, pg, finger = await opened(b, 360, 805, link=False, board=[{'k': 'lx', 't': 'mx', 'c': 0, 'ic': 1, 'w': 1}, {'k': 'rs', 'sm': 1, 'ns': 4, 'w': 2}]); await pg.evaluate("mk6Go('drive');__t.wsEdit(__t.C.board[0])"); await pg.wait_for_timeout(500); G = "JSON.stringify(__t.C.board[0].px||null)"
    ok = await press397(pg, finger, '.pxed-p button:last-child'); a = await pg.evaluate(G); ok2 = await press397(pg, finger, '.pxed-p button:first-child'); z = await pg.evaluate("[...document.querySelectorAll('.pxed-g .on')].length"); check('397 LED matrix: a ready picture is put in with one tap', ok and ok2 and z > 0, [ok, ok2, a, z]); await pg.evaluate("document.querySelectorAll('#gEdit').forEach(e=>e.remove());__t.wsEdit(__t.C.board[1])"); await pg.wait_for_timeout(500)
    s = "input[aria-label=\"Position 2 channel B\"]"; await pg.evaluate("s=>{var e=document.querySelector(s);e&&e.scrollIntoView({block:'center'})}", s); ok = await press397(pg, finger, s); await pg.fill(s, '140'); await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(300); await pg.evaluate("[...document.querySelectorAll('#gEdit button')].filter(b=>/^(Done|Save)$/.test(b.textContent.trim())).forEach(b=>b.click())"); await pg.wait_for_timeout(300); r = await pg.evaluate("__t.C.board[1].sc[1][1]"); check('397 dial: a position typed stays between −100 and 100', ok and r == 100, [ok, r]); check('397 reach edit: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened(b, 805, 360, link=False); await pg.evaluate("window.onWallpaper&&onWallpaper('l','data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=');mk6Go('drive');var x=document.querySelector('#bdNoHub .bl-x');x&&x.click()"); await pg.wait_for_timeout(600); await press397(pg, finger, '#dbMore'); await press397(pg, finger, '#dbEdit', wait=800); u = await pg.evaluate("(()=>{var g=document.querySelector('.v2-ugrip');return [!!g,g&&g.getClientRects().length]})()"); await press397(pg, finger, '#dbTpl', wait=500)
    t = await pg.evaluate("document.getElementById('wallFit').textContent"); ok = await press397(pg, finger, '#wallFit'); z = await pg.evaluate("document.getElementById('wallFit').textContent"); ok2 = await press397(pg, finger, '#wallClr'); r = await pg.evaluate("document.getElementById('wallFit').disabled"); check('397 sideways: the picture behind is stretched, filled and taken away', ok and t != z and ok2 and r, [u, ok, t, z, ok2, r]); check('397 wallpaper: no page errors', not pg.errors, pg.errors[:3]); await ctx.close()


SAY397 = "window.__said=[(document.getElementById('toast')||{}).textContent||''];new MutationObserver(()=>{var t=document.getElementById('toast');if(t&&t.textContent&&__said[__said.length-1]!==t.textContent)__said.push(t.textContent)}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true})"


async def t_reach_messages(b):
    """What the app says by itself, or to somebody who does a thing that can't be done just then. Each one is brought about and read."""
    LINK = "mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"
    async def says(name, want, *steps, **o):
        init = o.pop('init', ''); ctx, pg, finger = await opened(b, 360, 805, link=o.pop('link', False), **o)
        if init: await ctx.add_init_script(init); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
        await pg.evaluate(SAY397)
        for s in steps: await (pg.wait_for_timeout(s) if isinstance(s, int) else pg.evaluate(s))
        await pg.wait_for_timeout(250); r = await pg.evaluate('__said'); check('397 says: ' + name, any(want in x for x in r) and not pg.errors, [want, r, pg.errors[:2]]); await ctx.close()
    J = [{'k': 'a', 'c': 0, 's': 1, 'w': 1}, {'k': 's', 'c': 0, 'hold': True, 'w': 1}]; PUSH = "var r=document.querySelector('#boardGrid input[type=range]');r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));r.value=60;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))"
    REC = "__t.C.rec=Array.from({length:30},(_,i)=>({id:'r'+i,name:'Lap '+i,at:1766800000000,btn:true,pts:[[0].concat(Array(18).fill(0)),[1500,50].concat(Array(17).fill(0)),[3000].concat(Array(18).fill(0))]}));__t.save();__t.switchProfile('m1')"
    T = [says('auto-stop', 'Auto-stop: channel A', "mk6Go('drive')", 400, PUSH, 1500, link=True, board=J),
         says('no input', 'Stopped: no input for 1 s', "__t.C.safety.idle=1;mk6Go('drive')", 400, PUSH, 1700, link=True, board=J[1:]),
         says('link back', 'Hub reconnected.', "__t.store.prefs.relink=true;onHubState('error')", 3400, "onHubState('ready')", 200, link=True),
         says('link back when the app returns', 'Reconnecting the hub. Motors are at zero.', "__t.store.prefs.relink=true;onAppEvent('resume');onHubState('stopped')", 200, link=True),
         says('connect while editing', 'Finish editing first, then connect the hub.', "mk6Go('drive');document.getElementById('bdEdit').click()", 300, "document.getElementById('hubConn').click()"),
         says('recording list full', 'Not saved: the recording list is full', REC, 300, "mk6Go('drive');document.getElementById('dRec').click()", 900, PUSH, 500, "document.getElementById('dRec').click()", link=True, board=J[1:]),
         says('recording kept when E-Stop ends it', ' is saved.', "mk6Go('drive');document.getElementById('dRec').click()", 900, PUSH, 500, "__t.setEstop(true)", 300, link=True, board=J[1:]),
         says('search for a new build', 'Checking for updates…', "window.MK6Bridge.checkUpdate=()=>{};mk6Go('s-abt')", 200, "document.getElementById('sUpd').click()"),
         says('play time', '2 minutes of play time left.', "__t.store.prefs.playLim=2", 1700, link=True),
         says('smart motor', 'Smart motor found on Hub 1 B', "__t.C.pf=[];window.MK6Bridge.stats=()=>JSON.stringify({mode:'gatt',frames:1,ok:1,smart:[[0,1,0,0]]})", 2500, link=True, hubT=(16, 6, 6)),
         says('backup', 'No backup for 9 days', "localStorage.removeItem('mk6bkNag');__t.store.prefs.lastBackup=Date.now()-9*864e5-1000;mk6BkNag()"),
         says('preview and a hub', 'Hub connected. Preview stopped.', REC, 200, "mk6Go('d-rec');document.getElementById('playBtn').click()", 400, LINK, 400),
         says('the hub is on the other phone', 'The hub is on the other phone. Tap Leave', "__t.gst().on=true;document.getElementById('hubConn').click();__t.gst().on=false"),
         says('E-Stop of the first phone', 'Release E-Stop on the first phone.', "__t.gst().on=true;__t.gst().he=true;__t.setEstop(false);__t.gst().on=false"),
         says('phone battery', 'Phone battery is low (9%)', 1500, init="if(window.MK6Bridge)MK6Bridge.battery=()=>9"),
         says('no bridge: updates', 'Update check works in the Android app.', "MK6Bridge.checkUpdate=null;mk6Go('s-abt')", 200, "document.getElementById('sUpd').click()"),
         says('Bluetooth', 'Bluetooth is on.', "MK6Bridge.btSettings=null;document.getElementById('btBtn').click()"),
         says('same widget twice', 'This channel already has a swing angle widget.', "__t.chSet(__t.C.board[0],'c',1)", board=[{'k': 'sw', 'c': 0, 'a': 0, 'w': 1}, {'k': 'sw', 'c': 1, 'a': 0, 'w': 1}]),
         says('two outputs the same', 'Pick different channels.', "__t.C.board[0].d=-1;__t.chSet(__t.C.board[0],'d',0)", board=[{'k': 'dp', 'c': 0, 'd': 1, 'm': 'car', 'p': 70, 'w': 1}]),
         says('cruise and its button', 'Cruise off: its gamepad button is gone.', "__t.crz().on=true", 900, link=True),
         says('link from last time', 'Reconnecting the hub from last time.', 2500, init="if(!sessionStorage.__l){sessionStorage.__l=1;var q=JSON.parse(localStorage.getItem('mk6v2'));q.prefs.relink=true;q.prefs.linkOn=true;localStorage.setItem('mk6v2',JSON.stringify(q))}"),
         says('the play time is up', 'Play time is up. Motors are slowing down.', "__t.store.prefs.playLim=.02", 3200, link=True),
         says('held controls', 'Every control is back at 0. Output on.', "mk6Go('drive')", 200, PUSH, 200, "document.getElementById('hubConn').click();onHubState('ready')", 600, "document.getElementById('v2Pill').click()", board=J[1:])]
    await asyncio.gather(*T)
    ctx, pg, finger = await opened(b, 360, 805, link=False); await pg.evaluate("for(var i=__t.store.profiles.length;i<30;i++){var q=JSON.parse(JSON.stringify(__t.store.profiles[1]));q.id='x'+i;__t.store.profiles.push(q)}__t.save();mk6Go('models')"); await pg.wait_for_timeout(700); await pg.evaluate(SAY397)
    q = await pg.evaluate("(()=>{var t=document.elementFromPoint(innerWidth/2,300);return [innerWidth/2,300,t.className]})()"); await finger('touchStart', *q[:2]); await pg.wait_for_timeout(800); await finger('touchEnd'); await pg.wait_for_timeout(400); ok = await press397(pg, finger, '=Duplicate', wait=400); r = await pg.evaluate('__said'); check('397 says: model list full', ok and 'Model list is full.' in r, [q, ok, r]); await ctx.close()


async def opened395(b, w, h, n=6, prefs=None, pic=0, link=False, act=1):
    ctx, pg, finger = await opened(b, w, h, link=link)
    await pg.evaluate("""([n,prefs,act])=>{var s=__t.store,c=JSON.stringify(s.profiles[0].cfg),N=['MkV Control+','Excavator / crane','Xiaomi Hub','Mouldking 6.0','Excavator V1 (2)','MK Control+ (2)'];
      s.profiles=Array.from({length:n},(_,i)=>({id:'m'+(i+1),name:(N[i%6]+(i>5?' '+(i+1):'')),cfg:JSON.parse(c)}));if(n>1) s.profiles[1].cfg.fav=false;Object.assign(s.prefs,prefs||{});__t.switchProfile('m'+act)}""", [n, prefs or {}, act])
    if pic: await pg.evaluate("()=>{__t.store.profiles.forEach((p,i)=>{p.cfg.photo=" + PIC395 % (pic, 'i*37%360') + "})}")
    await pg.evaluate("localStorage.setItem('mk6hint_mhold','1');mk6Go('home');mk6Go('models')"); await pg.wait_for_timeout(1000); return ctx, pg, finger


async def swipe395(pg, finger, x0, y0, x1, y1, ms=200, hold=0):
    await finger('touchStart', x0, y0)
    for i in range(1, 11): await pg.wait_for_timeout(ms / 10); await finger('touchMove', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10)
    if hold: await pg.wait_for_timeout(hold)
    await finger('touchEnd')


class Phone395:
    """the same browser with the pixels of Azim's OPPO (360 px wide = 1240 real ones); opened() itself draws only 2 x"""
    def __init__(self, b): self.b = b
    async def new_context(self, **k): k['device_scale_factor'] = 3.44; return await self.b.new_context(**k)


NOISE395 = "(()=>{var c=document.createElement('canvas');c.width=c.height=1080;var g=c.getContext('2d'),s=i*7919+1,r=()=>(s=s*16807%2147483647)/2147483647;for(var k=0;k<3000;k++){g.fillStyle='hsl('+(i*37+k*5)%360+',60%,'+(20+k%60)+'%)';g.fillRect(r()*1080,r()*1080,50,50)}return c.toDataURL('image/jpeg',.85)})()"


async def photos395(b, anim='on'):
    """20 models as on his phone, each with a photo of 1080 px as the app saves it; waits until the page is at rest"""
    ctx, pg, finger = await opened395(Phone395(b), 360, 805, n=20, act=4, prefs={'anim': anim}); await pg.evaluate("()=>{__t.store.profiles.forEach((p,i)=>{p.cfg.photo=" + NOISE395 + "});mk6Go('home');mk6Go('models')}"); await pg.wait_for_timeout(4500); return ctx, pg, finger


async def t_bug395_frame(b):
    """395 on his phone: a card stood there without the upper part of its frame. The phone had no graphics memory left for all the layers of the cards, so pieces of them
    were not drawn. The same page is drawn with much and with little of that memory (72 MB); both pictures have to be the same, at rest and under the finger."""
    import io
    from PIL import Image, ImageChops
    exe = os.environ.get('MK6_CHROME'); pic = {}
    for mb in (1024, 72):
        q = await b.browser_type.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox', '--disable-lcd-text', '--force-gpu-mem-available-mb=%d' % mb]); pic[mb] = []
        ctx, pg, finger = await photos395(q)
        for k in range(3):
            await finger('touchStart', 300, 400)
            for i in range(1, 9): await finger('touchMove', 300 - i * 20, 400); await pg.wait_for_timeout(30)
            await pg.wait_for_timeout(500); pic[mb].append([await pg.evaluate("document.getElementById('mList').scrollLeft"), await pg.screenshot()]); await finger('touchEnd'); await pg.wait_for_timeout(1100); pic[mb].append([await pg.evaluate("document.getElementById('mList').scrollLeft"), await pg.screenshot()])
        check('395 frame: no errors with %d MB' % mb, not pg.errors, pg.errors[:3]); await q.close()
    for k, (a, c) in enumerate(zip(pic[1024], pic[72])):
        d = ImageChops.difference(Image.open(io.BytesIO(a[1])).convert('L'), Image.open(io.BytesIO(c[1])).convert('L')).crop((0, 420, 1238, 2050)); n = sum(d.histogram()[40:])
        check('395 swipe %d, %s: every piece of every card is drawn with little graphics memory too' % (k // 2 + 1, 'at rest' if k % 2 else 'under the finger'), abs(a[0] - c[0]) < 1 and n < 1500, [a[0], c[0], n])


async def t_bug395_smooth(b):
    """395 on his phone: swiping was not smooth, above all on cards with a photo. Counted instead of timed, because this computer has no graphics chip: how much has to be
    kept and put on the screen for each picture, and what is drawn again while the finger moves."""
    ctx, pg, finger = await photos395(b); cdp = await ctx.new_cdp_session(pg); L = []
    cdp.on('LayerTree.layerTreeDidChange', lambda e: e.get('layers') and L.append(e['layers']));
    px = await pg.evaluate("[...document.querySelectorAll('.cf-s')].filter(e=>e.firstChild.style.visibility!=='hidden').map(e=>e.querySelector('.v2-mph')).filter(Boolean).map(e=>e.naturalWidth/(e.clientWidth*devicePixelRatio))")
    check('395 photos: the cards show a copy in their own size, not the 1080 px original', px and max(px) <= 1.2 and min(px) >= .95, px)
    await cdp.send('LayerTree.enable'); await finger('touchStart', 320, 400); most = 0; lay = 0
    # only what the graphics chip can move by itself (transform, opacity) may change at every step; anything else makes the phone work the page out again
    await pg.evaluate("()=>{window.__w=0;window.__s=0;var t=s=>(s||'').replace(/(^|;)\\s*(transform|opacity):[^;]*/g,'').replace(/[;\\s]+/g,'');new MutationObserver(m=>m.forEach(x=>{t(x.oldValue)===t(x.target.getAttribute('style'))?__s++:__w++})).observe(document.getElementById('scrModels'),{subtree:true,attributes:true,attributeFilter:['style'],attributeOldValue:true})}")
    for i in range(1, 29):
        await finger('touchMove', 320 - i * 10, 400); await pg.wait_for_timeout(35)
        if L: t = [x for x in L[-1] if x.get('drawsContent') and x['height'] < 600 and x['width'] < 500 and not (x['width'] >= 390)]; most = max(most, sum(x['width'] * x['height'] for x in t) * 3.44 ** 2 * 4 / 1e6); lay = max(lay, len(t))
    n, m = await pg.evaluate('[__w,__s]'); await finger('touchEnd'); print('       395 smooth: %.0f MB of cards, %d layers, %d heavy and %d light changes in 28 steps' % (most, lay, n, m))
    check('395 swipe: the cards take at most 45 MB of graphics memory', 5 < most <= 45, most); check('395 swipe: a card is one layer and its veil', 4 <= lay <= 16, lay); check('395 swipe: the cards are only moved, the page is not worked out again at every step', m > 60 and n <= 40, [n, m])
    check('395 smooth: no errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b396_ring(b):
    """Jan 2, Azim: "Sekarang gelang aktif berwarna merah, tukarkan kepada warna kuning": the model in use, in the carousel and in the grid, every theme, Animations On and Off, menu open or not"""
    import asyncio
    R = "()=>{var c=document.querySelector('#mList .v2on'),o=document.querySelector('#mList .v2-mcard:not(.v2on):not(.v2-madd)'),g=e=>{var s=getComputedStyle(e);return s.backgroundImage.split('padding-box')[0]+s.boxShadow},hue=s=>(s.match(/rgba?\\([^)]+\\)/g)||[]).map(x=>x.match(/[\\d.]+/g).map(Number)).filter(x=>Math.max(x[0],x[1],x[2])-Math.min(x[0],x[1],x[2])>60);var a=hue(g(c));return [a.length,a.filter(x=>!(x[0]>x[1]&&x[1]>x[0]*.6&&x[2]<x[1]*.85)).length,hue(g(o)).length,getComputedStyle(c).borderTopWidth]}"
    async def one(prefs, w, h):
        ctx, pg, finger = await opened395(b, w, h, prefs=prefs, act=3); at = ' (%s)' % json.dumps(prefs); r = await pg.evaluate(R)
        check('396 the ring of the model in use is yellow, no other card has one' + at, r[0] >= 5 and r[1] == 0 and r[2] == 0 and r[3] == '3px', r)
        await pg.evaluate("mk6ModelMenu([...document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)')].findIndex(e=>e.classList.contains('v2on')))"); await pg.wait_for_timeout(300); r = await pg.evaluate(R); check('396 and it stays so while its menu is open' + at, r[0] >= 5 and r[1] == 0 and r[2] == 0, r)
        check('396 ring: no errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    for v in ('c', 'g'): await asyncio.gather(*[one(dict(p, mview=v), 360, 805) for p in ({}, {'ui': 'light'}, {'hc': True}, {'cb': True, 'anim': 'off'})])


async def t_b395_touch(b):
    """A swipe only moves the cards; a tap on a card beside brings it to the front; only a tap on the front card opens its model."""
    for w, h, ui in ((360, 805, 'dark'), (393, 873, 'light'), (310, 690, 'dark')):
        ctx, pg, finger = await opened395(b, w, h, prefs={'ui': ui}); at = ' (%dx%d %s)' % (w, h, ui); y = h // 2; st = lambda: pg.evaluate(CF395)
        r = await st(); check('395 My models opens at the model in use' + at, r['id'] == 'm1' and r['n'] == 7 and r['n2'] == '1 of 6', r)
        await pg.evaluate("__calls.length=0"); await swipe395(pg, finger, w * .8, y, w * .35, y, 300, 90); await pg.wait_for_timeout(1000); s = await st()
        check('395 a slow swipe moves the cards and rests on one' + at, s['front'] > r['front'] and abs(s['at'] - s['front']) < .03, s)
        check('395 a swipe changes no model, opens nothing and does not vibrate' + at, s['act'] == 'm1' and s['v'] == 'models' and not [c for c in await pg.evaluate("__calls") if 'haptic' in c], s)
        await swipe395(pg, finger, w * .25, y, w * .9, y, 60); await pg.wait_for_timeout(1400); q = await st(); check('395 a quick swipe goes back again' + at, q['front'] < s['front'], [s, q])
        await pg.evaluate("document.getElementById('cfRail').value=3;document.getElementById('cfRail').dispatchEvent(new Event('change'))"); await pg.wait_for_timeout(800)
        await tap371(pg, finger, w * .07, y); await pg.wait_for_timeout(900); s = await st(); check('395 a tap on the card beside brings it to the front and opens nothing' + at, s['front'] == 2 and s['v'] == 'models' and s['act'] == 'm1', s)
        y0 = await pg.evaluate("(()=>{document.body.style.minHeight='2400px';return scrollY})()"); await swipe395(pg, finger, w / 2, y, w / 2, y - 150); await pg.wait_for_timeout(700); m = await pg.evaluate("scrollY"); s = await st()
        check('395 a swipe up over the cards scrolls the page, not the cards' + at, m > y0 + 60 and abs(s['at'] - 2) < .03, [m, s]); await pg.evaluate("document.body.style.minHeight='';scrollTo(0,0)"); await pg.wait_for_timeout(200)
        await tap371(pg, finger, w / 2, y); await pg.wait_for_timeout(700); s = await st(); check('395 a tap on the front card opens its model on Drive' + at, s['v'] == 'drive' and s['act'] == 'm2', s)
        await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(700); s = await st(); check('395 back on My models the model in use is in front' + at, s['id'] == 'm2', s); check('395 carousel: no errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    # a hub is on: a swipe must not let go of it
    ctx, pg, finger = await opened395(b, 360, 805, link=True); await pg.evaluate("mk6Go('home');if(!__t.S.connected){document.getElementById('hubConn').click();onHubState('ready')}mk6Go('models')"); await pg.wait_for_timeout(800); await pg.evaluate("__calls.length=0")
    await swipe395(pg, finger, 300, 400, 60, 400, 120); await pg.wait_for_timeout(1200); s = await pg.evaluate(CF395); c = await pg.evaluate("[__t.S.connected,__calls.indexOf('stop')]")
    check('395 hub on: a swipe keeps the model and the hub link', s['act'] == 'm1' and s['front'] > 1 and c == [True, -1], [s, c])
    await tap371(pg, finger, 180, 400); await pg.wait_for_timeout(800); s = await pg.evaluate(CF395); c = await pg.evaluate("__calls.indexOf('stop')"); check('395 hub on: a tap on the front card changes the model and stops the old link first', s['act'] != 'm1' and c >= 0, [s, c]); await ctx.close()


async def t_b395_menu(b):
    """Hold, Pin, Duplicate, Delete and Undo on the cards, with Animations On and Off; the lift of the holding finger presses nothing."""
    for w, h, anim in ((360, 805, 'on'), (310, 690, 'off'), (393, 873, 'on')):
        ctx, pg, finger = await opened395(b, w, h, act=3, prefs={'anim': anim}); at = ' (%dx%d, Animations %s)' % (w, h, anim); y = h // 2; st = lambda: pg.evaluate(CF395); M = "!!document.querySelector('.mm-pop')"
        await finger('touchStart', w / 2, y); await pg.wait_for_timeout(750); o = await pg.evaluate(M); await finger('touchEnd'); await pg.wait_for_timeout(350)
        r = await pg.evaluate("(()=>{var m=document.querySelector('.mm-pop'),c=document.querySelector('.mm-on');if(!m||!c) return null;var a=m.getBoundingClientRect(),b=c.getBoundingClientRect(),t=document.elementFromPoint(b.left+b.width/2,b.top+30);return [a.top-b.top>b.height*.5,a.left>=0&&a.right<=innerWidth&&a.bottom<=innerHeight,!!(t&&t.closest('.mm-on'))]})()")
        check('395 hold opens the menu and it stays when the finger lifts' + at, o and await pg.evaluate(M) and await pg.evaluate("!document.querySelector('.pk-ov')"), r); check('395 the menu hangs under its card, whole on the screen, and the card stands above the dimmed page' + at, r == [True, True, True], r)
        q = await pg.evaluate("(()=>{var r=document.querySelector('.mm-pop [data-a=del]').getBoundingClientRect();return [r.left+40,r.top+r.height/2]})()"); await tap371(pg, finger, *q); await pg.wait_for_timeout(200); await tap371(pg, finger, *q); await pg.wait_for_timeout(60)
        mv = await pg.evaluate("[...document.querySelectorAll('#mList > *')].filter(e=>e.getAnimations().length).length"); await pg.wait_for_timeout(900); s = await st()
        check('395 Delete by finger: the card goes, the next one takes its place, still in front' + at, s['n'] == 6 and s['id'] == 'm4' and abs(s['at'] - s['front']) < .03 and (mv > 0) == (anim == 'on'), [s, mv])
        q = await pg.evaluate("(()=>{var r=document.querySelector('.undo-t .btn').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await tap371(pg, finger, *q); await pg.wait_for_timeout(500); s = await st(); check('395 Undo brings the model back to the front' + at, s['n'] == 7 and s['id'] == 'm3', s)
        await pg.evaluate("mk6ModelMenu(4);document.querySelector('.mm-pop [data-a=pin]').click()"); await pg.wait_for_timeout(300); s = await st(); check('395 Pin: the model stays in front, now first in the list' + at, s['id'] == 'm5' and s['front'] == 1, s)
        await pg.evaluate("mk6ModelMenu(0);document.querySelector('.mm-pop [data-a=dup]').click()"); await pg.wait_for_timeout(300); s = await st(); check('395 Duplicate: one more card' + at, s['n'] == 8, s)
        # the last one goes: the one before it comes to the front
        await pg.evaluate("(()=>{var n=document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)').length;mk6ModelMenu(n-1);var d=document.querySelector('.mm-pop [data-a=del]');d.click();d.click()})()"); await pg.wait_for_timeout(900); s = await st(); check('395 the last model deleted: the one before it is in front' + at, s['n'] == 7 and s['front'] == 6 and abs(s['at'] - 6) < .03, s)
        await finger('touchStart', w * .6, y); await pg.wait_for_timeout(250)
        for i in range(1, 9): await finger('touchMove', w * .6 - i * 9, y); await pg.wait_for_timeout(40)
        await pg.wait_for_timeout(350); check('395 a hold that becomes a swipe opens no menu' + at, not await pg.evaluate(M)); await finger('touchEnd'); check('395 menu: no errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b395_list(b):
    """Search, sort, New model, the grid button (kept after a restart), 1 and 30 models, turning the phone."""
    ctx, pg, finger = await opened395(b, 360, 805, act=3); st = lambda: pg.evaluate(CF395); S = "q=>{var e=document.getElementById('mSearch');e.value=q;e.dispatchEvent(new Event('input'))}"
    await pg.evaluate(S, 'mou'); await pg.wait_for_timeout(200); s = await st(); check('395 search: the match is in front', s['n'] == 1 and s['id'] == 'm4', s)
    await pg.evaluate(S, 'zzz'); await pg.wait_for_timeout(200); check('395 search without a match: the message, and no rail', await pg.evaluate("!document.getElementById('mNone').hidden&&document.getElementById('cfBar').hidden"))
    await pg.evaluate(S, ''); await pg.wait_for_timeout(200); s = await st(); check('395 search cleared: all cards, the model in use in front', s['n'] == 7 and s['id'] == 'm3', s)
    await pg.evaluate("document.querySelector('#mSort [data-s=a]').click()"); await pg.wait_for_timeout(300); s = await st(); check('395 A-Z: the first of the new order is in front', s['front'] == 1 and s['id'] == 'm2', s)
    await pg.evaluate("document.querySelector('#mSort [data-s=f]').click()"); await pg.evaluate("document.getElementById('cfPrev').click()"); await pg.wait_for_timeout(800); s = await st(); check('395 left of the first model stands New model', s['front'] == 0 and s['n2'] == 'New' and await pg.evaluate("document.getElementById('cfPrev').disabled"), s)
    await tap371(pg, finger, 180, 400); await pg.wait_for_timeout(500); s = await st(); check('395 a tap on New model opens the templates', s['v'] == 'tpl', s)
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(700); await pg.evaluate("document.getElementById('cfNext').click()"); await pg.wait_for_timeout(700); await pg.set_viewport_size({'width': 805, 'height': 360}); await pg.wait_for_timeout(500); await pg.set_viewport_size({'width': 360, 'height': 805}); await pg.wait_for_timeout(900); s = await st()
    check('395 the phone turned and back: the same card is in front, in its place', s['id'] == 'm4' and abs(s['at'] - s['front']) < .03, s)
    q = await pg.evaluate("(()=>{var r=document.getElementById('cfView').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); await tap371(pg, finger, *q); await pg.wait_for_timeout(400)
    G395 = "[document.getElementById('mList').classList.contains('cf'),document.querySelectorAll('#mList > .v2-mcard').length,document.getElementById('cfBar').hidden,document.querySelector('#mList').lastElementChild.classList.contains('v2-madd')]"
    r = await pg.evaluate(G395); check('395 the button beside the title brings the grid of build 394', r == [False, 7, True, True], r)
    await pg.evaluate("__t.save()"); await pg.reload(); await pg.wait_for_function('window.mk6Ready===true', timeout=15000); await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(900); r = await pg.evaluate(G395); check('395 the grid stays chosen after a restart', r == [False, 7, True, True], r)
    await pg.evaluate("document.querySelectorAll('#mList .v2-mmain')[3].click()"); await pg.wait_for_timeout(400); s = await st(); check('395 grid: a tap on a card opens its model', s['v'] == 'drive' and s['act'] == 'm4', s); check('395 list: no errors', not pg.errors, pg.errors[:3]); await ctx.close()
    ctx, pg, finger = await opened395(b, 360, 805, n=1); s = await pg.evaluate(CF395); check('395 one model: it stands in front of New model', s['n'] == 2 and s['front'] == 1 and s['n2'] == '1 of 1', s); await ctx.close()
    ctx, pg, finger = await opened395(b, 360, 805, n=30, pic=360, act=2); s = await pg.evaluate(CF395); q = await pg.evaluate("(()=>{var r=document.getElementById('cfRail').getBoundingClientRect();return [r.left,r.width,r.top+r.height/2]})()")
    check('395 30 models with photos: only the cards near the front are drawn', s['n'] == 31 and await pg.evaluate("[...document.querySelectorAll('.cf-c')].filter(e=>e.style.visibility!=='hidden').length") <= 7, s)
    await swipe395(pg, finger, q[0] + 9 + (q[1] - 18) * 2 / 30, q[2], q[0] + q[1] * .7, q[2], 500, 80); await pg.wait_for_timeout(900); s = await pg.evaluate(CF395); check('395 30 models: one drag on the rail reaches the twenties and rests on a card', s['front'] >= 17 and abs(s['at'] - s['front']) < .03 and s['act'] == 'm2', s); check('395 30 models: no errors', not pg.errors, pg.errors[:3]); await ctx.close()


async def t_b395_fit(b):
    """Names, buttons and cards fit at every width, theme and Text size; the buttons take a finger of 48 px; TalkBack gets names."""
    import asyncio
    async def one(w, h, prefs, z, wide):
        ctx, pg, finger = await opened395(b, w, h, prefs=prefs, act=2); at = ' (%dx%d %s, Text size x%s%s)' % (w, h, json.dumps(prefs), z, ', wide letters' if wide else '')
        if wide: await pg.add_style_tag(content='#scrModels *{letter-spacing:.3px}')
        if z != 1: await pg.evaluate("z=>{[...document.querySelectorAll('#scrModels *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]).forEach(x=>x[0].style.setProperty('font-size',x[1]*z+'px','important'));dispatchEvent(new Event('resize'))}", z)
        await pg.wait_for_timeout(300)
        r = await pg.evaluate("""()=>{var o=[],W=innerWidth,f=document.querySelector('.cf-on .v2-mcard'),b=f.getBoundingClientRect(),l=document.getElementById('mList').getBoundingClientRect();
          if(document.documentElement.scrollWidth>W) o.push('page wider than the screen');if(Math.abs(b.left+b.width/2-W/2)>1) o.push('front card off the middle '+b.left);if(b.bottom+10>l.bottom||b.top<l.top+10) o.push('front card cut '+[b.top,b.bottom,l.top,l.bottom]);
          f.querySelectorAll('b,small,.v2-mst').forEach(e=>{var r=e.getBoundingClientRect();if(r.right>b.right-3||r.left<b.left||r.bottom>b.bottom) o.push('text out of the card: '+e.textContent)});
          ['cfPrev','cfNext','cfView'].forEach(i=>{var e=document.getElementById(i),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;[[0,0],[-22,0],[22,0],[0,-22],[0,22]].forEach(d=>{var X=Math.max(1,Math.min(W-2,x+d[0])),t=document.elementFromPoint(X,y+d[1]);if(y+d[1]<innerHeight-90&&t&&t.closest('button')!==e) o.push(i+' misses a finger at '+d+': '+(t.id||t.className))})});
          var t=document.querySelector('.cf-head .v2-big').getBoundingClientRect(),v=document.getElementById('cfView').getBoundingClientRect(),q=document.querySelector('#scrModels .v2-search').getBoundingClientRect();if(t.right>v.left) o.push('title under the button');if(v.bottom>q.top+1) o.push('the button covers the search box '+[v.bottom,q.top]);if(v.top<document.querySelector('header,.bar').getBoundingClientRect().bottom-1) o.push('the button is under the top bar');
          var n=document.getElementById('cfN');if(n.scrollWidth>n.clientWidth+1||n.getBoundingClientRect().height>34) o.push('count does not fit');return o}""")
        check('395 My models fits' + at, not r, r); check('395 fit: no errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()
    sem = asyncio.Semaphore(3)
    async def go(*a):
        async with sem: await one(*a)
    await asyncio.gather(*[go(*a) for a in ((413, 924, {}, 1, False), (393, 873, {'ui': 'light'}, 1.3, False), (360, 805, {}, .85, False), (360, 805, {'hc': True}, 1.15, False), (320, 690, {'ui': 'light', 'hc': True}, 1, True), (310, 690, {}, 1.3, True), (300, 640, {'cb': True}, 1, True))])
    ctx, pg, finger = await opened395(b, 360, 805); cdp = await ctx.new_cdp_session(pg); ax = await cdp.send('Accessibility.getFullAXTree'); nm = [(n['role'].get('value'), (n.get('name') or {}).get('value', '')) for n in ax['nodes'] if n.get('role') and not n.get('ignored')]
    for role, name in (('button', 'Show models as a grid'), ('button', 'Previous model'), ('button', 'Next model'), ('slider', 'Browse models')): check('395 TalkBack gets the name: ' + name, (role, name) in nm, [x for x in nm if x[0] in ('button', 'slider')][:12])
    check('395 TalkBack: the rail says which model is in front', (await pg.evaluate("document.getElementById('cfRail').getAttribute('aria-valuetext')")) == 'MkV Control+, 1 of 6'); check('395 TalkBack: a double tap names the card itself, so a card beside opens too', await pg.evaluate("(()=>{document.querySelectorAll('#mList .v2-mmain')[2].click();return [document.documentElement.getAttribute('data-v'),__t.store.active]})()") == ['drive', 'm3'])
    await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(700); await pg.focus('#mList .cf-on .v2-mmain'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(700); s = await pg.evaluate(CF395); check('395 keys: an arrow goes to the next card', s['id'] == 'm4', s); await ctx.close()

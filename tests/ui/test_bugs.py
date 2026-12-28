"""Bugs Azim found on his phone, each kept as a test that failed on the build that had it. Never remove one.
The list with builds, causes and tests is release/bugs.json; the publish gate reads it. Newer bugs may also have their test in test_ui.py.
Run:  python tests/ui/gate_ui.py --only t_bug345_scroll"""
import json, os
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
    check('368 My models: with Animations Off the cards keep their silver ring, and the active one its red ring', got['on'][0] == 'on' and got['off'][0] == 'off' and len(got['on'][1]) == 3 and got['on'][1] == got['off'][1], [got['on'][0], got['off'][0], [x[:200] for x in got['off'][1][:2]], [x[:200] for x in got['on'][1][:2]]]); await ctx.close()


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
    FIT = "()=>{var a=document.querySelector('.pge-ws'),v=document.querySelector('.pge .blocklySvg').getBoundingClientRect(),m=__t.pge().ws.getMetrics(),t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),p=innerWidth>innerHeight;return [a.clientWidth-v.width,a.clientHeight-v.height,p?0:v.top+m.viewHeight-t.top].map(x=>Math.round(x))}"
    AT = "()=>{var w=__t.pge().ws;return [Math.round(w.scrollX),Math.round(w.scrollY)]}"
    for w, h, light in ((413, 924, 0), (393, 873, 1), (310, 690, 0), (360, 805, 0), (873, 393, 0), (924, 413, 1)):
        ctx, pg, finger = await opened(b, w, h, link=False); at = ' (%dx%d%s)' % (w, h, ' Light, Animations Off' if light else ''); side = w > h
        await pg.add_style_tag(content='.bars369 .pge{padding-bottom:46px!important}'); await pg.evaluate("document.documentElement.classList.add('bars369')")
        await pg.evaluate(PG, light); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById(innerWidth>innerHeight?'dbBlocks':'seqBlocks').click()"); await pg.wait_for_function("!!__t.pge().ws", timeout=15000); await pg.wait_for_timeout(500)
        n0 = await pg.evaluate(LINES); s0 = await pg.evaluate(AT)
        await pg.evaluate("document.documentElement.classList.remove('bars369')"); await pg.wait_for_timeout(400); f = await pg.evaluate(FIT)
        check('369 Programs: the canvas takes the whole room after the phone hides its bars' + at, all(abs(x) <= 1 for x in f), f)
        # a finger on an empty spot, on the right and in the strip that was dead, moves the canvas; the lines stay away all the time
        x, y = await pg.evaluate("()=>{var t=document.querySelector('.pge .blocklyToolbox').getBoundingClientRect(),a=document.querySelector('.pge-ws').getBoundingClientRect(),y=(innerWidth>innerHeight?a.bottom:t.top)-24;return [a.right-40,y]}")
        await finger('touchStart', x, y); mid = []
        for i in range(1, 13):
            await finger('touchMove', x - i * 5, y - i * 8); await pg.wait_for_timeout(16)
            if i % 4 == 0: mid.append(await pg.evaluate(LINES))
        await finger('touchEnd'); await pg.wait_for_timeout(100); n1 = await pg.evaluate(LINES); s1 = await pg.evaluate(AT); await pg.wait_for_timeout(700); n2 = await pg.evaluate(LINES)
        check('369 Programs: a finger still moves the canvas, sideways and up' + at, s1[0] < s0[0] - 15 and s1[1] < s0[1] - 40, [s0, s1])
        await pg.evaluate("document.querySelectorAll('.pge .blocklyToolboxCategory')[1].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,pointerType:'touch',isPrimary:true}))"); await pg.wait_for_timeout(500); n3 = await pg.evaluate(LINES)
        check('369 Programs: no scroll line on the canvas at rest, while it moves, after it, or with a group open' + at, not any([n0, n1, n2, n3] + mid), [n0, mid, n1, n2, n3])
        await pg.evaluate("document.documentElement.classList.add('bars369')"); await pg.wait_for_timeout(400); f = await pg.evaluate(FIT)
        check('369 Programs: and fits when the bars are back' + at, all(abs(x) <= 1 for x in f), f)
        check('369 Programs: no page errors' + at, not pg.errors, pg.errors[:3]); await ctx.close()

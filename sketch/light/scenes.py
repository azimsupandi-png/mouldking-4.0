"""Pictures and a contrast audit of chosen screens, the app as it is ("now") next to the same app with sketch/light/cerah.css ("cerah").
usage: scenes.py <size> <dark|light> <hub> [names,..]   MODE=pics|same ; same: the two must be pixel-identical (Dark theme, sideways board)
ANIM=on|off, WIDE=1: wider letters.
MODE=spec OLD=<the build before>: the approved sketch (the build before with cerah.css laid over it) next to the real app, which has the colours built in; every
pixel has to be the same. Saves both pictures and audits the real app."""
import re, os, sys, json, asyncio, io
H = os.path.dirname(os.path.abspath(__file__)); UI = os.path.join(H, '..', '..', 'tests', 'ui', 'compare.py')
names = sys.argv[4].split(',') if len(sys.argv) > 4 else None; sys.argv = sys.argv[:4]
src = open(UI, encoding='utf-8').read(); i = src.rindex('asyncio.run(main())'); src = re.sub(r"(?m)^REC = .*$", "REC = [{'id': 'r%d' % k, 'name': n, 'at': 1766800000000, 'btn': k == 1, 'pts': [[0] + [0] * 18, [1500, 50] + [0] * 17, [3000, 50, -40] + [0] * 16, [4000] + [0] * 18]} for k, n in ((1, 'Garden lap'), (2, 'Crane lift'))]", src); i = src.rindex('asyncio.run(main())'); G = {'__file__': UI, '__name__': 'x'}; exec(src[:i], G)
AUD = open(os.path.join(H, 'audit.js'), encoding='utf-8').read(); CSS = ' ' if os.environ.get('NOCSS') else open(os.path.join(H, 'cerah.css'), encoding='utf-8').read()
OUTD = os.environ.get('OUTD', '/tmp/out'); TAG = G['TAG'] + ('-off' if os.environ.get('ANIM') == 'off' else ''); MODE = os.environ.get('MODE', 'pics')
K = "const $=s=>document.querySelector(s),T=e=>{if(typeof e==='string') e=$(e);if(!e) throw new Error('missing');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,composed:true,pointerId:9,pointerType:'touch',isPrimary:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2};['pointerdown','pointerup'].forEach(t=>e.dispatchEvent(new PointerEvent(t,o)));e.click()},B=(t,r)=>[...(r?$(r):document).querySelectorAll('button,summary')].find(b=>b.getClientRects().length&&b.textContent.includes(t)),TO=(s,b)=>$(s).scrollIntoView({block:b||'start'}),UP=n=>document.scrollingElement.scrollTop-=n;"
S = {  # name: (page, [steps])
 'drive': ('drive', []), 'lock': ('drive', ["T('#bdLock')"]), 'voice': ('drive', ["T('#dtVoice')", "TO('#sVoiceL','center')"]), 'tools': ('drive', ["T('#dtPrac')", "TO('#dTools');UP(80)"]),
 'chpop': ('drive', ["T('i.bdw-chip.tap')"]), 'chshare': ('drive', ["T('i.bdw-chip.tap')", "T([...document.querySelectorAll('#chPop .chp-g .btn')][1])"]),
 'names': ('drive', ["T('i.bdw-chip.tap')", "T('.chp-n')"]), 'tpls': ('drive', ["$('#dtplMine').closest('.dtpl').hidden=false"]), 'port': ('h-wire', ["TO('#wrCard');UP(80)", "const q=($('#wrHost').shadowRoot||document).querySelector('.pt[data-p]'),r=q.getBoundingClientRect(),o={bubbles:true,cancelable:true,pointerId:9,clientX:r.left+r.width/2,clientY:r.top+r.height/2};q.dispatchEvent(new PointerEvent('pointerdown',o));window.dispatchEvent(new PointerEvent('pointerup',o))"]), 'edit': ('drive', ["(b=>{if(b.disabled) onHubState('off')})($('#bdEdit'));T('#bdEdit')", "TO('#boardGrid');UP(90)"]), 'add': ('drive', ["(b=>{if(b.disabled) onHubState('off')})($('#bdEdit'));T('#bdEdit')", "TO($('.bd-types')||$('#bdAdd'),'center')"]),
 'estop': ('drive', ["__t.setEstop(true)"]), 'toast': ('drive', ["__t.toast('Hub 1 is connected',9000)"]), 'qs': ('home', ["$('#v2Pill').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientY:20}))"]),
 'nohub': ('home', ["onHubState('off')"]), 'huberr': ('home', ["onHubState('error:1')"]), 'home': ('home', []), 'home2': ('home', ["TO('#nhTabs');UP(330)"]), 'chsheet': ('home', ["T('.nh-chip')"]), 'chtest': ('home', ["T('.nh-chip')", "T(B('Test 1.5','.nh-sheet'))"]),
 'models': ('models', []), 'mmenu': ('models', ["mk6ModelMenu(0)"]), 'recent': ('models', ["T(B('Recent'))"]), 'tpl': ('tpl', ["scrollTo(0,9999)"]), 'medit': ('medit', []), 'medit2': ('medit', ["scrollTo(0,9999)"]), 'share': ('medit', ["T(B('Share as a code'))"]),
 'mch': ('m-ch', ["T(B('Hold'));T(B('Channel settings'))", "TO('.hm-ramp','center')"]), 'mch0': ('m-ch', []), 'hold': ('m-ch', ["[...document.querySelectorAll('article.ch .btn')].filter(b=>b.textContent.trim()==='Hold').slice(0,1).forEach(T)", "scrollTo(0,0)"]), 'sensor': ('m-ch', ["TO('.wr-senv','center')"]), 'ramp': ('m-ch', ["document.querySelectorAll('details').forEach(d=>d.open=true)", "TO('.hm-ramp','start');UP(110)"]),
 'prob': ('h-prob', ["(b=>b&&T(b))(B('Check now'))", "scrollTo(0,0)"]), 'cal': ('h-cal', []), 'calsh': ('h-cal', ["T('#calPick')"]), 'wck': ('h-wck', []), 'wckrun': ('h-wck', ["T('#tsAll')"]), 'wire': ('h-wire', ["TO('#wrCard');UP(80)"]), 'wireall': ('h-wire', ["T(B('All hubs'))", "TO('#wrCard');UP(80)"]),
 'diag': ('h-diag', []), 'diag2': ('h-diag', ["document.querySelectorAll('#dgTools details').forEach(d=>d.open=true)", "TO('#dgTools');UP(80)"]), 'diagl': ('h-diag', ["TO('#dgTools');UP(80)"]), 'bbx': ('h-diag', ["T('#sBb')"]),
 'hubs': ('h-hubs', []), 'hubs2': ('h-hubs', ["document.querySelectorAll('#scrHome details').forEach(d=>d.open=true)", "(e=>e&&TO('#hubC0'))($('#hubC0'));UP(80)"]), 'find': ('h-hubs', ["T(B('Find')||'#hubGo')"]),
 'recmenu': ('d-rec', ["T([...document.querySelectorAll('#recCard button')].find(b=>/more|menu/i.test(b.getAttribute('aria-label')||''))||'#recCard .sq-mo')"]), 'rec': ('d-rec', []), 'rec2': ('d-rec', ["scrollTo(0,9999)"]), 'recplay': ('d-rec', ["T('.rp-main')"]), 'qa': ('d-qa', []), 'seq': ('d-seq', []), 'tilt': ('m-tilt', []), 'tilt2': ('m-tilt', ["scrollTo(0,9999)"]), 'pad': ('m-pad', []), 'pad2': ('m-pad', ["TO('#padCard .gpx-trg','center')"]), 'pad3': ('m-pad', ["document.querySelectorAll('#padCard details').forEach(d=>d.open=true)", "scrollTo(0,9999)"]), 'padpick': ('m-pad', ["T([...document.querySelectorAll('.pk-btn')].find(b=>b.getClientRects().length))"]),
 'settings': ('settings', []), 'disp': ('s-disp', []), 'snd': ('s-snd', []), 'vib': ('s-vib', []), 'bat': ('s-bat', []), 'hubset': ('s-hub', []), 'saf': ('s-saf', []), 'limits': ('safety', []), 'limits2': ('safety', ["T('.lp-c')", "T('#limSaveGo')"]), 'backup': ('backup', []), 'abt': ('s-abt', []), 'new': ('s-abt', ["T('#sNew')"]), 'lic': ('s-abt', ["T('#sLic')"]), 'kid': ('s-saf', ["T('#sKid')"]), 'help': ('h-help', []),
}
for k in 'eq ts gi lp tk s m rs n g lv st dp b l t f i k y w ps j xy cam sw pd wn dm fs hl rk'.split(): S['ws-' + k] = ('drive', ["__t.wsEdit(__t.C.board.find(x=>x.k==='%s')||{k:'%s',c:0,d:1,w:1})" % (k, k), "if(!$('#gEdit')) throw new Error('no window')"])
if MODE == 'same' and G['W'] > G['H']: S = {n: ('drive' if v[0] not in ('d-seq', 'm-tilt') else v[0], v[1]) for n, v in S.items() if n in ('drive', 'lock', 'chpop', 'chshare', 'estop', 'toast', 'qs', 'nohub', 'huberr', 'seq', 'edit') or n.startswith('ws-')}
names = [n for n in S if names is None or n in names or any(x.endswith('*') and n.startswith(x[:-1]) for x in names)]; REP = int(os.environ.get('REP', '1')); names = [n + '~%d' % k if k else n for n in names for k in range(REP)]; bad = {}; diff = []; ok = [0]; miss = []; hits = []; bars = []
async def scene(b, n, t=0):
    v, st = S[n.split('~')[0]]; C = []
    while len(C) < 2:
        try: C.append(await G['opn'](b, G['OLD'] if MODE == 'spec' and not C else G['NEW'], os.environ.get('ANIM', 'on')))
        except Exception as e:
            if 'fast-forward' not in str(e): raise
    P = [c[1] for c in C]
    try:
        await G['start'](P); await P[0 if MODE == 'spec' else 1].add_style_tag(content=CSS)
        if os.environ.get('WIDE'): await G['both'](P, lambda p: p.add_style_tag(content='body *{letter-spacing:.04em!important}'))
        await G['page_to'](P, v)
        for js in st:
            r = await G['step'](P, "()=>{" + K + js + ";return 1}", ms=900)
            if str(r[0]).startswith('ERR'): miss.append([n, r[0][:90]]); break
        if MODE == 'same':
            a, c = [await p.screenshot(type='png') for p in P]; d = (0, None) if a == c else G['spots'](a, c); ok[0] += 1
            hit = await P[1].evaluate("css=>{const st=document.createElement('style');st.textContent=css;st.media='not all';document.head.appendChild(st);let n=0;for(const r of st.sheet.cssRules){try{n+=document.querySelectorAll(r.selectorText.replace(/::?(before|after|placeholder|-webkit-[a-z-]+)/g,'')).length}catch(e){n+=1e6}}st.remove();return [st.sheet?0:css.split('{').length-1,n]}", open(os.path.join(H, 'cerah.css'), encoding='utf-8').read()); hits.append(hit[1]); bars.append(await P[0].evaluate("Math.round(document.querySelector('.bar').getBoundingClientRect().top)"))
            if d[0]: diff.append([n, d]); G['save'].__globals__['OUT'] = OUTD; [open('%s/%s-%s-%d.png' % (OUTD, TAG, n, k), 'wb').write(x) for k, x in enumerate((a, c))]
        elif MODE == 'spec':
            for _ in range(5):
                await G['both'](P, lambda p: p.evaluate('window.mk6NoteFold&&mk6NoteFold()')); a, c = [await p.screenshot(type='png') for p in P]; d = (0, None) if a == c else G['spots'](a, c)
                if d[0] <= 60: break
                await G['both'](P, lambda p: p.clock.run_for(1100))
            ok[0] += 1
            if d[0]: diff.append([n, d])
            bad[n] = {'app': await P[1].evaluate(AUD)}
            for k, x in (('sketch', a), ('app', c)): G['Image'].open(io.BytesIO(x)).convert('RGB').save('%s/%s-%s-%s.jpg' % (OUTD, TAG, n, k), quality=int(os.environ.get('Q', '70')))
        else:
            for p, m in zip(P, ('now', 'cerah')):
                await p.evaluate("document.querySelectorAll('.toast,#toast').forEach(e=>e.style.visibility='visible')")
                a = await p.evaluate(AUD); bad.setdefault(n, {})[m] = a
                if m == 'now' and os.environ.get('NONOW'): continue
                q = int(os.environ.get('Q', '70')); await p.screenshot(path='%s/%s-%s-%s.jpg' % (OUTD, TAG, n, m), type='jpeg', quality=q)
            o = await G['both'](P, lambda p: p.evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&!e.closest('svg')).map(e=>{const r=e.getBoundingClientRect();return (e.id||e.getAttribute('class')||e.tagName).split(' ')[0]+':'+[r.left,r.top,r.width,r.height].map(Math.round).join()})"))
            if o[0] != o[1]: miss.append([n, 'LAYOUT %d ' % len([1 for a, c in zip(*o) if a != c]) + str([x for x in zip(*o) if x[0] != x[1]][:3])])
        if any(p.errs for p in P): miss.append([n, str(P[1].errs)[:200]])
    except Exception as e:
        if t < 3 and 'fast-forward' in str(e): [await c.close() for c, _ in C]; return await scene(b, n, t + 1)
        miss.append([n, str(e)[:200]])
    for c, _ in C: await c.close()
async def main():
    async with G['async_playwright']() as p:
        b = await p.chromium.launch(args=['--disable-lcd-text', '--force-device-scale-factor=1']); sem = asyncio.Semaphore(int(os.environ.get('PAR', '4')))
        async def one(n):
            async with sem: await scene(b, n)
        await asyncio.gather(*[one(n) for n in names]); await b.close()
    json.dump({'bad': bad, 'miss': miss, 'diff': diff}, open('%s/%s-%s.json' % (OUTD, TAG, MODE), 'w')); small = [d for d in diff if d[1][0] <= 60]; print('END', TAG, MODE, 'baseline' if os.environ.get('NOCSS') else 'cerah', len(names), 'screens; compared', ok[0], 'identical', ok[0] - len(diff), 'noise<=60px', len(small), 'REAL', [d for d in diff if d[1][0] > 60], 'CSS-HITS', sum(hits), 'BAR', bars[:12], 'NOTE', [m for m in miss if 'no window' not in m[1]])
asyncio.run(main())

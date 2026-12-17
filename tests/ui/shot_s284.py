"""Sketches in the real app (Playwright, fake Android bridge): 6 suggestions for build 284.
Each picture: the real screen now, and the same screen with the suggested card or row put in.
Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64, math
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
PF = "['','','','','','','','','','','','','','','','','','']"
SEED = ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
        "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[24,6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
        "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:[{k:'hl',w:2}]}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:62,rssi:-60,dev:[46,47,48,0],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[12,-4],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hallConfig=function(){};")
Y, RED, MUT, GRN, AMB = '#ffc400', '#E24B4A', '#8a93a0', '#1D9E75', '#EF9F27'
CSS = ("<style>.mk{display:flex;flex-direction:column;align-items:stretch;justify-content:center;height:236px;padding:2px 6px 6px;gap:6px;font-family:inherit}"
       ".mk svg{width:100%;flex:1;min-height:0;overflow:visible}.mk .row{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}"
       ".mk .chip{white-space:nowrap;overflow:visible;text-overflow:clip;max-width:none;flex:none;font-size:11px;color:#cfd5de;border:1px solid #3a404a;border-radius:999px;padding:3px 9px;background:#1b1e24}"
       ".mk .chip.y{color:#111;background:" + Y + ";border-color:" + Y + ";font-weight:700}.mk .chip.r{color:" + RED + ";border-color:#5a2a2a}.mk .chip.g{color:#7fe0b8;border-color:#1f5a48}"
       ".mk table{width:100%;border-collapse:collapse;font-size:12px;white-space:nowrap;color:#e9edf3}.mk td{padding:5px 4px;border-bottom:1px solid #2b303a}.mk td.m{color:" + MUT + ";font-size:11px}"
       ".mk .st{display:flex;gap:8px;align-items:center;font-size:12px;color:#e9edf3}.mk .st b{width:16px;text-align:center}.mk .st.ok b{color:" + GRN + "}.mk .st.go b{color:" + Y + "}.mk .st.no{color:" + MUT + "}"
       ".mkvib{display:flex;align-items:center;gap:6px;margin-top:4px;padding:4px 9px;border-radius:999px;background:#2b2a1d;border:1px solid " + Y + ";color:#ffd84a;font-size:11px;font-weight:700;white-space:nowrap}"
       ".bdw-h.mkh{font-weight:600}</style>")

def seg_arc(cx, cy, r, a0, a1, n, val, cols, w=9):
    # LED ring segments from angle a0 to a1 (degrees, 0 = up, clockwise); lit up to val (0..1)
    o = ''
    for i in range(n):
        t0 = a0 + (a1 - a0) * (i + .12) / n; t1 = a0 + (a1 - a0) * (i + .88) / n
        p = lambda t: (cx + r * math.sin(math.radians(t)), cy - r * math.cos(math.radians(t)))
        x0, y0 = p(t0); x1, y1 = p(t1); f = (i + .5) / n
        col = cols(f) if f <= val else 'rgba(150,160,175,.32)'
        o += '<path d="M%.1f %.1f A%d %d 0 0 1 %.1f %.1f" stroke="%s" stroke-width="%d" fill="none"/>' % (x0, y0, r, r, x1, y1, col, w)
    return o

def vehicle(x, y, col=Y):
    return ('<g transform="translate(%d %d)">' % (x, y) +
            '<rect x="-60" y="-26" width="120" height="26" rx="13" fill="#2a2e35" stroke="#cfd5de" stroke-width="2"/>'
            '<g fill="#5a6270" stroke="#cfd5de" stroke-width="1.5"><circle cx="-46" cy="-13" r="8"/><circle cx="-20" cy="-11" r="6"/><circle cx="6" cy="-11" r="6"/><circle cx="46" cy="-13" r="8"/></g>'
            '<rect x="-48" y="-58" width="90" height="32" rx="4" fill="' + col + '" stroke="#111" stroke-width="2"/>'
            '<rect x="14" y="-80" width="28" height="24" rx="3" fill="' + col + '" stroke="#111" stroke-width="2"/><rect x="19" y="-75" width="18" height="11" rx="2" fill="#5fb0ee"/></g>')

M1 = (CSS + '<div class="mk"><svg viewBox="0 0 320 200">'
  '<path d="M10 190 L310 126 L310 200 L10 200Z" fill="#3a2715"/><line x1="10" y1="190" x2="310" y2="126" stroke="#7a5430" stroke-width="4"/>'
  '<line x1="40" y1="184" x2="300" y2="184" stroke="#e9edf3" stroke-opacity=".25" stroke-dasharray="3 4"/>'
  '<path d="M90 184 A60 60 0 0 0 88.7 171.6" stroke="' + Y + '" stroke-width="2.5" fill="none" transform="translate(-30 0)"/>'
  '<text x="66" y="176" fill="' + Y + '" font-size="15" font-weight="800">12\u00b0</text>'
  '<g transform="rotate(-12 170 158)">' + vehicle(170, 158) +
  '<g transform="translate(124 145)"><circle r="11" fill="' + GRN + '" stroke="#fff" stroke-width="1.5"/><rect x="-4.5" y="-2" width="9" height="7" rx="1.5" fill="#fff"/><path d="M-3 -2v-3a3 3 0 0 1 6 0v3" stroke="#fff" stroke-width="1.6" fill="none"/></g>'
  '<g transform="translate(216 145)"><circle r="11" fill="' + GRN + '" stroke="#fff" stroke-width="1.5"/><rect x="-4.5" y="-2" width="9" height="7" rx="1.5" fill="#fff"/><path d="M-3 -2v-3a3 3 0 0 1 6 0v3" stroke="#fff" stroke-width="1.6" fill="none"/></g></g>'
  '<g transform="translate(16 14)"><rect width="128" height="30" rx="15" fill="#123a2e" stroke="' + GRN + '"/><circle cx="16" cy="15" r="6" fill="' + GRN + '"/>'
  '<text x="30" y="20" fill="#7fe0b8" font-size="13" font-weight="800">HOLDING</text></g>'
  '<text x="304" y="26" fill="#e9edf3" font-size="12" text-anchor="end">Motors A and B</text><text x="304" y="42" fill="' + MUT + '" font-size="11" text-anchor="end">locked in place</text>'
  '</svg><div class="row"><span class="chip y">Hold on slopes: On</span><span class="chip g">Lets go when you drive</span></div></div>')

def g_cols(f):
    return GRN if f < .5 else (AMB if f < .625 else RED)
M2 = (CSS + '<div class="mk"><svg viewBox="0 0 320 200">'
  '<circle cx="160" cy="118" r="92" fill="#121418" stroke="#3a3f48" stroke-width="2"/>'
  + seg_arc(160, 118, 76, -125, 125, 20, .8, g_cols, 11) +
  '<line x1="160" y1="118" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (160 + 64 * math.sin(math.radians(75)), 118 - 64 * math.cos(math.radians(75)), Y) +
  '<circle cx="160" cy="118" r="9" fill="url(#none)" style="fill:#3a404a" stroke="' + Y + '" stroke-width="2"/>'
  '<g transform="rotate(31.25 160 118)"><path d="M160 30 l-6 -10 h12z" fill="' + RED + '" stroke="#fff" stroke-width="1.5"/></g>'
  '<text x="%.1f" y="%.1f" fill="%s" font-size="11" font-weight="800">2.5 g</text>' % (160 + 100 * math.sin(math.radians(31)) + 8, 118 - 100 * math.cos(math.radians(31)) + 8, RED) +
  '<g font-size="10" fill="' + MUT + '"><text x="78" y="186">0</text><text x="230" y="186">4 g</text></g>'
  '<text x="160" y="160" text-anchor="middle" fill="#e8e8ea" font-size="30" font-weight="800">3.2 g</text>'
  '<g transform="translate(14 8)"><rect width="122" height="26" rx="13" fill="#3a1416" stroke="' + RED + '"/><text x="61" y="17.5" text-anchor="middle" fill="#ff8a88" font-size="12" font-weight="800">BUMP! STOPPED</text></g>'
  '<text x="306" y="22" fill="#e9edf3" font-size="12" text-anchor="end">Bumps today</text><text x="306" y="40" fill="' + Y + '" font-size="16" font-weight="800" text-anchor="end">3</text>'
  '</svg><div class="row"><span class="chip r">Stops above 2.5 g</span><span class="chip y">Tap: drive again</span></div></div>')

def m3():
    pts = []
    for i in range(41):
        v = .45 + .15 * math.sin(i / 3.0) + (1.25 * math.exp(-((i - 28) / 2.2) ** 2))
        pts.append('%.1f,%.1f' % (18 + i * 5.2, 176 - v * 60))
    bars = ''
    for j, (p, a) in enumerate([('A', .9), ('B', 1.6), ('C', .2), ('D', 0)]):
        x = 248 + j * 17; h = a / 2.0 * 110; col = RED if a > 1.5 else (AMB if a > 1.1 else GRN)
        bars += '<rect x="%d" y="66" width="11" height="110" rx="3" fill="rgba(150,160,175,.18)"/>' % x
        bars += '<rect x="%d" y="%.1f" width="11" height="%.1f" rx="3" fill="%s"/>' % (x, 176 - h, h, col)
        bars += '<text x="%.1f" y="192" text-anchor="middle" fill="#cfd5de" font-size="11" font-weight="700">%s</text>' % (x + 5.5, p)
    return (CSS + '<div class="mk"><svg viewBox="0 0 320 200">'
      '<text x="16" y="30" fill="#e8e8ea" font-size="26" font-weight="800">7.4 V</text>'
      '<g transform="translate(100 12)"><rect width="34" height="18" rx="4" fill="none" stroke="#cfd5de" stroke-width="2"/><rect x="34" y="6" width="3" height="6" fill="#cfd5de"/><rect x="3" y="3" width="18" height="12" rx="2" fill="' + GRN + '"/></g>'
      '<text x="142" y="26" fill="' + MUT + '" font-size="11">62%</text>'
      '<text x="16" y="48" fill="' + MUT + '" font-size="11">current, last 20 s</text>'
      '<rect x="16" y="60" width="216" height="118" rx="8" fill="#16191e"/>'
      '<line x1="16" y1="56" x2="232" y2="56" stroke="' + RED + '" stroke-dasharray="4 3" stroke-width="1.2" transform="translate(0 20)"/>'
      '<text x="228" y="72" text-anchor="end" fill="' + RED + '" font-size="10">2 A</text>'
      '<polyline points="' + ' '.join(pts) + '" fill="none" stroke="' + Y + '" stroke-width="2.4" stroke-linejoin="round"/>'
      '<text x="160" y="96" fill="' + Y + '" font-size="12" font-weight="800">1.7 A</text>'
      + bars + '<text x="281" y="56" text-anchor="middle" fill="' + MUT + '" font-size="10">per port</text>'
      '</svg><div class="row"><span class="chip r">Motor B working hard</span><span class="chip y">Total now 1.7 A</span></div></div>')
M3 = m3()

def m4():
    days = [(.4, 'Fri'), (0, 'Sat'), (1.1, 'Sun'), (.7, 'Mon'), (0, 'Tue'), (.9, 'Wed'), (1.2, 'Thu')]
    b = ''
    for i, (d, n) in enumerate(days):
        x = 18 + i * 42; h = d / 1.2 * 52
        b += '<rect x="%d" y="%.1f" width="26" height="%.1f" rx="4" fill="%s"/>' % (x, 64 - h, max(h, 2), Y if i == 6 else '#4a5160')
        b += '<text x="%d" y="78" text-anchor="middle" fill="%s" font-size="10">%s</text>' % (x + 13, '#e9edf3' if i == 6 else MUT, n)
    return (CSS + '<div class="mk" style="justify-content:flex-start"><svg viewBox="0 0 320 84" style="flex:none;height:74px">' + b +
      '<text x="306" y="14" text-anchor="end" fill="' + MUT + '" font-size="10">km per day</text></svg>'
      '<table><tr><td class="m">when</td><td class="m">km</td><td class="m">top</td><td class="m">lean</td></tr>'
      '<tr><td><b>Today 12:30</b></td><td>1.2</td><td>4.1 km/h</td><td>18\u00b0</td></tr>'
      '<tr><td><b>Today 09:10</b></td><td>0.6</td><td>3.4 km/h</td><td>11\u00b0</td></tr>'
      '<tr><td><b>Wed 20:45</b></td><td>0.9</td><td>3.9 km/h</td><td style="color:' + RED + '">36\u00b0 stop</td></tr></table>'
      '<div class="row"><span class="chip y">Week: 4.3 km</span><span class="chip">Tap a trip: graph</span></div></div>')
M4 = m4()

def m5():
    cx, cy, r = 104, 112, 74
    P = lambda t, rr=r: (cx + rr * math.sin(math.radians(t)), cy - rr * math.cos(math.radians(t)))
    def arc(a0, a1, col, w=8, dash=''):
        x0, y0 = P(a0); x1, y1 = P(a1)
        return '<path d="M%.1f %.1f A%d %d 0 %d 1 %.1f %.1f" stroke="%s" stroke-width="%d" fill="none" %s/>' % (x0, y0, r, r, 1 if a1 - a0 > 180 else 0, x1, y1, col, w, dash)
    lx, ly = P(-92, r); rx, ry = P(64, r); sx, sy = P(64, 52)
    return (CSS + '<div class="mk" style="flex-direction:row;align-items:center"><svg viewBox="0 0 208 214" style="width:56%;flex:none;height:100%">'
      '<circle cx="104" cy="112" r="96" fill="#121418" stroke="#3a3f48" stroke-width="2"/>'
      + arc(-135, 135, 'rgba(150,160,175,.32)') + arc(-92, 64, GRN) + arc(64, 88, Y, 8, 'stroke-dasharray="4 4"') +
      '<circle cx="%.1f" cy="%.1f" r="9" fill="%s" stroke="#fff" stroke-width="2"/><path d="M%.1f %.1f l3 3 l6 -6" stroke="#fff" stroke-width="2" fill="none"/>' % (lx, ly, RED, lx - 4.5, ly) +
      '<text x="%.1f" y="%.1f" fill="%s" font-size="12" font-weight="800" text-anchor="end">\u221292\u00b0</text>' % (lx - 12, ly + 4, '#e9edf3') +
      '<circle cx="104" cy="112" r="34" fill="#2a303b" stroke="#0d1015" stroke-width="2"/>'
      '<line x1="104" y1="112" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % (sx, sy, Y) +
      '<circle cx="%.1f" cy="%.1f" r="5" fill="%s"/>' % (rx, ry, Y) +
      '<path d="M%.1f %.1f a14 14 0 0 1 12 8" stroke="%s" stroke-width="2" fill="none" marker-end=""/>' % (rx + 8, ry - 10, Y) +
      '<text x="104" y="118" text-anchor="middle" fill="#e8e8ea" font-size="15" font-weight="800">+64\u00b0</text>'
      '<text x="104" y="200" text-anchor="middle" fill="' + MUT + '" font-size="10">turning slowly to the right</text>'
      '</svg><div style="display:flex;flex-direction:column;gap:9px;flex:1;min-width:0">'
      '<div class="st ok"><b>\u2713</b>Left end found: \u221292\u00b0</div><div class="st go"><b>\u27f3</b>Turning right\u2026</div>'
      '<div class="st no"><b>\u25cb</b>Middle set between them</div>'
      '<div class="row" style="justify-content:flex-start;margin-top:6px"><span class="chip y">Use these</span><span class="chip r">Stop</span></div></div></div>')
M5 = m5()

VIB = ('<div class="mkvib"><svg width="22" height="16" viewBox="0 0 22 16"><rect x="7" y="1" width="8" height="14" rx="2" fill="none" stroke="#ffd84a" stroke-width="1.6"/>'
       '<path d="M4 4v8M1 6v4M18 4v8M21 6v4" stroke="#ffd84a" stroke-width="1.6" stroke-linecap="round"/></svg>Buzz: 8\u00b0 to the stop</div>')

CARD = "document.querySelector('#boardGrid .hlw, #boardGrid .mk').closest('.bdw')"

async def snap(pg, sel, name):
    await pg.evaluate("(" + sel + ").scrollIntoView({block:'center'})"); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(function(){var r=(" + sel + ").getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
    await pg.screenshot(path=os.path.join(OUT, name), clip={'x': r[0] - 6, 'y': r[1] - 6, 'width': r[2] + 12, 'height': r[3] + 12}, animations='disabled')
    print(name, [round(v) for v in r])

async def mock(pg, title, html, name):
    await pg.evaluate("(function(a){var c=" + CARD + ";c.innerHTML='<div class=\"bdw-h mkh\"><span>'+a[0]+'</span></div>'+a[1]})", [title, html])
    await pg.wait_for_timeout(400)
    await snap(pg, CARD, name)

async def tilt(pg, x, y, n=6):
    for k in range(1, n + 1):
        await pg.evaluate("(function(x,y){window.__hi[0].tilt=[x,y]})(%.1f,%.1f)" % (x * k / n, y * k / n)); await pg.wait_for_timeout(240)
    await pg.wait_for_timeout(500)

async def fresh(p):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(g['STUB'] + SEED + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};mk6Go('home');document.getElementById('hubConn').click();onHubState('ready')"); await pg.wait_for_timeout(2600)
    await pg.evaluate("var t=document.getElementById('toast');t&&(t.style.display='none')")
    return b, ctx, pg, errs

async def main():
    async with g['async_playwright']() as p:
        b, ctx, pg, errs = await fresh(p)
        await pg.evaluate("mk6Go('h-hubs')"); await pg.wait_for_timeout(1200)
        await snap(pg, "document.getElementById('lgBox')", 's284-now-lgbox.png')
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1000)
        await tilt(pg, 12, -4)
        await snap(pg, CARD, 's284-now-tilt.png')
        # 6: the real tilt meter near the stop, with the buzz note
        await tilt(pg, 27, 8)
        await pg.evaluate("(function(h){var i=document.querySelector('#boardGrid .hlw .hl-info');i.insertAdjacentHTML('beforeend',h)})", CSS + VIB)
        await snap(pg, CARD, 's284-6-buzz.png')
        for t, h, n in [('Slope hold', M1, 's284-1-slope-hold.png'), ('Bump guard', M2, 's284-2-bump.png'), ('Hub power', M3, 's284-3-power.png'),
                        ('Trips', M4, 's284-4-trips.png'), ('Servo limits \u00b7 Port C', M5, 's284-5-servo-find.png')]:
            await mock(pg, t, h, n)
        print('errors:', errs)
        await ctx.close(); await b.close()
        # the tilt meter near the stop without the buzz note, for "now" of suggestion 6
        b, ctx, pg, errs = await fresh(p)
        await pg.evaluate("mk6Go('drive')"); await pg.wait_for_timeout(1000)
        await tilt(pg, 27, 8)
        await snap(pg, CARD, 's284-now-tilt27.png')
        print('errors:', errs)
        await ctx.close(); await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('s284'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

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
       ".mkvib{display:flex;align-items:center;gap:6px;margin-top:4px;padding:4px 9px;border-radius:999px;background:#2b2a1d;border:1px solid " + Y + ";color:#ffd84a;font-size:11.5px;font-weight:700;white-space:nowrap;box-shadow:0 0 14px rgba(255,196,0,.35)}"
       ".bdw-h.mkh{font-weight:600}</style>")

P = lambda cx, cy, r, t: (cx + r * math.sin(math.radians(t)), cy - r * math.cos(math.radians(t)))

def defs(p):
    # shared look: soft glow, metal bezel, knob, panel
    return ('<defs><filter id="%sg" x="-50%%" y="-50%%" width="200%%" height="200%%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
            '<filter id="%ss" x="-30%%" y="-30%%" width="160%%" height="160%%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".55"/></filter>'
            '<linearGradient id="%sm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset=".4" stop-color="#6b7280"/><stop offset=".7" stop-color="#2b303a"/><stop offset="1" stop-color="#9aa3b0"/></linearGradient>'
            '<radialGradient id="%sk" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#5a6376"/><stop offset=".55" stop-color="#2a303b"/><stop offset="1" stop-color="#14181f"/></radialGradient>'
            '<radialGradient id="%sf" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#20252e"/><stop offset="1" stop-color="#0d1014"/></radialGradient>'
            '<linearGradient id="%sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1f27"/><stop offset="1" stop-color="#10131a"/></linearGradient>'
            '<linearGradient id="%sy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset=".45" stop-color="#ffc400"/><stop offset="1" stop-color="#c98a00"/></linearGradient>'
            % ((p,) * 7))

def leds(cx, cy, r, a0, a1, n, val, cols, w, glow):
    # LED ring segments from a0 to a1 (degrees, 0 = up, clockwise), lit up to val (0..1); lit ones glow
    on = off = ''
    for i in range(n):
        t0 = a0 + (a1 - a0) * (i + .14) / n; t1 = a0 + (a1 - a0) * (i + .86) / n
        x0, y0 = P(cx, cy, r, t0); x1, y1 = P(cx, cy, r, t1); f = (i + .5) / n
        d = '<path d="M%.1f %.1f A%d %d 0 0 1 %.1f %.1f" stroke="%s" stroke-width="%d" fill="none" stroke-linecap="round"/>'
        if f <= val: on += d % (x0, y0, r, r, x1, y1, cols(f), w)
        else: off += d % (x0, y0, r, r, x1, y1, 'rgba(150,160,175,.26)', w)
    return off + '<g filter="url(#%s)">' % glow + on + '</g>'

def bezel(p, cx, cy, r):
    return ('<circle cx="%d" cy="%d" r="%d" fill="url(#%sm)" filter="url(#%ss)"/><circle cx="%d" cy="%d" r="%d" fill="url(#%sf)"/>'
            '<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="#fff" opacity=".05"/>' % (cx, cy, r, p, p, cx, cy, r - 4, p, cx, cy - r * .45, r * .62, r * .3))

def lock(x, y, p):
    return ('<g transform="translate(%.1f %.1f)" filter="url(#%sg)"><circle r="10.5" fill="%s" stroke="#d8fff0" stroke-width="1.4"/>'
            '<rect x="-4.5" y="-1.5" width="9" height="7" rx="1.6" fill="#fff"/><path d="M-2.8 -1.5v-2.6a2.8 2.8 0 0 1 5.6 0v2.6" stroke="#fff" stroke-width="1.6" fill="none"/></g>' % (x, y, p, GRN))

# 1. Slope hold: the model on a 12 degree slope, wheels locked, hold power per motor
def m1():
    p = 's1'
    car = ('<ellipse cx="0" cy="4" rx="70" ry="6" fill="#000" opacity=".45"/>'
           '<rect x="-66" y="-28" width="132" height="30" rx="15" fill="#23272e" stroke="#0b0d10" stroke-width="2"/>'
           '<path d="M-58 -27 h116" stroke="#454c58" stroke-width="3" stroke-dasharray="5 4"/>'
           + ''.join('<circle cx="%d" cy="-13" r="%d" fill="url(#%sk)" stroke="#9aa3b0" stroke-width="1.3"/><circle cx="%d" cy="-13" r="2.5" fill="#9aa3b0"/>' % (x, rr, p, x) for x, rr in [(-50, 10), (-22, 7), (6, 7), (50, 10)]) +
           '<rect x="-52" y="-64" width="96" height="36" rx="6" fill="url(#%sy)" stroke="#5a4200" stroke-width="1.5"/>' % p +
           '<rect x="-46" y="-60" width="84" height="6" rx="3" fill="#fff" opacity=".35"/><path d="M-40 -38 h70" stroke="#5a4200" stroke-width="2" opacity=".5"/>'
           '<rect x="12" y="-90" width="32" height="28" rx="5" fill="url(#%sy)" stroke="#5a4200" stroke-width="1.5"/>' % p +
           '<rect x="17" y="-85" width="22" height="13" rx="3" fill="url(#%sw)"/><path d="M19 -84 l8 0 l-6 10 h-2z" fill="#fff" opacity=".45"/>' % p +
           lock(-50, -13, p) + lock(50, -13, p))
    hold = ''
    for j, (n, v) in enumerate([('A', 4), ('B', 3)]):
        y = 18 + j * 18
        hold += '<text x="216" y="%d" fill="#cfd5de" font-size="11" font-weight="800">%s</text>' % (y + 9, n)
        for k in range(5):
            hold += '<rect x="%d" y="%d" width="13" height="10" rx="2.5" fill="%s" %s/>' % (230 + k * 16, y, GRN if k < v else 'rgba(150,160,175,.26)', 'filter="url(#s1g)"' if k < v else '')
    return (CSS + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) +
      '<linearGradient id="s1a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22344a"/><stop offset="1" stop-color="#121820"/></linearGradient>'
      '<linearGradient id="s1d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a2c"/><stop offset=".25" stop-color="#5a3a1c"/><stop offset="1" stop-color="#24160a"/></linearGradient>'
      '<linearGradient id="s1w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#3d8fd1"/></linearGradient>'
      '<clipPath id="s1c"><rect x="0" y="0" width="320" height="200" rx="14"/></clipPath></defs>'
      '<g clip-path="url(#s1c)"><rect width="320" height="200" fill="url(#s1a)"/>'
      '<g fill="#fff" opacity=".5"><circle cx="40" cy="62" r="1"/><circle cx="120" cy="40" r="1.2"/><circle cx="182" cy="70" r=".9"/><circle cx="292" cy="78" r="1"/></g>'
      '<path d="M0 200 L0 190 L320 122 L320 200Z" fill="url(#s1d)"/><path d="M0 190 L320 122" stroke="#c08a50" stroke-width="3"/>'
      '<path d="M14 192 H300" stroke="#e9edf3" stroke-opacity=".28" stroke-dasharray="3 4"/>'
      '<path d="M68 192 A44 44 0 0 0 67 182.8" stroke="' + Y + '" stroke-width="3" fill="none" transform="translate(-6 0)"/>'
      '<text x="70" y="184" fill="' + Y + '" font-size="15" font-weight="800">12\u00b0</text>'
      '<g transform="rotate(-12.0 176 156) translate(176 156)">' + car + '</g>'
      '<g opacity=".9"><path d="M108 182 l-26 5.5" stroke="' + RED + '" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M80 187.8 l7 -6 l1 8z" fill="' + RED + '"/>'
      '<path d="M96 176 l8 12 M104 176 l-8 12" stroke="#ff8a88" stroke-width="2.6" stroke-linecap="round"/></g></g>'
      '<g transform="translate(12 12)" filter="url(#s1g)"><rect width="104" height="28" rx="14" fill="#0f3328" stroke="' + GRN + '" stroke-width="1.5"/>'
      '<circle cx="15" cy="14" r="5.5" fill="#3ff0b0"/><text x="27" y="19" fill="#9ff3d2" font-size="12.5" font-weight="800">HOLDING</text></g>'
      '<rect x="206" y="10" width="106" height="50" rx="10" fill="#0d1117" fill-opacity=".72" stroke="#2e3542"/>' + hold +
      '<text x="259" y="72" text-anchor="middle" fill="' + MUT + '" font-size="10">hold power</text>'
      '</svg><div class="row"><span class="chip y">Hold on slopes: On</span><span class="chip g">Lets go when you drive</span></div></div>')
M1 = m1()

# 2. Bump guard: g meter with the limit, and the last seconds with the bump spike
def m2():
    p = 's2'; cx, cy, r = 84, 112, 72
    cols = lambda f: GRN if f < .55 else (AMB if f < .63 else RED)
    nx, ny = P(cx, cy, 50, 70); lx, ly = P(cx, cy, 70, 12.5)
    spike = [0.3, .35, .25, .4, .3, .5, .35, .3, .45, .4, 3.2, 1.1, .6, .4, .3, .35]
    pts = ' '.join('%.1f,%.1f' % (178 + i * 8.6, 160 - min(v, 3.4) / 3.4 * 82) for i, v in enumerate(spike))
    ty = 160 - 2.5 / 3.4 * 82
    return (CSS + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) +
      '<linearGradient id="s2a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + Y + '" stop-opacity=".35"/><stop offset="1" stop-color="' + Y + '" stop-opacity="0"/></linearGradient></defs>'
      + bezel(p, cx, cy, r + 10) + leds(cx, cy, r - 6, -125, 125, 22, .8, cols, 9, p + 'g') +
      '<g transform="rotate(12.5 %d %d)"><path d="M%d %d l-6 -11 h12z" fill="%s" stroke="#fff" stroke-width="1.3"/></g>' % (cx, cy, cx, cy - r - 2, RED) +
      '<g filter="url(#s2s)"><path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="%s"/></g>' % (cx - 4 * math.cos(math.radians(70)), cy - 4 * math.sin(math.radians(70)), nx, ny, cx + 4 * math.cos(math.radians(70)), cy + 4 * math.sin(math.radians(70)), Y) +
      '<circle cx="%d" cy="%d" r="13" fill="url(#s2k)" stroke="#0d1015" stroke-width="2"/><circle cx="%d" cy="%d" r="4" fill="%s"/>' % (cx, cy, cx, cy, Y) +
      '<text x="%d" y="%d" text-anchor="middle" fill="#e8e8ea" font-size="24" font-weight="800">3.2<tspan font-size="14" fill="%s"> g</tspan></text>' % (cx, cy + 46, MUT) +
      '<text x="%d" y="%d" text-anchor="middle" fill="%s" font-size="9">limit 2.5 g</text>' % (cx, cy + 60, '#ff8a88') +
      '<rect x="170" y="56" width="146" height="112" rx="10" fill="url(#s2p)" stroke="#2b303a"/>'
      '<g stroke="#2b303a"><path d="M174 87 H312 M174 118 H312 M174 149 H312"/></g>'
      '<path d="M174 %.1f H312" stroke="%s" stroke-width="1.3" stroke-dasharray="4 3"/>' % (ty, RED) +
      '<text x="310" y="%.1f" text-anchor="end" fill="%s" font-size="9">2.5 g</text>' % (ty - 4, RED) +
      '<polygon points="178,160 ' + pts + ' 307,160" fill="url(#s2a)"/>'
      '<polyline points="' + pts + '" fill="none" stroke="' + Y + '" stroke-width="2.2" stroke-linejoin="round" filter="url(#s2g)"/>'
      '<circle cx="264" cy="%.1f" r="5" fill="%s" stroke="#fff" stroke-width="1.5" filter="url(#s2g)"/>' % (160 - 3.2 / 3.4 * 82, RED) +
      '<text x="244" y="182" text-anchor="middle" fill="' + MUT + '" font-size="9.5">last 8 seconds</text>'
      '<g transform="translate(170 12)" filter="url(#s2g)"><rect width="146" height="30" rx="15" fill="#3a1214" stroke="' + RED + '" stroke-width="1.5"/>'
      '<path d="M16 8 l4 7 h-6 l4 7" stroke="#ff8a88" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
      '<text x="30" y="19.5" fill="#ffb1af" font-size="12" font-weight="800">BUMP! ALL STOPPED</text></g>'
      '</svg><div class="row"><span class="chip">Bumps today: 3</span><span class="chip y">Tap: drive again</span></div></div>')
M2 = m2()

# 3. Hub power: battery and voltage, current over time, load per port
def m3():
    p = 's3'; pts = []
    for i in range(46):
        v = .5 + .14 * math.sin(i / 3.0) + (1.2 * math.exp(-((i - 31) / 2.4) ** 2))
        pts.append((14 + i * 4.6, 178 - v * 56))
    line = ' '.join('%.1f,%.1f' % q for q in pts); pk = max(pts, key=lambda q: -q[1])
    bars = ''
    for j, (n, a) in enumerate([('A', .9), ('B', 1.6), ('C', .2), ('D', 0)]):
        x = 240 + j * 19; lit = int(round(a / 2.0 * 8))
        for k in range(8):
            c = (RED if k >= 6 else (AMB if k >= 4 else GRN)) if k < lit else 'rgba(150,160,175,.22)'
            bars += '<rect x="%d" y="%d" width="13" height="10" rx="2.5" fill="%s" %s/>' % (x, 166 - k * 13, c, 'filter="url(#s3g)"' if k < lit else '')
        bars += '<text x="%.1f" y="190" text-anchor="middle" fill="#cfd5de" font-size="11" font-weight="800">%s</text>' % (x + 6.5, n)
    return (CSS + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) +
      '<linearGradient id="s3a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + Y + '" stop-opacity=".45"/><stop offset="1" stop-color="' + Y + '" stop-opacity="0"/></linearGradient>'
      '<linearGradient id="s3b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ff0c4"/><stop offset="1" stop-color="' + GRN + '"/></linearGradient></defs>'
      '<g transform="translate(10 6)" filter="url(#s3s)"><rect width="58" height="30" rx="7" fill="url(#s3k)" stroke="#9aa3b0" stroke-width="1.5"/><rect x="58" y="10" width="5" height="10" rx="1.5" fill="#9aa3b0"/>'
      '<rect x="4" y="4" width="31" height="22" rx="4" fill="url(#s3b)" filter="url(#s3g)"/><rect x="6" y="6" width="27" height="6" rx="3" fill="#fff" opacity=".35"/>'
      '<text x="47" y="20" text-anchor="middle" fill="#e8e8ea" font-size="10" font-weight="800">62%</text></g>'
      '<text x="80" y="30" fill="#e8e8ea" font-size="26" font-weight="800">7.4<tspan font-size="15" fill="' + MUT + '"> V</tspan></text>'
      '<text x="153" y="20" fill="' + MUT + '" font-size="10">current</text><text x="153" y="33" fill="' + Y + '" font-size="13" font-weight="800">1.7 A now</text>'
      '<rect x="8" y="48" width="222" height="136" rx="10" fill="url(#s3p)" stroke="#2b303a"/>'
      '<g stroke="#232933"><path d="M12 80 H226 M12 112 H226 M12 144 H226 M60 52 V180 M110 52 V180 M160 52 V180"/></g>'
      '<path d="M12 66 H226" stroke="' + RED + '" stroke-width="1.3" stroke-dasharray="4 3"/><text x="222" y="62" text-anchor="end" fill="' + RED + '" font-size="9.5">2 A</text>'
      '<polygon points="14,178 ' + line + ' %.1f,178" fill="url(#s3a)"/>' % pts[-1][0] +
      '<polyline points="' + line + '" fill="none" stroke="' + Y + '" stroke-width="2.4" stroke-linejoin="round" filter="url(#s3g)"/>'
      '<circle cx="%.1f" cy="%.1f" r="4.5" fill="#fff" stroke="%s" stroke-width="2" filter="url(#s3g)"/>' % (pk[0], pk[1], Y) +
      '<g transform="translate(%.1f %.1f)"><rect x="-74" y="-12" width="62" height="20" rx="10" fill="#2b2a1d" stroke="%s"/><text x="-43" y="2" text-anchor="middle" fill="#ffd84a" font-size="10.5" font-weight="800">peak 1.7 A</text></g>' % (pk[0], pk[1] + 4, Y) +
      '<text x="18" y="176" fill="' + MUT + '" font-size="9">20 s ago</text><text x="222" y="176" text-anchor="end" fill="' + MUT + '" font-size="9">now</text>'
      + bars + '<text x="275" y="62" text-anchor="middle" fill="' + MUT + '" font-size="10">per port</text>'
      '</svg><div class="row"><span class="chip r">Motor B is working hard</span><span class="chip">Battery lasts about 40 min</span></div></div>')
M3 = m3()

# 4. Trips: this week at a glance, the route of the last trip, the last trips
def m4():
    p = 's4'
    tiles = ''
    for j, (v, u, t) in enumerate([('4.3', 'km', 'this week'), ('4.1', 'km/h', 'top speed'), ('1 h 12', 'min', 'driving')]):
        x = 4 + j * 106
        tiles += ('<rect x="%d" y="2" width="100" height="42" rx="9" fill="url(#s4p)" stroke="%s"/>' % (x, Y if j == 0 else '#2b303a') +
                  '<text x="%d" y="23" fill="%s" font-size="17" font-weight="800">%s<tspan font-size="10" fill="%s"> %s</tspan></text>' % (x + 9, Y if j == 0 else '#e8e8ea', v, MUT, u) +
                  '<text x="%d" y="37" fill="%s" font-size="9.5">%s</text>' % (x + 9, MUT, t))
    route = 'M24 118 C40 88 70 70 96 84 S130 122 150 104 S170 66 196 72'
    days = [(.4, 'F'), (0, 'S'), (1.1, 'S'), (.7, 'M'), (0, 'T'), (.9, 'W'), (1.2, 'T')]
    b = ''
    for i, (d, n) in enumerate(days):
        x = 222 + i * 13.4; h = d / 1.2 * 54
        b += '<rect x="%.1f" y="%.1f" width="9" height="%.1f" rx="3" fill="%s" %s/>' % (x, 120 - h, max(h, 2), 'url(#s4y)' if i == 6 else '#4a5160', 'filter="url(#s4g)"' if i == 6 else '')
        b += '<text x="%.1f" y="132" text-anchor="middle" fill="%s" font-size="8.5">%s</text>' % (x + 4.5, '#e9edf3' if i == 6 else MUT, n)
    rows = ''
    for j, (w, km, top, ln, bad) in enumerate([('Today 12:30', '1.2 km', '4.1 km/h', '18\u00b0', 0), ('Wed 20:45', '0.9 km', '3.9 km/h', '36\u00b0 stop', 1)]):
        y = 144 + j * 28
        rows += ('<rect x="4" y="%d" width="312" height="24" rx="8" fill="url(#s4p)" stroke="#2b303a"/>' % y +
                 '<text x="14" y="%d" fill="#e8e8ea" font-size="11.5" font-weight="800">%s</text>' % (y + 16, w) +
                 '<text x="118" y="%d" fill="#cfd5de" font-size="11">%s</text><text x="178" y="%d" fill="#cfd5de" font-size="11">%s</text>' % (y + 16, km, y + 16, top) +
                 '<text x="306" y="%d" text-anchor="end" fill="%s" font-size="11" font-weight="%s">%s</text>' % (y + 16, RED if bad else '#cfd5de', 800 if bad else 400, ln))
    return (CSS + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) + '</defs>' + tiles +
      '<rect x="4" y="52" width="206" height="84" rx="10" fill="#101820" stroke="#2b303a"/>'
      '<g stroke="#1b2733"><path d="M4 73 H210 M4 94 H210 M4 115 H210 M45 52 V136 M86 52 V136 M127 52 V136 M168 52 V136"/></g>'
      '<path d="' + route + '" stroke="' + Y + '" stroke-opacity=".25" stroke-width="9" fill="none" stroke-linecap="round"/>'
      '<path d="' + route + '" stroke="' + Y + '" stroke-width="3" fill="none" stroke-linecap="round" filter="url(#s4g)"/>'
      '<circle cx="24" cy="118" r="6" fill="' + GRN + '" stroke="#fff" stroke-width="1.5"/>'
      '<g transform="translate(196 72)"><path d="M0 0 V-20" stroke="#e8e8ea" stroke-width="2"/><path d="M0 -20 h12 l-3 5 l3 5 h-12z" fill="' + Y + '"/></g>'
      '<g transform="translate(150 104)" filter="url(#s4g)"><circle r="6" fill="' + RED + '" stroke="#fff" stroke-width="1.5"/></g>'
      '<text x="12" y="66" fill="' + MUT + '" font-size="9">last trip route</text>'
      '<rect x="216" y="52" width="100" height="84" rx="10" fill="url(#s4p)" stroke="#2b303a"/>' + b +
      '<text x="266" y="64" text-anchor="middle" fill="' + MUT + '" font-size="9">km per day</text>' + rows +
      '</svg><div class="row"><span class="chip y">Tap a trip: full graph</span><span class="chip">Red dot: tip-over stop</span></div></div>')
M4 = m4()

# 5. Servo limits found by the hub: the motor turns slowly each way until it stalls
def m5():
    p = 's5'; cx, cy, r = 102, 106, 70
    lx, ly = P(cx, cy, r - 8, -92); sx, sy = P(cx, cy, 30, 64)
    cols = lambda f: GRN
    ring = leds(cx, cy, r - 8, -135, 135, 27, 0, cols, 8, p + 'g')
    lit = ''
    for i in range(27):
        t0 = -135 + 270 * (i + .14) / 27; t1 = -135 + 270 * (i + .86) / 27; tm = (t0 + t1) / 2
        if -92 <= tm <= 64: c = GRN
        elif 64 < tm <= 84: c = Y
        else: continue
        x0, y0 = P(cx, cy, r - 8, t0); x1, y1 = P(cx, cy, r - 8, t1)
        lit += '<path d="M%.1f %.1f A%d %d 0 0 1 %.1f %.1f" stroke="%s" stroke-width="8" fill="none" stroke-linecap="round" %s/>' % (x0, y0, r - 8, r - 8, x1, y1, c, 'opacity=".55"' if c == Y else '')
    steps = [('ok', '\u2713', 'Left end found', '\u221292\u00b0'), ('go', '\u27f3', 'Turning right', '+64\u00b0 so far'), ('no', '3', 'Middle set', 'between the two')]
    st = ''
    for k, ic, t, s in steps:
        col = {'ok': GRN, 'go': Y, 'no': '#4a5160'}[k]
        st += ('<div style="display:flex;gap:8px;align-items:center;padding:5px 8px;border-radius:10px;background:linear-gradient(180deg,#1a1f27,#10131a);border:1px solid %s">' % ('#5a4a12' if k == 'go' else '#2b303a') +
               '<b style="flex:none;width:22px;height:22px;border-radius:50%%;display:grid;place-items:center;font-size:12px;background:%s;color:%s;box-shadow:0 0 8px %s">%s</b>' % (col, '#111' if k != 'no' else '#cfd5de', col if k != 'no' else 'transparent', ic) +
               '<span style="display:flex;flex-direction:column;line-height:1.15"><span style="font-size:12px;font-weight:700;color:%s">%s</span><span style="font-size:11px;color:%s">%s</span></span></div>' % ('#e9edf3' if k != 'no' else MUT, t, Y if k == 'go' else MUT, s))
    return (CSS + '<div class="mk" style="flex-direction:row;align-items:center;gap:8px"><svg viewBox="22 26 160 160" style="width:52%;flex:none;height:100%">' + defs(p) + '</defs>'
      + bezel(p, cx, cy, r + 6) + ring + '<g filter="url(#s5g)">' + lit + '</g>' +
      '<g filter="url(#s5g)"><circle cx="%.1f" cy="%.1f" r="7.5" fill="%s" stroke="#fff" stroke-width="1.6"/></g><path d="M%.1f %.1f l2.5 2.5 l4.5 -5" stroke="#fff" stroke-width="1.8" fill="none"/>' % (lx, ly, RED, lx - 3.5, ly) +
      '<text x="%.1f" y="%.1f" fill="#e9edf3" font-size="10" font-weight="800" text-anchor="start">\u221292\u00b0</text>' % (lx + 11, ly + 4) +
      '<circle cx="%d" cy="%d" r="34" fill="url(#s5k)" stroke="#0d1015" stroke-width="2" filter="url(#s5s)"/><ellipse cx="%d" cy="%d" rx="20" ry="9" fill="#fff" opacity=".08"/>' % (cx, cy, cx, cy - 16) +
      '<line x1="%d" y1="%d" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="5" stroke-linecap="round" filter="url(#s5g)"/>' % (cx, cy, sx, sy, Y) +
      '<text x="%d" y="%d" text-anchor="middle" fill="#e8e8ea" font-size="13" font-weight="800">+64\u00b0</text>' % (cx, cy + 22) +
      '<text x="%d" y="%d" text-anchor="middle" fill="%s" font-size="9">Port C</text>' % (cx, cy + 56, MUT) +
      '</svg><div style="display:flex;flex-direction:column;gap:6px;flex:1;min-width:0">' + st +
      '<div class="row" style="justify-content:flex-start;margin-top:2px"><span class="chip y">Use these</span><span class="chip r">Stop</span></div></div></div>')
M5 = m5()

VIB = ('<div class="mkvib"><svg width="26" height="18" viewBox="0 0 26 18"><rect x="9" y="1" width="8" height="16" rx="2" fill="none" stroke="#ffd84a" stroke-width="1.6"/>'
       '<path d="M5 4.5v9M1.5 6.5v5M21 4.5v9M24.5 6.5v5" stroke="#ffd84a" stroke-width="1.6" stroke-linecap="round"/></svg>Buzz: 8\u00b0 to the stop</div>')
# amber warning band on the real tilt meter, from 27 to 35 degrees (2.2 px per degree)
BAND = ("(function(){var s=document.querySelector('#boardGrid .hlw svg'),ns='http://www.w3.org/2000/svg',k=s.querySelector('.hl-stop');"
        "var d=document.createElementNS(ns,'path');d.setAttribute('d','M160 31A77 77 0 1 1 159.9 31ZM160 48.6A59.4 59.4 0 1 0 160.1 48.6Z');"
        "d.setAttribute('fill','" + AMB + "');d.setAttribute('fill-opacity','.28');d.setAttribute('fill-rule','evenodd');s.insertBefore(d,k);"
        "})()")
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
        await pg.evaluate(BAND)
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

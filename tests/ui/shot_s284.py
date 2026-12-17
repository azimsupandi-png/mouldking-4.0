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
       ".mkvib{display:flex;align-items:center;gap:4px;margin-top:4px;padding:3px 8px;align-self:flex-start;border-radius:999px;background:#2b2a1d;border:1px solid " + Y + ";color:#ffd84a;font-size:10.5px;font-weight:700;white-space:nowrap;box-shadow:0 0 14px rgba(255,196,0,.35)}"
       ".bdw-h.mkh{font-weight:600}</style>")

P = lambda cx, cy, r, t: (cx + r * math.sin(math.radians(t)), cy - r * math.cos(math.radians(t)))
GR, GR2, AX, TX, CY = '#1f252e', '#2b323d', '#6b7480', '#aab3bf', '#4fc3f7'

def T(x, y, s, sz=9, col=TX, a='start', w=500):
    return '<text x="%.1f" y="%.1f" font-size="%s" fill="%s" text-anchor="%s" font-weight="%d">%s</text>' % (x, y, sz, col, a, w, s)

def box(x, y, w, s, col, sz=7.5, a='start'):
    # label on a dark plate so lines behind it don't cross the text
    bx = x - 2 if a == 'start' else x - w + 2
    return '<rect x="%.1f" y="%.1f" width="%d" height="%.1f" rx="2" fill="#0d1117" stroke="%s" stroke-width=".6"/>' % (bx, y - sz - 1.5, w, sz + 5, col) + T(x, y, s, sz, col, a, 700)

def grid(x, y, w, h, s, big=0):
    o = ''
    for i in range(int(w // s) + 1):
        o += '<path d="M%.1f %.1fV%.1f" stroke="%s" stroke-width=".6"/>' % (x + i * s, y, y + h, GR2 if big and i % big == 0 else GR)
    for j in range(int(h // s) + 1):
        o += '<path d="M%.1f %.1fH%.1f" stroke="%s" stroke-width=".6"/>' % (x, y + j * s, x + w, GR2 if big and j % big == 0 else GR)
    return o

def defs(p):
    d = ('<defs><marker id="{p}a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>'
         '<pattern id="{p}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="AMB" stroke-width="1.4"/></pattern>'
         '<filter id="{p}g" filterUnits="userSpaceOnUse" x="-30" y="-30" width="380" height="260"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
         '<filter id="{p}w" filterUnits="userSpaceOnUse" x="-30" y="-30" width="380" height="260"><feGaussianBlur stdDeviation="4.5"/></filter>'
         '<linearGradient id="{p}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset=".4" stop-color="#6b7280"/><stop offset=".7" stop-color="#2b303a"/><stop offset="1" stop-color="#9aa3b0"/></linearGradient>'
         '<radialGradient id="{p}f" cx=".5" cy=".38" r=".65"><stop offset="0" stop-color="#252c38"/><stop offset=".75" stop-color="#11151c"/><stop offset="1" stop-color="#090b0f"/></radialGradient>'
         '<linearGradient id="{p}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c222c"/><stop offset="1" stop-color="#0e1117"/></linearGradient>'
         '<linearGradient id="{p}y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc400" stop-opacity=".5"/><stop offset="1" stop-color="#ffc400" stop-opacity="0"/></linearGradient>'
         '<linearGradient id="{p}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fc3f7" stop-opacity=".28"/><stop offset="1" stop-color="#4fc3f7" stop-opacity="0"/></linearGradient>'
         '<linearGradient id="{p}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EF9F27" stop-opacity=".55"/><stop offset="1" stop-color="#EF9F27" stop-opacity=".02"/></linearGradient>'
         '<radialGradient id="{p}k" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#5a6376"/><stop offset=".55" stop-color="#2a303b"/><stop offset="1" stop-color="#14181f"/></radialGradient>'
         '<linearGradient id="{p}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset=".45" stop-color="#ffc400"/><stop offset="1" stop-color="#b37d00"/></linearGradient>'
         '<linearGradient id="{p}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2636"/><stop offset="1" stop-color="#0d1117"/></linearGradient>'
         '<linearGradient id="{p}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3f25"/><stop offset="1" stop-color="#1a120a"/></linearGradient>'
         '<linearGradient id="{p}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe7ff" stop-opacity=".85"/><stop offset="1" stop-color="#2d4c66" stop-opacity=".9"/></linearGradient>'
         '</defs>')
    return d.replace('{p}', p).replace('AMB', AMB)

def panel(p, x, y, w, h, rx=4):
    # dark gradient plate behind a plot, with a thin light top edge
    return ('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="%d" fill="url(#%sp)" stroke="#2b323d" stroke-width=".8"/>' % (x, y, w, h, rx, p) +
            '<path d="M%.1f %.1fH%.1f" stroke="#ffffff" stroke-opacity=".08"/>' % (x + rx, y + .6, x + w - rx))

def bezel(p, cx, cy, r):
    # metal ring with a dark radial face, like the app's dials
    return ('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="url(#%sm)"/>' % (cx, cy, r + 3.5, p) +
            '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="url(#%sf)" stroke="#05070a" stroke-width="1"/>' % (cx, cy, r, p))

def knob(p, cx, cy, r=6):
    return ('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="url(#%sk)" stroke="#0d1015" stroke-width="1"/>' % (cx, cy, r, p) +
            '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#ffffff" opacity=".18"/>' % (cx - r * .3, cy - r * .35, r * .35))

def glow(p, inner):
    return '<g filter="url(#%sg)">%s</g>' % (p, inner)

def area(p, pts, base, fid):
    # filled area under a polyline down to a baseline y
    xs = [q.split(',')[0] for q in pts.split()]
    return '<polygon points="%s %s,%.1f %s,%.1f" fill="url(#%s%s)" stroke="none"/>' % (pts, xs[-1], base, xs[0], base, p, fid)

def arrow(p, x0, y0, x1, y1, col, w=1.8, dash=''):
    return '<path d="M%.1f %.1fL%.1f %.1f" stroke="%s" stroke-width="%s" marker-end="url(#%sa)" %s/>' % (x0, y0, x1, y1, col, w, p, dash)

def lead(x0, y0, x1, y1, x2, col=TX):
    # leader line from a point to a label shelf
    return '<path d="M%.1f %.1fL%.1f %.1fH%.1f" stroke="%s" stroke-width=".8" fill="none"/><circle cx="%.1f" cy="%.1f" r="1.6" fill="%s"/>' % (x0, y0, x1, y1, x2, col, x0, y0, col)

def dial(cx, cy, r, a0, a1, v0, v1, major, minor, lab, fmt):
    # instrument scale: angles a0..a1 (0 = up, clockwise) for values v0..v1
    o = '<path d="M%.1f %.1fA%d %d 0 %d 1 %.1f %.1f" stroke="%s" stroke-width="1" fill="none"/>' % (P(cx, cy, r, a0) + (r, r, 1 if a1 - a0 > 180 else 0) + P(cx, cy, r, a1) + (AX,))
    n = int(round((v1 - v0) / minor))
    for i in range(n + 1):
        v = v0 + i * minor; t = a0 + (a1 - a0) * (v - v0) / (v1 - v0); big = abs((v - v0) / major - round((v - v0) / major)) < 1e-6
        x0, y0 = P(cx, cy, r, t); x1, y1 = P(cx, cy, r - (8 if big else 4), t)
        o += '<path d="M%.1f %.1fL%.1f %.1f" stroke="%s" stroke-width="%s"/>' % (x0, y0, x1, y1, '#cfd5de' if big else AX, 1.2 if big else .7)
        if big and lab:
            lx, ly = P(cx, cy, r - 16, t); o += T(lx, ly + 3, fmt(v), 8, TX, 'middle')
    return o

CSS2 = CSS + '<style>.mk svg{font-family:var(--f-mono),ui-monospace,monospace}</style>'

# 1. Slope hold: free-body diagram of the model on the slope, and the hold readout per motor
def m1():
    p = 'e1'; th = 12; c, s = math.cos(math.radians(th)), math.sin(math.radians(th))
    ox, oy = 12, 178; L = 222
    px, py = ox + 120 * c, oy - 120 * s; S = 1.4
    car = ('<ellipse cx="0" cy="-1" rx="40" ry="3" fill="#000" opacity=".45"/>'
           '<rect x="-42" y="-34" width="84" height="25" rx="4" fill="url(#e1b)" stroke="#fff1a8" stroke-width=".7"/>'
           '<path d="M-38 -31H38" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>'
           '<rect x="14" y="-48" width="24" height="14" rx="2.5" fill="url(#e1l)" stroke="#cfd5de" stroke-width=".8"/>'
           '<circle cx="-28" cy="-7" r="7.5" fill="url(#e1k)" stroke="#0d1015"/><circle cx="28" cy="-7" r="7.5" fill="url(#e1k)" stroke="#0d1015"/>'
           '<circle cx="-28" cy="-7" r="3" fill="url(#e1m)"/><circle cx="28" cy="-7" r="3" fill="url(#e1m)"/>'
           )
    gx, gy = px + 21 * S * s, py - 21 * S * c   # centre of mass, 21 units above the slope
    cg = ('<circle cx="%.1f" cy="%.1f" r="4.5" fill="#0d1117" stroke="#e8e8ea"/><path d="M%.1f %.1fh4.5a4.5 4.5 0 0 0 -4.5 -4.5zM%.1f %.1fh-4.5a4.5 4.5 0 0 0 4.5 4.5z" fill="#e8e8ea"/>'
          % (gx, gy, gx, gy, gx, gy))
    rows = ''
    for j, (m, tq, d) in enumerate([('A', '38 %', '0.0'), ('B', '31 %', '0.1')]):
        y = 58 + j * 14
        rows += T(242, y, m, 9, GRN, 'start', 700) + T(282, y, tq, 9, '#e8e8ea', 'end') + T(312, y, d + '\u00b0', 9, '#e8e8ea', 'end')
    return (CSS2 + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) + '<rect x="0" y="0" width="230" height="200" rx="6" fill="url(#e1s)"/><g opacity=".6">' + grid(0, 0, 230, 200, 10, 5) + '</g>' +
      '<path d="M%d %dL%.1f %.1fL%.1f %dZ" fill="url(#e1e)" stroke="none"/>' % (ox, oy, ox + L * c, oy - L * s, ox + L * c, oy) +
      glow(p, '<path d="M%d %dL%.1f %.1f" stroke="#e0a764" stroke-width="1.6"/>' % (ox, oy, ox + L * c, oy - L * s)) +
      '<path d="M%d %dH%d" stroke="%s" stroke-width=".8" stroke-dasharray="4 3"/>' % (ox, oy, ox + 226, AX) +
      glow(p, '<path d="M%d %dA52 52 0 0 0 %.1f %.1f" stroke="%s" stroke-width="1.2" fill="none"/>' % (ox + 52, oy, ox + 52 * c, oy - 52 * s, Y)) +
      T(ox + 57, oy - 3, '\u03b8 = 12.0\u00b0', 9, Y, 'start', 700) +
      '<g transform="translate(%.1f %.1f) rotate(-12) scale(1.4)">' % (px, py) + car + '</g>' + cg +
      glow(p, arrow(p, gx, gy, gx, gy + 48, '#cfd5de', 1.4)) + box(gx + 6, gy + 50, 18, 'mg', '#cfd5de') +
      glow(p, arrow(p, gx, gy, gx - 50 * c, gy + 50 * s, RED, 1.8)) + box(gx - 50 * c - 4, gy + 50 * s - 10, 38, 'mg\u00b7sin\u03b8', RED, 7.5, 'end') +
      glow(p, arrow(p, gx, gy, gx + 50 * c, gy - 50 * s, GRN, 1.8)) + box(gx + 50 * c + 6, gy - 50 * s - 8, 36, 'F hold', GRN) +
      T(6, 12, 'FREE-BODY \u00b7 SLOPE HOLD', 8, AX, 'start', 700) +
      panel(p, 236, 4, 80, 128, 6)
      + T(242, 18, 'STATE', 7.5, AX) + glow(p, T(242, 31, 'HOLDING', 10, GRN, 'start', 800)) +
      '<path d="M240 38H312" stroke="' + GR2 + '"/>' + rows +
      T(242, 46, 'm', 7.5, AX) + T(282, 46, '\u03c4', 7.5, AX, 'end') + T(312, 46, '\u0394\u03c6', 7.5, AX, 'end') +
      '<path d="M240 80H312" stroke="' + GR2 + '"/>' +
      T(242, 93, 'slope', 7.5, AX) + T(312, 93, '12.0\u00b0', 9, Y, 'end', 700) +
      T(242, 108, 'drift', 7.5, AX) + T(312, 108, '0 mm', 9, '#e8e8ea', 'end') +
      T(242, 123, 'release', 7.5, AX) + T(312, 123, '>5 %', 9, '#e8e8ea', 'end') +
      '</svg><div class="row"><span class="chip y">Hold on slopes: On</span><span class="chip g">Lets go when you drive</span></div></div>')
M1 = m1()

# 2. Bump guard: g gauge with scale and trip zone, and a(t) over the last 8 s
def m2():
    p = 'e2'; cx, cy, r = 70, 104, 62
    vt = lambda v: -120 + 240 * v / 4.0
    zone = '<path d="M%.1f %.1fA%d %d 0 0 1 %.1f %.1f" stroke="%s" stroke-width="5" fill="none" opacity=".85"/>' % (P(cx, cy, r + 4, vt(2.5)) + (r + 4, r + 4) + P(cx, cy, r + 4, vt(4)) + (RED,))
    nx, ny = P(cx, cy, r - 12, vt(3.2))
    X0, Y0, W, H = 172, 18, 140, 118
    tx = lambda t: X0 + (t + 8) / 8 * W; ay = lambda a: Y0 + H - a / 4 * H
    sig = [.3, .32, .28, .4, .35, .3, .45, .38, .33, .42, .36, .5, .4, .35, .3, .38, .9, 3.21, 1.4, .6, .45, .4, .35, .38, .32, .36, .3, .33, .35, .31, .3, .34, .32]
    pts = ' '.join('%.1f,%.1f' % (tx(-8 + i * 8 / (len(sig) - 1)), ay(v)) for i, v in enumerate(sig))
    pk = (tx(-8 + 17 * 8 / (len(sig) - 1)), ay(3.21))
    ax = ''
    for t in range(-8, 1, 2): ax += '<path d="M%.1f %dv3" stroke="%s"/>' % (tx(t), Y0 + H, AX) + T(tx(t), Y0 + H + 12, str(t), 7.5, TX, 'middle')
    for a in range(0, 5): ax += '<path d="M%d %.1fh-3" stroke="%s"/>' % (X0, ay(a), AX) + T(X0 - 5, ay(a) + 3, str(a), 7.5, TX, 'end')
    return (CSS2 + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) +
      bezel(p, cx, cy, r + 10) + glow(p, zone) +
      dial(cx, cy, r, -120, 120, 0, 4, 1, .2, True, lambda v: '%d' % v) +
      glow(p, '<path d="M%d %dL%.1f %.1f" stroke="%s" stroke-width="2.2" stroke-linecap="round"/>' % (cx, cy, nx, ny, Y)) + knob(p, cx, cy, 6.5) +
      T(cx, cy + 26, '3.21', 15, '#e8e8ea', 'middle', 800) + T(cx, cy + 37, 'g', 8, AX, 'middle') +
      T(cx, cy - 22, 'a [g]', 7.5, AX, 'middle') +
      T(cx + 52, cy - 68, 'trip 2.50', 7.5, RED, 'start', 700) +
      T(8, 190, 'x 0.42  y 3.14  z 0.88', 8, TX) +
      panel(p, X0, Y0, W, H, 3) + grid(X0, Y0, W, H, H / 8) + '<rect x="%d" y="%d" width="%d" height="%d" fill="none" stroke="%s"/>' % (X0, Y0, W, H, AX) + ax +
      area(p, pts, Y0 + H, 'y') +
      '<path d="M%d %.1fH%d" stroke="%s" stroke-dasharray="4 3"/>' % (X0, ay(2.5), X0 + W, RED) + T(X0 + W - 2, ay(2.5) - 3, 'trip', 7.5, RED, 'end') +
      glow(p, '<polyline points="' + pts + '" fill="none" stroke="' + Y + '" stroke-width="1.6" stroke-linejoin="round"/>') +
      glow(p, '<circle cx="%.1f" cy="%.1f" r="3" fill="#0d1117" stroke="%s" stroke-width="1.6"/>' % (pk[0], pk[1], RED)) +
      lead(pk[0] - 2, pk[1] + 2, pk[0] - 12, ay(1.75), pk[0] - 20, RED) + box(pk[0] - 22, ay(1.75) + 3, 56, 'peak 3.21 g', RED, 7.5, 'end') +
      T(pk[0] - 22, ay(1.75) + 15, 't = \u22123.8 s', 7.5, TX, 'end') +
      T(X0 + W / 2, Y0 + H + 24, 't [s]', 7.5, AX, 'middle') + T(X0, Y0 - 6, 'a [g]', 7.5, AX, 'middle') +
      '<rect x="206" y="166" width="110" height="18" rx="9" fill="#3a1214" stroke="' + RED + '" filter="url(#e2g)"/>' + T(261, 178.5, 'E-STOP \u00b7 BUMP', 8.5, '#ff8a88', 'middle', 800) +
      '</svg><div class="row"><span class="chip">Bumps today: 3</span><span class="chip y">Tap: drive again</span></div></div>')
M2 = m2()

# 3. Hub power: I(t) and U(t) on two axes, and a table per port
def m3():
    p = 'e3'; X0, Y0, W, H = 28, 14, 258, 96
    tx = lambda i: X0 + i / 59 * W; iy = lambda a: Y0 + H - a / 2.5 * H; uy = lambda u: Y0 + H - (u - 6.5) / 1.5 * H
    I = [.62 + .12 * math.sin(i / 3.2) + 1.0 * math.exp(-((i - 41) / 3.0) ** 2) for i in range(60)]
    U = [7.42 - .19 * (a - .6) for a in I]
    pi = max(range(60), key=lambda i: I[i])
    ip = ' '.join('%.1f,%.1f' % (tx(i), iy(a)) for i, a in enumerate(I)); up = ' '.join('%.1f,%.1f' % (tx(i), uy(u)) for i, u in enumerate(U))
    ax = ''
    for k in range(6):
        a = k * .5; ax += '<path d="M%d %.1fh-3" stroke="%s"/>' % (X0, iy(a), AX) + T(X0 - 5, iy(a) + 3, '%.1f' % a, 7, Y, 'end')
    for u in (6.5, 7.0, 7.5, 8.0):
        ax += '<path d="M%d %.1fh3" stroke="%s"/>' % (X0 + W, uy(u), AX) + T(X0 + W + 5, uy(u) + 3, '%.1f' % u, 7, CY)
    for s in range(-20, 1, 5):
        ax += '<path d="M%.1f %dv3" stroke="%s"/>' % (tx((s + 20) / 20 * 59), Y0 + H, AX) + T(tx((s + 20) / 20 * 59), Y0 + H + 11, str(s), 7, TX, 'middle')
    rows = ''
    for j, (pt, a) in enumerate([('A', .90), ('B', 1.62), ('C', .18), ('D', 0)]):
        y = 155 + j * 12; col = RED if a > 1.5 else (AMB if a > 1.1 else GRN)
        rows += (T(8, y, pt, 8.5, '#e8e8ea', 'start', 700) + T(58, y, '%.2f' % a, 8.5, '#e8e8ea', 'end') + T(100, y, '%.1f' % (a * 7.4), 8.5, '#e8e8ea', 'end') +
                 '<rect x="112" y="%d" width="160" height="6" rx="3" fill="#1a1f27" stroke="#2b323d" stroke-width=".6"/><rect x="112" y="%d" width="%.1f" height="6" rx="3" fill="%s" filter="url(#e3g)"/>' % (y - 6, y - 6, max(a / 2.0 * 160, .01), col) +
                 T(312, y, '%d %%' % round(a / 2.0 * 100), 8.5, col, 'end', 700))
    return (CSS2 + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) + panel(p, X0, Y0, W, H, 3) + grid(X0, Y0, W, H, H / 5) +
      '<rect x="%d" y="%d" width="%d" height="%d" fill="none" stroke="%s"/>' % (X0, Y0, W, H, AX) + ax +
      '<path d="M%d %.1fH%d" stroke="%s" stroke-dasharray="4 3"/>' % (X0, iy(2.0), X0 + W, RED) + T(X0 + 4, iy(2.0) - 3, 'I limit 2.0 A', 7, RED) +
      area(p, ip, Y0 + H, 'y') +
      glow(p, '<polyline points="' + up + '" fill="none" stroke="' + CY + '" stroke-width="1.4"/>') +
      glow(p, '<polyline points="' + ip + '" fill="none" stroke="' + Y + '" stroke-width="1.7"/>') +
      lead(tx(pi), iy(I[pi]), tx(pi) - 16, iy(1.45), tx(pi) - 24, Y) + box(tx(pi) - 26, iy(1.45) + 3, 56, 'Imax 1.72 A', Y, 7.5, 'end') +
      lead(tx(pi), uy(U[pi]), tx(pi) + 14, uy(U[pi]) + 14, tx(pi) + 22, CY) + box(tx(pi) + 24, uy(U[pi]) + 17, 56, 'Umin 7.20 V', CY) +
      T(X0, Y0 - 4, 'I [A]', 7.5, Y, 'middle') + T(X0 + W, Y0 - 4, 'U [V]', 7.5, CY, 'middle') + T(X0 + W + 14, Y0 + H + 11, 't [s]', 7, AX, 'start') +
      '<path d="M4 143H316" stroke="' + GR2 + '"/>' +
      T(8, 139, 'port', 7, AX) + T(58, 139, 'I [A]', 7, AX, 'end') + T(100, 139, 'P [W]', 7, AX, 'end') + T(112, 139, 'load vs 2.0 A', 7, AX) + rows +
      '</svg><div class="row"><span class="chip">U 7.40 V \u00b7 62 %</span><span class="chip r">Motor B at 81 %</span></div></div>')
M3 = m3()

# 4. Trips: route plot in metres, summary, and the trip table
def m4():
    p = 'e4'; X0, Y0, W, H = 24, 14, 176, 96
    mx = lambda x: X0 + x / 22 * W; my = lambda y: Y0 + H - y / 12 * H
    route = [(1, 2), (2.5, 5), (4.5, 8), (7, 9.5), (9.5, 9), (11, 6.5), (12.5, 4), (14.5, 3.5), (16.5, 5.5), (18.5, 8.5), (20.5, 10)]
    d = 'M%.1f %.1f' % (mx(route[0][0]), my(route[0][1]))
    for i in range(1, len(route)):
        x0, y0 = route[i - 1]; x1, y1 = route[i]
        d += ' Q%.1f %.1f %.1f %.1f' % (mx(x0 + (x1 - x0) * .5), my(y0 + (y1 - y0) * .9), mx(x1), my(y1))
    ax = ''
    for x in range(0, 23, 4): ax += '<path d="M%.1f %dv3" stroke="%s"/>' % (mx(x), Y0 + H, AX) + T(mx(x), Y0 + H + 10, str(x), 7, TX, 'middle')
    for y in range(0, 13, 4): ax += '<path d="M%d %.1fh-3" stroke="%s"/>' % (X0, my(y), AX) + T(X0 - 5, my(y) + 3, str(y), 7, TX, 'end')
    ex, ey = mx(12.5), my(4)
    stats = [('dist', '24.6 m'), ('v max', '4.1 km/h'), ('v avg', '1.9 km/h'), ('time', '46 s'), ('\u03b8 max', '36\u00b0')]
    st = ''.join(T(210, 24 + k * 17, a, 7.5, AX) + T(316, 24 + k * 17, b, 9, RED if a == '\u03b8 max' else '#e8e8ea', 'end', 700) for k, (a, b) in enumerate(stats))
    rows = T(6, 146, 'start', 7, AX) + T(120, 146, 'd [m]', 7, AX, 'end') + T(190, 146, 'v max [km/h]', 7, AX, 'end') + T(246, 146, '\u03b8 max', 7, AX, 'end') + T(316, 146, 'end', 7, AX, 'end')
    for j, (w, dd, v, t, e, bad) in enumerate([('Thu 12:30', '24.6', '4.1', '36\u00b0', 'E-STOP', 1), ('Thu 09:10', '61.2', '3.4', '11\u00b0', 'user', 0), ('Wed 20:45', '38.0', '3.9', '18\u00b0', 'user', 0)]):
        y = 160 + j * 13
        rows += (T(6, y, w, 8.5, '#e8e8ea', 'start', 700) + T(120, y, dd, 8.5, '#e8e8ea', 'end') + T(190, y, v, 8.5, '#e8e8ea', 'end') +
                 T(246, y, t, 8.5, RED if bad else '#e8e8ea', 'end') + T(316, y, e, 8.5, RED if bad else TX, 'end', 700 if bad else 400))
    return (CSS2 + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) + panel(p, X0, Y0, W, H, 3) + grid(X0, Y0, W, H, W / 22 * 2) +
      '<rect x="%d" y="%d" width="%d" height="%d" fill="none" stroke="%s"/>' % (X0, Y0, W, H, AX) + ax +
      '<path d="' + d + '" fill="none" stroke="' + Y + '" stroke-width="7" stroke-opacity=".35" stroke-linecap="round" filter="url(#e4w)"/>' +
      glow(p, '<path d="' + d + '" fill="none" stroke="' + Y + '" stroke-width="1.8" stroke-linecap="round"/>') +
      glow(p, '<circle cx="%.1f" cy="%.1f" r="3.5" fill="%s" stroke="#0d1117"/>' % (mx(1), my(2), GRN)) + T(mx(1) + 5, my(2) + 3, 'S', 8, GRN, 'start', 700) +
      glow(p, '<circle cx="%.1f" cy="%.1f" r="5" fill="#3a1214"/><path d="M%.1f %.1fl4 -4m-4 0l4 4" stroke="%s" stroke-width="1.8" transform="translate(-2 2)"/>' % (ex, ey, ex, ey, RED)) +
      lead(ex, ey, ex + 10, ey + 14, ex + 52, RED) + T(ex + 12, ey + 11, '\u03b8 36\u00b0 stop', 7.5, RED, 'start', 700) +
      T(X0 + W / 2, Y0 + H + 20, 'x [m]', 7, AX, 'middle') + T(X0 - 2, Y0 - 4, 'y [m]', 7, AX, 'middle') +
      T(X0 + W, Y0 - 4, 'last trip', 7, AX, 'end') + panel(p, 204, 10, 114, 92, 6) + st +
      '<path d="M4 136H316" stroke="' + GR2 + '"/>' + rows +
      '</svg><div class="row"><span class="chip y">Tap a trip: full graph</span><span class="chip">This week: 124 m</span></div></div>')
M4 = m4()

# 5. Servo limits found by the hub: angle scale, limits with leaders, and I(theta) showing the stall
def m5():
    p = 'e5'; cx, cy, r = 80, 104, 66
    o = (bezel(p, cx, cy, r + 10) +
         dial(cx, cy, r, -135, 135, -135, 135, 45, 15, True, lambda v: ('%+d' % v) if v else '0'))
    a0 = P(cx, cy, r - 30, -92); a1 = P(cx, cy, r - 30, 64)
    o += glow(p, '<path d="M%.1f %.1fA%d %d 0 0 1 %.1f %.1f" stroke="%s" stroke-width="3.2" stroke-linecap="round" fill="none"/>' % (a0 + (r - 30, r - 30) + a1 + (GRN,)))
    b1 = P(cx, cy, r - 30, 84)
    o += '<path d="M%.1f %.1fA%d %d 0 0 1 %.1f %.1f" stroke="%s" stroke-width="3" fill="none" stroke-dasharray="3 3"/>' % (a1 + (r - 30, r - 30) + b1 + (Y,))
    lx0, ly0 = P(cx, cy, r, -92); lx1, ly1 = P(cx, cy, r + 10, -92)
    o += glow(p, '<path d="M%.1f %.1fL%.1f %.1f" stroke="%s" stroke-width="2.4"/>' % (P(cx, cy, r + 1, -92) + (lx1, ly1, RED)))
    o += T(*(P(cx, cy, r - 42, -92) + ('L',)), sz=8.5, col=RED, a='middle', w=800).replace('y="%.1f"' % P(cx, cy, r - 42, -92)[1], 'y="%.1f"' % (P(cx, cy, r - 42, -92)[1] + 3))
    sx, sy = P(cx, cy, r - 12, 64)
    o += glow(p, '<path d="M%d %dL%.1f %.1f" stroke="%s" stroke-width="2.2" stroke-linecap="round"/>' % (cx, cy, sx, sy, Y)) + knob(p, cx, cy, 6.5)
    o += T(cx, cy + 26, '+64.0\u00b0', 11, Y, 'middle', 800) + T(cx, cy + 37, '\u03c6 port C', 7, AX, 'middle')
    X0, Y0, W, H = 186, 96, 124, 70
    gx = lambda t: X0 + (t + 135) / 270 * W; gy = lambda a: Y0 + H - a / .6 * H
    cur = []
    for t in range(-92, 65, 4):
        a = .09 + .02 * math.sin(t / 9.0) + (.42 * math.exp(-((t + 92) / 6.0) ** 2))
        cur.append('%.1f,%.1f' % (gx(t), gy(a)))
    ax = ''
    for t in (-135, -90, -45, 0, 45, 90, 135): ax += '<path d="M%.1f %dv3" stroke="%s"/>' % (gx(t), Y0 + H, AX) + (T(gx(t), Y0 + H + 10, str(t), 6.5, TX, 'middle') if t % 90 == 0 or abs(t) == 135 else '')
    for a in (0, .2, .4, .6): ax += '<path d="M%d %.1fh-3" stroke="%s"/>' % (X0, gy(a), AX) + T(X0 - 4, gy(a) + 2.5, '%.1f' % a, 6.5, TX, 'end')
    rows = T(186, 14, 'limit', 7, AX) + T(262, 14, '\u03c6', 7, AX, 'end') + T(314, 14, 'state', 7, AX, 'end')
    for j, (n, v, s_, col) in enumerate([('L', '\u221292.0\u00b0', 'stall', GRN), ('R', '+64.0\u00b0', 'seek \u2192', Y), ('C', '\u2014', 'pending', AX), ('span', '\u2014', '', AX)]):
        y = 28 + j * 13
        rows += T(186, y, n, 8.5, '#e8e8ea', 'start', 700) + T(262, y, v, 8.5, '#e8e8ea' if col != AX else AX, 'end') + T(314, y, s_, 8, col, 'end', 700)
    return (CSS2 + '<div class="mk" style="justify-content:flex-start"><svg viewBox="0 0 320 200">' + defs(p) + o + panel(p, 180, 3, 138, 72, 6) +
      '<path d="M184 18H314" stroke="' + GR2 + '"/>' + rows +
      panel(p, X0, Y0, W, H, 3) + grid(X0, Y0, W, H, H / 3) + '<rect x="%d" y="%d" width="%d" height="%d" fill="none" stroke="%s"/>' % (X0, Y0, W, H, AX) + ax +
      '<path d="M%d %.1fH%d" stroke="%s" stroke-dasharray="3 3"/>' % (X0, gy(.35), X0 + W, RED) + T(X0 + W - 2, gy(.35) - 3, 'stall 0.35 A', 6.5, RED, 'end') +
      area(p, ' '.join(cur), Y0 + H, 'y') + glow(p, '<polyline points="' + ' '.join(cur) + '" fill="none" stroke="' + Y + '" stroke-width="1.5"/>') +
      T(X0 + W / 2, Y0 + H + 20, '\u03c6 [\u00b0]', 7, AX, 'middle') + T(X0 - 4, Y0 - 5, 'I [A]', 7, AX, 'middle') +
      '</svg><div class="row" style="justify-content:flex-start"><span class="chip y">Use these</span><span class="chip r">Stop</span><span class="chip">speed 10 %</span></div></div>')
M5 = m5()

# 6. Tilt warning: polar plot with the warning zone, and buzz strength against lean
def m6():
    p = 'e6'; cx, cy, K = 88, 100, 2.0
    o = bezel(p, cx, cy, 40 * K + 4)
    o += '<path d="M%d %.1fA%.1f %.1f 0 1 1 %d %.1fA%.1f %.1f 0 1 1 %d %.1fZM%d %.1fA%.1f %.1f 0 1 0 %d %.1fA%.1f %.1f 0 1 0 %d %.1fZ" fill="url(#%sh)" fill-rule="evenodd" opacity=".9"/>' % (
        cx, cy - 35 * K, 35 * K, 35 * K, cx, cy + 35 * K, 35 * K, 35 * K, cx, cy - 35 * K, cx, cy - 27 * K, 27 * K, 27 * K, cx, cy + 27 * K, 27 * K, 27 * K, cx, cy - 27 * K, p)
    for d in (10, 20, 30, 40):
        o += '<circle cx="%d" cy="%d" r="%.1f" fill="none" stroke="%s" stroke-width=".8"/>' % (cx, cy, d * K, GR2 if d != 40 else AX)
        o += T(cx + 2, cy - d * K + 8, '%d\u00b0' % d, 6.5, TX)
    for t in range(0, 360, 30):
        x0, y0 = P(cx, cy, 4, t); x1, y1 = P(cx, cy, 40 * K, t)
        o += '<path d="M%.1f %.1fL%.1f %.1f" stroke="%s" stroke-width="%s"/>' % (x0, y0, x1, y1, AX if t % 90 == 0 else GR2, .8 if t % 90 == 0 else .5)
    o += glow(p, '<circle cx="%d" cy="%d" r="%.1f" fill="none" stroke="%s" stroke-width="1.4" stroke-dasharray="4 3"/>' % (cx, cy, 35 * K, RED))
    o += glow(p, '<circle cx="%d" cy="%d" r="%.1f" fill="none" stroke="%s" stroke-width="1.1"/>' % (cx, cy, 27 * K, AMB))
    o += T(cx + 40 * K + 11, cy + 3, 'side', 7, AX) + T(cx, cy - 40 * K - 10, 'front', 7, AX, 'middle')
    bx, by = cx + 27 * K, cy - 8 * K
    o += '<path d="M%.1f %.1fh-7m14 0h-7m0 -7v14" stroke="#e8e8ea" stroke-width="1.2"/>' % (bx, by) + glow(p, '<circle cx="%.1f" cy="%.1f" r="4.2" fill="none" stroke="%s" stroke-width="1.8"/>' % (bx, by, Y))
    X0, Y0, W, H = 214, 30, 100, 92
    gx = lambda d: X0 + (d - 20) / 20 * W; gy = lambda v: Y0 + H - v / 100 * H
    ax = ''
    for d in (20, 25, 30, 35, 40): ax += '<path d="M%.1f %dv3" stroke="%s"/>' % (gx(d), Y0 + H, AX) + T(gx(d), Y0 + H + 10, str(d), 6.5, TX, 'middle')
    for v in (0, 50, 100): ax += '<path d="M%d %.1fh-3" stroke="%s"/>' % (X0, gy(v), AX) + T(X0 - 4, gy(v) + 2.5, str(v), 6.5, TX, 'end')
    cur = '%.1f,%.1f %.1f,%.1f %.1f,%.1f' % (gx(20), gy(0), gx(27), gy(0), gx(35), gy(100))
    now = 28.2; nv = (now - 27) / 8 * 100
    return (CSS2 + '<div class="mk"><svg viewBox="0 0 320 200">' + defs(p) + o +
      lead(bx - 3, by + 3, bx - 14, cy + 26, cx + 28, Y) + box(cx + 26, cy + 29, 58, '|\u03b8| 28.2\u00b0', Y, 8, 'end') +
      T(8, 196, 'side 27.0\u00b0  front 8.0\u00b0', 7.5, TX) +
      panel(p, X0, Y0, W, H, 3) + grid(X0, Y0, W, H, H / 4) + '<rect x="%d" y="%d" width="%d" height="%d" fill="none" stroke="%s"/>' % (X0, Y0, W, H, AX) + ax +
      '<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="url(#%sh)" opacity=".35"/>' % (gx(27), Y0, gx(35) - gx(27), H, p) +
      '<path d="M%.1f %dV%d" stroke="%s" stroke-dasharray="3 3"/>' % (gx(35), Y0, Y0 + H, RED) + T(gx(35) + 2, Y0 + 8, 'stop', 6.5, RED) +
      area(p, cur, Y0 + H, 'o') + glow(p, '<polyline points="' + cur + '" fill="none" stroke="' + AMB + '" stroke-width="1.8"/>') +
      glow(p, '<circle cx="%.1f" cy="%.1f" r="3.2" fill="%s" stroke="#0d1117"/>' % (gx(now), gy(nv), Y)) +
      lead(gx(now), gy(nv), gx(now) - 6, gy(nv) - 34, gx(now) - 12, Y) + box(gx(now) - 14, gy(nv) - 31, 44, 'now 15 %', Y, 7.5, 'end') +
      T(X0 + W / 2, Y0 + H + 20, '|\u03b8| [\u00b0]', 7, AX, 'middle') + T(X0 + 6, Y0 - 6, 'buzz [%]', 7, AX, 'middle') +
      T(X0, Y0 + H + 34, 'warn 27\u00b0 \u2192 stop 35\u00b0', 7.5, AMB, 'start', 700) +
      '</svg><div class="row"><span class="chip y">Buzz from 27\u00b0</span><span class="chip">Stronger near 35\u00b0</span></div></div>')
M6 = m6()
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
        for t, h, n in [('Slope hold', M1, 's284-1-slope-hold.png'), ('Bump guard', M2, 's284-2-bump.png'), ('Hub power', M3, 's284-3-power.png'),
                        ('Trips', M4, 's284-4-trips.png'), ('Servo limits \u00b7 Port C', M5, 's284-5-servo-find.png'),
                        ('Tilt warning', M6, 's284-6-buzz.png')]:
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

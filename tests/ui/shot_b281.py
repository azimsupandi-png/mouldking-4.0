"""Pictures of the real app (Playwright, fake Android bridge): build 281.
1) the LEGO hub light in Hub wiring, before (build 280 path) and after (traced strip), Technic and City, light off and on;
2) five sketches for a new Tilt meter, drawn inside the real board card (sketches only, nothing shipped).
Saves PNGs in tests/ui/shots/. Run by .github/workflows/ui-shots.yml, not part of the tests."""
import asyncio, os, base64, re, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'test_ui.py'), encoding='utf-8').read().rsplit('asyncio.run(main())', 1)[0]
g = {'__file__': os.path.join(HERE, 'test_ui.py'), '__name__': 'shots'}
exec(compile(src, 'test_ui.py', 'exec'), g)
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
ASSETS = os.path.join(g['ROOT'], 'app', 'src', 'main', 'assets')
PF = "['','','','','','','','','','','','','','','','','','']"
def seed(kind, board):
    return ("(function(){localStorage.setItem('mk6v2',JSON.stringify({active:'m1',profiles:["
            "{id:'m1',name:'Technic crane',cfg:{layout:'board',hubs:[0,-1,-1],hubT:[" + kind + ",6,6],hubA:[{a:'90:84:2B:00:00:01',n:'Technic Hub'},null,null],"
            "pf:" + PF + ",lg:{guard:true,tip:35,btn:'estop',wheel:56,drv:-1},board:" + board + "}}],prefs:{seen:true}}))})();")
HI = ("window.__hi=[{lego:1,bat:82,rssi:-60,dev:[0,0,0,0],spd:[0,0,0,0],pos:[0,0,0,null],stall:[0,0,0,0],btn:0,tilt:[14,-6],tip:0}];"
      "window.MK6Bridge.hubInfo=function(){return JSON.stringify(window.__hi)};window.MK6Bridge.hubRename=function(){return true};"
      "window.MK6Bridge.hallConfig=function(){};")

# build 280's light path (a stroke along a guessed centre line), for the "before" pictures
def old_assets():
    d = '/tmp/mk6_old_assets'
    if os.path.isdir(d): shutil.rmtree(d)
    shutil.copytree(ASSETS, d)
    p = os.path.join(d, 'app.js'); s = open(p, encoding='utf-8').read()
    s, n1 = re.subn(r"pipe:\{d:\['M',174,420[^\]]*\],w:16,\s*face:\[[^\]]*\]\}", "pipe:{d:['M',172,428,'L',177,370,'Q',182,330,225,322,'L',270,312],w:16}", s)
    s, n2 = re.subn(r"pipe:\{d:\['M',111,438[^\]]*\],w:14,\s*face:\[[^\]]*\]\}", "pipe:{d:['M',113,440,'L',113,362,'L',208,336],w:14}", s)
    print('old light paths put back:', n1, n2)
    open(p, 'w', encoding='utf-8').write(s)
    return 'file://' + os.path.join(d, 'index.html')

# hold the light at full brightness (or hide it) so the picture doesn't catch a dim moment of the blink
FREEZE = ("(function(on){var R=document.getElementById('wrHost').shadowRoot,s=R.getElementById('shotfz');if(!s){s=document.createElement('style');s.id='shotfz';R.appendChild(s)}"
          "s.textContent=on?'.hubled{display:inline!important}.hubled .lb[data-hi=\"1\"]{opacity:1!important}.hubled .lb[data-hi=\".9\"]{opacity:.9!important}.hubled .lb[data-hi=\".85\"]{opacity:.85!important}.hubled .lb[data-hi=\".75\"]{opacity:.75!important}.hubled .lb[data-hi=\".7\"]{opacity:.7!important}'"
          ":'.hubled{display:none!important}'})")

async def led_shots(b, url, tag, kind, box):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=4)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(g['STUB'] + seed(kind, "[{k:'s',c:0,w:1}]") + HI)
    await pg.goto(url + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('h-wire')")
    await pg.wait_for_timeout(1600)
    await pg.evaluate("(function(){var R=document.getElementById('wrHost').shadowRoot,r=R.querySelector('.hubg').getBoundingClientRect();window.scrollBy(0,r.top-120)})()")
    await pg.wait_for_timeout(500)
    for on in (0, 1):
        await pg.evaluate(FREEZE + '(%d)' % on); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(function(){var r=document.getElementById('wrHost').shadowRoot.querySelector('.hubg').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
        k = r[2] / 1000.0
        clip = {'x': r[0] + k * box[0], 'y': r[1] + k * box[1], 'width': k * (box[2] - box[0]), 'height': k * (box[3] - box[1])}
        name = 'b281-led-%s-%s.png' % (tag, 'on' if on else 'off')
        await pg.screenshot(path=os.path.join(OUT, name), clip=clip, animations='disabled'); print(name, [round(v) for v in clip.values()])
    print(tag, 'errors:', errs)
    await ctx.close()

# ---------- five Tilt meter sketches (side 14 deg, front -6 deg, stop at 35 deg) ----------
Y, RED, MUT = '#ffc400', '#E24B4A', '#8b93a1'
CSS = ("<style>.mk{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:2px 6px 6px;gap:4px;font-family:inherit}"
       ".mk svg{width:100%;flex:1;min-height:0;overflow:visible}.mk .row{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}"
       ".mk .v{font:700 13px var(--f-mono,monospace);color:#e9edf3}.mk .v i{font-style:normal;color:" + MUT + ";font-weight:500}"
       ".mk .chip{font-size:10.5px;color:#cfd5de;border:1px solid #3a404a;border-radius:999px;padding:2px 8px;background:#1b1e24}"
       ".mk .chip.y{color:#111;background:" + Y + ";border-color:" + Y + ";font-weight:700}.mk .chip.r{color:" + RED + ";border-color:#5a2a2a}</style>")

def roll_ticks(cx, cy, r):
    out = ''
    for a in (-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60):
        L = 10 if a in (0, -30, 30, -60, 60) else 6
        out += '<line x1="%d" y1="%d" x2="%d" y2="%d" transform="rotate(%d %d %d)" stroke="#e9edf3" stroke-width="%s"/>' % (cx, cy - r, cx, cy - r + L, a, cx, cy, '2' if L == 10 else '1.3')
    return out

M1 = (CSS + '<div class="mk"><svg viewBox="0 0 320 214">'
  '<defs><linearGradient id="m1s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5fa8"/><stop offset="1" stop-color="#5fb0ee"/></linearGradient>'
  '<linearGradient id="m1g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5430"/><stop offset="1" stop-color="#3a2715"/></linearGradient>'
  '<radialGradient id="m1v" cx=".5" cy=".5" r=".5"><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>'
  '<clipPath id="m1c"><circle cx="160" cy="112" r="84"/></clipPath></defs>'
  '<circle cx="160" cy="112" r="98" fill="#121418" stroke="#3a3f48" stroke-width="2"/>'
  # red stop zones on the roll scale beyond 35 deg
  '<path d="M160 22 A90 90 0 0 1 211.6 38.3" transform="rotate(35 160 112)" stroke="' + RED + '" stroke-width="6" fill="none"/>'
  '<path d="M160 22 A90 90 0 0 0 108.4 38.3" transform="rotate(-35 160 112)" stroke="' + RED + '" stroke-width="6" fill="none"/>'
  + roll_ticks(160, 112, 96) +
  '<g clip-path="url(#m1c)"><g transform="rotate(-14 160 112) translate(0 -9)">'
  '<rect x="20" y="-40" width="280" height="152" fill="url(#m1s)"/><rect x="20" y="112" width="280" height="160" fill="url(#m1g)"/>'
  '<line x1="20" y1="112" x2="300" y2="112" stroke="#fff" stroke-width="2"/>'
  '<g stroke="#fff" stroke-width="1.4" opacity=".85"><line x1="140" y1="82" x2="180" y2="82"/><line x1="148" y1="97" x2="172" y2="97"/><line x1="148" y1="127" x2="172" y2="127"/><line x1="140" y1="142" x2="180" y2="142"/></g>'
  '<g fill="#fff" font-size="8" opacity=".8"><text x="184" y="85">10</text><text x="184" y="145">10</text></g></g>'
  '<circle cx="160" cy="112" r="84" fill="url(#m1v)"/></g>'
  # the fixed model mark and the roll pointer
  '<g stroke="' + Y + '" stroke-width="5" stroke-linecap="round" fill="none"><path d="M112 114h30l8 9h20l8-9h30"/></g><circle cx="160" cy="114" r="4" fill="' + Y + '"/>'
  '<path d="M160 30l-7 12h14z" fill="' + Y + '" transform="rotate(-14 160 112)"/>'
  '<path d="M160 6l-7-12h14z" transform="translate(0 20)" fill="#e9edf3"/>'
  '<text x="20" y="20" fill="#e9edf3" font-size="13" font-weight="700">14\u00b0</text><text x="20" y="34" fill="' + MUT + '" font-size="10">side</text>'
  '<text x="300" y="20" fill="#e9edf3" font-size="13" font-weight="700" text-anchor="end">\u22126\u00b0</text><text x="300" y="34" fill="' + MUT + '" font-size="10" text-anchor="end">front</text>'
  '</svg><div class="row"><span class="chip y">Tap: level here</span><span class="chip r">Stops at 35\u00b0</span><span class="chip">Hold: set stop</span></div></div>')

M2 = (CSS + '<div class="mk"><svg viewBox="0 0 320 214">'
  '<defs><radialGradient id="m2sh"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>'
  '<line x1="14" y1="176" x2="306" y2="176" stroke="#3a404a" stroke-width="2"/>'
  '<g transform="rotate(-14 160 176)"><line x1="40" y1="176" x2="280" y2="176" stroke="' + Y + '" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>'
  '<ellipse cx="160" cy="176" rx="96" ry="10" fill="url(#m2sh)"/>'
  '<image href="img/pf/lg_hubT.webp" x="70" y="48" width="180" height="151"/></g>'
  '<rect x="70" y="48" width="180" height="151" fill="none" stroke="#e9edf3" stroke-opacity=".25" stroke-dasharray="4 4" rx="8"/>'
  '<path d="M262 176 A102 102 0 0 0 258.9 151.3" stroke="' + Y + '" stroke-width="3" fill="none"/>'
  '<text x="268" y="160" fill="' + Y + '" font-size="15" font-weight="800">14\u00b0</text>'
  '<g transform="translate(18 18)"><rect width="66" height="24" rx="12" fill="#1b1e24" stroke="#3a404a"/><rect x="2" y="2" width="31" height="20" rx="10" fill="' + Y + '"/>'
  '<text x="17.5" y="16" font-size="10" font-weight="700" text-anchor="middle" fill="#111">Side</text><text x="49.5" y="16" font-size="10" text-anchor="middle" fill="#cfd5de">Front</text></g>'
  '<text x="302" y="34" text-anchor="end" fill="' + MUT + '" font-size="10">front \u22126\u00b0</text>'
  '</svg><div class="row"><span class="v">Side 14\u00b0 <i>\u00b7 the hub itself leans as it does on the model</i></span></div>'
  '<div class="row"><span class="chip y">Tap: level here</span><span class="chip">Tap picture: side / front</span></div></div>')

def rings():
    o = ''
    for d in (10, 20, 30):
        o += '<circle cx="160" cy="108" r="%.1f" fill="none" stroke="#9fe3b0" stroke-opacity=".35" stroke-width="1"/>' % (d * 2.2)
        o += '<text x="%.1f" y="105" fill="#9fe3b0" fill-opacity=".6" font-size="8">%d</text>' % (162 + d * 2.2, d)
    return o
M3 = (CSS + '<div class="mk"><svg viewBox="0 0 320 214">'
  '<defs><radialGradient id="m3g" cx=".45" cy=".4" r=".65"><stop offset="0" stop-color="#2d5a3a"/><stop offset=".8" stop-color="#16301f"/><stop offset="1" stop-color="#0c1a11"/></radialGradient>'
  '<radialGradient id="m3b" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e8fff0"/><stop offset="1" stop-color="#9fd8b0"/></radialGradient></defs>'
  '<circle cx="160" cy="108" r="96" fill="#121418" stroke="#3a3f48" stroke-width="2"/><circle cx="160" cy="108" r="88" fill="url(#m3g)"/>'
  + rings() +
  '<line x1="72" y1="108" x2="248" y2="108" stroke="#9fe3b0" stroke-opacity=".35"/><line x1="160" y1="20" x2="160" y2="196" stroke="#9fe3b0" stroke-opacity=".35"/>'
  '<circle cx="160" cy="108" r="77" fill="none" stroke="' + RED + '" stroke-width="3" stroke-dasharray="6 4"/>'
  '<circle cx="214.4" cy="53.6" r="8" fill="' + RED + '" stroke="#fff" stroke-width="2"/><path d="M210 50l9 7M219 50l-9 7" stroke="#fff" stroke-width="1.2" opacity="0"/>'
  # fading trail of the last readings, then the bubble
  '<g fill="#e8fff0"><circle cx="171" cy="113" r="3" opacity=".15"/><circle cx="178" cy="116" r="3.5" opacity=".25"/><circle cx="185" cy="118" r="4" opacity=".4"/><circle cx="189" cy="120" r="4.5" opacity=".55"/></g>'
  '<circle cx="190.8" cy="121.2" r="15" fill="url(#m3b)" stroke="#fff" stroke-opacity=".8"/><ellipse cx="186" cy="115" rx="5" ry="3" fill="#fff" opacity=".9"/>'
  '<text x="16" y="26" fill="#e9edf3" font-size="18" font-weight="800">15\u00b0</text><text x="16" y="40" fill="' + MUT + '" font-size="10">overall lean</text>'
  '<text x="304" y="26" fill="#e9edf3" font-size="11" text-anchor="end">side 14\u00b0</text><text x="304" y="40" fill="#e9edf3" font-size="11" text-anchor="end">front \u22126\u00b0</text>'
  '<text x="226" y="46" fill="' + RED + '" font-size="10" font-weight="700">35\u00b0</text>'
  '</svg><div class="row"><span class="chip r">Drag the red ring: stop angle</span><span class="chip y">Tap: level here</span></div></div>')

def half_dial(cx, label, val, peak):
    # 180 deg dial from -60 (left) to +60 (right); bands green to 25, amber to 35, red beyond
    import math
    def P(a, r):
        t = math.radians(-90 + a * 1.5)
        return cx + r * math.cos(t), 120 + r * math.sin(t)
    def arc(a0, a1, col):
        x0, y0 = P(a0, 62); x1, y1 = P(a1, 62)
        return '<path d="M%.1f %.1f A62 62 0 0 1 %.1f %.1f" stroke="%s" stroke-width="9" fill="none"/>' % (x0, y0, x1, y1, col)
    o = arc(-60, -35, RED) + arc(-35, -25, '#e0a020') + arc(-25, 25, '#3fae6a') + arc(25, 35, '#e0a020') + arc(35, 60, RED)
    for a in range(-60, 61, 10):
        x0, y0 = P(a, 50); x1, y1 = P(a, 44 if a % 30 == 0 else 47)
        o += '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#cfd5de" stroke-width="1.2"/>' % (x0, y0, x1, y1)
    px, py = P(peak, 70)
    o += '<path d="M%.1f %.1f l-4 -7 h8z" fill="#e9edf3" transform="rotate(%.1f %.1f %.1f)"/>' % (px, py, peak * 1.5, px, py)
    nx, ny = P(val, 54)
    o += '<line x1="%d" y1="120" x2="%.1f" y2="%.1f" stroke="' % (cx, nx, ny) + Y + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="%d" cy="120" r="6" fill="' % cx + Y + '"/>'
    o += '<text x="%d" y="146" text-anchor="middle" fill="#e9edf3" font-size="17" font-weight="800">%s\u00b0</text>' % (cx, ('\u2212%d' % -val) if val < 0 else val)
    o += '<text x="%d" y="160" text-anchor="middle" fill="%s" font-size="10">%s \u00b7 peak %d\u00b0</text>' % (cx, MUT, label, abs(peak))
    return o
def spark():
    import math
    pts1 = ' '.join('%.1f,%.1f' % (20 + i * 9.33, 196 - (6 + 8 * math.sin(i / 3.0) + i * .25)) for i in range(31))
    pts2 = ' '.join('%.1f,%.1f' % (20 + i * 9.33, 196 - (3 + 4 * math.cos(i / 4.0))) for i in range(31))
    return ('<rect x="18" y="172" width="284" height="30" rx="6" fill="#16191e"/><line x1="18" y1="178" x2="302" y2="178" stroke="' + RED + '" stroke-dasharray="3 3" stroke-width="1"/>'
            '<polyline points="' + pts1 + '" fill="none" stroke="' + Y + '" stroke-width="1.8"/><polyline points="' + pts2 + '" fill="none" stroke="#5fb0ee" stroke-width="1.5"/>'
            '<text x="300" y="198" text-anchor="end" fill="' + MUT + '" font-size="8">last 30 s</text>')
M4 = (CSS + '<div class="mk"><svg viewBox="0 0 320 214">' + half_dial(84, 'side', 14, 18) + half_dial(236, 'front', -6, -9) + spark() +
  '</svg><div class="row"><span class="chip y">Tap: reset peaks</span><span class="chip">Double tap: level here</span><span class="chip r">Stops at 35\u00b0</span></div></div>')

M5 = (CSS + '<div class="mk"><svg viewBox="0 0 320 214">'
  '<defs><linearGradient id="m5z" x1="0" x2="1"><stop offset="0" stop-color="' + RED + '"/><stop offset=".25" stop-color="#e0a020"/><stop offset=".4" stop-color="#3fae6a"/><stop offset=".6" stop-color="#3fae6a"/><stop offset=".75" stop-color="#e0a020"/><stop offset="1" stop-color="' + RED + '"/></linearGradient></defs>'
  '<path d="M40 178 A120 120 0 0 1 280 178" stroke="url(#m5z)" stroke-width="8" fill="none" opacity=".9"/>'
  '<g transform="rotate(-14 160 178)">'
  '<line x1="58" y1="178" x2="262" y2="178" stroke="#7a5430" stroke-width="5" stroke-linecap="round"/>'
  # a tracked crane, side view
  '<rect x="96" y="150" width="128" height="26" rx="13" fill="#2a2e35" stroke="#cfd5de" stroke-width="2"/>'
  '<g fill="#5a6270" stroke="#cfd5de" stroke-width="1.5"><circle cx="110" cy="163" r="8"/><circle cx="134" cy="165" r="6"/><circle cx="160" cy="165" r="6"/><circle cx="186" cy="165" r="6"/><circle cx="210" cy="163" r="8"/></g>'
  '<rect x="112" y="118" width="96" height="32" rx="4" fill="' + Y + '" stroke="#111" stroke-width="2"/>'
  '<rect x="180" y="96" width="30" height="26" rx="3" fill="' + Y + '" stroke="#111" stroke-width="2"/><rect x="186" y="101" width="18" height="12" rx="2" fill="#5fb0ee"/>'
  '<path d="M150 124 L70 52" stroke="' + Y + '" stroke-width="9" stroke-linecap="round"/><path d="M150 124 L70 52" stroke="#111" stroke-width="2" stroke-dasharray="6 6"/>'
  '<path d="M70 52 V92" stroke="#cfd5de" stroke-width="1.5"/><path d="M64 92h12l-6 9z" fill="#cfd5de"/>'
  '</g>'
  '<line x1="160" y1="178" x2="160" y2="70" stroke="#e9edf3" stroke-opacity=".25" stroke-dasharray="3 4"/>'
  '<path d="M160 72 A106 106 0 0 0 134.4 75.1" stroke="' + Y + '" stroke-width="2.5" fill="none"/>'
  '<text x="20" y="28" fill="#e9edf3" font-size="18" font-weight="800">14\u00b0</text><text x="20" y="42" fill="#3fae6a" font-size="10" font-weight="700">Safe</text>'
  '<text x="300" y="28" fill="' + MUT + '" font-size="10" text-anchor="end">front \u22126\u00b0</text>'
  '</svg><div class="row"><span class="chip y">Tap: level here</span><span class="chip">Tap model: side / front</span><span class="chip r">Red = stops at 35\u00b0</span></div></div>')
MOCKS = [('1-horizon', M1), ('2-live-hub', M2), ('3-bubble-level', M3), ('4-twin-dials', M4), ('5-model-on-slope', M5)]

async def tilt_shots(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(g['STUB'] + seed('24', "[{k:'hl',w:1}]") + HI)
    await pg.goto(g['HTML'] + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true', timeout=15000)
    await pg.evaluate("var x=document.getElementById('gSkip');x&&x.click()")
    await pg.evaluate("window.MK6Bridge.send=function(){};document.getElementById('hubConn').click();onHubState('ready');mk6Go('drive')")
    await pg.wait_for_timeout(2500)
    CARD = "document.querySelector('.hlw, .mkwrap').parentElement"
    async def snap(name):
        await pg.evaluate("(" + CARD + ").scrollIntoView({block:'center'})"); await pg.wait_for_timeout(400)
        r = await pg.evaluate("(function(){var r=(" + CARD + ").getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
        await pg.screenshot(path=os.path.join(OUT, name), clip={'x': r[0] - 6, 'y': r[1] - 6, 'width': r[2] + 12, 'height': r[3] + 12}, animations='disabled')
        print(name, [round(v) for v in r])
    await snap('b281-tilt-0-now.png')
    for n, html in MOCKS:
        await pg.evaluate("h=>{var o=document.querySelector('.hlw, .mkwrap');var d=document.createElement('div');d.className='mkwrap';d.style.cssText='height:100%;width:100%';d.innerHTML=h;o.replaceWith(d)}", html)
        await pg.wait_for_timeout(400)
        await snap('b281-tilt-%s.png' % n)
    print('tilt errors:', errs)
    await ctx.close()

async def main():
    async with g['async_playwright']() as p:
        b = await p.chromium.launch()
        old = old_assets()
        T, Cb = (90, 220, 470, 470), (50, 250, 330, 480)
        await led_shots(b, old, 'technic-before', '24', T)
        await led_shots(b, g['HTML'], 'technic-after', '24', T)
        await led_shots(b, old, 'city-before', '22', Cb)
        await led_shots(b, g['HTML'], 'city-after', '22', Cb)
        await tilt_shots(b)
        await b.close()
    for n in sorted(os.listdir(OUT)):
        if not n.startswith('b281-'): continue
        t = base64.b64encode(open(os.path.join(OUT, n), 'rb').read()).decode()
        for k in range(0, len(t), 4000):
            print('SHOT %s:%d:%s' % (n, k // 4000, t[k:k + 4000]))

asyncio.run(main())

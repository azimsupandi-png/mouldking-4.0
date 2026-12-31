# Before and after: the hub panel of the yellow cab without its fill, over the 3D machine and over a bright camera picture
import sys, os, asyncio, json
R = sys.argv[1]; OUT = '/tmp/out'
src = open('tests/ui/test_bugs.py').read().rsplit('asyncio.run(main())', 1)[0]
CAM = "navigator.mediaDevices.getUserMedia=async()=>{var c=document.createElement('canvas');c.width=1280;c.height=720;var x=c.getContext('2d');var f=()=>{var g=x.createLinearGradient(0,0,0,720);g.addColorStop(0,'#fdfefe');g.addColorStop(.42,'#cfe6f7');g.addColorStop(.45,'#e9d9ae');g.addColorStop(1,'#c9a86a');x.fillStyle=g;x.fillRect(0,0,1280,720);x.fillStyle='#fff';[[200,90,120],[330,70,90],[760,110,130],[900,90,100]].forEach(p=>{x.beginPath();x.ellipse(p[0],p[1],p[2],p[2]*.35,0,0,7);x.fill()});x.fillStyle='#7d9b52';for(var i=0;i<16;i++){x.beginPath();x.arc(i*88,318+(i%3)*8,46,0,7);x.fill()}x.fillStyle='#8a6a3a';x.fillRect(520,470,240,110)};f();setInterval(f,100);return c.captureStream(10)};"
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        for n, app in (('a', os.path.join(R, 'old')), ('b', '.')):
            g = {'__file__': os.path.abspath(os.path.join(app, 'tests/ui/test_bugs.py')), '__name__': 'gate'}; exec(compile(src, 'x', 'exec'), g); g['check'] = lambda *a: None
            for w, h in ((805, 360), (360, 805)):
                for cam in (0, 1):
                    if n == 'a': sts = [('ready', 'dark')]
                    else: sts = [('ready', 'dark'), ('error', 'dark')]
                    if n == 'a' and cam:
                        pass
                    ctx, pg, touch = await g['opened376'](b, w, h, g['AZ377'], names=g['NM377'], setup=CAM, hubs=(0, 1, 2))
                    if cam:
                        await pg.evaluate("document.querySelector('.cab-hot').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('.cab-pk button:nth-of-type(2)').click()"); await pg.wait_for_timeout(700); await pg.evaluate("(document.querySelector('.cab-pk .cab-ok')||{click(){}}).click()")
                    for st, ui in sts:
                        await pg.evaluate("p=>{__t.store.prefs.ui=p[1];if(p[0]==='') __t.S.connected=false,window.hubMsg='',onHubState('disconnected');else if(p[0]!=='low') onHubState(p[0]);else{onHubState('ready');setTimeout(()=>{var e=document.querySelector('#v2Pill .pbat');e.classList.add('low');e.querySelector('b').textContent='9%'},640)}mk6Go('drive')}", [st, ui]); await pg.wait_for_timeout(700)
                        print(n, w, cam, st, ui, await pg.evaluate("[document.querySelector('#v2Pill').innerText,document.querySelector('.cab-chp').innerText,document.querySelector('.cab-x').className]"))
                        await pg.screenshot(path='%s/%s-%s-%s-%s-%s.jpg' % (OUT, n, 'l' if w > h else 'p', 'cam' if cam else '3d', st or 'idle', ui), type='jpeg', quality=88 if st == 'ready' else 80, **({} if ui == 'dark' and st == 'ready' else {'clip': {'x': 0, 'y': 0, 'width': w, 'height': 200 if w > h else 420}}))
                    if cam: print('BOX', await pg.evaluate("[...document.querySelectorAll('.cab-cam,.cab-cam *')].slice(0,6).map(e=>{var c=getComputedStyle(e),r=e.getBoundingClientRect();return [e.className.baseVal||e.className,r.left,r.top,r.width,r.height,c.borderWidth,c.padding,c.margin,c.backgroundImage.slice(0,80),c.backgroundColor,c.boxShadow.slice(0,60)].join(' ')})"))
                    await ctx.close()
        await b.close()
asyncio.run(main())

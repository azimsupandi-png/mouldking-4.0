exec(open('test_ui.py').read().split('async def main')[0])
import base64,os,json,datetime
d=datetime.date.today();days={}
for k,m in [(1,95),(2,40),(3,0),(4,25),(5,60),(6,10)]:
    x=d-datetime.timedelta(days=k);days[f"{x.year}-{x.month}-{x.day}"]=m*60000
DRV=json.dumps({'days':days,'today':16*60000,'last':12*60000,'es':2,'day':f"{d.year}-{d.month}-{d.day}"})
CAP="""(t)=>{var c=document.getElementById('mkCap');if(!c){c=document.createElement('div');c.id='mkCap';c.style.cssText='position:fixed;left:10px;right:10px;top:8px;z-index:99999;padding:10px 14px;border-radius:14px;background:rgba(255,196,0,.95);color:#141414;font:800 15px system-ui;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.5)';document.body.appendChild(c)}c.textContent=t}"""
PILL=r"""(()=>{var s=[...document.querySelectorAll('.v2-seg3')].find(x=>x.getClientRects().length);s.style.position='relative';var st=document.createElement('style');st.textContent='.mkp .v2-seg3 button{background:transparent!important;box-shadow:none!important;position:relative;z-index:1;transition:color .25s}.mkp .v2-seg3 button[aria-pressed=true]{color:#141414!important}';document.head.appendChild(st);document.documentElement.classList.add('mkp');
 var p=document.createElement('i');p.style.cssText='position:absolute;z-index:0;border-radius:22px;background:linear-gradient(180deg,#ffd84a,#ffc400);box-shadow:0 4px 14px rgba(255,196,0,.4);transition:left .42s cubic-bezier(.3,1.45,.5,1),width .42s cubic-bezier(.3,1.45,.5,1)';s.prepend(p);
 function go(){var b=s.querySelector('button[aria-pressed=true]');if(!b)return;p.style.left=b.offsetLeft+'px';p.style.top=b.offsetTop+'px';p.style.width=b.offsetWidth+'px';p.style.height=b.offsetHeight+'px'}go();
 new MutationObserver(go).observe(s,{subtree:true,attributes:true,attributeFilter:['aria-pressed']})})()"""
WEEK=r"""(()=>{var w=document.getElementById('nhWeek');w.hidden=false;window.__wk&&0;
 var st=document.createElement('style');st.textContent='@keyframes mkG{from{transform:scaleY(0)}to{transform:none}}#nhWeek.mkg .nh-wkb span{transform-origin:bottom;animation:mkG .6s cubic-bezier(.25,1.4,.5,1) both}';document.head.appendChild(st)})()"""
async def go():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx,pg=await page(b,384,854,True)
    await pg.add_init_script(f"localStorage.setItem('mk6drv',{json.dumps(DRV)});localStorage.setItem('mk6hint_plus','1')")
    await pg.goto(HTML + '?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Skip'&&x.getClientRects().length);if(b)b.click()})()"); await pg.wait_for_timeout(400)
    await pg.evaluate("(()=>{var S=__t.store,p=S.profiles[0];['Excavator V1','MK Control+','Robot (4 motors)','Car / Truck','Crane'].forEach((n,i)=>{var q=JSON.parse(JSON.stringify(p));q.id='px'+i;q.name=n;q.cfg.accent=(i%5)+1;S.profiles.push(q)});__t.save();__t.switchProfile(S.active);mk6Go('drive')})()"); await pg.wait_for_timeout(1300)
    await pg.evaluate(PILL)
    cdp=await ctx.new_cdp_session(pg); fr=[]
    def on(e):
      fr.append((e['metadata']['timestamp'],e['data'])); asyncio.ensure_future(cdp.send('Page.screencastFrameAck',{'sessionId':e['sessionId']}))
    cdp.on('Page.screencastFrame',on)
    await cdp.send('Page.startScreencast',{'format':'jpeg','quality':85})
    await pg.evaluate(CAP,'1 · Drive mode: the yellow pill slides and springs'); await pg.wait_for_timeout(500)
    for t in ['Eco','Normal','Sport','Eco']:
      await pg.evaluate(f"[...document.querySelectorAll('.v2-seg3 button')].find(x=>x.getClientRects().length&&x.textContent.trim().startsWith('{t}')).click()"); await pg.wait_for_timeout(700)
    await pg.evaluate(CAP,'2 · Home: numbers count up, week bars grow in'); await pg.evaluate("mk6Go('home')"); await pg.wait_for_timeout(500)
    await pg.evaluate(WEEK); await pg.evaluate("(()=>{var s=document.getElementById('nhSum');s.scrollIntoView({block:'center'})})()"); await pg.wait_for_timeout(300)
    await pg.evaluate("""(()=>{var w=document.getElementById('nhWeek');window.__wkp&&0;var n=[...w.querySelectorAll('.nh-wkb span')];n.forEach((s,i)=>s.style.animationDelay=(i*60)+'ms');w.classList.remove('mkg');void w.offsetWidth;w.classList.add('mkg');
      [['nhSumL',12],['nhSumT',16],['nhSumE',2]].forEach(([id,v])=>{var e=document.getElementById(id),t0=performance.now(),suf=id==='nhSumE'?'':' min';(function f(t){var k=Math.min(1,(t-t0)/700),e2=1-Math.pow(1-k,3);e.textContent=Math.round(v*e2)+suf;if(k<1)requestAnimationFrame(f)})(t0)})})()""")
    await pg.wait_for_timeout(1500)
    await pg.evaluate(CAP,'3 · Models: cards step in by place, a pulse on each'); await pg.evaluate("mk6Go('models')"); await pg.wait_for_timeout(50)
    await pg.evaluate("""(()=>{var cs=[...document.querySelectorAll('#mList .v2-mcard')].filter(c=>c.getClientRects().length).map(c=>[c,c.getBoundingClientRect()]).sort((a,b)=>(Math.round(a[1].top/20)-Math.round(b[1].top/20))||a[1].left-b[1].left);
      var st=document.createElement('style');st.textContent='@keyframes mkU{from{opacity:0;transform:translateY(-16px)}to{opacity:1;transform:none}}@keyframes mkP{0%{box-shadow:0 0 0 0 rgba(235,240,248,0)}30%{box-shadow:0 0 0 2px rgba(235,240,248,.7),0 0 16px 2px rgba(235,240,248,.25)}100%{box-shadow:0 0 0 9px rgba(235,240,248,0)}}.mku{animation:mkU .42s cubic-bezier(.22,.8,.3,1) both,mkP .5s ease-out both}';document.head.appendChild(st);
      cs.forEach(([c],i)=>{c.style.opacity=0;setTimeout(()=>{c.style.opacity='';c.classList.add('mku')},i*80)})})()""")
    await pg.wait_for_timeout(1500)
    await cdp.send('Page.stopScreencast')
    d='/tmp/v_an';os.system(f'rm -rf {d}');os.makedirs(d)
    with open(f'{d}/list.txt','w') as L:
      for i,(t,dd) in enumerate(fr):
        open(f'{d}/{i:05d}.jpg','wb').write(base64.b64decode(dd))
        L.write(f"file '{i:05d}.jpg'\nduration {((fr[i+1][0]-t) if i+1<len(fr) else 0.05)*2:.4f}\n")
    print(len(fr), pg.errors)
asyncio.run(go())

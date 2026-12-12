exec(open('test_ui.py').read().split('async def main')[0])
async def go():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx,pg=await page(b,384,854,True)
    await pg.goto(HTML+'?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
    await pg.evaluate("""localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());
      var C=__t.C;C.seq=[{id:'s1',name:'Blink lights',tk:{b:[{c:2,t:0,d:0.5,p:100},{c:3,t:0.5,d:0.5,p:100},{c:2,t:1,d:0.5,p:100}],l:[],mk:[]},loop:true},
       {id:'s2',name:'Dig and dump',tk:{b:[{c:0,t:0,d:2,p:60},{c:1,t:2,d:1.5,p:-50},{c:4,t:3.5,d:2,p:80},{c:5,t:5.5,d:1,p:-40}],l:[],mk:[]},reps:2}];
      __t.save();__t.switchProfile(__t.store.active);mk6Go('drive')"""); await pg.wait_for_timeout(1200)
    print(await pg.evaluate("[...document.querySelectorAll('#quick .qa-t')].map(x=>x.textContent).join('|')"))
    y=await pg.evaluate("document.getElementById('quickCard').getBoundingClientRect().top")
    await pg.evaluate(f"scrollBy(0,{0})")
    await pg.screenshot(path='/home/claude/q1.png',clip={'x':0,'y':y-8,'width':384,'height':300})
    await pg.evaluate("onHubState&&onHubState('ready')")
    await pg.evaluate("document.querySelector('#quick .qa-t').click()"); await pg.wait_for_timeout(700)
    await pg.screenshot(path='/home/claude/q2.png',clip={'x':0,'y':y-8,'width':384,'height':300})
    await pg.screenshot(path='/home/claude/nav.png',clip={'x':0,'y':770,'width':384,'height':84})
    print(pg.errors)
asyncio.run(go())

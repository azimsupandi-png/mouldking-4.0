exec(open('test_ui.py').read().split('async def main')[0])
async def go():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for W,H in ((384,854),(915,412)):
      ctx,pg=await page(b,W,H,True)
      await pg.goto(HTML+'?mk6test'); await pg.wait_for_function('window.mk6Ready===true')
      await pg.evaluate("localStorage.setItem('mk6hint_plus','1');document.querySelectorAll('.hint1').forEach(h=>h.remove());mk6Go('drive')"); await pg.wait_for_timeout(1500)
      print(W,await pg.evaluate("[getComputedStyle(document.getElementById('tabbar')).position,JSON.stringify(mk6Light())]"),pg.errors)
      await pg.screenshot(path=f'/tmp/L{W}.png')
      await ctx.close()
    await b.close()
asyncio.run(go())

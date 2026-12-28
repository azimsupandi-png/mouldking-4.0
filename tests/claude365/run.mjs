import c from '@sparticuz/chromium';import {chromium} from 'playwright-core';import fs from 'fs';import path from 'path';import {createRequire} from 'module';
export const R='/home/user/mouldking-4.0/';
const src=fs.readFileSync(R+'tests/ideas357/sketch.js','utf8'),head=src.slice(src.indexOf('const E0'),src.indexOf('const CSS')),cfg=JSON.parse(fs.readFileSync(R+'tests/uiux340/cfg.json','utf8'));
export const {seed,HI}=new Function(head+';return {seed,HI}')();
export async function browser(){return chromium.launch({executablePath:await c.executablePath(),args:c.args,headless:true})}
export async function page(br,W,H,o={}){const ctx=await br.newContext({viewport:{width:W,height:H},deviceScaleFactor:o.dpr||2,hasTouch:true,isMobile:true}),p=await ctx.newPage(),err=[];p.on('pageerror',e=>err.push(String(e)));
  let s=seed(o);if(o.lego) s=s.replace(/\\"hubT\\":\[6,6,6\]/g,'\\"hubT\\":[22,6,6]').replace(/"hubT\\*":\[6,6,6\]/,m=>m.replace('6,','22,'));
  if(o.full2) s=s.replace(/\\"hubs\\":\[0,-1,-1\],\\"hubT\\":\[6,6,6\]/,'\\"hubs\\":[0,1,2],\\"hubT\\":[24,6,31],\\"misv\\":[{\\"n\\":-1},{\\"n\\":-1},{\\"n\\":25}]');
  if(o.full) s=s.replace(/\\"hubs\\":\[0,-1,-1\],\\"hubT\\":\[6,6,6\]/,'\\"hubs\\":[0,1,2],\\"hubT\\":[6,24,31],\\"misv\\":[{\\"n\\":-1},{\\"n\\":-1},{\\"n\\":25}]');
  await p.addInitScript(cfg.STUB+s+(o.mi?HI:''));
  let app=fs.readFileSync(R+'app/src/main/assets/app.js','utf8');for(const [a,b] of o.patch||[]){if(app.split(a).length!==2) throw Error('patch '+a+' '+app.split(a).length);app=app.replace(a,()=>b)}
  const inj=fs.readFileSync(R+'tests/claude365/lang.js','utf8')+(o.ui?fs.readFileSync(R+'tests/claude365/ui.js','utf8'):'')+';window.__cl={text:clText,parse:clParse,prompt:clPrompt,fix:clFix};';
  const k='if(/[?&]mk6test\\b/.test(location.search)) window.__t=';if(app.split(k).length!==2) throw Error('inj');app=app.replace(k,()=>inj+k);
  await p.route('**/*',q=>{const u=q.request().url();if(u.startsWith('http')) return q.abort();if(/\/app\.js/.test(u)) return q.fulfill({body:app,contentType:'text/javascript; charset=utf-8'});return q.continue()});
  await p.goto('file://'+R+'app/src/main/assets/index.html?mk6test');await p.waitForFunction('window.mk6Ready===true',null,{timeout:20000});
  await p.evaluate("var x=document.getElementById('gSkip');x&&x.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim,.tp-tip').forEach(e=>e.remove());window.MK6Bridge.send=function(){}");
  return {ctx,p,err}}

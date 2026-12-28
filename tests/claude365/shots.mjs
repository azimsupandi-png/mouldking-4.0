import {browser,page} from './run.mjs';import * as A from './answers.mjs';import fs from 'fs';
const only=process.argv[2]?.split(','),br=await browser();fs.mkdirSync('out',{recursive:true});
const Z={oppo:[413,924],redmi:[393,873],narrow:[310,690],oppoL:[924,413],redmiL:[873,393]};
const patch=[["s.appendChild(o);\n      if(!i){var r=","s.appendChild(o);\n      if(!i){var cl0=document.createElement('option');cl0.value='c';cl0.textContent='Ask Claude';s.appendChild(cl0);var r="],["if(s.value==='r') rtOpen();","if(s.value==='c') clOpen();else if(s.value==='r') rtOpen();"],
 ["'<button type=\"button\" role=\"menuitem\" data-a=\"to\">Copy to another model\\u2026</button>':'')+","'<button type=\"button\" role=\"menuitem\" data-a=\"to\">Copy to another model\\u2026</button>':'')+(pgHas(q)?'<button type=\"button\" role=\"menuitem\" data-a=\"cl\">Change with Claude\\u2026</button>':'')+"],["else if(a==='to') cpOpen(q);","else if(a==='to') cpOpen(q);else if(a==='cl') clOpen(q);"]];
const W='Pandu bentuk segi empat, kemudian angkat lengan dan kelipkan lampu 3 kali.',w=(p,m)=>p.waitForTimeout(m),seq=async p=>{await p.evaluate("mk6Go('d-seq')");await w(p,1000)},
 tap=(p,t)=>p.evaluate(t=>{const l=[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&b.textContent.trim().startsWith(t));if(!l.length) throw Error('no '+t);l[l.length-1].click()},t),
 ask=async p=>{await seq(p);await tap(p,'+ New');await w(p,400);await tap(p,'Ask Claude');await w(p,500);await p.fill('#clW',W);await p.evaluate("document.activeElement.blur()")},
 clip=(p,t)=>p.evaluate(t=>{window.__clip=t},t),paste=async(p,t)=>{await ask(p);await clip(p,t);await tap(p,'Paste the answer');await w(p,1800)};
const S={
 new:async p=>{await seq(p);await tap(p,'+ New');await w(p,600)},
 menu:async p=>{await seq(p);await p.evaluate("document.querySelector('.sq-mo').click()");await w(p,400)},
 ask:async p=>{await ask(p);await w(p,300)},change:async p=>{await seq(p);await p.evaluate("document.querySelector('.sq-mo').click()");await w(p,300);await tap(p,'Change with Claude');await w(p,500)},
 check:p=>paste(p,A.A1),kept:async p=>{await paste(p,A.A1);await tap(p,'Keep');await w(p,700)},note:p=>paste(p,A.A3),bad:p=>paste(p,A.A2),none:p=>paste(p,'Baik, saya cadangkan model memandu segi empat.')};
const jobs=[];for(const n in S) for(const z in Z){if(only&&!only.includes(n)&&!only.includes(n+'-'+z)) continue;if(/L$/.test(z)&&/^(new|menu)$/.test(n)) continue;jobs.push([n,z])}
let i=0;await Promise.all([1,2,3].map(async()=>{while(i<jobs.length){const [n,z]=jobs[i++],k=n+'-'+z,L=/L$/.test(z);let x;try{x=await page(br,...(L?[Z[z][1],Z[z][0]]:Z[z]),{ui:1,patch});const p=x.p;await S[n](p);if(L){await p.setViewportSize({width:Z[z][0],height:Z[z][1]});await w(p,1500)}
  const o=await p.evaluate(()=>[...document.querySelectorAll('[data-chk],.cl *,.cl-k')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1||(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).display!=='inline'))}).map(e=>e.className+':'+e.textContent.slice(0,30)));
  await p.screenshot({path:'out/'+k+'.png'});console.log(k,JSON.stringify(o),x.err.join('|').slice(0,300))}catch(e){console.log(k,'ERR',String(e).slice(0,300),x?.err)}await x?.ctx.close()}}));
await br.close();

import {browser,page} from './run.mjs';import * as A from './answers.mjs';import fs from 'fs';
const br=await browser(),{p,err}=await page(br,413,924,{full:1});
const r=await p.evaluate(()=>{const T=__t,X=T.pgx,L=__cl,o={cuts:0,acceptedCut:0,crash:0,maxText:0,bigPrompt:0};X.kinds().map(z=>typeof z==='string'?z:z.t||z.type||z[0]).forEach(t=>{const pg=T.cleanPg(X.of(t,null,null).pg),tx=L.text(pg,'Test');o.maxText=Math.max(o.maxText,tx.length);
  for(let i=1;i<12;i++){const c=tx.slice(0,Math.floor((tx.length-4)*i/12));o.cuts++;try{const r=L.parse(c);if(!r.none&&!r.bad.length&&!r.cut) o.acceptedCut++}catch(e){o.crash++;o.e=String(e)}
   const j=tx.split('');for(let k=0;k<6;k++) j[(i*7919+k*104729)%j.length]='(),":x7 \n'[(i+k)%9];try{L.parse(j.join(''))}catch(e){o.crash++;o.e=String(e)}}});return o});
const q=await page(br,413,924,{});const run=await q.p.evaluate(a=>{const T=__t,r=__cl.parse(a),n=T.seqAdd()||null,s=T.C.seq[T.C.seq.length-1];s.pg=r.pg;const nd=T.pgNeeds(r.pg);T.runSeq(s.id);const on=!!T.S.play;return new Promise(z=>{const seen=new Set(),t=setInterval(()=>{try{const h=T.progNow(true);h&&h.t&&seen.add(h.t)}catch(e){}},100);setTimeout(()=>{clearInterval(t);z({bad:r.bad,why:nd.why,started:on,ended:!T.S.play,seen:[...seen]})},17500)})},A.A1);
const plain=await q.p.evaluate(a=>{const L=__cl,x=a.replace(/```/g,'');const b=L.parse(x);return {plainOk:!b.bad.length&&!b.cut,fix:L.fix(L.parse(a.replace('run(C','run(G')))}},A.A1);
console.log(JSON.stringify([r,run,plain,err,q.err],null,1));await br.close();

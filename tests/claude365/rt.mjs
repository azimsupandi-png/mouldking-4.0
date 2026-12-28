import {browser,page} from './run.mjs';import fs from 'fs';
const br=await browser();
for(const o of [{full:1},{},{lego:1},{mi:1}]){const {p,err}=await page(br,413,924,o);
 const r=await p.evaluate(()=>{const T=window.__t,X=T.pgx,K=X.kinds().map(z=>typeof z==="string"?z:z.t||z.type||z[0]||JSON.stringify(z).slice(0,40)),L=window.__cl,out={kinds:K.length,ok:0,fail:[],same:0,len:L.prompt('Drive a square').length,hub:JSON.stringify(T.C.hubT)};
  // numbers written as numbers in "with value" blocks come back as the plain block: the same work, so they are made alike before comparing
  const norm=pg=>{const go=l=>l.map(q=>{q=JSON.parse(JSON.stringify(q));delete q.fo;const w=q.w||{},n=v=>typeof v==='number';
     if(q.t==='vrun'&&n(w.a)&&n(w.b)) q={t:'run',c:q.c,p:w.a,d:w.b,e:0};if(q.t==='vset'&&n(w.a)) q={t:'set',c:q.c,p:w.a};if(q.t==='vdrv'&&n(w.a)&&n(w.b)) q={t:'drive',j:q.j,m:q.o,p:w.a,d:w.b};if(q.t==='vwait'&&n(w.a)) q={t:'wait',d:w.a};if(q.t==='vrep'&&n(w.a)) q={t:'rep',n:w.a,s:q.s};if(q.t==='vturn'&&n(w.a)) q={t:'turn',c:q.c,v:w.a,p:q.p};if(q.t==='vsrv'&&n(w.a)) q={t:'servo',c:q.c,v:w.a};
     if(q.t==='if2') q={t:'if',q:{k:'and',o:q.o,a:q.q,b:q.r},s:q.s};if(q.s) q.s=go(q.s);if(q.x) q.x=go(q.x);return q});
    const ids={};pg.s.forEach((k,i)=>{if(k.h===4) ids[k.id]='D'+i});let s=JSON.stringify(pg.s.map(k=>{const o={...k,s:go(k.s||[])};delete o.x;delete o.y;if(o.a) o.a=o.a.map((a,i)=>({...a,i:'p'+i}));return o}),(k,v)=>k==='k'||typeof v!=='string'?v:/^-?\d+(\.\d+)?$/.test(v)?+v:v);
    // the boxes of an own block have ids of their own
    pg.s.forEach(k=>{if(k.h===4) k.a.forEach((a,i)=>{s=s.split('"w":{"'+a.i+'":').join('"w":{"p'+i+'":').split(',"'+a.i+'":').join(',"'+(a.i==='p'?'p':'p'+i)+'":')})});for(const i in ids) s=s.split('"'+i+'"').join('"'+ids[i]+'"');const srt=v=>Array.isArray(v)?v.map(srt):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,srt(v[k])])):v;return JSON.stringify(srt(JSON.parse(s)))};
  K.forEach(t=>{let x;try{x=X.of(t,null,null)}catch(e){out.fail.push(t+' example '+e);return}if(!x){out.fail.push(t+' none');return}const pg=T.cleanPg(x.pg),tx=L.text(pg,'Test'),r=L.parse('Ok!\n\n```\n'+tx+'\n```\nBye');
    if(r.none||r.bad.length||r.cut){out.fail.push(t+' '+JSON.stringify(r.bad).slice(0,170));return}out.ok++;const a=norm(pg),b=norm(r.pg);if(a===b) out.same++;else{let i=0;while(a[i]===b[i]) i++;out.fail.push(t+' DIFF '+a.slice(Math.max(0,i-50),i+60)+' <> '+b.slice(Math.max(0,i-50),i+60))}});
  return out});
 console.log(JSON.stringify(r,null,1).slice(0,5000),err);
 if(!o.mi&&!o.full){fs.writeFileSync('prompt'+(o.lego?'-lego':'')+'.txt',await p.evaluate(()=>window.__cl.prompt('Pandu bentuk segi empat, kemudian angkat lengan dan kelipkan lampu 3 kali.')))}}
await br.close();

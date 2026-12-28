import {browser} from './run.mjs';import fs from 'fs';const br=await browser(),D='/mnt/project-files/mk6-claude-365/';fs.mkdirSync(D,{recursive:true});
const im=n=>'data:image/png;base64,'+fs.readFileSync('out/'+n+'.png','base64');
const S=[['1-minta-claude',[['new-oppo','Programs, + New: pilih Ask Claude'],['ask-oppo','Taip kemahuan, salin, kemudian tampal jawapan']],'Buka dan salin'],
['2-semak-blok',[['check-oppo','Jawapan jadi blok sebenar. Play belum ada'],['kept-oppo','Selepas Keep, baru ada Play']],'Semak sebelum simpan'],
['3-jawapan-silap',[['bad-oppo','Blok tiada, port tiada, jawapan terputus'],['none-oppo','Teks yang disalin bukan program']],'Bila jawapan silap'],
['4-ubah-program-lama',[['menu-oppo','Menu program: Change with Claude'],['change-oppo','Program lama dihantar sekali. Asalnya kekal']],'Ubah program sedia ada'],
['5-melintang-dan-sempit',[['check-redmi','Redmi Note 14'],['ask-narrow','Skrin sempit 310 px'],['check-oppoL','OPPO, melintang'],['ask-oppoL','OPPO, melintang']],'Saiz lain']];
await Promise.all(S.map(async([f,l,t],i)=>{const five=i===4,p=await (await br.newContext({viewport:{width:five?1500:900,height:800},deviceScaleFactor:1.6})).newPage();
const c=([n,x],w)=>`<figure style="width:${w}px"><figcaption>${x}</figcaption><img src="${im(n)}" style="width:100%"></figure>`;
await p.setContent(`<style>body{margin:0;background:#0d1014;font-family:"DejaVu Sans",Arial,sans-serif;color:#e8e8ea;padding:26px 28px}h1{font-size:25px;color:#ffc400;margin:0 0 18px;border-left:5px solid #ffc400;padding-left:13px}.r{display:flex;gap:28px;align-items:flex-start}figure{margin:0}figcaption{font-size:16px;line-height:1.35;margin-bottom:10px;min-height:${five?22:44}px;display:flex;align-items:flex-end}img{border-radius:16px;border:1px solid #3a414d;display:block;box-sizing:border-box}</style><h1>${i+1}. ${t}</h1><div class=r>${five?c(l[0],300)+c(l[1],300)+'<div style="display:grid;gap:22px">'+c(l[2],760)+c(l[3],760)+'</div>':l.map(x=>c(x,408)).join('')}</div>`);
await p.waitForTimeout(300);await p.screenshot({path:D+f+'.jpg',type:'jpeg',quality:88,fullPage:true})}));await br.close();

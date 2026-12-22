// Build 328 sketch (Dec 22, Azim: "Top panel rebuild. Status 3 hub tak nampak. Buat cadangan, sertakan lakaran sebenar").
// Three ways to show every hub in the top bar once connected (sample: Hub 1 Mi 84%, Hub 2 Mi 88%, Hub 3 C1 46%, all active).
// window.__skOpt: 'A' battery rings, 'B' hub chips, 'C' a hub strip under the top bar.
(function(){
  var H=[{t:'Mi',n:'Mibot',m:'M1',b:84,st:'on'},{t:'Mi',n:'Mibot',m:'M2',b:88,st:'on'},{t:'C1',n:'Mi_Builder_C',m:'M3',b:46,st:'on'}];
  if(window.__skLost){H[1].st='lost'}
  var opt=window.__skOpt||'A';
  function col(h){return h.st!=='on'?'#E24B4A':h.b<=20?'#E24B4A':h.b<=40?'#EF9F27':'#1D9E75'}
  function arc(p){var a=Math.max(4,p*3.6)*Math.PI/180,r=15,x=20+r*Math.sin(a),y=20-r*Math.cos(a);return 'M20 5 A'+r+' '+r+' 0 '+(p>50?1:0)+' 1 '+x.toFixed(2)+' '+y.toFixed(2)}
  var css=document.createElement('style');
  css.textContent='html.skp #v2Pill .p2pr,html.skp #v2Pill .p2nm,html.skp #v2Pill .prings,html.skp #v2Pill .ptx,html.skp #v2Pill .psig,html.skp #v2Pill .pdot,html.skp #v2Pill .phbat{display:none!important}'+
    '.sk-hb{display:inline-flex;align-items:center;gap:6px;flex:none}'+
    '.sk-rg{display:inline-flex;flex-direction:column;align-items:center;flex:none;line-height:1}.sk-rg svg{width:34px;height:34px;display:block}.sk-rg em{font:800 9px var(--f-body);font-style:normal;color:#aab1bb;margin-top:-1px}'+
    '.sk-ch{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:999px;border:1px solid #2f3540;background:#14181f;font:700 12px var(--f-body);color:#e8e8ea;white-space:nowrap}.sk-ch i{width:8px;height:8px;border-radius:50%;flex:none}.sk-ch b{font-weight:800;color:#8a93a0;font-size:11px}'+
    '.sk-ch.lost{border-color:rgba(226,75,74,.7);background:rgba(226,75,74,.14);color:#ffa3a2}'+
    '.sk-st{max-width:1100px;margin:0 auto;display:flex;gap:6px;padding:0 10px 6px;box-sizing:border-box}'+
    '.sk-c{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:4px 8px;border-radius:12px;background:#14181f;border:1px solid #262c35}'+
    '.sk-c .sk-tg{width:26px;height:26px;border-radius:50%;border:2px solid #1D9E75;display:grid;place-items:center;font:800 9px var(--f-body);color:#e8e8ea;flex:none}'+
    '.sk-c .nm{min-width:0;flex:1;display:flex;flex-direction:column;line-height:1.15}.sk-c .nm b{font:700 12px var(--f-body);color:#f0f2f4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sk-c .nm small{font:600 10.5px var(--f-body)}'+
    '.sk-c .bt{flex:none;font:800 13px var(--f-mono,monospace);color:#eef0f2}.sk-c .bar{height:4px;border-radius:2px;background:rgba(150,160,175,.2);margin-top:3px;overflow:hidden}.sk-c .bar i{display:block;height:100%}'+
    '.sk-c .nm b u{text-decoration:none}@media (max-width:560px){.sk-c .nm b u{display:none}.sk-c{gap:5px;padding:4px 6px}.sk-c .bt{font-size:12px}.sk-c .sk-tg{width:24px;height:24px}}@media (max-width:360px){html.skB .sk-ch{padding:0 6px;gap:3px;font-size:11px}html.skB .sk-ch i{display:none}html.skB #v2Pill .pbats{display:none!important}.sk-c .bt,.sk-c .ac{display:none}.sk-c .pc{display:inline!important}}.sk-c .pc{display:none}';
  document.head.appendChild(css);
  function pill(){var pl=document.getElementById('v2Pill');if(!pl||pl.getAttribute('data-st')!=='on') return;
    if(opt==='C'){strip(pl);return}
    document.documentElement.classList.add('skp');if(opt==='B') document.documentElement.classList.add('skB');
    var w=pl.querySelector('.sk-hb');if(w) return;w=document.createElement('span');w.className='sk-hb';
    H.forEach(function(h){
      if(opt==='A'){var r=document.createElement('span');r.className='sk-rg';var c=col(h);
        r.innerHTML='<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="rgba(150,160,175,.25)" stroke-width="4"/><path d="'+arc(h.b)+'" fill="none" stroke="'+c+'" stroke-width="4" stroke-linecap="round"/>'+
          '<text x="20" y="24.5" text-anchor="middle" font-size="12" font-weight="800" fill="'+(h.st!=='on'?'#ff8a89':'#eef0f2')+'">'+(h.st!=='on'?'!':h.b)+'</text></svg><em>'+h.t+'</em>';w.appendChild(r)}
      else{var ch=document.createElement('span');ch.className='sk-ch'+(h.st!=='on'?' lost':'');ch.innerHTML='<i style="background:'+col(h)+'"></i><b></b><span></span>';ch.querySelector('b').textContent=h.t;ch.querySelector('span').textContent=h.st!=='on'?'lost':h.b+'%';w.appendChild(ch)}});
    pl.insertBefore(w,pl.querySelector('.pbats'))}
  function strip(pl){if(document.querySelector('.sk-st')) return;var bar=pl.closest('.bar')||pl.parentNode.parentNode;
    var s=document.createElement('div');s.className='sk-st';
    H.forEach(function(h,k){var c=document.createElement('div');c.className='sk-c';var cl=col(h);
      c.innerHTML='<span class="sk-tg" style="border-color:'+cl+'">'+h.t+'</span><span class="nm"><b></b><small style="color:'+(h.st==='on'?'#5fd3aa':'#ff8a88')+'">'+(h.st==='on'?'<span class="ac">Active</span><span class="pc">'+h.b+'%</span>':'Not found')+'</small><span class="bar"><i style="width:'+h.b+'%;background:'+cl+'"></i></span></span><span class="bt">'+h.b+'%</span>';
      var b=c.querySelector('b');b.textContent='Hub '+(k+1);var u=document.createElement('u');u.textContent=' \u00b7 '+h.n;b.appendChild(u);s.appendChild(c)});
    bar.appendChild(s)}
  setInterval(pill,200);pill();
})();

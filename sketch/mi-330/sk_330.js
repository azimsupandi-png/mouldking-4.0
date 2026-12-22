// Build 330 sketch (Dec 22, Azim picked "Ketiga-tiganya" after the sound study): sound on the Mi hubs.
// 1 Horn widget on the Drive board: one big button, plays the hub's own horn (sound 22), as the official Controller's horn.
// 2 Sounds widget: the hub's 23 named sounds in four groups (Robot, Normal, Dinosaur, Piano); a tap plays one on the hub.
// 3 Speaker volume 0-15 for each Mi hub in Settings > Hubs, with a Test sound button.
// window.__skTab picks the Sounds tab ('robot' default, 'piano'); the sketch draws over two placeholder widgets (k:'b').
(function(){
  var TAB=window.__skTab||'robot';
  var G={robot:[['Speedup',1,'bolt'],['Transform',2,'cube'],['Laser',5,'laser'],['Broken',6,'crack'],['Bomb',7,'bomb'],['Horn',22,'horn'],['Engine',23,'engine']],
    normal:[['Gun',4,'gun'],['Doorbell',12,'bell'],['Sing',3,'note'],['Alarm',13,'siren']],
    dino:[['Angry',8,'dino'],['Breath',9,'dino'],['Play',10,'dino'],['Injured',11,'dino']],
    piano:[['Do',14],['Re',15],['Mi',16],['Fa',17],['So',18],['La',19],['Ti',20],['Do\u2032',21]]};
  var IC={horn:'<path d="M5 13h3l8-5v12l-8-5H5z" fill="currentColor"/><path d="M19 10c1.5 1.2 1.5 4.8 0 6M21.5 8c3 2.5 3 7.5 0 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    bolt:'<path d="M14 3 6 15h6l-2 8 8-12h-6z" fill="currentColor"/>',cube:'<path d="m13 3 8 4.5v9L13 21l-8-4.5v-9z M5 7.5l8 4.5 8-4.5M13 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    laser:'<path d="M3 13h9M14 13h9M13 4v6M13 16v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="13" r="2.5" fill="currentColor"/>',
    crack:'<path d="M5 5h16v16H5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m12 5-2 6 4 2-3 8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    bomb:'<circle cx="11" cy="15" r="7" fill="currentColor"/><path d="M15 9l3-3M18 6l2-1M19 8l2 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    engine:'<path d="M4 10h3l2-3h7l2 3h3v8h-3l-2 2H9l-2-2H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 13h6" stroke="currentColor" stroke-width="1.8"/>',
    gun:'<path d="M3 9h17v4h-7l-2 6H7l1-6H3z" fill="currentColor"/>',bell:'<path d="M7 17V11a6 6 0 0 1 12 0v6l2 2H5z" fill="currentColor"/><circle cx="13" cy="21.5" r="1.8" fill="currentColor"/>',
    note:'<path d="M10 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="18" r="2.6" fill="currentColor"/><circle cx="18" cy="16" r="2.6" fill="currentColor"/>',
    siren:'<path d="M7 19v-6a6 6 0 0 1 12 0v6z" fill="currentColor"/><path d="M5 21h16M13 3v2M5 7l1.5 1.5M21 7l-1.5 1.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    dino:'<path d="M4 20c0-6 3-9 8-9h2l2-5 4 1-1 4h2v3h-4l-1 6h-2v-3h-4l-1 3H7z" fill="currentColor"/>'};
  function svg(k,s){return '<svg viewBox="0 0 26 26" width="'+(s||22)+'" height="'+(s||22)+'" aria-hidden="true">'+(IC[k]||'')+'</svg>'}
  var css=document.createElement('style');css.textContent=
    '.sk-hn{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:4px}'+
    '.sk-hn button{width:min(100%,108px);aspect-ratio:1;max-height:100%;border-radius:50%;border:0;display:grid;place-items:center;color:#1a1300;background:radial-gradient(circle at 35% 30%,#ffe27a,#ffc400 55%,#d99b00);box-shadow:0 0 0 4px rgba(255,196,0,.18),0 6px 14px rgba(0,0,0,.5),inset 0 -4px 0 rgba(0,0,0,.18);font:800 12px var(--f-body);letter-spacing:.06em}'+
    '.sk-hn button span{display:flex;flex-direction:column;align-items:center;gap:2px}.sk-hn small{font:600 10.5px var(--f-body);color:#8a93a0;text-align:center}'+
    '.sk-sb{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:2px 2px 4px}'+
    '.sk-tb{display:flex;gap:4px;padding:3px;border-radius:999px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.sk-tb b{flex:1;text-align:center;padding:4px 2px;border-radius:999px;font:700 11px var(--f-body);color:#8a93a0;white-space:nowrap}.sk-tb b.on{background:#ffc400;color:#1a1300}'+
    '.sk-gr{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:5px;align-content:stretch}'+
    '.sk-t{min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:12px;background:#14181f;box-shadow:inset 0 0 0 1px #2a3039;color:#e8e8ea;font:700 10.5px var(--f-body);padding:4px 2px;overflow:hidden;white-space:nowrap}'+
    '.sk-t svg{color:#ffc400}.sk-t.hit{background:rgba(255,196,0,.16);box-shadow:inset 0 0 0 1.5px #ffc400}'+
    '.sk-pk{flex:1;min-height:96px;display:flex;gap:4px}.sk-pk b{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:6px;border-radius:6px 6px 10px 10px;background:linear-gradient(180deg,#f3f4f6,#cfd3d9);color:#2a2f36;font:800 11px var(--f-body);box-shadow:inset 0 -3px 0 rgba(0,0,0,.15)}.sk-pk b.hit{background:linear-gradient(180deg,#ffe27a,#ffc400)}'+
    '.sk-ft{font:600 10px var(--f-body);color:#8a93a0;text-align:center}'+
    '.sk-vol{margin:8px 0 2px;padding:10px;border-radius:12px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.sk-vol p{margin:0 0 6px;font:700 13px var(--f-body);color:#f0f2f4;display:flex;justify-content:space-between}.sk-vol p b{color:#ffc400;font-family:var(--f-mono)}'+
    '.sk-vr{display:flex;align-items:center;gap:8px}.sk-vr i{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#1a1f27;color:#e8e8ea;font:800 16px var(--f-body);font-style:normal;box-shadow:inset 0 0 0 1px #2f3540}'+
    '.sk-tr{position:relative;flex:1;height:6px;border-radius:3px;background:rgba(150,160,175,.22)}.sk-tr u{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#ffc400}.sk-tr s{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:#f3f4f6;box-shadow:0 2px 6px rgba(0,0,0,.5)}'+
    '.sk-vb{display:flex;align-items:center;gap:8px;margin-top:8px}.sk-vb button{flex:none}.sk-vb small{font:600 11px var(--f-body);color:#8a93a0}';
  document.head.appendChild(css);
  function head(w,t){var h=w.querySelector('.bdw-h span');if(h){[].slice.call(h.childNodes).forEach(function(n){if(n.nodeType===3) n.nodeValue=''});h.insertBefore(document.createTextNode(t),h.firstChild)}
    w.querySelectorAll('.bt-chip,.bdw-h .bdw-chip').forEach(function(x){x.style.display='none'})}
  function board(){var ws=[].slice.call(document.querySelectorAll('#boardGrid .bdw[data-k=b]'));if(ws.length<2||ws[0]._sk) return;
    var h=ws[0],s=ws[1];h._sk=s._sk=1;
    head(h,'Horn \u00b7 Hub 1 (Mi)');var q=h.querySelector('.qbtn');if(q) q.remove();
    var hn=document.createElement('div');hn.className='sk-hn';hn.innerHTML='<button type="button"><span>'+svg('horn',34)+'HORN</span></button><small>Plays the hub\u2019s own horn</small>';h.appendChild(hn);
    head(s,'Sounds \u00b7 Hub 1 (Mi)');q=s.querySelector('.qbtn');if(q) q.remove();
    var sb=document.createElement('div');sb.className='sk-sb';
    sb.innerHTML='<div class="sk-tb">'+[['robot','Robot'],['normal','Normal'],['dino','Dinosaur'],['piano','Piano']].map(function(t){return '<b class="'+(t[0]===TAB?'on':'')+'">'+t[1]+'</b>'}).join('')+'</div>';
    if(TAB==='piano'){sb.innerHTML+='<div class="sk-pk">'+G.piano.map(function(n,k){return '<b class="'+(k===2?'hit':'')+'">'+n[0]+'</b>'}).join('')+'</div>'}
    else sb.innerHTML+='<div class="sk-gr">'+G[TAB].map(function(n,k){return '<span class="sk-t'+(k===2?' hit':'')+'">'+svg(n[2])+n[0]+'</span>'}).join('')+'</div>';
    sb.innerHTML+='<p class="sk-ft">Tap a sound: the hub plays it from its own speaker</p>';s.appendChild(sb)}
  function vol(){var bx=document.getElementById('miBox');if(!bx) return;var V=[10,10,8];
    [].slice.call(bx.querySelectorAll('.mi-hub')).forEach(function(c,k){if(c.querySelector('.sk-vol')) return;var v=V[k]||10;
      var d=document.createElement('div');d.className='sk-vol';
      d.innerHTML='<p>Speaker volume <b>'+v+' / 15</b></p><div class="sk-vr"><i>\u2212</i><span class="sk-tr"><u style="width:'+(v/15*100)+'%"></u><s style="left:'+(v/15*100)+'%"></s></span><i>+</i></div>'+
        '<div class="sk-vb"><button class="btn" type="button">Test sound</button><small>Plays the horn on this hub</small></div>';
      var t=c.querySelector('.lg-top');c.insertBefore(d,t?t.nextSibling:c.firstChild)})}
  setInterval(function(){board();vol()},200);board();vol();
})();

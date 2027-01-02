  /* ---------- build 383 (Azim picked sketch 8 of mk6-lakaran-setara-mocpilot): boards that are ready to drive, and giving a model away ----------
     Four templates made of the 3D controls stand above the plain ones on the New model page. They need nothing but a hub: every control has its channel. */
  var T3=[
    ['t4x4','4x4 truck','Wheel, pedals, gears, 4x4',1,['st','gas','tc'],[{k:'st',c:1,w:1,g:[0,0,16,24]},{k:'pd',c:0,w:2,g:[32,7,16,17]},{k:'mg',c:0,g:[16,11,8,13]},{k:'tc',c:0,g:[16,0,8,11]},{k:'hk',c:0,g:[25,0,6,11]},{k:'dd',c:0,g:[32,1,16,6]},{k:'sl',c:2,g:[24,12,8,5]},{k:'e',w:1,g:[25,17,6,7]}],['Drive','Steering','Lights','Winch','Channel E','Channel F']],
    ['tspo','Sports car','Wheel, pedals, auto gears',3,['st','gas','ag'],[{k:'st',c:1,w:1,g:[0,0,16,24]},{k:'pd',c:0,w:2,g:[32,7,16,17]},{k:'ag',c:0,g:[16,0,8,15]},{k:'dd',c:0,g:[32,1,16,6]},{k:'hk',c:0,g:[25,0,6,11]},{k:'sl',c:2,g:[24,12,8,5]},{k:'e',w:1,g:[25,17,6,7]}],['Drive','Steering','Lights','Channel D','Channel E','Channel F']],
    ['ttow','Tow truck','Joystick, stalk, handbrake',2,['j','hk'],[{k:'j',c:0,d:1,m:'axis',w:1,g:[0,0,18,24]},{k:'hk',c:0,g:[40,0,8,14]},{k:'sl',c:2,g:[19,0,20,9]},{k:'wn',c:3,w:2,r:0,g:[19,10,20,14]},{k:'e',w:1,g:[40,15,8,9]}],['Drive','Steering','Lights','Winch','Channel E','Channel F']],
    ['ttrn','Train','8 notches, forward and back',2,['tn','hk'],[{k:'tn',c:0,g:[0,0,18,24]},{k:'hk',c:0,g:[36,0,12,24]},{k:'dd',c:0,g:[19,1,16,6]},{k:'sl',c:2,g:[19,8,16,8]},{k:'e',w:1,g:[23,16,8,8]}],['Drive','Channel B','Lights','Channel D','Channel E','Channel F']]];
  T3.forEach(function(t){DTPL[t[0]]=t[5].map(function(o){if(C3K[o.k]||C3S[o.k]) o.sk=t[3];return o});V2TPL[t[0]]={name:t[1],ch:t[6],light:[2]}});
  (function(){var g=$('#scrTpl .tp-grid');if(!g) return;var h=nwEl('p','t3-h','Ready to drive, 3D controls'),d=nwEl('div','t3-g'),n=0;
    T3.forEach(function(t){var b=p3Btn('t3-c','<span class="t3-a n'+t[4].length+'"></span><b>'+t[1]+'</b><small>'+t[2]+'</small>',function(){v2NewTpl(t[0])});b.dataset.wiz=t[0];d.appendChild(b)});
    // build 396: the excavator with its machine screen, from here in two taps (it was seven: make an Excavator, then Models, hold, Model settings, Board look)
    [['p','Pro yellow'],['c','Dark carbon']].forEach(function(q){var b=p3Btn('t3-c','<span class="t3-a t3-k"></span><b>Excavator</b><small>'+q[1]+' machine screen</small>',function(){v2NewTpl('exc',q[0])});b.dataset.wiz='exc-'+q[0];d.appendChild(b)});
    g.before(h,d,nwEl('p','t3-h','Start plain'));
    // the pictures only when the page is opened for the first time
    uiEvery(function(){if(n||V2.v!=='tpl') return;n=1;['p','c'].forEach(function(q){var e=d.querySelector('[data-wiz=exc-'+q+'] .t3-a');if(e&&CABS[q]) e.innerHTML='<img src="'+CABS[q].d+'look.webp" alt="">'});T3.forEach(function(t,i){d.children[i].firstChild.innerHTML=t[4].map(function(k){return '<i class="'+k+'">'+(k==='gas'?'<div class="c3 c3s" style="--W:140;--H:310"><div class="c3a" style="--W:140;--H:310">'+c3L({k:'pd',sk:t[3]},'gas','base')+'</div></div>':c3Pic(k,t[3],0))+'</i>'}).join('')})},120)})();

  // ---- giving a model away: one sheet with three ways, from My models and from Model settings ----
  // what goes along: the board, the channels and the programs; never the Bluetooth addresses of the hubs or the address of a WiFi camera
  function shCfg(p){var c=JSON.parse(JSON.stringify(p.cfg||{}));delete c.hubA;delete c.cabu;if(c.cabp==='wifi') delete c.cabp;delete c.st;delete c.fav;(c.board||[]).forEach(function(o){if(o.k==='cam') delete o.url});return c}
  function shJson(p){return JSON.stringify({app:'mk6console',version:3,share:1,profiles:[{name:p.name,label:p.label||'',cfg:shCfg(p)}]})}
  function shFile(p){var fn=v2SafeName(profLbl(p)),json=shJson(p);if(NB&&NB.shareFile){try{NB.shareFile(fn,json,tr('Share model'));return}catch(_){}}shDown(fn,json)}
  function shDown(fn,json){try{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=fn;document.body.appendChild(a);a.click();
      setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);toast('Model saved as '+fn)}catch(_){toast('Could not share the model.')}}
  function shSave(p){var fn=v2SafeName(profLbl(p)),json=shJson(p);if(NB&&NB.exportFile){try{NB.exportFile(fn,json);return}catch(_){}}shDown(fn,json)}
  function shOpen(p){if(!p) return;feedback('tap');var ov=document.createElement('div'),nm=profLbl(p),rows=[['share','Send the file','WhatsApp, Telegram, Quick Share',function(){shFile(p)}],['qr','Give to a phone beside you','It scans a code on this screen',function(){if(p.id!==store.active) switchProfile(p.id);mk6QrShow()}],['file','Save to Files',v2SafeName(nm),function(){shSave(p)}]];
    ov.className='pk-ov';ov.innerHTML='<div class="pk-sh sh383" role="dialog" aria-modal="true"><div class="pk-gr" aria-hidden="true"></div><h3></h3><p>Board, channels and programs. No hub addresses.</p></div>';var sh=ov.firstChild,close=function(){ov.remove()};$('h3',sh).textContent='Share '+nm;sh.setAttribute('aria-label','Share '+nm);
    rows.forEach(function(r){var b=p3Btn('sh-r','<span class="sh-i">'+icoSvg('sh'+r[0])+'</span><span class="sh-t"><b>'+r[1]+'</b><small></small></span>',function(){close();r[3]()});$('small',b).textContent=r[2];sh.appendChild(b)});
    ov.addEventListener('click',function(e){if(e.target===ov) close()});document.body.appendChild(ov);winX(sh,close);winOpen(ov,close)}
  window.mk6ShareModel=function(){shOpen(activeProfile())};
  ICO.shshare='<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>';
  ICO.shqr='<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>';
  ICO.shfile='<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>';

  // ---- the direct link between two phones on one Wi-Fi (PhoneLink.java). Here it only hands over a model that is too big for a code ----
  var PHO={on:null};
  function phHas(){return !!(NB&&NB.phoneHost)}
  window.onPhone=function(w,d){if(PHO.on) try{PHO.on(w,String(d==null?'':d))}catch(e){mk6Err('Phone link',String(e&&e.message||e))}};
  function phStop(){PHO.on=null;try{NB.phoneStop()}catch(_){}}
  function phWhy(w){return w==='wifi'?'Join the same Wi-Fi on both phones, or the hotspot of one of them.':w==='code'?'That code is not right, or it has expired. Look at the other phone.':w==='busy'?'Another phone is already in.':w==='version'?'Update MK6 Console on both phones.':'No answer from the other phone. Are both on the same Wi-Fi?'}
  // the QR holds a web address of the first phone: its own camera app opens it too
  function phUrl(d){var q=d.split(' ');return 'http://'+q[1]+':'+q[2]+'/'+q[0]}
  function phCode(c){return '<span class="ph-c">'+c.split('').map(function(x){return '<i>'+x+'</i>'}).join('')+'</span>'}
  // a big model: this phone waits until the other one has taken it
  function phGive(p,box,st,sh){if(!phHas()) return false;var stop=sh._stop;sh._stop=function(){if(stop) stop();phStop()};box.hidden=false;
    PHO.on=function(w,d){if(w==='ready') libLoad('vendor/qrcode.min.js','qrcode',function(q){if(!q||!PHO.on) return;var u=phUrl(d),qr=q(0,'M');qr.addData(u,'Byte');qr.make();box.innerHTML=qr.createSvgTag({cellSize:4,margin:0,scalable:true});window.mk6QrText=u;st.innerHTML='A big model goes over the Wi-Fi: both phones on the same one. Or type '+phCode(d.split(' ')[0])});
      else if(w==='sent'){feedback('ok');st.textContent='The other phone has the model.'}else if(w==='fail') {box.hidden=true;st.textContent=phWhy(d)+' Or use Share file.'}};
    NB.phoneHost(shJson(p),v2SafeName(profLbl(p)));return true}
  // the other side: a scanned address, a link opened by the camera app, or a typed code
  function phTake(h,p,c,done){PHO.on=function(w,d){if(w==='model'){phStop();done('');window.onSharedModel(d)}else if(w==='fail'||w==='end'){phStop();done(phWhy(d))}else if(w==='join') phJoined(done)};if(h) NB.phoneJoinAt(h,+p,c,phMe());else NB.phoneJoin(c,phMe())}
  function phMe(){try{return String(NB.phoneName&&NB.phoneName()||'Phone')}catch(_){return 'Phone'}}
  function phAddr(t){var m=/^http:\/\/(\d{1,3}(?:\.\d{1,3}){3}):(\d{4,5})\/(\d{6})$/.exec(t||'');return m&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(m[1])?m:null}
  // the camera app of this phone opened MK6 Console with the address: ask first, a web page could have done that too
  window.onPhoneLink=function(h,p,c){if(!phHas()||!phAddr('http://'+h+':'+p+'/'+c)) return;var ov=document.createElement('div');ov.className='pk-ov';ov.innerHTML='<div class="pk-sh sh383" role="dialog" aria-modal="true" aria-label="Another phone"><div class="pk-gr" aria-hidden="true"></div><h3>Join the other phone?</h3><p>Only if you just scanned its code. '+phCode(c)+'</p><button type="button" class="btn pri">Join</button><p class="qs-e" role="alert"></p></div>';
    var sh=ov.firstChild,close=function(){ov.remove()},b=$('.btn',sh);b.addEventListener('click',function(){b.disabled=true;feedback('tap');phTake(h,p,c,function(e){if(!e) close();else{b.disabled=false;$('.qs-e',sh).textContent=e}})});ov.addEventListener('click',function(e){if(e.target===ov) close()});document.body.appendChild(ov);winX(sh,close);winOpen(ov,close)};

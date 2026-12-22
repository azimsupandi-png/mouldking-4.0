  // ---- Build 330 (Azim, Dec 22: sound study, then "Ketiga-tiganya" and "Bina 330" on sketch sketch/mi-330) ----
  // Sound on the Mi Robot Builder hubs (01, 03 and C1; Azim: every hub has a speaker). The hub plays its own stored
  // sounds: 55 02 02 02 n (the official app's MIFireVolumeCommand; its Controller horn is sound 22), and takes a speaker
  // volume 0..15: 55 02 03 00 v (MIVolumeCommand). Sound names and groups as in the official app's sound list.
  // Two board widgets (Horn 'hn', Sounds 'sd', bound to the hub of their channel) and a Speaker volume in the Mi box.
  // (the board can be drawn before this part runs, so the lists are made on first use)
  var SND_G0=null,SND_IC0=null;
  function sndG(){return SND_G0||(SND_G0=[['robot','Robot',[['Speedup',1,'bolt'],['Transform',2,'cube'],['Laser',5,'laser'],['Broken',6,'crack'],['Bomb',7,'bomb'],['Horn',22,'horn'],['Engine',23,'engine']]],
    ['normal','Normal',[['Gun',4,'gun'],['Doorbell',12,'bell'],['Sing',3,'note'],['Alarm',13,'siren']]],
    ['dino','Dinosaur',[['Angry',8,'dino'],['Breath',9,'dino'],['Play',10,'dino'],['Injured',11,'dino']]],
    ['piano','Piano',[['Do',14],['Re',15],['Mi',16],['Fa',17],['So',18],['La',19],['Ti',20],['Do\u2032',21]]]])}
  function sndIc(){return SND_IC0||(SND_IC0={horn:'<path d="M5 13h3l8-5v12l-8-5H5z" fill="currentColor"/><path d="M19 10c1.5 1.2 1.5 4.8 0 6M21.5 8c3 2.5 3 7.5 0 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    bolt:'<path d="M14 3 6 15h6l-2 8 8-12h-6z" fill="currentColor"/>',cube:'<path d="m13 3 8 4.5v9L13 21l-8-4.5v-9z M5 7.5l8 4.5 8-4.5M13 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    laser:'<path d="M3 13h9M14 13h9M13 4v6M13 16v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="13" r="2.5" fill="currentColor"/>',
    crack:'<path d="M5 5h16v16H5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m12 5-2 6 4 2-3 8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    bomb:'<circle cx="11" cy="15" r="7" fill="currentColor"/><path d="M15 9l3-3M18 6l2-1M19 8l2 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    engine:'<path d="M4 10h3l2-3h7l2 3h3v8h-3l-2 2H9l-2-2H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 13h6" stroke="currentColor" stroke-width="1.8"/>',
    gun:'<path d="M3 9h17v4h-7l-2 6H7l1-6H3z" fill="currentColor"/>',bell:'<path d="M7 17V11a6 6 0 0 1 12 0v6l2 2H5z" fill="currentColor"/><circle cx="13" cy="21.5" r="1.8" fill="currentColor"/>',
    note:'<path d="M10 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="18" r="2.6" fill="currentColor"/><circle cx="18" cy="16" r="2.6" fill="currentColor"/>',
    siren:'<path d="M7 19v-6a6 6 0 0 1 12 0v6z" fill="currentColor"/><path d="M5 21h16M13 3v2M5 7l1.5 1.5M21 7l-1.5 1.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    dino:'<path d="M4 20c0-6 3-9 8-9h2l2-5 4 1-1 4h2v3h-4l-1 6h-2v-3h-4l-1 3H7z" fill="currentColor"/>'})}
  function sndSvg(k,s){return '<svg viewBox="0 0 26 26" width="'+(s||22)+'" height="'+(s||22)+'" aria-hidden="true">'+(sndIc()[k]||'')+'</svg>'}
  function sndHubLbl(s){return 'Hub '+(s+1)+' ('+(isC1(s)?'C1':'Mi')+')'}
  // play sound n on the Mi hub in slot s (works while driving; the drive messages are not paused)
  function miSoundPlay(s,n){
    if(!isMi(s)){toast('Sounds play on a Mi Robot Builder hub.');return false}
    if(!S.connected){toast('Connect the hub first.');return false}
    var h=activeSlots().indexOf(s),ok=false;try{ok=!!(NB&&NB.hubSound&&NB.hubSound(h,n))}catch(_){ok=false}
    if(!ok) toast('Not sent: the hub is not ready yet.');else feedback('tap');
    return ok}
  window.mk6MiSound=miSoundPlay;
  // speaker volume per Mi hub (0..15, -1 = not set: the hub keeps its own)
  function miVolOf(s){var v=Array.isArray(C.mivol)?C.mivol[s]:-1;return typeof v==='number'&&v>=0&&v<=15?v:-1}
  function miVolSend(s){var v=miVolOf(s);if(v<0||!S.connected||!isMi(s)) return false;var h=activeSlots().indexOf(s);try{return !!(NB&&NB.hubVolume&&NB.hubVolume(h,v))}catch(_){return false}}
  function miVolSet(s,v){v=Math.max(0,Math.min(15,Math.round(v)));if(!Array.isArray(C.mivol)) C.mivol=HSLOTS.map(function(){return -1});C.mivol[s]=v;save();miVolSend(s)}
  // a hub that connects gets its saved volume once
  var SNDV={}; // (made before the first connect)
  setInterval(function(){if(!S.connected){SNDV={};return}
    activeSlots().forEach(function(s,h){if(!isMi(s)||SNDV[s]||miVolOf(s)<0) return;var d=lgInf(h);if(d&&d.mi&&miVolSend(s)) SNDV[s]=1})},1000);
  (function(){var st=document.createElement('style');st.textContent=
    '.snd-hn{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:4px}'+
    '.snd-hn button{width:min(100%,108px);aspect-ratio:1;max-height:100%;border-radius:50%;border:0;display:grid;place-items:center;color:#1a1300;background:radial-gradient(circle at 35% 30%,#ffe27a,#ffc400 55%,#d99b00);box-shadow:0 0 0 4px rgba(255,196,0,.18),0 6px 14px rgba(0,0,0,.5),inset 0 -4px 0 rgba(0,0,0,.18);font:800 12px var(--f-body);letter-spacing:.06em;cursor:pointer;touch-action:manipulation}'+
    '.snd-hn button:active,.snd-hn button.hit{transform:scale(.96);box-shadow:0 0 0 6px rgba(255,196,0,.35),0 3px 8px rgba(0,0,0,.5),inset 0 -2px 0 rgba(0,0,0,.18)}'+
    '.snd-hn button span{display:flex;flex-direction:column;align-items:center;gap:2px}.snd-hn small{font:600 10.5px var(--f-body);color:#8a93a0;text-align:center}'+
    '.snd-sb{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:2px 2px 4px}'+
    '.snd-tb{display:flex;gap:4px;padding:3px;border-radius:999px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.snd-tb button{flex:1;text-align:center;padding:4px 2px;border:0;border-radius:999px;background:none;font:700 11px var(--f-body);color:#8a93a0;white-space:nowrap;cursor:pointer}.snd-tb button[aria-selected=true]{background:#ffc400;color:#1a1300}'+
    '.snd-gr{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:5px;align-content:stretch}'+
    '.snd-t{min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:12px;background:#14181f;box-shadow:inset 0 0 0 1px #2a3039;color:#e8e8ea;font:700 10.5px var(--f-body);padding:4px 2px;overflow:hidden;white-space:nowrap;cursor:pointer;touch-action:manipulation}'+
    '.snd-t svg{color:#ffc400}.snd-t.hit{background:rgba(255,196,0,.16);box-shadow:inset 0 0 0 1.5px #ffc400}'+
    '.snd-pk{flex:1;min-height:96px;display:flex;gap:4px}.snd-pk button{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:0 0 6px;border:0;border-radius:6px 6px 10px 10px;background:linear-gradient(180deg,#f3f4f6,#cfd3d9);color:#2a2f36;font:800 11px var(--f-body);box-shadow:inset 0 -3px 0 rgba(0,0,0,.15);cursor:pointer;touch-action:manipulation}.snd-pk button.hit{background:linear-gradient(180deg,#ffe27a,#ffc400)}'+
    '.snd-ft{margin:0;font:600 10px var(--f-body);color:#8a93a0;text-align:center}'+
    '.snd-vol{margin:8px 0 2px;padding:10px;border-radius:12px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.snd-vol p{margin:0 0 6px;font:700 13px var(--f-body);color:#f0f2f4;display:flex;justify-content:space-between}.snd-vol p b{color:#ffc400;font-family:var(--f-mono)}'+
    '.snd-vr{display:flex;align-items:center;gap:8px}.snd-vr>button{flex:none;width:30px;height:30px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:#1a1f27;color:#e8e8ea;font:800 16px var(--f-body);box-shadow:inset 0 0 0 1px #2f3540;cursor:pointer}'+
    '.snd-tr{position:relative;flex:1;height:6px;border-radius:3px;background:rgba(150,160,175,.22);touch-action:none;cursor:pointer}.snd-tr:before{content:"";position:absolute;left:0;right:0;top:-14px;bottom:-14px}.snd-tr u{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#ffc400}.snd-tr s{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:#f3f4f6;box-shadow:0 2px 6px rgba(0,0,0,.5)}'+
    '.snd-vb{display:flex;align-items:center;gap:8px;margin-top:8px}.snd-vb button{flex:none}.snd-vb small{font:600 11px var(--f-body);color:#8a93a0}';
    document.head.appendChild(st)})();
  function sndHit(b){b.classList.add('hit');setTimeout(function(){b.classList.remove('hit')},320)}
  // the two board widgets; it.c is a channel of the hub they play on
  function sndWidget(el,it,w){
    var s=Math.floor(it.c/PER);
    bdHead(el,(it.k==='hn'?'Horn':'Sounds')+' \u00b7 '+sndHubLbl(s),it,false);
    if(it.k==='hn'){
      var hn=document.createElement('div');hn.className='snd-hn';
      var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Horn: plays the hub\u2019s own horn');b.innerHTML='<span>'+sndSvg('horn',34)+'HORN</span>';
      b.addEventListener('pointerdown',function(e){e.stopPropagation()});
      b.addEventListener('click',function(){if(bdEditing) return;sndHit(b);miSoundPlay(s,22)});
      var sm=document.createElement('small');sm.textContent='Plays the hub\u2019s own horn';
      hn.appendChild(b);hn.appendChild(sm);el.appendChild(hn);w.hn=b;return}
    var sb=document.createElement('div');sb.className='snd-sb';
    var tb=document.createElement('div');tb.className='snd-tb';tb.setAttribute('role','tablist');tb.setAttribute('aria-label','Sound groups');
    var body=document.createElement('div');body.style.cssText='flex:1;min-height:0;display:flex';
    var tab=sndG().some(function(g){return g[0]===it.t})?it.t:'robot';
    function paint(){
      [].slice.call(tb.children).forEach(function(x){x.setAttribute('aria-selected',String(x.getAttribute('data-t')===tab))});
      body.innerHTML='';var g=sndG().filter(function(q){return q[0]===tab})[0];
      var box=document.createElement('div');box.className=tab==='piano'?'snd-pk':'snd-gr';box.style.flex='1';
      g[2].forEach(function(n){var t=document.createElement('button');t.type='button';t.className=tab==='piano'?'':'snd-t';t.setAttribute('data-n',n[1]);
        t.innerHTML=(tab==='piano'?'':sndSvg(n[2]));t.appendChild(document.createTextNode(n[0]));t.setAttribute('aria-label',n[0]+' (sound '+n[1]+')');
        t.addEventListener('pointerdown',function(e){e.stopPropagation()});
        t.addEventListener('click',function(){if(bdEditing) return;sndHit(t);miSoundPlay(s,n[1])});box.appendChild(t)});
      body.appendChild(box)}
    sndG().forEach(function(g){var t=document.createElement('button');t.type='button';t.setAttribute('role','tab');t.setAttribute('data-t',g[0]);t.textContent=g[1];
      t.addEventListener('pointerdown',function(e){e.stopPropagation()});
      t.addEventListener('click',function(){tab=g[0];if(it.t!==tab){it.t=tab;save()}paint()});tb.appendChild(t)});
    var ft=document.createElement('p');ft.className='snd-ft';ft.textContent='Tap a sound: the hub plays it from its own speaker';
    sb.appendChild(tb);sb.appendChild(body);sb.appendChild(ft);el.appendChild(sb);paint();w.sd=sb}
  // Settings > Hubs, Mi box: Speaker volume for each Mi hub (as sketched)
  function miVolBox(card,s,ok){
    var v=miVolOf(s),shown=v<0?10:v,d=document.createElement('div');d.className='snd-vol';
    d.innerHTML='<p>Speaker volume <b></b></p><div class="snd-vr"><button type="button" aria-label="Quieter">\u2212</button><span class="snd-tr" role="slider" aria-label="Speaker volume" aria-valuemin="0" aria-valuemax="15" tabindex="0"><u></u><s></s></span><button type="button" aria-label="Louder">+</button></div>'+
      '<div class="snd-vb"><button class="btn" type="button">Test sound</button><small>Plays the horn on this hub</small></div>';
    var lab=d.querySelector('p b'),tr=d.querySelector('.snd-tr'),fill=tr.querySelector('u'),knob=tr.querySelector('s'),bs=d.querySelectorAll('.snd-vr>button');
    function show(x){lab.textContent=x+' / 15';var p=(x/15*100)+'%';fill.style.width=p;knob.style.left=p;tr.setAttribute('aria-valuenow',String(x))}
    show(shown);
    function put(x){x=Math.max(0,Math.min(15,x));shown=x;show(x);miVolSet(s,x)}
    bs[0].addEventListener('click',function(){put(shown-1)});bs[1].addEventListener('click',function(){put(shown+1)});
    var drag=false;function at(e){var r=tr.getBoundingClientRect();return Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*15)}
    tr.addEventListener('pointerdown',function(e){drag=true;MI.vdrag=true;try{tr.setPointerCapture(e.pointerId)}catch(_){}shown=at(e);show(shown)});
    tr.addEventListener('pointermove',function(e){if(drag){shown=at(e);show(shown)}});
    var end=function(){if(!drag) return;drag=false;MI.vdrag=false;put(shown)};tr.addEventListener('pointerup',end);tr.addEventListener('pointercancel',end);
    tr.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();put(shown-1)}else if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();put(shown+1)}});
    d.querySelector('.snd-vb button').addEventListener('click',function(){miSoundPlay(s,22)});
    var t=card.querySelector('.lg-top');card.insertBefore(d,t?t.nextSibling:card.firstChild)}

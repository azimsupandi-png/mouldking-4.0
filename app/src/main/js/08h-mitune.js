  // ---- Build 331 (Azim, Dec 22: deep dive, "Lakar 331", then "A · Jalur lagu" on sketch sketch/mi-331) ----
  // The Mi hub's MIDI sounds, which only a short program can play (official app op 0x2B): 47 drums (General MIDI notes
  // 35..81 on channel 9) and 9 instruments x 21 notes (MIDI 48..83). Two board widgets, Drums 'dk' and Music 'mu', bound
  // to the hub of their channel: taps fill a tune strip (8 hits / 20 notes), Play sends it as one program (NB.hubTune).
  // Each Play replaces the program saved on the hub. (lists made on first use: the board can be drawn before this part)
  var TUNE_D0=null;
  function tuneDrums(){return TUNE_D0||(TUNE_D0=[['kit','Kit',[['Bass drum',35,'Bass'],['Bass drum 2',36,'Bass 2'],['Side stick',37,'Stick'],['Snare',38,'Snare'],['Hand clap',39,'Clap'],['E-snare',40,'E-snr']]],
    ['toms','Toms',[['Floor low',41,'Floor'],['Floor high',43,'Floor 2'],['Low tom',45,'Tom lo'],['Low-mid',47,'Tom lm'],['Hi-mid',48,'Tom hm'],['High tom',50,'Tom hi']]],
    ['cym','Cymbal',[['Hi-hat',42,'Hat'],['Pedal hat',44,'Pedal'],['Open hat',46,'Open'],['Crash',49,'Crash'],['Ride',51,'Ride'],['China',52,'China'],['Ride bell',53,'Bell'],['Splash',55,'Splash'],['Crash 2',57,'Crash 2'],['Ride 2',59,'Ride 2']]],
    ['latin','Latin',[['Bongo hi',60,'Bongo'],['Bongo lo',61,'Bongo lo'],['Conga mute',62,'Conga m'],['Conga open',63,'Conga'],['Conga lo',64,'Conga lo'],['Timbale hi',65,'Timb hi'],['Timbale lo',66,'Timb lo'],['Agogo hi',67,'Agogo'],['Agogo lo',68,'Agogo lo']]],
    ['more','More',[['Tambourine',54,'Tamb'],['Cowbell',56,'Cowbell'],['Vibraslap',58,'Vibra'],['Cabasa',69,'Cabasa'],['Maracas',70,'Maracas'],['Whistle',71,'Whistle'],['Long whistle',72,'Whistle 2'],['Guiro',73,'Guiro'],['Long guiro',74,'Guiro 2'],['Claves',75,'Claves'],['Block hi',76,'Block'],['Block lo',77,'Block lo'],['Cuica mute',78,'Cuica'],['Cuica open',79,'Cuica 2'],['Triangle',80,'Tri'],['Triangle open',81,'Tri 2']]]])}
  function tuneDrumShort(n){var o='';tuneDrums().forEach(function(g){g[2].forEach(function(p){if(p[1]===n) o=p[2]})});return o||String(n)}
  function tuneIns(){return ['Piano','Music box','Bass','Guitar','Sax','Piccolo','Xylophone','Violin','Harp']}
  function tuneKeys(){return ['Do','Re','Mi','Fa','So','La','Ti']}
  function tuneNotes(){return [48,50,52,53,55,57,59,60,62,64,65,67,69,71,72,74,76,77,79,81,83]}
  function tuneNoteName(m){var i=tuneNotes().indexOf(m);return i<0?String(m):tuneKeys()[i%7]}
  var TUNE_BUSY={}; // hub slot -> until (ms) while a tune goes up and plays (used only after a tap, when this part has run)
  // send the strip of the widget to the Mi hub in slot s as one program; drums 0.3 s and notes 0.4 s a step
  function miTunePlay(s,it,btn,done){
    if(!isMi(s)){toast('Drums and music play on a Mi Robot Builder hub.');return}
    if(!S.connected){toast('Connect the hub first.');return}
    var q=Array.isArray(it.q)?it.q:[];if(!q.length){toast(it.k==='dk'?'Tap pads to fill the beat first.':'Tap keys to write the tune first.');return}
    if((TUNE_BUSY[s]||0)>Date.now()){toast('The hub is still playing the last tune.');return}
    var csv=q.map(function(v){return it.k==='dk'?'d'+v:'i'+(it.n||0)+':'+v}).join(','),h=activeSlots().indexOf(s),ms=-1;
    try{ms=NB&&NB.hubTune?+NB.hubTune(h,csv,it.k==='dk'?3:4):-1}catch(_){ms=-1}
    if(ms===-2){toast('Stop driving first: the tune goes to the hub as a short program.');return}
    if(!(ms>0)){toast('Not sent: the hub is not ready yet.');return}
    feedback('tap');TUNE_BUSY[s]=Date.now()+ms;
    if(!C.mitunew){C.mitunew=1;save();toast('Sending the tune as a short program. It replaces the program saved on the hub.',4500)}
    else toast('Sending the tune to the hub\u2026');
    btn.disabled=true;btn.lastChild.nodeValue=' Playing';
    setTimeout(function(){btn.disabled=false;btn.lastChild.nodeValue=' Play';if(done) done()},ms)}
  window.mk6MiTune=miTunePlay;
  (function(){var st=document.createElement('style');st.textContent=
    '.tn-w{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:2px 2px 4px;overflow:hidden}'+
    '.tn-tb{display:flex;gap:3px;padding:3px;border-radius:999px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.tn-tb button{flex:1;text-align:center;padding:4px 1px;border:0;border-radius:999px;background:none;font:700 11px var(--f-body);color:#8a93a0;white-space:nowrap;cursor:pointer}.tn-tb button[aria-selected=true]{background:#ffc400;color:#1a1300}'+
    '.tn-pd{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:5px;align-content:start;overflow:hidden}'+
    '.tn-p{min-height:40px;display:flex;align-items:center;justify-content:center;text-align:center;border:0;border-radius:10px;background:radial-gradient(circle at 50% 30%,#232a35,#14181f);box-shadow:inset 0 0 0 1px #2f3743;color:#e8e8ea;font:700 10.5px var(--f-body);padding:3px;line-height:1.15;cursor:pointer;touch-action:manipulation}'+
    '.tn-p.hit{background:radial-gradient(circle at 50% 30%,#5a4a12,#2a2208);box-shadow:inset 0 0 0 1.5px #ffc400;color:#ffe27a}'+
    '.tn-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.tn-sel{position:relative;flex:1 1 150px;display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:10px;background:#14181f;box-shadow:inset 0 0 0 1px #2a3039;color:#f0f2f4;font:700 12px var(--f-body)}.tn-sel em{font-style:normal;color:#8a93a0;font-weight:600;margin-right:6px}'+
    '.tn-sel select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}'+
    '.tn-oc{display:flex;gap:3px;padding:3px;border-radius:999px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.tn-oc button{padding:4px 8px;border:0;border-radius:999px;background:none;font:700 11px var(--f-body);color:#8a93a0;cursor:pointer}.tn-oc button[aria-pressed=true]{background:#ffc400;color:#1a1300}'+
    '.tn-pk{flex:1;min-height:70px;display:flex;gap:4px}.tn-pk button{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:0 0 6px;border:0;border-radius:6px 6px 10px 10px;background:linear-gradient(180deg,#f3f4f6,#cfd3d9);color:#2a2f36;font:800 11px var(--f-body);box-shadow:inset 0 -3px 0 rgba(0,0,0,.15);cursor:pointer;touch-action:manipulation}.tn-pk button.hit{background:linear-gradient(180deg,#ffe27a,#ffc400)}'+
    '.tn-tn{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:5px;border-radius:12px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}'+
    '.tn-st{flex:1 1 200px;min-width:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(40px,1fr));gap:3px}.tn-st button{min-width:0;height:26px;padding:0;border:0;border-radius:7px;display:grid;place-items:center;font:700 9.5px var(--f-body);color:#1a1300;background:#ffc400;white-space:nowrap;overflow:hidden;cursor:pointer}.tn-st button.e{background:transparent;box-shadow:inset 0 0 0 1px #2f3743;color:#5c6470;cursor:default}'+
    '.tn-ac{flex:none;display:flex;gap:6px;margin-left:auto}.tn-pl{flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:#2fd17a;color:#04170c;font:800 12px var(--f-body);display:flex;align-items:center;gap:5px;cursor:pointer}.tn-pl:disabled{opacity:.6}'+
    '.tn-cl{flex:none;width:30px;height:30px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:#1a1f27;color:#c9ced6;font:800 13px var(--f-body);box-shadow:inset 0 0 0 1px #2f3540;cursor:pointer}'+
    '.tn-ft{margin:0;font:600 10px var(--f-body);color:#8a93a0;text-align:center}';
    document.head.appendChild(st)})();
  function tuneHit(b){b.classList.add('hit');setTimeout(function(){b.classList.remove('hit')},320)}
  function tuneStop(b){b.addEventListener('pointerdown',function(e){e.stopPropagation()})}
  // the strip with Clear and Play under the pads or keys
  function tuneStrip(sb,it,s,max,name){
    var tn=document.createElement('div');tn.className='tn-tn';
    var st=document.createElement('span');st.className='tn-st';
    var ac=document.createElement('span');ac.className='tn-ac';
    var cl=document.createElement('button');cl.type='button';cl.className='tn-cl';cl.textContent='\u2715';cl.setAttribute('aria-label','Clear');
    var pl=document.createElement('button');pl.type='button';pl.className='tn-pl';pl.appendChild(document.createTextNode('\u25b6'));pl.appendChild(document.createTextNode(' Play'));
    [cl,pl].forEach(tuneStop);ac.appendChild(cl);ac.appendChild(pl);tn.appendChild(st);tn.appendChild(ac);
    var ft=document.createElement('p');ft.className='tn-ft';
    function paint(){var q=Array.isArray(it.q)?it.q:[],n=Math.max(8,Math.min(max,q.length+1));st.innerHTML='';
      for(var k=0;k<n;k++){var b=document.createElement('button');b.type='button';tuneStop(b);
        if(k<q.length){b.textContent=name(q[k]);b.setAttribute('aria-label','Step '+(k+1)+': '+name(q[k])+' (tap to take out)');
          (function(i){b.addEventListener('click',function(){if(bdEditing) return;it.q.splice(i,1);save();paint()})})(k)}
        else{b.className='e';b.textContent=String(k+1);b.tabIndex=-1;b.setAttribute('aria-hidden','true')}
        st.appendChild(b)}
      ft.textContent=it.k==='dk'?q.length+(q.length===1?' hit':' hits')+' \u00b7 tap pads to fill the beat, then Play':q.length+' of '+max+' notes \u00b7 tap keys to write the tune, then Play'}
    cl.addEventListener('click',function(){if(bdEditing) return;it.q=[];save();paint()});
    pl.addEventListener('click',function(){if(bdEditing) return;miTunePlay(s,it,pl)});
    sb.appendChild(tn);sb.appendChild(ft);paint();
    return function(v){if(!Array.isArray(it.q)) it.q=[];if(it.q.length>=max){toast(it.k==='dk'?'The beat is full (8 hits): tap a hit to take it out, or Play.':'The tune is full (20 notes): tap a note to take it out, or Play.');return}it.q.push(v);save();paint()}}
  function tuneWidget(el,it,w){
    var s=Math.floor(it.c/PER);
    bdHead(el,(it.k==='dk'?'Drums':'Music')+' \u00b7 '+sndHubLbl(s),it,false);
    var sb=document.createElement('div');sb.className='tn-w';el.appendChild(sb);
    if(it.k==='dk'){
      var tb=document.createElement('div');tb.className='tn-tb';tb.setAttribute('role','tablist');tb.setAttribute('aria-label','Drum groups');
      var pd=document.createElement('div');pd.className='tn-pd';
      var tab=tuneDrums().some(function(g){return g[0]===it.t})?it.t:'kit',add=null;
      sb.appendChild(tb);sb.appendChild(pd);
      function paint(){[].slice.call(tb.children).forEach(function(x){x.setAttribute('aria-selected',String(x.getAttribute('data-t')===tab))});
        pd.innerHTML='';tuneDrums().filter(function(g){return g[0]===tab})[0][2].forEach(function(p){
          var b=document.createElement('button');b.type='button';b.className='tn-p';b.textContent=p[0];b.setAttribute('data-n',p[1]);tuneStop(b);
          b.addEventListener('click',function(){if(bdEditing) return;tuneHit(b);add(p[1])});pd.appendChild(b)})}
      tuneDrums().forEach(function(g){var t=document.createElement('button');t.type='button';t.setAttribute('role','tab');t.setAttribute('data-t',g[0]);t.textContent=g[1];tuneStop(t);
        t.addEventListener('click',function(){tab=g[0];if(it.t!==tab){it.t=tab;save()}paint()});tb.appendChild(t)});
      add=tuneStrip(sb,it,s,8,tuneDrumShort);paint();w.dk=sb;return}
    var row=document.createElement('div');row.className='tn-row';
    var sel=document.createElement('span');sel.className='tn-sel';
    var lab=document.createElement('span');lab.innerHTML='<em>Instrument</em>';var nm=document.createTextNode(tuneIns()[it.n||0]);lab.appendChild(nm);
    var sl=document.createElement('select');sl.setAttribute('aria-label','Instrument');tuneIns().forEach(function(x,i){var o=document.createElement('option');o.value=String(i);o.textContent=x;sl.appendChild(o)});sl.value=String(it.n||0);
    sl.addEventListener('change',function(){it.n=+sl.value||0;nm.nodeValue=tuneIns()[it.n];save()});tuneStop(sl);
    sel.appendChild(lab);sel.appendChild(document.createTextNode('\u25be'));sel.appendChild(sl);
    var oc=document.createElement('span');oc.className='tn-oc';var o=it.o===0||it.o===2?it.o:1;
    var pk=document.createElement('div');pk.className='tn-pk';
    ['Low','Mid','High'].forEach(function(x,i){var b=document.createElement('button');b.type='button';b.textContent=x;b.setAttribute('aria-pressed',String(i===o));tuneStop(b);
      b.addEventListener('click',function(){o=i;if(it.o!==o){it.o=o;save()}[].slice.call(oc.children).forEach(function(y,j){y.setAttribute('aria-pressed',String(j===o))})});oc.appendChild(b)});
    row.appendChild(sel);row.appendChild(oc);sb.appendChild(row);sb.appendChild(pk);
    var add2=tuneStrip(sb,it,s,20,tuneNoteName);
    tuneKeys().forEach(function(k,i){var b=document.createElement('button');b.type='button';b.textContent=k;tuneStop(b);
      b.addEventListener('click',function(){if(bdEditing) return;tuneHit(b);add2(tuneNotes()[o*7+i])});
      b.setAttribute('aria-label',k);pk.appendChild(b)});
    w.mu=sb}

  /* ---------- Sticks ---------- */
  var TILT={g:[0,0],has:false,zero:null,ang:null,deg:0}, BD_TILT={cur:null};
  window.onTilt=function(x,y,ang,z){TILT.g=[+x||0,+y||0];TILT.has=true;TILT.ang=ang;shkIn(+x||0,+y||0,+z||0)};
  // build 360: "phone is shaken": three hard jerks within a second. One knock, picking the phone up or its own vibration is not a shake.
  var SHK={g:null,p:[],on:0};
  function shkIn(x,y,z){var n=performance.now(),g=SHK.g;if(!g||n-SHK.t>1000){SHK.g=[x,y,z];SHK.t=n;SHK.p=[];return}var k=Math.min(1,(n-SHK.t)/300);SHK.t=n;
    var d=Math.hypot(x-g[0],y-g[1],z-g[2]);SHK.g=[g[0]+(x-g[0])*k,g[1]+(y-g[1])*k,g[2]+(z-g[2])*k];if(d<8) return;
    SHK.p=SHK.p.filter(function(t){return n-t<1000});if(!SHK.p.length||n-SHK.p[SHK.p.length-1]>=90) SHK.p.push(n);if(SHK.p.length>=3){SHK.on=n;SHK.p=[n]}}
  function qShaken(){return !!SHK.on&&performance.now()-SHK.on<400}
  function gyroAny(){return !!(C.board&&C.board.some(function(o){return o.k==='st'&&o.gy}))}
  function tiltNative(){ if(NB&&NB.tilt){try{NB.tilt(!!((C.tilt&&C.tilt.on)||gyroAny()||(S.play&&S.play.pg&&S.play.pg.tilt)||(PGE&&PGE.el&&(PGE.sp||PGE.see&&PGE.see.tilt))))}catch(e){}} }
  /* Build 368 (Azim: "lock page tilt steering tidak berfungsi. Dashboard landscape ambil alih bila phone diputar"): while the Tilt steering
     page is in view the screen stays upright, and it is given back to the phone as soon as the page is left. Only this page, and nothing
     else: 367 also held the screen while a stick was touched and while a program ran, and was wrong about which way the phone lay.
     The page exists upright only, so opened while the board shows sideways it waits until the phone is upright. */
  var ROT={on:false,ang:0};
  function rotSync(){
    var w=typeof V2!=='undefined'&&!!V2&&V2.v==='m-tilt'&&!R2.classList.contains('dash');
    if(w!==ROT.on){ROT.on=w;ROT.ang=0;if(NB&&NB.orient){try{NB.orient(w?'tall':'auto')}catch(e){}}}
    if(w&&TILT.has&&Math.hypot(TILT.g[0],TILT.g[1])>=3) ROT.ang=rotAng(ROT.ang);
  }
  // Which way Android would turn the board for the way the phone lies now: 0 upright, 90 or 270 on its side (as Android, not before the
  // phone is well past the middle). The held page reads the tilt that way, so its needle and Set centre are what the board does in the same hold.
  function rotAng(now){
    var d=Math.atan2(TILT.g[0],TILT.g[1])*180/Math.PI,q=now===90?90:now===270?-90:0;
    return Math.abs(d)>135||Math.abs(d-q)<=67?now:Math.abs(d)<45?0:d>0?90:270;
  }
  if(typeof window.addEventListener==='function'){
    window.addEventListener('devicemotion',function(e){
      var a=e&&e.accelerationIncludingGravity;
      if(!a||a.x==null||a.y==null) return;
      TILT.g=[a.x,a.y];TILT.has=true;shkIn(a.x,a.y,a.z||0);
    },{passive:true});
  }
  function tiltAngle(){
    var ang=0;
    if(ROT.on) ang=ROT.ang;
    else if(TILT.ang!==null&&TILT.ang!==undefined) ang=+TILT.ang;
    else try{ang=(typeof screen!=='undefined'&&screen.orientation&&screen.orientation.angle)||window.orientation||0}catch(e){}
    ang=((ang%360)+360)%360;
    var gx=TILT.g[0], gy=TILT.g[1], sx, sy;
    // build 368: 90 and 270 were each other's (half a turn off), so a centre set upright gave full steering with the phone sideways
    if(ang===90){sx=-gy;sy=gx}else if(ang===180){sx=-gx;sy=-gy}else if(ang===270){sx=gy;sy=-gx}else{sx=gx;sy=gy}
    if(Math.hypot(sx,sy)<3) return null;
    return Math.atan2(sx,sy)*180/Math.PI;
  }
  function tiltActive(){return !!(C.tilt&&C.tilt.on&&TILT.has)}
  function tiltVal(sn,dz){
    var a=tiltAngle();
    if(a===null) return 0;
    if(C.tilt.c0!=null) TILT.zero=C.tilt.c0;else if(TILT.zero===null) TILT.zero=a;
    var d=a-TILT.zero;
    while(d>180) d-=360;
    while(d<-180) d+=360;
    TILT.deg=C.tilt.inv?d:-d;
    var sv=sn||C.tilt.sens, v=-d/sv;
    if(C.tilt.inv) v=-v;
    v=Math.max(-1,Math.min(1,v));
    if(dz===undefined) return tiltShape(v,sv);
    // custom dead zone in degrees: nothing inside it, then a smooth start so the value does not jump
    var dd=Math.min(.9,dz/sv),av=Math.abs(v);
    return av<=dd?0:(v<0?-1:1)*(av-dd)/(1-dd);
  }
  // Tilt steering's own response: dead zone in degrees with a smooth start, then expo for fine control near the centre
  function tiltShape(v,sv){var dd=Math.min(.9,(C.tilt.dz||0)/sv),av=Math.abs(v);if(av<=dd) return 0;var m=(av-dd)/(1-dd),ex=(C.tilt.ex||0)/100;return (v<0?-1:1)*((1-ex)*m+ex*m*m*m)}
  // what the card shows: tilt in degrees from the centre (fixed centre, the centre of the current hold, or upright) and the steering it gives
  function tiltPreview(){var a=tiltAngle();if(a===null) return null;var z=C.tilt.c0!=null?C.tilt.c0:(TILT.touch&&TILT.zero!==null?TILT.zero:0),d=a-z;
    while(d>180) d-=360;while(d<-180) d+=360;var D=C.tilt.inv?d:-d,sv=C.tilt.sens;return {deg:D,v:tiltShape(Math.max(-1,Math.min(1,D/sv)),sv)}}
  function tiltStep(){
    var held=false;rotSync();
    if(BD_TILT.cur&&(BD_TILT.cur.st?TILT.has:tiltActive())){
      var bt=BD_TILT.cur, tv=bt.st?tiltVal(bt.it.gs||undefined,bt.it.gz===undefined?3:bt.it.gz):tiltVal();
      if(bt.st){
        // Steering wheel with gyro on: the phone's tilt turns the wheel while it is held.
        var gv=Math.round(tv*20)*5;noteInput();
        if(gv!==bt.last){bt.last=gv;dialBuzz()}
        setT(bt.c,wOut(bt.it,gv),false);
      }else if(bt.sl){setT(bt.c,tv*100,true);if(bt.r) bt.r.value=String(Math.round(tv*100))}
      else applyJoy(bt,tv,bt.y||0);
      held=true;
    }
    TILT.touch=held;
    tiltStatus();
  }
  function tiltStatus(){
    var el=tlSt;
    if(!el) return;
    var on=!!(C.tilt&&C.tilt.on), deg=TILT.touch?Math.max(-120,Math.min(120,TILT.deg)):0, tr='rotate('+deg.toFixed(1)+'deg)';
    if(on&&typeof V2!=='undefined'&&V2&&V2.v==='m-tilt') tlxPaint();
    var t='';
    if(C.tilt&&C.tilt.on){
      if(!TILT.has) t='Tilt sensor: no data yet';
      else if(TILT.touch) t='Tilt: '+Math.round(TILT.deg)+'\u00b0';
      else t='Tilt sensor is ready. Touch and hold a joystick or slider, then tilt the phone.';
    }
    if(el.textContent!==t) el.textContent=t;
  }
  // ---- Tilt card: live LED gauge and response curve ----
  // The gauge face is built once; every animation frame only moves the pointer, recolours the LEDs and updates the numbers.
  var TLX={k:'',ck:'',raf:0,d:0,v:0,seg:[],lit:[],has:null};
  function tlxCol(f){return f>.8?'#E24B4A':f>.55?'#EF9F27':'#1D9E75'}
  var TLC=160,TLY=168,TLR=132;
  function tlxBuild(){var g=$('#tlGauge');if(!g) return false;var sv=C.tilt.sens,key=sv+'|'+store.prefs.lang;if(TLX.k===key&&g.firstChild) return true;TLX.k=key;
    var cx=TLC,cy=TLY,R=TLR,o='<defs><linearGradient id="tgM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset=".3" stop-color="#9aa3b0"/><stop offset=".55" stop-color="#2b303a"/><stop offset=".8" stop-color="#6b7280"/><stop offset="1" stop-color="#c9ced6"/></linearGradient><radialGradient id="tgF" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="#1b1f26"/><stop offset=".7" stop-color="#0d1014"/><stop offset="1" stop-color="#07090c"/></radialGradient><linearGradient id="tgT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#ffd21a"/><stop offset="1" stop-color="#e09a00"/></linearGradient><filter id="tgG" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    function arc(r){return 'M'+(cx-r)+' '+cy+' A'+r+' '+r+' 0 0 1 '+(cx+r)+' '+cy}
    o+='<path d="'+arc(R+12)+' Z" fill="url(#tgF)"/><path d="'+arc(R+12)+'" fill="none" stroke="url(#tgM)" stroke-width="8" stroke-linecap="round"/>';
    for(var i=0;i<33;i++){var a=Math.PI+Math.PI*i/32;o+='<line class="tls" x1="'+(cx+Math.cos(a)*(R-18)).toFixed(1)+'" y1="'+(cy+Math.sin(a)*(R-18)).toFixed(1)+'" x2="'+(cx+Math.cos(a)*(R-2)).toFixed(1)+'" y2="'+(cy+Math.sin(a)*(R-2)).toFixed(1)+'" stroke-width="6.5" stroke-linecap="round"/>'}
    [-1,1].forEach(function(s){var fa=Math.PI*1.5+s*sv*Math.PI/180;o+='<line x1="'+(cx+Math.cos(fa)*(R+6)).toFixed(1)+'" y1="'+(cy+Math.sin(fa)*(R+6)).toFixed(1)+'" x2="'+(cx+Math.cos(fa)*(R+20)).toFixed(1)+'" y2="'+(cy+Math.sin(fa)*(R+20)).toFixed(1)+'" stroke="#E24B4A" stroke-width="3" stroke-linecap="round"/><text x="'+(cx+Math.cos(fa)*(R+30)).toFixed(1)+'" y="'+(cy+Math.sin(fa)*(R+30)+4).toFixed(1)+'" font-size="11" font-weight="700" text-anchor="middle" fill="#ff8a88">'+sv+'°</text>'});
    // pointer: a glowing yellow triangle just inside the LED ring, pointing at it
    o+='<g id="tgP" transform="rotate(0 '+cx+' '+cy+')"><path d="M'+cx+' '+(cy-R+22)+' L'+(cx+10)+' '+(cy-R+42)+' L'+(cx-10)+' '+(cy-R+42)+' Z" fill="url(#tgT)" stroke="#fff6c2" stroke-width="1.2" stroke-linejoin="round" filter="url(#tgG)"/></g>';
    o+='<text id="tgD" x="'+cx+'" y="'+(cy-30)+'" font-size="40" font-weight="700" text-anchor="middle" font-family="Barlow Condensed,sans-serif"></text><text id="tgV" x="'+cx+'" y="'+(cy-8)+'" font-size="13" text-anchor="middle"></text>';
    g.innerHTML=o;TLX.seg=[].slice.call(g.querySelectorAll('.tls'));TLX.lit=[];TLX.has=null;TLX.tx='';TLX.vx='';return true}
  function tlxCurve(){var c=$('#tlCurve');if(!c) return;var sv=C.tilt.sens,X0=26,Y0=8,W=274,H=138,o='',key=[sv,C.tilt.dz,C.tilt.ex,store.prefs.lang].join('|');if(TLX.ck===key&&c.firstChild) return;TLX.ck=key;
    o+='<defs><linearGradient id="tcA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></linearGradient></defs><rect x="'+X0+'" y="'+Y0+'" width="'+W+'" height="'+H+'" rx="12" fill="#0b0d11" stroke="#2c3340"/>';
    for(var i=1;i<4;i++) o+='<line x1="'+(X0+W*i/4)+'" y1="'+Y0+'" x2="'+(X0+W*i/4)+'" y2="'+(Y0+H)+'" stroke="#1a1e25"/><line x1="'+X0+'" y1="'+(Y0+H*i/4)+'" x2="'+(X0+W)+'" y2="'+(Y0+H*i/4)+'" stroke="#1a1e25"/>';
    var dzw=Math.min(.9,C.tilt.dz/sv)*W/2;o+='<rect x="'+(X0+W/2-dzw)+'" y="'+(Y0+1)+'" width="'+(dzw*2)+'" height="'+(H-2)+'" fill="rgba(239,159,39,.16)"/>';
    o+='<line x1="'+X0+'" y1="'+(Y0+H-4)+'" x2="'+(X0+W)+'" y2="'+(Y0+4)+'" stroke="#3a414d" stroke-dasharray="3 4"/>';
    var d='';for(var k=0;k<=120;k++){var x=-1+2*k/120,y=tiltShape(x,sv);d+=(k?'L':'M')+(X0+W/2+x*W/2).toFixed(1)+' '+(Y0+H/2-y*(H/2-6)).toFixed(1)}
    o+='<path d="'+d+'L'+(X0+W)+' '+(Y0+H/2)+'L'+X0+' '+(Y0+H/2)+'Z" fill="url(#tcA)"/><path d="'+d+'" fill="none" stroke="#ffd84a" stroke-width="3" stroke-linejoin="round" style="filter:drop-shadow(0 0 4px rgba(255,216,74,.6))"/>';
    o+='<circle id="tcP" r="7" fill="#fff" stroke="#ffd84a" stroke-width="3" cx="-50" cy="-50"/>';
    o+='<text x="'+X0+'" y="'+(Y0+H+17)+'" font-size="11" fill="#8a93a0">−'+sv+'°</text><text x="'+(X0+W)+'" y="'+(Y0+H+17)+'" font-size="11" text-anchor="end" fill="#8a93a0">+'+sv+'°</text><text x="'+(X0+W/2)+'" y="'+(Y0+H+17)+'" font-size="11" text-anchor="middle" fill="#8a93a0">'+wesc(tr2('phone tilt'))+'</text><text x="'+(X0+W/2+6)+'" y="'+(Y0+15)+'" font-size="10.5" fill="#8a93a0">'+wesc(tr2('steering'))+'</text>';
    c.innerHTML=o}
  function tlxFrame(){TLX.raf=0;
    if(!C.tilt||!C.tilt.on||typeof V2==='undefined'||!V2||V2.v!=='m-tilt'||document.hidden) return;
    if(!tlxBuild()) return;tlxCurve();
    var p=tiltPreview(),sv=C.tilt.sens,has=!!p;
    if(p){var td=Math.max(-90,Math.min(90,p.deg));TLX.d+=(td-TLX.d)*0.55;if(Math.abs(td-TLX.d)<.05) TLX.d=td;TLX.v=tiltShape(Math.max(-1,Math.min(1,TLX.d/sv)),sv)}
    var deg=TLX.d,v=has?TLX.v:0;
    var P=$('#tgP');if(P){P.setAttribute('transform','rotate('+deg.toFixed(2)+' '+TLC+' '+TLY+')');P.style.opacity=has?1:.25}
    for(var i=0;i<33;i++){var q=(i-16)/16,lit=has&&((v<0&&q<0&&q>=v-.001)||(v>0&&q>0&&q<=v+.001)||i===16),c=lit?tlxCol(Math.abs(q)):(Math.abs(q)>.94?'rgba(226,75,74,.35)':'rgba(150,160,175,.22)');
      if(TLX.lit[i]!==c){TLX.lit[i]=c;var e=TLX.seg[i];e.setAttribute('stroke',c);e.style.filter=lit?'drop-shadow(0 0 4px '+c+')':''}}
    var tx=has?((deg<-.5?'−':'')+Math.abs(Math.round(deg))+'°'):'—';if(TLX.tx!==tx){TLX.tx=tx;var D=$('#tgD');D.textContent=tx;D.setAttribute('fill',has?'#e8e8ea':'#59606c')}
    var vx=!has?tr2('No tilt data yet'):v===0?tr2('Straight'):Math.round(Math.abs(v)*100)+'% '+tr2(v<0?'left':'right');if(TLX.vx!==vx){TLX.vx=vx;var V=$('#tgV');V.textContent=vx;V.setAttribute('fill',v===0?'#8a93a0':tlxCol(Math.abs(v)))}
    var cp=$('#tcP');if(cp){if(has){var x=Math.max(-1,Math.min(1,deg/sv));cp.setAttribute('cx',(26+137+x*137).toFixed(1));cp.setAttribute('cy',(8+69-tiltShape(x,sv)*63).toFixed(1))}else cp.setAttribute('cx','-50')}
    TLX.raf=requestAnimationFrame(tlxFrame)}
  function tlxPaint(){if(!TLX.raf) TLX.raf=requestAnimationFrame(tlxFrame)}
  function cfgOf(k){return k?C.s2:C.s1}
  // right stick straight to the channels chosen on the Gamepad page (no board joystick needed)
  // a stick straight to the channels chosen on the Gamepad page (left: C.pad.ls, right: C.pad.rs)
  function stickOn(cf){return !!cf&&((cf.a>=0&&isActive(cf.a))||(cf.b>=0&&isActive(cf.b)))}
  // what gamepad stick k (0 left, 1 right) drives, in the same order the gamepad loop uses:
  // its own channels, else the board joystick, else stick 1 of the classic screen (left stick only)
  function stickDrive(k){
    var cf=k?C.pad.rs:C.pad.ls;
    if(stickOn(cf)) return {a:cf.a,b:cf.b,mx:!!cf.mx};
    var bp=(C.layout==='board'&&typeof BD_GP!=='undefined')?BD_GP.filter(function(p){return p.el.isConnected}):[];
    if(k===1&&bp.length<2) return null;
    if(bp[k]) return bp[k].dr;
    if(k===0&&C.s1) return {a:C.s1.a,b:C.s1.b,mx:C.s1.mode!=='axis'};
    return null;
  }
  // tr2 throws until the language tables load (these labels are first painted while the app starts)
  function trSafe(x){try{return tr2(x)}catch(_){return x}}
  function stickLabel(k){
    var d=stickDrive(k);if(!d) return '';
    var a=d.a>=0&&isActive(d.a)?tagOf(d.a):'',b=d.b>=0&&isActive(d.b)?tagOf(d.b):'';
    if(!a&&!b) return '';
    if(d.mx) return [a,b].filter(Boolean).join(' + ')+' · '+trSafe('TANK');
    return [a?'↕ '+a:'',b?'↔ '+b:''].filter(Boolean).join(' · ');
  }
  function stickLabelsPaint(){[['#gpLM',0],['#gpRM',1]].forEach(function(q){var el=$(q[0]);if(!el) return;var t=stickLabel(q[1]);el.textContent=t||trSafe('Not used');el.classList.toggle('off',!t)})}
  function applyStickCh(cf,x,y){
    var va,vb;
    if(cf.mx){va=clamp(y+x,-1,1);vb=clamp(y-x,-1,1)}else{va=y;vb=x}
    if(cf.a>=0&&isActive(cf.a)) setT(cf.a,va*100,false);
    if(cf.b>=0&&isActive(cf.b)) setT(cf.b,vb*100,false);
  }
  function applyStick(k,x,y){
    var cf=cfgOf(k), va, vb;
    if(cf.mode==='axis'){va=y;vb=x}else{va=clamp(y+x,-1,1);vb=clamp(y-x,-1,1)}
    va*=(C.zone||100)/100;vb*=(C.zone||100)/100;
    if(cf.a>=0) setT(cf.a,va*100,false);
    if(cf.b>=0) setT(cf.b,vb*100,false);
  }
  // the gamepad drives stick 1 and 2 (when the board has no joysticks): keep their channels valid
  function syncSticks(){
    var idxs=activeIdx();
    [0,1].forEach(function(k){var cf=cfgOf(k);['a','b'].forEach(function(key,q){var cur=cf[key];
      if(!(k===1&&cur===-1)&&idxs.indexOf(cur)<0) cf[key]=idxs.length?idxs[Math.min(q+k*2,idxs.length-1)]:-1})});
  }
  function syncTiltUi(){
    if(!tlOn||!C.tilt) return;
    tlOn.checked=C.tilt.on;tlOpt.hidden=!C.tilt.on;tlSens.value=String(C.tilt.sens);tlInv.checked=C.tilt.inv;tlAll.checked=C.tilt.all;
    [['#sTlOn',C.tilt.on],['#sTlInv',C.tilt.inv],['#sTlAll',C.tilt.all]].forEach(function(q){var b=$(q[0]);if(b) b.setAttribute('aria-checked',String(!!q[1]))});
    Array.prototype.forEach.call(document.querySelectorAll('#tlSeg button'),function(b){b.setAttribute('aria-pressed',String(+b.dataset.v===C.tilt.sens))});
    var dz=$('#tlDz'),ex=$('#tlEx');if(dz){dz.value=String(C.tilt.dz);$('#tlDzO').textContent=C.tilt.dz+'°';ex.value=String(C.tilt.ex);$('#tlExO').textContent=C.tilt.ex+'%'}
    var cn=$('#tlCNote');if(cn) cn.textContent=tr2(C.tilt.c0!=null?'Fixed centre: the position you set is straight ahead.':'Auto centre: wherever you hold the phone when you touch the joystick is straight ahead.');
    if(typeof TLX!=='undefined'&&TLX){TLX.k='';TLX.ck='';if(C.tilt.on) tlxPaint()}
    tiltNative();
  }
  function syncLayout(){
    cols.classList.add('board');
    syncBoard();
    activeSlots().forEach(function(s){chGrp(s)});
    var mapped={}, multi=activeSlots().length>1, first=false, visible=[0,0,0];
    refs.forEach(function(r,i){
      var hid=!isActive(i)||!!mapped[i];
      r.el.hidden=hid;
      r.el.classList.remove('first');
      if(!hid){visible[(i/PER)|0]++;if(!first&&!(multi)){r.el.classList.add('first');first=true}}
    });
    groups.forEach(function(g,s){
      g.hidden=!(multi&&slotOn(s)&&visible[s]>0);
      g.textContent='Hub M'+(C.hubs[s]+1)+((C.hubNames&&C.hubNames[hubNk(s)])?' · '+C.hubNames[hubNk(s)]:'');
    });
  }

  /* ---------- Settings & hubs ---------- */
  var limit=$('#limit'), ramp=$('#ramp'), loopBox=$('#loop');
  var gpOn=$('#gpOn'), gpDead=$('#gpDead'), gpTrig=$('#gpTrig'), gpStat=$('#gpStat');
  function syncSettings(){
    limit.value=C.limit;ramp.value=C.ramp;loopBox.checked=S.loop;
    $('#limitOut').textContent=C.limit+'%';$('#rampOut').textContent=C.ramp;
    gpOn.checked=C.pad.on;gpDead.value=C.pad.dead;$('#gpDeadOut').textContent=C.pad.dead+'%';var sg=$('#sGpOn');if(sg) sg.setAttribute('aria-checked',String(!!C.pad.on));
    gpTrig.innerHTML='';
    var no=document.createElement('option');no.value='-1';no.textContent='None';gpTrig.appendChild(no);
    activeIdx().forEach(function(i){var o=document.createElement('option');o.value=String(i);o.textContent=tagOf(i)+' · '+C.ch[i].name;gpTrig.appendChild(o)});
    if(C.pad.trig>=0&&!isActive(C.pad.trig)) C.pad.trig=-1;
    gpTrig.value=String(C.pad.trig);
    gpRuPaint();gpRdPaint();gpCopyPaint();
    gpRsPaint();
    for(var s=0;s<HMAX;s++){
      $('#hub'+s).value=String(C.hubs[s]);var hts=$('#hubT'+s);if(hts){hts.value=String(C.hubT[s]);hts.disabled=C.hubs[s]<0}
      var hcd=$('#hubC'+s);if(hcd){hcd.classList.toggle('off',C.hubs[s]<0);hcd.hidden=s>2&&C.hubs[s]<0&&C.hubs[s-1]<0}
      var hn=$('#hubN'+s);hn.disabled=C.hubs[s]<0;hn.value=C.hubs[s]>=0?(C.hubNames[hubNk(s)]||''):'';
    }
    hubChips();
    if(window.hAddrPaint) window.hAddrPaint();
    $('#zoneSel').value=String(C.zone||100);
    $('#calPwr').value=C.testPwr;$('#calPwrOut').textContent=C.testPwr+'%';if(!cal) calSetPaint();
    syncLimSeg();
  }
  // build 221: profile cards on Limits (tap to use) mirror the dashboard profile buttons
  function lpPaint(){var lm=store.prefs.lim;Array.prototype.forEach.call(document.querySelectorAll('#limProf .lp-c'),function(b){var i=+b.getAttribute('data-i'),p=lm[i];if(!p) return;
    var on=C.limit===p.l&&C.ramp===p.r;b.setAttribute('aria-pressed',String(on));b.querySelector('small').textContent=p.l+'%'+(on?' · in use':'');b.title=p.l+'% power, smoothing '+p.r})}
  function syncLimSeg(){lpPaint();
    var lm=store.prefs.lim;
    [0,1,2].forEach(function(i){
      $('#limV'+i).textContent=lm[i].l+'%';
      $('#limP'+i).setAttribute('aria-pressed',String(C.limit===lm[i].l));
    });
  }
  [0,1,2].forEach(function(i){
    $('#limP'+i).addEventListener('click',function(){
      var p=store.prefs.lim[i];C.limit=p.l;C.ramp=p.r;save();syncSettings();feedback('ok');
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('#limProf .lp-c'),function(b){b.addEventListener('click',function(){var p=store.prefs.lim[+b.getAttribute('data-i')];if(!p) return;
    C.limit=p.l;C.ramp=p.r;save();syncSettings();feedback('ok');toast(b.querySelector('b').textContent+' profile in use.')})});
  var lpMenuEl=null;function lpMenuClose(){if(lpMenuEl){lpMenuEl.remove();lpMenuEl=null;return true}return false}
  window.mk6LpMenuClose=lpMenuClose;
  (function(){var g=$('#limSaveGo');if(!g) return;g.addEventListener('click',function(){if(lpMenuClose()) return;var m=document.createElement('div');m.className='sq-menu';m.setAttribute('role','menu');
    m.innerHTML='<button type="button" role="menuitem" data-i="0">Save as Eco</button><button type="button" role="menuitem" data-i="1">Save as Normal</button><button type="button" role="menuitem" data-i="2">Save as Full</button>';
    document.body.appendChild(m);lpMenuEl=m;var r=g.getBoundingClientRect(),mh=m.offsetHeight;m.style.left=Math.max(8,r.left)+'px';m.style.top=(r.bottom+mh+8<innerHeight?r.bottom+4:r.top-mh-4)+'px';
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;lpMenuClose();$('#limS'+b.getAttribute('data-i')).click();feedback('ok')});
    var fb=m.querySelector('button');if(fb) fb.focus()});
    document.addEventListener('pointerdown',function(e){if(lpMenuEl&&!lpMenuEl.contains(e.target)&&e.target!==g) lpMenuClose()},true)})();
  [0,1,2].forEach(function(i){
    $('#limS'+i).addEventListener('click',function(){
      store.prefs.lim[i]={l:C.limit,r:C.ramp};save();syncLimSeg();toast(['Eco','Normal','Sport'][i]+' profile saved: '+C.limit+'%.');
    });
  });
  $('#calPwr').addEventListener('input',function(){C.testPwr=+$('#calPwr').value;$('#calPwrOut').textContent=C.testPwr+'%'});
  $('#calPwr').addEventListener('change',save);
  $('#zoneSel').addEventListener('change',function(){C.zone=pickOf($('#zoneSel').value,[25,50,75,100],100);save()});
  HSLOTS.forEach(function(s){
    var inp=$('#hubN'+s);
    inp.addEventListener('input',function(){
      if(C.hubs[s]<0) return;
      C.hubNames[hubNk(s)]=inp.value.replace(/[\u0000-\u001f<>]/g,'').slice(0,12);
      syncLayout();
      save();
    });
    inp.addEventListener('change',save);
  });
  limit.addEventListener('input',function(){C.limit=+limit.value;$('#limitOut').textContent=C.limit+'%';syncLimSeg()});
  ramp.addEventListener('input',function(){C.ramp=+ramp.value;$('#rampOut').textContent=C.ramp;syncLimSeg()});
  limit.addEventListener('change',save);ramp.addEventListener('change',save);
  gpOn.addEventListener('change',function(){C.pad.on=gpOn.checked;if(!C.pad.on) releasePad();save();var sg=$('#sGpOn');if(sg) sg.setAttribute('aria-checked',String(!!C.pad.on))});
  (function(){var sg=$('#sGpOn');if(sg) sg.addEventListener('click',function(){gpOn.checked=!gpOn.checked;gpOn.dispatchEvent(new Event('change'))})})();
  gpDead.addEventListener('input',function(){C.pad.dead=+gpDead.value;$('#gpDeadOut').textContent=C.pad.dead+'%'});
  gpDead.addEventListener('change',save);
  gpTrig.addEventListener('change',function(){releasePad();C.pad.trig=+gpTrig.value;save()});
  // ramp up for held buttons and sticks, 0..3 s
  function gpRuPaint(){var r=$('#gpRu');if(!r) return;var v=C.pad.ru==null?10:C.pad.ru;r.value=v;$('#gpRuO').textContent=v?(v/10).toFixed(1)+' s':(function(){try{return tr2('Straight to full')}catch(_){return 'Straight to full'}})()}
  (function(){var r=$('#gpRu');if(r) r.addEventListener('input',function(){C.pad.ru=+r.value;gpRuPaint();save()})})();
  function gpRdPaint(){var r=$('#gpRd');if(!r) return;var v=C.pad.rd||0;r.value=v;$('#gpRdO').textContent=v?(v/10).toFixed(1)+' s':(function(){try{return tr2('Straight to 0')}catch(_){return 'Straight to 0'}})()}
  (function(){var r=$('#gpRd');if(r) r.addEventListener('input',function(){C.pad.rd=+r.value;gpRdPaint();save()})})();
  // copy the whole gamepad setup (buttons, types, L1 shortcuts, sticks, ramps) from another model
  function gpCopyPaint(){var s=$('#gpCopy'),bx=$('#gpCopyBox');if(!s) return;var ot=store.profiles.filter(function(p){return p.id!==store.active});
    bx.hidden=!ot.length;var key=ot.map(function(p){return p.id+'='+p.name}).join('|')+(store.prefs&&store.prefs.lang||'');
    if(s._h!==key){s._h=key;s.textContent='';var o0=document.createElement('option');o0.value='';o0.textContent=(function(){try{return tr2('Copy from another model…')}catch(_){return 'Copy from another model…'}})();s.appendChild(o0);
      ot.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=p.name;s.appendChild(o)})}s.value=''}
  (function(){var s=$('#gpCopy');if(!s) return;s.addEventListener('focus',gpCopyPaint);s.addEventListener('pointerdown',gpCopyPaint);
    s.addEventListener('change',function(){var p=store.profiles.filter(function(x){return x.id===s.value})[0];s.value='';if(!p||!p.cfg||!p.cfg.pad) return;
      releasePad();var on=C.pad.on,prev=JSON.parse(JSON.stringify(C.pad));var nc=sanitizeCfg(Object.assign({},C,{pad:JSON.parse(JSON.stringify(p.cfg.pad))}));C.pad=nc.pad;C.pad.on=on;save();
      buildGpMap();try{buildGpCmb()}catch(_){}syncSettings();try{v2GpDraw()}catch(_){}toast(tr2('Copied from')+' '+p.name,6000,function(){releasePad();var o=C.pad.on;C.pad=prev;C.pad.on=o;save();buildGpMap();try{buildGpCmb()}catch(_){}syncSettings();try{v2GpDraw()}catch(_){}toast('Gamepad setup put back.')})})})();
  // Right stick straight to channels (Gamepad page): used instead of the board's second joystick
  // (the left stick has the same choices: #gpLsA / #gpLsB / #gpLsMx -> C.pad.ls)
  function gpRsPaint(){['rs','ls'].forEach(gpStickPaint);stickLabelsPaint()}
  function gpStickPaint(key){
    var pre=key==='rs'?'#gpRs':'#gpLs';
    if(!C.pad[key]) C.pad[key]={a:-1,b:-1,mx:false};
    var cf=C.pad[key];
    [[pre+'A','a'],[pre+'B','b']].forEach(function(q){var sel=$(q[0]);if(!sel) return;sel.innerHTML='';
      var no=document.createElement('option');no.value='-1';no.textContent='None';sel.appendChild(no);
      activeIdx().forEach(function(i){var o=document.createElement('option');o.value=String(i);o.textContent=tagOf(i)+' · '+C.ch[i].name;sel.appendChild(o)});
      if(cf[q[1]]>=0&&!isActive(cf[q[1]])) cf[q[1]]=-1;
      sel.value=String(cf[q[1]])});
    var mx=$(pre+'Mx');if(mx) mx.value=cf.mx?'1':'0';
  }
  [['rs','#gpRs'],['ls','#gpLs']].forEach(function(st){
    [['A','a'],['B','b'],['Mx','mx']].forEach(function(q){var sel=$(st[1]+q[0]);if(!sel) return;
      sel.addEventListener('change',function(){releasePad();if(!C.pad[st[0]]) C.pad[st[0]]={a:-1,b:-1,mx:false};C.pad[st[0]][q[1]]=q[1]==='mx'?sel.value==='1':+sel.value;save();stickLabelsPaint();try{v2GpDraw()}catch(_){}})})});
  loopBox.addEventListener('change',function(){S.loop=loopBox.checked});
  // MK 5.0 tank: default channel names (only where a channel still has a default name), fire as a hold button, the turret lock as a switch
  var T5N=['Drive','Turret','Fire','Turn','Turret lock'];
  function mk5Names(s){var dn=DEF.concat(['Drive','Steering','Lights','Winch','Rear lights']);
    T5N.forEach(function(n,p){var c=C.ch[s*PER+p];if(!c) return;if(dn.indexOf(c.name)>=0||c.name==='Channel '+L[p]){c.name=n;c.kind=p===2?'hold':p===4?'light':'slider'}})}
  function onHubChange(s,v,ty){
    var nt=C.hubT.slice();if(ty) nt[s]=ty;
    if(v>=0) for(var k=0;k<HMAX;k++) if(k!==s&&C.hubs[k]>=0&&mk5Clash(nt[s],nt[k])){toast(tr2('An MK 5.0 tank module and an MK 4.0 hub use the same radio codes, so they can’t be used together.'),6000);syncSettings();return}
    if(nt[s]===5&&v>0) toast(tr2('An MK 5.0 tank module has no module numbers: it always uses M1.'));
    var was=C.hubT[s];
    var h=C.hubs.slice();h[s]=v;if(ty) C.hubT[s]=ty;
    // build 335 (Azim's check of 333: his C1 turned into a Mi Robot Builder, then back after a restart): the hub's Bluetooth
    // name decides between the two Mi kinds at once, as it already does when the app starts (Mi_Builder_C = C1, Mibot = 01/03)
    var hn=(C.hubA&&C.hubA[s]&&C.hubA[s].n)||'';
    if(C.hubT[s]===30&&/^mi_builder_c/i.test(hn)){C.hubT[s]=31;if(ty===30) toast(tr2('Hub')+' '+(s+1)+' is a Mi Builder C1 (its Bluetooth name is '+hn+'), so it stays a C1.',5000)}
    else if(C.hubT[s]===31&&/^mibot/i.test(hn)){C.hubT[s]=30;if(ty===31) toast(tr2('Hub')+' '+(s+1)+' is a Mi Robot Builder (its Bluetooth name is '+hn+'), so it stays one.',5000)}
    if(C.hubT[s]===5&&was!==5) mk5Names(s);
    // build 273: LEGO hubs are told apart by their Bluetooth address, so two can share a module number
    for(var t=0;t<HMAX;t++) if(t!==s&&v>=0&&h[t]===v&&C.hubT[t]===C.hubT[s]&&!isLego(s)&&!isMi(s)) h[t]=-1;
    C.hubs=cleanHubs(h,C.hubT);S.skip=null;S.failHub=-1;
    stopPlay(true,['fault','the hub setup was changed']);
    for(var i=0;i<NMAX;i++) if(!isActive(i)){rt.t[i]=0;rt.o[i]=0;if(refs[i]){refs[i].rng.value=0;refs[i].val.textContent='0'}}
    if(RH()&&S.connected){NB.stop();S.connected=false;hubMsg='';live.textContent='Hub setup changed. Tap Connect hub to reconnect.';toast('The link stopped because the hubs changed. Tap Connect at the top to go on.',5000)}
    last=null;
    syncAll();paintLink();save();
    // build 325: the Hubs & names cards follow the change at once (Azim's photo: Hub 3 said None with three hubs on)
    try{if(typeof V2!=='undefined'&&V2&&(V2.v==='home'||V2.v==='h-hubs')) v2Slots()}catch(_){}
  }
  // build 220: Module / Type chips stand in for the (hidden) selects
  function hubChips(){Array.prototype.forEach.call(document.querySelectorAll('.hchg[data-for]'),function(g){var sel=document.getElementById(g.getAttribute('data-for'));if(!sel) return;
    var key=Array.prototype.map.call(sel.options,function(o){return o.value+'='+o.text}).join('|');
    if(g._k!==key){g._k=key;g.innerHTML='';Array.prototype.forEach.call(sel.options,function(o){var b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('data-v',o.value);b.textContent=o.text;g.appendChild(b)})}
    Array.prototype.forEach.call(g.children,function(b){var on=b.getAttribute('data-v')===sel.value;if(b.getAttribute('aria-checked')!==String(on)){b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}b.disabled=sel.disabled})})}
  window.mk6HubChips=hubChips;
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.hchg button');if(!b) return;var g=b.parentNode,sel=document.getElementById(g.getAttribute('data-for'));
    if(!sel||sel.disabled||sel.value===b.getAttribute('data-v')) return;sel.value=b.getAttribute('data-v');sel.dispatchEvent(new Event('change'));hubChips()});
  HSLOTS.forEach(function(s){var sel=$('#hub'+s);sel.addEventListener('change',function(){onHubChange(s,+sel.value)});
    var ty=$('#hubT'+s);if(ty) ty.addEventListener('change',function(){var tv=+ty.value;onHubChange(s,C.hubs[s],HUB_TYPES.indexOf(tv)>0?tv:6)})});
  if(NB){
    $('#note').textContent='Frames are broadcast over Bluetooth straight to the Mould King hubs. Put each hub in Bluetooth mode, tap Connect hub and wait until it says Hub active. With several hubs each one is updated in turn, so expect slightly slower response.';
  }

  /* ---------- Model bar ---------- */
  var prof=$('#prof'), profName=$('#profName'), profDel=$('#profDel'), delArmed=0;
  function profLbl(p){return p.label||p.name||'(unnamed)'}
  function syncProfiles(){
    prof.innerHTML='';
    store.profiles.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=profLbl(p);prof.appendChild(o)});
    prof.value=store.active;
    profName.value=activeProfile().name;
    profDel.disabled=store.profiles.length<=1;
    if(typeof snapPaint==='function') snapPaint();
  }
  function syncAll(){
    refs.forEach(function(r,i){syncChannel(i)});
    syncSticks();syncSettings();syncLayout();syncProfiles();syncRec();paintAccent();paintLamps();syncSeq();syncSafety();syncApp();buildGpMap();if(window.mk6GpCmb) window.mk6GpCmb();syncRecTools();bkPaint();syncBoard();syncTiltUi();
  }
  // Model colour: marks the model's card (Models, Home); the board keeps the standard colours (build 241)
  var ACC=['#FFC400','#E24B4A','#4DA3E0','#1D9E75','#B57EDC','#E8E8EA'], ACCN=['Yellow','Red','Blue','Green','Purple','White'];
  var swBox=$('#swatches'),swBtns=ACC.map(function(c,n){
    var b=document.createElement('button');b.type='button';b.className='sw';b.style.setProperty('--c',c);b.setAttribute('aria-label',ACCN[n]);
    b.addEventListener('click',function(){C.accent=n;paintAccent();save();feedback('ok')});
    swBox.appendChild(b);return b;
  });
  function paintAccent(){
    var n=C.accent||0, de=document.documentElement;
    if(de&&de.setAttribute){if(n) de.setAttribute('data-macc',String(n));else de.removeAttribute('data-macc');if(de.style) de.style.setProperty('--macc',ACC[n])}
    swBtns.forEach(function(b,q){b.setAttribute('aria-pressed',String(q===n))});
  }
  function paintLamps(){
    var g=$('#lampG'),r=$('#lampR');
    if(g&&g.classList) g.classList.toggle('on',!!S.connected);
    if(r&&r.classList) r.classList.toggle('on',!!S.estop);
  }
  function switchProfile(id){
    var p=store.profiles.filter(function(x){return x.id===id})[0];
    if(!p)return;
    // build 260: the Gamepad page goes back to pad 1 (the old model keeps its pads in their places)
    if(window.mk6PadEditSlot&&window.mk6PadEditSlot()) window.mk6PadEdit(0);
    S.rec=null;stopPlay(false,['fault','the model was changed']);
    if(typeof labelEdit==='function'&&profLabel&&!profLabel.hidden){profLabel.hidden=true;prof.hidden=false;profRen.textContent='\u270e'}
    // build 338 (Azim: "setiap kali hendak tukar models, BT akan putus & mula scanning untuk hub dari model yg baru"):
    // a hub link that is on belongs to the old model, so it is stopped here and started again with the new model's hubs
    var relink=RH()&&S.connected&&id!==store.active;
    S.skip=null;S.failHub=-1;store.active=id;C=p.cfg;recSel=null;recNote='';
    Object.keys(MUTE).forEach(function(k){delete MUTE[k]});
    zeroAll();last=null;
    if(relink) modelRelink();
    syncAll();paintRec();save();
    if(window.mk6GpeModel) window.mk6GpeModel();
    // safety lock: the new model starts only once every control is at rest
    if(S.connected) lkArm();
  }
  prof.addEventListener('change',function(){switchProfile(prof.value)});
  profName.addEventListener('input',function(){
    activeProfile().name=profName.value.slice(0,24);
    var o=prof.options[prof.selectedIndex];if(o)o.textContent=profLbl(activeProfile());
    save();
  });
  var profLabel=$('#profLabel'), profRen=$('#profRen');
  function labelEdit(on){
    if(on){profLabel.value=activeProfile().label||activeProfile().name;profLabel.hidden=false;prof.hidden=true;profRen.textContent='\u2713';profRen.setAttribute('aria-label','Done renaming');try{profLabel.focus();profLabel.select()}catch(e){}}
    else{profLabel.hidden=true;prof.hidden=false;profRen.textContent='\u270e';profRen.setAttribute('aria-label','Rename model in the list');save()}
  }
  profRen.addEventListener('click',function(){labelEdit(profLabel.hidden)});
  profLabel.addEventListener('input',function(){
    var ap=activeProfile();ap.label=profLabel.value.slice(0,24).trim()===ap.name?'':profLabel.value.slice(0,24);
    var o=prof.options[prof.selectedIndex];if(o)o.textContent=profLbl(ap);
    save();
  });
  profLabel.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();labelEdit(false)}});
  profLabel.addEventListener('change',function(){if(!profLabel.hidden)labelEdit(false)});
  profName.addEventListener('change',save);
  $('#profNew').addEventListener('click',function(){
    if(store.profiles.length>=MAX_MODELS){live.textContent='Model list is full.';return}
    var copy=sanitizeCfg(JSON.parse(JSON.stringify(C)));
    var p={id:uid(),name:'Model '+(store.profiles.length+1),cfg:copy};
    store.profiles.push(p);
    switchProfile(p.id);
    live.textContent='New model created from the current settings';
  });
  function pdT(t){var sp=profDel.querySelector('span');(sp||profDel).textContent=t}
  profDel.addEventListener('click',function(){
    if(store.profiles.length<=1)return;
    if(!delArmed){
      delArmed=setTimeout(function(){delArmed=0;pdT('Delete this model');profDel.classList.remove('warn')},3000);
      pdT('Tap again to delete');profDel.classList.add('warn');
      return;
    }
    clearTimeout(delArmed);delArmed=0;pdT('Delete this model');profDel.classList.remove('warn');
    var id=store.active,pix=-1;store.profiles.forEach(function(p,k){if(p.id===id) pix=k});var gone=store.profiles[pix];
    store.profiles=store.profiles.filter(function(p){return p.id!==id});
    switchProfile(store.profiles[0].id);
    if(gone) undoToast('"'+(gone.name||'Model')+'" deleted',function(){if(store.profiles.some(function(p){return p.id===gone.id})) return;store.profiles.splice(Math.min(pix,store.profiles.length),0,gone);switchProfile(gone.id);save()});
  });

  /* ---------- Record & replay ---------- */
  var playBtn=$('#playBtn'), recStopB=$('#recStop'), recResetB=$('#recReset'), recDeck=$('#recDeck'), recStat=$('#recStat'), recSelEl=$('#recSel'), recName=$('#recName'), recDel=$('#recDel'), recDelArmed=0;
  function selectedRec(){
    var f=C.rec.filter(function(r){return r.id===recSel})[0];
    return f||C.rec[0]||null;
  }
  function syncRec(){
    var cur=selectedRec();
    recSel=cur?cur.id:null;
    recSelEl.innerHTML='';
    if(!C.rec.length){var o=document.createElement('option');o.value='';o.textContent='No recordings yet';recSelEl.appendChild(o)}
    C.rec.forEach(function(r){var o=document.createElement('option');o.value=r.id;o.textContent=r.name+' · '+fmtTime(r.dur);recSelEl.appendChild(o)});
    if(recSel) recSelEl.value=recSel;
    recName.value=cur?cur.name:'';
    rcCards();
    syncRecTools();
    paintRec();
    if(typeof renderQuick==='function'&&quickEl) renderQuick();
  }
  function paintRec(){
    var cur=selectedRec();
    if(typeof recQBtns!=='undefined'&&recQBtns.length) try{paintQuick()}catch(_){}
    var rq=$('#recQuick');if(rq){rq.checked=!!(cur&&cur.btn);rq.disabled=!cur}
    // recording starts and stops only from the Drive dashboard; this screen plays, pauses, stops and rewinds
    var going=!!(S.play&&!S.play.paused);
    playBtn.setAttribute('aria-pressed',String(going));
    var pl=going?'Pause':(S.play&&S.play.paused?'Resume':'Play');if(playBtn.getAttribute('aria-label')!==pl){playBtn.setAttribute('aria-label',pl);playBtn.title=pl}
    playBtn.disabled=!S.play&&(!cur||!!S.rec||S.estop);
    if(recStopB) recStopB.disabled=!S.play;
    if(recResetB) recResetB.disabled=!S.play||!!(S.play.seq||S.play.tl);
    var hint=$('#recHint');if(hint) hint.hidden=!!C.rec.length&&!S.rec;
    var rcc=$('#recCard'),rce=!C.rec.length&&!S.rec;if(rcc&&rcc.classList.contains('rc-empty')!==rce) rcc.classList.toggle('rc-empty',rce);
    pausePaint();
    ['.rp-name','#recToSeq','.rp-q','#recEd'].forEach(function(q){var e=$('#recCard '+q)||$(q);if(e) e.hidden=!C.rec.length});
    if(hint){var hs=hint.querySelector('span'),ht=S.rec?'Recording on the Drive dashboard. Press the record button there to stop.':'To record, press the record button on the Drive dashboard. Recordings appear here.';if(hs.textContent!==ht) hs.textContent=ht}
    recDel.disabled=!cur||!!S.rec||!!S.play;
    recName.disabled=!cur;
    recSelEl.disabled=!!S.rec||!!S.play||!C.rec.length;
    paintRecStatus(performance.now());
    rcCBusy();
    paintQuick();
  }
  function paintRecStatus(now){
    if(!(now>0)) now=performance.now();
    var t='';
    if(S.rec) t='Recording '+fmtTime(now-S.rec.start)+' / '+fmtTime(MAX_REC_MS);
    else if(S.play&&S.play.paused) t='Paused';
    else if(S.play&&now<S.play.start) t='Starts in '+Math.ceil((S.play.start-now)/1000)+' s'
    else if(S.play&&S.play.pg) t=(S.play.preview?'Preview ':'Playing ')+(S.play.rec.name||'Program')+' '+fmtTime(now-S.play.start);
    else if(S.play) t=(S.play.preview?'Preview ':'Playing ')+fmtTime(Math.min(now-S.play.start,S.play.rec.dur))+' / '+fmtTime(S.play.rec.dur)+((S.play.loop===undefined?S.loop:S.play.loop)?' (loop)':'');
    else t=recNote||'Ready';
    if(recStat.textContent!==t) recStat.textContent=t;
    // time, length and progress bar of the recording on this screen
    var cur=S.play&&!S.play.seq&&!S.play.tl?S.play.rec:selectedRec(),dur=cur?cur.dur:0,pos=0;
    if(S.play&&S.play.rec===cur){pos=Math.max(0,Math.min(dur,(S.play.paused||now)-S.play.start))}
    var pe=$('#recPos'),de=$('#recDur'),bi=$('#recBar i');
    if(de){var d='/ '+fmtTime(dur);if(de.textContent!==d) de.textContent=d}
    if(!S.play&&cur) pos=Math.min(recAt||0,dur);
    var fr=dur?Math.max(0,Math.min(1,pos/dur)):0;
    if(pe){var a2=fmtTime(pos);if(pe.textContent!==a2) pe.textContent=a2}
    if(bi) bi.style.transform='scaleX('+fr.toFixed(4)+')';
    var kn=$('#recBar .rp-knob');if(kn) kn.style.left=(fr*100).toFixed(2)+'%';
    var rb=$('#recBar');if(rb){var vn=String(Math.round(fr*100));if(rb.getAttribute('aria-valuenow')!==vn){rb.setAttribute('aria-valuenow',vn);rb.setAttribute('aria-valuetext',fmtTime(pos))}}
    lanesPaint(cur,fr);
    if(recDeck){var st=S.play?(S.play.paused?'pause':'play'):'stop';if(recDeck.getAttribute('data-s')!==st) recDeck.setAttribute('data-s',st)}
  }
  // a paused replay keeps the board locked: say so on Drive, with Resume and Stop
  function pausePaint(){var d=$('#dPause');if(!d) return;var on=!!(S.play&&S.play.paused&&!S.play.pg);if(d.hidden===on) d.hidden=!on;
    if(on){var t=(S.play.rec.name||'Recording')+' · '+fmtTime(Math.max(0,S.play.paused-S.play.start)),sp=d.querySelector('.dp-tx');if(sp._t!==t){sp._t=t;sp.innerHTML='';sp.appendChild(document.createTextNode('Replay paused'));var sm=document.createElement('small');sm.textContent=t+' · board locked';sp.appendChild(sm)}}}
  (function(){var d=$('#dPause');if(!d) return;
    d.querySelector('.dp-go').addEventListener('click',function(){resumePlay();feedback('tap')});
    d.querySelector('.dp-x').addEventListener('click',function(){stopPlay(true);feedback('ok')})})();
  // build 208: jump to any point of the recording (drag the bar or tap a lane), playing, paused or before Play
  var recAt=0;
  function seekTo(ms){var cur=S.play&&!S.play.seq&&!S.play.tl?S.play.rec:selectedRec();if(!cur) return;ms=Math.max(0,Math.min(cur.dur,ms));
    var p=S.play;if(p&&(p.seq||p.tl)) return;
    if(p){var n=performance.now();p.start=n-ms;p.idx=0;if(p.paused) p.paused=n}else recAt=ms;
    paintRecStatus()}
  window.mk6Seek=seekTo;
  // keep this screen's time, bar and lanes right while it is open (lanes need a size before they can be drawn)
  setInterval(function(){if(!document.hidden&&!S.play&&!S.rec&&typeof V2!=='undefined'&&V2.v==='d-rec') paintRecStatus(performance.now())},400);
  // one lane per channel that moves in the recording: bars up for forward, down for reverse, the yellow line is "now"
  var LN={key:''};
  function lanesPaint(cur,fr){var box=$('#recLanes');if(!box) return;
    if(cur&&!Array.isArray(cur.pts)) cur=null;
    var key=cur?cur.id+':'+cur.dur+':'+cur.pts.length:'';
    if(key!==LN.key){LN.key=key;box.innerHTML='';LN.heads=[];
      if(cur){var used=[];for(var i=0;i<NMAX;i++){if(!isActive(i)) continue;for(var k=0;k<cur.pts.length;k++){if(cur.pts[k][i+1]){used.push(i);break}}}
        used.slice(0,6).forEach(function(i){var r=document.createElement('div');r.className='rp-ln';var col=pcolOf(tagOf(i))||'#c5ccd6';
          r.innerHTML='<b></b><span><canvas></canvas><i></i></span>';r.querySelector('b').textContent=tagOf(i);r.querySelector('b').style.color=col;r.style.setProperty('--k',col);
          box.appendChild(r);LN.heads.push(r.querySelector('i'));var cv=r.querySelector('canvas');cv._d=[cur,i,col]})}
      box.hidden=!box.children.length}
    // draw (again) once the lane has a size: it is built even while this screen is hidden, when it has no width yet
    if(!box.hidden&&box.offsetParent) box.querySelectorAll('canvas').forEach(function(cv){var w=cv.clientWidth;if(w&&cv._w!==w&&cv._d){cv._w=w;lanesDraw(cv,cv._d[0],cv._d[1],cv._d[2])}});
    for(var h=0;h<(LN.heads||[]).length;h++) LN.heads[h].style.left=(fr*100).toFixed(2)+'%'}
  function lanesDraw(cv,cur,ch,col){var w=cv.clientWidth,hh=cv.clientHeight;if(!w) return;var dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(w*dpr);cv.height=Math.round(hh*dpr);
    var g=cv.getContext('2d');g.scale(dpr,dpr);var cols=Math.max(24,Math.floor(w/3)),dur=cur.dur||1,pts=cur.pts,k=0,mid=hh/2;
    g.fillStyle='rgba(150,160,175,.35)';g.fillRect(0,mid-0.5,w,1);g.fillStyle=col;
    for(var c=0;c<cols;c++){var t0=dur*c/cols,t1=dur*(c+1)/cols,mx=0;
      while(k+1<pts.length&&pts[k+1][0]<=t0) k++;
      for(var j=k;j<pts.length&&pts[j][0]<t1+1;j++){var v=pts[j][ch+1]||0;if(Math.abs(v)>Math.abs(mx)) mx=v}
      if(!mx) continue;var bh=Math.max(1.5,Math.abs(mx)/100*(mid-2)),x=c*w/cols;g.fillRect(x+0.5,mx>0?mid-bh:mid,Math.max(1,w/cols-1),bh)}}
  (function(){
    var drag=function(el){var on=false;
      var at=function(e){var cur=S.play&&!S.play.seq&&!S.play.tl?S.play.rec:selectedRec();if(!cur) return;var r=(el.id==='recBar'?el:el.querySelector('span')||el).getBoundingClientRect();seekTo(cur.dur*Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)))};
      el.addEventListener('pointerdown',function(e){if(S.play&&(S.play.seq||S.play.tl)) return;on=true;try{el.setPointerCapture(e.pointerId)}catch(_){}at(e);feedback('tap')});
      el.addEventListener('pointermove',function(e){if(on) at(e)});
      var end=function(){on=false};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)};
    var b=$('#recBar'),l=$('#recLanes');if(b) drag(b);if(l) drag(l);
    if(b) b.addEventListener('keydown',function(e){var cur=selectedRec();if(!cur) return;var p=S.play&&S.play.rec===cur?((S.play.paused||performance.now())-S.play.start):recAt;
      if(e.key==='ArrowRight'){seekTo(p+1000);e.preventDefault()}else if(e.key==='ArrowLeft'){seekTo(p-1000);e.preventDefault()}});
  })();
  // pause: motors go to 0 and the time stands still; resume carries on from the same point
  function pausePlay(){var p=S.play;if(!p||p.paused||p.seq||p.tl) return;p.paused=performance.now();for(var z=0;z<NMAX;z++) setT(z,0,false,true);paintRec()}
  function resumePlay(){var p=S.play;if(!p||!p.paused) return;p.start+=performance.now()-p.paused;p.paused=0;paintRec()}
  function rewindPlay(){var p=S.play;if(!p||p.seq||p.tl) return;var n=performance.now();p.start=n;p.idx=0;if(p.paused) p.paused=n;paintRec()}
  function syncLock(){cols.classList.toggle('locked',S.estop||plkA())}
  function recordSample(el,force){
    var v=rt.t.slice();
    var changed=force||!S.rec.last||v.some(function(x,i){return x!==S.rec.last[i]});
    if(changed){S.rec.pts.push([Math.round(el)].concat(v));S.rec.last=v}
  }
  // recording starts only on the Drive dashboard (gamepad, voice and the record buttons all come here)
  function recToggleDash(){
    if(S.rec){stopRecord();return true}
    if(!bdSeen()){toast('Recording starts from the Drive dashboard.');return false}
    if(S.estop){toast('Release E-Stop first.');return false}
    if(S.play){toast('Stop the replay first.');return false}
    startRecord();return true;
  }
  (function(){var b=$('#rcStartGo');if(b) b.addEventListener('click',function(){feedback('tap');v2Go('drive');setTimeout(function(){if(S.estop){toast('Release E-Stop first.');return}startRecord();toast('Recording… press Stop on the board when done.')},250)})})();
  function startRecord(){
    if(S.estop||S.play||S.rec) return;
    recNote='';
    S.rec={start:performance.now(),pts:[],last:null};
    recordSample(0,true);
    paintRec();if(window.mk6PadEv) window.mk6PadEv('rec');
  }
  function stopRecord(){
    if(!S.rec) return;if(window.mk6PadEv) window.mk6PadEv('rec');
    var el=Math.min(performance.now()-S.rec.start,MAX_REC_MS);
    recordSample(el,true);
    var pts=S.rec.pts;S.rec=null;
    var moved=pts.some(function(p){return p.slice(1).some(function(x){return x!==0})});
    if(pts.length<2||!moved){recNote='Nothing was recorded.';paintRec();if(!S.estop) toast('Nothing was recorded: no control moved.');return}
    if(C.rec.length>=MAX_RECS){recNote='Recording list is full. Delete one first.';paintRec();toast('Not saved: the recording list is full. Delete one first.',5000);return}
    var rec={id:uid(),name:'Take '+(C.rec.length+1),dur:pts[pts.length-1][0],pts:pts,at:Date.now()};
    C.rec.push(rec);recSel=rec.id;recNote='Saved '+rec.name+' ('+fmtTime(rec.dur)+').';
    save();syncRec();
    // build 397: the board says that it was kept, and can show it at once (only the Record page said so)
    if(S.estop) toast(rec.name+' is saved.');else toast(rec.name+' is saved ('+fmtTime(rec.dur)+').',6000,function(){if(!S.play&&!S.rec) startPlay(rec)},'Replay',true);
  }
  function startPlay(rec0,opts){
    var rec=(rec0&&rec0.pts)?rec0:selectedRec();
    if(!rec||S.estop||S.rec||S.play) return;
    var pv=!!(RH()&&!S.connected);
    if(pv) toast('Preview on the screen only. The hub is not connected, so nothing moves.',3500);
    S.play={preview:pv,rec:rec,start:performance.now()+((opts&&opts.delay)||0)*1000-((opts&&opts.from)||0),idx:0,seq:(opts&&opts.seq)||null,tl:(opts&&opts.tl)||null,rid:(opts&&opts.rid)||null,fr:!!(opts&&opts.fr),own:null,pg:opts&&opts.pg?pgNew(opts.pg,opts.speed):null,test:(opts&&opts.test)||null,loop:opts&&opts.loop!==undefined?!!opts.loop:undefined,reps:(opts&&opts.reps)||1};
    if(S.play.pg) S.play.own=pgOwn(S.play.pg);
    vsStart(S.play);
    if(S.play.pg&&S.play.pg.tilt) tiltNative();
    if(S.play.pg&&S.play.pg.sen.length) LG.nextAt=0; // from now on the hub is asked five times a second
    paintRec();syncLock();
  }
  // zero: true = every channel to 0, 'own' = only the program's channels (it ran to its end while other controls are awake)
  // why (build 357): [kind, words] for the last run line: 'ok' ran to the end, 'you' the user stopped it, 'fault' anything else
  function stopPlay(zero,why){
    if(!S.play) return;
    var p0=S.play;runNote(p0,why||['you','you stopped it']);
    vsEnd(p0);if(p0.pg) p360End(p0,why&&why[0]==='ok');
    var hadTilt=S.play.pg&&S.play.pg.tilt;if(S.play.pg) S.play.pg.turns.forEach(pgTurnOff);
    S.play=null;recAt=0;pgBar();if(hadTilt) tiltNative();
    if(zero==='own'){for(var z in p0.own){z=+z;unlockCh(z);setT(z,0,false,true);rt.o[z]=0}}
    else if(zero){zeroAll();if(p0.fr&&S.connected) lkArm()}
    paintRec();syncLock();
  }
  function stepPlay(now){
    var p=S.play;
    if(!p) return;
    if(p.preview&&S.connected){stopPlay(true,['fault','a hub connected during the preview']);toast('Hub connected. Preview stopped. Press Play to run it for real.');return}
    if(p.paused&&p.pg){pgHold(p,now);return}
    if(p.paused){for(var q=0;q<NMAX;q++) setT(q,0,false,true);return}
    if(p.pg){stepProg(p,now);return}
    var el=now-p.start, dur=p.rec.dur;
    if(el<0){for(var z=0;z<NMAX;z++) setT(z,0,false,true);return}
    if(el>=dur){
      if((p.loop===undefined?S.loop:p.loop)&&dur>200){p.start=now-(el%dur);el=el%dur;p.idx=0}
      else if((p.seq||p.tl)&&p.reps>1&&dur>200){p.reps--;p.start=now-(el%dur);el=el%dur;p.idx=0}
      else{var wasSeq=!!(p.seq||p.tl);stopPlay(true);if(wasSeq&&window.mk6PadEv) window.mk6PadEv('seq');return}
    }
    var pts=p.rec.pts;
    while(p.idx+1<pts.length&&pts[p.idx+1][0]<=el) p.idx++;
    var pt=pts[p.idx];
    for(var i=0;i<NMAX;i++) setT(i,isActive(i)?pt[i+1]:0,false,true);
  }
  // build 346: a program (blocks). The phone works out every channel each tick; if the app was asleep for a while it stops instead of catching up.
  function stepProg(p,now){
    if(p.seen&&now-p.seen>2500){stopPlay(true,['fault','the app was paused']);toast('Program stopped: the app was paused.',4000);return}
    var R=p.pg,i,dt=p.seen?now-p.seen:0,why;p.seen=now;
    // build 347: a program that uses a sensor never runs on without its reading
    if(R.sen.length&&(why=pgSenWhy(R.sen))){progLost(why,false,R.sn[R.sen.bad]);return}
    // build 360: a program that uses a gamepad button stops when the gamepad goes; its button never counts as still pressed
    if(R.pad&&(why=padWhy())){progLost(why,false,R.pn);return}
    if(R.tilt){
      if(TILT.g!==R.gl){R.gl=TILT.g;R.tw=0}else R.tw+=Math.min(100,dt);
      if(R.gl===R.g0){ // the first tilt reading is on its way: the clock waits, motors at 0
        if(R.tw>1500){progLost('This phone gives no tilt reading.',true,R.tn);return}
        p.start+=dt;for(i=0;i<NMAX;i++) pgOut(p,i,0);return}
      if(R.tw>1000){progLost('The phone tilt reading stopped.',false,R.tn);return}}
    var el=now-p.start;
    if(el<0){for(i=0;i<NMAX;i++) pgOut(p,i,0);return}
    var T=el/1000*R.sp;pgStep(R,T,now);
    if(R.why){progLost(R.why,false,R.whyN);return}
    if(R.sb&&R.sb.nx){pgPause();return}
    if(R.turns.length&&(why=pgTurns(R,T,now))){progLost(why,false,R.bad);return}
    if(R.done&&T>=R.end-1e-9){stopPlay(p.fr?'own':true,['ok']);if(window.mk6PadEv) window.mk6PadEv('seq');return}
    for(i=0;i<NMAX;i++) pgOut(p,i,isActive(i)&&!pgHeld(R,i)?pgVal(R,i,T):0);
    pgtPaint();pgBar();p360Tick(p,T);
  }
  // build 350: "turn A1 90°": the hub itself turns the motor to the angle and holds it (LegoProtocol.Turn). The app's own value for the
  // channel goes 0, then the power, and back to 0 at the end, so everything that puts a channel at 0 (Stop, E-Stop, a lost link) stops a turn too.
  // tn from the hub: 1 waits for the 0, 2 ready, 3 turning, 4 there, 5 cannot
  function pgTurnAsk(t,deg){var h=hallIdx(t.c);if(h>=0&&NB&&NB.hubTurn) try{NB.hubTurn(h,t.c%PER,deg)}catch(_){}}
  function pgTurnOff(t){if(t.st) pgTurnAsk(t,0)}
  function pgTurns(R,T,now){var why='',inf=null;
    R.turns=R.turns.filter(function(t){var nm=tagOf(t.c)+' '+C.ch[t.c].name,gone=t.th.dead||R.act[t.c]!==t.a;
      if(gone){pgTurnOff(t);if(!t.th.dead) t.th.at=T;return false}
      if(!t.st){if(!(NB&&NB.hubTurn)){why=(R.bad=t.n,'Turning by degrees works in the Android app.');return true}t.st=1;t.at=now;pgTurnAsk(t,Math.abs(t.v));return true}
      if(!inf) try{inf=JSON.parse(NB.hubInfo()||'[]')}catch(_){inf=[]}
      var d=inf[hallIdx(t.c)],n=d&&Array.isArray(d.tn)?d.tn[t.c%PER]:-1;
      if(t.st===1){if(n===2){t.st=2;t.at=now;t.a.p=t.p;t.p0=Array.isArray(d.pos)?d.pos[t.c%PER]:null}else if(n===5||now-t.at>2000) why=(R.bad=t.n,nm+' cannot turn by degrees now.');return true}
      if(n===4){delete R.act[t.c];t.th.at=T;t.st=0;return false}
      if(n===3) t.on=1;
      if((t.on&&n!==3&&n!==-1)||now-t.at>3000+Math.abs(t.v)/Math.abs(t.p)*400) why=(R.bad=t.n,nm+' did not reach '+(t.v0||t.v)+'\u00b0. It may be stuck.');
      return true});
    return why}
  // the bar a program shows while it waits for a tap: Stop is always beside Continue
  function pgBar(){var R=S.play&&S.play.pg,ak=R&&!S.play.paused&&!R.taps[0]&&R.asks[0],th=R&&!S.play.paused&&(R.taps[0]||ak),b=$('#pgBar');if(b&&(!th||!!ak!==!!b._ak)){b.remove();b=null}if(!th) return;if(ak){qAskBar(b,ak);return}
    if(!b){b=document.createElement('div');b.id='pgBar';b.setAttribute('role','alertdialog');b.setAttribute('aria-label','The program waits for your tap');
      b.innerHTML='<span class="i">'+pgeI('pointer')+'</span><span class="t"><b></b><small></small></span><button type="button" class="s" aria-label="Stop the program">'+pgeI('square')+'</button><button type="button" class="c">Continue</button>';
      b.addEventListener('click',function(e){var x=e.target.closest('button');if(!x||!S.play||!S.play.pg) return;noteInput();if(x.classList.contains('s')){stopPlay(true);feedback('ok')}else{pgTapGo(S.play.pg);feedback('tap');pgBar()}pgtPaint();if(PGE.el) pgePaint()});
      document.body.appendChild(b);feedback('tap')}
    if(b._th!==th){b._th=th;$('b',b).textContent=th.leaf.tx||'Tap to go on';$('small',b).textContent=(S.play.rec.name||'Program')+' is waiting'}}
  function progLost(why,no,n){var p=S.play,ids=p&&pgeIds(p.seq,p.test,p.pg);stopPlay(true,['fault',why,n,no]);pgeBad(ids,n);feedback('warn');toast((no?'Program not started. ':'Program stopped. ')+why,6000);if(PGE&&PGE.el) pgePaint()}
  // the app left the screen: a program never goes on by itself in the background
  document.addEventListener('visibilitychange',function(){if(document.hidden&&S.play&&S.play.pg){stopPlay(true,['fault','you left the app']);if(PGE.el) pgePaint()}});
  // what the running program is doing, for its tile and the editor: {t text, ids blocks, f 0..1 or -1}
  function progNow(name){var p=S.play;if(!p||!p.pg) return null;var now=p.paused||performance.now(),el=now-p.start;
    if(p.paused) return {t:'Paused',z:1,ids:p.pg.sb&&p.pg.sb.nx?[p.pg.sb.nx._n]:el<0?[]:pgNow(p.pg,el/1000*p.pg.sp,now).ids,f:p.rec.dur?Math.max(0,Math.min(1,el/p.rec.dur)):-1,s:Math.max(0,el/1000)};
    if(el<0) return {t:'Starts in '+Math.ceil(-el/1000)+' s',ids:[],f:-1,w:1};
    var n=pgNow(p.pg,el/1000*p.pg.sp,now),t=n.on.length===1&&name?tagOf(n.on[0])+' '+C.ch[n.on[0]].name:n.on.slice(0,3).map(tagOf).join(' + ')+(n.on.length>3?' +'+(n.on.length-3):'');
    return {t:(n.tap?'Waiting for your tap':n.ask?'Waiting for your answer':t||(n.wait?'Waiting'+(n.rw?' '+r1(n.rw)+' s':''):'Checking'))+(n.cnt?', '+n.cnt:''),rep:n.rep,ids:n.ids,f:p.rec.dur?Math.min(1,el/p.rec.dur):-1}}
  function stepRecord(now){
    if(!S.rec) return;
    var el=now-S.rec.start;
    if(el>=MAX_REC_MS||S.rec.pts.length>=MAX_PTS){stopRecord();return}
    recordSample(el,false);
  }
  playBtn.addEventListener('click',function(){
    if(!S.play){var f=recAt;startPlay(null,f>0?{from:f}:undefined);feedback('tap');return}
    if(S.play.seq||S.play.tl){stopPlay(true);return}
    if(S.play.paused) resumePlay(); else pausePlay();feedback('tap');
  });
  if(recStopB) recStopB.addEventListener('click',function(){if(S.play){stopPlay(true);feedback('ok')}});
  if(recResetB) recResetB.addEventListener('click',function(){if(S.play){rewindPlay();feedback('tap')}});
  recSelEl.addEventListener('change',function(){recSel=recSelEl.value;recNote='';recAt=0;syncRec()});
  // ---- build 220 · recording cards: tap to pick, ⋮ for Rename / Trim / Delete ----
  var RCI='<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>',
      RCMORE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',rcMenuEl=null;
  function rcCEsc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function rcCWave(r){var n=28,out=[],pts=r.pts||[],dur=r.dur||1,k=0;for(var c=0;c<n;c++){var t1=dur*(c+1)/n,mx=0;
      while(k<pts.length&&pts[k][0]<=t1){for(var j=1;j<pts[k].length;j++){var v=Math.abs(pts[k][j]||0);if(v>mx) mx=v}k++}out.push(mx)}
    return '<span class="rc-wv" aria-hidden="true">'+out.map(function(v){return '<i style="height:'+Math.max(2,Math.round(v/100*16))+'px"></i>'}).join('')+'</span>'}
  function rcCWhen(t){if(!t) return '';var d=new Date(t),n=new Date(),y=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1);
    var hm=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    if(d.toDateString()===n.toDateString()) return 'today '+hm;if(d.toDateString()===y.toDateString()) return 'yesterday';
    return d.toLocaleDateString([],{day:'numeric',month:'short'})}
  function rcCards(){var L=$('#rcList');if(!L||!RCI) return;rcCMenuClose();var cur=selectedRec();
    var hd=$('#rcHd');if(hd) hd.hidden=!C.rec.length;var cn=$('#rcCount');if(cn) cn.textContent=C.rec.length?String(C.rec.length):'';
    L.hidden=!C.rec.length;
    L.innerHTML=C.rec.map(function(r){var on=cur&&r.id===cur.id,w=rcCWhen(r.at);
      return '<div class="sq-it" role="listitem" tabindex="0" data-id="'+rcCEsc(r.id)+'" aria-current="'+(on?'true':'false')+'"><span class="sq-ic">'+RCI+'</span><span class="sq-tx"><b>'+rcCEsc(r.name||'Take')+'</b><small>'+rcCEsc(fmtTime(r.dur)+(w?' · '+w:''))+'</small>'+rcCWave(r)+'</span>'+
        '<button class="sq-mo" type="button" aria-label="More for '+rcCEsc(r.name||'recording')+'">'+RCMORE+'</button></div>'}).join('');
    rcCBusy()}
  function rcCBusy(){if(!RCI) return;var b=!!S.rec||!!S.play;Array.prototype.forEach.call(document.querySelectorAll('#rcList .sq-it'),function(it){if(it.classList.contains('dis')!==b) it.classList.toggle('dis',b);var m=it.querySelector('.sq-mo');if(m&&m.disabled!==b) m.disabled=b})}
  function rcCMenuClose(){if(rcMenuEl){rcMenuEl.remove();rcMenuEl=null;return true}return false}
  window.mk6RcMenuClose=rcCMenuClose;
  function rcCPick(id){if(S.rec||S.play) return;if(recSel===id) return;recSel=id;recNote='';recAt=0;syncRec()}
  function rcCMenu(btn,id){rcCMenuClose();rcCPick(id);var m=document.createElement('div');m.className='sq-menu';m.setAttribute('role','menu');
    m.innerHTML='<button type="button" role="menuitem" data-a="ren">Rename</button><button type="button" role="menuitem" data-a="trim">Trim &amp; edit</button><button type="button" role="menuitem" data-a="del" class="warn">Delete</button>';
    document.body.appendChild(m);rcMenuEl=m;
    var mo=document.querySelector('#rcList .sq-it[aria-current="true"] .sq-mo')||btn,r=mo.getBoundingClientRect(),mw=m.offsetWidth,mh=m.offsetHeight;
    m.style.left=Math.max(8,Math.min(innerWidth-mw-8,r.right-mw))+'px';m.style.top=(r.bottom+mh+8<innerHeight?r.bottom+4:r.top-mh-4)+'px';
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;var a=b.getAttribute('data-a');rcCMenuClose();feedback('tap');
      if(a==='ren'){recName.focus();if(recName.select) recName.select()}
      else if(a==='trim'){var ed=$('#recEd');if(ed){ed.open=true;ed.scrollIntoView({block:'start',behavior:'smooth'})}}
      else if(a==='del'){recDel.click();recDel.click()}});
    var fb=m.querySelector('button');if(fb) fb.focus()}
  (function(){var L=$('#rcList');if(!L) return;
    L.addEventListener('click',function(e){var it=e.target.closest('.sq-it');if(!it||it.classList.contains('dis')) return;var id=it.getAttribute('data-id');
      if(e.target.closest('.sq-mo')){rcCMenu(e.target.closest('.sq-mo'),id);return}rcCPick(id);feedback('tap')});
    L.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('sq-it')){e.preventDefault();rcCPick(e.target.getAttribute('data-id'))}});
    document.addEventListener('pointerdown',function(e){if(rcMenuEl&&!rcMenuEl.contains(e.target)&&!e.target.closest('#rcList .sq-mo')) rcCMenuClose()},true);
    recName.addEventListener('input',function(){var b=document.querySelector('#rcList .sq-it[aria-current="true"] .sq-tx b'),c=selectedRec();if(b&&c) b.textContent=c.name||'Take'})})();
  rcCards();
  recName.addEventListener('input',function(){
    var cur=selectedRec();
    if(!cur) return;
    cur.name=recName.value.slice(0,24);
    var o=recSelEl.options[recSelEl.selectedIndex];if(o)o.textContent=cur.name+' · '+fmtTime(cur.dur);
  });
  recName.addEventListener('change',function(){save();renderQuick()});
  (function(){var rq=$('#recQuick');if(rq) rq.addEventListener('change',function(){var cur=selectedRec();if(!cur) return;cur.btn=rq.checked;save();renderQuick();
    toast(rq.checked?'Added to Quick actions on the Drive screen.':'Removed from Quick actions.')})})();
  recDel.addEventListener('click',function(){
    var cur=selectedRec();
    if(!cur) return;
    if(!recDelArmed){
      recDelArmed=setTimeout(function(){recDelArmed=0;recDel.lastChild.textContent='Delete';recDel.classList.remove('warn')},3000);
      recDel.lastChild.textContent='Confirm';recDel.classList.add('warn');
      return;
    }
    clearTimeout(recDelArmed);recDelArmed=0;recDel.lastChild.textContent='Delete';recDel.classList.remove('warn');
    var rix=C.rec.indexOf(cur),rmod=store.active;
    C.rec=C.rec.filter(function(r){return r.id!==cur.id});
    recSel=null;recNote='Recording deleted.';save();syncRec();
    undoToast('"'+(cur.name||'Recording')+'" deleted',function(){if(store.active!==rmod||C.rec.indexOf(cur)>=0) return;C.rec.splice(Math.min(rix,C.rec.length),0,cur);recSel=cur.id;recNote='';save();syncRec();if(typeof renderQuick==='function') renderQuick()});
  });

  /* ---------- Backup ---------- */
  var ioText=$('#ioText'), ioApply=$('#ioApply'), ioMsg=$('#ioMsg');
  function exportJson(){
    return JSON.stringify({app:'mk6console',version:3,profiles:store.profiles.map(function(p){return {name:p.name,label:p.label||'',cfg:p.cfg}}),tpls:store.prefs.tpls});
  }
  function uniqueName(n){
    var base=n||'Imported model', name=base, k=2;
    while(store.profiles.some(function(p){return p.name===name})){name=(base.slice(0,20)+' ('+k+')');k++}
    return name;
  }
  function importText(text){
    ioApply.hidden=true;ioText.hidden=true;
    if(typeof text!=='string'||text.length>17000000){ioMsg.textContent='That file is too large to import.';return}
    var data;
    try{data=JSON.parse(text)}catch(e){ioMsg.textContent='That is not valid model data.';return}
    var list=data&&Array.isArray(data.profiles)?data.profiles:(data&&data.cfg?[data]:null);
    var hasT=!!(data&&Array.isArray(data.tpls)&&data.tpls.length);
    if((!list||!list.length)&&!hasT){ioMsg.textContent='No models found in that data.';return}
    list=list||[];
    var added=0;
    list.slice(0,MAX_MODELS).forEach(function(p){
      if(!p||typeof p!=='object'||store.profiles.length>=MAX_MODELS) return;
      store.profiles.push({id:uid(),name:uniqueName(tr(String(p.name||'Imported model').slice(0,24))),label:(typeof p.label==='string'?p.label.slice(0,24):''),cfg:sanitizeCfg(p.cfg)});
      added++;
    });
    var tAdd=0;
    if(data&&Array.isArray(data.tpls)) cleanTpls(data.tpls).forEach(function(t){if(store.prefs.tpls.length<10&&!store.prefs.tpls.some(function(o){return o.name===t.name})){store.prefs.tpls.push(t);tAdd++}});
    if(tAdd&&!added) save();
    if(added){save();syncProfiles()}
    ioMsg.textContent=(added?('Imported '+added+' model'+(added===1?'':'s')+'. Pick them in the Model list.'):(tAdd?'':(store.profiles.length>=MAX_MODELS?'Nothing could be imported: the model list is full ('+MAX_MODELS+'). Delete some models first.':'Nothing could be imported.')))+(tAdd?((added?' ':'')+'Imported '+tAdd+' layout template'+(tAdd===1?'':'s')+'.'):'');
  }
  // Restore can be started from Models as well as Backup, so every import / export result also shows as a message
  window.onImportText=function(t){importText(t);try{toast(ioMsg.textContent,4000)}catch(_){}};
  window.onFileResult=function(kind,result){
    if(result==='ok') ioMsg.textContent='Models saved to file.';
    else if(result==='cancel') ioMsg.textContent='Cancelled.';
    else{var fw='';try{fw=NB&&NB.fileWhy?String(NB.fileWhy()||''):''}catch(_){}ioMsg.textContent=(kind==='export'?'Could not save the file':'Could not read that file')+(fw?' ('+fw.slice(0,40)+')':'')+'.'}
    if(result!=='cancel') try{toast(ioMsg.textContent,4000)}catch(_){}
  };
  $('#exBtn').addEventListener('click',function(){
    var json=exportJson();
    if(NB){ioMsg.textContent='Choose where to save the file.';try{NB.exportFile('mk6-models.json',json)}catch(e){ioMsg.textContent='Could not save the file.'}return}
    ioText.hidden=false;ioApply.hidden=true;ioText.readOnly=true;ioText.value=json;ioText.focus();ioText.select();
    try{navigator.clipboard.writeText(json).catch(function(){})}catch(e){}
    ioMsg.textContent='Copy this text and keep it somewhere safe.';
  });
  $('#imBtn').addEventListener('click',function(){
    if(NB){ioMsg.textContent='Choose a model file.';try{NB.importFile()}catch(e){ioMsg.textContent='Could not read that file.'}return}
    ioText.hidden=false;ioApply.hidden=false;ioText.readOnly=false;ioText.value='';ioText.focus();
    ioMsg.textContent='Paste exported model data, then tap Apply import.';
  });
  ioApply.addEventListener('click',function(){importText(ioText.value)});

  /* ---------- Link, E-STOP, frames ---------- */
  var link=$('#link'), live=$('#live'), last=null, lastSend=0, sent=0, t0=performance.now(), lines=[];
  var hubMsg='';
  // hub status LED in the wiring: lit only while the status shows Hub active (link up, pairing done)
  function hubLinkUp(){return !!S.connected&&hubMsg!=='Pairing…'}
  // what the hub is really driving: nothing until the link is up (Hub active), back to 0 the moment it drops
  function liveO(i){return hubLinkUp()?(+rt.o[i]||0):0}
  var HUB_TEXT={off:'Bluetooth is off',btoff:'Bluetooth was switched off',denied:'Permission denied',unsupported:'BLE advertising not supported',error:'Bluetooth error'};
  S.bt=true;
  function paintBt(){
    var b=$('#btBtn');if(!b) return;
    b.setAttribute('data-bt',S.bt?'on':'off');
    b.setAttribute('aria-label',S.bt?'Bluetooth on':'Bluetooth off');
    b.title=S.bt?'Bluetooth is on':'Bluetooth is off. Tap to open Bluetooth settings.';
  }
  function readBt(){S.bt=(NB&&NB.btOn)?!!NB.btOn():true;if(S.bt&&typeof hubMsg==='string'&&!S.connected&&(hubMsg===HUB_TEXT.off||hubMsg===HUB_TEXT.btoff)){hubMsg='';paintLink()}paintBt()}
  (function(){var b=$('#btBtn');if(!b) return;b.addEventListener('click',function(){
    if(NB&&NB.btSettings){try{NB.btSettings()}catch(e){}}else toast(S.bt?'Bluetooth is on.':'Bluetooth is off.');
  })})();
  readBt();
  function paintLink(){
    link.setAttribute('aria-pressed',String(S.connected));
    paintLamps();
    var t=RH()?(hubMsg||(S.connected?hubOnTx():'Connect hub')):(GST.on?gsTx():NB?(S.connected?'Practice on':'Practice off'):(S.connected?'Simulation on':'Simulation off'));
    $('#linkText').textContent=t;
    var hs=$('#hubStat');if(hs){hs.setAttribute('data-st',!S.connected?'off':(hubMsg==='Pairing…'?'busy':'on'));hs.querySelector('span').textContent=t}
    link.setAttribute('data-st',!S.connected?'off':(hubMsg==='Pairing…'?'busy':'on'));
    link.setAttribute('aria-label',S.connected?'Disconnect hub':'Connect hub');paintBt();
    // dashboard: widgets dim while the hub is not active; the lost banner goes away once the hub is back
    document.documentElement.classList.toggle('nolink',!S.connected);
    if(!S.connected){crzOff(true);S.lock=false}
    var lb=$('#lostBanner');if(lb&&S.connected) lb.hidden=true;
    // While the hub is active, the dashboard's Edit / Reset / model picker are locked so they cannot be hit by accident
    ['#dbEdit','#dbReset','#dbModel'].forEach(function(q){var b=$(q);if(b) b.disabled=!!S.connected&&RH()&&!bdEditing});
    // upright board: editing is only for when the hub is stopped; starting the hub ends it
    if(S.connected&&RH()&&bdEditing&&!dashOn()&&typeof bdEditEnd==='function') bdEditEnd(true);
    if(typeof bdEditPaint==='function') bdEditPaint();
    if(!S.connected) refs.forEach(function(r){r.sent.textContent='not sent'});
  }
  link.addEventListener('click',function(){
    if(bdEditing){toast('Finish editing first, then connect the hub.');return}
    if(GST.on){toast('The hub is on the other phone. Tap Leave to go back to your own model.',4000);return}
    last=null;
    if(RH()){
      if(S.connected){wantLink=false;NB.stop();S.connected=false;hubMsg='';stopPlay(true,['fault','the hub was disconnected']);if(store.prefs.linkOn){store.prefs.linkOn=false;save()}}
      else{
        // build 357: a Connect that the user taps tries every hub again; only "Drive without Hub n" and the tries after a drop keep a hub out
        if(!SKIPKEEP) S.skip=null;SKIPKEEP=false;
        if(!hubsReady()) return;
        sendHall();
        wantLink=true;hubMsg='Pairing…';S.connected=true;
        NB.start(hubMods());
      }
      paintLink();if(S.connected) lkArm();return;
    }
    S.connected=!S.connected;paintLink();
    // practice: the same safety lock as a real hub
    if(S.connected) lkArm();
  });
  // Auto-reconnect: if the hub link was on when the app went to the background, bring it back (channels at zero) on return
  var wantLink=false,resumeAt=0,relinkTries=0;
  // battery: keep the screen awake while a hub is linked, and for 2 minutes after it stops; then let the phone dim as usual
  var AWK={on:null,tm:0};
  // build 294: Settings › Display › Keep screen on: On (never dims while the app is open, the default) or Off (the phone dims as usual)
  function awake(on){clearTimeout(AWK.tm);var kp=store.prefs.keep;
    if(kp==='on'||kp==='off'){var w=kp==='on';if(AWK.on!==w){AWK.on=w;try{NB&&NB.keepAwake&&NB.keepAwake(w)}catch(_){}}return}
    if(on){if(AWK.on!==true){AWK.on=true;try{NB&&NB.keepAwake&&NB.keepAwake(true)}catch(_){}}return}
    AWK.tm=setTimeout(function(){if(S.connected) return;AWK.on=false;try{NB&&NB.keepAwake&&NB.keepAwake(false)}catch(_){}},120000)}
  // build 335: "error:2" from the link = the third hub of the list (hubMods order) failed
  function hubKindTag(q){return isC1(q)?'C1':isMi(q)?'Mi':isLego(q)?'LEGO':isHH(q)?'H'+(C.hubT[q]-10)+'.0':''}
  function hubFailText(q){var k=hubKindTag(q);return 'Hub '+(q+1)+(k?' ('+k+')':'')+' did not answer, so all hubs stopped. Switch it on and tap Connect again.'}
  window.mk6HubFailText=hubFailText;
  // build 338: model change while a hub link is on: stop the old model's hubs, wait for the link to say "stopped"
  // (the phone cannot start a new link while the old one is closing), then connect the new model's hubs
  var MSW={on:false,tm:0};
  function modelRelink(){
    S.skip=null;clearTimeout(MSW.tm);MSW.on=true;wantLink=false;relinkTries=0;
    try{NB.stop()}catch(_){}
    S.connected=false;hubMsg='Changing hubs\u2026';stopPlay(true,['fault','the model was changed']);if(store.prefs.linkOn){store.prefs.linkOn=false;save()}
    // the link said nothing for 4 s: start the new model's hubs anyway
    MSW.tm=setTimeout(function(){if(MSW.on) modelRelinkGo()},4000);
  }
  function modelRelinkGo(){
    clearTimeout(MSW.tm);MSW.on=false;
    if(!RH()||S.connected||S.estop||S.bt===false||bdEditing){hubMsg='';paintLink();return}
    var nm=(activeProfile()||{}).name||'this model';
    if(!linkSlots().length||!hubsReady()){hubMsg='';paintLink();live.textContent='Hubs stopped for the model change.';return}
    sendHall();zeroAll();last=null;wantLink=true;hubMsg='Pairing\u2026';S.connected=true;
    try{NB.start(hubMods())}catch(e){S.connected=false;hubMsg='';wantLink=false}
    paintLink();if(S.connected){lkArm();toast('Model changed: connecting the hubs of '+nm+'. Motors are at zero.',4000)}
  }
  window.mk6ModelRelink=function(){return {on:MSW.on}};
  window.onHubState=function(s){
    s=String(s);var fm=/^error:(\d+)$/.exec(s);
    // build 338: the old model's link has closed after a model change: connect the new model's hubs
    if(MSW.on&&(s==='stopped'||s==='error'||fm)){S.failHub=-1;S.connected=false;hubMsg='';setTimeout(modelRelinkGo,150);return}
    if(MSW.on&&(s==='connecting'||s==='ready')) return;
    if(fm){var fsl=linkSlots()[+fm[1]];S.failHub=fsl!==undefined?fsl:-1;s='error'}
    else if(s==='connecting'||s==='ready'||s==='error') S.failHub=-1;
    setTimeout(function(){awake(!!S.connected)},0);
    if(!RH()&&s!=='stopped') return;
    last=null;
    if(s==='connecting'){S.connected=true;hubMsg='Pairing…'}
    else if(s==='ready'){S.connected=true;hubMsg='';relinkTries=0;feedback('ok');var wzs=$('#wizSheet');if(wzs) wzs.remove(); // the sheet that finds hubs has done its work
      setTimeout(function(){try{window.mk6ProbAuto&&window.mk6ProbAuto()}catch(_){}},800);setTimeout(function(){try{if(!/[?&]mk6test\b/.test(location.search)||window.__hubAsk) window.mk6HubAsk()}catch(_){}},1200);if(RH()&&!store.prefs.linkOn){store.prefs.linkOn=true;save()}}
    else if(s==='stopped'){
      if(S.connected&&window.mk6PadEv) window.mk6PadEv('link');
      S.connected=false;hubMsg='';stopPlay(true,['fault','the hub was disconnected']);
      if(wantLink&&RH()&&store.prefs.relink&&S.bt!==false&&!S.estop&&Date.now()-resumeAt<3000&&relinkTries<3){
        if(!hubsReady()) return;sendHall();relinkTries++;zeroAll();hubMsg='Pairing…';S.connected=true;
        try{NB.start(hubMods());toast('Reconnecting the hub. Motors are at zero.',4000)}catch(e){S.connected=false;hubMsg=''}
      }
    }
    else{
      wantLink=false;if(store.prefs.linkOn){store.prefs.linkOn=false;save()}
      var was=S.connected&&(s==='error');
      S.connected=false;hubMsg=HUB_TEXT[s]||'Error';
      // build 335: the hub that failed is named in the pill and in a message (the link still stops every hub)
      var fh=s==='error'&&S.failHub>=0?S.failHub:-1,fk=fh>=0?hubKindTag(fh):'';
      if(fh>=0) hubMsg='Hub '+(fh+1)+(fk?' \u00b7 '+fk:'')+' failed';
      live.textContent=hubMsg;stopPlay(true,['fault',fh>=0?'Hub '+(fh+1)+' lost':s==='btoff'||s==='off'?'Bluetooth was switched off':'the hub link was lost']);feedback('lost');
      if(was){var lb2=$('#lostBanner');if(lb2){lb2.hidden=false;if(toastEl){clearTimeout(toastTimer);toastEl.hidden=true}}else toast('Hub link lost. Motors stopped.',6000)} // build 297: the red banner alone, not a toast with the same words on top of it
      // build 357: the card on the board says it all (which hub, and that all hubs stopped), so no banner or message on top of it
      if(fh>=0){if(nhFailShow()){var lb3=$('#lostBanner');if(lb3) lb3.hidden=true}else toast(hubFailText(fh),8000)}
    }
    paintLink();
    // safety lock: nothing moves until every control is at rest
    if(s==='ready'&&S.connected) lkArm();
  };
  (function(){var lb=$('#lostBanner');if(lb) lb.addEventListener('click',function(){lb.hidden=true})})();
  var es=$('#estop'), banner=$('#esBanner');
  function paintEstop(){
    if(S.estop) crzOff(true);
    es.setAttribute('aria-pressed',String(S.estop));
    es.textContent=S.estop?'Release':'E-Stop';es.setAttribute('aria-label',S.estop?'Release emergency stop':'Emergency stop');
    banner.hidden=!S.estop;
    // build 289: the banner names what turned E-Stop on (Volume Up, the gamepad, the colour & distance sensor...)
    if(S.estop) banner.textContent='E-Stop is on ('+(S.esWhy||'Volume Up')+'). Every channel is locked at 0. Tap here to release.';
    // build 292: the LEGO hubs hear of E-Stop too, so a motor stops at once without its slow-down ramp
    if(paintEstop.was!==!!S.estop){paintEstop.was=!!S.estop;if(S.connected) sendHallCfg()}
    paintLamps();
    syncLock();paintRec();
  }
  // Start / stop button in 'Output only' mode: the hub link stays up, but every channel is held at 0 while outputs are off
  function toggleOut(it){
    S.outOff=!S.outOff;
    S.outMsk=[it.o0,it.o1,it.o2,it.o3,it.o4,it.o5].map(function(x){return x!==0});
    if(S.outOff){stopRecord();stopPlay(false,['fault','the hub output was switched off']);for(var i=0;i<NMAX;i++) if(isActive(i)&&S.outMsk[i%PER]) setT(i,0,false)}
    last=null;tick();
    live.textContent=S.outOff?'Hub output is off: the chosen channels are held at 0':'Hub output is on';
  }
  // E-Stop black box: the last 10 s of every channel's output, kept while running and frozen when E-Stop goes on
  var BBX={buf:[],last:0}, BBK='mk6bb';
  function bbRec(now){
    if(S.estop||now-BBX.last<90) return;BBX.last=now;
    var t=Date.now(),o=new Array(NMAX);for(var i=0;i<NMAX;i++) o[i]=Math.round(rt.o[i]||0);
    BBX.buf.push({t:t,o:o});while(BBX.buf.length&&t-BBX.buf[0].t>10500) BBX.buf.shift();
  }
  function bbLoad(){try{var a=JSON.parse(localStorage.getItem(BBK)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
  function bbSave(){
    var at=Date.now(),buf=BBX.buf.slice();if(buf.length<2) return;
    var o=new Array(NMAX);for(var i=0;i<NMAX;i++) o[i]=Math.round(rt.o[i]||0);buf.push({t:at,o:o});
    var used=activeIdx().filter(function(c){return buf.some(function(p){return p.o[c]!==0})});
    if(!used.length) used=activeIdx().slice(0,4);
    var rec={at:at,m:(store.profiles.filter(function(p){return p.id===store.active})[0]||{}).name||'',
      ch:used.map(function(c){return {t:tagOf(c),n:C.ch[c].name}}),d:buf.map(function(p){return [p.t-at].concat(used.map(function(c){return p.o[c]}))})};
    var a=bbLoad();a.unshift(rec);a=a.slice(0,3);try{localStorage.setItem(BBK,JSON.stringify(a))}catch(e){}
    BBX.buf=[];
  }
  function setEstop(on,why){
    if(S.estop===on) return;
    if(on) S.esWhy=why||'';
    setTimeout(function(){if(window.mk6PadEv) window.mk6PadEv(on?'estop':'estopoff')},0);
    if(on) bbSave();
    S.estop=on;
    stopRecord();stopPlay(false,['fault','E-Stop'+(why?' ('+why+')':'')]);
    zeroAll();
    last=null;tick();paintEstop();
    live.textContent=S.estop?'E-Stop is on: every channel is locked at 0':'E-Stop released';
    feedback(S.estop?'estop':'release');
  }
  es.addEventListener('click',function(){setEstop(!S.estop,'E-Stop button')});
  // The on-screen E-Stop button is gone: Volume Up turns E-Stop on (MainActivity sends the key here),
  // and only a tap on the red banner releases it, so a second panic press never restarts the motors.
  window.mk6Awake=function(){awake(!!S.connected)};
  window.mk6VolUp=function(w){if(!S.estop){setEstop(true,w||'Volume Up');
      // build 397: said once, at the first press: a phone's volume keys do something else in every other app
      try{if(!localStorage.getItem('mk6volTold')){localStorage.setItem('mk6volTold','1');setTimeout(function(){if(S.estop) toast('In this app both volume keys are the emergency stop. The loudness is in Settings: App volume and System volume.',8000)},250)}}catch(_){}}
    else toast('E-Stop is on. Tap the red '+(document.documentElement.classList.contains('cab-pro')?'button':'banner')+' to release it.')};
  banner.setAttribute('tabindex','0');
  banner.addEventListener('click',function(){if(S.estop){setEstop(false);feedback('ok')}});
  banner.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&S.estop){e.preventDefault();setEstop(false)}});

  // the frame log is only written to the page while it is on screen (it used to re-layout on every frame sent)
  var LOGVIS=!window.IntersectionObserver, logDirty=false;
  function logFlush(){logDirty=false;var el=$('#log');el.textContent=lines.join('\n');el.scrollTop=el.scrollHeight}
  if(window.IntersectionObserver&&$('#log')) new IntersectionObserver(function(es){LOGVIS=es[es.length-1].isIntersecting;if(LOGVIS&&logDirty) logFlush()}).observe($('#log'));
  function logFrame(f){
    var s=((performance.now()-t0)/1000).toFixed(1).padStart(6,' ');
    var slots=linkSlots(), multi=activeSlots().length>1;
    slots.forEach(function(sl,n){
      var part=f.slice(n*PER,n*PER+PER).map(function(v,j){return L[j]+fmt(v).padStart(4,' ')}).join(' ');
      lines.push(s+'s  '+(multi?'M'+(C.hubs[sl]+1)+' ':'')+part);
    });
    while(lines.length>60) lines.shift();
    if(LOGVIS) logFlush(); else logDirty=true;
  }

  // battery saver: after 5 s with every output at 0 the radio advertises less often; the first non-zero frame brings full rate back
  // build 294: Settings › Battery › Hub battery saver 5, 10 or 15 min: after that long with every output at 0 the app
  // disconnects from the hubs (LEGO hubs then switch themselves off); Connect drives again
  var SAV={idle:false,since:0};
  function saverStep(moving,now){
    var mn=+store.prefs.saverMin||0,on=mn>0&&RH()&&S.connected&&hubMsg!=='Pairing…';
    if(!on||moving){SAV.since=0;if(SAV.idle){SAV.idle=false;try{NB.idle(false)}catch(_){}}return}
    if(!SAV.since) SAV.since=now;
    if(!SAV.idle&&NB.idle&&now-SAV.since>5000){SAV.idle=true;try{NB.idle(true)}catch(_){}}
    if(now-SAV.since>mn*60000*(window.__mk6SavScale||1)&&!S.play&&!S.rec&&!bdEditing){SAV.since=0;if(SAV.idle){SAV.idle=false;try{NB.idle(false)}catch(_){}}
      link.click();feedback('warn');toast('Hubs disconnected after '+mn+' minutes without driving, to save their batteries. Tap Connect to drive again.',7000)}
  }
  window.mk6Saver=function(){return SAV.idle};
  function tick(){
    padPoll();tiltStep();bbRec(performance.now());
    // build 257 (overall review pick 5): the board is drawn only while Drive is on screen (it was drawn on Home and Settings too)
    if(C.layout==='board'&&!document.hidden&&bdSeen()) paintBoard();
    var now=performance.now();
    stepRecord(now);stepPlay(now);swStep(now);nwStep(now);
    safetyStep(now);
    var vals=outStep();
    for(var i=0;i<NMAX;i++){
      if(!isActive(i)) continue;
      var o=Math.round(rt.o[i]),v=vals[i];
      var r=refs[i]||chRef(i);
      var rk=o+'|'+(S.estop?1:0)+(plkC(i)?1:0)+(r.locked?1:0)+(S.connected?v:'')+(C.ch[i].kind==='light'?(rt.t[i]>0?'L':'l'):'');
      if(r._rk===rk) continue;r._rk=rk;
      r.track.classList.toggle('dis',!!(S.estop||plkC(i)||r.locked));
      r.fill.style.setProperty('--lf',String((50+Math.min(0,o)/2)/100));
      r.fill.style.setProperty('--wf',String(Math.abs(o)/200));
      r.track.classList.toggle('neg',o<0);
      r.track.classList.toggle('idle',o===0);
      r.meter.style.setProperty('--m',String(Math.abs(o)));
      r.mw.classList.toggle('up',o>0);r.mw.classList.toggle('down',o<0);r.mw.classList.toggle('neg',o<0);
      if(S.connected) r.sent.textContent='out '+fmt(v);
      if(C.ch[i].kind==='light'){var lon=rt.t[i]>0;r.ltOn.setAttribute('aria-checked',String(lon));var lt2=lon?'On':'Off';if(r.ltOn.textContent!==lt2) r.ltOn.textContent=lt2}
    }
    if(S.rec||S.play) paintRecStatus(now);
    if(!S.connected) return;
    var frame=frameOf(vals);
    var changed=!last||last.length!==frame.length||frame.some(function(v,k){return v!==last[k]});
    var moving=frame.some(function(v){return v!==0});
    saverStep(moving,now);
    if(changed||now-lastSend>(moving?150:1000)){
      transport.send(frame,changed);
      last=frame;lastSend=now;sent++;
      $('#count').textContent=sent+' frames';
    }
  }

  syncAll();
  paintLink();
  paintEstop();

  // ---- Sequences and quick actions ----
  var seqSel=$('#seqSel'), seqName=$('#seqName'), seqLoop=$('#seqLoop'), seqReps=$('#seqReps'), seqSpeed=$('#seqSpeed'), seqDelay=$('#seqDelay'), seqInfo=$('#seqInfo');
  var seqRun=$('#seqRun'), quickCard=$('#quickCard'), quickEl=$('#quick'), seqCur_=null, quickBtns=[];
  function setSeqNote(t){var a=$('#seqNote'),b=$('#qNote');if(a)a.textContent=t||'';if(b)b.textContent=t||''}
  // build 167: any sequence without tracks (older data put straight into C) gets them
  function seqFix(){(C.seq||[]).forEach(function(q){if(!q.tk||!Array.isArray(q.tk.b)) q.tk=stepsToTk(seqNorm(Array.isArray(q.steps)?q.steps:[]))})}
  function seqCur(){seqFix();
    var f=C.seq.filter(function(x){return x.id===seqCur_})[0];
    return f||C.seq[0]||null;
  }
  function paintSeqInfo(){
    var sq=seqCur();
    if(!sq){seqInfo.textContent='No program yet.';return}
    seqInfo.textContent='To do steps more than once, put them in a repeat block.';
  }
  var recQBtns=[];
  function runRecBtn(r){
    if(S.play&&S.play.rid===r.id&&!S.play.paused){stopPlay(true);return}
    if(S.play&&S.play.paused) stopPlay(true);
    if(S.play||S.rec||S.estop) return;
    startPlay(r,{rid:r.id});
  }
  // build 159: Drive tools › Quick actions: one switch per sequence and recording
  var QAI={seq:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H3" /><path d="M10 12H3" /><path d="M10 19H3" /><path d="M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z" /></svg>',rec:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1" /><circle cx="12" cy="12" r="10" /></svg>'};
  function qaPaint(){
    var L=$('#qaList');if(!L) return;L.innerHTML='';
    var add=function(kind,o){var r=document.createElement('div');r.className='qa-row';
      r.innerHTML='<i style="--k:'+(kind==='seq'?'#EF9F27':'#E24B4A')+'">'+QAI[kind]+'</i><span><b></b><small></small></span><button class="qa-sw" type="button" role="switch"></button>';
      r.querySelector('b').textContent=o.name||'';r.querySelector('small').textContent=kind==='seq'?'Program':'Recording · '+fmtTime(o.dur||0);
      var sw=r.querySelector('.qa-sw'),on=function(){return kind==='seq'?!o.nq:!!o.btn};sw.setAttribute('aria-checked',String(on()));sw.setAttribute('aria-label',o.name||'');
      sw.addEventListener('click',function(){if(kind==='seq'){if(o.nq) delete o.nq; else o.nq=true}else o.btn=!o.btn;save();renderQuick();sw.setAttribute('aria-checked',String(on()))});
      L.appendChild(r)};
    C.seq.forEach(function(q){add('seq',q)});C.rec.forEach(function(q){add('rec',q)});
    $('#qaNone').hidden=!!(C.seq.length||C.rec.length);
  }
  window.mk6QaPaint=qaPaint;
  // build 239: Quick actions as tiles: kind icon, name, what it does (blocks, length, loop, channels), a play key and a progress line
  var QCH=['#E24B4A','#1D9E75','#378ADD','#EF9F27','#9B6BD8','#9C6B3F'];
  function qaTile(kind,o,meta,chs){
    var b=document.createElement('button');b.type='button';b.className='qa-t'+(kind==='rec'?' qrec':'');
    b.innerHTML='<span class="qg" aria-hidden="true"></span><i class="qi" style="--k:'+(kind==='seq'?'#EF9F27':'#E24B4A')+'">'+QAI[kind]+'</i><span class="qt"><b></b><small></small><span class="qcs"></span></span><span class="qbar" aria-hidden="true"></span>';
    b.querySelector('b').textContent=o.name||'';var sm=b.querySelector('small'),cs=b.querySelector('.qcs');
    meta.forEach(function(m){var e=document.createElement('span');e.textContent=m;sm.appendChild(e)});
    (chs||[]).slice(0,6).forEach(function(c){var e=document.createElement('em');e.className='qc';e.style.setProperty('--cc',QCH[c%6]);e.textContent='ABCDEF'[c%6]+(c>=6?Math.floor(c/6)+1:'');cs.appendChild(e)});
    if(chs&&chs.length>6){var e=document.createElement('em');e.className='qc qc-more';e.textContent='+'+(chs.length-6);cs.appendChild(e)}
    return b}
  function renderQuick(){
    quickEl.innerHTML='';quickBtns=[];recQBtns=[];seqFix();
    var rq=C.rec.filter(function(r){return r.btn});
    quickCard.hidden=!C.seq.some(function(q){return !q.nq})&&!rq.length;
    C.seq.forEach(function(sq){
      if(sq.nq) return; // build 159: hidden on the Quick actions page
      // build 346: the tile starts and stops the program; one without an end says so and has no progress line
      var has=pgHas(sq),n=pgCount(pgOf(sq)),chs=has?pgChans(pgOf(sq)):[];
      var meta=has?[n+' block'+(n===1?'':'s'),pgLenTx(sq)]:['Empty'];
      var b=qaTile('seq',sq,meta.filter(Boolean),chs);
      b.addEventListener('click',function(){runSeq(sq.id)});
      quickEl.appendChild(b);quickBtns.push({b:b,sq:sq,no:!has});
    });
    // recordings ticked "Show as a quick button" replay with one tap
    rq.forEach(function(r){
      var b=qaTile('rec',r,['Recording',fmtTime(r.dur||0)]);
      b.addEventListener('click',function(){noteInput();runRecBtn(r)});
      quickEl.appendChild(b);recQBtns.push({b:b,r:r});
    });
    var qn=$('#qaCount');if(qn) qn.textContent=String(quickBtns.length+recQBtns.length);
    paintQuick();
  }
  var qaEd=$('#qaEdit');if(qaEd) qaEd.addEventListener('click',function(){if(typeof v2Go==='function') v2Go('d-qa');else mk6Go('d-qa')});
  var qaRaf=0;
  function qaProg(){qaRaf=0;var any=false,now=performance.now();
    quickBtns.concat(recQBtns).forEach(function(q){if(!q.b.classList.contains('on')||!S.play){q.b.style.removeProperty('--p');return}any=true;
      if(S.play.pg&&!S.play.rec.dur){q.b.style.removeProperty('--p');return}
      var d=S.play.rec&&S.play.rec.dur||1,t=((S.play.paused||now)-S.play.start)%(d||1);q.b.style.setProperty('--p',Math.max(0,Math.min(1,t/d)).toFixed(3))});
    if(any) qaRaf=requestAnimationFrame(qaProg)}
  function qaKey(b,on,dis){if(b.classList.contains('on')!==on) b.classList.toggle('on',on);var g=b.querySelector('.qg'),t=on?'\u25A0':'\u25B6';if(g.textContent!==t) g.textContent=t;
    if(b.disabled!==dis) b.disabled=dis;b.setAttribute('aria-label',(on?'Stop ':'Play ')+b.querySelector('b').textContent)}
  function paintQuick(){
    seqFix();
    if(!quickBtns) return;
    pgtPaint();
    recQBtns.forEach(function(q){var mine=!!(S.play&&S.play.rid===q.r.id);qaKey(q.b,mine,!mine&&(!!S.rec||!!S.play||S.estop))});
    quickBtns.forEach(function(q){var mine=!!(S.play&&S.play.seq===q.sq.id);qaKey(q.b,mine,!mine&&(!!S.rec||!!S.play||S.estop||q.no))});
    if(!qaRaf&&S.play) qaRaf=requestAnimationFrame(qaProg);else if(!S.play) quickBtns.concat(recQBtns).forEach(function(q){q.b.style.removeProperty('--p')});
    sqPlayPaint();
    var cur=seqCur();
    seqRun.textContent=(S.play&&cur&&S.play.seq===cur.id)?'Stop':'Run';
    seqRun.disabled=!cur||!pgHas(cur)||(!S.play&&(S.estop||!!S.rec))||(!!S.play&&S.play.seq!==cur.id);
    if(typeof paintBoard==='function') paintBoard();
  }
  function runSeq(id,test){
    var sq=C.seq.filter(function(x){return x.id===id})[0];
    if(!sq) return;
    if(S.play&&S.play.seq===id){stopPlay(true,['you','you tapped Stop']);setSeqNote('');return}
    setSeqNote('');
    if(S.play||S.rec||S.estop||!pgHas(sq)) return;
    // build 350: test = {pg one block or the rest from a block, ids, t words}: the same way to start, the same stops
    var pg=test?test.pg:pgOf(sq),l=pgLen(pg,{_sp:sq.speed||1}),nd=pgNeeds(pg,id);
    if(nd.why){feedback('warn');if(nd.cm&&PGE&&PGE.el){pgeBad(pgeIds(id,test),nd.n);cmOpen(nd.why.split(' Open the program')[0]);return false}toast('Program not started. '+nd.why,6000);pgeBad(pgeIds(id,test),nd.n);return false}
    var sk=pgSkipWhy(pg,nd);if(sk){feedback('warn');toast('Program not started. '+sk,6000);return false}
    var pw=nd.pad&&padWhy();if(pw){feedback('warn');toast('Program not started. '+pw,6000);pgeBad(pgeIds(id,test),nd.pn);return false}
    // build 347: every way to start a program comes through here: no sensor reading, no start
    if(nd.sen.length){if(S.connected){LG.nextAt=0;lgPoll()}var why=pgSenWhy(nd.sen);if(why){feedback('warn');toast('Program not started. '+why,6000);pgeBad(pgeIds(id,test),nd.sn[nd.sen.bad]);return false}}
    startPlay({id:sq.id,name:sq.name,dur:l.inf||l.v?0:Math.max(1,l.s*1000/(sq.speed||1)),pts:[]},{seq:id,pg:pg,speed:sq.speed,delay:test?0:sq.delay,test:test||null,fr:sq.fr===true});
  }
  function syncSeq(){
    if(!seqSel) return;
    var cur=seqCur();seqCur_=cur?cur.id:null;
    seqSel.innerHTML='';
    if(!C.seq.length){var o=document.createElement('option');o.value='';o.textContent='No programs yet';seqSel.appendChild(o)}
    C.seq.forEach(function(x){var o=document.createElement('option');o.value=x.id;o.textContent=x.name||'(unnamed)';seqSel.appendChild(o)});
    if(cur) seqSel.value=cur.id;
    seqSel.disabled=!C.seq.length;
    seqName.value=cur?cur.name:'';seqName.disabled=!cur;
    seqLoop.checked=!!(cur&&cur.loop);seqLoop.disabled=!cur;
    seqReps.value=String(cur?cur.reps:1);seqSpeed.value=String(cur?cur.speed:1);seqDelay.value=String(cur?cur.delay:0);
    seqReps.disabled=!cur||!!cur.loop;seqSpeed.disabled=!cur;seqDelay.disabled=!cur;
    $('#seqDup').disabled=!cur||C.seq.length>=MAX_SEQ;
    $('#seqDel').disabled=!cur;
    $('#seqNew').disabled=C.seq.length>=MAX_SEQ;
    paintSeqInfo();sqPaint();renderQuick();buildGpMap();if(window.mk6GpCmb) window.mk6GpCmb();if(typeof pgeSync==='function') pgeSync();if(typeof pgtPaint==='function') pgtPaint(true);
  }
  seqSel.addEventListener('change',function(){seqCur_=seqSel.value;syncSeq()});
  seqName.addEventListener('input',function(){
    var c=seqCur();if(!c) return;c.name=seqName.value.slice(0,24);
    var o=seqSel.options[seqSel.selectedIndex];if(o)o.textContent=c.name||'(unnamed)';
    quickBtns.forEach(function(q){if(q.sq===c)q.b.textContent='\u25B6 '+c.name});
  });
  seqName.addEventListener('change',function(){save();renderQuick();sqPaint()});
  seqLoop.addEventListener('change',function(){var c=seqCur();if(c){c.loop=seqLoop.checked;seqReps.disabled=!!c.loop;save()}});
  seqReps.addEventListener('change',function(){var c=seqCur();if(c){c.reps=pickOf(seqReps.value,[1,2,3,5,10],1);save()}});
  seqSpeed.addEventListener('change',function(){var c=seqCur();if(c){c.speed=pickOf(seqSpeed.value,[0.5,0.75,1,1.5,2],1);save();paintSeqInfo()}});
  seqDelay.addEventListener('change',function(){var c=seqCur();if(c){c.delay=pickOf(seqDelay.value,[0,1,2,3,5,10],0);save()}});
  $('#seqNew').addEventListener('click',function(){feedback('tap');pgxOpen()});
  function seqAdd(){
    if(C.seq.length>=MAX_SEQ) return;
    var n={id:uid(),name:'Program '+(C.seq.length+1),loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:activeIdx().slice(0,4),z:null,mk:[]}};
    C.seq.push(n);seqCur_=n.id;save();syncSeq();return n;
  }
  $('#seqDup').addEventListener('click',function(){
    var c=seqCur();if(!c||C.seq.length>=MAX_SEQ) return;
    var n=JSON.parse(JSON.stringify(c));n.id=uid();n.name=(c.name+' copy').slice(0,24);
    C.seq.push(n);seqCur_=n.id;save();syncSeq();
  });
  $('#seqDel').addEventListener('click',function(){
    var c=seqCur();if(!c) return;
    if(S.play&&S.play.seq===c.id) stopPlay(true);
    var six=C.seq.indexOf(c),smod=store.active;
    C.seq=C.seq.filter(function(x){return x!==c});seqCur_=null;save();syncSeq();
    undoToast('"'+(c.name||'Program')+'" deleted',function(){if(store.active!==smod||C.seq.indexOf(c)>=0) return;C.seq.splice(Math.min(six,C.seq.length),0,c);seqCur_=c.id;save();syncSeq();renderQuick()});
  });
  seqRun.addEventListener('click',function(){var c=seqCur();if(c) runSeq(c.id)});
  // ---- build 219 · Sequences page: one card per sequence (▶ runs it, ⋮ for Rename / Copy / Delete), settings as chips ----
  var SQI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H3"/><path d="M10 12H3"/><path d="M10 19H3"/><path d="M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z"/></svg>',
      SQPLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',SQSTOP='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
      SQMORE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  var SQOPT={reps:[[1,'1×'],[2,'2×'],[3,'3×'],[5,'5×'],[10,'10×']],speed:[[0.5,'0.5×'],[0.75,'0.75×'],[1,'1×'],[1.5,'1.5×'],[2,'2×']],delay:[[0,'Now'],[1,'1 s'],[2,'2 s'],[3,'3 s'],[5,'5 s'],[10,'10 s']]};
  var SQSEL={reps:seqReps,speed:seqSpeed,delay:seqDelay},sqMenuEl=null;
  function sqEsc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function sqMeta(q){if(!pgHas(q)) return 'Empty · no blocks yet';var n=pgCount(pgOf(q));
    return n+' block'+(n===1?'':'s')+' · '+pgLenTx(q)}
  // build 228: start an empty sequence from a ready pattern
  function sqTpl(q,t){var act=activeIdx(),mot=act.filter(function(i){return C.ch[i].kind!=='light'}),lit=act.filter(function(i){return C.ch[i].kind==='light'});
    var m=mot.length?mot[0]:act[0],l=lit.length?lit[0]:(act[2]!=null?act[2]:act[0]),b=[],nm='';
    if(m==null){toast('Turn on a channel first.');return}
    if(t==='bf'){nm='Back and forth';b=[{c:m,t:0,d:2,p:60,e:0,m:0},{c:m,t:2.5,d:2,p:-60,e:0,m:0}]}
    else if(t==='bl'){nm='Blink lights';for(var k=0;k<5;k++) b.push({c:l,t:k,d:0.5,p:100,e:0,m:0})}
    else{nm='Crane lift';b=[{c:m,t:0,d:2,p:60,e:0,m:0},{c:m,t:3,d:2,p:-60,e:0,m:0}]}
    q.pg=cleanPg(pgConv({tk:cleanTk({b:b}),reps:1}));q.name=nm;
    save();syncSeq();feedback('ok');toast(nm+' added. Tap Open blocks to change it.')}
  function sqPaint(){
    var L=$('#sqList');if(!L||!SQOPT) return;sqMenuClose();var cur=seqCur();
    var cnt=$('#sqCount');if(cnt) cnt.textContent=C.seq.length?(C.seq.length+' · tap ▶ to run'):'';
    if(!C.seq.length){L.innerHTML='<div class="sq-none">No programs yet. Tap + New to make one.</div>'}
    else L.innerHTML=C.seq.map(function(q){var on=cur&&q.id===cur.id;
      return '<div class="sq-it'+(runLast(q.id)?' sq-lr':'')+'" role="listitem" tabindex="0" data-id="'+sqEsc(q.id)+'" aria-current="'+(on?'true':'false')+'"><span class="sq-ic">'+SQI+'</span><span class="sq-tx"><b>'+sqEsc(q.name||'(unnamed)')+'</b><small>'+sqEsc(sqMeta(q))+(!q.pg&&q.tk.b.length?'<i class="sq-from"> · made from your sequence</i>':'')+'</small></span>'+
        (pgHas(q)?'':'<button class="sq-add" type="button">+ Add blocks</button><small class="sq-tpll">Or start from a pattern</small><span class="sq-tpl"><button type="button" data-t="bf">Back &amp; forth</button><button type="button" data-t="bl">Blink lights</button><button type="button" data-t="cl">Crane lift</button></span>')+'<button class="sq-pl" type="button" aria-label="Run '+sqEsc(q.name||'program')+'">'+SQPLAY+'</button><button class="sq-mo" type="button" aria-label="More for '+sqEsc(q.name||'program')+'">'+SQMORE+'</button>'+sqRunLn(q)+'</div>'}).join('');
    var sf=$('#sqFind');if(!sf&&L.parentNode){sf=document.createElement('label');sf.className='v2-search sq-find';sf.id='sqFind';sf.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input type="search" autocomplete="off" aria-label="Search programs">';L.parentNode.insertBefore(sf,L);
      sf.querySelector('input').addEventListener('input',function(){var v=this.value.trim().toLowerCase();[].forEach.call(document.querySelectorAll('#sqList .sq-it'),function(it){var n=(it.querySelector('.sq-tx b')||{}).textContent||'';it.hidden=!!v&&n.toLowerCase().indexOf(v)<0})})}
    if(sf){var many=C.seq.length>=6;sf.hidden=!many;var si=sf.querySelector('input');si.placeholder='Search '+C.seq.length+' programs…';if(!many&&si.value){si.value=''}else if(si.value) si.dispatchEvent(new Event('input'))}
    var set=$('#sqSet');if(set) set.hidden=!cur;
    var st=$('#sqSetT');if(st&&cur) st.textContent=(cur.name||'Program')+' · settings';
    Array.prototype.forEach.call(document.querySelectorAll('#sqSet .sq-chip'),function(ch){var k=ch.getAttribute('data-k'),b=ch.querySelector('b');if(!cur) return;
      if(k==='loop'){b.textContent=cur.loop?'On':'Off';ch.setAttribute('aria-checked',String(!!cur.loop));return}
      if(k==='fr'){b.textContent=cur.fr?'Awake':'Asleep';ch.setAttribute('aria-checked',String(!!cur.fr));return}
      var v=cur[k],o=SQOPT[k].filter(function(x){return x[0]===v})[0];b.textContent=o?o[1]:String(v);ch.disabled=k==='reps'&&!!cur.loop});
    sqPlayPaint();
  }
  // build 357: how the last run ended
  function sqRunLn(q){var r=runLast(q.id);if(!r) return '';return '<small class="sq-run '+(r.k==='ok'?'ok':r.k==='you'?'you':'bad')+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+(r.k==='ok'?'<path d="M20 6 9 17l-5-5"/>':r.k==='you'?'<rect width="18" height="18" x="3" y="3" rx="2"/>':'<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>')+'</svg><span>'+sqEsc(runTx(r))+'</span></small>'}
  function sqPlayPaint(){if(!SQPLAY) return;Array.prototype.forEach.call(document.querySelectorAll('#sqList .sq-it'),function(it){
    var q=C.seq.filter(function(x){return x.id===it.getAttribute('data-id')})[0],b=it.querySelector('.sq-pl');if(!q||!b) return;
    var mine=!!(S.play&&S.play.seq===q.id),d=!mine&&(!!S.rec||!!S.play||S.estop||!pgHas(q));
    if(b.classList.contains('on')!==mine){b.classList.toggle('on',mine);b.innerHTML=mine?SQSTOP:SQPLAY;b.setAttribute('aria-label',(mine?'Stop ':'Run ')+(q.name||'program'))}
    if(b.disabled!==d) b.disabled=d})}
  function sqPick(id){if(seqCur_===id) return;seqCur_=id;syncSeq()}
  function sqMenuClose(){if(sqMenuEl){sqMenuEl.remove();sqMenuEl=null;return true}return false}
  window.mk6SqMenuClose=sqMenuClose;
  function sqMenu(btn,id){sqMenuClose();sqPick(id);var q=seqCur();if(!q) return;
    var m=document.createElement('div');m.className='sq-menu sq-mp';m.setAttribute('role','menu');
    m.innerHTML='<button type="button" role="menuitem" data-a="ren">Rename</button><button type="button" role="menuitem" data-a="dup"'+(C.seq.length>=MAX_SEQ?' disabled':'')+'>Copy</button>'+(store.profiles.length>1&&pgHas(q)?'<button type="button" role="menuitem" data-a="to">Copy to another model\u2026</button>':'')+(pgHas(q)?'<button type="button" role="menuitem" data-a="cl"'+(C.seq.length>=MAX_SEQ?' disabled':'')+'>Change with Claude\u2026</button>':'')+(q.pg&&q.tk.b.length?'<button type="button" role="menuitem" data-a="orig">Back to the original sequence</button>':'')+'<button type="button" role="menuitem" data-a="del" class="warn">Delete</button>';
    document.body.appendChild(m);sqMenuEl=m;
    var it=document.querySelector('#sqList .sq-it[data-id="'+(window.CSS&&CSS.escape?CSS.escape(id):id)+'"] .sq-mo')||btn,r=it.getBoundingClientRect(),mw=m.offsetWidth,mh=m.offsetHeight;
    m.style.left=Math.max(8,Math.min(innerWidth-mw-8,r.right-mw))+'px';m.style.top=(r.bottom+mh+8<innerHeight?r.bottom+4:r.top-mh-4)+'px';
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;var a=b.getAttribute('data-a');sqMenuClose();feedback('tap');
      if(a==='ren'){seqName.focus();seqName.select&&seqName.select()}else if(a==='dup') $('#seqDup').click();else if(a==='to') cpOpen(q);else if(a==='cl') clOpen(q);else if(a==='orig'){var was=q.pg,mod=store.active;if(S.play&&S.play.seq===q.id) stopPlay(true);delete q.pg;save();syncSeq();undoToast('Back to the original sequence',function(){if(store.active!==mod||C.seq.indexOf(q)<0) return;q.pg=was;save();syncSeq()})} else if(a==='del') $('#seqDel').click()});
    var fb=m.querySelector('button');if(fb) fb.focus()}
  (function(){var L=$('#sqList');if(!L) return;
    L.addEventListener('click',function(e){var it=e.target.closest('.sq-it');if(!it) return;var id=it.getAttribute('data-id');
      if(e.target.closest('.sq-pl')){noteInput&&noteInput();runSeq(id);paintQuick();return}
      if(e.target.closest('.sq-mo')){sqMenu(e.target.closest('.sq-mo'),id);return}
      var tb=e.target.closest('.sq-tpl [data-t]');if(tb){var q0=C.seq.filter(function(x){return x.id===id})[0];if(q0) sqTpl(q0,tb.getAttribute('data-t'));return}
      if(e.target.closest('.sq-add')){sqPick(id);feedback('tap');var sb=$('#seqBlocks');if(sb) sb.click();return}
      sqPick(id);feedback('tap')});
    L.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('sq-it')){e.preventDefault();sqPick(e.target.getAttribute('data-id'))}});
    document.addEventListener('pointerdown',function(e){if(sqMenuEl&&!sqMenuEl.contains(e.target)&&!e.target.closest('.sq-mo')) sqMenuClose()},true);
    Array.prototype.forEach.call(document.querySelectorAll('#sqSet .sq-chip'),function(ch){ch.addEventListener('click',function(){var c=seqCur();if(!c) return;var k=ch.getAttribute('data-k');
      if(k==='loop'){seqLoop.checked=!c.loop;seqLoop.dispatchEvent(new Event('change'))}
      else if(k==='fr'){if(c.fr) delete c.fr;else c.fr=true;save()}
      else{var o=SQOPT[k],i=o.map(function(x){return x[0]}).indexOf(c[k]);var nx=o[(i+1)%o.length][0];SQSEL[k].value=String(nx);SQSEL[k].dispatchEvent(new Event('change'))}
      feedback('tick');sqPaint()})});
    seqName.addEventListener('input',function(){var c=seqCur();if(!c) return;var it=document.querySelector('#sqList .sq-it[aria-current="true"] .sq-tx b');if(it) it.textContent=c.name||'(unnamed)';var st=$('#sqSetT');if(st) st.textContent=(c.name||'Program')+' · settings'});
  })();
  syncSeq();
  // build 159: one short vibration per kind of action (follows the Vibration setting)
  // build 293: Vibrate for: All touches, or Warnings only (E-Stop, a lost hub, warnings and tip-over still buzz)
  // build 294: Vibration On (taps and warnings), On tap (taps only), Warning only, Off (haptic false)
  function hapT(){return store.prefs.haptic!==false&&store.prefs.hapFor!=='warn'}
  function hapW(){return store.prefs.haptic!==false&&store.prefs.hapFor!=='tap'}
  window.mk6HapT=hapT;window.mk6HapW=hapW;var HAPWARN={estop:1,lost:1,warn:1,idle:1};
  // build 293: Stick end click: one tick when an on-screen stick reaches full power, one when it is back in the middle
  function stkEnd(o,m){if(!o) return;var e=m>=.97?2:m<=.06?0:1;if(e===o.e) return;var was=o.e;o.e=e;if(e===2) o.far=1;
    var on=store.prefs.endClk!==false&&hapT();if(e===0){var f=o.far;o.far=0;if(on&&f&&was!=null) mk6Hap('tap')}else if(e===2&&on&&was!==2) mk6Hap('limit')}
  function mk6Hap(kind){if(!hapT()) return;hapSend();var ms={tap:10,drag:8,drop:20,limit:15}[kind]||10;
    if(NB&&NB.haptic){try{NB.haptic(kind)}catch(_){}}else if(navigator.vibrate){try{navigator.vibrate(hapMs(ms))}catch(_){}}}
  // build 273: Vibration strength (Light 1, Normal 2, Strong 3); the app passes it to the phone, a browser makes each buzz longer
  function hapLvl(){var v=store&&store.prefs?+store.prefs.hapS:2;return v>=1&&v<=3?v:2}
  function hapMs(ms){return Math.round(ms*[1,1,1.5,2.2][hapLvl()])}
  var HAPLV=0;function hapSend(){var v=hapLvl();if(v===HAPLV) return;HAPLV=v;if(NB&&NB.hapticLevel){try{NB.hapticLevel(v)}catch(_){}}}
  window.mk6HapMs=hapMs;
  $('#seqBlocks').addEventListener('click',function(){pgeOpen()});
  // landscape dashboard: ••• > Blocks opens the same editor
  $('#dbBlocks').addEventListener('click',function(){var m=$('#dbMore');if(m&&m.getAttribute('aria-expanded')==='true') m.click();pgeOpen()});

  // ---- Feedback (sound, vibration), toast, safety ----
  var AC=null, toastEl=$('#toast'), toastTimer=0;
  // build 294: Settings › Sound › App volume (0-100 %)
  function appVol(){var v=+store.prefs.vol;return isFinite(v)?Math.max(0,Math.min(100,v))/100:1}
  // build 395 (Azim: "sound mcm ada masalah, app volume dah 100%"): until 394 a beep used 7 % of the loudness a phone can play and faded at once, so 100 % was
  // still hard to hear. A warning (E-Stop, hub lost, warn, idle) now holds its tone at half, the other beeps and the dial's click start at 0.3. Two sounds
  // at once stay under 1, so nothing crackles. One touch that asks for two beeps (the release of E-Stop) gets one.
  var SNDW=.5,SNDB=.3,SNDT=-1e9;
  function sndOn(){AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    // not only 'suspended': a call or another app can leave it 'interrupted'
    if(AC.state!=='running'&&AC.resume){var p=AC.resume();if(p&&p.catch) p.catch(function(){})}return AC.currentTime}
  function beep(freqs,dur,loud){
    var av=appVol();if(!av) return;
    var nw=performance.now();if(!loud&&nw-SNDT<50) return;SNDT=nw;
    try{
      var t=sndOn(),lv=(loud?SNDW:SNDB)*av;
      freqs.forEach(function(f,i){
        var o=AC.createOscillator(),g=AC.createGain(),st=t+i*dur;
        o.type='square';o.frequency.value=f;
        g.gain.setValueAtTime(lv,st);if(loud) g.gain.setValueAtTime(lv,st+dur*.7);g.gain.exponentialRampToValueAtTime(0.0001,st+dur*0.9);
        o.connect(g);g.connect(AC.destination);o.start(st);o.stop(st+dur);
      });
    }catch(e){}
  }
  var FB={estop:[[440,440],0.12,'estop'],release:[[600,800],0.1,'ok'],ok:[[700,900],0.09,'ok'],lost:[[500,300],0.2,'lost'],warn:[[880,880,880],0.16,'warn'],idle:[[700,500,350],0.14,'warn'],hold:[[700,900],0.09,'hold'],tap:[[],0,'tap'],tick:[[],0,'tick'],slide:[[],0,'slide'],success:[[660,990],0.08,'success']};
  var FBLAST={};
  // a short click, used by the dial selector for each position (follows the Sound setting)
  function clickSnd(){
    var av=appVol();if(!av) return;
    try{
      var t=sndOn(),o=AC.createOscillator(),g=AC.createGain();
      o.type='square';o.frequency.setValueAtTime(1900,t);o.frequency.exponentialRampToValueAtTime(700,t+.025);
      g.gain.setValueAtTime(SNDB*av,t);g.gain.exponentialRampToValueAtTime(.0001,t+.03);
      o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.035);
    }catch(e){}
  }
  function feedback(kind){
    var f=FB[kind];if(!f) return;
    if(kind==='warn'||kind==='idle'){var nw=Date.now();if(nw-(FBLAST.w||0)<2500) return;FBLAST.w=nw}
    if(f[0].length) beep(f[0],f[1],kind==='estop'||kind==='lost'||kind==='warn'||kind==='idle');
    if((HAPWARN[kind]?hapW():hapT())&&NB&&NB.haptic){hapSend();try{NB.haptic(f[2])}catch(e){}}
  }
  // a toast with Undo for 6 s after something is deleted
  var UNDO={el:null,tm:0};
  function undoToast(msg,fn){
    if(!UNDO.el){var d=document.createElement('div');d.className='undo-t';d.setAttribute('role','status');
      d.innerHTML='<span class="ur" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="ub" cx="18" cy="18" r="15"/><circle class="uf" cx="18" cy="18" r="15"/></svg><b></b></span><span class="um"></span><button type="button" class="btn pri">Undo</button>';document.body.appendChild(d);UNDO.el=d;
      d.querySelector('button').addEventListener('click',function(){var f=UNDO.fn;undoHide();if(f){f();feedback('ok')}})}
    var e=UNDO.el;e.querySelector('.um').textContent=msg;UNDO.fn=fn;e.hidden=false;
    // the bar runs down over 6 s (drawn from JS, so it also moves when the phone has animations off)
    var bar=e.querySelector('.ur .uf'),sec=e.querySelector('.ur b'),t0=performance.now(),T=6000;
    clearTimeout(UNDO.tm);UNDO.tm=setTimeout(undoHide,T);cancelAnimationFrame(UNDO.raf);clearInterval(UNDO.iv);
    var tick=function(){if(e.hidden) return;var f=Math.max(0,1-(performance.now()-t0)/T);bar.style.strokeDasharray=(94.25*f).toFixed(2)+' 94.25';e.setAttribute('data-f',f.toFixed(4));var s2=String(Math.ceil(f*T/1000));if(sec.textContent!==s2) sec.textContent=s2};
    tick();UNDO.iv=setInterval(tick,50);
  }
  function undoHide(){clearTimeout(UNDO.tm);clearInterval(UNDO.iv);UNDO.fn=null;if(UNDO.el) UNDO.el.hidden=true}
  window.mk6Undo=function(){return UNDO.el&&!UNDO.el.hidden?UNDO.el.querySelector('.um').textContent:''};
  window.mk6UndoBar=function(){return UNDO.el?UNDO.el.getAttribute('data-f')||'':''};
  function toast(msg,ms,undo,act,ok){
    if(!toastEl) return;
    if(typeof undo==='function'){toastEl.innerHTML=(act&&!ok?'<span class="t-ok t-warn" aria-hidden="true">!</span>':'<span class="t-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span>')+'<span class="t-tx"></span><button type="button" class="t-undo"></button>';toastEl.querySelector('.t-undo').textContent=act||'UNDO';
      toastEl.querySelector('.t-tx').textContent=msg;toastEl.classList.add('t-has');
      toastEl.querySelector('.t-undo').addEventListener('click',function(e){e.stopPropagation();clearTimeout(toastTimer);toastEl.hidden=true;try{undo()}catch(x){try{mk6Err('Undo',x)}catch(_){}}});
      ms=ms||6000}
    else{toastEl.textContent=msg;toastEl.classList.remove('t-has')}
    toastEl.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(function(){toastEl.hidden=true},ms||4500);
  }
  var lastInput=performance.now(), ptrDown=0, hotSince=[], hotWarned=[];
  function noteInput(){lastInput=performance.now();if(typeof tkWake==='function') tkWake()}
  if(document.addEventListener){
    document.addEventListener('pointerdown',function(){ptrDown++;noteInput()},{passive:true});
    document.addEventListener('pointermove',noteInput,{passive:true});
    var pu=function(){ptrDown=Math.max(0,ptrDown-1);noteInput()};
    document.addEventListener('pointerup',pu,{passive:true});
    document.addEventListener('pointercancel',pu,{passive:true});
    document.addEventListener('keydown',noteInput,{passive:true});
  }
  if(typeof window.addEventListener==='function') window.addEventListener('blur',function(){ptrDown=0});
  for(var hq=0;hq<NMAX;hq++){hotSince.push(0);hotWarned.push(false)}
  function safetyStep(now){
    if(!Array.isArray(hotSince)||!hotSince.length) return;
    var sf=C.safety, any=false, i;
    // build 357: while a program runs and the other controls are awake, both limits stay on for those other channels
    for(i=0;i<NMAX;i++) if(isActive(i)&&!plkC(i)&&C.ch[i].kind!=='light'&&(rt.t[i]!==0||rt.o[i]!==0)) any=true;
    if(ptrDown>0||plkA()) lastInput=now;
    if(sf.idle>0&&any&&!S.estop&&!plkA()&&now-lastInput>sf.idle*1000){
      pgZeroFree();lastInput=now;
      toast('Stopped: no input for '+sf.idle+' s');feedback('idle');
    }
    for(i=0;i<NMAX;i++){
      if(sf.run>0&&!plkC(i)&&isActive(i)&&C.ch[i].kind!=='light'&&rt.t[i]!==0){
        if(!runSince[i]) runSince[i]=now;
        else if(now-runSince[i]>sf.run*1000){
          runBlk[i]=true;runSince[i]=0;rt.t[i]=0;unlockCh(i);if(refs[i]){refs[i].rng.value=0;refs[i].val.textContent='0'}
          toast('Channel '+tagOf(i)+' stopped after '+sf.run+' s of running. Move it back to 0, then start again.',6000);feedback('warn');
        }
      }else runSince[i]=0;
    }
    for(i=0;i<NMAX;i++){
      if(isActive(i)&&C.ch[i].kind!=='light'&&Math.abs(rt.o[i])>=90){
        if(!hotSince[i]) hotSince[i]=now;
        else if(sf.warn>0&&!hotWarned[i]&&now-hotSince[i]>sf.warn*1000){
          hotWarned[i]=true;
          toast('Channel '+tagOf(i)+' has run near full power for '+sf.warn+' s. Let the motor rest.',6000);feedback('warn');
        }
      }else{hotSince[i]=0;hotWarned[i]=false}
    }
  }
  window.onAppEvent=function(ev){
    if(ev==='resume'){resumeAt=Date.now();tiltNative()}
    if(ev==='notilt') toast('This phone has no tilt sensor.',5000);
    if(ev==='backupok'){store.prefs.lastBackup=Date.now();save();bkPaint();if(bkManual) toast('Backup saved to Download/MK6/backup.',4000);bkManual=false}
    if(ev==='backupfail'){if(bkManual){var bw='';try{bw=NB&&NB.backupWhy?String(NB.backupWhy()||''):''}catch(_){}toast('Backup failed'+(bw?' ('+bw.slice(0,60)+')':'')+'. Use Export models instead.',6000)}bkManual=false}
    if(ev==='bt1'){S.bt=true;if(!S.connected&&(hubMsg===HUB_TEXT.off||hubMsg===HUB_TEXT.btoff)){hubMsg='';paintLink()}paintBt();
      // Bluetooth is back: bring the hub link back (channels at zero) if it was on when Bluetooth went off
      if(S.relinkBt&&store.prefs.relink&&RH()&&!S.connected&&!S.estop){S.relinkBt=false;zeroAll();setTimeout(function(){if(!S.connected&&S.bt!==false&&!bdEditing){link.click();toast('Bluetooth is back. Reconnecting the hub. Motors are at zero.',4000)}},800)}
      return}
    if(ev==='bt0'){S.bt=false;paintBt();return}
    if(ev==='resume') readBt();
    if(ev==='btoff'){
      var wasOn=S.connected;S.relinkBt=wantLink&&RH();wantLink=false;
      S.connected=false;hubMsg=HUB_TEXT.btoff;last=null;stopPlay(true,['fault','Bluetooth was switched off']);zeroAll();paintLink();
      live.textContent=hubMsg;feedback('lost');
      if(wasOn) toast('Bluetooth was switched off. Motors stopped.',8000);
    }
  };
  window.openModel=function(id){
    if(!store.profiles.some(function(p){return p.id===id})) return;
    if(id!==store.active){switchProfile(id);var p=activeProfile();toast(tr2('Opened from the shortcut')+': '+(p?p.name:''),4000)}
  };


  // ---- Calibration, phone battery ----
  // A guided check, one channel at a time: direction (forward), then optionally the power where the motor starts to move,
  // reverse speed, and a light test for light channels; then a run-straight trim for the wheel pair.
  // Changes apply as you go, and the summary keeps them (Save) or puts everything back (Undo all).
  var cal=null, calStatEl=$('#calStat');
  // quiet mode: every test (calibration, wiring check, light blink) runs at 30% at most, so the model stays on the table
  function tsPwr(){return (C.cal&&C.cal.lo)?Math.min(30,C.testPwr):C.testPwr}
  function calCfg(){if(!C.cal) C.cal={sel:null,ms:1500,st:false,rv:false,tr:false,a:-1,b:-1,lo:false};return C.cal}
  function calSel(){var cf=calCfg(),act=activeIdx();return cf.sel?act.filter(function(i){return cf.sel.indexOf(i)>=0}):act}
  function calMotors(){return activeIdx().filter(function(i){return !isLight(i)})}
  function calPairOf(){var cf=calCfg(),m=calMotors(),a=cf.a,b=cf.b;
    if(m.indexOf(a)<0){a=(C.s1&&C.s1.mode!=='axis'&&m.indexOf(C.s1.a)>=0)?C.s1.a:(m[0]===undefined?-1:m[0])}
    if(m.indexOf(b)<0||b===a){b=(C.s1&&C.s1.mode!=='axis'&&m.indexOf(C.s1.b)>=0&&C.s1.b!==a)?C.s1.b:-1;if(b<0) for(var k=0;k<m.length;k++) if(m[k]!==a){b=m[k];break}}
    return [a,b]}
  function calChip(msg,kind){var el=$('#calChip');if(!msg){el.hidden=true;return}el.hidden=false;el.className='cal-st'+(kind?' '+kind:'');el.textContent=msg}
  function calMode(m){$('#calSet').hidden=m!=='set';$('#calRun').hidden=m!=='run';$('#calSum').hidden=m!=='sum';$('#calGo').hidden=m!=='set'}
  // the setup can paint before the language tables exist (start-up), so fall back to English then
  function calT(x){try{return tr2(x)}catch(e){return x}}
  function calSetPaint(){
    var cf=calCfg(),act=activeIdx(),sel=calSel(),tg=$('#calPTags');if(!tg) return;
    var tagH=function(i){return '<i style="background:'+tkCol(i)+'">'+tagOf(i)+'</i>'};
    tg.innerHTML=sel.slice(0,sel.length>4?3:4).map(tagH).join('')+(sel.length>4?'<em>+'+(sel.length-3)+'</em>':'');
    $('#calPTx').textContent=!sel.length?calT('None picked'):sel.length===act.length?(calT('All')+' '+act.length):(sel.length+' '+calT('of')+' '+act.length);
    calSheetPaint();
    [].forEach.call($('#calDur').children,function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-ms')===cf.ms))});
    $('#calQuiet').setAttribute('aria-pressed',String(!!cf.lo));
    $('#calOptSt').setAttribute('aria-pressed',String(cf.st));$('#calOptRv').setAttribute('aria-pressed',String(cf.rv));$('#calOptTr').setAttribute('aria-pressed',String(cf.tr));
    var m=calMotors(),pr=calPairOf(),opt=m.map(function(i){return '<option value="'+i+'">'+tagOf(i)+' · '+tkEsc(C.ch[i].name)+'</option>'}).join('');
    $('#calPair').hidden=!cf.tr;$('#calTrA').innerHTML=opt;$('#calTrB').innerHTML=opt;$('#calTrA').value=String(pr[0]);$('#calTrB').value=String(pr[1]);
    var n=sel.length;$('#calStart').textContent=n?(calT('Start')+' · '+n+' '+calT(n===1?'channel':'channels')):(cf.tr?calT('Start'):calT('Pick a channel'));
    $('#calStart').disabled=!n&&!cf.tr;
  }
  window.mk6CalPaint=calSetPaint;
  // the channel sheet: one group per hub (with its own All), two chips a row
  function calSheetPaint(){
    var box=$('#calChs');if(!box) return;var act=activeIdx(),sel=calSel(),sl=activeSlots(),h='';
    sl.forEach(function(sn){var ch=act.filter(function(i){return ((i/PER)|0)===sn});if(!ch.length) return;
      var on=ch.filter(function(i){return sel.indexOf(i)>=0}).length;
      if(sl.length>1) h+='<div class="cal-hub"><span>'+tkEsc((C.hubNames&&C.hubNames[hubNk(sn)])||(calT('Hub')+' '+(sn+1)))+' · <b>'+on+'/'+ch.length+'</b></span><button type="button" data-hub="'+sn+'">'+calT(on===ch.length?'Clear':'All')+'</button></div>';
      h+='<div class="cal-grid">'+ch.map(function(i){return '<button class="cal-chip" type="button" data-c="'+i+'" aria-pressed="'+(sel.indexOf(i)>=0)+'" style="--cc2:'+tkCol(i)+'"><i>'+tagOf(i)+'</i><span>'+tkEsc(C.ch[i].name)+'</span></button>'}).join('')+'</div>'});
    box.innerHTML=h}
  function calSheet(open){var sh=$('#calSheet');if(!sh) return;if(open&&cal) return;sh.hidden=!open;if(open){calSheetPaint();var f=sh.querySelector('.cal-chip');}else calSetPaint()}
  window.mk6CalSheet=function(){var sh=$('#calSheet');if(sh&&!sh.hidden){calSheet(false);return true}return false};
  (function(){var sh=$('#calSheet');if(sh&&sh.parentNode!==document.body) document.body.appendChild(sh)})();
  function calSelSet(s){var act=activeIdx();calCfg().sel=s.length===act.length?null:s.slice().sort(function(x,y){return x-y});save();calSetPaint()}
  $('#calPick').addEventListener('click',function(){calSheet(true);feedback('tap')});
  $('#calShDone').addEventListener('click',function(){calSheet(false)});
  $('#calSheet').addEventListener('click',function(e){if(e.target===e.currentTarget) calSheet(false)});
  $('#calChs').addEventListener('click',function(e){if(cal) return;
    var hb=e.target.closest('[data-hub]');if(hb){var sn=+hb.getAttribute('data-hub'),ch=activeIdx().filter(function(i){return ((i/PER)|0)===sn}),s=calSel().filter(function(i){return ch.indexOf(i)<0}),all=ch.every(function(i){return calSel().indexOf(i)>=0});
      calSelSet(all?s:s.concat(ch));feedback('tap');return}
    var b=e.target.closest('.cal-chip');if(!b) return;
    var i=+b.getAttribute('data-c'),s2=calSel().slice(),k=s2.indexOf(i);if(k>=0) s2.splice(k,1);else s2.push(i);calSelSet(s2);feedback('tap')});
  $('#calAll').addEventListener('click',function(){if(cal) return;calCfg().sel=null;save();calSetPaint()});
  $('#calNone').addEventListener('click',function(){if(cal) return;calCfg().sel=[];save();calSetPaint()});
  $('#calDur').addEventListener('click',function(e){var b=e.target.closest('[data-ms]');if(!b||cal) return;calCfg().ms=+b.getAttribute('data-ms');save();calSetPaint()});
  [['#calQuiet','lo'],['#calOptSt','st'],['#calOptRv','rv'],['#calOptTr','tr']].forEach(function(q){$(q[0]).addEventListener('click',function(){if(cal) return;var cf=calCfg();cf[q[1]]=!cf[q[1]];save();calSetPaint();if(window.mk6TsPaint) window.mk6TsPaint();feedback('tap')})});
  ['#calTrA','#calTrB'].forEach(function(id,k){$(id).addEventListener('change',function(){var cf=calCfg(),v=+$(id).value;if(k){cf.b=v;if(cf.a===v) cf.a=-1}else{cf.a=v;if(cf.b===v) cf.b=-1}var p=calPairOf();cf.a=p[0];cf.b=p[1];save();calSetPaint()})});

  // ---- running ----
  function calClear(){if(!cal) return;clearTimeout(cal.timer);clearInterval(cal.iv);cal.timer=cal.iv=0}
  function calZero(){if(!cal) return;cal.touch.forEach(function(i){setT(i,0,false,true)})}
  function calOkToRun(){if(!S.connected||S.estop||S.play||S.rec){calHalt('Stopped. Connect the hub, release E-Stop and try again.','err');return false}return true}
  function calHead(i,step){var t=$('#calTag');
    if(Array.isArray(i)){t.textContent=tagOf(i[0])+'+'+tagOf(i[1]);t.style.background='#3a414d';$('#calName').textContent=tr2('Run straight')}
    else{t.textContent=tagOf(i);t.style.background=tkCol(i);$('#calName').textContent=C.ch[i].name}
    $('#calStep').textContent=step;$('#calBig').hidden=true;calBar(0,'');calStatEl.textContent='';calBtns([])}
  function calBar(f,t){$('#calBar').style.width=Math.round(Math.max(0,Math.min(1,f))*100)+'%';$('#calBt').textContent=t||''}
  function calBtns(list){var box=$('#calBtns');box.innerHTML='';list.forEach(function(q){var b=document.createElement('button');b.type='button';b.className='btn'+(q[1]?' '+q[1]:'');b.textContent=tr2(q[0]);if(q[3]) b.id=q[3];
    b.addEventListener('click',function(){if(cal) q[2]()});box.appendChild(b)})}
  var CAL_STOP=['Stop','',function(){calFinish(true)},'calCancel'];
  // run for the chosen time with a progress bar, then call done
  function calTimed(ms,done){var t0=Date.now();calClear();
    cal.iv=setInterval(function(){var e=Date.now()-t0;calBar(e/ms,(e/1000).toFixed(1)+' / '+(ms/1000).toFixed(1)+' s')},50);
    cal.timer=setTimeout(function(){calClear();calBar(1,(ms/1000).toFixed(1)+' / '+(ms/1000).toFixed(1)+' s');done()},ms)}
  function calRes(i){return cal.res[i]||(cal.res[i]={})}
  function calStep(i,name){var k=cal.list.indexOf(i);return tr2(name)+' · '+(k+1)+'/'+cal.list.length}
  function calFwd(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Forward'));calBtns([CAL_STOP]);
    calStatEl.textContent=tr2('Running forward at')+' '+tsPwr()+'%';noteInput();setT(i,tsPwr(),false,true);
    calTimed(C.cal.ms,function(){setT(i,0,false,true);calStatEl.textContent=tr2('Did it move the right way?');
      calBtns([['Correct','cal-good',function(){if(!calRes(i).dir) calRes(i).dir='ok';calAfterFwd(i)},'calOk'],
        ['Reversed','cal-bad',function(){C.ch[i].inv=!C.ch[i].inv;syncChannel(i);calRes(i).dir=calRes(i).dir==='rev'?'ok':'rev';calFwd(i)},'calRev'],
        ['Repeat','',function(){calFwd(i)},'calAgain'],CAL_STOP])})}
  function calAfterFwd(i){if(C.cal.st) calStart(i);else if(C.cal.rv) calRevRun(i);else calNext()}
  // start power: raise the power slowly (5% a second, from 0 to 50%) with the curve and start power set aside
  function calStart(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Start power'));var c=C.ch[i];
    if(!cal.keep[i]) cal.keep[i]={off:c.off,cv:c.cv.slice()};c.off=0;c.cv=[25,50,75];
    var v=0,big=$('#calBig');big.hidden=false;big.textContent='0%';calStatEl.textContent=tr2('Raising the power slowly. Tap when it starts to move.');
    var back=function(){var k=cal.keep[i];if(k){c.off=k.off;c.cv=k.cv;delete cal.keep[i]}};
    calBtns([['It moves!','pri',function(){calClear();setT(i,0,false,true);var k=cal.keep[i];delete cal.keep[i];c.cv=k.cv;c.off=Math.max(0,Math.min(50,Math.round(v)));calRes(i).st=c.off;syncChannel(i);
        if(C.cal.rv) calRevRun(i);else calNext()},'calMoved'],
      ['Skip','',function(){calClear();setT(i,0,false,true);back();if(C.cal.rv) calRevRun(i);else calNext()},'calSkip'],CAL_STOP]);
    noteInput();calClear();
    cal.iv=setInterval(function(){if(!calOkToRun()) return;v=Math.min(50,v+0.25);big.textContent=Math.round(v)+'%';calBar(v/50,'0 – 50%');setT(i,v,false,true);
      if(v>=50){calClear();setT(i,0,false,true);back();calStatEl.textContent=tr2('Nothing moved up to 50%. Check the wiring, then repeat.');
        calBtns([['Repeat','',function(){calStart(i)},'calAgain'],['Skip','',function(){if(C.cal.rv) calRevRun(i);else calNext()},'calSkip'],CAL_STOP])}},50)}
  function calRevRun(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Reverse'));calBtns([CAL_STOP]);var c=C.ch[i];
    calStatEl.textContent=tr2('Running in reverse at')+' '+tsPwr()+'%';noteInput();setT(i,-tsPwr(),false,true);
    calTimed(C.cal.ms,function(){setT(i,0,false,true);calStatEl.textContent=tr2('Was the reverse speed right?');
      calBtns([['Correct','cal-good',function(){calNext()},'calOk'],
        ['Too fast','cal-bad',function(){c.rmax=Math.max(10,(c.rmax||c.max)-10);calRes(i).rv=c.rmax;syncChannel(i);calRevRun(i)},'calFast'],
        ['Repeat','',function(){calRevRun(i)},'calAgain'],CAL_STOP])})}
  // lights: on for a moment, then three blinks
  function calLight(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Light'));calBtns([CAL_STOP]);calStatEl.textContent=tr2('On, then three blinks');noteInput();
    var n=0,ms=800+6*250;setT(i,100,false,true);calClear();var t0=Date.now();
    cal.iv=setInterval(function(){var e=Date.now()-t0;calBar(e/ms,'');if(e>=800){var ph=Math.floor((e-800)/250);if(ph!==n){n=ph;setT(i,ph%2?100:0,false,true)}}
      if(e>=ms){calClear();setT(i,0,false,true);calBar(1,'');calStatEl.textContent=tr2('Did it light up?');
        calBtns([['Lights up','cal-good',function(){calRes(i).lt='ok';calNext()},'calLit'],['No light','cal-bad',function(){calRes(i).lt='no';calNext()},'calNoLit'],['Repeat','',function(){calLight(i)},'calAgain'],CAL_STOP])}},50)}
  // servos: left, centre, right, centre; then the centre is set with the trim (kept at rest for a servo)
  function calServo(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Servo'));calBtns([CAL_STOP]);var P=tsPwr(),seq=[[-P,700],[0,450],[P,700],[0,450]],k=0,t0=Date.now(),tot=2300;
    calStatEl.textContent=tr2('Left, centre, right, centre');noteInput();calClear();
    var step=function(){if(!cal) return;if(k>=seq.length){calClear();calBar(1,'');calStatEl.textContent=tr2('Did it turn left first, then right?');
        calBtns([['Correct','cal-good',function(){if(!calRes(i).dir) calRes(i).dir='ok';calCentre(i)},'calOk'],
          ['Reversed','cal-bad',function(){C.ch[i].inv=!C.ch[i].inv;syncChannel(i);calRes(i).dir=calRes(i).dir==='rev'?'ok':'rev';calServo(i)},'calRev'],
          ['Repeat','',function(){calServo(i)},'calAgain'],CAL_STOP]);return}
      setT(i,seq[k][0],false,true);cal.timer=setTimeout(step,seq[k][1]);k++};
    cal.iv=setInterval(function(){calBar((Date.now()-t0)/tot,'')},50);step()}
  function calCentre(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Centre'));cal.phase='trim';var c=C.ch[i],big=$('#calBig');big.hidden=false;
    var show=function(){var v=c.trim||0;big.textContent=(v>0?'+':'')+v;calRes(i).sv=v};show();setT(i,0,false,true);
    calStatEl.textContent=tr2('Nudge until the wheels point straight ahead.');
    var nudge=function(d){c.trim=Math.max(-30,Math.min(30,(c.trim||0)+d));syncChannel(i);setT(i,0,false,true);show();feedback('tap')};
    calBtns([['◀ Left','',function(){nudge(-1)},'calSvL'],['Right ▶','',function(){nudge(1)},'calSvR'],
      ['Centre OK','cal-good',function(){cal.phase='';setT(i,0,false,true);calNext()},'calSvOk'],CAL_STOP])}
  function calChan(){var i=cal.list[cal.n];if(isLight(i)) calLight(i);else if(isSvT(partOf(i))) calServo(i);else calFwd(i)}
  function calNext(){cal.n++;if(cal.n<cal.list.length){calChan();return}if(C.cal.tr&&cal.pair) calTrim();else calFinish(false)}
  // run straight: both wheels forward together; the side the model pulls towards gets a little more power
  function calTrimShow(){var a=cal.pair[0],b=cal.pair[1],ta=C.ch[a].trim||0,tb=C.ch[b].trim||0,big=$('#calBig');big.hidden=false;
    big.textContent=ta>0?(tr2('Left')+' +'+ta+'%'):tb>0?(tr2('Right')+' +'+tb+'%'):'0';cal.res.tr=ta>0?['L',ta]:tb>0?['R',tb]:['',0]}
  function calTrimSet(d){var a=cal.pair[0],b=cal.pair[1],bal=(C.ch[a].trim||0)-(C.ch[b].trim||0);bal=Math.max(-20,Math.min(20,bal+d));
    C.ch[a].trim=Math.max(0,bal);C.ch[b].trim=Math.max(0,-bal);syncChannel(a);syncChannel(b);calTrimShow();feedback('tap')}
  function calTrim(){
    if(!calOkToRun()) return;var a=cal.pair[0],b=cal.pair[1];calHead(cal.pair,tr2('Trim'));cal.phase='trim';
    if(!cal.trimKeep){cal.trimKeep=1}
    calTrimShow();calStatEl.textContent=tr2('Run both wheels, then tap the side the model pulls towards.');
    var run=function(){if(!calOkToRun()) return;noteInput();setT(a,tsPwr(),false,true);setT(b,tsPwr(),false,true);
      calTimed(2000,function(){setT(a,0,false,true);setT(b,0,false,true)})};
    calBtns([['Pulls left','',function(){calTrimSet(1)},'calTrL'],['Pulls right','',function(){calTrimSet(-1)},'calTrR'],
      ['Run 2 s','pri',run,'calTrRun'],['Done','cal-good',function(){calClear();calZero();cal.phase='';calFinish(false)},'calTrOk']])}
  function calHalt(msg,kind){calClear();calZero();var keep=cal;cal.phase='';if(cal.list.length||cal.res.tr) calSum(msg,kind);else{cal=null;calMode('set');calChip(msg,kind);calSetPaint()}}
  function calFinish(stopped){if(!cal) return;calClear();calZero();cal.phase='';
    Object.keys(cal.keep).forEach(function(i){var c=C.ch[i];c.off=cal.keep[i].off;c.cv=cal.keep[i].cv});cal.keep={};
    calSum(stopped?'Stopped':'Done',stopped?'err':'ok')}
  function calSum(msg,kind){
    var dirTx={ok:['Correct','ok'],rev:['Reversed','ch']},rows=cal.list.map(function(i){var r=cal.res[i]||{},c=C.ch[i],lt=isLight(i);
      var d=lt?(r.lt==='ok'?['Lights up','ok']:r.lt==='no'?['No light','no']:['–','']):(dirTx[r.dir]||['–','']);
      var tr=r.sv!==undefined?((r.sv>0?'+':'')+r.sv+' ⊙'):cal.pair&&cal.res.tr&&cal.res.tr[1]&&((cal.res.tr[0]==='L'&&i===cal.pair[0])||(cal.res.tr[0]==='R'&&i===cal.pair[1]))?'+'+cal.res.tr[1]:'–';
      return '<tr><td><span class="cal-tag" style="background:'+tkCol(i)+';font-size:12px;padding:3px 5px">'+tagOf(i)+'</span></td><td class="'+d[1]+'">'+tr2(d[0])+'</td><td class="m">'+(r.st!==undefined?r.st+'%':'–')+'</td><td class="m">'+(r.rv?r.rv+'%':'–')+'</td><td class="m">'+tr+'</td></tr>'});
    if(cal.pair&&cal.res.tr&&cal.list.indexOf(cal.pair[0])<0&&cal.list.indexOf(cal.pair[1])<0) rows.push('<tr><td>'+tagOf(cal.pair[0])+'+'+tagOf(cal.pair[1])+'</td><td>–</td><td class="m">–</td><td class="m">–</td><td class="m">'+(cal.res.tr[1]?(cal.res.tr[0]==='L'?tr2('Left'):tr2('Right'))+' +'+cal.res.tr[1]:'0')+'</td></tr>');
    $('#calRows').innerHTML=rows.join('');var wl=$('#calWck');if(wl){var w=cal.wck;wl.hidden=!w;if(w) wl.innerHTML='<b>'+tr2('Wiring')+'</b><span>'+w.ok+' '+tr2('right')+' · '+w.sw+' '+tr2('swapped')+' · '+w.bad+' '+tr2('to check')+'</span>'}
    cal.msg=msg;calMode('sum');calChip(tr2(msg),kind)}
  $('#calSave').addEventListener('click',function(){if(!cal) return;if(cal.list.length&&cal.n>0||cal.res.tr) C.calAt=Date.now();save();if(window.mk6DwPaint) window.mk6DwPaint();cal=null;calMode('set');calChip(tr2('Saved'),'ok');calSetPaint();feedback('ok')});

  // test report as a picture (shared through the phone's share sheet, or saved)
  function calReport(){
    if(!cal) return;var rows=[].slice.call(document.querySelectorAll('#calRows tr')).map(function(tr){return [].map.call(tr.children,function(td){return td.textContent})});
    var W=720,rh=46,top=cal.wck?250:200,H=top+rows.length*rh+90,cv=document.createElement('canvas'),dpr=2;cv.width=W*dpr;cv.height=H*dpr;var g=cv.getContext('2d');g.scale(dpr,dpr);
    g.fillStyle='#12151b';g.fillRect(0,0,W,H);g.fillStyle='#ffc400';g.fillRect(0,0,8,H);
    var F=function(w,sz,c){g.font=w+' '+sz+'px "IBM Plex Sans",Roboto,sans-serif';g.fillStyle=c};
    F('700',30,'#ffd84a');g.fillText(tr2('Test report'),36,56);
    F('600',22,'#e8e8ea');g.fillText((activeProfile()?profLbl(activeProfile()):'')+'',36,96);
    F('400',17,'#8a93a0');g.fillText(new Date().toLocaleString()+' · '+tr2(cal.msg||'Done')+' · '+tr2('Test power')+' '+tsPwr()+'%',36,126);
    var y=170;if(cal.wck){var w=cal.wck;F('700',18,'#e8e8ea');g.fillText(tr2('Wiring'),36,y);F('400',18,'#c9ced6');g.fillText(w.ok+' '+tr2('right')+' · '+w.sw+' '+tr2('swapped')+' · '+w.bad+' '+tr2('to check'),170,y);y+=50}
    var X=[36,170,360,470,590],hd=[tr2('Channel'),tr2('Direction'),tr2('Start'),tr2('Reverse'),tr2('Trim')];
    F('700',15,'#8a93a0');hd.forEach(function(t,k){g.fillText(t.toUpperCase(),X[k],y)});y+=14;
    rows.forEach(function(r){g.fillStyle='#262c36';g.fillRect(36,y,W-72,1);y+=rh-14;
      r.forEach(function(t,k){var c=k===1?(/Reversed|Terbalik|No light|Tak menyala/.test(t)?'#ffd84a':'#3fe0a6'):'#e8e8ea';F(k===0?'700':'500',19,c);g.fillText(t,X[k],y)});y+=14});
    F('400',14,'#6b7280');g.fillText('MK6 Console',36,H-30);
    var b64=cv.toDataURL('image/png').split(',')[1],fn='mk6-test-report.png';
    if(NB&&NB.shareImage){try{NB.shareImage(fn,b64,tr2('Test report'));return}catch(_){}}
    try{var a=document.createElement('a');a.href='data:image/png;base64,'+b64;a.download=fn;document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},500);toast(tr2('Report saved'))}catch(_){}
  }
  window.mk6CalReport=calReport;
  $('#calShare').addEventListener('click',function(){calReport();feedback('tap')});
  $('#calUndo').addEventListener('click',function(){if(!cal) return;Object.keys(cal.snap).forEach(function(i){var c=C.ch[i],o=cal.snap[i];c.inv=o.inv;c.off=o.off;c.rmax=o.rmax;c.trim=o.trim;c.cv=o.cv;syncChannel(+i)});
    save();cal=null;calMode('set');calChip(tr2('Changes undone'),'warn');calSetPaint();feedback('tap')});
  $('#calStart').addEventListener('click',function(){
    if(cal) return;
    if(!S.connected){calChip(tr2('Connect the hub first, then press Start.'),'err');return}
    if(S.estop||S.play||S.rec){calChip(tr2('Release E-Stop and stop any program or recording first.'),'err');return}
    var cf=calCfg(),list=calSel(),pr=calPairOf(),pair=(cf.tr&&pr[0]>=0&&pr[1]>=0)?pr:null;
    if(!list.length&&!pair){calChip(tr2('Pick at least one channel.'),'err');return}
    var touch=list.slice();if(pair) pair.forEach(function(i){if(touch.indexOf(i)<0) touch.push(i)});
    var snap={};touch.forEach(function(i){var c=C.ch[i];snap[i]={inv:c.inv,off:c.off,rmax:c.rmax,trim:c.trim,cv:c.cv.slice()}});
    cal={list:list,n:0,phase:'',timer:0,iv:0,res:{},keep:{},snap:snap,pair:pair,touch:touch,wck:window.mk6WckRes||null};window.mk6WckRes=null;
    calChip('');calMode('run');if(list.length) calChan();else calTrim();
  });


  var batEl=$('#bat'), batWarned=false;
  function pollBattery(){
    if(!batEl||!NB||!NB.battery) return;
    var p=-1;try{p=+NB.battery()}catch(e){}
    if(!(p>=0&&p<=100)){batEl.hidden=true;return}
    batEl.hidden=false;batEl.textContent='Phone '+p+'%';batEl.classList.toggle('low',p<=20);
    var hb=$('#hbat');if(hb){hb.hidden=false;hb.textContent='\u00b7 \ud83d\udd0b '+p+'%';hb.classList.toggle('low',p<=20)}
    if(p<=15&&!batWarned){batWarned=true;toast('Phone battery is low ('+p+'%). Charge it before driving.',6000);feedback('warn')}
    if(p>20) batWarned=false;
  }
  setInterval(pollBattery,30000);pollBattery();awake(false);


  // ---- Speed profiles, run limiter setting, recording tools, backup ----
  var sfRun=$('#sfRun');
  sfRun.addEventListener('change',function(){C.safety.run=pickOf(sfRun.value,[0,10,20,30,60],0);save()});

  var recFrom=$('#recFrom'), recTo=$('#recTo'), recJoinSel=$('#recJoinSel');
  function recAddNew(name,pts){
    if(C.rec.length>=MAX_RECS){recNote='Recording list is full. Delete one first.';paintRec();return}
    var dur=pts.length?pts[pts.length-1][0]:0;
    if(pts.length<2||pts.length>MAX_PTS||dur<=0||dur>MAX_REC_MS){recNote='That edit does not fit. Try a shorter one.';paintRec();return}
    var r={id:uid(),name:String(name).slice(0,24),dur:dur,pts:pts};
    if(!r.at) r.at=Date.now();
    C.rec.push(r);recSel=r.id;recNote='Saved '+r.name+' ('+fmtTime(r.dur)+').';save();syncRec();
  }
  function recRows(rec){return rec.pts.map(function(p){return p.slice()})}
  $('#recSpdGo').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    var f=+$('#recSpd').value;if(!(f>0)) return;
    var pts=cur.pts.map(function(p){return [Math.round(p[0]/f)].concat(p.slice(1))});
    recAddNew(cur.name+' x'+f,pts);
  });
  $('#recTrim').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    var a=Math.round((+recFrom.value||0)*1000), b=Math.min(Math.round((+recTo.value||0)*1000),cur.dur);
    if(!(a>=0&&b>a)){recNote='Set a start before the end.';paintRec();return}
    var base=null, mid=[];
    cur.pts.forEach(function(p){ if(p[0]<=a) base=p; else if(p[0]<b) mid.push(p) });
    var first=(base||cur.pts[0]).slice(1);
    var lastv=(mid.length?mid[mid.length-1]:(base||cur.pts[0])).slice(1);
    var pts=[[0].concat(first)].concat(mid.map(function(p){return [p[0]-a].concat(p.slice(1))})).concat([[b-a].concat(lastv)]);
    recAddNew(cur.name+' cut',pts);
  });
  $('#recJoin').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    var other=C.rec.filter(function(r){return r.id===recJoinSel.value})[0];
    if(!other) return;
    var pts=recRows(cur), gap=cur.dur+200, zero=[gap];
    for(var z=0;z<NMAX;z++) zero.push(0);
    pts.push(zero);
    other.pts.forEach(function(p){pts.push([p[0]+gap+200].concat(p.slice(1)))});
    recAddNew(cur.name+'+'+other.name,pts);
  });
  $('#recCopy').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    recAddNew(cur.name+' copy',recRows(cur));
  });
  function syncRecTools(){
    var cur=selectedRec();
    if(!recJoinSel) return;
    recJoinSel.innerHTML='';
    C.rec.forEach(function(r){var o=document.createElement('option');o.value=r.id;o.textContent=r.name;recJoinSel.appendChild(o)});
    recFrom.value='0';recTo.value=cur?(cur.dur/1000).toFixed(1):'1';
  }

  // Backup to Download/MK6/backup (native side only): dated files, daily, weekly or monthly, the last 4 kept
  var BK_KEEP=4, bkAuto=$('#bkAuto'), bkNow=$('#bkNow'), bkMsg=$('#bkMsg'), bkManual=false;
  function bkMs(){return {d:1,w:7,m:30}[store.prefs.bkFreq||'w']*24*3600*1000}
  function bkNative(){return !!(NB&&(NB.backupTo||NB.autoBackup))}
  function bkName(){var d=new Date(),z=function(n){return (n<10?'0':'')+n};return 'MK6_backup_'+d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'.json'}
  function bkFiles(){if(!(NB&&NB.backupList)) return [];try{var a=JSON.parse(NB.backupList()||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
  function bkPaint(){
    if(!bkMsg) return;
    var t=store.prefs.lastBackup,f=store.prefs.bkFreq||'w';
    bkMsg.textContent=t?('Last backup: '+new Date(t).toLocaleDateString()+'.'):'No backup yet.';
    bkAuto.checked=store.prefs.autoBackup;
    bkNow.hidden=!bkNative();
    bkAuto.disabled=!bkNative();
    var w=$('#bkWhere');if(w) w.textContent=({d:'Every day',w:'Every week',m:'Every month'}[f])+' to Download/MK6/backup \u00b7 keeps the last '+BK_KEEP;
    var sw=$('#bkAutoSw');if(sw){sw.setAttribute('aria-checked',String(!!store.prefs.autoBackup));sw.disabled=!bkNative()}
    if(w&&!store.prefs.autoBackup) w.textContent='Automatic backup is off';
    if(w&&!bkNative()) w.textContent='Automatic backup works in the Android app. Use Export to save a file.';
    var st=$('#bkSt');if(st) st.classList.toggle('ok',!!t&&Date.now()-t<=bkMs()*1.5);
    Array.prototype.forEach.call(document.querySelectorAll('#bkFreq [data-f]'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-f')===f))});
    var fr=$('#bkFreq');if(fr) fr.classList.toggle('off',!store.prefs.autoBackup);
    var L=$('#bkList');if(L){L.innerHTML='';bkFiles().slice(0,BK_KEEP).forEach(function(x){var r=document.createElement('div');r.className='bk2-row';
      r.innerHTML='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span></span><small></small>';
      r.querySelector('span').textContent=String(x.n||'');r.querySelector('small').textContent=Math.max(1,Math.round((+x.s||0)/1024))+' KB';L.appendChild(r)})}
  }
  function bkRun(manual){
    if(!bkNative()) return;
    bkManual=!!manual;
    try{if(NB.backupTo) NB.backupTo(exportJson(),bkName(),BK_KEEP); else NB.autoBackup(exportJson())}catch(e){mk6Err('backup',e)}
  }
  function bkCheck(){
    if(!bkNative()||!store.prefs.autoBackup) return;
    if(Date.now()-store.prefs.lastBackup>bkMs()) bkRun(false);
  }
  // ---- Board history: the last 3 boards of the current model, saved whenever editing finishes ----
  var SNAPK='mk6.boardsnaps';
  function snapLoad(){try{var a=JSON.parse(localStorage.getItem(SNAPK)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&typeof x.p==='string'&&Array.isArray(x.b)&&isFinite(+x.t)}):[]}catch(e){return []}}
  function snapBoard(){
    try{
      if(!C.board||!C.board.length) return;
      var all=snapLoad(),pid=store.active,js=JSON.stringify(C.board),mine=all.filter(function(x){return x.p===pid});
      if(mine.length&&JSON.stringify(mine[0].b)===js) return;
      var rest=all.filter(function(x){return x.p!==pid&&store.profiles.some(function(p){return p.id===x.p})});
      mine.unshift({p:pid,t:Date.now(),b:JSON.parse(js)});
      localStorage.setItem(SNAPK,JSON.stringify(mine.slice(0,6).concat(rest).slice(0,48)));
    }catch(e){}
    snapPaint();
  }
  function snapPaint(){
    var box=$('#snapList');if(!box) return;
    box.innerHTML='';
    var mine=snapLoad().filter(function(x){return x.p===store.active}).slice(0,3);
    if(!mine.length){var e=document.createElement('div');e.className='note';e.textContent='No saved boards yet.';box.appendChild(e);return}
    mine.forEach(function(x,i){
      var row=document.createElement('div');row.className='snaprow';
      var d=new Date(+x.t),tx=document.createElement('span');
      tx.textContent=(i===0?'Latest':'Earlier '+i)+' ';
      var sm=document.createElement('small');sm.textContent=d.toLocaleDateString([], {day:'numeric',month:'short'})+' '+d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+' \u00b7 '+x.b.length+' widgets';
      tx.appendChild(sm);
      var b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Restore';
      b.addEventListener('click',function(){
        C.board=cleanBoard(x.b);bdEditing=false;dashAdd=false;save();syncBoard();toast('Board restored.');feedback('ok');
      });
      row.appendChild(tx);row.appendChild(b);box.appendChild(row);
    });
  }
  window.__snap={take:snapBoard,list:snapLoad};
  snapPaint();
  setTimeout(snapBoard,5000);
  bkAuto.addEventListener('change',function(){store.prefs.autoBackup=bkAuto.checked;save();bkPaint()});
  (function(){var sw=$('#bkAutoSw');if(sw) sw.addEventListener('click',function(){if(sw.disabled) return;bkAuto.checked=!bkAuto.checked;bkAuto.dispatchEvent(new Event('change'))})})();
  Array.prototype.forEach.call(document.querySelectorAll('#bkFreq [data-f]'),function(b){b.addEventListener('click',function(){store.prefs.bkFreq=b.getAttribute('data-f');save();bkPaint();bkCheck()})});
  (function(){var r=$('#bkRestore');if(r) r.addEventListener('click',function(){$('#imBtn').click()})})();
  bkNow.addEventListener('click',function(){bkRun(true)});
  setInterval(bkCheck,3600000);
  setTimeout(bkCheck,4000);
  bkPaint();

  // ---- Tilt settings ----
  var tlOn=$('#tlOn'), tlOpt=$('#tlOpt'), tlSens=$('#tlSens'), tlInv=$('#tlInv'), tlAll=$('#tlAll'), tlSt=$('#tlSt');
  tlOn.addEventListener('change',function(){
    C.tilt.on=tlOn.checked;tlOpt.hidden=!C.tilt.on;TILT.zero=null;save();tiltNative();
    if(C.tilt.on) setTimeout(function(){if(!TILT.has) toast('No tilt sensor data yet. Check that the phone has an accelerometer.',5000)},1500);
  });
  tlSens.addEventListener('change',function(){C.tilt.sens=pickOf(tlSens.value,[30,45,60],45);save()});
  tlInv.addEventListener('change',function(){C.tilt.inv=tlInv.checked;save()});
  tlAll.addEventListener('change',function(){C.tilt.all=tlAll.checked;save();syncBoard()});
  // new card controls drive the stored checkboxes and select, so the handlers above keep doing the work
  [['#sTlOn',tlOn],['#sTlInv',tlInv],['#sTlAll',tlAll]].forEach(function(q){var b=$(q[0]);if(b) b.addEventListener('click',function(){q[1].checked=!q[1].checked;q[1].dispatchEvent(new Event('change'));syncTiltUi()})});
  Array.prototype.forEach.call(document.querySelectorAll('#tlSeg button'),function(b){b.addEventListener('click',function(){tlSens.value=b.dataset.v;tlSens.dispatchEvent(new Event('change'));syncTiltUi()})});
  (function(){var dz=$('#tlDz'),ex=$('#tlEx');if(!dz) return;
    dz.addEventListener('input',function(){C.tilt.dz=+dz.value;$('#tlDzO').textContent=dz.value+'°';TLX.ck='';tlxPaint()});dz.addEventListener('change',save);
    ex.addEventListener('input',function(){C.tilt.ex=+ex.value;$('#tlExO').textContent=ex.value+'%';TLX.ck='';tlxPaint()});ex.addEventListener('change',save);
    $('#tlCentre').addEventListener('click',function(){var a=tiltAngle();if(a===null){toast('No tilt sensor data yet. Hold the phone upright or sideways.');return}C.tilt.c0=Math.round(a*10)/10;C.tilt.cv=368;TILT.zero=C.tilt.c0;save();feedback('ok');syncTiltUi();toast('This position is now straight ahead.')});
    $('#tlAuto').addEventListener('click',function(){C.tilt.c0=null;TILT.zero=null;save();syncTiltUi();toast('Auto centre: straight ahead is where you hold the phone when you touch the joystick.',4000)})})();

  // ---- Board layout ----
  var bdGrid=$('#boardGrid'), bdEditor=$('#bdEditor'), bdEditBtn=$('#bdEdit'), bdNote=$('#bdNote');
  var bdSel=[$('#bdTarget'),$('#bdTarget2'),$('#bdTarget3'),$('#bdTarget4')];
  var bdFields=[$('#bdF1'),$('#bdF2'),$('#bdF3'),$('#bdF4')], bdLbl=[$('#bdL1'),$('#bdL2'),$('#bdL3'),$('#bdL4')];
  var bdModeF=$('#bdFM'), bdMode=$('#bdMode'), bdWideChk=$('#bdWideChk'), bdSpring=$('#bdSpring'), bdSpringL=$('#bdSpringL');
  var bdTypes=[['mg',$('#bdTMG')],['ag',$('#bdTAG')],['hk',$('#bdTHK')],['tc',$('#bdTTC')],['tn',$('#bdTTN')],['sl',$('#bdTSL')],['dd',$('#bdTDD')],['cam',$('#bdTCAM')],['pv',$('#bdTPV')],['hl',$('#bdTHL')],['rk',$('#bdTRK')],['di',$('#bdTDIS')],['sw',$('#bdTSW')],['wn',$('#bdTWN')],['dm',$('#bdTDM')],['pd',$('#bdTPD')],['jg',$('#bdTJG')],['tl',$('#bdTTL')],['pg',$('#bdTPG')],['s',$('#bdTS')],['j',$('#bdTJ')],['d',$('#bdTD')],['m',$('#bdTM')],['l',$('#bdTL')],['t',$('#bdTT')],['b',$('#bdTB')],['a',$('#bdTA')],['y',$('#bdTY')],['f',$('#bdTF')],['f',$('#bdTFN')],['lx',$('#bdTXmx')],['lx',$('#bdTXeq')],['lx',$('#bdTXts')],['lx',$('#bdTXgi')],['lx',$('#bdTXlp')],['lx',$('#bdTXtk')],['i',$('#bdTI')],['k',$('#bdTK')],['n',$('#bdTN')],['rs',$('#bdTRS')],['g',$('#bdTG')],['st',$('#bdTST')],['lv',$('#bdTLV')],['dp',$('#bdTDP')],['xy',$('#bdTXY')],['xf',$('#bdTXF')],['ro',$('#bdTRO')],['ax',$('#bdTAX')],['z',$('#bdTZ')],['e',$('#bdTE')],['ps',$('#bdTPS')]];
  var bdRat=(typeof document.querySelectorAll==='function')?[].slice.call(document.querySelectorAll('.bdRat')):[$('.bdRat'),$('.bdRat'),$('.bdRat'),$('.bdRat')], bdMixRow=$('#bdMixRow');
  bdRat.forEach(function(sel){[100,75,50,25,-25,-50,-75,-100].forEach(function(v){bdOpt(sel,String(v),(v>0?'+':'')+v+'%')});sel.value='100'});
  var BPRE={bdTFN:{nd:1},bdTXmx:{t:'mx'},bdTXeq:{t:'eq'},bdTXts:{t:'ts'},bdTXgi:{t:'gi'},bdTXlp:{t:'lp'},bdTXtk:{t:'tk'}}, bdBtn=null, bdK='s', bdEditing=false, bdPick=null, bdPickAt=0, bdW=[], dashAdd=false;
  function bdOpt(sel,v,t){var o=document.createElement('option');o.value=v;o.textContent=t;sel.appendChild(o)}
  function bdFill(){
    if(!bdSel[0]) return;
    var chans=activeIdx(), tank=bdMode.value==='tank';
    var n=(bdK==='e'||bdK==='dm'||bdK==='z'||bdK==='pv'||bdK==='hl'||bdK==='rk'||bdK==='di'||bdK==='rs'||bdK==='ps'||bdK==='tl'||bdK==='pg')?0:(bdK==='j'||bdK==='w'||bdK==='dp'||bdK==='xy'||bdK==='xf'||bdK==='cam')?2:(bdK==='d'||bdK==='m'?4:1);
    var L=bdK==='w'?['Output A','Output B']:bdK==='cam'?['Speed (bar & number)','Steering (path lines)']:bdK==='xy'?['X (left / right)','Y (up / down)']:bdK==='xf'?['Left side','Right side']:bdK==='ro'||bdK==='ax'?['Channel']:bdK==='sw'?['Swing channel']:bdK==='wn'?['Winch channel']:bdK==='pd'?['Drive channel']:bdK==='jg'?['Channel']:(bdK==='l'||bdK==='t'||bdK==='b'||bdK==='g'||bdK==='st'||bdK==='lv'||bdK==='n'||bdK==='a'||bdK==='y'||bdK==='f'||bdK==='i'||bdK==='k')?[bdK==='l'?'Light channel':'Channel']:bdK==='m'?['Channel 1','Channel 2','Channel 3','Channel 4']:((bdK==='s')?['Channel']:
      (bdK==='dp'?(tank?['Left motor','Right motor']:['Drive','Steer']):
      (bdK==='j'?(tank?['Left motor','Right motor']:['Drive','Steer']):
      (tank?['Left stick: Left motor','Left stick: Right motor','Right stick: Left motor','Right stick: Right motor']:
            ['Left stick: Drive','Left stick: Steer','Right stick: Drive','Right stick: Steer']))));
    // build 380: the new controls; their drive channel starts as the one the pedals or the joystick already drive
    var r380=C3K[bdK]?c3Roles({k:bdK}):null,d380=r380?p3Def(chans):null;if(r380){n=r380.length;L=r380.map(function(r){return r.l})}
    if(bdK==='lx'){var lxt0=bdPre().t;n=lxt0==='tk'?0:1;L=[{mx:'Drive channel',eq:'First channel',ts:'Steering channel',gi:'Gear channel',lp:'First light channel'}[lxt0]||'Channel']}
    bdSel.forEach(function(sel,q){
      var show=q<n;
      bdFields[q].hidden=!show;
      sel.innerHTML='';
      if(!show) return;
      bdLbl[q].textContent=L[q]||'';
      var none=((bdK==='j'||bdK==='d'||bdK==='dp'||bdK==='cam')&&(q===1||q===3))||(bdK==='m'&&q>=1);
      if(r380) none=!!r380[q].none;
      if(none) bdOpt(sel,'-1','None');
      chans.forEach(function(i){bdOpt(sel,String(i),tagOf(i)+' · '+C.ch[i].name)});
      if(r380) sel.value=String(d380[q]);
      else if(bdK==='m'){sel.value=(q===0&&chans.length)?String(chans[0]):'-1'}
      else if(chans.length>q) sel.value=String(chans[q]);
    });
    bdModeF.hidden=!(bdK==='j'||bdK==='d'||bdK==='dp');
    bdSpringL.hidden=!(bdK==='s'||bdK==='j'||bdK==='d'||bdK==='m');
    bdMixRow.hidden=bdK!=='m';
    $('#bdLightRow').hidden=bdK!=='l';
    $('#bdTgRow').hidden=bdK!=='t'&&bdK!=='y';
    $('#bdTgStyle').hidden=bdK==='y';
    bdRat.forEach(function(sel,q){sel.hidden=q>=n||bdK!=='m'});
  }
  function bdSetKind(k){
    bdK=k;
    if(bdBtn&&!bdTypes.some(function(t){return t[1].id===bdBtn&&t[0]===k})) bdBtn=null;
    bdTypes.forEach(function(t){t[1].setAttribute('aria-pressed',String(t[0]===k&&(bdBtn?t[1].id===bdBtn:!BPRE[t[1].id])))});
    bdWideChk.checked=(k==='tn'||k==='dd'||k==='j'||k==='d'||k==='m'||k==='tl'||k==='xf'||k==='w');
    bdWideChk.disabled=(k==='d');
    if(k==='d') bdWideChk.checked=true;
    bdFill();
  }
  // build 316: Mi Controller: each Mi stick (and Tilt drive) gives a push; the Stick setting turns the pushes of all of
  // them into motor A and B (up, down, left, right each forward, reverse or off for each motor), as the official app does
  var MIMIX=[];
  // build 324: each source can bring its own setting (Tilt drive has its own, the Tilt setting page); the shares add up
  function miMapOf(T,i,x,y){return (y>0?y*(T.u[i]||0):-y*(T.d[i]||0))+(x>0?x*(T.r[i]||0):-x*(T.l[i]||0))}
  function miMapSv(T){return !!T&&['u','d','l','r'].some(function(k){return T[k]&&T[k][2]})}
  function miMapCD(T){return !!T&&['u','d','l','r'].some(function(k){return T[k]&&(T[k][3]||T[k][4])})}
  function miMixOut(c,d){
    var T0=C.mimap||{u:[1,-1],d:[-1,1],l:[-1,-1],r:[1,1]},ma=0,mb=0,sv=0,mc=0,md=0,useSv=miMapSv(C.mimap),useCD=false;
    MIMIX.forEach(function(e){if(e.c===c&&e.d===d){var T=e.T||T0;ma+=miMapOf(T,0,e.x,e.y);mb+=miMapOf(T,1,e.x,e.y);sv+=miMapOf(T,2,e.x,e.y);if(e.T&&miMapSv(e.T)) useSv=true;
      // build 325: motor C and D of a Mi Builder C1 take their share when the source's own setting turns them
      if(e.T&&miMapCD(e.T)){useCD=true;mc+=miMapOf(e.T,3,e.x,e.y);md+=miMapOf(e.T,4,e.x,e.y)}}});
    var z=(C.zone||100)/100;ma=clamp(ma,-1,1);mb=clamp(mb,-1,1);sv=clamp(sv,-1,1);mc=clamp(mc,-1,1);md=clamp(md,-1,1);
    // Turbo held on either motor: the biggest goes to full power and the others keep their share, so the turn stays
    if(S.turbo&&(S.turbo[c]||(d>=0&&S.turbo[d]))){var mk=Math.max(Math.abs(ma),Math.abs(mb),Math.abs(mc),Math.abs(md));if(mk>0){ma/=mk;mb/=mk;mc/=mk;md/=mk}}
    setT(c,ma*z*100,false);if(d>=0) setT(d,mb*z*100,false);
    var hc=(c/PER)|0;if(useCD&&isC1(hc)&&c===hc*PER){setT(c+2,mc*z*100,false);setT(c+3,md*z*100,false)}
    // build 317: the servo (channel C of the same Mi hub) takes its share of each push; no speed mode or Turbo on it
    var hs=(c/PER)|0,sc=isMi(hs)&&miSv(hs).n>=0&&useSv?miSvCh(hs):-1;if(sc>=0) setT(sc,sv*100,false)
  }
  // build 317: channel C of a Mi hub when that hub has a servo set and the Stick setting turns it, or -1
  function miSvOf(c){var s=(c/PER)|0;if(!isMi(s)||miSv(s).n<0) return -1;var T=C.mimap||{};
    return ['u','d','l','r'].some(function(k){return T[k]&&T[k][2]})?miSvCh(s):-1}
  function miOwns(ch){return !!(C.board&&C.board.some(function(o){return o.mx&&(o.c===ch||o.d===ch)}))}
  function miMixAll(){var seen={};(C.board||[]).forEach(function(o){if(o.mx&&!seen[o.c+','+o.d]){seen[o.c+','+o.d]=1;miMixOut(o.c,o.d)}})}
  function miMixSet(src,c,d,x,y,T){
    var e=null;for(var i=0;i<MIMIX.length;i++) if(MIMIX[i].src===src){e=MIMIX[i];break}
    if(!e){e={src:src};MIMIX.push(e)}
    e.c=c;e.d=d;e.x=+x||0;e.y=+y||0;e.T=T||null;
    miMixOut(c,d);
    MIMIX=MIMIX.filter(function(q){return q.x||q.y});
  }
  function applyJoy(it,x,y){
    var va,vb;
    if(it.bi&&it.bi.mx){miMixSet(it.bi,it.c,it.d,x,y);return}
    var bo=it.bi||{},z=(C.zone||100)/100;
    // build 318: universal joystick, Custom: each direction gives forward, reverse or off to output 1 and 2 and the
    // third output (left, right or off), as the Mi Stick setting did
    if(bo.vh==='own'&&bo.mp){var T=bo.mp,o=function(i){return clamp((y>0?y*T.u[i]:-y*T.d[i])+(x>0?x*T.r[i]:-x*T.l[i]),-1,1)*z*100};
      setT(it.c,o(0),false);if(bo.c2>=0) setT(bo.c2,o(1),false);if(it.d>=0) setT(it.d,o(2),false);if(bo.c3>=0&&anyC1()) setT(bo.c3,o(3),false);return}
    if(it.m==='axis'){va=y;vb=x}else{va=clamp(y+x,-1,1);vb=clamp(y-x,-1,1)}
    va*=z;vb*=z;
    setT(it.c,va*100,false);
    if(it.d>=0) setT(it.d,vb*100,false);
    // build 318: Car with a second drive motor: it runs with the first (use Reverse direction on its channel if mirrored)
    if(it.m==='axis'&&bo.c2>=0) setT(bo.c2,va*100,false);
  }
  var BD_UNDO=[], BD_PADS=[], BD_GP=[], BD_SL=null;
  var LMODES=[{t:'OFF',v:0},{t:'LOW',v:30},{t:'MID',v:60},{t:'FULL',v:100},{t:'BLINK',v:100,blink:true}];
  function lightMode(c){
    var v=rt.t[c]||0;
    if(v<=0) return 0;
    if(C.ch[c].blink&&C.ch[c].blink!=='off') return 4;
    return v<=40?1:v<=75?2:3;
  }
  // Per-joystick tuning: axis lock, deadzone, sensitivity, limit
  // round=true (Joystick, Double joystick): the dead zone is a circle, the same as the dashed ring drawn on the pad:
  // nothing while the knob is inside it, then the push is measured from the ring's edge (0 at the ring, full at the rim).
  // XY pad (square): each axis on its own, the same as its dashed square.
  // Sensitivity shapes the curve only (build 301, Azim Dec 19): 100% is straight, below 100% starts softer
  // (0% the softest), above 100% rises sooner. A full push always gives full power; only Power limit lowers the top.
  function jcurve(a,sn){
    var p=sn<=100?3-2*sn/100:1-0.4*Math.min(50,sn-100)/50;
    return a<=0?0:a>=1?1:Math.pow(a,p);
  }
  function jshape(x,y,jc,round){
    if(!jc) return [x,y];
    if(jc.ax==='x') y=0;
    if(jc.ax==='y') x=0;
    var dz=jc.dz/100,sn=jc.sn===undefined?100:jc.sn,l=jc.lm/100;
    if(round){
      // round dead zone, the same circle as the dashed ring
      var m=Math.hypot(x,y);
      if(m<=dz||m===0) return [0,0];
      var k=jcurve(Math.min(1,(m-dz)/(1-dz)),sn)/m;x*=k;y*=k;
      var r=function(v){var a=Math.min(1,Math.abs(v))*l;return v<0?-a:a};
      return [r(x),r(y)];
    }
    function f(v){var a=Math.abs(v);if(a<=dz) return 0;a=jcurve(Math.min(1,(a-dz)/(1-dz)),sn)*l;return v<0?-a:a}
    return [f(x),f(y)];
  }

  // the dashed ring of a Joystick shows its dead zone: the knob's edge reaches the ring where the motor starts
  // (dead zone Off: the ring sits on the knob's edge, so it hides under the knob at rest)
  function padDzRing(jp,kn,R,jc){
    if(!jp||!kn||!jp.isConnected) return;
    var w=jp.clientWidth,kw=kn.offsetWidth;if(!w||!kw) return;
    var dz=jc&&jc.dz?jc.dz/100:0,r=Math.min(w/2-2,kw/2+dz*R);
    var v=r.toFixed(1)+'px';if(jp.__dzr!==v){jp.__dzr=v;jp.style.setProperty('--dzr',v);jp.classList.add('dzr');jp.classList.toggle('dz0',!dz)}
  }
  // Slider shortcut: tap the value read-out to send that slider (and its channels) back to 0
  function bdOutZero(out,chs){
    if(!out) return;
    out.classList.add('zeroable');out.setAttribute('role','button');out.setAttribute('aria-label','Set to zero');
    out.addEventListener('click',function(e){
      if(bdEditing) return;
      e.stopPropagation();noteInput();
      chs.forEach(function(q){if(q!==undefined&&q>=0) setT(q,0,false)});
    });
  }
  var BBC=['#ffd84a','#1D9E75','#5aa9ff','#E24B4A','#c78bff','#EF9F27','#3fe0d0','#ff8ac2'];
  function bbShow(k){
    var a=bbLoad();k=k||0;
    var old=document.getElementById('bbView');if(old) old.remove();
    var ov=document.createElement('div');ov.id='bbView';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox bbx';ov.appendChild(bx);
    var mk=function(t,x,c){var e=document.createElement(t);if(x) e.textContent=x;if(c) e.className=c;return e};
    bx.appendChild(mk('h3','E-Stop black box'));
    if(!a.length){bx.appendChild(mk('p','Nothing recorded yet. When E-Stop goes on, the last 10 seconds of every channel are kept here.','note'))}
    else{
      var tabs=mk('div','','bb-tabs');
      a.forEach(function(r0,i){var b=mk('button',new Date(r0.at).toTimeString().slice(0,8),'btn');b.type='button';b.setAttribute('aria-pressed',String(i===k));b.addEventListener('click',function(){bbShow(i)});tabs.appendChild(b)});
      bx.appendChild(tabs);
      var r=a[k]||a[0];
      var hd=mk('div','','bb-h');hd.appendChild(mk('b','\u25A0 E-STOP'));hd.appendChild(document.createTextNode(' '+new Date(r.at).toLocaleString()+(r.m?' \u00b7 '+r.m:'')));bx.appendChild(hd);
      var wrap=mk('div','','bb-g');var cv=document.createElement('canvas');wrap.appendChild(cv);bx.appendChild(wrap);
      var lg=mk('div','','bb-l');r.ch.forEach(function(c,i){var e=mk('span','','bb-li');var d=mk('i');d.style.background=BBC[i%BBC.length];e.appendChild(d);e.appendChild(mk('b',c.t));e.appendChild(document.createTextNode(' '+c.n));lg.appendChild(e)});bx.appendChild(lg);
      bx.appendChild(mk('p','The last 10 seconds before E-Stop. The red line is the moment it stopped.','note'));
      var draw=function(){
        var W=wrap.clientWidth,H=wrap.clientHeight,d=Math.min(2,window.devicePixelRatio||1);cv.width=W*d;cv.height=H*d;var x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);
        var X=function(t){return 4+(t+10000)/10000*(W-12)},Y=function(v){return H/2-v/100*(H/2-10)};
        x.strokeStyle='#1f242c';x.lineWidth=1;for(var s2=-10;s2<=0;s2+=1){x.beginPath();x.moveTo(X(s2*1000),0);x.lineTo(X(s2*1000),H);x.stroke()}
        x.strokeStyle='#2b303a';x.beginPath();x.moveTo(0,H/2);x.lineTo(W,H/2);x.stroke();
        r.ch.forEach(function(c,i){x.strokeStyle=BBC[i%BBC.length];x.lineWidth=2;x.beginPath();var f=true;r.d.forEach(function(p){if(p[0]<-10000) return;var px=X(p[0]),py=Y(p[i+1]);if(f){x.moveTo(px,py);f=false}else x.lineTo(px,py)});x.stroke()});
        x.strokeStyle='#E24B4A';x.setLineDash([5,4]);x.lineWidth=2;x.beginPath();x.moveTo(X(0),0);x.lineTo(X(0),H);x.stroke();x.setLineDash([]);
        x.fillStyle='#8a93a0';x.font='10px system-ui,sans-serif';x.fillText('\u221210 s',6,H-6);x.fillText('+100',6,12);x.fillStyle='#E24B4A';x.fillText('STOP',X(0)-30,12);
      };
      setTimeout(draw,0);
    }
    var act=mk('div','','gact');
    if(a.length){var cl=mk('button','Clear','btn');cl.type='button';cl.addEventListener('click',function(){try{localStorage.removeItem(BBK)}catch(e){}ov.remove();v2Paint();toast('Black box cleared.')});act.appendChild(cl)}
    var ok=mk('button','Close','btn');ok.type='button';ok.setAttribute('aria-pressed','true');ok.addEventListener('click',function(){ov.remove()});act.appendChild(ok);bx.appendChild(act);
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);
  }
  // Double tap the knob of a slider: it glides back to 0 (or to its lowest end when it has no 0) in 0.2 s
  var DT2={};
  function thumbHit(r,x,y){
    var rc=r.getBoundingClientRect(),mn=+r.min,mx=+r.max,f=mx>mn?(+r.value-mn)/(mx-mn):.5,vert=!!r.closest('.bdv'),z=parseFloat(r.style.zoom)||1,T=40*z;
    if(vert){var py=rc.bottom-T/2-f*(rc.height-T);return Math.abs(y-py)<T*.75&&Math.abs(x-(rc.left+rc.width/2))<T}
    var px=rc.left+T/2+f*(rc.width-T);return Math.abs(x-px)<T*.75&&Math.abs(y-(rc.top+rc.height/2))<T;
  }
  function glideZero(r){
    var mn=+r.min,mx=+r.max,z=(mn<=0&&mx>=0)?0:mn,from=+r.value,t0=performance.now();if(from===z) return;
    dialBuzz();
    (function step(){var f=Math.min(1,(performance.now()-t0)/200),e=1-Math.pow(1-f,3);r.value=Math.round(from+(z-from)*e);r.dispatchEvent(new Event('input',{bubbles:true}));
      if(f<1) requestAnimationFrame(step);else r.dispatchEvent(new Event('change',{bubbles:true}))})();
  }
  window.addEventListener('pointerdown',function(e){
    var r=e.target;if(!r||!r.matches||!r.matches('#boardGrid input[type=range]:not(.ovr)')||bdEditing||S.estop||plkEl(r)) return;
    DT2.cur={r:r,x:e.clientX,y:e.clientY,t:Date.now(),on:thumbHit(r,e.clientX,e.clientY)};
  },true);
  window.addEventListener('pointerup',function(e){
    var c=DT2.cur;DT2.cur=null;if(!c) return;
    var nw=Date.now();if(!c.on||nw-c.t>300||Math.hypot(e.clientX-c.x,e.clientY-c.y)>10){DT2.last=null;return}
    var l=DT2.last;
    if(l&&l.r===c.r&&nw-l.t<350){DT2.last=null;setTimeout(function(){glideZero(c.r)},0)}
    else DT2.last={r:c.r,t:nw};
  },true);
  function bdPad(a,b,m,hold,tiltOk,bi){
    var it={c:a,d:b,m:m,bi:bi};
    var jp=document.createElement('div');jp.className='pad';
    var kn=document.createElement('div');kn.className='knob rest';jp.appendChild(kn);
    var pid=null;
    var geo=null, jq=null, jraf=0;
    var jse={};
    var jgeo=function(){var r=jp.getBoundingClientRect();geo={cx:r.left+r.width/2,cy:r.top+r.height/2,R:Math.max(8,(r.width-kn.offsetWidth*0.6)/2-7)}};
    var jmove=function(e){
      if(e&&e.type==='pointermove'){jq={clientX:e.clientX,clientY:e.clientY};if(!jraf) jraf=requestAnimationFrame(function(){jraf=0;if(jq&&pid!==null){var q=jq;jq=null;jstep(q)}});return}
      if(!geo) jgeo();jstep(e);
    };
    var jstep=function(e){
      if(!geo) jgeo();
      var R=geo.R, dx=e.clientX-geo.cx, dy=e.clientY-geo.cy;
      var d=Math.hypot(dx,dy);
      if(d>R){dx*=R/d;dy*=R/d}
      var jc=bi&&bi.jc;
      if(jc&&jc.ax==='x') dy=0;
      if(jc&&jc.ax==='y') dx=0;
      kn.style.transform='translate('+dx+'px,'+dy+'px)';
      it.y=-dy/R;if(hold&&bi&&bi.mx) me.raw=[dx/R,dy/R];
      var sh=jshape((tiltOk&&tiltActive())?tiltVal():dx/R,-dy/R,jc,true);
      noteInput();applyJoy(it,sh[0],sh[1]);stkEnd(jse,Math.min(1,Math.hypot(dx,dy)/R));
    };
    jp.addEventListener('pointerdown',function(e){
      pid=e.pointerId;geo=null;try{jp.setPointerCapture(e.pointerId)}catch(_){}
      if(tiltOk){TILT.zero=null;BD_TILT.cur=it}
      kn.classList.remove('rest');jmove(e)});
    jp.addEventListener('pointermove',function(e){if(e.pointerId===pid) jmove(e)});
    var jend=function(e){
      if(e.pointerId!==pid) return;
      if(jq){var q0=jq;jq=null;jstep(q0)}
      pid=null;
      if(tiltOk&&BD_TILT.cur===it) BD_TILT.cur=null;
      if(hold) return;
      kn.classList.add('rest');kn.style.transform='translate(0,0)';jp.style.setProperty('--m','0');applyJoy(it,0,0);stkEnd(jse,0);
    };
    jp.addEventListener('pointerup',jend);jp.addEventListener('pointercancel',jend);
    var me={jp:jp,kn:kn,it:it,busy:function(){return pid!==null},lx:null,ly:null};
    // build 358: a stick set to Stay keeps its value when the same stick is drawn again (the phone was turned)
    if(hold){var kq=bi?bdKept(bi):null;if(!kq) applyJoy(it,0,0); else if(kq.raw&&MIMIX.some(function(e){return e.src===bi})) me.raw=kq.raw}
    BD_PADS.push(me);
    // gamepad stick: shaped like a finger on this joystick (axis lock, dead zone, sensitivity, limit)
    BD_GP.push({el:jp,dr:{a:a,b:b,mx:m!=='axis'},busy:function(){return pid!==null},go:function(x,y){var jc=bi&&bi.jc;if(x||y){var sh=jshape(x,y,jc,true);x=sh[0];y=sh[1]}applyJoy(it,x,y)}});
    BD_PADS[BD_PADS.length-1].bi=bi;
    requestAnimationFrame(function(){padDzRing(jp,kn,Math.max(8,(jp.offsetWidth-kn.offsetWidth*0.6)/2-7),bi&&bi.jc)});
    return jp;
  }
  // Joysticks on the board show what their channels are doing when no finger is on them
  // (gamepad, recording playback, another widget on the same channel)
  function paintPads(){
    BD_PADS.forEach(function(p){
      if(!p.jp.isConnected) return;
      // build 332 (speed): the dead-zone ring is measured again only when the window size or the dead zone changes (it
      // was every 0.4 s, which made the browser work out the styles again in the middle of a frame)
      // a ResizeObserver tells when this pad's size changes (it measures after layout, so nothing is forced)
      if(!p.ro&&window.ResizeObserver){try{p.ro=new ResizeObserver(function(){if(!p.jp.isConnected){p.ro.disconnect();return}p.rz=(p.rz||0)+1;p.Rg=-1;p.lx=null})}catch(_){p.ro=null}if(p.ro) p.ro.observe(p.jp)}
      var dzk=window.__mk6RG+'|'+(p.rz||0)+'|'+(p.bi&&p.bi.jc?p.bi.jc.dz:'');if(p.dzk!==dzk){padDzRing(p.jp,p.kn,Math.max(8,(p.jp.offsetWidth-p.kn.offsetWidth*0.6)/2-7),p.bi&&p.bi.jc);if(p.jp.__dzr) p.dzk=dzk}
      // build 316: a Mi Controller stick is a push, not a channel: another stick or Turbo on motor A and B does not move its knob
      if(p.it.bi&&p.it.bi.mx){
        // build 358: a kept push shows on the stick drawn after a turn, at the size it has now
        if(p.raw&&!p.busy()&&p.rk!==(p.rz||0)&&p.jp.offsetWidth){p.rk=p.rz||0;var mR=Math.max(8,(p.jp.offsetWidth-p.kn.offsetWidth*0.6)/2-7);p.kn.classList.remove('rest');p.kn.style.transform='translate('+(p.raw[0]*mR)+'px,'+(p.raw[1]*mR)+'px)'}
        return}
      if(p.busy()){if(p.kn.classList.contains('kglow')) p.kn.classList.remove('kglow');p.lx=null;return}
      var it=p.it, z=(C.zone||100)/100||1, a=(rt.t[it.c]||0)/100/z, b=it.d>=0?(rt.t[it.d]||0)/100/z:0, x, y;
      if(it.m==='axis'){y=a;x=b}else{y=(a+b)/2;x=(a-b)/2}
      x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));
      var m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
      x=Math.round(x*100)/100;y=Math.round(y*100)/100;
      if(x===p.lx&&y===p.ly) return;
      p.lx=x;p.ly=y;
      if(!p.R||p.Rg!==window.__mk6RG){var pjw=p.jp.offsetWidth;p.R=pjw?Math.max(8,(pjw-p.kn.offsetWidth*0.6)/2-7):0;p.Rg=window.__mk6RG}var R=p.R||8;
      p.kn.classList.toggle('rest',x===0&&y===0);
      p.kn.style.transform='translate('+(x*R)+'px,'+(-y*R)+'px)';
      var gm=Math.min(1,Math.hypot(x,y));p.kn.classList.toggle('kglow',gm>0.02);p.kn.style.setProperty('--g',gm.toFixed(2));
    });
  }


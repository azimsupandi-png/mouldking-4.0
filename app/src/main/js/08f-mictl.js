
  /* ---------- build 316: Mi Controller pages (Stick setting, Tilt drive) and their two buttons ----------
     Azim's video of the official app (Controller, Controller setting, Gyrostabilizer) and the approved sketches
     (sketch/mi-ctl): two round buttons beside Record on the sideways board, or in the Board header upright, open
     Stick setting (each stick direction to motor A and B) and Tilt drive (tilt the phone to drive). */
  var MIC={set:null,tilt:null,ts:null,tt:0,zero:null,cur:[0,0],slot:-1};
  var MIC_IC={sl:'<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    tilt:'<rect x="7" y="3" width="10" height="18" rx="2" transform="rotate(-20 12 12)"/><path d="M3 18a9 9 0 0 1 2-7"/><path d="M21 6a9 9 0 0 1-2 7"/>'};
  function micSlot(){var s=activeSlots().filter(function(q){return isMi(q)})[0];return s===undefined?-1:s}
  // build 326 (Azim's photo: Tilt setting showed the first Mibot with a C1 connected): the hub Tilt drive drives is
  // the one picked on the Tilt setting page, else the C1 if there is one, else the first Mi hub
  function micTiltSlot(){var s=C.mith;if(s>=0&&slotOn(s)&&isMi(s)) return s;var a=activeSlots().filter(function(q){return isMi(q)}),c=a.filter(function(q){return isC1(q)})[0];return c!==undefined?c:(a.length?a[0]:-1)}
  function micBtns(id){
    var w=document.createElement('span');w.className='mic-tb';w.id=id;
    // build 318: Stick setting moved onto the joystick (Joystick settings > Vehicle > Custom); only Tilt drive stays here
    [['tilt','Tilt drive']].forEach(function(x){
      var b=document.createElement('button');b.type='button';b.className='mic-ib';b.setAttribute('data-mic',x[0]);b.setAttribute('aria-label',x[1]);b.setAttribute('aria-pressed','false');
      b.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+MIC_IC[x[0]]+'</svg>';
      b.addEventListener('click',function(e){e.stopPropagation();feedback('tap');if(x[0]==='sl') micSetToggle(); else micTiltToggle()});
      w.appendChild(b)});
    return w;
  }
  // the buttons show only while this model has a Mi robot hub
  window.mk6MiTb=function(){
    var on=micSlot()>=0;
    var rec=document.getElementById('dbRec'),lk=document.getElementById('bdLock');
    var a=document.getElementById('micTbL');if(!a&&rec){a=micBtns('micTbL');rec.parentNode.insertBefore(a,rec.nextSibling)}
    var b=document.getElementById('micTbP');if(!b&&lk){b=micBtns('micTbP');lk.parentNode.insertBefore(b,lk)}
    [a,b].forEach(function(x){if(x) x.hidden=!on});
    document.documentElement.classList.toggle('mic-on',on);
    if(!on){micSetClose();micTiltClose()}
    micPaintBtns();
  };
  function micPaintBtns(){[].forEach.call(document.querySelectorAll('.mic-ib'),function(b){var k=b.getAttribute('data-mic');b.setAttribute('aria-pressed',String(k==='sl'?!!MIC.set:!!MIC.tilt))})}
  function micTop(){
    var t=0;['header.bar','#dashBar'].forEach(function(q){var e=document.querySelector(q);if(e&&e.offsetParent!==null){var r=e.getBoundingClientRect();if(r.height&&r.top<80) t=Math.max(t,r.bottom)}});
    return Math.round(t||64);
  }
  function micPage(id,title,sub){
    var o=document.createElement('div');o.className='mic-pg';o.id=id;o.style.top=micTop()+'px';
    var h=document.createElement('div');h.className='mic-h';
    h.innerHTML='<b></b><small></small><button type="button" class="mic-x" aria-label="Close"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>';
    h.querySelector('b').textContent=title;h.querySelector('small').textContent=sub;
    o.appendChild(h);document.body.appendChild(o);return o;
  }
  function hubLabel(s){return (C.hubA&&C.hubA[s]&&C.hubA[s].n)||'Mi robot'}

  /* ---- Stick setting ---- */
  var MIC_DIR=[['u','Up',0],['d','Down',180],['l','Left',270],['r','Right',90]];
  function micSetToggle(){if(MIC.set) micSetClose(); else micSetOpen()}
  function micSetOpen(){
    var s=micSlot();if(s<0) return;micTiltClose();
    var o=micPage('micSet','Stick setting',hubLabel(s)+' \u00b7 what each stick direction does to motor A and B');
    o.querySelector('.mic-x').addEventListener('click',micSetClose);
    var card=document.createElement('div');card.className='mic-card';var g=document.createElement('div');g.className='mic-grid';
    // build 317: a third column for the servo when the hub has one set (Settings, Hubs)
    var hsv=miSv(s).n>=0;if(hsv) g.classList.add('mic-g3');
    g.innerHTML='<span></span><span class="mic-hd">Motor A</span><span class="mic-hd">Motor B</span>'+(hsv?'<span class="mic-hd">Servo</span>':'');
    MIC_DIR.forEach(function(d){
      var lab=document.createElement('span');lab.className='mic-dir';
      lab.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate('+d[2]+' 10 10)" d="M10 3 17 14H3z"/></svg>';lab.appendChild(document.createTextNode(d[1]));g.appendChild(lab);
      [0,1].forEach(function(i){
        var sg=document.createElement('div');sg.className='mic-seg';sg.setAttribute('role','group');sg.setAttribute('aria-label',d[1]+', motor '+(i?'B':'A'));
        [[1,'Forward'],[-1,'Reverse'],[0,'Off']].forEach(function(v){
          var b=document.createElement('button');b.type='button';b.textContent=v[1];b.setAttribute('data-v',String(v[0]));if(v[0]===0) b.className='off';
          b.addEventListener('click',function(){C.mimap=cleanMimap(C.mimap);C.mimap[d[0]][i]=v[0];micMapChanged()});
          sg.appendChild(b)});
        sg.setAttribute('data-k',d[0]+i);g.appendChild(sg)});
      if(hsv){var ss=document.createElement('div');ss.className='mic-seg';ss.setAttribute('role','group');ss.setAttribute('aria-label',d[1]+', servo');
        [[-1,'Left'],[1,'Right'],[0,'Off']].forEach(function(v){
          var b=document.createElement('button');b.type='button';b.textContent=v[1];b.setAttribute('data-v',String(v[0]));if(v[0]===0) b.className='off';
          b.addEventListener('click',function(){C.mimap=cleanMimap(C.mimap);C.mimap[d[0]][2]=v[0];micMapChanged()});
          ss.appendChild(b)});
        ss.setAttribute('data-k',d[0]+'2');g.appendChild(ss)}});
    card.appendChild(g);o.appendChild(card);
    var row=document.createElement('div');row.className='mic-row';
    var rs=document.createElement('button');rs.type='button';rs.className='btn';rs.textContent='Reset (Rover)';
    rs.addEventListener('click',function(){C.mimap=cleanMimap(null);micMapChanged();toast('Stick setting is back to the official app\u2019s Rover setting.')});
    var rc=null;if(hsv){rc=document.createElement('button');rc.type='button';rc.className='btn';rc.textContent='Reset (car + servo)';
      rc.addEventListener('click',function(){C.mimap=cleanMimap(MIMAPCAR);micMapChanged();toast('Car setting: up and down drive A and B, left and right turn the servo.')})}
    var dn=document.createElement('button');dn.type='button';dn.className='btn pri';dn.textContent='Done';dn.addEventListener('click',micSetClose);
    row.appendChild(rs);if(rc) row.appendChild(rc);row.appendChild(dn);o.appendChild(row);
    MIC.set=o;micSetPaint();micPaintBtns();
  }
  function micSetPaint(){
    if(!MIC.set) return;var m=C.mimap||cleanMimap(null);
    [].forEach.call(MIC.set.querySelectorAll('.mic-seg'),function(sg){var k=sg.getAttribute('data-k'),v=m[k.charAt(0)][+k.charAt(1)];
      [].forEach.call(sg.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-v')===v))})});
  }
  // build 317: after a change, the servo goes back to the middle if no direction turns it any more, and the sticks' titles update
  function micMapChanged(){save();feedback('tap');micSetPaint();
    var s=micSlot();if(s>=0&&isMi(s)&&miSvOf(s*PER)<0&&isActive(miSvCh(s))) setT(miSvCh(s),0,false);
    if(typeof syncBoard==='function') syncBoard()}
  window.mk6MiSetOpen=function(){micSetOpen()};
  function micSetClose(){if(!MIC.set) return false;MIC.set.remove();MIC.set=null;micPaintBtns();return true}

  /* ---- Tilt drive ---- */
  // the phone's gravity in screen terms (as the tilt steering does), then forward tilt and side tilt in degrees
  function micGrav(){
    var ang=0;if(TILT.ang!==null&&TILT.ang!==undefined) ang=+TILT.ang;else try{ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0}catch(e){}
    ang=((ang%360)+360)%360;var gx=TILT.g[0],gy=TILT.g[1],sx,sy;
    if(ang===90){sx=gy;sy=-gx}else if(ang===180){sx=-gx;sy=-gy}else if(ang===270){sx=-gy;sy=gx}else{sx=gx;sy=gy}
    var as=function(v){return Math.asin(clamp(v/9.81,-1,1))*180/Math.PI};
    return [as(-sx),as(-sy)];
  }
  var MIC_DZ=4, MIC_FULL=30;
  function micShape(d){var a=Math.abs(d);if(a<=MIC_DZ) return 0;return (d<0?-1:1)*Math.min(1,(a-MIC_DZ)/(MIC_FULL-MIC_DZ))}
  function micTiltToggle(){if(MIC.tilt) micTiltClose(); else micTiltOpen()}
  function micTiltOpen(){
    var s=micTiltSlot();if(s<0) return;micSetClose();
    MIC.slot=s;MIC.zero=null;
    if(NB&&NB.tilt){try{NB.tilt(true)}catch(e){}}
    // build 323: the screen stays as it is (upright or sideways) while Tilt drive is open; X gives rotation back
    if(NB&&NB.orient){try{NB.orient('lock')}catch(e){}}
    var o=micPage('micTilt','Tilt drive',hubLabel(s)+' \u00b7 tilt the phone to drive. Hold it flat to stop.');
    o.querySelector('.mic-x').addEventListener('click',micTiltClose);
    // build 324 (Azim: no setting for motor A, B and the servo while tilting): a gear button beside the X opens Tilt setting
    var gx=o.querySelector('.mic-x'),gb=document.createElement('button');gb.type='button';gb.className='mic-gear';gb.setAttribute('aria-label','Tilt setting');
    gb.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
    gb.addEventListener('click',function(){feedback('tap');micTsOpen()});gx.parentNode.insertBefore(gb,gx);
    var w=document.createElement('div');w.className='mic-tilt';
    w.innerHTML='<div class="mic-side"><div class="mic-val"><i>MOTOR A</i><b class="y" data-o="a">0%</b></div><div class="mic-val"><i>MOTOR B</i><b class="y" data-o="b">0%</b></div></div>'+
      '<svg class="mic-rad" viewBox="0 0 260 260" aria-hidden="true"><defs><radialGradient id="micB" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc400"/><stop offset="1" stop-color="#b37f00"/></radialGradient>'+
      '<linearGradient id="micM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset=".4" stop-color="#6b7280"/><stop offset=".7" stop-color="#2b303a"/><stop offset="1" stop-color="#9aa3b0"/></linearGradient>'+
      '<filter id="micG"><feGaussianBlur stdDeviation="5"/></filter></defs>'+
      '<circle cx="130" cy="130" r="126" fill="url(#micM)"/><circle cx="130" cy="130" r="121" fill="#0f1217"/>'+
      '<circle cx="130" cy="130" r="39" fill="none" stroke="rgba(150,160,175,.32)" stroke-width="1.5"/><circle cx="130" cy="130" r="78" fill="none" stroke="rgba(150,160,175,.32)" stroke-width="1.5"/><circle cx="130" cy="130" r="118" fill="none" stroke="rgba(150,160,175,.32)" stroke-width="1.5"/>'+
      '<line x1="12" y1="130" x2="248" y2="130" stroke="rgba(150,160,175,.32)"/><line x1="130" y1="12" x2="130" y2="248" stroke="rgba(150,160,175,.32)"/>'+
      '<circle cx="130" cy="130" r="14" fill="none" stroke="#1D9E75" stroke-width="2"/><path class="mic-wedge" fill="rgba(255,196,0,.13)" d=""/>'+
      '<g class="mic-ball"><circle r="22" fill="#ffc400" opacity=".55" filter="url(#micG)"/><circle r="17" fill="url(#micB)" stroke="#7a5800"/></g>'+
      '<text x="130" y="38" text-anchor="middle" font-size="12" fill="#8a93a0">forward</text><text x="130" y="238" text-anchor="middle" font-size="12" fill="#8a93a0">back</text></svg>'+
      '<div class="mic-side"><div class="mic-val"><i>FORWARD TILT</i><b data-o="f">0\u00b0</b></div><div class="mic-val"><i>SIDE TILT</i><b data-o="s">0\u00b0</b></div><button type="button" class="btn mic-flat">Set flat here</button></div>'+
      '<p class="mic-none" hidden>No tilt reading from this phone yet.</p>';
    o.appendChild(w);
    if(miSv(s).n>=0){var sb=document.createElement('div');sb.className='mic-val';sb.innerHTML='<i></i><b class="y" data-o="v">0%</b>';sb.querySelector('i').textContent='SERVO '+miSvName(miSv(s).n);w.querySelector('.mic-side').appendChild(sb)}
    var rad=w.querySelector('.mic-rad'),ht=Math.max(140,Math.min(230,innerHeight-micTop()-62));rad.style.width=rad.style.height=ht+'px';
    w.querySelector('.mic-flat').addEventListener('click',function(){if(TILT.has){MIC.zero=micGrav();feedback('ok');toast('Flat is here now.')}});
    MIC.tilt=o;micPaintBtns();
    MIC.tt=setInterval(micTiltStep,50);
  }
  function micTiltStep(){
    var o=MIC.tilt;if(!o) return;var s=MIC.slot,a=s*PER,b=a+1;
    if(micTiltSlot()!==s||document.hidden){micTiltClose();return}
    var none=o.querySelector('.mic-none');none.hidden=!!TILT.has;
    var x=0,y=0,g=[0,0];
    if(TILT.has){var r=micGrav();if(!MIC.zero) MIC.zero=r;g=[r[0]-MIC.zero[0],r[1]-MIC.zero[1]];x=micShape(g[0]);y=micShape(g[1])}
    // build 324: Tilt drive's own setting; nothing moves while the Tilt setting page is open
    if(MIC.ts){x=0;y=0}
    MIC.cur=[x,y];miMixSet('miTilt',a,b,x,y,C.mitilt||cleanMitilt(C.mimap));
    var bl=o.querySelector('.mic-ball'),R=100,px=130+x*R*0.9,py=130-y*R*0.9;bl.setAttribute('transform','translate('+px.toFixed(1)+' '+py.toFixed(1)+')');
    var wd=o.querySelector('.mic-wedge');
    if(x||y){var an=Math.atan2(-y,x),r1=116,p1=[130+r1*Math.cos(an-0.4),130+r1*Math.sin(an-0.4)],p2=[130+r1*Math.cos(an+0.4),130+r1*Math.sin(an+0.4)];
      wd.setAttribute('d','M130 130 L'+p1[0].toFixed(1)+' '+p1[1].toFixed(1)+' A'+r1+' '+r1+' 0 0 1 '+p2[0].toFixed(1)+' '+p2[1].toFixed(1)+' Z')}else wd.setAttribute('d','');
    var pc=function(v){v=Math.round(v||0);return (v>0?'+':'')+v+'%'};
    o.querySelector('[data-o="a"]').textContent=pc(rt.t[a]);o.querySelector('[data-o="b"]').textContent=pc(rt.t[b]);var vo=o.querySelector('[data-o="v"]');if(vo) vo.textContent=pc(rt.t[miSvCh(s)]);
    o.querySelector('[data-o="f"]').textContent=Math.round(g[1])+'\u00b0';o.querySelector('[data-o="s"]').textContent=Math.round(g[0])+'\u00b0';
  }
  /* ---- build 324: Tilt setting (approved sketch sketch/mi-324): what each tilt does to motor A, motor B and the servo ---- */
  var MIC_TDIR=[['u','Forward',0],['d','Back',180],['l','Left',270],['r','Right',90]];
  function micTsOpen(){
    var s=MIC.slot>=0?MIC.slot:micTiltSlot();if(s<0) return;micTsClose();
    // build 325 (approved sketch sketch/mi-325): a Mi Builder C1 also has Motor C and Motor D columns
    var c1=isC1(s),hsv=miSv(s).n>=0;
    var o=micPage('micTs','Tilt setting',hubLabel(s)+' \u00b7 what each tilt does to '+(c1?'motors A to D'+(hsv?' and the servo':''):'motor A, motor B and the servo'));
    if(MIC.tilt) o.style.top=MIC.tilt.style.top;
    o.querySelector('.mic-x').addEventListener('click',micTsClose);
    // build 326: which Mi hub Tilt drive drives, when the model has more than one
    var mis=activeSlots().filter(function(q){return isMi(q)});
    if(mis.length>1){var hr=document.createElement('div');hr.className='mic-hr';hr.innerHTML='<span>Tilt drive drives</span>';
      mis.forEach(function(q){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent='M'+(C.hubs[q]+1)+' \u00b7 '+(isC1(q)?'C1':'Mi');b.setAttribute('aria-pressed',String(q===s));
        b.addEventListener('click',function(){if(q===s) return;C.mith=q;save();feedback('tap');var tl=!!MIC.tilt;micTsClose();if(tl){micTiltClose();micTiltOpen()}micTsOpen()});hr.appendChild(b)});
      o.appendChild(hr)}
    var card=document.createElement('div');card.className='mic-card';var g=document.createElement('div');g.className='mic-grid';
    var cols=c1?(hsv?[0,1,3,4,2]:[0,1,3,4]):(hsv?[0,1,2]:[0,1]),cn={0:'A',1:'B',3:'C',4:'D'};
    if(hsv||c1) g.classList.add('mic-g3');if(c1) g.classList.add(hsv?'mic-g5':'mic-g4');
    g.innerHTML='<span></span>'+cols.map(function(i){return '<span class="mic-hd">'+(i===2?'Servo':'Motor '+cn[i])+'</span>'}).join('');
    MIC_TDIR.forEach(function(d){
      var lab=document.createElement('span');lab.className='mic-dir';
      lab.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate('+d[2]+' 10 10)" d="M10 3 17 14H3z"/></svg>';lab.appendChild(document.createTextNode(d[1]));g.appendChild(lab);
      cols.forEach(function(i){
        var sg=document.createElement('div');sg.className='mic-seg';sg.setAttribute('role','group');sg.setAttribute('aria-label',d[1]+' tilt, '+(i===2?'servo':'motor '+cn[i]));
        (i!==2?[[1,'Fwd','Forward'],[-1,'Rev','Reverse'],[0,'Off','Off']]:[[-1,'Left','Left'],[1,'Right','Right'],[0,'Off','Off']]).forEach(function(v){
          var b=document.createElement('button');b.type='button';b.setAttribute('data-v',String(v[0]));b.setAttribute('aria-label',v[2]);if(v[0]===0) b.className='off';
          if(i===2&&v[0]) b.innerHTML='<span class="mic-w"></span><span class="mic-a">'+(v[0]<0?'\u25c0':'\u25b6')+'</span>';
          if(i===2&&v[0]) b.firstChild.textContent=v[1]; else b.textContent=v[1];
          b.addEventListener('click',function(){C.mitilt=cleanMitilt(C.mitilt||C.mimap);C.mitilt[d[0]][i]=v[0];micTsChanged()});
          sg.appendChild(b)});
        sg.setAttribute('data-k',d[0]+i);
        // narrow screens on a C1: each choice keeps a small label (A, B, C, D, Servo) above it
        if(c1){var cell=document.createElement('div');cell.className='mic-cell';var cap=document.createElement('span');cap.className='mic-cap';cap.textContent=i===2?'Servo':cn[i];cell.appendChild(cap);cell.appendChild(sg);g.appendChild(cell)}
        else g.appendChild(sg)})});
    card.appendChild(g);o.appendChild(card);
    var row=document.createElement('div');row.className='mic-row mic-tsrow';
    var rs=document.createElement('button');rs.type='button';rs.className='btn';rs.textContent='Reset (Rover)';
    rs.addEventListener('click',function(){C.mitilt=cleanMitilt(null);micTsChanged();toast('Tilt setting is back to the official app\u2019s Rover setting.')});row.appendChild(rs);
    if(hsv){var rc=document.createElement('button');rc.type='button';rc.className='btn';rc.textContent='Reset (car + servo)';
      rc.addEventListener('click',function(){C.mitilt=cleanMitilt(MIMAPCAR);micTsChanged();toast('Car setting: tilt forward and back drives A and B, left and right turn the servo.')});row.appendChild(rc)}
    var dn=document.createElement('button');dn.type='button';dn.className='btn pri';dn.textContent='Done';dn.addEventListener('click',micTsClose);row.appendChild(dn);
    o.appendChild(row);
    var nt=document.createElement('p');nt.className='veh-note';nt.textContent='Only for Tilt drive. Joysticks keep their own Joystick settings.';o.appendChild(nt);
    MIC.ts=o;micTsPaint();
  }
  function micTsPaint(){
    if(!MIC.ts) return;var m=cleanMitilt(C.mitilt||C.mimap);
    [].forEach.call(MIC.ts.querySelectorAll('.mic-seg'),function(sg){var k=sg.getAttribute('data-k'),v=m[k.charAt(0)][+k.charAt(1)];
      [].forEach.call(sg.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-v')===v))})});
  }
  function micTsChanged(){save();feedback('tap');micTsPaint()}
  function micTsClose(){if(!MIC.ts) return false;MIC.ts.remove();MIC.ts=null;return true}
  window.mk6TiltSetOpen=function(){micTsOpen()};
  function micTiltClose(){
    if(!MIC.tilt) return false;clearInterval(MIC.tt);MIC.tt=0;micTsClose();
    var s=MIC.slot;if(s>=0) miMixSet('miTilt',s*PER,s*PER+1,0,0);
    MIC.tilt.remove();MIC.tilt=null;MIC.slot=-1;micPaintBtns();
    try{tiltNative()}catch(e){}
    if(NB&&NB.orient){try{NB.orient('auto')}catch(e){}}
    return true;
  }
  document.addEventListener('visibilitychange',function(){if(document.hidden) micTiltClose()});
  window.mk6MiClose=function(){return micTsClose()||micSetClose()||micTiltClose()};
  (function(){var st=document.createElement('style');st.textContent=
    '.mic-tb{display:none;align-items:center;gap:8px}html.mic-on.dash-l:not(.v2-dbopen) #dashBar > #micTbL:not([hidden]){display:inline-flex!important;margin:0 auto 0 8px}'+
    'html.mic-on.dash-l:not(.v2-dbopen) #dashBar > #dbRec{margin-right:0!important}'+
    'html:not(.dash-l) #micTbP:not([hidden]){display:inline-flex;margin:0 8px 0 auto}html.dash-l #micTbP{display:none!important}html:not(.dash-l) #micTbL{display:none!important}'+
    '.mic-ib{width:44px;height:44px;border-radius:50%;border:2px solid #3a414d;background:radial-gradient(circle at 50% 35%,#2a303b,#14181f);color:#e8e8ea;display:inline-flex;align-items:center;justify-content:center;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.5)}'+
    '.mic-ib .ic{width:22px;height:22px}.mic-ib[aria-pressed="true"]{border-color:#ffc400;color:#ffc400;box-shadow:0 0 10px rgba(255,196,0,.45)}'+
    '.mi-rot{position:absolute;right:10px;bottom:10px;width:38px;height:38px;border-radius:50%;border:2px solid #ffc400;background:#14181f;color:#ffc400;display:flex;align-items:center;justify-content:center;padding:0;z-index:5;box-shadow:0 0 8px rgba(255,196,0,.35)}'+
    '.mi-rot .ic{width:20px;height:20px}.padw:has(.mi-rot){position:relative}'+
    '.pad.mi-ax .mi-slot{position:absolute;border:1px solid rgba(255,196,0,.45);background:rgba(255,196,0,.10);border-radius:999px;pointer-events:none}'+
    '.pad.mi-y .parw.l,.pad.mi-y .parw.r,.pad.mi-x .parw.u,.pad.mi-x .parw.d{display:none}.pad.mi-y .mi-slot{left:43%;width:14%;top:16%;height:68%}.pad.mi-x .mi-slot{top:43%;height:14%;left:16%;width:68%}'+
    '.mic-pg{position:fixed;left:0;right:0;bottom:0;z-index:70;background:#0d1014 repeating-linear-gradient(45deg,#11151a 0 6px,#0d1014 6px 12px);overflow:auto;padding:10px 14px 14px;box-sizing:border-box;color:#e8e8ea}'+
    '.mic-h{display:flex;align-items:center;gap:10px;margin:0 0 6px}.mic-h b{color:#ffc400;text-transform:uppercase;letter-spacing:.06em;font-size:15px;border-left:4px solid #ffc400;padding-left:8px;white-space:nowrap}'+
    '.mic-h small{color:#8a93a0;font-size:12px;flex:1;min-width:0}.mic-x{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid #3a414d;background:#14181f;color:#e8e8ea;display:flex;align-items:center;justify-content:center;padding:0}.mic-x .ic{width:20px;height:20px}'+
    '.mic-card{border-radius:22px;padding:6px 12px 8px;border:3px solid #9aa3b0;background:linear-gradient(180deg,#1d222b,#12151b)}'+
    '.veh-new{display:inline-block;background:#ffc400;color:#111;font:700 9px/1 system-ui,sans-serif;padding:2px 4px;border-radius:6px;letter-spacing:.04em;margin-left:6px;vertical-align:middle;font-style:normal}'+
    '.veh-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:6px}.veh-card{border:1px solid #3a414d;border-radius:14px;padding:10px 8px;background:#0f1217;text-align:left;color:#d5d9df;min-width:0;font:inherit}'+
    '.veh-card b{display:block;font-size:14px;margin:6px 0 3px}.veh-card small{display:block;color:#8a93a0;font-size:11.5px;line-height:1.3}.veh-card.on{border-color:#ffc400;background:rgba(255,196,0,.1)}.veh-card.on b{color:#ffc400}.veh-card svg{width:34px;height:34px;display:block}'+
    '.veh-row{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}.veh-rl{width:44px;font-size:13px;font-weight:700;color:#d5d9df}.veh-row .ws-chb{flex:1;min-width:0;display:flex;align-items:center;gap:8px;justify-content:flex-start;padding:8px 10px}.veh-row .bdw-chip{position:static}'+
    '.veh-grid{margin-top:10px}.veh-note{margin:8px 0 0;color:#8a93a0;font-size:12px}'+
    /* build 326 (approved sketch sketch/mi-326): Tilt setting hub row; Custom with four outputs (C1); C1 channel list */
    '.mic-hr{display:flex;align-items:center;gap:8px;margin:0 0 10px;flex-wrap:wrap}.mic-hr>span{color:#8a93a0;font-size:12px;font-weight:600;margin-right:2px}'+
    '.mic-hr .btn{min-height:36px;padding:0 14px;border-radius:999px;font-weight:700}.mic-hr .btn[aria-pressed=true]{background:#ffc400;color:#111;border-color:#ffc400}'+
    '@media (max-width:560px){.mic-hr>span{flex-basis:100%}.mic-hr .btn{padding:0 12px}}'+
    '.veh-row.veh-o4{display:grid;grid-template-columns:auto 1fr 1fr;gap:8px}.veh-row.veh-o4 .ws-chb:nth-of-type(3){grid-column:2}'+
    '.veh-grid.veh-g4{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:4px 10px}.veh-g4 .mic-dir{grid-column:1/-1;margin-top:6px}'+
    '.veh-g4 .mic-cell{display:flex;flex-direction:column;gap:2px;min-width:0}.veh-g4 .mic-cap{display:block;font-size:11px;color:#8a93a0;font-weight:600;padding-left:4px}.veh-g4 .mic-seg button{padding:7px 0}'+
    '#chPop .chp-h.chp-mi .btn{white-space:nowrap;font-size:13px;padding-left:6px;padding-right:6px}'+
    '.mic-grid{display:grid;grid-template-columns:auto 1fr 1fr;gap:5px 10px;align-items:center}.mic-grid.mic-g3{grid-template-columns:auto 1fr 1fr 1fr}.mic-hd{color:#8a93a0;font-size:12px;font-weight:600;text-align:center}'+
    '.mic-dir{display:flex;align-items:center;gap:6px;font-weight:600;font-size:14px;white-space:nowrap}.mic-dir svg{width:18px;height:18px;fill:#ffd84a}'+
    '.mic-seg{display:flex;border:1px solid #3a414d;border-radius:12px;overflow:hidden;background:#0f1217;min-width:0}'+
    '.mic-seg button{flex:1;min-width:0;border:0;background:none;color:#aab2bf;padding:5px 2px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '.mic-seg button+button{border-left:1px solid #3a414d}.mic-seg button[aria-pressed="true"]{background:#ffc400;color:#111;font-weight:700}.mic-seg button.off[aria-pressed="true"]{background:#5b6474;color:#fff}'+
    '.mic-row{display:flex;gap:10px;margin-top:8px}.mic-row .btn{flex:1;min-height:40px}'+
    '.mic-tilt{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap}.mic-side{display:flex;flex-direction:column;gap:8px;min-width:120px}'+
    '.mic-val{border-radius:14px;background:#12151b;border:1px solid #2b303a;padding:8px 10px;text-align:center}.mic-val i{display:block;font-style:normal;color:#8a93a0;font-size:11px;font-weight:600}'+
    '.mic-val b{display:block;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}.mic-val b.y{color:#ffd84a}.mic-none{flex-basis:100%;text-align:center;color:#ff8a87;margin:0}'+
    'html #dashBar .mic-tb{flex:none!important;gap:8px}html #dashBar .mic-ib,html .wr-head .mic-ib{flex:0 0 44px!important;width:44px!important;height:44px!important;min-width:44px!important;max-width:44px!important;padding:0!important;border-radius:50%!important;margin:0!important}'+
    '.mic-row .btn.pri{background:linear-gradient(180deg,#ffd54a,#f2b600)!important;color:#141414!important;border:0!important;font-weight:800}'+
    '.dtpl-in .btn[hidden]{display:none}'+
    /* build 324: Tilt setting (gear beside the X; upright, one row of choices under each tilt; servo arrows on narrow screens) */
    '.mic-gear{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid #3a414d;background:#14181f;color:#e8e8ea;display:flex;align-items:center;justify-content:center;padding:0;margin-left:auto}.mic-gear .ic{width:20px;height:20px}.mic-h .mic-gear + .mic-x{margin-left:8px}.mic-a{display:none}'+
    '@media (max-width:560px){#micTs .mic-grid.mic-g3{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 6px}#micTs .mic-grid>span:first-child{display:none}'+
    '#micTs .mic-dir{grid-column:1/-1;margin-top:6px}#micTs .mic-seg button{padding:7px 0;font-size:12px}#micTs .mic-h small{display:none}#micTs .mic-h .mic-x{margin-left:auto}'+
    '#micTs .mic-w{display:none}#micTs .mic-a{display:inline}#micTs .mic-row{flex-wrap:wrap}#micTs .mic-row .btn.pri{flex-basis:100%}'+
    '#micTs .mic-grid.mic-g4,#micTs .mic-grid.mic-g5{grid-template-columns:repeat(3,minmax(0,1fr))}#micTs .mic-g4 .mic-hd,#micTs .mic-g5 .mic-hd{display:none}#micTs .mic-cell{display:flex;flex-direction:column;gap:2px;min-width:0}#micTs .mic-cap{display:block;font-size:11px;color:#8a93a0;font-weight:600;padding-left:4px}}'+
    /* build 325: a C1 has four motors (and the servo) side by side on wide screens */
    '@media (min-width:561px){#micTs .mic-grid.mic-g4{grid-template-columns:auto repeat(4,minmax(0,1fr))}#micTs .mic-grid.mic-g5{grid-template-columns:auto repeat(5,minmax(0,1fr))}}.mic-cap{display:none}.mic-cell{min-width:0}'+
    /* build 323 (Azim: line the icons up): upright, the Board lock beside Tilt drive is the same 44 px round button on one centre line */
    'html:not(.dash-l) .wr-head #micTbP:not([hidden]) ~ #bdLock{flex:0 0 44px;width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;max-height:44px!important;padding:0!important;border-radius:50%!important;border:2px solid #3a414d!important;background:radial-gradient(circle at 50% 35%,#2a303b,#14181f)!important;box-shadow:0 2px 6px rgba(0,0,0,.5)!important;display:inline-flex;align-items:center;justify-content:center;font-size:22px;margin:0!important;align-self:center}'+
    'html:not(.dash-l) .wr-head #micTbP:not([hidden]) ~ #bdLock svg{width:22px;height:22px}html:not(.dash-l) .wr-head #micTbP:not([hidden]){align-self:center;margin-right:0}';
    document.head.appendChild(st)})();

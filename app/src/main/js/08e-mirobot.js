  // ---- Build 309: Xiaomi Mi Robot Builder (hub type 30): Settings › Hubs box, the drive reading test, Hub wiring note ----
  // The robot drives from two bytes, X and Y. The open notes disagree on what they mean: throttle + turn (GitMarkLab,
  // checked on a real balancing robot) or left wheel + right wheel (mi-robot-web-controller, ZiBrick). The app sends either
  // (C.mird per hub slot) and a one-second test shows which one this robot follows.
  var MI={k:'',ask:{},testAt:{},port:{},res:{},ran:{},rxOpen:false};
  // build 310 (Azim, Dec 20: "Ia tidak mengimbang sendiri, port mengawal motor masing-masing. Buat ujian untuk hub C & D"):
  // a port test that turns one motor a quarter turn. A and B are motor 1 and 2 (checked in the open notes); C and D try 3 and 4 (a guess).
  var MI_PORTS=[[1,'A'],[2,'B'],[3,'C'],[4,'D']];
  // build 313: how a port test moves its motor (MiHub: 1 drive message, 2 program, 3 turn by angle)
  var MI_PW=[[0,'A, B by drive \u00b7 C, D by program'],[1,'Program for every port'],[2,'Turn by angle (builds 310 to 312)']];
  function miWay(s){return C.mipw&&C.mipw[s]||0}
  function miKind(s,id){var w=miWay(s);return w===2?3:w===1||id>2?2:1}
  function miSetPw(s,v){if(!Array.isArray(C.mipw)) C.mipw=[0,0,0];C.mipw[s]=v===1||v===2?v:0;save();if(S.connected) sendHallCfg();MI.k=''}
  function miPortTest(s,id,dir){
    var h=activeSlots().indexOf(s);
    if(!S.connected){toast('Connect the hub first.');return}
    if(dir&&S.estop){toast('Release E-Stop first.');return}
    var ok=false;try{ok=!!(NB&&NB.hubMotorTest&&NB.hubMotorTest(h,id,dir))}catch(_){ok=false}
    if(!dir){MI.k='';toast('Port test stopped.',2000);return}
    if(!ok){toast('Let go of every control and wait for the last test to end, then try again.',4000);return}
    if(!MI.ran[s]) MI.ran[s]={};MI.ran[s][id]=Date.now();MI.k='';feedback('ok');
    var k=miKind(s,id);
    toast(k===1?'Port '+L[id-1]+': the drive message, at half speed for 1.5 seconds.':k===2?'Port '+L[id-1]+': a short program runs motor '+id+' for 2 seconds.':'Port '+L[id-1]+': motor '+id+' turns one whole turn at 50% in about 1 second.',3000);
  }
  function miPortRes(s){var r=MI.res[s]||{};return MI_PORTS.map(function(q){var v=r[q[0]];return q[1]+' '+(v==='y'?'\u2713':v==='o'?'other':v==='n'?'\u2717':'\u2013')}).join('   ')}
  var MI_RD=[[0,'Throttle + turn'],[1,'Left wheel + right wheel']];
  // build 311: how the app writes to the hub. Build 310 wrote without response and Azim's hub did nothing;
  // the projects that drove a real robot write with response.
  // build 313: without response by default again, as in build 309
  var MI_WM=[[1,'Without response'],[0,'With response']];
  // build 312: the motors take commands only after they are armed (mode 1), as GitMarkLab's web tool does on connect
  // build 313: Off by default again, as in build 309
  var MI_ARM=[[0,'Off'],[1,'On when connected']];
  function miSetArm(s,v){if(!Array.isArray(C.miarm)) C.miarm=[0,0,0];C.miarm[s]=v===1?1:0;save();if(S.connected) sendHallCfg();MI.k=''}
  function miRaw(s,txt){var h=activeSlots().indexOf(s),ok=false;if(!S.connected){toast('Connect the hub first.');return}
    if(S.estop){toast('Release E-Stop first.');return}
    try{ok=!!(NB&&NB.hubSendRaw&&NB.hubSendRaw(h,String(txt||'')))}catch(_){ok=false}
    toast(ok?'Sent. Its reply shows in Messages.':'Not sent: type the bytes after 55 as hex, for example 02 05 01 01. Two kinds the app never sends.',4500);MI.k=''}
  function miSetWm(s,v){if(!Array.isArray(C.miwm)) C.miwm=[1,1,1];C.miwm[s]=v===0?0:1;save();if(S.connected) sendHallCfg();MI.k=''}
  // build 314: Rover (no balancing; the app sets the hub's balancing gains to 0 when it connects, as the projects that
  // drive a Rover do, and sends left wheel + right wheel) or a robot that balances on two wheels
  var MI_RV=[[1,'Rover (no balancing)'],[0,'Balancing robot']];
  function miRover(s){return !(C.mirv&&C.mirv[s]===0)}
  function miSetRv(s,v){if(!Array.isArray(C.mirv)) C.mirv=[1,1,1];C.mirv[s]=v===0?0:1;save();if(S.connected) sendHallCfg();MI.k=''}
  function miSlots(){return activeSlots().filter(function(s){return isMi(s)})}
  function miSetRd(s,v){if(!Array.isArray(C.mird)) C.mird=[0,0,0];C.mird[s]=v===1?1:0;save();if(S.connected) sendHallCfg();MI.k=''}
  function miTest(s){
    var h=activeSlots().indexOf(s);
    if(!S.connected){toast('Connect the hub first.');return}
    if(S.estop){toast('Release E-Stop first.');return}
    var ok=false;try{ok=!!(NB&&NB.hubTest&&NB.hubTest(h))}catch(_){ok=false}
    if(!ok){toast('Let go of every control, then try the test again.',4000);return}
    MI.testAt[s]=Date.now();MI.ask[s]=true;MI.k='';feedback('ok');
    toast('Test: X forward for 1 second. Watch the wheels.',2500);
  }
  function miBoxPaint(){
    var bx=$('#miBox');if(!bx) return;var sl=miSlots();
    bx.hidden=!sl.length;if(!sl.length){if(bx.innerHTML) bx.innerHTML='';MI.k='';return}
    var live=sl.map(function(s){var d=lgInf(activeSlots().indexOf(s));return d&&d.mi?[d.bat,d.mv,d.chg,d.beat,d.test,(d.xy||[]).join('/'),(d.pt||[]).join('/'),(d.rx||[]).join('|'),(d.wr||[]).join('/')].join(':'):'-'}).join('|');
    var key=[sl.join(),S.connected,live,(C.mird||[]).join(','),(C.miwm||[]).join(','),(C.miarm||[]).join(','),(C.mipw||[]).join(','),(C.mirv||[]).join(','),JSON.stringify(MI.ask),JSON.stringify(MI.port),JSON.stringify(MI.res),JSON.stringify(MI.ran),(C.hubNames||[]).join('/')].join('#');
    if(MI.k===key||bx.contains(document.activeElement)&&/^(SELECT|INPUT)$/.test(document.activeElement.tagName)) return;MI.k=key;
    bx.innerHTML='<p class="hst-h">Mi Robot Builder</p>';
    sl.forEach(function(s){var h=activeSlots().indexOf(s),d=lgInf(h),ok=!!(S.connected&&d&&d.mi),rd=C.mird&&C.mird[s]===1?1:0;
      var card=document.createElement('div');card.className='lg-hub mi-hub';
      var top=document.createElement('div');top.className='lg-top';
      var nm=document.createElement('b');nm.textContent='Hub '+(s+1)+' \u00b7 Mi Robot Builder';top.appendChild(nm);
      var st=document.createElement('span');st.className='lg-st';
      st.textContent=!S.connected?'Not connected':!ok?'Waiting for the hub\u2026':(d.bat>=0?'\ud83d\udd0b '+d.bat+'%  \u00b7  '+(d.mv/1000).toFixed(2)+' V':'Battery: waiting');
      if(ok&&lgLowAt(d.bat)) st.classList.add('low');top.appendChild(st);card.appendChild(top);
      if(ok&&d.chg===1){var cw=document.createElement('p');cw.className='mi-warn';cw.textContent='Charger plugged in: the robot locks its motors until you unplug it.';card.appendChild(cw)}
      var rv=miRover(s);
      card.appendChild(lgSel('Robot type',MI_RV,rv?1:0,function(v){miSetRv(s,+v);toast(+v===1?'Rover: balancing off when connected, A left wheel, B right wheel.':'Balancing robot: switch the hub off and on to bring its balancing back.',4500)}));
      if(rv){var rn=document.createElement('p');rn.className='mi-rv';rn.textContent='Balancing is switched off when the hub connects (not saved in the hub). Port A = left wheel, B = right wheel.';card.appendChild(rn)}
      card.appendChild(lgSel('Arm motors',MI_ARM,C.miarm&&C.miarm[s]===1?1:0,function(v){miSetArm(s,+v);toast(+v===0?'Motors not armed, as in build 309.':'Motors armed when connected. In build 312 this stopped the joystick.',3500)}));
      card.appendChild(lgSel('Write mode',MI_WM,C.miwm&&C.miwm[s]===0?0:1,function(v){miSetWm(s,+v);toast(+v===1?'Write mode: without response.':'Write mode: with response.',3000)}));
      if(ok&&Array.isArray(d.wr)){var wr=document.createElement('p');wr.className='mi-wr';wr.textContent='Writes: '+d.wr[0]+' accepted \u00b7 '+d.wr[1]+' refused';if(d.wr[1]>0) wr.classList.add('bad');card.appendChild(wr)}
      if(!rv) card.appendChild(lgSel('Drive reading',MI_RD,rd,function(v){miSetRd(s,+v);MI.ask[s]=false;toast(+v===1?'Drive reading: left wheel + right wheel.':'Drive reading: throttle + turn.',3000)}));
      // the test, and after it the two answers
      var tr=document.createElement('div');tr.className='mi-test';
      var tb=document.createElement('button');tb.type='button';tb.className='btn';tb.textContent=ok&&d.test===1?'Testing\u2026':'Test drive reading';tb.disabled=!ok||d.test===1;
      tb.addEventListener('click',function(){miTest(s)});tr.appendChild(tb);
      if(ok){var xy=document.createElement('small');xy.className='mi-xy';xy.textContent='Sending X '+((d.xy||[])[0]||128)+' \u00b7 Y '+((d.xy||[])[1]||128);tr.appendChild(xy)}
      if(!rv) card.appendChild(tr);
      if(!rv&&MI.ask[s]){var q=document.createElement('div');q.className='mi-ask';
        var qp=document.createElement('p');qp.textContent='What did the robot do?';q.appendChild(qp);
        [[0,'Rolled forward on both wheels'],[1,'Only wheel A turned']].forEach(function(o){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=o[1];
          b.addEventListener('click',function(){MI.ask[s]=false;miSetRd(s,o[0]);toast(o[0]===1?'Drive reading set: left wheel + right wheel.':'Drive reading set: throttle + turn.',3500)});q.appendChild(b)});
        var nb=document.createElement('button');nb.type='button';nb.className='btn';nb.textContent='Nothing moved';
        nb.addEventListener('click',function(){MI.ask[s]=false;MI.k='';toast('Check that motors are on A and B, the charger is unplugged and the robot is switched on, then test again.',6000)});q.appendChild(nb);
        card.appendChild(q)}
      miPortBox(card,s,d,ok);
      bx.appendChild(card)});
    // build 315: the drive reading note only for a balancing robot (a Rover has no drive reading test)
    var n0=document.createElement('p');n0.className='note';n0.textContent='Rover: plug motors into A and B only. Azim found that motors on C and D make the joystick stop answering.';
    if(sl.some(function(s){return miRover(s)})) bx.appendChild(n0);
    var n1=document.createElement('p');n1.className='note';
    n1.textContent='Plug the left wheel into A and the right wheel into B. Test drive reading sends X forward for 1 second with Y in the middle: give the robot space in front of it. If it rolls forward, keep Throttle + turn. If only wheel A turns, pick Left wheel + right wheel. A stick mixed to A and B drives the same way in both.';
    var n3=document.createElement('p');n3.className='note';n3.textContent='Port test moves A or B with the drive message, the way the joystick moved them in build 309. C and D get a short program for motor 3 or 4, the way the official app moves a motor: that is a guess, so tell Claude what moved and send a picture of the Messages list.';
    if(sl.some(function(s){return !miRover(s)})) bx.appendChild(n1);bx.appendChild(n3);
    var n2=document.createElement('p');n2.className='note';n2.textContent='The app never sends the two messages that can start the motors by themselves or erase the robot\u2019s balance calibration.';bx.appendChild(n2);
  }
  // build 310: Port test: pick a port, turn its motor a quarter turn, see what the hub answered
  function miPortBox(card,s,d,ok){
    var pt=ok&&Array.isArray(d.pt)?d.pt:[0,0,-1],cur=MI.port[s]||3,run=ok&&pt[1]>0;
    var w=document.createElement('div');w.className='mi-port';
    var hd=document.createElement('p');hd.className='mi-ph';hd.textContent='Port test';w.appendChild(hd);
    w.appendChild(lgSel('Port test way',MI_PW,miWay(s),function(v){miSetPw(s,+v);toast(+v===1?'Port test: a short program for every port.':+v===2?'Port test: turn by angle, as in builds 310 to 312.':'Port test: A and B by drive message, C and D by program.',3500)}));
    var chips=document.createElement('div');chips.className='mi-chips';chips.setAttribute('role','radiogroup');chips.setAttribute('aria-label','Port to test');
    MI_PORTS.forEach(function(q){var b=document.createElement('button');b.type='button';b.className='btn mi-chip'+(q[0]===cur?' sel':'');b.setAttribute('role','radio');b.setAttribute('aria-checked',q[0]===cur?'true':'false');
      b.textContent=q[1]+(q[0]>2?'?':'');b.title='Port '+q[1]+' = motor '+q[0]+(q[0]>2?' (a guess)':'');
      b.addEventListener('click',function(){MI.port[s]=q[0];MI.k=''});chips.appendChild(b)});
    w.appendChild(chips);
    var row=document.createElement('div');row.className='mi-prow';
    [[1,'Turn forward'],[-1,'Turn back'],[0,'Stop']].forEach(function(o){var b=document.createElement('button');b.type='button';b.className='btn'+(o[0]===0?' mi-stop':'');b.textContent=o[1];
      b.disabled=!ok||(o[0]!==0&&run);b.addEventListener('click',function(){miPortTest(s,cur,o[0])});row.appendChild(b)});
    w.appendChild(row);
    var st=document.createElement('p');st.className='mi-pst';var id=pt[0],tried=MI.ran[s]&&MI.ran[s][cur];
    var pk=+pt[3]||miKind(s,id||cur),ck=miKind(s,cur);
    st.textContent=!ok?'Connect the hub to test a port.':pt[1]===1?(pk===2?'Port '+L[id-1]+': sending the program\u2026':'Port '+L[id-1]+': switching the hub to single-motor mode\u2026'):
      pt[1]===2?(pk===1?'Port '+L[id-1]+': drive message X '+((d.xy||[])[0]||128)+' \u00b7 Y '+((d.xy||[])[1]||128)+'\u2026':pk===2?'Port '+L[id-1]+': the hub runs the program for motor '+id+'\u2026':'Port '+L[id-1]+': motor '+id+' sent one turn at 50%\u2026'):
      !tried?(ck===1?'Port '+L[cur-1]+' sends the drive message, as the joystick does.':ck===2?'Port '+L[cur-1]+' sends a short program for motor '+cur+(cur>2?', a guess: nobody has published C and D yet.':'.'):'Port '+L[cur-1]+' sends motor '+cur+(cur>2?', a guess: nobody has published C and D yet.':'.')):
      id===cur&&pt[2]===cur?'The hub says motor '+cur+' finished.':pk===3?'No \u201cfinished\u201d answer from the hub for motor '+cur+'.':'Did port '+L[cur-1]+' turn? Tap what you saw.';
    w.appendChild(st);
    // after a test of this port: what did you see?
    if(ok&&tried&&!run){var q=document.createElement('div');q.className='mi-pans';
      [['y','Port '+L[cur-1]+' turned'],['o','Another port turned'],['n','Nothing moved']].forEach(function(a){var b=document.createElement('button');b.type='button';b.className='btn'+((MI.res[s]||{})[cur]===a[0]?' sel':'');b.textContent=a[1];
        b.addEventListener('click',function(){if(!MI.res[s]) MI.res[s]={};MI.res[s][cur]=a[0];MI.k=''});q.appendChild(b)});
      w.appendChild(q)}
    var rs=document.createElement('p');rs.className='mi-pres';rs.textContent='Results: '+miPortRes(s);w.appendChild(rs);
    // what the hub sent back (newest last), to send to Claude when a port does something
    var rx=ok&&Array.isArray(d.rx)?d.rx:[],dt=document.createElement('details');dt.className='mi-rx';dt.open=!!MI.rxOpen;
    dt.innerHTML='<summary></summary><pre></pre>';dt.querySelector('summary').textContent='Messages: > sent, < from the hub ('+rx.length+')';dt.querySelector('pre').textContent=rx.length?rx.join('\n'):'Nothing yet.';
    dt.addEventListener('toggle',function(){MI.rxOpen=dt.open});w.appendChild(dt);
    // build 312: send your own message (hex after 55), for trying what Claude suggests without a new build
    var rw=document.createElement('details');rw.className='mi-rx mi-raw';rw.open=!!MI.rawOpen;rw.innerHTML='<summary>Send a message (advanced)</summary><div class="mi-rawr"><input class="txt" type="text" inputmode="text" autocomplete="off" spellcheck="false" aria-label="Message bytes after 55, in hex"><button type="button" class="btn">Send</button></div>';
    var ri=rw.querySelector('input');ri.value=MI.rawTxt||'';ri.placeholder='02 05 01 01';ri.addEventListener('input',function(){MI.rawTxt=ri.value});
    rw.querySelector('button').disabled=!ok;rw.querySelector('button').addEventListener('click',function(){miRaw(s,ri.value)});
    rw.addEventListener('toggle',function(){MI.rawOpen=rw.open});w.appendChild(rw);
    card.appendChild(w)}
  setInterval(function(){if(!document.hidden&&V2.v==='h-hubs') miBoxPaint()},300);
  // the robot says its charger is plugged in: its motors are locked
  (function(){var o=window.onHubEvent;window.onHubEvent=function(h,kind,port){
    if(kind==='charger'){var s=activeSlots()[h];feedback('warn');toast('Hub '+(s==null?'':s+1)+' \u00b7 Mi robot: charger plugged in, so its motors are locked. Unplug it to drive.',6000);MI.k='';return}
    if(o) return o(h,kind,port)}})();
  // Hub wiring has no picture of the Mi controller yet: a note instead of a Mould King hub with the wrong ports
  (function(){var t0=WIRE.tick;WIRE.tick=function(){t0();try{miWire()}catch(_){}}})();
  function miWire(){var host=$('#wrHost'),all=!!store.prefs.wrall&&activeSlots().length>1,mi=!all&&isMi(WR.slot);
    var n=$('#wrMiNote');
    if(mi){if(host) host.hidden=true;if(!n&&host&&host.parentNode){n=document.createElement('div');n.id='wrMiNote';n.className='lg-hub mi-wire';host.parentNode.insertBefore(n,host)}
      if(n){n.hidden=false;var k='mi'+WR.slot;if(n._k!==k){n._k=k;n.innerHTML='<b></b><p></p>';n.querySelector('b').textContent='Hub '+(WR.slot+1)+' \u00b7 Mi Robot Builder';
        n.querySelector('p').textContent='Hub wiring has no picture of the Mi controller yet. Port A is the left wheel and port B the right wheel. Set the drive reading in Settings, Hubs.'}}}
    else if(n) n.hidden=true;
    // All hubs: a Mi hub's picture gives way to the same note
    if(all) [].forEach.call(document.querySelectorAll('#wrAll .wr-sub'),function(d,ix){var s=activeSlots()[ix];if(s==null||!isMi(s)||d._mi) return;d._mi=1;var pic=d.children[1];if(pic) pic.hidden=true;
      var p=document.createElement('p');p.className='note';p.textContent='No picture of the Mi controller yet. A = left wheel, B = right wheel.';d.appendChild(p)});
  }
  (function(){var st=document.createElement('style');st.id='mi309css';st.textContent=
    '.mi-warn{margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(226,75,74,.12);color:#ff8a87;font-size:12.5px}'+
    '.mi-test{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:8px 0 2px}.mi-test .btn{flex:none}'+
    '.mi-xy{font:600 11.5px var(--f-mono,monospace);color:var(--muted)}'+
    '.mi-ask{margin:8px 0 2px;padding:8px 10px;border:1px dashed var(--line);border-radius:10px}.mi-ask p{margin:0 0 6px;font-size:13px;font-weight:600}'+
    '.mi-ask .btn{display:block;width:100%;margin:6px 0 0;white-space:normal;text-align:left}'+
    '.mi-port{margin:10px 0 2px;padding-top:8px;border-top:1px solid var(--line)}.mi-ph{margin:0 0 6px;font-size:13px;font-weight:700}'+
    '.mi-chips{display:flex;gap:6px;flex-wrap:wrap}.mi-chip{flex:1 1 0;min-width:44px;padding:6px 0!important;font-weight:700}.mi-chip.sel,.mi-pans .btn.sel{border-color:#ffd84a!important;color:#ffd84a}'+
    '.mi-prow{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.mi-prow .btn{flex:1 1 auto;min-width:0;white-space:normal}.mi-stop{border-color:rgba(226,75,74,.6)!important;color:#ff8a87}'+
    '.mi-pst{margin:8px 0 0;font-size:12.5px;color:var(--muted);overflow-wrap:anywhere}.mi-pres{margin:6px 0 0;font:600 12px var(--f-mono,monospace);color:var(--muted)}'+
    '.mi-pans{display:flex;flex-direction:column;gap:6px;margin:8px 0 0}.mi-pans .btn{white-space:normal;text-align:left}'+
    '.mi-rx{margin:8px 0 0;font-size:12.5px}.mi-rx summary{cursor:pointer;color:var(--muted)}.mi-rx pre{margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font:11px var(--f-mono,monospace);color:var(--muted)}'+
    '.mi-rawr{display:flex;gap:6px;margin:6px 0 0}.mi-rawr input{flex:1 1 auto;min-width:0;font:12px var(--f-mono,monospace)}.mi-rawr .btn{flex:none}'+
    '.mi-rv{margin:2px 0 6px;font-size:12.5px;color:var(--muted)}'+
    '.mi-wr{margin:4px 0 2px;font:600 11.5px var(--f-mono,monospace);color:var(--muted)}.mi-wr.bad{color:#ff8a87}'+
    '.mi-wire{margin:8px 0}.mi-wire p{margin:6px 0 0;font-size:13px;color:var(--muted)}';
    document.head.appendChild(st)})();

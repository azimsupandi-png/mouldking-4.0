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
  // build 320: a pick in the Mi box shows its result at once (Azim: the Balancing robot box came only after a tap
  // elsewhere, because the box is not redrawn while one of its lists still has focus)
  function miRepaintNow(){var a=document.activeElement,bx=$('#miBox');if(a&&bx&&bx.contains(a)&&a.tagName==='SELECT') a.blur();miBoxPaint()}
  function miSetRv(s,v){if(!Array.isArray(C.mirv)) C.mirv=[1,1,1];C.mirv[s]=v===0?0:1;save();if(S.connected) sendHallCfg();MI.k='';miRepaintNow()}
  function miSlots(){return activeSlots().filter(function(s){return isMi(s)})}
  function miSetRd(s,v){if(!Array.isArray(C.mird)) C.mird=[0,0,0];C.mird[s]=v===1?1:0;save();if(S.connected) sendHallCfg();MI.k='';miRepaintNow()}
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
    var key=[sl.join(),S.connected,live,(C.mird||[]).join(','),(C.miwm||[]).join(','),(C.miarm||[]).join(','),(C.mipw||[]).join(','),(C.mirv||[]).join(','),JSON.stringify(C.misv||[]),JSON.stringify(MI.ask),JSON.stringify(MI.port),JSON.stringify(MI.res),JSON.stringify(MI.ran),(C.hubNames||[]).join('/'),(C.mivol||[]).join(',')].join('#');
    if(MI.vdrag) return; // build 330: not while the volume is dragged
    if(MI.k===key||bx.contains(document.activeElement)&&/^(SELECT|INPUT)$/.test(document.activeElement.tagName)) return;MI.k=key;
    bx.innerHTML='<p class="hst-h">Mi Robot Builder</p>';
    sl.forEach(function(s){var h=activeSlots().indexOf(s),d=lgInf(h),ok=!!(S.connected&&d&&d.mi),rd=C.mird&&C.mird[s]===1?1:0;
      var card=document.createElement('div');card.className='lg-hub mi-hub';
      var top=document.createElement('div');top.className='lg-top';
      var nm=document.createElement('b');nm.textContent='Hub '+(s+1)+' \u00b7 '+(isC1(s)?'Mi Builder C1':'Mi Robot Builder');top.appendChild(nm);
      var st=document.createElement('span');st.className='lg-st';
      st.textContent=!S.connected?'Not connected':!ok?'Waiting for the hub\u2026':(d.bat>=0?'\ud83d\udd0b '+d.bat+'%  \u00b7  '+(d.mv/1000).toFixed(2)+' V':'Battery: waiting');
      if(ok&&lgLowAt(d.bat)) st.classList.add('low');top.appendChild(st);card.appendChild(top);
      miVolBox(card,s,ok); // build 330: Speaker volume, as sketched
      if(ok&&d.chg===1){var cw=document.createElement('p');cw.className='mi-warn';cw.textContent='Charger plugged in: the robot locks its motors until you unplug it.';card.appendChild(cw)}
      var rv=miRover(s),c1=isC1(s);
      // build 324: the C1 does not balance and drives each output on its own: no Robot type, drive reading or test
      if(c1){var cn=document.createElement('p');cn.className='mi-rv';cn.textContent='Motors on A, B, C and D, each driven on its own. A servo on any port is driven by channel SV.';card.appendChild(cn);miServoBox(card,s,d,ok);bx.appendChild(card);return}
      card.appendChild(lgSel('Robot type',MI_RV,rv?1:0,function(v){miSetRv(s,+v);toast(+v===1?'Rover: balancing off when connected, A left wheel, B right wheel.':'Balancing robot: switch the hub off and on to bring its balancing back.',4500)}));
      // build 319: how to use a balancing robot (hub 01 standing on two wheels), as sketched
      if(!rv){var bh=document.createElement('div');bh.className='mi-bal';bh.innerHTML='<b>Balancing robot</b> <span></span><ol><li></li><li></li><li></li><li></li></ol>';
        bh.querySelector('span').textContent='(hub 01 built on two wheels, as in the official app)';
        ['Left wheel on A, right wheel on B. Unplug the charger.','Connect. The app leaves the hub\u2019s own balancing on.',
         'Stand the robot up, leave space in front of it and press Test drive reading. If it rolls forward, keep Throttle + turn; if only wheel A turns, pick Left wheel + right wheel.',
         'Joystick: Throttle + turn \u2192 Vehicle Car, Drive A, Steer B. Left wheel + right wheel \u2192 Vehicle Tank.'].forEach(function(t,k){bh.querySelectorAll('li')[k].textContent=t});
        card.appendChild(bh)}
      if(rv){var rn=document.createElement('p');rn.className='mi-rv';rn.textContent='Balancing is switched off when the hub connects (not saved in the hub). Port A = left wheel, B = right wheel.';card.appendChild(rn)}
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
      miServoBox(card,s,d,ok);
      bx.appendChild(card)});
    // build 315: the drive reading note only for a balancing robot (a Rover has no drive reading test)
    var n0=document.createElement('p');n0.className='note';n0.textContent='Rover: motors on A and B, one servo on C or D.';
    if(sl.some(function(s){return miRover(s)&&!isC1(s)})) bx.appendChild(n0);
    // build 319: the old drive reading and Port test notes left (the Balancing robot box says how)
    var n2=document.createElement('p');n2.className='note';n2.textContent='The app never sends the two messages that can start the motors by themselves or erase the robot\u2019s balance calibration.';bx.appendChild(n2);
  }
  // build 317: the servo on port C or D (one), as the official app's Steering setting: its number, its turn range, back to
  // the middle when let go, and a test. Channel C of this hub moves it (Stick setting, or any control on channel C).
  function miSvSet(s,f){if(!Array.isArray(C.misv)) C.misv=HSLOTS.map(function(){return cleanMisv(null)});var v=cleanMisv(C.misv[s]);f(v);C.misv[s]=cleanMisv(v);save();if(S.connected) sendHallCfg();MI.k='';if(typeof syncBoard==='function') syncBoard()}
  function miSvTest(s,w){var v=miSv(s),h=activeSlots().indexOf(s);if(!S.connected){toast('Connect the hub first.');return}
    if(S.estop){toast('Release E-Stop first.');return}if(v.n<0){toast('Set the servo number first.');return}
    var a=w<0?v.lo:w>0?v.hi:Math.round((v.lo+v.hi)/2),x=function(n){return ('0'+(n&255).toString(16)).slice(-2)};
    var t='02 02 00 80 00 80 00 00 '+(isC1(s)?'80 80':'00 00')+' 01 '+x(v.n)+' 01 '+x(a>>8)+' '+x(a)+' 00',ok=false;
    try{ok=!!(NB&&NB.hubSendRaw&&NB.hubSendRaw(h,t))}catch(_){ok=false}
    toast(ok?'Servo '+miSvName(v.n)+' to '+a+'. After 3 seconds the sticks take it over again.':'Not sent.',3500);MI.k=''}
  function miServoBox(card,s,d,ok){
    var v=miSv(s),seen=ok&&Array.isArray(d.sv)?d.sv[2]:-1,w=document.createElement('div');w.className='mi-sv';
    var hd=document.createElement('p');hd.className='mi-ph';hd.textContent=isC1(s)?'Servo (channel SV)':'Servo (port C or D)';w.appendChild(hd);
    var f=document.createElement('div');f.className='mi-svf'+(v.n<0?' off':'');
    var dot=document.createElement('i');f.appendChild(dot);
    var nb=document.createElement('b');nb.textContent=v.n<0?'No servo':'Steering motor '+miSvName(v.n);f.appendChild(nb);
    var sm=document.createElement('small');sm.textContent=v.n<0?'type its number below':seen===v.n?'the hub reports it':seen>=0?'the hub reports '+miSvName(seen):isC1(s)?'on any port':'on C or D';f.appendChild(sm);w.appendChild(f);
    // the number as the official app shows it after "Steering motor" (hex)
    var nr=document.createElement('label');nr.className='mi-svn';nr.textContent='Servo number';
    var ni=document.createElement('input');ni.className='txt';ni.type='text';ni.inputMode='text';ni.autocomplete='off';ni.spellcheck=false;ni.maxLength=2;
    ni.value=v.n<0?'':miSvName(v.n);ni.placeholder='19';ni.setAttribute('aria-label','Servo number, as the official app shows it after Steering motor');
    ni.addEventListener('change',function(){var t=ni.value.trim().toLowerCase(),n=t===''?-1:parseInt(t,16);if(t!==''&&(!/^[0-9a-f]{1,2}$/.test(t))){toast('Type the number after \u201cSteering motor\u201d in the official app, for example 19.');MI.k='';return}
      miSvSet(s,function(q){q.n=n});toast(n<0?'Servo off: the app sends no servo message.':'Servo number '+miSvName(n)+'.',3000)});
    nr.appendChild(ni);w.appendChild(nr);
    var rh=document.createElement('p');rh.className='mi-ph mi-ph2';rh.textContent='Turn range';w.appendChild(rh);
    var rg=document.createElement('div');rg.className='mi-svr';
    [['lo','Lowest'],['hi','Highest']].forEach(function(q,j){if(j){var e=document.createElement('em');e.textContent='to';rg.appendChild(e)}
      var ip=document.createElement('input');ip.className='txt';ip.type='number';ip.min='-100';ip.max='100';ip.step='1';ip.value=String(v[q[0]]);ip.setAttribute('aria-label','Turn range, '+q[1].toLowerCase());
      ip.addEventListener('change',function(){var n=Math.round(+ip.value);miSvSet(s,function(o){o[q[0]]=isNaN(n)?o[q[0]]:Math.max(-100,Math.min(100,n))})});rg.appendChild(ip)});
    w.appendChild(rg);
    var sw=document.createElement('div');sw.className='mi-svsw';
    var st=document.createElement('div');st.innerHTML='<span></span><small></small>';st.firstChild.textContent='Back to centre when let go';st.lastChild.textContent='Automatic correction in the official app';sw.appendChild(st);
    var tg=document.createElement('button');tg.type='button';tg.className='mi-tg';tg.setAttribute('role','switch');tg.setAttribute('aria-checked',v.ac?'true':'false');tg.setAttribute('aria-label','Back to centre when let go');
    tg.addEventListener('click',function(){miSvSet(s,function(o){o.ac=o.ac?0:1})});sw.appendChild(tg);w.appendChild(sw);
    var tr=document.createElement('div');tr.className='mi-svt';
    [[-1,'\u25C0 Left'],[0,'Centre'],[1,'Right \u25B6']].forEach(function(q){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=q[1];b.disabled=!ok||v.n<0;
      b.addEventListener('click',function(){miSvTest(s,q[0])});tr.appendChild(b)});
    w.appendChild(tr);card.appendChild(w)}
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
      if(n){n.hidden=false;var k='mi'+WR.slot;if(n._k!==k){n._k=k;n.innerHTML='<b></b><p></p>';var c1=isC1(WR.slot);n.querySelector('b').textContent='Hub '+(WR.slot+1)+' \u00b7 '+(c1?'Mi Builder C1':'Mi Robot Builder');
        n.querySelector('p').textContent=c1?'Hub wiring has no picture of the C1 yet. Ports A, B, C and D are channels A to D; the servo is channel SV.':'Hub wiring has no picture of the Mi controller yet. Port A is the left wheel and port B the right wheel. Set the drive reading in Settings, Hubs.'}}}
    else if(n) n.hidden=true;
    // All hubs: a Mi hub's picture gives way to the same note
    if(all) [].forEach.call(document.querySelectorAll('#wrAll .wr-sub'),function(d,ix){var s=activeSlots()[ix];if(s==null||!isMi(s)||d._mi) return;d._mi=1;var pic=d.children[1];if(pic) pic.hidden=true;
      var p=document.createElement('p');p.className='note';p.textContent=isC1(s)?'No picture of the C1 yet. Channels A to D are its ports, SV its servo.':'No picture of the Mi controller yet. A = left wheel, B = right wheel.';d.appendChild(p)});
  }
  (function(){var st=document.createElement('style');st.id='mi309css';st.textContent=
    '.mi-warn{margin:6px 0;padding:6px 10px;border-radius:10px;background:rgba(226,75,74,.12);color:#ff8a87;font-size:12.5px}'+
    '.mi-test{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:8px 0 2px}.mi-test .btn{flex:none}'+
    '.mi-xy{font:600 11.5px var(--f-mono,monospace);color:var(--muted)}'+
    '.mi-ask{margin:8px 0 2px;padding:8px 10px;border:1px dashed var(--line);border-radius:10px}.mi-ask p{margin:0 0 6px;font-size:13px;font-weight:600}'+
    '.mi-ask .btn{display:block;width:100%;margin:6px 0 0;white-space:normal;text-align:left}'+
    '.mi-sv{margin:10px 0 2px;padding-top:10px;border-top:1px solid var(--line)}.mi-ph2{font-weight:600!important}'+
    '.mi-svf{display:flex;align-items:center;gap:8px;border:1px solid #1D9E75;border-radius:14px;padding:8px 10px;margin:6px 0 8px;background:rgba(29,158,117,.08)}'+
    '.mi-svf i{width:10px;height:10px;border-radius:50%;background:#1D9E75;box-shadow:0 0 6px #1D9E75;flex:none}.mi-svf b{font-size:14px}.mi-svf small{color:#8a93a0;font-size:12px;margin-left:auto;white-space:nowrap}'+
    '.mi-svf.off{border-color:#3a414d;background:none}.mi-svf.off i{background:#5b6474;box-shadow:none}'+
    '.mi-svn{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:13px;font-weight:600}.mi-svn input{width:70px;text-align:center;font:600 14px var(--f-mono,monospace);margin-left:auto}'+
    '.mi-svr{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin:4px 0 8px}.mi-svr input{width:100%;text-align:center;font:600 14px var(--f-mono,monospace);min-width:0}.mi-svr em{font-style:normal;color:#8a93a0}'+
    '.mi-svsw{display:flex;align-items:center;gap:10px;margin:2px 0 8px;font-size:14px}.mi-svsw small{display:block;color:#8a93a0;font-size:12px}'+
    '.mi-tg{margin-left:auto;width:46px;height:26px;border-radius:13px;background:#3a414d;position:relative;flex:none;border:0;padding:0}.mi-tg::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#d5d9df;transition:left .15s}'+
    '.mi-tg[aria-checked="true"]{background:#ffc400}.mi-tg[aria-checked="true"]::after{left:23px;background:#111}'+
    '.mi-svt{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.mi-svt .btn{min-height:40px}'+
    '.mi-bal{margin:2px 0 10px;padding:10px 12px;border-radius:14px;background:rgba(255,196,0,.08);border:1px solid rgba(255,196,0,.35);font-size:13px;line-height:1.45}.mi-bal b{color:#ffc400}.mi-bal ol{margin:6px 0 0;padding-left:18px}.mi-bal li{margin:2px 0}'+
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

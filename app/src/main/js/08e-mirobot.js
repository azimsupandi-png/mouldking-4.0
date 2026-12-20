  // ---- Build 309: Xiaomi Mi Robot Builder (hub type 30): Settings › Hubs box, the drive reading test, Hub wiring note ----
  // The robot drives from two bytes, X and Y. The open notes disagree on what they mean: throttle + turn (GitMarkLab,
  // checked on a real balancing robot) or left wheel + right wheel (mi-robot-web-controller, ZiBrick). The app sends either
  // (C.mird per hub slot) and a one-second test shows which one this robot follows.
  var MI={k:'',ask:{},testAt:{}};
  var MI_RD=[[0,'Throttle + turn'],[1,'Left wheel + right wheel']];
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
    var live=sl.map(function(s){var d=lgInf(activeSlots().indexOf(s));return d&&d.mi?[d.bat,d.mv,d.chg,d.beat,d.test,(d.xy||[]).join('/')].join(':'):'-'}).join('|');
    var key=[sl.join(),S.connected,live,(C.mird||[]).join(','),JSON.stringify(MI.ask),(C.hubNames||[]).join('/')].join('#');
    if(MI.k===key||bx.contains(document.activeElement)&&document.activeElement.tagName==='SELECT') return;MI.k=key;
    bx.innerHTML='<p class="hst-h">Mi Robot Builder</p>';
    sl.forEach(function(s){var h=activeSlots().indexOf(s),d=lgInf(h),ok=!!(S.connected&&d&&d.mi),rd=C.mird&&C.mird[s]===1?1:0;
      var card=document.createElement('div');card.className='lg-hub mi-hub';
      var top=document.createElement('div');top.className='lg-top';
      var nm=document.createElement('b');nm.textContent='Hub '+(s+1)+' \u00b7 Mi Robot Builder';top.appendChild(nm);
      var st=document.createElement('span');st.className='lg-st';
      st.textContent=!S.connected?'Not connected':!ok?'Waiting for the hub\u2026':(d.bat>=0?'\ud83d\udd0b '+d.bat+'%  \u00b7  '+(d.mv/1000).toFixed(2)+' V':'Battery: waiting');
      if(ok&&lgLowAt(d.bat)) st.classList.add('low');top.appendChild(st);card.appendChild(top);
      if(ok&&d.chg===1){var cw=document.createElement('p');cw.className='mi-warn';cw.textContent='Charger plugged in: the robot locks its motors until you unplug it.';card.appendChild(cw)}
      card.appendChild(lgSel('Drive reading',MI_RD,rd,function(v){miSetRd(s,+v);MI.ask[s]=false;toast(+v===1?'Drive reading: left wheel + right wheel.':'Drive reading: throttle + turn.',3000)}));
      // the test, and after it the two answers
      var tr=document.createElement('div');tr.className='mi-test';
      var tb=document.createElement('button');tb.type='button';tb.className='btn';tb.textContent=ok&&d.test===1?'Testing\u2026':'Test drive reading';tb.disabled=!ok||d.test===1;
      tb.addEventListener('click',function(){miTest(s)});tr.appendChild(tb);
      if(ok){var xy=document.createElement('small');xy.className='mi-xy';xy.textContent='Sending X '+((d.xy||[])[0]||128)+' \u00b7 Y '+((d.xy||[])[1]||128);tr.appendChild(xy)}
      card.appendChild(tr);
      if(MI.ask[s]){var q=document.createElement('div');q.className='mi-ask';
        var qp=document.createElement('p');qp.textContent='What did the robot do?';q.appendChild(qp);
        [[0,'Rolled forward on both wheels'],[1,'Only wheel A turned']].forEach(function(o){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=o[1];
          b.addEventListener('click',function(){MI.ask[s]=false;miSetRd(s,o[0]);toast(o[0]===1?'Drive reading set: left wheel + right wheel.':'Drive reading set: throttle + turn.',3500)});q.appendChild(b)});
        var nb=document.createElement('button');nb.type='button';nb.className='btn';nb.textContent='Nothing moved';
        nb.addEventListener('click',function(){MI.ask[s]=false;MI.k='';toast('Check that motors are on A and B, the charger is unplugged and the robot is switched on, then test again.',6000)});q.appendChild(nb);
        card.appendChild(q)}
      bx.appendChild(card)});
    var n1=document.createElement('p');n1.className='note';
    n1.textContent='Plug the left wheel into A and the right wheel into B. Test drive reading sends X forward for 1 second with Y in the middle: hold the robot upright with space in front of it. If it rolls forward, keep Throttle + turn. If only wheel A turns, pick Left wheel + right wheel. A stick mixed to A and B drives the same way in both.';
    bx.appendChild(n1);
    var n2=document.createElement('p');n2.className='note';n2.textContent='The app never sends the two messages that can start the motors by themselves or erase the robot\u2019s balance calibration.';bx.appendChild(n2);
  }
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
    '.mi-wire{margin:8px 0}.mi-wire p{margin:6px 0 0;font-size:13px;color:var(--muted)}';
    document.head.appendChild(st)})();

  // ---- Build 280: what LEGO hubs (and H4.0 / H6.0 hubs) tell about themselves ----
  // NB.hubInfo() gives one entry per hub of the model (null for 6.0 / 4.0 hubs): battery, signal (dBm), the motor on each
  // port, its speed (degrees a second) and angle, stuck ports, the green button and the Technic hub's tilt (degrees).
  var LG={info:[],t:0,nextAt:0,found:{},weakAt:{},weak:{},batWarned:{},stallAt:{},tip:false,trip:0,tripAt:0,tilt:null};
  // LEGO device types (LWP 3) to the wiring parts: Motor M, L and XL; 8 = lights (not drawn on LEGO hubs)
  var LG_PART={38:'lg_m',48:'lg_m',65:'lg_m',75:'lg_m',46:'lg_l',49:'lg_l',76:'lg_l',47:'lg_xl',37:'lg_cd'};
  // build 287: sensors report readings (d.sen[port] = [colour index, distance mm]), not turns
  var LG_SENS=[37,61,62];
  var LG_TACHO=[38,39,46,47,48,49,65,75,76];
  var LG_PNAME={lg_m:'Motor M',lg_l:'Motor L',lg_xl:'Motor XL',lg_cd:'Colour & distance sensor'};
  var LG_DEV={1:'Simple motor',2:'Train motor',8:'Lights',37:'Colour & distance sensor',39:'Built-in motor',61:'Colour sensor',62:'Distance sensor',38:'Motor M',46:'Motor L',47:'Motor XL',48:'Angular motor M',49:'Angular motor L',65:'Small angular motor',75:'Angular motor M',76:'Angular motor L'};
  var LG_WHEELS=[0,30,43,49,56,62,68,81,94,107];
  function lgO(){if(!C.lg||typeof C.lg!=='object') C.lg={guard:true,tip:0,btn:'estop',wheel:0,drv:-1,sd:0,sc:-1,sa:'estop'};var g=C.lg;if(g.sd==null) g.sd=0;if(g.sc==null) g.sc=-1;if(!g.sa) g.sa='estop';
    // build 292
    if(g.al!=='estop') g.al='msg';if(g.ds!==1) g.ds=0;if(g.dl==null) g.dl=-1;if(g.dr==null) g.dr=-1;if(!(g.dk>=1&&g.dk<=3)) g.dk=2;if(!Array.isArray(g.mk)) g.mk=[];return g}
  function lgInf(h){var a=LG.info[h];return a&&typeof a==='object'?a:null}
  function lgOf(i){var s=(i/PER)|0,h=linkSlots().indexOf(s);return h<0?null:lgInf(h)}
  // build 347: for programs: the hub's last answer, kept for a moment when the phone was too busy to ask (then the list is empty)
  function lgFresh(i){var h=linkSlots().indexOf((i/PER)|0),d=LG&&LG.good&&h>=0&&Date.now()-LG.goodAt<900?LG.good[h]:null;return d&&d.lego?d:null}
  function lgTacho(i){var d=lgOf(i);return !!(d&&d.lego&&Array.isArray(d.dev)&&LG_TACHO.indexOf(d.dev[i%PER])>=0)}
  function lgOn(){return !!(NB&&NB.hubInfo)&&S.connected&&RH()&&activeSlots().some(function(s){return isHall(s)})}
  // fast while a picture follows the motors (Hub wiring, the tilt meter), else once a second
  function lgFast(){var g=lgO();return V2.v==='h-wire'||!!document.querySelector('#boardGrid .hlw')||g.sd>0||g.sc>=0||g.mk.length>0||!!(S.play&&S.play.pg&&S.play.pg.sen.length)||!!(PGE&&PGE.el&&PGE.see&&(PGE.see.sen.length||PGE.see.stk.length||PGE.see.lean||PGE.see.pos.length))||p2Fast()}
  function lgPoll(){
    // build 287: the LEGO box shows on Settings, Hubs even before anything else repaints it
    var lb0=$('#lgBox');if(lb0&&lb0.hidden&&V2.v==='h-hubs'&&activeSlots().some(function(s){return isLego(s)})) lgBoxPaint();
    lgChSen();
    var now=Date.now();if(now<LG.nextAt) return;LG.nextAt=now+(dsNeed()?90:lgFast()?200:1000);
    if(!lgOn()){LG.good=null;if(LG.info.length){LG.info=[];LG.tilt=null;lgBoxPaint()}LG.tripAt=0;LG.mk=null;hwHide();p2Tick(now);return}
    var a=[];try{a=JSON.parse(NB.hubInfo()||'[]')}catch(_){a=[]}if(!Array.isArray(a)) a=[];
    LG.info=a;if(a.length){LG.good=a;LG.goodAt=now}
    lgFill();lgTrip(now);lgWatch(now);lgSenWatch();lgMkWatch(now);hwCheck();
    LG.tilt=null;a.some(function(d,h){if(d&&Array.isArray(d.tilt)){LG.tilt={x:+d.tilt[0]||0,y:+d.tilt[1]||0,h:h};return true}return false});
    [].forEach.call(document.querySelectorAll('#hubList .v2-hb'),function(el,ix){lgRowPaint(el,ix)});
    var lb=$('#lgBox');if(lb&&lb.offsetParent!==null) lgBoxPaint();
    p2Tick(now);
  }
  setInterval(function(){if(!document.hidden) lgPoll()},100);

  // ---- 1 · battery: the emptiest LEGO hub (top bar), and each hub on the Home card ----
  // build 293: Settings › Hubs & connection › Low hub battery warning (Off, 10 to 30 %; was always 20 %)
  function lgLowAt(b){var l=store.prefs.lowBat;return l>0&&b>=0&&b<=l}
  function lgBatLow(){if(!LG) return -1;var lo=-1;LG.info.forEach(function(d){if(d&&(d.lego||d.mi)&&d.bat>=0&&(lo<0||d.bat<lo)) lo=d.bat});return lo}
  function lgSig(r){return r==null?'':r>=-65?'\u2582\u2584\u2586':r>=-80?'\u2582\u2584':'\u2582'}
  function lgRowPaint(el,h){if(!el||!LG) return;var d=lgInf(h);
    var t=d?(((d.lego||d.mi)&&d.bat>=0?'\ud83d\udd0b'+d.bat+'%':'')+(d.rssi!=null?' '+lgSig(d.rssi):'')).trim():'';
    if(el.hidden!==!t) el.hidden=!t;v2T(el,t);var lw=!!(d&&(d.lego||d.mi)&&lgLowAt(d.bat))||!!(d&&d.rssi!=null&&d.rssi<-85);if(el.classList.contains('low')!==lw) el.classList.toggle('low',lw);
    el.title=d?((d.bat>=0?'Battery '+d.bat+'%. ':'')+(d.rssi!=null?'Signal '+d.rssi+' dBm.':'')):''}

  // ---- 2 · Hub wiring fills itself from the motors the LEGO hub reports ----
  function lgFill(){
    if(document.documentElement.classList.contains('pge-bad')) return; // the reason a program did not start stays readable; the ports are filled in after it
    linkSlots().forEach(function(s,h){var d=lgInf(h);if(!d||!d.lego||!isLego(s)||!Array.isArray(d.dev)) return;
      // wait until the hub has reported every port (they come one by one), so one note covers them all
      var key=d.dev.join(','),now=Date.now();if(LG.found[s]===key) return;
      // build 288: one wait per hub, so two LEGO hubs in one model both fill in (one shared wait made them take turns forever)
      if(!LG.pend||typeof LG.pend!=='object'){LG.pend={};LG.pendAt={}}
      if(LG.pend[s]!==key){LG.pend[s]=key;LG.pendAt[s]=now;return}if(now-LG.pendAt[s]<800) return;LG.found[s]=key;
      var add=[],diff=[],seen=[],prev={};
      // build 295 (pro sketch 2): what Hub wiring held before, so Undo can put it back
      for(var p0=0;p0<hubPorts(s);p0++){var i0=s*PER+p0;prev[i0]={pf:C.pf[i0]||'',kind:C.ch[i0].kind}}
      for(var p=0;p<hubPorts(s);p++){var i=s*PER+p,ty=d.dev[p]|0,part=LG_PART[ty];
        if(ty) seen.push(L[p]+' '+(LG_DEV[ty]||('device '+ty)));
        if(!part||!isActive(i)) continue;
        if(!C.pf[i]){C.pf[i]=part;if(C.ch[i].kind==='light') C.ch[i].kind='slider';add.push(L[p]+' '+LG_PNAME[part])}
        else if(C.pf[i]!==part) diff.push(L[p]+': '+LG_PNAME[part]+' (set to '+(LG_PNAME[C.pf[i]]||C.pf[i])+')')}
      if(add.length){save();syncAll();toast('Hub '+(s+1)+': '+add.join(', ')+' found and set in Hub wiring.',5000);p2Filled(s,prev)}
      else if(diff.length) toast('Hub '+(s+1)+' reports '+diff.join(', ')+'. Check Hub wiring.',6000);
      else if(seen.length) toast('Hub '+(s+1)+' ports: '+seen.join(', ')+'.',3500)});
  }

  // ---- 3 / 7 / 11 · stuck motor, tip-over, weak signal and low hub battery ----
  window.onHubEvent=function(h,kind,port){
    var s=linkSlots()[h];if(s==null) return;
    if(kind==='button'){var j=lgO().btn;if(j&&window.mk6PadAct){window.mk6PadAct(j,0,'LEGO hub '+(s+1)+' button');toast('Hub '+(s+1)+' button: '+lgActName(j)+'.',2000)}return}
    if(kind==='tip'){LG.tip=true;feedback('estop');if(window.mk6PadEv) window.mk6PadEv('estop');toast('Hub '+(s+1)+' tipped over. Every motor stopped. Let go of the controls and stand the model up.',7000);v2AlKey='';v2Alerts();return}
    // build 292 (Azim's pick 1): the hub warns by itself: 1 low voltage, 2 high current, 3 weak signal, 4 over power
    if(kind==='alert'&&port>=1&&port<=4){var g=lgO(),nm=hwName(s),w=HW_TX[port];feedback('warn');
      if(g.al==='estop'&&window.mk6PadAct&&!S.estop) window.mk6PadAct('estop',0,'Hub '+(s+1)+' warning: '+w[0]);
      hwShow(h,port,'Hub '+(s+1)+' \u00b7 '+nm+': '+w[0]+'. '+w[1]+(g.al==='estop'?' Every motor stopped (E-Stop).':'')+' Tap to hide.');
      v2AlKey='';var b=$('#lgBox');if(b) b._k='';return}
    // build 292 (pick 3): Find ends finished or stopped; read the result at once
    if(kind==='fe'){LG.nextAt=0;return}
    if(kind==='tipok'){LG.tip=false;toast('Model is upright again.',2500);v2AlKey='';v2Alerts();return}
    if(kind==='stall'&&port>=0&&port<PER){var i=s*PER+port;if(pgStkUse(i)) return; // build 352: the program waits for exactly this
      LG.stallAt[i]=Date.now();feedback('warn');
      toast('Motor on Hub '+(s+1)+' port '+L[port]+(C.ch[i]&&C.ch[i].name?' ('+C.ch[i].name+')':'')+' is stuck, so it stopped. Let go of the control to try again.',6000);v2AlKey='';v2Alerts()}
  };
  function lgWatch(now){
    var tip=false,any=false;
    linkSlots().forEach(function(s,h){var d=lgInf(h);if(!d) return;if(d.lego){any=true;if(d.tip===1) tip=true}
      // build 293: Weak signal warning can be turned off in Settings › Hubs & connection
      if(d.rssi!=null&&d.rssi<-85&&store.prefs.sig!==false){if(!LG.weakAt[h]) LG.weakAt[h]=now;
        if(now-LG.weakAt[h]>3000&&!LG.weak[h]){LG.weak[h]=true;feedback('warn');if(window.mk6PadEv) window.mk6PadEv('weak');toast('Weak signal to Hub '+(s+1)+' ('+d.rssi+' dBm). Move closer before the link drops.',5000);v2AlKey=''}}
      else if(d.rssi==null||d.rssi>=-80||store.prefs.sig===false){LG.weakAt[h]=0;if(LG.weak[h]){LG.weak[h]=false;v2AlKey=''}}
      if((d.lego||d.mi)&&d.bat>=0){if(lgLowAt(d.bat)&&!LG.batWarned[h]){LG.batWarned[h]=true;feedback('warn');toast('Hub '+(s+1)+' battery low \u00b7 '+d.bat+'%. '+(d.mi?'Charge it soon.':'Change the batteries soon.'),6000);v2AlKey=''}
        if(!lgLowAt(d.bat)&&d.bat>=(store.prefs.lowBat||20)+10) LG.batWarned[h]=false}});
    if(any&&tip!==LG.tip){LG.tip=tip;v2AlKey=''}
  }
  function lgWeakMsg(){var o='';if(!LG) return o;linkSlots().forEach(function(s,h){if(!o&&LG.weak[h]){var d=lgInf(h);o='Weak signal to Hub '+(s+1)+(d&&d.rssi!=null?' ('+d.rssi+' dBm)':'')+'. Hold the phone closer to the model.'}});return o}
  function lgAlertList(){var o=[];if(!LG||!S.connected) return o;
    if(LG.tip) o.push(['Model tipped over','Every motor stopped. Stand it up and let go of the controls']);
    linkSlots().forEach(function(s,h){var d=lgInf(h);if(!d) return;
      // build 295: a stuck motor, weak signal and low hub battery now show as their own cards on Home (pro sketches 3, 11 and 1)
      if(Array.isArray(d.al)) d.al.forEach(function(v,k){if(v===1) o.push(['Hub '+(s+1)+' warns: '+HW_TX[k+1][0],HW_TX[k+1][1].replace(/\.$/,'')])})});
    return o}

  // ---- 6 · real km/h and trip distance from motor turns and the wheel size ----
  function lgDrv(){var g=lgO();if(g.drv>=0&&isActive(g.drv)&&lgTacho(g.drv)) return g.drv;
    var a=activeIdx().filter(function(i){return isLego((i/PER)|0)&&lgTacho(i)&&!isLight(i)});return a.length?a[0]:-1}
  window.mk6LgKmh=function(i){if(!LG) return null;var w=lgO().wheel;if(!w||!S.connected||!lgTacho(i)) return null;var d=lgOf(i);var sp=d&&Array.isArray(d.spd)?+d.spd[i%PER]:NaN;
    if(!isFinite(sp)) return null;return Math.abs(sp)/360*Math.PI*w/1000*3.6};
  function lgTrip(now){var i=lgDrv(),k=i>=0?window.mk6LgKmh(i):null;
    if(k!=null&&LG.tripAt) LG.trip+=k*Math.min(2,(now-LG.tripAt)/1000)/3600;
    LG.tripAt=k!=null?now:0}
  function lgTripTx(){return LG.trip<1?Math.round(LG.trip*1000)+' m':LG.trip.toFixed(2)+' km'}

  // ---- 10 · the wiring picture's axle follows the real motor angle ----
  // build 287: colour & distance sensor (BOOST 88007): colour 0-10 as LEGO numbers them (255 = nothing in front), distance in mm (-1 = far)
  var LG_COL=['Black','Pink','Purple','Blue','Light blue','Cyan','Green','Yellow','Orange','Red','White'],LG_HEX=['#1d1f23','#ff6fb1','#9a4dff','#2f6bff','#5cc8ff','#2fe0d0','#2fc24a','#ffd21f','#ff8a1f','#ff2a1f','#f4f6f8'];
  function lgSen(i){if(!S.connected) return null;var d=lgOf(i);if(!d||!d.lego||!Array.isArray(d.sen)) return null;var v=d.sen[i%PER];return Array.isArray(v)?{c:v[0]|0,d:v[1]==null?-1:+v[1]}:null}
  function lgSenTx(v){if(!v) return '';var c=v.c>=0&&v.c<LG_COL.length?LG_COL[v.c]:'No colour';return c+' \u00b7 '+(v.d>=0?v.d+' mm':'far')}
  window.mk6LgSen=function(i){var v=lgSen(i);return v?{c:v.c,d:v.d,hex:v.c>=0&&v.c<LG_HEX.length?LG_HEX[v.c]:'',tx:lgSenTx(v)}:null};
  // build 288 (Azim asked for sensor settings): the sensor can stop the model when something comes closer than a set distance,
  // or when it sees a set colour. It acts once as the reading crosses in, and again only after the reading has left.
  var LG_SDS=[[0,'Off'],[30,'3 cm'],[50,'5 cm'],[80,'8 cm'],[100,'10 cm'],[150,'15 cm'],[200,'20 cm']];
  function lgSenPorts(){return activeIdx().filter(function(i){var d=lgOf(i);return d&&d.lego&&Array.isArray(d.dev)&&LG_SENS.indexOf(d.dev[i%PER])>=0||C.pf&&C.pf[i]==='lg_cd'})}
  function lgSenWatch(){var g=lgO();if(!LG.senHit) LG.senHit={};
    lgSenPorts().forEach(function(i){var v=lgSen(i),hn=LG.senHit[i]||(LG.senHit[i]={n:false,c:false});
      var near=!!(v&&g.sd>0&&v.d>=0&&v.d<=g.sd),col=!!(v&&g.sc>=0&&v.c===g.sc);
      if(near&&!hn.n) lgSenFire(i,'something '+(v.d/10).toFixed(v.d%10?1:0)+' cm away');
      if(col&&!hn.c&&!near) lgSenFire(i,'it sees '+LG_COL[g.sc]);
      hn.n=near;hn.c=col})}
  function lgSenFire(i,why){var g=lgO();if(!S.connected||(g.sa==='estop'&&S.estop)||!window.mk6PadAct) return;
    window.mk6PadAct(g.sa,0,'sensor on '+tagOf(i)+': '+why);feedback('warn');LG.senLast=Date.now();
    toast('Sensor on '+tagOf(i)+': '+why+'. '+lgActName(g.sa)+'.',4000)}
  // the three settings, used in Settings, Hubs (LEGO box) and on the sensor's port in Hub wiring
  // build 291: every copy of these rows (Settings › Hubs, Hub wiring, Channels & motors) reads and writes the same model setting, and all copies follow a change at once
  function lgSenRows(box,after){var g=lgO(),r;
    r=lgSel('Stop when closer than',LG_SDS,g.sd,function(v){var g=lgO();g.sd=+v||0;save();lgSenAgain();lgSenSync();toast(g.sd?'When something comes closer than '+(g.sd/10)+' cm: '+lgActName(g.sa)+'.':'Distance stop off.',3500);after&&after()});r.querySelector('select').setAttribute('data-lgk','sd');box.appendChild(r);
    r=lgSel('Stop on colour',[[-1,'Off']].concat(LG_COL.map(function(c,k){return [k,c]})),g.sc,function(v){var g=lgO();g.sc=+v;if(!(g.sc>=0)) g.sc=-1;save();lgSenAgain();lgSenSync();toast(g.sc>=0?'When the sensor sees '+LG_COL[g.sc]+': '+lgActName(g.sa)+'.':'Colour stop off.',3500);after&&after()});r.querySelector('select').setAttribute('data-lgk','sc');box.appendChild(r);
    r=lgSel('Then',(window.mk6PadActs||[['estop','E-Stop']]).filter(function(a){return a[0]}),g.sa,function(v){var g=lgO();g.sa=v;save();lgSenSync();after&&after()});r.querySelector('select').setAttribute('data-lgk','sa');box.appendChild(r);
    var n=document.createElement('p');n.className='note';n.textContent='The sensor reads colour up to about 2 cm away and distance up to about 25 cm. It acts once when the reading crosses in, and again only after it has gone away.';box.appendChild(n)}
  function lgSenSync(){var g=lgO(),fa=document.activeElement;
    [].forEach.call(document.querySelectorAll('select[data-lgk]'),function(se){if(se===fa) return;var v=String(g[se.getAttribute('data-lgk')]);if(se.value!==v) se.value=v})}
  window.mk6LgSenSync=lgSenSync;
  function lgSenAgain(){LG.senHit={};LG.nextAt=0;var b=$('#lgBox');if(b) b._k=''}
  // build 290: the same sensor settings on the port's card in Model settings, Channels & motors
  window.mk6IsSenCh=function(i){var d=lgOf(i);return !!(d&&d.lego&&Array.isArray(d.dev)&&LG_SENS.indexOf(d.dev[i%PER])>=0||C.pf&&C.pf[i]==='lg_cd')};
  window.mk6SenPaint=function(sb,i){var sv=sb.querySelector('.wr-senv');if(!sv) return;var v=lgSen(i);
    v2T(sv.querySelector('b'),v?lgSenTx(v):(S.connected?'Waiting for a reading':'Connect to read'));
    sv.querySelector('i').style.background=v&&v.c>=0&&v.c<LG_HEX.length?LG_HEX[v.c]:'transparent'};
  function lgChSen(){var sig=activeIdx().filter(window.mk6IsSenCh).join(',');
    if(sig!==LG.chSig){var old=(LG.chSig||'').split(',').filter(Boolean).map(Number);LG.chSig=sig;
      activeIdx().filter(function(i){return old.indexOf(i)>=0||sig.split(',').indexOf(String(i))>=0}).forEach(function(i){if(window.mk6SyncCh) window.mk6SyncCh(i)})}
    if(sig) [].forEach.call(document.querySelectorAll('.ch-sen'),function(sb){if(!sb.hidden&&sb.offsetParent!==null) window.mk6SenPaint(sb,+sb.getAttribute('data-i'))});
    lgSenSync()}
  window.mk6LgSenRows=lgSenRows;

  // ---- build 292 (Azim's picks 1, 3, 4, 5, 6, 9; sketch/b292/sk292.js) ----
  // 1 · hub warnings: the words for each kind, and the orange banner under the top bar (gone on a tap, or when the hub says it is fine again)
  var HW_TX={1:['low voltage','Change the batteries soon; the motors may get slower.'],2:['high current','A motor is working too hard. Ease off or look for something stuck.'],
    3:['weak signal','Hold the phone closer before the link drops.'],4:['over power','The hub is drawing too much power. Ease off the motors.']};
  var HW_CH=[['Low voltage','on'],['High current','bad'],['Weak signal','on'],['Over power','bad']];
  function hwName(s){return (C.hubA&&C.hubA[s]&&C.hubA[s].n)||hubTypeName(C.hubT[s])}
  function hwShow(h,t,tx){var b=$('#hwBanner');if(!b) return;LG.hw={h:h,t:t};b.textContent=tx;b.hidden=false}
  function hwHide(){var b=$('#hwBanner');LG.hw=null;if(b&&!b.hidden) b.hidden=true}
  function hwCheck(){var w=LG.hw;if(!w) return;var d=lgInf(w.h);if(!S.connected||d&&Array.isArray(d.al)&&d.al[w.t-1]===0) hwHide()}
  (function(){var b=$('#hwBanner');if(b) b.addEventListener('click',hwHide)})();
  // 3 · Find ends on a port: [port, stage (1 − end, 2 + end, 3 found, 4 stopped), − end, + end] while that port's run is the hub's latest
  window.mk6LgFe=function(i){var d=lgOf(i);return d&&Array.isArray(d.fe)&&d.fe[0]===i%PER?d.fe:null};
  // 4 · the motor counts from its own mark (the hub answered with its own angle)
  window.mk6LgAbs=function(i){var d=lgOf(i);return !!(S.connected&&d&&Array.isArray(d.abs)&&d.abs[i%PER]===1)};
  // 6 · drive straight: the two track channels, both on the one Technic Hub (the hub with the gyro)
  function lgDsChs(){return activeIdx().filter(function(i){var s=(i/PER)|0;return C.hubT[s]===24&&!isLight(i)&&!(window.mk6IsSenCh&&window.mk6IsSenCh(i))})}
  function lgTracks(){var g=lgO(),a=lgDsChs();if(a.length<2) return null;
    var pick=function(v,re,not){if(v>=0&&a.indexOf(v)>=0) return v;var q=a.filter(function(i){return i!==not&&re.test(C.ch[i].name||'')})[0];return q!=null?q:a.filter(function(i){return i!==not})[0]};
    var l=pick(g.dl,/left|kiri/i,-9),r=pick(g.dr,/right|kanan/i,l);
    if(r===l) r=a.filter(function(i){return i!==l})[0];
    return l!=null&&r!=null&&l!==r&&((l/PER)|0)===((r/PER)|0)?[l,r]:null}
  window.mk6LgTracks=lgTracks;
  // 9 · track markers: a coloured tile under the colour sensor makes the model wait, slow down, reverse or stop
  var MK_ACT=[['wait','Wait 3 s, go'],['slow','Slow to 40%'],['rev','Reverse'],['stop','Stop'],['estop','E-Stop']];
  function lgMkWatch(now){var g=lgO();if(!LG.mkSeen) LG.mkSeen={};
    if(LG.mk&&LG.mk.until&&now>LG.mk.until) LG.mk=null;
    // slow, reverse and stop last until every motor control is let go (or the next marker)
    if(LG.mk&&!LG.mk.until&&activeIdx().every(function(i){return isLight(i)||!rt.t[i]})) LG.mk=null;
    if(!g.mk.length||!S.connected) return;
    lgSenPorts().forEach(function(i){var v=lgSen(i),c=v&&v.c>=0&&v.c<LG_COL.length?v.c:-1,was=LG.mkSeen[i];LG.mkSeen[i]=c;
      if(c<0||c===was) return;var m=g.mk.filter(function(q){return q.c===c})[0];if(m) lgMkFire(m,i,now)})}
  function lgMkFire(m,i,now){var col=LG_COL[m.c];feedback('tick');
    if(m.a==='estop'){if(window.mk6PadAct&&!S.estop) window.mk6PadAct('estop',0,'track marker '+col);return}
    LG.mk=m.a==='wait'?{f:0,until:now+3000}:{f:m.a==='slow'?.4:m.a==='rev'?-1:0};
    toast('Marker '+col+': '+(m.a==='wait'?'waiting 3 s':m.a==='slow'?'slow to 40% until you let go':m.a==='rev'?'reversing until you let go':'stopped until you let go')+'.',2500)}
  window.mk6MkF=function(i){var k=LG.mk;if(!k||isLight(i)||C.ch[i].hm===1||(window.mk6IsSenCh&&window.mk6IsSenCh(i))) return 1;
    if(k.until&&Date.now()>k.until){LG.mk=null;return 1}return k.f};
  function lgMkBox(sb){var g=lgO(),w=document.createElement('div');w.className='lg-mk';
    var hd=document.createElement('p');hd.className='hst-h';hd.textContent='Track markers';w.appendChild(hd);
    g.mk.forEach(function(m,k){var row=document.createElement('div');row.className='lg-mkr';
      var sw=document.createElement('i');sw.style.background=LG_HEX[m.c];row.appendChild(sw);
      var cs=document.createElement('select');cs.setAttribute('aria-label','Marker colour');LG_COL.forEach(function(c,j){var o=document.createElement('option');o.value=String(j);o.textContent=c;cs.appendChild(o)});cs.value=String(m.c);
      cs.addEventListener('change',function(){m.c=+cs.value;sw.style.background=LG_HEX[m.c];save();lgMkAgain()});row.appendChild(cs);
      var as=document.createElement('select');as.setAttribute('aria-label','Marker action');MK_ACT.forEach(function(a){var o=document.createElement('option');o.value=a[0];o.textContent=a[1];as.appendChild(o)});as.value=m.a;
      as.addEventListener('change',function(){m.a=as.value;save();lgMkAgain()});row.appendChild(as);
      var x=document.createElement('button');x.type='button';x.textContent='\u00d7';x.setAttribute('aria-label','Remove marker');
      x.addEventListener('click',function(){g.mk.splice(k,1);save();lgMkAgain();lgMkRe(sb)});row.appendChild(x);w.appendChild(row)});
    var add=document.createElement('button');add.type='button';add.className='btn add';add.textContent='+ Add a marker';add.disabled=g.mk.length>=6;
    add.addEventListener('click',function(){var used=g.mk.map(function(m){return m.c}),c=[3,7,9,6,8,2,1,4,5,0,10].filter(function(q){return used.indexOf(q)<0})[0];
      g.mk.push({c:c==null?3:c,a:'wait'});save();lgMkAgain();lgMkRe(sb);feedback('tap')});w.appendChild(add);
    var n=document.createElement('p');n.className='note';n.textContent='Put a coloured tile between the rails and point the sensor down. The model does this once each time it passes over the tile.';w.appendChild(n);
    return w}
  function lgMkRe(sb){var o=sb.querySelector('.lg-mk');if(o) sb.replaceChild(lgMkBox(sb),o);else sb.appendChild(lgMkBox(sb))}
  function lgMkAgain(){LG.mkSeen={};[].forEach.call(document.querySelectorAll('.ch-sen'),function(b){if(!b.contains(document.activeElement)&&b.querySelector('.lg-mk')) lgMkRe(b)})}
  window.mk6LgMarkers=lgMkRe;
  window.mk6LgDeg=function(i){if(!S.connected) return null;var d=lgOf(i);if(!d||!d.lego||!Array.isArray(d.pos)) return null;var v=d.pos[i%PER];return typeof v==='number'?v:null};

  // ---- 7 · tilt meter widget (board) ----
  // build 282 (Azim's pick, design 3): the tilt meter is a bubble level. The bubble moves both ways (side across, front up and down)
  // and leaves a short fading trail; the red dashed ring is the tip-over stop, its knob dragged in or out to change it (15 to 45 deg,
  // past the edge is off); "Level here" makes the model's present lean read 0 (the tip-over stop counts from there too).
  var HL_K=2.2,HL_R=88,HL_C=[160,108];
  // build 354, for programs: how the model leans now (degrees from "Level here", or from the hub's own level), from the first LEGO hub
  // that reports it: x right, y front up. null = no fresh answer; why in words.
  function lgLean(){var a=LG&&S.connected&&LG.good&&Date.now()-LG.goodAt<900?LG.good.filter(function(d){return d&&d.lego&&Array.isArray(d.tilt)}):[];return a.length?hlLean({x:+a[0].tilt[0]||0,y:+a[0].tilt[1]||0}):null}
  function lgLeanWhy(){if(!activeSlots().some(function(s){return C.hubT[s]===24||C.hubT[s]===25})) return 'Only a LEGO Technic Hub or Move Hub can tell how the model leans. This model has none.';
    if(!S.connected) return 'Connect the hub first: it uses the tilt sensor in the LEGO hub.';return lgLean()?'':'No tilt reading from the LEGO hub.'}
  function hlLean(t){var z=lgO().zero||[0,0];return {x:t.x-z[0],y:t.y-z[1]}}
  // build 291: why the tilt meter has no reading (long: the toast on a tap)
  function hlWhy(long){var sl=activeSlots(),tl=sl.some(function(s){return C.hubT[s]===24||C.hubT[s]===25});
    if(!tl) return long?'Only a LEGO Technic Hub or Move Hub has a tilt sensor. Add one to this model in Hubs & names.':'No Technic Hub or Move Hub in this model';
    if(!S.connected){LG.tiltWait=0;return long?'Not connected. Tap Connect at the top, and the bubble follows the hub as it leans.':'Not connected: tap Connect'}
    if(!LG.tiltWait) LG.tiltWait=Date.now();
    if(Date.now()-LG.tiltWait<4000) return long?'Connected. Waiting for the hub\u2019s first tilt reading.':'Waiting for the tilt reading';
    return long?'Connected, but the hub has sent no tilt reading. Turn the hub off and on, then connect again. Link diagnostics shows what the hub reported.':'The hub sent no tilt reading'}
  // build 295 (pro sketch 7): the same bubble level in the pro look: metal bezel, ticks, rings at 10, 20 and 30 degrees, a solid red
  // stop ring whose knob shows its angle, a yellow bubble with its trail, and Side, Front and Stops at under a "Stop on" chip
  window.mk6TiltBuild=function(el){
    var b=document.createElement('div');b.className='hlw hlb p2t';
    var cx=160,cy=108,s='';
    s+='<circle cx="160" cy="108" r="104" fill="url(#p2mt)"/><circle cx="160" cy="108" r="99" fill="#0a0c0f"/><circle class="hl-gl" cx="160" cy="108" r="97" fill="url(#p2fc)"/>';
    s+='<circle class="hl-zone" cx="160" cy="108" r="77" fill="none" stroke="rgba(226,75,74,.14)" stroke-width="20"/>';
    [10,20,30].forEach(function(d){s+='<circle class="hl-ring" cx="160" cy="108" r="'+(d*HL_K)+'"'+(d<30?' stroke-dasharray="2 4"':'')+'/><text class="hl-rt" x="'+(cx+3)+'" y="'+(cy-d*HL_K-3)+'">'+d+'\u00b0</text>'});
    for(var k=0;k<72;k++){var t=k*5*Math.PI/180,r1=k%6===0?89:93;s+='<line x1="'+(cx+97*Math.sin(t)).toFixed(1)+'" y1="'+(cy-97*Math.cos(t)).toFixed(1)+'" x2="'+(cx+r1*Math.sin(t)).toFixed(1)+'" y2="'+(cy-r1*Math.cos(t)).toFixed(1)+'" stroke="'+(k%6===0?'#8a93a0':'#3a414c')+'" stroke-width="1.1"/>'}
    s+='<path class="hl-x" d="M72 108H248M160 20V196"/><circle class="hl-stop" cx="160" cy="108" r="77"/>';
    for(var i=0;i<8;i++) s+='<circle class="hl-tr" r="'+(2.5+i*.6)+'" cx="160" cy="108" opacity="0"/>';
    s+='<g class="hl-bub"><circle r="13" fill="url(#p2bub)" stroke="rgba(255,236,160,.9)" stroke-width="1.5" filter="url(#p2gl)"/><ellipse cx="-4" cy="-5" rx="4.5" ry="2.6" fill="#fff" opacity=".85" transform="rotate(-30 -4 -5)"/></g>';
    s+='<circle cx="160" cy="108" r="3.5" fill="none" stroke="#ffd84a" stroke-width="1.5"/>';
    s+='<path d="M'+(cx-64.6).toFixed(1)+' '+(cy-77).toFixed(1)+'A101 101 0 0 1 '+(cx+64.6).toFixed(1)+' '+(cy-77).toFixed(1)+'" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.6" stroke-linecap="round"/>';
    s+='<g class="hl-knob" role="slider" aria-label="Tip-over stop"><circle r="22" fill="transparent"/><circle class="hl-kd" r="12"/></g><text class="hl-kt" x="0" y="0" text-anchor="middle"></text>';
    b.innerHTML='<svg viewBox="55 3 210 210" aria-hidden="true">'+s+'</svg>'+
      '<div class="hl-info"><span class="hl-chip"></span><div class="hl-kvs"><div class="hl-kv"><span>Side</span><b></b></div><div class="hl-kv"><span>Front</span><b></b></div><div class="hl-kv"><span>Stops at</span><b class="hl-sa"></b></div></div><small></small>'+
      '<div class="hl-row"><button type="button" class="hl-lv">Level here</button><button type="button" class="hl-drg">Drag red ring</button><button type="button" class="hl-clr" hidden>Clear level</button></div></div>';
    el.appendChild(b);
    // too narrow for the readings beside the level: put them under it
    function fit(){var w=b.clientWidth,h=b.clientHeight;if(w&&h){b.classList.toggle('col',w<h+100);b.classList.toggle('big',w<h+100&&w>=280&&h>=280&&!b.closest('.dw'))}}
    if(window.ResizeObserver) new ResizeObserver(fit).observe(b);fit();
    var sv=b.querySelector('svg'),bub=b.querySelector('.hl-bub'),tr=[].slice.call(b.querySelectorAll('.hl-tr')),ring=b.querySelector('.hl-stop'),zone=b.querySelector('.hl-zone'),kn=b.querySelector('.hl-knob'),kt=b.querySelector('.hl-kt'),
      kv=b.querySelectorAll('.hl-kv b'),chip=b.querySelector('.hl-chip'),sm=b.querySelector('small'),lv=b.querySelector('.hl-lv'),clr=b.querySelector('.hl-clr'),drg=b.querySelector('.hl-drg'),k0='',hist=[],drag=null;
    function deg(v,pos,neg){var r=Math.round(v);return r?Math.abs(r)+'\u00b0<small>'+(r>0?pos:neg)+'</small>':'0\u00b0'}
    function stopAt(lim){var r=lim?lim*HL_K:HL_R+4,a=-Math.PI/4,x=160+r*Math.cos(a),y=108+r*Math.sin(a);
      ring.setAttribute('r',r.toFixed(1));zone.setAttribute('r',r.toFixed(1));zone.style.display=lim?'':'none';ring.classList.toggle('off',!lim);kn.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+')');kn.classList.toggle('off',!lim);
      kn.setAttribute('aria-valuenow',lim||0);kt.setAttribute('x',x.toFixed(1));kt.setAttribute('y',(y+3.5).toFixed(1));kt.textContent=lim?lim+'\u00b0':'Off';
      kv[2].textContent=lim?lim+'\u00b0':'Off';chip.textContent=lim?'Stop on':'Stop off';chip.classList.toggle('on',!!lim)}
    function setTip(v,quiet){var g=lgO();if(g.tip===v) return;g.tip=v;save();if(S.connected) sendHallCfg();k0='';if(!quiet) toast(v?'Every motor stops if the model leans past '+v+'\u00b0.':'Tip-over stop off.',3000)}
    // drag the knob: its distance from the centre is the stop angle, in 5 degree steps
    function ptDeg(e){var m=sv.getScreenCTM();if(!m) return lgO().tip||0;var p=sv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;p=p.matrixTransform(m.inverse());var d=Math.hypot(p.x-160,p.y-108)/HL_K;
      return d>47?0:Math.max(15,Math.min(45,Math.round(d/5)*5))}
    kn.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();drag={id:e.pointerId,v:lgO().tip||0};try{kn.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('drag')});
    kn.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id) return;e.stopPropagation();var v=ptDeg(e);if(v!==drag.v){drag.v=v;stopAt(v);feedback('tick')}});
    function end(e){if(!drag||e.pointerId!==drag.id) return;e.stopPropagation();var v=drag.v;drag=null;b.classList.remove('drag');setTip(v)}
    kn.addEventListener('pointerup',end);kn.addEventListener('pointercancel',end);
    lv.addEventListener('click',function(e){e.stopPropagation();var t=LG.tilt;if(!t){toast('Connect a LEGO Technic hub or Move Hub first.',2500);return}
      lgO().zero=[Math.round(t.x),Math.round(t.y)];save();if(S.connected) sendHallCfg();hist=[];k0='';toast('Level set: the model reads 0\u00b0 as it stands now.',3000)});
    clr.addEventListener('click',function(e){e.stopPropagation();lgO().zero=null;save();if(S.connected) sendHallCfg();hist=[];k0='';toast('Level cleared: the hub\u2019s own level is used again.',3000)});
    drg.addEventListener('click',function(e){e.stopPropagation();feedback('tap');toast('Drag the red ring\u2019s knob in or out to set where every motor stops (15\u00b0 to 45\u00b0). Past the edge turns the stop off.',4500);
      kn.classList.remove('hint');void kn.getBoundingClientRect();kn.classList.add('hint')});
    // build 291: with no reading the meter says why (not connected, no hub with a tilt sensor, or the hub has sent none yet), and a tap says it too
    sv.addEventListener('click',function(e){if(LG.tilt||drag) return;e.stopPropagation();toast(hlWhy(true),4000);feedback('tap')});
    var loop=function(){if(!el.isConnected) return;
      // build 327 (speed): off screen or app in the background: look again in 0.4 s instead of every frame
      if(document.hidden||el.offsetParent===null){setTimeout(function(){requestAnimationFrame(loop)},400);return}
      if(!document.hidden&&el.offsetParent!==null){var g=lgO(),t=LG.tilt,lim=g.tip||0,z=g.zero,k=(t?(LG.tiltWait=0,t.x+'|'+t.y):'none|'+hlWhy())+'|'+lim+'|'+(z?z.join(','):'')+'|'+LG.tip+'|'+!!drag+'|'+b.classList.contains('col')+b.classList.contains('big');
        if(k!==k0){k0=k;clr.hidden=!z;var col=b.classList.contains('col')&&!b.classList.contains('big');lv.textContent=col?'Level':z?'Level again':'Level here';drg.textContent=col?'Ring':'Drag red ring';clr.textContent=col?'\u2715':'Clear level';clr.setAttribute('aria-label','Clear level');if(!drag) stopAt(lim);
          if(!t){bub.setAttribute('transform','translate(160 108)');b.classList.add('idle');b.classList.remove('warn','stop');tr.forEach(function(c){c.setAttribute('opacity',0)});hist=[];
            kv[0].textContent='\u2014';kv[1].textContent='\u2014';sm.textContent=hlWhy()}
          else{var q=hlLean(t),cl=function(v){return Math.max(-40,Math.min(40,v))},bx=160+cl(q.x)*HL_K,by=108-cl(q.y)*HL_K,dd=Math.hypot(bx-160,by-108);
            if(dd>HL_R-15){bx=160+(bx-160)*(HL_R-15)/dd;by=108+(by-108)*(HL_R-15)/dd}
            hist.push([bx,by]);if(hist.length>9) hist.shift();
            tr.forEach(function(c,j){var p=hist[hist.length-2-(tr.length-1-j)];if(!p){c.setAttribute('opacity',0);return}c.setAttribute('cx',p[0].toFixed(1));c.setAttribute('cy',p[1].toFixed(1));c.setAttribute('opacity',(.06+j*.035).toFixed(2))});
            bub.setAttribute('transform','translate('+bx.toFixed(1)+' '+by.toFixed(1)+')');
            var worst=Math.max(Math.abs(q.x),Math.abs(q.y));b.classList.remove('idle');b.classList.toggle('stop',!!LG.tip||(lim&&worst>=lim));b.classList.toggle('warn',!!lim&&worst>=lim-10);
            kv[0].innerHTML=deg(q.x,'right','left');kv[1].innerHTML=deg(q.y,'up','down');
            sm.textContent=LG.tip?'Stopped: tipped over':''}}}
      requestAnimationFrame(loop)};
    requestAnimationFrame(loop)};

  // ---- Settings › Hubs: one box for LEGO hubs (battery, signal, motors, name) and the options ----
  var LG_TIPS=[[0,'Off'],[15,'15\u00b0'],[20,'20\u00b0'],[25,'25\u00b0'],[30,'30\u00b0'],[35,'35\u00b0'],[40,'40\u00b0'],[45,'45\u00b0']];
  function lgActName(j){var a=(window.mk6PadActs||[]).filter(function(q){return q[0]===j})[0];return a?a[1]:j}
  function lgSel(lbl,opts,val,fn){var row=document.createElement('label');row.className='hst-row';row.innerHTML='<span></span><select></select>';row.querySelector('span').textContent=lbl;
    var se=row.querySelector('select');se.setAttribute('aria-label',lbl);opts.forEach(function(o){var op=document.createElement('option');op.value=String(o[0]);op.textContent=o[1];se.appendChild(op)});se.value=String(val);
    se.addEventListener('change',function(){fn(se.value)});return row}
  function lgBoxPaint(){
    var bx=$('#lgBox');if(!bx||!LG) return;var sl=activeSlots().filter(function(s){return isLego(s)});
    bx.hidden=!sl.length;if(!sl.length){bx.innerHTML='';bx._k='';return}
    var g=lgO(),live=sl.map(function(s){var d=lgInf(linkSlots().indexOf(s));return d?[d.bat,d.rssi,(d.dev||[]).join('.'),(d.stall||[]).join(''),JSON.stringify(d.sen||''),(d.al||[]).join(''),Math.round((d.mv||0)/10),Math.round((d.ma||0)/10),d.tc,JSON.stringify(d.ds||''),d.hd==null?'':Math.round(d.hd)].join(':'):'-'}).join('|');
    var key=[sl.join(),S.connected,live,g.guard,g.tip,g.btn,g.wheel,g.drv,g.sd,g.sc,g.sa,g.al,g.ds,g.dl,g.dr,g.dk,activeIdx().map(function(i){return C.ch[i].lsp?1:0}).join(''),g.gt,(C.hubNames||[]).join('/')].join('#');
    if(bx._k===key||bx.contains(document.activeElement)&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName)) return;bx._k=key;
    bx.innerHTML='<p class="hst-h">LEGO hubs</p>';
    sl.forEach(function(s){var h=linkSlots().indexOf(s),d=lgInf(h),card=document.createElement('div');card.className='lg-hub';
      var top=document.createElement('div');top.className='lg-top';
      var nm=document.createElement('b');nm.textContent='Hub '+(s+1)+' \u00b7 '+hubTypeName(C.hubT[s]);top.appendChild(nm);
      var st=document.createElement('span');st.className='lg-st';
      st.textContent=!S.connected?'Not connected':!d?'Waiting for the hub\u2026':(d.bat>=0?'\ud83d\udd0b '+d.bat+'%':'')+(d.rssi!=null?'  \u00b7  '+lgSig(d.rssi)+' '+d.rssi+' dBm':'');
      if(d&&(lgLowAt(d.bat)||(d.rssi!=null&&d.rssi<-85))) st.classList.add('low');top.appendChild(st);card.appendChild(top);
      // build 292 (pick 1): the hub's own warnings, lit while the hub says so
      var al=document.createElement('div');al.className='lg-al';al.setAttribute('role','group');al.setAttribute('aria-label','Hub warnings');
      HW_CH.forEach(function(q,k){var on=!!(S.connected&&d&&Array.isArray(d.al)&&d.al[k]===1),c=document.createElement('span');c.className='lg-alc'+(on?' '+q[1]:'');c.innerHTML='<i></i>';c.appendChild(document.createTextNode(q[0]));al.appendChild(c)});
      card.appendChild(al);
      // build 292 (pick 5): voltage, current (the whole hub; the bar is full at 3 A) and the Technic Hub's temperature
      var vi=document.createElement('div'),ok=!!(S.connected&&d&&d.lego),ma=ok&&d.ma>0?+d.ma:0;vi.className='lg-vi';
      vi.innerHTML='<div><span>Voltage</span><b></b></div><div><span>Current</span><b></b><u><i></i></u></div><div><span>Hub temp</span><b></b></div>';
      var vb=vi.querySelectorAll('b');vb[0].textContent=ok&&d.mv>0?(d.mv/1000).toFixed(2)+' V':'\u2014';vb[1].textContent=ok&&d.ma!=null&&d.mv>0?(ma/1000).toFixed(2)+' A':'\u2014';
      vb[2].textContent=ok&&d.tc!=null?Math.round(d.tc/10)+' \u00b0C':'\u2014';vi.querySelector('u i').style.width=Math.min(100,Math.round(ma/30))+'%';
      card.appendChild(vi);
      // build 295 (pro sketches 4 and 8): constant speed for each port, then the name inside the hub, as their own cards
      bx.appendChild(card);p2BoxHub(bx,s)});
    // model options
    var lim=sl.some(function(s){return C.hubT[s]===24||C.hubT[s]===25}),limN=sl.some(function(s){return C.hubT[s]===24})?'Tip-over stop (Technic hub)':'Tip-over stop (Move Hub)';
    // the note on the readings, after the last hub
    var vn=document.createElement('p');vn.className='note';vn.textContent='Current is for the whole hub, all motors together; the bar is full at 3 A. Only the Technic Hub reports its temperature.';bx.appendChild(vn);
    // build 295 (pro sketches 5 and 3): the green hub button's job and the stuck motor guard's timing, as their own cards
    p2BoxOpts(bx);
    bx.appendChild(lgSel('When a hub warns',[['msg','Show a message'],['estop','Stop every motor (E-Stop)']],g.al,function(v){g.al=v==='estop'?'estop':'msg';save();toast(g.al==='estop'?'When a hub warns, every motor stops (E-Stop).':'When a hub warns, a message shows at the top.',3500)}));
    var wn=document.createElement('p');wn.className='note';wn.textContent='The hub sends these itself: low voltage (weak batteries), high current (a motor working too hard), weak signal and over power. A lit chip goes out when the hub says it is fine again.';bx.appendChild(wn);
    if(lim) bx.appendChild(lgSel(limN,LG_TIPS,g.tip,function(v){g.tip=+v||0;save();if(S.connected) sendHallCfg();toast(g.tip?'Every motor stops if the model leans past '+g.tip+'\u00b0.':'Tip-over stop off.',3500)}));
    if(sl.some(function(s){return C.hubT[s]===24})) lgDsRows(bx,g);
    if(lgSenPorts().length){var sh=document.createElement('p');sh.className='hst-h';sh.textContent='Colour & distance sensor';bx.appendChild(sh);lgSenRows(bx)}
    bx.appendChild(lgSel('Wheel size',LG_WHEELS.map(function(w){return [w,w?w+' mm':'Off (estimate km/h)']}),g.wheel,function(v){g.wheel=+v||0;save();bx._k='';lgBoxPaint()}));
    if(g.wheel){var dr=activeIdx().filter(function(i){return isLego((i/PER)|0)&&!isLight(i)});
      bx.appendChild(lgSel('Drive motor (for distance)',[[-1,'First LEGO motor']].concat(dr.map(function(i){return [i,tagOf(i)+' \u00b7 '+C.ch[i].name]})),g.drv,function(v){g.drv=+v;save()}));}
    var n=document.createElement('p');n.className='note';n.textContent='Battery, signal, motors and sensors come from the hub itself. Pick Constant speed on a port to make its motor hold its speed. The stuck motor guard stops a motor that has power but cannot turn for the time you pick. Wheel size turns motor turns into real km/h on km/h meters and the Real speed widget.';bx.appendChild(n);
  }
  window.mk6LgBox=lgBoxPaint;
  // build 292 (pick 6): drive straight with the Technic Hub's gyro, in Settings › Hubs under the tip-over stop
  function lgDsRows(bx,g){var h=document.createElement('p');h.className='hst-h';h.textContent='Drive straight (Technic Hub gyro)';bx.appendChild(h);
    var a=lgDsChs(),tk=lgTracks(),op=a.map(function(i){return [i,tagOf(i)+' \u00b7 '+(C.ch[i].name||'Channel')]}),send=function(){save();if(S.connected) sendHallCfg();bx._k=''};
    bx.appendChild(lgSel('Drive straight',[[0,'Off'],[1,'On']],g.ds,function(v){g.ds=+v===1?1:0;send();toast(g.ds?(lgTracks()?'Drive straight on: the hub keeps the model on its heading while both tracks go the same way.':'Choose two track channels on the Technic Hub.'):'Drive straight off.',4000);lgBoxPaint()}));
    if(op.length<2){var e=document.createElement('p');e.className='note';e.textContent='Drive straight needs two motor channels on the Technic Hub, one for each track.';bx.appendChild(e);return}
    var lr=tk||[a[0],a[1]],ord=function(f){return op.filter(function(o){return o[0]===f}).concat(op.filter(function(o){return o[0]!==f}))};
    bx.appendChild(lgSel('Left track',ord(lr[0]),lr[0],function(v){g.dl=+v;if(g.dl===lr[1]) g.dr=lr[0];send();lgBoxPaint()}));
    bx.appendChild(lgSel('Right track',ord(lr[1]),lr[1],function(v){g.dr=+v;if(g.dr===lr[0]) g.dl=lr[1];send();lgBoxPaint()}));
    bx.appendChild(lgSel('Correction',[[1,'Gentle'],[2,'Normal'],[3,'Strong']],g.dk,function(v){g.dk=+v||2;send()}));
    // where the model points against the heading it started on, and which track the hub speeds up
    var s0=(lr[0]/PER)|0,d=lgInf(linkSlots().indexOf(s0)),ds=d&&Array.isArray(d.ds)?d.ds:null,on=!!(S.connected&&ds&&ds[0]===1),err=on?Math.round(+ds[1]||0):0,side=on?ds[2]:0;
    var t=on?(err?Math.abs(err)+'\u00b0 '+(err>0?'right':'left')+' of the start':'On the start heading'):!S.connected?'Not connected':!g.ds?'Drive straight is off':'Holds the heading while both tracks go the same way';
    var sm=on?(side>0?'Correcting: right track a little faster':side<0?'Correcting: left track a little faster':'No correction needed'):d&&d.hd==null&&S.connected?'Waiting for the gyro reading':'The start heading is set when you push both tracks';
    var ang=Math.max(-60,Math.min(60,err))*Math.PI/180,nx=(32+24*Math.sin(ang)).toFixed(1),ny=(32-24*Math.cos(ang)).toFixed(1);
    var hd=document.createElement('div');hd.className='lg-hd';hd.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#0c1a11" stroke="#2b303a" stroke-width="2"/>'+
      '<line x1="32" y1="5" x2="32" y2="14" stroke="#59606c" stroke-width="2"/><path d="M32 32 L32 8" stroke="#59606c" stroke-width="2" stroke-dasharray="3 3"/>'+
      '<path d="M32 32 L'+nx+' '+ny+'" stroke="#ffd84a" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#ffd84a"/></svg><div><b></b><small></small></div>';
    hd.querySelector('b').textContent=t;hd.querySelector('small').textContent=sm;bx.appendChild(hd);
    var n=document.createElement('p');n.className='note';n.textContent='Only while you push both tracks the same way. Turning with the sticks works as before, and the new heading becomes the one it holds.';bx.appendChild(n)}

  // ---- 9 · LEGO remote 88010 as a controller: + and − drive a channel while held, red stops it, green runs a job ----
  function lgrO(){var r=store.prefs.lgr;if(!r||typeof r!=='object') r=store.prefs.lgr={a:'',n:'',l:-1,r:-1,g:'estop',on:false};return r}
  var LGR={st:2,find:false,held:{},bat:-1};
  function lgrCh(port){var r=lgrO(),c=port===0?r.l:r.r;if(c>=0&&isActive(c)) return c;var a=activeIdx();return a.length>port?a[port]:-1}
  window.onLegoRemote=function(kind,port){
    if(kind==='state'){LGR.st=+port;if(LGR.st===2) lgrRelease();lgrPaint();if(LGR.st===1){toast('LEGO remote connected.',2000);feedback('ok')}return}
    if(kind==='button'){var j=lgrO().g;if(j&&window.mk6PadAct) window.mk6PadAct(j,0,'LEGO remote');return}
    var c=lgrCh(port);if(c<0) return;
    if(kind==='kup'||kind==='kdown'){if(!S.connected||S.estop) return;noteInput();LGR.held[c]=1;setT(c,kind==='kup'?100:-100,true)}
    else if(kind==='kstop'||kind==='krel'){if(LGR.held[c]){delete LGR.held[c];setT(c,0,true)}}
  };
  function lgrRelease(){Object.keys(LGR.held).forEach(function(c){setT(+c,0,true)});LGR.held={}}
  document.addEventListener('visibilitychange',function(){if(document.hidden) lgrRelease()});
  function lgrConnect(on){var r=lgrO();r.on=!!on&&!!r.a;save();try{NB&&NB.remoteConnect&&NB.remoteConnect(r.on?r.a:'')}catch(_){}LGR.st=r.on?0:2;lgrPaint()}
  function lgrPaint(){
    var bx=$('#lgRemBox');if(!bx) return;var r=lgrO(),nat=!!(NB&&NB.remoteConnect);
    try{var q=NB&&NB.remoteState?JSON.parse(NB.remoteState()||'{}'):{};if(q.st!=null) LGR.st=q.st;LGR.bat=q.bat>=0?q.bat:-1}catch(_){}
    var key=[nat,r.a,r.n,r.l,r.r,r.g,LGR.st,LGR.bat,LGR.find,!!bx._keys,activeIdx().map(function(i){return tagOf(i)+C.ch[i].name}).join()].join('|');if(bx._k===key&&!LGR.find) return;
    if(bx.contains(document.activeElement)&&document.activeElement.tagName==='SELECT') return;bx._k=key;
    // build 295 (pro sketch 9, Azim's own picture of the remote): the remote, what each key does, then Change keys opens the old controls
    bx.innerHTML='<div class="p2">'+p2RemHtml(r,nat,LGR.st,LGR.bat,LGR.find)+'</div>';
    var w=document.createElement('div');w.className='lgr p2rx';w.hidden=!bx._keys&&!LGR.find;bx.querySelector('.p2rem .pxi').appendChild(w);
    bx.querySelector('.p2rem').addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-rm]');if(!t) return;var k=t.getAttribute('data-rm');feedback('tap');
      if(k==='keys'){bx._keys=!bx._keys;bxReset();lgrPaint()}else if(k==='find') lgrFind(!LGR.find);else if(k==='on') lgrConnect(true);
      else if(k==='con') toast('The remote is connected. Change keys has Disconnect.',2500)});
    var kb=bx.querySelector('[data-rm="keys"]');if(kb) kb.setAttribute('aria-expanded',String(!w.hidden));
    var st=document.createElement('p');st.className='gpe-cap';
    st.textContent=!nat?'The LEGO remote works in the Android app.':!r.a?'No remote chosen yet. Tap Find remote, then press the remote\u2019s green button so its light blinks.':
      (r.n||'LEGO remote')+' \u00b7 '+r.a+' \u00b7 '+(LGR.st===1?'connected'+(LGR.bat>=0?' \u00b7 battery '+LGR.bat+'%':''):LGR.st===0?'connecting\u2026':'not connected');
    w.appendChild(st);
    var rw=document.createElement('div');rw.className='rec-row';
    var fb=document.createElement('button');fb.type='button';fb.className='btn';fb.textContent=LGR.find?'Stop':'Find remote';fb.disabled=!nat;
    fb.addEventListener('click',function(){lgrFind(!LGR.find)});rw.appendChild(fb);
    if(r.a&&nat){var cb=document.createElement('button');cb.type='button';cb.className='btn';cb.textContent=LGR.st===2?'Connect':'Disconnect';cb.addEventListener('click',function(){lgrConnect(LGR.st===2)});rw.appendChild(cb)}
    w.appendChild(rw);
    if(LGR.find){var ul=document.createElement('ul');ul.className='v2-ins';var d0={list:[]};try{d0=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d0}catch(_){}
      var rs=(d0.list||[]).filter(function(x){return lgIsRemote(x)});
      if(!rs.length){var e=document.createElement('li');e.textContent='Looking for a LEGO remote. Press its green button so the light blinks, and hold it close.';ul.appendChild(e)}
      rs.forEach(function(x){var li=document.createElement('li');li.className='hub';li.tabIndex=0;li.setAttribute('role','button');var b=document.createElement('b');b.textContent=(x.n||'LEGO remote')+' \u00b7 '+x.a;li.appendChild(b);
        var sm=document.createElement('small');sm.textContent=x.r+' dBm \u00b7 tap to use';li.appendChild(sm);
        li.addEventListener('click',function(){var o=lgrO();o.a=x.a;o.n=String(x.n||'').replace(/[\u0000-\u001f<>]/g,'').slice(0,14);lgrFind(false);lgrConnect(true)});ul.appendChild(li)});
      w.appendChild(ul)}
    var ch=[[-1,'Auto']].concat(activeIdx().map(function(i){return [i,tagOf(i)+' \u00b7 '+C.ch[i].name]}));
    var rows=document.createElement('div');rows.className='gpe-rows';
    rows.appendChild(lgSel('Left + / \u2212',ch,r.l,function(v){r.l=+v;save()}));
    rows.appendChild(lgSel('Right + / \u2212',ch,r.r,function(v){r.r=+v;save()}));
    rows.appendChild(lgSel('Green button',(window.mk6PadActs||[['','Nothing'],['estop','E-Stop']]),r.g,function(v){r.g=v;save()}));
    w.appendChild(rows);
    var n=document.createElement('p');n.className='note';n.textContent='Hold + or \u2212 to run the channel forward or back; let go or press red to stop it. Auto uses the first two channels of the model.';w.appendChild(n);
  }
  // the remote advertises LEGO hub kind 0x42
  function lgIsRemote(x){var m=/0397:\s*[0-9A-F]{2}\s+([0-9A-F]{2})/i.exec(String(x&&x.m||''));return !!m&&parseInt(m[1],16)===0x42||/handset/i.test(String(x&&x.n||''))}
  var lgrScanT=0;
  function lgrFind(on){LGR.find=!!on;clearInterval(lgrScanT);lgrScanT=0;
    try{if(on){if(NB&&NB.scanStart) NB.scanStart()}else if(NB&&NB.scanStop) NB.scanStop()}catch(_){}
    if(on) lgrScanT=setInterval(function(){if(!LGR.find){clearInterval(lgrScanT);return}bxReset();lgrPaint()},1000);
    bxReset();lgrPaint()}
  function bxReset(){var b=$('#lgRemBox');if(b) b._k=''}
  // reconnect a chosen remote when the app starts, and keep its panel fresh while the Gamepad screen is open
  setTimeout(function(){var r=lgrO();if(r.on&&r.a) lgrConnect(true);else lgrPaint()},1500);
  // build 332 (speed): whether the box is on screen comes from an IntersectionObserver (no measuring every 3 s)
  var lgrVis=null;try{var lgrBx=$('#lgRemBox');if(lgrBx&&window.IntersectionObserver){lgrVis=false;new IntersectionObserver(function(es){var v=es[es.length-1].isIntersecting;if(v&&!lgrVis) lgrPaint();lgrVis=v}).observe(lgrBx)}}catch(_){lgrVis=null}
  setInterval(function(){if(document.hidden) return;var b=$('#lgRemBox');if(!b) return;if(lgrVis===null?b.offsetParent!==null:lgrVis) lgrPaint()},3000);

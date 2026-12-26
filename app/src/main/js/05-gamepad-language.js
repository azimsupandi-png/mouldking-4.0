  // ---- Gamepad button mapping ----
  var BTN_NAMES={0:'✕ Cross',1:'○ Circle',2:'□ Square',3:'△ Triangle',4:'L1',5:'R1',10:'L3',11:'R3',12:'D-pad up',13:'D-pad down',14:'D-pad left',15:'D-pad right'};
  // translated text, safe while the language table is still loading
  function mapT(t){try{return tr2(t)}catch(e){return t}}
  // dial selectors the mapping offers: one set per selector on the board, and never fewer than a saved mapping uses
  function gpSwN(){return (C.board||[]).filter(function(it){return it&&it.k==='w'&&isActive(it.c)&&isActive(it.d)}).length}
  function gpDialN(){var n=(C.board||[]).filter(function(it){return it&&it.k==='rs'}).length;
    Object.keys(C.pad.map||{}).forEach(function(b){var m=/^r[png]:(\d)$/.exec(C.pad.map[b]);if(m) n=Math.max(n,+m[1]+1)});return Math.max(1,n)}
  var GPM_N=-1;
  function gpPosN(){return window.mk6PosItems?window.mk6PosItems().map(function(it){return it.c+(it.lbl||'')}).join(','):''}
  window.mk6GpMapBoard=function(){var n=gpDialN()+'/'+gpSwN()+'/'+gpPosN();if(n!==GPM_N) buildGpMap()};
  function gpActCh(a){return /^[frlt]\d/.test(a||'')?+a.slice(1):-1}
  // hub 4.0 (proportional) sends 7 power steps; a channel's Max power under 100% never reaches the 7th
  // (with Scale to Max too: the full travel then ends at Max power, still under step 7)
  function gpIs40(ch){var sl=Math.floor(ch/PER);return !!(C.hubT&&C.hubT[sl]===4)}
  function gpRowPaint(row){
    var b=row.dataset.b,a=C.pad.map[b]||'',ch=gpActCh(a),lb=row.querySelector('.pmlb'),sel=row.querySelector('.pms select');
    var lt=ch>=0&&!!C.ch[ch]&&C.ch[ch].kind==='light';if(lb) lb.classList.toggle('on',lt);if(sel) sel.classList.toggle('haslb',lt);
    var px=row.querySelector('.pmx');if(!px) return;
    var warn=ch>=0&&!lt&&C.ch[ch]&&gpIs40(ch)&&isActive(ch)&&(C.ch[ch].max||100)<100&&/^[fr]/.test(a);
    var wk=warn?ch+':'+C.ch[ch].max:'';if(px._w!==wk){px._w=wk;
      var wv=px.querySelector('.pmwarn');if(wv) wv.remove();
      if(warn){var d=document.createElement('div');d.className='pmwarn';
        d.appendChild(document.createTextNode('⚠ '+mapT('Max power')+' '+tagOf(ch)+' '+C.ch[ch].max+'% · '+mapT('hub 4.0 never reaches step 7')+' '));
        var fx=document.createElement('button');fx.type='button';fx.className='pmfix';fx.textContent=mapT('Fix');
        fx.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();C.ch[ch].max=100;save();try{syncChannel(ch)}catch(_){}
          Array.prototype.forEach.call(document.querySelectorAll('#gpMap .pm'),gpRowPaint);toast(tagOf(ch)+' · '+mapT('Max power')+' 100%')});
        d.appendChild(fx);px.appendChild(d)}}
    px.hidden=!px.firstChild;
  }
  // live line under a pressed button's row (called each frame while the Gamepad page is open)
  window.mk6GpRowLive=function(){
    Array.prototype.forEach.call(document.querySelectorAll('#gpMap .pm'),function(row){
      var b=row.dataset.b,a=C.pad.map[b]||'',ch=gpActCh(a),px=row.querySelector('.pmx');if(!px) return;
      var on=ch>=0&&C.ch[ch]&&isActive(ch)&&(GP.mb[b]||(GP.rl&&GP.rl[b])||(GP.ah&&GP.ah[b]));
      var lv=px.querySelector('.pml');
      if(!on){if(lv){lv.remove();px.hidden=!px.firstChild}return}
      var v=Math.round(+(rt.o[ch]!=null&&C.ch[ch].kind!=='light'?rt.o[ch]:rt.t[ch])||0),av=Math.min(100,Math.abs(v));
      if(!lv){lv=document.createElement('div');lv.className='pml';lv.innerHTML='<b class="pmlt"></b><span class="pmlb2"><i></i></span><b class="pmlv"></b><span class="pmls"></span>';px.prepend(lv);px.hidden=false}
      var tx=tagOf(ch)+' '+(v<0?'▼':'▲');if(lv._t!==tx){lv._t=tx;lv.querySelector('.pmlt').textContent=tx}
      var bi=lv.querySelector('i'),w=av+'%';if(bi.style.width!==w){bi.style.width=w;bi.style.background=av>75?'#E24B4A':av>40?'#EF9F27':'#1D9E75'}
      var pv=av+'%';if(lv._v!==pv){lv._v=pv;lv.querySelector('.pmlv').textContent=pv}
      var ss=lv.querySelector('.pmls'),stp=gpIs40(ch)&&C.ch[ch].kind!=='light'?Math.min(7,Math.floor(av/100*7+1e-9)):-1,sk=String(stp);
      if(ss._k!==sk){ss._k=sk;if(stp<0) ss.innerHTML='';else{var h='';for(var i=0;i<7;i++) h+='<i class="'+(i<stp?(i<4?'g':i<6?'y':'r'):'')+'"></i>';ss.innerHTML=h+'<em>4.0 · '+stp+'/7</em>'}}
    });
  };
  function buildGpMap(){
    var box=$('#gpMap');if(!BTN_NAMES||!box||!box.appendChild) return;
    box.innerHTML='';GPM_N=gpDialN()+'/'+gpSwN()+'/'+gpPosN();
    PAD_BTNS.forEach(function(b){
      var row=document.createElement('label');row.className='pm';
      var nm=document.createElement('span');nm.textContent=BTN_NAMES[b];
      var sel=document.createElement('select');
      var o=document.createElement('option');o.value='';o.textContent='Nothing';sel.appendChild(o);
      o=document.createElement('option');o.value='z';o.textContent='Stop all channels';sel.appendChild(o);
      o=document.createElement('option');o.value='R';o.textContent='Record / stop recording';sel.appendChild(o);
      o=document.createElement('option');o.value='P';o.textContent='Play / stop replay';sel.appendChild(o);
      activeIdx().forEach(function(i){
        var op=document.createElement('option');op.value='l'+i;op.textContent=tagOf(i)+' · '+C.ch[i].name+mapT(C.ch[i].kind==='light'?' light on/off':' on/off');sel.appendChild(op);
        op=document.createElement('option');op.value='t'+i;op.textContent=tagOf(i)+' · '+C.ch[i].name+mapT(' Turbo (hold)');sel.appendChild(op);
      });
      activeIdx().forEach(function(i){
        [['f','forward'],['r','reverse']].forEach(function(d){
          var op=document.createElement('option');op.value=d[0]+i;op.textContent=tagOf(i)+' · '+C.ch[i].name+mapT(' '+d[1]);sel.appendChild(op);
        });
      });
      // one set per dial selector on the board (the first keeps the old values rp / rn / rg)
      var nsel=gpDialN();
      for(var sj=0;sj<nsel;sj++) [['rp','previous position'],['rn','next position'],['rg','on/off']].forEach(function(d){
        var op=document.createElement('option');op.value=d[0]+(sj?':'+sj:'');op.textContent=nsel>1?mapT('Dial selector')+' '+(sj+1)+': '+mapT(d[1]):mapT('Dial selector: '+d[1]);sel.appendChild(op);
      });
      // each switch (SPDT) on the board: flip it A → B → (centre off) → A
      (C.board||[]).filter(function(it){return it&&it.k==='w'&&isActive(it.c)&&isActive(it.d)}).forEach(function(it,wj){
        var op=document.createElement('option');op.value='w:'+wj;op.textContent=mapT('Switch')+' '+tagOf(it.c)+' / '+tagOf(it.d)+': '+mapT('flip');sel.appendChild(op)});
      // build 260: send each turret (swing) or winch on the board to P1, P2 or P3; Cruise on/off; Eco › Normal › Sport
      (window.mk6PosItems?window.mk6PosItems():[]).forEach(function(it,pj){var nm0=tagOf(it.c)+' · '+(it.lbl||C.ch[it.c].name||mapT(it.k==='wn'?'Winch':'Turret'));
        [0,1,2].forEach(function(p){var op=document.createElement('option');op.value='q:'+pj+':'+p;op.textContent=nm0+': '+mapT('go to')+' P'+(p+1);sel.appendChild(op)})});
      [['cz','Cruise on/off'],['md','Next drive mode (Eco › Normal › Sport)']].forEach(function(q){var op=document.createElement('option');op.value=q[0];op.textContent=mapT(q[1]);sel.appendChild(op)});
      C.seq.forEach(function(q){var op=document.createElement('option');op.value='s:'+q.id;op.textContent='Run: '+q.name;sel.appendChild(op)});
      var cur=C.pad.map[b]||'';
      // a job that points at a hub no longer in the model is kept (it comes back with the hub), shown as unavailable
      if(cur&&!Array.prototype.some.call(sel.options,function(x){return x.value===cur})){
        if(/^(s:|q:)/.test(cur)){delete C.pad.map[b];cur=''}
        else{var ox=document.createElement('option');ox.value=cur;ox.textContent=mapT('Unavailable (hub not in this model)');sel.appendChild(ox)}}
      sel.value=cur;
      // button type for channel forward/reverse: Hold (default), Toggle, PingPong, Accelerator
      var tys=document.createElement('select');tys.className='pmt';tys.setAttribute('aria-label',BTN_NAMES[b]+' button type');
      [['','Hold'],['t','Toggle'],['p','PingPong'],['a','Accelerator'],['s10','Step 10%'],['s25','Step 25%'],['s50','Step 50%']].forEach(function(q){var op=document.createElement('option');op.value=q[0];op.textContent=q[1];tys.appendChild(op)});
      tys.value=C.pad.mt[b]||'';
      var tyShow=function(){tys.hidden=!/^[fr]\d/.test(sel.value)};tyShow();
      tys.addEventListener('change',function(){releasePad();if(tys.value) C.pad.mt[b]=tys.value; else delete C.pad.mt[b];save();v2GpDraw()});
      sel.addEventListener('change',function(){
        releasePad();
        if(sel.value) C.pad.map[b]=sel.value; else delete C.pad.map[b];
        if(!/^[fr]\d/.test(sel.value)) delete C.pad.mt[b];
        tyShow();save();
      });
      // a light channel shows a bulb in its box; under the row: live power while pressed, hub 4.0 steps and warnings
      var ps=document.createElement('span');ps.className='pms';ps.appendChild(sel);
      ps.insertAdjacentHTML('beforeend','<svg class="pmlb" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>');
      var pw=document.createElement('span');pw.className='pmw';pw.appendChild(ps);pw.appendChild(tys);
      var px=document.createElement('div');px.className='pmx';px.hidden=true;
      row.dataset.b=b;row.appendChild(nm);row.appendChild(pw);row.appendChild(px);box.appendChild(row);
      gpRowPaint(row);
      sel.addEventListener('change',function(){gpRowPaint(row)});
    });
  }

  buildGpMap();
  // L1 + button shortcuts (Gamepad › L1 shortcuts)
  var CMB_BTNS=[0,1,2,3,5,12,13,14,15];
  function cmbT(x){try{return tr2(x)}catch(e){return x}}
  function buildGpCmb(){
    var box=$('#gpCmb');if(!box) return;box.innerHTML='';C.pad.cmb=C.pad.cmb||{};
    CMB_BTNS.forEach(function(b){
      var row=document.createElement('label');row.className='pm';
      var nm=document.createElement('span');nm.textContent='L1 + '+cmbT(BTN_NAMES[b]);
      var sel=document.createElement('select');
      [['','Nothing'],['mn','Next model'],['mp','Previous model'],['md','Next drive mode'],['z','Stop all channels'],['R','Record / stop recording']].forEach(function(q){var o=document.createElement('option');o.value=q[0];o.textContent=cmbT(q[1]);sel.appendChild(o)});
      (C.seq||[]).forEach(function(q){var o=document.createElement('option');o.value='s:'+q.id;o.textContent=cmbT('Run')+': '+q.name;sel.appendChild(o)});
      var cur=C.pad.cmb[b]||'';if(cur&&!Array.prototype.some.call(sel.options,function(x){return x.value===cur})){delete C.pad.cmb[b];cur=''}
      sel.value=cur;
      sel.addEventListener('change',function(){releasePad();if(sel.value) C.pad.cmb[b]=sel.value; else delete C.pad.cmb[b];save()});
      var pw=document.createElement('span');pw.className='pmw';pw.appendChild(sel);row.appendChild(nm);row.appendChild(pw);box.appendChild(row)});
  }
  buildGpCmb();
  window.mk6GpCmb=buildGpCmb;

  // ---- Gamepad (browser Gamepad API; standard mapping) ----
  var GP={on:[false,false],trig:false,btn:{},stat:'',had:false,hold:{},mb:{},vk:{}};
  /* Build 260 · two gamepads at once. Each pad has its own settings in the model: C.pad (pad 1) and C.pad2 (pad 2, off
     until switched on). The pad being read uses GP (its own state) and C.pad (its own settings) while it is read, so all
     the gamepad code below works for either. Pad 2's sticks drive the board's 3rd and 4th sticks unless they are set
     straight to channels. While the Gamepad page shows pad 2's settings, C.pad and C.pad2 trade places (PSWC = that model),
     so every screen on the page edits pad 2; the saved model always keeps pad 1 in pad. */
  var GPS=[GP,{on:[false,false],trig:false,btn:{},stat:'',had:false,hold:{},mb:{},vk:{},vs:{}}],PSLOT=0,PSWC=null,PINW=false;
  function padSwapped(){return PSWC!==null&&PSWC===C}
  // the pad whose settings the Gamepad page shows (0 or 1)
  function padEditSlot(){return padSwapped()?1:0}
  window.mk6PadEdit=function(k){
    k=k===1?1:0;
    // asked while a pad is being read (an L1 shortcut switched the model): do it just after
    if(PINW){setTimeout(function(){window.mk6PadEdit(k)},0);return}
    // a model left showing pad 2 (the model was switched): put its pads back
    if(PSWC&&PSWC!==C){var o=PSWC,t0=o.pad;o.pad=o.pad2;o.pad2=t0;PSWC=null}
    if(padEditSlot()===k) return;
    releasePadAll();
    if(!C.pad2) C.pad2={on:false,dead:12,ru:10,rd:0,trig:-1,map:{},mt:{},cmb:{},rs:{a:-1,b:-1,mx:false},ls:{a:-1,b:-1,mx:false}};
    var t=C.pad;C.pad=C.pad2;C.pad2=t;PSWC=k?C:null;GPS[0].stat='';GPS[1].stat='';
    try{buildGpMap()}catch(_){}try{buildGpCmb()}catch(_){}try{syncSettings()}catch(_){}try{v2GpDraw()}catch(_){}
  };
  window.mk6PadEditSlot=padEditSlot;
  // the saved store keeps pad 1 in pad and pad 2 in pad2, whichever the page is showing
  window.mk6PadSer=function(h,k,v){if(PSWC&&h===PSWC){if(k==='pad') return PSWC.pad2;if(k==='pad2') return PSWC.pad}return v};
  // settings of physical pad k (0 or 1)
  function padCfg(k){var sw=padSwapped();return k?(sw?C.pad:C.pad2):(sw?C.pad2:C.pad)}
  function releasePadAll(){[0,1].forEach(function(k){var cf=padCfg(k);if(!cf) return;padWith(k,cf,releasePad)})}
  // runs fn as pad k: its own state in GP and its settings in C.pad
  function padWith(k,cf,fn){var C0=C,keep=C0.pad,g0=GP,s0=PSLOT,w0=PINW;GP=GPS[k];PSLOT=k;C0.pad=cf;PINW=true;
    try{return fn()}finally{if(C0.pad===cf) C0.pad=keep;GP=g0;PSLOT=s0;PINW=w0}}
  // L3 / R3 sent straight from Android (MainActivity) for controllers whose stick buttons never reach the gamepad API
  // buttons Android passes on itself, per source (b = keys like L3 / R3, h = D-pad hat axes, k = D-pad keys): a button is
  // down while any source holds it, so one source letting go (Android cancels its D-pad keys) does not end a held press
  GP.vs={};
  window.mk6PadKey=function(i,d,src){var k=src||'b';(GP.vs[k]=GP.vs[k]||{})[i]=!!d;
    var any=false;Object.keys(GP.vs).forEach(function(q){if(GP.vs[q][i]) any=true});GP.vk[i]=any;
    if(d) noteInput();if(d&&typeof window.v2GpPress==='function') window.v2GpPress(i)};
  // the first few D-pad presses go to the connection log with where they came from and how long they were held
  var DPN=['up','down','left','right'],DPL={};
  function dpLog(g){for(var i=12;i<16;i++){var pb=g.buttons[i],api=!!(pb&&(pb.pressed||pb.value>.5)),h=!!(GP.vs.h&&GP.vs.h[i]),k=!!(GP.vs.k&&GP.vs.k[i]);
    var q=DPL[i]=DPL[i]||{n:0,t:0,s:''},dn=api||h||k;
    if(dn&&!q.t){q.t=performance.now();q.s=''}
    if(dn){if(api&&q.s.indexOf('page')<0) q.s+=' page';if(h&&q.s.indexOf('hat')<0) q.s+=' hat';if(k&&q.s.indexOf('keys')<0) q.s+=' keys'}
    if(!dn&&q.t){var ms=Math.round(performance.now()-q.t);q.t=0;if(q.n<3){q.n++;try{NB&&NB.logNote&&NB.logNote('Gamepad D-pad '+DPN[i-12]+': held '+ms+' ms, from'+(q.s||' nothing'))}catch(_){}}}}}
  // Android splits some controllers (PS4 / PS5) into several gamepads: the controller itself, its
  // touchpad and its motion sensors. Use the controller: never the touchpad or the sensors when the
  // controller is there, then a standard mapping, then a full set of buttons.
  function padScore(g){return (/touchpad|motion sensor/i.test(g.id||'')?0:4)+(g.mapping==='standard'?2:0)+((g.buttons||[]).length>=16?1:0)}
  function padList(){try{var l=navigator.getGamepads?navigator.getGamepads():[],o=[];for(var i=0;i<l.length;i++) if(l[i]&&l[i].connected) o.push(l[i]);return o}catch(e){return []}}
  // the gamepad in use as the phone reports it
  // build 260: pad 1 is the best pad as before; pad 2 the next real controller (never a touchpad or motion sensor)
  function padPick(){
    var best=null,bs=-1,l=padList().filter(function(g){return !padStale(g)});
    l.forEach(function(g){var s=padScore(g);if(s>bs){bs=s;best=g}});
    var sec=null;if(best) l.forEach(function(g){if(g!==best&&g.index!==best.index&&padScore(g)>=4&&(!sec||g.index<sec.index)) sec=g});
    return [best,sec];
  }
  // the pad being read, or (outside a read) the pad whose settings the Gamepad page shows
  function padRaw(){return padPick()[PSLOT||padEditSlot()]}
  // the gamepad in use as the app reads it: with this pad's taught layout and stick calibration applied (see padView)
  function padInfo(){return padView(padRaw())}
  // what the two sticks drive on the board, in board order: joysticks (each stick of a double stick counts) and XY pads
  function gpTargets(){
    if(C.layout!=='board'||typeof BD_GP==='undefined') return [];
    // pad 2 drives the board's 3rd and 4th sticks
    return BD_GP.filter(function(t){return t.el.isConnected}).slice(PSLOT*2);
  }
  function padDz(v,d){var a=Math.abs(+v||0);return a<d?0:(v<0?-1:1)*Math.min(1,(a-d)/(1-d))}
  function releasePad(){
    var bp=gpTargets();
    for(var k=0;k<2;k++) if(GP.on[k]){GP.on[k]=false;if(stickOn(k?C.pad.rs:C.pad.ls)) applyStickCh(k?C.pad.rs:C.pad.ls,0,0); else if(bp[k]) bp[k].go(0,0); else if(!PSLOT) applyStick(k,0,0)}
    if(GP.tb) Object.keys(GP.tb).forEach(function(b){var q=GP.tb[b];setT(q.c,q.p,false);S.turbo[q.c]=false;delete GP.tb[b]});
    if(GP.trig){GP.trig=false;if(C.pad.trig>=0) setT(C.pad.trig,0,false)}
    Object.keys(GP.hold).forEach(function(b){setT(GP.hold[b],0,false);delete GP.hold[b]});
    GP.rl={};GP.sl=[null,null];GP.sd=[null,null];
  }
  function padEdge(g,n){
    var b=g.buttons[n],down=!!(b&&(b.pressed||b.value>0.5)),was=!!GP.btn[n];
    GP.btn[n]=down;if(down&&!was&&window.v2GpPress&&PSLOT===padEditSlot()) try{window.v2GpPress(n)}catch(_){}
    return down&&!was;
  }
  function padStatus(g){
    var t=!g?(PSLOT?'No second gamepad found. Pair it in Android Bluetooth settings, then press any button.':'No gamepad found. Pair it in Android Bluetooth settings, then press any button.')
      :(C.pad.on?'● '+tr2('Active')+' · '+tr2('connected'):'Connected but switched off');
    if(t!==GP.stat){GP.stat=t;gpStat.textContent=t;
      var nm=$('#gpName'),bx=$('#gpBox');if(nm) nm.textContent=!g?tr2('No gamepad'):(/054c|sony|wireless controller|dualshock/i.test(g.id)?tr2('PS4 gamepad'):String(g.id).replace(/\s*\(.*$/,'').slice(0,32)||tr2('Gamepad'));
      if(bx) bx.classList.toggle('on',!!g&&C.pad.on);var hw=$('#gpHow');if(hw) hw.hidden=!!g}
  }
  function padCombo(a){
    if(a.charAt(0)==='s'){if(!S.estop) runSeq(a.slice(2));return}
    if(a==='z'){if(!plkA()&&!S.estop) pgZeroFree();return}
    if(a==='R'){recToggleDash();return}
    if(a==='md'){var lm=store.prefs.lim||[],ci=0;for(var i=0;i<lm.length;i++) if(lm[i]&&lm[i].l===C.limit) ci=i;var nb=document.getElementById('limP'+((ci+1)%Math.max(1,lm.length)));if(nb) nb.click();return}
    if(a==='mn'||a==='mp'){var ps=store.profiles||[];if(ps.length<2) return;var k=0;ps.forEach(function(p,i){if(p.id===store.active) k=i});
      var np=ps[(k+(a==='mn'?1:-1)+ps.length)%ps.length];releasePad();switchProfile(np.id);var sel=document.getElementById('prof');if(sel) sel.value=np.id;toast(tr2('Model')+': '+(np.name||''),1500);feedback('ok')}
  }
  // ramp-up time in ms for held buttons and sticks (0 = straight to full)
  function padRu(){return Math.max(0,Math.min(30,+C.pad.ru||0))*100}
  function padRd(){return Math.max(0,Math.min(30,+C.pad.rd||0))*100}
  var DIAL_RE=/^r([png])(?::(\d))?$/;
  function padPoll(){
    var pk=padPick();
    padWith(0,padCfg(0),function(){padPoll1(padView(pk[0]))});
    var c2=padCfg(1);
    if(c2&&c2.on&&pk[1]) padWith(1,c2,function(){padPoll1(padView(pk[1]))});
    else if(c2) padWith(1,c2,function(){GPS[1].raw=null;if(GPS[1].had){GPS[1].had=false;if(c2.on) feedback('lost')}releasePad()});
    // the Gamepad page's status line is about the pad whose settings it shows
    // build 267: also the stick pictures (dead-zone ring, knobs) when pad 2 is off or not found, so its Stick dead zone shows at once
    var es=padEditSlot();if(es&&!(c2&&c2.on&&pk[1])) padWith(1,c2,function(){var g2=padView(pk[1]);if(!(c2&&c2.on)) padStatus(g2);if(typeof V2!=='undefined'&&V2&&V2.v==='m-pad') gpxLive(g2)});
  }
  // ---- build 360: gamepad buttons in programs ----
  // GPS[k].raw = {button: down} of pad k at its last read; null when there is no pad, it is switched off, or it is being taught
  function qKeyDn(b){return GPS.some(function(q){return !!q.raw&&(b===99?Object.keys(q.raw).some(function(n){return q.raw[n]}):!!q.raw[b])})}
  // why a program cannot use the gamepad now ('' = it can)
  function padWhy(){if(GPS.some(function(q){return !!q.raw})) return '';if(!padPick()[0]) return 'No gamepad. Pair it in Android Bluetooth settings, then press any button on it.';
    return (CAL&&CAL.st)||(TCH&&TCH.on)?'The gamepad is being set up.':'The gamepad is switched off in Settings, Gamepad.'}
  // a button a running program uses belongs to the program: what it drives on the board rests until the program has ended and the button is
  // let go. Jobs that stop things (Stop all, Play / Stop, start or stop a program) always work.
  function padMine(b,dn){var R=S.play&&S.play.pg,u=!!R&&!!R.pad&&(R.pad.indexOf(+b)>=0||R.pad.indexOf(99)>=0);GP.pgk=GP.pgk||{};if(u) GP.pgk[b]=1;else if(!dn) delete GP.pgk[b];return !!GP.pgk[b]}
  function padStopJob(a){return a==='z'||a==='P'||a.charAt(0)==='s'}
  function padPoll1(g){
    GP.raw=null;
    var ed=PSLOT===padEditSlot();
    if(ed) padStatus(g);
    if(ed&&typeof V2!=='undefined'&&V2&&V2.v==='m-pad') gpxLive(g);
    if(!!g!==GP.had){GP.had=!!g;if(g){feedback('ok');if(S.connected) lkArm()} else{feedback('lost');GP.mb={};GP.vk={};GP.vs={}}}
    if(g&&!store.prefs.padSeen){store.prefs.padSeen=true;save()}
    // while the sticks are being calibrated or a pad is being taught, the gamepad drives nothing
    if(!g||!C.pad.on||(CAL&&CAL.st)||(TCH&&TCH.on)){releasePad();return}
    dpLog(g);
    GP.raw={};QKEYS.forEach(function(q){var i=+q[1],x=g.buttons[i];if(i<99) GP.raw[i]=!!((x&&(x.pressed||x.value>.5))||GP.vk[i])});var held={};Object.keys(GP.raw).forEach(function(i){held[i]=padMine(i,GP.raw[i])});
    // the D-pad drives the board's D-pad widget for any direction that has no job of its own
    GP.dw=GP.dw||{};
    var dpw=C.layout==='board'?bdW.filter(function(q){return q.dpd&&q.dpd.bs.u&&q.dpd.bs.u.isConnected})[0]:null;
    [[12,'u'],[13,'d'],[14,'l'],[15,'r']].forEach(function(q){var i=q[0],x=g.buttons[i],dn=!!((x&&(x.pressed||x.value>.5))||GP.vk[i]);
      var l1h=!!(g.buttons[4]&&(g.buttons[4].pressed||g.buttons[4].value>.5)),mine=dpw&&!held[i]&&!(C.pad.map||{})[i]&&!(l1h&&C.pad.cmb&&C.pad.cmb[i]);
      if(mine&&dn!==!!GP.dw[i]) dpw.dpd.pad(q[1],dn);
      else if(!mine&&GP.dw[i]&&dpw) dpw.dpd.pad(q[1],false);
      GP.dw[i]=mine&&dn});
    // every mapping button moves the highlight on the Gamepad page when pressed (not only the D-pad)
    GP.hl=GP.hl||{};
    if(window.v2GpPress&&ed) PAD_BTNS.forEach(function(b){var x=g.buttons[b],dn=!!(x&&(x.pressed||x.value>.5));if(dn&&!GP.hl[b]) try{window.v2GpPress(b)}catch(_){}GP.hl[b]=dn});
    if(padEdge(g,8)) setEstop(true,'gamepad');
    if(padEdge(g,9)) setEstop(false);
    var m=C.pad.map||{};
    // L1 + button shortcuts: while L1 is held those buttons do their shortcut, not their own job; with any shortcut set, L1 is the shortcut key only
    var cmb=C.pad.cmb||{},hasC=Object.keys(cmb).length>0,l1=hasC&&!!(g.buttons[4]&&(g.buttons[4].pressed||g.buttons[4].value>.5));
    GP.cb=GP.cb||{};
    if(hasC) Object.keys(cmb).forEach(function(b){var pb=g.buttons[+b],dn=l1&&(!!(pb&&(pb.pressed||pb.value>.5))||!!GP.vk[b]),was=!!GP.cb[b];GP.cb[b]=dn;if(dn&&!was&&(!held[b]||padStopJob(cmb[b]))){noteInput();padCombo(cmb[b])}});
    Object.keys(m).forEach(function(b){
      var a=m[b],pb=g.buttons[+b],down=!!(pb&&(pb.pressed||pb.value>0.5))||!!GP.vk[b],was=!!GP.mb[b];
      if(hasC&&(b==='4'||(l1&&cmb[b])||GP.cb[b])) down=false;
      if(held[b]&&!padStopJob(a)) down=false;
      GP.mb[b]=down;
      if(down) noteInput();
      var dm=DIAL_RE.exec(a);
      if(dm){
        if(down&&!was&&!S.estop&&!plkA()){
          var rw0=bdW.filter(function(q){return q.rsd&&q.rsd.k.isConnected})[+(dm[2]||0)];
          if(rw0){
            var rd1=rw0.rsd;
            if(dm[1]==='g'){rd1.tog();feedback('hold')}
            else rd1.mv(Math.max(0,Math.min(rd1.n-1,rd1.cur()+(dm[1]==='n'?1:-1))));
          }
        }
      }
      else if(a.indexOf('w:')===0){
        if(down&&!was&&!S.estop&&!plkA()){
          var sw0=bdW.filter(function(q){return q.spdt&&q.spdt.sw.isConnected})[+a.slice(2)];
          if(sw0){var sp0=sw0.spdt,pc=sp0.pos();sp0.set(pc==='a'?'b':pc==='b'?(sp0.it.mid?'':'a'):'a')}
        }
      }
      else if(a.indexOf('q:')===0){
        if(down&&!was&&!S.estop&&!plkA()&&window.mk6PosGo){var qm=/^q:(\d):([0-2])$/.exec(a);if(qm) window.mk6PosGo(+qm[1],+qm[2])}
      }
      else if(a==='cz'){if(down&&!was&&!S.estop&&!plkA()&&window.mk6Cruise) window.mk6Cruise()}
      else if(a==='md'){if(down&&!was) padCombo('md')}
      else if(a.charAt(0)==='s'){if(down&&!was) runSeq(a.slice(2))}
      else if(a==='z'){if(down&&!was&&!plkA()&&!S.estop) pgZeroFree()}
      else if(a==='R'){if(down&&!was) recToggleDash()}
      else if(a==='P'){if(down&&!was){if(S.play) stopPlay(true); else startPlay(null,{loop:S.loop})}}
      else if(a.charAt(0)==='l'){
        var lc=+a.slice(1);
        // on / off without changing what the channel is (a motor channel goes to full power)
        if(down&&!was&&isActive(lc)&&!S.estop&&!plkA()) setT(lc,rt.t[lc]!==0?0:(C.ch[lc].kind==='light'?C.ch[lc].bright:100),false)
      }
    });
    if(S.estop||plkA()){releasePad();return}
    Object.keys(m).forEach(function(b){
      var a=m[b],c0=a.charAt(0);
      if(c0==='t'){
        var tch=+a.slice(1);if(!isActive(tch)) return;
        GP.tb=GP.tb||{};
        if(GP.mb[b]&&!GP.tb[b]&&!plkC(tch)){GP.tb[b]={c:tch,p:rt.t[tch]};S.turbo[tch]=true;setT(tch,rt.t[tch]<0?-100:100,false)}
        else if(!GP.mb[b]&&GP.tb[b]){var q0=GP.tb[b];delete GP.tb[b];setT(q0.c,q0.p,false);S.turbo[q0.c]=false}
        return;
      }
      if(c0!=='f'&&c0!=='r') return;
      if(DIAL_RE.test(a)) return;
      var ch=+a.slice(1);
      if(!isActive(ch)) return;
      var ty=C.pad.mt&&C.pad.mt[b],dn=!!GP.mb[b];GP.pv=GP.pv||{};var pv=!!GP.pv[b];GP.pv[b]=dn;var sg=c0==='f'?1:-1;
      if(ty==='t'){if(dn&&!pv) setT(ch,rt.t[ch]!==0?0:sg*100,false);return}
      // build 260 · Step: each press moves the power one step (10, 25 or 50%) up (forward) or down (reverse) and it stays there;
      // Stop all channels (or E-Stop) brings it back to 0
      if(ty&&ty.charAt(0)==='s'){if(dn&&!pv){var stp=+ty.slice(1)||25,cv=+rt.t[ch]||0,nv=Math.max(-100,Math.min(100,Math.round((cv+sg*stp)/stp)*stp));
        if(Math.abs(nv)<1) nv=0;setT(ch,nv,false);feedback('tap');toast(tagOf(ch)+' '+(nv>0?'+':'')+nv+'%',900)}return}
      if(ty==='p'){if(dn&&!pv){GP.pd=GP.pd||{};if(rt.t[ch]>0){setT(ch,0,false);GP.pd[b]=-1}else if(rt.t[ch]<0){setT(ch,0,false);GP.pd[b]=1}else setT(ch,(GP.pd[b]||sg)*100,false)}return}
      if(ty==='a'){var nw=performance.now();GP.at=GP.at||{};var dt=Math.min(.2,(nw-(GP.at[b]||nw))/1000);GP.at[b]=nw;var v=rt.t[ch];GP.ah=GP.ah||{};
        // Accelerator: 1 s to full power while held, 1 s back to 0 after
        if(dn) v=sg*Math.min(100,Math.abs(v)+100*dt);else if(GP.ah[b]) v=Math.abs(v)<=100*dt?0:v-Math.sign(v)*100*dt;
        if(dn||GP.ah[b]) setT(ch,Math.round(v),false);GP.ah[b]=dn||v!==0;return}
      // Hold: power rises from 0 to full over the ramp-up time (Gamepad › Ramp up), straight back to 0 on release
      GP.hs=GP.hs||{};
      if(GP.mb[b]){var ru=padRu(),nw2=performance.now();
        // pressed again while easing off: carry on up from where it is
        if(!pv||GP.hs[b]===undefined){GP.hs[b]=nw2-(GP.rl&&GP.rl[b]?Math.abs(rt.t[ch])/100*ru:0);if(GP.rl) delete GP.rl[b]}
        var hv=ru>0?Math.min(100,Math.round(100*(nw2-GP.hs[b])/ru)):100;setT(ch,sg*hv,false);GP.hold[b]=ch}
      else{delete GP.hs[b];
        // Ramp down: back to 0 over the ramp-down time (Gamepad › Ramp down), or straight away
        if(GP.hold[b]!==undefined){var rdn=padRd(),nw4=performance.now();GP.rl=GP.rl||{};
          if(rdn>0){if(!GP.rl[b]) GP.rl[b]={c:GP.hold[b],v:rt.t[GP.hold[b]],t0:nw4};var q4=GP.rl[b],f4=1-(nw4-q4.t0)/rdn;if(f4>0){setT(q4.c,Math.round(q4.v*f4),false);return}}
          delete GP.rl[b];setT(GP.hold[b],0,false);delete GP.hold[b]}}
    });
    var d=C.pad.dead/100, ax=g.axes||[];
    var xs=[[padDz(ax[0],d),padDz(ax[1],d)],[padDz(ax[2],d),padDz(ax[3],d)]];
    // ramp up: a stick pushed from the centre reaches its full value over the ramp-up time
    var ru2=padRu(),nw3=performance.now();GP.ss=GP.ss||[null,null];
    xs.forEach(function(v,k){if(!v[0]&&!v[1]){GP.ss[k]=null;return}if(GP.ss[k]===null) GP.ss[k]=nw3;
      var f=ru2>0?Math.min(1,(nw3-GP.ss[k])/ru2):1;if(f<1){v[0]*=f;v[1]*=f}});
    var bp=gpTargets();
    var stOn=[stickOn(C.pad.ls),stickOn(C.pad.rs)];
    var n=(bp.length>1||stOn[1])?2:1;
    for(var k=0;k<n;k++){
      var x=xs[k][0],y=-xs[k][1],act=x!==0||y!==0;
      if(act) noteInput();
      // Ramp down: a stick let go eases back to the centre over the ramp-down time
      GP.sl=GP.sl||[null,null];GP.sd=GP.sd||[null,null];var hold=false;
      if(act){GP.sl[k]=[x,y];GP.sd[k]=null}
      else if(GP.on[k]&&GP.sl[k]&&padRd()>0){var nw5=performance.now();if(!GP.sd[k]) GP.sd[k]=nw5;var f5=1-(nw5-GP.sd[k])/padRd();
        if(f5>0){x=GP.sl[k][0]*f5;y=GP.sl[k][1]*f5;hold=true}else{GP.sl[k]=null;GP.sd[k]=null}}
      if(act||GP.on[k]){
        if(stOn[k]) applyStickCh(k?C.pad.rs:C.pad.ls,x,y);
        else if(bp[k]){if(!bp[k].busy()) bp[k].go(x,y)}
        else if(!PSLOT) applyStick(k,x,y)
      }
      GP.on[k]=act||hold;
    }
    if(C.pad.trig>=0&&isActive(C.pad.trig)){
      var rt_=g.buttons[7]?g.buttons[7].value:0, lt_=g.buttons[6]?g.buttons[6].value:0;
      if(held[6]||held[7]) rt_=lt_=0;
      var tv=rt_-lt_; if(Math.abs(tv)<0.05) tv=0;
      if(tv!==0) noteInput();
      if(tv!==0||GP.trig) setT(C.pad.trig,tv*100,false);
      GP.trig=tv!==0;
    }
  }
  if(typeof window.addEventListener==='function') window.addEventListener('gamepaddisconnected',function(e){if(GP.gone&&e&&e.gamepad) delete GP.gone[String(e.gamepad.index)];releasePad()});
  // Android saw a controller go (switched off, flat, out of range): let go of every pad output now, without waiting for the
  // page's own gamepaddisconnected, which can come late or never (BrickController 2 #251). Until the page catches up, a pad
  // that still shows the same old input is ignored, so a stick held as the pad went cannot drive again; new input brings it back.
  function padStale(g){return !!GP.gone&&Object.prototype.hasOwnProperty.call(GP.gone,String(g.index))&&GP.gone[String(g.index)]===g.timestamp}
  window.mk6NativePadGone=function(){var st={};padList().forEach(function(g){st[String(g.index)]=g.timestamp});GP.gone=st;GPS.forEach(function(q){q.raw=null;q.vk={};q.vs={}});releasePad()};
  // a controller came (back): the start-up safety lock, when the app has one, asks for the sticks to be centred first
  window.mk6NativePadAdded=function(){if(typeof window.mk6ArmLock==='function') try{window.mk6ArmLock()}catch(_){}};
  // ---- Calibrate sticks (idea from msmiyels/move-hub-pad, MIT: rest position and range measured per axis) ----
  // A worn stick rests a little off centre (the model creeps) or stops short of full. Per pad (by its id) the rest centre
  // and the low / high of each axis are measured once; each stick value is then taken from the centre and spread over the
  // measured range on its side, clamped to -1..1, before the dead zone and the rest of the gamepad handling.
  function calAx(v,c,lo,hi){var d=v-c,sp=d>=0?hi-c:c-lo;if(!(sp>=.15)) sp=d>=0?1-c:1+c;if(!(sp>.05)) return 0;return Math.max(-1,Math.min(1,d/sp))}
  function padCalOf(g){var m=store.prefs.padCal;return (g&&m&&typeof g.id==='string'&&m.hasOwnProperty(g.id))?m[g.id]:null}
  function padMapOf(g){var m=store.prefs.padMap;return (g&&m&&typeof g.id==='string'&&m.hasOwnProperty(g.id))?m[g.id]:null}
  // a button taught from an axis: a trigger or D-pad axis gives 0..1 between its rest and pressed values;
  // a hat (rest outside -1..1, or a step in between such as -0.43) counts only at the value it was taught with
  function padAxBtn(v,r,p){if(Math.abs(r)>1.01||Math.abs(p)<.9) return Math.abs(v-p)<.12?1:0;var s=p-r;if(Math.abs(s)<.2) return 0;return Math.max(0,Math.min(1,(v-r)/s))}
  // raw pad -> what the rest of the app reads: a taught pad (Other pad › Teach) is translated to the standard layout,
  // raw index by raw index; the stick axes get this pad's calibration. A pad with neither is used as it is.
  function padView(g){
    if(!g) return g;var pc=padCalOf(g),pm=padMapOf(g);if(!pc&&!pm) return g;
    var ax=g.axes||[],bs=g.buttons||[],a=[],b=[],i;
    var cal=function(j,k){var x=+ax[j]||0;return (pc&&k<4&&j<pc.c.length)?calAx(x,pc.c[j],pc.lo[j],pc.hi[j]):x};
    if(pm){
      for(i=0;i<4;i++){var e=pm.a[i];a.push(e?Math.max(-1,Math.min(1,cal(e[0],i)*e[1])):0)}
      for(i=0;i<17;i++){var q=pm.b[i],v=0;if(q){if(q[0]===0){var rb=bs[q[1]];v=rb?Math.max(+rb.value||0,rb.pressed?1:0):0}else v=padAxBtn(+ax[q[1]]||0,q[2],q[3])}b.push({pressed:v>.5,value:v})}
    }else{for(i=0;i<ax.length;i++) a.push(cal(i,i));b=bs}
    return {id:g.id,index:g.index,connected:g.connected,mapping:pm?'standard':g.mapping,axes:a,buttons:b,raw:g};
  }
  var CAL={st:'',tm:0,t0:0,id:'',n:0,sum:[],c:[],lo:[],hi:[]};
  function gpCalMsg(t){v2T($('#gpCalMsg'),mapT(t))}
  function gpCalPaint(){
    var g=padRaw(),has=!!padCalOf(g),go=$('#gpCalGo'),sv=$('#gpCalSave'),rs=$('#gpCalReset'),ax=$('#gpCalAx');if(!go) return;
    v2T(go,mapT(CAL.st?'Cancel':'Calibrate sticks'));
    if(sv.hidden!==(CAL.st!=='move')) sv.hidden=CAL.st!=='move';
    if(rs.hidden!==(!!CAL.st||!has)) rs.hidden=!!CAL.st||!has;
    if(ax.hidden!==!CAL.st) ax.hidden=!CAL.st;
    v2T($('#gpCalSt'),mapT(!g?'No gamepad.':has?'Calibrated for this gamepad.':'Not calibrated: the sticks are read as they are.'));
  }
  function gpCalStop(t){clearInterval(CAL.tm);CAL.tm=0;CAL.st='';if(t) gpCalMsg(t);gpCalPaint()}
  function gpCalTick(){
    var g=padRaw();if(!g||g.id!==CAL.id){gpCalStop('The gamepad was lost. Try again.');return}
    var a=[].slice.call(g.axes||[],0,16).map(function(v){return +v||0}),now=performance.now(),f=function(v){return (v<0?'':'+')+v.toFixed(2)};
    if(CAL.st==='rest'){a.forEach(function(v,i){CAL.sum[i]=(CAL.sum[i]||0)+v});CAL.n++;
      if(now-CAL.t0>=1000&&CAL.n>=5){CAL.c=CAL.sum.map(function(s){return s/CAL.n});CAL.lo=CAL.c.slice();CAL.hi=CAL.c.slice();CAL.st='move';
        gpCalMsg('Now move both sticks all the way round, two or three times. Then tap Save.');gpCalPaint()}}
    else if(CAL.st==='move') a.forEach(function(v,i){if(i<CAL.c.length){if(v<CAL.lo[i]) CAL.lo[i]=v;if(v>CAL.hi[i]) CAL.hi[i]=v}});
    var el=$('#gpCalAx');if(el){var t=a.slice(0,4).map(function(v,i){return mapT('axis')+' '+i+'  '+f(v)+(CAL.st==='move'?'   '+mapT('centre')+' '+f(CAL.c[i])+'   '+f(CAL.lo[i])+' … '+f(CAL.hi[i]):'')}).join('\n');if(el.textContent!==t) el.textContent=t}
  }
  function gpCalStart(){
    if(CAL.st){gpCalStop('Calibration cancelled. Nothing was changed.');return}
    if(TCH.on) gpTchStop();
    var g=padRaw();if(!g){toast(mapT('No gamepad found. Pair it in Android Bluetooth settings, then press any button.'));return}
    releasePad();CAL={st:'rest',tm:setInterval(gpCalTick,50),t0:performance.now(),id:g.id,n:0,sum:[],c:[],lo:[],hi:[]};
    gpCalMsg('Leave both sticks at rest: measuring the centre…');gpCalPaint();feedback('tap');
  }
  function gpCalSave(){
    if(CAL.st!=='move') return;
    var n=Math.min(4,CAL.c.length),moved=false;for(var i=0;i<n;i++) if(CAL.hi[i]-CAL.lo[i]>=.5) moved=true;
    if(!moved){gpCalMsg('Move the sticks all the way round first, then tap Save.');feedback('warn');return}
    var r=function(a){return a.map(function(v){return Math.max(-1,Math.min(1,Math.round(v*1000)/1000))})},m=store.prefs.padCal;
    if(!m||typeof m!=='object') m=store.prefs.padCal={};
    delete m[CAL.id];m[CAL.id]={c:r(CAL.c),lo:r(CAL.lo),hi:r(CAL.hi)};
    var ks=Object.keys(m);while(ks.length>8) delete m[ks.shift()];
    save();gpCalStop('Saved: the sticks of this gamepad are calibrated.');feedback('ok');
    try{window.mk6Celebrate&&window.mk6Celebrate()}catch(_){}
  }
  function gpCalReset(){
    var g=padRaw(),m=store.prefs.padCal;if(!g||!m||!m.hasOwnProperty(g.id)) return;
    delete m[g.id];save();gpCalMsg('Calibration removed: the sticks are read as they are.');gpCalPaint();feedback('ok');
  }
  (function(){var go=$('#gpCalGo');if(!go) return;go.addEventListener('click',gpCalStart);$('#gpCalSave').addEventListener('click',gpCalSave);$('#gpCalReset').addEventListener('click',gpCalReset);gpCalPaint()})();
  // ---- Other pad › Teach (ideas from NextGTI/ble-rc-controller, MIT: a step for each control in groups, live signals;
  // and move-hub-pad: measure from rest). The app reads pads by the standard layout (PS4 / PS5 fit it); an Xbox, 8BitDo
  // or cheap pad may report its buttons and sticks at other places. Each control is asked for in turn: the first button or
  // axis that moves from where it rested is taken, the step ends when it is let go. Saved per pad id, used whenever it connects.
  var TEACH=[['Face buttons','b',0,'Bottom face button (✕ / A)'],['Face buttons','b',1,'Right face button (○ / B)'],['Face buttons','b',2,'Left face button (□ / X)'],['Face buttons','b',3,'Top face button (△ / Y)'],
    ['Shoulders and triggers','b',4,'Left shoulder (L1 / LB)'],['Shoulders and triggers','b',5,'Right shoulder (R1 / RB)'],['Shoulders and triggers','b',6,'Left trigger (L2 / LT)'],['Shoulders and triggers','b',7,'Right trigger (R2 / RT)'],
    ['Centre buttons','b',8,'Share / Select / View (E-Stop)'],['Centre buttons','b',9,'Options / Start / Menu (Release)'],
    ['Sticks','b',10,'Press the left stick in (L3)'],['Sticks','b',11,'Press the right stick in (R3)'],['Sticks','a',0,'Push the left stick to the right'],['Sticks','a',1,'Push the left stick down'],['Sticks','a',2,'Push the right stick to the right'],['Sticks','a',3,'Push the right stick down'],
    ['D-pad','b',12,'D-pad up'],['D-pad','b',13,'D-pad down'],['D-pad','b',14,'D-pad left'],['D-pad','b',15,'D-pad right']];
  var TCH={on:false,tm:0,i:0,id:'',rest:null,cand:null,res:{b:{},a:{}}};
  function tchBv(x){return x?Math.max(+x.value||0,x.pressed?1:0):0}
  function tchF(v){return (v<0?'':'+')+(+v||0).toFixed(2)}
  function tchLive(g){var el=$('#gpTchLive');if(!el) return;var on=[];(g.buttons||[]).forEach(function(x,i){var v=tchBv(x);if(v>.1) on.push(i+(v<1?'('+v.toFixed(2)+')':''))});
    var t=mapT('buttons')+': '+(on.join(' ')||'-')+'\n'+mapT('axes')+': '+[].map.call(g.axes||[],function(v,i){return i+'='+tchF(v)}).join('  ');if(el.textContent!==t) el.textContent=t}
  function tchN(){return Object.keys(TCH.res.b).length+Object.keys(TCH.res.a).length}
  function gpTchPaint(){
    var go=$('#gpTchGo');if(!go) return;var g=padRaw(),pm=padMapOf(g),w=$('#gpTch'),st=TEACH[TCH.i];
    var hd=function(e,v){if(e&&e.hidden!==v) e.hidden=v},ds=function(e,v){if(e&&e.disabled!==v) e.disabled=v};
    hd(w,!TCH.on);hd($('#gpTchBtns'),TCH.on);hd($('#gpTchDel'),!pm);
    var n=pm?Object.keys(pm.b).length+Object.keys(pm.a).length:0;
    v2T($('#gpTchSt'),!g?mapT('No gamepad.'):pm?mapT('This pad uses its taught layout')+' ('+n+' '+mapT('controls')+').':g.mapping==='standard'?mapT('Standard layout: most pads need nothing here.'):mapT('This pad has no standard layout: teach it so its buttons do the right jobs.'));
    if(!TCH.on) return;
    v2T($('#gpTchG'),st?mapT(st[0])+' · '+(TCH.i+1)+' / '+TEACH.length:mapT('Done'));
    v2T($('#gpTchQ'),st?mapT(st[1]==='a'?st[3]:'Press and let go: '+st[3]):mapT('Taught')+' '+tchN()+' / '+TEACH.length+'. '+mapT('Save to use this layout whenever this pad connects.'));
    var c=TCH.cand;v2T($('#gpTchN'),c?mapT(c.t?'Found axis':'Found button')+' '+c.i+' · '+mapT('let go to go on'):st?mapT('Nothing on the pad? Tap Skip.'):'');
    ds($('#gpTchBack'),TCH.i===0);hd($('#gpTchSkip'),!st);hd($('#gpTchSave'),!!st);ds($('#gpTchSave'),!tchN());
  }
  function gpTchStop(){clearInterval(TCH.tm);TCH.tm=0;TCH.on=false;TCH.cand=null;gpTchPaint()}
  function gpTchSnap(g){return {b:[].map.call(g.buttons||[],tchBv),a:[].map.call(g.axes||[],function(v){return +v||0})}}
  function gpTchDone(){
    var st=TEACH[TCH.i],c=TCH.cand,r=TCH.rest.a[c.i]||0,k=String(st[2]),rd=function(v){return Math.round(v*1000)/1000};
    if(st[1]==='a') TCH.res.a[k]=[c.i,c.pk-r>=0?1:-1];
    else TCH.res.b[k]=c.t?[1,c.i,rd(r),rd(c.pk)]:[0,c.i];
    TCH.cand=null;TCH.i++;feedback('tap');gpTchPaint();
  }
  function gpTchTick(){
    var g=padRaw();if(!g||g.id!==TCH.id){gpTchStop();toast(mapT('The gamepad was lost. Teach it again when it is back.'));return}
    tchLive(g);var st=TEACH[TCH.i];if(!st) return;
    var bs=g.buttons||[],ax=g.axes||[],c=TCH.cand,k;
    if(!c){
      // the first control that moves from rest: a button (button steps only), else the axis that moved most
      if(st[1]==='b') for(k=0;k<bs.length;k++) if(tchBv(bs[k])>.5&&(TCH.rest.b[k]||0)<.3){c={t:0,i:k};break}
      if(!c){var bi=-1,bd=.5;for(k=0;k<ax.length;k++){var d=Math.abs((+ax[k]||0)-(TCH.rest.a[k]||0));if(d>bd){bd=d;bi=k}}if(bi>=0) c={t:1,i:bi,pk:+ax[bi]||0}}
      if(c){TCH.cand=c;gpTchPaint()}
      return;
    }
    if(c.t===0){if(tchBv(bs[c.i])<.2) gpTchDone();return}
    var v=+ax[c.i]||0,r=TCH.rest.a[c.i]||0;if(Math.abs(v-r)>Math.abs(c.pk-r)) c.pk=v;
    if(Math.abs(v-r)<.25) gpTchDone();
  }
  function gpTchStart(){
    var g=padRaw();if(!g){toast(mapT('No gamepad found. Pair it in Android Bluetooth settings, then press any button.'));return}
    if(CAL.st) gpCalStop('');releasePad();clearInterval(TCH.tm);
    TCH={on:true,tm:setInterval(gpTchTick,50),i:0,id:g.id,rest:gpTchSnap(g),cand:null,res:{b:{},a:{}}};tchLive(g);gpTchPaint();feedback('tap');
  }
  function gpTchSave(){
    if(!TCH.on||TEACH[TCH.i]||!tchN()) return;
    var m=store.prefs.padMap;if(!m||typeof m!=='object') m=store.prefs.padMap={};
    delete m[TCH.id];m[TCH.id]={b:TCH.res.b,a:TCH.res.a};var ks=Object.keys(m);while(ks.length>8) delete m[ks.shift()];
    save();releasePad();gpTchStop();toast(mapT('Saved: this pad now uses the layout you taught.'));feedback('ok');
  }
  (function(){var go=$('#gpTchGo');if(!go) return;go.addEventListener('click',gpTchStart);
    $('#gpTchX').addEventListener('click',function(){gpTchStop();toast(mapT('Teaching cancelled. Nothing was changed.'))});
    $('#gpTchSkip').addEventListener('click',function(){if(!TCH.on||!TEACH[TCH.i]) return;var st=TEACH[TCH.i];delete TCH.res[st[1]][String(st[2])];TCH.cand=null;TCH.i++;gpTchPaint()});
    $('#gpTchBack').addEventListener('click',function(){if(!TCH.on||TCH.i<=0) return;TCH.i--;var st=TEACH[TCH.i];delete TCH.res[st[1]][String(st[2])];TCH.cand=null;gpTchPaint()});
    $('#gpTchSave').addEventListener('click',gpTchSave);
    $('#gpTchDel').addEventListener('click',function(){var g=padRaw(),m=store.prefs.padMap;if(!g||!m||!m.hasOwnProperty(g.id)) return;delete m[g.id];save();releasePad();gpTchPaint();toast(mapT('Taught layout deleted: this pad uses the standard layout again.'));feedback('ok')});
    gpTchPaint()})();
  window.mk6GpTeach=function(){return {on:TCH.on,i:TCH.i,n:TEACH.length,res:JSON.parse(JSON.stringify(TCH.res))}};
  window.mk6GpCal=function(){return {st:CAL.st,c:CAL.c.slice(),lo:CAL.lo.slice(),hi:CAL.hi.slice()}};
  // ---- Language: the app is English only (Bahasa Melayu was removed in build 194) ----
  var MS={};
  function applyLang(){
    var de=document.documentElement;if(de&&de.setAttribute) de.setAttribute('lang','en');
    try{buildGpMap()}catch(_){}
    if(typeof guideRender==='function') guideRender();
    if(window.mk6CalPaint) window.mk6CalPaint();
  }

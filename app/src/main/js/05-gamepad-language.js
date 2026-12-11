  // ---- Gamepad button mapping ----
  var BTN_NAMES={0:'✕ Cross',1:'○ Circle',2:'□ Square',3:'△ Triangle',4:'L1',5:'R1',10:'L3',11:'R3',12:'D-pad up',13:'D-pad down',14:'D-pad left',15:'D-pad right'};
  // translated text, safe while the language table is still loading
  function mapT(t){try{return tr2(t)}catch(e){return t}}
  // dial selectors the mapping offers: one set per selector on the board, and never fewer than a saved mapping uses
  function gpSwN(){return (C.board||[]).filter(function(it){return it&&it.k==='w'&&isActive(it.c)&&isActive(it.d)}).length}
  function gpDialN(){var n=(C.board||[]).filter(function(it){return it&&it.k==='rs'}).length;
    Object.keys(C.pad.map||{}).forEach(function(b){var m=/^r[png]:(\d)$/.exec(C.pad.map[b]);if(m) n=Math.max(n,+m[1]+1)});return Math.max(1,n)}
  var GPM_N=-1;
  window.mk6GpMapBoard=function(){var n=gpDialN()+'/'+gpSwN();if(n!==GPM_N) buildGpMap()};
  function gpActCh(a){return /^[frlt]\d/.test(a||'')?+a.slice(1):-1}
  // hub 4.0 (proportional) sends 7 power steps; a channel's Max power under 100% never reaches the 7th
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
    box.innerHTML='';GPM_N=gpDialN()+'/'+gpSwN();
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
      C.seq.forEach(function(q){var op=document.createElement('option');op.value='s:'+q.id;op.textContent='Run: '+q.name;sel.appendChild(op)});
      var cur=C.pad.map[b]||'';
      // a job that points at a hub no longer in the model is kept (it comes back with the hub), shown as unavailable
      if(cur&&!Array.prototype.some.call(sel.options,function(x){return x.value===cur})){
        if(/^s:/.test(cur)){delete C.pad.map[b];cur=''}
        else{var ox=document.createElement('option');ox.value=cur;ox.textContent=mapT('Unavailable (hub not in this model)');sel.appendChild(ox)}}
      sel.value=cur;
      // button type for channel forward/reverse: Hold (default), Toggle, PingPong, Accelerator
      var tys=document.createElement('select');tys.className='pmt';tys.setAttribute('aria-label',BTN_NAMES[b]+' button type');
      [['','Hold'],['t','Toggle'],['p','PingPong'],['a','Accelerator']].forEach(function(q){var op=document.createElement('option');op.value=q[0];op.textContent=q[1];tys.appendChild(op)});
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
  function padInfo(){
    var best=null,bs=-1;
    padList().forEach(function(g){var s=padScore(g);if(s>bs){bs=s;best=g}});
    return best;
  }
  // what the two sticks drive on the board, in board order: joysticks (each stick of a double stick counts) and XY pads
  function gpTargets(){
    if(C.layout!=='board'||typeof BD_GP==='undefined') return [];
    return BD_GP.filter(function(t){return t.el.isConnected});
  }
  function padDz(v,d){var a=Math.abs(+v||0);return a<d?0:(v<0?-1:1)*Math.min(1,(a-d)/(1-d))}
  function releasePad(){
    var bp=gpTargets();
    for(var k=0;k<2;k++) if(GP.on[k]){GP.on[k]=false;if(stickOn(k?C.pad.rs:C.pad.ls)) applyStickCh(k?C.pad.rs:C.pad.ls,0,0); else if(bp[k]) bp[k].go(0,0); else applyStick(k,0,0)}
    if(GP.tb) Object.keys(GP.tb).forEach(function(b){var q=GP.tb[b];setT(q.c,q.p,false);S.turbo[q.c]=false;delete GP.tb[b]});
    if(GP.trig){GP.trig=false;if(C.pad.trig>=0) setT(C.pad.trig,0,false)}
    Object.keys(GP.hold).forEach(function(b){setT(GP.hold[b],0,false);delete GP.hold[b]});
    GP.rl={};GP.sl=[null,null];GP.sd=[null,null];
  }
  function padEdge(g,n){
    var b=g.buttons[n],down=!!(b&&(b.pressed||b.value>0.5)),was=!!GP.btn[n];
    GP.btn[n]=down;if(down&&!was&&window.v2GpPress) try{window.v2GpPress(n)}catch(_){}
    return down&&!was;
  }
  function padStatus(g){
    var t=!g?'No gamepad found. Pair it in Android Bluetooth settings, then press any button.'
      :(C.pad.on?'● '+tr2('Active')+' · '+tr2('connected'):'Connected but switched off');
    if(t!==GP.stat){GP.stat=t;gpStat.textContent=t;
      var nm=$('#gpName'),bx=$('#gpBox');if(nm) nm.textContent=!g?tr2('No gamepad'):(/054c|sony|wireless controller|dualshock/i.test(g.id)?tr2('PS4 gamepad'):String(g.id).replace(/\s*\(.*$/,'').slice(0,32)||tr2('Gamepad'));
      if(bx) bx.classList.toggle('on',!!g&&C.pad.on);var hw=$('#gpHow');if(hw) hw.hidden=!!g}
  }
  function padCombo(a){
    if(a.charAt(0)==='s'){if(!S.estop) runSeq(a.slice(2));return}
    if(a==='z'){if(!S.play&&!S.estop) zeroAll();return}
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
    var g=padInfo();
    padStatus(g);
    if(typeof V2!=='undefined'&&V2&&V2.v==='m-pad') gpxLive(g);
    if(!!g!==GP.had){GP.had=!!g;if(g) feedback('ok'); else{feedback('lost');GP.mb={}}}
    if(g&&!store.prefs.padSeen){store.prefs.padSeen=true;save()}
    if(!g||!C.pad.on){releasePad();return}
    dpLog(g);
    // the D-pad drives the board's D-pad widget for any direction that has no job of its own
    GP.dw=GP.dw||{};
    var dpw=C.layout==='board'?bdW.filter(function(q){return q.dpd&&q.dpd.bs.u&&q.dpd.bs.u.isConnected})[0]:null;
    [[12,'u'],[13,'d'],[14,'l'],[15,'r']].forEach(function(q){var i=q[0],x=g.buttons[i],dn=!!((x&&(x.pressed||x.value>.5))||GP.vk[i]);
      var l1h=!!(g.buttons[4]&&(g.buttons[4].pressed||g.buttons[4].value>.5)),mine=dpw&&!(C.pad.map||{})[i]&&!(l1h&&C.pad.cmb&&C.pad.cmb[i]);
      if(mine&&dn!==!!GP.dw[i]) dpw.dpd.pad(q[1],dn);
      else if(!mine&&GP.dw[i]&&dpw) dpw.dpd.pad(q[1],false);
      GP.dw[i]=mine&&dn});
    // every mapping button moves the highlight on the Gamepad page when pressed (not only the D-pad)
    GP.hl=GP.hl||{};
    if(window.v2GpPress) PAD_BTNS.forEach(function(b){var x=g.buttons[b],dn=!!(x&&(x.pressed||x.value>.5));if(dn&&!GP.hl[b]) try{window.v2GpPress(b)}catch(_){}GP.hl[b]=dn});
    if(padEdge(g,8)) setEstop(true);
    if(padEdge(g,9)) setEstop(false);
    var m=C.pad.map||{};
    // L1 + button shortcuts: while L1 is held those buttons do their shortcut, not their own job; with any shortcut set, L1 is the shortcut key only
    var cmb=C.pad.cmb||{},hasC=Object.keys(cmb).length>0,l1=hasC&&!!(g.buttons[4]&&(g.buttons[4].pressed||g.buttons[4].value>.5));
    GP.cb=GP.cb||{};
    if(hasC) Object.keys(cmb).forEach(function(b){var pb=g.buttons[+b],dn=l1&&(!!(pb&&(pb.pressed||pb.value>.5))||!!GP.vk[b]),was=!!GP.cb[b];GP.cb[b]=dn;if(dn&&!was){noteInput();padCombo(cmb[b])}});
    Object.keys(m).forEach(function(b){
      var a=m[b],pb=g.buttons[+b],down=!!(pb&&(pb.pressed||pb.value>0.5))||!!GP.vk[b],was=!!GP.mb[b];
      if(hasC&&(b==='4'||(l1&&cmb[b])||GP.cb[b])) down=false;
      GP.mb[b]=down;
      if(down) noteInput();
      var dm=DIAL_RE.exec(a);
      if(dm){
        if(down&&!was&&!S.estop&&!S.play){
          var rw0=bdW.filter(function(q){return q.rsd&&q.rsd.k.isConnected})[+(dm[2]||0)];
          if(rw0){
            var rd1=rw0.rsd;
            if(dm[1]==='g'){rd1.tog();feedback('hold')}
            else rd1.mv(Math.max(0,Math.min(rd1.n-1,rd1.cur()+(dm[1]==='n'?1:-1))));
          }
        }
      }
      else if(a.indexOf('w:')===0){
        if(down&&!was&&!S.estop&&!S.play){
          var sw0=bdW.filter(function(q){return q.spdt&&q.spdt.sw.isConnected})[+a.slice(2)];
          if(sw0){var sp0=sw0.spdt,pc=sp0.pos();sp0.set(pc==='a'?'b':pc==='b'?(sp0.it.mid?'':'a'):'a')}
        }
      }
      else if(a.charAt(0)==='s'){if(down&&!was) runSeq(a.slice(2))}
      else if(a==='z'){if(down&&!was&&!S.play&&!S.estop) zeroAll()}
      else if(a==='R'){if(down&&!was) recToggleDash()}
      else if(a==='P'){if(down&&!was){if(S.play) stopPlay(true); else startPlay(null,{loop:S.loop})}}
      else if(a.charAt(0)==='l'){
        var lc=+a.slice(1);
        // on / off without changing what the channel is (a motor channel goes to full power)
        if(down&&!was&&isActive(lc)&&!S.estop&&!S.play) setT(lc,rt.t[lc]!==0?0:(C.ch[lc].kind==='light'?C.ch[lc].bright:100),false)
      }
    });
    if(S.estop||S.play){releasePad();return}
    Object.keys(m).forEach(function(b){
      var a=m[b],c0=a.charAt(0);
      if(c0==='t'){
        var tch=+a.slice(1);if(!isActive(tch)) return;
        GP.tb=GP.tb||{};
        if(GP.mb[b]&&!GP.tb[b]){GP.tb[b]={c:tch,p:rt.t[tch]};S.turbo[tch]=true;setT(tch,rt.t[tch]<0?-100:100,false)}
        else if(!GP.mb[b]&&GP.tb[b]){var q0=GP.tb[b];delete GP.tb[b];setT(q0.c,q0.p,false);S.turbo[q0.c]=false}
        return;
      }
      if(c0!=='f'&&c0!=='r') return;
      if(DIAL_RE.test(a)) return;
      var ch=+a.slice(1);
      if(!isActive(ch)) return;
      var ty=C.pad.mt&&C.pad.mt[b],dn=!!GP.mb[b];GP.pv=GP.pv||{};var pv=!!GP.pv[b];GP.pv[b]=dn;var sg=c0==='f'?1:-1;
      if(ty==='t'){if(dn&&!pv) setT(ch,rt.t[ch]!==0?0:sg*100,false);return}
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
        else applyStick(k,x,y)
      }
      GP.on[k]=act||hold;
    }
    if(C.pad.trig>=0&&isActive(C.pad.trig)){
      var rt_=g.buttons[7]?g.buttons[7].value:0, lt_=g.buttons[6]?g.buttons[6].value:0;
      var tv=rt_-lt_; if(Math.abs(tv)<0.05) tv=0;
      if(tv!==0) noteInput();
      if(tv!==0||GP.trig) setT(C.pad.trig,tv*100,false);
      GP.trig=tv!==0;
    }
  }
  if(typeof window.addEventListener==='function') window.addEventListener('gamepaddisconnected',function(){releasePad()});
  // ---- Language: the app is English only (Bahasa Melayu was removed in build 194) ----
  var MS={};
  function applyLang(){
    var de=document.documentElement;if(de&&de.setAttribute) de.setAttribute('lang','en');
    try{buildGpMap()}catch(_){}
    if(typeof guideRender==='function') guideRender();
    if(window.mk6CalPaint) window.mk6CalPaint();
  }

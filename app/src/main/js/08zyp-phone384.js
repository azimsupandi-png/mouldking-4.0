  /* ---------- build 384 (Azim picked sketch 7 of mk6-lakaran-setara-mocpilot): a second phone drives a part of the model ----------
     The first phone has the hubs. It shows a code (PhoneLink.java) and gives some of its controls to the other phone, which shows the same board with only
     those awake and sends the channel values of those controls 20 times a second. The first phone puts them where its own fingers would have put them, so its
     power limits, feel, E-Stop and Safety hold count for both. When no value comes for 0.7 s, or the link goes, those motors go to 0.
       second -> first: "V <time> <channel>:<value>,..."   "X" = E-Stop
       first -> second: "S {cfg, name, on: [places on the board]}"   "H {e: E-Stop, c: hub on}"   "E <time>" (from Java, for the delay)
     HST: this is the first phone, {on: page or link is up, who, set: the controls given away}. GST (01-core-models.js): this is the second one; its own model and
     its own Bluetooth rest until it leaves, and nothing of the other model is saved. */
  var HST={on:0,who:'',set:null,code:'',v:{},late:0,C:null,g:-1,pg:null},P2NO={e:1,mg:1,ag:1,hk:1,tc:1,dd:1,f:1,i:1,k:1,ro:1,ax:1,lx:1,cam:1,q:1,pv:1,di:1,vs:1};
  function p2Ch(it){var o=[];if(P2NO[it.k]) return o;chRoles(it).forEach(function(r){var c=chGet(it,r.k);if(c>=0&&isActive(c)&&o.indexOf(c)<0) o.push(c)});return o}
  function p2List(){return (C.board||[]).filter(function(it){return p2Ch(it).length})}
  function p2Key(it){return it.k+':'+p2Ch(it).join('.')}
  function p2Nm(it){var c=p2Ch(it);return it.lbl||(c.length===1?C.ch[c[0]].name:(KNAME[it.k]||C3NM[it.k]||'Control')+' '+c.map(tagOf).join(' + '))}
  function p2And(l){return l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' and '+l[l.length-1]}
  // at first: the controls that do not share a motor with the main one (the first pedals, wheel, joystick or slider of the board)
  function p2Def(){var l=p2List(),m={},main=l.filter(function(i){return /^(pd|st|j|tn|xy)$/.test(i.k)});(main.length?main:l.slice(0,1)).forEach(function(i){if(main.length&&i!==main[0]&&!/^(pd|st)$/.test(i.k)) return;p2Ch(i).forEach(function(c){m[c]=1})});
    var o=l.filter(function(i){return !p2Ch(i).some(function(c){return m[c]})});return o.length?o:l.slice(-1)}
  function p2Cur(){var k=C.p2,l=p2List();if(Array.isArray(k)){var o=l.filter(function(i){return k.indexOf(p2Key(i))>=0});if(o.length) return o}return p2Def()}
  function p2Say(){return p2And(HST.set.map(p2Nm))||'Nothing yet'}
  function p2Own(){var o={};(HST.set||[]).forEach(function(i){p2Ch(i).forEach(function(c){o[c]=1})});return o}

  // ---- the first phone ----
  function hsZero(all){Object.keys(p2Own()).forEach(function(c){c=+c;if(!all&&isLight(c)) return;if(HST.v[c]){HST.v[c]=0;setT(c,0)}});if(all) HST.v={}}
  function hsSend(){var cf=shCfg({cfg:C});delete cf.photo;delete cf.rec;delete cf.cab;delete cf.cabp;cf.seq=[];var on=HST.set.map(function(i){return C.board.indexOf(i)});HST.C=C;HST.g=hsSig();NB.phoneSend('S '+JSON.stringify({cfg:cf,name:profLbl(activeProfile()),on:on}));hsHb();p2Dim()}
  function hsSig(){return JSON.stringify([C.board,C.hubs,C.hubT,C.ch.map(function(c){return [c.name,c.kind]})])}
  function hsHb(){NB.phoneSend('H '+JSON.stringify({e:S.estop?1:0,c:S.connected?1:0}))}
  function hsEvent(w,d){
    if(w==='ready'){HST.code=d;hsPaint()}
    else if(w==='join'){HST.who=(d||'Phone').slice(0,24);HST.v={};HST.late=0;feedback('ok');hsSend();toast(HST.who+' is in. It drives '+p2Say()+'.',4500);hsPaint();clearInterval(HST.iv);HST.iv=setInterval(hsBeat,300)}
    else if(w==='line'){if(d.charAt(0)==='V') hsVals(d);else if(d==='X'&&!S.estop){setEstop(true,'the second phone');hsHb()}}
    else if(w==='late'){HST.late=1;hsZero()}else if(w==='ok') HST.late=0;
    else if(w==='end'){var n=HST.who;clearInterval(HST.iv);hsZero(true);HST.who='';HST.late=0;p2Dim();if(n){feedback('warn');toast(d==='bye'||d==='you'?n+' has left. Its motors are at 0.':'The link with '+n+' is lost. Its motors are at 0.',5000)}if(!HST.pg) hsStop();else hsPaint()}
    else if(w==='fail'){HST.code='';HST.err=phWhy(d);hsPaint()}else if(w==='locked') toast('Five wrong codes. Here is a new one.',4000)}
  // "V t c:v,c:v": only channels that it was given, only while the hub is on and nothing here holds the motors
  function hsVals(l){var a=l.split(' ')[2],own=p2Own();if(!a||HST.late||S.estop||!S.connected||C!==HST.C) return;a.split(',').forEach(function(x){var q=x.split(':'),c=+q[0],v=Math.round(+q[1]);if(!own[c]||!isFinite(v)) return;v=Math.max(-100,Math.min(100,v));if(v!==(HST.v[c]||0)||v&&rt.t[c]!==v){HST.v[c]=v;setT(c,v)}})}
  function hsBeat(){if(!HST.who) return;if(C!==HST.C){var n=HST.who;hsZero(true);NB.phoneDrop();toast('The model was changed, so '+n+' has left.',4500);return}
    if(hsSig()!==HST.g&&!bdEditing){hsZero(true);HST.set=p2Cur();hsSend();hsPaint()}else hsHb()}
  function hsStart(){HST.on=1;HST.set=p2Cur();HST.err='';HST.code='';PHO.on=hsEvent;NB.phoneHost('',phMe())}
  function hsStop(){if(!HST.on) return;clearInterval(HST.iv);if(HST.who) hsZero(true);HST.on=0;HST.who='';PHO.on=null;phStop();p2Dim();p2Tile()}
  function hsPick(done){var l=p2List(),s=qSheet('What the second phone drives','qsd p2s');
    l.forEach(function(it){var b=p3Btn('p4-r p4-tg','<b></b><i></i>',function(){var k=HST.set.indexOf(it);if(k>=0){if(HST.set.length<2){toast('It needs one control at least.');return}HST.set.splice(k,1)}else HST.set.push(it);feedback('tap');C.p2=HST.set.map(p2Key);save();b.setAttribute('aria-checked',String(HST.set.indexOf(it)>=0))});b.setAttribute('role','switch');b.setAttribute('aria-checked',String(HST.set.indexOf(it)>=0));$('b',b).textContent=p2Nm(it);s.in.appendChild(b)});
    s.show(function(){s.close()});new MutationObserver(function(m,o){if(!s.ov.isConnected){o.disconnect();done()}}).observe(document.body,{childList:true})}

  // ---- the page: the code, who is in, or the box for the code of the other phone ----
  function p2Open(type){if(!phHas()){toast('A second phone works in the Android app.',3500);return}if(GST.on){gsLeave();return}
    var o=pg4('p4Phone','Second phone',profLbl(activeProfile())),tog=p3Btn('p3-sv p2-have','',function(){feedback('tap');side(!o.ty)});o.bar.appendChild(tog);HST.pg=o;
    o.done=function(){HST.pg=null;if(!HST.who) hsStop();p2Tile()};
    var side=function(ty){o.ty=ty;tog.textContent=ty?'Show my code':'I have a code';o.sub.textContent=ty?'Drive the model of another phone':profLbl(activeProfile());o.bd.textContent='';o.bd.classList.toggle('p2-t',ty);if(ty){if(!HST.who) hsStop();typeIn(o)}else{if(!HST.on) hsStart();hsPaint()}};
    side(!!type)}
  function hsPaint(){var o=HST.pg;p2Tile();if(!o||o.ty) return;var c=HST.code?HST.code.split(' ')[0]:'',q=nwEl('div','p2-qr'),r=nwEl('div','p2-r');
    r.appendChild(nwEl('p','p2-p',HST.err||'On the other phone, scan this or type the code.'));if(!HST.err){var k=nwEl('div','p2-c');k.setAttribute('aria-label','Code '+c);k.innerHTML=(c||'      ').split('').map(function(x){return '<i>'+x+'</i>'}).join('');r.appendChild(k)}
    else r.appendChild(p3Btn('p3-pri','<span>Try again</span>',function(){hsStop();hsStart();hsPaint()}));
    var w=nwEl('div','p2-w'),sel=p3Btn('p2-n','<span class="p2-i'+(HST.who?' on':'')+'">'+icoSvg('p2ph')+'</span><span><b></b><small></small></span>',function(){feedback('tap');hsPick(function(){if(HST.who){hsZero(true);hsSend()}hsPaint()})},'Choose what it drives');$('b',sel).textContent=HST.who||'Waiting for a phone';$('small',sel).textContent=p2Say();w.appendChild(sel);
    w.appendChild(HST.who?p3Btn('p3-b p2-s','Stop',function(){feedback('tap');NB.phoneDrop()}):p3Btn('p3-b p2-s','Change',function(){sel.click()}));r.appendChild(w);r.appendChild(nwEl('div','p4-n p2-nt','Both phones on the same Wi-Fi. If the link is lost, its motors stop.'));
    o.bd.textContent='';o.bd.appendChild(q);o.bd.appendChild(r);if(c) libLoad('vendor/qrcode.min.js','qrcode',function(lib){if(!lib||!q.isConnected) return;var qr=lib(0,'M');qr.addData(phUrl(HST.code),'Byte');qr.make();q.innerHTML=qr.createSvgTag({cellSize:4,margin:0,scalable:true})});else q.hidden=!!HST.err}
  function typeIn(o){var bx=nwEl('div','p2-r p2-in');bx.innerHTML='<p class="p2-p">Type the six numbers that the other phone shows under Second phone.</p><input class="p2-k" inputmode="numeric" pattern="[0-9]*" maxlength="7" autocomplete="off" aria-label="Code" placeholder="000 000"><p class="qs-e" role="alert"></p>';
    var i=$('input',bx),er=$('.qs-e',bx),go=p3Btn('p3-pri','<span>Join</span>',function(){var c=i.value.replace(/\D/g,'');if(c.length!==6){er.textContent='The code has six numbers.';return}try{i.blur()}catch(_){}join(c)}),join=function(c){er.textContent='Looking for the other phone\u2026';go.disabled=true;phTake('',0,c,function(e){go.disabled=false;if(e) er.textContent=e;else o.shut()})};
    i.addEventListener('input',function(){var d=i.value.replace(/\D/g,'').slice(0,6);i.value=d.length>3?d.slice(0,3)+' '+d.slice(3):d;er.textContent=''});i.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Enter') go.click()});
    bx.appendChild(go);bx.appendChild(p3Btn('p3-b p2-sc',icoSvg('shqr')+'Scan the code',function(){mk6QrScan()}));bx.appendChild(nwEl('div','p4-n p2-nt','You see the board of the other phone and drive the controls that it gives you. Your own models stay as they are.'));o.bd.appendChild(bx)}
  function p2Tile(){var b=$('#dtPhone');if(b) v2T(b.querySelector('small'),GST.on?'Driving along':HST.who||'')}

  // ---- the second phone ----
  // 383's phJoined is called when the other side lets this phone drive
  function phJoined(done){PHO.on=function(w,d){if(w==='line'){if(d.charAt(0)==='S'){try{gsEnter(JSON.parse(d.slice(2)))}catch(e){mk6Err('Second phone',String(e&&e.message||e));phStop();done('Could not show that model. Update MK6 Console on both phones.');return}var f=done;done=function(){};f('')}
        else if(d.charAt(0)==='H') gsHb(JSON.parse(d.slice(2)));else if(d.charAt(0)==='E') gsEcho(+d.slice(2))}
      else if(w==='end'||w==='fail'){if(GST.on) gsLeave(d==='bye'?'The other phone has ended it.':'The link is lost. Its motors are at 0.');else{phStop();done(phWhy(''))}}};done.t=0}
  function gsEnter(m){var c=sanitizeCfg(m.cfg||{}),fresh=!GST.on;c.hubs=(m.cfg.hubs||c.hubs).slice();
    if(fresh){if(bdEditing) bdEditEnd();if(S.connected) v2Conn();saveNow();GST.C=C;GST.on=true;GST.ms=0;GST.he=0}
    stopPlay(false,['fault','the second phone was joined']);S.rec=null;zeroAll();C=c;GST.name=String(m.name||'Model').slice(0,24);GST.it=(Array.isArray(m.on)?m.on:[]).map(function(i){return C.board[i]}).filter(Boolean);GST.ch={};GST.it.forEach(function(i){p2Ch(i).forEach(function(c){GST.ch[c]=1})});
    [].forEach.call(document.querySelectorAll('.p4,.qr-sh,.sh383'),function(e){if(e.shut) e.shut();else{if(e._stop&&e.classList.contains('qr-sh')) e._stop=null;(e.closest('.pk-ov')||e).remove()}});
    syncAll();if(!S.connected){S.connected=true;hubMsg='';paintLink()}clearInterval(GST.iv);GST.iv=setInterval(gsTick,50);mk6Go('drive');gsPill();p2Dim();p2Tile();if(fresh){feedback('ok');toast('You drive '+p2And(GST.it.map(p2Nm))+' of '+GST.name+'.',4500)}}
  function gsTx(){return GST.hc===0?'Hub off':'Hub active'}
  function gsTick(){if(!GST.on||document.hidden) return;var o=[];GST.it.forEach(function(it){p2Ch(it).forEach(function(c){o.push(c+':'+(S.estop?0:Math.round(rt.t[c])||0))})});NB.phoneSend('V '+Math.round(performance.now())+' '+o.join(','));if(!document.getElementById('p2Pill')) gsPill()}
  function gsEcho(t){var d=performance.now()-t;if(!(d>=0&&d<5000)) return;GST.ms=GST.ms?GST.ms*.9+d*.1:d;var n=performance.now();if(n-(GST.pt||0)>700){GST.pt=n;gsPill()}}
  function gsHb(h){GST.he=h.e;GST.hc=h.c;if(!!h.e!==!!S.estop){GST.sy=1;setEstop(!!h.e,'the first phone');GST.sy=0}gsPill()}
  function gsPill(){var p=document.getElementById('p2Pill');if(!GST.on){if(p) p.remove();document.documentElement.classList.remove('p2on');return}
    if(!p){p=nwEl('div','');p.id='p2Pill';p.innerHTML=icoSvg('p2ph')+'<span role="status"></span>';p.appendChild(p3Btn('','Leave',function(){feedback('tap');gsLeave()}));document.body.appendChild(p);document.documentElement.classList.add('p2on')}
    v2T($('span',p),GST.hc===0?'Hub off on the first phone':'Second phone'+(GST.ms?', '+Math.round(GST.ms)+' ms':''));p.classList.toggle('no',GST.hc===0)}
  function gsLeave(why){if(!GST.on) return;clearInterval(GST.iv);phStop();zeroAll();S.connected=false;hubMsg='';if(S.estop){GST.sy=1;setEstop(false);GST.sy=0}GST.on=false;C=GST.C;GST.C=null;GST.it=[];last=null;syncAll();paintLink();gsPill();p2Dim();p2Tile();feedback(why?'warn':'ok');toast(why||'You left. This is your own model again.',4500)}
  // E-Stop on the second phone stops the model at once; only the first phone lets it go again
  (function(){var f=setEstop;setEstop=function(on,why){if(GST.on&&!GST.sy){if(on) NB.phoneSend('X');else if(GST.he){toast('Release E-Stop on the first phone.',3500);return}}return f(on,why)}})();
  // on the second phone the rest of the board sleeps; on the first one the part that it gave away
  function p2Dim(){var on=GST.on||!!HST.who;bdW.forEach(function(w){if(!w.el||!w.it) return;var z=on&&w.it.k!=='e'&&!(P2SEE[w.it.k]&&(HST.who||w.it.k==='dd'||w.it.k==='cam'||GST.ch[w.it.c]))&&(GST.on?GST.it.indexOf(w.it)<0:HST.set.indexOf(w.it)>=0);w.el.classList.toggle('p2z',z);if(z) w.el.setAttribute('inert','');else w.el.removeAttribute('inert')})}
  var P2SEE={dd:1,f:1,i:1,k:1,cam:1}; // these only show something
  uiEvery(function(){if(!GST.on&&!HST.who) return;var g=window.__bdGen||0,k=g+'|'+(bdW[0]&&bdW[0].el?1:0)+bdW.length;if(HST.dk!==k||bdW.some(function(w){return w.el&&!w._p2})){HST.dk=k;bdW.forEach(function(w){w._p2=1});p2Dim()}},200);
  document.addEventListener('visibilitychange',function(){if(document.hidden&&GST.on){zeroAll();var o=[];GST.it.forEach(function(it){p2Ch(it).forEach(function(c){o.push(c+':0')})});try{NB.phoneSend('V '+Math.round(performance.now())+' '+o.join(','))}catch(_){}}});
  ICO.p2ph='<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>';
  (function(){var d=$('#dtPhone');if(d) d.addEventListener('click',function(){p2Open()})})();

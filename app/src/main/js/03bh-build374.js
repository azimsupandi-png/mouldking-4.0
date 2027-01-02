  /* ---------- build 374 (Azim: "1236"; sketches mk6-cadangan-374): the camera behind the controls, a slider for a program's variable, the Distance widget ---------- */
  var X374=['<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'];
  // a sheet from the bottom whose choices count at once: rows of chips and switches
  function s374(ttl,cls){var s=qSheet(ttl,'s374 '+cls);s.show(function(){});var ok=$('.pgn-ok',s.sh);if(ok) ok.remove();
    var add=function(h){s.in.insertAdjacentHTML('beforeend',h);return s.in.lastElementChild};
    s.chips=function(lb,ls,vs,cur,cb){var w=add('<div class="c3-w"><p class="c3-l"></p><div class="c3-c" role="group"></div></div>'),g=$('.c3-c',w);$('.c3-l',w).textContent=lb;g.setAttribute('aria-label',lb);
      ls.forEach(function(t,i){var b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',String(vs[i]===cur));b.addEventListener('click',function(){[].forEach.call(g.children,function(x){x.setAttribute('aria-pressed',String(x===b))});feedback('tap');cb(vs[i])});g.appendChild(b)});return w};
    s.sw=function(lb,sub,on,cb){var b=add('<button type="button" class="c3-s v2-sw" role="switch"><span><b></b><small></small></span><i class="tg" aria-hidden="true"></i></button>');$('b',b).textContent=lb;$('small',b).textContent=sub;b.setAttribute('aria-checked',String(!!on));
      b.addEventListener('click',function(){on=!on;b.setAttribute('aria-checked',String(on));feedback('tap');cb(on)});return b};
    return s}
  function ch374(el,tx,cls){var h=el.querySelector('.bdw-h > span');if(!h) return null;var c=document.createElement('i');c.className='bdw-chip '+cls;c.textContent=tx;h.insertBefore(c,h.firstChild);return c}

  // ---- 1 · the camera behind the controls: the picture lies under every widget of the board, and the widgets are see-through while it shows.
  // The camera's own widget stays where it is as a clear window; a tap in it shows its buttons for a while. Nothing here touches the motors.
  function cbgBuild(el,it,v,box){if(!it.bg||bdEditing||bdGrid.querySelector('.cam-bg')) return null;
    var B=document.createElement('div'),P=document.createElement('div'),t=0,lv=null;B.className='cam-bg'+(it.ct?' fit':'')+(it.src==='wifi'?' wifi':'');B.setAttribute('aria-hidden','true');B.appendChild(v);
    P.className='cbg-p';P.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+X374[0]+'</svg><span>'+(it.src==='wifi'?'WiFi camera':'Camera')+'</span>';B.appendChild(P);bdGrid.insertBefore(B,bdGrid.firstChild);bdGrid.classList.add('cbg-g');el.classList.add('cbg-w');
    box.addEventListener('click',function(){if(!lv||bdEditing) return;clearTimeout(t);var on=!el.classList.contains('cbg-b');el.classList.toggle('cbg-b',on);if(on) t=setTimeout(function(){el.classList.remove('cbg-b')},6000)});
    // the pill stands at the top in the middle, sideways only, and never under a widget
    var pill=function(){return dashOn()&&!C.board.some(function(o){var g=o[DG.k];return o!==it&&g&&g[0]<30&&g[0]+g[2]>18&&g[1]<3})};
    return {live:function(on){if(!bdGrid.contains(B)) return;if(lv!==on){lv=on;el.classList.toggle('cbg-on',on);B.classList.toggle('on',on);if(!on) el.classList.remove('cbg-b')}
        document.documentElement.classList.toggle('cam-behind',on);var p=on&&pill();if(P.hidden===p) P.hidden=!p},
      full:function(on){if(on) box.insertBefore(v,box.firstChild);else B.insertBefore(v,B.firstChild);if(v.play){var q=v.play();if(q&&q.catch) q.catch(function(){})}}}}
  function cbgOff(){if(!bdGrid.querySelector('.cam-bg')){bdGrid.classList.remove('cbg-g');document.documentElement.classList.remove('cam-behind')}}

  // ---- 2 · a slider on Drive for one variable of a program. The widget is {k:'vs', q program, n variable, a from, b to, kp keep, v last value} ----
  function vsSeq(it){return (C.seq||[]).filter(function(q){return q.id===it.q})[0]||null}
  function vsHas(it){var q=vsSeq(it);return !!(q&&q.pg&&(q.pg.va||[]).indexOf(it.n)>=0)}
  function vsRun(it){var p=S.play,R=p&&p.pg;return R&&(p.seq===it.q||R.sub[it.q])&&R.vn&&R.vn.v.indexOf(it.n)>=0?R:null}
  function vsOf(q,n){return C.board.filter(function(o){return o.k==='vs'&&o.q===q&&o.n===n})}
  function vsLim(it,v){v=Math.round(qN(v));return Math.max(it.a,Math.min(it.b,v))}
  function vsOnBoard(R,n){return C.board.some(function(o){return o.k==='vs'&&o.n===n&&vsRun(o)===R})}
  // a run starts: a kept value goes in before the first block, and a variable set to Hidden stays off Drive
  function vsStart(p){var R=p.pg;if(!R) return;R.vk={};var q=(C.seq||[]).filter(function(x){return x.id===p.seq})[0];
    if(q&&q.pg&&Array.isArray(q.pg.hv)) q.pg.hv.forEach(function(n){R.hid['v'+n]=true});
    C.board.forEach(function(o){if(o.k==='vs'&&o.kp&&typeof o.v==='number'&&vsRun(o)===R){R.va[o.n]=vsLim(o,o.v);R.vk[o.n]=1}})}
  function vsEnd(p){var R=p.pg,s=0;if(!R) return;C.board.forEach(function(o){if(o.k==='vs'&&o.kp&&vsRun(o)===R){var v=R.va[o.n];if(v==null||v===''||!isFinite(+v)) return;v=vsLim(o,+v);if(o.v!==v){o.v=v;s=1}}});if(s) save()}
  function vsBuild(el,it){el.classList.add('vsw');bdHead(el,'Program slider',it,false);var h=el.querySelector('.bdw-h > span');
    if(h){h.textContent=it.lbl||it.n;h.title='Slider for '+it.n;var c=ch374(el,'(\u00d7)','vs-c tap');c.setAttribute('role','button');c.setAttribute('aria-label','Slider settings');
      c.addEventListener('pointerdown',function(e){e.stopPropagation()});c.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();vsSheet(it.q,it.n)})}
    var z=document.createElement('div'),r=document.createElement('input'),t=document.createElement('div');z.className='bdhz';r.type='range';r.className='hsl';r.min=String(it.a);r.max=String(it.b);r.step='1';r.value=String(vsLim(it,it.kp&&typeof it.v==='number'?it.v:0));r.setAttribute('aria-label','Value of '+it.n);
    z.appendChild(r);t.className='vs-t';t.innerHTML='<b></b><small></small>';el.appendChild(z);el.appendChild(t);
    var w={it:it,el:el,r:r,b:$('b',t),s:$('small',t),k:'',dn:false};
    r.addEventListener('pointerdown',function(){w.dn=true});['pointerup','pointercancel','change'].forEach(function(e){r.addEventListener(e,function(){w.dn=false;if(it.kp) save();vsPaint(w)})});
    r.addEventListener('input',function(){noteInput();var R=vsRun(it),v=+r.value,was=w.lv;if(!R&&!it.kp) return;if(R){R.va[it.n]=v;if(R.vk) R.vk[it.n]=0}if(it.kp) vsOf(it.q,it.n).forEach(function(o){o.v=v});if(was!=null) detTick(was,v,it);w.lv=v;vsPaint(w)});
    w.paint=function(){vsPaint(w)};vsPaint(w);return w}
  function vsPaint(w){var it=w.it,R=vsRun(it),has=vsHas(it)||!!R,cur=R?qVar(R,it.n):it.kp&&typeof it.v==='number'?it.v:null,off=!has||(!R&&!it.kp)||!!S.estop;
    var tx=cur==null?'\u2013':String(qTx(cur)).slice(0,8),sm=!vsSeq(it)?'Its program is gone':!has?'Not in its program':!R&&!it.kp?'Works while it runs':(it.a+' to '+it.b).replace(/-/g,'\u2212'),z=boxSize(w.el),low=z[1]>0&&z[1]<110,k=[tx,sm,off,low].join('|');
    if(k!==w.k){w.k=k;w.b.textContent=tx;w.s.textContent=sm;if(w.r.disabled!==off) w.r.disabled=off;w.el.classList.toggle('vs-off',off);w.el.classList.toggle('vs-low',low)}
    if(!w.dn){var v=String(vsLim(it,cur==null?0:cur));if(w.r.value!==v) w.r.value=v}}
  // the sheet of a variable: Hidden, Number or Slider on Drive
  function vsSheet(qid,n){var q=(C.seq||[]).filter(function(x){return x.id===qid})[0];if(!q||!q.pg){toast('Its program is gone. Remove the slider, or undo the delete.');return}
    var ed=PGE.el&&PGE.q&&PGE.q.id===qid,hv=function(){return ed?PGE.hv||(PGE.hv=[]):q.pg.hv||[]},it=vsOf(qid,n)[0],s=s374(n,'vs-sh'),more;
    var put=function(l){if(ed){PGE.hv=l;pgeSave()}else{if(l.length) q.pg.hv=l;else delete q.pg.hv}};
    var draw=function(){s.in.textContent='';
      s.chips('Show on Drive as',['Hidden','Number','Slider'],[0,1,2],it?2:hv().indexOf(n)>=0?0:1,function(m){
        if(m===2&&!it){if(C.board.length>=16){s.err('The board is full (16 controls). Remove one first.');draw();return}it={k:'vs',q:qid,n:n,a:0,b:100,kp:1,w:1};C.board.push(it)}
        else if(m!==2&&it){C.board=C.board.filter(function(o){return !(o.k==='vs'&&o.q===qid&&o.n===n)});it=null}
        put(hv().filter(function(x){return x!==n}).concat(m===0?[n]:[]));s.err('');save();syncBoard();draw()});
      if(!it) return;var ch=function(){vsOf(qid,n).forEach(function(o){o.a=it.a;o.b=it.b;if(it.kp) o.kp=1;else{delete o.kp;delete o.v}if(typeof o.v==='number') o.v=vsLim(o,o.v)});save();syncBoard()};
      s.chips('From',['\u2212100','0'],[-100,0],it.a,function(v){it.a=v;ch()});s.chips('To',['10','50','100'],[10,50,100],it.b,function(v){it.b=v;ch()});
      s.sw('Keep the value after Stop','The next run starts with it',it.kp,function(on){if(on) it.kp=1;else delete it.kp;ch()})};
    draw()}
  function vsRename(a,b){var q=PGE.q&&PGE.q.id;PGE.hv=(PGE.hv||[]).map(function(x){return x===a?b:x});var l=vsOf(q,a);l.forEach(function(o){o.n=b});if(l.length){save();syncBoard()}}
  function vsDrop(n){var q=PGE.q&&PGE.q.id;PGE.hv=(PGE.hv||[]).filter(function(x){return x!==n});if(vsOf(q,n).length){C.board=C.board.filter(function(o){return !(o.k==='vs'&&o.q===q&&o.n===n)});save();syncBoard()}}

  // ---- 3 · the Distance widget: what the LEGO colour & distance sensor sees in front of the model. {k:'di', sf slow from cm, st stop at cm, bz buzz, fw follow} ----
  // It slows only motors that drive the model forward (as the joystick of the board drives it); back and turning on the spot stay free.
  var DS={f:1,ch:{},j:null,jAt:0,seen:false,mm:null,lost:0,fwd:0,bz:0,fol:null,w:null,why:''};
  function dsIt(){for(var i=0;i<C.board.length;i++) if(C.board[i].k==='di') return C.board[i];return null}
  function dsPort(){var p=lgSenPorts(),q=p.filter(function(i){var d=lgOf(i),t=d&&Array.isArray(d.dev)?d.dev[i%PER]:0;return t===37||t===62});return q.length?q[0]:p.length?p[0]:-1}
  function dsNeed(){return !!(C&&C.board&&S.connected&&dsIt())}
  // the reading in mm, -1 = nothing within reach, null = no reading
  function dsRead(i){if(i<0||!S.connected) return null;var d=lgFresh(i),v=d&&Array.isArray(d.sen)?d.sen[i%PER]:null;return Array.isArray(v)?(v[1]==null||+v[1]<0?-1:+v[1]):null}
  function dsDrv(){var n=performance.now();if(!DS.j||n-DS.jAt>500){DS.jAt=n;DS.j=(pgDrives()[0]||[]).filter(function(e){return !e[5]&&e[1]&&isActive(e[0])&&!isLight(e[0])&&!pgSvOn(e[0])&&!(window.mk6IsSenCh&&window.mk6IsSenCh(e[0]))})}return DS.j}
  // how much of the asked power may go forward: 1 = all, 0 = stop
  function dsShare(it,mm){if(mm==null) return DS.seen?.4:1;if(mm<0) return 1;var cm=mm/10;if(it.st&&cm<=it.st) return 0;if(!it.sf||cm>=it.sf) return 1;
    var lo=it.st&&it.st<it.sf?it.st:0;return Math.max(.2,Math.pow((cm-lo)/(it.sf-lo),2.24))}
  // once for every frame that goes to the hub, before the motors are worked out
  function dsStep(){var it=dsIt();if(!it||!S.connected){DS.f=1;DS.seen=false;DS.mm=null;DS.fwd=0;return}
    var i=dsPort(),mm=dsRead(i);DS.port=i;DS.mm=mm;if(mm!=null) DS.seen=true;var F=dsShare(it,mm),J=dsDrv(),sum=0;DS.share=F;DS.ch={};
    J.forEach(function(e){sum+=(+crzT(e[0])||0)*e[1]/100;DS.ch[e[0]]=1});DS.fwd=J.length?sum/J.length:0;DS.f=DS.fol?1:DS.fwd>.5?F:1}
  // the limit for one channel, used beside the track markers
  function dsF(i){return DS.f!==1&&DS.ch[i]?DS.f:1}
  function dsBuzz(it,n){if(!it.bz||DS.fol||DS.mm==null||DS.mm<0||DS.fwd<=.5||!hapW()) return;var top=(it.sf||20)*10,lo=(it.st||0)*10;if(DS.mm>=top) return;
    var gap=120+480*Math.max(0,Math.min(1,(DS.mm-lo)/Math.max(10,top-lo)));if(n-DS.bz<gap) return;DS.bz=n;DS.bn=(DS.bn||0)+1;hapSend();if(NB&&NB.haptic){try{NB.haptic('drop')}catch(_){}}else if(navigator.vibrate){try{navigator.vibrate(hapMs(22))}catch(_){}}}
  // follow my hand: only after a tap on the widget, and it ends on any other touch, E-Stop, a program, a lost reading, another page
  function dsFolEnd(tx){var f=DS.fol;if(!f) return;DS.fol=null;dsDrv().forEach(function(e){setT(e[0],0,false)});if(tx) toast(tx,3000);dsPaint()}
  function dsFolTog(it){if(DS.fol){dsFolEnd('');feedback('ok');return}if(!it.fw) return;
    if(!S.connected){toast('Connect the hub first.');return}if(S.estop){toast('Release E-Stop first.');return}if(S.play||S.rec){toast('Something else is playing.');return}
    if(DS.mm==null){toast('No reading from the sensor yet.');return}if(!dsDrv().length){toast('Add a joystick for the wheels first.');return}
    DS.fol={at:performance.now(),p:0,far:0};feedback('hold');dsPaint()}
  function dsFolStep(it,n){var f=DS.fol,mm=DS.mm;if(!f) return;
    if(!it||!it.fw||!S.connected||S.estop||S.play||S.rec||S.lock||bdEditing||document.hidden||!bdSeen()){dsFolEnd(S.estop||!S.connected?'':'Follow my hand is off.');return}
    if(mm==null){dsFolEnd('Follow my hand is off: no reading from the sensor.');return}
    var e=mm<0?0:mm-100,a=Math.abs(e),p=a<=15?0:Math.min(45,20+(a-15)*.35);if(e<0) p=-p;if(mm<0){if(!f.far) f.far=n;if(n-f.far>30000){dsFolEnd('Follow my hand is off: no hand for 30 seconds.');return}}else f.far=0;
    // another control (the gamepad, a voice command) moved a wheel: that one wins
    var J=dsDrv(),sg=function(d){return d[1]<0?-1:1};if(f.set&&J.some(function(d){return Math.abs((rt.t[d[0]]||0)-f.p*sg(d))>1})){DS.fol=null;toast('Follow my hand is off.',3000);dsPaint();return}
    f.p=Math.round(p);f.set=1;J.forEach(function(d){setT(d[0],f.p*sg(d),false)})}
  addEventListener('pointerdown',function(e){if(DS.fol&&!(DS.w&&DS.w.el.contains(e.target))) dsFolEnd('Follow my hand is off.')},true);
  function dsBuild(el,it){el.classList.add('dsw');bdHead(el,'Distance',it,false);var c=ch374(el,'D','ds-c'),d=document.createElement('button'),a='';d.type='button';d.className='ds-b';
    for(var i=0;i<7;i++){var r=34+i*15,x=r*Math.sin(.72),y=r*Math.cos(.72);a+='<path d="M'+(110-x).toFixed(1)+' '+(150-y).toFixed(1)+'A'+r+' '+r+' 0 0 1 '+(110+x).toFixed(1)+' '+(150-y).toFixed(1)+'"/>'}
    d.innerHTML='<svg viewBox="28 6 164 170" aria-hidden="true"><g class="ds-a">'+a+'</g><rect class="ds-s" x="86" y="140" width="48" height="33" rx="9"/><circle cx="98" cy="146" r="4"/><circle cx="122" cy="146" r="4"/></svg><span class="ds-i"><span class="ds-n"><b></b><small></small></span><em></em><small class="ds-l"></small></span>';
    el.appendChild(d);var w={el:el,it:it,c:c,d:d,a:d.querySelectorAll('.ds-a path'),n:$('.ds-n b',d),u:$('.ds-n small',d),t:$('em',d),l:$('.ds-l',d),k:''};
    d.addEventListener('click',function(e){if(bdEditing) return;e.stopPropagation();if(it.fw) dsFolTog(it)});DS.w=w;w.paint=dsPaint;dsPaint(1);return w}
  function dsPaint(nw){var w=DS.w;if(!w||(nw!==1&&!w.el.isConnected)) return;var it=w.it,mm=S.connected?DS.mm:null,p=DS.port,on=S.connected,F=on&&DS.seen?dsShare(it,mm):1,
      lit=mm==null?0:mm<0?7:Math.max(1,Math.min(7,Math.round(mm/200*7))),st='',cl='',f=DS.fol,num=mm==null?'\u2013':mm<0?'25+':String(Math.round(mm/10)),lim='Top speed '+Math.round(F*100)+'%';
    if(!on){st='Not connected';lim='Needs a LEGO hub'}else if(mm==null){st=DS.seen?'No reading':'No sensor yet';cl=DS.seen?'r':'';if(!DS.seen) lim='LEGO distance sensor'}
    else if(f){st=mm<0?'Show your hand':f.p>0?'Following':f.p<0?'Backing up':'Following';cl='g';lim='Tap to stop'}
    else if(F===0){st='Stopped';cl='r';lim='Back is free'}else if(F<1){st='Slowing down';cl='o'}else{st='Clear';cl='g';if(it.fw) lim='Tap to follow'}
    var wide=(w.el._cw||w.el.clientWidth)>(w.el._ch||w.el.clientHeight)*1.15,tag=p>=0?tagOf(p):'\u2013',k=[lit,num,st,cl,lim,wide,tag,!!f].join('|');boxSize(w.el);if(k===w.k) return;w.k=k;
    for(var i=0;i<7;i++) w.a[i].setAttribute('class',i<lit?(i<2?'r':i<4?'o':'g'):'');
    w.n.textContent=num;w.u.textContent=num==='\u2013'?'':' cm';w.t.textContent=st;w.t.className=cl;w.l.textContent=lim;if(w.c) w.c.textContent=tag;w.d.classList.toggle('w',wide);w.el.classList.toggle('ds-f',!!f);
    w.d.setAttribute('aria-label','Distance '+num+(num==='\u2013'?'':' cm')+'. '+st+'. '+lim)}
  function dsSheet(it){var s=s374('Distance settings','ds-sh'),ok=function(){save();dsPaint()};
    s.chips('Slow down from',['Off','10 cm','15 cm','20 cm'],[0,10,15,20],it.sf,function(v){it.sf=v;ok()});s.chips('Stop at',['Off','3 cm','5 cm','8 cm'],[0,3,5,8],it.st,function(v){it.st=v;ok()});
    s.sw('Buzz faster when closer','The phone buzzes, so you can watch the model',it.bz,function(on){if(on) it.bz=1;else delete it.bz;ok()});
    s.sw('Follow my hand','Keeps 10 cm away: forward when you move off, back when you come close',it.fw,function(on){if(on) it.fw=1;else delete it.fw;dsFolEnd('');ok();if(on) toast('Tap Done, then tap the Distance widget to start and stop following.',4500)})}
  setInterval(function(){if(!C||!C.board) return;var it=dsIt(),n=performance.now();if(it){if(DS.fol) dsFolStep(it,n);dsBuzz(it,n);dsPaint()}else if(DS.fol) dsFolEnd('');bdW.forEach(function(w){if(w.it&&w.it.k==='vs'&&w.x4) vsPaint(w.x4)})},50);
  function clean374(x,w){if(x.k==='di'){var o={k:'di',w:w,sf:[0,10,15,20].indexOf(+x.sf)>=0?+x.sf:15,st:[0,3,5,8].indexOf(+x.st)>=0?+x.st:5};if(x.bz===1) o.bz=1;if(x.fw===1) o.fw=1;return o}
    if(typeof x.q!=='string'||!/^[\w-]{1,40}$/.test(x.q)||typeof x.n!=='string') return null;var n=qName(x.n);if(!n) return null;
    var v={k:'vs',w:w,q:x.q,n:n,a:x.a===-100?-100:0,b:[10,50,100].indexOf(x.b)>=0?x.b:100};if(x.kp===1){v.kp=1;if(typeof x.v==='number'&&isFinite(x.v)) v.v=Math.round(Math.max(v.a,Math.min(v.b,x.v)))}return v}

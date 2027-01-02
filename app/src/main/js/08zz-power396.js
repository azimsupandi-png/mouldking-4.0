  /* ---------- build 396 (Azim, Jan 2: "Selesaikan 8 masalah utama"): what the motors really get, and what an MK hub really tells ----------
     Five things lower the power, in five places (drive mode, stick range, a joystick's own limit, a port's maximum, Kids mode). Home said "Sport 100%" while the
     motors got 50%. One line says the real figure and what lowers it; a tap lists all of them, each with its way there. */
  function pwrNow(){var k=store.prefs.kid,kd=!!(k&&k.on),L=[],lo=101,hi=-1,md=document.querySelector('#dMode [aria-pressed=true]'),B=C.board||[],st={j:1,xy:1,d:1,dp:1},zn=C.zone||100,sticks=false,seen={};
    var put=function(c,f){if(!(c>=0)||!isActive(c)||isLight(c)) return;var ch=C.ch[c],v=powerFor(f,ch)*Math.min(C.limit,kd?k.lim:100)/100;lo=Math.min(lo,v);hi=Math.max(hi,v);if(ch.max<100&&!seen[c]){seen[c]=1;L.push({n:'Maximum of '+tagOf(c)+' '+(ch.name||''),v:ch.max,g:function(){v2Go('m-ch')}})}};
    var M=[];B.forEach(function(it){if(/^(e|l|f|i|k|z|cam|hl|rk|di|ps|dm|lx)$/.test(it.k)) return;var s=!!st[it.k],lm=s&&it.jc&&it.jc.lm||100,f=s?zn*lm/100:100;if(s) sticks=true;
      if(lm<100) M.push({n:'Power limit of '+(it.lbl||KNAME[it.k]||'Joystick'),v:lm,g:function(){wsEdit(it)}});['c','d','e','f','c2'].forEach(function(q){if(typeof it[q]==='number'&&(q==='c'||s)) put(it[q],f)})});
    var H=[{n:'Drive mode: '+(md?MDN[+md.getAttribute('data-lp')]:'own limit'),v:C.limit,g:function(){v2Go('home');var b=document.querySelector('#dMode [aria-pressed=true]');if(b) setTimeout(function(){mdOpen(+b.getAttribute('data-lp'),b)},250);else v2Go('safety')}}];
    if(kd) H.push({n:'Kids mode',v:k.lim,g:function(){v2Go('settings')}});if(sticks&&zn<100) H.push({n:'Stick range, all joysticks',v:zn,g:function(){v2Go('safety');setTimeout(function(){var z=$('#zoneSel');if(z) z.closest('label').scrollIntoView({block:'center'})},200)}});
    if(hi<0) lo=hi=Math.min(C.limit,kd?k.lim:100);return {lo:Math.round(lo),hi:Math.round(hi),L:H.concat(M,L)}}
  function pwrPaint(){var row=$('#dMode');if(!row) return;var b=$('#pwrLn');if(!b){b=nwEl('button','pw-ln');b.type='button';b.id='pwrLn';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg><span><b></b><small></small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
      b.addEventListener('click',function(){feedback('tap');pwrSheet()});row.parentNode.insertBefore(b,row.nextSibling)}
    var p=pwrNow(),x=p.L.slice(1).filter(function(q){return q.v<100}).sort(function(a,c){return a.v-c.v}),on=x.length>0&&p.lo<C.limit-.5;if(b.hidden===on) b.hidden=!on;if(!on) return;
    v2T(b.querySelector('b'),p.lo===p.hi?'The motors get up to '+p.lo+'%':'The motors get '+p.lo+'% to '+p.hi+'%');v2T(b.querySelector('small'),x[0].n+' '+x[0].v+'%'+(x.length>1?' and '+(x.length-1)+' more':''))}
  function pwrSheet(){var p=pwrNow(),o=b7Sheet('What limits the power'),t=nwEl('p','pw-t',p.lo===p.hi?'With a control pushed all the way the motors get '+p.lo+'%.':'With a control pushed all the way the motors get '+p.lo+'% to '+p.hi+'%.');o.in.appendChild(t);
    p.L.forEach(function(q){var r=b7Btn('pw-r','<span></span><b></b><em>Change</em>',function(){o.close();feedback('tap');q.g()});r.firstChild.textContent=q.n;r.children[1].textContent=q.v+'%';if(q.v>=100) r.classList.add('full');o.in.appendChild(r)});
    if(p.L.filter(function(q){return q.v<100}).length>1) o.in.appendChild(nwEl('p','pw-n','They work together: 50% of 50% is 25%.'))}
  uiEvery(function(){if(V2.v==='home') pwrPaint()},400);

  ICO.p3gear='<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>';

  /* An MK 6.0 hub never answers, so only a person can see whether it listens: its light stops blinking. Asked once for each model, the first time it connects. */
  var HAK='mk6hubOk';
  function hakKey(){return store.active+':'+linkSlots().map(function(s){return C.hubT[s]+'.'+C.hubs[s]}).join()}
  function hakAll(){try{return JSON.parse(localStorage.getItem(HAK)||'{}')||{}}catch(_){return {}}}
  function hakPut(){var a=hakAll(),k=Object.keys(a);a[hakKey()]=1;if(k.length>40) delete a[k[0]];try{localStorage.setItem(HAK,JSON.stringify(a))}catch(_){}}
  function hakShut(){var e=$('#hubAsk');if(e) e.remove()}
  window.mk6HubAsk=function(){if($('#hubAsk')||!S.connected||!RH()||!hubOneWay()||hakAll()[hakKey()]||bdEditing||document.querySelector('.pge,#guide')) return;
    var n=linkSlots().length,e=nwEl('div','hk-ask');e.id='hubAsk';e.setAttribute('role','dialog');e.setAttribute('aria-label','Hub light');
    e.innerHTML='<i class="hk-l" aria-hidden="true"></i><p><b></b><small></small></p><div></div>';e.querySelector('b').textContent=n>1?'Have the lights of all '+n+' hubs stopped blinking?':'Has the light on the hub stopped blinking?';e.querySelector('small').textContent='This kind of hub cannot answer the app, so only you can see it.';
    var d=e.lastChild;d.appendChild(b7Btn('','Not yet',function(){hakShut();feedback('tap');hakHelp()}));d.appendChild(b7Btn('pri','Yes, it is steady',function(){hakPut();hakShut();feedback('ok')}));document.body.appendChild(e);
    // it lies where it covers the fewest controls, the bottom or the top, and never on E-Stop when there is another place
    var over=function(){var r=e.getBoundingClientRect(),n=0;[].forEach.call(document.querySelectorAll('#boardGrid .bdw,.cab-p0,.cab-p1,.cab-s0,.cab-s1,.cab-e'),function(q){var z=q.getBoundingClientRect(),w=Math.min(z.right,r.right)-Math.max(z.left,r.left),h=Math.min(z.bottom,r.bottom)-Math.max(z.top,r.top);
      if(z.width&&w>0&&h>0) n+=w*h*(/\b(v2-es|cab-e)\b/.test(q.className)||q.querySelector('.dw-es')?50:1)});return n},lo=over();if(lo>0){e.classList.add('top');if(over()>=lo) e.classList.remove('top')}};
  function hakHelp(){var o=b7Sheet('The light still blinks'),l=nwEl('ol','hk-h');['Hold the button on the hub for 2 seconds, until its light blinks.','Count the blinks: '+linkSlots().map(function(s){return 'Hub '+(s+1)+' needs '+(C.hubs[s]+1)}).join(', ')+'. The button on the hub changes the number.','Close the Mould King app, also on other phones.'].forEach(function(t){l.appendChild(nwEl('li','',t))});o.in.appendChild(l);
    var w=nwEl('div','hk-b');w.appendChild(b7Btn('','Hub settings',function(){o.close();v2Go('h-hubs')}));w.appendChild(b7Btn('pri','Connect again',function(){o.close();feedback('tap');if(S.connected){v2Conn();setTimeout(function(){if(!S.connected) v2Conn()},700)}else v2Conn()}));o.in.appendChild(w)}
  uiEvery(function(){var e=$('#hubAsk');if(!e) return;if(!S.connected||S.estop||bdEditing||S.rec||S.play||rt.t.some(function(v){return Math.abs(v)>15})) hakShut(); // it is being driven: no question in the way
    else{e.hidden=V2.v!=='home'&&V2.v!=='drive';var t=$('#toast');e.classList.toggle('up',!!(t&&!t.hidden&&!e.classList.contains('top')))}},400);

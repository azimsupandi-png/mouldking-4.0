  /* ---------- build 381 (Azim, Dec 31, sketches mk6-lakaran-setara-mocpilot 3 and 4): Vehicle feel and All links ----------
     Feel (it.fl on pedals, joystick and slider): the power of the drive channels rises, rolls out and brakes over a time, faster at first and slower at the
     top as a car does. Only what a hand asks for: a program stays exact. E-Stop, a lost hub, Safety hold, a handbrake and leaving the app put 0 at once.
     it.fl = {m:1 car|2 off-road|3 sport|4 truck, u: speeds up in, d: rolls to a stop in, b: brake stops in (tenths of a second), g:1 changes gear by itself} */
  var FLN=['Off','Car','Off-road','Sport','Truck'],FLP=[null,{u:10,d:15,b:5},{u:16,d:12,b:6},{u:5,d:12,b:3},{u:24,d:30,b:6}],FLK3={pd:1,j:1,s:1},FLQ={g:-1,m:{}},FLT=0;
  function flPre(m){return {m:m,u:FLP[m].u,d:FLP[m].d,b:FLP[m].b,g:1}}
  function flCh(it){return (it.k==='j'?(it.mx?[]:it.m==='tank'||it.vh==='tank'?[it.c,it.d]:[it.c,it.c2]):[it.c,it.pc]).filter(function(c){return typeof c==='number'&&c>=0&&!isLight(c)})}
  function flScan(){var g=window.__bdGen||0;if(FLQ.g===g&&FLQ.b===C.board) return FLQ.m;var m={};(C.board||[]).forEach(function(it){if(it.fl&&FLK3[it.k]) flCh(it).forEach(function(c){if(!m[c]) m[c]=it})});FLQ={g:g,b:C.board,m:m};return m}
  function flOf(i){if(S.play||cal) return null;var m=flScan(),it=m[i];if(it) return it;
    // the front axle of a 4x4 selector rolls with the drive channel
    var fr=c3Scan().f[i];return fr?m[fr.c]||null:null}
  // the next power of a channel: o now, goal asked, dt seconds
  function flNext(it,i,o,goal,dt){var f=it.fl;if(!(f.u>0&&f.d>0&&f.b>0)) f=it.fl=cleanFl(f)||flPre(1);var x=Math.min(1,Math.abs(o)/100)||0,s=o<0?-1:1,same=goal===0?false:(goal<0?-1:1)===s,to=same?Math.abs(goal)/100:0,q=it._fs||(it._fs={}),now=performance.now();
    if(o&&(!same||to<x)){var br=PDB[i]||(goal&&!same),T=Math.max(.05,(br?f.b:f.d)/10);x=Math.max(to,x-dt/T*1.0986*(.5+x));return x<.012?0:s*x*100}
    if(!goal) return 0;if(!o) s=goal<0?-1:1;to=Math.abs(goal)/100;var u=Math.max(.05,f.u/10),ps=f.g?Math.min(.18,u*.075):0;
    // it changes gear by itself: the power waits a moment at each change
    if(ps&&q[i]>now) return s*x*100;var y=Math.min(to,x+dt/Math.max(.05,u-3*ps)*1.0986*(1.5-x));
    if(ps) [.3,.55,.8].forEach(function(z){if(x<z&&y>=z) q[i]=now+ps*1000});return s*y*100}
  function flDt(){var n=performance.now(),d=FLT?Math.min(.2,(n-FLT)/1000):.05;FLT=n;return d}
  // with manual gears on the channel and Change gear by itself, the lever moves by the power
  function flAuto(c,g){var it=flScan()[c];return !!(it&&it.fl.g&&g.k==='mg'&&!S.play&&['R','N'].indexOf(c3Gear(g))<0)}
  function flGear(c,g){var v=Math.abs(rt.o[c]||0),n=g.n||6;for(var i=1;i<n;i++) if(v<=c3GearV(g,String(i))+.5) break;if(!GPDc(g)) g._g=String(i)}
  function GPDc(g){var w=(bdW||[]).filter(function(x){return x.it===g})[0];return !!(w&&w.el&&w.el.querySelector('.drag'))}
  document.addEventListener('visibilitychange',function(){if(document.hidden) Object.keys(flScan()).forEach(function(c){rt.o[c]=0})});
  function cleanFl(x){if(!x||typeof x!=='object') return null;var m=Math.round(+x.m),n=function(v,a,d){v=Math.round(+v);return v>=a&&v<=50?v:d};if(!(m>=1&&m<=4)) return null;return {m:m,u:n(x.u,1,FLPd(m,'u')),d:n(x.d,1,FLPd(m,'d')),b:n(x.b,1,FLPd(m,'b')),g:x.g===0?0:1}}
  function FLPd(m,k){return {u:[0,10,16,5,24],d:[0,15,12,12,30],b:[0,5,6,3,6]}[k][m]}
  function flIs(f){var p=FLP[f.m];return p.u===f.u&&p.d===f.d&&p.b===f.b}

  /* ---- a page over everything, in the style of the picker ---- */
  function pg4(id,ttl,sub){var old=document.getElementById(id);if(old) old.remove();var o=nwEl('div','p3 p4');o.id=id;o.setAttribute('role','dialog');o.setAttribute('aria-label',ttl);var bar=nwEl('div','p3-bar'),h=nwEl('h3','p4-h',ttl),s=nwEl('small','',sub||'');h.appendChild(s);
    var shut=function(){if(o.iv) clearInterval(o.iv);o.remove();if(o.done) o.done()};o.shut=shut;bar.appendChild(p3Btn('p3-ib',icoSvg('p3back'),function(){shut();feedback('tap')},'Back'));bar.appendChild(h);o.bar=bar;o.sub=s;o.appendChild(bar);o.bd=nwEl('div','p4-bd');o.appendChild(o.bd);document.body.appendChild(o);return o}
  window.mk6P4=function(){var a=document.querySelectorAll('.p4');if(!a.length) return false;a[a.length-1].shut();return true};

  /* ---- Vehicle feel ---- */
  function flName(it){return (it.lbl||(it.k==='pd'?'Gas pedal':KNAME[it.k]))+', '+flCh(it).map(tagOf).join(' + ')}
  function flSay(it){return it.fl?FLN[it.fl.m]+' feel':''}
  function flOpen(it,done){
    var o=pg4('p4Feel','Vehicle feel',flName(it)),tc=c3Scan().m[it.c]&&c3Scan().m[it.c].t;o.done=done;
    o.bar.appendChild(p3Btn('p3-pri','<span>Try it</span>',function(){o.shut();var l=$('#p4Links');if(l) l.shut();var g=$('#gEdit');if(g) g.remove();if(bdEditing) bdEditEnd();mk6Go('drive')}));
    var L=nwEl('div','p4-l'),R=nwEl('div','p4-c'),sg=nwEl('div','p3-sg p4-sg'),gr=nwEl('div','p4-c p4-gr'),nt=nwEl('div','p4-n');
    nt.innerHTML=icoSvg('p4ok')+'<span>E-Stop, a lost hub and leaving the app still stop the motors at once.</span>';L.appendChild(sg);L.appendChild(gr);L.appendChild(nt);o.bd.appendChild(L);o.bd.appendChild(R);o.bd.classList.add('p4-2');
    FLN.forEach(function(n,m){sg.appendChild(p3Btn('p3-b',n,function(){if(m) it.fl=flPre(m);else delete it.fl;window.__bdGen=(window.__bdGen||0)+1;save();feedback('tap');paint()}))});
    var rows=[['u','Speeds up in',40],['d','Rolls to a stop in',40],['b','Brake stops in',20]].map(function(q){var r=nwEl('label','p4-r');r.innerHTML='<b></b><input type="range" min="1" max="'+q[2]+'" step="1"><em></em>';r.querySelector('b').textContent=q[1];var i=r.querySelector('input');i.setAttribute('aria-label',q[1]);
      i.addEventListener('input',function(){if(!it.fl) return;it.fl[q[0]]=+i.value;save();paint(true)});R.appendChild(r);return [q[0],i,r.querySelector('em'),r]});
    var tg=function(t,get,set){var b=p3Btn('p4-r p4-tg','<b></b><i></i>',function(){set(!get());save();feedback('tap');paint()});b.setAttribute('role','switch');b.firstChild.textContent=t;R.appendChild(b);return [b,get]};
    var ts=[tg('Change gear by itself',function(){return !!(it.fl&&it.fl.g)},function(v){if(it.fl) it.fl.g=v?1:0})];if(tc) ts.push(tg('4L limits speed to 40%',function(){return (tc.lo||40)<100},function(v){if(v) delete tc.lo;else tc.lo=100}));
    function paint(keep){var f=it.fl,mm=f?f.m:0;[].forEach.call(sg.children,function(b,m){b.setAttribute('aria-pressed',String(m===mm&&(!f||flIs(f))))});R.classList.toggle('off',!f);
      rows.forEach(function(r){var v=f?f[r[0]]:1;if(!keep||+r[1].value!==v) r[1].value=v;r[1].disabled=!f;r[1].style.setProperty('--f',((v-1)/(+r[1].max-1)*100)+'%');r[2].textContent=f?(v/10).toFixed(1)+' s':'\u2013'});
      ts.forEach(function(t,n){t[0].disabled=!f&&!n;t[0].setAttribute('aria-checked',String(t[1]()))});gr.innerHTML=flGraph(f)}
    paint();return o}
  // power over time: the pedal goes down, stays, and is let go; worked out by the very steps that drive the motor
  function flGraph(f){var W=320,H=118,up=f?f.u/10:0,dn=f?f.d/10:0,tot=Math.max(1.2,up+dn+.5),X=function(t){return 20+t/tot*285},Y=function(v){return 112-v*.88},d='M20 112',t=0,o=0,dt=.02,x=X(up);
    if(f){for(;t<up;t+=dt){o=Math.min(100,o+dt/up*109.86*(1.5-o/100));d+='L'+X(t+dt).toFixed(1)+' '+Y(o).toFixed(1)}o=100;d+='L'+X(up).toFixed(1)+' '+Y(100);for(t=0;t<dn&&o>0;t+=dt){o=Math.max(0,o-dt/dn*109.86*(.5+o/100));d+='L'+X(up+t+dt).toFixed(1)+' '+Y(o).toFixed(1)}}
    var tx=f?X(up+dn*.5):0,end=tx>210;
    return '<svg viewBox="0 0 320 140" role="img" aria-label="Speed over time"><rect width="320" height="118" rx="8" fill="#07090c"/><path d="M0 29.5H320M0 59H320M0 88.5H320" stroke="#1d232b"/>'+(f?'<path d="M'+x.toFixed(1)+' 0V118" stroke="#59616f" stroke-dasharray="4 4"/>':'')+
      '<path d="M20 112V24H'+(f?x.toFixed(1):150)+'V112H305" fill="none" stroke="#7d8796" stroke-width="2.5" stroke-dasharray="6 5"/>'+(f?'<path d="'+d+'L20 112Z" fill="rgba(255,196,0,.13)"/><path d="'+d+'L305 112" fill="none" stroke="#ffc400" stroke-width="3.5" stroke-linejoin="round"/><text x="'+(x>190?x-7:x+7).toFixed(1)+'" y="15" font-size="12" font-weight="600" fill="#c5ccd6"'+(x>190?' text-anchor="end"':'')+'>Pedal let go</text><text x="'+(end?306:tx+12).toFixed(1)+'" y="58" font-size="12.5" font-weight="700" fill="#ffd84a"'+(end?' text-anchor="end"':'')+'>'+(flIs(f)?FLN[f.m]:'Your own')+': '+(dn%1?dn.toFixed(1):dn)+' s</text>':'')+
      '<text x="24" y="135" font-size="12" fill="#a9b1bd">Grey: '+(f?'without it, ':'')+'stops at once</text><text x="314" y="135" font-size="12" fill="#a9b1bd" text-anchor="end">Speed over time</text></svg>'}
  ICO.p4ok='<path d="M20 6 9 17l-5-5"/>';ICO.p4al='<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>';ICO.p4ar='<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>';

  /* ---- All links: which control moves which motor, with what it does now ---- */
  function lkSay(it){var k=it.k,b={st:it.hold?'Stays where you leave it':'Back to centre',pd:it.fl?'':'Press for power',s:it.tm?'Train, speed stays':it.hold?'Stays where you leave it':it.fl?'':'Back to 0',j:it.hold?'Stays where you leave it':it.fl?'':'Back to centre',d:it.hold?'Stays where you leave it':'Back to centre',xy:it.hd?'Stays where you leave it':'Back to centre',
      hk:'When on: speed 0',mg:'R, N and '+(it.n||6)+' gears',ag:'P, R, N, D',tc:'2H, 4H, N, 4L',tn:'8 notches',sl:'Blinks to that side',l:'Tap on, tap off',t:it.y==='dir'?'Forward, stop, back':'Tap on, tap off',b:it.bt==='t'||it.lock?'Tap on, tap off':'While you hold it',wn:'While you hold it',jg:'Short steps',g:'Gears',lv:'Gears',n:'Turn for power',a:'Stops after '+(it.s||20)+' s',y:'Rises over '+(it.d||4)+' s',sw:'Turns to an angle',
      f:'Shows power',i:'Shows power',k:'Shows power over time',dd:'Shows speed',ro:'Shows power',ax:'Shows power',lx:'Shows it in lights',cam:'Shown on the picture',m:'Moves several together'}[k];
    var o=[b,flSay(it)].filter(Boolean);if(it.cap) o.push('max '+it.cap+'%');if(it.inv) o.push('reversed');return o.join(', ')||KNAME[k]||'Widget'}
  function lkRows(){var out=[];(C.board||[]).forEach(function(it){var R=chRoles(it),n=it.lbl||({pd:'Pedals',l:'Light',a:'Auto-stop',y:'Ramp',m:'Mix'}[it.k]||KNAME[it.k])||C3NM[it.k]||(it.k==='dp'?'D-pad':it.k==='lx'?'LED widget':it.k==='rs'?'Dial selector':it.k==='n'?'Dial':'Widget'),seen={};
      R.forEach(function(r){var v=chGet(it,r.k);if(v<0&&r.none||(v>=0&&seen[v])) return;seen[v]=1;out.push({it:it,r:r,c:v,n:n,s:R.filter(function(q){return chGet(it,q.k)>=0}).length>1?r.l:'',bad:v<0||!isActive(v)})})});return out}
  function lkPic(it){if(c3On(it)) return c3Pic(it.k,c3Sk(it),it.cl);var t=bdTypes.filter(function(q){return q[0]===it.k&&(it.k!=='lx'||BPRE[q[1].id].t===it.t)})[0];return t?p3Card(t[1].id):''}
  function lkOpen(){
    var o=pg4('p4Links','All links',''),fx=p3Btn('p3-sv p4-fx','',function(){var b=o.bd.querySelector('.p4-k.bad');if(b) b.scrollIntoView({block:'center',behavior:'smooth'})}),lv=[];o.bar.appendChild(fx);
    o.bar.appendChild(p3Btn('p3-ib p4-add',icoSvg('p3plus'),function(){if(bdEditLocked()){toast(store.prefs.bdlock?'Board locked. Tap the lock to unlock.':'Stop the hub to edit the board.');return}o.shut();mk6Go('drive');bdEditing=true;if(dashOn()) dashAdd=true;else P3F.open=true;syncBoard()},'Add a widget'));
    var draw=function(){lv=[];o.bd.textContent='';var R=lkRows(),W={},bad=0;R.forEach(function(q){if(W.l!==q.it){W.l=q.it;W.n=(W.n||0)+1}
        var e=nwEl('div','p4-k'+(q.bad?' bad':'')),a=p3Btn('p4-a','<span class="p3-t">'+lkPic(q.it)+'</span><span class="p4-t"><b></b><small></small></span>',function(){if(WSPEC[q.it.k]&&(q.it.k!=='lx'||q.it.t)) lkSet(q.it,draw);else pickCh()},'Settings of '+q.n);
        a.querySelector('.p4-t b').textContent=q.n+(q.s?' \u00b7 '+q.s:'');a.querySelector('small').textContent=q.bad?(q.c<0?'No channel yet':'Its hub is not used'):lkSay(q.it);e.appendChild(a);
        function pickCh(){chList(q.it,q.r.k,function(nv){chApply(q.it,q.r.k,nv,draw)})}
        if(q.bad){bad++;e.appendChild(p3Btn('p3-b p4-pk','Pick<i> channel</i>',pickCh))}
        else{var c=p3Btn('p4-ch',icoSvg('p4ar')+'<i class="p3-cc"></i><b></b>',pickCh,'Change channel');c.querySelector('i').textContent=tagOf(q.c);c.querySelector('i').style.setProperty('--pc',pcolOf(tagOf(q.c))||'#a9b1bd');c.querySelector('b').textContent=C.ch[q.c].name;e.appendChild(c);
          var m=nwEl('div','p4-v');m.innerHTML='<b>0%</b><i><u></u></i>';e.appendChild(m);lv.push([q.c,m.firstChild,m.querySelector('u'),null])}
        o.bd.appendChild(e)});
      o.sub.textContent=(W.n||0)+(W.n===1?' control, live':' controls, live');fx.hidden=!bad;fx.innerHTML=icoSvg('p4al')+'<span>'+bad+' to fix</span>';if(!R.length) o.bd.appendChild(nwEl('p','p3-no','No widget on this board moves a motor yet. Tap + to add one.'));tk()};
    var tk=function(){lv.forEach(function(q){var v=Math.round(S.connected?(rt.o[q[0]]||0):(rt.t[q[0]]||0));if(v===q[3]) return;q[3]=v;q[1].textContent=v+'%';q[1].className=v?'on':'';q[2].style.cssText=(v<0?'left:'+(50+v/2)+'%;width:'+(-v/2)+'%':'left:50%;width:'+v/2+'%')})};
    draw();o.iv=setInterval(tk,100);return o}
  // the widget's own settings over the page; the page is drawn again when they close
  function lkSet(it,done){wsEdit(it);var g=document.getElementById('gEdit');if(!g) return;g.style.zIndex='8200';new MutationObserver(function(m,ob){if(!document.getElementById('gEdit')){ob.disconnect();if(document.getElementById('p4Links')) done()}}).observe(document.body,{childList:true})}
  // the row in a widget's settings that opens its feel
  var F_FL={k:'fl',l:'Vehicle feel',ed:true,g:function(it){F_FL.it=it;return 0},s:function(){},mk:function(){var it=F_FL.it,b=nwEl('button','btn ws-chb');b.type='button';var p=function(){b.innerHTML='<span class="ws-chn"></span><em class="ws-chv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></em>';b.firstChild.textContent=it.fl?FLN[it.fl.m]:'Off'};p();b.addEventListener('click',function(){flOpen(it,p)});return b}};
  ['pd','j','s'].forEach(function(k){WSPEC[k].f=[F_FL].concat(WSPEC[k].f)});
  (function(){var d=$('#dtLinks');if(d) d.addEventListener('click',function(){lkOpen()});var b=$('#dbLinks');if(b) b.addEventListener('click',function(){var m=$('#dbMore');if(m&&m.getAttribute('aria-expanded')==='true') m.click();lkOpen()});
    var bk=window.mk6Back;if(bk) window.mk6Back=function(){if(!document.getElementById('chList')&&(document.getElementById('p4Feel')||!document.getElementById('gEdit'))&&mk6P4()) return true;return bk.apply(this,arguments)}})();

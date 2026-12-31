  /* ---------- build 380: the control picker (approved sketch mk6-lakaran-setara-mocpilot 1): a page of its own in place of the panel with three half-seen
     cards. The list, a large preview, the looks, the size, the colour and the channel. It works the old panel's own buttons (#bdT.., #bdAdd) and fields,
     so every kind of widget is made by the same code as before. ---------- */
  var P3={id:'bdTST',sk:1,cl:0,sz:2,q:'',el:null,at:-1};
  var P3G=[['Vehicle',['ST','PD','MG','AG','HK','TC','TN','SL','DD']],['Joysticks',['J','D','DP','XY']],['Sliders and dials',['S','M','N','XF','LV','G','Y','RS']],['Machine',['SW','WN','JG','TL','PG']],['Buttons and lights',['B','T','L']],
    ['Meters and camera',['CAM','PV','HL','RK','DIS','F','FN','I','K','Z','RO','AX']],['LED',['Xmx','Xeq','Xts','Xgi','Xlp','Xtk']],['Safety',['E','DM','PS','A']]];
  var P3L=['Card','Steel','Yellow cab','Carbon'],P3CN=['','Yellow','Red','Blue','Green','White'];
  function p3Kind(id){for(var i=0;i<bdTypes.length;i++) if(bdTypes[i][1]&&bdTypes[i][1].id===id) return bdTypes[i][0];return ''}
  function p3Name(id){var b=document.getElementById(id),g=b&&b.querySelector('.gl');return g?g.textContent:''}
  function p3Card(id){var s=document.querySelector('#'+id+' .gt svg');return s?s.outerHTML:''}
  // the looks a kind has: the card (every kind that was here before) and the three 3D ones
  function p3Looks(k){return k==='dd'?[1]:C3K[k]?[1,2,3]:C3S[k]?[0,1,2,3]:[0]}
  function p3Pic(id,sk,cl){var k=p3Kind(id);return sk&&(C3K[k]||C3S[k])?c3Pic(k,sk,cl):p3Card(id)}
  function p3LookNow(k){var L=p3Looks(k);return L.indexOf(P3.sk)>=0?P3.sk:L[0]}
  function p3Is(d){return d.i===P3.id&&d.sk===p3LookNow(p3Kind(P3.id))&&(d.cl||0)===(P3.cl||0)&&d.sz===P3.sz}
  function p3Btn(cls,html,f,lab){var b=nwEl('button',cls);b.type='button';b.innerHTML=html;if(lab) b.setAttribute('aria-label',lab);b.addEventListener('click',f);return b}
  function p3Pick(id,d){var k=p3Kind(id);if(!k) return;if(d){P3.sk=d.sk;P3.cl=d.cl||0;P3.sz=d.sz}else if(id!==P3.id) P3.cl=0;P3.id=id;bdBtn=BPRE[id]?id:null;bdSetKind(k);feedback('tap');p3Paint()}
  function p3Build(){
    var o=P3.el=nwEl('div','p3');o.id='p3';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','Add a widget');
    var bar=nwEl('div','p3-bar'),n=bdTypes.length;P3.n=n;
    bar.appendChild(p3Btn('p3-ib',icoSvg('p3back'),function(){dashAddClose();feedback('tap')},'Back'));
    var se=nwEl('label','p3-se');se.innerHTML=icoSvg('p3find')+'<input type="search" autocomplete="off" aria-label="Search widgets" placeholder="Search '+n+' widgets">';bar.appendChild(se);P3.in=se.querySelector('input');
    P3.in.addEventListener('input',function(){P3.q=P3.in.value.trim().toLowerCase();p3List()});P3.in.addEventListener('keydown',function(e){if(e.key==='Enter'){var f=P3.ls.querySelector('[data-i]');if(f&&P3.q) f.click();P3.in.blur()}});
    P3.sv=p3Btn('p3-sv','',p3Save);bar.appendChild(P3.sv);
    bar.appendChild(p3Btn('p3-pri',icoSvg('p3plus')+'<span>Add<i> to board</i></span>',p3Add,'Add to board'));o.appendChild(bar);
    var bd=nwEl('div','p3-bd');P3.ls=nwEl('div','p3-ls');P3.pv=nwEl('div','p3-pv');P3.lk=nwEl('div','p3-lk');P3.op=nwEl('div','p3-op');
    P3.nm=nwEl('b','p3-nm');P3.im=nwEl('div','p3-im');P3.s2=p3Btn('p3-ib p3-s2','',p3Save);P3.pv.appendChild(P3.im);P3.pv.appendChild(P3.nm);P3.pv.appendChild(P3.s2);
    var sz=nwEl('div','p3-f p3-fs');sz.appendChild(nwEl('p','p3-l','Size'));P3.sg=nwEl('div','p3-sg');sz.appendChild(P3.sg);
    [['S','Small'],['M','Medium'],['L','Large']].forEach(function(q,i){var b=p3Btn('p3-b',q[0],function(){P3.sz=i+1;feedback('tap');p3Paint()},q[1]);P3.sg.appendChild(b)});
    P3.co=nwEl('div','p3-f p3-fc');P3.co.appendChild(nwEl('p','p3-l','Colour'));P3.cs=nwEl('div','p3-cs');P3.co.appendChild(P3.cs);
    [1,2,3,4,5].forEach(function(i){var b=p3Btn('p3-c','<i style="background:'+C3COL[i]+'"></i>',function(){var s=p3LookNow(p3Kind(P3.id));P3.cl=i===(s===1?2:1)?0:i;feedback('tap');p3Paint()},P3CN[i]);P3.cs.appendChild(b)});
    // the panel's own fields: channels, mode, and what only some kinds ask
    P3.ch=nwEl('div','p3-f p3-ch');P3.ch.appendChild(nwEl('p','p3-l','Channel'));var fl=document.querySelector('#bdEditor .bd-fields');P3.ch.appendChild(fl);
    bdFields.forEach(function(f){f.classList.add('p3-cf');f.appendChild(nwEl('i','p3-cc'))});
    P3.ex=nwEl('div','p3-f p3-ex');['#bdLightRow','#bdTgRow','#bdMixRow','#bdSpringL'].forEach(function(q){P3.ex.appendChild($(q))});
    [sz,P3.co,P3.ch,P3.ex].forEach(function(e){P3.op.appendChild(e)});
    o.addEventListener('change',p3Chips);
    [P3.ls,P3.pv,P3.lk,P3.op].forEach(function(e){bd.appendChild(e)});o.appendChild(bd);document.body.appendChild(o);
    var pk=p3Btn('btn pri','Add a widget',function(){P3F.open=true;p3Sync();feedback('tap')});pk.id='bdPk';pk.innerHTML=icoSvg('p3plus')+'<span>Add a widget</span>';$('#bdEditor').insertBefore(pk,$('#bdEditor').firstChild);
    p3List();
  }
  function p3Rows(){var q=P3.q,out=[],D=store.prefs.my3||[];
    if(D.length){var m=D.map(function(d,i){return {i:d.i,d:d,n:p3Name(d.i),s:P3L[d.sk]}}).filter(function(r){return r.n&&(!q||(r.n+' '+r.s).toLowerCase().indexOf(q)>=0)});if(m.length) out.push(['My designs',m])}
    P3G.forEach(function(g){var r=g[1].map(function(x){return {i:'bdT'+x,n:p3Name('bdT'+x)}}).filter(function(r){return r.n&&(!q||(r.n+' '+g[0]).toLowerCase().indexOf(q)>=0)});if(r.length) out.push([g[0],r])});return out}
  function p3List(){var L=P3.ls;if(!L) return;L.textContent='';var R=p3Rows();
    R.forEach(function(g){L.appendChild(nwEl('p','p3-g',g[0]));var bx=nwEl('div','p3-gr');g[1].forEach(function(r){var k=p3Kind(r.i),b=p3Btn('p3-li','<span class="p3-t">'+p3Pic(r.i,r.d?r.d.sk:C3K[k]||C3S[k]?P3.sk||1:0,r.d?r.d.cl:0)+'</span><b></b>',function(){p3Pick(r.i,r.d)});
      b.setAttribute('data-i',r.i);b.lastChild.textContent=r.n;if(r.d){b.__d=r.d;var s=nwEl('small','',P3L[r.d.sk]);b.lastChild.appendChild(s)}bx.appendChild(b)});L.appendChild(bx)});
    if(!R.length) L.appendChild(nwEl('p','p3-no','No widget has that name.'));p3Mark()}
  function p3Mark(){var d=(store.prefs.my3||[]).filter(p3Is)[0];[].forEach.call(P3.ls.querySelectorAll('.p3-li'),function(b){b.setAttribute('aria-pressed',String(b.__d?b.__d===d:b.getAttribute('data-i')===P3.id&&!d))})}
  function p3Chips(){var n=0;bdFields.forEach(function(f,q){if(f.hidden) return;n++;var v=Math.round(+bdSel[q].value),c=f.querySelector('.p3-cc'),t=v>=0?tagOf(v):'None';c.textContent=t;c.style.setProperty('--pc',v>=0?pcolOf(t)||'#a9b1bd':'#8a93a0')});P3.ch.hidden=!n&&bdModeF.hidden;
    P3.ch.firstChild.hidden=n===1&&bdModeF.hidden&&innerHeight>innerWidth;P3.ch.classList.toggle('few',n<3&&bdModeF.hidden);P3.ch.classList.toggle('one',n===1);P3.ex.hidden=![].some.call(P3.ex.children,function(e){return !e.hidden})}
  function p3Paint(){if(!P3.el) return;var k=p3Kind(P3.id),L=p3Looks(k),s=p3LookNow(k),d3=!!(s&&k!=='dd'&&(C3K[k]||C3S[k])),cl=P3.cl||(s===1?2:1);
    P3.nm.textContent=p3Name(P3.id);P3.im.className='p3-im'+(s?'':' p3cd')+' z'+P3.sz;P3.im.innerHTML=p3Pic(P3.id,s,P3.cl);
    P3.lk.textContent='';P3.lk.hidden=L.length<2;L.forEach(function(x){var b=p3Btn('p3-k','<span class="p3-t'+(x?'':' p3cd')+'">'+p3Pic(P3.id,x,x===s?P3.cl:0)+'</span><b>'+P3L[x]+'</b>',function(){if(P3.sk!==x) P3.cl=0;P3.sk=x;feedback('tap');p3Paint()});b.setAttribute('aria-pressed',String(x===s));P3.lk.appendChild(b)});
    [].forEach.call(P3.sg.children,function(b,i){b.setAttribute('aria-pressed',String(i+1===P3.sz))});P3.co.hidden=!d3;[].forEach.call(P3.cs.children,function(b,i){b.setAttribute('aria-pressed',String(i+1===cl))});
    var on=(store.prefs.my3||[]).some(p3Is),h=icoSvg('p3star');P3.sv.innerHTML=h+'<span>'+(on?'Saved design':'Save as my design')+'</span>';P3.s2.innerHTML=h;
    [P3.sv,P3.s2].forEach(function(b){b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Remove from my designs':'Save as my design')});p3Chips();p3Mark()}
  function p3Save(){var D=store.prefs.my3||(store.prefs.my3=[]),i=-1;D.forEach(function(d,n){if(p3Is(d)) i=n});
    if(i>=0){D.splice(i,1);toast('Removed from my designs.')}else{if(D.length>=12){toast('Up to 12 designs. Remove one first.');return}var o={i:P3.id,sk:p3LookNow(p3Kind(P3.id)),sz:P3.sz};if(P3.cl) o.cl=P3.cl;D.unshift(o);toast('Saved in My designs.')}
    save();feedback('ok');p3List();p3Paint()}
  // the look, the colour and the size go on the widget the panel's own button has just made
  function p3Dress(it){if(!it) return;var k=it.k,s=p3LookNow(k);if(C3K[k]||C3S[k]){if(s&&!(C3K[k]&&s===1)&&k!=='dd') it.sk=s;if(P3.cl&&s&&k!=='dd') it.cl=P3.cl}
    if(c3On(it)){if(P3.sz!==2) it.sz=P3.sz}else if(P3.sz===1){if(k!=='d') it.w=1}else if(P3.sz===3&&k!=='d'){it.w=2;it.h=2}}
  function p3Add(){var n=C.board.length;bdNote.textContent='';P3F.on=true;P3F.f=[1,.78,1,1.3][P3.sz];try{$('#bdAdd').click()}finally{P3F.on=false;P3F.f=1}
    if(C.board.length<=n){if(bdNote.textContent) toast(bdNote.textContent,3500);return}
    P3F.open=false;p3Sync();feedback('ok');toast(p3Name(P3.id)+' added.');
    if(!dashOn()) setTimeout(function(){var l=bdGrid.lastElementChild;if(l) l.scrollIntoView({block:'center'})},60)}
  function p3Sync(){if(!P3.el) return;var on=bdEditing&&(dashOn()?dashAdd:P3F.open);if(!bdEditing) P3F.open=false;if(P3.el.hidden===!on){if(on) p3Chips();return}
    P3.el.hidden=!on;document.documentElement.classList.toggle('p3on',on);if(on){P3.q='';P3.in.value='';P3.in.placeholder=innerWidth<340?'Search':'Search '+P3.n+' widgets';var i=P3.id;p3List();P3.id='';p3Pick(i,{sk:P3.sk,cl:P3.cl,sz:P3.sz});var a=P3.ls.querySelector('[aria-pressed=true]');if(a&&dashOn()) P3.ls.scrollTop=Math.max(0,a.offsetTop-80);else P3.ls.scrollTop=0}}
  ICO.p3back='<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>';ICO.p3find='<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>';ICO.p3plus='<path d="M5 12h14"/><path d="M12 5v14"/>';
  ICO.p3star='<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>';

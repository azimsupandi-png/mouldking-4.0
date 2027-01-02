  /* ---------- build 357: sheets and cards of the eight additions ---------- */
  var B7I={rev:'<path d="m2 9 3-3 3 3"/><path d="M13 18H7a2 2 0 0 1-2-2V6"/><path d="m22 15-3 3-3-3"/><path d="M11 6h6a2 2 0 0 1 2 2v10"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',check:'<path d="M20 6 9 17l-5-5"/>',
    alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',chev:'<path d="m9 18 6-6-6-6"/>',arrow:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    hist:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',pause:'<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',play:'<path d="M6 3l14 9-14 9z"/>'};
  function b7I(k){return '<svg class="b7-i" viewBox="0 0 24 24" aria-hidden="true">'+B7I[k]+'</svg>'}
  function b7Btn(cls,html,fn){var b=document.createElement('button');b.type='button';b.className='b7-b'+(cls?' '+cls:'');b.innerHTML=html;if(fn) b.addEventListener('click',fn);return b}
  // a sheet from the bottom, like the lists; Back, × and a tap beside it close it
  function b7Sheet(title){var ov=document.createElement('div');ov.className='pk-ov b7-ov';ov.innerHTML='<div class="pk-sh b7-sh" role="dialog" aria-modal="true"><div class="pk-gr" aria-hidden="true"></div><h3></h3><div class="b7-in"></div></div>';
    var sh=ov.firstChild,o={ov:ov,in:sh.querySelector('.b7-in'),close:function(){pkClose();if(ov.isConnected) ov.remove()}};sh.setAttribute('aria-label',title);sh.querySelector('h3').textContent=title;
    ov.addEventListener('click',function(e){if(e.target===ov) o.close()});pgeOwn();document.body.appendChild(ov);winX(sh,o.close);winOpen(ov,o.close);return o}

  // ---- 1 · hold a widget's title: Reverse and Max of its channels, right on the card ----
  function wiFix(d,v,nowEl,cvEl){var c=C.ch[v],r=document.createElement('div');r.className='b7-r';
    var rv=b7Btn('',''),s=document.createElement('div');s.className='b7-s';
    var mn=document.createElement('button'),tx=document.createElement('span'),pl=document.createElement('button');mn.type=pl.type='button';mn.innerHTML=b7I('minus');pl.innerHTML=b7I('plus');
    mn.setAttribute('aria-label','Less maximum power');pl.setAttribute('aria-label','More maximum power');s.appendChild(mn);s.appendChild(tx);s.appendChild(pl);r.appendChild(rv);r.appendChild(s);d.appendChild(r);
    var paint=function(){var on=!!c.inv,k=on+'|'+c.max,lk=plkC(v),o=Math.round(rt.o[v]||0),t=(o>0?'+':'')+o+'%',cv=cvName(c.cv||[25,50,75])+(on?' \u00b7 reversed':'');
      if(r._k!==k){r._k=k;rv.innerHTML=b7I('rev')+'<span>'+(on?'Reversed':'Reverse')+'</span>';rv.classList.toggle('on',on);rv.setAttribute('aria-pressed',String(on));tx.innerHTML=(c.max||100)+'%<small>Max</small>'}
      if(nowEl.textContent!==t) nowEl.textContent=t;if(cvEl.textContent!==cv) cvEl.textContent=cv;
      if(rv.disabled!==lk) rv.disabled=lk;var a=lk||(c.max||100)<=10,b=lk||(c.max||100)>=100;if(mn.disabled!==a) mn.disabled=a;if(pl.disabled!==b) pl.disabled=b};
    rv.addEventListener('click',function(){if(plkC(v)) return;
      // the motor goes to 0 first, and stays there for a moment, so it never jumps from one way to the other
      delete RAMP[v];delete CRZ.v[v];CRZ.skip=true;setT(v,0,false);CRZ.skip=false;rt.o[v]=0;REV0[v]=performance.now()+300;last=null;tick();
      c.inv=!c.inv;syncChannel(v);save();if(S.connected&&isHall((v/PER)|0)) sendHallCfg();last=null;feedback('ok');paint()});
    var mx=function(n){c.max=Math.max(10,Math.min(100,Math.round((c.max||100)/5)*5+n));syncChannel(v);save();feedback('tap');paint()};
    mn.addEventListener('click',function(){mx(-5)});pl.addEventListener('click',function(){mx(5)});
    paint();return paint}

  // ---- 2 · the hub that did not answer: try all again, or drive without it ----
  function nhSkipSet(){var o={},f=S.failHub;if(S.skip) Object.keys(S.skip).forEach(function(s){if(slotOn(+s)) o[s]=1});if(f>=0) o[f]=1;return o}
  function nhNames(l){l=l.map(function(s){return String(+s+1)});return 'Hub '+(l.length>1?l.slice(0,-1).join(', ')+' and ':'')+l[l.length-1]}
  function nhFailPaint(){var bx=$('#bdNoHub');if(!bx) return;var c=bx.querySelector('.bl-c'),t=c.querySelector(':scope > b'),p=c.querySelector('p'),go=$('#bdNoHubGo'),b=$('#bdSkipGo'),f=S.failHub,on=f>=0&&slotOn(f)&&!S.connected&&RH(),n=activeSlots().length,k='';
    if(!bx._t){bx._t=t.textContent;bx._p=p.textContent}
    var out=on?nhSkipSet():{},left=activeSlots().filter(function(s){return !out[s]}).length,can=on&&left>0,tg=on?hubKindTag(f):'';
    var w=on?(n>1?'All hubs stopped. Switch Hub '+(f+1)+' on and try again'+(can?', or drive without it.':'.'):'Switch it on and hold it close to the phone, then try again.'):'';
    // build 397: while the app tries again by itself the card says so (it kept "tap below" over a button that reads Stop trying), and a refused permission
    // has its own words and the way to Android's settings: after two refusals Android does not ask again, so Try again alone led nowhere
    var den=!on&&!S.connected&&hubMsg===HUB_TEXT.denied;
    if(RC.on) w=(RC.left>0?'Next try in '+RC.left+' sec':'Trying now')+'. The motors are at 0.';
    if(!on&&(RC.on||den)){v2T(t,den&&!RC.on?'Bluetooth permission is off':'Hub link lost: try '+RC.n+' of 5');v2T(p,RC.on?w:'Android keeps the app from the hub. Open App settings, tap Permissions and allow Nearby devices, then connect again.')}
    else{
    v2T(t,on?'Hub '+(f+1)+(tg?' ('+tg+')':'')+' did not answer':bx._t);v2T(p,on?w:bx._p)}
    if(!RC.on) v2T(go,on?(n>1?'Try all '+n+' again':'Try again'):'Connect hub');
    if(!b){b=b7Btn('b7-skip','');b.id='bdSkipGo';b.addEventListener('click',function(){if(b._app) appSettings();else nhSkipGo()});go.after(b)}
    b._app=den&&!RC.on;if(b.hidden!==!(can||b._app)) b.hidden=!(can||b._app);if(can) v2T(b,'Drive without '+nhNames(Object.keys(out)));else if(b._app) v2T(b,'App settings')}
  function appSettings(){feedback('tap');try{if(NB&&NB.appSettings){NB.appSettings();return}}catch(_){}toast('Open Android Settings, Apps, MK6 Console, Permissions.',5000)}
  // true when the card is in view: then a message with the same words is not needed on top of it
  function nhFailShow(){var bx=$('#bdNoHub');if(!bx) return false;bx.classList.remove('gone');nhFailPaint();var on=bdSeen()&&C.layout==='board'&&!!C.board.length&&!bdEditing;
    // on a short screen, or a board scrolled down, the card comes into view by itself
    if(on) setTimeout(function(){var c=bx.querySelector('.bl-c'),r=c.getBoundingClientRect();if(r.height&&(r.top<56||r.bottom>innerHeight-(dashOn()?0:90))) c.scrollIntoView({block:'center'})},60);
    return on}
  function nhSkipGo(){if(S.connected||S.failHub<0) return;if(bdEditing){toast('Finish editing first, then connect the hub.');return}
    if(S.bt===false){$('#btBtn').click();return}
    var o=nhSkipSet();if(!activeSlots().some(function(s){return !o[s]})) return;if(RC.on) rcStop();
    HPOS={};if(LG){LG.info=[];LG.good=null;LG.weak={}}
    S.skip=o;S.failHub=-1;SKIPKEEP=true;v2Conn();feedback('tap');nhFailPaint();
    if(S.connected) toast('Driving without '+nhNames(Object.keys(o))+'. Connect again later to use every hub.',5000)}
  window.mk6SkipGo=nhSkipGo;

  // ---- 6 · What's new is also a list to tick on the real hub ----
  var TSTK='mk6tests';
  function tstAll(){try{var o=JSON.parse(localStorage.getItem(TSTK)||'{}');return o&&typeof o==='object'?o:{}}catch(_){return {}}}
  function tstPut(k,s,n){var a=tstAll();if(!s) delete a[k];else a[k]={s:s,n:String(n||'').slice(0,300)};
    // builds that are no longer in the list are forgotten
    var known={};CHANGES.forEach(function(c){c.items.forEach(function(x,i){known[c.b+':'+i]=1})});Object.keys(a).forEach(function(q){if(!known[q]) delete a[q]});
    try{localStorage.setItem(TSTK,JSON.stringify(a))}catch(_){toast('App storage is full: the tick was not saved.')}}
  function wnTest(bx,list,ai){var a=tstAll(),keys=[],hd=document.createElement('div');hd.className='wn-hd';
    hd.innerHTML='<div class="wn-pr"><b></b><span><i></i></span></div>';var cp=b7Btn('pri wn-cp',b7I('copy')+'<span>Copy my list</span>',function(){v2Copy(txt(),'List copied. Paste it in a message.')});hd.appendChild(cp);
    var prog=function(){var n=keys.filter(function(k){return a[k]}).length;hd.querySelector('b').textContent='Tried '+n+' of '+keys.length;hd.querySelector('i').style.width=(keys.length?n/keys.length*100:0)+'%'};
    var txt=function(){var n=keys.filter(function(k){return a[k]}).length,o=['MK6 Console build '+ai.build+', tried '+n+' of '+keys.length];
      list().forEach(function(c){o.push('','Build '+c.b);c.items.forEach(function(x,i){var r=a[c.b+':'+i];o.push('['+(!r?'Not tried':r.s===1?'Works':'Problem')+'] '+x[1]+(r&&r.s===2&&r.n?'\n  Note: '+r.n:''))})});return o.join('\n')};
    return {hd:hd,row:function(li,k){keys.push(k);var r=document.createElement('div');r.className='b7-r wn-c';
        var ok=b7Btn('ok',b7I('check')+'<span>Works</span>',function(){set(1)}),no=b7Btn('no',b7I('alert')+'<span>Problem</span>',function(){set(2)}),nt=null;
        var paint=function(){var s=a[k]?a[k].s:0;ok.setAttribute('aria-pressed',String(s===1));no.setAttribute('aria-pressed',String(s===2));
          if(s===2&&!nt){nt=document.createElement('textarea');nt.className='wn-nt';nt.rows=1;nt.maxLength=300;nt.placeholder='What happened? (you can leave this empty)';nt.setAttribute('aria-label','What happened');nt.value=a[k].n||'';
            var fit=function(){nt.style.height='auto';nt.style.height=Math.max(48,nt.scrollHeight+2)+'px'};nt.addEventListener('input',function(){a[k]={s:2,n:nt.value};tstPut(k,2,nt.value);fit()});li.appendChild(nt);setTimeout(fit,0)}
          else if(s!==2&&nt){nt.remove();nt=null}prog()};
        // a second tap on the same answer takes it back; the note is kept while the sheet is open
        var set=function(s){var was=a[k],n=was&&was.n||r._n||'';if(was&&was.n) r._n=was.n;if(was&&was.s===s) delete a[k];else a[k]={s:s,n:n};tstPut(k,a[k]?s:0,n);feedback('tap');paint()};
        r.appendChild(ok);r.appendChild(no);li.classList.add('wn-li');li.appendChild(r);paint()},prog:prog}}

  // ---- 7 · a program to another model ----
  function inCfg(cfg,f){var o=C;C=cfg;try{return f()}finally{C=o}}
  // every program that goes along: this one and those its "run" blocks start
  function cpSet(q){var l=[],go=function(x){if(!x||l.indexOf(x)>=0) return;l.push(x);pgOf(x).s.forEach(function(k){pgEach(k.s,function(b){if(b.t==='prog') go(pgBy(b.id))})})};go(q);return l}
  // the channels they use and what each has to be there: m motor, l light, s servo, t motor that knows its angle, e sensor socket
  function cpUses(l){var u={},add=function(c,k){if(c>=0){(u[c]=u[c]||{})[k]=1}},cond=function(q){if(!q) return;if(q.k==='dist'||q.k==='col'||q.k==='sd'||q.k==='sc') add(q.c,'e');else if(q.k==='stk'||q.k==='ang') add(q.c,'t');else if(q.k==='pow') add(q.c,C.ch[q.c].kind==='light'?'l':'m')};
    l.forEach(function(x){pgOf(x).s.forEach(function(k){pgXd(k.q,cond);pgEach(k.s,function(q){pgXs(q,cond);
      if(q.j) q.j.forEach(function(e){add(e[0],e[5]?'s':'m')});else if(q.t==='servo'||q.t==='vsrv') add(q.c,'s');else if(q.t==='turn'||q.t==='vturn') add(q.c,'t');else if(q.c>=0) add(q.c,C.ch[q.c].kind==='light'?'l':'m')})})});
    return Object.keys(u).map(Number).sort(function(a,b){return a-b}).map(function(c){return {c:c,k:u[c],t:tagOf(c),n:C.ch[c].name}})}
  function cpFits(cfg,k){return inCfg(cfg,function(){return activeIdx().filter(function(i){var s=(i/PER)|0,li=C.ch[i].kind==='light';
      if(k.e) return isLego(s);if(k.l) return li;if(li) return false;if(k.s) return !!pgSvR(i);if(k.t) return isLego(s)&&C.ch[i].hm!==1;return !(isMi(s)&&i===miSvCh(s))}).map(function(i){return {i:i,t:tagOf(i),n:C.ch[i].name}})})}
  var CPW={e:'socket on a LEGO hub',l:'light channel',s:'servo',t:'LEGO motor',m:'motor channel'};
  function cpOpen(q){var set=cpSet(q),uses=cpUses(set),ps=store.profiles.filter(function(p){return p.id!==store.active}),from=(activeProfile()||{}).name||'this model',to=ps[0],map={};if(!to) return;
    var sh=b7Sheet('Copy \u201c'+(q.name||'Program')+'\u201d');sh.ov.classList.add('b7-cp');
    var chips=document.createElement('div');chips.className='b7-ch';chips.setAttribute('role','radiogroup');chips.setAttribute('aria-label','Copy to which model');
    var tip=document.createElement('p');tip.className='b7-p';var rows=document.createElement('div'),msg=document.createElement('p');msg.className='b7-p b7-w';var go=b7Btn('pri b7-go','Copy');
    [chips,tip,rows,msg,go].forEach(function(e){sh.in.appendChild(e)});
    ps.forEach(function(p){var b=b7Btn('',tkEsc(p.name||'(no name)'),function(){to=p;feedback('tap');pick()});b.setAttribute('role','radio');b._p=p;chips.appendChild(b)});
    function pick(){map={};uses.forEach(function(u){var f=cpFits(to.cfg,u.k),nm=String(u.n||'').trim().toLowerCase(),m=nm&&f.filter(function(x){return String(x.n||'').trim().toLowerCase()===nm})[0];
        if(m&&!uses.some(function(o){return map[o.c]===m.i})) map[u.c]=m.i});paint()}
    function paint(){[].forEach.call(chips.children,function(b){var on=b._p===to;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))});
      rows.innerHTML='';tip.textContent=uses.length?'Which channel does each job there?':'This program uses no channel, so it can go as it is.';var miss='';
      uses.forEach(function(u){var f=cpFits(to.cfg,u.k),cur=f.filter(function(x){return x.i===map[u.c]})[0],r=document.createElement('div');r.className='b7-row';
        r.innerHTML='<span><b></b><small></small></span>'+b7I('arrow');r.querySelector('b').textContent=u.t+' '+(u.n||'');r.querySelector('small').textContent='in '+from;
        if(!f.length&&!miss) miss=(to.name||'That model')+' has no '+CPW[u.k.e?'e':u.k.l?'l':u.k.s?'s':u.k.t?'t':'m']+' for '+u.t+'.';
        var b=b7Btn('b7-pk'+(cur?'':' on'),'<span>'+tkEsc(cur?cur.t+' '+(cur.n||''):f.length?'Choose\u2026':'None there')+'</span>'+b7I('chev'),function(){
          var s=document.createElement('select');s.setAttribute('aria-label',u.t+' '+(u.n||'')+' \u2192 '+(to.name||''));if(cur==null){s.insertAdjacentHTML('beforeend','<option value="">Choose\u2026</option>')}
          f.forEach(function(x){var o=document.createElement('option');o.value=String(x.i);o.textContent=x.t+' \u00b7 '+(x.n||'');o.disabled=uses.some(function(z){return z!==u&&map[z.c]===x.i});s.appendChild(o)});s.value=cur?String(cur.i):'';
          s.addEventListener('change',function(){if(s.value==='') delete map[u.c];else map[u.c]=+s.value;paint()});pgeOwn();pkOpen(s)});
        b.setAttribute('aria-label',u.t+' '+(u.n||'')+': '+b.textContent);b.disabled=!f.length;r.appendChild(b);rows.appendChild(r)});
      var full=(to.cfg.seq||[]).length+set.length>MAX_SEQ;
      msg.textContent=full?(to.name||'That model')+' has no room: '+MAX_SEQ+' programs is the most.':miss||(set.length>1?set.length+' programs go along, because this one runs '+(set.length===2?'another one.':'others.'):'');msg.hidden=!msg.textContent;
      go.disabled=full||!!miss||uses.some(function(u){return map[u.c]==null})}
    go.addEventListener('click',function(){if(go.disabled) return;var id={},L=to.cfg.seq||(to.cfg.seq=[]);set.forEach(function(x){id[x.id]=uid()});
      var nm=function(n){n=n||'Program';var t=n,k=2;while(L.some(function(y){return y.name===t})) t=n.slice(0,20)+' '+(k++);return t.slice(0,24)};
      set.forEach(function(x){var pg=JSON.parse(JSON.stringify(pgOf(x)));pgSwap(pg,function(c){return map[c]==null?c:map[c]});pg.s.forEach(function(k){pgEach(k.s,function(b){if(b.t==='prog'&&id[b.id]) b.id=id[b.id]})});
        var o={id:id[x.id],name:nm(x.name),loop:false,reps:1,speed:x.speed||1,delay:x.delay||0,tk:{b:[],l:[],z:null,mk:[]},pg:cleanPg(pg)};if(x.nq) o.nq=true;if(x.fr) o.fr=true;L.push(o)});
      save();sh.close();feedback('ok');toast('Copied to '+(to.name||'the other model')+(set.length>1?' ('+set.length+' programs)':'')+'. Try it there with the wheels off the ground first.',5000)});
    pick()}

  // ---- 8 · earlier boards ----
  var HBN={di:'Distance',vs:'Program slider',pg:'Program',e:'E-Stop',cam:'Camera',dm:'Safety hold',ds:'Dial selector',tm:'Session timer',pv:'Practice view',tl:'Timeline'};
  function hbNames(b){return (b||[]).map(function(it){return it.lbl||HBN[it.k]||CHKN[it.k]||'a widget'})}
  function hbDiff(a,b){a=hbNames(a);hbNames(b).forEach(function(n){var i=a.indexOf(n);if(i>=0) a.splice(i,1)});return a}
  // what this board does not have yet, or still had, next to the one after it
  function hbWhat(old,next){var add=hbDiff(next,old),gone=hbDiff(old,next),w=function(l){return l.length===1?l[0]:l.length+' widgets'};
    return add.length?', before '+w(add)+(add.length>1?' were':' was')+' added':gone.length?', still with '+w(gone):old.length?', other places or settings':''}
  function hbWhen(t){var d=new Date(+t),n=new Date(),y=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1),h=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
    return (d.toDateString()===n.toDateString()?'Today':d.toDateString()===y.toDateString()?'Yesterday':d.toLocaleDateString([],{day:'numeric',month:'short'}))+', '+h}
  function hbPic(b){var l=dashOn(),k='g',W=l?48:24,H=l?24:38,rx=0,ry=0,rh=0,g=(b||[]).map(function(it){if(l) return it[k];
      // upright the board is two columns, filled in order; a wide widget takes both, a tall one two rows
      var w=it.w===2||it.k==='d'?24:12,h=it.h===2?24:12,at;if(rx+w>24){rx=0;ry+=rh;rh=0}at=[rx,ry,w,h];rx+=w;rh=Math.max(rh,h);return at}).filter(function(x){return Array.isArray(x)&&x.length===4});g.forEach(function(x){H=Math.max(H,x[1]+x[3])});
    return '<svg class="hb-p'+(l?' l':'')+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+g.map(function(x){return '<rect x="'+(x[0]+.5)+'" y="'+(x[1]+.5)+'" width="'+(x[2]-1)+'" height="'+(x[3]-1)+'" rx="1.5"/>'}).join('')+'</svg>'}
  function hbCount(b){return b.length+(b.length===1?' widget':' widgets')}
  function hbOpen(){if(!bdEditing) return;var sh=b7Sheet('Earlier boards'),now=JSON.stringify(C.board),l=snapLoad().filter(function(x){return x.p===store.active&&JSON.stringify(x.b)!==now}).slice(0,5);
    var row=function(b,t,s,fn){var r=document.createElement('div');r.className='b7-row hb-r';r.innerHTML=hbPic(b)+'<span><b></b><small></small></span>';r.querySelector('b').textContent=t;r.querySelector('small').textContent=s;
      if(fn){var x=b7Btn('','Restore',fn);x.setAttribute('aria-label','Restore the board of '+t);r.appendChild(x)}else r.insertAdjacentHTML('beforeend','<span class="hb-now">Now</span>');sh.in.appendChild(r)};
    row(C.board,'This board',hbCount(C.board));
    l.forEach(function(x,i){row(x.b,hbWhen(x.t),hbCount(x.b)+hbWhat(x.b,i?l[i-1].b:C.board),function(){
      v2UnCheck();C.board=cleanBoard(x.b);bdPick=null;save();syncBoard();v2UnCheck();v2UnPaint();sh.close();feedback('ok');toast('Board restored. Undo brings the other one back.',4000)})});
    var p=document.createElement('p');p.className='b7-p';p.textContent=l.length?'Kept each time you tap Done. The last 5 stay.':'No earlier boards yet. One is kept each time you tap Done.';sh.in.appendChild(p)}

  // ---- a second finger: the phone makes no "click" of a tap while another finger is down (one thumb on a stick), so E-Stop on the board,
  // the Program tile, the bar of "wait for tap" and the quick actions did not feel it. Here such a tap counts as the click it is.
  // build 362 (Azim: "Buat juga untuk pepijat"): the same for every control in a widget (Light, Toggle, Gear, ...). The title of a widget
  // only opens settings, and sliders and sticks follow each finger by themselves, so those stay as they were. ----
  (function(){var F2='.dw-es,.pgt,#pgBar button,#quick button',d={},eat=0,eatT=null;
    document.addEventListener('pointerdown',function(e){if(e.isPrimary||e.pointerType!=='touch'||bdEditing) return;var x=e.target,t=x.closest&&x.closest(F2),n=!!t;if(!t&&x.closest&&x.closest('#boardGrid .bdw')&&!x.closest('.bdw-h,input,select,textarea,label,:disabled')) t=x;if(t) d[e.pointerId]={t:t,ms:n?900:500,e:e.target,x:e.clientX,y:e.clientY,at:Date.now()}},true);
    document.addEventListener('pointercancel',function(e){delete d[e.pointerId]},true);
    document.addEventListener('pointerup',function(e){var o=d[e.pointerId];delete d[e.pointerId];if(!o||Date.now()-o.at>o.ms||Math.hypot(e.clientX-o.x,e.clientY-o.y)>14||!o.t.isConnected||o.t.disabled) return;
      eat=Date.now();eatT=o.t;(o.e.isConnected?o.e:o.t).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:e.clientX,clientY:e.clientY}))},true);
    document.addEventListener('click',function(e){if(e.isTrusted&&Date.now()-eat<400&&eatT&&eatT.contains(e.target)){e.stopPropagation();e.preventDefault()}},true)})();

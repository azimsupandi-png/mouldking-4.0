  /* ---------- build 380 (Azim, Dec 31: "1 Pemilih kawalan, 2 Kawalan 3D"; sketches mk6-lakaran-setara-mocpilot 1 and 2): controls that look like the real thing ----------
     A look (it.sk) is a set of pictures: 1 steel, 2 yellow cab, 3 carbon; none = the card as before. Every part of a control is a layer with its place in
     design units (C3M, made with the pictures); a layer that takes the colour (it.cl) has a second, grey picture that a filter colours in.
     New controls: mg manual gears, ag automatic gears, hk handbrake, tc 4x4 selector, tn train control, sl turn stalk, dd speed display. */
  // build 385: set here, not with the rest of Vehicle feel (08zy), because the speed display and the gears ask for them while the first board is drawn;
  // the app did not start with the 4x4 truck or Sports car board
  var FLK3={pd:1,j:1,s:1},FLQ={g:-1,m:{}};
  var C3NM={mg:'Manual gears',ag:'Auto gears',hk:'Handbrake',tc:'4x4 selector',tn:'Train control',sl:'Turn stalk',dd:'Speed display'};
  // what the picker (09y-picker380.js) asks of the panel's own Add button; the designs he saved
  var P3F={on:false,f:1,open:false};
  function cleanMy3(a){var o=[];if(Array.isArray(a)) a.slice(0,12).forEach(function(d){if(!d||typeof d.i!=='string'||!/^bdT[A-Za-z]{1,5}$/.test(d.i)) return;var q={i:d.i,sk:[0,1,2,3].indexOf(d.sk)>=0?d.sk:0,sz:[1,2,3].indexOf(d.sz)>=0?d.sz:2};if([1,2,3,4,5].indexOf(d.cl)>=0) q.cl=d.cl;o.push(q)});return o}
  // the first channel a new control offers: the drive channel already on the board; the others start at None
  function p3Def(ch){var q=(C.board||[]).filter(function(o){return ['pd','j','tn','s'].indexOf(o.k)>=0&&isActive(o.c)})[0],lt=ch.filter(isLight);if(bdK==='sl') return [lt.length?lt[0]:ch[0],lt.length>1?lt[1]:-1,-1,-1];return [q&&bdK!=='tn'?q.c:ch[0],-1,-1,-1]}
  ICO.swatch='<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>';
  var C3LOOK=['','k','y','c'],C3COL=['','#ffc400','#e02a2a','#3b8fe0','#1D9E75','#e8e8ea'];
  // the pictures of each control: design size, and where in it every layer stands
  var C3M=/*C3M*/{auto:{l:{base:[5,50,190,294,1],keys:[117,91,48,211,14],knob:[50,98,68,96,15]}},brake:{l:{base:[11,0,188,197,5]}},gas:{l:{base:[12,8,115,302,5]}},hand:{l:{base:[5,35,160,294,1],handle:[25,147,120,71,15],lamp:[28,165,28,28,1]}},joy:{l:{base:[7,7,286,286,5],fold0:[55,55,190,190,1],fold1:[67,67,166,166,1],fold2:[79,79,142,142,1],fold3:[91,91,118,118,1],fold4:[103,103,94,94,1],fold5:[115,115,70,70,1],head:[101,101,98,98,15]}},man:{l:{base:[5,59,250,294,1],knob:[98,131,64,92,15],tag:[37,279,48,41,14]}},stalk:{l:{base:[11,5,142,139,15],lamp:[53,61,58,29,1],rod:[145,45,168,51,15]}},stop:{l:{base:[7,19,186,178,5],head:[33,26,134,126,1]}},tcase:{l:{base:[5,5,230,294,1],dome:[57,53,126,124,1],k2H:[68,60,107,85,5],k4H:[90,43,63,118,5],k4L:[65,60,107,85,5],kN:[87,42,63,119,5],lamp:[57,239,126,10,1]}},train:{l:{arm:[105,148,22,61,1],ball:[91,116,50,48,15],base:[5,5,250,294,1],rev:[195,180,36,57,1]}},wheel:{l:{base:[15,13,390,392,15]}}}/*end*/;
  function c3On(it){return !!it&&(C3K[it.k]||(C3S[it.k]&&it.sk>=1&&it.sk<=3))}
  function c3Sk(it){return it.sk>=1&&it.sk<=3?it.sk:1}
  // the colour a look has by itself: red with steel, yellow with the other two
  function c3Cl(it){return it.cl>=1&&it.cl<=5?it.cl:c3Sk(it)===1?2:1}
  // a dark or a light letter on the colour
  function c3Ink(it){var c=c3Cl(it);return c===1||c===5?'#0b0d11':'#fff'}
  (function(){
    // grey picture to colour: dark stays dark, the middle is the colour, the brightest spots stay white
    var ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),h='';s.setAttribute('width','0');s.setAttribute('height','0');s.setAttribute('aria-hidden','true');s.style.cssText='position:absolute;width:0;height:0';
    var T={1:[.965,.64,.09],2:[.90,.13,.11],3:[.20,.52,.90],4:[.09,.62,.45],5:[.93,.94,.95]};
    Object.keys(T).forEach(function(k){h+='<filter id="c3f'+k+'" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feComponentTransfer>'+['R','G','B'].map(function(q,i){var c=T[k][i];
      return '<feFunc'+q+' type="table" tableValues="0 '+[.2,.4,.6,.8].map(function(v){return Math.min(1,c*v/.8).toFixed(3)}).join(' ')+' '+(c+(1-c)*.35).toFixed(3)+'"/>'}).join('')+'</feComponentTransfer></filter>'});
    s.innerHTML=h;document.body.appendChild(s);
  })();
  function c3Src(sk,part,n,a){return 'img/c3/'+C3LOOK[sk]+'-'+part+'-'+n+(a?'-a':'')+'.webp'}
  // one layer of a control as HTML; dx, dy move it inside a stage that holds more than one part
  function c3L(it,part,n,cls,dx,dy){var q=C3M[part]&&C3M[part].l[n];if(!q) return '';var sk=c3Sk(it),f=q[4],im=function(a){return '<img alt="" draggable="false" src="'+c3Src(sk,part,n,a)+'"'+(a?' style="filter:url(#c3f'+c3Cl(it)+')"':'')+'>'};
    return '<span class="c3l '+(cls||'')+'" style="--x:'+(q[0]+(dx||0))+';--y:'+(q[1]+(dy||0))+';--lw:'+q[2]+';--lh:'+q[3]+'">'+(f&1?im(0):'')+(f>>sk&1?im(1):'')+'</span>'}
  // the stage of a control: W x H design units, as large as its place on the board allows
  function c3Stage(W,H,h){var b=nwEl('div','c3');b.style.setProperty('--W',W);b.style.setProperty('--H',H);b.innerHTML='<div class="c3a" style="--W:'+W+';--H:'+H+'">'+h+'</div>';b.a=b.firstChild;
    b.pt=function(e){var r=b.a.getBoundingClientRect();return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};return b}
  function c3Mv(e,x,y,r){var t='translate(calc('+x.toFixed(2)+'*var(--u)),calc('+y.toFixed(2)+'*var(--u)))'+(r?' rotate('+r.toFixed(2)+'deg)':'');if(e&&e.__t!==t){e.__t=t;e.style.transform=t}}
  function c3Tog(e,c,on){if(e&&e['__'+c]!==on){e['__'+c]=on;e.classList.toggle(c,on)}}
  function c3Txt(e,t){if(e&&e.__x!==t){e.__x=t;e.textContent=t}}
  // the title row of the card: while editing it stays for the tools; while driving only the channel chip is left
  function c3Head(el,it,text,out){el.classList.add('c3w');var hd=bdHead(el,text,it,out),h=el.querySelector('.bdw-h');if(h) h.classList.add('c3h');return hd}

  // ---- what stands between the controls and the motor of a channel: gears, 4x4 selector, handbrake ----
  var C3Q={g:-1,m:{},f:{}};
  function c3Scan(){var g=window.__bdGen||0,n=(C.board||[]).length;if(C3Q.g===g&&C3Q.b===C.board&&C3Q.n===n) return C3Q;
    var m={},f={},at=function(c){return m[c]||(m[c]={g:null,t:null,h:[],n:null,drv:0})};
    (C.board||[]).forEach(function(o){
      if(o.k==='mg'||o.k==='ag'){if(!at(o.c).g) at(o.c).g=o}
      else if(o.k==='tc'){if(!at(o.c).t) at(o.c).t=o;if(o.d>=0&&o.d!==o.c) f[o.d]=o}
      else if(o.k==='hk') at(o.c).h.push(o);
      else if(o.k==='tn'){at(o.c).n=o;at(o.c).drv++}
      else if(['s','pd','b','n','y','g','lv','st'].indexOf(o.k)>=0) at(o.c).drv++;
      else if(o.k==='j'||o.k==='d'||o.k==='xy'||o.k==='dp'||o.k==='xf'||o.k==='m') chOfIt(o).forEach(function(c){at(c).drv++})});
    // a second drive motor or a pair runs with the first: what holds one holds both
    return C3Q={g:g,b:C.board,n:n,m:m,f:f}}
  // gears alone on a channel run the motor themselves, as the Gear lever does; with pedals or a stick beside them they only set how that drives
  function c3Alone(it){var q=c3Scan().m[it.c];return !q||!q.drv}
  function c3GearV(it,g){if(it.k==='ag') return g==='D'?100:g==='R'?-(it.rp||50):0;if(g==='R') return -(it.rp||40);if(g==='N') return 0;return (it.gf&&it.gf[+g-1])||C3GF[+g-1]}
  function c3Gear(it){return it._g||(it._g=c3Alone(it)?(it.k==='ag'?'P':'N'):(it.k==='ag'?'D':'1'))}
  function c3Tc(it){return it._t||'4H'}
  // 1 = nothing in the way; 0 = held; a minus turns the motor the other way
  function dlF(c){var Q=c3Scan(),q=Q.m[c],fr=Q.f[c],f=1;
    if(fr){var t0=c3Tc(fr);if(t0==='2H'||t0==='N') return 0;return dlF(fr.c)}
    if(!q) return 1;
    if(q.h.some(function(o){return o._h})) return 0;
    if(q.t){var t=c3Tc(q.t);if(t==='N') return 0;if(t==='4L') f=(q.t.lo||40)/100}
    if(q.g&&!c3Alone(q.g)){if(flAuto(c,q.g)) flGear(c,q.g);else f*=c3GearV(q.g,c3Gear(q.g))/100}
    return f}
  // channels held at 0 by a handbrake, N or P stop at once, without the ramp
  function dlHeld(c){return dlF(c)===0}
  // the front axle does what the drive channel is asked to do
  var C3FO={};
  function dlMirror(){var f=c3Scan().f;if(C3FO!==f){Object.keys(C3FO).forEach(function(d){if(!f[d]&&rt.t[d]) setT(+d,0,false)});C3FO=f}Object.keys(f).forEach(function(d){var v=rt.t[f[d].c]||0;if((rt.t[d]||0)!==v&&!plk(f[d])) setT(+d,v,false)})}
  // a finger on a control: the handlers of every new control go through here
  function c3Touch(b,it,down,move,up){var id=null,go=false;
    b.addEventListener('pointerdown',function(e){if(bdEditing||id!==null||e.target.closest('button')) return;e.preventDefault();if(S.estop||plk(it)) return;id=e.pointerId;try{b.setPointerCapture(id)}catch(_){}noteInput();go=true;down(e)});
    b.addEventListener('pointermove',function(e){if(e.pointerId!==id) return;if(S.estop||plk(it)) return;move(e)});
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){b.addEventListener(n,function(e){if(e.pointerId!==id) return;id=null;if(up) up(e,n==='pointerup')})});
    b.addEventListener('contextmenu',function(e){e.preventDefault()});return function(){return id!==null}}
  function c3Key(b,lab,f){b.setAttribute('role','slider');b.setAttribute('aria-label',lab);b.tabIndex=0;b.addEventListener('keydown',function(e){var d=e.key==='ArrowUp'||e.key==='ArrowRight'?1:e.key==='ArrowDown'||e.key==='ArrowLeft'?-1:0;if(!d||bdEditing||S.estop||plk(it0(b))) return;e.preventDefault();noteInput();f(d)})}
  function it0(b){return b.__it}

  /* ---- gears (mg: R N 1-6 in an H; ag: P R N D in a line) ---- */
  function c3GearSet(it,g,quiet){if(c3Gear(it)===g) return;it._g=g;if(!quiet){feedback('tick');dialBuzz()}
    if(c3Alone(it)){delete RAMP[it.c];if(g==='P') NWFAST[it.c]=1;setT(it.c,wOut(it,c3GearV(it,g)),false)}else if(dlHeld(it.c)) NWFAST[it.c]=1}
  function mgPos(it){var n=it.n>=2&&it.n<=6?it.n:6,X=[62,107.5,152.5,198],o={N:[130,180]};o.R=[X[0],98];for(var i=1;i<=n;i++) o[i]=[X[Math.ceil(i/2)],i%2?98:262];return o}
  function gearBuild(el,it,w){var c=it.c,au=it.k==='ag';if(!isActive(c)) return false;
    var hd=c3Head(el,it,C3NM[it.k]+' · '+tagOf(c)+' · '+C.ch[c].name,true),P,ord,W=au?200:260,H=au?330:336,part=au?'auto':'man',h=c3L(it,part,'base');
    if(au){P={P:[84,96],R:[84,152],N:[84,208],D:[84,264]};ord=['P','R','N','D'];
      h+='<span class="c3clip">'+c3L(it,'auto','keys')+'</span>'+ord.map(function(k){return '<b class="c3t c3ak" data-g="'+k+'" style="--x:141;--y:'+(P[k][1]+16)+';--z:26">'+k+'</b>'}).join('')}
    else{P=mgPos(it);ord=['R','N'].concat([1,2,3,4,5,6].filter(function(i){return P[i]}).map(String));h+=c3L(it,'man','tag')+'<b class="c3t c3tag" style="--x:61;--y:297;--z:25"></b>'}
    h+='<i class="c3sh" style="--x:'+(au?84:130)+';--y:'+(au?152:180)+';--lw:56;--lh:44"></i>'+c3L(it,part,'knob','c3kn');
    var b=c3Stage(W,H,h),kn=b.querySelector('.c3kn'),sh=b.querySelector('.c3sh'),cl=b.querySelector('.c3clip'),tg=b.querySelector('.c3tag'),tx=[].slice.call(b.querySelectorAll('[data-g]')),fr=null;b.__it=it;
    if(!au&&(it.n||6)<6) [].forEach.call([5,6,4,3].filter(function(i){return !P[i]}),function(i){var q=mgPos({n:6})[i],x=nwEl('i','c3cov');x.style.cssText='--x:'+(q[0]-13)+';--y:'+(i%2?84:190)+';--lw:26;--lh:'+(i%2?84:92);b.a.insertBefore(x,b.a.children[1])});
    // the place of the slots nearest to the finger: a gear is taken only near its end, and letting go in the middle gives N
    var near=function(p,rel){
      if(au){var y=Math.max(96,Math.min(264,p[1]-10)),k=ord[Math.round((y-96)/56)];return {x:84,y:y,g:k}}
      var bar=[Math.max(62,Math.min(198,p[0])),180],best={x:bar[0],y:180,g:rel?'N':null,d:Math.hypot(p[0]-bar[0],p[1]-180)};
      ord.forEach(function(k){if(k==='N') return;var q=P[k],lo=Math.min(q[1],180),hi=Math.max(q[1],180),y=Math.max(lo,Math.min(hi,p[1])),d=Math.hypot(p[0]-q[0],p[1]-y);
        if(d<best.d-.01){var f=Math.abs(y-180)/82;best={x:q[0],y:y,g:f>(rel?.42:.62)?k:rel?'N':null,d:d}}});return best};
    var busy=c3Touch(b,it,function(e){var p=b.pt(e),n;fr=near(p);
        // a tap on a number or letter goes straight there
        if(au){n=fr.g}else ord.forEach(function(k){if(k!=='N'&&Math.hypot(p[0]-P[k][0],p[1]-P[k][1]-(P[k][1]<180?-26:26))<30) n=k});
        if(n){fr={x:P[n][0],y:P[n][1],g:n}}if(fr.g) c3GearSet(it,fr.g);b.classList.add('drag');m.upd()},
      function(e){fr=near(b.pt(e));if(fr.g) c3GearSet(it,fr.g);m.upd()},
      function(e){b.classList.remove('drag');if(!au&&fr&&!fr.g) c3GearSet(it,Math.abs(fr.y-180)/82>.42?ord.filter(function(k){return k!=='N'&&P[k][0]===fr.x&&(P[k][1]<180)===(fr.y<180)})[0]||'N':'N');fr=null;m.upd()});
    c3Key(b,C3NM[it.k]+', channel '+tagOf(c),function(d){var i=Math.max(0,Math.min(ord.length-1,ord.indexOf(c3Gear(it))+(au?-d:d)));c3GearSet(it,ord[i]);m.upd()});
    el.appendChild(b);var m={};
    m.upd=function(){
      // alone it shows what the motor is really asked to do: E-Stop or another control that writes 0 puts it in neutral
      if(!busy()&&c3Alone(it)&&!rt.t[c]&&c3GearV(it,c3Gear(it))) it._g=au?'P':'N';
      var g=c3Gear(it),q=fr||{x:(P[g]||P.N)[0],y:(P[g]||P.N)[1]},ox=au?84:130,oy=au?152:180;c3Mv(kn,q.x-ox,q.y-oy);c3Mv(sh,q.x-ox,q.y-oy);
      if(tg) c3Txt(tg,g);if(cl&&cl.__g!==g){cl.__g=g;var i=ord.indexOf(g);cl.style.clipPath='inset('+((112+56*i-28)/330*100)+'% 0 '+(100-(112+56*i+28)/330*100)+'% 0)'}
      tx.forEach(function(e){c3Tog(e,'on',e.getAttribute('data-g')===g)});
      if(b.__v!==g){b.__v=g;b.setAttribute('aria-valuetext',g)}
      if(hd) c3Txt(hd,g);c3Tog(b,'dis',!!S.estop||plk(it))};
    b.a.style.setProperty('--ink',c3Ink(it));m.upd();w.mtr=m;w.st=function(){return it._g};return true}

  /* ---- handbrake (hk) ---- */
  function hkSet(it,on){if(!!it._h===on) return;it._h=on;NWFAST[it.c]=1;feedback(on?'hold':'tap')}
  function hkBuild(el,it,w){var c=it.c;if(!isActive(c)) return false;
    var hd=c3Head(el,it,'Handbrake · '+tagOf(c)+' · '+C.ch[c].name,true),b=c3Stage(170,320,c3L(it,'hand','base')+c3L(it,'hand','lamp','c3lit')+'<i class="c3sh" style="--x:85;--y:166;--lw:112;--lh:40"></i>'+c3L(it,'hand','handle','c3kn')),kn=b.querySelector('.c3kn'),sh=b.querySelector('.c3sh'),lm=b.querySelector('.c3lit'),fy=null,y0=0,mv=false;b.__it=it;
    var busy=c3Touch(b,it,function(e){y0=b.pt(e)[1];fy=null;mv=false},function(e){var y=b.pt(e)[1];if(!mv&&Math.abs(y-y0)<8) return;if(!mv){mv=true;b.classList.add('drag')}fy=Math.max(98,Math.min(232,(it._h?98:232)+y-y0));m.upd()},
      function(e,ok){b.classList.remove('drag');if(mv) hkSet(it,fy<165);else if(ok) hkSet(it,!it._h);fy=null;m.upd()});
    c3Key(b,'Handbrake, channel '+tagOf(c),function(d){hkSet(it,d>0);m.upd()});b.setAttribute('role','switch');
    el.appendChild(b);var m={};
    m.upd=function(){var y=(fy===null?(it._h?98:232):fy)-160;c3Mv(kn,0,y);c3Mv(sh,0,y);c3Tog(lm,'on',!!it._h);var t=it._h?'On':'Off';if(b.__v!==t){b.__v=t;b.setAttribute('aria-checked',String(!!it._h))}if(hd) c3Txt(hd,t);c3Tog(b,'dis',plk(it))};
    m.upd();w.mtr=m;return true}

  /* ---- 4x4 selector (tc): c drive, d front axle motor, e front lock, f rear lock ---- */
  var TCO=['2H','4H','N','4L'],TCA={'2H':150,'4H':110,'N':70,'4L':30};
  function tcSet(it,t){if(c3Tc(it)===t) return;it._t=t;feedback('tick');dialBuzz();if(dlHeld(it.c)) NWFAST[it.c]=1;if(it.d>=0&&dlHeld(it.d)) NWFAST[it.d]=1}
  function tcBuild(el,it,w){var c=it.c;if(!isActive(c)||(it.d>=0&&!isActive(it.d))) return false;
    var hd=c3Head(el,it,'4x4 selector · '+tagOf(c)+' · '+C.ch[c].name,true),h=c3L(it,'tcase','base')+c3L(it,'tcase','dome');
    TCO.forEach(function(k){h+=c3L(it,'tcase','k'+k,'c3tk c3-'+k)});
    TCO.forEach(function(k){var a=TCA[k]*Math.PI/180;h+='<b class="c3t c3tl" data-g="'+k+'" style="--x:'+(120+98*Math.cos(a)).toFixed(1)+';--y:'+(122-90*Math.sin(a)).toFixed(1)+';--z:19">'+k+'</b>'});
    h+='<span class="c3lk0">'+c3L(it,'tcase','lamp','c3lit')+'</span><span class="c3lk1">'+c3L(it,'tcase','lamp','c3lit')+'</span>';
    var b=c3Stage(240,300,h),ks=TCO.map(function(k){return b.querySelector('.c3-'+k)}),tl=[].slice.call(b.querySelectorAll('.c3tl')),li=b.querySelectorAll('.c3lit'),lk=[];b.__it=it;
    [['e','Front axle lock',36],['f','Rear axle lock',124]].forEach(function(q,i){var u=nwEl('button','c3b');u.type='button';u.setAttribute('aria-label',q[1]);u.style.cssText='--x:'+q[2]+';--y:204;--lw:80;--lh:58';
      u.addEventListener('click',function(){if(bdEditing||S.estop||plk(it)) return;noteInput();var ch=it[q[0]];
        if(!(ch>=0)){toast(q[1]+': pick its channel in this control\u2019s settings first.',3500);return}
        feedback('tap');delete RAMP[ch];setT(ch,rt.t[ch]?0:(it.lp||100),false);m.upd()});b.a.appendChild(u);lk.push(u)});
    var pick=function(e){var p=b.pt(e),x=p[0]-120,y=122-p[1];if(Math.hypot(x,y)<14) return;var a=Math.atan2(y,x)*180/Math.PI;if(a<-90) a+=360;var t=TCO[0],d=1e9;TCO.forEach(function(k){var q=Math.abs(TCA[k]-a);if(q<d){d=q;t=k}});tcSet(it,t);m.upd()};
    c3Touch(b,it,function(e){if(b.pt(e)[1]<204) pick(e)},function(e){if(b.pt(e)[1]<250) pick(e)});
    c3Key(b,'4x4 selector, channel '+tagOf(c),function(d){tcSet(it,TCO[Math.max(0,Math.min(3,TCO.indexOf(c3Tc(it))+d))]);m.upd()});
    el.appendChild(b);b.a.style.setProperty('--on',c3Sk(it)===1&&c3Cl(it)===2?'#d01712':C3COL[c3Cl(it)]);var m={};
    m.upd=function(){var t=c3Tc(it),i=TCO.indexOf(t);ks.forEach(function(k,n){c3Tog(k,'on',n===i)});tl.forEach(function(e,n){c3Tog(e,'on',n===i)});
      ['e','f'].forEach(function(q,n){var on=it[q]>=0&&!!rt.t[it[q]];c3Tog(li[n],'on',on);if(lk[n].__p!==on){lk[n].__p=on;lk[n].setAttribute('aria-pressed',String(on))}});
      if(b.__v!==t){b.__v=t;b.setAttribute('aria-valuetext',t)}if(hd) c3Txt(hd,t);c3Tog(b,'dis',!!S.estop||plk(it))};
    m.upd();w.mtr=m;return true}

  /* ---- train control (tn): 8 notches and a way lever; the speed glides from notch to notch ---- */
  function tnGo(it,n){n=Math.max(0,Math.min(8,n));if((it._n||0)===n) return;it._n=n;feedback('tick');dialBuzz();var c=it.c,to=wOut(it,Math.round(n/8*100)*(it._r?-1:1)),fr=rt.t[c]||0,d=(it.rt===undefined?4:it.rt)*Math.abs(to-fr)/100;
    if(d>.05) RAMP[c]={t0:performance.now(),from:fr,to:to,d:d};else{delete RAMP[c];setT(c,to,false)}}
  function tnBuild(el,it,w){var c=it.c;if(!isActive(c)) return false;
    var hd=c3Head(el,it,'Train control · '+tagOf(c)+' · '+C.ch[c].name,true),A=function(i){return (132-i*10.5)*Math.PI/180},h=c3L(it,'train','base'),tk='';
    for(var i=0;i<9;i++){var a=A(i),x=116+130*Math.cos(a),y=216-130*Math.sin(a),x1=116+103*Math.cos(a),y1=216-103*Math.sin(a),x2=116+114*Math.cos(a),y2=216-114*Math.sin(a);tk+='<path data-n="'+i+'" d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1)+'"/>';h+='<b class="c3t c3tn" data-g="'+i+'" style="--x:'+x.toFixed(1)+';--y:'+y.toFixed(1)+';--z:17">'+i+'</b>'}
    h+='<svg class="c3tks" viewBox="0 0 260 300">'+tk+'</svg><i class="c3sh" style="--x:122;--y:170;--lw:54;--lh:40"></i>'+c3L(it,'train','arm','c3arm')+c3L(it,'train','ball','c3ball')+c3L(it,'train','rev','c3kn');
    var b=c3Stage(260,300,h),arm=b.querySelector('.c3arm'),bl=b.querySelector('.c3ball'),sh=b.querySelector('.c3sh'),rv=b.querySelector('.c3kn'),nt=[].slice.call(b.querySelectorAll('.c3tn')),ts=[].slice.call(b.querySelectorAll('.c3tks path')),rm=false,at=0;b.__it=it;
    var flip=function(r){if(!!it._r===r) return;if(it._n||rt.t[c]){toast('Pull the lever to 0 first, then change the way.',3000);return}it._r=r;feedback('tap')};
    var hit=function(e){var p=b.pt(e);if(rm){flip(p[1]>229);m.upd();return}var a=Math.atan2(216-p[1],p[0]-116)*180/Math.PI;if(a<-90) a+=360;tnGo(it,Math.round((132-a)/10.5));at=performance.now();m.upd()};
    c3Touch(b,it,function(e){var p=b.pt(e);rm=p[0]>186&&p[1]>172;if(rm){flip(!it._r);m.upd()}else if(p[1]<232) hit(e)},function(e){if(!rm) hit(e)});
    c3Key(b,'Train control, channel '+tagOf(c),function(d){tnGo(it,(it._n||0)+d);at=performance.now();m.upd()});b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax','8');
    el.appendChild(b);b.a.style.setProperty('--on',C3COL[c3Cl(it)]);var m={};
    m.upd=function(){
      // E-Stop, or another control that puts the channel at 0: the lever goes back to 0 too
      if(it._n&&!RAMP[c]&&!rt.t[c]&&performance.now()-at>250) it._n=0;if(S.estop) it._n=0;
      var n=it._n||0,th=Math.PI/2-A(n),sx=62*Math.sin(th),sy=56.6*(1-Math.cos(th));
      var va=Math.atan2(62*Math.sin(th),56.6*Math.cos(th))*180/Math.PI,t='rotate('+va.toFixed(2)+'deg)';if(arm&&arm.__t!==t){arm.__t=t;arm.style.transform=t}
      c3Mv(bl,sx,sy);c3Mv(sh,sx,sy);c3Mv(rv,0,it._r?16:-17);
      if(b.__n!==n){b.__n=n;nt.forEach(function(e,i){e.classList.toggle('on',i===n)});ts.forEach(function(e,i){e.classList.toggle('on',i<=n)});b.setAttribute('aria-valuenow',String(n))}
      if(hd) c3Txt(hd,n+(it._r?' R':' F'));c3Tog(b,'dis',!!S.estop||plk(it))};
    m.upd();w.mtr=m;return true}

  /* ---- turn stalk (sl): c left light, d right light ---- */
  var SLB={};
  function slSet(it,s){var old=it._s||0;if(old===s) return;it._s=s;[it.c,it.d].forEach(function(c,i){if(c>=0&&(old===(i?1:-1))) setT(c,0,false)});it._t0=performance.now();feedback('tap')}
  function slStep(now){(C.board||[]).forEach(function(it){if(it.k!=='sl'||!it._s) return;if(S.estop||plk(it)){it._s=0;return}
    var c=it._s<0?it.c:it.d,on=Math.floor((now-(it._t0||0))/400)%2===0;if(c>=0&&!!rt.t[c]!==on) setT(c,on?100:0,false)})}
  function slBuild(el,it,w){var c=it.c;if(!isActive(c)||(it.d>=0&&!isActive(it.d))) return false;
    var hd=c3Head(el,it,'Turn stalk · '+tagOf(c)+(it.d>=0?'+'+tagOf(it.d):''),true),b=c3Stage(330,150,c3L(it,'stalk','rod','c3rod')+c3L(it,'stalk','base')+'<span class="c3al">'+c3L(it,'stalk','lamp','c3lit')+'</span><span class="c3ar">'+c3L(it,'stalk','lamp','c3lit')+'</span>'),rod=b.querySelector('.c3rod'),li=b.querySelectorAll('.c3lit'),y0=0,s0=0,mv=false;b.__it=it;
    c3Touch(b,it,function(e){y0=b.pt(e)[1];s0=it._s||0;mv=false},function(e){var d=b.pt(e)[1]-y0;if(Math.abs(d)<12&&!mv) return;mv=true;slSet(it,Math.max(-1,Math.min(1,s0+(d<-12?1:d>12?-1:0))));m.upd()},
      function(e,ok){if(mv||!ok) return;var p=b.pt(e),s=p[0]<82?-1:p[0]<150?1:p[1]<75?1:-1;slSet(it,it._s===s?0:s);m.upd()});
    c3Key(b,'Turn stalk',function(d){slSet(it,Math.max(-1,Math.min(1,(it._s||0)+d)));m.upd()});
    el.appendChild(b);var m={};
    m.upd=function(){var s=it._s||0,on=s&&Math.floor((performance.now()-(it._t0||0))/400)%2===0,r='rotate('+(-9*s)+'deg)';if(rod.__t!==r){rod.__t=r;rod.style.transform=r}c3Tog(li[0],'on',!!on&&s<0);c3Tog(li[1],'on',!!on&&s>0);
      var t=s<0?'Left':s>0?'Right':'Off';if(b.__v!==t){b.__v=t;b.setAttribute('aria-valuetext',t)}if(hd) c3Txt(hd,t);c3Tog(b,'dis',!!S.estop||plk(it))};
    m.upd();w.mtr=m;return true}

  /* ---- speed display (dd): what the drive channel does; its figures follow the controls that stand on the board ---- */
  function ddBuild(el,it,w){var c=it.c;if(!isActive(c)) return false;c3Head(el,it,'Speed display · '+tagOf(c)+' · '+C.ch[c].name,false);el.classList.add('ddw');
    var b=nwEl('div','c3dd'),L=[0,1,2].map(function(i){var q=nwEl('div',i?'':'y'),t=nwEl('b'),s=nwEl('small');q.appendChild(t);q.appendChild(s);b.appendChild(q);return [t,s,q]});b.setAttribute('role','status');b.setAttribute('aria-live','off');el.appendChild(b);var m={};
    m.upd=function(){var q=c3Scan().m[c]||{},o=Math.round(S.connected?(rt.o[c]||0):(rt.t[c]||0)*dlF(c)),v=[];
      if(it.v===1){var lt=(C.board||[]).filter(function(x){return x.k==='l'||x.k==='sl'})[0],li=activeIdx().filter(function(i){return isLight(i)}),on=li.some(function(i){return rt.t[i]>0}),r=RAMP[c],left=r?Math.max(0,r.d-(performance.now()-r.t0)/1000):0,sl=q.n?(q.n.rt===undefined?4:q.n.rt)*Math.abs(o)/100:0;
        v=[[on?'ON':'OFF','Lights'],[(left||sl).toFixed((left||sl)<10&&(left||sl)%1?1:0)+'s',r&&Math.abs(r.to)>Math.abs(r.from)?'Rises in':'Slows in']]}
      else if(q.n) v=[[String(q.n._n||0),'Notch'],[String(Math.abs(o)),'Speed %'],[q.n._r?'R':'F','Way']];
      else{v=[[String(Math.abs(o)),'Speed %']];if(q.g) v.push([c3Gear(q.g),'Gear']);else v.push([o>0?'F':o<0?'R':'N','Way']);if(q.h&&q.h.some(function(h){return h._h})) v.push(['ON','Brake']);else if(q.t) v.push([c3Tc(q.t),'Drive'])}
      L.forEach(function(e,i){var z=v[i];if(e[2].hidden!==!z) e[2].hidden=!z;if(z){c3Txt(e[0],z[0]);c3Txt(e[1],z[1])}})};
    m.upd();w.mtr=m;return true}

  /* ---- looks for controls that were here before ---- */
  // the wheel's rim, the pedals and the E-Stop as pictures; what a finger does stays in the code of each widget
  function c3Wheel(it){return '<div class="c3a c3wh" style="--W:420;--H:420">'+c3L(it,'wheel','base')+'</div>'}
  function c3Pedal(it,p){return c3L(it,p,'base')}
  // a joystick's plate, the folds of its boot that lean with the stick, and the head. The pad itself lies over the picture without being
  // seen: it takes the finger as before, and the picture goes where its knob is
  var C3FD=[0,.12,.26,.42,.6,.8];
  function c3JoyPic(it){return c3L(it,'joy','base')+C3FD.map(function(f,i){return c3L(it,'joy','fold'+i,'c3fd')}).join('')+c3L(it,'joy','head','c3kn')}
  function c3Joy(el,it,w,chip){el.classList.add('c3w');var h=el.querySelector('.bdw-h');if(h){h.classList.add('c3h');if(chip) h.classList.add('c3chip')}w.c3j=[];
    [].slice.call(el.querySelectorAll('.pad')).forEach(function(jp){var kn=jp.querySelector('.knob'),b=c3Stage(300,300,c3JoyPic(it)),hd=b.querySelector('.c3kn'),fd=[].slice.call(b.querySelectorAll('.c3fd')),last='',R=0;
      jp.parentNode.insertBefore(b,jp);b.a.appendChild(jp);jp.classList.add('c3p');
      if(window.ResizeObserver) new ResizeObserver(function(){R=0;last='x'}).observe(jp);
      w.c3j.push(function(){var t=kn.style.transform||'';if(t===last) return;last=t;var q=/translate\((-?[\d.e-]+)(?:px)?,\s*(-?[\d.e-]+)/.exec(t)||[0,0,0];if(!R) R=Math.max(8,(jp.offsetWidth-kn.offsetWidth*.6)/2-7);
        // the head stays inside the round well: 46 units from the middle at full push
        var x=q[1]/R*46,y=q[2]/R*46,r=kn.classList.contains('rest');hd.classList.toggle('rest',r);c3Mv(hd,x,y);fd.forEach(function(e,i){e.classList.toggle('rest',r);c3Mv(e,x*C3FD[i],y*C3FD[i])})})})}
  function c3Stop(it,b){b.classList.add('c3es');b.innerHTML='<span class="c3a" style="--W:200;--H:200">'+c3StopPic(it)+'</span>';b.__c3=b.querySelector('b')}
  function c3StopPic(it){return c3L(it,'stop','base')+'<span class="c3kn">'+c3L(it,'stop','head')+'<b class="c3t" style="--x:100;--y:89;--z:27">E-STOP</b></span>'}

  // ---- sizes, settings and clean-up ----
  function c3Size(it,L){var k=it.k,s={st:L?[14,17]:null,pd:L?[16,17]:null,j:L?[12,20]:null,d:L?[24,18]:null,e:L?[6,8]:null,mg:L?[8,12]:null,ag:L?[7,12]:null,hk:L?[6,12]:null,tc:L?[8,12]:null,tn:L?[16,22]:null,sl:L?[9,5]:null,dd:L?[16,7]:null}[k];return s||[12,12]}
  function c3Min(k){return {mg:[6,9],ag:[5,9],hk:[4,8],tc:[6,8],tn:[8,10],sl:[7,4],dd:[8,4]}[k]}
  // how much of a row (24 parts) a control takes on the upright board; S and L are three quarters and a third more
  var C3SP={dd:24,tn:15,tc:9,hk:6,mg:9,ag:6,sl:14,st:14,pd:10,j:12,d:24,e:8};
  function c3Span(it){if(bdEditing) return it.k==='d'||it.k==='dd'||it.sz===3?24:12;var n=C3SP[it.k]||12;return Math.max(5,Math.min(24,Math.round(n*(it.sz===1?.75:it.sz===3?1.35:1))))}
  function c3Build(el,it,w){return {mg:gearBuild,ag:gearBuild,hk:hkBuild,tc:tcBuild,tn:tnBuild,sl:slBuild,dd:ddBuild}[it.k](el,it,w)}
  // small drawings for the picture of a model and the old gallery
  function c3Th(k,x,y,w,h){var cx=x+w/2,cy=y+h/2,m=Math.min(w,h),Y='#ffc400',P=function(pw,ph,f){return '<rect x="'+(cx-pw/2)+'" y="'+(cy-ph/2)+'" width="'+pw+'" height="'+ph+'" rx="'+m*.08+'" fill="'+f+'" stroke="#4a5260" stroke-width=".3"/>'},L=function(d){return '<path d="'+d+'" fill="none" stroke="#0b0d11" stroke-width="'+m*.07+'" stroke-linecap="round"/>'},K=function(a,b,r,f){return '<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+(f||Y)+'"/>'};
    if(k==='dd') return P(w*.8,m*.6,'#05070a')+[-.24,0,.24].map(function(q,i){return '<rect x="'+(cx+w*q-m*.09)+'" y="'+(cy-m*.12)+'" width="'+m*.18+'" height="'+m*.24+'" rx=".4" fill="'+(i?'#e8e8ea':Y)+'"/>'}).join('');
    if(k==='sl') return '<rect x="'+cx+'" y="'+(cy-m*.07)+'" width="'+m*.62+'" height="'+m*.14+'" rx=".6" fill="#8a93a0"/>'+K(cx-m*.12,cy,m*.28,'#8a93a0')+K(cx-m*.12,cy,m*.2,'#0b0d11')+K(cx+m*.62,cy,m*.09);
    if(k==='mg') return P(m*.72,m*.9,'#59616f')+L('M'+(cx-m*.2)+' '+(cy-m*.26)+'V'+(cy+m*.26)+'M'+cx+' '+(cy-m*.26)+'V'+(cy+m*.26)+'M'+(cx+m*.2)+' '+(cy-m*.26)+'V'+(cy+m*.26)+'M'+(cx-m*.2)+' '+cy+'H'+(cx+m*.2))+K(cx,cy-m*.26,m*.12);
    if(k==='ag') return P(m*.52,m*.9,'#59616f')+L('M'+(cx-m*.08)+' '+(cy-m*.28)+'V'+(cy+m*.28))+K(cx-m*.08,cy-m*.1,m*.12);
    if(k==='hk') return P(m*.5,m*.92,'#59616f')+L('M'+cx+' '+(cy-m*.32)+'V'+(cy+m*.32))+'<rect x="'+(cx-m*.2)+'" y="'+(cy+m*.1)+'" width="'+m*.4+'" height="'+m*.16+'" rx=".6" fill="'+Y+'"/>';
    if(k==='tc') return P(m*.74,m*.9,'#59616f')+K(cx,cy-m*.06,m*.26,'#14181f')+'<path d="M'+cx+' '+(cy-m*.06)+'V'+(cy-m*.3)+'" stroke="'+Y+'" stroke-width="'+m*.08+'" stroke-linecap="round"/>';
    return P(m*.8,m*.92,'#59616f')+'<path d="M'+(cx-m*.28)+' '+(cy-m*.04)+'A'+m*.3+' '+m*.3+' 0 0 1 '+(cx+m*.28)+' '+(cy-m*.04)+'" fill="none" stroke="#0b0d11" stroke-width="'+m*.1+'"/><path d="M'+cx+' '+(cy+m*.24)+'V'+(cy-m*.12)+'" stroke="#c5ccd6" stroke-width="'+m*.07+'"/>'+K(cx,cy-m*.14,m*.11)}
  function clean380(x,w){var k=x.k,ok=function(v){v=Math.round(+v);return v>=0&&v<NMAX?v:-1},c=ok(x.c);if(c<0) return null;var o={k:k,c:c,w:w},q;
    var rng=function(n,a,b,d){q=Math.round(+x[n]);if(x[n]!==undefined&&q>=a&&q<=b&&q!==d) o[n]=q};
    if(k==='mg'){rng('n',2,6,6);rng('rp',10,100,40);if(Array.isArray(x.gf)){var g=[0,1,2,3,4,5].map(function(i){var v=Math.round(+x.gf[i]);return v>=5&&v<=100?v:C3GF[i]});if(g.join()!==C3GF.join()) o.gf=g}}
    else if(k==='ag') rng('rp',10,100,50);
    else if(k==='tc'){rng('lo',10,100,40);rng('lp',10,100,100);var u=[c];['d','e','f'].forEach(function(n){var v=ok(x[n]);if(v>=0&&u.indexOf(v)<0){o[n]=v;u.push(v)}})}
    else if(k==='tn'){q=Math.round(+x.rt*2)/2;if(x.rt!==undefined&&q>=0&&q<=15&&q!==4) o.rt=q}
    else if(k==='sl'){var d=ok(x.d);if(d>=0&&d!==c) o.d=d}
    else if(k==='dd') rng('v',0,1,0);
    return o}
  function c3Roles(it){var n={none:1},k=it.k;if(k==='tc') return [{k:'c',l:'Drive'},{k:'d',l:'Front axle motor',none:1},{k:'e',l:'Front lock',none:1},{k:'f',l:'Rear lock',none:1}];
    if(k==='sl') return [{k:'c',l:'Left light'},{k:'d',l:'Right light',none:1}];return [{k:'c',l:k==='dd'?'Channel':'Drive channel'}]}
  var F_SK={k:'sk',l:'Look',ch:[0,1,2,3],lab:['Card','Steel','Yellow cab','Carbon'],only:true,def:0,g:function(it){return it.sk||0},s:function(it,v){if(v) it.sk=v;else{delete it.sk;delete it.cl}}},
    F_SK3={k:'sk',l:'Look',ch:[1,2,3],lab:['Steel','Yellow cab','Carbon'],only:true,def:1,g:function(it){return c3Sk(it)},s:function(it,v){if(v>1) it.sk=v;else delete it.sk}},
    F_CL={k:'cl',l:'Colour',ch:[1,2,3,4,5],lab:['Yellow','Red','Blue','Green','White'],only:true,def:1,g:function(it){return c3Cl(it)},s:function(it,v){if(!c3On(it)||v===(c3Sk(it)===1?2:1)) delete it.cl;else it.cl=v}};
  (function(){var P=function(k,l,def,a){return {k:k,l:l,u:'%',min:a||10,max:100,st:5,ch:[25,50,75,100],def:def}},I=function(t){return {k:'c3i',l:'How it works',info:function(){return t}}};
    var gf=[1,2,3,4,5,6].map(function(n){return {k:'gf'+n,l:'Power in gear '+n,u:'%',min:5,max:100,st:5,ch:[25,50,75,100],def:C3GF[n-1],g:function(it){return c3GearV(it,String(n))},s:function(it,v){var a=(it.gf||C3GF).slice();a[n-1]=v;if(a.join()===C3GF.join()) delete it.gf;else it.gf=a}}});
    WSPEC.mg={t:'Manual gears settings',f:[{k:'n',l:'Gears',ch:[2,3,4,5,6],only:true,def:6}].concat(gf,[P('rp','Power in reverse',40),F_SK3,F_CL,I('With pedals, a slider or a stick on the same channel, the gear sets how much of its power reaches the motor, and R turns it round. Alone, the gear runs the motor itself.')])};
    WSPEC.ag={t:'Auto gears settings',f:[P('rp','Power in reverse',50),F_SK3,F_CL,I('D drives forward, R backward, N and P hold the motor still. With pedals, a slider or a stick on the same channel they set the way it drives; alone, D runs the motor itself.')]};
    WSPEC.hk={t:'Handbrake settings',f:[F_SK3,F_CL,I('Pull it up and this channel stays at 0, whatever the other controls ask. Push it down to drive again.')]};
    WSPEC.tc={t:'4x4 selector settings',f:[{k:'lo',l:'Power in 4L',u:'%',min:10,max:100,st:5,ch:[30,40,50,100],def:40},P('lp','Power of a lock motor',100),F_SK3,F_CL,I('4L limits the drive for climbing, N lets go of it. A front axle motor runs in 4H and 4L and rests in 2H. FRONT and REAR switch the motor of an axle lock; without one they do nothing.')]};
    WSPEC.tn={t:'Train control settings',f:[F_INV,F_CAP,{k:'rt',l:'From 0 to full speed',u:'s',min:0,max:15,st:.5,ch:[0,2,4,8],def:4},F_SK3,F_CL,I('Eight notches. The train glides to the speed of each notch. F and R change only at 0.')]};
    WSPEC.sl={t:'Turn stalk settings',f:[F_SK3,F_CL,I('Push the stalk up for right and down for left, or tap an arrow. The same again switches it off.')]};
    WSPEC.dd={t:'Speed display settings',f:[{k:'v',l:'Shows',ch:[0,1],lab:['Speed and gear','Lights and time'],only:true,def:0}]};
    WSPEC.d={t:'Double joystick look',f:[F_SK,F_CL]};WSPEC.e={t:'E-Stop settings',f:[F_SK,F_CL]};
    ['st','pd','j'].forEach(function(k){WSPEC[k].f=[F_SK,F_CL].concat(WSPEC[k].f)});
    F_CL.dep={k:'sk',not:0};
  })();

  // a control at rest as a picture: the preview, the looks and the list of the picker
  function c3Pic(k,sk,cl){var it={k:k,sk:sk,cl:cl},S=function(W,H,h){return '<div class="c3 c3s" style="--W:'+W+';--H:'+H+'"><div class="c3a" style="--W:'+W+';--H:'+H+';--ink:'+c3Ink(it)+';--on:'+C3COL[c3Cl(it)]+'">'+h+'</div></div>'},T=function(t,x,y,z,c){return '<b class="c3t '+(c||'')+'" style="--x:'+x+';--y:'+y+';--z:'+z+'">'+t+'</b>'},M=function(p,n,x,y){return c3L(it,p,n,'',x,y)};
    if(k==='st') return S(420,420,M('wheel','base'));
    if(k==='pd') return S(370,310,M('brake','base',0,110)+M('gas','base',230,0));
    if(k==='j') return S(300,300,c3JoyPic(it));
    if(k==='d') return S(620,300,['base',0,1,2,3,4,5,'head'].map(function(n){n=typeof n==='number'?'fold'+n:n;return M('joy',n)+M('joy',n,320,0)}).join(''));
    if(k==='e') return S(200,200,c3StopPic(it));
    if(k==='mg') return S(260,336,M('man','base')+M('man','tag')+T('N',61,297,25,'c3tag')+M('man','knob'));
    if(k==='ag') return S(200,330,M('auto','base')+'<span class="c3clip" style="clip-path:inset('+84/3.3+'% 0 '+190/3.3+'% 0)">'+M('auto','keys')+'</span>'+['P','R','N','D'].map(function(q,i){return T(q,141,112+56*i,26,'c3ak'+(i?'':' on'))}).join('')+M('auto','knob',0,-56));
    if(k==='hk') return S(170,320,M('hand','base')+M('hand','handle',0,72));
    if(k==='tc') return S(240,300,M('tcase','base')+M('tcase','dome')+M('tcase','k4H')+TCO.map(function(q){var a=TCA[q]*Math.PI/180;return T(q,120+98*Math.cos(a),122-90*Math.sin(a),19,'c3tl'+(q==='4H'?' on':''))}).join(''));
    if(k==='tn') return S(260,300,M('train','base')+[0,1,2,3,4,5,6,7,8].map(function(i){var a=(132-i*10.5)*Math.PI/180;return T(i,116+130*Math.cos(a),216-130*Math.sin(a),17)}).join('')+M('train','arm')+M('train','ball')+M('train','rev',0,-17));
    if(k==='sl') return S(330,150,M('stalk','rod')+M('stalk','base'));
    if(k==='dd') return '<div class="c3dd c3s"><div class="y"><b>62</b><small>Speed %</small></div><div><b>3</b><small>Gear</small></div><div><b>4H</b><small>Drive</small></div></div>';
    return ''}

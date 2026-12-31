  /* ---------- Build 251: six new board widgets ----------
     wn   Winch: hold Wind in / Let out; the rope length is worked out from power x time and the winch stops at both ends
     dm   Safety hold: motors run only while a finger holds this button; letting go stops them at once
     pd   Pedals: gas and brake for one drive channel (brake held at a stop reverses, if set)
     jg   Fine step: short pulses of power for small exact moves, with a step count
     sw   Swing angle: three saved positions (P1-P3); a tap drives the turret there and slows before it
     cam  Camera: the picture can come from an old phone over WiFi (an MJPEG address such as IP Webcam's /video)
     Icons: Lucide (ISC licence), drawn inline. */
  var NWI={
    hand:'<path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    wifi:'<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    up:'<path d="M5 3h14"/><path d="m18 13-6-6-6 6"/><path d="M12 7v14"/>',
    dn:'<path d="M12 17V3"/><path d="m6 11 6 6 6-6"/><path d="M19 21H5"/>',
    cl:'<path d="m15 18-6-6 6-6"/>',cr:'<path d="m9 18 6-6-6-6"/>',
    cll:'<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',crr:'<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    rst:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    bmk:'<path d="M12 7v6"/><path d="M15 10H9"/><path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>'};
  function nwI(k){return '<svg class="lu" viewBox="0 0 24 24" aria-hidden="true">'+NWI[k]+'</svg>'}
  function nwEl(tag,cls,txt){var e=document.createElement(tag);if(cls) e.className=cls;if(txt!==undefined) e.textContent=txt;return e}
  function nwBtn(cls,html,lab){var b=nwEl('button',cls);b.type='button';b.innerHTML=html;if(lab) b.setAttribute('aria-label',lab);return b}
  function nwAng(a){a=Math.round(a);return (a>0?'+':a<0?'−':'')+Math.abs(a)+'°'}
  // press and hold: down() once when pressed, up() once when the finger (or the Space key) lets go
  function nwHold(b,down,up){
    var on=false;
    var go=function(e){if(on||bdEditing||S.estop||plkEl(b)) return false;on=true;b.classList.add('on');noteInput();down(e);return true};
    b.addEventListener('pointerdown',function(e){if(bdEditing) return;e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch(_){}go(e)});
    var lift=function(){if(!on) return;on=false;b.classList.remove('on');up()};
    ['pointerup','pointercancel','lostpointercapture','blur'].forEach(function(ev){b.addEventListener(ev,lift)});
    b.addEventListener('keydown',function(e){if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();go(e)}});
    b.addEventListener('keyup',function(e){if(e.key===' '||e.key==='Enter') lift()});
    b.addEventListener('contextmenu',function(e){e.preventDefault()});
    b.addEventListener('click',function(e){e.preventDefault()});
    NWHOLDS=NWHOLDS.filter(function(h){return h.b.isConnected});NWHOLDS.push({b:b,f:lift});
    return b;
  }
  var NWHOLDS=[];
  // the app goes to the background: every held button lets go
  document.addEventListener('visibilitychange',function(){if(document.hidden) NWHOLDS.slice().forEach(function(h){try{h.f()}catch(_){}})});
  // channels whose output may jump straight to the goal (brake, fine step, arriving at a saved position)
  var NWFAST={};
  function nwFast(i){return !!NWFAST[i]}

  // build 254: smooth drawing. The control loop runs every 50 ms; a picture eases toward the newest value on each
  // screen frame (requestAnimationFrame), so turning, rope and meters glide instead of stepping 20 times a second.
  function nwRM(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}}
  function nwAnim(draw,rate,eps){
    var a={v:null,to:null},raf=0,t0=0;rate=rate||14;eps=eps||.02;
    function step(now){raf=0;var dt=Math.min(.1,Math.max(0,(now-t0)/1000));t0=now;var d=a.to-a.v;
      a.v=Math.abs(d)<=eps?a.to:a.v+d*(1-Math.exp(-rate*dt));draw(a.v);if(a.v!==a.to) raf=requestAnimationFrame(step)}
    a.set=function(to,jump){a.to=to;
      if(a.v===null||jump||nwRM()||document.hidden||Math.abs(to-a.v)>1e6){if(raf){cancelAnimationFrame(raf);raf=0}a.v=to;draw(to);return}
      if(!raf&&a.v!==to){t0=performance.now();raf=requestAnimationFrame(step)}};
    return a;
  }

  /* ---- Safety hold (dm) ---- */
  // the safety buttons being held now; a button taken off the screen (board rebuilt, page changed) counts as let go
  var DMH={n:0,b:[]};
  // while a safety button is on the board and nobody holds it, motor outputs are held at 0 (lights too, if set)
  function dmGate(){
    var g=null;(C.board||[]).forEach(function(o){if(o.k==='dm'){if(!g) g={lt:0};if(o.lt) g.lt=1}});
    if(DMH.b.length){var k=DMH.b.filter(function(b){return b.isConnected&&b.offsetParent!==null});
      if(k.length!==DMH.b.length){DMH.b=k;DMH.n=k.length;if(!k.length) nwStopMotors()}}
    return g&&!DMH.n?g:null;
  }
  function dmHolds(i,g){return !!g&&(g.lt||!isLight(i))}
  function nwStopMotors(){
    JOG={};SWGO={};WNGO={};
    activeIdx().forEach(function(i){if(!isLight(i)){if(typeof RAMP!=='undefined') delete RAMP[i];if(rt.t[i]) setT(i,0,false)}});
  }
  function dmBuild(el,it,w){
    bdHead(el,'Safety hold',it,false);
    el.classList.add('dmw');
    var b=nwEl('button','dm-b');b.type='button';b.setAttribute('aria-label','Hold to drive');b.setAttribute('aria-pressed','false');
    var NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 120 120');svg.setAttribute('aria-hidden','true');
    var segs=[],N=24;
    for(var q=0;q<N;q++){var a0=(q/N)*Math.PI*2+.05,a1=((q+1)/N)*Math.PI*2-.05;
      var p=sv('path',{d:'M'+(60+56*Math.sin(a0)).toFixed(2)+' '+(60-56*Math.cos(a0)).toFixed(2)+'A56 56 0 0 1 '+(60+56*Math.sin(a1)).toFixed(2)+' '+(60-56*Math.cos(a1)).toFixed(2)+'L'+(60+48*Math.sin(a1)).toFixed(2)+' '+(60-48*Math.cos(a1)).toFixed(2)+'A48 48 0 0 0 '+(60+48*Math.sin(a0)).toFixed(2)+' '+(60-48*Math.cos(a0)).toFixed(2)+'Z',fill:OFFC},svg);segs.push(p)}
    sv('circle',{cx:60,cy:60,r:42,fill:'#14181e',stroke:'#2c323c','stroke-width':2},svg);
    var hand=sv('svg',{x:42,y:28,width:36,height:36,viewBox:'0 0 24 24',fill:'none',stroke:'#e8e8ea','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'},svg);hand.innerHTML=NWI.hand;
    var word=sv('text',{x:60,y:82,'text-anchor':'middle','font-size':13,'font-weight':900,fill:'#e8e8ea','letter-spacing':'.08em'},svg);
    b.appendChild(svg);
    var st=nwEl('div','dm-st');st.setAttribute('aria-live','polite');
    el.appendChild(b);el.appendChild(st);
    var mine=false;
    nwHold(b,function(){mine=true;if(DMH.b.indexOf(b)<0) DMH.b.push(b);DMH.n=DMH.b.length;feedback('tap');m.upd()},
      function(){if(!mine) return;mine=false;DMH.b=DMH.b.filter(function(x){return x!==b});DMH.n=DMH.b.length;if(!DMH.n){nwStopMotors();feedback('warn')}m.upd()});
    var key='',m={};
    m.upd=function(){
      var live=DMH.n>0&&!S.estop,need=false;
      if(!live&&!S.estop) need=Object.keys(SWGO).length>0||Object.keys(WNGO).length>0||activeIdx().some(function(i){return !isLight(i)&&Math.abs(rt.t[i]||0)>0});
      var blink=need&&Math.floor(performance.now()/350)%2===0,k0=(live?'L':need?(blink?'N':'n'):S.estop?'E':'S');
      if(k0===key) return;key=k0;
      var col=live?PAL.g:need?(blink?PAL.o:'rgba(239,159,39,.35)'):S.estop?PAL.r:'rgba(226,75,74,.55)';
      segs.forEach(function(s0){s0.setAttribute('fill',col)});
      word.textContent=live?'LIVE':'HOLD';word.setAttribute('fill',live?'#8ff0c6':'#e8e8ea');
      hand.setAttribute('stroke',live?'#8ff0c6':need?'#ffd08a':'#e8e8ea');
      b.setAttribute('aria-pressed',String(live));b.classList.toggle('dmlive',live);
      st.textContent=S.estop?'E-Stop is on':live?'Live · let go to stop':need?'Hold here to drive':'Stopped · hold to drive';
      st.className='dm-st'+(live?' ok':need?' need':' off');
    };
    m.upd();w.mtr=m;return true;
  }

  /* ---- Winch with a rope meter (wn) ---- */
  var WNC=null,WNSV=0;
  function wnOf(i){if(!WNC){WNC={};(C.board||[]).forEach(function(o){if(o.k==='wn'&&typeof o.c==='number') WNC[o.c]=o})}return WNC[i]||null}
  // build 253: a winch and a swing angle on the same channel each guess a position from the same motor;
  // together their limits could block both ways (winch fully in + turret at its limit), so neither applies there
  function nwShare(i){var w=wnOf(i),s=swOf(i);return !!(w&&s&&wnCfg(w).ls&&!swCfg(s).inf)}
  /* Build 257 (overall review pick 8): a winch and a swing angle on the same channel turn both position limits off.
     Before, only a small line under the dial said so; now a clear note sits on top of the board with a one-tap fix
     (move the swing to a free channel) or Keep, which hides the note for that channel. */
  function shFree(){
    var used={};(C.board||[]).forEach(function(o){['c','d','c2'].forEach(function(f){if(typeof o[f]==='number') used[o[f]]=1})});
    for(var i=0;i<NMAX;i++) if(isActive(i)&&!used[i]&&C.ch[i]&&C.ch[i].kind!=='light') return i;
    return -1;
  }
  // both widgets sit on one channel, so the channel's name does not tell them apart: own label, else the kind
  function shName(it,cap){return it.lbl||((cap?'The ':'the ')+(it.k==='wn'?'winch':'swing'))}
  function shPaint(){
    var bx=document.getElementById('bdShare');if(!bx) return;
    var ok=Array.isArray(C.shOk)?C.shOk:[],hit=-1,i;
    for(i=0;i<NMAX;i++) if(nwShare(i)&&ok.indexOf(i)<0){hit=i;break}
    (bdW||[]).forEach(function(w){if(w.el) w.el.classList.toggle('nw-shr',hit>=0&&w.it.c===hit&&(w.it.k==='wn'||w.it.k==='sw'))});
    if(hit<0||dashOn()){bx.hidden=true;bx.innerHTML='';return}
    var wn=wnOf(hit),sw=swOf(hit),fr=shFree(),tg=tagOf(hit);
    bx.innerHTML='';
    var h=document.createElement('b');h.textContent='⚠ Channel '+tg+' is used by 2 widgets';
    var p=document.createElement('span');p.textContent=shName(wn,1)+' and '+shName(sw)+' move the same motor, so the position limits of both are off.'+(fr<0?' Add a channel in Wiring to give each its own.':'');
    var bb=document.createElement('div');bb.className='shw-b';
    if(fr>=0){var mv=document.createElement('button');mv.type='button';mv.className='p';mv.textContent='Move '+shName(sw)+' to '+tagOf(fr);
      mv.addEventListener('click',function(){sw.c=fr;save();syncBoard();toast(shName(sw,1)+' now uses channel '+tagOf(fr)+'.')});bb.appendChild(mv)}
    var kp=document.createElement('button');kp.type='button';kp.textContent='Keep';
    kp.addEventListener('click',function(){C.shOk=ok.concat([hit]);save();shPaint()});bb.appendChild(kp);
    bx.appendChild(h);bx.appendChild(p);bx.appendChild(bb);bx.hidden=false;
  }
  function wnCfg(it){return {cs:it.cs||5,mx:it.mx||100,p:it.p||100,rv:it.rv===1,ls:it.ls!==0}}
  // + is letting rope out (or the other way round with Direction: Reversed)
  function wnLim(i,out){
    var it=wnOf(i);if(!it||!out) return out;var c=wnCfg(it);if(!c.ls) return out;
    var r=it.r||0,dir=c.rv?-out:out;
    if(dir<0&&r<=0){it._st='in';return 0}
    if(dir>0&&r>=c.mx){it._st='out';return 0}
    if(dir<0&&r<6) out*=Math.max(.35,r/6);
    else if(dir>0&&c.mx-r<6) out*=Math.max(.35,(c.mx-r)/6);
    it._st='';return out;
  }
  function wnStep(dt){
    var moved=false;
    (C.board||[]).forEach(function(it){if(it.k!=='wn'||!isActive(it.c)) return;
      var c=wnCfg(it),o=(S.connected&&!S.estop)?(rt.o[it.c]||0):0;if(c.rv) o=-o;
      it._sp=o/100*c.cs;if(Math.abs(o)<1) return;
      var r0=it.r||0,r=Math.max(0,Math.min(c.mx,r0+it._sp*dt));
      if(c.ls&&!nwShare(it.c)&&r!==r0&&(r===0||r===c.mx)) feedback(r===0?'ok':'warn');
      it.r=Math.round(r*10)/10;moved=true});
    var now=performance.now();if(moved&&now-WNSV>3000){WNSV=now;save()}
  }
  function wnBuild(el,it,w){
    if(!isActive(it.c)) return false;
    var hd=bdHead(el,'Winch · '+tagOf(it.c)+' · '+C.ch[it.c].name,it,true);
    el.classList.add('wnw');
    var id='wn'+(++XWN);
    var box=nwEl('div','wch-box'),svg=sv('svg',{viewBox:'0 0 300 132','preserveAspectRatio':'xMidYMid meet','aria-hidden':'true'},box);
    // build 254: a yellow lattice crane. The drum loses rope layers as rope goes out, its wraps slide as it turns,
    // the pulley spins and the hook block rides the rope; all of it eases on screen frames so nothing steps.
    var df=sv('defs',{},svg);
    var gM=sv('linearGradient',{id:id+'m',x1:0,y1:0,x2:0,y2:1},df);
    [[0,'#8b95a3'],[.35,'#d4dae2'],[.6,'#6d7684'],[1,'#3a414d']].forEach(function(s0){sv('stop',{offset:s0[0],'stop-color':s0[1]},gM)});
    var gR=sv('linearGradient',{id:id+'r',x1:0,y1:0,x2:0,y2:1},df);
    [[0,'#a97a1a'],[.3,'#f2cf6a'],[.55,'#d6a335'],[1,'#7a5410']].forEach(function(s0){sv('stop',{offset:s0[0],'stop-color':s0[1]},gR)});
    var pW=sv('pattern',{id:id+'w',width:5,height:60,patternUnits:'userSpaceOnUse'},df);
    sv('path',{d:'M0 0L5 60',stroke:'rgba(60,38,6,.55)','stroke-width':1.3},pW);
    var pH=sv('pattern',{id:id+'h',width:8,height:8,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},df);
    sv('rect',{width:8,height:8,fill:'#ffc400'},pH);sv('rect',{width:4,height:8,fill:'#1b1d21'},pH);
    var sh=sv('filter',{id:id+'s',x:'-20%',y:'-20%',width:'140%',height:'160%'},df);sv('feDropShadow',{dx:0,dy:2,stdDeviation:1.6,'flood-color':'#000','flood-opacity':.55},sh);
    // ground and base
    sv('rect',{x:6,y:118,width:174,height:4,rx:2,fill:'#20252d'},svg);
    sv('rect',{x:14,y:106,width:84,height:12,rx:3,fill:'#2a303b',stroke:'#3a414d'},svg);
    [24,88].forEach(function(x){sv('circle',{cx:x,cy:112,r:2,fill:'#59616e'},svg)});
    // A-frames holding the drum
    sv('path',{d:'M18 106L28 44L38 106Z',fill:'#353c47',stroke:'#4a5260','stroke-linejoin':'round'},svg);
    sv('path',{d:'M74 106L84 44L94 106Z',fill:'#353c47',stroke:'#4a5260','stroke-linejoin':'round'},svg);
    // drum: steel core, rope layers, wraps, shine, flanges
    var dG=sv('g',{filter:'url(#'+id+'s)'},svg);
    sv('rect',{x:30,y:62,width:52,height:20,rx:3,fill:'url(#'+id+'m)'},dG);
    var ropeL=sv('rect',{x:30,y:50,width:52,height:44,rx:6,fill:'url(#'+id+'r)'},dG);
    var wrapL=sv('rect',{x:30,y:50,width:52,height:44,rx:6,fill:'url(#'+id+'w)'},dG);
    var shine=sv('rect',{x:30,y:50,width:52,height:10,rx:5,fill:'#fff',opacity:.16},dG);
    sv('rect',{x:25,y:42,width:6,height:60,rx:2,fill:'url(#'+id+'m)',stroke:'#2a303b'},dG);
    sv('rect',{x:81,y:42,width:6,height:60,rx:2,fill:'url(#'+id+'m)',stroke:'#2a303b'},dG);
    sv('circle',{cx:28,cy:72,r:3,fill:'#1b1f25'},dG);sv('circle',{cx:84,cy:72,r:3,fill:'#1b1f25'},dG);
    // lattice boom from the base to the pulley
    var bx0=104,by0=112,bx1=158,by1=22,ux=(bx1-bx0),uy=(by1-by0),ul=Math.sqrt(ux*ux+uy*uy),nx=-uy/ul*4,ny=ux/ul*4,zz='';
    for(var q=0;q<=10;q++){var f=q/10,px=bx0+ux*f+(q%2?nx:-nx),py=by0+uy*f+(q%2?ny:-ny);zz+=(q?'L':'M')+px.toFixed(1)+' '+py.toFixed(1)}
    var bm=sv('g',{filter:'url(#'+id+'s)'},svg);
    sv('line',{x1:bx0-nx,y1:by0-ny,x2:bx1-nx,y2:by1-ny,stroke:'#ffc400','stroke-width':2.6,'stroke-linecap':'round'},bm);
    sv('line',{x1:bx0+nx,y1:by0+ny,x2:bx1+nx,y2:by1+ny,stroke:'#ffc400','stroke-width':2.6,'stroke-linecap':'round'},bm);
    sv('path',{d:zz,fill:'none',stroke:'#d9a400','stroke-width':1.4,'stroke-linejoin':'round'},bm);
    sv('circle',{cx:bx0,cy:by0,r:4,fill:'#2a303b',stroke:'#ffc400','stroke-width':1.5},bm);
    // ropes, pulley, hook block
    var rope1=sv('line',{x1:82,y1:50,x2:156,y2:13,stroke:'#e9d29a','stroke-width':1.8,'stroke-linecap':'round'},svg);
    var rope2=sv('line',{x1:166,y1:24,x2:166,y2:40,stroke:'#e9d29a','stroke-width':1.8},svg);
    sv('circle',{cx:158,cy:22,r:9,fill:'#14181e',stroke:'#9aa3af','stroke-width':2.5},svg);
    var spk=sv('g',{},svg);
    for(var q2=0;q2<3;q2++){var aa=q2*Math.PI/3;sv('line',{x1:158-Math.cos(aa)*6,y1:22-Math.sin(aa)*6,x2:158+Math.cos(aa)*6,y2:22+Math.sin(aa)*6,stroke:'#9aa3af','stroke-width':1.6,'stroke-linecap':'round'},spk)}
    sv('circle',{cx:158,cy:22,r:2.2,fill:'#ffc400'},svg);
    var hk=sv('g',{'class':'wn-hk',filter:'url(#'+id+'s)'},svg);
    sv('rect',{x:157,y:0,width:18,height:13,rx:3,fill:'url(#'+id+'h)',stroke:'#1b1d21','stroke-width':1.2},hk);
    sv('circle',{cx:166,cy:6.5,r:2,fill:'#1b1d21'},hk);
    sv('path',{d:'M166 13v5a6 6 0 1 1-6 6',fill:'none',stroke:'#c9ced6','stroke-width':3,'stroke-linecap':'round'},hk);
    var lab=sv('text',{x:292,y:34,'text-anchor':'end','font-size':11,'font-weight':800,fill:'#8a93a0','letter-spacing':'.08em'},svg);lab.textContent='ROPE OUT';
    var big=sv('text',{x:292,y:70,'text-anchor':'end','font-size':30,'font-weight':900,fill:'#e8e8ea'},svg);
    var stT=sv('text',{x:292,y:90,'text-anchor':'end','font-size':12,'font-weight':700,fill:'#8a93a0'},svg);
    var bar=[];for(var q3=0;q3<12;q3++) bar.push(sv('rect',{x:196+q3*8,y:102,width:6,height:16,rx:1.5,fill:OFFC},svg));
    el.appendChild(box);
    var row=nwEl('div','wch-row');
    var bIn=nwBtn('wch-b',nwI('up')+'<span>Wind in</span>','Wind in'),bOut=nwBtn('wch-b',nwI('dn')+'<span>Let out</span>','Let out');
    var bZ=nwBtn('wch-z',nwI('rst'),'Rope fully wound in: set to 0');
    var drive=function(d){var c=wnCfg(it),v=d*c.p*(c.rv?-1:1);setT(it.c,wOut(it,v),false)};
    nwHold(bIn,function(){drive(-1)},function(){setT(it.c,0,false)});
    nwHold(bOut,function(){drive(1)},function(){setT(it.c,0,false)});
    bZ.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;it.r=0;it._st='';save();feedback('ok');toast('Rope set to 0. Do this when the rope is fully wound in.',3000);key=''});
    row.appendChild(bIn);row.appendChild(bOut);row.appendChild(bZ);el.appendChild(row);
    // build 259: saved rope lengths P1-P3 under the buttons, like the swing widget
    var wpos=posRow(el,it,WNK);
    // the picture follows the rope length smoothly (rv = rope out shown now, in cm)
    var draw=function(rv){
      var c=wnCfg(it),f=Math.max(0,Math.min(1,rv/c.mx)),rr=10+(1-f)*12;   // rope layers: 22 high when full, the bare core at the end
      ropeL.setAttribute('y',(72-rr).toFixed(2));ropeL.setAttribute('height',(rr*2).toFixed(2));
      wrapL.setAttribute('y',(72-rr).toFixed(2));wrapL.setAttribute('height',(rr*2).toFixed(2));
      shine.setAttribute('y',(73-rr).toFixed(2));
      ropeL.setAttribute('opacity',f>=.999?0:1);wrapL.setAttribute('opacity',f>=.999?0:1);
      pW.setAttribute('patternTransform','translate(0 '+((rv*7)%60).toFixed(2)+')');
      rope1.setAttribute('y1',(72-rr).toFixed(2));
      spk.setAttribute('transform','rotate('+((rv*40)%360).toFixed(1)+' 158 22)');
      var hy=34+f*54;rope2.setAttribute('y2',hy.toFixed(2));hk.setAttribute('transform','translate(0 '+hy.toFixed(2)+')');
    };
    var an=nwAnim(draw,12,.02);
    var key='',m={};
    m.upd=function(){
      var c=wnCfg(it),r=Math.max(0,Math.min(c.mx,it.r||0)),f=r/c.mx,sp=it._sp||0,o=rt.t[it.c]||0,dir=c.rv?-o:o;
      an.set(r);
      var shr=nwShare(it.c),ls=c.ls&&!shr,st=(ls&&dir<0&&r<=0)?'in':(ls&&dir>0&&r>=c.mx)?'out':Math.abs(sp)>.05?(sp<0?'winding':'paying'):'';
      var k0=Math.round(r*2)+st+c.mx+(shr?'x':'');if(k0===key) return;key=k0;
      big.textContent=Math.round(r)+' cm';
      stT.textContent=st==='in'?'Fully in':st==='out'?'All rope out':st==='winding'?'Winding in':st==='paying'?'Letting out':shr?'Limits off':'of '+c.mx+' cm';
      stT.setAttribute('fill',st==='out'||st==='in'||(shr&&!st)?PAL.o:'#8a93a0');
      var n=Math.round(f*12);bar.forEach(function(s0,j){s0.setAttribute('fill',j<n?(j>=10?PAL.r:j>=8?PAL.o:PAL.g):OFFC)});
      var ht=Math.round(r)+' cm';if(hd&&hd.textContent!==ht) hd.textContent=ht;
      box.setAttribute('aria-label','Winch, rope out '+Math.round(r)+' of '+c.mx+' centimetres');
      bIn.classList.toggle('lim',st==='in');bOut.classList.toggle('lim',st==='out');
    };
    var wu=m.upd;m.upd=function(f){wu(f);wpos.upd()};
    m.upd();w.mtr=m;return true;
  }

  /* ---- Gas and brake pedals (pd) ---- */
  var PDB={};
  function pdBuild(el,it,w){
    var c=it.c;if(!isActive(c)) return false;
    var hd=bdHead(el,'Pedals · '+tagOf(c)+' · '+C.ch[c].name,it,true);
    var sk3=c3On(it),st3=null;el.classList.add('pdw');if(sk3) el.classList.add('c3w');
    var row=nwEl('div','pd-row');
    function pedal(cls,txt,lab){var b=nwEl('button','pd-p '+cls);b.type='button';b.setAttribute('aria-label',lab);
      b.innerHTML='<span class="pd-f"></span><b>'+txt+'</b>';return b}
    var bB=pedal('brk','BRAKE','Brake'),bG=pedal('gas','GAS','Gas (press lower for more)');
    var mt=nwEl('div','pd-m'),mb=[];for(var q=0;q<10;q++){var s0=nwEl('i');mt.appendChild(s0);mb.push(s0)}
    var mv=nwEl('b','pd-v','0%');
    var mid=nwEl('div','pd-mid');mid.appendChild(mt);
    // build 255: the value sits at the top right of the widget, so a longer word (BRAKE, R 40%) never squeezes the pedals
    var hdr=el.querySelector('.bdw-h');if(hdr&&!bdEditing) hdr.appendChild(mv);
    // build 380: a brake plate and a long gas pedal in place of the card's two buttons
    if(sk3){st3=c3Stage(370,310,'');st3.classList.add('c3pd');bB.className='c3ped brk';bG.className='c3ped gas';bB.innerHTML=c3L(it,'brake','base');bG.innerHTML=c3L(it,'gas','base');st3.a.appendChild(bB);st3.a.appendChild(bG);el.appendChild(st3);if(hdr) hdr.classList.add('c3h')}
    else{row.appendChild(bB);row.appendChild(mid);row.appendChild(bG);el.appendChild(row);
    var hint=nwEl('div','pd-hint','Press lower on GAS for more power');el.appendChild(hint)}
    var gas=0,bd=0,brk=false,rev=false,bt0=0,tm=0;
    var depth=function(e,b){var r=b.getBoundingClientRect();return Math.max(.2,Math.min(1,(e.clientY-r.top)/(r.height*.8)))};
    var apply=function(){
      if(brk){if(rev) setT(c,wOut(it,-Math.round((it.rp||50)*bd)),false); else setT(c,0,false);return}
      setT(c,gas?wOut(it,Math.round(gas*100)):0,false);
    };
    var gasMove=function(e){if(gas&&e.buttons!==0){gas=depth(e,bG);bG.style.setProperty('--d',gas.toFixed(2));apply()}};
    nwHold(bG,function(e){gas=e&&e.clientY!==undefined?depth(e,bG):.6;bG.classList.add('on');bG.style.setProperty('--d',gas.toFixed(2));apply()},function(){gas=0;bG.classList.remove('on');bG.style.setProperty('--d','0');apply()});
    bG.addEventListener('pointermove',gasMove);
    nwHold(bB,function(e){brk=true;rev=false;bd=e&&e.clientY!==undefined?depth(e,bB):.6;bB.classList.add('on');bB.style.setProperty('--d',bd.toFixed(2));bt0=performance.now();NWFAST[c]=1;PDB[c]=1;apply();feedback('tap');
      clearInterval(tm);tm=setInterval(function(){if(!brk){clearInterval(tm);return}
        if(Math.abs(rt.o[c]||0)<1) delete NWFAST[c];
        if(!rev&&it.rv!==0&&performance.now()-bt0>700&&Math.abs(rt.o[c]||0)<3){rev=true;apply();feedback('tick')}},100)},
      function(){brk=false;rev=false;clearInterval(tm);delete PDB[c];bB.classList.remove('on');bB.style.setProperty('--d','0');apply()});
    bB.addEventListener('pointermove',function(e){if(brk&&e.buttons!==0){bd=depth(e,bB);bB.style.setProperty('--d',bd.toFixed(2));if(rev) apply()}});
    // build 254: the power meter glides on screen frames; the top lit block fades in by how far it is reached
    var mA=nwAnim(function(v){var a=Math.abs(v)/10;
      mb.forEach(function(s0,j){var f=Math.max(0,Math.min(1,a-j)),col=f>0?(v<0?PAL.b:(j>=8?PAL.r:j>=6?PAL.o:PAL.g)):'',op=f>0&&f<1?(.3+.7*f).toFixed(2):'';
        if(s0.__c!==col){s0.__c=col;s0.style.background=col}if(s0.__o!==op){s0.__o=op;s0.style.opacity=op}})},16,.05);
    var key='',m={};
    m.upd=function(){
      var o=Math.round(S.connected?(rt.o[c]||0):(rt.t[c]||0)),v=wIn(it,o);mA.set(v);
      var k0=o+'|'+brk+rev;if(k0===key) return;key=k0;
      mv.textContent=(brk&&!rev)?'BRAKE':(v<0?'R ':'')+Math.abs(v)+'%';mv.className='pd-v'+(brk&&!rev?' brk':v<0?' rev':'');
      var t=fmtV(rt.t[c]);if(hd&&hd.textContent!==t) hd.textContent=t;
      bB.classList.toggle('on',brk);bG.classList.toggle('on',gas>0);
      bB.disabled=bG.disabled=!!S.estop;
    };
    m.upd();w.mtr=m;return true;
  }

  /* ---- Fine step (jg) ---- */
  var JOG={};
  function jgPulse(it,dir,big){
    if(S.estop||plk(it)||(dmGate()&&!isLight(it.c))){if(dmGate()) toast('Hold the safety button to move.');return}
    var c=it.c,p=it.p||40,ms=(it.t||200)*(big?3:1),now=performance.now(),v=wOut(it,dir*p),J=JOG[c];
    if(J&&(J.v>0)===(v>0)) J.until=Math.max(J.until,now)+ms; else JOG[c]={until:now+ms,v:v};
    NWFAST[c]=1;setT(c,v,false);
    it.n=(it.n||0)+dir*(big?3:1);clearTimeout(it._svt);it._svt=setTimeout(save,800);feedback('tick');
  }
  function jgStep(now){
    Object.keys(JOG).forEach(function(k){var J=JOG[k];if(S.estop||now>=J.until){delete JOG[k];setT(+k,0,false)}});
  }
  function jgBuild(el,it,w){
    var c=it.c;if(!isActive(c)) return false;
    bdHead(el,'Fine step · '+tagOf(c)+' · '+C.ch[c].name,it,false);
    el.classList.add('jgw');
    var row=nwEl('div','jg-row');
    var mk=function(ic,lab,dir,big){var b=nwBtn('jg-b'+(big?' big':''),nwI(ic),lab),rp=0,rt0=0;
      nwHold(b,function(){jgPulse(it,dir,big);m.upd();rt0=setTimeout(function(){rp=setInterval(function(){jgPulse(it,dir,big);m.upd()},(it.t||200)*(big?3:1)+180)},480)},
        function(){clearTimeout(rt0);clearInterval(rp)});
      return b};
    var cnt=nwEl('button','jg-n');cnt.type='button';var cb=nwEl('b'),cs=nwEl('small');cnt.appendChild(cb);cnt.appendChild(cs);
    var lp=0,lpd=false;
    cnt.addEventListener('pointerdown',function(){if(bdEditing) return;lpd=false;clearTimeout(lp);lp=setTimeout(function(){lpd=true;it.n=0;save();feedback('hold');toast('Step count reset to 0.');key='';m.upd()},700)});
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){cnt.addEventListener(ev,function(){clearTimeout(lp)})});
    cnt.addEventListener('contextmenu',function(e){e.preventDefault()});
    row.appendChild(mk('cll','Big step back',-1,true));row.appendChild(mk('cl','Step back',-1,false));row.appendChild(cnt);
    row.appendChild(mk('cr','Step forward',1,false));row.appendChild(mk('crr','Big step forward',1,true));
    el.appendChild(row);
    var key='',m={};
    m.upd=function(){var n=it.n||0,run=!!JOG[c],k0=n+'|'+run+'|'+(it.p||40)+(it.t||200);if(k0===key) return;key=k0;
      cb.textContent=(n>0?'+':n<0?'−':'')+Math.abs(n);cs.textContent=((it.t||200)/1000).toFixed(1).replace(/\.0$/,'')+' s at '+(it.p||40)+'%';
      cnt.classList.toggle('run',run);cnt.setAttribute('aria-label','Step count '+n+'. Hold to reset')};
    m.upd();w.mtr=m;return true;
  }

  /* ---- Saved positions on the Swing angle widget ---- */
  var SWGO={};
  function swGo(it,j){
    if(S.estop||plk(it)) return;
    if(!S.connected){toast('Connect the hub first: the angle is worked out from the motor power.',3500);return}
    var c=swCfg(it),to=it.ps[j];if(!c.inf) to=Math.max(c.lo,Math.min(c.hi,to));
    // with a safety hold on the board the trip waits until the button is held (and stops when it is let go)
    var wait=!!dmGate();
    SWGO[it.c]={to:to,it:it,j:j,v:null,wait:wait};feedback('tap');
    if(wait) toast('Hold the safety button to go to P'+(j+1)+'.');
  }
  function swGoStep(){
    Object.keys(SWGO).forEach(function(k){
      var G=SWGO[k],it=G.it,ch=+k;
      if(S.estop||plk(it)||!S.connected||(C.board||[]).indexOf(it)<0){delete SWGO[k];return}
      if(dmGate()){G.wait=true;G.v=null;return}
      G.wait=false;
      // the player moved the turret: their control wins (a control that only writes 0 does not stop the trip)
      if(G.v!==null&&rt.t[ch]!==G.v){if(rt.t[ch]){delete SWGO[k];return}G.v=null}
      var cf=swCfg(it),a=it.a||0,d=G.to-a;if(cf.inf) d=((d+540)%360+360)%360-180;
      if(Math.abs(d)<1.5){delete SWGO[k];NWFAST[ch]=1;setT(ch,0,false);feedback('success');return}
      var mag=(it.gp||60)*Math.max(.3,Math.min(1,Math.abs(d)/20)),v=Math.round((d>0?1:-1)*(cf.rv?-1:1)*mag);
      if(v!==G.v){G.v=v;setT(ch,v,false);G.v=rt.t[ch]}
    });
  }
  // what the dial says while a trip to P1-P3 is going, or while a position is being saved ('' otherwise)
  function swTrip(it){var G=SWGO[it.c];
    return G?(G.wait?'Hold safety to go to P'+(G.j+1):'Going to P'+(G.j+1)+' · '+nwAng(G.to)):it._svg?'Tap P1-P3 to save '+nwAng(it.a||0):''}
  // the swing's angle (degrees) and, since build 259, the winch's rope length (cm) share one row of saved positions
  var SWK={map:function(){return SWGO},cur:function(it){return it.a||0},fmt:nwAng,go:function(it,j){swGo(it,j)},what:'the angle',
    going:function(G){return 'Going to '+nwAng(G.to)+' · slows '+20+'° before it'}};
  var WNK={map:function(){return WNGO},cur:function(it){return it.r||0},fmt:function(v){return Math.round(v)+' cm'},go:function(it,j){wnGo(it,j)},what:'the rope length',
    going:function(G){return (G.dir>0?'Letting out to ':'Winding in to ')+Math.round(G.to)+' cm'}};
  function swPosRow(el,it){return posRow(el,it,SWK)}
  function posRow(el,it,K){
    var MAP=K.map;
    var row=nwEl('div','swp'),svb=nwBtn('swp-sv',nwI('bmk')+'<span>Save</span>','Save '+K.what+' as a position');svb.setAttribute('aria-pressed','false');
    var saving=false,ch=[];it._svg=false;
    row.appendChild(svb);
    [0,1,2].forEach(function(j){var b=nwEl('button','swp-p');b.type='button';b.innerHTML='<b>P'+(j+1)+'</b><span></span>';
      var lp=0,lpd=false;
      b.addEventListener('pointerdown',function(){if(bdEditing) return;lpd=false;clearTimeout(lp);lp=setTimeout(function(){var ps=it.ps||[];if(ps[j]===null||ps[j]===undefined) return;lpd=true;ps[j]=null;it.ps=ps;var M=MAP();if(M[it.c]&&M[it.c].j===j) delete M[it.c];save();feedback('hold');toast('P'+(j+1)+' cleared.');key=''},700)});
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){b.addEventListener(ev,function(){clearTimeout(lp)})});
      b.addEventListener('contextmenu',function(e){e.preventDefault()});
      b.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;if(lpd){lpd=false;return}
        var ps=(it.ps||[null,null,null]).slice(0,3);while(ps.length<3) ps.push(null);
        var empty=ps[j]===null||ps[j]===undefined,M=MAP();
        if(saving||empty){ps[j]=Math.round(K.cur(it));it.ps=ps;saving=false;save();feedback('ok');toast('P'+(j+1)+' saved at '+K.fmt(ps[j])+'.');key='';upd();return}
        if(M[it.c]&&M[it.c].j===j){delete M[it.c];setT(it.c,0,false);key='';upd();return}
        K.go(it,j);key='';upd()});
      row.appendChild(b);ch.push(b)});
    var st=nwEl('div','swp-st');st.setAttribute('aria-live','polite');
    svb.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;saving=!saving;feedback('tap');key='';upd()});
    var wrap=nwEl('div','swpc');wrap.appendChild(row);el.appendChild(wrap);el.appendChild(st);
    var key='';
    return {upd:upd};
    function upd(){
      var G=MAP()[it.c],ps=it.ps||[],k0=[saving,G?G.j+'@'+G.to+(G.wait?'w':''):'',ps.join(','),Math.round(K.cur(it)),el.clientWidth].join('|');if(k0===key) return;key=k0;
      svb.setAttribute('aria-pressed',String(saving));row.classList.toggle('saving',saving);
      ch.forEach(function(b,j){var v=ps[j],has=v!==null&&v!==undefined;b.lastChild.textContent=has?K.fmt(v):'–';
        b.classList.toggle('on',!!G&&G.j===j);b.classList.toggle('empty',!has);
        b.setAttribute('aria-label','P'+(j+1)+(has?' '+K.fmt(v)+(G&&G.j===j?', going there. Tap to stop':', tap to go there'):', empty. Tap to save '+K.what+' here'))});
      ch.forEach(function(b){txtFit(b.lastChild,8)});
      st.textContent=G?(G.wait?'Hold the safety button to go to '+K.fmt(G.to):K.going(G)):saving?'Tap P1, P2 or P3 to save '+K.fmt(K.cur(it))+' there':'';
      // build 254: the line stays put (read out to screen readers only), so the dial above never shrinks and grows
      it._svg=saving;
    }
  }

  /* ---- Build 259: saved rope lengths on the winch (P1-P3). A tap winds in or lets out to the saved length,
     slowing for the last 10 cm; the player's own Wind in / Let out stops the trip, as on the swing ---- */
  var WNGO={};
  function wnGo(it,j){
    if(S.estop||plk(it)) return;
    if(!S.connected){toast('Connect the hub first: the rope length is worked out from the motor power.',3500);return}
    var c=wnCfg(it),to=Math.max(0,Math.min(c.mx,it.ps[j]));
    var wait=!!dmGate();
    WNGO[it.c]={to:to,it:it,j:j,v:null,wait:wait,dir:to>(it.r||0)?1:-1};feedback('tap');
    if(wait) toast('Hold the safety button to go to P'+(j+1)+'.');
  }
  function wnGoStep(){
    Object.keys(WNGO).forEach(function(k){
      var G=WNGO[k],it=G.it,ch=+k;
      if(S.estop||plk(it)||!S.connected||(C.board||[]).indexOf(it)<0){delete WNGO[k];return}
      if(dmGate()){G.wait=true;G.v=null;return}
      G.wait=false;
      if(G.v!==null&&rt.t[ch]!==G.v){if(rt.t[ch]){delete WNGO[k];return}G.v=null}
      var c=wnCfg(it),d=G.to-(it.r||0);G.dir=d>0?1:-1;
      if(Math.abs(d)<.5){delete WNGO[k];NWFAST[ch]=1;setT(ch,0,false);feedback('success');return}
      var mag=c.p*Math.max(.3,Math.min(1,Math.abs(d)/10)),v=wOut(it,Math.round((d>0?1:-1)*(c.rv?-1:1)*mag));
      if(v!==G.v){G.v=v;setT(ch,v,false);G.v=rt.t[ch]}
    });
  }

  /* ---- Build 260: the gamepad can send a turret (swing) or a winch to P1-P3. j counts the swing and winch widgets on the
     board in board order; a press while that trip is going stops it, as a second tap on the P button does ---- */
  window.mk6PosItems=function(){return (C.board||[]).filter(function(it){return it&&(it.k==='sw'||it.k==='wn')&&typeof it.c==='number'&&isActive(it.c)})};
  window.mk6PosGo=function(j,p){
    var it=window.mk6PosItems()[j];if(!it||p<0||p>2) return;
    var ps=it.ps||[],M=it.k==='sw'?SWGO:WNGO;
    if(ps[p]===null||ps[p]===undefined){toast('P'+(p+1)+' is empty on '+shName(it)+'. Save it on the board first.');return}
    if(M[it.c]&&M[it.c].j===p){delete M[it.c];setT(it.c,0,false);return}
    if(it.k==='sw') swGo(it,p); else wnGo(it,p);
  };

  /* ---- WiFi camera (an old phone as the camera) ---- */
  // "192.168.1.20:8080" -> "http://192.168.1.20:8080/video"; only http and https addresses
  function camUrl(u){
    u=String(u||'').trim();
    // build 294: with Settings › Connection › Wifi direct on, an empty address or an old Wifi direct address (192.168.49.x) uses the camera found there
    var wc=store.prefs.wd&&store.prefs.wdCam;if(wc&&(!u||/^(https?:\/\/)?192\.168\.49\.\d+(:\d+)?\/?$/i.test(u))) u=wc;
    if(!u) return '';
    if(!/^[a-z]+:\/\//i.test(u)) u='http://'+u;
    var m=/^(https?:\/\/[^\s\/?#]+)(\/[^\s]*)?$/i.exec(u);if(!m) return '';
    return m[1]+(m[2]&&m[2]!=='/'?m[2]:'/video');
  }
  function camUrlEd(get,set){
    var box=nwEl('div','camurl');
    var inp=nwEl('input','txt');inp.type='url';inp.inputMode='url';inp.placeholder='192.168.1.20:8080';inp.setAttribute('aria-label','Old phone address');inp.value=get()||'';inp.maxLength=200;
    inp.setAttribute('autocapitalize','off');inp.setAttribute('autocorrect','off');inp.spellcheck=false;
    var tb=nwBtn('btn',nwI('wifi')+'<span>Test</span>','Test the address');
    var out=nwEl('p','note camurl-r');out.setAttribute('aria-live','polite');
    var full=nwEl('p','note camurl-f');
    var show=function(){var u=camUrl(inp.value);full.textContent=u?'Picture address: '+u:(inp.value.trim()?'This address does not look right.':'')};
    inp.addEventListener('input',function(){set(inp.value);out.textContent='';out.className='note camurl-r';show()});
    tb.addEventListener('click',function(){var u=camUrl(inp.value);if(!u){out.textContent='Type the address the camera app shows, like 192.168.1.20:8080.';return}
      out.textContent='Testing…';out.className='note camurl-r';var im=new Image(),done=false;
      var fin=function(ok){if(done) return;done=true;clearTimeout(t0);im.onload=im.onerror=null;try{im.removeAttribute('src')}catch(_){}
        out.textContent=ok?'✓ A picture arrived from the old phone.':'No picture from this address. Check the address, the WiFi and that the camera app is running.';out.className='note camurl-r '+(ok?'ok':'bad')};
      var t0=setTimeout(function(){fin(false)},6000);im.onload=function(){fin(true)};im.onerror=function(){fin(false)};im.src=u});
    var r=nwEl('div','camurl-row');r.appendChild(inp);r.appendChild(tb);box.appendChild(r);box.appendChild(full);box.appendChild(out);show();
    return box;
  }
  // a WiFi picture runs only while its widget is on screen on Drive (like the phone camera), so the old phone's stream is not kept open
  setInterval(function(){
    [].forEach.call(document.querySelectorAll('.bdw.camw'),function(el){
      if(!el.__wifi) return;var on=camCan(el);
      if(on&&!el.__wOn&&!el.__camErr&&el.__camStart) el.__camStart();
      else if(!on&&el.__wOn&&el.__wStop){el.__wStop();if(el.__camIdle) el.__camIdle()}
    });
  },700);

  /* ---- Picker, sizes, settings ---- */
  var NWKIND={wn:1,dm:1,pd:1,jg:1,mg:1,ag:1,hk:1,tc:1,tn:1,sl:1,dd:1};
  function nwBuild(el,it,w){return C3K[it.k]?c3Build(el,it,w):it.k==='wn'?wnBuild(el,it,w):it.k==='dm'?dmBuild(el,it,w):it.k==='pd'?pdBuild(el,it,w):jgBuild(el,it,w)}
  function nwSize(it,L){
    if(C3K[it.k]) return c3Size(it,L);
    if(it.k==='wn') return L?[16,15]:[24,15]; // build 259: room for P1-P3
    if(it.k==='dm') return L?[10,12]:[12,12];
    if(it.k==='pd') return L?[18,12]:[24,12];
    if(it.k==='jg') return L?[18,7]:[24,7];
    return null;
  }
  // one call a tick, before the outputs are worked out
  var NWT=0;
  function nwStep(now){
    var dt=NWT?Math.min(.25,(now-NWT)/1000):0;NWT=now;
    jgStep(now);slStep(now);swGoStep();if(dt) wnStep(dt);wnGoStep();
    Object.keys(NWFAST).forEach(function(k){if(!JOG[k]&&!PDB[k]&&!SWGO[k]&&!WNGO[k]&&Math.abs(rt.o[k]||0)<1) delete NWFAST[k]});
  }
  /* Build 257 (overall review pick 11): measure the rope speed instead of typing it. Wind at full power while the hook
     moves a set distance (a ruler beside the hook), tap Done: rope speed = distance / time, put into the field above. */
  function wnCalMk(){
    var box=document.createElement('div');box.className='swcal wncal',D=[10,20,30],dist=20;
    var dr=document.createElement('div');dr.className='wsc';
    D.forEach(function(v){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=v+' cm';b.setAttribute('data-v',String(v));
      b.addEventListener('click',function(){if(t0) return;dist=v;paint()});dr.appendChild(b)});
    var out=document.createElement('b'),b=document.createElement('button'),t0=0,tm=0,res=0;b.type='button';b.className='btn';
    var p=document.createElement('p');p.className='note';
    function field(){var r=null;[].forEach.call((box.closest('#gEdit')||document).querySelectorAll('.wsf'),function(f){var l=f.querySelector('.wsl');if(l&&l.textContent==='Rope speed at full power') r=f.querySelector('input.wsi')});return r}
    function paint(){
      [].forEach.call(dr.children,function(x){x.setAttribute('aria-pressed',String(+x.getAttribute('data-v')===dist));x.disabled=!!t0});
      out.textContent=t0?((performance.now()-t0)/1000).toFixed(1)+' s':(res?res+' cm/s measured':'');
      b.textContent=t0?'✓ Done':'▶ Start';b.classList.toggle('pri',!!t0);
      p.textContent=t0?'Wind at full power. Tap Done when the hook has moved '+dist+' cm.':'Hold a ruler beside the hook. Tap Start, wind in at full power, and tap Done when the hook has moved '+dist+' cm.';
    }
    b.addEventListener('click',function(){
      if(!t0){t0=performance.now();tm=setInterval(paint,100);paint();return}
      var sec=(performance.now()-t0)/1000;clearInterval(tm);t0=0;
      if(sec>=.5&&sec<=120){res=Math.max(1,Math.min(40,Math.round(dist/sec)));var f=field();if(f){f.value=String(res);f.dispatchEvent(new Event('input',{bubbles:true}))}feedback('success')}
      else toast('That took too long or too short. Try again.');
      paint()});
    box.appendChild(dr);box.appendChild(out);box.appendChild(b);box.appendChild(p);paint();return box;
  }
  WSPEC.wn={t:'Winch settings',f:[{k:'p',l:'Power',u:'%',min:20,max:100,st:5,ch:[50,75,100],def:100},
    {k:'cs',l:'Rope speed at full power',u:'cm/s',min:1,max:40,st:1,ch:[2,5,10,20],def:5},
    {k:'csm',l:'Measure the rope speed',ed:true,g:function(){return 0},s:function(){},mk:function(){return wnCalMk()}},
    {k:'mx',l:'Rope length',u:'cm',min:10,max:500,st:5,ch:[30,60,100,200],def:100},
    {k:'ls',l:'Stop at the ends',ch:[1,0],lab:['On','Off'],only:true,def:1},
    {k:'rv',l:'Direction',ch:[0,1],lab:['Normal','Reversed'],only:true,def:0},
    {k:'wi',l:'How it works',info:function(){return 'The rope length is worked out from motor power × time, so it is an estimate. Tap ↺ when the rope is fully wound in to set it to 0. Use Measure the rope speed (Start, wind in at full power, Done when the hook has moved the set distance) to set the rope speed.'}}]};
  WSPEC.dm={t:'Safety hold settings',f:[{k:'lt',l:'Lights while not held',ch:[0,1],lab:['Keep working','Off too'],only:true,def:0},
    {k:'di',l:'How it works',info:function(){return 'While this button is on the board, motors only run while a finger holds it. Let go and every motor stops at once. Use your other hand for the controls.'}}]};
  WSPEC.pd={t:'Pedal settings',f:[F_INV,F_CAP,{k:'rv',l:'Brake held at a stop',ch:[1,0],lab:['Reverses','Just brakes'],only:true,def:1},
    {k:'rp',l:'Reverse power',u:'%',min:10,max:100,st:5,ch:[30,50,75],def:50,dep:{k:'rv',v:1}}]};
  WSPEC.jg={t:'Fine step settings',f:[{k:'p',l:'Power of a step',u:'%',min:10,max:100,st:5,ch:[25,40,60,80],def:40},
    {k:'t',l:'Length of a step',ch:[100,200,300,500],lab:['0.1 s','0.2 s','0.3 s','0.5 s'],only:true,def:200},F_INV,
    {k:'ji',l:'How it works',info:function(){return '‹ › give one short step, « » a step 3 times as long. Hold a button to repeat. Hold the number to set the count to 0.'}}]};
  WSPEC.sw.f=WSPEC.sw.f.concat([{k:'gp',l:'Saved positions: drive power',u:'%',min:20,max:100,st:5,ch:[40,60,80],def:60}]);
  (function(){
    var f=WSPEC.cam.f;f.forEach(function(x){if(x.k==='fr'||x.k==='q'||x.k==='nr') x.dep={k:'src',v:0}});
    WSPEC.cam.f=[{k:'src',l:'Picture from',ch:[0,1],lab:['This phone','Old phone over WiFi'],only:true,def:0,g:function(it){return it.src==='wifi'?1:0},s:function(it,v){if(v) it.src='wifi'; else delete it.src}},
      {k:'url',l:'Old phone address',ed:true,dep:{k:'src',v:1},mk:camUrlEd,g:function(it){return it.url||''},s:function(it,v){v=String(v||'').trim().slice(0,200);if(v) it.url=v; else delete it.url}},
      {k:'wh',l:'Set up the old phone',dep:{k:'src',v:1},info:function(){return 'On the old phone, install a camera server app such as IP Webcam, join the same WiFi as this phone (or this phone’s hotspot) and tap Start server. Type the address it shows, like 192.168.1.20:8080. Record and photo stay on this phone’s own camera.'}},
      {k:'bg',l:'Where the picture shows',ch:[0,1],lab:['In the widget','Behind the controls'],only:true,def:0}].concat(f);
  })();

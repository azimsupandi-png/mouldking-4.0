/* Sketch only (pictures, not app code): the 7 animation and transition ideas from the GitHub study (Azim picked no. 7).
   Each idea is drawn on the real app page as a still frame: window.skFrame(opt, p) sets the moment p (0..1) of the animation.
   list     My models: a deleted card fades and shrinks, the cards after it slide into the gap (idea: formkit/auto-animate, MIT)
   view     My models -> Model settings: the tapped card grows into the page (idea: View Transitions, WICG)
   connect  Home: the hub is drawn line by line while it pairs, then fills green (idea: NextGTI/ble-rc-controller car_decal, MIT)
   confetti Home: a short burst when all three tests pass (idea: catdad/canvas-confetti, ISC)
   speed    Drive › Practice view: streaks flow past the model, more and longer with speed (idea: NextGTI particles.dart, MIT)
   empty    Drive with no hub: the Connect card shows the hub, a finger holding its button 2 s, then the light blinking (idea: LottieFiles/dotlottie-web, MIT)
   Motion tokens (no. 16) change no look, so they have no picture. */
(function(){
  if(window.skFrame) return;
  var NS='http://www.w3.org/2000/svg';
  var YEL='#FFC400',GRN='#1D9E75',BLU='#4DA3E0',RED='#E24B4A';
  function sv(tag,a,par){var e=document.createElementNS(NS,tag);for(var k in a) e.setAttribute(k,a[k]);if(par) par.appendChild(e);return e}
  function lerp(a,b,t){return a+(b-a)*t}
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
  function rnd(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
  function vis(e){return e&&e.offsetParent!==null&&e.getBoundingClientRect().height>0}
  function cards(){return [].slice.call(document.querySelectorAll('#scrModels .v2-mcard:not(.v2-madd)')).filter(vis)}
  var st={};

  /* ---------- 1 list: delete the second model card ---------- */
  function fList(p){
    var cs=st.list||(st.list=cards());if(cs.length<2) return 'no cards';
    var t=cs[1];
    cs.forEach(function(c){c.style.transform='';c.style.opacity='';c.style.display='';c.style.transition='none'});
    if(p<=0) return 'ok';
    var before=cs.map(function(c){return c.getBoundingClientRect()});
    if(p<.45){var q=ease(p/.45);t.style.opacity=String(1-q*.85);t.style.transform='scale('+(1-.08*q)+')';t.style.boxShadow='0 0 0 2px rgba(226,75,74,'+(.9*(1-q))+')';return 'ok'}
    t.style.display='none';
    var after=cs.map(function(c){return c.getBoundingClientRect()});
    var q=ease(Math.min(1,(p-.45)/.55));
    cs.forEach(function(c,i){if(c===t) return;var dx=before[i].left-after[i].left,dy=before[i].top-after[i].top;
      c.style.transform='translate('+(dx*(1-q)).toFixed(1)+'px,'+(dy*(1-q)).toFixed(1)+'px)'});
    return 'ok'
  }

  /* ---------- 2 view: card grows into Model settings ---------- */
  function fView(p){
    if(!st.view){var c=cards()[0];if(!c) return 'no card';var r=c.getBoundingClientRect();st.view={r:{l:r.left,t:r.top,w:r.width,h:r.height},html:c.outerHTML};
      mk6Go('medit')}
    var V=st.view;
    var scr=[].slice.call(document.querySelectorAll('.v2-scr')).filter(vis)[0];
    var ov=document.getElementById('skViewOv');
    if(p>=1){if(ov) ov.remove();if(scr) scr.style.opacity='';return 'ok'}
    var tgt=null;if(scr){var kids=[].slice.call(scr.children).filter(function(e){return vis(e)&&e.getBoundingClientRect().height>40});tgt=kids[0]}
    var tr=tgt?tgt.getBoundingClientRect():{left:12,top:80,width:innerWidth-24,height:160};
    var q=ease(p);
    if(!ov){ov=document.createElement('div');ov.id='skViewOv';ov.style.cssText='position:fixed;z-index:9000;overflow:hidden;pointer-events:none;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.45)';
      ov.innerHTML=V.html;var inner=ov.firstElementChild;inner.style.margin='0';inner.style.width='100%';inner.style.height='100%';inner.style.boxSizing='border-box';document.body.appendChild(ov)}
    ov.style.left=lerp(V.r.l,tr.left,q)+'px';ov.style.top=lerp(V.r.t,tr.top,q)+'px';ov.style.width=lerp(V.r.w,tr.width,q)+'px';ov.style.height=lerp(V.r.h,Math.max(tr.height,V.r.h),q)+'px';
    ov.style.opacity=String(1-Math.max(0,(q-.6)/.4));
    if(scr) scr.style.opacity=String(Math.min(1,q*1.2));
    return 'ok'
  }

  /* ---------- 3 connect: the hub drawn while it pairs ---------- */
  function hubSvg(){
    var w=document.createElement('div');w.id='skHubDraw';w.style.cssText='display:flex;align-items:center;gap:14px;padding:10px 14px;margin:0 0 10px;border-radius:16px;background:rgba(255,255,255,.03);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)';
    var s=sv('svg',{viewBox:'0 0 120 78',width:'120',height:'78'},null);w.appendChild(s);
    var parts=[];
    parts.push(sv('rect',{x:6,y:8,width:108,height:52,rx:10,fill:'none'},s));
    parts.push(sv('rect',{x:16,y:18,width:40,height:22,rx:5,fill:'none'},s));
    parts.push(sv('circle',{cx:92,cy:29,r:9,fill:'none'},s));
    for(var i=0;i<6;i++) parts.push(sv('rect',{x:12+i*17,y:60,width:11,height:10,rx:2,fill:'none'},s));
    var led=sv('circle',{cx:92,cy:29,r:3.2,fill:BLU,opacity:0},s);
    parts.forEach(function(e){e.setAttribute('stroke','#e8e8ea');e.setAttribute('stroke-width','2');e.setAttribute('stroke-linejoin','round')});
    var lab=document.createElement('div');lab.style.cssText='display:flex;flex-direction:column;gap:2px;min-width:0';
    var b=document.createElement('b');b.textContent='Hub 1 · Mould King 6.0';var sm=document.createElement('small');sm.style.opacity='.75';lab.appendChild(b);lab.appendChild(sm);w.appendChild(lab);
    return {w:w,parts:parts,led:led,lab:b,sub:sm};
  }
  function fConnect(p){
    var H=st.hub;
    if(!H){H=st.hub=hubSvg();var host=[].slice.call(document.querySelectorAll('#scrHome > .card, #scrHome .card')).filter(vis)[0];
      if(!host) return 'no host';host.insertBefore(H.w,host.firstChild);H.parts.forEach(function(e){var L=Math.ceil(e.getTotalLength?e.getTotalLength():200);e.__L=L;e.setAttribute('stroke-dasharray',L+' '+L)})}
    var done=p>=1;
    onHubState(done?'ready':'connecting');
    var n=H.parts.length;
    H.parts.forEach(function(e,i){var a=i/n*.6,q=Math.max(0,Math.min(1,(p-a)/.4));e.setAttribute('stroke-dashoffset',String(e.__L*(1-q)));
      e.setAttribute('stroke',done?GRN:'#e8e8ea');e.setAttribute('fill',done&&i<1?'rgba(29,158,117,.12)':'none')});
    H.led.setAttribute('opacity',done?'1':(p>.7?'.5':'0'));H.led.setAttribute('fill',done?GRN:BLU);
    H.sub.textContent=done?'Connected':'Pairing… '+Math.round(p*100)+'%';
    return 'ok'
  }

  /* ---------- 4 confetti: all three tests passed ---------- */
  function fConfetti(p){
    var cv=document.getElementById('skConf');
    if(!cv){cv=document.createElement('canvas');cv.id='skConf';cv.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;z-index:9500;pointer-events:none';document.body.appendChild(cv);
      var t=document.getElementById('toast');if(t){t.textContent='All 3 tests passed. Your model is ready to drive.';t.hidden=false;t.style.display=''}}
    var W=innerWidth,H=innerHeight,dpr=devicePixelRatio||1;cv.width=W*dpr;cv.height=H*dpr;var x=cv.getContext('2d');x.scale(dpr,dpr);x.clearRect(0,0,W,H);
    if(p<=0) return 'ok';
    var T=p*2.2,r=rnd(7),cols=[YEL,GRN,BLU,RED,'#ffffff'],g=900;
    [[0,H*.62,-60],[W,H*.62,-120]].forEach(function(o,side){
      for(var i=0;i<70;i++){
        var ang=(o[2]+(r()-.5)*55)*Math.PI/180,sp=700+r()*700,vx=Math.cos(ang)*sp,vy=Math.sin(ang)*sp;
        var drag=Math.exp(-1.6*T),px=o[0]+vx*(1-drag)/1.6,py=o[1]+vy*(1-drag)/1.6+.5*g*T*T*.55;
        var a=Math.max(0,1-Math.max(0,T-1.4)/.8);if(a<=0||py>H+20) continue;
        var rot=r()*6+T*(4+r()*8),w=6+r()*5,h=3+r()*4;
        x.save();x.translate(px,py);x.rotate(rot);x.globalAlpha=a;x.fillStyle=cols[(i+side)%cols.length];x.fillRect(-w/2,-h/2,w,h*Math.abs(Math.cos(rot*1.7)));x.restore();
      }
    });
    return 'ok'
  }

  /* ---------- 5 speed: streaks in the Practice view ---------- */
  function pvBox(){return [].slice.call(document.querySelectorAll('#boardGrid > .bdw')).filter(function(e){return vis(e)&&/Practice view/.test(e.textContent)})[0]}
  function fSpeed(p){
    var bx=pvBox();if(!bx) return 'no practice view';
    var cv=bx.querySelector('#skStreak');
    if(!cv){cv=document.createElement('canvas');cv.id='skStreak';cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;border-radius:inherit';
      if(getComputedStyle(bx).position==='static') bx.style.position='relative';bx.appendChild(cv)}
    var r=bx.getBoundingClientRect(),W=r.width,H=r.height,dpr=devicePixelRatio||1;cv.width=W*dpr;cv.height=H*dpr;var x=cv.getContext('2d');x.scale(dpr,dpr);x.clearRect(0,0,W,H);
    var spd=p,steer=p>=1?.45:0;if(spd<=0) return 'ok';
    var n=Math.round(10+spd*40),R=rnd(11),len=8+spd*38,ang=-Math.PI/2+steer*.6; // streaks run down the box while the model drives up (forward)
    var dx=-Math.cos(ang),dy=-Math.sin(ang);
    for(var i=0;i<n;i++){var px=R()*W,py=R()*H,a=.12+R()*.35*spd;
      x.strokeStyle='rgba(232,232,234,'+a.toFixed(2)+')';x.lineWidth=1+R()*1.4;x.lineCap='round';
      x.beginPath();x.moveTo(px,py);x.lineTo(px+dx*len*(.6+R()*.6),py+dy*len*(.6+R()*.6));x.stroke()}
    var tag=bx.querySelector('#skSpd');if(!tag){tag=document.createElement('span');tag.id='skSpd';tag.style.cssText='position:absolute;right:10px;bottom:8px;z-index:4;font:600 12px/1 system-ui;padding:4px 8px;border-radius:9px;background:rgba(0,0,0,.45);color:#e8e8ea';bx.appendChild(tag)}
    tag.textContent=Math.round(spd*100)+'%'+(steer?' · right':'');
    return 'ok'
  }

  /* ---------- 6 empty: animated Connect card ---------- */
  function fEmpty(p){
    var ic=document.querySelector('#bdNoHub .bl-ic');if(!ic) return 'no card';
    var s=ic.querySelector('#skEmpty');
    if(!s){ic.innerHTML='';ic.style.width='88px';ic.style.height='72px';ic.style.background='none';ic.style.boxShadow='none';
      s=sv('svg',{id:'skEmpty',viewBox:'0 0 88 72',width:'88',height:'72'},ic);
      sv('rect',{x:4,y:22,width:80,height:42,rx:9,fill:'#1a1f27',stroke:'#e8e8ea','stroke-width':'2'},s);
      for(var i=0;i<6;i++) sv('rect',{x:9+i*12.5,y:64,width:8,height:6,rx:1.5,fill:'none',stroke:'#8b8f98','stroke-width':'1.5'},s);
      sv('circle',{id:'skBtn',cx:62,cy:43,r:9,fill:'#2a303a',stroke:'#e8e8ea','stroke-width':'2'},s);
      sv('circle',{id:'skRing',cx:62,cy:43,r:13,fill:'none',stroke:YEL,'stroke-width':'3','stroke-linecap':'round',transform:'rotate(-90 62 43)','stroke-dasharray':'81.7 81.7','stroke-dashoffset':'81.7'},s);
      sv('circle',{id:'skLed',cx:22,cy:34,r:4,fill:BLU,opacity:'.2'},s);
      sv('text',{x:22,y:53,'text-anchor':'middle','font-size':'8','font-weight':'700',fill:'#8b8f98'},s).textContent='MK6';
      var f=sv('g',{id:'skFing'},s);
      sv('path',{d:'M0 0 v-17 a4 4 0 0 1 8 0 v10 h2 a4 4 0 0 1 4 4 v9 a10 10 0 0 1 -10 10 h-2 a10 10 0 0 1 -10 -10 v-3 a3 3 0 0 1 6 -1 z',fill:'#f1d3b6',stroke:'#1a1f27','stroke-width':'1.4'},f)}
    var ring=s.querySelector('#skRing'),led=s.querySelector('#skLed'),btn=s.querySelector('#skBtn'),fg=s.querySelector('#skFing');
    var down=p>=.25&&p<.75,hold=Math.max(0,Math.min(1,(p-.25)/.5));
    var fy=p<.25?lerp(-4,30,ease(p/.25)):p<.75?33:lerp(33,-4,ease((p-.75)/.25));
    fg.setAttribute('transform','translate(58 '+fy.toFixed(1)+')');fg.setAttribute('opacity',p>=1?'0':'1');
    ring.setAttribute('stroke-dashoffset',String(81.7*(1-(p<.25?0:hold))));ring.setAttribute('opacity',p>=.75?'.35':'1');
    btn.setAttribute('fill',down?'#3a4250':'#2a303a');
    led.setAttribute('opacity',p>=.75?(p>=1?'.25':'1'):'.2');
    var b=document.querySelector('#bdNoHub b');if(b) b.textContent=p<.75?'Hold the hub button 2 sec':'The light blinks: tap Connect hub';
    return 'ok'
  }

  var F={list:fList,view:fView,connect:fConnect,confetti:fConfetti,speed:fSpeed,empty:fEmpty};
  window.skFrame=function(opt,p){try{return F[opt](p)}catch(e){return 'error: '+e.message}};
})();

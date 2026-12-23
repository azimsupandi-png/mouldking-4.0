/* Sketch only (pictures, not app code): the 7 animation and transition ideas from the GitHub study (Azim picked no. 7).
   Each idea is drawn on the real app page as a still frame: window.skFrame(opt, p) sets the moment p (0..1) of the animation.
   list     My models: a deleted card fades and shrinks, the cards after it slide into the gap (idea: formkit/auto-animate, MIT)
   view     My models -> Model settings: the tapped card grows into the page (idea: View Transitions, WICG)
   connect  Home: the hub picture appears from left to right as the hub pairs, then glows green (idea: NextGTI/ble-rc-controller car_decal, MIT)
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
  function hideTips(){[].slice.call(document.querySelectorAll('#scrModels *')).forEach(function(e){if(e.children.length===0&&/Hold a model for/.test(e.textContent)){var t=e.closest('[class]')||e;t.style.visibility='hidden'}})}
  function fList(p){
    hideTips();
    if(!st.list){var cs0=cards();if(cs0.length<2) return 'no cards';
      var grid=cs0[0].parentElement,cs=[].slice.call(grid.children).filter(vis),t=cs0[1];
      st.list={grid:grid,cs:cs,t:t,before:cs.map(function(c){return c.getBoundingClientRect()}),h0:grid.getBoundingClientRect().height};
      t.style.display='none';st.list.after=cs.map(function(c){return c.getBoundingClientRect()});st.list.h1=grid.getBoundingClientRect().height;t.style.display=''}
    var grid=st.list.grid,cs=st.list.cs,t=st.list.t;
    var L=st.list;
    cs.forEach(function(c){c.style.transform='';c.style.opacity='';c.style.boxShadow='';c.style.transition='none';c.style.display=''});grid.style.height='';grid.style.overflow='';
    if(p<=0) return 'ok';
    if(p<.45){var q=ease(p/.45);t.style.opacity=String(1-q*.85);t.style.transform='scale('+(1-.1*q)+')';t.style.boxShadow='0 0 0 2px rgba(226,75,74,'+(.9*(1-q*.5))+')';return 'ok'}
    t.style.display='none';
    var q2=ease(Math.min(1,(p-.45)/.55));
    cs.forEach(function(c,i){if(c===t) return;var dx=L.before[i].left-L.after[i].left,dy=L.before[i].top-L.after[i].top;
      c.style.transform='translate('+(dx*(1-q2)).toFixed(1)+'px,'+(dy*(1-q2)).toFixed(1)+'px)'});
    if(p<1){grid.style.height=lerp(L.h0,L.h1,q2).toFixed(1)+'px';grid.style.overflow='visible'}
    return 'ok'
  }

  /* ---------- 2 view: card grows into Model settings ---------- */
  function fView(p){
    if(!st.view){var c=cards()[0];if(!c) return 'no card';var r=c.getBoundingClientRect();st.view={r:{l:r.left,t:r.top,w:r.width,h:r.height},html:c.outerHTML};
      mk6Go('medit')}
    var V=st.view;
    var scr=[].slice.call(document.querySelectorAll('.v2-scr')).filter(vis)[0];
    var ov=document.getElementById('skViewOv');
    var bg=document.getElementById('skViewBg');
    if(p>=1){if(ov) ov.remove();if(bg) bg.remove();if(scr) scr.style.opacity='';return 'ok'}
    if(!bg){bg=document.createElement('div');bg.id='skViewBg';var pl=document.getElementById('v2Pill');var top=pl?pl.getBoundingClientRect().bottom+6:56;
      bg.style.cssText='position:fixed;left:0;right:0;bottom:0;top:'+top+'px;z-index:8990;pointer-events:none;background:#131519';document.body.appendChild(bg)}
    var tgt=null;if(scr){var kids=[].slice.call(scr.children).filter(function(e){return vis(e)&&e.getBoundingClientRect().height>40});tgt=kids[0]}
    var tr=tgt?tgt.getBoundingClientRect():{left:12,top:80,width:innerWidth-24,height:160};
    var q=ease(p);
    if(!ov){ov=document.createElement('div');ov.id='skViewOv';ov.style.cssText='position:fixed;z-index:9000;overflow:hidden;pointer-events:none;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.45)';
      ov.innerHTML=V.html;var inner=ov.firstElementChild;inner.style.margin='0';inner.style.width='100%';inner.style.height='100%';inner.style.boxSizing='border-box';document.body.appendChild(ov)}
    ov.style.left=lerp(V.r.l,tr.left,q)+'px';ov.style.top=lerp(V.r.t,tr.top,q)+'px';ov.style.width=lerp(V.r.w,tr.width,q)+'px';ov.style.height=lerp(V.r.h,Math.max(tr.height,V.r.h),q)+'px';
    ov.style.opacity=String(1-Math.max(0,(q-.6)/.4));
    bg.style.opacity=String(Math.max(0,1-q*1.25));
    return 'ok'
  }

  /* ---------- 3 connect: the hub picture on Home appears as the hubs pair ---------- */
  function homePic(){var best=null,ba=0;[].slice.call(document.querySelectorAll('#scrHome img, #scrHome svg image')).forEach(function(e){if(!vis(e)) return;var r=e.getBoundingClientRect();if(r.width*r.height>ba){ba=r.width*r.height;best=e}});return best}
  function fConnect(p){
    var done=p>=1;
    if(!st.conn){st.conn=1;onHubState(done?'ready':'connecting')}
    if(done&&!document.querySelector('#scrHome')?.offsetParent) mk6Go('home');
    var img=homePic();if(!img) return 'no picture';
    var ov=document.getElementById('skHubDraw');
    if(done){if(ov) ov.remove();img.style.opacity='';img.style.filter='drop-shadow(0 0 14px rgba(29,158,117,.85))';return 'ok'}
    img.style.opacity='.22';img.style.filter='grayscale(1)';
    var par=img.parentElement;if(getComputedStyle(par).position==='static') par.style.position='relative';
    if(!ov){ov=document.createElement('div');ov.id='skHubDraw';ov.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
      var c=img.cloneNode(true);c.removeAttribute('id');c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;opacity:1;filter:none;object-fit:'+getComputedStyle(img).objectFit;ov.appendChild(c);
      var ln=document.createElement('div');ln.className='skScan';ln.style.cssText='position:absolute;top:0;bottom:0;width:3px;background:'+YEL+';box-shadow:0 0 12px 3px rgba(255,196,0,.7)';ov.appendChild(ln);
      img.insertAdjacentElement('afterend',ov)}
    ov.style.left=img.offsetLeft+'px';ov.style.top=img.offsetTop+'px';ov.style.width=img.offsetWidth+'px';ov.style.height=img.offsetHeight+'px';
    var q=Math.max(.02,Math.min(1,p)),W=img.offsetWidth;
    ov.firstChild.style.clipPath='inset(0 '+((1-q)*100).toFixed(1)+'% 0 0)';
    ov.querySelector('.skScan').style.left=(q*W-1.5).toFixed(1)+'px';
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
  function pvBox(){return [].slice.call(document.querySelectorAll('#boardGrid > .bdw')).filter(function(e){return vis(e)&&/PRACTICE|tap to put the model/i.test(e.textContent)})[0]}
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
    var tag=bx.querySelector('#skSpd');if(!tag){tag=document.createElement('span');tag.id='skSpd';tag.style.cssText='position:absolute;right:12px;top:12px;z-index:4;font:600 12px/1 system-ui;padding:4px 8px;border-radius:9px;background:rgba(0,0,0,.45);color:#e8e8ea';bx.appendChild(tag)}
    tag.textContent=Math.round(spd*100)+'%'+(steer?' · right':'');
    return 'ok'
  }

  /* ---------- 6 empty: animated Connect card ---------- */
  function fEmpty(p){
    var ic=document.querySelector('#bdNoHub .bl-ic');if(!ic) return 'no card';
    var s=ic.querySelector('#skEmpty');
    if(!s){ic.innerHTML='';['width','height','min-width','min-height'].forEach(function(k){ic.style.setProperty(k,(k.indexOf('width')>=0?'96px':'78px'),'important')});ic.style.setProperty('background','none','important');ic.style.setProperty('box-shadow','none','important');ic.style.setProperty('border-radius','0','important');
      s=sv('svg',{id:'skEmpty',viewBox:'0 0 88 72',width:'96',height:'78',style:'width:96px!important;height:78px!important;max-width:none!important;max-height:none!important'},ic);
      sv('rect',{x:4,y:22,width:80,height:42,rx:9,fill:'#1a1f27',stroke:'#e8e8ea','stroke-width':'2'},s);
      for(var i=0;i<6;i++) sv('rect',{x:9+i*12.5,y:64,width:8,height:6,rx:1.5,fill:'none',stroke:'#8b8f98','stroke-width':'1.5'},s);
      sv('circle',{id:'skBtn',cx:62,cy:43,r:9,fill:'#2a303a',stroke:'#e8e8ea','stroke-width':'2'},s);
      sv('circle',{id:'skRing',cx:62,cy:43,r:13,fill:'none',stroke:YEL,'stroke-width':'3','stroke-linecap':'round',transform:'rotate(-90 62 43)','stroke-dasharray':'81.7 81.7','stroke-dashoffset':'81.7'},s);
      sv('circle',{id:'skGlow',cx:22,cy:34,r:9,fill:BLU,opacity:'0'},s);sv('circle',{id:'skLed',cx:22,cy:34,r:5,fill:BLU,opacity:'.2'},s);
      sv('text',{x:22,y:53,'text-anchor':'middle','font-size':'8','font-weight':'700',fill:'#8b8f98'},s).textContent='MK6';
      var f=sv('g',{id:'skFing'},s);f=sv('g',{id:'skFingIn',transform:'scale(1.55)'},f);
      sv('path',{d:'M0 0 v-17 a4 4 0 0 1 8 0 v10 h2 a4 4 0 0 1 4 4 v9 a10 10 0 0 1 -10 10 h-2 a10 10 0 0 1 -10 -10 v-3 a3 3 0 0 1 6 -1 z',fill:'#f1d3b6',stroke:'#1a1f27','stroke-width':'1.4'},f)}
    var ring=s.querySelector('#skRing'),led=s.querySelector('#skLed'),btn=s.querySelector('#skBtn'),fg=s.querySelector('#skFing');
    var down=p>=.25&&p<.75,hold=Math.max(0,Math.min(1,(p-.25)/.5));
    var fy=p<.25?lerp(-10,26,ease(p/.25)):p<.75?29:lerp(29,-10,ease((p-.75)/.25));
    fg.setAttribute('transform','translate(58 '+fy.toFixed(1)+')');fg.setAttribute('opacity',p>=1?'0':'1');
    ring.setAttribute('stroke-dashoffset',String(81.7*(1-(p<.25?0:hold))));ring.setAttribute('opacity',p>=.75?'.35':'1');
    btn.setAttribute('fill',down?'#3a4250':'#2a303a');
    led.setAttribute('opacity',p>=.75?(p>=1?'.25':'1'):'.2');s.querySelector('#skGlow').setAttribute('opacity',p>=.75&&p<1?'.35':'0');
    var b=document.querySelector('#bdNoHub b');if(b) b.textContent=p<.75?'Hold the hub button 2 sec':'The light blinks: tap Connect hub';
    return 'ok'
  }

  var F={list:fList,view:fView,connect:fConnect,confetti:fConfetti,speed:fSpeed,empty:fEmpty};
  window.skFrame=function(opt,p){try{return F[opt](p)}catch(e){return 'error: '+e.message}};
})();

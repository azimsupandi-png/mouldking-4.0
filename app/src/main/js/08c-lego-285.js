  // ---- Build 285 (Azim's pick of the six sketches): slope hold, bump stop, current and voltage graph, trip log,
  // find a motor's ends by itself and a tilt buzz before the tip-over stop. The hub does the safety part (LegoHub.java);
  // these are the widgets, the settings and the trip log. All four widgets read the first LEGO hub of the model.
  var L5={pw:[],pwAt:0,bump:false,buzzAt:0,cur:null,clr:0};
  // pending "Find ends" answers, by channel
  var LGF={};
  var L5_BUMPS=[[0,'Off'],[200,'2 g'],[300,'3 g'],[400,'4 g'],[500,'5 g']];
  var L5_BUZZ=[[0,'Off'],[5,'5\u00b0 before the stop'],[10,'10\u00b0 before the stop']];
  function l5Hub(){var sl=activeSlots();for(var h=0;h<sl.length;h++){var d=lgInf(h);if(d&&d.lego) return {d:d,h:h,s:sl[h]}}return null}
  function l5El(tag,cls,txt){var e=document.createElement(tag);if(cls) e.className=cls;if(txt!==undefined) e.textContent=txt;return e}
  function l5Loop(el,fn,ms){var t=setInterval(function(){if(!el.isConnected){clearInterval(t);return}if(!document.hidden&&el.offsetParent!==null) fn()},ms||200);fn()}
  function l5Cfg(){var g=lgO();save();if(S.connected) sendHallCfg();return g}

  // hub events: hard bump, every control let go after it, and the answer to Find ends
  function l5Event(h,s,kind,port){
    if(kind==='bump'){L5.bump=true;feedback('estop');if(window.mk6PadEv) window.mk6PadEv('estop');
      toast('Hard bump on Hub '+(s+1)+'. Every motor stopped. Let go of the controls to drive again.',7000);v2AlKey='';v2Alerts();return true}
    if(kind==='bumpok'){L5.bump=false;toast('Controls let go. You can drive again.',2500);v2AlKey='';v2Alerts();return true}
    if(kind==='ends'||kind==='endsfail'){var i=s*PER+port,f=LGF[i];delete LGF[i];if(!f) return true;
      if(kind==='endsfail'){f(null,null);return true}
      var d=null;try{var a=JSON.parse(NB.hubInfo()||'[]');d=a[h]}catch(_){d=lgInf(h)}
      var q=d&&Array.isArray(d.fnd)?d.fnd[port]:null;if(Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])) f(+q[0],+q[1]);else f(null,null);return true}
    return false}
  function l5Alerts(o){if(L5.bump) o.push(['Hard bump','Every motor stopped. Let go of the controls to drive again'])}

  // ---- 6 · tilt buzz: the phone vibrates when the model leans close to the red stop angle, faster the closer it gets ----
  setInterval(function(){
    var g=lgO(),t=LG.tilt,lim=g.tip||0,bz=g.buzz||0;if(!t||!lim||!bz||!S.connected||LG.tip||document.hidden) return;
    var q=hlLean(t),w=Math.max(Math.abs(q.x),Math.abs(q.y));if(w<lim-bz) return;
    var now=Date.now(),gap=w>=lim-bz/2?700:1300;if(now-L5.buzzAt<gap) return;L5.buzzAt=now;
    try{if(NB&&NB.haptic) NB.haptic('warn');else if(navigator.vibrate) navigator.vibrate([120,80,120])}catch(_){}
  },150);

  // ---- 4 · trip log: each drive (connect to disconnect) is kept with distance, top speed, biggest lean and drive time ----
  function l5Trips(){var a=store.prefs.trips;if(!Array.isArray(a)) a=store.prefs.trips=[];return a}
  function l5Name(){var p=activeProfile();return p&&p.name?String(p.name).slice(0,24):'Model'}
  setInterval(function(){
    var now=Date.now(),hb=S.connected?l5Hub():null,c=L5.cur;
    if(hb){
      if(!c) c=L5.cur={t:now,n:l5Name(),d0:LG.trip,v:0,l:0,s:0,at:now};
      var dt=Math.min(2,(now-c.at)/1000);c.at=now;
      var di=lgDrv(),k=di>=0?window.mk6LgKmh(di):null;if(k!=null&&k>c.v) c.v=k;
      if(LG.tilt){var q=hlLean(LG.tilt),ln=Math.max(Math.abs(q.x),Math.abs(q.y));if(ln>c.l) c.l=ln}
      var mv=Array.isArray(hb.d.spd)&&hb.d.spd.some(function(v,p){return Math.abs(+v||0)>=20&&LG_TACHO.indexOf((hb.d.dev||[])[p])>=0});
      if(mv) c.s+=dt;
      // the sim / a model without wheel size still counts drive time and lean
    }else if(c){
      L5.cur=null;var m=Math.max(0,(LG.trip-c.d0)*1000);
      if(c.s>=3||m>=1){var a=l5Trips();a.unshift({t:c.t,n:c.n,m:Math.round(m),v:Math.round(c.v*10)/10,l:Math.round(c.l),s:Math.round(c.s)});if(a.length>30) a.length=30;save()}
    }
  },500);
  function l5Dist(m){return m<1000?Math.round(m)+' m':(m/1000).toFixed(2)+' km'}
  function l5Dur(s){s=Math.round(s);return s<60?s+' s':Math.floor(s/60)+' min '+(s%60<10?'0':'')+(s%60)+' s'}
  function l5When(t){var d=new Date(t),n=new Date(),p=function(v){return (v<10?'0':'')+v};
    return (d.toDateString()===n.toDateString()?'Today':d.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()])+' '+p(d.getHours())+':'+p(d.getMinutes())}

  // ---- 1 · Slope hold widget (sh): a let-go motor keeps holding its place so the model does not roll down ----
  window.mk6SlopeBuild=function(el){
    var b=l5El('div','l5w l5sh');
    b.innerHTML='<button type="button" class="l5-tog" role="switch" aria-checked="false" aria-label="Slope hold">'+
      '<svg viewBox="0 0 120 80" aria-hidden="true"><defs><linearGradient id="l5Gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4350"/><stop offset="1" stop-color="#1b2028"/></linearGradient></defs>'+
      '<g class="l5-sl"><path d="M4 70 L116 70 L116 34 Z" fill="url(#l5Gr)" stroke="#5a6270"/>'+
      '<g transform="translate(64 50) rotate(-17.8)"><rect x="-17" y="-15" width="34" height="13" rx="3" class="l5-car"/><rect x="-9" y="-22" width="16" height="8" rx="2" class="l5-car"/>'+
      '<circle cx="-10" cy="0" r="5" class="l5-wh"/><circle cx="10" cy="0" r="5" class="l5-wh"/></g></g>'+
      '<g class="l5-lk" transform="translate(22 14)"><rect x="-8" y="-1" width="16" height="12" rx="2.5"/><path d="M-5 -1 v-4 a5 5 0 0 1 10 0 v4" fill="none" stroke-width="2.4"/></g></svg>'+
      '<span class="l5-st">Off</span></button>'+
      '<div class="l5-info"><span class="l5-big">\u2014</span><span class="l5-sub">slope</span><div class="l5-ports"></div><small></small></div>';
    el.appendChild(b);
    var tg=b.querySelector('.l5-tog'),st=b.querySelector('.l5-st'),big=b.querySelector('.l5-big'),ps=b.querySelector('.l5-ports'),sm=b.querySelector('small'),sl=b.querySelector('.l5-sl'),k0='';
    tg.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;var g=lgO();g.hold=!g.hold;l5Cfg();feedback(g.hold?'ok':'tap');k0='';
      toast(g.hold?'Slope hold on: a LEGO motor you let go keeps holding its place.':'Slope hold off: let-go motors coast as before.',3500)});
    l5Loop(el,function(){var g=lgO(),hb=S.connected?l5Hub():null,t=LG.tilt,on=!!g.hold;
      var q=t?hlLean(t):null,slope=q?Math.round(q.y):null;
      var ports=[];if(hb&&Array.isArray(hb.d.dev)) hb.d.dev.forEach(function(ty,p){if(LG_TACHO.indexOf(ty)>=0&&p<hubPorts(hb.s)) ports.push([p,Math.abs(+(hb.d.spd||[])[p]||0)<20])});
      var k=[on,!!hb,slope,ports.map(function(x){return x.join(':')}).join(','),hb&&hb.d.hold].join('|');if(k===k0) return;k0=k;
      tg.setAttribute('aria-checked',String(on));b.classList.toggle('on',on);st.textContent=on?'Holding':'Off';
      sl.setAttribute('transform',slope==null?'':'rotate('+(-Math.max(-25,Math.min(25,slope))*.6).toFixed(1)+' 60 52)');
      big.textContent=slope==null?'\u2014':(slope>0?'+':slope<0?'\u2212':'')+Math.abs(slope)+'\u00b0';
      ps.innerHTML='';ports.forEach(function(x){var c=l5El('span','l5-pt'+(on&&x[1]?' l5-ph':on?' l5-pr':''));c.innerHTML='<b></b><i></i>';c.querySelector('b').textContent=L[x[0]];
        c.querySelector('i').textContent=on?(x[1]?'hold':'drive'):'coast';ps.appendChild(c)});
      sm.textContent=!S.connected?'Connect a LEGO hub':!hb?'Waiting for the hub\u2026':!ports.length?'No LEGO smart motor found':on?'Let go and the motors hold':'Tap to hold on slopes'});
  };

  // ---- 2 · Bump stop widget (bu): the push the hub feels (g), the last peak, and the limit that stops every motor ----
  var BU_MAX=6,BU_A0=135,BU_SW=270;
  function buXY(r,g){var a=(BU_A0+BU_SW*Math.max(0,Math.min(BU_MAX,g))/BU_MAX)*Math.PI/180;return [100+r*Math.cos(a),100+r*Math.sin(a)]}
  window.mk6BumpBuild=function(el){
    var b=l5El('div','l5w l5bu'),seg='';
    for(var k=0;k<36;k++){var g0=k/36*BU_MAX,p1=buXY(80,g0+.04),p2=buXY(80,g0+BU_MAX/36-.04),p3=buXY(66,g0+BU_MAX/36-.04),p4=buXY(66,g0+.04);
      seg+='<path class="bu-sg" data-g="'+g0.toFixed(3)+'" d="M'+p1[0].toFixed(1)+' '+p1[1].toFixed(1)+'A80 80 0 0 1 '+p2[0].toFixed(1)+' '+p2[1].toFixed(1)+'L'+p3[0].toFixed(1)+' '+p3[1].toFixed(1)+'A66 66 0 0 0 '+p4[0].toFixed(1)+' '+p4[1].toFixed(1)+'Z"/>'}
    var lab='';[0,1,2,3,4,5,6].forEach(function(v){var p=buXY(54,v);lab+='<text class="bu-lb" x="'+p[0].toFixed(1)+'" y="'+(p[1]+3.5).toFixed(1)+'">'+v+'</text>'});
    b.innerHTML='<svg viewBox="8 8 184 184" aria-hidden="true"><defs><radialGradient id="buKn" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5a6376"/><stop offset=".6" stop-color="#2a303b"/><stop offset="1" stop-color="#14181f"/></radialGradient></defs>'+
      '<circle cx="100" cy="100" r="88" fill="#121418" stroke="#3a3f48" stroke-width="2"/>'+seg+lab+
      '<path class="bu-lim" d=""/><path class="bu-pk" d=""/><circle cx="100" cy="100" r="34" fill="url(#buKn)" stroke="#0d1015" stroke-width="2"/>'+
      '<text class="bu-v" x="100" y="104">\u2014</text><text class="bu-u" x="100" y="120">g</text></svg>'+
      '<div class="l5-info"><span class="l5-big">\u2014</span><span class="l5-sub">peak, 2 s</span><div class="l5-chips" role="radiogroup" aria-label="Bump stop limit"></div><small></small></div>';
    el.appendChild(b);
    var sgs=[].slice.call(b.querySelectorAll('.bu-sg')),v=b.querySelector('.bu-v'),lim=b.querySelector('.bu-lim'),pk=b.querySelector('.bu-pk'),big=b.querySelector('.l5-big'),ch=b.querySelector('.l5-chips'),sm=b.querySelector('small'),k0='';
    L5_BUMPS.forEach(function(o){var c=l5El('button','l5-chip',o[1]);c.type='button';c.setAttribute('role','radio');c.setAttribute('data-v',o[0]);
      c.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;var g=lgO();g.bump=o[0];l5Cfg();feedback('tick');k0='';
        toast(o[0]?'Every motor stops on a bump harder than '+o[1]+'.':'Bump stop off.',3000)});ch.appendChild(c)});
    function tick(g,r0,r1){var a=buXY(r0,g),z=buXY(r1,g);return 'M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+'L'+z[0].toFixed(1)+' '+z[1].toFixed(1)}
    l5Loop(el,function(){var g=lgO(),hb=S.connected?l5Hub():null,acc=hb&&hb.d.acc>=0?hb.d.acc/100:null,p=hb&&hb.d.pk>=0?hb.d.pk/100:null,lm=(g.bump||0)/100;
      var k=[acc,p,lm,L5.bump,!!hb].join('|');if(k===k0) return;k0=k;
      sgs.forEach(function(s){var g0=+s.getAttribute('data-g'),on=acc!=null&&g0<acc;s.setAttribute('class','bu-sg'+(on?(lm&&g0>=lm?' r':lm&&g0>=lm*.75?' y':' g'):'')+(p!=null&&g0<p&&!on?' pk':''))});
      lim.setAttribute('d',lm?tick(lm,62,86):'');pk.setAttribute('d',p!=null&&p>.05?tick(p,64,84):'');
      v.textContent=acc==null?'\u2014':acc.toFixed(1);big.textContent=p==null?'\u2014':p.toFixed(1)+' g';
      [].forEach.call(ch.children,function(c){c.setAttribute('aria-checked',String(+c.getAttribute('data-v')===(g.bump||0)))});
      b.classList.toggle('stop',!!L5.bump);
      sm.textContent=L5.bump?'Stopped: hard bump. Let go of the controls':!S.connected?'Connect a LEGO Technic hub':!hb?'Waiting for the hub\u2026':acc==null?'No Technic hub motion sensor':lm?'Stops above '+lm+' g':'Bump stop off'});
  };

  // ---- 3 · Current and voltage graph (pw): the last minute of the hub's current (A) and battery voltage (V) ----
  var PW_N=240,PW_MS=250;
  setInterval(function(){var hb=S.connected?l5Hub():null;if(!hb){if(L5.pw.length&&!S.connected) L5.pwAt=0;return}
    var now=Date.now();if(now-L5.pwAt<PW_MS-20) return;L5.pwAt=now;
    var a=hb.d.ma>=0?hb.d.ma:null,mv=hb.d.mv>=0?hb.d.mv:null;if(a==null&&mv==null) return;
    L5.pw.push([now,a,mv]);while(L5.pw.length>PW_N) L5.pw.shift()},PW_MS);
  window.mk6PowerBuild=function(el){
    var b=l5El('div','l5w l5pw'),W=300,H=132,X0=34,X1=W-34,Y0=10,Y1=H-20,grid='';
    for(var k=0;k<=4;k++){var y=Y0+(Y1-Y0)*k/4;grid+='<path class="pw-gd" d="M'+X0+' '+y+'H'+X1+'"/>'}
    for(var j=0;j<=6;j++){var x=X0+(X1-X0)*j/6;grid+='<path class="pw-gd v" d="M'+x+' '+Y0+'V'+Y1+'"/><text class="pw-tx" x="'+x+'" y="'+(H-6)+'">'+(j===6?'now':'-'+(60-j*10)+'s')+'</text>'}
    b.innerHTML='<div class="pw-top"><span class="pw-a"><b>\u2014</b><i>current</i></span><span class="pw-v"><b>\u2014</b><i>battery</i></span><span class="pw-w"><b>\u2014</b><i>power</i></span></div>'+
      '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><rect x="'+X0+'" y="'+Y0+'" width="'+(X1-X0)+'" height="'+(Y1-Y0)+'" class="pw-bg"/>'+grid+
      '<path class="pw-af" d=""/><path class="pw-al" d=""/><path class="pw-vl" d=""/>'+
      '<g class="pw-ya"></g><g class="pw-yv"></g></svg><small></small>';
    el.appendChild(b);
    var aB=b.querySelector('.pw-a b'),vB=b.querySelector('.pw-v b'),wB=b.querySelector('.pw-w b'),af=b.querySelector('.pw-af'),al=b.querySelector('.pw-al'),vl=b.querySelector('.pw-vl'),
      ya=b.querySelector('.pw-ya'),yv=b.querySelector('.pw-yv'),sm=b.querySelector('small'),k0='';
    function nice(v){var s=[.5,1,2,3,4,5,8];for(var i=0;i<s.length;i++) if(v<=s[i]) return s[i];return Math.ceil(v)}
    l5Loop(el,function(){var d=L5.pw,last=d[d.length-1],k=(last?last[0]:0)+'|'+S.connected;if(k===k0) return;k0=k;
      var now=Date.now(),t0=now-60000,aMax=nice(Math.max(.5,Math.max.apply(null,d.map(function(q){return q[1]==null?0:q[1]/1000}).concat([0]))*1.15));
      var vs=d.filter(function(q){return q[2]!=null}).map(function(q){return q[2]/1000}),vLo=vs.length?Math.floor(Math.min.apply(null,vs)-.5):6,vHi=vs.length?Math.ceil(Math.max.apply(null,vs)+.5):10;if(vHi-vLo<2) vHi=vLo+2;
      var px=function(t){return X0+(X1-X0)*Math.max(0,(t-t0)/60000)},pa=function(v){return Y1-(Y1-Y0)*Math.min(1,v/aMax)},pv=function(v){return Y1-(Y1-Y0)*Math.max(0,Math.min(1,(v-vLo)/(vHi-vLo)))};
      var pA='',pV='',fA='',first=null;d.forEach(function(q){if(q[0]<t0) return;var x=px(q[0]).toFixed(1);
        if(q[1]!=null){var y=pa(q[1]/1000).toFixed(1);pA+=(pA?'L':'M')+x+' '+y;if(first==null) first=x}
        if(q[2]!=null) pV+=(pV?'L':'M')+x+' '+pv(q[2]/1000).toFixed(1)});
      al.setAttribute('d',pA);vl.setAttribute('d',pV);af.setAttribute('d',pA?pA+'L'+px(last[0]).toFixed(1)+' '+Y1+'L'+first+' '+Y1+'Z':'');
      ya.innerHTML=[0,.5,1].map(function(f){return '<text class="pw-ta" x="'+(X0-4)+'" y="'+(Y1-(Y1-Y0)*f+3)+'">'+(+(aMax*f).toFixed(2))+'A</text>'}).join('');
      yv.innerHTML=[0,.5,1].map(function(f){return '<text class="pw-tv" x="'+(X1+4)+'" y="'+(Y1-(Y1-Y0)*f+3)+'">'+(+(vLo+(vHi-vLo)*f).toFixed(1))+'V</text>'}).join('');
      var a=last&&last[1]!=null?last[1]/1000:null,vv=last&&last[2]!=null?last[2]/1000:null,live=last&&now-last[0]<2000&&S.connected;
      aB.textContent=live&&a!=null?a.toFixed(2)+' A':'\u2014';vB.textContent=live&&vv!=null?vv.toFixed(2)+' V':'\u2014';wB.textContent=live&&a!=null&&vv!=null?(a*vv).toFixed(1)+' W':'\u2014';
      sm.textContent=!S.connected?(d.length?'Last drive. Connect a LEGO hub for live values':'Connect a LEGO hub'):!l5Hub()?'Waiting for the hub\u2026':!d.length?'Waiting for the hub\u2019s current and voltage\u2026':'Last 60 s \u00b7 current (amber) and battery (green)'});
  };

  // ---- 4 · Trip log widget (tp): this drive, live, and the drives before it ----
  window.mk6TripBuild=function(el){
    var b=l5El('div','l5w l5tp');
    b.innerHTML='<div class="tp-now"><span class="tp-h"><i class="tp-dot"></i><b>This drive</b><em></em></span>'+
      '<div class="tp-g"><span><b class="tp-d">\u2014</b><i>distance</i></span><span><b class="tp-v">\u2014</b><i>top speed</i></span><span><b class="tp-l">\u2014</b><i>biggest lean</i></span><span><b class="tp-s">\u2014</b><i>drive time</i></span></div></div>'+
      '<div class="tp-ch"><svg viewBox="0 0 280 74" preserveAspectRatio="none" aria-hidden="true"></svg></div><ol class="tp-ls"></ol>'+
      '<div class="tp-ft"><small></small><button type="button" class="btn tp-clr">Clear log</button></div>';
    el.appendChild(b);
    var q=function(s){return b.querySelector(s)},sv=q('.tp-ch svg'),ls=q('.tp-ls'),sm=q('.tp-ft small'),clr=q('.tp-clr'),em=q('.tp-h em'),k0='';
    clr.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;var a=l5Trips();if(!a.length) return;
      if(Date.now()-L5.clr>3000){L5.clr=Date.now();clr.textContent='Tap again to clear';setTimeout(function(){clr.textContent='Clear log'},3000);return}
      L5.clr=0;var old=a.slice();a.length=0;save();k0='';clr.textContent='Clear log';undoToast('Trip log cleared.',function(){var z=l5Trips();Array.prototype.push.apply(z,old);save();k0=''})});
    l5Loop(el,function(){var a=l5Trips(),c=L5.cur,w=lgO().wheel,m=c?Math.max(0,(LG.trip-c.d0)*1000):0;
      var k=[a.length,a[0]&&a[0].t,c?[Math.round(m),c.v.toFixed(1),c.l,Math.round(c.s)].join(','):'',w].join('|');if(k===k0) return;k0=k;
      b.classList.toggle('l5on',!!c);em.textContent=c?'since '+l5When(c.t).replace('Today ',''):'not driving';
      q('.tp-d').textContent=c?(w?l5Dist(m):'\u2014'):'\u2014';q('.tp-v').textContent=c&&w?c.v.toFixed(1)+' km/h':'\u2014';
      q('.tp-l').textContent=c&&LG.tilt?Math.round(c.l)+'\u00b0':'\u2014';q('.tp-s').textContent=c?l5Dur(c.s):'\u2014';
      // bar chart: distance of the last 10 drives (oldest left), the top speed as a dot above each bar
      var r=a.slice(0,10).reverse(),mx=Math.max(1,Math.max.apply(null,r.map(function(t){return t.m}).concat([1]))),vx=Math.max(1,Math.max.apply(null,r.map(function(t){return t.v||0}).concat([1]))),bw=280/10,o='';
      o+='<path class="tp-ax" d="M0 62.5H280"/>';
      r.forEach(function(t,j){var h=Math.max(2,54*t.m/mx),x=j*bw+5,yv=62-54*(t.v||0)/vx;
        o+='<rect class="tp-b'+(j===r.length-1?' last':'')+'" x="'+x.toFixed(1)+'" y="'+(62-h).toFixed(1)+'" width="'+(bw-10).toFixed(1)+'" height="'+h.toFixed(1)+'" rx="3"/>';
        if(t.v) o+='<circle class="tp-vd" cx="'+(x+(bw-10)/2).toFixed(1)+'" cy="'+Math.max(4,yv).toFixed(1)+'" r="2.6"/>';
        o+='<text class="tp-bt" x="'+(x+(bw-10)/2).toFixed(1)+'" y="72">'+(a.length-a.indexOf(t))+'</text>'});
      if(!r.length) o+='<text class="tp-e" x="140" y="38">Drives you finish show here</text>';
      sv.innerHTML=o;
      ls.innerHTML='';a.slice(0,3).forEach(function(t,j){var li=l5El('li');li.innerHTML='<b></b><span></span><em></em>';li.querySelector('b').textContent='#'+(a.length-j)+' \u00b7 '+l5When(t.t);
        li.querySelector('span').textContent=(t.m?l5Dist(t.m):'\u2014')+' \u00b7 '+(t.v?t.v.toFixed(1)+' km/h':'\u2014')+' \u00b7 '+t.l+'\u00b0 \u00b7 '+l5Dur(t.s);li.querySelector('em').textContent=t.n;ls.appendChild(li)});
      clr.hidden=!a.length;
      sm.textContent=!w?'Set the wheel size (Settings, Hubs) for distance and km/h':a.length?a.length+' drive'+(a.length>1?'s':'')+' kept \u00b7 bars: distance, dots: top speed':'A drive is saved when the hub disconnects'});
  };

  // gallery icons for the four widgets
  function l5Icon(k){var Y='#ffc400',G='#1D9E75',S5='#5a6270';
    if(k==='sh') return '<path d="M6 20 L42 20 L42 8 Z" fill="#2a303b" stroke="'+S5+'" stroke-width=".6"/><g transform="translate(26 14.5) rotate(-18)"><rect x="-6" y="-5" width="12" height="4.5" rx="1" fill="'+Y+'"/><circle cx="-3.5" cy=".3" r="1.8" fill="#111"/><circle cx="3.5" cy=".3" r="1.8" fill="#111"/></g><rect x="9" y="6" width="6" height="5" rx="1" fill="'+G+'"/><path d="M10.2 6v-1.6a1.8 1.8 0 0 1 3.6 0V6" fill="none" stroke="'+G+'" stroke-width="1"/>';
    if(k==='bu') return '<path d="M12 18 A12 12 0 1 1 36 18" fill="none" stroke="#2a303b" stroke-width="4"/><path d="M12 18 A12 12 0 0 1 22 6.2" fill="none" stroke="'+G+'" stroke-width="4"/><path d="M33.5 9.5 l3 -2" stroke="#E24B4A" stroke-width="1.6"/><text x="24" y="19" font-size="6" font-weight="900" text-anchor="middle" fill="#e8e8ea">1.2</text>';
    if(k==='pw') return '<rect x="4" y="3" width="40" height="18" rx="3" fill="#0b0d11" stroke="'+S5+'" stroke-width=".5"/><path d="M7 16 L13 14 L18 8 L23 15 L28 11 L34 12 L41 6" fill="none" stroke="#EF9F27" stroke-width="1.3"/><path d="M7 8 L41 9.5" fill="none" stroke="'+G+'" stroke-width="1.1"/>';
    if(k==='tp') return '<rect x="6" y="13" width="5" height="8" rx="1" fill="#3a414d"/><rect x="14" y="9" width="5" height="12" rx="1" fill="#3a414d"/><rect x="22" y="11" width="5" height="10" rx="1" fill="#3a414d"/><rect x="30" y="5" width="5" height="16" rx="1" fill="'+Y+'"/><circle cx="32.5" cy="3" r="1.4" fill="#e8e8ea"/><path d="M4 21.5H42" stroke="'+S5+'" stroke-width=".6"/>';
    return ''}

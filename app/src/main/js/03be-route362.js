  /* ---------- build 362 (Azim: "3 sahaja", sketch 3): draw a route with one finger, and it becomes drive and turn blocks ----------
     Everything here is in cm on the floor: x to the right, y up the screen. A leg is {h heading, l length}; heading 0 is up, 90 is right. */
  var RT_SQ=20,RT_LEGS=12;
  function rtSimple(p,e){if(p.length<3) return p.slice();var a=p[0],b=p[p.length-1],dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy,m=0,k=0;
    for(var i=1;i<p.length-1;i++){var t=n?Math.max(0,Math.min(1,((p[i][0]-a[0])*dx+(p[i][1]-a[1])*dy)/n)):0,d=Math.hypot(p[i][0]-a[0]-t*dx,p[i][1]-a[1]-t*dy);if(d>m){m=d;k=i}}
    return m>e?rtSimple(p.slice(0,k+1),e).slice(0,-1).concat(rtSimple(p.slice(k),e)):[a,b]}
  // what the finger drew becomes straight legs: lengths in steps of 5 cm, headings in steps of 15 degrees (and straight up, down or sideways when it is nearly so), 12 legs at most
  function rtLegs(raw){var o=[];if(!raw||raw.length<2) return o;
    for(var e=5;e<400;e*=1.4){var p=rtSimple(raw,e);
      // the little hook at a round corner is not a leg of its own
      while(p.length>2){var s=-1,m=10;for(var i=1;i<p.length;i++){var d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(d<m){m=d;s=i}}if(s<0) break;
        if(s===1) p.splice(1,1);else if(s===p.length-1) p.splice(s-1,1);else p.splice(s-1,2,[(p[s][0]+p[s-1][0])/2,(p[s][1]+p[s-1][1])/2])}
      o=[];var x=0,y=0;
      // each leg starts where the one before it really ends, so small roundings do not add up
      for(i=1;i<p.length;i++){var ax=p[i][0]-p[0][0]-x,ay=p[i][1]-p[0][1]-y,g=Math.atan2(ax,ay)*180/Math.PI,g9=Math.round(g/90)*90,h=((Math.abs(g-g9)<=16&&Math.hypot(ax,ay)*Math.abs(Math.sin((g-g9)*Math.PI/180))<=10?g9:Math.round(g/15)*15)+360)%360,r=h*Math.PI/180,l=Math.round((ax*Math.sin(r)+ay*Math.cos(r))/5)*5;if(l<5) continue;
        x+=l*Math.sin(r);y+=l*Math.cos(r);var q=o[o.length-1];if(q&&q.h===h) q.l+=l;else o.push({h:h,l:l})}
      if(o.length<=RT_LEGS) break}
    return o}
  function rtTurn(a,b){var t=((b-a)%360+540)%360-180;return t===-180?180:t}
  function rtBlocks(L){var o=[];L.forEach(function(g,i){if(i){var t=rtTurn(L[i-1].h,g.h);o.push({t:'deg',o:t<0?1:0,w:{a:Math.abs(t)}})}o.push({t:'cm',o:0,w:{a:g.l}})});return o}
  // corners of the legs, from the start
  function rtPath(L){var x=0,y=0,o=[[0,0]];L.forEach(function(g){x+=g.l*Math.sin(g.h*Math.PI/180);y+=g.l*Math.cos(g.h*Math.PI/180);o.push([x,y])});return o}
  // right after a quick stroke the phone still counts the next tap as the end of that movement and makes no click of it: a lifted finger counts here
  function rtTap(b,fn){var d=null,at=0;b.addEventListener('pointerdown',function(e){d=e.pointerType==='touch'?[e.pointerId,e.clientX,e.clientY]:null});b.addEventListener('pointercancel',function(){d=null});
    b.addEventListener('pointerup',function(e){var o=d;d=null;if(!o||o[0]!==e.pointerId||Math.hypot(e.clientX-o[1],e.clientY-o[2])>14||b.disabled) return;at=Date.now();setTimeout(fn,60)});
    b.addEventListener('click',function(e){if(Date.now()-at<600){e.preventDefault();return}fn()})}
  function rtOpen(){if(C.seq.length>=MAX_SEQ) return;var sh=b7Sheet('Draw a route'),L=[],raw=[],V=null,at=null,dr=null;sh.ov.firstChild.classList.add('rt-sh');
    sh.in.innerHTML='<div class="rt"><svg class="rt-c" role="img" aria-label="Floor: draw the route here"></svg><div class="rt-b"><p class="rt-p">Draw with one finger. One square is '+RT_SQ+' cm on the floor.</p><p class="rt-n" role="status"></p><p class="rt-w"></p><div class="rt-r"></div></div></div>';
    var sv=$('.rt-c',sh.in),nt=$('.rt-n',sh.in),wn=$('.rt-w',sh.in),rw=$('.rt-r',sh.in);
    var clr=b7Btn('rt-x',pgeI('undo-2')+'Clear',null),go=b7Btn('pri rt-go','<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+RT_PZ+'</svg>Make the blocks',null);rw.appendChild(clr);rw.appendChild(go);
    rtTap(clr,function(){L=[];raw=[];view();feedback('tap');paint()});rtTap(go,make);
    // the floor: upright or sideways, and a route that is already there always fits on it after the phone turns
    function view(){var w=innerWidth>innerHeight;V=w?{w:440,h:230,u:50,x:110,y:205}:{w:320,h:330,u:60,x:70,y:290};V.land=w;V.k=V.u/RT_SQ;at=[V.x,V.y];if(!L.length) return;
      var p=rtPath(L),a=[1e9,1e9,-1e9,-1e9];p.forEach(function(q){a=[Math.min(a[0],q[0]),Math.min(a[1],q[1]),Math.max(a[2],q[0]),Math.max(a[3],q[1])]});
      V.k=Math.min(V.k,(V.w-60)/Math.max(1,a[2]-a[0]),(V.h-60)/Math.max(1,a[3]-a[1]));V.u=V.k*RT_SQ;at=[V.w/2-(a[0]+a[2])/2*V.k,V.h/2+(a[1]+a[3])/2*V.k];V.x=at[0];V.y=at[1]}
    function px(q){return [at[0]+q[0]*V.k,at[1]-q[1]*V.k]}
    function pt(l){return l.map(function(q){return q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('L')}
    // the length of each leg beside it, on the side with the most room; one that has no room is left out (the blocks have it)
    function labels(P,R){var out='',done=[],line=[];for(var i=1;i<P.length;i++) for(var t=0;t<=1.001;t+=.1) line.push([P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t]);
      L.forEach(function(g,i){var a=P[i],b=P[i+1],tx=g.l+' cm',hw=tx.length*4.2+6;if(Math.hypot(b[0]-a[0],b[1]-a[1])<30) return;var r=g.h*Math.PI/180,best=null;
        [i?-1:1,i?1:-1].forEach(function(s,n){var nx=Math.cos(r)*s,ny=Math.sin(r)*s,d=14+Math.abs(nx)*hw+Math.abs(ny)*12,x=(a[0]+b[0])/2+nx*d,y=(a[1]+b[1])/2+ny*d;
          if(x-hw<3||x+hw>V.w-3||y-13<3||y+13>V.h-3||done.some(function(q){return Math.abs(q[0]-x)<q[2]+hw+3&&Math.abs(q[1]-y)<28})||Math.abs(P[0][0]-x)<hw+20&&Math.abs(P[0][1]-y)<33) return;
          var hit=function(l){return l.filter(function(q){return Math.abs(q[0]-x)<hw+3&&Math.abs(q[1]-y)<16}).length},c=hit(line)*10+hit(R)*.1+n*.05;if(hit(line)>1) return;if(!best||c<best[0]) best=[c,x,y]});
        if(!best) return;done.push([best[1],best[2],hw]);out+='<g class="rt-l"><rect x="'+(best[1]-hw).toFixed(1)+'" y="'+(best[2]-12).toFixed(1)+'" width="'+(hw*2).toFixed(1)+'" height="24" rx="7"/><text x="'+best[1].toFixed(1)+'" y="'+(best[2]+4.5).toFixed(1)+'">'+tx+'</text></g>'});return out}
    function paint(){var g='',x,y,P=rtPath(L).map(px),R=raw.map(px),n=P.length;sv.setAttribute('viewBox','0 0 '+V.w+' '+V.h);
      for(x=V.x%V.u;x<V.w;x+=V.u) g+='M'+x.toFixed(1)+' 0V'+V.h;for(y=V.y%V.u;y<V.h;y+=V.u) g+='M0 '+y.toFixed(1)+'H'+V.w;
      var o='<path class="rt-g" d="'+g+'"/>';if(R.length>1) o+='<path class="rt-f" d="M'+pt(R)+'"/>';
      if(n>1) o+='<path class="rt-y" d="M'+pt(P)+'"/>'+P.slice(1,-1).map(function(q){return '<circle class="rt-d" cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="7"/>'}).join('')+'<path class="rt-e" d="M-11 5L0 -13L11 5z" transform="translate('+P[n-1][0].toFixed(1)+' '+P[n-1][1].toFixed(1)+') rotate('+L[n-2].h+')"/>';
      o+='<g class="rt-m" transform="translate('+at[0].toFixed(1)+' '+at[1].toFixed(1)+') rotate('+(n>1?L[0].h:0)+')"><rect x="-13" y="-17" width="26" height="34" rx="6"/><path d="M-6 -3L0 -11L6 -3z"/></g>'+(n>1?labels(P,R):'');sv.innerHTML=o;
      var cm=L.reduce(function(a,q){return a+q.l},0),tn=Math.max(0,L.length-1);nt.textContent=cm?cm+' cm \u00b7 '+tn+(tn===1?' turn':' turns'):'Nothing drawn yet';
            if(clr.disabled!==!raw.length) clr.disabled=!raw.length;if(go.disabled!==!cm) go.disabled=!cm}
    function pos(e){var m=sv.getScreenCTM();if(!m) return null;var q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return [Math.max(2,Math.min(V.w-2,q.x)),Math.max(2,Math.min(V.h-2,q.y))]}
    sv.addEventListener('pointerdown',function(e){if(dr||e.button>0) return;var q=pos(e);if(!q) return;e.preventDefault();try{sv.setPointerCapture(e.pointerId)}catch(_){}
      // a stroke that starts at the arrow goes on from there; any other one is a new route, but only once the finger really moves
      var P=rtPath(L).map(px),z=P[P.length-1];dr={id:e.pointerId,q:q,on:false,go:L.length>0&&Math.hypot(z[0]-q[0],z[1]-q[1])<26}});
    sv.addEventListener('pointermove',function(e){if(!dr||e.pointerId!==dr.id) return;
      (e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]).forEach(function(c){var q=pos(c);if(!q) return;
        if(!dr.on){if(Math.hypot(q[0]-dr.q[0],q[1]-dr.q[1])<10) return;dr.on=true;if(dr.go) raw=rtPath(L);else{at=dr.q;raw=[[0,0]]}}
        var w=[(q[0]-at[0])/V.k,(at[1]-q[1])/V.k],p=raw[raw.length-1];if(Math.hypot(w[0]-p[0],w[1]-p[1])>=1&&raw.length<3000) raw.push(w)});
      if(dr.on){L=rtLegs(raw);paint()}});
    function end(e){if(!dr||e.pointerId!==dr.id) return;var on=dr.on;dr=null;if(on){feedback('tick');paint()}}
    sv.addEventListener('pointerup',end);sv.addEventListener('pointercancel',end);
    function turn(){if(!sh.ov.isConnected){removeEventListener('resize',turn);return}if((innerWidth>innerHeight)===V.land) return;dr=null;raw=L.length?rtPath(L):[];view();paint()}
    addEventListener('resize',turn);
    function make(){if(!L.length||C.seq.length>=MAX_SEQ) return;var pg=cleanPg({v:1,s:[{x:10,y:10,h:1,s:rtBlocks(L)}]}),nm='My route',k=2,q;while(C.seq.some(function(s){return s.name===nm})) nm='My route '+(k++);
      q=seqAdd();if(!q) return;q.name=nm;q.pg=pg;save();syncSeq();sh.close();feedback('ok');pgeOpen();toast('Put your model down the way the green one faced: along the first line.',5000)}
    // said from the start, so the floor never moves under the finger when a line of text comes or goes
    wn.textContent=cmWhy('cm')||cmWhy('deg')?'Your model is not measured yet: tap Play later, and the app shows how.':C.cmr.j.some(function(e){return e[5]})?'A car turns in a curve, so its corners are wider than drawn.':'';wn.hidden=!wn.textContent;
    view();paint()}
  var RT_PZ='<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>';


  /* ---------- build 376 (Azim: "Bina dail jarum"; sketch mk6-kokpit-3-meter, meter 1): a look for the board, drawn as the cab of a machine ----------
     A look is a picture with places. It is laid over a board that holds two track sliders and two joysticks, as the Excavator template makes it. The board's
     own sliders, pads and E-Stop stay where the look puts them, unseen, and do all the work: what a finger does there goes the same way as on the cards.
     To add a look: its pictures in img/, a row in CABS with the place of everything sideways and upright (design units), and a button in Model settings. */
  var CABS={}; // the looks, each in its own file; build 389 took the yellow cab away (Azim: "Buang yellow cab")
  var CAB=null,CABPC=['#ff6b62','#2fd39a','#55b7ff','#ffc81f','#b68cff','#ff9550'];
  // a picture of a look. A look that is another's in other colours (of) has only the pictures in own, the rest are the other's
  function cabImg(K,n){return (K.of&&K.own.indexOf(n)<0?CABS[K.of].d:K.d)+n+'.webp'}
  function cabId(){return CABS[C.cab]?C.cab:''}
  // what the board gives the look: two sliders and two sticks from left to right, an E-Stop and a camera if there are, and nothing else
  function cabFit(){var s=[],p=[],e=null,c=null,bad=false,at=function(o){var g=o[DG.k]||o.g||[0,0,0,0];return g[0]+g[2]/2};
    (C.board||[]).forEach(function(o){
      if(o.k==='s'&&o.v&&isActive(o.c)) s.push(o);
      else if(o.k==='d'&&[o.c,o.d,o.e,o.f].every(function(q){return q>=0&&isActive(q)})) p.push([o,0,at(o)-1],[o,1,at(o)+1]);
      else if(o.k==='j'&&!o.mx&&isActive(o.c)&&!(o.d>=0&&!isActive(o.d))) p.push([o,0,at(o)]);
      else if(o.k==='e'&&!e) e=o;else if(o.k==='cam'&&!c) c=o;else bad=true});
    if(bad||s.length!==2||p.length!==2) return null;
    s.sort(function(a,b){return at(a)-at(b)});p.sort(function(a,b){return a[2]-b[2]});return {s:s,p:p,e:e,c:c}}
  // the channels a stick drives: up and down, left and right, or both together ('')
  function cabCh(q){var o=q[0],n=q[1],ok=function(l){return l.filter(function(c,i){return c>=0&&isActive(c)&&l.indexOf(c)===i})};
    var l=o.k==='d'?(n?[o.e,o.f]:[o.c,o.d]):[o.c,o.d];
    if(o.k==='j'&&o.vh==='own') return [[ok([o.c,o.c2,o.d,o.c3]),'']];
    if(o.m==='tank') return [[ok(l),'']];
    return [[ok(o.k==='j'&&o.c2>=0?[o.c,o.c2]:[l[0]]),'v'],[ok([l[1]]),'h']].filter(function(g){return g[0].length})}
  function cabWant(){if(!cabId()||bdEditing||(store.prefs.kid&&store.prefs.kid.on)) return '';
    var up=innerHeight>innerWidth;if(!up&&!dashOn()) return '';if(up) dashSetMode();return up?'port':'land'}
  // called at the end of every drawing of the board
  function cabSync(){var m=cabWant(),f=m&&cabFit();cabOff();if(f) try{cabMk(m,f)}catch(e){cabOff();mk6Err('Cab look',e)}cabSetPaint()}
  function cabOff(){if(!CAB) return;var A=CAB;CAB=null;cancelAnimationFrame(A.raf);clearTimeout(A.tm);clearInterval(A.iv);if(A.ro) A.ro.disconnect();A.box.remove();A.st.remove();A.sp.remove();[A.mnu,A.pick,A.hot,A.es].forEach(function(x){if(x) x.remove()});
    document.documentElement.classList.remove('cab-on','cab-l','cab-u','cab-pro','cab-ca')}
  function cabHeld(){return BD_PADS.some(function(p){return p.jp.isConnected&&p.busy()})||bdW.some(function(w){return w.drag})}
  // build 384 (Azim's video of 380): a joystick or E-Stop with a 3D look keeps its touch area inside its picture, which the cab hides; the area then lay
  // somewhere else, away from the drawn stick. In the cab the look of the cab counts, so the area comes out of the picture. The next drawing of the board puts it back
  function cabFlat(el){if(!el.classList.contains('c3w')) return;el.classList.remove('c3w');[].forEach.call(el.querySelectorAll('.pad.c3p'),function(p){var c=p.closest('.c3');p.classList.remove('c3p');if(c) c.parentNode.insertBefore(p,c)});var b=el.querySelector('.dw-es.c3es');if(b) b.classList.remove('c3es')}
  function cabStill(){return (typeof rmOn==='function')&&rmOn()}
  var CABTX=null;
  function cabTw(t,z){if(!CABTX) CABTX=document.createElement('canvas').getContext('2d');CABTX.font='600 '+z+'px "Barlow Condensed"';return CABTX.measureText(t).width}
  function cabCol(i){return CABPC[i%PER]||'#aeb8c4'}
  function cabPol(cx,cy,r,a){a*=Math.PI/180;return (cx+r*Math.sin(a)).toFixed(2)+' '+(cy-r*Math.cos(a)).toFixed(2)}
  // ---- build 379 (Azim: "Buat jam kereta"; sketch mk6-meter-hd, 1): the needle dial is a car's clock, photographed in five pictures that lie over each other:
  // the unlit face, the lit face, the needle with its light from the left and from the right, and the cap over the middle. They are put together on a small
  // canvas under the words and figures, which stay text. dw = the half dial (148 x 86), dr = the round one (76 x 76)
  var CABDI={},CABDS={},CABDF=[],CABDG={w:{W:148,H:86,x:0,y:0,cx:74,cy:80,s:90,hw:5},r:{W:76,H:76,x:-1,y:-.5,cx:37,cy:37.5,s:135,hw:4}};
  function cabDiPic(dir,k,n){var u=dir+'d'+k+'-'+n+'.webp',i=CABDI[u];if(!i){i=CABDI[u]=new Image();i.onload=function(){CABDF.forEach(function(f){f()})};i.src=u}return i.complete&&i.naturalWidth?i:null}
  // each picture once in the exact size it is shown, the needle cut out of its picture: then a frame only copies pixels
  function cabDiAt(dir,k,n,q){var id=dir+k+n+q.toFixed(3),c=CABDS[id];if(c) return c;var G=CABDG[k],im=cabDiPic(dir,k,n==='sh'?'na':n);if(!im) return null;if(Object.keys(CABDS).length>36) CABDS={};
    c=document.createElement('canvas');var x=c.getContext('2d'),nd=n==='na'||n==='nb'||n==='sh',cx=G.cx-G.x,W=Math.round(G.W*q),H=Math.round(G.H*q);x.imageSmoothingQuality='high';
    if(!nd){c.width=W;c.height=H;x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,W,H)}
    else{c.width=Math.ceil(2*G.hw*q);c.height=Math.ceil((G.cy-G.y+2)*q);x=c.getContext('2d');x.imageSmoothingQuality='high';var X=-(cx-G.hw)*q,o=0;if(n==='sh'){x.shadowColor='#000';x.shadowBlur=1.6*q;x.shadowOffsetX=o=4000}x.drawImage(im,X-o,2*q,G.W*q,G.H*q)}
    return CABDS[id]=c}
  function cabDiDraw(cv,dir,k,v){var x=cv.getContext('2d'),q=cv.width/148,G=CABDG[k],R=Math.PI/180,an=v/100*G.s,A=function(n){return cabDiAt(dir,k,n,q)},f=A('face'),l=A('lit'),a=A('na'),b=A('nb'),c=A('cap'),sh=A('sh');
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);if(!f||!l||!a||!b||!c||!sh) return;
    var X=Math.round(G.x*q),Y=Math.round(G.y*q),cx=G.cx*q,cy=G.cy*q;x.drawImage(f,X,Y);
    if(Math.round(Math.abs(v))){var p=-90*R,e=(an-90)*R;x.save();x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,90*q,Math.min(p,e),Math.max(p,e));x.closePath();x.clip();x.drawImage(l,X,Y);x.restore()}
    // the light comes from the upper left: as the needle turns, it falls on its other side
    var w=Math.max(0,Math.min(1,.5-.7*(.66*Math.cos(an*R)+.75*Math.sin(an*R)))),nd=function(im,d,o){x.save();x.globalAlpha=o;x.translate(cx+1.6*d*q,cy+2.4*d*q);x.rotate(an*R);x.drawImage(im,-G.hw*q,-(G.cy-G.y+2)*q);x.restore()};
    nd(sh,1,.55);if(w<.98) nd(a,0,1);if(w>.02) nd(b,0,w);x.drawImage(c,X,Y)}
  // the words and figures of one dial: the half dial when it is alone (148 x 98), the round one beside others (74 x 98)
  function cabDial(i,big){var cx=big?74:37,cy=big?80:37.5,sw=big?90:135,o='';
    if(big) [[-1,'100'],[-.5,'50'],[0,'0'],[.5,'50'],[1,'100']].forEach(function(m){var e=Math.abs(m[0])===1,c=cabPol(cx,cy,e?48:47,m[0]*(e?80.5:sw)).split(' '),t=function(d,f){return '<text x="'+(+c[0]+d*.5)+'" y="'+(+c[1]+4+d*.9)+'" text-anchor="middle" font-size="11.5" fill="'+f+'">'+m[1]+'</text>'};
      o+='<g class="cab-tk" data-a="'+m[0]*sw+'">'+t(1,'#000')+t(0,'#f2f5f8')+'</g>'});
    o+='<g class="cab-nd"></g>';
    // the figure, then the port, its name and the way it runs
    o+='<text class="cab-n" x="'+cx+'" y="'+(big?74:46)+'" font-size="'+(big?35:24)+'" text-anchor="middle" fill="#fff">0</text>';
    var t=tagOf(i),z=big?12.5:12.6,tw=t.length>1?z*(.62+t.length*.42):z,nm=(C.ch[i]&&C.ch[i].name)||'',fz=z*1.18,mx=big?146-tw-z*1.6:73-tw-z*.32,w=cabTw(nm,fz);
    if(w>mx){fz=Math.max(fz*.72,fz*mx/w);w=cabTw(nm,fz);while(w>mx&&nm.length>1){nm=nm.replace(/\s*.\u2026?$/,'')+'\u2026';w=cabTw(nm,fz)}}
    var all=tw+z*.32+w+(big?z*1.15:0),x0=cx-all/2,y0=big?85:82.5;
    o+='<rect x="'+x0+'" y="'+y0+'" width="'+tw+'" height="'+z+'" rx="'+z*.22+'" fill="#07090c" stroke="'+cabCol(i)+'" stroke-width="1.2"/><text class="cab-pt" x="'+(x0+tw/2)+'" y="'+(y0+z*.8)+'" text-anchor="middle" font-size="'+z*.84+'" fill="'+cabCol(i)+'">'+t+'</text>'+
      '<text x="'+(x0+tw+z*.32)+'" y="'+(y0+z*.89)+'" font-size="'+fz+'" fill="#eef2f6">'+camEsc(nm)+'</text>';
    var ax=big?[x0+tw+z*.32+w+z*.72,y0+z*.52,1]:[37,63.2,.78];
    return o+'<g transform="translate('+ax[0]+' '+ax[1]+') scale('+ax[2]+')"><path class="cab-a" d="M0 -6L6.2 5.2H-6.2z" fill="#ffc81f"/></g>'}
  function cabMk(mode,f){
    var K=CABS[cabId()],D=K[mode],land=mode==='land',d=document,g=bdGrid,html=d.documentElement,A={mode:mode,f:f,K:K,D:D};CAB=A;
    A.w=innerWidth;A.h=innerHeight;var nav=$('#tabbar');html.classList.add('cab-on',land?'cab-l':'cab-u');var pro=!!K.pro;if(pro) html.classList.add('cab-pro');html.classList.toggle('cab-ca',K.cls==='cab-ca');
    var nh=!land&&nav?nav.getBoundingClientRect().height||68:0,k=A.k=land?Math.min(Math.max(A.w/D.W,A.h/D.H),A.w/(D.W-2*D.sx)):Math.min(A.w/D.W,(A.h-nh)/(pro?D.H:705));
    var dx=(A.w-D.W*k)/2,dy=A.dy=land?(A.h-D.H*k)/2:pro?A.h-nh-D.H*k:0,H=land?A.h:pro?A.h-nh:D.H*k,vb=Math.min(D.H,land?D.H:(A.h-nh)/k); // vb: the lowest design unit in view upright
    var L=function(v){return Math.round((v*k+dx)*100)/100},T=function(v){return Math.round((v*k+dy)*100)/100},qk=D.q*k,kk=Math.max(k,.9);
    var bx=function(x,y,w,h){return 'left:'+Math.round(x*100)/100+'px;top:'+Math.round(y*100)/100+'px;width:'+Math.round(w*100)/100+'px;height:'+Math.round(h*100)/100+'px'};
    var im=function(n,x,y,w,h,c){return '<img alt="" draggable="false" class="'+(c||'')+'" src="'+cabImg(K,n)+'" style="'+bx(x,y,w,h)+'">'};
    var box=A.box=d.createElement('div');box.className='cab-x cab-off';box.setAttribute('aria-hidden','true');
    // ---- the sticks: a ring of light, the folds of the boot that follow a little, and the head. At rest the head stands in the middle of its base
    var FO=[[224,0],[200,.10],[174,.26],[150,.46],[128,.66],[110,.86]];
    var stick=function(i,c){var x=L(c[0]),y=T(c[1]),hh=104*qk,s='<div class="cab-led" style="'+bx(x-130*qk,y-110*qk,260*qk,220*qk)+'"><div class="cab-lx" style="'+bx(0,-20*qk,260*qk,260*qk)+'"><svg class="cab-g'+i+'" viewBox="-130 -130 260 260"><circle r="92" class="cab-l1"/><circle r="92" class="cab-l2"/></svg></div></div><div class="cab-wel" style="'+bx(x-92*qk,y-75*qk,184*qk,150*qk)+'">';
      FO.forEach(function(q,n){var S=q[0]*qk;s+=im('fold'+n,92*qk-S/2,75*qk-S/2,S,S,n?'cab-k'+i+'" data-f="'+q[1]:'')});
      return s+'<div class="cab-sh cab-k'+i+'" data-f=".9" style="'+bx(58*qk,44*qk,80*qk,76*qk)+';filter:blur('+10*qk+'px)"></div></div>'+im('head',x-hh/2,y-hh*.486,hh,hh,'cab-k'+i+'" data-f="1')};
    var lw=100*k,lever=function(i,c){return '<div class="cab-sh cab-v'+i+'" style="border-radius:26%;opacity:.5;filter:blur('+10*qk+'px);'+bx(L(c[0])-21*k,T(c[1])-18*k,48*k,54*k)+'"></div>'+im('lever',L(c[0])-lw/2,T(c[1])-lw/2,lw,lw,'cab-v'+i)};
    // ---- the port letters printed by each control: the real ports of this board
    var ic={v:'m7 17 5 5 5-5M12 2v20M7 7l5-5 5 5',h:'m17 7 5 5-5 5M2 12h20M7 7l-5 5 5 5'},tw=function(i){return tagOf(i).length>1?7+6.6*tagOf(i).length:13};
    var tag=function(i,x,y){return '<i class="cab-tg" style="--c:'+cabCol(i)+';'+bx(x,y-6.5*kk,tw(i)*kk,13*kk)+';font-size:'+10.5*kk+'px;line-height:'+13*kk+'px">'+tagOf(i)+'</i>'};
    var tags='',PC=f.p.map(cabCh);if(!pro) f.s.forEach(function(o,i){var w=tw(o.c)*kk,x=L(D.lv[i][0])-w/2;tags+=tag(o.c,Math.max(1,Math.min(A.w-w-1,x)),T(D.ty))});
    if(!pro) PC.forEach(function(gr,n){var x=0,o='',list=[];gr.forEach(function(q){q[0].forEach(function(c){list.push([c,x]);x+=tw(c)+2});if(q[1]){list.push([q[1],x]);x+=14}else x+=3;x+=3});x-=6;
      var c=D.ct[n],y=T(Math.min(c[1],vb-12)),W=(x+10)*kk,x0=land?(n?L(c[0])-W:L(c[0])):L(c[0])-W/2;
      o='<div class="cab-tp" style="'+bx(x0,y-9*kk,W,18*kk)+'"></div>';list.forEach(function(q){var X=x0+(5+q[1])*kk;o+=typeof q[0]==='number'?tag(q[0],X,y):'<svg class="cab-ax" viewBox="0 0 24 24" style="'+bx(X,y-5*kk,10*kk,10*kk)+'"><path d="'+ic[q[0]]+'"/></svg>'});tags+=o});
    // ---- the drawn keys (the real buttons of the bar lie unseen on top)
    var KI={lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path class="cab-ko" d="M7 11V7a5 5 0 0 1 9.9-1"/><path class="cab-kc" d="M7 11V7a5 5 0 0 1 10 0v4"/>',rec:'<circle cx="12" cy="12" r="10"/><circle class="cab-dot" cx="12" cy="12" r="5"/>',more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'};
    var keys='';Object.keys(D.keys).forEach(function(n){var r=D.keys[n];keys+='<div class="cab-key" data-key="'+n+'" style="'+bx(L(r[0]),T(r[1]),r[2]*k,r[3]*k)+'"><svg viewBox="0 0 24 24">'+KI[n]+'</svg></div>'});
    // ---- the machine on the screen, shown while there is no camera picture
    var PN=['base','boom','arm','bucket','upper'],ew=A.ew=D.m[2]*k,eh=A.eh=ew*5.2/8.8,ex=L(D.m[0]),ey=T(D.m[1]),u=ew/8.8,ox=ex+K.pv.o[0]*ew,oy=ey+K.pv.o[1]*eh,tk='';
    for(var i=0;i<48;i++){var an=i*Math.PI/24,r2=i%12===0?3.95:i%4===0?3.75:3.62;tk+='M'+(3.45*Math.cos(an)).toFixed(2)+' '+(3.45*Math.sin(an)).toFixed(2)+'L'+(r2*Math.cos(an)).toFixed(2)+' '+(r2*Math.sin(an)).toFixed(2)}
    var mach='<svg class="cab-flr" width="'+A.w+'" height="'+H+'"><defs><radialGradient id="cabFg" gradientUnits="userSpaceOnUse" cx="'+(ox+.8*u)+'" cy="'+(oy-1.6*u)+'" r="'+5.4*u+'"><stop stop-color="#5d7084" stop-opacity=".6"/><stop offset=".45" stop-color="#2d3946" stop-opacity=".5"/><stop offset="1" stop-color="#0a0f15" stop-opacity="0"/></radialGradient><radialGradient id="cabSd"><stop stop-color="#000" stop-opacity=".9"/><stop offset=".6" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><clipPath id="cabGc"><rect x="'+L(D.gl[0])+'" y="'+T(D.gl[1])+'" width="'+(D.gl[2]-D.gl[0])*k+'" height="'+(D.gl[3]-D.gl[1])*k+'" rx="'+6*k+'"/></clipPath></defs>'+
      '<g clip-path="url(#cabGc)"><rect width="100%" height="100%" fill="url(#cabFg)"/><ellipse cx="'+(ox+.2*u)+'" cy="'+(oy+.02*u)+'" rx="'+3.2*u+'" ry="'+.95*u+'" fill="url(#cabSd)"/><ellipse cx="'+(ox+4.3*u)+'" cy="'+(oy+.35*u)+'" rx="'+1.1*u+'" ry="'+.3*u+'" fill="url(#cabSd)"/><g transform="matrix('+[.88295*u,.11358*u,-.4695*u,.2136*u,ox+.12*u,oy].join(' ')+') scale(.86)"><path class="cab-tck" d="'+tk+'"/><g class="cab-sw"><path class="cab-s1" d="M3.24 0.87A3.35 3.35 0 0 1 -1.2 3.128"/><path class="cab-s2" d="M-1.0 2.45L-2.35 2.72L-1.3 3.8z"/></g><g class="cab-sw"><path class="cab-s1" d="M-2.9 1.67A3.35 3.35 0 0 0 1.68 2.9"/><path class="cab-s2" d="M1.2 2.3L2.55 2.17L1.95 3.5z"/></g></g></g></svg><div class="cab-mach" style="'+bx(ex,ey,ew,eh)+'">'+
      PN.map(function(n){return '<div class="cab-pp" data-pt="'+n+'">'+im('m-'+n,0,0,ew,eh)+im('l-'+n,0,0,ew,eh,'cab-li')+'</div>'}).join('')+'<svg class="cab-trk" viewBox="0 0 8.8 5.2">'+[1,-1].map(function(q){return '<g>'+[0,1,2].map(function(i){var px=q>0?1.1+i*.42:2.6-i*.42;return '<path d="M'+px+' '+(4.66+px*.1286)+'l'+q*.2+' '+(.17+q*.026)+'l'+-q*.2+' '+(.17-q*.026)+'" style="animation-delay:'+i*.12+'s"/>'}).join('')+'</g>'}).join('')+'</svg></div>';
    var mw=Math.min(D.pic[2]-16,253),pc=D.pic,X=pro?prHtml(A,D,PC,k,L,T,bx,im,land):0,cam='<div class="cab-cam" style="'+bx(L(pc[0]-.4),T(pc[1]-.4),(pc[2]+.8)*k,(pc[3]+1.2)*k)+(pro?';clip-path:path(\''+prScr(D,k,pc[0]-.4,pc[1]-.4)+'\')':';border-radius:'+6*k+'px')+'"></div>',
      vals='<div class="cab-vals" style="'+(D.vl?bx(L(D.vl[0]),T(D.vl[1]),D.vl[2]*k,34):bx(L(D.pic[0]+6),T(D.pic[1]+D.pic[3])-38,D.pic[2]*k-12*k,34))+'"></div>';
    box.innerHTML=(pro?im('body-'+(land?'l':'p'),L(0),T(0),D.W*k,D.H*k)+X[0]+cam+X[1]+vals:im('con-'+(land?'l':'p'),L(0),T(0),D.W*k,D.H*k)+mach+cam+'<div class="cab-gls" style="'+bx(L(D.gl[0]),T(D.gl[1]),(D.gl[2]-D.gl[0])*k,(D.gl[3]-D.gl[1])*k)+';border-radius:'+6*k+'px"></div><div class="cab-mt"></div>'+D.gp.map(function(g){return '<div class="cab-smk" style="'+bx(L(g[0]),T(g[1]),g[2]*k,g[3]*k)+';border-radius:'+17*k+'px"></div>'}).join('')+vals+tags+keys)+
      '<div class="cab-chp" style="'+bx(L(D.chip[0]),T(D.chip[1]),D.chip[2]*k,D.chip[3]*k)+';border-radius:'+8*k+'px"><svg viewBox="0 0 24 24">'+X374[0]+'</svg><s></s></div><div class="cab-msg" style="left:'+L(pc[0]+pc[2]/2-mw/2)+'px;top:'+T(pc[1]+(land?48:52))+'px;width:'+mw*k+'px"></div>'+
      (pro?X[2]:lever(0,D.lv[0])+lever(1,D.lv[1])+stick(0,D.stk[0])+stick(1,D.stk[1]))+'<div class="cab-est" style="'+bx(L(D.es[0])-60*k,T(D.es[1])-20*k,120*k,40*k)+';font-size:'+(land?16:18.5)*k+'px"><b>E-STOP</b></div>';
    // ---- build 377: why a control takes no finger: a program holds it, or its hub is left out. The cards say so too. Of a locked board only the
    // lit lock key tells (build 378, Azim: "Buang locked dalam bulatan merah")
    var bdg=function(i,x,y,w,c){return '<div class="cab-bg" data-b="'+i+'" style="'+bx(x-w/2,y-13*kk,w,26*kk)+';font-size:'+13.5*kk+'px"><i class="'+c+'"><svg viewBox="0 0 24 24"></svg><s></s></i></div>'};
    box.insertAdjacentHTML('beforeend',D.stk.map(function(c,i){return bdg('p'+i,L(c[0]),T(c[1]),180*k*Math.min(1,D.q*1.05),'')}).join('')+D.lv.map(function(c,i){return bdg('s'+i,Math.max(17,Math.min(A.w-17,L(c[0]))),T(c[1]),34,'cab-bi')}).join(''));
    // ---- the board's own controls, unseen, in the places of the drawn ones
    g.insertBefore(box,g.firstChild);var W=function(o){return bdW.filter(function(w){return w.it===o})[0]};
    A.lv=f.s.map(function(o,i){var w=W(o);w.el.classList.add('cab-s'+i);return w});
    A.pd=f.p.map(function(q,i){var w=W(q[0]),p;cabFlat(w.el);p=w.el.querySelectorAll('.pad')[q[1]];p.classList.add('cab-p'+i);return BD_PADS.filter(function(z){return z.jp===p})[0]});
    if(f.e){cabFlat(W(f.e).el);W(f.e).el.classList.add('cab-e')}else{A.es=d.createElement('div');A.es.className='bdw v2-es cab-e';A.es.setAttribute('data-k','e');var eb=d.createElement('button');eb.type='button';eb.className='dw-es';eb.setAttribute('aria-label','Emergency stop');eb.addEventListener('click',function(){setEstop(!S.estop)});A.es.appendChild(eb);g.appendChild(A.es)}
    if(f.c) W(f.c).el.remove();
    var tr=A.tr=(D.lh/2+D.la)*k,R=D.R*k,er=D.er*k,st=A.st=d.createElement('style'),sp=A.sp=d.createElement('style');d.head.appendChild(st);d.head.appendChild(sp);
    var ht=land?{lock:'#dbLock',rec:'#dbRec',more:'#dbMore'}:{lock:'#bdLock',rec:'#dRec'};
    A.lay=function(){var Q='html.cab-on:is(.dash,[data-v="drive"]) ',I=function(o){return '{'+o.split(';').filter(Boolean).map(function(x){return x+'!important'}).join(';')+'}'},css='';
      // where the board starts on the page, so everything is counted from the corner of the screen
      st.textContent=Q+'#boardGrid'+I(land?'':'height:'+(H-(A.gy||0))+'px');var b=g.getBoundingClientRect(),X0=b.left+g.clientLeft+(land?0:scrollX),Y0=b.top+g.clientTop+(land?0:scrollY);A.gy=Y0;A.gx=X0;
      var at=function(x,y,w,h){return bx(x-X0,y-Y0,w,h)};
      css+=Q+'#boardGrid'+I(land?'':'height:'+(H-Y0)+'px')+Q+'.cab-x'+I(at(0,0,A.w,H));
      D.stk.forEach(function(c,i){css+=Q+'.cab-p'+i+I(at(L(c[0])-R,T(c[1])-R,2*R,2*R))});
      D.lv.forEach(function(c,i){var ww=Math.max(44,52*k),hh=2*tr+48;var z=D.hz;css+=Q+'.cab-s'+i+' .bdv'+I(z?at(L(c[0])-hh/2,T(c[1])-ww/2,hh,ww):at(L(c[0])-ww/2,T(c[1])-hh/2,ww,hh))+Q+'.cab-s'+i+' .bdv input'+I('width:'+hh+'px;margin-left:'+-hh/2+'px'+(z?';transform:none':''))});
      css+=Q+'.cab-e .dw-es'+I(at(L(D.es[0])-er,T(D.es[1])-er,2*er,2*er));
      Object.keys(D.keys).forEach(function(n){var r=D.keys[n],w=Math.min(Math.max(44,r[2]*k),(D.kw||999)*k),h=Math.max(44,r[3]*k);css+=Q+':is('+ht[n]+',#z#z#z#z)'+I(bx(L(r[0]+r[2]/2)-w/2,Math.max(0,T(r[1]+r[3]/2)-h/2),w,h))});
      st.textContent=css;A.lim=null;A.pil()};
    // the words of the hub panel have their own sheet: when they grow or shrink, nothing under a finger is laid out again (build 385)
    A.pil=function(){var Q='html.cab-on:is(.dash,[data-v="drive"]) ',I=function(o){return '{'+o.split(';').filter(Boolean).map(function(x){return x+'!important'}).join(';')+'}'},css='',p=$('#v2Pill'),pw=(p&&p.offsetWidth)||220,ps=Math.min(.86*Math.max(k,.9),((D.pw?D.pw*k:L(D.chip[0])-L(D.pill[0]))-5)/pw);A.pw=pw;
      css+=Q+':is(#v2Pill,#z#z#z#z)'+I('left:'+L(D.pill[0])+'px;top:'+Math.max(0,pro&&land?Math.min(T(D.pill[1]),A.h-36*ps):T(D.pill[1]))+'px;transform:scale('+ps+');height:'+(land?36:44)+'px');
      css+=Q+':is(#lostBanner,#esBanner)'+I('left:'+L(D.ban[0])+'px;top:'+T(D.ban[1])+'px;width:'+D.ban[2]*k+'px')+'html.cab-on:is(.dash,[data-v="drive"]):not(#z#z):not(.pge-open) #toast'+I('top:'+T(D.pic[1]+(land?104:122))+'px')+Q+'#bdNoHub>.bl-c'+I('top:'+(land?D.note*k:T(D.note))+'px');
      if(css!==sp.textContent) sp.textContent=css};
    A.lay();
    // ---- the picture on the screen
    A.camE=$('.cab-cam',box);A.vals=$('.cab-vals',box);A.msg=$('.cab-msg',box);A.chp=$('.cab-chp',box);
    A.hot=d.createElement('button');A.hot.type='button';A.hot.className='cab-hot';A.hot.setAttribute('aria-label','Picture on the screen');var hw=Math.min(Math.max(44,D.chip[2]*k),(D.kw||999)*k);A.hot.style.cssText=bx(L(D.chip[0]+D.chip[2]/2)-hw/2,Math.max(0,T(D.chip[1]+D.chip[3]/2)-22),hw,44);
    A.hot.addEventListener('click',function(){if(!cabHeld()) cabPick()});box.appendChild(A.hot);
    if(D.prg){var pb=d.createElement('button');pb.type='button';pb.className='cab-hot pr-hot';pb.setAttribute('aria-label','Programs');pb.style.cssText=bx(L(D.prg[0]+D.prg[2]/2)-Math.min(44,(D.kw||999)*k)/2,T(D.prg[1]+D.prg[3]/2)-22,Math.min(44,(D.kw||999)*k),44);pb.addEventListener('click',function(){if(cabHeld()) return;feedback('tap');pgeOpen()});box.appendChild(pb)}
    A.msg.addEventListener('click',function(){cabRetry()});cabDn(A.msg);
    cabCamMk();
    // ---- the needle dials
    A.t=[];A.mt=pro?[prRun(A,D,k,T)]:cabMeters(A,PC,k,L,T);
    var q=function(s){return [].slice.call(box.querySelectorAll(s))};
    A.kn=[0,1].map(function(i){var p=A.pd[i];return {p:p,e:q('.cab-k'+i).map(function(e){return [e,+e.getAttribute('data-f')]}),l:q('.cab-g'+i)[0],c2:q('.cab-g'+i+' circle'),x:0,y:0,tx:0,ty:0,s:null,o:-1}});
    A.vl=[0,1].map(function(i){return {w:A.lv[i],e:q('.cab-v'+i),ln:q('.pr-ln[data-i="'+i+'"]')[0],c:0,k:null}});A.rx=pro?.53*D.Ri*k:.42*104*qk;A.ry=pro?A.rx:.305*104*qk;
    A.bg=['p0','p1','s0','s1'].map(function(n){var i=+n[1],p=n[0]==='p',e=q('[data-b='+n+']')[0];return {e:e,w:p?W(f.p[i][0]):A.lv[i],d:q(p?'img.cab-k'+i+',.cab-g'+i:'img.cab-v'+i),v:$('svg',e),t:$('s',e),k:null}});
    A.ks=Object.keys(D.keys).filter(function(n){return n!=='more'}).map(function(n){return [$('[data-key='+n+']',box),$(ht[n])]});
    A.pt={};PN.forEach(function(n){A.pt[n]=$('[data-pt='+n+']',box)});A.mach=$('.cab-mach',box);A.sg=q('.cab-sw').concat(q('.cab-trk g'));A.ps={b:0,a:0,k:0};A.est=$('.cab-est',box);
    // which channel moves which part of the drawn machine: by its name first, then, for a part that no name fits, by the place it has in the Excavator
    // template. Build 377: the tracks too (they were always the two sliders), and a channel that has a part never gets a second one
    var all=[];f.s.concat().forEach(function(o){all.push(o.c)});PC.forEach(function(gr){gr.forEach(function(z){all=all.concat(z[0])})});
    var pc0=function(n,i){return PC[n][i]?PC[n][i][0][0]:PC[n][0][0][i]},ro={},free=function(c){return c>=0&&!Object.keys(ro).some(function(q){return ro[q]===c})},
      nam=function(c){return String((C.ch[c]&&C.ch[c].name)||'')},by=function(re){var h=all.filter(function(c){return free(c)&&re.test(nam(c))})[0];return h==null?-1:h};
    ro.b=by(/boom/i);ro.a=by(/\barm\b|\bstick\b|dipper/i);ro.k=by(/bucket|scoop|\bgrab/i);ro.s=by(/swing|slew|\bturn/i);
    ro.l=by(/\bleft\b|\bkiri\b/i);ro.r=by(/\bright\b|\bkanan\b/i);if(ro.l<0&&ro.r<0) ro.l=by(/track|trek|drive|travel|wheel/i);
    var two=ro.l>=0||ro.r>=0;[['b',pc0(0,0)],['a',pc0(0,1)],['k',pc0(1,0)],['s',pc0(1,1)],['l',two?-1:f.s[0].c],['r',two?-1:f.s[1].c]].forEach(function(q){if(ro[q[0]]<0&&free(q[1])) ro[q[0]]=q[1]});A.role=ro;
    A.nb=function(){var b=g.getBoundingClientRect(),p=$('#v2Pill');if(Math.abs(b.top+g.clientTop+(land?0:scrollY)-A.gy)>.6||Math.abs(b.left+g.clientLeft-A.gx)>.6){if(!cabHeld()) A.lay()}else if(p&&Math.abs(p.offsetWidth-A.pw)>1) A.pil()};
    A.iv=setInterval(function(){if(CAB!==A) return;if(innerWidth!==A.w||(land&&innerHeight!==A.h)){if(!cabHeld()) syncBoard();return}if(cabSeen()) A.nb()},400);
    if(d.fonts&&d.fonts.status!=='loaded'&&d.fonts.ready) d.fonts.ready.then(function(){if(CAB===A) A.mt.forEach(function(m){m.face()})});
    A.loop=function(){if(CAB!==A) return;if(!cabSeen()){A.tm=setTimeout(A.loop,300);return}cabFrame(A);A.raf=requestAnimationFrame(A.loop)};cabFrame(A);box.classList.remove('cab-off');x3In(A);A.raf=requestAnimationFrame(A.loop)}
  function cabSeen(){return !document.hidden&&bdSeen()}
  // one meter beside each hand sideways, one for all upright. Dark at rest: a channel shows from 4 %, a second one only if it is meant (12 %, or 120 ms),
  // and after it is let go it stays 0.75 s at 0. Build 377: every channel has its place, from left to right as the ports are printed by the controls, and
  // the places change in one cut: a dial that leaves, or stands at 0 when another control starts, makes room at once, so no two ever lie over each other
  function cabMeters(A,PC,k,L,T){var f=A.f,flat=function(n){return PC[n].reduce(function(a,z){return a.concat(z[0])},[])},un=function(l){return l.filter(function(c,i){return l.indexOf(c)===i})};
    var sets=A.mode==='land'?[un([f.s[0].c].concat(flat(0))),un(flat(1).concat([f.s[1].c]))]:[un([f.s[0].c,f.s[1].c].concat(flat(0),flat(1)))],hz={};PC.forEach(function(gr){gr.forEach(function(z){if(z[1]==='h') z[0].forEach(function(c){hz[c]=1})})});f.s.forEach(function(o){delete hz[o.c]});
    var dpx=Math.min(3,window.devicePixelRatio||1),dir=A.K.d;CABDF=[];
    return sets.map(function(ch,n){var m=A.D.mt[n],e=document.createElement('div'),W=m[2],H=m[3],list=[];e.className='cab-wg';e.style.cssText='left:'+L(m[0])+'px;top:'+T(m[1])+'px;width:'+W*k+'px;height:'+H*k+'px';
      e.innerHTML=ch.map(function(c){return '<div class="cab-it"><canvas width="'+Math.round(148*k*dpx)+'" height="'+Math.round(88*k*dpx)+'"></canvas><svg class="cab-vw" width="148" height="98" viewBox="0 0 148 98"></svg><svg class="cab-vn" width="74" height="98" viewBox="0 0 74 98"></svg></div>'}).join('');$('.cab-mt',A.box).appendChild(e);
      var cut='',its=ch.map(function(c,j){return {c:c,e:e.children[j],x:0,y:0,z:0,o:0,D:0,sg:1,at:0,z0:0,on:false,wd:false,k:''}});
      var face=function(){its.forEach(function(o){o.f=[0,1].map(function(big){var s=o.e.children[big?1:2],q=function(z){return s.querySelector(z)};s.innerHTML=cabDial(o.c,!!big);return {n:q('.cab-n'),a:q('.cab-a'),nd:q('.cab-nd'),tk:[].slice.call(s.querySelectorAll('.cab-tk')),s:big?90:135}});o.k='';o.c0=''})};face();CABDF.push(function(){its.forEach(function(o){o.c0='';if(o.on||o.o) show(o)})});
      var slot=function(i,n){var nw=n===1?148:74,cw=W/n,z=Math.min(1,cw/nw*.95,H/98);return [cw*i+(cw-nw*z)/2,(H-98*z)/2,z]};
      var show=function(o){var dk=o.D.toFixed(1)+'/'+o.wd;if(dk!==o.c0){o.c0=dk;cabDiDraw(o.e.firstChild,dir,o.wd?'w':'r',o.D)}
        var g=o.f[o.wd?1:0],v=Math.round(Math.abs(o.D)),key=v+'/'+o.sg+'/'+o.wd;if(o.k===key) return;o.k=key;var an=v/100*g.s*o.sg;
        g.n.textContent=v;g.n.setAttribute('fill',v?'#fff':'#8893a1');g.a.setAttribute('transform','rotate('+(hz[o.c]?(o.sg>0?90:-90):(o.sg>0?0:180))+')');g.a.setAttribute('opacity',v?1:.22);
        g.nd.setAttribute('transform','rotate('+an.toFixed(1)+')');
        // the needle never lies on a small figure: the figure makes room while the needle passes
        g.tk.forEach(function(t){var q=Math.max(0,Math.min(1,(Math.abs(+t.getAttribute('data-a')-an)-(Math.abs(+t.getAttribute('data-a'))===90?13:9))/5)).toFixed(1);if(t._q!==q){t._q=q;t.setAttribute('opacity',q)}})};
      return {face:face,run:function(t,now,still){var busy=false;
        its.forEach(function(o){var v=Math.max(-100,Math.min(100,Math.round(t[o.c]||0))),a=Math.abs(v);if(v) o.sg=v<0?-1:1;if(a>=4){if(!o.at) o.at=now;o.z0=0}else{o.at=0;if(!o.z0) o.z0=now}
          if(!o.on&&o.at&&(!list.length||a>=12||now-o.at>120)){o.on=true;list.push(o);o.nw=1}else if(o.on&&o.z0&&now-o.z0>750&&(list.some(function(x){return x.v})||list.every(function(x){return x.z0&&now-x.z0>750}))){o.on=false;list=list.filter(function(x){return x!==o})}o.v=v;if(o.on||(o.at&&!o.on)) busy=true});
        var now1=list.map(function(o){return o.c}).join();
        if(now1!==cut){cut=now1;if(list.some(function(o){return o.nw})) list=list.filter(function(o){if(o.nw||o.v||!o.z0) return true;o.on=false});list.sort(function(a,b){return its.indexOf(a)-its.indexOf(b)});
          cut=list.map(function(o){return o.c}).join();if(list.length) its.forEach(function(o){if(!o.on) o.o=0});list.forEach(function(o){o.mv=1})}
        its.forEach(function(o){if(!o.on&&o.o<.01){if(o.o||o.vs){o.o=0;o.vs=0;o.e.style.visibility='hidden';o.D=0;o.op=null}return}busy=true;
          if(o.on){var s=slot(list.indexOf(o),list.length),wd=list.length===1;if(wd!==o.wd){o.wd=wd;o.e.classList.toggle('cab-wd',wd)}
            if(o.nw){o.nw=o.mv=0;o.o=0;o.x=s[0]+6*s[2];o.y=s[1]+6*s[2];o.z=s[2]*.88;o.D=0;o.vs=1;o.e.style.visibility='visible'}var q=still?1:.42;o.x+=(s[0]-o.x)*q;o.y+=(s[1]-o.y)*q;o.z+=(s[2]-o.z)*q;if(o.mv){o.mv=0;o.x=s[0];o.y=s[1];o.z=s[2]}}
          o.o+=((o.on?1:0)-o.o)*(still?1:o.on?.51:.3);o.D+=(o.v-o.D)*(still?1:.64);if(Math.abs(o.v-o.D)<.5) o.D=o.v;
          var p='translate('+(o.x*k).toFixed(1)+'px,'+(o.y*k).toFixed(1)+'px) scale('+(o.z*k).toFixed(3)+')';if(p!==o.p){o.p=p;o.e.style.transform=p}var op=o.o>.99?1:+o.o.toFixed(2);if(op!==o.op){o.op=op;o.e.style.opacity=op}show(o)});return busy}}})}
  // ---- one frame. Everything is read from the board's own controls, and only what changed is written
  function cabTf(e,s){if(e._tf!==s){e._tf=s;e.style.transform=s}}
  function cabCls(e,c,on){on=!!on;if(e['_'+c]!==on){e['_'+c]=on;e.classList.toggle(c,on)}}
  var CABWHY={own:pgeI('puzzle').replace(/^<svg[^>]*>|<\/svg>$/g,''),off:'<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>'};
  function cabWhy(w){var c=w.el.classList,t;if(c.contains('b7-own')) return ['own','Program'];if(!c.contains('b7-off')) return ['',''];t=w.el.querySelector('.b7-tag');return ['off',t?t.textContent:'Hub off']}
  function cabFrame(A){var t=rt.t,now=performance.now(),still=cabStill();
    A.bg.forEach(function(q){var y=cabWhy(q.w),k=y.join();if(q.k===k) return;q.k=k;q.y=y[0];q.e.className='cab-bg'+(y[0]?' on '+y[0]:'');q.v.innerHTML=CABWHY[y[0]]||'';q.t.textContent=y[1];q.e.firstChild.setAttribute('title',y[1]);q.d.forEach(function(e){e.classList.toggle('cab-dm',!!y[0])})});
    if(!A.lim) A.lim=A.kn.map(function(q){return q.p&&q.p.jp.offsetWidth?Math.max(8,(q.p.jp.offsetWidth-q.p.kn.offsetWidth*.6)/2-7):0});if(A.lim.some(function(v){return !v})) A.lim=null;
    A.kn.forEach(function(q,i){var s=q.p?q.p.kn.style.transform:'';if(s!==q.s&&A.lim){q.s=s;var m=/translate\(\s*(-?[\d.e-]+)(?:px)?(?:\s*,\s*(-?[\d.e-]+)(?:px)?)?/.exec(s||''),X=m?+m[1]:0,Y=m?+(m[2]||0):0,h=Math.hypot(X,Y),l=A.lim[i];if(h>l){X*=l/h;Y*=l/h}q.tx=X/l||0;q.ty=Y/l||0}
      var held=q.p&&q.p.busy(),e=still||held?1:.4;q.x+=(q.tx-q.x)*e;q.y+=(q.ty-q.y)*e;if(Math.abs(q.tx-q.x)+Math.abs(q.ty-q.y)<.004){q.x=q.tx;q.y=q.ty}
      var key=q.x.toFixed(3)+','+q.y.toFixed(3)+(A.K.pro&&S.estop?'s':'');if(key===q.k) return;q.k=key;var tl='';if(A.K.pro){var pl=Math.min(1,Math.hypot(q.x,q.y)),pa=(Math.atan2(q.y,q.x)*180/Math.PI).toFixed(1);if(pl>.01) tl=' rotate('+pa+'deg) scaleX('+Math.sqrt(1-.2116*pl*pl).toFixed(3)+') rotate('+-pa+'deg)';if(!prBall(A,i,q.x,q.y)) q.k=null}
      q.e.forEach(function(z){cabTf(z[0],'translate('+(q.x*z[1]*A.rx).toFixed(2)+'px,'+(q.y*z[1]*A.ry).toFixed(2)+'px)'+tl)});
      if(A.K.pro){prGlow(A,i,q.x,q.y);return}
      var m2=Math.min(1,Math.hypot(q.x,q.y)),an=Math.atan2(q.y,q.x)*180/Math.PI,CI=2*Math.PI*92,len=CI*(.07+.15*m2),on=m2>.04?1:0;if(on!==q.o){q.o=on;q.l.style.opacity=on}
      // the light turns as one picture; it is drawn again only when it gets longer or shorter
      if(on){len=CI*Math.round(len/CI*50)/50;cabTf(q.l,'rotate('+(an-len/CI*180).toFixed(1)+'deg)');if(len!==q.len){q.len=len;q.c2.forEach(function(c){c.setAttribute('stroke-dasharray',len.toFixed(1)+' '+CI.toFixed(1))})}}});
    A.vl.forEach(function(q){var r=q.w.rng,v=r?+r.value/100:0,e=still||q.w.drag?1:.5;q.c+=(v-q.c)*e;if(Math.abs(v-q.c)<.004) q.c=v;if(q.ln) cabTf(q.ln,'scaleX('+(S.estop?0:q.c).toFixed(3)+')');
      // the grip is one rigid piece that only slides; its shadow lies lower, and comes nearer while a finger presses it down
      var dn=q.w.drag?1:0;q.d=q.d===undefined||still?dn:q.d+(dn-q.d)*.3;if(Math.abs(dn-q.d)<.01) q.d=dn;
      q.e.forEach(function(x){var s=x.classList.contains('pr-fs')?(5.4-2.8*q.d-(A.D.hz?0:1.6*q.c))*A.k*(A.D.hz||1):0,z=q.c*A.tr;cabTf(x,A.D.hz?'translate('+z.toFixed(1)+'px,'+s.toFixed(1)+'px)':'translateY('+(-z+s).toFixed(1)+'px)')})});
    // the meters are drawn 30 times a second: the eye sees no difference and the phone does half the work
    if(still||(A.odd=!A.odd)) A.mt.forEach(function(m){m.run(t,now,still)});
    A.ks.forEach(function(q){if(q[0]&&q[1]) cabCls(q[0],'on',q[1].getAttribute('aria-pressed')==='true')});
    if(A.eo!==!!S.estop){A.eo=!!S.estop;A.est.classList.toggle('on',A.eo);A.est.firstChild.textContent=A.eo?'RELEASE':'E-STOP'}cabCamStep(A,now);
    if(A.live) return;if(A.x3){x3Frame(A,now);return}if(A.K.pro) return;var ro=A.role,v=function(c){return c>=0?t[c]||0:0},P=A.ps,go=function(n,w){P[n]+=(w-P[n])*(still?1:.16);if(Math.abs(w-P[n])<.02) P[n]=w;return P[n]};
    var b=go('b',v(ro.b)*.10),a=go('a',v(ro.a)*.16),kk=go('k',v(ro.k)*.08),key=[b.toFixed(2),a.toFixed(2),kk.toFixed(2)].join();
    if(key!==A.pk){A.pk=key;var bo=cabAf(A,'boom',b),ma=bo.multiply(cabAf(A,'arm',a));cabTf(A.pt.boom,bo.toString());cabTf(A.pt.arm,ma.toString());cabTf(A.pt.bucket,ma.multiply(cabAf(A,'bucket',kk)).toString())}
    // the arrows on the tracks: the way the machine goes. Turning on the spot it goes neither way, and only the tracks light up
    var L=v(ro.l),Rr=v(ro.r),go2=L+Rr,w={base:L||Rr,upper:v(ro.s),boom:v(ro.b),arm:v(ro.a),bucket:v(ro.k)},any=false;Object.keys(w).forEach(function(n){if(w[n]) any=true;cabCls(A.pt[n],'on',w[n])});cabCls(A.mach,'wk',any);
    cabCls(A.sg[0],'on',w.upper>0);cabCls(A.sg[1],'on',w.upper<0);cabCls(A.sg[2],'on',go2>0);cabCls(A.sg[3],'on',go2<0)}
  // a part turns in the slanted plane that the machine is drawn in
  function cabAf(A,n,deg){var pv=A.K.pv[n],a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),m=[.88295,0,.11358,-.9703],det=m[0]*m[3],i=[m[3]/det,0,-m[2]/det,m[0]/det],mul=function(p,q){return [p[0]*q[0]+p[1]*q[2],p[0]*q[1]+p[1]*q[3],p[2]*q[0]+p[3]*q[2],p[2]*q[1]+p[3]*q[3]]};
    var z=mul(mul(m,[c,-s,s,c]),i),X=pv[0]*A.ew,Y=pv[1]*A.eh;return new DOMMatrix([z[0],z[2],z[1],z[3],X-z[0]*X-z[1]*Y,Y-z[2]*X-z[3]*Y])}

  // ---- the camera picture: the Camera widget's own code, with its settings if the board has one, else the look's own (C.cabu = address) ----
  function cabPic(){var c=CAB&&CAB.f.c;return C.cabp||(c?(c.src==='wifi'?'wifi':'phone'):'off')}
  function cabCamMk(){var A=CAB;if(!A) return;var old=A.cam,p=cabPic(),c=A.f.c||{};A.cam=null;A.lost=0;A.was=0;A.pg=null;A.cs='';
    if(old){if(old.__wStop) old.__wStop();else camStop();old.remove()}
    A.src=p;if(p==='off') return;var el=document.createElement('div');el.className='bdw camw cab-cw';A.camE.appendChild(el);
    camBuild(el,{k:'cam',w:1,c:-1,d:-1,hu:2,np:1,nr:1,ct:c.ct,fr:c.fr,q:c.q,src:p==='wifi'?'wifi':undefined,url:A.f.c?c.url:C.cabu||''});A.cam=el;A.cm=$('.cam-msg',el);A.cv=$('.camv',el)}
  // dn while a finger is on it
  function cabDn(e){['pointerdown','pointerup','pointercancel','pointerleave'].forEach(function(n,i){e.addEventListener(n,function(){e.classList.toggle('dn',!i)})})}
  function cabRetry(){var A=CAB;if(!A||!A.cam||!(A.lost||A.slow||A.cam.__camErr)) return;feedback('tap');if(A.slow) CAM.starting=null;CAM.no=0;A.slow=false;A.wt=0;A.lost=0;A.pg=null;A.cam.__wOn=0;A.cam.__camErr=0;A.cam.__camStart()}
  function cabLose(A){A.lost=1;if(A.src==='wifi'){A.cam.__wStop();A.cam.__camErr=1;A.cm.hidden=false}}
  // the old phone's picture is one long stream: when the phone goes away the last picture just stays. So its address is asked every 2 s while the picture runs.
  // Only a phone that did answer once can be called lost, since some cameras serve one visitor at a time
  function cabPing(A,now){var P=A.pg||(A.pg={at:now+800,ok:0,no:0,b:0});if(P.b||now<P.at) return;var u=/^https?:\/\/[^\/]+/.exec(A.cv.src||A.pu||'');if(!u||!window.fetch) return;P.b=1;
    var ac=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ac) ac.abort()},2500),fin=function(ok){clearTimeout(tm);P.b=0;P.at=performance.now()+2000;if(CAB!==A||A.pg!==P) return;
      if(A.lost){if(ok){A.pg=null;A.lost=0;A.cam.__wOn=0;A.cam.__camErr=0;A.cam.__camStart()}return}
      if(ok){P.ok=1;P.no=0}else if(P.ok&&++P.no>=2) cabLose(A)};
    try{fetch(A.pu=u[0]+'/',{mode:'no-cors',cache:'no-store',signal:ac?ac.signal:undefined}).then(function(r){try{if(r.body) r.body.cancel()}catch(_){}fin(true)},function(){fin(false)})}catch(_){fin(false)}}
  function cabCamStep(A,now){if(now-(A.ct||0)<120) return;A.ct=now;var s='off',tx='';
    if(A.cam){var wifi=A.src==='wifi',e=A.cam.__camErr,live=!e&&!A.lost&&A.cm.hidden&&(wifi?!!A.cam.__wOn&&A.cv.naturalWidth>0:!!CAM.st&&A.cv.readyState>=2);
      if(live){A.was=1;if(wifi) cabPing(A,now);else if(CAM.track&&(CAM.track.readyState==='ended'||(CAM.track.muted&&(A.mu=A.mu||now)&&now-A.mu>2000))) cabLose(A);else if(!CAM.track||!CAM.track.muted) A.mu=0}
      if(A.lost&&wifi&&A.pg) cabPing(A,now); // it comes back by itself when the old phone answers again
      if(A.lost&&!wifi&&CAM.track&&CAM.track.readyState==='live'&&!CAM.track.muted) A.lost=0;
      s=A.lost||e?'lost':live?'live':'wait';
      // build 379: no endless wait. After 15 s without a picture or a reason it says so, and a tap starts it afresh; a picture that still comes is shown
      if(s!=='wait') A.wt=0;else if(!A.wt) A.wt=now;var slow=s==='wait'&&now-A.wt>15000;if(slow) s='lost';A.slow=slow;tx=slow?'The camera did not start. Tap to try again.':s==='live'?'':s==='lost'&&A.was?'Camera picture lost. The controls still work. Tap to try again.':!wifi&&s==='wait'?'Starting the camera\u2026':A.cm.textContent}
    var k=s+'|'+tx;if(k===A.cs) return;A.cs=k;A.live=s==='live';['live','wait','lost'].forEach(function(n){A.box.classList.toggle('cab-'+n,s===n)});A.msg.textContent=tx;
    $('s',A.chp).textContent=s==='wait'?'Wait':s==='lost'?'No picture':A.src==='wifi'?'WiFi':A.src==='phone'?'This phone':'3D';if(s==='lost'&&A.was) feedback('warn')}
  function cabSheet(cls,r,D,k){var e=document.createElement('div');e.className='cab-mnu '+cls;e.setAttribute('role','dialog');document.body.appendChild(e);return e}
  function cabPlace(e,x,y,w){e.style.left=Math.max(6,Math.min(innerWidth-w-6,x))+'px';e.style.width=w+'px';e.style.maxHeight=innerHeight-y-8+'px';e.style.top=y+'px'}
  // which picture: the drawn machine, this phone's camera, or an old phone over WiFi
  function cabPick(){var A=CAB;if(!A) return;if(A.pick){A.pick.remove();A.pick=null;return}if(A.mnu){A.mnu.remove();A.mnu=null}feedback('tap');
    var e=A.pick=cabSheet('cab-pk'),D=A.D,w=Math.max(238*A.k,236),x=(D.pic[0]+D.pic[2]/2)*A.k+(A.w-D.W*A.k)/2-w/2;e.setAttribute('aria-label','Picture on the screen');
    var draw=function(){e.innerHTML='<h4>Picture</h4>';var p=cabPic();[['off','3D excavator',''],['phone','This phone',(A.f.c&&A.f.c.fr)?'Front camera':'Rear camera'],['wifi','Old phone over WiFi','']].forEach(function(q){var b=document.createElement('button');b.type='button';b.className=q[0]===p?'on':'';b.setAttribute('aria-pressed',String(q[0]===p));b.innerHTML='<i></i><span><b></b><small></small></span>';$('b',b).textContent=q[1];$('small',b).textContent=q[2];$('small',b).hidden=!q[2];
        b.addEventListener('click',function(){if(cabPic()===q[0]) return;feedback('tap');CAM.no=0;C.cabp=q[0];if(A.f.c&&q[0]!=='off'){if(q[0]==='wifi') A.f.c.src='wifi';else delete A.f.c.src}save();cabCamMk();draw()});e.appendChild(b)});
      if(p==='wifi'){var u=camUrlEd(function(){return A.f.c?A.f.c.url:C.cabu},function(v){v=String(v||'').trim().slice(0,200);if(A.f.c){if(v) A.f.c.url=v;else delete A.f.c.url}else C.cabu=v;save();clearTimeout(A.ut);A.ut=setTimeout(function(){if(CAB===A) cabCamMk()},900)});e.appendChild(u)}
      var o=document.createElement('button');o.type='button';o.className='cab-ok';o.textContent='Done';o.addEventListener('click',function(){cabPick()});e.appendChild(o)};
    draw();cabPlace(e,x,Math.max(6,D.pic[1]*A.k),w)}
  // the three dots sideways: the same buttons as in the bar of the cards, as rows
  function cabMenu(){var A=CAB;if(!A) return;if(A.mnu){A.mnu.remove();A.mnu=null;return}if(A.pick) cabPick();feedback('tap');var e=A.mnu=cabSheet('cab-mm'),D=A.D,w=238*A.k,end=function(){if(A.mnu){A.mnu.remove();A.mnu=null}};e.setAttribute('aria-label','More');
    var row=function(id,tx,cls,i2){var b0=$(id);if(!b0||(b0.hidden&&id!=='#dbExit')) return;var b=document.createElement('button');b.type='button';b.className=cls||'';b.innerHTML=(i2?'<svg viewBox="0 0 24 24">'+i2+'</svg>':(b0.querySelector('svg')||{outerHTML:''}).outerHTML)+'<span></span>';$('span',b).textContent=tx;b.disabled=b0.disabled;b.addEventListener('click',function(){end();b0.click()});e.appendChild(b)};
    row('#dbExit','Exit full screen','cab-ok','<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>');
    var m0=$('#dbModel');if(m0&&!m0.hidden){var s=document.createElement('select');s.setAttribute('aria-label','Model');s.innerHTML=m0.innerHTML;s.value=m0.value;s.disabled=m0.disabled;s.addEventListener('change',function(){end();m0.value=s.value;m0.dispatchEvent(new Event('change',{bubbles:true}))});e.appendChild(s)}
    row('#dbEdit','Edit board');row('#dbBlocks','Programs');row('#dbReset','Reset layout');row('#dbMic','Voice command');cabPlace(e,(D.keys.more[0]+D.keys.more[2]/2)*A.k+(A.w-D.W*A.k)/2-w/2-60*A.k,8,w)}
  document.addEventListener('click',function(e){if(!CAB) return;var t=e.target,more=t.closest&&t.closest('#dbMore');if(more){e.stopImmediatePropagation();e.preventDefault();if(!cabHeld()) cabMenu();return}
    if(t.closest&&t.closest('#dbLock,#bdLock')&&cabHeld()){e.stopImmediatePropagation();e.preventDefault()}},true);
  document.addEventListener('pointerdown',function(e){if(!CAB) return;var t=e.target;if(t.closest&&t.closest('.cab-mnu,#dbMore,.cab-hot')) return;if(CAB.mnu){CAB.mnu.remove();CAB.mnu=null}if(CAB.pick) cabPick()},true);

  // a finger on a locked control: one buzz, and no words (build 378)
  document.addEventListener('pointerdown',function(e){var A=CAB;if(!A||!store.prefs.bdlock||!cabSeen()||e.target.closest&&e.target.closest('button,select,input,.cab-mnu,.pk-ov,[role=dialog]')) return;
    var hit=A.pd.map(function(p){return p&&p.jp}).concat(A.lv.map(function(w){return $('.bdv',w.el)})).some(function(x){if(!x) return false;var r=x.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom});
    if(hit&&performance.now()-(A.lt||-9999)>2500){A.lt=performance.now();feedback('warn')}});

  // ---- the choice: Model settings > Board look. Cards stay as they are until the person picks another look ----
  function cabSetPaint(){var s=$('#lookSeg');if(!s) return;var v=cabId();[].forEach.call(s.querySelectorAll('button'),function(b){var on=(b.getAttribute('data-cab')||'')===v;if(b.getAttribute('aria-pressed')!==String(on)) b.setAttribute('aria-pressed',String(on))});
    var n=$('#lookNote'),t=!v?'':cabFit()?'Drive shows '+CABS[v].nm+'. Edit board shows the cards.':'This board shows its cards: '+CABS[v].nm+' needs two upright sliders and two joysticks, and nothing else but E-Stop and Camera.';if(n&&n.textContent!==t) n.textContent=t;if(n&&n.hidden!==!t) n.hidden=!t}
  // build 390 ("cantikkan popup window"): a board without the right controls. Until 389 this was a narrow message with its button outside it, gone after 9 s. Now a window with a picture of the look; it waits for the answer
  function cabAsk(v){var K=CABS[v],nm=K.nm,ov=nwEl('div','pk-ov ck-ov'),close=function(){ov.remove()};feedback('tap');
    ov.innerHTML='<div class="pk-sh ck-sh" role="dialog" aria-modal="true" aria-labelledby="ckT"><div class="ck-im"><img src="'+K.d+'look.webp" alt=""></div><h3 id="ckT">'+nm+' needs the Excavator controls</h3><ul><li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h7M16 8h5M3 16h3M12 16h9"/><rect x="10" y="5" width="6" height="6" rx="2"/><rect x="6" y="13" width="6" height="6" rx="2"/></svg>Two sliders</li><li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.6"/></svg>Two joysticks</li></ul><p>They take the place of the controls on Drive. Back in Edit board brings your old board back.</p></div>';
    var sh=ov.firstChild,b=nwEl('div','ck-b'),bt=function(c,t,f){var e=nwEl('button',c);e.type='button';e.textContent=t;e.addEventListener('click',f);b.appendChild(e)};
    bt('ck-no','Not now',function(){feedback('tap');close()});bt('ck-go','Use Excavator',function(){close();feedback('ok');dtplApply(DTPL.exc,'Excavator');C.cab=v;save();syncBoard();toast('Excavator controls and '+nm+' are on Drive.',3500)});
    sh.appendChild(b);ov.addEventListener('click',function(e){if(e.target===ov) close()});document.body.appendChild(ov);winX(sh,close);winOpen(ov,close)}
  function cabSet(v){if(v===cabId()) return;if(v&&!cabFit()){cabAsk(v);return}
    if(X3S.off==='slow') delete X3S.off; // the other machine gets its own try
    if(v) C.cab=v;else delete C.cab;save();syncBoard();feedback('ok')}
  (function(){var s=$('#lookSeg');if(s) s.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(b) cabSet(b.getAttribute('data-cab')||'')})})();

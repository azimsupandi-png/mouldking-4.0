  /* ---------- build 360 (Azim: "Buat semua"): what a running program shows and does outside its blocks ----------
     a message (say), its values on Drive, the light of the LEGO hubs, and measuring how far the model drives */
  var SAY={x:'',at:0,o:null,t:0},PV={k:'',at:0};
  // each tick of a running program; T its own time
  function p360Tick(p,T){var R=p.pg,s=R.say&&T<R.say.t1?R.say:null,n=performance.now();
    if(!p.s360){p.s360=1;sayOff();p.led=null}
    if(s){if(SAY.o!==s){SAY.o=s;SAY.at=n;sayOn(s.x)}else if(n-SAY.t>200) sayPut()}else if(SAY.o) sayOff();
    if(R.led!==p.led){p.led=R.led;ledSet(R.led)}
    if(n-PV.at>120){PV.at=n;pvPaint(R)}}
  // a program is over: its message goes at once, but after a run to the end the last one stays until it was there for 2 seconds
  function p360End(p,ok){var R=p.pg,s=R.say;
    if(ok&&s&&s.t1===Infinity){if(SAY.o!==s){SAY.at=performance.now();sayOn(s.x)}SAY.o=null;clearTimeout(SAY.tm);SAY.tm=setTimeout(sayOff,Math.max(0,2000-(performance.now()-SAY.at)))}else sayOff();
    if(p.led!=null||R.led!=null) ledSet(null);pvOff()}
  // colours of the hub's light by LEGO's own numbers; null = each hub's own colour again
  function ledSet(o){if(!NB||!NB.hubLight) return;activeSlots().forEach(function(s){if(!isLego(s)) return;var h=hallIdx(s*PER);if(h>=0) try{NB.hubLight(h,o==null?-1:[6,9,3,7,0][o])}catch(_){}})}

  // ---- the message ----
  function sayOff(){clearTimeout(SAY.tm);SAY.o=null;var e=$('#pgSay');if(e) e.remove()}
  function sayOn(x){clearTimeout(SAY.tm);var e=$('#pgSay');if(!e){e=document.createElement('div');e.id='pgSay';e.setAttribute('role','status');e.innerHTML=pgeI('say')+'<span></span>';document.body.appendChild(e)}$('span',e).textContent=x;sayPut()}
  function rcOf(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight?r:null}
  // at the top of the board (or under the bar of the editor); lower or narrower when E-Stop, Stop, Pause or the bar of a question is there
  function sayPut(){var e=$('#pgSay');if(!e) return;SAY.t=performance.now();var W=innerWidth,H=innerHeight,hd=$('.pge-top')||$('header'),hr=hd&&rcOf(hd),top=(hr&&hr.height<H*.5?hr.bottom:0)+8,y0=top;
    if(!PGE.el){var ws=[].map.call(document.querySelectorAll('.bdw'),rcOf).filter(Boolean);if(ws.length) y0=Math.max(top,Math.min.apply(0,ws.map(function(r){return r.top}))-6)}
    var no=[];[].forEach.call(document.querySelectorAll('.dw-es,#estop,#esBanner:not([hidden]),#pgBar,.pgt.on .pgt-pa,.pgt.on .pgt-k,.qa-t.on,.pge-run,.pge-pa,#bdLock svg,#dbLock svg,.pk-ov .cm-g'),function(x){var r=rcOf(x);if(r) no.push(r)});
    var full=Math.min(W-28,520),opt=[full,Math.min(full,Math.round(W*.6)),Math.min(full,Math.round(W*.46))].filter(function(w,i,l){return w>=130&&l.indexOf(w)===i});
    e.style.visibility='';
    for(var i=0;i<opt.length;i++){var w=opt[i];e.style.width=w+'px';var h=e.offsetHeight,xs=[(W-w)/2,14,W-14-w];
      for(var y=y0;y+h<=H-12;y+=8) for(var k=0;k<(w===W-28?1:3);k++){var x=xs[k];
        if(!no.some(function(r){return x<r.right+4&&x+w>r.left-4&&y<r.bottom+4&&y+h>r.top-4})){e.style.left=Math.round(x)+'px';e.style.top=Math.round(y)+'px';return}}}
    e.style.visibility='hidden'}

  // ---- the values: beside the title of the board, never over the padlock or another button; sideways in the free part of the top bar ----
  // build 363: upright the board has no title any more, so the values get a row of their own above the widgets while a program that has values runs.
  // The row comes and goes only while no finger is on the screen: a control under a finger must not move, or its value would jump.
  var PVF=new Set(),PVW=0;
  function pvRow(on){PVW=on?1:0;if(PVF.size) return;var h=$('#boardCard>.wr-head');if(h&&h.classList.contains('pv-row')!==!!on) h.classList.toggle('pv-row',!!on)}
  (function(){var up=function(e){PVF.delete(e.pointerId);if(!PVF.size&&!PVW) setTimeout(function(){if(!PVW) pvRow(0)},0)};
    addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse') PVF.add(e.pointerId)},true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
    addEventListener('touchend',function(e){if(!e.touches.length&&PVF.size){PVF.clear();if(!PVW) pvRow(0)}},{capture:true,passive:true});
    addEventListener('blur',function(){PVF.clear();if(!PVW) pvRow(0)})})();
  function pvGone(){PV.k='';var e=$('#pgVals');if(e){if(e.parentNode) e.parentNode.classList.remove('pv-on');e.remove()}}
  function pvOff(){pvGone();pvRow(0)}
  function pvHtml(R){var cut=function(t,n){return t.length>n?t.slice(0,n-1)+'\u2026':t},o=[];if(!R.vn) return o;
    R.vn.v.forEach(function(n){if(!R.hid['v'+n]&&!vsOnBoard(R,n)) o.push('<span><i>'+tkEsc(cut(n,12))+'</i>'+tkEsc(cut(qTx(qVar(R,n)),12))+'</span>')});
    R.vn.l.forEach(function(n){if(R.hid['l'+n]) return;var l=R.li[n]||[];o.push('<span class="l"><i>'+tkEsc(cut(n,12))+' ('+l.length+')</i>'+tkEsc(cut(l.slice(0,8).map(qTx).join(', '),18))+'</span>')});return o}
  function pvPaint(R){var l=PGE.el?[]:pvHtml(R),bar=$('#dashBar'),land=bar&&rcOf(bar),cb=CAB&&!PGE.el&&cabSeen()?CAB.vals:null,box=cb||(land?bar:$('#boardCard>.wr-head'));
    if(l.length) R.pvS=1;pvRow(!land&&!cb&&!PGE.el&&R.pvS);
    if(!l.length||!box||!rcOf(box)){pvGone();return}
    var br=box.getBoundingClientRect(),bs=[].map.call(box.querySelectorAll('button,select,input'),rcOf).filter(Boolean).sort(function(a,b){return a.left-b.left}),lo=0,hi=0;
    if(box===bar){var at=br.left;bs.concat([{left:br.right,right:br.right}]).forEach(function(r){if(r.left-at>hi-lo){lo=at;hi=r.left}at=Math.max(at,r.right)});lo+=10;hi-=10}
    else{lo=br.left;hi=(bs.length?bs[0].left:br.right)-6}
    if(hi-lo<70){pvGone();return}
    var k=l.join('')+'|'+Math.round(lo-br.left)+'|'+Math.round(hi-lo),e=$('#pgVals');if(e&&e.parentNode===box&&k===PV.k) return;
    if(e&&e.parentNode!==box) pvGone();e=$('#pgVals');if(!e){e=document.createElement('div');e.id='pgVals';e.setAttribute('aria-hidden','true');box.appendChild(e);box.classList.add('pv-on')}PV.k=k;
    if(getComputedStyle(box).position==='static') box.style.position='relative';
    e.style.left=Math.round(lo-br.left)+'px';e.style.width=Math.round(hi-lo)+'px';e.style.top=Math.round((br.height-34)/2)+'px';
    // when it is tight a list shows only how long it is; then as many as fit whole, and the last one says how many more there are
    e.innerHTML=l.join('');if(e.scrollWidth<=e.clientWidth+1) return;l=l.map(function(x){return x.indexOf('<span class="l">')===0?x.replace(/<\/i>.*$/,"</i></span>"):x});
    for(var n=l.length;n>=0;n--){e.innerHTML=l.slice(0,n).join('')+(n<l.length?'<span class="m">+'+(l.length-n)+'</span>':'');if(e.scrollWidth<=e.clientWidth+1) return}}

  // ---- measuring the model: it drives 2 seconds, you type how far it went; the same for a turn ----
  var CMS=2;
  function cmOpen(why){var J=pgDrives(),c0=C.cmr,V={j:c0&&J.filter(function(j){return JSON.stringify(j)===JSON.stringify(c0.j)})[0]||J[0],p:c0?c0.p:60,cm:0,dg:0},same=c0&&!cmWhy(c0.cm?'cm':'deg')&&JSON.stringify(V.j)===JSON.stringify(c0.j);
    if(same){V.cm=c0.cm*CMS;V.dg=c0.dg*CMS}
    var s=qSheet('Measure your model','qsd'),run=null,tm=0;s.sh.classList.add('cm-s');
    s.in.innerHTML='<p class="cm-p"></p><label class="qs-l">Motors</label><button type="button" class="cm-g cm-j"></button><label class="qs-l">Power</label><div class="pgn-c cm-pw"></div>'+
      [['cm','1. Drive','Drive '+CMS+' s','How many centimetres did it go?','cm'],['dg','2. Turn','Turn right '+CMS+' s','How many degrees did it turn? All the way round is 360.','\u00b0']].map(function(q){return '<p class="cm-h">'+q[1]+'</p><button type="button" class="cm-g" data-r="'+q[0]+'" data-t="'+q[2]+'"></button><p class="cm-p">'+q[3]+'</p><div class="cm-r"><input class="pgn-t" data-v="'+q[0]+'" type="text" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="'+q[3]+'"><span>'+q[4]+'</span></div>'}).join('');
    var P=$('.cm-p',s.in),jb=$('.cm-j',s.in),I={cm:$('[data-v=cm]',s.in),dg:$('[data-v=dg]',s.in)},n1=function(x){return x?String(Math.round(x*10)/10):''};
    P.textContent=(why?why+' ':'')+'Put a mark on the floor, leave room, and keep the drive mode you play with.';I.cm.value=n1(V.cm);I.dg.value=n1(V.dg);
    var stop=function(){if(run&&S.play&&S.play.pg===run.R) stopPlay(true,['you','you stopped it']);run=null},
      clear=function(){V.cm=V.dg=0;I.cm.value=I.dg.value=''},
      paint=function(){jb.textContent=pgDriveTx(V.j)+(V.j.some(function(e){return e[5]})?' \u00b7 Car':' \u00b7 Tank')+(J.length>1?' \u00b7 tap to change':'');jb.disabled=J.length<2||!!run;
        $('.cm-pw',s.in).innerHTML=[30,45,60,80].concat([30,45,60,80].indexOf(V.p)<0?[V.p]:[]).map(function(p){return '<button type="button" data-p="'+p+'" aria-pressed="'+(p===V.p)+'"'+(run?' disabled':'')+'>'+p+'%</button>'}).join('');
        [].forEach.call(s.in.querySelectorAll('[data-r]'),function(b){var on=!!run&&run.k===b.getAttribute('data-r');b.classList.toggle('go',on);b.disabled=!!run&&!on;b.innerHTML=pgeI(on?'square':'play')+(on?'Stop':b.getAttribute('data-t'))});var kb=$('.pgn-ok',s.sh);kb.textContent=run?'Stop':'Save';kb.classList.toggle('cm-x',!!run)},
      watch=function(){if(!s.ov.isConnected){clearInterval(tm);stop();return}if(!run) return;if(S.play&&S.play.pg===run.R) return;var ok=run.R.done,k=run.k;run=null;paint();if(ok) I[k].focus();else s.err('It stopped before the '+CMS+' seconds were over. Run it again.')};
    tm=setInterval(watch,60);
    s.in.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||b.disabled) return;s.err('');
      if(b.hasAttribute('data-p')){V.p=+b.getAttribute('data-p');clear();feedback('tick');paint();return}
      if(b===jb){V.j=J[(J.indexOf(V.j)+1)%J.length];clear();feedback('tick');paint();return}
      var k=b.getAttribute('data-r');if(!k) return;noteInput();if(run){stop();paint();feedback('ok');return}
      if(!S.connected){s.err('Connect the hub first.');return}if(S.estop){s.err('Release E-Stop first.');return}if(S.play||S.rec){s.err('Something else is playing.');return}
      if(V.s&&V.s!==cmSig(V.j,V.p)) clear();V.s=cmSig(V.j,V.p);I[k].value='';
      runSeq(PGE.q.id,{pg:cleanPg({v:1,s:[{x:0,y:0,h:1,s:[{t:'drive',j:V.j,m:k==='cm'?0:3,p:V.p,d:CMS}]}]}),ids:[],t:'measuring'});
      if(S.play&&S.play.pg){run={k:k,R:S.play.pg};feedback('tap')}else s.err('It could not start.');paint()});
    s.show(function(){if(run){noteInput();stop();paint();feedback('ok');return}var g=function(k,hi){var t=String(I[k].value).trim();if(!t) return 0;var v=parseFloat(t.replace(',','.'));return v>0&&v<=hi?v:-1},a=g('cm',2000),d=g('dg',3600);
      if(a<0||d<0){s.err(a<0?'Type the centimetres as a number above 0.':'Type the degrees as a number above 0.');return}if(!a&&!d){s.err('Run it and type at least one of the two.');return}
      // a typed number without a run belongs to the settings of now
      C.cmr=cleanCmr({j:V.j,p:V.p,cm:a/CMS,dg:d/CMS,s:cmSig(V.j,V.p)});save();s.close();feedback('ok');pgeBadOff();PGE.key='';pgePaint();toast('Measured. '+(a?'10 cm takes about '+r1(10/(a/CMS))+' s. ':'')+(d?'A 90\u00b0 turn takes about '+r1(90/(d/CMS))+' s.':''),4500)});
    paint()}

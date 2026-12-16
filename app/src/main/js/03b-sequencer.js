  // ---- Sequence editor (build 166): one track per channel, timed blocks, inspector, live status ----
  // Library (left) · tracks on a time ruler (middle) · inspector (right). On a phone held upright the
  // inspector sits under the tracks and the library is a row at the bottom.
  var TK={el:null,pps:60,ph:0,sel:null,undo:[],redo:[],raf:0,drag:null,fit:true,lastLive:''};
  var TKI={back:'<path d="m15 18-6-6 6-6"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    loop:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    play:'<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>',
    pause:'<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    zin:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',zout:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M8 11h6"/>',
    bt:'<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',lib:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',timer:'<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
    flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',copy:'<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>'};
  function tkI(k,c){return '<svg class="tk-i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+TKI[k]+'</svg>'}
  function tkEsc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function tkCol(c){return pcolOf(tagOf(c))||'#9aa3b0'}
  function tkLight(c){return !!(C.ch[c]&&C.ch[c].kind==='light')}
  function tkName(c){return (C.ch[c]&&C.ch[c].name)||tagOf(c)}
  function tkSq(){return seqCur()}
  var NAMEW=92,LANEH=46,RULH=24;
  function tkNW(){return (matchMedia('(max-width:700px) and (orientation:portrait)').matches)?64:92}
  function tkPlaying(){var sq=tkSq();return !!(sq&&S.play&&S.play.seq===sq.id)}
  // free spot for a block of length d on channel c near time t (null if none); `skip` is the block being moved
  function tkFree(tk,c,t,d,skip){
    var bs=tk.b.filter(function(q){return q.c===c&&q!==skip}).sort(function(p,q){return p.t-q.t});
    var ok=function(x){if(x<0||x+d>TK_MAXT+1e-6) return false;return bs.every(function(q){return x+d<=q.t+1e-6||x>=q.t+q.d-1e-6})};
    if(ok(t)) return r1(t);
    var cand=[];bs.forEach(function(q){cand.push(r1(q.t+q.d));cand.push(r1(q.t-d))});
    cand=cand.filter(ok).sort(function(p,q){return Math.abs(p-t)-Math.abs(q-t)});
    return cand.length?cand[0]:null;
  }
  function tkSnap(){var sq=tkSq();if(!sq) return;TK.undo.push(JSON.stringify(sq.tk));if(TK.undo.length>60) TK.undo.shift();TK.redo=[]}
  function tkCommit(){var sq=tkSq();if(!sq) return;
    sq.tk.b.forEach(function(q){if(sq.tk.l.indexOf(q.c)<0) sq.tk.l.push(q.c)});
    sq.tk.b.sort(function(p,q){return p.t-q.t||p.c-q.c});
    save();syncSeq();
  }
  function tkBuild(){
    var el=document.createElement('div');el.className='tke';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','Sequence editor');
    el.innerHTML='<div class="tk-top"><button type="button" class="tk-ib" data-a="back" aria-label="Back">'+tkI('back')+'</button>'+
      '<select class="tk-sel" aria-label="Sequence"></select>'+
      '<div class="tk-chips"><button type="button" class="tk-chip" data-a="loop" aria-label="Loop">'+tkI('loop')+'<span>Loop</span></button>'+
      '<button type="button" class="tk-chip" data-a="speed" aria-label="Speed">'+tkI('gauge')+'<span></span></button>'+
      '<button type="button" class="tk-chip tk-zb" data-a="zout" aria-label="Zoom out">'+tkI('zout')+'</button><button type="button" class="tk-chip tk-zb" data-a="zin" aria-label="Zoom in">'+tkI('zin')+'</button></div>'+
      '<span class="tk-sp"></span><span class="tk-hub">'+tkI('bt')+'<span></span></span>'+
      '<button type="button" class="tk-ib" data-a="undo" aria-label="Undo">'+tkI('undo')+'</button><button type="button" class="tk-ib" data-a="redo" aria-label="Redo">'+tkI('redo')+'</button>'+
      '<button type="button" class="tk-ib tk-pause" data-a="pause" aria-label="Pause" hidden>'+tkI('pause')+'</button>'+
      '<button type="button" class="tk-run" data-a="run"><span class="ic"></span><span class="l">Play</span><span class="t"></span></button></div>'+
      '<div class="tk-lib"><div class="tk-ph">'+tkI('lib')+'<span>LIBRARY</span></div><div class="tk-grp">CHANNELS</div><div class="tk-chs"></div>'+
      '<div class="tk-grp">CONTROLS</div><div class="tk-ctl">'+
      '<button type="button" class="tk-li tk-lc" data-a="wait">'+tkI('timer')+'<b>Insert 1 s</b></button>'+
      '<button type="button" class="tk-li tk-lc" data-a="zone">'+tkI('loop','g')+'<b>Repeat zone</b></button>'+
      '<button type="button" class="tk-li tk-lc" data-a="mark">'+tkI('flag','y')+'<b>Marker</b></button></div></div>'+
      '<div class="tk-main"><div class="tk-sc"><div class="tk-cv"></div></div></div>'+
      '<div class="tk-ins" aria-live="off"></div>'+
      '<div class="tk-foot"><span class="tk-fi"></span><div class="tk-prog" hidden><i></i></div><button type="button" class="tk-add" data-a="add">'+tkI('plus')+'<span>Block</span></button></div>';
    document.body.appendChild(el);TK.el=el;
    el.addEventListener('click',tkClick);
    $('.tk-sel',el).addEventListener('change',function(){seqCur_=this.value;TK.undo=[];TK.redo=[];TK.sel=null;TK.ph=0;TK.fit=true;syncSeq();tkRender()});
    var cv=$('.tk-cv',el);
    cv.addEventListener('pointerdown',tkDown);
    $('.tk-lib',el).addEventListener('pointerdown',tkLibDown);
    // while a channel is picked up the list must not scroll under the finger
    $('.tk-lib',el).addEventListener('touchmove',function(ev){if(TKLD&&ev.cancelable) ev.preventDefault()},{passive:false});
    $('.tk-ins',el).addEventListener('input',tkInsInput);
    $('.tk-ins',el).addEventListener('change',tkInsChange);
    // pinch with two fingers zooms the time ruler
    var pts={},d0=0,p0=0,sc=$('.tk-sc',el);
    sc.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch') return;pts[e.pointerId]=[e.clientX,e.clientY];var k=Object.keys(pts);if(k.length===2){var a=pts[k[0]],b=pts[k[1]];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);p0=TK.pps;TK.drag=null}},true);
    sc.addEventListener('pointermove',function(e){if(!pts[e.pointerId]) return;pts[e.pointerId]=[e.clientX,e.clientY];var k=Object.keys(pts);if(k.length===2&&d0>20){var a=pts[k[0]],b=pts[k[1]];tkZoom(p0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0/TK.pps)}},true);
    var end=function(e){delete pts[e.pointerId];if(Object.keys(pts).length<2) d0=0};
    sc.addEventListener('pointerup',end,true);sc.addEventListener('pointercancel',end,true);
  }
  function tkOpen(){
    if(store.prefs.kid&&store.prefs.kid.on) return;
    if(!C.seq.length) $('#seqNew').click();
    if(!tkSq()) return;
    if(!TK.el) tkBuild();
    TK.undo=[];TK.redo=[];TK.sel=null;TK.ph=0;TK.fit=true;TK.el.hidden=false;document.documentElement.classList.add('tk-open');tkRender();var lb=$('.tk-lib',TK.el);lb.scrollTop=0;lb.scrollLeft=0;
    cancelAnimationFrame(TK.raf);TK.raf=requestAnimationFrame(tkTick);
  }
  function tkClose(){if(!TK.el||TK.el.hidden) return;TK.drag=null;TK.el.hidden=true;document.documentElement.classList.remove('tk-open');cancelAnimationFrame(TK.raf);syncSeq()}
  function tkZoom(k){var sc=$('.tk-sc',TK.el),mid=(sc.scrollLeft+sc.clientWidth/2-NAMEW)/TK.pps;
    TK.pps=Math.max(12,Math.min(240,TK.pps*k));TK.fit=false;tkRender();sc.scrollLeft=Math.max(0,mid*TK.pps+NAMEW-sc.clientWidth/2)}
  function tkLanes(sq){var l=sq.tk.l.filter(function(c){return c<NMAX});if(!l.length) l=activeIdx().slice(0,1);return l}
  // ---- drawing ----
  function tkRender(){
    if(!TK||!TK.el||TK.el.hidden) return;
    var sq=tkSq(),el=TK.el;if(!sq) return;var tk=sq.tk;
    if(TK.sel&&TK.sel.k==='b'&&tk.b.indexOf(TK.sel.o)<0) TK.sel=null;
    if(TK.sel&&TK.sel.k==='m'&&tk.mk.indexOf(TK.sel.o)<0) TK.sel=null;
    if(TK.sel&&TK.sel.k==='z'&&!tk.z) TK.sel=null;
    var sel=$('.tk-sel',el);sel.innerHTML='';C.seq.forEach(function(x){var o=document.createElement('option');o.value=x.id;o.textContent=x.name||'(unnamed)';sel.appendChild(o)});sel.value=sq.id;
    $('[data-a=loop]',el).classList.toggle('on',!!sq.loop);$('[data-a=loop]',el).setAttribute('aria-pressed',String(!!sq.loop));
    $('[data-a=speed] span',el).textContent=(sq.speed||1)+'×';
    $('[data-a=undo]',el).disabled=!TK.undo.length;$('[data-a=redo]',el).disabled=!TK.redo.length;
    // library: one item per active channel
    var chs=$('.tk-chs',el),act=activeIdx();chs.innerHTML='';
    act.forEach(function(c){var b=document.createElement('button');b.type='button';b.className='tk-li';b.setAttribute('data-c',String(c));
      b.innerHTML='<i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i><b>'+tkEsc(tkName(c))+'</b><em>+</em>';b.setAttribute('aria-label','Add a block for '+tkName(c));chs.appendChild(b)});
    // fit the whole sequence on open
    NAMEW=tkNW();var sc=$('.tk-sc',el),cw=Math.max(200,sc.clientWidth||600),end=tkEnd(tk),span=Math.max(6,end+1);
    if(TK.fit) TK.pps=Math.max(14,Math.min(160,(cw-NAMEW-24)/span));
    var lanes=tkLanes(sq),len=Math.max(span,(cw-NAMEW)/TK.pps),W=NAMEW+len*TK.pps+24,pps=TK.pps;
    var h='<div class="tk-rul" style="width:'+W+'px"><div class="tk-rn"></div>';
    var stp=pps>=90?0.5:pps>=40?1:pps>=20?2:5;
    for(var t=0;t<=len+1e-6;t+=stp) h+='<span style="left:'+(NAMEW+t*pps)+'px'+(t?'':';transform:none;margin-left:3px')+'">'+(Math.round(t*10)/10)+'s</span>';
    for(var t2=0;t2<=len+1e-6;t2+=stp/2) h+='<i style="left:'+(NAMEW+t2*pps)+'px"></i>';
    tk.mk.forEach(function(m,k){h+='<button type="button" class="tk-mk'+(TK.sel&&TK.sel.o===m?' sel':'')+'" data-mk="'+k+'" style="left:'+(NAMEW+m.t*pps)+'px" aria-label="Marker '+tkEsc(m.n)+'">'+tkI('flag')+'<b>'+tkEsc(m.n)+'</b></button>'});
    h+='</div><div class="tk-lns" style="width:'+W+'px">';
    lanes.forEach(function(c){
      h+='<div class="tk-ln" data-c="'+c+'"><div class="tk-lnm"><i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i><span><b>'+tkEsc(tkName(c))+'</b><small>'+(tkLight(c)?'Light':'Motor')+'</small></span></div><div class="tk-tr">';
      tk.b.forEach(function(q,k){if(q.c!==c) return;
        var w=Math.max(4,q.d*pps-3),cls='tk-b'+(TK.sel&&TK.sel.o===q?' sel':'')+(w<46?' tiny':'')+(q.e?' ease':'');
        var lab=tkLight(c)?(Math.abs(q.p)+'%'+(q.m===1?' · Blink':q.m===2?' · Pulse':'')):((q.p>0?'+':q.p<0?'−':'')+Math.abs(q.p)+'%');
        h+='<div class="'+cls+'" data-i="'+k+'" style="left:'+(q.t*pps)+'px;width:'+w+'px;--c:'+tkCol(c)+'" role="button" aria-label="'+tkEsc(tkName(c)+' '+lab+' '+q.d.toFixed(1)+' s')+'"><b>'+lab+'</b><small>'+q.d.toFixed(1)+' s</small></div>'});
      h+='</div></div>'});
    h+='</div>';
    if(tk.z) h+='<div class="tk-zone'+(TK.sel&&TK.sel.k==='z'?' sel':'')+'" style="left:'+(NAMEW+tk.z.a*pps)+'px;width:'+((tk.z.b-tk.z.a)*pps)+'px;height:'+(lanes.length*LANEH-2)+'px"><b>REPEAT '+tk.z.n+'×</b><span class="zh l"></span><span class="zh r"></span></div>';
    h+='<div class="tk-phl" style="height:'+(lanes.length*LANEH+RULH+4)+'px"><b></b></div>';
    h+='<button type="button" class="tk-addl" data-a="lane" style="width:'+(W-NAMEW-12)+'px">'+tkI('plus')+'<span>Add a track</span></button>';
    var cv=$('.tk-cv',el);cv.style.width=W+'px';cv.innerHTML=h;
    tkPh();tkIns();tkFoot();
  }
  function tkPh(){var l=TK.el&&$('.tk-phl',TK.el);if(!l) return;l.style.transform='translateX('+(NAMEW+TK.ph*TK.pps)+'px)';$('b',l).textContent=TK.ph.toFixed(1)+'s'}
  function tkFoot(){
    var sq=tkSq(),el=TK.el;if(!sq) return;var tk=sq.tk,sp=sq.speed||1,end=tkEnd(tk),run=tkRunLen(tk)/sp;
    var r=$('.tk-run',el),on=tkPlaying();
    $('.ic',r).innerHTML=tkI(on?'stop':'play');$('.l',r).textContent=on?'Stop':'Play';$('.t',r).textContent=run.toFixed(1)+' s';r.classList.toggle('stop',on);
    r.disabled=!on&&(!tk.b.length||S.estop||!!S.rec||!!S.play);
    $('.tk-pause',el).hidden=!on;
    var hub=$('.tk-hub',el);hub.classList.toggle('on',!!S.connected);$('span',hub).textContent=S.connected?'Hub':(RH()?'No hub':'Practice');
    var fi=$('.tk-fi',el),ft=on?'● PLAYING':'Saved · '+tk.b.length+' block'+(tk.b.length===1?'':'s')+' · length '+(end/sp).toFixed(1)+' s'+(Math.abs(run-end/sp)>0.05?' · with repeats '+run.toFixed(1)+' s':'');fi.classList.toggle('g',on);if(fi.textContent!==ft) fi.textContent=ft;
    $('.tk-prog',el).hidden=!on;
  }
  // ---- inspector ----
  function tkRow(lab,val,k,step){return '<div class="tk-row"><span>'+lab+'</span><div class="tk-stp"><button type="button" data-st="'+k+'" data-d="-'+step+'" aria-label="'+lab+' less">'+tkI('minus')+'</button><b>'+val+'</b><button type="button" data-st="'+k+'" data-d="'+step+'" aria-label="'+lab+' more">'+tkI('plus')+'</button></div></div>'}
  function tkSeg(k,opts,cur){return '<div class="tk-seg" role="group">'+opts.map(function(o){return '<button type="button" data-sg="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(o[0]===cur)+'">'+o[1]+'</button>'}).join('')+'</div>'}
  function tkIns(){
    var el=TK.el,box=$('.tk-ins',el),sq=tkSq();if(!sq) return;var tk=sq.tk,s=TK.sel,h='';
    if(tkPlaying()){box.classList.add('tk-lvbox');tkLive(true);return}
    box.classList.remove('tk-lvbox');TK.lastLive='';
    if(s&&s.k==='b'){var q=s.o,lt=tkLight(q.c);
      h='<div class="tk-ph">'+tkI('info')+'<span>INSPECTOR</span></div><div class="tk-ih"><i style="background:'+tkCol(q.c)+'">'+tkEsc(tagOf(q.c))+'</i><b>'+tkEsc(tkName(q.c))+'</b></div>'+
        '<div class="tk-row"><span>'+(lt?'Brightness':'Power')+'</span><b class="tk-pv">'+(lt?Math.abs(q.p):(q.p>0?'+':'')+q.p)+'%</b></div>'+
        '<input type="range" class="tk-rng" data-k="p" min="'+(lt?0:-100)+'" max="100" step="5" value="'+(lt?Math.abs(q.p):q.p)+'" aria-label="'+(lt?'Brightness':'Power')+'" style="--c:'+tkCol(q.c)+'">'+
        tkRow('Start',q.t.toFixed(1)+' s','t',0.1)+tkRow('Length',q.d.toFixed(1)+' s','d',0.1)+
        '<div class="tk-row"><span>Ease in and out</span></div>'+tkSeg('e',[[0,'None'],[1,'Soft'],[2,'Slow']],q.e)+
        (lt?'<div class="tk-row"><span>Light</span></div>'+tkSeg('m',[[0,'Steady'],[1,'Blink'],[2,'Pulse']],q.m):'')+
        '<div class="tk-row"><span>Channel</span><select class="tk-chsel" aria-label="Channel">'+activeIdx().concat(activeIdx().indexOf(q.c)<0?[q.c]:[]).map(function(c){return '<option value="'+c+'"'+(c===q.c?' selected':'')+'>'+tkEsc(tagOf(c)+' · '+tkName(c))+'</option>'}).join('')+'</select></div>'+
        '<div class="tk-acts"><button type="button" data-a="copy">'+tkI('copy')+'<span>Copy</span></button><button type="button" class="del" data-a="del">'+tkI('trash')+'<span>Delete</span></button></div>';
    } else if(s&&s.k==='z'){var z=tk.z;
      h='<div class="tk-ph">'+tkI('loop','g')+'<span>REPEAT ZONE</span></div><div class="tk-row"><span>Plays</span></div>'+tkSeg('n',[[2,'2×'],[3,'3×'],[5,'5×'],[10,'10×']],z.n)+
        tkRow('From',z.a.toFixed(1)+' s','za',0.1)+tkRow('To',z.b.toFixed(1)+' s','zb',0.1)+
        '<div class="tk-acts"><button type="button" class="del" data-a="zdel">'+tkI('trash')+'<span>Remove zone</span></button></div><p class="tk-hint">Everything inside the green box plays several times before the sequence goes on.</p>';
    } else if(s&&s.k==='m'){var m=s.o;
      h='<div class="tk-ph">'+tkI('flag','y')+'<span>MARKER</span></div><input class="tk-mn txt" maxlength="16" value="'+tkEsc(m.n)+'" aria-label="Marker name">'+tkRow('At',m.t.toFixed(1)+' s','mt',0.1)+
        '<div class="tk-acts"><button type="button" data-a="mgo">'+tkI('play')+'<span>Go to</span></button><button type="button" class="del" data-a="mdel">'+tkI('trash')+'<span>Delete</span></button></div>';
    } else {
      var end=tkEnd(tk),sp=sq.speed||1;
      h='<div class="tk-ph">'+tkI('info')+'<span>SEQUENCE</span></div>'+
        '<div class="tk-row"><span>Blocks</span><b>'+tk.b.length+'</b></div><div class="tk-row"><span>Tracks</span><b>'+tkLanes(sq).length+'</b></div>'+
        '<div class="tk-row"><span>Length</span><b>'+(end/sp).toFixed(1)+' s</b></div>'+(tk.z?'<div class="tk-row"><span>With repeats</span><b>'+(tkRunLen(tk)/sp).toFixed(1)+' s</b></div>':'')+
        '<p class="tk-hint">'+(tk.b.length?'Tap a block to change it. Drag it to move it, drag its ends to change its length, hold it to copy. Tap the ruler to move the yellow line.':'Tap a channel in the library to add a block at the yellow line, or hold it and drag it onto a track.')+'</p>';
    }
    box.innerHTML=h;
  }
  function tkLive(force){
    var el=TK.el,box=$('.tk-ins',el),sq=tkSq();if(!sq) return;var lanes=tkLanes(sq);
    if(force||TK.lastLive!=='L'+lanes.join(',')){TK.lastLive='L'+lanes.join(',');
      box.innerHTML='<div class="tk-ph g">● LIVE</div>'+lanes.map(function(c){return '<div class="tk-lv" data-c="'+c+'"><i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i><div class="tk-bar"><s style="background:'+tkCol(c)+'"></s></div><b>0%</b></div>'}).join('')+
        '<div class="tk-row tk-lp"><span>Progress</span><b></b></div><div class="tk-pb"><i></i></div><p class="tk-hint g">E-Stop and Volume Up stop everything at once.</p>'}
    Array.prototype.forEach.call(box.querySelectorAll('.tk-lv'),function(r){var c=+r.getAttribute('data-c'),v=Math.round(rt.o[c]||0),bar=$('s',r);
      bar.style.left=(v>=0?50:50+v/2)+'%';bar.style.width=Math.abs(v)/2+'%';var t=(v>0?'+':'')+v+'%';var b=$('b',r);if(b.textContent!==t) b.textContent=t});
  }
  function tkClick(e){
    var b=e.target.closest('[data-a],[data-st],[data-sg],[data-mk]');if(!b||!TK.el.contains(b)) return;
    var sq=tkSq();if(!sq) return;var tk=sq.tk,s=TK.sel;
    if(b.hasAttribute('data-mk')){var m=tk.mk[+b.getAttribute('data-mk')];if(m){TK.sel={k:'m',o:m};tkSeek(m.t);tkRender()}return}
    if(b.hasAttribute('data-st')){var k=b.getAttribute('data-st'),d=+b.getAttribute('data-d');tkSnap();tkStep(sq,k,d);tkCommit();return}
    if(b.hasAttribute('data-sg')){var g=b.getAttribute('data-sg'),v=+b.getAttribute('data-v');tkSnap();
      if(g==='n'&&tk.z) tk.z.n=v; else if(s&&s.k==='b') s.o[g]=v;tkCommit();return}
    var a=b.getAttribute('data-a');
    if(a==='back'){tkClose();return}
    if(a==='loop'){sq.loop=!sq.loop;save();syncSeq();return}
    if(a==='speed'){var P=[0.5,0.75,1,1.5,2];sq.speed=P[(P.indexOf(sq.speed)+1)%P.length];save();syncSeq();return}
    if(a==='zin'){tkZoom(1.5);return}
    if(a==='zout'){tkZoom(1/1.5);return}
    if(a==='undo'&&TK.undo.length){TK.redo.push(JSON.stringify(tk));sq.tk=JSON.parse(TK.undo.pop());TK.sel=null;tkCommit();return}
    if(a==='redo'&&TK.redo.length){TK.undo.push(JSON.stringify(tk));sq.tk=JSON.parse(TK.redo.pop());TK.sel=null;tkCommit();return}
    if(a==='run'){tkRun();return}
    if(a==='pause'){if(tkPlaying()){var t=tkNow();stopPlay(true);TK.ph=t;tkRender()}return}
    if(a==='add'){var c=s&&s.k==='b'?s.o.c:tkLanes(sq)[0];if(c>=0) tkAdd(c,TK.ph);return}
    if(a==='lane'){tkLanePick(b);return}
    if(a==='wait'){tkSnap();var at=TK.ph;tk.b.forEach(function(q){if(q.t>=at-1e-6) q.t=r1(q.t+1)});tk.mk.forEach(function(m){if(m.t>=at-1e-6) m.t=r1(m.t+1)});
      if(tk.z){if(tk.z.a>=at-1e-6) tk.z.a=r1(tk.z.a+1);if(tk.z.b>=at-1e-6) tk.z.b=r1(tk.z.b+1)}
      tkCommit();toast('1 s added at the yellow line.');return}
    if(a==='zone'){if(!tk.z){tkSnap();var za=s&&s.k==='b'?s.o.t:TK.ph,zb=s&&s.k==='b'?s.o.t+s.o.d:TK.ph+2;tk.z={a:r1(za),b:r1(Math.max(za+0.2,zb)),n:2}}TK.sel={k:'z'};tkCommit();return}
    if(a==='mark'){if(tk.mk.length>=10){toast('10 markers at most.');return}tkSnap();var mm={t:r1(TK.ph),n:'M'+(tk.mk.length+1)};tk.mk.push(mm);TK.sel={k:'m',o:mm};tkCommit();return}
    if(a==='copy'&&s&&s.k==='b'){tkDup(s.o);return}
    if(a==='del'&&s&&s.k==='b'){tkSnap();tk.b.splice(tk.b.indexOf(s.o),1);TK.sel=null;tkCommit();return}
    if(a==='zdel'){tkSnap();tk.z=null;TK.sel=null;tkCommit();return}
    if(a==='mgo'&&s&&s.k==='m'){tkSeek(s.o.t);return}
    if(a==='mdel'&&s&&s.k==='m'){tkSnap();tk.mk.splice(tk.mk.indexOf(s.o),1);TK.sel=null;tkCommit();return}
  }
  function tkStep(sq,k,d){var tk=sq.tk,s=TK.sel;
    if(s&&s.k==='b'){var q=s.o;
      if(k==='t'){var nt=tkFree(tk,q.c,r1(Math.max(0,q.t+d)),q.d,q);if(nt!==null&&Math.abs(nt-q.t-d)<1e-6) q.t=nt}
      else if(k==='d'){var nd=r1(Math.max(0.1,q.d+d));if(tkFree(tk,q.c,q.t,nd,q)===q.t) q.d=nd}}
    else if(s&&s.k==='z'&&tk.z){if(k==='za') tk.z.a=r1(Math.max(0,Math.min(tk.z.b-0.2,tk.z.a+d)));if(k==='zb') tk.z.b=r1(Math.max(tk.z.a+0.2,Math.min(TK_MAXT,tk.z.b+d)))}
    else if(s&&s.k==='m'&&k==='mt') s.o.t=r1(Math.max(0,Math.min(TK_MAXT,s.o.t+d)));
  }
  var tkRngSnap=false;
  function tkInsInput(e){var t=e.target,s=TK.sel;
    if(t.classList.contains('tk-rng')&&s&&s.k==='b'){if(!tkRngSnap){tkSnap();tkRngSnap=true}s.o.p=+t.value;var lt=tkLight(s.o.c);$('.tk-pv',TK.el).textContent=(lt?s.o.p:(s.o.p>0?'+':'')+s.o.p)+'%';
      var be=TK.el.querySelector('.tk-b.sel b');if(be) be.textContent=lt?(s.o.p+'%'+(s.o.m===1?' · Blink':s.o.m===2?' · Pulse':'')):((s.o.p>0?'+':s.o.p<0?'−':'')+Math.abs(s.o.p)+'%');save()}
    if(t.classList.contains('tk-mn')&&s&&s.k==='m'){s.o.n=t.value.slice(0,16);save()}}
  function tkInsChange(e){var t=e.target,s=TK.sel;
    if(t.classList.contains('tk-rng')){tkRngSnap=false;tkCommit();return}
    if(t.classList.contains('tk-mn')){tkCommit();return}
    if(t.classList.contains('tk-chsel')&&s&&s.k==='b'){var c=+t.value,q=s.o,nt=tkFree(tkSq().tk,c,q.t,q.d,q);
      if(nt===null){toast('No room on that track.');tkIns();return}tkSnap();q.c=c;q.t=nt;if(tkLight(c)) q.p=Math.abs(q.p);tkCommit()}}
  // ---- adding ----
  function tkAdd(c,at,d){var sq=tkSq(),tk=sq.tk;if(tk.b.length>=TK_MAXB){toast('A sequence holds '+TK_MAXB+' blocks at most.');return null}
    d=d||1;var t=tkFree(tk,c,r1(Math.max(0,at)),d,null);
    if(t===null){var last=0;tk.b.forEach(function(q){if(q.c===c) last=Math.max(last,q.t+q.d)});t=tkFree(tk,c,last,d,null)}
    if(t===null){toast('No room on that track.');return null}
    tkSnap();var q={c:c,t:t,d:d,p:tkLight(c)?100:50,e:0,m:0};tk.b.push(q);if(tk.l.indexOf(c)<0) tk.l.push(c);TK.sel={k:'b',o:q};mk6Hap('drop');tkCommit();tkReveal(q);return q}
  function tkDup(q){var sq=tkSq(),tk=sq.tk;if(tk.b.length>=TK_MAXB){toast('A sequence holds '+TK_MAXB+' blocks at most.');return}
    var t=tkFree(tk,q.c,r1(q.t+q.d),q.d,null);if(t===null){toast('No room after this block.');return}
    tkSnap();var n={c:q.c,t:t,d:q.d,p:q.p,e:q.e,m:q.m};tk.b.push(n);TK.sel={k:'b',o:n};mk6Hap('drop');tkCommit();tkReveal(n)}
  function tkReveal(q){var sc=$('.tk-sc',TK.el),x=NAMEW+q.t*TK.pps;if(x<sc.scrollLeft+NAMEW||x+q.d*TK.pps>sc.scrollLeft+sc.clientWidth) sc.scrollLeft=Math.max(0,x-NAMEW-20)}
  function tkLanePick(btn){
    var sq=tkSq(),tk=sq.tk,free=activeIdx().filter(function(c){return tk.l.indexOf(c)<0});
    if(!free.length){toast('Every channel already has a track.');return}
    var old=TK.el.querySelector('.tk-pop');if(old) old.remove();
    var p=document.createElement('div');p.className='tk-pop';p.innerHTML=free.map(function(c){return '<button type="button" data-c="'+c+'"><i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i>'+tkEsc(tkName(c))+'</button>'}).join('');
    TK.el.appendChild(p);var r=btn.getBoundingClientRect();p.style.left=Math.max(8,Math.min(innerWidth-230,r.left+20))+'px';p.style.top=Math.max(8,Math.min(innerHeight-p.offsetHeight-8,r.top-p.offsetHeight-6))+'px';
    var close=function(ev){if(!p.contains(ev.target)){p.remove();document.removeEventListener('pointerdown',close,true)}};
    setTimeout(function(){document.addEventListener('pointerdown',close,true)},0);
    p.addEventListener('click',function(ev){var q=ev.target.closest('[data-c]');if(!q) return;tkSnap();tk.l.push(+q.getAttribute('data-c'));p.remove();document.removeEventListener('pointerdown',close,true);tkCommit()});
  }
  // ---- playing ----
  function tkNow(){var sq=tkSq(),p=S.play;if(!sq||!p) return TK.ph;var el=Math.max(0,performance.now()-p.start);var u=(el%Math.max(1,p.rec.dur))/1000*(sq.speed||1);return r1(Math.min(tkEnd(sq.tk),tkFromRun(sq.tk,u)))}
  function tkRun(){var sq=tkSq();if(!sq) return;
    if(tkPlaying()){stopPlay(true);tkRender();return}
    if(S.play||S.rec||S.estop||!sq.tk.b.length) return;
    var rec=compileSeq(sq),from=TK.ph>=tkEnd(sq.tk)-0.05?0:TK.ph;
    startPlay(rec,{seq:sq.id,loop:sq.loop,reps:sq.reps});
    if(S.play&&from>0){S.play.start=performance.now()-tkToRun(sq.tk,from)*1000/(sq.speed||1)}
    TK.sel=null;tkRender();
  }
  function tkSeek(t){var sq=tkSq();TK.ph=r1(Math.max(0,Math.min(TK_MAXT,t)));
    if(tkPlaying()){S.play.start=performance.now()-tkToRun(sq.tk,TK.ph)*1000/(sq.speed||1);S.play.idx=0}tkPh()}
  function tkTick(){
    TK.raf=0;if(!TK.el||TK.el.hidden) return;
    var on=tkPlaying(),el=TK.el;
    if(on!==!!TK.wasOn){TK.wasOn=on;if(!on){TK.ph=TK.lastT||0}tkRender()}
    if(on){var sq=tkSq(),t=tkNow();TK.lastT=t;TK.ph=t;tkPh();tkLive(false);
      var u=Math.max(0,performance.now()-S.play.start)/1000*(sq.speed||1),U=tkRunLen(sq.tk),f=U?Math.min(1,(u%Math.max(0.001,U))/U):0;
      $('.tk-prog i',el).style.width=(f*100)+'%';var lp=$('.tk-lp b',el);if(lp) lp.textContent=((u%Math.max(0.001,U))/(sq.speed||1)).toFixed(1)+' / '+(U/(sq.speed||1)).toFixed(1)+' s';var pb=$('.tk-pb i',el);if(pb) pb.style.width=(f*100)+'%';
      Array.prototype.forEach.call(el.querySelectorAll('.tk-b'),function(b){var q=sq.tk.b[+b.getAttribute('data-i')];if(!q) return;var a=t>=q.t&&t<q.t+q.d,dn=t>=q.t+q.d;
        if(b.classList.contains('tk-on')!==a) b.classList.toggle('tk-on',a);if(b.classList.contains('tk-dn')!==dn) b.classList.toggle('tk-dn',dn)});
    }
    TK.raf=requestAnimationFrame(tkTick);
  }
  // ---- pointer: blocks, ruler, zone ----
  function tkLaneAt(y){var ls=TK.el.querySelectorAll('.tk-ln');for(var i=0;i<ls.length;i++){var r=ls[i].getBoundingClientRect();if(y>=r.top&&y<r.bottom) return +ls[i].getAttribute('data-c')}return null}
  function tkTimeAt(x){var tr=TK.el.querySelector('.tk-tr');if(!tr) return 0;return (x-tr.getBoundingClientRect().left)/TK.pps}
  function tkDown(e){
    if(e.button>0) return;var sq=tkSq();if(!sq) return;var tk=sq.tk,t=e.target;
    var blk=t.closest('.tk-b'),zone=t.closest('.tk-zone'),rul=t.closest('.tk-rul'),mk=t.closest('.tk-mk');
    if(mk) return;
    if(rul){e.preventDefault();TK.drag={k:'ph'};tkSeek(r1(tkTimeAt(e.clientX)));tkCap(e);return}
    if(tkPlaying()) return;
    if(blk){e.preventDefault();var q=tk.b[+blk.getAttribute('data-i')];if(!q) return;
      var r=blk.getBoundingClientRect(),ed=Math.min(14,r.width/3),mode='mv';
      if(TK.sel&&TK.sel.o===q){if(e.clientX-r.left<ed) mode='l'; else if(r.right-e.clientX<ed) mode='r'}
      TK.drag={k:mode,q:q,x0:e.clientX,y0:e.clientY,t0:q.t,d0:q.d,c0:q.c,moved:false,was:JSON.stringify(tk),el:blk,lp:setTimeout(function(){if(TK.drag&&!TK.drag.moved){var d=TK.drag;TK.drag=null;tkDup(d.q)}},550)};
      if(!(TK.sel&&TK.sel.o===q)){TK.sel={k:'b',o:q};Array.prototype.forEach.call(TK.el.querySelectorAll('.tk-b.sel'),function(x){x.classList.remove('sel')});blk.classList.add('sel');tkIns()}
      tkCap(e);return}
    if(zone){var zh=t.closest('.zh');e.preventDefault();TK.drag={k:zh?(zh.classList.contains('l')?'za':'zb'):'zs',x0:e.clientX,a0:tk.z.a,b0:tk.z.b,moved:false,was:JSON.stringify(tk)};
      if(!(TK.sel&&TK.sel.k==='z')){TK.sel={k:'z'};zone.classList.add('sel');tkIns()}tkCap(e);return}
    // empty track: a tap moves the yellow line and clears the selection (dragging scrolls)
    if(t.closest('.tk-tr')||t.closest('.tk-ln')){var x0=e.clientX,y0=e.clientY,tm=tkTimeAt(e.clientX);
      var up=function(ev){document.removeEventListener('pointerup',up);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<8){TK.sel=null;TK.ph=r1(Math.max(0,tm));tkRender()}};
      document.addEventListener('pointerup',up)}
  }
  function tkCap(e){var tg=e.target;try{tg.setPointerCapture(e.pointerId)}catch(_){}
    var mv=function(ev){tkMove(ev)},up=function(ev){tg.removeEventListener('pointermove',mv);tg.removeEventListener('pointerup',up);tg.removeEventListener('pointercancel',up);tkUp(ev)};
    tg.addEventListener('pointermove',mv);tg.addEventListener('pointerup',up);tg.addEventListener('pointercancel',up)}
  // while dragging only the dragged block (or the zone) is moved on screen, so the pointer keeps hold of it
  function tkDragPaint(q,el){if(!el) return;el.style.left=(q.t*TK.pps)+'px';el.style.width=Math.max(4,q.d*TK.pps-3)+'px';
    var tr=TK.el.querySelector('.tk-ln[data-c="'+q.c+'"] .tk-tr');if(tr&&el.parentNode!==tr){tr.appendChild(el);el.style.setProperty('--c',tkCol(q.c))}
    var sm=el.querySelector('small');if(sm) sm.textContent=q.d.toFixed(1)+' s'}
  function tkZonePaint(z){var e=TK.el.querySelector('.tk-zone');if(!e) return;e.style.left=(NAMEW+z.a*TK.pps)+'px';e.style.width=((z.b-z.a)*TK.pps)+'px'}
  function tkMove(e){var d=TK.drag;if(!d) return;var sq=tkSq(),tk=sq.tk;
    if(d.k==='ph'){tkSeek(r1(tkTimeAt(e.clientX)));return}
    var dx=e.clientX-d.x0,dy=(e.clientY-(d.y0||e.clientY));if(!d.moved&&Math.hypot(dx,dy)<6) return;
    if(!d.moved){d.moved=true;clearTimeout(d.lp);mk6Hap('drag')}
    var dt=dx/TK.pps;
    if(d.k==='mv'){var c=tkLaneAt(e.clientY);if(c===null) c=d.q.c;var want=r1(Math.max(0,d.t0+dt)),nt=tkFree(tk,c,want,d.q.d,d.q);
      if(nt===null&&c!==d.q.c){c=d.q.c;nt=tkFree(tk,c,want,d.q.d,d.q)}
      if(nt!==null&&(nt!==d.q.t||c!==d.q.c)){if(c!==d.q.c&&tkLight(c)) d.q.p=Math.abs(d.q.p);d.q.c=c;d.q.t=nt;tkDragPaint(d.q,d.el)}}
    else if(d.k==='r'){var nd=r1(Math.max(0.1,d.d0+dt)),lim=TK_MAXT-d.q.t;tk.b.forEach(function(q){if(q!==d.q&&q.c===d.q.c&&q.t>=d.q.t+1e-6) lim=Math.min(lim,q.t-d.q.t)});nd=Math.min(nd,r1(lim));if(nd!==d.q.d){d.q.d=nd;tkDragPaint(d.q,d.el)}}
    else if(d.k==='l'){var endT=d.t0+d.d0,lo=0;tk.b.forEach(function(q){if(q!==d.q&&q.c===d.q.c&&q.t+q.d<=d.t0+1e-6) lo=Math.max(lo,q.t+q.d)});
      var ns=r1(Math.max(lo,Math.min(endT-0.1,d.t0+dt)));if(ns!==d.q.t){d.q.t=ns;d.q.d=r1(endT-ns);tkDragPaint(d.q,d.el)}}
    else if(d.k==='za'||d.k==='zb'||d.k==='zs'){var z=tk.z;
      if(d.k==='za') z.a=r1(Math.max(0,Math.min(z.b-0.2,d.a0+dt)));
      else if(d.k==='zb') z.b=r1(Math.max(z.a+0.2,Math.min(TK_MAXT,d.b0+dt)));
      else{var L=d.b0-d.a0,na=r1(Math.max(0,Math.min(TK_MAXT-L,d.a0+dt)));z.a=na;z.b=r1(na+L)}
      tkZonePaint(z)}
  }
  function tkUp(e){var d=TK.drag;TK.drag=null;if(!d) return;clearTimeout(d.lp);
    if(d.k==='ph') return;
    var sq=tkSq();if(!sq) return;
    if(d.moved){if(JSON.stringify(sq.tk)!==d.was){TK.undo.push(d.was);if(TK.undo.length>60) TK.undo.shift();TK.redo=[]}mk6Hap('drop');tkCommit()} else tkRender()
  }
  // ---- library: tap adds at the yellow line, drag drops on a track ----
  // library: a tap adds a block, a swipe scrolls the list, and a long press (or a mouse drag) picks the channel up to drop on a track
  var TKLD=null;
  function tkLibDown(e){var it=e.target.closest('.tk-li[data-c]');if(!it||e.button>0) return;
    var c=+it.getAttribute('data-c'),x0=e.clientX,y0=e.clientY,gh=null,moved=false,touch=e.pointerType!=='mouse',tm=0;
    var lift=function(){if(gh) return;TKLD=true;try{it.setPointerCapture(e.pointerId)}catch(_){}
      gh=document.createElement('div');gh.className='tk-ghost';gh.style.background=tkCol(c);gh.textContent=tagOf(c);gh.style.left=x0+'px';gh.style.top=y0+'px';document.body.appendChild(gh);if(typeof mk6Hap==='function') mk6Hap('drag')};
    if(touch) tm=setTimeout(function(){if(!moved) lift()},350);
    var mv=function(ev){if(!gh){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<10) return;moved=true;if(touch) return;lift()}
      gh.style.left=ev.clientX+'px';gh.style.top=ev.clientY+'px'};
    var up=function(ev){clearTimeout(tm);TKLD=null;it.removeEventListener('pointermove',mv);it.removeEventListener('pointerup',up);it.removeEventListener('pointercancel',up);
      if(!gh){if(ev.type==='pointerup'&&!moved) tkAdd(c,TK.ph);return}
      gh.remove();var main=$('.tk-main',TK.el).getBoundingClientRect();
      if(ev.type==='pointerup'&&ev.clientX>=main.left&&ev.clientX<=main.right&&ev.clientY>=main.top&&ev.clientY<=main.bottom) tkAdd(c,r1(Math.max(0,tkTimeAt(ev.clientX))));
      else if(ev.type==='pointerup'&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<10) tkAdd(c,TK.ph)};
    it.addEventListener('pointermove',mv);it.addEventListener('pointerup',up);it.addEventListener('pointercancel',up);
  }
  // ---- a recording becomes a sequence (one block for each steady stretch on each channel) ----
  function recToTk(rec){
    var b=[],pts=rec.pts;
    for(var c=0;c<NMAX&&b.length<TK_MAXB;c++){
      var st=-1,sum=0,n=0;
      var close=function(endMs){if(st<0) return;var t=r1(st/1000),d=r1(Math.max(0.1,(endMs-st)/1000)),p=Math.round(sum/n/5)*5;if(p&&b.length<TK_MAXB) b.push({c:c,t:t,d:d,p:Math.max(-100,Math.min(100,p)),e:0,m:0});st=-1;sum=0;n=0};
      for(var i=0;i<pts.length;i++){var v=pts[i][c+1]||0,tm=pts[i][0];
        if(Math.abs(v)<5){close(tm);continue}
        if(st>=0&&Math.abs(v-sum/n)>15) close(tm);
        if(st<0) st=tm;sum+=v;n++}
      close(rec.dur);
    }
    var tk=cleanTk({b:b,z:null,mk:[]});
    // blocks shorter than a tenth of a second and rounding can touch: cleanTk keeps them in order without overlap
    return tk;
  }
  (function(){var btn=$('#recToSeq');if(!btn) return;
    btn.addEventListener('click',function(){var r=selectedRec();if(!r){toast('Pick a recording first.');return}
      if(C.seq.length>=MAX_SEQ){toast('Sequence list is full. Delete one first.');return}
      var tk=recToTk(r);if(!tk.b.length){toast('Nothing moved in this recording.');return}
      var n={id:uid(),name:String(r.name||'Recording').slice(0,24),loop:false,reps:1,speed:1,delay:0,tk:tk};
      C.seq.push(n);seqCur_=n.id;save();syncSeq();tkOpen();toast(tk.b.length+' blocks made from '+r.name+'.')})})();

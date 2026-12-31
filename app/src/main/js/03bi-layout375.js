  /* ---------- build 375 (Azim: "Bina layout baharu"): the programming screen on one grid ----------
     Nothing floats over the program. Sideways there are 8 equal rows: the groups take the first column, the bar the first row, and the list of blocks docks
     beside the groups. Upright: the bar on top, below 2 rows of 5 equal cells (8 groups, Fit, Search), and the list docks above them. The library draws over
     the whole screen; the bars lie on it, and PGL.g.free is the part that they leave to the program. While a block is dragged, the groups and the open list
     are the place to throw it away. */
  var PGL={open:false,cat:1};
  function pglI(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+{x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',fit:'<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect width="10" height="8" x="7" y="8" rx="1"/>',
    step:'<path d="M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"/><path d="M3 4v16"/>',bin:'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'}[k]+'</svg>'}
  function pglHtml(){var ib=function(a,l,i){return '<button type="button" class="pge-ib'+(a==='back'?'':' pge-ur')+'" data-a="'+a+'" aria-label="'+l+'">'+pgeI(i)+'</button>'};
    return '<div class="pge-top">'+ib('back','Back','arrow-left')+'<label class="pgl-nm"><input class="pge-nm" type="text" maxlength="24" autocomplete="off" aria-label="Program name"><b class="pgl-t1"></b><small class="pge-ti"></small></label>'+
      ib('undo','Undo','undo-2')+ib('redo','Redo','redo-2')+'<button type="button" class="pge-ib pgl-fit" aria-label="Whole program">'+pglI('fit')+'<span>Fit</span></button><button type="button" class="pge-pa" data-a="pa" hidden></button><button type="button" class="pge-pa pge-st" data-a="st" hidden>'+pglI('step')+'Step</button><button type="button" class="pge-run" data-a="run"></button></div>'+
      '<div class="pge-ws"><p class="pge-wait">Opening the blocks\u2026</p></div><div class="pge-foot" hidden></div><i class="pgl-safe"></i><div class="pgl-hd"><span></span><button type="button" class="pgl-x" aria-label="Close the list of blocks">'+pglI('x')+'</button></div><em class="pgl-pc"></em>'}
  function pglShell(el){el.classList.add('pgl');PGL.open=false;PGL.g=null;PGE.sp=0;PGL.pm=false;
    [['.pgl-x',function(){pglOpen(false)}],['.pgl-fit',pglFit]].forEach(function(k){$(k[0],el).addEventListener('click',function(){if(PGE.ws){feedback('tap');k[1]()}})});
    // a program that starts has the screen to itself
    $('[data-a=run]',el).addEventListener('click',function(){if(PGL.open) pglOpen(false)},true);$('.pge-nm',el).addEventListener('input',pglNm)}
  /* build 377 (Azim: "Bina Cara 1"), from the approved sketch mk6-lubang-kamera: in full screen the strip beside the front camera was empty. The phone
     tells where the hole is, and the strip carries the keys, with room round the hole. Upright the bar moves up into it. Sideways there is no bar any more:
     the keys stand in the strip, on whichever side it is, and the name on the canvas. m says how: split (upright, the hole in the middle), lead and trail
     (upright, a hole in the corner), strip (sideways); nothing where there is no hole or no room beside it, and then the screen is build 375's. */
  function pglHoles(){var W=innerWidth,H=innerHeight,a=[];try{a=NB&&NB.cutout?JSON.parse(NB.cutout()):[]}catch(e){}
    return a.filter(function(q){return PGE.land?q[0]<60&&q[2]<W/2||q[2]>W-60&&q[0]>W/2:q[1]<60&&q[3]<H/2})}
  function pglCut(a){var W=innerWidth,H=innerHeight,k={m:''},c;if(a.length!==1) return k;c=a[0];
    if(!PGE.land){var x=c[0]-6,z=W-c[2]-6;
      if(x>=128&&z>=148) return {m:'split',v:{nw:x,ur:Math.min(48,(z-60)/2),sw:Math.min(92,z-69)}};
      if(c[2]<W*.3) return {m:'lead',v:{nw:c[2]+4}};if(c[0]>W*.7) return {m:'trail',v:{nw:W-c[0]+4}};return k}
    // sideways: keys above and below the hole, or all of them on the one side of a hole in the corner
    var sd=c[0]>W/2,w=Math.max(44,sd?a.r:a.l),u=c[1]-4,d=H-c[3]-4,y0=0,kh,y3,b=10,fh;
    if(u>=120&&d>=146){kh=u/3;y3=c[3]+4;fh=Math.min(48,(d-68)/2);k.on=d}
    else{var up=u>d,z2=Math.max(u,d);if(z2<262) return k;kh=fh=Math.min(48,(z2-68)/5);y0=up?0:c[3]+4;y3=y0+kh*3;b=up?H-u+10:10;k.on=z2-kh*3}
    var s=Math.min(72,Math.round((k.on-24)*.54));
    return {m:'strip',sd:sd?'r':'l',w:w,v:{h:H,sw:w,y0:y0,kh:kh,y3:y3,fh:fh,kb:b,sh:s,ph:Math.min(60,k.on-26-s)}}}
  // where everything stands, in pixels: [left, top, width, height]
  function pglGeo(){var el=PGE.el,c=getComputedStyle($('.pgl-safe',el)),W=innerWidth,H=innerHeight,g={},l=parseFloat(c.paddingLeft),t=parseFloat(c.paddingTop),r=parseFloat(c.paddingRight),b=parseFloat(c.paddingBottom),o=PGL.open,k=$('.cl-k',el),hs=pglHoles(),t0=t,l0=l,r0=r,q;
    // an older WebView draws the page under the hole but does not say how wide the strip is: then the hole itself says it
    hs.forEach(function(z){if(!PGE.land) t=Math.max(t,z[3]);else if(z[0]>W/2) r=Math.max(r,W-z[0]);else l=Math.max(l,z[2])});if(t-t0<3) t=t0;if(l-l0<3) l=l0;if(r-r0<3) r=r0;
    hs.l=l;hs.r=r;q=g.cut=pglCut(hs);g.gap=!q.m&&(t>t0||r>r0)?[t,r]:null;
    if(q.m==='strip'){if(q.sd==='r'){l=0;r=q.w}else l=q.w}
    if(PGE.land){g.row=(H-t-b)/8;var y1=Math.round(t+g.row);g.bar=q.m?t:y1;g.x=l+64;var w=Math.round(Math.min(272,Math.max(216,W*.335)));g.fx=o?g.x+w:g.x;
      g.grid=[l,t,64,H-t-b];g.d=[0,0,g.fx,H];g.hd=[g.x,t,w,y1-t];g.list=[g.x,y1,w,H-y1]}
    else{g.row=52;g.bar=q.m?Math.max(52,t):t+52;g.x=g.fx=0;var y=H-b-104,h=Math.round(Math.min(262,Math.max(150,H*.3)));
      g.grid=[0,y,W,104];g.d=o?[0,y-h,W,H-y+h]:[0,y,W,H-y];g.hd=[0,y-h,W,38];g.list=[0,y-h+38,W,h-38]}
    g.free={l:g.fx+14,t:g.bar+12+(el.classList.contains('bn')?32:0)+(k?k.offsetHeight:0),r:W-r-10,b:(PGE.land?H:g.d[1])-8};g.cw=W/5;
    // build 382: the panel of Step by step, and the tabs Blocks and Pieces of the group Mine
    if(PGE.sp){if(PGE.land) g.free.r-=236+(q.sd==='r'?q.w:0);else g.free.b=H-PGE.sp-8}
    if(pcOn()){var z=g.list;if(PGE.land){g.pc=[z[0],z[1],z[2],PGL.pc?z[3]:58];g.list=[z[0],z[1]+58,z[2],z[3]-58]}else{g.pc=[z[0],z[1],PGL.pc?z[2]:96,z[3]];g.list=[z[0]+96,z[1],z[2]-96,z[3]]}}
    return g}
  function pglPut(){var el=PGE.el;if(!el||!PGE.ws) return;var set=function(g){PGL.g=g;[['bar',g.bar],['row',g.row],['x',g.fx],['sx',g.x],['by',g.grid[1]],['cw',g.cw]].forEach(function(k){el.style.setProperty('--g-'+k[0],k[1]+'px')})};
    // while the keyboard is up the places stay as they were
    if(!PGL.g||!pgeKb()){set(pglGeo());if($('.cl-k',el)) set(pglGeo())} // the bar of Ask Claude is as wide as the room beside the groups, and that sets how high it is
    var g=PGL.g,ct=g.cut;if(ct.m){el.dataset.cut=ct.m;el.dataset.sd=ct.sd||'';Object.keys(ct.v).forEach(function(k){el.style.setProperty('--c-'+k,ct.v[k]+'px')})}else{delete el.dataset.cut;delete el.dataset.sd}
    if(g.gap){el.dataset.gap=1;el.style.setProperty('--c-t',g.gap[0]+'px');el.style.setProperty('--c-r',g.gap[1]+'px')}else delete el.dataset.gap;pglNm();
    var px=function(q,b){var e=$(q,el);if(e) ['left','top','width','height'].forEach(function(k,i){e.style.setProperty(k,b[i]+'px','important')})};px('.pgl-d',g.d);px('.pgl-hd',g.hd);px('.blocklyToolbox',g.grid);
    // messages, and the bar of a program that waits for you, stand above the groups or the list, not on them
    document.documentElement.style.setProperty('--pge-b',(PGE.land?20:Math.max(20,innerHeight-(PGE.sp?g.free.b:g.d[1])+10))+'px')}
  // sideways beside the hole the name lies on the canvas, as wide as its words, so that the rest of the canvas is free
  function pglNm(){var el=PGE.el,n=$('.pge-nm',el);if(!PGL.g||PGL.g.cut.m!=='strip'){n.style.width='';return}
    var x=document.createElement('canvas').getContext('2d'),c=getComputedStyle(n);x.font='700 '+c.fontSize+' '+c.fontFamily;n.style.width=Math.min(220,Math.max(48,Math.ceil(x.measureText(n.value).width)+6))+'px'}
  // the room changed while the window kept its size: the same program, where it stood in the room it has now
  function pglAgain(){var ws=PGE.ws,a=PGL.g.free;Blockly.svgResize(ws);pglPut();ws.getFlyout().position();ws.recordDragTargets();pglNudge(a.t);
    var z=PGL.g.free,x=ws.getBlocksBoundingBox().left*ws.scale+ws.scrollX;if(z.l!==a.l&&Math.abs(x-a.l)<40) pglMove(function(){ws.scroll(ws.scrollX+z.l-a.l,ws.scrollY)});fdSoon()}
  // the phone says that the hole is somewhere else: turned from one side to the other the window keeps its size, so nothing else tells
  window.mk6Cutout=function(){if(PGE.el&&PGE.ws&&PGL.g&&!pgeKb()&&innerWidth>innerHeight===PGE.land&&JSON.stringify(pglGeo())!==JSON.stringify(PGL.g)) pglAgain()};
  // the library's list of blocks: its place, its size, and that it stays open
  function pglFly(ws){var tb=ws.getToolbox(),f=tb.getFlyout(),mm=ws.getMetricsManager(),sm=mm.getScrollMetrics,put=tb.position,lay=f.layout_,hide=f.hide;
    // the canvas is the whole screen, so the program does not move by itself when the list opens
    tb.getWidth=tb.getHeight=function(){return 0};tb.getClientRect=f.getClientRect=function(){return null};mm.getAbsoluteMetrics=function(){return {left:0,top:0}};
    mm.getViewMetrics=function(c){var z=ws.getCachedParentSvgSize(),k=c?ws.scale:1;return {width:z.width/k,height:z.height/k,top:-ws.scrollY/k,left:-ws.scrollX/k}};
    // upright its end can be moved up past the list
    mm.getScrollMetrics=function(c){var r=sm.apply(mm,arguments),k=c?ws.scale:1;return {top:r.top,left:r.left,width:r.width,height:r.height+(PGE.land?0:PGL.open?380:120)/k}};
    tb.position=function(){put.call(tb);pglPut()};
    // one width for every group; a group with wider blocks is drawn a little smaller
    f.GAP_X=f.GAP_Y=15;f.MARGIN=13;f.getFlyoutScale=function(){var w=0;f.getContents().forEach(function(c){w=Math.max(w,c.getElement().getBoundingRectangle().getWidth())});return Math.max(.54,Math.min(.66,((PGL.g?PGL.g.list[2]:272)-8)/(w+f.MARGIN*2)))};
    f.layout_=function(a){lay.call(f,a);f.workspace_.scale=f.getFlyoutScale()};
    f.reflowInternal_=function(){f.workspace_.scale=f.getFlyoutScale();pglPut();f.position();ws.recordDragTargets()};
    f.position=function(){if(!f.isVisible()||!PGL.g) return;var l=PGL.g.list;f.width_=l[2];f.height_=l[3];f.svgBackground_.setAttribute('d','M0 0H'+l[2]+'V'+l[3]+'H0Z');f.positionAt_(l[2],l[3],l[0],l[1])};
    // the list is open as long as a group is picked: a block that is added or a tap on the canvas doesn't close it. autoClose stays on: without it a tap on a block of the list adds nothing
    f.autoClose=true;f.hide=function(){if(!tb.getSelectedItem()) hide.call(f)};f.autoHide=tb.autoHide=function(){};
    var Bin=class extends Blockly.DeleteArea{constructor(){super();this.id='pglBin'}
      getClientRect(){var r=$('.pgl-d',PGE.el).getBoundingClientRect(),L=PGE.land;return new Blockly.utils.Rect(L?-60:r.top+6,r.bottom+60,-60,L?r.right-6:r.right+60)}
      onDragEnter(){PGE.el.classList.add('hot')}onDragExit(){PGE.el.classList.remove('hot')}onDrop(){PGE.el.classList.remove('hot')}},C=Blockly.ComponentManager.Capability;
    ws.getComponentManager().addComponent({component:new Bin(),weight:9,capabilities:[C.DRAG_TARGET,C.DELETE_AREA]},true)}
  // an empty program opens with the list beside it; PGL.want keeps the list as it was when the same program is built again
  function pglBuild(ws,pg){var d=document.createElement('div');d.className='pgl-d';d.innerHTML='<b>'+pglI('bin')+'<span></span></b>';$('.injectionDiv',PGE.el).appendChild(d);PGL.sc=0;pglFly(ws);ws.addChangeListener(pglEvent);
    var on=PGL.want!=null?PGL.want:!pg.s.some(function(k){return k.s&&k.s.length});PGL.want=null;pglOpen(on,true);ws.recordDragTargets()}
  function pglEvent(e){var ws=PGE.ws,el=PGE.el;if(!ws) return;
    if(e.type==='drag'){var fr=!!e.isStart&&PGL.open&&!!(PGE.dn&&PGE.dn[2]);el.classList.toggle('dr',!!e.isStart);el.classList.toggle('fresh',fr);if(e.isStart) $('.pgl-d span',el).textContent=fr?'Drop here to put it back':PGE.land&&!PGL.open?'Delete':'Drop here to delete';else el.classList.remove('hot')}
    if(e.type==='viewport_change'&&PGL.sc!==ws.scale){if(PGL.sc) pglPct();PGL.sc=ws.scale}
    // a tap on a group picks it and opens the list; a tap on the group that is open, its x, Back, Search or Play lets go of it
    if(e.type==='toolbox_item_select'){if(e.newItem){ws.getToolbox().getToolboxItems().forEach(function(t,i){if(t.getName&&t.getName()===e.newItem) PGL.cat=i});pglName()}if(!!ws.getToolbox().getSelectedItem()!==PGL.open) pglOpen(!PGL.open);pcPut()}}
  function pglName(){var t=PGE.ws.getToolbox().getSelectedItem();if(t) $('.pgl-hd span',PGE.el).textContent=t.getName().trim()}
  function pglOpen(on,first){var ws=PGE.ws,el=PGE.el;if(!ws||PGL.open===on&&!first) return;var a=pglGeo().free,tb=ws.getToolbox();PGL.open=on;el.classList.toggle('lst',on);
    // to pick the group that is picked already would let go of it
    if(on){var it=tb.getToolboxItems()[PGL.cat];if(!it||tb.getSelectedItem()!==it) tb.selectItemByPosition(PGL.cat);if(!tb.getSelectedItem()) tb.selectItemByPosition(1)}else tb.clearSelection();
    pglPut();tb.getFlyout().position();pglName();ws.recordDragTargets();pcPut(true);if(first){pglHome();return}
    // sideways the program steps aside, so it is never behind the list, and comes back when the list closes
    var z=PGL.g.free,x=ws.getBlocksBoundingBox().left*ws.scale+ws.scrollX;if(Math.abs(x-a.l)<40||on&&x<z.l) pglMove(function(){ws.scroll(ws.scrollX+z.l-x,ws.scrollY)})}
  function pglMove(f){var ws=PGE.ws;PGE.sc=Date.now();if(!rmOn()){clearTimeout(PGE.zt);ws.beginCanvasTransition();PGE.zt=setTimeout(function(){ws.endCanvasTransition()},240)}f()}
  function pglHome(){var ws=PGE.ws,f=PGL.g.free,q=ws.getBlocksBoundingBox();ws.scroll(f.l-q.left*ws.scale,f.t-q.top*ws.scale)}
  // the size at which the whole program shows, never larger than usual
  function pglAll(){var ws=PGE.ws,o=ws.options.zoomOptions,f=PGL.g.free,q=ws.getBlocksBoundingBox();return Math.max(o.minScale,Math.min(o.startScale,(f.r-f.l)/Math.max(1,q.right-q.left),(f.b-f.t)/Math.max(1,q.bottom-q.top)))}
  // Fit: the whole program; again: its usual size, from the top
  function pglFit(){var ws=PGE.ws,all=pglAll(),q=ws.getBlocksBoundingBox(),was=Math.abs(ws.scale-all)<.01&&Math.abs(q.top*all+ws.scrollY-PGL.g.free.t)<4;pglMove(function(){ws.setScale(was?ws.options.zoomOptions.startScale:all);pglHome()})}
  // how large the blocks are, for a moment, when that changes
  function pglPct(){var e=$('.pgl-pc',PGE.el);e.textContent=Math.round(PGE.ws.scale*100)+'%';e.classList.add('on');clearTimeout(PGL.pt);PGL.pt=setTimeout(function(){e.classList.remove('on')},900)}
  // One quiet line under the name says what the program does now. Upright there is no room for the name, the step and a sensor while it runs, so the step
  // stands in the name's place until it stops; the reason why it stopped, and the values of a running program, get a strip under the bar.
  function pglInfo(t,ch,on,pz,lr){var el=PGE.el,s=$('.pge-ti',el),up=!PGE.land,va=up&&on&&el.classList.contains('va'),bn=up&&!!lr||va,ft=$('.pge-foot',el),dot='<i class="pgl-dot"></i>',
      x=t.replace(/^<b>Running<\/b> \u00b7 /,'').replace(/^How long.*?(?= \u00b7|$)|^A different time each run/,'Time varies').replace(/^(Runs|Listens) until you tap Stop/,'Until you tap Stop').replace(/^Runs until a block ends it/,'Until a block ends it').replace(/^Add a block.*/,'No blocks yet').replace(/^Waits for your (tap|answer)/,'Waits for you').replace(/^Measure your model first.*/,'Measure first').replace(/^(<b>)?Testing(<\/b>)? \u00b7 /,'$1Testing$2 '),p=x.split(' \u00b7 ');
    // beside the hole the bar has no room for a sensor either: it gets the strip, and the step its two lines
    if(on&&up&&el.dataset.cut){var q=p[0].split(', ');va=bn=!!ch;$('.pgl-t1',el).innerHTML=q[0];s.innerHTML=dot+'<span>'+(pz?'Motors at 0':q[1]||p.slice(1).join(' \u00b7 ')||'Running')+'</span>'}
    else if(on&&up){$('.pgl-t1',el).innerHTML=p[0];s.innerHTML=dot+(va?'<span>'+x+'</span>':ch||'<span>'+(p.slice(1).join(' \u00b7 ')||'Running')+'</span>')}
    else s.innerHTML=(on?dot:'')+(ch&&!on&&(!lr||bn)?ch:'<span>'+(bn?'Did not finish':x)+'</span>'+(bn?'':ch));
    ft.hidden=!bn;ft.innerHTML=va?ch:bn?'<span>'+t+'</span>':'';if(bn!==el.classList.contains('bn')){el.classList.toggle('bn',bn);if(PGE.ws&&PGL.g){var a=PGL.g.free.t;pglPut();pglNudge(a)}}}
  // a strip under the bar comes or goes: a program that stands at the top makes room for it
  function pglNudge(a){var ws=PGE.ws,z=PGL.g.free.t,y=ws.getBlocksBoundingBox().top*ws.scale+ws.scrollY;if(z!==a&&Math.abs(y-a)<40) pglMove(function(){ws.scroll(ws.scrollX,ws.scrollY+z-a)})}

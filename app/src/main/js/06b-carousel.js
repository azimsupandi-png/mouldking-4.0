  // ---- build 395: carousel depth on My models (Azim: "Carousel depth, Cuba aplikasikan", then "My models sahaja") ----
  // One card stands in front, its neighbours recede behind it. The list is a plain sideways scroller, so the finger, the fling and the snap are the
  // phone's own; here each card is only placed by where the list stands. A swipe never changes the model: only a tap on the card that stands still
  // in front does. The grid stays on the button beside the title (prefs.mview). CF: one entry per card.
  // Build 396 (Azim: "Scrolling tidak smooth, especially pada kad yang ada gambar. Ada juga bug yg kadang2 muncul"): a WebView keeps every drawn
  // layer in a limited graphics memory; over that limit it leaves pieces out (the card without its frame) and draws pieces again while the finger
  // moves. So a card is one layer plus its veil and no more: nothing inside a card may move by itself, no card is drawn that can't be seen, and the
  // photo is a copy in the size of the card (cfPh), not the 1080 px original.
  var CF=[],CFP=1,CFW=1,cfRaf=0,cfF=-1,cfDrag=0,cfWant=null,cfMove=0,cfFar=3.2,cfLast=0;
  var CFI={g:'<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    c:'<path d="M2 7v10"/><path d="M6 5v14"/><rect width="12" height="18" x="10" y="3" rx="2"/>'};
  function cfOn(){return store.prefs.mview!=='g'}
  function cfPid(i){var q=CF[i];return q?(q.card.getAttribute('data-pid')||'+add'):null}
  function cfMeas(){if(!CF[0]||!$('#mList').clientWidth) return false;CFP=CF[0].s.getBoundingClientRect().width||1;CFW=CF[0].c.offsetWidth||1;
    // on a phone the third card on a side stands wholly behind the second or off the screen
    cfFar=$('#mList').clientWidth<=CFP*3.2?2.45:3.2;cfRw=$('#cfRail').clientWidth-18;return true}
  var cfRw=0,cfRv=-1;
  function cfAsk(){if(!cfRaf) cfRaf=requestAnimationFrame(cfLay)}
  function cfLay(){cfRaf=0;var l=$('#mList'),n=CF.length;if(!n||!l||!l.clientWidth) return;
    var pos=l.scrollLeft/CFP,f=Math.max(0,Math.min(n-1,Math.round(pos))),mv=performance.now()<cfMove,mid=mv?l.getBoundingClientRect().left+l.clientWidth/2:0;
    CF.forEach(function(q,i){
      // while a deleted card's gap closes the places themselves slide, and the depth goes along with them
      var d=i-pos;if(mv&&Math.abs(d)<5){var b=q.s.getBoundingClientRect();d=(b.left+b.width/2-mid)/CFP}
      var a=Math.abs(d),g=d<0?-1:1,near=Math.min(1,a),far=Math.max(0,a-1),off=a>cfFar;
      if(q.off!==off){q.off=off;q.c.style.visibility=off?'hidden':''}
      if(off) return;
      // the turn follows the finger from its first pixel and eases into the side; the depth and the dark come in softly
      var e=near*near*(3-2*near),x=g*CFP*(near+.42*far)-d*CFP,z=-CFW*(.48*e+.3*far),r=-g*(32*Math.sin(near*1.5708)+5*Math.min(1,far));
      q.c.style.transform=a<.002?'none':'perspective('+Math.round(CFW*3.6)+'px) translate3d('+x.toFixed(2)+'px,0,'+z.toFixed(2)+'px) rotateY('+r.toFixed(2)+'deg)';
      q.v.style.opacity=(.5*e+.2*Math.min(1,far)).toFixed(3);
      // only a new order of the cards is written: every write of z-index makes the browser sort and draw the page again
      var zi=q.card.classList.contains('mm-on')?9501:100-Math.abs(i-f);if(q.z!==zi) q.s.style.zIndex=q.z=zi;
    });
    if(f!==cfF){cfF=f;CF.forEach(function(q,i){q.s.classList.toggle('cf-on',i===f)});$('#cfPrev').disabled=f===0;$('#cfNext').disabled=f===n-1;
      var ad=cfPid(0)==='+add'?1:0,t=f>=ad?(f+1-ad)+' of '+(n-ad):'New';v2T($('#cfN'),t);
      $('#cfRail').setAttribute('aria-valuetext',((CF[f].card.querySelector('b')||{}).textContent||'')+(f>=ad?', '+t:''))}
    // the yellow line and its knob are moved, not drawn again
    var rl=$('#cfRail'),k=n>1?Math.max(0,Math.min(1,pos/(n-1))):0,kx='translate3d('+(k*cfRw).toFixed(2)+'px,0,0)';if(!cfDrag&&(f===pos||f!==cfRv)) rl.value=cfRv=f;
    $('#cfK').style.transform=kx;$('#cfKf').style.transform=kx;
    if(mv) cfAsk()}
  function cfTo(i,now){var l=$('#mList');i=Math.max(0,Math.min(CF.length-1,i));
    if(now||rmOn()){l.style.scrollSnapType='none';l.scrollLeft=i*CFP;cfLay();l.style.scrollSnapType=''}else l.scrollTo({left:i*CFP,behavior:'smooth'})}
  // the list was drawn anew (v2Models): each card gets its place. cfWant: a model's id, or 1 = the first model (sort, search); else the card that was in front stays there
  function cfBuild(){var l=$('#mList'),b=$('#cfView'),bar=$('#cfBar');if(!l||!b) return;var on=cfOn(),was=cfPid(cfF),wi=cfF;CF=[];
    l.classList.toggle('cf',on);var bi=on?'g':'c';if(b.getAttribute('data-i')!==bi){b.setAttribute('data-i',bi);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+CFI[bi]+'</svg>';b.setAttribute('aria-label',on?'Show models as a grid':'Show models one at a time')}
    if(!on){bar.hidden=true;cfF=-1;return}
    var cs=[].slice.call(l.children),add=cs[cs.length-1];if(add&&add.classList.contains('v2-madd')){cs.pop();cs.unshift(add)}
    cs.forEach(function(card){var s=document.createElement('div'),c=document.createElement('div'),f=document.createElement('span'),v=document.createElement('span');
      s.className='cf-s';c.className='cf-c';f.className='cf-f';v.className='cf-v';c.appendChild(f);c.appendChild(card);
      c.appendChild(v);s.appendChild(c);l.appendChild(s);CF.push({s:s,c:c,card:card,v:v,im:card.querySelector('.v2-mph')})});
    bar.hidden=CF.length<2;$('#cfRail').max=Math.max(1,CF.length-1);
    var ad=cfPid(0)==='+add'?1:0,want=cfWant===1?cfPid(Math.min(ad,CF.length-1)):cfWant||was,i=-1;CF.forEach(function(q,k){if(cfPid(k)===want) i=k});
    if(i<0) i=Math.max(0,Math.min(wi<0?ad:wi,CF.length-1));
    cfWant=null;cfF=-1;if(cfMeas()) cfTo(i,1);else cfF=i;cfPhAsk()}
  // the photos of the cards: a copy as large as the card shows it, made once per photo while nothing moves, the cards near the front first
  var cfPhs=new Map(),cfPhT=0;
  function cfPh(src){var t=cfPhs&&cfOn()&&cfPhs.get(src);return t||src}
  function cfPhAsk(){clearTimeout(cfPhT);cfPhT=setTimeout(cfPhNext,160)}
  function cfPhNext(){if(V2.v!=='models'||!CF.length) return;if(performance.now()-cfLast<250||document.querySelector('#mList .mc-on,#mList .mc-wait')){cfPhAsk();return}
    var q=null;CF.forEach(function(x,i){if(x.im&&!x.ok&&(!q||Math.abs(i-cfF)<Math.abs(CF.indexOf(q)-cfF))) q=x});if(!q) return;q.ok=1;
    var src=q.im.getAttribute('src'),px=Math.min(1080,Math.ceil(q.im.clientWidth*(window.devicePixelRatio||1)));if(src.indexOf('data:')!==0||!px||q.im.naturalWidth<=px*1.15){cfPhAsk();return}
    var im=new Image();im.src=src;im.decode().then(function(){var c=document.createElement('canvas'),x=c.getContext('2d'),w=im.naturalWidth,h=im.naturalHeight,m=Math.min(w,h);c.width=c.height=px;x.imageSmoothingQuality='high';
      x.drawImage(im,(w-m)/2,(h-m)/2,m,m,0,0,px,px);c.toBlob(function(b){if(!b) return;var u=URL.createObjectURL(b),n=new Image();n.src=u;
        n.decode().then(function(){if(cfPhs.size>=80){var k=cfPhs.keys().next().value;URL.revokeObjectURL(cfPhs.get(k));cfPhs.delete(k)}
          cfPhs.set(src,u);if(q.im.isConnected){q.im.decoding='sync';q.im.src=u}},function(){URL.revokeObjectURL(u)}).then(cfPhAsk)},'image/jpeg',.93)},cfPhAsk)}
  // the card menu hangs under its card, so the model stays in view; the lift of the finger that held the card never presses a row
  function cfMenu(card,pop,dim){var i=-1;CF.forEach(function(q,k){if(q.card===card) i=k});if(i<0) return;cfTo(i,1);
    var r=CF[i].s.getBoundingClientRect(),y=Math.min(r.bottom-34,innerHeight-8-pop.offsetHeight);
    pop.style.left=Math.round((innerWidth-pop.offsetWidth)/2)+'px';pop.style.top=Math.round(Math.max(8,y))+'px';
    var fresh=0;[pop,dim].forEach(function(x){x.addEventListener('pointerdown',function(){fresh=1},true);
      x.addEventListener('click',function(e){if(!fresh&&e.detail>0){e.preventDefault();e.stopImmediatePropagation()}},true)})}
  (function(){var l=$('#mList'),rl=$('#cfRail'),last=0;if(!l||!rl) return;
    l.addEventListener('scroll',function(){last=cfLast=performance.now();if(CF.length) cfAsk()},{passive:true});
    l.addEventListener('click',function(e){if(!CF.length) return;var s=e.target.closest('.cf-s'),i=-1;CF.forEach(function(q,k){if(q.s===s) i=k});if(i<0||e.detail===0) return; // detail 0: a key or TalkBack names the card itself
      var d=Math.abs(i-l.scrollLeft/CFP);if(d>.06||(performance.now()-last<60&&d>.01)){e.preventDefault();e.stopPropagation();cfTo(i)}},true);
    l.addEventListener('focusin',function(e){if(!CF.length) return;try{if(!e.target.matches(':focus-visible')) return}catch(_){return}
      var s=e.target.closest('.cf-s');CF.forEach(function(q,k){if(q.s===s) cfTo(k)})});
    l.addEventListener('keydown',function(e){var k={ArrowLeft:-1,ArrowRight:1}[e.key];if(!k||!CF.length) return;e.preventDefault();var q=CF[cfF+k];if(q) (q.card.querySelector('.v2-mmain')||q.card).focus()});
    v2Click('#cfPrev',function(){cfTo(cfF-1)});v2Click('#cfNext',function(){cfTo(cfF+1)});
    rl.addEventListener('input',function(){cfDrag=1;l.style.scrollSnapType='none';l.scrollLeft=rl.value*CFP});
    rl.addEventListener('change',function(){cfDrag=0;l.style.scrollSnapType='';cfTo(Math.round(rl.value))});
    rl.addEventListener('keydown',function(e){var k={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(k){e.preventDefault();cfTo(cfF+k)}});
    v2Click('#cfView',function(){store.prefs.mview=cfOn()?'g':'c';save();feedback('tick');cfWant=store.active;v2Models()});
    window.addEventListener('resize',function(){if(!CF.length||cfF<0) return;var i=cfF,p=CFP,w=CFW;if(cfMeas()&&(p!==CFP||w!==CFW||Math.abs(l.scrollLeft/CFP-i)>.5)) cfTo(i,1)})})();

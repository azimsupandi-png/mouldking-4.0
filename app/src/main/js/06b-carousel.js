  // ---- build 395: carousel depth on My models (Azim: "Carousel depth, Cuba aplikasikan", then "My models sahaja") ----
  // One card stands in front, its neighbours recede behind it. The list is a plain sideways scroller, so the finger, the fling and the snap are the
  // phone's own; here each card is only placed by where the list stands. A swipe never changes the model: only a tap on the card that stands still
  // in front does. The grid stays on the button beside the title (prefs.mview). CF: one entry per card.
  var CF=[],CFP=1,CFW=1,cfRaf=0,cfF=-1,cfDrag=0,cfWant=null,cfMove=0;
  var CFI={g:'<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    c:'<path d="M2 7v10"/><path d="M6 5v14"/><rect width="12" height="18" x="10" y="3" rx="2"/>'};
  function cfOn(){return store.prefs.mview!=='g'}
  function cfPid(i){var q=CF[i];return q?(q.card.getAttribute('data-pid')||'+add'):null}
  function cfMeas(){if(!CF[0]||!$('#mList').clientWidth) return false;CFP=CF[0].s.getBoundingClientRect().width||1;CFW=CF[0].c.offsetWidth||1;return true}
  function cfAsk(){if(!cfRaf) cfRaf=requestAnimationFrame(cfLay)}
  function cfLay(){cfRaf=0;var l=$('#mList'),n=CF.length;if(!n||!l||!l.clientWidth) return;
    var pos=l.scrollLeft/CFP,f=Math.max(0,Math.min(n-1,Math.round(pos))),mv=performance.now()<cfMove,mid=mv?l.getBoundingClientRect().left+l.clientWidth/2:0;
    CF.forEach(function(q,i){
      // while a deleted card's gap closes the places themselves slide, and the depth goes along with them
      var d=i-pos;if(mv&&Math.abs(d)<5){var b=q.s.getBoundingClientRect();d=(b.left+b.width/2-mid)/CFP}
      var a=Math.abs(d),g=d<0?-1:1,near=Math.min(1,a),far=Math.max(0,a-1),off=a>3.2;
      if(q.off!==off){q.off=off;q.c.style.visibility=off?'hidden':''}
      if(off) return;
      var e=near*near*(3-2*near),x=g*CFP*(near+.42*far)-d*CFP,z=-CFW*(.52*e+.34*far),r=-g*(34*e+5*Math.min(1,far));
      q.c.style.transform=a<.002?'none':'perspective('+Math.round(CFW*3.6)+'px) translate3d('+x.toFixed(2)+'px,0,'+z.toFixed(2)+'px) rotateY('+r.toFixed(2)+'deg)';
      q.v.style.opacity=(.52*e+.2*Math.min(1,far)).toFixed(3);q.f.style.opacity=(1-.75*e).toFixed(2);
      var zi=q.card.classList.contains('mm-on')?'9501':String(100-Math.round(a*10));if(q.z!==zi) q.s.style.zIndex=q.z=zi;
      if(q.im) q.im.style.transform='translate3d('+(Math.max(-1,Math.min(1,d))*-5).toFixed(2)+'%,0,0)';
      if(q.g){q.g.style.transform='translate3d('+(d*46).toFixed(2)+'%,0,0)';q.g.style.opacity=Math.min(1,a*4).toFixed(2);q.g.style.display=a<.01?'none':'block'}
    });
    if(f!==cfF){cfF=f;CF.forEach(function(q,i){q.s.classList.toggle('cf-on',i===f)});$('#cfPrev').disabled=f===0;$('#cfNext').disabled=f===n-1;
      var ad=cfPid(0)==='+add'?1:0,t=f>=ad?(f+1-ad)+' of '+(n-ad):'New';v2T($('#cfN'),t);
      $('#cfRail').setAttribute('aria-valuetext',((CF[f].card.querySelector('b')||{}).textContent||'')+(f>=ad?', '+t:''))}
    var rl=$('#cfRail');if(!cfDrag) rl.value=pos;rl.style.setProperty('--k',n>1?Math.max(0,Math.min(1,pos/(n-1))).toFixed(4):0);
    if(mv) cfAsk()}
  function cfTo(i,now){var l=$('#mList');i=Math.max(0,Math.min(CF.length-1,i));
    if(now||rmOn()){l.style.scrollSnapType='none';l.scrollLeft=i*CFP;cfLay();l.style.scrollSnapType=''}else l.scrollTo({left:i*CFP,behavior:'smooth'})}
  // the list was drawn anew (v2Models): each card gets its place. cfWant: a model's id, or 1 = the first model (sort, search); else the card that was in front stays there
  function cfBuild(){var l=$('#mList'),b=$('#cfView'),bar=$('#cfBar');if(!l||!b) return;var on=cfOn(),was=cfPid(cfF),wi=cfF;CF=[];
    l.classList.toggle('cf',on);var bi=on?'g':'c';if(b.getAttribute('data-i')!==bi){b.setAttribute('data-i',bi);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+CFI[bi]+'</svg>';b.setAttribute('aria-label',on?'Show models as a grid':'Show models one at a time')}
    if(!on){bar.hidden=true;cfF=-1;return}
    var cs=[].slice.call(l.children),add=cs[cs.length-1];if(add&&add.classList.contains('v2-madd')){cs.pop();cs.unshift(add)}
    cs.forEach(function(card){var s=document.createElement('div'),c=document.createElement('div'),f=document.createElement('span'),v=document.createElement('span'),g=null;
      s.className='cf-s';c.className='cf-c';f.className='cf-f';v.className='cf-v';c.appendChild(f);c.appendChild(card);
      if(card!==add||!card.classList.contains('v2-madd')){g=document.createElement('span');g.className='cf-g';g.innerHTML='<i></i>';c.appendChild(g)}
      c.appendChild(v);s.appendChild(c);l.appendChild(s);CF.push({s:s,c:c,card:card,v:v,f:f,g:g&&g.firstChild,im:card.querySelector('.v2-mph')})});
    bar.hidden=CF.length<2;$('#cfRail').max=Math.max(1,CF.length-1);
    var ad=cfPid(0)==='+add'?1:0,want=cfWant===1?cfPid(Math.min(ad,CF.length-1)):cfWant||was,i=-1;CF.forEach(function(q,k){if(cfPid(k)===want) i=k});
    if(i<0) i=Math.max(0,Math.min(wi<0?ad:wi,CF.length-1));
    cfWant=null;cfF=-1;if(cfMeas()) cfTo(i,1);else cfF=i}
  // the card menu hangs under its card, so the model stays in view; the lift of the finger that held the card never presses a row
  function cfMenu(card,pop,dim){var i=-1;CF.forEach(function(q,k){if(q.card===card) i=k});if(i<0) return;cfTo(i,1);
    var r=CF[i].s.getBoundingClientRect(),y=Math.min(r.bottom-34,innerHeight-8-pop.offsetHeight);
    pop.style.left=Math.round((innerWidth-pop.offsetWidth)/2)+'px';pop.style.top=Math.round(Math.max(8,y))+'px';
    var fresh=0;[pop,dim].forEach(function(x){x.addEventListener('pointerdown',function(){fresh=1},true);
      x.addEventListener('click',function(e){if(!fresh&&e.detail>0){e.preventDefault();e.stopImmediatePropagation()}},true)})}
  (function(){var l=$('#mList'),rl=$('#cfRail'),last=0;if(!l||!rl) return;
    l.addEventListener('scroll',function(){last=performance.now();if(CF.length) cfAsk()},{passive:true});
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

  /* ---------- build 397 (Azim, Jan 2, main problem 7): Edit board upright ----------
     The widget that is picked had eight small buttons on top of itself, half of them past the edge of the screen; Done lay under the whole board. Now one bar at the
     bottom holds its tools with their words, Undo and Redo, and Done is always in the top bar. The bar works the widget's own buttons, so each does what it did. */
  var EBW={'Move earlier':'Earlier','Move later':'Later','Size':'Size','Vertical or horizontal':'Turn','Return to 0 on release':'Back to 0','Joystick settings':'Settings','Look and colour':'Look','Edit timeline':'Timeline','Distance settings':'Settings','Slider settings':'Settings','Choose program':'Program','Gear settings':'Settings','Widget settings':'Settings','Rename widget':'Rename','Duplicate':'Copy','Remove':'Remove'},
    EBO=['Settings','Program','Timeline','Look','Rename','Size','Turn','Back to 0','Earlier','Later','Copy','Remove'],EB=null;
  ICO.ebprev='<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>';ICO.ebnext='<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>';ICO.ebzero='<circle cx="12" cy="12" r="3"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M2 12h4"/><path d="M18 12h4"/>';ICO.ebundo='<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>';ICO.ebredo='<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>';
  function ebOn(){return !!bdEditing&&!dashOn()&&V2.v==='drive'}
  function ebMake(){var e=EB=nwEl('div','ebar');e.id='edBar';e.setAttribute('role','toolbar');e.setAttribute('aria-label','Edit board');var h=nwEl('div','eb-h'),t=nwEl('b',''),u=p3Btn('eb-i',icoSvg('ebundo'),function(){$('#unU').click();ebPaint()},'Undo'),r=p3Btn('eb-i',icoSvg('ebredo'),function(){$('#unR').click();ebPaint()},'Redo'),b=p3Btn('eb-i',icoSvg('ebhist'),function(){$('#unH').click()},'Earlier boards');
    h.appendChild(t);h.appendChild(b);h.appendChild(u);h.appendChild(r);e.t=t;e.u=u;e.r=r;e.appendChild(h);e.g=nwEl('div','eb-g');e.appendChild(e.g);document.body.appendChild(e);
    var bi=document.querySelector('.bar-in'),d=p3Btn('eb-done','<span>Done</span>',function(){var q=$('#bdEdit');if(q) q.click()},'Done editing');d.id='edDone';if(bi) bi.appendChild(d)}
  ICO.ebhist=B7I.hist;
  function ebPaint(){var on=ebOn();if(!EB){if(!on) return;ebMake()}v2Tog(document.documentElement,'eb-on',on);if(!on) return;
    var el=document.querySelector('#boardGrid>.bdw.psel'),it=bdPick,g=EB.g,nm=el&&it?(it.lbl||KNAME[it.k]||'Widget'):'Tap a widget to change it';v2T(EB.t,nm);EB.t.classList.toggle('no',!el);g.textContent='';
    if(!el){var a=p3Btn('eb-add',icoSvg('p3plus')+'<span>Add a widget</span>',function(){var k=$('#bdPk');if(k) k.click()});g.className='eb-g one';g.appendChild(a)}
    else{g.className='eb-g';[].slice.call(el.querySelectorAll('.bdw-ed .btn')).map(function(b){return {b:b,w:EBW[b.getAttribute('aria-label')]||b.getAttribute('aria-label')}}).sort(function(x,y){return EBO.indexOf(x.w)-EBO.indexOf(y.w)}).forEach(function(q){
        var w=q.w,ic={Earlier:'ebprev',Later:'ebnext','Back to 0':'ebzero'}[w],n=p3Btn('eb-b'+(w==='Remove'?' del':''),ic?icoSvg(ic):q.b.innerHTML.indexOf('<svg')>=0?q.b.innerHTML:'<i>'+q.b.textContent+'</i>',function(){q.b.click();setTimeout(ebPaint,0)},q.b.getAttribute('aria-label')),p=q.b.getAttribute('aria-pressed');
        n.appendChild(nwEl('span','',w));if(p!==null) n.setAttribute('aria-pressed',p);g.appendChild(n)})}
    var u=$('#unU'),r=$('#unR');if(u) EB.u.disabled=u.disabled;if(r) EB.r.disabled=r.disabled;
    // the picked widget stays in view above the bar
    if(el&&EB.pk!==it){EB.pk=it;setTimeout(function(){var q=document.querySelector('#boardGrid>.bdw.psel');if(!q) return;var b=q.getBoundingClientRect(),y=EB.getBoundingClientRect().top-10;if(b.bottom>y) window.scrollBy({top:Math.min(b.bottom-y,b.top-70),behavior:rmOn()?'auto':'smooth'})},30)}if(!el) EB.pk=null}
  window.mk6EdBar=ebPaint;
  uiEvery(function(){if(EB||bdEditing){if(document.documentElement.classList.contains('eb-on')!==ebOn()) ebPaint();else if(EB&&ebOn()){var u=$('#unU'),r=$('#unR');if(u&&EB.u.disabled!==u.disabled) EB.u.disabled=u.disabled;if(r&&EB.r.disabled!==r.disabled) EB.r.disabled=r.disabled}}},250);

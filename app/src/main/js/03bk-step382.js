  /* ---------- build 382 (Azim picked sketches 5 and 6 of mk6-lakaran-setara-mocpilot) ----------
     Step by step: a paused program gets a Step button beside Go on. Step runs up to the next block and pauses again with the motors at 0; a panel says what was
     just done, what comes next, what each motor does and what the sensors and variables hold. R.sb = {n blocks that may still begin, nx the block that waits};
     R.lc and R.ld are the last two blocks that began. Without R.sb a program runs as it always did. */
  function stGo(){var p=S.play;if(!p||!p.pg||!p.paused) return;var n=p.pg.sb&&p.pg.sb.nx?1:0;pgGoOn();p.pg.sb={n:n,nx:null}}
  // from the start block: the program begins, and stops before its first block
  function stFirst(){if(!PGE.ws||S.play) return;pgeSave();pgeRunAs();if(S.play&&S.play.pg&&S.play.seq===PGE.q.id){S.play.pg.sb={n:0,nx:null};pgePaint()}}
  // a block in words, as it stands on the screen: the channel as its letter, then the name and what is in the boxes
  function stTx(q){if(!q) return '';var id=PGE.map&&PGE.map[q._n],b=id&&PGE.ws&&PGE.ws.getBlockById(id),o='',was=0,ch=q.c>=0&&C.ch[q.c]&&(!b||b.getField('C')),F=Blockly.FieldLabel;
    var add=function(t,ed){t=String(t||'').trim();if(!t) return;o+=(o?(ed&&was?', ':' '):'')+t;was=ed};
    var walk=function(x){x.inputList.forEach(function(i){i.fieldRow.forEach(function(f){if(f.name==='C'&&ch) return;if(f instanceof F) add(f.getText(),0);else if(f.EDITABLE) add(f.getText(),1)});
      var t=i.type===Blockly.inputs.inputTypes.VALUE&&i.connection&&i.connection.targetBlock();if(t) walk(t)})};
    if(b) walk(b);else{if(!ch) add(q.t==='wait'?'wait':'a block',0);if(q.p!=null) add(q.p+'%',1);if(q.d) add(q.d+' s',1)}
    return (ch?stCh(q.c)+'<span>'+tkEsc(C.ch[q.c].name)+' ':'<span>')+tkEsc(o)+'</span>'}
  function stCh(c){var t=tagOf(c);return '<i class="p3-cc" style="--pc:'+(pcolOf(t)||'#a9b1bd')+'">'+tkEsc(t)+'</i>'}
  function stEl(){var d=document.createElement('div');d.className='st-p';d.setAttribute('role','region');d.setAttribute('aria-label','Step by step');
    d.innerHTML='<div class="st-h"><p>Just done</p><button type="button" class="st-go" data-a="pa">'+pgeI('play')+'Go on</button></div><div class="st-t st-d"></div><p class="st-w"></p><div class="st-t st-n"></div><p class="st-l">Motors now</p><div class="st-m"></div><p class="st-l">Values</p><div class="st-v"></div>';return d}
  function stPaint(sp,n){var el=PGE.el,d=$('.st-p',el),p=S.play;
    if(!sp||!PGE.ws){if(d||PGE.sp){if(d) d.remove();PGE.sp=0;PGE.sz=null;tiltNative();if(PGE.ws) pglPut()}return}
    var R=p.pg,w=R.sb&&R.sb.nx,own=Object.keys(p.own||{}).map(Number).filter(isActive).sort(function(a,b){return a-b}),T=function(q,h){var e=$(q,d);if(e._h!==h){e._h=h;e.innerHTML=h}};
    if(!d){d=stEl();el.appendChild(d);PGE.sp=1;tiltNative()}
    T('.st-d',stTx(w?R.lc:R.ld)||'<span>Nothing yet</span>');T('.st-w',p.paused?'Next':'Now');T('.st-n',stTx(w||R.lc)||'<span>Nothing</span>');
    var k=own.join();if(d._k!==k){d._k=k;$('.st-m',d).innerHTML=own.map(function(c){return '<div class="st-r">'+stCh(c)+'<b>'+tkEsc(C.ch[c].name)+'</b><s><u></u></s><em></em></div>'}).join('')||'<div class="st-r"><b>No motor in this program</b></div>'}
    [].forEach.call(d.querySelectorAll('.st-m em'),function(e,i){var v=Math.round(p.paused?0:rt.t[own[i]])||0;if(p.paused&&tkLight(own[i])) v=Math.round(rt.t[own[i]])||0;if(e._v===v) return;e._v=v;e.textContent=v+'%';e.classList.toggle('on',!!v);e.previousSibling.firstChild.style.width=Math.min(100,Math.abs(v))+'%'});
    var c=pgeChips(),t=n&&n.s!=null?n.s:Math.max(0,((p.paused||performance.now())-p.start)/1000),g=null,row=function(a,v){return '<span class="pge-c"><i>'+a+'</i>'+v+'</span>'};
    if(!/<i>Phone</.test(c)&&TILT.has){g=micGrav();if(!PGE.sz) PGE.sz=g;var x=g[0]-PGE.sz[0],y=g[1]-PGE.sz[1];c=row('Phone',x<-PG_TILT?'left':x>PG_TILT?'right':y>PG_TILT?'forward':y<-PG_TILT?'back':'level')+c}
    T('.st-v',c+row('Time',runSec(t)));
    // the program keeps the rest of the screen; a block that lights up is moved there
    var h=PGE.land?1:d.offsetHeight;if(PGE.sp!==h||!PGE.sg){PGE.sp=h;pglPut()}}

  /* Pieces: a row of blocks kept under a name, for every program and every model (store.prefs.pcs). A piece is a small program: {v:1, s:[the row without a
     start block, the own blocks that it uses]}. They stand in the group Mine, beside its blocks. */
  function pcRows(b){for(var o=[],r=pgeRead(PGE.ws);b;b=b.getNextBlock()) o.push(r.at[b.id]);return {l:o.filter(Boolean),d:r.pg.s.filter(function(k){return k.h===4})}}
  function pcPg(r,n){var s=r.l.slice(0,n),need={},got=[],see=function(l){pgEach(l,function(q){if(q.t==='call'&&q.id&&!need[q.id]){need[q.id]=1;r.d.forEach(function(k){if(k.id===q.id){got.push(k);see(k.s)}})}})};see(s);
    return cleanPg({v:1,s:[{x:10,y:10,s:s}].concat(got.map(function(k,i){return {x:10,y:900*(i+1),h:4,id:k.id,n:k.n,a:k.a,s:k.s}}))})}
  function pcN(pg){var n=0;pgEach(pg.s[0].s,function(){n++});return n}
  function pcCt(n){return n+(n===1?' block':' blocks')}
  function pcPic(pg,box,k,mh){try{pgxPic({v:1,s:[pg.s[0]].concat(pg.s.slice(1))},box);var sv=$('svg.blocklySvg',box),g=[].slice.call(sv.children),q=g[0].getBBox(),w=q.width+8,h=q.height+8;
      // only the row itself; the own blocks that travel with it are counted in no picture
      g.slice(1).forEach(function(x){x.remove()});var z=Math.min(k,(box.clientWidth||200)/w,mh?mh/h:9);z=Math.max(z,.3);sv.setAttribute('viewBox',[0,0,w,h].join(' '));sv.setAttribute('width',Math.floor(w*z));sv.setAttribute('height',Math.ceil(h*z))}catch(e){box.textContent='';try{mk6Err('Pieces',String(e&&e.message||e))}catch(_){}}}
  function pcSave(b){var r=pcRows(b),all=r.l.length,n=all,L=store.prefs.pcs;if(!all) return;if(L.length>=PC_MAX){toast('There are '+PC_MAX+' pieces already. Hold one in Mine to delete it.',4000);return}
    var s=qSheet('Save as piece','qsd pcsh'),bt=function(d,t){return '<button type="button" data-d="'+d+'" aria-label="'+t+'">'+pgeI(d>0?'plus':'minus')+'</button>'};
    s.in.innerHTML='<input class="pgn-t" type="text" maxlength="20" autocomplete="off" aria-label="Name" placeholder="Name, such as Dig">'+(all>1?'<p class="pcs-l">How many blocks, from the one you held</p><div class="pgn-v">'+bt(-1,'Fewer')+'<label class="pcs-n"></label>'+bt(1,'More')+'</div>':'')+'<div class="pgi-x pge" aria-hidden="true"></div>';
    var i=$('input',s.in),bx=$('.pgi-x',s.in),paint=function(){var e=$('.pcs-n',s.in);if(e){e.textContent=n+' of '+all;$('[data-d="-1"]',s.in).disabled=n<2;$('[data-d="1"]',s.in).disabled=n>=all}bx.innerHTML='';pcPic(pcPg(r,n),bx,.7)};if(all>1) s.sh.classList.add('two');
    s.in.addEventListener('click',function(e){var x=e.target.closest('[data-d]');if(!x) return;n=Math.max(1,Math.min(all,n+ +x.getAttribute('data-d')));feedback('tick');paint()});
    $('.pgn-ok',s.sh).textContent='Save';i.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Enter') i.blur()});
    s.show(function(){var m=qName(i.value);if(!m){s.err('Type a name first.');return}if(L.some(function(x){return x.n.toLowerCase()===m.toLowerCase()})){s.err('There is already one with that name.');return}
      L.push({id:uid(),n:m,pg:pcPg(r,n)});save();s.close();feedback('ok');PGL.pc=true;pcPut(true);toast('\u201c'+m+'\u201d is in Mine \u203a Pieces, for every model. Hold it there to rename or delete it.',4500)});paint()}
  function pcAdd(x){var ws=PGE.ws;if(!ws||S.play&&S.play.seq===PGE.q.id) return;if(ws.remainingCapacity()<pgCount(x.pg)){toast('This program is full. Delete a block first.');return}
    feedback('ok');var E=Blockly.Events,g=E.getGroup();E.setGroup(true);
    try{var have=qDfs().map(function(d){return d.id}),y=qLow()+34,pg=JSON.parse(JSON.stringify(x.pg)),b;pg.s=pg.s.filter(function(k){return k.h!==4||have.indexOf(k.id)<0});
      var j=pgeJson(pg).blocks.blocks;j.slice(1).forEach(function(k,i){k.x=10;k.y=y+900*(i+1);Blockly.serialization.blocks.append(k,ws,{recordUndo:true})});
      j[0].x=10;j[0].y=y;b=Blockly.serialization.blocks.append(j[0],ws,{recordUndo:true});pgeAttach(b,E.getGroup())}
    finally{E.setGroup(g)}pgeSave()}
  function pcHold(x){var L=store.prefs.pcs,s=qSheet(x.n,'qsd pcsh'),bn=function(i,t,f){var b=document.createElement('button');b.type='button';b.className='btn pcs-b';b.innerHTML=pgeI(i)+'<span></span>';$('span',b).textContent=t;b.addEventListener('click',function(){s.close();f()});s.in.appendChild(b)};
    bn('pencil','Rename',function(){qNameSheet('Rename piece',x.n,L.map(function(k){return k.n}),function(n){x.n=n;save();pcPut(true)})});
    bn('trash','Delete',function(){var i=L.indexOf(x);if(i<0) return;L.splice(i,1);save();pcPut(true);undoToast('Piece \u201c'+x.n+'\u201d deleted',function(){store.prefs.pcs.splice(i,0,x);save();pcPut(true)})});s.show(s.close)}
  function pcOn(){return !!PGE.ws&&PGL.open&&PGL.cat===7}
  // the two tabs, and the pieces as pictures; again only when something about them changed
  function pcPut(re){var el=PGE.el;if(!el) return;var d=$('.pc-p',el),on=pcOn(),k;if(on!==!!PGL.pm||re&&on){PGL.pm=on;pglPut();var f=PGE.ws&&PGE.ws.getFlyout();if(f&&f.isVisible()) f.reflow()}
    el.classList.toggle('pcs',on&&!!PGL.pc);if(!on){if(d) d.remove();return}
    if(!d){d=document.createElement('div');d.className='pc-p';d.innerHTML='<div class="pc-s" role="tablist"><button type="button" role="tab">Blocks</button><button type="button" role="tab">Pieces</button></div><div class="pc-l"></div>';
      [].forEach.call(d.querySelectorAll('.pc-s button'),function(b,i){b.addEventListener('click',function(){if(!!PGL.pc===!!i) return;feedback('tick');PGL.pc=!!i;pcPut(true)})});
      var tm,at,hd=0,off=function(){clearTimeout(tm)},pick=function(e){var c=e.target.closest('.pc-c');return c&&store.prefs.pcs.filter(function(x){return x.id===c.dataset.id})[0]},l=$('.pc-l',d);
      l.addEventListener('pointerdown',function(e){var x=pick(e);off();hd=0;at=[e.clientX,e.clientY];if(x) tm=setTimeout(function(){hd=1;pgeOwn();pcHold(x)},550)});l.addEventListener('pointermove',function(e){if(at&&Math.hypot(e.clientX-at[0],e.clientY-at[1])>10) off()});
      ['pointerup','pointercancel','scroll'].forEach(function(k){l.addEventListener(k,off)});l.addEventListener('contextmenu',function(e){e.preventDefault()});l.addEventListener('click',function(e){var x=pick(e);off();if(x&&!hd) pcAdd(x)});el.appendChild(d)}
    var g=PGL.g.pc;['left','top','width','height'].forEach(function(q,i){d.style[q]=g[i]+'px'});[].forEach.call(d.querySelectorAll('.pc-s button'),function(b,i){b.setAttribute('aria-selected',!!PGL.pc===!!i)});
    var l=$('.pc-l',d);l.hidden=!PGL.pc;k=PGL.pc?[PGE.land,g.join(),C.ch.map(function(c){return c.name}).join('|'),store.prefs.pcs.map(function(x){return x.id+x.n}).join()].join('#'):'';if(!PGL.pc||l._k===k) return;l._k=k;l.innerHTML='';
    if(!store.prefs.pcs.length){l.innerHTML='<p class="pc-e">Hold a block in your program and tap \u201cSave as piece\u201d. The piece then stands here for every program and model.</p>';return}
    store.prefs.pcs.forEach(function(x){var b=document.createElement('button'),n=pcN(x.pg);b.type='button';b.className='pc-c';b.dataset.id=x.id;b.setAttribute('aria-label','Add '+x.n+', '+pcCt(n));b.innerHTML='<b><span></span><small>'+(PGE.land?pcCt(n):n)+'</small></b><div class="pgi-x pge" aria-hidden="true"></div>';$('span',b).textContent=x.n;l.appendChild(b);pcPic(x.pg,$('.pgi-x',b),.46,PGE.land?0:l.clientHeight-46)})}

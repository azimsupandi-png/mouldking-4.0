  /* ---------- build 372 (Azim: "1 hingga 4"): the search button of the block editor, and one port changed in the whole program ---------- */
  // ---- search: every block that the groups along the bottom offer, by name, by its own words and by what it does ----
  // the kind of a block and its first choice (count +1 and count −1 are two entries); the last three used come first
  var FDK='mk6pgUsed',FD={tm:0};
  function fdKey(j){return j.type+(j.fields&&/^(q_(op|cmp|and|msg|endt|vsee|lsee)|p_cadd)$/.test(j.type)?':'+(j.fields.O!=null?j.fields.O:j.fields.V!=null?j.fields.V:''):'')}
  function fdUsed(k){var l=[];try{l=JSON.parse(localStorage.getItem(FDK)||'[]')}catch(_){}l=Array.isArray(l)?l.filter(function(x){return typeof x==='string'}):[];
    if(k){l=[k].concat(l.filter(function(x){return x!==k})).slice(0,3);try{localStorage.setItem(FDK,JSON.stringify(l))}catch(_){}}return l}
  // empty boxes give the (i) page's sentence nothing to say here, so these say it in general; two ways to broadcast get their own names
  var FDW={add:'Adds two numbers',subtract:'Takes one number from another',multiply:'Multiplies two numbers',divide:'Divides one number by another','greater than':'Is true when the first is more than the second','less than':'Is true when the first is less than the second','equal to':'Is true when the two are the same','sqrt of':'The square root of a number, and other sums'};
  function fdWord(b,o){var w=/^q_(op|cmp|fn)$/.test(b.type)&&FDW[o.n];if(w) return {n:o.n,w:w};if(b.type==='q_msg'&&b.getFieldValue('O')==='1') return {n:'broadcast and wait',w:'Sends a message and waits until those scripts have ended'};return o}
  // [{j the block as the group offers it, k key, g group, n name, w what it does, x its words, ic, co, off: why it cannot be used}]
  function fdAll(){var ws=PGE.ws,B=Blockly,out=[],seen={},E=B.Events,hw,cats=ws.options.languageTree.contents;
    var get=function(c){return c.custom?ws.getToolboxCategoryCallback(c.custom)(ws):c.contents};
    E.disable();try{hw=new B.Workspace();cats.forEach(function(c,i){get(c).forEach(function(j){
        if(j.kind==='button'&&j.callbackkey==='qdf'){out.push({def:1,k:'q_def',g:c.name,n:'define your block',w:'Give a row of blocks a name, then use it as one block',x:'make a block',ic:PGCAT[i][2],co:PGK[PGCAT[i][1]]});return}
        if(j.kind!=='block') return;var k=fdKey(j)+(/^q_(call|var|list|arg|argb)$/.test(j.type)?':'+JSON.stringify(j.extraState&&j.extraState.id||j.fields):'');if(seen[k]) return;seen[k]=1;
        var s=JSON.parse(JSON.stringify(j));delete s.kind;var off=!!(s.disabledReasons&&s.disabledReasons.length);delete s.disabledReasons;
        var b=B.serialization.blocks.append(s,hw),o=fdWord(b,pgiOf(b)||{n:j.type,w:''}),x=[],im=null;b.inputList.forEach(function(p){p.fieldRow.forEach(function(f){if(f.ic_&&!im) im=f;else if(f instanceof B.FieldLabel||f.EDITABLE) x.push(f.getText())})});
        out.push({j:s,k:fdKey(j),g:c.name,n:/^q_(call|var|list|arg|argb)$/.test(j.type)?x.join(' '):o.n,w:off?'Needs '+(j.type==='p_servo'||j.type==='q_srv'?'a servo':'a LEGO hub'):o.w.replace(/\.$/,''),x:x.join(' '),ic:im?im.ic_:PGCAT[i][2],co:PGK[PGCAT[i][1]],off:off});b.dispose()})})}
    finally{if(hw) hw.dispose();E.enable()}return out}
  function fdFind(l,q){var t=q.toLowerCase().split(/\s+/).filter(Boolean);if(!t.length) return l;var a=[],b=[];l.forEach(function(e){var n=e.n.toLowerCase(),all=(e.n+' '+e.x+' '+e.w+' '+e.g).toLowerCase();if(t.every(function(x){return n.indexOf(x)>=0})) a.push(e);else if(t.every(function(x){return all.indexOf(x)>=0})) b.push(e)});var p=function(e){var n=e.n.toLowerCase(),z=q.trim().toLowerCase();return n===z?0:n.indexOf(z)===0?1:2};return a.map(function(e,i){return [p(e),i,e]}).sort(function(x,y){return x[0]-y[0]||x[1]-y[1]}).map(function(x){return x[2]}).concat(b)}
  function fdMark(n,q){var t=q.trim().toLowerCase(),i=t?n.toLowerCase().indexOf(t):-1;return i<0?tkEsc(n):tkEsc(n.slice(0,i))+'<u>'+tkEsc(n.slice(i,i+t.length))+'</u>'+tkEsc(n.slice(i+t.length))}
  function fdOpen(){if(!PGE.ws||document.querySelector('.pk-ov')) return;pgeOwn();feedback('tap');pkClose();PGE.ws.hideChaff();var tb=PGE.ws.getToolbox();if(tb) tb.clearSelection();
    var l=fdAll(),ov=document.createElement('div'),pl=pgeI('plus');ov.className='pk-ov';
    ov.innerHTML='<div class="pk-sh fd-sh" role="dialog" aria-modal="true" aria-label="Add a block"><div class="pk-gr" aria-hidden="true"></div><h3>Add a block</h3><label class="v2-search"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30" aria-label="Search the blocks"></label><div class="pk-list"></div></div>';
    var sh=ov.firstChild,inp=$('input',sh),bx=$('.pk-list',sh),close=function(){ov.remove()};inp.placeholder='Search '+l.length+' blocks\u2026';
    var row=function(e,q){return '<button type="button" class="pk-it fd-i" data-i="'+l.indexOf(e)+'"'+(e.off?' disabled':'')+'><i style="--c:'+e.co+'">'+pgeI(e.ic)+'</i><span><b>'+fdMark(e.n,q)+'</b><small>'+tkEsc(e.w)+'</small></span>'+(e.off?'':'<em>'+pl+'</em>')+'</button>'},gh=function(t){return '<div class="pk-gh">'+t+'</div>'};
    var paint=function(){var q=inp.value,f=fdFind(l,q),h='';if(!q.trim()){var u=fdUsed().map(function(k){return l.filter(function(e){return e.k===k&&!e.off})[0]}).filter(Boolean);if(u.length) h=gh('Used last')+u.map(function(e){return row(e,'')}).join('')+gh('All blocks')}
      bx.innerHTML=h+f.map(function(e){return row(e,q)}).join('')||'<p class="fd-no">No block with \u201c'+tkEsc(q.trim())+'\u201d. Try another word, such as wait, light or repeat.</p>';bx.scrollTop=0};
    inp.addEventListener('input',paint);inp.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Enter') inp.blur()});
    bx.addEventListener('click',function(e){var b=e.target.closest('.fd-i');if(!b||b.disabled) return;var x=l[+b.getAttribute('data-i')];close();if(x.def) qDefEd();else fdAdd(x)});
    ov.addEventListener('click',function(e){if(e.target===ov) close()});document.body.appendChild(ov);paint();winX(sh,close);winOpen(ov,close)}
  // the block goes where a tap in the list of its group puts it: at the end of the program, or into an empty place
  function fdAdd(e){var ws=PGE.ws;if(!ws) return;feedback('ok');if(ws.isCapacityAvailable&&!ws.isCapacityAvailable({})){toast('This program is full. Delete a block first.');return}
    var E=Blockly.Events,g=E.getGroup();E.setGroup(true);
    try{var low=0;ws.getTopBlocks(false).forEach(function(x){low=Math.max(low,x.getRelativeToSurfaceXY().y+x.getHeightWidth().height)});var j=JSON.parse(JSON.stringify(e.j));j.x=10;j.y=low+34;
      var b=Blockly.serialization.blocks.append(j,ws,{recordUndo:true});pgeAttach(b,E.getGroup());if(b.outputConnection&&!b.getParent()&&(b.outputConnection.getCheck()||[]).indexOf('Boolean')>=0) toast('Drag it into if, until, repeat until or when.',3000)}
    finally{E.setGroup(g)}}
  // the button: in the corner of the canvas; when a block or the open list lies there it moves to the bar, so it never covers anything
  function fdBtn(el){var b=document.createElement('button');b.type='button';b.className='pge-find';b.hidden=true;b.setAttribute('aria-label','Search the blocks');b.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>';b.addEventListener('click',fdOpen);el.appendChild(b);FD.b=b}
  function fdSoon(){clearTimeout(FD.tm);FD.tm=setTimeout(fdPut,140)}
  function fdPut(){var el=PGE.el,ws=PGE.ws,b=FD.b;if(!el||!b) return;if(!ws||CL.q||el.classList.contains('on')){b.hidden=true;el.classList.remove('fd-bar');return}
    if(ws.isDragging()){fdSoon();return}
    var w=$('.pge-ws',el).getBoundingClientRect(),t=$('.blocklyToolbox',el),tr=t&&t.getBoundingClientRect(),f=ws.getFlyout(),fr=f&&f.isVisible()&&$('.blocklyToolboxFlyout',el),x=w.right-14-56,y=(PGE.land||!tr?w.bottom:tr.top)-14-56,
      hit=function(r){return r&&r.right>x-4&&r.left<x+60&&r.bottom>y-4&&r.top<y+60},on=y<w.top+4||hit(fr&&fr.getBoundingClientRect())||ws.getAllBlocks(false).some(function(k){var p=k.getSvgRoot()&&k.getSvgRoot().querySelector(':scope > .blocklyPath');return !!p&&p.getClientRects().length>0&&hit(p.getBoundingClientRect())});
    var top=$('.pge-top',el);el.classList.toggle('fd-bar',on);if(on&&PGE.land){if(b.parentNode!==top) top.insertBefore(b,$('.pge-pa',top))}else if(b.parentNode!==el) el.appendChild(b);
    if(on){b.style.left=b.style.top=''}else{var q=el.getBoundingClientRect();b.style.left=Math.round(x-q.left)+'px';b.style.top=Math.round(y-q.top)+'px'}b.hidden=false}

  // ---- one port changed in every block of the program (hold "when tapped" > Change ports) ----
  // [{c, sen, bs blocks, fs fields}]: a sensor port and a motor on the same letter are two rows
  function ppList(){var m={},o=[];if(!PGE.ws) return o;PGE.ws.getAllBlocks(true).forEach(function(b){if(b.isInsertionMarker()) return;['C','J'].forEach(function(n){var f=b.getField(n);if(!f||!f.EDITABLE) return;var l=[],sen=f.ttl==='Sensor port';
      if(n==='J'){try{l=JSON.parse(f.getValue()).map(function(e){return e[0]})}catch(_){}}else if(/^\d+$/.test(f.getValue())&&f.t_==='ch') l=[+f.getValue()];
      l.forEach(function(c){var k=(sen?'s':'c')+c,r=m[k];if(!r){r=m[k]={c:c,sen:sen,bs:[],fs:[],to:c};o.push(r)}if(r.bs.indexOf(b)<0) r.bs.push(b);if(r.fs.indexOf(f)<0) r.fs.push(f)})})});
    return o.sort(function(a,b){return (a.sen?1:0)-(b.sen?1:0)||a.c-b.c})}
  function ppName(r,c){return r.sen?tagOf(c)+' sensor':tagOf(c)+' '+tkName(c)}
  // only ports that every one of these blocks can take, as in their own lists
  function ppOpts(r){var l=null;r.fs.forEach(function(f){var a=(f.name==='J'?pgeMot():f.getOptions(false)).map(function(q){return +q[1]}).filter(function(c){return c>=0});l=l?l.filter(function(c){return a.indexOf(c)>=0}):a});l=l||[];if(l.indexOf(r.c)<0) l.unshift(r.c);return l}
  function ppBlocks(n){return n+(n===1?' block':' blocks')}
  function ppOpen(){var L=ppList();if(!L.length) return;pgeOwn();feedback('tap');pkClose();var ov=document.createElement('div');ov.className='pk-ov';
    ov.innerHTML='<div class="pk-sh pgn cp-sh" role="dialog" aria-modal="true" aria-label="Ports in this program"><div class="pk-gr" aria-hidden="true"></div><h3>Ports in this program</h3><p class="cp-p">Pick another port here. Every block that uses it changes at once.</p><div class="cp-l"></div><p class="qs-e" role="alert"></p><button type="button" class="pgn-ok" disabled></button></div>';
    var sh=ov.firstChild,ok=$('.pgn-ok',sh),bx=$('.cp-l',sh),er=$('.qs-e',sh),close=function(){ov.remove()},ch=function(){return L.filter(function(r){return r.to!==r.c})},
      cnt=function(){var s=[];ch().forEach(function(r){r.bs.forEach(function(b){if(s.indexOf(b)<0) s.push(b)})});return s.length};
    var paint=function(){er.textContent='';L.forEach(function(r){var x=r.to!==r.c;r.b.classList.toggle('y',x);$('span',r.b).textContent=x?ppName(r,r.to):tagOf(r.c)+' stays';r.b.setAttribute('aria-label',ppName(r,r.c)+': '+(x?'changes to '+ppName(r,r.to):'stays'))});
      var n=cnt();ok.disabled=!n;ok.textContent=n?'Change '+ppBlocks(n):'Change blocks'};
    L.forEach(function(r){var d=document.createElement('div');d.className='cp-r';d.innerHTML='<span class="cp-n"><b></b><small></small></span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg><button type="button" class="cp-b"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9h12l-6 7z"/></svg></button>';
      $('b',d).textContent=ppName(r,r.c);$('small',d).textContent=ppBlocks(r.bs.length);r.b=$('.cp-b',d);bx.appendChild(d);
      r.b.addEventListener('click',function(){var s=document.createElement('select');s.setAttribute('aria-label',ppName(r,r.c));ppOpts(r).forEach(function(c){var o=document.createElement('option');o.value=String(c);o.textContent=tagOf(c)+' \u00b7 '+(r.sen?'sensor':tkName(c));s.appendChild(o)});s.value=String(r.to);
        s.addEventListener('change',function(){r.to=+s.value;paint()});feedback('tap');pkOpen(s)})});
    ok.addEventListener('click',function(){var n=cnt(),c=ch(),e=PGE.ws&&n?ppDo(L):'';if(e){er.textContent=e;feedback('warn');return}close();if(!n) return;feedback('ok');
      toast(c.length===1?ppName(c[0],c[0].c)+' changed to '+ppName(c[0],c[0].to)+' in '+ppBlocks(n)+'. Undo puts it back.':c.length+' ports changed in '+ppBlocks(n)+'. Undo puts them back.',5000)});
    ov.addEventListener('click',function(e){if(e.target===ov) close()});document.body.appendChild(ov);paint();winX(sh,close);winOpen(ov,close)}
  // all of it is one step for Undo; two ports can also trade places. Gives back why it cannot be done, or ''
  function ppDo(L){var to={},set=[],bad='';L.forEach(function(r){to[(r.sen?'s':'c')+r.c]=r.to});
    L.forEach(function(r){r.fs.forEach(function(f){if(set.some(function(q){return q[0]===f})) return;if(f.name!=='J'){if(r.to!==r.c) set.push([f,String(r.to)]);return}
      var j=JSON.parse(f.getValue()).map(function(e){var x=e.slice();x[0]=to['c'+e[0]];return x}),s=j.map(function(e){return e[0]});if(s.some(function(c,i){return s.indexOf(c)!==i})) bad='A drive block needs a port of its own for each motor. Pick two different ports.';if(JSON.stringify(j)!==f.getValue()) set.push([f,JSON.stringify(j)])})});
    if(bad) return bad;var E=Blockly.Events,g=E.getGroup();E.setGroup(true);try{set.forEach(function(q){q[0].setValue(q[1])})}finally{E.setGroup(g)}return ''}

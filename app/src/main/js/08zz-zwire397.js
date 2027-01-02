  /* ---------- build 397 (Azim, Jan 2, main problem 8): Hub wiring ----------
     A tap on a port stepped through eleven parts, one at a time and only one way round; and a model whose board drives five ports still said "Nothing" on all of them.
     Now a tap opens the parts as pictures, and an empty wiring page offers to fill in what the board already knows. */
  function wrPartList(k,cur,parts,tag,set){var o=b7Sheet('What is plugged into '+tag+'?'),g=nwEl('div','wp-g');
    parts.forEach(function(t){var b=nwEl('button','wp-b'+(t===cur?' on':''));b.type='button';b.setAttribute('aria-pressed',String(t===cur));b.innerHTML=t?'<img src="img/pf/'+t+'.webp" alt="">':'<i aria-hidden="true">\u2205</i>';b.appendChild(nwEl('b','',t?PARTS397[t]:'Nothing'));b.addEventListener('click',function(){o.close();feedback('ok');set(t)});g.appendChild(b)});o.in.appendChild(g)}
  window.mk6WrParts=wrPartList;
  var PARTS397={m:'Motor M',l:'Motor L',xl:'Motor XL',bg:'Buggy motor',sv:'Servo',lt:'LED lights',mk_m:'MK Motor M',mk_l:'MK Motor L',mk_xl:'MK Motor XL',mk_sv:'MK Servo',lg_m:'LEGO Motor M',lg_l:'LEGO Motor L',lg_xl:'LEGO Motor XL',lg_cd:'Colour & distance sensor'};
  // what the board says about its ports: a light is a light, a channel called Steering is a servo, the rest are motors
  function wrGuess(){var G={};(C.board||[]).forEach(function(it){chRoles(it).forEach(function(r){var i=chGet(it,r.k);if(!(i>=0)||!isActive(i)||G[i]||isBuiltIn(i)) return;var c=C.ch[i],lg=isLego((i/PER)|0);G[i]=c.kind==='light'||it.k==='l'?(lg?'':'lt'):/steer/i.test(c.name||'')||it.k==='st'?(lg?'lg_l':'mk_sv'):lg?'lg_l':'mk_l'})});return G}
  function wrFill(){var pf=C.pf||[],G=wrGuess(),K=Object.keys(G).filter(function(i){return G[i]}),any=activeIdx().some(function(i){return pf[i]});return !any&&K.length&&!(C.pfno)?{G:G,K:K}:null}
  function wrFillPaint(){var tb=$('#wrTabs');if(!tb) return;var f=V2.v==='h-wire'?wrFill():null,e=$('#wrFill');if(!e){if(!f) return;e=nwEl('div','wr-fill');e.id='wrFill';e.innerHTML='<p><b></b><small>To change one later, tap the port, then its picture.</small></p>';
      e.appendChild(b7Btn('','No',function(){C.pfno=1;save();feedback('tap');wrFillPaint()}));e.appendChild(b7Btn('pri','Fill in',function(){var q=wrFill();if(!q) return;if(!Array.isArray(C.pf)) C.pf=[];while(C.pf.length<NMAX) C.pf.push('');q.K.forEach(function(i){C.pf[i]=q.G[i]});save();feedback('ok');toast(q.K.length+' ports filled in. To change one, tap the port, then its picture.',4000);wrFillPaint()}));tb.parentNode.insertBefore(e,tb)}
    if(e.hidden===!!f) e.hidden=!f;if(f) v2T(e.querySelector('b'),'Your board uses '+f.K.length+(f.K.length===1?' port':' ports')+'. Fill in the parts for you?')}
  uiEvery(function(){if(V2.v==='h-wire') wrFillPaint()},300);

  /* ---------- build 357: the other controls stay awake while a program runs, pause, and why a program stopped ----------
     S.play.fr   this program lets every channel it does not use be driven as usual (chip "Other controls: Awake")
     S.play.own  {channel: 1} the channels the program uses, with those of the programs it runs
     A recording, a timeline or a program set to Asleep locks every channel, as before. */
  var REV0={},SKIPKEEP=false,BDMK='';
  function pgOwn(R){var o={},add=function(pg){pgChans(pg).forEach(function(c){o[c]=1})};add({s:R.th.map(function(t){return {h:1,s:t.st[0].l}}).concat(R.wh.map(function(w){return {h:2,s:w.s}}),R.rc.map(function(w){return {h:2,s:w.s}}),Object.keys(R.df).map(function(k){return {h:2,s:R.df[k].s}}))});Object.keys(R.sub).forEach(function(k){add(R.sub[k])});return o}
  // every control is locked (a recording, a timeline, a program set to Asleep)
  function plkA(){return !!S.play&&!S.play.fr}
  // channel i belongs to what is playing now
  function plkC(i){var p=S.play;return !!p&&(!p.fr||!!p.own[i])}
  function pgFree(i){return !!S.play&&!plkC(i)}
  function wChans(it){var o=[];if(!it) return o;chRoles(it).forEach(function(r){var v=chGet(it,r.k);if(v>=0&&o.indexOf(v)<0) o.push(v)});
    [it.pc].concat(Array.isArray(it.cs)?it.cs:[]).forEach(function(v){if(typeof v==='number'&&v>=0&&o.indexOf(v)<0) o.push(v)});return o}
  // widget it is locked: one of its channels is used by what is playing
  function plk(it){var p=S.play;return !!p&&(!p.fr||wChans(it).some(function(c){return !!p.own[c]}))}
  function plkEl(e){if(!S.play) return false;if(!S.play.fr) return true;var w=(bdW||[]).filter(function(x){return x.el&&x.el.contains(e)})[0];return !!w&&plk(w.it)}
  // what a program writes to a channel: only its own channels while the others are awake
  function pgOut(p,i,v){if(p.fr&&!p.own[i]) return;setT(i,v,false,true)}
  function pgZeroFree(){if(!S.play){zeroAll();return}for(var i=0;i<NMAX;i++) if(pgFree(i)){delete RAMP[i];delete CRZ.v[i];unlockCh(i);CRZ.skip=true;setT(i,0,false);CRZ.skip=false;rt.o[i]=0}}

  // ---- pause: the program's time stands still. Motors go to 0, a servo keeps its place, a light keeps its light ----
  function pgHoldV(p,i){var R=p.pg,a=R.act[i],T=(p.paused-p.start)/1000*R.sp;
    if(!isActive(i)) return 0;
    if(tkLight(i)||(a&&a.sv!=null)) return p.paused<p.start?0:pgVal(R,i,T);
    return pgSvR(i)?p.keep[i]||0:0}
  function pgHold(p,now){p.seen=now;for(var i=0;i<NMAX;i++) pgOut(p,i,pgHoldV(p,i));pgtPaint();pgBar()}
  function pgPause(){var p=S.play;if(!p||!p.pg||p.paused) return false;var now=performance.now(),R=p.pg;
    p.paused=now;p.keep=rt.t.slice();
    // a LEGO motor turning by degrees stops on the way; Go on turns only what is left
    R.turns.forEach(function(t){if(t.st) pgTurnAsk(t,0);if(t.st!==2) t.p0=null;t.st=0;t.on=0;t.a.p=0});
    pgHold(p,now);last=null;paintRec();return true}
  function pgGoOn(){var p=S.play;if(!p||!p.pg||!p.paused) return false;var now=performance.now(),R=p.pg,d=now-p.paused,inf=null;R.sb=null;
    p.start+=d;Object.keys(R.hot).forEach(function(k){R.hot[k]+=d});p.paused=0;p.seen=now;R.tw=0;
    R.turns=R.turns.filter(function(t){if(t.p0==null) return true;
      if(!inf) try{inf=JSON.parse(NB.hubInfo()||'[]')}catch(_){inf=[]}
      var h=inf[hallIdx(t.c)],q=h&&Array.isArray(h.pos)?h.pos[t.c%PER]:null;if(q==null) return true;
      var left=Math.round(Math.abs(t.v)-Math.abs(q-t.p0));t.p0=null;if(!t.v0) t.v0=t.v;
      if(left<3){if(R.act[t.c]===t.a) delete R.act[t.c];t.th.at=R.T;return false}
      t.v=t.v<0?-left:left;return true});
    last=null;paintRec();return true}
  function pgPauseTog(){return S.play&&S.play.paused?pgGoOn():pgPause()}
  window.mk6PgPause=pgPauseTog;

  // ---- the last run of each program: how it ended, kept on this phone ----
  var RUNK='mk6runs';
  function runAll(){try{var o=JSON.parse(localStorage.getItem(RUNK)||'{}');return o&&typeof o==='object'?o:{}}catch(_){return {}}}
  function runSig(pg){var s=JSON.stringify(pg),h=5381;for(var i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0;return h}
  function runNote(p,why){if(!p.pg||!p.seq||p.test) return;
    try{var now=performance.now(),el=(p.paused||now)-p.start,n=why[2],R=p.pg,q=pgBy(p.seq);if(!q) return;
      if(why[0]==='fault'&&n==null&&el>=0) n=pgNow(R,el/1000*R.sp,now).ids[0];
      var r={at:Date.now(),k:why[0],w:String(why[1]||'').replace(/\.$/,'').slice(0,160),s:Math.round(Math.max(0,why[0]==='ok'?R.end/R.sp*1000:el)/100)/10,sg:runSig(JSON.parse(R.sig))};
      if(n!=null) r.n=n;if(why[3]) r.no=1;if(p.preview) r.pv=1;
      var a=runAll(),o={};store.profiles.forEach(function(f){if(a[f.id]) o[f.id]=a[f.id]});var m=o[store.active]||(o[store.active]={}),k={};
      (C.seq||[]).forEach(function(x){if(m[x.id]) k[x.id]=m[x.id]});k[p.seq]=r;o[store.active]=k;localStorage.setItem(RUNK,JSON.stringify(o));
      setTimeout(function(){try{if(!sqMenuEl) sqPaint()}catch(_){}},0)
    }catch(e){mk6Err('Last run',e)}}
  function runLast(id){var m=runAll()[store.active],r=m&&m[id];return r&&typeof r==='object'&&typeof r.w==='string'?r:null}
  function runSec(s){return s<60?(+s||0).toFixed(1)+' s':fmtTime(s*1000)}
  function runTx(r){return (r.k==='ok'?'Ran to the end, '+runSec(r.s):r.no?'Did not start: '+r.w:'Stopped at '+runSec(r.s)+': '+r.w)+(r.pv?' (preview, no hub)':'')}
  // a program that needs a hub left out with "Drive without Hub n" does not start
  function pgSkipWhy(pg,nd){if(!S.skip) return '';var l=pgChans(pg);pgMain(pg).forEach(function(k){pgEach(k.s,function(q){var u=q.t==='prog'&&pgBy(q.id);if(u) l=l.concat(pgChans(pgOf(u)))})});
    nd.sen.forEach(function(x){if(x[1]>=0) l.push(x[1])});var c=l.filter(function(i){return hubSkip((i/PER)|0)})[0];
    return c==null?'':'Hub '+(((c/PER)|0)+1)+' is off, and this program uses it.'}

  // ---- what a widget says while it cannot be used: "Hub 3 is off", or "Program" on the ones a running program holds ----
  function bdMarks(){var p=S.play&&S.play.fr?Object.keys(S.play.own).join():'',k=(window.__bdGen||0)+'|'+(S.skip?Object.keys(S.skip).join():'')+'|'+p;
    if(k===BDMK) return;BDMK=k;
    (bdW||[]).forEach(function(w){var it=w.it;if(!w.el||!it) return;var ch=wChans(it),off=S.skip&&ch.length&&ch.every(function(c){return hubSkip((c/PER)|0)}),own=!off&&p&&plk(it),t=w.el.querySelector(':scope > .b7-tag');
      w.el.classList.toggle('b7-off',!!off);w.el.classList.toggle('b7-own',!!own);
      if(!off&&!own){if(t) t.remove();return}
      if(!t){t=document.createElement('span');w.el.appendChild(t)}
      t.className='b7-tag '+(off?'off':'own');t.innerHTML=off?'':pgeI('puzzle');t.appendChild(document.createTextNode(off?'Hub '+(((ch[0]/PER)|0)+1)+' is off':'Program'))})}

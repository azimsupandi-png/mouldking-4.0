  /* ---------- build 359: values in programs (Azim: "Integrate all scratch code 3.0 ke dalam app mk6") ----------
     Blocks that hold other blocks: numbers, text, yes/no, variables, lists, messages and your own blocks.
     One table (qT) describes every new block: its words, its boxes, how it is saved. The editor, cleaning and copying read it.
     A value is a number, a text, or {k:kind, ...}. Kinds with a yes/no answer are conditions, beside tilt, dist, col, cnt, stk and lean.
     A new step keeps its values in w = {a:value, b:value...}; n = the name of a variable, list, message or own block.
     New stacks: h:3 "when I receive" {m}, h:4 "define" {id, n, a:[{i, n, k: n number, t text, b yes/no}]}.
     pg.va and pg.li hold the names of the variables and lists. Every run starts with variables at 0 and lists empty.
     Parts of a row in the table: 'words', {i:input, s: n % s d t b, v:first value}, {f:'o', l:[[words, value]], t:title}, {n:'n', of:va li ms ar ab},
     {c:mot all sen srv}, {j:1} the joystick, {p:power box}, '\n' a new line. */
  var Q_LEN=200,Q_LIST=500;
  // the gamepad's buttons, by their number; 8 (E-Stop) and 9 (release) keep their own job and cannot be used. 99 = any other button
  function qKeysL(){return [['A \u2715','0'],['B \u25cb','1'],['X \u25a1','2'],['Y \u25b3','3'],['L1','4'],['R1','5'],['L2','6'],['R2','7'],['up','12'],['down','13'],['left','14'],['right','15'],['L3','10'],['R3','11'],['any','99']]}
  var QKEYS=qKeysL();
  function qT(){if(qT.t) return qT.t;
    var LR=[['left/right','0'],['forward/back','1']],T={
      // ---- steps ----
      q_msg:{t:'msg',g:'start',ic:'radio',p:['broadcast',{n:'n',of:'ms'},{f:'o',l:[['and go on','0'],['and wait','1']],t:'After sending'}]},
      q_set:{t:'vset',g:'motor',ic:'rotate-cw',p:['keep',{c:'all'},{i:'a',s:'%',v:60}]},
      q_run:{t:'vrun',g:'motor',ic:'cog',p:[{c:'mot'},{i:'a',s:'%',v:60},{i:'b',s:'s',v:2}]},
      q_drv:{t:'vdrv',g:'motor',ic:'car',p:[{j:1},{f:'o',l:[['forward','0'],['back','1'],['turn left','2'],['turn right','3']],t:'Drive'},'\n',{i:'a',s:'%',v:60},{i:'b',s:'s',v:2}]},
      q_turn:{t:'vturn',g:'motor',ic:'rotate-cw',p:['turn',{c:'mot'},{i:'a',s:'d',v:90},{p:40}]},
      q_srv:{t:'vsrv',g:'motor',ic:'servo',p:['servo',{c:'srv'},'to',{i:'a',s:'d',v:45}]},
      q_wait:{t:'vwait',g:'flow',ic:'timer',p:['wait',{i:'a',s:'s',v:1}]},
      q_rep:{t:'vrep',g:'flow',ic:'repeat',p:['repeat',{i:'a',s:'n',v:10},'times'],S:1},
      q_endt:{t:'endt',g:'flow',ic:'flag',p:['stop',{f:'o',l:[['this script','1'],['other scripts','2']],t:'Stop'}]},
      q_ask:{t:'ask',g:'sense',ic:'ask',p:['ask',{i:'a',s:'t',v:'How fast?'},'and wait']},
      q_tmr:{t:'tmr0',g:'sense',ic:'alarm',p:['reset timer']},
      q_vset:{t:'var',g:'data',p:['set',{n:'n',of:'va'},'to',{i:'a',s:'t',v:'0'}]},
      q_vadd:{t:'vadd',g:'data',p:['change',{n:'n',of:'va'},'by',{i:'a',s:'n',v:1}]},
      q_vsee:{t:'vsee',g:'data',p:[{f:'o',l:[['show','1'],['hide','0']],t:'Variable'},'variable',{n:'n',of:'va'}]},
      q_ladd:{t:'ladd',g:'list',p:['add',{i:'a',s:'t',v:'thing'},'to',{n:'n',of:'li'}]},
      q_ldel:{t:'ldel',g:'list',p:['delete',{i:'a',s:'n',v:1},'of',{n:'n',of:'li'}]},
      q_lclr:{t:'lclr',g:'list',p:['delete all of',{n:'n',of:'li'}]},
      q_lins:{t:'lins',g:'list',p:['insert',{i:'a',s:'t',v:'thing'},'at',{i:'b',s:'n',v:1},'\n','of',{n:'n',of:'li'}]},
      q_lrep:{t:'lrep',g:'list',p:['replace item',{i:'a',s:'n',v:1},'\n','of',{n:'n',of:'li'},'with',{i:'b',s:'t',v:'thing'}]},
      q_lsee:{t:'lsee',g:'list',p:[{f:'o',l:[['show','1'],['hide','0']],t:'List'},'list',{n:'n',of:'li'}]},
      // ---- build 360 (Azim: "Buat semua", five sketches): messages, the hub's light, driving by distance ----
      q_say:{t:'say',g:'light',ic:'say',p:['say',{i:'a',s:'t',v:'Hello!'},'for',{i:'b',s:'s',v:2}]},
      q_sayk:{t:'sayk',g:'light',ic:'say',p:['say',{i:'a',s:'t',v:'Hello!'}]},
      q_led:{t:'led',g:'light',ic:'lightbulb',lg:1,p:['hub light',{f:'o',l:[['green','0'],['red','1'],['blue','2'],['yellow','3'],['off','4']],t:'Hub light'}]},
      q_cm:{t:'cm',g:'motor',ic:'car',p:['drive',{f:'o',l:[['forward','0'],['back','1']],t:'Drive'},{i:'a',s:'n',v:20},'cm']},
      q_deg:{t:'deg',g:'motor',ic:'rotate-cw',p:['turn',{f:'o',l:[['right','0'],['left','1']],t:'Turn'},{i:'a',s:'d',v:90}]},
      // ---- yes/no ----
      q_key:{k:'key',b:1,g:'sense',ic:'pointer',p:['button',{f:'o',l:qKeysL(),t:'Gamepad button'},'pressed']},
      q_shk:{k:'shk',b:1,g:'sense',ic:'smartphone',p:['phone is shaken']},
      q_cmp:{k:'cmp',b:1,g:'math',p:[{i:'a',s:'t',v:''},{f:'o',l:[['<','0'],['=','1'],['>','2']],t:'Compare'},{i:'b',s:'t',v:'50'}]},
      q_and:{k:'and',b:1,g:'math',p:[{i:'a',s:'b'},{f:'o',l:[['and','0'],['or','1']],t:'Both or one of them'},{i:'b',s:'b'}]},
      q_not:{k:'not',b:1,g:'math',p:['not',{i:'a',s:'b'}]},
      q_has:{k:'has',b:1,g:'math',p:[{i:'a',s:'t',v:'apple'},'contains',{i:'b',s:'t',v:'a'},'?']},
      q_lhas:{k:'lhas',b:1,g:'list',p:[{n:'n',of:'li'},'contains',{i:'a',s:'t',v:'thing'},'?']},
      q_argb:{k:'argb',b:1,g:'mine',p:[{n:'n',of:'ab'}]},
      // ---- numbers and text ----
      q_op:{k:'op',g:'math',p:[{i:'a',s:'n',v:0},{f:'o',l:[['+','0'],['\u2212','1'],['\u00d7','2'],['\u00f7','3']],t:'Sum'},{i:'b',s:'n',v:0}]},
      q_rnd:{k:'rnd',g:'math',p:['pick random',{i:'a',s:'n',v:1},'to',{i:'b',s:'n',v:10}]},
      q_mod:{k:'mod',g:'math',p:[{i:'a',s:'n',v:10},'mod',{i:'b',s:'n',v:3}]},
      q_round:{k:'round',g:'math',p:['round',{i:'a',s:'n',v:0}]},
      q_fn:{k:'fn',g:'math',p:[{f:'o',l:['abs','floor','ceiling','sqrt','sin','cos','tan','asin','acos','atan','ln','log','e ^','10 ^'].map(function(n,i){return [n,String(i)]}),t:'Function'},'of',{i:'a',s:'n',v:0}]},
      q_join:{k:'join',g:'math',p:['join',{i:'a',s:'t',v:'apple '},{i:'b',s:'t',v:'banana'}]},
      q_let:{k:'let',g:'math',p:['letter',{i:'a',s:'n',v:1},'of',{i:'b',s:'t',v:'apple'}]},
      q_len:{k:'len',g:'math',p:['length of',{i:'a',s:'t',v:'apple'}]},
      q_var:{k:'var',g:'data',p:[{n:'n',of:'va'}]},
      q_list:{k:'list',g:'list',p:[{n:'n',of:'li'}]},
      q_item:{k:'item',g:'list',p:['item',{i:'a',s:'n',v:1},'of',{n:'n',of:'li'}]},
      q_idx:{k:'idx',g:'list',p:['item # of',{i:'a',s:'t',v:'thing'},'in',{n:'n',of:'li'}]},
      q_llen:{k:'llen',g:'list',p:['length of',{n:'n',of:'li'}]},
      q_arg:{k:'arg',g:'mine',p:[{n:'n',of:'ar'}]},
      q_ans:{k:'ans',g:'sense',p:['answer']},
      q_timer:{k:'timer',g:'sense',p:['timer']},
      q_now:{k:'now',g:'sense',p:['current',{f:'o',l:['year','month','date','day of week','hour','minute','second'].map(function(n,i){return [n,String(i)]}),t:'Current'}]},
      q_days:{k:'days',g:'sense',p:['days since 2000']},
      q_num:{k:'num',g:'sense',p:['count']},
      q_ptl:{k:'ptl',g:'sense',p:['phone tilt',{f:'o',l:LR,t:'Phone tilt'}]},
      q_pow:{k:'pow',g:'sense',p:['power of',{c:'all'}]},
      q_sd:{k:'sd',g:'sense',lg:1,p:['distance',{c:'sen'}]},
      q_sc:{k:'sc',g:'sense',lg:1,p:['colour',{c:'sen'}]},
      q_ang:{k:'ang',g:'sense',lg:1,p:['angle of',{c:'mot'}]},
      q_mtl:{k:'mtl',g:'sense',lg:1,p:['model tilt',{f:'o',l:LR,t:'Model tilt'}]}
    };
    qT.k={};qT.s={};Object.keys(T).forEach(function(y){var d=T[y];d.y=y;if(d.k) qT.k[d.k]=d;else qT.s[d.t]=d});return qT.t=T}
  function qK(k){qT();return qT.k[k]}
  function qS(t){qT();return Object.prototype.hasOwnProperty.call(qT.s,t)?qT.s[t]:null}
  function qIn(d){return d.p.filter(function(p){return p.i})}
  function qName(x,d){x=String(x==null?'':x).replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,20).trim();return x||d||''}
  function qFirst(of){return {va:'my variable',li:'my list',ms:'message1',ar:'number',ab:'yes'}[of]}
  // ---- cleaning what was saved: x a value or a condition; e = {left, cond} of cleanPg ----
  function qClean(x,yes,e,deep){
    if(!x||typeof x!=='object'){if(yes) return null;return typeof x==='number'?(isFinite(x)?x:0):x==null?0:String(x).replace(/[\u0000-\u001f\u007f]+/g,' ').slice(0,30)}
    if(deep>40||e.left()<=0) return yes?null:0;
    if(e.old[x.k]) return yes?e.cond(x):0;
    var d=typeof x.k==='string'&&Object.prototype.hasOwnProperty.call((qT(),qT.k),x.k)?qT.k[x.k]:null;if(!d||!!d.b!==!!yes) return yes?null:0;
    e.left(1);var o={k:d.k};qPut(d,x,o,e);qIn(d).forEach(function(p){o[p.i]=qClean(x[p.i],p.s==='b',e,(deep||0)+1)});return o}
  // everything of a row that is not a value
  function qPut(d,x,o,e){d.p.forEach(function(p){
    if(p.f) o[p.f]=pickOf(x[p.f],p.l.map(function(q){return +q[1]}),+p.l[0][1]);
    else if(p.n) o.n=qName(x.n,qFirst(p.of));
    else if(p.c) o.c=e.ch(x.c,p.c==='srv'?-1:0);
    else if(p.p) o.p=Math.round(num(x.p,1,100,p.p));
    else if(p.j) o.j=pgCleanJ(x.j)})}
  function qStep(d,q,e,list,dep){var o={t:d.t};qPut(d,q,o,e);if(o.j===null) return null;var I=qIn(d);
    if(I.length){o.w={};I.forEach(function(p){o.w[p.i]=qClean(q.w&&q.w[p.i],p.s==='b',e,0)})}
    if(d.S) o.s=list(q.s,dep+1);return o}
  function qArgs(a){var o=[],ids={},nm={};(Array.isArray(a)?a:[]).slice(0,6).forEach(function(z){if(!z||typeof z!=='object') return;var i=String(z.i||'').replace(/[^A-Za-z0-9_-]/g,'').slice(0,12),n=qName(z.n);if(!i||!n||ids[i]||nm[n.toLowerCase()]) return;ids[i]=nm[n.toLowerCase()]=1;o.push({i:i,n:n,k:z.k==='b'?'b':z.k==='t'?'t':'n'})});return o}
  function qId(x){return typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)?x:''}
  // a call of an own block: its values by the id of each box; what kind each is comes from the definition
  function qCall(q,e){var o={t:'call',id:qId(q.id),n:qName(q.n,'my block'),w:{}};if(q.w&&typeof q.w==='object') Object.keys(q.w).slice(0,6).forEach(function(i){var k=i.replace(/[^A-Za-z0-9_-]/g,'').slice(0,12),v=q.w[i];if(!k||k==='__proto__') return;
      var yes=v===null||!!(v&&typeof v==='object'&&(e.old[v.k]||(qK(v.k)||{}).b));o.w[k]=qClean(v,yes,e,0)});return o}
  function qNames(a,max){var o=[],s={};(Array.isArray(a)?a:[]).forEach(function(n){n=qName(n);if(n&&!s['$'+n]&&o.length<max){s['$'+n]=1;o.push(n)}});return o}
  // ---- walking: f sees every value and condition inside a step, or inside one value ----
  function pgXd(x,f){if(!x||typeof x!=='object') return;f(x);var d=qK(x.k);if(d) qIn(d).forEach(function(p){pgXd(x[p.i],f)})}
  function pgXs(q,f){pgXd(q.q,f);pgXd(q.r,f);if(q.w) Object.keys(q.w).forEach(function(k){pgXd(q.w[k],f)})}

  // ---- working values out, the way Scratch does: text that looks like a number is one; anything else counts as 0 ----
  function qN(v){if(typeof v==='number') return v!==v?0:v;if(v===true) return 1;if(!v||!String(v).trim()) return 0;v=Number(v);return v!==v?0:v}
  // a number for a motor, a time or a count: never endless, never outside lo..hi
  function qLim(v,lo,hi){v=qN(v);return isFinite(v)?Math.max(lo,Math.min(hi,v)):0}
  function qTx(v){if(typeof v==='number') return !isFinite(v)?(v>0?'Infinity':v<0?'-Infinity':'NaN'):String(Math.round(v*1e6)/1e6);return v==null?'':String(v)}
  function qCmp(a,b){var bl=function(x){return typeof x!=='number'&&!String(x).trim()},n=bl(a)?NaN:Number(a),m=bl(b)?NaN:Number(b);
    if(n!==n||m!==m){var s=qTx(a).toLowerCase(),t=qTx(b).toLowerCase();return s<t?-1:s>t?1:0}return n===m?0:n-m}
  function qRand(a,b){a=qN(a);b=qN(b);var lo=Math.min(a,b),hi=Math.max(a,b);if(!isFinite(lo)||!isFinite(hi)) return 0;
    return lo===Math.floor(lo)&&hi===Math.floor(hi)?lo+Math.floor(Math.random()*(hi-lo+1)):lo+Math.random()*(hi-lo)}
  function qFn(o,x){var d=Math.PI/180,r=function(v){return Math.round(v*1e10)/1e10},t;
    switch(o){case 0:return Math.abs(x);case 1:return Math.floor(x);case 2:return Math.ceil(x);case 3:return Math.sqrt(x);case 4:return r(Math.sin(x*d));case 5:return r(Math.cos(x*d));
      case 6:t=((x%360)+360)%360;return t===90?Infinity:t===270?-Infinity:r(Math.tan(x*d));case 7:return Math.asin(x)/d;case 8:return Math.acos(x)/d;case 9:return Math.atan(x)/d;case 10:return Math.log(x);case 11:return Math.log10(x);case 12:return Math.exp(x);default:return Math.pow(10,x)}}
  // the place in a list a number means, from 1; 0 = none. "last" and "random" work too.
  function qAt(v,n){var s=typeof v==='string'?v.trim().toLowerCase():'';if(s==='last') return n;if(s==='random'||s==='any') return n?1+Math.floor(Math.random()*n):0;v=Math.floor(qN(v));return v>=1&&v<=n?v:0}
  function qVar(R,n){return Object.prototype.hasOwnProperty.call(R.va,n)?R.va[n]:0}
  function qList(R,n){return Object.prototype.hasOwnProperty.call(R.li,n)?R.li[n]:(R.li[n]=[])}
  // what an own block was given: looked up in the nearest call this row is in
  function qArg(R,n){for(var t=R.cur;t;t=t.top?null:t.up) for(var i=t.st.length-1;i>=0;i--) if(t.st[i].ar) return Object.prototype.hasOwnProperty.call(t.st[i].ar,n)?t.st[i].ar[n]:0;return 0}
  function qBig(R,n){R.xo+=1+(n>>4)}
  function qV(R,x){
    if(x===null||x===undefined) return 0;if(typeof x!=='object') return x;R.xo++;var a,b,l,i;
    switch(x.k){
      case 'op':a=qN(qV(R,x.a));b=qN(qV(R,x.b));return x.o===0?a+b:x.o===1?a-b:x.o===2?a*b:a/b;
      case 'rnd':return qRand(qV(R,x.a),qV(R,x.b));
      case 'mod':a=qN(qV(R,x.a));b=qN(qV(R,x.b));i=a%b;return i/b<0?i+b:i;
      case 'round':return Math.round(qN(qV(R,x.a)));
      case 'fn':return qFn(x.o,qN(qV(R,x.a)));
      case 'join':a=(qTx(qV(R,x.a))+qTx(qV(R,x.b))).slice(0,Q_LEN);qBig(R,a.length);return a;
      case 'let':i=Math.floor(qN(qV(R,x.a)));b=qTx(qV(R,x.b));return i>=1&&i<=b.length?b.charAt(i-1):'';
      case 'len':return qTx(qV(R,x.a)).length;
      case 'var':return qVar(R,x.n);
      case 'list':l=qList(R,x.n);qBig(R,l.length*4);return qListTx(l);
      case 'item':l=qList(R,x.n);i=qAt(qV(R,x.a),l.length);return i?l[i-1]:'';
      case 'idx':l=qList(R,x.n);a=qV(R,x.a);qBig(R,l.length*2);for(i=0;i<l.length;i++) if(qCmp(l[i],a)===0) return i+1;return 0;
      case 'llen':return qList(R,x.n).length;
      case 'arg':a=qArg(R,x.n);return a===true?1:a===false?0:a;
      case 'ans':return R.ans;
      case 'timer':return Math.max(0,Math.round((R.xt-R.tm)/R.sp*1000)/1000);
      case 'now':var d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate(),d.getDay()+1,d.getHours(),d.getMinutes(),d.getSeconds()][x.o];
      case 'days':var t=new Date(),z=new Date(2000,0,1);return (t-z-(t.getTimezoneOffset()-z.getTimezoneOffset())*60000)/86400000;
      case 'num':return R.cnt;
      case 'ptl':a=pgTilt(R);return a?Math.round(a[x.o]):0;
      case 'mtl':a=lgLean();return a?Math.round(x.o?-a.y:a.x):0;
      case 'pow':return isActive(x.c)?pgVal(R,x.c,R.xt):0;
      case 'sd':a=lgSen(x.c);return !a||a.d<0?Q_FAR:r1(a.d/10);
      case 'sc':a=lgSen(x.c);return a&&a.c>=0&&a.c<LG_COL.length?LG_COL[a.c].toLowerCase():'none';
      case 'ang':a=lgFresh(x.c);return a&&Array.isArray(a.pos)&&a.pos[x.c%PER]!=null?a.pos[x.c%PER]:0}
    return 0}
  // a distance sensor with nothing in front of it
  var Q_FAR=99;
  // a list as text: single letters stand together, longer things apart, as in Scratch
  function qListTx(l){return l.map(qTx).join(l.every(function(v){return qTx(v).length===1})?'':' ').slice(0,Q_LEN)}
  // a yes/no block; undefined = not one of these
  function qYes(R,x){R.xo=(R.xo||0)+1;
    switch(x.k){
      case 'cmp':var c=qCmp(qV(R,x.a),qV(R,x.b));return x.o===0?c<0:x.o===1?c===0:c>0;
      case 'and':return x.o?pgTrue(R,x.a)||pgTrue(R,x.b):pgTrue(R,x.a)&&pgTrue(R,x.b);
      case 'not':return !pgTrue(R,x.a);
      case 'key':return qKeyDn(x.o);
      case 'shk':return qShaken();
      case 'has':return qTx(qV(R,x.a)).toLowerCase().indexOf(qTx(qV(R,x.b)).toLowerCase())>=0;
      case 'lhas':var l=qList(R,x.n),v=qV(R,x.a);qBig(R,l.length*2);return l.some(function(z){return qCmp(z,v)===0});
      case 'argb':var a=qArg(R,x.n);return a===true||(typeof a==='number'?a!==0:!!a&&a!=='0'&&String(a).toLowerCase()!=='false')}
    return undefined}

  // ---- the steps ----
  function qStop(R,why,th,q){if(!R.why){R.why=why;R.whyN=pgNo(th,q)}}
  function qRow(R,th){var t=th;while(t.up&&!t.top) t=t.up;return t}
  // ends the rows f says, with every row they are waiting for; what they had set to run for a time stops, what was kept on stays on
  function qKill(R,f){var d=R.th.filter(f),more=d.length>0;if(!more) return;
    while(more){more=false;R.th.forEach(function(t){if(d.indexOf(t)<0&&t.up&&!t.rc&&d.indexOf(t.up)>=0){d.push(t);more=true}})}
    d.forEach(function(t){t.dead=1});
    d.forEach(function(t){t.st.forEach(function(x){if(x.k==='prog') pgEnd(R,x.wh)});if(t.wh&&!t.up) t.wh.busy=false;
      var u=t.up;if(u&&!u.dead&&u.kids>0&&!--u.kids) u.at=Math.max(u.next,R.xt)});
    R.th.forEach(function(t){if(t.up&&t.up.dead) t.up=null});
    R.th=R.th.filter(function(t){return !t.dead});R.taps=R.taps.filter(function(t){return !t.dead});R.asks=R.asks.filter(function(t){return !t.dead});
    Object.keys(R.act).forEach(function(c){var a=R.act[c];if(a.th&&a.th.dead&&a.t1!==Infinity) delete R.act[c]});
    R.turns.forEach(function(t){if(t.th.dead&&R.act[t.c]===t.a) delete R.act[t.c]});if(R.say&&R.say.th&&R.say.th.dead) R.say=null}
  function qOver(R,at){R.end=Math.max(R.end,at);if(!R.th.length&&!R.wh.length&&!pgOn(R)) R.done=true}
  // "stop this script": in an own block only that block ends and its caller goes on
  function qEndRow(R,th){for(var t=th;t;t=t.top?null:t.up) for(var i=t.st.length-1;i>=0;i--) if(t.st[i].ar){
        if(t!==th||t.kids) qKill(R,function(x){return x.up===t&&!x.rc});
        t.st.slice(i).forEach(function(x){if(x.k==='prog') pgEnd(R,x.wh)});t.st.length=i;t.kids=0;t.leaf=null;t.at=Math.max(th.at,R.xt);return}
    var r=qRow(R,th),at=th.at;qKill(R,function(x){return x===r});qOver(R,at)}
  function qSend(R,th,q){var rs=R.rc.filter(function(r){return r.m===q.n}),at=th.at;if(!rs.length) return;
    // a script that is still running starts again from the top
    qKill(R,function(t){return !!t.rc&&rs.indexOf(t.rc)>=0});var wait=q.o===1&&!th.dead;
    rs.forEach(function(r){R.th.push({at:at,st:[{l:r.s,i:0}],kids:0,up:wait?th:null,top:1,rc:r,wh:r.wh,pn:r.pn})});
    if(wait){th.kids=rs.length;th.next=at;th.leaf=q}}
  // build 374: the first "set" at the very start of a run gives the starting value; a kept value takes its place, once
  function vsFirst(R,n,at){if(!R.vk||!R.vk[n]) return false;R.vk[n]=0;return at<=0.001}
  function qDeep(th){var n=0;for(var t=th;t;t=t.up) n+=t.st.length;return n}
  // one step; false = not one of these
  function qOp(R,th,q){var w=q.w,a,l,i;if(!w&&!qS(q.t)&&q.t!=='call') return false;
    var sec=function(x){return Math.round(qLim(qV(R,x),0,3600)*1000)/1000/(q.sp||1)},pw=function(x){return Math.round(qLim(qV(R,x),-100,100))};
    switch(q.t){
      case 'vset':R.act[q.c]={p:pw(w.a),e:0,m:0,d:0,t0:th.at,t1:Infinity};return true;
      case 'vrun':a=pw(w.a);i=sec(w.b);if(i>0){R.act[q.c]={p:a,e:0,m:0,d:i,t0:th.at,t1:th.at+i,th:th};th.at+=i;th.leaf=q}return true;
      case 'vdrv':a=pw(w.a);i=sec(w.b);if(i>0){q.j.forEach(function(e){R.act[e[0]]={p:e[5]?(a?e[1+q.o]:0):Math.round(e[1+q.o]*a/100),e:0,m:0,d:i,t0:th.at,t1:th.at+i,th:th}});th.at+=i;th.leaf=q}return true;
      case 'vturn':a=Math.round(qLim(qV(R,w.a),-3600,3600));if(a) pgTurnGo(R,th,q,a);return true;
      case 'vsrv':R.act[q.c]={sv:Math.round(qLim(qV(R,w.a),-3600,3600)),p:0,e:0,m:0,d:0,t0:th.at,t1:Infinity};return true;
      case 'vwait':i=sec(w.a);if(i>0){th.at+=i;th.leaf=q}return true;
      case 'vrep':i=Math.round(qLim(qV(R,w.a),0,9999));if(i>0) th.st.push({k:'rep',l:q.s,i:0,n:0,of:i,t0:th.at});return true;
      case 'msg':qSend(R,th,q);return true;
      case 'endt':if(q.o===1) qEndRow(R,th);else{a=qRow(R,th);qKill(R,function(t){return qRow(R,t)!==a&&!qAbove(a,t)})}return true;
      case 'ask':th.ak=qTx(qV(R,w.a));th.at=Infinity;th.leaf=q;R.asks.push(th);return true;
      case 'tmr0':R.tm=th.at;return true;
      // a message: until its time is over, or until the next one
      case 'say':a=qTx(qV(R,w.a)).trim();i=sec(w.b);R.say=a&&i>0?{x:a,t1:th.at+i,th:th}:null;if(i>0){th.at+=i;th.leaf=q}return true;
      case 'sayk':a=qTx(qV(R,w.a)).trim();R.say=a?{x:a,t1:Infinity}:null;return true;
      case 'led':R.led=q.o;return true;
      // a distance or an angle: the measured motors run for as long as it took when it was measured, whatever the program's speed
      case 'cm':case 'deg':a=q.t==='cm'?qLim(qV(R,w.a),-5000,5000):qLim(qV(R,w.a),-3600,3600);if(!a) return true;l=cmWhy(q.t);if(l){qStop(R,l,th,q);return true}
        i=Math.abs(a)/(q.t==='cm'?C.cmr.cm:C.cmr.dg);if(i>600){qStop(R,'That is too far: it would take more than 10 minutes.',th,q);return true}
        i=Math.round(i*R.sp*1000)/1000;var m=q.t==='cm'?(a<0?1-q.o:q.o):((a<0?1-q.o:q.o)?2:3);
        C.cmr.j.forEach(function(e){R.act[e[0]]={p:e[5]?e[1+m]:Math.round(e[1+m]*C.cmr.p/100),e:0,m:0,d:i,t0:th.at,t1:th.at+i,th:th}});th.at+=i;th.leaf=q;return true;
      case 'var':if(vsFirst(R,q.n,th.at)) return true;a=qV(R,w.a);R.va[q.n]=typeof a==='string'?a.slice(0,Q_LEN):a;return true;
      case 'vadd':R.va[q.n]=qN(qVar(R,q.n))+qN(qV(R,w.a));return true;
      case 'vsee':R.hid['v'+q.n]=!q.o;return true;
      case 'lsee':R.hid['l'+q.n]=!q.o;return true;
      case 'ladd':l=qList(R,q.n);a=qV(R,w.a);if(l.length<Q_LIST) l.push(a);return true;
      case 'ldel':l=qList(R,q.n);a=qV(R,w.a);if(typeof a==='string'&&a.trim().toLowerCase()==='all') l.length=0;else if((i=qAt(a,l.length))){l.splice(i-1,1);qBig(R,l.length)}return true;
      case 'lclr':qList(R,q.n).length=0;return true;
      case 'lins':l=qList(R,q.n);a=qV(R,w.a);i=qV(R,w.b);if(l.length<Q_LIST){i=typeof i==='string'&&i.trim().toLowerCase()==='last'?l.length+1:qAt(i,l.length+1);if(i){l.splice(i-1,0,a);qBig(R,l.length)}}return true;
      case 'lrep':l=qList(R,q.n);i=qAt(qV(R,w.a),l.length);a=qV(R,w.b);if(i) l[i-1]=a;return true;
      case 'call':var d=R.df[q.id];if(!d) return true;if(qDeep(th)>150){qStop(R,'\u201c'+d.n+'\u201d runs itself again and again without an end.',th,q);return true}
        a=Object.create(null);d.a.forEach(function(z){var v=w[z.i];a[z.n]=z.k==='b'?pgTrue(R,v):qV(R,v)});th.st.push({l:d.s,i:0,ar:a});return true}
    return false}
  // t is a row that a waits inside of (a broadcast that waits for a)
  function qAbove(a,t){for(var x=a.up;x;x=x.up) if(x===t) return true;return false}
  // the answer that was typed goes to the row that asked first
  function pgAnswer(R,v){var th=R.asks.shift();if(th){R.ans=String(v==null?'':v).slice(0,Q_LEN);th.at=R.T}}
  // ---- what must be there before it starts: sensors, own blocks, a servo ----
  function qNeedX(x,o){if(x.k==='ptl'||x.k==='shk') o.tilt();else if(x.k==='key') o.pad(x.o);else if(x.k==='sd') o.sen('dist',x.c);else if(x.k==='sc') o.sen('col',x.c);else if(x.k==='ang') o.sen('pos',x.c);else if(x.k==='mtl') o.sen('lean',-1);
    else if(x.k==='tilt'||x.k==='dist'||x.k==='col'||x.k==='stk'||x.k==='lean') o.cond(x)}
  function pgPosWhy(c){var A=tagOf(c)+' '+((C.ch[c]&&C.ch[c].name)||''),p=c%PER;
    if(!S.connected) return 'Connect the hub first: it uses the angle of '+A+'.';
    if(!isLego((c/PER)|0)||!isActive(c)) return A+' is not on a LEGO hub, so its angle is not known.';
    var d=lgFresh(c);if(!d) return 'No answer from the hub about '+A+'.';
    if(!Array.isArray(d.dev)||LG_TACHO.indexOf(d.dev[p])<0) return 'No motor that knows its angle on '+tagOf(c)+'.';
    return Array.isArray(d.pos)&&d.pos[p]!=null?'':'No angle yet from '+A+'.'}
  // ---- build 360: how far the model goes in a second, measured once for each model: C.cmr = {j the motors, p power, cm a second, dg degrees a second, s settings} ----
  function cmSig(j,p){var k=store.prefs.kid&&store.prefs.kid.on?store.prefs.kid.lim:0;return JSON.stringify([C.limit,C.ramp,k,j.map(function(e){var c=C.ch[e[0]]||{};return [Math.round(powerFor(p,c)),Math.round(powerFor(p,c,true)),c.rmp,c.inv?1:0,c.trim||0]})])}
  function cleanCmr(x){if(!x||typeof x!=='object') return null;var j=pgCleanJ(x.j),r=function(v){v=+v;return v>0&&v<=2000?Math.round(v*100)/100:0};if(!j||!(r(x.cm)||r(x.dg))) return null;
    return {j:j,p:Math.round(num(x.p,10,100,60)),cm:r(x.cm),dg:r(x.dg),s:String(x.s||'').slice(0,600)}}
  // why a drive by cm or a turn cannot run now ('' = it can)
  function cmWhy(t){var m=C.cmr,o=' Open the program in the editor and tap Play: it shows you how.';
    if(!m||!(t==='cm'?m.cm:m.dg)) return (t==='cm'?'Measure first how far your model drives.':'Measure first how far your model turns.')+o;
    var a=m.j.filter(function(e){return !isActive(e[0])})[0];if(a) return 'You measured with '+tagOf(a[0])+', and that channel is not there now. Measure again.'+o;
    return m.s!==cmSig(m.j,m.p)?'The drive mode or a motor\u2019s power is not the same as when you measured, so the distance would be wrong. Set it back, or measure again.'+o:''}
  // own blocks that some row calls
  function qCalled(pg){var o={};pg.s.forEach(function(k){pgEach(k.s,function(q){if(q.t==='call') o[q.id]=1})});return o}
  // a value in words, for a folded block and for Info
  function qW(x){if(x==null) return '\u2026';if(typeof x!=='object') return x===''?'\u201c\u201d':String(x);var d=qK(x.k);if(!d) return pgeCt(x);
    var s=d.p.map(function(p){return typeof p==='string'?(p==='\n'?'':p):p.i?qW(x[p.i]):p.f?p.l.filter(function(q){return +q[1]===x[p.f]})[0][0]:p.n?x.n:p.c?tagOf(x.c):''}).filter(Boolean).join(' ').replace(/ \?/,'?');
    return qIn(d).length?'('+s+')':s}

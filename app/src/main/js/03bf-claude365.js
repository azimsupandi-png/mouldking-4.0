  /* ---------- build 365 (Azim: "Bina", five sketches): a program written with the ordinary Claude app, by copy and paste ----------
     MK6 has no login, key or link to Claude: it copies a text and opens the app or the site. What comes back is untrusted text:
     it can only become blocks of the table below, inside the limits of cleanPg, and it never starts anything.
     clText(pg) writes a program as text, clParse(text) reads one: {name, pg, bad:[{n line, x its text, t what is wrong}], note, cut}. */
  var CL_MAX=60000;
  var CLE={eq:['forward','back','left','right'],lean:['left','right','forward','back','any'],led:['green','red','blue','yellow','off'],lt:['on','blink','pulse','off'],ez:['','soft','slow'],lr:['leftright','forwardback'],
    now:['year','month','date','weekday','hour','minute','second'],fn:['abs','floor','ceil','sqrt','sin','cos','tan','asin','acos','atan','ln','log','exp','pow10'],key:{A:0,B:1,X:2,Y:3,L1:4,R1:5,L2:6,R2:7,up:12,down:13,left:14,right:15,L3:10,R3:11,any:99}};
  function clTag(i){return tagOf(i).replace('/','')}
  function clCol(){return LG_COL.map(function(c){return String(c).toLowerCase().replace(/[^a-z]+/g,'_')})}
  function clPorts(){return activeIdx()}
  function clSen(){return activeIdx().filter(function(i){return isLego((i/PER)|0)})}
  // ---- writing ----
  function clNm(n){return /^[A-Za-z_][A-Za-z0-9_]*$/.test(n)&&!/^(and|or|not)$/.test(n)?n:JSON.stringify(n)}
  function clV(v){
    if(v===null||v===undefined) return '0';if(typeof v==='number') return String(v);if(typeof v==='string') return /^-?\d+(\.\d+)?$/.test(v)?v:JSON.stringify(v);
    var a=function(){return clV(v.a)},b=function(){return clV(v.b)},P=function(c){return clTag(c)};
    switch(v.k){
      case 'tilt':return 'tilt('+CLE.lean[[0,1,2,3][v.v]]+')';case 'lean':return 'leans('+CLE.lean[v.v]+')';case 'dist':return 'distance('+P(v.c)+') '+(v.o?'>':'<')+' '+v.v;case 'col':return 'colour('+P(v.c)+') == '+clCol()[v.v];
      case 'stk':return 'stuck('+P(v.c)+')';case 'cnt':return 'count_reaches('+v.v+')';case 'key':return 'button('+Object.keys(CLE.key).filter(function(k){return CLE.key[k]===v.o})[0]+')';case 'shk':return 'shaken()';
      case 'cmp':return '('+a()+' '+['<','==','>'][v.o]+' '+b()+')';case 'and':return '('+(v.a?a():'none')+(v.o?' or ':' and ')+(v.b?b():'none')+')';case 'not':return 'not ('+(v.a?a():'none')+')';
      case 'has':return 'contains('+a()+', '+b()+')';case 'lhas':return 'list_has('+clNm(v.n)+', '+a()+')';case 'arg':case 'argb':return 'arg('+clNm(v.n)+')';
      case 'op':return '('+a()+' '+'+-*/'.charAt(v.o)+' '+b()+')';case 'rnd':return 'random('+a()+', '+b()+')';case 'mod':return 'mod('+a()+', '+b()+')';case 'round':return 'round('+a()+')';case 'fn':return CLE.fn[v.o]+'('+a()+')';
      case 'join':return 'join('+a()+', '+b()+')';case 'let':return 'letter('+a()+', '+b()+')';case 'len':return 'length('+a()+')';case 'var':return 'var('+clNm(v.n)+')';case 'list':return 'list('+clNm(v.n)+')';
      case 'item':return 'list_item('+clNm(v.n)+', '+a()+')';case 'idx':return 'list_find('+clNm(v.n)+', '+a()+')';case 'llen':return 'list_length('+clNm(v.n)+')';
      case 'ans':return 'answer()';case 'timer':return 'timer()';case 'now':return 'now('+CLE.now[v.o]+')';case 'days':return 'days()';case 'num':return 'count()';case 'ptl':return 'phone_tilt('+CLE.lr[v.o]+')';
      case 'pow':return 'power('+P(v.c)+')';case 'sd':return 'distance('+P(v.c)+')';case 'sc':return 'colour('+P(v.c)+')';case 'ang':return 'angle('+P(v.c)+')';case 'mtl':return 'model_tilt('+CLE.lr[v.o]+')'}
    return '0'}
  function clText(pg,name){
    var o=['program('+JSON.stringify(name||'Program')+')'],D={},J=pgDrives().map(function(j){return JSON.stringify(j)});pg.s.forEach(function(k){if(k.h===4) D[k.id]=k});
    var q=function(c){return c?clV(c).replace(/^\((.*)\)$/,function(m,x){var d=0;for(var i=0;i<x.length;i++){if(x[i]==='(') d++;else if(x[i]===')'&&--d<0) return m}return x}):'none'};
    var list=function(l,n){if(!l||!l.length) o.push(n+'note("empty")');(l||[]).forEach(function(s){one(s,n)})};
    var one=function(s,n){var f=function(nm,a){o.push(n+(s.off?'off: ':'')+nm+'('+a.filter(function(x){return x!==''&&x!=null}).join(', ')+')')},B=function(h,l){o.push(n+(s.off?'off: ':'')+h+':');list(l,n+'  ')},w=s.w||{},P=s.c>=0?clTag(s.c):'all',ji=s.j?J.indexOf(JSON.stringify(s.j)):0,js=ji>0?'stick'+(ji+1):'',T=JSON.stringify;
      switch(s.t){
        case 'run':return f('run',[P,s.p,s.d,CLE.ez[s.e]]);case 'vrun':return f('run',[P,clV(w.a),clV(w.b)]);case 'set':return f('keep',[P,s.p]);case 'vset':return f('keep',[P,clV(w.a)]);case 'stop':return f('stop',[P]);
        case 'drive':return f('drive',[CLE.eq[s.m],s.p,s.d,js]);case 'vdrv':return f('drive',[CLE.eq[s.o],clV(w.a),clV(w.b),js]);case 'ramp':return f('ramp',[P,s.p,s.z,s.d]);case 'turn':return f('turn_motor',[P,s.v,s.p]);case 'vturn':return f('turn_motor',[P,clV(w.a),s.p]);
        case 'servo':return f('servo',[P,s.v]);case 'vsrv':return f('servo',[P,clV(w.a)]);case 'fol':return f('follow_tilt',[P,CLE.lr[s.a],s.p]);case 'cm':return f('drive_cm',[CLE.eq[s.o],clV(w.a)]);case 'deg':return f('turn_model',[s.o?'left':'right',clV(w.a)]);
        case 'light':return f('light',[P,CLE.lt[s.m],s.d,s.p!==100||s.e?s.p:'',CLE.ez[s.e]]);case 'led':return f('hub_light',[CLE.led[s.o]]);case 'say':return f('say',[clV(w.a),clV(w.b)]);case 'sayk':return f('say',[clV(w.a)]);
        case 'wait':return f('wait',[s.d]);case 'vwait':return f('wait',[clV(w.a)]);case 'rnd':return f('wait_random',[s.d,s.u]);case 'until':return f('wait_until',[q(s.q),s.u]);case 'tap':return f('wait_tap',[T(s.tx||'')]);
        case 'rep':return B('repeat('+s.n+')',s.s);case 'vrep':return B('repeat('+clV(w.a)+')',s.s);case 'ru':return B('repeat_until('+q(s.q)+')',s.s);case 'for':return B('forever()',s.s);case 'all':return B('together()',s.s);case 'grp':return B('in_order()',s.s);
        case 'if':B('if('+q(s.q)+')',s.s);if(s.x) {o.push(n+'else:');list(s.x,n+'  ')}return;case 'if2':return B('if('+q({k:'and',o:s.o,a:s.q,b:s.r})+')',s.s);
        case 'cset':return f('count_set',[s.v]);case 'cadd':return f('count_add',[s.v]);case 'prog':var u=pgBy(s.id);return f('run_program',[T(u?u.name:'?')]);case 'end':return f('end_program',[]);case 'endt':return f(s.o===2?'stop_others':'stop_this',[]);
        case 'note':return f('note',[T(s.tx)]);case 'ask':return f('ask',[clV(w.a)]);case 'tmr0':return f('timer_reset',[]);case 'msg':return f(s.o?'send_wait':'send',[clNm(s.n)]);
        case 'var':return f('set',[clNm(s.n),clV(w.a)]);case 'vadd':return f('change',[clNm(s.n),clV(w.a)]);case 'vsee':return f(s.o?'show_var':'hide_var',[clNm(s.n)]);
        case 'ladd':return f('list_add',[clNm(s.n),clV(w.a)]);case 'ldel':return f('list_delete',[clNm(s.n),clV(w.a)]);case 'lclr':return f('list_clear',[clNm(s.n)]);case 'lins':return f('list_insert',[clNm(s.n),clV(w.b),clV(w.a)]);case 'lrep':return f('list_replace',[clNm(s.n),clV(w.a),clV(w.b)]);case 'lsee':return f(s.o?'show_list':'hide_list',[clNm(s.n)]);
        case 'call':var d=D[s.id];return f('my',[clNm(s.n)].concat(d?d.a.map(function(z){return clV(w[z.i])}):[]))}};
    pg.s.forEach(function(k){if(!k.h) return;var h=k.h===1?'start()':k.h===2?'when('+q(k.q)+')':k.h===3?'receive('+clNm(k.m)+')':'define('+[clNm(k.n)].concat(k.a.map(function(z){return clNm(z.n)+' '+({n:'number',t:'text',b:'yesno'})[z.k]})).join(', ')+')';o.push((k.off?'off: ':'')+h+':');list(k.s,'  ')});
    o.push('end');return o.join('\n')}
  // ---- reading ----
  function clTok(t){var o=[],i=0,m,R=/\s+|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\d+(?:\.\d+)?)(%|\u00b0|(?:s|cm|deg)\b)?|([A-Za-z_][A-Za-z0-9_]*)|(<=|>=|==|!=|[-+*\/<>=(),])|(.)/g;
    while((m=R.exec(t))){if(m[1]){var s=m[1].slice(1,-1).replace(/\\(.)/g,'$1');o.push({s:s})}else if(m[2]) o.push({n:+m[2]});else if(m[4]) o.push({id:m[4]});else if(m[5]) o.push({p:m[5]});else if(m[6]) throw 'I do not understand \u201c'+m[6]+'\u201d here.'}return o}
  function clExp(T){var i=0,pk=function(p){return T[i]&&T[i].p===p},wd=function(w){return T[i]&&T[i].id===w},need=function(p){if(!pk(p)) throw p===')'?'A \u201c)\u201d is missing.':'\u201c'+p+'\u201d is missing.';i++};
    var or=function(){var a=an();while(wd('or')){i++;a={op:'or',a:a,b:an()}}return a},an=function(){var a=no();while(wd('and')){i++;a={op:'and',a:a,b:no()}}return a},no=function(){if(wd('not')){i++;return {op:'not',a:no()}}return cm()},
      cm=function(){var a=ad();if(T[i]&&/^(<|>|=|<=|>=|==|!=)$/.test(T[i].p||'')){var p=T[i++].p;return {op:p==='='?'==':p,a:a,b:ad()}}return a},ad=function(){var a=mu();while(pk('+')||pk('-')){var p=T[i++].p;a={op:p,a:a,b:mu()}}return a},
      mu=function(){var a=un();while(pk('*')||pk('/')){var p=T[i++].p;a={op:p,a:a,b:un()}}return a},un=function(){if(pk('-')){i++;var x=un();return x.n!=null?{n:-x.n}:{op:'-',a:{n:0},b:x}}return at()},
      at=function(){var t=T[i];if(!t) throw 'This line is not finished.';if(pk('(')){i++;var e=or();need(')');return e}i++;if(t.n!=null||t.s!=null) return t;if(t.id){if(!pk('(')) return t;i++;var a=[];if(!pk(')')) for(;;){var x=or();if(T[i]&&T[i].id&&x.id) x={id:x.id,ty:T[i++].id};a.push(x);if(pk(',')){i++;continue}break}need(')');return {f:t.id,a:a}}throw 'I do not understand \u201c'+t.p+'\u201d here.'};
    var r=or();if(i<T.length) throw 'There is something extra on this line.';return r}
  function clParse(src){try{return clParse1(src)}catch(e){return {bad:[{n:0,x:'',t:'I could not read this program.'}],note:[]}}}
  function clParse1(src){
    var bad=[],note=[],cut=false,name='',t=String(src||'').slice(0,CL_MAX).replace(/\r\n?/g,'\n').replace(/[\u201c\u201d]/g,'"').replace(/[\u2018\u2019]/g,"'").replace(/[\u2212\u2013]/g,'-').replace(/\u00a0/g,' ');
    var f=t.match(/```[^\n]*\n([\s\S]*?)(```|$)/g),pick=f&&f.filter(function(x){return /^\s*program\s*\(/m.test(x)}).pop();if(pick) t=pick.replace(/^```[^\n]*\n/,'').replace(/```\s*$/,'');
    var i0=t.search(/^[ \t]*program\s*\(/m);if(i0<0) return {none:true,bad:[],note:[]};
    var L=t.slice(i0).split('\n'),rows=[],ended=false;L.some(function(x,n){var y=x.replace(/\t/g,'  '),z='',qu=false;for(var i=0;i<y.length;i++){if(y[i]==='"'&&y[i-1]!=='\\') qu=!qu;if(!qu&&y[i]==='#') break;z+=y[i]}if(!z.trim()) return false;if(/^end\s*(\(\s*\))?\s*$/.test(z.trim())){ended=true;return true}rows.push({n:n+1,i:z.match(/^ */)[0].length,x:z.trim()});return false});cut=!ended;
    var err=function(r,m){bad.push({n:r.n,x:r.x,t:typeof m==='string'?m:'I could not read this line.'})};
    // the lines as a tree, by how far they are moved in
    var root={k:[]},st=[{i:-1,o:root}];rows.forEach(function(r){while(st.length>1&&r.i<=st[st.length-1].i) st.pop();var o={r:r,k:[]};st[st.length-1].o.k.push(o);st.push({i:r.i,o:o})});
    var DF=Object.create(null),NW=clNames(rows);
    var str=function(a){var v=a&&(a.id!=null?a.id:a.s);if(!v||!String(v).trim()) throw 'A name is missing.';if(v.length>20) throw 'The name \u201c'+v.slice(0,24)+'\u201d is too long. Use 20 letters at most.';return v},
      txt=function(s){if(s.length>30) note.push({n:cur.n,t:'A text was cut to 30 letters.'});return s},
      word=function(a,l,what){var v=a&&(a.id!=null?a.id:a.s!=null?a.s:a.n!=null?String(a.n):'');var i=l.map(function(x){return x.toLowerCase()}).indexOf(String(v||'').toLowerCase());if(!a||i<0||v==='') throw (v?'\u201c'+v+'\u201d is not a '+what:'The '+what+' is missing')+'. Use '+l.filter(Boolean).join(', ')+'.';return i},
      port=function(a,k){var v=a&&(a.id||a.s)||'',c=clPorts().filter(function(i){return clTag(i).toLowerCase()===String(v).toLowerCase()})[0];if(c==null) throw v?'This model has no port '+v+'. It has '+clPorts().map(tagOf).join(', ')+'.':'The port is missing.';
        if(k==='mot'&&tkLight(c)) throw clTag(c)+' is a light, not a motor.';if(k==='lit'&&!tkLight(c)) throw clTag(c)+' is a motor, not a light.';if(k==='sen'&&clSen().indexOf(c)<0) throw 'A sensor needs a LEGO hub.';if(k==='srv'&&!pgSvR(c)) throw clTag(c)+' is not a servo.';if(k==='lego'&&!isLego((c/PER)|0)) throw clTag(c)+' does not know its angle. That needs a LEGO motor.';return c},
      lim=function(v,a,b,what){if(v<a||v>b){var z=Math.max(a,Math.min(b,v));note.push({n:cur.n,t:what+' '+v+' became '+z+'.'});return z}return v},
      num=function(a,lo,hi,what){if(!a||a.n==null) throw 'The '+what.toLowerCase()+' must be a number.';return lim(a.n,lo,hi,what)},
      yn=function(a){return a&&(/^(and|or|not|<|>|==|!=|<=|>=)$/.test(a.op||'')||/^(tilt|leans|stuck|count_reaches|button|shaken|contains|list_has)$/.test(a.f||'')||(a.f==='arg'&&a.a[0]&&NW.b[a.a[0].id||a.a[0].s]))},
      need=function(a,lo,hi,nm){if(a.length<lo) throw nm+' needs more in its brackets.';if(a.length>hi) throw nm+' has too much in its brackets.'};
    var val=function(a){if(!a) throw 'A value is missing.';if(a.n!=null) return a.n;if(a.s!=null) return txt(a.s);if(a.id!=null){if(NW.v[a.id]) return {k:'var',n:a.id};if(NW.l[a.id]) return {k:'list',n:a.id};if(NW.a[a.id]) return {k:'arg',n:a.id};throw '\u201c'+a.id+'\u201d is not a number, a text or a variable of this program.'}
      if(a.op){var oi='+-*/'.indexOf(a.op);if(oi<0||a.op.length>1) throw 'A yes or no cannot stand where a number goes.';return {k:'op',o:oi,a:val(a.a),b:val(a.b)}}
      var A=a.a,F=a.f,z=function(k,x){return Object.assign({k:k},x||{})},fi=CLE.fn.indexOf(F);
      if(fi>=0){need(A,1,1,F);return z('fn',{o:fi,a:val(A[0])})}
      switch(F){case 'random':need(A,2,2,F);return z('rnd',{a:val(A[0]),b:val(A[1])});case 'mod':need(A,2,2,F);return z('mod',{a:val(A[0]),b:val(A[1])});case 'round':return z('round',{a:val(A[0])});case 'join':need(A,2,9,F);return A.slice(1).reduce(function(p,x){return z('join',{a:p,b:val(x)})},val(A[0]));case 'letter':need(A,2,2,F);return z('let',{a:val(A[0]),b:val(A[1])});case 'length':return z('len',{a:val(A[0])});
        case 'var':return z('var',{n:str(A[0])});case 'arg':return z('arg',{n:str(A[0])});case 'list':return z('list',{n:str(A[0])});case 'list_item':need(A,2,2,F);return z('item',{n:str(A[0]),a:val(A[1])});case 'list_find':need(A,2,2,F);return z('idx',{n:str(A[0]),a:val(A[1])});case 'list_length':return z('llen',{n:str(A[0])});
        case 'answer':return z('ans');case 'timer':return z('timer');case 'now':return z('now',{o:word(A[0],CLE.now,'time')});case 'days':return z('days');case 'count':return z('num');case 'phone_tilt':return z('ptl',{o:word(A[0],CLE.lr,'direction')});
        case 'power':return z('pow',{c:port(A[0])});case 'distance':return z('sd',{c:port(A[0],'sen')});case 'colour':case 'color':return z('sc',{c:port(A[0],'sen')});case 'angle':return z('ang',{c:port(A[0],'lego')});case 'model_tilt':if(!clSen().length) throw 'Model tilt needs a LEGO hub.';return z('mtl',{o:word(A[0],CLE.lr,'direction')})}
      throw yn(a)?'A yes or no cannot stand where a number goes.':'There is no value called '+F+'.'};
    var cond=function(a){if(!a||a.id==='none') return null;var A=a.a;
      if(a.op==='and'||a.op==='or') return {k:'and',o:a.op==='or'?1:0,a:cond(a.a),b:cond(a.b)};if(a.op==='not') return {k:'not',a:cond(a.a)};
      if(a.op&&/^(<|>|==|!=|<=|>=)$/.test(a.op)){var x=a.a,y=a.b,r;
        if(x.f==='distance'&&y.n!=null&&/^[<>]$/.test(a.op)&&y.n>=1&&y.n<=25&&y.n===Math.round(y.n)){r={k:'dist',c:port(x.a[0],'sen'),v:y.n};if(a.op==='>') r.o=1;return r}
        if((x.f==='colour'||x.f==='color')&&/^[!=]=$/.test(a.op)&&(y.id||y.s)){r={k:'col',c:port(x.a[0],'sen'),v:word(y,clCol(),'colour')};return a.op==='!='?{k:'not',a:r}:r}
        r={k:'cmp',o:{'<':0,'>=':0,'==':1,'!=':1,'>':2,'<=':2}[a.op],a:val(x),b:val(y)};return /^(>=|<=|!=)$/.test(a.op)?{k:'not',a:r}:r}
      switch(a.f){case 'tilt':return {k:'tilt',v:word(A[0],CLE.eq.length?['left','right','forward','back']:[],'direction')};case 'leans':if(!clSen().length) throw '\u201cleans\u201d needs a LEGO hub.';return {k:'lean',v:word(A[0],CLE.lean,'direction')};case 'stuck':return {k:'stk',c:port(A[0],'lego')};case 'count_reaches':return {k:'cnt',v:num(A[0],1,999,'Count')};
        case 'button':var K=Object.keys(CLE.key);return {k:'key',o:CLE.key[K[word(A[0],K,'button')]]};case 'shaken':return {k:'shk'};case 'contains':return {k:'has',a:val(A[0]),b:val(A[1])};case 'list_has':return {k:'lhas',n:str(A[0]),a:val(A[1])};case 'arg':return {k:'argb',n:str(A[0])}}
      throw a.f?'There is no question called '+a.f+'.':'A question with yes or no belongs here.'};
    var cur=null,J=pgDrives(),lit=function(a){return a&&a.n!=null};
    var need0=function(o,inside){if(inside&&!o.k.length) throw 'Nothing stands under this line.';if(!inside&&o.k.length) throw 'Nothing can stand under this line.'};
    var list=function(ks){var o=[];ks.forEach(function(k,i){cur=k.r;try{var z=o[o.length-1];if(z&&(z.t==='for'||z.t==='end')&&!z.off) throw 'Nothing can come after '+(z.t==='for'?'forever()':'end_program()')+' on the same level.';var s=one(k,ks,i,o);if(s) o.push(s)}catch(m){k.badIf=/^(off:\s*)?if\b/.test(k.r.x);err(k.r,m);k.k.length&&list(k.k)}});return o.filter(function(s){return !(s.t==='note'&&s.tx==='empty')})};
    var one=function(k,ks,i,out){var x=k.r.x,off=/^off:\s*/.test(x);if(off) x=x.replace(/^off:\s*/,'');var colon=/:$/.test(x);x=x.replace(/\s*:$/,'');
      if(x==='else'){var p=out[out.length-1];if(i&&ks[i-1].badIf){list(k.k);return null}if(!p||p.t!=='if'||p.x||i&&!/^(off:\s*)?if\b/.test(ks[i-1].r.x)) throw '\u201celse\u201d has no \u201cif\u201d right above it.';need0(k,true);p.x=list(k.k);return null}
      if(/^(forever|together|in_order)$/.test(x)) x+='()';var e=clExp(clTok(x));if(!e.f) throw 'This is not a block.';var A=e.a,F=e.f,s=null,inn=false,E=function(a){return a?word(a,CLE.ez,'soft start'):0};
      switch(F){
        case 'run':need(A,3,4,F);s=lit(A[1])&&lit(A[2])?{t:'run',c:port(A[0],'mot'),p:num(A[1],-100,100,'Power'),d:num(A[2],.1,600,'Time'),e:E(A[3])}:{t:'vrun',c:port(A[0],'mot'),w:{a:val(A[1]),b:val(A[2])}};break;
        case 'keep':need(A,2,2,F);s=lit(A[1])?{t:'set',c:port(A[0]),p:num(A[1],-100,100,'Power')}:{t:'vset',c:port(A[0]),w:{a:val(A[1])}};break;
        case 'stop':need(A,0,1,F);s={t:'stop',c:!A[0]||A[0].id==='all'?-1:port(A[0])};break;
        case 'drive':need(A,3,4,F);var j=J[A[3]?word(A[3],J.map(function(_,n){return 'stick'+(n+1)}),'joystick'):0],m=word(A[0],CLE.eq,'direction');s=lit(A[1])&&lit(A[2])?{t:'drive',j:j,m:m,p:num(A[1],1,100,'Power'),d:num(A[2],.1,600,'Time')}:{t:'vdrv',j:j,o:m,w:{a:val(A[1]),b:val(A[2])}};break;
        case 'ramp':need(A,4,4,F);s={t:'ramp',c:port(A[0],'mot'),p:num(A[1],-100,100,'Power'),z:num(A[2],-100,100,'Power'),d:num(A[3],.1,600,'Time')};break;
        case 'turn_motor':need(A,3,3,F);var pw=num(A[2],1,100,'Power');s=lit(A[1])?{t:'turn',c:port(A[0],'lego'),v:num(A[1],-3600,3600,'Angle'),p:pw}:{t:'vturn',c:port(A[0],'lego'),p:pw,w:{a:val(A[1])}};break;
        case 'servo':need(A,2,2,F);s=lit(A[1])?{t:'servo',c:port(A[0],'srv'),v:num(A[1],-3600,3600,'Angle')}:{t:'vsrv',c:port(A[0],'srv'),w:{a:val(A[1])}};break;
        case 'follow_tilt':need(A,3,3,F);s={t:'fol',c:port(A[0],'mot'),a:word(A[1],CLE.lr,'direction'),p:num(A[2],1,100,'Power')};break;
        case 'drive_cm':need(A,2,2,F);s={t:'cm',o:word(A[0],['forward','back'],'direction'),w:{a:val(A[1])}};break;case 'turn_model':need(A,2,2,F);s={t:'deg',o:word(A[0],['right','left'],'direction'),w:{a:val(A[1])}};break;
        case 'light':need(A,3,5,F);s={t:'light',c:port(A[0],'lit'),m:word(A[1],CLE.lt,'light mode'),d:num(A[2],.1,600,'Time'),p:A[3]?num(A[3],0,100,'Brightness'):100,e:E(A[4])};break;
        case 'hub_light':if(!clSen().length) throw 'The hub light needs a LEGO hub.';s={t:'led',o:word(A[0],CLE.led,'colour')};break;case 'say':need(A,1,2,F);s=A[1]?{t:'say',w:{a:val(A[0]),b:val(A[1])}}:{t:'sayk',w:{a:val(A[0])}};break;
        case 'wait':need(A,1,1,F);s=lit(A[0])&&A[0].n>=.1?{t:'wait',d:num(A[0],.1,600,'Time')}:{t:'vwait',w:{a:val(A[0])}};break;case 'wait_random':need(A,2,2,F);s={t:'rnd',d:num(A[0],.1,600,'Time'),u:num(A[1],.1,600,'Time')};break;
        case 'wait_until':need(A,1,2,F);s={t:'until',q:cond(A[0])};if(A[1]) s.u=num(A[1],.1,600,'Time');break;case 'wait_tap':s={t:'tap',tx:A[0]?txt(A[0].s||A[0].id||''):''};break;
        case 'repeat':need(A,1,1,F);inn=true;need0(k,true);s=lit(A[0])&&A[0].n>=1&&A[0].n<=99?{t:'rep',n:A[0].n,s:list(k.k)}:{t:'vrep',w:{a:val(A[0])},s:list(k.k)};break;case 'repeat_until':inn=true;need(A,1,1,F);need0(k,true);var rq=cond(A[0]);s={t:'ru',s:list(k.k),q:rq};break;
        case 'forever':case 'together':case 'in_order':inn=true;need0(k,true);s={t:{forever:'for',together:'all',in_order:'grp'}[F],s:list(k.k)};break;case 'if':inn=true;need(A,1,1,F);need0(k,true);var iq=cond(A[0]);s={t:'if',q:iq,s:list(k.k)};break;
        case 'count_set':s={t:'cset',v:num(A[0],0,999,'Count')};break;case 'count_add':s={t:'cadd',v:num(A[0],-1,1,'Count')<0?-1:1};break;
        case 'run_program':var pn=str(A[0]),u=C.seq.filter(function(z){return z.name.toLowerCase()===pn.toLowerCase()})[0];if(!u) throw 'This model has no program called \u201c'+pn+'\u201d.';s={t:'prog',id:u.id};break;
        case 'end_program':s={t:'end'};break;case 'stop_this':s={t:'endt',o:1};break;case 'stop_others':s={t:'endt',o:2};break;case 'note':s={t:'note',tx:A[0]?txt(A[0].s||A[0].id||''):''};break;case 'ask':need(A,1,1,F);s={t:'ask',w:{a:val(A[0])}};break;case 'timer_reset':s={t:'tmr0'};break;
        case 'send':s={t:'msg',n:str(A[0]),o:0};break;case 'send_wait':s={t:'msg',n:str(A[0]),o:1};break;case 'set':need(A,2,2,F);s={t:'var',n:str(A[0]),w:{a:val(A[1])}};break;case 'change':need(A,2,2,F);s={t:'vadd',n:str(A[0]),w:{a:val(A[1])}};break;
        case 'show_var':case 'hide_var':s={t:'vsee',n:str(A[0]),o:F==='show_var'?1:0};break;case 'show_list':case 'hide_list':s={t:'lsee',n:str(A[0]),o:F==='show_list'?1:0};break;
        case 'list_add':need(A,2,2,F);s={t:'ladd',n:str(A[0]),w:{a:val(A[1])}};break;case 'list_delete':need(A,2,2,F);s={t:'ldel',n:str(A[0]),w:{a:val(A[1])}};break;case 'list_clear':s={t:'lclr',n:str(A[0])};break;
        case 'list_insert':need(A,3,3,F);s={t:'lins',n:str(A[0]),w:{b:val(A[1]),a:val(A[2])}};break;case 'list_replace':need(A,3,3,F);s={t:'lrep',n:str(A[0]),w:{a:val(A[1]),b:val(A[2])}};break;
        case 'my':var dn=str(A[0]),d=DF['$'+dn.toLowerCase()];if(!d) throw 'There is no \u201cdefine\u201d for '+dn+'.';need(A,d.a.length+1,d.a.length+1,dn);s={t:'call',id:d.id,n:d.n,w:{}};d.a.forEach(function(z,n){s.w[z.i]=z.k==='b'?cond(A[n+1]):val(A[n+1])});break;
        default:throw 'There is no block called '+F+'.'}
      if(!inn) need0(k,false);if(off) s.off=1;return s};
    var heads=[];root.k.forEach(function(k,i){cur=k.r;try{var x=k.r.x,off=/^off:\s*/.test(x);x=x.replace(/^off:\s*/,'').replace(/\s*:$/,'');if(x==='start') x='start()';var e=clExp(clTok(x));
        if(e.f==='program'){if(!name) name=e.a[0]&&(e.a[0].s||e.a[0].id)||'';k.k.forEach(function(z){root.k.push(z)});return}var o={k:k,off:off,f:e.f,a:e.a};
        if(e.f==='define'){var n=str(e.a[0]),used={};o.d={id:uid(),n:qName(n),a:e.a.slice(1).map(function(z,q){return {i:'p'+q,n:qName(str(z)),k:z.ty==='yesno'?'b':z.ty==='text'?'t':'n'}})};DF['$'+n.toLowerCase()]=o.d}
        else if(!/^(start|when|receive)$/.test(e.f)) throw 'This line must stand under start(), when(), receive() or define().';heads.push(o)}catch(m){err(k.r,m)}});
    var out=[],y=10;heads.forEach(function(o){cur=o.k.r;try{var s={x:10,y:y};if(o.off) s.off=1;if(o.f==='start') s.h=1;else if(o.f==='when'){s.h=2;s.q=cond(o.a[0])}else if(o.f==='receive'){s.h=3;s.m=str(o.a[0])}else{s.h=4;s.id=o.d.id;s.n=o.d.n;s.a=o.d.a}
        need0(o.k,true);s.s=list(o.k.k);var n=0;pgEach(s.s,function(q){n+=q.s?1.7:1});y+=Math.round(110+n*64);out.push(s)}catch(m){err(o.k.r,m)}});
    if(!out.some(function(s){return s.h===1||s.h===2})&&!bad.length) bad.push({n:1,x:'',t:'The program has no start().'});
    bad.sort(function(a,b){return a.n-b.n});var raw={v:1,s:out,va:Object.keys(NW.v),li:Object.keys(NW.l)},pg=cleanPg(raw);
    if(!bad.length&&(String(src).length>CL_MAX||!pg||pgCount(raw)!==pgCount(pg))) bad.push({n:0,x:'',t:'The program is too long or too deep. Ask for a shorter one, 100 lines at most.'});
    return {name:qName(name)||'From Claude',pg:pg,bad:bad,note:note,cut:cut}}
  // the names a program makes itself: variables, lists, boxes of its own blocks
  function clNames(rows){var N=function(){return Object.create(null)},o={v:N(),l:N(),a:N(),b:N()};rows.forEach(function(r){var m,x=r.x,R=/\b(set|change|show_var|hide_var|var)\(\s*("([^"]+)"|\w+)/g;while((m=R.exec(x))) o.v[m[3]||m[2]]=1;R=/\b(list_\w+|show_list|hide_list|list)\(\s*("([^"]+)"|\w+)/g;while((m=R.exec(x))) o.l[m[3]||m[2]]=1;
      if(/^(off:\s*)?define\(/.test(x)){R=/,\s*("([^"]+)"|\w+)\s+(number|text|yesno)/g;while((m=R.exec(x))) o[m[3]==='yesno'?'b':'a'][m[2]||m[1]]=1}});return o}
  // ---- what is copied for Claude ----
  function clPrompt(wish,q){
    var act=activeIdx(),lego=clSen().length>0,srv=act.filter(function(i){return !!pgSvR(i)}),mot=act.filter(function(i){return !tkLight(i)}),J=pgDrives(),o=[],kid=function(i){return clTag(i)+' = '+(tkLight(i)?'light':srv.indexOf(i)>=0?'servo':lgSenPorts().indexOf(i)>=0?'sensor':'motor')+' "'+tkName(i)+'"'};
    o.push('You write programs for MK6 Console, an app that drives a toy brick model with motors. Write one program for the wish at the end.','',
    'ANSWER','1. One short sentence, in the language of the wish, on what the model will do.','2. One code block with the whole program and nothing else. Its first line is program("Name") (name of 20 letters at most), its last line is end.','Use only the lines listed here. If the wish needs something that is not listed, say so in the sentence and leave it out.','',
    'MODEL',act.map(kid).join('\n'),'drive() uses '+J.map(function(j,i){return (i?'stick'+(i+1)+': ':'')+pgDriveTx(j)}).join('; ')+'.',lego?'It has a LEGO hub: sensors and motor angles work.':'It has no sensors. Distance, colour, motor angle and model lean are not available.','',
    'RULES','Two spaces for each level. A line that ends in : needs lines under it. Times are seconds. Power is 1 to 100; below 0 turns a motor the other way. Use 40 to 60 unless the wish asks for more.','run and drive stop by themselves after their time, and the next line then starts. keep stays on until stop.','Finish a program that uses keep with stop(all). forever() must be the last line of its level.','A value can be a number, "text", a variable name, or a sum such as (speed + 10) * 2. A text has 30 letters at most, a name 20.','',
    'STARTS (not moved in)','start():   runs on Play','when(question):   runs each time the question becomes true, while the program runs','receive(message):   runs when send(message) is used','define(name, box number, box text, box yesno):   your own block; use it with my(name, value, ...), and arg(box) inside it','',
    'MOTORS','drive(forward|back|left|right, power, seconds'+(J.length>1?', stick2':'')+')','run(port, power, seconds)   add soft or slow as a 4th value for a gentle start and stop','keep(port, power)','stop(port|all)','ramp(port, from power, to power, seconds)','follow_tilt(port, leftright|forwardback, most power)',
    'drive_cm(forward|back, cm)   turn_model(left|right, degrees)   only when the wish gives cm or degrees');
    if(srv.length) o.push('servo(port, degrees)');if(lego) o.push('turn_motor(port, degrees, power)');
    if(act.some(tkLight)) o.push('light(port, on|blink|pulse|off, seconds)');if(lego) o.push('hub_light(green|red|blue|yellow|off)');
    o.push('','FLOW','wait(seconds)   wait_random(from, to)   wait_until(question)   wait_until(question, most seconds)   wait_tap("text")','repeat(times):   repeat_until(question):   forever():   if(question):   else:','together():   the lines under it run at the same time; put several lines under in_order(): to keep them one after another','end_program()   stop_this()   stop_others()   send(message)   send_wait(message)   note("text")');
    var ps=C.seq.filter(function(x){return x!==q&&pgHas(x)&&!/["\\]/.test(x.name)}).slice(0,10);if(ps.length) o.push('run_program('+ps.map(function(x){return JSON.stringify(x.name)}).join('|')+')');
    o.push('','SCREEN','say("text", seconds)   say("text")   ask("question")   then answer()','','QUESTIONS (yes or no)','tilt(left|right|forward|back)   the phone is tilted','shaken()   button(A|B|X|Y|L1|R1|L2|R2|up|down|left|right|any)   a gamepad button is held');
    if(lego) o.push('distance(port) < 10   in cm, 1 to 25','colour(port) == '+clCol().filter(Boolean).join('|'),'stuck(port)   leans(left|right|forward|back|any)   the model leans');
    o.push('a < b   a > b   a == b   and   or   not   contains(text, text)   list_has(list, value)   count_reaches(number)','','VALUES','set(name, value)   change(name, by)   show_var(name)   random(from, to)   round(x)   mod(a, b)   abs(x)   sqrt(x)   sin(x)   cos(x)   join(a, b)   length(text)   letter(place, text)','timer()   timer_reset()   phone_tilt(leftright|forwardback)   power(port)   now(hour|minute|second)   count()   count_set(number)   count_add(1)'+(lego?'   distance(port)   angle(port)   model_tilt(leftright|forwardback)':''),
    'list_add(list, value)   list_item(list, place)   list_length(list)   list_delete(list, place)   list_clear(list)   list_insert(list, place, value)   list_replace(list, place, value)   list_find(list, value)','',
    'EXAMPLE','```',clText(cleanPg({v:1,s:[{x:0,y:0,h:1,s:[{t:'rep',n:2,s:[{t:'drive',j:J[0],m:0,p:50,d:2},{t:'wait',d:.5},{t:'drive',j:J[0],m:1,p:50,d:2}]}].concat(mot.length?[{t:'run',c:mot[mot.length-1],p:40,d:1,e:0}]:[],[{t:'stop',c:-1}])}]}),'There and back'),'```','');
    if(q) o.push('PROGRAM NOW (change this one, and send all of it back)','```',clText(pgOf(q),q.name),'```','');
    o.push('WISH',wish||'(Ask me in one short question what the model should do.)');return o.join('\n')}
  // sent back to Claude in the same chat
  function clFix(r){return ['MK6 Console could not read that program.'].concat(r.bad.map(function(b){return (b.n?'Line '+b.n+(b.x?', '+b.x:'')+': ':'')+b.t}),r.cut?['The program stops before its last line, end.']:[],['Send the whole program again in one code block, from program("Name") to end. Use only the lines from my first message.']).join('\n')}
  // ---------- the screens ----------
  // q = the program from Claude while it is only being looked at: not in the list, not saved, and nothing can run it until Keep
  var CL={q:null,m:'',tgt:''},CLK='mk6ask';
  var CLI={copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',paste:'<path d="M11 14h10"/><path d="M16 4h2a2 2 0 0 1 2 2v1.344"/><path d="m17 18 4-4-4-4"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113"/><rect x="8" y="2" width="8" height="4" rx="1"/>',check:'<path d="M20 6 9 17l-5-5"/>',alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>'};
  function clI(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+CLI[k]+'</svg>'}
  function clBtn(h,on,pri){var b=document.createElement('button');b.type='button';b.className='cl-b'+(pri?' pri':'');b.innerHTML=h;b.addEventListener('click',function(){feedback('tap');on()});return b}
  // ---- the way out and the way back ----
  // Android's own clipboard: the page itself may not read it. Reading happens only on a tap of Paste.
  function clSend(t){var ok=false;try{ok=!!(NB&&NB.clipWrite&&NB.clipWrite(t))}catch(_){}
    if(!ok){v2Copy(t,'Copied. Paste it in Claude and send it.')}
    var w=0;try{w=NB&&NB.openClaude?NB.openClaude():0}catch(_){}
    if(ok) toast(w===1?'Copied. Paste it in Claude and send it.':w===2?'Copied. The Claude app is not on this phone, so its website opens. Paste it there and send it.':'Copied. Open Claude yourself, paste it and send it.',6000)}
  function clRead(){try{return NB&&NB.clipRead?String(NB.clipRead()||''):''}catch(_){return ''}}
  // the wish stays until a program is kept, also when Android closes the app behind Claude
  function clDraft(v){try{if(v===undefined){var o=JSON.parse(localStorage.getItem(CLK)||'null');return o&&o.m===store.active&&o.q===CL.tgt?String(o.w||'').slice(0,600):''}if(v) localStorage.setItem(CLK,JSON.stringify({m:store.active,q:CL.tgt,w:v.slice(0,600)}));else localStorage.removeItem(CLK)}catch(_){}return ''}
  function clStep(n,t,p,b){var d=document.createElement('div');d.className='cl-s';d.innerHTML='<i>'+n+'</i><div><b>'+t+'</b><p>'+p+'</p></div>';d.lastChild.appendChild(b);return d}
  function clOpen(q){if(kidOn()||C.seq.length>=MAX_SEQ) return;CL.tgt=q?q.id:'';
    var sh=b7Sheet(q?'Change with Claude':'Ask Claude'),bx=document.createElement('div'),w;bx.className='cl';sh.in.appendChild(bx);
    bx.innerHTML='<label class="cl-l" for="clW"></label><textarea id="clW" maxlength="600"></textarea>';$('.cl-l',bx).textContent=q?'What should change in \u201c'+(q.name||'(unnamed)')+'\u201d?':'What should the model do?';
    w=$('#clW',bx);w.placeholder=q?'Go slower, and stop when I tilt the phone back':'Drive a square, then lift the arm';w.value=clDraft();w.addEventListener('input',function(){clDraft(w.value)});
    bx.appendChild(clStep(1,'Send it to Claude','Tap the button, then paste and send it in the Claude app. The names of your ports and programs, and the block list, go with it.',clBtn(clI('copy')+'Copy and open Claude',function(){w.blur();clSend(clPrompt(w.value.trim(),q))},1)));
    bx.appendChild(clStep(2,'Bring the answer back','In Claude, tap Copy on the box with the program. Come back here and tap Paste.',clBtn(clI('paste')+'Paste the answer',function(){w.blur();clPaste(sh)})));
    bx.insertAdjacentHTML('beforeend','<p class="cl-n">Free with your own Claude account. The model does not move until you tap Play.</p>')}
  function clPaste(sh,text){var t=text===undefined?clRead():text,r=clParse(t);if(sh) sh.close();
    if(r.none) return clSheet('No program in what you copied',[['alert',t.trim()?'In Claude, tap Copy on the box with the program, then come back here.':'Nothing is copied, or this phone did not let MK6 read it.','It starts with program(\u201cName\u201d) and ends with end.']],0,!t.trim());
    if(r.bad.length||r.cut){var l=r.bad.slice(0,6).map(function(b){return ['alert',b.t,b.n?'Line '+b.n:'',b.x]});if(r.bad.length>6) l.push(['alert','And '+(r.bad.length-6)+' more.','']);if(r.cut) l.push(['alert','The answer stops before its end.','The last line, end, is missing.']);
      return clSheet('This answer needs a fix',l,r)}
    clCheck(r)}
  function clSheet(t,l,r,box){var sh=b7Sheet(t),bx=document.createElement('div'),row=function(b,g){var d=document.createElement('div');d.className='cl-r';d.style.marginTop=g+'px';d.appendChild(b);bx.appendChild(d)};bx.className='cl';sh.in.appendChild(bx);
    bx.innerHTML='<p>Nothing was added to your programs.'+(r?' Send the fix in the same Claude chat, and it writes the program again.':'')+'</p><ul class="cl-e">'+l.map(function(x){return '<li>'+clI(x[0])+'<span>'+tkEsc(x[1])+(x[2]?'<small>'+tkEsc(x[2])+'</small>':'')+(x[3]?'<code>'+tkEsc(x[3].slice(0,160))+'</code>':'')+'</span></li>'}).join('')+'</ul>';
    // some phones keep the clipboard from apps: then a long press in this box does the same
    if(box){bx.insertAdjacentHTML('beforeend','<label class="cl-l" for="clB" style="margin-top:12px">Or hold a finger in this box and tap Paste</label><textarea id="clB"></textarea>');var a=$('#clB',bx);a.addEventListener('input',function(){if(a.value.trim()) clPaste(sh,a.value)})}
    if(r) row(clBtn(clI('copy')+'Copy the fix for Claude',function(){clSend(clFix(r))},1),14);
    row(clBtn(clI('paste')+'Paste again',function(){clPaste(sh)},!r),r?10:14)}
  // the answer as real blocks in the real editor
  function clCheck(r){if(S.play||S.rec){toast('Stop what is playing first, then paste again.');return}
    var nm=r.name,k=2;while(C.seq.some(function(s){return s.name===nm})) nm=r.name.slice(0,20)+' '+(k++);
    CL.q={id:uid(),name:nm,loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:activeIdx().slice(0,4),z:null,mk:[]},pg:r.pg};CL.m=store.active;clShow(r.note)}
  function clShow(notes){var q=CL.q;pgeOpen();var el=PGE.el;if(!el||PGE.q!==q){CL.q=null;return}
    var b=document.createElement('div'),n=pgCount(q.pg),ps=pgChans(q.pg).map(tagOf);el.classList.add('clk');b.className='cl-k cl';b.setAttribute('role','region');b.setAttribute('aria-label','Check the program from Claude');
    b.innerHTML='<span class="t">From Claude. Check it before you keep it.<small>'+n+' block'+(n===1?'':'s')+' \u00b7 '+tkEsc(pgLenTx(q))+(ps.length?' \u00b7 uses '+tkEsc(ps.join(', ')):'')+'</small>'+(notes&&notes.length?'<small class="w">'+tkEsc(notes[0].t)+(notes.length>1?' And '+(notes.length-1)+' more.':'')+'</small>':'')+'</span>';
    b.appendChild(clBtn('Discard',function(){pgeClose()}));b.appendChild(clBtn(clI('check')+'Keep',function(){clKeep(b)},1));$('.pge-top',el).after(b);if(PGE.ws){pglPut();pglHome()}}
  function clKeep(b){var q=CL.q;if(!q||PGE.q!==q) return;if(C.seq.length>=MAX_SEQ){toast('This model already has '+MAX_SEQ+' programs. Delete one first.');return}
    pgeSave();CL.q=null;C.seq.push(q);seqCur_=q.id;b.remove();PGE.el.classList.remove('clk');if(PGE.ws){var a=PGL.g.free.t;pglPut();pglNudge(a)}clDraft('')
    save();syncSeq();pgeSize();pgePaint();feedback('ok');toast('Saved as a new program. Tap Play when the model is ready.',4000)}
  // the editor closed without Keep: the answer is gone, but Undo opens it again
  function clLeft(q){var m=CL.m;CL.q=null;if(m!==store.active) return;undoToast('Program from Claude not kept',function(){if(store.active!==m||PGE.el||S.play||S.rec) return;CL.q=q;clShow()})}


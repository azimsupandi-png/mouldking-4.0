/* MK6 Console app code. Loaded after the first frame so the window appears at once.
   Each block is wrapped on its own so one failing block cannot stop the others. */

document.documentElement.classList.remove('booting');

/* Port colour tags A-F: one colour per channel letter, shared by the wiring plugs, the wiring labels and the dashboard chips */
var PCOL={A:'#E24B4A',B:'#1D9E75',C:'#3A9BDC',D:'#FFC400',E:'#9B5DE5',F:'#A0663C'};
// one icon set for the whole app (line icons, 24×24); the padlock is drawn gold like before
var ICO={lock:'<g stroke="#ffc400" stroke-width="2.2"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></g>',
  unlock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" />',
  star:'<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.3 2.9 1.1-6L3.4 9.5l6-.8z" fill="currentColor"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />',
  pen:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />',x:'<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
  gear:'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" />',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  grid:'<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />',
  wave:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />',size:'<path d="M15 3h6v6" /><path d="m21 3-7 7" /><path d="m3 21 7-7" /><path d="M9 21H3v-6" />',updown:'<path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" />'};
// ---- Error log: problems that used to fail silently are written here (Settings > Error log); the same one in a row is counted ----
var ERRLOG=[];try{ERRLOG=JSON.parse(localStorage.getItem('mk6err')||'[]');if(!Array.isArray(ERRLOG)) ERRLOG=[]}catch(_){ERRLOG=[]}
function mk6Err(where,e){try{
  var m=String((e&&(e.message||e.name))||e||'unknown').slice(0,160),d=new Date(),p=function(n){return (n<10?'0':'')+n},
    ts=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds()),last=ERRLOG[ERRLOG.length-1];
  if(last&&last.w===where&&last.m===m){last.n=(last.n||1)+1;last.t=ts} else {ERRLOG.push({t:ts,w:where,m:m,n:1});if(ERRLOG.length>80) ERRLOG.shift()}
  clearTimeout(mk6Err.tm);mk6Err.tm=setTimeout(function(){try{localStorage.setItem('mk6err',JSON.stringify(ERRLOG.slice(-40)))}catch(_){}},500);
}catch(_){}}
function mk6ErrText(){return ERRLOG.map(function(x){return x.t+'  '+x.w+': '+x.m+(x.n>1?'  (\u00d7'+x.n+')':'')}).join('\n')}
window.addEventListener('error',function(e){if(/ResizeObserver loop/.test(String(e.message||''))) return; /* a harmless browser notice, not a bug */ mk6Err('Script',e.error||e.message)});
window.addEventListener('unhandledrejection',function(e){mk6Err('Script',e.reason)});
// screen-only timers: they do nothing while the app is in the background, and board ones only run on the Drive page
function uiEvery(fn,ms,board){return setInterval(function(){if(document.hidden) return;if(board&&document.documentElement.getAttribute('data-v')!=='drive') return;fn()},ms)}
function icoSvg(k,cls){return '<svg class="ico'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICO[k]||'')+'</svg>'}
function pcolOf(t){var m=/([A-F])\d?\+?$/.exec(String(t||'').trim());return m?PCOL[m[1]]:''}
function pcolInk(c){return c===PCOL.D?'#141414':'#ffffff'}
(function(){
  var q=0;
  function paint(){q=0;var n=document.querySelectorAll('.bdw-chip,.ch-head .tag');
    for(var i=0;i<n.length;i++){var e=n[i],c=pcolOf(e.textContent);if(e._pc===c) continue;e._pc=c;
      if(c){e.style.background=c;e.style.color=pcolInk(c);if(e.classList.contains('tag')) e.style.borderLeftColor=c}
      else{e.style.background='';e.style.color='';e.style.borderLeftColor=''}}}
  function soon(){if(!q) q=requestAnimationFrame(paint)}
  try{new MutationObserver(soon).observe(document.documentElement,{childList:true,subtree:true,characterData:true})}catch(e){}
  if(document.readyState!=='loading') soon();else document.addEventListener('DOMContentLoaded',soon);
})();

/* ---- block 1 ---- */
try{
(function(){
  // Skip DOM writes that do not change anything: fewer style recalcs and repaints on slow phones
  try{
    var d=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
    if(d&&d.set&&d.get) Object.defineProperty(Node.prototype,'textContent',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){var n=v==null?'':String(v);if(this.nodeType===1&&this.childNodes.length===1&&this.firstChild.nodeType===3&&this.firstChild.data===n) return;if(this.nodeType===1&&n===''&&!this.firstChild) return;d.set.call(this,v)}});
    var sa=Element.prototype.setAttribute;
    Element.prototype.setAttribute=function(k,v){if(this.getAttribute(k)===String(v)) return;return sa.call(this,k,v)};
    var h=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'hidden');
    if(h&&h.set&&h.get) Object.defineProperty(HTMLElement.prototype,'hidden',{configurable:true,enumerable:h.enumerable,get:h.get,set:function(v){if(!!h.get.call(this)===!!v) return;h.set.call(this,v)}});
  }catch(_){}
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 2 ---- */
try{
(function(){
  var NMAX=18, PER=6, L='ABCDEF';
  // parts a port can show in the wiring picture (mk_ = Mould King motors)
  var PF_OK=['m','l','xl','bg','sv','lt','mk_m','mk_l','mk_xl','mk_sv'];
  var MAX_REC_MS=90000, MAX_PTS=1800, MAX_RECS=10, MAX_MODELS=30;
  var NB=window.MK6Bridge||null;
  if(typeof document.addEventListener==='function') document.addEventListener('contextmenu',function(e){var t=e.target&&e.target.tagName;if(t==='INPUT'&&e.target.type!=='range'&&e.target.type!=='checkbox')return;if(t==='TEXTAREA')return;e.preventDefault()});
  var S={connected:!NB,estop:false,rec:null,play:null,loop:false,turbo:[]};
  var $=function(s,r){return (r||document).querySelector(s)};
  var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
  var fmt=function(n){return n>0?'+'+n:String(n)};
  // Colour palette for value colours: normal (green / amber / red) or colour-blind safe (sky blue / orange / vermillion)
  var PAL={g:'#1D9E75',o:'#EF9F27',r:'#E24B4A',b:'#378ADD'};
  var PAL0={g:'#1D9E75',o:'#EF9F27',r:'#E24B4A',b:'#378ADD'}, PALCB={g:'#56B4E9',o:'#E69F00',r:'#D55E00',b:'#CC79A7'};
  function palSet(cb){var src=cb?PALCB:PAL0;for(var k in src) PAL[k]=src[k];if(typeof MTH!=='undefined'){MTH[0][0]=PAL.g;MTH[0][1]=PAL.o;MTH[0][2]=PAL.r;MTH[0][3]=PAL.b}}
  // Value text for widget heads; with direction marks on, +40 shows as ▲40 and -40 as ▼40
  var DIRMK=true; // values show ▲/▼ for direction
  function fmtV(n){n=Math.round(+n||0);return DIRMK?(n>0?'\u25B2'+n:n<0?'\u25BC'+(-n):'0'):fmt(n)}
  function fmtTime(ms){ms=+ms;if(!isFinite(ms)||ms<0) ms=0;var s=Math.floor(ms/1000);return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
  function num(v,lo,hi,d){v=+v;return (v>=lo&&v<=hi)?v:d}
  function uid(){return 'p'+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36)}

  /* ---------- Models (profiles) ---------- */
  var DEF=['Left wheel','Right wheel','Arm','Scoop','Winch','Lights'];
  var TR={'Tetapan asas':'Basic setup','Kereta 2 motor (contoh)':'2-motor car (example)','Jentera (contoh)':'Excavator (example)',
    'Roda kiri':'Left wheel','Roda kanan':'Right wheel','Lengan':'Arm','Penyodok':'Scoop','Lampu':'Lights','Lampu depan':'Headlights',
    'Saluran D':'Channel D','Saluran E':'Channel E','Saluran F':'Channel F','Track kiri':'Left track','Track kanan':'Right track','Baldi':'Bucket','Putar':'Swing'};
  function tr(s){return Object.prototype.hasOwnProperty.call(TR,s)?TR[s]:s}
  function baseCfg(names){
    var ch=[];
    for(var i=0;i<NMAX;i++) ch.push({name:(names&&i<names.length)?names[i]:(i<PER?DEF[i]:'Channel '+L[i%PER]),inv:false,max:100,rmax:0,rmp:-1,hm:0,ha:-90,hb:90,hs:50,off:0,cv:[25,50,75],trim:0,kind:'slider',blink:'off',bright:100,stp:5,la:0,ls:0});
    return {ch:ch,limit:100,ramp:60,zone:100,testPwr:60,dash:true,dgv:2,hubNames:['','',''],spring:true,s1:{mode:'axis',a:0,b:1,hold:false},s2:{mode:'axis',a:2,b:3,hold:false},hubs:[0,-1,-1],hubT:[6,6,6],hubA:[{a:'',n:''},{a:'',n:''},{a:'',n:''}],stall:true,layout:'std',board:[],tilt:{on:false,sens:45,inv:false,all:false,dz:4,ex:0,c0:null},accent:0,accentV:3,pad:{on:true,dead:12,trig:-1,map:{}},safety:{idle:60,warn:30,run:0},seq:[],rec:[]};
  }
  // a hub is its module number plus its type (MK 6.0 or MK 4.0): the same module number may be used once per type
  function cleanHubs(h,ty){
    var out=[-1,-1,-1],s,t;ty=ty||[6,6,6];
    for(s=0;s<3;s++){var v=Math.round(+(h&&h[s]));out[s]=(v>=0&&v<=2)?v:-1}
    for(s=1;s<3;s++) for(t=0;t<s;t++) if(out[s]>=0&&out[s]===out[t]&&ty[s]===ty[t]&&ty[s]<14) out[s]=-1;
    if(out[0]<0){var m=0;while(out.some(function(x,k){return x===m&&ty[k]===ty[0]})) m++;out[0]=m}
    return out;
  }
  var PAD_BTNS=[0,1,2,3,4,5,10,11,12,13,14,15];
  function pickOf(v,list,def){v=+v;return list.indexOf(v)>=0?v:def}
  var MAX_SEQ=10, MAX_STEPS=30, MAX_TL=10, MAX_TLLANES=6, MAX_TLPTS=16;
  // Timelines: one lane per channel, points [time s, value, shape 0 smooth / 1 straight / 2 jump]
  function cleanTls(r){
    var out=[];if(!Array.isArray(r)) return out;
    r.slice(0,MAX_TL).forEach(function(x){
      if(!x||typeof x!=='object'||typeof x.id!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(x.id)) return;
      var dur=Math.round(num(x.dur,1,60,5)*2)/2, lanes=[], used={};
      (Array.isArray(x.lanes)?x.lanes:[]).slice(0,MAX_TLLANES).forEach(function(l){
        if(!l||typeof l!=='object') return;var c=Math.round(+l.c);if(!(c>=0&&c<NMAX)||used[c]) return;used[c]=1;
        var pts=[];(Array.isArray(l.pts)?l.pts:[]).slice(0,MAX_TLPTS).forEach(function(q){if(!Array.isArray(q)) return;var t=Math.round(num(q[0],0,dur,0)*10)/10,v=Math.round(num(q[1],-100,100,0)),sh=pickOf(q[2],[0,1,2],0);pts.push([t,v,sh])});
        pts.sort(function(a,b){return a[0]-b[0]});
        if(!pts.length||pts[0][0]>0) pts.unshift([0,0,0]);
        if(pts[pts.length-1][0]<dur) pts.push([dur,0,0]);
        pts[0][0]=0;pts[pts.length-1][0]=dur;
        lanes.push({c:c,pts:pts});
      });
      out.push({id:x.id,name:String(x.name||'Timeline').slice(0,20),dur:dur,rp:pickOf(x.rp,[0,1,2,3,5],1),lanes:lanes});
    });
    return out;
  }
  function cleanSeqs(r){
    var out=[];
    if(!Array.isArray(r)) return out;
    r.slice(0,MAX_SEQ).forEach(function(x){
      if(!x||typeof x!=='object') return;
      var steps=[];
      (Array.isArray(x.steps)?x.steps:[]).slice(0,MAX_STEPS).forEach(function(q,n){
        if(!q||typeof q!=='object') return;
        var qc=Math.round(num(q.ch,-3,NMAX-1,-1));
        steps.push({
          ch:qc,
          pwr:qc===-2?Math.round(num(q.pwr,2,20,2)):Math.round(num(q.pwr,-100,100,50)),
          dur:Math.round(num(q.dur,0.1,60,1)*10)/10,
          par:n>0&&q.par===true&&qc>=-1
        });
      });
      steps=seqNorm(steps);
      // build 166: sequences are tracks (one per channel) of timed blocks; older step lists are turned into tracks once
      var tk=(x.tk&&typeof x.tk==='object')?cleanTk(x.tk):stepsToTk(steps);
      out.push({id:typeof x.id==='string'?x.id:uid(),name:String(x.name||'Sequence').slice(0,24),loop:x.loop===true,reps:pickOf(x.reps,[1,2,3,5,10],1),speed:pickOf(x.speed,[0.5,0.75,1,1.5,2],1),delay:pickOf(x.delay,[0,1,2,3,5,10],0),nq:x.nq===true?true:undefined,tk:tk});
    });
    return out;
  }
  // ---- Track sequences (build 166) ----
  // tk = {b:[{c,t,d,p,e,m}], l:[channel...], z:{a,b,n}|null, mk:[{t,n}]}; times in seconds (0.1 steps)
  // c channel, t start, d length, p power (-100..100; lights 0..100), e ease 0 none / 1 soft 0.3 s / 2 slow 1 s, m light mode 0 steady / 1 blink / 2 pulse
  var TK_MAXB=80,TK_MAXT=90;
  function r1(v){return Math.round(v*10)/10}
  function cleanTk(x){
    var b=[],l=[];
    (Array.isArray(x.b)?x.b:[]).slice(0,TK_MAXB).forEach(function(q){
      if(!q||typeof q!=='object') return;
      var c=Math.round(num(q.c,0,NMAX-1,-1));if(c<0) return;
      b.push({c:c,t:r1(num(q.t,0,TK_MAXT,0)),d:r1(num(q.d,0.1,TK_MAXT,1)),p:Math.round(num(q.p,-100,100,50)),e:pickOf(q.e,[0,1,2],0),m:pickOf(q.m,[0,1,2],0)});
    });
    (Array.isArray(x.l)?x.l:[]).forEach(function(c){c=Math.round(num(c,0,NMAX-1,-1));if(c>=0&&l.indexOf(c)<0) l.push(c)});
    b.forEach(function(q){if(l.indexOf(q.c)<0) l.push(q.c)});
    tkFix(b);
    var z=null;if(x.z&&typeof x.z==='object'){var za=r1(num(x.z.a,0,TK_MAXT,0)),zb=r1(num(x.z.b,0,TK_MAXT,0));if(zb-za>=0.2) z={a:za,b:zb,n:pickOf(x.z.n,[2,3,5,10],2)}}
    var mk=[];(Array.isArray(x.mk)?x.mk:[]).slice(0,10).forEach(function(q){if(q&&typeof q==='object') mk.push({t:r1(num(q.t,0,TK_MAXT,0)),n:String(q.n||'').slice(0,16)})});
    return {b:b,l:l.slice(0,NMAX),z:z,mk:mk};
  }
  // blocks on one channel never overlap: a later block is pushed past the one before it
  function tkFix(b){
    b.sort(function(p,q){return p.c-q.c||p.t-q.t});
    for(var i=1;i<b.length;i++) if(b[i].c===b[i-1].c){var e=r1(b[i-1].t+b[i-1].d);if(b[i].t<e) b[i].t=e}
    b.sort(function(p,q){return p.t-q.t||p.c-q.c});
  }
  // an older step list becomes tracks: same timing, a repeat becomes the repeat zone, waits become gaps
  function stepsToTk(steps){
    var b=[],t=0,ls=0,z=null,i=0;
    var put=function(st,par){var a=par?ls:t;ls=a;if(st.ch>=0) b.push({c:st.ch,t:r1(a),d:st.dur,p:st.pwr,e:0,m:0});t=Math.max(t,r1(a+st.dur))};
    while(i<steps.length){var st=steps[i];
      if(st.ch===-2){var j=i+1,za=t,n=0;while(j<steps.length&&steps[j].ch!==-3){put(steps[j],n>0&&steps[j].par);n++;j++}
        if(t-za>=0.2&&!z) z={a:r1(za),b:r1(t),n:[2,3,5,10].reduce(function(p,q){return Math.abs(q-st.pwr)<Math.abs(p-st.pwr)?q:p},2)};
        i=j+1;continue}
      if(st.ch>=-1) put(st,i>0&&st.par&&steps[i-1].ch>-2);
      i++}
    return cleanTk({b:b,z:z,mk:[]});
  }
  function tkEnd(tk){var e=0;tk.b.forEach(function(q){e=Math.max(e,q.t+q.d)});return r1(e)}
  // seconds on the track -> seconds as it runs (the zone plays n times)
  function tkRunLen(tk){var e=tkEnd(tk),z=tk.z;return r1(z&&z.b<=e+0.05?e+(z.n-1)*(z.b-z.a):e)}
  function tkToRun(tk,t){var z=tk.z;if(!z||t<z.a) return t;if(t<z.b) return t;return t+(z.n-1)*(z.b-z.a)}
  function tkFromRun(tk,u){var z=tk.z;if(!z||u<z.a) return u;var L=z.b-z.a,zu=z.n*L;if(u<z.a+zu) return z.a+((u-z.a)%L);return u-(z.n-1)*L}
  function tkVal(tk,c,t){
    for(var i=0;i<tk.b.length;i++){var q=tk.b[i];if(q.c!==c||t<q.t||t>=q.t+q.d) continue;
      var v=q.p,k=1,ramp=q.e===1?0.3:q.e===2?1:0;
      if(ramp){ramp=Math.min(ramp,q.d/2);var a=t-q.t,z=q.t+q.d-t;k=Math.min(1,a/ramp,z/ramp)}
      var lt=C.ch[c]&&C.ch[c].kind==='light';
      if(lt&&q.m===1) k*=(Math.floor((t-q.t)/0.5)%2)?0:1;
      else if(lt&&q.m===2) k*=0.3+0.7*(0.5-0.5*Math.cos((t-q.t)/1.2*2*Math.PI));
      return Math.round(v*k)}
    return 0;
  }
  // Repeat blocks: a step with ch -2 starts a repeat (pwr = how many times), ch -3 ends it. One level, no nesting.
  function seqIsMk(st){return st&&st.ch<=-2}
  function seqNorm(steps){
    var out=[],open=false;
    steps.forEach(function(st){
      if(st.ch===-2){if(open) return;open=true;st.par=false;out.push(st);return}
      if(st.ch===-3){if(!open) return;open=false;st.par=false;out.push(st);return}
      if(out.length&&seqIsMk(out[out.length-1])) st.par=false;
      out.push(st);
    });
    if(open) out.push({ch:-3,pwr:0,dur:0.1,par:false});
    if(out[0]) out[0].par=false;
    return out;
  }
  // a sequence runs as a recording-style timeline, so the existing playback (E-Stop, locking, loop) runs it
  function compileSeq(sq){return compileTk(sq)}
  // build 166: a track sequence as a recording: rows at every block edge and every 50 ms where a value moves (ease, blink, pulse)
  function compileTk(sq){
    var tk=sq.tk,sp=sq.speed||1,U=Math.min(tkRunLen(tk),MAX_REC_MS/1000*sp),ts={},k;
    var add=function(u){if(u>=0&&u<=U) ts[Math.round(u*1000)]=1};
    var z=tk.z,L=z?z.b-z.a:0,R=z?z.n:1,moving=false;
    var edge=function(x){if(!z||x<z.a) add(x);else if(x<=z.b){for(var r=0;r<R;r++) add(x+r*L)}else add(x+(R-1)*L)};
    if(z) for(var r=0;r<=R;r++) add(z.a+r*L);
    tk.b.forEach(function(q){edge(q.t);edge(r1(q.t+q.d));if(q.e||(C.ch[q.c]&&C.ch[q.c].kind==='light'&&q.m)) moving=true});
    if(moving) for(var u=0;u<U;u+=0.05) add(u);
    add(0);add(U);
    var keys=Object.keys(ts).map(Number).sort(function(p,q){return p-q}),pts=[],prev='';
    keys.forEach(function(ms){var u=ms/1000,t=tkFromRun(tk,u),row=[Math.round(ms/sp)];
      for(k=0;k<NMAX;k++) row.push(u>=U?0:tkVal(tk,k,t));
      var sig=row.slice(1).join(',');if(sig===prev&&ms!==keys[keys.length-1]) return;prev=sig;pts.push(row)});
    if(pts.length>MAX_PTS) pts=pts.slice(0,MAX_PTS-1).concat([pts[pts.length-1]]);
    if(pts.length<2) pts.push([1000].concat(pts[0].slice(1).map(function(){return 0})));
    var dur=Math.max(1,pts[pts.length-1][0]);
    return {id:sq.id,name:sq.name,dur:dur,pts:pts};
  }
  function cleanRecs(r){
    var out=[];
    if(!Array.isArray(r)) return out;
    r.slice(0,MAX_RECS).forEach(function(x){
      if(!x||!Array.isArray(x.pts)||x.pts.length<2) return;
      var pts=[];
      x.pts.slice(0,MAX_PTS).forEach(function(p){
        if(!Array.isArray(p)||p.length<2) return;
        var row=[Math.max(0,Math.round(+p[0])||0)];
        for(var i=0;i<NMAX;i++) row.push(clamp(Math.round(+p[i+1])||0,-100,100));
        pts.push(row);
      });
      if(pts.length<2) return;
      var dur=pts[pts.length-1][0];
      if(dur<=0) return;
      out.push({id:typeof x.id==='string'?x.id:uid(),name:String(x.name||'Take').slice(0,24),dur:Math.min(dur,MAX_REC_MS),pts:pts,btn:x.btn===true,at:(+x.at>0&&+x.at<4e12)?Math.round(+x.at):0});
    });
    return out;
  }
  var DG={x:48,y:24,k:'g'};
  function dashLand(){return window.innerWidth>window.innerHeight}
  function dashSetMode(){var l=dashLand();DG.x=l?48:24;DG.y=l?24:48;DG.k=l?'g':'gp';return l}
  function dmin(it){if(it.k==='i'&&(it.hz||it.v)) return [10,5];if((it.k==='s'||it.k==='m')&&it.v) return [6,12];if(it.k==='y'&&it.sc) return [14,10];return DMIN[it.k]||[3,3]}
  function cleanG(g,k,gx,gy,v){
    if(!Array.isArray(g)||g.length!==4) return null;
    g=g.map(function(q){return Math.round(+q)});
    var mn=dmin({k:k,v:v});
    if(!g.every(function(q){return isFinite(q)})||g[0]<0||g[1]<0||g[2]<mn[0]||g[3]<mn[1]||g[0]+g[2]>gx||g[1]+g[3]>gy) return null;
    return g;
  }
  var DMIN={cam:[16,12],xf:[10,10],xy:[10,10],pv:[12,8],ax:[8,8],sw:[10,10],tl:[12,10],lx:[8,5],rs:[8,8],st:[8,8],lv:[6,12],dp:[10,10],s:[12,6],j:[10,12],d:[20,12],m:[12,6],l:[6,6],t:[6,6],b:[6,6],e:[6,6],g:[12,6],z:[8,6],n:[8,8],w:[12,6],a:[10,6],y:[12,8],f:[10,8],i:[6,10],k:[12,8],ps:[8,9]};
  function ci(v,lo,hi,def){v=Math.round(+v);return (v>=lo&&v<=hi)?v:def}
  function cleanJc(j){
    if(!j||typeof j!=='object') return null;
    var o={dz:ci(j.dz,0,40,0),sn:ci(j.sn,50,150,100),lm:ci(j.lm,20,100,100),ax:(j.ax==='x'||j.ax==='y')?j.ax:'f'};
    return (o.dz===0&&o.sn===100&&o.lm===100&&o.ax==='f')?null:o;
  }
  function cleanBoard(b){
    var out=[];
    if(!Array.isArray(b)) return out;
    b.slice(0,16).forEach(function(x){
      if(!x||typeof x!=='object') return;
      var n0=out.length;
      var w=x.w===2?2:1;
      if(x.k==='s'){
        var c=Math.round(+x.c);
        if(c>=0&&c<NMAX) out.push({k:x.k,c:c,w:w,hold:x.hold===true,v:x.v===true});
      }else if(x.k==='j'){
        var ja=Math.round(+x.c), jb=Math.round(+x.d);
        if(ja>=0&&ja<NMAX&&jb>=-1&&jb<NMAX){var jo={k:'j',c:ja,d:jb,m:x.m==='tank'?'tank':'axis',w:w,hold:x.hold===true},jj=cleanJc(x.jc);if(jj) jo.jc=jj;if(x.sw===1||x.sw===true) jo.sw=1;if(+x.ng===1) jo.ng=1;out.push(jo)}
      }else if(x.k==='d'){
        var da=Math.round(+x.c), db=Math.round(+x.d), dc=Math.round(+x.e), dd=Math.round(+x.f);
        if(da>=0&&da<NMAX&&dc>=0&&dc<NMAX&&db>=-1&&db<NMAX&&dd>=-1&&dd<NMAX){var dobj={k:'d',c:da,d:db,e:dc,f:dd,m:x.m==='tank'?'tank':'axis',w:2,hold:x.hold===true},dj=cleanJc(x.jc);if(dj) dobj.jc=dj;out.push(dobj)}
      }else if(x.k==='l'){
        var lc=Math.round(+x.c);
        if(lc>=0&&lc<NMAX) out.push({k:'l',c:lc,w:w});
      }else if(x.k==='m'&&Array.isArray(x.t)){
        var mt=[];
        x.t.slice(0,4).forEach(function(q){
          if(!q||typeof q!=='object') return;
          var mc=Math.round(+q.c), mr=Math.round(+q.r);
          if(mc>=0&&mc<NMAX&&mr>=-100&&mr<=100&&mr!==0&&!mt.some(function(z){return z.c===mc})) mt.push({c:mc,r:mr});
        });
        if(mt.length) out.push({k:'m',t:mt,c:mt[0].c,w:w,hold:x.hold===true,v:x.v===true});
      }else if(x.k==='b'){
        var bcn=Math.round(+x.c);
        if(bcn>=0&&bcn<NMAX) out.push({k:'b',c:bcn,w:w});
      }else if(x.k==='t'){
        var tcn=Math.round(+x.c), tp=Math.round(+x.p);
        if(tcn>=0&&tcn<NMAX) out.push({k:'t',c:tcn,w:x.y==='dir'?2:w,y:['led','latch','dir'].indexOf(x.y)>=0?x.y:'led',p:(tp>=5&&tp<=100)?tp:100});
      }else if(x.k==='w'){
        var wa=Math.round(+x.c), wb=Math.round(+x.d), wp=Math.round(+x.p);
        if(wa>=0&&wa<NMAX&&wb>=0&&wb<NMAX&&wa!==wb){
          var wo={k:'w',c:wa,d:wb,w:w,p:(wp>=5&&wp<=100)?wp:100};
          if(x.mid===1||x.mid===true) wo.mid=1;
          if(x.ra===1||x.ra===true) wo.ra=1;
          if(x.rb===1||x.rb===true) wo.rb=1;
          out.push(wo);
        }
      }else if(x.k==='a'){
        var acn=Math.round(+x.c), as0=Math.round(+x.s);
        if(acn>=0&&acn<NMAX) out.push({k:'a',c:acn,w:w,s:(as0>=1&&as0<=300)?as0:20});
      }else if(x.k==='y'){
        var ycn=Math.round(+x.c), yp=Math.round(+x.p), yd=Math.round(+x.d*10)/10;
        if(ycn>=0&&ycn<NMAX) {out.push({k:'y',c:ycn,w:w,p:(yp>=5&&yp<=100)?yp:50,d:(yd>=1&&yd<=30)?yd:4});if(x.sc===1||x.sc===true) out[out.length-1].sc=1}
      }else if(x.k==='f'||x.k==='i'||x.k==='k'){
        var ocn=Math.round(+x.c);
        if(ocn>=0&&ocn<NMAX){out.push({k:x.k,c:ocn,w:w});if((x.k==='f'||x.k==='i')&&(x.ow===1||x.ow===true)) out[out.length-1].ow=1;if(x.k==='f'&&(x.nd===1||x.nd===true)) out[out.length-1].nd=1;if(x.k==='f'&&x.nd&&+x.tv>=1&&+x.tv<=5&&Math.round(+x.tv)!==3) out[out.length-1].tv=Math.round(+x.tv);if(x.k==='i'&&(x.hz===1||x.hz===true)) out[out.length-1].hz=1;if(x.k==='i'&&(+x.ls===1||+x.ls===2)) out[out.length-1].ls=+x.ls;if(x.k==='k'&&(+x.ws===30||+x.ws===60)) out[out.length-1].ws=+x.ws;if(x.k==='k'&&Array.isArray(x.cs)){var kcs=[];x.cs.forEach(function(q){q=Math.round(+q);if(q>=0&&q<NMAX&&q!==ocn&&kcs.indexOf(q)<0&&kcs.length<3) kcs.push(q)});if(kcs.length) out[out.length-1].cs=kcs}if(x.k==='k'&&(x.tg===1||x.tg===true)){out[out.length-1].tg=1;var tvv=Math.round(+x.tv);out[out.length-1].tv=isFinite(tvv)?Math.max(-100,Math.min(100,tvv)):80}if((x.k==='f'||x.k==='i')&&(+x.th===1||+x.th===2)) out[out.length-1].th=+x.th;if((x.k==='f'||x.k==='i')&&(x.sh===1||x.sh===true)) out[out.length-1].sh=1}
      }else if(x.k==='cam'){
        var kc=Math.round(+x.c), kd=Math.round(+x.d);
        if(kc>=0&&kc<NMAX&&kd>=-1&&kd<NMAX&&kc!==kd){var ko={k:'cam',c:kc,d:kd,w:2};if(+x.fr===1) ko.fr=1;if(+x.hu===1||+x.hu===2) ko.hu=+x.hu;if(+x.np===1) ko.np=1;if(+x.ct===1) ko.ct=1;if(+x.q===480||+x.q===1080) ko.q=+x.q;if(+x.nr===1) ko.nr=1;if(+x.ts===1) ko.ts=1;out.push(ko)}
      }else if(x.k==='xy'||x.k==='xf'){
        var xa=Math.round(+x.c),xb=Math.round(+x.d);
        if(xa>=0&&xa<NMAX&&xb>=0&&xb<NMAX&&xa!==xb){var xo={k:x.k,c:xa,d:xb,w:w};
          if(x.k==='xy'){if(x.hd===1||x.hd===true) xo.hd=1;if(+x.ng===1) xo.ng=1;if(+x.nr===1) xo.nr=1;var xj=cleanJc(x.jc);if(xj) xo.jc=xj;if(x.sw===1||x.sw===true) xo.sw=1;if(x.m==='tank') xo.m='tank'}
          else{var xp=Math.round(+x.p);if(xp>=10&&xp<100) xo.p=xp;if(+x.md===1) xo.md=1;if(+x.rc===1) xo.rc=1;if(+x.rd===1) xo.rd=1}
          out.push(xo)}
      }else if(x.k==='tl'){
        if(typeof x.tl==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x.tl)) out.push({k:'tl',w:w,tl:x.tl});
      }else if(x.k==='sw'){
        var swc=Math.round(+x.c);
        if(swc>=0&&swc<NMAX){var swo={k:'sw',c:swc,w:w},q;
          q=Math.round(+x.lo);if(x.lo!==undefined&&q>=-180&&q<=0&&q!==-150) swo.lo=q;q=Math.round(+x.hi);if(x.hi!==undefined&&q>=0&&q<=180&&q!==150) swo.hi=q;
          q=Math.round(+x.sz);if(x.sz!==undefined&&q>=0&&q<=60&&q!==20) swo.sz=q;q=+x.dps;if(q>=1&&q<=360&&q!==30) swo.dps=Math.round(q*10)/10;
          if(+x.inf===1) swo.inf=1;if(+x.rv===1) swo.rv=1;q=+x.a;if(q>=-180&&q<=180) swo.a=Math.round(q*10)/10;out.push(swo)}
      }else if(x.k==='ax'){
        var axc=Math.round(+x.c);if(axc>=0&&axc<NMAX) out.push({k:'ax',c:axc,w:w});
      }else if(x.k==='ro'){
        var roc=Math.round(+x.c);
        if(roc>=0&&roc<NMAX){var roo={k:'ro',c:roc,w:w},rbn=Math.round(+x.n);if(rbn===2||rbn===5) roo.n=rbn;if(+x.bs===1) roo.bs=1;out.push(roo)}
      }else if(x.k==='n'){
        var kcn=Math.round(+x.c);
        if(kcn>=0&&kcn<NMAX){out.push({k:x.k,c:kcn,w:w});var nrt=Math.round(+x.rt*2)/2;if(x.rt!==undefined&&nrt>=0&&nrt<=10&&nrt!==3) out[out.length-1].rt=nrt;if(+x.th===1||+x.th===2) out[out.length-1].th=+x.th;if(x.ow===1||x.ow===true) out[out.length-1].ow=1;if(x.sw===1||x.sw===true) out[out.length-1].sw=1;if(+x.fn===1) out[out.length-1].fn=1;if(x.tz===0) out[out.length-1].tz=0}
      }else if(x.k==='g'||x.k==='lv'){
        var gcn=Math.round(+x.c);
        if(gcn>=0&&gcn<NMAX){
          var go={k:x.k,c:gcn,w:w};
          var gr0=Math.round(+x.gr);if(x.gr!==undefined&&gr0>=-100&&gr0<=0) go.gr=gr0;
          if(Array.isArray(x.gf)){var gf0=x.gf.slice(0,5).map(function(q){return Math.round(+q)}).filter(function(q){return q>=1&&q<=100});if(gf0.length) go.gf=gf0}
          out.push(go);
        }
      }else if(x.k==='st'){
        var stc=Math.round(+x.c),sra=Math.round(+x.ra);
        if(stc>=0&&stc<NMAX){var so={k:'st',c:stc,w:w};if([90,180,270].indexOf(sra)>=0) so.ra=sra;if(x.hold===true) so.hold=true;if(x.gy===1||x.gy===true) so.gy=1;var sgz=Math.round(+x.gz),sgs=Math.round(+x.gs);if(x.gz!==undefined&&sgz>=0&&sgz<=10&&sgz!==3) so.gz=sgz;if([30,45,60].indexOf(sgs)>=0) so.gs=sgs;out.push(so)}
      }else if(x.k==='dp'){
        var dpa=Math.round(+x.c),dpb=Math.round(+x.d),dpp=Math.round(+x.p),dpr=Math.round(+x.rt*10)/10;
        if(dpa>=0&&dpa<NMAX&&dpb>=-1&&dpb<NMAX&&dpb!==dpa){
          var dpo={k:'dp',c:dpa,d:dpb,w:w,m:x.m==='car'?'car':'tank',p:(dpp>=10&&dpp<=100)?dpp:70};
          if(x.rt!==undefined&&dpr>=0&&dpr<=3&&dpr!==0.3) dpo.rt=dpr;
          if(x.tg===1||x.tg===true) dpo.tg=1;
          if(x.hold===true) dpo.hold=true;if(x.sw===1||x.sw===true) dpo.sw=1;
          out.push(dpo);
        }
      }else if(x.k==='rs'){
        var rps=Math.round(+x.p),rns=[4,6].indexOf(+x.ns)>=0?+x.ns:6,rsl=Math.round(+x.s),rrt=Math.round(+x.rt*2)/2,rhb=Math.round(+x.hb);
        var ro={k:'rs',w:w,p:(rps>=5&&rps<=100)?rps:100,ns:rns,s:(rsl>=0&&rsl<rns)?rsl:0};
        if(x.rt!==undefined&&rrt>=0&&rrt<=10&&rrt!==3) ro.rt=rrt;
        if(rhb>=1&&rhb<=2&&rhb*PER+rns<=NMAX) ro.hb=rhb;
        if(+x.sm===1){ro.sm=1;ro.sc=[];for(var rsi=0;rsi<6;rsi++){var rr0=Array.isArray(x.sc)&&Array.isArray(x.sc[rsi])?x.sc[rsi]:[];var rr1=[];for(var rsj=0;rsj<PER;rsj++){var rv0=Math.round(+rr0[rsj]);rr1.push(isFinite(rv0)?Math.max(-100,Math.min(100,rv0)):0)}ro.sc.push(rr1)}}
        out.push(ro);
      }else if(x.k==='lx'){
        var lxt=['mx','eq','ts','gi','lp','tk'].indexOf(x.t)>=0?x.t:null, lxc=Math.round(+x.c);
        if(lxt&&(lxt==='tk'||(lxc>=0&&lxc<NMAX))){
          var lxo={k:'lx',t:lxt,w:w};if(lxt!=='tk') lxo.c=lxc;
          var lxd=Math.round(+x.d);if(lxt==='mx'&&lxd>=0&&lxd<NMAX&&lxd!==lxc) lxo.d=lxd;
          if((lxt==='eq'||lxt==='lp')&&Array.isArray(x.cs)){var lcs=[];x.cs.forEach(function(q){q=Math.round(+q);if(q>=0&&q<NMAX&&q!==lxc&&lcs.indexOf(q)<0&&lcs.length<(lxt==='eq'?5:3)) lcs.push(q)});if(lcs.length) lxo.cs=lcs}
          if(lxt==='mx'){if(+x.ic===1) lxo.ic=1;if(+x.an===1) lxo.an=1;if(Array.isArray(x.px)&&x.px.length===8&&x.px.every(function(r){return typeof r==='string'&&/^[01]{8}$/.test(r)})) lxo.px=x.px.slice()}
          if(lxt==='eq'&&(x.ow===1||x.ow===true)) lxo.ow=1;
          if(lxt==='ts'){var lth=Math.round(+x.th);if([10,30].indexOf(lth)>=0) lxo.th=lth}
          if(lxt==='tk'){var lsp=Math.round(+x.sp);if(lsp===1||lsp===3) lxo.sp=lsp}
          if(lxt==='lp'){var lpr=Math.round(+x.pr);if(lpr>=1&&lpr<=7) lxo.pr=lpr;var lps=Math.round(+x.ps);if(lps===1||lps===3) lxo.ps=lps}
          out.push(lxo);
        }
      }else if(x.k==='pv'){
        out.push({k:'pv',w:2});
      }else if(x.k==='z'){
        var za=Math.round(+x.a);
        out.push({k:'z',w:w,a:(za>=0&&za<=240)?za:15});
      }else if(x.k==='ps'){
        out.push({k:'ps',w:w,hd:pickOf(x.hd,[300,500,800,1200],500),md:pickOf(x.md,[0,1],0),o0:pickOf(x.o0,[0,1],1),o1:pickOf(x.o1,[0,1],1),o2:pickOf(x.o2,[0,1],1),o3:pickOf(x.o3,[0,1],1),o4:pickOf(x.o4,[0,1],1),o5:pickOf(x.o5,[0,1],1)});
      }else if(x.k==='e'){
        out.push({k:'e',w:1});
      }
      if(out.length>n0){
        var it0=out[out.length-1], g1=cleanG(x.g,it0.k,48,24,it0.k==='i'?it0.hz:it0.v);
        if(x.h===2&&it0.k!=='d') it0.h=2;
        if((x.tb===1||x.tb===true)&&['s','st','n'].indexOf(it0.k)>=0) it0.tb=1;
        if(it0.k==='s'){if([0,1,3].indexOf(x.det)>=0) it0.det=x.det;if(x.dts===0||x.dts===2) it0.dts=x.dts}
        if(g1) it0.g=g1;
        if(['e','z','pv','a','l','j','d','w','f','i','k','rs','dp','ps','lx','tl'].indexOf(it0.k)<0){
          if(x.inv===1||x.inv===true) it0.inv=1;
          var cp0=Math.round(+x.cap);if(cp0>=10&&cp0<100) it0.cap=cp0;
          if(it0.k==='s'){var sn0=Math.round(+x.snap);if([5,10,25].indexOf(sn0)>=0) it0.snap=sn0}
          if(it0.k==='b'){var bp0=Math.round(+x.p);it0.p=(bp0>=30&&bp0<=100)?bp0:100;
            // button type: t toggle (the old "lock"), p ping-pong, a accelerator; none = hold
            var bt0=['t','p','a'].indexOf(x.bt)>=0?x.bt:(x.lock===true?'t':'');if(bt0) it0.bt=bt0;
            if(bt0==='a'){var ar0=+x.ar;if([0.5,1,2,3].indexOf(ar0)>=0&&ar0!==1) it0.ar=ar0;var af0=+x.af;if([0.5,2,0].indexOf(af0)>=0) it0.af=af0}}
          if(it0.k==='s'&&(x.tm===1||x.tm===true)){it0.tm=1;var tr0=Math.round(+x.tr);if([20,80].indexOf(tr0)>=0) it0.tr=tr0;if(x.tp===0) it0.tp=0}
        }
        if(['s','n','st'].indexOf(it0.k)>=0&&x.pc!==undefined){var pc0=Math.round(+x.pc);if(pc0>=0&&pc0<NMAX&&pc0!==it0.c){it0.pc=pc0;if(x.pi===1||x.pi===true) it0.pi=1}}
        if(typeof x.lbl==='string'&&it0.k!=='e'){var lb0=x.lbl.replace(/\s+/g,' ').trim().slice(0,20);if(lb0) it0.lbl=lb0}
      }
    });
    return out;
  }
  function idxOf(v,def,allowNone){v=Math.round(+v);if(allowNone&&v===-1)return -1;return (v>=0&&v<NMAX)?v:def}
  function sanitizeCfg(c){
    var d=baseCfg();
    if(!c||typeof c!=='object') return d;
    if(Array.isArray(c.ch)) c.ch.slice(0,NMAX).forEach(function(x,i){
      if(!x||typeof x!=='object') return;
      var o=d.ch[i];
      if(typeof x.name==='string') o.name=tr(x.name.slice(0,16));
      o.inv=!!x.inv;
      o.max=num(x.max,10,100,100);
      o.rmax=x.rmax>=10&&x.rmax<=100?Math.round(+x.rmax):0;
      o.rmp=x.rmp>=0&&x.rmp<=100?Math.round(+x.rmp):-1;
      o.hm=x.hm===1||x.hm===2?x.hm:0;o.ha=Math.round(num(x.ha,-3600,3600,-90));o.hb=Math.round(num(x.hb,-3600,3600,90));o.hs=Math.round(num(x.hs,5,100,50));
      o.off=num(x.off,0,50,0);
      if(Array.isArray(x.cv)&&x.cv.length===3){var lo=0;o.cv=x.cv.map(function(v){lo=Math.max(lo,Math.round(num(v,0,100,50)));return lo})}
      else{var ex=num(x.expo,0,100,0)/100;if(ex>0) o.cv=[.25,.5,.75].map(function(q){return Math.round(100*((1-ex)*q+ex*q*q*q))})}
      o.trim=Math.round(num(x.trim,-20,20,0));
      o.kind=(x.kind==='hold'||x.kind==='light')?x.kind:'slider';
      o.blink=['off','slow','fast','pulse','hazard'].indexOf(x.blink)>=0?x.blink:'off';
      o.la=[1,2,3,4].indexOf(x.la)>=0?x.la:0;o.ls=idxOf(x.ls,0,false);
      o.bright=Math.round(num(x.bright,0,100,100));
      o.stp=pickOf(x.stp,[1,5,10],5);
    });
    d.limit=num(c.limit,10,100,100);
    d.ramp=num(c.ramp,0,100,60);
    d.zone=pickOf(c.zone,[25,50,75,100],100);
    d.testPwr=Math.round(num(c.testPwr,10,100,60));
    // calibration choices: channels to test (null = every active one), run time, extra checks, the wheel pair for trim
    var cc=(c.cal&&typeof c.cal==='object')?c.cal:{},ci=function(v){v=Math.round(+v);return (isFinite(v)&&v>=0&&v<NMAX)?v:-1};
    d.cal={sel:Array.isArray(cc.sel)?cc.sel.map(ci).filter(function(v,k,a){return v>=0&&a.indexOf(v)===k}):null,ms:pickOf(cc.ms,[1000,1500,3000],1500),st:cc.st===true,rv:cc.rv===true,tr:cc.tr===true,a:ci(cc.a===undefined?-1:cc.a),b:ci(cc.b===undefined?-1:cc.b),lo:cc.lo===true};
    // when this model was last calibrated / wiring-checked (Drive shows a reminder until then), and whether that reminder was dismissed
    d.calAt=(isFinite(+c.calAt)&&+c.calAt>0)?+c.calAt:0;d.setHide=c.setHide===true;d.wckAt=(isFinite(+c.wckAt)&&+c.wckAt>0)?+c.wckAt:0;d.tsHide=c.tsHide===true;
    // this model's light bar colour on a PS4 / PS5 controller (Gamepad › Light bar › By model)
    d.lbc=(typeof c.lbc==='string'&&/^#[0-9a-fA-F]{6}$/.test(c.lbc))?c.lbc:'';
    d.dash=true; // the sideways dashboard is always automatic
    d.dgv=2;
    d.hubNames=[0,1,2].map(function(q){var v=Array.isArray(c.hubNames)?c.hubNames[q]:'';return typeof v==='string'?v.replace(/[\u0000-\u001f<>]/g,'').slice(0,12):''});
    d.spring=true;
    var s1=c.s1||{mode:c.mode,a:c.a,b:c.b}, s2=c.s2||{};
    var gh=c.stickHold===true;
    d.s1={mode:s1.mode==='tank'?'tank':'axis',a:idxOf(s1.a,0,false),b:idxOf(s1.b,1,false),hold:typeof s1.hold==='boolean'?s1.hold:gh};
    d.s2={mode:s2.mode==='tank'?'tank':'axis',a:idxOf(s2.a,2,true),b:idxOf(s2.b,3,true),hold:typeof s2.hold==='boolean'?s2.hold:gh};
    d.hubT=[0,1,2].map(function(k){var t=Array.isArray(c.hubT)?+c.hubT[k]:6;return t===4||t===40||t===14||t===16?t:6});
    d.stall=c.stall!==false;
    d.hubA=[0,1,2].map(function(k){var q=Array.isArray(c.hubA)&&c.hubA[k]||{};var a=typeof q.a==='string'&&/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/i.test(q.a)?q.a.toUpperCase():'';return {a:a,n:a&&typeof q.n==='string'?q.n.replace(/[\u0000-\u001f<>]/g,'').slice(0,12):''}});
    d.hubs=cleanHubs(Array.isArray(c.hubs)?c.hubs:[num(c.mod,0,2,0),-1,-1],d.hubT);
    d.pfp={};if(c.pfp&&typeof c.pfp==='object') Object.keys(c.pfp).forEach(function(q){var v=c.pfp[q],n=+q;if(n>=0&&n<NMAX*2+3&&Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])) d.pfp[n]=[Math.max(0,Math.min(1360,+v[0])),Math.max(0,Math.min(1560,+v[1]))]});
    d.pcl=[];for(var cq=0;cq<NMAX;cq++) d.pcl.push(Array.isArray(c.pcl)&&+c.pcl[cq]===50?50:20);
    d.pf=[];for(var pq=0;pq<NMAX;pq++){var pv=Array.isArray(c.pf)?c.pf[pq]:'';d.pf.push(PF_OK.indexOf(pv)>=0?pv:'')}
     // a second connector stacked on the first (same channel): only where a first part is plugged in
     d.pf2=[];for(var pq2=0;pq2<NMAX;pq2++){var pv2=Array.isArray(c.pf2)?c.pf2[pq2]:'';d.pf2.push(d.pf[pq2]&&PF_OK.indexOf(pv2)>=0?pv2:'')}
    // a port drawn with a motor is a motor channel: a light channel there could never run in reverse
    if(Array.isArray(d.ch)) for(var pk=0;pk<NMAX;pk++) if(d.ch[pk]&&d.ch[pk].kind==='light'&&PF_OK.indexOf(d.pf[pk])>=0&&d.pf[pk]!=='lt') d.ch[pk].kind='slider';
    d.layout='board';
    // old 'Speed' setting (x0.4 / x0.7) multiplied the power limit; fold it in once and drop it
    if(c.speed==='slow'||c.speed==='normal') d.limit=Math.max(10,Math.round(d.limit*(c.speed==='slow'?0.4:0.7)));
    d.board=cleanBoard(c.board);
    if(c.dgv!==2) d.board.forEach(function(it){if(it.g) it.g=it.g.map(function(q){return q*2})});
    var tl=(c.tilt&&typeof c.tilt==='object')?c.tilt:{};
    d.tilt={on:tl.on===true,sens:pickOf(tl.sens,[30,45,60],45),inv:tl.inv===true,all:tl.all===true,dz:Math.round(num(tl.dz,0,15,4)),ex:Math.round(num(tl.ex,0,80,0)),c0:(typeof tl.c0==='number'&&isFinite(tl.c0)&&Math.abs(tl.c0)<=180)?Math.round(tl.c0*10)/10:null};
    // Colour choices are now orange(0), red(1), yellow(2). Older saves used six: pink maps to red, yellow to yellow, the rest to orange.
    d.accent=c.accentV===3?Math.round(num(c.accent,0,5,0)):0;
    // model icon / photo (photo: small JPEG data URL)
    d.icon=['car','dig','crane','truck','tractor','boat'].indexOf(c.icon)>=0?c.icon:'';
    d.fav=c.fav===true;
    var st0=(c.st&&typeof c.st==='object')?c.st:{};d.st={ms:Math.max(0,Math.min(36e8*1e3,+st0.ms||0)),last:Math.max(0,+st0.last||0)};
    d.photo=(typeof c.photo==='string'&&c.photo.length<640000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(c.photo))?c.photo:'';
    // steering eases at speed: steering channel output shrinks as the throttle channel output grows
    var ss0=(c.ss&&typeof c.ss==='object')?c.ss:{};
    d.ss={on:ss0.on===true,st:Math.round(num(ss0.st,0,17,1)),th:Math.round(num(ss0.th,0,17,0)),min:pickOf(ss0.min,[40,55,70],55)};
    d.accentV=3;
    var pd=(c.pad&&typeof c.pad==='object')?c.pad:{};
    var rs0=(pd.rs&&typeof pd.rs==='object')?pd.rs:{},ls0=(pd.ls&&typeof pd.ls==='object')?pd.ls:{};
    d.pad={on:pd.on!==false,dead:Math.round(num(pd.dead,5,40,12)),ru:Math.round(num(pd.ru,0,30,10)),rd:Math.round(num(pd.rd,0,30,0)),trig:Math.round(num(pd.trig,-1,NMAX-1,-1)),map:{},mt:{},
      // right stick straight to channels (up/down = a, left/right = b, mx = mixed / tank), -1 = not used
      rs:{a:Math.round(num(rs0.a,-1,NMAX-1,-1)),b:Math.round(num(rs0.b,-1,NMAX-1,-1)),mx:rs0.mx===true},
      ls:{a:Math.round(num(ls0.a,-1,NMAX-1,-1)),b:Math.round(num(ls0.b,-1,NMAX-1,-1)),mx:ls0.mx===true}};
    var mts=(pd.mt&&typeof pd.mt==='object')?pd.mt:{};PAD_BTNS.forEach(function(b){if(['t','p','a'].indexOf(mts[b])>=0) d.pad.mt[b]=mts[b]});
    // L1 + button shortcuts: button -> action (s:<seq id>, mn / mp = next / previous model, md = next drive mode, z = stop all, R = record)
    d.pad.cmb={};var cms=(pd.cmb&&typeof pd.cmb==='object')?pd.cmb:{};
    [0,1,2,3,5,12,13,14,15].forEach(function(b){var v=cms[b];if(typeof v==='string'&&(/^s:[A-Za-z0-9_-]{1,40}$/.test(v)||['mn','mp','md','z','R'].indexOf(v)>=0)) d.pad.cmb[b]=v});
    var msrc=(pd.map&&typeof pd.map==='object')?pd.map:{};
    PAD_BTNS.forEach(function(b){
      var v=msrc[b];
      if(typeof v!=='string'||!/^([frlt]\d{1,2}|z|R|P|r[png](?::\d)?|w:\d|s:[A-Za-z0-9_-]{1,40})$/.test(v)) return;
      if(/^[frlt]\d/.test(v)&&+v.slice(1)>=NMAX) return;
      d.pad.map[b]=v;
    });
    var sf=(c.safety&&typeof c.safety==='object')?c.safety:{};
    d.safety={idle:pickOf(sf.idle,[0,10,30,60,120],60),warn:pickOf(sf.warn,[0,15,30,60],30),run:pickOf(sf.run,[0,10,20,30,60],0)};
    d.seq=cleanSeqs(c.seq);
    d.tl=cleanTls(c.tl);
    d.rec=cleanRecs(c.rec);
    // models made with the old Standard / Joystick / Dual stick layouts get a starter board
    if(c.layout!=='board'&&!d.board.length){var nb=0;for(var bi=0;bi<NMAX&&nb<4;bi++){if(d.hubs[(bi/PER)|0]<0) continue;var bk=d.ch[bi].kind;d.board.push(bk==='light'?{k:'l',c:bi,w:1}:{k:'s',c:bi,w:bk==='hold'?2:1,hold:bk==='hold'});nb++}if(d.board.length) d.board.push({k:'e',w:1})}
    return d;
  }
  function starters(){
    var mine=baseCfg(['Drive','Steering','Lights','Winch','Rear lights','Channel F']);
    mine.ch[2].kind='light';mine.ch[4].kind='light';mine.layout='board';mine.dash=true;
    mine.board=[{k:'s',c:0,w:1,v:true,g:[0,0,12,24]},{k:'l',c:2,w:1,g:[12,0,13,7]},{k:'b',c:0,w:1,g:[12,7,13,7]},
      {k:'t',c:3,y:'dir',w:1,g:[25,0,14,7]},{k:'l',c:4,w:1,g:[25,7,14,7]},{k:'e',w:1,g:[39,0,9,14]},{k:'s',c:1,w:1,g:[12,14,36,10]}];
    mine.board.forEach(function(o){o.gp=o.g.slice()});
    return [{id:uid(),name:'My model',cfg:sanitizeCfg(mine)}];
  }
  function cleanLim(a){var D=[[40,80],[85,60],[100,40]];return D.map(function(d,i){var x=(Array.isArray(a)&&a[i]&&typeof a[i]==='object')?a[i]:{};return {l:Math.round(num(x.l,10,100,d[0])),r:Math.round(num(x.r,0,100,d[1]))}})}
  function cleanTpls(a){
    var out=[];if(!Array.isArray(a)) return out;
    a.slice(0,10).forEach(function(t){
      if(!t||typeof t!=='object') return;
      var n=String(t.name||'').replace(/\s+/g,' ').trim().slice(0,24), b=cleanBoard(t.board);
      if(n&&b.length&&!out.some(function(o){return o.name===n})) out.push({name:n,board:b});
    });
    return out;
  }
  // Kids mode: every channel capped, no editing or settings; a 4-digit PIN leaves it
  function cleanKid(k){k=(k&&typeof k==='object')?k:{};var pin=(typeof k.pin==='string'&&/^\d{4}$/.test(k.pin))?k.pin:'';return {on:k.on===true&&!!pin,lim:num(k.lim,20,80,40),pin:pin}}
  // build 214: saved order of the Drive tools / Hub tools rows (element ids)
  function ordOf(v){return Array.isArray(v)?v.filter(function(x){return typeof x==='string'&&/^[a-zA-Z]{2,20}$/.test(x)}).slice(0,16):[]}
  function cleanPrefs(p){p=(p&&typeof p==='object')?p:{};return {practice:p.practice===true,sound:p.sound!==false,haptic:p.haptic!==false,lang:'en',voice:p.voice===true,padSeen:p.padSeen===true,seen:p.seen===true,lim:cleanLim(p.lim),autoBackup:p.autoBackup!==false,bkFreq:['d','w','m'].indexOf(p.bkFreq)>=0?p.bkFreq:'w',kid:cleanKid(p.kid),full:p.full!==false,relink:p.relink!==false,lastBackup:Math.max(0,+p.lastBackup||0),tpls:cleanTpls(p.tpls),ui:p.ui==='light'?'light':p.ui==='auto'?'auto':'dark',fs:pickOf(p.fs,[100,115,130],100),hc:p.hc===true,cb:p.cb===true,wn:(typeof p.wn==='number'&&p.wn>=0)?Math.floor(p.wn):0,upAt:(typeof p.upAt==='number'&&p.upAt>0)?p.upAt:0,msort:['f','r','a'].indexOf(p.msort)>=0?p.msort:'f',linkOn:p.linkOn===true,playLim:pickOf(p.playLim,[0,10,20,30,45,60],0),lframe:p.lframe!==false,wrlock:p.wrlock!==false,bdlock:p.bdlock===true,wrall:p.wrall===true,saver:p.saver===true,anim:['on','off','auto'].indexOf(p.anim)>=0?p.anim:'on',dtOrd:ordOf(p.dtOrd),htOrd:ordOf(p.htOrd),dgOrd:ordOf(p.dgOrd)}}
  var store={active:null,profiles:[],prefs:cleanPrefs()};
  try{
    var raw=localStorage.getItem('mk6v2');
    if(raw){
      var sp=JSON.parse(raw);
      if(sp&&Array.isArray(sp.profiles)){
        sp.profiles.forEach(function(p){
          if(p&&typeof p.id==='string'&&typeof p.name==='string') store.profiles.push({id:p.id,name:tr(p.name.slice(0,24)),label:(typeof p.label==='string'?p.label.slice(0,24):''),cfg:sanitizeCfg(p.cfg)});
        });
        store.active=sp.active;
        store.prefs=cleanPrefs(sp.prefs);
      }
    }
    if(!store.profiles.length){
      var old=localStorage.getItem('mk6');
      if(old){var s0=starters();s0[0].cfg=sanitizeCfg(JSON.parse(old));store.profiles=s0}
    }
  }catch(e){}
  if(!store.profiles.length) store.profiles=starters();
  if(!store.profiles.some(function(p){return p.id===store.active})) store.active=store.profiles[0].id;
  function activeProfile(){return store.profiles.filter(function(p){return p.id===store.active})[0]}
  function RH(){return !!NB&&!store.prefs.practice}
  var C=activeProfile().cfg;
  var recSel=null, recNote='';
  var scTimer=0;
  // a failed save (the app's storage is full) used to be silent, so changes vanished at the next start: say so
  var SAVEERR=0;
  function save(){
    try{localStorage.setItem('mk6v2',JSON.stringify(store))}catch(e){mk6Err('Save',e);if(Date.now()-SAVEERR>20000){SAVEERR=Date.now();try{toast('App storage is full: changes are not being saved. Remove a model photo or a wallpaper, or delete old models.',9000)}catch(_){}}}
    if(NB&&NB.shortcuts){clearTimeout(scTimer);scTimer=setTimeout(pushShortcuts,1500)}
    clearTimeout(hcTimer);hcTimer=setTimeout(sendHall,250);
  }
  var hcTimer=0;
  function pushShortcuts(){
    try{
      var list=store.profiles.slice().sort(function(a,b){return (b.id===store.active)-(a.id===store.active)}).slice(0,4)
        .map(function(p){return {id:p.id,name:p.name}});
      NB.shortcuts(JSON.stringify(list));
    }catch(e){}
  }

  var rt={t:[],o:[]}, MUTE={};
  for(var q=0;q<NMAX;q++){rt.t.push(0);rt.o.push(0)}

  function slotOn(s){return C.hubs[s]>=0}
  // a hub with 4 ports: Mould King 4.0, or the H4.0 hub that connects directly
  // parts a port can show in the wiring picture; MK servo swings like the servo
  function isSvT(t){return t==='sv'||t==='mk_sv'}
  function isMk4(s){return !!C.hubT&&(C.hubT[s]===4||C.hubT[s]===14||C.hubT[s]===40)}
  function isHall(s){return !!C.hubT&&(C.hubT[s]===14||C.hubT[s]===16)}
  // older Mould King 4.0 boxes (type 40): each port is only on or off (full power) in either direction
  function isOnOff(s){return !!C.hubT&&C.hubT[s]===40}
  function typeTag(s,mk){return isOnOff(s)?(mk?' · MK 4.0 on/off':' · 4.0 on/off'):isMk4(s)?(mk?' · MK 4.0':' · 4.0'):''}
  function hubAddr(s){return C.hubA&&C.hubA[s]?C.hubA[s].a:''}
  // a Mould King 4.0 hub has ports A-D only, so its E and F channels do not exist
  function isActive(i){var s=(i/PER)|0;return slotOn(s)&&!(isMk4(s)&&i%PER>=4)}
  function hubMods(){return activeSlots().map(function(s){return isHall(s)?'H'+(C.hubT[s]-10)+'='+hubAddr(s):isOnOff(s)?20+C.hubs[s]:isMk4(s)?10+C.hubs[s]:C.hubs[s]}).join(',')}
  // an H4.0 / H6.0 hub needs its Bluetooth address first (Settings, Hubs, Find hub)
  // options for the H-hubs: stall protection, servo ports (position from the channel value) and end stops
  function hallCfg(){
    var o={stall:C.stall!==false,servo:[],ends:[]},sl=activeSlots();
    sl.forEach(function(s,h){
      if(!isHall(s)) return;
      for(var p=0;p<(C.hubT[s]===14?4:6);p++){
        var c=C.ch[s*PER+p],u=partOf(s*PER+p)==='xl'?590000:395000;
        if(c.hm===1) o.servo.push({h:h,p:p,lo:Math.min(c.ha,c.hb),hi:Math.max(c.ha,c.hb),sp:c.hs,u:u});
        else if(c.hm===2) o.ends.push({h:h,p:p,a:c.ha,b:c.hb,u:u});
      }
    });
    return o;
  }
  function sendHall(){try{if(NB&&NB.hallConfig) NB.hallConfig(JSON.stringify(hallCfg()))}catch(_){}}
  function hubsReady(){var bad=activeSlots().filter(function(s){return isHall(s)&&!hubAddr(s)});
    if(bad.length){toast('Hub '+(bad[0]+1)+' needs its Bluetooth address. Open Settings, tap Find hub and choose it.',6000);return false}return true}
  function activeSlots(){var o=[];for(var s=0;s<3;s++) if(slotOn(s)) o.push(s);return o}
  function activeIdx(){var o=[];for(var i=0;i<NMAX;i++) if(isActive(i)) o.push(i);return o}
  // channel tag: A–F with one hub; A1, B1 … A2 … with two or three (the number is the hub's module number M1–M3,
  // or its slot when two hubs share a module number)
  function tagOf(i){var s=(i/PER)|0,sl=activeSlots();if(sl.length<2) return L[i%PER];
    var dup=sl.some(function(a){return sl.some(function(b){return a!==b&&C.hubs[a]===C.hubs[b]})})||sl.some(isHall);
    return L[i%PER]+(dup?(s+1):(C.hubs[s]+1))}

  /* Transport: broadcasts through the native bridge when running inside the Android app. */
  var transport={send:function(frame,changed){
    if(RH()){try{NB.send(frame.join(','))}catch(e){mk6Err('Bluetooth send',e)}}
    if(changed)logFrame(frame);
  }};

  /* Play-time limit: f ramps from 1 to 0 over 3 s when the time is up */
  var PLAY={f:1,used:0,last:0,warned:false,extra:false,end:0};
  /* Cruise: while it is on, a control you let go of keeps its last value (steering and lights still return).
     Touch the control to change it; bring it back near the middle and let go to stop it. */
  var CRZ={on:false,v:{},skip:false};
  function crzSteer(i){
    if(C.ss&&C.ss.on&&C.ss.st===i) return true;
    return C.board.some(function(it){return it.k==='st'&&it.c===i});
  }
  function crzT(i){
    var t=rt.t[i];if(!CRZ.on||S.play||t!==0) return t;
    return CRZ.v[i]!=null?CRZ.v[i]:0;
  }
  function crzLatch(i,pv,nv){
    if(!CRZ.on||CRZ.skip||S.estop||S.play||!C.ch[i]||C.ch[i].kind==='light'||crzSteer(i)) return;
    if(nv===0&&pv!==0){if(Math.abs(pv)>=10) CRZ.v[i]=pv; else delete CRZ.v[i]}
  }
  function crzOff(quiet){if(!CRZ.on) return;CRZ.on=false;CRZ.v={};if(!quiet) feedback('ok')}
  /* ---------- Power curve ---------- */
  /* Response curve: 5 points (0,0) (25,a) (50,b) (75,c) (100,100), joined by a smooth curve that never goes backwards. */
  var CVPRE=[['Linear',[25,50,75]],['Fine',[8,22,48]],['Very fine',[3,12,38]],['Fast',[45,72,90]],['S-curve',[12,50,88]],['Soft start',[10,28,55]]];
  function curveY(x,cv){
    var P=[0,cv[0],cv[1],cv[2],100], k=Math.min(3,Math.floor(x/25)), t=(x-k*25)/25, d=[], m=[], j;
    for(j=0;j<4;j++) d.push((P[j+1]-P[j])/25);
    m[0]=d[0];m[4]=d[3];for(j=1;j<4;j++) m[j]=(d[j-1]*d[j]<=0)?0:(d[j-1]+d[j])/2;
    for(j=0;j<4;j++){if(d[j]===0){m[j]=0;m[j+1]=0}else{var a=m[j]/d[j],b=m[j+1]/d[j],h=a*a+b*b;if(h>9){var tt=3/Math.sqrt(h);m[j]=tt*a*d[j];m[j+1]=tt*b*d[j]}}}
    var t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*P[k]+(t3-2*t2+t)*25*m[k]+(-2*t3+3*t2)*P[k+1]+(t3-t2)*25*m[k+1];
  }
  // rev: going backwards, where a channel may have its own top speed (rmax, 0 = same as forward)
  function powerFor(a,c,rev){
    if(a<=1) return 0;
    var m=curveY(Math.min(a,100),c.cv||[25,50,75]);
    return Math.min(Math.max(0,m)+c.off,rev&&c.rmax?c.rmax:c.max);
  }
  function cvName(cv){for(var q=0;q<CVPRE.length;q++){var p=CVPRE[q][1];if(p[0]===cv[0]&&p[1]===cv[1]&&p[2]===cv[2]) return CVPRE[q][0]}return 'Custom'}
  /* Curve editor: drag the three middle points, or pick a ready shape. get() returns the points, set(p) stores them. */
  // 8x8 dot editor for the LED matrix's own icon
  var PXPRE=[['\u2191',null],['\u00bb',['10010000','01001000','00100100','00010010','00100100','01001000','10010000','00000000']],['\u2665',['01100110','11111111','11111111','11111111','01111110','00111100','00011000','00000000']],['!',['00011000','00111100','00111100','00111100','00011000','00000000','00011000','00011000']],['\u2715',['00000000','00000000','00000000','00000000','00000000','00000000','00000000','00000000']]];
  function pxEditor(get,set){
    var wrap=document.createElement('div');wrap.className='pxed';
    var gr=document.createElement('div');gr.className='pxed-g';wrap.appendChild(gr);
    var cells=[];
    function draw(){var p=get();cells.forEach(function(b,i){var on=p[i>>3].charAt(i&7)==='1';b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})}
    for(var i=0;i<64;i++)(function(i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Dot '+(1+(i>>3))+'-'+(1+(i&7)));
      b.addEventListener('click',function(){var p=get().slice(),r=p[i>>3],q=i&7;p[i>>3]=r.slice(0,q)+(r.charAt(q)==='1'?'0':'1')+r.slice(q+1);set(p);draw()});gr.appendChild(b);cells.push(b)})(i);
    var pr=document.createElement('div');pr.className='pxed-p';wrap.appendChild(pr);
    PXPRE.forEach(function(q){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=q[0];b.addEventListener('click',function(){set((q[1]||LXPAT.up).slice());draw()});pr.appendChild(b)});
    draw();return wrap;
  }
  // Dial selector scenes: one row of channel powers (A-F) for each position
  function rsScenes(it){var a=[];for(var i=0;i<6;i++){var r=(it.sc&&it.sc[i])||[];var b=[];for(var j=0;j<PER;j++) b.push(Math.max(-100,Math.min(100,Math.round(+r[j]||0))));a.push(b)}return a}
  function sceneEditor(get,set){
    var wrap=document.createElement('div');wrap.className='sced';
    var tb=document.createElement('table');wrap.appendChild(tb);
    var hr=document.createElement('tr');hr.appendChild(document.createElement('th'));
    for(var j=0;j<PER;j++){var th=document.createElement('th');th.textContent=L.charAt(j);hr.appendChild(th)}
    tb.appendChild(hr);
    get().forEach(function(row,i){
      var tr=document.createElement('tr'),th=document.createElement('th');th.textContent=String(i+1);tr.appendChild(th);
      row.forEach(function(v,j){var td=document.createElement('td'),inp=document.createElement('input');inp.type='number';inp.min='-100';inp.max='100';inp.step='10';inp.inputMode='numeric';inp.className='txt';inp.value=String(v);
        inp.setAttribute('aria-label','Position '+(i+1)+' channel '+L.charAt(j));
        inp.addEventListener('input',function(){var a=get().map(function(r){return r.slice()}),n=Math.round(+inp.value);a[i][j]=isFinite(n)?Math.max(-100,Math.min(100,n)):0;set(a)});
        inp.addEventListener('blur',function(){inp.value=String(get()[i][j])});
        td.appendChild(inp);tr.appendChild(td)});
      tb.appendChild(tr);
    });
    var nt=document.createElement('p');nt.className='sced-n';nt.textContent='Rows are positions (1 = first). Channels left at 0 in every row are not touched. With 4 positions, rows 5 and 6 are not used.';wrap.appendChild(nt);
    return wrap;
  }
  function cvEditor(get,set){
    var wrap=document.createElement('div');wrap.className='cved';
    var W=200,H=120,svg=sv('svg',{viewBox:'0 0 '+W+' '+H,'class':'cved-g',role:'img','aria-label':'Response curve'},wrap);
    for(var g=1;g<4;g++){sv('line',{x1:g*W/4,x2:g*W/4,y1:0,y2:H,'class':'cved-l'},svg);sv('line',{x1:0,x2:W,y1:g*H/4,y2:g*H/4,'class':'cved-l'},svg)}
    sv('line',{x1:0,y1:H,x2:W,y2:0,'class':'cved-d'},svg);
    var path=sv('path',{'class':'cved-p'},svg), hs=[], lab=sv('text',{x:W-6,y:H-8,'text-anchor':'end','class':'cved-t'},svg);
    var X=function(v){return v/100*W},Y=function(v){return H-v/100*H};
    for(var q=0;q<3;q++){var hh=sv('circle',{r:9,'class':'cved-h','data-i':q},svg);hs.push(hh)}
    var chips=document.createElement('div');chips.className='wsc cved-c';wrap.appendChild(chips);
    CVPRE.forEach(function(p){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=p[0];b.addEventListener('click',function(){set(p[1].slice());draw()});chips.appendChild(b)});
    function draw(){
      var cv=get(),d='';
      for(var x=0;x<=100;x+=2.5){var y=Math.max(0,Math.min(100,curveY(x,cv)));d+=(x?'L':'M')+X(x).toFixed(1)+' '+Y(y).toFixed(1)}
      path.setAttribute('d',d);
      hs.forEach(function(h,j){h.setAttribute('cx',X((j+1)*25));h.setAttribute('cy',Y(cv[j]))});
      var nm=cvName(cv);lab.textContent=(nm==='Custom'?'Custom':nm)+' \u00b7 50% \u2192 '+Math.round(curveY(50,cv))+'%';
      [].forEach.call(chips.children,function(b,j){b.setAttribute('aria-pressed',String(CVPRE[j][0]===nm))});
    }
    var drag=-1;
    svg.addEventListener('pointerdown',function(e){
      var r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100;drag=Math.max(0,Math.min(2,Math.round(x/25)-1));
      try{svg.setPointerCapture(e.pointerId)}catch(_){}move(e);e.preventDefault();
    });
    function move(e){
      if(drag<0) return;
      var r=svg.getBoundingClientRect(),v=Math.round((1-(e.clientY-r.top)/r.height)*100);
      var cv=get().slice(),lo=drag?cv[drag-1]:0,hi=drag<2?cv[drag+1]:100;
      cv[drag]=Math.max(lo,Math.min(hi,v));set(cv);draw();
    }
    svg.addEventListener('pointermove',move);
    ['pointerup','pointercancel'].forEach(function(ev){svg.addEventListener(ev,function(){drag=-1})});
    svg.style.touchAction='none';
    draw();wrap.redraw=draw;return wrap;
  }
  /* The hub only picks up a new broadcast about every 100-200 ms, so blinking is kept slow and
     pulsing moves in coarse steps. Brightness is mapped above the LED start threshold. */
  function blinkF(mode,now){
    if(mode==='slow') return (Math.floor(now/1000)%2)?0:1;
    if(mode==='fast') return (Math.floor(now/400)%2)?0:1;
    if(mode==='pulse') return 0.5+0.5*Math.cos(Math.floor(now/200)*200/3000*2*Math.PI+Math.PI);
    // hazard: two flashes, then a pause (1.6 s); each step is 300 ms or more so the hub keeps up
    if(mode==='hazard'){var hp=now%1600;return (hp<300||(hp>=600&&hp<900))?1:0}
    return 1;
  }
  /* The LEDs only light from about 40% hub power, so any brightness above 0 is mapped into 40..100%. */
  function ledOut(b){return b<=0?0:40+60*Math.pow(Math.min(b,100)/100,1.5)}
  /* Automatic lights: a brake light shines for 1.5 s when the drive channel it follows comes back to 0,
     a reverse light shines while that channel runs backwards. They add to what the widget sets. */
  var LAUTO={};
  function lightAuto(i){
    var c=C.ch[i];if(!c.la||S.estop||c.ls===i||!C.ch[c.ls]) return 0;
    var t=crzT(c.ls)||0,now=performance.now(),st=LAUTO[i]||(LAUTO[i]={mv:false,until:0});
    if(c.la===2) return t<=-5?1:0;
    if(c.la===3||c.la===4){var blk=Math.floor(now/450)%2===0;return ((c.la===3&&t<=-20)||(c.la===4&&t>=20))&&blk?1:0}
    if(Math.abs(t)>=10) st.mv=true;
    else if(Math.abs(t)<5&&st.mv){st.mv=false;st.until=now+1500}
    return now<st.until?1:0;
  }
  /* ======================================================================
     Output pipeline: what each hub port gets, from the control to the frame
       1 request  -100..100 from the widget (cruise keeps a let-go value)
       2 power    response curve + start power, capped by the channel's Max power
       3 scale    drive mode limit (Turbo and calibration: 100), kid limit, play-time fade
       4 steering eases at speed (set per model)
       5 trim     see trimAt
       6 swing    soft stops of a turret
     then in tick(): E-Stop / output off -> 0, ramp towards the goal, reverse, frame per hub
     ====================================================================== */
  function partOf(i){return (Array.isArray(C.pf)&&C.pf[i])||''}
  function isLight(i){return C.ch[i].kind==='light'}
  function scaleOf(i,live){
    var kd=store.prefs.kid&&store.prefs.kid.on,lim=(live&&!kd&&(S.turbo[i]||cal))?100:C.limit;
    if(live&&kd) lim=Math.min(lim,store.prefs.kid.lim);
    return lim/100*(live?PLAY.f:1);
  }
  // trim: kept at rest to move a servo's centre (or a port with no part set);
  // a port wired as a motor only gets it while it runs, a light never, so nothing creeps at 0
  function trimAt(i,t){
    var tr=C.ch[i].trim||0,p=partOf(i);
    if(!tr||isLight(i)||p==='lt') return 0;
    return (p===''||isSvT(p)||Math.abs(+t||0)>0.5)?tr:0;
  }
  function clamp100(v){return Math.max(-100,Math.min(100,v))}
  // one motor channel; live=false is the preview used in widget settings (no turbo, kid limit, fade, steering ease or swing)
  function motorGoal(i,t,live){
    var c=C.ch[i],m=powerFor(Math.abs(t),c,t<0),out=(t<0?-m:m)*scaleOf(i,live);
    if(live&&C.ss&&C.ss.on&&i===C.ss.st&&C.ss.th!==i&&!cal) out*=1-(1-C.ss.min/100)*Math.min(1,Math.abs(rt.o[C.ss.th]||0)/100);
    var tr=trimAt(i,t);
    if(tr&&!(live&&(S.estop||(cal&&cal.phase!=='trim')))) out=clamp100(out+tr*(live?PLAY.f:1));
    return live?swLim(i,out):out;
  }
  // one light channel: brightness mapped above the LED start level, blink pattern, automatic brake/reverse light
  function lightGoal(i){
    var c=C.ch[i],lt=rt.t[i],mo=lt>0?Math.round(ledOut(lt*blinkF(c.blink,performance.now()))):0;
    if(c.la&&lightAuto(i)) mo=Math.max(mo,Math.round(ledOut(c.bright||100)));
    return mo;
  }
  function goalOf(i){if(MUTE[i]) return 0;return isLight(i)?lightGoal(i):motorGoal(i,crzT(i),true)}
  function goalOfAt(i,t){return isLight(i)?t:motorGoal(i,t,false)}
  // what the hub gets at a full 100% request; meters mark it
  function hubMax(i){
    if(isLight(i)) return 100;
    var kd=store.prefs.kid&&store.prefs.kid.on,tb=!kd&&(!!S.turbo[i]||!!cal);
    return Math.min(100,powerFor(100,C.ch[i])*Math.min(tb?100:C.limit,kd?store.prefs.kid.lim:100)/100);
  }
  // step every active channel towards its goal and return the values to send (reverse applied), indexed by channel
  // smoothing 0..100 to the largest change of one output per tick
  function rampStep(r){return Math.max(2,200*Math.pow(1-r/100,2))}
  function outStep(){
    var vals=new Array(NMAX);
    for(var i=0;i<NMAX;i++){
      if(!isActive(i)){vals[i]=0;continue}
      var step=rampStep(C.ch[i].rmp>=0?C.ch[i].rmp:C.ramp);
      var hold=S.estop||(S.outOff&&(!S.outMsk||S.outMsk[i%PER]));
      var goal=hold?0:goalOf(i);
      if(hold) rt.o[i]=0;
      var d=goal-rt.o[i];
      rt.o[i]=(isLight(i)||Math.abs(d)<=step)?goal:rt.o[i]+(d<0?-1:1)*step;
      var o=Math.round(rt.o[i]);vals[i]=(C.ch[i].inv?-o:o)||0;
    }
    return vals;
  }
  // the frame: six values per active hub, in hub-slot order (the native side sends slot n to the n-th hub it started)
  function frameOf(vals){var f=[];activeSlots().forEach(function(s){for(var j=0;j<PER;j++) f.push(vals[s*PER+j])});return f}

  /* ---------- Channels ---------- */
  var refs=[], groups=[], wrap=$('#channels'), cols=$('#cols');
  var runBlk=[], runSince=[];
  var AUTOT={}, RAMP={}, HIST={}, HCNT={}, RECS={}, RX={}, RAMPLAST={};
  // element sizes kept up to date by a ResizeObserver, so the paint loop never forces a layout to read them
  var SZRO=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){var t=e.target;if(!t.isConnected){SZRO.unobserve(t);t._sz=0;return}t._cw=t.clientWidth;t._ch=t.clientHeight})}):null;
  function boxSize(b){if(!SZRO) return [b.clientWidth,b.clientHeight];if(!b._sz){b._sz=1;SZRO.observe(b);b._cw=b.clientWidth;b._ch=b.clientHeight}return [b._cw,b._ch]}
  function autoTick(){
    var now=performance.now();
    (C.board||[]).forEach(function(it){
      if(it.k==='a'){
        var c=it.c;
        if(S.estop||rt.t[c]===0||!isFinite(rt.t[c])){AUTOT[c]=0;return}
        if(!AUTOT[c]) AUTOT[c]=now;
        if(now-AUTOT[c]>=it.s*1000){AUTOT[c]=0;CRZ.skip=true;if(CRZ.v[c]!=null) delete CRZ.v[c];setT(c,0,false);CRZ.skip=false;toast('Auto-stop: channel '+tagOf(c)+' stopped after '+it.s+' s.',5000);feedback('warn')}
      }
    });
    Object.keys(RAMP).forEach(function(k){
      var r=RAMP[k];
      if(S.estop){delete RAMP[k];return}
      var f=Math.min(1,(now-r.t0)/(r.d*1000));
      setT(+k,Math.round(r.from+(r.to-r.from)*f),false);
      if(f>=1) delete RAMP[k];
    });
    var mtr=false;
    var hdone={};
    (C.board||[]).forEach(function(o){if(o.k==='k'||(o.k==='y'&&o.sc)){[o.c].concat(o.k==='k'&&o.cs?o.cs:[]).forEach(function(hc,hj){if(hdone[hc]) return;hdone[hc]=1;var hh=HIST[hc]||(HIST[hc]=[]);var rs0=hj?'live':(RECS[hc]||'live');if(rs0==='rec'&&hh.length>=600) RECS[hc]='done';else if(rs0!=='done'){hh.push(S.estop?0:(crzT(hc)||0));HCNT[hc]=(HCNT[hc]||0)+1;if(hh.length>600) hh.shift()}});if(o.k==='k'&&o.cs&&o.cs.length&&RECS[o.c]==='rec'&&!hdone['rx'+o.c]){hdone['rx'+o.c]=1;var rx=RX[o.c]||(RX[o.c]={});o.cs.forEach(function(xc){(rx[xc]||(rx[xc]=[])).push(S.estop?0:(crzT(xc)||0))})}mtr=true}else if(o.k==='f'||o.k==='i'||o.k==='lx') mtr=true});
    if(C.board&&(mtr||C.board.some(function(o){return o.k==='a'}))&&typeof paintBoard==='function') paintBoard();
  }
  setInterval(autoTick,100);

  var SVGNS='http://www.w3.org/2000/svg';
  function sv(tag,at,par){var e=document.createElementNS(SVGNS,tag);for(var k in at) e.setAttribute(k,at[k]);if(par) par.appendChild(e);return e}
  function mPol(cx,cy,r,a){var d=a*Math.PI/180;return [cx+r*Math.cos(d),cy-r*Math.sin(d)]}
  function mArc(cx,cy,r,a0,a1){var p=mPol(cx,cy,r,a0),q=mPol(cx,cy,r,a1);return 'M'+p[0].toFixed(1)+' '+p[1].toFixed(1)+'A'+r.toFixed(1)+' '+r.toFixed(1)+' 0 '+(Math.abs(a0-a1)>180?1:0)+' '+(a0>a1?1:0)+' '+q[0].toFixed(1)+' '+q[1].toFixed(1)}
  var MTH=[['#1D9E75','#EF9F27','#E24B4A','#378ADD'],['#378ADD','#7F77DD','#D85A30','#c8cdd4'],['#8a93a0','#c8cdd4','#ffffff','#6f7882']];
  function mCol(v,th){var a=Math.abs(v);return a>80?th[2]:a>55?th[1]:th[0]}
  function mAg(v){return 210-(v+100)/200*240}
  function mAgF(v){return 210-v/100*240}
  function mSgn(v){return (v>0?'+':v<0?'−':'')+Math.abs(Math.round(v))}
  var MSEQ=0;
  var KCOL=['#ffd84a','#378ADD','#c8cdd4'];
  function tzCol(v){v=Math.abs(v);return v>80?PAL.r:v>55?PAL.o:PAL.g}
  // smooth colour along the arc: green to 45, blends to orange by 70, to red by 95
  function tzSmooth(v){v=Math.abs(v);var G=[29,158,117],O=[239,159,39],Rd=[226,75,74],a,b,t;
    if(v<=45) return PAL.g;if(v<70){a=G;b=O;t=(v-45)/25}else{a=O;b=Rd;t=Math.min(1,(v-70)/25)}
    return 'rgb('+a.map(function(x,k){return Math.round(x+(b[k]-x)*t)}).join(',')+')'}
  function tzDim(v){v=Math.abs(v);return v>80?'rgba(226,75,74,.22)':v>55?'rgba(239,159,39,.18)':'rgba(29,158,117,.16)'}
  // tachometer looks A-F (num: [size, y, weight] relative to the face radius)
  var TACHO=[
    {bez:'dark',seg:1,rr:.84,rw:.14,nd:{c:'#ff8a1f',w:.045,len:.66,tail:.2,cw:1},num:[.2,.52,900],unit:'POWER',peak:'tri'},
    {bez:'dark',seg:1,rr:.86,rw:.12,hubArc:1,nd:{c:'#e8e8ea',w:.04,len:.6,tail:.12},num:[.21,.5,800],peak:'none'},
    {bez:'chrome',seg:1,rr:.84,rw:.12,glass:1,nd:{c:'#f4f5f7',w:.035,len:.68,tail:.16,tip:'#E24B4A'},num:[.2,.52,800],peak:'dot'},
    {bez:'dark',seg:1,rr:.86,rw:.15,nolab:1,nd:{c:'#ffd84a',w:.06,len:.86,from:.66},num:[.42,.08,800],unit:'%',peak:'tri'},
    {bez:'dark',seg:0,rr:.84,rw:.1,nd:{c:'#e8e8ea',w:.03,len:.7,tail:.1,glow:1},num:[.2,.52,700],peak:'none'},
    {bez:'dark',seg:2,rr:.86,rw:.11,minor:1,pulse:1,nd:{c:'#ffffff',w:.03,len:.66,tail:.18,cw:1,glow:1},num:[.2,.52,800],unit:'POWER',peak:'none'}];
  TACHO.n=0;
  // ---- XY pad, crossfader and rotor: drawn in a fixed 300 x 260 picture that scales with the card ----
  var XWN=0;
  // ---- Timelines: helpers ----
  function tlOf(it){var id=it&&it.tl;for(var i=0;i<(C.tl||[]).length;i++) if(C.tl[i].id===id) return C.tl[i];return null}
  function tlNew(){
    if(!C.tl) C.tl=[];
    if(C.tl.length>=MAX_TL){C.tl=C.tl.filter(function(t){return C.board.some(function(o){return o.k==='tl'&&o.tl===t.id})});if(C.tl.length>=MAX_TL) return null}
    var ch=activeIdx().filter(function(c){return C.ch[c].kind!=='light'}).slice(0,2);if(!ch.length) ch=activeIdx().slice(0,1);
    var t={id:uid(),name:'Timeline '+(C.tl.length+1),dur:5,rp:1,lanes:ch.map(function(c,i){return {c:c,pts:i?[[0,0,0],[2,-40,0],[4,40,0],[5,0,0]]:[[0,0,0],[1.5,60,0],[3.5,60,0],[5,0,0]]}})};
    C.tl.push(t);return t;
  }
  // value of one lane at time t (s)
  function tlVal(pts,t){
    if(t<=pts[0][0]) return pts[0][1];
    for(var k=1;k<pts.length;k++){var a=pts[k-1],b=pts[k];if(t<=b[0]){var f=b[0]>a[0]?(t-a[0])/(b[0]-a[0]):1;
      if(b[2]===2) return t>=b[0]?b[1]:a[1];if(b[2]===1) return a[1]+(b[1]-a[1])*f;return a[1]+(b[1]-a[1])*(1-Math.cos(Math.PI*f))/2}}
    return pts[pts.length-1][1];
  }
  // Turn a timeline into a recording (one row every 50 ms) so the normal playback runs it
  function compileTl(tl){
    var ms=Math.round(tl.dur*1000),pts=[];
    for(var t=0;t<=ms;t+=50){var row=[t];for(var i=0;i<NMAX;i++) row.push(0);
      tl.lanes.forEach(function(l){row[l.c+1]=Math.round(tlVal(l.pts,Math.min(t,ms)/1000))});pts.push(row)}
    if(pts[pts.length-1][0]<ms){var last=[ms];for(var i2=0;i2<NMAX;i2++) last.push(0);tl.lanes.forEach(function(l){last[l.c+1]=Math.round(tlVal(l.pts,tl.dur))});pts.push(last)}
    return {id:tl.id,name:tl.name,dur:Math.max(1,ms),pts:pts};
  }
  function runTl(tl){
    if(!tl) return;
    if(S.play&&S.play.tl===tl.id){stopPlay(true);feedback('ok');return}
    if(S.play||S.rec||S.estop){toast(S.estop?'Release E-Stop first.':'Something else is playing.');return}
    if(!tl.lanes.length){toast('Add a lane first.');return}
    noteInput();startPlay(compileTl(tl),{tl:tl.id,loop:tl.rp===0,reps:tl.rp||1});feedback('ok');
  }
  function tlProg(tl){var p=S.play;if(!tl||!p||p.tl!==tl.id) return -1;var el=(performance.now()-p.start)%p.rec.dur;return Math.max(0,el)/p.rec.dur}
  // ---- timeline player, drawn as an SVG picture ----
  function pxBuild(el,it,hd,kind){
    var k=kind||it.k,id='px'+(++XWN),OFF='rgba(150,160,175,.32)';
    var box=document.createElement('div');box.className='mtr-box';
    var svg=sv('svg',{'class':'xwv','data-k':k,viewBox:'0 0 300 260','preserveAspectRatio':'xMidYMid meet'},box);el.appendChild(box);
    var df=sv('defs',{},svg);
    function grad(gid,type,at,stops){var g=sv(type,at,df);g.setAttribute('id',gid);stops.forEach(function(s){sv('stop',{offset:s[0],'stop-color':s[1]},g)});return 'url(#'+gid+')'}
    var KN=grad(id+'k','radialGradient',{cx:'40%',cy:'35%',r:'70%'},[['0','#5a6376'],['.6','#2a303b'],['1','#14181f']]);
    var MT=grad(id+'m','linearGradient',{x1:0,y1:0,x2:1,y2:1},[['0','#e6e9ef'],['.4','#6b7280'],['.7','#2b303a'],['1','#9aa3b0']]);
    var gl=sv('filter',{id:id+'g',x:'-50%',y:'-50%',width:'200%',height:'200%'},df);sv('feGaussianBlur',{stdDeviation:3},gl);
    function txt(at,s){var t=sv('text',at,svg);t.textContent=s;return t}
    var m={upd:function(){}};
    // ---- timeline player: play / stop button on the left, the lanes fill the rest of the box ----
    svg.setAttribute('viewBox','0 0 420 250');
    var bx0=100,by0=108,ring=[],NR=30,RR0=66,RR1=78;
    for(var j=0;j<NR;j++){var a2=(-135+j*270/(NR-1))*Math.PI/180;ring.push(sv('line',{x1:bx0+Math.sin(a2)*RR0,y1:by0-Math.cos(a2)*RR0,x2:bx0+Math.sin(a2)*RR1,y2:by0-Math.cos(a2)*RR1,stroke:OFF,'stroke-width':6,'stroke-linecap':'round'},svg))}
    var pb=sv('g',{style:'cursor:pointer;outline:none'},svg);sv('circle',{cx:bx0,cy:by0,r:57,fill:MT},pb);sv('circle',{cx:bx0,cy:by0,r:52,fill:KN,stroke:'#0d1015','stroke-width':3},pb);
    sv('ellipse',{cx:bx0-13,cy:by0-22,rx:24,ry:11,fill:'#fff',opacity:.08},pb);
    // small, rounded signs: green play, red stop (each with a soft glow)
    var tri='M'+(bx0-8)+' '+(by0-13)+' L'+(bx0+13)+' '+by0+' L'+(bx0-8)+' '+(by0+13)+' Z';
    var playG=sv('g',{},pb);sv('path',{d:tri,fill:PAL.g,stroke:PAL.g,'stroke-width':5,'stroke-linejoin':'round',filter:'url(#'+id+'g)',opacity:.6},playG);var playP=sv('path',{d:tri,fill:PAL.g,stroke:PAL.g,'stroke-width':5,'stroke-linejoin':'round'},playG);
    var stopG=sv('g',{style:'display:none'},pb);sv('rect',{x:bx0-11,y:by0-11,width:22,height:22,rx:5,fill:PAL.r,filter:'url(#'+id+'g)',opacity:.6},stopG);var stopP=sv('rect',{x:bx0-11,y:by0-11,width:22,height:22,rx:5,fill:PAL.r},stopG);
    pb.setAttribute('role','button');pb.setAttribute('tabindex','0');
    var st=txt({x:bx0,y:212,'text-anchor':'middle','font-size':19,'font-weight':900,fill:'#8a93a0'},''),sub=txt({x:bx0,y:238,'text-anchor':'middle','font-size':15,fill:'#8a93a0'},'');
    var LX=206,LW=206,VW=420,LT=6,LB=220,lanesG=sv('g',{},svg),dots=[],head=sv('line',{x1:0,y1:LT,x2:0,y2:LB,stroke:'#fff','stroke-width':2,opacity:0},svg);
    var trk=sv('rect',{x:LX,y:232,width:LW,height:7,rx:3.5,fill:'#0b0e12'},svg),bar=sv('rect',{x:LX,y:232,width:0,height:7,rx:3.5,fill:'#ffd84a'},svg);
    var lp=0,lpf=false;
    pb.addEventListener('pointerdown',function(){if(bdEditing) return;lpf=false;clearTimeout(lp);lp=setTimeout(function(){lpf=true;feedback('hold');tlEdit(it)},600)});
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){pb.addEventListener(ev,function(){clearTimeout(lp)})});
    pb.addEventListener('click',function(){if(bdEditing) return;if(lpf){lpf=false;return}runTl(tlOf(it))});
    pb.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();runTl(tlOf(it))}});
    var lkey='',was=null,L=[];
    function laneY(i){var n=L.length,h=n?(LB-LT-(n-1)*6)/n:0;return {y0:LT+i*(h+6),h:h,mid:LT+i*(h+6)+h/2,a:h/2-7}}
    function lx(f){return LX+8+f*(LW-16)}
    m.upd=function(){
      var tl=tlOf(it);if(!tl){st.textContent='?';return}
      var bs0=boxSize(box),bw=bs0[0],bh=bs0[1],nv=(bw>0&&bh>0)?Math.round(Math.max(420,Math.min(760,250*bw/bh))):420;
      if(nv!==VW){VW=nv;LW=VW-LX-8;svg.setAttribute('viewBox','0 0 '+VW+' 250');trk.setAttribute('width',LW);lkey='';was=null}
      var kk=JSON.stringify(tl)+store.prefs.lang+PAL.b+VW;
      if(kk!==lkey){lkey=kk;while(lanesG.firstChild) lanesG.removeChild(lanesG.firstChild);
        L=tl.lanes.slice(0,4);var COL=['#ffd84a',PAL.b,PAL.g,'#B57EDC'];dots=[];
        L.forEach(function(l,i){var g=laneY(i);sv('rect',{x:LX,y:g.y0,width:LW,height:g.h,rx:9,fill:'#0b0e12',stroke:'#262b33'},lanesG);
          sv('line',{x1:LX+8,y1:g.mid,x2:LX+LW-8,y2:g.mid,stroke:'#1c2129'},lanesG);
          var d='';for(var q=0;q<=60;q++){var tt=q/60*tl.dur;d+=(q?'L':'M')+lx(q/60).toFixed(1)+' '+(g.mid-tlVal(l.pts,tt)/100*g.a).toFixed(1)}
          sv('path',{d:d,fill:'none',stroke:COL[i],'stroke-width':3,'stroke-linejoin':'round',opacity:.9},lanesG);
          var lb=sv('text',{x:LX+9,y:g.y0+15,'font-size':13,'font-weight':900,fill:COL[i]},lanesG);lb.textContent=tagOf(l.c)+(i===3&&tl.lanes.length>4?' +'+(tl.lanes.length-4):'');
          dots.push(sv('circle',{r:5.5,fill:COL[i],stroke:'#0b0e12','stroke-width':2,opacity:0},lanesG))});
        sub.textContent=(tl.rp===0?tr2('loop')+' · ':tl.rp>1?'×'+tl.rp+' · ':'')+tl.dur+' s';
        was=null;
      }
      var p=S.play,f=tlProg(tl),on=f>=0;
      if(on){
        // progress in soft yellow, and a bright light that runs round the ring
        var n=Math.round(f*NR),run=Math.floor(performance.now()/45)%NR;
        ring.forEach(function(s0,i){var d=(run-i+NR)%NR,col=OFF,op=1;
          if(d<5){col='#ffd84a';op=1-d*.18}else if(i<n){col='#ffd84a';op=.4}
          s0.setAttribute('stroke',col);s0.setAttribute('opacity',op.toFixed(2))});
        var hx=lx(f);head.setAttribute('opacity',.9);head.setAttribute('x1',hx);head.setAttribute('x2',hx);
        L.forEach(function(l,i){var g=laneY(i),dt=dots[i];if(!dt) return;dt.setAttribute('cx',hx);dt.setAttribute('cy',g.mid-tlVal(l.pts,f*tl.dur)/100*g.a);dt.setAttribute('opacity',1)});
        bar.setAttribute('width',LW*f);
        var rep=tl.rp-(p.reps||1)+1,stx=tl.rp===0?tr2('Playing'):tl.rp>1?Math.min(rep,tl.rp)+' / '+tl.rp:tr2('Playing');
        if(st.textContent!==stx) st.textContent=stx;
        if(hd){var o=(f*tl.dur).toFixed(1)+' / '+tl.dur+' s';if(hd.textContent!==o) hd.textContent=o}
      }else if(was!==false){
        ring.forEach(function(s0){s0.setAttribute('stroke',OFF);s0.setAttribute('opacity',1)});head.setAttribute('opacity',0);bar.setAttribute('width',0);
        dots.forEach(function(dt){dt.setAttribute('opacity',0)});st.textContent=tr2('Ready');
        if(hd) hd.textContent='0 / '+tl.dur+' s';
      }
      if(on!==was){was=on;
        playG.style.display=on?'none':'';stopG.style.display=on?'':'none';
        playP.setAttribute('fill',PAL.g);playP.setAttribute('stroke',PAL.g);stopP.setAttribute('fill',PAL.r);
        st.setAttribute('fill',on?'#ffd84a':'#8a93a0');
        pb.setAttribute('aria-label',(on?'Stop ':'Play ')+tl.name)}
      var dis=!on&&(S.estop||!!S.rec||!!S.play);pb.style.opacity=dis?.45:1;
    };
    m.upd();return m;
  }
  // ---- Swing angle: estimated turret angle from output x time, soft stops near the limits ----
  var SWC=null, SWT=0, SWSV=0;
  function swOf(i){if(!SWC){SWC={};(C.board||[]).forEach(function(o){if(o.k==='sw'&&typeof o.c==='number') SWC[o.c]=o})}return SWC[i]||null}
  function swCfg(it){return {lo:it.lo===undefined?-150:it.lo,hi:it.hi===undefined?150:it.hi,sz:it.sz===undefined?20:it.sz,dps:it.dps||30,inf:it.inf===1,rv:it.rv===1}}
  // limit one channel's output so the turret slows near a limit and stops at it (only away from the limit is allowed)
  function swLim(i,out){
    var it=swOf(i);if(!it||!out) return out;var c=swCfg(it);if(c.inf) return out;
    var a=it.a||0,dir=(c.rv?-out:out),rem=dir>0?c.hi-a:a-c.lo,st='';
    if(rem<=0){out=0;st='lim'}else if(c.sz>0&&rem<c.sz){out*=Math.max(.25,rem/c.sz);st='slow'}
    it._st=st;it._pw=Math.round(Math.abs(out));return out;
  }
  function swStep(now){
    var dt=SWT?Math.min(.25,(now-SWT)/1000):0;SWT=now;if(!dt||!C.board) return;
    var moved=false;
    C.board.forEach(function(it){if(it.k!=='sw'||!isActive(it.c)) return;
      var c=swCfg(it),o=(S.connected&&!S.estop)?(rt.o[it.c]||0):0;if(c.rv) o=-o;
      var sp=o/100*c.dps;it._sp=sp;
      if(Math.abs(o)<1){if(it._st!=='lim') it._st='';return}
      var a=(it.a||0)+sp*dt;
      if(c.inf){a=((a+180)%360+360)%360-180}else a=Math.max(c.lo,Math.min(c.hi,a));
      var pz=it._z,z=c.inf?'':(a>=c.hi||a<=c.lo)?'lim':(c.sz>0&&(c.hi-a<c.sz||a-c.lo<c.sz))?'slow':'';
      if(z!==pz){it._z=z;if(z==='slow') feedback('tick');else if(z==='lim') feedback('warn')}
      it.a=Math.round(a*10)/10;moved=true});
    if(moved&&now-SWSV>3000){SWSV=now;save()}
  }
  function swCalMk(get,set){
    var box=document.createElement('div');box.className='swcal';
    var out=document.createElement('b'),b=document.createElement('button'),t0=0,tm=0;b.type='button';b.className='btn';
    function paint(){var v=get();out.textContent=t0?((performance.now()-t0)/1000).toFixed(1)+' s':(v?v+' °/s · '+(360/v).toFixed(1)+' s / 360°':'');b.textContent=t0?'✓ Done':'▶ Start';b.classList.toggle('pri',!!t0)}
    b.addEventListener('click',function(){if(!t0){t0=performance.now();tm=setInterval(paint,100);toast('Turn one full circle at full power, then tap Done.',4000)}
      else{var s=(performance.now()-t0)/1000;clearInterval(tm);t0=0;if(s>=2&&s<=120){set(Math.round(360/s*10)/10);feedback('success')}else toast('That took too long or too short. Try again.');}paint()});
    var p=document.createElement('p');p.className='note';p.textContent='Tap Start, turn the model one full circle at full power, then tap Done.';
    box.appendChild(out);box.appendChild(b);box.appendChild(p);paint();return box;
  }
  function swBuild(el,it,hd){
    var id='sw'+(++XWN),OFF='rgba(150,160,175,.32)',cx=150,cy=150;
    var box=document.createElement('div');box.className='mtr-box';
    var svg=sv('svg',{'class':'xwv','data-k':'sw',viewBox:'0 0 300 324','preserveAspectRatio':'xMidYMid meet'},box);el.appendChild(box);
    var df=sv('defs',{},svg),gl=sv('filter',{id:id+'g',filterUnits:'userSpaceOnUse',x:-20,y:-20,width:340,height:340},df);sv('feGaussianBlur',{stdDeviation:2.6},gl);   // whole-picture region: a box around a thin slanted line would cut the glow off
    var dsh=sv('filter',{id:id+'s',x:'-30%',y:'-30%',width:'160%',height:'160%'},df);sv('feDropShadow',{dx:3,dy:4,stdDeviation:3,'flood-color':'#000','flood-opacity':.6},dsh);
    var ringG=sv('g',{},svg),segs=[];
    sv('circle',{cx:cx,cy:cy,r:114,fill:'#0b0e12',stroke:'#262b33','stroke-width':2.5},svg);
    // excavator: tracks stay, the upper part turns about the slew centre
    var S0=128/495.7,iw=247*S0,ih=682*S0,ix=cx-123.5*S0,iy=cy-495.7*S0;
    var trk=sv('image',{x:ix,y:iy,width:iw,height:ih,preserveAspectRatio:'none'},svg);trk.setAttribute('href','img/swing-tracks.webp');
    var upG=sv('g',{filter:'url(#'+id+'s)'},svg),upI=sv('image',{x:ix,y:iy,width:iw,height:ih,preserveAspectRatio:'none'},upG);upI.setAttribute('href','img/swing-upper.webp');
    svg.appendChild(ringG);   // LEDs stay on top, so the bucket never hides them
    function txt(at,s0){var t=sv('text',at,svg);t.textContent=s0;return t}
    var home=sv('g',{style:'cursor:pointer'},svg);sv('rect',{x:4,y:4,width:56,height:30,rx:15,fill:'#232831',stroke:'#3a414d'},home);var hT=sv('text',{x:32,y:24,'text-anchor':'middle','font-size':15,'font-weight':800,fill:'#c8cdd4'},home);hT.textContent='⌂ 0';
    home.setAttribute('role','button');home.setAttribute('aria-label','Set the angle to 0');
    home.addEventListener('click',function(){if(bdEditing) return;it.a=0;it._z='';save();feedback('ok');toast('Angle set to 0. Do this when the cab points straight ahead.',3000);m.upd(true)});
    var spT=txt({x:292,y:24,'text-anchor':'end','font-size':14,fill:'#8a93a0'},''),stT=txt({x:cx,y:316,'text-anchor':'middle','font-size':17,'font-weight':900,fill:'#e8e8ea'},'');
    var key='',m={};
    m.upd=function(force){
      var c=swCfg(it),k0=[c.lo,c.hi,c.sz,c.inf,PAL.r].join();
      if(k0!==key||force){key=k0;while(ringG.firstChild) ringG.removeChild(ringG.firstChild);segs=[];
        var a0=c.inf?-180:c.lo,a1=c.inf?172.5:c.hi,n=Math.max(2,Math.round((a1-a0)/7.5)+1);
        for(var i=0;i<n;i++){var a=a0+i*(a1-a0)/(n-1),r=a*Math.PI/180,lim=!c.inf&&(a>c.hi-8||a<c.lo+8);
          var gp={x1:cx+Math.sin(r)*122,y1:cy-Math.cos(r)*122,x2:cx+Math.sin(r)*138,y2:cy-Math.cos(r)*138,'stroke-linecap':'round'};
          var gw=lim?sv('line',Object.assign({'stroke-width':11,stroke:PAL.r,opacity:0,filter:'url(#'+id+'g)'},gp),ringG):null;
          segs.push({a:a,lim:lim,g:gw,e:sv('line',Object.assign({'stroke-width':6},gp),ringG)})}
        segs.forEach(function(s0){s0.e.setAttribute('stroke',s0.lim?PAL.r:OFF);s0.e.setAttribute('opacity',s0.lim?.55:1)});m._la=null}
      var a=it.a||0,st=c.inf?'':(a>=c.hi||a<=c.lo)?'lim':(Math.abs(it._sp||0)>.5&&c.sz>0&&(c.hi-a<c.sz||a-c.lo<c.sz))?'slow':'',ak=Math.round(a)+st+(it._st||'');
      upG.setAttribute('transform','rotate('+a.toFixed(1)+' '+cx+' '+cy+')');
      if(ak!==m._la){m._la=ak;
        segs.forEach(function(s0){var lit=c.inf?Math.abs(((s0.a-a+540)%360)-180)<6:(a>=0?(s0.a>=0&&s0.a<=a+.01):(s0.a<=0&&s0.a>=a-.01)),col=OFF,op=1;
          var hot=st==='lim'&&((a>0)===(s0.a>0));if(s0.lim){col=PAL.r;op=hot?1:.55}
          if(lit&&!s0.lim){col=(c.sz>0&&(c.hi-s0.a<c.sz||s0.a-c.lo<c.sz)&&!c.inf)?PAL.o:'#ffd84a'}
          s0.e.setAttribute('stroke',col);s0.e.setAttribute('opacity',op);
          if(s0.g) s0.g.setAttribute('opacity',s0.lim&&hot?.7:0)});
        var t=(a>0?'+':a<0?'−':'')+Math.abs(Math.round(a))+'°';if(hd&&hd.textContent!==t) hd.textContent=t;
        stT.textContent=st==='lim'?tr2('Limit · turn back only'):st==='slow'?tr2('Slowing near the limit'):(C.ch[it.c]?tagOf(it.c)+' · '+C.ch[it.c].name:'');
        stT.setAttribute('fill',st==='lim'?PAL.r:st==='slow'?PAL.o:'#e8e8ea');
        box.setAttribute('aria-label','Swing angle '+t);
      }
      var sp=Math.round(Math.abs(it._sp||0)),spx=sp?(it._sp>0?'↻ ':'↺ ')+sp+'°/s':'';if(spT.textContent!==spx) spT.textContent=spx;
    };
    m.upd(true);return m;
  }
  function tr2(s){return s}
  // ---- Timeline editor: one lane per channel, drag points, pick the shape of each change ----
  var TLE=null;
  function tlEdit(it){
    var tl=tlOf(it);if(!tl){toast('This timeline is missing.');return}
    if(TLE) tlClose();
    var snap=JSON.stringify(tl);
    var ov=document.createElement('div');ov.id='tlEd';ov.className='tled';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="tle-top"><button class="btn v2-ib" type="button" data-a="x" aria-label="Close">'+icoSvg('x')+'</button><input class="txt tle-nm" maxlength="20" aria-label="Timeline name"><button class="btn pri tle-play" type="button" data-a="play"></button></div>'+
      '<div class="tle-row"><label>Length<select data-f="dur"></select></label><label>Repeat<select data-f="rp"></select></label></div>'+
      '<div class="tle-body"><div class="tle-main"><div class="tle-svgw"><svg class="tle-svg"></svg></div>'+
      '<p class="note tle-hint">Drag a point. Tap an empty spot in a lane to add a point. Tap a point to change it exactly.</p></div>'+
      '<div class="tle-side"><div class="tle-pt" hidden></div>'+
      '<div class="tle-row tle-add"><select data-f="ch" aria-label="Channel for the new lane"></select><button class="btn" type="button" data-a="lane">+ Lane</button></div>'+
      '<div class="tle-row tle-end"><button class="btn" type="button" data-a="undo">Undo changes</button><button class="btn pri" type="button" data-a="done">Done</button></div></div></div>';
    document.body.appendChild(ov);
    var svg=ov.querySelector('svg:not(.ico)'),W=360,RH=22,LH=78,sel=null,COL=['#ffd84a',PAL.b,PAL.g,'#B57EDC','#EF9F27','#e8e8ea'];
    TLE={ov:ov,it:it,tl:tl,raf:0};
    var nmI=ov.querySelector('.tle-nm');nmI.value=tl.name;nmI.addEventListener('input',function(){tl.name=nmI.value.slice(0,20)||'Timeline'});
    var dS=ov.querySelector('[data-f=dur]');[2,3,4,5,6,8,10,15,20,30,45,60].forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent=v+' s';dS.appendChild(o)});
    if(!dS.querySelector('option[value="'+tl.dur+'"]')){var o0=document.createElement('option');o0.value=tl.dur;o0.textContent=tl.dur+' s';dS.appendChild(o0)}dS.value=String(tl.dur);
    dS.addEventListener('change',function(){var nd=+dS.value,f=nd/tl.dur;tl.lanes.forEach(function(l){l.pts.forEach(function(q){q[0]=Math.round(q[0]*f*10)/10})});tl.dur=nd;draw()});
    var rS=ov.querySelector('[data-f=rp]');[[1,'Once'],[2,'×2'],[3,'×3'],[5,'×5'],[0,'Loop']].forEach(function(v){var o=document.createElement('option');o.value=v[0];o.textContent=v[1];rS.appendChild(o)});rS.value=String(tl.rp);
    rS.addEventListener('change',function(){tl.rp=+rS.value});
    var chS=ov.querySelector('[data-f=ch]');
    function fillCh(){chS.innerHTML='';activeIdx().filter(function(c){return !tl.lanes.some(function(l){return l.c===c})}).forEach(function(c){var o=document.createElement('option');o.value=c;o.textContent=tagOf(c)+' · '+C.ch[c].name;chS.appendChild(o)});
      ov.querySelector('.tle-add').hidden=!chS.options.length||tl.lanes.length>=MAX_TLLANES}
    function X(t){return 34+t/tl.dur*(W-46)}
    function T(x){return Math.max(0,Math.min(tl.dur,(x-34)/(W-46)*tl.dur))}
    function pt(e){var p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;var m=svg.getScreenCTM();return m?p.matrixTransform(m.inverse()):{x:0,y:0}}
    var head=null;
    function draw(){
      // draw 1:1 in screen pixels and fit all lanes on the screen, so nothing needs scrolling
      W=Math.max(240,svg.clientWidth||360);
      var top0=svg.getBoundingClientRect().top+(window.scrollY||0)-ov.getBoundingClientRect().top+ov.scrollTop, land=window.innerWidth>window.innerHeight;
      var avail=window.innerHeight-top0-(land?34:150), nl=Math.max(1,tl.lanes.length);
      LH=Math.round(Math.max(46,Math.min(84,(avail-RH-6)/nl)));
      var H=RH+tl.lanes.length*LH+6;svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.style.height=H+'px';
      while(svg.firstChild) svg.removeChild(svg.firstChild);
      var step=tl.dur<=6?1:tl.dur<=15?2:tl.dur<=30?5:10;
      for(var s0=0;s0<=tl.dur+1e-6;s0+=step){sv('text',{x:X(s0),y:14,'text-anchor':'middle','font-size':10,fill:'#8a93a0'},svg).textContent=s0+'s';sv('line',{x1:X(s0),y1:RH,x2:X(s0),y2:H,stroke:'rgba(255,255,255,.05)'},svg)}
      tl.lanes.forEach(function(l,i){
        var y0=RH+i*LH,mid=y0+(LH-8)/2,a=(LH-8)/2-7,col=COL[i%COL.length];
        var bg=sv('rect',{x:2,y:y0,width:W-4,height:LH-8,rx:10,fill:'#0b0e12',stroke:'#262b33'},svg);
        sv('line',{x1:34,y1:mid,x2:W-12,y2:mid,stroke:'#262b33'},svg);
        sv('text',{x:8,y:y0+16,'font-size':12,'font-weight':900,fill:col},svg).textContent=tagOf(l.c);
        var del=sv('text',{x:8,y:y0+LH-16,'font-size':13,fill:'#8a93a0',style:'cursor:pointer'},svg);del.textContent='✕';
        del.addEventListener('click',function(){tl.lanes.splice(i,1);sel=null;fillCh();draw();ptPanel()});
        var d='';for(var q=0;q<=120;q++){var tt=q/120*tl.dur;d+=(q?'L':'M')+X(tt).toFixed(1)+' '+(mid-tlVal(l.pts,tt)/100*a).toFixed(1)}
        sv('path',{d:d,fill:'none',stroke:col,'stroke-width':2.6,'stroke-linejoin':'round','pointer-events':'none'},svg);
        // add a point only on a clear tap (no slide, short press), so a touch that was meant to scroll adds nothing
        var tap0=null;
        bg.addEventListener('pointerdown',function(e){tap0={x:e.clientX,y:e.clientY,t:Date.now()}});
        bg.addEventListener('pointermove',function(e){if(tap0&&Math.hypot(e.clientX-tap0.x,e.clientY-tap0.y)>8) tap0=null});
        bg.addEventListener('pointerup',function(e){
          var ok=tap0&&Date.now()-tap0.t<450&&Math.hypot(e.clientX-tap0.x,e.clientY-tap0.y)<=8;tap0=null;if(!ok) return;
          if(sel){sel=null;draw();ptPanel();return}
          if(l.pts.length>=MAX_TLPTS){toast('Up to 16 points in a lane.');return}
          var q=pt(e),t=Math.round(T(q.x)*10)/10,v=Math.round(Math.max(-100,Math.min(100,(mid-q.y)/a*100))/5)*5;
          if(t<=0||t>=tl.dur) return;if(l.pts.some(function(z){return Math.abs(z[0]-t)<.1})) return;
          l.pts.push([t,v,0]);l.pts.sort(function(a1,b1){return a1[0]-b1[0]});sel={l:l,p:l.pts.filter(function(z){return z[0]===t})[0]};feedback('tick');draw();ptPanel()});
        l.pts.forEach(function(p,k){
          var on=sel&&sel.p===p,c=sv('circle',{cx:X(p[0]),cy:mid-p[1]/100*a,r:on?9:7,fill:on?'#fff':col,stroke:'#0b0e12','stroke-width':2.5,style:'cursor:grab'},svg);
          c.setAttribute('role','button');c.setAttribute('aria-label',tagOf(l.c)+' '+p[0]+' s '+p[1]);
          var hit=sv('circle',{cx:X(p[0]),cy:mid-p[1]/100*a,r:18,fill:'transparent',style:'cursor:grab'},svg);
          hit.addEventListener('pointerdown',function(e){e.stopPropagation();try{hit.setPointerCapture(e.pointerId)}catch(_){}
            var mv=false,sx=e.clientX,sy=e.clientY;sel={l:l,p:p};ptPanel();
            hit.onpointermove=function(ev){if(!mv&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<5) return;mv=true;var q=pt(ev);
              if(k>0&&k<l.pts.length-1){var lo=l.pts[k-1][0]+.1,hi=l.pts[k+1][0]-.1;p[0]=Math.round(Math.max(lo,Math.min(hi,T(q.x)))*10)/10}
              var nv=Math.round(Math.max(-100,Math.min(100,(mid-q.y)/a*100))/5)*5;if(nv!==p[1]){p[1]=nv;if(nv%25===0) feedback('tick')}
              c.setAttribute('cx',X(p[0]));c.setAttribute('cy',mid-p[1]/100*a);hit.setAttribute('cx',X(p[0]));hit.setAttribute('cy',mid-p[1]/100*a);ptPanel()};
            hit.onpointerup=hit.onpointercancel=function(){hit.onpointermove=null;draw();ptPanel()}});
        });
      });
      head=sv('line',{x1:0,y1:RH-4,x2:0,y2:H,stroke:'#fff','stroke-width':2,opacity:0,'pointer-events':'none'},svg);
      var pl=ov.querySelector('.tle-play'),on=!!(S.play&&S.play.tl===tl.id);pl.textContent=on?'■ Stop':'▶ Play';
    }
    function ptPanel(){
      var box=ov.querySelector('.tle-pt');if(!sel||tl.lanes.indexOf(sel.l)<0||sel.l.pts.indexOf(sel.p)<0){box.hidden=true;return}
      var l=sel.l,p=sel.p,k=l.pts.indexOf(p),end=k===0||k===l.pts.length-1;box.hidden=false;
      if(box._p!==p){box._p=p;box.innerHTML='<div class="tle-ph"><b></b><button class="btn" type="button" data-a="del">Delete point</button></div>'+
        '<label class="tle-f"><span>Value</span><b class="v"></b><input type="range" min="-100" max="100" step="5" data-f="v"></label>'+
        '<label class="tle-f"><span>Time</span><b class="t"></b><input type="range" step="0.1" data-f="t"></label>'+
        '<div class="tle-f"><span>Change</span><div class="seg tle-sh"><button class="btn" type="button" data-s="0">Smooth</button><button class="btn" type="button" data-s="1">Straight</button><button class="btn" type="button" data-s="2">Jump</button></div></div>';
        var vI=box.querySelector('[data-f=v]'),tI=box.querySelector('[data-f=t]');
        vI.addEventListener('input',function(){p[1]=+vI.value;draw();ptPanel()});
        tI.addEventListener('input',function(){p[0]=+tI.value;draw();ptPanel()});
        [].forEach.call(box.querySelectorAll('[data-s]'),function(b){b.addEventListener('click',function(){p[2]=+b.dataset.s;feedback('tick');draw();ptPanel()})});
        box.querySelector('[data-a=del]').addEventListener('click',function(){var kk=l.pts.indexOf(p);if(kk>0&&kk<l.pts.length-1){l.pts.splice(kk,1);sel=null;draw();ptPanel()}});
      }
      box.querySelector('.tle-ph b').textContent=tagOf(l.c)+' · '+C.ch[l.c].name;
      box.querySelector('.v').textContent=(p[1]>0?'+':'')+p[1];box.querySelector('.t').textContent=p[0].toFixed(1)+' s';
      var vI2=box.querySelector('[data-f=v]'),tI2=box.querySelector('[data-f=t]');vI2.value=p[1];
      tI2.disabled=end;tI2.min=end?p[0]:l.pts[k-1][0]+.1;tI2.max=end?p[0]:l.pts[k+1][0]-.1;tI2.value=p[0];
      box.querySelector('[data-a=del]').disabled=end;
      [].forEach.call(box.querySelectorAll('[data-s]'),function(b){b.setAttribute('aria-pressed',String(+b.dataset.s===p[2]));b.disabled=k===0});
    }
    ov.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b) return;var a=b.dataset.a;
      if(a==='x'||a==='done'){tlClose();return}
      if(a==='undo'){var o=JSON.parse(snap);Object.keys(o).forEach(function(k){tl[k]=o[k]});sel=null;nmI.value=tl.name;dS.value=String(tl.dur);rS.value=String(tl.rp);fillCh();draw();ptPanel();toast('Changes undone.');return}
      if(a==='play'){if(S.play&&S.play.tl!==tl.id) stopPlay(true);runTl(tl);setTimeout(draw,30);return}
      if(a==='lane'){var c=+chS.value;if(!(c>=0)||tl.lanes.length>=MAX_TLLANES) return;tl.lanes.push({c:c,pts:[[0,0,0],[tl.dur,0,0]]});fillCh();draw();feedback('ok')}});
    function loop(){if(!TLE||TLE.ov!==ov) return;var f=tlProg(tl);if(head){head.setAttribute('opacity',f>=0?1:0);if(f>=0){var hx=X(f*tl.dur);head.setAttribute('x1',hx);head.setAttribute('x2',hx)}}
      var pl=ov.querySelector('.tle-play'),t0=f>=0?'■ Stop':'▶ Play';if(pl.textContent!==t0) pl.textContent=t0;TLE.raf=requestAnimationFrame(loop)}
    fillCh();draw();loop();
    window.addEventListener('resize',draw);TLE.rs=draw;
  }
  function tlClose(){
    if(!TLE) return;var t=TLE;TLE=null;cancelAnimationFrame(t.raf);window.removeEventListener('resize',t.rs);
    if(S.play&&S.play.tl===t.tl.id){stopPlay(true)}
    t.ov.remove();save();syncBoard();
  }
  function xwBuild(el,it,hd){
    var k=it.k,id='xw'+(++XWN),OFF='rgba(150,160,175,.17)';
    var box=document.createElement('div');box.className='mtr-box';
    var svg=sv('svg',{'class':'xwv','data-k':k,viewBox:'0 0 300 260','preserveAspectRatio':'xMidYMid meet'},box);
    el.appendChild(box);
    var df=sv('defs',{},svg);
    function grad(gid,type,at,stops){var g=sv(type,at,df);g.setAttribute('id',gid);stops.forEach(function(s){sv('stop',{offset:s[0],'stop-color':s[1]},g)});return 'url(#'+gid+')'}
    var KN=grad(id+'k','radialGradient',{cx:'38%',cy:'32%',r:'75%'},[['0','#fff6c4'],['.35','#ffd84a'],['.75','#d9a400'],['1','#8a6700']]);
    var RIM=grad(id+'r','linearGradient',{x1:0,y1:0,x2:0,y2:1},[['0','#d7dce3'],['.45','#5a6069'],['1','#aab1bb']]);
    var gl=sv('filter',{id:id+'g',x:'-60%',y:'-60%',width:'220%',height:'220%'},df);sv('feGaussianBlur',{stdDeviation:6},gl);
    function knob(r){var g=sv('g',{},svg);sv('circle',{r:r+8,fill:'#f5c518',opacity:.32,filter:'url(#'+id+'g)'},g);sv('circle',{r:r,fill:KN,stroke:'#a07c00','stroke-width':2},g);
      sv('circle',{r:r*.62,fill:'none',stroke:'rgba(120,85,0,.55)','stroke-width':2.5},g);sv('circle',{r:r*.22,fill:'#fff4b0',opacity:.9},g);return g}
    function col(p){p=Math.abs(p);return p<60?PAL.g:p<85?PAL.o:PAL.r}
    function pt(e){var p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;var m=svg.getScreenCTM();return m?p.matrixTransform(m.inverse()):{x:0,y:0}}
    function txt(at,s){var t=sv('text',at,svg);t.textContent=s;return t}
    var z=function(){return (C.zone||100)/100||1};
    var m={upd:function(){}};
    if(k==='xy'){
      // ---- XY pad: X = first channel, Y = second channel ----
      var X0=58,Y0=12,W=200,H=200,cx=X0+W/2,cy=Y0+H/2,R=20,MV=W/2-R-6;
      sv('rect',{x:X0-6,y:Y0-6,width:W+12,height:H+12,rx:22,fill:RIM},svg);
      sv('rect',{x:X0-2,y:Y0-2,width:W+4,height:H+4,rx:19,fill:'#050607'},svg);
      sv('rect',{x:X0,y:Y0,width:W,height:H,rx:17,fill:'#08090b'},svg);
      if(!it.ng){var gg=sv('g',{stroke:'rgba(255,255,255,.06)','stroke-width':1},svg);
        for(var i=1;i<8;i++){if(i===4) continue;sv('line',{x1:X0+W*i/8,y1:Y0+8,x2:X0+W*i/8,y2:Y0+H-8},gg);sv('line',{x1:X0+8,y1:Y0+H*i/8,x2:X0+W-8,y2:Y0+H*i/8},gg)}}
      sv('line',{x1:cx,y1:Y0+8,x2:cx,y2:Y0+H-8,stroke:'rgba(255,255,255,.16)'},svg);sv('line',{x1:X0+8,y1:cy,x2:X0+W-8,y2:cy,stroke:'rgba(255,255,255,.16)'},svg);
      sv('rect',{x:cx-R,y:cy-R,width:2*R,height:2*R,rx:10,fill:'none',stroke:'rgba(245,197,24,.35)','stroke-dasharray':'3 4'},svg);
      var agl=sv('filter',{id:id+'a',x:'-250%',y:'-250%',width:'600%',height:'600%'},df);sv('feGaussianBlur',{stdDeviation:5},agl);
      var ARW=['M'+(cx-6)+' '+(Y0+16)+'l6 -8 6 8z','M'+(cx-6)+' '+(Y0+H-16)+'l6 8 6 -8z','M'+(X0+16)+' '+(cy-6)+'l-8 6 8 6z','M'+(X0+W-16)+' '+(cy-6)+'l8 6 -8 6z'].map(function(d){
        var g=sv('g',{},svg),hl=sv('path',{d:d,fill:'#ffd84a',stroke:'#ffc400','stroke-width':7,'stroke-linejoin':'round',opacity:0,filter:'url(#'+id+'a)'},g);sv('path',{d:d,fill:'#d9a400',opacity:.85},g);var lit=sv('path',{d:d,fill:'#ffe27a',opacity:0},g);return {hl:hl,lit:lit,v:-1}});
      // up, down, left, right: lit in the direction the pad is pushed
      function arrows(x,y){[y,-y,-x,x].forEach(function(v,j){var a=ARW[j],o=Math.max(0,Math.min(1,(v-3)/60));o=Math.round(o*20)/20;if(a.v===o) return;a.v=o;a.hl.setAttribute('opacity',o);a.lit.setAttribute('opacity',o)})}
      var gx=sv('line',{y1:Y0+6,y2:Y0+H-6,stroke:'rgba(245,197,24,.45)','stroke-dasharray':'4 4'},svg),gy=sv('line',{x1:X0+6,x2:X0+W-6,stroke:'rgba(245,197,24,.45)','stroke-dasharray':'4 4'},svg);
      var LX=[],LY=[],N=20;
      if(!it.nr){for(i=0;i<N;i++){LX.push(sv('rect',{x:X0+4+i*(W-8)/N+1,y:Y0+H+12,width:(W-8)/N-2,height:9,rx:2,fill:OFF},svg));LY.push(sv('rect',{x:X0-26,y:Y0+4+i*(H-8)/N+1,width:9,height:(H-8)/N-2,rx:2,fill:OFF},svg))}
        txt({x:X0+W+12,y:Y0+H+20,'font-size':12,'font-weight':800,fill:'#cfd4db'},tagOf(it.c));txt({x:X0-26,y:Y0-2,'font-size':12,'font-weight':800,fill:'#cfd4db'},tagOf(it.d))}
      var kn=knob(R),dx=0,dy=0,pid=null;
      function rail(L,val,horiz){var n=L.length,h=n/2,q=Math.round(Math.abs(val)/100*h);L.forEach(function(r,j){var ix=horiz?j:n-1-j,on=val>=0?(ix>=h&&ix<h+q):(ix<h&&ix>=h-q),p=Math.abs(ix<h?h-ix:ix-h+1)/h*100,f=on?(val<0?PAL.b:col(p)):(ix===h||ix===h-1?'rgba(200,208,220,.3)':OFF);if(r.__f!==f){r.__f=f;r.setAttribute('fill',f)}})}
      function place(x,y){var px=cx+x/100*MV,py=cy-y/100*MV;kn.setAttribute('transform','translate('+px.toFixed(1)+' '+py.toFixed(1)+')');gx.setAttribute('x1',px);gx.setAttribute('x2',px);gy.setAttribute('y1',py);gy.setAttribute('y2',py);gx.style.opacity=gy.style.opacity=(Math.abs(x)>1||Math.abs(y)>1)?1:0}
      function from(e){var p=pt(e);var x=Math.max(-100,Math.min(100,(p.x-cx)/MV*100)),y=Math.max(-100,Math.min(100,-(p.y-cy)/MV*100));var jx=it.jc&&it.jc.ax;if(jx==='x') y=0;if(jx==='y') x=0;return [x,y]}
      function send(x,y){noteInput();delete RAMP[it.c];delete RAMP[it.d];var sh=jshape(x/100,y/100,it.jc),a=sh[0],b=sh[1];if(it.m==='tank'){a=clamp(sh[1]+sh[0],-1,1);b=clamp(sh[1]-sh[0],-1,1)}setT(it.c,a*100*z(),false);setT(it.d,b*100*z(),false)}
      svg.style.touchAction='none';
      svg.addEventListener('pointerdown',function(e){if(bdEditing||S.estop||S.play) return;e.preventDefault();pid=e.pointerId;try{svg.setPointerCapture(pid)}catch(_){}var v=from(e);dx=v[0];dy=v[1];place(dx,dy);send(dx,dy)});
      svg.addEventListener('pointermove',function(e){if(e.pointerId!==pid) return;var v=from(e);dx=v[0];dy=v[1];place(dx,dy);send(dx,dy)});
      ['pointerup','pointercancel'].forEach(function(ev){svg.addEventListener(ev,function(e){if(e.pointerId!==pid) return;pid=null;if(!it.hd) send(0,0)})});
      var sx=0,sy=0;
      // gamepad stick drives the pad like a finger (not while a finger is on it)
      if(typeof BD_GP!=='undefined') BD_GP.push({el:svg,dr:it.m==='tank'?{a:it.c,b:it.d,mx:true}:{a:it.d,b:it.c,mx:false},busy:function(){return pid!==null||bdEditing||S.estop||S.play},go:function(x,y){var jx=it.jc&&it.jc.ax;if(jx==='x') y=0;if(jx==='y') x=0;send(x*100,y*100)}});
      m.upd=function(){var tx=(rt.t[it.c]||0)/z(),ty=(rt.t[it.d]||0)/z();if(it.m==='tank'){var ta=tx,tb=ty;ty=(ta+tb)/2;tx=(ta-tb)/2}if(pid===null){sx+=(tx-sx)*.55;sy+=(ty-sy)*.55;if(Math.abs(sx-tx)<.5) sx=tx;if(Math.abs(sy-ty)<.5) sy=ty;place(sx,sy)}else{sx=dx;sy=dy}
        if(LX.length){rail(LX,rt.t[it.c]||0,true);rail(LY,rt.t[it.d]||0,false)}
        arrows(sx,sy);
        if(hd){var s=fmt(rt.t[it.c]||0)+' · '+fmt(rt.t[it.d]||0);if(hd.textContent!==s) hd.textContent=s}};
    }else if(k==='xf'){
      // ---- Crossfader (mixer desk): master fader = throttle (starts at 0 each time), two VU columns, presets, reverse per side ----
      svg.setAttribute('viewBox','0 0 320 300');
      var mx=28,my0=40,my1=210;
      sv('rect',{x:mx-9,y:my0-12,width:18,height:my1-my0+24,rx:9,fill:'#020203',stroke:'#5a6069','stroke-width':2},svg);
      for(var mi=0;mi<=10;mi++) sv('line',{x1:mx+14,x2:mx+(mi%5?19:23),y1:my1-(my1-my0)*mi/10,y2:my1-(my1-my0)*mi/10,stroke:'#4a5059','stroke-width':1.5},svg);
      txt({x:mx,y:my1+30,'text-anchor':'middle','font-size':10,'font-weight':800,fill:'#8a93a0','letter-spacing':1},'POWER');
      if(typeof it._m!=='number') it._m=0;
      var mtx=txt({x:mx,y:my0-20,'text-anchor':'middle','font-size':13,'font-weight':900,fill:'#f5c518'},'');
      var mcap=sv('g',{},svg);sv('rect',{x:-15,y:-9,width:30,height:18,rx:4,fill:'#d7dce3',stroke:'#5a6069','stroke-width':1.5},mcap);sv('line',{x1:-11,x2:11,y1:0,y2:0,stroke:PAL.r,'stroke-width':2.5},mcap);
      function vu(x){var a=[];sv('rect',{x:x-5,y:35,width:40,height:160,rx:10,fill:'#050607',stroke:'#2b3038'},svg);for(var q=0;q<12;q++) a.push(sv('rect',{x:x,y:40+150-(q+1)*12.5+1.5,width:30,height:9.5,rx:2.5,fill:OFF},svg));return a}
      var VC=vu(70),VD=vu(250);
      txt({x:85,y:28,'text-anchor':'middle','font-size':13,'font-weight':900,fill:'#eceef2'},tagOf(it.c));txt({x:265,y:28,'text-anchor':'middle','font-size':13,'font-weight':900,fill:'#eceef2'},tagOf(it.d));
      // small buttons: [x,y,w,h,label,action]
      var BT=[];
      function sbtn(x,y,w,h,lab,fs,act){var g=sv('g',{style:'cursor:pointer'},svg),r=sv('rect',{x:x,y:y,width:w,height:h,rx:Math.min(8,h/2),fill:'#22262c',stroke:'#3a3f47','stroke-width':1.5},g),t=txt({x:x+w/2,y:y+h/2+fs*.36,'text-anchor':'middle','font-size':fs,'font-weight':800,fill:'#cfd4db'},lab);g.appendChild(t);
        var b={x:x,y:y,w:w,h:h,act:act,set:function(on,l){if(b.on===on&&(l===undefined||b.l===l)) return;b.on=on;if(l!==undefined) b.l=l;r.setAttribute('fill',on?'#f5c518':'#22262c');r.setAttribute('stroke',on?'#f5c518':'#3a3f47');t.setAttribute('fill',on?'#1a1300':'#cfd4db');if(l!==undefined) t.textContent=l}};BT.push(b);return b}
      var bRC=sbtn(63,202,44,22,'⇄',13,function(){it.rc=it.rc?0:1;if(!it.rc) delete it.rc;save();apply()}),bRD=sbtn(243,202,44,22,'⇄',13,function(){it.rd=it.rd?0:1;if(!it.rd) delete it.rd;save();apply()});
      var bP=[['C',-1],['50',0],['D',1]].map(function(q,j){return sbtn(127+j*33,150,30,24,q[0],11,function(){bal=q[1];apply()})});
      var bCv=sbtn(130,182,90,20,'',9.5,function(){it.md=it.md?0:1;if(!it.md) delete it.md;save();apply()});
      txt({x:175,y:64,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#8a93a0','letter-spacing':2},'BALANCE');
      var big=txt({x:175,y:112,'text-anchor':'middle','font-size':30,'font-weight':900,fill:'#eceef2'},'50 : 50');
      var tx0=90,tx1=260,ty=262;
      sv('rect',{x:tx0-22,y:ty-16,width:tx1-tx0+44,height:32,rx:16,fill:'#020203',stroke:'#5a6069','stroke-width':2.5},svg);
      for(var t=0;t<=8;t++){var xx=tx0+(tx1-tx0)*t/8;sv('line',{x1:xx,x2:xx,y1:ty-22,y2:ty-(t%4?26:30),stroke:t===4?'#f5c518':'#4a5059','stroke-width':t===4?2.5:1.5},svg)}
      var fill=sv('rect',{y:ty-4,height:8,rx:4,fill:PAL.g,opacity:0},svg);
      var kn2=knob(17),bal=it._b||0,det=true,lastTap=0,drag=null;
      function outs(){var tot=(it.p||100)*it._m/100,c,d;if(it.md){c=tot*(1-bal)/2;d=tot*(1+bal)/2}else{c=tot*Math.min(1,1-bal);d=tot*Math.min(1,1+bal)}return [Math.round(c)*(it.rc?-1:1),Math.round(d)*(it.rd?-1:1)]}
      // every change sends both channels at once; with the fader at 0 nothing runs
      function apply(){it._b=bal;var o=outs();noteInput();delete RAMP[it.c];delete RAMP[it.d];setT(it.c,o[0],false);setT(it.d,o[1],false)}
      svg.style.touchAction='none';
      svg.addEventListener('pointerdown',function(e){if(bdEditing||S.estop||S.play) return;var p=pt(e);
        for(var q=0;q<BT.length;q++){var b=BT[q];if(p.x>=b.x-3&&p.x<=b.x+b.w+3&&p.y>=b.y-3&&p.y<=b.y+b.h+3){e.preventDefault();b.act();dialBuzz();return}}
        if(p.x<mx+24&&p.y>my0-20&&p.y<my1+20){e.preventDefault();drag={k:'m',id:e.pointerId};try{svg.setPointerCapture(e.pointerId)}catch(_){}mv(p);return}
        if(p.y>ty-34&&p.x>tx0-30&&p.x<tx1+30){e.preventDefault();var n=performance.now();if(n-lastTap<320){bal=0;lastTap=0;dialBuzz();apply();return}lastTap=n;drag={k:'b',id:e.pointerId};try{svg.setPointerCapture(e.pointerId)}catch(_){}mv(p)}});
      function mv(p){if(drag.k==='m'){var np=Math.round(Math.max(0,Math.min(100,(my1-p.y)/(my1-my0)*100))/5)*5;if(np!==it._m){if(np===0||it._m===0) dialBuzz();it._m=np;apply()}}
        else{var nb=Math.max(-1,Math.min(1,(p.x-(tx0+tx1)/2)/((tx1-tx0)/2)));if(Math.abs(nb)<.06){if(!det){det=true;dialBuzz()}nb=0}else det=false;bal=nb;apply()}}
      svg.addEventListener('pointermove',function(e){if(drag&&e.pointerId===drag.id) mv(pt(e))});
      ['pointerup','pointercancel'].forEach(function(ev){svg.addEventListener(ev,function(e){if(drag&&e.pointerId===drag.id) drag=null})});
      function paint(L,live,ghost){var l=Math.round(Math.abs(live)/100*12),g=Math.round(Math.abs(ghost)/100*12);L.forEach(function(r,j){var f=j<l?(live<0?PAL.b:col((j+.5)/12*100)):(j<g?(ghost<0?'rgba(55,138,221,.24)':'rgba(245,197,24,.2)'):OFF);if(r.__f!==f){r.__f=f;r.setAttribute('fill',f)}})}
      m.upd=function(){if(S.estop&&it._m) it._m=0;var o=outs(),on=it._m>0;
        // the columns show only what this crossfader sends
        paint(VC,o[0],0);paint(VD,o[1],0);
        var mv0=it._m;if(mtx.textContent!==String(mv0)) mtx.textContent=String(mv0);mcap.setAttribute('transform','translate('+mx+' '+(my1-mv0/100*(my1-my0)).toFixed(1)+')');
        var pl=Math.round(50-bal*50),s=pl+' : '+(100-pl);if(big.textContent!==s) big.textContent=s;
        bP.forEach(function(b,j){b.set(Math.abs(bal-[-1,0,1][j])<.02)});bRC.set(!!it.rc);bRD.set(!!it.rd);bCv.set(false,it.md?'Cross':'Full in centre');
        var kx=(tx0+tx1)/2+bal*(tx1-tx0)/2,mid=(tx0+tx1)/2;kn2.setAttribute('transform','translate('+kx.toFixed(1)+' '+ty+')');
        if(Math.abs(bal)<.01) fill.setAttribute('opacity',0);else{fill.setAttribute('x',Math.min(kx,mid));fill.setAttribute('width',Math.abs(kx-mid));fill.setAttribute('opacity',on?.9:.3)}
        if(hd){var h2=on?fmt(o[0])+' · '+fmt(o[1]):'OFF';if(m.lh!==h2){m.lh=h2;hd.textContent=h2}}};
    }else if(k==='ax'){
      // ---- Motor axle: the round front of the Motor XL; only the orange axle turns, with the power the hub
      // gets on the channel. Fast turns leave fading copies of the cross. LED display under it fills left to right going forward, right to left in reverse.
      var acx=150,acy=106,SU=45,KB='#0b0b0b',asegs=[];
      var DK=grad(id+'d','radialGradient',{cx:'35%',cy:'30%',r:'90%'},[['0','#8b9098'],['.45','#55595f'],['1','#2c2f33']]);
      var DK2=grad(id+'p','linearGradient',{x1:0,y1:0,x2:1,y2:1},[['0','#6e737a'],['1','#34373c']]);
      var HR=grad(id+'h','linearGradient',{x1:0,y1:0,x2:1,y2:1},[['0','#2a2d31'],['.45','#e9ecef'],['.6','#9aa0a7'],['1','#2a2d31']]);
      var sh=sv('filter',{id:id+'s',x:'-20%',y:'-20%',width:'140%',height:'150%'},df);sv('feDropShadow',{dx:0,dy:5,stdDeviation:5,'flood-color':'#000','flood-opacity':.6},sh);
      var dg=sv('g',{filter:'url(#'+id+'s)'},svg);
      sv('circle',{cx:acx,cy:acy,r:2.2*SU,fill:DK,stroke:KB,'stroke-width':3},dg);
      sv('circle',{cx:acx,cy:acy,r:1.85*SU,fill:'none',stroke:KB,'stroke-width':2},dg);
      var pr=.62*SU,PLn=SU;
      sv('path',{d:'M'+(acx-pr)+' '+(acy-PLn)+'A'+pr+' '+pr+' 0 0 1 '+(acx+pr)+' '+(acy-PLn)+'V'+(acy-pr)+'H'+(acx+PLn)+'A'+pr+' '+pr+' 0 0 1 '+(acx+PLn)+' '+(acy+pr)+'H'+(acx+pr)+'V'+(acy+PLn)+'A'+pr+' '+pr+' 0 0 1 '+(acx-pr)+' '+(acy+PLn)+'V'+(acy+pr)+'H'+(acx-PLn)+'A'+pr+' '+pr+' 0 0 1 '+(acx-PLn)+' '+(acy-pr)+'H'+(acx-pr)+'Z',fill:DK2,stroke:KB,'stroke-width':2.4},dg);
      [[0,-1],[1,0],[0,1],[-1,0]].forEach(function(q){var hx=acx+q[0]*PLn,hy=acy+q[1]*PLn,hr=.39*SU;
        sv('circle',{cx:hx,cy:hy,r:hr+3,fill:'#3a3d42',stroke:KB,'stroke-width':2.4},dg);sv('circle',{cx:hx,cy:hy,r:hr,fill:HR,stroke:KB,'stroke-width':2},dg);sv('circle',{cx:hx,cy:hy,r:hr*.72,fill:'#16181b',stroke:KB,'stroke-width':1.6},dg)});
      var ar=.42*SU,aa=.11*SU,ab=.3*SU;
      sv('circle',{cx:acx,cy:acy,r:ar,fill:'#95571E',stroke:KB,'stroke-width':3},svg);
      sv('circle',{cx:acx,cy:acy,r:ar-4,fill:'none',stroke:'#c07a35','stroke-width':1.4,opacity:.7},svg);
      var CRS='M'+(acx-aa)+' '+(acy-ab)+'h'+(2*aa)+'v'+(ab-aa)+'h'+(ab-aa)+'v'+(2*aa)+'h-'+(ab-aa)+'v'+(ab-aa)+'h-'+(2*aa)+'v-'+(ab-aa)+'h-'+(ab-aa)+'v-'+(2*aa)+'h'+(ab-aa)+'z';
      var acp=[];for(var ci2=4;ci2>=0;ci2--){acp.unshift(sv('path',{d:CRS,fill:'#1b1208',stroke:KB,'stroke-width':1.5,opacity:ci2?0:1},svg))}
      // full-width LED display: forward fills from the left, reverse fills from the right
      var by=226,bh=22,NS=20,bx0=22,bw=(300-2*bx0)/NS,bgp=2.6;
      sv('rect',{x:bx0-10,y:by-6,width:NS*bw+20-bgp,height:bh+12,rx:(bh+12)/2,fill:'#0b0d11',stroke:'#2c333f'},svg);
      for(var q=0;q<NS;q++) asegs.push(sv('rect',{x:(bx0+q*bw).toFixed(1),y:by,width:(bw-bgp).toFixed(1),height:bh,rx:3,fill:OFF},svg));
      svg.style.pointerEvents='none';
      var aang=0,aspd=0,alast=0,alit=null,araf=0;
      function aframe(tm){araf=0;if(!svg.isConnected) return;var dt=alast?Math.min(.05,(tm-alast)/1000):0;alast=tm;var val=S.connected?(rt.o[it.c]||0):(rt.t[it.c]||0);
        aspd+=(val-aspd)*Math.min(1,dt*2.2);if(Math.abs(aspd)<.2&&val===0) aspd=0;aang=(aang+aspd*dt*10)%360;
        var kk=Math.min(1,Math.abs(aspd)/100),dir=aspd<0?-1:1,nc=Math.min(4,Math.floor(Math.abs(aspd)/20));
        acp.forEach(function(pth,j){pth.setAttribute('transform','rotate('+(aang-j*kk*7*dir).toFixed(1)+' '+acx+' '+acy+')');pth.setAttribute('opacity',j===0?'1':(j<=nc?(.3-j*.05).toFixed(2):'0'))});
        var ln=Math.round(Math.abs(val)/100*asegs.length)*(val<0?-1:1);
        if(ln!==alit){alit=ln;var NN=asegs.length;asegs.forEach(function(r,j){var ix=ln<0?NN-1-j:j,on=ix<Math.abs(ln);r.setAttribute('fill',on?col((ix+1)/NN*100):OFF)})}
        if(hd){var s4=fmt(Math.round(val));if(hd.textContent!==s4) hd.textContent=s4}
        if(aspd!==0||val!==0) araf=requestAnimationFrame(aframe);else alast=0}
      m.upd=function(){if(!araf) araf=requestAnimationFrame(aframe)};
      m.upd();
    }else{
      // ---- Rotor: blades spin with the power the hub gets on the channel. Fast blades stay sharp with fading
      // copies behind them (no blur). Styles: 1 boat propeller (silver, ripples), otherwise jet turbine (16 blades).
      var rcx=150,rcy=124,RR=104,SEG=36,segs=[],sty=it.bs===1?1:2;
      var SIL=grad(id+'b','linearGradient',{x1:0,y1:0,x2:1,y2:sty===1?1:0},[['0','#6b727c'],['.45','#f2f4f7'],['.6','#c3c9d1'],['1','#5d636c']]);
      var HB=grad(id+'h','radialGradient',{cx:'35%',cy:'30%',r:'80%'},[['0','#ffffff'],['.4','#b9bfc8'],['1','#3d424a']]);
      for(var s2=0;s2<SEG;s2++){var a0=(s2/SEG)*Math.PI*2-Math.PI/2+.03,a1=((s2+1)/SEG)*Math.PI*2-Math.PI/2-.03,r1=RR+2,r2=RR+11;
        segs.push(sv('path',{d:'M'+(rcx+r1*Math.cos(a0)).toFixed(1)+' '+(rcy+r1*Math.sin(a0)).toFixed(1)+'A'+r1+' '+r1+' 0 0 1 '+(rcx+r1*Math.cos(a1)).toFixed(1)+' '+(rcy+r1*Math.sin(a1)).toFixed(1)+'L'+(rcx+r2*Math.cos(a1)).toFixed(1)+' '+(rcy+r2*Math.sin(a1)).toFixed(1)+'A'+r2+' '+r2+' 0 0 0 '+(rcx+r2*Math.cos(a0)).toFixed(1)+' '+(rcy+r2*Math.sin(a0)).toFixed(1)+'Z',fill:OFF},svg))}
      sv('circle',{cx:rcx,cy:rcy,r:RR-2,fill:RIM},svg);
      if(sty===1) sv('circle',{cx:rcx,cy:rcy,r:RR-6,fill:grad(id+'w','radialGradient',{},[['0','#0d2a3a'],['1','#050607']])},svg); else sv('circle',{cx:rcx,cy:rcy,r:RR-6,fill:'#050607'},svg);
      var rip=[],stk=null;
      if(sty===1){for(var q3=0;q3<4;q3++) rip.push(sv('circle',{cx:rcx,cy:rcy,r:30,fill:'none',stroke:'#5fb6e8','stroke-width':1.5,opacity:0},svg))}
      else if(sty===0){stk=sv('g',{opacity:0},svg);for(var q2=0;q2<24;q2++){var aa=q2/24*Math.PI*2;sv('line',{x1:rcx+30*Math.cos(aa),y1:rcy+30*Math.sin(aa),x2:rcx+(RR-16)*Math.cos(aa+.25),y2:rcy+(RR-16)*Math.sin(aa+.25),stroke:'rgba(220,225,232,.14)','stroke-width':2},stk)}}
      else sv('circle',{cx:rcx,cy:rcy,r:RR-10,fill:'none',stroke:'#1b1f25','stroke-width':3},svg);
      var n=sty===2?16:(it.n||3),Lb=RR-18,NT=sty===2?2:3,copies=[];
      function blades(g){
        for(var b=0;b<n;b++){var g2=sv('g',{transform:'rotate('+(b*360/n)+' '+rcx+' '+rcy+')'},g);
          if(sty===2) sv('path',{d:'M'+rcx+' '+(rcy-26)+'Q'+(rcx+14)+' '+(rcy-60)+' '+(rcx+8)+' '+(rcy-RR+14)+'L'+(rcx-2)+' '+(rcy-RR+14)+'Q'+(rcx+2)+' '+(rcy-60)+' '+(rcx-6)+' '+(rcy-26)+'Z',fill:SIL,stroke:'rgba(0,0,0,.5)','stroke-width':.6},g2);
          else if(sty===1) sv('path',{d:'M'+rcx+' '+rcy+'C'+(rcx+34)+' '+(rcy-18)+' '+(rcx+48)+' '+(rcy-70)+' '+(rcx+16)+' '+(rcy-86)+'C'+(rcx-12)+' '+(rcy-92)+' '+(rcx-24)+' '+(rcy-34)+' '+rcx+' '+rcy+'Z',fill:SIL,stroke:'rgba(20,24,30,.7)','stroke-width':1.2},g2);
          else{sv('path',{d:'M'+(rcx-7)+' '+(rcy-14)+'L'+(rcx-10)+' '+(rcy-Lb+14)+'Q'+rcx+' '+(rcy-Lb-2)+' '+(rcx+10)+' '+(rcy-Lb+14)+'L'+(rcx+7)+' '+(rcy-14)+'Z',fill:SIL,stroke:'rgba(0,0,0,.45)','stroke-width':1},g2);
            sv('rect',{x:rcx-10,y:rcy-Lb+12,width:20,height:6,fill:'#f5c518',opacity:.9},g2)}}}
      for(var ci=NT;ci>=0;ci--){var cg=sv('g',{'class':'rb'},svg);blades(cg);copies.unshift(cg)}
      var swl=null;
      if(sty===2){sv('circle',{cx:rcx,cy:rcy,r:28,fill:grad(id+'c','radialGradient',{cx:'40%',cy:'35%',r:'70%'},[['0','#ffffff'],['.5','#9aa1ab'],['1','#2b2f36']]),stroke:'#111','stroke-width':2},svg);
        swl=sv('path',{d:'M'+rcx+' '+(rcy-22)+'A22 22 0 0 1 '+(rcx+19)+' '+(rcy+11),fill:'none',stroke:'#f5c518','stroke-width':4,'stroke-linecap':'round'},svg)}
      else{sv('circle',{cx:rcx,cy:rcy,r:19,fill:HB,stroke:'#2b2f36','stroke-width':2},svg);sv('circle',{cx:rcx,cy:rcy,r:6,fill:'#f5c518'},svg)}
      svg.style.pointerEvents='none';
      var ang=0,spd=0,last=0,lit=null,raf=0,STEP=sty===2?7:9;
      function frame(tm){raf=0;if(!svg.isConnected) return;var dt=last?Math.min(.05,(tm-last)/1000):0;last=tm;var val=S.connected?(rt.o[it.c]||0):(rt.t[it.c]||0);
        spd+=(val-spd)*Math.min(1,dt*2.2);if(Math.abs(spd)<.2&&val===0) spd=0;ang=(ang+spd*dt*14)%360;
        var kk=Math.min(1,Math.abs(spd)/100),dir=spd<0?-1:1;
        copies.forEach(function(g,j){g.setAttribute('transform','rotate('+(ang-j*kk*STEP*dir).toFixed(1)+' '+rcx+' '+rcy+')');g.setAttribute('opacity',j===0?'1':(Math.min(1,Math.abs(spd)/60)*(.42-j*.09)).toFixed(2))});
        if(swl) swl.setAttribute('transform','rotate('+ang.toFixed(1)+' '+rcx+' '+rcy+')');
        if(stk){stk.setAttribute('opacity',(kk*.8).toFixed(2));stk.setAttribute('transform','rotate('+(-ang*.15).toFixed(1)+' '+rcx+' '+rcy+')')}
        rip.forEach(function(c,j){var ph=((tm/1000*(.4+kk*.9))+j/4)%1;c.setAttribute('r',(30+ph*(RR-40)).toFixed(1));c.setAttribute('opacity',(kk*(1-ph)*.6).toFixed(2))});
        var ln=Math.round(Math.abs(val)/100*SEG)*(val<0?-1:1);if(ln!==lit){lit=ln;segs.forEach(function(p,j){var ix=val>=0?j:SEG-1-j,on=ix<Math.abs(ln);p.setAttribute('fill',on?(val<0?PAL.b:col((ix+1)/SEG*100)):OFF)})}
        if(hd){var s3=fmt(Math.round(val));if(hd.textContent!==s3) hd.textContent=s3}
        if(spd!==0||val!==0) raf=requestAnimationFrame(frame);else last=0}
      m.upd=function(){if(!raf) raf=requestAnimationFrame(frame)};
      m.upd();
    }
    return m;
  }
  function meterBuild(el,it){
    var k=it.k, c=it.c, th=MTH[(it.th===1||it.th===2)?it.th:0], i, chs=activeIdx();
    var TXT='var(--fg,#e8e8ea)',MUT='var(--muted,#8a93a0)',TRK='rgba(150,160,175,.32)';
    var box=document.createElement('div');box.className='mtr-box';
    var svg=sv('svg',{'class':'mtr','data-k':k,'preserveAspectRatio':'xMidYMid meet','role':'img','aria-label':'Power meter'},box);
    var m={c:c,k:k,box:box,svg:svg,nch:chs.length};
    function T(at,txt){var e=sv('text',at,svg);if(txt!==undefined) e.textContent=txt;return e}
    function dots(cw,ch){
      if(m.dg) m.dg.remove();
      if(m.nch<2) return;
      m.dg=sv('g',{},svg);
      var sp=Math.min(m.cmp?10:14,(cw-12)/m.nch),rs=Math.min(1,sp/(m.cmp?10:14));
      chs.forEach(function(q,j){sv('circle',{cx:cw/2+(j-(m.nch-1)/2)*sp,cy:ch-(m.cmp?5:7),r:(q===c?(m.cmp?3.5:4.5):(m.cmp?2.4:3))*Math.max(.55,rs),fill:q===c?'var(--danger,#E03E3E)':MUT,opacity:q===c?1:.55},m.dg)});
    }
    if(k==='f'&&it.nd){
      // tachometer: six looks (A-F) sharing one engine. LED ring or smooth arc + needle; colour zones always faintly
      // visible; 0 and 100 labelled at the ring ends; the number never blinks; the peak mark sits on/outside the ring.
      var ow=!!it.ow,AG=ow?mAgF:mAg,LO=ow?0:-100,TV=TACHO[it.tv||0]||TACHO[0];
      m.tg=sv('g',{},svg);m.pk=0;m.pkT=0;m.tv=TV;
      m.hq=[sv('line',{stroke:PAL.b,'stroke-width':2.5,'stroke-linecap':'round',visibility:'hidden'},svg),sv('line',{stroke:PAL.b,'stroke-width':2.5,'stroke-linecap':'round',visibility:'hidden'},svg)];
      m.val=T({'class':'mv','text-anchor':'middle','font-weight':TV.num[2],fill:'#f2f3f5'});
      m.unit=TV.unit?T({'text-anchor':'middle','font-weight':700,fill:MUT,'letter-spacing':'.18em'},TV.unit):null;
      m.sub=T({'text-anchor':'middle','font-weight':700,fill:'#5aa2e6'});
      m.lay=function(cw,ch){
        m.cmp=ch<150;var dh=m.nch>1?(m.cmp?11:16):0,slH=0,R=Math.max(18,Math.min(cw/2-6,(ch-dh-8-slH)/2)),cx=cw/2,cy=slH+4+R+Math.max(0,(ch-dh-8-slH-2*R)/2);m.slH=slH;
        m.cx=cx;m.cy=cy;m.R2=R;m.rr=R*TV.rr;m.ww=R*TV.rw;m.hk='';m.lk='';
        var g=m.tg;while(g.firstChild) g.removeChild(g.firstChild);
        var defs=sv('defs',{},g),uid='t'+(++TACHO.n),RB=R-(TV.bez==='chrome'?6:2);
        function grad(id,st,lin,at){var gg=sv(lin?'linearGradient':'radialGradient',Object.assign({id:uid+id},at||{}),defs);st.forEach(function(x){sv('stop',{offset:x[0],'stop-color':x[1]},gg)});return 'url(#'+uid+id+')'}
        if(TV.bez==='chrome') sv('circle',{cx:cx,cy:cy,r:R,fill:grad('cz',[[0,'#f4f6f9'],[.45,'#7b8291'],[.7,'#2b303a'],[1,'#c4cad3']],true,{x1:0,y1:0,x2:1,y2:1})},g);
        sv('circle',{cx:cx,cy:cy,r:RB,fill:grad('fc',[[0,'#151a21'],[1,'#05070a']],false,{cx:'50%',cy:'42%',r:'62%'}),stroke:TV.bez==='chrome'?'none':'#3a414d','stroke-width':Math.max(1.2,R*.02)},g);
        var rr=RB*TV.rr,rw=RB*TV.rw;m.rr=rr;m.ww=rw;m.RB=RB;
        m.segs=[];m.fill=null;m.smooth=false;
        if(TV.seg){var n=TV.seg===2?(ow?34:30):(ow?27:24),gap=TV.seg===2?1.7:1.3;
          for(var q=0;q<n;q++){var v0=LO+q*(100-LO)/n,v1=LO+(q+1)*(100-LO)/n,md=(v0+v1)/2;m.segs.push([sv('path',{d:mArc(cx,cy,rr,AG(v0)-gap,AG(v1)+gap),fill:'none','stroke-width':rw.toFixed(1),stroke:tzDim(md)},g),md])}}
        else{sv('path',{d:mArc(cx,cy,rr,AG(LO),AG(100)),fill:'none',stroke:'rgba(150,160,175,.14)','stroke-width':rw.toFixed(1),'stroke-linecap':'round'},g);
          var ns=ow?60:80;m.smooth=true;
          for(var q2=0;q2<ns;q2++){var a0=LO+q2*(100-LO)/ns,a1=LO+(q2+1)*(100-LO)/ns;m.segs.push([sv('path',{d:mArc(cx,cy,rr,AG(a0)+.35,AG(a1)-.35),fill:'none','stroke-width':rw.toFixed(1),stroke:'none'},g),(a0+a1)/2])}}
        if(TV.hubArc){var hr=rr-rw/2-RB*.06;sv('path',{d:mArc(cx,cy,hr,AG(LO),AG(100)),fill:'none',stroke:'rgba(55,138,221,.18)','stroke-width':Math.max(2,RB*.035),'stroke-linecap':'round'},g);m.hubA=sv('path',{fill:'none',stroke:PAL.b,'stroke-width':Math.max(2,RB*.035),'stroke-linecap':'round'},g);m.hr=hr}else m.hubA=null;
        var step=TV.minor&&R>=60?5:10,maj=ow?20:50,fsl=Math.max(7,Math.min(12,RB*.105)),ri=rr-rw/2-RB*.04;
        for(var v=LO;v<=100;v+=step){var big=v%maj===0,mid=v%10===0,a=AG(v),p=mPol(cx,cy,ri,a),p2=mPol(cx,cy,ri-RB*(big?.1:mid?.06:.035),a);
          sv('line',{x1:p[0].toFixed(1),y1:p[1].toFixed(1),x2:p2[0].toFixed(1),y2:p2[1].toFixed(1),stroke:big?'#d5d9df':'#5a626e','stroke-width':big?Math.max(1.4,RB*.02):1,'stroke-linecap':'round'},g);
          if(big&&!TV.nolab&&R>=46){var lr=ri-RB*.22,tp=mPol(cx,cy,lr,a);
            sv('text',{x:tp[0].toFixed(1),y:(tp[1]+fsl*.35).toFixed(1),'text-anchor':'middle','font-size':fsl.toFixed(0),'font-weight':600,fill:'#aeb4bd'},g).textContent=String(Math.abs(v))}}
        // shift lights: a row of LEDs above the dial
        m.sl=[];if(slH){var sn=12,sw2=Math.min(R*1.7,cw-24),sr=Math.max(2.4,Math.min(4.5,sw2/sn*.32));for(var si=0;si<sn;si++){var scl=si<6?PAL.g:si<9?PAL.o:PAL.r;m.sl.push([sv('circle',{cx:(cx-sw2/2+(si+.5)*sw2/sn).toFixed(1),cy:(slH/2+1).toFixed(1),r:sr.toFixed(1),fill:'rgba(150,160,175,.16)'},g),scl,(si+1)/sn*100])}}
        // red bezel that pulses above 80
        // gear window: the gear of a Gear widget on the same channel
        m.gw=(C.board||[]).filter(function(x){return (x.k==='g'||x.k==='lv')&&x.c===it.c})[0]||null;m.gb=null;
        if(m.gw&&R>=46){var gs=RB*.22,gx=cx+RB*.5,gy=cy+RB*.64;m.gb=sv('rect',{x:(gx-gs/2).toFixed(1),y:(gy-gs/2).toFixed(1),width:gs.toFixed(1),height:gs.toFixed(1),rx:(gs*.18).toFixed(1),fill:'#0b0d11',stroke:'#ffd84a','stroke-width':1.5},g);
          m.gt=sv('text',{x:gx.toFixed(1),y:(gy+gs*.26).toFixed(1),'text-anchor':'middle','font-size':(gs*.7).toFixed(0),'font-weight':900,fill:'#ffd84a'},g);m.gl=gearsOf(m.gw)}
        m.pkm=TV.peak==='none'?null:TV.peak==='tri'?sv('path',{fill:'#fff',opacity:0},g):TV.peak==='tick'?sv('line',{stroke:'#fff','stroke-width':Math.max(1.6,RB*.025),'stroke-linecap':'round',opacity:0},g):sv('circle',{r:Math.max(1.8,RB*.03),fill:'#fff',opacity:0},g);
        var N=TV.nd,nw=Math.max(1.2,RB*N.w);m.ng=sv('g',{'class':'ndl'},g);
        if(N.from) sv('path',{d:'M'+(cx-nw)+' '+(cy-RB*N.from)+' L'+cx+' '+(cy-RB*N.len)+' L'+(cx+nw)+' '+(cy-RB*N.from)+'Z',fill:N.c},m.ng);
        else{
          if(N.glow) sv('line',{x1:cx,y1:cy+RB*(N.tail||0),x2:cx,y2:cy-RB*N.len,stroke:N.c,'stroke-width':nw*3,opacity:.18,'stroke-linecap':'round'},m.ng);
          sv('path',{d:'M'+(cx-nw)+' '+(cy+RB*(N.tail||0))+' L'+(cx-nw*.35)+' '+(cy-RB*N.len)+' L'+(cx+nw*.35)+' '+(cy-RB*N.len)+' L'+(cx+nw)+' '+(cy+RB*(N.tail||0))+'Z',fill:N.c},m.ng);
          if(N.tip) sv('path',{d:'M'+(cx-nw*.45)+' '+(cy-RB*(N.len-.14))+' L'+(cx-nw*.35)+' '+(cy-RB*N.len)+' L'+(cx+nw*.35)+' '+(cy-RB*N.len)+' L'+(cx+nw*.45)+' '+(cy-RB*(N.len-.14))+'Z',fill:N.tip},m.ng);
          if(N.cw) sv('circle',{cx:cx,cy:cy+RB*(N.tail||.15),r:nw*1.6,fill:N.c},m.ng);
          sv('circle',{cx:cx,cy:cy,r:Math.max(3,RB*.085),fill:grad('hb',[[0,'#6b7280'],[1,'#1b1f26']],false),stroke:N.c,'stroke-width':1.2},g);
        }
        m.ng.style.transformBox='view-box';m.ng.style.transformOrigin=cx+'px '+cy+'px';
        if(TV.glass) sv('path',{d:'M'+(cx-RB*.82)+' '+(cy-RB*.2)+' Q'+cx+' '+(cy-RB*1.18)+' '+(cx+RB*.82)+' '+(cy-RB*.2)+' Q'+cx+' '+(cy-RB*.62)+' '+(cx-RB*.82)+' '+(cy-RB*.2)+'Z',fill:'#fff',opacity:.08,'pointer-events':'none'},g);
        svg.appendChild(m.val);if(m.unit) svg.appendChild(m.unit);svg.appendChild(m.sub);
        var fs=Math.max(9,Math.min(TV.num[0]>.3?40:26,RB*TV.num[0]));m.val.setAttribute('font-size',fs.toFixed(0));m.val.setAttribute('x',cx);m.val.setAttribute('y',(cy+RB*TV.num[1]+(TV.num[0]>.3?fs*.35:0)).toFixed(1));
        var y2=cy+RB*TV.num[1]+(TV.num[0]>.3?fs*.35:0);
        if(m.unit){y2+=Math.max(8,RB*.13);m.unit.setAttribute('x',cx);m.unit.setAttribute('y',y2.toFixed(1));m.unit.setAttribute('font-size',Math.max(6,RB*.085).toFixed(0));m.unit.setAttribute('display',R<56?'none':'inline')}
        y2+=Math.max(9,RB*.13);m.sub.setAttribute('x',cx);m.sub.setAttribute('y',y2.toFixed(1));m.sub.setAttribute('font-size',Math.max(8,Math.min(11,RB*.1)).toFixed(0));m.sub.setAttribute('display',R<50?'none':'inline');
        dots(cw,ch);m.nk='';
      };
    }else if(k==='f'){
      m.seg=[];for(i=0;i<24;i++) m.seg.push(sv('path',{fill:'none',stroke:TRK},svg));
      m.req=sv('path',{fill:'none','stroke-linecap':'round','stroke-width':5,stroke:th[3]},svg);
      m.zt=sv('line',{stroke:TXT,'stroke-width':2.5,'stroke-linecap':'round'},svg);
      // inner blue ring = what the hub receives; arrow + big number + unit; 5-second mini graph underneath
      m.hT=sv('path',{fill:'none',stroke:'rgba(55,138,221,.18)','stroke-linecap':'round'},svg);
      m.hA=sv('path',{fill:'none',stroke:PAL.b,'stroke-linecap':'round'},svg);
      m.arw=T({'text-anchor':'middle',fill:PAL.g});
      m.val=T({'class':'mv','text-anchor':'middle','font-weight':800,fill:TXT});
      m.unit=T({'text-anchor':'middle','font-weight':700,fill:MUT,'letter-spacing':'.18em'},'% POWER');
      m.sub=T({'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#5aa2e6'});
      m.spB=sv('rect',{rx:4,fill:'rgba(0,0,0,.28)'},svg);
      m.sp=sv('polyline',{fill:'none',stroke:'#ffd84a','stroke-width':1.8,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
      m.hs=[];m.hsT=0;
      m.lay=function(cw,ch){
        m.cmp=ch<112;
        var dh=m.nch>1?(m.cmp?12:18):0, R2=Math.max(16,Math.min((cw-12)/2,(ch-dh-7)/(m.cmp?1.68:1.9)));
        var w=Math.max(5,R2*.16), r=R2-w/2-1, total=(m.cmp?1.707:1.88)*R2+w/2+1, y0=Math.max(1,(ch-dh-total)/2), cx=cw/2, cy=y0+R2+1;
        m.cx=cx;m.cy=cy;m.R2=R2;m.rr=r;m.ww=w;m.hk='';
        for(var j=0;j<24;j++){m.seg[j].setAttribute('d',mArc(cx,cy,r,mAg(-100+j*200/24)-.8,mAg(-100+(j+1)*200/24)+.8));m.seg[j].setAttribute('stroke-width',w.toFixed(1))}
        m.zt.setAttribute('x1',cx);m.zt.setAttribute('x2',cx);m.zt.setAttribute('y1',cy-R2-1);m.zt.setAttribute('y2',cy-r+w/2);m.zt.setAttribute('display',it.ow?'none':'inline');
        var hw=Math.max(2.5,R2*.05),hr=r-w/2-hw/2-Math.max(3,R2*.05);m.hr=hr;
        [m.hT,m.hA].forEach(function(p){p.setAttribute('stroke-width',hw.toFixed(1))});m.hT.setAttribute('d',mArc(cx,cy,hr,mAg(-100),mAg(100)));m.hk2='';
        var big=R2>=40,fs=Math.max(8,Math.min(64,big?hr*.62:r*.55,(hr-hw)*2*.86/2.4));
        m.val.setAttribute('font-size',fs.toFixed(0));m.val.setAttribute('x',cx);m.val.setAttribute('y',(cy+fs*.32).toFixed(1));
        m.arw.setAttribute('display',big?'inline':'none');m.arw.setAttribute('font-size',(fs*.36).toFixed(0));m.arw.setAttribute('x',cx);m.arw.setAttribute('y',(cy-fs*.52).toFixed(1));
        m.unit.setAttribute('display',big?'inline':'none');m.unit.setAttribute('font-size',Math.max(7,fs*.2).toFixed(0));m.unit.setAttribute('x',cx);m.unit.setAttribute('y',(cy+fs*.32+Math.max(9,fs*.34)).toFixed(1));
        m.sub.setAttribute('display',R2<28?'none':'inline');m.sub.setAttribute('x',cx);m.sub.setAttribute('y',(cy+fs*.32+(big?Math.max(9,fs*.34)+13:15)).toFixed(1));
        // 5-second mini graph under the gauge: shown whenever it fits (also on the sideways board, where cards are short)
        m.spX=cx-R2*.42;m.spW=R2*.84;m.spY=cy+R2*.86;m.spH=R2*.2;
        var spOn=R2>=30&&m.spY+3<=ch-dh;m.spOn=spOn;
        m.spB.setAttribute('display',spOn?'inline':'none');m.sp.setAttribute('display',spOn?'inline':'none');
        m.spB.setAttribute('x',(m.spX-4).toFixed(1));m.spB.setAttribute('y',(m.spY-m.spH-3).toFixed(1));m.spB.setAttribute('width',(m.spW+8).toFixed(1));m.spB.setAttribute('height',(m.spH+6).toFixed(1));
        dots(cw,ch);m.rd='';
      };
    }else if(k==='i'){
      m.seg=[];for(i=0;i<20;i++) m.seg.push(sv('rect',{rx:1.5,fill:TRK},svg));
      m.rq=sv('rect',{rx:2,width:4,fill:th[3],visibility:'hidden'},svg);
      m.mid=sv('line',{stroke:TXT,'stroke-width':1.5},svg);
      m.lt=T({'text-anchor':'end','font-size':11,fill:MUT},it.ow?'100':'+100');
      m.lm=T({'text-anchor':'end','font-size':11,fill:MUT},it.ow?'50':'0');
      m.lb=T({'text-anchor':'end','font-size':11,fill:MUT},it.ow?'0':'-100');
      m.val=T({'class':'mv','text-anchor':'middle','font-size':15,'font-weight':700,fill:TXT});
      svg.removeChild(m.val); // the LED meter shows its value as small yellow text in the card header instead
      // LED shape: 0 square, 1 round, 2 thin line
      var segShape=function(r,x,y,w,h){var ls=it.ls||0,d;
        if(ls===1){d=Math.max(2,Math.min(w,h));x+=(w-d)/2;y+=(h-d)/2;w=h=d;r.setAttribute('rx',(d/2).toFixed(1))}
        else if(ls===2){if(it.hz){var th2=Math.max(2,h*.3);y+=(h-th2)/2;h=th2;r.setAttribute('rx',(th2/2).toFixed(1))}else{var tw=Math.max(3,w*.3);x+=(w-tw)/2;w=tw;r.setAttribute('rx',(tw/2).toFixed(1))}}
        else r.setAttribute('rx','1.5');
        r.setAttribute('x',x.toFixed(1));r.setAttribute('y',y.toFixed(1));r.setAttribute('width',Math.max(1,w).toFixed(1));r.setAttribute('height',Math.max(1,h).toFixed(1))};
      m.lay=function(cw,ch){
        if(it.hz){
          // The bar fills the card. The scale goes underneath when there is room, otherwise it is left out.
          var hdh=m.nch>1?16:0, avail=ch-hdh, hbL=14, hR=cw-14, hbw=Math.max(40,hR-hbL), noLab=avail<30, hty, hbh, hly=0;
          if(noLab){hbh=Math.max(6,avail-4);hty=Math.max(1,(avail-hbh)/2)}
          else{hty=4;hly=avail-2;hbh=Math.max(10,hly-12-hty)}
          var hsw=hbw/20, hcx=hbL+hbw/2;
          m.hzOn=true;m.bx0=hbL;m.bw=hbw;m.by0=hty;m.bh=hbh;m.hk='';
          m.seg.forEach(function(r,j){segShape(r,hbL+j*hsw,hty,Math.max(2,hsw-2),hbh)});
          m.mid.setAttribute('display',it.ow?'none':'inline');m.mid.setAttribute('x1',hcx);m.mid.setAttribute('x2',hcx);m.mid.setAttribute('y1',hty-2);m.mid.setAttribute('y2',hty+hbh+2);
          [m.lb,m.lm,m.lt].forEach(function(q){q.setAttribute('display',noLab?'none':'inline')});
          m.lb.setAttribute('text-anchor','start');m.lb.setAttribute('x',hbL);m.lb.setAttribute('y',hly);
          m.lm.setAttribute('text-anchor','middle');m.lm.setAttribute('x',hcx);m.lm.setAttribute('y',hly);
          m.lt.setAttribute('text-anchor','end');m.lt.setAttribute('x',hR);m.lt.setAttribute('y',hly);
          m.rq.setAttribute('x',-9999);dots(cw,ch);return;
        }
        m.hzOn=false;[m.lb,m.lm,m.lt].forEach(function(q){q.setAttribute('display','inline')});m.lt.setAttribute('text-anchor','end');m.lm.setAttribute('text-anchor','end');m.lb.setAttribute('text-anchor','end');
        var dh=m.nch>1?16:0, top=6, bot=Math.max(top+60,ch-dh-4), x0=36, colw=Math.max(24,cw-x0-12);
        var sh=(bot-top)/20, md=(top+bot)/2;m.md=md;m.half=(bot-top)/2;m.cx0=x0+colw+4;m.x0=x0;m.cw=colw;m.top=top;m.bot=bot;m.hk='';
        m.seg.forEach(function(r,j){segShape(r,x0,top+j*sh,colw,Math.max(2,sh-2))});
        m.mid.setAttribute('display',it.ow?'none':'inline');m.mid.setAttribute('x1',x0-5);m.mid.setAttribute('x2',x0+colw+5);m.mid.setAttribute('y1',md);m.mid.setAttribute('y2',md);
        m.lt.setAttribute('x',x0-8);m.lt.setAttribute('y',top+10);m.lm.setAttribute('x',x0-8);m.lm.setAttribute('y',md+4);m.lb.setAttribute('x',x0-8);m.lb.setAttribute('y',bot-2);
        m.rq.setAttribute('x',m.cx0);dots(cw,ch);
      };
    }else{
      var id='mc'+(++MSEQ), df=sv('defs',{},svg);
      m.cu=sv('rect',{},sv('clipPath',{id:id+'u'},df));
      m.cd=sv('rect',{},sv('clipPath',{id:id+'d'},df));
      m.hl=[];m.vl=[];
      for(i=0;i<=4;i++) m.hl.push(sv('line',{stroke:TRK,'stroke-width':.5},svg));
      for(i=0;i<=9;i++) m.vl.push(sv('line',{stroke:TRK,'stroke-width':.5},svg));
      m.zl=sv('line',{stroke:MUT,'stroke-width':1.5},svg);
      m.up=sv('polyline',{fill:'none',stroke:PAL.g,'stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round','clip-path':'url(#'+id+'u)'},svg);
      m.dn=sv('polyline',{fill:'none',stroke:'#D85A30','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round','clip-path':'url(#'+id+'d)'},svg);
      m.dot=sv('circle',{r:4.5,fill:PAL.g},svg);
      m.xl=(it.cs||[]).map(function(q,j){var pl=sv('polyline',{fill:'none',stroke:KCOL[j],'stroke-width':2.4,'stroke-linejoin':'round','stroke-linecap':'round'},svg);svg.insertBefore(pl,m.up);return pl});
      m.cur=sv('line',{stroke:TXT,'stroke-width':1.2,'stroke-dasharray':'3 3',visibility:'hidden'},svg);
      m.curT=T({'font-size':11,'font-weight':700,fill:TXT,visibility:'hidden'});m.curX=-1;
      m.t1=T({'font-size':11,fill:MUT},'+100');m.t2=T({'font-size':11,fill:MUT},'-100');m.t3=T({'text-anchor':'end','font-size':11,fill:MUT},'10 s');
      m.tl=sv('line',{stroke:'#BA7517','stroke-width':1.5,'stroke-dasharray':'5 4',visibility:'hidden'},svg);
      m.tt=T({'font-size':11,fill:'#BA7517',visibility:'hidden'});
      m.b1=sv('line',{stroke:TXT,'stroke-width':1.5,visibility:'hidden'},svg);m.b2=sv('line',{stroke:TXT,'stroke-width':1.5,visibility:'hidden'},svg);
      m.bl=sv('line',{stroke:PAL.b,'stroke-width':1.5,visibility:'hidden'},svg);m.bt=T({'text-anchor':'middle','font-size':11,fill:PAL.b,visibility:'hidden'});
      m.val=T({'class':'mv','text-anchor':'middle','font-size':15,'font-weight':700,fill:TXT});
      m.n=Math.max(10,Math.min(60,+it.ws||10))*10;m.pause=false;m.endAbs=0;m.PW=180;m.PL=10;m.md=56;m.sc=.4;
      m.lay=function(cw,ch){
        var L=10,Rr=10,t=18,bt=Math.max(t+30,ch-34),md=(t+bt)/2;
        m.bt0=t;m.PL=L;m.PW=cw-L-Rr;m.md=md;m.sc=(bt-t)/2/100;m.bb=bt;
        m.cu.setAttribute('x',L);m.cu.setAttribute('y',t);m.cu.setAttribute('width',m.PW);m.cu.setAttribute('height',md-t+.2);
        m.cd.setAttribute('x',L);m.cd.setAttribute('y',md+1.6);m.cd.setAttribute('width',m.PW);m.cd.setAttribute('height',bt-md-.6);
        m.hl.forEach(function(l,j){var y=t+j*(bt-t)/4;l.setAttribute('x1',L);l.setAttribute('x2',cw-Rr);l.setAttribute('y1',y);l.setAttribute('y2',y)});
        m.vl.forEach(function(l,j){var x=L+j*m.PW/9;l.setAttribute('x1',x);l.setAttribute('x2',x);l.setAttribute('y1',t);l.setAttribute('y2',bt)});
        m.zl.setAttribute('x1',L);m.zl.setAttribute('x2',cw-Rr);m.zl.setAttribute('y1',md);m.zl.setAttribute('y2',md);
        m.t1.setAttribute('x',L);m.t1.setAttribute('y',t-5);m.t2.setAttribute('x',L);m.t2.setAttribute('y',bt+14);
        m.t3.setAttribute('x',cw-Rr);m.t3.setAttribute('y',bt+14);
        m.val.setAttribute('x',cw/2);m.val.setAttribute('y',ch-6);m.dot.setAttribute('cx',cw-Rr);m.ps='';
      };
    }
    el.appendChild(box);
    if(k==='k'){
      var bar=document.createElement('div');bar.className='mtr-ctl';
      var ICO={
        back:'<path d="M12 2.5 4 8l8 5.5z"/>',
        rec:'<circle cx="8" cy="8" r="5.5" fill="#E24B4A"/>',
        stop:'<rect x="3" y="3" width="10" height="10" rx="1.5"/>',
        pause:'<rect x="3.5" y="2.5" width="3.3" height="11" rx="1"/><rect x="9.2" y="2.5" width="3.3" height="11" rx="1"/>',
        play:'<path d="M4 2.5 12 8l-8 5.5z"/>'};
      var mk=function(ic,lbl,fn){var b=document.createElement('button');b.type='button';b.className='btn';b.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">'+ICO[ic]+'</svg>';b.setAttribute('aria-label',lbl);b.addEventListener('click',function(e){e.preventDefault();fn();m.upd()});bar.appendChild(b);return b};
      var cnt=function(){return HCNT[c]||0},first=function(){return cnt()-(HIST[c]||[]).length};
      var step=function(d){var n=m.n;if(!m.pause){m.pause=true;m.endAbs=cnt()}m.endAbs=Math.max(first()+Math.min(n,(HIST[c]||[]).length),Math.min(cnt(),m.endAbs+d*Math.round(n/2)));if(d>0&&m.endAbs>=cnt()) m.pause=false};
      mk('back','Back in time',function(){step(-1)});
      m.br=mk('rec','Record up to 60 s',function(){HIST[c]=[];RX[c]={};RECS[c]='rec';m.pause=false});
      mk('stop','Stop',function(){var st=RECS[c]||'live';if(st==='rec'){RECS[c]='done';m.pause=true;m.endAbs=cnt()}else{HIST[c]=[];RX[c]={};RECS[c]='live';m.pause=false}});
      m.bp=mk('pause','Pause',function(){if(m.pause){m.pause=false}else{m.pause=true;m.endAbs=cnt()}});
      mk('play','Forward or live',function(){if(m.pause) step(1)});
      el.appendChild(bar);
      // tap the graph to pause it; touch or drag on a paused graph to read the exact values
      svg.style.touchAction='pan-y';
      var kx=function(e){var r=svg.getBoundingClientRect();return (e.clientX-r.left)/r.width*(m.PL*2+m.PW)};
      var kdown=false;
      svg.addEventListener('pointerdown',function(e){if(bdEditing) return;kdown=true;if(!m.pause){m.pause=true;m.endAbs=cnt()}m.curX=kx(e);m.upd()});
      svg.addEventListener('pointermove',function(e){if(!kdown||!m.pause) return;m.curX=kx(e);m.upd()});
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){svg.addEventListener(ev,function(){kdown=false})});
    }else if((k==='f'||k==='i')&&m.nch>1){
      var sx=null,sy=0;svg.style.touchAction='pan-y';
      svg.addEventListener('pointerdown',function(e){if(bdEditing) return;sx=e.clientX;sy=e.clientY});
      svg.addEventListener('pointerup',function(e){
        if(sx===null) return;var dx=e.clientX-sx,dy=e.clientY-sy;sx=null;
        if(Math.abs(dx)>36&&Math.abs(dx)>1.6*Math.abs(dy)){var q=chs.indexOf(c);it.c=chs[(q+(dx<0?1:chs.length-1))%chs.length];save();syncBoard();feedback('ok')}
      });
      svg.addEventListener('pointercancel',function(){sx=null});
    }
    m.upd=function(){
      var bs=boxSize(box),cw=bs[0],ch=bs[1];if(!cw||!ch) return;
      if(m.dim!==cw+'x'+ch){m.dim=cw+'x'+ch;svg.setAttribute('viewBox','0 0 '+cw+' '+ch);m.lay(cw,ch)}
      var j,v;
      if(k==='k'){
        v=rt.t[c]||0;if(!isFinite(v)) v=0;
        var h=HIST[c]||[], n=m.n, pts=[], PL=m.PL, PW=m.PW, md=m.md, sc=m.sc, tot=HCNT[c]||0, off=m.pause?Math.max(0,tot-m.endAbs):0;
        if(m.pause&&h.length>=n&&m.endAbs<tot-h.length+n){m.endAbs=tot-h.length+n;off=tot-m.endAbs}
        for(j=0;j<n;j++){var hi=h.length-off-n+j,hv=hi>=0&&hi<h.length?h[hi]:0;pts.push((PL+j*PW/(n-1)).toFixed(1)+','+(md-hv*sc).toFixed(1))}
        var last=h.length-off-1;v=(last>=0&&last<h.length)?h[last]:v;
        var xlive=(RECS[c]||'live')==='live';
        (it.cs||[]).forEach(function(xc,xj){
          var ln=m.xl[xj];if(!ln) return;
          var xh=xlive?(HIST[xc]||[]):((RX[c]||{})[xc]||[]),xp=[];
          for(var q=0;q<n;q++){var xi=xh.length-off-n+q,xv=xi>=0&&xi<xh.length?xh[xi]:0;xp.push((PL+q*PW/(n-1)).toFixed(1)+','+(md-xv*sc).toFixed(1))}
          ln.setAttribute('points',xp.join(' '));ln.setAttribute('visibility','visible');
        });
        if(m.curX>=0&&m.pause){
          var cq=Math.max(0,Math.min(n-1,Math.round((m.curX-PL)/PW*(n-1)))),cx2=PL+cq*PW/(n-1),back=(n-1-cq+off)/10;
          var pick=function(ch){var hh2=(ch===c||xlive)?(HIST[ch]||[]):((RX[c]||{})[ch]||[]),ii=hh2.length-off-n+cq;return ii>=0&&ii<hh2.length?Math.round(hh2[ii]):0};
          var parts=[tagOf(c)+' '+mSgn(pick(c))];(it.cs||[]).forEach(function(xc){parts.push(tagOf(xc)+' '+mSgn(pick(xc)))});
          m.cur.setAttribute('x1',cx2);m.cur.setAttribute('x2',cx2);m.cur.setAttribute('y1',m.bt0);m.cur.setAttribute('y2',m.bb);m.cur.setAttribute('visibility','visible');
          var ctx='\u2212'+back.toFixed(1)+' s \u00b7 '+parts.join(' \u00b7 ');if(m.curT.textContent!==ctx) m.curT.textContent=ctx;
          var right=cx2>PL+PW/2;m.curT.setAttribute('text-anchor',right?'end':'start');m.curT.setAttribute('x',(cx2+(right?-6:6)).toFixed(1));m.curT.setAttribute('y',(m.bt0+12).toFixed(1));m.curT.setAttribute('visibility','visible');
        }else{m.cur.setAttribute('visibility','hidden');m.curT.setAttribute('visibility','hidden');if(!m.pause) m.curX=-1}
        var ps=pts.join(' ');
        if(m.ps!==ps){m.ps=ps;m.up.setAttribute('points',ps);m.dn.setAttribute('points',ps)}
        m.dot.setAttribute('cy',(md-v*sc).toFixed(1));m.dot.setAttribute('fill',v<0?'#D85A30':PAL.g);
        var rl=null;if(!S.estop){if(it.k==='k'){if(it.tg){var tv0=(it.tv===undefined?80:it.tv);rl={to:tv0,man:1,d:0,s:0}}}else rl=RAMPLAST[c]}
        if(rl){
          var ty=md-rl.to*sc,a0=tot-off-n,xa=function(a){return PL+(a-a0)*PW/(n-1)},wend=tot-off;
          m.tl.setAttribute('x1',PL);m.tl.setAttribute('x2',PL+PW);m.tl.setAttribute('y1',ty);m.tl.setAttribute('y2',ty);
          m.tt.setAttribute('y',(ty+((rl.to>=0&&ty>m.bt0+16)?-5:13)).toFixed(1));m.tt.setAttribute('x',PL+PW-4);m.tt.setAttribute('text-anchor','end');m.tt.textContent='Target '+mSgn(rl.to);
          m.tl.setAttribute('visibility','visible');m.tt.setAttribute('visibility','visible');
          var sa=rl.s,ea=rl.s+Math.round(rl.d*10),by=m.bb-7;
          if(!rl.man&&ea>=a0&&sa<=wend){
            var xs=xa(Math.max(sa,a0)),xe=xa(Math.min(ea,wend));
            m.bl.setAttribute('x1',xs);m.bl.setAttribute('x2',xe);m.bl.setAttribute('y1',by);m.bl.setAttribute('y2',by);
            if(sa>=a0){m.b1.setAttribute('x1',xs);m.b1.setAttribute('x2',xs);m.b1.setAttribute('y1',by-5);m.b1.setAttribute('y2',by+5);m.b1.setAttribute('visibility','visible')}else m.b1.setAttribute('visibility','hidden');
            if(ea<=wend){m.b2.setAttribute('x1',xe);m.b2.setAttribute('x2',xe);m.b2.setAttribute('y1',by-5);m.b2.setAttribute('y2',by+5);m.b2.setAttribute('visibility','visible')}else m.b2.setAttribute('visibility','hidden');
            m.bt.setAttribute('x',(xs+xe)/2);m.bt.setAttribute('y',by-6);m.bt.textContent=rl.d.toFixed(1)+' s';
            m.bl.setAttribute('visibility','visible');m.bt.setAttribute('visibility','visible');
          }else{m.bl.setAttribute('visibility','hidden');m.bt.setAttribute('visibility','hidden');m.b1.setAttribute('visibility','hidden');m.b2.setAttribute('visibility','hidden')}
        }else{[m.tl,m.tt,m.b1,m.b2,m.bl,m.bt].forEach(function(e){e.setAttribute('visibility','hidden')})}
        var rst=RECS[c]||'live', tl;
        if(rst==='rec') tl='● REC '+(h.length/10).toFixed(1)+' / 60 s';
        else if(rst==='done') tl='■ '+(h.length/10).toFixed(1)+' s'+(m.pause&&off>0?' · −'+(off/10).toFixed(1)+' s':'');
        else tl=m.pause?('Paused −'+(off/10).toFixed(1)+' s'):(n/10)+' s';
        if(m.t3.textContent!==tl) m.t3.textContent=tl;
        m.t3.setAttribute('fill',rst==='rec'?PAL.r:MUT);
        var tx=mSgn(v)+'%';if(it.cs&&it.cs.length) tx=tagOf(c)+' '+tx+' \u00b7 '+it.cs.map(function(xc){return tagOf(xc)+' '+mSgn(Math.round(crzT(xc)||0))+'%'}).join(' \u00b7 ');if(m.val.textContent!==tx) m.val.textContent=tx;
        if(m.bp) m.bp.setAttribute('aria-pressed',String(!!m.pause));
        if(m.br) m.br.setAttribute('aria-pressed',String(rst==='rec'));
        return;
      }
      var rq=rt.t[c]||0;if(!isFinite(rq)) rq=0;
      var hub=Math.round(goalOf(c));if(!isFinite(hub)) hub=0;
      var out=it.sh?hub:rq, oth=it.sh?rq:hub;
      var zn=Math.abs(out)>80?2:(Math.abs(out)>55?1:0);
      if(m.lz!==undefined&&zn===2&&m.lz<2&&!bdEditing) dialBuzz();
      m.lz=zn;
      var diff=Math.abs(rq-hub)>=2;
      // tick(s) on the scale at the hub's limit
      var hlim=Math.round(hubMax(c)),hkey=hlim+'|'+(it.sh?1:0)+(it.ow?1:0);
      if(m.hk!==hkey&&m.hq){
        m.hk=hkey;var hon=hlim<99&&!it.sh,hv=it.ow?[hlim]:[hlim,-hlim];
        m.hq.forEach(function(ln,qi){
          if(!hon||qi>=hv.length){ln.setAttribute('visibility','hidden');return}
          if(k==='f'){
            var ha=it.ow?mAgF(hv[qi]):mAg(hv[qi]),p0=mPol(m.cx,m.cy,m.rr-m.ww/2-2,ha),p1=mPol(m.cx,m.cy,m.rr+m.ww/2+3,ha);
            ln.setAttribute('x1',p0[0].toFixed(1));ln.setAttribute('y1',p0[1].toFixed(1));ln.setAttribute('x2',p1[0].toFixed(1));ln.setAttribute('y2',p1[1].toFixed(1));
          }else if(m.hzOn){
            var hx=it.ow?m.bx0+hv[qi]/100*m.bw:m.bx0+m.bw/2+hv[qi]/100*m.bw/2;
            ln.setAttribute('x1',hx.toFixed(1));ln.setAttribute('x2',hx.toFixed(1));ln.setAttribute('y1',(m.by0-2).toFixed(1));ln.setAttribute('y2',(m.by0+m.bh+2).toFixed(1));
          }else{
            var hy=it.ow?m.bot-hv[qi]/100*(m.bot-m.top):m.md-hv[qi]/100*m.half;
            ln.setAttribute('x1',(m.x0-3).toFixed(1));ln.setAttribute('x2',(m.x0+m.cw+3).toFixed(1));ln.setAttribute('y1',hy.toFixed(1));ln.setAttribute('y2',hy.toFixed(1));
          }
          ln.setAttribute('visibility','visible');
        });
      }
      if(k==='f'&&it.nd){
        if(it.ow){out=Math.max(0,out);oth=Math.max(0,oth)}
        var nv=Math.max(-100,Math.min(100,out)),AGu=it.ow?mAgF:mAg,TVu=m.tv,nnow=performance.now();
        // start sweep: when the hub connects, the needle and lights sweep to 100 and back
        if(S.connected&&!m.wasC) m.swT=nnow;m.wasC=!!S.connected;
        if(m.swT){var se=(nnow-m.swT)/1000;if(se<1.4){nv=se<.6?se/.6*100:100*(1-(se-.6)/.8)}else m.swT=0}
        var nk=String(Math.round(nv));
        if(m.nk!==nk){m.nk=nk;m.ng.style.transform='rotate('+(90-AGu(nv)).toFixed(1)+'deg)'}
        var ntx=TVu.unit==='%'||TVu.num[0]>.3?(it.ow?String(Math.round(out)):mSgn(out)):(it.ow?String(Math.round(out)):mSgn(out))+'%';if(m.val.textContent!==ntx) m.val.textContent=ntx;
        m.val.setAttribute('fill',Math.abs(out)>80?'#ff6b6a':'#f2f3f5');
        
        if(m.sl.length){var an=Math.abs(nv),fl=an>95&&Math.floor(nnow/110)%2;m.sl.forEach(function(q){var on=an>=q[2]-4,cl=on?(fl?'#ffffff':q[1]):'rgba(150,160,175,.16)';if(q[0].getAttribute('fill')!==cl){q[0].setAttribute('fill',cl);q[0].style.filter=on?'drop-shadow(0 0 3px '+q[1]+')':''}})}
        if(m.gb){var tv0=Math.round(rt.t[it.c]||0),bi=-1,bd=1e9;m.gl.forEach(function(gd,j){var d=Math.abs(wOut(m.gw,gd[1])-tv0);if(d<bd){bd=d;bi=j}});var gtx=bd<=12&&bi>=0?String(m.gl[bi][0]):'\u2013';if(m.gt.textContent!==gtx) m.gt.textContent=gtx}
        var hot=TVu.pulse&&Math.abs(nv)>80,lk=Math.round(nv/2)+(hot?'p'+Math.floor(nnow/120)%6:'');
        if(m.lk!==lk){m.lk=lk;
          m.segs.forEach(function(q){var md=q[1],on=nv>=0?(md>=0&&md<=nv+.01):(md<=0&&md>=nv),cl=m.smooth?tzSmooth(md):tzCol(md);
            q[0].setAttribute('stroke',on?cl:(m.smooth?'none':tzDim(md)));q[0].style.filter=on&&!m.smooth?'drop-shadow(0 0 2px '+cl+')':'';
            q[0].setAttribute('opacity',on&&hot&&Math.abs(md)>80?(.55+.45*Math.sin(nnow/90)).toFixed(2):1)});
          if(m.fill) m.fill.setAttribute('d',Math.abs(nv)<.5?'':mArc(m.cx,m.cy,m.rr,AGu(0),AGu(nv)));
        }
        if(m.hubA){var hv=Math.max(-100,Math.min(100,it.sh?out:(diff?oth:out)));if(it.ow) hv=Math.max(0,hv);m.hubA.setAttribute('d',Math.abs(hv)<.5?'':mArc(m.cx,m.cy,m.hr,AGu(0),AGu(hv)))}
        if(Math.abs(nv)>=Math.abs(m.pk)||nnow-m.pkT>3000){m.pk=nv;m.pkT=nnow}
        var pa=AGu(m.pk),pon=Math.abs(m.pk)>2;if(m.pkm){
        if(TVu.peak==='tri'){var r0=m.rr+m.ww/2+m.RB*.03,pp=mPol(m.cx,m.cy,r0,pa),pl=mPol(m.cx,m.cy,r0+m.RB*.08,pa+3.5),pr=mPol(m.cx,m.cy,r0+m.RB*.08,pa-3.5);m.pkm.setAttribute('d','M'+pp[0].toFixed(1)+' '+pp[1].toFixed(1)+'L'+pl[0].toFixed(1)+' '+pl[1].toFixed(1)+'L'+pr[0].toFixed(1)+' '+pr[1].toFixed(1)+'Z')}
        else if(TVu.peak==='tick'){var t1=mPol(m.cx,m.cy,m.rr+m.ww/2+m.RB*.02,pa),t2=mPol(m.cx,m.cy,m.rr-m.ww/2-m.RB*.02,pa);m.pkm.setAttribute('x1',t1[0].toFixed(1));m.pkm.setAttribute('y1',t1[1].toFixed(1));m.pkm.setAttribute('x2',t2[0].toFixed(1));m.pkm.setAttribute('y2',t2[1].toFixed(1))}
        else{var d2=mPol(m.cx,m.cy,m.rr+m.ww/2+m.RB*.06,pa);m.pkm.setAttribute('cx',d2[0].toFixed(1));m.pkm.setAttribute('cy',d2[1].toFixed(1))}
        m.pkm.setAttribute('opacity',pon?.9:0);}
        var nsb=MUTE[c]?tr2('muted'):diff?((it.sh?'of ':'hub ')+(oth<0?'−':'')+Math.abs(Math.round(oth))):'';if(m.sub.textContent!==nsb) m.sub.textContent=nsb;
      }else if(k==='f'){
        if(it.ow){out=Math.max(0,out);oth=Math.max(0,oth)}
        var tx2=m.R2>=40?String(Math.abs(Math.round(out))):(it.ow?String(Math.round(out)):mSgn(out));if(m.val.textContent!==tx2) m.val.textContent=tx2;
        m.val.setAttribute('fill',Math.abs(out)>80?'#ff6b6a':TXT);
        var aw=out>2?'\u25B2':out<-2?'\u25BC':'\u25CF';if(m.arw.textContent!==aw){m.arw.textContent=aw;m.arw.setAttribute('fill',out<-2?PAL.b:out>2?PAL.g:'#5a626e')}
        var sb=MUTE[c]?tr2('muted'):diff?((it.sh?'of ':'hub ')+(oth<0?'\u2212':'')+Math.abs(Math.round(oth))):(m.R2>=40?'':'%');if(m.sub.textContent!==sb) m.sub.textContent=sb;
        var hv=Math.round(it.sh?out:(diff?oth:out)),hk2=String(hv);
        if(m.hk2!==hk2){m.hk2=hk2;var hc=Math.max(-100,Math.min(100,hv));m.hA.setAttribute('d',Math.abs(hv)<1?'':(it.ow?mArc(m.cx,m.cy,m.hr,mAg(-100),mAg(-100+2*Math.max(0,hc))):mArc(m.cx,m.cy,m.hr,mAg(0),mAg(hc))))}
        var nw=performance.now();if(nw-m.hsT>=100){m.hsT=nw;m.hs.push(out);if(m.hs.length>50) m.hs.shift();
          if(m.spOn){var pts=[];for(var q=0;q<m.hs.length;q++) pts.push((m.spX+(50-m.hs.length+q)*m.spW/49).toFixed(1)+','+(m.spY-Math.min(100,Math.abs(m.hs[q]))/100*m.spH).toFixed(1));m.sp.setAttribute('points',pts.join(' '))}}
        for(j=0;j<24;j++){var vc=it.ow?(j+.5)*100/24:-100+(j+.5)*200/24,on=it.ow?(out>0&&vc<=out):((vc>0&&vc<=out)||(vc<0&&vc>=out));var col=on?mCol(vc,th):TRK;if(m.seg[j].getAttribute('stroke')!==col) m.seg[j].setAttribute('stroke',col)}
        var rd='';if(m.rd!==rd){m.rd=rd;m.req.setAttribute('d',rd)}
      }else{
        if(it.ow){out=Math.max(0,out);oth=Math.max(0,oth)}
        var tx3=it.ow?String(Math.round(out)):mSgn(out);if(m.hd&&m.hd.textContent!==tx3) m.hd.textContent=tx3;
        for(j=0;j<20;j++){var vv=it.hz?(it.ow?(j+.5)*5:-100+(j+.5)*10):(it.ow?100-(j+.5)*5:100-(j+.5)*10),on2=it.ow?(out>0&&vv<=out):((vv>0&&vv<=out)||(vv<0&&vv>=out));var cl=on2?(vv<0?th[3]:mCol(vv,th)):TRK;if(m.seg[j].getAttribute('fill')!==cl) m.seg[j].setAttribute('fill',cl)}
        m.rq.setAttribute('visibility','hidden');
      }
    };
    return m;
  }
  function dirRow(el,w,it,act){
    var row=document.createElement('div');row.className='tgdir';
    var bs=[];
    [['Reverse',-1,'\u25C0'],['Stop',0,'\u25A0'],['Forward',1,'\u25B6']].forEach(function(d){
      var b=document.createElement('button');b.type='button';b.className='tgd';b.setAttribute('data-d',String(d[1]));b.setAttribute('aria-label',d[0]);
      var ic=document.createElement('i');ic.textContent=d[2];ic.setAttribute('aria-hidden','true');
      var tx=document.createElement('span');tx.textContent=d[0];b.appendChild(ic);b.appendChild(tx);
      b.addEventListener('click',function(){noteInput();if(S.estop||S.play) return;act(d[1])});
      row.appendChild(b);bs.push(b);
    });
    el.appendChild(row);return bs;
  }
  function gearsOf(it){
    var f=(it.gf&&it.gf.length)?it.gf:[35,65,100], l=[['R',it.gr===undefined?-50:it.gr],['N',0]];
    f.forEach(function(v,i){l.push([String(i+1),v])});
    return l;
  }
  // Short vibration for each 5% step of a dial (follows the Vibration setting)
  var DBZ=0;
  function dialBuzz(){
    if(!store.prefs.haptic) return;
    var nw=Date.now();if(nw-DBZ<45) return;DBZ=nw;
    if(NB&&NB.haptic){try{NB.haptic('dial')}catch(e){}}
    else if(navigator.vibrate){try{navigator.vibrate(15)}catch(e){}}
  }
  function wOut(it,v){return Math.round((it.inv?-v:v)*(it.cap||100)/100)}
  function wIn(it,t){return Math.max(-100,Math.min(100,Math.round((it.inv?-t:t)*100/(it.cap||100))))}
  var F_INV={k:'inv',l:'Reverse direction',ch:[0,1],lab:['Off','On'],only:true,def:0};
  var F_SH={k:'sh',l:'Main value',ch:[0,1],lab:['Widget','Hub output'],only:true,def:0};
  var F_TH={k:'th',l:'Colour theme',ch:[0,1,2],lab:['Default','Blue-orange','Mono'],only:true,def:0};
  // Also drive a second channel of the same hub with the same value (or the opposite one, for a tank turn)
  var F_PC={k:'pc',l:'Also drive channel (same hub)',ch:[-1,0,1,2,3,4,5],lab:['Off','A','B','C','D','E','F'],only:true,def:-1,g:function(it){return it.pc===undefined?-1:it.pc%PER},s:function(it,v){if(v<0||v===it.c%PER){delete it.pc;delete it.pi}else it.pc=Math.floor(it.c/PER)*PER+v}};
  var F_PI={k:'pi',l:'Second channel direction',ch:[0,1],lab:['Same','Opposite'],only:true,def:0,g:function(it){return it.pi?1:0},s:function(it,v){if(v&&it.pc!==undefined) it.pi=1; else delete it.pi}};
  var F_CAP={k:'cap',l:'Power limit',u:'%',min:10,max:100,st:5,ch:[25,50,75,100],def:100};
  // Stick, XY pad (and D-pad): the same settings, kept in the same places on both widgets
  // (it.jc = deadzone/sensitivity/power limit/axis lock; let go: it.hold on Stick and D-pad, it.hd on the XY pad;
  //  grid off: it.ng; LED rails (XY pad only): it.nr = off)
  function jcF(k,v){return function(it,x){var o=cleanJc(Object.assign({dz:0,sn:100,lm:100,ax:'f'},it.jc||{},(function(){var q={};q[k]=x;return q})()));if(o) it.jc=o; else delete it.jc}}
  function jcG(k,d){return function(it){return it.jc&&it.jc[k]!==undefined?it.jc[k]:d}}
  var F_LETGO={k:'hd',l:'When you let go',ch:[0,1],lab:['Back to the centre','Stay where it is'],only:true,def:0,
    g:function(it){return (it.k==='xy'?it.hd:it.hold)?1:0},s:function(it,v){if(it.k==='xy'){if(v) it.hd=1; else delete it.hd}else{if(v) it.hold=true; else delete it.hold}}};
  var F_SWP={k:'sw',l:'Swipe to other pairs',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.sw?1:0},s:function(it,v){if(v) it.sw=1; else delete it.sw}};
  var F_RAIL={k:'nr',l:'LED rails',ch:[0,1],lab:['On','Off'],only:true,def:0};
  var F_JDRV={k:'m',l:'Drive mode',ch:[0,1],lab:['Tank (2 motors)','Car (drive + steer)'],only:true,def:1,g:function(it){return it.m==='tank'?0:1},s:function(it,v){if(it.k==='xy'){if(v) delete it.m; else it.m='tank'}else it.m=v?'axis':'tank'}};
  var JXF=[{k:'dz',l:'Deadzone',u:'%',min:0,max:40,st:1,ch:[0,5,10,20],def:0,g:jcG('dz',0),s:jcF('dz')},
    {k:'sn',l:'Sensitivity',u:'%',min:50,max:150,st:5,ch:[75,100,125,150],def:100,g:jcG('sn',100),s:jcF('sn')},
    {k:'lm',l:'Power limit',u:'%',min:20,max:100,st:5,ch:[50,75,100],def:100,g:jcG('lm',100),s:jcF('lm')},
    {k:'ax',l:'Axis lock',ch:[0,1,2],lab:['Free','Left / right','Up / down'],only:true,def:0,g:function(it){return ['f','x','y'].indexOf(jcG('ax','f')(it))},s:function(it,v){jcF('ax')(it,['f','x','y'][v]||'f')}},
    F_LETGO,F_SWP,
    {k:'ng',l:'Grid',ch:[0,1],lab:['On','Off'],only:true,def:0,g:function(it){return it.ng?1:0},s:function(it,v){if(v) it.ng=1; else delete it.ng}},
    F_RAIL];
  var JYF=[F_JDRV].concat(JXF);
  var JSF=[F_JDRV].concat(JXF.filter(function(f){return f!==F_RAIL}));
  // the scope can draw up to 3 more channels of the same hub (yellow, blue, grey)
  function F_KC(j){return {k:'cs'+j,l:['Also show (yellow line)','Also show (blue line)','Also show (grey line)'][j],ch:[-1,0,1,2,3,4,5],lab:['Off','A','B','C','D','E','F'],only:true,def:-1,
    g:function(it){var v=(it.cs||[])[j];return v===undefined?-1:v%PER},
    s:function(it,v){var a=(it.cs||[]).slice(),hb=Math.floor(it.c/PER)*PER;a[j]=v<0?null:hb+v;a=a.filter(function(q,qi){return q!==null&&q!==undefined&&q!==it.c&&a.indexOf(q)===qi});if(a.length) it.cs=a; else delete it.cs}}}
  // a channel picker for the same hub as the widget's first channel
  function F_CHN(key,l,off){return {k:key,l:l,ch:(off?[-1]:[]).concat([0,1,2,3,4,5]),lab:(off?['Off']:[]).concat(['A','B','C','D','E','F']),only:true,def:off?-1:0,
    g:function(it){var v=it[key];return v===undefined||v<0?-1:v%PER},
    s:function(it,v){var hb=Math.floor((it.c||0)/PER)*PER;if(v<0) delete it[key]; else it[key]=hb+v}}}
  function F_CSN(j,l){return {k:'cs'+j,l:l,ch:[-1,0,1,2,3,4,5],lab:['Off','A','B','C','D','E','F'],only:true,def:-1,
    g:function(it){var v=(it.cs||[])[j];return v===undefined?-1:v%PER},
    s:function(it,v){var a=(it.cs||[]).slice(),hb=Math.floor(it.c/PER)*PER;a[j]=v<0?null:hb+v;a=a.filter(function(q,qi){return q!==null&&q!==undefined&&q!==it.c&&a.indexOf(q)===qi});if(a.length) it.cs=a; else delete it.cs}}}
  // turn-signal widget: pick the light channels that blink with it (stored on those channels)
  function F_IND(side,l){var la=side?4:3;return {k:'ind'+side,l:l,ch:[-1,0,1,2,3,4,5],lab:['Off','A','B','C','D','E','F'],only:true,def:-1,
    g:function(it){var hb=Math.floor(it.c/PER)*PER;for(var q=0;q<PER;q++){var cc=C.ch[hb+q];if(cc&&cc.kind==='light'&&cc.la===la&&cc.ls===it.c) return q}return -1},
    s:function(it,v){var hb=Math.floor(it.c/PER)*PER;for(var q=0;q<PER;q++){var cc=C.ch[hb+q];if(cc&&cc.la===la&&cc.ls===it.c) cc.la=0}
      if(v>=0&&hb+v!==it.c){var cl=C.ch[hb+v];cl.kind='light';cl.la=la;cl.ls=it.c;syncChannel(hb+v)}}}}
  var WSPEC={
    lx:{byT:{
      mx:{t:'LED matrix settings',f:[F_CHN('c','Drive channel'),F_CHN('d','Steering channel (arrows left/right)',true),
        {k:'ic',l:'Picture',ch:[0,1],lab:['Arrows (follow direction)','My icon'],only:true,def:0},
        {k:'px',l:'My icon (tap the dots to draw)',ed:true,mk:pxEditor,ch:[],dep:{k:'ic',v:1},g:function(it){return (it.px||LXPAT.up).slice()},s:function(it,v){if(it.ic) it.px=v.slice(); else delete it.px}},
        {k:'an',l:'Animation',ch:[0,1],lab:['Blink','Scroll (faster with more power)'],only:true,def:0}]},
      eq:{t:'LED bars settings',f:[F_CHN('c','Bar 1'),F_CSN(0,'Bar 2'),F_CSN(1,'Bar 3'),F_CSN(2,'Bar 4'),F_CSN(3,'Bar 5'),F_CSN(4,'Bar 6'),
        {k:'ow',l:'Direction',ch:[0,1],lab:['Both ways (reverse in blue)','Forward only'],only:true,def:0},
        {k:'mi',l:'Tap a bar',info:function(){return 'Tap a bar to mute its channel (the hub gets 0). Tap again to unmute. Mute ends when the app closes.'}}]},
      ts:{t:'Turn signal settings',f:[F_CHN('c','Steering channel'),{k:'th',l:'Blinks from',ch:[10,20,30],lab:['10%','20%','30%'],only:true,def:20},F_IND(0,'Left indicator light'),F_IND(1,'Right indicator light')]},
      gi:{t:'Gear LED settings',f:[F_CHN('c','Gear channel')]},
      lp:{t:'Light panel settings',f:[F_CHN('c','Light 1'),F_CSN(0,'Light 2'),F_CSN(1,'Light 3'),F_CSN(2,'Light 4'),
        {k:'pr',l:'Light program',ch:[0,1,2,3,4,5,6,7],lab:['Off','Chase','Bounce','Alternate','Police','All blink','Fill','Twinkle'],only:true,def:0},
        {k:'ps',l:'Program speed',ch:[1,2,3],lab:['Slow','Normal','Fast'],only:true,def:2,dep:{k:'pr',not:0}}]},
      tk:{t:'Message strip settings',f:[{k:'sp',l:'Scroll speed',ch:[1,2,3],lab:['Slow','Normal','Fast'],only:true,def:2}]}}},
    s:{t:'Slider settings',f:[F_INV,F_CAP,F_PC,F_PI,{k:'snap',l:'Snap to',ch:[0,5,10,25],lab:['Off','5%','10%','25%'],only:true,def:0},
      {k:'tm',l:'On release',ch:[0,1],lab:['Return to 0','Train (speed stays)'],only:true,def:0,g:function(it){return it.tm?1:0},s:function(it,v){if(v){it.tm=1;delete it.hold} else{delete it.tm;delete it.tr;delete it.tp}}},
      {k:'tr',l:'Train: change speed (full push)',ch:[20,40,80],lab:['20%/s','40%/s','80%/s'],only:true,def:40,dep:{k:'tm',v:1},g:function(it){return it.tr||40},s:function(it,v){if(v===40) delete it.tr; else it.tr=v}},
      {k:'tp',l:'Train: pause at 0 when reversing',ch:[0,1],lab:['Off','On'],only:true,def:1,dep:{k:'tm',v:1},g:function(it){return it.tp===0?0:1},s:function(it,v){if(v) delete it.tp; else it.tp=0}}]},
    m:{t:'Mix settings',f:[F_INV,F_CAP]},
    rs:{t:'Selector settings',f:[{k:'sm',l:'Mode',ch:[0,1],lab:['One channel per position','Scenes (several channels)'],only:true,def:0},
      {k:'p',l:'Output power',u:'%',min:5,max:100,st:5,ch:[25,50,75,100],def:100,dep:{k:'sm',v:0}},
      {k:'sc',l:'Scenes: power of each channel at each position',ed:true,mk:sceneEditor,ch:[],dep:{k:'sm',v:1},g:function(it){return rsScenes(it)},s:function(it,v){if(it.sm) it.sc=v.map(function(r){return r.slice()}); else delete it.sc}},
      {k:'ns',l:'Positions',ch:[4,6],only:true,def:6},
      {k:'hb',l:'Hub',ch:[0,1,2],lab:['Hub 1','Hub 2','Hub 3'],only:true,def:0,g:function(it){return it.hb||0},s:function(it,v){if(v) it.hb=v; else delete it.hb}},
      {k:'rt',l:'On/off ramp time (0 = instant)',u:'s',min:0,max:10,st:0.5,ch:[0,1,3,5],def:3}]},
    n:{t:'Dial settings',f:[F_INV,F_CAP,F_PC,F_PI,{k:'rt',l:'On/off ramp time (0 = instant)',u:'s',min:0,max:10,st:0.5,ch:[0,1,3,5],def:3},F_TH,{k:'ow',l:'Direction',ch:[0,1],lab:['Both ways','Forward only'],only:true,def:0},
      {k:'sw',l:'Swipe to other channels',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.sw?1:0},s:function(it,v){if(v) it.sw=1; else delete it.sw}},
      {k:'fn',l:'Turning',ch:[0,1],lab:['Normal','Fine (1 turn = 50%)'],only:true,def:0},
      {k:'tz',l:'Tap the centre to go to 0',ch:[1,0],lab:['On','Off'],only:true,def:1}]},
    g:{t:'Direction & limit',f:[F_INV,F_CAP]},
    lv:{t:'Direction & limit',f:[F_INV,F_CAP]},
    st:{t:'Steering wheel settings',f:[F_INV,F_CAP,F_PC,F_PI,{k:'ra',l:'Full lock at',ch:[90,180,270],lab:['90\u00b0','180\u00b0','270\u00b0'],only:true,def:180},
      {k:'hold',l:'On release',ch:[0,1],lab:['Return to centre','Stay'],only:true,def:0,g:function(it){return it.hold?1:0},s:function(it,v){if(v) it.hold=true; else delete it.hold}},
      {k:'gy',l:'Gyro (hold the wheel and tilt the phone)',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.gy?1:0},s:function(it,v){if(v) it.gy=1; else delete it.gy}},
      {k:'gs',l:'Gyro: tilt for full lock',ch:[0,30,45,60],lab:['Phone setting','High (30\u00b0)','Medium (45\u00b0)','Low (60\u00b0)'],only:true,def:0,g:function(it){return it.gs||0},s:function(it,v){if(v) it.gs=v; else delete it.gs}},
      {k:'gz',l:'Gyro: dead zone (hand shake is ignored)',only:true,ch:[0,3,5,8],lab:['Off','3\u00b0','5\u00b0','8\u00b0'],def:3,g:function(it){return it.gz===undefined?3:it.gz},s:function(it,v){if(v===3) delete it.gz; else it.gz=v}}]},
    dp:{t:'D-pad settings',f:[{k:'p',l:'Power',u:'%',min:10,max:100,st:5,ch:[40,70,100],def:70},
      {k:'m',l:'Drive mode',ch:[0,1],lab:['Tank (2 motors)','Car (drive + steer)'],only:true,def:0,g:function(it){return it.m==='car'?1:0},s:function(it,v){it.m=v?'car':'tank'}},
      {k:'rt',l:'Ramp time (0 = instant)',u:'s',min:0,max:3,st:0.1,ch:[0,0.3,1],def:0.3},
      {k:'tg',l:'Control',ch:[0,1],lab:['Hold to move','Tap to toggle'],only:true,def:0,g:function(it){return it.tg?1:0},s:function(it,v){if(v) it.tg=1; else delete it.tg}},
      F_LETGO,F_SWP]},
    b:{t:'Button settings',f:[{k:'p',l:'Turbo power',u:'%',min:30,max:100,st:5,ch:[50,75,100],def:100},
      {k:'bt',l:'Button type',ch:[0,1,2,3],lab:['Hold','Toggle','PingPong','Accelerator'],only:true,def:0,g:function(it){return ['','t','p','a'].indexOf(it.bt||'')},s:function(it,v){delete it.lock;if(v) it.bt=['','t','p','a'][v]; else delete it.bt;if(v!==3){delete it.ar;delete it.af}}},
      {k:'ar',l:'Accelerator: time to full power',ch:[0.5,1,2,3],lab:['0.5 s','1 s','2 s','3 s'],only:true,def:1,dep:{k:'bt',v:3},g:function(it){return it.ar||1},s:function(it,v){if(v===1) delete it.ar; else it.ar=v}},
      {k:'af',l:'Accelerator: time back to 0',ch:[0.5,1,2,0],lab:['0.5 s','1 s','2 s','Keep power'],only:true,def:1,dep:{k:'bt',v:3},g:function(it){return it.af===undefined?1:it.af},s:function(it,v){if(v===1) delete it.af; else it.af=v}}]},
    l:{t:'Light settings',f:[
      {k:'br',l:'Brightness',u:'%',ch:[25,50,75,100],only:true,def:100,g:function(it){return C.ch[it.c].bright||100},s:function(it,v){C.ch[it.c].bright=v;syncChannel(it.c)}},
      {k:'bl',l:'Blink',ch:[0,1,2,3,4],lab:['Steady','Slow','Fast','Pulse','Hazard'],only:true,def:0,g:function(it){return Math.max(0,['off','slow','fast','pulse','hazard'].indexOf(C.ch[it.c].blink||'off'))},s:function(it,v){C.ch[it.c].kind='light';C.ch[it.c].blink=['off','slow','fast','pulse','hazard'][v];syncChannel(it.c)}},
      {k:'la',l:'Turns on by itself',ch:[0,1,2,3,4],lab:['Off','Brake light','Reverse light','Left indicator','Right indicator'],only:true,def:0,g:function(it){return C.ch[it.c].la||0},s:function(it,v){C.ch[it.c].kind='light';C.ch[it.c].la=v}},
      {k:'ls',l:'Follows drive channel',ch:[0,1,2,3,4,5],lab:['A','B','C','D','E','F'],only:true,def:0,dep:{k:'la',not:0},g:function(it){return (C.ch[it.c].ls||0)%PER},s:function(it,v){C.ch[it.c].ls=Math.floor(it.c/PER)*PER+v}}]},
    t:{t:'Toggle settings',f:[{k:'p',l:'Power',u:'%',min:5,max:100,st:5,ch:[25,50,75,100]},F_INV,F_CAP]},
    f:{t:'Meter settings',f:[{k:'nd',l:'Style',ch:[0,1],lab:['LED ring','Needle (tachometer)'],only:true,def:0},{k:'tv',l:'Tachometer look',ch:[0,1,2,4,5],lab:['A Racing','B Twin ring','C Chrome','D Smooth arc','E Pro'],only:true,def:0,dep:{k:'nd',v:1}},F_SH,F_TH,{k:'ow',l:'Direction',ch:[0,1],lab:['Both ways','Forward only'],only:true,def:0}]},
    i:{t:'Meter settings',f:[F_SH,F_TH,{k:'ow',l:'Direction',ch:[0,1],lab:['Both ways','Forward only'],only:true,def:0},{k:'hz',l:'Bar layout',ch:[0,1],lab:['Vertical','Horizontal'],only:true,def:0},{k:'ls',l:'LED shape',ch:[0,1,2],lab:['Square','Round','Thin line'],only:true,def:0}]},
    k:{t:'Scope settings',f:[{k:'ws',l:'Time window',ch:[10,30,60],lab:['10 s','30 s','60 s'],only:true,def:10},F_KC(0),F_KC(1),F_KC(2),{k:'tg',l:'Target line',ch:[0,1],lab:['Off','On'],only:true,def:0},{k:'tv',l:'Target value',u:'%',min:-100,max:100,st:5,ch:[-80,-50,50,80,100],def:80}]},
    y:{t:'Ramp settings',f:[{k:'p',l:'Target power',u:'%',min:5,max:100,st:5,ch:[25,50,75,100]},{k:'d',l:'Ramp time',u:'s',min:1,max:30,st:1,ch:[2,4,6,10]},{k:'sc',l:'Show scope',ch:[0,1],lab:['Off','On'],only:true,def:0},F_INV,F_CAP]},
    w:{t:'Switch settings',f:[{k:'p',l:'Power',u:'%',min:5,max:100,st:5,ch:[25,50,75,100],def:100},
      {k:'mid',l:'Centre off position',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.mid?1:0},s:function(it,v){if(v) it.mid=1; else delete it.mid}},
      {k:'ra',l:'Reverse output A',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.ra?1:0},s:function(it,v){if(v) it.ra=1; else delete it.ra}},
      {k:'rb',l:'Reverse output B',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.rb?1:0},s:function(it,v){if(v) it.rb=1; else delete it.rb}}]},
    ps:{t:'Start / stop button settings',f:[{k:'hd',l:'Hold time before it switches',ch:[300,500,800,1200],lab:['0.3 s','0.5 s','0.8 s','1.2 s'],only:true,def:500},{k:'md',l:'What it controls',ch:[0,1],lab:['Hub link','Output only'],only:true,def:0}].concat('ABCDEF'.split('').map(function(c,j){return {k:'o'+j,l:'Output only: channel '+c,ch:[1,0],lab:['Stopped','Left running'],only:true,def:1,dep:{k:'md',v:1}}}))},
    j:{t:'Joystick settings',f:JSF},
    xy:{t:'XY pad settings',f:JYF},
    cam:{t:'Camera settings',f:[{k:'ts',l:'Start the camera',ch:[0,1],lab:['Automatically','When I tap it'],only:true,def:0},
      {k:'fr',l:'Camera',ch:[0,1],lab:['Rear','Front'],only:true,def:0},
      {k:'hu',l:'HUD',ch:[0,1,2],lab:['Full','Minimum','Off'],only:true,def:0},
      {k:'np',l:'Path lines',ch:[0,1],lab:['On','Off'],only:true,def:0},
      {k:'ct',l:'Picture',ch:[0,1],lab:['Fill','Fit'],only:true,def:0},
      {k:'q',l:'Video quality',ch:[480,720,1080],lab:['480p','720p','1080p'],only:true,def:720},
      {k:'nr',l:'Record and photo buttons',ch:[0,1],lab:['On','Off'],only:true,def:0}]},
    xf:{t:'Crossfader settings',f:[{k:'p',l:'Full power (top of the fader)',u:'%',min:10,max:100,st:5,ch:[50,80,100],def:100},
      {k:'md',l:'In the centre',ch:[0,1],lab:['Both channels at full power','Half power each'],only:true,def:0},
      {k:'rc',l:'Reverse the left side',ch:[0,1],lab:['Off','On'],only:true,def:0},{k:'rd',l:'Reverse the right side',ch:[0,1],lab:['Off','On'],only:true,def:0},
      {k:'xi',l:'How to use',info:function(){return 'Push the fader on the left up to run, pull it down to stop. Slide the knob to share the power, or tap C, 50 or D. \u21c4 reverses a side. Double-tap the knob to go back to the centre.'}}]},
    sw:{t:'Swing angle settings',f:[{k:'inf',l:'Limits',ch:[0,1],lab:['Left and right limits','No limit (turns 360\u00b0)'],only:true,def:0},
      {k:'lo',l:'Left limit',u:'\u00b0',min:-180,max:0,st:5,ch:[-180,-150,-90],def:-150,dep:{k:'inf',v:0}},{k:'hi',l:'Right limit',u:'\u00b0',min:0,max:180,st:5,ch:[90,150,180],def:150,dep:{k:'inf',v:0}},
      {k:'sz',l:'Slow down before the limit',u:'\u00b0',min:0,max:60,st:5,ch:[0,20,40],def:20,dep:{k:'inf',v:0}},
      {k:'dps',l:'Speed at full power',ed:true,g:function(it){return it.dps||30},s:function(it,v){if(v>0) it.dps=v},mk:function(get,set){return swCalMk(get,set)}},
      {k:'rv',l:'Direction',ch:[0,1],lab:['Normal','Reversed'],only:true,def:0}]},
    ro:{t:'Rotor settings',f:[{k:'bs',l:'Style',ch:[2,1],lab:['Jet turbine','Boat propeller'],only:true,def:2},{k:'n',l:'Blades',ch:[2,3,5],lab:['2','3','5'],only:true,def:3,dep:{k:'bs',v:1}}]},
    a:{t:'Auto-stop settings',f:[{k:'s',l:'Stop after',u:'s',min:1,max:300,st:1,ch:[5,10,20,30,60]}]},
    z:{t:'Timer settings',f:[{k:'a',l:'Alert after (0 = off)',u:'min',min:0,max:240,st:1,ch:[0,5,10,15,20,30]}]}
  };
  // channel fields shown in the widget settings of slider / steering / dial (stored on the channel, not the widget)
  var F_TRIM={k:'trimv',l:'Trim (runs straight)',u:'%',min:-20,max:20,st:1,ch:[-5,0,5],def:0,g:function(it){return C.ch[it.c].trim||0},s:function(it,v){C.ch[it.c].trim=v}};
  var F_TB={k:'tb',l:'Trim buttons on the widget',ch:[0,1],lab:['Off','On'],only:true,def:0,g:function(it){return it.tb?1:0},s:function(it,v){if(v) it.tb=1; else delete it.tb}};
  var F_CURVE={k:'cvv',l:'Response curve',ed:true,ch:[],g:function(it){return (C.ch[it.c].cv||[25,50,75]).slice()},s:function(it,v){C.ch[it.c].cv=v}};
  var F_OFF={k:'offv',l:'Start power (channel)',u:'%',min:0,max:50,st:1,ch:[0,5,10,20],def:0,g:function(it){return C.ch[it.c].off||0},s:function(it,v){C.ch[it.c].off=v}};
  // read-only: how the hub value is made from the widget value, with this channel's settings
  var F_WHY={k:'why',l:'How the hub value is made',info:function(it){
    var c=C.ch[it.c],p=[];
    p.push('curve '+cvName(c.cv||[25,50,75]));
    if(c.off) p.push('start power +'+c.off+'%');
    if(c.max<100) p.push('max '+c.max+'%');
    if(C.limit<100) p.push('drive mode '+C.limit+'%');
    if(c.trim) p.push('trim '+(c.trim>0?'+':'')+c.trim+'%');
    var ex=Math.max(-100,Math.min(100,Math.round(goalOfAt(it.c,75))));
    return tagOf(it.c)+': '+p.join(' \u00b7 ')+'. Example: 75 \u2192 hub '+ex+'.';
  }};
  var F_DET={k:'det',l:'Slider ticks (a short vibration as you drag past a mark)',ch:[0,1,2,3],lab:['Off','0 only','0 · 50 · 100','Every 25'],only:true,def:2,g:function(it){return detOf(it)},s:function(it,v){if(v===2) delete it.det; else it.det=v},pv:function(o){detTick(0,0,{det:o.det,dts:o.dts},o.det!==0)}};
  var F_DTS={k:'dts',l:'Tick strength',ch:[0,1,2],lab:['Light','Medium','Strong'],only:true,def:1,g:function(it){return it.dts!=null?it.dts:1},s:function(it,v){if(v===1) delete it.dts; else it.dts=v},pv:function(o){detTick(0,0,{det:o.det,dts:o.dts},o.det!==0)}};
  ['s','st','n'].forEach(function(k){if(WSPEC[k]) WSPEC[k].f=WSPEC[k].f.concat([F_CURVE,F_OFF,F_TRIM,F_TB,F_WHY])});
  if(WSPEC.s) WSPEC.s.f=WSPEC.s.f.concat([F_DET,F_DTS]);
  function wsEdit(it){
    var sp=WSPEC[it.k];if(sp&&sp.byT) sp=sp.byT[it.t];if(!sp) return;
    var old=document.getElementById('gEdit');if(old) old.remove();
    var ov=document.createElement('div');ov.id='gEdit';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox';ov.appendChild(bx);
    function mk(tag,txt,cls){var e=document.createElement(tag);if(txt) e.textContent=txt;if(cls) e.className=cls;return e}
    bx.appendChild(mk('h3',sp.t));
    // the widget's channels: tap one to pick from the named list (the change is made at once)
    var CR=it.k==='lx'?[]:chRoles(it);
    if(CR.length){
      var cbx=mk('div','','wsf ws-ch');cbx.appendChild(mk('span',CR.length>1?'Channels':'Channel','wsl'));
      CR.forEach(function(r){
        var v=chGet(it,r.k),b=mk('button','','btn ws-chb');b.type='button';
        if(CR.length>1) b.appendChild(mk('span',r.l,'ws-chl'));
        b.appendChild(mk('i',v>=0?tagOf(v):'\u2013','bdw-chip'));b.appendChild(mk('span',v>=0?C.ch[v].name:'None','ws-chn'));var ce=mk('em','','ws-chv');ce.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';b.appendChild(ce);
        b.addEventListener('click',function(){chList(it,r.k,function(nv){chApply(it,r.k,nv,function(){ov.remove();wsEdit(it)})})});
        cbx.appendChild(b);
      });
      bx.appendChild(cbx);
    }
    var vals={}, ins={}, boxes={};
    // a field with dep:{k,v} is only shown while another field has that value
    function refreshDep(){sp.f.forEach(function(f){if(f.dep&&boxes[f.k]) boxes[f.k].hidden=f.dep.not!==undefined?vals[f.dep.k]===f.dep.not:vals[f.dep.k]!==f.dep.v})}
    function dec(f){return f.st&&f.st<1?1:0}
    function clampF(f,v){v=+v;if(!isFinite(v)) return null;if(f.only) return v;v=Math.max(f.min,Math.min(f.max,v));return dec(f)?Math.round(v*10)/10:Math.round(v)}
    sp.f.forEach(function(f){
      if(f.info){var ib=mk('div','','wsf wsinfo');ib.appendChild(mk('span',f.l,'wsl'));var it2=mk('div',f.info(it),'wsinfo-t');ib.appendChild(it2);bx.appendChild(ib);boxes[f.k]=ib;ib.refresh=function(){it2.textContent=f.info(it)};return}
      if(f.ed){
        vals[f.k]=f.g(it);var ebox=mk('div','','wsf');ebox.appendChild(mk('span',f.l,'wsl'));
        ebox.appendChild((f.mk||cvEditor)(function(){return vals[f.k]},function(p){vals[f.k]=p}));
        bx.appendChild(ebox);boxes[f.k]=ebox;return;
      }
      var cur0=f.g?f.g(it):it[f.k];
      vals[f.k]=cur0!==undefined?cur0:(f.def!==undefined?f.def:f.ch[1]);
      var box=mk('div','','wsf');
      box.appendChild(mk('span',f.l,'wsl'));
      var rw=mk('div','','wsr');if(f.only) rw.hidden=true;
      var mn=mk('button','\u2212','btn wsb'),pl=mk('button','+','btn wsb');mn.type=pl.type='button';
      mn.setAttribute('aria-label','Decrease');pl.setAttribute('aria-label','Increase');
      var inp=document.createElement('input');inp.type='number';inp.className='txt wsi';inp.min=String(f.min);inp.max=String(f.max);inp.step=String(f.st);inp.inputMode='decimal';
      var un=mk('em',f.u);
      function set(v,fromInp){
        var c=clampF(f,v);if(c===null) return;
        vals[f.k]=c;if(!fromInp) inp.value=String(c);refreshDep();
        [].forEach.call(chips.children,function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-v')===c))});
      }
      mn.addEventListener('click',function(){set(vals[f.k]-f.st)});
      pl.addEventListener('click',function(){set(vals[f.k]+f.st)});
      inp.addEventListener('input',function(){set(inp.value,true)});
      inp.addEventListener('blur',function(){inp.value=String(vals[f.k])});
      rw.appendChild(mn);rw.appendChild(inp);rw.appendChild(un);rw.appendChild(pl);
      var chips=mk('div','','wsc');
      f.ch.forEach(function(v){var b=mk('button',f.lab?f.lab[f.ch.indexOf(v)]:(v===0?'Off':String(v)+(f.u==='%'?'%':'')),'btn');b.type='button';b.setAttribute('data-v',String(v));b.addEventListener('click',function(){set(v);if(f.pv) f.pv(vals)});chips.appendChild(b)});
      box.appendChild(rw);box.appendChild(chips);bx.appendChild(box);
      ins[f.k]=inp;boxes[f.k]=box;set(vals[f.k]);
    });
    refreshDep();
    var act=mk('div','','gact');
    var sv=mk('button','Save','btn'),cn=mk('button','Cancel','btn');sv.type=cn.type='button';sv.setAttribute('aria-pressed','true');
    sv.addEventListener('click',function(){
      var sc0=!!it.sc, hz0=!!it.hz;
      sp.f.forEach(function(f){
        if(f.info) return;
        var v=vals[f.k];
        if(f.s) f.s(it,v);
        else if(f.def!==undefined&&v===f.def) delete it[f.k];
        else it[f.k]=v;
      });
      if(it.k==='z') SESS.warned=false;
      if(it.k==='a') AUTOT[it.c]=0;
      if(it.k==='y'&&sc0!==!!it.sc&&dashOn()) dashRefit(it);
      if(it.k==='i'&&hz0!==!!it.hz&&dashOn()) dashRefit(it);
      save();ov.remove();syncBoard();
    });
    cn.addEventListener('click',function(){ov.remove()});cn.classList.add('win-old');
    act.appendChild(sv);act.appendChild(cn);bx.appendChild(act);winX(bx,function(){ov.remove()});
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);
  }
  function gearEdit(it){
    var old=document.getElementById('gEdit');if(old) old.remove();
    var rv=it.gr===undefined?-50:it.gr, fw=(it.gf&&it.gf.length?it.gf:[35,65,100]).slice();
    var ov=document.createElement('div');ov.id='gEdit';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox';ov.appendChild(bx);
    function mk(tag,txt,cls){var e=document.createElement(tag);if(txt) e.textContent=txt;if(cls) e.className=cls;return e}
    function row(lbl,val,min,max){
      var r=mk('label','', 'grow');r.appendChild(mk('span',lbl));
      var i=document.createElement('input');i.type='number';i.min=String(min);i.max=String(max);i.step='5';i.inputMode='numeric';i.value=String(val);i.className='txt';
      var mn=mk('button','\u2212','btn wsb'),pl=mk('button','+','btn wsb');mn.type=pl.type='button';
      mn.setAttribute('aria-label','Decrease');pl.setAttribute('aria-label','Increase');
      var bump=function(d){var n=Math.round(+i.value);if(!isFinite(n)||i.value==='') n=0;i.value=String(Math.max(min,Math.min(max,n+d)))};
      mn.addEventListener('click',function(){bump(-5)});pl.addEventListener('click',function(){bump(5)});
      r.appendChild(mn);r.appendChild(i);r.appendChild(mk('em','%'));r.appendChild(pl);return {r:r,i:i};
    }
    var rows=[];
    function build(){
      bx.textContent='';
      bx.appendChild(mk('h3','Gear settings'));
      rows=[];
      var r0=row('R (reverse)',rv,-100,0);rows.push(r0);bx.appendChild(r0.r);
      fw.forEach(function(v,i){var r=row('Gear '+(i+1),v,1,100);rows.push(r);bx.appendChild(r.r)});
      var act=mk('div','', 'gact');
      var add=mk('button','Add gear','btn'),rm=mk('button','Remove gear','btn');
      add.type=rm.type='button';
      add.disabled=fw.length>=5;rm.disabled=fw.length<=1;
      add.addEventListener('click',function(){grab();fw.push(Math.min(100,(fw[fw.length-1]||0)+10));build()});
      rm.addEventListener('click',function(){grab();fw.pop();build()});
      act.appendChild(add);act.appendChild(rm);bx.appendChild(act);
      var more=mk('button','Direction & limit','btn');more.type='button';
      more.addEventListener('click',function(){grab();it.gr=rv;it.gf=fw.slice();save();ov.remove();wsEdit(it)});
      bx.appendChild(more);
      var act2=mk('div','', 'gact');
      var sv=mk('button','Save','btn'),cn=mk('button','Cancel','btn');
      sv.type=cn.type='button';sv.setAttribute('aria-pressed','true');
      sv.addEventListener('click',function(){grab();it.gr=rv;it.gf=fw.slice();save();ov.remove();syncBoard()});
      cn.addEventListener('click',function(){ov.remove()});
      act2.appendChild(sv);act2.appendChild(cn);bx.appendChild(act2);
    }
    function num(i,a,b,d){var n=Math.round(+i.value);return isFinite(n)&&i.value!==''?Math.max(a,Math.min(b,n)):d}
    function grab(){rv=num(rows[0].i,-100,0,rv);fw=fw.map(function(v,i){return num(rows[i+1].i,1,100,v)})}
    build();
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);
  }
  var SESS={ms:0,last:0,warned:false};
  function fmtSess(ms){var t=Math.floor(ms/1000),h=Math.floor(t/3600),m=Math.floor(t/60)%60,sc=t%60,z=function(n){return n<10?'0'+n:''+n};return (h?h+':':'')+z(m)+':'+z(sc)}
  function sessReset(){SESS.ms=0;SESS.warned=false;SESS.last=performance.now()}
  function sessTick(){
    var now=performance.now(), dt=now-(SESS.last||now);SESS.last=now;
    if(!S.connected) return;
    SESS.ms+=Math.min(dt,2000);
    if(C.st){C.st.ms+=Math.min(dt,2000);C.st.last=Date.now();if(now-(SESS.sv||0)>20000){SESS.sv=now;save()}}
    var al=0;(C.board||[]).forEach(function(o){if(o.k==='z'&&o.a) al=al?Math.min(al,o.a):o.a});
    if(al&&!SESS.warned&&SESS.ms>=al*60000){SESS.warned=true;toast('Session '+al+' min. Check motors and battery.',6000);feedback('warn')}
    if(typeof paintBoard==='function'&&C.board&&C.board.some(function(o){return o.k==='z'})) paintBoard();
  }
  setInterval(sessTick,500);
  // Slider minimum / maximum only limit the channel's own slider, never other widgets (selector, dial, joystick ...)
  // slider detents: a short tick when a slider you are dragging passes 0, 50 or 100
  var DETM=[[],[0],[-100,-50,0,50,100],[-100,-75,-50,-25,0,25,50,75,100]];
  // set per slider widget (its settings: Slider ticks, Tick strength); default 0 · 50 · 100, medium
  function detOf(it){return it&&it.det!=null?it.det:2}
  function detTick(a,b,it,force){
    var m=DETM[detOf(it)]||[],kd=['drag','dial','drop'][it&&it.dts!=null?it.dts:1];
    if(store.prefs.haptic===false) return;
    var hit=force;
    if(!hit){if(!m.length||a===b||Math.abs(b-a)>40) return;for(var k=0;k<m.length;k++){var x=m[k];if((a<x&&b>=x)||(a>x&&b<=x)){hit=true;break}}}
    if(!hit) return;
    if(NB&&NB.haptic){try{NB.haptic(kd)}catch(_){}}else if(navigator.vibrate){try{navigator.vibrate({drag:8,dial:15,drop:22}[kd]||15)}catch(_){}}
  }
  function setT(i,v,fromUI,force){
    if(runBlk&&runBlk[i]&&!force){ if(v===0||S.estop) runBlk[i]=false; else return }
    if(S.estop) v=0; else if(S.play&&!force) return;
    var nv0=clamp(Math.round(v),-100,100)||0;crzLatch(i,rt.t[i],nv0);
    if(fromUI){var lmv=Math.min(100,C.limit||100),atl=Math.abs(nv0)>=lmv;if(atl&&Math.abs(rt.t[i])<lmv) mk6Hap('limit')}
    rt.t[i]=nv0;
    if(!refs[i]) return;
    if(!fromUI||S.estop) refs[i].rng.value=rt.t[i];
    refs[i].val.textContent=fmt(rt.t[i]);
    if(refs[i].preB) refs[i].preB.forEach(function(b){b.classList.toggle('on',+b.dataset.v===rt.t[i])});
    if(refs[i].hRev){refs[i].hRev.classList.toggle('on',rt.t[i]<0);refs[i].hFwd.classList.toggle('on',rt.t[i]>0)}
  }
  function unlockCh(i){
    var r=refs[i];
    if(r&&r.hRev){r.hRev.classList.remove('on');r.hFwd.classList.remove('on')}
    if(r&&r.locked){r.locked=false;r.lock.setAttribute('aria-pressed','false');r.lock.textContent='Lock'}
  }
  function zeroAll(){
    for(var u=0;u<NMAX;u++){unlockCh(u);if(runBlk)runBlk[u]=false}
    for(var i=0;i<NMAX;i++){rt.t[i]=0;rt.o[i]=0;if(refs[i]){refs[i].rng.value=0;refs[i].val.textContent='0'}}
  }
  function buildChannel(i){
    var el=document.createElement('article');el.className='ch';
    el.innerHTML='<div class="ch-head"><span class="tag"></span><input class="name" maxlength="16" aria-label="Channel name"><button class="btn inv" type="button" aria-pressed="false">Reverse</button></div>'+
      '<div class="track"><div class="fill"></div><input class="pwr" type="range" min="-100" max="100" step="1" value="0" aria-label="Channel power"><button class="stp dec" type="button" aria-label="Decrease 5%"></button><button class="stp inc" type="button" aria-label="Increase 5%"></button></div>'+
      '<div class="pre" role="group" aria-label="Quick values"><button class="btn" type="button" data-v="-100">\u2212100</button><button class="btn" type="button" data-v="-50">\u221250</button><button class="btn" type="button" data-v="0">0</button><button class="btn" type="button" data-v="50">+50</button><button class="btn" type="button" data-v="100">+100</button></div>'+
      '<div class="holds" hidden><button class="hold rev" type="button">Reverse</button><button class="hold fwd" type="button">Forward</button></div>'+
      '<div class="lights" hidden>'+
        '<label><span class="set-top"><span>Brightness</span><output class="ltOut">100%</output></span><input class="lt-bright" type="range" min="0" max="100" step="5"></label>'+
        '<label>Blink<select class="lt-blink"><option value="off">Steady</option><option value="slow">Slow blink</option><option value="fast">Fast blink</option><option value="pulse">Pulse</option><option value="hazard">Hazard</option></select></label></div>'+
      '<div class="ch-foot"><span class="meter-wrap" aria-hidden="true"><span class="meter"></span><span class="ar"></span></span><output class="val">0</output><span class="sent">out 0</span><button class="btn stop" type="button">Stop</button><button class="btn lock" type="button" aria-pressed="false">Lock</button><button class="lt-on" type="button" role="switch" aria-checked="false" aria-label="Light" hidden>Off</button></div>'+
      '<details class="adv"><summary>Channel settings</summary><div class="adv-grid">'+
        '<label><span class="set-top"><span>Maximum power</span><output class="maxOut"></output></span><input class="max" type="range" min="10" max="100" step="5"></label>'+
        '<label><span class="set-top"><span>Reverse top speed</span><output class="rmaxOut"></output></span><input class="rmax" type="range" min="10" max="105" step="5"></label>'+
        '<label><span class="set-top"><span>Acceleration smoothing</span><output class="rmpOut"></output></span><input class="rmp" type="range" min="0" max="105" step="5"></label>'+
        '<div class="hmbox" hidden><label><span class="set-top"><span>Smart motor mode (H-hub)</span></span><select class="hm"><option value="0">Normal (speed)</option><option value="1">Servo (position)</option><option value="2">End stops</option></select></label>'+
        '<div class="hmrow"><label><span class="set-top"><span class="hmal">From (°)</span></span><input class="ha txt" type="number" min="-3600" max="3600" step="5" inputmode="numeric"></label>'+
        '<label><span class="set-top"><span class="hmbl">To (°)</span></span><input class="hb txt" type="number" min="-3600" max="3600" step="5" inputmode="numeric"></label></div>'+
        '<label class="hsl"><span class="set-top"><span>Servo speed</span><output class="hsOut"></output></span><input class="hs" type="range" min="5" max="100" step="5"></label></div>'+
        '<label><span class="set-top"><span>Start power</span><output class="offOut"></output></span><input class="off" type="range" min="0" max="50" step="5"></label>'+

        '<div class="seg stpseg" role="group" aria-label="Step size of the arrows"><button class="btn st1" type="button" aria-pressed="false">Step 1</button><button class="btn st5" type="button" aria-pressed="true">Step 5</button><button class="btn st10" type="button" aria-pressed="false">Step 10</button></div>'+
        '<div class="cvslot"><span class="set-top"><span>Response curve</span></span></div>'+
        '<div class="seg" role="group" aria-label="Control type"><button class="btn kS" type="button" aria-pressed="true">Slider</button><button class="btn kH" type="button" aria-pressed="false">Hold</button><button class="btn kL" type="button" aria-pressed="false">Light</button></div>'+
      '</div></details>';
    wrap.insertBefore(el,groups[((i/PER)|0)+1]||null);
    var r={el:el,tag:$('.tag',el),name:$('.name',el),inv:$('.inv',el),track:$('.track',el),fill:$('.fill',el),rng:$('.pwr',el),
      holds:$('.holds',el),hRev:$('.hold.rev',el),hFwd:$('.hold.fwd',el),val:$('.val',el),mw:$('.meter-wrap',el),meter:$('.meter',el),sent:$('.sent',el),
      lock:$('.lock',el),max:$('.max',el),maxOut:$('.maxOut',el),rmax:$('.rmax',el),rmaxOut:$('.rmaxOut',el),rmp:$('.rmp',el),rmpOut:$('.rmpOut',el),hmbox:$('.hmbox',el),hm:$('.hm',el),ha:$('.ha',el),hb:$('.hb',el),hs:$('.hs',el),hsOut:$('.hsOut',el),off:$('.off',el),offOut:$('.offOut',el),cvslot:$('.cvslot',el),
      pre:$('.pre',el),preB:[].slice.call(el.querySelectorAll('.pre .btn')),st1:$('.st1',el),st5:$('.st5',el),st10:$('.st10',el),
      kS:$('.kS',el),kH:$('.kH',el),kL:$('.kL',el),lights:$('.lights',el),ltOn:$('.lt-on',el),ltB:$('.lt-bright',el),ltOut:$('.ltOut',el),ltBl:$('.lt-blink',el)};
    refs[i]=r;

    r.rng.addEventListener('input',function(){
      var v=+r.rng.value;
      setT(i,v,true);
      if(+r.rng.value!==rt.t[i]) r.rng.value=rt.t[i];
    });
    r.preB.forEach(function(b){b.addEventListener('click',function(){
      if(S.estop||S.play||r.locked) return;
      setT(i,+b.dataset.v,false);
    })});
    (function(){
      var tm=0,rp=0;
      function step(d){
        if(S.estop||S.play||r.locked) return;
        var sp=C.ch[i].stp||5;
        var v=Math.max(-100,Math.min(100,Math.round((rt.t[i]+(d<0?-sp:sp))/sp)*sp));
        setT(i,v,false);
      }
      function stop(){clearTimeout(tm);clearInterval(rp);tm=0;rp=0}
      [['.dec',-5],['.inc',5]].forEach(function(q){
        var b=$(q[0],el);
        b.addEventListener('pointerdown',function(e){
          e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}
          stop();step(q[1]);tm=setTimeout(function(){rp=setInterval(function(){step(q[1])},120)},420);
        });
        ['pointerup','pointercancel','lostpointercapture','blur'].forEach(function(ev){b.addEventListener(ev,stop)});
        b.addEventListener('contextmenu',function(e){e.preventDefault()});
      });
    })();
    var rel=function(){ if(C.spring&&!S.play&&!r.locked){r.rng.value=0;setT(i,0,true)} };
    r.rng.addEventListener('pointerup',rel);
    r.rng.addEventListener('pointercancel',rel);
    r.lock.addEventListener('click',function(){
      if(S.estop||S.play) return;
      r.locked=!r.locked;
      r.lock.setAttribute('aria-pressed',String(r.locked));
      r.lock.textContent=r.locked?'Locked':'Lock';
      if(!r.locked&&(C.spring||C.ch[i].kind==='hold')){r.rng.value=0;setT(i,0,true)}
    });
    $('.stop',el).addEventListener('click',function(){
      if(S.play) return;
      unlockCh(i);
      r.rng.value=0;setT(i,0,true);rt.o[i]=0;last=null;
    });

    [r.hRev,r.hFwd].forEach(function(btn,k){
      var dir=k?1:-1, down=false;
      function press(){ if(down)return; down=true; btn.classList.add('on'); setT(i,dir*100,false); }
      function lift(){ if(!down)return; down=false; if(r.locked) return; btn.classList.remove('on'); setT(i,0,false); }
      btn.addEventListener('pointerdown',function(e){
        e.preventDefault();
        try{btn.setPointerCapture(e.pointerId)}catch(_){}
        press();
      });
      btn.addEventListener('pointerup',lift);
      btn.addEventListener('pointercancel',lift);
      btn.addEventListener('lostpointercapture',lift);
      btn.addEventListener('contextmenu',function(e){e.preventDefault()});
      btn.addEventListener('keydown',function(e){ if(e.key===' '||e.key==='Enter'){e.preventDefault();press()} });
      btn.addEventListener('keyup',function(e){ if(e.key===' '||e.key==='Enter'){e.preventDefault();lift()} });
      btn.addEventListener('blur',lift);
    });

    r.inv.addEventListener('click',function(){C.ch[i].inv=!C.ch[i].inv;r.inv.setAttribute('aria-pressed',String(C.ch[i].inv));save()});
    r.name.addEventListener('input',function(){C.ch[i].name=r.name.value;syncSticks()});
    r.name.addEventListener('change',save);
    r.max.addEventListener('input',function(){C.ch[i].max=+r.max.value;r.maxOut.textContent=C.ch[i].max+'%';drawCurve(i)});
    r.max.addEventListener('change',save);
    function rmaxTxt(){var v=C.ch[i].rmax;r.rmaxOut.textContent=v?v+'%':(MS?tr2('Same as forward'):'Same as forward')}
    function rmpTxt(){var v=C.ch[i].rmp;r.rmpOut.textContent=v>=0?String(v):(MS?tr2('Same as all outputs'):'Same as all outputs')}
    r.rmax.addEventListener('input',function(){var v=+r.rmax.value;C.ch[i].rmax=v>100?0:v;rmaxTxt()});
    r.rmax.addEventListener('change',save);
    r.rmp.addEventListener('input',function(){var v=+r.rmp.value;C.ch[i].rmp=v>100?-1:v;rmpTxt()});
    r.rmp.addEventListener('change',save);
    r.rmaxT=rmaxTxt;r.rmpT=rmpTxt;
    function hmSync(){var c=C.ch[i];r.hmbox.querySelector('.hmrow').hidden=c.hm===0;r.hmbox.querySelector('.hsl').hidden=c.hm!==1;r.hsOut.textContent=c.hs+'%'}
    r.hm.addEventListener('change',function(){C.ch[i].hm=+r.hm.value;hmSync();save()});
    r.ha.addEventListener('change',function(){C.ch[i].ha=Math.max(-3600,Math.min(3600,Math.round(+r.ha.value||0)));r.ha.value=C.ch[i].ha;save()});
    r.hb.addEventListener('change',function(){C.ch[i].hb=Math.max(-3600,Math.min(3600,Math.round(+r.hb.value||0)));r.hb.value=C.ch[i].hb;save()});
    r.hs.addEventListener('input',function(){C.ch[i].hs=+r.hs.value;hmSync()});
    r.hs.addEventListener('change',save);
    r.hmS=hmSync;
    r.off.addEventListener('input',function(){C.ch[i].off=+r.off.value;r.offOut.textContent=C.ch[i].off+'%';drawCurve(i)});
    r.off.addEventListener('change',save);
    r.cve=cvEditor(function(){return C.ch[i].cv},function(p){C.ch[i].cv=p;clearTimeout(r.cvT);r.cvT=setTimeout(save,300)});r.cvslot.appendChild(r.cve);
    [[r.st1,1],[r.st5,5],[r.st10,10]].forEach(function(q){q[0].addEventListener('click',function(){C.ch[i].stp=q[1];syncChannel(i);save()})});
    function setKind(k){C.ch[i].kind=k;r.rng.value=0;setT(i,0,true);syncChannel(i);save()}
    r.kS.addEventListener('click',function(){setKind('slider')});
    r.kL.addEventListener('click',function(){setKind('light')});
    r.ltOn.addEventListener('click',function(){if(S.estop||S.play) return;setT(i,rt.t[i]>0?0:(C.ch[i].bright||100),false)});
    r.ltB.addEventListener('input',function(){C.ch[i].bright=+r.ltB.value;r.ltOut.textContent=C.ch[i].bright+'%';if(rt.t[i]>0) setT(i,C.ch[i].bright,false)});
    r.ltB.addEventListener('change',save);
    r.ltBl.addEventListener('change',function(){C.ch[i].blink=r.ltBl.value;save()});
    r.kH.addEventListener('click',function(){setKind('hold')});
  }
  // channel cards are built per hub: hub 1 now, hubs 2 and 3 only when they are switched on (a lighter page)
  for(var gs=0;gs<3;gs++){var g=document.createElement('div');g.className='grp';g.hidden=true;wrap.appendChild(g);groups.push(g)}
  function chGrp(s){if(refs[s*PER]) return;for(var gj=0;gj<PER;gj++) buildChannel(s*PER+gj);if(C&&C.ch) for(var gk=0;gk<PER;gk++) syncChannel(s*PER+gk)}
  function chRef(i){chGrp((i/PER)|0);return refs[i]}
  chGrp(0);

  function drawCurve(i){if(refs[i]&&refs[i].cve) refs[i].cve.redraw()}
  function syncChannel(i){
    var c=C.ch[i], r=refs[i], hold=c.kind==='hold', light=c.kind==='light';
    if(!r) return;
    r.tag.textContent=tagOf(i);
    r.name.value=c.name;
    r.name.setAttribute('aria-label','Name of channel '+tagOf(i));
    r.rng.setAttribute('aria-label','Power of channel '+tagOf(i));
    r.inv.setAttribute('aria-pressed',String(c.inv));
    r.max.value=c.max;r.maxOut.textContent=c.max+'%';
    r.rmax.value=c.rmax||105;r.rmp.value=c.rmp>=0?c.rmp:105;if(r.rmaxT){r.rmaxT();r.rmpT()}
    r.hmbox.hidden=!(isHall((i/PER)|0)&&!light);r.hm.value=String(c.hm||0);r.ha.value=c.ha;r.hb.value=c.hb;r.hs.value=c.hs;if(r.hmS) r.hmS();
    r.off.value=c.off;r.offOut.textContent=c.off+'%';
    r.track.hidden=hold||light;r.holds.hidden=!hold;r.lights.hidden=!light;r.lock.hidden=light;r.inv.hidden=light;r.ltOn.hidden=!light;
    r.kS.setAttribute('aria-pressed',String(!hold&&!light));
    r.kH.setAttribute('aria-pressed',String(hold));
    r.kL.setAttribute('aria-pressed',String(light));
    r.ltB.value=c.bright;r.ltOut.textContent=c.bright+'%';r.ltBl.value=c.blink;
    r.pre.hidden=hold||light;
    r.st1.setAttribute('aria-pressed',String(c.stp===1));r.st5.setAttribute('aria-pressed',String(c.stp===5));r.st10.setAttribute('aria-pressed',String(c.stp===10));
    var sdec=$('.dec',r.el),sinc=$('.inc',r.el);sdec.setAttribute('aria-label','Decrease '+c.stp+'%');sinc.setAttribute('aria-label','Increase '+c.stp+'%');
    drawCurve(i);
    // Settings that only make sense for a slider are hidden for Hold and Light (Hold still uses Maximum power)
    var sl=!hold&&!light;
    [[r.max,!light],[r.off,sl]].forEach(function(q){var lb=q[0].closest('label');if(lb) lb.hidden=!q[1]});
    r.st1.parentNode.hidden=!sl;
    r.cvslot.hidden=!sl;
  }

  /* ---------- Sticks ---------- */
  var TILT={g:[0,0],has:false,zero:null,ang:null,deg:0}, BD_TILT={cur:null};
  window.onTilt=function(x,y,ang){TILT.g=[+x||0,+y||0];TILT.has=true;TILT.ang=ang;};
  function gyroAny(){return !!(C.board&&C.board.some(function(o){return o.k==='st'&&o.gy}))}
  function tiltNative(){ if(NB&&NB.tilt){try{NB.tilt(!!((C.tilt&&C.tilt.on)||gyroAny()))}catch(e){}} }
  if(typeof window.addEventListener==='function'){
    window.addEventListener('devicemotion',function(e){
      var a=e&&e.accelerationIncludingGravity;
      if(!a||a.x==null||a.y==null) return;
      TILT.g=[a.x,a.y];TILT.has=true;
    },{passive:true});
  }
  function tiltAngle(){
    var ang=0;
    if(TILT.ang!==null&&TILT.ang!==undefined) ang=+TILT.ang;
    else try{ang=(typeof screen!=='undefined'&&screen.orientation&&screen.orientation.angle)||window.orientation||0}catch(e){}
    ang=((ang%360)+360)%360;
    var gx=TILT.g[0], gy=TILT.g[1], sx, sy;
    if(ang===90){sx=gy;sy=-gx}else if(ang===180){sx=-gx;sy=-gy}else if(ang===270){sx=-gy;sy=gx}else{sx=gx;sy=gy}
    if(Math.hypot(sx,sy)<3) return null;
    return Math.atan2(sx,sy)*180/Math.PI;
  }
  function tiltActive(){return !!(C.tilt&&C.tilt.on&&TILT.has)}
  function tiltVal(sn,dz){
    var a=tiltAngle();
    if(a===null) return 0;
    if(C.tilt.c0!=null) TILT.zero=C.tilt.c0;else if(TILT.zero===null) TILT.zero=a;
    var d=a-TILT.zero;
    while(d>180) d-=360;
    while(d<-180) d+=360;
    TILT.deg=C.tilt.inv?d:-d;
    var sv=sn||C.tilt.sens, v=-d/sv;
    if(C.tilt.inv) v=-v;
    v=Math.max(-1,Math.min(1,v));
    if(dz===undefined) return tiltShape(v,sv);
    // custom dead zone in degrees: nothing inside it, then a smooth start so the value does not jump
    var dd=Math.min(.9,dz/sv),av=Math.abs(v);
    return av<=dd?0:(v<0?-1:1)*(av-dd)/(1-dd);
  }
  // Tilt steering's own response: dead zone in degrees with a smooth start, then expo for fine control near the centre
  function tiltShape(v,sv){var dd=Math.min(.9,(C.tilt.dz||0)/sv),av=Math.abs(v);if(av<=dd) return 0;var m=(av-dd)/(1-dd),ex=(C.tilt.ex||0)/100;return (v<0?-1:1)*((1-ex)*m+ex*m*m*m)}
  // what the card shows: tilt in degrees from the centre (fixed centre, the centre of the current hold, or upright) and the steering it gives
  function tiltPreview(){var a=tiltAngle();if(a===null) return null;var z=C.tilt.c0!=null?C.tilt.c0:(TILT.touch&&TILT.zero!==null?TILT.zero:0),d=a-z;
    while(d>180) d-=360;while(d<-180) d+=360;var D=C.tilt.inv?d:-d,sv=C.tilt.sens;return {deg:D,v:tiltShape(Math.max(-1,Math.min(1,D/sv)),sv)}}
  function tiltStep(){
    var held=false;
    if(BD_TILT.cur&&(BD_TILT.cur.st?TILT.has:tiltActive())){
      var bt=BD_TILT.cur, tv=bt.st?tiltVal(bt.it.gs||undefined,bt.it.gz===undefined?3:bt.it.gz):tiltVal();
      if(bt.st){
        // Steering wheel with gyro on: the phone's tilt turns the wheel while it is held.
        var gv=Math.round(tv*20)*5;noteInput();
        if(gv!==bt.last){bt.last=gv;dialBuzz()}
        setT(bt.c,wOut(bt.it,gv),false);
      }else if(bt.sl){setT(bt.c,tv*100,true);if(bt.r) bt.r.value=String(Math.round(tv*100))}
      else applyJoy(bt,tv,bt.y||0);
      held=true;
    }
    TILT.touch=held;
    tiltStatus();
  }
  function tiltStatus(){
    var el=tlSt;
    if(!el) return;
    var on=!!(C.tilt&&C.tilt.on), deg=TILT.touch?Math.max(-120,Math.min(120,TILT.deg)):0, tr='rotate('+deg.toFixed(1)+'deg)';
    if(on&&typeof V2!=='undefined'&&V2&&V2.v==='m-tilt') tlxPaint();
    var t='';
    if(C.tilt&&C.tilt.on){
      if(!TILT.has) t='Tilt sensor: no data yet';
      else if(TILT.touch) t='Tilt: '+Math.round(TILT.deg)+'\u00b0';
      else t='Tilt sensor is ready. Touch and hold a joystick or slider, then tilt the phone.';
    }
    if(el.textContent!==t) el.textContent=t;
  }
  // ---- Tilt card: live LED gauge and response curve ----
  // The gauge face is built once; every animation frame only moves the pointer, recolours the LEDs and updates the numbers.
  var TLX={k:'',ck:'',raf:0,d:0,v:0,seg:[],lit:[],has:null};
  function tlxCol(f){return f>.8?'#E24B4A':f>.55?'#EF9F27':'#1D9E75'}
  var TLC=160,TLY=168,TLR=132;
  function tlxBuild(){var g=$('#tlGauge');if(!g) return false;var sv=C.tilt.sens,key=sv+'|'+store.prefs.lang;if(TLX.k===key&&g.firstChild) return true;TLX.k=key;
    var cx=TLC,cy=TLY,R=TLR,o='<defs><linearGradient id="tgM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset=".3" stop-color="#9aa3b0"/><stop offset=".55" stop-color="#2b303a"/><stop offset=".8" stop-color="#6b7280"/><stop offset="1" stop-color="#c9ced6"/></linearGradient><radialGradient id="tgF" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="#1b1f26"/><stop offset=".7" stop-color="#0d1014"/><stop offset="1" stop-color="#07090c"/></radialGradient><linearGradient id="tgT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#ffd21a"/><stop offset="1" stop-color="#e09a00"/></linearGradient><filter id="tgG" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    function arc(r){return 'M'+(cx-r)+' '+cy+' A'+r+' '+r+' 0 0 1 '+(cx+r)+' '+cy}
    o+='<path d="'+arc(R+12)+' Z" fill="url(#tgF)"/><path d="'+arc(R+12)+'" fill="none" stroke="url(#tgM)" stroke-width="8" stroke-linecap="round"/>';
    for(var i=0;i<33;i++){var a=Math.PI+Math.PI*i/32;o+='<line class="tls" x1="'+(cx+Math.cos(a)*(R-18)).toFixed(1)+'" y1="'+(cy+Math.sin(a)*(R-18)).toFixed(1)+'" x2="'+(cx+Math.cos(a)*(R-2)).toFixed(1)+'" y2="'+(cy+Math.sin(a)*(R-2)).toFixed(1)+'" stroke-width="6.5" stroke-linecap="round"/>'}
    [-1,1].forEach(function(s){var fa=Math.PI*1.5+s*sv*Math.PI/180;o+='<line x1="'+(cx+Math.cos(fa)*(R+6)).toFixed(1)+'" y1="'+(cy+Math.sin(fa)*(R+6)).toFixed(1)+'" x2="'+(cx+Math.cos(fa)*(R+20)).toFixed(1)+'" y2="'+(cy+Math.sin(fa)*(R+20)).toFixed(1)+'" stroke="#E24B4A" stroke-width="3" stroke-linecap="round"/><text x="'+(cx+Math.cos(fa)*(R+30)).toFixed(1)+'" y="'+(cy+Math.sin(fa)*(R+30)+4).toFixed(1)+'" font-size="11" font-weight="700" text-anchor="middle" fill="#ff8a88">'+sv+'°</text>'});
    // pointer: a glowing yellow triangle just inside the LED ring, pointing at it
    o+='<g id="tgP" transform="rotate(0 '+cx+' '+cy+')"><path d="M'+cx+' '+(cy-R+22)+' L'+(cx+10)+' '+(cy-R+42)+' L'+(cx-10)+' '+(cy-R+42)+' Z" fill="url(#tgT)" stroke="#fff6c2" stroke-width="1.2" stroke-linejoin="round" filter="url(#tgG)"/></g>';
    o+='<text id="tgD" x="'+cx+'" y="'+(cy-30)+'" font-size="40" font-weight="700" text-anchor="middle" font-family="Barlow Condensed,sans-serif"></text><text id="tgV" x="'+cx+'" y="'+(cy-8)+'" font-size="13" text-anchor="middle"></text>';
    g.innerHTML=o;TLX.seg=[].slice.call(g.querySelectorAll('.tls'));TLX.lit=[];TLX.has=null;TLX.tx='';TLX.vx='';return true}
  function tlxCurve(){var c=$('#tlCurve');if(!c) return;var sv=C.tilt.sens,X0=26,Y0=8,W=274,H=138,o='',key=[sv,C.tilt.dz,C.tilt.ex,store.prefs.lang].join('|');if(TLX.ck===key&&c.firstChild) return;TLX.ck=key;
    o+='<defs><linearGradient id="tcA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></linearGradient></defs><rect x="'+X0+'" y="'+Y0+'" width="'+W+'" height="'+H+'" rx="12" fill="#0b0d11" stroke="#2c3340"/>';
    for(var i=1;i<4;i++) o+='<line x1="'+(X0+W*i/4)+'" y1="'+Y0+'" x2="'+(X0+W*i/4)+'" y2="'+(Y0+H)+'" stroke="#1a1e25"/><line x1="'+X0+'" y1="'+(Y0+H*i/4)+'" x2="'+(X0+W)+'" y2="'+(Y0+H*i/4)+'" stroke="#1a1e25"/>';
    var dzw=Math.min(.9,C.tilt.dz/sv)*W/2;o+='<rect x="'+(X0+W/2-dzw)+'" y="'+(Y0+1)+'" width="'+(dzw*2)+'" height="'+(H-2)+'" fill="rgba(239,159,39,.16)"/>';
    o+='<line x1="'+X0+'" y1="'+(Y0+H-4)+'" x2="'+(X0+W)+'" y2="'+(Y0+4)+'" stroke="#3a414d" stroke-dasharray="3 4"/>';
    var d='';for(var k=0;k<=120;k++){var x=-1+2*k/120,y=tiltShape(x,sv);d+=(k?'L':'M')+(X0+W/2+x*W/2).toFixed(1)+' '+(Y0+H/2-y*(H/2-6)).toFixed(1)}
    o+='<path d="'+d+'L'+(X0+W)+' '+(Y0+H/2)+'L'+X0+' '+(Y0+H/2)+'Z" fill="url(#tcA)"/><path d="'+d+'" fill="none" stroke="#ffd84a" stroke-width="3" stroke-linejoin="round" style="filter:drop-shadow(0 0 4px rgba(255,216,74,.6))"/>';
    o+='<circle id="tcP" r="7" fill="#fff" stroke="#ffd84a" stroke-width="3" cx="-50" cy="-50"/>';
    o+='<text x="'+X0+'" y="'+(Y0+H+17)+'" font-size="11" fill="#8a93a0">−'+sv+'°</text><text x="'+(X0+W)+'" y="'+(Y0+H+17)+'" font-size="11" text-anchor="end" fill="#8a93a0">+'+sv+'°</text><text x="'+(X0+W/2)+'" y="'+(Y0+H+17)+'" font-size="11" text-anchor="middle" fill="#8a93a0">'+wesc(tr2('phone tilt'))+'</text><text x="'+(X0+W/2+6)+'" y="'+(Y0+15)+'" font-size="10.5" fill="#8a93a0">'+wesc(tr2('steering'))+'</text>';
    c.innerHTML=o}
  function tlxFrame(){TLX.raf=0;
    if(!C.tilt||!C.tilt.on||typeof V2==='undefined'||!V2||V2.v!=='m-tilt'||document.hidden) return;
    if(!tlxBuild()) return;tlxCurve();
    var p=tiltPreview(),sv=C.tilt.sens,has=!!p;
    if(p){var td=Math.max(-90,Math.min(90,p.deg));TLX.d+=(td-TLX.d)*0.55;if(Math.abs(td-TLX.d)<.05) TLX.d=td;TLX.v=tiltShape(Math.max(-1,Math.min(1,TLX.d/sv)),sv)}
    var deg=TLX.d,v=has?TLX.v:0;
    var P=$('#tgP');if(P){P.setAttribute('transform','rotate('+deg.toFixed(2)+' '+TLC+' '+TLY+')');P.style.opacity=has?1:.25}
    for(var i=0;i<33;i++){var q=(i-16)/16,lit=has&&((v<0&&q<0&&q>=v-.001)||(v>0&&q>0&&q<=v+.001)||i===16),c=lit?tlxCol(Math.abs(q)):(Math.abs(q)>.94?'rgba(226,75,74,.35)':'rgba(150,160,175,.22)');
      if(TLX.lit[i]!==c){TLX.lit[i]=c;var e=TLX.seg[i];e.setAttribute('stroke',c);e.style.filter=lit?'drop-shadow(0 0 4px '+c+')':''}}
    var tx=has?((deg<-.5?'−':'')+Math.abs(Math.round(deg))+'°'):'—';if(TLX.tx!==tx){TLX.tx=tx;var D=$('#tgD');D.textContent=tx;D.setAttribute('fill',has?'#e8e8ea':'#59606c')}
    var vx=!has?tr2('No tilt data yet'):v===0?tr2('Straight'):Math.round(Math.abs(v)*100)+'% '+tr2(v<0?'left':'right');if(TLX.vx!==vx){TLX.vx=vx;var V=$('#tgV');V.textContent=vx;V.setAttribute('fill',v===0?'#8a93a0':tlxCol(Math.abs(v)))}
    var cp=$('#tcP');if(cp){if(has){var x=Math.max(-1,Math.min(1,deg/sv));cp.setAttribute('cx',(26+137+x*137).toFixed(1));cp.setAttribute('cy',(8+69-tiltShape(x,sv)*63).toFixed(1))}else cp.setAttribute('cx','-50')}
    TLX.raf=requestAnimationFrame(tlxFrame)}
  function tlxPaint(){if(!TLX.raf) TLX.raf=requestAnimationFrame(tlxFrame)}
  function cfgOf(k){return k?C.s2:C.s1}
  // right stick straight to the channels chosen on the Gamepad page (no board joystick needed)
  // a stick straight to the channels chosen on the Gamepad page (left: C.pad.ls, right: C.pad.rs)
  function stickOn(cf){return !!cf&&((cf.a>=0&&isActive(cf.a))||(cf.b>=0&&isActive(cf.b)))}
  // what gamepad stick k (0 left, 1 right) drives, in the same order the gamepad loop uses:
  // its own channels, else the board joystick, else stick 1 of the classic screen (left stick only)
  function stickDrive(k){
    var cf=k?C.pad.rs:C.pad.ls;
    if(stickOn(cf)) return {a:cf.a,b:cf.b,mx:!!cf.mx};
    var bp=(C.layout==='board'&&typeof BD_GP!=='undefined')?BD_GP.filter(function(p){return p.el.isConnected}):[];
    if(k===1&&bp.length<2) return null;
    if(bp[k]) return bp[k].dr;
    if(k===0&&C.s1) return {a:C.s1.a,b:C.s1.b,mx:C.s1.mode!=='axis'};
    return null;
  }
  // tr2 throws until the language tables load (these labels are first painted while the app starts)
  function trSafe(x){try{return tr2(x)}catch(_){return x}}
  function stickLabel(k){
    var d=stickDrive(k);if(!d) return '';
    var a=d.a>=0&&isActive(d.a)?tagOf(d.a):'',b=d.b>=0&&isActive(d.b)?tagOf(d.b):'';
    if(!a&&!b) return '';
    if(d.mx) return [a,b].filter(Boolean).join(' + ')+' · '+trSafe('TANK');
    return [a?'↕ '+a:'',b?'↔ '+b:''].filter(Boolean).join(' · ');
  }
  function stickLabelsPaint(){[['#gpLM',0],['#gpRM',1]].forEach(function(q){var el=$(q[0]);if(!el) return;var t=stickLabel(q[1]);el.textContent=t||trSafe('Not used');el.classList.toggle('off',!t)})}
  function applyStickCh(cf,x,y){
    var va,vb;
    if(cf.mx){va=clamp(y+x,-1,1);vb=clamp(y-x,-1,1)}else{va=y;vb=x}
    if(cf.a>=0&&isActive(cf.a)) setT(cf.a,va*100,false);
    if(cf.b>=0&&isActive(cf.b)) setT(cf.b,vb*100,false);
  }
  function applyStick(k,x,y){
    var cf=cfgOf(k), va, vb;
    if(cf.mode==='axis'){va=y;vb=x}else{va=clamp(y+x,-1,1);vb=clamp(y-x,-1,1)}
    va*=(C.zone||100)/100;vb*=(C.zone||100)/100;
    if(cf.a>=0) setT(cf.a,va*100,false);
    if(cf.b>=0) setT(cf.b,vb*100,false);
  }
  // the gamepad drives stick 1 and 2 (when the board has no joysticks): keep their channels valid
  function syncSticks(){
    var idxs=activeIdx();
    [0,1].forEach(function(k){var cf=cfgOf(k);['a','b'].forEach(function(key,q){var cur=cf[key];
      if(!(k===1&&cur===-1)&&idxs.indexOf(cur)<0) cf[key]=idxs.length?idxs[Math.min(q+k*2,idxs.length-1)]:-1})});
  }
  function syncTiltUi(){
    if(!tlOn||!C.tilt) return;
    tlOn.checked=C.tilt.on;tlOpt.hidden=!C.tilt.on;tlSens.value=String(C.tilt.sens);tlInv.checked=C.tilt.inv;tlAll.checked=C.tilt.all;
    [['#sTlOn',C.tilt.on],['#sTlInv',C.tilt.inv],['#sTlAll',C.tilt.all]].forEach(function(q){var b=$(q[0]);if(b) b.setAttribute('aria-checked',String(!!q[1]))});
    Array.prototype.forEach.call(document.querySelectorAll('#tlSeg button'),function(b){b.setAttribute('aria-pressed',String(+b.dataset.v===C.tilt.sens))});
    var dz=$('#tlDz'),ex=$('#tlEx');if(dz){dz.value=String(C.tilt.dz);$('#tlDzO').textContent=C.tilt.dz+'°';ex.value=String(C.tilt.ex);$('#tlExO').textContent=C.tilt.ex+'%'}
    var cn=$('#tlCNote');if(cn) cn.textContent=tr2(C.tilt.c0!=null?'Fixed centre: the position you set is straight ahead.':'Auto centre: wherever you hold the phone when you touch the joystick is straight ahead.');
    if(typeof TLX!=='undefined'&&TLX){TLX.k='';TLX.ck='';if(C.tilt.on) tlxPaint()}
    tiltNative();
  }
  function syncLayout(){
    cols.classList.add('board');
    syncBoard();
    activeSlots().forEach(function(s){chGrp(s)});
    var mapped={}, multi=activeSlots().length>1, first=false, visible=[0,0,0];
    refs.forEach(function(r,i){
      var hid=!isActive(i)||!!mapped[i];
      r.el.hidden=hid;
      r.el.classList.remove('first');
      if(!hid){visible[(i/PER)|0]++;if(!first&&!(multi)){r.el.classList.add('first');first=true}}
    });
    groups.forEach(function(g,s){
      g.hidden=!(multi&&slotOn(s)&&visible[s]>0);
      g.textContent='Hub M'+(C.hubs[s]+1)+((C.hubNames&&C.hubNames[C.hubs[s]])?' · '+C.hubNames[C.hubs[s]]:'');
    });
  }

  /* ---------- Settings & hubs ---------- */
  var limit=$('#limit'), ramp=$('#ramp'), loopBox=$('#loop');
  var gpOn=$('#gpOn'), gpDead=$('#gpDead'), gpTrig=$('#gpTrig'), gpStat=$('#gpStat');
  function syncSettings(){
    limit.value=C.limit;ramp.value=C.ramp;loopBox.checked=S.loop;
    $('#limitOut').textContent=C.limit+'%';$('#rampOut').textContent=C.ramp;
    gpOn.checked=C.pad.on;gpDead.value=C.pad.dead;$('#gpDeadOut').textContent=C.pad.dead+'%';var sg=$('#sGpOn');if(sg) sg.setAttribute('aria-checked',String(!!C.pad.on));
    gpTrig.innerHTML='';
    var no=document.createElement('option');no.value='-1';no.textContent='None';gpTrig.appendChild(no);
    activeIdx().forEach(function(i){var o=document.createElement('option');o.value=String(i);o.textContent=tagOf(i)+' · '+C.ch[i].name;gpTrig.appendChild(o)});
    if(C.pad.trig>=0&&!isActive(C.pad.trig)) C.pad.trig=-1;
    gpTrig.value=String(C.pad.trig);
    gpRuPaint();gpRdPaint();gpCopyPaint();
    gpRsPaint();
    for(var s=0;s<3;s++){
      $('#hub'+s).value=String(C.hubs[s]);var hts=$('#hubT'+s);if(hts){hts.value=String(C.hubT[s]);hts.disabled=C.hubs[s]<0}
      var hcd=$('#hubC'+s);if(hcd) hcd.classList.toggle('off',C.hubs[s]<0);
      var hn=$('#hubN'+s);hn.disabled=C.hubs[s]<0;hn.value=C.hubs[s]>=0?(C.hubNames[C.hubs[s]]||''):'';
    }
    hubChips();
    if(window.hAddrPaint) window.hAddrPaint();
    $('#zoneSel').value=String(C.zone||100);
    $('#calPwr').value=C.testPwr;$('#calPwrOut').textContent=C.testPwr+'%';if(!cal) calSetPaint();
    syncLimSeg();
  }
  // build 221: profile cards on Limits (tap to use) mirror the dashboard profile buttons
  function lpPaint(){var lm=store.prefs.lim;Array.prototype.forEach.call(document.querySelectorAll('#limProf .lp-c'),function(b){var i=+b.getAttribute('data-i'),p=lm[i];if(!p) return;
    var on=C.limit===p.l&&C.ramp===p.r;b.setAttribute('aria-pressed',String(on));b.querySelector('small').textContent=p.l+'%'+(on?' · in use':'');b.title=p.l+'% power, smoothing '+p.r})}
  function syncLimSeg(){lpPaint();
    var lm=store.prefs.lim;
    [0,1,2].forEach(function(i){
      $('#limV'+i).textContent=lm[i].l+'%';
      $('#limP'+i).setAttribute('aria-pressed',String(C.limit===lm[i].l));
    });
  }
  [0,1,2].forEach(function(i){
    $('#limP'+i).addEventListener('click',function(){
      var p=store.prefs.lim[i];C.limit=p.l;C.ramp=p.r;save();syncSettings();feedback('ok');
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('#limProf .lp-c'),function(b){b.addEventListener('click',function(){var p=store.prefs.lim[+b.getAttribute('data-i')];if(!p) return;
    C.limit=p.l;C.ramp=p.r;save();syncSettings();feedback('ok');toast(b.querySelector('b').textContent+' profile in use.')})});
  var lpMenuEl=null;function lpMenuClose(){if(lpMenuEl){lpMenuEl.remove();lpMenuEl=null;return true}return false}
  window.mk6LpMenuClose=lpMenuClose;
  (function(){var g=$('#limSaveGo');if(!g) return;g.addEventListener('click',function(){if(lpMenuClose()) return;var m=document.createElement('div');m.className='sq-menu';m.setAttribute('role','menu');
    m.innerHTML='<button type="button" role="menuitem" data-i="0">Save as Eco</button><button type="button" role="menuitem" data-i="1">Save as Normal</button><button type="button" role="menuitem" data-i="2">Save as Full</button>';
    document.body.appendChild(m);lpMenuEl=m;var r=g.getBoundingClientRect(),mh=m.offsetHeight;m.style.left=Math.max(8,r.left)+'px';m.style.top=(r.bottom+mh+8<innerHeight?r.bottom+4:r.top-mh-4)+'px';
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;lpMenuClose();$('#limS'+b.getAttribute('data-i')).click();feedback('ok')});
    var fb=m.querySelector('button');if(fb) fb.focus()});
    document.addEventListener('pointerdown',function(e){if(lpMenuEl&&!lpMenuEl.contains(e.target)&&e.target!==g) lpMenuClose()},true)})();
  [0,1,2].forEach(function(i){
    $('#limS'+i).addEventListener('click',function(){
      store.prefs.lim[i]={l:C.limit,r:C.ramp};save();syncLimSeg();toast(['Eco','Normal','Full'][i]+' profile saved: '+C.limit+'%.');
    });
  });
  $('#calPwr').addEventListener('input',function(){C.testPwr=+$('#calPwr').value;$('#calPwrOut').textContent=C.testPwr+'%'});
  $('#calPwr').addEventListener('change',save);
  $('#zoneSel').addEventListener('change',function(){C.zone=pickOf($('#zoneSel').value,[25,50,75,100],100);save()});
  [0,1,2].forEach(function(s){
    var inp=$('#hubN'+s);
    inp.addEventListener('input',function(){
      if(C.hubs[s]<0) return;
      C.hubNames[C.hubs[s]]=inp.value.replace(/[\u0000-\u001f<>]/g,'').slice(0,12);
      syncLayout();
      save();
    });
    inp.addEventListener('change',save);
  });
  limit.addEventListener('input',function(){C.limit=+limit.value;$('#limitOut').textContent=C.limit+'%';syncLimSeg()});
  ramp.addEventListener('input',function(){C.ramp=+ramp.value;$('#rampOut').textContent=C.ramp;syncLimSeg()});
  limit.addEventListener('change',save);ramp.addEventListener('change',save);
  gpOn.addEventListener('change',function(){C.pad.on=gpOn.checked;if(!C.pad.on) releasePad();save();var sg=$('#sGpOn');if(sg) sg.setAttribute('aria-checked',String(!!C.pad.on))});
  (function(){var sg=$('#sGpOn');if(sg) sg.addEventListener('click',function(){gpOn.checked=!gpOn.checked;gpOn.dispatchEvent(new Event('change'))})})();
  gpDead.addEventListener('input',function(){C.pad.dead=+gpDead.value;$('#gpDeadOut').textContent=C.pad.dead+'%'});
  gpDead.addEventListener('change',save);
  gpTrig.addEventListener('change',function(){releasePad();C.pad.trig=+gpTrig.value;save()});
  // ramp up for held buttons and sticks, 0..3 s
  function gpRuPaint(){var r=$('#gpRu');if(!r) return;var v=C.pad.ru==null?10:C.pad.ru;r.value=v;$('#gpRuO').textContent=v?(v/10).toFixed(1)+' s':(function(){try{return tr2('Straight to full')}catch(_){return 'Straight to full'}})()}
  (function(){var r=$('#gpRu');if(r) r.addEventListener('input',function(){C.pad.ru=+r.value;gpRuPaint();save()})})();
  function gpRdPaint(){var r=$('#gpRd');if(!r) return;var v=C.pad.rd||0;r.value=v;$('#gpRdO').textContent=v?(v/10).toFixed(1)+' s':(function(){try{return tr2('Straight to 0')}catch(_){return 'Straight to 0'}})()}
  (function(){var r=$('#gpRd');if(r) r.addEventListener('input',function(){C.pad.rd=+r.value;gpRdPaint();save()})})();
  // copy the whole gamepad setup (buttons, types, L1 shortcuts, sticks, ramps) from another model
  function gpCopyPaint(){var s=$('#gpCopy'),bx=$('#gpCopyBox');if(!s) return;var ot=store.profiles.filter(function(p){return p.id!==store.active});
    bx.hidden=!ot.length;var key=ot.map(function(p){return p.id+'='+p.name}).join('|')+(store.prefs&&store.prefs.lang||'');
    if(s._h!==key){s._h=key;s.textContent='';var o0=document.createElement('option');o0.value='';o0.textContent=(function(){try{return tr2('Copy from another model…')}catch(_){return 'Copy from another model…'}})();s.appendChild(o0);
      ot.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=p.name;s.appendChild(o)})}s.value=''}
  (function(){var s=$('#gpCopy');if(!s) return;s.addEventListener('focus',gpCopyPaint);s.addEventListener('pointerdown',gpCopyPaint);
    s.addEventListener('change',function(){var p=store.profiles.filter(function(x){return x.id===s.value})[0];s.value='';if(!p||!p.cfg||!p.cfg.pad) return;
      releasePad();var on=C.pad.on,prev=JSON.parse(JSON.stringify(C.pad));var nc=sanitizeCfg(Object.assign({},C,{pad:JSON.parse(JSON.stringify(p.cfg.pad))}));C.pad=nc.pad;C.pad.on=on;save();
      buildGpMap();try{buildGpCmb()}catch(_){}syncSettings();try{v2GpDraw()}catch(_){}toast(tr2('Copied from')+' '+p.name,6000,function(){releasePad();var o=C.pad.on;C.pad=prev;C.pad.on=o;save();buildGpMap();try{buildGpCmb()}catch(_){}syncSettings();try{v2GpDraw()}catch(_){}toast('Gamepad setup put back.')})})})();
  // Right stick straight to channels (Gamepad page): used instead of the board's second joystick
  // (the left stick has the same choices: #gpLsA / #gpLsB / #gpLsMx -> C.pad.ls)
  function gpRsPaint(){['rs','ls'].forEach(gpStickPaint);stickLabelsPaint()}
  function gpStickPaint(key){
    var pre=key==='rs'?'#gpRs':'#gpLs';
    if(!C.pad[key]) C.pad[key]={a:-1,b:-1,mx:false};
    var cf=C.pad[key];
    [[pre+'A','a'],[pre+'B','b']].forEach(function(q){var sel=$(q[0]);if(!sel) return;sel.innerHTML='';
      var no=document.createElement('option');no.value='-1';no.textContent='None';sel.appendChild(no);
      activeIdx().forEach(function(i){var o=document.createElement('option');o.value=String(i);o.textContent=tagOf(i)+' · '+C.ch[i].name;sel.appendChild(o)});
      if(cf[q[1]]>=0&&!isActive(cf[q[1]])) cf[q[1]]=-1;
      sel.value=String(cf[q[1]])});
    var mx=$(pre+'Mx');if(mx) mx.value=cf.mx?'1':'0';
  }
  [['rs','#gpRs'],['ls','#gpLs']].forEach(function(st){
    [['A','a'],['B','b'],['Mx','mx']].forEach(function(q){var sel=$(st[1]+q[0]);if(!sel) return;
      sel.addEventListener('change',function(){releasePad();if(!C.pad[st[0]]) C.pad[st[0]]={a:-1,b:-1,mx:false};C.pad[st[0]][q[1]]=q[1]==='mx'?sel.value==='1':+sel.value;save();stickLabelsPaint();try{v2GpDraw()}catch(_){}})})});
  loopBox.addEventListener('change',function(){S.loop=loopBox.checked});
  function onHubChange(s,v,ty){
    var h=C.hubs.slice();h[s]=v;if(ty) C.hubT[s]=ty;
    for(var t=0;t<3;t++) if(t!==s&&v>=0&&h[t]===v&&C.hubT[t]===C.hubT[s]) h[t]=-1;
    C.hubs=cleanHubs(h,C.hubT);
    stopPlay(true);
    for(var i=0;i<NMAX;i++) if(!isActive(i)){rt.t[i]=0;rt.o[i]=0;if(refs[i]){refs[i].rng.value=0;refs[i].val.textContent='0'}}
    if(RH()&&S.connected){NB.stop();S.connected=false;hubMsg='';live.textContent='Hub setup changed. Tap Connect hub to reconnect.'}
    last=null;
    syncAll();paintLink();save();
  }
  // build 220: Module / Type chips stand in for the (hidden) selects
  function hubChips(){Array.prototype.forEach.call(document.querySelectorAll('.hchg[data-for]'),function(g){var sel=document.getElementById(g.getAttribute('data-for'));if(!sel) return;
    var key=Array.prototype.map.call(sel.options,function(o){return o.value+'='+o.text}).join('|');
    if(g._k!==key){g._k=key;g.innerHTML='';Array.prototype.forEach.call(sel.options,function(o){var b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('data-v',o.value);b.textContent=o.text;g.appendChild(b)})}
    Array.prototype.forEach.call(g.children,function(b){var on=b.getAttribute('data-v')===sel.value;if(b.getAttribute('aria-checked')!==String(on)){b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}b.disabled=sel.disabled})})}
  window.mk6HubChips=hubChips;
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.hchg button');if(!b) return;var g=b.parentNode,sel=document.getElementById(g.getAttribute('data-for'));
    if(!sel||sel.disabled||sel.value===b.getAttribute('data-v')) return;sel.value=b.getAttribute('data-v');sel.dispatchEvent(new Event('change'));hubChips()});
  [0,1,2].forEach(function(s){var sel=$('#hub'+s);sel.addEventListener('change',function(){onHubChange(s,+sel.value)});
    var ty=$('#hubT'+s);if(ty) ty.addEventListener('change',function(){var tv=+ty.value;onHubChange(s,C.hubs[s],tv===4||tv===40||tv===14||tv===16?tv:6)})});
  if(NB){
    $('#note').textContent='Frames are broadcast over Bluetooth straight to the Mould King hubs. Put each hub in Bluetooth mode, tap Connect hub and wait until it says Hub active. With several hubs each one is updated in turn, so expect slightly slower response.';
  }

  /* ---------- Model bar ---------- */
  var prof=$('#prof'), profName=$('#profName'), profDel=$('#profDel'), delArmed=0;
  function profLbl(p){return p.label||p.name||'(unnamed)'}
  function syncProfiles(){
    prof.innerHTML='';
    store.profiles.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=profLbl(p);prof.appendChild(o)});
    prof.value=store.active;
    profName.value=activeProfile().name;
    profDel.disabled=store.profiles.length<=1;
    if(typeof snapPaint==='function') snapPaint();
  }
  function syncAll(){
    refs.forEach(function(r,i){syncChannel(i)});
    syncSticks();syncSettings();syncLayout();syncProfiles();syncRec();paintAccent();paintLamps();syncSeq();syncSafety();syncApp();buildGpMap();if(window.mk6GpCmb) window.mk6GpCmb();syncRecTools();bkPaint();syncBoard();syncTiltUi();
  }
  // Model colour: marks the model's card (Models, Home); the board keeps the standard colours (build 241)
  var ACC=['#FFC400','#E24B4A','#4DA3E0','#1D9E75','#B57EDC','#E8E8EA'], ACCN=['Yellow','Red','Blue','Green','Purple','White'];
  var swBox=$('#swatches'),swBtns=ACC.map(function(c,n){
    var b=document.createElement('button');b.type='button';b.className='sw';b.style.setProperty('--c',c);b.setAttribute('aria-label',ACCN[n]);
    b.addEventListener('click',function(){C.accent=n;paintAccent();save();feedback('ok')});
    swBox.appendChild(b);return b;
  });
  function paintAccent(){
    var n=C.accent||0, de=document.documentElement;
    if(de&&de.setAttribute){if(n) de.setAttribute('data-macc',String(n));else de.removeAttribute('data-macc');if(de.style) de.style.setProperty('--macc',ACC[n])}
    swBtns.forEach(function(b,q){b.setAttribute('aria-pressed',String(q===n))});
  }
  function paintLamps(){
    var g=$('#lampG'),r=$('#lampR');
    if(g&&g.classList) g.classList.toggle('on',!!S.connected);
    if(r&&r.classList) r.classList.toggle('on',!!S.estop);
  }
  function switchProfile(id){
    var p=store.profiles.filter(function(x){return x.id===id})[0];
    if(!p)return;
    S.rec=null;stopPlay(false);
    if(typeof labelEdit==='function'&&profLabel&&!profLabel.hidden){profLabel.hidden=true;prof.hidden=false;profRen.textContent='\u270e'}
    store.active=id;C=p.cfg;recSel=null;recNote='';
    Object.keys(MUTE).forEach(function(k){delete MUTE[k]});
    zeroAll();last=null;
    syncAll();paintRec();save();
    if(window.mk6GpeModel) window.mk6GpeModel();
  }
  prof.addEventListener('change',function(){switchProfile(prof.value)});
  profName.addEventListener('input',function(){
    activeProfile().name=profName.value.slice(0,24);
    var o=prof.options[prof.selectedIndex];if(o)o.textContent=profLbl(activeProfile());
    save();
  });
  var profLabel=$('#profLabel'), profRen=$('#profRen');
  function labelEdit(on){
    if(on){profLabel.value=activeProfile().label||activeProfile().name;profLabel.hidden=false;prof.hidden=true;profRen.textContent='\u2713';profRen.setAttribute('aria-label','Done renaming');try{profLabel.focus();profLabel.select()}catch(e){}}
    else{profLabel.hidden=true;prof.hidden=false;profRen.textContent='\u270e';profRen.setAttribute('aria-label','Rename model in the list');save()}
  }
  profRen.addEventListener('click',function(){labelEdit(profLabel.hidden)});
  profLabel.addEventListener('input',function(){
    var ap=activeProfile();ap.label=profLabel.value.slice(0,24).trim()===ap.name?'':profLabel.value.slice(0,24);
    var o=prof.options[prof.selectedIndex];if(o)o.textContent=profLbl(ap);
    save();
  });
  profLabel.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();labelEdit(false)}});
  profLabel.addEventListener('change',function(){if(!profLabel.hidden)labelEdit(false)});
  profName.addEventListener('change',save);
  $('#profNew').addEventListener('click',function(){
    if(store.profiles.length>=MAX_MODELS){live.textContent='Model list is full.';return}
    var copy=sanitizeCfg(JSON.parse(JSON.stringify(C)));
    var p={id:uid(),name:'Model '+(store.profiles.length+1),cfg:copy};
    store.profiles.push(p);
    switchProfile(p.id);
    live.textContent='New model created from the current settings';
  });
  function pdT(t){var sp=profDel.querySelector('span');(sp||profDel).textContent=t}
  profDel.addEventListener('click',function(){
    if(store.profiles.length<=1)return;
    if(!delArmed){
      delArmed=setTimeout(function(){delArmed=0;pdT('Delete this model');profDel.classList.remove('warn')},3000);
      pdT('Tap again to delete');profDel.classList.add('warn');
      return;
    }
    clearTimeout(delArmed);delArmed=0;pdT('Delete this model');profDel.classList.remove('warn');
    var id=store.active,pix=-1;store.profiles.forEach(function(p,k){if(p.id===id) pix=k});var gone=store.profiles[pix];
    store.profiles=store.profiles.filter(function(p){return p.id!==id});
    switchProfile(store.profiles[0].id);
    if(gone) undoToast('"'+(gone.name||'Model')+'" deleted',function(){if(store.profiles.some(function(p){return p.id===gone.id})) return;store.profiles.splice(Math.min(pix,store.profiles.length),0,gone);switchProfile(gone.id);save()});
  });

  /* ---------- Record & replay ---------- */
  var playBtn=$('#playBtn'), recStopB=$('#recStop'), recResetB=$('#recReset'), recDeck=$('#recDeck'), recStat=$('#recStat'), recSelEl=$('#recSel'), recName=$('#recName'), recDel=$('#recDel'), recDelArmed=0;
  function selectedRec(){
    var f=C.rec.filter(function(r){return r.id===recSel})[0];
    return f||C.rec[0]||null;
  }
  function syncRec(){
    var cur=selectedRec();
    recSel=cur?cur.id:null;
    recSelEl.innerHTML='';
    if(!C.rec.length){var o=document.createElement('option');o.value='';o.textContent='No recordings yet';recSelEl.appendChild(o)}
    C.rec.forEach(function(r){var o=document.createElement('option');o.value=r.id;o.textContent=r.name+' · '+fmtTime(r.dur);recSelEl.appendChild(o)});
    if(recSel) recSelEl.value=recSel;
    recName.value=cur?cur.name:'';
    rcCards();
    syncRecTools();
    paintRec();
    if(typeof renderQuick==='function'&&quickEl) renderQuick();
  }
  function paintRec(){
    var cur=selectedRec();
    if(typeof recQBtns!=='undefined'&&recQBtns.length) try{paintQuick()}catch(_){}
    var rq=$('#recQuick');if(rq){rq.checked=!!(cur&&cur.btn);rq.disabled=!cur}
    // recording starts and stops only from the Drive dashboard; this screen plays, pauses, stops and rewinds
    var going=!!(S.play&&!S.play.paused);
    playBtn.setAttribute('aria-pressed',String(going));
    var pl=going?'Pause':(S.play&&S.play.paused?'Resume':'Play');if(playBtn.getAttribute('aria-label')!==pl){playBtn.setAttribute('aria-label',pl);playBtn.title=pl}
    playBtn.disabled=!S.play&&(!cur||!!S.rec||S.estop);
    if(recStopB) recStopB.disabled=!S.play;
    if(recResetB) recResetB.disabled=!S.play||!!(S.play.seq||S.play.tl);
    var hint=$('#recHint');if(hint) hint.hidden=!!C.rec.length&&!S.rec;
    var rcc=$('#recCard'),rce=!C.rec.length&&!S.rec;if(rcc&&rcc.classList.contains('rc-empty')!==rce) rcc.classList.toggle('rc-empty',rce);
    pausePaint();
    ['.rp-name','#recToSeq','.rp-q','#recEd'].forEach(function(q){var e=$('#recCard '+q)||$(q);if(e) e.hidden=!C.rec.length});
    if(hint){var hs=hint.querySelector('span'),ht=S.rec?'Recording on the Drive dashboard. Press the record button there to stop.':'To record, press the record button on the Drive dashboard. Recordings appear here.';if(hs.textContent!==ht) hs.textContent=ht}
    recDel.disabled=!cur||!!S.rec||!!S.play;
    recName.disabled=!cur;
    recSelEl.disabled=!!S.rec||!!S.play||!C.rec.length;
    paintRecStatus(performance.now());
    rcCBusy();
    paintQuick();
  }
  function paintRecStatus(now){
    if(!(now>0)) now=performance.now();
    var t='';
    if(S.rec) t='Recording '+fmtTime(now-S.rec.start)+' / '+fmtTime(MAX_REC_MS);
    else if(S.play&&S.play.paused) t='Paused';
    else if(S.play&&now<S.play.start) t='Starts in '+Math.ceil((S.play.start-now)/1000)+' s'
    else if(S.play) t=(S.play.preview?'Preview ':'Playing ')+fmtTime(Math.min(now-S.play.start,S.play.rec.dur))+' / '+fmtTime(S.play.rec.dur)+((S.play.loop===undefined?S.loop:S.play.loop)?' (loop)':'');
    else t=recNote||'Ready';
    if(recStat.textContent!==t) recStat.textContent=t;
    // time, length and progress bar of the recording on this screen
    var cur=S.play&&!S.play.seq&&!S.play.tl?S.play.rec:selectedRec(),dur=cur?cur.dur:0,pos=0;
    if(S.play&&S.play.rec===cur){pos=Math.max(0,Math.min(dur,(S.play.paused||now)-S.play.start))}
    var pe=$('#recPos'),de=$('#recDur'),bi=$('#recBar i');
    if(de){var d='/ '+fmtTime(dur);if(de.textContent!==d) de.textContent=d}
    if(!S.play&&cur) pos=Math.min(recAt||0,dur);
    var fr=dur?Math.max(0,Math.min(1,pos/dur)):0;
    if(pe){var a2=fmtTime(pos);if(pe.textContent!==a2) pe.textContent=a2}
    if(bi) bi.style.transform='scaleX('+fr.toFixed(4)+')';
    var kn=$('#recBar .rp-knob');if(kn) kn.style.left=(fr*100).toFixed(2)+'%';
    var rb=$('#recBar');if(rb){var vn=String(Math.round(fr*100));if(rb.getAttribute('aria-valuenow')!==vn){rb.setAttribute('aria-valuenow',vn);rb.setAttribute('aria-valuetext',fmtTime(pos))}}
    lanesPaint(cur,fr);
    if(recDeck){var st=S.play?(S.play.paused?'pause':'play'):'stop';if(recDeck.getAttribute('data-s')!==st) recDeck.setAttribute('data-s',st)}
  }
  // a paused replay keeps the board locked: say so on Drive, with Resume and Stop
  function pausePaint(){var d=$('#dPause');if(!d) return;var on=!!(S.play&&S.play.paused);if(d.hidden===on) d.hidden=!on;
    if(on){var t=(S.play.rec.name||'Recording')+' · '+fmtTime(Math.max(0,S.play.paused-S.play.start)),sp=d.querySelector('.dp-tx');if(sp._t!==t){sp._t=t;sp.innerHTML='';sp.appendChild(document.createTextNode('Replay paused'));var sm=document.createElement('small');sm.textContent=t+' · board locked';sp.appendChild(sm)}}}
  (function(){var d=$('#dPause');if(!d) return;
    d.querySelector('.dp-go').addEventListener('click',function(){resumePlay();feedback('tap')});
    d.querySelector('.dp-x').addEventListener('click',function(){stopPlay(true);feedback('ok')})})();
  // build 208: jump to any point of the recording (drag the bar or tap a lane), playing, paused or before Play
  var recAt=0;
  function seekTo(ms){var cur=S.play&&!S.play.seq&&!S.play.tl?S.play.rec:selectedRec();if(!cur) return;ms=Math.max(0,Math.min(cur.dur,ms));
    var p=S.play;if(p&&(p.seq||p.tl)) return;
    if(p){var n=performance.now();p.start=n-ms;p.idx=0;if(p.paused) p.paused=n}else recAt=ms;
    paintRecStatus()}
  window.mk6Seek=seekTo;
  // keep this screen's time, bar and lanes right while it is open (lanes need a size before they can be drawn)
  setInterval(function(){if(!document.hidden&&!S.play&&!S.rec&&typeof V2!=='undefined'&&V2.v==='d-rec') paintRecStatus(performance.now())},400);
  // one lane per channel that moves in the recording: bars up for forward, down for reverse, the yellow line is "now"
  var LN={key:''};
  function lanesPaint(cur,fr){var box=$('#recLanes');if(!box) return;
    if(cur&&!Array.isArray(cur.pts)) cur=null;
    var key=cur?cur.id+':'+cur.dur+':'+cur.pts.length:'';
    if(key!==LN.key){LN.key=key;box.innerHTML='';LN.heads=[];
      if(cur){var used=[];for(var i=0;i<NMAX;i++){if(!isActive(i)) continue;for(var k=0;k<cur.pts.length;k++){if(cur.pts[k][i+1]){used.push(i);break}}}
        used.slice(0,6).forEach(function(i){var r=document.createElement('div');r.className='rp-ln';var col=pcolOf(tagOf(i))||'#c5ccd6';
          r.innerHTML='<b></b><span><canvas></canvas><i></i></span>';r.querySelector('b').textContent=tagOf(i);r.querySelector('b').style.color=col;
          box.appendChild(r);LN.heads.push(r.querySelector('i'));var cv=r.querySelector('canvas');cv._d=[cur,i,col]})}
      box.hidden=!box.children.length}
    // draw (again) once the lane has a size: it is built even while this screen is hidden, when it has no width yet
    if(!box.hidden&&box.offsetParent) box.querySelectorAll('canvas').forEach(function(cv){var w=cv.clientWidth;if(w&&cv._w!==w&&cv._d){cv._w=w;lanesDraw(cv,cv._d[0],cv._d[1],cv._d[2])}});
    for(var h=0;h<(LN.heads||[]).length;h++) LN.heads[h].style.left=(fr*100).toFixed(2)+'%'}
  function lanesDraw(cv,cur,ch,col){var w=cv.clientWidth,hh=cv.clientHeight;if(!w) return;var dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(w*dpr);cv.height=Math.round(hh*dpr);
    var g=cv.getContext('2d');g.scale(dpr,dpr);var cols=Math.max(24,Math.floor(w/3)),dur=cur.dur||1,pts=cur.pts,k=0,mid=hh/2;
    g.fillStyle='rgba(150,160,175,.35)';g.fillRect(0,mid-0.5,w,1);g.fillStyle=col;
    for(var c=0;c<cols;c++){var t0=dur*c/cols,t1=dur*(c+1)/cols,mx=0;
      while(k+1<pts.length&&pts[k+1][0]<=t0) k++;
      for(var j=k;j<pts.length&&pts[j][0]<t1+1;j++){var v=pts[j][ch+1]||0;if(Math.abs(v)>Math.abs(mx)) mx=v}
      if(!mx) continue;var bh=Math.max(1.5,Math.abs(mx)/100*(mid-2)),x=c*w/cols;g.fillRect(x+0.5,mx>0?mid-bh:mid,Math.max(1,w/cols-1),bh)}}
  (function(){
    var drag=function(el){var on=false;
      var at=function(e){var cur=S.play&&!S.play.seq&&!S.play.tl?S.play.rec:selectedRec();if(!cur) return;var r=(el.id==='recBar'?el:el.querySelector('span')||el).getBoundingClientRect();seekTo(cur.dur*Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)))};
      el.addEventListener('pointerdown',function(e){if(S.play&&(S.play.seq||S.play.tl)) return;on=true;try{el.setPointerCapture(e.pointerId)}catch(_){}at(e);feedback('tap')});
      el.addEventListener('pointermove',function(e){if(on) at(e)});
      var end=function(){on=false};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)};
    var b=$('#recBar'),l=$('#recLanes');if(b) drag(b);if(l) drag(l);
    if(b) b.addEventListener('keydown',function(e){var cur=selectedRec();if(!cur) return;var p=S.play&&S.play.rec===cur?((S.play.paused||performance.now())-S.play.start):recAt;
      if(e.key==='ArrowRight'){seekTo(p+1000);e.preventDefault()}else if(e.key==='ArrowLeft'){seekTo(p-1000);e.preventDefault()}});
  })();
  // pause: motors go to 0 and the time stands still; resume carries on from the same point
  function pausePlay(){var p=S.play;if(!p||p.paused||p.seq||p.tl) return;p.paused=performance.now();for(var z=0;z<NMAX;z++) setT(z,0,false,true);paintRec()}
  function resumePlay(){var p=S.play;if(!p||!p.paused) return;p.start+=performance.now()-p.paused;p.paused=0;paintRec()}
  function rewindPlay(){var p=S.play;if(!p||p.seq||p.tl) return;var n=performance.now();p.start=n;p.idx=0;if(p.paused) p.paused=n;paintRec()}
  function syncLock(){cols.classList.toggle('locked',S.estop||!!S.play)}
  function recordSample(el,force){
    var v=rt.t.slice();
    var changed=force||!S.rec.last||v.some(function(x,i){return x!==S.rec.last[i]});
    if(changed){S.rec.pts.push([Math.round(el)].concat(v));S.rec.last=v}
  }
  // recording starts only on the Drive dashboard (gamepad, voice and the record buttons all come here)
  function recToggleDash(){
    if(S.rec){stopRecord();return true}
    if(V2.v!=='drive'){toast('Recording starts from the Drive dashboard.');return false}
    if(S.estop){toast('Release E-Stop first.');return false}
    if(S.play){toast('Stop the replay first.');return false}
    startRecord();return true;
  }
  (function(){var b=$('#rcStartGo');if(b) b.addEventListener('click',function(){feedback('tap');v2Go('drive');setTimeout(function(){if(S.estop){toast('Release E-Stop first.');return}startRecord();toast('Recording… press Stop on the board when done.')},250)})})();
  function startRecord(){
    if(S.estop||S.play||S.rec) return;
    recNote='';
    S.rec={start:performance.now(),pts:[],last:null};
    recordSample(0,true);
    paintRec();if(window.mk6PadEv) window.mk6PadEv('rec');
  }
  function stopRecord(){
    if(!S.rec) return;if(window.mk6PadEv) window.mk6PadEv('rec');
    var el=Math.min(performance.now()-S.rec.start,MAX_REC_MS);
    recordSample(el,true);
    var pts=S.rec.pts;S.rec=null;
    var moved=pts.some(function(p){return p.slice(1).some(function(x){return x!==0})});
    if(pts.length<2||!moved){recNote='Nothing was recorded.';paintRec();return}
    if(C.rec.length>=MAX_RECS){recNote='Recording list is full. Delete one first.';paintRec();return}
    var rec={id:uid(),name:'Take '+(C.rec.length+1),dur:pts[pts.length-1][0],pts:pts,at:Date.now()};
    C.rec.push(rec);recSel=rec.id;recNote='Saved '+rec.name+' ('+fmtTime(rec.dur)+').';
    save();syncRec();
  }
  function startPlay(rec0,opts){
    var rec=(rec0&&rec0.pts)?rec0:selectedRec();
    if(!rec||S.estop||S.rec||S.play) return;
    var pv=!!(RH()&&!S.connected);
    if(pv) toast('Preview on the screen only. The hub is not connected, so nothing moves.',3500);
    S.play={preview:pv,rec:rec,start:performance.now()+((opts&&opts.delay)||0)*1000-((opts&&opts.from)||0),idx:0,seq:(opts&&opts.seq)||null,tl:(opts&&opts.tl)||null,rid:(opts&&opts.rid)||null,loop:opts&&opts.loop!==undefined?!!opts.loop:undefined,reps:(opts&&opts.reps)||1};
    paintRec();syncLock();
  }
  function stopPlay(zero){
    if(!S.play) return;
    S.play=null;recAt=0;
    if(zero) zeroAll();
    paintRec();syncLock();
  }
  function stepPlay(now){
    var p=S.play;
    if(!p) return;
    if(p.preview&&S.connected){stopPlay(true);toast('Hub connected. Preview stopped. Press Play to run it for real.');return}
    if(p.paused){for(var q=0;q<NMAX;q++) setT(q,0,false,true);return}
    var el=now-p.start, dur=p.rec.dur;
    if(el<0){for(var z=0;z<NMAX;z++) setT(z,0,false,true);return}
    if(el>=dur){
      if((p.loop===undefined?S.loop:p.loop)&&dur>200){p.start=now-(el%dur);el=el%dur;p.idx=0}
      else if((p.seq||p.tl)&&p.reps>1&&dur>200){p.reps--;p.start=now-(el%dur);el=el%dur;p.idx=0}
      else{var wasSeq=!!(p.seq||p.tl);stopPlay(true);if(wasSeq&&window.mk6PadEv) window.mk6PadEv('seq');return}
    }
    var pts=p.rec.pts;
    while(p.idx+1<pts.length&&pts[p.idx+1][0]<=el) p.idx++;
    var pt=pts[p.idx];
    for(var i=0;i<NMAX;i++) setT(i,isActive(i)?pt[i+1]:0,false,true);
  }
  function stepRecord(now){
    if(!S.rec) return;
    var el=now-S.rec.start;
    if(el>=MAX_REC_MS||S.rec.pts.length>=MAX_PTS){stopRecord();return}
    recordSample(el,false);
  }
  playBtn.addEventListener('click',function(){
    if(!S.play){var f=recAt;startPlay(null,f>0?{from:f}:undefined);feedback('tap');return}
    if(S.play.seq||S.play.tl){stopPlay(true);return}
    if(S.play.paused) resumePlay(); else pausePlay();feedback('tap');
  });
  if(recStopB) recStopB.addEventListener('click',function(){if(S.play){stopPlay(true);feedback('ok')}});
  if(recResetB) recResetB.addEventListener('click',function(){if(S.play){rewindPlay();feedback('tap')}});
  recSelEl.addEventListener('change',function(){recSel=recSelEl.value;recNote='';recAt=0;syncRec()});
  // ---- build 220 · recording cards: tap to pick, ⋮ for Rename / Trim / Delete ----
  var RCI='<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>',
      RCMORE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',rcMenuEl=null;
  function rcCEsc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function rcCWave(r){var n=28,out=[],pts=r.pts||[],dur=r.dur||1,k=0;for(var c=0;c<n;c++){var t1=dur*(c+1)/n,mx=0;
      while(k<pts.length&&pts[k][0]<=t1){for(var j=1;j<pts[k].length;j++){var v=Math.abs(pts[k][j]||0);if(v>mx) mx=v}k++}out.push(mx)}
    return '<span class="rc-wv" aria-hidden="true">'+out.map(function(v){return '<i style="height:'+Math.max(2,Math.round(v/100*16))+'px"></i>'}).join('')+'</span>'}
  function rcCWhen(t){if(!t) return '';var d=new Date(t),n=new Date(),y=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1);
    var hm=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    if(d.toDateString()===n.toDateString()) return 'today '+hm;if(d.toDateString()===y.toDateString()) return 'yesterday';
    return d.toLocaleDateString([],{day:'numeric',month:'short'})}
  function rcCards(){var L=$('#rcList');if(!L||!RCI) return;rcCMenuClose();var cur=selectedRec();
    var hd=$('#rcHd');if(hd) hd.hidden=!C.rec.length;var cn=$('#rcCount');if(cn) cn.textContent=C.rec.length?String(C.rec.length):'';
    L.hidden=!C.rec.length;
    L.innerHTML=C.rec.map(function(r){var on=cur&&r.id===cur.id,w=rcCWhen(r.at);
      return '<div class="sq-it" role="listitem" tabindex="0" data-id="'+rcCEsc(r.id)+'" aria-current="'+(on?'true':'false')+'"><span class="sq-ic">'+RCI+'</span><span class="sq-tx"><b>'+rcCEsc(r.name||'Take')+'</b><small>'+rcCEsc(fmtTime(r.dur)+(w?' · '+w:''))+'</small>'+rcCWave(r)+'</span>'+
        '<button class="sq-mo" type="button" aria-label="More for '+rcCEsc(r.name||'recording')+'">'+RCMORE+'</button></div>'}).join('');
    rcCBusy()}
  function rcCBusy(){if(!RCI) return;var b=!!S.rec||!!S.play;Array.prototype.forEach.call(document.querySelectorAll('#rcList .sq-it'),function(it){if(it.classList.contains('dis')!==b) it.classList.toggle('dis',b);var m=it.querySelector('.sq-mo');if(m&&m.disabled!==b) m.disabled=b})}
  function rcCMenuClose(){if(rcMenuEl){rcMenuEl.remove();rcMenuEl=null;return true}return false}
  window.mk6RcMenuClose=rcCMenuClose;
  function rcCPick(id){if(S.rec||S.play) return;if(recSel===id) return;recSel=id;recNote='';recAt=0;syncRec()}
  function rcCMenu(btn,id){rcCMenuClose();rcCPick(id);var m=document.createElement('div');m.className='sq-menu';m.setAttribute('role','menu');
    m.innerHTML='<button type="button" role="menuitem" data-a="ren">Rename</button><button type="button" role="menuitem" data-a="trim">Trim &amp; edit</button><button type="button" role="menuitem" data-a="del" class="warn">Delete</button>';
    document.body.appendChild(m);rcMenuEl=m;
    var mo=document.querySelector('#rcList .sq-it[aria-current="true"] .sq-mo')||btn,r=mo.getBoundingClientRect(),mw=m.offsetWidth,mh=m.offsetHeight;
    m.style.left=Math.max(8,Math.min(innerWidth-mw-8,r.right-mw))+'px';m.style.top=(r.bottom+mh+8<innerHeight?r.bottom+4:r.top-mh-4)+'px';
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;var a=b.getAttribute('data-a');rcCMenuClose();feedback('tap');
      if(a==='ren'){recName.focus();if(recName.select) recName.select()}
      else if(a==='trim'){var ed=$('#recEd');if(ed){ed.open=true;ed.scrollIntoView({block:'start',behavior:'smooth'})}}
      else if(a==='del'){recDel.click();recDel.click()}});
    var fb=m.querySelector('button');if(fb) fb.focus()}
  (function(){var L=$('#rcList');if(!L) return;
    L.addEventListener('click',function(e){var it=e.target.closest('.sq-it');if(!it||it.classList.contains('dis')) return;var id=it.getAttribute('data-id');
      if(e.target.closest('.sq-mo')){rcCMenu(e.target.closest('.sq-mo'),id);return}rcCPick(id);feedback('tap')});
    L.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('sq-it')){e.preventDefault();rcCPick(e.target.getAttribute('data-id'))}});
    document.addEventListener('pointerdown',function(e){if(rcMenuEl&&!rcMenuEl.contains(e.target)&&!e.target.closest('#rcList .sq-mo')) rcCMenuClose()},true);
    recName.addEventListener('input',function(){var b=document.querySelector('#rcList .sq-it[aria-current="true"] .sq-tx b'),c=selectedRec();if(b&&c) b.textContent=c.name||'Take'})})();
  rcCards();
  recName.addEventListener('input',function(){
    var cur=selectedRec();
    if(!cur) return;
    cur.name=recName.value.slice(0,24);
    var o=recSelEl.options[recSelEl.selectedIndex];if(o)o.textContent=cur.name+' · '+fmtTime(cur.dur);
  });
  recName.addEventListener('change',function(){save();renderQuick()});
  (function(){var rq=$('#recQuick');if(rq) rq.addEventListener('change',function(){var cur=selectedRec();if(!cur) return;cur.btn=rq.checked;save();renderQuick();
    toast(rq.checked?'Added to Quick actions on the Drive screen.':'Removed from Quick actions.')})})();
  recDel.addEventListener('click',function(){
    var cur=selectedRec();
    if(!cur) return;
    if(!recDelArmed){
      recDelArmed=setTimeout(function(){recDelArmed=0;recDel.lastChild.textContent='Delete';recDel.classList.remove('warn')},3000);
      recDel.lastChild.textContent='Confirm';recDel.classList.add('warn');
      return;
    }
    clearTimeout(recDelArmed);recDelArmed=0;recDel.lastChild.textContent='Delete';recDel.classList.remove('warn');
    var rix=C.rec.indexOf(cur),rmod=store.active;
    C.rec=C.rec.filter(function(r){return r.id!==cur.id});
    recSel=null;recNote='Recording deleted.';save();syncRec();
    undoToast('"'+(cur.name||'Recording')+'" deleted',function(){if(store.active!==rmod||C.rec.indexOf(cur)>=0) return;C.rec.splice(Math.min(rix,C.rec.length),0,cur);recSel=cur.id;recNote='';save();syncRec();if(typeof renderQuick==='function') renderQuick()});
  });

  /* ---------- Backup ---------- */
  var ioText=$('#ioText'), ioApply=$('#ioApply'), ioMsg=$('#ioMsg');
  function exportJson(){
    return JSON.stringify({app:'mk6console',version:3,profiles:store.profiles.map(function(p){return {name:p.name,label:p.label||'',cfg:p.cfg}}),tpls:store.prefs.tpls});
  }
  function uniqueName(n){
    var base=n||'Imported model', name=base, k=2;
    while(store.profiles.some(function(p){return p.name===name})){name=(base.slice(0,20)+' ('+k+')');k++}
    return name;
  }
  function importText(text){
    ioApply.hidden=true;ioText.hidden=true;
    if(typeof text!=='string'||text.length>1500000){ioMsg.textContent='That file is too large to import.';return}
    var data;
    try{data=JSON.parse(text)}catch(e){ioMsg.textContent='That is not valid model data.';return}
    var list=data&&Array.isArray(data.profiles)?data.profiles:(data&&data.cfg?[data]:null);
    var hasT=!!(data&&Array.isArray(data.tpls)&&data.tpls.length);
    if((!list||!list.length)&&!hasT){ioMsg.textContent='No models found in that data.';return}
    list=list||[];
    var added=0;
    list.slice(0,MAX_MODELS).forEach(function(p){
      if(!p||typeof p!=='object'||store.profiles.length>=MAX_MODELS) return;
      store.profiles.push({id:uid(),name:uniqueName(tr(String(p.name||'Imported model').slice(0,24))),label:(typeof p.label==='string'?p.label.slice(0,24):''),cfg:sanitizeCfg(p.cfg)});
      added++;
    });
    var tAdd=0;
    if(data&&Array.isArray(data.tpls)) cleanTpls(data.tpls).forEach(function(t){if(store.prefs.tpls.length<10&&!store.prefs.tpls.some(function(o){return o.name===t.name})){store.prefs.tpls.push(t);tAdd++}});
    if(tAdd&&!added) save();
    if(added){save();syncProfiles()}
    ioMsg.textContent=(added?('Imported '+added+' model'+(added===1?'':'s')+'. Pick them in the Model list.'):(tAdd?'':(store.profiles.length>=MAX_MODELS?'Nothing could be imported: the model list is full ('+MAX_MODELS+'). Delete some models first.':'Nothing could be imported.')))+(tAdd?((added?' ':'')+'Imported '+tAdd+' layout template'+(tAdd===1?'':'s')+'.'):'');
  }
  // Restore can be started from Models as well as Backup, so every import / export result also shows as a message
  window.onImportText=function(t){importText(t);try{toast(ioMsg.textContent,4000)}catch(_){}};
  window.onFileResult=function(kind,result){
    if(result==='ok') ioMsg.textContent='Models saved to file.';
    else if(result==='cancel') ioMsg.textContent='Cancelled.';
    else ioMsg.textContent=kind==='export'?'Could not save the file.':'Could not read that file.';
    if(result!=='cancel') try{toast(ioMsg.textContent,4000)}catch(_){}
  };
  $('#exBtn').addEventListener('click',function(){
    var json=exportJson();
    if(NB){ioMsg.textContent='Choose where to save the file.';try{NB.exportFile('mk6-models.json',json)}catch(e){ioMsg.textContent='Could not save the file.'}return}
    ioText.hidden=false;ioApply.hidden=true;ioText.readOnly=true;ioText.value=json;ioText.focus();ioText.select();
    try{navigator.clipboard.writeText(json).catch(function(){})}catch(e){}
    ioMsg.textContent='Copy this text and keep it somewhere safe.';
  });
  $('#imBtn').addEventListener('click',function(){
    if(NB){ioMsg.textContent='Choose a model file.';try{NB.importFile()}catch(e){ioMsg.textContent='Could not read that file.'}return}
    ioText.hidden=false;ioApply.hidden=false;ioText.readOnly=false;ioText.value='';ioText.focus();
    ioMsg.textContent='Paste exported model data, then tap Apply import.';
  });
  ioApply.addEventListener('click',function(){importText(ioText.value)});

  /* ---------- Link, E-STOP, frames ---------- */
  var link=$('#link'), live=$('#live'), last=null, lastSend=0, sent=0, t0=performance.now(), lines=[];
  var hubMsg='';
  // hub status LED in the wiring: lit only while the status shows Hub active (link up, pairing done)
  function hubLinkUp(){return !!S.connected&&hubMsg!=='Pairing…'}
  // what the hub is really driving: nothing until the link is up (Hub active), back to 0 the moment it drops
  function liveO(i){return hubLinkUp()?(+rt.o[i]||0):0}
  var HUB_TEXT={off:'Bluetooth is off',btoff:'Bluetooth was switched off',denied:'Permission denied',unsupported:'BLE advertising not supported',error:'Bluetooth error'};
  S.bt=true;
  function paintBt(){
    var b=$('#btBtn');if(!b) return;
    b.setAttribute('data-bt',S.bt?'on':'off');
    b.setAttribute('aria-label',S.bt?'Bluetooth on':'Bluetooth off');
    b.title=S.bt?'Bluetooth is on':'Bluetooth is off. Tap to open Bluetooth settings.';
  }
  function readBt(){S.bt=(NB&&NB.btOn)?!!NB.btOn():true;if(S.bt&&typeof hubMsg==='string'&&!S.connected&&(hubMsg===HUB_TEXT.off||hubMsg===HUB_TEXT.btoff)){hubMsg='';paintLink()}paintBt()}
  (function(){var b=$('#btBtn');if(!b) return;b.addEventListener('click',function(){
    if(NB&&NB.btSettings){try{NB.btSettings()}catch(e){}}else toast(S.bt?'Bluetooth is on.':'Bluetooth is off.');
  })})();
  readBt();
  function paintLink(){
    link.setAttribute('aria-pressed',String(S.connected));
    paintLamps();
    var t=RH()?(hubMsg||(S.connected?'Hub active':'Connect hub')):(NB?(S.connected?'Practice on':'Practice off'):(S.connected?'Simulation on':'Simulation off'));
    $('#linkText').textContent=t;
    var hs=$('#hubStat');if(hs){hs.setAttribute('data-st',!S.connected?'off':(hubMsg==='Pairing…'?'busy':'on'));hs.querySelector('span').textContent=t}
    link.setAttribute('data-st',!S.connected?'off':(hubMsg==='Pairing…'?'busy':'on'));
    link.setAttribute('aria-label',S.connected?'Disconnect hub':'Connect hub');paintBt();
    // dashboard: widgets dim while the hub is not active; the lost banner goes away once the hub is back
    document.documentElement.classList.toggle('nolink',!S.connected);
    if(!S.connected) crzOff(true);
    var lb=$('#lostBanner');if(lb&&S.connected) lb.hidden=true;
    // While the hub is active, the dashboard's Edit / Reset / model picker are locked so they cannot be hit by accident
    ['#dbEdit','#dbReset','#dbModel'].forEach(function(q){var b=$(q);if(b) b.disabled=!!S.connected&&RH()&&!bdEditing});
    // upright board: editing is only for when the hub is stopped; starting the hub ends it
    if(S.connected&&RH()&&bdEditing&&!dashOn()&&typeof bdEditEnd==='function') bdEditEnd(true);
    if(typeof bdEditPaint==='function') bdEditPaint();
    if(!S.connected) refs.forEach(function(r){r.sent.textContent='not sent'});
  }
  link.addEventListener('click',function(){
    if(bdEditing){toast('Finish editing first, then connect the hub.');return}
    last=null;
    if(RH()){
      if(S.connected){wantLink=false;NB.stop();S.connected=false;hubMsg='';stopPlay(true);if(store.prefs.linkOn){store.prefs.linkOn=false;save()}}
      else{
        if(!hubsReady()) return;
        sendHall();
        wantLink=true;hubMsg='Pairing…';S.connected=true;
        NB.start(hubMods());
      }
      paintLink();return;
    }
    S.connected=!S.connected;paintLink();
  });
  // Auto-reconnect: if the hub link was on when the app went to the background, bring it back (channels at zero) on return
  var wantLink=false,resumeAt=0,relinkTries=0;
  // battery: keep the screen awake while a hub is linked, and for 2 minutes after it stops; then let the phone dim as usual
  var AWK={on:null,tm:0};
  function awake(on){clearTimeout(AWK.tm);if(on){if(AWK.on!==true){AWK.on=true;try{NB&&NB.keepAwake&&NB.keepAwake(true)}catch(_){}}return}
    AWK.tm=setTimeout(function(){if(S.connected) return;AWK.on=false;try{NB&&NB.keepAwake&&NB.keepAwake(false)}catch(_){}},120000)}
  window.onHubState=function(s){
    setTimeout(function(){awake(!!S.connected)},0);
    if(!RH()&&s!=='stopped') return;
    last=null;
    if(s==='connecting'){S.connected=true;hubMsg='Pairing…'}
    else if(s==='ready'){S.connected=true;hubMsg='';relinkTries=0;feedback('ok');setTimeout(function(){try{window.mk6ProbAuto&&window.mk6ProbAuto()}catch(_){}},800);if(RH()&&!store.prefs.linkOn){store.prefs.linkOn=true;save()}}
    else if(s==='stopped'){
      if(S.connected&&window.mk6PadEv) window.mk6PadEv('link');
      S.connected=false;hubMsg='';stopPlay(true);
      if(wantLink&&RH()&&store.prefs.relink&&S.bt!==false&&!S.estop&&Date.now()-resumeAt<3000&&relinkTries<3){
        if(!hubsReady()) return;sendHall();relinkTries++;zeroAll();hubMsg='Pairing…';S.connected=true;
        try{NB.start(hubMods());toast('Reconnecting the hub. Motors are at zero.',4000)}catch(e){S.connected=false;hubMsg=''}
      }
    }
    else{
      wantLink=false;if(store.prefs.linkOn){store.prefs.linkOn=false;save()}
      var was=S.connected&&(s==='error');
      S.connected=false;hubMsg=HUB_TEXT[s]||'Error';live.textContent=hubMsg;stopPlay(true);feedback('lost');
      if(was){toast('Hub link lost. Motors stopped.',6000);var lb2=$('#lostBanner');if(lb2) lb2.hidden=false}
    }
    paintLink();
  };
  (function(){var lb=$('#lostBanner');if(lb) lb.addEventListener('click',function(){lb.hidden=true})})();
  var es=$('#estop'), banner=$('#esBanner');
  function paintEstop(){
    if(S.estop) crzOff(true);
    es.setAttribute('aria-pressed',String(S.estop));
    es.textContent=S.estop?'Release':'E-Stop';es.setAttribute('aria-label',S.estop?'Release emergency stop':'Emergency stop');
    banner.hidden=!S.estop;
    paintLamps();
    syncLock();paintRec();
  }
  // Start / stop button in 'Output only' mode: the hub link stays up, but every channel is held at 0 while outputs are off
  function toggleOut(it){
    S.outOff=!S.outOff;
    S.outMsk=[it.o0,it.o1,it.o2,it.o3,it.o4,it.o5].map(function(x){return x!==0});
    if(S.outOff){stopRecord();stopPlay(false);for(var i=0;i<NMAX;i++) if(isActive(i)&&S.outMsk[i%PER]) setT(i,0,false)}
    last=null;tick();
    live.textContent=S.outOff?'Hub output is off: the chosen channels are held at 0':'Hub output is on';
  }
  // E-Stop black box: the last 10 s of every channel's output, kept while running and frozen when E-Stop goes on
  var BBX={buf:[],last:0}, BBK='mk6bb';
  function bbRec(now){
    if(S.estop||now-BBX.last<90) return;BBX.last=now;
    var t=Date.now(),o=new Array(NMAX);for(var i=0;i<NMAX;i++) o[i]=Math.round(rt.o[i]||0);
    BBX.buf.push({t:t,o:o});while(BBX.buf.length&&t-BBX.buf[0].t>10500) BBX.buf.shift();
  }
  function bbLoad(){try{var a=JSON.parse(localStorage.getItem(BBK)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
  function bbSave(){
    var at=Date.now(),buf=BBX.buf.slice();if(buf.length<2) return;
    var o=new Array(NMAX);for(var i=0;i<NMAX;i++) o[i]=Math.round(rt.o[i]||0);buf.push({t:at,o:o});
    var used=activeIdx().filter(function(c){return buf.some(function(p){return p.o[c]!==0})});
    if(!used.length) used=activeIdx().slice(0,4);
    var rec={at:at,m:(store.profiles.filter(function(p){return p.id===store.active})[0]||{}).name||'',
      ch:used.map(function(c){return {t:tagOf(c),n:C.ch[c].name}}),d:buf.map(function(p){return [p.t-at].concat(used.map(function(c){return p.o[c]}))})};
    var a=bbLoad();a.unshift(rec);a=a.slice(0,3);try{localStorage.setItem(BBK,JSON.stringify(a))}catch(e){}
    BBX.buf=[];
  }
  function setEstop(on){
    if(S.estop===on) return;
    setTimeout(function(){if(window.mk6PadEv) window.mk6PadEv(on?'estop':'estopoff')},0);
    if(on) bbSave();
    S.estop=on;
    stopRecord();stopPlay(false);
    zeroAll();
    last=null;tick();paintEstop();
    live.textContent=S.estop?'E-Stop is on: every channel is locked at 0':'E-Stop released';
    feedback(S.estop?'estop':'release');
  }
  es.addEventListener('click',function(){setEstop(!S.estop)});
  // The on-screen E-Stop button is gone: Volume Up turns E-Stop on (MainActivity sends the key here),
  // and only a tap on the red banner releases it, so a second panic press never restarts the motors.
  window.mk6VolUp=function(){if(!S.estop) setEstop(true);else toast('E-Stop is on. Tap the red banner to release it.')};
  banner.setAttribute('tabindex','0');
  banner.addEventListener('click',function(){if(S.estop){setEstop(false);feedback('ok')}});
  banner.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&S.estop){e.preventDefault();setEstop(false)}});

  // the frame log is only written to the page while it is on screen (it used to re-layout on every frame sent)
  var LOGVIS=!window.IntersectionObserver, logDirty=false;
  function logFlush(){logDirty=false;var el=$('#log');el.textContent=lines.join('\n');el.scrollTop=el.scrollHeight}
  if(window.IntersectionObserver&&$('#log')) new IntersectionObserver(function(es){LOGVIS=es[es.length-1].isIntersecting;if(LOGVIS&&logDirty) logFlush()}).observe($('#log'));
  function logFrame(f){
    var s=((performance.now()-t0)/1000).toFixed(1).padStart(6,' ');
    var slots=activeSlots(), multi=slots.length>1;
    slots.forEach(function(sl,n){
      var part=f.slice(n*PER,n*PER+PER).map(function(v,j){return L[j]+fmt(v).padStart(4,' ')}).join(' ');
      lines.push(s+'s  '+(multi?'M'+(C.hubs[sl]+1)+' ':'')+part);
    });
    while(lines.length>60) lines.shift();
    if(LOGVIS) logFlush(); else logDirty=true;
  }

  // battery saver: after 5 s with every output at 0 the radio advertises less often; the first non-zero frame brings full rate back
  var SAV={idle:false,since:0};
  function saverStep(moving,now){
    var on=!!store.prefs.saver&&RH()&&!!(NB&&NB.idle)&&S.connected&&hubMsg!=='Pairing…';
    if(!on||moving){SAV.since=0;if(SAV.idle){SAV.idle=false;try{NB.idle(false)}catch(_){}}return}
    if(!SAV.since) SAV.since=now;
    if(!SAV.idle&&now-SAV.since>5000){SAV.idle=true;try{NB.idle(true)}catch(_){}}
  }
  window.mk6Saver=function(){return SAV.idle};
  function tick(){
    padPoll();tiltStep();bbRec(performance.now());
    if(C.layout==='board') paintBoard();
    var now=performance.now();
    stepRecord(now);stepPlay(now);swStep(now);
    safetyStep(now);
    var vals=outStep();
    for(var i=0;i<NMAX;i++){
      if(!isActive(i)) continue;
      var o=Math.round(rt.o[i]),v=vals[i];
      var r=refs[i]||chRef(i);
      var rk=o+'|'+(S.estop?1:0)+(S.play?1:0)+(r.locked?1:0)+(S.connected?v:'')+(C.ch[i].kind==='light'?(rt.t[i]>0?'L':'l'):'');
      if(r._rk===rk) continue;r._rk=rk;
      r.track.classList.toggle('dis',!!(S.estop||S.play||r.locked));
      r.fill.style.setProperty('--lf',String((50+Math.min(0,o)/2)/100));
      r.fill.style.setProperty('--wf',String(Math.abs(o)/200));
      r.track.classList.toggle('neg',o<0);
      r.track.classList.toggle('idle',o===0);
      r.meter.style.setProperty('--m',String(Math.abs(o)));
      r.mw.classList.toggle('up',o>0);r.mw.classList.toggle('down',o<0);r.mw.classList.toggle('neg',o<0);
      if(S.connected) r.sent.textContent='out '+fmt(v);
      if(C.ch[i].kind==='light'){var lon=rt.t[i]>0;r.ltOn.setAttribute('aria-checked',String(lon));var lt2=lon?'On':'Off';if(r.ltOn.textContent!==lt2) r.ltOn.textContent=lt2}
    }
    if(S.rec||S.play) paintRecStatus(now);
    if(!S.connected) return;
    var frame=frameOf(vals);
    var changed=!last||last.length!==frame.length||frame.some(function(v,k){return v!==last[k]});
    var moving=frame.some(function(v){return v!==0});
    saverStep(moving,now);
    if(changed||now-lastSend>(moving?150:1000)){
      transport.send(frame,changed);
      last=frame;lastSend=now;sent++;
      $('#count').textContent=sent+' frames';
    }
  }

  syncAll();
  paintLink();
  paintEstop();

  // ---- Sequences and quick actions ----
  var seqSel=$('#seqSel'), seqName=$('#seqName'), seqLoop=$('#seqLoop'), seqReps=$('#seqReps'), seqSpeed=$('#seqSpeed'), seqDelay=$('#seqDelay'), seqInfo=$('#seqInfo');
  var seqRun=$('#seqRun'), quickCard=$('#quickCard'), quickEl=$('#quick'), seqCur_=null, quickBtns=[];
  function setSeqNote(t){var a=$('#seqNote'),b=$('#qNote');if(a)a.textContent=t||'';if(b)b.textContent=t||''}
  // build 167: any sequence without tracks (older data put straight into C) gets them
  function seqFix(){(C.seq||[]).forEach(function(q){if(!q.tk||!Array.isArray(q.tk.b)) q.tk=stepsToTk(seqNorm(Array.isArray(q.steps)?q.steps:[]))})}
  function seqCur(){seqFix();
    var f=C.seq.filter(function(x){return x.id===seqCur_})[0];
    return f||C.seq[0]||null;
  }
  function paintSeqInfo(){
    var sq=seqCur();
    if(!sq){seqInfo.textContent='No sequence yet.';return}
    var n=sq.tk.b.length,run=tkRunLen(sq.tk)/(sq.speed||1);
    seqInfo.textContent=n+' block'+(n===1?'':'s')+' · '+run.toFixed(1)+' s'+(run*1000>MAX_REC_MS?' (too long: only the first 90 s run)':'');
  }
  var recQBtns=[];
  function runRecBtn(r){
    if(S.play&&S.play.rid===r.id&&!S.play.paused){stopPlay(true);return}
    if(S.play&&S.play.paused) stopPlay(true);
    if(S.play||S.rec||S.estop) return;
    startPlay(r,{rid:r.id});
  }
  // build 159: Drive tools › Quick actions: one switch per sequence and recording
  var QAI={seq:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H3" /><path d="M10 12H3" /><path d="M10 19H3" /><path d="M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z" /></svg>',rec:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1" /><circle cx="12" cy="12" r="10" /></svg>'};
  function qaPaint(){
    var L=$('#qaList');if(!L) return;L.innerHTML='';
    var add=function(kind,o){var r=document.createElement('div');r.className='qa-row';
      r.innerHTML='<i style="--k:'+(kind==='seq'?'#EF9F27':'#E24B4A')+'">'+QAI[kind]+'</i><span><b></b><small></small></span><button class="qa-sw" type="button" role="switch"></button>';
      r.querySelector('b').textContent=o.name||'';r.querySelector('small').textContent=kind==='seq'?'Sequence':'Recording · '+fmtTime(o.dur||0);
      var sw=r.querySelector('.qa-sw'),on=function(){return kind==='seq'?!o.nq:!!o.btn};sw.setAttribute('aria-checked',String(on()));sw.setAttribute('aria-label',o.name||'');
      sw.addEventListener('click',function(){if(kind==='seq'){if(o.nq) delete o.nq; else o.nq=true}else o.btn=!o.btn;save();renderQuick();sw.setAttribute('aria-checked',String(on()))});
      L.appendChild(r)};
    C.seq.forEach(function(q){add('seq',q)});C.rec.forEach(function(q){add('rec',q)});
    $('#qaNone').hidden=!!(C.seq.length||C.rec.length);
  }
  window.mk6QaPaint=qaPaint;
  // build 239: Quick actions as tiles: kind icon, name, what it does (blocks, length, loop, channels), a play key and a progress line
  var QCH=['#E24B4A','#1D9E75','#378ADD','#EF9F27','#9B6BD8','#9C6B3F'];
  function qaTile(kind,o,meta,chs){
    var b=document.createElement('button');b.type='button';b.className='qa-t'+(kind==='rec'?' qrec':'');
    b.innerHTML='<span class="qg" aria-hidden="true"></span><i class="qi" style="--k:'+(kind==='seq'?'#EF9F27':'#E24B4A')+'">'+QAI[kind]+'</i><span class="qt"><b></b><small></small><span class="qcs"></span></span><span class="qbar" aria-hidden="true"></span>';
    b.querySelector('b').textContent=o.name||'';var sm=b.querySelector('small'),cs=b.querySelector('.qcs');
    meta.forEach(function(m){var e=document.createElement('span');e.textContent=m;sm.appendChild(e)});
    (chs||[]).slice(0,6).forEach(function(c){var e=document.createElement('em');e.className='qc';e.style.setProperty('--cc',QCH[c%6]);e.textContent='ABCDEF'[c%6]+(c>=6?Math.floor(c/6)+1:'');cs.appendChild(e)});
    if(chs&&chs.length>6){var e=document.createElement('em');e.className='qc qc-more';e.textContent='+'+(chs.length-6);cs.appendChild(e)}
    return b}
  function renderQuick(){
    quickEl.innerHTML='';quickBtns=[];recQBtns=[];seqFix();
    var rq=C.rec.filter(function(r){return r.btn});
    quickCard.hidden=!C.seq.some(function(q){return !q.nq})&&!rq.length;
    C.seq.forEach(function(sq){
      if(sq.nq) return; // build 159: hidden on the Quick actions page
      var n=sq.tk.b.length,run=tkRunLen(sq.tk)/(sq.speed||1),chs=[];sq.tk.b.forEach(function(q){if(chs.indexOf(q.c)<0) chs.push(q.c)});chs.sort(function(a,c){return a-c});
      var meta=[n?(n+' block'+(n===1?'':'s')):'Empty',n?(run<60?run.toFixed(1)+' s':fmtTime(run*1000)):''];if(sq.loop) meta.push('Loop');else if(sq.reps>1) meta.push('\u00d7'+sq.reps);
      var b=qaTile('seq',sq,meta.filter(Boolean),chs);
      b.addEventListener('click',function(){runSeq(sq.id)});
      quickEl.appendChild(b);quickBtns.push({b:b,sq:sq});
    });
    // recordings ticked "Show as a quick button" replay with one tap
    rq.forEach(function(r){
      var b=qaTile('rec',r,['Recording',fmtTime(r.dur||0)]);
      b.addEventListener('click',function(){noteInput();runRecBtn(r)});
      quickEl.appendChild(b);recQBtns.push({b:b,r:r});
    });
    var qn=$('#qaCount');if(qn) qn.textContent=String(quickBtns.length+recQBtns.length);
    paintQuick();
  }
  var qaEd=$('#qaEdit');if(qaEd) qaEd.addEventListener('click',function(){if(typeof v2Go==='function') v2Go('d-qa');else mk6Go('d-qa')});
  var qaRaf=0;
  function qaProg(){qaRaf=0;var any=false,now=performance.now();
    quickBtns.concat(recQBtns).forEach(function(q){if(!q.b.classList.contains('on')||!S.play){q.b.style.removeProperty('--p');return}any=true;
      var d=S.play.rec&&S.play.rec.dur||1,t=((S.play.paused||now)-S.play.start)%(d||1);q.b.style.setProperty('--p',Math.max(0,Math.min(1,t/d)).toFixed(3))});
    if(any) qaRaf=requestAnimationFrame(qaProg)}
  function qaKey(b,on,dis){if(b.classList.contains('on')!==on) b.classList.toggle('on',on);var g=b.querySelector('.qg'),t=on?'\u25A0':'\u25B6';if(g.textContent!==t) g.textContent=t;
    if(b.disabled!==dis) b.disabled=dis;b.setAttribute('aria-label',(on?'Stop ':'Play ')+b.querySelector('b').textContent)}
  function paintQuick(){
    seqFix();
    if(!quickBtns) return;
    recQBtns.forEach(function(q){var mine=!!(S.play&&S.play.rid===q.r.id);qaKey(q.b,mine,!mine&&(!!S.rec||!!S.play||S.estop))});
    quickBtns.forEach(function(q){var mine=!!(S.play&&S.play.seq===q.sq.id);qaKey(q.b,mine,!mine&&(!!S.rec||!!S.play||S.estop||!q.sq.tk.b.length))});
    if(!qaRaf&&S.play) qaRaf=requestAnimationFrame(qaProg);else if(!S.play) quickBtns.concat(recQBtns).forEach(function(q){q.b.style.removeProperty('--p')});
    sqPlayPaint();
    var cur=seqCur();
    seqRun.textContent=(S.play&&cur&&S.play.seq===cur.id)?'Stop':'Run';
    seqRun.disabled=!cur||!cur.tk.b.length||(!S.play&&(S.estop||!!S.rec))||(!!S.play&&S.play.seq!==cur.id);
    if(typeof paintBoard==='function') paintBoard();
  }
  function runSeq(id){
    var sq=C.seq.filter(function(x){return x.id===id})[0];
    if(!sq) return;
    if(S.play&&S.play.seq===id){stopPlay(true);setSeqNote('');return}
    setSeqNote('');
    if(S.play||S.rec||S.estop||!sq.tk.b.length) return;
    startPlay(compileSeq(sq),{seq:id,loop:sq.loop,reps:sq.reps,delay:sq.delay});
  }
  function syncSeq(){
    if(!seqSel) return;
    var cur=seqCur();seqCur_=cur?cur.id:null;
    seqSel.innerHTML='';
    if(!C.seq.length){var o=document.createElement('option');o.value='';o.textContent='No sequences yet';seqSel.appendChild(o)}
    C.seq.forEach(function(x){var o=document.createElement('option');o.value=x.id;o.textContent=x.name||'(unnamed)';seqSel.appendChild(o)});
    if(cur) seqSel.value=cur.id;
    seqSel.disabled=!C.seq.length;
    seqName.value=cur?cur.name:'';seqName.disabled=!cur;
    seqLoop.checked=!!(cur&&cur.loop);seqLoop.disabled=!cur;
    seqReps.value=String(cur?cur.reps:1);seqSpeed.value=String(cur?cur.speed:1);seqDelay.value=String(cur?cur.delay:0);
    seqReps.disabled=!cur||!!cur.loop;seqSpeed.disabled=!cur;seqDelay.disabled=!cur;
    $('#seqDup').disabled=!cur||C.seq.length>=MAX_SEQ;
    $('#seqDel').disabled=!cur;
    $('#seqNew').disabled=C.seq.length>=MAX_SEQ;
    paintSeqInfo();sqPaint();renderQuick();buildGpMap();if(window.mk6GpCmb) window.mk6GpCmb();if(typeof tkRender==='function') tkRender();
  }
  seqSel.addEventListener('change',function(){seqCur_=seqSel.value;syncSeq()});
  seqName.addEventListener('input',function(){
    var c=seqCur();if(!c) return;c.name=seqName.value.slice(0,24);
    var o=seqSel.options[seqSel.selectedIndex];if(o)o.textContent=c.name||'(unnamed)';
    quickBtns.forEach(function(q){if(q.sq===c)q.b.textContent='\u25B6 '+c.name});
  });
  seqName.addEventListener('change',function(){save();renderQuick();sqPaint()});
  seqLoop.addEventListener('change',function(){var c=seqCur();if(c){c.loop=seqLoop.checked;seqReps.disabled=!!c.loop;save()}});
  seqReps.addEventListener('change',function(){var c=seqCur();if(c){c.reps=pickOf(seqReps.value,[1,2,3,5,10],1);save()}});
  seqSpeed.addEventListener('change',function(){var c=seqCur();if(c){c.speed=pickOf(seqSpeed.value,[0.5,0.75,1,1.5,2],1);save();paintSeqInfo()}});
  seqDelay.addEventListener('change',function(){var c=seqCur();if(c){c.delay=pickOf(seqDelay.value,[0,1,2,3,5,10],0);save()}});
  $('#seqNew').addEventListener('click',function(){
    if(C.seq.length>=MAX_SEQ) return;
    var n={id:uid(),name:'Sequence '+(C.seq.length+1),loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:activeIdx().slice(0,4),z:null,mk:[]}};
    C.seq.push(n);seqCur_=n.id;save();syncSeq();
  });
  $('#seqDup').addEventListener('click',function(){
    var c=seqCur();if(!c||C.seq.length>=MAX_SEQ) return;
    var n=JSON.parse(JSON.stringify(c));n.id=uid();n.name=(c.name+' copy').slice(0,24);
    C.seq.push(n);seqCur_=n.id;save();syncSeq();
  });
  $('#seqDel').addEventListener('click',function(){
    var c=seqCur();if(!c) return;
    if(S.play&&S.play.seq===c.id) stopPlay(true);
    var six=C.seq.indexOf(c),smod=store.active;
    C.seq=C.seq.filter(function(x){return x!==c});seqCur_=null;save();syncSeq();
    undoToast('"'+(c.name||'Sequence')+'" deleted',function(){if(store.active!==smod||C.seq.indexOf(c)>=0) return;C.seq.splice(Math.min(six,C.seq.length),0,c);seqCur_=c.id;save();syncSeq();renderQuick()});
  });
  seqRun.addEventListener('click',function(){var c=seqCur();if(c) runSeq(c.id)});
  // ---- build 219 · Sequences page: one card per sequence (▶ runs it, ⋮ for Rename / Copy / Delete), settings as chips ----
  var SQI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H3"/><path d="M10 12H3"/><path d="M10 19H3"/><path d="M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z"/></svg>',
      SQPLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',SQSTOP='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
      SQMORE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  var SQOPT={reps:[[1,'1×'],[2,'2×'],[3,'3×'],[5,'5×'],[10,'10×']],speed:[[0.5,'0.5×'],[0.75,'0.75×'],[1,'1×'],[1.5,'1.5×'],[2,'2×']],delay:[[0,'Now'],[1,'1 s'],[2,'2 s'],[3,'3 s'],[5,'5 s'],[10,'10 s']]};
  var SQSEL={reps:seqReps,speed:seqSpeed,delay:seqDelay},sqMenuEl=null;
  function sqEsc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function sqMeta(q){var n=q.tk.b.length,run=tkRunLen(q.tk)/(q.speed||1);
    return n?(n+' block'+(n===1?'':'s')+' · '+run.toFixed(1)+' s'+(q.loop?' · Loop':q.reps>1?' · Repeat '+q.reps+'×':'')):'Empty · 0 blocks'}
  function sqTl(q){var e=tkEnd(q.tk);if(!e) return '';var h='';q.tk.b.forEach(function(b){h+='<i style="left:'+(b.t/e*100).toFixed(2)+'%;width:'+Math.max(1.5,b.d/e*100-.8).toFixed(2)+'%;background:'+tkCol(b.c)+'"></i>'});return '<span class="sq-tl" aria-hidden="true">'+h+'</span>'}
  // build 228: start an empty sequence from a ready pattern
  function sqTpl(q,t){var act=activeIdx(),mot=act.filter(function(i){return C.ch[i].kind!=='light'}),lit=act.filter(function(i){return C.ch[i].kind==='light'});
    var m=mot.length?mot[0]:act[0],l=lit.length?lit[0]:(act[2]!=null?act[2]:act[0]),b=[],nm='';
    if(m==null){toast('Turn on a channel first.');return}
    if(t==='bf'){nm='Back and forth';b=[{c:m,t:0,d:2,p:60,e:0,m:0},{c:m,t:2.5,d:2,p:-60,e:0,m:0}]}
    else if(t==='bl'){nm='Blink lights';for(var k=0;k<5;k++) b.push({c:l,t:k,d:0.5,p:100,e:0,m:0})}
    else{nm='Crane lift';b=[{c:m,t:0,d:2,p:60,e:0,m:0},{c:m,t:3,d:2,p:-60,e:0,m:0}]}
    q.tk.b=b;q.name=nm;var u=[];b.forEach(function(x){if(u.indexOf(x.c)<0) u.push(x.c)});q.tk.l=u.concat(act.filter(function(i){return u.indexOf(i)<0})).slice(0,Math.max(4,u.length));
    save();syncSeq();feedback('ok');toast(nm+' added. Open the editor to change it.')}
  function sqPaint(){
    var L=$('#sqList');if(!L||!SQOPT) return;sqMenuClose();var cur=seqCur();
    var cnt=$('#sqCount');if(cnt) cnt.textContent=C.seq.length?(C.seq.length+' · tap ▶ to run'):'';
    if(!C.seq.length){L.innerHTML='<div class="sq-none">No sequences yet. Tap + New to make one.</div>'}
    else L.innerHTML=C.seq.map(function(q){var on=cur&&q.id===cur.id;
      return '<div class="sq-it" role="listitem" tabindex="0" data-id="'+sqEsc(q.id)+'" aria-current="'+(on?'true':'false')+'"><span class="sq-ic">'+SQI+'</span><span class="sq-tx"><b>'+sqEsc(q.name||'(unnamed)')+'</b><small>'+sqEsc(sqMeta(q))+'</small>'+sqTl(q)+'</span>'+
        (q.tk.b.length?'':'<button class="sq-add" type="button">+ Add blocks</button><small class="sq-tpll">Or start from a pattern</small><span class="sq-tpl"><button type="button" data-t="bf">Back &amp; forth</button><button type="button" data-t="bl">Blink lights</button><button type="button" data-t="cl">Crane lift</button></span>')+'<button class="sq-pl" type="button" aria-label="Run '+sqEsc(q.name||'sequence')+'">'+SQPLAY+'</button><button class="sq-mo" type="button" aria-label="More for '+sqEsc(q.name||'sequence')+'">'+SQMORE+'</button></div>'}).join('');
    var sf=$('#sqFind');if(!sf&&L.parentNode){sf=document.createElement('label');sf.className='v2-search sq-find';sf.id='sqFind';sf.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input type="search" autocomplete="off" aria-label="Search sequences">';L.parentNode.insertBefore(sf,L);
      sf.querySelector('input').addEventListener('input',function(){var v=this.value.trim().toLowerCase();[].forEach.call(document.querySelectorAll('#sqList .sq-it'),function(it){var n=(it.querySelector('.sq-tx b')||{}).textContent||'';it.hidden=!!v&&n.toLowerCase().indexOf(v)<0})})}
    if(sf){var many=C.seq.length>=6;sf.hidden=!many;var si=sf.querySelector('input');si.placeholder='Search '+C.seq.length+' sequences…';if(!many&&si.value){si.value=''}else if(si.value) si.dispatchEvent(new Event('input'))}
    var set=$('#sqSet');if(set) set.hidden=!cur;
    var st=$('#sqSetT');if(st&&cur) st.textContent=(cur.name||'Sequence')+' · settings';
    Array.prototype.forEach.call(document.querySelectorAll('#sqSet .sq-chip'),function(ch){var k=ch.getAttribute('data-k'),b=ch.querySelector('b');if(!cur) return;
      if(k==='loop'){b.textContent=cur.loop?'On':'Off';ch.setAttribute('aria-checked',String(!!cur.loop));return}
      var v=cur[k],o=SQOPT[k].filter(function(x){return x[0]===v})[0];b.textContent=o?o[1]:String(v);ch.disabled=k==='reps'&&!!cur.loop});
    sqPlayPaint();
  }
  function sqPlayPaint(){if(!SQPLAY) return;Array.prototype.forEach.call(document.querySelectorAll('#sqList .sq-it'),function(it){
    var q=C.seq.filter(function(x){return x.id===it.getAttribute('data-id')})[0],b=it.querySelector('.sq-pl');if(!q||!b) return;
    var mine=!!(S.play&&S.play.seq===q.id),d=!mine&&(!!S.rec||!!S.play||S.estop||!q.tk.b.length);
    if(b.classList.contains('on')!==mine){b.classList.toggle('on',mine);b.innerHTML=mine?SQSTOP:SQPLAY;b.setAttribute('aria-label',(mine?'Stop ':'Run ')+(q.name||'sequence'))}
    if(b.disabled!==d) b.disabled=d})}
  function sqPick(id){if(seqCur_===id) return;seqCur_=id;syncSeq()}
  function sqMenuClose(){if(sqMenuEl){sqMenuEl.remove();sqMenuEl=null;return true}return false}
  window.mk6SqMenuClose=sqMenuClose;
  function sqMenu(btn,id){sqMenuClose();sqPick(id);var q=seqCur();if(!q) return;
    var m=document.createElement('div');m.className='sq-menu';m.setAttribute('role','menu');
    m.innerHTML='<button type="button" role="menuitem" data-a="ren">Rename</button><button type="button" role="menuitem" data-a="dup"'+(C.seq.length>=MAX_SEQ?' disabled':'')+'>Copy</button><button type="button" role="menuitem" data-a="del" class="warn">Delete</button>';
    document.body.appendChild(m);sqMenuEl=m;
    var it=document.querySelector('#sqList .sq-it[data-id="'+(window.CSS&&CSS.escape?CSS.escape(id):id)+'"] .sq-mo')||btn,r=it.getBoundingClientRect(),mw=m.offsetWidth,mh=m.offsetHeight;
    m.style.left=Math.max(8,Math.min(innerWidth-mw-8,r.right-mw))+'px';m.style.top=(r.bottom+mh+8<innerHeight?r.bottom+4:r.top-mh-4)+'px';
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;var a=b.getAttribute('data-a');sqMenuClose();feedback('tap');
      if(a==='ren'){seqName.focus();seqName.select&&seqName.select()}else if(a==='dup') $('#seqDup').click(); else if(a==='del') $('#seqDel').click()});
    var fb=m.querySelector('button');if(fb) fb.focus()}
  (function(){var L=$('#sqList');if(!L) return;
    L.addEventListener('click',function(e){var it=e.target.closest('.sq-it');if(!it) return;var id=it.getAttribute('data-id');
      if(e.target.closest('.sq-pl')){noteInput&&noteInput();runSeq(id);paintQuick();return}
      if(e.target.closest('.sq-mo')){sqMenu(e.target.closest('.sq-mo'),id);return}
      var tb=e.target.closest('.sq-tpl [data-t]');if(tb){var q0=C.seq.filter(function(x){return x.id===id})[0];if(q0) sqTpl(q0,tb.getAttribute('data-t'));return}
      if(e.target.closest('.sq-add')){sqPick(id);feedback('tap');var sb=$('#seqBlocks');if(sb) sb.click();return}
      sqPick(id);feedback('tap')});
    L.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('sq-it')){e.preventDefault();sqPick(e.target.getAttribute('data-id'))}});
    document.addEventListener('pointerdown',function(e){if(sqMenuEl&&!sqMenuEl.contains(e.target)&&!e.target.closest('.sq-mo')) sqMenuClose()},true);
    Array.prototype.forEach.call(document.querySelectorAll('#sqSet .sq-chip'),function(ch){ch.addEventListener('click',function(){var c=seqCur();if(!c) return;var k=ch.getAttribute('data-k');
      if(k==='loop'){seqLoop.checked=!c.loop;seqLoop.dispatchEvent(new Event('change'))}
      else{var o=SQOPT[k],i=o.map(function(x){return x[0]}).indexOf(c[k]);var nx=o[(i+1)%o.length][0];SQSEL[k].value=String(nx);SQSEL[k].dispatchEvent(new Event('change'))}
      feedback('tick');sqPaint()})});
    seqName.addEventListener('input',function(){var c=seqCur();if(!c) return;var it=document.querySelector('#sqList .sq-it[aria-current="true"] .sq-tx b');if(it) it.textContent=c.name||'(unnamed)';var st=$('#sqSetT');if(st) st.textContent=(c.name||'Sequence')+' · settings'});
  })();
  syncSeq();
  // build 159: one short vibration per kind of action (follows the Vibration setting)
  function mk6Hap(kind){if(store.prefs.haptic===false) return;var ms={tap:10,drag:8,drop:20,limit:15}[kind]||10;
    if(NB&&NB.haptic){try{NB.haptic(kind)}catch(_){}}else if(navigator.vibrate){try{navigator.vibrate(ms)}catch(_){}}}
  $('#seqBlocks').addEventListener('click',function(){tkOpen()});
  // landscape dashboard: ••• > Blocks opens the same editor
  $('#dbBlocks').addEventListener('click',function(){var m=$('#dbMore');if(m&&m.getAttribute('aria-expanded')==='true') m.click();tkOpen()});

  // ---- Feedback (sound, vibration), toast, safety ----
  var AC=null, toastEl=$('#toast'), toastTimer=0;
  function beep(freqs,dur){
    if(!store.prefs.sound) return;
    try{
      AC=AC||new (window.AudioContext||window.webkitAudioContext)();
      if(AC.state==='suspended'&&AC.resume) AC.resume();
      var t=AC.currentTime;
      freqs.forEach(function(f,i){
        var o=AC.createOscillator(),g=AC.createGain(),st=t+i*dur;
        o.type='square';o.frequency.value=f;
        g.gain.setValueAtTime(0.07,st);g.gain.exponentialRampToValueAtTime(0.0001,st+dur*0.9);
        o.connect(g);g.connect(AC.destination);o.start(st);o.stop(st+dur);
      });
    }catch(e){}
  }
  var FB={estop:[[440,440],0.12,'estop'],release:[[600,800],0.1,'ok'],ok:[[700,900],0.09,'ok'],lost:[[500,300],0.2,'lost'],warn:[[880,880,880],0.16,'warn'],idle:[[700,500,350],0.14,'warn'],hold:[[700,900],0.09,'hold'],tap:[[],0,'tap'],tick:[[],0,'tick'],success:[[660,990],0.08,'success']};
  var FBLAST={};
  // a short click, used by the dial selector for each position (follows the Sound setting)
  function clickSnd(){
    if(!store.prefs.sound) return;
    try{
      AC=AC||new (window.AudioContext||window.webkitAudioContext)();
      if(AC.state==='suspended'&&AC.resume) AC.resume();
      var t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
      o.type='square';o.frequency.setValueAtTime(1900,t);o.frequency.exponentialRampToValueAtTime(700,t+.025);
      g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+.03);
      o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.035);
    }catch(e){}
  }
  function feedback(kind){
    var f=FB[kind];if(!f) return;
    if(kind==='warn'||kind==='idle'){var nw=Date.now();if(nw-(FBLAST.w||0)<2500) return;FBLAST.w=nw}
    if(f[0].length) beep(f[0],f[1]);
    if(store.prefs.haptic&&NB&&NB.haptic){try{NB.haptic(f[2])}catch(e){}}
  }
  // a toast with Undo for 6 s after something is deleted
  var UNDO={el:null,tm:0};
  function undoToast(msg,fn){
    if(!UNDO.el){var d=document.createElement('div');d.className='undo-t';d.setAttribute('role','status');
      d.innerHTML='<span class="ur" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="ub" cx="18" cy="18" r="15"/><circle class="uf" cx="18" cy="18" r="15"/></svg><b></b></span><span class="um"></span><button type="button" class="btn pri">Undo</button>';document.body.appendChild(d);UNDO.el=d;
      d.querySelector('button').addEventListener('click',function(){var f=UNDO.fn;undoHide();if(f){f();feedback('ok')}})}
    var e=UNDO.el;e.querySelector('.um').textContent=msg;UNDO.fn=fn;e.hidden=false;
    // the bar runs down over 6 s (drawn from JS, so it also moves when the phone has animations off)
    var bar=e.querySelector('.ur .uf'),sec=e.querySelector('.ur b'),t0=performance.now(),T=6000;
    clearTimeout(UNDO.tm);UNDO.tm=setTimeout(undoHide,T);cancelAnimationFrame(UNDO.raf);clearInterval(UNDO.iv);
    var tick=function(){if(e.hidden) return;var f=Math.max(0,1-(performance.now()-t0)/T);bar.style.strokeDasharray=(94.25*f).toFixed(2)+' 94.25';e.setAttribute('data-f',f.toFixed(4));var s2=String(Math.ceil(f*T/1000));if(sec.textContent!==s2) sec.textContent=s2};
    tick();UNDO.iv=setInterval(tick,50);
  }
  function undoHide(){clearTimeout(UNDO.tm);clearInterval(UNDO.iv);UNDO.fn=null;if(UNDO.el) UNDO.el.hidden=true}
  window.mk6Undo=function(){return UNDO.el&&!UNDO.el.hidden?UNDO.el.querySelector('.um').textContent:''};
  window.mk6UndoBar=function(){return UNDO.el?UNDO.el.getAttribute('data-f')||'':''};
  function toast(msg,ms,undo,act){
    if(!toastEl) return;
    if(typeof undo==='function'){toastEl.innerHTML=(act?'<span class="t-ok t-warn" aria-hidden="true">!</span>':'<span class="t-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span>')+'<span class="t-tx"></span><button type="button" class="t-undo"></button>';toastEl.querySelector('.t-undo').textContent=act||'UNDO';
      toastEl.querySelector('.t-tx').textContent=msg;toastEl.classList.add('t-has');
      toastEl.querySelector('.t-undo').addEventListener('click',function(e){e.stopPropagation();clearTimeout(toastTimer);toastEl.hidden=true;try{undo()}catch(x){try{mk6Err('Undo',x)}catch(_){}}});
      ms=ms||6000}
    else{toastEl.textContent=msg;toastEl.classList.remove('t-has')}
    toastEl.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(function(){toastEl.hidden=true},ms||4500);
  }
  var lastInput=performance.now(), ptrDown=0, hotSince=[], hotWarned=[];
  function noteInput(){lastInput=performance.now();if(typeof tkWake==='function') tkWake()}
  if(document.addEventListener){
    document.addEventListener('pointerdown',function(){ptrDown++;noteInput()},{passive:true});
    document.addEventListener('pointermove',noteInput,{passive:true});
    var pu=function(){ptrDown=Math.max(0,ptrDown-1);noteInput()};
    document.addEventListener('pointerup',pu,{passive:true});
    document.addEventListener('pointercancel',pu,{passive:true});
    document.addEventListener('keydown',noteInput,{passive:true});
  }
  if(typeof window.addEventListener==='function') window.addEventListener('blur',function(){ptrDown=0});
  for(var hq=0;hq<NMAX;hq++){hotSince.push(0);hotWarned.push(false)}
  function safetyStep(now){
    if(!Array.isArray(hotSince)||!hotSince.length) return;
    var sf=C.safety, any=false, i;
    for(i=0;i<NMAX;i++) if(isActive(i)&&C.ch[i].kind!=='light'&&(rt.t[i]!==0||rt.o[i]!==0)) any=true;
    if(ptrDown>0||S.play) lastInput=now;
    if(sf.idle>0&&any&&!S.estop&&!S.play&&now-lastInput>sf.idle*1000){
      zeroAll();lastInput=now;
      toast('Stopped: no input for '+sf.idle+' s');feedback('idle');
    }
    for(i=0;i<NMAX;i++){
      if(sf.run>0&&!S.play&&isActive(i)&&C.ch[i].kind!=='light'&&rt.t[i]!==0){
        if(!runSince[i]) runSince[i]=now;
        else if(now-runSince[i]>sf.run*1000){
          runBlk[i]=true;runSince[i]=0;rt.t[i]=0;unlockCh(i);if(refs[i]){refs[i].rng.value=0;refs[i].val.textContent='0'}
          toast('Channel '+tagOf(i)+' stopped after '+sf.run+' s of running. Move it back to 0, then start again.',6000);feedback('warn');
        }
      }else runSince[i]=0;
    }
    for(i=0;i<NMAX;i++){
      if(isActive(i)&&C.ch[i].kind!=='light'&&Math.abs(rt.o[i])>=90){
        if(!hotSince[i]) hotSince[i]=now;
        else if(sf.warn>0&&!hotWarned[i]&&now-hotSince[i]>sf.warn*1000){
          hotWarned[i]=true;
          toast('Channel '+tagOf(i)+' has run near full power for '+sf.warn+' s. Let the motor rest.',6000);feedback('warn');
        }
      }else{hotSince[i]=0;hotWarned[i]=false}
    }
  }
  window.onAppEvent=function(ev){
    if(ev==='resume'){resumeAt=Date.now();tiltNative()}
    if(ev==='notilt') toast('This phone has no tilt sensor.',5000);
    if(ev==='backupok'){store.prefs.lastBackup=Date.now();save();bkPaint();if(bkManual) toast('Backup saved to Download/MK6/backup.',4000);bkManual=false}
    if(ev==='backupfail'){if(bkManual) toast('Backup failed. Use Export models instead.',5000);bkManual=false}
    if(ev==='bt1'){S.bt=true;if(!S.connected&&(hubMsg===HUB_TEXT.off||hubMsg===HUB_TEXT.btoff)){hubMsg='';paintLink()}paintBt();
      // Bluetooth is back: bring the hub link back (channels at zero) if it was on when Bluetooth went off
      if(S.relinkBt&&store.prefs.relink&&RH()&&!S.connected&&!S.estop){S.relinkBt=false;zeroAll();setTimeout(function(){if(!S.connected&&S.bt!==false&&!bdEditing){link.click();toast('Bluetooth is back. Reconnecting the hub. Motors are at zero.',4000)}},800)}
      return}
    if(ev==='bt0'){S.bt=false;paintBt();return}
    if(ev==='resume') readBt();
    if(ev==='btoff'){
      var wasOn=S.connected;S.relinkBt=wantLink&&RH();wantLink=false;
      S.connected=false;hubMsg=HUB_TEXT.btoff;last=null;stopPlay(true);zeroAll();paintLink();
      live.textContent=hubMsg;feedback('lost');
      if(wasOn) toast('Bluetooth was switched off. Motors stopped.',8000);
    }
  };
  window.openModel=function(id){
    if(!store.profiles.some(function(p){return p.id===id})) return;
    if(id!==store.active){switchProfile(id);var p=activeProfile();toast(tr2('Opened from the shortcut')+': '+(p?p.name:''),4000)}
  };


  // ---- Calibration, phone battery ----
  // A guided check, one channel at a time: direction (forward), then optionally the power where the motor starts to move,
  // reverse speed, and a light test for light channels; then a run-straight trim for the wheel pair.
  // Changes apply as you go, and the summary keeps them (Save) or puts everything back (Undo all).
  var cal=null, calStatEl=$('#calStat');
  // quiet mode: every test (calibration, wiring check, light blink) runs at 30% at most, so the model stays on the table
  function tsPwr(){return (C.cal&&C.cal.lo)?Math.min(30,C.testPwr):C.testPwr}
  function calCfg(){if(!C.cal) C.cal={sel:null,ms:1500,st:false,rv:false,tr:false,a:-1,b:-1,lo:false};return C.cal}
  function calSel(){var cf=calCfg(),act=activeIdx();return cf.sel?act.filter(function(i){return cf.sel.indexOf(i)>=0}):act}
  function calMotors(){return activeIdx().filter(function(i){return !isLight(i)})}
  function calPairOf(){var cf=calCfg(),m=calMotors(),a=cf.a,b=cf.b;
    if(m.indexOf(a)<0){a=(C.s1&&C.s1.mode!=='axis'&&m.indexOf(C.s1.a)>=0)?C.s1.a:(m[0]===undefined?-1:m[0])}
    if(m.indexOf(b)<0||b===a){b=(C.s1&&C.s1.mode!=='axis'&&m.indexOf(C.s1.b)>=0&&C.s1.b!==a)?C.s1.b:-1;if(b<0) for(var k=0;k<m.length;k++) if(m[k]!==a){b=m[k];break}}
    return [a,b]}
  function calChip(msg,kind){var el=$('#calChip');if(!msg){el.hidden=true;return}el.hidden=false;el.className='cal-st'+(kind?' '+kind:'');el.textContent=msg}
  function calMode(m){$('#calSet').hidden=m!=='set';$('#calRun').hidden=m!=='run';$('#calSum').hidden=m!=='sum';$('#calGo').hidden=m!=='set'}
  // the setup can paint before the language tables exist (start-up), so fall back to English then
  function calT(x){try{return tr2(x)}catch(e){return x}}
  function calSetPaint(){
    var cf=calCfg(),act=activeIdx(),sel=calSel(),tg=$('#calPTags');if(!tg) return;
    var tagH=function(i){return '<i style="background:'+tkCol(i)+'">'+tagOf(i)+'</i>'};
    tg.innerHTML=sel.slice(0,sel.length>4?3:4).map(tagH).join('')+(sel.length>4?'<em>+'+(sel.length-3)+'</em>':'');
    $('#calPTx').textContent=!sel.length?calT('None picked'):sel.length===act.length?(calT('All')+' '+act.length):(sel.length+' '+calT('of')+' '+act.length);
    calSheetPaint();
    [].forEach.call($('#calDur').children,function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-ms')===cf.ms))});
    $('#calQuiet').setAttribute('aria-pressed',String(!!cf.lo));
    $('#calOptSt').setAttribute('aria-pressed',String(cf.st));$('#calOptRv').setAttribute('aria-pressed',String(cf.rv));$('#calOptTr').setAttribute('aria-pressed',String(cf.tr));
    var m=calMotors(),pr=calPairOf(),opt=m.map(function(i){return '<option value="'+i+'">'+tagOf(i)+' · '+tkEsc(C.ch[i].name)+'</option>'}).join('');
    $('#calPair').hidden=!cf.tr;$('#calTrA').innerHTML=opt;$('#calTrB').innerHTML=opt;$('#calTrA').value=String(pr[0]);$('#calTrB').value=String(pr[1]);
    var n=sel.length;$('#calStart').textContent=n?(calT('Start')+' · '+n+' '+calT(n===1?'channel':'channels')):(cf.tr?calT('Start'):calT('Pick a channel'));
    $('#calStart').disabled=!n&&!cf.tr;
  }
  window.mk6CalPaint=calSetPaint;
  // the channel sheet: one group per hub (with its own All), two chips a row
  function calSheetPaint(){
    var box=$('#calChs');if(!box) return;var act=activeIdx(),sel=calSel(),sl=activeSlots(),h='';
    sl.forEach(function(sn){var ch=act.filter(function(i){return ((i/PER)|0)===sn});if(!ch.length) return;
      var on=ch.filter(function(i){return sel.indexOf(i)>=0}).length;
      if(sl.length>1) h+='<div class="cal-hub"><span>'+tkEsc((C.hubNames&&C.hubNames[sn])||(calT('Hub')+' '+(sn+1)))+' · <b>'+on+'/'+ch.length+'</b></span><button type="button" data-hub="'+sn+'">'+calT(on===ch.length?'Clear':'All')+'</button></div>';
      h+='<div class="cal-grid">'+ch.map(function(i){return '<button class="cal-chip" type="button" data-c="'+i+'" aria-pressed="'+(sel.indexOf(i)>=0)+'" style="--cc2:'+tkCol(i)+'"><i>'+tagOf(i)+'</i><span>'+tkEsc(C.ch[i].name)+'</span></button>'}).join('')+'</div>'});
    box.innerHTML=h}
  function calSheet(open){var sh=$('#calSheet');if(!sh) return;if(open&&cal) return;sh.hidden=!open;if(open){calSheetPaint();var f=sh.querySelector('.cal-chip');}else calSetPaint()}
  window.mk6CalSheet=function(){var sh=$('#calSheet');if(sh&&!sh.hidden){calSheet(false);return true}return false};
  (function(){var sh=$('#calSheet');if(sh&&sh.parentNode!==document.body) document.body.appendChild(sh)})();
  function calSelSet(s){var act=activeIdx();calCfg().sel=s.length===act.length?null:s.slice().sort(function(x,y){return x-y});save();calSetPaint()}
  $('#calPick').addEventListener('click',function(){calSheet(true);feedback('tap')});
  $('#calShDone').addEventListener('click',function(){calSheet(false)});
  $('#calSheet').addEventListener('click',function(e){if(e.target===e.currentTarget) calSheet(false)});
  $('#calChs').addEventListener('click',function(e){if(cal) return;
    var hb=e.target.closest('[data-hub]');if(hb){var sn=+hb.getAttribute('data-hub'),ch=activeIdx().filter(function(i){return ((i/PER)|0)===sn}),s=calSel().filter(function(i){return ch.indexOf(i)<0}),all=ch.every(function(i){return calSel().indexOf(i)>=0});
      calSelSet(all?s:s.concat(ch));feedback('tap');return}
    var b=e.target.closest('.cal-chip');if(!b) return;
    var i=+b.getAttribute('data-c'),s2=calSel().slice(),k=s2.indexOf(i);if(k>=0) s2.splice(k,1);else s2.push(i);calSelSet(s2);feedback('tap')});
  $('#calAll').addEventListener('click',function(){if(cal) return;calCfg().sel=null;save();calSetPaint()});
  $('#calNone').addEventListener('click',function(){if(cal) return;calCfg().sel=[];save();calSetPaint()});
  $('#calDur').addEventListener('click',function(e){var b=e.target.closest('[data-ms]');if(!b||cal) return;calCfg().ms=+b.getAttribute('data-ms');save();calSetPaint()});
  [['#calQuiet','lo'],['#calOptSt','st'],['#calOptRv','rv'],['#calOptTr','tr']].forEach(function(q){$(q[0]).addEventListener('click',function(){if(cal) return;var cf=calCfg();cf[q[1]]=!cf[q[1]];save();calSetPaint();if(window.mk6TsPaint) window.mk6TsPaint();feedback('tap')})});
  ['#calTrA','#calTrB'].forEach(function(id,k){$(id).addEventListener('change',function(){var cf=calCfg(),v=+$(id).value;if(k){cf.b=v;if(cf.a===v) cf.a=-1}else{cf.a=v;if(cf.b===v) cf.b=-1}var p=calPairOf();cf.a=p[0];cf.b=p[1];save();calSetPaint()})});

  // ---- running ----
  function calClear(){if(!cal) return;clearTimeout(cal.timer);clearInterval(cal.iv);cal.timer=cal.iv=0}
  function calZero(){if(!cal) return;cal.touch.forEach(function(i){setT(i,0,false,true)})}
  function calOkToRun(){if(!S.connected||S.estop||S.play||S.rec){calHalt('Stopped. Connect the hub, release E-Stop and try again.','err');return false}return true}
  function calHead(i,step){var t=$('#calTag');
    if(Array.isArray(i)){t.textContent=tagOf(i[0])+'+'+tagOf(i[1]);t.style.background='#3a414d';$('#calName').textContent=tr2('Run straight')}
    else{t.textContent=tagOf(i);t.style.background=tkCol(i);$('#calName').textContent=C.ch[i].name}
    $('#calStep').textContent=step;$('#calBig').hidden=true;calBar(0,'');calStatEl.textContent='';calBtns([])}
  function calBar(f,t){$('#calBar').style.width=Math.round(Math.max(0,Math.min(1,f))*100)+'%';$('#calBt').textContent=t||''}
  function calBtns(list){var box=$('#calBtns');box.innerHTML='';list.forEach(function(q){var b=document.createElement('button');b.type='button';b.className='btn'+(q[1]?' '+q[1]:'');b.textContent=tr2(q[0]);if(q[3]) b.id=q[3];
    b.addEventListener('click',function(){if(cal) q[2]()});box.appendChild(b)})}
  var CAL_STOP=['Stop','',function(){calFinish(true)},'calCancel'];
  // run for the chosen time with a progress bar, then call done
  function calTimed(ms,done){var t0=Date.now();calClear();
    cal.iv=setInterval(function(){var e=Date.now()-t0;calBar(e/ms,(e/1000).toFixed(1)+' / '+(ms/1000).toFixed(1)+' s')},50);
    cal.timer=setTimeout(function(){calClear();calBar(1,(ms/1000).toFixed(1)+' / '+(ms/1000).toFixed(1)+' s');done()},ms)}
  function calRes(i){return cal.res[i]||(cal.res[i]={})}
  function calStep(i,name){var k=cal.list.indexOf(i);return tr2(name)+' · '+(k+1)+'/'+cal.list.length}
  function calFwd(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Forward'));calBtns([CAL_STOP]);
    calStatEl.textContent=tr2('Running forward at')+' '+tsPwr()+'%';noteInput();setT(i,tsPwr(),false,true);
    calTimed(C.cal.ms,function(){setT(i,0,false,true);calStatEl.textContent=tr2('Did it move the right way?');
      calBtns([['Correct','cal-good',function(){if(!calRes(i).dir) calRes(i).dir='ok';calAfterFwd(i)},'calOk'],
        ['Reversed','cal-bad',function(){C.ch[i].inv=!C.ch[i].inv;syncChannel(i);calRes(i).dir=calRes(i).dir==='rev'?'ok':'rev';calFwd(i)},'calRev'],
        ['Repeat','',function(){calFwd(i)},'calAgain'],CAL_STOP])})}
  function calAfterFwd(i){if(C.cal.st) calStart(i);else if(C.cal.rv) calRevRun(i);else calNext()}
  // start power: raise the power slowly (5% a second, from 0 to 50%) with the curve and start power set aside
  function calStart(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Start power'));var c=C.ch[i];
    if(!cal.keep[i]) cal.keep[i]={off:c.off,cv:c.cv.slice()};c.off=0;c.cv=[25,50,75];
    var v=0,big=$('#calBig');big.hidden=false;big.textContent='0%';calStatEl.textContent=tr2('Raising the power slowly. Tap when it starts to move.');
    var back=function(){var k=cal.keep[i];if(k){c.off=k.off;c.cv=k.cv;delete cal.keep[i]}};
    calBtns([['It moves!','pri',function(){calClear();setT(i,0,false,true);var k=cal.keep[i];delete cal.keep[i];c.cv=k.cv;c.off=Math.max(0,Math.min(50,Math.round(v)));calRes(i).st=c.off;syncChannel(i);
        if(C.cal.rv) calRevRun(i);else calNext()},'calMoved'],
      ['Skip','',function(){calClear();setT(i,0,false,true);back();if(C.cal.rv) calRevRun(i);else calNext()},'calSkip'],CAL_STOP]);
    noteInput();calClear();
    cal.iv=setInterval(function(){if(!calOkToRun()) return;v=Math.min(50,v+0.25);big.textContent=Math.round(v)+'%';calBar(v/50,'0 – 50%');setT(i,v,false,true);
      if(v>=50){calClear();setT(i,0,false,true);back();calStatEl.textContent=tr2('Nothing moved up to 50%. Check the wiring, then repeat.');
        calBtns([['Repeat','',function(){calStart(i)},'calAgain'],['Skip','',function(){if(C.cal.rv) calRevRun(i);else calNext()},'calSkip'],CAL_STOP])}},50)}
  function calRevRun(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Reverse'));calBtns([CAL_STOP]);var c=C.ch[i];
    calStatEl.textContent=tr2('Running in reverse at')+' '+tsPwr()+'%';noteInput();setT(i,-tsPwr(),false,true);
    calTimed(C.cal.ms,function(){setT(i,0,false,true);calStatEl.textContent=tr2('Was the reverse speed right?');
      calBtns([['Correct','cal-good',function(){calNext()},'calOk'],
        ['Too fast','cal-bad',function(){c.rmax=Math.max(10,(c.rmax||c.max)-10);calRes(i).rv=c.rmax;syncChannel(i);calRevRun(i)},'calFast'],
        ['Repeat','',function(){calRevRun(i)},'calAgain'],CAL_STOP])})}
  // lights: on for a moment, then three blinks
  function calLight(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Light'));calBtns([CAL_STOP]);calStatEl.textContent=tr2('On, then three blinks');noteInput();
    var n=0,ms=800+6*250;setT(i,100,false,true);calClear();var t0=Date.now();
    cal.iv=setInterval(function(){var e=Date.now()-t0;calBar(e/ms,'');if(e>=800){var ph=Math.floor((e-800)/250);if(ph!==n){n=ph;setT(i,ph%2?100:0,false,true)}}
      if(e>=ms){calClear();setT(i,0,false,true);calBar(1,'');calStatEl.textContent=tr2('Did it light up?');
        calBtns([['Lights up','cal-good',function(){calRes(i).lt='ok';calNext()},'calLit'],['No light','cal-bad',function(){calRes(i).lt='no';calNext()},'calNoLit'],['Repeat','',function(){calLight(i)},'calAgain'],CAL_STOP])}},50)}
  // servos: left, centre, right, centre; then the centre is set with the trim (kept at rest for a servo)
  function calServo(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Servo'));calBtns([CAL_STOP]);var P=tsPwr(),seq=[[-P,700],[0,450],[P,700],[0,450]],k=0,t0=Date.now(),tot=2300;
    calStatEl.textContent=tr2('Left, centre, right, centre');noteInput();calClear();
    var step=function(){if(!cal) return;if(k>=seq.length){calClear();calBar(1,'');calStatEl.textContent=tr2('Did it turn left first, then right?');
        calBtns([['Correct','cal-good',function(){if(!calRes(i).dir) calRes(i).dir='ok';calCentre(i)},'calOk'],
          ['Reversed','cal-bad',function(){C.ch[i].inv=!C.ch[i].inv;syncChannel(i);calRes(i).dir=calRes(i).dir==='rev'?'ok':'rev';calServo(i)},'calRev'],
          ['Repeat','',function(){calServo(i)},'calAgain'],CAL_STOP]);return}
      setT(i,seq[k][0],false,true);cal.timer=setTimeout(step,seq[k][1]);k++};
    cal.iv=setInterval(function(){calBar((Date.now()-t0)/tot,'')},50);step()}
  function calCentre(i){
    if(!calOkToRun()) return;calHead(i,calStep(i,'Centre'));cal.phase='trim';var c=C.ch[i],big=$('#calBig');big.hidden=false;
    var show=function(){var v=c.trim||0;big.textContent=(v>0?'+':'')+v;calRes(i).sv=v};show();setT(i,0,false,true);
    calStatEl.textContent=tr2('Nudge until the wheels point straight ahead.');
    var nudge=function(d){c.trim=Math.max(-30,Math.min(30,(c.trim||0)+d));syncChannel(i);setT(i,0,false,true);show();feedback('tap')};
    calBtns([['◀ Left','',function(){nudge(-1)},'calSvL'],['Right ▶','',function(){nudge(1)},'calSvR'],
      ['Centre OK','cal-good',function(){cal.phase='';setT(i,0,false,true);calNext()},'calSvOk'],CAL_STOP])}
  function calChan(){var i=cal.list[cal.n];if(isLight(i)) calLight(i);else if(isSvT(partOf(i))) calServo(i);else calFwd(i)}
  function calNext(){cal.n++;if(cal.n<cal.list.length){calChan();return}if(C.cal.tr&&cal.pair) calTrim();else calFinish(false)}
  // run straight: both wheels forward together; the side the model pulls towards gets a little more power
  function calTrimShow(){var a=cal.pair[0],b=cal.pair[1],ta=C.ch[a].trim||0,tb=C.ch[b].trim||0,big=$('#calBig');big.hidden=false;
    big.textContent=ta>0?(tr2('Left')+' +'+ta+'%'):tb>0?(tr2('Right')+' +'+tb+'%'):'0';cal.res.tr=ta>0?['L',ta]:tb>0?['R',tb]:['',0]}
  function calTrimSet(d){var a=cal.pair[0],b=cal.pair[1],bal=(C.ch[a].trim||0)-(C.ch[b].trim||0);bal=Math.max(-20,Math.min(20,bal+d));
    C.ch[a].trim=Math.max(0,bal);C.ch[b].trim=Math.max(0,-bal);syncChannel(a);syncChannel(b);calTrimShow();feedback('tap')}
  function calTrim(){
    if(!calOkToRun()) return;var a=cal.pair[0],b=cal.pair[1];calHead(cal.pair,tr2('Trim'));cal.phase='trim';
    if(!cal.trimKeep){cal.trimKeep=1}
    calTrimShow();calStatEl.textContent=tr2('Run both wheels, then tap the side the model pulls towards.');
    var run=function(){if(!calOkToRun()) return;noteInput();setT(a,tsPwr(),false,true);setT(b,tsPwr(),false,true);
      calTimed(2000,function(){setT(a,0,false,true);setT(b,0,false,true)})};
    calBtns([['Pulls left','',function(){calTrimSet(1)},'calTrL'],['Pulls right','',function(){calTrimSet(-1)},'calTrR'],
      ['Run 2 s','pri',run,'calTrRun'],['Done','cal-good',function(){calClear();calZero();cal.phase='';calFinish(false)},'calTrOk']])}
  function calHalt(msg,kind){calClear();calZero();var keep=cal;cal.phase='';if(cal.list.length||cal.res.tr) calSum(msg,kind);else{cal=null;calMode('set');calChip(msg,kind);calSetPaint()}}
  function calFinish(stopped){if(!cal) return;calClear();calZero();cal.phase='';
    Object.keys(cal.keep).forEach(function(i){var c=C.ch[i];c.off=cal.keep[i].off;c.cv=cal.keep[i].cv});cal.keep={};
    calSum(stopped?'Stopped':'Done',stopped?'err':'ok')}
  function calSum(msg,kind){
    var dirTx={ok:['Correct','ok'],rev:['Reversed','ch']},rows=cal.list.map(function(i){var r=cal.res[i]||{},c=C.ch[i],lt=isLight(i);
      var d=lt?(r.lt==='ok'?['Lights up','ok']:r.lt==='no'?['No light','no']:['–','']):(dirTx[r.dir]||['–','']);
      var tr=r.sv!==undefined?((r.sv>0?'+':'')+r.sv+' ⊙'):cal.pair&&cal.res.tr&&cal.res.tr[1]&&((cal.res.tr[0]==='L'&&i===cal.pair[0])||(cal.res.tr[0]==='R'&&i===cal.pair[1]))?'+'+cal.res.tr[1]:'–';
      return '<tr><td><span class="cal-tag" style="background:'+tkCol(i)+';font-size:12px;padding:3px 5px">'+tagOf(i)+'</span></td><td class="'+d[1]+'">'+tr2(d[0])+'</td><td class="m">'+(r.st!==undefined?r.st+'%':'–')+'</td><td class="m">'+(r.rv?r.rv+'%':'–')+'</td><td class="m">'+tr+'</td></tr>'});
    if(cal.pair&&cal.res.tr&&cal.list.indexOf(cal.pair[0])<0&&cal.list.indexOf(cal.pair[1])<0) rows.push('<tr><td>'+tagOf(cal.pair[0])+'+'+tagOf(cal.pair[1])+'</td><td>–</td><td class="m">–</td><td class="m">–</td><td class="m">'+(cal.res.tr[1]?(cal.res.tr[0]==='L'?tr2('Left'):tr2('Right'))+' +'+cal.res.tr[1]:'0')+'</td></tr>');
    $('#calRows').innerHTML=rows.join('');var wl=$('#calWck');if(wl){var w=cal.wck;wl.hidden=!w;if(w) wl.innerHTML='<b>'+tr2('Wiring')+'</b><span>'+w.ok+' '+tr2('right')+' · '+w.sw+' '+tr2('swapped')+' · '+w.bad+' '+tr2('to check')+'</span>'}
    cal.msg=msg;calMode('sum');calChip(tr2(msg),kind)}
  $('#calSave').addEventListener('click',function(){if(!cal) return;if(cal.list.length&&cal.n>0||cal.res.tr) C.calAt=Date.now();save();if(window.mk6DwPaint) window.mk6DwPaint();cal=null;calMode('set');calChip(tr2('Saved'),'ok');calSetPaint();feedback('ok')});

  // test report as a picture (shared through the phone's share sheet, or saved)
  function calReport(){
    if(!cal) return;var rows=[].slice.call(document.querySelectorAll('#calRows tr')).map(function(tr){return [].map.call(tr.children,function(td){return td.textContent})});
    var W=720,rh=46,top=cal.wck?250:200,H=top+rows.length*rh+90,cv=document.createElement('canvas'),dpr=2;cv.width=W*dpr;cv.height=H*dpr;var g=cv.getContext('2d');g.scale(dpr,dpr);
    g.fillStyle='#12151b';g.fillRect(0,0,W,H);g.fillStyle='#ffc400';g.fillRect(0,0,8,H);
    var F=function(w,sz,c){g.font=w+' '+sz+'px "IBM Plex Sans",Roboto,sans-serif';g.fillStyle=c};
    F('700',30,'#ffd84a');g.fillText(tr2('Test report'),36,56);
    F('600',22,'#e8e8ea');g.fillText((activeProfile()?profLbl(activeProfile()):'')+'',36,96);
    F('400',17,'#8a93a0');g.fillText(new Date().toLocaleString()+' · '+tr2(cal.msg||'Done')+' · '+tr2('Test power')+' '+tsPwr()+'%',36,126);
    var y=170;if(cal.wck){var w=cal.wck;F('700',18,'#e8e8ea');g.fillText(tr2('Wiring'),36,y);F('400',18,'#c9ced6');g.fillText(w.ok+' '+tr2('right')+' · '+w.sw+' '+tr2('swapped')+' · '+w.bad+' '+tr2('to check'),170,y);y+=50}
    var X=[36,170,360,470,590],hd=[tr2('Channel'),tr2('Direction'),tr2('Start'),tr2('Reverse'),tr2('Trim')];
    F('700',15,'#8a93a0');hd.forEach(function(t,k){g.fillText(t.toUpperCase(),X[k],y)});y+=14;
    rows.forEach(function(r){g.fillStyle='#262c36';g.fillRect(36,y,W-72,1);y+=rh-14;
      r.forEach(function(t,k){var c=k===1?(/Reversed|Terbalik|No light|Tak menyala/.test(t)?'#ffd84a':'#3fe0a6'):'#e8e8ea';F(k===0?'700':'500',19,c);g.fillText(t,X[k],y)});y+=14});
    F('400',14,'#6b7280');g.fillText('MK6 Console',36,H-30);
    var b64=cv.toDataURL('image/png').split(',')[1],fn='mk6-test-report.png';
    if(NB&&NB.shareImage){try{NB.shareImage(fn,b64,tr2('Test report'));return}catch(_){}}
    try{var a=document.createElement('a');a.href='data:image/png;base64,'+b64;a.download=fn;document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},500);toast(tr2('Report saved'))}catch(_){}
  }
  window.mk6CalReport=calReport;
  $('#calShare').addEventListener('click',function(){calReport();feedback('tap')});
  $('#calUndo').addEventListener('click',function(){if(!cal) return;Object.keys(cal.snap).forEach(function(i){var c=C.ch[i],o=cal.snap[i];c.inv=o.inv;c.off=o.off;c.rmax=o.rmax;c.trim=o.trim;c.cv=o.cv;syncChannel(+i)});
    save();cal=null;calMode('set');calChip(tr2('Changes undone'),'warn');calSetPaint();feedback('tap')});
  $('#calStart').addEventListener('click',function(){
    if(cal) return;
    if(!S.connected){calChip(tr2('Connect the hub first, then press Start.'),'err');return}
    if(S.estop||S.play||S.rec){calChip(tr2('Release E-Stop and stop any sequence or recording first.'),'err');return}
    var cf=calCfg(),list=calSel(),pr=calPairOf(),pair=(cf.tr&&pr[0]>=0&&pr[1]>=0)?pr:null;
    if(!list.length&&!pair){calChip(tr2('Pick at least one channel.'),'err');return}
    var touch=list.slice();if(pair) pair.forEach(function(i){if(touch.indexOf(i)<0) touch.push(i)});
    var snap={};touch.forEach(function(i){var c=C.ch[i];snap[i]={inv:c.inv,off:c.off,rmax:c.rmax,trim:c.trim,cv:c.cv.slice()}});
    cal={list:list,n:0,phase:'',timer:0,iv:0,res:{},keep:{},snap:snap,pair:pair,touch:touch,wck:window.mk6WckRes||null};window.mk6WckRes=null;
    calChip('');calMode('run');if(list.length) calChan();else calTrim();
  });


  var batEl=$('#bat'), batWarned=false;
  function pollBattery(){
    if(!batEl||!NB||!NB.battery) return;
    var p=-1;try{p=+NB.battery()}catch(e){}
    if(!(p>=0&&p<=100)){batEl.hidden=true;return}
    batEl.hidden=false;batEl.textContent='Phone '+p+'%';batEl.classList.toggle('low',p<=20);
    var hb=$('#hbat');if(hb){hb.hidden=false;hb.textContent='\u00b7 \ud83d\udd0b '+p+'%';hb.classList.toggle('low',p<=20)}
    if(p<=15&&!batWarned){batWarned=true;toast('Phone battery is low ('+p+'%). Charge it before driving.',6000);feedback('warn')}
    if(p>20) batWarned=false;
  }
  setInterval(pollBattery,30000);pollBattery();awake(false);


  // ---- Speed profiles, run limiter setting, recording tools, backup ----
  var sfRun=$('#sfRun');
  sfRun.addEventListener('change',function(){C.safety.run=pickOf(sfRun.value,[0,10,20,30,60],0);save()});

  var recFrom=$('#recFrom'), recTo=$('#recTo'), recJoinSel=$('#recJoinSel');
  function recAddNew(name,pts){
    if(C.rec.length>=MAX_RECS){recNote='Recording list is full. Delete one first.';paintRec();return}
    var dur=pts.length?pts[pts.length-1][0]:0;
    if(pts.length<2||pts.length>MAX_PTS||dur<=0||dur>MAX_REC_MS){recNote='That edit does not fit. Try a shorter one.';paintRec();return}
    var r={id:uid(),name:String(name).slice(0,24),dur:dur,pts:pts};
    if(!r.at) r.at=Date.now();
    C.rec.push(r);recSel=r.id;recNote='Saved '+r.name+' ('+fmtTime(r.dur)+').';save();syncRec();
  }
  function recRows(rec){return rec.pts.map(function(p){return p.slice()})}
  $('#recSpdGo').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    var f=+$('#recSpd').value;if(!(f>0)) return;
    var pts=cur.pts.map(function(p){return [Math.round(p[0]/f)].concat(p.slice(1))});
    recAddNew(cur.name+' x'+f,pts);
  });
  $('#recTrim').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    var a=Math.round((+recFrom.value||0)*1000), b=Math.min(Math.round((+recTo.value||0)*1000),cur.dur);
    if(!(a>=0&&b>a)){recNote='Set a start before the end.';paintRec();return}
    var base=null, mid=[];
    cur.pts.forEach(function(p){ if(p[0]<=a) base=p; else if(p[0]<b) mid.push(p) });
    var first=(base||cur.pts[0]).slice(1);
    var lastv=(mid.length?mid[mid.length-1]:(base||cur.pts[0])).slice(1);
    var pts=[[0].concat(first)].concat(mid.map(function(p){return [p[0]-a].concat(p.slice(1))})).concat([[b-a].concat(lastv)]);
    recAddNew(cur.name+' cut',pts);
  });
  $('#recJoin').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    var other=C.rec.filter(function(r){return r.id===recJoinSel.value})[0];
    if(!other) return;
    var pts=recRows(cur), gap=cur.dur+200, zero=[gap];
    for(var z=0;z<NMAX;z++) zero.push(0);
    pts.push(zero);
    other.pts.forEach(function(p){pts.push([p[0]+gap+200].concat(p.slice(1)))});
    recAddNew(cur.name+'+'+other.name,pts);
  });
  $('#recCopy').addEventListener('click',function(){
    var cur=selectedRec();if(!cur||S.rec||S.play) return;
    recAddNew(cur.name+' copy',recRows(cur));
  });
  function syncRecTools(){
    var cur=selectedRec();
    if(!recJoinSel) return;
    recJoinSel.innerHTML='';
    C.rec.forEach(function(r){var o=document.createElement('option');o.value=r.id;o.textContent=r.name;recJoinSel.appendChild(o)});
    recFrom.value='0';recTo.value=cur?(cur.dur/1000).toFixed(1):'1';
  }

  // Backup to Download/MK6/backup (native side only): dated files, daily, weekly or monthly, the last 4 kept
  var BK_KEEP=4, bkAuto=$('#bkAuto'), bkNow=$('#bkNow'), bkMsg=$('#bkMsg'), bkManual=false;
  function bkMs(){return {d:1,w:7,m:30}[store.prefs.bkFreq||'w']*24*3600*1000}
  function bkNative(){return !!(NB&&(NB.backupTo||NB.autoBackup))}
  function bkName(){var d=new Date(),z=function(n){return (n<10?'0':'')+n};return 'MK6_backup_'+d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'.json'}
  function bkFiles(){if(!(NB&&NB.backupList)) return [];try{var a=JSON.parse(NB.backupList()||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
  function bkPaint(){
    if(!bkMsg) return;
    var t=store.prefs.lastBackup,f=store.prefs.bkFreq||'w';
    bkMsg.textContent=t?('Last backup: '+new Date(t).toLocaleDateString()+'.'):'No backup yet.';
    bkAuto.checked=store.prefs.autoBackup;
    bkNow.hidden=!bkNative();
    bkAuto.disabled=!bkNative();
    var w=$('#bkWhere');if(w) w.textContent=({d:'Every day',w:'Every week',m:'Every month'}[f])+' to Download/MK6/backup \u00b7 keeps the last '+BK_KEEP;
    var sw=$('#bkAutoSw');if(sw){sw.setAttribute('aria-checked',String(!!store.prefs.autoBackup));sw.disabled=!bkNative()}
    if(w&&!store.prefs.autoBackup) w.textContent='Automatic backup is off';
    if(w&&!bkNative()) w.textContent='Automatic backup works in the Android app. Use Export to save a file.';
    var st=$('#bkSt');if(st) st.classList.toggle('ok',!!t&&Date.now()-t<=bkMs()*1.5);
    Array.prototype.forEach.call(document.querySelectorAll('#bkFreq [data-f]'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-f')===f))});
    var fr=$('#bkFreq');if(fr) fr.classList.toggle('off',!store.prefs.autoBackup);
    var L=$('#bkList');if(L){L.innerHTML='';bkFiles().slice(0,BK_KEEP).forEach(function(x){var r=document.createElement('div');r.className='bk2-row';
      r.innerHTML='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span></span><small></small>';
      r.querySelector('span').textContent=String(x.n||'');r.querySelector('small').textContent=Math.max(1,Math.round((+x.s||0)/1024))+' KB';L.appendChild(r)})}
  }
  function bkRun(manual){
    if(!bkNative()) return;
    bkManual=!!manual;
    try{if(NB.backupTo) NB.backupTo(exportJson(),bkName(),BK_KEEP); else NB.autoBackup(exportJson())}catch(e){mk6Err('backup',e)}
  }
  function bkCheck(){
    if(!bkNative()||!store.prefs.autoBackup) return;
    if(Date.now()-store.prefs.lastBackup>bkMs()) bkRun(false);
  }
  // ---- Board history: the last 3 boards of the current model, saved whenever editing finishes ----
  var SNAPK='mk6.boardsnaps';
  function snapLoad(){try{var a=JSON.parse(localStorage.getItem(SNAPK)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&typeof x.p==='string'&&Array.isArray(x.b)&&isFinite(+x.t)}):[]}catch(e){return []}}
  function snapBoard(){
    try{
      if(!C.board||!C.board.length) return;
      var all=snapLoad(),pid=store.active,js=JSON.stringify(C.board),mine=all.filter(function(x){return x.p===pid});
      if(mine.length&&JSON.stringify(mine[0].b)===js) return;
      var rest=all.filter(function(x){return x.p!==pid});
      mine.unshift({p:pid,t:Date.now(),b:JSON.parse(js)});
      localStorage.setItem(SNAPK,JSON.stringify(mine.slice(0,3).concat(rest).slice(0,24)));
    }catch(e){}
    snapPaint();
  }
  function snapPaint(){
    var box=$('#snapList');if(!box) return;
    box.innerHTML='';
    var mine=snapLoad().filter(function(x){return x.p===store.active}).slice(0,3);
    if(!mine.length){var e=document.createElement('div');e.className='note';e.textContent='No saved boards yet.';box.appendChild(e);return}
    mine.forEach(function(x,i){
      var row=document.createElement('div');row.className='snaprow';
      var d=new Date(+x.t),tx=document.createElement('span');
      tx.textContent=(i===0?'Latest':'Earlier '+i)+' ';
      var sm=document.createElement('small');sm.textContent=d.toLocaleDateString([], {day:'numeric',month:'short'})+' '+d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+' \u00b7 '+x.b.length+' widgets';
      tx.appendChild(sm);
      var b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Restore';
      b.addEventListener('click',function(){
        C.board=cleanBoard(x.b);bdEditing=false;dashAdd=false;save();syncBoard();toast('Board restored.');feedback('ok');
      });
      row.appendChild(tx);row.appendChild(b);box.appendChild(row);
    });
  }
  window.__snap={take:snapBoard,list:snapLoad};
  snapPaint();
  setTimeout(snapBoard,5000);
  bkAuto.addEventListener('change',function(){store.prefs.autoBackup=bkAuto.checked;save();bkPaint()});
  (function(){var sw=$('#bkAutoSw');if(sw) sw.addEventListener('click',function(){if(sw.disabled) return;bkAuto.checked=!bkAuto.checked;bkAuto.dispatchEvent(new Event('change'))})})();
  Array.prototype.forEach.call(document.querySelectorAll('#bkFreq [data-f]'),function(b){b.addEventListener('click',function(){store.prefs.bkFreq=b.getAttribute('data-f');save();bkPaint();bkCheck()})});
  (function(){var r=$('#bkRestore');if(r) r.addEventListener('click',function(){$('#imBtn').click()})})();
  bkNow.addEventListener('click',function(){bkRun(true)});
  setInterval(bkCheck,3600000);
  setTimeout(bkCheck,4000);
  bkPaint();

  // ---- Tilt settings ----
  var tlOn=$('#tlOn'), tlOpt=$('#tlOpt'), tlSens=$('#tlSens'), tlInv=$('#tlInv'), tlAll=$('#tlAll'), tlSt=$('#tlSt');
  tlOn.addEventListener('change',function(){
    C.tilt.on=tlOn.checked;tlOpt.hidden=!C.tilt.on;TILT.zero=null;save();tiltNative();
    if(C.tilt.on) setTimeout(function(){if(!TILT.has) toast('No tilt sensor data yet. Check that the phone has an accelerometer.',5000)},1500);
  });
  tlSens.addEventListener('change',function(){C.tilt.sens=pickOf(tlSens.value,[30,45,60],45);save()});
  tlInv.addEventListener('change',function(){C.tilt.inv=tlInv.checked;save()});
  tlAll.addEventListener('change',function(){C.tilt.all=tlAll.checked;save();syncBoard()});
  // new card controls drive the stored checkboxes and select, so the handlers above keep doing the work
  [['#sTlOn',tlOn],['#sTlInv',tlInv],['#sTlAll',tlAll]].forEach(function(q){var b=$(q[0]);if(b) b.addEventListener('click',function(){q[1].checked=!q[1].checked;q[1].dispatchEvent(new Event('change'));syncTiltUi()})});
  Array.prototype.forEach.call(document.querySelectorAll('#tlSeg button'),function(b){b.addEventListener('click',function(){tlSens.value=b.dataset.v;tlSens.dispatchEvent(new Event('change'));syncTiltUi()})});
  (function(){var dz=$('#tlDz'),ex=$('#tlEx');if(!dz) return;
    dz.addEventListener('input',function(){C.tilt.dz=+dz.value;$('#tlDzO').textContent=dz.value+'°';TLX.ck='';tlxPaint()});dz.addEventListener('change',save);
    ex.addEventListener('input',function(){C.tilt.ex=+ex.value;$('#tlExO').textContent=ex.value+'%';TLX.ck='';tlxPaint()});ex.addEventListener('change',save);
    $('#tlCentre').addEventListener('click',function(){var a=tiltAngle();if(a===null){toast('No tilt sensor data yet. Hold the phone upright or sideways.');return}C.tilt.c0=Math.round(a*10)/10;TILT.zero=C.tilt.c0;save();feedback('ok');syncTiltUi();toast('This position is now straight ahead.')});
    $('#tlAuto').addEventListener('click',function(){C.tilt.c0=null;TILT.zero=null;save();syncTiltUi();toast('Auto centre: straight ahead is where you hold the phone when you touch the joystick.',4000)})})();

  // ---- Board layout ----
  var bdGrid=$('#boardGrid'), bdEditor=$('#bdEditor'), bdEditBtn=$('#bdEdit'), bdNote=$('#bdNote');
  var bdSel=[$('#bdTarget'),$('#bdTarget2'),$('#bdTarget3'),$('#bdTarget4')];
  var bdFields=[$('#bdF1'),$('#bdF2'),$('#bdF3'),$('#bdF4')], bdLbl=[$('#bdL1'),$('#bdL2'),$('#bdL3'),$('#bdL4')];
  var bdModeF=$('#bdFM'), bdMode=$('#bdMode'), bdWideChk=$('#bdWideChk'), bdSpring=$('#bdSpring'), bdSpringL=$('#bdSpringL');
  var bdTypes=[['cam',$('#bdTCAM')],['pv',$('#bdTPV')],['sw',$('#bdTSW')],['tl',$('#bdTTL')],['s',$('#bdTS')],['j',$('#bdTJ')],['d',$('#bdTD')],['m',$('#bdTM')],['l',$('#bdTL')],['t',$('#bdTT')],['b',$('#bdTB')],['w',$('#bdTW')],['a',$('#bdTA')],['y',$('#bdTY')],['f',$('#bdTF')],['f',$('#bdTFN')],['lx',$('#bdTXmx')],['lx',$('#bdTXeq')],['lx',$('#bdTXts')],['lx',$('#bdTXgi')],['lx',$('#bdTXlp')],['lx',$('#bdTXtk')],['i',$('#bdTI')],['k',$('#bdTK')],['n',$('#bdTN')],['rs',$('#bdTRS')],['g',$('#bdTG')],['st',$('#bdTST')],['lv',$('#bdTLV')],['dp',$('#bdTDP')],['xy',$('#bdTXY')],['xf',$('#bdTXF')],['ro',$('#bdTRO')],['ax',$('#bdTAX')],['z',$('#bdTZ')],['e',$('#bdTE')],['ps',$('#bdTPS')]];
  var bdRat=(typeof document.querySelectorAll==='function')?[].slice.call(document.querySelectorAll('.bdRat')):[$('.bdRat'),$('.bdRat'),$('.bdRat'),$('.bdRat')], bdMixRow=$('#bdMixRow');
  bdRat.forEach(function(sel){[100,75,50,25,-25,-50,-75,-100].forEach(function(v){bdOpt(sel,String(v),(v>0?'+':'')+v+'%')});sel.value='100'});
  var BPRE={bdTFN:{nd:1},bdTXmx:{t:'mx'},bdTXeq:{t:'eq'},bdTXts:{t:'ts'},bdTXgi:{t:'gi'},bdTXlp:{t:'lp'},bdTXtk:{t:'tk'}}, bdBtn=null, bdK='s', bdEditing=false, bdPick=null, bdPickAt=0, bdW=[], dashAdd=false;
  function bdOpt(sel,v,t){var o=document.createElement('option');o.value=v;o.textContent=t;sel.appendChild(o)}
  function bdFill(){
    if(!bdSel[0]) return;
    var chans=activeIdx(), tank=bdMode.value==='tank';
    var n=(bdK==='e'||bdK==='z'||bdK==='pv'||bdK==='rs'||bdK==='ps'||bdK==='tl')?0:(bdK==='j'||bdK==='w'||bdK==='dp'||bdK==='xy'||bdK==='xf'||bdK==='cam')?2:(bdK==='d'||bdK==='m'?4:1);
    var L=bdK==='w'?['Output A','Output B']:bdK==='cam'?['Speed (bar & number)','Steering (path lines)']:bdK==='xy'?['X (left / right)','Y (up / down)']:bdK==='xf'?['Left side','Right side']:bdK==='ro'||bdK==='ax'?['Channel']:bdK==='sw'?['Swing channel']:(bdK==='l'||bdK==='t'||bdK==='b'||bdK==='g'||bdK==='st'||bdK==='lv'||bdK==='n'||bdK==='a'||bdK==='y'||bdK==='f'||bdK==='i'||bdK==='k')?[bdK==='l'?'Light channel':'Channel']:bdK==='m'?['Channel 1','Channel 2','Channel 3','Channel 4']:((bdK==='s')?['Channel']:
      (bdK==='dp'?(tank?['Left motor','Right motor']:['Drive','Steer']):
      (bdK==='j'?(tank?['Left motor','Right motor']:['Drive','Steer']):
      (tank?['Left stick: Left motor','Left stick: Right motor','Right stick: Left motor','Right stick: Right motor']:
            ['Left stick: Drive','Left stick: Steer','Right stick: Drive','Right stick: Steer']))));
    if(bdK==='lx'){var lxt0=bdPre().t;n=lxt0==='tk'?0:1;L=[{mx:'Drive channel',eq:'First channel',ts:'Steering channel',gi:'Gear channel',lp:'First light channel'}[lxt0]||'Channel']}
    bdSel.forEach(function(sel,q){
      var show=q<n;
      bdFields[q].hidden=!show;
      sel.innerHTML='';
      if(!show) return;
      bdLbl[q].textContent=L[q]||'';
      var none=((bdK==='j'||bdK==='d'||bdK==='dp'||bdK==='cam')&&(q===1||q===3))||(bdK==='m'&&q>=1);
      if(none) bdOpt(sel,'-1','None');
      chans.forEach(function(i){bdOpt(sel,String(i),tagOf(i)+' · '+C.ch[i].name)});
      if(bdK==='m'){sel.value=(q===0&&chans.length)?String(chans[0]):'-1'}
      else if(chans.length>q) sel.value=String(chans[q]);
    });
    bdModeF.hidden=!(bdK==='j'||bdK==='d'||bdK==='dp');
    bdSpringL.hidden=!(bdK==='s'||bdK==='j'||bdK==='d'||bdK==='m');
    bdMixRow.hidden=bdK!=='m';
    $('#bdLightRow').hidden=bdK!=='l';
    $('#bdTgRow').hidden=bdK!=='t'&&bdK!=='y';
    $('#bdTgStyle').hidden=bdK==='y';
    bdRat.forEach(function(sel,q){sel.hidden=q>=n||bdK!=='m'});
  }
  function bdSetKind(k){
    bdK=k;
    if(bdBtn&&!bdTypes.some(function(t){return t[1].id===bdBtn&&t[0]===k})) bdBtn=null;
    bdTypes.forEach(function(t){t[1].setAttribute('aria-pressed',String(t[0]===k&&(bdBtn?t[1].id===bdBtn:!BPRE[t[1].id])))});
    bdWideChk.checked=(k==='j'||k==='d'||k==='m'||k==='tl'||k==='xf'||k==='w');
    bdWideChk.disabled=(k==='d');
    if(k==='d') bdWideChk.checked=true;
    bdFill();
  }
  function applyJoy(it,x,y){
    var va,vb;
    if(it.m==='axis'){va=y;vb=x}else{va=clamp(y+x,-1,1);vb=clamp(y-x,-1,1)}
    va*=(C.zone||100)/100;vb*=(C.zone||100)/100;
    setT(it.c,va*100,false);
    if(it.d>=0) setT(it.d,vb*100,false);
  }
  var BD_UNDO=[], BD_PADS=[], BD_GP=[], BD_SL=null;
  var LMODES=[{t:'OFF',v:0},{t:'LOW',v:30},{t:'MID',v:60},{t:'FULL',v:100},{t:'BLINK',v:100,blink:true}];
  function lightMode(c){
    var v=rt.t[c]||0;
    if(v<=0) return 0;
    if(C.ch[c].blink&&C.ch[c].blink!=='off') return 4;
    return v<=40?1:v<=75?2:3;
  }
  // Per-joystick tuning: axis lock, deadzone, sensitivity, limit
  function jshape(x,y,jc){
    if(!jc) return [x,y];
    if(jc.ax==='x') y=0;
    if(jc.ax==='y') x=0;
    var dz=jc.dz/100,g=jc.sn/100,l=jc.lm/100;
    function f(v){var a=Math.abs(v);if(a<=dz) return 0;a=Math.min(1,(a-dz)/(1-dz)*g)*l;return v<0?-a:a}
    return [f(x),f(y)];
  }
  // Slider shortcut: tap the value read-out to send that slider (and its channels) back to 0
  function bdOutZero(out,chs){
    if(!out) return;
    out.classList.add('zeroable');out.setAttribute('role','button');out.setAttribute('aria-label','Set to zero');
    out.addEventListener('click',function(e){
      if(bdEditing) return;
      e.stopPropagation();noteInput();
      chs.forEach(function(q){if(q!==undefined&&q>=0) setT(q,0,false)});
    });
  }
  var BBC=['#ffd84a','#1D9E75','#5aa9ff','#E24B4A','#c78bff','#EF9F27','#3fe0d0','#ff8ac2'];
  function bbShow(k){
    var a=bbLoad();k=k||0;
    var old=document.getElementById('bbView');if(old) old.remove();
    var ov=document.createElement('div');ov.id='bbView';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox bbx';ov.appendChild(bx);
    var mk=function(t,x,c){var e=document.createElement(t);if(x) e.textContent=x;if(c) e.className=c;return e};
    bx.appendChild(mk('h3','E-Stop black box'));
    if(!a.length){bx.appendChild(mk('p','Nothing recorded yet. When E-Stop goes on, the last 10 seconds of every channel are kept here.','note'))}
    else{
      var tabs=mk('div','','bb-tabs');
      a.forEach(function(r0,i){var b=mk('button',new Date(r0.at).toTimeString().slice(0,8),'btn');b.type='button';b.setAttribute('aria-pressed',String(i===k));b.addEventListener('click',function(){bbShow(i)});tabs.appendChild(b)});
      bx.appendChild(tabs);
      var r=a[k]||a[0];
      var hd=mk('div','','bb-h');hd.appendChild(mk('b','\u25A0 E-STOP'));hd.appendChild(document.createTextNode(' '+new Date(r.at).toLocaleString()+(r.m?' \u00b7 '+r.m:'')));bx.appendChild(hd);
      var wrap=mk('div','','bb-g');var cv=document.createElement('canvas');wrap.appendChild(cv);bx.appendChild(wrap);
      var lg=mk('div','','bb-l');r.ch.forEach(function(c,i){var e=mk('span','','bb-li');var d=mk('i');d.style.background=BBC[i%BBC.length];e.appendChild(d);e.appendChild(mk('b',c.t));e.appendChild(document.createTextNode(' '+c.n));lg.appendChild(e)});bx.appendChild(lg);
      bx.appendChild(mk('p','The last 10 seconds before E-Stop. The red line is the moment it stopped.','note'));
      var draw=function(){
        var W=wrap.clientWidth,H=wrap.clientHeight,d=Math.min(2,window.devicePixelRatio||1);cv.width=W*d;cv.height=H*d;var x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);
        var X=function(t){return 4+(t+10000)/10000*(W-12)},Y=function(v){return H/2-v/100*(H/2-10)};
        x.strokeStyle='#1f242c';x.lineWidth=1;for(var s2=-10;s2<=0;s2+=1){x.beginPath();x.moveTo(X(s2*1000),0);x.lineTo(X(s2*1000),H);x.stroke()}
        x.strokeStyle='#2b303a';x.beginPath();x.moveTo(0,H/2);x.lineTo(W,H/2);x.stroke();
        r.ch.forEach(function(c,i){x.strokeStyle=BBC[i%BBC.length];x.lineWidth=2;x.beginPath();var f=true;r.d.forEach(function(p){if(p[0]<-10000) return;var px=X(p[0]),py=Y(p[i+1]);if(f){x.moveTo(px,py);f=false}else x.lineTo(px,py)});x.stroke()});
        x.strokeStyle='#E24B4A';x.setLineDash([5,4]);x.lineWidth=2;x.beginPath();x.moveTo(X(0),0);x.lineTo(X(0),H);x.stroke();x.setLineDash([]);
        x.fillStyle='#8a93a0';x.font='10px system-ui,sans-serif';x.fillText('\u221210 s',6,H-6);x.fillText('+100',6,12);x.fillStyle='#E24B4A';x.fillText('STOP',X(0)-30,12);
      };
      setTimeout(draw,0);
    }
    var act=mk('div','','gact');
    if(a.length){var cl=mk('button','Clear','btn');cl.type='button';cl.addEventListener('click',function(){try{localStorage.removeItem(BBK)}catch(e){}ov.remove();v2Paint();toast('Black box cleared.')});act.appendChild(cl)}
    var ok=mk('button','Close','btn');ok.type='button';ok.setAttribute('aria-pressed','true');ok.addEventListener('click',function(){ov.remove()});act.appendChild(ok);bx.appendChild(act);
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);
  }
  // Double tap the knob of a slider: it glides back to 0 (or to its lowest end when it has no 0) in 0.2 s
  var DT2={};
  function thumbHit(r,x,y){
    var rc=r.getBoundingClientRect(),mn=+r.min,mx=+r.max,f=mx>mn?(+r.value-mn)/(mx-mn):.5,vert=!!r.closest('.bdv'),z=parseFloat(r.style.zoom)||1,T=40*z;
    if(vert){var py=rc.bottom-T/2-f*(rc.height-T);return Math.abs(y-py)<T*.75&&Math.abs(x-(rc.left+rc.width/2))<T}
    var px=rc.left+T/2+f*(rc.width-T);return Math.abs(x-px)<T*.75&&Math.abs(y-(rc.top+rc.height/2))<T;
  }
  function glideZero(r){
    var mn=+r.min,mx=+r.max,z=(mn<=0&&mx>=0)?0:mn,from=+r.value,t0=performance.now();if(from===z) return;
    dialBuzz();
    (function step(){var f=Math.min(1,(performance.now()-t0)/200),e=1-Math.pow(1-f,3);r.value=Math.round(from+(z-from)*e);r.dispatchEvent(new Event('input',{bubbles:true}));
      if(f<1) requestAnimationFrame(step);else r.dispatchEvent(new Event('change',{bubbles:true}))})();
  }
  window.addEventListener('pointerdown',function(e){
    var r=e.target;if(!r||!r.matches||!r.matches('#boardGrid input[type=range]:not(.ovr)')||bdEditing||S.estop||S.play) return;
    DT2.cur={r:r,x:e.clientX,y:e.clientY,t:Date.now(),on:thumbHit(r,e.clientX,e.clientY)};
  },true);
  window.addEventListener('pointerup',function(e){
    var c=DT2.cur;DT2.cur=null;if(!c) return;
    var nw=Date.now();if(!c.on||nw-c.t>300||Math.hypot(e.clientX-c.x,e.clientY-c.y)>10){DT2.last=null;return}
    var l=DT2.last;
    if(l&&l.r===c.r&&nw-l.t<350){DT2.last=null;setTimeout(function(){glideZero(c.r)},0)}
    else DT2.last={r:c.r,t:nw};
  },true);
  function bdPad(a,b,m,hold,tiltOk,bi){
    var it={c:a,d:b,m:m};
    var jp=document.createElement('div');jp.className='pad';
    var kn=document.createElement('div');kn.className='knob rest';jp.appendChild(kn);
    var pid=null;
    var geo=null, jq=null, jraf=0;
    var jgeo=function(){var r=jp.getBoundingClientRect();geo={cx:r.left+r.width/2,cy:r.top+r.height/2,R:Math.max(8,(r.width-kn.offsetWidth*0.6)/2-7)}};
    var jmove=function(e){
      if(e&&e.type==='pointermove'){jq={clientX:e.clientX,clientY:e.clientY};if(!jraf) jraf=requestAnimationFrame(function(){jraf=0;if(jq&&pid!==null){var q=jq;jq=null;jstep(q)}});return}
      if(!geo) jgeo();jstep(e);
    };
    var jstep=function(e){
      if(!geo) jgeo();
      var R=geo.R, dx=e.clientX-geo.cx, dy=e.clientY-geo.cy;
      var d=Math.hypot(dx,dy);
      if(d>R){dx*=R/d;dy*=R/d}
      var jc=bi&&bi.jc;
      if(jc&&jc.ax==='x') dy=0;
      if(jc&&jc.ax==='y') dx=0;
      kn.style.transform='translate('+dx+'px,'+dy+'px)';
      it.y=-dy/R;
      var sh=jshape((tiltOk&&tiltActive())?tiltVal():dx/R,-dy/R,jc);
      noteInput();applyJoy(it,sh[0],sh[1]);
    };
    jp.addEventListener('pointerdown',function(e){
      pid=e.pointerId;geo=null;try{jp.setPointerCapture(e.pointerId)}catch(_){}
      if(tiltOk){TILT.zero=null;BD_TILT.cur=it}
      kn.classList.remove('rest');jmove(e)});
    jp.addEventListener('pointermove',function(e){if(e.pointerId===pid) jmove(e)});
    var jend=function(e){
      if(e.pointerId!==pid) return;
      if(jq){var q0=jq;jq=null;jstep(q0)}
      pid=null;
      if(tiltOk&&BD_TILT.cur===it) BD_TILT.cur=null;
      if(hold) return;
      kn.classList.add('rest');kn.style.transform='translate(0,0)';jp.style.setProperty('--m','0');applyJoy(it,0,0);
    };
    jp.addEventListener('pointerup',jend);jp.addEventListener('pointercancel',jend);
    if(hold) applyJoy(it,0,0);
    BD_PADS.push({jp:jp,kn:kn,it:it,busy:function(){return pid!==null},lx:null,ly:null});
    // gamepad stick: shaped like a finger on this joystick (axis lock, dead zone, sensitivity, limit)
    BD_GP.push({el:jp,dr:{a:a,b:b,mx:m!=='axis'},busy:function(){return pid!==null},go:function(x,y){var jc=bi&&bi.jc;if(x||y){var sh=jshape(x,y,jc);x=sh[0];y=sh[1]}applyJoy(it,x,y)}});
    return jp;
  }
  // Joysticks on the board show what their channels are doing when no finger is on them
  // (gamepad, recording playback, another widget on the same channel)
  function paintPads(){
    BD_PADS.forEach(function(p){
      if(!p.jp.isConnected) return;
      if(p.busy()){if(p.kn.classList.contains('kglow')) p.kn.classList.remove('kglow');p.lx=null;return}
      var it=p.it, z=(C.zone||100)/100||1, a=(rt.t[it.c]||0)/100/z, b=it.d>=0?(rt.t[it.d]||0)/100/z:0, x, y;
      if(it.m==='axis'){y=a;x=b}else{y=(a+b)/2;x=(a-b)/2}
      x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));
      var m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
      x=Math.round(x*100)/100;y=Math.round(y*100)/100;
      if(x===p.lx&&y===p.ly) return;
      p.lx=x;p.ly=y;
      var nowR=Date.now();if(!p.R||nowR-p.Rt>1500){p.R=Math.max(8,(p.jp.offsetWidth-p.kn.offsetWidth*0.6)/2-7);p.Rt=nowR}var R=p.R;
      p.kn.classList.toggle('rest',x===0&&y===0);
      p.kn.style.transform='translate('+(x*R)+'px,'+(-y*R)+'px)';
      var gm=Math.min(1,Math.hypot(x,y));p.kn.classList.toggle('kglow',gm>0.02);p.kn.style.setProperty('--g',gm.toFixed(2));
    });
  }

  // ---- Sequence editor (build 166): one track per channel, timed blocks, inspector, live status ----
  // Library (left) · tracks on a time ruler (middle) · inspector (right). On a phone held upright the
  // inspector sits under the tracks and the library is a row at the bottom.
  var TK={el:null,pps:60,ph:0,sel:null,undo:[],redo:[],raf:0,drag:null,fit:true,lastLive:''};
  var TKI={back:'<path d="m15 18-6-6 6-6"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    loop:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    play:'<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>',
    pause:'<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    zin:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',zout:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M8 11h6"/>',
    bt:'<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',lib:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',timer:'<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
    flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',copy:'<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>'};
  function tkI(k,c){return '<svg class="tk-i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+TKI[k]+'</svg>'}
  function tkEsc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function tkCol(c){return pcolOf(tagOf(c))||'#9aa3b0'}
  function tkLight(c){return !!(C.ch[c]&&C.ch[c].kind==='light')}
  function tkName(c){return (C.ch[c]&&C.ch[c].name)||tagOf(c)}
  function tkSq(){return seqCur()}
  var NAMEW=92,LANEH=46,RULH=24;
  function tkNW(){return (matchMedia('(max-width:700px) and (orientation:portrait)').matches)?64:92}
  function tkPlaying(){var sq=tkSq();return !!(sq&&S.play&&S.play.seq===sq.id)}
  // free spot for a block of length d on channel c near time t (null if none); `skip` is the block being moved
  function tkFree(tk,c,t,d,skip){
    var bs=tk.b.filter(function(q){return q.c===c&&q!==skip}).sort(function(p,q){return p.t-q.t});
    var ok=function(x){if(x<0||x+d>TK_MAXT+1e-6) return false;return bs.every(function(q){return x+d<=q.t+1e-6||x>=q.t+q.d-1e-6})};
    if(ok(t)) return r1(t);
    var cand=[];bs.forEach(function(q){cand.push(r1(q.t+q.d));cand.push(r1(q.t-d))});
    cand=cand.filter(ok).sort(function(p,q){return Math.abs(p-t)-Math.abs(q-t)});
    return cand.length?cand[0]:null;
  }
  function tkSnap(){var sq=tkSq();if(!sq) return;TK.undo.push(JSON.stringify(sq.tk));if(TK.undo.length>60) TK.undo.shift();TK.redo=[]}
  function tkCommit(){var sq=tkSq();if(!sq) return;
    sq.tk.b.forEach(function(q){if(sq.tk.l.indexOf(q.c)<0) sq.tk.l.push(q.c)});
    sq.tk.b.sort(function(p,q){return p.t-q.t||p.c-q.c});
    save();syncSeq();
  }
  function tkBuild(){
    var el=document.createElement('div');el.className='tke';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','Sequence editor');
    el.innerHTML='<div class="tk-top"><button type="button" class="tk-ib" data-a="back" aria-label="Back">'+tkI('back')+'</button>'+
      '<select class="tk-sel" aria-label="Sequence"></select>'+
      '<div class="tk-chips"><button type="button" class="tk-chip" data-a="loop" aria-label="Loop">'+tkI('loop')+'<span>Loop</span></button>'+
      '<button type="button" class="tk-chip" data-a="speed" aria-label="Speed">'+tkI('gauge')+'<span></span></button>'+
      '<button type="button" class="tk-chip tk-zb" data-a="zout" aria-label="Zoom out">'+tkI('zout')+'</button><button type="button" class="tk-chip tk-zb" data-a="zin" aria-label="Zoom in">'+tkI('zin')+'</button></div>'+
      '<span class="tk-sp"></span><span class="tk-hub">'+tkI('bt')+'<span></span></span>'+
      '<button type="button" class="tk-ib" data-a="undo" aria-label="Undo">'+tkI('undo')+'</button><button type="button" class="tk-ib" data-a="redo" aria-label="Redo">'+tkI('redo')+'</button>'+
      '<button type="button" class="tk-ib tk-pause" data-a="pause" aria-label="Pause" hidden>'+tkI('pause')+'</button>'+
      '<button type="button" class="tk-run" data-a="run"><span class="ic"></span><span class="l">Play</span><span class="t"></span></button></div>'+
      '<div class="tk-lib"><div class="tk-ph">'+tkI('lib')+'<span>LIBRARY</span></div><div class="tk-grp">CHANNELS</div><div class="tk-chs"></div>'+
      '<div class="tk-grp">CONTROLS</div><div class="tk-ctl">'+
      '<button type="button" class="tk-li tk-lc" data-a="wait">'+tkI('timer')+'<b>Insert 1 s</b></button>'+
      '<button type="button" class="tk-li tk-lc" data-a="zone">'+tkI('loop','g')+'<b>Repeat zone</b></button>'+
      '<button type="button" class="tk-li tk-lc" data-a="mark">'+tkI('flag','y')+'<b>Marker</b></button></div></div>'+
      '<div class="tk-main"><div class="tk-sc"><div class="tk-cv"></div></div></div>'+
      '<div class="tk-ins" aria-live="off"></div>'+
      '<div class="tk-foot"><span class="tk-fi"></span><div class="tk-prog" hidden><i></i></div><button type="button" class="tk-add" data-a="add">'+tkI('plus')+'<span>Block</span></button></div>';
    document.body.appendChild(el);TK.el=el;
    el.addEventListener('click',tkClick);
    $('.tk-sel',el).addEventListener('change',function(){seqCur_=this.value;TK.undo=[];TK.redo=[];TK.sel=null;TK.ph=0;TK.fit=true;syncSeq();tkRender()});
    var cv=$('.tk-cv',el);
    cv.addEventListener('pointerdown',tkDown);
    $('.tk-lib',el).addEventListener('pointerdown',tkLibDown);
    // while a channel is picked up the list must not scroll under the finger
    $('.tk-lib',el).addEventListener('touchmove',function(ev){if(TKLD&&ev.cancelable) ev.preventDefault()},{passive:false});
    $('.tk-ins',el).addEventListener('input',tkInsInput);
    $('.tk-ins',el).addEventListener('change',tkInsChange);
    // pinch with two fingers zooms the time ruler
    var pts={},d0=0,p0=0,sc=$('.tk-sc',el);
    sc.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch') return;pts[e.pointerId]=[e.clientX,e.clientY];var k=Object.keys(pts);if(k.length===2){var a=pts[k[0]],b=pts[k[1]];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);p0=TK.pps;TK.drag=null}},true);
    sc.addEventListener('pointermove',function(e){if(!pts[e.pointerId]) return;pts[e.pointerId]=[e.clientX,e.clientY];var k=Object.keys(pts);if(k.length===2&&d0>20){var a=pts[k[0]],b=pts[k[1]];tkZoom(p0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0/TK.pps)}},true);
    var end=function(e){delete pts[e.pointerId];if(Object.keys(pts).length<2) d0=0};
    sc.addEventListener('pointerup',end,true);sc.addEventListener('pointercancel',end,true);
  }
  function tkOpen(){
    if(store.prefs.kid&&store.prefs.kid.on) return;
    if(!C.seq.length) $('#seqNew').click();
    if(!tkSq()) return;
    if(!TK.el) tkBuild();
    TK.undo=[];TK.redo=[];TK.sel=null;TK.ph=0;TK.fit=true;TK.el.hidden=false;document.documentElement.classList.add('tk-open');tkRender();var lb=$('.tk-lib',TK.el);lb.scrollTop=0;lb.scrollLeft=0;
    cancelAnimationFrame(TK.raf);TK.raf=requestAnimationFrame(tkTick);
  }
  function tkClose(){if(!TK.el||TK.el.hidden) return;TK.drag=null;TK.el.hidden=true;document.documentElement.classList.remove('tk-open');cancelAnimationFrame(TK.raf);syncSeq()}
  function tkZoom(k){var sc=$('.tk-sc',TK.el),mid=(sc.scrollLeft+sc.clientWidth/2-NAMEW)/TK.pps;
    TK.pps=Math.max(12,Math.min(240,TK.pps*k));TK.fit=false;tkRender();sc.scrollLeft=Math.max(0,mid*TK.pps+NAMEW-sc.clientWidth/2)}
  function tkLanes(sq){var l=sq.tk.l.filter(function(c){return c<NMAX});if(!l.length) l=activeIdx().slice(0,1);return l}
  // ---- drawing ----
  function tkRender(){
    if(!TK||!TK.el||TK.el.hidden) return;
    var sq=tkSq(),el=TK.el;if(!sq) return;var tk=sq.tk;
    if(TK.sel&&TK.sel.k==='b'&&tk.b.indexOf(TK.sel.o)<0) TK.sel=null;
    if(TK.sel&&TK.sel.k==='m'&&tk.mk.indexOf(TK.sel.o)<0) TK.sel=null;
    if(TK.sel&&TK.sel.k==='z'&&!tk.z) TK.sel=null;
    var sel=$('.tk-sel',el);sel.innerHTML='';C.seq.forEach(function(x){var o=document.createElement('option');o.value=x.id;o.textContent=x.name||'(unnamed)';sel.appendChild(o)});sel.value=sq.id;
    $('[data-a=loop]',el).classList.toggle('on',!!sq.loop);$('[data-a=loop]',el).setAttribute('aria-pressed',String(!!sq.loop));
    $('[data-a=speed] span',el).textContent=(sq.speed||1)+'×';
    $('[data-a=undo]',el).disabled=!TK.undo.length;$('[data-a=redo]',el).disabled=!TK.redo.length;
    // library: one item per active channel
    var chs=$('.tk-chs',el),act=activeIdx();chs.innerHTML='';
    act.forEach(function(c){var b=document.createElement('button');b.type='button';b.className='tk-li';b.setAttribute('data-c',String(c));
      b.innerHTML='<i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i><b>'+tkEsc(tkName(c))+'</b><em>+</em>';b.setAttribute('aria-label','Add a block for '+tkName(c));chs.appendChild(b)});
    // fit the whole sequence on open
    NAMEW=tkNW();var sc=$('.tk-sc',el),cw=Math.max(200,sc.clientWidth||600),end=tkEnd(tk),span=Math.max(6,end+1);
    if(TK.fit) TK.pps=Math.max(14,Math.min(160,(cw-NAMEW-24)/span));
    var lanes=tkLanes(sq),len=Math.max(span,(cw-NAMEW)/TK.pps),W=NAMEW+len*TK.pps+24,pps=TK.pps;
    var h='<div class="tk-rul" style="width:'+W+'px"><div class="tk-rn"></div>';
    var stp=pps>=90?0.5:pps>=40?1:pps>=20?2:5;
    for(var t=0;t<=len+1e-6;t+=stp) h+='<span style="left:'+(NAMEW+t*pps)+'px'+(t?'':';transform:none;margin-left:3px')+'">'+(Math.round(t*10)/10)+'s</span>';
    for(var t2=0;t2<=len+1e-6;t2+=stp/2) h+='<i style="left:'+(NAMEW+t2*pps)+'px"></i>';
    tk.mk.forEach(function(m,k){h+='<button type="button" class="tk-mk'+(TK.sel&&TK.sel.o===m?' sel':'')+'" data-mk="'+k+'" style="left:'+(NAMEW+m.t*pps)+'px" aria-label="Marker '+tkEsc(m.n)+'">'+tkI('flag')+'<b>'+tkEsc(m.n)+'</b></button>'});
    h+='</div><div class="tk-lns" style="width:'+W+'px">';
    lanes.forEach(function(c){
      h+='<div class="tk-ln" data-c="'+c+'"><div class="tk-lnm"><i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i><span><b>'+tkEsc(tkName(c))+'</b><small>'+(tkLight(c)?'Light':'Motor')+'</small></span></div><div class="tk-tr">';
      tk.b.forEach(function(q,k){if(q.c!==c) return;
        var w=Math.max(4,q.d*pps-3),cls='tk-b'+(TK.sel&&TK.sel.o===q?' sel':'')+(w<46?' tiny':'')+(q.e?' ease':'');
        var lab=tkLight(c)?(Math.abs(q.p)+'%'+(q.m===1?' · Blink':q.m===2?' · Pulse':'')):((q.p>0?'+':q.p<0?'−':'')+Math.abs(q.p)+'%');
        h+='<div class="'+cls+'" data-i="'+k+'" style="left:'+(q.t*pps)+'px;width:'+w+'px;--c:'+tkCol(c)+'" role="button" aria-label="'+tkEsc(tkName(c)+' '+lab+' '+q.d.toFixed(1)+' s')+'"><b>'+lab+'</b><small>'+q.d.toFixed(1)+' s</small></div>'});
      h+='</div></div>'});
    h+='</div>';
    if(tk.z) h+='<div class="tk-zone'+(TK.sel&&TK.sel.k==='z'?' sel':'')+'" style="left:'+(NAMEW+tk.z.a*pps)+'px;width:'+((tk.z.b-tk.z.a)*pps)+'px;height:'+(lanes.length*LANEH-2)+'px"><b>REPEAT '+tk.z.n+'×</b><span class="zh l"></span><span class="zh r"></span></div>';
    h+='<div class="tk-phl" style="height:'+(lanes.length*LANEH+RULH+4)+'px"><b></b></div>';
    h+='<button type="button" class="tk-addl" data-a="lane" style="width:'+(W-NAMEW-12)+'px">'+tkI('plus')+'<span>Add a track</span></button>';
    var cv=$('.tk-cv',el);cv.style.width=W+'px';cv.innerHTML=h;
    tkPh();tkIns();tkFoot();
  }
  function tkPh(){var l=TK.el&&$('.tk-phl',TK.el);if(!l) return;l.style.transform='translateX('+(NAMEW+TK.ph*TK.pps)+'px)';$('b',l).textContent=TK.ph.toFixed(1)+'s'}
  function tkFoot(){
    var sq=tkSq(),el=TK.el;if(!sq) return;var tk=sq.tk,sp=sq.speed||1,end=tkEnd(tk),run=tkRunLen(tk)/sp;
    var r=$('.tk-run',el),on=tkPlaying();
    $('.ic',r).innerHTML=tkI(on?'stop':'play');$('.l',r).textContent=on?'Stop':'Play';$('.t',r).textContent=run.toFixed(1)+' s';r.classList.toggle('stop',on);
    r.disabled=!on&&(!tk.b.length||S.estop||!!S.rec||!!S.play);
    $('.tk-pause',el).hidden=!on;
    var hub=$('.tk-hub',el);hub.classList.toggle('on',!!S.connected);$('span',hub).textContent=S.connected?'Hub':(RH()?'No hub':'Practice');
    var fi=$('.tk-fi',el),ft=on?'● PLAYING':'Saved · '+tk.b.length+' block'+(tk.b.length===1?'':'s')+' · length '+(end/sp).toFixed(1)+' s'+(Math.abs(run-end/sp)>0.05?' · with repeats '+run.toFixed(1)+' s':'');fi.classList.toggle('g',on);if(fi.textContent!==ft) fi.textContent=ft;
    $('.tk-prog',el).hidden=!on;
  }
  // ---- inspector ----
  function tkRow(lab,val,k,step){return '<div class="tk-row"><span>'+lab+'</span><div class="tk-stp"><button type="button" data-st="'+k+'" data-d="-'+step+'" aria-label="'+lab+' less">'+tkI('minus')+'</button><b>'+val+'</b><button type="button" data-st="'+k+'" data-d="'+step+'" aria-label="'+lab+' more">'+tkI('plus')+'</button></div></div>'}
  function tkSeg(k,opts,cur){return '<div class="tk-seg" role="group">'+opts.map(function(o){return '<button type="button" data-sg="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(o[0]===cur)+'">'+o[1]+'</button>'}).join('')+'</div>'}
  function tkIns(){
    var el=TK.el,box=$('.tk-ins',el),sq=tkSq();if(!sq) return;var tk=sq.tk,s=TK.sel,h='';
    if(tkPlaying()){box.classList.add('tk-lvbox');tkLive(true);return}
    box.classList.remove('tk-lvbox');TK.lastLive='';
    if(s&&s.k==='b'){var q=s.o,lt=tkLight(q.c);
      h='<div class="tk-ph">'+tkI('info')+'<span>INSPECTOR</span></div><div class="tk-ih"><i style="background:'+tkCol(q.c)+'">'+tkEsc(tagOf(q.c))+'</i><b>'+tkEsc(tkName(q.c))+'</b></div>'+
        '<div class="tk-row"><span>'+(lt?'Brightness':'Power')+'</span><b class="tk-pv">'+(lt?Math.abs(q.p):(q.p>0?'+':'')+q.p)+'%</b></div>'+
        '<input type="range" class="tk-rng" data-k="p" min="'+(lt?0:-100)+'" max="100" step="5" value="'+(lt?Math.abs(q.p):q.p)+'" aria-label="'+(lt?'Brightness':'Power')+'" style="--c:'+tkCol(q.c)+'">'+
        tkRow('Start',q.t.toFixed(1)+' s','t',0.1)+tkRow('Length',q.d.toFixed(1)+' s','d',0.1)+
        '<div class="tk-row"><span>Ease in and out</span></div>'+tkSeg('e',[[0,'None'],[1,'Soft'],[2,'Slow']],q.e)+
        (lt?'<div class="tk-row"><span>Light</span></div>'+tkSeg('m',[[0,'Steady'],[1,'Blink'],[2,'Pulse']],q.m):'')+
        '<div class="tk-row"><span>Channel</span><select class="tk-chsel" aria-label="Channel">'+activeIdx().concat(activeIdx().indexOf(q.c)<0?[q.c]:[]).map(function(c){return '<option value="'+c+'"'+(c===q.c?' selected':'')+'>'+tkEsc(tagOf(c)+' · '+tkName(c))+'</option>'}).join('')+'</select></div>'+
        '<div class="tk-acts"><button type="button" data-a="copy">'+tkI('copy')+'<span>Copy</span></button><button type="button" class="del" data-a="del">'+tkI('trash')+'<span>Delete</span></button></div>';
    } else if(s&&s.k==='z'){var z=tk.z;
      h='<div class="tk-ph">'+tkI('loop','g')+'<span>REPEAT ZONE</span></div><div class="tk-row"><span>Plays</span></div>'+tkSeg('n',[[2,'2×'],[3,'3×'],[5,'5×'],[10,'10×']],z.n)+
        tkRow('From',z.a.toFixed(1)+' s','za',0.1)+tkRow('To',z.b.toFixed(1)+' s','zb',0.1)+
        '<div class="tk-acts"><button type="button" class="del" data-a="zdel">'+tkI('trash')+'<span>Remove zone</span></button></div><p class="tk-hint">Everything inside the green box plays several times before the sequence goes on.</p>';
    } else if(s&&s.k==='m'){var m=s.o;
      h='<div class="tk-ph">'+tkI('flag','y')+'<span>MARKER</span></div><input class="tk-mn txt" maxlength="16" value="'+tkEsc(m.n)+'" aria-label="Marker name">'+tkRow('At',m.t.toFixed(1)+' s','mt',0.1)+
        '<div class="tk-acts"><button type="button" data-a="mgo">'+tkI('play')+'<span>Go to</span></button><button type="button" class="del" data-a="mdel">'+tkI('trash')+'<span>Delete</span></button></div>';
    } else {
      var end=tkEnd(tk),sp=sq.speed||1;
      h='<div class="tk-ph">'+tkI('info')+'<span>SEQUENCE</span></div>'+
        '<div class="tk-row"><span>Blocks</span><b>'+tk.b.length+'</b></div><div class="tk-row"><span>Tracks</span><b>'+tkLanes(sq).length+'</b></div>'+
        '<div class="tk-row"><span>Length</span><b>'+(end/sp).toFixed(1)+' s</b></div>'+(tk.z?'<div class="tk-row"><span>With repeats</span><b>'+(tkRunLen(tk)/sp).toFixed(1)+' s</b></div>':'')+
        '<p class="tk-hint">'+(tk.b.length?'Tap a block to change it. Drag it to move it, drag its ends to change its length, hold it to copy. Tap the ruler to move the yellow line.':'Tap a channel in the library to add a block at the yellow line, or hold it and drag it onto a track.')+'</p>';
    }
    box.innerHTML=h;
  }
  function tkLive(force){
    var el=TK.el,box=$('.tk-ins',el),sq=tkSq();if(!sq) return;var lanes=tkLanes(sq);
    if(force||TK.lastLive!=='L'+lanes.join(',')){TK.lastLive='L'+lanes.join(',');
      box.innerHTML='<div class="tk-ph g">● LIVE</div>'+lanes.map(function(c){return '<div class="tk-lv" data-c="'+c+'"><i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i><div class="tk-bar"><s style="background:'+tkCol(c)+'"></s></div><b>0%</b></div>'}).join('')+
        '<div class="tk-row tk-lp"><span>Progress</span><b></b></div><div class="tk-pb"><i></i></div><p class="tk-hint g">E-Stop and Volume Up stop everything at once.</p>'}
    Array.prototype.forEach.call(box.querySelectorAll('.tk-lv'),function(r){var c=+r.getAttribute('data-c'),v=Math.round(rt.o[c]||0),bar=$('s',r);
      bar.style.left=(v>=0?50:50+v/2)+'%';bar.style.width=Math.abs(v)/2+'%';var t=(v>0?'+':'')+v+'%';var b=$('b',r);if(b.textContent!==t) b.textContent=t});
  }
  function tkClick(e){
    var b=e.target.closest('[data-a],[data-st],[data-sg],[data-mk]');if(!b||!TK.el.contains(b)) return;
    var sq=tkSq();if(!sq) return;var tk=sq.tk,s=TK.sel;
    if(b.hasAttribute('data-mk')){var m=tk.mk[+b.getAttribute('data-mk')];if(m){TK.sel={k:'m',o:m};tkSeek(m.t);tkRender()}return}
    if(b.hasAttribute('data-st')){var k=b.getAttribute('data-st'),d=+b.getAttribute('data-d');tkSnap();tkStep(sq,k,d);tkCommit();return}
    if(b.hasAttribute('data-sg')){var g=b.getAttribute('data-sg'),v=+b.getAttribute('data-v');tkSnap();
      if(g==='n'&&tk.z) tk.z.n=v; else if(s&&s.k==='b') s.o[g]=v;tkCommit();return}
    var a=b.getAttribute('data-a');
    if(a==='back'){tkClose();return}
    if(a==='loop'){sq.loop=!sq.loop;save();syncSeq();return}
    if(a==='speed'){var P=[0.5,0.75,1,1.5,2];sq.speed=P[(P.indexOf(sq.speed)+1)%P.length];save();syncSeq();return}
    if(a==='zin'){tkZoom(1.5);return}
    if(a==='zout'){tkZoom(1/1.5);return}
    if(a==='undo'&&TK.undo.length){TK.redo.push(JSON.stringify(tk));sq.tk=JSON.parse(TK.undo.pop());TK.sel=null;tkCommit();return}
    if(a==='redo'&&TK.redo.length){TK.undo.push(JSON.stringify(tk));sq.tk=JSON.parse(TK.redo.pop());TK.sel=null;tkCommit();return}
    if(a==='run'){tkRun();return}
    if(a==='pause'){if(tkPlaying()){var t=tkNow();stopPlay(true);TK.ph=t;tkRender()}return}
    if(a==='add'){var c=s&&s.k==='b'?s.o.c:tkLanes(sq)[0];if(c>=0) tkAdd(c,TK.ph);return}
    if(a==='lane'){tkLanePick(b);return}
    if(a==='wait'){tkSnap();var at=TK.ph;tk.b.forEach(function(q){if(q.t>=at-1e-6) q.t=r1(q.t+1)});tk.mk.forEach(function(m){if(m.t>=at-1e-6) m.t=r1(m.t+1)});
      if(tk.z){if(tk.z.a>=at-1e-6) tk.z.a=r1(tk.z.a+1);if(tk.z.b>=at-1e-6) tk.z.b=r1(tk.z.b+1)}
      tkCommit();toast('1 s added at the yellow line.');return}
    if(a==='zone'){if(!tk.z){tkSnap();var za=s&&s.k==='b'?s.o.t:TK.ph,zb=s&&s.k==='b'?s.o.t+s.o.d:TK.ph+2;tk.z={a:r1(za),b:r1(Math.max(za+0.2,zb)),n:2}}TK.sel={k:'z'};tkCommit();return}
    if(a==='mark'){if(tk.mk.length>=10){toast('10 markers at most.');return}tkSnap();var mm={t:r1(TK.ph),n:'M'+(tk.mk.length+1)};tk.mk.push(mm);TK.sel={k:'m',o:mm};tkCommit();return}
    if(a==='copy'&&s&&s.k==='b'){tkDup(s.o);return}
    if(a==='del'&&s&&s.k==='b'){tkSnap();tk.b.splice(tk.b.indexOf(s.o),1);TK.sel=null;tkCommit();return}
    if(a==='zdel'){tkSnap();tk.z=null;TK.sel=null;tkCommit();return}
    if(a==='mgo'&&s&&s.k==='m'){tkSeek(s.o.t);return}
    if(a==='mdel'&&s&&s.k==='m'){tkSnap();tk.mk.splice(tk.mk.indexOf(s.o),1);TK.sel=null;tkCommit();return}
  }
  function tkStep(sq,k,d){var tk=sq.tk,s=TK.sel;
    if(s&&s.k==='b'){var q=s.o;
      if(k==='t'){var nt=tkFree(tk,q.c,r1(Math.max(0,q.t+d)),q.d,q);if(nt!==null&&Math.abs(nt-q.t-d)<1e-6) q.t=nt}
      else if(k==='d'){var nd=r1(Math.max(0.1,q.d+d));if(tkFree(tk,q.c,q.t,nd,q)===q.t) q.d=nd}}
    else if(s&&s.k==='z'&&tk.z){if(k==='za') tk.z.a=r1(Math.max(0,Math.min(tk.z.b-0.2,tk.z.a+d)));if(k==='zb') tk.z.b=r1(Math.max(tk.z.a+0.2,Math.min(TK_MAXT,tk.z.b+d)))}
    else if(s&&s.k==='m'&&k==='mt') s.o.t=r1(Math.max(0,Math.min(TK_MAXT,s.o.t+d)));
  }
  var tkRngSnap=false;
  function tkInsInput(e){var t=e.target,s=TK.sel;
    if(t.classList.contains('tk-rng')&&s&&s.k==='b'){if(!tkRngSnap){tkSnap();tkRngSnap=true}s.o.p=+t.value;var lt=tkLight(s.o.c);$('.tk-pv',TK.el).textContent=(lt?s.o.p:(s.o.p>0?'+':'')+s.o.p)+'%';
      var be=TK.el.querySelector('.tk-b.sel b');if(be) be.textContent=lt?(s.o.p+'%'+(s.o.m===1?' · Blink':s.o.m===2?' · Pulse':'')):((s.o.p>0?'+':s.o.p<0?'−':'')+Math.abs(s.o.p)+'%');save()}
    if(t.classList.contains('tk-mn')&&s&&s.k==='m'){s.o.n=t.value.slice(0,16);save()}}
  function tkInsChange(e){var t=e.target,s=TK.sel;
    if(t.classList.contains('tk-rng')){tkRngSnap=false;tkCommit();return}
    if(t.classList.contains('tk-mn')){tkCommit();return}
    if(t.classList.contains('tk-chsel')&&s&&s.k==='b'){var c=+t.value,q=s.o,nt=tkFree(tkSq().tk,c,q.t,q.d,q);
      if(nt===null){toast('No room on that track.');tkIns();return}tkSnap();q.c=c;q.t=nt;if(tkLight(c)) q.p=Math.abs(q.p);tkCommit()}}
  // ---- adding ----
  function tkAdd(c,at,d){var sq=tkSq(),tk=sq.tk;if(tk.b.length>=TK_MAXB){toast('A sequence holds '+TK_MAXB+' blocks at most.');return null}
    d=d||1;var t=tkFree(tk,c,r1(Math.max(0,at)),d,null);
    if(t===null){var last=0;tk.b.forEach(function(q){if(q.c===c) last=Math.max(last,q.t+q.d)});t=tkFree(tk,c,last,d,null)}
    if(t===null){toast('No room on that track.');return null}
    tkSnap();var q={c:c,t:t,d:d,p:tkLight(c)?100:50,e:0,m:0};tk.b.push(q);if(tk.l.indexOf(c)<0) tk.l.push(c);TK.sel={k:'b',o:q};mk6Hap('drop');tkCommit();tkReveal(q);return q}
  function tkDup(q){var sq=tkSq(),tk=sq.tk;if(tk.b.length>=TK_MAXB){toast('A sequence holds '+TK_MAXB+' blocks at most.');return}
    var t=tkFree(tk,q.c,r1(q.t+q.d),q.d,null);if(t===null){toast('No room after this block.');return}
    tkSnap();var n={c:q.c,t:t,d:q.d,p:q.p,e:q.e,m:q.m};tk.b.push(n);TK.sel={k:'b',o:n};mk6Hap('drop');tkCommit();tkReveal(n)}
  function tkReveal(q){var sc=$('.tk-sc',TK.el),x=NAMEW+q.t*TK.pps;if(x<sc.scrollLeft+NAMEW||x+q.d*TK.pps>sc.scrollLeft+sc.clientWidth) sc.scrollLeft=Math.max(0,x-NAMEW-20)}
  function tkLanePick(btn){
    var sq=tkSq(),tk=sq.tk,free=activeIdx().filter(function(c){return tk.l.indexOf(c)<0});
    if(!free.length){toast('Every channel already has a track.');return}
    var old=TK.el.querySelector('.tk-pop');if(old) old.remove();
    var p=document.createElement('div');p.className='tk-pop';p.innerHTML=free.map(function(c){return '<button type="button" data-c="'+c+'"><i style="background:'+tkCol(c)+'">'+tkEsc(tagOf(c))+'</i>'+tkEsc(tkName(c))+'</button>'}).join('');
    TK.el.appendChild(p);var r=btn.getBoundingClientRect();p.style.left=Math.max(8,Math.min(innerWidth-230,r.left+20))+'px';p.style.top=Math.max(8,Math.min(innerHeight-p.offsetHeight-8,r.top-p.offsetHeight-6))+'px';
    var close=function(ev){if(!p.contains(ev.target)){p.remove();document.removeEventListener('pointerdown',close,true)}};
    setTimeout(function(){document.addEventListener('pointerdown',close,true)},0);
    p.addEventListener('click',function(ev){var q=ev.target.closest('[data-c]');if(!q) return;tkSnap();tk.l.push(+q.getAttribute('data-c'));p.remove();document.removeEventListener('pointerdown',close,true);tkCommit()});
  }
  // ---- playing ----
  function tkNow(){var sq=tkSq(),p=S.play;if(!sq||!p) return TK.ph;var el=Math.max(0,performance.now()-p.start);var u=(el%Math.max(1,p.rec.dur))/1000*(sq.speed||1);return r1(Math.min(tkEnd(sq.tk),tkFromRun(sq.tk,u)))}
  function tkRun(){var sq=tkSq();if(!sq) return;
    if(tkPlaying()){stopPlay(true);tkRender();return}
    if(S.play||S.rec||S.estop||!sq.tk.b.length) return;
    var rec=compileSeq(sq),from=TK.ph>=tkEnd(sq.tk)-0.05?0:TK.ph;
    startPlay(rec,{seq:sq.id,loop:sq.loop,reps:sq.reps});
    if(S.play&&from>0){S.play.start=performance.now()-tkToRun(sq.tk,from)*1000/(sq.speed||1)}
    TK.sel=null;tkRender();
  }
  function tkSeek(t){var sq=tkSq();TK.ph=r1(Math.max(0,Math.min(TK_MAXT,t)));
    if(tkPlaying()){S.play.start=performance.now()-tkToRun(sq.tk,TK.ph)*1000/(sq.speed||1);S.play.idx=0}tkPh()}
  function tkTick(){
    TK.raf=0;if(!TK.el||TK.el.hidden) return;
    var on=tkPlaying(),el=TK.el;
    if(on!==!!TK.wasOn){TK.wasOn=on;if(!on){TK.ph=TK.lastT||0}tkRender()}
    if(on){var sq=tkSq(),t=tkNow();TK.lastT=t;TK.ph=t;tkPh();tkLive(false);
      var u=Math.max(0,performance.now()-S.play.start)/1000*(sq.speed||1),U=tkRunLen(sq.tk),f=U?Math.min(1,(u%Math.max(0.001,U))/U):0;
      $('.tk-prog i',el).style.width=(f*100)+'%';var lp=$('.tk-lp b',el);if(lp) lp.textContent=((u%Math.max(0.001,U))/(sq.speed||1)).toFixed(1)+' / '+(U/(sq.speed||1)).toFixed(1)+' s';var pb=$('.tk-pb i',el);if(pb) pb.style.width=(f*100)+'%';
      Array.prototype.forEach.call(el.querySelectorAll('.tk-b'),function(b){var q=sq.tk.b[+b.getAttribute('data-i')];if(!q) return;var a=t>=q.t&&t<q.t+q.d,dn=t>=q.t+q.d;
        if(b.classList.contains('tk-on')!==a) b.classList.toggle('tk-on',a);if(b.classList.contains('tk-dn')!==dn) b.classList.toggle('tk-dn',dn)});
    }
    TK.raf=requestAnimationFrame(tkTick);
  }
  // ---- pointer: blocks, ruler, zone ----
  function tkLaneAt(y){var ls=TK.el.querySelectorAll('.tk-ln');for(var i=0;i<ls.length;i++){var r=ls[i].getBoundingClientRect();if(y>=r.top&&y<r.bottom) return +ls[i].getAttribute('data-c')}return null}
  function tkTimeAt(x){var tr=TK.el.querySelector('.tk-tr');if(!tr) return 0;return (x-tr.getBoundingClientRect().left)/TK.pps}
  function tkDown(e){
    if(e.button>0) return;var sq=tkSq();if(!sq) return;var tk=sq.tk,t=e.target;
    var blk=t.closest('.tk-b'),zone=t.closest('.tk-zone'),rul=t.closest('.tk-rul'),mk=t.closest('.tk-mk');
    if(mk) return;
    if(rul){e.preventDefault();TK.drag={k:'ph'};tkSeek(r1(tkTimeAt(e.clientX)));tkCap(e);return}
    if(tkPlaying()) return;
    if(blk){e.preventDefault();var q=tk.b[+blk.getAttribute('data-i')];if(!q) return;
      var r=blk.getBoundingClientRect(),ed=Math.min(14,r.width/3),mode='mv';
      if(TK.sel&&TK.sel.o===q){if(e.clientX-r.left<ed) mode='l'; else if(r.right-e.clientX<ed) mode='r'}
      TK.drag={k:mode,q:q,x0:e.clientX,y0:e.clientY,t0:q.t,d0:q.d,c0:q.c,moved:false,was:JSON.stringify(tk),el:blk,lp:setTimeout(function(){if(TK.drag&&!TK.drag.moved){var d=TK.drag;TK.drag=null;tkDup(d.q)}},550)};
      if(!(TK.sel&&TK.sel.o===q)){TK.sel={k:'b',o:q};Array.prototype.forEach.call(TK.el.querySelectorAll('.tk-b.sel'),function(x){x.classList.remove('sel')});blk.classList.add('sel');tkIns()}
      tkCap(e);return}
    if(zone){var zh=t.closest('.zh');e.preventDefault();TK.drag={k:zh?(zh.classList.contains('l')?'za':'zb'):'zs',x0:e.clientX,a0:tk.z.a,b0:tk.z.b,moved:false,was:JSON.stringify(tk)};
      if(!(TK.sel&&TK.sel.k==='z')){TK.sel={k:'z'};zone.classList.add('sel');tkIns()}tkCap(e);return}
    // empty track: a tap moves the yellow line and clears the selection (dragging scrolls)
    if(t.closest('.tk-tr')||t.closest('.tk-ln')){var x0=e.clientX,y0=e.clientY,tm=tkTimeAt(e.clientX);
      var up=function(ev){document.removeEventListener('pointerup',up);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<8){TK.sel=null;TK.ph=r1(Math.max(0,tm));tkRender()}};
      document.addEventListener('pointerup',up)}
  }
  function tkCap(e){var tg=e.target;try{tg.setPointerCapture(e.pointerId)}catch(_){}
    var mv=function(ev){tkMove(ev)},up=function(ev){tg.removeEventListener('pointermove',mv);tg.removeEventListener('pointerup',up);tg.removeEventListener('pointercancel',up);tkUp(ev)};
    tg.addEventListener('pointermove',mv);tg.addEventListener('pointerup',up);tg.addEventListener('pointercancel',up)}
  // while dragging only the dragged block (or the zone) is moved on screen, so the pointer keeps hold of it
  function tkDragPaint(q,el){if(!el) return;el.style.left=(q.t*TK.pps)+'px';el.style.width=Math.max(4,q.d*TK.pps-3)+'px';
    var tr=TK.el.querySelector('.tk-ln[data-c="'+q.c+'"] .tk-tr');if(tr&&el.parentNode!==tr){tr.appendChild(el);el.style.setProperty('--c',tkCol(q.c))}
    var sm=el.querySelector('small');if(sm) sm.textContent=q.d.toFixed(1)+' s'}
  function tkZonePaint(z){var e=TK.el.querySelector('.tk-zone');if(!e) return;e.style.left=(NAMEW+z.a*TK.pps)+'px';e.style.width=((z.b-z.a)*TK.pps)+'px'}
  function tkMove(e){var d=TK.drag;if(!d) return;var sq=tkSq(),tk=sq.tk;
    if(d.k==='ph'){tkSeek(r1(tkTimeAt(e.clientX)));return}
    var dx=e.clientX-d.x0,dy=(e.clientY-(d.y0||e.clientY));if(!d.moved&&Math.hypot(dx,dy)<6) return;
    if(!d.moved){d.moved=true;clearTimeout(d.lp);mk6Hap('drag')}
    var dt=dx/TK.pps;
    if(d.k==='mv'){var c=tkLaneAt(e.clientY);if(c===null) c=d.q.c;var want=r1(Math.max(0,d.t0+dt)),nt=tkFree(tk,c,want,d.q.d,d.q);
      if(nt===null&&c!==d.q.c){c=d.q.c;nt=tkFree(tk,c,want,d.q.d,d.q)}
      if(nt!==null&&(nt!==d.q.t||c!==d.q.c)){if(c!==d.q.c&&tkLight(c)) d.q.p=Math.abs(d.q.p);d.q.c=c;d.q.t=nt;tkDragPaint(d.q,d.el)}}
    else if(d.k==='r'){var nd=r1(Math.max(0.1,d.d0+dt)),lim=TK_MAXT-d.q.t;tk.b.forEach(function(q){if(q!==d.q&&q.c===d.q.c&&q.t>=d.q.t+1e-6) lim=Math.min(lim,q.t-d.q.t)});nd=Math.min(nd,r1(lim));if(nd!==d.q.d){d.q.d=nd;tkDragPaint(d.q,d.el)}}
    else if(d.k==='l'){var endT=d.t0+d.d0,lo=0;tk.b.forEach(function(q){if(q!==d.q&&q.c===d.q.c&&q.t+q.d<=d.t0+1e-6) lo=Math.max(lo,q.t+q.d)});
      var ns=r1(Math.max(lo,Math.min(endT-0.1,d.t0+dt)));if(ns!==d.q.t){d.q.t=ns;d.q.d=r1(endT-ns);tkDragPaint(d.q,d.el)}}
    else if(d.k==='za'||d.k==='zb'||d.k==='zs'){var z=tk.z;
      if(d.k==='za') z.a=r1(Math.max(0,Math.min(z.b-0.2,d.a0+dt)));
      else if(d.k==='zb') z.b=r1(Math.max(z.a+0.2,Math.min(TK_MAXT,d.b0+dt)));
      else{var L=d.b0-d.a0,na=r1(Math.max(0,Math.min(TK_MAXT-L,d.a0+dt)));z.a=na;z.b=r1(na+L)}
      tkZonePaint(z)}
  }
  function tkUp(e){var d=TK.drag;TK.drag=null;if(!d) return;clearTimeout(d.lp);
    if(d.k==='ph') return;
    var sq=tkSq();if(!sq) return;
    if(d.moved){if(JSON.stringify(sq.tk)!==d.was){TK.undo.push(d.was);if(TK.undo.length>60) TK.undo.shift();TK.redo=[]}mk6Hap('drop');tkCommit()} else tkRender()
  }
  // ---- library: tap adds at the yellow line, drag drops on a track ----
  // library: a tap adds a block, a swipe scrolls the list, and a long press (or a mouse drag) picks the channel up to drop on a track
  var TKLD=null;
  function tkLibDown(e){var it=e.target.closest('.tk-li[data-c]');if(!it||e.button>0) return;
    var c=+it.getAttribute('data-c'),x0=e.clientX,y0=e.clientY,gh=null,moved=false,touch=e.pointerType!=='mouse',tm=0;
    var lift=function(){if(gh) return;TKLD=true;try{it.setPointerCapture(e.pointerId)}catch(_){}
      gh=document.createElement('div');gh.className='tk-ghost';gh.style.background=tkCol(c);gh.textContent=tagOf(c);gh.style.left=x0+'px';gh.style.top=y0+'px';document.body.appendChild(gh);if(typeof mk6Hap==='function') mk6Hap('drag')};
    if(touch) tm=setTimeout(function(){if(!moved) lift()},350);
    var mv=function(ev){if(!gh){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<10) return;moved=true;if(touch) return;lift()}
      gh.style.left=ev.clientX+'px';gh.style.top=ev.clientY+'px'};
    var up=function(ev){clearTimeout(tm);TKLD=null;it.removeEventListener('pointermove',mv);it.removeEventListener('pointerup',up);it.removeEventListener('pointercancel',up);
      if(!gh){if(ev.type==='pointerup'&&!moved) tkAdd(c,TK.ph);return}
      gh.remove();var main=$('.tk-main',TK.el).getBoundingClientRect();
      if(ev.type==='pointerup'&&ev.clientX>=main.left&&ev.clientX<=main.right&&ev.clientY>=main.top&&ev.clientY<=main.bottom) tkAdd(c,r1(Math.max(0,tkTimeAt(ev.clientX))));
      else if(ev.type==='pointerup'&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<10) tkAdd(c,TK.ph)};
    it.addEventListener('pointermove',mv);it.addEventListener('pointerup',up);it.addEventListener('pointercancel',up);
  }
  // ---- a recording becomes a sequence (one block for each steady stretch on each channel) ----
  function recToTk(rec){
    var b=[],pts=rec.pts;
    for(var c=0;c<NMAX&&b.length<TK_MAXB;c++){
      var st=-1,sum=0,n=0;
      var close=function(endMs){if(st<0) return;var t=r1(st/1000),d=r1(Math.max(0.1,(endMs-st)/1000)),p=Math.round(sum/n/5)*5;if(p&&b.length<TK_MAXB) b.push({c:c,t:t,d:d,p:Math.max(-100,Math.min(100,p)),e:0,m:0});st=-1;sum=0;n=0};
      for(var i=0;i<pts.length;i++){var v=pts[i][c+1]||0,tm=pts[i][0];
        if(Math.abs(v)<5){close(tm);continue}
        if(st>=0&&Math.abs(v-sum/n)>15) close(tm);
        if(st<0) st=tm;sum+=v;n++}
      close(rec.dur);
    }
    var tk=cleanTk({b:b,z:null,mk:[]});
    // blocks shorter than a tenth of a second and rounding can touch: cleanTk keeps them in order without overlap
    return tk;
  }
  (function(){var btn=$('#recToSeq');if(!btn) return;
    btn.addEventListener('click',function(){var r=selectedRec();if(!r){toast('Pick a recording first.');return}
      if(C.seq.length>=MAX_SEQ){toast('Sequence list is full. Delete one first.');return}
      var tk=recToTk(r);if(!tk.b.length){toast('Nothing moved in this recording.');return}
      var n={id:uid(),name:String(r.name||'Recording').slice(0,24),loop:false,reps:1,speed:1,delay:0,tk:tk};
      C.seq.push(n);seqCur_=n.id;save();syncSeq();tkOpen();toast(tk.b.length+' blocks made from '+r.name+'.')})})();
  /* ---------- Dashboard: free-position widgets (separate layouts for landscape and portrait) ---------- */
  var DASH_OFF=false; // Exit leaves the dashboard until the phone is upright again
  window.addEventListener('resize',function(){if(DASH_OFF&&!dashLand()) DASH_OFF=false});
  function dashOn(){
    if(C.layout!=='board') return false;
    return dashSetMode()&&!DASH_OFF;
  }
  function dashSize(it){
    var k=it.k, wd=it.w===2, L=DG.k==='g';
    if(k==='j') return L?[12,16]:[16,18];
    if(k==='d') return L?[24,16]:[24,14];
    if(k==='s'||k==='m') return it.v?[6,16]:(L&&!wd?[16,6]:[24,6]);
    if(k==='t') return it.y==='dir'?(L?[18,6]:[24,6]):(L?(wd?[12,6]:[8,6]):[12,6]);
    if(k==='e') return [8,8];
    if(k==='w') return L?[18,7]:[24,7];
    if(k==='a') return L?[14,6]:[24,6];
    if(k==='y') return it.sc?(L?[18,12]:[24,12]):(L?[18,6]:[24,6]);
    if(k==='f') return L?[10,12]:[14,12];
    if(k==='i') return it.hz?(L?[16,7]:[24,7]):(L?[8,14]:[10,14]);
    if(k==='k') return L?[20,12]:[24,12];
    if(k==='n') return L?[10,12]:[14,12];
    if(k==='rs') return L?[10,12]:[14,12];
    if(k==='st') return L?[10,12]:[14,12];
    if(k==='xy') return L?[12,14]:[16,16];
    if(k==='cam') return L?[22,14]:[24,14];
    if(k==='pv') return L?[22,14]:[24,14]; // build 164: practice view, same size as the camera
    if(k==='xf') return L?[16,12]:[20,12];
    if(k==='ro') return L?[10,12]:[14,12];
    if(k==='ax') return L?[10,12]:[14,12];
    if(k==='sw') return L?[12,14]:[24,16];
    if(k==='tl') return L?[18,12]:[24,12];
    if(k==='lv') return L?[8,14]:[10,14];
    if(k==='dp') return L?[12,14]:[16,14];
    if(k==='g') return L?[24,6]:[24,7];
    if(k==='z') return L?[10,6]:[16,6];
    if(k==='lx') return ({mx:L?[10,12]:[14,12],eq:L?[12,12]:[16,12],ts:L?[12,6]:[16,6],gi:L?[14,7]:[20,7],lp:L?[16,((it.cs||[]).length>1?9:6)]:[16,10],tk:L?[22,6]:[24,5]})[it.t]||[12,6];
    if(k==='ps') return L?[9,12]:[12,12];
    return L?[8,6]:[12,6];
  }
  function dashHitsG(a,b){return a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]}
  function dashHits(it,g){return C.board.some(function(o){return o!==it&&o[DG.k]&&dashHitsG(o[DG.k],g)})}
  var DASH_TINY=0;
  function dashFind(it,f){
    var sz=dashSize(it), mn=dmin(it);
    if(DASH_TINY) mn=[Math.max(3,Math.round(mn[0]*DASH_TINY)),Math.max(3,Math.round(mn[1]*DASH_TINY))];
    var w0=Math.max(mn[0],Math.round(sz[0]*f)), h0=Math.max(mn[1],Math.round(sz[1]*f));
    if(it.k==='e'&&!dashHits(it,[DG.x-w0,DG.y-h0,w0,h0])) return [DG.x-w0,DG.y-h0,w0,h0];
    for(var shrink=0;shrink<12;shrink++){
      var w=Math.max(mn[0],w0-shrink*2), h=Math.max(mn[1],h0-shrink*2);
      for(var y=0;y<=DG.y-h;y++) for(var x=0;x<=DG.x-w;x++){
        var t=[x,y,w,h];
        if(!dashHits(it,t)) return t;
      }
      if(w===mn[0]&&h===mn[1]) break;
    }
    return null;
  }
  // Place widgets that have no position yet. Never overlap: if they do not fit,
  // try again with every new widget smaller and biggest first. Returns false if
  // some widget still could not get its own space.
  function dashAuto(){
    var list=C.board.filter(function(o){return !o[DG.k]});
    if(!list.length) return true;
    var byArea=list.slice().sort(function(a,b){
      if(a.k==='e'||b.k==='e') return (b.k==='e'?1:0)-(a.k==='e'?1:0);
      var A=dashSize(a),B=dashSize(b);return B[0]*B[1]-A[0]*A[1]});
    var tries=[[list,1],[byArea,1],[byArea,.85],[byArea,.7],[byArea,.55],[byArea,.4],[byArea,0],[byArea,0,.9],[byArea,0,.8],[byArea,0,.7],[byArea,0,.6],[byArea,0,.5],[byArea,0,.45]];
    var ok=false;
    for(var t=0;t<tries.length&&!ok;t++){
      DASH_TINY=tries[t][2]||0;
      list.forEach(function(o){delete o[DG.k]});
      var order=tries[t][0].slice().sort(function(a,b){return (b.k==='e'?1:0)-(a.k==='e'?1:0)});
      ok=true;
      for(var i=0;i<order.length;i++){var g=dashFind(order[i],tries[t][1]);if(!g){ok=false;break}order[i][DG.k]=g}
    }
    var usedTiny=DASH_TINY;DASH_TINY=0;
    if(ok&&usedTiny) toast('Many widgets, so some were made smaller. Remove one to make them bigger.',5000);
    if(!ok){
      list.forEach(function(o){if(!o[DG.k]){var mn=dmin(o);o[DG.k]=[0,0,mn[0],mn[1]]}});
      toast('Too many widgets to fit on the screen. Remove one.');
    }
    save();
    return ok;
  }
  function dashRefit(it){
    if(!it[DG.k]) return;
    var sz=dashSize(it), mn=dmin(it);
    var w=Math.max(mn[0],Math.min(sz[0],DG.x)), h=Math.max(mn[1],Math.min(sz[1],DG.y));
    var x=Math.min(it[DG.k][0],DG.x-w), y=Math.min(it[DG.k][1],DG.y-h), g=[x,y,w,h];
    if(!dashHits(it,g)){it[DG.k]=g;return}
    delete it[DG.k];dashAuto();
  }
  var DCELL={w:30,h:24,pw:720,ph:288};
  function dashCell(){
    var par=bdGrid.parentElement, pw=(par&&par.clientWidth)||window.innerWidth;
    var hd=document.querySelector('header'), top=hd?hd.getBoundingClientRect().bottom:0;
    DCELL.pw=Math.floor(pw);DCELL.ph=Math.floor(Math.max(150,window.innerHeight-top-12-(DG.k==='gp'?52:0)));
    DCELL.w=DCELL.pw/DG.x;DCELL.h=DCELL.ph/DG.y;
  }
  function dashStyle(el,g){
    // left-handed: the dashboard is mirrored (not while editing, so dragging still follows the finger)
    var gx=g[0];
    var x0=Math.round(gx*DCELL.w), x1=Math.round((gx+g[2])*DCELL.w), y0=Math.round(g[1]*DCELL.h), y1=Math.round((g[1]+g[3])*DCELL.h);
    el.style.left=x0+'px';el.style.top=y0+'px';el.style.width=(x1-x0)+'px';el.style.height=(y1-y0)+'px';
  }
  function dashFit(){
    var on=dashOn();
    document.documentElement.classList.toggle('dash',on);
    document.documentElement.classList.toggle('dash-l',on&&DG.k==='g');
    if(on){try{window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0}catch(_){}}
    if(!bdGrid) return;
    if(!on){var dbar0=$('#dashBar');if(dbar0) dbar0.style.top='';bdGrid.style.height='';bdGrid.style.width='';bdGrid.style.margin='';bdGrid.style.backgroundSize='';return}
    dashCell();
    var hdr=document.querySelector('header'), htop=hdr?hdr.getBoundingClientRect().bottom:51;
    var bt0=$('#btBtn'), dbar=$('#dashBar');
    if(dbar){var bq=bt0?bt0.getBoundingClientRect():null;if(DG.k==='gp') dbar.style.top=''; else dbar.style.top=(bq&&bq.height?Math.round(bq.top+bq.height/2-16):Math.max(0,Math.round((htop-3-32)/2)))+'px'}
    bdGrid.style.width=DCELL.pw+'px';bdGrid.style.height=DCELL.ph+'px';bdGrid.style.margin='0';
    bdGrid.style.backgroundSize=DCELL.w+'px '+DCELL.h+'px';
    bdW.forEach(function(w){if(w.el&&w.it&&w.it[DG.k]) dashStyle(w.el,w.it[DG.k])});
    if(typeof bdGrid.querySelectorAll!=='function') return;
    [].slice.call(bdGrid.querySelectorAll('.dw')).forEach(function(el){
      if(el.__rsz) el.__rsz();
      var hh=0, hd2=el.querySelector('.bdw-h');
      if(hd2) hh=hd2.offsetHeight+3;
      var ddt=el.querySelector('.dialdots');if(ddt&&el.querySelector('.pad')) hh+=ddt.offsetHeight+3;
      var aw=el.clientWidth-14, ah=el.clientHeight-10-hh;
      var esb=el.querySelector('.dw-es');
      if(esb){var es0=Math.max(20,Math.floor(Math.min(el.clientWidth,el.clientHeight)-4));esb.style.width=es0+'px';esb.style.height=es0+'px';esb.style.alignSelf='center'}
      var pads=[].slice.call(el.querySelectorAll('.pad'));
      if(pads.length){
        var sp=Math.max(30,Math.min(pads.length>1?(aw-42)/2:aw-18,ah-18));
        sp=Math.floor(sp);
        pads.forEach(function(q){q.style.width=sp+'px';q.style.height=sp+'px';q.style.marginTop=Math.max(0,Math.floor((ah-sp)/2))+'px';q.style.marginLeft=q.style.marginRight='0'});
      }
      var bv=el.querySelector('.bdv');
      if(bv){
        var inp=bv.firstChild, bh=Math.max(60,ah);
        bv.style.height=bh+'px';
        if(inp){
          inp.style.zoom='1';var tk=inp.offsetHeight||46;
          var kv=Math.max(window.innerHeight<340?0.6:1,Math.min(4,aw/tk,bh/(2.6*tk))), lw=bh/kv;
          inp.style.zoom=String(kv);inp.style.width=lw+'px';inp.style.marginLeft=(-lw/2)+'px';inp.style.marginTop=(-tk/2)+'px';
        }
      }else if(el.querySelector){
        var ct=el.querySelector(':scope > input[type=range], :scope > .tgl, :scope > .tgdir, :scope > .qbtn');
        if(ct){
          ct.style.zoom='1';ct.style.width='';
          var cb=ct.offsetHeight||44, isIn=ct.matches&&ct.matches('input'), mw=ct.classList.contains('tgdir')?230:170, kc=Math.max(window.innerHeight<340?0.6:1,Math.min(4,ah/cb,isIn?aw/(2.6*cb):aw/mw));
          ct.style.zoom=String(kc);ct.style.width=(aw/kc)+'px';
        }
      }
    });
  }
  function dashGuides(it,g){
    var old=bdGrid.querySelectorAll('.dguide');for(var i=0;i<old.length;i++) old[i].remove();
    if(!it||!g) return;
    var xs={},ys={};
    C.board.forEach(function(o){var h=o[DG.k];if(o===it||!h) return;
      [h[0],h[0]+h[2]].forEach(function(v){xs[v]=1});[h[1],h[1]+h[3]].forEach(function(v){ys[v]=1});
      xs['c'+(h[0]*2+h[2])]=h[0]+h[2]/2;ys['c'+(h[1]*2+h[3])]=h[1]+h[3]/2});
    var mine={x:[g[0],g[0]+g[2]],y:[g[1],g[1]+g[3]]}, cx=g[0]+g[2]/2, cy=g[1]+g[3]/2;
    function line(v,vert){var d=document.createElement('div');d.className='dguide '+(vert?'v':'h');
      if(vert){d.style.left=Math.round(v*DCELL.w)+'px'}else{d.style.top=Math.round(v*DCELL.h)+'px'}bdGrid.appendChild(d)}
    var done={};
    mine.x.forEach(function(v){if(xs[v]&&!done['x'+v]&&v>0&&v<DG.x){done['x'+v]=1;line(v,true)}});
    mine.y.forEach(function(v){if(ys[v]&&!done['y'+v]&&v>0&&v<DG.y){done['y'+v]=1;line(v,false)}});
    Object.keys(xs).forEach(function(k){if(k.charAt(0)==='c'&&xs[k]===cx&&!done['x'+cx]){done['x'+cx]=1;line(cx,true)}});
    Object.keys(ys).forEach(function(k){if(k.charAt(0)==='c'&&ys[k]===cy&&!done['y'+cy]){done['y'+cy]=1;line(cy,false)}});
  }
  function dashDrag(el,it){
    el.addEventListener('pointerdown',function(e){
      if(e.target.closest&&e.target.closest('.bdw-ed,.bdw-lbl,.bdw-chip.tap')) return;
      // a second finger on the same widget turns the drag into a pinch (resize in grid steps)
      var P=el.__pz||(el.__pz={pts:{},on:false,used:false});
      P.pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var pids=Object.keys(P.pts);
      if(pids.length>=2){if(!P.on&&pids.length===2) dashPinch(el,it,P,e);e.preventDefault();return}
      var mode=e.target.classList.contains('dw-rs')?'rs':'mv';
      var cw=DCELL.w, ch=DCELL.h;
      var g0=it[DG.k].slice(), g1=g0.slice(), sx=e.clientX, sy=e.clientY, pid=e.pointerId, mn=dmin(it);
      var grp=(mode==='mv'&&BD_SEL.length>1&&BD_SEL.indexOf(it)>=0)?BD_SEL.filter(function(o){return o[DG.k]}).map(function(o){
        var w0=null;bdW.forEach(function(w){if(w.it===o) w0=w});return {o:o,g0:o[DG.k].slice(),el:w0&&w0.el}}):null, gd=[0,0];
      function grpAt(dx,dy){
        var bad=false;grp.forEach(function(m){var n=[m.g0[0]+dx,m.g0[1]+dy,m.g0[2],m.g0[3]];
          if(n[0]<0||n[1]<0||n[0]+n[2]>DG.x||n[1]+n[3]>DG.y) bad=true;
          else if(C.board.some(function(o){return BD_SEL.indexOf(o)<0&&o[DG.k]&&dashHitsG(o[DG.k],n)})) bad=true});
        return !bad}
      var swT=null, swEl=null;
      try{el.setPointerCapture(pid)}catch(_){}
      el.classList.add('moving');
      var mv=function(ev){
        if(ev.pointerId!==pid||P.used) return;
        var dx=Math.round((ev.clientX-sx)/cw), dy=Math.round((ev.clientY-sy)/ch), n=g0.slice();
        if(grp){
          if(dx!==gd[0]||dy!==gd[1]){if(grpAt(dx,dy)) gd=[dx,dy];else if(grpAt(dx,gd[1])) gd=[dx,gd[1]];else if(grpAt(gd[0],dy)) gd=[gd[0],dy]}
          grp.forEach(function(m){if(m.el) dashStyle(m.el,[m.g0[0]+gd[0],m.g0[1]+gd[1],m.g0[2],m.g0[3]])});
          dashGuides(it,[g0[0]+gd[0],g0[1]+gd[1],g0[2],g0[3]]);return}
        if(mode==='mv'){n[0]=clamp(g0[0]+dx,0,DG.x-g0[2]);n[1]=clamp(g0[1]+dy,0,DG.y-g0[3])}
        else{n[2]=clamp(g0[2]+dx,mn[0],DG.x-g0[0]);n[3]=clamp(g0[3]+dy,mn[1],DG.y-g0[1])}
        // over another widget: drop here to swap places with it
        var st=null;
        if(mode==='mv'&&dashHits(it,n)){
          var br=el.parentNode.getBoundingClientRect(),gx=Math.floor((ev.clientX-br.left)/cw),gy=Math.floor((ev.clientY-br.top)/ch);
          C.board.forEach(function(o){var q=o[DG.k];if(o!==it&&q&&gx>=q[0]&&gx<q[0]+q[2]&&gy>=q[1]&&gy<q[1]+q[3]) st=o});
        }
        if(st!==swT){
          if(swEl) swEl.classList.remove('swapt');
          swT=st;swEl=null;
          if(swT){bdW.forEach(function(w){if(w.it===swT) swEl=w.el});if(swEl) swEl.classList.add('swapt');dialBuzz()}
        }
        if(swT){el.classList.add('swapping');dashStyle(el,n);dashGuides(null);return}
        el.classList.remove('swapping');
        if(dashHits(it,n)){
          var nx=n.slice();nx[1]=g1[1];nx[3]=g1[3];
          var ny=n.slice();ny[0]=g1[0];ny[2]=g1[2];
          if(!dashHits(it,nx)) n=nx; else if(!dashHits(it,ny)) n=ny; else n=g1.slice();
        }
        g1=n;dashStyle(el,n);dashGuides(it,n);
      };
      var up=function(ev){
        if(ev.pointerId!==pid) return;
        var tap=Math.hypot(ev.clientX-sx,ev.clientY-sy)<6;
        el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);
        el.classList.remove('moving','bad');
        delete P.pts[pid];
        if(P.used){if(!P.on){P.used=false;P.pts={}}dashGuides(null);return}
        dashGuides(null);
        if(tap&&ev.type==='pointerup'&&BD_SEL.length&&mode==='mv'){var si=BD_SEL.indexOf(it);if(si>=0){if(BD_SEL.length>1) BD_SEL.splice(si,1)}else BD_SEL.push(it);
          bdPick=it;bdPickAt=Date.now();syncBoard();toast(BD_SEL.length+' selected');return}
        if(tap&&ev.type==='pointerup'&&MSZ&&mode==='mv'){if(MSZ.src===it) matchEnd();else matchApply(it,el);return}
        if(tap&&ev.type==='pointerup'){bdPick=(bdPick===it&&mode==='mv')?null:it;bdPickAt=Date.now();syncBoard();return}
        if(grp){
          if(gd[0]||gd[1]){var snp=JSON.parse(JSON.stringify(C.board));grp.forEach(function(m){snp[C.board.indexOf(m.o)][DG.k]=m.g0.slice()});
            BD_UNDO.push({board:snp,msg:'Group move undone.'});if(BD_UNDO.length>20)BD_UNDO.shift();
            grp.forEach(function(m){m.o[DG.k]=[m.g0[0]+gd[0],m.g0[1]+gd[1],m.g0[2],m.g0[3]]});save()}
          syncBoard();return}
        if(bdPick!==it) bdPickAt=Date.now();
        bdPick=it;
        el.classList.remove('swapping');
        if(swT){
          var so=swT, sg=so[DG.k].slice(), mo=dmin(so);swT=null;if(swEl) swEl.classList.remove('swapt');swEl=null;
          if(ev.type==='pointerup'&&sg[2]>=mn[0]&&sg[3]>=mn[1]&&g0[2]>=mo[0]&&g0[3]>=mo[1]){
            var snap2=JSON.parse(JSON.stringify(C.board));snap2[C.board.indexOf(it)][DG.k]=g0.slice();
            BD_UNDO.push({board:snap2,msg:'Swap undone.'});if(BD_UNDO.length>20)BD_UNDO.shift();
            it[DG.k]=sg;so[DG.k]=g0.slice();save();syncBoard();feedback('ok');return}
          if(ev.type==='pointerup') toast('Too small to swap there.');
          dashStyle(el,g0);dashFit();return}
        if(dashHits(it,g1)){dashStyle(el,g0)}else if(g1.join()!==g0.join()){
          var snap=JSON.parse(JSON.stringify(C.board));snap[C.board.indexOf(it)][DG.k]=g0.slice();
          BD_UNDO.push({board:snap,msg:mode==='mv'?'Move undone.':'Size undone.'});if(BD_UNDO.length>20)BD_UNDO.shift();
          it[DG.k]=g1;save();syncBoard();return}
        dashFit();
      };
      el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
      e.preventDefault();
    });
  }
  // Match size: pick a widget, then tap others to give them its size (where there is room)
  var MSZ=null;
  function matchStart(it){
    MSZ={src:it};var b=document.getElementById('msBar');
    if(!b){b=document.createElement('div');b.id='msBar';b.setAttribute('role','status');b.innerHTML='<span class="ms-t"></span> <b></b><button class="btn" type="button"></button>';document.body.appendChild(b);
      b.querySelector('button').textContent='Done';b.querySelector('button').addEventListener('click',matchEnd)}
    b.querySelector('.ms-t').textContent='Tap widgets to give them this size:';b.querySelector('b').textContent=it[DG.k][2]+' \u00d7 '+it[DG.k][3];
    b.classList.add('on');document.documentElement.classList.add('matching');bdPick=it;bdPickAt=Date.now();syncBoard();
  }
  function matchEnd(){MSZ=null;var b=document.getElementById('msBar');if(b) b.classList.remove('on');document.documentElement.classList.remove('matching');if(typeof syncBoard==='function') syncBoard()}
  function matchApply(it,el){
    var s0=MSZ.src[DG.k], g=it[DG.k];if(!s0||!g) return;
    var w=s0[2], h=s0[3], mn=dmin(it);
    if(w<mn[0]||h<mn[1]){toast('Too small for this widget.');el.animate&&el.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:220});return}
    if(g[2]===w&&g[3]===h) return;
    var tries=[[g[0],g[1]],[g[0]+g[2]-w,g[1]],[g[0],g[1]+g[3]-h],[g[0]+g[2]-w,g[1]+g[3]-h],[Math.round(g[0]+g[2]/2-w/2),Math.round(g[1]+g[3]/2-h/2)]], n=null;
    tries.forEach(function(p){if(n) return;var q=[clamp(p[0],0,DG.x-w),clamp(p[1],0,DG.y-h),w,h];if(!dashHits(it,q)) n=q});
    if(!n){toast('No room for that size here.');dialBuzz();el.animate&&el.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:220});return}
    var snap=JSON.parse(JSON.stringify(C.board));
    BD_UNDO.push({board:snap,msg:'Size undone.'});if(BD_UNDO.length>20)BD_UNDO.shift();
    it[DG.k]=n;save();dialBuzz();syncBoard();
  }
  function dashPinch(el,it,P,e0){
    var ids=Object.keys(P.pts), a=P.pts[ids[0]], b=P.pts[ids[1]];
    var g0=it[DG.k].slice(), g1=g0.slice(), mn=dmin(it), d0x=Math.abs(a.x-b.x), d0y=Math.abs(a.y-b.y);
    P.on=true;P.used=true;
    try{el.setPointerCapture(e0.pointerId)}catch(_){}
    dashStyle(el,g0);dashGuides(null);el.classList.remove('moving');el.classList.add('pinch');
    var lab=document.createElement('div');lab.className='dw-psz';el.appendChild(lab);
    var show=function(g){lab.textContent=g[2]+' \u00d7 '+g[3]};show(g0);
    var mv=function(ev){
      if(!P.pts[ev.pointerId]) return;
      P.pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};
      var k=Object.keys(P.pts);if(k.length<2) return;
      var p=P.pts[k[0]], q=P.pts[k[1]];
      var w=clamp(g0[2]+Math.round((Math.abs(p.x-q.x)-d0x)/DCELL.w),mn[0],DG.x), h=clamp(g0[3]+Math.round((Math.abs(p.y-q.y)-d0y)/DCELL.h),mn[1],DG.y);
      var n=[clamp(Math.round(g0[0]+g0[2]/2-w/2),0,DG.x-w),clamp(Math.round(g0[1]+g0[3]/2-h/2),0,DG.y-h),w,h];
      if(n.join()===g1.join()) return;
      if(dashHits(it,n)){el.classList.add('bad');return}
      el.classList.remove('bad');g1=n;dashStyle(el,n);show(n);dialBuzz();
    };
    var end=function(ev){
      if(!P.pts[ev.pointerId]) return;
      delete P.pts[ev.pointerId];
      el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',end);el.removeEventListener('pointercancel',end);
      P.on=false;if(!Object.keys(P.pts).length) P.used=false;
      el.classList.remove('pinch','bad');lab.remove();
      if(g1.join()!==g0.join()){
        var snap=JSON.parse(JSON.stringify(C.board));snap[C.board.indexOf(it)][DG.k]=g0.slice();
        BD_UNDO.push({board:snap,msg:'Size undone.'});if(BD_UNDO.length>20)BD_UNDO.shift();
        it[DG.k]=g1;bdPick=it;bdPickAt=Date.now();save();syncBoard();
      }else dashStyle(el,g0);
    };
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  }
  function dashPlace(el,it){
    el.classList.add('dw');
    if(it.k==='e') el.classList.add('estopw');
    dashStyle(el,it[DG.k]);
    if(bdEditing){
      el.classList.add('dw-ed');if(it===bdPick) el.classList.add('sel');if(BD_SEL.indexOf(it)>=0) el.classList.add('gsel');
      var rs=document.createElement('div');rs.className='dw-rs';rs.setAttribute('aria-hidden','true');el.appendChild(rs);
      var rsz=function(){var m=Math.floor(Math.min(el.clientWidth,el.clientHeight)*0.42);rs.style.width=rs.style.height=Math.max(18,Math.min(44,m))+'px'};
      rsz();if(window.requestAnimationFrame) requestAnimationFrame(rsz);el.__rsz=rsz;
      dashDrag(el,it);
    }
  }
  function bdMove(it,d){
    var n=C.board.indexOf(it), m=n+d;if(n<0||m<0||m>=C.board.length) return;
    var t=C.board[n];C.board[n]=C.board[m];C.board[m]=t;save();syncBoard();
  }
  // ---- Edit mode pro: duplicate a widget, select several and move them together, TalkBack labels ----
  var BD_SEL=[];
  function bdChans(){var u={};C.board.forEach(function(o){['c','d','e','f','pc'].forEach(function(k){if(typeof o[k]==='number'&&o[k]>=0) u[o[k]]=1});if(Array.isArray(o.t)) o.t.forEach(function(z){u[z.c]=1})});return u}
  function bdDup(it){
    if(it.k==='e'){toast('There is only one emergency stop.');return}
    var q=C.board.indexOf(it);if(q<0) return;
    var cp=JSON.parse(JSON.stringify(it));Object.keys(cp).forEach(function(k){if(k.charAt(0)==='_') delete cp[k]});
    delete cp.g;delete cp.gp;delete cp.lbl;
    if(cp.k==='tl'){var tsrc=tlOf(it);if(!tsrc||C.tl.length>=MAX_TL){toast('Up to 10 timelines. Remove one first.');return}var tnew=JSON.parse(JSON.stringify(tsrc));tnew.id=uid();tnew.name=(tsrc.name+' 2').slice(0,20);C.tl.push(tnew);cp.tl=tnew.id}
    var moved=false;
    if(typeof cp.c==='number'&&cp.c>=0&&!(typeof cp.d==='number'&&cp.d>=0)&&!cp.t){
      var u=bdChans(),act=activeIdx(),pos=act.indexOf(it.c);
      for(var i=1;i<=act.length;i++){var c2=act[(pos+i+act.length)%act.length];if(c2!==it.c&&!u[c2]){cp.c=c2;moved=true;break}}
      if(moved&&typeof cp.pc==='number') delete cp.pc;
    }
    BD_UNDO.push({board:JSON.parse(JSON.stringify(C.board)),msg:'Copy undone.'});if(BD_UNDO.length>20) BD_UNDO.shift();
    C.board.splice(q+1,0,cp);
    if(dashOn()) dashAuto();
    bdPick=cp;bdPickAt=Date.now();save();syncBoard();feedback('success');
    toast(moved?'Copied to channel '+tagOf(cp.c)+'.':'Copied. The copy uses the same channel.');
  }
  function bdGroupTog(it){
    if(BD_SEL.length){BD_SEL=[];toast('Group cleared.')}
    else{BD_SEL=[it];toast('Tap other widgets to add them, then drag one to move them together.',4000)}
    syncBoard();
  }
  // ---- Change a widget's channels while editing: tap the channel chip (quick pop-over) or use the named list ----
  var CHKN={s:'Slider',j:'Joystick',d:'Double stick',l:'Light',b:'Turbo',t:'Toggle',m:'Mix',w:'Switch',a:'Auto-stop',y:'Ramp',f:'Meter',i:'Bar meter',k:'Graph',n:'Dial',g:'Gear',lv:'Lever',st:'Steering wheel',xy:'XY pad',xf:'Crossfader',ro:'Rotor',ax:'Motor axle',sw:'Swing angle',dp:'D-pad',lx:'LED widget'};
  function chName(o){return o.lbl||CHKN[o.k]||'Widget'}
  function chRoles(it){
    var k=it.k,tk=it.m==='tank';
    if(k==='m') return (Array.isArray(it.t)?it.t:[]).map(function(z,j){return {k:'t'+j,l:'Channel '+(j+1)}});
    if(k==='j') return tk?[{k:'c',l:'Left motor'},{k:'d',l:'Right motor',none:1}]:[{k:'c',l:'Up / down'},{k:'d',l:'Left / right',none:1}];
    if(k==='d') return tk?[{k:'c',l:'Left stick: left motor'},{k:'d',l:'Left stick: right motor',none:1},{k:'e',l:'Right stick: left motor'},{k:'f',l:'Right stick: right motor',none:1}]
      :[{k:'c',l:'Left stick: up / down'},{k:'d',l:'Left stick: left / right',none:1},{k:'e',l:'Right stick: up / down'},{k:'f',l:'Right stick: left / right',none:1}];
    if(k==='dp') return it.m==='car'?[{k:'c',l:'Drive'},{k:'d',l:'Steer',none:1}]:[{k:'c',l:'Left motor'},{k:'d',l:'Right motor',none:1}];
    if(k==='w') return [{k:'c',l:'Output A'},{k:'d',l:'Output B'}];
    if(k==='cam') return [{k:'c',l:'Speed (bar & number)'},{k:'d',l:'Steering (path lines)',none:true}];
    if(k==='xy') return it.m==='tank'?[{k:'c',l:'Left motor'},{k:'d',l:'Right motor'}]:[{k:'c',l:'X (left / right)'},{k:'d',l:'Y (up / down)'}];
    if(k==='xf') return [{k:'c',l:'Left side'},{k:'d',l:'Right side'}];
    if(k==='lx') return it.t==='tk'?[]:[{k:'c',l:'Channel'}];
    if(['s','l','b','t','a','y','f','i','k','n','g','lv','st','ro','ax','sw'].indexOf(k)>=0) return [{k:'c',l:k==='l'?'Light channel':k==='sw'?'Swing channel':'Channel'}];
    return [];
  }
  function chIsT(k){return /^t\d$/.test(k)}
  function chGet(it,k){if(chIsT(k)){var z=it.t[+k.charAt(1)];return z?z.c:-1}return typeof it[k]==='number'?it[k]:-1}
  function chPut(it,k,v){if(chIsT(k)){var j=+k.charAt(1);it.t[j].c=v;if(!j) it.c=v}else it[k]=v}
  function chOfIt(o){var u=[];['c','d','e','f','pc'].forEach(function(k){if(typeof o[k]==='number'&&o[k]>=0) u.push(o[k])});
    if(Array.isArray(o.cs)) o.cs.forEach(function(q){if(q>=0) u.push(q)});if(Array.isArray(o.t)) o.t.forEach(function(z){if(z&&typeof z.c==='number') u.push(z.c)});return u}
  function chUsers(v,me){var r=[];C.board.forEach(function(o){if(o!==me&&chOfIt(o).indexOf(v)>=0) r.push(chName(o))});return r}
  // the core change, no questions asked; false when it is not allowed
  function chSet(it,k,v){
    var old=chGet(it,k);if(v===old) return true;
    var R=chRoles(it),me=null,sib=null;
    R.forEach(function(r){if(r.k===k) me=r;else if(v>=0&&chGet(it,r.k)===v) sib=r});
    if(!me||(v<0&&!me.none)) return false;
    if(sib){if(old<0&&!sib.none){toast('Pick different channels.');return false}chPut(it,sib.k,old)}
    if(it.k==='sw'&&C.board.some(function(o){return o!==it&&o.k==='sw'&&o.c===v})){toast('This channel already has a swing angle widget.');return false}
    if(k==='c'&&old>=0&&v>=0){
      // same-hub extras (second channel, extra lines, LED steering) move to the new hub with the widget
      var dh=(Math.floor(v/PER)-Math.floor(old/PER))*PER;
      if(typeof it.pc==='number'){it.pc+=dh;if(it.pc===v||it.pc<0||it.pc>=NMAX){delete it.pc;delete it.pi}}
      if(Array.isArray(it.cs)){it.cs=it.cs.map(function(q){return q+dh}).filter(function(q){return q!==v&&q>=0&&q<NMAX});if(!it.cs.length) delete it.cs}
      if(it.k==='lx'&&typeof it.d==='number'){it.d+=dh;if(it.d===v||it.d<0||it.d>=NMAX) delete it.d}
    }
    chPut(it,k,v);
    if(v>=0&&it.k==='l'&&C.ch[v].kind!=='light'){C.ch[v].kind='light';syncChannel(v)}
    if(old>=0&&chOfIt(it).indexOf(old)<0) setT(old,0,false);
    if(it.k==='a') AUTOT[it.c]=0;
    return true;
  }
  function chShare(v,us,go){
    var old=document.getElementById('chShare');if(old) old.remove();
    var ov=document.createElement('div');ov.id='chShare';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox ch-sh';ov.appendChild(bx);
    bx.innerHTML='<h3><span class="ch-warn">'+icoSvg('alert')+'</span><span></span> <i class="bdw-chip"></i></h3><p class="note"><span></span> <b class="ch-u"></b></p><p class="note"></p><div class="gact"><button class="btn" type="button" data-a="x"></button><button class="btn" type="button" aria-pressed="true" data-a="go"></button></div>';
    var h=bx.querySelectorAll('h3 span');h[1].textContent='This channel is already used';bx.querySelector('h3 .bdw-chip').textContent=tagOf(v);
    var p=bx.querySelectorAll('p');p[0].querySelector('span').textContent='Also used by:';p[0].querySelector('.ch-u').textContent=us[0];if(us.length>1) p[0].appendChild(document.createTextNode(' +'+(us.length-1)));
    p[1].textContent='Both widgets will drive the same channel. The last one you touch wins.';
    bx.querySelector('[data-a=x]').textContent='Cancel';bx.querySelector('[data-a=go]').textContent='Share channel';
    bx.querySelector('[data-a=x]').addEventListener('click',function(){ov.remove()});
    bx.querySelector('[data-a=go]').addEventListener('click',function(){ov.remove();go()});
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);
  }
  function chApply(it,k,v,after){
    if(v===chGet(it,k)){if(after) after();return}
    var go=function(){
      var snap=JSON.parse(JSON.stringify(C.board));
      if(!chSet(it,k,v)) return;
      BD_UNDO.push({board:snap,msg:'Channel change undone.'});if(BD_UNDO.length>20) BD_UNDO.shift();
      save();syncBoard();feedback('ok');
      if(v>=0) toast(tagOf(v)+' · '+C.ch[v].name);
      if(after) after();
    };
    var us=v>=0?chUsers(v,it):[];
    if(us.length) chShare(v,us,go); else go();
  }
  function chMk(tag,txt,cls){var e=document.createElement(tag);if(txt) e.textContent=txt;if(cls) e.className=cls;return e}
  function chHubRow(slots,hub,fn){
    var hr=chMk('div','','chp-h');
    slots.forEach(function(s){var b=chMk('button','','btn');b.type='button';b.appendChild(chMk('span','Hub'));b.appendChild(document.createTextNode(' M'+(C.hubs[s]+1)));
      b.setAttribute('aria-pressed',String(s===hub));b.addEventListener('click',function(e){e.stopPropagation();fn(s)});hr.appendChild(b)});
    return hr;
  }
  // option 1: a small pop-over right under the chip
  function chPop(it,anchor,k0){
    var R=chRoles(it);if(!R.length) return;
    var old=document.getElementById('chPop');if(old) old.remove();
    var ov=chMk('div','','chpop-ov');ov.id='chPop';
    var bx=chMk('div','','chpop');bx.setAttribute('role','dialog');bx.setAttribute('aria-label','Change channel');ov.appendChild(bx);
    var rk=k0||R[0].k, slots=activeSlots(), c0=chGet(it,rk), hub=c0>=0?Math.floor(c0/PER):(slots[0]||0);
    if(slots.indexOf(hub)<0) slots=slots.concat([hub]);
    var close=function(){ov.remove()};
    function paint(){
      bx.innerHTML='';
      var role=R.filter(function(r){return r.k===rk})[0], cur=chGet(it,rk);
      if(R.length>1){
        var rr=chMk('div','','chp-r');
        R.forEach(function(r){var v=chGet(it,r.k),b=chMk('button','','btn');b.type='button';b.appendChild(chMk('span',r.l));b.appendChild(chMk('b',v>=0?tagOf(v):'–'));
          b.setAttribute('aria-pressed',String(r.k===rk));b.addEventListener('click',function(e){e.stopPropagation();rk=r.k;var c2=chGet(it,rk);if(c2>=0) hub=Math.floor(c2/PER);paint()});rr.appendChild(b)});
        bx.appendChild(rr);
      }else bx.appendChild(chMk('div',role.l,'chp-t'));
      if(slots.length>1) bx.appendChild(chHubRow(slots,hub,function(s){hub=s;paint()}));
      var g=chMk('div','','chp-g');
      for(var q=0;q<PER;q++)(function(i){
        var b=chMk('button','','btn');b.type='button';b.appendChild(chMk('b',L[q]));b.appendChild(chMk('small',C.ch[i].name));
        var us=chUsers(i,it);if(us.length) b.classList.add('used');
        b.setAttribute('aria-pressed',String(i===cur));b.setAttribute('aria-label',tagOf(i)+' · '+C.ch[i].name);
        b.addEventListener('click',function(e){e.stopPropagation();close();chApply(it,rk,i)});g.appendChild(b);
      })(hub*PER+q);
      bx.appendChild(g);
      var ft=chMk('div','','chp-f');
      if(role.none){var nb=chMk('button','None','btn');nb.type='button';nb.setAttribute('aria-pressed',String(cur<0));nb.addEventListener('click',function(e){e.stopPropagation();close();chApply(it,rk,-1)});ft.appendChild(nb)}
      ft.appendChild(chMk('span','● used by another widget','chp-k'));
      var lb=chMk('button','Names ›','btn chp-n');lb.type='button';lb.addEventListener('click',function(e){e.stopPropagation();close();chList(it,rk,function(v){chApply(it,rk,v)})});ft.appendChild(lb);
      bx.appendChild(ft);
    }
    paint();
    ov.addEventListener('pointerdown',function(e){if(e.target===ov){e.preventDefault();close()}});
    document.body.appendChild(ov);
    var r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:20,top:60,bottom:60},W=bx.offsetWidth,H=bx.offsetHeight,vw=window.innerWidth,vh=window.innerHeight;
    var x=Math.max(8,Math.min(vw-W-8,r.left-10)), y=r.bottom+8;if(y+H>vh-8) y=Math.max(8,r.top-H-8);
    bx.style.left=x+'px';bx.style.top=y+'px';
  }
  // option 3: the named list (channel names and which widget uses each one)
  function chList(it,rk,pick){
    var R=chRoles(it),role=R.filter(function(r){return r.k===rk})[0];if(!role) return;
    var old=document.getElementById('chList');if(old) old.remove();
    var ov=chMk('div','','gedit');ov.id='chList';
    var bx=chMk('div','','gbox chl');ov.appendChild(bx);
    var slots=activeSlots(), cur=chGet(it,rk), hub=cur>=0?Math.floor(cur/PER):(slots[0]||0);
    if(slots.indexOf(hub)<0) slots=slots.concat([hub]);
    function paint(){
      bx.innerHTML='';
      var h=chMk('h3');h.appendChild(chMk('span','Channels'));if(R.length>1||role.l!=='Channel'){h.appendChild(document.createTextNode(' · '));h.appendChild(chMk('span',role.l))}bx.appendChild(h);
      if(slots.length>1) bx.appendChild(chHubRow(slots,hub,function(s){hub=s;paint()}));
      var ls=chMk('div','','chl-l');
      var row=function(i){
        var b=chMk('button','','chl-r');b.type='button';
        b.appendChild(chMk('i',i>=0?tagOf(i):'–','bdw-chip'));b.appendChild(chMk('span',i>=0?C.ch[i].name:'None','chl-n'));
        var us=i>=0?chUsers(i,it):[],em=chMk('em','','chl-u');
        if(i===cur){em.appendChild(chMk('span','✓ this widget'));em.className='chl-u me';b.classList.add('me')}
        else if(us.length){em.appendChild(chMk('span',us[0]));if(us.length>1) em.appendChild(document.createTextNode(' +'+(us.length-1)));em.className='chl-u used'}
        else if(i>=0) em.appendChild(chMk('span','free'));
        b.appendChild(em);b.setAttribute('aria-pressed',String(i===cur));
        b.addEventListener('click',function(){ov.remove();if(i!==cur) pick(i)});ls.appendChild(b);
      };
      for(var q=0;q<PER;q++) row(hub*PER+q);
      if(role.none) row(-1);
      bx.appendChild(ls);
      bx.appendChild(chMk('p','Channel settings (name, reverse, limit) stay with each channel.','note'));
      var cn=chMk('button','Cancel','btn');cn.type='button';cn.addEventListener('click',function(){ov.remove()});bx.appendChild(cn);
    }
    paint();
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);
  }
  var KNAME={sw:'Swing angle',tl:'Timeline',s:'Slider',j:'Joystick',d:'Dual joystick',b:'Button',t:'Toggle',m:'Meter',f:'Arc meter',g:'Gear',lv:'Lever',st:'Steering wheel',e:'Emergency stop',xy:'XY pad',xf:'Crossfader',ro:'Rotor',ax:'Motor axle',a:'Light'};
  function bdA11y(el,it){
    var hs=el.querySelector('.bdw-h > span'), nm=(it.lbl)||(hs&&(hs.title||hs.textContent))||KNAME[it.k]||'Widget';
    if(it.lbl&&KNAME[it.k]) nm=it.lbl+', '+KNAME[it.k];
    if(typeof it.c==='number'&&it.c>=0&&C.ch[it.c]&&!/·/.test(nm)) nm+=', channel '+tagOf(it.c)+' '+C.ch[it.c].name;
    el.setAttribute('role','group');el.setAttribute('aria-label',nm);
    var sv0=el.querySelectorAll('svg');
    for(var i=0;i<sv0.length;i++){var g=sv0[i];if(g.getAttribute('aria-hidden')==='true'||g.closest('button')) continue;g.setAttribute('role','img');g.setAttribute('aria-label',nm)}
  }
  function bdToolbar(it){
    var ed=document.createElement('div');ed.className='bdw-ed';
    var dash=dashOn();
    // like the sideways board: only the widget you tapped shows its tools, as round buttons over its corner
    if(dash&&it!==bdPick){ed.classList.add('empty');return ed}
    var defs=dash?[]:[['◀','Move earlier',function(){bdMove(it,-1)}],['▶','Move later',function(){bdMove(it,1)}]];
    if(!dash&&it.k!=='d') defs.push([(it.w===2?'2':'1')+'\u00d7'+(it.h===2?'2':'1'),'Size',function(){
      var sz=(it.w===2?2:1)+'x'+(it.h===2?2:1), nx={'1x1':'2x1','2x1':'1x2','1x2':'2x2','2x2':'1x1'}[sz];
      it.w=+nx[0];if(nx[2]==='2') it.h=2; else delete it.h;save();syncBoard();toast('Size '+nx.replace('x','\u00d7'))}]);
    if(it.k==='s'||it.k==='m') defs.push(['\u2195','Vertical or horizontal',function(){it.v=!it.v;if(dashOn()) dashRefit(it);save();syncBoard()},!!it.v]);
    if(it.k==='s'||it.k==='j'||it.k==='d'||it.k==='m') defs.push(['0','Return to 0 on release',function(){
      it.hold=!it.hold;
      (it.t?it.t.map(function(z){return z.c}):[it.c,it.d,it.e,it.f]).forEach(function(q){if(q!==undefined&&q>=0) setT(q,0,false)});
      save();syncBoard();
    },!it.hold]);
    if(it.k==='d') defs.push(['\u2699','Joystick settings',function(){jcShow(it)}]);
    if(it.k==='tl') defs.push(['\u223F','Edit timeline',function(){tlEdit(it)}]);
    if(dashOn()&&it[DG.k]) defs.push(['\u25A3','Match size',function(){matchStart(it)}]);
    if(it.k==='g'||it.k==='lv') defs.push(['\u2699','Gear settings',function(){gearEdit(it)}]);
    else if(WSPEC[it.k]) defs.push(['\u2699','Widget settings',function(){wsEdit(it)}]);
    if(it.k!=='e') defs.push(['\u270E','Rename widget',function(e){bdRename(it,e.target.closest('.bdw-h'))}]);
    if(it.k!=='e') defs.push(['\u29C9','Duplicate',function(){bdDup(it)}]);
    if(dash) defs.push(['\u229E','Select several',function(){bdGroupTog(it)},BD_SEL.length>0]);
    defs.push(['\u2715','Remove',function(){var q=C.board.indexOf(it);if(q>=0){BD_UNDO.push({it:JSON.parse(JSON.stringify(it)),q:q});if(BD_UNDO.length>20)BD_UNDO.shift();C.board.splice(q,1)}save();syncBoard()}]);
    defs.forEach(function(d){
      var b=document.createElement('button');b.type='button';b.className='btn';var ik={'\u2699':'gear','\u270E':'pen','\u29C9':'copy','\u229E':'grid','\u2715':'x','\u223F':'wave','\u25A3':'size','\u2195':'updown'}[d[0]];if(ik) b.innerHTML=icoSvg(ik); else b.textContent=d[0];b.setAttribute('aria-label',d[1]);
      if(d.length>3) b.setAttribute('aria-pressed',String(d[3]));
      b.addEventListener('click',function(e){if(dashOn()&&Date.now()-bdPickAt<150){e.preventDefault();return}d[2](e)});ed.appendChild(b);
    });
    return ed;
  }
  function bdTrim(el,c){
    var bx=document.createElement('div');bx.className='bdw-trim';
    var m=document.createElement('button'),v=document.createElement('b'),p=document.createElement('button');
    m.type=p.type='button';m.className=p.className='trb';m.textContent='\u25C0';p.textContent='\u25B6';
    m.setAttribute('aria-label','Trim left');p.setAttribute('aria-label','Trim right');
    function show(){var t=C.ch[c].trim||0;v.textContent=t?((t>0?'+':'')+t):'0';v.className=t?'on':''}
    function bump(d){var t=Math.max(-20,Math.min(20,(C.ch[c].trim||0)+d));if(t===(C.ch[c].trim||0)) return;C.ch[c].trim=t;show();noteInput();feedback('dial');clearTimeout(bx._sv);bx._sv=setTimeout(save,600)}
    m.addEventListener('click',function(e){e.stopPropagation();bump(-1)});p.addEventListener('click',function(e){e.stopPropagation();bump(1)});
    v.addEventListener('click',function(e){e.stopPropagation();if(C.ch[c].trim){C.ch[c].trim=0;show();save();toast('Trim reset to 0.')}});
    v.setAttribute('title','Trim · tap to reset');
    bx.appendChild(m);bx.appendChild(v);bx.appendChild(p);el.appendChild(bx);show();
  }
  function bdRename(it,head){
    if(!head||head.querySelector('.bdw-lbl')) return;
    var inp=document.createElement('input');inp.type='text';inp.className='bdw-lbl txt';inp.maxLength=20;
    inp.placeholder='Widget name (empty = default)';inp.setAttribute('aria-label','Widget name');inp.autocomplete='off';
    inp.value=it.lbl||'';head.appendChild(inp);
    var done=false;
    function fin(save){
      if(done) return;done=true;
      if(save){var v=inp.value.replace(/\s+/g,' ').trim().slice(0,20);if(v) it.lbl=v; else delete it.lbl;save_();}
      syncBoard();
    }
    function save_(){save()}
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();fin(true)}else if(e.key==='Escape'){e.preventDefault();fin(false)}});
    inp.addEventListener('blur',function(){fin(true)});
    inp.addEventListener('pointerdown',function(e){e.stopPropagation()});
    setTimeout(function(){try{inp.focus();inp.select()}catch(_){}},0);
  }
  var BDHI={pv:'<path d="M9 5h8.5a1 1 0 010 7h-11a1 1 0 000 7H15" /><circle cx="18" cy="19" r="3" /><circle cx="6" cy="5" r="3" />',ds:'<path d="M15.6 2.7a10 10 0 1 0 5.7 5.7" /><circle cx="12" cy="12" r="2" /><path d="M13.4 10.6 19 5" />',tm:'<line x1="10" x2="14" y1="2" y2="2" /><line x1="12" x2="15" y1="14" y2="11" /><circle cx="12" cy="14" r="8" />',cam:'<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" /><rect x="2" y="6" width="14" height="12" rx="2" />'};
  function bdHead(el,text,it,withOut){
    if(!text&&!bdEditing&&!withOut) return null;
    var head=document.createElement('div');head.className='bdw-h';
    var CRs=it?chRoles(it):[];
    var mkChip=function(t){var c0=document.createElement('i');c0.className='bdw-chip';c0.textContent=t;
      if(CRs.length){c0.classList.add('tap');c0.setAttribute('role','button');c0.setAttribute('aria-label','Change channel');
        c0.addEventListener('pointerdown',function(e){e.stopPropagation()});c0.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();chPop(it,c0)})}
      return c0};
    var nm=document.createElement('span');nm.textContent=(it&&it.lbl)||text||'';if(it&&it.lbl) nm.title=text||'';
    else if(text&&CRs.length&&!/^Camera/.test(text)){
      // build 158: no widget type in the title ("LED meter · A1 · Left wheel" shows the A1 chip and "Left wheel");
      // two-channel widgets show both channel names. The full text stays as the tooltip
      var cv=[];CRs.forEach(function(r){var v=chGet(it,r.k);if(v>=0&&cv.indexOf(v)<0) cv.push(v)});
      if(cv.length){nm.title=text;nm.textContent='';nm.appendChild(mkChip(tagOf(cv[0])+(cv.length>1?'+':'')));
        nm.appendChild(document.createTextNode(cv.map(function(v){return (C.ch[v]||{}).name||tagOf(v)}).join(' / ')))}
    }
    else if(text&&(!CRs.length||/^Camera/.test(text))){
      // build 161: widgets without a channel show a small icon chip in place of their type name
      var ik=/^Dial selector/.test(text)?'ds':/^Session timer/.test(text)?'tm':/^Camera/.test(text)?'cam':/^Practice view/.test(text)?'pv':'';
      if(ik){nm.title=text;nm.textContent='';var ci=mkChip('');ci.classList.add('bdw-ico');ci.setAttribute('aria-label',text);ci.setAttribute('role','img');ci.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+BDHI[ik]+'</svg>';nm.appendChild(ci)
        // a dial selector names the hub it works on (Hub 1, Hub 2, Hub 3)
        if(ik==='ds'&&it){var hn=(it.hb||0)+1;nm.appendChild(document.createTextNode('Hub '+hn));nm.title=text+' · Hub '+hn}}
    }
    if(!nm.querySelector('.bdw-chip')&&text&&!(it&&it.lbl)){
      // "Dial · A · Left wheel" becomes a channel chip plus the channel name; the full text stays as the tooltip
      var cm=/^(?:(.+?)\s\u00b7\s)?((?:M\d)?[A-F])\s\u00b7\s(.+)$/.exec(text);
      if(cm){nm.title=text;nm.textContent='';nm.appendChild(mkChip(cm[2]));nm.appendChild(document.createTextNode(cm[3]))}
    }
    // every widget with channels gets a chip; tapping it opens the channel pop-over, while editing or driving
    if(CRs.length&&!nm.querySelector('.bdw-chip')){var tg=CRs.map(function(r){return chGet(it,r.k)}).filter(function(v){return v>=0}).map(tagOf);if(tg.length) nm.insertBefore(mkChip(tg[0]+(tg.length>1?'+':'')),nm.firstChild)}
    head.appendChild(nm);
    var out=null;
    // upright board: the tools sit on the widget itself (not dimmed with its title when no hub is connected)
    if(bdEditing) (dashOn()?head:el).appendChild(bdToolbar(it));
    else if(withOut){out=document.createElement('output');out.textContent='0';head.appendChild(out)}
    if(!bdEditing&&it&&window.mk6WInfoBind) window.mk6WInfoBind(head,it,text);
    el.appendChild(head);
    return out;
  }
  // fingers on the screen: the board is rebuilt only when none is down, so a switch never freezes a control being held
  var GPD={},GPEND=false;
  window.addEventListener('pointerdown',function(e){GPD[e.pointerId]=1},true);
  var gpUp=function(e){delete GPD[e.pointerId];if(GPEND&&!Object.keys(GPD).length){GPEND=false;syncBoard()}};
  window.addEventListener('pointerup',gpUp,true);window.addEventListener('pointercancel',gpUp,true);
  function bdRebuild(){if(Object.keys(GPD).length) GPEND=true; else syncBoard()}
  // Stick, XY pad and D-pad: "Swipe to other pairs" - swipe sideways on the card (not on the control) to move the
  // widget to the next pair of channels; the dots show which pair it drives
  function swPairs(el,it,ctl){
    var ch=activeIdx(),prs=[];
    for(var q=0;q<ch.length;q+=2) prs.push([ch[q],ch[q+1]===undefined?-1:ch[q+1]]);
    var cur=-1;prs.forEach(function(pr,qi){if(pr[0]===it.c) cur=qi});
    if(!it.sw||prs.length<2||cur<0) return;
    var dg=document.createElement('div');dg.className='dialdots';
    prs.forEach(function(pr,qi){var di=document.createElement('i');if(qi===cur) di.className='on';di.title=tagOf(pr[0])+(pr[1]>=0?'+'+tagOf(pr[1]):'');if(qi>0&&((pr[0]/PER)|0)!==((prs[qi-1][0]/PER)|0)) di.style.marginLeft='6px';dg.appendChild(di)});
    el.appendChild(dg);
    var sx=null,sy=0;el.style.touchAction='pan-y';
    el.addEventListener('pointerdown',function(e){if(bdEditing||(e.target.closest&&e.target.closest(ctl))){sx=null;return}sx=e.clientX;sy=e.clientY});
    el.addEventListener('pointerup',function(e){
      if(sx===null) return;var dx=e.clientX-sx,dy=e.clientY-sy;sx=null;
      if(Math.abs(dx)>36&&Math.abs(dx)>1.6*Math.abs(dy)&&!S.estop&&!S.play){
        if([it.c,it.d].some(function(c){return c>=0&&Math.abs(rt.t[c]||0)>1})&&!it.hold&&!it.hd) return;
        var nx=(cur+(dx<0?1:prs.length-1))%prs.length,np=prs[nx];
        CRZ.skip=true;[it.c,it.d].forEach(function(c){if(c>=0){delete CRZ.v[c];setT(c,0,false)}});CRZ.skip=false;
        it.c=np[0];it.d=np[1];BD_SL={it:it,d:dx<0?1:-1};save();feedback('ok');bdRebuild();
      }
    });
    el.addEventListener('pointercancel',function(){sx=null});
  }
  // XY pad: the pair dots sit just under the pad's bottom LED rail, wherever the pad is drawn in its card
  function xyDots(w){var el=w.el,dg=el&&el.__xyd,sg=el&&el.querySelector('svg.xwv');if(!dg||!sg||!el.isConnected) return;
    var eb=el.getBoundingClientRect(),b=sg.getBoundingClientRect(),k=Math.min(b.width/300,b.height/260),bot=w.it.nr?222:236;
    var y=b.top-eb.top-el.clientTop+(b.height-260*k)/2+bot*k+4,key=Math.round(y)+','+Math.round(eb.width);
    if(dg.__k!==key){dg.__k=key;dg.style.top=Math.round(y)+'px'}}
  // ---- Camera widget: the phone's camera as a live view on the board. It never drives a motor: it only reads
  // the speed and steering channels of the other widgets for its HUD (LED rail, readout, path lines).
  var CAM={st:null,face:'',q:0,starting:null,track:null,torch:false,zoom:1,rec:null,recT0:0,chunks:[],mime:'',lastSeen:0,err:''};
  function camStop(){
    if(CAM.rec){try{CAM.rec.stop()}catch(_){}}
    if(CAM.st){try{CAM.st.getTracks().forEach(function(t){t.stop()})}catch(_){}}
    CAM.st=null;CAM.track=null;CAM.torch=false;CAM.zoom=1;CAM.face='';CAM.q=0;
    [].forEach.call(document.querySelectorAll('video.camv'),function(v){try{v.srcObject=null}catch(_){}});
    document.documentElement.classList.remove('cam-live');
    [].forEach.call(document.querySelectorAll('.bdw.camw'),function(el){if(el.__camIdle) el.__camIdle()});
  }
  function camGet(face,q){
    if(CAM.st&&CAM.face===face&&CAM.q===q) return Promise.resolve(CAM.st);
    if(CAM.starting) return CAM.starting;
    if(CAM.rec) return CAM.st?Promise.resolve(CAM.st):Promise.reject(new Error('busy'));
    camStop();
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('nocam'));
    var h=q||720;
    CAM.starting=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:face},width:{ideal:Math.round(h*16/9)},height:{ideal:h}}}).then(function(st){
      CAM.starting=null;CAM.st=st;CAM.face=face;CAM.q=q;document.documentElement.classList.add('cam-live');CAM.track=st.getVideoTracks()[0]||null;CAM.err='';return st},
      function(e){CAM.starting=null;CAM.err=(e&&e.name)||'error';mk6Err('Camera',e);throw e});
    return CAM.starting;
  }
  function camCaps(){try{return (CAM.track&&CAM.track.getCapabilities)?CAM.track.getCapabilities():{}}catch(_){return {}}}
  // the camera stays on only while a Camera widget is on screen and the app is in front
  setInterval(function(){
    if(!CAM.st){
      // back on a page with a Camera widget: start it again
      if(!document.hidden&&!CAM.starting&&!bdEditing) [].forEach.call(document.querySelectorAll('.bdw.camw'),function(el){var v=el.querySelector('video.camv')||document.querySelector('.cam-fsl video.camv');if(v&&!v.srcObject&&el.__camStart&&!el.__camErr&&camCan(el)) el.__camStart()});
      return;
    }
    // the camera stays on only while its picture is on screen: off at once on another page or while editing
    var on=!bdEditing&&!document.hidden&&!(typeof V2!=='undefined'&&V2&&V2.v!=='drive')&&[].some.call(document.querySelectorAll('video.camv'),function(v){return v.isConnected&&v.offsetParent!==null&&v.srcObject===CAM.st});
    if(on) CAM.lastSeen=Date.now(); else if(!CAM.rec) camStop();
  },700);
  document.addEventListener('visibilitychange',function(){if(document.hidden){CAM.tapOn=false;camStop()} else setTimeout(camWake,300)});
  // the camera may start only for a widget that is really on screen, on the Drive page, not while editing
  function camCan(el){return (!el.__ts||CAM.tapOn)&&!bdEditing&&!document.hidden&&el.isConnected&&el.offsetParent!==null&&!(typeof V2!=='undefined'&&V2&&V2.v!=='drive')}
  function camWake(){[].forEach.call(document.querySelectorAll('.bdw.camw'),function(el){if(el.__camStart&&camCan(el)) el.__camStart()})}
  function camName(ext){var d=new Date(),p=function(n){return (n<10?'0':'')+n};return 'MK6_'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'.'+ext}
  // saves to the phone's gallery (Pictures/MK6, Movies/MK6) through the app, in pieces; in a browser it downloads
  function camSave(blob,name,mime,done){
    if(!NB||!NB.mediaBegin){try{var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);done(true)}catch(_){done(false)}return}
    var id=0;try{id=NB.mediaBegin(name,mime)}catch(e){id=0;mk6Err('Gallery save',e)}
    if(!id){done(false);return}
    var CH=393216,off=0;
    (function next(){
      if(off>=blob.size){var ok=false;try{ok=NB.mediaEnd(id,true)}catch(_){}done(!!ok);return}
      var fr=new FileReader();fr.onload=function(){var b=String(fr.result),k=b.indexOf(',');var ok=false;try{ok=NB.mediaChunk(id,b.slice(k+1))}catch(_){}
        if(!ok){try{NB.mediaEnd(id,false)}catch(_){}done(false);return}off+=CH;setTimeout(next,0)};
      fr.onerror=function(){try{NB.mediaEnd(id,false)}catch(_){}done(false)};
      fr.readAsDataURL(blob.slice(off,off+CH));
    })();
  }
  function camRecStart(){
    if(!CAM.st||CAM.rec||typeof MediaRecorder==='undefined'){if(typeof MediaRecorder==='undefined') toast('Recording is not supported on this phone.');return}
    var types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'],mt='';
    for(var q=0;q<types.length;q++){try{if(MediaRecorder.isTypeSupported(types[q])){mt=types[q];break}}catch(_){}}
    try{CAM.rec=new MediaRecorder(CAM.st,mt?{mimeType:mt,videoBitsPerSecond:4000000}:{})}catch(e){CAM.rec=null;toast('Recording is not supported on this phone.');return}
    CAM.mime=(CAM.rec.mimeType||mt||'video/webm').split(';')[0];CAM.chunks=[];CAM.recT0=Date.now();
    CAM.rec.ondataavailable=function(e){if(e.data&&e.data.size) CAM.chunks.push(e.data)};
    CAM.rec.onstop=function(){var b=new Blob(CAM.chunks,{type:CAM.mime}),mime=CAM.mime;CAM.chunks=[];CAM.rec=null;
      if(!b.size){toast('Nothing was recorded.');return}
      toast('Saving video…');camSave(b,camName(mime==='video/mp4'?'mp4':'webm'),mime,function(ok){toast(ok?'Video saved to the gallery (Movies/MK6).':'The video could not be saved.')})};
    try{CAM.rec.start(1000);feedback('ok')}catch(_){CAM.rec=null;toast('Recording is not supported on this phone.')}
  }
  function camRecStop(){if(CAM.rec){try{CAM.rec.stop()}catch(_){CAM.rec=null}}}
  function camShot(v){
    if(!v||!v.videoWidth){toast('The camera is not ready yet.');return}
    var c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;
    try{c.getContext('2d').drawImage(v,0,0)}catch(_){toast('The photo could not be taken.');return}
    feedback('ok');
    c.toBlob(function(b){if(!b){toast('The photo could not be taken.');return}camSave(b,camName('jpg'),'image/jpeg',function(ok){toast(ok?'Photo saved to the gallery (Pictures/MK6).':'The photo could not be saved.')})},'image/jpeg',.92);
  }
  function camBuild(el,it){
    el.classList.add('camw');
    var box=document.createElement('div');box.className='camx'+(it.ct?' fit':'');
    var v=document.createElement('video');v.className='camv';v.muted=true;v.autoplay=true;v.setAttribute('playsinline','');v.setAttribute('muted','');
    var NS='http://www.w3.org/2000/svg',hud=document.createElementNS(NS,'svg');hud.setAttribute('class','camhud');hud.setAttribute('viewBox','0 0 400 225');hud.setAttribute('preserveAspectRatio','none');
    var full=!it.hu,offH=it.hu===2;
    hud.innerHTML=(full?'<g class="cx" stroke="#ffd84a" stroke-width="1.4" fill="none" opacity=".85" vector-effect="non-scaling-stroke"><path d="M188 112h-10M212 112h10M200 100v-8M200 124v8" vector-effect="non-scaling-stroke"/><circle cx="200" cy="112" r="5" vector-effect="non-scaling-stroke"/></g>':'')+
      ((!offH&&!it.np&&it.d>=0)?'<g class="pth" fill="none" stroke="rgba(255,216,74,.8)" stroke-width="2.4" stroke-linecap="round"><path vector-effect="non-scaling-stroke"/><path vector-effect="non-scaling-stroke"/></g>':'');
    var msg=document.createElement('div');msg.className='cam-msg';msg.textContent='Starting the camera…';
    var rec=document.createElement('div');rec.className='cam-rec';rec.hidden=true;rec.innerHTML='<i></i><b>REC 00:00</b>';
    var rail=null,RN=14;
    if(full){rail=document.createElement('div');rail.className='cam-rail';for(var q=0;q<RN;q++) rail.appendChild(document.createElement('i'))}
    var rd=null;
    if(!offH){rd=document.createElement('div');rd.className='cam-rd'}
    var col=document.createElement('div');col.className='cam-btns';
    var mkB=function(t,lab,fn){var b=document.createElement('button');b.type='button';b.className='cam-b';b.innerHTML=CAMI[t]?camI(t):t;b.setAttribute('aria-label',lab);
      b.addEventListener('pointerdown',function(e){e.stopPropagation()});b.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();fn(b)});col.appendChild(b);return b};
    // full screen: the picture moves into a layer above the whole app (bars included), and comes back on exit
    var fsL=null;
    var fsWatch=function(){if(!fsL) return;if(!el.isConnected||el.offsetParent===null){setFs(false);return}setTimeout(fsWatch,500)};
    var setFs=function(on){
      if(on&&!fsL){fsL=document.createElement('div');fsL.className='cam-fsl';document.body.appendChild(fsL);fsL.appendChild(box);setTimeout(fsWatch,500)}
      else if(!on&&fsL){el.appendChild(box);fsL.remove();fsL=null}
      document.documentElement.classList.toggle('cam-fs',!!fsL);
      bFs.innerHTML=camI(fsL?'fx':'fs');bFs.setAttribute('aria-label',fsL?'Exit full screen':'Full screen')};
    var bFs=mkB('fs','Full screen',function(){setFs(!fsL)});
    el.__ts=!!it.ts;
    if(it.ts) mkB('voff','Turn the camera off',function(){CAM.tapOn=false;if(fsL) setFs(false);if(CAM.rec) camRecStop();camStop()});
    var bTo=mkB('tof','Torch',function(b){var cp=camCaps();if(!CAM.track||!cp.torch){toast('This camera has no torch.');return}
      var on=!CAM.torch;CAM.track.applyConstraints({advanced:[{torch:on}]}).then(function(){CAM.torch=on;b.classList.toggle('on',on);b.innerHTML=camI(on?'ton':'tof')},function(){toast('This camera has no torch.')})});
    var bZm=mkB('1×','Zoom',function(b){var z=CAM.zoom>=2?1:2,cp=camCaps();
      var apply=function(){CAM.zoom=z;b.textContent=z+'×';v.style.transform=(cp.zoom||z===1)?'':'scale('+z+')'};
      if(CAM.track&&cp.zoom&&cp.zoom.max>=cp.zoom.min*z){CAM.track.applyConstraints({advanced:[{zoom:cp.zoom.min*z}]}).then(apply,function(){cp={};apply()})} else {cp={};apply()}});
    var bRec=null;
    if(!it.nr){
      bRec=mkB('rec','Record video',function(b){if(CAM.rec) camRecStop(); else camRecStart()});
      mkB('cam','Take a photo',function(){camShot(v)});
    }
    box.appendChild(v);box.appendChild(hud);box.appendChild(msg);box.appendChild(rec);if(rail) box.appendChild(rail);if(rd) box.appendChild(rd);box.appendChild(col);
    el.appendChild(box);
    if(CAM.torch){bTo.classList.add('on');bTo.innerHTML=camI('ton')}if(CAM.zoom>1){bZm.textContent=CAM.zoom+'×'}
    var face=it.fr?'user':'environment',q=+it.q||720;
    var start=function(){el.__camErr=0;msg.hidden=false;msg.textContent='Starting the camera…';
      camGet(face,q).then(function(st){if(!v.isConnected) return;if(v.srcObject!==st) v.srcObject=st;var pr=v.play&&v.play();if(pr&&pr.catch) pr.catch(function(){});msg.hidden=true;CAM.lastSeen=Date.now()},
        function(e){el.__camErr=1;if(!v.isConnected) return;var n=e&&e.name;msg.textContent=n==='NotAllowedError'||n==='SecurityError'?'Camera not allowed. Allow the camera for MK6 Console in the phone’s settings, then tap here.':n==='NotFoundError'||(e&&e.message==='nocam')?'No camera found on this phone.':'The camera could not start. Tap to try again.';
          if(n==='NotFoundError'||(e&&e.message==='nocam')){var nt=msg.textContent;msg.innerHTML='<span class="cam-tapi">'+camI('voff')+'</span><span></span>';msg.lastChild.textContent=nt}})};
    el.__camStart=start;
    // shown while the camera is off: with "When I tap it" the picture waits for a tap
    el.__camIdle=function(){if(CAM.st) return;msg.hidden=false;msg.classList.toggle('tap',!!it.ts&&!bdEditing);
      msg.innerHTML=bdEditing?'Camera (off while editing)':it.ts?'<span class="cam-tapi">'+camI('von')+'</span><span>Tap to start the camera</span>':'Camera (off)'};
    msg.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;if(it.ts) CAM.tapOn=true;start()});
    if(bdEditing||it.ts&&!CAM.tapOn) el.__camIdle(); else setTimeout(function(){if(camCan(el)) start(); else el.__camIdle()},0);
    var lastP='',lastR='',lastRec='';
    var upd=function(){
      if(!el.isConnected) return;
      var sp=it.c>=0?(rt.t[it.c]||0):0,sr=it.d>=0?(rt.t[it.d]||0):0;
      if(rail){var L=rail.children,h=RN,qn=Math.round(Math.abs(sp)/100*h);for(var j=0;j<h;j++){var f=j<qn?(sp<0?PAL.b:(j/h<.6?PAL.g:j/h<.85?PAL.o:PAL.r)):'rgba(200,205,215,.25)';if(L[h-1-j].__f!==f){L[h-1-j].__f=f;L[h-1-j].style.background=f}}}
      if(rd&&!(it.c>=0)){if(!rd.hidden) rd.hidden=true}
      else if(rd){if(rd.hidden) rd.hidden=false;var t='<span style="color:'+pcolOf(tagOf(it.c))+'">'+L1(it.c)+'</span> '+camEsc(C.ch[it.c]?C.ch[it.c].name:'')+' <b>'+fmt(Math.round(sp))+'</b>'+(it.d>=0?'<i>|</i><span style="color:'+pcolOf(tagOf(it.d))+'">'+L1(it.d)+'</span> '+camEsc(C.ch[it.d]?C.ch[it.d].name:'')+' <b>'+fmt(Math.round(sr))+'</b>':'');if(t!==lastR){lastR=t;rd.innerHTML=t}}
      var pg=hud.querySelector('.pth');
      if(pg){var k=Math.round(sr)/100,sh=-k*60,pd=['M140 225 Q'+(146+sh*.35)+' 172 '+(176+sh)+' 132','M260 225 Q'+(254+sh*.35)+' 172 '+(224+sh)+' 132'].join('|');
        if(pd!==lastP){lastP=pd;var ps=pg.children,pp=pd.split('|');ps[0].setAttribute('d',pp[0]);ps[1].setAttribute('d',pp[1])}}
      var rs=CAM.rec?Math.floor((Date.now()-CAM.recT0)/1000):-1;
      if(String(rs)!==lastRec){lastRec=String(rs);rec.hidden=rs<0;if(rs>=0) rec.querySelector('b').textContent='REC '+(rs/60<10?'0':'')+Math.floor(rs/60)+':'+(rs%60<10?'0':'')+(rs%60);if(bRec){bRec.classList.toggle('on',rs>=0);bRec.innerHTML=camI(rs>=0?'stop':'rec')}}
      requestAnimationFrame(upd)};
    requestAnimationFrame(upd);
  }
  // Google Material Symbols (Rounded, filled; Apache License 2.0)
  var CAMI={"von": "<path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\" /><rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\" />", "voff": "<path d=\"M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196\" /><path d=\"M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2\" /><path d=\"m2 2 20 20\" />", "fs": "<path d=\"M8 3H5a2 2 0 0 0-2 2v3\" /><path d=\"M21 8V5a2 2 0 0 0-2-2h-3\" /><path d=\"M3 16v3a2 2 0 0 0 2 2h3\" /><path d=\"M16 21h3a2 2 0 0 0 2-2v-3\" />", "fx": "<path d=\"M8 3v3a2 2 0 0 1-2 2H3\" /><path d=\"M21 8h-3a2 2 0 0 1-2-2V3\" /><path d=\"M3 16h3a2 2 0 0 1 2 2v3\" /><path d=\"M16 21v-3a2 2 0 0 1 2-2h3\" />", "ton": "<path d=\"M12 13v1\" /><path d=\"M17 2a1 1 0 0 1 1 1v4a3 3 0 0 1-.6 1.8l-.6.8A4 4 0 0 0 16 12v8a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-8a4 4 0 0 0-.8-2.4l-.6-.8A3 3 0 0 1 6 7V3a1 1 0 0 1 1-1z\" /><path d=\"M6 6h12\" />", "tof": "<path d=\"M11.652 6H18\" /><path d=\"M12 13v1\" /><path d=\"M16 16v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-8a4 4 0 0 0-.8-2.4l-.6-.8A3 3 0 0 1 6 7V6\" /><path d=\"m2 2 20 20\" /><path d=\"M7.649 2H17a1 1 0 0 1 1 1v4a3 3 0 0 1-.6 1.8l-.6.8a4 4 0 0 0-.55 1.007\" />", "rec": "<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"12\" cy=\"12\" r=\"10\" />", "stop": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />", "cam": "<path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" /><circle cx=\"12\" cy=\"13\" r=\"3\" />"};
  function camI(k){return '<svg class="lu" viewBox="0 0 24 24" aria-hidden="true">'+CAMI[k]+'</svg>'}
  function L1(i){return tagOf(i)}
  function camEsc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  // a channel muted on a Levels (EQ) widget stays muted only while that widget is on the board, so a mute is never hidden
  function muteTidy(){
    var eq={};(C.board||[]).forEach(function(it){if(it.k==='lx'&&it.t==='eq'){eq[it.c]=1;(it.cs||[]).forEach(function(q){eq[q]=1})}});
    Object.keys(MUTE).forEach(function(k){if(!eq[k]) delete MUTE[k]});
  }
  function syncBoard(){if(window.mk6GpMapBoard) try{window.mk6GpMapBoard()}catch(_){}
    window.__bdGen=(window.__bdGen||0)+1;
    muteTidy();
    if(MSZ&&(!bdEditing||!dashOn()||C.board.indexOf(MSZ.src)<0)){MSZ=null;var msb=document.getElementById('msBar');if(msb) msb.classList.remove('on');document.documentElement.classList.remove('matching')}
    if(!bdGrid||!C.board) return;
    SWC=null;
    bdFill();
    bdGrid.innerHTML='';bdW=[];BD_PADS=[];BD_GP=[];
    var dash0=dashOn();
    bdEditor.hidden=dash0?!(bdEditing&&dashAdd):!bdEditing;
    $('#dbAdd').hidden=!bdEditing;
    $('#dbBack').hidden=!BD_UNDO.length;
    $('#dbTpl').hidden=!bdEditing;
    $('#dbTidy').hidden=!(bdEditing&&dash0);
    var dm=$('#dbModel');if(dm){dm.hidden=bdEditing;dm.innerHTML='';store.profiles.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=p.label||p.name;dm.appendChild(o)});dm.value=store.active}
    $('#dbAdd').setAttribute('aria-pressed',String(dashAdd&&bdEditing));
    if(!bdEditing) bdPick=null;
    BD_SEL=bdEditing?BD_SEL.filter(function(o){return C.board.indexOf(o)>=0}):[];
    bdEditPaint();
    var dash=dashOn();
    if(dash){dashAuto();dashCell();
      // arc meters from older builds (old default 14x10) become the same size as the dial and wheel (10x12)
      if(DG.k==='g'){var mig=false;C.board.forEach(function(o){
        if(o.k==='f'&&o.g&&o.g[2]===14&&o.g[3]===10){var t=[o.g[0],o.g[1],10,12];if(t[1]+12<=DG.y&&!dashHits(o,t)){o.g=t;mig=true}}});
        if(mig) save()}
    }
    bdGrid.classList.toggle('editing',dash&&bdEditing);
    $('#dbEdit').setAttribute('aria-pressed',String(bdEditing));
    (function(){var de=$('#dbEdit'),bl=de.querySelector('.db-bl');if(bl) bl.textContent=bdEditing?'Done':'Edit'; else de.textContent=bdEditing?'Done':'Edit';de.classList.toggle('db-txt',!!bdEditing)})();
    var tiltTaken=false;
    C.board.forEach(function(it){
      var el=document.createElement('div');
      el.className='bdw'+((it.w===2||it.k==='d')&&!dash?' w2':'')+(it.h===2&&!dash?' h2':'')+(bdEditing?' editing':'');
      el.setAttribute('data-k',it.k);if(it.k==='e') el.classList.add('v2-es');
      if(typeof it.c==='number'&&it.c>=0) el.setAttribute('data-c',it.c);if(typeof it.d==='number'&&it.d>=0) el.setAttribute('data-d',it.d);
      var w={it:it,drag:false,out:null,rng:null};
      if(it.k==='e'){
        var eb=document.createElement('button');eb.type='button';eb.className='dw-es';eb.setAttribute('aria-label','Emergency stop');
        eb.addEventListener('click',function(){setEstop(!S.estop)});
        el.appendChild(eb);w.es=eb;
        if(bdEditing) el.appendChild(bdToolbar(it));
      }else if(it.k==='j'){
        if(!isActive(it.c)||(it.d>=0&&!isActive(it.d))) return;
        el.classList.add('padw');
        bdHead(el,(it.m==='tank'?'Tank':'Stick')+' · '+tagOf(it.c)+(it.d>=0?'+'+tagOf(it.d):''),it,false);
        var tp=C.tilt.all||!tiltTaken;tiltTaken=true;
        el.appendChild(bdPad(it.c,it.d,it.m,it.hold,tp,it));
        if(BD_SL&&BD_SL.it===it){el.classList.add(BD_SL.d>0?'slL':'slR');BD_SL=null}
        var jpad=el.querySelector('.pad');if(it.ng&&jpad) jpad.classList.add('nog');
        swPairs(el,it,'.pad');
      }else if(it.k==='d'){
        var all=[it.c,it.d,it.e,it.f];
        for(var q=0;q<4;q++) if(all[q]>=0&&!isActive(all[q])) return;
        bdHead(el,'Double stick',it,false);
        var pr=document.createElement('div');pr.className='bd-pads';
        var tpd=C.tilt.all||!tiltTaken;tiltTaken=true;
        pr.appendChild(bdPad(it.c,it.d,it.m,it.hold,tpd,it));pr.appendChild(bdPad(it.e,it.f,it.m,it.hold,!!C.tilt.all,it));
        el.appendChild(pr);
      }else if(it.k==='l'){
        var lc=it.c;
        if(!isActive(lc)) return;
        w.out=bdHead(el,'Light · '+tagOf(lc),it,true);
        var lb=document.createElement('button');lb.type='button';lb.className='qbtn lbtn';
        lb.addEventListener('click',function(){
          noteInput();if(S.estop||S.play) return;
          if(C.ch[lc].kind!=='light'){C.ch[lc].kind='light';save();syncChannel(lc)}
          // One tap = next mode: Off, Low, Medium, Full, Slow blink, Off
          var md=lightMode(lc), nx=(md+1)%LMODES.length, L=LMODES[nx];
          var bl=L.blink?'slow':'off';
          if(C.ch[lc].blink!==bl){C.ch[lc].blink=bl;if(refs[lc]&&refs[lc].ltBl) refs[lc].ltBl.value=bl;save()}
          setT(lc,L.v,false);
        });
        (function(){
          var lt=0,lpDone=false;
          function lpClose(){var m=document.getElementById('lpMenu');if(m)m.remove()}
          function lpOpen(){
            lpClose();lpDone=true;
            var m=document.createElement('div');m.id='lpMenu';m.className='lpmenu';
            [['Slow blink',100,'slow'],['Fast blink',100,'fast'],['Pulse',100,'pulse'],['Hazard',100,'hazard'],['Light settings\u2026',0,null]].forEach(function(o){
              var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=o[0];
              b.addEventListener('click',function(){
                if(!o[2]){lpClose();wsEdit(it);return}
                if(S.estop||S.play){lpClose();return}
                if(C.ch[lc].kind!=='light'){C.ch[lc].kind='light';syncChannel(lc)}
                C.ch[lc].blink=o[2];if(refs[lc]&&refs[lc].ltBl) refs[lc].ltBl.value=o[2];save();
                setT(lc,o[1],false);lpClose();feedback('ok');
              });
              m.appendChild(b);
            });
            var r=lb.getBoundingClientRect();
            document.body.appendChild(m);
            var mh=m.offsetHeight,mw=m.offsetWidth;
            m.style.left=Math.max(6,Math.min(innerWidth-mw-6,r.left+r.width/2-mw/2))+'px';
            m.style.top=Math.max(6,Math.min(innerHeight-mh-6,r.top))+'px';
            setTimeout(function(){document.addEventListener('pointerdown',function f(e){if(!m.contains(e.target)){lpClose();document.removeEventListener('pointerdown',f,true)}},true)},0);
          }
          lb.addEventListener('pointerdown',function(){lpDone=false;clearTimeout(lt);lt=setTimeout(lpOpen,500)});
          ['pointerup','pointercancel','pointerleave'].forEach(function(ev){lb.addEventListener(ev,function(){clearTimeout(lt)})});
          lb.addEventListener('contextmenu',function(e){e.preventDefault()});
          lb.addEventListener('click',function(e){if(lpDone){e.stopImmediatePropagation();lpDone=false}},true);
        })();
        el.appendChild(lb);w.lb=lb;
        var lvl=document.createElement('div');lvl.className='lvl';lvl.setAttribute('aria-hidden','true');
        for(var li=0;li<4;li++){var lq=document.createElement('i');lvl.appendChild(lq)}
        lb.appendChild(lvl);w.lvl=lvl;
      }else if(it.k==='b'){
        var bc=it.c;
        if(!isActive(bc)) return;
        bdHead(el,tagOf(bc)+' · '+C.ch[bc].name,it,false);
        var tbn=document.createElement('button');tbn.type='button';tbn.className='qbtn turbo';
        var bt=it.bt||(it.lock?'t':''),TBL={'':'TURBO',t:'TOGGLE',p:'',a:'ACCEL'};
        var tsp=document.createElement('span');tsp.textContent=TBL[bt];tbn.appendChild(tsp);
        if(bt){var tch=document.createElement('i');tch.className='bt-chip';tch.textContent={t:'TOGGLE',p:'PINGPONG',a:'ACCEL'}[bt];var hh=el.querySelector('.bdw-h');if(hh) hh.appendChild(tch)}
        var tdown=false, tprev=0, tp=it.p||100;
        var tpress=function(){
          if(tdown||S.estop||S.play) return;
          tdown=true;noteInput();tprev=rt.t[bc];S.turbo[bc]=true;tbn.classList.add('on');
          setT(bc,tprev<0?-tp:tp,false);
        };
        var tlift=function(){
          if(!tdown) return;
          tdown=false;tbn.classList.remove('on');
          setT(bc,tprev,false);S.turbo[bc]=false;
        };
        // PingPong: each press goes forward → stop → reverse → stop, read from the channel so an E-Stop restarts it cleanly
        var ppDir=1,ppPaint=function(){var v=rt.t[bc];tsp.textContent=v>0?'▶ FWD':v<0?'◀ REV':'■ STOP';tbn.classList.toggle('on',v!==0)};
        // Accelerator: holding raises the power at a steady rate, letting go lowers it (or keeps it)
        var acc=null,accGo=function(){
          if(acc) return;var last=performance.now();
          acc=setInterval(function(){
            if(!tbn.isConnected||S.estop||S.play){clearInterval(acc);acc=null;tbn.style.removeProperty('--acc');tbn.classList.remove('on');return}
            var now=performance.now(),dt=Math.min(.2,(now-last)/1000);last=now;var v=rt.t[bc],sg=tprev<0?-1:1,ar=it.ar||1,af=it.af===undefined?1:it.af;
            if(tdown) v=sg*Math.min(tp,Math.abs(v)+tp/ar*dt);
            else if(af>0) v=Math.abs(v)<=tp/af*dt?0:v-Math.sign(v)*tp/af*dt;
            setT(bc,Math.round(v),false);tbn.style.setProperty('--acc',(Math.abs(v)/100*100).toFixed(0)+'%');tbn.classList.toggle('on',v!==0);
            if(!tdown&&(v===0||af===0)){clearInterval(acc);acc=null;if(v===0) tbn.style.removeProperty('--acc')}
          },40)};
        if(bt==='p') ppPaint();
        tbn.addEventListener('pointerdown',function(e){
          e.preventDefault();try{tbn.setPointerCapture(e.pointerId)}catch(_){}
          if(S.estop||S.play) return;
          if(bt==='p'){noteInput();var v=rt.t[bc];if(v>0){setT(bc,0,false);ppDir=-1}else if(v<0){setT(bc,0,false);ppDir=1}else setT(bc,ppDir*tp,false);ppPaint();feedback('tap');return}
          if(bt==='a'){noteInput();if(!tdown){tdown=true;tprev=rt.t[bc]<0?-1:1;tbn.classList.add('on');accGo()}return}
          if(bt==='t'&&tdown){if(S.estop||rt.t[bc]===0){tdown=false;tbn.classList.remove('on');S.turbo[bc]=false}else{tlift();return}}
          tpress();
        });
        ['pointerup','pointercancel','lostpointercapture','blur'].forEach(function(ev){tbn.addEventListener(ev,function(){
          if(bt==='a'){if(tdown){tdown=false;accGo()}return}
          if(bt!=='t'&&bt!=='p') tlift()})});
        tbn.addEventListener('contextmenu',function(e){e.preventDefault()});
        if(bt==='p') w.pp=ppPaint;
        el.appendChild(tbn);
      }else if(it.k==='w'){
        var wc=it.c, wd=it.d;
        if(!isActive(wc)||!isActive(wd)) return;
        bdHead(el,'Switch \u00b7 '+tagOf(wc)+' / '+tagOf(wd),it,false);
        var sp=document.createElement('div');sp.className='spdt';
        var la=document.createElement('span');la.className='spl a';la.textContent=tagOf(wc)+'\n'+C.ch[wc].name;
        var lb2=document.createElement('span');lb2.className='spl b';lb2.textContent=tagOf(wd)+'\n'+C.ch[wd].name;
        var sw=document.createElement('button');sw.type='button';sw.className='spsw';sw.setAttribute('role','switch');sw.setAttribute('aria-label','Switch '+tagOf(wc)+' or '+tagOf(wd));
        var kn=document.createElement('i');sw.appendChild(kn);
        var spSet=function(pos){
          noteInput();if(S.estop||S.play) return;
          var pw=it.p||100;
          setT(wc,pos==='a'?(it.ra?-pw:pw):0,false);
          setT(wd,pos==='b'?(it.rb?-pw:pw):0,false);
          feedback('ok');
        };
        var spPos=function(){return rt.t[wc]!==0&&rt.t[wd]===0?'a':(rt.t[wd]!==0&&rt.t[wc]===0?'b':'')};
        sw.addEventListener('click',function(e){
          var r=sw.getBoundingClientRect(), side=(e.clientX-r.left)<r.width/2?'a':'b', cur=spPos();
          if(e.detail===0) side=cur==='a'?'b':'a';
          if(side===cur) spSet(it.mid?'':side); else spSet(side);
        });
        sp.appendChild(la);sp.appendChild(sw);sp.appendChild(lb2);el.appendChild(sp);
        w.spdt={it:it,sw:sw,la:la,lb:lb2,kn:kn,pos:spPos,set:spSet};
      }else if(it.k==='a'){
        var ac=it.c;
        if(!isActive(ac)) return;
        bdHead(el,'Auto-stop \u00b7 '+tagOf(ac)+' \u00b7 '+C.ch[ac].name,it,false);
        var ab=document.createElement('button');ab.type='button';ab.className='sesst';
        var at=document.createElement('b');var as=document.createElement('small');ab.appendChild(at);ab.appendChild(as);
        ab.addEventListener('click',function(){var o=[5,10,20,30,60];it.s=o[(o.indexOf(it.s)+1)%o.length];AUTOT[ac]=0;save();paintBoard()});
        el.appendChild(ab);w.auto={t:at,s:as,it:it};
      }else if(it.k==='y'){
        var yc=it.c;
        if(!isActive(yc)) return;
        w.out=bdHead(el,'Ramp \u00b7 '+tagOf(yc)+' \u00b7 '+C.ch[yc].name+' \u00b7 '+(it.p||50)+'% \u00b7 '+it.d+'s',it,true);
        var ybs=dirRow(el,w,it,function(dir){
          delete RAMP[yc];
          if(dir===0){delete RAMPLAST[yc];setT(yc,0,false);return}
          RAMP[yc]={t0:performance.now(),from:rt.t[yc],to:wOut(it,dir*(it.p||50)),d:it.d};RAMPLAST[yc]={to:RAMP[yc].to,d:it.d,s:HCNT[yc]||0};
        });
        w.yr={c:yc,bs:ybs,it:it};
        // build 161: target power and ramp time as two chips (tap = settings) and a progress bar while it runs
        var yrc=document.createElement('div');yrc.className='yr-chips';
        yrc.innerHTML='<button type="button" class="yr-chip" data-k="p"><svg viewBox="0 0 24 24"><path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z" /></svg><span></span></button><button type="button" class="yr-chip" data-k="d"><svg viewBox="0 0 24 24"><line x1="10" x2="14" y1="2" y2="2" /><line x1="12" x2="15" y1="14" y2="11" /><circle cx="12" cy="14" r="8" /></svg><span></span></button>';
        yrc.querySelector('[data-k=p] span').textContent=(it.p||50)+'%';yrc.querySelector('[data-k=d] span').textContent=it.d+' s';
        Array.prototype.forEach.call(yrc.querySelectorAll('.yr-chip'),function(b){b.addEventListener('pointerdown',function(e){e.stopPropagation()});b.addEventListener('click',function(e){e.stopPropagation();wsEdit(it)})});
        var yhd=el.querySelector('.bdw-h');if(yhd){var yo=yhd.querySelector('output');yhd.insertBefore(yrc,yo||null)} else el.appendChild(yrc);
        var ybar=document.createElement('div');ybar.className='yr-bar';ybar.hidden=true;ybar.innerHTML='<i></i>';el.appendChild(ybar);w.yr.bar=ybar;w.yr.el=el;el.classList.add('yrw');
        if(it.sc) w.yr.m=meterBuild(el,{k:'k',c:yc});
      }else if(it.k==='f'||it.k==='i'||it.k==='k'){
        var mtc=it.c;
        if(!isActive(mtc)) return;
        var mhd=bdHead(el,(it.k==='f'?(it.nd?'Tachometer':'Arc meter'):it.k==='i'?'LED meter':'Scope')+' \u00b7 '+tagOf(mtc)+' \u00b7 '+C.ch[mtc].name,it,it.k==='i');
        el.classList.add('mtrw');if(it.k==='i'&&it.hz) el.classList.add('hzw');
        w.mtr=meterBuild(el,it);w.mtr.hd=mhd;
      }else if(it.k==='n'){
        var nc=it.c;
        if(!isActive(nc)) return;
        w.out=bdHead(el,'Dial \u00b7 '+tagOf(nc)+' \u00b7 '+C.ch[nc].name,it,true);
        var nw=document.createElement('div');nw.className='dialw';
        var nbx=document.createElement('div');nbx.className='dialbox';
        var nsv=document.createElementNS('http://www.w3.org/2000/svg','svg');nsv.setAttribute('viewBox','0 0 100 100');nsv.setAttribute('aria-hidden','true');
        var NSEG=28,nstep=270/NSEG,nsg=[];
        var npt=function(r,a){a=a*Math.PI/180;return (50+r*Math.sin(a)).toFixed(2)+' '+(50-r*Math.cos(a)).toFixed(2)};
        for(var nj=0;nj<NSEG;nj++){
          var na1=-135+nj*nstep+.6,na2=-135+(nj+1)*nstep-.6,nse=document.createElementNS('http://www.w3.org/2000/svg','path');
          nse.setAttribute('d','M'+npt(49,na1)+'A49 49 0 0 1 '+npt(49,na2)+'L'+npt(42,na2)+'A42 42 0 0 0 '+npt(42,na1)+'Z');
          nse.setAttribute('fill','rgba(150,160,175,.32)');nsv.appendChild(nse);nsg.push({e:nse,v:it.ow?(nj+.5)/NSEG*100:(-135+(nj+.5)*nstep)/135*100,f:''});
        }
        nbx.appendChild(nsv);
        var nk=document.createElement('div');nk.className='dialk';nk.setAttribute('role','slider');nk.setAttribute('aria-valuemin',it.ow?'0':'-100');nk.setAttribute('aria-valuemax','100');
        var ni=document.createElement('i');nk.appendChild(ni);
        // The dial only turns relative to where it is now: touching it never jumps to another value,
        // and it stops at the ends (0 and 100) instead of wrapping round.
        var nAng=0,nLa=0;
        var nPtr=function(e){var rc=nk.getBoundingClientRect();return Math.atan2(e.clientX-(rc.left+rc.width/2),-(e.clientY-(rc.top+rc.height/2)))*180/Math.PI};
        var nCur=function(){var cv=wIn(it,rt.t[nc]);if(it.ow&&cv<0) cv=0;return it.ow?-135+cv/100*270:cv/100*135};
        var nset=function(e){
          var a=nPtr(e),d=a-nLa;nLa=a;
          if(d>180) d-=360;else if(d<-180) d+=360;
          // fine turning: one full turn of the finger moves the value 50%
          if(it.fn) d*=it.ow?.375:.1875;
          nAng=Math.max(-135,Math.min(135,nAng+d));
          noteInput();delete RAMP[nc];
          var nraw=it.ow?(nAng+135)/270*100:nAng/135*100,dstep=it.fn?Math.round(nraw):Math.round(nraw/5)*5;
          if(Math.round(dstep/5)!==w.dbz){w.dbz=Math.round(dstep/5);dialBuzz()}
          if(dstep!==w.dlast){w.dlast=dstep;setT(nc,wOut(it,dstep),false)}
        };
        var nT=0,nX=0,nY=0,nPend=false,nLong=false;
        nk.addEventListener('pointerdown',function(e){
          if(S.estop||S.play) return;
          e.preventDefault();try{nk.setPointerCapture(e.pointerId)}catch(_){}
          nX=e.clientX;nY=e.clientY;nPend=true;nLong=false;w.dlast=wIn(it,rt.t[nc]);w.dbz=Math.round(w.dlast/5);nAng=nCur();nLa=nPtr(e);clearTimeout(nT);nk.classList.add('holding');
          nT=setTimeout(function(){
            if(!nPend) return;
            nPend=false;nLong=true;noteInput();nk.classList.remove('holding');nk.classList.add('pop');setTimeout(function(){nk.classList.remove('pop')},250);
            var rp=RAMP[nc],cv=wIn(it,rt.t[nc]),off=rp?rp.to!==0:cv!==0;
            var rd=it.rt===undefined?3:it.rt,tg=off?0:wOut(it,it.ow?Math.abs(w.dlv||50):(w.dlv||50));
            if(off&&!rp&&cv!==0) w.dlv=cv;
            if(rd>0) RAMP[nc]={t0:performance.now(),from:rt.t[nc],to:tg,d:rd};
            else{delete RAMP[nc];setT(nc,tg,false)}
            feedback('hold');
          },800);
        });
        nk.addEventListener('pointermove',function(e){
          if(nPend&&Math.hypot(e.clientX-nX,e.clientY-nY)>6){nPend=false;clearTimeout(nT);w.drag=true;nk.classList.remove('holding')}
          if(w.drag&&!nLong) nset(e);
        });
        ['pointerup','pointercancel'].forEach(function(ev){nk.addEventListener(ev,function(e){
          clearTimeout(nT);nk.classList.remove('holding');
          // a short tap on the middle of the knob sets the dial to 0 (a long press still switches on/off)
          if(ev==='pointerup'&&nPend&&it.tz!==0&&!S.estop&&!S.play){
            var zr=nk.getBoundingClientRect();
            if(Math.hypot(nX-(zr.left+zr.width/2),nY-(zr.top+zr.height/2))<zr.width*.2){
              var zc=wIn(it,rt.t[nc]);if(zc!==0) w.dlv=zc;
              noteInput();delete RAMP[nc];setT(nc,0,false);dialBuzz();
              nk.classList.add('pop');setTimeout(function(){nk.classList.remove('pop')},250);
            }
          }
          // double tap anywhere on the knob: glide back to 0 in 0.2 s
          if(ev==='pointerup'&&nPend&&!S.estop&&!S.play){
            var nnow=Date.now();
            if(w.ntap&&nnow-w.ntap<350){w.ntap=0;var zc2=wIn(it,rt.t[nc]);if(zc2!==0) w.dlv=zc2;noteInput();RAMP[nc]={t0:performance.now(),from:rt.t[nc],to:0,d:0.2};dialBuzz();
              nk.classList.add('pop');setTimeout(function(){nk.classList.remove('pop')},250)}
            else w.ntap=nnow;
          }
          nPend=false;nLong=false;w.drag=false;
        })});
        nk.addEventListener('contextmenu',function(e){e.preventDefault()});
        nbx.appendChild(nk);nw.appendChild(nbx);el.appendChild(nw);w.dial={c:nc,k:nk,i:ni,sg:nsg,lv:null};
        var nchs=activeIdx();
        if(it.sw&&nchs.length>1){
          // Swipe sideways on the card (outside the knob) to move the dial to the next channel.
          var ndg=document.createElement('div');ndg.className='dialdots';
          nchs.forEach(function(q){var di=document.createElement('i');if(q===nc) di.className='on';ndg.appendChild(di)});
          if(nchs.length>8) ndg.style.gap='2px';el.appendChild(ndg);
          var nsx=null,nsy=0;el.style.touchAction='pan-y';
          el.addEventListener('pointerdown',function(e){if(bdEditing||nk.contains(e.target)){nsx=null;return}nsx=e.clientX;nsy=e.clientY});
          el.addEventListener('pointerup',function(e){
            if(nsx===null) return;var dx=e.clientX-nsx,dy=e.clientY-nsy;nsx=null;
            if(Math.abs(dx)>36&&Math.abs(dx)>1.6*Math.abs(dy)){var q=nchs.indexOf(nc);it.c=nchs[(q+(dx<0?1:nchs.length-1))%nchs.length];save();syncBoard();feedback('ok')}
          });
          el.addEventListener('pointercancel',function(){nsx=null});
        }
      }else if(it.k==='rs'){
        var rsn=it.ns||6,rsb=(it.hb||0)*PER;
        w.out=bdHead(el,'Dial selector',it,true);
        var rw=document.createElement('div');rw.className='dialw';
        var rbx=document.createElement('div');rbx.className='dialbox';
        var rsv=document.createElementNS('http://www.w3.org/2000/svg','svg');rsv.setAttribute('viewBox','0 0 100 100');rsv.setAttribute('aria-hidden','true');
        var rdots=[],rang=function(i){return rsn===1?0:-135+i*270/(rsn-1)};
        var rch=function(i){return rsb+i};
        var rpt=function(r,a){a=a*Math.PI/180;return [50+r*Math.sin(a),50-r*Math.cos(a)]};
        for(var ri=0;ri<rsn;ri++){
          var rp0=rpt(46,rang(ri)),rg=document.createElementNS('http://www.w3.org/2000/svg','g');
          var rh=document.createElementNS('http://www.w3.org/2000/svg','circle');rh.setAttribute('cx',rp0[0]);rh.setAttribute('cy',rp0[1]);rh.setAttribute('r',5);rh.setAttribute('fill',PAL.r);rh.setAttribute('opacity','0');
          var rc0=document.createElementNS('http://www.w3.org/2000/svg','circle');rc0.setAttribute('cx',rp0[0]);rc0.setAttribute('cy',rp0[1]);rc0.setAttribute('r',2.2);rc0.setAttribute('fill',PAL.r);rc0.setAttribute('opacity','.3');
          rg.appendChild(rh);rg.appendChild(rc0);rsv.appendChild(rg);rdots.push({c:rc0,h:rh,st:-1});
        }
        rbx.appendChild(rsv);
        var rk=document.createElement('div');rk.className='dialk';rk.setAttribute('role','slider');rk.setAttribute('aria-valuemin','1');rk.setAttribute('aria-valuemax',String(rsn));
        var rik=document.createElement('i');rk.appendChild(rik);
        var rcur=function(){return Math.max(0,Math.min(rsn-1,it.s||0))};
        // Scene mode: each position sets several channels of the hub at once.
        // Only channels that are non-zero in at least one scene are touched.
        var rsc=it.sm?rsScenes(it):null, rused=[];
        if(rsc) for(var rj=0;rj<PER;rj++){for(var rq=0;rq<rsn;rq++) if(rsc[rq][rj]){rused.push(rj);break}}
        var rramp=function(c,tg){if(!C.ch[c]) return;var rd1=it.rt===undefined?3:it.rt;if(rt.t[c]===tg&&!RAMP[c]) return;if(rd1>0) RAMP[c]={t0:performance.now(),from:rt.t[c],to:tg,d:rd1};else{delete RAMP[c];setT(c,tg,false)}};
        var rapply=function(i,off){rused.forEach(function(j){rramp(rsb+j,off?0:rsc[i][j])})};
        // a scene whose channels are all 0 still counts as switched on (it._on is dropped when the board is loaded again)
        var rison=rsc?function(){var nz=rused.some(function(j){var c=rsb+j,rp=RAMP[c];return rp?rp.to!==0:rt.t[c]!==0});return nz||(!!it._on&&!rused.some(function(j){return rsc[rcur()][j]}))}:function(){var c=rch(rcur()),rp=RAMP[c];return rp?rp.to!==0:rt.t[c]!==0};
        var rmove=rsc?function(ni){
          ni=Math.max(0,Math.min(rsn-1,ni));if(ni===rcur()) return;
          noteInput();var wasOn=rison();it.s=ni;save();dialBuzz();clickSnd();
          if(wasOn){it._on=true;rapply(ni)}
        }:function(ni){
          // Positions are visited in order (A, B, C ...): a jump is walked through one position at a time.
          ni=Math.max(0,Math.min(rsn-1,ni));
          while(ni!==rcur()){
            noteInput();
            var oc=rch(rcur()),rd0=it.rt===undefined?3:it.rt;
            // The position being left fades out over the ramp time instead of cutting off.
            if(rd0>0&&rt.t[oc]!==0) RAMP[oc]={t0:performance.now(),from:rt.t[oc],to:0,d:rd0};
            else{delete RAMP[oc];setT(oc,0,false)}
            it.s=rcur()+(ni>rcur()?1:-1);save();dialBuzz();clickSnd();
          }
        };
        var rtog=rsc?function(){noteInput();var on=rison();it._on=!on;rapply(rcur(),on)}:function(){
          var c=rch(rcur()),on=rison(),rd=it.rt===undefined?3:it.rt,tg=on?0:(it.p||100);
          if(rd>0) RAMP[c]={t0:performance.now(),from:rt.t[c],to:tg,d:rd};
          else{delete RAMP[c];setT(c,tg,false)}
        };
        // Relative turning, like the dial: touching never jumps to another position.
        var rAng=0,rLa=0;
        var rPtr=function(e){var rc=rk.getBoundingClientRect();return Math.atan2(e.clientX-(rc.left+rc.width/2),-(e.clientY-(rc.top+rc.height/2)))*180/Math.PI};
        var rset=function(e){
          var a=rPtr(e),d=a-rLa;rLa=a;
          if(d>180) d-=360;else if(d<-180) d+=360;
          rAng=Math.max(-135,Math.min(135,rAng+d));
          rmove(rsn===1?0:Math.round((rAng+135)/270*(rsn-1)));
        };
        var rT=0,rX=0,rY=0,rPend=false,rLong=false;
        rk.addEventListener('pointerdown',function(e){
          if(S.estop||S.play) return;
          e.preventDefault();try{rk.setPointerCapture(e.pointerId)}catch(_){}
          rX=e.clientX;rY=e.clientY;rPend=true;rLong=false;rAng=rang(rcur());rLa=rPtr(e);clearTimeout(rT);rk.classList.add('holding');
          rT=setTimeout(function(){
            if(!rPend) return;
            rPend=false;rLong=true;noteInput();rk.classList.remove('holding');rk.classList.add('pop');setTimeout(function(){rk.classList.remove('pop')},250);
            rtog();
            feedback('hold');
          },800);
        });
        rk.addEventListener('pointermove',function(e){
          if(rPend&&Math.hypot(e.clientX-rX,e.clientY-rY)>6){rPend=false;clearTimeout(rT);w.drag=true;rk.classList.remove('holding')}
          if(w.drag&&!rLong) rset(e);
        });
        ['pointerup','pointercancel'].forEach(function(ev){rk.addEventListener(ev,function(e){
          clearTimeout(rT);rk.classList.remove('holding');
          rPend=false;rLong=false;w.drag=false;
        })});
        rk.addEventListener('contextmenu',function(e){e.preventDefault()});
        rbx.appendChild(rk);rw.appendChild(rbx);el.appendChild(rw);
        w.rsd={k:rk,i:rik,dots:rdots,n:rsn,ang:rang,ch:rch,cur:rcur,on:rison,lt:'',mv:rmove,tog:rtog,sc:rsc,used:rused,b:rsb};
      }else if(it.k==='g'){
        var gc=it.c;
        if(!isActive(gc)) return;
        w.out=bdHead(el,'Gear \u00b7 '+tagOf(gc)+' \u00b7 '+C.ch[gc].name,it,true);
        var glist=gearsOf(it);
        var gr=document.createElement('div');gr.className='tgdir gear';gr.style.gridTemplateColumns='repeat('+glist.length+',minmax(0,1fr))';
        var gbs=[];
        glist.forEach(function(gd,gi){
          var b=document.createElement('button');b.type='button';b.className='tgd';b.setAttribute('data-g',String(gi));b.setAttribute('data-k',gd[0]==='R'||gd[0]==='N'?gd[0]:'F');
          var ic=document.createElement('i');ic.textContent=gd[0];b.appendChild(ic);
          b.addEventListener('click',function(){noteInput();if(S.estop||S.play) return;setT(gc,wOut(it,gd[1]),false)});
          gr.appendChild(b);gbs.push(b);
        });
        el.appendChild(gr);w.gear={c:gc,bs:gbs,list:glist};
      }else if(it.k==='st'){
        var sc=it.c;
        if(!isActive(sc)) return;
        w.out=bdHead(el,'Wheel · '+tagOf(sc)+' · '+C.ch[sc].name,it,true);
        var srg=(it.ra||180)/2;
        var sw0=document.createElement('div');sw0.className='stw';
        var sbx=document.createElement('div');sbx.className='stbox';
        var ssv=document.createElementNS('http://www.w3.org/2000/svg','svg');ssv.setAttribute('viewBox','0 0 100 100');ssv.setAttribute('aria-hidden','true');
        var spt=function(r,a){a=a*Math.PI/180;return (50+r*Math.sin(a)).toFixed(2)+' '+(50-r*Math.cos(a)).toFixed(2)};
        var sar=document.createElementNS('http://www.w3.org/2000/svg','path');
        sar.setAttribute('d','M'+spt(48.5,-srg)+'A48.5 48.5 0 '+(srg>90?1:0)+' 1 '+spt(48.5,srg));
        sar.setAttribute('fill','none');sar.setAttribute('stroke','rgba(150,160,175,.55)');sar.setAttribute('stroke-width','1.6');sar.setAttribute('stroke-dasharray','3 3');ssv.appendChild(sar);
        // same dashes, coloured like the meters from centre to the current value
        var sz=[];(function(){var th=MTH[(it.th===1||it.th===2)?it.th:0],uid='stz'+(MSEQ++);
          for(var zi=0;zi<3;zi++){
            var cp=document.createElementNS('http://www.w3.org/2000/svg','clipPath');cp.setAttribute('id',uid+zi);
            var pg=document.createElementNS('http://www.w3.org/2000/svg','polygon');cp.appendChild(pg);ssv.appendChild(cp);
            var pa=document.createElementNS('http://www.w3.org/2000/svg','path');pa.setAttribute('d',sar.getAttribute('d'));pa.setAttribute('fill','none');pa.setAttribute('stroke',th[zi]);pa.setAttribute('stroke-width','1.6');pa.setAttribute('stroke-dasharray','3 3');pa.setAttribute('clip-path','url(#'+uid+zi+')');ssv.appendChild(pa);
            sz.push(pg)}})();
        sbx.appendChild(ssv);
        var sk=document.createElement('div');sk.className='stk';sk.setAttribute('role','slider');sk.setAttribute('aria-valuemin','-100');sk.setAttribute('aria-valuemax','100');
        sk.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="stgR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a94a6"/><stop offset=".5" stop-color="#3a4252"/><stop offset="1" stop-color="#1b2029"/></linearGradient><linearGradient id="stgS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7587"/><stop offset="1" stop-color="#2a303b"/></linearGradient><radialGradient id="stgH" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#5b6578"/><stop offset="1" stop-color="#14181f"/></radialGradient></defs><circle cx="50" cy="50" r="45" fill="none" stroke="#0b0d11" stroke-width="12"/><circle cx="50" cy="50" r="45" fill="none" stroke="url(#stgR)" stroke-width="8.5"/><circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1" stroke-dasharray="1.2 1.8"/><path d="M9 50H91M50 50V92" stroke="#0b0d11" stroke-width="10.5" stroke-linecap="round"/><path d="M9 50H91M50 50V92" stroke="url(#stgS)" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="50" r="13" fill="url(#stgH)" stroke="#0b0d11" stroke-width="2"/><circle cx="50" cy="50" r="4" style="fill:var(--hc,#ffd84a)" opacity=".9"/><rect x="43.5" y="2.5" width="13" height="16" rx="3.5" style="fill:var(--hc,#ffd84a);stroke:var(--hcd,#7a6a1f)" stroke-width="1.2"/><rect x="46" y="5" width="3" height="11" rx="1.5" fill="rgba(255,255,255,.55)"/></svg>';
        var sAng=0,sPrev=0,sDrag=false,sGy={st:true,c:sc,it:it,last:0};
        var sAt=function(e){var rc=sk.getBoundingClientRect();return Math.atan2(e.clientX-(rc.left+rc.width/2),-(e.clientY-(rc.top+rc.height/2)))*180/Math.PI};
        sk.addEventListener('pointerdown',function(e){
          if(S.estop||S.play) return;
          e.preventDefault();try{sk.setPointerCapture(e.pointerId)}catch(_){}
          delete RAMP[sc];sAng=wIn(it,rt.t[sc])/100*srg;sPrev=sAt(e);sDrag=true;sk.classList.add('drag');w.slast=wIn(it,rt.t[sc]);
          if(it.gy&&TILT.has){TILT.zero=null;sGy.last=0;BD_TILT.cur=sGy}
        });
        sk.addEventListener('pointermove',function(e){
          if(!sDrag||S.estop||S.play||BD_TILT.cur===sGy) return;
          var a=sAt(e),d=a-sPrev;if(d>180) d-=360;if(d<-180) d+=360;sPrev=a;
          sAng=Math.max(-srg,Math.min(srg,sAng+d));
          var v=Math.round(sAng/srg*20)*5;
          noteInput();
          if(v!==w.slast){w.slast=v;dialBuzz()}
          setT(sc,wOut(it,v),false);
        });
        ['pointerup','pointercancel'].forEach(function(ev){sk.addEventListener(ev,function(){
          if(!sDrag) return;
          sDrag=false;sk.classList.remove('drag');if(BD_TILT.cur===sGy) BD_TILT.cur=null;
          if(!it.hold&&!S.estop&&!S.play&&rt.t[sc]!==0) RAMP[sc]={t0:performance.now(),from:rt.t[sc],to:0,d:0.25};
        })});
        sk.addEventListener('contextmenu',function(e){e.preventDefault()});
        sbx.appendChild(sk);sw0.appendChild(sbx);el.appendChild(sw0);w.stw={c:sc,k:sk,rg:srg,zs:sz};
      }else if(it.k==='lv'){
        var lvc=it.c;
        if(!isActive(lvc)) return;
        w.out=bdHead(el,'Lever · '+tagOf(lvc)+' · '+C.ch[lvc].name,it,true);
        var lvl=gearsOf(it).slice().reverse(), lvn=lvl.length;
        var lvw=document.createElement('div');lvw.className='lvw';
        var lvt=document.createElement('div');lvt.className='lvt';
        var lvy=function(i){return (8+i/(lvn-1)*84)};
        var lvr=document.createElement('div');lvr.className='rail';lvt.appendChild(lvr);
        var lvb=[];
        lvl.forEach(function(gd,gi){
          var d=document.createElement('div');d.className='lvd';d.style.top=lvy(gi)+'%';
          var b=document.createElement('b');b.textContent=gd[0];b.className=gd[0]==='R'?'gr':gd[0]==='N'?'gn':'gf';var tk=document.createElement('i');
          d.appendChild(b);d.appendChild(tk);lvt.appendChild(d);lvb.push(b);
        });
        var lvk=document.createElement('div');lvk.className='lvk';lvk.setAttribute('role','slider');lvt.appendChild(lvk);
        var lvSet=function(e){
          if(S.estop||S.play) return;
          var rc=lvt.getBoundingClientRect(),fr=((e.clientY-rc.top)/rc.height*100-8)/84;
          var di=Math.max(0,Math.min(lvn-1,Math.round(fr*(lvn-1))));
          if(di===w.lvi) return;
          w.lvi=di;noteInput();delete RAMP[lvc];dialBuzz();setT(lvc,wOut(it,lvl[di][1]),false);
        };
        var lvD=false;
        lvt.addEventListener('pointerdown',function(e){
          if(S.estop||S.play) return;
          e.preventDefault();try{lvt.setPointerCapture(e.pointerId)}catch(_){}
          lvD=true;w.lvi=-1;lvSet(e);
        });
        var lvX=0,lvY=0,lvT0=0;
        lvt.addEventListener('pointerdown',function(e){lvX=e.clientX;lvY=e.clientY;lvT0=Date.now()});
        lvt.addEventListener('pointermove',function(e){if(lvD) lvSet(e)});
        ['pointerup','pointercancel'].forEach(function(ev){lvt.addEventListener(ev,function(e){
          lvD=false;
          // double tap the lever: back to N (the notch that gives 0)
          if(ev!=='pointerup'||S.estop||S.play) return;
          var lnow=Date.now();if(lnow-lvT0>300||Math.hypot(e.clientX-lvX,e.clientY-lvY)>10) return;
          if(w.ltap&&lnow-w.ltap<350){w.ltap=0;var ni2=-1;lvl.forEach(function(gd,gi){if(gd[1]===0&&ni2<0) ni2=gi});
            if(ni2>=0&&ni2!==w.lvi){w.lvi=ni2;noteInput();delete RAMP[lvc];dialBuzz();setT(lvc,wOut(it,0),false)}}
          else w.ltap=lnow;
        })});
        lvt.addEventListener('contextmenu',function(e){e.preventDefault()});
        lvw.appendChild(lvt);el.appendChild(lvw);w.lev={c:lvc,k:lvk,b:lvb,l:lvl,y:lvy};
      }else if(it.k==='dp'){
        var dpc=it.c,dpd=it.d;
        if(!isActive(dpc)||(dpd>=0&&!isActive(dpd))) return;
        w.out=bdHead(el,'D-pad · '+tagOf(dpc)+(dpd>=0?'+'+tagOf(dpd):''),it,false);
        var dww=document.createElement('div');dww.className='dpw';
        var dbx=document.createElement('div');dbx.className='dpbox';
        var dpr={},dbs={};
        var dpGo=function(ch,to){
          if(ch<0) return;
          var rp=RAMP[ch];if(!rp&&rt.t[ch]===to) return;if(rp&&rp.to===to) return;
          var rd=it.rt===undefined?0.3:it.rt;
          if(rd>0&&to!==rt.t[ch]) RAMP[ch]={t0:performance.now(),from:rt.t[ch],to:to,d:rd};
          else{delete RAMP[ch];setT(ch,to,false)}
        };
        var dpApply=function(){
          var f=(dpr.u?1:0)-(dpr.d?1:0), t=(dpr.r?1:0)-(dpr.l?1:0), pw=it.p||70, a,b;
          if(it.m==='car'){a=f;b=t}
          else{a=Math.max(-1,Math.min(1,f+t));b=Math.max(-1,Math.min(1,f-t))}
          noteInput();
          dpGo(dpc,Math.round(a*pw));dpGo(dpd,Math.round(b*pw));
        };
        var dpClear=function(){dpr={};dpApply()};
        [['u','▲','Forward'],['l','◀','Left'],['r','▶','Right'],['d','▼','Reverse']].forEach(function(q){
          var b=document.createElement('button');b.type='button';b.className='dpb '+q[0];b.textContent=q[1];b.setAttribute('aria-label',q[2]);b.setAttribute('data-d',q[0]);
          b.addEventListener('pointerdown',function(e){
            if(S.estop||S.play) return;
            e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}
            if(it.tg){var was=!!dpr[q[0]];dpr={};if(!was) dpr[q[0]]=1}
            else if(it.hold){dpr={};dpr[q[0]]=1}
            else dpr[q[0]]=1;
            dpApply();
          });
          if(!it.tg&&!it.hold) ['pointerup','pointercancel'].forEach(function(ev){b.addEventListener(ev,function(){if(dpr[q[0]]){delete dpr[q[0]];dpApply()}})});
          b.addEventListener('contextmenu',function(e){e.preventDefault()});
          dbx.appendChild(b);dbs[q[0]]=b;
        });
        var dph=document.createElement('div');dph.className='dphub';dbx.appendChild(dph);
        // "Stay where it is": the last arrow keeps running; tap the centre to stop
        if(it.hold||it.tg){dph.setAttribute('role','button');dph.setAttribute('aria-label','Stop');dph.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();if(S.estop||S.play) return;dpClear()})}
        dww.appendChild(dbx);el.appendChild(dww);w.dpd={bs:dbs,r:function(){return dpr},clr:dpClear,
          // the controller's D-pad works this widget like a finger on its arrows
          pad:function(dir,on){if(S.estop||S.play) return;
            if(on){if(it.tg){var was=!!dpr[dir];dpr={};if(!was) dpr[dir]=1}else if(it.hold){dpr={};dpr[dir]=1}else dpr[dir]=1;dpApply()}
            else if(!it.tg&&!it.hold&&dpr[dir]){delete dpr[dir];dpApply()}}};
        swPairs(el,it,'.dpbox');
      }else if(it.k==='ps'){
        el.classList.add('psw');
        bdHead(el,'',it,false);
        var pb=document.createElement('button');pb.type='button';pb.className='psb';pb.setAttribute('aria-label',it.md?'Hub output on/off (hold)':'Hub link on/off (hold)');
        var psv=sv('svg',{viewBox:'0 0 120 116',class:'pssvg'},pb);
        var pdf=sv('defs',{},psv),pgr=sv('radialGradient',{id:'psg'+(MSEQ++),cx:'.35',cy:'.3',r:'.9'},pdf);
        var pgid=pgr.getAttribute('id');
        sv('stop',{offset:'0','stop-color':'#5a6376'},pgr);sv('stop',{offset:'.6','stop-color':'#2a303b'},pgr);sv('stop',{offset:'1','stop-color':'#14181f'},pgr);
        var pglow=sv('g',{style:'filter:blur(4px)',opacity:.55},psv);
        var pglw=ledRing(pglow,60,58,46.5,40,90,360,7), pring=ledRing(psv,60,58,46.5,40,90,360,7);
        var pcap=sv('g',{},psv);
        sv('circle',{cx:60,cy:58,r:39,fill:'#0d1015',stroke:'#6b7280','stroke-width':2},pcap);
        sv('circle',{cx:60,cy:58,r:35,fill:'url(#'+pgid+')',stroke:'#0d1015','stroke-width':2},pcap);
        sv('ellipse',{cx:52,cy:42,rx:19,ry:8,fill:'#fff',opacity:.12},pcap);
        var pic=sv('circle',{cx:60,cy:58,r:31,fill:'none','stroke-width':2.5,stroke:PAL.r},pcap);
        var pt1=sv('text',{x:60,y:58,'text-anchor':'middle','font-size':14,'font-weight':900,fill:'#e8e8ea'},pcap);pt1.textContent='START';
        var pt2=sv('text',{x:60,y:71,'text-anchor':'middle','font-size':10,'font-weight':900,fill:PAL.r},pcap);pt2.textContent='STOP';
        var pst=sv('text',{x:60,y:62,'text-anchor':'middle','font-size':11,'font-weight':900,fill:PAL.r},psv);
        var pv={k:'ps',it:it,b:pb,ring:pring,glow:pglw,glowg:pglow,cap:pcap,ic:pic,t1:pt1,t2:pt2,st:pst,col:[],tgt:'',ai:0,t:0,dn:false,tm:0};
        pb.addEventListener('pointerdown',function(e){
          e.preventDefault();try{pb.setPointerCapture(e.pointerId)}catch(_){}
          if(bdEditing) return;
          noteInput();pv.dn=true;pb.classList.add('dn');
          clearTimeout(pv.tm);
          pv.tm=setTimeout(function(){
            if(!pv.dn) return;
            // held long enough: one vibration (feedback() already vibrates in the app), then the LEDs change colour one by one
            if(store.prefs.haptic!==false&&!NB&&navigator.vibrate){try{navigator.vibrate(45)}catch(_){}}
            feedback('ok');
            pv.fired=true;if(it.md) toggleOut(it); else link.click();paintBoard();
          },it.hd||500);
        });
        ['pointerup','pointercancel','lostpointercapture'].forEach(function(ev){pb.addEventListener(ev,function(){pv.dn=false;clearTimeout(pv.tm);pb.classList.remove('dn')})});
        pb.addEventListener('contextmenu',function(e){e.preventDefault()});
        el.appendChild(pb);w.vw=pv;
      }else if(it.k==='lx'){
        if(it.t!=='tk'&&!isActive(it.c)) return;
        w.lx=lxBuild(el,it);
      }else if(it.k==='tl'){
        var tlo=tlOf(it);var tlhd=bdHead(el,tlo?tlo.name:'Timeline',it,true);el.classList.add('mtrw');w.mtr=pxBuild(el,it,tlhd);
      }else if(it.k==='sw'){
        if(!isActive(it.c)) return;
        var swhd=bdHead(el,'Swing \u00b7 '+tagOf(it.c)+' '+C.ch[it.c].name,it,true);el.classList.add('mtrw');w.mtr=swBuild(el,it,swhd);
      }else if(it.k==='xy'||it.k==='xf'||it.k==='ro'||it.k==='ax'){
        if(!isActive(it.c)||(it.k!=='ro'&&it.k!=='ax'&&!isActive(it.d))) return;
        var xhd=bdHead(el,it.k==='xy'?'XY pad \u00b7 '+tagOf(it.c)+'+'+tagOf(it.d):it.k==='xf'?'Crossfader \u00b7 '+tagOf(it.c)+'\u21c4'+tagOf(it.d):(it.k==='ax'?'Motor axle':'Rotor')+' \u00b7 '+tagOf(it.c)+' \u00b7 '+C.ch[it.c].name,it,it.k!=='xy');
        el.classList.add('mtrw');
        w.mtr=xwBuild(el,it,xhd);
        if(it.k==='xy'){swPairs(el,it,'svg');var xdg=el.querySelector(':scope>.dialdots');if(xdg){xdg.classList.add('xyd');el.classList.add('xyw');el.__xyd=xdg}}
      }else if(it.k==='cam'){
        bdHead(el,'Camera \u00b7 '+(it.fr?'front':'rear'),it,false);
        var cch=el.querySelector('.bdw-h .bdw-chip');if(cch&&chRoles(it).length){cch.classList.remove('bdw-ico');cch.removeAttribute('role');cch.textContent='CAM';cch.classList.add('camchip')}
        camBuild(el,it);
      }else if(it.k==='pv'){
        // build 164: practice view on the board, the same virtual model as the Practice card
        bdHead(el,'Practice view',it,false);
        var pvb=document.createElement('div');pvb.className='pvx';
        var pcv=document.createElement('canvas');pcv.setAttribute('aria-label','Practice: virtual model');
        var ptag=document.createElement('span');ptag.className='v2-simtag';ptag.textContent='Practice';
        var phint=document.createElement('small');phint.className='v2-simhint';phint.textContent='tap to put the model back in the middle';
        pvb.appendChild(pcv);pvb.appendChild(ptag);pvb.appendChild(phint);el.appendChild(pvb);
        var pst=window.mk6SimNew?window.mk6SimNew():null,plast=0;
        pcv.addEventListener('pointerdown',function(e){e.stopPropagation()});
        pcv.addEventListener('click',function(e){e.stopPropagation();if(bdEditing) return;if(window.mk6SimNew) pst=window.mk6SimNew()});
        var pvLoop=function(t){
          if(!el.isConnected) return;
          if(!document.hidden&&el.offsetParent!==null&&pst&&window.mk6SimStep){var dt=plast?Math.min(.05,(t-plast)/1000):0;plast=t;window.mk6SimStep(pst,pcv,dt)} else plast=0;
          requestAnimationFrame(pvLoop)};
        requestAnimationFrame(pvLoop);
      }else if(it.k==='z'){
        bdHead(el,'Session timer',it,false);
        var zd=document.createElement('button');zd.type='button';zd.className='sesst';
        var zt=document.createElement('b');zt.textContent='00:00';
        var zs=document.createElement('small');
        zd.appendChild(zt);zd.appendChild(zs);
        var zlp=0, zdone=false;
        zd.addEventListener('pointerdown',function(){zdone=false;clearTimeout(zlp);zlp=setTimeout(function(){zdone=true;sessReset();toast('Session timer reset.');feedback('hold');paintBoard()},800)});
        ['pointerup','pointercancel','pointerleave'].forEach(function(ev){zd.addEventListener(ev,function(){clearTimeout(zlp)})});
        zd.addEventListener('click',function(){
          if(zdone){zdone=false;return}
          var o=[0,5,10,15,20,30];it.a=o[(o.indexOf(it.a)+1)%o.length];SESS.warned=false;save();paintBoard();
        });
        zd.addEventListener('contextmenu',function(e){e.preventDefault()});
        el.appendChild(zd);w.sess={t:zt,s:zs,b:zd,it:it};
      }else if(it.k==='t'){
        var tc=it.c;
        if(!isActive(tc)) return;
        w.out=bdHead(el,tagOf(tc)+' · '+C.ch[tc].name,it,true);
        var tgp=it.p||100, tgs=it.y||'led', tgb=[];
        var tgDo=function(v){noteInput();if(S.estop||S.play) return;setT(tc,wOut(it,v),false)};
        if(tgs==='dir'){
          var dr=document.createElement('div');dr.className='tgdir';
          [['Reverse',-1,'◀'],['Stop',0,'■'],['Forward',1,'▶']].forEach(function(d){
            var b=document.createElement('button');b.type='button';b.className='tgd';b.setAttribute('data-d',String(d[1]));
            var ic=document.createElement('i');ic.textContent=d[2];ic.setAttribute('aria-hidden','true');
            var tx=document.createElement('span');tx.textContent=d[0];
            b.appendChild(ic);b.appendChild(tx);
            b.addEventListener('click',function(){tgDo(d[1]*tgp)});
            dr.appendChild(b);tgb.push(b);
          });
          el.appendChild(dr);
        }else{
          var tb=document.createElement('button');tb.type='button';tb.className='tgl '+tgs;
          tb.setAttribute('role','switch');
          if(tgs==='latch'){
            var k1=document.createElement('span');k1.className='k';tb.appendChild(k1);
            var l1=document.createElement('span');l1.className='lbl';k1.appendChild(l1);
          }else{
            var l2=document.createElement('span');l2.className='led';tb.appendChild(l2);
            var t2=document.createElement('span');t2.className='tx';tb.appendChild(t2);
          }
          tb.addEventListener('click',function(){tgDo(rt.t[tc]!==0?0:tgp)});
          el.appendChild(tb);tgb.push(tb);
          if(tgs==='led'&&it.w===2){
            var pb=document.createElement('div');pb.className='tgbar';var pi=document.createElement('i');pb.appendChild(pi);el.appendChild(pb);w.bar=pi;
          }
        }
        w.tg=tgb;w.tgs=tgs;
      }else if(it.k==='m'){
        var mt=it.t;
        if(mt.some(function(z){return !isActive(z.c)})) return;
        w.out=bdHead(el,'Mix · '+mt.map(function(z){return tagOf(z.c)+(z.r<0?'−':'')}).join(' '),it,true);
        bdOutZero(w.out,mt.map(function(z){return z.c}));
        var mr=document.createElement('input');mr.type='range';mr.min='-100';mr.max='100';mr.step='1';mr.value='0';
        mr.setAttribute('aria-label','Mixer');
        var mset=function(v){mt.forEach(function(z){setT(z.c,wOut(it,Math.max(-100,Math.min(100,Math.round(v*z.r/100)))),true)})};
        mr.addEventListener('pointerdown',function(){w.drag=true});
        mr.addEventListener('input',function(){noteInput();mset(+mr.value);if(w.out) w.out.textContent=fmtV(+mr.value)});
        var mrel=function(){
          w.drag=false;
          if(!it.hold&&!S.play&&!mt.some(function(z){return refs[z.c]&&refs[z.c].locked})){mr.value='0';mset(0)}
        };
        mr.addEventListener('pointerup',mrel);mr.addEventListener('pointercancel',mrel);
        if(it.v){var mv=document.createElement('div');mv.className='bdv';mv.appendChild(mr);el.appendChild(mv);el.classList.add('vert')}
        else{var mz=document.createElement('div');mz.className='bdhz';mr.classList.add('hsl');mz.appendChild(mr);el.appendChild(mz)}
        w.rng=mr;w.mix=mt;
      }else{
        var c=it.c;
        if(!isActive(c)) return;
        w.out=bdHead(el,tagOf(c)+' · '+C.ch[c].name,it,true);
        if(it.k==='s') bdOutZero(w.out,[c]);
        if(it.k==='s'){
          var r=document.createElement('input');r.type='range';r.min='-100';r.max='100';r.step='1';r.value='0';
          r.setAttribute('aria-label','Power of channel '+tagOf(c));
          var tsl={sl:true,c:c,r:r};
          // Train: the slider is a throttle lever; how far it is pushed sets how fast the speed changes, and the speed stays when it is let go
          var trn=it.tm?{tm:null,lastTap:0,hold:0,mk:null}:null;
          var trStep=function(){var now=performance.now(),dt=Math.min(.2,(now-(trn.t||now))/1000);trn.t=now;
            if(!w.drag||S.estop||S.play||!r.isConnected){clearInterval(trn.tm);trn.tm=null;return}
            var dv=+r.value/100,dz=0.08,e=Math.abs(dv)<=dz?0:Math.sign(dv)*(Math.abs(dv)-dz)/(1-dz);if(!e) return;
            var lim=Math.abs(wOut(it,100))||100,sg=wOut(it,100)<0?-1:1,cur=rt.t[c]*sg;
            if(trn.hold>0){trn.hold-=dt;return}
            var nv=cur+e*(it.tr||40)*dt;
            if(it.tp!==0&&cur!==0&&Math.sign(nv)!==Math.sign(cur)){nv=0;trn.hold=.5;feedback('tap')}
            nv=Math.max(-lim,Math.min(lim,nv));setT(c,Math.round(nv*sg),true)};
          r.addEventListener('pointerdown',function(){w.drag=true;if(C.tilt.all&&tiltActive()){TILT.zero=null;BD_TILT.cur=tsl}
            if(trn){var n=performance.now();if(n-trn.lastTap<320){setT(c,0,true);feedback('tap')}trn.lastTap=n;trn.t=n;trn.hold=0;if(!trn.tm) trn.tm=setInterval(trStep,40)}});
          r.addEventListener('input',function(){
            noteInput();
            if(trn){if(BD_TILT.cur!==tsl) return}
            if(BD_TILT.cur===tsl){r.value=String(Math.round(tiltVal()*100));return}
            if(it.snap){r.value=String(Math.round(+r.value/it.snap)*it.snap)}
            var pv0=rt.t[c];setT(c,wOut(it,+r.value),true);detTick(pv0,rt.t[c],it);
          });
          var rel=function(){
            w.drag=false;
            if(BD_TILT.cur===tsl) BD_TILT.cur=null;
            if(trn){r.value='0';return}
            if(!it.hold&&!S.play&&!(refs[c]&&refs[c].locked)){r.value='0';setT(c,0,true)}
          };
          r.addEventListener('pointerup',rel);r.addEventListener('pointercancel',rel);
          if(it.v){
            var vw=document.createElement('div');vw.className='bdv';vw.appendChild(r);el.appendChild(vw);el.classList.add('vert');
          }else{var hz=document.createElement('div');hz.className='bdhz';r.classList.add('hsl');hz.appendChild(r);el.appendChild(hz)}
          w.rng=r;
          if(trn){var tc0=document.createElement('i');tc0.className='bt-chip trn';tc0.textContent='TRAIN';var hh2=el.querySelector('.bdw-h');if(hh2) hh2.appendChild(tc0);
            var mk=document.createElement('i');mk.className='trmk';mk.setAttribute('aria-hidden','true');(r.parentNode||el).appendChild(mk);w.trmk=mk;w.trn=1}
        }else{
          var hb=document.createElement('div');hb.className='holds';
          [['Reverse',-1],['Forward',1]].forEach(function(d){
            var b=document.createElement('button');b.type='button';b.className='hold '+(d[1]<0?'rev':'fwd');
            var ar=document.createElement('span'),tx=document.createElement('span');
            ar.textContent=d[1]<0?'◀':'▶';tx.textContent=d[0];ar.setAttribute('aria-hidden','true');
            if(d[1]<0){b.appendChild(ar);b.appendChild(tx)}else{b.appendChild(tx);b.appendChild(ar)}
            var down=false;
            function press(){if(down)return;down=true;b.classList.add('on');noteInput();setT(c,wOut(it,d[1]*100),false)}
            function lift(){if(!down)return;down=false;b.classList.remove('on');setT(c,0,false)}
            b.addEventListener('pointerdown',function(e){e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}press()});
            ['pointerup','pointercancel','lostpointercapture','blur'].forEach(function(ev){b.addEventListener(ev,lift)});
            b.addEventListener('contextmenu',function(e){e.preventDefault()});
            hb.appendChild(b);
          });
          el.appendChild(hb);
        }
      }
      if(dash) dashPlace(el,it);
      else if(bdEditing){
        if(it===bdPick) el.classList.add('psel');
        el.addEventListener('click',function(e){
          if(!bdEditing||dashOn()||(e.target.closest&&e.target.closest('.bdw-ed,.bdw-chip.tap,.bdw-lbl'))) return;
          bdPick=bdPick===it?null:it;bdPickAt=Date.now();syncBoard();
        });
      }
      // trim buttons on the widget (steering / slider / dial): a small fixed offset so the model runs straight
      if(it.tb&&!bdEditing&&typeof it.c==='number'&&it.c>=0&&C.ch[it.c]&&C.ch[it.c].kind!=='light') bdTrim(el,it.c);
      w.el=el;bdA11y(el,it);
      bdGrid.appendChild(el);bdW.push(w);
    });
    dashFit();
    bdNote.textContent=C.board.length?'':'The board is empty. Tap Edit board to add controls.';
    paintBoard();tiltNative();
  }
  function mirrorPairs(){
    if(S.estop||S.play||!C.board) return;
    C.board.forEach(function(it){
      if(typeof it.pc!=='number'||it.pc===it.c) return;
      var v=(it.pi?-1:1)*(rt.t[it.c]||0);
      if((rt.t[it.pc]||0)!==(v||0)) setT(it.pc,v,false);
    });
  }
  var OFFC='rgba(150,160,175,.32)';
  function ledRing(par,cx,cy,r,n,a0,span,sw){
    var a=[];
    for(var i=0;i<n;i++) a.push(sv('path',{d:mArc(cx,cy,r,a0-i*span/n-0.8,a0-(i+1)*span/n+0.8),fill:'none','stroke-width':sw,stroke:OFFC},par));
    return a;
  }
  // Start / stop button: red ring = hub link off, glowing yellow = on (green power symbol), yellow flashing = E-stop or hub fault
  function psFault(){
    var lb=$('#lostBanner');
    return !!S.estop||(!!hubMsg&&hubMsg!=='Pairing…')||!!(lb&&!lb.hidden);
  }
  function paintVw(v){
    var now=performance.now(), n=v.ring.length, on=v.it.md?!S.outOff:!!S.connected, T=on?'#ffd84a':PAL.r, flt=psFault();
    // connecting (pairing): a short yellow tail runs round the ring; when the hub answers the ring fills yellow
    if(!v.it.md&&on&&!flt&&!S.estop&&hubMsg==='Pairing…'){
      var hd=Math.floor(now/45)%n;
      for(var q=0;q<n;q++){var d=(hd-q+n)%n,cq=d===0?'#ffd84a':d<7?'rgba(255,216,74,'+(1-d/7).toFixed(2)+')':OFFC;
        if(v.ring[q]._c!==cq){v.ring[q]._c=cq;v.ring[q].setAttribute('stroke',cq);v.glow[q].setAttribute('stroke',d<3?'#ffd84a':'transparent')}}
      if(v.st.textContent!=='') v.st.textContent='';
      v.t1.style.display=v.t2.style.display='';
      v.ic.setAttribute('stroke','#ffd84a');v.t1.setAttribute('fill','#e8e8ea');v.t1.setAttribute('font-size',14);v.t1.setAttribute('y',58);
      v.t2.setAttribute('fill',PAL.r);v.t2.setAttribute('font-size',10);v.t2.setAttribute('y',71);v.glowg.setAttribute('opacity',.8);
      v.tgt='busy';for(var q2=0;q2<n;q2++) v.col[q2]=OFFC;return;
    }
    if(v.tgt!==T){v.tgt=T;v.ai=0;v.t=now}
    // one more LED changes every ~22 ms, clockwise from the top
    var steps=Math.max(1,Math.floor((now-v.t)/22));
    if(v.ai<n){var upto=Math.min(n,v.ai+steps);for(;v.ai<upto;v.ai++) v.col[v.ai]=T;v.t=now}
    var blink=flt&&(Math.floor(now/450)%2===0);
    for(var i=0;i<n;i++){
      var c=flt?(blink?'#ffd84a':OFFC):(v.col[i]||OFFC);
      if(v.ring[i]._c!==c){v.ring[i]._c=c;v.ring[i].setAttribute('stroke',c);v.glow[i].setAttribute('stroke',c==='rgba(150,160,175,.32)'?'transparent':c)}
    }
    var word=S.estop?'E-STOP':flt?'FAULT':'', wc=flt?'#ffd84a':on?'#ffd84a':PAL.r;
    if(v.st.textContent!==word){v.st.textContent=word}
    v.st.setAttribute('fill',wc);
    // E-STOP / FAULT replace START/STOP inside the button; the ring stays centred in the card
    v.t1.style.display=v.t2.style.display=word?'none':'';
    // centre button: red ring + white/red wording when stopped, all yellow when started
    v.ic.setAttribute('stroke',on?'#ffd84a':PAL.r);
    // stopped: big white START, small red STOP; started: small yellow START, big white STOP
    v.t1.setAttribute('fill',on?'#ffd84a':'#e8e8ea');v.t1.setAttribute('font-size',on?10:14);v.t1.setAttribute('y',on?53:58);
    v.t2.setAttribute('fill',on?'#fff':PAL.r);v.t2.setAttribute('font-size',on?14:10);v.t2.setAttribute('y',on?69:71);
    v.glowg.setAttribute('opacity',on&&!flt?.95:.55);
    v.b.classList.toggle('flt',flt);
  }
  /* ---------- LED widgets: matrix, bars, turn signals, gear, light panel, message strip ---------- */
  var LXOFF='rgba(150,160,175,.17)';
  function lxCol(v){v=Math.abs(v);return v>80?PAL.r:v>55?PAL.o:PAL.g}
  var LXPAT={up:['00011000','00111100','01111110','11111111','00111100','00111100','00111100','00111100'],
    dn:['00111100','00111100','00111100','00111100','11111111','01111110','00111100','00011000'],
    rt:['00001000','00001100','11111110','11111111','11111111','11111110','00001100','00001000'],
    lt:['00010000','00110000','01111111','11111111','11111111','01111111','00110000','00010000'],
    st:['10000001','01000010','00100100','00011000','00011000','00100100','01000010','10000001'],
    id:['00000000','00000000','00000000','00011000','00011000','00000000','00000000','00000000']};
  function lxOut(c){var v=Math.round(rt.o[c]||0);return isFinite(v)?v:0}
  /* Light programs: each light panel plays its own pattern across its light channels, and several
     panels (on different hubs) can play at the same time. Starting a panel stops only programs that
     share one of its channels. Steps are 200 ms or longer so the hub keeps up.
     E-Stop, a recording playing back, or a tap stops it. */
  var LXPN=['','Chase','Bounce','Alternate','Police','All blink','Fill','Twinkle'];
  function lxpOn(pr,n,k,i){
    if(n<2&&pr!==7) pr=5;
    switch(pr){
      case 1: return i===k%n;
      case 2: var pd=2*n-2,p=k%pd;return i===(p<n?p:pd-p);
      case 3: return (i+k)%2===0;
      case 4: var ph=k%8,left=i<Math.ceil(n/2);return left?(ph===0||ph===2):(ph===4||ph===6);
      case 5: return k%2===0;
      case 6: var f=k%(2*n);return f<n?i<=f:i>f-n;
      case 7: var h=Math.sin((k+1)*12.9898+(i+1)*78.233)*43758.5453;return (h-Math.floor(h))<.45;
    }
    return false;
  }
  var LXPS=[];
  function lxpRun(it){if(!LXPS) return null;for(var q=0;q<LXPS.length;q++) if(LXPS[q].it===it) return LXPS[q];return null}
  // stop the program of panel it (or every program when it is not given); quiet keeps the lights as they are
  function lxpStop(quiet,it){
    var keep=[],any=false;
    (LXPS||[]).forEach(function(P){if(it&&P.it!==it){keep.push(P);return}any=true;clearInterval(P.iv);P.on=false;
      if(!quiet) P.chs.forEach(function(c){if(C.ch[c]&&C.ch[c].kind==='light') setT(c,0,false)})});
    LXPS=keep;if(any) paintBoard();
  }
  function lxpStart(it,chs){
    lxpStop(false,it);if(!chs.length){toast('This panel has no light channels to play.');return}
    LXPS.slice().forEach(function(P){if(P.chs.some(function(c){return chs.indexOf(c)>=0})) lxpStop(false,P.it)});
    var P={it:it,chs:chs,t0:performance.now(),iv:0,k:0,nx:0,on:true};LXPS.push(P);
    // The step time is read on every tick, so a new Program speed takes effect at once
    // (it used to be fixed when the program started). Slow 800 ms, Normal 400 ms, Fast 180 ms per step.
    function tick(){
      if(!P.on) return;
      if(S.estop){lxpStop(true,it);return}
      if(S.play) return;
      var now=performance.now(),ms=Math.max(120,[0,800,400,180][P.it.ps||2]*(P.it.pr===4?.7:1));
      if(!P.nx) P.nx=now+ms; else if(now>=P.nx){P.k++;P.nx=Math.max(P.nx+ms,now+ms*.5)}
      var k=P.k,n=P.chs.length;
      P.chs.forEach(function(c,i){if(!C.ch[c]||C.ch[c].kind!=='light') return;var want=lxpOn(it.pr,n,k,i)?(C.ch[c].bright||100):0;if(rt.t[c]!==want) setT(c,want,false)});
    }
    P.iv=setInterval(tick,50);tick();paintBoard();
  }
  function lxBuild(el,it){
    var t=it.t,c=it.c,o={it:it,key:''},TXT='var(--fg,#e8e8ea)';
    var NAME={mx:'LED arrows',eq:'LED bars',ts:'Turn signals',gi:'Gear LED',lp:'Light panel',tk:'Message strip'}[t];
    var hd=bdHead(el,(t==='tk'||t==='lp')?NAME:NAME+' \u00b7 '+tagOf(c)+' \u00b7 '+C.ch[c].name,it,t!=='tk'&&t!=='lp');
    o.hd=hd;
    var box=document.createElement('div');box.className='lx-box lx-'+t;el.appendChild(box);
    function SVG0(w,h){var g=sv('svg',{viewBox:'0 0 '+w+' '+h,'class':'lx-svg','preserveAspectRatio':'xMidYMid meet','aria-hidden':'true'},box);return g}
    if(t==='mx'){
      var g=SVG0(100,100);sv('rect',{x:2,y:2,width:96,height:96,rx:10,'class':'lx-pan'},g);
      o.d=[];for(var r=0;r<8;r++)for(var q=0;q<8;q++)o.d.push(sv('circle',{cx:13.5+q*10.4,cy:13.5+r*10.4,r:3.9,fill:LXOFF},g));
      o.paint=function(){
        var a=S.estop?0:Math.round(crzT(c)||0),b=(it.d>=0&&it.d!==undefined)?Math.round(crzT(it.d)||0):0,now=performance.now();
        var dir=S.estop?'st':Math.abs(b)>30?(b>0?'rt':'lt'):a>5?'up':a<-5?'dn':'id';
        var my=it.ic===1&&dir!=='st',P=my?(it.px||LXPAT.up):LXPAT[dir],cl=dir==='st'?PAL.r:'#ffd84a';
        var dim=dir==='st'?'rgba(226,75,74,.35)':'rgba(255,216,74,.38)';
        var sp=dir==='lt'||dir==='rt'?Math.abs(b):Math.abs(a),moving=dir!=='st'&&dir!=='id'&&!(my&&Math.abs(a)<=5&&Math.abs(b)<=30);
        var on=true,dx=0,dy=0;
        if(it.an===1){
          // scroll: the picture slides along, faster with more power (2 to 16 dots a second)
          if(moving){o.sx=(o.sx||0)+(now-(o.st||now))/1000*(2+sp/100*14);}
          o.st=now;var st8=Math.floor(o.sx||0)%8;
          var sdir=my?(dir==='lt'||(dir!=='rt'&&a<0)?'lt':'rt'):dir;
          if(moving){if(sdir==='rt') dx=st8;else if(sdir==='lt') dx=8-st8;else if(sdir==='up') dy=8-st8;else if(sdir==='dn') dy=st8}
          if(my&&!moving) on=false;
        }else{
          var per=Math.max(220,900-sp*7);on=(dir==='st'||moving)?(now%per<per*.65):!my;
        }
        var key=dir+(on?1:0)+(my?'m':'')+dx+','+dy;if(o.key===key) return;o.key=key;
        // the picture pulses between bright and dim; it never goes dark, so it always reads
        o.d.forEach(function(d,ix){var r=((ix>>3)-dy+8)%8,q=((ix&7)-dx+8)%8;d.setAttribute('fill',P[r][q]==='1'?(on?cl:dim):LXOFF)});
        if(hd){var tx={up:'\u25B2 '+a,dn:'\u25BC '+(-a),rt:'\u25B6',lt:'\u25C0',st:'STOP',id:'0'}[dir];if(hd.textContent!==tx) hd.textContent=tx}
      };
    }else if(t==='eq'){
      // Both ways: forward lights up from the middle line, reverse lights down in blue.
      // Each bar shows its value on top; tap a bar to mute its channel.
      var chs=[c].concat(it.cs||[]),n=chs.length,W=n*30+10,g2=SVG0(W,125),EQ2=!it.ow,NS=EQ2?14:10,PT=EQ2?6.43:9,SH=EQ2?4.7:6.4;g2.setAttribute('viewBox','0 13 '+W+' 125');
      sv('rect',{x:1,y:14,width:W-2,height:104,rx:9,'class':'lx-pan'},g2);
      if(EQ2) sv('line',{x1:6,x2:W-6,y1:66,y2:66,stroke:'rgba(200,208,220,.35)','stroke-width':1},g2);
      o.v=[];o.m=[];
      o.b=chs.map(function(ch,j){var a=[];
        for(var k=0;k<NS;k++){var y=EQ2?(k<7?62.5-k*PT-SH:69.5+(k-7)*PT):105-k*PT-SH;a.push(sv('rect',{x:10+j*30,y:y.toFixed(2),width:20,height:SH,rx:1.4,fill:LXOFF},g2))}
        sv('text',{x:20+j*30,y:133,'text-anchor':'middle','font-size':11,'font-weight':800,fill:TXT},g2).textContent=tagOf(ch);
        o.m.push(sv('rect',{x:6+j*30,y:15,width:28,height:102,rx:6,fill:'rgba(10,12,16,.6)',visibility:'hidden'},g2));
        o.v.push(sv('text',{x:20+j*30,y:69,'text-anchor':'middle','font-size':8,'font-weight':900,fill:PAL.r},g2));
        return a});
      g2.style.pointerEvents='auto';g2.style.cursor='pointer';
      g2.addEventListener('click',function(e){
        if(bdEditing) return;
        var rc=g2.getBoundingClientRect(),sc=Math.min(rc.width/W,rc.height/125),x0=rc.left+(rc.width-W*sc)/2,j=Math.floor(((e.clientX-x0)/sc-5)/30);
        if(j<0||j>=n) return;var ch=chs[j];
        if(MUTE[ch]) delete MUTE[ch]; else MUTE[ch]=1;
        o.key='';feedback(MUTE[ch]?'hold':'ok');
      });
      o.paint=function(){
        var vs=chs.map(lxOut),key=vs.map(function(v,j){return (MUTE[chs[j]]?'m':'')+(EQ2?Math.round(v/100*7):Math.round(Math.abs(v)/10))+'|'+Math.round(v)}).join(',');
        if(o.key!==key){o.key=key;o.b.forEach(function(arr,j){var v=vs[j],mu=!!MUTE[chs[j]];
          arr.forEach(function(rc,k){var on,cl;
            if(EQ2){if(k<7){var vv=(k+.5)/7*100;on=v>0&&vv<=v;cl=lxCol(vv)}else{var vr=(k-7+.5)/7*100;on=v<0&&vr<=-v;cl=PAL.b}}
            else{var va=(k+.5)*10;on=va<=Math.abs(v);cl=lxCol(va)}
            rc.setAttribute('fill',on&&!mu?cl:LXOFF)});
          var tx=mu?'MUTE':'';if(o.v[j].textContent!==tx) o.v[j].textContent=tx;
          o.m[j].setAttribute('visibility',mu?'visible':'hidden')})}
        if(hd){var tx=mSgn(vs[0]);if(hd.textContent!==tx) hd.textContent=tx}
      };
    }else if(t==='ts'){
      var g3=SVG0(200,60);sv('rect',{x:2,y:2,width:196,height:56,rx:12,'class':'lx-pan'},g3);
      o.L=sv('path',{d:'M50 14 l-30 16 30 16z',fill:LXOFF},g3);o.R=sv('path',{d:'M150 14 l30 16 -30 16z',fill:LXOFF},g3);
      o.q=[];for(var k3=0;k3<5;k3++) o.q.push(sv('circle',{cx:76+k3*12,cy:30,r:4,fill:LXOFF},g3));
      o.paint=function(){
        var b=S.estop?0:Math.round(crzT(c)||0),th=it.th||20,now=performance.now(),bl=Math.floor(now/450)%2===0,rgt=b>=th,lft=b<=-th,sq=Math.floor(now/110)%6;
        var key=(rgt?'r':lft?'l':'-')+(bl?1:0)+sq;if(o.key===key) return;o.key=key;
        o.R.setAttribute('fill',rgt&&bl?PAL.o:LXOFF);o.L.setAttribute('fill',lft&&bl?PAL.o:LXOFF);
        o.q.forEach(function(d,j){var on=bl&&(rgt?j<sq:lft?(4-j)<sq:false);d.setAttribute('fill',on?PAL.o:LXOFF)});
        if(hd){var tx=rgt?'\u25B6':lft?'\u25C0':'\u2014';if(hd.textContent!==tx) hd.textContent=tx}
      };
    }else if(t==='gi'){
      var gw=(C.board||[]).filter(function(x){return x.k==='g'&&x.c===c})[0]||{},gl=gearsOf(gw),gn=gl.length,GW=gn*36+8,g4=SVG0(GW,72);
      sv('rect',{x:1,y:1,width:GW-2,height:70,rx:10,'class':'lx-pan'},g4);
      o.g=gl.map(function(gd,j){var rc=sv('rect',{x:8+j*36,y:8,width:28,height:36,rx:6,fill:'#11141a'},g4);var tx=sv('text',{x:22+j*36,y:33,'text-anchor':'middle','font-size':19,'font-weight':900,fill:'#3a414d'},g4);tx.textContent=gd[0];return [rc,tx,wOut(gw,gd[1])]});
      o.p=[];for(var k4=0;k4<11;k4++) o.p.push(sv('circle',{cx:12+k4*(GW-24)/10,cy:58,r:3.4,fill:LXOFF},g4));
      o.paint=function(){
        var tv=Math.round(rt.t[c]||0),best=-1,bd=1e9;o.g.forEach(function(gg,j){var dd=Math.abs(gg[2]-tv);if(dd<bd){bd=dd;best=j}});
        if(bd>12) best=-1;
        var pw=Math.abs(lxOut(c)),key=best+'|'+Math.round(pw/9);if(o.key===key) return;o.key=key;
        o.g.forEach(function(gg,j){var on=j===best;gg[0].setAttribute('fill',on?'#ffd84a':'#11141a');gg[1].setAttribute('fill',on?'#1b1b1b':'#3a414d')});
        o.p.forEach(function(d,j){var vv=(j+.5)/11*100;d.setAttribute('fill',vv<=pw?lxCol(vv):LXOFF)});
        if(hd){var tx=best>=0?o.g[best][1].textContent:'\u2013';if(hd.textContent!==tx) hd.textContent=tx}
      };
    }else if(t==='lp'){
      var lcs=[c].concat(it.cs||[]).filter(isActive),grid=document.createElement('div');grid.className='lx-lpg';box.appendChild(grid);
      o.bs=lcs.map(function(lc){
        var b=document.createElement('button');b.type='button';b.className='lx-lb';
        var dot=document.createElement('i');var nm=document.createElement('span');nm.textContent=tagOf(lc)+' \u00b7 '+C.ch[lc].name;b.appendChild(dot);b.appendChild(nm);
        var lp=0,lpd=false;
        b.addEventListener('pointerdown',function(){lpd=false;clearTimeout(lp);lp=setTimeout(function(){lpd=true;if(S.estop||S.play) return;var any=lcs.some(function(x){return rt.t[x]>0});
          lcs.forEach(function(x){if(C.ch[x].kind!=='light'){C.ch[x].kind='light';syncChannel(x)}setT(x,any?0:(C.ch[x].bright||100),false)});feedback('hold');save()},650)});
        ['pointerup','pointercancel','pointerleave'].forEach(function(ev){b.addEventListener(ev,function(){clearTimeout(lp)})});
        b.addEventListener('contextmenu',function(e){e.preventDefault()});
        b.addEventListener('click',function(){if(lpd){lpd=false;return}noteInput();if(S.estop||S.play) return;
          if(lxpRun(it)) lxpStop(true,it);
          if(C.ch[lc].kind!=='light'){C.ch[lc].kind='light';syncChannel(lc);save()}setT(lc,rt.t[lc]>0?0:(C.ch[lc].bright||100),false)});
        grid.appendChild(b);return [b,lc];
      });
      if(it.pr){
        var pg=document.createElement('button');pg.type='button';pg.className='lx-pg';box.appendChild(pg);o.pg=pg;
        pg.addEventListener('click',function(){noteInput();if(lxpRun(it)){lxpStop(false,it);return}if(S.estop||S.play) return;
          lxpStart(it,lcs.filter(function(x){return C.ch[x].kind==='light'}));feedback('ok')});
      }
      o.paint=function(){var run=!!lxpRun(it),key=o.bs.map(function(q){return rt.t[q[1]]>0?1:0}).join('')+(S.estop?'e':'')+(run?'r':'');if(o.key===key) return;o.key=key;
        if(o.pg){var pt=(run?'\u25A0 ':'\u25B6 ')+LXPN[it.pr];if(o.pg.textContent!==pt) o.pg.textContent=pt;o.pg.setAttribute('aria-pressed',String(run))}
        o.bs.forEach(function(q){q[0].classList.toggle('on',rt.t[q[1]]>0);q[0].setAttribute('aria-pressed',String(rt.t[q[1]]>0));q[0].disabled=!!S.estop});};
    }else{
      var tw=document.createElement('div');tw.className='lx-tkw';var sp=document.createElement('span');tw.appendChild(sp);box.appendChild(tw);
      var sp1=document.createElement('b'),sp2=document.createElement('b');sp2.setAttribute('aria-hidden','true');sp.appendChild(sp1);sp.appendChild(sp2);
      o.pend='';var SEPK='   \u2022   ';
      function msg(){
        var m=[];if(S.estop) m.push('E-STOP ON');
        if(!S.connected) m.push('HUB NOT CONNECTED'); else m.push('HUB ACTIVE');
        if(CRZ.on){var ks=Object.keys(CRZ.v);m.push(ks.length?'CRUISE '+ks.map(function(k){return tagOf(+k)+' '+mSgn(CRZ.v[k])+'%'}).join(' '):'CRUISE ON')}
        var mv=activeIdx().filter(function(i){return C.ch[i].kind!=='light'&&Math.abs(lxOut(i))>=10}).map(function(i){return tagOf(i)+' '+mSgn(Math.round(lxOut(i)/10)*10)+'%'});
        if(mv.length) m.push(mv.join('  '));
        var p=-1;if(NB&&NB.battery){try{p=+NB.battery()}catch(e){}}if(p>=0) m.push('PHONE '+p+'%');
        var ap=activeProfile();m.push(ap&&ap.name?ap.name:'MK6');
        return m.join('   \u2022   ');
      }
      function skey(){return [S.estop?1:0,S.connected?1:0,CRZ.on?Object.keys(CRZ.v).length+1:0].join('')}
      function apply(restart){var tx=msg();o.sk=skey();if(sp1.textContent===tx+SEPK) return;sp1.textContent=tx+SEPK;sp2.textContent=tx+SEPK;var dur=Math.max(5,tx.length*([0,.22,.15,.09][it.sp||2]));sp.style.animationDuration=dur.toFixed(1)+'s';
        if(restart){sp.style.animation='none';void sp.offsetWidth;sp.style.animation='';sp.style.animationDuration=dur.toFixed(1)+'s'}}
      sp.addEventListener('animationiteration',function(){apply(false)});apply(false);
      // hub, E-Stop and Cruise changes show at once; the rest waits for the next pass
      o.paint=function(){if(o.sk!==skey()) apply(true)};
    }
    return o;
  }
  // Live frames: a widget's rim turns green while its motor runs, red at full stroke, and blinks red on E-Stop
  var LVF_T=0;
  function lvFrames(){
    var nw=Date.now();if(nw-LVF_T<110) return;LVF_T=nw;
    var on=store.prefs.lframe!==false&&!bdEditing, full=(C.zone||100)*0.97;
    bdW.forEach(function(w){
      var el=w.el,it=w.it;if(!el||!it) return;
      var st='';
      if(on&&it.k!=='e'&&it.k!=='ps'){
        if(S.estop) st=chOfIt(it).length?'lv-stop':'';
        else chOfIt(it).forEach(function(c){
          if(st==='lv-lim'||!C.ch[c]) return;
          var t=Math.abs(rt.t[c]||0), o=Math.abs(rt.o[c]||0);
          if(t>=full&&o>=3) st='lv-lim'; else if(o>=3||(C.ch[c].kind==='light'&&t>0)) st='lv-run';
        });
      }
      if(el.__lv!==st){if(el.__lv) el.classList.remove(el.__lv);if(st) el.classList.add(st);el.__lv=st}
    });
  }
  function paintBoard(){
    (LXPS||[]).slice().forEach(function(P){if((C.board||[]).indexOf(P.it)<0) lxpStop(true,P.it)});
    if(!bdW||!bdW.length) return;
    mirrorPairs();
    paintPads();
    lvFrames();
    bdW.forEach(function(w){
      if(w.el&&w.el.__xyd) xyDots(w);
      if(w.es){
        w.es.classList.toggle('on',!!S.estop);
        w.es.textContent=S.estop?'RELEASE':'E-STOP';
      }else if(w.lb){
        var lv=rt.t[w.it.c]>0, lmd=lightMode(w.it.c);
        w.lb.classList.toggle('on',lv);w.lb.classList.toggle('blink',lmd===4);
        var lt=w.lb.firstChild&&w.lb.firstChild.nodeType===3?w.lb.firstChild:null, ltx=LMODES[lmd].t;
        if(!lt){lt=document.createTextNode('');w.lb.insertBefore(lt,w.lb.firstChild)}
        if(w.lmd!==lmd){w.lmd=lmd;lt.data=ltx}
        if(w.lvl) [].forEach.call(w.lvl.children,function(q,i){q.classList.toggle('on',lmd>0&&i<lmd)});
        w.lb.disabled=S.estop||!!S.play;
        if(w.out){var lpt=lv?Math.round(rt.t[w.it.c])+'%':'0%';if(w.out.textContent!==lpt) w.out.textContent=lpt}
      }else if(w.spdt){
        var sd=w.spdt, sps=sd.pos();
        sd.sw.setAttribute('data-pos',sps||'n');sd.sw.setAttribute('aria-checked',String(sps==='b'));
        sd.la.classList.toggle('on',sps==='a');sd.lb.classList.toggle('on',sps==='b');
        sd.sw.disabled=S.estop||!!S.play;
      }else if(w.auto){
        var ac0=w.auto.it.c, ar=AUTOT[ac0]?Math.max(0,Math.ceil(w.auto.it.s-(performance.now()-AUTOT[ac0])/1000)):0;
        var at0=AUTOT[ac0]?ar+' s':'ON';
        if(w.auto.t.textContent!==at0) w.auto.t.textContent=at0;
        var as0=(w.auto.it.s+' s limit \u00b7 tap to change');
        if(w.auto.s.textContent!==as0) w.auto.s.textContent=as0;
        w.auto.t.parentNode.classList.toggle('over',!!AUTOT[ac0]&&ar<=3);
        w.auto.t.parentNode.classList.toggle('run',!AUTOT[ac0]);
      }else if(w.yr){
        var yv0r=rt.t[w.yr.c], yv0=wIn(w.yr.it,yv0r);
        if(w.out) w.out.textContent=fmtV(yv0r);
        if(w.yr.m) w.yr.m.upd();
        if(w.yr.el){var ynar=w.yr.el.clientWidth<300;if(w.yr.el.classList.contains('yr-nar')!==ynar) w.yr.el.classList.toggle('yr-nar',ynar)}
        var yrp=RAMP[w.yr.c];if(w.yr.bar){var yon=!!(yrp&&yrp.d>0);if(w.yr.bar.hidden===yon) w.yr.bar.hidden=!yon;if(yon){var yf=Math.min(1,(performance.now()-yrp.t0)/(yrp.d*1000));w.yr.bar.firstChild.style.width=Math.round(yf*100)+'%'}}
        w.yr.bs.forEach(function(b){var d=+b.getAttribute('data-d');b.classList.toggle('on',d===0?yv0===0:(d>0?yv0>0:yv0<0));b.disabled=S.estop||!!S.play});
      }else if(w.mtr){
        w.mtr.upd();
      }else if(w.dial){
        var dvr=rt.t[w.dial.c], dv=wIn(w.it,dvr);if(w.it.ow&&dv<0) dv=0;
        if(w.out) w.out.textContent=fmtV(dvr);
        w.dial.i.style.transform='rotate('+(w.it.ow?-135+dv/100*270:dv/100*135)+'deg)';
        w.dial.k.setAttribute('aria-valuenow',String(dv));
        w.dial.k.classList.toggle('on',dv!==0);
        if(w.dial.lv!==dv){
          w.dial.lv=dv;w.dial.sg.forEach(function(q){var on=w.it.ow?q.v<=dv&&dv>0:(q.v>0&&q.v<=dv)||(q.v<0&&q.v>=dv),col=on?mCol(q.v,MTH[(w.it.th===1||w.it.th===2)?w.it.th:0]):'rgba(150,160,175,.32)';if(q.f!==col){q.f=col;q.e.setAttribute('fill',col)}})}
      }else if(w.rsd){
        var rd0=w.rsd,rsel=rd0.cur(),ron=!S.estop&&rd0.on();
        w.rsd.i.style.transform='rotate('+rd0.ang(rsel)+'deg)';
        w.rsd.k.classList.toggle('on',ron);w.rsd.k.setAttribute('aria-valuenow',String(rsel+1));
        var rtxt=(rd0.sc?'P'+(rsel+1):'ABCDEF'.charAt(rd0.ch(rsel)%PER))+(ron?' ON':'');if(w.out&&w.out.textContent!==rtxt) w.out.textContent=rtxt;
        var rlv=ron?Math.min(1,(rd0.sc?rd0.used.reduce(function(a,j){return Math.max(a,Math.abs(rt.t[rd0.b+j]||0))},0):Math.abs(rt.t[rd0.ch(rsel)]))/100):0;
        rd0.dots.forEach(function(q,qi){
          var sel=qi===rsel,lv=sel?Math.round(rlv*20)/20:0,sk=(sel?'s':'o')+lv;if(q.st===sk) return;q.st=sk;
          // like the arc meter: the current position is a bigger red dot, the others small grey dots
          q.c.setAttribute('fill',sel?'var(--danger,#E03E3E)':'#8a93a0');
          q.c.setAttribute('r',sel?'3.6':'2.4');
          q.c.setAttribute('opacity',sel?String(.7+.3*lv):'.55');
          q.h.setAttribute('opacity',String(.35*lv));
        });
      }else if(w.stw){
        var sv0=wIn(w.it,rt.t[w.stw.c]);
        w.stw.k.style.transform='rotate('+(sv0/100*w.stw.rg)+'deg)';
        (function(){var rg=w.stw.rg,cv=Math.max(-100,Math.min(100,sv0)),sg=cv<0?-1:1,m=Math.abs(cv),B=[0,55,80,100];
          w.stw.zs.forEach(function(pg,zi){
            var lo=B[zi],hi=Math.min(B[zi+1],m),pts='';
            if(m>lo){var n=Math.max(2,Math.ceil((hi-lo)/100*rg/4));pts='50,50';
              for(var q=0;q<=n;q++){var a=sg*(lo+(hi-lo)*q/n)/100*rg,r=a*Math.PI/180;pts+=' '+(50+70*Math.sin(r)).toFixed(2)+','+(50-70*Math.cos(r)).toFixed(2)}}
            if(pg._p!==pts){pg._p=pts;pg.setAttribute('points',pts)}})})();
        w.stw.k.setAttribute('aria-valuenow',String(sv0));
        if(w.out) w.out.textContent=fmtV(rt.t[w.stw.c]);
      }else if(w.lev){
        var lv0=wIn(w.it,rt.t[w.lev.c]),li0=0,lb0=1e9;
        w.lev.l.forEach(function(gd,gi){var dd=Math.abs(gd[1]-lv0);if(dd<lb0){lb0=dd;li0=gi}});
        w.lev.k.style.top=w.lev.y(li0)+'%';
        w.lev.b.forEach(function(b,i){b.classList.toggle('on',i===li0&&lb0<=8)});
        if(w.out) w.out.textContent=fmtV(rt.t[w.lev.c]);
      }else if(w.dpd){
        var dd0=w.dpd.r();
        Object.keys(w.dpd.bs).forEach(function(k){w.dpd.bs[k].classList.toggle('on',!!dd0[k]);w.dpd.bs[k].disabled=S.estop||!!S.play});
        if((S.estop||S.play)&&Object.keys(dd0).length) w.dpd.clr();
      }else if(w.gear){
        var gv=wIn(w.it,rt.t[w.gear.c]), gi0=-1, gbest=1e9;
        w.gear.list.forEach(function(gd,gi){var dd=Math.abs(gd[1]-gv);if(dd<gbest){gbest=dd;gi0=gi}});
        if(gbest>8) gi0=-1;
        if(w.out) w.out.textContent=fmtV(rt.t[w.gear.c]);
        w.gear.bs.forEach(function(b,i){b.classList.toggle('on',i===gi0);b.disabled=S.estop||!!S.play});
      }else if(w.vw){
        paintVw(w.vw);
      }else if(w.lx){
        w.lx.paint();
      }else if(w.sess){
        var sm=SESS.ms, tx0=fmtSess(sm), aMs=(w.it.a||0)*60000;
        if(w.sess.t.textContent!==tx0) w.sess.t.textContent=tx0;
        var st=(w.it.a?'Alert '+w.it.a+' min':'No alert')+' \u00b7 hold to reset';
        if(w.sess.s.textContent!==st) w.sess.s.textContent=st;
        w.sess.b.classList.toggle('run',!!S.connected);
        w.sess.b.classList.toggle('over',!!aMs&&sm>=aMs);
      }else if(w.tg){
        var tv=rt.t[w.it.c], ton=tv!==0;
        if(w.out) w.out.textContent=fmtV(tv);
        if(w.tgs==='dir'){
          w.tg.forEach(function(b){
            var d=+b.getAttribute('data-d');
            var tvu=wIn(w.it,tv);b.classList.toggle('on',d===(tvu>0?1:tvu<0?-1:0)&&(d!==0||!ton));
            b.disabled=S.estop||!!S.play;
          });
        }else{
          var tb0=w.tg[0];
          tb0.classList.toggle('on',ton);tb0.setAttribute('aria-checked',String(ton));
          tb0.disabled=S.estop||!!S.play;
          var tt=tb0.querySelector('.tx,.lbl');if(tt) tt.textContent=ton?'ON':'OFF';
          if(w.bar) w.bar.style.width=Math.min(100,Math.abs(tv))+'%';
        }
      }else if(w.mix){
        var z0=w.mix[0], mv0=Math.round(wIn(w.it,rt.t[z0.c])*100/z0.r);
        if(w.out&&!w.drag) w.out.textContent=fmtV(mv0);
        if(w.rng&&!w.drag&&+w.rng.value!==mv0) w.rng.value=String(mv0);
      }else if(w.it.k==='s'){
        var v=rt.t[w.it.c], vu=wIn(w.it,v);
        if(w.out) w.out.textContent=fmtV(v);
        // Train: the lever rests at the centre; a green mark shows the speed that is being kept
        if(w.trn){if(w.trmk){w.trmk.style.setProperty('--tv',String(vu));w.trmk.classList.toggle('on',v!==0)}}
        else if(w.rng&&!w.drag&&+w.rng.value!==vu) w.rng.value=String(vu);
      }
      if(w.pp) w.pp();
    });
  }
  function bdEditLocked(){return (!!S.connected&&RH()||!!store.prefs.bdlock)&&!bdEditing}
  function bdEditPaint(){
    if(!bdEditBtn) return;
  var lk=bdEditLocked();bdEditBtn.disabled=lk;
    bdEditBtn.setAttribute('aria-pressed',String(bdEditing));
    bdEditBtn.textContent=bdEditing?'Done editing':lk?(store.prefs.bdlock?'Board locked':'Stop the hub to edit the board'):'Edit board';
    bdEditBtn.classList.toggle('bd-lockd',!bdEditing&&!!store.prefs.bdlock);
    var on=!!store.prefs.bdlock;document.documentElement.classList.toggle('bdlk',on);
    ['#bdLock','#dbLock'].forEach(function(q){var bl=$(q);if(bl&&bl._on!==on){bl._on=on;bl.setAttribute('aria-pressed',String(on));bl.innerHTML=icoSvg(on?'lock':'unlock','padlock');bl.setAttribute('aria-label',tr2(on?'Board locked':'Board unlocked'))}})
  }
  function bdEditEnd(why){bdEditing=false;dashAdd=false;bdPick=null;snapBoard();syncBoard();if(why) toast('Hub started: board editing ended.')}
  bdEditBtn.addEventListener('click',function(){if(bdEditLocked()){toast(store.prefs.bdlock?'Board locked. Tap the lock to unlock.':'Stop the hub to edit the board.');return}bdEditing=!bdEditing;if(!bdEditing) snapBoard();else{bdPick=null;if(!dashOn()) toast('Tap a widget to show its tools.')}syncBoard()});
  // the lock on the Board card (and in the landscape bar): widgets ignore touches, so the page can be scrolled with no accidental moves
  function bdLockTog(){store.prefs.bdlock=!store.prefs.bdlock;save();if(store.prefs.bdlock&&bdEditing) bdEditEnd();if(store.prefs.bdlock) feedback('ok');bdEditPaint();toast(store.prefs.bdlock?'Board locked: widgets ignore touches, scroll freely.':'Board unlocked: widgets work again.')}
  $('#bdLock').addEventListener('click',bdLockTog);$('#dbLock').addEventListener('click',function(){dashAdd=false;bdLockTog()});
  $('#dbEdit').addEventListener('click',function(){if(!bdEditing&&store.prefs.bdlock){toast('Board locked. Tap the lock to unlock.');return}bdEditing=!bdEditing;if(!bdEditing){dashAdd=false;snapBoard()}syncBoard()});
  $('#dbAdd').addEventListener('click',function(){dashAdd=!dashAdd;syncBoard()});
  // build 217: the add-widget panel closes with ×, Back (see mk6Back), + Add again or a tap outside it
  function dashAddClose(){if(!dashAdd) return false;dashAdd=false;syncBoard();return true}
  window.mk6AddClose=dashAddClose;
  $('#bdAddX').addEventListener('click',function(){dashAddClose();feedback('tap')});
  document.addEventListener('pointerdown',function(e){if(!dashAdd||!bdEditing||!dashOn()) return;var t=e.target;
    if(t.closest&&t.closest('#bdEditor,#dashBar,.v2-top,#gEdit,#toast')) return;dashAddClose();e.preventDefault();e.stopPropagation()},true);
  var rstT=0;
  $('#dbReset').addEventListener('click',function(){
    var b=$('#dbReset');
    if(!rstT){b.textContent='Tap again';rstT=setTimeout(function(){rstT=0;b.textContent='Reset'},3000);return}
    clearTimeout(rstT);rstT=0;b.textContent='Reset';
    dashOn();
    BD_UNDO.push({board:JSON.parse(JSON.stringify(C.board))});if(BD_UNDO.length>20)BD_UNDO.shift();
    C.board.forEach(function(o){delete o[DG.k]});save();syncBoard();toast('Layout reset. Back undoes it.')});
  var DTPL={
    car:[{k:'s',c:0,w:1,v:true,g:[0,0,12,24]},{k:'l',c:2,w:1,g:[12,0,13,7]},{k:'b',c:0,w:1,g:[12,7,13,7]},
         {k:'t',c:3,y:'dir',w:1,g:[25,0,14,7]},{k:'l',c:4,w:1,g:[25,7,14,7]},{k:'e',w:1,g:[39,0,9,14]},{k:'s',c:1,w:1,g:[12,14,36,10]}],
    exc:[{k:'s',c:0,w:1,v:true,g:[0,0,7,24]},{k:'d',c:2,d:5,e:3,f:4,m:'axis',w:2,g:[7,0,34,24]},{k:'s',c:1,w:1,v:true,g:[41,0,7,24]}],
    mon:[{k:'i',c:0,w:1,g:[0,0,8,24]},{k:'f',c:0,w:1,g:[8,0,16,16]},{k:'s',c:0,w:1,g:[8,16,16,8]},{k:'k',c:0,w:1,g:[24,0,24,12]},{k:'y',c:0,w:1,p:80,d:4,sc:1,g:[24,12,24,12]}],
    four:[{k:'f',c:0,w:1,g:[0,0,12,10]},{k:'f',c:1,w:1,g:[12,0,12,10]},{k:'f',c:2,w:1,g:[24,0,12,10]},{k:'f',c:3,w:1,g:[36,0,12,10]},{k:'j',c:0,d:1,m:'axis',w:1,g:[0,10,22,14]},{k:'k',c:0,w:1,g:[22,10,26,14]}],
    dual:[{k:'j',c:0,d:1,m:'axis',w:1,g:[0,0,19,24]},{k:'e',w:1,g:[19,0,10,8]},{k:'l',c:4,w:1,g:[19,8,10,8]},{k:'b',c:0,w:1,g:[19,16,10,8]},
          {k:'j',c:2,d:3,m:'axis',w:1,g:[29,0,19,24]}]
  };
  function dtplMine(){
    var box=$('#dtplMine');box.textContent='';
    var L2=store.prefs.tpls;
    $('#dtplMineH').hidden=!L2.length;
    L2.forEach(function(t,i){
      var row=document.createElement('div');row.className='dtpl-row';
      var b=document.createElement('button');b.type='button';b.className='btn';b.setAttribute('data-my',String(i));
      b.appendChild(document.createTextNode(t.name));
      var sm=document.createElement('small');sm.textContent=t.board.length+' widget'+(t.board.length===1?'':'s');b.appendChild(sm);
      var x=document.createElement('button');x.type='button';x.className='btn dtpl-del';x.setAttribute('data-del',String(i));x.setAttribute('aria-label','Delete template '+t.name);x.textContent='\u2715';
      row.appendChild(b);row.appendChild(x);box.appendChild(row);
    });
    $('#dtplSave').disabled=!C.board.length;
  }
  // build 164: arrange the widgets already on the board (nothing added or removed)
  var BIGK={j:1,xy:1,dp:1,lv:1,ax:1,sw:1};
  function arBig(o){return !!BIGK[o.k]||((o.k==='s'||o.k==='m')&&o.v)}
  function arMeter(o){return o.k==='f'||o.k==='i'||o.k==='k'}
  // lay items out in a box as rows; widths follow each widget's minimum width; returns false if they do not fit
  function arPack(items,x,y,w,h,out){
    var n=items.length;if(!n) return true;
    var best=null;
    for(var R=1;R<=n;R++){
      var per=Math.ceil(n/R),rows=[],ok=true;
      for(var r=0;r<R;r++){var seg=items.slice(r*per,(r+1)*per);if(seg.length) rows.push(seg)}
      var RH=rows.length,rhs=[];for(var r2=0;r2<RH;r2++) rhs.push(Math.floor(h/RH)+(r2<h%RH?1:0));
      var cand=[],yy=y;
      rows.forEach(function(seg,ri){
        var mins=seg.map(function(o){return dmin(o)}),wt=seg.map(function(o,k){return Math.max(mins[k][0],arBig(o)||o.k==='d'?14:8)}),sm=wt.reduce(function(a,v){return a+v},0);
        if(mins.reduce(function(a,m){return a+m[0]},0)>w){ok=false;return}
        var xx=x,left=w;
        seg.forEach(function(o,k){var ww=k===seg.length-1?left:Math.max(mins[k][0],Math.round(w*wt[k]/sm));
          if(ww<mins[k][0]||rhs[ri]<mins[k][1]) ok=false;cand.push([o,[xx,yy,ww,rhs[ri]]]);xx+=ww;left-=ww});
        if(left<0) ok=false;yy+=rhs[ri]});
      if(!ok) continue;
      // prefer cells close to square (a grid unit is about square)
      var sc=cand.reduce(function(a,c){var g=c[1];return a+Math.abs(Math.log(g[2]/g[3]))},0);
      if(!best||sc<best.sc) best={sc:sc,c:cand};
    }
    if(!best) return false;
    best.c.forEach(function(c){out.push(c)});return true;
  }
  function arLayout(kind){
    var b=C.board,gx=DG.x,gy=DG.y,out=[],ok=false;if(!b.length) return false;
    if(kind==='sides'){
      var big=b.filter(arBig).slice(0,2),rest=b.filter(function(o){return big.indexOf(o)<0});
      if(!big.length) return false;
      var sw=big.map(function(o){return Math.max(dmin(o)[0],Math.round(gx/4))});
      if(!rest.length&&big.length===2){sw=[gx>>1,gx-(gx>>1)]}
      var L=sw[0],Rw=big.length>1?sw[1]:0;
      out.push([big[0],[0,0,L,gy]]);if(big[1]) out.push([big[1],[gx-Rw,0,Rw,gy]]);
      ok=arPack(rest,L,0,gx-L-Rw,gy,out);
    } else if(kind==='top'){
      var mt=b.filter(arMeter),rs=b.filter(function(o){return !arMeter(o)});
      if(!mt.length||!rs.length) return false;
      var th=mt.reduce(function(a,o){return Math.max(a,dmin(o)[1])},0);th=Math.max(th,Math.round(gy/3));
      ok=arPack(mt,0,0,gx,th,out)&&arPack(rs,0,th,gx,gy-th,out);
    } else ok=arPack(b.slice(),0,0,gx,gy,out);
    if(!ok) return false;
    BD_UNDO.push({board:JSON.parse(JSON.stringify(C.board))});if(BD_UNDO.length>20)BD_UNDO.shift();
    out.forEach(function(c){c[0][DG.k]=c[1]});
    save();syncBoard();return true;
  }
  window.mk6Arrange=arLayout;
  function dtplApply(board,label){
    dashOn();
    BD_UNDO.push({board:JSON.parse(JSON.stringify(C.board))});if(BD_UNDO.length>20)BD_UNDO.shift();
    C.board=cleanBoard(JSON.parse(JSON.stringify(board)));
    if(DG.k!=='g') C.board.forEach(function(o){if(o.g){o[DG.k]=o.g.slice()}});
    dashTplShow(false);dashAdd=false;save();syncBoard();toast(label+' layout. Back undoes it.');
  }
  /* ---- Joystick settings dialog ---- */
  var jcItem=null;
  function jcPaint(){
    var j=jcItem&&jcItem.jc||{dz:0,sn:100,lm:100,ax:'f'};
    $('#jcDz').value=j.dz;$('#jcSn').value=j.sn;$('#jcLm').value=j.lm;
    $('#jcDzO').textContent=j.dz+'%';$('#jcSnO').textContent=j.sn+'%';$('#jcLmO').textContent=j.lm+'%';
    [].forEach.call($('#jcAx').querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-ax')===j.ax))});
  }
  function jcSwPaint(){
    var it=jcItem;$('#jcSwBox').hidden=!(it&&it.k==='j');
    [].forEach.call($('#jcSw').querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-sw')===(it&&it.sw?'1':'0')))});
  }
  [].forEach.call($('#jcSw').querySelectorAll('button'),function(b){b.addEventListener('click',function(){
    if(!jcItem) return;if(b.getAttribute('data-sw')==='1') jcItem.sw=1; else delete jcItem.sw;
    save();jcSwPaint();syncBoard();
  })});
  function jcShow(it){jcItem=it;jcPaint();jcSwPaint();$('#jcDlg').hidden=false}
  function jcRead(ax){
    if(!jcItem) return;
    var o=cleanJc({dz:+$('#jcDz').value,sn:+$('#jcSn').value,lm:+$('#jcLm').value,ax:ax||(jcItem.jc&&jcItem.jc.ax)||'f'});
    if(o) jcItem.jc=o; else delete jcItem.jc;
    save();jcPaint();
  }
  ['#jcDz','#jcSn','#jcLm'].forEach(function(q){$(q).addEventListener('input',function(){jcRead()})});
  [].forEach.call($('#jcAx').querySelectorAll('button'),function(b){b.addEventListener('click',function(){jcRead(b.getAttribute('data-ax'))})});
  $('#jcReset').addEventListener('click',function(){if(jcItem){delete jcItem.jc;save();jcPaint()}});
  ['#jcDz','#jcSn','#jcLm'].forEach(function(q){
    var inp=$(q), out=$(q+'O').parentNode===inp.parentNode?$(q+'O'):null;
    if(!out) return;
    var wrap=document.createElement('div');wrap.className='jcst';
    function mkb(t,d,l){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t;b.setAttribute('aria-label',l);
      b.addEventListener('click',function(e){e.preventDefault();inp.value=String(Math.max(+inp.min,Math.min(+inp.max,(+inp.value)+d*(+inp.step||1))));inp.dispatchEvent(new Event('input',{bubbles:true}))});return b}
    out.parentNode.insertBefore(wrap,out);
    wrap.appendChild(mkb('\u2212',-1,'Decrease'));wrap.appendChild(out);wrap.appendChild(mkb('+',1,'Increase'));
  });
  $('#jcDone').addEventListener('click',function(){$('#jcDlg').hidden=true;jcItem=null});
  /* ---- Export / import layout ---- */
  function lxShow(mode){
    var ta=$('#lxText');
    $('#dashTpl').hidden=true;$('#lxDlg').hidden=false;
    if(mode==='export'){
      ta.value=JSON.stringify({mk6layout:1,board:C.board.map(function(o){var c=JSON.parse(JSON.stringify(o));return c})});
      $('#lxHelp').textContent='Copy this text to keep or share your layout.';
      $('#lxImport').hidden=true;$('#lxCopy').hidden=false;
      try{ta.focus();ta.select()}catch(e){}
    }else{
      ta.value='';
      $('#lxHelp').textContent='Paste a layout here, then press Import. It replaces the current layout. Back undoes it.';
      $('#lxImport').hidden=false;$('#lxCopy').hidden=true;
      try{ta.focus()}catch(e){}
    }
  }
  $('#lxExp').addEventListener('click',function(){
    if(!C.board.length){toast('Nothing to export yet.');return}
    lxShow('export')});
  $('#lxImp').addEventListener('click',function(){lxShow('import')});
  $('#lxX').addEventListener('click',function(){$('#lxDlg').hidden=true});
  $('#lxCopy').addEventListener('click',function(){
    var ta=$('#lxText');ta.focus();ta.select();
    var ok=false;try{ok=document.execCommand('copy')}catch(e){}
    if(!ok&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(ta.value).then(function(){toast('Copied.')},function(){toast('Select the text and copy it.')});return}
    toast(ok?'Copied.':'Select the text and copy it.');
  });
  $('#lxImport').addEventListener('click',function(){
    var txt=$('#lxText').value.trim(),o=null;
    try{o=JSON.parse(txt)}catch(e){}
    var list=o&&(Array.isArray(o)?o:(o.mk6layout===1&&Array.isArray(o.board)?o.board:null));
    var b=list?cleanBoard(list):[];
    if(!b.length){toast('That is not a valid layout.',4000);return}
    $('#lxDlg').hidden=true;
    dtplApply(b,'Imported');
  });
  /* Wallpaper: one image for portrait and one for landscape, kept in this phone only */
  var WALL={p:'',l:'',fit:{p:'fill',l:'fill'}},wallLast='';
  try{WALL.p=localStorage.getItem('mk6wp')||'';WALL.l=localStorage.getItem('mk6wl')||'';WALL.fit.p=localStorage.getItem('mk6wfp')==='stretch'?'stretch':'fill';WALL.fit.l=localStorage.getItem('mk6wfl')==='stretch'?'stretch':'fill'}catch(e){}
  function wallSlot(){return document.documentElement.classList.contains('dash-l')?'l':'p'}
  function wallEl(){
    var e=document.getElementById('wallBg');
    if(!e){e=document.createElement('div');e.id='wallBg';e.setAttribute('aria-hidden','true');document.body.insertBefore(e,document.body.firstChild)}
    return e;
  }
  function wallTop(){var bar=document.querySelector('header.bar');var t=bar?Math.round(bar.getBoundingClientRect().bottom):0;wallEl().style.top=Math.max(0,t)+'px'}
  function wallFitOf(sl){var f=WALL.fit&&WALL.fit[sl];return f==='stretch'?'stretch':'fill'}
  function wallApply(force){
    var R=document.documentElement,sl=wallSlot(),u=R.classList.contains('dash')?WALL[sl]:'';
    var key=sl+'|'+(u?u.length:0)+'|'+wallFitOf(sl);if(key===wallLast&&!force) return;wallLast=key;
    var e=wallEl();
    if(u){
      e.style.backgroundImage='linear-gradient(rgba(0,0,0,.12),rgba(0,0,0,.12)),url("'+u+'")';
      e.style.backgroundSize=wallFitOf(sl)==='stretch'?'100% 100%':'cover';
      R.classList.add('has-wall');wallTop();
    }else{e.style.backgroundImage='';R.classList.remove('has-wall')}
  }
  new MutationObserver(function(){wallApply()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  wallApply();
  window.addEventListener('resize',function(){if(document.documentElement.classList.contains('has-wall')) wallTop()});
  try{var wb=document.querySelector('header.bar');if(wb&&window.ResizeObserver) new ResizeObserver(function(){if(document.documentElement.classList.contains('has-wall')) wallTop()}).observe(wb)}catch(e){}
  window.onWallpaper=function(slot,url){
    if(!url){toast('No image was chosen.');return}
    slot=slot==='l'?'l':'p';
    try{localStorage.setItem(slot==='l'?'mk6wl':'mk6wp',url)}catch(e){toast('The image is too large to save.');return}
    WALL[slot]=url;wallLast='';wallApply();
    toast('Wallpaper set for '+(slot==='l'?'landscape':'portrait')+'.');
  };
  function wallLabel(){$('#wallH').textContent=wallSlot()==='l'?'Wallpaper (landscape)':'Wallpaper (portrait)';$('#wallClr').disabled=!WALL[wallSlot()];$('#wallFit').disabled=!WALL[wallSlot()];$('#wallFit').textContent=wallFitOf(wallSlot())==='stretch'?'Fit: Stretch':'Fit: Fill'}
  $('#wallPick').addEventListener('click',function(){
    var sl=wallSlot();
    if(NB&&NB.pickWallpaper){try{NB.pickWallpaper(sl)}catch(e){toast('Could not open the image picker.')}return}
    var f=document.createElement('input');f.type='file';f.accept='image/*';
    f.addEventListener('change',function(){
      var file=f.files&&f.files[0];if(!file){return}
      var img=new Image(),url=URL.createObjectURL(file);
      img.onload=function(){
        var k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');
        c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        URL.revokeObjectURL(url);window.onWallpaper(sl,c.toDataURL('image/jpeg',.8));wallLabel();
      };
      img.onerror=function(){window.onWallpaper(sl,null)};img.src=url;
    });
    f.click();
  });
  $('#wallFit').addEventListener('click',function(){
    var sl=wallSlot();WALL.fit[sl]=wallFitOf(sl)==='stretch'?'fill':'stretch';
    try{localStorage.setItem(sl==='l'?'mk6wfl':'mk6wfp',WALL.fit[sl])}catch(e){}
    wallApply(true);wallLabel();
  });
  $('#wallClr').addEventListener('click',function(){
    var sl=wallSlot();WALL[sl]='';
    try{localStorage.removeItem(sl==='l'?'mk6wl':'mk6wp')}catch(e){}
    wallLast='';wallApply();wallLabel();toast('Default background restored.');
  });
  function dashTplShow(on){$('#dashTpl').hidden=!on;if(on){$('#dtplName').value='';dtplMine();wallLabel();var bl=function(){try{document.activeElement&&document.activeElement.blur()}catch(e){}};bl();setTimeout(bl,60)}}
  $('#dtplSave').addEventListener('click',function(){
    if(!C.board.length) return;
    dashOn();
    var nm=$('#dtplName').value.replace(/\s+/g,' ').trim().slice(0,24);
    var L2=store.prefs.tpls, ex=-1;
    if(!nm){var k=1;do{nm='My layout '+k;k++}while(L2.some(function(o){return o.name===nm}))}
    L2.forEach(function(o,i){if(o.name===nm) ex=i});
    if(ex<0&&L2.length>=10){toast('Up to 10 templates. Delete one first.');return}
    var bd=JSON.parse(JSON.stringify(C.board));
    if(DG.k!=='g') bd.forEach(function(o){if(o[DG.k]) o.g=o[DG.k].slice()});
    var t={name:nm,board:cleanBoard(bd)};
    if(ex>=0) L2[ex]=t; else L2.push(t);
    save();dtplMine();$('#dtplName').value='';
    toast(ex>=0?('Template "'+nm+'" updated.'):('Saved as "'+nm+'".'));
  });
  $('#dtplName').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('#dtplSave').click()}});
  $('#dtplMine').addEventListener('click',function(e){
    var d=e.target.closest&&e.target.closest('[data-del]');
    if(d){
      var i=+d.getAttribute('data-del');
      if(!d.classList.contains('arm')){d.classList.add('arm');d.textContent='Delete?';setTimeout(function(){if(d.isConnected){d.classList.remove('arm');d.textContent='\u2715'}},3000);return}
      var gone=store.prefs.tpls.splice(i,1)[0];save();dtplMine();if(gone) toast('Template "'+gone.name+'" deleted.');
      return;
    }
    var b=e.target.closest&&e.target.closest('[data-my]');if(!b) return;
    var t=store.prefs.tpls[+b.getAttribute('data-my')];if(t) dtplApply(t.board,t.name);
  });
  $('#dbTpl').addEventListener('click',function(){dashTplShow(true)});
  Array.prototype.forEach.call(document.querySelectorAll('#dtplArr [data-ar]'),function(b){b.addEventListener('click',function(){
    var k=b.getAttribute('data-ar');
    if(arLayout(k)){dashTplShow(false);toast(b.querySelector('b').textContent+'. Back undoes it.')}
    else toast(k==='sides'?'No joystick or tall slider to put at the sides.':k==='top'?'Needs at least one meter and one control.':'Too many widgets to fit. Remove one first.')})});
  // Tidy: pack every widget (same size) to the first free spot, reading order, no gaps
  function dashTidy(){
    if(!dashOn()) return;
    var k=DG.k, list=C.board.filter(function(o){return o.k!=='e'&&o[k]});
    if(!list.length) return;
    BD_UNDO.push({board:JSON.parse(JSON.stringify(C.board))});if(BD_UNDO.length>20)BD_UNDO.shift();
    var order=list.slice().sort(function(a,b){return (a[k][1]-b[k][1])||(a[k][0]-b[k][0])});
    var size=order.map(function(o){return [o[k][2],o[k][3]]});
    // rows: an item joins the current row if its top is within half the row's first height
    var rows=[],cur=null;
    order.forEach(function(o,i){
      if(cur&&o[k][1]<cur.y+cur.h*0.5){cur.m.push(i);cur.h=Math.max(cur.h,size[i][1])}
      else{cur={y:o[k][1],h:size[i][1],m:[i]};rows.push(cur)}
    });
    rows.forEach(function(r){r.m.sort(function(a,b){return order[a][k][0]-order[b][k][0]})});
    order.forEach(function(o){delete o[k]});
    var bad=[], y=0;
    rows.forEach(function(r){
      var x=0,rh=0;
      r.m.forEach(function(i){
        var o=order[i],w=size[i][0],h=size[i][1];
        if(x>0&&x+w>DG.x){x=0;y+=rh;rh=0}
        var t=[x,y,w,h];
        while(dashHits(o,t)&&t[0]+w<DG.x) t[0]++;
        if(dashHits(o,t)||t[0]+w>DG.x||t[1]+h>DG.y){bad.push(o);return}
        o[k]=t;x=t[0]+w;rh=Math.max(rh,h);
      });
      y+=rh;
    });
    if(bad.length) dashAuto();
    save();syncBoard();toast('Widgets tidied. Back undoes it.');
  }
  $('#dbTidy').addEventListener('click',dashTidy);
  $('#dbTplX').addEventListener('click',function(){dashTplShow(false)});
  $('#dashTpl').addEventListener('click',function(e){
    if(e.target===this){dashTplShow(false);return}
    var b=e.target.closest&&e.target.closest('[data-tpl]');if(!b) return;
    var t=DTPL[b.getAttribute('data-tpl')];if(!t) return;
    dtplApply(t,b.firstChild.textContent.trim());
  });
  $('#dbBack').addEventListener('click',function(){
    var u=BD_UNDO.pop();if(!u){syncBoard();return}
    if(u.board){C.board=cleanBoard(u.board);save();syncBoard();toast(u.msg||'Previous layout back.');return}
    if(C.board.length>=16){BD_UNDO.push(u);toast('Board is full.');return}
    var it=u.it, k=DG&&DG.k, g=k&&it[k];
    if(g&&C.board.some(function(o){var h=o[k];return h&&g[0]<h[0]+h[2]&&h[0]<g[0]+g[2]&&g[1]<h[1]+h[3]&&h[1]<g[1]+g[3]})) delete it[k];
    if(k&&!it[k]){var g2=dashFind(it,1);if(!g2){BD_UNDO.push(u);toast('No free space to put it back.');return}it[k]=g2}
    C.board.splice(Math.min(u.q,C.board.length),0,it);
    var n=C.board.length;C.board=cleanBoard(C.board);
    if(C.board.length<n){BD_UNDO.length=0;toast('Could not put it back.')}else toast('Widget put back.');
    save();syncBoard()});
  $('#dbModel').addEventListener('change',function(){
    var v=this.value;if(!v||v===store.active) return;
    var tp=store.profiles.filter(function(p){return p.id===v})[0];
    if(tp&&tp.cfg){
      if(tp.cfg.board&&tp.cfg.board.length){tp.cfg.layout='board';tp.cfg.dash=true}
      else toast('That model has no Board layout yet, so it opens in its own layout.',4500);
    }
    prof.value=v;switchProfile(v);
  });
  $('#dbExit').addEventListener('click',function(){DASH_OFF=true;bdEditing=false;dashAdd=false;save();syncLayout()});
  var dashLastK=dashLand()?'g':'gp';
  window.addEventListener('resize',function(){
    var k=dashLand()?'g':'gp';
    if(k!==dashLastK){dashLastK=k;syncLayout();return}
    if(dashOn()){dashFit();setTimeout(dashFit,250)}
  });
  bdTypes.forEach(function(t){t[1].addEventListener('click',function(){bdBtn=BPRE[t[1].id]?t[1].id:null;bdSetKind(t[0])})});
  function bdPre(){return (bdBtn&&BPRE[bdBtn])||{}}
  bdMode.addEventListener('change',bdFill);
  $('#bdAdd').addEventListener('click',function(){
    if(C.board.length>=16){bdNote.textContent='The board is full (16 controls).';return}
    var v=bdSel.map(function(s){return s.value});
    if(!v[0]&&bdK!=='e'&&bdK!=='z'&&bdK!=='pv'&&bdK!=='rs'&&bdK!=='ps'&&bdK!=='tl'&&!(bdK==='lx'&&bdPre().t==='tk')){bdNote.textContent='Nothing to add.';return}
    var ww=bdWideChk.checked?2:1, m=bdMode.value==='tank'?'tank':'axis', n=v.map(function(x){return Math.round(+x)});
    var hd=!bdSpring.checked;
    if(bdK==='w'){
      if(n[0]===n[1]){bdNote.textContent='Pick two different channels.';return}
      C.board.push({k:'w',c:n[0],d:n[1],w:ww,p:100});
    }
    else if(bdK==='e') C.board.push({k:'e',w:1});
    else if(bdK==='b') C.board.push({k:'b',c:n[0],w:ww});
    else if(bdK==='a') C.board.push({k:'a',c:n[0],w:ww,s:20});
    else if(bdK==='y'||bdK==='v') C.board.push({k:bdK,c:n[0],w:ww,p:Math.round(+$('#bdTgPow').value)||50,d:bdK==='y'?4:1});
    else if(bdK==='f'||bdK==='i'||bdK==='k'){var bp=bdPre(),bo={k:bdK,c:n[0],w:ww};if(bdK==='f'&&bp.nd) bo.nd=1;C.board.push(bo)}
    else if(bdK==='lx'){
      var lt=bdPre().t||'mx',lo={k:'lx',t:lt,w:ww};if(lt!=='tk') lo.c=n[0];
      var hb=Math.floor((n[0]||0)/PER)*PER,act=activeIdx().filter(function(i){return i>=hb&&i<hb+PER&&i!==n[0]});
      if(lt==='mx'){var sg=(C.ss&&C.ss.on&&C.ss.st!==n[0])?C.ss.st:-1;if(sg<0){var stw=C.board.filter(function(x){return x.k==='st'&&x.c!==n[0]})[0];if(stw) sg=stw.c}if(sg>=0) lo.d=sg}
      if(lt==='eq'&&act.length) lo.cs=act.filter(function(i){return C.ch[i].kind!=='light'}).slice(0,5);
      if(lt==='lp'){var ls0=act.filter(function(i){return C.ch[i].kind==='light'}).slice(0,3);if(ls0.length) lo.cs=ls0}
      if(lo.cs&&!lo.cs.length) delete lo.cs;
      C.board.push(lo);
    }
    else if(bdK==='n') C.board.push({k:bdK,c:n[0],w:ww});
    else if(bdK==='u') C.board.push({k:'u',c:n[0],w:ww,p:Math.round(+$('#bdTgPow').value)||50});
    else if(bdK==='g'||bdK==='lv') C.board.push({k:bdK,c:n[0],w:ww});
    else if(bdK==='st') C.board.push({k:'st',c:n[0],w:ww});
    else if(bdK==='xy'||bdK==='xf'){
      if(n[0]===n[1]){bdNote.textContent='Pick two different channels.';return}
      C.board.push({k:bdK,c:n[0],d:n[1],w:ww});
    }
    else if(bdK==='cam'){if(n[1]>=0&&n[0]===n[1]){bdNote.textContent='Pick two different channels.';return}C.board.push({k:'cam',c:n[0],d:n[1],w:2})}
    else if(bdK==='ro') C.board.push({k:'ro',c:n[0],w:ww});
    else if(bdK==='ax') C.board.push({k:'ax',c:n[0],w:ww});
    else if(bdK==='sw'){if(C.board.some(function(o){return o.k==='sw'&&o.c===n[0]})){bdNote.textContent='This channel already has a swing angle widget.';return}C.board.push({k:'sw',c:n[0],w:ww,a:0})}
    else if(bdK==='tl'){var ntl=tlNew();if(!ntl){bdNote.textContent='Up to 10 timelines. Remove one first.';return}var ntw={k:'tl',w:ww,tl:ntl.id};C.board.push(ntw);setTimeout(function(){tlEdit(ntw)},350)}
    else if(bdK==='dp'){
      if(n[1]>=0&&n[0]===n[1]){bdNote.textContent='Pick different channels for each motor.';return}
      C.board.push({k:'dp',c:n[0],d:n[1],w:ww,m:m==='tank'?'tank':'car',p:70});
    }
    else if(bdK==='z') C.board.push({k:'z',w:ww,a:15});
    else if(bdK==='pv') C.board.push({k:'pv',w:2});
    else if(bdK==='ps') C.board.push({k:'ps',w:ww,hd:500,md:0,o0:1,o1:1,o2:1,o3:1,o4:1,o5:1});
    else if(bdK==='rs') C.board.push({k:'rs',w:ww,p:100,ns:6,s:0});
    else if(bdK==='t'){
      var tsy=$('#bdTgStyle').value;
      C.board.push({k:'t',c:n[0],w:tsy==='dir'?2:ww,y:tsy,p:Math.round(+$('#bdTgPow').value)||100});
    }
    else if(bdK==='l'){
      var lcc=C.ch[n[0]];lcc.kind='light';lcc.blink=$('#bdLBlink').value;lcc.bright=Math.round(+$('#bdLBright').value)||100;
      syncChannel(n[0]);C.board.push({k:'l',c:n[0],w:ww});
    }
    else if(bdK==='m'){
      var mt=[];
      n.forEach(function(cv,q){if(cv>=0&&!mt.some(function(z){return z.c===cv})) mt.push({c:cv,r:Math.round(+bdRat[q].value)||100})});
      if(!mt.length){bdNote.textContent='Pick at least one channel.';return}
      if(mt.length<n.filter(function(x){return x>=0}).length){bdNote.textContent='Pick different channels.';return}
      C.board.push({k:'m',t:mt,c:mt[0].c,w:ww,hold:hd,v:false});
    }
    else if(bdK==='s') C.board.push({k:'s',c:n[0],w:ww,hold:hd});
    else{
      var used=(bdK==='j'?n.slice(0,2):n).filter(function(x){return x>=0});
      if(used.some(function(x,i){return used.indexOf(x)!==i})){bdNote.textContent='Pick different channels for each motor.';return}
      if(bdK==='j') C.board.push({k:'j',c:n[0],d:n[1],m:m,w:ww,hold:hd});
      else C.board.push({k:'d',c:n[0],d:n[1],e:n[2],f:n[3],m:m,w:2,hold:hd});
    }
    if(dashOn()){
      var lastIt=C.board[C.board.length-1], lg=lastIt&&dashFind(lastIt,1);
      if(!lg){C.board.pop();save();toast('No space. Make room or remove a widget first.');return}
      lastIt[DG.k]=lg;
      dashAdd=false;
    }
    bdNote.textContent='';wrAutoParts(C.board[C.board.length-1]);save();syncBoard();
  });
  // Hub wiring sketches itself while the board is built: each new widget fills in the part on its channels when the
  // port is still empty (drive -> Motor L, steering -> Servo, lever -> Motor XL, lights -> LED, others -> Motor M).
  // A part the user already picked is never changed.
  function wrPartsOf(it){var o=[],add=function(i,t){if(typeof i==='number'&&i>=0&&i<NMAX) o.push([i,t])},tank=it.m==='tank';
    switch(it.k){
      case 'st':add(it.c,'sv');break;
      case 'lv':add(it.c,'xl');break;
      case 'g':add(it.c,'l');break;
      case 'l':case 'a':add(it.c,'lt');break;
      case 't':add(it.c,it.y==='led'||it.y==='blink'?'lt':'m');break;
      case 'j':case 'dp':add(it.c,'l');add(it.d,tank?'l':'sv');break;
      case 'd':add(it.c,'l');add(it.d,tank?'l':'sv');add(it.e,'m');add(it.f,'m');break;
      case 'w':add(it.c,'m');add(it.d,'m');break;
      case 's':case 'b':case 'u':case 'y':case 'v':case 'xy':case 'xf':add(it.c,'m');if(it.k==='xy'||it.k==='xf') add(it.d,'m');break;
      case 'm':(it.t||[]).forEach(function(q){add(q.c,'m')});break}
    return o.map(function(q){return [q[0],C.ch[q[0]]&&C.ch[q[0]].kind==='light'?'lt':q[1]]})}
  function wrAutoParts(it){if(!it) return;var set=[];if(!Array.isArray(C.pf)) C.pf=[];while(C.pf.length<NMAX) C.pf.push('');
    wrPartsOf(it).forEach(function(q){var i=q[0];if(!isActive(i)||C.pf[i]) return;C.pf[i]=q[1];set.push(tagOf(i)+' '+tr2(({m:'Motor M',l:'Motor L',xl:'Motor XL',bg:'Buggy motor',sv:'Servo',lt:'LED lights'})[q[1]]))});
    if(set.length) setTimeout(function(){toast(tr2('Hub wiring filled in')+': '+set.join(', '),3500)},700)}
  bdSetKind('s');
  if(/[?&]mk6test\b/.test(location.search)) window.__t={toast:function(m,ms){toast(m,ms)},C:C,S:S,rt:rt,store:store,MUTE:MUTE,switchProfile:function(id){switchProfile(id);window.__t.C=C},cleanSeqs:cleanSeqs,compileSeq:compileSeq,cleanBoard:cleanBoard,save:save,syncBoard:syncBoard,paintBoard:paintBoard,WSPEC:WSPEC,wsEdit:wsEdit,hubMsgSet:function(m){hubMsg=m;paintLink()}};
  var sfIdle=$('#sfIdle'), sfWarn=$('#sfWarn');
  function syncSafety(){if(!sfIdle) return;sfIdle.value=String(C.safety.idle);sfWarn.value=String(C.safety.warn);if(sfRun)sfRun.value=String(C.safety.run)}
  sfIdle.addEventListener('change',function(){C.safety.idle=pickOf(sfIdle.value,[0,10,30,60,120],60);save()});
  sfWarn.addEventListener('change',function(){C.safety.warn=pickOf(sfWarn.value,[0,15,30,60],30);save()});

  var optFull=$('#optFull');
  var landMQ=(typeof window.matchMedia==='function')?window.matchMedia('(orientation:landscape) and (max-height:520px)'):null;
  function fullNative(){ if(NB&&NB.immersive){try{NB.immersive(!!store.prefs.full||!!(landMQ&&landMQ.matches))}catch(e){}} }
  function landChange(){fullNative();syncLayout()}
  if(landMQ){ if(landMQ.addEventListener) landMQ.addEventListener('change',landChange); else if(landMQ.addListener) landMQ.addListener(landChange); }
  if(dashOn()) syncLayout();
  optFull.addEventListener('change',function(){store.prefs.full=optFull.checked;save();fullNative()});
  var optSound=$('#optSound'), optHaptic=$('#optHaptic'), optRelink=$('#optRelink');
  function syncApp(){
    if(!optSound) return;
    optSound.checked=store.prefs.sound;optHaptic.checked=store.prefs.haptic;if(optRelink) optRelink.checked=store.prefs.relink;optFull.checked=store.prefs.full;fullNative();
    $('#lang').value=store.prefs.lang;
  }
  optSound.addEventListener('change',function(){store.prefs.sound=optSound.checked;save();if(optSound.checked) beep([700,900],0.09)});
  if(optRelink) optRelink.addEventListener('change',function(){store.prefs.relink=optRelink.checked;save()});
  optHaptic.addEventListener('change',function(){store.prefs.haptic=optHaptic.checked;save();if(optHaptic.checked) feedback('ok')});
  syncSafety();syncApp();

  // ---- Gamepad button mapping ----
  var BTN_NAMES={0:'✕ Cross',1:'○ Circle',2:'□ Square',3:'△ Triangle',4:'L1',5:'R1',10:'L3',11:'R3',12:'D-pad up',13:'D-pad down',14:'D-pad left',15:'D-pad right'};
  // translated text, safe while the language table is still loading
  function mapT(t){try{return tr2(t)}catch(e){return t}}
  // dial selectors the mapping offers: one set per selector on the board, and never fewer than a saved mapping uses
  function gpSwN(){return (C.board||[]).filter(function(it){return it&&it.k==='w'&&isActive(it.c)&&isActive(it.d)}).length}
  function gpDialN(){var n=(C.board||[]).filter(function(it){return it&&it.k==='rs'}).length;
    Object.keys(C.pad.map||{}).forEach(function(b){var m=/^r[png]:(\d)$/.exec(C.pad.map[b]);if(m) n=Math.max(n,+m[1]+1)});return Math.max(1,n)}
  var GPM_N=-1;
  window.mk6GpMapBoard=function(){var n=gpDialN()+'/'+gpSwN();if(n!==GPM_N) buildGpMap()};
  function gpActCh(a){return /^[frlt]\d/.test(a||'')?+a.slice(1):-1}
  // hub 4.0 (proportional) sends 7 power steps; a channel's Max power under 100% never reaches the 7th
  function gpIs40(ch){var sl=Math.floor(ch/PER);return !!(C.hubT&&C.hubT[sl]===4)}
  function gpRowPaint(row){
    var b=row.dataset.b,a=C.pad.map[b]||'',ch=gpActCh(a),lb=row.querySelector('.pmlb'),sel=row.querySelector('.pms select');
    var lt=ch>=0&&!!C.ch[ch]&&C.ch[ch].kind==='light';if(lb) lb.classList.toggle('on',lt);if(sel) sel.classList.toggle('haslb',lt);
    var px=row.querySelector('.pmx');if(!px) return;
    var warn=ch>=0&&!lt&&C.ch[ch]&&gpIs40(ch)&&isActive(ch)&&(C.ch[ch].max||100)<100&&/^[fr]/.test(a);
    var wk=warn?ch+':'+C.ch[ch].max:'';if(px._w!==wk){px._w=wk;
      var wv=px.querySelector('.pmwarn');if(wv) wv.remove();
      if(warn){var d=document.createElement('div');d.className='pmwarn';
        d.appendChild(document.createTextNode('⚠ '+mapT('Max power')+' '+tagOf(ch)+' '+C.ch[ch].max+'% · '+mapT('hub 4.0 never reaches step 7')+' '));
        var fx=document.createElement('button');fx.type='button';fx.className='pmfix';fx.textContent=mapT('Fix');
        fx.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();C.ch[ch].max=100;save();try{syncChannel(ch)}catch(_){}
          Array.prototype.forEach.call(document.querySelectorAll('#gpMap .pm'),gpRowPaint);toast(tagOf(ch)+' · '+mapT('Max power')+' 100%')});
        d.appendChild(fx);px.appendChild(d)}}
    px.hidden=!px.firstChild;
  }
  // live line under a pressed button's row (called each frame while the Gamepad page is open)
  window.mk6GpRowLive=function(){
    Array.prototype.forEach.call(document.querySelectorAll('#gpMap .pm'),function(row){
      var b=row.dataset.b,a=C.pad.map[b]||'',ch=gpActCh(a),px=row.querySelector('.pmx');if(!px) return;
      var on=ch>=0&&C.ch[ch]&&isActive(ch)&&(GP.mb[b]||(GP.rl&&GP.rl[b])||(GP.ah&&GP.ah[b]));
      var lv=px.querySelector('.pml');
      if(!on){if(lv){lv.remove();px.hidden=!px.firstChild}return}
      var v=Math.round(+(rt.o[ch]!=null&&C.ch[ch].kind!=='light'?rt.o[ch]:rt.t[ch])||0),av=Math.min(100,Math.abs(v));
      if(!lv){lv=document.createElement('div');lv.className='pml';lv.innerHTML='<b class="pmlt"></b><span class="pmlb2"><i></i></span><b class="pmlv"></b><span class="pmls"></span>';px.prepend(lv);px.hidden=false}
      var tx=tagOf(ch)+' '+(v<0?'▼':'▲');if(lv._t!==tx){lv._t=tx;lv.querySelector('.pmlt').textContent=tx}
      var bi=lv.querySelector('i'),w=av+'%';if(bi.style.width!==w){bi.style.width=w;bi.style.background=av>75?'#E24B4A':av>40?'#EF9F27':'#1D9E75'}
      var pv=av+'%';if(lv._v!==pv){lv._v=pv;lv.querySelector('.pmlv').textContent=pv}
      var ss=lv.querySelector('.pmls'),stp=gpIs40(ch)&&C.ch[ch].kind!=='light'?Math.min(7,Math.floor(av/100*7+1e-9)):-1,sk=String(stp);
      if(ss._k!==sk){ss._k=sk;if(stp<0) ss.innerHTML='';else{var h='';for(var i=0;i<7;i++) h+='<i class="'+(i<stp?(i<4?'g':i<6?'y':'r'):'')+'"></i>';ss.innerHTML=h+'<em>4.0 · '+stp+'/7</em>'}}
    });
  };
  function buildGpMap(){
    var box=$('#gpMap');if(!BTN_NAMES||!box||!box.appendChild) return;
    box.innerHTML='';GPM_N=gpDialN()+'/'+gpSwN();
    PAD_BTNS.forEach(function(b){
      var row=document.createElement('label');row.className='pm';
      var nm=document.createElement('span');nm.textContent=BTN_NAMES[b];
      var sel=document.createElement('select');
      var o=document.createElement('option');o.value='';o.textContent='Nothing';sel.appendChild(o);
      o=document.createElement('option');o.value='z';o.textContent='Stop all channels';sel.appendChild(o);
      o=document.createElement('option');o.value='R';o.textContent='Record / stop recording';sel.appendChild(o);
      o=document.createElement('option');o.value='P';o.textContent='Play / stop replay';sel.appendChild(o);
      activeIdx().forEach(function(i){
        var op=document.createElement('option');op.value='l'+i;op.textContent=tagOf(i)+' · '+C.ch[i].name+mapT(C.ch[i].kind==='light'?' light on/off':' on/off');sel.appendChild(op);
        op=document.createElement('option');op.value='t'+i;op.textContent=tagOf(i)+' · '+C.ch[i].name+mapT(' Turbo (hold)');sel.appendChild(op);
      });
      activeIdx().forEach(function(i){
        [['f','forward'],['r','reverse']].forEach(function(d){
          var op=document.createElement('option');op.value=d[0]+i;op.textContent=tagOf(i)+' · '+C.ch[i].name+mapT(' '+d[1]);sel.appendChild(op);
        });
      });
      // one set per dial selector on the board (the first keeps the old values rp / rn / rg)
      var nsel=gpDialN();
      for(var sj=0;sj<nsel;sj++) [['rp','previous position'],['rn','next position'],['rg','on/off']].forEach(function(d){
        var op=document.createElement('option');op.value=d[0]+(sj?':'+sj:'');op.textContent=nsel>1?mapT('Dial selector')+' '+(sj+1)+': '+mapT(d[1]):mapT('Dial selector: '+d[1]);sel.appendChild(op);
      });
      // each switch (SPDT) on the board: flip it A → B → (centre off) → A
      (C.board||[]).filter(function(it){return it&&it.k==='w'&&isActive(it.c)&&isActive(it.d)}).forEach(function(it,wj){
        var op=document.createElement('option');op.value='w:'+wj;op.textContent=mapT('Switch')+' '+tagOf(it.c)+' / '+tagOf(it.d)+': '+mapT('flip');sel.appendChild(op)});
      C.seq.forEach(function(q){var op=document.createElement('option');op.value='s:'+q.id;op.textContent='Run: '+q.name;sel.appendChild(op)});
      var cur=C.pad.map[b]||'';
      // a job that points at a hub no longer in the model is kept (it comes back with the hub), shown as unavailable
      if(cur&&!Array.prototype.some.call(sel.options,function(x){return x.value===cur})){
        if(/^s:/.test(cur)){delete C.pad.map[b];cur=''}
        else{var ox=document.createElement('option');ox.value=cur;ox.textContent=mapT('Unavailable (hub not in this model)');sel.appendChild(ox)}}
      sel.value=cur;
      // button type for channel forward/reverse: Hold (default), Toggle, PingPong, Accelerator
      var tys=document.createElement('select');tys.className='pmt';tys.setAttribute('aria-label',BTN_NAMES[b]+' button type');
      [['','Hold'],['t','Toggle'],['p','PingPong'],['a','Accelerator']].forEach(function(q){var op=document.createElement('option');op.value=q[0];op.textContent=q[1];tys.appendChild(op)});
      tys.value=C.pad.mt[b]||'';
      var tyShow=function(){tys.hidden=!/^[fr]\d/.test(sel.value)};tyShow();
      tys.addEventListener('change',function(){releasePad();if(tys.value) C.pad.mt[b]=tys.value; else delete C.pad.mt[b];save();v2GpDraw()});
      sel.addEventListener('change',function(){
        releasePad();
        if(sel.value) C.pad.map[b]=sel.value; else delete C.pad.map[b];
        if(!/^[fr]\d/.test(sel.value)) delete C.pad.mt[b];
        tyShow();save();
      });
      // a light channel shows a bulb in its box; under the row: live power while pressed, hub 4.0 steps and warnings
      var ps=document.createElement('span');ps.className='pms';ps.appendChild(sel);
      ps.insertAdjacentHTML('beforeend','<svg class="pmlb" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>');
      var pw=document.createElement('span');pw.className='pmw';pw.appendChild(ps);pw.appendChild(tys);
      var px=document.createElement('div');px.className='pmx';px.hidden=true;
      row.dataset.b=b;row.appendChild(nm);row.appendChild(pw);row.appendChild(px);box.appendChild(row);
      gpRowPaint(row);
      sel.addEventListener('change',function(){gpRowPaint(row)});
    });
  }

  buildGpMap();
  // L1 + button shortcuts (Gamepad › L1 shortcuts)
  var CMB_BTNS=[0,1,2,3,5,12,13,14,15];
  function cmbT(x){try{return tr2(x)}catch(e){return x}}
  function buildGpCmb(){
    var box=$('#gpCmb');if(!box) return;box.innerHTML='';C.pad.cmb=C.pad.cmb||{};
    CMB_BTNS.forEach(function(b){
      var row=document.createElement('label');row.className='pm';
      var nm=document.createElement('span');nm.textContent='L1 + '+cmbT(BTN_NAMES[b]);
      var sel=document.createElement('select');
      [['','Nothing'],['mn','Next model'],['mp','Previous model'],['md','Next drive mode'],['z','Stop all channels'],['R','Record / stop recording']].forEach(function(q){var o=document.createElement('option');o.value=q[0];o.textContent=cmbT(q[1]);sel.appendChild(o)});
      (C.seq||[]).forEach(function(q){var o=document.createElement('option');o.value='s:'+q.id;o.textContent=cmbT('Run')+': '+q.name;sel.appendChild(o)});
      var cur=C.pad.cmb[b]||'';if(cur&&!Array.prototype.some.call(sel.options,function(x){return x.value===cur})){delete C.pad.cmb[b];cur=''}
      sel.value=cur;
      sel.addEventListener('change',function(){releasePad();if(sel.value) C.pad.cmb[b]=sel.value; else delete C.pad.cmb[b];save()});
      var pw=document.createElement('span');pw.className='pmw';pw.appendChild(sel);row.appendChild(nm);row.appendChild(pw);box.appendChild(row)});
  }
  buildGpCmb();
  window.mk6GpCmb=buildGpCmb;

  // ---- Gamepad (browser Gamepad API; standard mapping) ----
  var GP={on:[false,false],trig:false,btn:{},stat:'',had:false,hold:{},mb:{},vk:{}};
  // L3 / R3 sent straight from Android (MainActivity) for controllers whose stick buttons never reach the gamepad API
  // buttons Android passes on itself, per source (b = keys like L3 / R3, h = D-pad hat axes, k = D-pad keys): a button is
  // down while any source holds it, so one source letting go (Android cancels its D-pad keys) does not end a held press
  GP.vs={};
  window.mk6PadKey=function(i,d,src){var k=src||'b';(GP.vs[k]=GP.vs[k]||{})[i]=!!d;
    var any=false;Object.keys(GP.vs).forEach(function(q){if(GP.vs[q][i]) any=true});GP.vk[i]=any;
    if(d) noteInput();if(d&&typeof window.v2GpPress==='function') window.v2GpPress(i)};
  // the first few D-pad presses go to the connection log with where they came from and how long they were held
  var DPN=['up','down','left','right'],DPL={};
  function dpLog(g){for(var i=12;i<16;i++){var pb=g.buttons[i],api=!!(pb&&(pb.pressed||pb.value>.5)),h=!!(GP.vs.h&&GP.vs.h[i]),k=!!(GP.vs.k&&GP.vs.k[i]);
    var q=DPL[i]=DPL[i]||{n:0,t:0,s:''},dn=api||h||k;
    if(dn&&!q.t){q.t=performance.now();q.s=''}
    if(dn){if(api&&q.s.indexOf('page')<0) q.s+=' page';if(h&&q.s.indexOf('hat')<0) q.s+=' hat';if(k&&q.s.indexOf('keys')<0) q.s+=' keys'}
    if(!dn&&q.t){var ms=Math.round(performance.now()-q.t);q.t=0;if(q.n<3){q.n++;try{NB&&NB.logNote&&NB.logNote('Gamepad D-pad '+DPN[i-12]+': held '+ms+' ms, from'+(q.s||' nothing'))}catch(_){}}}}}
  // Android splits some controllers (PS4 / PS5) into several gamepads: the controller itself, its
  // touchpad and its motion sensors. Use the controller: never the touchpad or the sensors when the
  // controller is there, then a standard mapping, then a full set of buttons.
  function padScore(g){return (/touchpad|motion sensor/i.test(g.id||'')?0:4)+(g.mapping==='standard'?2:0)+((g.buttons||[]).length>=16?1:0)}
  function padList(){try{var l=navigator.getGamepads?navigator.getGamepads():[],o=[];for(var i=0;i<l.length;i++) if(l[i]&&l[i].connected) o.push(l[i]);return o}catch(e){return []}}
  function padInfo(){
    var best=null,bs=-1;
    padList().forEach(function(g){var s=padScore(g);if(s>bs){bs=s;best=g}});
    return best;
  }
  // what the two sticks drive on the board, in board order: joysticks (each stick of a double stick counts) and XY pads
  function gpTargets(){
    if(C.layout!=='board'||typeof BD_GP==='undefined') return [];
    return BD_GP.filter(function(t){return t.el.isConnected});
  }
  function padDz(v,d){var a=Math.abs(+v||0);return a<d?0:(v<0?-1:1)*Math.min(1,(a-d)/(1-d))}
  function releasePad(){
    var bp=gpTargets();
    for(var k=0;k<2;k++) if(GP.on[k]){GP.on[k]=false;if(stickOn(k?C.pad.rs:C.pad.ls)) applyStickCh(k?C.pad.rs:C.pad.ls,0,0); else if(bp[k]) bp[k].go(0,0); else applyStick(k,0,0)}
    if(GP.tb) Object.keys(GP.tb).forEach(function(b){var q=GP.tb[b];setT(q.c,q.p,false);S.turbo[q.c]=false;delete GP.tb[b]});
    if(GP.trig){GP.trig=false;if(C.pad.trig>=0) setT(C.pad.trig,0,false)}
    Object.keys(GP.hold).forEach(function(b){setT(GP.hold[b],0,false);delete GP.hold[b]});
    GP.rl={};GP.sl=[null,null];GP.sd=[null,null];
  }
  function padEdge(g,n){
    var b=g.buttons[n],down=!!(b&&(b.pressed||b.value>0.5)),was=!!GP.btn[n];
    GP.btn[n]=down;if(down&&!was&&window.v2GpPress) try{window.v2GpPress(n)}catch(_){}
    return down&&!was;
  }
  function padStatus(g){
    var t=!g?'No gamepad found. Pair it in Android Bluetooth settings, then press any button.'
      :(C.pad.on?'● '+tr2('Active')+' · '+tr2('connected'):'Connected but switched off');
    if(t!==GP.stat){GP.stat=t;gpStat.textContent=t;
      var nm=$('#gpName'),bx=$('#gpBox');if(nm) nm.textContent=!g?tr2('No gamepad'):(/054c|sony|wireless controller|dualshock/i.test(g.id)?tr2('PS4 gamepad'):String(g.id).replace(/\s*\(.*$/,'').slice(0,32)||tr2('Gamepad'));
      if(bx) bx.classList.toggle('on',!!g&&C.pad.on);var hw=$('#gpHow');if(hw) hw.hidden=!!g}
  }
  function padCombo(a){
    if(a.charAt(0)==='s'){if(!S.estop) runSeq(a.slice(2));return}
    if(a==='z'){if(!S.play&&!S.estop) zeroAll();return}
    if(a==='R'){recToggleDash();return}
    if(a==='md'){var lm=store.prefs.lim||[],ci=0;for(var i=0;i<lm.length;i++) if(lm[i]&&lm[i].l===C.limit) ci=i;var nb=document.getElementById('limP'+((ci+1)%Math.max(1,lm.length)));if(nb) nb.click();return}
    if(a==='mn'||a==='mp'){var ps=store.profiles||[];if(ps.length<2) return;var k=0;ps.forEach(function(p,i){if(p.id===store.active) k=i});
      var np=ps[(k+(a==='mn'?1:-1)+ps.length)%ps.length];releasePad();switchProfile(np.id);var sel=document.getElementById('prof');if(sel) sel.value=np.id;toast(tr2('Model')+': '+(np.name||''),1500);feedback('ok')}
  }
  // ramp-up time in ms for held buttons and sticks (0 = straight to full)
  function padRu(){return Math.max(0,Math.min(30,+C.pad.ru||0))*100}
  function padRd(){return Math.max(0,Math.min(30,+C.pad.rd||0))*100}
  var DIAL_RE=/^r([png])(?::(\d))?$/;
  function padPoll(){
    var g=padInfo();
    padStatus(g);
    if(typeof V2!=='undefined'&&V2&&V2.v==='m-pad') gpxLive(g);
    if(!!g!==GP.had){GP.had=!!g;if(g) feedback('ok'); else{feedback('lost');GP.mb={}}}
    if(g&&!store.prefs.padSeen){store.prefs.padSeen=true;save()}
    if(!g||!C.pad.on){releasePad();return}
    dpLog(g);
    // the D-pad drives the board's D-pad widget for any direction that has no job of its own
    GP.dw=GP.dw||{};
    var dpw=C.layout==='board'?bdW.filter(function(q){return q.dpd&&q.dpd.bs.u&&q.dpd.bs.u.isConnected})[0]:null;
    [[12,'u'],[13,'d'],[14,'l'],[15,'r']].forEach(function(q){var i=q[0],x=g.buttons[i],dn=!!((x&&(x.pressed||x.value>.5))||GP.vk[i]);
      var l1h=!!(g.buttons[4]&&(g.buttons[4].pressed||g.buttons[4].value>.5)),mine=dpw&&!(C.pad.map||{})[i]&&!(l1h&&C.pad.cmb&&C.pad.cmb[i]);
      if(mine&&dn!==!!GP.dw[i]) dpw.dpd.pad(q[1],dn);
      else if(!mine&&GP.dw[i]&&dpw) dpw.dpd.pad(q[1],false);
      GP.dw[i]=mine&&dn});
    // every mapping button moves the highlight on the Gamepad page when pressed (not only the D-pad)
    GP.hl=GP.hl||{};
    if(window.v2GpPress) PAD_BTNS.forEach(function(b){var x=g.buttons[b],dn=!!(x&&(x.pressed||x.value>.5));if(dn&&!GP.hl[b]) try{window.v2GpPress(b)}catch(_){}GP.hl[b]=dn});
    if(padEdge(g,8)) setEstop(true);
    if(padEdge(g,9)) setEstop(false);
    var m=C.pad.map||{};
    // L1 + button shortcuts: while L1 is held those buttons do their shortcut, not their own job; with any shortcut set, L1 is the shortcut key only
    var cmb=C.pad.cmb||{},hasC=Object.keys(cmb).length>0,l1=hasC&&!!(g.buttons[4]&&(g.buttons[4].pressed||g.buttons[4].value>.5));
    GP.cb=GP.cb||{};
    if(hasC) Object.keys(cmb).forEach(function(b){var pb=g.buttons[+b],dn=l1&&(!!(pb&&(pb.pressed||pb.value>.5))||!!GP.vk[b]),was=!!GP.cb[b];GP.cb[b]=dn;if(dn&&!was){noteInput();padCombo(cmb[b])}});
    Object.keys(m).forEach(function(b){
      var a=m[b],pb=g.buttons[+b],down=!!(pb&&(pb.pressed||pb.value>0.5))||!!GP.vk[b],was=!!GP.mb[b];
      if(hasC&&(b==='4'||(l1&&cmb[b])||GP.cb[b])) down=false;
      GP.mb[b]=down;
      if(down) noteInput();
      var dm=DIAL_RE.exec(a);
      if(dm){
        if(down&&!was&&!S.estop&&!S.play){
          var rw0=bdW.filter(function(q){return q.rsd&&q.rsd.k.isConnected})[+(dm[2]||0)];
          if(rw0){
            var rd1=rw0.rsd;
            if(dm[1]==='g'){rd1.tog();feedback('hold')}
            else rd1.mv(Math.max(0,Math.min(rd1.n-1,rd1.cur()+(dm[1]==='n'?1:-1))));
          }
        }
      }
      else if(a.indexOf('w:')===0){
        if(down&&!was&&!S.estop&&!S.play){
          var sw0=bdW.filter(function(q){return q.spdt&&q.spdt.sw.isConnected})[+a.slice(2)];
          if(sw0){var sp0=sw0.spdt,pc=sp0.pos();sp0.set(pc==='a'?'b':pc==='b'?(sp0.it.mid?'':'a'):'a')}
        }
      }
      else if(a.charAt(0)==='s'){if(down&&!was) runSeq(a.slice(2))}
      else if(a==='z'){if(down&&!was&&!S.play&&!S.estop) zeroAll()}
      else if(a==='R'){if(down&&!was) recToggleDash()}
      else if(a==='P'){if(down&&!was){if(S.play) stopPlay(true); else startPlay(null,{loop:S.loop})}}
      else if(a.charAt(0)==='l'){
        var lc=+a.slice(1);
        // on / off without changing what the channel is (a motor channel goes to full power)
        if(down&&!was&&isActive(lc)&&!S.estop&&!S.play) setT(lc,rt.t[lc]!==0?0:(C.ch[lc].kind==='light'?C.ch[lc].bright:100),false)
      }
    });
    if(S.estop||S.play){releasePad();return}
    Object.keys(m).forEach(function(b){
      var a=m[b],c0=a.charAt(0);
      if(c0==='t'){
        var tch=+a.slice(1);if(!isActive(tch)) return;
        GP.tb=GP.tb||{};
        if(GP.mb[b]&&!GP.tb[b]){GP.tb[b]={c:tch,p:rt.t[tch]};S.turbo[tch]=true;setT(tch,rt.t[tch]<0?-100:100,false)}
        else if(!GP.mb[b]&&GP.tb[b]){var q0=GP.tb[b];delete GP.tb[b];setT(q0.c,q0.p,false);S.turbo[q0.c]=false}
        return;
      }
      if(c0!=='f'&&c0!=='r') return;
      if(DIAL_RE.test(a)) return;
      var ch=+a.slice(1);
      if(!isActive(ch)) return;
      var ty=C.pad.mt&&C.pad.mt[b],dn=!!GP.mb[b];GP.pv=GP.pv||{};var pv=!!GP.pv[b];GP.pv[b]=dn;var sg=c0==='f'?1:-1;
      if(ty==='t'){if(dn&&!pv) setT(ch,rt.t[ch]!==0?0:sg*100,false);return}
      if(ty==='p'){if(dn&&!pv){GP.pd=GP.pd||{};if(rt.t[ch]>0){setT(ch,0,false);GP.pd[b]=-1}else if(rt.t[ch]<0){setT(ch,0,false);GP.pd[b]=1}else setT(ch,(GP.pd[b]||sg)*100,false)}return}
      if(ty==='a'){var nw=performance.now();GP.at=GP.at||{};var dt=Math.min(.2,(nw-(GP.at[b]||nw))/1000);GP.at[b]=nw;var v=rt.t[ch];GP.ah=GP.ah||{};
        // Accelerator: 1 s to full power while held, 1 s back to 0 after
        if(dn) v=sg*Math.min(100,Math.abs(v)+100*dt);else if(GP.ah[b]) v=Math.abs(v)<=100*dt?0:v-Math.sign(v)*100*dt;
        if(dn||GP.ah[b]) setT(ch,Math.round(v),false);GP.ah[b]=dn||v!==0;return}
      // Hold: power rises from 0 to full over the ramp-up time (Gamepad › Ramp up), straight back to 0 on release
      GP.hs=GP.hs||{};
      if(GP.mb[b]){var ru=padRu(),nw2=performance.now();
        // pressed again while easing off: carry on up from where it is
        if(!pv||GP.hs[b]===undefined){GP.hs[b]=nw2-(GP.rl&&GP.rl[b]?Math.abs(rt.t[ch])/100*ru:0);if(GP.rl) delete GP.rl[b]}
        var hv=ru>0?Math.min(100,Math.round(100*(nw2-GP.hs[b])/ru)):100;setT(ch,sg*hv,false);GP.hold[b]=ch}
      else{delete GP.hs[b];
        // Ramp down: back to 0 over the ramp-down time (Gamepad › Ramp down), or straight away
        if(GP.hold[b]!==undefined){var rdn=padRd(),nw4=performance.now();GP.rl=GP.rl||{};
          if(rdn>0){if(!GP.rl[b]) GP.rl[b]={c:GP.hold[b],v:rt.t[GP.hold[b]],t0:nw4};var q4=GP.rl[b],f4=1-(nw4-q4.t0)/rdn;if(f4>0){setT(q4.c,Math.round(q4.v*f4),false);return}}
          delete GP.rl[b];setT(GP.hold[b],0,false);delete GP.hold[b]}}
    });
    var d=C.pad.dead/100, ax=g.axes||[];
    var xs=[[padDz(ax[0],d),padDz(ax[1],d)],[padDz(ax[2],d),padDz(ax[3],d)]];
    // ramp up: a stick pushed from the centre reaches its full value over the ramp-up time
    var ru2=padRu(),nw3=performance.now();GP.ss=GP.ss||[null,null];
    xs.forEach(function(v,k){if(!v[0]&&!v[1]){GP.ss[k]=null;return}if(GP.ss[k]===null) GP.ss[k]=nw3;
      var f=ru2>0?Math.min(1,(nw3-GP.ss[k])/ru2):1;if(f<1){v[0]*=f;v[1]*=f}});
    var bp=gpTargets();
    var stOn=[stickOn(C.pad.ls),stickOn(C.pad.rs)];
    var n=(bp.length>1||stOn[1])?2:1;
    for(var k=0;k<n;k++){
      var x=xs[k][0],y=-xs[k][1],act=x!==0||y!==0;
      if(act) noteInput();
      // Ramp down: a stick let go eases back to the centre over the ramp-down time
      GP.sl=GP.sl||[null,null];GP.sd=GP.sd||[null,null];var hold=false;
      if(act){GP.sl[k]=[x,y];GP.sd[k]=null}
      else if(GP.on[k]&&GP.sl[k]&&padRd()>0){var nw5=performance.now();if(!GP.sd[k]) GP.sd[k]=nw5;var f5=1-(nw5-GP.sd[k])/padRd();
        if(f5>0){x=GP.sl[k][0]*f5;y=GP.sl[k][1]*f5;hold=true}else{GP.sl[k]=null;GP.sd[k]=null}}
      if(act||GP.on[k]){
        if(stOn[k]) applyStickCh(k?C.pad.rs:C.pad.ls,x,y);
        else if(bp[k]){if(!bp[k].busy()) bp[k].go(x,y)}
        else applyStick(k,x,y)
      }
      GP.on[k]=act||hold;
    }
    if(C.pad.trig>=0&&isActive(C.pad.trig)){
      var rt_=g.buttons[7]?g.buttons[7].value:0, lt_=g.buttons[6]?g.buttons[6].value:0;
      var tv=rt_-lt_; if(Math.abs(tv)<0.05) tv=0;
      if(tv!==0) noteInput();
      if(tv!==0||GP.trig) setT(C.pad.trig,tv*100,false);
      GP.trig=tv!==0;
    }
  }
  if(typeof window.addEventListener==='function') window.addEventListener('gamepaddisconnected',function(){releasePad()});
  // ---- Language: the app is English only (Bahasa Melayu was removed in build 194) ----
  var MS={};
  function applyLang(){
    var de=document.documentElement;if(de&&de.setAttribute) de.setAttribute('lang','en');
    try{buildGpMap()}catch(_){}
    if(typeof guideRender==='function') guideRender();
    if(window.mk6CalPaint) window.mk6CalPaint();
  }
  /* ---------- Layout shell ("Lakaran UI v2"): Home cockpit, focused Drive, model gallery, icon settings, hub test; minimalist icons ---------- */
  var V2={v:'home'}, R2=document.documentElement;
  var V2IC={"home": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />", "drive": "<path d=\"M10.07 11.483 2.341 9.412\" /><path d=\"M12 22v-8\" /><path d=\"m13.933 11.483 7.728-2.071\" /><circle cx=\"12\" cy=\"12\" r=\"10\" /><circle cx=\"12\" cy=\"12\" r=\"2\" />", "models": "<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\" /><path d=\"m3.3 7 8.7 5 8.7-5\" /><path d=\"M12 22V12\" />", "settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /><circle cx=\"12\" cy=\"12\" r=\"3\" />", "bt": "<path d=\"m7 7 10 10-5 5V2l5 5L7 17\" />", "hub": "<path d=\"M12 20v2\" /><path d=\"M12 2v2\" /><path d=\"M17 20v2\" /><path d=\"M17 2v2\" /><path d=\"M2 12h2\" /><path d=\"M2 17h2\" /><path d=\"M2 7h2\" /><path d=\"M20 12h2\" /><path d=\"M20 17h2\" /><path d=\"M20 7h2\" /><path d=\"M7 20v2\" /><path d=\"M7 2v2\" /><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\" /><rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" rx=\"1\" />", "shield": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /><path d=\"M12 8v4\" /><path d=\"M12 16h.01\" />", "sync": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /><path d=\"M21 3v5h-5\" /><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /><path d=\"M8 16H3v5\" />", "vibe": "<path d=\"m2 8 2 2-2 2 2 2-2 2\" /><path d=\"m22 8-2 2 2 2-2 2 2 2\" /><rect x=\"8\" y=\"5\" width=\"8\" height=\"14\" rx=\"2\" />", "cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /><path d=\"M22 10v6\" /><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />", "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /><path d=\"M2 12h20\" />", "rec": "<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"12\" cy=\"12\" r=\"10\" />", "seq": "<path d=\"M21 5H3\" /><path d=\"M10 12H3\" /><path d=\"M10 19H3\" /><path d=\"M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z\" />", "pen": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /><path d=\"m15 5 4 4\" />", "unlink": "<path d=\"m11 6 1.5-1.5a5 5 0 018.415 3.51A5 5 0 0119.5 11.5L18 13\" /><path d=\"m13 18-1.5 1.5a5 5 0 01-8.415-3.51A5 5 0 014.5 12.5L6 11\" /><path d=\"M17 20v2\" /><path d=\"M2 7h2\" /><path d=\"M20 17h2\" /><path d=\"M7 2v2\" />", "plus": "<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />", "minus": "<path d=\"M5 12h14\" />", "search": "<path d=\"m21 21-4.34-4.34\" /><circle cx=\"11\" cy=\"11\" r=\"8\" />", "more": "<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"19\" cy=\"12\" r=\"1\" /><circle cx=\"5\" cy=\"12\" r=\"1\" />", "chev": "<path d=\"m9 18 6-6-6-6\" />", "down": "<path d=\"m6 9 6 6 6-6\" />", "save": "<path d=\"M12 15V3\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /><path d=\"m7 10 5 5 5-5\" />", "load": "<path d=\"M12 3v12\" /><path d=\"m17 8-5-5-5 5\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />", "grid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" /><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" />", "tilt": "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /><path d=\"M12 18h.01\" />", "pad": "<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\" /><line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\" /><line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\" /><line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\" /><path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\" />", "list": "<path d=\"M3 5h.01\" /><path d=\"M3 12h.01\" /><path d=\"M3 19h.01\" /><path d=\"M8 5h13\" /><path d=\"M8 12h13\" /><path d=\"M8 19h13\" />", "q": "<circle cx=\"12\" cy=\"12\" r=\"8.6\" stroke-dasharray=\"2.4 2.4\"/><path d=\"M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.6M12 16.8v.1\"/>"};
  V2IC.phone="<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /> <path d=\"M12 18h.01\" />";V2IC.pad="<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\" /> <line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\" /> <line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\" /> <line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\" /> <path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\" />";
  function v2Ic(k,cls){return '<svg class="'+(cls||'ic')+'" viewBox="0 0 24 24" aria-hidden="true">'+(V2IC[k]||'')+'</svg>'}
  var V2PARENT={'h-prob':'home','h-wire':'home','h-bud':'home','h-cal':'home','h-wck':'home','h-diag':'home','h-hubs':'home','d-rec':'drive','d-seq':'drive','d-qa':'drive','s-disp':'settings','s-ctl':'settings',medit:'models',tpl:'models',safety:'settings',backup:'settings','m-tilt':'drive','m-pad':'drive','m-app':'settings','m-log':'drive'};
  var V2TITLE={'h-prob':'Tests','h-wire':'Hub wiring','h-bud':'Tests','h-cal':'Tests','h-wck':'Tests','h-diag':'Link diagnostics','h-hubs':'Hubs & names','d-rec':'Record & replay','d-seq':'Sequences','d-qa':'Quick actions','s-disp':'Display','s-ctl':'Sound & connection',medit:'Model settings',tpl:'Templates',safety:'Limits & auto-stop',backup:'Backup & restore','m-tilt':'Tilt steering','m-pad':'Gamepad','m-app':'App','m-log':'Frames sent'};
  var V2UI={};try{V2UI=JSON.parse(localStorage.getItem('mk6ui')||'{}')||{}}catch(_){V2UI={}}
  function v2UiSave(){try{localStorage.setItem('mk6ui',JSON.stringify(V2UI))}catch(_){}}
  function v2Tab(v){if(/^h-/.test(v)) return 'home';if(/^d-/.test(v)||v==='m-tilt'||v==='m-pad'||v==='m-log') return 'drive';return (v==='home'||v==='drive')?v:(v==='models'||v==='medit'||v==='tpl')?'models':'settings'}
  function v2Go(v){
    if(typeof mmClose==='function') mmClose(); // the model card menu belongs to My models only
    if(v.indexOf('/')>0) v=v.split('/')[0];
    if(v==='m-log'){v='h-diag';setTimeout(function(){var d=document.getElementById('dtLog');if(d){d.open=true;d.scrollIntoView({block:'start'})}},60)} // build 218: Frames sent is a window in Link diagnostics
    if(v==='hub') v='home'; // the hub cards now live on Home
    if(v==='m-app') v='settings'; // the App options now live under Settings › Experience
    if(v==='tpl'){var tc=document.getElementById('tpCopy');if(tc) tc.hidden=!(C.board&&C.board.length)}
    if(store.prefs.kid&&store.prefs.kid.on&&(v2Tab(v)==='models'||v2Tab(v)==='settings'||/^[hdm]-/.test(v))){if(window.mk6Kid) window.mk6Kid.exit();return} // kids mode: no settings or model editing without the PIN
    V2.v=v;R2.setAttribute('data-v',v);
    var t=v2Tab(v);
    if(v!=='drive'&&bdEditing){var be=$('#bdEdit');if(be) be.click()}
    if(v!=='drive') CAM.tapOn=false;
    if(v!=='drive'&&CAM.st&&!CAM.rec) camStop(); // the phone's camera is never left on behind another page
    if(t!==v2LastTab) v2Motion(t);
    Array.prototype.forEach.call(document.querySelectorAll('#tabbar [data-tab]'),function(b){b.setAttribute('aria-pressed',String(b.dataset.tab===t&&v!=='tpl'))});var tpP=$('#tabPlus');if(tpP) tpP.setAttribute('aria-pressed',String(v==='tpl'));
    var sub=!!V2PARENT[v];$('#subHead').hidden=!sub;if(sub) $('#subTitle').textContent=V2TITLE[v];
    $('#subDone').hidden=v!=='medit';
    try{window.scrollTo(0,0)}catch(_){}
    if(v==='models') v2Models();
    if(v==='safety') sfPaint(true);
    if(v==='home'||v==='h-hubs') v2Slots();
    if(v==='h-diag'){var dg=$('#hubDiag');if(dg&&!dg.open) dg.open=true}
    if(v==='h-hubs'){var ha=$('#hubAdv');if(ha&&!ha.open) ha.open=true}
    if(v==='d-qa'&&window.mk6QaPaint) window.mk6QaPaint();
    if(window.mk6TsShow) window.mk6TsShow(v);
    if(v==='settings'&&window.mk6SetSum) window.mk6SetSum();
    if(v==='d-rec'||v==='d-seq'){var fc=$(v==='d-rec'?'#recCard':'#seqCard');if(fc) fc.classList.add('open')}
    if(v==='d-seq'&&!C.seq.length){var sn=$('#seqNew');if(sn&&!sn.disabled) sn.click()}
    if(v==='home'&&window.mk6Nh) window.mk6Nh.paint();
    if(v==='drive') v2Pick();
    if(v==='m-pad') v2GpDraw();
    if(v==='m-tilt'){TLX.k='';TLX.ck='';syncTiltUi()}
    if(v==='backup') bkPaint();
    setTimeout(function(){if(window.mk6NoteFold) window.mk6NoteFold()},60);
    v2Paint();
    try{window.dispatchEvent(new Event('resize'))}catch(_){}
  }
  window.mk6Go=v2Go;
  (function(){
    var orig=window.onAppEvent;
    window.onAppEvent=function(ev){
      if(ev==='watchdog'){toast('Safety stop: the app paused, so every motor was set to 0.',4000);feedback('lost');return}
      if(ev==='sharefail'){toast('That file could not be shared or opened.',3500);return}
      if(orig) return orig.apply(this,arguments);
    };
  })();
  // Android back button: close an open dialog, then go up one screen, then Home; only then leave the app
  window.mk6Back=function(){
    if(window.mk6WinClose&&window.mk6WinClose()) return true;
    if(MM){mmClose();return true}
    if(window.mk6SqMenuClose&&window.mk6SqMenuClose()) return true;
    if(window.mk6RcMenuClose&&window.mk6RcMenuClose()) return true;
    if(window.mk6LpMenuClose&&window.mk6LpMenuClose()) return true;
    if(window.mk6CalSheet&&window.mk6CalSheet()) return true;
    if(TK.el&&!TK.el.hidden){var pp=TK.el.querySelector('.tk-pop');if(pp) pp.remove(); else if(TK.sel){TK.sel=null;tkRender()} else tkClose();return true}
    var dl=['#dashTpl','#jcDlg','#lxDlg'].map(function(q){return $(q)}).filter(function(e){return e&&!e.hidden});
    if(dl.length){dl[0].hidden=true;return true}
    if(TLE){tlClose();return true}
    var gd=['#pinDlg','#wnSheet','#gEdit'].map(function(q){return $(q)}).filter(Boolean);if(gd.length){gd[0].remove();return true}
    if(v2QS){v2QuickClose();return true}
    if(window.mk6Nh&&window.mk6Nh.isOpen()){window.mk6Nh.close();return true}
    if(v2Co.el){guideClose();return true}
    if(bdEditing&&window.mk6AddClose&&window.mk6AddClose()) return true;
    if(bdEditing){var be=$('#bdEdit');if(be) be.click();return true}
    if(V2PARENT[V2.v]){v2Go(V2PARENT[V2.v]);return true}
    if(V2.v!=='home'){v2Go('home');return true}
    return false;
  };
  function v2Click(sel,fn){var e=$(sel);if(e) e.addEventListener('click',fn)}
  function v2Conn(){link.click()}
  var v2WasLive=!!S.connected;
  function v2Live(){
    var live=S.connected&&hubMsg!=='Pairing…';
    if(live&&!v2WasLive&&V2.v==='home') v2Go('drive');
    v2WasLive=live;
  }

  var V2ORD={home:0,drive:1,models:2,settings:3},v2LastTab='home';
  function v2Motion(t){
    var m=document.querySelector('main');if(!m) return;
    var dir=(V2ORD[t]||0)>=(V2ORD[v2LastTab]||0)?'r':'l';v2LastTab=t;
    // Web Animations restart the slide without forcing a full layout of the new screen first (that made tab switches slow)
    if(m.animate&&!rmOn()){try{if(m._v2a) m._v2a.cancel();m._v2a=m.animate([{opacity:.4,transform:'translateX('+(dir==='r'?14:-14)+'px)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'})}catch(_){}}
  }
  function v2Tick(){if(store.prefs.haptic&&NB&&NB.haptic){try{NB.haptic('dial')}catch(_){}}}
  Array.prototype.forEach.call(document.querySelectorAll('#tabbar [data-tab]'),function(b){b.addEventListener('click',function(){
    if(V2.v!==b.dataset.tab) v2Tick();v2Go(b.dataset.tab)})});
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'),function(b){b.addEventListener('click',function(){v2Go(b.dataset.go)})});
  v2Click('#subBack',function(){v2Go(V2PARENT[V2.v]||'home')});
  v2Click('#subDone',function(){v2Go('drive')});
  v2Click('#dEdit',function(){v2Go('medit')});
  v2Click('#hubConn',v2Conn);
  v2Click('#hubOff',function(){if(S.connected) v2Conn()});
  // top bar: one pill = Bluetooth | status | battery; tap it to connect (or to open Bluetooth when it is off)
  (function(){
    var bi=document.querySelector('.bar-in');if(!bi) return;
    var b=document.createElement('button');b.type='button';b.id='v2Pill';b.className='v2-pill';b.setAttribute('data-st','off');b.setAttribute('data-bt','on');
    b.innerHTML=v2Ic('bt','ic pbt')+'<i class="pdv" aria-hidden="true"></i><i class="pdot" aria-hidden="true"></i><span class="prings" aria-hidden="true"></span><span class="ptx"></span><span class="psig" hidden role="img"><s></s><s></s><s></s></span><span class="pbats"><em class="pbat" hidden>'+v2Ic('phone','pbi')+'<b></b></em><em class="pbat pdbat" hidden>'+v2Ic('pad','pbi')+'<b></b></em></span>';
    b.addEventListener('click',function(){if(S.bt===false){$('#btBtn').click();return}v2Conn()});
    bi.insertBefore(b,bi.firstChild);
  })();

  // ---- 2 · Drive: model chip picker, quick record, Record / Sequences fold away ----
  function v2Pick(){
    var s=$('#dPick');if(!s) return;s.innerHTML='';
    store.profiles.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=profLbl(p);if(p.id===store.active) o.selected=true;s.appendChild(o)});
  }
  (function(){var s=$('#dPick');if(s) s.addEventListener('change',function(){if(s.value&&s.value!==store.active){switchProfile(s.value);v2Pick();v2Paint()}})})();
  function v2Fold(card,key,ic,title){
    if(!card) return null;
    var h=document.createElement('button');h.type='button';h.className='v2-foldh';
    h.innerHTML=v2Ic(ic)+'<span></span><small></small>'+v2Ic('down','ic fc');
    h.querySelector('span').textContent=title;
    card.insertBefore(h,card.firstChild);card.classList.add('v2-fold');
    var open=V2UI[key]===true;card.classList.toggle('open',open);h.setAttribute('aria-expanded',String(open));
    h.addEventListener('click',function(){var o=!card.classList.contains('open');card.classList.toggle('open',o);h.setAttribute('aria-expanded',String(o));V2UI[key]=o;v2UiSave()});
    return h;
  }
  var v2FR=v2Fold($('#recCard'),'fRec','rec','Record & replay'), v2FS=v2Fold($('#seqCard'),'fSeq','seq','Sequences');
  

  // Hub module numbers and names (existing rows) sit on the Hub screen under "Hub numbers & names"
  (function(){var box=$('#hubRows');['#hub0','#hubN0'].forEach(function(q){var el=$(q);var row=el&&el.closest('.set-row');if(row&&box) box.appendChild(row)})})();
  v2Click('#hubName',function(){v2Go('h-hubs');var d=$('#hubAdv');if(d) d.open=true;var n=$('#hubN0');if(n){try{n.scrollIntoView({block:'center'});n.focus()}catch(_){}}});

  // ---- 3 · Models: gallery cards with a sketch of each board ----
  function v2Ago(t){if(!t) return 'Not used yet';var d=Date.now()-t,day=864e5,a=new Date(t),b=new Date();
    if(a.toDateString()===b.toDateString()) return 'Today';var y=new Date(b.getTime()-day);if(a.toDateString()===y.toDateString()) return 'Yesterday';
    var n=Math.floor(d/day);if(n<7) return n+' days ago';if(n<30) return Math.floor(n/7)+(n<14?' week ago':' weeks ago');return Math.floor(n/30)+(n<60?' month ago':' months ago')}
  function v2Hrs(ms){var m=Math.round((ms||0)/60000);return m<60?m+' min':(m/60).toFixed(m<600?1:0)+' h'}
  function v2Stat(p){var st=(p.cfg&&p.cfg.st)||{};return '\u23F1 '+v2Hrs(st.ms)+' \u00b7 '+v2Ago(st.last)}
  function v2Sub(p){
    var c=p.cfg||{},h=(c.hubs||[]).filter(function(x){return x>=0}).length||1,w=(c.board||[]).length;
    return h+(h===1?' hub':' hubs')+' · '+w+(w===1?' widget':' widgets');
  }
  function v2Thumb(c){
    var o='<svg class="v2-th" viewBox="0 0 48 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
    var Y=(c&&c.accent&&ACC[c.accent])||'#ffd84a',K='#3a414d',F='#1d222b';
    if(c.layout==='board'&&c.board&&c.board.length){
      c.board.forEach(function(it,ix){
        var g=it.g||[(ix%4)*12,Math.floor(ix/4)*8,12,8];
        var x=g[0]+.5,y=g[1]+.5,w=Math.max(1,g[2]-1),h=Math.max(1,g[3]-1),cx=x+w/2,cy=y+h/2,m=Math.min(w,h);
        o+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.3" fill="'+F+'" stroke="'+K+'" stroke-width=".3"/>';
        var k=it.k;
        if(k==='s'||k==='y'||k==='lv'){if(h>=w){o+='<rect x="'+(cx-.5)+'" y="'+(y+h*.15)+'" width="1" height="'+(h*.7)+'" rx=".5" fill="#0b0d11"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.min(1.6,w*.22)+'" fill="'+Y+'"/>'}else{o+='<rect x="'+(x+w*.12)+'" y="'+(cy-.5)+'" width="'+(w*.76)+'" height="1" rx=".5" fill="#0b0d11"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.min(1.6,h*.22)+'" fill="'+Y+'"/>'}}
        else if(k==='j'||k==='dp'||k==='xy'){o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+m*.34+'" fill="#0b0d11" stroke="#4a5260" stroke-width=".3"/><circle cx="'+cx+'" cy="'+cy+'" r="'+m*.13+'" fill="'+Y+'"/>'}
        else if(k==='d'){[cx-w*.24,cx+w*.24].forEach(function(px){o+='<circle cx="'+px+'" cy="'+cy+'" r="'+Math.min(m*.34,w*.2)+'" fill="#0b0d11" stroke="#4a5260" stroke-width=".3"/><circle cx="'+px+'" cy="'+cy+'" r="'+Math.min(m*.13,w*.08)+'" fill="'+Y+'"/>'})}
        else if(k==='e'){o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+m*.34+'" fill="#E24B4A"/>'}
        else if(k==='ps'){o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+m*.32+'" fill="none" stroke="'+Y+'" stroke-width=".9" stroke-dasharray=".9 .6"/>'}
        else if(k==='f'||k==='n'||k==='rs'||k==='st'||k==='g'||k==='ro'||k==='ax'){var r=m*.3,cc=2*Math.PI*r;o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="#2e3540" stroke-width=".8"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="#1D9E75" stroke-width=".8" stroke-dasharray="'+(cc*.45)+' '+cc+'" transform="rotate(135 '+cx+' '+cy+')"/>'}
        else if(k==='i'||k==='k'||k==='m'){for(var q=0;q<6;q++){var bx=x+w*.14+q*(w*.72/6);o+='<rect x="'+bx+'" y="'+(y+h*.25)+'" width="'+(w*.72/6*.6)+'" height="'+(h*.5)+'" rx=".3" fill="'+(q<3?PAL.g:q<5?PAL.o:'#2e3540')+'"/>'}}
        else{o+='<rect x="'+(cx-w*.3)+'" y="'+(cy-Math.min(1.4,h*.18))+'" width="'+(w*.6)+'" height="'+Math.min(2.8,h*.36)+'" rx="'+Math.min(1.4,h*.18)+'" fill="#2a303b" stroke="#4a5260" stroke-width=".25"/>'+(k==='l'?'<circle cx="'+(cx-w*.2)+'" cy="'+cy+'" r=".7" fill="#E24B4A"/>':'')}
      });
    }else if(c.layout==='joy'||c.layout==='dual'){
      [16,32].forEach(function(px,ix){if(c.layout==='joy'&&ix) return;var qx=c.layout==='joy'?24:px;o+='<circle cx="'+qx+'" cy="12" r="7" fill="#0b0d11" stroke="#4a5260" stroke-width=".4"/><circle cx="'+qx+'" cy="12" r="2.6" fill="'+Y+'"/>'});
    }else{
      for(var q=0;q<6;q++){var bx=6+q*6.4;o+='<rect x="'+bx+'" y="3" width="1.2" height="18" rx=".6" fill="#0b0d11"/><circle cx="'+(bx+.6)+'" cy="'+(12+((q*7)%9-4))+'" r="1.6" fill="'+Y+'"/>'}
    }
    return o+'</svg>';
  }
  function v2Models(){
    var box=$('#mList');if(!box) return;
    var q=($('#mSearch').value||'').trim().toLowerCase();box.innerHTML='';var n=0;
    var ms0=store.prefs.msort||'f', list=store.profiles.slice();
    if(ms0==='f') list.sort(function(a,b){return ((b.cfg&&b.cfg.fav)?1:0)-((a.cfg&&a.cfg.fav)?1:0)||store.profiles.indexOf(a)-store.profiles.indexOf(b)});
    else if(ms0==='r') list.sort(function(a,b){return ((b.cfg&&b.cfg.st&&b.cfg.st.last)||0)-((a.cfg&&a.cfg.st&&a.cfg.st.last)||0)});
    else list.sort(function(a,b){return profLbl(a).localeCompare(profLbl(b))});
    var sb=$('#mSort');if(sb) Array.prototype.forEach.call(sb.children,function(b){b.setAttribute('aria-pressed',String(b.dataset.s===ms0))});
    list.forEach(function(p){
      var name=profLbl(p);if(q&&name.toLowerCase().indexOf(q)<0) return;n++;
      var card=document.createElement('div');card.className='v2-mcard'+(p.id===store.active?' v2on':'');card.style.setProperty('--mc',ACC[(p.cfg&&p.cfg.accent)||0]);
      var main=document.createElement('button');main.type='button';main.className='v2-mmain';
      main.innerHTML='<span class="v2-thw">'+(p.cfg&&p.cfg.photo?'<img class="v2-mph" alt="" src="'+p.cfg.photo+'">':v2Thumb(p.cfg||{}))+(p.cfg&&p.cfg.icon&&!p.cfg.photo?'<span class="v2-mbadge">'+v2MiSvg(p.cfg.icon)+'</span>':'')+'</span><b></b><small></small>';
      main.querySelector('b').textContent=name;var pmt=window.mk6DrvToday?window.mk6DrvToday(p.id):0;main.querySelector('small').textContent=v2Sub(p)+(pmt>=60000?' · '+Math.round(pmt/60000)+' min today':'');
      var lp=0,lpFired=false;
      main.addEventListener('pointerdown',function(){lpFired=false;clearTimeout(lp);lp=setTimeout(function(){lpFired=true;feedback('hold');mmOpen(card,p)},500)});
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){main.addEventListener(ev,function(){clearTimeout(lp)})});
      main.addEventListener('contextmenu',function(e){e.preventDefault();if(!lpFired){lpFired=true;mmOpen(card,p)}});
      main.addEventListener('click',function(){if(lpFired){lpFired=false;return}if(p.id!==store.active) switchProfile(p.id);v2Go('drive')});
      // build 212: long-press (or right-click / Shift+F10) opens the card menu; a pinned model shows a small star
      main.setAttribute('aria-haspopup','menu');main.addEventListener('keydown',function(e){if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();mmOpen(card,p,true)}});
      var stl=document.createElement('span');stl.className='v2-mst';stl.textContent=v2Stat(p);
      main.appendChild(stl);
      card.appendChild(main);if(p.cfg&&p.cfg.fav){var pin=document.createElement('span');pin.className='v2-pin';pin.textContent='\u2605';pin.setAttribute('aria-label','Pinned');card.appendChild(pin)}box.appendChild(card);
    });
    var add=document.createElement('button');add.type='button';add.className='v2-mcard v2-madd';
    add.innerHTML=v2Ic('plus','ic big')+'<b></b><small></small>';add.querySelector('b').textContent='New model';add.querySelector('small').textContent='Template or empty';
    add.addEventListener('click',function(){v2Go('tpl')});
    if(!q) box.appendChild(add);
    $('#mNone').hidden=n>0;var mnt=$('#mNoneT');if(mnt&&!n) mnt.textContent=q?'No model called \u201c'+(($('#mSearch')||{}).value||'').trim()+'\u201d':'No model matches your search';
  }
  (function(){var s=$('#mSearch');if(s) s.addEventListener('input',v2Models);
    var sb=$('#mSort');if(sb) sb.addEventListener('click',function(e){var b=e.target.closest('button[data-s]');if(!b) return;store.prefs.msort=b.dataset.s;save();feedback('tick');v2Models()})})();

  // ---- build 212 · model card menu (long-press): Pin, Model settings, Share as a code, Duplicate, Delete ----
  var MMI={pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    set:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    qr:'<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M16 12h1"/><path d="M12 21v-1"/>',
    dup:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    del:'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'};
  var MM=null;
  function mmClose(){if(!MM) return;MM.card.classList.remove('mm-on');MM.dim.remove();MM.pop.remove();document.removeEventListener('keydown',MM.esc);MM=null}
  function mmOpen(card,p,kb){mmClose();if(V2.v!=='models') return;
    var dim=document.createElement('div');dim.className='mm-dim';var pop=document.createElement('div');pop.className='mm-pop';pop.setAttribute('role','menu');pop.setAttribute('aria-label',profLbl(p));
    var fav=!!(p.cfg&&p.cfg.fav),one=store.profiles.length<=1;
    var it=[['pin',fav?'Unpin':'Pin to top'],['set','Model settings'],['qr','Share as a code'],['dup','Duplicate'],['del','Delete']];
    pop.innerHTML=it.map(function(x){return '<button type="button" role="menuitem" data-a="'+x[0]+'"'+(x[0]==='del'?' class="del"':'')+(x[0]==='del'&&one?' disabled':'')+'><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+MMI[x[0]]+'</svg><span></span></button>'}).join('');
    Array.prototype.forEach.call(pop.children,function(b,k){b.querySelector('span').textContent=it[k][1]});
    document.body.appendChild(dim);document.body.appendChild(pop);card.classList.add('mm-on');
    var r=card.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight,W=innerWidth,Hh=innerHeight;
    var x=r.right-14;if(x+pw>W-8) x=Math.max(8,r.left+14-pw);if(x<8) x=8;var y=r.top+16;if(y+ph>Hh-8) y=Math.max(8,Hh-8-ph);
    pop.style.left=x+'px';pop.style.top=y+'px';
    var esc=function(e){if(e.key==='Escape') mmClose()};document.addEventListener('keydown',esc);
    MM={card:card,pop:pop,dim:dim,esc:esc};dim.addEventListener('click',mmClose);
    var f=pop.querySelector('button');if(f&&kb) try{f.focus({preventScroll:true})}catch(_){}
    var armed=0;
    pop.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b||b.disabled) return;var a=b.getAttribute('data-a');
      if(a==='pin'){if(p.cfg){p.cfg.fav=!p.cfg.fav;save();feedback('tick')}mmClose();v2Models();return}
      if(a==='set'){mmClose();if(p.id!==store.active) switchProfile(p.id);v2Go('medit');return}
      if(a==='qr'){mmClose();if(p.id!==store.active) switchProfile(p.id);if(window.mk6QrShow) window.mk6QrShow();return}
      if(a==='dup'){mmClose();if(store.profiles.length>=MAX_MODELS){toast('Model list is full.');return}
        var cp={id:uid(),name:(p.name||'Model')+' copy',cfg:sanitizeCfg(JSON.parse(JSON.stringify(p.cfg||{})))};if(cp.cfg) cp.cfg.fav=false;
        store.profiles.splice(store.profiles.indexOf(p)+1,0,cp);save();feedback('ok');toast('Copied: '+cp.name);v2Models();return}
      if(a==='del'){
        if(!armed){armed=1;b.querySelector('span').textContent='Tap again to delete';b.classList.add('warn');return}
        mmClose();var pix=store.profiles.indexOf(p);store.profiles=store.profiles.filter(function(q){return q.id!==p.id});
        if(p.id===store.active) switchProfile(store.profiles[0].id); else save();
        v2Models();
        undoToast('"'+(p.name||'Model')+'" deleted',function(){if(store.profiles.some(function(q){return q.id===p.id})) return;store.profiles.splice(Math.min(pix,store.profiles.length),0,p);save();v2Models()});
      }});
  }
  uiEvery(function(){if(MM&&V2.v!=='models') mmClose()},300);
  window.mk6ModelMenu=function(i){var c=document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)')[i||0];var name=c&&c.querySelector('b').textContent;var p=store.profiles.find(function(x){return profLbl(x)===name});if(c&&p) mmOpen(c,p)};
  var V2TPL={
    car:{name:'Car / Truck',ch:['Drive','Steering','Lights','Winch','Rear lights','Channel F'],light:[2,4]},
    exc:{name:'Excavator / crane',ch:['Left track','Right track','Boom','Bucket','Swing','Arm'],light:[]},
    dual:{name:'Dual stick car',ch:['Drive','Steering','Arm','Bucket','Lights','Channel F'],light:[4]},
    four:{name:'Robot (4 motors)',ch:['Motor 1','Motor 2','Motor 3','Motor 4','Channel E','Channel F'],light:[]},
    empty:{name:'My board',ch:null,light:[]}
  };
  // Templates page = the one place to start a model: name, template or copy, and optionally open it sideways to arrange
  function v2NewTpl(key){
    if(store.profiles.length>=MAX_MODELS){toast('Model list is full.');return}
    var t=key==='copy'?null:V2TPL[key];if(key!=='copy'&&!t) return;
    var ni=$('#tpName'),nm=(ni&&ni.value.trim().slice(0,24))||(key==='copy'?((curName()||'Model')+' copy').slice(0,24):t.name);
    var fav=$('#tpFav')&&$('#tpFav').getAttribute('aria-checked')==='true',cfg; // build 248: replaces 'Open sideways' (sideways is the default now)
    if(key==='copy'){cfg=JSON.parse(JSON.stringify(C));Object.keys(cfg).forEach(function(k){if(k.charAt(0)==='_') delete cfg[k]});delete cfg.st;delete cfg.fav}
    else{cfg=baseCfg(t.ch||undefined);t.light.forEach(function(i){cfg.ch[i].kind='light'});cfg.board=[];cfg.hubs=C.hubs.slice()}
    cfg.layout='board';cfg.dash=true;if(fav) cfg.fav=true;
    var p={id:uid(),name:nm,cfg:sanitizeCfg(cfg)};store.profiles.push(p);switchProfile(p.id);
    if(key!=='copy'&&DTPL[key]) dtplApply(DTPL[key],nm);
    save();if(ni) ni.value='';v2Go('drive');feedback('success');
    if(key==='empty'){var e=$('#bdEdit');if(e&&e.getAttribute('aria-pressed')!=='true') e.click()}
  }
  function curName(){var p=store.profiles.filter(function(x){return x.id===store.active})[0];return p&&p.name}
  v2Click('#tpFav',function(){var b=$('#tpFav'),on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));feedback('tick')});
  Array.prototype.forEach.call(document.querySelectorAll('[data-wiz]'),function(b){b.addEventListener('click',function(){v2NewTpl(b.dataset.wiz)})});
  // ---- (+) in the tab bar: a new dashboard, opened sideways in edit mode ----
  var NDASH=false, ND_FORCED=false;
  function ndTry(){if(!NDASH||!dashOn()) return;NDASH=false;if(!bdEditing){var e=$('#dbEdit');if(e) e.click()}}
  function ndDone(){if(ND_FORCED){ND_FORCED=false;try{NB.orient('auto')}catch(_){}}}
  window.addEventListener('resize',function(){setTimeout(ndTry,250)});
  $('#dbEdit').addEventListener('click',function(){if(!bdEditing) ndDone()});
  $('#dbExit').addEventListener('click',ndDone);
  v2Click('#tabPlus',function(){if(store.profiles.length>=MAX_MODELS){toast('Model list is full.');return}v2Go('tpl')});
  v2Click('#tSave',function(){$('#exBtn').click()});
  v2Click('#qaNewSeq',function(){v2Go('d-seq');var x=$('#seqNew');if(x) x.click()});
  v2Click('#qaGoRec',function(){v2Go('d-rec')});
  v2Click('#tLoad',function(){$('#imBtn').click();if(!NB) v2Go('backup')});

  // ---- 4 · Settings: switches and values on the rows ----
  function v2Practice(on){
    if(!!store.prefs.practice===on) return;
    if(S.connected) v2Conn();
    if(S.connected){S.connected=false;hubMsg=''}
    hubMsg='';store.prefs.practice=on;save();paintLink();v2Paint();
    toast(on?'Practice mode: no hub is used, outputs are only shown.':'Practice mode off.');
  }
  function v2Fire(el){if(!el) return;try{el.dispatchEvent(new Event('change',{bubbles:true}))}catch(_){}}
  // build 228: Vibration and Click sound are two switches
  v2Click('#sFb',function(){
    var on=!store.prefs.haptic,c=$('#optHaptic');if(c&&c.checked!==on){c.checked=on;v2Fire(c)}
    store.prefs.haptic=on;save();v2Paint();if(on) feedback('ok');
  });
  v2Click('#sSnd',function(){
    var on=!store.prefs.sound,c=$('#optSound');if(c&&c.checked!==on){c.checked=on;v2Fire(c)}
    store.prefs.sound=on;save();v2Paint();if(on) feedback('ok');
  });
  // reconnect and full screen switches drive the stored checkboxes, so the old handlers keep doing the work
  [['#sRelink','#optRelink'],['#sFull','#optFull']].forEach(function(q){v2Click(q[0],function(){var c=$(q[1]);c.checked=!c.checked;v2Fire(c);v2Paint()})});

  // ---- 5 · Hub: output LEDs, channel-test knobs with LED rings, add a second / third hub ----
  // ---- Hub wiring view: the MK6 hub with its six ports, plugs, cables and the part on each port (part pictures in img/pf) ----
  var WR={slot:0,root:null,svg:null,cur:null,raf:0,last:0,key:'',host:'wrHost',on:true};
  var LT=L;
  // every hub picture is its own instance (own parts, cables and drag state); the port panel under them is shared: WCUR is the picture that opened it
  var WCUR=null,WALLI=[],WALLK='';
  function mkWire(WR){
var API={WR:WR};
var G='#1D9E75',Y='#EF9F27',R='#E24B4A',K='#ffd84a',OFF='rgba(150,160,175,.28)';
function col(f){return f<=.55?G:f<=.8?Y:R}
var DEFS='<defs>'+
 '<radialGradient id="gMetal" cx="35%" cy="30%"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".45" stop-color="#8d939c"/><stop offset="1" stop-color="#3a4049"/></radialGradient>'+
 '<radialGradient id="gMetalL" cx="35%" cy="30%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#a3aab3"/></radialGradient>'+
 '<radialGradient id="gOrange" cx="40%" cy="35%"><stop offset="0" stop-color="#ffc27a"/><stop offset=".6" stop-color="#e0861f"/><stop offset="1" stop-color="#9a5208"/></radialGradient>'+
 '<linearGradient id="gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eceef1"/><stop offset="1" stop-color="#c9ced5"/></linearGradient>'+
 '<linearGradient id="gCap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a919b"/><stop offset=".35" stop-color="#d9dde2"/><stop offset=".55" stop-color="#6b727c"/><stop offset="1" stop-color="#3e444d"/></linearGradient>'+
 '<radialGradient id="gCapF" cx="40%" cy="35%"><stop offset="0" stop-color="#7a818b"/><stop offset="1" stop-color="#3a4049"/></radialGradient>'+
 '<linearGradient id="gTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".55" stop-color="#d9dce1"/><stop offset="1" stop-color="#b9bec6"/></linearGradient>'+
 '<linearGradient id="gSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d838d"/><stop offset="1" stop-color="#3e434b"/></linearGradient>'+
 '<radialGradient id="gStud" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f7f8fa"/><stop offset=".6" stop-color="#cfd3d9"/><stop offset="1" stop-color="#9ea4ad"/></radialGradient>'+
 '<radialGradient id="gHole" cx="50%" cy="60%"><stop offset="0" stop-color="#4b515a"/><stop offset="1" stop-color="#8f959e"/></radialGradient>'+
 '<linearGradient id="gPin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d939c"/><stop offset=".5" stop-color="#f4f6f8"/><stop offset="1" stop-color="#7a808a"/></linearGradient>'+
 '<linearGradient id="gMot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0f2f5"/><stop offset=".55" stop-color="#c3c8cf"/><stop offset="1" stop-color="#868d97"/></linearGradient>'+
 '<linearGradient id="gMotD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a909a"/><stop offset="1" stop-color="#4a4f57"/></linearGradient>'+
 '<radialGradient id="gKnob" cx="40%" cy="35%"><stop offset="0" stop-color="#5a6376"/><stop offset=".6" stop-color="#2a303b"/><stop offset="1" stop-color="#14181f"/></radialGradient>'+
 '<filter id="fGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
 '<filter id="fSoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".55"/></filter>'+
 '</defs>';




// orange axle disc, ellipse fitted to the picture pixels (cv2.fitEllipse): centre x,y, semi-axes rx,ry (px), rotation (deg); picture size
var IMG={m:{e:[94.33,440.16,21.95,57.7,162.05],W:900,H:677},l:{e:[83.4,459.65,18.81,50.01,162.03],W:900,H:676},xl:{e:[140.93,452.66,18.83,49.42,162.23],W:900,H:721},bg:{es:[[176.32,362.57,23.62,33.76,22.48],[294.34,325.22,23.68,33.77,23.09]],red:1,W:900,H:493},sv:{e:[82.9,595.64,18.94,49.24,161.34],W:900,H:757},lt:{lamps:[[0.012,0.66],[0.152,0.867]],W:408,H:286}};
// outline of the visible part in each picture (traced from its alpha): taps land on the part, not on the clear corners of its picture
var HIT={"m": "M858,118 829,102 785,48 739,12 739,0 639,0 637,14 144,178 118,196 106,222 44,245 13,305 0,306 0,405 14,407 23,458 23,543 100,611 144,676 222,676 226,661 885,443 886,350 899,349 899,194 886,193Z", "l": "M899,171 886,171 840,126 779,119 774,62 726,12 726,0 646,0 627,40 262,155 231,194 221,225 127,249 85,208 39,208 0,227 0,304 18,310 18,334 0,343 0,502 50,536 78,599 124,615 178,661 179,675 248,675 269,631 274,586 338,572 387,597 418,597 750,485 771,452 807,453 820,471 899,451Z", "xl": "M662,0 566,0 564,14 218,133 97,163 55,182 35,219 22,222 15,249 0,250 0,408 26,416 54,515 90,590 90,616 118,644 136,690 187,707 188,720 293,720 294,707 780,546 817,502 876,467 887,443 899,443 899,316 887,316 821,258 763,112 669,34Z", "bg": "M899,160 885,158 850,109 811,91 732,91 679,69 623,12 623,0 520,0 520,12 491,29 452,90 374,115 346,115 291,90 216,108 156,184 77,209 12,266 0,266 0,429 147,475 196,473 211,480 211,492 317,492 317,480 341,467 387,405 492,380 548,403 620,395 687,458 725,479 726,492 806,492 807,479 847,460 884,386 899,382Z", "sv": "M774,0 685,0 678,16 158,194 103,202 27,236 13,272 0,273 0,583 13,584 52,693 97,756 211,756 212,743 439,669 471,599 476,521 540,509 601,573 641,580 683,553 694,528 693,451 747,440 826,511 864,507 899,489 899,194 886,193 853,83 802,57Z", "lt": "M0,168 0,212 27,212 36,228 54,229 62,272 87,272 88,285 148,285 151,270 277,222 324,226 407,204 407,127 380,116 355,85 322,85 306,55 264,19 260,0 160,0 160,12 104,69 92,149Z"};
// shown turning speed: the real rpm slowed down so the eye can follow it (a real 400 rpm axle turns too far between two frames
// and looks the same at any speed); slow, medium and fast now look clearly different
var VSPD=.4;
var TAU={m:.12,l:.2,xl:.35,bg:.3,sv:.15,lt:.1},LAY=6;
function mul(a,b){return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]]}
function rotM(d){var r=d*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [c,s,-s,c,0,0]}
// matrix that maps the unit circle (rotated by theta) onto the fitted ellipse of the orange disc: exact rotation in the disc's plane
function discMatrix(e,theta){var A=mul(rotM(e[4]),[e[2],0,0,e[3],0,0]);var M=mul([1,0,0,1,e[0],e[1]],mul(A,rotM(theta)));return 'matrix('+M.map(function(v){return v.toFixed(5)}).join(' ')+')'}
// axle hole (cross) in unit-circle coordinates, drawn like the source pictures: flat orange disc with a thick black rim,
// cross hole with a heavy black border and a lit orange centre (light stays fixed while the cross turns)
function crossPath(w,l){return 'M'+(-w)+' '+(-l)+'H'+w+'V'+(-w)+'H'+l+'V'+w+'H'+w+'V'+l+'H'+(-w)+'V'+w+'H'+(-l)+'V'+(-w)+'H'+(-w)+'Z'}
var CR_OUT=crossPath(.35,.82),CR_IN=crossPath(.23,.62);

var RPM={m:405,l:390,xl:220,bg:420,sv:0,lt:0};
// output discs of a part: most have one (e), the buggy motor has two (es) that turn together
function discsOf(d){return d.es||(d.e?[d.e]:[])}
// cable exit point on each picture (fraction of picture)
var EXIT={m:[.93,.30],l:[.97,.40],xl:[.92,.32],bg:[.95,.45],sv:[.96,.40],lt:[.97,.6]};
// scene layout
// true scale: U scene units = 1 stud (8 mm). Hub drawing: 162 px per stud (stud pitch in the drawing).
var U=54,HS=.38,HX=680-942.5*HS,HY=770-70*HS;   // hub 9 x 5 studs (162 px per stud in the hub drawing)    // hub drawing placed with translate(HX,HY) scale(HS)
// part length in studs (BrickArchitect sizes: Med 3x3x6, Lg 3x4x7, XL 5x5x6, Servo 3x5x7); the picture is scaled so its width spans that length
var LEN={m:6,l:7,xl:6,bg:9.75,sv:7};
// Mould King motors (pictures from the user's reference drawings): same fields as the parts above
IMG.mk_m={e:[69.58, 268.55, 15.36, 31.94, 153.52],W:480,H:397};HIT.mk_m="M415,13 403,9 393,15 344,0 63,132 53,154 24,169 13,197 0,210 2,237 18,280 19,324 117,396 466,234 479,155 475,114 450,60 422,37 427,28Z";TAU.mk_m=0.12;RPM.mk_m=405;EXIT.mk_m=[0.8438, 0.1408];LEN.mk_m=6.6;
IMG.mk_l={e:[70.78, 317.57, 15.57, 30.15, 153.65],W:556,H:449};HIT.mk_l="M551,113 501,74 464,81 457,41 463,31 450,14 442,11 428,17 406,1 386,2 369,15 358,35 336,39 155,121 136,145 133,169 90,190 48,163 17,174 1,200 4,220 17,231 0,260 7,296 1,333 44,368 65,405 105,415 147,447 170,446 195,420 198,401 191,386 223,372 253,385 279,384 465,299 481,277 490,275 507,287 536,279 554,252Z";TAU.mk_l=0.2;RPM.mk_l=390;EXIT.mk_l=[0.7932, 0.1293];LEN.mk_l=7.7;
IMG.mk_xl={e:[118.8, 322.53, 16.21, 33.75, 153.98],W:613,H:495};HIT.mk_xl="M455,15 442,11 432,18 427,8 407,1 374,0 54,146 18,176 0,222 13,297 23,302 39,349 78,415 78,427 116,476 139,479 170,494 217,487 538,340 554,321 598,291 612,258 602,200 558,165 505,68 462,40 468,32Z";TAU.mk_xl=0.35;RPM.mk_xl=220;EXIT.mk_xl=[0.7284, 0.1134];LEN.mk_xl=6.6;
IMG.mk_sv={e:[79.63, 433.36, 17.02, 37.1, 151.52],W:618,H:542};HIT.mk_sv="M536,19 524,15 514,22 488,0 464,3 42,187 22,201 0,241 9,266 8,295 1,304 8,343 1,381 11,396 26,452 75,531 145,541 324,460 341,432 344,369 373,355 382,355 432,393 465,387 486,358 487,305 511,295 567,335 585,333 606,319 617,294 617,241 607,210 602,131 578,72 567,57 543,43 549,36Z";TAU.mk_sv=0.15;RPM.mk_sv=0;EXIT.mk_sv=[0.8706, 0.1276];LEN.mk_sv=7.7;
function hx(x){return HX+x*HS}function hy(y){return HY+y*HS}

var POS={},POS0={},SLOT={},SXS=[40,470,900];
// part spots around the hub: each port's part sits on the side its cable leaves the plug
//   6.0: B D F plugs face the back (parts above the hub), A C E the front (parts below)
//   4.0: B and A leave toward the A/B end (left), C and D toward the C/D end (right)
function slotsFor(kind){SLOT={};
 if(kind==='4'){SLOT.B={x:120,y:20,w:420,h:330,top:true};SLOT.C={x:820,y:20,w:420,h:330,top:true};SLOT.A={x:120,y:1130,w:420,h:330,top:false};SLOT.D={x:820,y:1130,w:420,h:330,top:false}}   // closer to the smaller true-scale 4.0 hub
 else{['B','D','F'].forEach(function(k,j){SLOT[k]={x:SXS[j],y:20,w:420,h:330,top:true}});['A','C','E'].forEach(function(k,j){SLOT[k]={x:SXS[j],y:1130,w:420,h:330,top:false}})}
 POS0={};Object.keys(SLOT).forEach(function(k){var sl=SLOT[k];POS0[k]=[sl.x+sl.w/2,sl.y+sl.h/2+(sl.top?-20:20)]})}
// one stud for every picture in the wiring (real sizes): STUD = svg px per stud upward. Hubs use their own stud height (AZ);
// motors use their orange output disc (about 1.04 stud across on every PF/MK motor); the LED brick uses its studs
var STUD=42,SU=STUD*70.2/63;   // SU: one stud along the floor (iso axis), for the scale bar
function partScale(t,d){if(t==='lt') return 1.05*STUD/44;var e=d.e||(d.es&&d.es[0]);return e?STUD*0.52/e[3]:LEN[t]*U/d.W}
// default spot of each part: its slot centre, pushed sideways only as far as needed so wide parts in one row do not overlap
function rowsOf(){return HKIND==='4'?[['B','C'],['A','D']]:[['B','D','F'],['A','C','E']]}
// stacked parts wait beside the hub (left of it for the A/B end, right for the far end), back-row ports high, front-row ports low
function sideSpots(){var hc=HUBOV||(C.pfp&&C.pfp[NMAX+WR.slot])||[680,745],hw=HWH[0]*HK/2,L=Math.max(8,hc[0]-hw-24),Rx=Math.min(1352,hc[0]+hw+24);
 var ks=Object.keys(ST).filter(isStk),spot={},used={};
 var pref=function(k){var b=baseOf(k),left=HKIND==='4'?(b==='A'||b==='B'):(b==='A'||b==='B'||b==='C'||b==='D'),hi=SLOT[b]&&SLOT[b].top;return [[left,hi],[left,!hi],[!left,hi],[!left,!hi]]};
 ks.sort(function(a,b){return 'ABEFCD'.indexOf(baseOf(a))-'ABEFCD'.indexOf(baseOf(b))}).forEach(function(k){var t=ST[k].t,w=IMG[t].W*partScale(t,IMG[t]);
  var c=pref(k).filter(function(q){return !used[q[0]+'|'+q[1]]})[0];if(!c) return;used[c[0]+'|'+c[1]]=1;
  spot[k]=[c[0]?Math.max(8+w/2,L-w/2):Math.min(1352-w/2,Rx+w/2),c[1]?hc[1]-170:hc[1]+190]});return spot}
function pos0(k){if(isStk(k)){var sp=sideSpots()[k];if(sp) return sp}var row=rowsOf().filter(function(r){return r.indexOf(k)>=0})[0];if(!row||!POS0[k]) return (POS0[k]||[680,745]).slice();
 var w=row.map(function(q){var t=ST[q]&&ST[q].t;return t?IMG[t].W*partScale(t,IMG[t]):340}),c=row.map(function(q){return POS0[q][0]}),G=24,n=row.length,i;
 for(i=1;i<n;i++) c[i]=Math.max(c[i],c[i-1]+(w[i-1]+w[i])/2+G);
 c[n-1]=Math.min(c[n-1],1352-w[n-1]/2);for(i=n-2;i>=0;i--) c[i]=Math.min(c[i],c[i+1]-(w[i]+w[i+1])/2-G);
 c[0]=Math.max(c[0],8+w[0]/2);return [c[row.indexOf(k)],POS0[k][1]]}
function fit(t,k){if(typeof k!=='string') k=Object.keys(SLOT).filter(function(q){return SLOT[q]===k})[0];var d=IMG[t],sc=partScale(t,d),w=d.W*sc,h=d.H*sc,c=POS[k],x=c[0]-w/2;if(t==='bg') x=Math.max(8,Math.min(1352-w,x));return {k:sc,x:x,y:c[1]-h/2,w:w,h:h}}

function partSvg(k){var s=ST[k],t=s.t;if(!t) return '';var f=fit(t,k),d=IMG[t],o='';
 o+='<g class="pt" data-p="'+k+'" style="cursor:pointer" id="pt'+k+'" transform="translate('+f.x.toFixed(1)+' '+f.y.toFixed(1)+') scale('+f.k.toFixed(5)+')"><image href="img/pf/'+t+'.webp" width="'+d.W+'" height="'+d.H+'" pointer-events="none"/><path class="hit" d="'+HIT[t]+'" fill="transparent"/>';
 var kP=k;discsOf(d).forEach(function(e,q){var k=kP+(q?'_'+q:''),M0=discMatrix(e,0),rd=d.red;
  o+='<defs><linearGradient id="od'+k+'" x1="0" y1="0" x2="1" y2="1">'+(rd?'<stop offset="0" stop-color="#a3231b"/><stop offset=".55" stop-color="#951d16"/><stop offset="1" stop-color="#7d1611"/>':'<stop offset="0" stop-color="#9e5d22"/><stop offset=".55" stop-color="#95571e"/><stop offset="1" stop-color="#8a4e19"/>')+'</linearGradient>'+
   '<radialGradient id="ol'+k+'" cx="50%" cy="50%" r="50%">'+(rd?'<stop offset="0" stop-color="#ff8a78"/><stop offset=".45" stop-color="#f0503f"/><stop offset=".8" stop-color="#cc2a20"/><stop offset="1" stop-color="#a11e17"/>':'<stop offset="0" stop-color="#fcc87f"/><stop offset=".45" stop-color="#f6b062"/><stop offset=".8" stop-color="#de8238"/><stop offset="1" stop-color="#b8692a"/>')+'</radialGradient>'+
   '<clipPath id="cp'+k+'"><circle r=".97" transform="'+M0+'"/></clipPath>';
  for(var j=0;j<LAY;j++) o+='<clipPath id="ic'+k+'_'+j+'"><path id="icp'+k+'_'+j+'" d="'+CR_IN+'" transform="'+M0+'"/></clipPath>';
  o+='</defs><circle pointer-events="none" id="gl'+k+'" r="1.22" fill="none" stroke-width="1.4" vector-effect="non-scaling-stroke" filter="url(#fGlow)" opacity="0" transform="'+M0+'"/>'+
   '<circle r="1.03" fill="url(#od'+k+')" stroke="#050505" stroke-width=".9" vector-effect="non-scaling-stroke" transform="'+M0+'"/><g clip-path="url(#cp'+k+')">';
  for(var j=0;j<LAY;j++) o+='<g id="ly'+k+'_'+j+'" opacity="'+(j?0:1)+'"><path id="cro'+k+'_'+j+'" d="'+CR_OUT+'" fill="#050505" stroke="#050505" stroke-width=".5" stroke-linejoin="round" vector-effect="non-scaling-stroke" transform="'+M0+'"/><g clip-path="url(#ic'+k+'_'+j+')"><ellipse cx="'+e[0]+'" cy="'+e[1]+'" rx="'+(e[2]*.72)+'" ry="'+(e[3]*.72)+'" transform="rotate('+e[4]+' '+e[0]+' '+e[1]+')" fill="url(#ol'+k+')"/></g></g>';
  o+='</g>'});
 if(d.lamps) d.lamps.forEach(function(q,j){o+='<circle pointer-events="none" id="lg'+k+'_'+j+'" cx="'+(q[0]*d.W)+'" cy="'+(q[1]*d.H)+'" r="70" fill="url(#lampG)" opacity="0"/>'});
 o+='</g>';return o}
// PF plug seen from above, in hub-drawing coordinates (top ports; bottom ports are the same turned 180 deg about the port column).
// 2x2 footprint: contact half sits over the port, stud half clutches the hub's two studs next to the port; cable leaves from the contact end toward the hub edge.
// PF plug, top view, drawn after the user's reference diagram (no lettering). Picture units: body 602..895 x 198..465, cable tab to x=527.
// Placed with the cable tab toward the hub edge, the contact half over the port and the stud half over the hub's two studs.
// ---- 3D hub, drawn in the same line-and-flat-shade style as the motor pictures ----
// World: x,y in the hub drawing's own px (162 px = 1 stud; plate 215..1670 x 88..885), z in studs from the hub's base.
// Screen axes per stud: along the hub (A/B end at right, E/F end at lower left), toward the back (A/C/E row), and up.
var SS=U,AX=[-.84*SS,.40*SS],AY=[-.66*SS,-.42*SS],AZ=[0,-.84*SS],HZ=3.4,PZ=1.15,O3=[0,0];
// the hub is the real picture (redrawn in the motor style); its top plane maps hub-drawing px onto picture px with this affine fit
// (least squares on the 12 stud centres, rms 5 px); HK scales the picture so one stud matches U
var HM=[[-0.53579,-0.46667,1307.89668],[0.25023,-0.3043,143.12769]],HK=.6,HWH=[1125,962],HP=[0,0];
// Hub pictures: the user's 6.0 and 4.0 hub drawings. Their camera was read off the drawings (same as his wireframe views) (the two
// top-face axes, square studs, vertical up); M maps the hub plan (162.5 px = 1 stud) onto the hub top in picture px,
// AZ = picture px per stud upward, K scales the picture. P: centre of each port's contact half on the plan and the way its
// cable leaves; the stud half of the connector sits on the two hub studs inward.
var HUBS={
 '6':{led:[331.5,370.0,7.5,4.6],img:'img/pf/hub6.webp',WH:[890,763],M:[[0.384615, 0.390769, -690.551], [-0.196923, 0.181538, 363.845]],K:42/63,AZ:63,
  P:{A:[1541.74,1382.68,0,1,'f'],B:[1541.74,895.18,0,-1,'b'],C:[1867.6,1382.68,0,1,'f'],D:[1867.6,895.18,0,-1,'b'],E:[2192.03,1382.68,0,1,'f'],F:[2192.03,895.18,0,-1,'b']}},
 '4':{led:[531,227,22,13],ledPoly:[[470,224],[527,199],[594,227],[533,255]],img:'img/pf/hub4.webp',WH:[1003,846],M:[[0.508856, 0.519224, -1521.952875], [-0.248186, 0.252122, 425.916552]],K:42/103.198,AZ:103.198,
  P:{A:[1950.0,1746.15,-1,0,'ab'],B:[1950.0,1420.86,-1,0,'ab'],C:[2762.5,1420.86,1,0,'cd'],D:[2762.5,1746.15,1,0,'cd']}}};
// the user's connectors, cut straight from his drawings of a connector on the hub (6.0: his close-ups of a connector on B and on C; 4.0: on C) and from
// his motor drawing (4.0 A/B). Each drawing is laid over the hub picture with one straight transform found from the hub
// itself, so the connector sits exactly where he drew it; the other ports get the same picture moved by the port spacing.
// 6.0: b = B D F (cable to the back), f = A C E (to the front); 4.0: ab = A B (mouth to the A/B end), cd = C D (to the C/D end)
var PLUGS={b:{W:429,H:367,ex:[40,95]},f:{W:439,H:334,ex:[372,252]},cd:{W:394,H:347,ex:[280,140]},ab:{W:391,H:318,ex:[110,184]}};
// where each port's connector picture sits on the hub picture (svg matrix a b c d e f, hub picture px)
var PLUGM={'6':{A:[0.5850,0,0,0.5850,284.98,174.00],B:[0.5750,0,0,0.5750,164.98,94.00],C:[0.5800,0,0,0.5800,409.98,110.00],D:[0.5750,0,0,0.5750,288.98,30.00],E:[0.5800,0,0,0.5800,533.98,47.00],F:[0.5750,0,0,0.5750,412.98,-33.00]},'4':{A:[1.5113,0.0000,0.0000,1.5113,97.7682,104.6731],B:[1.5113,0.0000,0.0000,1.5113,-78.0063,2.8068],   /* A/B slid ~0.35 stud away from the push button so it and its LED stay visible */
 C:[1.4500,0.0012,-0.0012,1.4500,301.1719,-181.3803],D:[1.4500,0.0012,-0.0012,1.4500,469.9258,-99.4378]}};
var HKIND='',HIMG='',PORTS={};
// stacked connector: a second plug pressed onto the first (same channel); its key is the port letter + '2'
function isStk(k){return k&&k.length===2&&k.charAt(1)==='2'}
function baseOf(k){return isStk(k)?k.charAt(0):k}
function part2At(i){return (Array.isArray(C.pf2)&&C.pf2[i])||''}
var STKH={'6':.98,'4':.98};   // rise of a stacked plug, in studs (one connector height)
function stackPorts(){var h=HUBS[HKIND];PORTS={};Object.keys(h.P).forEach(function(k){PORTS[k]=h.P[k]});
 Object.keys(SLOT).forEach(function(k){if(isStk(k)){delete SLOT[k];delete POS0[k]}});
 Object.keys(ST).forEach(function(k){if(!isStk(k)) return;var b=baseOf(k);PORTS[k]=h.P[b];SLOT[k]=SLOT[b];POS0[k]=POS0[b].slice()})}
function hubKind(){var k=isMk4(WR.slot)?'4':'6',h=HUBS[k];HM=h.M;HK=h.K;HWH=h.WH;HIMG=h.img;PORTS=h.P;AZ=[0,-HK*h.AZ];CW=STUD*.6;   // one cable width for every hub (about 0.6 stud, true scale)
 if(HKIND!==k){HKIND=k;slotsFor(k)}stackPorts()}
function W(x,y,z){return [HP[0]+HK*(HM[0][0]*x+HM[0][1]*y+HM[0][2])+(z-HZ)*AZ[0],HP[1]+HK*(HM[1][0]*x+HM[1][1]*y+HM[1][2])+(z-HZ)*AZ[1]]}
function pt(q){return q[0].toFixed(1)+','+q[1].toFixed(1)}
// matrix that draws hub-drawing px onto the plane z (top face of the hub or of a plug)
// a hole on a vertical face: face spanned by axis e1 (screen per unit) and up; centre c (screen), radius in face units
function hole(c,e1,r,dark){var M='matrix('+e1[0]+' '+e1[1]+' '+AZ[0]+' '+AZ[1]+' '+c[0].toFixed(1)+' '+c[1].toFixed(1)+')';
 return '<g transform="'+M+'"><circle r="'+r+'" fill="url(#'+(dark?'holeD':'holeL')+')" stroke="#0b0c0e" stroke-width="0.075"/><circle r="'+(r*.64)+'" fill="url(#holeIn)" stroke="#0b0c0e" stroke-width="0.055"/>'+
  '<path d="M'+(-r*.5)+' '+(r*.1)+' a'+(r*.55)+' '+(r*.55)+' 0 0 1 '+(r*.42)+' '+(-r*.48)+'" stroke="#fff" stroke-width="0.035" fill="none" stroke-linecap="round" opacity=".85"/></g>'}
function cross(c,e1,r){var M='matrix('+e1[0]+' '+e1[1]+' '+AZ[0]+' '+AZ[1]+' '+c[0].toFixed(1)+' '+c[1].toFixed(1)+')',w=r*.36;
 return '<path d="M'+(-w)+' '+(-r)+'H'+w+'V'+(-w)+'H'+r+'V'+w+'H'+w+'V'+r+'H'+(-w)+'V'+w+'H'+(-r)+'V'+(-w)+'H'+(-w)+'Z" fill="#1b1d21" stroke="#0b0c0e" stroke-width="0.04" transform="'+M+'"/>'}
function hub3d(){var c=[HP[0]+HWH[0]*HK*.5,HP[1]+HWH[1]*HK*.93];
 return '<ellipse cx="'+c[0]+'" cy="'+c[1]+'" rx="'+(HWH[0]*HK*.46)+'" ry="'+(HWH[1]*HK*.09)+'" fill="#000" opacity=".55" filter="url(#soft)"/>'+
  '<image class="hubg" href="'+HIMG+'" x="'+HP[0].toFixed(1)+'" y="'+HP[1].toFixed(1)+'" width="'+(HWH[0]*HK)+'" height="'+(HWH[1]*HK)+'"/>'+(HKIND==='4'?'':hubLed())}
// blue status LED next to the USB port (6.0) or inside the middle push button (4.0): it blinks the hub's number (hub 1 once, hub 2 twice, hub 3 three times,
// quickly) and pauses, with a blue glow pulse on every blink
function hubLed(){var h=HUBS[HKIND];if(!h||!h.led) return '';var hm=(C.hubs&&C.hubs[WR.slot|0]>=0)?C.hubs[WR.slot|0]:(WR.slot|0),n=Math.max(1,Math.min(3,hm+1)),c=[HP[0]+HK*h.led[0],HP[1]+HK*h.led[1]],rx=HK*h.led[2],ry=HK*h.led[3];
 // smooth blink: quick rise, short hold, soft fall; n blinks then a pause
 var step=.26,dur=n*step+.9,rise=.04,hold=.07,fall=.1,kt=[0],vs=[0];
 for(var i=0;i<n;i++){var t=i*step;kt.push((t)/dur,(t+rise)/dur,(t+rise+hold)/dur,(t+rise+hold+fall)/dur);vs.push(0,1,1,0)}
 kt.push(1);vs.push(0);
 WR.ledK={kt:kt,vs:vs,dur:dur};
 // the blink is driven from the frame loop (style.opacity), so it runs the same on every WebView; data-hi is the peak opacity
 function an(attr,lo,hi){return ''}
 var big=h.ledPoly?2.6:7.5,id='led'+HKIND,cx=c[0].toFixed(1),cy=c[1].toFixed(1);
 var o='<g class="hubled" data-slot="'+(WR.slot|0)+'" pointer-events="none" style="display:'+(hubLinkUp()?'':'none')+'"><defs>'+
  '<radialGradient id="'+id+'h"><stop offset="0" stop-color="#5fd4ff" stop-opacity=".9"/><stop offset=".35" stop-color="#1f7bff" stop-opacity=".55"/><stop offset=".7" stop-color="#2b3cff" stop-opacity=".18"/><stop offset="1" stop-color="#2b3cff" stop-opacity="0"/></radialGradient>'+
  '<radialGradient id="'+id+'c"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d8f4ff"/><stop offset=".75" stop-color="#3fb6ff"/><stop offset="1" stop-color="#0a6cff"/></radialGradient>'+
  '<filter id="'+id+'b" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="'+(rx*.9).toFixed(1)+'"/></filter></defs>';
 // wide soft halo and a tighter bloom, both breathing with each blink
 o+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(rx*big*1.5).toFixed(1)+'" ry="'+(rx*big*1.1).toFixed(1)+'" fill="url(#'+id+'h)" class="lb" data-hi=".85" opacity="0">'+an('opacity',0,.85)+'</ellipse>';
 o+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(rx*2.2).toFixed(1)+'" ry="'+(ry*2.2).toFixed(1)+'" fill="#3aa8ff" filter="url(#'+id+'b)" class="lb" data-hi=".9" opacity="0">'+an('opacity',0,.9)+'</ellipse>';
 if(h.ledPoly){var pts=h.ledPoly.map(function(q){return (HP[0]+HK*q[0]).toFixed(1)+','+(HP[1]+HK*q[1]).toFixed(1)}).join(' ');
  // 4.0: the LED lights the push button from inside
  o+='<polygon points="'+pts+'" fill="url(#'+id+'c)" stroke="#7fd8ff" stroke-width="1.2" stroke-linejoin="round" class="lb" data-hi=".92" opacity="0">'+an('opacity',0,.92)+'</polygon>';}
 else{
  o+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx.toFixed(1)+'" ry="'+ry.toFixed(1)+'" fill="#0b2f6b" stroke="#0b0c0e" stroke-width="1"/>';
  o+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx.toFixed(1)+'" ry="'+ry.toFixed(1)+'" fill="url(#'+id+'c)" class="lb" data-hi="1" opacity="0">'+an('opacity',0,1)+'</ellipse>';
  o+='<ellipse cx="'+(c[0]-rx*.3).toFixed(1)+'" cy="'+(c[1]-ry*.35).toFixed(1)+'" rx="'+(rx*.35).toFixed(1)+'" ry="'+(ry*.3).toFixed(1)+'" fill="#ffffff" opacity=".35"/>';}
 return o+'</g>'}
// plug footprint: 2 x 2 studs, width = port pitch so plugs touch; contact half over the port, stud half over the two hub studs
// PF plug, 2 x 2 studs: contact half on the port, stud half on the two studs inward, cable leaving from the contact end.
// Drawn in the plug's own frame on the hub plan: a along the port (side s), b along the cable way (o); the hub picture decides the view.
var PLW=162.5,PLI=243.75,PLO=81.25;
function plg(k){var q=PORTS[k];return {p:[q[0],q[1]],o:[q[2],q[3]],s:[-q[3],q[2]]}}
function LP(g,a,b){return [g.p[0]+g.s[0]*a+g.o[0]*b,g.p[1]+g.s[1]*a+g.o[1]*b]}
// where a connector picture sits on screen for port k: scale c, shift tx, ty
function plugT(k){var P=PLUGS[PORTS[k][4]],q=PLUGM[HKIND][baseOf(k)];if(isStk(k)){q=q.slice();q[5]-=STKH[HKIND]*HUBS[HKIND].AZ}
 return {P:P,q:q,m:[HK*q[0],HK*q[1],HK*q[2],HK*q[3],HP[0]+HK*q[4],HP[1]+HK*q[5]]}}
function plugPt(T,x,y){var m=T.m;return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]}
function plugExit(k){var g=plg(k),c=LP(g,0,PLO),z=HZ+PZ*.32,p=W(c[0],c[1],z),q=W(c[0]+g.o[0]*100,c[1]+g.o[1]*100,z),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;
 var T=plugT(k);if(T.P.ex) p=plugPt(T,T.P.ex[0],T.P.ex[1]);
 return {x:p[0],y:p[1],ox:dx/l,oy:dy/l,top:!!(SLOT[k]&&SLOT[k].top)}}
// colour tag on the plug head, drawn in the plug picture's own pixels so it follows the plug exactly
var PTAG={f:{c:[348,146],a:[100,-54.4],b:[63,32.7],sa:.47,sb:.45},b:{c:[86,46],a:[101.7,-55.3],b:[63,32.7],sa:.45,sb:.40},
 ab:{c:[130,140],a:[53,28],b:[-38,20],sa:.38,sb:.32},cd:{c:[264.5,102],a:[56,27],b:[-37,23],sa:.4,sb:.4}};   // 4.0: on the plug's cable-end top
function plugTag(k,T){if(ST[k+'2']&&ST[k+'2'].t) return '';var L0=baseOf(k),t=PTAG[PORTS[k][4]],col=PCOL[L0];if(!t||!col) return '';
 var P=function(i,j){return plugPt(T,t.c[0]+i*t.a[0]+j*t.b[0],t.c[1]+i*t.a[1]+j*t.b[1])},A=t.sa,B=t.sb;
 var q=[P(-A,-B),P(A,-B),P(A,B),P(-A,B)].map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ');
 var o=P(0,0),ux=P(1,0),vy=P(0,1),la=[(ux[0]-o[0]),(ux[1]-o[1])],lb=[(vy[0]-o[0]),(vy[1]-o[1])],na=Math.hypot(la[0],la[1]),fs=Math.hypot(lb[0],lb[1])*B*1.35;
 var m=[la[0]/na,la[1]/na,lb[0]/Math.hypot(lb[0],lb[1]),lb[1]/Math.hypot(lb[0],lb[1]),o[0],o[1]].map(function(v){return v.toFixed(4)}).join(' ');
 return '<polygon points="'+q+'" fill="'+col+'" stroke="#111" stroke-width="'+(HK*3).toFixed(2)+'" stroke-linejoin="round" pointer-events="none"/>'+
  '<text transform="matrix('+m+')" x="0" y="'+(fs*.36).toFixed(1)+'" text-anchor="middle" font-size="'+fs.toFixed(1)+'" font-weight="800" fill="'+pcolInk(col)+'" font-family="Inter,Arial" pointer-events="none">'+L0+'</text>'}
function plugSvg(k){var g=plg(k),P=PLUGS[PORTS[k][4]],cn=[LP(g,-PLW,-PLI),LP(g,PLW,-PLI),LP(g,PLW,PLO),LP(g,-PLW,PLO)];
 var T=plugT(k);
 return '<image href="img/pf/plug_'+PORTS[k][4]+'.webp" width="'+P.W+'" height="'+P.H+'" transform="matrix('+T.m.map(function(v){return v.toFixed(4)}).join(' ')+')" pointer-events="none"/>'+
  plugTag(k,T)+'<polygon class="sock" data-p="'+k+'" points="'+cn.map(function(c){return W(c[0],c[1],HZ+PZ)}).map(pt).join(' ')+'" fill="transparent" style="cursor:pointer"'+(isStk(k)?' transform="translate(0 '+(-STKH[HKIND]*HUBS[HKIND].AZ*HK).toFixed(1)+')"':'')+'/>'}
function portHit(k){var q=PORTS[k],c=W(q[0],q[1],HZ);return '<circle class="sock" data-p="'+k+'" cx="'+c[0].toFixed(1)+'" cy="'+c[1].toFixed(1)+'" r="44" fill="transparent" style="cursor:pointer"/>'}
// cables that leave a plug up the screen pass behind the plugs, the others in front
var CABB=[],CABF=[];
function cabSides(){CABB=[];CABF=[];Object.keys(PORTS).forEach(function(k){if(!ST[k]||ST[k].na) return;(plugExit(k).oy<0&&PORTS[k][4]!=='ab'?CABB:CABF).push(k)})}
var CW=SS*.62;   // cable width taken from the diagram: four cores fill the plug's cable tab

function roundRun(P,r){var out=[P[0]];
 for(var i=1;i<P.length-1;i++){var a=P[i-1],c=P[i],b=P[i+1],d1=Math.hypot(c[0]-a[0],c[1]-a[1]),d2=Math.hypot(b[0]-c[0],b[1]-c[1]),rr=Math.min(r,d1/2,d2/2);
  if(rr<1){out.push(c);continue}var p=[c[0]+(a[0]-c[0])/d1*rr,c[1]+(a[1]-c[1])/d1*rr],q=[c[0]+(b[0]-c[0])/d2*rr,c[1]+(b[1]-c[1])/d2*rr];
  for(var t=0;t<=12;t++){var u=t/12,v=1-u;out.push([v*v*p[0]+2*v*u*c[0]+u*u*q[0],v*v*p[1]+2*v*u*c[1]+u*u*q[1]])}}
 out.push(P[P.length-1]);
 // even spacing so the core offsets stay smooth
 var res=[out[0]],acc=0;for(var i=1;i<out.length;i++){var a=out[i-1],b=out[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01) continue;var n=Math.max(1,Math.round(l/6));for(var j=1;j<=n;j++) res.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}
 return res}

// obstacle-aware orthogonal router: leave the plug straight out, then take the cheapest of a few square routes that keep clear of the hub and the motors
function segHit(a,b,r){var x0=r[0],y0=r[1],x1=r[2],y1=r[3],t0=0,t1=1,dx=b[0]-a[0],dy=b[1]-a[1],P=[-dx,dx,-dy,dy],Q=[a[0]-x0,x1-a[0],a[1]-y0,y1-a[1]];
 for(var i=0;i<4;i++){if(P[i]===0){if(Q[i]<0) return false}else{var t=Q[i]/P[i];if(P[i]<0){if(t>t1) return false;if(t>t0) t0=t}else{if(t<t0) return false;if(t<t1) t1=t}}}return t1-t0>.02}
function routeOf(k,off){var t=ST[k].t,f=fit(t,k),ex=EXIT[t],e=plugExit(k),A=[e.x,e.y],B=[f.x+ex[0]*f.w,f.y+ex[1]*f.h],G=SS*.5;
 var pk=PORTS[k]&&PORTS[k][4],lead=pk==='ab'?1.2:e.top?.75:1.7,rt=pk==='ab'?-.5236:e.top?0:.3491,ux=e.ox*Math.cos(rt)-e.oy*Math.sin(rt),uy=e.ox*Math.sin(rt)+e.oy*Math.cos(rt),p1=[A[0]+ux*SS*lead,A[1]+uy*SS*lead],Bq=[B[0]+SS*.7,B[1]],H=HUBR,back=!!e.top;
 var L=back?H[1]-SS*.6-off*G:H[3]+SS*.6+off*G,Lo=back?H[3]+SS*.6+off*G:H[1]-SS*.6-off*G,xl=H[0]-SS*.6-off*G,xr=H[2]+SS*.6+off*G;
 var C=[[p1,[p1[0],Bq[1]],Bq],[p1,[p1[0],L],[Bq[0],L],Bq]];
 [xl,xr].forEach(function(xs){C.push([p1,[p1[0],L],[xs,L],[xs,Bq[1]],Bq]);C.push([p1,[p1[0],L],[xs,L],[xs,Lo],[Bq[0],Lo],Bq])});
 var best=null,bs=1e18;
 C.forEach(function(P){var len=0,hit=0;for(var i=0;i<P.length-1;i++){len+=Math.abs(P[i+1][0]-P[i][0])+Math.abs(P[i+1][1]-P[i][1]);
   if(i===1){var dy=P[2]?P[2][1]-P[1][1]:0;if(back?dy>1:dy<-1) hit+=1}else if(i>1&&segHit(P[i],P[i+1],H)) hit+=1;
   Object.keys(ST).forEach(function(q){if(!ST[q].t) return;var g=fit(ST[q].t,q),r=[g.x+g.w*.08,g.y+g.h*.12,g.x+g.w*.92,g.y+g.h*.88];if(segHit(P[i],P[i+1],r)) hit+=q===k?.6:.35})}
  var sc=len+hit*4000+P.length*25;if(sc<bs){bs=sc;best=P}});
 return [A].concat(best,[B])}
function cableGeom(k){var pts=roundRun(ROUTES[k],SS*.75);
 function off(o){var out=[];for(var i=0;i<pts.length;i++){var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1;out.push([pts[i][0]-ty/l*o,pts[i][1]+tx/l*o])}return 'M'+out.map(function(q){return q[0].toFixed(1)+' '+q[1].toFixed(1)}).join(' L')}
 var c=[],h=[],step=CW/4;for(var n=0;n<4;n++){var o=(n-1.5)*step;c.push(off(o));h.push(off(o-step*.25))}
 return {d:off(0),cores:c,hi:h}}
var ROUTES={},HUBR=[0,0,0,0],HUBOV=null;
function routeAll(){
 function X(a,b,c,d){function o(p,q,r){return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])}return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0}
 function cross(Rr){var n=0,ks=Object.keys(Rr);for(var i=0;i<ks.length;i++)for(var j=i+1;j<ks.length;j++){var P=Rr[ks[i]],Q=Rr[ks[j]];for(var a=0;a<P.length-1;a++)for(var b=0;b<Q.length-1;b++) if(X(P[a],P[a+1],Q[b],Q[b+1])) n++}return n}
 var perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];ROUTES={};
 function lane(ks,pm,k){var b=ks.filter(function(q){return !isStk(q)}),j=b.indexOf(k);return j>=0?pm[j]:3+ks.filter(isStk).indexOf(k)}
 [Object.keys(SLOT).filter(function(k){return SLOT[k].top}),Object.keys(SLOT).filter(function(k){return !SLOT[k].top})].forEach(function(g){var ks=g.filter(function(k){return ST[k].t}),best=null,bn=1e9;
  perms.forEach(function(pm){var Rr={};ks.forEach(function(k){Rr[k]=routeOf(k,lane(ks,pm,k))});var all={};for(var q in ROUTES) all[q]=ROUTES[q];for(var q2 in Rr) all[q2]=Rr[q2];var n=cross(all)*1000;ks.forEach(function(k){var P=Rr[k];for(var i=0;i<P.length-1;i++) n+=(Math.abs(P[i+1][0]-P[i][0])+Math.abs(P[i+1][1]-P[i][1]))/1000});if(n<bn){bn=n;best=Rr}});
  if(best) for(var k in best) ROUTES[k]=best[k]})}
var GR3='<linearGradient id="hTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef0f2"/><stop offset="1" stop-color="#dcdfe3"/></linearGradient>'+
 '<linearGradient id="hbC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d9299"/><stop offset="1" stop-color="#4b5056"/></linearGradient>'+
 '<linearGradient id="hcC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef0f2"/><stop offset="1" stop-color="#b9bec4"/></linearGradient>'+
 '<linearGradient id="hvF" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e3e6e9"/></linearGradient>'+
 '<linearGradient id="hvE" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfd3d8"/><stop offset="1" stop-color="#e8eaed"/></linearGradient>'+
 '<radialGradient id="holeL" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#c3c7cc"/><stop offset="1" stop-color="#8a9097"/></radialGradient>'+
 '<radialGradient id="holeD" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#b8bdc4"/><stop offset=".55" stop-color="#6c7178"/><stop offset="1" stop-color="#34383d"/></radialGradient>'+
 '<radialGradient id="holeIn" cx="60%" cy="65%" r="70%"><stop offset="0" stop-color="#5c6168"/><stop offset=".7" stop-color="#202327"/><stop offset="1" stop-color="#0f1113"/></radialGradient>'+'<linearGradient id="hbF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f4349"/><stop offset=".22" stop-color="#7b8087"/><stop offset=".38" stop-color="#a8adb3"/><stop offset=".55" stop-color="#5d6268"/><stop offset="1" stop-color="#383c41"/></linearGradient>'+
 '<linearGradient id="hbE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34383d"/><stop offset=".3" stop-color="#5f646b"/><stop offset=".45" stop-color="#7f848b"/><stop offset=".65" stop-color="#474b51"/><stop offset="1" stop-color="#2c2f33"/></linearGradient>'+
 '<linearGradient id="hcF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#eceef1"/><stop offset=".55" stop-color="#ffffff"/><stop offset="1" stop-color="#cdd1d6"/></linearGradient>'+
 '<linearGradient id="hcE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dbe0"/><stop offset=".45" stop-color="#bfc4ca"/><stop offset="1" stop-color="#9fa5ac"/></linearGradient>'+
 '<linearGradient id="plF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e7278"/><stop offset="1" stop-color="#53575d"/></linearGradient>'+
 '<linearGradient id="plE" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4c5055"/><stop offset="1" stop-color="#383b40"/></linearGradient>'+
 '<linearGradient id="plT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a6e74"/><stop offset="1" stop-color="#585c62"/></linearGradient>';
// cable length along the drawn route: U scene units = 1 stud = 0.8 cm

function cableCm(k){var P=ROUTES[k];if(!P) return 0;var L=0;for(var i=1;i<P.length;i++) L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return L/SU*.8}
function cableMax(k){var i=ST[k].i;return (Array.isArray(C.pcl)&&C.pcl[i]===50)?50:20}
function cabSvg(k){if(!ST[k].t||!ROUTES[k]) return '';var g=cableGeom(k),lng=cableCm(k)>cableMax(k),core=lng?['#4a1214','#5e171a','#4a1214','#5e171a']:['#13233a','#172a45','#13233a','#172a45'],s='';
 s+='<path d="'+g.d+'" stroke="#03060a" stroke-width="'+(CW+5)+'" fill="none" stroke-linecap="butt" stroke-linejoin="round" opacity=".6" transform="translate(3 5)"/>'+
  '<path d="'+g.d+'" stroke="#05080d" stroke-width="'+(CW+4)+'" fill="none" stroke-linecap="butt" stroke-linejoin="round"/>';
 g.cores.forEach(function(c,n){s+='<path d="'+c+'" stroke="'+core[n]+'" stroke-width="'+(CW/4-.4)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'});
 g.hi.forEach(function(c){s+='<path d="'+c+'" stroke="'+(lng?'#ff8a88':'#5f86b8')+'" stroke-width="1.3" fill="none" opacity=".8"/>'});
 // live cable: pulses of light run from the hub to the part (back to the hub in reverse), faster with more power
 return s+'<path id="cf'+k+'" d="'+g.d+'" stroke="#1D9E75" stroke-width="'+(CW*.62)+'" fill="none" stroke-linecap="round" stroke-dasharray="12 30" opacity="0"/>'+
  '<path id="cg'+k+'" d="'+g.d+'" stroke="#fff6c2" stroke-width="'+(CW*.2)+'" fill="none" stroke-linecap="round" stroke-dasharray="12 30" opacity="0"/>'}
function layout(){
 AX=[HK*HM[0][0]*162,HK*HM[1][0]*162];AY=[HK*HM[0][1]*162,HK*HM[1][1]*162];
 var hc=HUBOV||(C.pfp&&C.pfp[NMAX+WR.slot])||[680,745];HP=[hc[0]-HWH[0]*HK/2,hc[1]-HWH[1]*HK/2];var xs=[HP[0],HP[0]+HWH[0]*HK],ys=[HP[1]-PZ*SS,HP[1]+HWH[1]*HK];
 var top=Math.min.apply(0,ys)+O3[1],bot=Math.max.apply(0,ys)+O3[1];
 HUBR=[Math.min.apply(0,xs)+O3[0],top,Math.max.apply(0,xs)+O3[0],bot];
 routeAll();
}
slotsFor('6');Object.keys(POS0).forEach(function(k){POS[k]=POS0[k].slice()});
var PARTS={m:'Motor M',l:'Motor L',xl:'Motor XL',bg:'Buggy motor',sv:'Servo',lt:'LED lights',mk_m:'MK Motor M',mk_l:'MK Motor L',mk_xl:'MK Motor XL',mk_sv:'MK Servo'};

function render(){hubKind();layout();var s='<defs>'+DEFS.replace(/^<defs>|<\/defs>$/g,'')+'<radialGradient id="lampG"><stop offset="0" stop-color="#fff8d0" stop-opacity="1"/><stop offset=".35" stop-color="#ffd84a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient></defs>';
 // LEGO baseplate background (1 stud pitch = U) so the true scale reads at a glance
 s+='<rect x="0" y="0" width="1360" height="1560" fill="url(#plate)"/>';
 // empty ports: a dashed spot where a part can be dropped; filled ports: a soft floor shadow under the part
 Object.keys(SLOT).forEach(function(k){var has=!!ST[k].t,c=POS[k];
  if(has){var f=fit(ST[k].t,k);s+='<g id="sh'+k+'"><ellipse cx="'+(f.x+f.w/2)+'" cy="'+(f.y+f.h*.9)+'" rx="'+(f.w*.48)+'" ry="'+(f.h*.13)+'" fill="#000" opacity=".45" filter="url(#soft)"/></g>'}
  else s+='<g class="slot" data-p="'+k+'"><rect class="dz" x="'+(c[0]-170)+'" y="'+(c[1]-110)+'" width="340" height="220" rx="28" fill="rgba(255,255,255,.02)" stroke="#3a414d" stroke-width="2.5" stroke-dasharray="10 10"/>'+
   '<circle cx="'+c[0]+'" cy="'+c[1]+'" r="46" fill="#1a1e26" stroke="#3a414d" stroke-width="2.5"/><text x="'+c[0]+'" y="'+(c[1]+18)+'" font-size="54" text-anchor="middle" fill="#59606c" font-family="Inter,Arial">+</text>'+
   '<text x="'+c[0]+'" y="'+(c[1]+90)+'" font-size="26" font-weight="800" text-anchor="middle" fill="#59606c" font-family="Inter,Arial">'+k+' · '+tr2('Empty')+'</text></g>'});
 // hub: drawn in 3D
 s+=hub3d();
 // cables: flat 4-core PF cable, drawn as four parallel cores along the cable centre line
 function cab(k){s+=cabSvg(k)}
 
 // back row first (cables leave behind the plugs), then the front row with its cables on top
 cabSides();s+='<g id="cabB" pointer-events="none">';CABB.forEach(function(k){cab(k)});s+='</g>';
 // plugs back to front, so a nearer plug overlaps the one behind it
 Object.keys(PORTS).filter(function(k){return ST[k]&&!ST[k].na}).sort(function(a,b){return W(PORTS[a][0],PORTS[a][1],HZ)[1]-W(PORTS[b][0],PORTS[b][1],HZ)[1]||(isStk(a)?1:0)-(isStk(b)?1:0)}).forEach(function(k){s+=ST[k].t?plugSvg(k):portHit(k)});
 // front cables leave the slot at the bottom of the connector's front face, straight out toward the viewer (as in the user's drawing)
 s+='<g id="cabF" pointer-events="none">';CABF.forEach(function(k){cab(k)});s+='</g>';
 if(HKIND==='4') s+=hubLed();   // 4.0: the button LED shows over the connectors around it
 // scale bar: 5 studs = 4 cm
 s+='<g transform="translate(30 1553)"><path d="M0 0h'+(5*SU)+'M0 -8v16M'+(5*SU)+' -8v16" stroke="#8a93a0" stroke-width="2"/>';for(var q=1;q<5;q++) s+='<path d="M'+(q*SU)+' -4v8" stroke="#8a93a0" stroke-width="1.5"/>';
 s+='<text x="'+(5*SU+14)+'" y="8" font-size="22" fill="#8a93a0" font-family="Inter,Arial" font-weight="700">'+tr2('5 studs = 4 cm')+'</text></g>';
 // parts, each with its × and its label; these three move together while a part is dragged
 Object.keys(SLOT).filter(function(k){return ST[k].t}).sort(function(a,b){var fa=fit(ST[a].t,a),fb=fit(ST[b].t,b);return (fa.y+fa.h)-(fb.y+fb.h)}).forEach(function(k){
  s+='<g id="mvP'+k+'">'+partSvg(k)+'</g>';});
 // label: port letter and part on the first line, the channel's own name on the second
 Object.keys(SLOT).forEach(function(k){var t=ST[k].t;if(!t) return;var txt=tr2(PARTS[t]),nm=String((C.ch[ST[k].i]||{}).name||''),fs=26,w=58+Math.max(txt.length*fs*.56,nm.length*(fs-3)*.55),f=fit(t,k),x=f.x+f.w/2-w/2,y=f.y+f.h+4;
  s+='<g id="mvL'+k+'" pointer-events="none"><rect x="'+x+'" y="'+y+'" width="'+w.toFixed(0)+'" height="'+(nm?72:42)+'" rx="21" fill="#0d1014" fill-opacity=".86" stroke="#3a414d" stroke-width="2"/>'+
   '<text x="'+(x+16)+'" y="'+(y+30)+'" font-size="'+fs+'" font-weight="900" fill="'+(PCOL[baseOf(k)]||'#ffd84a')+'" font-family="Inter,Arial">'+baseOf(k)+'</text>'+
   '<text x="'+(x+46)+'" y="'+(y+30)+'" font-size="'+(fs-2)+'" font-weight="700" fill="#e8e8ea" font-family="Inter,Arial">'+txt+'</text>'+
   (nm?'<text class="lbn" x="'+(x+46)+'" y="'+(y+60)+'" font-size="'+(fs-3)+'" font-weight="700" fill="#ffd84a" font-family="Inter,Arial">'+wesc(nm)+'</text>':'')+'</g>'});
 s=s.replace('<defs>','<defs>'+GR3+'<radialGradient id="btnBlk" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#4a4e55"/><stop offset=".55" stop-color="#1a1c20"/><stop offset="1" stop-color="#08090b"/></radialGradient><pattern id="plate" width="'+U+'" height="'+U+'" patternUnits="userSpaceOnUse" x="'+(HX%U)+'" y="'+(HY%U)+'"><rect width="'+U+'" height="'+U+'" fill="#232a35"/><circle cx="'+U/2+'" cy="'+(U/2+2)+'" r="'+(U*.3)+'" fill="#1a2029"/><circle cx="'+U/2+'" cy="'+U/2+'" r="'+(U*.3)+'" fill="#2a323f" stroke="#343e4c" stroke-width="1.5"/></pattern><filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="10"/></filter><linearGradient id="plugTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a7079"/><stop offset=".5" stop-color="#50555d"/><stop offset="1" stop-color="#3a3e45"/></linearGradient><radialGradient id="studD" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#8a919b"/><stop offset=".6" stop-color="#555a62"/><stop offset="1" stop-color="#34383e"/></radialGradient><linearGradient id="plugG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a818b"/><stop offset=".5" stop-color="#4b5059"/><stop offset="1" stop-color="#2e3238"/></linearGradient>');
 WR.svg.innerHTML=s;WR.svg.classList.toggle('mk4',isMk4(WR.slot));wireEvents();
 // an empty spot also opens on a plain click (keyboard, accessibility tools)
 [].forEach.call(WR.svg.querySelectorAll('.slot'),function(g){g.addEventListener('click',function(){wrOpen(g.getAttribute('data-p'))})});
}

// ======================================================================
// Ports of the shown hub
//   letter A-F  ->  channel index i = hub slot * 6 + port number
//   part        ->  C.pf[i]   (m, l, xl, bg, sv, lt or '' for nothing)
//   spot        ->  C.pfp[i]  (where the part was dragged to), else its default spot
// ST[letter] also keeps the live animation state of that port.
// ======================================================================
var ST={};
function partAt(i){return (Array.isArray(C.pf)&&C.pf[i])||''}
function wrBuildST(){var old=ST;ST={};hubKind();
 for(var p=0;p<PER;p++){var k=LT.charAt(p),i=WR.slot*PER+p,na=isMk4(WR.slot)&&p>=4,t=na?null:(partAt(i)||null),o=old[k];
  var keep=o&&o.i===i&&o.t===t;
  // na: the port does not exist on this hub (E and F on a Mould King 4.0)
  ST[k]={t:t,i:i,na:na,v:keep?o.v:0,w:keep?o.w:0,ang:keep?o.ang:0,flow:0,idle:false};
  var sp=C.pfp&&C.pfp[i];POS[k]=Array.isArray(sp)?sp.slice():(POS0[k]||[680,745]).slice();if(t) inView(k)}
 for(var p2=0;p2<PER;p2++){var b=LT.charAt(p2),i2=WR.slot*PER+p2,t2=part2At(i2);if(!ST[b]||ST[b].na||!ST[b].t||!t2) continue;var k2=b+'2',o2=old[k2],kp=o2&&o2.i===i2&&o2.t===t2;
  ST[k2]={t:t2,i:i2,na:false,stk:true,v:kp?o2.v:0,w:kp?o2.w:0,ang:kp?o2.ang:0,flow:0,idle:false}}
 stackPorts();
 Object.keys(ST).forEach(function(k){if(!isStk(k)) return;var sp=C.pfp&&C.pfp[pfpKey(k)];POS[k]=Array.isArray(sp)?sp.slice():POS0[k].slice()});
 Object.keys(ST).forEach(function(k){var sp=C.pfp&&C.pfp[pfpKey(k)];if(ST[k].t&&!Array.isArray(sp)){POS[k]=pos0(k);inView(k)}})}
// saved spot of a part: channel index, or NMAX+3+channel for a stacked part
function pfpKey(k){return ST[k].stk?NMAX+3+ST[k].i:ST[k].i}
// keep the whole part, and its label under it, inside the picture so it can always be grabbed again
function inView(k){var t=ST[k].t;if(!t) return;var d=IMG[t],sc=partScale(t,d),w=d.W*sc,h=d.H*sc;
 POS[k]=[Math.max(w/2+8,Math.min(1352-w/2,POS[k][0])),Math.max(h/2+8,Math.min(1560-80-h/2,POS[k][1]))]}
function wrRender(){wrBuildST();render()}
function wake(){Object.keys(ST).forEach(function(q){ST[q].idle=false})}

// ======================================================================
// Touch: one handler for the whole picture.
//   tap  (finger moves < 12 px)          -> opens the port under the finger
//   drag a part (layout unlocked)        -> moves the part, cables re-route live
//   drag the hub or a plug (unlocked)    -> moves the hub with its plugs
//   layout locked                        -> taps only; any movement scrolls the page
// What is under the finger is found from data-p on the touched element, so a tap
// can only open the port of the shape that was touched (parts use their traced outline).
// ======================================================================
var HUB0=[680,745];
function svgPt(e){var p=WR.svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(WR.svg.getScreenCTM().inverse())}
function targetOf(el){var g=el&&el.closest?el.closest('.pt,.sock,.slot,.hubg'):null;if(!g) return null;var gp=g.getAttribute('data-p');if(gp&&ST[gp]&&ST[gp].na) return null;
 var kind=g.classList.contains('pt')?'part':g.classList.contains('hubg')?'hub':g.classList.contains('slot')?'empty':'plug';
 return {kind:kind,k:g.getAttribute('data-p')||null}}
function wireEvents(){if(WR.ev) return;WR.ev=true;var svg=WR.svg;
 svg.addEventListener('touchstart',function(e){var t=targetOf(e.target);if(t&&t.kind!=='empty'&&!store.prefs.wrlock) e.preventDefault()},{passive:false});
 svg.addEventListener('pointerdown',function(e){var t=targetOf(e.target);if(!t) return;
  var id=e.pointerId,x0=e.clientX,y0=e.clientY,drag=!store.prefs.wrlock&&t.kind!=='empty',q0=null,from=null,moved=false,raf=0;
  if(drag){e.preventDefault();q0=svgPt(e);from=t.kind==='part'?POS[t.k].slice():((C.pfp&&C.pfp[NMAX+WR.slot])||HUB0).slice()}
  function mv(ev){if(ev.pointerId!==id||!drag) return;var q=svgPt(ev),dx=q.x-q0.x,dy=q.y-q0.y;if(!moved&&Math.hypot(dx,dy)<14) return;moved=true;
   if(t.kind==='part') movePart(t.k,from,dx,dy);
   else{setHub(from,dx,dy);if(!raf) raf=requestAnimationFrame(function(){raf=0;render();wake()})}}
  function up(ev){if(ev.pointerId!==id) return;window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
   if(moved){if(t.kind==='part'){keepOffHub(t.k);savePos()}else save();render();wake();return}
   if(ev.type==='pointerup'&&t.k&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<12) wrOpen(t.k)}
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)})}
function movePart(k,from,dx,dy){POS[k]=[from[0]+dx,from[1]+dy];inView(k);
 var mx=POS[k][0]-from[0],my=POS[k][1]-from[1];
 ['mvP','mvL','sh'].forEach(function(id){var el=WR.root.getElementById(id+k);if(el) el.setAttribute('transform','translate('+mx.toFixed(1)+' '+my.toFixed(1)+')')});
 routeAll();var b=WR.root.getElementById('cabB'),f=WR.root.getElementById('cabF');
 if(b) b.innerHTML=CABB.map(cabSvg).join('');if(f) f.innerHTML=CABF.map(cabSvg).join('');WR.idleReset=true}
function setHub(from,dx,dy){var hw=HWH[0]*HK/2,hh=HWH[1]*HK/2;if(!C.pfp||typeof C.pfp!=='object') C.pfp={};
 C.pfp[NMAX+WR.slot]=[Math.round(Math.max(hw,Math.min(1360-hw,from[0]+dx))),Math.round(Math.max(hh+40,Math.min(1560-hh,from[1]+dy)))]}
// a part dropped on the hub is pushed just off it, the shortest way
function keepOffHub(k){var f=fit(ST[k].t,k),H=HUBR,m=12;if(f.x>H[2]+m||f.x+f.w<H[0]-m||f.y>H[3]+m||f.y+f.h<H[1]-m) return;
 var d=[[H[0]-m-(f.x+f.w),0],[H[2]+m-f.x,0],[0,H[1]-m-(f.y+f.h)],[0,H[3]+m-f.y]].sort(function(a,b){return Math.abs(a[0]+a[1])-Math.abs(b[0]+b[1])})[0];
 POS[k]=[POS[k][0]+d[0],POS[k][1]+d[1]];inView(k)}
function savePos(){if(!C.pfp||typeof C.pfp!=='object') C.pfp={};Object.keys(ST).forEach(function(k){if(ST[k].t) C.pfp[pfpKey(k)]=[Math.round(POS[k][0]),Math.round(POS[k][1])]});save()}
function wrLockPaint(){var b=document.getElementById('wrLock'),on=!!store.prefs.wrlock,key=on+'|'+store.prefs.lang;if(WR.lk===key) return;WR.lk=key;
 if(b){b.setAttribute('aria-pressed',String(on));b.innerHTML=icoSvg(on?'lock':'unlock','padlock');b.title=tr2(on?'Layout locked':'Layout unlocked');b.setAttribute('aria-label',b.title)}
 if(WR.svg) WR.svg.classList.toggle('lk',on);var h=document.querySelector('#wrCard .v2-h2s');if(h) v2T(h,tr2(on?'Tap a port':'Tap a port or drag a part'))}

// ======================================================================
// Live picture: every frame, each port follows what the hub really gets
// (rt.o with reverse applied): axles turn, a servo swings, LEDs glow, the
// cable shows light running hub -> part (part -> hub in reverse).
// ======================================================================
function hubGets(i){return Math.max(-100,Math.min(100,liveO(i)*(C.ch[i]&&C.ch[i].inv?-1:1)))}
function animPort(k,x,dt){var t=x.t,d=IMG[t],R=WR.root;
 var tgt=hubGets(x.i);x.v+=(tgt-x.v)*Math.min(1,dt*(t==='lt'?14:10));if(Math.abs(x.v)<.3&&!tgt) x.v=0;
 var f=Math.abs(x.v)/100,idle=!x.v&&!x.w&&(!isSvT(t)||Math.abs(x.ang)<.05);if(idle&&x.idle) return f;x.idle=idle;
 var trav=0;
 if(isSvT(t)){var step=Math.max(-300*dt,Math.min(300*dt,x.v*.9-x.ang));x.ang+=step;trav=step}
 else if(t!=='lt'){var wt=RPM[t]*6*x.v/100*VSPD;x.w+=(wt-x.w)*Math.min(1,dt/TAU[t]);if(Math.abs(x.w)<12&&!wt) x.w=0;var st=x.w*(WR.fdt||dt);
  // never turn more than 30 degrees between two pictures: the cross looks the same every 90 degrees, so bigger jumps
  // (a slow phone drawing three hubs) make every speed look alike; the frame's real time is used, not the capped one
  st=Math.max(-30,Math.min(30,st));trav=st;x.ang=(x.ang+st)%360}
 // axle discs: up to LAY fading copies spread over the turn of this frame (motion blur)
 discsOf(d).forEach(function(e,q){var kk=k+(q?'_'+q:''),n=Math.max(1,Math.min(LAY,Math.ceil(Math.abs(trav)/6)));
  for(var j=0;j<LAY;j++){var el=R.getElementById('ly'+kk+'_'+j);if(!el) continue;
   if(j<n){var m=discMatrix(e,x.ang-(n>1?trav*(n-1-j)/(n-1):0));R.getElementById('cro'+kk+'_'+j).setAttribute('transform',m);R.getElementById('icp'+kk+'_'+j).setAttribute('transform',m);el.setAttribute('opacity',(1/(j+1)).toFixed(3))}
   else el.setAttribute('opacity',0)}
  var gl=R.getElementById('gl'+kk);if(gl){gl.setAttribute('stroke',f>.01?col(f):'none');gl.setAttribute('opacity',f>.01?(.35+f*.5):0)}});
 if(d.lamps) d.lamps.forEach(function(q,j){var lg=R.getElementById('lg'+k+'_'+j);if(lg){lg.setAttribute('opacity',f);lg.setAttribute('r',40+f*60)}});
 var cf=R.getElementById('cf'+k);
 if(cf){cf.setAttribute('opacity',f>.01?(.55+f*.45):0);cf.setAttribute('stroke',col(f));x.flow=((x.flow||0)+(x.v>0?-1:1)*dt*(60+f*260))%42;cf.setAttribute('stroke-dashoffset',x.flow);
  var cg=R.getElementById('cg'+k);if(cg){cg.setAttribute('opacity',f>.01?(.5+f*.5):0);cg.setAttribute('stroke-dashoffset',x.flow)}}
 return f}
function wrFrame(ts){WR.raf=0;
 if(V2.v!=='h-wire'||document.hidden||!WR.on||WR.vis===false){WR.last=0;return}
 // every changed attribute repaints the whole picture, so it is drawn at most ~30 times a second
 if(WR.last&&ts-WR.last<30){WR.raf=requestAnimationFrame(wrFrame);return}
 var dt=Math.min(.05,(ts-(WR.last||ts))/1000),any=false;WR.fdt=Math.min(.25,(ts-(WR.last||ts))/1000);WR.last=ts;
 Object.keys(ST).forEach(function(k){if(ST[k].t&&animPort(k,ST[k],dt)>.01) any=true});
 // hub status LED: n quick blinks then a pause (hubLed sets the pattern), while the link is up
 var hl=WR.root.querySelector('.hubled'),lu=hubLinkUp();
 if(hl){var dv=lu?'':'none';if(hl.style.display!==dv) hl.style.display=dv}
 if(lu&&!WR.ledOn) WR.ledT0=ts;WR.ledOn=lu;   // the pattern starts with a blink the moment the hub turns active
 if(hl&&lu&&WR.ledK){var K=WR.ledK,u=(((ts-(WR.ledT0||0))/1000)%K.dur)/K.dur,v=0;
  for(var j=1;j<K.kt.length;j++){if(u<=K.kt[j]){var a=K.kt[j-1],b2=K.kt[j];v=K.vs[j-1]+(K.vs[j]-K.vs[j-1])*(b2>a?(u-a)/(b2-a):1);break}}
  var lb=hl.querySelectorAll('.lb');for(var j2=0;j2<lb.length;j2++){var o=(+lb[j2].getAttribute('data-hi')*v).toFixed(2);if(lb[j2]._o!==o){lb[j2]._o=o;lb[j2].style.opacity=o}}}
 
 wrPanelPaint();
 WR.raf=requestAnimationFrame(wrFrame)}

// ======================================================================
// Port panel (shared by every hub picture; WCUR is the picture that owns it)
// ======================================================================
var CYCLE=['','m','l','xl','bg','sv','lt','mk_m','mk_l','mk_xl','mk_sv'];
function own(){if(WCUR&&WCUR!==API) WCUR.WR.cur=null;WCUR=API}
function wrOpen(k){if(!ST[k]||ST[k].na) return;own();WR.cur=k;wrPanel()}
function wrPanel(){var box=document.getElementById('wrPanel');if(!box||WCUR!==API) return;var k=WR.cur;if(!k||!ST[k]){wrPanelHide();return}
 var x=ST[k],i=x.i;wrPanelShow();
 box.querySelector('.chip').textContent=tagOf(i);
 var nm=box.querySelector('.wr-pn');if(document.activeElement!==nm) nm.value=C.ch[i].name;nm._i=i;
 wrGrid(box,k);box.querySelector('.wr-holds').hidden=false;
 wrPanelMore(box,i,x.t,x.t?cableCm(k):0);wrPanelPaint()}
function wrPanelPaint(){var box=document.getElementById('wrPanel');if(!box||box.hidden||WCUR!==API||!WR.cur||!ST[WR.cur]) return;var x=ST[WR.cur];
 wrLiveBar(box,x.i);v2T(box.querySelector('.wr-pv'),isSvT(x.t)?Math.round(x.ang)+'°':Math.round(hubGets(x.i))+'%')}
// six cards, one per port of this hub: letter, picture, part and channel name
function wrGrid(box,cur){var g=box.querySelector('.wr-grid');if(!g) return;var o='';
 LT.split('').forEach(function(k){var x=ST[k];if(!x||x.na) return;var t=x.t||'';
  o+='<button type="button" data-p="'+k+'" data-t="'+t+'" class="'+(k===cur?'sel':'')+'" aria-pressed="'+(k===cur)+'"><em>'+k+'</em>'+(t?'<img src="img/pf/'+t+'.webp" alt="">':'<i class="wr-none">∅</i>')+'<b></b><small></small></button>';
  var k2=k+'2',x2=ST[k2];
  if(x2) o+='<button type="button" class="wr-stk'+(k2===cur?' sel':'')+'" data-p="'+k2+'" data-t="'+x2.t+'" aria-pressed="'+(k2===cur)+'"><em>'+k+'</em><img src="img/pf/'+x2.t+'.webp" alt=""><b></b><small></small></button>';
  else if(t&&baseOf(cur||'')===k) o+='<button type="button" class="wr-stk wr-add" data-p="'+k2+'" data-t=""><em>'+k+'</em><i class="wr-none">＋</i><b></b><small></small></button>'});
 g.innerHTML=o;
 [].forEach.call(g.children,function(b){var x=ST[b.getAttribute('data-p')];if(!x){b.querySelector('b').textContent=tr2('Stack a part');b.querySelector('small').textContent=tr2('same channel');return}var t=x.t||'';b.querySelector('b').textContent=tr2(t?PARTS[t]:'Nothing');b.querySelector('small').textContent=(C.ch[x.i]&&C.ch[x.i].name)||'—'})}
// a tap on a card gives that port the next part and opens it
function wrCyc(k){if(isStk(k)&&!ST[k]){var b=baseOf(k);if(!ST[b]||ST[b].na||!ST[b].t) return;own();WR.cur=k;wrSetPart('m');return}
 if(!ST[k]||ST[k].na) return;own();WR.cur=k;wrSetPart(CYCLE[(CYCLE.indexOf(ST[k].t||'')+1)%CYCLE.length])}
// new part on the open port; its trim starts again at 0 (trim belongs to the part that was there)
function wrSetPart(t){var k=WR.cur;t=t||'';
 if(isStk(k)){var b=baseOf(k);if(!ST[b]||!ST[b].t) return;var i2=ST[b].i;if(!Array.isArray(C.pf2)) C.pf2=[];while(C.pf2.length<NMAX) C.pf2.push('');
  C.pf2[i2]=t;if(!t){if(C.pfp) delete C.pfp[NMAX+3+i2];WR.cur=b}save();wrRender();wrPanel();return}
 if(!k||!ST[k]||ST[k].na) return;var i=ST[k].i;
 // the first part taken off: the stacked one moves down onto the port
 if(!t&&part2At(i)){t=part2At(i);C.pf2[i]='';if(C.pfp){C.pfp[i]=C.pfp[NMAX+3+i];delete C.pfp[NMAX+3+i];if(!C.pfp[i]) delete C.pfp[i]}}
 if(!Array.isArray(C.pf)) C.pf=[];while(C.pf.length<NMAX) C.pf.push('');
 if(partAt(i)!==t&&C.ch[i]) C.ch[i].trim=0;
 C.pf[i]=t;
 // the part decides how the channel runs: LED lights only go forward, a motor runs both ways
 if(C.ch[i]){var nk=t==='lt'?'light':(t&&C.ch[i].kind==='light'?'slider':C.ch[i].kind);if(nk!==C.ch[i].kind){C.ch[i].kind=nk;if(nk!=='light') setT(i,0,false);try{syncChannel(i)}catch(_){}}}
 save();wrRender();wrPanel()}
function wrInit(){if(WR.root) return true;var host=WR.hostEl||document.getElementById(WR.host);if(!host||!host.attachShadow) return false;
 WR.root=host.attachShadow({mode:'open'});
 WR.root.innerHTML='<style>:host{display:block}svg{display:block;width:100%;height:auto;border-radius:16px}.slot,.pt,.sock{cursor:pointer}.hubg{cursor:grab}.pt,.sock,.hubg{touch-action:none}.lk .pt,.lk .sock,.lk .hubg{touch-action:auto;cursor:pointer}.mk4 [data-p=E],.mk4 [data-p=F]{opacity:.12;filter:grayscale(1);pointer-events:none}</style><svg viewBox="0 0 1360 1560" role="img" aria-label="Hub wiring"></svg>';
 WR.svg=WR.root.querySelector('svg');
 // a picture scrolled off screen stops animating until it comes back
 if(window.IntersectionObserver){try{new IntersectionObserver(function(es){var v=es[es.length-1].isIntersecting;WR.vis=v;if(v&&WR.on&&!WR.raf){WR.last=0;WR.raf=requestAnimationFrame(wrFrame)}},{rootMargin:'40px'}).observe(host)}catch(_){}}
 return true}
// everything the picture is drawn from; when it changes the picture is drawn again
function wrKey(){var nm=[];for(var p=0;p<PER;p++) nm.push((C.ch[WR.slot*PER+p]||{}).name);
 return [WR.slot,(C.hubs||[]).join(','),(C.hubT||[]).join(','),(C.pf||[]).join(','),(C.pf2||[]).join(','),JSON.stringify(C.pfp||{}),store.prefs.lang,store.active,(C.pcl||[]).join(','),nm.join(',')].join('|')}
function wrTick(){if(!wrInit()) return;WR.on=true;wrLockPaint();var key=wrKey();if(WR.key!==key){WR.key=key;wrRender();wrPanel()}
 if(!WR.raf) WR.raf=requestAnimationFrame(wrFrame)}
// Tidy: every part glides back to its own side of the hub, the hub to the middle
function wrTidy(done){var from={},to={},hc0=(C.pfp&&C.pfp[NMAX+WR.slot])||HUB0,t0=0,dur=420;
 Object.keys(ST).forEach(function(k){if(ST[k].t){from[k]=POS[k].slice();to[k]=pos0(k)}});
 function step(ts){if(!t0) t0=ts;var e=Math.min(1,(ts-t0)/dur),q=1-Math.pow(1-e,3);
  Object.keys(from).forEach(function(k){POS[k]=[from[k][0]+(to[k][0]-from[k][0])*q,from[k][1]+(to[k][1]-from[k][1])*q]});
  HUBOV=[hc0[0]+(HUB0[0]-hc0[0])*q,hc0[1]+(HUB0[1]-hc0[1])*q];render();
  if(e<1){requestAnimationFrame(step);return}
  HUBOV=null;if(C.pfp){for(var p=0;p<PER;p++){delete C.pfp[WR.slot*PER+p];delete C.pfp[NMAX+3+WR.slot*PER+p]}delete C.pfp[NMAX+WR.slot]}save();WR.key='';wrRender();wake();if(done) done()}
 requestAnimationFrame(step)}
API.tick=wrTick;API.panel=wrPanel;API.setPart=wrSetPart;API.cyc=wrCyc;API.tidy=wrTidy;API.open=wrOpen;
API.port=function(){return WR.cur&&ST[WR.cur]?ST[WR.cur].i:-1};
API.cable=function(){return WR.cur&&ST[WR.cur]&&ST[WR.cur].t?cableCm(WR.cur):0};
API.redraw=function(){WR.key=''};
API.step=function(d){var q=Math.max(0,LT.indexOf(WR.cur));wrOpen(LT.charAt((q+d+PER)%PER))};
API.close=function(){WR.cur=null};
return API;
  }
  var WIRE0=mkWire(WR);
  function wrAllOn(){return !!store.prefs.wrall&&activeSlots().length>1}
  function wrVis(){return wrAllOn()?WALLI:[WIRE0]}
  // tabs: one per hub, plus "All hubs" (idea 12) that shows every hub's picture at once
  function wrTabs(){var box=document.getElementById('wrTabs');if(!box) return;var sl=activeSlots(),all=wrAllOn();if(sl.indexOf(WR.slot)<0) WR.slot=sl[0]||0;
   var key=sl.join(',')+'|'+C.hubs.join(',')+'|'+C.hubT.join(',')+'|'+WR.slot+'|'+all+'|'+store.prefs.lang;if(box._k===key) return;box._k=key;box.hidden=sl.length<2;box.innerHTML='';
   sl.forEach(function(s){var b=document.createElement('button');b.type='button';b.className='btn'+(!all&&s===WR.slot?' sel':'');b.textContent='Hub '+(s+1)+' · M'+(C.hubs[s]+1)+typeTag(s);
    b.addEventListener('click',function(){store.prefs.wrall=false;save();WR.slot=s;WR.cur=null;WCUR=null;wrPanelHide();WR.key='';wrTabs();wrCtl()});box.appendChild(b)});
   if(sl.length>1){var ab=document.createElement('button');ab.type='button';ab.className='btn wr-allb'+(all?' sel':'');ab.textContent=tr2('All hubs');
    ab.addEventListener('click',function(){store.prefs.wrall=true;save();WR.cur=null;WCUR=null;wrPanelHide();WALLK='';wrTabs();wrCtl()});box.appendChild(ab)}}
  // live output bar under the panel title: what the hub gets on this port (reverse applied), filling from the left going forward and from the right in reverse
  function wrLiveBar(box,i){var lb=box.querySelector('.wr-lb');if(!lb) return;if(!lb.children.length) for(var n=0;n<20;n++) lb.appendChild(document.createElement('i'));
   var v=Math.round(liveO(i)*(C.ch[i]&&C.ch[i].inv?-1:1)),k=String(Math.round(v/5));if(lb._k===k) return;lb._k=k;var ln=Math.round(Math.abs(v)/5);
   [].forEach.call(lb.children,function(c,j){var ix=v<0?19-j:j,on=ix<ln;c.style.background=on?wcol((ix+1)/20):''})}
  function wrPanelHide(){var b=document.getElementById('wrPanel');if(b) b.hidden=true;document.documentElement.classList.remove('wr-fl')}
  function wrPanelShow(){var b=document.getElementById('wrPanel');if(b) b.hidden=false;document.documentElement.classList.add('wr-fl')}
  function wrCtl(){var host=document.getElementById('wrHost'),box=document.getElementById('wrAll');if(!host) return;var all=wrAllOn()&&!!box;
   host.hidden=all;if(box) box.hidden=!all;
   if(!all){WALLI.forEach(function(w){w.WR.on=false});if(WCUR&&WCUR!==WIRE0){WCUR=null;wrPanelHide()}WIRE0.tick();return}
   if(WCUR===WIRE0){WCUR=null;WR.cur=null;wrPanelHide()}
   WR.on=false;var sl=activeSlots(),key=sl.join(',')+'|'+C.hubs.join(',')+'|'+C.hubT.join(',')+'|'+store.active;
   if(WALLK!==key){WALLK=key;WALLI.forEach(function(w){w.WR.on=false});WALLI=[];box.innerHTML='';if(WCUR&&WCUR!==WIRE0){WCUR=null;wrPanelHide()}
    sl.forEach(function(s){var d=document.createElement('div');d.className='wr-sub';var h=document.createElement('div');h.className='wr-subh';h.textContent='Hub '+(s+1)+' · M'+(C.hubs[s]+1)+typeTag(s,1);var hs=document.createElement('div');d.appendChild(h);d.appendChild(hs);box.appendChild(d);
     WALLI.push(mkWire({slot:s,root:null,svg:null,cur:null,raf:0,last:0,key:'',hostEl:hs,on:true}))})}
   WALLI.forEach(function(w){w.tick()})}
  var WIRE={tick:function(){wrShared();wrTabs();wrCtl();wrBudget()}};
  function wesc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var WR_ADDS={m:['ax','s','f'],l:['ax','s','f'],xl:['ax','lv','f'],bg:['ax','s','f'],sv:['st','s','f'],lt:['t','s'],mk_m:['ax','s','f'],mk_l:['ax','s','f'],mk_xl:['ax','lv','f'],mk_sv:['st','s','f']};
  // port panel extras (idea 9 and 11): test slider, reverse switch, cable length, add a widget for this port
  function wrPanelMore(box,i,t,cm){var mo=box.querySelector('.wr-more'),tb0=box.querySelector('.wr-tst');if(tb0) tb0.hidden=false;if(!mo) return;mo.hidden=!t;if(!t) return;
   var sw=mo.querySelector('.wr-sw'),inv=!!C.ch[i].inv;sw.classList.toggle('on',inv);sw.setAttribute('aria-checked',String(inv));
   var mx=(Array.isArray(C.pcl)&&C.pcl[i]===50)?50:20,lng=cm>mx;
   [].forEach.call(mo.querySelectorAll('.wr-cbs button'),function(b){var on=+b.getAttribute('data-l')===mx;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
   var cl=mo.querySelector('.wr-cl');v2T(cl,Math.round(cm)+' cm');cl.classList.toggle('bad',lng);mo.querySelector('.wr-cw').hidden=!lng;
   v2T(box.querySelector('.wr-mxv'),C.ch[i].max+'%');
   var tr=box.querySelector('.wr-trow');tr.hidden=!t||t==='lt';
   v2T(box.querySelector('.wr-tmv'),((C.ch[i].trim||0)>0?'+':'')+(C.ch[i].trim||0));
   tr.querySelector('span').firstChild.nodeValue=tr2(isSvT(t)?'Centre trim':'Trim (runs straight)')+' ';
   var ad=WR_ADDS[t]||[];[].forEach.call(mo.querySelectorAll('.wr-adds button'),function(b){b.hidden=ad.indexOf(b.getAttribute('data-w'))<0});
   var ts=box.querySelector('.wr-test');if(ts&&!ts._on) ts.value=0}
  function wrGuard(){if(!S.connected){toast(RH()?'Connect the hub first.':'Turn on Practice mode or connect the hub first.');return false}if(S.estop){toast('Release E-Stop first.');return false}return true}
  function wrAddW(k,i){if(C.board.length>=16){toast('The board is full (16 controls).');return}
   var it={k:k,c:i,w:1};if(k==='s') it.hold=false;if(k==='t'){it.y='led';it.p=100}
   C.board.push(it);
   if(dashOn()){var g=dashFind(it,1);if(!g){C.board.pop();toast('No space. Make room or remove a widget first.');return}it[DG.k]=g}
   save();syncBoard();toast(C.layout==='board'?'Added to the board.':'Added. Switch the layout to Board to see it.');feedback('ok')}
  // channels i and j trade places everywhere: names and settings, widgets, sticks, sequences, timelines, recordings,
  // gamepad buttons, part pictures and their spots. Used when the wiring check finds two plugs swapped.
  function swapCh(i,j){if(i===j) return;var f=function(v){return v===i?j:v===j?i:v};
   setT(i,0,false,true);setT(j,0,false,true);
   var t=C.ch[i];C.ch[i]=C.ch[j];C.ch[j]=t;
   C.ch.forEach(function(o){if(typeof o.ls==='number') o.ls=f(o.ls)});
   ['s1','s2'].forEach(function(q){if(C[q]){if(C[q].a>=0) C[q].a=f(C[q].a);if(C[q].b>=0) C[q].b=f(C[q].b)}});
   if(C.ss){C.ss.st=f(C.ss.st);C.ss.th=f(C.ss.th)}
   if(C.cal){if(C.cal.sel) C.cal.sel=C.cal.sel.map(f);if(C.cal.a>=0) C.cal.a=f(C.cal.a);if(C.cal.b>=0) C.cal.b=f(C.cal.b)}
   if(C.pad){if(C.pad.trig>=0) C.pad.trig=f(C.pad.trig);Object.keys(C.pad.map||{}).forEach(function(b){var m=/^([frlt])(\d{1,2})$/.exec(C.pad.map[b]);if(m) C.pad.map[b]=m[1]+f(+m[2])})}
   (C.seq||[]).forEach(function(q){(q.steps||[]).forEach(function(st){if(st.ch>=0) st.ch=f(st.ch)});if(q.tk){q.tk.b.forEach(function(st){st.c=f(st.c)});q.tk.l=q.tk.l.map(f)}});
   (C.tl||[]).forEach(function(q){(q.lanes||[]).forEach(function(l){l.c=f(l.c)})});
   (C.rec||[]).forEach(function(r){(r.pts||[]).forEach(function(p){var a=p[i+1];p[i+1]=p[j+1];p[j+1]=a})});
   var TWO={j:1,d:1,w:1,xy:1,xf:1,dp:1,lx:1};
   (C.board||[]).forEach(function(o){if(typeof o.c==='number') o.c=f(o.c);if(typeof o.pc==='number') o.pc=f(o.pc);
    if(TWO[o.k]&&typeof o.d==='number'&&o.d>=0) o.d=f(o.d);if(o.k==='d'){if(o.e>=0) o.e=f(o.e);if(o.f>=0) o.f=f(o.f)}
    if(Array.isArray(o.t)) o.t.forEach(function(q){q.c=f(q.c)});if(Array.isArray(o.cs)) o.cs=o.cs.map(f)});
   if(Array.isArray(C.pf)){var p=C.pf[i];C.pf[i]=C.pf[j];C.pf[j]=p}
   if(Array.isArray(C.pf2)){var p2=C.pf2[i];C.pf2[i]=C.pf2[j];C.pf2[j]=p2}
   if(Array.isArray(C.pcl)){var l=C.pcl[i];C.pcl[i]=C.pcl[j];C.pcl[j]=l}
   if(C.pfp){[0,NMAX+3].forEach(function(o){var a=C.pfp[o+i],b=C.pfp[o+j];delete C.pfp[o+i];delete C.pfp[o+j];if(a) C.pfp[o+j]=a;if(b) C.pfp[o+i]=b})}
   save();syncAll();wrVis().forEach(function(w){w.redraw()})}
  // idea 3: guided wiring check: each port runs for a moment and the app asks if the right part moved
  var WCK=null;
  function wrChkPorts(all){var out=[];((all||wrAllOn())?activeSlots():[WR.slot]).forEach(function(sl){for(var p=0;p<PER;p++){var i=sl*PER+p;if(isActive(i)&&C.pf&&C.pf[i]) out.push(i)}});return out}
  function wrChkStart(all,chain){var q=wrChkPorts(all);if(!q.length){toast('Pick what is plugged into each port first.');return false}if(!wrGuard()) return false;
   WCK={q:q,n:0,ok:0,sw:0,bad:0,st:'run',tm:0,chain:!!chain};wrChkRun();return true}
  function wrChkStop(){if(!WCK) return;clearTimeout(WCK.tm);var i=WCK.q[WCK.n];if(i>=0) setT(i,0,false,true)}
  function wrChkRun(){var i=WCK.q[WCK.n];if(i===undefined){WCK.st='done';wrChkPaint();return}
   if(!wrGuard()){WCK.st='ask';wrChkPaint();return}
   WCK.st='run';wrChkPaint();var pw=tsPwr()||60;noteInput();setT(i,pw,false);
   if(isSvT(C.pf[i])) WCK.tm=setTimeout(function(){setT(i,-pw,false);WCK.tm=setTimeout(function(){setT(i,0,false);WCK.st='ask';wrChkPaint()},600)},600);
   else WCK.tm=setTimeout(function(){setT(i,0,false);WCK.st='ask';wrChkPaint()},1000)}
  function wrChkName(i){return tagOf(i)+' · '+tr2(({m:'Motor M',l:'Motor L',xl:'Motor XL',bg:'Buggy motor',sv:'Servo',lt:'LED lights',mk_m:'MK Motor M',mk_l:'MK Motor L',mk_xl:'MK Motor XL',mk_sv:'MK Servo'})[C.pf[i]]||'')+' · '+C.ch[i].name}
  function wrChkPaint(){var box=document.getElementById('wrChkBox');if(!box) return;if(!WCK){box.hidden=true;return}box.hidden=false;var i=WCK.q[WCK.n],h='';
   var prog='<div class="wr-ckp">'+WCK.q.map(function(q,n){return '<i class="'+(n<WCK.n?'ok':n===WCK.n&&WCK.st!=='done'?'on':'')+'">'+tagOf(q)+'</i>'}).join('')+'</div>';
   if(WCK.st==='done'&&!WCK.saved){WCK.saved=1;C.wckAt=Date.now();save();if(window.mk6DwPaint) window.mk6DwPaint()}
   if(WCK.st==='done'&&window.mk6TsPaint) setTimeout(window.mk6TsPaint,0);
   if(WCK.st==='done'){h=prog+'<b>'+tr2('Wiring check done')+'</b><p>'+WCK.ok+' '+tr2('right')+' · '+WCK.sw+' '+tr2('swapped')+' · '+WCK.bad+' '+tr2('to check')+'</p><div class="wr-ckb">'+(WCK.chain?'<button class="btn go" data-a="cal" id="wckNext">'+tr2('Next: calibration')+'</button>':'')+'<button class="btn" data-a="x">'+tr2('Close')+'</button></div>'}
   else if(WCK.st==='run'){h=prog+'<b>'+wesc(wrChkName(i))+'</b><p>'+tr2('Running for a moment… watch which part moves.')+'</p><div class="wr-ckb"><button class="btn" data-a="x">'+tr2('Stop check')+'</button></div>'}
   else if(WCK.st==='which'){var oth=WCK.q.filter(function(q){return q!==i&&Math.floor(q/PER)===Math.floor(i/PER)});
    h=prog+'<b>'+tr2('Which part moved?')+'</b><p>'+tr2('The app swaps the two ports: names, settings and widgets follow the motors.')+'</p><div class="wr-ckb wr-ckw">'+oth.map(function(q){return '<button class="btn" data-w="'+q+'">'+wesc(wrChkName(q))+'</button>'}).join('')+'<button class="btn" data-a="none">'+tr2('Nothing moved')+'</button></div>'}
   else h=prog+'<b>'+wesc(wrChkName(i))+'</b><p>'+tr2('Did this part move?')+'</p><div class="wr-ckb"><button class="btn go" data-a="y">'+tr2('Yes')+'</button><button class="btn" data-a="n">'+tr2('No')+'</button><button class="btn" data-a="r">'+tr2('Again')+'</button></div>';
   box.innerHTML=h;
   [].forEach.call(box.querySelectorAll('button'),function(b){b.addEventListener('click',function(){var a=b.getAttribute('data-a'),w=b.getAttribute('data-w');
    if(a==='x'){wrChkStop();WCK=null;wrChkPaint();if(window.mk6TsPaint) window.mk6TsPaint();return}
    if(a==='cal'){window.mk6WckRes={ok:WCK.ok,sw:WCK.sw,bad:WCK.bad};WCK=null;wrChkPaint();if(window.mk6TsCal) window.mk6TsCal();return}
    if(a==='y'){WCK.ok++;WCK.n++;wrChkRun();return}
    if(a==='r'){wrChkRun();return}
    if(a==='n'){WCK.st='which';wrChkPaint();return}
    if(a==='none'){WCK.bad++;WCK.n++;toast(tr2('Check the plug and cable on port')+' '+tagOf(i)+'.',4000);wrChkRun();return}
    if(w!==null){var j=+w;swapCh(i,j);WCK.sw++;WCK.ok++;toast(tr2('Ports swapped')+': '+tagOf(i)+' ⇄ '+tagOf(j),4000);
     // the other port now holds a different part: check it (again)
     var pos=WCK.q.indexOf(j);if(pos>=0&&pos<WCK.n){WCK.q.splice(pos,1);WCK.n--;WCK.q.push(j)}WCK.n++;wrChkRun()}})})}
  // idea 2: power budget. Estimated current per port from the part and its live output; hub total against a ~4 A budget;
  // runtime from the hub battery level and the average draw (assumes a 1500 mAh battery). Hubs do not report current.
  var WAMP={m:.55,l:.85,xl:1.6,bg:1.8,sv:.6,lt:.05,mk_m:.55,mk_l:.85,mk_xl:1.6,mk_sv:.6},WBUD=4,WBT={t:0,avg:0};
  function wrBudget(){var box=document.getElementById('wrBud');if(!box) return;var now=performance.now();if(now-WBT.t<250) return;var dt=WBT.t?Math.min(2,(now-WBT.t)/1000):0;WBT.t=now;
   var sl=wrAllOn()?activeSlots():[WR.slot],h='',tot=0,mx=0;
   sl.forEach(function(s){var a=0,rows='';for(var p=0;p<PER;p++){var i=s*PER+p;if(!isActive(i)) continue;var t=C.pf&&C.pf[i],f=Math.min(1,Math.abs(liveO(i))/100),q=t?(WAMP[t]||0)*(t==='lt'?f:f*(.35+.65*f)):0,t2=t&&C.pf2&&C.pf2[i];if(t2) q+=(WAMP[t2]||0)*(t2==='lt'?f:f*(.35+.65*f));a+=q;
     rows+='<div class="wr-bp'+(t?'':' no')+'"><span>'+LT.charAt(p)+'</span><i><b style="width:'+Math.round(Math.min(1,q/1.6)*100)+'%;background:'+wcol(q/1.6)+'"></b></i><em>'+(t?q.toFixed(2)+' A':'—')+'</em></div>'}
    tot+=a;var L=a/WBUD;mx=Math.max(mx,L);var seg='';for(var n=0;n<20;n++){var g=(n+.5)/20;seg+='<i style="background:'+(g<=L?wcol(g):'')+'"></i>'}
    h+='<div class="wr-bh"><div class="wr-bt"><b>'+(sl.length>1||activeSlots().length>1?'Hub '+(s+1)+' · ':'')+a.toFixed(1)+' A</b><span>'+Math.round(L*100)+'% '+tr2('of the hub budget')+'</span></div><div class="wr-bseg">'+seg+'</div><div class="wr-bps">'+rows+'</div></div>'});
   WBT.avg=dt?WBT.avg+(tot-WBT.avg)*Math.min(1,dt/20):tot;
   var hb=document.getElementById('hbat'),bm=hb&&!hb.hidden?(hb.textContent.match(/(\d+)%/)||[]):[],rt0='—';
   if(bm[1]&&WBT.avg>.03){var mins=1.5*(+bm[1]/100)/(WBT.avg+.05)*60;rt0=mins>240?'> 4 h':'≈ '+Math.round(mins)+' min'}
   h+='<div class="wr-brt"><span>'+tr2('Play time left')+'</span><b>'+(rt0==='> 4 h'?tr2('over 4 hours'):rt0)+'</b></div>';
   if(mx>.95) h+='<div class="wr-bw r">'+tr2('Over the hub budget: the hub may cut out on a climb. Move a heavy motor to another hub.')+'</div>';
   else if(mx>.7) h+='<div class="wr-bw y">'+tr2('High load: the hub may limit power or get warm.')+'</div>';
   if(box._h!==h){box._h=h;box.innerHTML=h}}
  function wcol(f){return f<=.55?'#1D9E75':f<=.8?'#EF9F27':'#E24B4A'}
  // ---- port panel controls, bound once; every control works on the open port of the picture that owns the panel ----
  var WSH=false;
  function openPort(){return WCUR?WCUR.port():-1}
  function redrawAll(){wrVis().forEach(function(w){w.redraw();w.tick()})}
  function wrShared(){if(WSH) return;var pn=document.getElementById('wrPanel');if(!pn) return;WSH=true;
   function on(sel,ev,fn){[].forEach.call(pn.querySelectorAll(sel),function(el){el.addEventListener(ev,function(e){fn(el,e)})})}
   var lb=document.getElementById('wrLock');
   if(lb) lb.addEventListener('click',function(){store.prefs.wrlock=!store.prefs.wrlock;save();toast(store.prefs.wrlock?'Layout locked.':'Layout unlocked: drag the hub and parts.')});
   // header: ‹ › other port, ▾ smaller panel, ✕ close, name field
   on('.wr-nav','click',function(b){if(WCUR) WCUR.step(+b.getAttribute('data-d'))});
   on('.wr-min','click',function(b){var m=!pn.classList.contains('min');pn.classList.toggle('min',m);b.setAttribute('aria-pressed',String(m));b.setAttribute('aria-label',tr2(m?'Show all of the panel':'Make the panel smaller'))});
   on('.wr-x','click',function(){if(WCUR) WCUR.close();wrPanelHide()});
   var nm=pn.querySelector('.wr-pn');
   if(nm){var keep=function(){var i=nm._i;if(!(i>=0)||!C.ch[i]) return;var v=nm.value.replace(/\s+/g,' ').trim().slice(0,16);if(!v){nm.value=C.ch[i].name;return}if(v===C.ch[i].name) return;C.ch[i].name=v;save();syncAll();redrawAll();feedback('ok')};
    nm.addEventListener('change',keep);nm.addEventListener('blur',keep);nm.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();nm.blur()}})}
   // test the open port: Hold buttons run it at the test power while pressed; the slider runs it while held away from 0
   var held=-1;
   function runPort(i,v){noteInput();setT(i,v,false)}
   on('.wr-f,.wr-r','pointerdown',function(b,e){if(e.preventDefault) e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}
    if(!wrGuard()) return;var i=openPort();if(i<0) return;held=i;b.classList.add('down');runPort(i,(b.classList.contains('wr-f')?1:-1)*(C.testPwr||60));feedback('ok')});
   ['pointerup','pointercancel','lostpointercapture'].forEach(function(ev){on('.wr-f,.wr-r',ev,function(b){if(held<0) return;setT(held,0,false);held=-1;b.classList.remove('down')})});
   on('.wr-f,.wr-r','contextmenu',function(b,e){e.preventDefault()});
   var ts=pn.querySelector('.wr-test'),tsi=-1;
   if(ts){ts.addEventListener('pointerdown',function(){ts._on=true;if(!wrGuard()){ts._on=false;return}tsi=openPort();noteInput()});
    ts.addEventListener('input',function(){if(!ts._on||tsi<0||!S.connected||S.estop) return;runPort(tsi,+ts.value)});
    var let_go=function(){if(!ts._on) return;ts._on=false;ts.value=0;if(tsi>=0) setT(tsi,0,false);tsi=-1};
    ['pointerup','pointercancel','change','touchend','blur'].forEach(function(ev){ts.addEventListener(ev,let_go)})}
   // wiring grid: a tap gives that port the next part
   var gr=pn.querySelector('.wr-grid');if(gr) gr.addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(b&&WCUR) WCUR.cyc(b.getAttribute('data-p'))});
   // settings of the open port
   on('.wr-sw','click',function(){var i=openPort();if(i<0) return;C.ch[i].inv=!C.ch[i].inv;save();syncChannel(i);if(WCUR) WCUR.panel();toast(C.ch[i].inv?tr2('Direction reversed for')+' '+tagOf(i)+'.':tr2('Normal direction for')+' '+tagOf(i)+'.')});
   on('.wr-step button','click',function(b){var i=openPort();if(i<0) return;var c=C.ch[i],d=+b.getAttribute('data-d');
    if(b.parentNode.getAttribute('data-f')==='max') c.max=Math.max(10,Math.min(100,(c.max||100)+d)); else c.trim=Math.max(-20,Math.min(20,(c.trim||0)+d));
    save();syncChannel(i);v2T(pn.querySelector('.wr-mxv'),c.max+'%');v2T(pn.querySelector('.wr-tmv'),((c.trim||0)>0?'+':'')+(c.trim||0))});
   on('.wr-cbs button','click',function(b){var i=openPort();if(i<0) return;if(!Array.isArray(C.pcl)){C.pcl=[];for(var n=0;n<NMAX;n++) C.pcl.push(20)}C.pcl[i]=+b.getAttribute('data-l')===50?50:20;save();redrawAll();if(WCUR) WCUR.panel()});
   on('.wr-adds button','click',function(b){var i=openPort();if(i>=0) wrAddW(b.getAttribute('data-w'),i)});
   // card buttons: wiring check and tidy
   window.mk6WrChk={start:function(all,chain){var r=wrChkStart(all,chain);if(window.mk6TsPaint) window.mk6TsPaint();return r},busy:function(){return !!WCK},stop:function(){if(WCK){wrChkStop();WCK=null;wrChkPaint()}},ports:function(){return wrChkPorts(true)}};
   var ck=document.getElementById('wrChk');if(ck) ck.addEventListener('click',function(){if(WCK){wrChkStop();WCK=null;wrChkPaint();return}wrChkStart()});
   var td=document.getElementById('wrTidy');if(td) td.addEventListener('click',function(){var n=wrVis().length;wrVis().forEach(function(w,q){w.tidy(q===n-1?function(){toast('Tidied: each part back on its side of the hub.')}:null)})})}

  function v2Slots(){
    var box=$('#hubSlots');if(!box) return;box.innerHTML='';
    for(var s=1;s<3;s++){
      var sel=$('#hub'+s);if(!sel) continue;
      var on=C.hubs[s]>=0;
      if(!on&&s===2&&C.hubs[1]<0) continue;
      var c=document.createElement('section');c.className='card v2-slot';
      var nm=on?('Hub '+(s+1)+' · M'+(C.hubs[s]+1)+typeTag(s)):('Hub '+(s+1));
      c.innerHTML='<div class="v2-mrow"><span class="v2-grow"><b></b><small></small></span><button class="btn v2-icbtn" type="button"></button></div>';
      c.querySelector('b').textContent=nm;c.querySelector('small').textContent=on?'Channels '+tagOf(s*6)+'–'+tagOf(s*6+5):'None — add a second hub';
      if(s===2&&!on) c.querySelector('small').textContent='None — add a third hub';
      var bt=c.querySelector('button');bt.innerHTML=v2Ic(on?'minus':'plus')+'<span></span>';bt.querySelector('span').textContent=on?'Remove':'Add';
      (function(sel,on,s){bt.addEventListener('click',function(){
        if(on){sel.value='-1'}else{var used=C.hubs.filter(function(x){return x>=0});var free=[0,1,2].filter(function(m){return used.indexOf(m)<0})[0];if(free==null) return;sel.value=String(free)}
        v2Fire(sel);setTimeout(v2Slots,50);
      })})(sel,on,s);
      box.appendChild(c);
    }
  }

  // Alerts on Home: one main action each, using the app's own card and button
  function v2Alert(box,title,sub,act,fn,act2,fn2){
    var d=document.createElement('section');d.className='card';
    var h=document.createElement('h2');h.textContent=title;var p=document.createElement('p');p.className='note';p.style.marginTop='0';p.textContent=sub;
    d.appendChild(h);d.appendChild(p);
    if(act){var r=document.createElement('div');r.className='rec-row';var k=document.createElement('button');k.type='button';k.className='btn';k.textContent=act;k.addEventListener('click',fn);r.appendChild(k);
      if(act2){var k2=document.createElement('button');k2.type='button';k2.className='btn';k2.textContent=act2;k2.addEventListener('click',fn2);r.appendChild(k2)}d.appendChild(r)}
    box.appendChild(d);
  }
  var v2AlKey='';
  function v2Alerts(){
    var box=$('#hAlerts');if(!box) return;
    var lost=!$('#lostBanner').hidden, bat=$('#bat'), low=!!(bat&&!bat.hidden&&bat.classList.contains('low'));
    var pct=low?(bat.textContent.match(/\d+/)||[''])[0]:'';
    var bad=!S.connected&&RH()&&hubMsg&&hubMsg!=='Pairing…'?hubMsg:'';
    var key=[S.estop,lost,S.bt,low,pct,bad,store.prefs.lang,v2Inbox?v2Inbox.name:'',store.prefs.playLim&&v2PlayLeft()<=0,PLAY.extra].join('|');if(key===v2AlKey) return;v2AlKey=key;
    box.innerHTML='';
    if(store.prefs.playLim&&v2PlayLeft()<=0){v2Alert(box,'Play time is up','Come back tomorrow, or a parent can add 5 minutes',PLAY.extra?null:'+5 min (hold 2 s)',function(){});
      var pb5=box.lastChild&&box.lastChild.querySelector('button');if(pb5){var nb5=pb5.cloneNode(true);pb5.parentNode.replaceChild(nb5,pb5);v2PlayHold(nb5,v2PlayExtra)}}
    if(v2Inbox){var ib=v2Inbox;v2Alert(box,'Model received: '+ib.name,ib.n>1?ib.n+' models in this file':'Shared from another phone','Add to my models',function(){
        var before=store.profiles.length;importText(ib.text);v2Inbox=null;v2AlKey='';
        var added=store.profiles.length-before;
        if(added>0){switchProfile(store.profiles[store.profiles.length-1].id);toast(added===1?'Model added.':added+' models added.');v2Go('drive')}
        else{toast(store.profiles.length>=MAX_MODELS?'Model list is full.':'Nothing could be imported.',3500);v2Alerts()}
      },'Ignore',function(){v2Inbox=null;v2AlKey='';v2Alerts()})}
    if(S.estop) v2Alert(box,'E-Stop is on','Every channel is locked at 0','Release',function(){setEstop(false)});
    if(lost) v2Alert(box,'Connection lost','Outputs were stopped automatically','Reconnect',function(){$('#lostBanner').hidden=true;if(!S.connected) v2Conn();v2Paint()});
    if(S.bt===false) v2Alert(box,'Bluetooth is off','Turn it on to reach the hub','Open',function(){$('#btBtn').click()});
    else if(bad&&!lost) v2Alert(box,bad,'Check Bluetooth and the permission, then try again','Try again',v2Conn);
    if(low) v2Alert(box,'Phone battery low · '+pct+'%','Charge it before driving','OK',function(){bat.classList.remove('low');v2AlKey='';v2Alerts()});
  }

  // write a text only when the English source changes, so translated text is not rewritten every frame
  // Home hub card: one row per hub with its name, its own output LEDs and how often the phone sends to it
  function v2HubRows(){
    var box=$('#hubList');if(!box||!S.connected) return;
    var sl=[0,1,2].filter(function(q){return C.hubs[q]>=0}),key=sl.map(function(q){return C.hubs[q]}).join();
    if(box._k!==key){box._k=key;box.innerHTML='';sl.forEach(function(q){var r=document.createElement('div');r.className='v2-hrow';r.innerHTML='<em></em><b></b><span class="v2-leds"></span><strong></strong><small></small>';var L=r.querySelector('.v2-leds');for(var j=0;j<14;j++) L.appendChild(document.createElement('i'));r._q=q;box.appendChild(r)})}
    var d=LK.d||{},has=!!(NB&&NB.stats),rate=has&&LK.lvl?Math.round((LK.r||0)/(d.mode==='rotate'?Math.max(1,sl.length):1)):-1;
    [].forEach.call(box.children,function(r,ix){var q=r._q,m=C.hubs[q],mx=0;
      for(var i=q*PER;i<q*PER+PER;i++) if(activeIdx().indexOf(i)>=0) mx=Math.max(mx,Math.abs(rt.o[i]||0));mx=Math.round(mx);
      v2T(r.querySelector('em'),'M'+(m+1));v2T(r.querySelector('b'),(C.hubNames&&C.hubNames[m])||tr2('Hub')+' '+(q+1));v2T(r.querySelector('strong'),mx+'%');
      var al=!d.alive||d.alive[ix]!==0,sm=r.querySelector('small');v2T(sm,rate<0?'—':al?rate+'/s':tr2('off air'));if(sm.className!==(al?'':'off')) sm.className=al?'':'off';
      var L=r.querySelector('.v2-leds').children;for(var j=0;j<L.length;j++){var f=(j+.5)/L.length,lc=f*100<=mx?(f<=.55?'g':f<=.8?'o':'r'):'';if(L[j].className!==lc) L[j].className=lc}});
  }
  function v2T(el,t){if(el&&el._v2t!==t){el._v2t=t;el.textContent=t}}
  // top pill: one ring per hub on this model. Colour = state (green active, amber pairing, red off air, grey off), arc = that hub's output now
  var RING_TAG={6:'6.0',4:'4.0',40:'O/O',14:'H4',16:'H6'};
  function v2Rings(pl,st,real){
    var box=pl.querySelector('.prings');if(!box) return;
    var sl=real?[0,1,2].filter(function(q){return C.hubs[q]>=0}):[];
    var key=sl.map(function(q){return q+':'+(C.hubT?C.hubT[q]:6)}).join();
    if(box._k!==key){box._k=key;box.innerHTML=sl.map(function(q){
      return '<i class="pring" data-st="off"><svg viewBox="0 0 30 30"><circle class="rt" cx="15" cy="15" r="12.5"/><circle class="ra" cx="15" cy="15" r="12.5" pathLength="100" stroke-dasharray="0 100"/></svg><b>'+(RING_TAG[C.hubT?C.hubT[q]:6]||'6.0')+'</b></i>'}).join('')}
    pl.classList.toggle('rings',sl.length>0);
    // wiring status LED: blinks whenever the link is up (a real hub after pairing, or Practice / Simulation on), on every hub of the model
    var lit={};if(hubLinkUp()) [0,1,2].forEach(function(q){if(C.hubs[q]>=0) lit[q]=true});window.mk6HubOn=lit;
    var whL=document.getElementById('wrHost');if(whL&&whL.shadowRoot) whL.shadowRoot.querySelectorAll('.hubled').forEach(function(g){var v=lit[+g.getAttribute('data-slot')]?'':'none';if(g.style.display!==v) g.style.display=v});
    if(!sl.length) return;
    var d=LK.d||{},act=activeIdx();
    sl.forEach(function(q,ix){var r=box.children[ix];if(!r) return;var mx=0;
      for(var i=q*PER;i<q*PER+PER;i++) if(act.indexOf(i)>=0) mx=Math.max(mx,Math.abs(rt.o[i]||0));
      var al=!d.alive||d.alive[ix]!==0,rs=st==='off'?'off':st==='busy'?'busy':al?'on':'lost';
      if(r.getAttribute('data-st')!==rs) r.setAttribute('data-st',rs);
      var lv=rs==='on'&&mx>0?(mx<=55?'g':mx<=80?'o':'r'):'';if((r._lv||'')!==lv){r._lv=lv;r.setAttribute('data-lv',lv)}
      var da=(rs==='on'?Math.round(mx):0)+' 100',a=r.querySelector('.ra');if(a._da!==da){a._da=da;a.setAttribute('stroke-dasharray',da)}});
  }
  function v2Paint(){
    var busy=S.connected&&hubMsg==='Pairing…', real=RH();
    var txt=real?(busy?'Pairing…':S.connected?'Hub active':(hubMsg||'Not connected')):NB?(S.connected?'Practice on':'Practice off'):(S.connected?'Simulation on':'Simulation off');
    var st=!S.connected?'off':busy?'busy':'on';
    var nm=(C.hubNames&&C.hubNames[C.hubs[0]])||'', n=activeSlots().length;
    v2T($('#dName'),profLbl(activeProfile()));
    if(typeof dbRecPaint==='function') dbRecPaint();
    if(v2FR) v2T(v2FR.querySelector('small'),C.rec.length+(C.rec.length===1?' recording':' recordings'));
    if(v2FS) v2T(v2FS.querySelector('small'),C.seq.length+(C.seq.length===1?' sequence':' sequences'));
    var pl=$('#v2Pill');
    if(pl){
      var many=real&&activeSlots().length>1;
      var cn=0;if(st==='busy'){var dd=(typeof LK!=='undefined'&&LK.d)||{};if(dd.alive) cn=dd.alive.filter(function(x){return x===1||x===true}).length}
      var ptx=st==='busy'&&real?('Connecting'+(activeSlots().length>1?' · '+cn+'/'+activeSlots().length:'…')):real?(hubMsg||(S.connected?(many?'Active':'Hub active'):(many?'Connect':'Tap to connect'))):NB?(S.connected?'Practice on':'Practice off'):(S.connected?'Simulation on':'Simulation off');
      if(st==='on'&&pl._st&&pl._st!=='on'){pl.classList.remove('v2-pulse');void pl.offsetWidth;pl.classList.add('v2-pulse')}
      pl._st=st;
      pl.setAttribute('data-st',st);pl.setAttribute('data-bt',S.bt===false?'off':'on');
      v2T(pl.querySelector('.ptx'),ptx);v2Rings(pl,st,real);
      var sg=pl.querySelector('.psig');if(sg){var lv=st==='on'&&real&&LK.lvl?LK.lvl:'';if(sg.hidden===!!lv) sg.hidden=!lv;if(lv&&sg.getAttribute('data-l')!==lv){sg.setAttribute('data-l',lv);sg.setAttribute('aria-label',lv==='ok'?'Link steady':lv==='warn'?'Link: check':'Link problem')}}
      var hb=$('#hbat'),bm=hb&&!hb.hidden?(hb.textContent.match(/(\d+)%/)||[]):[];
      var pb=pl.querySelector('.pbat');pb.hidden=!bm[1];v2T(pb.querySelector('b'),bm[1]?bm[1]+'%':'');pb.classList.toggle('low',!!(hb&&hb.classList.contains('low')));
      // the controller's own battery next to the phone's (Gamepad › DS4 battery)
      var hp=$('#hpad'),pm=hp&&!hp.hidden?(hp.textContent.match(/(\d+)%/)||[]):[],pd=pl.querySelector('.pdbat');
      if(pd){pd.hidden=!pm[1];v2T(pd.querySelector('b'),pm[1]?pm[1]+'%'+(/\u26a1/.test(hp.textContent)?'\u26a1':''):'');pd.classList.toggle('low',!!(hp&&hp.classList.contains('low')))}
      pl.setAttribute('aria-label',(S.bt===false?'Bluetooth is off. ':'')+ptx+(bm[1]?', phone battery '+bm[1]+'%':'')+(pm[1]?', controller battery '+pm[1]+'%':''));
    }
    // settings values
    var lo=$('#limitOut');v2T($('#sLimV'),lo?lo.textContent:'');
    $('#sRelink').setAttribute('aria-checked',String(!!store.prefs.relink));$('#sFull').setAttribute('aria-checked',String(!!store.prefs.full));
    $('#sFb').setAttribute('aria-checked',String(!!store.prefs.haptic));var ssn=$('#sSnd');if(ssn) ssn.setAttribute('aria-checked',String(!!store.prefs.sound));

    // hub screen
    $('#hubEmpty').hidden=!!S.connected;$('#hubCard').hidden=!S.connected;
    v2T($('#hubSub'),'● '+txt+(n>1?' · '+n+' hubs':''));
    if(V2.v==='home'||V2.v==='h-hubs') v2HubRows();
    if(V2.v==='home'||V2.v==='h-wire'||V2.v==='h-bud') WIRE.tick();
    v2Alerts();
    v2Gfx(st);
    v2Diag(false);lkSample(false);if(V2.v==='safety') sfPaint(false);
    // drive mode, play time, meter, left-handed
    v2Mode();v2CrzPaint();v2SimKick();
    if(V2.v==='medit'){v2SsPaint();}
    v2MiPaint();
    var pl0=store.prefs.playLim||0;v2T($('#sPlayV'),pl0?pl0+' min':'Off');
    var dp=$('#dPlay');if(dp){var lf=v2PlayLeft();if(dp.hidden===!!pl0) dp.hidden=!pl0;if(pl0){v2T(dp.querySelector('b'),v2Clock(lf));v2Tog(dp,'low',lf<=120000)}}
    $('#sLframe').setAttribute('aria-checked',String(store.prefs.lframe!==false));
    var bbl=bbLoad();v2T($('#sBbV'),bbl.length?new Date(bbl[0].at).toTimeString().slice(0,5):'—');
  }

  // ---- Hub link diagnostics (numbers from the native Bluetooth side) ----
  var V2ERR={1:'data too large',2:'too many advertisers',3:'already started',4:'internal Bluetooth error',5:'not supported by this phone'};
  var v2DiagT=0,v2DiagRows=[];
  function v2Dur(ms){if(!(ms>=0)) return '—';var s=Math.round(ms/1000);if(s<60) return s+' s';var m=Math.floor(s/60);if(m<60) return m+' min '+(s%60)+' s';return Math.floor(m/60)+' h '+(m%60)+' min'}
  function v2DiagData(){
    var d={};try{d=NB&&NB.stats?JSON.parse(NB.stats()||'{}'):{}}catch(_){d={}}
    var M={off:'Off',connecting:'Connecting',single:'1 hub',parallel:'Several hubs at once',rotate:'Several hubs, taking turns'};
    var rows=[];
    rows.push(['Link',S.connected?(RH()?'Hub active':'Practice'):'Not connected',S.connected?'ok':'bad']);
    rows.push(['Bluetooth',S.bt===false?'Off':'On',S.bt===false?'bad':'ok']);
    if(NB&&NB.stats){
      rows.push(['Send mode',M[d.mode]||'—','']);
      rows.push(['Connected for',d.mode&&d.mode!=='off'?v2Dur(d.up):'—','']);
      rows.push(['Frames from the app',String(d.frames||0),'']);
      rows.push(['Sent by Bluetooth',String(d.ok||0),'']);
      var f=d.fail||0;rows.push(['Bluetooth errors',String(f),f?'bad':'ok']);
      if(f&&d.err) rows.push(['Last error',(V2ERR[d.err]||('code '+d.err)),'bad']);
      if(f&&d.errAgo>=0) rows.push(['Error time',v2Dur(d.errAgo)+' ago','']);
      rows.push(['Safety stops (app paused)',String(d.watchdog||0),d.watchdog?'warn':'']);
      rows.push(['Last frame',d.lastFrameAgo>=0?v2Dur(d.lastFrameAgo)+' ago':'—','']);
      if(d.tx!=null) rows.push(['Transmit power',d.tx+' dBm','']);
    }else rows.push(['Native data','Only in the Android app','']);
    rows.push(['Update rate',(1000/(window.mk6Rate?mk6Rate():50)).toFixed(0)+' per second','']);
    rows.push(['Hubs on this model',String(activeSlots().length),'']);
    return rows;
  }
  // ---- Live link centre: send rate for the last 60 s, one ring per hub, early warning ----
  // an H-hub tells which ports have a smart motor: those ports with no part set get Motor M
  function autoSmart(d){
    if(!Array.isArray(d.smart)) return;
    var sl=activeSlots(),found=[];
    sl.forEach(function(s,h){
      var row=d.smart[h];if(!isHall(s)||!Array.isArray(row)) return;
      row.forEach(function(v,p){
        var i=s*PER+p;if(v!==1||!isActive(i)||C.pf[i]) return;
        C.pf[i]='m';found.push('Hub '+(s+1)+' '+L[p])});
    });
    if(found.length){save();syncAll();toast('Smart motor found on '+found.join(', ')+'. Set to Motor M.',5000)}
  }
  var LK={h:[],hb:[],last:null,t:0,lvl:'',msg:''};
  function lkSample(force){
    var now=Date.now();if(!force&&now-LK.t<1000) return;
    var dt=LK.t?Math.max(.25,(now-LK.t)/1000):1;LK.t=now;
    var d=null;try{d=NB&&NB.stats?JSON.parse(NB.stats()||'{}'):null}catch(_){d=null}
    if(d&&S.connected) autoSmart(d);
    var on=!!(d&&S.connected&&d.mode&&d.mode!=='off'), p=LK.last, r=0, rb=0, fd=0;
    if(on&&p&&p.mode===d.mode){r=Math.max(0,((d.frames||0)-(p.frames||0))/dt);rb=Math.max(0,((d.ok||0)-(p.ok||0))/dt);fd=Math.max(0,(d.fail||0)-(p.fail||0))}
    LK.last=on?d:null;
    LK.h.push(r);LK.hb.push(rb);if(LK.h.length>60){LK.h.shift();LK.hb.shift()}
    var lvl='',msg='';
    if(on){
      var dead=(d.alive||[]).map(function(a,i){return a?-1:i}).filter(function(i){return i>=0});
      lvl='ok';msg='Link is steady.';
      if(d.mode==='connecting'){lvl='warn';msg='Connecting to the hubs…'}
      else if(fd){lvl='bad';msg='Bluetooth errors just now ('+fd+'). Hold the phone closer to the model.'}
      else if(dead.length){lvl='bad';msg='Hub M'+dead.map(function(i){return ((d.mods||[])[i]||0)+1}).join(', M')+' is not being sent to.'}
      else if(d.lastFrameAgo>1400){lvl='warn';msg='Send rate dropped: no new frame for '+v2Dur(d.lastFrameAgo)+'. Keep the app open and the screen on.'}
      else if(d.mode==='rotate'){lvl='warn';msg='Hubs take turns, so each hub gets news about every '+(d.lat||0)+' ms.'}
    }
    if(lvl==='bad'&&LK.lvl!=='bad'&&window.mk6PadEv) window.mk6PadEv('weak');
    LK.lvl=lvl;LK.msg=msg;LK.d=d;LK.r=r;
    var chip=$('#lkChip');if(chip){chip.hidden=!lvl;if(lvl){v2T(chip,lvl==='ok'?'Steady':lvl==='warn'?'Check':'Problem');if(chip.className!=='lk-chip '+lvl) chip.className='lk-chip '+lvl}}
    lkPaint();
  }
  function lkPaint(){
    var dg=$('#hubDiag');if(!dg||!dg.open) return;
    var d=LK.d||{}, has=!!(NB&&NB.stats), M={off:'Off',connecting:'Connecting',single:'1 hub',parallel:'At once',rotate:'Taking turns'};
    v2T($('#lkRate'),has?String(Math.round(LK.r||0)):'—');
    v2T($('#lkMode'),has?(M[d.mode]||'Off'):'Android app only');
    var mx=Math.max(10,Math.max.apply(null,LK.h.concat(LK.hb))*1.15);
    function path(a){var n=a.length;if(!n) return '';var o='';for(var i=0;i<n;i++){var x=(120*(60-n+i)/59).toFixed(1),y=(31-a[i]/mx*29).toFixed(1);o+=(i?'L':'M')+x+' '+y}return o}
    var sp=$('#lkSpark');if(sp){sp.querySelector('.lk-a').setAttribute('d',path(LK.h));sp.querySelector('.lk-b').setAttribute('d',path(LK.hb))}
    var hb=$('#lkHubs');if(hb){
      var mods=LK.lvl?(d.mods||[]):[], key=mods.join()+'|'+(d.alive||[]).join()+'|'+d.lat+'|'+LK.lvl;
      if(hb._k!==key){hb._k=key;hb.innerHTML='';
        mods.forEach(function(m,i){var al=d.alive?d.alive[i]:1, cl=!al?'bad':d.mode==='rotate'||d.mode==='connecting'?'warn':'ok';
          var w=document.createElement('div');w.className='lk-hub';
          w.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="bg" cx="18" cy="18" r="14"/><circle class="'+cl+'" cx="18" cy="18" r="14" stroke-dasharray="'+(al?'88 0':'10 6')+'" transform="rotate(-90 18 18)"/></svg><span><b></b><small></small></span>';
          w.querySelector('b').textContent='M'+(m+1);w.querySelector('small').textContent=al?('~'+(d.lat||0)+' ms'):'off air';
          w.setAttribute('aria-label','Hub M'+(m+1)+(al?', on air, about '+(d.lat||0)+' ms':', not on air'));hb.appendChild(w)});
      }
    }
    var ms=$('#lkMsg');if(ms){v2T(ms,LK.msg||(has?'Not connected.':'Live data is shown in the Android app.'));var c='lk-msg '+(LK.lvl||'');if(ms.className!==c) ms.className=c}
  }
  function v2Diag(force){
    var dg=$('#hubDiag');if(!dg||!dg.open||V2.v!=='h-diag') return;
    var now=Date.now();if(!force&&now-v2DiagT<1000) return;v2DiagT=now;
    var rows=v2DiagData(),dl=$('#diagList');
    if(v2DiagRows.length!==rows.length){dl.innerHTML='';v2DiagRows=rows.map(function(){var t=document.createElement('dt'),v=document.createElement('dd');dl.appendChild(t);dl.appendChild(v);return [t,v]})}
    rows.forEach(function(r,i){v2T(v2DiagRows[i][0],r[0]);v2T(v2DiagRows[i][1],r[1]);if(v2DiagRows[i][1].className!==r[2]) v2DiagRows[i][1].className=r[2]});
    v2T($('#dgAll summary'),'All '+rows.length+' readings');
    var d={};try{d=NB&&NB.stats?JSON.parse(NB.stats()||'{}'):{}}catch(_){d={}}
    var M={off:'Off',connecting:'Connecting',single:'1 hub',parallel:'At once',rotate:'Taking turns'};
    function tile(k,cls,b,e){var t=document.querySelector('#dgStat [data-k="'+k+'"]');if(!t) return;var c='dg-s '+cls;if(t.className!==c) t.className=c;v2T(t.querySelector('b'),b);v2T(t.querySelector('em'),e)}
    var on=!!S.connected,f=d.fail||0,has=!!(NB&&NB.stats);
    tile('a',on?'ok':'bad',on?(RH()?'On':'Practice'):'Off',on&&has&&d.mode&&d.mode!=='off'?v2Dur(d.up):S.bt===false?'Bluetooth off':'No link');
    tile('b',!has?'':f?'warn':'ok',has?String(f):'—',has?(f&&d.errAgo>=0?v2Dur(d.errAgo)+' ago':'None'):'Android only');
    tile('c','',String(activeSlots().length),has?(M[d.mode]||'—'):'on this model');
  }
  (function(){var dg=$('#hubDiag');if(dg) dg.addEventListener('toggle',function(){v2DiagRows=[];v2Diag(true);var hb=$('#lkHubs');if(hb) hb._k='';lkPaint()})})();
  function v2Copy(t,okMsg){
    var ok=false;try{var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}catch(_){}
    if(!ok&&navigator.clipboard){navigator.clipboard.writeText(t).then(function(){toast(okMsg)},function(){toast('Could not copy.')});return}
    toast(ok?okMsg:'Could not copy.');
  }
  function v2LogText(){var t='';try{t=NB&&NB.log?String(NB.log()||''):''}catch(_){}return t}
  function v2Report(){var t='MK6 Console diagnostics\n'+v2DiagData().map(function(r){return r[0]+': '+r[1]}).join('\n')+'\nApp: '+navigator.userAgent.replace(/.*(Android [0-9.]+).*?(Chrome\/[0-9]+).*/,'$1 · $2');
    var lg=v2LogText();if(lg) t+='\n\nConnection log:\n'+lg;var er=mk6ErrText();if(er) t+='\n\nError log:\n'+er;return t}
  // build 228: Share report sends the same text with WhatsApp, e-mail and so on
  v2Click('#diagShare',function(){var t=v2Report();
    if(NB&&NB.shareFile){try{NB.shareFile('mk6-report.txt',t,'Share report');return}catch(_){}}
    if(navigator.share){navigator.share({title:'MK6 Console report',text:t}).catch(function(){});return}
    v2Copy(t,'Sharing is not available here, so the report was copied.')});
  v2Click('#diagCopy',function(){
    var t='MK6 Console diagnostics\n'+v2DiagData().map(function(r){return r[0]+': '+r[1]}).join('\n')+'\nApp: '+navigator.userAgent.replace(/.*(Android [0-9.]+).*?(Chrome\/[0-9]+).*/,'$1 · $2');
    var lg=v2LogText();if(lg) t+='\n\nConnection log:\n'+lg;var er=mk6ErrText();if(er) t+='\n\nError log:\n'+er;
    v2Copy(t,'Report copied.');
  });
  // ---- Connection log: shows the newest lines while its box is open ----
  var v2LogTimer=0;
  function v2LogPaint(){
    var pre=$('#connLog');if(!pre) return;
    var t=v2LogText();
    if(!(NB&&NB.log)) t='The connection log is only in the Android app.';
    else if(!t) t='Nothing yet. Tap Connect on Home and the steps appear here.';
    if(pre._t!==t){pre._t=t;pre.textContent=t;pre.scrollTop=pre.scrollHeight}
  }
  (function(){var b=$('#logBox');if(!b) return;b.addEventListener('toggle',function(){
    clearInterval(v2LogTimer);if(b.open){v2LogPaint();v2LogTimer=setInterval(v2LogPaint,1000)}})})();
  // ---- Error log ----
  function errRel(t){var m=/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(t||''));if(!m) return '';var d=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime(),mn=Math.floor((Date.now()-d)/60000);
    if(mn<0||mn>=24*60) return '';return (mn<1?'just now':mn<60?mn+' min ago':Math.floor(mn/60)+' h ago')+' · '}
  function v2ErrCards(){var bx=$('#errCards');if(!bx) return;var k=ERRLOG.length+':'+(ERRLOG.length?ERRLOG[ERRLOG.length-1].t+ERRLOG[ERRLOG.length-1].n:'')+':'+Math.floor(Date.now()/60000);if(bx._k===k) return;bx._k=k;bx.innerHTML='';
    if(!ERRLOG.length){var e=document.createElement('p');e.className='err-ok';e.textContent='No errors. Good.';bx.appendChild(e);return}
    var td=new Date(),pad=function(n){return (n<10?'0':'')+n},ds=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())},T=ds(td),Y=ds(new Date(td.getTime()-864e5)),last='';
    ERRLOG.slice().reverse().forEach(function(x){var day=String(x.t||'').slice(0,10),lab=day===T?'Today':day===Y?'Yesterday':day;
      if(lab!==last){last=lab;var h=document.createElement('small');h.className='err-day';h.textContent=lab;bx.appendChild(h)}
      var c=document.createElement('div');c.className='err-card'+(/bluetooth|hub|link|gatt/i.test(x.w)?' err-r':'');c.innerHTML='<span class="err-i" aria-hidden="true">!</span><span class="err-t"><b></b> · <span></span><small></small></span>';
      c.querySelector('b').textContent=x.w;c.querySelector('.err-t > span').textContent=x.m;c.querySelector('small').textContent=errRel(x.t)+String(x.t||'').slice(11,16)+(x.n>1?' · ×'+x.n:'');bx.appendChild(c)})}
  function v2ErrPaint(){v2ErrCards();var pre=$('#errLog');if(!pre) return;var t=mk6ErrText()||tr2('No errors. Good.');if(pre._t!==t){pre._t=t;pre.textContent=t;pre.scrollTop=pre.scrollHeight}
    var sm=$('#errBox summary small');if(sm&&sm.textContent!==(ERRLOG.length?String(ERRLOG.length):'')) sm.textContent=ERRLOG.length?String(ERRLOG.length):''}
  (function(){var b=$('#errBox');if(!b) return;var tm=0;b.addEventListener('toggle',function(){clearInterval(tm);if(b.open){v2ErrPaint();tm=setInterval(v2ErrPaint,1000)}});
    // build 164: at start only the count; the text (and its scroll, which forces a full layout) waits until the box opens
    var sm=$('#errBox summary small');if(sm) sm.textContent=ERRLOG.length?String(ERRLOG.length):''})();
  v2Click('#errCopy',function(){var t=mk6ErrText();if(!t){toast('No errors to copy.');return}v2Copy(t,'Errors copied.')});
  v2Click('#errClear',function(){ERRLOG.length=0;try{localStorage.removeItem('mk6err')}catch(_){}v2ErrPaint();toast('Error log cleared.')});
  v2Click('#logCopy',function(){var t=v2LogText();if(!t){toast('The log is empty.');return}v2Copy(t,'Log copied.')});
  v2Click('#logClear',function(){try{NB&&NB.clearLog&&NB.clearLog()}catch(_){}var p=$('#connLog');if(p) p._t='';v2LogPaint()});
  // ---- H4.0 / H6.0 hubs: choose the hub by its Bluetooth address ----
  var hFindSlot=-1,hFindTimer=0;
  var hst=$('#hStall');if(hst){hst.addEventListener('change',function(){C.stall=hst.checked;save()})}
  window.hAddrPaint=function(){
    var hs0=$('#hStall');if(hs0) hs0.checked=C.stall!==false;
    var box=$('#hAddr');if(!box) return;box.textContent='';
    var any=false;
    [0,1,2].forEach(function(s){
      if(!(C.hubs[s]>=0&&isHall(s))) return;any=true;
      var row=document.createElement('div');row.className='hrow';
      var t=document.createElement('span');var a=hubAddr(s);
      t.textContent='Hub '+(s+1)+' · '+(a?((C.hubA[s].n||'hub')+' '+a):'no hub chosen');row.appendChild(t);
      var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=hFindSlot===s?'Stop':'Find hub';
      b.addEventListener('click',function(){hFind(s)});row.appendChild(b);box.appendChild(row)});
    var ul=document.createElement('ul');ul.id='hFindList';ul.className='v2-ins';box.appendChild(ul);
    box.hidden=!any;hFindPaint();
  };
  function hFindPaint(){
    var ul=$('#hFindList');if(!ul) return;ul.textContent='';
    if(hFindSlot<0) return;
    var d={list:[]};try{d=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d}catch(_){}
    var hubs=(d.list||[]).filter(function(r){return /^YX-\d/i.test(r.n||'')});
    if(!hubs.length){var e=document.createElement('li');e.textContent=d.scanning?'Looking for hubs. Switch the hub on and hold the phone close.':'No H4.0 / H6.0 hub found. Switch it on, close the Mould King app and try again.';ul.appendChild(e)}
    hubs.forEach(function(r){var li=document.createElement('li');li.className='hub';li.tabIndex=0;li.setAttribute('role','button');
      var b=document.createElement('b');b.textContent=r.n+' · '+r.a;li.appendChild(b);
      var sm=document.createElement('small');sm.textContent=r.r+' dBm · tap to use for hub '+(hFindSlot+1);li.appendChild(sm);
      var pick=function(){var s=hFindSlot;C.hubA[s]={a:String(r.a).toUpperCase(),n:r.n};
        var ports=/^YX-0[26]/i.test(r.n)?16:14;if(C.hubT[s]!==ports){C.hubT[s]=ports;onHubChange(s,C.hubs[s],ports)}
        hFindStop();save();window.hAddrPaint();syncAll();toast('Hub '+(s+1)+': '+r.n)};
      li.addEventListener('click',pick);li.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});ul.appendChild(li)});
  }
  function hFindStop(){hFindSlot=-1;clearInterval(hFindTimer);try{NB&&NB.scanStop&&NB.scanStop()}catch(_){}}
  function hFind(s){
    if(hFindSlot===s){hFindStop();window.hAddrPaint();return}
    if(!(NB&&NB.scanStart)){toast('Finding a hub works in the Android app.');return}
    hFindSlot=s;try{NB.scanStart()}catch(_){}
    clearInterval(hFindTimer);hFindTimer=setInterval(function(){if(hFindSlot<0) return;hFindPaint();var d={};try{d=JSON.parse(NB.scanResults()||'{}')}catch(_){}if(!d.scanning){hFindStop();window.hAddrPaint()}},1000);
    window.hAddrPaint();
  }
  // ---- Connect sheet (Home › Connect): set up to three hubs (type and module), find H4.0 / H6.0 hubs, then connect ----
  var HTYPES=[[6,'MK 6.0'],[4,'MK 4.0'],[40,'MK 4.0 on/off'],[14,'H4.0 (direct)'],[16,'H6.0 (direct)']];
  function wizOpen(){
    var old=document.getElementById('wizSheet');if(old) old.remove();
    var ov=document.createElement('div');ov.id='wizSheet';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox wn';bx.setAttribute('role','dialog');bx.setAttribute('aria-modal','true');ov.appendChild(bx);
    var timer=0;
    function mk(tag,txt,cls){var e=document.createElement(tag);if(txt!=null) e.textContent=tr2(txt);if(cls) e.className=cls;return e}
    function stopScan(){if(timer){clearInterval(timer);timer=0}try{NB&&NB.scanStop&&NB.scanStop()}catch(_){}}
    function done(){stopScan();ov.remove()}
    function btn(t,f,pri){var b=mk('button',t,'btn'+(pri?' pri':''));b.type='button';if(pri) b.setAttribute('aria-pressed','true');b.addEventListener('click',f);return b}
    bx.appendChild(mk('h3','Connect hubs'));
    bx.appendChild(mk('p','Turn the hubs on and hold them near the phone. Pick each hub’s type and module (M1, M2 or M3, chosen with the hub’s button), then tap Connect.','wn-sub'));
    var rows=mk('div',null,'wz-rows');bx.appendChild(rows);
    function paintRows(){
      rows.textContent='';
      [0,1,2].forEach(function(s){
        var r=mk('div',null,'wz-row'),lb=document.createElement('b');lb.textContent='Hub '+(s+1);r.appendChild(lb);
        var sm=document.createElement('select');sm.setAttribute('aria-label','Hub '+(s+1)+' module');
        (s?[[-1,'Off']]:[]).concat([[0,'M1'],[1,'M2'],[2,'M3']]).forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=tr2(o[1]);sm.appendChild(op)});
        sm.value=String(C.hubs[s]);
        var st=document.createElement('select');st.setAttribute('aria-label','Hub '+(s+1)+' type');
        HTYPES.forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=o[1];st.appendChild(op)});
        st.value=String(C.hubT[s]);st.disabled=C.hubs[s]<0;
        sm.addEventListener('change',function(){onHubChange(s,+sm.value);paintRows()});
        st.addEventListener('change',function(){onHubChange(s,C.hubs[s],+st.value);paintRows()});
        r.appendChild(sm);r.appendChild(st);
        if(C.hubs[s]>=0&&isHall(s)){var a=hubAddr(s),n=mk('small',null,'wz-addr');n.textContent=a?((C.hubA[s].n||'hub')+' · '+a):tr2('Not found yet: tap Find H4.0 / H6.0 hubs');if(!a) n.classList.add('warn');r.appendChild(n)}
        rows.appendChild(r)});
      cb.disabled=!hubsReadyQuiet();
    }
    function hubsReadyQuiet(){return activeSlots().every(function(s){return !isHall(s)||!!hubAddr(s)})}
    var ul=mk('ul',null,'v2-ins');ul.hidden=true;
    var sb=btn('Find H4.0 / H6.0 hubs',scan);
    bx.appendChild(sb);bx.appendChild(ul);
    // a found H hub goes to the H hub row still waiting for an address, else to a free row, else to Hub 1
    function slotFor(){
      var s=activeSlots().filter(function(k){return isHall(k)&&!hubAddr(k)})[0];if(s!=null) return s;
      for(var k=1;k<3;k++) if(C.hubs[k]<0) return k;return 0;
    }
    function paint(){
      var d={list:[]};try{d=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d}catch(_){}
      var hubs=(d.list||[]).filter(function(r){return /^YX-\d/i.test(r.n||'')});
      ul.textContent='';ul.hidden=false;
      hubs.forEach(function(r){var li=document.createElement('li');li.className='hub';li.tabIndex=0;li.setAttribute('role','button');
        var b=document.createElement('b');b.textContent=r.n+' · '+r.a;li.appendChild(b);
        var sm=document.createElement('small');sm.textContent=r.r+' dBm';li.appendChild(sm);
        var pick=function(){var s=slotFor(),ty=/^YX-0[26]/i.test(r.n)?16:14;
          C.hubA[s]={a:String(r.a).toUpperCase(),n:r.n||''};onHubChange(s,C.hubs[s]>=0?C.hubs[s]:0,ty);
          stopScan();sb.textContent=tr2('Find H4.0 / H6.0 hubs');ul.hidden=true;paintRows();toast('Hub '+(s+1)+': '+r.n)};
        li.addEventListener('click',pick);li.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});ul.appendChild(li)});
      if(!hubs.length){var e=document.createElement('li');e.textContent=tr2(d.scanning?'Looking for hubs. Switch the hub on and hold the phone close.':'No H4.0 / H6.0 hub found. Switch it on, close the Mould King app and try again.');ul.appendChild(e)}
      if(!d.scanning&&timer){clearInterval(timer);timer=0;sb.textContent=tr2('Find H4.0 / H6.0 hubs')}
    }
    function scan(){
      if(timer){stopScan();sb.textContent=tr2('Find H4.0 / H6.0 hubs');ul.hidden=true;return}
      if(!(NB&&NB.scanStart)){toast('Finding a hub works in the Android app.');return}
      try{NB.scanStart()}catch(_){}
      sb.textContent=tr2('Stop');timer=setInterval(paint,800);setTimeout(paint,300);
    }
    var cb=btn('Connect',function(){if(!hubsReadyQuiet()) return;done();var c=document.getElementById('hubConn');if(c&&!S.connected) c.click()},true);
    var rr=mk('div',null,'rec-row');rr.appendChild(btn('Close',done));rr.appendChild(cb);bx.appendChild(rr);
    ov.addEventListener('click',function(e){if(e.target===ov) done()});
    paintRows();
    document.body.appendChild(ov);
  }
  v2Click('#hubGo',wizOpen);
  // ---- Bluetooth inspector: nearby devices, hubs highlighted ----
  var v2InsTimer=0;
  function v2InsPaint(){
    var ul=$('#insList'),btn=$('#insScan');if(!ul) return;
    var d={list:[]};try{d=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d}catch(_){}
    if(btn){var lab=d.scanning?'Scanning… tap to stop':'Scan for 30 s';v2T(btn,lab)}
    var key=JSON.stringify((d.list||[]).map(function(r){return [r.a,r.n,Math.round(r.r/3),r.m]}))+d.scanning+d.err;
    if(ul._k===key) return;ul._k=key;ul.textContent='';
    if(d.err){var e=document.createElement('li');e.textContent='The scan failed (code '+d.err+'). Turn Bluetooth off and on, then try again.';ul.appendChild(e)}
    else if(!(d.list||[]).length){var e2=document.createElement('li');e2.textContent=d.scanning?'Looking for devices…':'No devices yet. Turn the hub on, hold the phone close and scan.';ul.appendChild(e2)}
    (d.list||[]).forEach(function(r){
      var li=document.createElement('li'),isHub=/^YX-\d/i.test(r.n||'');
      if(isHub) li.className='hub';
      var b=document.createElement('b');b.textContent=(r.n||'(no name)')+(isHub?'  · Mould King hub':'');li.appendChild(b);
      var s1=document.createElement('small');s1.textContent=r.r+' dBm · '+r.a;li.appendChild(s1);
      if(r.m){var s2=document.createElement('small');s2.textContent='Manufacturer data '+r.m;li.appendChild(s2)}
      if(r.u){var s3=document.createElement('small');s3.textContent='Services '+r.u;li.appendChild(s3)}
      ul.appendChild(li)});
  }
  (function(){var b=$('#insBox');if(!b) return;b.addEventListener('toggle',function(){
    clearInterval(v2InsTimer);if(b.open){v2InsPaint();v2InsTimer=setInterval(v2InsPaint,1000)}else{try{NB&&NB.scanStop&&NB.scanStop()}catch(_){}}})})();
  v2Click('#insScan',function(){
    if(!(NB&&NB.scanStart)){toast('The scan works in the Android app.');return}
    var d={};try{d=JSON.parse(NB.scanResults()||'{}')}catch(_){}
    try{if(d.scanning) NB.scanStop(); else NB.scanStart()}catch(_){}
    setTimeout(v2InsPaint,400);
  });
  // ---- Graphics upgrades: no-hub widgets, empty states, light theme ----
  function v2Tog(el,c,on){if(el&&el.classList.contains(c)!==on) el.classList.toggle(c,on)}
  function v2Ill(k){
    var I={board:'<rect x="6" y="5" width="138" height="74" rx="10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 4"/>'+
        '<rect x="18" y="15" width="34" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/><rect x="58" y="15" width="34" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/><rect x="98" y="15" width="34" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/>'+
        '<g class="y" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"><circle cx="75" cy="60" r="12"/><path d="M75 54v12M69 60h12"/></g>',
      seq:'<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="4" y="4" width="36" height="36" rx="9"/><path d="M11 15h13M11 22h13M11 29h8"/></g><path class="y" d="M28 25l7 4.5-7 4.5z" fill="currentColor"/>'};
    var vb=k==='board'?'0 0 150 84':'0 0 44 44';
    return '<svg class="ill" viewBox="'+vb+'" aria-hidden="true">'+I[k]+'</svg>';
  }
  function v2EmptyBox(id,k,title,sub,small){
    var d=document.createElement('div');d.className='v2-empty'+(small?' sm':'');d.id=id;d.hidden=true;
    d.innerHTML=v2Ill(k)+'<div><b></b><p></p></div>';d.querySelector('b').textContent=title;d.querySelector('p').textContent=sub;
    return d;
  }
  var v2E={};
  (function(){
    var bc=$('#boardCard'),bn=$('#bdNote');
    if(bc&&bn){
      var e=v2EmptyBox('v2BdEmpty','board','The board is empty','Pick a template or add your own widgets.');
      var r=document.createElement('div');r.className='rec-row';
      var a=document.createElement('button');a.type='button';a.className='btn pri';a.textContent='Templates';a.addEventListener('click',function(){v2Go('tpl')});
      var w=document.createElement('button');w.type='button';w.className='btn';w.textContent='Add widget';w.addEventListener('click',function(){var be=$('#bdEdit');if(be&&!bdEditing) be.click()});
      r.appendChild(a);r.appendChild(w);e.appendChild(r);bn.parentNode.insertBefore(e,bn.nextSibling);v2E.bd=e;
    }
  })();
  // build 233: Animations setting. On = always animate, Off = never, Auto = follow the phone.
  // The CSS motion rules sit in @media (prefers-reduced-motion:…) blocks; we switch those blocks on or off.
  function rmOn(){var a=store.prefs.anim;if(a==='on') return false;if(a==='off') return true;return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}
  function animApply(){var a=store.prefs.anim||'on';document.documentElement.setAttribute('data-anim',a);
    [].forEach.call(document.styleSheets,function(sh){var rs;try{rs=sh.cssRules}catch(_){return}
      [].forEach.call(rs||[],function(r){if(!r.media||r.type!==4) return;if(r._mk6o==null) r._mk6o=r.media.mediaText;var o=r._mk6o,m=/^\(prefers-reduced-motion:\s*(reduce|no-preference)\)$/.exec(o.replace(/\s+/g,' ').trim());if(!m) return;
        var t=a==='auto'?o:((m[1]==='reduce')===(a==='off')?'all':'not all');if(r.media.mediaText!==t) r.media.mediaText=t})})}
  function v2Theme(){animApply();
    var au=store.prefs.ui==='auto',lt=store.prefs.ui==='light'||(au&&!!(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches));if((R2.getAttribute('data-ui')==='light')!==lt) R2.setAttribute('data-ui',lt?'light':'dark');
    var sl=$('#sLight');if(sl) sl.setAttribute('aria-checked',String(lt));
    // Android status / navigation bars follow the theme
    if(R2._bar!==lt){R2._bar=lt;try{if(NB&&NB.theme) NB.theme(lt)}catch(_){}}
    var hc=!!store.prefs.hc;if(R2.hasAttribute('data-hc')!==hc){if(hc) R2.setAttribute('data-hc','');else R2.removeAttribute('data-hc')}
    var sh=$('#sHC');if(sh) sh.setAttribute('aria-checked',String(hc));
    var thv=hc?'hc':au?'auto':lt?'light':'dark';[].forEach.call(document.querySelectorAll('#sTheme [data-th]'),function(b){b.setAttribute('aria-checked',String(b.getAttribute('data-th')===thv))});
    var cb=!!store.prefs.cb;if(R2.hasAttribute('data-cb')!==cb){if(cb) R2.setAttribute('data-cb','');else R2.removeAttribute('data-cb')}
    var sc0=$('#sCB');if(sc0) sc0.setAttribute('aria-checked',String(cb));
    var dm=true;
    if(PAL.g!==(cb?PALCB.g:PAL0.g)||DIRMK!==dm){palSet(cb);DIRMK=dm;if(typeof syncBoard==='function'&&R2._pal!==undefined) syncBoard()}R2._pal=1;
    var fs=store.prefs.fs||100;if(R2._fs!==fs){R2._fs=fs;try{if(NB&&NB.textZoom) NB.textZoom(fs)}catch(_){}}
    v2T($('#sAnimV'),{on:'On',off:'Off',auto:'Follow phone'}[store.prefs.anim||'on']);
    v2T($('#sTextV'),fs>=130?'Largest':fs>=115?'Large':'Normal');
  }
  (function(){var t=$('#sTheme');if(t) t.addEventListener('click',function(e){var b=e.target.closest('[data-th]');if(!b) return;var v=b.getAttribute('data-th');
    store.prefs.hc=v==='hc';store.prefs.ui=v==='light'?'light':v==='auto'?'auto':'dark';save();v2Theme();feedback('tap')})})();
  try{var mqL=matchMedia('(prefers-color-scheme: light)'),mqF=function(){if(store.prefs.ui==='auto') v2Theme()};if(mqL.addEventListener) mqL.addEventListener('change',mqF);else if(mqL.addListener) mqL.addListener(mqF)}catch(_){}
  v2Click('#sHC',function(){store.prefs.hc=!store.prefs.hc;save();v2Theme();});
  v2Click('#sCB',function(){store.prefs.cb=!store.prefs.cb;save();v2Theme();toast(store.prefs.cb?'Colour-blind colours on: blue, orange and vermillion.':'Normal colours.')});
  v2Click('#sAnim',function(){var a=store.prefs.anim||'on';store.prefs.anim=a==='on'?'off':a==='off'?'auto':'on';save();v2Theme();feedback('tap')});
  v2Click('#sText',function(){var f=store.prefs.fs||100;store.prefs.fs=f>=130?100:f>=115?130:115;save();v2Theme();feedback('ok');
    if(!(NB&&NB.textZoom)) toast('Text size works in the Android app.')});

  // ---- Safety centre: one score for every protection, with the next best step ----
  var SFI=[
    {k:'built',t:'Stops sending if the app freezes (built in)',p:15,on:function(){return true}},
    {k:'idle',t:'Auto-stop when idle',p:30,on:function(){return !!(C.safety&&C.safety.idle)},go:'#sfIdle'},
    {k:'play',t:'Daily play time limit',p:25,on:function(){return !!store.prefs.playLim},go:'#sPlay'},
    {k:'run',t:'Stop a channel after a long run',p:10,on:function(){return !!(C.safety&&C.safety.run)},go:'#sfRun'},
    {k:'warn',t:'Warn after long full power',p:10,on:function(){return !!(C.safety&&C.safety.warn)},go:'#sfWarn'},
    {k:'ramp',t:'Acceleration smoothing at 30 or more',p:10,on:function(){return (C.ramp||0)>=30},go:'#ramp'}
  ];
  function sfScore(){var sc=0;SFI.forEach(function(x){if(x.on()) sc+=x.p});return sc}
  function sfPaint(force){
    var box=$('#sfScore');if(!box) return;
    var key=SFI.map(function(x){return x.on()?1:0}).join('')+store.prefs.lang;if(!force&&box._k===key) return;box._k=key;
    var sc=sfScore(), cl=sc>=80?'ok':sc>=55?'warn':'bad', miss=SFI.filter(function(x){return !x.on()}).sort(function(a,b){return b.p-a.p})[0];
    var sh=box.querySelector('.sf-fill');sh.setAttribute('stroke-dasharray',sc+' 100');sh.setAttribute('class','sf-fill '+cl);
    box.querySelector('.sf-n').textContent=String(sc);
    var tip=box.querySelector('.sf-tip');tip.textContent=sc>=80?'High protection':'Next: '+(miss?miss.t:'')+' (+'+(miss?miss.p:0)+')';tip.className='sf-tip '+cl;
    var ul=box.querySelector('.sf-list');ul.innerHTML='';
    SFI.forEach(function(x){var on=x.on(),b=document.createElement('button');b.type='button';b.className='sf-it'+(on?' on':'');b.disabled=!x.go;
      b.innerHTML='<i aria-hidden="true">'+(on?'✓':'○')+'</i><span></span><small'+(!on&&x.go?' class="sf-to"':'')+'>'+(!on&&x.go?'Turn on ':'')+'+'+x.p+'</small>';b.querySelector('span').textContent=x.t;
      b.setAttribute('aria-label',x.t+(on?', on':', off')+', '+x.p+' points');
      if(x.go) b.addEventListener('click',function(){
        if(x.go==='#sPlay'){v2Go('settings');setTimeout(function(){var e=$('#sPlay');if(e){try{e.scrollIntoView({block:'center'})}catch(_){}srHit(e)}toast('Hold for 2 seconds to change (parents).',3000)},60);return}
        var e=$(x.go);if(e){try{e.scrollIntoView({block:'center'})}catch(_){}srHit(e.closest('.set-row,label')||e);try{e.focus()}catch(_){}}});
      ul.appendChild(b)});
    box.setAttribute('aria-label','Safety score '+sc+' of 100');
  }
  // ---- Search every setting by name ----
  var SR_SCR=[['#scrSet','settings'],['#wrCard','h-wire'],['#wrBudget','h-bud'],['#hubDiag','h-diag'],['#hubAdv','h-hubs'],['#hubCard','h-hubs'],['#scrHome','home'],['#calCard','h-cal'],['#wckCard','h-wck'],['#setCard','safety'],['#ioCard','backup'],['#tiltCard','m-tilt'],['#padCard','m-pad'],['main > section.model','medit']];
  var SR_WHERE={drive:'Drive',settings:'Settings','s-disp':'Settings › Display','s-ctl':'Settings › Sound & connection',home:'Home','h-wire':'Hub wiring','h-bud':'Tests › Battery','h-cal':'Tests › Calibration','h-wck':'Tests › Hub wiring','h-diag':'Link diagnostics','h-hubs':'Hubs & names',safety:'Limits & auto-stop',backup:'Backup & restore','m-tilt':'Tilt steering','m-pad':'Gamepad','m-app':'App',medit:'Model settings'};
  var SR_EXTRA=[['Lock board','Stop changes to the board layout','drive','#bdLock','locked layout'],['Lock hub wiring','Stop changes to the wiring picture','h-wire','#wrLock','locked']];
  function srNorm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim()}
  function srIndex(){
    var out=[],seen={};
    SR_SCR.forEach(function(sv){var root=document.querySelector(sv[0]);if(!root) return;
      var nodes=root.querySelectorAll('.v2-li > span, .set-top > span:first-child, label, summary > span, h2, .v2-grp, button.btn');
      for(var i=0;i<nodes.length;i++){var n=nodes[i],t='';
        if(n.tagName==='LABEL'){for(var c=n.firstChild;c;c=c.nextSibling){if(c.nodeType===3) t+=c.data}if(!t.trim()){var sp=n.querySelector('.set-top > span:first-child');if(sp) continue}}
        else t=n.textContent;
        t=t.replace(/\s+/g,' ').trim();if(t.length<3||t.length>70) continue;
        var tg=n.closest('.v2-li, .set-row, label, details, .rec-row, .card')||n;
        var k=srNorm(t);if(seen[k]) continue;seen[k]=1; // build 242: one result per setting, even when it sits on two pages
        var vv=sv[1];if(vv==='settings'&&tg.closest){if(tg.closest('.sg-d')) vv='s-disp';else if(tg.closest('.sg-c')) vv='s-ctl'}
        out.push({t:t,v:vv,el:tg,n:srNorm(t)});
      }});
    // build 242: settings that live on other pages (the board lock is on Drive)
    SR_EXTRA.forEach(function(x){var el=document.querySelector(x[3]);if(el&&!seen[srNorm(x[0])]){seen[srNorm(x[0])]=1;out.push({t:x[0],s:x[1],v:x[2],el:el,n:srNorm(x[0]+' '+(x[4]||''))})}});
    return out;
  }
  function srScore(q,n){if(!q) return 0;var p=n.indexOf(q);if(p===0) return 4;if(p>0) return n.charAt(p-1)===' '?3.5:3;
    var j=0;for(var k=0;k<n.length&&j<q.length;k++) if(n[k]===q[j]) j++;if(j===q.length) return 1.5;
    // one typo: every word of the query must almost match a word
    var ws=n.split(' '),ok=q.split(' ').every(function(w){return w.length>3&&ws.some(function(x){return srNear(w,x.slice(0,w.length+1))})});return ok?1:0}
  function srNear(a,b){if(Math.abs(a.length-b.length)>1) return false;var i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++e>1) return false;if(a.length>b.length) i++;else if(b.length>a.length) j++;else{i++;j++}}return e+(a.length-i)+(b.length-j)<=1}
  function srHit(el){if(!el) return;el.classList.remove('sr-hit');void el.offsetWidth;el.classList.add('sr-hit');setTimeout(function(){el.classList.remove('sr-hit')},1800)}
  function srGo(r){
    var inp=$('#setSearch');if(inp){inp.value='';srDraw()}
    v2Go(r.v);feedback('tap');
    setTimeout(function(){var d=r.el.closest('details');while(d){d.open=true;d=d.parentElement&&d.parentElement.closest('details')}
      try{r.el.scrollIntoView({block:'center'})}catch(_){}srHit(r.el)},80);
  }
  function srDraw(){
    var inp=$('#setSearch'),box=$('#setRes');if(!inp||!box) return;
    var q=srNorm(inp.value);box.innerHTML='';box.hidden=!q;var sc=$('#scrSet');if(sc&&sc.classList.contains('srch')!==!!q) sc.classList.toggle('srch',!!q);if(!q) return;
    var L=srIndex().map(function(r){return [srScore(q,r.n),r]}).filter(function(x){return x[0]>0}).sort(function(a,b){return b[0]-a[0]||a[1].t.length-b[1].t.length}).slice(0,8);
    if(!L.length){var e=document.createElement('p');e.className='note';e.textContent='No setting matches.';box.appendChild(e);return}
    var best=L.some(function(x){return x[0]>=3.5})&&L.some(function(x){return x[0]<3.5}),hd=0;
    function srHd(t){var h=document.createElement('p');h.className='sr-hd';h.textContent=t;box.appendChild(h)}
    L.forEach(function(x){var r=x[1],b=document.createElement('button');b.type='button';b.className='sr-it';
      if(best&&hd===0&&x[0]>=3.5){srHd('Best match');hd=1}else if(best&&hd<2&&x[0]<3.5){srHd('Also mentions \u201c'+inp.value.trim()+'\u201d');hd=2}
      var nm=document.createElement('span'),p=srNorm(r.t).indexOf(q);
      if(p>=0&&r.t.length===srNorm(r.t).length){nm.appendChild(document.createTextNode(r.t.slice(0,p)));var m=document.createElement('mark');m.textContent=r.t.slice(p,p+q.length);nm.appendChild(m);nm.appendChild(document.createTextNode(r.t.slice(p+q.length)))}else nm.textContent=r.t;
      if(r.s){var sub=document.createElement('em');sub.textContent=r.s;nm.appendChild(sub)}
      var w=document.createElement('small');w.textContent=SR_WHERE[r.v]||'';b.appendChild(nm);b.appendChild(w);
      b.addEventListener('click',function(){srGo(r)});box.appendChild(b)});
  }
  (function(){var i=$('#setSearch');if(i){i.addEventListener('input',srDraw);i.addEventListener('keydown',function(e){if(e.key==='Enter'){var f=$('#setRes .sr-it');if(f){e.preventDefault();f.click()}}})}})();
  v2Click('#sTour',function(){v2Go('home');setTimeout(guideOpen,120)});
  // ---- Motion & haptics: a light tap on app buttons (not on the driving widgets) ----
  document.addEventListener('pointerdown',function(e){
    var b=e.target&&e.target.closest&&e.target.closest('.v2-li:not(.v2-sw), .v2-scr .btn, #cols .card .btn, .gbox .btn, .v2-mmain, .v2-ib, #tabbar button');
    if(!b||b.disabled||b.closest('#boardGrid')) return;feedback('tap');
  },true);
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('.v2-sw');if(b) setTimeout(function(){feedback('tick')},0)},true);

  // ---- What's new, version and update check ----
  // the last 10 builds; older notes are on the GitHub releases page
  var CHANGES=[
    {b:250,items:[["new","Drive mode: the yellow pill slides to your choice with a small spring (Drive and Model settings)"],["new","Home: drive-time numbers count up and the week bars grow in"],["new","Models: cards step in by their place on screen, with a pulse on each"]]},
    {b:249,items:[["better","Model photos are kept at 1080 px (was 512), so the Home picture is sharp. Choose the photo again to get the sharper copy"]]},
    {b:248,items:[["fix","Board editing upright: a widget's tools sit in two neat columns inside its frame; Undo and Redo are smaller and clear of the widgets"],["fix","The chosen photo now shows in its tile in Model settings"],["better","Templates: 'Open sideways' (sideways is now the default) is replaced by Add to Favourites"]]},
    {b:247,items:[["fix","Turning the phone no longer shows the finished board for a moment before it steps in"],["better","Version is now 1.4, and this list covers every build since 232"]]},
    {b:246,items:[["better","Board entry after turning the phone waits for the new size, then runs smoothly; the frame pulse is lighter for the phone to draw"]]},
    {b:245,items:[["better","Board widgets step in by their place on screen: top to bottom upright, left to right sideways, each with a pulse on its frame, all within 1 second"]]},
    {b:244,items:[["fix","The board also steps in when you turn the phone sideways or back"]]},
    {b:243,items:[["better","Settings search shows the best match first, never lists a setting twice, and finds Lock board"],["better","Icon and photo sit in one 4 by 2 grid; the Photo tile shows your photo with a mark to remove it"],["new","E-Stop flashes the screen edge red, gives the board a shake and keeps it dimmed until released"]]},
    {b:241,items:[["fix","The model colour no longer changes board widgets: channel tags and meters keep their real colours"]]},
    {b:240,items:[["new","Quick actions as tiles: kind, blocks, length, loop, channels, a play key, a progress line and Edit"],["better","Bottom bar rebuilt: icons never clipped, the ring stays clear of the word, the icon pops when the ring lands"],["fix","Home setup card is readable in the light theme"]]},
    {b:238,items:[["fix","The old yellow bar before titles is gone; titles line up with their card"],["fix","Tab icons sit fully inside the ring"]]},
    {b:237,items:[["better","The tab ring is smaller, round the icon only, with a pulse of light when it lands"]]},
    {b:235,items:[["fix","(+) lights up while Templates is open, instead of Models"]]},
    {b:234,items:[["fix","The tab light can be dragged with a finger"],["fix","No white line flash when a window opens"]]},
    {b:233,items:[["new","Settings > Display > Animations: On, Off or Follow phone (On by default)"]]},
    {b:232,items:[["new","The tab light: a ring that stretches into a rod and springs to the new tab. Drag it along the bar to change tab"],["fix","Gamepad tabs fit on narrow phones with any font"],["new","Pages slide in when you go in and slide back on Back"],["new","Bottom sheets spring up, slide down when closed, and can be swiped down"],["better","Menus grow from where you held; windows on a page ease open"]]},
    {b:231,items:[["fix","Narrow screens: Quiet mode no longer breaks into letters, Tests tiles show the whole status, and slider values keep a gap from their label"],["fix","This week chart now finds days 1–9 of a month"]]},
    {b:230,items:[["fix","Hub colours removed from Home and Hubs & names"],["fix","Practice mode is only in Drive tools (removed from Sound & connection)"],["better","E-Stop black box moved to Link diagnostics"],["fix","A recording with no length shows 0:00 instead of NaN:aN"]]},
    {b:229,items:[["better","Sequences: the three patterns fit in one row"],["better","Error log: each error says how long ago"],["new","Home: tap the drive summary for this week's chart"],["new","A reminder to back up after 7 days without one (once a day)"],["new","Model cards show today's play time"],["fix","The hold-a-model tip no longer covers the card text"]]},
    {b:228,items:[["better","Settings search shows only the results while you type"],["better","Models: a search with no result has Clear search"],["new","Models: a one-time tip says to hold a model for its menu"],["better","Home: Hub wiring says Set up when no port has a part"],["new","Model name shows how many letters are used"],["new","Link diagnostics: Share report"],["new","Hold the top bar: the panel lists each hub as Active or Not found"],["new","A one-time tip for the + button"],["better","Drive: Eco, Normal and Sport show their power"],["new","Theme: Auto follows the phone"],["better","Error log shows each error as a card, by day"],["better","Limits: protections that are off say Turn on"],["new","Tests: a note to set the parts first, with Edit ports"],["better","Tests: Wiring and Calibration say when they were last done"],["new","Sequences: start an empty one from Back and forth, Blink lights or Crane lift"],["new","Sequences: search when there are 6 or more"],["new","Home: last drive, today and E-Stops today"],["better","Cruise shows the held power"],["better","Vibration and Click sound are two switches"],["better","Templates show how many widgets they add"]]},

    {b:227,items:[["new","Record & replay: with no recordings, a Start recording button opens Drive and starts recording"],["better","Settings rows have coloured icons like Home and Drive"],["better","Phone battery at 20% or less turns red with Low in the top bar"],["fix","Link diagnostics: Status says No link instead of a cut-off Not connected"],["new","Settings: Backup & restore shows when the last backup was made (orange after 7 days)"],["better","Model cards show the model colour as a dot and a strip"],["new","Sequences: an empty sequence has + Add blocks to open the editor"],["new","Settings: quick search chips under the search box"],["new","Pickers: the last channels you picked come first under Recent"],["better","Top bar: Connecting · 1/3 with a spinner while hubs pair"],["better","Bottom bar: a soft pill behind the open tab"],["new","Settings: What's new shows New after an update"],["new","Gamepad › Copy from another model: the message has UNDO"],["better","Drive tools: Gamepad shows PS4 and its battery when connected"],["better","Home › Tests shows how many of the 3 tests are done"]]},
    {b:226,items:[["new","Home: new errors show on Link diagnostics with a count and a red dot on Home, until Error log is opened"],["new","Drive tools: an empty Record, Sequences or Quick actions shows a yellow ● Record, + New or + Add"],["new","Gamepad: with no gamepad, a 3-step pairing guide with Open Bluetooth settings"],["better","Frames sent says No frames yet instead of an empty black box"],["better","Duplicate this model looks like the Share buttons"],["better","Bigger model colour dots (40 px) and a full-width Save current settings as a profile button"]]},
    {b:225,items:[["fix","Gamepad: a tab tap that does not switch the page (seen on one phone) now still switches, and Error log says what took the tap"]]},
    {b:224,items:[["fix","Gamepad: stick pickers no longer run past the card on narrow phones; long names wrap"],["fix","Gamepad › Button mapping: no empty box or bulb over the picker; Copy from another model shows once"],["fix","Widget settings › Channels: has the ×, and Back closes the list before the settings"],["better","Pickers show the channel colour tag (A1, B1…) on the button too"],["fix","Long row titles (Quiet mode, Restore from backup, Steering eases at speed) wrap instead of being cut off; model colours wrap on small screens"]]},
    {b:223,items:[["fix","Kids mode, Share code and Scan code: Back closes the window instead of changing the page behind it"],["better","Every window has the same × at the top right; tapping outside or Back closes it"],["better","Gamepad, the sequence editor and the Drive model chip: choices open as a list from the bottom with channel colours (search for long lists)"]]},
    {b:222,items:[["better","Calibration: Quiet mode is the same switch as on the Wiring tab"],["better","Settings: Voice commands sits under Experience"],["better","Tests › Wiring: Run all tests already checks the wiring, so the separate Check wiring row is gone; Quiet mode lives on the Calibration tab"]]},
    {b:221,items:[["better","Limits & auto-stop: tap Eco, Normal or Full to use that profile; Save current settings as a profile sits under them"],["better","Tests: Run all tests is the main button at the top; single tests are rows; Quiet mode is a switch"]]},
    {b:220,items:[["better","Backup: a status card says when the last backup ran; Back up now is the main button; automatic backup is a switch; Restore and Export are rows"],["better","Hubs & names: Module and Type are chips, every choice in view"],["better","Record & replay: each recording is a card with its length, date and a mini wave; ⋮ for Rename, Trim and Delete"]]},
    {b:219,items:[["better","Sequences: each sequence is a card with a mini timeline and a ▶ button; Repeat, Speed, Start and Loop are chips; Rename, Copy and Delete sit in the ⋮ menu"],["better","My models: Restore from backup opens the file picker right there"]]},
    {b:218,items:[["fix","Link diagnostics: the windows can be dragged by their grip again (also when one is open)"],["better","Frames sent opens in place like the other windows"]]},
    {b:217,items:[["better","Board editing: the edit buttons on a widget stay bright while no hub is connected"],["better","Undo and Redo sit in the top bar while editing (landscape) or next to the board lock (portrait); the floating undo bar is gone"],["fix","Add a widget: close the panel with ×, Back, + Add again or a tap on the board"],["new","Link diagnostics: Connection log, Error log and Nearby Bluetooth devices are windows under Frames sent; drag the grip to put them in your own order"]]},
    {b:216,items:[["better","Home: the dashed ring over the model picture is gone"],["better","Widgets: the value on the right of each widget header is gone, so names have more room"]]},
    {b:215,items:[["better","Home: the hub connection strip sits right under the model picture, which gets a dashed ring while no hub is connected"],["better","Setup steps: tap 1, 2 or 3 (or the step card) to open Wiring, Tests or Calibrate; the Later and Start buttons are gone (× hides the card)"],["new","Drive: while no hub is connected the board shows a Connect card (× hides it); E-Stop and editing still work"]]},
    {b:214,items:[["new","Drive tools and Hub tools: drag a row by its grip (⋮⋮ on the left) to put the tools in your own order; the others slide aside"],["better","Record & replay: the four buttons are the same size with a little more space between them"]]},
    {b:213,items:[["better","Tests: Wiring comes first, then Calibration (also when opened from Home)"],["fix","The model card menu stays on My models: it closes when you leave the page or press Back"],["better","Record & replay: smaller play, stop, rewind and loop buttons in one bar"],["fix","Record & replay: the time no longer shows NaN:aN before Play, and Trim works again after a replay stops"]]},
    {b:212,items:[["fix","Landscape Dashboard is dimmed while no hub is linked, like portrait"],["new","Home: guided setup card (1 Wiring › 2 Tests › 3 Calibrate) with progress and a button for the next step"],["new","Models: long-press a card for Pin, Model settings, Share as a code, Duplicate and Delete (the star and ⋯ buttons are gone)"],["better","Undo after a delete counts down on a ring"]]},
    {b:211,items:[["better","Port panel: LED bar (green, yellow, red from the centre) instead of the yellow bar; the green test bar is gone (Test lights up while it runs)"],["fix","Port panel and Home cards show the real direction: a reversed port reads −100 … 0 … +100"]]},
    {b:210,items:[["fix","Record & replay: the time no longer flashes NaN:aN during playback (the jump every half second)"]]},
    {b:209,items:[["fix","Record & replay: the channel lanes are drawn (they stayed empty when the recording was made on Drive)"],["fix","Home setup steps always show (3/3 ticked when done) until you hide them with ×"]]},
    {b:208,items:[["new","Home: setup steps on the model card (Wiring, Tests, Calibrate) with progress; they replace the reminder strip on Drive"],["new","Share a model as a QR code (Model settings) and scan one from another phone (Models › Scan a model code); recordings stay on the phone"],["new","Record & replay: drag the bar to jump anywhere (also before Play or while paused); a lane for each channel shows when it moves"]]},
    {b:207,items:[["fix","Landscape dashboard: camera, XY pad, crossfader, ramp and timeline keep a usable minimum size"],["better","Crossfader and Switch are added full width by default, so their labels fit"],["fix","Sliders show at once after turning the phone (no 1 s blank)"],["fix","Button mapping: Play / stop replay is named correctly; a job for a hub you removed is kept and comes back with the hub"],["better","Faster and lighter: the frame-rate check runs only 10 s after the Dashboard opens; fewer timers; smaller app files in the APK"],["better","Old unused code removed (focus mode, old settings, unused styles)"]]},
    {b:206,items:[["fix","Landscape dashboard bar: Edit, Blocks, Reset and Back are icons, so the model name and the lock always fit beside the record time"],["fix","A paused replay shows a strip on Drive with Resume and Stop (the board was locked with no reason shown)"],["fix","Model cards: the star and the ⋯ button no longer overlap on small phones"],["fix","Bigger touch targets: drive modes, model colours, Show more, diagnostics sections"],["fix","Hub pill with several hubs says Active instead of a cut-off Hub ..."],["better","Sequences: tidier spacing and a name placeholder"],["fix","A quick button for a recording works while a replay is paused"],["fix","Gamepad and voice start recording only on the Drive dashboard"]]},
    {b:205,items:[["better","The Drive record button in portrait looks and works like the landscape one (ring, red light that pulses, time)"],["better","Recording starts and stops only from the Drive dashboard; Record & replay plays, pauses, stops and rewinds"],["better","Record & replay redone: time and progress bar, round play/pause/stop/rewind/loop buttons, Edit recording in labelled parts"],["better","The Undo bar after a delete counts down (also with phone animations off)"]]},
    {b:204,items:[["better","Slider ticks moved into each slider widget's settings (Slider ticks and Tick strength); the Settings rows are gone"],["better","Battery saver row is one line"]]},
    {b:203,items:[["new","Hubs & names: Identify blinks the light ports of one hub 3 times, so you can tell the hubs apart"],["new","Undo for 6 sec after deleting a model, a recording or a sequence"],["new","When the hub link drops, the app tries again up to 5 times with a countdown on Home (motors stay at 0); Stop trying ends it"],["new","Slider ticks: the phone gives a short tick as a control you drag passes 0, 50 and 100 (Settings › Sound & connection)"],["new","Battery saver when idle: after 5 sec with every output at 0 the radio advertises less often; the first touch brings full rate back (off by default)"],["new","Press and hold a widget title on the board to see its port, hub, type, output, curve and max"],["fix","The old lost-link banner showed \\u00b7 instead of a dot"]]},
    {b:202,items:[["better","Record & replay and Sequences no longer have a first-time screen: their controls always show, and opening Sequences with none makes the first one"]]},
    {b:201,items:[["better","Drive tools are a list. Record opens Record & replay and starts recording, Tilt steer opens Tilt steering, Sequences opens Sequences (making the first one if needed)"],["better","Sideways dashboard is always automatic: the checkbox is gone, and Edit board hides while the board is locked"],["better","Connect strip says 2 sec"]]},
    {b:200,items:[["better","Drive tools: Record starts and stops recording right on the Drive screen, Tilt steer turns on in place, and Sequences opens the editor straight away when there are none; a small corner button opens each page"],["better","Templates and New dashboard are one page: pick a name, a template or Copy this model, and switch on Open sideways to arrange; the yellow (+) and New model both open it, and the template strip under Models is gone"],["better","Gamepad and Feedback sections have icons"],["fix","Model thumbnails had a stray frame on their corners"],["fix","Model cards: the ••• button sits on the picture so the text no longer runs under Backup; the Connect strip keeps 2 s on one line"]]},
    {b:199,items:[["new","Home shows a Connect strip when no hub is linked, and each port shows its part (Motor, Servo, Light) instead of a dash"],["better","Drive tools are a 3x2 grid with a Practice tile; Frames sent moved into Link diagnostics"],["better","Hubs & names: one card per hub with its name, module and type"],["better","Gamepad page has four tabs: Sticks, Buttons, Triggers and Feedback"],["better","Models: the menu dot no longer covers the text, Backup links to Settings, and Delete sits in a Danger zone (Duplicate this model stays)"],["better","Record & replay and Quick actions have clear first-time screens with buttons"],["better","Tests tabs are tiles that show each test state; Battery shows a phone gauge"],["better","Link diagnostics opens with three key numbers; all readings fold away"],["better","Limits use tap chips instead of drop-down lists; Display has a Dark / Light / Outdoor theme picker"],["better","Top pill says Tap to connect and shows link bars when a hub is live"]]},
    {b:198,items:[["better","Gamepad › Vibration is tidier: the events are a two-column checklist under Buzz on with short names, the controls fade while vibration is off, and Test vibration has its icon"]]},
    {b:197,items:[["better","Dial selectors show the hub they work on (Hub 1, Hub 2, Hub 3) next to their icon"]]},
    {b:196,items:[["better","Tidier styles: 175 style lines that were always overridden and 10 rules for parts that no longer exist are gone, and half of the forced (!important) rules with them; the app looks exactly the same"]]},
    {b:195,items:[["fix","Tests › Problems: a widget on a port that is not in use is hidden by the board, so it could not be found; the problem now offers Remove (the board undo can bring it back)"],["fix","Tests › Problems: a Ramp widget's ramp time is no longer taken for a channel"],["better","Tests › Problems: No controller found only shows for a controller you have used before"]]},
    {b:194,items:[["better","The app is English only: the language choice and all Malay text are gone (a smaller, faster app)"],["new","Tests › Problems: Check now looks through hubs, channels, gamepad and board offline, with Fix or a way to the right page; it also runs when the hubs connect"],["new","Voice commands (Settings › Voice): tap the mic beside Rec and say stop, forward, back, faster, slower, left, right, straight, lights on/off, eco, normal, sport, record, replay or run <name>"]]},
    {b:193,items:[["new","Gamepad: a light channel shows a bulb in its mapping row, and a note under Feel the speed says light channels do not vibrate"],["new","Gamepad: Copy from another model copies all buttons, types, L1 shortcuts, sticks and ramps"],["new","Gamepad: a pressed button shows its live power under its row (with hub 4.0 power steps 1-7)"],["new","Gamepad: Ramp down eases held buttons and sticks back to 0 when let go (off by default)"],["new","Gamepad: a hub 4.0 channel whose Max power is under 100% is flagged (it never reaches step 7), with a Fix button"],["new","Gamepad: the D-pad drives the board D-pad widget for any direction that has no job of its own"]]},
    {b:192,items:[["better","Gamepad page: pressing any button on the controller moves the yellow highlight to its row in Button mapping (before, only the D-pad did)"]]},
    {b:190,items:[["fix","Gamepad: a held D-pad no longer lets go early when Android cancels its D-pad keys while the hat still holds the press"],["new","Gamepad: the first presses of each D-pad direction go to the connection log, with how long they were held and where they came from"]]},
    {b:189,items:[["better","Gamepad: a held button or a pushed stick now ramps the output up from 0 to 100% (Ramp up, 1.0 s by default, 0 = straight to full)"],["fix","Gamepad: Feel the speed rumble and Light bar by power now work with or without a hub linked; the rumble grows from nothing to the set strength, and the light goes green, yellow, red"],["better","Gamepad: the white flash and rumble on every press from build 188 are gone; the power feedback replaces them"]]},
    {b:188,items:[["new","Gamepad: every mapped button gives a short rumble and a white light bar flash when pressed, so you can check the mapping without a hub (Vibration › Button press, Light bar › White flash)"]]},
    {b:187,items:[["fix","Gamepad picture: tapping a button or its + now unfolds Button mapping and opens that button's list of jobs (before, nothing showed while the section was folded)"],["fix","Gamepad: D-pad keys a controller sends as keys now reach the mapping, and no longer move the page focus"]]},
    {b:186,items:[["fix","Gamepad: each dial selector on the board has its own buttons (previous, next, on/off); before, only the first one worked"],["new","Gamepad: a button can flip each switch (A / B) on the board"],["fix","Gamepad: on/off on a motor channel no longer turns it into a light"],["fix","Gamepad: the mapping list follows board changes and the language"],["fix","Gamepad: the sticks now drive XY pads on the board (left stick the first, right stick the second), shaped by each pad and joystick's own tuning"],["fix","Gamepad: a D-pad that Android sends as hat axes now works for mapped buttons and L1 shortcuts"]]},
    {b:185,items:[["better","Landscape bar: the Record icon now sits next to the hub pill, and the menu sits next to the lock"]]},
    {b:184,items:[["better","Landscape bar: Cruise and Focus mode made way for a Record icon between the menu and the lock (tap to record, tap again to stop; the time shows while it records)"]]},
    {b:183,items:[["better","Top bar: phone and DS4 battery with their own icons, stacked to the right so the hub status is not cut short"]]},
    {b:182,items:[["fix","DS4 battery now shows in the top bar of the app (next to the phone battery)"]]},
    {b:181,items:[["fix","DS4 battery: when the controller itself does not report it, the level Android's Bluetooth keeps is used; the log says why if neither has it"],["fix","Gamepad page: the support chips no longer break across lines"],["better","Gamepad page: every fold-out section is now the same framed box"]]},
    {b:180,items:[["new","DS4 battery: the controller's charge shows in the top bar, with a warning at 15%"],["new","L1 shortcuts: hold L1 and press another button to run a sequence, change model or drive mode, stop all or record"],["new","Vibration: a short pulse when E-Stop is released"],["new","Light bar: slow yellow blink when the controller battery is at 20% or less"]]},
    {b:179,items:[["new","Gamepad: Feel the speed, a soft rumble that grows with motor power"],["new","Gamepad: tilt the PS4 / PS5 controller to steer a channel, with its own full-turn angle"],["new","Light bar: By power (green, yellow, red as the motors work harder) and By model (each model its own colour)"],["new","Vibration: a short triple pulse when the hub signal gets weak"],["better","Connection log: the controller is logged once when it changes, without repeats"]]},
    {b:178,items:[["fix","Vibration and light bar: phones that show a PS4 controller as one device named \"Wireless Controller Touchpad\" are now recognised"]]},
    {b:177,items:[["fix","Gamepad: the touchpad now gives only its click (with an optional double click), so the sticks, D-pad and buttons keep working; swipes and the touchpad stick are gone"],["fix","Light bar and vibration: the controller is found more reliably, and the connection log lists the phone's input devices to check"]]},
    {b:176,items:[["fix","Gamepad: with the touchpad on, the sticks, D-pad, L1 and L2 work again (the touchpad no longer takes over the controller)"],["better","Touchpad: swipes are read from the movement and a stroke ends when it pauses; one click waits a moment in case a double click follows"],["fix","Light bar: the colour is sent again after every change, and the connection log shows what the controller's lights report"]]},
    {b:175,items:[["new","Gamepad: the controller can vibrate for E-Stop, a lost hub, a drive mode change, recording and a finished sequence, with your own strength"],["new","Gamepad: the PS4 / PS5 light bar follows the drive mode or one colour, flashes red during E-Stop and turns yellow when the phone battery is low (Android 12+)"],["new","Gamepad: touchpad click, swipes and double tap as shortcuts, or the touchpad as a third stick"],["better","Faster start: the app's code is compacted in the build and only the last 10 builds stay in What's new"],["better","Battery: the screen stays on only while a hub is linked (and 2 minutes after)"]]},
    {b:173,items:[["fix","A 4.0 hub has four ports: the Tests page, wiring check, power budget and Drive reminder no longer count E and F on it"]]},
    {b:172,items:[["new","Tests: Calibration, Hub wiring check and Battery are now three tabs of one page, opened from Home"],["new","Run all tests: the wiring check runs first, then calibration starts straight after"],["better","The Hub wiring tab shows each hub's ports with their parts and checks every hub at once; the Battery tab adds the phone battery"],["new","Calibration tests servos: left, centre and right, then you nudge the centre until the wheels point straight"],["new","Quiet mode runs every test at 30% at most, so the model does not jump off the table"],["new","Blink all lights: every light channel blinks together three times to check the light wiring"],["new","The calibration summary can be shared as a picture; after Run all tests it also shows the wiring result"],["new","Drive shows a reminder until the model has been calibrated and its ports are set; × hides it for that model"]]},
    {b:171,items:[["fix","Calibration: the Start button sits at the end of the card again instead of floating over the checks; the channel summary stays on one line"]]},
    {b:170,items:[["better","Calibration is tidier: the card shows only the picked channels; Change opens a sheet grouped by hub, each hub with its own All"],["better","Calibration: status sits at the top, the extra checks are one row of chips, and Start stays in view above the bottom bar"]]},
    {b:169,items:[["new","Calibration: pick which channels to test with chips, and choose a run time of 1, 1.5 or 3 seconds"],["new","Calibration can find each motor's start power: the power rises slowly and you tap It moves!"],["new","Calibration can test reverse too, and Too fast lowers that channel's reverse limit"],["new","Run straight: both wheels run together and you tap the side the model pulls towards to set the trim"],["better","Light channels are tested with on and three blinks instead of a direction question"],["better","Calibration ends with a summary of every change, with Save or Undo all, and shows its status as a coloured chip"]]},
    {b:168,items:[["fix","Sequence editor: the channel library scrolls with your finger again (up and down in landscape, sideways when upright); tap a channel to add a block, hold it to pick it up and drop it on a track"]]},
    {b:167,items:[["new","Sequence editor redesigned: a track for each channel on a time ruler, the library on the left and an inspector on the right. Blocks are placed in time: drag to move, drag the ends to change the length, hold to copy; blocks on different tracks run together"],["new","Inspector: power or brightness, start and length in 0.1 s steps, soft or slow ease in and out, light blink or pulse, change channel, copy, delete"],["new","Play from the yellow line, Pause and Stop; running blocks glow and the inspector shows each channel live. Tap or drag the ruler to move the yellow line, also while playing"],["new","Repeat zone (2×, 3×, 5× or 10×) with draggable edges, named markers, Insert 1 s, zoom buttons and two-finger zoom"],["new","Record & replay › Edit as a sequence turns a recording into blocks you can change"],["better","Your sequences are moved to tracks automatically with the same timing; a repeat becomes the repeat zone. Quick action buttons keep working"]]},
    {b:165,items:[["fix","Block editor: the top bar always fits: Repeat and Speed are short chips (icon + value), and on narrower screens the view switch and Loop show only their icons; on a phone held upright the bar has two tidy rows"],["fix","Block editor: the \"Drag a block\" hint wraps instead of running off the screen"],["fix","New dashboard: the sheet never gets wider than the screen, and the Copy this board picture no longer draws widgets on top of each other"]]},
    {b:164,items:[["new","New Practice view widget: the practice model on the board, the same size as the camera (Add › Meters). With it on the board, the separate Practice card hides"],["better","Dashboard › ••• › Template: new Arrange my widgets row (Controls at the sides, Meters on top, Even grid) moves the widgets you have into place in one tap; Back undoes it"],["better","Settings is shorter: Experience now opens Display and Sound & connection pages; search still finds every option"],["better","Guided tour updated for the new layout: Connect hub at the top, your model card, drive modes (hold to change) and arranging the dashboard"],["better","Faster start: no full-page layout while the app starts; unused code and styles removed"]]},
    {b:163,items:[["better","Drive modes: hold Eco, Normal or Sport (on Drive or in Model settings) to change its power and smoothing right there"],["better","The first profile button in Limits now says Eco (was Kid); new installs start with Normal at 85%"],["better","Camera: no more \"undefined\" label when the camera widget has no channel; \"No camera found\" has an icon"],["better","Light theme: disabled buttons and Hub tools icons are darker and easier to see"],["better","Board lock, camera buttons and widget edit buttons use Lucide icons too"]]}
  ];
  function appInfo(){var o=null;try{o=NB&&NB.appInfo?JSON.parse(NB.appInfo()||'{}'):null}catch(_){o=null}
    if(!o||!(o.build>0)) o={name:'1.4',build:CHANGES[0].b,date:'',web:!NB||!NB.appInfo};return o}
  var WN_TAG={new:'NEW',better:'IMPROVED',fix:'FIXED'};
  function wnShow(upd){
    try{localStorage.setItem('mk6wnSeen',String(CHANGES[0].b))}catch(_){}if(window.mk6SetSum) setTimeout(window.mk6SetSum,0);
    var old=document.getElementById('wnSheet');if(old) old.remove();
    var ai=appInfo(), ov=document.createElement('div');ov.id='wnSheet';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox wn';bx.setAttribute('role','dialog');bx.setAttribute('aria-modal','true');ov.appendChild(bx);
    function mk(tag,txt,cls){var e=document.createElement(tag);if(txt!=null) e.textContent=txt;if(cls) e.className=cls;return e}
    bx.appendChild(mk('h3',upd?'Update available':'What\'s new'));
    bx.appendChild(mk('p',upd?('Build '+upd.build+' is ready. You have build '+ai.build+'.'):('Version '+ai.name+' · build '+ai.build+(ai.date?' · '+ai.date:'')),'wn-sub'));
    CHANGES.slice(0,upd?1:4).forEach(function(c){
      if(upd&&c.b<=ai.build) return;
      bx.appendChild(mk('div','Build '+c.b,'wn-b'));
      var ul=mk('ul');c.items.forEach(function(x){var li=mk('li');li.appendChild(mk('span',WN_TAG[x[0]],'wn-t '+x[0]));li.appendChild(mk('span',x[1]));ul.appendChild(li)});bx.appendChild(ul);
    });
    if(upd&&upd.notes&&!/^Build \d+\. Open MK6 Console/.test(upd.notes)){var nt=mk('p',upd.notes.slice(0,600),'note');nt.style.whiteSpace='pre-line';bx.appendChild(nt)}
    var row=mk('div',null,'rec-row');
    if(upd){var dl=mk('button','Download','btn pri');dl.type='button';dl.addEventListener('click',function(){try{NB.openUrl(upd.apk||upd.page)}catch(_){}ov.remove()});row.appendChild(dl)}
    if(upd){var ok=mk('button','Later','btn');ok.type='button';ok.addEventListener('click',function(){ov.remove()});row.appendChild(ok)}
    winX(bx,function(){ov.remove()});
    bx.appendChild(row);
    ov.addEventListener('click',function(e){if(e.target===ov) ov.remove()});
    document.body.appendChild(ov);try{ok.focus()}catch(_){}
  }
  var UPD={busy:false,quiet:false,found:null};
  window.onUpdate=function(js){
    UPD.busy=false;var d={};try{d=JSON.parse(js)||{}}catch(_){d={error:'bad'}}
    var ai=appInfo(), m=/build (\d+)/i.exec(d.name||''), nb=m?+m[1]:0;
    store.prefs.upAt=Date.now();save();
    if(d.error||!nb){if(!UPD.quiet) toast(d.error==='net'?'Could not check for updates. Is the internet on?':/^http 40[34]/.test(d.error||'')?'No build has been published for updates yet.':'Could not check for updates. Try again later.');verPaint();return}
    if(nb>ai.build){UPD.found={build:nb,apk:d.apk||'',page:d.page||'',notes:d.notes||''};verPaint();if(!UPD.quiet) wnShow(UPD.found)}
    else{UPD.found=null;verPaint();if(!UPD.quiet) toast('You have the newest build.')}
  };
  function updCheck(quiet){
    if(!(NB&&NB.checkUpdate)){if(!quiet) toast('Update check works in the Android app.');return}
    if(UPD.busy) return;UPD.busy=true;UPD.quiet=!!quiet;if(!quiet) toast('Checking for updates…');
    try{NB.checkUpdate()}catch(_){UPD.busy=false}
  }
  function verPaint(){
    var ai=appInfo();v2T($('#sVer'),'MK6 Console '+ai.name+' · build '+ai.build+(ai.date?' · '+ai.date:''));
    var u=$('#sUpdV');if(u){v2T(u,UPD.found?('Build '+UPD.found.build+' available'):'');u.className=UPD.found?'on':''}
  }
  v2Click('#sNew',function(){wnShow(null)});
  v2Click('#sUpd',function(){if(UPD.found) wnShow(UPD.found);else updCheck(false)});
  (function(){
    verPaint();
    var ai=appInfo(), seen=store.prefs.wn||0;
    if(ai.build>seen){store.prefs.wn=ai.build;save();if(seen>0&&!ai.web) setTimeout(function(){if(!document.getElementById('gEdit')) wnShow(null)},1200)}
    // a quiet check at most once a day; it only shows a note in Settings
    if(NB&&NB.checkUpdate&&Date.now()-(store.prefs.upAt||0)>864e5) setTimeout(function(){updCheck(true)},4000);
  })();

  // ---- Share one model as a file; open a model file sent by a friend ----
  function v2SafeName(n){return (String(n||'model').replace(/[^A-Za-z0-9 ._()-]+/g,'_').trim().slice(0,40)||'model')+'.mk6.json'}
  v2Click('#mShare',function(){
    var p=activeProfile();if(!p) return;
    var json=JSON.stringify({app:'mk6console',version:3,share:1,profiles:[{name:p.name,label:p.label||'',cfg:p.cfg}]});
    var fn=v2SafeName(profLbl(p));
    if(NB&&NB.shareFile){try{NB.shareFile(fn,json,tr('Share model'));return}catch(_){}}
    try{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=fn;document.body.appendChild(a);a.click();
      setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);toast('Model saved as '+fn)}catch(_){toast('Could not share the model.')}
  });
  var v2Inbox=null;
  window.onSharedModel=function(text){
    var d=null;try{d=JSON.parse(text)}catch(_){}
    var list=d&&Array.isArray(d.profiles)?d.profiles:(d&&d.cfg?[d]:null);
    if(!list||!list.length){toast('That file is not an MK6 model.',3500);return}
    v2Inbox={text:text,name:String(list[0].name||'Model').slice(0,24),n:list.length};
    v2AlKey='';if(V2.v!=='home') v2Go('home');else v2Alerts();
  };
  v2Click('#sLight',function(){store.prefs.ui=store.prefs.ui==='light'?'dark':'light';save();v2Theme();});
  function v2Gfx(st){
    // 4 · no hub: dim the board widgets (not E-Stop / START-STOP); the top bar already shows the hub state (build 160: no extra strip)
    v2Tog(R2,'v2-nohub',st!=='on');v2Tog(R2,'v2-editing',!!bdEditing);
    var bg=$('#boardGrid');if(bg){for(var q=0;q<bg.children.length;q++){var c=bg.children[q];if(!c._es){c._es=1;if(c.querySelector('.dw-es')) c.classList.add('v2-es')}}}
    // 5 · empty states
    var noBd=C.layout==='board'&&!C.board.length&&!bdEditing;
    if(v2E.bd){if(v2E.bd.hidden===noBd) v2E.bd.hidden=!noBd;v2Tog($('#boardCard'),'v2-none',noBd)}
    // 6 · theme
    v2Theme();
  }
  uiEvery(function(){v2Paint();v2Live()},250);

  // ---- 6 · Landscape: driving only; Edit / Reset / Lock / Exit behind one "more" button ----
  (function(){
    var bar=$('#dashBar');if(!bar) return;
    var m=document.createElement('button');m.type='button';m.className='btn v2-dbmore';m.id='dbMore';m.setAttribute('aria-label','More');m.setAttribute('aria-expanded','false');m.innerHTML=v2Ic('more');
    m.addEventListener('click',function(){var o=!R2.classList.contains('v2-dbopen');R2.classList.toggle('v2-dbopen',o);m.setAttribute('aria-expanded',String(o))});
    bar.appendChild(m);
    var lk=$('#dbLock');if(lk) bar.appendChild(lk); // build 160: the lock sits to the right of more
  })();

  // =====================================================================================
  // ---- 3 · Drive mode on the Drive screen: Eco / Normal / Sport (= the three power profiles) ----
  (function(){
    var row=$('#dMode');if(!row) return;
    Array.prototype.forEach.call(row.querySelectorAll('[data-lp]'),function(b){b.addEventListener('click',function(){
      var p=$('#limP'+b.getAttribute('data-lp'));if(p){p.click();v2Mode(true)}
    })});
  })();
  function v2Mode(force){
    var lm=store.prefs.lim,row=$('#dMode');if(!row) return;
    if(v2Mode.last!==undefined&&v2Mode.last!==C.limit&&window.mk6PadEv) window.mk6PadEv('mode');v2Mode.last=C.limit;
    Array.prototype.forEach.call(row.querySelectorAll('[data-lp]'),function(b){var i=+b.getAttribute('data-lp');var on=C.limit===lm[i].l;if(b.getAttribute('aria-pressed')!==String(on)) b.setAttribute('aria-pressed',String(on));var sm=b.querySelector('.dm-p');if(sm) v2T(sm,lm[i].l+'%')});
  }

  // build 163: hold Eco / Normal / Sport (Drive row or Model settings) to change that mode's power and smoothing
  var MDN=['Eco','Normal','Sport'],mdPop=null;
  function mdClose(){if(mdPop){mdPop.remove();mdPop=null;document.removeEventListener('pointerdown',mdOut,true)}}
  function mdOut(e){if(mdPop&&!mdPop.contains(e.target)) mdClose()}
  function mdOpen(i,anchor){
    mdClose();var lm=store.prefs.lim[i],l=lm.l,r=lm.r;
    var p=document.createElement('div');p.className='md-pop';p.setAttribute('role','dialog');p.setAttribute('aria-label',MDN[i]);
    p.innerHTML='<div class="md-h"><b></b><output class="md-l"></output></div><input type="range" class="md-rl" min="10" max="100" step="5" aria-label="Power limit"><div class="md-h2"><span>Smoothing</span><output class="md-r"></output></div><input type="range" class="md-rr" min="0" max="100" step="5" aria-label="Smoothing"><div class="md-a"><button type="button" class="btn md-x">Cancel</button><button type="button" class="btn pri md-s">Save</button></div>';
    p.querySelector('b').textContent=MDN[i];
    var rl=p.querySelector('.md-rl'),rr=p.querySelector('.md-rr'),ol=p.querySelector('.md-l'),or=p.querySelector('.md-r');
    rl.value=l;rr.value=r;var sh=function(){ol.textContent=rl.value+'%';or.textContent=rr.value};sh();
    rl.addEventListener('input',sh);rr.addEventListener('input',sh);
    p.querySelector('.md-x').addEventListener('click',mdClose);
    p.querySelector('.md-s').addEventListener('click',function(){var was=C.limit===lm.l;store.prefs.lim[i]={l:+rl.value,r:+rr.value};
      if(was){C.limit=+rl.value;C.ramp=+rr.value;save();if(typeof syncSettings==='function') syncSettings()} else save();
      if(typeof syncLimSeg==='function') syncLimSeg();v2Mode(true);mdClose();toast(MDN[i]+' '+rl.value+'%')});
    document.body.appendChild(p);mdPop=p;
    var a=anchor.getBoundingClientRect(),w=Math.min(300,innerWidth-24);p.style.width=w+'px';
    p.style.left=Math.max(12,Math.min(innerWidth-w-12,a.left+a.width/2-w/2))+'px';
    var top=a.bottom+8;if(top+p.offsetHeight>innerHeight-12) top=Math.max(12,a.top-8-p.offsetHeight);p.style.top=top+'px';
    setTimeout(function(){document.addEventListener('pointerdown',mdOut,true)},0);
  }
  function mdHold(b,i){
    var t=null,fired=false,x0=0,y0=0;
    b.addEventListener('pointerdown',function(e){fired=false;x0=e.clientX;y0=e.clientY;clearTimeout(t);t=setTimeout(function(){fired=true;mk6Hap('drop');mdOpen(i,b)},500)});
    var cancel=function(){clearTimeout(t)};
    b.addEventListener('pointermove',function(e){if(Math.abs(e.clientX-x0)+Math.abs(e.clientY-y0)>10) cancel()});
    b.addEventListener('pointerup',cancel);b.addEventListener('pointercancel',cancel);b.addEventListener('pointerleave',cancel);
    b.addEventListener('contextmenu',function(e){e.preventDefault()});
    b.addEventListener('click',function(e){if(fired){fired=false;e.stopImmediatePropagation();e.preventDefault()}},true);
  }
  window.mk6ModeEdit=mdOpen;
  // build 164: summaries on the two Experience rows
  window.mk6SetSum=function(){
    var on=function(id){var b=$('#'+id);return b&&b.getAttribute('aria-checked')==='true'};
    var d=[on('sLight')?'Light theme':'Dark theme'];var tx=$('#sText small');if(tx&&tx.textContent) d.push(tx.textContent);
    v2T($('#sDispV'),d.join(' · '));
    v2T($('#sCtlV'),on('sFb')||on('sSnd')?'On':'Off');
    // build 227: last backup age, and a New badge on What's new after an update
    var bv=$('#sBkV');if(bv){var lb=store.prefs.lastBackup,dy=lb?Math.floor((Date.now()-lb)/864e5):-1;v2T(bv,lb?(dy<1?'Today':dy===1?'Yesterday':dy+' days ago'):'No backup yet');var bw=!lb||dy>7;if(bv.classList.contains('warn')!==bw) bv.classList.toggle('warn',bw)}
    var nv=$('#sNewV'),cb=CHANGES[0].b,sn=0;try{sn=+localStorage.getItem('mk6wnSeen')||0;if(!sn){sn=cb;localStorage.setItem('mk6wnSeen',String(cb))}}catch(_){}
    if(nv){var nw=sn<cb,ht=nw?'New · '+cb:'';if(nv.textContent!==ht) nv.textContent=ht;if(nv.classList.contains('wn-new')!==nw) nv.classList.toggle('wn-new',nw)}
  };
  // build 227: quick searches under the Settings search box
  (function(){var q=$('#setQuick'),inp=$('#setSearch');if(!q||!inp) return;
    q.addEventListener('click',function(e){var b=e.target.closest('button[data-q]');if(!b) return;inp.value=b.getAttribute('data-q');inp.dispatchEvent(new Event('input',{bubbles:true}));feedback('tap')});
    inp.addEventListener('input',function(){var h=!!inp.value.trim();if(q.hidden!==h) q.hidden=h})})();
  // build 227: Settings rows get coloured icon tiles like Home and Drive
  (function(){var K=['#EF9F27','#3b8fe0','#9b6cf0','#3fe0a6','#7c8698','#1D9E75','#E24B4A','#ffc400','#5aa9ff','#c78bff'],i=0;
    [].forEach.call(document.querySelectorAll('#scrSet .v2-li'),function(li){var ic=li.firstElementChild;if(!ic||ic.tagName.toLowerCase()!=='svg'||!ic.classList.contains('ic')) return;
      li.classList.add('ic-tile');li.style.setProperty('--k',K[i++%K.length])})})();
  [0,1,2].forEach(function(i){var b=$('#limP'+i);if(b) mdHold(b,i)});
  (function(){var row=$('#dMode');if(row) Array.prototype.forEach.call(row.querySelectorAll('[data-lp]'),function(b){mdHold(b,+b.getAttribute('data-lp'))})})();

  // ---- 5 · Play-time limit per day (parents: change it by holding the row for 2 s) ----
  var V2PLAYK='mk6play';
  function v2Today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
  (function(){try{var o=JSON.parse(localStorage.getItem(V2PLAYK)||'null');if(o&&o.d===v2Today()){PLAY.used=+o.used||0;PLAY.extra=!!o.extra}}catch(_){}})();
  function v2PlaySave(){try{localStorage.setItem(V2PLAYK,JSON.stringify({d:v2Today(),used:Math.round(PLAY.used),extra:PLAY.extra}))}catch(_){}}
  function v2PlayLeft(){var lim=store.prefs.playLim||0;return lim?((lim+(PLAY.extra?5:0))*60000-PLAY.used):Infinity}
  function v2Clock(ms){var s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
  var v2PlaySaveAt=0;
  function v2PlayTick(){
    var now=Date.now(), lim=store.prefs.playLim||0;
    if(!lim){PLAY.f=1;PLAY.end=0;PLAY.last=now;return}
    if(PLAY.d!==v2Today()){PLAY.d=v2Today();if(PLAY.dset){PLAY.used=0;PLAY.extra=false;PLAY.warned=false;PLAY.end=0}PLAY.dset=1}
    var live=!!S.connected&&!document.hidden;
    if(live&&PLAY.last) PLAY.used+=Math.min(1000,now-PLAY.last);
    PLAY.last=now;
    var left=v2PlayLeft();
    if(left<=120000&&left>0&&!PLAY.warned&&live){PLAY.warned=true;toast('2 minutes of play time left.',4000);feedback('warn')}
    if(left<=0){
      if(!PLAY.end){PLAY.end=now;toast('Play time is up. Motors are slowing down.',4000)}
      PLAY.f=Math.max(0,1-(now-PLAY.end)/3000);
      if(PLAY.f===0&&S.connected){v2Conn();v2AlKey=''}
    }else{PLAY.f=1;PLAY.end=0}
    if(now-v2PlaySaveAt>5000){v2PlaySaveAt=now;v2PlaySave()}
  }
  setInterval(v2PlayTick,100);
  function v2PlayHold(el,fn){
    var t=0;function up(){clearTimeout(t);t=0;el.classList.remove('holding')}
    el.addEventListener('pointerdown',function(){up();el.classList.add('holding');t=setTimeout(function(){t=0;el.classList.remove('holding');feedback('hold');fn()},2000)});
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){el.addEventListener(ev,function(){if(t) toast('Hold for 2 seconds to change (parents).',2500);up()})});
    el.addEventListener('click',function(e){e.preventDefault()});
  }
  (function(){var r=$('#sPlay');if(r) v2PlayHold(r,function(){(function(){
    var L=[0,10,20,30,45,60],i=L.indexOf(store.prefs.playLim||0);store.prefs.playLim=L[(i+1)%L.length];
    PLAY.used=0;PLAY.extra=false;PLAY.warned=false;PLAY.end=0;PLAY.f=1;v2PlaySave();save();v2Paint();
    toast(store.prefs.playLim?('Play time limit: '+store.prefs.playLim+' min a day.'):'Play time limit off.')})()})})();
  function v2PlayExtra(){if(PLAY.extra) return;PLAY.extra=true;PLAY.warned=false;PLAY.end=0;PLAY.f=1;v2PlaySave();v2AlKey='';toast('5 more minutes.')}

  v2Click('#sBb',function(){bbShow(0)});
  v2Click('#sLframe',function(){store.prefs.lframe=store.prefs.lframe===false;save();v2Paint()});

  // ---- 10 · Widget gallery: picture cards with categories instead of a list of names ----
  (function(){
    var box=document.querySelector('#bdEditor .bd-types');if(!box) return;
    var K={bdTPV:'pv',bdTS:'s',bdTJ:'j',bdTD:'d',bdTM:'m',bdTL:'l',bdTT:'t',bdTB:'b',bdTW:'w',bdTA:'a',bdTY:'y',bdTF:'f',bdTFN:'fn',bdTI:'i',bdTXmx:'xmx',bdTXeq:'xeq',bdTXts:'xts',bdTXgi:'xgi',bdTXlp:'xlp',bdTXtk:'xtk',bdTK:'k',bdTN:'n',bdTRS:'rs',bdTG:'g',bdTST:'st',bdTLV:'lv',bdTDP:'dp',bdTZ:'z',bdTE:'e',bdTPS:'ps',bdTXY:'xy',bdTCAM:'cam',bdTXF:'xf',bdTRO:'ro',bdTAX:'ax',bdTSW:'sw',bdTTL:'tl'};
    var CAT={drive:['s','j','d','m','st','dp','n','g','lv','rs','y','xy','xf','tl','sw'],light:['l','t','b','w'],meter:['cam','pv','f','fn','i','k','z','ro','ax'],led:['xmx','xeq','xts','xgi','xlp','xtk'],safe:['e','ps','a']};
    box.classList.add('v2-gal2');
    Array.prototype.forEach.call(box.querySelectorAll('button'),function(b){
      var k=K[b.id];if(!k) return;b.setAttribute('data-cat',Object.keys(CAT).filter(function(c){return CAT[c].indexOf(k)>=0})[0]||'drive');
      var lb=document.createElement('span');lb.className='gl';while(b.firstChild) lb.appendChild(b.firstChild);
      var th=document.createElement('span');th.className='gt';th.innerHTML=v2KindIcon(k);
      b.appendChild(th);b.appendChild(lb);
    });
    var tabs=document.createElement('div');tabs.className='v2-gtabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Widget type');
    [['all','All'],['drive','Drive'],['light','Lights & buttons'],['meter','Meters'],['led','LED'],['safe','Safety']].forEach(function(c,n){
      var t=document.createElement('button');t.type='button';t.className='btn';t.textContent=c[1];t.setAttribute('aria-pressed',String(n===0));
      t.addEventListener('click',function(){Array.prototype.forEach.call(tabs.children,function(x){x.setAttribute('aria-pressed',String(x===t))});
        Array.prototype.forEach.call(box.querySelectorAll('button[data-cat]'),function(b){b.hidden=c[0]!=='all'&&b.getAttribute('data-cat')!==c[0]})});
      tabs.appendChild(t);
    });
    box.parentNode.insertBefore(tabs,box);
  })();

  // gallery pictures: one clear drawing per widget type (48 × 24)
  function v2KindIcon(k){
    var Y='#ffd84a',D='#0b0d11',S='#4a5260',G='#1D9E75',O='#EF9F27',R='#E24B4A',o='';
    function kn(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#3a414d" stroke="#0d1015" stroke-width=".6"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*.45)+'" fill="'+Y+'"/>'}
    function ring(x,y,r,f,col){var n=12,s='';for(var q=0;q<n;q++){var a=(135+270*(q+.5)/n)*Math.PI/180,on=(q+.5)/n<=f;s+='<line x1="'+(x+(r-1.6)*Math.cos(a)).toFixed(1)+'" y1="'+(y+(r-1.6)*Math.sin(a)).toFixed(1)+'" x2="'+(x+r*Math.cos(a)).toFixed(1)+'" y2="'+(y+r*Math.sin(a)).toFixed(1)+'" stroke="'+(on?(col||G):'#3a414d')+'" stroke-width="1.6"/>'}return s}
    function pill(x,y,w,h,txt,f,c){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(h/2)+'" fill="'+(f||'#2a303b')+'" stroke="'+S+'" stroke-width=".4"/>'+(txt?'<text x="'+(x+w/2)+'" y="'+(y+h/2+1.6)+'" font-size="4.4" font-weight="900" text-anchor="middle" fill="'+(c||'#c5ccd6')+'">'+txt+'</text>':'')}
    switch(k){
      case 'xmx': (function(){var A=['00011000','00111100','01111110','11111111','00111100','00111100'];for(var r=0;r<6;r++)for(var q=0;q<8;q++)o+='<circle cx="'+(14.5+q*2.7)+'" cy="'+(5+r*2.8)+'" r="1.05" fill="'+(A[r][q]==='1'?Y:'#2a303b')+'"/>'})();break;
      case 'xeq': [7,4,2,9].forEach(function(v,j){for(var q=0;q<10;q++) o+='<rect x="'+(13+j*6)+'" y="'+(20.5-q*1.9)+'" width="4.4" height="1.3" fill="'+(q<v?(q>7?R:q>5?O:G):'#2a303b')+'"/>'});break;
      case 'xts': o='<path d="M15 7 l-7 5 7 5z" fill="#2a303b"/><path d="M33 7 l7 5 -7 5z" fill="'+O+'"/><circle cx="20" cy="12" r="1.3" fill="#2a303b"/><circle cx="24" cy="12" r="1.3" fill="'+O+'"/><circle cx="28" cy="12" r="1.3" fill="'+O+'"/>';break;
      case 'xgi': ['R','N','1','2','3'].forEach(function(t,j){o+='<rect x="'+(7+j*7)+'" y="5" width="6" height="10" rx="1.2" fill="'+(j===3?Y:'#1a1e25')+'"/><text x="'+(10+j*7)+'" y="12.6" font-size="5.5" font-weight="900" text-anchor="middle" fill="'+(j===3?'#1b1b1b':'#4a5260')+'">'+t+'</text>'});for(var q=0;q<7;q++) o+='<circle cx="'+(10+q*4.6)+'" cy="19" r="1" fill="'+(q<5?G:'#2a303b')+'"/>';break;
      case 'xlp': [[8,4,1],[25,4,1],[8,13,0],[25,13,1]].forEach(function(p){o+='<rect x="'+p[0]+'" y="'+p[1]+'" width="15" height="7" rx="2" fill="#1a1e25" stroke="'+S+'" stroke-width=".3"/><circle cx="'+(p[0]+3)+'" cy="'+(p[1]+3.5)+'" r="1.6" fill="'+(p[2]?Y:'#2a303b')+'"/>'});break;
      case 'xtk': o='<rect x="4" y="7" width="40" height="10" rx="2" fill="'+D+'" stroke="'+S+'" stroke-width=".4"/><text x="24" y="14.3" font-size="5.6" font-weight="900" text-anchor="middle" fill="'+Y+'" font-family="monospace">CRUISE 72%</text>';break;
      case 'fn': o='<circle cx="24" cy="13" r="10.5" fill="#07090c" stroke="#3a414d" stroke-width=".6"/>';(function(){for(var q=0;q<12;q++){var a0=(210-q*20)*Math.PI/180,a1=(210-q*20-15)*Math.PI/180,r=9;o+='<path d="M'+(24+r*Math.cos(a0)).toFixed(2)+' '+(13-r*Math.sin(a0)).toFixed(2)+'A'+r+' '+r+' 0 0 1 '+(24+r*Math.cos(a1)).toFixed(2)+' '+(13-r*Math.sin(a1)).toFixed(2)+'" fill="none" stroke-width="2" stroke="'+(q<6?G:q<8?O:q<9?R:'#2a303b')+'"/>'}})();o+='<line x1="24" y1="13" x2="29.5" y2="9" stroke="#e8e8ea" stroke-width="1.2" stroke-linecap="round"/><circle cx="24" cy="13" r="1.6" fill="#2a303b" stroke="#e8e8ea" stroke-width=".5"/>';break;
      case 's': o='<rect x="22.5" y="2" width="3" height="20" rx="1.5" fill="#3a414d"/>'+kn(24,10,3.6);break;
      case 'j': o='<circle cx="24" cy="12" r="10" fill="'+D+'" stroke="'+S+'" stroke-width=".5"/>'+kn(27,9,3.8);break;
      case 'd': o='<circle cx="13" cy="12" r="9" fill="'+D+'" stroke="'+S+'" stroke-width=".5"/>'+kn(13,12,3.2)+'<circle cx="35" cy="12" r="9" fill="'+D+'" stroke="'+S+'" stroke-width=".5"/>'+kn(35,12,3.2);break;
      case 'm': o='<rect x="15" y="2" width="3" height="20" rx="1.5" fill="#3a414d"/>'+kn(16.5,9,3)+'<rect x="30" y="2" width="3" height="20" rx="1.5" fill="#3a414d"/>'+kn(31.5,15,3);break;
      case 'l': o=pill(8,7,32,10,'',null)+'<circle cx="14" cy="12" r="3.4" fill="'+R+'"/>'+'<text x="27" y="13.6" font-size="4.4" font-weight="900" text-anchor="middle" fill="#c5ccd6">OFF</text>';break;
      case 't': o=pill(12,7,24,10,'','#ffc400')+'<circle cx="31" cy="12" r="3.6" fill="#1b1b1b"/>';break;
      case 'b': o=pill(8,6,32,12,'TURBO');break;
      case 'w': o=pill(4,7,12,10,'◀')+pill(18,7,12,10,'■','#ffc400','#c00')+pill(32,7,12,10,'▶');break;
      case 'a': o='<circle cx="24" cy="12" r="8.5" fill="none" stroke="'+S+'" stroke-width="1.2"/><path d="M24 7v5l3.4 2" stroke="'+Y+'" stroke-width="1.4" fill="none" stroke-linecap="round"/>';break;
      case 'y': o='<path d="M8 20 L20 20 L34 5 L40 5" stroke="'+Y+'" stroke-width="1.6" fill="none"/>';break;
      case 'f': o=ring(24,14,10,.62);break;
      case 'i': for(var q=0;q<8;q++) o+='<rect x="'+(10+q*3.8)+'" y="5" width="2.6" height="14" rx=".6" fill="'+(q<4?G:q<6?O:q<7?R:'#3a414d')+'"/>';break;
      case 'k': o='<rect x="6" y="3" width="36" height="18" rx="2" fill="'+D+'" stroke="'+S+'" stroke-width=".4"/><polyline points="7,15 13,15 17,8 22,17 27,6 32,12 41,12" fill="none" stroke="'+G+'" stroke-width="1.1"/>';break;
      case 'n': o=ring(24,12,9,.55,Y)+kn(24,12,5.5);break;
      case 'rs': o=ring(24,12,9,1,'#3a414d')+'<circle cx="24" cy="12" r="5.5" fill="#3a414d"/><line x1="24" y1="12" x2="27.5" y2="8" stroke="'+Y+'" stroke-width="1.4"/>';for(var q2=0;q2<6;q2++){var a2=(210+q2*24)*Math.PI/180;o+='<circle cx="'+(24+11.5*Math.cos(a2)).toFixed(1)+'" cy="'+(12+11.5*Math.sin(a2)).toFixed(1)+'" r=".9" fill="'+(q2===2?Y:'#6b7280')+'"/>'}break;
      case 'g': o='<text x="24" y="16" font-size="12" font-weight="900" text-anchor="middle" fill="'+Y+'">D</text>'+pill(6,8,8,8,'R')+pill(34,8,8,8,'3');break;
      case 'st': o='<circle cx="24" cy="12" r="9" fill="none" stroke="#6b7280" stroke-width="2.4"/><circle cx="24" cy="12" r="2.6" fill="'+Y+'"/><path d="M15.2 12h6.2M26.6 12h6.2M24 14.6v6" stroke="#6b7280" stroke-width="2"/>';break;
      case 'lv': o='<rect x="22.5" y="3" width="3" height="18" rx="1.5" fill="#3a414d"/><text x="31" y="7" font-size="4" fill="#8a93a0">1</text><text x="31" y="13" font-size="4" fill="#8a93a0">N</text><text x="31" y="19" font-size="4" fill="#8a93a0">R</text>'+kn(24,9,3.2);break;
      case 'dp': o='<path d="M20 3h8v6h6v8h-6v6h-8v-6h-6V9h6z" fill="#2a303b" stroke="'+S+'" stroke-width=".5"/><path d="M24 5l2 3h-4z" fill="'+Y+'"/>';break;
      case 'cam': o='<rect x="8" y="3" width="32" height="18" rx="3" fill="'+D+'" stroke="'+S+'" stroke-width=".5"/><path d="M14 21 Q16 14 21 10M34 21 Q32 14 27 10" stroke="#ffd84a" stroke-width=".8" fill="none"/><circle cx="24" cy="9" r="1.6" fill="none" stroke="#ffd84a" stroke-width=".5"/><circle cx="12" cy="6.5" r="1.3" fill="#E24B4A"/>';break;
      case 'xy': o='<rect x="14" y="2" width="20" height="20" rx="3" fill="'+D+'" stroke="'+S+'" stroke-width=".5"/><path d="M24 4v16M16 12h16" stroke="#2a303b" stroke-width=".5"/>'+kn(29,8,3.4);break;
      case 'xf': o='<rect x="5" y="4" width="4" height="16" rx="1" fill="#2a303b"/><rect x="5" y="10" width="4" height="10" rx="1" fill="'+G+'"/><rect x="39" y="4" width="4" height="16" rx="1" fill="#2a303b"/><rect x="39" y="13" width="4" height="7" rx="1" fill="'+G+'"/><rect x="12" y="10" width="24" height="5" rx="2.5" fill="'+D+'" stroke="'+S+'" stroke-width=".4"/>'+kn(20,12.5,3.4);break;
      case 'tl': o='<rect x="4" y="3" width="40" height="18" rx="3" fill="'+D+'" stroke="'+S+'" stroke-width=".5"/><path d="M7 15 C12 15 12 7 18 7 S24 13 30 13 S36 6 41 6" fill="none" stroke="'+Y+'" stroke-width="1.3"/><path d="M7 18 C14 18 16 11 24 11 S34 17 41 17" fill="none" stroke="#4DA3E0" stroke-width="1.1"/><path d="M21 4v16" stroke="#fff" stroke-width=".7"/>';break;
      case 'sw': o=ring(24,12,10,.35,Y)+'<rect x="20.5" y="9" width="7" height="8" rx="1.5" fill="'+Y+'"/><rect x="23" y="2.5" width="2" height="8" rx=".8" fill="'+Y+'" transform="rotate(35 24 13)"/>';break;
      case 'ax': o='<circle cx="24" cy="10.5" r="8.5" fill="#4a4e54" stroke="#0b0b0b" stroke-width=".7"/>';[[0,-4],[4,0],[0,4],[-4,0]].forEach(function(q){o+='<circle cx="'+(24+q[0])+'" cy="'+(10.5+q[1])+'" r="1.6" fill="#16181b" stroke="#c9ced6" stroke-width=".5"/>'});o+='<circle cx="24" cy="10.5" r="1.9" fill="#95571E"/><rect x="23.5" y="9.2" width="1" height="2.6" fill="#1b1208"/><rect x="22.7" y="10" width="2.6" height="1" fill="#1b1208"/>';for(var ax=0;ax<8;ax++) o+='<rect x="'+(14.4+ax*2.5+(ax>3?.6:0))+'" y="20.4" width="1.8" height="2.4" rx=".4" fill="'+(ax>3&&ax<7?(ax>5?PAL.o:PAL.g):'#2e3540')+'"/>';break;
      case 'ro': o='<circle cx="24" cy="12" r="10.5" fill="'+D+'" stroke="'+S+'" stroke-width=".6"/>';[0,120,240].forEach(function(a){o+='<path d="M24 12 L22.6 3.5 Q24 2.4 25.4 3.5Z" fill="#c9ced6" transform="rotate('+a+' 24 12)"/>'});o+='<circle cx="24" cy="12" r="2" fill="'+Y+'"/>';break;
      case 'pv': o='<rect x="6" y="3" width="36" height="18" rx="3" fill="#0b0d11" stroke="#5a6270"/><path d="M14 17q6-10 14-6" fill="none" stroke="#ffd84a" stroke-width="1" stroke-dasharray="1.5 2"/><rect x="27" y="7" width="9" height="5" rx="1.5" fill="#ffc400" transform="rotate(-20 31 9)"/>';break;
      case 'z': o='<text x="24" y="15.5" font-size="8.5" font-weight="900" text-anchor="middle" fill="#e8e8ea">12:30</text>';break;
      case 'e': o='<circle cx="24" cy="12" r="9" fill="'+R+'"/><text x="24" y="13.6" font-size="4.4" font-weight="900" text-anchor="middle" fill="#fff">STOP</text>';break;
      case 'ps': o=ring(24,12,10,1,Y)+'<circle cx="24" cy="12" r="6.5" fill="#2a303b" stroke="'+Y+'" stroke-width=".6"/><text x="24" y="13.4" font-size="3.6" font-weight="900" text-anchor="middle" fill="#fff">START</text>';break;
    }
    return '<svg viewBox="0 0 48 24" aria-hidden="true">'+o+'</svg>';
  }
  // ---- 4 · Gamepad pictures (PS4 renders): front for the face buttons, back for L1/R1 and L2/R2 ----
  // render pixels: [x, y, hotspot radius, chip side (-1 left, 1 right, 2 below), chip y]
  // face buttons sit on the black centre dot of each cap in the render; D-pad keys on the middle of each key face
  var GPF={0:[765,216,32,1,226],1:[836,148,32,1,140],2:[691,147,32,1,312],3:[762,82,32,1,56],10:[304,262,52,2,668],11:[604,262,52,2,668],12:[161,96,30,-1,56],13:[158,195,30,-1,226],14:[107,141,30,-1,140],15:[211,141,30,-1,312]};
  var GPB={5:[130,296,30,-1,250],4:[742,296,30,1,250]}, GPT={7:[128,385],6:[743,385]};
  var GPSYM={0:'crs',1:'cir',2:'sq',3:'tri'}, GPSC={tri:'#4fd6a2',cir:'#ff6f73',crs:'#76a6ff',sq:'#ef8fd8'};
  function gpShort(a){if(!a) return '';var c0=a.charAt(0),i=+a.slice(1);
    if(a==='z') return tr2('Stop all');if(a==='R') return tr2('Record');if(a==='P') return tr2('Play');var dq=/^r([png])(?::(\d))?$/.exec(a);if(dq){var dn_=dq[2]?' '+(+dq[2]+1):'';return dq[1]==='p'?tr2('Dial')+dn_+' −':dq[1]==='n'?tr2('Dial')+dn_+' +':tr2('Dial')+dn_+' '+tr2('on/off')}
    if(a.indexOf('w:')===0) return tr2('Switch')+' '+(+a.slice(2)+1);
    if(a.indexOf('s:')===0){var q=C.seq.filter(function(x){return x.id===a.slice(2)})[0];return '▶ '+(q?q.name:'').slice(0,12)}
    if(!C.ch[i]) return '';var t=tagOf(i);return c0==='l'?t+' '+tr2(C.ch[i].kind==='light'?'light':'on/off'):c0==='t'?t+' '+tr2('Turbo'):c0==='f'?t+' ▲':c0==='r'?t+' ▼':''}
  function gpSym(t,x,y,c){var a=' fill="none" stroke="'+c+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"',z=11;
    // triangle drawn around its centroid, so the centre dot sits in the middle of it
    if(t==='tri') return '<path d="M'+x+' '+(y-12)+' L'+(x+12)+' '+(y+6)+' L'+(x-12)+' '+(y+6)+' Z"'+a+'/>';
    if(t==='cir') return '<circle cx="'+x+'" cy="'+y+'" r="'+z+'"'+a+'/>';
    if(t==='crs') return '<path d="M'+(x-9)+' '+(y-9)+' L'+(x+9)+' '+(y+9)+' M'+(x+9)+' '+(y-9)+' L'+(x-9)+' '+(y+9)+'"'+a+'/>';
    return '<rect x="'+(x-9)+'" y="'+(y-9)+'" width="18" height="18" rx="2"'+a+'/>'}
  function gpChip(tx,ty,txt,fixed,sel,k){var w=Math.max(84,txt.length*17.5+40);
    return '<g class="chip"'+(k!=null?' data-b="'+k+'"':'')+'><rect x="'+(tx-w/2).toFixed(0)+'" y="'+(ty-25)+'" width="'+w.toFixed(0)+'" height="50" rx="25" fill="'+(sel?'#ffd84a':'#12151b')+'" stroke="'+(fixed?'#E24B4A':'#ffd84a')+'" stroke-width="2.5"/><text x="'+tx+'" y="'+(ty+10)+'" font-size="31" font-weight="600" text-anchor="middle" fill="'+(sel?'#2a1c00':fixed?'#ff8a88':'#ffd84a')+'">'+wesc(txt)+'</text></g>'}
  function gpChipX(side,w,x){return side<0?-196+w/2:side>0?1119-w/2:x}
  var GPSEL=-1;
  function v2GpDraw(){
    var host=$('#gpPic'),host2=$('#gpPic2');if(!host) return;var m=C.pad.map||{};
    var o='<svg viewBox="-200 -70 1323 850" aria-hidden="true"><defs><filter id="gpSh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000" flood-opacity=".75"/></filter></defs>';
    o+='<radialGradient id="gpGl" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#7cc4ff" stop-opacity=".85"/><stop offset=".45" stop-color="#3b9cff" stop-opacity=".35"/><stop offset="1" stop-color="#3b9cff" stop-opacity="0"/></radialGradient><ellipse id="gpGlow" cx="462" cy="22" rx="330" ry="80" fill="url(#gpGl)" opacity="0" style="transition:opacity .3s"/>';
    o+='<image href="img/ds4-front.webp" x="0" y="0" width="923" height="612" filter="url(#gpSh)"/>';
    Object.keys(GPSYM).forEach(function(b){var p=GPF[b];o+=gpSym(GPSYM[b],p[0],p[1],GPSC[GPSYM[b]])});
    var lines='',chips='';
    // fixed safety buttons
    [[8,271,60,'E-Stop'],[9,652,60,tr2('Release')]].forEach(function(q){var w=Math.max(84,q[3].length*17.5+40),tx=q[0]===8?q[1]-150:q[1]+150;
      lines+='<path d="M'+q[1]+' '+q[2]+' L'+tx+' -24" stroke="#5a6376" stroke-width="2" stroke-dasharray="5 5" fill="none"/>';chips+=gpChip(tx,-30,q[3],true,false)});
    var MTS={t:' · TOG',p:' · PP',a:' · ACC'};
    Object.keys(GPF).forEach(function(b){var p=GPF[b],sel=+b===GPSEL,t=gpShort(m[b]);if(t&&C.pad.mt&&C.pad.mt[b]) t+=MTS[C.pad.mt[b]];
      o+='<g class="gp-b'+(sel?' sel':'')+'" data-b="'+b+'"><circle class="rg" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p[2]+3)+'"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p[2]+12)+'" fill="transparent"/></g>';
      if(!t&&!sel) return;t=t||'+';var w=Math.max(84,t.length*17.5+40),tx=p[3]===2?(+b===10?p[0]-110:p[0]+110):gpChipX(p[3],w,p[0]),ty=p[4],ax=p[3]===2?tx:p[3]<0?tx+w/2:tx-w/2,ay=p[3]===2?ty-25:ty;
      lines+='<path d="M'+p[0]+' '+p[1]+' L'+ax+' '+ay+'" stroke="'+(sel?'#ffd84a':'#5a6376')+'" stroke-width="'+(sel?3:2)+'" fill="none"'+(sel?'':' stroke-dasharray="5 5"')+'/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="5" fill="'+(sel?'#ffd84a':'#8a93a0')+'"/>';
      chips+=gpChip(tx,ty,t,false,sel,b)});
    stickLabelsPaint();
    // what each stick drives, in chips under the sticks
    [[0,304,262,200],[1,604,262,710]].forEach(function(q){var t=stickLabel(q[0]);if(!t) return;var w=Math.max(84,t.length*17.5+40),ty=748;
      lines+='<path d="M'+q[1]+' '+(q[2]+40)+' L'+q[3]+' '+(ty-25)+'" stroke="#5a6376" stroke-width="2" stroke-dasharray="5 5" fill="none"/>';
      chips+=gpChip(q[3],ty,(q[0]?'R ':'L ')+t,false,false)});
    host.innerHTML=o+lines+chips+'</svg>';
    if(host2){var o2='<svg viewBox="-200 -10 1271 470" aria-hidden="true"><defs><filter id="gpSh2" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity=".7"/></filter></defs><image href="img/ds4-back.webp" x="0" y="0" width="871" height="444" filter="url(#gpSh2)"/>',l2='',c2='';
      [[7,'R2'],[6,'L2']].forEach(function(q){var p=GPT[q[0]];o2+='<ellipse id="gpTg'+q[0]+'" cx="'+p[0]+'" cy="'+(p[1]+6)+'" rx="50" ry="66" fill="none" stroke="transparent" stroke-width="4"/>';
        var tx=q[0]===7?p[0]-150:p[0]+150,ch=C.pad.trig>=0&&C.ch[C.pad.trig]?tagOf(C.pad.trig)+(q[0]===7?' ▲':' ▼'):'';
        l2+='<path d="M'+p[0]+' '+p[1]+' L'+tx+' '+p[1]+'" stroke="#5a6376" stroke-width="2" stroke-dasharray="5 5" fill="none"/>';
        c2+='<g class="chip" data-t="1"><rect id="gpTc'+q[0]+'" x="'+(tx-48)+'" y="'+(p[1]-25)+'" width="96" height="50" rx="25" fill="#12151b" stroke="#5a6376" stroke-width="2.5"/><text x="'+tx+'" y="'+(p[1]+10)+'" font-size="30" font-weight="800" text-anchor="middle" fill="#c9ced6">'+q[1]+'</text></g>';
        if(ch) c2+='<text x="'+tx+'" y="'+(p[1]+56)+'" font-size="26" text-anchor="middle" fill="#ffd84a">'+wesc(ch)+'</text>'});
      Object.keys(GPB).forEach(function(b){var p=GPB[b],sel=+b===GPSEL,t=gpShort(m[b]);
        o2+='<g class="gp-b'+(sel?' sel':'')+'" data-b="'+b+'"><circle class="rg" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p[2]+3)+'"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p[2]+14)+'" fill="transparent"/></g>';
        var lab=(+b===4?'L1':'R1')+(t?' · '+t:''),w=Math.max(84,lab.length*17.5+40),tx=gpChipX(p[3],w,p[0])+(p[3]<0?0:152),ty=p[4];
        if(p[3]<0) tx=-196+w/2;else tx=1067-w/2;
        l2+='<path d="M'+p[0]+' '+p[1]+' L'+(p[3]<0?tx+w/2:tx-w/2)+' '+ty+'" stroke="'+(sel?'#ffd84a':'#5a6376')+'" stroke-width="'+(sel?3:2)+'" fill="none"'+(sel?'':' stroke-dasharray="5 5"')+'/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="5" fill="'+(sel?'#ffd84a':'#8a93a0')+'"/>';
        c2+=gpChip(tx,ty,lab,false,sel,b)});
      host2.innerHTML=o2+l2+c2+'</svg>'}
    [host,host2].forEach(function(hh){if(!hh||hh._gpx) return;hh._gpx=1;hh.addEventListener('click',function(e){var t=e.target.closest('[data-b],[data-t]');if(!t) return;
      if(t.hasAttribute('data-t')){var sel=$('#gpTrig');if(sel){try{sel.scrollIntoView({block:'center',behavior:'smooth'});sel.focus()}catch(_){}}return}
      v2GpFocus(+t.getAttribute('data-b'),false)})});
    GPX.k=''}
  // live view: sticks, pressed buttons and triggers, straight from the gamepad
  var GPX={k:''};
  function gpxCol(f){return f>.8?'#E24B4A':f>.55?'#EF9F27':'#1D9E75'}
  // raw controller numbers (Gamepad › Raw input), only while that section is open
  function gpRawPaint(g){
    var bx=$('#gpRawBox'),el=$('#gpRaw');if(!bx||!el||!bx.open) return;
    var t;
    if(!g) t=tr2('No controller.');
    else{
      var on=[];(g.buttons||[]).forEach(function(b,i){if(b&&(b.pressed||b.value>.1)) on.push(i+(b.value>0&&b.value<1?'('+b.value.toFixed(2)+')':''))});
      Object.keys(GP.vk||{}).forEach(function(k){if(GP.vk[k]) on.push(k+'(Android)')});
      var all=padList();
      t=(all.length>1?all.map(function(p){return (p===g?'\u25b6 ':'  ')+(p.id||'').slice(0,40)}).join('\n')+'\n':'')+(g.id||'').slice(0,60)+'\nmapping: '+(g.mapping||'none')+'\n'+tr2('buttons pressed')+': '+(on.join(' ')||'-')+'\n'+tr2('axes')+': '+[].map.call(g.axes||[],function(v,i){return i+'='+(+v).toFixed(2)}).join('  ');
    }
    if(el.textContent!==t) el.textContent=t;
  }
  function gpxLive(g){
    gpRawPaint(g);try{window.mk6GpRowLive&&window.mk6GpRowLive()}catch(_){}
    var ax=g&&C.pad.on?(g.axes||[]):[],d=C.pad.dead/100;
    [['#gpL',0],['#gpR',2]].forEach(function(q){var p=$(q[0]);if(!p||!p.offsetWidth) return;var kn=p.querySelector('.knob'),dz=p.querySelector('.gpx-dz'),R=Math.max(8,(p.offsetWidth-kn.offsetWidth*0.6)/2-7);
      var x=+ax[q[1]]||0,y=+ax[q[1]+1]||0,m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
      var dzs=Math.round(kn.offsetWidth+2*R*d)+'px';if(dz.style.width!==dzs){dz.style.width=dzs;dz.style.height=dzs}
      var tr='translate('+(x*R).toFixed(1)+'px,'+(y*R).toFixed(1)+'px)';if(kn.style.transform!==tr){kn.style.transform=tr;kn.classList.toggle('rest',m<.02);kn.classList.toggle('kglow',m>.02);kn.style.setProperty('--g',Math.min(1,m).toFixed(2))}
      var v=$(q[0]+'V'),inDz=m>.02&&m<=d,t=inDz?tr2('dead zone')+' · 0':Math.round(padDz(x,d)*100)+' · '+Math.round(-padDz(y,d)*100);if(v.textContent!==t){v.textContent=t;v.classList.toggle('dz',inDz)}});
    var gl=$('#gpGlow');if(gl){var go=g?'1':'0';if(gl.getAttribute('opacity')!==go) gl.setAttribute('opacity',go)}
    var bt=g&&C.pad.on?g.buttons||[]:[],key='';
    PAD_BTNS.forEach(function(b){var x=bt[b];key+=((x&&(x.pressed||x.value>.5))||(g&&C.pad.on&&GP.vk[b]))?1:0});
    var l2=bt[6]?Math.round(bt[6].value*20):0,r2=bt[7]?Math.round(bt[7].value*20):0;key+='|'+l2+'|'+r2;
    if(GPX.k===key) return;GPX.k=key;
    PAD_BTNS.forEach(function(b,i){var on=key.charAt(i)==='1';Array.prototype.forEach.call(document.querySelectorAll('#gpPic .gp-b[data-b="'+b+'"],#gpPic2 .gp-b[data-b="'+b+'"]'),function(e){if(e.classList.contains('live')!==on) e.classList.toggle('live',on)})});
    [['#gpL2',l2,6,'−'],['#gpR2',r2,7,'+']].forEach(function(q){var bar=$(q[0]);if(!bar) return;if(!bar.children.length) for(var n=0;n<20;n++) bar.appendChild(document.createElement('i'));
      [].forEach.call(bar.children,function(c,j){var on=j<q[1];c.style.background=on?gpxCol((j+1)/20):'';c.style.boxShadow=on?'0 0 6px '+gpxCol((j+1)/20):''});
      $(q[0]+'O').textContent=(q[1]?q[3]:'')+(q[1]*5)+'%';
      var c=q[1]?gpxCol(q[1]/20):'transparent',el=$('#gpTg'+q[2]),tc=$('#gpTc'+q[2]);if(el){el.setAttribute('stroke',c);el.style.filter=q[1]?'drop-shadow(0 0 10px '+c+')':''}if(tc){tc.setAttribute('fill',q[1]?c:'#12151b');tc.setAttribute('stroke',q[1]?c:'#5a6376')}})}
  function v2GpFocus(b,press){
    var d=document.querySelector('#padCard details.adv');if(d) d.open=true;
    GPSEL=b;v2GpDraw();
    var rows=document.querySelectorAll('#gpMap .pm'),i=PAD_BTNS.indexOf(b),row=rows[i];
    Array.prototype.forEach.call(rows,function(r){r.classList.toggle('v2sel',r===row)});
    // the row can sit inside a folded section (Button mapping): unfold every section around it first
    for(var dp=row&&row.parentNode;dp&&dp!==document.body;dp=dp.parentNode) if(dp.tagName==='DETAILS'&&!dp.open) dp.open=true;
    if(row){try{row.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}var sel=row.querySelector('select');if(sel&&!press){try{sel.focus()}catch(_){}
      // a tap on a button (or its + chip) opens the list of jobs straight away
      try{if(typeof sel.showPicker==='function') sel.showPicker()}catch(_){}}}
    if(press) v2T($('#gpHint'),'Button '+BTN_NAMES[b]+' found: pick what it does.');
  }
  window.v2GpPress=function(b){if(V2.v==='m-pad'&&BTN_NAMES[b]) v2GpFocus(b,true)};
  (function(){var m=$('#gpMap');if(m) m.addEventListener('change',function(){v2GpDraw()})})();

  // ---- 11 · Quick settings: pull the status pill down (or hold it) ----
  var v2QS=null;
  function v2QuickOpen(){
    if(v2QS) return;
    var ov=document.createElement('div');ov.className='v2-qs';ov.id='v2QS';
    ov.innerHTML='<div class="qs-in" role="dialog" aria-label="Quick settings"><i class="qs-h" aria-hidden="true"></i><div class="qs-g"></div><button type="button" class="qs-es"></button></div>';
    var g=ov.querySelector('.qs-g');
    function tile(ic,label,on,fn,hold){
      var b=document.createElement('button');b.type='button';b.className='qs-t'+(on?' on':'');b.innerHTML=v2Ic(ic)+'<span></span>'+(hold?'<small></small>':'');
      b.querySelector('span').textContent=label;if(hold) b.querySelector('small').textContent='hold 2 s';
      if(hold) v2PlayHold(b,function(){fn();v2QuickClose()});else b.addEventListener('click',function(){fn();v2QuickClose()});
      g.appendChild(b);
    }
    // build 228: the state of each hub of this model
    (function(){var sl=activeSlots();if(!sl.length) return;var d={};try{d=(LK&&LK.d)||{}}catch(_){}
      var w=document.createElement('div');w.className='qs-hubs';
      sl.forEach(function(s,k){var st=!S.connected?'off':(!d.alive||d.alive[k]!==0)?'on':'lost',r=document.createElement('div');r.className='qs-hub qs-'+st;
        r.innerHTML='<i></i><b></b><span></span>';var ty=C.hubT&&C.hubT[s]===4?'4.0':'6.0';r.querySelector('i').textContent=ty;
        r.querySelector('b').textContent='Hub '+(s+1);r.querySelector('span').textContent=st==='on'?'Active':st==='lost'?'Not found':'Off';w.appendChild(r)});
      ov.querySelector('.qs-in').insertBefore(w,g)})();
    tile('bt','Bluetooth',S.bt!==false,function(){$('#btBtn').click()});
    tile('cap','Practice',!!store.prefs.practice,function(){v2Practice(!store.prefs.practice)});
    tile('sync',S.connected?'Disconnect':'Connect hub',!!S.connected,function(){v2Conn()});
    tile('vibe',store.prefs.ui==='light'?'Dark theme':'Light theme',false,function(){$('#sLight').click()});
    var es=ov.querySelector('.qs-es');
    if(S.estop){es.textContent='Release E-Stop (hold 1 s)';var t=0;es.addEventListener('pointerdown',function(){t=setTimeout(function(){setEstop(false);feedback('ok');v2QuickClose()},1000)});['pointerup','pointercancel','pointerleave'].forEach(function(ev){es.addEventListener(ev,function(){clearTimeout(t)})})}
    else{es.textContent='E-Stop';es.addEventListener('click',function(){setEstop(true);v2QuickClose()})}
    ov.addEventListener('click',function(e){if(e.target===ov) v2QuickClose()});
    var sy=0;ov.querySelector('.qs-h').addEventListener('pointerdown',function(e){sy=e.clientY});
    ov.addEventListener('pointerup',function(e){if(sy&&e.clientY-sy<-30) v2QuickClose();sy=0});
    document.body.appendChild(ov);v2QS=ov;requestAnimationFrame(function(){ov.classList.add('open')});feedback('ok');
  }
  function v2QuickClose(){if(!v2QS) return;var o=v2QS;v2QS=null;o.classList.remove('open');setTimeout(function(){o.remove()},180)}
  (function(){
    var pl=$('#v2Pill');if(!pl) return;var y0=0,t=0,fired=false;
    pl.addEventListener('pointerdown',function(e){y0=e.clientY;fired=false;clearTimeout(t);t=setTimeout(function(){fired=true;v2QuickOpen()},550)});
    pl.addEventListener('pointermove',function(e){if(y0&&!fired&&e.clientY-y0>26){fired=true;clearTimeout(t);v2QuickOpen()}});
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){pl.addEventListener(ev,function(){clearTimeout(t);y0=0})});
    // a hold or pull opened the panel: do not also connect
    pl.addEventListener('click',function(e){if(fired){e.stopImmediatePropagation();e.preventDefault();fired=false}},true);
  })();

  // ---- 12 · Interactive guide: spotlight on the real controls, step by step ----
  var V2CO=[
    {t:'Welcome to MK6 Console',b:'Drive up to three Mould King 6.0 hubs from your phone. This guide shows the real buttons, step by step.',welcome:true},
    {v:'home',q:'#v2Pill',t:'Connect',b:'Turn the hub on, then tap Connect hub at the top. The same pill shows the hub and phone battery.'},
    {v:'home',q:'#nhHero',t:'Your model',b:'Your model and its ports. Tap a port to test it, rename it or reverse it. Hub tools (wiring, power budget, calibration) are in the list below.'},
    {v:'drive',q:'#boardGrid > .bdw:not(.v2-es):not([data-k=ps])',t:'Drive',b:'Move the controls to drive. Lift your finger and they go back to 0.'},
    {v:'drive',q:'#dMode',t:'Drive mode',b:'Tap Eco, Normal or Sport to limit the power. Hold one to change its value.'},
    {v:'drive',q:'#boardGrid > .bdw.v2-es, #v2Pill',t:'E-Stop',b:'Press Volume Up or the E-Stop button to stop every motor at once. Tap the red banner to release.'},
    {v:'drive',q:'#bdEdit, #dbEdit',t:'Arrange the board',b:'Tap Edit to add, move or resize widgets. Turn the phone sideways for the dashboard; ••• › Template arranges your widgets in one tap.'},
    {v:'drive',q:'#tabbar [data-tab=models]',t:'Your models',b:'Make your own board, start from a template, or share a model with a friend.'}
  ];
  var v2Co={i:0,el:null};
  function guideOpen(){v2Co.i=0;v2CoShow()}
  function guideClose(){
    if(v2Co.el){v2Co.el.remove();v2Co.el=null}
    if(!store.prefs.seen){store.prefs.seen=true;save()}
  }
  function guideRender(){if(v2Co.el) v2CoShow()}
  function v2CoShow(){
    var st=V2CO[v2Co.i];if(!st){guideClose();return}
    if(st.v&&V2.v!==st.v) v2Go(st.v);
    if(!v2Co.el){var ov=document.createElement('div');ov.id='guide';ov.className='v2-co';document.body.appendChild(ov);v2Co.el=ov}
    var ov=v2Co.el;ov.innerHTML='<div class="co-hole" hidden></div><i class="co-hand" hidden aria-hidden="true"></i><div class="co-card" role="dialog" aria-modal="true"><div class="co-dots"></div><b class="co-t"></b><p class="co-b"></p><div class="co-x"></div><div class="co-nav"><button type="button" class="btn" id="gSkip">Skip</button><span class="spacer"></span><button type="button" class="btn" id="gNext" aria-pressed="true"></button></div></div>';
    ov.querySelector('.co-t').textContent=st.t;ov.querySelector('.co-b').textContent=st.b;
    var dots=ov.querySelector('.co-dots');V2CO.forEach(function(_,n){var d=document.createElement('i');if(n===v2Co.i) d.className='on';dots.appendChild(d)});
    var nx=ov.querySelector('#gNext');nx.textContent=v2Co.i===V2CO.length-1?'Done':'Next';
    nx.addEventListener('click',function(){v2Co.i++;if(v2Co.i>=V2CO.length){guideClose();return}v2CoShow()});
    ov.querySelector('#gSkip').addEventListener('click',guideClose);
    if(st.welcome){
      var x=ov.querySelector('.co-x');
      var tw=document.createElement('button');tw.type='button';tw.className='btn';tw.textContent='Try without a hub';
      tw.addEventListener('click',function(){guideClose();v2Practice(true);if(!S.connected) v2Conn();v2Go('drive')});x.appendChild(tw);
      ov.classList.add('center');
    }else ov.classList.remove('center');
    setTimeout(v2CoPlace,140);
  }
  function v2CoPlace(){
    var ov=v2Co.el;if(!ov) return;var st=V2CO[v2Co.i],hole=ov.querySelector('.co-hole'),hand=ov.querySelector('.co-hand'),card=ov.querySelector('.co-card');
    var tg=null;if(st.q){var all=document.querySelectorAll(st.q);for(var ti=0;ti<all.length;ti++){if(all[ti].getClientRects().length){tg=all[ti];break}}}
    if(tg&&tg.getClientRects().length){
      try{tg.scrollIntoView({block:'center'})}catch(_){}
      var r=tg.getBoundingClientRect(),pad=8;
      hole.hidden=false;hole.style.left=(r.left-pad)+'px';hole.style.top=(r.top-pad)+'px';hole.style.width=(r.width+pad*2)+'px';hole.style.height=(r.height+pad*2)+'px';
      hole.style.borderRadius=Math.min(28,Math.max(r.width,r.height)/2+pad)+'px';
      hand.hidden=false;hand.style.left=(r.left+r.width*0.6)+'px';hand.style.top=(r.top+r.height*0.55)+'px';
      var below=r.top+r.height/2<innerHeight/2;
      card.style.top=below?Math.min(innerHeight-card.offsetHeight-12,r.bottom+18)+'px':'auto';card.style.bottom=below?'auto':Math.max(12,innerHeight-r.top+18)+'px';
    }else{hole.hidden=true;hand.hidden=true;card.style.top='';card.style.bottom=''}
  }
  window.addEventListener('resize',function(){if(v2Co.el) v2CoPlace()});
  // =====================================================================================
  // =====================================================================================
  // ---- 2 · Cruise: hold a control, tap Cruise, let go: the value stays until you touch that control again ----
  function v2Cruise(){
    if(CRZ.on){crzOff();toast('Cruise off. Held controls go back to 0.');v2CrzPaint();return}
    if(!S.connected){toast('Connect the hub first.');return}
    CRZ.on=true;CRZ.v={};feedback('ok');
    toast('Cruise on: a control you let go of keeps its value. Bring it back to the middle to stop it. Steering and lights still return.',5000);v2CrzPaint();
  }
  function v2CrzPaint(){
    var ks=Object.keys(CRZ.v),lab=CRZ.on?(ks.length===1?'Cruise '+Math.abs(Math.round(CRZ.v[ks[0]]))+'%':ks.length?'Cruise \u00b7 '+ks.length:'Cruise on'):'Cruise';
    ['#dCruise'].forEach(function(q){var b=$(q);if(!b) return;if(b.getAttribute('aria-pressed')!==String(CRZ.on)) b.setAttribute('aria-pressed',String(CRZ.on));var sp=b.querySelector('span')||b;v2T(sp,lab)});
    // widgets whose channel is being held by cruise show the held value
    var bg=$('#boardGrid');if(!bg) return;
    Array.prototype.forEach.call(bg.children,function(el){
      var c=el.getAttribute('data-c'),d=el.getAttribute('data-d'),v=null;
      if(c!=null&&CRZ.v[c]!=null&&rt.t[c]===0) v=CRZ.v[c];else if(d!=null&&CRZ.v[d]!=null&&rt.t[d]===0) v=CRZ.v[d];
      var tx=v==null?'':'CRUISE '+(v>0?'+':'')+Math.round(v);
      if((el.getAttribute('data-crz')||'')!==tx){if(tx) el.setAttribute('data-crz',tx);else el.removeAttribute('data-crz')}
    });
  }
  uiEvery(function(){if(CRZ.on||document.querySelector('#boardGrid [data-crz]')) v2CrzPaint()},150);
  v2Click('#dCruise',v2Cruise);

  // ---- 3 · Steering eases at speed (model settings) ----
  function v2SsGuess(){
    var st=-1,th=-1;C.board.forEach(function(it){if(typeof it.c!=='number') return;if(it.k==='st'&&st<0) st=it.c});
    C.board.forEach(function(it){if(typeof it.c!=='number'||it.c===st) return;if((it.k==='s'||it.k==='lv'||it.k==='g')&&th<0) th=it.c});
    var ix=activeIdx();if(st<0) st=ix[1]!=null?ix[1]:1;if(th<0) th=ix[0]!==st?ix[0]:(ix[1]||0);
    return {st:st,th:th};
  }
  function v2SsPaint(){
    if(!C.ss) C.ss={on:false,st:1,th:0,min:55};
    var on=!!(C.ss&&C.ss.on),b=$('#ssOn');if(!b) return;b.setAttribute('aria-checked',String(on));$('#ssRow').hidden=!on;
    ['#ssSt','#ssTh'].forEach(function(q,n){var sel=$(q),key=n?'th':'st',ix=activeIdx(),sig=ix.join(',');
      if(sel._sig!==sig){sel._sig=sig;sel.innerHTML='';ix.forEach(function(i){var o=document.createElement('option');o.value=i;o.textContent=tagOf(i)+' · '+(C.ch[i].name||'');sel.appendChild(o)})}
      if(String(sel.value)!==String(C.ss[key])) sel.value=String(C.ss[key])});
    Array.prototype.forEach.call(document.querySelectorAll('#ssMin .btn'),function(x){x.setAttribute('aria-pressed',String(+x.getAttribute('data-v')===C.ss.min))});
  }
  v2Click('#ssOn',function(){if(!C.ss.on){var g0=v2SsGuess();C.ss.st=g0.st;C.ss.th=g0.th}C.ss.on=!C.ss.on;save();v2SsPaint();feedback('ok')});
  ['#ssSt','#ssTh'].forEach(function(q,n){var e=$(q);if(e) e.addEventListener('change',function(){C.ss[n?'th':'st']=+e.value;save()})});
  Array.prototype.forEach.call(document.querySelectorAll('#ssMin .btn'),function(x){x.addEventListener('click',function(){C.ss.min=+x.getAttribute('data-v');save();v2SsPaint()})});

  // ---- 8 · Model icon & photo ----
  // model icons: Lucide (ISC licence), drawn gold (build 162)
  var V2MI={"car": "<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\" /><circle cx=\"7\" cy=\"17\" r=\"2\" /><path d=\"M9 17h6\" /><circle cx=\"17\" cy=\"17\" r=\"2\" />", "dig": "<path d=\"M21.56 4.56a1.5 1.5 0 0 1 0 2.122l-.47.47a3 3 0 0 1-4.212-.03 3 3 0 0 1 0-4.243l.44-.44a1.5 1.5 0 0 1 2.121 0z\" /><path d=\"M3 22a1 1 0 0 1-1-1v-3.586a1 1 0 0 1 .293-.707l3.355-3.355a1.205 1.205 0 0 1 1.704 0l3.296 3.296a1.205 1.205 0 0 1 0 1.704l-3.355 3.355a1 1 0 0 1-.707.293z\" /><path d=\"m9 15 7.879-7.878\" />", "crane": "<path d=\"M12 12H5a2 2 0 0 0-2 2v5\" /><path d=\"M15 19h7\" /><path d=\"M16 19V2\" /><path d=\"M6 12V7a2 2 0 0 1 2-2h2.172a2 2 0 0 1 1.414.586l3.828 3.828A2 2 0 0 1 16 10.828\" /><path d=\"M7 19h4\" /><circle cx=\"13\" cy=\"19\" r=\"2\" /><circle cx=\"5\" cy=\"19\" r=\"2\" />", "truck": "<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\" /><path d=\"M15 18H9\" /><path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\" /><circle cx=\"17\" cy=\"18\" r=\"2\" /><circle cx=\"7\" cy=\"18\" r=\"2\" />", "tractor": "<path d=\"m10 11 11 .9a1 1 0 0 1 .8 1.1l-.665 4.158a1 1 0 0 1-.988.842H20\" /><path d=\"M16 18h-5\" /><path d=\"M18 5a1 1 0 0 0-1 1v5.573\" /><path d=\"M3 4h8.129a1 1 0 0 1 .99.863L13 11.246\" /><path d=\"M4 11V4\" /><path d=\"M7 15h.01\" /><path d=\"M8 10.1V4\" /><circle cx=\"18\" cy=\"18\" r=\"2\" /><circle cx=\"7\" cy=\"15\" r=\"5\" />", "boat": "<path d=\"M10 2v15\" /><path d=\"M7 22a4 4 0 0 1-4-4 1 1 0 0 1 1-1h16a1 1 0 0 1 1 1 4 4 0 0 1-4 4z\" /><path d=\"M9.159 2.46a1 1 0 0 1 1.521-.193l9.977 8.98A1 1 0 0 1 20 13H4a1 1 0 0 1-.824-1.567z\" />"};
  var V2MIN={car:'Car',dig:'Loader',crane:'Forklift',truck:'Truck',tractor:'Tractor',boat:'Sailboat'};
  function v2MiSvg(k){return '<svg class="mi" viewBox="0 0 24 24" aria-hidden="true">'+V2MI[k]+'</svg>'}
  function v2Avatar(cfg,big){
    if(cfg&&cfg.photo) return '<span class="v2-av'+(big?' big':'')+'"><img alt="" src="'+cfg.photo+'"></span>';
    if(cfg&&cfg.icon&&V2MI[cfg.icon]) return '<span class="v2-av ic'+(big?' big':'')+'">'+v2MiSvg(cfg.icon)+'</span>';
    // no photo or icon: the model's initials
    var ini=v2Ini(profLbl(activeProfile()||{}));
    return ini?'<span class="v2-av ini'+(big?' big':'')+'">'+ini+'</span>':'';
  }
  function v2Ini(n){
    var w=String(n||'').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).filter(Boolean);
    if(!w.length) return '';
    var s=w.length>1?w[0].charAt(0)+w[1].charAt(0):w[0].slice(0,2);
    return s.toUpperCase().replace(/[<>&"']/g,'');
  }
  (function(){
    var box=$('#mIcons');if(!box) return;
    [''].concat(Object.keys(V2MI)).forEach(function(k){
      var b=document.createElement('button');b.type='button';b.className='v2-icb';b.setAttribute('data-ic',k);b.setAttribute('aria-label',k?V2MIN[k]:'No icon');
      b.innerHTML=k?v2MiSvg(k):'<span class="v2-noic">—</span>';
      b.addEventListener('click',function(){C.icon=k;save();v2MiPaint();feedback('ok')});box.appendChild(b);
    });
    // build 242: the photo is the 8th tile of the grid (tap to choose, x to remove)
    var t=document.createElement('button');t.type='button';t.className='v2-icb v2-pht';t.id='mPhotoT';t.setAttribute('aria-label','Choose photo');
    t.innerHTML='<span class="v2-phc"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/></svg><small>Photo</small></span><span class="v2-phx" role="button" aria-label="Remove photo">\u00d7</span>';
    t.addEventListener('click',function(e){if(e.target.closest('.v2-phx')){var x=$('#mPhotoX');if(x) x.click();return}var p=$('#mPhoto');if(p) p.click()});
    box.appendChild(t);
  })();
  function v2MiPaint(){
    Array.prototype.forEach.call(document.querySelectorAll('#mIcons .v2-icb'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-ic')===(C.icon||'')))});
    var px=$('#mPhotoX');if(px) px.hidden=!C.photo;
    var pt=$('#mPhotoT');if(pt){pt.classList.toggle('has-ph',!!C.photo);var im=pt.querySelector('.v2-phi');if(C.photo){if(!im){im=document.createElement('img');im.className='v2-phi';im.alt='';pt.insertBefore(im,pt.firstChild)}if(im.getAttribute('src')!==C.photo) im.src=C.photo}else if(im) im.remove();pt.setAttribute('aria-pressed',String(!!C.photo));pt.setAttribute('aria-label',C.photo?'Change photo':'Choose photo')}
    // the knob next to the model name shows the photo or icon
    var sig=(C.photo?C.photo.length:0)+'|'+(C.icon||'')+'|'+store.active+'|'+profLbl(activeProfile()||{});
    Array.prototype.forEach.call(document.querySelectorAll('.v2-mchip .v2-knob, #scrHome .v2-knob'),function(kn){
      if(kn._sig===sig) return;kn._sig=sig;var av=v2Avatar(C,!kn.classList.contains('sm'));kn.innerHTML=av?av:'';kn.classList.toggle('has-av',!!av)});
  }
  var v2PhotoWant=false;
  function v2PhotoSet(url){
    if(!url){toast('No image was chosen.');return}
    var img=new Image();img.onload=function(){
      // build 249: 1080 px square (was 512): the Home photo is about 1000 px wide on a phone, so 512 looked soft.
      // Scaled down in halves for a sharp result; if app storage is too full for it, falls back to 720 px.
      function make(S0){var side=Math.min(img.width,img.height),sx=(img.width-side)/2,sy=(img.height-side)/2;
        var src=document.createElement('canvas');src.width=src.height=side;src.getContext('2d').drawImage(img,sx,sy,side,side,0,0,side,side);
        while(src.width/2>=S0){var h2=document.createElement('canvas');h2.width=h2.height=Math.round(src.width/2);var g2=h2.getContext('2d');g2.imageSmoothingEnabled=true;g2.imageSmoothingQuality='high';g2.drawImage(src,0,0,h2.width,h2.height);src=h2}
        var c=document.createElement('canvas'),n0=Math.min(S0,src.width);c.width=c.height=n0;var g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(src,0,0,n0,n0);
        var q=.86,du=c.toDataURL('image/jpeg',q);while(du.length>600000&&q>.55){q-=.06;du=c.toDataURL('image/jpeg',q)}return du}
      function kept(du){try{return (localStorage.getItem('mk6v2')||'').indexOf(du.slice(-60))>=0}catch(_){return false}}
      var old=C.photo,du=make(1080);C.photo=du;save();
      if(!kept(du)){du=make(720);C.photo=du;save();if(!kept(du)){C.photo=old;save();toast('App storage is full: remove another photo or a wallpaper first.');v2MiPaint();return}}
      v2MiPaint();v2Models();toast('Photo set for this model.');
    };img.onerror=function(){toast('That image could not be read.')};img.src=url;
  }
  (function(){var ow=window.onWallpaper;window.onWallpaper=function(slot,url){if(slot==='m'||v2PhotoWant){v2PhotoWant=false;v2PhotoSet(url);return}return ow.apply(this,arguments)}})();
  v2Click('#mPhoto',function(){
    if(NB&&NB.pickWallpaper){v2PhotoWant=true;try{NB.pickWallpaper('m')}catch(e){v2PhotoWant=false;toast('Could not open the image picker.')}return}
    var f=document.createElement('input');f.type='file';f.accept='image/*';
    f.addEventListener('change',function(){var file=f.files&&f.files[0];if(!file) return;var u=URL.createObjectURL(file);v2PhotoSet(u);setTimeout(function(){URL.revokeObjectURL(u)},5000)});f.click();
  });
  v2Click('#mPhotoX',function(){C.photo='';save();v2MiPaint();v2Models();toast('Photo removed.')});

  // ---- 7 · Practice simulator: a virtual model drives on screen with your controls ----
  var V2SIM={x:.5,y:.6,a:-Math.PI/2,v:0,tr:[],raf:0,last:0};
  function v2SimOn(){return !!S.connected&&!RH()&&V2.v==='drive'&&!document.hidden&&!R2.classList.contains('dash')&&!(C.board||[]).some(function(o){return o.k==='pv'})}
  // build 164: one simulation step (move + draw) for any state and canvas: the Practice card and the board widget share it
  function simNew(){return {x:.5,y:.6,a:-Math.PI/2,v:0,tr:[]}}
  function simStep(st,cv,dt){
    var W=cv.clientWidth,H=cv.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);if(!W||!H) return;
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
    var on=!!S.connected&&!RH();
    var g0=(C.ss&&C.ss.on)?{st:C.ss.st,th:C.ss.th}:v2SsGuess(),thr=on?(rt.o[g0.th]||0)/100:0,str=on?(rt.o[g0.st]||0)/100:0;
    st.v+=(thr*120-st.v)*Math.min(1,dt*3);
    st.a+=str*2.4*dt*(st.v/120)*(Math.abs(st.v)>2?1:0);
    st.x+=Math.cos(st.a)*st.v*dt/W;st.y+=Math.sin(st.a)*st.v*dt/H;
    st.x=(st.x+1)%1;st.y=(st.y+1)%1;
    if(Math.abs(st.v)>3){st.tr.push([st.x,st.y]);if(st.tr.length>90) st.tr.shift()}
    var c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    c.strokeStyle='rgba(150,160,175,.10)';c.lineWidth=1;for(var gx=0;gx<W;gx+=28){c.beginPath();c.moveTo(gx+.5,0);c.lineTo(gx+.5,H);c.stroke()}for(var gy=0;gy<H;gy+=28){c.beginPath();c.moveTo(0,gy+.5);c.lineTo(W,gy+.5);c.stroke()}
    c.fillStyle='rgba(255,216,74,.35)';st.tr.forEach(function(p,n){if(n%3) return;c.beginPath();c.arc(p[0]*W,p[1]*H,1.4,0,7);c.fill()});
    var lit=false;if(on) for(var li=0;li<C.ch.length;li++) if(C.ch[li]&&C.ch[li].kind==='light'&&Math.abs(rt.o[li]||0)>1) lit=true;
    c.save();c.translate(st.x*W,st.y*H);c.rotate(st.a);
    var big=C.icon==='truck'||C.icon==='crane',L=big?40:30,Wd=big?18:16,col=ACC[C.accent||0];
    if(lit){var lg=c.createRadialGradient(L/2+16,0,2,L/2+16,0,30);lg.addColorStop(0,'rgba(255,240,180,.55)');lg.addColorStop(1,'rgba(255,240,180,0)');c.fillStyle=lg;c.beginPath();c.moveTo(L/2,-6);c.lineTo(L/2+44,-20);c.lineTo(L/2+44,20);c.lineTo(L/2,6);c.fill()}
    c.fillStyle='#111';[[-L/2+4,-Wd/2-3],[L/2-11,-Wd/2-3],[-L/2+4,Wd/2-1],[L/2-11,Wd/2-1]].forEach(function(p){c.fillRect(p[0],p[1],8,4)});
    c.fillStyle=col;c.beginPath();if(c.roundRect) c.roundRect(-L/2,-Wd/2,L,Wd,4);else c.rect(-L/2,-Wd/2,L,Wd);c.fill();
    c.fillStyle='rgba(0,0,0,.55)';c.fillRect(L/2-12,-Wd/2+3,7,Wd-6);
    if(C.icon==='dig'||C.icon==='crane'){c.strokeStyle='#e8e8ea';c.lineWidth=2.4;c.beginPath();c.moveTo(0,0);c.lineTo(L/2+10,-6);c.stroke()}
    c.restore();
  }
  window.mk6SimNew=simNew;window.mk6SimStep=simStep;
  function v2SimLoop(t){
    V2SIM.raf=0;var box=$('#dSim'),cv=$('#simCv');if(!box||!cv) return;
    var on=v2SimOn();if(box.hidden===on) box.hidden=!on;if(!on){V2SIM.last=0;return}
    var dt=V2SIM.last?Math.min(.05,(t-V2SIM.last)/1000):0;V2SIM.last=t;
    simStep(V2SIM,cv,dt);
    V2SIM.raf=requestAnimationFrame(v2SimLoop);
  }
  function v2SimKick(){if(!V2SIM.raf&&v2SimOn()) V2SIM.raf=requestAnimationFrame(v2SimLoop);else if(!v2SimOn()){var b=$('#dSim');if(b&&!b.hidden) b.hidden=true}}
  (function(){var cv=$('#simCv');if(cv) cv.addEventListener('click',function(){V2SIM.x=.5;V2SIM.y=.6;V2SIM.a=-Math.PI/2;V2SIM.v=0;V2SIM.tr=[]})})();

  // ---- 9 · Undo / Redo while editing the board (up to 20 steps) ----
  var V2UN={u:[],r:[],cur:null,on:false};
  (function(){
    var bar=document.createElement('div');bar.className='v2-undo';bar.id='v2Undo';bar.hidden=true;
    bar.innerHTML='<button type="button" class="btn un-dk" id="unU" hidden aria-label="Undo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L4.5 10.5 9 15"/><path d="M5 10.5h9a5.5 5.5 0 0 1 0 11h-3"/></svg><span>Undo</span></button><button type="button" class="btn un-dk" id="unR" aria-label="Redo" hidden><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l4.5 4.5L15 15"/><path d="M19 10.5h-9a5.5 5.5 0 0 0 0 11h3"/></svg><span>Redo</span></button>';
    var grip=document.createElement('button');grip.type='button';grip.className='v2-ugrip';grip.setAttribute('aria-label','Move the undo bar');grip.title='Drag to move \u00b7 double-tap to put back';
    grip.innerHTML='<svg viewBox="0 0 12 20" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="4" r="1.6"/><circle cx="9" cy="4" r="1.6"/><circle cx="3" cy="10" r="1.6"/><circle cx="9" cy="10" r="1.6"/><circle cx="3" cy="16" r="1.6"/><circle cx="9" cy="16" r="1.6"/></g></svg>';
    bar.insertBefore(grip,bar.firstChild);
    document.body.appendChild(bar);
    /* the bar can be dragged anywhere by its grip; the spot is kept per orientation; double-tap the grip to put it back */
    var UPK='mk6UndoPos';
    function upAll(){try{return JSON.parse(localStorage.getItem(UPK)||'{}')||{}}catch(_){return {}}}
    // portrait and the landscape dashboard each keep their own spot
    function upKey(){return document.documentElement.classList.contains('dash')?'l':'p'}
    function upCan(){return true}
    function upPlace(){
      bar.classList.toggle('canmove',upCan());var p=upCan()?upAll()[upKey()]:null;
      if(!p){bar.classList.remove('moved');bar.style.left='';bar.style.top='';return}
      var r=bar.getBoundingClientRect(),w=r.width||220,h=r.height||50;
      var x=Math.max(4,Math.min(window.innerWidth-w-4,p[0]*window.innerWidth)),y=Math.max(4,Math.min(window.innerHeight-h-4,p[1]*window.innerHeight));
      bar.classList.add('moved');bar.style.left=Math.round(x)+'px';bar.style.top=Math.round(y)+'px';
    }
    var dg=null,lastTap=0;
    grip.addEventListener('pointerdown',function(e){if(!upCan()) return;var r=bar.getBoundingClientRect();dg={dx:e.clientX-r.left,dy:e.clientY-r.top,moved:false};try{grip.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
    grip.addEventListener('pointermove',function(e){if(!dg) return;var r=bar.getBoundingClientRect();
      var x=Math.max(4,Math.min(window.innerWidth-r.width-4,e.clientX-dg.dx)),y=Math.max(4,Math.min(window.innerHeight-r.height-4,e.clientY-dg.dy));
      if(!dg.moved&&Math.abs(x-r.left)+Math.abs(y-r.top)<3) return;dg.moved=true;bar.classList.add('moved','dragging');bar.style.left=Math.round(x)+'px';bar.style.top=Math.round(y)+'px'});
    function upEnd(){if(!dg) return;var mv=dg.moved;dg=null;bar.classList.remove('dragging');
      if(mv){var r=bar.getBoundingClientRect(),all=upAll();all[upKey()]=[r.left/window.innerWidth,r.top/window.innerHeight];try{localStorage.setItem(UPK,JSON.stringify(all))}catch(_){}}
      else{var now=Date.now();if(now-lastTap<400){var a2=upAll();delete a2[upKey()];try{localStorage.setItem(UPK,JSON.stringify(a2))}catch(_){}upPlace();feedback('ok')}lastTap=now}}
    grip.addEventListener('pointerup',upEnd);grip.addEventListener('pointercancel',upEnd);
    window.addEventListener('resize',function(){setTimeout(upPlace,60)});
    try{new MutationObserver(function(){if(!bar.hidden) upPlace()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']})}catch(_){}
    bar.upPlace=upPlace;
    function apply(js){V2UN.cur=js;var o;try{o=JSON.parse(js)}catch(_){return}C.board=o.b;if(o.c&&o.c.length===C.ch.length) C.ch=o.c;save();try{syncAll()}catch(_){syncBoard()}feedback('ok');v2UnPaint()}
    $('#unU').addEventListener('click',function(){v2UnCheck();if(!V2UN.u.length) return;V2UN.r.push(V2UN.cur);apply(V2UN.u.pop())});
    $('#unR').addEventListener('click',function(){v2UnCheck();if(!V2UN.r.length) return;V2UN.u.push(V2UN.cur);apply(V2UN.r.pop())});
  })();
  function v2UnCheck(){
    if(!bdEditing){if(V2UN.on){V2UN.on=false;V2UN.u=[];V2UN.r=[];V2UN.cur=null}return}
    var js=JSON.stringify({b:C.board,c:C.ch});
    if(!V2UN.on){V2UN.on=true;V2UN.cur=js;V2UN.u=[];V2UN.r=[];return}
    if(js!==V2UN.cur){V2UN.u.push(V2UN.cur);if(V2UN.u.length>20) V2UN.u.shift();V2UN.r=[];V2UN.cur=js}
  }
  function v2UnPaint(){
    var bar=$('#v2Undo');if(!bar) return;var show=!!bdEditing&&V2.v==='drive';if(bar.hidden===show){bar.hidden=!show;v2Tog(document.documentElement,'v2-unon',show);if(show&&bar.upPlace) bar.upPlace()}
    var u0=$('#unU'),r0=$('#unR');if(u0&&r0){var dk=document.documentElement.classList.contains('dash'),at=dk?$('#dbTidy'):$('#bdLock');
      if(at&&(u0._dk!==dk||u0.parentNode===bar)){u0._dk=dk;if(dk){at.after(u0);u0.after(r0)}else{at.before(u0);at.before(r0)}}
      if(u0.hidden!==!show){u0.hidden=r0.hidden=!show}}    var mv=!!document.querySelector('#boardGrid .moving');if(bar.classList.contains('under')!==mv) bar.classList.toggle('under',mv);
    var u=$('#unU'),r=$('#unR');if(u.disabled!==!V2UN.u.length) u.disabled=!V2UN.u.length;if(r.disabled!==!V2UN.r.length) r.disabled=!V2UN.r.length;
  }
  uiEvery(function(){v2UnCheck();v2UnPaint()},250);

  // landscape bar: Record / stop recording, the running time while it records
  // ---- Voice commands (Settings › Voice): Android's speech recogniser, English; the app matches key words ----
  (function(){
    var mic=$('#dbMic'),ov=$('#vov'),sw=$('#sVoice'),VO={on:false};
    function avail(){try{return !!(NB&&NB.voiceAvail&&NB.voiceAvail())}catch(_){return false}}
    function paint(){var on=!!store.prefs.voice;if(sw){sw.setAttribute('aria-checked',String(on));var l=$('#sVoiceL');if(l) l.hidden=!on}
      var show=on&&!!(NB&&NB.voiceStart);if(mic) mic.hidden=!show;document.documentElement.classList.toggle('vo-on',show)}
    function ovShow(t,sub){if(!ov) return;ov.hidden=false;v2T($('#vovT'),t);if(sub!==undefined) v2T($('#vovS'),sub)}
    function ovHide(){if(ov) ov.hidden=true}
    function drvCh(){var a=activeIdx().filter(function(i){return !isLight(i)});var st=steerCh();a=a.filter(function(i){return i!==st});
      var n=a.filter(function(i){return /drive|throttle|motor|speed/i.test(C.ch[i].name||'')})[0];return n!==undefined?n:(a.length?a[0]:-1)}
    function steerCh(){var a=activeIdx().filter(function(i){return !isLight(i)});
      var n=a.filter(function(i){return /steer|servo/i.test(C.ch[i].name||'')||/servo/i.test(String((C.pf&&C.pf[i])||''))})[0];return n!==undefined?n:-1}
    // the words: the first alternative that matches wins
    var CMDS=[
      [/\b(stop|halt|emergency|freeze)\b/,function(){setEstop(true);return 'E-Stop'}],
      [/\brelease\b/,function(){if(S.estop){setEstop(false);return 'E-Stop released'}return ''}],
      [/\blights? (on)\b|\bturn on( the)? lights?\b/,function(){var n=0;activeIdx().forEach(function(i){if(isLight(i)){setT(i,C.ch[i].bright||100,false);n++}});return n?'Lights on':''}],
      [/\blights? (off)\b|\bturn off( the)? lights?\b/,function(){var n=0;activeIdx().forEach(function(i){if(isLight(i)){setT(i,0,false);n++}});return n?'Lights off':''}],
      [/\b(eco|economy)\b/,function(){var b=$('#limP0');if(b) b.click();return 'Eco mode'}],
      [/\b(normal)\b/,function(){var b=$('#limP1');if(b) b.click();return 'Normal mode'}],
      [/\b(sport|turbo mode)\b/,function(){var b=$('#limP2');if(b) b.click();return 'Sport mode'}],
      [/\b(record|recording)\b/,function(){var was=!!S.rec;if(!recToggleDash()) return '';return was?'Recording stopped':'Recording'}],
      [/\b(replay|play back|playback)\b/,function(){if(S.play){stopPlay(true);return 'Replay stopped'}startPlay(null,{loop:S.loop});return 'Replay'}],
      [/\brun (.+)$/,function(m){var q=m[1].trim(),sq=(C.seq||[]).filter(function(x){return (x.name||'').toLowerCase()===q})[0]||(C.seq||[]).filter(function(x){return (x.name||'').toLowerCase().indexOf(q)>=0})[0];
        if(!sq) return '';runSeq(sq.id);return 'Run '+sq.name}],
      [/\b(forward|forwards|go|ahead|drive)\b/,function(){var c=drvCh();if(c<0) return '';setT(c,50,false);return tagOf(c)+' forward 50%'}],
      [/\b(back|backward|backwards|reverse)\b/,function(){var c=drvCh();if(c<0) return '';setT(c,-50,false);return tagOf(c)+' back 50%'}],
      [/\b(faster|speed up|more)\b/,function(){var c=drvCh();if(c<0) return '';var v=rt.t[c]||0,d=v<0?-1:1;v=d*Math.min(100,Math.abs(v)+20);setT(c,v,false);return tagOf(c)+' '+Math.abs(v)+'%'}],
      [/\b(slower|slow down|less)\b/,function(){var c=drvCh();if(c<0) return '';var v=rt.t[c]||0,d=v<0?-1:1;v=d*Math.max(0,Math.abs(v)-20);setT(c,v,false);return tagOf(c)+' '+Math.abs(v)+'%'}],
      [/\b(left)\b/,function(){var c=steerCh();if(c<0) return '';setT(c,-100,false);return tagOf(c)+' left'}],
      [/\b(right)\b/,function(){var c=steerCh();if(c<0) return '';setT(c,100,false);return tagOf(c)+' right'}],
      [/\b(straight|centre|center|middle)\b/,function(){var c=steerCh();if(c<0) return '';setT(c,0,false);return tagOf(c)+' straight'}]
    ];
    function run(alts){
      for(var a=0;a<alts.length;a++){var t=String(alts[a]||'').toLowerCase().replace(/[.,!?]/g,'').trim();if(!t) continue;
        for(var k=0;k<CMDS.length;k++){var m=CMDS[k][0].exec(t);if(!m) continue;
          if(k>1&&(S.estop||S.play)&&!/^(record|replay)/.test(t)){toast(S.estop?'E-Stop is on: say "release" first.':'Stop the replay first.',2600);return t}
          noteInput();var done=CMDS[k][1](m);
          if(done){toast('✓ '+done,1800);feedback('ok');return t}
        }
      }
      toast('Didn’t catch that'+(alts[0]?': “'+alts[0]+'”':''),2400);feedback('lost');return '';
    }
    window.mk6VoiceRun=run;
    var ERR={1:'Network timeout',2:'No internet for speech',3:'Microphone problem',5:'Speech stopped',6:'Nothing heard',7:'Didn’t catch that',8:'Speech is busy',9:'Microphone permission is off',11:'Speech pack missing (Settings › Voice input)','-1':'No speech recogniser on this phone','-2':'Speech could not start'};
    window.mk6Voice=function(e){if(!e) return;
      if(e.type==='start'){VO.on=true;if(mic) mic.setAttribute('aria-pressed','true');ovShow('Listening…','Say a command · “stop” halts everything')}
      else if(e.type==='partial'){var p=(e.text||[])[0];if(p) ovShow('“'+p+'”','Listening…')}
      else if(e.type==='final'){var al=e.text||[];if(al[0]) ovShow('“'+al[0]+'”','');run(al)}
      else if(e.type==='error'){var m=ERR[e.code]||('Speech error '+e.code);if(e.code!==5) toast(m,2600)}
      else if(e.type==='end'){VO.on=false;if(mic) mic.setAttribute('aria-pressed','false');setTimeout(function(){if(!VO.on) ovHide()},900)}
    };
    if(mic) v2Click('#dbMic',function(){if(VO.on){try{NB.voiceStop()}catch(_){}return}try{NB.voiceStart();feedback('tap')}catch(_){toast('Voice commands need the Android app.')}});
    if(sw) v2Click('#sVoice',function(){store.prefs.voice=!store.prefs.voice;save();paint();
      if(store.prefs.voice){if(!(NB&&NB.voiceStart)) toast('Voice commands need the Android app.');else if(!avail()) toast('No speech recogniser on this phone.',3000);else{try{NB.voicePrep&&NB.voicePrep()}catch(_){}}}feedback('tap')});
    paint();
  })();
  // the record button on the dashboard: the same in landscape (#dbRec) and portrait (#dRec)
  function dbRecPaint(){var on=!!S.rec;document.documentElement.classList.toggle('db-recing',on);
    var t=on?Math.floor((performance.now()-S.rec.start)/1000):0,tx=on?(Math.floor(t/60)+':'+('0'+t%60).slice(-2)):'';
    ['#dbRec','#dRec'].forEach(function(q){var b=$(q);if(!b) return;if(b.getAttribute('aria-pressed')!==String(on)) b.setAttribute('aria-pressed',String(on));v2T(b.querySelector('span'),tx);
      var al=on?tr2('Stop recording')+' '+tx:tr2('Record');if(b.getAttribute('aria-label')!==al){b.setAttribute('aria-label',al);b.title=al}})}
  v2Click('#dRec',function(){var was=!!S.rec;if(recToggleDash()) feedback(was?'ok':'hold');dbRecPaint()});
  v2Click('#dbRec',function(){var was=!!S.rec;if(recToggleDash()) feedback(was?'ok':'hold');dbRecPaint()});
  // one 500 ms pass while recording: the record buttons' time and the Drive status line
  setInterval(function(){if(S.rec||document.documentElement.classList.contains('db-recing')) dbRecPaint();if(S.rec&&V2.v==='drive'&&typeof nhPaint==='function') nhPaint()},500);

  // ---- 4 · Reconnect when the app is opened, if the hub link was on last time ----
  setTimeout(function(){
    if(store.prefs.relink&&store.prefs.linkOn&&RH()&&!S.connected&&S.bt!==false&&!S.estop&&!bdEditing&&store.prefs.seen){
      link.click();toast('Reconnecting the hub from last time. Motors are at zero.',4000);
    }
  },900);
  // =====================================================================================
  /* landscape bar: fits between the hub pill and E-Stop, never covers either */
  (function(){
    var bar=$('#dashBar');if(!bar) return;
    function fit(){
      var de=document.documentElement;
      if(!de.classList.contains('dash-l')){if(bar.style.left){bar.style.left='';bar.style.maxWidth='';bar.style.width=''}return}
      var p=$('#v2Pill'),kb=$('#kidBadge'),e=$('#estop'),L=12,R=window.innerWidth-12;
      if(kb&&!kb.hidden&&kb.getBoundingClientRect().width) p=kb; // kids mode: the bar starts after the Kids badge
      if(p){var pr=p.getBoundingClientRect();if(pr.width) L=pr.right+8}
      if(e){var er=e.getBoundingClientRect();if(er.width) R=er.left-8}
      var l=Math.round(L)+'px',w=Math.max(0,Math.round(R-L))+'px';
      if(bar.style.left!==l||bar.style.width!==w){bar.style.left=l;bar.style.width=w;bar.style.maxWidth=w}
    }
    window.addEventListener('resize',fit);
    try{new MutationObserver(fit).observe(document.documentElement,{attributes:true,attributeFilter:['class']})}catch(_){}
    try{var ro=new ResizeObserver(fit);['#v2Pill','#estop','#kidBadge'].forEach(function(q){var el=$(q);if(el) ro.observe(el)})}catch(_){}
    uiEvery(fit,1000);fit();
  })();
  // the first syncAll() runs before the board is set up; draw the board once everything exists
  try{syncBoard()}catch(_){}
  v2Theme();
  v2Go('home');
  applyLang();
  if(!store.prefs.seen) guideOpen();
  window.mk6Ready=true;

  // Update rate: 20 Hz while driving or touching, 4 Hz when idle, 1 Hz when the page is hidden (saves battery).
  var tkT=0,tkD=50;
  function tkBusy(){
    if(S.rec||S.play||ptrDown>0||bdEditing) return true;
    if(performance.now()-lastInput<3000) return true;
    if(tiltActive()||(C.pad&&C.pad.on&&GP.had)) return true;
    for(var i=0;i<NMAX;i++) if(isActive(i)&&C.ch[i].kind!=='light'&&(rt.t[i]!==0||Math.round(rt.o[i])!==0)) return true;
    return false;
  }
  function tkLoop(){
    clearTimeout(tkT);
    try{tick()}catch(e){}
    tkD=document.hidden?1000:(tkBusy()?50:250);
    tkT=setTimeout(tkLoop,tkD);
  }
  function tkWake(){if(tkD>50){tkD=50;tkLoop()}}
  document.addEventListener('visibilitychange',function(){if(!document.hidden) tkWake()});
  window.mk6Rate=function(){return tkD};
  tkLoop();

  // ---- Home: model card with the hub's ports around its picture (tap a port for a quick panel) + hub tools as rows ----
  var NH={slot:0,sh:null,tt:0};
  var NHPART={m:'Motor M',l:'Motor L',xl:'Motor XL',bg:'Buggy motor',sv:'Servo',lt:'LED lights',mk_m:'MK Motor M',mk_l:'MK Motor L',mk_xl:'MK Motor XL',mk_sv:'MK Servo'};
  function nhPart(i){return (Array.isArray(C.pf)&&C.pf[i])||''}
  function nhIc(d,cls){return '<svg class="'+(cls||'ic')+'" viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'}
  var NHI={bt:'<path d="m7 7 10 10-5 5V2l5 5L7 17" />',bat:'<path d="M22 14v-4" /><rect x="2" y="6" width="16" height="12" rx="2" />',sig:'<path d="M5 18v-2M9.5 18v-5M14 18v-8M18.5 18V7"/>',
    play:'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',rev:'<path d="m16 3 4 4-4 4" /><path d="M20 7H4" /><path d="m8 21-4-4 4-4" /><path d="M4 17h16" />',pen:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />'};
  (function(){var b=$('#dtPrac');if(b) b.addEventListener('click',function(){v2Practice(!store.prefs.practice);nhPaint()})})();
  // Limits: the four pickers show as chips (the select stays for code and screen readers)
  var SELCH=[];
  function selChips(id){
    var s=$('#'+id);if(!s) return;var lb=s.closest('label');if(!lb) return;
    s.classList.add('sel-hid');var g=document.createElement('div');g.className='sel-chips';g.setAttribute('role','radiogroup');
    g.setAttribute('aria-label',(lb.firstChild&&lb.firstChild.textContent||'').trim());
    [].forEach.call(s.options,function(o){var b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('data-v',o.value);b.textContent=o.textContent;
      b.addEventListener('click',function(){if(s.value===o.value) return;s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));paint();feedback('tap')});g.appendChild(b)});
    function paint(){[].forEach.call(g.children,function(b){var on=b.getAttribute('data-v')===s.value;if(b.getAttribute('aria-checked')!==String(on)) b.setAttribute('aria-checked',String(on))})}
    s.addEventListener('change',paint);lb.insertAdjacentElement('afterend',g);paint();SELCH.push(paint);
  }
  ['zoneSel','sfIdle','sfRun','sfWarn'].forEach(selChips);
  // ---- build 223 · picker sheet: the native dropdowns on Gamepad, the sequence editor and the Drive model chip open a list from the bottom ----
  var PK_SCOPE='#padCard select:not(#gpCopy),#tkEd select,.tke select,#dPick',pkOpenEl=null;
  function pkTitle(s){var t=s.getAttribute('aria-label');if(t) return t;var lb=s.closest('label');if(lb){var c=lb.cloneNode(true);[].forEach.call(c.querySelectorAll('select,option,button'),function(x){x.remove()});t=c.textContent.trim();if(t) return t}
    var p=s.previousElementSibling;return p&&p.textContent.trim()?p.textContent.trim().slice(0,60):'Choose'}
  function pkTag(txt){var m=/^([A-F])(\d)?\+?\s*[·:\-]\s*(.+)$/.exec(txt);return m?{tag:m[1]+(m[2]||''),name:m[3],col:pcolOf(m[1])}:null}
  function pkLabel(s){var o=s.options[s.selectedIndex];return o?o.textContent:''}
  function pkSync(b){var s=b._sel;if(!s||!s.isConnected){b.remove();return}var t=pkLabel(s),l=b.querySelector('.pk-l');if(l._t!==t){l._t=t;b.dataset.t=t;var tg=pkTag(t);l.textContent='';if(tg){var i=document.createElement('i');i.className='pk-tg';i.textContent=tg.tag;i.style.background=tg.col||'#3a414c';if(tg.col===PCOL.D) i.style.color='#141414';var sp=document.createElement('span');sp.textContent=tg.name;l.appendChild(i);l.appendChild(sp)}else l.textContent=t}if(b.disabled!==s.disabled) b.disabled=s.disabled;var hd=!!s.hidden;if(b.hidden!==hd) b.hidden=hd;b.classList.toggle('pk-lb',s.classList.contains('haslb'))}
  function pkClose(){if(pkOpenEl){var o=pkOpenEl;pkOpenEl=null;exitGhost(o);o.remove();return true}return false}
  function exitGhost(o){try{if(rmOn()) return;var g=document.createElement('div');g.className='ex-ghost';g.setAttribute('aria-hidden','true');g.innerHTML=o.outerHTML.replace(/\bpk-(ov|sh)\b/g,'pkx-$1').replace(/\bid="[^"]*"/g,'');document.body.appendChild(g);setTimeout(function(){g.remove()},220)}catch(_){}}
  function pkOpen(s){if(s.disabled) return;pkClose();
    var ov=document.createElement('div');ov.className='pk-ov';var sh=document.createElement('div');sh.className='pk-sh';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');
    var title=pkTitle(s);sh.setAttribute('aria-label',title);
    sh.innerHTML='<div class="pk-gr" aria-hidden="true"></div><h3></h3>'+(s.options.length>10?'<input class="txt pk-q" type="search" placeholder="Search" aria-label="Search the list">':'')+'<div class="pk-list" role="listbox"></div>';
    sh.querySelector('h3').textContent=title;ov.appendChild(sh);document.body.appendChild(ov);pkOpenEl=ov;
    var list=sh.querySelector('.pk-list');
    function row(o){var b=document.createElement('button');b.type='button';b.className='pk-it';b.setAttribute('role','option');b.setAttribute('data-v',o.value);var on=o.value===s.value;b.setAttribute('aria-selected',String(on));b.disabled=o.disabled;
      var tg=pkTag(o.textContent);if(tg){b.innerHTML='<i class="pk-tg"></i><span></span>';b.querySelector('i').textContent=tg.tag;b.querySelector('i').style.background=tg.col||'#3a414c';b.querySelector('span').textContent=tg.name}
      else{b.innerHTML='<i class="pk-tg pk-none"></i><span></span>';b.querySelector('span').textContent=o.textContent;b.querySelector('i').textContent=/^(none|off|—|-)/i.test(o.textContent.trim())?'–':'';if(!b.querySelector('i').textContent) b.querySelector('i').remove()}
      if(on) b.insertAdjacentHTML('beforeend','<svg class="pk-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>');return b}
    [].forEach.call(s.children,function(c){if(c.tagName==='OPTGROUP'){var h=document.createElement('div');h.className='pk-gh';h.textContent=c.label;list.appendChild(h);[].forEach.call(c.children,function(o){list.appendChild(row(o))})}else if(c.tagName==='OPTION') list.appendChild(row(c))});
    // build 227: the last channels picked come first under Recent
    var rec=[];try{rec=JSON.parse(localStorage.getItem('mk6pkRec')||'[]')}catch(_){rec=[]}
    var opts=[].slice.call(s.options),tg=opts.filter(function(o){return pkTag(o.textContent)});
    if(tg.length>=5&&rec.length){var ro=[];rec.forEach(function(t){var o=tg.filter(function(x){return pkTag(x.textContent).tag===t})[0];if(o&&o.value!==s.value&&ro.indexOf(o)<0) ro.push(o)});
      if(ro.length){var hd=function(t,c){var h=document.createElement('div');h.className='pk-gh'+(c?' '+c:'');h.textContent=t;return h};var fr=document.createDocumentFragment();fr.appendChild(hd('Recent','pk-rc'));
        ro.slice(0,3).forEach(function(o){var r=row(o);r.classList.add('pk-rc');var ck=r.querySelector('.pk-ck');if(ck) ck.remove();r.setAttribute('aria-selected','false');fr.appendChild(r)});fr.appendChild(hd('All','pk-rc'));list.insertBefore(fr,list.firstChild)}}
    list.addEventListener('click',function(e){var b=e.target.closest('.pk-it');if(!b||b.disabled) return;var v=b.getAttribute('data-v');pkClose();feedback('tap');
      try{var so=[].filter.call(s.options,function(o){return o.value===v})[0],st=so&&pkTag(so.textContent);if(st){rec=rec.filter(function(t){return t!==st.tag});rec.unshift(st.tag);localStorage.setItem('mk6pkRec',JSON.stringify(rec.slice(0,3)))}}catch(_){}
      if(s.value!==v){s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}pkAll()});
    var q=sh.querySelector('.pk-q');if(q) q.addEventListener('input',function(){var t=q.value.trim().toLowerCase();[].forEach.call(list.children,function(x){if(x.classList.contains('pk-gh')||x.classList.contains('pk-rc')){x.hidden=!!t;return}x.hidden=!!t&&x.textContent.toLowerCase().indexOf(t)<0})});
    ov.addEventListener('click',function(e){if(e.target===ov) pkClose()});
    winX(sh,pkClose);winOpen(ov,pkClose);
    var cur=list.querySelector('[aria-selected="true"]');if(cur){cur.scrollIntoView({block:'center'});cur.focus()}}
  window.mk6PickClose=pkClose;
  function pkMake(s){if(s._pk||s.hidden||s.classList.contains('sel-hid')) return;s._pk=1;
    if(s.id==='dPick'){s.classList.add('pk-sel-ov');var lb=s.closest('label');if(lb) lb.addEventListener('click',function(e){e.preventDefault();pkOpen(s)});return}
    var b=document.createElement('button');b.type='button';b.className='pk-btn';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',pkTitle(s));
    b.innerHTML='<span class="pk-l"></span><svg class="pk-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';b._sel=s;
    s.classList.add('pk-sel');s.tabIndex=-1;if(s.parentElement) s.parentElement.classList.add('pk-host');if(s.classList.contains('pmt')) b.classList.add('pk-pmt');s.insertAdjacentElement('afterend',b);
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();pkOpen(s)});
    s.addEventListener('change',function(){pkSync(b)});pkSync(b)}
  var PKN=0,PKT=0,PKW=0;
  function pkAll(){var nw=Date.now();if(nw-PKT>1000){if(PKN>40&&!PKW){PKW=1;try{mk6Err('Picker','refreshed '+PKN+' times in 1 s')}catch(_){}}PKN=0;PKT=nw}PKN++;[].forEach.call(document.querySelectorAll(PK_SCOPE),pkMake);[].forEach.call(document.querySelectorAll('.pk-btn'),pkSync)}
  window.mk6Pick=pkAll;
  (function(){var raf=0,seen=[];var mo=new MutationObserver(function(){if(raf) return;raf=requestAnimationFrame(function(){raf=0;pkAll()})});
    function watch(){['#padCard','.tke'].forEach(function(q){var e=document.querySelector(q);if(e&&seen.indexOf(e)<0){seen.push(e);mo.observe(e,{childList:true,subtree:true})}})}
    watch();pkAll();uiEvery(function(){watch();pkAll()},400)})();
  uiEvery(function(){if(V2.v==='safety') SELCH.forEach(function(f){f()})},700);
  // Gamepad page: four tabs (Sticks, Buttons, Triggers, Feedback); 'all' shows every section
  var GPTAB=window.__mk6GpAll?'all':'s';
  function gpTabApply(){try{gpTabApply0()}catch(x){try{mk6Err('Gamepad tab',x)}catch(_){}}}
  function gpTabApply0(){
    var c=$('#padCard');if(!c) return;var g='s';
    [].forEach.call(c.children,function(e){
      if(e.tagName==='H2'||e.id==='gpBox'||e.id==='gpHow'||e.id==='sGpOn'||e.id==='gpOn'||e.id==='gpTabs') return;
      if(e.classList.contains('gpx-lbl')&&/Buttons|Shoulders/.test(e.textContent)) g='b';
      else if(e.classList.contains('gpx-trg')) g='t';
      else if(e.id==='gpLsBox'||e.id==='gpRsBox') g='s';
      else if(e.tagName==='DETAILS'&&e.id!=='gpLsBox'&&e.id!=='gpRsBox'&&g==='s') g='b';
      else if(e.id==='gpExtras') g='f';
      else if(e.tagName==='P'&&!e.nextElementSibling) g='s';
      if(e.getAttribute('data-gp')!==g) e.setAttribute('data-gp',g)});
    if(GPTAB==='all') c.removeAttribute('data-gtab'); else if(c.getAttribute('data-gtab')!==GPTAB) c.setAttribute('data-gtab',GPTAB);
    [].forEach.call(document.querySelectorAll('#gpTabs button'),function(b){var on=b.getAttribute('data-gt')===GPTAB;if(b.getAttribute('aria-selected')!==String(on)) b.setAttribute('aria-selected',String(on))});
    var tb=$('#gpTabs');if(tb&&tb.hidden!==(GPTAB==='all')) tb.hidden=GPTAB==='all';
  }
  window.mk6GpTab=function(t){GPTAB=t;gpTabApply()};
  (function(){var tb=$('#gpTabs');if(tb) tb.addEventListener('click',function(e){var b=e.target.closest('button[data-gt]');if(!b) return;GPTAB=b.getAttribute('data-gt');gpTabApply();var c=$('#padCard');try{if(tb.getBoundingClientRect().top<0) tb.scrollIntoView({block:'start'})}catch(_){}})})();
  // build 225: a tab tap that did not switch (seen on one phone in build 224) is logged in Error log with what took the tap, and the tab is switched anyway
  // build 228: Clear search on Models, a letter count on Model name, one-time hints
  (function(){var x=$('#mNoneX');if(x) x.addEventListener('click',function(){var m=$('#mSearch');if(m){m.value='';m.dispatchEvent(new Event('input',{bubbles:true}))}feedback('tap')})})();
  (function(){var i=$('#profName'),n=$('#profNameN');if(!i||!n) return;function f(){var t=i.value.length+' / '+(i.maxLength>0?i.maxLength:24);if(n.textContent!==t) n.textContent=t}i.addEventListener('input',f);uiEvery(function(){if(V2.v==='medit') f()},800);f()})();
  function hintOnce(key,host,text,cls){var k='mk6hint_'+key;try{if(localStorage.getItem(k)) return}catch(_){return}if(!host||host.querySelector('.hint1')) return;
    var h=document.createElement('div');h.className='hint1 '+(cls||'');h.setAttribute('role','note');h.textContent=text;host.appendChild(h);
    var done=function(){try{localStorage.setItem(k,'1')}catch(_){}h.remove();document.removeEventListener('pointerdown',done,true)};setTimeout(function(){document.addEventListener('pointerdown',done,true)},300)}
  window.mk6HintOnce=hintOnce;
  uiEvery(function(){if(V2.v==='models'){var c=document.querySelector('#mList .v2-mcard:not(.v2-madd)');if(c) hintOnce('mhold',c,'Hold a model for Pin, Share, Duplicate','hint-card')}
    if(V2.v==='home'||V2.v==='drive'){var tb=$('#tabbar');if(tb&&store.profiles.length<2) hintOnce('plus',tb,'Tap + to make a new model','hint-plus')}},1200);
  // build 228: widget count on each template
  (function(){[].forEach.call(document.querySelectorAll('.tp-c[data-wiz]'),function(b){var k=b.getAttribute('data-wiz'),t=DTPL&&DTPL[k];if(!t||!t.length||b.querySelector('.tp-n')) return;var e=document.createElement('em');e.className='tp-n';e.textContent=t.length+' widgets';b.appendChild(e)})})();
  // build 228: Home drive summary (last drive, today, E-Stops today)
  var DRV={d:'',today:0,last:0,cur:0,seen:0,es:0};
  (function(){try{var o=JSON.parse(localStorage.getItem('mk6drv')||'null');if(o) DRV=Object.assign(DRV,o)}catch(_){}var cut=Date.now()-8*864e5;Object.keys(DRV.days||{}).forEach(function(k){if(new Date(k).getTime()<cut) delete DRV.days[k]})})();
  function drvSave(){try{localStorage.setItem('mk6drv',JSON.stringify(DRV))}catch(_){}}
  var DRVT=Date.now(),DRVS=0;
  setInterval(function(){var now=Date.now(),dt=Math.min(2000,now-DRVT);DRVT=now;var td=v2Today();if(DRV.d!==td){DRV.d=td;DRV.today=0;DRV.es=0}
    var live=!!S.connected&&!document.hidden&&!store.prefs.practice;
    if(live){DRV.cur+=dt;DRV.today+=dt;DRV.seen=now;DRV.days=DRV.days||{};DRV.days[td]=DRV.today;DRV.pm=DRV.pm||{};if(DRV.pmd!==td){DRV.pmd=td;DRV.pm={}}DRV.pm[store.active]=(DRV.pm[store.active]||0)+dt}else if(DRV.cur&&now-DRV.seen>60000){DRV.last=DRV.cur;DRV.cur=0;drvSave()}
    if(live&&now-DRVS>10000){DRVS=now;drvSave()}
    if(V2.v==='home'){drvPaint();wkPaint()}},1000);
  function drvMin(ms){var m=Math.round(ms/60000);return !ms?'—':m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' min'}
  function drvPaint(){var b=$('#nhSum');if(!b||Date.now()<DRVANIM) return;var any=DRV.today>0||DRV.last>0||DRV.cur>0||DRV.es>0;if(b.hidden===any) b.hidden=!any;if(!any) return;
    v2T($('#nhSumL'),drvMin(DRV.cur||DRV.last));v2T($('#nhSumT'),drvMin(DRV.today));v2T($('#nhSumE'),String(DRV.es||0))}
  function wkPaint(){var w=$('#nhWeek');if(!w||w.hidden) return;var days=DRV.days||{},a=[],tot=0,mx=1,nm=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    for(var k=6;k>=0;k--){var d=new Date(Date.now()-k*864e5),key=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),v=k===0?DRV.today:(days[key]||0);a.push([k===0?'Today':nm[d.getDay()],v]);tot+=v;if(v>mx) mx=v}
    var key2=a.map(function(x){return Math.round(x[1]/60000)}).join();if(w._k===key2) return;w._k=key2;
    w.innerHTML='<div class="nh-wkh"><span>THIS WEEK</span><b></b></div><div class="nh-wkb">'+a.map(function(x,i){return '<div><span style="height:'+Math.max(3,Math.round(x[1]/mx*56))+'px"'+(i===6?' class="on"':'')+'></span><small>'+x[0]+'</small></div>'}).join('')+'</div>';
    w.querySelector('b').textContent=drvMin(tot)}
  (function(){var b=$('#nhSum');if(b){b.setAttribute('role','button');b.tabIndex=0;b.setAttribute('aria-label','Drive time. Tap for this week.');b.addEventListener('click',function(){var w=$('#nhWeek');w.hidden=!w.hidden;wkPaint();feedback('tap')})}})();
  // build 229: a backup reminder once a day after 7 days without one
  function bkNag(){var lb=store.prefs.lastBackup,td=v2Today(),first=0;try{if(localStorage.getItem('mk6bkNag')===td) return;first=+localStorage.getItem('mk6first')||0;if(!first){first=Date.now();localStorage.setItem('mk6first',String(first))}}catch(_){return}
    var base=lb||first,dy=Math.floor((Date.now()-base)/864e5);if(dy<7) return;
    try{localStorage.setItem('mk6bkNag',td)}catch(_){}
    toast(lb?'No backup for '+dy+' days':'You have never made a backup',8000,function(){v2Go('backup')},'BACK UP')}
  window.mk6BkNag=bkNag;setTimeout(bkNag,4000);
  window.mk6Drv=function(){return DRV};window.mk6DrvPaint=drvPaint;window.mk6DrvToday=function(id){return DRV.pmd===v2Today()&&DRV.pm?(DRV.pm[id]||0):0};
  (function(){var _se=setEstop;setEstop=function(on){if(on&&!S.estop){var td=v2Today();if(DRV.d!==td){DRV.d=td;DRV.today=0;DRV.es=0}DRV.es=(DRV.es||0)+1;drvSave()}return _se.apply(this,arguments)}})();
  // build 228: Tests › Edit ports from the "set the parts first" note
  (function(){var g=$('#tsNoPartsGo');if(g) g.addEventListener('click',function(){var e=$('#wckEdit');if(e) e.click();feedback('tap')})})();
  // build 232: the tab light. A RING on one tab, or a straight ROD between two: never a curve,
  // never an end left in mid-air. One spring per end; the gap between them is the animation.
  // Drag it along the bar to change tab. Yellow only.
  (function(){var tb=$('#tabbar');if(!tb||!window.requestAnimationFrame) return;
    var NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');sv.setAttribute('class','light');sv.setAttribute('aria-hidden','true');
    sv.innerHTML='<defs><linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cc"/><stop offset=".45" stop-color="#ffc400"/><stop offset="1" stop-color="#f0b400"/></linearGradient></defs><path class="light__halo"/><path class="light__core rim__lit"/><circle class="light__pulse" r="17"/>';
    tb.insertBefore(sv,tb.firstChild);tb.classList.add('has-light');
    var core=sv.querySelector('.light__core'),halo=sv.querySelector('.light__halo'),pul=sv.querySelector('.light__pulse'),due=false,np=0;
    // build 236: a pulse of light the moment the ring closes on its new tab
    function pulse(){if(RM.matches||!pul.animate) return;np++;var on=tb.querySelector('button[data-tab][aria-pressed="true"],#tabPlus[aria-pressed="true"]');if(on&&on.dataset.tab){on.classList.remove('lit-pop');void on.offsetWidth;on.classList.add('lit-pop');setTimeout(function(){on.classList.remove('lit-pop')},500)}pul.setAttribute('cx',vert?cy:to);pul.setAttribute('cy',vert?to:cy);pul.setAttribute('r',TR);
      try{pul.animate([{transform:'scale(1)',opacity:.7},{transform:'scale(1.75)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.7,.3,1)'});
        halo.animate([{opacity:.12},{opacity:.42,offset:.25},{opacity:.12}],{duration:480,easing:'ease-out'})}catch(_){}}
    var R=17,TR=17,ax=0,bx=0,av=0,bv=0,to=0,from=0,cy=0,vert=false,run=false,last=0,ready=false,drag=null,noClick=0;
    var RM={get matches(){return rmOn()}};
    function tabs(){return [].filter.call(tb.querySelectorAll('button[data-tab]'),function(b){return b.offsetParent&&/^(home|drive|models|settings)$/.test(b.getAttribute('data-tab'))})}
    function ctr(b){var i=b.querySelector('svg')||b,r=i.getBoundingClientRect(),t=tb.getBoundingClientRect();return {x:r.left-t.left+r.width/2,y:r.top-t.top+r.height/2}}
    function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
    function draw(){var l=Math.min(ax,bx),r=Math.max(ax,bx),g=r-l,d;
      if(!vert) d='M'+l+','+(cy-R)+'H'+r+'A'+R+','+R+' 0 0 1 '+r+','+(cy+R)+'H'+l+'A'+R+','+R+' 0 0 1 '+l+','+(cy-R)+'Z';
      else d='M'+(cy-R)+','+l+'V'+r+'A'+R+','+R+' 0 0 0 '+(cy+R)+','+r+'V'+l+'A'+R+','+R+' 0 0 0 '+(cy-R)+','+l+'Z';
      core.setAttribute('d',d);halo.setAttribute('d',d);sv.style.setProperty('--speed',Math.min(6,g/22).toFixed(2))}
    function step(h){var trip=Math.abs(to-from)||1;
      av+=(-235*(ax-to)-22*av)*h;ax+=av*h;
      var home=1-ease(Math.abs(bx-to)/trip),KB=62+155*home,CB=2*Math.sqrt(KB)*0.95;
      bv+=(-KB*(bx-to)-CB*bv)*h;bx+=bv*h;R+=(TR-R)*Math.min(1,h*12)}
    function loop(t){var dt=Math.min(0.05,(t-last)/1000||0.016);last=t;var n=Math.max(1,Math.ceil(dt/(1/120)));for(var i=0;i<n;i++) step(dt/n);draw();if(due&&!drag&&Math.abs(ax-bx)<1&&Math.abs(bx-to)<2){due=false;pulse()}
      if(!drag&&Math.abs(ax-to)<0.3&&Math.abs(bx-to)<0.3&&Math.abs(av)<2&&Math.abs(bv)<2&&Math.abs(R-TR)<0.3){ax=bx=to;R=TR;av=bv=0;draw();run=false;return}
      requestAnimationFrame(loop)}
    function kick(){if(run) return;run=true;last=performance.now();requestAnimationFrame(loop)}
    function aim(b,jump){var p=ctr(b),tr=b.id==='tabPlus'?36:17;vert=tb.clientHeight>tb.clientWidth*1.2;var a=vert?p.y:p.x;cy=vert?p.x:p.y;
      if(jump||!ready||RM.matches){R=TR=tr;ax=bx=to=from=a;av=bv=0;ready=true;draw();return}
      if(a===to&&tr===TR) return;TR=tr;from=bx;to=a;due=true;kick()}
    function sync(jump){var on=tb.querySelector('button[data-tab][aria-pressed="true"],#tabPlus[aria-pressed="true"]');sv.style.display=on&&on.offsetParent?'':'none';if(on&&on.offsetParent&&!drag) aim(on,jump)}
    window.mk6Light=function(){return {ax:ax,bx:bx,to:to,run:run,ring:Math.abs(ax-bx)<0.5,r:R,pulses:np}};
    new MutationObserver(function(){sync(false)}).observe(tb,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    var lw=0;window.addEventListener('resize',function(){var w=tb.clientWidth+'x'+tb.clientHeight;if(w===lw) return;lw=w;if(!run) sync(true)});
    setTimeout(function(){sync(true)},0);uiEvery(function(){if(!run&&!drag) sync(true)},2000);
    // drag the light along the bar
    tb.addEventListener('pointerdown',function(e){var b=e.target.closest('button[data-tab]');if(!b||b.getAttribute('aria-pressed')!=='true') return;
      drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,on:false,b:b}},true);
    tb.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id) return;var t=tb.getBoundingClientRect(),dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
      if(!drag.on){if(Math.abs(vert?dy:dx)<10) return;drag.on=true;try{tb.setPointerCapture(e.pointerId)}catch(_){}feedback('tap')}
      e.preventDefault();var a=vert?e.clientY-t.top:e.clientX-t.left,ts=tabs().map(function(x){var p=ctr(x);return vert?p.y:p.x});
      a=Math.max(Math.min.apply(null,ts),Math.min(Math.max.apply(null,ts),a));from=bx;to=a;if(RM.matches){ax=bx=a;draw()}else kick()},true);
    function end(e){if(!drag||e.pointerId!==drag.id) return;var d=drag;drag=null;if(!d.on) return;
      var t=tb.getBoundingClientRect(),a=vert?e.clientY-t.top:e.clientX-t.left,best=null,bd=1e9;
      tabs().forEach(function(x){var p=ctr(x),q=Math.abs((vert?p.y:p.x)-a);if(q<bd){bd=q;best=x}});
      if(best&&best.getAttribute('aria-pressed')!=='true'){best.click();feedback('ok')}else sync(false);noClick=Date.now()}
    tb.addEventListener('pointerup',end,true);tb.addEventListener('pointercancel',function(e){if(drag&&e.pointerId===drag.id){drag=null;sync(false)}},true);
    tb.addEventListener('click',function(e){if(Date.now()-noClick<400&&!e.__mk6){e.stopPropagation();e.preventDefault()}},true);
  })();
  // build 232: motion for pages, sheets, windows and menus (all off with reduced motion)
  (function(){var R=document.documentElement,RMQ={get matches(){return rmOn()}};
    var TABS={home:1,drive:1,models:1,settings:1},prev=R.getAttribute('data-v'),backAt=0;
    var bk=window.mk6Back;if(bk) window.mk6Back=function(){backAt=Date.now();return bk.apply(this,arguments)};
    document.addEventListener('click',function(e){if(e.target.closest('.v2-back,[data-back],.sub-back,.v2-hd > button:first-child')) backAt=Date.now()},true);
    function play(c){if(RMQ.matches) return;var m=document.querySelector('main');if(!m) return;m.classList.remove('pg-fwd','pg-back');void m.offsetWidth;m.classList.add(c);
      clearTimeout(play._t);play._t=setTimeout(function(){m.classList.remove('pg-fwd','pg-back')},400)}
    new MutationObserver(function(){var v=R.getAttribute('data-v');if(v===prev) return;var p=prev;prev=v;
      if(TABS[v]&&TABS[p]) return;
      if(Date.now()-backAt<400||(TABS[v]&&!TABS[p])) play('pg-back');else play('pg-fwd')}).observe(R,{attributes:true,attributeFilter:['data-v']});
    // new windows and menus get their entrance
    new MutationObserver(function(ms){ms.forEach(function(m){[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1&&n.classList&&/(^| )(pk-ov|nh-sheet|mm-pop|sq-menu|lpmenu|md-pop)( |$)/.test(n.className)) n.classList.add('pop-in')})})}).observe(document.body,{childList:true,subtree:false});
    // windows on the pages open with their content easing in
    document.addEventListener('toggle',function(e){var d=e.target;if(!d||!d.classList||!d.classList.contains('nh-li')||!d.open||RMQ.matches) return;d.classList.remove('d-in');void d.offsetWidth;d.classList.add('d-in')},true);
    // swipe a bottom sheet down to close it
    document.addEventListener('pointerdown',function(e){var sh=e.target.closest('.pk-sh,.nh-sheet');if(!sh||e.target.closest('button,input,.pk-list,select,a')&&!e.target.closest('.pk-gr')) return;
      var r=sh.getBoundingClientRect();if(e.clientY-r.top>64) return;var y0=e.clientY,t0=Date.now(),dy=0,id=e.pointerId,on=false;
      function mv(ev){if(ev.pointerId!==id) return;dy=Math.max(0,ev.clientY-y0);if(!on&&dy>6){on=true;sh.style.transition='none'}if(on){sh.style.transform='translateY('+dy+'px)';ev.preventDefault()}}
      function up(ev){if(ev.pointerId!==id) return;document.removeEventListener('pointermove',mv,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);if(!on) return;
        var fast=dy/Math.max(1,Date.now()-t0)>0.6;sh.style.transition='transform .2s cubic-bezier(.2,.8,.2,1)';
        if(dy>90||fast&&dy>30){sh.style.transform='translateY(110%)';setTimeout(function(){if(window.mk6WinClose&&!window.mk6WinClose()){var o=sh.closest('.pk-ov');(o||sh).remove()}},180);feedback('tap')}
        else{sh.style.transform='';setTimeout(function(){sh.style.transition=''},220)}}
      document.addEventListener('pointermove',mv,{capture:true,passive:false});document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true)},true);
  })();
  var GPSEQ=0;
  (function(){var b=$('#gpBtGo');if(b) b.addEventListener('click',function(){if(NB&&NB.btSettings){try{NB.btSettings()}catch(_){}}else toast('Open your phone\'s Bluetooth settings and pair the gamepad.')})})();
  (function(){var tb=$('#gpTabs');if(!tb) return;function nm(e){return e?(e.tagName||'').toLowerCase()+(e.id?'#'+e.id:'')+(e.classList&&e.classList.length?'.'+[].slice.call(e.classList,0,2).join('.'):''):'none'}
    document.addEventListener('pointerup',function(e){if(tb.hidden||!tb.offsetParent) return;var r=tb.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) return;
      var bs=[].slice.call(tb.querySelectorAll('button[data-gt]')),b=bs.filter(function(x){var q=x.getBoundingClientRect();return e.clientX>=q.left&&e.clientX<=q.right})[0];if(!b) return;
      var t=b.getAttribute('data-gt'),tg=nm(e.target),inTb=tb.contains(e.target),my=++GPSEQ;
      setTimeout(function(){if(my!==GPSEQ||GPTAB===t) return;try{mk6Err('Gamepad tab',(inTb?'tap on ':'tap covered by '+tg+' on ')+t+' did not switch (still '+GPTAB+')')}catch(_){}
        GPTAB=t;try{gpTabApply()}catch(x){try{mk6Err('Gamepad tab',x)}catch(_){}}},350)},true)})();
  setTimeout(gpTabApply,0);
  // Drive tools open their page straight away: Record starts recording, Sequences makes the first sequence if there is none
  (function(){
    var r=$('#dtRec');if(r) r.addEventListener('click',function(){v2Go('d-rec')});
    var t=$('#dtTilt');if(t) t.addEventListener('click',function(){v2Go('m-tilt')});
    var q=$('#dtSeq');if(q) q.addEventListener('click',function(){if(!C.seq.length){var n=$('#seqNew');if(n&&!n.disabled) n.click()}v2Go('d-seq')});
  })();

  // ---- build 203 · 5: when the hub link drops, try again up to 5 times with a countdown (motors stay at 0) ----
  var RC={on:false,n:0,left:0,iv:0};
  function rcPaint(cn){
    cn=cn||$('#nhConn');if(!cn) return;
    var on=RC.on;if(cn.classList.contains('rc')!==on) cn.classList.toggle('rc',on);
    v2T(cn.querySelector('b'),on?'Hub link lost — reconnecting':'Hub not connected');
    v2T(cn.querySelector('small'),on?(RC.left>0?'Next try in '+RC.left+' sec':'Trying now')+' · try '+RC.n+' of 5 · motors are at 0':'Hold the hub button for 2 sec, then tap Connect');
    var bt=$('#nhConnGo');if(bt){if(bt.classList.contains('rc')!==on) bt.classList.toggle('rc',on);v2T(bt.lastChild,on?'Stop trying':'Connect')}var bb=$('#bdNoHubGo');if(bb) v2T(bb,on?'Stop trying':'Connect hub');
  }
  function rcStop(){RC.on=false;RC.n=0;clearInterval(RC.iv);RC.iv=0;if(!S.connected&&/^Reconnecting/.test(hubMsg)) hubMsg='';paintLink();rcPaint();nhPaint()}
  function rcNext(){
    clearInterval(RC.iv);RC.n++;
    if(RC.n>5){rcStop();toast('Could not reconnect. Tap Connect to try again.',5000);feedback('warn');return}
    RC.left=3;hubMsg='Reconnecting in 3…';paintLink();rcPaint();
    RC.iv=setInterval(function(){
      if(!RC.on){clearInterval(RC.iv);return}
      if(S.connected){rcStop();return}
      if(S.estop||S.bt===false){rcStop();return}
      RC.left--;
      if(RC.left>0){hubMsg='Reconnecting in '+RC.left+'…';paintLink();rcPaint();return}
      clearInterval(RC.iv);RC.iv=0;rcPaint();zeroAll();
      try{link.click()}catch(_){rcStop()}
    },1000);
  }
  (function(){
    var orig=window.onHubState;if(!orig) return;
    window.onHubState=function(st){
      var was=!!S.connected;orig(st);
      if(st==='ready'){if(RC.on){RC.on=false;clearInterval(RC.iv);RC.iv=0;toast('Hub reconnected.');rcPaint();nhPaint()}return}
      if(st==='connecting') return;
      if(RC.on&&!S.connected&&!RC.iv){rcNext();return}
      if(!RC.on&&was&&st==='error'&&store.prefs.relink&&RH()&&S.bt!==false&&!S.estop){RC.on=true;RC.n=0;var lb=$('#lostBanner');if(lb) lb.hidden=true;rcNext()}
    };
  })();
  window.mk6Rc=function(){return {on:RC.on,n:RC.n,left:RC.left}};

  // ---- build 203 · 1: Identify blinks the light ports of one hub 3 times ----
  var IDF={tm:0,h:-1};
  function hubIdentify(h,btn){
    if(IDF.tm) return;
    if(!S.connected){toast('Connect the hub first, then tap Identify.');return}
    if(S.estop||S.play){toast('Stop E-Stop or the replay first.');return}
    var ls=[];for(var j=0;j<PER;j++){var i=h*PER+j;if(isActive(i)&&C.ch[i]&&C.ch[i].kind==='light') ls.push(i)}
    if(!ls.length){toast('Hub '+(h+1)+' has no light port to blink. Set one as Light in Hub wiring.',4500);return}
    var card=btn&&btn.closest('.hubc'),n=0;IDF.h=h;if(card) card.classList.add('idf');
    var step=function(){var on=n%2===0;ls.forEach(function(i){setT(i,on?100:0,false,true)});
      if(btn) btn.lastChild.textContent=on?'Blinking… '+(Math.floor(n/2)+1)+'/3':'Blinking…';
      n++;if(n<6){IDF.tm=setTimeout(step,350);return}
      IDF.tm=0;IDF.h=-1;if(card) card.classList.remove('idf');if(btn) btn.lastChild.textContent='Identify'};
    step();feedback('tap');
  }
  [].forEach.call(document.querySelectorAll('.hubc-id'),function(b){b.addEventListener('click',function(){hubIdentify(+b.getAttribute('data-h'),b)})});
  window.mk6Identify=hubIdentify;

  // ---- build 203 · 8: press and hold a widget's title for its channel details ----
  var WI={el:null};
  function wInfoClose(){if(WI.el){WI.el.remove();WI.el=null}}
  function wInfo(head,it,text){
    wInfoClose();
    var d=document.createElement('div');d.className='winfo';d.setAttribute('role','dialog');
    var h='<div class="wi-h"><b></b><button type="button" aria-label="Close"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button></div><small class="wi-k"></small>';
    var vs=[];chRoles(it).forEach(function(r){var v=chGet(it,r.k);if(v>=0&&vs.indexOf(v)<0) vs.push(v)});
    var ttl=it.lbl||(vs.length?(C.ch[vs[0]]||{}).name:'')||CHKN[it.k]||'Widget';
    d.innerHTML=h;d.querySelector('b').textContent=ttl;d.querySelector('.wi-k').textContent=CHKN[it.k]||'Widget';
    if(!vs.length){var p0=document.createElement('p');p0.textContent='This widget has no channel.';d.appendChild(p0)}
    vs.forEach(function(v){
      var c=C.ch[v]||{},s=(v/PER)|0,o=Math.round(rt.o[v]||0);
      var rows=[['Port',tagOf(v)+' · '+(c.name||'')],['Hub','Hub '+(s+1)+(C.hubNames&&C.hubNames[s]?' · '+C.hubNames[s]:'')],['Type',c.kind==='light'?'Light':'Motor'],
        ['Output now',c.kind==='light'?(o?'On':'Off'):(o>0?'+':'')+o+'%'],['Curve',cvName(c.cv||[25,50,75])+(c.inv?' · reversed':'')],['Max',(c.max||100)+'%']];
      var g=document.createElement('dl');rows.forEach(function(r){var dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=r[0];dd.textContent=r[1];g.appendChild(dt);g.appendChild(dd)});d.appendChild(g);
    });
    d.querySelector('.wi-h button').addEventListener('click',wInfoClose);
    document.body.appendChild(d);WI.el=d;
    var r=head.getBoundingClientRect(),w=Math.min(280,innerWidth-24),x=Math.max(12,Math.min(innerWidth-w-12,r.left)),y=r.bottom+6;
    d.style.width=w+'px';d.style.left=x+'px';
    var hh=d.offsetHeight;if(y+hh>innerHeight-12) y=Math.max(12,r.top-hh-6);d.style.top=y+'px';
    feedback('hold');
  }
  window.mk6WInfoBind=function(head,it,text){
    var t=0,x0=0,y0=0,fired=false;
    head.addEventListener('pointerdown',function(e){if(bdEditing) return;fired=false;x0=e.clientX;y0=e.clientY;clearTimeout(t);t=setTimeout(function(){fired=true;wInfo(head,it,text)},550)});
    head.addEventListener('pointermove',function(e){if(t&&Math.hypot(e.clientX-x0,e.clientY-y0)>8){clearTimeout(t);t=0}});
    ['pointerup','pointercancel','pointerleave'].forEach(function(k){head.addEventListener(k,function(){clearTimeout(t);t=0})});
    head.addEventListener('click',function(e){if(fired){e.stopPropagation();e.preventDefault();fired=false}},true);
    head.addEventListener('contextmenu',function(e){e.preventDefault()});
  };
  window.mk6WInfo=wInfo;
  document.addEventListener('pointerdown',function(e){if(WI.el&&!WI.el.contains(e.target)) wInfoClose()},true);


  // ---- build 223 · windows: the same × at the top right; Back closes the window on top first ----
  var WINS=[];
  function winOpen(el,close){WINS.push({el:el,close:close})}
  window.mk6WinClose=function(){while(WINS.length){var w=WINS.pop();if(w.el&&w.el.isConnected&&!w.el.hidden){w.close();return true}}return false};
  var WINX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  function winX(box,close,attr){if(!box) return null;var o=box.querySelector(':scope > .win-x');if(o) return o;var b=document.createElement('button');b.type='button';b.className='win-x';b.setAttribute('aria-label','Close');if(attr) b.setAttribute('data-a',attr);
    b.innerHTML=WINX;b.addEventListener('click',function(e){e.stopPropagation();feedback('tap');close()});box.insertBefore(b,box.firstChild);box.classList.add('has-x');return b}
  window.mk6WinX=winX;
  // build 224: every pop-up window (.gedit) gets the × and closes on Back, with or without its own code
  function winAuto(ov){if(ov._wa) return;ov._wa=1;var bx=ov.querySelector('.gbox')||ov.firstElementChild;if(!bx) return;
    var cn=[].filter.call(bx.querySelectorAll('button'),function(b){return /^(Cancel|Close)$/i.test(b.textContent.trim())&&!b.classList.contains('pri')})[0];
    var close=function(){if(cn&&cn.isConnected) cn.click(); else ov.remove()};
    if(cn) cn.classList.add('win-old');
    if(!bx.querySelector('.win-x')) winX(bx,close);winOpen(ov,close)}
  window.mk6WinAuto=winAuto;
  new MutationObserver(function(ms){ms.forEach(function(m){[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1&&n.classList&&n.classList.contains('gedit')) winAuto(n)})})}).observe(document.body,{childList:true});
  // the fixed dialogs on the board get the × too; their old Cancel / Close / Done buttons go
  [['#jcDlg','#jcDone'],['#lxDlg','#lxX'],['#dashTpl','#dbTplX']].forEach(function(q){var d=$(q[0]),c=$(q[1]);if(!d||!c) return;c.classList.add('win-old');winX(d.querySelector('.dtpl-in'),function(){c.click()})});
  (function(){var cs=$('#calSheet');if(cs) winX(cs.querySelector('.cal-sh'),function(){window.mk6CalSheet&&window.mk6CalSheet()})})();
  // ---- build 208 · share a model as a QR code, scan one from another phone ----
  // The code holds the model without its recordings (they are too big for a code), deflated and base64url'd: "MK6M1:<data>".
  function libLoad(src,name,cb){if(window[name]) return cb(window[name]);var s=document.createElement('script');s.src=src;s.onload=function(){cb(window[name]||null)};s.onerror=function(){cb(null)};document.head.appendChild(s)}
  function b64u(buf){var b=new Uint8Array(buf),s='';for(var i=0;i<b.length;i+=0x8000) s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function ub64(t){t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4) t+='=';var s=atob(t),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++) b[i]=s.charCodeAt(i);return b}
  function zip(str){if(typeof CompressionStream==='undefined') return Promise.reject(new Error('nozip'));return new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()}
  function unzip(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}
  var QR_MAX=2900;
  // leave out whatever equals a fresh model (the other phone fills it back in); kept only if it reads back the same
  function qrSlim(cfg){var base=baseCfg(),out={},same=function(a,b){return JSON.stringify(a)===JSON.stringify(b)};
    Object.keys(cfg).forEach(function(k){
      if(k==='ch'&&Array.isArray(cfg.ch)){out.ch=cfg.ch.map(function(x,i){var o={},b=base.ch[i]||{};if(!x) return 0;Object.keys(x).forEach(function(q){if(!same(x[q],b[q])) o[q]=x[q]});return Object.keys(o).length?o:0});
        while(out.ch.length&&out.ch[out.ch.length-1]===0) out.ch.pop();return}
      if(k==='dgv'||!same(cfg[k],base[k])) out[k]=cfg[k]});
    try{var A=sanitizeCfg(JSON.parse(JSON.stringify(out))),B=sanitizeCfg(JSON.parse(JSON.stringify(cfg))),ok=true;
      Object.keys(A).concat(Object.keys(B)).forEach(function(k){if(!same(A[k],B[k])) ok=false});if(ok) return out}catch(_){}
    return cfg}
  function qrPayload(p){var cfg=JSON.parse(JSON.stringify(p.cfg||{}));cfg.rec=[];
    (cfg.seq||[]).forEach(function(q){if(q&&q.rec) delete q.rec});
    cfg=qrSlim(cfg);
    var json=JSON.stringify({app:'mk6console',version:3,share:1,profiles:[{name:p.name,label:p.label||'',cfg:cfg}]});
    return zip(json).then(function(b){return 'MK6M1:'+b64u(b)})}
  function qrSheet(build){var sh=document.createElement('div');sh.className='qr-sh';sh.setAttribute('role','dialog');
    sh.innerHTML='<div class="qr-in"><div class="qr-gr"></div></div>';var inn=sh.firstChild;
    var close=function(){if(sh._stop) sh._stop();sh.remove();document.removeEventListener('keydown',esc)};
    var esc=function(e){if(e.key==='Escape') close()};document.addEventListener('keydown',esc);
    sh.addEventListener('click',function(e){if(e.target===sh) close()});
    document.body.appendChild(sh);build(inn,close,sh);
    Array.prototype.forEach.call(inn.querySelectorAll('.qr-acts .btn'),function(b){var t=b.textContent.trim();if(t==='Close'||t==='Cancel') b.remove();else if(b.getAttribute('data-a')==='f') b.classList.add('pri')});
    var qa=inn.querySelector('.qr-acts');if(qa&&!qa.children.length) qa.hidden=true;
    winX(inn,close,'x');winOpen(sh,close);return sh}
  function qrShow(){var p=activeProfile();if(!p) return;
    qrSheet(function(inn,close){
      inn.insertAdjacentHTML('beforeend','<h3></h3><p>Scan it in MK6 Console on another phone (Models › Scan a model code). Hubs, channels, board and sequences come along; recordings stay here.</p><div class="qr-box"></div><p class="qr-st"></p><div class="qr-acts"><button class="btn" type="button" data-a="x">Close</button><button class="btn pri" type="button" data-a="f">Share file</button></div>');
      inn.querySelector('h3').textContent=tr2('Share')+' “'+profLbl(p)+'”';
      inn.querySelector('[data-a=x]').addEventListener('click',close);
      inn.querySelector('[data-a=f]').addEventListener('click',function(){close();var b=$('#mShare');if(b) b.click()});
      var box=inn.querySelector('.qr-box'),st=inn.querySelector('.qr-st');st.textContent='Making the code…';
      qrPayload(p).then(function(txt){
        if(txt.length>QR_MAX){box.hidden=true;st.textContent='This model is too big for one code. Use Share file instead.';return}
        libLoad('vendor/qrcode.min.js','qrcode',function(q){if(!q){st.textContent='Could not make the code.';return}
          var qr=q(0,'L');qr.addData(txt,'Byte');qr.make();box.innerHTML=qr.createSvgTag({cellSize:4,margin:0,scalable:true});box.setAttribute('data-len',txt.length);st.textContent='';window.mk6QrText=txt})
      },function(){box.hidden=true;st.textContent='This phone cannot make codes. Use Share file instead.'})
    })}
  window.mk6QrShow=qrShow;
  v2Click('#mQr',qrShow);
  function qrAccept(txt){
    if(!/^MK6M1:[A-Za-z0-9_-]+$/.test(txt||'')) return Promise.reject(new Error('notmk6'));
    return unzip(ub64(txt.slice(6))).then(function(json){if(window.onSharedModel) window.onSharedModel(json)})}
  window.mk6QrAccept=qrAccept;
  function qrScan(){
    qrSheet(function(inn,close,sh){
      inn.insertAdjacentHTML('beforeend','<h3>Scan a model code</h3><p>Point the camera at the code on the other phone.</p><div class="qr-cam"><video playsinline muted></video><i></i></div><p class="qr-st">Starting the camera…</p><div class="qr-acts"><button class="btn" type="button">Cancel</button></div>');
      inn.querySelector('.qr-acts .btn').addEventListener('click',close);
      var v=inn.querySelector('video'),st=inn.querySelector('.qr-st'),stream=null,tm=0,done=false,cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true}),det=null,jsqr=null;
      sh._stop=function(){done=true;clearTimeout(tm);if(stream) stream.getTracks().forEach(function(t){t.stop()})};
      var found=function(txt){if(done) return;
        if(!/^MK6M1:/.test(txt)){st.textContent='That code is not an MK6 model.';return}
        done=true;feedback('ok');qrAccept(txt).then(function(){close()},function(){done=false;st.textContent='Could not read that model. Try again.'})};
      var tick=function(){if(done) return;
        if(v.readyState>=2&&v.videoWidth){
          if(det){det.detect(v).then(function(r){if(r&&r[0]) found(r[0].rawValue)},function(){});}
          else if(jsqr){var w=Math.min(640,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);var r=jsqr(cx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'});if(r&&r.data) found(r.data)}}
        tm=setTimeout(tick,250)};
      var go=function(){
        if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){st.textContent='This phone cannot use the camera here.';return}
        navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false}).then(function(s){if(done){s.getTracks().forEach(function(t){t.stop()});return}
          stream=s;v.srcObject=s;v.play().catch(function(){});st.textContent='Looking for a code…';tick()},
          function(){st.textContent='Camera not allowed. Allow the camera for MK6 Console and try again.'})};
      var useJs=function(){libLoad('vendor/jsqr.min.js','jsQR',function(j){if(!j){st.textContent='Could not load the code reader.';return}jsqr=j;go()})};
      if(window.BarcodeDetector){try{BarcodeDetector.getSupportedFormats().then(function(f){if(f.indexOf('qr_code')>=0){det=new BarcodeDetector({formats:['qr_code']});go()}else useJs()},useJs)}catch(_){useJs()}}
      else useJs();
    })}
  window.mk6QrScan=qrScan;
  v2Click('#mScan',qrScan);


  // ---- build 214 · drag to reorder the Drive tools and Hub tools rows (grip on the left; Alt+↑/↓ with the keyboard) ----
  var GRIP='<span class="ro-g" aria-hidden="true"><svg viewBox="0 0 10 16"><circle cx="2.5" cy="3" r="1.4"/><circle cx="7.5" cy="3" r="1.4"/><circle cx="2.5" cy="8" r="1.4"/><circle cx="7.5" cy="8" r="1.4"/><circle cx="2.5" cy="13" r="1.4"/><circle cx="7.5" cy="13" r="1.4"/></svg></span>';
  function roRows(box){return Array.prototype.filter.call(box.children,function(e){return e.classList.contains('nh-li')&&e.id})}
  function roApply(box,key){var ord=store.prefs[key]||[];if(!ord.length) return;var rows=roRows(box),by={};rows.forEach(function(r){by[r.id]=r});
    ord.forEach(function(id){if(by[id]){box.appendChild(by[id]);delete by[id]}});rows.forEach(function(r){if(by[r.id]) box.appendChild(r)})}
  function roSave(box,key){store.prefs[key]=roRows(box).map(function(r){return r.id});save()}
  function roInit(box,key){if(!box) return;roApply(box,key);box.classList.add('ro-box');
    roRows(box).forEach(function(r){if(!r.querySelector('.ro-g')) (r.tagName==='DETAILS'?r.querySelector('summary'):r).insertAdjacentHTML('afterbegin',GRIP)});
    var D=null;
    box.addEventListener('pointerdown',function(e){var g=e.target.closest('.ro-g');if(!g||!box.contains(g)) return;e.preventDefault();e.stopPropagation();
      var row=g.closest('.nh-li'),rows=roRows(box).filter(function(r){return r.offsetParent!==null}),from=rows.indexOf(row);if(from<0) return;
      var rects=rows.map(function(r){return r.getBoundingClientRect()}),gap=rows.length>1?Math.max(0,rects[1].top-rects[0].bottom):10;
      D={row:row,rows:rows,rects:rects,from:from,to:from,y0:e.clientY,step:rects[from].height+gap,moved:false,id:e.pointerId};
      try{g.setPointerCapture(e.pointerId)}catch(_){}
      row.classList.add('ro-drag');box.classList.add('ro-on');feedback('tap')},true);
    box.addEventListener('pointermove',function(e){if(!D||e.pointerId!==D.id) return;e.preventDefault();
      var dy=e.clientY-D.y0;if(Math.abs(dy)>3) D.moved=true;
      var R=D.rects,f=D.from,n=R.length,lo=R[0].top-R[f].top-8,hi=R[n-1].bottom-R[f].bottom+8;dy=Math.max(lo,Math.min(hi,dy));
      D.row.style.transform='translateY('+dy+'px) scale(1.02)';
      var top=R[f].top+dy,bot=R[f].bottom+dy,to=f;
      for(var k=f+1;k<n;k++) if(bot>R[k].top+R[k].height/2) to=k;
      for(k=f-1;k>=0;k--) if(top<R[k].top+R[k].height/2) to=k;
      if(to!==D.to){D.to=to;feedback('tick');
        D.rows.forEach(function(r,k){if(r===D.row) return;var sh=0;if(D.from<to&&k>D.from&&k<=to) sh=-D.step;else if(D.from>to&&k<D.from&&k>=to) sh=D.step;r.style.transform=sh?'translateY('+sh+'px)':''})}},true);
    var end=function(e){if(!D||(e&&e.pointerId!==D.id)) return;var d=D;D=null;
      box.classList.add('ro-snap');d.rows.forEach(function(r){r.style.transform=''});d.row.classList.remove('ro-drag');box.classList.remove('ro-on');
      if(d.to!==d.from){var ref=d.rows[d.to];if(d.to>d.from) ref.after(d.row); else ref.before(d.row);roSave(box,key);feedback('ok')}
      requestAnimationFrame(function(){requestAnimationFrame(function(){box.classList.remove('ro-snap')})});
      if(d.moved){var stop=function(ev){ev.stopPropagation();ev.preventDefault();box.removeEventListener('click',stop,true)};box.addEventListener('click',stop,true);setTimeout(function(){box.removeEventListener('click',stop,true)},400)}};
    box.addEventListener('pointerup',end,true);box.addEventListener('pointercancel',end,true);
    box.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.ro-g')){e.stopPropagation();e.preventDefault()}},true);
    box.addEventListener('keydown',function(e){if(!e.altKey||(e.key!=='ArrowUp'&&e.key!=='ArrowDown')) return;var row=e.target.closest('.nh-li');if(!row||row.parentNode!==box) return;e.preventDefault();var fo=e.target;
      var rows=roRows(box),i=rows.indexOf(row),j=i+(e.key==='ArrowUp'?-1:1);if(j<0||j>=rows.length) return;
      if(j<i) rows[j].before(row); else rows[j].after(row);(fo||row).focus();roSave(box,key);feedback('tick')});
  }
  // build 219 · 3b: Models › Restore from backup opens the file picker here (the web page shows the paste box in Backup)
  (function(){var b=document.getElementById('mBkGo');if(b) b.addEventListener('click',function(){feedback('tap');var im=document.getElementById('imBtn');if(im) im.click();if(!NB) v2Go('backup')})})();
  roInit(document.getElementById('dTools'),'dtOrd');roInit(document.getElementById('nhTools'),'htOrd');roInit(document.getElementById('dgTools'),'dgOrd');
  window.mk6Reorder=function(which,ids){var box=document.getElementById(which==='hub'?'nhTools':which==='diag'?'dgTools':'dTools'),key=which==='hub'?'htOrd':which==='diag'?'dgOrd':'dtOrd';if(ids){store.prefs[key]=ids;roApply(box,key);save()}return roRows(box).map(function(r){return r.id})};
  // ---- build 203 · 7: battery saver (Settings › Sound & connection) ----
  function sc2Paint(){var sv=$('#sSaver');if(sv) sv.setAttribute('aria-checked',String(!!store.prefs.saver))}
  (function(){var sv=$('#sSaver');if(sv) sv.addEventListener('click',function(){store.prefs.saver=!store.prefs.saver;save();sc2Paint();feedback('tap')});sc2Paint()})();
  uiEvery(function(){if(V2.v==='s-ctl') sc2Paint()},1000);
  function nhOffTxt(i){var c=C.ch[i]||{},pt=nhPart(i);if(pt&&NHPART[pt]) return NHPART[pt];return c.kind==='light'?'Light':'Motor'}
  // build 215 · B: the board's Connect card uses the same action as Home; × hides it until the app restarts
  (function(){var g=$('#bdNoHubGo'),x=document.querySelector('#bdNoHub .bl-x');if(g) g.addEventListener('click',function(){var b=$('#nhConnGo');if(b) b.click()});
    if(x) x.addEventListener('click',function(){$('#bdNoHub').classList.add('gone');feedback('tap')})})();
  (function(){var b=$('#nhConnGo');if(b) b.addEventListener('click',function(){if(RC.on){rcStop();toast('Stopped reconnecting.');return}if(S.bt===false){$('#btBtn').click();return}v2Conn()})})();
  // what the port really gets: Reverse flips the sign (−100 … 0 … +100)
  function nhOut(i){var c=C.ch[i]||{},o=Math.round(rt.o[i]||0);return c.kind!=='light'&&c.inv?-o:o}
  function nhVal(i){var c=C.ch[i]||{},o=nhOut(i);if(c.kind==='light') return o?'ON':'OFF';return (o>0?'+':o<0?'−':'')+Math.abs(o)+'%'}
  function nhSlots(){var a=activeSlots();return a.length?a:[0]}
  function errNew(){var t=0;for(var k=0;k<ERRLOG.length;k++) t+=ERRLOG[k].n||1;var sn=0;try{sn=+localStorage.getItem('mk6errSeen')||0}catch(_){}if(sn>t){sn=t;try{localStorage.setItem('mk6errSeen',String(t))}catch(_){}}return t-sn}
  window.mk6ErrNew=errNew;
  function errSeen(){var t=0;for(var k=0;k<ERRLOG.length;k++) t+=ERRLOG[k].n||1;try{localStorage.setItem('mk6errSeen',String(t))}catch(_){}}
  (function(){var b=$('#errBox');if(b) b.addEventListener('toggle',function(){if(b.open) errSeen()})})();
  setInterval(function(){var b=$('#errBox');if(b&&b.open&&b.offsetParent&&errNew()>0) errSeen()},1000);
  function nhPaint(){
    var hero=$('#nhHero');if(!hero) return;
    var sl=nhSlots();if(sl.indexOf(NH.slot)<0) NH.slot=sl[0];
    var p=activeProfile()||{};
    v2T($('#nhName'),profLbl(p));
    var md=document.querySelector('#dMode [aria-pressed=true]'),nCh=activeIdx().length;
    v2T($('#nhSub'),sl.length+(sl.length===1?' hub':' hubs')+' · '+nCh+(nCh===1?' channel':' channels')+(md?' · '+md.textContent.trim():''));
    // hub tabs (two or three hubs)
    var tb=$('#nhTabs'),tk=sl.join(',')+'|'+NH.slot+'|'+(S.connected?1:0);
    tb.hidden=sl.length<2;
    if(!tb.hidden&&tb._k!==tk){tb._k=tk;tb.innerHTML='';sl.forEach(function(s){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(s===NH.slot));
      var nm=(C.hubNames&&C.hubNames[C.hubs[s]])||('Hub '+(s+1));b.innerHTML='<span></span><i'+(S.connected?' class="on"':'')+'></i>';b.querySelector('span').textContent=nm;
      b.addEventListener('click',function(){NH.slot=s;nhPaint()});tb.appendChild(b)})}
    // picture: the model's photo, else the hub
    var pic=$('#nhPic'),img=$('#nhImg'),src=C.photo||'img/pf/hubpic.webp';
    if(img.getAttribute('src')!==src) img.setAttribute('src',src);
    pic.classList.toggle('ph',!!C.photo);pic.classList.toggle('off',!S.connected);
    // ports round the picture
    var box=$('#nhChips'),idx=[];for(var j=0;j<PER;j++){var ii=NH.slot*PER+j;if(isActive(ii)) idx.push(ii)}
    var ck=idx.map(function(i){return i+':'+tagOf(i)+':'+(C.ch[i]||{}).name}).join('|');
    if(box._k!==ck){box._k=ck;box.innerHTML='';
      idx.forEach(function(i,n){var b=document.createElement('button');b.type='button';b.className='nh-chip';b.setAttribute('data-i',i);
        b.style.setProperty('--c',pcolOf(tagOf(i))||'#7c8698');b.querySelector&&0;b.innerHTML='<i></i><span><b></b><em></em></span><u><s></s></u>';
        b.querySelector('i').textContent=tagOf(i);b.querySelector('b').textContent=(C.ch[i]||{}).name||'';var tc=pcolOf(tagOf(i));if(tc) b.querySelector('i').style.color=pcolInk(tc);
        b.addEventListener('click',function(){nhSheet(i)});box.appendChild(b)})}
    nhLive();
    // hub tool summaries
    var lk=$('#lkChip');
    var used=activeIdx().filter(function(i){return !!nhPart(i)}).length;
    v2T($('#nhWire small'),used?used+' / '+activeIdx().length+' ports':'Set up');var nwr=$('#nhWire');if(nwr&&nwr.classList.contains('wire-0')!==!used) nwr.classList.toggle('wire-0',!used);
    var bt=($('#wrBud')||{}).textContent||'',am=bt.match(/([\d.]+)\s*A(?![A-Za-z])/),pc=bt.match(/(\d+)%\s*of/);
    v2T($('#nhBud small'),am?(am[1]+' A'+(pc?' · '+pc[1]+'%':'')):'—');
    if(!nhPaint._tt||Date.now()-nhPaint._tt>2000){nhPaint._tt=Date.now();var tdn=(C.wckAt?1:0)+(C.calAt?1:0),pr=null;try{pr=window.mk6Problems&&window.mk6Problems()}catch(_){}if(pr&&!pr.list.length) tdn++;nhPaint._td=tdn}
    var tdv=nhPaint._td||0,cs=$('#nhCal small');if(cs&&cs._td!==tdv){cs._td=tdv;cs.innerHTML='<svg class="ts-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle class="ts-rf" cx="18" cy="18" r="15" stroke-dasharray="'+(tdv*31.4).toFixed(1)+' 94.2"/></svg>'+tdv+' of 3 done'}
    // build 226 · 1: new errors show on Link diagnostics and as a dot on Home, until Error log is opened
    var en=errNew(),dg=$('#nhDiag'),ds=$('#nhDiag small');
    if(dg&&dg.classList.contains('err-new')!==(en>0)) dg.classList.toggle('err-new',en>0);
    if(ds){if(en>0){var ek='e'+en;if(ds._ek!==ek){ds._ek=ek;ds.innerHTML='<b class="err-n"></b>new';ds.firstChild.textContent=en>99?'99+':String(en)}}
      else{var dv=S.connected&&lk&&!lk.hidden&&lk.textContent?lk.textContent:'—';if(ds._ek){ds._ek='';ds.textContent=dv}v2T(ds,dv)}}
    var ht=document.querySelector('#tabbar [data-tab=home]');if(ht&&ht.classList.contains('err-dot')!==(en>0)) ht.classList.toggle('err-dot',en>0);
    v2T($('#nhHubs small'),sl.length+(sl.length===1?' hub':' hubs'));
    var drc=$('#dtRec'),ron=!!S.rec;if(drc&&drc.getAttribute('aria-pressed')!==String(ron)) drc.setAttribute('aria-pressed',String(ron));
    if(ron){var el=Math.floor((performance.now()-S.rec.start)/1000);v2T($('#dtRec small'),'● '+Math.floor(el/60)+':'+('0'+el%60).slice(-2))}
    else v2T($('#dtRec small'),C.rec.length?C.rec.length+(C.rec.length===1?' recording':' recordings'):'● Record');
    v2T($('#dtSeq small'),C.seq.length?C.seq.length+(C.seq.length===1?' sequence':' sequences'):'+ New');
    var qn=C.seq.filter(function(q){return !q.nq}).length+C.rec.filter(function(q){return q.btn}).length;v2T($('#dtQa small'),qn?qn+(qn===1?' button':' buttons'):'+ Add');
    // build 226 · 2: an empty tool shows a yellow pill to start straight away
    [['#dtRec',!ron&&!C.rec.length],['#dtSeq',!C.seq.length],['#dtQa',!qn]].forEach(function(q){var e=$(q[0]);if(e&&e.classList.contains('dt-new')!==q[1]) e.classList.toggle('dt-new',q[1])});
    v2T($('#dtTilt small'),C.tilt&&C.tilt.on?'On':'Off');
    var dtl=$('#dtTilt'),ton=!!(C.tilt&&C.tilt.on);if(dtl&&dtl.getAttribute('aria-pressed')!==String(ton)) dtl.setAttribute('aria-pressed',String(ton));
    var gpz=null;try{gpz=[].filter.call((navigator.getGamepads&&navigator.getGamepads())||[],Boolean)[0]}catch(_){}
    var hpd=$('#hpad'),hpm=hpd&&!hpd.hidden?(hpd.textContent.match(/(\d+)%/)||[]):[];
    v2T($('#dtPad small'),gpz?((/054c|sony|wireless controller|dualshock/i.test(gpz.id)?'PS4':'Ready')+(hpm[1]?' · '+hpm[1]+'%':'')):'Not found');
    var dpd=$('#dtPad');if(dpd&&dpd.classList.contains('pad-on')!==!!gpz) dpd.classList.toggle('pad-on',!!gpz);
    var pr=!!store.prefs.practice,dp=$('#dtPrac');if(dp){dp.setAttribute('aria-pressed',String(pr));v2T(dp.querySelector('small'),pr?'On':'Off')}
  }
  function nhLive(){
    var cn=$('#nhConn');if(cn){var cvis=!S.connected||RC.on;if(cn.hidden===cvis) cn.hidden=!cvis;rcPaint(cn)}
    [].forEach.call(document.querySelectorAll('#nhChips .nh-chip'),function(b){var i=+b.getAttribute('data-i'),v=S.connected?nhVal(i):nhOffTxt(i),e=b.querySelector('em');
      if(e.textContent!==v) e.textContent=v;if(e.classList.contains('nh-off')===!!S.connected) e.classList.toggle('nh-off',!S.connected);var o=S.connected?Math.round(rt.o[i]||0):0,idle=!o;if(b.classList.contains('idle')!==idle) b.classList.toggle('idle',idle);var w=Math.min(100,Math.abs(o))+'%',sb=b.querySelector('u s');if(sb.style.width!==w) sb.style.width=w});
    if(NH.sh) nhSheetLive();
  }
  uiEvery(function(){if(V2.v==='home') nhPaint(); else if(V2.v==='drive') nhPaint(); else if(V2.v==='m-pad') gpTabApply()},700);
  uiEvery(function(){if(V2.v==='home'||NH.sh) nhLive()},150);
  // quick panel for one port: live power on an LED bar (green, yellow, red from the centre), Test 1.5 s, Reverse, Rename
  function nhSheetClose(){if(!NH.sh) return;nhTestStop();NH.sh.d.remove();NH.sh.p.remove();NH.sh=null}
  function nhTestStop(){if(NH.tt){clearTimeout(NH.tt);NH.tt=0;if(NH.sh){setT(NH.sh.i,0,false);NH.sh.p.querySelector('[data-a=test]').setAttribute('aria-pressed','false')}}}
  function nhSheet(i){
    nhSheetClose();
    var c=C.ch[i]||{},d=document.createElement('div');d.className='nh-dim';
    var p=document.createElement('div');p.className='nh-sheet';p.setAttribute('role','dialog');p.setAttribute('aria-label',tagOf(i)+' '+(c.name||''));
    var s=(i/PER)|0,port='ABCDEF'[i%PER],part=nhPart(i),pn=part&&NHPART[part]?NHPART[part]:'';
    p.innerHTML='<div class="nh-grab"></div><div class="nh-sh-h" style="--c:'+(pcolOf(tagOf(i))||'#7c8698')+'"><i></i><div><input type="text" maxlength="24" aria-label="Channel name"><small></small></div></div>'+
      '<div class="nh-big"></div><div class="nh-led" aria-hidden="true">'+(function(){var h='';for(var k=9;k>=0;k--) h+='<i data-k="-'+k+'"></i>';h+='<em></em>';for(k=0;k<10;k++) h+='<i data-k="'+k+'"></i>';return h})()+'</div><div class="nh-pbl"><span>−100</span><span>0</span><span>+100</span></div>'+
      '<div class="nh-acts"><button type="button" data-a="test" aria-pressed="false">'+nhIc(NHI.play)+'<span>Test 1.5 s</span></button><button type="button" data-a="rev" aria-pressed="'+(!!c.inv)+'">'+nhIc(NHI.rev)+'<span>Reverse</span></button><button type="button" data-a="ren">'+nhIc(NHI.pen)+'<span>Rename</span></button></div>';
    p.querySelector('.nh-sh-h i').textContent=tagOf(i);var tc2=pcolOf(tagOf(i));if(tc2) p.querySelector('.nh-sh-h i').style.color=pcolInk(tc2);
    var inp=p.querySelector('input');inp.value=c.name||'';
    p.querySelector('.nh-sh-h small').textContent=((C.hubNames&&C.hubNames[C.hubs[s]])||('Hub '+(s+1)))+' · port '+port+(pn?' · '+pn:'');
    if(c.kind==='light'){p.querySelector('[data-a=rev]').disabled=true;p.querySelector('.nh-pbl').innerHTML='<span>OFF</span><span></span><span>ON</span>'}
    document.body.appendChild(d);document.body.appendChild(p);NH.sh={i:i,d:d,p:p};winX(p,nhSheetClose);
    d.addEventListener('click',nhSheetClose);
    inp.addEventListener('change',function(){var v=inp.value.trim();if(!v){inp.value=C.ch[i].name;return}C.ch[i].name=v;syncChannel(i);syncSticks();save();nhPaint();toast('Renamed: '+tagOf(i)+' '+v)});
    p.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b) return;var a=b.getAttribute('data-a');
      if(a==='ren'){inp.focus();inp.select();return}
      if(a==='rev'){C.ch[i].inv=!C.ch[i].inv;syncChannel(i);save();b.setAttribute('aria-pressed',String(!!C.ch[i].inv));toast(tagOf(i)+(C.ch[i].inv?' reversed':' normal direction'));feedback('ok');return}
      if(a==='test'){
        if(NH.tt) return;
        if(!S.connected){toast('Connect the hub first.');return}
        if(S.estop||S.play||S.rec){toast('Release E-Stop and stop any sequence or recording first.');return}
        b.setAttribute('aria-pressed','true');
        noteInput();setT(i,c.kind==='light'?100:C.testPwr,false);feedback('ok');
        NH.tt=setTimeout(function(){NH.tt=0;setT(i,0,false);if(NH.sh) NH.sh.p.querySelector('[data-a=test]').setAttribute('aria-pressed','false')},1500);
      }});
    nhSheetLive();
  }
  function nhSheetLive(){
    var i=NH.sh.i,o=nhOut(i),big=NH.sh.p.querySelector('.nh-big'),v=S.connected?nhVal(i):'—';
    if(big.textContent!==v) big.textContent=v;big.classList.toggle('idle',!o);
    // LED bar: 10 segments each way from the centre; lit up to the power, green to 50, yellow to 80, red above
    var lt=(C.ch[i]||{}).kind==='light',n=lt?(o?10:0):Math.min(10,Math.round(Math.abs(o)/10)),side=o<0?-1:1;
    NH.sh.p.querySelectorAll('.nh-led i').forEach(function(e){var k=+e.getAttribute('data-k'),neg=e.getAttribute('data-k').charAt(0)==='-',kk=Math.abs(k);
      var on=!!o&&(lt?!neg:(neg===(side<0)))&&kk<n,col=on?(kk<5?'g':kk<8?'y':'r'):'';if(e.getAttribute('data-c')!==col) e.setAttribute('data-c',col)})
  }
  // build 159: every button, row and switch gives the same short tap (widgets on the board keep their own feel)
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('button,.btn,.v2-li,[role=switch],[role=button]');
    if(!b||b.disabled||b.closest('.bdw,.bk-cv')) return;mk6Hap('tap')},true);
  v2Click('#nhSwitch',function(){v2Go('models')});
  window.mk6Nh={paint:nhPaint,close:nhSheetClose,open:nhSheet,isOpen:function(){return !!NH.sh}};
  nhPaint();

  // ---- Kids mode: every channel capped at a power limit, no editing, settings or deleting; a 4-digit PIN leaves it ----
  var KIDD={el:null};
  function kidOn(){return !!(store.prefs.kid&&store.prefs.kid.on)}
  function kidPaint(){
    var k=store.prefs.kid||{},on=kidOn();
    R2.classList.toggle('kid',on);
    var v=$('#sKidV');if(v) v.textContent=on?('On · '+k.lim+'%'):'Off';
    var b=$('#kidBadge');
    if(!b){var bi=document.querySelector('.bar-in');if(bi){b=document.createElement('button');b.type='button';b.id='kidBadge';b.className='kid-badge';
      b.innerHTML='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" /><path d="M15 12h.01" /><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" /><path d="M9 12h.01" /></svg><span></span>';
      b.addEventListener('click',function(){kidExit()});var pl=$('#v2Pill');bi.insertBefore(b,pl?pl.nextSibling:bi.firstChild)}}
    if(b){b.hidden=!on;b.querySelector('span').textContent='Kids · '+(k.lim||40)+'%';b.setAttribute('aria-label','Kids mode, '+(k.lim||40)+'%. Tap to leave (PIN).')}
  }
  function kidClose(){if(KIDD.el){KIDD.el.remove();KIDD.el=null}}
  // a sheet with an optional power slider and a 4-digit PIN pad
  function kidSheet(setup,done){
    kidClose();
    var k=store.prefs.kid,lim=k.lim||40,pin='',hold=0;
    var d=document.createElement('div');d.className='kid-dlg';d.setAttribute('role','dialog');d.setAttribute('aria-label',setup?'Kids mode':'Leave kids mode');
    d.innerHTML='<div class="kid-in">'+
      (setup?'<div class="kid-h"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" /><path d="M15 12h.01" /><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" /><path d="M9 12h.01" /></svg><b>Kids mode</b></div>'+
        '<div class="kid-lab">POWER LIMIT</div><div class="kid-lim"><input type="range" min="20" max="80" step="5" aria-label="Power limit"><output></output></div>'+
        '<p class="kid-n">No Edit, no settings, no deleting. Every channel is capped.</p><div class="kid-lab">CHOOSE A 4-DIGIT PIN</div>'
        :'<div class="kid-h"><b>Leave kids mode</b></div><div class="kid-lab kid-fg" role="button" tabindex="0">Enter the PIN · forgot it? Hold here 10 s</div>')+
      '<div class="kid-dots"><i></i><i></i><i></i><i></i></div>'+
      '<div class="kid-pad">'+[1,2,3,4,5,6,7,8,9].map(function(n){return '<button type="button" data-n="'+n+'">'+n+'</button>'}).join('')+
      '<span class="kid-sp" aria-hidden="true"></span><button type="button" data-n="0">0</button><button type="button" data-x="b" aria-label="Delete digit">⌫</button></div>'+
      (setup?'<button type="button" class="kid-go" disabled>Start kids mode</button>':'')+'</div>';
    document.body.appendChild(d);KIDD.el=d;
    winX(d.querySelector('.kid-in'),kidClose);winOpen(d,kidClose);d.addEventListener('click',function(e){if(e.target===d) kidClose()});
    var rng=d.querySelector('input[type=range]'),out=d.querySelector('output');
    function paint(){[].forEach.call(d.querySelectorAll('.kid-dots i'),function(x,n){x.classList.toggle('on',n<pin.length)});
      if(rng){rng.value=lim;out.textContent=lim+'%';rng.style.setProperty('--f',((lim-20)/60*100)+'%')}
      var g=d.querySelector('.kid-go');if(g) g.disabled=pin.length!==4}
    if(rng) rng.addEventListener('input',function(){lim=+rng.value;paint()});
    d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;
      if(b.hasAttribute('data-n')){if(pin.length<4){pin+=b.getAttribute('data-n');feedback('tap')}
        if(!setup&&pin.length===4){if(pin===k.pin){kidClose();done()}else{d.querySelector('.kid-dots').classList.add('bad');feedback('warn');setTimeout(function(){pin='';var q=d.querySelector('.kid-dots');if(q) q.classList.remove('bad');paint()},450)}}}
      else if(b.getAttribute('data-x')==='b') pin=pin.slice(0,-1);
      else if(b.getAttribute('data-x')==='c'){kidClose();return}
      else if(b.classList.contains('kid-go')&&pin.length===4){kidClose();done(lim,pin);return}
      paint()});
    var fg=d.querySelector('.kid-fg');
    if(fg){fg.addEventListener('pointerdown',function(){clearTimeout(hold);hold=setTimeout(function(){kidClose();done()},10000)});
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){fg.addEventListener(ev,function(){clearTimeout(hold)})})}
    paint();
  }
  function kidStart(){
    kidSheet(true,function(lim,pin){store.prefs.kid={on:true,lim:lim,pin:pin};save();kidPaint();
      if(bdEditing){var be=$('#bdEdit');if(be) be.click()}
      if(TK.el&&!TK.el.hidden) tkClose();
      v2Go('drive');toast('Kids mode on: every channel is limited to '+lim+'%.',3500);feedback('ok')});
  }
  function kidExit(){
    if(!kidOn()) return;
    kidSheet(false,function(){store.prefs.kid.on=false;save();kidPaint();toast('Kids mode off.');feedback('ok')});
  }
  // ---- long notes fold to one line with an (i) button that opens them (checked on every screen as it is shown) ----
  function noteFold(){
    [].forEach.call(document.querySelectorAll('main .note, main p:not(.rec-stat)'),function(e){
      if(e.classList.contains('nf')||e.closest('.nf-row,.kid-dlg,.bke,.v2-empty')||e.textContent.trim().length<=110) return;
      var r=e.getBoundingClientRect();if(!r.width) return;
      var w=document.createElement('div');w.className='nf-row';e.parentNode.insertBefore(w,e);w.appendChild(e);e.classList.add('nf');
      var b=document.createElement('button');b.type='button';b.className='nf-i';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Show more');w.appendChild(b);
      b.addEventListener('click',function(){var o=w.classList.toggle('open');b.setAttribute('aria-expanded',String(o));b.setAttribute('aria-label',o?'Show less':'Show more')});
    });
  }
  window.mk6NoteFold=noteFold;
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.v2-foldh,summary')) setTimeout(noteFold,80)},true); // a folded card or a <details> opening shows new notes
  setTimeout(noteFold,300);
  window.mk6Kid={on:kidOn,exit:kidExit,start:kidStart};
  v2Click('#sKid',function(){if(kidOn()) kidExit(); else kidStart()});
  kidPaint();
  // ---- Gamepad extras: vibration, light bar and touchpad (native, PadExtras.java) ----
  (function(){
    var box=document.getElementById('gpExtras');if(!box) return;
    function cfg(){var g=store.prefs.gpx;if(!g||typeof g!=='object') g=store.prefs.gpx={};
      if(!g.rb) g.rb={on:true,st:70,ev:{estop:1,link:1,mode:1,rec:0,seq:0,weak:1}};if(g.rb.spd===undefined) g.rb.spd=false;if(g.rb.ev.weak===undefined) g.rb.ev.weak=1;if(g.rb.ev.free===undefined) g.rb.ev.free=1;
      if(!g.ti) g.ti={on:false,c:-1,deg:35,inv:false};
      if(!g.lt) g.lt={m:'mode',col:'#ffc400',br:60,stop:1,bat:1};if(g.lt.ds===undefined) g.lt.ds=1;
      if(!g.tp) g.tp={on:false,click:'estop',dbl:'seq1'};
      return g}
    var CAPS={};
    function caps(){try{CAPS=NB&&NB.padCaps?JSON.parse(NB.padCaps()||'{}'):{}}catch(_){CAPS={}}return CAPS}
    var EVN=[['estop','E-Stop'],['free','E-Stop off'],['link','Hub lost'],['weak','Weak signal'],['mode','Mode change'],['rec','Recording'],['seq','Sequence done']];
    var ACT=[['','Nothing'],['estop','E-Stop'],['stop','Stop all channels'],['mode','Next drive mode'],['seq1','Quick sequence 1'],['seq2','Quick sequence 2'],['rec','Record / stop recording']];
    var SW=['#ffc400','#1D9E75','#3b8fe0','#E24B4A','#9b6cf0','#ffffff'];
    var MODECOL=['#1D9E75','#3b8fe0','#E24B4A'];
    // ---- vibration ----
    function rumble(ms,mul){var g=cfg();if(!g.rb.on||!(NB&&NB.padRumble)) return;try{NB.padRumble(Math.round(g.rb.st*2.55*(mul||1)),ms)}catch(_){}}
    var PAT={estop:[[320,1]],free:[[90,.8]],link:[[140,1],[140,1]],weak:[[70,.9],[70,.9],[70,.9]],mode:[[60,.7]],rec:[[110,.8]],seq:[[90,.8],[90,.8]]};
    window.mk6PadEv=function(k){
      if(k==='estop'||k==='estopoff'||k==='mode') ltPaint();
      var g=cfg(),key=k==='estopoff'?'free':k;if(!key||!g.rb.ev[key]) return;
      var t=0;(PAT[key]||[]).forEach(function(q){setTimeout(function(){rumble(q[0],q[1])},t);t+=q[0]+120})};
    // ---- light bar ----
    var LT={last:null,iv:0,ph:0};
    function hex(c,br){var n=parseInt(c.slice(1),16),f=br/100;return (0xff<<24|Math.round(((n>>16)&255)*f)<<16|Math.round(((n>>8)&255)*f)<<8|Math.round((n&255)*f))>>>0}
    function modeIdx(){var lm=store.prefs.lim||[];for(var i=0;i<lm.length;i++) if(lm[i]&&lm[i].l===C.limit) return i;return 1}
    function ltWant(){var g=cfg().lt,bat=-1;if(g.m==='off'&&!(g.stop&&S.estop)) return 0;
      if(g.stop&&S.estop) return LT.ph?hex('#E24B4A',100):hex('#300000',100);
      if(g.ds&&dsLow()) return LT.ph?hex('#ffc400',Math.max(40,g.br)):hex('#2a2000',100);
      try{bat=NB&&NB.battery?+NB.battery():-1}catch(_){}
      if(g.bat&&bat>=0&&bat<=15) return hex('#ffc400',g.br);
      if(g.m==='off') return 0;
      if(g.m==='pow'){var p=powNow();return hex(p>.75?'#E24B4A':p>.4?'#EF9F27':p>.03?'#1D9E75':'#0b3d2c',g.br)}
      if(g.m==='model') return hex(modelCol(),g.br);
      return hex(g.m==='one'?g.col:MODECOL[modeIdx()]||'#3b8fe0',g.br)}
    function modelCol(){if(C.lbc) return C.lbc;var k=0,id=String(store.active||'');for(var i=0;i<id.length;i++) k=(k*31+id.charCodeAt(i))>>>0;return SW[k%SW.length]}
    // how hard the motors are working now: the biggest output of any motor channel (0..1)
    function powNow(){var m=0;activeIdx().forEach(function(i){if(isLight(i)) return;var v=Math.abs(+(rt.o[i]!=null?rt.o[i]:rt.t[i])||0);if(v>m) m=v});return Math.min(1,m/100)}
    // feel the speed: a soft rumble that grows with motor power, and the light bar by power, while a hub is linked
    var SPD={iv:0,lastB:-1};
    function spdTick(){var g=cfg();if(document.hidden||S.estop) return;var p=powNow();
      // works with or without a hub: the rumble grows from nothing to the set strength with the power
      if(g.rb.on&&g.rb.spd&&p>.03) try{NB&&NB.padRumble&&NB.padRumble(Math.max(6,Math.round(g.rb.st*2.55*p)),200)}catch(_){}
      if(g.lt.m==='pow'){var b=Math.round(p*10);if(b!==SPD.lastB){SPD.lastB=b;ltSend(ltWant())}}}
    function spdSync(){var g=cfg(),need=(g.rb.on&&g.rb.spd)||g.lt.m==='pow';if(need&&!SPD.iv) SPD.iv=setInterval(spdTick,160);if(!need&&SPD.iv){clearInterval(SPD.iv);SPD.iv=0}}
    function ltSend(v){if(v===LT.last) return;LT.last=v;try{NB&&NB.padLight&&NB.padLight(v|0)}catch(_){}}
    function ltPaint(){var g=cfg().lt;clearInterval(LT.iv);LT.iv=0;
      if(g.stop&&S.estop){LT.ph=1;LT.iv=setInterval(function(){LT.ph=1-LT.ph;ltSend(ltWant())},420)}
      else if(g.ds&&dsLow()){LT.ph=1;LT.iv=setInterval(function(){LT.ph=1-LT.ph;ltSend(ltWant())},900)}
      ltSend(ltWant())}
    window.mk6PadLight=ltPaint;
    // ---- the controller's own battery: header chip, a warning at 15%, slow yellow light bar at 20% ----
    var DSB={pct:-1,chg:false,warned:false};
    function dsLow(){return DSB.pct>=0&&DSB.pct<=20&&!DSB.chg}
    function dsPoll(){var o={};try{o=NB&&NB.padBattery?JSON.parse(NB.padBattery()||'{}'):{}}catch(_){o={}}
      var was=dsLow();DSB.pct=typeof o.pct==='number'?o.pct:-1;DSB.chg=!!o.chg;
      var el=document.getElementById('hpad');if(el){el.hidden=DSB.pct<0;if(DSB.pct>=0){el.textContent='\u00b7 \ud83c\udfae '+DSB.pct+'%'+(DSB.chg?' \u26a1':'');el.classList.toggle('low',DSB.pct<=15&&!DSB.chg)}}
      if(DSB.pct>=0&&DSB.pct<=15&&!DSB.chg&&!DSB.warned){DSB.warned=true;toast(tr2('Controller battery low')+' · '+DSB.pct+'%. '+tr2('Charge it before you drive again.'),6000);rumble(200,.8)}
      if(DSB.pct>25||DSB.chg) DSB.warned=false;
      if(was!==dsLow()){LT.last=null;ltPaint()}}
    window.mk6DsPoll=dsPoll;
    setInterval(function(){if(!document.hidden) dsPoll()},30000);
    setInterval(function(){if(!document.hidden){LT.last=null;ltPaint()}},30000);
    window.addEventListener('gamepadconnected',function(){LT.last=null;setTimeout(function(){caps();uiPaint();dsPoll();ltPaint();tpSync()},400)});
    window.addEventListener('gamepaddisconnected',function(){setTimeout(dsPoll,400)});
    // ---- tilt the controller to steer (its own motion sensor) ----
    var TI={last:null};
    function tiSync(){var g=cfg().ti;try{NB&&NB.padTilt&&NB.padTilt(!!(g.on&&g.c>=0))}catch(_){}if(!(g.on&&g.c>=0)&&TI.last!==null){var c=TI.c;TI.last=null;if(c>=0) setT(c,0,true)}}
    window.onPadTilt=function(x,y,z){var g=cfg().ti;if(!g.on||g.c<0) return;x=+x;y=+y;z=+z;
      var roll=Math.atan2(x,Math.sqrt(y*y+z*z))*180/Math.PI;if(g.inv) roll=-roll;
      var el=document.getElementById('gpeTiRaw');if(el&&document.getElementById('gpeTi').open) el.textContent=tr2('Tilt')+' '+roll.toFixed(0)+'°';
      if(!S.connected||S.estop) return;var dz=3,a=Math.abs(roll),v=a<=dz?0:(roll<0?-1:1)*Math.min(1,(a-dz)/Math.max(5,g.deg-dz));
      var out=Math.round(v*100);TI.c=g.c;if(out!==TI.last){TI.last=out;if(out) noteInput();setT(g.c,out,true)}};
    // ---- touchpad ----
    var TP={ct:0};
    function tpSync(){var g=cfg().tp;try{NB&&NB.padTouch&&NB.padTouch(!!g.on)}catch(_){}}
    function quick(n){var l=(C.seq||[]).filter(function(x){return !x.nq&&x.tk&&x.tk.b.length});var q=l[n];if(!q){toast(tr2('No quick sequence there.'));return}
      if(!S.connected){toast(tr2('Connect the hub first.'));return}if(typeof runSeq==='function') runSeq(q.id)}
    function nextMode(d){var lm=store.prefs.lim||[];if(!lm.length) return;var i=(modeIdx()+(d||1)+lm.length)%lm.length,b=document.getElementById('limP'+i);if(b){b.click();v2Mode(true);toast(tr2(MDN[i]||'Mode'),1200)}}
    function pow(d){C.limit=Math.max(10,Math.min(100,(C.limit||100)+d));save();if(typeof syncSettings==='function') syncSettings();v2Mode(true);toast(tr2('Power')+' '+C.limit+'%',1200)}
    function act(a,dir){noteInput();
      if(a==='estop'){if(!S.estop) setEstop(true);return}
      if(a==='stop'){zeroAll();return}
      if(a==='mode'){nextMode(dir||1);return}
      if(a==='pow'){pow(dir<0?-10:10);return}
      if(a==='seq1'){quick(0);return}if(a==='seq2'){quick(1);return}
      if(a==='seq'){quick(dir<0?1:0);return}
      if(a==='rec'){recToggleDash();return}}
    function tpRaw(t){var el=document.getElementById('gpeTpRaw');if(el&&document.getElementById('gpeTp').open) el.textContent=t}
    // touchpad click (Android passes only the click; one click waits a moment in case a second one follows)
    window.onPadTouch=function(k){
      var g=cfg().tp;if(!g.on||k!=='c') return;tpRaw(tr2('Touchpad click')+' · '+new Date().toLocaleTimeString());
      if(g.dbl){if(TP.ct){clearTimeout(TP.ct);TP.ct=0;act(g.dbl);rumble(40,.6);return}
        TP.ct=setTimeout(function(){TP.ct=0;act(g.click);rumble(40,.6)},350);return}
      act(g.click);rumble(40,.6)};
    // ---- settings UI ----
    function sel(id,list,val){var e=document.getElementById(id);e.innerHTML=list.map(function(q){return '<option value="'+q[0]+'">'+tkEsc(tr2(q[1]))+'</option>'}).join('');e.value=val||''}
    function uiPaint(){var g=cfg(),c=CAPS,nat=!!(NB&&NB.padCaps);
      var cp=document.getElementById('gpeCaps');
      cp.innerHTML=!nat?tkEsc(tr2('Vibration, light bar and touchpad work in the Android app.')):!c.name?tkEsc(tr2('Connect the controller to see what it supports.')):
        '<b>'+tkEsc(c.name)+'</b><br>'+[['rumble','Vibration'],['light','Light bar'],['tilt','Tilt'],['touch','Touchpad']].map(function(q){return '<i class="'+(c[q[0]]?'ok':'no')+'">'+(c[q[0]]?'✓ ':'✕ ')+tkEsc(tr2(q[1]))+'</i>'}).join('')+(c.api&&c.api<31?'<br>'+tkEsc(tr2('Light bar needs Android 12 or newer.')):'');
      document.getElementById('gpeRb').classList.toggle('na',nat&&!!c.name&&!c.rumble);
      document.getElementById('gpeLt').classList.toggle('na',nat&&!!c.name&&!c.light);
      document.getElementById('gpeTp').classList.toggle('na',nat&&!!c.name&&!c.touch);
      document.getElementById('gpeRbOn').checked=!!g.rb.on;document.getElementById('gpeRb').classList.toggle('rb-off',!g.rb.on);document.getElementById('gpeRbSpd').checked=!!g.rb.spd;document.getElementById('gpeRbSt').value=g.rb.st;document.getElementById('gpeRbStO').textContent=g.rb.st+'%';
      document.getElementById('gpeRbEv').innerHTML=EVN.map(function(q){return '<button type="button" data-ev="'+q[0]+'" aria-pressed="'+!!g.rb.ev[q[0]]+'">'+tkEsc(tr2(q[1]))+'</button>'}).join('');
      [].forEach.call(document.querySelectorAll('#gpeLtM [data-m]'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-m')===g.lt.m))});
      var sw=document.getElementById('gpeLtSw'),cur=g.lt.m==='model'?modelCol():g.lt.col;sw.hidden=g.lt.m!=='one'&&g.lt.m!=='model';sw.innerHTML=SW.map(function(c){return '<button type="button" data-c="'+c+'" style="background:'+c+'" aria-label="'+c+'" aria-pressed="'+(c===cur)+'"></button>'}).join('');
      document.getElementById('gpeLtBr').value=g.lt.br;document.getElementById('gpeLtBrO').textContent=g.lt.br+'%';
      document.getElementById('gpeLtStop').checked=!!g.lt.stop;document.getElementById('gpeLtBat').checked=!!g.lt.bat;document.getElementById('gpeLtDs').checked=!!g.lt.ds;
      document.getElementById('gpeTpOn').checked=!!g.tp.on;
      document.getElementById('gpeTi').classList.toggle('na',nat&&!!c.name&&!c.tilt);
      document.getElementById('gpeTiOn').checked=!!g.ti.on;document.getElementById('gpeTiInv').checked=!!g.ti.inv;document.getElementById('gpeTiDeg').value=g.ti.deg;document.getElementById('gpeTiDegO').textContent=g.ti.deg+'°';
      var tc=document.getElementById('gpeTiC');tc.innerHTML='<option value="-1">'+tkEsc(tr2('Pick a channel'))+'</option>'+activeIdx().filter(function(i){return !isLight(i)}).map(function(i){return '<option value="'+i+'">'+tagOf(i)+' · '+tkEsc(C.ch[i].name)+'</option>'}).join('');tc.value=String(g.ti.c);
      var rows=document.getElementById('gpeTpRows');
      rows.innerHTML=[['gpeTpClick','Click','click',ACT],['gpeTpDbl','Double click','dbl',ACT]].map(function(q){return '<label>'+tkEsc(tr2(q[1]))+'<select id="'+q[0]+'" data-k="'+q[2]+'"></select></label>'}).join('');
      sel('gpeTpClick',ACT,g.tp.click);sel('gpeTpDbl',ACT,g.tp.dbl);
}
    window.mk6GpePaint=function(){caps();uiPaint()};
    function ch(){save();uiPaint();LT.last=null;ltPaint();tpSync();spdSync();tiSync()}
    box.addEventListener('change',function(e){var t=e.target,g=cfg();
      if(t.id==='gpeRbOn') g.rb.on=t.checked;else if(t.id==='gpeRbSpd') g.rb.spd=t.checked;else if(t.id==='gpeTiOn') g.ti.on=t.checked;else if(t.id==='gpeTiInv') g.ti.inv=t.checked;else if(t.id==='gpeTiC') g.ti.c=+t.value;else if(t.id==='gpeLtStop') g.lt.stop=t.checked;else if(t.id==='gpeLtBat') g.lt.bat=t.checked;else if(t.id==='gpeLtDs') g.lt.ds=t.checked;
      else if(t.id==='gpeTpOn') g.tp.on=t.checked;
      else if(t.getAttribute('data-k')) g.tp[t.getAttribute('data-k')]=t.value;
      else return;ch()});
    box.addEventListener('input',function(e){var t=e.target,g=cfg();
      if(t.id==='gpeRbSt'){g.rb.st=+t.value;document.getElementById('gpeRbStO').textContent=t.value+'%';save()}
      if(t.id==='gpeTiDeg'){g.ti.deg=+t.value;document.getElementById('gpeTiDegO').textContent=t.value+'°';save()}
      if(t.id==='gpeLtBr'){g.lt.br=+t.value;document.getElementById('gpeLtBrO').textContent=t.value+'%';save();ltPaint()}});
    box.addEventListener('click',function(e){var b=e.target.closest('button');if(!b) return;var g=cfg();
      if(b.hasAttribute('data-ev')){var k=b.getAttribute('data-ev');g.rb.ev[k]=g.rb.ev[k]?0:1;ch();if(g.rb.ev[k]) window.mk6PadEv(k);return}
      if(b.hasAttribute('data-m')){g.lt.m=b.getAttribute('data-m');ch();return}
      if(b.closest('#gpeLtSw')&&b.hasAttribute('data-c')){if(g.lt.m==='model'){C.lbc=b.getAttribute('data-c')}else g.lt.col=b.getAttribute('data-c');ch();return}
      if(b.id==='gpeRbTest'){if(!(NB&&NB.padRumble)){toast(tr2('Vibration works in the Android app.'));return}if(!caps().rumble){toast(tr2('This controller does not report vibration to the phone.'));}rumble(250,1);return}});
    // the light bar follows the model; tilt and the light come back after the app was in the background
    window.mk6GpeModel=function(){LT.last=null;ltPaint();if(document.getElementById('gpeTiC')) uiPaint()};
    document.addEventListener('visibilitychange',function(){if(!document.hidden){LT.last=null;ltPaint();tiSync()}});
    caps();uiPaint();dsPoll();ltPaint();tpSync();spdSync();tiSync();
  })();

  // ---- Tests page: Calibration, Hub wiring check and Battery are three tabs of one page ----
  (function(){
    var box=document.getElementById('wrChkBox'),home=box&&box.parentNode,next=box&&box.nextSibling,slot=document.getElementById('wckSlot');
    var TS={h:1,'h-cal':1,'h-wck':1,'h-bud':1};
    function partOfPort(i){return C.pf&&C.pf[i]}
    function tsPaint(){
      var hubs=document.getElementById('wckHubs');if(!hubs) return;var sl=activeSlots(),h='';
      sl.forEach(function(sn){var n=0,row='';for(var p=0;p<PER;p++){var i=sn*PER+p;if(!isActive(i)) continue;var on=!!partOfPort(i);if(on) n++;
          row+='<span class="'+(on?'':'no')+'"><i'+(on?' style="background:'+tkCol(i)+'"':'')+'>'+tagOf(i)+'</i>'+(on?tkEsc(C.ch[i].name):'')+'</span>'}
        h+='<div class="ts-hub"><div class="ts-hh"><span>'+tkEsc((C.hubNames&&C.hubNames[sn])||(tr2('Hub')+' '+(sn+1)))+'</span><em class="'+(n?'ok':'warn')+'">'+(n?n+' '+tr2(n===1?'part':'parts'):tr2('No parts set'))+'</em></div><div class="ts-ports">'+row+'</div></div>'});
      hubs.innerHTML=h;
      var busy=window.mk6WrChk&&window.mk6WrChk.busy(),any=window.mk6WrChk&&window.mk6WrChk.ports().length>0;
      var st=document.getElementById('wckStart');(st.querySelector('.tl')||st).textContent=tr2(busy?'Stop check':'Check wiring');st.disabled=!busy&&!any;
      var lb=document.getElementById('tsLights');lb.hidden=!lightsOf().length;(lb.querySelector('.tl')||lb).textContent=tr2(LB?'Stop blinking':'Blink all lights');
      document.getElementById('wckQuiet').setAttribute('aria-pressed',String(!!(C.cal&&C.cal.lo)));
      var tnp=document.getElementById('tsNoParts');if(tnp&&tnp.hidden!==(any||!!busy)) tnp.hidden=any||!!busy;
      document.getElementById('tsAll').disabled=!!busy;document.getElementById('wckCard').classList.toggle('busy',!!busy);
      var ph=document.getElementById('tsPhone'),p=-1;try{if(NB&&NB.battery) p=+NB.battery()}catch(e){}
      if(ph){ph.hidden=!(p>=0);if(p>=0){var b=document.getElementById('tsPhoneV');b.textContent=p+'%';b.className=p<=15?'low':''}}
      var gg=document.getElementById('tsGauge'),wb=document.getElementById('wrBudget');
      if(gg){gg.hidden=!(p>=0);if(p>=0){gg.className='ts-gauge'+(p<=15?' low':p<=30?' warn':'');document.getElementById('tsGArc').setAttribute('stroke-dasharray',(p*.75).toFixed(1)+' 100');
        v2T(document.getElementById('tsGTx'),p+'%');v2T(document.getElementById('tsGB'),p<=15?'Charge soon':p<=30?'Getting low':'Good to drive');v2T(document.getElementById('tsGS'),p<=30?'Plug in before a long session':'Enough for a long session')}}
      if(wb){wb.classList.toggle('ghas',p>=0);wb.classList.toggle('nohub',!S.connected)}
      var nh=document.getElementById('tsNoHub');if(nh) nh.hidden=!!S.connected;
    }
    window.mk6TsPaint=tsPaint;
    // all light channels blink together three times (quick check of the light wiring)
    var LB=null;
    function lightsOf(){return activeIdx().filter(function(i){return isLight(i)||partOfPort(i)==='lt'})}
    function lbStop(){if(!LB) return;clearInterval(LB.iv);LB.ls.forEach(function(i){setT(i,0,false,true)});LB=null;tsPaint()}
    function lbStart(){var ls=lightsOf();if(!ls.length){toast(tr2('No light channels in this model.'));return}
      if(!S.connected){toast(tr2('Connect the hub first.'));return}if(S.estop){toast(tr2('Release E-Stop first.'));return}
      var n=0;noteInput();LB={ls:ls,iv:setInterval(function(){n++;var on=n%2===1;ls.forEach(function(i){setT(i,on?Math.max(tsPwr(),60):0,false,true)});if(n>=6) lbStop()},300)};
      ls.forEach(function(i){setT(i,Math.max(tsPwr(),60),false,true)});toast(tr2('Every light should blink 3 times.'),3000);tsPaint()}
    window.mk6LbStop=lbStop;
    document.getElementById('tsLights').addEventListener('click',function(){if(LB) lbStop();else lbStart()});
    document.getElementById('wckQuiet').addEventListener('click',function(){var cf=C.cal||{};cf.lo=!cf.lo;C.cal=cf;save();if(window.mk6CalPaint) window.mk6CalPaint();tsPaint();feedback('tap')});
    // Drive reminder: until this model has been calibrated (and its ports set), with a way to the tests and a way to hide it
    function hasParts(){return activeIdx().some(function(i){return !!partOfPort(i)})}
    // build 208: setup steps on the Home model card (Wiring › Tests › Calibrate) instead of a reminder strip on Drive
    var NS=[['Wiring','Tell the app which motor or light sits on each port of each hub.','Start wiring'],['Tests','Spin each port for a moment to check that it turns the right way.','Run the tests'],['Calibrate','Time each motor so speeds and directions match when you drive.','Calibrate now']];
    function dwPaint(){var el=document.getElementById('nhSetup');if(!el) return;
      var act=activeIdx().length>0,st=[hasParts(),!!C.wckAt,!!C.calAt],n=st.filter(Boolean).length;
      // shown until hidden with × (also when all three are done, then all ticked); an older Drive-strip dismissal does not hide it
      var show=act&&!C.setHide;if(el.hidden===show) el.hidden=!show;if(!show) return;el.classList.toggle('nh-done',n===3);
      var nx=st.indexOf(false);
      el.querySelectorAll('.nh-step').forEach(function(b,k){var v=st[k]?'ok':k===nx?'next':'';if(b.getAttribute('data-st')!==v) b.setAttribute('data-st',v)});
      var k=nx<0?2:nx;v2T(el.querySelector('.ns-p'),Math.round(n/3*100)+'%');v2T(el.querySelector('.ns-of'),n===3?'ALL DONE':'STEP '+(k+1)+' OF 3');
      var lead=st.indexOf(false);if(lead<0) lead=3;el.querySelector('.ns-ln b').style.width=(Math.max(0,Math.min(lead,3)-1)/2*100)+'%';
      v2T(el.querySelector('.ns-k'),'STEP '+(k+1));v2T(el.querySelector('.ns-t'),NS[k][0]);v2T(el.querySelector('.ns-d'),NS[k][1]);
      el.querySelector('.ns-cur').setAttribute('data-go2',n===3?'':['h-wire','h-wck','h-cal'][k])}
    window.mk6DwPaint=dwPaint;
    (function(){var el=document.getElementById('nhSetup');if(!el) return;
      el.querySelectorAll('.nh-step').forEach(function(b){b.addEventListener('click',function(){v2Go(b.getAttribute('data-go2'));feedback('tap')})});
      var hide=function(){C.setHide=true;save();dwPaint();feedback('tap')};
      el.querySelector('.nh-sx').addEventListener('click',hide);
      el.querySelector('.ns-cur').addEventListener('click',function(){var g=this.getAttribute('data-go2');if(g){v2Go(g);feedback('tap')}})})();
    uiEvery(function(){if(V2.v==='home') dwPaint()},1000);
    dwPaint();

    // Tests tiles: each tab shows the state of its test
    function tsTiles(){
      var tb=document.getElementById('tsTabs');if(!tb) return;var act=activeIdx().length>0;
      function set(v,st,t){var b=tb.querySelector('[data-go2="'+v+'"]');if(!b) return;if(b.getAttribute('data-st')!==st) b.setAttribute('data-st',st);v2T(b.querySelector('.ts-st'),t)}
      var ago=function(t){var d=Math.floor((Date.now()-t)/864e5);return d<1?'Today':d===1?'Yesterday':d+' d ago'};
      set('h-cal',!act?'':C.calAt?'ok':'warn',!act?'—':C.calAt?ago(C.calAt):'Not done');
      set('h-wck',!act?'':C.wckAt?'ok':'warn',!act?'—':C.wckAt?ago(C.wckAt):'Not checked');
      var p=-1;try{if(NB&&NB.battery) p=+NB.battery()}catch(_){}
      if(!(p>=0)){var hb=$('#hbat'),m=hb&&!hb.hidden?hb.textContent.match(/(\d+)%/):null;if(m) p=+m[1]}
      set('h-bud',p<0?'':p<=15?'bad':p<=30?'warn':'ok',p<0?'—':p+'%');
      var r=null;try{r=probRun()}catch(_){}
      var n=r?r.list.length:0,red=r?r.list.some(function(x){return x.lv==='r'}):false;
      set('h-prob',!r?'':!n?'ok':red?'bad':'warn',!r?'—':!n?'All good':n+(n===1?' to fix':' to fix'));
    }
    uiEvery(function(){if(/^h-(cal|wck|bud|prob)$/.test(V2.v)) tsTiles();if(V2.v==='h-bud') tsPaint()},1000);
    document.getElementById('tsNoHubGo').addEventListener('click',function(){if(S.bt===false){$('#btBtn').click();return}v2Conn()});
    window.mk6TsShow=function(v){
      tsTiles();
      [].forEach.call(document.querySelectorAll('#tsTabs [data-go2]'),function(b){b.setAttribute('aria-selected',String(b.getAttribute('data-go2')===v))});
      // the wiring check box lives on the Tests page while it is open, and on Hub wiring otherwise
      if(box&&slot){if(v==='h-wck'){if(box.parentNode!==slot) slot.appendChild(box)}else if(box.parentNode!==home) home.insertBefore(box,next)}
      if(window.mk6WrChk&&window.mk6WrChk.busy()&&v!=='h-wck'&&v!=='h-wire') window.mk6WrChk.stop();
      if(LB&&v!=='h-wck') lbStop();
      if(v==='drive') dwPaint();
      if(v==='m-pad'&&window.mk6GpePaint) window.mk6GpePaint();
      if(v==='h-prob') probPaint(probRun());
      if(TS[v]) tsPaint()};
    // ---- Tests › Problems: offline checks of hubs, channels, gamepad and board, each with a fix or a way there ----
    function probRun(){
      var out=[],ok=0,act=activeIdx();
      function add(lv,t,d,bt,fn){out.push({lv:lv,t:t,d:d,bt:bt,fn:fn})}
      // E-Stop
      if(S.estop) add('r','E-Stop is on','Every channel is locked at 0.','Release',function(){setEstop(false)});else ok++;
      // board widgets on channels that are switched off: the board does not draw them, so they cannot be seen or edited
      var DCH={w:1,xy:1,xf:1,dp:1,j:1,m:1,cam:1,lx:1},hid=[];
      (C.board||[]).forEach(function(it,ix){var keys=['c'];if(DCH[it.k]) keys.push('d');var badk=keys.filter(function(k){var v=it[k];return typeof v==='number'&&v>=0&&C.ch[v]&&!isActive(v)})[0];
        if(badk!==undefined) hid.push({ix:ix,t:(WSPEC[it.k]&&WSPEC[it.k].t?WSPEC[it.k].t.replace(/ settings$/,''):'A widget')+' uses '+String.fromCharCode(65+it[badk]%PER)+(Math.floor(it[badk]/PER)+1)})});
      if(hid.length) add('r',hid[0].t+(hid.length>1?' (+'+(hid.length-1)+' more)':''),'That port is not in use (a 4.0 hub has ports A–D only, or the hub is off), so the board hides this widget and it cannot be edited. Remove it, then add it again on a port you use.','Remove',function(){
        var snap=JSON.parse(JSON.stringify(C.board));try{BD_UNDO.push({board:snap,msg:'Hidden widgets restored.'});if(BD_UNDO.length>20) BD_UNDO.shift()}catch(_){}
        var drop={};hid.forEach(function(h){drop[h.ix]=1});C.board=C.board.filter(function(_,i){return !drop[i]});save();try{syncBoard()}catch(_){}
        toast(hid.length+(hid.length===1?' hidden widget removed':' hidden widgets removed'),3000)});else ok++;
      if(C.layout==='board'&&!(C.board||[]).length) add('y','The board is empty','Add widgets or pick a template to drive this model.','Board',function(){v2Go('drive')});else ok++;
      // hub 4.0 channels that never reach full power
      var mx=act.filter(function(i){var sl=Math.floor(i/PER);return C.hubT&&C.hubT[sl]===4&&!isLight(i)&&(C.ch[i].max||100)<100});
      if(mx.length) add('y',tagOf(mx[0])+' Max power '+C.ch[mx[0]].max+'%'+(mx.length>1?' (+'+(mx.length-1)+' more)':''),'Hub 4.0 sends 7 power steps; under 100% never reaches step 7.','Fix',function(){mx.forEach(function(i){C.ch[i].max=100;try{syncChannel(i)}catch(_){}});save()});else ok++;
      // drive limit
      if((C.limit||100)<40) add('y','Drive limit '+C.limit+'%','Every motor is held to '+C.limit+'% and may be too weak to move.','Open',function(){v2Go('safety')});else ok++;
      // gamepad
      var m=C.pad.map||{},lt=Object.keys(m).filter(function(b){var a=m[b];return /^[frlt]\d/.test(a)&&C.ch[+a.slice(1)]&&isLight(+a.slice(1))});
      var gx=(store.prefs.gpx||{}).rb||{};
      if(C.pad.on&&gx.on!==false&&gx.spd&&lt.length) add('y',(BTN_NAMES[lt[0]]||'A button')+' drives '+tagOf(+m[lt[0]].slice(1))+', a light','Light channels do not make the controller vibrate.','Open',function(){v2Go('m-pad')});else ok++;
      var pads=[];try{pads=[].filter.call(navigator.getGamepads?navigator.getGamepads():[],function(g){return g&&g.connected})}catch(_){}
      if(C.pad.on&&store.prefs.padSeen&&Object.keys(m).length&&!pads.length) add('y','No controller found','Gamepad buttons are mapped, but the controller is not connected. Press its PS button (or pair it in Android Bluetooth). Ignore this if you are not using it now.','Open',function(){v2Go('m-pad')});else ok++;
      // tests not done yet
      if(!C.calAt&&act.length) add('y','Not calibrated yet','Run the calibration so every motor turns the right way at the right power.','Tests',function(){v2Go('h-cal')});else ok++;
      if(!C.wckAt&&act.length) add('y','Wiring not checked yet','The wiring check finds swapped plugs for you.','Check',function(){v2Go('h-wck')});else ok++;
      // kids mode
      if(store.prefs.kid&&store.prefs.kid.on) add('y','Kids mode is on','Every channel is limited and settings are locked.','Open',function(){v2Go('settings')});else ok++;
      return {list:out,ok:ok};
    }
    function probPaint(r){
      var sm=document.getElementById('probSum'),ls=document.getElementById('probList');if(!sm||!ls) return;
      var nr=r.list.filter(function(x){return x.lv==='r'}).length,ny=r.list.length-nr;
      sm.hidden=false;sm.innerHTML='';[['r',nr,nr===1?'problem':'problems'],['y',ny,ny===1?'warning':'warnings'],['g',r.ok,'OK']].forEach(function(q){var e=document.createElement('span');e.className=q[0];e.textContent=q[1]+' '+q[2];sm.appendChild(e)});
      ls.innerHTML='';
      r.list.concat(r.ok?[{lv:'g',t:'Everything else',d:r.ok+(r.ok===1?' check':' checks')+' passed'}]:[]).forEach(function(x){
        var d=document.createElement('div');d.className='pb-i '+x.lv;var i=document.createElement('i');d.appendChild(i);
        var t=document.createElement('div');t.className='t';var b=document.createElement('b');b.textContent=x.t;t.appendChild(b);t.appendChild(document.createTextNode(x.d));d.appendChild(t);
        if(x.bt){var bt=document.createElement('button');bt.type='button';bt.className='btn';bt.textContent=x.bt;bt.addEventListener('click',function(){x.fn();feedback('tap');setTimeout(function(){if(V2.v==='h-prob') probPaint(probRun())},60)});d.appendChild(bt)}
        ls.appendChild(d)});
    }
    window.mk6Problems=probRun;
    document.getElementById('probGo').addEventListener('click',function(){probPaint(probRun());feedback('ok')});
    // also checked when the hubs connect: a note if something would stop the model working
    window.mk6ProbAuto=function(){var r=probRun(),n=r.list.filter(function(x){return x.lv==='r'}).length;if(n) toast(n+(n===1?' problem':' problems')+' found · Tests › Problems',4000)};
    window.mk6TsCal=function(){v2Go('h-cal');setTimeout(function(){var b=document.getElementById('calStart');if(b&&!b.disabled) b.click()},60)};
    [].forEach.call(document.querySelectorAll('#tsTabs [data-go2]'),function(b){b.addEventListener('click',function(){if(V2.v===b.getAttribute('data-go2')) return;v2Go(b.getAttribute('data-go2'));feedback('tap')})});
    document.getElementById('wckStart').addEventListener('click',function(){if(window.mk6WrChk.busy()){window.mk6WrChk.stop();tsPaint();return}window.mk6WrChk.start(true,false)});
    document.getElementById('tsAll').addEventListener('click',function(){if(!window.mk6WrChk.ports().length){window.mk6TsCal();return}window.mk6WrChk.start(true,true)});
  })();

  // build 250: the tools of a tapped widget sit in two columns; a short widget gets four columns so they stay inside it
  (function(){var g=$('#boardGrid');if(!g) return;var q=0;
    function fit(){q=0;[].forEach.call(g.querySelectorAll(':scope > .bdw.psel'),function(w){var e=w.querySelector('.bdw-ed');if(!e) return;
      var n=e.querySelectorAll('.btn').length,h=w.clientHeight-24,two=Math.ceil(n/2)*44-6;w.classList.toggle('ed-wide',two>h)})}
    new MutationObserver(function(){if(!q) q=requestAnimationFrame(fit)}).observe(g,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})})();
  // build 250: the drive-mode pill slides to the new choice (Drive page and Model settings), with a small spring
  (function(){function setup(seg){if(!seg||seg._pl) return;seg._pl=1;if(getComputedStyle(seg).position==='static') seg.style.position='relative';
      var pill=document.createElement('i');pill.className='sg-pill';pill.setAttribute('aria-hidden','true');seg.insertBefore(pill,seg.firstChild);
      var cur=seg.querySelector('button[aria-pressed=true]'),tm=0;
      function put(b){pill.style.left=b.offsetLeft+'px';pill.style.top=b.offsetTop+'px';pill.style.width=b.offsetWidth+'px';pill.style.height=b.offsetHeight+'px'}
      new MutationObserver(function(){var nb=seg.querySelector('button[aria-pressed=true]');if(!nb||nb===cur){cur=nb;return}var ob=cur;cur=nb;
        if(!ob||rmOn()||!seg.getClientRects().length||!ob.offsetWidth) return;
        clearTimeout(tm);seg.classList.remove('pl-run');pill.style.transition='none';put(ob);void pill.offsetWidth;seg.classList.add('pl-run');pill.style.transition='';put(nb);
        tm=setTimeout(function(){seg.classList.remove('pl-run')},460)}).observe(seg,{subtree:true,attributes:true,attributeFilter:['aria-pressed']})}
    [].forEach.call(document.querySelectorAll('.v2-seg3'),setup);setup($('#limSeg'))})();
  var DRVANIM=0;
  // build 250: Home: the drive-time numbers count up and the week bars grow in when Home opens
  (function(){var R=document.documentElement,was=R.getAttribute('data-v');
    function fmt(m){return m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' min'}
    function count(el,to,isMin){if(!el||!(to>0)) return;var t0=performance.now(),d=700;(function f(t){var k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3),v=Math.round(to*e);
      el.textContent=isMin?(v<1?'<1 min':fmt(v)):String(v);if(k<1) requestAnimationFrame(f)})(t0)}
    function grow(){var w=$('#nhWeek');if(!w||w.hidden||rmOn()) return;[].forEach.call(w.querySelectorAll('.nh-wkb span'),function(s,i){s.style.animationDelay=(i*60)+'ms'});
      w.classList.remove('wk-grow');void w.offsetWidth;w.classList.add('wk-grow');setTimeout(function(){w.classList.remove('wk-grow')},1200)}
    function play(){if(rmOn()) return;DRVANIM=0;drvPaint();wkPaint();DRVANIM=Date.now()+800;var L=Math.round((DRV.cur||DRV.last||0)/60000),T=Math.round((DRV.today||0)/60000);
      if(L>=1) count($('#nhSumL'),L,1);if(T>=1) count($('#nhSumT'),T,1);count($('#nhSumE'),DRV.es||0,0);grow()}
    new MutationObserver(function(){var v=R.getAttribute('data-v');if(v==='home'&&was!=='home') setTimeout(play,60);was=v}).observe(R,{attributes:true,attributeFilter:['data-v']});
    var sb=$('#nhSum');if(sb) sb.addEventListener('click',function(){setTimeout(grow,0)});
    window.mk6HomePlay=play})();
  // build 250: Models: the cards step in by their place on screen (top to bottom, left to right), with a pulse on each
  (function(){var R=document.documentElement,was=R.getAttribute('data-v'),tms=[];
    function play(){var l=$('#mList');if(!l||rmOn()) return;tms.forEach(clearTimeout);tms=[];
      var cs=[].filter.call(l.querySelectorAll('.v2-mcard'),function(c){return c.getClientRects().length}).map(function(c){var r=c.getBoundingClientRect();return [c,Math.round(r.top/20),r.left]})
        .filter(function(x){return x[1]*20<innerHeight+40}).sort(function(a,b){return (a[1]-b[1])||(a[2]-b[2])});
      var n=cs.length,st=n>1?Math.min(80,560/(n-1)):0;
      cs.forEach(function(x){x[0].classList.remove('mc-on');x[0].classList.add('mc-wait')});
      cs.forEach(function(x,i){tms.push(setTimeout(function(){x[0].classList.remove('mc-wait');void x[0].offsetWidth;x[0].classList.add('mc-on');tms.push(setTimeout(function(){x[0].classList.remove('mc-on')},560))},Math.round(i*st)))});
      tms.push(setTimeout(function(){cs.forEach(function(x){x[0].classList.remove('mc-wait')})},1400))}
    new MutationObserver(function(){var v=R.getAttribute('data-v');if(v==='models'&&was!=='models') requestAnimationFrame(play);was=v}).observe(R,{attributes:true,attributeFilter:['data-v']});
    window.mk6ModelsPlay=play})();
  // build 242: the board rises in, one widget after another, when Drive opens
  (function(){var R=document.documentElement,g=$('#boardGrid'),was=R.getAttribute('data-v'),tm=0;if(!g) return;
    // build 245: widgets step in by their place on screen: portrait top to bottom (from above), landscape left to right (from the left).
    // Only movement and fade (no size change), a pulse on each frame, all done within one second; a new start (turning the phone) begins clean.
    var W=[],tms=[],clr=0,gen=0;
    function stop(){tms.forEach(clearTimeout);tms=[];clearTimeout(clr);clearTimeout(settle);W.forEach(function(x){x.classList.remove('bd-on','bd-wait')});W=[]}
    var settle=0,pre=0;
    // build 247: the browser itself hides the board the moment the phone turns (CSS by orientation, no script timing);
    // the entry then reveals it and marks this orientation as shown (bd-okv portrait, bd-okh landscape)
    function okNow(){var l=innerWidth>innerHeight;g.classList.add(l?'bd-okh':'bd-okv');g.classList.remove(l?'bd-okv':'bd-okh')}
    function okAll(){g.classList.add('bd-okh','bd-okv')}
    if(rmOn()) okAll();else okNow();
    function rise(tries){if(rmOn()){okAll();g.classList.remove('bd-pre');return}stop();tries=tries|0;var me=++gen;
      var ws=[].filter.call(g.children,function(w){return w.classList&&w.classList.contains('bdw')&&w.getClientRects().length});
      var box=g.getBoundingClientRect();if(!ws.length||box.width<10||box.height<10){g.classList.remove('bd-in');if(tries<8) tms.push(setTimeout(function(){rise(tries+1)},60));return}
      var vert=!R.classList.contains('dash');
      W=ws.map(function(w){var r=w.getBoundingClientRect();return {w:w,e:Math.round(vert?r.top:r.left),o:Math.round(vert?r.left:r.top)}})
        .sort(function(p,q){return (p.e-q.e)||(p.o-q.o)}).map(function(x){return x.w});
      W.forEach(function(w){w.classList.remove('bd-on');w.classList.add('bd-wait')});
      g.classList.add('bd-in');g.classList.remove('bd-pre');clearTimeout(pre);
      var n=W.length,step=n>1?Math.min(70,560/(n-1)):0; // last widget starts by 0.56 s and ends by 1 s
      W.forEach(function(w,i){tms.push(setTimeout(function(){if(me!==gen) return;w.classList.remove('bd-wait');void w.offsetWidth;w.classList.add('bd-on')},Math.round(i*step)))});
      clr=setTimeout(function(){if(me!==gen) return;okNow();g.classList.remove('bd-in');W.forEach(function(w){w.classList.remove('bd-on','bd-wait')});W=[]},Math.round((n-1)*step)+480)}
    var dsh=R.classList.contains('dash');
    new MutationObserver(function(){var v=R.getAttribute('data-v'),d=R.classList.contains('dash');
      // build 244: turning the phone sideways (or back) also brings the board in
      // build 246: hide the board in the same frame (no flash of the finished board), then start once the new size has settled
      if((v==='drive'&&was!=='drive')||(d!==dsh&&(d||v==='drive'))) hold();was=v;dsh=d}).observe(R,{attributes:true,attributeFilter:['data-v','class']});
    function hold(){if(rmOn()){okAll();return}stop();g.classList.add('bd-pre');clearTimeout(pre);pre=setTimeout(function(){g.classList.remove('bd-pre');if(!g.classList.contains('bd-in')) okNow()},1500);wait()}
    var lastL=innerWidth>innerHeight;window.addEventListener('resize',function(){var l=innerWidth>innerHeight;if(l!==lastL){lastL=l;if(R.getAttribute('data-v')==='drive'||R.classList.contains('dash')) hold();else okNow()}});
    function wait(){clearTimeout(settle);settle=setTimeout(function(){requestAnimationFrame(function(){requestAnimationFrame(function(){rise()})})},90)}
    window.addEventListener('resize',function(){if(g.classList.contains('bd-pre')) wait()});
    window.mk6Rise=rise})();
  // build 242: E-Stop hits hard: the screen edge flashes red, the widgets shake and then dim
  (function(){var fl=document.createElement('div');fl.id='esFlash';fl.setAttribute('aria-hidden','true');document.body.appendChild(fl);var R=document.documentElement,tm=0;
    var bn=$('#esBanner');if(bn) new MutationObserver(function(){R.classList.toggle('es-on',!bn.hidden)}).observe(bn,{attributes:true,attributeFilter:['hidden']});
    var _se=setEstop;setEstop=function(on){var hit=on&&!S.estop;var r=_se.apply(this,arguments);
      if(hit&&!rmOn()){R.classList.remove('es-hit');void fl.offsetWidth;R.classList.add('es-hit');clearTimeout(tm);tm=setTimeout(function(){R.classList.remove('es-hit')},1000)}return r}})();
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 3 ---- */
try{
(function(){
  var sel='.pad, .bdw input[type=range], .pwr';
  document.addEventListener('pointerdown',function(e){var t=e.target&&e.target.closest&&e.target.closest(sel);if(t)t.classList.add('touch')},true);
  function off(){var l=document.querySelectorAll('.touch');for(var i=0;i<l.length;i++)l[i].classList.remove('touch')}
  document.addEventListener('pointerup',off,true);document.addEventListener('pointercancel',off,true);window.addEventListener('blur',off);
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 4 ---- */
try{
(function(){
  // scale the joystick design with the pad: 300px single / 230px double = 1
  function fit(p){var w=p.offsetWidth;if(!w)return;var ref=p.closest('.bd-pads,.cols.dual,.pads')?230:300;p.style.setProperty('--s',(w/ref).toFixed(3))}
  var ro=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){fit(e.target)})}):null;
  // new pads are registered with the ResizeObserver, which sizes them after layout (no forced layout on every DOM change)
  function scan(){var l=document.querySelectorAll('.pad');for(var i=0;i<l.length;i++){var p=l[i];if(!p._ro){p._ro=1;if(ro)ro.observe(p);else fit(p)}}}
  var scT=0;function scanSoon(){if(scT) return;scT=requestAnimationFrame(function(){scT=0;scan()})}
  // only look again when something that holds a pad was added (not on every text change)
  new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;for(var j=0;j<a.length;j++){var nd=a[j];if(nd.nodeType===1&&(nd.classList.contains('pad')||nd.querySelector('.pad'))){scanSoon();return}}}}).observe(document.body,{childList:true,subtree:true});
  if(!ro) window.addEventListener('resize',function(){var l=document.querySelectorAll('.pad');for(var i=0;i<l.length;i++) fit(l[i])});
  scan();
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 5 ---- */
try{
(function(){
  // Hard lock: while a finger is on a joystick pad, the page must never scroll (some Android WebViews ignore touch-action)
  var lock=false;
  function onPad(e){var t=e.target;return !!(t&&t.closest&&t.closest('.pad'))}
  document.addEventListener('touchstart',function(e){lock=onPad(e);if(lock&&e.cancelable) e.preventDefault()},{passive:false,capture:true});
  document.addEventListener('touchmove',function(e){if((lock||onPad(e))&&e.cancelable) e.preventDefault()},{passive:false,capture:true});
  document.addEventListener('touchend',function(e){if(!e.touches||!e.touches.length) lock=false},{passive:true,capture:true});
  document.addEventListener('touchcancel',function(){lock=false},{passive:true,capture:true});
  // Second guard: while a joystick or a board slider is held, keep the page exactly where it was
  var held=0, hy=0, hx=0;
  function ctl(t){return !!(t&&t.closest&&t.closest('.pad, .bdw input[type=range], .pwr'))}
  document.addEventListener('pointerdown',function(e){if(ctl(e.target)){held++;hy=window.scrollY;hx=window.scrollX}},true);
  function rel(){held=0}
  document.addEventListener('pointerup',rel,true);document.addEventListener('pointercancel',rel,true);window.addEventListener('blur',rel);
  window.addEventListener('scroll',function(){if(held&&(window.scrollY!==hy||window.scrollX!==hx)) window.scrollTo(hx,hy)},{passive:true});
  // A range input that keeps focus makes Android WebView scroll it into view every time its value is
  // updated from code (e.g. a slider that mirrors a joystick). Never let sliders keep focus.
  function dropFocus(){var a=document.activeElement;if(a&&a.tagName==='INPUT'&&a.type==='range'){try{a.blur()}catch(_){}}}
  document.addEventListener('pointerup',function(){setTimeout(dropFocus,0)},true);
  document.addEventListener('pointercancel',function(){setTimeout(dropFocus,0)},true);
  document.addEventListener('pointerdown',function(e){if(e.target&&e.target.closest&&e.target.closest('.pad')) dropFocus()},true);
  document.addEventListener('focusin',function(e){var t=e.target;if(t&&t.tagName==='INPUT'&&t.type==='range'&&!held) setTimeout(function(){if(!held&&document.activeElement===t) dropFocus()},0)},true);
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 6 ---- */
try{
(function(){
  // Slider glow follows the slider value: 0 = no glow, 100 = full glow. Sliders of the same channel match.
  function g(el){var mn=+el.min,mx=+el.max,v=+el.value;if(!(mx>mn))return;var z=mn<0?0:mn,span=Math.max(mx-z,z-mn)||1;
    var q=Math.min(1,Math.abs(v-z)/span).toFixed(2);if(el._g!==q){el._g=q;el.style.setProperty('--g',q)}}
  var AL=null,agen=-1,aT=0;
  function all(){var nw=Date.now();if(!AL||agen!==window.__bdGen||nw-aT>1000){agen=window.__bdGen;aT=nw;AL=document.querySelectorAll('.bdw input[type=range], .pwr')}for(var i=0;i<AL.length;i++)g(AL[i])}
  document.addEventListener('input',function(e){var t=e.target;if(t&&t.matches&&t.matches('.bdw input[type=range], .pwr'))g(t)},true);
  uiEvery(all,80,true);all();
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 7 ---- */
try{
(function(){
  var SEL='.bdw input[type=range], .pwr';
  // Double-tap a slider: back to 0
  var last=null;
  document.addEventListener('pointerup',function(e){
    var t=e.target;if(!(t&&t.matches&&t.matches(SEL))) return;
    var now=Date.now();
    if(last&&last.el===t&&now-last.t<320&&Math.abs(e.clientX-last.x)<30&&Math.abs(e.clientY-last.y)<30){
      last=null;
      setTimeout(function(){if(+t.value!==0){t.value='0';t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))}},0);
      return;
    }
    last={el:t,t:now,x:e.clientX,y:e.clientY};
  },true);
  // Short vibration when a slider passes through 0 (follows the Vibration setting)
  function tick(){
    var hp=true;try{hp=JSON.parse(localStorage.getItem('mk6v2')||'{}').prefs.haptic!==false}catch(_){}
    if(!hp) return;
    var nb=window.MK6Bridge;
    if(nb&&nb.haptic){try{nb.haptic('tick')}catch(_){}}else if(navigator.vibrate){try{navigator.vibrate(13)}catch(_){}}
  }
  document.addEventListener('input',function(e){
    var t=e.target;if(!(t&&t.matches&&t.matches(SEL))) return;
    var v=+t.value, sg=v>0?1:v<0?-1:0, p=t._sg;
    if(p!==undefined&&p!==0&&sg!==p) tick();
    t._sg=sg;
  },true);
  document.addEventListener('pointerdown',function(e){var t=e.target;if(t&&t.matches&&t.matches(SEL)){var v=+t.value;t._sg=v>0?1:v<0?-1:0}},true);
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 8 ---- */
try{
(function(){
  function p(el){var mn=+el.min||0,mx=+el.max||100,v=+el.value;var q=mx>mn?((v-mn)/(mx-mn)*100):0;var t=q.toFixed(1)+'%';if(el._p!==t){el._p=t;el.style.setProperty('--p',t)}}
  function all(){var l=document.querySelectorAll('main input[type=range]:not(.pwr)');for(var i=0;i<l.length;i++) if(!l[i].closest('.bdw')) p(l[i])}
  document.addEventListener('input',function(e){var t=e.target;if(t&&t.type==='range'&&!t.classList.contains('pwr')) p(t)},true);
  uiEvery(all,300);all();
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 9 ---- */
try{
(function(){
  // Light the pad arrows by how hard each axis is pushed (reads the knob position, so it works for touch, gamepad and playback)
  function prep(p){if(p._parw) return;p._parw=1;['u','d','l','r'].forEach(function(k){var i=document.createElement('i');i.className='parw '+k;p.insertBefore(i,p.firstChild)})}
  var PL=null,pgen=-1,pT=0;
  function tick(){
    if(document.hidden) return;
    var nw0=Date.now();if(!PL||pgen!==window.__bdGen||nw0-pT>1000){pgen=window.__bdGen;pT=nw0;PL=document.querySelectorAll('.pad')}
    var l=PL;
    for(var n=0;n<l.length;n++){
      var p=l[n], kn=p.querySelector('.knob');if(!kn||!p.offsetWidth) continue;prep(p);
      var tr=kn.style.transform||'';if(p._tr===tr&&p._pk!==undefined) continue;p._tr=tr;var m=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(tr), dx=0, dy=0;
      if(m){dx=+m[1];dy=+m[2]}
      var now=Date.now();if(!p._R||now-p._Rt>1500){p._R=Math.max(8,(p.offsetWidth-kn.offsetWidth*0.6)/2-7);p._Rt=now}var R=p._R;
      var x=Math.max(-1,Math.min(1,dx/R)), y=Math.max(-1,Math.min(1,-dy/R));
      var v={pu:y>0?y:0,pd:y<0?-y:0,pr:x>0?x:0,pl:x<0?-x:0}, key='';
      for(var k in v){v[k]=v[k]<0.05?0:Math.min(1,0.25+v[k]*0.75);key+=v[k].toFixed(2)}
      if(p._pk===key) continue;p._pk=key;
      var ch=p.querySelectorAll(':scope>.parw');for(var c2=0;c2<ch.length;c2++){var cl=ch[c2].classList[1];ch[c2].style.opacity=v['p'+cl]}
    }
  }
  uiEvery(tick,40,true);
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 10 ---- */
try{
(function(){
  // Live performance HUD: long-press the "MK6 CONSOLE" title (about 1 second) to show or hide it.
  var el=null,on=false,raf=0,last=0,dts=[],timer=0,po=null,lo={n:0,dur:0,scr:0,rend:0,blk:0},dpr=window.devicePixelRatio||1,press=0;
  function loop(t){if(!on) return;if(last) dts.push(t-last);last=t;raf=requestAnimationFrame(loop)}
  function report(){
    if(!el) return;
    var n=dts.length,sum=0,mx=0,sl=0,i;
    for(i=0;i<n;i++){sum+=dts[i];if(dts[i]>mx)mx=dts[i];if(dts[i]>25)sl++}
    var s=dts.slice().sort(function(a,b){return a-b}),p95=n?s[Math.min(n-1,Math.floor(n*0.95))]:0,med=n?s[Math.floor(n/2)]:0;
    var fps=sum?Math.round(n*1000/sum):0;
    var t='fps '+fps+' (frame '+med.toFixed(1)+'ms)  p95 '+p95.toFixed(1)+'  max '+mx.toFixed(0)+'  slow '+sl;
    if(po){
      var k=lo.n||1;
      t+='\nlong frames '+lo.n+'  avg '+(lo.dur/k).toFixed(0)+'ms  script '+(lo.scr/k).toFixed(0)+'  render '+(lo.rend/k).toFixed(0)
    }else t+='\n(no long-frame timing on this WebView)';
    t+='\nlite level '+(window.mk6Lite?window.mk6Lite.get():0)+' (tap lite to reset)';t+='\n'+window.innerWidth+'x'+window.innerHeight+' @'+dpr.toFixed(2)+'  '+(document.documentElement.classList.contains('dash')?'dashboard':'page');
    el.textContent=t;dts=[];lo={n:0,dur:0,scr:0,rend:0,blk:0};
  }
  function start(){
    if(on) return;on=true;last=0;dts=[];
    el=document.createElement('div');el.id='perfHud';
    el.style.cssText='position:fixed;top:2px;left:50%;transform:translateX(-50%);z-index:99999;pointer-events:none;font:11px/1.35 monospace;white-space:pre;background:rgba(0,0,0,.78);color:#9fe870;padding:3px 8px;border-radius:6px;max-width:92vw';
    document.body.appendChild(el);
    var bar=document.createElement('div');bar.id='perfBar';
    bar.style.cssText='position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;gap:6px;font:12px monospace';
    var T={
      shadow:'*{box-shadow:none!important;text-shadow:none!important;filter:none!important}',
      thumb:'input[type=range]::-webkit-slider-thumb{background:#e8a020!important;border-radius:50%!important}',
      bg:'*{background-image:none!important}',
      vert:'.bdv,.vert{visibility:hidden!important}',
      glow:'*{--g:0!important;animation:none!important;transition:none!important}'
    };
    var lb=document.createElement('button');lb.textContent='lite';lb.style.cssText='pointer-events:auto;background:#222;color:#9fe870;border:1px solid #9fe870;border-radius:6px;padding:4px 8px;font:inherit';
    lb.addEventListener('click',function(e){e.stopPropagation();if(window.mk6Lite)window.mk6Lite.set(0)});bar.appendChild(lb);
    Object.keys(T).forEach(function(k){
      var b=document.createElement('button'),st=null;b.textContent=k;
      b.style.cssText='pointer-events:auto;background:#222;color:#9fe870;border:1px solid #9fe870;border-radius:6px;padding:4px 8px;font:inherit';
      b.addEventListener('click',function(e){e.stopPropagation();if(st){st.remove();st=null;b.style.background='#222'}else{st=document.createElement('style');st.textContent=T[k];document.head.appendChild(st);b.style.background='#365314'}});
      bar.appendChild(b)});
    document.body.appendChild(bar);
    try{po=new PerformanceObserver(function(l){l.getEntries().forEach(function(e){lo.n++;lo.dur+=e.duration;var sc=0;(e.scripts||[]).forEach(function(x){sc+=x.duration});lo.scr+=sc;if(e.renderStart) lo.rend+=Math.max(0,e.startTime+e.duration-e.renderStart)})});po.observe({type:'long-animation-frame',buffered:false})}catch(_){po=null}
    raf=requestAnimationFrame(loop);timer=setInterval(report,1000);
  }
  function stop(){
    on=false;cancelAnimationFrame(raf);clearInterval(timer);if(po){try{po.disconnect()}catch(_){}po=null}
    if(el&&el.parentNode) el.parentNode.removeChild(el);el=null;var pb=document.getElementById('perfBar');if(pb)pb.remove();document.querySelectorAll('style').forEach(function(x){if(/box-shadow:none!important;text-shadow|slider-thumb\{background:#e8a020|background-image:none!important\}$|visibility:hidden!important\}$|--g:0!important/.test(x.textContent)&&x.textContent.length<200)x.remove()});
  }
  var h=document.querySelector('.brand h1')||document.querySelector('.brand');
  if(h){
    h.addEventListener('pointerdown',function(){clearTimeout(press);press=setTimeout(function(){on?stop():start()},900)});
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){h.addEventListener(ev,function(){clearTimeout(press)})});
  }
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 11 ---- */
try{
(function(){
  // Auto-lite: measure frame rate while the Dashboard is shown; if it stays low, drop effects one level at a time (max 3).
  var KEY='mk6lite',lvl=0,last=0,dts=[],t0=0,bad=0,root=document.documentElement,fxm='auto',autoLvl=0;
  try{lvl=Math.max(0,Math.min(3,parseInt(localStorage.getItem(KEY)||'0',10)||0))}catch(_){}
  autoLvl=lvl;
  function apply(){for(var i=1;i<=3;i++) root.classList.toggle('lite'+i,i<=lvl)}
  function save(){try{localStorage.setItem(KEY,String(lvl))}catch(_){}}
  // measure only for the first 10 s each time the Dashboard opens, then rest (no rAF every frame while idle)
  var meas=0;
  function loop(t){
    var dash=root.classList.contains('dash');if(!dash) meas=0;
    if(dash&&!meas) meas=t;
    // nothing to measure: check again in a second instead of running every frame
    if(fxm!=='auto'||document.hidden||!dash||lvl>=3||t-meas>10000){last=0;t0=0;bad=0;dts=[];setTimeout(function(){requestAnimationFrame(loop)},1000);return}
    requestAnimationFrame(loop);
    if(last&&t-last<250) dts.push(t-last); last=t; if(!t0) t0=t;
    if(t-t0>=2500){
      var n=dts.length,s=dts.slice().sort(function(a,b){return a-b}),med=n?s[n>>1]:0;
      dts=[];t0=t;
      if(n>=15&&med>32){ if(++bad>=2){bad=0;lvl++;autoLvl=lvl;apply();save();window.dispatchEvent(new Event('mk6lite'))} } else bad=0;
    }
  }
  window.mk6Lite={get:function(){return lvl},set:function(n){lvl=Math.max(0,Math.min(3,n|0));autoLvl=lvl;bad=0;apply();save()}};
  apply();requestAnimationFrame(loop);
})();
}catch(e){try{console.error(e)}catch(_){}}

/* ---- block 12 ---- */
try{
(function(){
  var T=40,DX=0,DY=0,root=document.documentElement;
  function upd(i){
    var o=i._ok;if(!o) return;
    var hz=i.classList.contains('hsl'),kv=parseFloat(i.style.zoom)||1,Ts=T*kv;
    if(!i._L||i._kv!==kv||REL){var rc=i.getBoundingClientRect();i._L=hz?rc.width:rc.height;i._kv=kv}
    var L=i._L;
    if(!L) return;
    var mn=+i.min,mx=+i.max,f=mx>mn?(i.value-mn)/(mx-mn):0.5;
    var k=hz?(((f-0.5)*(L-(T+5)*kv))).toFixed(1):(((0.5-f)*(L-(T+5)*kv))+DY*kv).toFixed(1);
    var sk=Ts.toFixed(1);
    if(i._sk!==sk){i._sk=sk;o.style.width=o.style.height=sk+'px';o.style.margin=(-Ts/2).toFixed(1)+'px 0 0 '+(-Ts/2).toFixed(1)+'px';i._yk=null}
    if(i._yk!==k){i._yk=k;o.style.transform=hz?'translate('+k+'px,0)':'translate('+(DX*kv)+'px,'+k+'px)'}
    var g=i.style.getPropertyValue('--g');if(i._gk!==g){i._gk=g;o.style.setProperty('--g',g||'0')}
  }
  // slider lengths are measured again after a resize and once a second (no layout read on every 40 ms pass)
  var REL=false,relT=0,LST=null,lgen=-1;
  window.addEventListener('resize',function(){relT=0});
  var wasDash=false;
  function scan(){
    var dash=root.classList.contains('dash');
    // just switched to the Dashboard: measure the sliders again now (their size changed), not up to 1 s later
    if(dash&&!wasDash){relT=0;LST=null}wasDash=dash;
    if(!dash||document.hidden) return;
    var nw=Date.now();REL=nw-relT>1000;if(REL) relT=nw;
    if(!LST||REL||lgen!==window.__bdGen){lgen=window.__bdGen;LST=document.querySelectorAll('.bdv input[type=range]:not(.ovr),input.hsl:not(.ovr)')}
    var l=LST;
    for(var n=0;n<l.length;n++){
      var i=l[n];
      if(!i._ok){var rc=i.cloneNode(false);rc.removeAttribute('id');rc.className=(rc.className?rc.className+' ':'')+'ovr';rc.tabIndex=-1;rc.setAttribute('aria-hidden','true');rc.value='0';i.parentNode.insertBefore(rc,i);var o=document.createElement('div');o.className=i.classList.contains('hsl')?'ovk ovh':'ovk';i.parentNode.appendChild(o);i._ok=o;i.addEventListener('input',function(){upd(this)})}
      upd(i);
    }
  }
  window.__ovk={set:function(x,y,t){DX=x;DY=y;T=t||T;document.querySelectorAll('.bdv input[type=range]:not(.ovr),input.hsl:not(.ovr)').forEach(function(i){i._yk=null;i._sk=null;i._L=null})}};
  uiEvery(scan,40,true);
})();
}catch(e){try{console.error(e)}catch(_){}}

/* Header and footer hide while scrolling (portrait pages, not the landscape dashboard):
   moving the page up (finger up) slides the header away and brings the footer back;
   moving it down slides the footer away and brings the header back. Near the top both show.
   E-Stop is the Volume Up key, so it works with the header away; the header stays put
   while an E-Stop or link-lost banner shows. */
(function(){
  var root=document.documentElement,bar=document.querySelector('header.bar'),lastY=0,acc=0,raf=0; // build 164: no scrollY read at start (it forces a layout)
  if(!bar) return;
  function setH(){root.style.setProperty('--barh',bar.offsetHeight+'px')}
  function alert(){var a=document.getElementById('esBanner'),b=document.getElementById('lostBanner');return (a&&!a.hidden)||(b&&!b.hidden)}
  function show(h,f){
    if(alert()) h=true;
    if(root.classList.contains('v2-hidehd')===!h&&root.classList.contains('v2-hideft')===!f) return;
    if(!h) setH();
    root.classList.toggle('v2-hidehd',!h);root.classList.toggle('v2-hideft',!f);
  }
  function step(){raf=0;
    if(!root.hasAttribute('data-v')||root.classList.contains('dash')){show(true,true);lastY=window.scrollY||0;acc=0;return}
    var y=window.scrollY||0,d=y-lastY;lastY=y;
    if(y<40){acc=0;show(true,true);return}
    if((d>0)!==(acc>0)) acc=0;acc+=d;
    if(acc>12) show(false,true);
    else if(acc<-12) show(true,false);
  }
  window.addEventListener('scroll',function(){if(!raf) raf=requestAnimationFrame(step)},{passive:true});
  window.addEventListener('resize',function(){setH();show(true,true)});
  // a new screen starts with both bars showing
  try{new MutationObserver(function(){show(true,true);lastY=window.scrollY||0;acc=0}).observe(root,{attributes:true,attributeFilter:['data-v']})}catch(_){}
  requestAnimationFrame(setH); // build 164: measure after the first paint, not during start-up
})();

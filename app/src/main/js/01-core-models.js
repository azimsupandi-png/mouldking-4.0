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
// build 372 (Azim: "Ya, tambah butiran"): every entry also keeps the page that was open (p), what was going on (k), the build (b) and where in the code it broke (s).
function mk6Err(where,e,k){try{
  var m=mk6Clean((e&&(e.message||e.name))||e||'unknown').slice(0,160),d=new Date(),p=function(n){return (n<10?'0':'')+n},R=document.documentElement,
    pg=R.classList.contains('pge-open')?'blocks':R.getAttribute('data-v')||'',
    ts=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds()),last=ERRLOG[ERRLOG.length-1];
  if(last&&last.w===where&&last.m===m&&(last.p||'')===pg){last.n=(last.n||1)+1;last.t=ts}
  else{var x={t:ts,w:where,m:m,n:1,p:pg,b:window.mk6Build||0},s=mk6Stack(e);if(k) x.k=k;if(s) x.s=s;ERRLOG.push(x);if(ERRLOG.length>80) ERRLOG.shift()}
  clearTimeout(mk6Err.tm);mk6Err.tm=setTimeout(function(){try{localStorage.setItem('mk6err',JSON.stringify(ERRLOG.slice(-40)))}catch(_){}},500);
}catch(_){}}
// Nothing private in the log: no address, file or link, no quoted text of more than one word, and no name the owner typed (models, programs, channels, notes ...)
function mk6Clean(t){t=String(t).replace(/file:\/\/\/android_asset\//g,'').replace(/\b(?:content|https?|wss?|file|blob|data):[^\s)]+/gi,'(link)').replace(/\/(?:storage|sdcard|data|mnt)\/[^:)\n]*/g,'(file)').replace(/\b[0-9A-F]{2}(?:[:-][0-9A-F]{2}){5}\b/gi,'(address)')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g,'(address)').replace(/\S+@\S+\.\S+/g,'(address)').replace(/"[^"]*"(?:\.\.\.)?|\u201c[^\u201d]*\u201d|`[^`]*`/g,mk6Clean.q).replace(/(^|[^\w])('[^']*')(?!\w)/g,function(_,a,q){return a+mk6Clean.q(q)});
  try{mk6Clean.own().forEach(function(n){if(t.indexOf(n)>=0) t=t.split(n).join('(name)')})}catch(_){}return t}
// every text in the saved models and settings that a person can have typed: under a name, or not written the way the app writes its own words
mk6Clean.q=function(q){return /^.[\w.$#-]{1,40}.$/.test(q)?q:'(text)'};
mk6Clean.get=window.Storage&&Storage.prototype.getItem;
mk6Clean.own=function(){var c=mk6Clean;if(c.l&&Date.now()-c.at<1000&&Date.now()>=c.at) return c.l;var o={},go=function(v,k){if(typeof v==='string'){v=v.trim();if(v.length>2&&v.length<200&&(/^(?:name|nm|n|lbl|txt|tx|note|title|v|url|va|li)$/.test(k)||/[^a-z0-9_.:#-]/.test(v))) o[v]=1}
      else if(v&&typeof v==='object') for(var q in v) go(v[q],Array.isArray(v)?k:q)};
  try{go(c.src?c.src():JSON.parse(c.get.call(localStorage,'mk6v2')||'{}'),'')}catch(_){}c.at=Date.now();return c.l=Object.keys(o).sort(function(a,b){return b.length-a.length})};
// where in the code, for whoever repairs it: at most 8 steps, as function (file:line:column) of the app.js or blockly.min.js inside that build's APK
function mk6Stack(e){var s=e&&typeof e==='object'&&typeof e.stack==='string'?e.stack:'';if(!s) return '';
  return mk6Clean((/^\w{2,40}$/.test(e.name||'')?e.name:'Error')+' '+s.split('\n').filter(function(l){return /^\s*at .*:\d+:\d+\)?$/.test(l)}).slice(0,8).map(function(l){return l.trim().replace(/\(?\b(?:file|https?):\/\/[^\s)]*\/([\w.-]+)(?:\?[^:)]*)?(:\d+:\d+)\)?$/,'($1$2)')}).join(' ')).slice(0,700)}
// Android hides what went wrong ("Script error.") from the page, because the app's code comes from files of its own. The error itself is only known inside
// the function that failed. So whatever the phone calls (a touch, a timer, a drawing step, a message of the hub) is called through here: the error is
// noted and then goes on as before, so nothing else about the app changes.
var MK6CG={e:null,k:'',t:0,m:window.WeakMap?new WeakMap():null};
function mk6W(f,k){if(typeof f!=='function') return f;return function(ev){try{return f.apply(this,arguments)}catch(e){if(MK6CG.e!==e||!MK6CG.t){MK6CG.e=e;MK6CG.k=k||(ev&&ev.type)||'';MK6CG.t=Date.now()}throw e}}}
function mk6W1(f){if(typeof f!=='function'||!MK6CG.m) return f;var w=MK6CG.m.get(f);if(!w){w=mk6W(f);MK6CG.m.set(f,w);MK6CG.m.set(w,w)}return w}
(function(){try{
  var P=window.EventTarget&&EventTarget.prototype,add=P&&P.addEventListener,rem=P&&P.removeEventListener;
  if(add&&MK6CG.m){P.addEventListener=function(t,f,o){return arguments.length<3?add.call(this,t,mk6W1(f)):add.call(this,t,mk6W1(f),o)};
    P.removeEventListener=function(t,f,o){var w=typeof f==='function'&&MK6CG.m.get(f);if(w&&w!==f) rem.call(this,t,w,o);return rem.call(this,t,f,o)}}
  ['setTimeout','setInterval','requestAnimationFrame','requestIdleCallback'].forEach(function(n){var o=window[n];if(typeof o!=='function') return;
    window[n]=function(f){if(typeof f!=='function') return o.apply(window,arguments);var a=[].slice.call(arguments);a[0]=mk6W(f,'timer');return o.apply(window,a)}});
  ['ResizeObserver','MutationObserver','IntersectionObserver'].forEach(function(n){var O=window[n];if(typeof O!=='function'||typeof Reflect==='undefined'||typeof Proxy==='undefined') return;
    window[n]=new Proxy(O,{construct:function(T,a,N){a=[].slice.call(a);a[0]=mk6W(a[0],'timer');return Reflect.construct(T,a,N)}})});
}catch(_){}})();
// one entry as text: what happened in plain words, then what the phone said
var MK6EW={Save:'Your last change was not saved.','Bluetooth send':'A command did not reach the hub.','Last run':'How a program ended was not noted.',Undo:'Undo did not work.',backup:'A backup was not made.',Blocks:'The block editor had a problem.','Blocks list':'The list of blocks was not refreshed.',
  Example:'The example of a block was not drawn.',Info:'The picture of a block was not drawn.',Camera:'The camera did not start.','Gallery save':'A photo or video was not saved.','Shared channel note':'A note about shared channels was not shown.',Picker:'A list was drawn too often.','Gamepad tab':'A Gamepad tab did not open.'};
function mk6ErrSay(x){if(x.w!=='Script') return MK6EW[x.w]||(/^App crash/.test(x.m)?'The app closed by itself.':'');if(!x.p&&!x.b) return '';var k=x.k||'';
  return /^(click|dblclick|contextmenu|pointer|mouse|touch|wheel|focus|blur)/.test(k)?'A tap or swipe did not finish.':/^(key|input|change|before|composition|paste|submit|invalid|toggle)/.test(k)?'A choice or typed text was not taken.':/^(on|mk6)/.test(k)?(/Pad/.test(k)?'A gamepad message was not handled.':/Hub|Hall|Lego/.test(k)?'A hub message was not handled.':/Tilt/.test(k)?'A tilt reading was not handled.':'A message from the phone was not handled.'):
    /^(load|error|abort)/.test(k)?'A picture or file was not taken in.':k?'A background step did not finish.':'A part of the app did not finish.'}
function mk6ErrMsg(x){var m=mk6Clean(x.m),s=mk6ErrSay(x);if(s&&x.w==='Script'&&/^Script error\.?$/.test(m)) m='The phone gave no more detail.';return s?s+' '+m:m}
function mk6ErrWhere(x){return x.w==='Script'&&x.p&&window.mk6PageName&&window.mk6PageName(x.p)||x.w}
function mk6ErrText(){return ERRLOG.map(function(x){var h=x.t+'  '+mk6ErrWhere(x)+': '+mk6ErrMsg(x)+(x.n>1?'  (\u00d7'+x.n+')':'');
  return h+(x.b||x.p?'\n    build '+(x.b||'?')+' \u00b7 page '+(x.p||'?')+' \u00b7 '+x.w+(x.k?' \u00b7 '+x.k:''):'\n    build 371 or older')+(x.s?'\n    '+mk6Clean(x.s):'')}).join('\n')}
window.addEventListener('error',function(e){if(/ResizeObserver loop/.test(String(e.message||''))) return; /* a harmless browser notice, not a bug */
  if(!e.message&&!e.error) return;var c=MK6CG,q=c.t&&Date.now()-c.t<1000,x=e.error||(q?c.e:null),k=q&&(!e.error||e.error===c.e)?c.k:'';c.e=null;c.t=0;mk6Err('Script',x||e.message,k)});
window.addEventListener('unhandledrejection',function(e){mk6Err('Script',e.reason)});
// a crash of the app last time, or of its screen just now (Android sent every hub stop first): shown here once
try{var lc=window.MK6Bridge&&MK6Bridge.lastCrash&&MK6Bridge.lastCrash();if(lc) mk6Err('App',lc)}catch(_){}
// build 257 (overall review pick 9): shrink a short label (min px) until it fits its box, instead of cutting it off
function txtFit(el,min){if(!el||!el.clientWidth) return;el.style.fontSize='';var fs=parseFloat(getComputedStyle(el).fontSize)||12;
  while(el.scrollWidth>el.clientWidth+.5&&fs>(min||8)){fs-=.5;el.style.fontSize=fs+'px'}}
// build 379: is the Drive board on screen? Sideways it always is, also when the phone was turned on another page (data-v then still names that page).
// Asking only for the page 'drive' left such a board without sliders, with still meters and with a camera that never started
function bdSeen(){var R=document.documentElement;return R.getAttribute('data-v')==='drive'||R.classList.contains('dash')}
// screen-only timers: they do nothing while the app is in the background, and board ones only run while the board is on screen
function uiEvery(fn,ms,board){return setInterval(function(){if(document.hidden) return;if(board&&!bdSeen()) return;fn()},ms)}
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
  // build 327 (speed): a meter's number changing every frame no longer makes a search of the whole page (about 6,000
  // elements) every frame; only a change in or around a channel tag does
  var SEL='.bdw-chip,.ch-head .tag';
  function near(n){if(n&&n.nodeType===3) n=n.parentNode;return !!(n&&n.nodeType===1&&n.closest&&n.closest(SEL))}
  function hit(rs){for(var i=0;i<rs.length;i++){var r=rs[i];if(near(r.target)) return true;var a=r.addedNodes;
    for(var j=0;a&&j<a.length;j++){var n=a[j];if(n.nodeType===1&&(n.matches(SEL)||n.querySelector(SEL))) return true}}return false}
  try{new MutationObserver(function(rs){if(!q&&hit(rs)) soon()}).observe(document.documentElement,{childList:true,subtree:true,characterData:true})}catch(e){}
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
  // build 262: up to 3 hubs per model (HMAX), 6 channels each. Build 260/261 allowed 6, but a Mould King 6.0 hub
  // has only 3 slots (1, 2 or 3 blinks), so a 4th 6.0 hub copies another; a model saved with 6 keeps hubs 1-3
  var HMAX=3, NMAX=18, PER=6, L='ABCDEF';
  // hub types a slot can have (6 first: the default). Build 273 adds 24 LEGO Technic Hub and 22 LEGO City Hub, build 287 25 LEGO Move Hub
  var HUB_TYPES=[6,4,40,5,14,16,24,22,25,30,31];
  // hub names keep 6 places: an MK 6.0 M1 and an MK 4.0 M1 can both be on and each keeps its own name (hubNk)
  var HNAMES=[0,1,2,3,4,5];
  // saved spots in the wiring picture (C.pfp): the first 3 hubs keep their old keys (part i, hub 18+s, stacked part 21+i);
  // hubs 4-6 use keys of their own so older models keep their pictures
  var HSLOTS=[];for(var hs0=0;hs0<HMAX;hs0++) HSLOTS.push(hs0);
  function pfK(i){return i<18?i:200+i}
  function pfK2(i){return i<18?21+i:300+i}
  function pfH(s){return s<3?18+s:400+s}
  function pfOk(n){return n>=0&&(n<39||(n>=218&&n<200+NMAX)||(n>=318&&n<300+NMAX)||(n>=403&&n<400+HMAX))}
  // parts a port can show in the wiring picture (mk_ = Mould King motors)
  var PF_OK=['m','l','xl','bg','sv','lt','mk_m','mk_l','mk_xl','mk_sv','lg_m','lg_l','lg_xl','lg_cd'];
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
    for(var i=0;i<NMAX;i++) ch.push({name:(names&&i<names.length)?names[i]:(i<PER?DEF[i]:'Channel '+L[i%PER]),inv:false,max:100,rmax:0,rmp:-1,hm:0,ha:-90,hb:90,hs:50,hr:0,off:0,cv:[25,50,75],trim:0,kind:'slider',blink:'off',bright:100,stp:5,la:0,ls:0});
    return {ch:ch,limit:100,ramp:60,zone:100,testPwr:60,dash:true,dgv:2,hubNames:['','','','','',''],spring:true,hst:['off','off','off','off','off','off'],s1:{mode:'axis',a:0,b:1,hold:false},s2:{mode:'axis',a:2,b:3,hold:false},hubs:[0,-1,-1,-1,-1,-1],hubT:[6,6,6,6,6,6],hubA:[{a:'',n:''},{a:'',n:''},{a:'',n:''},{a:'',n:''},{a:'',n:''},{a:'',n:''}],stall:true,hubId:'7ba7',layout:'std',board:[],tilt:{on:false,sens:45,inv:false,all:false,dz:4,ex:0,c0:null},accent:0,accentV:3,pad:{on:true,dead:12,trig:-1,map:{}},safety:{idle:60,warn:30,run:0},seq:[],rec:[]};
  }
  // a hub is its module number plus its type (MK 6.0 or MK 4.0): the same module number may be used once per type
  // an MK 5.0 tank module (type 5) is one module only (always M1), and it can't share the air with an MK 4.0 hub (same radio codes)
  function mk5Clash(a,b){return (a===5&&b===4)||(a===4&&b===5)}
  function cleanHubs(h,ty){
    var out=[],s,t;ty=ty||[];for(s=0;s<HMAX;s++){out.push(-1);if(ty[s]==null) ty[s]=6}
    for(s=0;s<HMAX;s++){var v=Math.round(+(h&&h[s]));out[s]=(v>=0&&v<=2)?(ty[s]===5?0:v):-1}
    for(s=1;s<HMAX;s++) for(t=0;t<s;t++) if(out[s]>=0&&out[s]===out[t]&&ty[s]===ty[t]&&ty[s]<14) out[s]=-1;
    if(out[0]<0){var m=0;while(out.some(function(x,k){return x===m&&ty[k]===ty[0]})) m++;out[0]=ty[0]===5?0:m;if(ty[0]===5) for(s=1;s<HMAX;s++) if(ty[s]===5) out[s]=-1}
    for(s=1;s<HMAX;s++) for(t=0;t<s;t++) if(out[s]>=0&&out[t]>=0&&mk5Clash(ty[s],ty[t])) out[s]=-1;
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
      out.push({id:typeof x.id==='string'?x.id:uid(),name:String(x.name||'Program').slice(0,24),loop:x.loop===true,reps:pickOf(x.reps,[1,2,3,5,10],1),speed:pickOf(x.speed,[0.5,0.75,1,1.5,2],1),delay:pickOf(x.delay,[0,1,2,3,5,10],0),nq:x.nq===true?true:undefined,fr:x.fr===true?true:undefined,tk:tk,pg:x.pg?cleanPg(x.pg)||undefined:undefined});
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
  // ---- Programs (build 346, Azim: "Ganti terus"): blocks in place of sequences ----
  // A sequence keeps its own data (tk, loop, reps) untouched as the original copy. While its blocks have not been changed the
  // program is worked out from that copy each time (pgOf), so older builds, backups and shared models still open it; the first
  // change in the editor saves the blocks beside it as q.pg = {v:1,s:[stack...]}.
  // stack = {x,y,h:1 when it starts with "when tapped",s:[step...]} or {x,y,q:condition} for a loose sensor block
  // steps: run {c,p,d,e} · keep {t:'set',c,p} · stop {c, -1 = all motors} · light {c,m 0 on 1 blink 2 pulse 3 off,d,p,e} · wait {d}
  //        rep {n,s} · for {s} until stopped · all {s} each step at the same time · grp {s} one by one · if {q,s,x}
  // build 350: drive {j outputs, m 0 forward 1 back 2 left 3 right, p,d} · until {q} · tap {tx message} · ramp {c,p,z,d} from p to z
  //        prog {id} another program as one step · turn {c,v degrees,p} (LEGO motors that know their angle)
  //        a stack with h:2 starts with "when" and its condition q; it fires each time q becomes true while the program runs
  //        j = [[channel, forward, back, left, right, 1 = steering]...] in %, taken from a joystick on the board (pgDrives)
  // build 351: ru {s,q} repeat until: the blocks, then the question, again until it is true · if2 {q,r,o 0 and 1 or,s} two conditions
  //        cset {v} · cadd {v 1 or -1}: the program's one counter · conditions: tilt, dist (o:1 = over), col, cnt {v} count reaches v
  // build 352: until and until-or-after share t:'until' (u = give up waiting after u seconds) · end: the whole program ends here
  //        rnd {d,u} wait between d and u seconds · fol {c,a 0 left/right 1 forward/back,p} the motor follows the phone's tilt · condition stk {c}
  //        off:1 on a step or a "when" stack: turned off, skipped with everything inside it (pgOnly)
  // build 354: note {tx} a heading for the reader, never run (pgOnly takes it out) · servo {c,v degrees} · condition lean {v 0 left 1 right
  //        2 forward 3 back 4 any way}: the LEGO hub's own tilt · fo:1 on a step with others inside: folded to one row in the editor only
  // k on run and light = [offset, length]: a piece of a longer block that a repeat zone cut, so its soft start stays as it was
  var PG_MAXN=400,PG_MAXD=14,PG_MAXS=60;
  function pgR2(v){return Math.round(v*100)/100}
  function cleanPg(x){
    if(!x||typeof x!=='object'||!Array.isArray(x.s)) return null;
    var left=PG_MAXN,ch=function(v,d){v=Math.round(+v);return v>=0&&v<NMAX?v:d},dur=function(v,d){return r1(num(v,0.1,600,d))};
    var cond=function(q){if(!q||typeof q!=='object') return null;if(!OLD[q.k]) return qClean(q,true,E9,0);
      if(q.k==='tilt') return {k:'tilt',v:pickOf(q.v,[0,1,2,3],0)};
      if(q.k==='dist') {var ds={k:'dist',c:ch(q.c,0),v:Math.round(num(q.v,1,25,10))};if(+q.o===1) ds.o=1;return ds}
      if(q.k==='stk') return {k:'stk',c:ch(q.c,0)};
      if(q.k==='lean') return {k:'lean',v:pickOf(q.v,[0,1,2,3,4],0)};
      if(q.k==='cnt') return {k:'cnt',v:Math.round(num(q.v,1,999,5))};
      if(q.k==='col') return {k:'col',c:ch(q.c,0),v:Math.round(num(q.v,0,10,9))};
      return null};
    var OLD={tilt:1,dist:1,stk:1,lean:1,cnt:1,col:1},E9={left:function(n){return n?(left-=n):left},cond:cond,ch:ch,old:OLD};
    var list=function(a,dep){var o=[];if(!Array.isArray(a)||dep>PG_MAXD) return o;
      for(var i=0;i<a.length&&left>0;i++){var q=step(a[i],dep);if(!q) continue;if(a[i].off) q.off=1;if(a[i].fo&&q.s) q.fo=1;o.push(q);if(q.t==='for'||q.t==='end') break}return o};
    var step=function(q,dep){if(!q||typeof q!=='object') return null;left--;var o=null;
      if(q.t==='run'||q.t==='light'){o={t:q.t,c:ch(q.c,0),p:q.t==='run'?Math.round(num(q.p,-100,100,60)):Math.round(num(q.p,0,100,+q.p<0?0:100)),d:dur(q.d,1),e:pickOf(q.e,[0,1,2],0)};
        if(q.t==='light') o.m=pickOf(q.m,[0,1,2,3],0);
        if(Array.isArray(q.k)&&+q.k[1]>0&&+q.k[0]>=0&&+q.k[0]+o.d<=+q.k[1]+0.05) o.k=[r1(+q.k[0]),r1(+q.k[1])]}
      else if(q.t==='set') o={t:'set',c:ch(q.c,0),p:Math.round(num(q.p,-100,100,60))};
      else if(q.t==='stop') o={t:'stop',c:+q.c===-1?-1:ch(q.c,-1)};
      else if(q.t==='wait') o={t:'wait',d:dur(q.d,1)};
      else if(q.t==='drive'){var jl=pgCleanJ(q.j);if(jl) o={t:'drive',j:jl,m:pickOf(q.m,[0,1,2,3],0),p:Math.round(num(q.p,1,100,60)),d:dur(q.d,1)}}
      else if(q.t==='until'){o={t:'until',q:cond(q.q)};if(q.u!=null) o.u=dur(q.u,5)}
      else if(q.t==='end') o={t:'end'};
      else if(q.t==='note') o={t:'note',tx:pgText(q.tx)||'Note'};
      else if(q.t==='servo') o={t:'servo',c:ch(q.c,-1),v:Math.round(num(q.v,-3600,3600,0))};
      else if(q.t==='rnd') o={t:'rnd',d:dur(q.d,1),u:dur(q.u,4)};
      else if(q.t==='fol') o={t:'fol',c:ch(q.c,0),a:+q.a===1?1:0,p:Math.round(num(q.p,1,100,60))};
      else if(q.t==='tap') o={t:'tap',tx:pgText(q.tx)};
      else if(q.t==='ramp') o={t:'ramp',c:ch(q.c,0),p:Math.round(num(q.p,-100,100,0)),z:Math.round(num(q.z,-100,100,80)),d:dur(q.d,4)};
      else if(q.t==='prog') o={t:'prog',id:typeof q.id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(q.id)?q.id:''};
      else if(q.t==='turn') o={t:'turn',c:ch(q.c,0),v:Math.round(num(q.v,-3600,3600,90)),p:Math.round(num(q.p,1,100,40))};
      else if(q.t==='ru') o={t:'ru',s:list(q.s,dep+1),q:cond(q.q)};
      else if(q.t==='if2') o={t:'if2',q:cond(q.q),r:cond(q.r),o:+q.o===1?1:0,s:list(q.s,dep+1)};
      else if(q.t==='cset') o={t:'cset',v:Math.round(num(q.v,0,999,0))};
      else if(q.t==='cadd') o={t:'cadd',v:+q.v===-1?-1:1};
      else if(q.t==='rep') o={t:'rep',n:Math.round(num(q.n,1,99,3)),s:list(q.s,dep+1)};
      else if(q.t==='for'||q.t==='all'||q.t==='grp') o={t:q.t,s:list(q.s,dep+1)};
      else if(q.t==='if'){o={t:'if',q:cond(q.q),s:list(q.s,dep+1)};if(Array.isArray(q.x)) o.x=list(q.x,dep+1)}
      else if(q.t==='call') o=qCall(q,E9);
      else if(qS(q.t)) o=qStep(qS(q.t),q,E9,list,dep);
      return o};
    var out=[];x.s.slice(0,PG_MAXS).forEach(function(k){if(!k||typeof k!=='object') return;var o={x:Math.round(num(k.x,-9999,9999,10)),y:Math.round(num(k.y,-9999,9999,10))};
      if(k.h===2){o.h=2;if(k.off) o.off=1;o.q=cond(k.q);o.s=list(k.s,0);out.push(o);return}
      if(k.h===3){o.h=3;if(k.off) o.off=1;o.m=qName(k.m,'message1');o.s=list(k.s,0);out.push(o);return}
      if(k.h===4){if(!qId(k.id)) return;o.h=4;o.id=k.id;o.n=qName(k.n,'my block');o.a=qArgs(k.a);o.s=list(k.s,0);out.push(o);return}
      if(k.q){o.q=OLD[k.q.k]||(qK(k.q.k)||{}).b?cond(k.q):qClean(k.q,false,E9,0);if(o.q) out.push(o);return}
      if(k.h) o.h=1;o.s=list(k.s,0);if(o.h||o.s.length) out.push(o)});
    var ret={v:1,s:out},va=qNames(x.va,60),li=qNames(x.li,30);if(va.length) ret.va=va;if(li.length) ret.li=li;var hv=qNames(x.hv,60).filter(function(n){return va.indexOf(n)>=0});if(hv.length) ret.hv=hv;return ret;
  }
  function pgText(x){return String(x==null?'':x).replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,30)}
  function pgCleanJ(j){if(!Array.isArray(j)) return null;var o=[],f=function(v){return Math.round(num(v,-100,100,0))};
    j.slice(0,5).forEach(function(e){if(!Array.isArray(e)) return;var c=Math.round(+e[0]);if(!(c>=0&&c<NMAX)||o.some(function(x){return x[0]===c})) return;o.push([c,f(e[1]),f(e[2]),f(e[3]),f(e[4]),e[5]===1?1:0])});return o.length?o:null}
  // what a joystick gives its outputs for forward, back, left and right. A car steers while it drives on; tracks turn on the spot.
  function pgDriveOf(it){var U=[],D=[],l=[],r=[],c=[],add=function(ch,a,b,x,y){if(ch>=0&&ch<NMAX&&c.indexOf(ch)<0&&isActive(ch)&&!tkLight(ch)){c.push(ch);U.push(a);D.push(b);l.push(x);r.push(y)}};
    if(it.mx||it.vh==='own'){var T=(it.mx?C.mimap:it.mp)||{},g=function(k,i){return ((T[k]||[])[i]|0)},m=function(ch,i){add(ch,g('u',i),g('d',i),g('l',i),g('r',i))};
      if(it.mx){m(it.c,0);m(it.d,1);var sv=miSvOf(it.c);if(sv>=0) m(sv,2)}else{m(it.c,0);if(it.c2>=0) m(it.c2,1);m(it.d,2);if(it.c3>=0) m(it.c3,3)}}
    else if(it.m==='tank'){add(it.c,1,-1,-1,1);add(it.d,1,-1,1,-1)}
    else{add(it.c,1,-1,0,0);if(it.c2>=0) add(it.c2,1,-1,0,0);add(it.d,0,0,-1,1)}
    var spin=c.some(function(_,i){return (U[i]||D[i])&&(l[i]||r[i])}),k=function(v){return Math.max(-1,Math.min(1,v))*100};
    return pgCleanJ(c.map(function(ch,i){return [ch,k(U[i]),k(D[i]),k(spin?l[i]:U[i]+l[i]),k(spin?r[i]:U[i]+r[i]),U[i]||D[i]?0:1]}))}
  function pgDrives(){var o=[],seen={},put=function(j){var s=j&&JSON.stringify(j);if(s&&!seen[s]){seen[s]=1;o.push(j)}};
    (C.board||[]).forEach(function(it){if(it&&it.k==='j') put(pgDriveOf(it))});
    // no joystick on the board: the first two motors as left and right wheel
    if(!o.length){var m=activeIdx().filter(function(i){return !tkLight(i)});put(pgCleanJ(m.length>1?[[m[0],100,-100,-100,100,0],[m[1],100,-100,100,-100,0]]:[[m[0]||0,100,-100,100,100,0]]))}
    return o}
  function pgDriveTx(j){var a=j.filter(function(e){return !e[5]}).concat(j.filter(function(e){return e[5]})).map(function(e){return tagOf(e[0])});return a.length>3?a[0]+' \u2026 '+a[a.length-1]:a.join(' + ')}
  // ---- a sequence's tracks become blocks with exactly the same timing ----
  function pgSpan(bl,a,z){var out=[],t=a,i=0;bl=bl.slice().sort(function(p,q){return p.t-q.t||p.c-q.c});
    var wait=function(o,d){if(d>0.049) o.push({t:'wait',d:r1(d)})};
    var one=function(q){var lt=tkLight(q.c),o={t:lt?'light':'run',c:q.c,p:lt?Math.max(0,q.p):q.p,d:q.d,e:q.e||0};if(lt) o.m=q.m||0;if(q.k&&(o.e||o.m)) o.k=q.k;return o};
    while(i<bl.length){var cl=[bl[i]],e=bl[i].t+bl[i].d;i++;
      while(i<bl.length&&bl[i].t<e-0.049){cl.push(bl[i]);e=Math.max(e,bl[i].t+bl[i].d);i++}
      var s=cl[0].t;wait(out,s-t);
      if(cl.length===1) out.push(one(cl[0]));
      else if(cl.every(function(q){return Math.abs(q.t-s)<0.05})) out.push({t:'all',s:cl.map(one)});
      else{var by={},ks=[];cl.forEach(function(q){if(!by[q.c]){by[q.c]=[];ks.push(q.c)}by[q.c].push(q)});
        out.push({t:'all',s:ks.map(function(c){var o=[],u=s;by[c].forEach(function(q){wait(o,q.t-u);o.push(one(q));u=q.t+q.d});return o.length===1?o[0]:{t:'grp',s:o}})})}
      t=e}
    wait(out,z-t);return out}
  function pgSteps(tk){var end=tkEnd(tk),z=tk.z&&tk.z.b<=end+0.05?tk.z:null,b=tk.b;if(!z) return pgSpan(b,0,end);
    // a block that crosses the edge of the repeat zone is cut there; its pieces remember where they were in the whole block
    var o=[];b.forEach(function(q){var p=[{c:q.c,t:q.t,d:q.d,p:q.p,e:q.e,m:q.m,o:0}];[z.a,z.b].forEach(function(x){var r=[];p.forEach(function(s){
        if(s.t<x-0.049&&s.t+s.d>x+0.049){r.push({c:s.c,t:s.t,d:r1(x-s.t),p:s.p,e:s.e,m:s.m,o:s.o},{c:s.c,t:x,d:r1(s.t+s.d-x),p:s.p,e:s.e,m:s.m,o:r1(s.o+x-s.t)})}else r.push(s)});p=r});
      if(p.length>1) p.forEach(function(s){s.k=[s.o,q.d]});o=o.concat(p)});
    var inn=function(a,e){return o.filter(function(q){return q.t>=a-0.049&&q.t+q.d<=e+0.049})};
    return pgSpan(inn(0,z.a),0,z.a).concat([{t:'rep',n:z.n,s:pgSpan(inn(z.a,z.b),z.a,z.b)}],z.b<end-0.049?pgSpan(inn(z.b,end),z.b,end):[])}
  function pgConv(q){var s=[];
    if(q.tk&&q.tk.b.length){s=pgSteps(q.tk);
      if(q.loop) s=[{t:'for',s:s}];else{if(q.reps>1) s=[{t:'rep',n:q.reps,s:s}];s.push({t:'stop',c:-1})}}
    return {v:1,s:[{x:10,y:10,h:1,s:s}]}}
  var PGC=typeof WeakMap==='function'?new WeakMap():null;
  // the program of a saved item: its own blocks, or the ones worked out from the original sequence (kept until that changes)
  function pgOf(q){if(q.pg) return q.pg;var k=JSON.stringify([q.tk,q.loop,q.reps])+'|'+C.ch.map(function(c){return c.kind==='light'?1:0}).join(''),h=PGC&&PGC.get(q);
    if(h&&h.k===k) return h.p;var p=pgConv(q);if(PGC) PGC.set(q,{k:k,p:p});return p}
  // build 352: what is left when the blocks that are turned off (and all inside them) and the notes are taken out; the numbers (_n) stay
  function pgOnly(l){var any=function(a){return a.some(function(q){return q.off||q.t==='note'||q.s&&any(q.s)||q.x&&any(q.x)})};if(!any(l)) return l;
    return l.filter(function(q){return !q.off&&q.t!=='note'}).map(function(q){if(!q.s&&!q.x) return q;var o=Object.assign({},q);if(q.s) o.s=pgOnly(q.s);if(q.x) o.x=pgOnly(q.x);return o})}
  function pgOffs(pg){var n=0;pg.s.forEach(function(k){if(k.off) n++;pgEach(k.s,function(q){if(q.off) n++})});return n}
  function pgMain(pg){var cl=null;return pg.s.filter(function(k){return k.h&&!k.off&&(k.h!==4||(cl=cl||qCalled(pg))[k.id])}).map(function(k){var s=pgOnly(k.s);return s===k.s?k:Object.assign({},k,{s:s})}).filter(function(k){return k.s.length})}
  function pgTaps(pg){return pgMain(pg).filter(function(k){return k.h===1})}
  function pgBy(id){return (C.seq||[]).filter(function(x){return x.id===id})[0]||null}
  function pgHas(q){return pgMain(pgOf(q)).some(function(k){return k.h<3})}
  function pgEach(l,f){(l||[]).forEach(function(q){f(q);if(q.s) pgEach(q.s,f);if(q.x) pgEach(q.x,f)})}
  function pgCount(pg){var n=0;pg.s.forEach(function(k){if(k.q) n++;if(k.q&&k.h!==2) return;if(k.h) n++;pgEach(k.s,function(q){n++;pgXs(q,function(){n++})})});return n}
  function pgChans(pg){var o=[];pgMain(pg).forEach(function(k){pgEach(k.s,function(q){(q.j?q.j.map(function(e){return e[0]}):q.t==='cm'||q.t==='deg'?(C.cmr?C.cmr.j.map(function(e){return e[0]}):[]):[q.c]).forEach(function(c){if(c>=0&&o.indexOf(c)<0) o.push(c)})})});return o.sort(function(a,b){return a-b})}
  // how long it takes: {s seconds, inf runs until stopped, v depends on something: w = '' sensor, tap, motor, when}
  // build 371 (Azim: "Ya, terus berjalan"): a row under "when tapped" whose last block is "follows the phone" goes on until Stop, as long as a motor follows.
  // Every other program ends as before, also one that follows the phone and then does something else last. In a program that another one runs, this does not count.
  function pgStays(pg){return pgTaps(pg).some(function(k){return k.s[k.s.length-1].t==='fol'})}
  function pgOn(R){return R.stay&&Object.keys(R.act).some(function(c){return R.act[c].fol!=null})}
  function pgLen(pg,mem,sub){
    mem=mem||{};var W='',ends=0,ww=function(w){if(!W||w==='tap') W=w};
    var seq=function(l){var r={s:0,inf:false,v:false};l.forEach(function(q){var a=one(q);r.s+=a.s;r.inf=r.inf||a.inf;r.v=r.v||a.v});return r};
    var one=function(q){var a,b;
      if(q.t==='run'||q.t==='light'||q.t==='wait'||q.t==='drive'||q.t==='ramp') return {s:q.d,inf:false,v:false};
      if(q.t==='vrun'||q.t==='vdrv'||q.t==='vwait'){var wd=q.t==='vwait'?q.w.a:q.w.b;if(typeof wd!=='object') return {s:qLim(wd,0,3600),inf:false,v:false};ww('values');return {s:0,inf:false,v:true}}
      if(q.t==='vrep'){a=seq(q.s);if(typeof q.w.a!=='object') return {s:a.s*Math.round(qLim(q.w.a,0,9999)),inf:a.inf,v:a.v};ww('values');return {s:0,inf:a.inf,v:true}}
      if(q.t==='ask'||q.t==='call'||(q.t==='msg'&&q.o===1)){ww(q.t==='ask'?'answer':'values');return {s:0,inf:false,v:true}}
      if(q.t==='endt'){ends+=2;return {s:0,inf:false,v:true}}
      if(q.t==='say'){if(typeof q.w.b!=='object') return {s:qLim(q.w.b,0,3600),inf:false,v:false};ww('values');return {s:0,inf:false,v:true}}
      if(q.t==='cm'||q.t==='deg'){var rt0=C.cmr&&(q.t==='cm'?C.cmr.cm:C.cmr.dg);if(rt0&&typeof q.w.a!=='object') return {s:Math.abs(qLim(q.w.a,-5000,5000))/rt0*(mem._sp||1),inf:false,v:false};ww(rt0?'values':'model');return {s:0,inf:false,v:true}}
      if(q.t==='rnd'){ww('rnd');return {s:(q.d+q.u)/2,inf:false,v:true}}
      if(q.t==='end') ends++;
      if(q.t==='ru'){a=seq(q.s);ww(q.q&&q.q.k==='cnt'?'count':'sensor');return {s:0,inf:a.inf,v:true}}
      if(q.t==='until'||q.t==='tap'||q.t==='turn'||q.t==='vturn'){ww(q.t==='tap'?'tap':q.t!=='until'?'motor':q.q&&q.q.k==='cnt'?'count':'sensor');return {s:0,inf:false,v:true}}
      if(q.t==='prog'){var u=pgBy(q.id);if(!u) return {s:0,inf:false,v:false};
        if(!mem[q.id]){mem[q.id]={s:0,inf:false,v:false};var z=pgLen({s:pgTaps(pgOf(u))},mem,true);mem[q.id]={s:z.s/(u.speed||1),inf:z.inf,v:z.v,w:z.w,e:z.e}}
        if(mem[q.id].e) ends+=2;
        if(mem[q.id].v) ww(mem[q.id].w||'sensor');return mem[q.id]}
      if(q.t==='rep'){a=seq(q.s);return {s:a.s*q.n,inf:a.inf,v:a.v}}
      if(q.t==='for'){a=seq(q.s);return {s:0,inf:true,v:a.v}}
      if(q.t==='grp') return seq(q.s);
      if(q.t==='all'){var m={s:0,inf:false,v:false};q.s.forEach(function(x){a=one(x);m.s=Math.max(m.s,a.s);m.inf=m.inf||a.inf;m.v=m.v||a.v});return m}
      if(q.t==='if'||q.t==='if2'){a=seq(q.s);b=seq(q.x||[]);return {s:Math.max(a.s,b.s),inf:a.inf||b.inf,v:a.v||b.v||a.inf!==b.inf||Math.abs(a.s-b.s)>0.001}}
      return {s:0,inf:false,v:false}};
    var m={s:0,inf:false,v:false};pgMain(pg).forEach(function(k){if(k.h===4) return;var a=seq(k.s);if(k.h===3){m.v=true;W=W||'values';return}m.s=Math.max(m.s,a.s);m.inf=m.inf||a.inf;m.v=m.v||a.v;if(k.h===2) m.on=m.inf=true});m.s=pgR2(m.s);m.w=m.on?'when':W==='sensor'?'':W;m.e=ends>0;
    // an "end the program" that is not simply the last block: it can end at any moment
    var top=pgMain(pg);if(ends&&!(ends===1&&top.length===1&&!m.on&&top[0].s[top[0].s.length-1].t==='end')){m.v=true;m.inf=false;m.w='end'}else if(!sub&&pgStays(pg)) m.inf=true;return m}
  function pgLenTx(q){var l=pgLen(pgOf(q),{_sp:q.speed||1}),s=l.s/(q.speed||1);return l.w==='end'?'Until a block ends it':l.w==='when'?'Listens until stopped':l.inf?'Repeats until stopped':l.v?(l.w==='tap'?'Waits for your tap':l.w==='motor'?'Depends on the motor':l.w==='count'?'Depends on the count':l.w==='rnd'?'Different each time':l.w==='values'?'Depends on the values':l.w==='answer'?'Waits for your answer':l.w==='model'?'Measure your model first':'Depends on the sensor'):s<60?r1(s).toFixed(1)+' s':fmtTime(s*1000)}
  // channels i and j trade places in a program too
  function pgSwap(pg,f){var c=function(q){if(q&&q.c>=0) q.c=f(q.c);if(q&&q.j) q.j.forEach(function(e){e[0]=f(e[0])})};pg.s.forEach(function(k){pgXd(k.q,c);pgEach(k.s,function(q){c(q);pgXs(q,c)})})}

  // ---- running a program: on the phone, step by step, with its own clock so timing never drifts ----
  // T is program time in seconds (real time x speed). Every row that runs at the same time is a thread; the last block started
  // on a channel drives it. A block's value over time (soft start, blink, pulse) is the same sum the sequences used.
  function pgShape(a,t){var k=1,L=a.d,r=a.e===1?0.3:a.e===2?1:0;if(a.k){t+=a.k[0];L=a.k[1]}
    if(r){r=Math.min(r,L/2);k=Math.max(0,Math.min(1,t/r,(L-t)/r))}
    if(a.m===1) k*=(Math.floor(t/0.5+1e-9)%2)?0:1;else if(a.m===2) k*=0.3+0.7*(0.5-0.5*Math.cos(t/1.2*2*Math.PI));
    return Math.round((a.z==null?a.p:a.p+(a.z-a.p)*Math.max(0,Math.min(1,t/L)))*k)||0}
  // blocks numbered in reading order (_n), conditions too: the editor knows them by the same numbers
  function pgNum(pg){var n=0,go=function(l){l.forEach(function(q){q._n=n++;if(q.q) q.q._n=n++;if(q.r) q.r._n=n++;if(q.s) go(q.s);if(q.x) go(q.x)})};
    pg.s.forEach(function(k){if(k.q&&k.h!==2){k._n=n++;return}if(k.h) k._n=n++;if(k.q) k.q._n=n++;go(k.s)});return pg}
  function pgCounts(pg){var y=false,c=function(q){if(q&&(q.k==='cnt'||q.k==='num')) y=true};pgMain(pg).forEach(function(k){pgXd(k.q,c);pgEach(k.s,function(q){if(q.t==='cset'||q.t==='cadd') y=true;pgXs(q,c)})});return y}
  function pgNew(pg0,sp){var pg=JSON.parse(JSON.stringify(pg0)),R={sp:sp||1,act:{},th:[],hot:{},end:0,done:false,tilt:false,sen:[],tw:0,g0:TILT.g,gl:TILT.g,z:null,sig:JSON.stringify(pg0),wh:[],taps:[],turns:[],sub:{},T:0,cnt:0,uc:pgCounts(pg0),sk:{},why:'',whyN:null,va:Object.create(null),li:Object.create(null),hid:{},ans:'',tm:0,xt:0,xo:0,rc:[],df:{},asks:[],cur:null,say:null,led:null,pad:null,pn:null,vn:{v:(pg0.va||[]).slice(),l:(pg0.li||[]).slice()}};
    pgNum(pg);
    pgMain(pg).forEach(function(k){if(k.h===2) R.wh.push({q:k.q,s:k.s,was:false,busy:false});else if(k.h===3) R.rc.push({m:k.m,s:k.s});else if(k.h===4) R.df[k.id]=k;else R.th.push({at:0,st:[{l:k.s,i:0}],kids:0,up:null})});
    // the programs it runs, as they are now, each at its own speed
    var sub=function(p){pgMain(p).forEach(function(k){pgEach(k.s,function(q){if(q.t!=='prog'||R.sub[q.id]) return;var u=pgBy(q.id);if(!u) return;var c=JSON.parse(JSON.stringify(pgOf(u))),v=u.speed||1;R.sub[q.id]=c;if(pgCounts(c)) R.uc=true;pgMain(c).forEach(function(y){if(y.h===4) R.df[y.id]=y});['va','li'].forEach(function(z){(c[z]||[]).forEach(function(n){var l=R.vn[z.charAt(0)];if(l.indexOf(n)<0) l.push(n)})});
      if(v!==1) pgMain(c).forEach(function(y){pgEach(y.s,function(z){if(z.w) z.sp=v;if(z.d) z.d/=v;if(z.u) z.u/=v;if(z.k) z.k=[z.k[0]/v,z.k[1]/v]})});sub(c)})})};sub(pg);
    var nd=pgNeeds(pg);R.tilt=nd.tilt;R.sen=nd.sen;R.sn=nd.sn;R.tn=nd.tn;R.pad=nd.pad;R.pn=nd.pn;R.stay=pgStays(pg);
    return R}
  // build 347: what a program listens to: phone tilt, and [kind, channel] for every LEGO sensor block that can run
  // build 350: also in the programs it runs; why = something that must be put right first (id = the program itself)
  // build 351: n, sn, tn = the number of the block each of them comes from, so the editor can mark it red
  function pgNeeds(pg0,id){var pg=pgNum(JSON.parse(JSON.stringify(pg0))),o={tilt:false,sen:[],why:'',n:null,sn:[],tn:null},done={},path=id?[id]:[],no=function(t,n){if(!o.why){o.why=t;o.n=n}};
    var sen=function(k,c,n){if(!o.sen.some(function(x){return x[0]===k&&x[1]===c})){o.sen.push([k,c]);o.sn.push(n)}},cond=function(c,pn){if(!c||c.k==='cnt') return;if(qK(c.k)){deep(c,pn!=null?pn:c._n);return}var n=pn!=null?pn:c._n;if(c.k==='tilt'){if(!o.tilt) o.tn=n;o.tilt=true}else sen(c.k,c.k==='lean'?-1:c.c,n)};
    var tl=function(n){if(!o.tilt) o.tn=n;o.tilt=true},deep=function(x,n){pgXd(x,function(y){qNeedX(y,{tilt:function(){tl(n)},sen:function(k,c){sen(k,c,n)},cond:function(z){cond(z,n)},pad:function(b){if(!o.pad){o.pad=[];o.pn=n}if(o.pad.indexOf(b)<0) o.pad.push(b)}})})},defs={};pg.s.forEach(function(k){if(k.h===4) defs[k.id]=1});
    var look=function(l,pn){l.forEach(function(k){if(k.h===2){if(k.q) cond(k.q,pn);else no('Put a sensor block in \u201cwhen\u201d first.',pn!=null?pn:k._n)}
      pgEach(k.s,function(q){var n=pn!=null?pn:q._n;if(q.q) cond(q.q,pn);else if(q.t==='until'||q.t==='ru') no('Put a sensor block in \u201cuntil\u201d first.',n);
        if(q.t==='if2'){if(q.r) cond(q.r,pn);if(!q.q||!q.r) no('Put a sensor block in both rows of \u201cif\u201d first.',n)}
        if((q.t==='turn'&&q.v)||q.t==='vturn') sen('ang',q.c,n);
        if(q.w) Object.keys(q.w).forEach(function(z){deep(q.w[z],n)});
        if(q.t==='call'&&!defs[q.id]) no('Your block \u201c'+q.n+'\u201d has no \u201cdefine\u201d any more. Take this block out, or make it again.',n);
        if(q.t==='servo'||q.t==='vsrv'){var sw=pgSvWhy(q.c);if(sw) no(sw,n)}
        if(q.t==='cm'||q.t==='deg'){var mw=cmWhy(q.t);if(mw&&!o.why) o.cm=q.t;if(mw) no(mw,n)}
        if(q.t==='fol'){if(!o.tilt) o.tn=n;o.tilt=true}
        if(q.t!=='prog') return;if(!q.id){no('Choose a program in the \u201crun\u201d block.',n);return}
        var u=pgBy(q.id);if(!u){no('A program in a \u201crun\u201d block was deleted. Choose another one.',n);return}
        if(path.indexOf(q.id)>=0){no('\u201c'+(u.name||'Program')+'\u201d runs itself. Choose another program in the \u201crun\u201d block.',n);return}
        if(done[q.id]) return;var p=pgOf(u);if(!pgTaps(p).length){no('\u201c'+(u.name||'Program')+'\u201d has no blocks under \u201cwhen tapped\u201d.',n);return}
        p.s.forEach(function(k){if(k.h===4) defs[k.id]=1});path.push(q.id);look(pgMain(p),n);path.pop();done[q.id]=1})})};
    look(pgMain(pg));return o}
  // build 347: why a sensor block cannot be trusted now ('' = it has a fresh reading). No reading is never taken as "nothing there".
  function pgAngWhy(c){var A=tagOf(c)+' '+((C.ch[c]&&C.ch[c].name)||''),p=c%PER;
    if(!S.connected) return 'Connect the hub first: it turns '+A+' by degrees.';
    if(!isLego((c/PER)|0)||!isActive(c)) return A+' is not on a LEGO hub, so it cannot turn by degrees.';
    if(C.ch[c].hm===1) return A+' is set as a servo. Use Normal (speed) to turn it by degrees.';
    var d=lgFresh(c);if(!d) return 'No answer from the hub about '+A+'.';
    if(!Array.isArray(d.dev)||LG_TACHO.indexOf(d.dev[p])<0) return 'No motor that knows its angle on '+tagOf(c)+'.';
    return Array.isArray(d.pos)&&d.pos[p]!=null?'':'No angle yet from '+A+'.'}
  // build 352: "is stuck" comes from the LEGO hub's own stuck motor guard
  function pgStkWhy(c){var A=tagOf(c)+' '+((C.ch[c]&&C.ch[c].name)||''),p=c%PER;
    if(!S.connected) return 'Connect the hub first: it tells when '+A+' is stuck.';
    if(!isLego((c/PER)|0)||!isActive(c)) return A+' is not on a LEGO hub, so nothing tells when it is stuck.';
    if(C.ch[c].hm===1) return A+' is set as a servo, so nothing tells when it is stuck.';
    if(C.lg&&C.lg.guard===false) return 'The stuck motor guard is off. Turn it on in Settings \u203a Hubs & connection.';
    var d=lgFresh(c);if(!d) return 'No answer from the hub about '+A+'.';
    if(!Array.isArray(d.dev)||LG_TACHO.indexOf(d.dev[p])<0) return 'No motor that knows its angle on '+tagOf(c)+'.';
    return Array.isArray(d.stall)?'':'This hub does not tell when a motor is stuck.'}
  function pgStall(c){var d=lgFresh(c);return !!(d&&Array.isArray(d.stall)&&d.stall[c%PER]===1)}
  // The hub keeps a motor "stuck" until it has had power 0. It counts as stuck here only while the program still pushes the same way;
  // after a stop or a turn-round the channel stays at 0 until the hub has let go (pgHeld), so the next block is not blocked too.
  function pgStuck(R,c){if(!pgStall(c)){if(R.sk) delete R.sk[c];return false}if(!R.sk) return true;
    var v=Math.sign(pgVal(R,c,R.T)),s=R.sk[c]||(R.sk[c]={v:v,rel:!v});if(v!==s.v) s.rel=true;return !s.rel}
  function pgHeld(R,c){if(!R.sk[c]) return false;pgStuck(R,c);return !!(R.sk[c]&&R.sk[c].rel)}
  function pgStkUse(c){var R=S.play&&S.play.pg;return !!(R&&R.sen.some(function(x){return x[0]==='stk'&&x[1]===c}))}
  var PG_STK=20;
  // ---- build 354: the servo block ----
  // A servo channel's value -100..100 is a place in its own range, not a power. In degrees: {lo, hi, mid, ac: 0 = it stays where it is at
  // value 0 (Mi hub, "back to the middle" off)}; null = this channel is not a servo. A Mi hub has its own servo channel; on a hub that
  // knows angles (LEGO, H4.0, H6.0) a port set as Servo. Mould King 6.0 and 4.0 only take power.
  function pgSvR(c){var s=(c/PER)|0,h=C.ch[c];if(!(c>=0)||!h||!isActive(c)) return null;
    if(isMi(s)){var v=miSv(s);return c===miSvCh(s)&&v.n>=0?{lo:v.lo,hi:v.hi,mid:(v.lo+v.hi)/2,ac:v.ac}:null}
    if(!isHall(s)||h.hm!==1) return null;var lo=Math.min(h.ha,h.hb),hi=Math.max(h.ha,h.hb);
    return hi>lo?{lo:lo,hi:hi,mid:h.hcen!=null&&h.hcen>=lo&&h.hcen<=hi?h.hcen:(lo+hi)/2,ac:1}:null}
  function pgSvWhy(c){if(pgSvR(c)) return '';var s=(c/PER)|0;if(!(c>=0)) return 'Choose a servo in the \u201cservo\u201d block first.';
    if(!isActive(c)) return tagOf(c)+' is not on a hub of this model. Choose another servo in the block.';
    if(isMi(s)) return c!==miSvCh(s)?tagOf(c)+' is a motor output of the Mi hub. Its servo is '+tagOf(miSvCh(s))+'.':'The servo of this Mi hub is off. Type its number in Settings \u203a Hubs & connection.';
    if(isHall(s)) return tagOf(c)+' is not set as a servo. Set it to Servo (position) in Channels & motors.';
    return tagOf(c)+' is on a hub that only takes power, not a position (Mould King 6.0 and 4.0), so a servo block cannot move it.'}
  // the channel value that puts it at d degrees, inside its range. Reverse on the channel turns the sides round, as for a stick.
  function pgSvPct(c,d){var r=pgSvR(c);if(!r) return 0;var inv=!!C.ch[c].inv;d=Math.max(r.lo,Math.min(r.hi,inv?-d:d));
    var p=Math.round((d<r.mid?(d-r.mid)/(r.mid-r.lo):d>r.mid?(d-r.mid)/(r.hi-r.mid):0)*100);
    // with "back to the middle" off a 0 means "stay": 1% from the middle is the nearest place that can be asked for
    if(!p&&!r.ac) p=1;return (inv?-p:p)||0}
  // a servo block holds this channel now: its value is a place, so power limits and curves leave it alone (goalOf)
  function pgSvOn(i){var R=S.play&&S.play.pg,a=R&&R.act[i];return !!(a&&a.sv!=null)}
  function pgSenWhy(l){for(var i=0;i<l.length;i++){l.bad=i;if(l[i][0]==='stk'){var sw=pgStkWhy(l[i][1]);if(sw) return sw;continue}if(l[i][0]==='ang'){var aw=pgAngWhy(l[i][1]);if(aw) return aw;continue}if(l[i][0]==='pos'){var pw=pgPosWhy(l[i][1]);if(pw) return pw;continue}if(l[i][0]==='lean'){var nw=lgLeanWhy();if(nw) return nw;continue}
      var c=l[i][1],nm=l[i][0]==='dist'?'distance sensor':'colour sensor',at=nm+' on '+tagOf(c);
      if(!S.connected) return 'Connect the hub first: it uses the '+at+'.';
      if(!isLego((c/PER)|0)) return tagOf(c)+' is not on a LEGO hub, so it has no '+nm+'.';
      if(!isActive(c)) return 'This hub has no port '+tagOf(c)+' for the '+nm+'.';
      var d=lgFresh(c),p=c%PER,ty=d&&Array.isArray(d.dev)?d.dev[p]|0:0;
      if(!d) return 'No answer from the hub about the '+at+'.';
      if(ty!==37&&ty!==(l[i][0]==='dist'?62:61)) return 'No '+at+'. Plug it in, or change the port in the block.';
      if(!Array.isArray(d.sen)||!Array.isArray(d.sen[p])) return 'No reading yet from the '+at+'.';
      if(Array.isArray(d.sa)&&d.sa[p]>2500) return 'The '+at+' stopped answering.'}
    return ''}
  function pgTilt(R){if(!TILT.has||TILT.g===R.g0) return null;var g=micGrav();if(!R.z) R.z=g;return [g[0]-R.z[0],g[1]-R.z[1]]}
  function pgTrue(R,q){if(!q) return false;if(qK(q.k)) return qYes(R,q)===true;if(q.k==='cnt') return R.cnt>=q.v;if(q.k==='stk') return pgStuck(R,q.c);
    if(q.k==='lean'){var w=lgLean(),t=PG_TILT;return !!w&&(q.v===4?Math.max(Math.abs(w.x),Math.abs(w.y))>t:q.v===0?w.x<-t:q.v===1?w.x>t:q.v===2?w.y<-t:w.y>t)}
    if(q.k==='tilt'){var g=pgTilt(R);return !!g&&(q.v===0?g[0]<-PG_TILT:q.v===1?g[0]>PG_TILT:q.v===2?g[1]>PG_TILT:g[1]<-PG_TILT)}
    var v=lgSen(q.c);if(!v) return false;return q.k==='dist'?(q.o?v.d<0||v.d>=q.v*10:v.d>=0&&v.d<q.v*10):v.c===q.v}
  var PG_TILT=15;
  function pgStep(R,T,now){var ops=0,E=1e-9;
    R.T=R.xt=T;R.xo=0;R.cur=null;if(R.tilt) pgTilt(R);R.sen.forEach(function(x){if(x[0]==='stk') pgStuck(R,x[1])});
    // build 350: "when" starts its blocks as its condition becomes true; not again until it was false, nor while they still run
    R.wh.forEach(function(w){var v=pgTrue(R,w.q);
      // build 360: a gamepad button already down as the program starts (it may have started it) counts only when it is pressed again
      if(!w.sn1){w.sn1=1;if(w.q&&w.q.k==='key') w.was=v}if(v&&!w.was&&!w.busy){w.busy=true;R.th.push({at:T,st:[{l:w.s,i:0}],kids:0,up:null,wh:w,pn:w.pn})}w.was=v});
    while(!R.done&&!R.why){var th=null,i;
      for(i=0;i<R.th.length;i++){var x=R.th[i];if(!x.kids&&x.at<=T+E&&(!th||x.at<th.at-E)) th=x}
      if(!th) return;
      // a safety net: far too many steps at one moment go on a little later, so the screen never freezes
      if(++ops+R.xo>4000){R.th.forEach(function(q){if(!q.kids&&q.at<=T+E) q.at=T+0.05*R.sp});return}
      if(pgOp(R,th,now)) return}}
  // build 382, step by step: true = this block waits for Step (see 03bk-step382.js)
  function pgAt(R,th,q){if(th.pn!=null||(q.s&&!/^if/.test(q.t))||(q.t==='until'&&th.uq===q)) return false;
    var b=R.sb;if(b){if(!(b.n>0)){b.nx=q;return true}b.n--;b.nx=null}R.ld=R.lc;R.lc=q;return false}
  function pgOp(R,th,now){var f=th.st[th.st.length-1],q;R.cur=th;R.xt=th.at;
    if(!f){R.th.splice(R.th.indexOf(th),1);
      if(th.wh&&!th.up) th.wh.busy=false;
      if(th.up){th.up.next=Math.max(th.up.next,th.at);if(!--th.up.kids) th.up.at=th.up.next}
      else{R.end=Math.max(R.end,th.at);if(!R.th.length&&!R.wh.length&&!pgOn(R)) R.done=true}
      return}
    if(f.i>=f.l.length){
      if(f.k==='for'){if(th.at-f.t0<1e-9){th.at+=0.05*R.sp;th.leaf=null}f.t0=th.at;f.i=0;f.n++;return}
      // build 351: repeat until asks after every round, at most 20 times a second
      if(f.k==='ru'&&!pgTrue(R,f.q)){if(th.at-f.t0<1e-9){th.at=Math.max(th.at,R.T)+0.05*R.sp;th.leaf=f.step}f.t0=th.at;f.i=0;f.n++;return}
      if(f.k==='rep'&&++f.n<f.of){f.i=0;return}
      if(f.k==='prog') pgEnd(R,f.wh);
      th.st.pop();return}
    // build 382: step by step, the block that is about to begin waits here
    if(pgAt(R,th,f.l[f.i])) return true;
    q=f.l[f.i++];R.hot[pgNo(th,q)]=now||0;
    if(q.t==='run'||q.t==='light'){if(q.m===3) delete R.act[q.c];else R.act[q.c]={p:q.p,e:q.e,m:q.m,d:q.d,k:q.k,t0:th.at,t1:th.at+q.d,th:th};th.at+=q.d;th.leaf=q}
    else if(q.t==='wait'){th.at+=q.d;th.leaf=q}
    else if(q.t==='set') R.act[q.c]={p:q.p,e:0,m:0,d:0,t0:th.at,t1:Infinity};
    else if(q.t==='servo') R.act[q.c]={sv:q.v,p:0,e:0,m:0,d:0,t0:th.at,t1:Infinity};
    else if(q.t==='rnd'){var lo=Math.min(q.d,q.u),hi=Math.max(q.d,q.u);th.rd=Math.min(hi,lo+Math.round(Math.random()*(hi-lo)*10)/10);th.at+=th.rd;th.leaf=q}
    else if(q.t==='fol') R.act[q.c]={fol:q.a,p:q.p,e:0,m:0,d:0,t0:th.at,t1:Infinity};
    // everything ends: every row, every "when", and the program that runs this one
    else if(q.t==='end'){R.th=[];R.wh=[];R.taps=[];R.act={};R.end=th.at;R.done=true}
    else if(q.t==='stop'){Object.keys(R.sk).forEach(function(c){if(q.c<0||+c===q.c) R.sk[c].rel=true});if(q.c>=0) delete R.act[q.c];else Object.keys(R.act).forEach(function(c){if(!tkLight(c)) delete R.act[c]})}
    else if(q.t==='ramp'){R.act[q.c]={p:q.p,z:q.z,e:0,m:0,d:q.d,t0:th.at,t1:th.at+q.d,th:th};th.at+=q.d;th.leaf=q}
    else if(q.t==='drive'){q.j.forEach(function(e){R.act[e[0]]={p:e[5]?e[1+q.m]:Math.round(e[1+q.m]*q.p/100),e:0,m:0,d:q.d,t0:th.at,t1:th.at+q.d,th:th}});th.at+=q.d;th.leaf=q}
    else if(q.t==='until'){if(pgTrue(R,q.q)) th.uq=null;else{if(th.uq!==q){th.uq=q;th.u0=th.at}
      if(q.u&&th.at-th.u0>=q.u-1e-9) th.uq=null;
      else{f.i--;th.leaf=q;
        // a wait for "is stuck" without its own time never leaves a motor pushing for long
        if(!q.u&&q.q&&q.q.k==='stk'&&th.at-th.u0>=PG_STK*R.sp&&!R.why){R.why=tagOf(q.q.c)+' did not get stuck within '+PG_STK+' s. Use \u201cuntil \u2026 or after\u201d to choose the time.';R.whyN=pgNo(th,q)}
        th.at=Math.max(th.at,R.T)+0.05*R.sp;if(q.u) th.at=Math.min(th.at,th.u0+q.u)}}}
    else if(q.t==='tap'){th.at=Infinity;th.leaf=q;R.taps.push(th)}
    else if(q.t==='turn'){if(q.v) pgTurnGo(R,th,q,q.v)}
    else if(q.t==='prog'){var sb=R.sub[q.id];if(sb&&th.st.length<200){var no=pgNo(th,q),wl=pgMain(sb).filter(function(k){return k.h===2}).map(function(k){return {q:k.q,s:k.s,was:false,busy:false,pn:no}});
      R.wh=R.wh.concat(wl);pgMain(sb).forEach(function(k){if(k.h===3){var rc={m:k.m,s:k.s,pn:no,sub:1};rc.wh=rc;wl.push(rc);R.rc.push(rc)}});th.st.push({k:'prog',l:[],i:0,wh:wl});pgFork(R,th,pgTaps(sb).map(function(k){return k.s}),no,1)}}
    else if(q.t==='cset') R.cnt=q.v;
    else if(q.t==='cadd') R.cnt=Math.max(0,Math.min(9999,R.cnt+q.v));
    else if(q.t==='ru') th.st.push({k:'ru',l:q.s,i:0,n:0,q:q.q,step:q,t0:th.at});
    else if(q.t==='if2') th.st.push({l:(q.o?pgTrue(R,q.q)||pgTrue(R,q.r):pgTrue(R,q.q)&&pgTrue(R,q.r))?q.s:[],i:0});
    else if(q.t==='rep') th.st.push({k:'rep',l:q.s,i:0,n:0,of:q.n,t0:th.at});
    else if(q.t==='for') th.st.push({k:'for',l:q.s,i:0,n:0,t0:th.at});
    else if(q.t==='grp') th.st.push({l:q.s,i:0});
    else if(q.t==='if') th.st.push({l:pgTrue(R,q.q)?q.s:q.x||[],i:0});
    else if(q.t==='all'&&q.s.length) pgFork(R,th,q.s.map(function(x){return [x]}),th.pn);
    else qOp(R,th,q)}
  function pgTurnGo(R,th,q,v){var ta=R.act[q.c]={p:0,e:0,m:0,d:0,t0:th.at,t1:Infinity};R.turns.push({th:th,a:ta,c:q.c,v:v,p:v<0?-q.p:q.p,st:0,n:pgNo(th,q)});th.at=Infinity;th.leaf=q}
  function pgFork(R,th,ls,pn,top){if(!ls.length) return;if(R.th.length+ls.length>600){R.why='Too many rows run at the same time.';R.whyN=pn!=null?pn:null;return}th.kids=ls.length;th.next=th.at;th.leaf=null;
    var at=R.th.indexOf(th)+1;ls.forEach(function(l,i){R.th.splice(at+i,0,top?{at:th.at,st:[{l:l,i:0}],kids:0,up:th,wh:th.wh,pn:pn,top:1}:{at:th.at,st:[{l:l,i:0}],kids:0,up:th,wh:th.wh,pn:pn})})}
  // the number of a block for the editor: everything inside another program lights up the block that runs it
  function pgNo(th,q){return th.pn!=null?th.pn:q._n}
  // a program that ran as a step is over: its "when" blocks stop listening, and what they still ran ends
  function pgEnd(R,wl){if(!wl||!wl.length) return;R.wh=R.wh.filter(function(w){return wl.indexOf(w)<0});if(R.rc.length) R.rc=R.rc.filter(function(w){return wl.indexOf(w)<0});var dead=R.th.filter(function(t){return wl.indexOf(t.wh)>=0});if(!dead.length) return;
    dead.forEach(function(t){t.dead=1;t.st.forEach(function(f){if(f.k==='prog') pgEnd(R,f.wh)});var u=t.rc&&t.up;if(u&&dead.indexOf(u)<0&&!--u.kids) u.at=Math.max(u.next,R.xt)});R.th=R.th.filter(function(t){return !t.dead});R.taps=R.taps.filter(function(t){return !t.dead});R.asks=R.asks.filter(function(t){return !t.dead})}
  // the tap a program waits for; the oldest one first
  function pgTapGo(R){var th=R.taps.shift();if(th) th.at=R.T}
  function pgVal(R,c,T){var a=R.act[c];if(a&&a.sv!=null) return pgSvPct(+c,a.sv);if(a&&a.fol!=null){var g=pgTilt(R);return g?Math.round(micShape(g[a.fol])*a.p)||0:0}return !a||T>=a.t1-1e-9?0:pgShape(a,Math.max(0,T-a.t0))}
  // what it is doing now, in words, and which blocks to light up
  function pgNow(R,T,now){var on=[],ids=[],rep=null,wait=false,of=0,rw=0;
    Object.keys(R.act).forEach(function(c){var a=R.act[c];if(T<a.t1&&a.p&&isActive(+c)) on.push(+c)});on.sort(function(a,b){return a-b});
    // the count it waits for; a wait asks again every 0.05 s, so its time may be just behind
    R.th.forEach(function(th){if(!of&&!th.kids&&th.leaf&&th.leaf.t==='until'&&th.leaf.q&&th.leaf.q.k==='cnt'&&th.at>T-0.3*R.sp) of=th.leaf.q.v});
    R.th.forEach(function(th){if(!th.kids&&th.leaf&&th.at>T){ids.push(pgNo(th,th.leaf));if(th.leaf.t==='wait'||th.leaf.t==='until'||th.leaf.t==='rnd'||th.leaf.t==='vwait') wait=true;if(th.leaf.t==='rnd'&&!rw) rw=th.rd/R.sp;for(var y=th.st.length-1;y>=0&&!of;y--) if(th.st[y].k==='ru'&&th.st[y].q&&th.st[y].q.k==='cnt') of=th.st[y].q.v;
      if(!rep) for(var x=th;x&&!rep;x=x.up) for(var i=x.st.length-1;i>=0&&!rep;i--) if(x.st[i].k==='rep') rep=[x.st[i].n+1,x.st[i].of]}});
    Object.keys(R.hot).forEach(function(n){if(now-R.hot[n]<260&&ids.indexOf(+n)<0) ids.push(+n)});
    return {on:on,ids:ids,rep:rep,wait:wait||R.wh.length>0,rw:rw,cnt:R.uc?'count '+R.cnt+(of?' of '+of:''):'',tap:R.taps.length?R.taps[0].leaf.tx||'Tap to go on':'',ask:R.asks.length>0}}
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
  // build 332 (speed): reading the window size makes the browser lay the whole page out first; it is asked many times
  // while the board is drawn (once per widget), so the answer is kept for the rest of that piece of work
  // (kept only until the current piece of work ends, so a turn of the phone is seen at once, as before)
  var DLAND=null;
  function dlandClear(){DLAND=null}
  function dashLand(){if(DLAND===null){DLAND=window.innerWidth>window.innerHeight;if(window.queueMicrotask) queueMicrotask(dlandClear);else Promise.resolve().then(dlandClear)}return DLAND}
  // build 332: a number that goes up each time the window changes size, so a size kept by a widget is read again only then
  window.__mk6RG=1;
  function dlandReset(){DLAND=null;window.__mk6RG++}
  window.addEventListener('resize',dlandReset,true);window.addEventListener('orientationchange',dlandReset,true);
  try{var DLMQ=matchMedia('(orientation: landscape)');if(DLMQ.addEventListener) DLMQ.addEventListener('change',dlandReset);else if(DLMQ.addListener) DLMQ.addListener(dlandReset)}catch(_){}
  if(window.visualViewport) try{visualViewport.addEventListener('resize',dlandReset)}catch(_){}
  function dashSetMode(){var l=dashLand();DG.x=l?48:24;DG.y=l?24:48;DG.k=l?'g':'gp';return l}
  // build 380: the kinds of 03d-controls380.js (new controls, and older ones that can wear a 3D look); here because a saved board is read before that part runs
  var C3K={mg:1,ag:1,hk:1,tc:1,tn:1,sl:1,dd:1},C3S={st:1,pd:1,j:1,d:1,e:1},C3GF=[35,50,65,80,90,100];
  function dmin(it){if(it.k==='i'&&(it.hz||it.v)) return [10,5];if((it.k==='s'||it.k==='m')&&it.v) return [6,12];if(it.k==='y'&&it.sc) return [14,10];return DMIN[it.k]||[3,3]}
  function cleanG(g,k,gx,gy,v){
    if(!Array.isArray(g)||g.length!==4) return null;
    g=g.map(function(q){return Math.round(+q)});
    var mn=dmin({k:k,v:v});
    if(!g.every(function(q){return isFinite(q)})||g[0]<0||g[1]<0||g[2]<mn[0]||g[3]<mn[1]||g[0]+g[2]>gx||g[1]+g[3]>gy) return null;
    return g;
  }
  var DMIN={di:[8,10],vs:[8,5],cam:[16,12],xf:[10,10],xy:[10,10],pv:[12,8],ax:[8,8],sw:[10,10],tl:[12,10],pg:[8,9],lx:[8,5],rs:[8,8],st:[8,8],lv:[6,12],dp:[10,10],s:[12,6],j:[10,12],d:[20,12],m:[12,6],l:[6,6],t:[6,6],b:[6,6],e:[6,6],g:[12,6],z:[8,6],n:[8,8],w:[12,6],a:[10,6],y:[12,8],f:[10,8],i:[6,10],k:[12,8],ps:[8,9],wn:[12,10],dm:[8,10],pd:[12,10],jg:[14,6],mg:[6,9],ag:[5,9],hk:[4,8],tc:[6,8],tn:[8,10],sl:[7,4],dd:[8,4]};
  function ci(v,lo,hi,def){v=Math.round(+v);return (v>=lo&&v<=hi)?v:def}
  // build 316: Mi Stick setting (Up, Down, Left, Right to motor A and B), the official app's Rover values by default
  // build 317: a third value per direction for the servo (-1 left, 1 right, 0 off); the car setting turns it left and right
  var MIMAP0={u:[1,-1,0],d:[-1,1,0],l:[-1,-1,0],r:[1,1,0]},MIMAPCAR={u:[1,-1,0],d:[-1,1,0],l:[0,0,-1],r:[0,0,1]};
  function cleanMimap(m){var o={};['u','d','l','r'].forEach(function(k){var v=m&&Array.isArray(m[k])?m[k]:MIMAP0[k];
    o[k]=[0,1,2].map(function(i){var q=Math.round(+v[i]);return q===1||q===-1||q===0?q:MIMAP0[k][i]})});return o}
  // build 325 (Azim: "Tambah C dan D"): Tilt setting keeps two more values per direction, motor C and motor D (0 = off),
  // used only by a Mi Builder C1; order is A, B, servo, C, D so the older three stay where they were
  function cleanMitilt(m){var o=cleanMimap(m);['u','d','l','r'].forEach(function(k){var v=m&&Array.isArray(m[k])?m[k]:[];
    [3,4].forEach(function(i){var q=Math.round(+v[i]);o[k][i]=q===1||q===-1?q:0})});return o}
  // build 317: the servo of a Mi hub (one, on port C or D): its number as the official app names it ("Steering motor19"
  // = 19, read as hex; -1 = no servo), its turn range (the official Rotation interval) and back to the middle when let go
  var MISV0={n:0x19,lo:-100,hi:100,ac:1};
  function cleanMisv(v){v=v||{};var n=Math.round(+v.n),lo=ci(v.lo,-100,100,-100),hi=ci(v.hi,-100,100,100);if(lo>=hi){lo=-100;hi=100}
    return {n:n>=-1&&n<=255?n:MISV0.n,lo:lo,hi:hi,ac:v.ac===0?0:1}}
  function miSv(s){return cleanMisv(C.misv&&C.misv[s])}
  // build 318: is this channel on a Mi robot hub slot (during board cleanup the hub types may not be in C yet)
  var CLEAN_HUBT=null;function C0Mi(ch){var t=(CLEAN_HUBT||(C&&C.hubT)||[])[(ch/PER)|0];return t===30}
  function cleanJc(j){
    if(!j||typeof j!=='object') return null;
    var o={dz:ci(j.dz,0,40,0),sn:ci(j.sn,0,150,100),lm:ci(j.lm,20,100,100),ax:(j.ax==='x'||j.ax==='y')?j.ax:'f'};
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
        if(ja>=0&&ja<NMAX&&jb>=-1&&jb<NMAX){var jo={k:'j',c:ja,d:jb,m:x.m==='tank'?'tank':'axis',w:w,hold:x.hold===true},jj=cleanJc(x.jc);if(jj) jo.jc=jj;if(x.sw===1||x.sw===true) jo.sw=1;if(+x.ng===1) jo.ng=1;if(+x.mx===1) jo.mx=1;if(typeof x.lbl==='string'&&x.lbl.trim()) jo.lbl=x.lbl.replace(/\s+/g,' ').trim().slice(0,20);
          // build 318: the universal joystick: vehicle (car, tank, custom), a second drive channel, a custom map
          if(!jo.mx){var jv=x.vh==='tank'||x.vh==='own'||x.vh==='car'?x.vh:(jo.m==='tank'?'tank':'car');jo.vh=jv;if(jv==='tank') jo.m='tank';else jo.m='axis';
            var j2=Math.round(+x.c2);jo.c2=j2>=0&&j2<NMAX&&j2!==ja&&j2!==jb?j2:-1;
            if(x.vh===undefined&&jv==='car'&&jo.c2<0&&C0Mi(ja)&&ja%PER===0&&jb===ja+2) jo.c2=ja+1;
            if(jv==='own') jo.mp=cleanMitilt(x.mp);
            // build 326: Custom's fourth output (shown when the model has a C1)
            var j3=Math.round(+x.c3);if(jv==='own'&&j3>=0&&j3<NMAX&&j3!==ja&&j3!==jb&&j3!==jo.c2) jo.c3=j3;
            // build 322: a Tank keeps the steering channel it had as a Car, for when it goes back to Car
            if(jv==='tank'){var js=Math.round(+x.sd);if(js>=0&&js<NMAX) jo.sd=js}}
          out.push(jo)}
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
        // build 307 (Azim, Dec 19): the Switch (SPDT) widget is removed for good; a saved one is dropped
      }else if(x.k==='a'){
        var acn=Math.round(+x.c), as0=Math.round(+x.s);
        if(acn>=0&&acn<NMAX) out.push({k:'a',c:acn,w:w,s:(as0>=1&&as0<=300)?as0:20});
      }else if(x.k==='y'){
        var ycn=Math.round(+x.c), yp=Math.round(+x.p), yd=Math.round(+x.d*10)/10;
        if(ycn>=0&&ycn<NMAX) {out.push({k:'y',c:ycn,w:w,p:(yp>=5&&yp<=100)?yp:50,d:(yd>=1&&yd<=30)?yd:4});if(x.sc===1||x.sc===true) out[out.length-1].sc=1}
      }else if(x.k==='f'||x.k==='i'||x.k==='k'){
        var ocn=Math.round(+x.c);
        if(ocn>=0&&ocn<NMAX){out.push({k:x.k,c:ocn,w:w});if((x.k==='f'||x.k==='i')&&(x.ow===1||x.ow===true)) out[out.length-1].ow=1;if(x.k==='f'&&(x.nd===1||x.nd===true)) out[out.length-1].nd=1;if(x.k==='f'&&+x.km>0&&+x.km<=60) out[out.length-1].km=Math.round(+x.km*10)/10;if(x.k==='f'&&x.nd&&+x.tv>=1&&+x.tv<=5&&Math.round(+x.tv)!==3) out[out.length-1].tv=Math.round(+x.tv);if(x.k==='i'&&(x.hz===1||x.hz===true)) out[out.length-1].hz=1;if(x.k==='i'&&(+x.ls===1||+x.ls===2)) out[out.length-1].ls=+x.ls;if(x.k==='k'&&(+x.ws===30||+x.ws===60)) out[out.length-1].ws=+x.ws;if(x.k==='k'&&Array.isArray(x.cs)){var kcs=[];x.cs.forEach(function(q){q=Math.round(+q);if(q>=0&&q<NMAX&&q!==ocn&&kcs.indexOf(q)<0&&kcs.length<3) kcs.push(q)});if(kcs.length) out[out.length-1].cs=kcs}if(x.k==='k'&&(x.tg===1||x.tg===true)){out[out.length-1].tg=1;var tvv=Math.round(+x.tv);out[out.length-1].tv=isFinite(tvv)?Math.max(-100,Math.min(100,tvv)):80}if((x.k==='f'||x.k==='i')&&(+x.th===1||+x.th===2)) out[out.length-1].th=+x.th;if((x.k==='f'||x.k==='i')&&(x.sh===1||x.sh===true)) out[out.length-1].sh=1}
      }else if(x.k==='cam'){
        var kc=Math.round(+x.c), kd=Math.round(+x.d);
        if(kc>=0&&kc<NMAX&&kd>=-1&&kd<NMAX&&kc!==kd){var ko={k:'cam',c:kc,d:kd,w:2};if(+x.fr===1) ko.fr=1;if(+x.hu===1||+x.hu===2) ko.hu=+x.hu;if(+x.np===1) ko.np=1;if(+x.ct===1) ko.ct=1;if(+x.q===480||+x.q===1080) ko.q=+x.q;if(+x.nr===1) ko.nr=1;if(+x.ts===1) ko.ts=1;if(+x.bg===1) ko.bg=1;
          // build 251: picture from an old phone over WiFi (http or https address only)
          if(x.src==='wifi') ko.src='wifi';if(typeof x.url==='string'){var ku=x.url.trim();if(/^[^\s<>"'`]{1,200}$/.test(ku)) ko.url=ku}
          out.push(ko)}
      }else if(x.k==='xy'||x.k==='xf'){
        var xa=Math.round(+x.c),xb=Math.round(+x.d);
        if(xa>=0&&xa<NMAX&&xb>=0&&xb<NMAX&&xa!==xb){var xo={k:x.k,c:xa,d:xb,w:w};
          if(x.k==='xy'){if(x.hd===1||x.hd===true) xo.hd=1;if(+x.ng===1) xo.ng=1;if(+x.nr===1) xo.nr=1;var xj=cleanJc(x.jc);if(xj) xo.jc=xj;if(x.sw===1||x.sw===true) xo.sw=1;if(x.m==='tank') xo.m='tank'}
          else{var xp=Math.round(+x.p);if(xp>=10&&xp<100) xo.p=xp;if(+x.md===1) xo.md=1;if(+x.rc===1) xo.rc=1;if(+x.rd===1) xo.rd=1}
          out.push(xo)}
      }else if(x.k==='tl'){
        if(typeof x.tl==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x.tl)) out.push({k:'tl',w:w,tl:x.tl});
      }else if(x.k==='pg'){
        out.push({k:'pg',w:w,q:typeof x.q==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x.q)?x.q:''});
      }else if(x.k==='sw'){
        var swc=Math.round(+x.c);
        if(swc>=0&&swc<NMAX){var swo={k:'sw',c:swc,w:w},q;
          q=Math.round(+x.lo);if(x.lo!==undefined&&q>=-180&&q<=0&&q!==-150) swo.lo=q;q=Math.round(+x.hi);if(x.hi!==undefined&&q>=0&&q<=180&&q!==150) swo.hi=q;
          q=Math.round(+x.sz);if(x.sz!==undefined&&q>=0&&q<=60&&q!==20) swo.sz=q;q=+x.dps;if(q>=1&&q<=360&&q!==30) swo.dps=Math.round(q*10)/10;
          if(+x.inf===1) swo.inf=1;if(+x.rv===1) swo.rv=1;q=+x.a;if(q>=-180&&q<=180) swo.a=Math.round(q*10)/10;
          // build 251: saved positions P1-P3 (null = empty) and the power used to drive to them
          if(Array.isArray(x.ps)){var sps=[0,1,2].map(function(j){var v=x.ps[j];if(typeof v!=='number'||!isFinite(v)||v<-180||v>180) return null;return Math.round(v)});if(sps.some(function(v){return v!==null})) swo.ps=sps}
          q=Math.round(+x.gp);if(q>=20&&q<=100&&q!==60) swo.gp=q;
          out.push(swo)}
      }else if(x.k==='wn'){
        // build 251: winch with a rope meter
        var wnc=Math.round(+x.c);
        if(wnc>=0&&wnc<NMAX){var wno={k:'wn',c:wnc,w:2},q2;
          q2=Math.round(+x.mx);if(q2>=10&&q2<=500&&q2!==100) wno.mx=q2;var wmx=wno.mx||100;
          q2=+x.r;wno.r=(q2>=0)?Math.min(wmx,Math.round(q2*10)/10):0;
          q2=Math.round(+x.cs);if(q2>=1&&q2<=40&&q2!==5) wno.cs=q2;q2=Math.round(+x.p);if(q2>=20&&q2<100) wno.p=q2;
          if(+x.rv===1) wno.rv=1;if(x.ls===0) wno.ls=0;
          // build 259: saved rope lengths P1-P3 in cm (null = empty)
          if(Array.isArray(x.ps)){var wps=[0,1,2].map(function(j){var v=x.ps[j];if(typeof v!=='number'||!isFinite(v)||v<0||v>500) return null;return Math.round(v)});if(wps.some(function(v){return v!==null})) wno.ps=wps}
          out.push(wno)}
      }else if(x.k==='dm'){
        out.push(+x.lt===1?{k:'dm',w:1,lt:1}:{k:'dm',w:1});
      }else if(x.k==='pd'){
        var pdc=Math.round(+x.c);
        if(pdc>=0&&pdc<NMAX){var pdo={k:'pd',c:pdc,w:2},q3=Math.round(+x.rp);if(x.rv===0) pdo.rv=0;if(q3>=10&&q3<=100&&q3!==50) pdo.rp=q3;out.push(pdo)}
      }else if(x.k==='jg'){
        var jgc=Math.round(+x.c);
        if(jgc>=0&&jgc<NMAX){var jgo={k:'jg',c:jgc,w:2,n:0},q4=Math.round(+x.n);if(q4>=-9999&&q4<=9999) jgo.n=q4;
          q4=Math.round(+x.p);if(q4>=10&&q4<=100&&q4!==40) jgo.p=q4;q4=Math.round(+x.t);if([100,300,500].indexOf(q4)>=0) jgo.t=q4;out.push(jgo)}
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
        if(rhb>=1&&rhb<HMAX&&rhb*PER+rns<=NMAX) ro.hb=rhb;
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
      }else if(x.k==='di'||x.k==='vs'){
        var x4=clean374(x,w);if(x4&&!(x.k==='di'&&out.some(function(o){return o.k==='di'}))) out.push(x4);
      }else if(x.k==='hl'||x.k==='rk'){
        out.push({k:x.k,w:w});
      }else if(x.k==='z'){
        var za=Math.round(+x.a);
        out.push({k:'z',w:w,a:(za>=0&&za<=240)?za:15});
      }else if(x.k==='ps'){
        out.push({k:'ps',w:w,hd:pickOf(x.hd,[300,500,800,1200],500),md:pickOf(x.md,[0,1],0),o0:pickOf(x.o0,[0,1],1),o1:pickOf(x.o1,[0,1],1),o2:pickOf(x.o2,[0,1],1),o3:pickOf(x.o3,[0,1],1),o4:pickOf(x.o4,[0,1],1),o5:pickOf(x.o5,[0,1],1)});
      }else if(x.k==='e'){
        out.push({k:'e',w:1});
      }
      if(C3K[x.k]){var c380=clean380(x,w);if(c380) out.push(c380)}
      if(out.length>n0){
        var it0=out[out.length-1], g1=cleanG(x.g,it0.k,48,24,it0.k==='i'?it0.hz:it0.v);
        if(x.h===2&&it0.k!=='d') it0.h=2;
        // build 381: how a car's weight is felt (08zy-feel381.js)
        if(x.fl&&(it0.k==='pd'||it0.k==='j'||it0.k==='s')){var fl0=cleanFl(x.fl);if(fl0) it0.fl=fl0}
        // build 380: the look (1 steel, 2 yellow cab, 3 carbon), its colour, and the size on the upright board
        if(C3K[it0.k]||C3S[it0.k]){if([1,2,3].indexOf(x.sk)>=0&&!(C3K[it0.k]&&x.sk===1)&&it0.k!=='dd') it0.sk=x.sk;if([1,2,3,4,5].indexOf(x.cl)>=0&&it0.k!=='dd'&&c3On(it0)) it0.cl=x.cl;if((x.sz===1||x.sz===3)&&c3On(it0)) it0.sz=x.sz}
        if((x.tb===1||x.tb===true)&&['s','st','n'].indexOf(it0.k)>=0) it0.tb=1;
        if(it0.k==='s'){if([0,1,3].indexOf(x.det)>=0) it0.det=x.det;if(x.dts===0||x.dts===2) it0.dts=x.dts}
        if(g1) it0.g=g1;
        if(['e','z','pv','hl','rk','a','l','j','d','w','f','i','k','rs','dp','ps','lx','tl','pg','di','vs','mg','ag','hk','tc','sl','dd'].indexOf(it0.k)<0){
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
      o.hm=x.hm===1||x.hm===2?x.hm:0;o.hs=Math.round(num(x.hs,5,100,50));o.hsym=x.hsym===true;
      // build 280: constant speed (LEGO motors that count turns hold their speed under load)
      if(x.lsp===true) o.lsp=true;
      // build 292 (Azim's picks 2, 4, 10): LEGO hub ramp (ms to speed up / slow down, done in the hub), what the motor does when let go
      // (0 coast as before, 1 brake, 2 hold its place) and counting the angle from the motor's own mark (L / XL motors)
      var rms=function(v){v=Math.round(+v/100)*100;return isFinite(v)?Math.max(0,Math.min(3000,v)):0};o.lra=rms(x.lra);o.lrd=rms(x.lrd);
      o.lend=x.lend===1||x.lend===2?x.lend:0;if(x.labs===true) o.labs=true;
      // build 268: range Low (degrees, up to 3 turns) or High (up to 1000 turns, kept in degrees, 0.1° steps);
      // an older model with an end past 3 turns becomes High, so nothing changes without being asked
      var hcl=function(v,d){v=typeof v==='number'||(typeof v==='string'&&v.trim()!=='')?+v:NaN;return isFinite(v)?Math.max(-360000,Math.min(360000,v)):d},ha0=hcl(x.ha,-90),hb0=hcl(x.hb,90);
      o.hr=x.hr===1||(x.hr==null&&(Math.abs(ha0)>1080||Math.abs(hb0)>1080))?1:0;
      var hl=o.hr?360000:1080;o.ha=Math.max(-hl,Math.min(hl,o.hr?Math.round(ha0*10)/10:Math.round(ha0)));o.hb=Math.max(-hl,Math.min(hl,o.hr?Math.round(hb0*10)/10:Math.round(hb0)));
      // build 271: the servo centre (degrees), kept apart from the ends so Travel − and Travel + can differ; none = the middle
      var hc0=+x.hcen,hlo=Math.min(o.ha,o.hb),hhi=Math.max(o.ha,o.hb);if(x.hcen!=null&&isFinite(hc0)&&hc0>=hlo&&hc0<=hhi) o.hcen=o.hr?Math.round(hc0*10)/10:Math.round(hc0);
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
    d.hubNames=HNAMES.map(function(q){var v=Array.isArray(c.hubNames)?c.hubNames[q]:'';return typeof v==='string'?v.replace(/[\u0000-\u001f<>]/g,'').slice(0,12):''});
    d.spring=true;
    var s1=c.s1||{mode:c.mode,a:c.a,b:c.b}, s2=c.s2||{};
    var gh=c.stickHold===true;
    d.s1={mode:s1.mode==='tank'?'tank':'axis',a:idxOf(s1.a,0,false),b:idxOf(s1.b,1,false),hold:typeof s1.hold==='boolean'?s1.hold:gh};
    d.s2={mode:s2.mode==='tank'?'tank':'axis',a:idxOf(s2.a,2,true),b:idxOf(s2.b,3,true),hold:typeof s2.hold==='boolean'?s2.hold:gh};
    d.hubT=HSLOTS.map(function(k){var t=Array.isArray(c.hubT)?+c.hubT[k]:6;return HUB_TYPES.indexOf(t)>0?t:6});
    // build 268: stall protection per hub slot: 'off' (recommended), 'on', or 'keep' (nothing sent; the hub remembers its own).
    // A model from before has one switch that was on unless turned off: it keeps that for every hub.
    d.hst=HSLOTS.map(function(k){var v=Array.isArray(c.hst)?c.hst[k]:(c.stall===false?'off':'on');return v==='on'||v==='keep'?v:'off'});
    // build 260: hub ID for MK 6.0 / 4.0 hubs: 7B A7 (default) or AE 18 (newer hubs that never bind with 7B A7)
    d.hubId=c.hubId==='ae18'?'ae18':'7ba7';
    // build 280: LEGO hub options: stuck-motor guard, tip-over stop (degrees, 0 off), green button job, wheel size (mm, 0 off), drive motor
    var lg0=(c.lg&&typeof c.lg==='object')?c.lg:{};
    d.lg={guard:lg0.guard!==false,gt:pickOf(lg0.gt,[600,1000,1500],1000),tip:pickOf(lg0.tip,[0,15,20,25,30,35,40,45],0),
      zero:Array.isArray(lg0.zero)&&isFinite(lg0.zero[0])&&isFinite(lg0.zero[1])?[Math.max(-45,Math.min(45,Math.round(+lg0.zero[0]))),Math.max(-45,Math.min(45,Math.round(+lg0.zero[1])))]:null,btn:['','estop','stop','mode','seq1','seq2','rec'].indexOf(lg0.btn)>=0?lg0.btn:'estop',
      wheel:pickOf(lg0.wheel,[0,30,43,49,56,62,68,81,94,107],0),drv:idxOf(lg0.drv===undefined?-1:lg0.drv,-1,true),
      // build 288: colour & distance sensor jobs: stop closer than sd mm (0 off), stop on colour sc (-1 off), what to do (sa)
      sd:pickOf(lg0.sd,[0,30,50,80,100,150,200],0),sc:pickOf(lg0.sc,[-1,0,1,2,3,4,5,6,7,8,9,10],-1),sa:['estop','stop','mode','seq1','seq2','rec'].indexOf(lg0.sa)>=0?lg0.sa:'estop',
      // build 292: hub warnings (al: show a message or E-Stop), drive straight with the Technic Hub gyro (ds on, dl / dr the track channels,
      // dk correction 1-3) and track markers (mk: colour under the sensor, then an action)
      al:lg0.al==='estop'?'estop':'msg',ds:lg0.ds===1?1:0,dl:idxOf(lg0.dl===undefined?-1:lg0.dl,-1,true),dr:idxOf(lg0.dr===undefined?-1:lg0.dr,-1,true),dk:pickOf(lg0.dk,[1,2,3],2),
      mk:(Array.isArray(lg0.mk)?lg0.mk:[]).filter(function(m){return m&&typeof m==='object'}).slice(0,6).map(function(m){return {c:pickOf(m.c,[0,1,2,3,4,5,6,7,8,9,10],3),a:['wait','slow','rev','stop','estop'].indexOf(m.a)>=0?m.a:'wait'}})};
    d.hubA=HSLOTS.map(function(k){var q=Array.isArray(c.hubA)&&c.hubA[k]||{};var a=typeof q.a==='string'&&/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/i.test(q.a)?q.a.toUpperCase():'';return {a:a,n:a&&typeof q.n==='string'?q.n.replace(/[\u0000-\u001f<>]/g,'').slice(0,12):''}});
    // build 325 (Azim's photo: a C1 saved as a Mi Robot Builder hub before 324 knew the C1): the hub's saved Bluetooth name
    // decides between the two Mi kinds (Mi_Builder_C1B = C1, Mibot = 01/03), as the official app tells them apart
    HSLOTS.forEach(function(k){var n=d.hubA[k].n||'';if(d.hubT[k]===30&&/^mi_builder_c/i.test(n)) d.hubT[k]=31;else if(d.hubT[k]===31&&/^mibot/i.test(n)) d.hubT[k]=30});
    // build 309: Mi Robot Builder drive reading per hub slot: 0 throttle + turn (default), 1 left + right wheel
    d.mird=HSLOTS.map(function(k){return Array.isArray(c.mird)&&+c.mird[k]===1?1:0});
    // build 311: Mi write mode per hub slot: 0 with response, 1 without
    // build 312: Mi motors armed (mode 1) when connected: 1 on, 0 off
    // build 313: back to build 309's way by default (without response, not armed), the build whose joystick moved Azim's
    // motors; settings saved by 311 and 312 go back to it once (mi313)
    // build 319: Arm motors and Write mode left the Mi box (test tools from 311-312): always build 309's way now
    d.miwm=HSLOTS.map(function(){return 1});
    d.miarm=HSLOTS.map(function(){return 0});
    d.mi313=1;
    // build 313: Mi port test way: 0 A, B by drive message and C, D by program; 1 program for every port; 2 turn by angle
    // build 314: Mi robot type: 1 Rover, no balancing (default: Azim's Rover JMJQR03IQI), 0 a robot that balances
    d.mirv=HSLOTS.map(function(k){return Array.isArray(c.mirv)&&+c.mirv[k]===0?0:1});
    // build 316: Mi Stick setting: what each stick direction (up, down, left, right) does to motor A and B
    // (1 forward, -1 reverse, 0 off); the default is the official app's Rover setting
    d.mimap=cleanMimap(c.mimap);
    // build 324: Tilt drive's own setting (Tilt setting page); it starts as the Stick setting was, so nothing changes
    d.mitilt=cleanMitilt(c.mitilt||c.mimap);
    // build 326: the Mi hub Tilt drive drives (slot), -1 = the C1 if there is one, else the first Mi hub
    d.mith=(+c.mith===0||+c.mith===1||+c.mith===2)&&+c.mith<HMAX?+c.mith:-1;
    d.misv=HSLOTS.map(function(k){return cleanMisv(Array.isArray(c.misv)?c.misv[k]:null)});
    d.mipw=HSLOTS.map(function(){return 0}); // build 319: Port test left the Mi box
    d.hubs=cleanHubs(Array.isArray(c.hubs)?c.hubs:[num(c.mod,0,2,0),-1,-1],d.hubT);
    d.pfp={};if(c.pfp&&typeof c.pfp==='object') Object.keys(c.pfp).forEach(function(q){var v=c.pfp[q],n=+q;if(pfOk(n)&&Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])) d.pfp[n]=[Math.max(0,Math.min(1360,+v[0])),Math.max(0,Math.min(1560,+v[1]))]});
    d.pcl=[];for(var cq=0;cq<NMAX;cq++) d.pcl.push(Array.isArray(c.pcl)&&+c.pcl[cq]===50?50:20);
    d.pf=[];for(var pq=0;pq<NMAX;pq++){var pv=Array.isArray(c.pf)?c.pf[pq]:'';d.pf.push(PF_OK.indexOf(pv)>=0?pv:'')}
     // a second connector stacked on the first (same channel): only where a first part is plugged in
     d.pf2=[];for(var pq2=0;pq2<NMAX;pq2++){var pv2=Array.isArray(c.pf2)?c.pf2[pq2]:'';d.pf2.push(d.pf[pq2]&&PF_OK.indexOf(pv2)>=0?pv2:'')}
    // a port drawn with a motor is a motor channel: a light channel there could never run in reverse
    if(Array.isArray(d.ch)) for(var pk=0;pk<NMAX;pk++) if(d.ch[pk]&&d.ch[pk].kind==='light'&&PF_OK.indexOf(d.pf[pk])>=0&&d.pf[pk]!=='lt') d.ch[pk].kind='slider';
    d.layout='board';
    // build 376: the look of the board ('' = cards), the picture on its screen and the address of its WiFi camera
    if(c.cab==='y'||c.cab==='p') d.cab='p';else if(c.cab==='c') d.cab='c'; // build 389: a model that wore the yellow cab wears Pro yellow
    if(c.cabp==='off'||c.cabp==='phone'||c.cabp==='wifi') d.cabp=c.cabp;if(typeof c.cabu==='string'&&c.cabu.trim()) d.cabu=c.cabu.trim().slice(0,200);
    // old 'Speed' setting (x0.4 / x0.7) multiplied the power limit; fold it in once and drop it
    if(c.speed==='slow'||c.speed==='normal') d.limit=Math.max(10,Math.round(d.limit*(c.speed==='slow'?0.4:0.7)));
    CLEAN_HUBT=d.hubT||null;d.board=cleanBoard(c.board);CLEAN_HUBT=null;
    if(c.dgv!==2) d.board.forEach(function(it){if(it.g) it.g=it.g.map(function(q){return q*2})});
    var tl=(c.tilt&&typeof c.tilt==='object')?c.tilt:{};
    d.tilt={on:tl.on===true,sens:pickOf(tl.sens,[30,45,60],45),inv:tl.inv===true,all:tl.all===true,dz:Math.round(num(tl.dz,0,15,4)),ex:Math.round(num(tl.ex,0,80,0)),// build 368: a centre kept by an older build counts only if the phone was upright then; one kept on its side (367) was a quarter turn off
      c0:(typeof tl.c0==='number'&&isFinite(tl.c0)&&Math.abs(tl.c0)<=(tl.cv===368?180:45))?Math.round(tl.c0*10)/10:null};
    if(tl.cv===368) d.tilt.cv=368;
    // Colour choices are now orange(0), red(1), yellow(2). Older saves used six: pink maps to red, yellow to yellow, the rest to orange.
    d.accent=c.accentV===3?Math.round(num(c.accent,0,5,0)):0;
    // model icon / photo (photo: small JPEG data URL)
    d.icon=['car','dig','crane','truck','tractor','boat'].indexOf(c.icon)>=0?c.icon:'';
    d.fav=c.fav===true;
    if(Array.isArray(c.p2)) d.p2=c.p2.filter(function(k){return typeof k==='string'&&/^[a-z]{1,3}:[\d.]{1,40}$/.test(k)}).slice(0,24); // build 384: what a second phone drives
    var st0=(c.st&&typeof c.st==='object')?c.st:{};d.st={ms:Math.max(0,Math.min(36e8*1e3,+st0.ms||0)),last:Math.max(0,+st0.last||0)};
    // build 257: channels where a winch and a swing share on purpose (Keep on the board's note)
    if(c.pfno) d.pfno=1; // wiring: "No" to filling in the parts stays a no for this model
    d.shOk=Array.isArray(c.shOk)?c.shOk.filter(function(v){return typeof v==='number'&&v>=0&&v<48&&Math.floor(v)===v}).slice(0,48):[];
    d.photo=(typeof c.photo==='string'&&c.photo.length<640000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(c.photo))?c.photo:'';
    // steering eases at speed: steering channel output shrinks as the throttle channel output grows
    var ss0=(c.ss&&typeof c.ss==='object')?c.ss:{};
    d.ss={on:ss0.on===true,st:Math.round(num(ss0.st,0,17,1)),th:Math.round(num(ss0.th,0,17,0)),min:pickOf(ss0.min,[40,55,70],55)};
    d.accentV=3;
    // build 260: pad = gamepad 1, pad2 = gamepad 2 (same settings; off until switched on)
    function padClean(pd0,defOn){var d={};var pd=(pd0&&typeof pd0==='object')?pd0:{};
    var rs0=(pd.rs&&typeof pd.rs==='object')?pd.rs:{},ls0=(pd.ls&&typeof pd.ls==='object')?pd.ls:{};
    d.pad={on:defOn?pd.on!==false:pd.on===true,dead:Math.round(num(pd.dead,5,40,12)),ru:Math.round(num(pd.ru,0,30,10)),rd:Math.round(num(pd.rd,0,30,0)),trig:Math.round(num(pd.trig,-1,NMAX-1,-1)),map:{},mt:{},
      // right stick straight to channels (up/down = a, left/right = b, mx = mixed / tank), -1 = not used
      rs:{a:Math.round(num(rs0.a,-1,NMAX-1,-1)),b:Math.round(num(rs0.b,-1,NMAX-1,-1)),mx:rs0.mx===true},
      ls:{a:Math.round(num(ls0.a,-1,NMAX-1,-1)),b:Math.round(num(ls0.b,-1,NMAX-1,-1)),mx:ls0.mx===true}};
    var mts=(pd.mt&&typeof pd.mt==='object')?pd.mt:{};PAD_BTNS.forEach(function(b){if(['t','p','a','s10','s25','s50'].indexOf(mts[b])>=0) d.pad.mt[b]=mts[b]});
    // L1 + button shortcuts: button -> action (s:<seq id>, mn / mp = next / previous model, md = next drive mode, z = stop all, R = record)
    d.pad.cmb={};var cms=(pd.cmb&&typeof pd.cmb==='object')?pd.cmb:{};
    [0,1,2,3,5,12,13,14,15].forEach(function(b){var v=cms[b];if(typeof v==='string'&&(/^s:[A-Za-z0-9_-]{1,40}$/.test(v)||['mn','mp','md','z','R'].indexOf(v)>=0)) d.pad.cmb[b]=v});
    var msrc=(pd.map&&typeof pd.map==='object')?pd.map:{};
    PAD_BTNS.forEach(function(b){
      var v=msrc[b];
      if(typeof v!=='string'||!/^([frlt]\d{1,2}|z|R|P|cz|md|r[png](?::\d)?|w:\d|q:\d:[0-2]|s:[A-Za-z0-9_-]{1,40})$/.test(v)) return;
      if(/^[frlt]\d/.test(v)&&+v.slice(1)>=NMAX) return;
      d.pad.map[b]=v;
    });
    return d.pad}
    d.cmr=cleanCmr(c.cmr);
    d.pad=padClean(c.pad,true);d.pad2=padClean(c.pad2,false);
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
  // Gamepad › Calibrate sticks: per pad (by its id) the rest centre and the measured low / high of each raw axis
  function padKeys(o){return (o&&typeof o==='object'&&!Array.isArray(o))?Object.keys(o).filter(function(k){return k&&k.length<=160}).slice(-8):[]}
  function cleanPadCal(o){var r={};padKeys(o).forEach(function(k){var v=o[k];if(!v||!Array.isArray(v.c)||!v.c.length) return;var n=Math.min(16,v.c.length);
    var f=function(a,d){var out=[];for(var i=0;i<n;i++){var x=Array.isArray(a)?+a[i]:NaN;out.push(isFinite(x)?Math.max(-1,Math.min(1,Math.round(x*1000)/1000)):d)}return out};
    r[k]={c:f(v.c,0),lo:f(v.lo,-1),hi:f(v.hi,1)}});return r}
  // Gamepad › Other pad › Teach: per pad (by its id) where each standard control is found.
  // b: standard button -> [0, raw button] or [1, raw axis, rest value, pressed value]; a: standard axis (0-3) -> [raw axis, sign]
  function cleanPadMap(o){var r={},ix=function(v){v=+v;return v>=0&&v<64&&Math.floor(v)===v},nv=function(v){v=+v;return isFinite(v)?Math.max(-2,Math.min(2,Math.round(v*1000)/1000)):null};
    padKeys(o).forEach(function(k){var v=o[k];if(!v||typeof v!=='object') return;var b={},a={},n=0;
      if(v.b&&typeof v.b==='object') Object.keys(v.b).forEach(function(s){var e=v.b[s];if(!ix(s)||+s>16||!Array.isArray(e)||!ix(e[1])) return;
        if(e[0]===0){b[+s]=[0,+e[1]];n++}else if(e[0]===1&&nv(e[2])!==null&&nv(e[3])!==null){b[+s]=[1,+e[1],nv(e[2]),nv(e[3])];n++}});
      if(v.a&&typeof v.a==='object') Object.keys(v.a).forEach(function(s){var e=v.a[s];if(!ix(s)||+s>3||!Array.isArray(e)||!ix(e[0])||(e[1]!==1&&e[1]!==-1)) return;a[+s]=[+e[0],e[1]];n++});
      if(n) r[k]={b:b,a:a}});return r}
  function cleanPrefs(p){p=(p&&typeof p==='object')?p:{};return prefs294(p,{my3:cleanMy3(p.my3),practice:p.practice===true,sound:p.sound!==false,haptic:p.haptic!==false,hapS:pickOf(p.hapS,[1,2,3],2),lang:'en',voice:p.voice===true,padSeen:p.padSeen===true,seen:p.seen===true,lim:cleanLim(p.lim),autoBackup:p.autoBackup!==false,bkFreq:['d','w','m'].indexOf(p.bkFreq)>=0?p.bkFreq:'w',kid:cleanKid(p.kid),full:p.full!==false,relink:p.relink!==false,lastBackup:Math.max(0,+p.lastBackup||0),tpls:cleanTpls(p.tpls),ui:p.ui==='light'?'light':p.ui==='auto'?'auto':'dark',fs:pickOf(p.fs,[100,115,130],100),hc:p.hc===true,cb:p.cb===true,wn:(typeof p.wn==='number'&&p.wn>=0)?Math.floor(p.wn):0,upAt:(typeof p.upAt==='number'&&p.upAt>0)?p.upAt:0,msort:['f','r','a'].indexOf(p.msort)>=0?p.msort:'f',mview:p.mview==='g'?'g':'c',linkOn:p.linkOn===true,playLim:pickOf(p.playLim,[0,10,20,30,45,60],0),lframe:p.lframe!==false,wrlock:p.wrlock!==false,bdlock:p.bdlock===true,wrall:p.wrall===true,saver:p.saver===true,anim:['on','off','auto'].indexOf(p.anim)>=0?p.anim:'on',dtOrd:ordOf(p.dtOrd),htOrd:ordOf(p.htOrd),dgOrd:ordOf(p.dgOrd),pcs:cleanPcs(p.pcs),padCal:cleanPadCal(p.padCal),padMap:cleanPadMap(p.padMap),alock:cleanAlk(p.alock),
    // build 293: Settings › Vibration & sound, Hubs & connection, Controls, Display
    hapFor:['all','tap','warn'].indexOf(p.hapFor)>=0?p.hapFor:'all',endClk:p.endClk!==false,sig:p.sig!==false,lowBat:pickOf(p.lowBat,[0,5,10,20,30],20)})}
  /* build 294 (Azim's Settings list): Display, Sound, Vibration, Connection, Battery.
     ac: Auto connect hub = connect again when the app opens (if the hub was linked when it closed) and when the link drops; the same as relink.
     A hub the player turned off stays off. Build 293's autoConn (connect even when the link was off) is retired.
     vol: App volume 0-100 (0 = the old Click sound off). keep: Keep screen on, On or Off (Driving and Always became On).
     fs: Small 90, Medium 100, Large 120 (115 and 130 become Large). font: app or sys. saverMin: Hub battery saver 0 (Off), 5, 10, 15 minutes.
     wd: Wifi direct for the old phone camera; wdPass its password; wdCam the camera address found on it. */
  // build 382: saved pieces of a program, for every model
  var PC_MAX=40;
  function cleanPcs(l){var o=[];(Array.isArray(l)?l:[]).slice(0,40).forEach(function(x){var n=x&&qName(x.n),p=n&&cleanPg(x.pg);if(p&&p.s.length&&!p.s[0].h&&p.s[0].s&&p.s[0].s.length) o.push({id:typeof x.id==='string'&&/^[\w-]{1,40}$/.test(x.id)?x.id:uid(),n:n,pg:p})});return o}
  function prefs294(p,o){
    var ac=typeof p.ac==='boolean'?p.ac:p.relink!==false;o.ac=ac;o.relink=ac;o.autoConn=false;
    var v=Math.round(+p.vol);o.vol=(typeof p.vol==='number'&&isFinite(v))?Math.max(0,Math.min(100,v)):(p.sound===false?0:100);o.sound=o.vol>0;
    o.keep=p.keep==='off'?'off':'on';
    o.sig=true;o.endClk=true; // build 294: no switch for these now; the Vibration mode decides whether they buzz
    var f=+p.fs;o.fs=f===90?90:f>=115?120:100;
    o.font=p.font==='sys'?'sys':'app';
    o.saverMin=[0,5,10,15].indexOf(+p.saverMin)>=0?+p.saverMin:(p.saver===true?10:0);o.saver=o.saverMin>0;
    o.wd=p.wd===true;o.wdPass=(typeof p.wdPass==='string'&&/^[A-Za-z0-9]{8,20}$/.test(p.wdPass))?p.wdPass:'';
    o.wdCam=(typeof p.wdCam==='string'&&/^192\.168\.49\.\d{1,3}:\d{2,5}$/.test(p.wdCam))?p.wdCam:'';
    return o}
  function cleanAlk(a){a=(a&&typeof a==='object')?a:{};var h=function(x){return (typeof x==='string'&&/^[0-9a-f]{64}$/.test(x))?x:''};
    var o={m:['pin','pat'].indexOf(a.m)>=0?a.m:'off',pin:h(a.pin),pat:h(a.pat),salt:(typeof a.salt==='string'&&/^[0-9a-f]{4,40}$/.test(a.salt))?a.salt:'',bio:a.bio===true,after:pickOf(a.after,[-1,1,5,15],1)};
    if(!o.salt||!o.pin||(o.m==='pat'&&!o.pat)){o.m='off';o.bio=false}return o}
  /* Build 257 (overall review, picks 1, 2 and 4): model photos (up to 600 KB of text each) are kept under their own key
     (mk6ph:...), so the main store stays small: about 15 KB instead of about 1 MB with three photos, and every save
     writes only that. A photo is written once, when it is new. */
  var PH_PRE='mk6ph:',PHK=new Map(),PHW={};
  function phKey(du){var k=PHK.get(du);if(k) return k;var h=2166136261,n=du.length,st=Math.max(1,Math.floor(n/2048)),i;
    for(i=0;i<n;i+=st){h^=du.charCodeAt(i);h=Math.imul(h,16777619)}for(i=Math.max(0,n-96);i<n;i++){h^=du.charCodeAt(i);h=Math.imul(h,16777619)}
    k=PH_PRE+n.toString(36)+'_'+(h>>>0).toString(36);PHK.set(du,k);return k}
  var store={active:null,profiles:[],prefs:cleanPrefs()};
  try{
    var raw=localStorage.getItem('mk6v2');
    if(raw){
      var sp=JSON.parse(raw);
      if(sp&&Array.isArray(sp.profiles)){
        sp.profiles.forEach(function(p){
          // build 257: a model photo is kept under its own key; put the picture back before the model is checked
          if(p&&p.cfg&&typeof p.cfg.photo==='string'&&p.cfg.photo.indexOf(PH_PRE)===0){var pv=null;try{pv=localStorage.getItem(p.cfg.photo)}catch(_){}if(pv){PHW[p.cfg.photo]=1;PHK.set(pv,p.cfg.photo)}p.cfg.photo=pv||''}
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
  // build 384: GST.on = this phone drives a part of another phone's model; its own Bluetooth rests meanwhile
  var GST={on:false,it:[]};
  function RH(){return !!NB&&!store.prefs.practice&&!GST.on}
  var C=activeProfile().cfg;
  var recSel=null, recNote='';
  var scTimer=0;
  // a failed save (the app's storage is full) used to be silent, so changes vanished at the next start: say so
  var SAVEERR=0;
  /* Build 257: save() no longer writes at once. It marks the store as changed and writes once after 300 ms without
     another change, so a drag, a dial tap while driving or a burst of settings costs one write, off the touch.
     The write happens at once when the app is paused or hidden (MainActivity calls mk6Flush), when the page closes,
     and before anything reads the saved store. */
  var svT=0,svPend=false;
  function saveNow(){
    clearTimeout(svT);svT=0;svPend=false;
    try{
      var used={},txt=JSON.stringify(store,function(k,v){
        if(window.mk6PadSer) v=window.mk6PadSer(this,k,v);
        // build 260: a recording row keeps every channel in memory; saved rows drop the zeros after the last used channel
        // (never shorter than the 18 channels of older builds), so models with 1-3 hubs take no more room than before
        if(k==='pts'&&Array.isArray(v)&&v.length&&Array.isArray(v[0])&&v[0].length>19) return v.map(function(r){var n=r.length;while(n>19&&!r[n-1]) n--;return n===r.length?r:r.slice(0,n)});
        if(k==='photo'&&typeof v==='string'&&v.indexOf('data:')===0){var pk=phKey(v);if(!used[pk]){used[pk]=1;if(!PHW[pk]){localStorage.setItem(pk,v);PHW[pk]=1}}return pk}
        return v});
      localStorage.setItem('mk6v2',txt);
      // a photo no model uses any more is removed with the store write that dropped it
      Object.keys(PHW).forEach(function(pk){if(!used[pk]){delete PHW[pk];try{localStorage.removeItem(pk)}catch(_){}}});
      return true;
    }catch(e){mk6Err('Save',e);if(Date.now()-SAVEERR>20000){SAVEERR=Date.now();try{toast('App storage is full: changes are not being saved. Remove a model photo or a wallpaper, or delete old models.',9000)}catch(_){}}return false}
  }
  function save(){
    svPend=true;clearTimeout(svT);svT=setTimeout(saveNow,300);
    if(NB&&NB.shortcuts){clearTimeout(scTimer);scTimer=setTimeout(pushShortcuts,1500)}
    clearTimeout(hcTimer);hcTimer=setTimeout(sendHallCfg,250);
  }
  function saveFlush(){if(svPend) saveNow()}
  window.mk6Flush=saveFlush;
  window.mk6Pref=function(k){return store.prefs[k]};
  document.addEventListener('visibilitychange',function(){if(document.hidden) saveFlush()});
  window.addEventListener('pagehide',saveFlush);
  // anything that reads the saved store (a backup, a test, older code) sees the newest changes
  mk6Clean.src=function(){return store};
  (function(){try{var gi=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k==='mk6v2'&&svPend&&this===window.localStorage) saveNow();return gi.apply(this,arguments)}}catch(_){}})();
  // photos left behind by older builds or a crash are tidied once at start
  setTimeout(function(){try{var used={};store.profiles.forEach(function(p){if(p.cfg&&p.cfg.photo) used[phKey(p.cfg.photo)]=1});
    for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf(PH_PRE)===0&&!used[k]) localStorage.removeItem(k)}}catch(_){}},4000);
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
  // a hub the app keeps a Bluetooth connection to: Mould King H4.0 / H6.0, or (build 273) a LEGO Powered Up / Control+ hub
  function isHall(s){return !!C.hubT&&(C.hubT[s]===14||C.hubT[s]===16||C.hubT[s]===22||C.hubT[s]===24||C.hubT[s]===25||C.hubT[s]===30||C.hubT[s]===31)}
  // build 309: 30 = Xiaomi Mi Robot Builder controller (MITU Builder, Bluetooth name Mibot): A left wheel, B right wheel
  // build 324: 31 = Mi Builder C1 (Bluetooth name Mi_Builder_C1B): the same link and messages, outputs A-D, servo on channel E
  function isMi(s){return !!C.hubT&&(C.hubT[s]===30||C.hubT[s]===31)}
  function isC1(s){return !!C.hubT&&C.hubT[s]===31}
  // build 326: the model has a Mi Builder C1 in use (Custom joystick gets a fourth output)
  function anyC1(){return activeSlots().some(function(s){return isC1(s)})}
  // build 324: the channel that drives a Mi hub's servo: C on the 01 / 03 hubs, E on the C1
  function miSvCh(s){return s*PER+(isC1(s)?4:2)}
  // build 273: only the Mould King H4.0 / H6.0 hubs (stall protection, their own end stops)
  function isHH(s){return !!C.hubT&&(C.hubT[s]===14||C.hubT[s]===16)}
  // build 273: LEGO hubs: 24 = 4 ports (Technic Hub 88012), 22 = 2 ports (City Hub 88009, Technic Small Hub),
  // build 287: 25 = LEGO BOOST Move Hub 88006 (motors A and B are built in, C and D are sockets)
  function isLego(s){return !!C.hubT&&(C.hubT[s]===22||C.hubT[s]===24||C.hubT[s]===25)}
  function isMove(s){return !!C.hubT&&C.hubT[s]===25}
  // build 287: a port whose motor is built into the hub (Move Hub A and B): it can't be changed or unplugged
  function isBuiltIn(i){return isMove((i/PER)|0)&&i%PER<2}
  // ports a hub has (channels after these do not exist)
  function hubPorts(s){var t=C.hubT?C.hubT[s]:6;return t===30?3:t===31?5:t===22?2:t===4||t===14||t===40||t===24||t===25?4:t===5?5:6}
  // older Mould King 4.0 boxes (type 40): each port is only on or off (full power) in either direction
  function isOnOff(s){return !!C.hubT&&C.hubT[s]===40}
  // Mould King MK 5.0 tank module (type 5): A drive, B turret, C fire, D turn on the spot, E turret lock; no F
  function isMk5(s){return !!C.hubT&&C.hubT[s]===5}
  function typeTag(s,mk){return isC1(s)?' \u00b7 Mi Builder C1':isMi(s)?' \u00b7 Mi Robot Builder':isLego(s)?(C.hubT[s]===25?' · LEGO Move Hub':C.hubT[s]===24?' · LEGO Control+':' · LEGO PoweredUp'):isMk5(s)?(mk?' · MK 5.0 tank':' · 5.0 tank'):isOnOff(s)?(mk?' · MK 4.0 on/off':' · 4.0 on/off'):isMk4(s)?(mk?' · MK 4.0':' · 4.0'):''}
  // build 273: hub type of a device from a Bluetooth scan: 16 H6.0 / 14 H4.0 (name YX-..), 24 LEGO Technic Hub, 25 Move Hub (build 287),
  // 22 LEGO City or Technic Small Hub (LEGO's manufacturer id 0397, then the hub kind in its second byte), else 0
  function scanHubType(r){var n=String(r&&r.n||'');if(/^YX-0[26]/i.test(n)) return 16;
    // build 309: the Mi Robot Builder calls itself Mibot (the Nordic UART service alone is too common to go by)
    // build 324: the orange Mi Builder C1 calls itself Mi_Builder_C1B (the official app looks for that name)
    if(/^mi_builder_c1/i.test(n)) return 31;
    if(/^mibot/i.test(n)||(/^(mi ?robot|mitu)/i.test(n)&&/6e400001-b5a3-f393-e0a9-e50e24dcca9e/i.test(String(r&&r.u||'')))) return 30;if(/^YX-\d/i.test(n)) return 14;
    var m=/0397:\s*[0-9A-F]{2}\s+([0-9A-F]{2})/i.exec(String(r&&r.m||''));
    if(m){var k=parseInt(m[1],16);return k===0x40?25:k===0x80?24:k===0x41||k===0x83?22:0}
    return /00001623-1212-efde-1623-785feabcd123/i.test(String(r&&r.u||''))?24:0}
  function hubTypeName(t){return t===31?'Mi Builder C1':t===30?'Mi Robot Builder':t===25?'LEGO Move Hub':t===24?'LEGO Control+ hub':t===22?'LEGO PoweredUp hub':t===16?'H6.0 hub':t===14?'H4.0 hub':'hub'}
  function hubAddr(s){return C.hubA&&C.hubA[s]?C.hubA[s].a:''}
  // a Mould King 4.0 hub has ports A-D only, so its E and F channels do not exist
  function isActive(i){var s=(i/PER)|0;return slotOn(s)&&i%PER<hubPorts(s)}
  function hubMods(){return linkSlots().map(function(s){return isMi(s)?(isC1(s)?'X4=':'X2=')+hubAddr(s):isLego(s)?'L'+(C.hubT[s]===22?2:4)+'='+hubAddr(s):isHall(s)?'H'+(C.hubT[s]-10)+'='+hubAddr(s):isMk5(s)?30:isOnOff(s)?20+C.hubs[s]:isMk4(s)?10+C.hubs[s]:C.hubs[s]}).join(',')}
  // an H4.0 / H6.0 hub needs its Bluetooth address first (Settings, Hubs, Find hub)
  // options for the H-hubs: stall protection, servo ports (position from the channel value) and end stops
  function hallCfg(){
    var lg=C.lg||{},o={stalls:[],servo:[],ends:[],speed:[],ramp:[],end:[],abs:[],mi:[],es:!!S.estop,guard:lg.guard!==false,gms:lg.gt||1000,tip:lg.tip||0,zx:lg.zero?lg.zero[0]:0,zy:lg.zero?lg.zero[1]:0},sl=linkSlots();
    sl.forEach(function(s,h){
      o.stalls[h]=isHH(s)?((C.hst&&C.hst[s])||'off'):'';
      if(!isHall(s)) return;
      // build 309: a Mi robot has no servo or end stops; only its drive reading (0 throttle + turn, 1 left + right wheel)
      if(isMi(s)){o.mi.push({h:h,rd:C.mird&&C.mird[s]===1?1:0,wm:C.miwm&&C.miwm[s]===0?0:1,arm:C.miarm&&C.miarm[s]===1?1:0,pw:C.mipw&&C.mipw[s]||0,rv:C.mirv&&C.mirv[s]===0?0:1,sn:miSv(s).n,slo:miSv(s).lo,shi:miSv(s).hi,sac:miSv(s).ac});return}
      for(var p=0;p<hubPorts(s);p++){
        // position units per turn: LEGO motors report whole degrees (build 273)
        var c=C.ch[s*PER+p],u=isLego(s)?360:partOf(s*PER+p)==='xl'?590000:395000;
        if(isLego(s)&&c.lsp&&c.hm!==1) o.speed.push({h:h,p:p});
        // build 292: hub ramp, end state and the motor's own mark (LEGO only; a servo keeps its own way of stopping)
        if(isLego(s)&&c.kind!=='light'){if(c.hm!==1&&(c.lra||c.lrd)) o.ramp.push({h:h,p:p,a:c.lra||0,d:c.lrd||0});if(c.hm!==1&&c.lend) o.end.push({h:h,p:p,e:c.lend});if(c.labs) o.abs.push({h:h,p:p})}
        if(c.hm===1){var slo=Math.min(c.ha,c.hb),shi=Math.max(c.ha,c.hb),sc=c.hcen!=null&&c.hcen>=slo&&c.hcen<=shi?c.hcen:(slo+shi)/2;o.servo.push({h:h,p:p,lo:slo,hi:shi,c:sc,sp:c.hs,u:u})}
        else if(c.hm===2) o.ends.push({h:h,p:p,a:c.ha,b:c.hb,u:u});
      }
    });
    // build 292: drive straight: both tracks on the one Technic Hub (its gyro), the hub mixes the correction into them
    var dt=lg.ds===1&&window.mk6LgTracks?window.mk6LgTracks():null;
    if(dt){var ds0=(dt[0]/PER)|0;o.ds={h:sl.indexOf(ds0),l:dt[0]%PER,r:dt[1]%PER,ls:C.ch[dt[0]].inv?-1:1,rs:C.ch[dt[1]].inv?-1:1,k:lg.dk||2}}
    return o;
  }
  // sent before every start: the H-hub options, and (build 260) the hub ID the MK 6.0 / 4.0 hubs listen to
  function sendHallCfg(){try{if(NB&&NB.hallConfig&&!GST.on) NB.hallConfig(JSON.stringify(hallCfg()))}catch(_){}}
  window.mk6HallCfg=function(){return JSON.stringify(hallCfg())};
  if(/[?&]mk6test\b/.test(location.search)) window.mk6San=function(c){return sanitizeCfg(c)};
  function sendHall(){sendHallCfg();
    try{if(NB&&NB.hubId) NB.hubId(C.hubId==='ae18'?'ae18':'7ba7')}catch(_){}}
  function hubsReady(){var bad=linkSlots().filter(function(s){return isHall(s)&&!hubAddr(s)});
    if(bad.length){hubFindAsk(bad[0]);return false}return true}
  // build 397: a LEGO, Mi or H hub that was never found: the sheet that finds it opens right there (it used to send people to Settings, where no such button is)
  function hubFindAsk(s){if(window.mk6HubSheet) window.mk6HubSheet(s);toast('Hub '+(s+1)+' is not found yet. Switch it on and tap Find hubs.',5000)}
  function activeSlots(){var o=[];for(var s=0;s<HMAX;s++) if(slotOn(s)) o.push(s);return o}
  // build 357: hubs left out with "Drive without Hub n" (S.skip) are not in the link, so everything the link numbers (frames, hub answers) goes by this list
  function hubSkip(s){return !!(S.skip&&S.skip[s])}
  function linkSlots(){return activeSlots().filter(function(s){return !hubSkip(s)})}
  // is hub q on the air (d = the link's stats, in link order)
  // build 397: an MK 6.0, 4.0 or 5.0 hub only listens. The app knows that it sends, never that the hub hears it, so it does not say "Hub active" for them
  function hubOneWay(){var l=linkSlots();return l.length>0&&l.every(function(s){return !isHall(s)})}
  function hubOnTx(short){return hubOneWay()?'Sending':short?'Active':'Hub active'}
  function hubAlive(d,q){var h=linkSlots().indexOf(q);return h>=0&&(!d||!d.alive||d.alive[h]!==0)}
  function activeIdx(){var o=[];for(var i=0;i<NMAX;i++) if(isActive(i)) o.push(i);return o}
  // channel tag: A–F with one hub; A1, B1 … A2 … with two or three (the number is the hub's module number M1–M3,
  // or its slot when two hubs share a module number)
  // build 260: which hubNames entry a slot uses: its module number, or 3 + module when an earlier hub of another type has the same module
  // (an MK 6.0 M1 and an MK 4.0 M1 can both be on, and each keeps its own name)
  function hubNk(s){var m=C.hubs[s];if(!(m>=0)) return s;for(var t=0;t<s;t++) if(C.hubs[t]===m) return 3+m;return m}
  function tagOf(i){var s=(i/PER)|0,sl=activeSlots(),lt=isMi(s)&&i===miSvCh(s)?(isC1(s)?'SV':'C/D'):L[i%PER];if(sl.length<2) return lt;
    var dup=sl.some(function(a){return sl.some(function(b){return a!==b&&C.hubs[a]===C.hubs[b]})})||sl.some(isHall);
    return lt+(dup?(s+1):(C.hubs[s]+1))}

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
    var t=rt.t[i];if(!CRZ.on||plkC(i)||t!==0) return t;
    return CRZ.v[i]!=null?CRZ.v[i]:0;
  }
  function crzLatch(i,pv,nv){
    if(!CRZ.on||CRZ.skip||S.estop||plkC(i)||!C.ch[i]||C.ch[i].kind==='light'||crzSteer(i)) return;
    if(nv===0&&pv!==0){if(Math.abs(pv)>=10) CRZ.v[i]=pv; else delete CRZ.v[i]}
  }
  function crzOff(quiet){if(!CRZ.on) return;CRZ.on=false;CRZ.v={};if(!quiet) feedback('ok')}

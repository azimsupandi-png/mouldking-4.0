/* The eyes of tests/ui/explore.py, inside the page. Nothing here presses anything: it says what can be seen and whether a finger would reach it. */
(function(){
  // who listens to what: an element that listens for a tap is a control, whatever it is made of
  var add=EventTarget.prototype.addEventListener,T={click:1,pointerdown:1,touchstart:1,change:1,input:1,contextmenu:1};
  EventTarget.prototype.addEventListener=function(t,f,o){if(T[t]&&this.nodeType===1){(this.__h=this.__h||{})[t]=1}return add.call(this,t,f,o)};
  // what a tap has started and not finished yet: short timers made right after it. The eye waits for them, as a person does
  var late={},tap=0,ST=window.setTimeout,CT=window.clearTimeout;
  window.setTimeout=function(f,ms){if(typeof f!=='function'||!(ms>0&&ms<=450)||performance.now()-tap>90) return ST.apply(window,arguments);
    var a=[].slice.call(arguments,2),id=ST.call(window,function(){delete late[id];f.apply(window,a)},ms);late[id]=1;return id};
  window.clearTimeout=function(id){delete late[id];return CT.call(window,id)};
  addEventListener('touchend',function(){tap=performance.now()},true);
  window.__msgs=[];window.__calls=[];
  var W=function(){return innerWidth},H=function(){return innerHeight};
  function cs(e){return getComputedStyle(e)}
  function shown(e){if(!e||e.nodeType!==1||!e.isConnected||e.checkVisibility&&!e.checkVisibility()) return false;var r=e.getBoundingClientRect();if(r.width<1||r.height<1) return false;
    for(var a=e;a&&a.nodeType===1;a=a.parentElement){var c=cs(a);if(c.visibility==='hidden'&&a===e||c.display==='none'||+c.opacity<.06) return false;if(a.getAttribute('aria-hidden')==='true'&&a!==e&&a.closest('.ex-ghost')) return false}return true}
  function words(e){return ((e.getAttribute('aria-label')||'').trim()||(e.innerText||e.textContent||'').trim()||e.getAttribute('title')||e.placeholder||e.value||'').replace(/\s+/g,' ').trim()}
  function plain(t){return t.replace(/[-−+]?\d+([.:,]\d+)*/g,'#').slice(0,70)}
  function cls(e){var c=(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)||'';return String(c).split(/\s+/).filter(function(x){return x&&!/^(on|off|sel|open|act|v-1st|pri|now|cur|hit|touch-|is-)/.test(x)}).slice(0,2).join('.')}
  // the layer on top: what covers the screen so that nothing below it can be pressed
  function full(e){var r=e.getBoundingClientRect();return r.left<=2&&r.top<=2&&r.right>=W()-2&&r.bottom>=H()-2}
  function modal(){var L=[],b=document.body.querySelectorAll('*');for(var i=0;i<b.length;i++){var e=b[i];if(e.parentElement!==document.body&&!/dialog/.test(e.getAttribute('role')||'')) continue;
      var c=cs(e);if(c.position!=='fixed'&&c.position!=='absolute'||c.pointerEvents==='none'||!shown(e)||!full(e)&&e.getAttribute('aria-modal')!=='true') continue;if(e.tagName==='MAIN'||e.id==='ltClip'||e.classList.contains('dash')) continue;L.push(e)}
    if(!L.length) return null;
    var p=document.elementsFromPoint(W()/2,H()/2).concat(document.elementsFromPoint(6,H()-6));for(var k=0;k<p.length;k++) for(var j=L.length-1;j>=0;j--) if(L[j]===p[k]||L[j].contains(p[k])){var t=L[j].closest('body > *')||L[j];
      if(!t.querySelector('button,input,a,[role=button]')) for(var q=t.nextElementSibling||t.previousElementSibling;q;q=q.nextElementSibling) if(/fixed|absolute/.test(cs(q).position)&&shown(q)&&q.querySelector('button,input,[role=button]')) return q; // a shade with its sheet beside it
      return t}return null}
  function name(e,bare){var h=!bare&&e.querySelector('h1,h2,h3,[role=heading],.co-t');return (e.id||cls(e)||e.tagName.toLowerCase())+(h?':'+plain(words(h)).slice(0,28):'')}
  function floats(){ // small windows that lie over the page: menus, bubbles, messages, panels
    var o=[];[].forEach.call(document.querySelectorAll('body *'),function(e){var c=cs(e);if(c.position!=='fixed'&&c.position!=='absolute') return;if(!shown(e)||c.pointerEvents==='none'&&!/toast/.test(e.className)) return;var z=+c.zIndex||0;if(z<20||full(e)) return;
      var r=e.getBoundingClientRect();if(r.width<90||r.height<30||!(e.innerText||'').trim()) return;for(var a=e.parentElement;a&&a!==document.body;a=a.parentElement) if(o.indexOf(a)>=0) return;o.push(e)});return o}
  window.__state=function(){var d=document.documentElement,m=modal(),f=floats().filter(function(e){return !/toast|hint|tabbar|nav|bar\b/.test((e.className||'')+' '+e.id)&&e.tagName!=='HEADER'&&e.tagName!=='NAV'&&(e.querySelector('button')||e.__h)&&e.id!=='bdNoHub'});
    return [d.dataset.v||'',innerWidth>innerHeight?'side':'',d.classList.contains('v2-editing')?'edit':'',d.classList.contains('cab-on')?'cab':'',document.querySelector('.bdw.editing .bdt,.bdw .tools')?'':''].filter(Boolean).join('/')+(m?' > '+name(m):'')+f.filter(function(e){return !m||m!==e&&!m.contains(e)&&!e.contains(m)}).slice(0,2).map(function(e){return ' + '+name(e,1)}).join('')};
  function native(e){return /^(BUTTON|A|SUMMARY|SELECT|INPUT|TEXTAREA)$/.test(e.tagName)||/^(button|switch|tab|radio|checkbox|slider|menuitem|option|link)$/.test(e.getAttribute('role')||'')}
  function pinned(e){for(var a=e;a&&a!==document.body;a=a.parentElement) if(cs(a).position==='fixed') return a;return null}
  function roll(e,stop){for(var a=e.parentElement;a&&a!==stop&&a!==document.body;a=a.parentElement){var c=cs(a);if(/auto|scroll/.test(c.overflowY)&&a.scrollHeight>a.clientHeight+2||/auto|scroll/.test(c.overflowX)&&a.scrollWidth>a.clientWidth+2) return a}return null}
  function at(e){var r=e.getBoundingClientRect(),q=[];[[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75],[.15,.2],[.85,.8]].forEach(function(p){q.push([r.left+r.width*p[0],r.top+r.height*p[1]])});return q}
  function own(e,x,y){var t=document.elementFromPoint(x,y);if(!t) return [false,'outside the screen'];if(t===e||e.contains(t)) return [true];
    if(t.tagName==='LABEL'&&t.control===e||e.tagName==='LABEL'&&e.control===t||t.closest&&t.closest('label')&&t.closest('label').control===e) return [true];
    if(e.tagName==='INPUT'&&t.closest('label')&&t.closest('label').contains(e)) return [true];return [false,t.closest('button,[role=button],a,input,[id]')||t]}
  // inside something that is folded shut: it is not there until that is opened
  function folded(e){for(var a=e.parentElement;a&&a!==document.body;a=a.parentElement){if(a.clientHeight<6&&a.scrollHeight>a.clientHeight+8&&/hidden|clip/.test(cs(a).overflowY)) return true}return false}
  window.__els=[];
  /* every control of the layer on top: what it is called, where a finger would put itself, and what is wrong with it */
  window.__look=function(){
    var m=modal(),root=m||document.body,all=root.querySelectorAll('*'),out=[],seen={};window.__els=[];
    for(var i=0;i<all.length;i++){var e=all[i],h=e.__h||{},nat=native(e);var drag=!nat&&!h.click&&h.pointerdown&&e.closest('.bdw,.dw')&&!e.closest('.bdw-h')&&e.parentElement.id!=='boardGrid'||e.classList&&e.classList.contains('c3')&&h.pointerdown;if(!nat&&!h.click&&!drag&&!(h.pointerdown&&e.hasAttribute('data-c'))) continue;if(!shown(e)||e.disabled||e.getAttribute('aria-disabled')==='true'||e.type==='hidden'||e.type==='file') continue;if(e.closest('.blocklySvg,.blocklyToolboxDiv,.blocklyToolbox,.blocklyFlyout,.blocklyWidgetDiv')||/^blockly-/.test(e.id)||folded(e)) continue;
      if(!nat&&e.querySelector('button,a,input,select,summary,[role=button]')) {if(e===m&&h.click&&full(e)){window.__els.push(e);out.push({k:'shade|',w:'the dark beside the window',t:'shade',i:window.__els.length-1,bad:'',hold:false,on:true,tag:'DIV',n:1,cls:'',bd:false,ed:false,bar:false});continue}if(full(e)||e===m) continue;if(e.getBoundingClientRect().height>H()*.8) continue}
      var w=words(e),typed=/^(INPUT|TEXTAREA)$/.test(e.tagName)&&!/button|checkbox|radio|submit/.test(e.type),k=(e.id||cls(e)||e.tagName.toLowerCase())+'|'+plain(typed?e.getAttribute('aria-label')||e.placeholder||e.type:w),n=seen[k]=(seen[k]||0)+1;if(n>1) k+='~'+n;
      var bad='',r=e.getBoundingClientRect(),mx=r.left+r.width/2,my=r.top+r.height/2,inn=mx>0&&mx<W()&&my>0&&my<H(),sc=roll(e,null),pin=pinned(e);
      if(cs(e).pointerEvents==='none'){continue}
      if(e.closest('#tabbar')&&e.closest('#tabbar').getBoundingClientRect().top>=H()-2) continue; // the bar hides while the page is scrolled down, and comes back
      if(document.documentElement.classList.contains('v2-editing')&&e.closest('.bdw')&&!e.classList.contains('bdw')&&!e.closest('.bdw-h,.bdw-ed')) continue; // while editing, a widget is one thing to pick, not its buttons
      var off=!inn&&pin&&!(sc&&pin.contains(sc))&&(my<0||my>H()||mx<0||mx>W());
      if(off) bad='EDGE: outside the screen ('+Math.round(mx)+','+Math.round(my)+'), and it cannot be scrolled to';
      var x={k:k,w:w.slice(0,90),t:drag?'drag':e.type||e.tagName.toLowerCase(),i:window.__els.length,bad:bad,hold:!!(h.pointerdown||h.touchstart||h.contextmenu||e.parentElement&&e.parentElement.__h&&(e.parentElement.__h.pointerdown||e.parentElement.__h.contextmenu)),on:/true/.test((e.getAttribute('aria-pressed')||'')+(e.getAttribute('aria-selected')||'')+(e.getAttribute('aria-checked')||'')+(e.getAttribute('aria-current')||''))||/(^|\s)(on|sel|cur|now)(\s|$)/.test(String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)),tag:e.tagName,n:n,cls:cls(e),bd:!!e.closest('.bdw,.dw')&&!e.closest('.bdw-h'),ed:!!e.closest('.bdw,.dw,.ebar'),bar:!!e.closest('#tabbar')||e.id==='v2Pill'};window.__els.push(e);out.push(x)}
    return {state:window.__state(),modal:m?name(m):'',items:out,faults:edges(m)}};
  /* the finger goes to control i: scrolled to as a finger can, then the spot where it really receives the touch */
  window.__reach=function(i){var e=window.__els[i];if(!e||!shown(e)) return {gone:1};
    if(e===modal()){for(var yy=8;yy<H();yy+=24) for(var xx=6;xx<W();xx+=24) if(document.elementFromPoint(xx,yy)===e) return {x:xx,y:yy,ok:1,r:[0,0,W(),H()]};return {gone:1}}
    var r=e.getBoundingClientRect(),top=window.__barB||0;if(r.top<top+4||r.bottom>H()-150||r.left<0||r.right>W()) try{e.scrollIntoView({block:'center',inline:'center',behavior:'instant'})}catch(_){}
    r=e.getBoundingClientRect();var P=at(e),o=null,ok=0,first=null;P.forEach(function(p){if(p[0]<1||p[1]<1||p[0]>W()-1||p[1]>H()-1){return}var h=own(e,p[0],p[1]);if(h[0]){ok++;first=first||p}else if(!o&&h[1]&&h[1].nodeType) o=h[1]});
    return {x:first?first[0]:0,y:first?first[1]:0,ok:ok,by:o?o.id||(cls(o)||o.tagName)+' '+plain(words(o)).slice(0,30):'',toast:!!(o&&o.closest&&(o.closest('.toast,.undo-t,#v2UndoBar,.um,.hint1,[role=menu],.sq-menu,.lpmenu,.pop-in:not(.pk-ov)')||function(){for(var a=o;a&&a!==document.body;a=a.parentElement){if(/absolute|fixed/.test(cs(a).position)&&a.querySelector('[aria-label="Close"],[aria-label="Hide this message"],.bl-x')) return !a.contains(e)}return false}())),r:[r.left,r.top,r.right,r.bottom].map(Math.round)}};
  function edges(m){var o=[],L=floats();if(m) [].forEach.call(m.children,function(c){if(shown(c)&&(c.innerText||'').trim()&&!full(c)&&c.getBoundingClientRect().height>30) L.push(c)});
    L.forEach(function(e){var r=e.getBoundingClientRect(),q=[];if(roll(e,null)) return;if(r.left<-1.5) q.push('left '+Math.round(-r.left));if(r.top<-1.5) q.push('top '+Math.round(-r.top));if(r.right>W()+1.5) q.push('right '+Math.round(r.right-W()));if(r.bottom>H()+1.5) q.push('bottom '+Math.round(r.bottom-H()));
      if(q.length&&pinned(e)&&!(e.id==='tabbar'&&(r.top>=H()-2||r.bottom>H()+8))) o.push('EDGE: '+name(e)+' goes past the screen: '+q.join(', ')+' px')});return o}
  // names of channels, which their owner makes as long as they like: a … behind them is right, also behind the ones a new model starts with
  function given(){var o={};(function go(v,d){if(v&&typeof v==='object'&&d<7) Object.keys(v).forEach(function(k){if(typeof v[k]==='string'&&/^(name|lbl|n|nm|t)$/.test(k)) o[plain(v[k])]=1;else go(v[k],d+1)})})(JSON.parse(localStorage.getItem('mk6v2')||'{}'),0);['Left wheel','Right wheel','Arm','Scoop','Winch','Lights','Rear lights','Steering','Drive'].forEach(function(n){o[n]=1});'ABCDEF'.split('').forEach(function(c){o['Channel '+c]=1});return o}
  window.__cut=function(){ // words that end in … or are cut off, where they say something
    var o=[],own=given();[].forEach.call((modal()||document.body).querySelectorAll('button,span,b,p,h2,h3,small,label,div'),function(e){if(e.children.length||!shown(e)||e.clientWidth<9||e.clientHeight<9) return;var c=cs(e);if(c.textOverflow!=='ellipsis'&&c.overflowX!=='hidden') return;if(e.scrollWidth>e.clientWidth+1&&!own[plain(words(e))]&&!/^".+" deleted$/.test(words(e).trim())) o.push((e.id||cls(e)||e.tagName)+': '+plain(words(e)))});return o};
  // what is kept: all of it as text, and which list got longer since the last time it was asked
  window.__data=function(){var o='';Object.keys(localStorage).sort().forEach(function(k){o+=k+localStorage[k]});return o};
  var had=null;window.__grown=function(){var n={},r='',nm={};function go(v,p,d){if(Array.isArray(v)){n[p]=v.length;nm[p]=v;if(d<6) v.slice(0,12).forEach(function(q,i){go(q,p+'.'+(q&&q.id||i),d+1)})}else if(v&&typeof v==='object'&&d<6) Object.keys(v).forEach(function(k){go(v[k],p+'.'+k,d+1)})}
    try{go(JSON.parse(localStorage.getItem('mk6v2')||'{}'),'',0)}catch(_){}
    if(had) Object.keys(n).forEach(function(k){if(!(n[k]>(had[k]||0)&&(k in had||n[k]===1)&&/rec|macro|prog|seq|backup|snap/i.test(k))) return;
      var t=document.body.innerText;if(nm[k].some(function(q){return q&&q.name&&t.indexOf(q.name)>=0&&nm[k].indexOf(q)===n[k]-1})) return; // the new one stands there with its name
      r=k.split('.').pop()});had=n;return r};
  window.__toast=function(){var t=document.querySelector('.toast');return t&&!t.hidden&&shown(t)?words(t):''};
  // things that still glide to their place (not the ones that never end, like a light that breathes)
  window.__moving=function(){try{return document.getAnimations().filter(function(a){if(a.playState!=='running') return false;var t=a.effect&&a.effect.getTiming();return t&&t.iterations!==Infinity&&(t.duration||0)<1500}).length+Object.keys(late).length}catch(_){return 0}};
  window.__sig=function(){var s=0,t=(modal()||document.body).innerText||'';for(var i=0;i<t.length;i++) s=(s*31+t.charCodeAt(i))|0;
    [].forEach.call(document.querySelectorAll('[aria-pressed],[aria-checked],[aria-expanded],input,select,details'),function(e,i){var v=(e.getAttribute('aria-pressed')||'')+(e.getAttribute('aria-checked')||'')+(e.getAttribute('aria-expanded')||'')+(e.checked||'')+(e.type==='password'?'':e.value||'')+(e.open||'');for(var j=0;j<v.length;j++) s=(s*33+v.charCodeAt(j)+i)|0});var A=document.activeElement;return s+'|'+(A&&/INPUT|TEXTAREA/.test(A.tagName)?A.id||A.className:'')+'|'+Math.round(scrollY/40)+'|'+(document.querySelectorAll('*').length)+'|'+document.documentElement.className};
})();

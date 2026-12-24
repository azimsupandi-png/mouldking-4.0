
// ---- Build 341 (Azim: "Buat 1,2 & 3", from the approved sketches in mk6-uiux-340/lakaran) ----
// Fix 2: dial and gauge text (SVG) is never drawn smaller than 12 px on screen, whatever the widget size.
// Fix 3: the text symbols used as icons (battery, timer, arrows, stop square, tick, cross, warning) are drawn with Lucide.
//        The symbol stays in the text (inside the icon's <title>), so code that reads textContent sees the same words.
(function(){
  var SVGNS='http://www.w3.org/2000/svg';
  var IC={
    '\uD83D\uDD0B':'<path d="M10 10v4"/><path d="M14 10v4"/><path d="M22 14v-4"/><path d="M6 10v4"/><rect x="2" y="6" width="16" height="12" rx="2"/>',
    '\u23F1':'<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    '\u25C0':'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    '\u25B6':'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    '\u25A0':'<rect width="18" height="18" x="3" y="3" rx="2"/>',
    '\u2713':'<path d="M20 6 9 17l-5-5"/>',
    '\u2715':'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    '\u26A0':'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
  };
  var RX=/\uD83D\uDD0B|[\u23F1\u25C0\u25B6\u25A0\u2713\u2715\u26A0]\uFE0F?/;
  var RXG=/\uD83D\uDD0B|[\u23F1\u25C0\u25B6\u25A0\u2713\u2715\u26A0]\uFE0F?/g;
  var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,SELECT:1,PRE:1,TITLE:1,CODE:1};
  function okHost(el){
    if(!el||SKIP[el.tagName]||el.namespaceURI===SVGNS) return false;
    if(el.isContentEditable||el.closest('.lcx,.lic-txt,[contenteditable]')) return false;
    return true;
  }
  function icon(ch){
    var k=ch.replace('\uFE0F',''),i=document.createElement('i');i.className='lcx';i.setAttribute('aria-hidden','true');
    i.innerHTML='<svg xmlns="'+SVGNS+'" viewBox="0 0 24 24"><title>'+k+'</title>'+IC[k]+'</svg>';
    return i;
  }
  function swapText(t){
    var s=t.nodeValue;if(!s||!RX.test(s)||!okHost(t.parentElement)) return;
    var f=document.createDocumentFragment(),last=0;RXG.lastIndex=0;var m;
    while((m=RXG.exec(s))){if(m.index>last) f.appendChild(document.createTextNode(s.slice(last,m.index)));f.appendChild(icon(m[0]));last=m.index+m[0].length}
    if(last<s.length) f.appendChild(document.createTextNode(s.slice(last)));
    if(t.parentNode){t.parentNode.replaceChild(f,t);window.__lcxN=(window.__lcxN||0)+1}
  }
  function swapIn(root){
    if(!root) return;
    if(root.nodeType===3){swapText(root);return}
    if(root.nodeType!==1||!RX.test(root.textContent||'')) return;
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),a=[],n;
    while((n=w.nextNode())) if(RX.test(n.nodeValue)) a.push(n);
    a.forEach(swapText);
  }
  // SVG text: rendered size = font size x the drawing's scale on screen.
  var pend=[],raf=0;
  function floorText(t){
    if(!t.isConnected) return;var sv=t.ownerSVGElement;if(!sv||!sv.getScreenCTM) return;var m=sv.getScreenCTM();if(!m) return;
    var k=Math.abs(m.a);if(!k) return;
    var base=t.__uxfs;if(base==null){t.style.fontSize='';base=parseFloat(getComputedStyle(t).fontSize)||0;t.__uxfs=base}
    if(!base) return;
    if(base*k<11.95) t.style.fontSize=(12/k).toFixed(2)+'px';else if(t.style.fontSize) t.style.fontSize='';
  }
  function run(){raf=0;var a=pend;pend=[];a.forEach(function(x){
    if(x.nodeType===1){if(x.tagName==='text'||x.tagName==='tspan') floorText(x);else if(x.querySelectorAll){var q=x.querySelectorAll('text');for(var i=0;i<q.length;i++) floorText(q[i])}}})}
  function queue(n){pend.push(n);if(!raf) raf=requestAnimationFrame(run)}
  function start(){
    swapIn(document.body);queue(document.body);
    try{new MutationObserver(function(ms){
      for(var i=0;i<ms.length;i++){var r=ms[i];
        if(r.type==='characterData'){if(RX.test(r.target.nodeValue||'')) swapText(r.target);continue}
        for(var j=0;j<r.addedNodes.length;j++){var n=r.addedNodes[j];swapIn(n);if(n.nodeType===1&&(n.namespaceURI===SVGNS||n.querySelector&&n.querySelector('text'))) queue(n)}}
    }).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(_){}
    try{new MutationObserver(function(){queue(document.body)}).observe(document.documentElement,{attributes:true,attributeFilter:['data-v']})}catch(_){}
    window.addEventListener('resize',function(){queue(document.body)});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);else start();
})();


// ---- Build 341 (Azim: "Buat 1,2 & 3", from the approved sketches in mk6-uiux-340/lakaran) ----
// Build 342: the build 341 floor that drew dial and meter text (SVG) at 12 px or more is gone: it made the text
//   overlap its arc and the XY pad labels in Azim's board (photos Dec 24). Widget drawings are back to their 340 sizes.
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
  // Build 342: widget picker names stay on one line at any text size (Settings > Text size Large made "Turn signals",
  // "Message strip" and "Steering wheel" wrap onto two lines). A name that does not fit gets smaller, down to 9 px,
  // and only wraps if even that is too wide.
  var fitQ=0;
  function fitNames(){fitQ=0;var a=document.querySelectorAll('.bd-types.v2-gal2 .gl');for(var i=0;i<a.length;i++){var g=a[i];if(!g.offsetWidth) continue;
    g.style.fontSize='';g.style.whiteSpace='nowrap';var f=parseFloat(getComputedStyle(g).fontSize)||12;
    for(var t=0;t<4&&g.scrollWidth>g.clientWidth+1&&f>9;t++){f=Math.max(9,Math.floor(f*g.clientWidth/g.scrollWidth*10)/10);g.style.fontSize=f+'px'}
    if(g.scrollWidth>g.clientWidth+1) g.style.whiteSpace=''}}
  function fitSoon(){if(!fitQ) fitQ=requestAnimationFrame(fitNames)}
  function start(){
    swapIn(document.body);
    try{var ro=new ResizeObserver(fitSoon);document.querySelectorAll('.bd-types').forEach(function(b){ro.observe(b)})}catch(_){}
    window.addEventListener('resize',fitSoon);
    try{new MutationObserver(function(ms){
      for(var i=0;i<ms.length;i++){var r=ms[i];
        if(r.type==='characterData'){if(RX.test(r.target.nodeValue||'')) swapText(r.target);continue}
        for(var j=0;j<r.addedNodes.length;j++) swapIn(r.addedNodes[j])}
    }).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(_){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);else start();
})();
// Build 372: what Android calls in the page itself (hub, gamepad, tilt, files, Back) goes through the same note as touches and timers, see mk6W
['onHubState','onHubEvent','onHallPos','onLegoRemote','onTilt','onPadTilt','onPadTouch','onAppEvent','onFileResult','onImportText','onSharedModel','onWallpaper','onAppAuth','onUpdate','mk6NativePadGone','mk6NativePadAdded','mk6PadKey','mk6VolUp','mk6Voice','mk6Back','mk6Flush']
  .forEach(function(n){if(typeof window[n]==='function') window[n]=mk6W(window[n],n)});

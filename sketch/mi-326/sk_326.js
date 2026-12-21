// Build 326 sketch (Dec 21, Azim: "should be 4 channel for C1" in the channel list, the joystick Custom outputs and Tilt).
// 1. Tilt setting: a hub row on top ("Tilt drive drives") so the C1 can be picked when the model has several Mi hubs.
// 2. Joystick Custom: a fourth output when the model has a C1 (Outputs A, B, C, D; four columns in the grid).
// 3. Channel list on a C1 hub: only its real channels A, B, C, D and the servo (SV), not A to F.
(function(){
  var css=document.createElement('style');
  css.textContent='.sk-hr{display:flex;align-items:center;gap:8px;margin:0 0 10px;flex-wrap:wrap}.sk-hr>span{color:#8a93a0;font-size:12px;font-weight:600;margin-right:2px}'+
    '.sk-hr .btn{min-height:36px;padding:0 14px;border-radius:999px;font-weight:700}.sk-hr .btn[aria-pressed=true]{background:#ffc400;color:#111;border-color:#ffc400}'+
    '.veh-grid.sk4{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:4px 10px}.veh-grid.sk4 .mic-dir{grid-column:1/-1;margin-top:6px}.sk-cell{display:flex;flex-direction:column;gap:2px;min-width:0}.sk-cap{font-size:11px;color:#8a93a0;font-weight:600;padding-left:4px}.veh-grid.sk4 .mic-seg button{padding:7px 0}'+
    '.veh-row.sk4o{display:grid;grid-template-columns:auto 1fr 1fr;gap:8px}.veh-row.sk4o .ws-chb:nth-of-type(3){grid-column:2}'+
    '#chPop .chp-h .btn{white-space:nowrap;font-size:13px;padding-left:6px;padding-right:6px}'+
    '@media (max-width:560px){.sk-hr>span{flex-basis:100%}.sk-hr .btn{padding:0 12px}}'+
    '#chPop .chp-g.sk5 .btn small{white-space:nowrap}';
  document.head.appendChild(css);
  function tilt(){var o=document.getElementById('micTs');if(!o||o._sk) return;o._sk=1;
    var r=document.createElement('div');r.className='sk-hr';r.innerHTML='<span>Tilt drive drives</span>';
    [['M1 \u00b7 Mi',0],['M2 \u00b7 Mi',0],['M3 \u00b7 C1',1]].forEach(function(h){var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=h[0];b.setAttribute('aria-pressed',h[1]?'true':'false');r.appendChild(b)});
    var h=o.querySelector('.mic-h');h.parentNode.insertBefore(r,h.nextSibling)}
  function custom(){var bx=document.querySelector('#gEdit .veh');if(!bx||bx._sk) return;var g=bx.querySelector('.veh-grid');if(!g) return;bx._sk=1;
    var row=bx.querySelector('.veh-row'),ch=row.querySelectorAll('.ws-chb'),n=ch[ch.length-1].cloneNode(true);row.classList.add('sk4o');
    n.querySelector('i').textContent='D3';n.querySelector('.ws-chn').textContent='Channel D';row.appendChild(n);
    // four outputs: under each direction, the outputs two to a line, each with its channel above it (as in Tilt setting)
    var kids=[].slice.call(g.children),heads=['A3','B3','C3','D3'];g.classList.add('sk4');
    kids.slice(0,4).forEach(function(e){e.remove()});
    for(var r=0;r<4;r++){var dir=kids[4+r*4],segs=kids.slice(5+r*4,8+r*4),last=segs[segs.length-1];
      var d4=last.cloneNode(true);[].forEach.call(d4.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(b.classList.contains('off')))});segs.push(d4);
      var at=last.nextSibling;segs.forEach(function(sg,k){var cell=document.createElement('div');cell.className='sk-cell';var cap=document.createElement('span');cap.className='sk-cap';cap.textContent=heads[k];cell.appendChild(cap);cell.appendChild(sg);g.insertBefore(cell,at)})}
    [].forEach.call(g.querySelectorAll('.mic-seg button'),function(b){b.textContent=b.textContent==='Forward'?'Fwd':b.textContent==='Reverse'?'Rev':b.textContent})}
  function pick(){var p=document.getElementById('chPop');if(!p) return;var hb=[].slice.call(p.querySelectorAll('.chp-h .btn'));if(!hb.length) return;
    hb.forEach(function(b,i){if(!b._sk){b._sk=1;b.appendChild(document.createTextNode(i===2?' \u00b7 C1':' \u00b7 Mi'))}});
    var rr=p.querySelector('.chp-r');if(rr&&!rr._sk){rr._sk=1;var rb=rr.lastElementChild.cloneNode(true);rb.setAttribute('aria-pressed','false');rb.querySelector('span').textContent='Output 4';rb.querySelector('b').textContent='D3';rr.appendChild(rb)}
    var on=hb.findIndex(function(b){return b.getAttribute('aria-pressed')==='true'});if(on!==2) return;
    var g=p.querySelector('.chp-g');if(!g||g._sk) return;g._sk=1;g.classList.add('sk5');var t=[].slice.call(g.children);
    t[4].querySelector('b').textContent='SV';t[4].querySelector('small').textContent='Servo 19';t[5].remove()}
  new MutationObserver(function(){tilt();custom();pick()}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
})();

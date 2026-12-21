// Build 319 sketch (Dec 21): the Mi box without the old test tools (Port test, Arm motors, Write mode, Writes count,
// old notes), a short how-to for Balancing robot, and the model card ring fix (red ring only while the menu is open).
(function(){
  var css=document.createElement('style');
  css.textContent='html .v2-mcard.v2on.mm-on:not(.v2-madd){box-shadow:0 0 12px 1px rgba(226,75,74,.45),0 14px 30px rgba(0,0,0,.6)}'+
    '.sk319-help{margin:2px 0 10px;padding:10px 12px;border-radius:14px;background:rgba(255,196,0,.08);border:1px solid rgba(255,196,0,.35);color:var(--txt,#e9edf2);font-size:13px;line-height:1.45}'+
    '.sk319-help b{color:#ffc400}.sk319-help ol{margin:6px 0 0;padding-left:18px}.sk319-help li{margin:2px 0}';
  document.head.appendChild(css);
  function fix(){var bx=document.getElementById('miBox');if(!bx) return;
    bx.querySelectorAll('.hst-row').forEach(function(r){var t=r.querySelector('span');t=t&&t.textContent;if(t==='Arm motors'||t==='Write mode') r.remove()});
    bx.querySelectorAll('.mi-wr,.mi-port').forEach(function(e){e.remove()});
    bx.querySelectorAll('p.note').forEach(function(p){if(/^Port test/.test(p.textContent)||/^Plug the left wheel/.test(p.textContent)) p.remove();
      else if(/^Rover: plug/.test(p.textContent)) p.textContent='Rover: motors on A and B, one servo on C or D.'});
    bx.querySelectorAll('.mi-hub').forEach(function(card){var rows=[].slice.call(card.querySelectorAll('.hst-row')),rt=rows.find(function(r){return r.querySelector('span').textContent==='Robot type'});
      if(!rt) return;var bal=rt.querySelector('select').value==='0',h=card.querySelector('.sk319-help');
      if(bal&&!h){h=document.createElement('div');h.className='sk319-help';
        h.innerHTML='<b>Balancing robot</b> (hub 01 built on two wheels, as in the official app)<ol>'+
          '<li>Left wheel on A, right wheel on B. Unplug the charger.</li>'+
          '<li>Connect. The app leaves the hub\u2019s own balancing on.</li>'+
          '<li>Stand the robot up, leave space in front of it and press Test drive reading. If it rolls forward, keep Throttle + turn; if only wheel A turns, pick Left wheel + right wheel.</li>'+
          '<li>Joystick: Throttle + turn \u2192 Vehicle Car, Drive A, Steer B. Left wheel + right wheel \u2192 Vehicle Tank.</li></ol>';
        rt.after(h)}
      if(!bal&&h) h.remove()})}
  new MutationObserver(fix).observe(document.documentElement,{childList:true,subtree:true});fix();
  window.mk6Sk319={fix:fix};
})();

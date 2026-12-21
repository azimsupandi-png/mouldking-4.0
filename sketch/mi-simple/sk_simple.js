/* Universal joystick (sketch after build 317, Azim Dec 21: "Fikirkan cara yg lebih mudah", "joystick universal yg boleh
   dipakai oleh semua brand"): ONE place, the joystick's own settings, for every hub (Mould King, LEGO, Mi). One choice of
   vehicle (Car, Tank, Custom) and one row of outputs (Drive: one or two channels; Steer: one channel, a servo or a
   steering motor). Channels and Drive mode rows and the separate Mi Stick setting page and its top-bar button go.
   Drawn inside the real app; injected by tests/ui/shot_simple.py, never shipped. This file is the spec. */
(function(){
var CSS=[
'.sks-new{display:inline-block;background:#ffc400;color:#111;font:700 9px/1 system-ui,sans-serif;padding:2px 4px;border-radius:6px;letter-spacing:.04em;margin-left:6px;vertical-align:middle}',
'.sks-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:6px}',
'.sks-card{border:1px solid #3a414d;border-radius:14px;padding:10px 8px;background:#0f1217;text-align:left;color:#d5d9df;min-width:0}',
'.sks-card b{display:block;font-size:14px;margin:6px 0 3px}.sks-card small{display:block;color:#8a93a0;font-size:11.5px;line-height:1.3}',
'.sks-card.on{border-color:#ffc400;background:rgba(255,196,0,.1)}.sks-card.on b{color:#ffc400}',
'.sks-card svg{width:34px;height:34px;display:block}',
'.sks-auto{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:12.5px;color:#aab2bf}',
'.sks-row{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}.sks-rl{width:44px;font-size:13px;font-weight:700;color:#d5d9df}.sks-row .ws-chb{flex:1;min-width:0;display:flex;align-items:center;gap:8px;justify-content:flex-start;padding:8px 10px}.sks-row .bdw-chip{position:static}',
'.sks-note{margin:8px 0 0;color:#8a93a0;font-size:12px}'
].join('\n');
function css(){if(document.getElementById('sksCss')) return;var s=document.createElement('style');s.id='sksCss';s.textContent=CSS;document.head.appendChild(s)}
// small top-view pictures: car (two wheels + steering front), rover (two wheels), custom (grid)
var IC={car:'<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><rect x="10" y="5" width="14" height="24" rx="4"/><path d="M6 9h4M24 9h4M6 25h4M24 25h4" stroke-width="3"/><path d="M17 2v4" stroke="#ffc400"/></svg>',
  rover:'<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><rect x="10" y="7" width="14" height="20" rx="4"/><path d="M5 12v10M29 12v10" stroke-width="4"/></svg>',
  own:'<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8h22M6 17h22M6 26h22M13 4v26M21 4v26"/></svg>'};
window.mk6SkSimple={
  // 1 · the one place: Joystick settings of a joystick on a Mi hub
  dlg:function(kind){css();var g=document.querySelector('#gEdit .gbox');if(!g) return 'no dialog';
    var ch=g.querySelector('.ws-ch');var f=[...g.querySelectorAll('.wsf')].filter(function(e){return e!==ch});
    var drv=f.filter(function(e){return /^Drive mode/.test((e.querySelector('.wsl')||{}).textContent||'')})[0];
    var mk=kind==='mk',st=mk?['C','Steering']:['C/D','Servo 19'];
    var s=document.createElement('div');s.className='wsf';
    s.innerHTML='<span class="wsl">Vehicle<i class="sks-new">NEW</i></span><div class="sks-cards">'+
      '<button type="button" class="sks-card on">'+IC.car+'<b>Car</b><small>Up/down drive. Left/right steer.</small></button>'+
      '<button type="button" class="sks-card">'+IC.rover+'<b>Tank</b><small>Left wheel and right wheel. Turns on the spot.</small></button>'+
      '<button type="button" class="sks-card">'+IC.own+'<b>Custom</b><small>Pick what each direction does.</small></button></div>'+
      '<div class="sks-row"><span class="sks-rl">Drive</span><button type="button" class="btn ws-chb"><i class="bdw-chip">A</i><span class="ws-chn">Left wheel</span></button><button type="button" class="btn ws-chb"><i class="bdw-chip">B</i><span class="ws-chn">Right wheel</span></button></div>'+
      '<div class="sks-row"><span class="sks-rl">Steer</span><button type="button" class="btn ws-chb"><i class="bdw-chip">'+st[0]+'</i><span class="ws-chn">'+st[1]+'</span></button></div>'+
      '<p class="sks-note">The same for Mould King, LEGO and Mi hubs. Drive takes one or two channels, Steer a servo or a steering motor.</p>';
    var h=g.querySelector('h3');h.parentNode.insertBefore(s,h.nextSibling);
    if(ch) ch.hidden=true;if(drv) drv.hidden=true;return 'ok'},
  // 2 · the board: one stick does it all, no Stick setting button in the top bar
  board:function(){css();
    [].forEach.call(document.querySelectorAll('[data-mic=sl]'),function(b){b.style.display='none'});
    [].forEach.call(document.querySelectorAll('#boardGrid .padw .bdw-h span'),function(sp){[].slice.call(sp.childNodes).forEach(function(n){if(n.nodeType===3&&n.nodeValue.trim()) n.nodeValue='Mi Tank \u00b7 Car'})});
    [].forEach.call(document.querySelectorAll('#boardGrid .padw .bdw-chip'),function(c){c.textContent='A+B'});
    return 'ok'},
  // after the finger moves: motor B drives with A (Car drives both), shown by copying the A meter into B's place
  meters:function(){var ws=[...document.querySelectorAll('#boardGrid .mtrw')],a=ws[0],b=ws[1];if(!a||!b) return 'no meters';
    var c=a.cloneNode(true);c.setAttribute('style',b.getAttribute('style')||'');c.className=b.className;
    var t=document.createTreeWalker(c,NodeFilter.SHOW_TEXT),n;while((n=t.nextNode())){if(n.nodeValue.trim()==='Pick Up') n.nodeValue='Right wheel'}
    var ch=c.querySelector('.bdw-chip');var bc=b.querySelector('.bdw-chip');if(ch&&bc){ch.textContent=bc.textContent;ch.style.cssText=getComputedStyle(bc).cssText}
    b.parentNode.replaceChild(c,b);return 'ok'}
};
})();

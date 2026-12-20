/* Mi servo sketches (after build 316): one servo on port C or D of hub 01 / 03, as in the official app's Super
   controller (Steering setting: the servo it found, Rotation interval -100 to 100, Automatic correction). Drawn inside
   the real MK6 app (build 316 pages); what this file adds is marked NEW. Injected by tests/ui/shot_servo.py, never
   shipped in the APK. This file is the spec. */
(function(){
var CSS=[
'.sksv-new{display:inline-block;background:#ffc400;color:#111;font:700 9px/1 system-ui,sans-serif;padding:2px 4px;border-radius:6px;letter-spacing:.04em;margin-left:6px;vertical-align:middle}',
'.sksv-box{border-top:1px solid #2b303a;margin-top:10px;padding-top:10px}',
'.sksv-found{display:flex;align-items:center;gap:8px;border:1px solid #1D9E75;border-radius:14px;padding:8px 10px;margin:6px 0 8px;background:rgba(29,158,117,.08)}',
'.sksv-found i{width:10px;height:10px;border-radius:50%;background:#1D9E75;box-shadow:0 0 6px #1D9E75;flex:none}',
'.sksv-found b{font-size:14px}.sksv-found small{color:#8a93a0;font-size:12px;margin-left:auto;white-space:nowrap}',
'.sksv-rng{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin:4px 0 8px}',
'.sksv-rng span{border:1px solid #3a414d;border-radius:12px;padding:8px;text-align:center;font:600 14px var(--f-mono,monospace);background:#0f1217}',
'.sksv-rng em{font-style:normal;color:#8a93a0}',
'.sksv-sw{display:flex;align-items:center;gap:10px;margin:2px 0 8px;font-size:14px}.sksv-sw small{display:block;color:#8a93a0;font-size:12px}',
'.sksv-tg{margin-left:auto;width:46px;height:26px;border-radius:13px;background:#ffc400;position:relative;flex:none}.sksv-tg::after{content:"";position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#111}',
'.sksv-tst{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.sksv-tst .btn{min-height:40px}',
'.sksv-col .mic-hd{white-space:nowrap}',
'.sksv-sseg{display:flex;border:1px solid #3a414d;border-radius:12px;overflow:hidden;background:#0f1217;min-width:0}',
'.sksv-sseg span{flex:1;text-align:center;padding:5px 2px;font-size:12px;color:#aab2bf;white-space:nowrap;min-width:0}',
'.sksv-sseg span+span{border-left:1px solid #3a414d}.sksv-sseg span.on{background:#ffc400;color:#111;font-weight:700}.sksv-sseg span.off.on{background:#5b6474;color:#fff}',
'.sksv-tag{position:absolute;top:8px;right:10px}'
].join('\n');
function css(){if(document.getElementById('sksvCss')) return;var s=document.createElement('style');s.id='sksvCss';s.textContent=CSS;document.head.appendChild(s)}
function seg(opts,on){return '<div class="sksv-sseg">'+opts.map(function(o,i){return '<span class="'+(o==='Off'?'off':'')+(i===on?' on':'')+'">'+o+'</span>'}).join('')+'</div>'}
window.mk6SkSv={
  // 1 · Settings, Hubs, Mi box: the servo the hub found on C or D, its turn range and centring, a test
  box:function(){css();var bx=document.getElementById('miBox');if(!bx) return 'no box';
    var an=bx.querySelector('.mi-port');var d=document.createElement('div');d.className='sksv-box';d.id='sksvBox';
    d.innerHTML='<p class="mi-ph">Servo (port C or D)<i class="sksv-new">NEW</i></p>'+
      '<div class="sksv-found"><i></i><b>Steering motor 19</b><small>found on C or D</small></div>'+
      '<p class="mi-ph" style="font-weight:600">Turn range</p><div class="sksv-rng"><span>-100</span><em>to</em><span>100</span></div>'+
      '<div class="sksv-sw"><div>Back to centre when let go<small>Automatic correction in the official app</small></div><i class="sksv-tg"></i></div>'+
      '<div class="sksv-tst"><button class="btn" type="button">\u25c0 Left</button><button class="btn" type="button">Centre</button><button class="btn" type="button">Right \u25b6</button></div>';
    if(an) an.parentNode.insertBefore(d,an); else bx.appendChild(d);
    d.scrollIntoView({block:'start'});window.scrollBy(0,-70);
    [].forEach.call(document.querySelectorAll('*'),function(e){if(e.scrollHeight>e.clientHeight+4&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.contains(d)){e.scrollTop+=d.getBoundingClientRect().top-e.getBoundingClientRect().top-60}});
    return 'ok'},
  // 2 · Stick setting gets a Servo column: the car setting, left and right turn the servo, up and down drive A and B
  set:function(){css();var o=document.getElementById('micSet');if(!o) return 'no page';
    var g=o.querySelector('.mic-grid');g.style.gridTemplateColumns='auto 1fr 1fr 1fr';g.classList.add('sksv-col');
    var hd=g.querySelectorAll('.mic-hd');var sv=document.createElement('span');sv.className='mic-hd';sv.innerHTML='Servo<i class="sksv-new">NEW</i>';hd[1].parentNode.insertBefore(sv,hd[1].nextSibling);
    var car={u:['1','-1',2],d:['-1','1',2],l:['0','0',0],r:['0','0',1]};
    ['u','d','l','r'].forEach(function(k){[0,1].forEach(function(i){var sg=g.querySelector('.mic-seg[data-k="'+k+i+'"]');
        [].forEach.call(sg.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-v')===car[k][i]))});
        if(i===1){var t=document.createElement('div');t.innerHTML=seg(['Left','Right','Off'],car[k][2]);sg.parentNode.insertBefore(t.firstChild,sg.nextSibling)}})});
    var row=o.querySelector('.mic-row');var b=document.createElement('button');b.type='button';b.className='btn';b.innerHTML='Reset (car + servo)<i class="sksv-new">NEW</i>';row.insertBefore(b,row.children[1]);
    return 'ok'},
  // 3 · Mi Controller: the servo meter beside a narrower Turbo; it stands still here (a picture of the meter at 30 to the left)
  ctl:function(){css();var ws=[...document.querySelectorAll('#boardGrid > .bdw')];
    var sm=ws.filter(function(w){return /Servo 19/.test(w.textContent)})[0];if(!sm) return 'no servo meter';
    var c=sm.cloneNode(true);sm.parentNode.replaceChild(c,sm);
    var mv=c.querySelector('text.mv');var txt=[...c.querySelectorAll('text')].map(function(t){return (t.getAttribute('class')||'')+'='+t.textContent});
    [...c.querySelectorAll('text')].forEach(function(t){var v=t.textContent;if(t===mv) t.textContent='30\u00b0';else if(/[\u25b2\u25bc]/.test(v)) t.textContent='\u25c0 LEFT'});
    var ch=c.querySelector('.bdw-chip');if(ch){ch.textContent='C/D';ch.style.background='#5b4bd6';ch.style.borderColor='#5b4bd6';ch.style.color='#fff'}
    var nw=document.createElement('i');nw.className='sksv-new';nw.textContent='NEW';var h=c.querySelector('.bdw-h');if(h) h.appendChild(nw);
    [].forEach.call(document.querySelectorAll('#boardGrid .bdw-h span'),function(s){[].slice.call(s.childNodes).forEach(function(x){if(x.nodeType===3&&/^Left \/ right$/.test(x.nodeValue.trim())) x.nodeValue='Left / right \u00b7 Servo'})});
    return 'ok '+txt.join(' | ')}
};
})();

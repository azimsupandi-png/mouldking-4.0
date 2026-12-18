/* Build 292 sketches: the 10 LEGO hub suggestions drawn inside the real app.
   This file is the spec. The markup, words and CSS here are what move into app/src/main/js and index.html
   when Azim picks a suggestion; only the sample readings (6.4 V, -92 deg ...) are filled in here by hand.
   Injected by tests/ui/shot_b292.py, never shipped in the APK. */
(function(){
var CSS=
/* 1 hub warnings */
'.lg-al{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}'+
'.lg-alc{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 10px;border-radius:999px;border:1px solid #2c323c;background:#14181f;color:#8a93a0;font:700 12px var(--f-body)}'+
'.lg-alc i{width:8px;height:8px;border-radius:50%;background:rgba(150,160,175,.32)}'+
'.lg-alc.on{color:#ffd9a0;border-color:#EF9F27;background:rgba(239,159,39,.12)}.lg-alc.on i{background:#EF9F27;box-shadow:0 0 8px #EF9F27}'+
'.lg-alc.bad{color:#ffb4b3;border-color:#E24B4A;background:rgba(226,75,74,.12)}.lg-alc.bad i{background:#E24B4A;box-shadow:0 0 8px #E24B4A}'+
'.bar-banner.warn{background:#EF9F27;color:#1a1204}'+
/* 5 voltage, current, temperature */
'.lg-vi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0 2px}'+
'.lg-vi div{display:flex;flex-direction:column;gap:2px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:#101216;min-width:0}'+
'.lg-vi span{font-size:11px;color:#8a93a0;white-space:nowrap}.lg-vi b{font:800 15px var(--f-mono,monospace);color:#e8e8ea;white-space:nowrap}'+
'.lg-vi u{display:block;height:4px;border-radius:2px;background:rgba(150,160,175,.32);overflow:hidden;text-decoration:none}.lg-vi u i{display:block;height:100%;border-radius:2px;background:#1D9E75}'+
/* 2 soft start and stop, 10 brake / hold / coast */
'.hm-ramp,.hm-brk{border:1px solid var(--line);border-radius:12px;padding:10px;margin:4px 0;background:#101216}'+
'.hm-ramp svg{display:block;width:100%;height:auto;margin:4px 0 6px}'+
'.hm-ramp label{display:block;margin:6px 0}'+
'.hm-brk .seg{margin:6px 0 4px}.hm-brk .seg .btn{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:52px;padding:4px 2px;line-height:1.15}'+
'.hm-brk .seg .btn small{font-size:10.5px;font-weight:600;color:#8a93a0}.hm-brk .seg .btn[aria-pressed=true] small{color:#3a2c00}'+
'.hmh small,.hm-ramp .set-top small,.hm-brk .set-top small{font-weight:600;color:#8a93a0}'+
/* 3 find ends */
'.hm-fe{border:1px solid #EF9F27;border-radius:12px;padding:10px;margin:8px 0 4px;background:rgba(239,159,39,.06)}'+
'.hm-fe p{margin:0 0 6px;font-size:13px}.hm-fe p b{color:#ffd84a}'+
'.hm-fe svg{display:block;width:100%;height:auto}'+
'.hm-fe .row{display:flex;gap:8px;margin-top:8px}.hm-fe .row .btn{flex:1}'+
/* 4 centre kept */
'.hm-abs{margin:8px 0 2px}.hm-abs .seg{margin:6px 0 4px}.hm-abs .seg .btn{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:52px;padding:4px 2px;line-height:1.15}'+
'.hm-abs .seg .btn small{font-size:10.5px;font-weight:600;color:#8a93a0}.hm-abs .seg .btn[aria-pressed=true] small{color:#3a2c00}'+
'.hmpv em{font-style:normal;font-size:11px;color:#8a93a0;margin-left:6px}'+
/* 6 drive straight */
'.lg-hd{display:flex;align-items:center;gap:12px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:#101216;margin:6px 0}'+
'.lg-hd svg{flex:none;width:76px;height:76px}.lg-hd b{display:block;font-size:13px}.lg-hd small{display:block;font-size:12px;color:#8a93a0}'+
/* 7, 8 new parts in Hub wiring */
'.wr-grid .sk-ph{display:flex;align-items:center;justify-content:center;width:100%;height:40px;border:1.5px dashed #59606c;border-radius:8px;font:700 10px var(--f-body);color:#8a93a0;font-style:normal;line-height:1.1}'+
'.wr-grid button.sk-new{border-color:#1D9E75}'+
/* 9 track markers */
'.lg-mk{margin:8px 0 4px}.lg-mk .hst-h{margin:10px 0 4px}'+
'.lg-mkr{display:grid;grid-template-columns:22px .8fr 1.25fr 30px;align-items:center;gap:6px;margin:6px 0}'+
'.lg-mkr i{width:22px;height:22px;border-radius:6px;border:1px solid #3a3f48}'+
'.lg-mkr select{min-height:40px;border-radius:10px;padding:0 6px;min-width:0;width:100%}'+
'.lg-mkr button{min-height:36px;border-radius:10px;border:1px solid var(--line);background:transparent;color:#8a93a0;font:700 16px var(--f-body)}'+
'.lg-mk .btn.add{width:100%;margin-top:4px}';
function css(){if(document.getElementById('sk292css')) return;var s=document.createElement('style');s.id='sk292css';s.textContent=CSS;document.head.appendChild(s)}
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild}
function row(lbl,opts,val){return '<label class="hst-row"><span>'+lbl+'</span><select aria-label="'+lbl+'">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(String(o[0])===String(val)?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'}
function card(tag){return [].filter.call(document.querySelectorAll('article.ch'),function(a){return a.querySelector('.tag').textContent===tag})[0]}
function afterLabel(root,text,node){var l=[].filter.call(root.querySelectorAll('.adv-grid > label'),function(x){return x.textContent.indexOf(text)>=0})[0];l.parentNode.insertBefore(node,l.nextSibling)}
var SK={css:css};

/* 1 · hub warnings: the hub itself reports low voltage, high current, weak signal and over power (LWP3 hub alerts) */
SK.s1box=function(){css();var bx=document.getElementById('lgBox');
  [].forEach.call(bx.querySelectorAll('.lg-hub'),function(c,n){var t=c.querySelector('.lg-top');
    var a=el('<div class="lg-al" role="group" aria-label="Hub warnings"><span class="lg-alc'+(n?'':' on')+'"><i></i>Low voltage</span><span class="lg-alc"><i></i>High current</span><span class="lg-alc"><i></i>Weak signal</span><span class="lg-alc"><i></i>Over power</span></div>');
    t.parentNode.insertBefore(a,t.nextSibling)});
  var g=[].filter.call(bx.querySelectorAll('.hst-row'),function(r){return r.textContent.indexOf('Stuck motor guard')>=0})[0];
  var w=el('<div>'+row('When a hub warns',[['msg','Show a message'],['estop','Stop every motor (E-Stop)']],'msg')+'</div>').firstChild;g.parentNode.insertBefore(w,g.nextSibling);
  var nt=el('<p class="note">The hub sends these itself: low voltage (weak batteries), high current (a motor working too hard), weak signal and over power. A lit chip goes out when the hub says it is fine again.</p>');w.parentNode.insertBefore(nt,w.nextSibling)};
SK.s1drive=function(){css();var es=document.getElementById('esBanner');
  var b=el('<div class="bar-banner warn" role="alert">Hub 1 \u00b7 Technic Hub: low voltage. Change the batteries soon; the motors may get slower. Tap to hide.</div>');es.parentNode.insertBefore(b,es.nextSibling)};

/* 2 · soft start and stop done by the hub (LWP3 SetAccTime / SetDecTime), for LEGO motors that report speed */
SK.s2=function(tag){css();var a=card(tag);a.querySelector('details.adv').open=true;
  var n=el('<div class="hm-ramp"><span class="set-top"><span>Hub ramp <small>(smooth start &amp; stop, done by the LEGO hub)</small></span></span>'+
   '<svg viewBox="0 0 300 96" aria-hidden="true"><line x1="10" y1="76" x2="292" y2="76" stroke="#3a3f48"/><line x1="10" y1="8" x2="10" y2="76" stroke="#3a3f48"/>'+
   '<path d="M10 76 L40 76 L40 14 L250 14 L250 76 L292 76" fill="none" stroke="rgba(150,160,175,.45)" stroke-width="2" stroke-dasharray="5 4"/>'+
   '<path d="M10 76 L40 76 L100 14 L250 14 L290 76" fill="rgba(29,158,117,.14)" stroke="#1D9E75" stroke-width="3" stroke-linejoin="round"/>'+
   '<text x="70" y="91" fill="#1D9E75" font-size="11" font-weight="700" text-anchor="middle">0.6 s</text><text x="270" y="91" fill="#1D9E75" font-size="11" font-weight="700" text-anchor="middle">0.4 s</text>'+
   '<text x="146" y="30" fill="#e8e8ea" font-size="11" text-anchor="middle">stick held</text><text x="14" y="10" fill="#59606c" font-size="10">speed</text></svg>'+
   '<label><span class="set-top"><span>Speed up over</span><output>0.6 s</output></span><input type="range" min="0" max="3000" step="100" value="600"></label>'+
   '<label><span class="set-top"><span>Slow down over</span><output>0.4 s</output></span><input type="range" min="0" max="3000" step="100" value="400"></label>'+
   '<p class="note">Green: the motor with the hub ramp. Dashed: as it is now. 0 s = off. Acceleration smoothing above is done by the phone; the hub ramp is done in the hub, so it stays smooth even when Bluetooth is slow.</p></div>');
  afterLabel(a,'Acceleration smoothing',n);return a.querySelector('.adv-grid')};

/* 3 · find the servo's ends: turn slowly each way until the motor stalls, then set the ends and the centre */
SK.s3=function(tag){css();var a=card(tag);a.querySelector('details.adv').open=true;var pb=a.querySelector('.hmpb');
  var b=el('<button type="button" class="btn hfe">Find ends</button>');pb.appendChild(b);
  var f=el('<div class="hm-fe" role="status"><p><b>Found both ends.</b> \u2212 end \u221292\u00b0, + end +88\u00b0, centre \u22122\u00b0.</p>'+
   '<svg viewBox="0 0 300 54" aria-hidden="true"><rect x="10" y="20" width="280" height="10" rx="5" fill="rgba(150,160,175,.32)"/>'+
   '<rect x="22" y="20" width="258" height="10" rx="5" fill="#1D9E75"/><line x1="22" y1="12" x2="22" y2="38" stroke="#E24B4A" stroke-width="3"/><line x1="280" y1="12" x2="280" y2="38" stroke="#E24B4A" stroke-width="3"/>'+
   '<circle cx="149" cy="25" r="7" fill="#ffd84a" stroke="#14181f" stroke-width="2"/>'+
   '<text x="22" y="52" fill="#8a93a0" font-size="11" text-anchor="middle">\u221292\u00b0</text><text x="280" y="52" fill="#8a93a0" font-size="11" text-anchor="middle">+88\u00b0</text><text x="149" y="52" fill="#ffd84a" font-size="11" text-anchor="middle">centre \u22122\u00b0</text>'+
   '<text x="22" y="9" fill="#E24B4A" font-size="10" text-anchor="middle">stalled</text><text x="280" y="9" fill="#E24B4A" font-size="10" text-anchor="middle">stalled</text></svg>'+
   '<div class="row"><button type="button" class="btn primary">Use these</button><button type="button" class="btn">Try again</button></div>'+
   '<p class="note">The motor turned slowly at 30% power to the left until it stopped, then to the right. Nothing was saved yet.</p></div>');
  a.querySelector('.hmpos').appendChild(f);return a.querySelector('.hmlim')};

/* 4 · the centre stays after the hub restarts: L and XL motors know their own angle (absolute position) */
SK.s4=function(tag){css();var a=card(tag);a.querySelector('details.adv').open=true;
  var s=el('<div class="hm-abs"><span class="set-top"><span>Count the angle from</span></span><div class="seg" role="radiogroup" aria-label="Count the angle from">'+
   '<button type="button" class="btn" role="radio" aria-pressed="true">Motor\u2019s own mark <small>centre stays after restart</small></button>'+
   '<button type="button" class="btn" role="radio" aria-pressed="false">Where it is at connect <small>as now</small></button></div>'+
   '<p class="note">LEGO L and XL motors know their angle from the mark on the shaft, so the centre you set stays right after the hub is switched off. Motor M has no mark and keeps counting from where it is at connect.</p></div>');
  var set=a.querySelector('.hmset');set.appendChild(s);
  var pv=a.querySelector('.hmpN');pv.textContent='12\u00b0';pv.parentNode.appendChild(el('<em>from the mark</em>'));
  return a.querySelector('.hmbox')};

/* 5 · voltage, current and temperature read from the hub */
SK.s5=function(){css();var bx=document.getElementById('lgBox');
  [].forEach.call(bx.querySelectorAll('.lg-hub'),function(c,n){var t=c.querySelector('.lg-top');
    var v=n?['70%','8.12 V','0.12 A',4,'']:['78%','8.30 V','0.86 A',29,'31 \u00b0C'];
    var h='<div class="lg-vi"><div><span>Voltage</span><b>'+v[1]+'</b></div><div><span>Current</span><b>'+v[2]+'</b><u><i style="width:'+v[3]+'%"></i></u></div>'+(v[4]?'<div><span>Hub temp</span><b>'+v[4]+'</b></div>':'<div><span>Hub temp</span><b>\u2014</b></div>')+'</div>';
    t.parentNode.insertBefore(el(h),t.nextSibling)});
  var g=[].filter.call(bx.querySelectorAll('.lg-hub'),function(){return 1}).pop();
  g.parentNode.insertBefore(el('<p class="note">Current is for the whole hub, all motors together; the bar is full at 3 A. Only the Technic Hub reports its temperature.</p>'),g.nextSibling)};

/* 6 · drive straight: the Technic Hub's gyro keeps a tracked model on its heading */
SK.s6=function(){css();var bx=document.getElementById('lgBox');
  var tip=[].filter.call(bx.querySelectorAll('.hst-row'),function(r){return r.textContent.indexOf('Tip-over stop')>=0})[0];
  var h=el('<div><p class="hst-h">Drive straight (Technic Hub gyro)</p>'+
   row('Drive straight',[['0','Off'],['1','On']],'1')+
   row('Left track',[['0','A1 \u00b7 Left track'],['2','C1 \u00b7 Right track']],'0')+
   row('Right track',[['2','C1 \u00b7 Right track'],['0','A1 \u00b7 Left track']],'2')+
   row('Correction',[['1','Gentle'],['2','Normal'],['3','Strong']],'2')+
   '<div class="lg-hd"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#0c1a11" stroke="#2b303a" stroke-width="2"/>'+
   '<line x1="32" y1="5" x2="32" y2="14" stroke="#59606c" stroke-width="2"/><path d="M32 32 L32 8" stroke="#59606c" stroke-width="2" stroke-dasharray="3 3"/>'+
   '<path d="M32 32 L35.7 8.4" stroke="#ffd84a" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#ffd84a"/></svg>'+
   '<div><b>3\u00b0 right of the start</b><small>Correcting: right track a little faster</small></div></div>'+
   '<p class="note">Only while you push both tracks the same way. Turning with the sticks works as before, and the new heading becomes the one it holds.</p></div>');
  tip.parentNode.insertBefore(h,tip.nextSibling)};

/* 7 · train motor 88011 and lights 88005 as parts in Hub wiring (City hub) */
SK.s7=function(){css();var g=document.querySelector('#wrPanel .wr-grid');var bs=g.querySelectorAll('button');
  var n=[['LEGO Train motor','88011'],['LEGO Lights','88005']];
  [].forEach.call(bs,function(b,k){if(!n[k]) return;b.classList.add('sk-new');var im=b.querySelector('img,.wr-none');im.outerHTML='<i class="sk-ph">photo of<br>'+n[k][1]+'</i>';b.querySelector('b').textContent=n[k][0];b.querySelector('small').textContent=['Train','Lights'][k]});
  var pn=document.querySelector('#wrPanel .wr-pn');if(pn) pn.value='Train';
  return document.getElementById('wrPanel')};

/* 8 · SPIKE / angular motors and the Technic Small Hub */
SK.s8type=function(){css();var s=document.getElementById('hubT1');var o=document.createElement('option');o.value='26';o.text='LEGO Technic Small Hub';s.appendChild(o);if(window.mk6HubChips) window.mk6HubChips();
  return document.getElementById('hubC1')};
SK.s8wire=function(){css();var g=document.querySelector('#wrPanel .wr-grid');var b=g.querySelectorAll('button')[1];
  b.classList.add('sk-new');var im=b.querySelector('img,.wr-none');im.outerHTML='<i class="sk-ph">photo of<br>angular L</i>';b.querySelector('b').textContent='Angular motor L';
  return document.getElementById('wrPanel')};

/* 9 · colour markers on the track (Brickrail): a coloured tile under the sensor slows, stops or turns the model */
SK.s9=function(tag){css();var a=card(tag);var sb=a.querySelector('.ch-sen');
  var C=[['#1e6fd9','Blue'],['#f2c12e','Yellow'],['#d92c2c','Red']],A=[['wait','Wait 3 s, go'],['slow','Slow to 40%'],['rev','Reverse'],['stop','Stop'],['estop','E-Stop']];
  var rows=[['Blue','wait'],['Yellow','slow'],['Red','rev']].map(function(r,k){return '<div class="lg-mkr"><i style="background:'+C[k][0]+'"></i>'+
    '<select aria-label="Marker colour">'+C.map(function(c){return '<option'+(c[1]===r[0]?' selected':'')+'>'+c[1]+'</option>'}).join('')+'</select>'+
    '<select aria-label="Marker action">'+A.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===r[1]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select><button type="button" aria-label="Remove marker">\u00d7</button></div>'}).join('');
  var m=el('<div class="lg-mk"><p class="hst-h">Track markers</p>'+rows+'<button type="button" class="btn add">+ Add a marker</button>'+
   '<p class="note">Put a coloured tile between the rails and point the sensor down. The model does this once each time it passes over the tile.</p></div>');
  sb.appendChild(m);return sb};

/* 10 · what the motor does when you let go: brake, hold its place, or coast (LWP3 end state) */
SK.s10=function(tag){css();var a=card(tag);a.querySelector('details.adv').open=true;
  var n=el('<div class="hm-brk"><span class="set-top"><span>When you let go <small>(LEGO motor)</small></span></span><div class="seg" role="radiogroup" aria-label="When you let go">'+
   '<button type="button" class="btn" role="radio" aria-pressed="false">Brake <small>stops at once</small></button>'+
   '<button type="button" class="btn" role="radio" aria-pressed="true">Hold <small>keeps its place</small></button>'+
   '<button type="button" class="btn" role="radio" aria-pressed="false">Coast <small>rolls to a stop</small></button></div>'+
   '<p class="note">Hold keeps a raised arm from sinking, but uses battery while it holds. Coast is gentle on gears for wheels.</p></div>');
  afterLabel(a,'Acceleration smoothing',n);return a.querySelector('.adv-grid')};
window.SK292=SK})();

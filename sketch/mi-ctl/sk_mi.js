/* Mi Robot Builder controller sketches (after build 315): the official app's Controller, Controller setting and
   Gyrostabilizer screens (Azim's video, Dec 20), drawn inside the real MK6 app. The joysticks, meters and Turbo are the
   app's own widgets (seeded by tests/ui/shot_mi.py); what this file adds is marked "New". This file is the spec.
   Injected by tests/ui/shot_mi.py, never shipped in the APK. */
(function(){
var CSS=[
'.skmi-ib{width:44px;height:44px;border-radius:50%;border:2px solid #3a414d;background:radial-gradient(circle at 50% 35%,#2a303b,#14181f);color:#e8e8ea;display:inline-flex;align-items:center;justify-content:center;margin-left:8px;position:relative;box-shadow:0 2px 6px rgba(0,0,0,.5)}',
'.skmi-ib svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
'.skmi-ib.on{border-color:#ffc400;color:#ffc400;box-shadow:0 0 10px rgba(255,196,0,.45)}',
'.skmi-new{position:absolute;top:-7px;right:-10px;background:#ffc400;color:#111;font:700 9px/1 system-ui,sans-serif;padding:2px 4px;border-radius:6px;letter-spacing:.04em}',
'.skmi-rot{position:absolute;right:10px;bottom:10px;width:38px;height:38px;border-radius:50%;border:2px solid #ffc400;background:#14181f;color:#ffc400;display:flex;align-items:center;justify-content:center;z-index:5;box-shadow:0 0 8px rgba(255,196,0,.35)}',
'.skmi-rot svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
'.skmi-ov{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#0d1014 repeating-linear-gradient(45deg,#11151a 0 6px,#0d1014 6px 12px);overflow:auto;padding:10px 14px 14px;box-sizing:border-box;color:#e8e8ea;font-family:system-ui,sans-serif}',
'.skmi-h{display:flex;align-items:center;gap:10px;margin:0 0 6px}','.skmi-h .skmi-new{position:static;font-size:10px}',
'.skmi-h b{color:#ffc400;text-transform:uppercase;letter-spacing:.06em;font-size:15px;border-left:4px solid #ffc400;padding-left:8px}',
'.skmi-h small{color:#8a93a0;font-size:12px;flex:1;min-width:0}',
'.skmi-card{border-radius:22px;padding:3px;background:linear-gradient(145deg,#e6e9ef,#6b7280 40%,#2b303a 70%,#9aa3b0)}',
'.skmi-in{border-radius:19px;background:linear-gradient(180deg,#1d222b,#12151b);padding:6px 12px 8px}',
'.skmi-grid{display:grid;grid-template-columns:auto 1fr 1fr;gap:5px 10px;align-items:center}',
'.skmi-grid .hd{color:#8a93a0;font-size:12px;font-weight:600;text-align:center}',
'.skmi-dir{display:flex;align-items:center;gap:6px;color:#e8e8ea;font-weight:600;font-size:14px;white-space:nowrap}',
'.skmi-dir svg{width:18px;height:18px;fill:#ffd84a}',
'.skmi-seg{display:flex;border:1px solid #3a414d;border-radius:12px;overflow:hidden;background:#0f1217;min-width:0}',
'.skmi-seg span{flex:1;text-align:center;padding:5px 2px;font-size:12px;color:#aab2bf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
'.skmi-seg span+span{border-left:1px solid #3a414d}',
'.skmi-seg span.on{background:#ffc400;color:#111;font-weight:700}',
'.skmi-seg span.off.on{background:#5b6474;color:#fff}',
'.skmi-row{display:flex;gap:10px;margin-top:8px;flex-wrap:wrap}',
'.skmi-btn{flex:1;min-width:120px;border-radius:14px;border:1px solid #3a414d;background:#1a1f27;color:#e8e8ea;padding:8px;text-align:center;font-weight:600;font-size:13px}',
'.skmi-btn.pri{background:#ffc400;color:#111;border-color:#ffc400}',
'.skmi-note{color:#8a93a0;font-size:12px;margin:8px 2px 0;line-height:1.35}',
'.skmi-tilt{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap}',
'.skmi-side{display:flex;flex-direction:column;gap:8px;min-width:120px}',
'.skmi-val{border-radius:14px;background:#12151b;border:1px solid #2b303a;padding:8px 10px;text-align:center}',
'.skmi-val i{display:block;font-style:normal;color:#8a93a0;font-size:11px;font-weight:600}',
'.skmi-val b{display:block;color:#e8e8ea;font-size:24px;font-weight:800}',
'.skmi-val b.y{color:#ffd84a}'
].join('\n');
function css(){if(document.getElementById('skmiCss')) return;var s=document.createElement('style');s.id='skmiCss';s.textContent=CSS;document.head.appendChild(s)}
var I={
 sl:'<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
 tilt:'<rect x="7" y="3" width="10" height="18" rx="2" transform="rotate(-20 12 12)"/><path d="M3 18a9 9 0 0 1 2-7"/><path d="M21 6a9 9 0 0 1-2 7"/>',
 rot:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
 pad:'<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>'
};
function svg(p){return '<svg viewBox="0 0 24 24">'+p+'</svg>'}
function arrow(d){var r={up:0,right:90,down:180,left:270}[d];return '<svg viewBox="0 0 20 20"><path transform="rotate('+r+' 10 10)" d="M10 3 17 14H3z"/></svg>'}
// New: two round buttons in the top bar (Stick setting, Tilt drive), next to the record button
function topButtons(active){
  var bar=document.querySelector('.v2-top')||document.querySelector('header');if(!bar) return;
  var rec=[...bar.querySelectorAll('button')].filter(function(b){var r=b.getBoundingClientRect();return r.width>20&&r.left>innerWidth*0.15&&r.right<innerWidth*0.75})[0];
  var br=bar.getBoundingClientRect(),rr=rec?rec.getBoundingClientRect():{right:innerWidth*0.4,top:br.top,height:br.height};
  var box=document.createElement('span');box.style.cssText='position:fixed;z-index:60;display:flex;align-items:center;left:'+(rr.right+4)+'px;top:'+(rr.top+rr.height/2-22)+'px';
  // upright phone: the top bar is full, so the two buttons sit in the board's own header, left of its lock
  if(innerHeight>innerWidth){var lk=document.getElementById('bdLock');if(lk){var lr=lk.getBoundingClientRect();box.style.left=(lr.left-112)+'px';box.style.top=(lr.top+lr.height/2-22)+'px'}}
  [['sl','Stick setting'],['tilt','Tilt drive']].forEach(function(x){
    var b=document.createElement('span');b.className='skmi-ib'+(active===x[0]?' on':'');b.title=x[1];b.innerHTML=svg(I[x[0]])+'<i class="skmi-new">NEW</i>';box.appendChild(b)});
  document.body.appendChild(box);
}
// New: a rotate button on each stick (turns it from up/down to left/right, as "Left controller rotated"), and each
// stick drawn with only its own two arrows and a slot (the app's axis lock already moves the knob this way)
function rotButtons(){
  var names=['Up / down','Left / right'];
  document.querySelectorAll('.padw').forEach(function(w,i){
    if(getComputedStyle(w).position==='static') w.style.position='relative';
    var b=document.createElement('span');b.className='skmi-rot';b.innerHTML=svg(I.rot);w.appendChild(b);
    replText(w,'Left wheel / Right wheel',names[i]);
    var pad=w.querySelector('.pad');if(!pad) return;
    var v=i===0,o=document.createElementNS('http://www.w3.org/2000/svg','svg');o.setAttribute('viewBox','0 0 100 100');
    o.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
    o.innerHTML=(v?'<rect x="43" y="16" width="14" height="68" rx="7"':'<rect x="16" y="43" width="68" height="14" rx="7"')+' fill="rgba(255,196,0,.10)" stroke="rgba(255,196,0,.45)" stroke-width="1"/>'+'';
    pad.insertBefore(o,pad.firstChild);
    // keep only this stick's two arrows: the pad draws four as background layers (up, down, left, right)
    var cs=getComputedStyle(pad),im=cs.backgroundImage.split(/,\s*(?=url\()/),po=cs.backgroundPosition.split(','),sz=cs.backgroundSize.split(','),rp=cs.backgroundRepeat.split(',');
    if(im.length>=4){var keep=v?[0,1]:[2,3],pick=function(a){return keep.map(function(k){return (a[k]||a[0]).trim()}).concat(a.slice(4).map(function(x){return x.trim()})).join(', ')};
      pad.style.backgroundImage=pick(im);pad.style.backgroundPosition=pick(po);pad.style.backgroundSize=pick(sz);pad.style.backgroundRepeat=pick(rp)}
  });
  document.querySelectorAll('.bdw').forEach(function(w){if(w.querySelector('.turbo')) replText(w,'Left wheel','Speed \u00b7 A+B')});
}
function replText(root,from,to){var t=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n;while((n=t.nextNode())){if(n.nodeValue.trim()===from){n.nodeValue=n.nodeValue.replace(from,to);return}}}
function overlay(){
  var top=document.querySelector('.v2-top');var t=top?top.getBoundingClientRect().bottom:64;
  var o=document.createElement('div');o.className='skmi-ov';o.style.top=t+'px';document.body.appendChild(o);return o
}
var DEF={up:['f','r'],down:['r','f'],left:['r','r'],right:['f','f']};
function seg(v){return '<div class="skmi-seg"><span class="'+(v==='f'?'on':'')+'">Forward</span><span class="'+(v==='r'?'on':'')+'">Reverse</span><span class="off'+(v==='o'?' on':'')+'">Off</span></div>'}
window.mk6SkMi={
  ctl:function(){css();topButtons('pad');rotButtons()},
  set:function(){css();topButtons('sl');var o=overlay();
    var h='<div class="skmi-h"><b>Stick setting</b><i class="skmi-new">NEW</i><small>Mibot · what each stick direction does to motor A and B</small></div>'+
      '<div class="skmi-card"><div class="skmi-in"><div class="skmi-grid"><span></span><span class="hd">Motor A</span><span class="hd">Motor B</span>';
    ['up','down','left','right'].forEach(function(d){h+='<span class="skmi-dir">'+arrow(d)+d.charAt(0).toUpperCase()+d.slice(1)+'</span>'+seg(DEF[d][0])+seg(DEF[d][1])});
    h+='</div></div></div><div class="skmi-row"><span class="skmi-btn">Reset (Rover)</span><span class="skmi-btn pri">Done</span></div>'+'';
    o.innerHTML=h},
  tilt:function(){css();topButtons('tilt');var o=overlay();
    var top0=document.querySelector('.v2-top'),ht=Math.max(150,Math.min(230,innerHeight-(top0?top0.getBoundingClientRect().bottom:64)-62)),R=118,cx=130,cy=130,bx=cx+52,by=cy+38;
    var s='<svg viewBox="0 0 260 260" width="'+ht+'" height="'+ht+'"><defs><radialGradient id="skB" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc400"/><stop offset="1" stop-color="#b37f00"/></radialGradient>'+
      '<linearGradient id="skM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset=".4" stop-color="#6b7280"/><stop offset=".7" stop-color="#2b303a"/><stop offset="1" stop-color="#9aa3b0"/></linearGradient>'+
      '<filter id="skG"><feGaussianBlur stdDeviation="5"/></filter></defs>'+
      '<circle cx="'+cx+'" cy="'+cy+'" r="'+(R+8)+'" fill="url(#skM)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R+3)+'" fill="#0f1217"/>'+
      [0.33,0.66,1].map(function(k){return '<circle cx="'+cx+'" cy="'+cy+'" r="'+(R*k)+'" fill="none" stroke="rgba(150,160,175,.32)" stroke-width="1.5"/>'}).join('')+
      '<line x1="'+(cx-R)+'" y1="'+cy+'" x2="'+(cx+R)+'" y2="'+cy+'" stroke="rgba(150,160,175,.32)"/><line x1="'+cx+'" y1="'+(cy-R)+'" x2="'+cx+'" y2="'+(cy+R)+'" stroke="rgba(150,160,175,.32)"/>'+
      '<circle cx="'+cx+'" cy="'+cy+'" r="'+(R*0.12)+'" fill="none" stroke="#1D9E75" stroke-width="2"/>'+
      '<path d="M'+cx+' '+cy+' L'+(cx+R*0.95)+' '+(cy+R*0.1)+' A'+(R*0.95)+' '+(R*0.95)+' 0 0 1 '+(cx+R*0.45)+' '+(cy+R*0.84)+' Z" fill="rgba(255,196,0,.13)"/>'+
      '<circle cx="'+bx+'" cy="'+by+'" r="22" fill="#ffc400" opacity=".55" filter="url(#skG)"/><circle cx="'+bx+'" cy="'+by+'" r="17" fill="url(#skB)" stroke="#7a5800"/>'+
      '<text x="'+cx+'" y="'+(cy-R+20)+'" text-anchor="middle" font-size="12" fill="#8a93a0">forward</text><text x="'+cx+'" y="'+(cy+R-10)+'" text-anchor="middle" font-size="12" fill="#8a93a0">back</text></svg>';
    o.innerHTML='<div class="skmi-h"><b>Tilt drive</b><i class="skmi-new">NEW</i><small>Mibot · tilt the phone to drive. Hold it flat to stop.</small></div>'+
      '<div class="skmi-tilt"><div class="skmi-side"><div class="skmi-val"><i>MOTOR A</i><b class="y">+62%</b></div><div class="skmi-val"><i>MOTOR B</i><b class="y">+31%</b></div></div>'+s+
      '<div class="skmi-side"><div class="skmi-val"><i>FORWARD TILT</i><b>14\u00b0</b></div><div class="skmi-val"><i>SIDE TILT</i><b>11\u00b0</b></div><span class="skmi-btn">Set flat here</span></div></div>'}
};
})();

/* Build 280 widgets, pro style: 11 sketches drawn inside the real app page (build 294 index.html + app.js).
   Sketches only (Azim, Dec 18: "buat semula lakaran 11 widget tersebut gaya pro"). Nothing here is in the APK.
   The sample readings are filled in by hand. Icons are Lucide (icons.js, from lucide-static). Injected by tests/ui/shot_s280pro.py. */
(function(){
var CSS=
'.pxp{width:390px;box-sizing:border-box;padding:14px 16px 16px;background:#0d1014 repeating-linear-gradient(45deg,#11151a 0 6px,#0d1014 6px 12px);font-family:var(--f-body);color:#e6e9ec;line-height:1.35}'+
'.pxp *{box-sizing:border-box}'+
'.pxh{display:flex;align-items:center;gap:9px;margin:2px 2px 12px;font:800 12.5px var(--f-body);letter-spacing:.14em;text-transform:uppercase;color:#c9ced6}'+
'.pxh:before{content:"";width:4px;height:15px;border-radius:2px;background:#ffc400;box-shadow:0 0 10px rgba(255,196,0,.7)}'+
'.pxh em{margin-left:auto;font-style:normal;font-weight:700;letter-spacing:.06em;color:#ffd84a}'+
'.pxc{border-radius:24px;padding:1.5px;background:linear-gradient(145deg,#e6e9ef,#6b7280 40%,#2b303a 70%,#9aa3b0);box-shadow:0 16px 36px rgba(0,0,0,.6),0 2px 4px rgba(0,0,0,.5);margin-bottom:12px}'+
'.pxi{border-radius:22.5px;background:radial-gradient(120% 70% at 50% -12%,rgba(255,255,255,.075),transparent 60%),linear-gradient(180deg,#1f242c,#12151b);padding:14px;position:relative;overflow:hidden}'+
'.pxi:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 1px 0 rgba(255,255,255,.09),inset 0 -1px 0 rgba(0,0,0,.55);pointer-events:none}'+
'.pxt{display:flex;align-items:center;gap:10px;margin-bottom:12px}'+
'.pxt .ti{font:700 15px var(--f-body);color:#f0f2f4}.pxt .sb{font:500 12px var(--f-body);color:#8a93a0;margin-top:1px}'+
'.pxt .rt{margin-left:auto}'+
'.ic{display:inline-block;width:18px;height:18px;flex:none}.ic svg{width:100%;height:100%;display:block}'+
'.ib{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(180deg,#2a3039,#181c22);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 0 0 1px #2c323c;color:#ffd84a;flex:none}'+
'.ib.r{color:#ff8a89;background:linear-gradient(180deg,#3a1c1d,#221314);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 0 0 1px rgba(226,75,74,.5)}'+
'.ib.g{color:#5fd3aa;background:linear-gradient(180deg,#173029,#111d19);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 0 0 1px rgba(29,158,117,.5)}'+
'.ib.a{color:#ffc56b;background:linear-gradient(180deg,#352710,#21180b);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 0 0 1px rgba(239,159,39,.5)}'+
'.chip{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:999px;font:700 11.5px var(--f-body);border:1px solid #2f3540;background:#14181f;color:#aab1bb;white-space:nowrap}'+
'.chip .ic{width:13px;height:13px}'+
'.chip.g{color:#7fe0bd;border-color:rgba(29,158,117,.65);background:rgba(29,158,117,.13)}'+
'.chip.a{color:#ffcf85;border-color:rgba(239,159,39,.65);background:rgba(239,159,39,.13)}'+
'.chip.r{color:#ffa3a2;border-color:rgba(226,75,74,.7);background:rgba(226,75,74,.14)}'+
'.chip.y{color:#ffd84a;border-color:rgba(255,196,0,.6);background:rgba(255,196,0,.1)}'+
'.mono{font-family:var(--f-mono)}'+
'.lbl{font:700 10.5px var(--f-body);letter-spacing:.13em;text-transform:uppercase;color:#7d8694}'+
'.kvr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}'+
'.kv{padding:8px 10px 9px;border-radius:13px;background:linear-gradient(180deg,#0e1115,#13161b);box-shadow:inset 0 0 0 1px #242a33,inset 0 2px 5px rgba(0,0,0,.5);min-width:0}'+
'.kv span{display:block;font:700 10px var(--f-body);letter-spacing:.11em;text-transform:uppercase;color:#7d8694;white-space:nowrap}'+
'.kv b{display:block;margin-top:3px;font:700 17px var(--f-mono);color:#eef0f2;white-space:nowrap}.kv b small{font-size:11px;color:#8a93a0;margin-left:2px}'+
'.kv b.r{color:#ff7b7a}.kv b.g{color:#5fd3aa}.kv b.y{color:#ffd84a}.kv b.a{color:#ffc56b}'+
'.btns{display:flex;gap:10px;margin-top:14px}'+
'.bp,.bg{flex:1;height:46px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font:800 14px var(--f-body);white-space:nowrap}'+
'.bp{background:linear-gradient(180deg,#ffe066,#ffc400 55%,#e3a900);color:#1a1300;box-shadow:0 0 0 1px rgba(0,0,0,.45),0 8px 18px rgba(255,196,0,.22),inset 0 1px 0 rgba(255,255,255,.65)}'+
'.bg{background:linear-gradient(180deg,#232830,#171a20);color:#e6e9ec;box-shadow:0 0 0 1px #363d48,inset 0 1px 0 rgba(255,255,255,.07)}'+
'.ban{display:flex;align-items:center;gap:10px;margin-top:12px;padding:10px 12px;border-radius:14px;font:600 12.5px/1.35 var(--f-body)}'+
'.ban b{display:block;font-weight:800;font-size:13px}'+
'.ban.r{background:linear-gradient(180deg,rgba(226,75,74,.2),rgba(226,75,74,.08));box-shadow:inset 0 0 0 1px rgba(226,75,74,.55);color:#ffc9c8}'+
'.ban.a{background:linear-gradient(180deg,rgba(239,159,39,.2),rgba(239,159,39,.07));box-shadow:inset 0 0 0 1px rgba(239,159,39,.55);color:#ffe2b8}'+
'.ban.g{background:linear-gradient(180deg,rgba(29,158,117,.2),rgba(29,158,117,.07));box-shadow:inset 0 0 0 1px rgba(29,158,117,.55);color:#c4f1e0}'+
'.ban .ic{width:20px;height:20px}'+
'.well{border-radius:16px;background:radial-gradient(90% 70% at 50% 0%,#1b2027,#0b0d10);box-shadow:inset 0 2px 8px rgba(0,0,0,.7),inset 0 0 0 1px #232831}'+
'.pxn{font:500 12px/1.45 var(--f-body);color:#8a93a0;margin:10px 2px 0}'+
'.seg2{display:flex;padding:3px;border-radius:14px;background:#0c0e12;box-shadow:inset 0 0 0 1px #262c35,inset 0 2px 5px rgba(0,0,0,.6);gap:3px}'+
'.seg2 i{flex:1;font-style:normal;text-align:center;padding:8px 2px 7px;border-radius:11px;font:700 12.5px var(--f-body);color:#8a93a0;line-height:1.2}'+
'.seg2 i small{display:block;font:600 10.5px var(--f-mono);color:#636b78;margin-top:1px}'+
'.seg2 i.on{background:linear-gradient(180deg,rgba(255,196,0,.22),rgba(255,196,0,.08));color:#ffd84a;box-shadow:inset 0 0 0 1px rgba(255,196,0,.7),0 0 14px rgba(255,196,0,.15)}'+
'.seg2 i.on small{color:#e7c24a}'+
'svg text{font-family:var(--f-mono)}'+
/* 2 wiring */
'.wz{position:relative;height:330px}.wz>img{position:absolute;left:73px;top:92px;width:180px;z-index:1;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}'+
'.wz>svg{position:absolute;left:0;top:0;width:326px;height:330px}.wz .wzc{z-index:0}.wz .wzd{z-index:2}'+
'.wt{position:absolute;width:156px;height:74px;border-radius:16px;padding:9px 10px;display:flex;align-items:center;gap:9px;z-index:3;background:linear-gradient(180deg,#232831,#15181d);box-shadow:0 0 0 1px #343b46,0 8px 18px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.07)}'+
'.wt.e{background:transparent;box-shadow:none;border:1.5px dashed #3a414c}'+
'.wt .pl{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font:800 14px var(--f-body);color:#1a1300;background:linear-gradient(180deg,#ffe066,#e3a900);box-shadow:0 0 10px rgba(255,196,0,.35);flex:none}'+
'.wt.e .pl{background:#2a2f37;color:#7d8694;box-shadow:none}'+
'.wt .mp{width:44px;height:36px;object-fit:contain;flex:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))}'+
'.wt b{display:block;font:700 13px var(--f-body);color:#eef0f2;white-space:nowrap}.wt small{display:flex;align-items:center;gap:3px;font:700 11px var(--f-body);color:#5fd3aa}.wt small .ic{width:12px;height:12px}'+
'.wt.e b{color:#7d8694}.wt.e small{color:#636b78}'+
/* 5 button jobs */
'.jl{display:flex;flex-direction:column;gap:7px;margin-top:12px}'+
'.jr{display:flex;align-items:center;gap:11px;padding:8px 11px;border-radius:15px;background:linear-gradient(180deg,#1b1f26,#14171c);box-shadow:0 0 0 1px #2a3039}'+
'.jr b{display:block;font:700 13.5px var(--f-body);color:#eef0f2}.jr small{display:block;font:500 11.5px var(--f-body);color:#8a93a0}'+
'.jr .rd{margin-left:auto;width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 2px #3d4450;flex:none}'+
'.jr.on{background:linear-gradient(180deg,rgba(255,196,0,.13),rgba(255,196,0,.04));box-shadow:0 0 0 1.5px rgba(255,196,0,.75),0 0 16px rgba(255,196,0,.12)}'+
'.jr.on .rd{box-shadow:inset 0 0 0 2px #ffc400;background:radial-gradient(circle,#ffd84a 0 5px,transparent 6px)}'+
'.jr .ib{width:34px;height:34px;border-radius:10px}'+
'.hb{position:relative;width:200px;margin:2px auto 0}.hb img{display:block;width:200px;filter:drop-shadow(0 10px 14px rgba(0,0,0,.6))}'+
'.hb svg{position:absolute;left:0;top:0;width:200px;height:168px;overflow:visible}'+
/* 8 rename */
'.nf{display:flex;align-items:center;gap:8px;height:54px;padding:0 14px;border-radius:15px;background:#0b0d10;box-shadow:inset 0 0 0 1.5px #ffc400,0 0 18px rgba(255,196,0,.14),inset 0 2px 6px rgba(0,0,0,.6);font:700 18px var(--f-body);color:#f3f4f6}'+
'.nf .cr{width:2px;height:24px;background:#ffd84a;box-shadow:0 0 6px #ffd84a}.nf .ct{margin-left:auto;font:700 12px var(--f-mono);color:#8a93a0}'+
'.nb{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}'+
/* 9 remote */
'.rm{display:flex;gap:12px;align-items:center}.rm svg{flex:none}'+
'.ml{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}'+
'.mr{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:12px;background:#11141a;box-shadow:inset 0 0 0 1px #262c35;font:600 12px var(--f-body);color:#c9ced6;white-space:nowrap}'+
'.mr .k{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;font:800 14px var(--f-mono);flex:none}'+
'.mr .k.p{background:#3a3f47;color:#fff}.mr .k.s{background:#d6403a;color:#fff;font-size:10px}.mr .k.gr{background:#1fae58;color:#fff;font-size:10px}'+
'.mr .ar{color:#5a626e}.mr .to{margin-left:auto;display:flex;align-items:center;gap:5px}'+
'.mr .tq{display:inline-grid;place-items:center;min-width:24px;height:20px;padding:0 5px;border-radius:6px;font:800 11px var(--f-body);color:#1a1300;background:linear-gradient(180deg,#ffe066,#e3a900)}'+
'.mr .tq.r{background:#E24B4A;color:#fff}';

function ic(n,c){return '<span class="ic'+(c?' '+c:'')+'">'+IC[n]+'</span>'}
function card(inner){return '<div class="pxc"><div class="pxi">'+inner+'</div></div>'}
function page(n,title,right,body){return '<div class="pxp" id="sk'+n+'"><div class="pxh">'+n+' · '+title+(right?'<em>'+right+'</em>':'')+'</div>'+body+'</div>'}
function P(cx,cy,a,r){var t=a*Math.PI/180;return [+(cx+r*Math.sin(t)).toFixed(2),+(cy-r*Math.cos(t)).toFixed(2)]}
function arc(cx,cy,r,a0,a1){var p=P(cx,cy,a0,r),q=P(cx,cy,a1,r);return 'M'+p[0]+' '+p[1]+'A'+r+' '+r+' 0 '+((a1-a0)>180?1:0)+' 1 '+q[0]+' '+q[1]}
function led(f){return f<.55?'#1D9E75':f<.8?'#EF9F27':'#E24B4A'}
var DEFS='<defs>'+
 '<filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
 '<filter id="gl2" filterUnits="userSpaceOnUse" x="-40" y="-40" width="420" height="420"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
 '<linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f3f6"/><stop offset=".35" stop-color="#8a919c"/><stop offset=".65" stop-color="#2b303a"/><stop offset="1" stop-color="#a7afba"/></linearGradient>'+
 '<radialGradient id="fc" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#262c35"/><stop offset=".7" stop-color="#12151a"/><stop offset="1" stop-color="#0a0c0f"/></radialGradient>'+
 '<radialGradient id="kn" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#5a6376"/><stop offset=".55" stop-color="#2a303b"/><stop offset="1" stop-color="#14181f"/></radialGradient>'+
 '<linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6a"/><stop offset="1" stop-color="#b8302f"/></linearGradient>'+
 '<linearGradient id="ay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc400" stop-opacity=".35"/><stop offset="1" stop-color="#ffc400" stop-opacity="0"/></linearGradient>'+
 '<linearGradient id="aa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EF9F27" stop-opacity=".45"/><stop offset="1" stop-color="#EF9F27" stop-opacity=".03"/></linearGradient>'+
 '<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D9E75" stop-opacity=".4"/><stop offset="1" stop-color="#1D9E75" stop-opacity="0"/></linearGradient>'+
 '<radialGradient id="bub" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff3b0" stop-opacity=".75"/><stop offset="1" stop-color="#ffc400" stop-opacity=".25"/></radialGradient>'+
 '<linearGradient id="tr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc400" stop-opacity="0"/><stop offset="1" stop-color="#ffc400" stop-opacity=".9"/></linearGradient>'+
 '<linearGradient id="rmb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f3f5"/><stop offset=".6" stop-color="#c9cdd3"/><stop offset="1" stop-color="#9aa0a9"/></linearGradient>'+
 '</defs>';
function grid(x0,y0,x1,y1,nx,ny){var s='';for(var i=0;i<=nx;i++){var x=(x0+(x1-x0)*i/nx).toFixed(1);s+='<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+y1+'" stroke="#222831" stroke-width="1"/>'}
  for(var j=0;j<=ny;j++){var y=(y0+(y1-y0)*j/ny).toFixed(1);s+='<line x1="'+x0+'" y1="'+y+'" x2="'+x1+'" y2="'+y+'" stroke="#222831" stroke-width="1"/>'}return s}
function poly(pts){return pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}).join('')}

var S={};

/* 1 · hub battery: top bar + Home hub card */
S[1]=function(){
  var cells='',fill=1.5;for(var i=0;i<10;i++){var x=12+i*28;cells+='<rect x="'+x+'" y="14" width="25" height="46" rx="5" fill="rgba(150,160,175,.13)"/>';
    var w=Math.max(0,Math.min(1,fill-i))*25;if(w>0) cells+='<rect x="'+x+'" y="14" width="'+w+'" height="46" rx="5" fill="url(#cr)" filter="url(#gl)"/>'}
  var top='<div class="pxc" style="border-radius:22px"><div class="pxi" style="border-radius:20.5px;padding:9px 12px;display:flex;align-items:center;gap:10px">'+
    '<svg width="40" height="40" viewBox="0 0 40 40">'+DEFS+'<circle cx="20" cy="20" r="16" fill="none" stroke="rgba(150,160,175,.25)" stroke-width="4"/><path d="'+arc(20,20,16,0,54)+'" fill="none" stroke="#E24B4A" stroke-width="4" stroke-linecap="round" filter="url(#gl)"/><text x="20" y="24.5" text-anchor="middle" font-size="11" font-weight="800" fill="#ff8a89">15</text></svg>'+
    '<div><div style="font:700 14px var(--f-body);color:#f0f2f4">Technic Hub</div><div style="font:600 11.5px var(--f-body);color:#5fd3aa">Connected</div></div>'+
    '<div style="margin-left:auto;display:flex;gap:6px"><span class="chip">'+ic('smartphone')+'84%</span><span class="chip r">'+ic('battery-low')+'15%</span></div></div></div>';
  var hub=card('<div class="pxt"><div class="ib r">'+ic('battery-warning')+'</div><div><div class="ti">Hub 1 · Technic Hub</div><div class="sb">Battery from the hub itself</div></div><span class="chip r rt">Low</span></div>'+
    '<div style="display:flex;align-items:flex-end;gap:12px;margin:2px 2px 10px"><div class="mono" style="font:800 46px/0.9 var(--f-mono);color:#ff7b7a;text-shadow:0 0 18px rgba(226,75,74,.45)">15<span style="font-size:22px">%</span></div>'+
    '<div style="padding-bottom:3px"><div class="lbl">Time left</div><div class="mono" style="font:700 16px var(--f-mono);color:#eef0f2">≈ 6 min</div></div></div>'+
    '<svg width="326" height="96" viewBox="0 0 326 96">'+DEFS+
      '<rect x="2" y="4" width="300" height="66" rx="15" fill="#0b0d10" stroke="url(#mt)" stroke-width="2.5"/><rect x="304" y="24" width="12" height="26" rx="4" fill="url(#mt)"/>'+cells+
      '<line x1="66.5" y1="2" x2="66.5" y2="72" stroke="#ffd84a" stroke-width="1.5" stroke-dasharray="3 3"/>'+
      '<path d="M66.5 76l-5 8h10z" fill="#ffd84a"/><text x="76" y="88" font-size="11" fill="#ffd84a" font-weight="700">Alert at 20%</text>'+
      '<text x="300" y="88" text-anchor="end" font-size="11" fill="#7d8694">100%</text><text x="4" y="88" font-size="11" fill="#7d8694">0</text></svg>'+
    '<div class="kvr"><div class="kv"><span>Voltage</span><b class="r">6.42<small>V</small></b></div><div class="kv"><span>Current</span><b>0.86<small>A</small></b></div><div class="kv"><span>Run time</span><b>12<small>min</small></b></div></div>'+
    '<div class="ban r">'+ic('triangle-alert')+'<div><b>Hub battery low</b>Change the 6 AA batteries soon. Motors may slow down.</div></div>');
  return page(1,'Hub battery','Home',top+hub)};

/* 2 · Hub wiring fills itself in */
S[2]=function(){
  var cab='<svg class="wzc" viewBox="0 0 326 330">'+
    '<path d="M78 74C78 112 100 126 108.6 139.1" fill="none" stroke="#2b2f36" stroke-width="7" stroke-linecap="round"/><path d="M78 74C78 112 100 126 108.6 139.1" fill="none" stroke="#454b55" stroke-width="2.5" stroke-linecap="round"/>'+
    '<path d="M248 74C248 112 160 112 134.9 132.6" fill="none" stroke="#2b2f36" stroke-width="7" stroke-linecap="round"/><path d="M248 74C248 112 160 112 134.9 132.6" fill="none" stroke="#454b55" stroke-width="2.5" stroke-linecap="round"/>'+
    '<path d="M248 256C248 214 190 186 168.8 166.4" fill="none" stroke="#2b2f36" stroke-width="7" stroke-linecap="round"/><path d="M248 256C248 214 190 186 168.8 166.4" fill="none" stroke="#454b55" stroke-width="2.5" stroke-linecap="round"/></svg>';
  var dots='<svg class="wzd" viewBox="0 0 326 330">'+DEFS+
    [[108.6,139.1,'C',1],[134.9,132.6,'A',1],[168.8,166.4,'B',1],[142.5,175.2,'D',0]].map(function(d){return '<circle cx="'+d[0]+'" cy="'+d[1]+'" r="6" fill="'+(d[3]?'#ffc400':'#59616d')+'" stroke="#1a1300" stroke-width="1.5"'+(d[3]?' filter="url(#gl)"':'')+'/>'}).join('')+'</svg>';
  function t(pos,l,img,name,e){return '<div class="wt'+(e?' e':'')+'" style="'+pos+'"><span class="pl">'+l+'</span>'+(img?'<img class="mp" src="img/pf/'+img+'.webp">':'')+'<div><b>'+name+'</b><small>'+(e?'Nothing plugged in':ic('check')+'Found')+'</small></div></div>'}
  var z='<div class="wz">'+cab+'<img src="img/pf/lg_hubT.webp">'+dots+
    t('left:0;top:0','C','lg_m','Motor M')+t('right:0;top:0','A','lg_l','Motor L')+t('left:0;top:256px','D','','Empty',1)+t('right:0;top:256px','B','lg_xl','Motor XL')+'</div>';
  return page(2,'Hub wiring','Auto',card('<div class="pxt"><div class="ib g">'+ic('cable')+'</div><div><div class="ti">Hub 1 · Technic Hub</div><div class="sb">Filled in from what the hub reports</div></div><span class="chip g rt">'+ic('check')+'3 motors</span></div>'+z+
    '<div class="ban g">'+ic('circle-check')+'<div><b>Wiring filled in</b>A Motor L, B Motor XL, C Motor M. D is empty.</div></div>'+
    '<div class="btns"><span class="bg">'+ic('undo-2')+'Undo</span><span class="bp">'+ic('check')+'Keep</span></div>'))};

/* 3 · stuck motor guard */
S[3]=function(){
  var X=function(t){return 34+(t+3)/3*282},Y=function(v){return 98-v*.82};
  var pw=[[-3,0],[-2.7,0],[-2.55,62],[0,62]],sp=[[-3,0],[-2.6,0],[-2.25,70],[-1.6,66],[-1.25,20],[-1.05,0],[0,0]];
  var pwp=pw.map(function(p){return [X(p[0]),Y(p[1])]}),spp=sp.map(function(p){return [X(p[0]),Y(p[1])]});
  var g='<svg width="326" height="122" viewBox="0 0 326 122">'+DEFS+grid(34,16,316,98,6,4)+
    '<rect x="'+X(-1)+'" y="16" width="'+(X(0)-X(-1))+'" height="82" fill="rgba(226,75,74,.16)"/><line x1="'+X(-1)+'" y1="16" x2="'+X(-1)+'" y2="98" stroke="#E24B4A" stroke-dasharray="3 3"/>'+
    '<text x="'+(X(-0.5))+'" y="30" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ff8a89">no turn 1.0 s</text>'+
    '<path d="'+poly(pwp)+'L'+X(0)+' 98L'+X(-3)+' 98Z" fill="url(#aa)"/><path d="'+poly(pwp)+'" fill="none" stroke="#EF9F27" stroke-width="2.5" filter="url(#gl2)"/>'+
    '<path d="'+poly(spp)+'" fill="none" stroke="#1D9E75" stroke-width="2.5" filter="url(#gl2)"/>'+
    '<circle cx="'+X(0)+'" cy="'+Y(62)+'" r="5" fill="#E24B4A" filter="url(#gl)"/><text x="306" y="'+(Y(62)+20)+'" text-anchor="end" font-size="11" font-weight="800" fill="#ff8a89">OFF</text>'+
    '<text x="28" y="20" text-anchor="end" font-size="10" fill="#7d8694">100</text><text x="28" y="101" text-anchor="end" font-size="10" fill="#7d8694">0</text>'+
    '<text x="34" y="114" font-size="10" fill="#7d8694">-3 s</text><text x="316" y="114" text-anchor="end" font-size="10" fill="#7d8694">now</text>'+
    '<rect x="120" y="106" width="10" height="3" rx="1.5" fill="#EF9F27"/><text x="134" y="111" font-size="10" fill="#c9ced6">Power</text><rect x="182" y="106" width="10" height="3" rx="1.5" fill="#1D9E75"/><text x="196" y="111" font-size="10" fill="#c9ced6">Turning</text></svg>';
  var a=card('<div class="pxt"><div class="ib r">'+ic('shield-alert')+'</div><div><div class="ti">Motor stuck · Port B</div><div class="sb">Motor XL · Left track</div></div><span class="chip r rt">Power cut</span></div>'+
    '<div style="display:flex;gap:12px;align-items:center;margin-bottom:10px"><div class="well" style="width:78px;height:64px;display:grid;place-items:center;flex:none"><img src="img/pf/lg_xl.webp" style="width:66px;filter:drop-shadow(0 0 8px rgba(226,75,74,.55))"></div>'+
    '<div style="font:500 12.5px/1.45 var(--f-body);color:#c9ced6">It had <b style="color:#ffc56b">62% power</b> but did not turn for <b style="color:#ff8a89">1.0 s</b>. It stays off until you let go of its control.</div></div>'+
    '<div class="well" style="padding:4px 0 0">'+g+'</div>'+
    '<div class="btns"><span class="bg">'+ic('settings-2')+'Guard</span><span class="bp">'+ic('rotate-cw')+'Try again</span></div>');
  var b=card('<div class="lbl" style="margin-bottom:8px">Stuck motor guard</div><div class="seg2"><i>Off</i><i>Gentle<small>1.5 s</small></i><i class="on">Normal<small>1.0 s</small></i><i>Quick<small>0.6 s</small></i></div>');
  return page(3,'Stuck motor guard','Alert',a+b)};

/* 4 · constant speed */
S[4]=function(){
  var X=function(t){return 40+t*27.6},Y=function(v){return 108-v*.115},Yp=function(p){return 108-p*.92};
  var act=[560,590,600,598,597,580,594,600,601,599,600],pw=[40,40,41,42,52,70,74,75,74,75,74];
  var ap=act.map(function(v,i){return [X(i),Y(v)]}),pp=pw.map(function(v,i){return [X(i),Yp(v)]});
  var g='<svg width="326" height="138" viewBox="0 0 326 138">'+DEFS+grid(40,16,316,108,10,4)+
    '<path d="'+poly(pp)+'L'+X(10)+' 108L'+X(0)+' 108Z" fill="url(#aa)"/><path d="'+poly(pp)+'" fill="none" stroke="#EF9F27" stroke-width="2" opacity=".9"/>'+
    '<line x1="40" y1="'+Y(600)+'" x2="316" y2="'+Y(600)+'" stroke="#ffd84a" stroke-width="1.5" stroke-dasharray="6 4"/>'+
    '<path d="'+poly(ap)+'" fill="none" stroke="#1D9E75" stroke-width="3" filter="url(#gl2)"/><circle cx="'+X(10)+'" cy="'+Y(600)+'" r="4.5" fill="#5fd3aa" filter="url(#gl)"/>'+
    '<path d="M'+X(4)+' 92l'+(X(6)-X(4))+' -16" stroke="#c9ced6" stroke-width="1.2" marker-end=""/><text x="'+(X(4)-4)+'" y="104" text-anchor="middle" font-size="10" fill="#c9ced6">uphill</text>'+
    '<text x="34" y="'+(Y(600)+3.5)+'" text-anchor="end" font-size="10" fill="#ffd84a">600</text><text x="34" y="111" text-anchor="end" font-size="10" fill="#7d8694">0</text>'+
    '<text x="40" y="124" font-size="10" fill="#7d8694">-10 s</text><text x="316" y="124" text-anchor="end" font-size="10" fill="#7d8694">now</text>'+
    '<rect x="96" y="128" width="12" height="2" fill="#ffd84a"/><text x="112" y="133" font-size="10" fill="#c9ced6">Set</text><rect x="140" y="127" width="12" height="3" rx="1.5" fill="#1D9E75"/><text x="156" y="133" font-size="10" fill="#c9ced6">Speed</text><rect x="196" y="127" width="12" height="3" rx="1.5" fill="#EF9F27"/><text x="212" y="133" font-size="10" fill="#c9ced6">Hub power</text></svg>';
  function pt(l,n,m,on,e){return '<div style="flex:1;padding:8px 6px;border-radius:13px;text-align:center;'+(on?'background:linear-gradient(180deg,rgba(255,196,0,.18),rgba(255,196,0,.05));box-shadow:0 0 0 1.5px rgba(255,196,0,.75)':'background:#13161b;box-shadow:0 0 0 1px #2a3039')+(e?';opacity:.5':'')+'"><div style="font:800 14px var(--f-body);color:'+(on?'#ffd84a':'#c9ced6')+'">'+l+'</div><div style="font:600 10.5px var(--f-body);color:#8a93a0;white-space:nowrap">'+n+'</div><div style="font:700 10.5px var(--f-body);color:'+(on?'#ffd84a':'#636b78')+'">'+m+'</div></div>'}
  return page(4,'Constant speed','LEGO',card('<div class="pxt"><div class="ib">'+ic('gauge')+'</div><div><div class="ti">Port A · Motor L</div><div class="sb">Holds its speed uphill and under load</div></div></div>'+
    '<div class="seg2" style="margin-bottom:12px"><i>Power<small>like a throttle</small></i><i class="on">Constant speed<small>hub keeps it</small></i></div>'+
    '<div class="well" style="padding:4px 0 0">'+g+'</div>'+
    '<div class="kvr"><div class="kv"><span>Set</span><b class="y">600<small>°/s</small></b></div><div class="kv"><span>Now</span><b class="g">599<small>°/s</small></b></div><div class="kv"><span>Hub power</span><b class="a">74<small>%</small></b></div></div>'+
    '<div style="display:flex;gap:6px;margin-top:12px">'+pt('A','Motor L','Speed',1)+pt('B','Motor XL','Power')+pt('C','Motor M','Power')+pt('D','Empty','',0,1)+'</div>'))};

/* 5 · green hub button */
S[5]=function(){
  var bx=200*.352,by=168*.354;
  var hb='<div class="hb"><img src="img/pf/lg_hubT.webp"><svg viewBox="0 0 200 168">'+DEFS+
    '<circle cx="'+bx+'" cy="'+by+'" r="17" fill="none" stroke="#1fdc78" stroke-width="2" opacity=".35"/><circle cx="'+bx+'" cy="'+by+'" r="12" fill="none" stroke="#3dff96" stroke-width="2.5" filter="url(#gl)"/>'+
    '<path d="M'+(bx-14)+' '+(by-12)+'L'+(bx-48)+' '+(by-36)+'H-6" fill="none" stroke="#c9ced6" stroke-width="1.2"/><circle cx="'+(bx-14)+'" cy="'+(by-12)+'" r="2.2" fill="#c9ced6"/>'+
    '<text x="-6" y="'+(by-42)+'" font-size="11" font-weight="700" fill="#e6e9ec" style="font-family:var(--f-body)">Green button</text></svg></div>';
  function j(icn,t,s,on,c){return '<div class="jr'+(on?' on':'')+'"><span class="ib '+(c||'')+'">'+ic(icn)+'</span><div><b>'+t+'</b><small>'+s+'</small></div><span class="rd"></span></div>'}
  return page(5,'Green hub button','Job',card('<div class="pxt"><div class="ib g">'+ic('hand')+'</div><div><div class="ti">One press on the hub</div><div class="sb">Technic Hub · last press 2 s ago</div></div></div>'+hb+
    '<div class="jl">'+j('octagon-x','E-Stop','Every motor stops at once',1,'r')+j('circle-stop','Stop all','Motors ease to a stop')+j('skip-forward','Next drive mode','Eco, Normal, Sport')+j('list-video','Quick sequence','Runs your saved sequence')+j('circle-dot','Record','Start or stop recording')+'</div>'+
    '<div class="ban a">'+ic('timer')+'<div><b>Hold 3 s</b>The hub still switches itself off.</div></div>'))};

/* 6 · real km/h and trip */
S[6]=function(){
  var cx=163,cy=118,r=100,v=2.5,mx=10,a=-120+v/mx*240,s='';
  for(var i=0;i<40;i++){var a0=-120+i*6+0.8,a1=a0+4.4,f=(i+.5)/40,on=(a0+2.2)<a;s+='<path d="'+arc(cx,cy,r-8,a0,a1)+'" fill="none" stroke="'+(on?led(f):'rgba(150,160,175,.18)')+'" stroke-width="9"'+(on?' filter="url(#gl)"':'')+'/>'}
  var tk='';for(var k=0;k<=20;k++){var aa=-120+k*12,maj=k%2===0,p=P(cx,cy,aa,r+6),q=P(cx,cy,aa,r+(maj?16:11));tk+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(maj?'#c9ced6':'#59616d')+'" stroke-width="'+(maj?2:1.2)+'"/>';
    if(maj){var t=P(cx,cy,aa,r-28);tk+='<text x="'+t[0]+'" y="'+(t[1]+4)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#8a93a0">'+(k/2)+'</text>'}}
  var n=P(cx,cy,a,r-20),nb=P(cx,cy,a+180,14);
  var g='<svg width="326" height="196" viewBox="0 0 326 196">'+DEFS+'<circle cx="'+cx+'" cy="'+cy+'" r="'+(r+20)+'" fill="url(#fc)" opacity=".7"/>'+tk+s+
    '<line x1="'+nb[0]+'" y1="'+nb[1]+'" x2="'+n[0]+'" y2="'+n[1]+'" stroke="#ffc400" stroke-width="4" stroke-linecap="round" filter="url(#gl)"/>'+
    '<circle cx="'+cx+'" cy="'+cy+'" r="13" fill="url(#kn)" stroke="#0d1015" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="4" fill="#ffd84a"/>'+
    '<text x="'+cx+'" y="'+(cy+52)+'" text-anchor="middle" font-size="38" font-weight="800" fill="#f3f4f6">2.5</text>'+
    '<text x="'+cx+'" y="'+(cy+70)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#8a93a0" letter-spacing="2">KM/H</text></svg>';
  var od='<div style="display:flex;align-items:center;gap:10px;margin-top:4px"><div class="lbl">Trip</div><div style="display:flex;gap:3px">'+
    '0084'.split('').map(function(d,i){return '<span style="width:26px;height:36px;border-radius:7px;display:grid;place-items:center;font:800 20px var(--f-mono);color:'+(i<2?'#59616d':'#f3f4f6')+';background:linear-gradient(180deg,#07090b,#1a1e24 50%,#07090b);box-shadow:inset 0 0 0 1px #2a3039">'+d+'</span>'}).join('')+
    '<span style="width:26px;height:36px;border-radius:7px;display:grid;place-items:center;font:800 20px var(--f-mono);color:#1a1300;background:linear-gradient(180deg,#e3a900,#ffd84a 50%,#e3a900)">2</span></div>'+
    '<div style="font:700 13px var(--f-mono);color:#8a93a0">m</div><span class="bg" style="flex:0 0 auto;height:36px;padding:0 12px;margin-left:auto;font-size:12.5px">'+ic('rotate-cw')+'Reset</span></div>';
  return page(6,'Real speed','Board',card('<div class="pxt"><div class="ib">'+ic('gauge')+'</div><div><div class="ti">Speed · Left track</div><div class="sb">From the motor\u2019s own turns</div></div><span class="chip g rt">'+ic('check')+'Real</span></div>'+g+od+
    '<div class="kvr"><div class="kv"><span>Average</span><b>1.8<small>km/h</small></b></div><div class="kv"><span>Top</span><b>3.1<small>km/h</small></b></div><div class="kv"><span>Wheel</span><b class="y">56<small>mm</small></b></div></div>'))};

/* 7 · tilt meter (Azim's pick 3, the bubble level) with tip-over stop */
S[7]=function(){
  var cx=163,cy=146,K=3,s='';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="130" fill="url(#mt)"/><circle cx="'+cx+'" cy="'+cy+'" r="122" fill="#0a0c0f"/><circle cx="'+cx+'" cy="'+cy+'" r="119" fill="url(#fc)"/>';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(35*K)+'" fill="none" stroke="rgba(226,75,74,.14)" stroke-width="28"/>';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(27*K)+'" fill="none" stroke="rgba(239,159,39,.08)" stroke-width="20"/>';
  [10,20,30].forEach(function(d){s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(d*K)+'" fill="none" stroke="#3a414c" stroke-width="1" stroke-dasharray="'+(d===30?'0':'2 4')+'"/><text x="'+(cx+4)+'" y="'+(cy-d*K-4)+'" font-size="10" fill="#7d8694">'+d+'°</text>'});
  for(var k=0;k<72;k++){var a=k*5,p=P(cx,cy,a,119),q=P(cx,cy,a,k%6===0?110:114);s+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(k%6===0?'#8a93a0':'#3a414c')+'" stroke-width="1.2"/>'}
  s+='<line x1="'+(cx-108)+'" y1="'+cy+'" x2="'+(cx+108)+'" y2="'+cy+'" stroke="#2c323c"/><line x1="'+cx+'" y1="'+(cy-108)+'" x2="'+cx+'" y2="'+(cy+108)+'" stroke="#2c323c"/>';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(35*K)+'" fill="none" stroke="#E24B4A" stroke-width="3" filter="url(#gl)"/>';
  var kp=P(cx,cy,45,35*K);s+='<circle cx="'+kp[0]+'" cy="'+kp[1]+'" r="15" fill="url(#kn)" stroke="#E24B4A" stroke-width="2.5"/><text x="'+kp[0]+'" y="'+(kp[1]+4)+'" text-anchor="middle" font-size="11" font-weight="800" fill="#ffd0cf">35°</text>';
  var bx=cx+14*K,by=cy+6*K;[[.15,5],[.3,7],[.5,10]].forEach(function(t,i){s+='<circle cx="'+(cx+(bx-cx)*t[0])+'" cy="'+(cy+(by-cy)*t[0])+'" r="'+t[1]+'" fill="#ffc400" opacity="'+(.08+i*.06)+'"/>'});
  s+='<circle cx="'+bx+'" cy="'+by+'" r="19" fill="url(#bub)" stroke="rgba(255,236,160,.9)" stroke-width="1.5" filter="url(#gl)"/><ellipse cx="'+(bx-6)+'" cy="'+(by-7)+'" rx="6" ry="3.5" fill="#fff" opacity=".85" transform="rotate(-30 '+(bx-6)+' '+(by-7)+')"/>';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="4" fill="none" stroke="#ffd84a" stroke-width="1.5"/>';
  s+='<path d="'+arc(cx,cy,126,-40,40)+'" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-linecap="round"/>';
  return page(7,'Tilt meter','Board',card('<div class="pxt"><div class="ib">'+ic('crosshair')+'</div><div><div class="ti">Tilt · Technic Hub</div><div class="sb">Bubble level (your pick 3) with tip-over stop</div></div><span class="chip g rt">Stop on</span></div>'+
    '<svg width="326" height="292" viewBox="0 0 326 292">'+DEFS+s+'</svg>'+
    '<div class="kvr"><div class="kv"><span>Side</span><b>14°<small>right</small></b></div><div class="kv"><span>Front</span><b>6°<small>down</small></b></div><div class="kv"><span>Stops at</span><b class="r">35°</b></div></div>'+
    '<div class="btns"><span class="bg">'+ic('crosshair')+'Level here</span><span class="bg">'+ic('move-horizontal')+'Drag red ring</span></div>'))};

/* 8 · rename hub */
S[8]=function(){
  return page(8,'Rename hub','Hubs',card('<div class="pxt"><div class="ib">'+ic('pencil')+'</div><div><div class="ti">Name inside the hub</div><div class="sb">Other phones and LEGO apps show it</div></div></div>'+
    '<div class="well" style="display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:12px"><img src="img/pf/lg_hubT.webp" style="width:92px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))"><div><div class="lbl">Now</div><div style="font:700 15px var(--f-body);color:#8a93a0;text-decoration:line-through;text-decoration-color:#59616d">Technic Hub</div><div class="lbl" style="margin-top:6px;color:#e7c24a">New</div><div style="font:800 17px var(--f-body);color:#ffd84a">Crane Hub</div></div></div>'+
    '<div class="lbl" style="margin:0 2px 6px">Hub name</div><div class="nf">Crane Hub<span class="cr"></span><span class="ct">9 / 14</span></div>'+
    '<div class="nb"><span class="chip">Crane</span><span class="chip">Excavator</span><span class="chip">Truck</span><span class="chip">Hub 1</span></div>'+
    '<div class="ban a" style="margin-top:12px">'+ic('info')+'<div>Up to 14 letters. The hub keeps the name after you switch it off.</div></div>'+
    '<div class="btns"><span class="bg">Cancel</span><span class="bp">'+ic('check')+'Save to hub</span></div>'))};

/* 9 · LEGO remote 88010 */
S[9]=function(){
  function b(x,y,k){if(k==='s') return '<rect x="'+(x-14)+'" y="'+(y-10)+'" width="28" height="20" rx="8" fill="#d6403a" stroke="#8f2420"/><rect x="'+(x-10)+'" y="'+(y-8)+'" width="20" height="5" rx="2.5" fill="#ff8a86" opacity=".6"/>';
    return '<rect x="'+(x-15)+'" y="'+(y-14)+'" width="30" height="28" rx="9" fill="#3a3f47" stroke="#1b1e23"/><rect x="'+(x-12)+'" y="'+(y-12)+'" width="24" height="7" rx="3.5" fill="#5a616b" opacity=".7"/><text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">'+(k==='p'?'+':'−')+'</text>'}
  var rm='<svg width="122" height="236" viewBox="0 0 122 236">'+DEFS+'<rect x="4" y="4" width="114" height="228" rx="30" fill="url(#rmb)" stroke="#7d848e" stroke-width="2"/>'+
    '<rect x="10" y="10" width="102" height="216" rx="25" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/>'+
    '<circle cx="61" cy="38" r="15" fill="#159a4a" stroke="#0c6a31" stroke-width="2"/><circle cx="61" cy="38" r="10" fill="#1fc265" filter="url(#gl)"/><circle cx="58" cy="34" r="3.5" fill="#fff" opacity=".6"/>'+
    '<circle cx="61" cy="66" r="3" fill="#5fd3aa" filter="url(#gl)"/>'+
    b(33,100,'p')+b(33,140,'s')+b(33,180,'m')+b(89,100,'p')+b(89,140,'s')+b(89,180,'m')+
    '<text x="33" y="216" text-anchor="middle" font-size="11" font-weight="800" fill="#4b525c">L</text><text x="89" y="216" text-anchor="middle" font-size="11" font-weight="800" fill="#4b525c">R</text></svg>';
  function m(k,t,a,to){return '<div class="mr"><span class="k '+k+'">'+t+'</span>'+a+'<span class="to">'+to+'</span></div>'}
  return page(9,'LEGO remote 88010','Gamepad',card('<div class="pxt"><div class="ib">'+ic('gamepad-2')+'</div><div><div class="ti">Remote control</div><div class="sb">Drives channels while a key is held</div></div><span class="chip g rt">'+ic('bluetooth')+'70%</span></div>'+
    '<div class="rm">'+rm+'<div class="ml">'+
      '<div class="lbl">Left side</div>'+m('p','+','Forward','<span class="tq">A</span>Boom')+m('s','STOP','Stop','<span class="tq">A</span>')+
      '<div class="lbl" style="margin-top:4px">Right side</div>'+m('p','+','Forward','<span class="tq">B</span>Swing')+m('s','STOP','Stop','<span class="tq">B</span>')+
      '<div class="lbl" style="margin-top:4px">Green</div>'+m('gr','●','Job','<span class="tq r">E-Stop</span>')+'</div></div>'+
    '<div class="btns"><span class="bg">'+ic('settings-2')+'Change keys</span><span class="bp">'+ic('bluetooth')+'Connected</span></div>'))};

/* 10 · wiring axle follows the real angle */
S[10]=function(){
  var cx=104,cy=104,ang=100,s='';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="96" fill="url(#mt)"/><circle cx="'+cx+'" cy="'+cy+'" r="90" fill="url(#fc)"/>';
  for(var k=0;k<72;k++){var a=k*5,p=P(cx,cy,a,88),q=P(cx,cy,a,k%18===0?74:k%3===0?80:84);s+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(k%18===0?'#c9ced6':'#3f4651')+'" stroke-width="'+(k%18===0?2:1.1)+'"/>'}
  [[0,'0'],[90,'90'],[180,'180'],[270,'270']].forEach(function(t){var p=P(cx,cy,t[0],63);s+='<text x="'+p[0]+'" y="'+(p[1]+4)+'" text-anchor="middle" font-size="10" fill="#7d8694">'+t[1]+'</text>'});
  s+='<path d="'+arc(cx,cy,74,0,ang)+'" fill="none" stroke="#ffc400" stroke-width="7" stroke-linecap="round" opacity=".85" filter="url(#gl)"/>';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="44" fill="#2d3139" stroke="#15181d" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="36" fill="#9aa0a9"/><circle cx="'+cx+'" cy="'+cy+'" r="36" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/>';
  s+='<g transform="rotate('+ang+' '+cx+' '+cy+')"><path d="M'+(cx-5)+' '+(cy-22)+'h10v17h17v10h-17v17h-10v-17h-17v-10h17z" fill="#14171c"/><circle cx="'+cx+'" cy="'+(cy-30)+'" r="3.5" fill="#ffc400" filter="url(#gl)"/></g>';
  var big='<svg width="208" height="208" viewBox="0 0 208 208">'+DEFS+s+'</svg>';
  function mini(l,a,e){var c=27,t='<svg width="58" height="58" viewBox="0 0 54 54">'+DEFS+'<circle cx="'+c+'" cy="'+c+'" r="25" fill="url(#mt)"/><circle cx="'+c+'" cy="'+c+'" r="22" fill="#0c0e12"/>';
    if(!e){t+='<path d="'+arc(c,c,18,Math.min(0,a),Math.max(0,a))+'" fill="none" stroke="#ffc400" stroke-width="3.5" stroke-linecap="round" opacity=".9"/><circle cx="'+c+'" cy="'+c+'" r="12" fill="#9aa0a9"/><g transform="rotate('+a+' '+c+' '+c+')"><path d="M'+(c-2)+' '+(c-8)+'h4v6h6v4h-6v6h-4v-6h-6v-4h6z" fill="#14171c"/></g>'}
    return '<div style="text-align:center;flex:1">'+t+'</svg><div style="font:800 12px var(--f-body);color:'+(e?'#59616d':'#ffd84a')+'">'+l+'</div><div class="mono" style="font:700 11px var(--f-mono);color:'+(e?'#59616d':'#c9ced6')+'">'+(e?'empty':(a>0?'+':'')+a+'°')+'</div></div>'}
  return page(10,'Live axle','Hub wiring',card('<div class="pxt"><div class="ib">'+ic('rotate-cw')+'</div><div><div class="ti">Port A · Motor L</div><div class="sb">The axle follows the motor\u2019s real angle</div></div></div>'+
    '<div style="display:flex;align-items:center;gap:8px">'+big+'<div style="flex:1;min-width:0"><div class="lbl">Angle</div><div style="font:800 34px/1 var(--f-mono);color:#ffd84a;text-shadow:0 0 14px rgba(255,196,0,.35);margin:2px 0 10px">+100°</div>'+
    '<div class="lbl">Turns</div><div style="font:700 17px var(--f-mono);color:#eef0f2;margin-bottom:8px">0.28</div><div class="lbl">Speed</div><div style="font:700 17px var(--f-mono);color:#5fd3aa">240<small style="font-size:11px;color:#8a93a0"> °/s</small></div></div></div>'+
    '<div class="well" style="display:flex;padding:10px 6px;margin-top:10px">'+mini('A',100)+mini('B',0)+mini('C',-35)+mini('D',0,1)+'</div>'))};

/* 11 · signal strength */
S[11]=function(){
  var R=[-62,-63,-61,-64,-66,-65,-68,-70,-69,-72,-74,-73,-76,-78,-77,-80,-82,-81,-84,-86,-85,-87,-88,-87,-89,-90,-89,-91,-90,-90];
  var X=function(i){return 40+i*(276/29)},Y=function(v){return 12+(-55-v)*2.2};
  var pts=R.map(function(v,i){return [X(i),Y(v)]});
  var g='<svg width="326" height="118" viewBox="0 0 326 118">'+DEFS+
    '<rect x="40" y="'+Y(-55)+'" width="276" height="'+(Y(-65)-Y(-55))+'" fill="rgba(29,158,117,.09)"/><rect x="40" y="'+Y(-65)+'" width="276" height="'+(Y(-85)-Y(-65))+'" fill="rgba(239,159,39,.06)"/><rect x="40" y="'+Y(-85)+'" width="276" height="'+(Y(-95)-Y(-85))+'" fill="rgba(226,75,74,.12)"/>'+
    grid(40,12,316,100,6,4)+
    '<line x1="40" y1="'+Y(-85)+'" x2="316" y2="'+Y(-85)+'" stroke="#E24B4A" stroke-width="1.5" stroke-dasharray="5 4"/><text x="34" y="'+(Y(-85)+3.5)+'" text-anchor="end" font-size="10" fill="#ff8a89">-85</text>'+
    '<text x="34" y="'+(Y(-55)+3.5)+'" text-anchor="end" font-size="10" fill="#7d8694">-55</text><text x="34" y="'+(Y(-95)+3.5)+'" text-anchor="end" font-size="10" fill="#7d8694">-95</text>'+
    '<path d="'+poly(pts)+'L'+X(29)+' 100L40 100Z" fill="url(#aa)" opacity=".6"/><path d="'+poly(pts)+'" fill="none" stroke="#EF9F27" stroke-width="2.5" filter="url(#gl2)"/>'+
    '<circle cx="'+X(29)+'" cy="'+Y(-90)+'" r="5" fill="#E24B4A" filter="url(#gl)"/>'+
    '<text x="40" y="114" font-size="10" fill="#7d8694">-30 s</text><text x="316" y="114" text-anchor="end" font-size="10" fill="#7d8694">now</text></svg>';
  function bars(n,c){var s='<svg width="30" height="22" viewBox="0 0 30 22">'+DEFS;for(var i=0;i<4;i++){var h=6+i*5;s+='<rect x="'+(i*7+1)+'" y="'+(21-h)+'" width="5" height="'+h+'" rx="1.5" fill="'+(i<n?c:'rgba(150,160,175,.22)')+'"'+(i<n?' filter="url(#gl)"':'')+'/>'}return s+'</svg>'}
  function row(name,sub,n,c,db,chip){return '<div style="display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;background:#13161b;box-shadow:inset 0 0 0 1px #262c35;margin-top:8px">'+bars(n,c)+'<div style="min-width:0"><div style="font:700 13.5px var(--f-body);color:#eef0f2;white-space:nowrap">'+name+'</div><div style="font:500 11.5px var(--f-body);color:#8a93a0">'+sub+'</div></div><div style="margin-left:auto;text-align:right"><div class="mono" style="font:800 15px var(--f-mono);color:'+c+'">'+db+'</div>'+chip+'</div></div>'}
  return page(11,'Signal strength','Home',card('<div class="pxt"><div class="ib a">'+ic('signal')+'</div><div><div class="ti">Hub signal</div><div class="sb">Warns before the link drops</div></div><span class="chip a rt">Weak</span></div>'+
    '<div class="well" style="padding:6px 0 0">'+g+'</div>'+
    row('Hub 1 · Technic Hub','LEGO Control+',1,'#E24B4A','-90 dBm','<span class="chip r" style="height:20px;font-size:10.5px">Weak</span>')+
    row('Hub 2 · H 6.0','Mould King',4,'#1D9E75','-62 dBm','<span class="chip g" style="height:20px;font-size:10.5px">Good</span>')+
    '<div class="ban a">'+ic('triangle-alert')+'<div><b>Move the phone closer</b>Hub 1 has been below -85 dBm for 3 s.</div></div>'))};

window.SK280={css:CSS,n:11,html:function(n){return S[n]()}};
})();

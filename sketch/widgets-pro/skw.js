/* Pro-style sketches of all 43 widgets in the widget list (Azim, Dec 18). Sketches only, nothing here is in the APK.
   Sample readings filled in by hand. Icons are Lucide (icons.js, lucide-static). Injected by tests/ui/shot_wpro.py. */
(function(){
var CSS=
'.pxp{width:100%;box-sizing:border-box;padding:14px 16px 16px;background:#0d1014 repeating-linear-gradient(45deg,#11151a 0 6px,#0d1014 6px 12px);font-family:var(--f-body);color:#e6e9ec;line-height:1.35}'+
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
'.kvr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}'+
'.kv{padding:8px 10px 9px;border-radius:13px;background:linear-gradient(180deg,#0e1115,#13161b);box-shadow:inset 0 0 0 1px #242a33,inset 0 2px 5px rgba(0,0,0,.5);min-width:0}'+
'.kv span{display:block;font:700 10px var(--f-body);letter-spacing:.11em;text-transform:uppercase;color:#7d8694;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.kv b{display:block;margin-top:3px;font:700 17px var(--f-mono);color:#eef0f2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kv b small{font-size:11px;color:#8a93a0;margin-left:2px}'+
'.kv b.r{color:#ff7b7a}.kv b.g{color:#5fd3aa}.kv b.y{color:#ffd84a}.kv b.a{color:#ffc56b}'+
'.btns{display:flex;gap:10px;margin-top:14px}'+
'.bp,.bg{flex:1;height:46px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font:800 14px var(--f-body);white-space:nowrap;min-width:0;overflow:hidden}'+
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
'.pxt>div:nth-child(2){min-width:0;flex:1}.pxt .ti,.pxt .sb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.chb{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;font:800 17px var(--f-body);color:#fff;flex:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.25),0 0 14px var(--gc)}'+
'.chb.two{font-size:13px;letter-spacing:-.02em}'+
'.vs{display:block;width:100%;height:auto}'+
'.kvr.k2{grid-template-columns:repeat(2,minmax(0,1fr))}@media (max-width:340px){.kvr{gap:6px}.kv{padding:7px 6px 8px}.kv span{font-size:8.5px;letter-spacing:.04em}.kv b{font-size:13px;letter-spacing:-.02em}.kv b small{font-size:9px}}.kvr.k4{grid-template-columns:repeat(4,minmax(0,1fr))}.kvr.k4 .kv b{font-size:15px}'+
'.btns .bg.sm,.btns .bp.sm{flex:none;width:52px}'+
'.btns.b5 .bg,.btns.b5 .bp{flex:1;padding:0}'+
'.seg2.sm i{padding:6px 2px 5px;font-size:11.5px}'+
'.mt8{margin-top:8px}.mt12{margin-top:12px}'+
'.row{display:flex;gap:10px;align-items:center}'+
'.big{font:800 44px/1 var(--f-mono);color:#f3f4f6;letter-spacing:-.02em}.big small{font:700 14px var(--f-body);color:#8a93a0;margin-left:4px;letter-spacing:.04em}'+
'.lt{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:15px;background:linear-gradient(180deg,#1b1f26,#14171c);box-shadow:0 0 0 1px #2a3039;min-width:0;flex:1}'+
'.lt b{display:block;font:700 13.5px var(--f-body);color:#eef0f2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lt small{display:block;font:600 11.5px var(--f-body);color:#8a93a0;white-space:nowrap}'+
'.lt.on{background:linear-gradient(180deg,rgba(255,196,0,.16),rgba(255,196,0,.05));box-shadow:0 0 0 1.5px rgba(255,196,0,.7),0 0 18px rgba(255,196,0,.14)}.lt.on small{color:#ffd84a}'+
'.lt>div{min-width:0}'+
'.sw{margin-left:auto;width:44px;height:26px;border-radius:13px;background:#0c0e12;box-shadow:inset 0 0 0 1px #2e343e;position:relative;flex:none}.sw:after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:linear-gradient(180deg,#9aa3b0,#5a6270)}'+
'.sw.on{background:linear-gradient(180deg,#ffd84a,#e3a900);box-shadow:0 0 12px rgba(255,196,0,.45)}.sw.on:after{left:21px;background:linear-gradient(180deg,#fff,#d8dce2)}'+
'.lcd{border-radius:16px;padding:12px 14px;background:radial-gradient(120% 90% at 50% 0%,#141a12,#07090a);box-shadow:inset 0 0 0 1px #22301f,inset 0 3px 10px rgba(0,0,0,.8)}'
;
function ic(n,c){return '<span class="ic'+(c?' '+c:'')+'">'+(IC[n]||'')+'</span>'}
function card(inner){return '<div class="pxc"><div class="pxi">'+inner+'</div></div>'}
function note(t){return '<div class="pxn">'+t+'</div>'}
function page(n,title,right,body){return '<div class="pxp" id="sk'+n+'"><div class="pxh">'+n+' · '+title+(right?'<em>'+right+'</em>':'')+'</div>'+body+'</div>'}
function P(cx,cy,a,r){var t=a*Math.PI/180;return [+(cx+r*Math.sin(t)).toFixed(2),+(cy-r*Math.cos(t)).toFixed(2)]}
function arc(cx,cy,r,a0,a1){var p=P(cx,cy,a0,r),q=P(cx,cy,a1,r);return 'M'+p[0]+' '+p[1]+'A'+r+' '+r+' 0 '+((a1-a0)>180?1:0)+' 1 '+q[0]+' '+q[1]}
function led(f){return f<.55?'#1D9E75':f<.8?'#EF9F27':'#E24B4A'}
var OFF='rgba(150,160,175,.16)';
var CHC={A:'#E24B4A',B:'#1D9E75',C:'#3B8BD9',D:'#EF9F27',E:'#8B5CF6',F:'#14B8A6'};
var DEFS='<defs>'+
 '<filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
 '<filter id="gl2" filterUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="600"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
 '<filter id="gl3" filterUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="600"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
 '<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity=".7"/></filter>'+
 '<linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f3f6"/><stop offset=".35" stop-color="#8a919c"/><stop offset=".65" stop-color="#2b303a"/><stop offset="1" stop-color="#a7afba"/></linearGradient>'+
 '<linearGradient id="mtv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ecf0"/><stop offset=".5" stop-color="#7d8592"/><stop offset="1" stop-color="#2f343d"/></linearGradient>'+
 '<radialGradient id="fc" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#262c35"/><stop offset=".7" stop-color="#12151a"/><stop offset="1" stop-color="#0a0c0f"/></radialGradient>'+
 '<radialGradient id="kn" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#5a6376"/><stop offset=".55" stop-color="#2a303b"/><stop offset="1" stop-color="#14181f"/></radialGradient>'+
 '<radialGradient id="ky" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff7c2"/><stop offset=".35" stop-color="#ffd84a"/><stop offset=".8" stop-color="#d99a00"/><stop offset="1" stop-color="#8a5f00"/></radialGradient>'+
 '<radialGradient id="kr" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffb3b2"/><stop offset=".35" stop-color="#ff4d4b"/><stop offset=".85" stop-color="#a51f1e"/><stop offset="1" stop-color="#5c0d0c"/></radialGradient>'+
 '<linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6a"/><stop offset="1" stop-color="#b8302f"/></linearGradient>'+
 '<linearGradient id="ay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc400" stop-opacity=".35"/><stop offset="1" stop-color="#ffc400" stop-opacity="0"/></linearGradient>'+
 '<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D9E75" stop-opacity=".45"/><stop offset="1" stop-color="#1D9E75" stop-opacity="0"/></linearGradient>'+
 '<linearGradient id="ab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4DA3E0" stop-opacity=".4"/><stop offset="1" stop-color="#4DA3E0" stop-opacity="0"/></linearGradient>'+
 '<linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset=".55" stop-color="#ffc400"/><stop offset="1" stop-color="#e3a900"/></linearGradient>'+
 '<linearGradient id="trk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070a"/><stop offset="1" stop-color="#171b21"/></linearGradient>'+
 '<linearGradient id="pn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3039"/><stop offset="1" stop-color="#151920"/></linearGradient>'+
 '<radialGradient id="scr" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#0f1a15"/><stop offset="1" stop-color="#05080a"/></radialGradient>'+
 '<radialGradient id="hl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset=".4" stop-color="#ffc400" stop-opacity=".35"/><stop offset="1" stop-color="#ffc400" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="hg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7ff0c8" stop-opacity=".8"/><stop offset=".45" stop-color="#1D9E75" stop-opacity=".3"/><stop offset="1" stop-color="#1D9E75" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="hr" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb0af" stop-opacity=".8"/><stop offset=".45" stop-color="#E24B4A" stop-opacity=".3"/><stop offset="1" stop-color="#E24B4A" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="gls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
 '<pattern id="hz" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="14" fill="#ffc400"/><rect x="7" width="7" height="14" fill="#15181d"/></pattern>'+
 '</defs>';
function sv(w,h,body,st){return '<svg class="vs" viewBox="0 0 '+w+' '+h+'"'+(st?' style="'+st+'"':'')+'>'+DEFS+body+'</svg>'}
function grid(x0,y0,x1,y1,nx,ny,c){var s='';for(var i=0;i<=nx;i++){var x=(x0+(x1-x0)*i/nx).toFixed(1);s+='<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+y1+'" stroke="'+(c||'#1f252d')+'" stroke-width="1"/>'}
  for(var j=0;j<=ny;j++){var y=(y0+(y1-y0)*j/ny).toFixed(1);s+='<line x1="'+x0+'" y1="'+y+'" x2="'+x1+'" y2="'+y+'" stroke="'+(c||'#1f252d')+'" stroke-width="1"/>'}return s}
function poly(pts){return pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}).join('')}
function T(x,y,t,sz,col,anc,w,ex){return '<text x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+(col||'#c9ced6')+'" text-anchor="'+(anc||'middle')+'" font-weight="'+(w||700)+'"'+(ex||'')+'>'+t+'</text>'}
/* LED segment ring: n radial bars between angles a0..a1; lit(i) returns colour or null */
function segs(cx,cy,r,len,a0,a1,n,lit,wd){var s='',on='';for(var i=0;i<n;i++){var a=a0+(a1-a0)*(i+.5)/n,p=P(cx,cy,a,r),q=P(cx,cy,a,r-len),c=lit(i,(i+.5)/n);
  var l='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(c||OFF)+'" stroke-width="'+(wd||4)+'" stroke-linecap="round"/>';if(c) on+=l;else s+=l}
  return s+'<g filter="url(#gl2)">'+on+'</g>'}
function ringF(f,c){return function(i,t){return t<=f?(c||led(t)):null}}
function ringBi(v){return function(i,t){var x=t*2-1;return (v>=0?(x>=0&&x<=v):(x<=0&&x>=v))?led(Math.abs(x)):null}}
function bezel(cx,cy,r,w){return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="url(#fc)" stroke="url(#mt)" stroke-width="'+(w||4)+'" filter="url(#sh)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(r-(w||4)/2-1)+'" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="2"/>'}
function knob(cx,cy,r,ang,col){var p=P(cx,cy,ang,r*.55),q=P(cx,cy,ang,r*.88);return '<circle cx="'+cx+'" cy="'+(cy+3)+'" r="'+r+'" fill="#000" opacity=".5" filter="url(#gl3)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="url(#kn)" stroke="url(#mt)" stroke-width="2.2"/>'+
  '<ellipse cx="'+cx+'" cy="'+(cy-r*.45)+'" rx="'+(r*.6)+'" ry="'+(r*.3)+'" fill="url(#gls)"/>'+
  '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(col||'#ffd84a')+'" stroke-width="'+Math.max(3,r*.14)+'" stroke-linecap="round" filter="url(#gl2)"/>'}
function puck(cx,cy,r){return '<circle cx="'+cx+'" cy="'+cy+'" r="'+(r*2.1)+'" fill="url(#hl)"/><circle cx="'+cx+'" cy="'+(cy+2)+'" r="'+r+'" fill="#000" opacity=".45"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="url(#ky)" stroke="#6b4a00" stroke-width="1"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(r*.42)+'" fill="none" stroke="rgba(120,80,0,.6)" stroke-width="1.4"/><ellipse cx="'+(cx-r*.25)+'" cy="'+(cy-r*.38)+'" rx="'+(r*.38)+'" ry="'+(r*.2)+'" fill="#fff" opacity=".55"/>'}
function chb(ch,col){var c=col||CHC[ch[0]]||'#5a6270';return '<div class="chb'+(ch.length>1?' two':'')+'" style="background:linear-gradient(180deg,'+c+','+c+'cc);--gc:'+c+'55">'+ch+'</div>'}
function head(badge,ti,sb,right){return '<div class="pxt">'+badge+'<div><div class="ti">'+ti+'</div>'+(sb?'<div class="sb">'+sb+'</div>':'')+'</div>'+(right?'<div class="rt">'+right+'</div>':'')+'</div>'}
function ibx(n,c){return '<div class="ib'+(c?' '+c:'')+'">'+ic(n)+'</div>'}
function chip(t,c,i){return '<span class="chip'+(c?' '+c:'')+'">'+(i?ic(i):'')+t+'</span>'}
function kv(rows,cls){return '<div class="kvr'+(cls?' '+cls:'')+'">'+rows.map(function(r){return '<div class="kv"><span>'+r[0]+'</span><b'+(r[2]?' class="'+r[2]+'"':'')+'>'+r[1]+'</b></div>'}).join('')+'</div>'}
function btns(list,cls){return '<div class="btns'+(cls?' '+cls:'')+'">'+list.map(function(b){return '<div class="'+(b[2]||'bg')+'">'+(b[1]?ic(b[1]):'')+(b[0]||'')+'</div>'}).join('')+'</div>'}
function seg(list,on,cls){return '<div class="seg2'+(cls?' '+cls:'')+'">'+list.map(function(x,i){var t=Array.isArray(x)?x:[x];return '<i'+(i===on?' class="on"':'')+'>'+t[0]+(t[1]?'<small>'+t[1]+'</small>':'')+'</i>'}).join('')+'</div>'}
function ticks(cx,cy,r,a0,a1,n,len,col,w){var s='';for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n,p=P(cx,cy,a,r),q=P(cx,cy,a,r-len);s+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(col||'#4a5260')+'" stroke-width="'+(w||1.2)+'"/>'}return s}
function hbar(x,y,w,h,n,f,bi){var s='',on='',gap=2,sw=(w-gap*(n-1))/n;for(var i=0;i<n;i++){var t=(i+.5)/n,xx=x+i*(sw+gap),c=null;
  if(bi){var u=t*2-1;if(f>=0?(u>=0&&u<=f):(u<=0&&u>=f)) c=led(Math.abs(u))}else if(t<=f) c=led(t);
  var r='<rect x="'+xx.toFixed(1)+'" y="'+y+'" width="'+sw.toFixed(1)+'" height="'+h+'" rx="1.6" fill="'+(c||OFF)+'"/>';if(c) on+=r;else s+=r}
  return s+'<g filter="url(#gl2)">'+on+'</g>'}
function vbar(x,y,w,h,n,f,bi){var s='',on='',gap=2,sh=(h-gap*(n-1))/n;for(var i=0;i<n;i++){var t=(i+.5)/n,yy=y+h-(i+1)*sh-i*gap,c=null;
  if(bi){var u=t*2-1;if(f>=0?(u>=0&&u<=f):(u<=0&&u>=f)) c=led(Math.abs(u))}else if(t<=f) c=led(t);
  var r='<rect x="'+x+'" y="'+yy.toFixed(1)+'" width="'+w+'" height="'+sh.toFixed(1)+'" rx="1.6" fill="'+(c||OFF)+'"/>';if(c) on+=r;else s+=r}
  return s+'<g filter="url(#gl2)">'+on+'</g>'}
function well(x,y,w,h,r){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(r||14)+'" fill="url(#trk)" stroke="#262c35"/><rect x="'+(x+1)+'" y="'+(y+1)+'" width="'+(w-2)+'" height="'+(h-2)+'" rx="'+((r||14)-1)+'" fill="none" stroke="rgba(0,0,0,.7)" stroke-width="2"/>'}
function key(x,y,w,h,lbl,on,col){var c=col||'#ffd84a';return '<g filter="url(#sh)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="'+(on?'url(#gy)':'url(#pn)')+'" stroke="'+(on?'#fff3b0':'#3a414c')+'" stroke-width="1"/></g>'+
  '<rect x="'+(x+2)+'" y="'+(y+2)+'" width="'+(w-4)+'" height="'+(h/2-2)+'" rx="8" fill="url(#gls)"/>'+(on?'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="none" stroke="'+c+'" stroke-width="2" opacity=".6" filter="url(#gl3)"/>':'')+
  T(x+w/2,y+h/2+6,lbl,17,on?'#1a1300':'#c9ced6','middle',800)}
var S={};
/* 1 Slider */
S[1]=function(){var x0=22,x1=318,cx=(x0+x1)/2,v=.62,kx=cx+(x1-cx)*v,b='';
  b+=well(10,26,320,40,20);b+=hbar(x0,38,x1-x0,16,30,v,1);
  b+='<line x1="'+cx+'" y1="20" x2="'+cx+'" y2="72" stroke="#ffd84a" stroke-width="1.4" opacity=".7"/>';
  for(var i=0;i<=10;i++){var x=x0+(x1-x0)*i/10;b+='<line x1="'+x+'" y1="78" x2="'+x+'" y2="'+(i%5?83:88)+'" stroke="#4a5260" stroke-width="1.2"/>'}
  b+=T(x0,104,'−100',11,'#7d8694','start')+T(cx,104,'0',11,'#ffd84a')+T(x1,104,'+100',11,'#7d8694','end');
  b+='<g filter="url(#sh)"><rect x="'+(kx-15)+'" y="16" width="30" height="60" rx="9" fill="url(#mtv)" stroke="#1a1d22"/></g><rect x="'+(kx-11)+'" y="21" width="22" height="50" rx="6" fill="url(#kn)"/>';
  for(var g=0;g<5;g++) b+='<line x1="'+(kx-7)+'" y1="'+(36+g*5)+'" x2="'+(kx+7)+'" y2="'+(36+g*5)+'" stroke="rgba(0,0,0,.55)" stroke-width="1.6"/>';
  b+='<line x1="'+kx+'" y1="25" x2="'+kx+'" y2="31" stroke="#ffd84a" stroke-width="3" stroke-linecap="round" filter="url(#gl2)"/>';
  return card(head(chb('A'),'Drive','Slider · springs back to 0',chip('+62%','y'))+sv(340,110,b)+kv([['Power','+62<small>%</small>','y'],['Way','Forward'],['On release','To 0']]))+note('Baharu: jalur LED dua arah, skala −100 / 0 / +100, tombol logam bergerigi, bacaan kuasa terus.')};
/* 2 Joystick */
S[2]=function(){var cx=170,cy=150,R=128,x=-.35,y=.62,px=cx+x*86,py=cy-y*86,b='';
  b+=bezel(cx,cy,R,5);
  b+=segs(cx,cy,R-10,10,-40,40,9,function(i,t){var u=Math.abs(t*2-1);return u<=y*1.1?led(1-u):null});
  b+=segs(cx,cy,R-10,10,140,220,9,function(){return null});
  b+=segs(cx,cy,R-10,10,230,310,9,function(i,t){var u=Math.abs(t*2-1);return u<=Math.abs(x)*1.6?'#3B8BD9':null});
  b+=segs(cx,cy,R-10,10,50,130,9,function(){return null});
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="86" fill="none" stroke="#2a313b" stroke-dasharray="3 5"/><circle cx="'+cx+'" cy="'+cy+'" r="43" fill="none" stroke="#222831"/>';
  b+='<line x1="'+(cx-100)+'" y1="'+cy+'" x2="'+(cx+100)+'" y2="'+cy+'" stroke="#252b34"/><line x1="'+cx+'" y1="'+(cy-100)+'" x2="'+cx+'" y2="'+(cy+100)+'" stroke="#252b34"/>';
  b+='<path d="M'+cx+' '+cy+'L'+px+' '+py+'" stroke="#ffd84a" stroke-width="2" stroke-dasharray="2 4" opacity=".7"/>';
  b+=T(cx,cy-86,'FWD',11,'#5fd3aa')+T(cx,cy+96,'REV',11,'#7d8694')+T(cx-108,cy+4,'L',11,'#7cb6ef')+T(cx+108,cy+4,'R',11,'#7d8694');
  b+=puck(px,py,30);
  return card(head(chb('A+B'),'Drive / Steering','Joystick · X steers, Y drives',chip('Axis','y'))+sv(340,300,b)+kv([['A Drive','+62<small>%</small>','g'],['B Steering','−35<small>%</small>','b'],['Deadzone','6<small>%</small>']]))+note('Baharu: cincin LED di empat arah tunjuk kekuatan, garis dari tengah ke ibu jari, bacaan A dan B.')};
/* 3 Double joystick */
S[3]=function(){var b='';function one(cx,cy,x,y,ty,tx){var s=bezel(cx,cy,72,4);s+=segs(cx,cy,64,7,-35,35,7,function(i,t){return Math.abs(t*2-1)<=Math.abs(y)*1.2&&y>0?led(1-Math.abs(t*2-1)):null});
   s+='<circle cx="'+cx+'" cy="'+cy+'" r="44" fill="none" stroke="#2a313b" stroke-dasharray="3 5"/><line x1="'+(cx-52)+'" y1="'+cy+'" x2="'+(cx+52)+'" y2="'+cy+'" stroke="#252b34"/><line x1="'+cx+'" y1="'+(cy-52)+'" x2="'+cx+'" y2="'+(cy+52)+'" stroke="#252b34"/>';
   s+=puck(cx+x*44,cy-y*44,18);s+=T(cx,cy+92,ty,11.5,'#c9ced6')+T(cx,cy+107,tx,10.5,'#7d8694');return s}
  b+=one(84,82,-.35,.62,'A Drive · B Steer','+62 / −35')+one(256,82,0,-.4,'C Boom · D Winch','−40 / 0');
  return card(head(chb('4ch',''),'Drive / Steering / Boom / Winch','Two joysticks · four channels',chip('Axis','y'))+sv(340,196,b)+kv([['A','+62','g'],['B','−35','b'],['C','−40','a'],['D','0']],'k4'))+note('Baharu: label paksi bawah setiap kayu, LED arah, empat bacaan saluran sebaris.')};
/* 4 Mix */
S[4]=function(){var b='',x0=22,x1=318,cx=170,v=.62;b+=well(10,10,320,40,20)+hbar(x0,22,x1-x0,16,30,v,1);
  var kx=cx+(x1-cx)*v;b+='<g filter="url(#sh)"><rect x="'+(kx-14)+'" y="2" width="28" height="56" rx="9" fill="url(#mtv)"/></g><rect x="'+(kx-10)+'" y="6" width="20" height="48" rx="6" fill="url(#kn)"/><line x1="'+kx+'" y1="10" x2="'+kx+'" y2="17" stroke="#ffd84a" stroke-width="3" stroke-linecap="round" filter="url(#gl2)"/>';
  [['A Drive',1,62,'#E24B4A'],['B Steering',.6,37,'#1D9E75']].forEach(function(r,i){var y=78+i*34;b+=T(10,y+12,r[0],12.5,'#c9ced6','start',700)+'<rect x="104" y="'+y+'" width="170" height="14" rx="7" fill="'+OFF+'"/><rect x="104" y="'+y+'" width="'+(170*r[2]/100)+'" height="14" rx="7" fill="'+r[3]+'" filter="url(#gl2)"/>'+T(330,y+12,'+'+r[2]+'%',12.5,'#eef0f2','end',800)+T(104+170*r[2]/100+4,y-3,'×'+r[1].toFixed(1),9.5,'#7d8694','start')});
  return card(head(chb('A+B'),'Drive / Steering','Mix · one slider, shared power',chip('+62%','y'))+sv(340,146,b)+kv([['Share A','100<small>%</small>'],['Share B','60<small>%</small>'],['Release','To 0']]))+note('Baharu: setiap saluran ada bar keluaran sendiri dan nisbah kongsi kuasa dipapar.')};
/* 5 Light */
S[5]=function(){var b='';b+='<circle cx="58" cy="58" r="56" fill="url(#hl)"/>'+'<circle cx="58" cy="58" r="30" fill="url(#fc)" stroke="url(#mt)" stroke-width="3"/>'+'<circle cx="58" cy="58" r="20" fill="#ffe28a" filter="url(#gl3)"/><circle cx="58" cy="58" r="20" fill="url(#ky)"/>';
  for(var i=0;i<8;i++){var p=P(58,58,i*45,38),q=P(58,58,i*45,48);b+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="#ffd84a" stroke-width="3" stroke-linecap="round" filter="url(#gl2)"/>'}
  b+=T(130,46,'ON',30,'#ffd84a','start',800,' filter="url(#gl2)"')+T(130,70,'Brightness 80%',12,'#8a93a0','start',600);b+=hbar(130,82,200,12,10,.8);
  return card(head(chb('E'),'Rear lights','Light · tap on and off',chip('On','y','lightbulb'))+sv(340,116,b)+'<div class="mt8">'+seg(['Steady','Blink','Hazard'],0)+'</div>')+note('Baharu: lampu menyala bercahaya, tahap kecerahan LED, pilihan Steady / Blink / Hazard terus di kad.')};
/* 6 Toggle */
S[6]=function(){var b='',cx=64,cy=60;b+='<circle cx="'+cx+'" cy="'+cy+'" r="56" fill="url(#hg)"/>'+bezel(cx,cy,46,5)+segs(cx,cy,40,6,0,360,24,function(){return '#1D9E75'},3)+'<circle cx="'+cx+'" cy="'+cy+'" r="28" fill="url(#kn)" stroke="#0d1015"/><ellipse cx="'+cx+'" cy="'+(cy-12)+'" rx="18" ry="8" fill="url(#gls)"/>';
  b+='<g transform="translate('+(cx-11)+' '+(cy-11)+') scale(.92)" fill="none" stroke="#7ff0c8" stroke-width="2.4" stroke-linecap="round" filter="url(#gl2)"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></g>';
  b+=T(136,50,'ON',30,'#5fd3aa','start',800,' filter="url(#gl2)"')+T(136,74,'A Drive at 100%',12.5,'#c9ced6','start',600)+T(136,94,'Stays on until tapped again',11,'#7d8694','start',500);
  return card(head(chb('A'),'Drive','Toggle · LED button',chip('100%','g'))+sv(340,122,b)+'<div class="mt8">'+seg(['LED button','Latch','Direction'],0,'sm')+'</div>')+note('Baharu: butang bercahaya bulat bergaya mesin, cincin LED hijau bila hidup, gaya butang dipilih di kad.')};
/* 7 Turbo */
S[7]=function(){var b='',cx=170,cy=72;b+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="160" ry="62" fill="url(#hl)" opacity=".55"/>';
  b+='<g filter="url(#sh)"><rect x="20" y="22" width="300" height="100" rx="50" fill="url(#mtv)"/></g><rect x="25" y="27" width="290" height="90" rx="45" fill="url(#gy)"/><rect x="31" y="31" width="278" height="38" rx="19" fill="url(#gls)"/>';
  b+='<g transform="translate(98 52) scale(1.6)" fill="#1a1300"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></g>'+T(196,86,'TURBO',30,'#1a1300','middle',900,' letter-spacing="3"');
  b+=hbar(30,134,250,10,20,1)+T(334,143,'100%',11,'#eef0f2','end',800);
  return card(head(chb('A'),'Drive','Turbo · full power while held',chip('Held','a','zap'))+sv(340,150,b)+kv([['Power','100<small>%</small>','a'],['Let go','To 0'],['Type','Hold']]))+note('Baharu: butang besar bercahaya semasa ditekan, jalur LED kuasa di bawah, jenis butang dipapar.')};
/* 8 Switch SPDT */
S[8]=function(){var b='';b+=well(70,20,200,72,36);b+='<g filter="url(#sh)"><rect x="78" y="28" width="90" height="56" rx="28" fill="url(#gy)"/></g><rect x="82" y="31" width="82" height="22" rx="11" fill="url(#gls)"/>'+T(123,62,'◀ A',18,'#1a1300','middle',900);
  b+=T(220,62,'B ▶',18,'#5a626e','middle',800)+T(170,62,'·',18,'#3a414c');
  b+='<circle cx="30" cy="56" r="14" fill="url(#hr)"/><circle cx="30" cy="56" r="7" fill="#E24B4A" filter="url(#gl2)"/>'+T(30,90,'A Drive',11,'#ff9a99')+'<circle cx="310" cy="56" r="7" fill="'+OFF+'"/>'+T(310,90,'B Steer',11,'#7d8694');
  return card(head(chb('A+B'),'Drive / Steering','Switch · one or the other, never both',chip('A on','r'))+sv(340,104,b)+kv([['A Drive','100<small>%</small>','r'],['B Steering','Off'],['Middle','Both off']]))+note('Baharu: suis tiga kedudukan (A · tengah · B) dengan lampu penunjuk setiap sisi.')};
/* 9 Auto-stop */
S[9]=function(){var b='',cx=70,cy=70;b+=bezel(cx,cy,62,4)+segs(cx,cy,56,9,0,360,40,function(i,t){return t<=.6?'#5fd3aa':null},3.2);
  b+=T(cx,cy+8,'12',30,'#eef0f2','middle',800)+T(cx,cy+26,'s left',11,'#8a93a0');
  b+=T(150,50,'ON',28,'#5fd3aa','start',800,' filter="url(#gl2)"')+T(150,74,'Stops by itself after 20 s',12,'#c9ced6','start',600)+T(150,94,'Tap to stop now',11,'#7d8694','start',500);
  return card(head(chb('A'),'Drive','Auto-stop · runs for a set time',chip('20 s','y','timer'))+sv(340,140,b)+btns([['',"minus"],['Stop','circle-stop','bp'],['',"plus"]]).replace('<div class="bg">'+ic('minus'),'<div class="bg sm">'+ic('minus')).replace('<div class="bg">'+ic('plus'),'<div class="bg sm">'+ic('plus')))+note('Baharu: cincin kiraan detik masa yang tinggal, butang −/+ untuk tukar had masa.')};
/* 10 Ramp */
S[10]=function(){var b='';b+=well(4,4,332,98,12)+grid(16,14,324,92,8,4);
  b+='<path d="M16 92 L170 92 L246 53 L324 53 L324 92 Z" fill="url(#ay)"/><path d="M16 92 L170 92 L246 53 L324 53" fill="none" stroke="#ffd84a" stroke-width="2.4" filter="url(#gl2)"/>';
  b+='<circle cx="222" cy="65" r="5" fill="#ffd84a" filter="url(#gl2)"/>'+T(214,48,'now 34%',10.5,'#ffd84a','end')+T(320,47,'50%',10.5,'#eef0f2','end')+T(208,86,'4 s',10,'#7d8694');
  return card(head(chb('A'),'Drive','Ramp · speeds up slowly',chip('50% · 4 s','y'))+sv(340,106,b)+btns([['Reverse','chevron-left'],['Stop','square','bp'],['Forward','chevron-right']]))+note('Baharu: graf landai menunjuk kelajuan naik dalam 4 s dan kedudukan sekarang.')};
/* 11 Arc meter */
S[11]=function(){var b='',cx=170,cy=112;b+='<circle cx="'+cx+'" cy="'+cy+'" r="100" fill="url(#fc)"/>'+segs(cx,cy,100,18,-135,135,36,ringF(.62),5);
  b+=ticks(cx,cy,76,-135,135,10,6,'#3a414c');var m=P(cx,cy,-135+270*.78,104);b+='<circle cx="'+m[0]+'" cy="'+m[1]+'" r="4" fill="#E24B4A" filter="url(#gl2)"/>';
  b+=T(cx,cy+10,'62',54,'#f3f4f6','middle',800)+T(cx,cy+34,'% POWER',11,'#8a93a0','middle',700,' letter-spacing="2"')+T(cx-74,cy+84,'0',11,'#7d8694')+T(cx+74,cy+84,'100',11,'#7d8694');
  return card(head(chb('A'),'Drive','Arc meter · power now',chip('Forward','g'))+sv(340,206,b)+kv([['Now','62<small>%</small>','y'],['Peak','78<small>%</small>','r'],['Average','41<small>%</small>']]))+note('Baharu: cincin LED 270° bercahaya, tanda puncak merah, bacaan sekarang / puncak / purata.')};
/* 12 Tachometer */
S[12]=function(){var b='',cx=170,cy=110,R=100;b+=bezel(cx,cy,R,6);
  b+='<path d="'+arc(cx,cy,R-14,90,135)+'" fill="none" stroke="#E24B4A" stroke-width="8" opacity=".75" filter="url(#gl2)"/><path d="'+arc(cx,cy,R-14,-135,-90)+'" fill="none" stroke="#E24B4A" stroke-width="8" opacity=".75" filter="url(#gl2)"/>';
  b+=ticks(cx,cy,R-8,-135,135,20,7,'#8a93a0',1.2)+ticks(cx,cy,R-8,-135,135,4,13,'#e8e8ea',2.2);
  [['100',-135],['50',-67.5],['0',0],['50',67.5],['100',135]].forEach(function(q){var p=P(cx,cy,q[1],Math.abs(q[1])>100?R-30:R-34);b+=T(p[0],p[1]+4,q[0],12,'#c9ced6')});
  b+=T(cx-36,cy-36,'REV',9.5,'#7d8694')+T(cx+36,cy-36,'FWD',9.5,'#5fd3aa');
  var a=135*.62,n=P(cx,cy,a,R-22),t=P(cx,cy,a+180,16);b+='<line x1="'+t[0]+'" y1="'+t[1]+'" x2="'+n[0]+'" y2="'+n[1]+'" stroke="#ff8a2a" stroke-width="4" stroke-linecap="round" filter="url(#gl2)"/>';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="11" fill="url(#kn)" stroke="url(#mt)" stroke-width="2"/>';
  b+='<rect x="'+(cx-34)+'" y="'+(cy+26)+'" width="68" height="26" rx="8" fill="#07090c" stroke="#2a313b"/>'+T(cx,cy+45,'+62%',16,'#ffd84a','middle',800);
  return card(head(chb('A'),'Drive','Tachometer · needle −100 to +100',chip('Forward','g'))+sv(340,220,b)+kv([['Power','+62<small>%</small>','y'],['Peak','+78<small>%</small>','r'],['Way','Forward','g']]))+note('Baharu: bingkai logam, zon merah di hujung skala, jarum bercahaya, paparan digital di dalam dail.')};
/* 13 LED meter */
S[13]=function(){var b='';b+=well(110,4,120,232,14)+vbar(128,16,84,208,24,.62,1);
  b+='<line x1="118" y1="120" x2="222" y2="120" stroke="#e8e8ea" stroke-width="1.6"/>';
  [['+100',22],['+50',70],['0',124],['−50',176],['−100',226]].forEach(function(q){b+=T(100,q[1],q[0],11,'#7d8694','end')});
  b+='<rect x="128" y="'+(120-104*.78-2)+'" width="84" height="3" rx="1.5" fill="#E24B4A" filter="url(#gl2)"/>'+T(240,120-104*.78+3,'peak 78',10.5,'#ff9a99','start');
  b+=T(246,110,'+62',30,'#f3f4f6','start',800)+T(248,130,'% POWER',10,'#8a93a0','start',700);
  return card(head(chb('A'),'Drive','LED meter · up forward, down reverse',chip('Forward','g'))+sv(340,240,b))+note('Baharu: tiang LED tebal dua arah, garisan sifar terang, tanda puncak merah, nombor besar di sisi.')};
/* 14 LED arrows */
S[14]=function(){var b='',A=['00011000','00111100','01111110','11111111','00011000','00011000','00011000','00011000'],x0=100,y0=14,s=18;
  b+='<rect x="84" y="0" width="172" height="172" rx="18" fill="#05070a" stroke="url(#mt)" stroke-width="3"/>';
  for(var r=0;r<8;r++)for(var q=0;q<8;q++){var on=A[r][q]==='1',x=x0+q*s+9,y=y0+r*s+9;b+=on?'<circle cx="'+x+'" cy="'+y+'" r="7.4" fill="#ffd84a" filter="url(#gl2)"/><circle cx="'+(x-2)+'" cy="'+(y-2)+'" r="2.2" fill="#fff7c2"/>':'<circle cx="'+x+'" cy="'+y+'" r="7" fill="#161a20"/>'}
  b+='<rect x="84" y="0" width="172" height="80" rx="18" fill="url(#gls)" opacity=".6"/>';
  b+=T(40,80,'A',22,'#ff8a89','middle',800)+T(40,100,'+62',13,'#eef0f2')+T(300,80,'B',22,'#5fd3aa','middle',800)+T(300,100,'0',13,'#eef0f2');
  return card(head(chb('A+B'),'Drive / Steering','LED arrows · shows the way it moves',chip('Forward','y'))+sv(340,176,b)+'<div class="mt8">'+seg(['Amber','Green','Red'],0,'sm')+'</div>')+note('Baharu: matriks 8×8 bercahaya dengan kilau kaca, bacaan A dan B di kiri kanan, pilihan warna LED.')};
/* 15 LED bars */
S[15]=function(){var b='';b+=well(30,4,280,200,14);var V=[.62,-.35,.4,.8],N=['A','B','C','D'],C=['#ff8a89','#5fd3aa','#7cb6ef','#ffc56b'];
  V.forEach(function(v,i){var x=56+i*64;b+=vbar(x,16,36,176,20,v,1)+T(x+18,226,N[i],16,C[i],'middle',800)+T(x+18,244,(v>0?'+':'')+Math.round(v*100),12,'#c9ced6')});
  b+='<line x1="40" y1="104" x2="300" y2="104" stroke="#e8e8ea" stroke-width="1.4" opacity=".8"/>';
  return card(head(chb('4ch'),'Drive · Steering · Boom · Winch','LED bars · four channels at once',chip('Live','g','activity'))+sv(340,250,b))+note('Baharu: bar LED dua arah lebih besar dan bercahaya, nilai setiap saluran di bawah huruf.')};
/* 16 Turn signals */
S[16]=function(){var b='';b+=well(4,4,332,120,18);
  b+='<path d="M90 30 L30 64 L90 98 Z" fill="#1a1e25" stroke="#2a313b"/>';
  b+='<path d="M250 30 L310 64 L250 98 Z" fill="#EF9F27" filter="url(#gl3)"/><path d="M250 30 L310 64 L250 98 Z" fill="#ffb347"/><path d="M254 40 L296 64 L254 64 Z" fill="#fff" opacity=".25"/>';
  for(var i=0;i<5;i++){var on=i>=2;b+='<circle cx="'+(130+i*20)+'" cy="64" r="6" fill="'+(on?'#EF9F27':'#1a1e25')+'"'+(on?' filter="url(#gl2)"':'')+'/>'}
  b+=T(170,112,'Turning right · B Steering +35',11.5,'#ffc56b');
  return card(head(chb('B'),'Steering','Turn signals · blink with the steering',chip('Right','a'))+sv(340,128,b)+kv([['Blinks at','±20<small>%</small>'],['Speed','1.4<small> Hz</small>'],['Hazard','Off']]))+note('Baharu: anak panah ambar bercahaya berkelip, titik bergerak ke arah belok, tetapan kelip di kad.')};
/* 17 Gear LED */
S[17]=function(){var b='';b+=well(4,4,332,150,18);['R','N','1','2','3'].forEach(function(g,i){var x=20+i*62,on=i===3;
  b+='<rect x="'+x+'" y="18" width="54" height="74" rx="10" fill="'+(on?'url(#gy)':'#10131a')+'" stroke="'+(on?'#fff3b0':'#232931')+'"'+(on?' filter="url(#gl2)"':'')+'/>'+T(x+27,70,g,40,on?'#1a1300':'#2e3540','middle',900)});
  for(var i=0;i<11;i++){var on=i<7,c=i<6?'#1D9E75':i<8?'#EF9F27':'#E24B4A';b+='<circle cx="'+(28+i*28.4)+'" cy="118" r="8" fill="'+(on?c:OFF)+'"'+(on?' filter="url(#gl2)"':'')+'/>'}
  b+=T(170,146,'Gear 2 · 62% of top speed',11,'#8a93a0');
  return card(head(chb('A'),'Drive','Gear LED · gear and power lights',chip('Gear 2','y'))+sv(340,158,b))+note('Baharu: gear aktif menyala seperti kaca belakang, lampu tukar gear hijau → ambar → merah.')};
/* 18 Light panel */
S[18]=function(){var r=function(ch,n,on,s){return '<div class="lt'+(on?' on':'')+'">'+chb(ch)+'<div><b>'+n+'</b><small>'+s+'</small></div><span class="sw'+(on?' on':'')+'"></span></div>'};
  return card(head(ibx('lightbulb'),'Lights','Light panel · every light in one place',chip('2 of 3 on','y'))+'<div style="display:flex;flex-direction:column;gap:8px">'+r('E','Rear lights',1,'On · 80%')+r('F','Headlights',1,'Blink')+r('C','Cab light',0,'Off')+'</div>'+btns([['All on','sun'],['All off','moon']]))+note('Baharu: setiap lampu satu baris dengan suis, status kecerahan / kelip, butang semua hidup / mati.')};
/* 19 Message strip */
S[19]=function(){var b='',txt='CRUISE 62% · HUB OK';b+='<rect x="2" y="2" width="336" height="64" rx="12" fill="#05070a" stroke="url(#mt)" stroke-width="2.5"/>';
  for(var x=12;x<330;x+=7)for(var y=12;y<60;y+=7) b+='<circle cx="'+x+'" cy="'+y+'" r="1.3" fill="#151a12"/>';
  b+='<text x="170" y="46" font-size="22" font-weight="800" text-anchor="middle" fill="#ffd84a" letter-spacing="1" filter="url(#gl2)" style="font-family:var(--f-mono)">'+txt+'</text>';
  b+='<rect x="4" y="4" width="332" height="26" rx="10" fill="url(#gls)" opacity=".5"/>';
  return card(head(ibx('message-square-text'),'Message strip','Scrolling text · shows what matters now',chip('Live','g'))+sv(340,68,b)+'<div class="nb" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">'+chip('Cruise','y','check')+chip('Hub status','y','check')+chip('Battery','','')+chip('Speed','','')+'</div>')+note('Baharu: papan dot-matriks ambar bercahaya dengan bingkai logam, pilih apa yang dipapar dengan cip.')};
/* 20 Scope */
S[20]=function(){var b='';b+='<rect x="2" y="2" width="336" height="168" rx="14" fill="url(#scr)" stroke="url(#mt)" stroke-width="2.5"/>'+grid(14,14,326,158,10,6,'#13241c');
  b+='<line x1="14" y1="86" x2="326" y2="86" stroke="#1f3b2e" stroke-width="1.4"/>';
  var pts=[],pb=[];for(var i=0;i<=60;i++){var x=14+i*5.2,t=i/60,y=86-(t<.5?0:t<.62?(t-.5)/.12*62:62)*1.1+Math.sin(i*1.3)*1.2;pts.push([x,y]);pb.push([x,86+(t<.3?0:t<.7?Math.sin((t-.3)/.4*Math.PI)*35:0)*1.1])}
  b+='<path d="'+poly(pb)+'" fill="none" stroke="#4DA3E0" stroke-width="2" filter="url(#gl2)" opacity=".85"/><path d="'+poly(pts)+'" fill="none" stroke="#5fd3aa" stroke-width="2.4" filter="url(#gl2)"/>';
  b+='<circle cx="326" cy="'+pts[60][1]+'" r="4.5" fill="#7ff0c8" filter="url(#gl2)"/>'+T(20,26,'+100',10,'#3f7a62','start')+T(20,154,'−100',10,'#3f7a62','start')+T(322,154,'10 s',10,'#3f7a62','end')+T(70,140,'A +62',11,'#5fd3aa','start',800)+T(124,140,'B −35',11,'#7cb6ef','start',800);
  return card(head(chb('A+B'),'Drive / Steering','Scope · last 10 seconds',chip('Recording','r','circle-dot'))+sv(340,172,b)+btns([['','chevron-left'],['','circle-dot'],['','square'],['','pause'],['','chevron-right']],'b5'))+note('Baharu: skrin osiloskop hijau bercahaya, dua surih (A dan B), label skala, butang kawalan sebaris.')};
/* 21 Dial */
S[21]=function(){var b='',cx=170,cy=112;b+=segs(cx,cy,104,16,-135,135,36,ringF(.62),5)+ticks(cx,cy,82,-135,135,10,5,'#3a414c');
  b+=knob(cx,cy,64,-135+270*.62)+T(cx,cy+90,'62%',20,'#f3f4f6','middle',800);
  b+=T(cx-96,cy+96,'0',11,'#7d8694')+T(cx+96,cy+96,'100',11,'#7d8694');
  return card(head(chb('A'),'Drive','Dial · turn to set power, it stays',chip('62%','y'))+sv(340,214,b)+kv([['Set','62<small>%</small>','y'],['Step','5<small>%</small>'],['Way','Forward','g']]))+note('Baharu: tombol logam berkilat dengan cincin LED 270°, nilai di bawah tombol.')};
/* 22 Dial selector */
S[22]=function(){var b='',cx=170,cy=104,L=['Off','Walk','Slow','Mid','Fast','Max'],sel=3;b+=bezel(cx,cy,58,4);
  L.forEach(function(l,i){var a=-112+i*44.8,p=P(cx,cy,a,76),q=P(cx,cy,a,96),on=i===sel;b+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(on?6:4)+'" fill="'+(on?'#ffd84a':'#3a414c')+'"'+(on?' filter="url(#gl2)"':'')+'/>'+T(q[0],q[1]+4,l,11.5,on?'#ffd84a':'#8a93a0','middle',on?800:600)});
  b+=knob(cx,cy,48,-112+sel*44.8);
  return card(head(ibx('settings-2'),'Hub 1 speed','Dial selector · six steps',chip('Mid · 60%','y'))+sv(340,180,b)+kv([['Step','Mid','y'],['Power','60<small>%</small>'],['Steps','6']]))+note('Baharu: setiap kedudukan bernama dan menyala, tombol logam, kuasa setiap langkah ditunjuk.')};
/* 23 Gear */
S[23]=function(){var b='',G=[['R','−50'],['N','0'],['1','33'],['2','66'],['3','100']];b+=well(4,4,332,96,16);
  G.forEach(function(g,i){var x=14+i*64,on=i===3;b+='<g filter="url(#sh)"><rect x="'+x+'" y="14" width="56" height="58" rx="12" fill="'+(on?'url(#gy)':'url(#pn)')+'" stroke="'+(on?'#fff3b0':'#353c47')+'"/></g>'+(on?'<rect x="'+x+'" y="14" width="56" height="58" rx="12" fill="none" stroke="#ffd84a" stroke-width="2" filter="url(#gl3)" opacity=".7"/>':'')+'<rect x="'+(x+3)+'" y="17" width="50" height="24" rx="9" fill="url(#gls)"/>'+T(x+28,54,g[0],28,on?'#1a1300':'#c9ced6','middle',900)+T(x+28,90,g[1]+'%',10.5,on?'#ffd84a':'#6b7380','middle',700)});
  return card(head(chb('A'),'Drive','Gear · tap a gear, power follows',chip('Gear 2 · 66%','y'))+sv(340,104,b))+note('Baharu: butang gear timbul seperti kekunci, kuasa setiap gear ditulis di bawah.')};
/* 24 Steering wheel */
S[24]=function(){var b='',cx=170,cy=120,a=-35*1.2;b+=segs(cx,cy,112,12,-110,110,31,function(i,t){var u=t*2-1;return (u<=0&&u>=-.35)?'#5fd3aa':null},4);
  b+=T(cx-100,cy+104,'L',12,'#5fd3aa','middle',800)+T(cx+100,cy+104,'R',12,'#7d8694','middle',800);
  b+='<g transform="rotate('+a+' '+cx+' '+cy+')" filter="url(#sh)"><circle cx="'+cx+'" cy="'+cy+'" r="86" fill="none" stroke="#1a1d22" stroke-width="20"/><circle cx="'+cx+'" cy="'+cy+'" r="86" fill="none" stroke="url(#mtv)" stroke-width="14"/>';
  for(var g=0;g<24;g++){var p=P(cx,cy,g*15,80),q=P(cx,cy,g*15,92);b+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>'}
  b+='<path d="M'+(cx-80)+' '+(cy+10)+' Q'+cx+' '+(cy-10)+' '+(cx+80)+' '+(cy+10)+' L'+(cx+18)+' '+(cy+18)+' L'+(cx+10)+' '+(cy+82)+' L'+(cx-10)+' '+(cy+82)+' L'+(cx-18)+' '+(cy+18)+'Z" fill="url(#kn)" stroke="#0d1015"/>';
  b+='<rect x="'+(cx-7)+'" y="'+(cy-96)+'" width="14" height="18" rx="4" fill="url(#gy)" filter="url(#gl2)"/><circle cx="'+cx+'" cy="'+cy+'" r="26" fill="url(#kn)" stroke="url(#mt)" stroke-width="2"/></g>';
  b+=T(cx,cy+7,'−35',18,'#5fd3aa','middle',800);
  return card(head(chb('B'),'Steering','Steering wheel · turn to steer',chip('Left 35%','g'))+sv(340,240,b)+kv([['Angle','−35<small>%</small>','g'],['Turn','90<small>°</small>'],['Release','Centre']]))+note('Baharu: stereng logam bertekstur dengan penanda kuning di atas, cincin LED arah belok.')};
/* 25 Gear lever */
S[25]=function(){var b='',G=['3','2','1','N','R'],sel=1;b+='<rect x="110" y="6" width="120" height="226" rx="20" fill="url(#pn)" stroke="url(#mt)" stroke-width="2.5" filter="url(#sh)"/><rect x="164" y="24" width="12" height="190" rx="6" fill="#05070a" stroke="#000"/>';
  G.forEach(function(g,i){var y=34+i*44,on=i===sel;b+='<line x1="148" y1="'+y+'" x2="192" y2="'+y+'" stroke="#2e3540" stroke-width="2"/>'+T(132,y+7,g,19,on?'#ffd84a':'#7d8694','middle',900,on?' filter="url(#gl2)"':'')+T(256,y+5,['100%','66%','33%','0','−50%'][i],11,on?'#ffd84a':'#5a626e','start',700)});
  var y=34+sel*44;b+='<circle cx="170" cy="'+(y+4)+'" r="24" fill="#000" opacity=".5" filter="url(#gl3)"/><circle cx="170" cy="'+y+'" r="22" fill="url(#ky)" stroke="#6b4a00"/><ellipse cx="164" cy="'+(y-8)+'" rx="10" ry="5" fill="#fff" opacity=".5"/>'+T(170,y+6,'2',16,'#5a3c00','middle',900);
  return card(head(chb('A'),'Drive','Gear lever · push up or pull down',chip('Gear 2','y'))+sv(340,238,b))+note('Baharu: pintu gear dalam panel logam, tombol bola emas, kuasa setiap gear di sebelah kanan.')};
/* 26 D-pad */
S[26]=function(){var b='',cx=170,cy=110,u=46;b+='<circle cx="'+cx+'" cy="'+cy+'" r="104" fill="url(#fc)" stroke="url(#mt)" stroke-width="3" filter="url(#sh)"/>';
  b+=key(cx-u/2-2,cy-u*1.5-6,u+4,u,'▲',1)+key(cx-u/2-2,cy+u/2+6,u+4,u,'▼',0)+key(cx-u*1.5-6,cy-u/2-2,u,u+4,'◀',0)+key(cx+u/2+6,cy-u/2-2,u,u+4,'▶',0);
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="18" fill="url(#kn)" stroke="#0d1015"/>';
  return card(head(chb('A+B'),'Drive / Steering','D-pad · car keys, 70% power',chip('Forward','y'))+sv(340,220,b)+kv([['A Drive','+70<small>%</small>','y'],['B Steering','0'],['Mode','Car']]))+note('Baharu: pad silang dalam bingkai bulat logam, kekunci yang ditekan menyala kuning.')};
/* 27 XY pad */
S[27]=function(){var b='',x0=60,y0=6,W=220,px=x0+W*.33,py=y0+W*.19;b+='<rect x="'+x0+'" y="'+y0+'" width="'+W+'" height="'+W+'" rx="16" fill="url(#scr)" stroke="url(#mt)" stroke-width="2.5"/>'+grid(x0+10,y0+10,x0+W-10,y0+W-10,8,8,'#16211b');
  b+='<line x1="'+(x0+W/2)+'" y1="'+(y0+10)+'" x2="'+(x0+W/2)+'" y2="'+(y0+W-10)+'" stroke="#2a3f33"/><line x1="'+(x0+10)+'" y1="'+(y0+W/2)+'" x2="'+(x0+W-10)+'" y2="'+(y0+W/2)+'" stroke="#2a3f33"/>';
  b+='<path d="M'+(x0+W/2)+' '+(y0+W/2)+' C'+(x0+W*.45)+' '+(y0+W*.4)+' '+(x0+W*.38)+' '+(y0+W*.3)+' '+px+' '+py+'" fill="none" stroke="#ffd84a" stroke-width="3" stroke-linecap="round" opacity=".45" filter="url(#gl2)"/>';
  b+='<line x1="'+px+'" y1="'+(y0+10)+'" x2="'+px+'" y2="'+(y0+W-10)+'" stroke="#ffd84a" stroke-dasharray="3 4" opacity=".5"/><line x1="'+(x0+10)+'" y1="'+py+'" x2="'+(x0+W-10)+'" y2="'+py+'" stroke="#ffd84a" stroke-dasharray="3 4" opacity=".5"/>'+puck(px,py,16);
  b+=vbar(26,y0+10,14,W-20,16,.62,1)+T(33,y0+W+14,'A',12,'#ff8a89','middle',800)+hbar(x0,y0+W+8,W,10,20,-.35,1)+T(x0+W+14,y0+W+17,'B',12,'#5fd3aa','start',800);
  return card(head(chb('A+B'),'Drive / Steering','XY pad · slide your finger anywhere',chip('Stays','y'))+sv(340,250,b)+kv([['A (up)','+62<small>%</small>','g'],['B (side)','−35<small>%</small>','b'],['Let go','Stays']]))+note('Baharu: skrin grid hijau gelap, garis sasaran dan jejak jari, bar LED A (tegak) dan B (melintang).')};
/* 28 Crossfader */
S[28]=function(){var b='',v=.3;b+=vbar(20,8,26,140,14,.7)+T(33,168,'A',14,'#ff8a89','middle',800)+T(33,184,'70%',11,'#c9ced6');
  b+=vbar(294,8,26,140,14,.3)+T(307,168,'B',14,'#5fd3aa','middle',800)+T(307,184,'30%',11,'#c9ced6');
  b+=T(170,40,'70 : 30',30,'#f3f4f6','middle',800)+T(170,60,'BALANCE',10,'#8a93a0','middle',700,' letter-spacing="2"');
  b+=well(66,96,208,34,17);for(var i=0;i<=10;i++){var x=80+i*18;b+='<line x1="'+x+'" y1="138" x2="'+x+'" y2="'+(i%5?143:148)+'" stroke="#4a5260"/>'}
  var kx=80+180*v;b+='<g filter="url(#sh)"><rect x="'+(kx-18)+'" y="90" width="36" height="46" rx="8" fill="url(#mtv)"/></g><rect x="'+(kx-14)+'" y="94" width="28" height="38" rx="6" fill="url(#kn)"/><line x1="'+kx+'" y1="98" x2="'+kx+'" y2="128" stroke="#ffd84a" stroke-width="3" filter="url(#gl2)"/>';
  b+=T(80,170,'A',11,'#7d8694')+T(260,170,'B',11,'#7d8694');
  return card(head(chb('A+B'),'Drive / Steering','Crossfader · share power between two',chip('Power 80%','y'))+sv(340,190,b)+seg(['Full in centre','Equal power'],0,'sm mt8'))+note('Baharu: fader gaya DJ dengan meter A dan B di kedua sisi, nisbah besar di tengah.')};
/* 29 Camera */
S[29]=function(){var b='';b+='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a3a"/><stop offset=".55" stop-color="#2c3a44"/><stop offset=".56" stop-color="#3a3326"/><stop offset="1" stop-color="#17130d"/></linearGradient></defs>';
  b+='<rect x="2" y="2" width="336" height="200" rx="16" fill="url(#sky)" stroke="url(#mt)" stroke-width="2.5"/>';
  b+='<path d="M110 202 Q150 140 165 112 M230 202 Q190 140 175 112" stroke="#ffd84a" stroke-width="2" fill="none" opacity=".7"/>';
  b+='<g transform="rotate(-6 170 110)"><line x1="90" y1="110" x2="150" y2="110" stroke="#fff" stroke-width="1.6" opacity=".8"/><line x1="190" y1="110" x2="250" y2="110" stroke="#fff" stroke-width="1.6" opacity=".8"/></g><circle cx="170" cy="110" r="5" fill="none" stroke="#fff" stroke-width="1.4"/>';
  b+='<rect x="12" y="12" width="62" height="22" rx="11" fill="rgba(0,0,0,.55)"/><circle cx="26" cy="23" r="5" fill="#E24B4A" filter="url(#gl2)"/>'+T(52,27.5,'REC',11,'#fff','middle',800);
  b+='<rect x="246" y="12" width="82" height="22" rx="11" fill="rgba(0,0,0,.55)"/>'+T(287,27.5,'Tilt −6°',11,'#ffd84a','middle',800);
  b+='<rect x="12" y="160" width="316" height="32" rx="12" fill="rgba(0,0,0,.6)"/>'+T(24,181,'A',12,'#ff8a89','start',800)+hbar(40,171,100,10,12,.62)+T(150,181,'+62',12,'#fff','start',800)+T(186,181,'B',12,'#5fd3aa','start',800)+hbar(202,171,84,10,10,.35)+T(318,181,'−35',12,'#fff','end',800);
  return card(head(ibx('camera'),'Camera','Phone camera with drive readings on top',chip('IP camera','g','wifi'))+sv(340,204,b)+btns([['','scan-line'],['','camera'],['Rec','circle-dot','bp'],['','repeat']],'b5'))+note('Baharu: HUD atas video (REC, condong, bar A dan B), butang foto / rakam di bawah. Gambar pemandangan hanya contoh.')};
/* 30 Rotor */
S[30]=function(){var b='',cx=110,cy=100;b+=segs(cx,cy,96,10,0,360,40,ringF(.62,'#1D9E75'),3.6)+bezel(cx,cy,80,5);
  b+='<g opacity=".95">';for(var i=0;i<14;i++){b+='<path d="M'+cx+' '+cy+' Q'+(cx+30)+' '+(cy-30)+' '+(cx+8)+' '+(cy-72)+' Q'+(cx-6)+' '+(cy-40)+' '+cx+' '+cy+'Z" fill="url(#mtv)" stroke="#1a1d22" stroke-width=".6" transform="rotate('+(i*360/14)+' '+cx+' '+cy+')"/>'}b+='</g>';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="72" fill="none" stroke="#000" stroke-width="12" opacity=".25"/><circle cx="'+cx+'" cy="'+cy+'" r="18" fill="url(#kn)" stroke="url(#mt)" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="6" fill="#ffd84a" filter="url(#gl2)"/>';
  b+='<path d="'+arc(cx,cy,88,20,80)+'" fill="none" stroke="#ffd84a" stroke-width="2.4" filter="url(#gl2)"/>';
  b+=T(232,74,'62',40,'#f3f4f6','start',800)+T(234,96,'% SPEED',10,'#8a93a0','start',700,' letter-spacing="1.5"')+T(234,128,'≈ 940 rpm',13,'#ffd84a','start',700)+T(234,148,'clockwise',11,'#7d8694','start',600);
  return card(head(chb('A'),'Drive','Rotor · spins as fast as the motor',chip('Spinning','g','fan'))+sv(340,200,b))+note('Baharu: kipas logam berbilah dengan cincin LED kelajuan, anggaran rpm dan arah putaran.')};
/* 31 Motor axle */
S[31]=function(){var b='',cx=96,cy=96;b+=bezel(cx,cy,86,5)+'<g transform="rotate(25 '+cx+' '+cy+')"><circle cx="'+cx+'" cy="'+cy+'" r="70" fill="#4a4e54" stroke="#0b0b0b" stroke-width="2"/>';
  [[0,-34],[34,0],[0,34],[-34,0]].forEach(function(q){b+='<circle cx="'+(cx+q[0])+'" cy="'+(cy+q[1])+'" r="13" fill="#16181b" stroke="#c9ced6" stroke-width="3"/>'});
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="16" fill="#95571E"/><rect x="'+(cx-4)+'" y="'+(cy-12)+'" width="8" height="24" fill="#1b1208"/><rect x="'+(cx-12)+'" y="'+(cy-4)+'" width="24" height="8" fill="#1b1208"/></g>';
  b+='<path d="'+arc(cx,cy,80,-30,60)+'" fill="none" stroke="#ffd84a" stroke-width="3" filter="url(#gl2)"/>';var p=P(cx,cy,60,80);b+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="5" fill="#ffd84a" filter="url(#gl2)"/>';
  b+=T(206,62,'+12.4',30,'#f3f4f6','start',800)+T(208,82,'TURNS',10,'#8a93a0','start',700,' letter-spacing="2"')+T(208,114,'62% power',13,'#5fd3aa','start',700)+T(208,134,'angle 145°',12,'#ffd84a','start',600)+hbar(206,150,124,10,14,.62);
  return card(head(chb('A'),'Drive','Motor axle · how far it has turned',chip('Forward','g'))+sv(340,196,b)+btns([['Zero turns','rotate-cw']]))+note('Baharu: roda Technic dalam bingkai logam, anak panah arah, kiraan pusingan dan sudut.')};
/* 32 Swing angle */
S[32]=function(){var b='',cx=110,cy=110;b+=bezel(cx,cy,98,5)+ticks(cx,cy,92,0,360,36,6,'#3a414c');
  [['0°',0],['90°',90],['180°',180],['−90°',270]].forEach(function(q){var p=P(cx,cy,q[1],72);b+=T(p[0],p[1]+4,q[0],10,'#7d8694')});
  b+='<path d="'+arc(cx,cy,84,0,17)+'" fill="none" stroke="#ffd84a" stroke-width="6" filter="url(#gl2)"/>';
  [-60,45,120].forEach(function(a,i){var p=P(cx,cy,a,92);b+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="8" fill="#14181f" stroke="#5fd3aa" stroke-width="1.6"/>'+T(p[0],p[1]+3.5,'P'+(i+1),8,'#5fd3aa','middle',800)});
  b+='<g transform="rotate(17 '+cx+' '+cy+')"><rect x="'+(cx-26)+'" y="'+(cy-24)+'" width="52" height="48" rx="8" fill="#e0a800" stroke="#5a3c00"/><rect x="'+(cx-8)+'" y="'+(cy-80)+'" width="16" height="60" rx="4" fill="#ffc400" stroke="#5a3c00"/><rect x="'+(cx-20)+'" y="'+(cy-18)+'" width="18" height="18" rx="3" fill="#2a303b"/></g>';
  b+=T(236,80,'17°',40,'#f3f4f6','start',800)+T(238,102,'RIGHT OF FRONT',9.5,'#8a93a0','start',700,' letter-spacing="1"')+T(238,132,'17°/s turning',12,'#ffd84a','start',600)+T(238,152,'Stops at ±170°',11,'#7d8694','start',500);
  return card(head(chb('C'),'Slewing','Swing angle · which way the crane faces',chip('Turning','y'))+sv(340,214,b)+btns([['Save','plus'],['P1'],['P2'],['P3']]))+note('Baharu: pandangan atas kren di atas piring bersudut, titik P1-P3 pada cincin, had putaran ditunjuk.')};
/* 33 Winch */
S[33]=function(){var b='';b+='<rect x="4" y="40" width="104" height="96" rx="12" fill="url(#pn)" stroke="url(#mt)" stroke-width="2.5" filter="url(#sh)"/>';
  b+='<rect x="18" y="56" width="76" height="64" rx="10" fill="#c79a2c"/>';for(var i=0;i<9;i++) b+='<line x1="'+(22+i*8)+'" y1="56" x2="'+(30+i*8)+'" y2="120" stroke="rgba(0,0,0,.3)" stroke-width="2"/>';b+='<rect x="18" y="56" width="76" height="22" rx="8" fill="url(#gls)"/>';
  b+='<path d="M94 64 L136 26" stroke="#e8e8ea" stroke-width="2"/><circle cx="140" cy="24" r="10" fill="url(#kn)" stroke="url(#mt)" stroke-width="2"/><path d="M150 24 L150 132" stroke="#e8e8ea" stroke-width="2"/><path d="M150 132 v8 a7 7 0 1 1 -7 7" fill="none" stroke="#ffd84a" stroke-width="3" filter="url(#gl2)"/>';
  b+='<rect x="174" y="10" width="14" height="150" rx="7" fill="#05070a" stroke="#2a313b"/><rect x="174" y="10" width="14" height="72" rx="7" fill="#ffd84a" filter="url(#gl2)" opacity=".85"/>';
  for(var j=0;j<=5;j++) b+=T(194,14+j*29,(j*0.5).toFixed(1)+' m',9.5,'#7d8694','start');
  b+=T(332,64,'1.2 m',26,'#f3f4f6','end',800)+T(332,84,'ROPE OUT',9.5,'#8a93a0','end',700,' letter-spacing="1.5"')+T(332,112,'Letting out',12,'#5fd3aa','end',700);
  return card(head(chb('D'),'Winch','Winch · rope out and stops',chip('Letting out','g'))+sv(340,166,b)+btns([['Wind in','chevron-left'],['Let out','chevron-right','bp'],['','rotate-cw']]).replace('<div class="bg">'+ic('rotate-cw'),'<div class="bg sm">'+ic('rotate-cw'))+btns([['Save','plus'],['P1'],['P2'],['P3']]))+note('Baharu: dram tali berkilat, pembaris tali menegak dengan paras bercahaya, bacaan meter tali keluar.')};
/* 34 Pedals */
S[34]=function(){var b='';function pedal(x,y,w,h,col,lbl,on){var s='<g filter="url(#sh)"><rect x="'+x+'" y="'+(y+(on?8:0))+'" width="'+w+'" height="'+h+'" rx="14" fill="url(#mtv)"/></g><rect x="'+(x+5)+'" y="'+(y+5+(on?8:0))+'" width="'+(w-10)+'" height="'+(h-10)+'" rx="10" fill="#15181d"/>';
   for(var i=0;i<8;i++) s+='<rect x="'+(x+14)+'" y="'+(y+18+i*16+(on?8:0))+'" width="'+(w-28)+'" height="7" rx="3.5" fill="#262b33"/>';
   s+='<rect x="'+(x+14)+'" y="'+(y+10+(on?8:0))+'" width="'+(w-28)+'" height="4" rx="2" fill="'+col+'"'+(on?' filter="url(#gl2)"':'')+'/>'+T(x+w/2,y+h+28,lbl,14,col,'middle',800,' letter-spacing="2"');return s}
  b+=pedal(18,10,110,160,'#E24B4A','BRAKE',0)+pedal(212,10,110,160,'#5fd3aa','GAS',1);
  b+=vbar(152,14,36,168,14,.62);b+=T(170,206,'62%',13,'#ffd84a','middle',800);
  return card(head(chb('A'),'Drive','Pedals · press lower on GAS for more',chip('62%','y'))+sv(340,212,b)+kv([['Gas','62<small>%</small>','g'],['Brake','Off'],['Reverse','Brake']]))+note('Baharu: pedal logam bergerigi, pedal ditekan turun sedikit dan menyala, tiang LED kuasa di tengah.')};
/* 35 Fine step */
S[35]=function(){var b='';b+=well(100,4,140,92,16)+T(170,56,'+3',40,'#ffd84a','middle',800,' filter="url(#gl2)"')+T(170,80,'STEPS',10,'#8a93a0','middle',700,' letter-spacing="2"');
  b+=key(6,20,42,60,'«',0)+key(52,20,42,60,'‹',0)+key(246,20,42,60,'›',1)+key(292,20,42,60,'»',0);
  return card(head(chb('A'),'Drive','Fine step · tiny moves for lining up',chip('0.2 s at 40%','y'))+sv(340,100,b)+'<div class="mt8">'+seg([['0.1 s','fine'],['0.2 s','normal'],['0.5 s','big']],1)+'</div>')+note('Baharu: kiraan langkah besar di tengah, kekunci timbul, saiz langkah dipilih terus di kad.')};
/* 36 Timeline */
S[36]=function(){var b='',x0=40,x1=330,ph=.42;b+='<rect x="0" y="0" width="340" height="176" rx="14" fill="#07090c" stroke="#232931"/>'+grid(x0,10,x1,150,10,4,'#141920');
  function lane(y,c,pts,lab){var s=T(20,y+4,lab,13,c,'middle',800),pp=pts.map(function(p){return [x0+(x1-x0)*p[0]/5,y-p[1]*.5]});s+='<path d="'+poly(pp)+'" fill="none" stroke="'+c+'" stroke-width="2.6" filter="url(#gl2)"/>';pp.forEach(function(p){s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" fill="#07090c" stroke="'+c+'" stroke-width="1.6"/>'});return s}
  b+=lane(50,'#ff8a89',[[0,0],[1.5,60],[3.5,60],[5,0]],'A')+lane(116,'#5fd3aa',[[0,0],[2,-40],[4,40],[5,0]],'B');
  var px=x0+(x1-x0)*ph;b+='<line x1="'+px+'" y1="6" x2="'+px+'" y2="152" stroke="#ffd84a" stroke-width="2" filter="url(#gl2)"/><path d="M'+(px-6)+' 4 h12 l-6 8z" fill="#ffd84a"/>';
  for(var i=0;i<=5;i++) b+=T(x0+(x1-x0)*i/5,168,i+' s',10,'#6b7380');
  return card(head(ibx('list-video'),'Timeline 1','Timeline · plays moves in order',chip('2.1 / 5 s','y'))+sv(340,176,b)+btns([['','rewind'],['Play','play','bp'],['','repeat']]).replace('<div class="bg">'+ic('rewind'),'<div class="bg sm">'+ic('rewind')).replace('<div class="bg">'+ic('repeat'),'<div class="bg sm">'+ic('repeat')))+note('Baharu: lorong A dan B dengan titik kunci, kepala main bercahaya, pembaris masa 0-5 s.')};
/* 37 Session timer */
S[37]=function(){var b='',cx=60,cy=60;b+=bezel(cx,cy,54,4)+segs(cx,cy,48,8,0,360,30,function(i,t){return t<=12.6/15?(t>.8?'#EF9F27':'#1D9E75'):null},3);
  b+=T(cx,cy+6,'84%',17,'#eef0f2','middle',800)+T(cx,cy+22,'of 15 min',9,'#8a93a0');
  b+='<text x="132" y="76" font-size="52" font-weight="800" fill="#5fd3aa" filter="url(#gl2)" style="font-family:var(--f-mono)">12:35</text>'+T(134,100,'Alert at 15:00',11,'#8a93a0','start',600);
  return card(head(ibx('timer'),'Session timer','How long you have been playing',chip('Running','g'))+sv(340,120,b))+note('Baharu: cincin kemajuan ke had amaran (hijau ke ambar), jam digital bercahaya.')};
/* 38 Practice view */
S[38]=function(){var b='';b+='<rect x="0" y="0" width="340" height="230" rx="14" fill="#0a0d10" stroke="url(#mt)" stroke-width="2.5"/>'+grid(10,10,330,220,10,7,'#161b22');
  b+='<path d="M80 200 C 90 140 150 150 170 120 S 230 60 250 70" fill="none" stroke="#ffd84a" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round" opacity=".8"/>';
  [[110,70],[240,150],[60,120]].forEach(function(c){b+='<path d="M'+c[0]+' '+(c[1]-12)+' l8 18 h-16z" fill="#EF9F27" filter="url(#gl2)"/><rect x="'+(c[0]-10)+'" y="'+(c[1]+6)+'" width="20" height="4" rx="2" fill="#EF9F27"/>'});
  b+='<g transform="rotate(40 250 70)"><circle cx="250" cy="70" r="30" fill="url(#hl)"/><rect x="241" y="56" width="18" height="28" rx="5" fill="url(#gy)" stroke="#5a3c00"/><rect x="244" y="59" width="12" height="7" rx="2" fill="#2a303b"/></g>';
  b+='<rect x="12" y="12" width="96" height="26" rx="13" fill="url(#gy)"/>'+T(60,29.5,'PRACTICE',12,'#1a1300','middle',900,' letter-spacing="1.5"')+'<rect x="232" y="12" width="96" height="26" rx="13" fill="rgba(0,0,0,.6)" stroke="#2a313b"/>'+T(280,29.5,'3 cones',11.5,'#ffc56b','middle',800);
  return card(head(ibx('graduation-cap'),'Practice view','Drive a pretend model before the real one',chip('No hub needed','g'))+sv(340,232,b)+btns([['Back to middle','crosshair'],['New course','route']]))+note('Baharu: padang latihan dengan kon, jejak pemanduan, model bercahaya; butang tengah dan kursus baru.')};
/* 39 Tilt meter */
S[39]=function(){var b='',cx=170,cy=150,R=128;b+=bezel(cx,cy,R,6)+ticks(cx,cy,R-6,0,360,72,6,'#4a5260',1);
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(R-26)+'" fill="none" stroke="#E24B4A" stroke-width="5" filter="url(#gl2)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R-26)+'" fill="none" stroke="#E24B4A" stroke-width="16" opacity=".12"/>';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="'+((R-26)*27/35)+'" fill="none" stroke="#EF9F27" stroke-width="12" opacity=".14"/>';
  [10,20,30].forEach(function(d){var r=(R-26)*d/35;b+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="#2a313b" stroke-dasharray="2 5"/>'+T(cx+6,cy-r+12,d+'°',10,'#6b7380','start')});
  b+='<line x1="'+(cx-R+20)+'" y1="'+cy+'" x2="'+(cx+R-20)+'" y2="'+cy+'" stroke="#252b34"/><line x1="'+cx+'" y1="'+(cy-R+20)+'" x2="'+cx+'" y2="'+(cy+R-20)+'" stroke="#252b34"/>';
  var bx=cx+(R-26)*14/35,by=cy+(R-26)*6/35;b+='<path d="M'+cx+' '+cy+' L'+bx+' '+by+'" stroke="url(#ay)" stroke-width="10" stroke-linecap="round" opacity=".6"/>';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="none" stroke="#ffd84a" stroke-width="2"/>'+'<circle cx="'+bx+'" cy="'+by+'" r="22" fill="url(#hl)"/><circle cx="'+bx+'" cy="'+by+'" r="17" fill="url(#ky)" stroke="#6b4a00"/><ellipse cx="'+(bx-5)+'" cy="'+(by-6)+'" rx="7" ry="4" fill="#fff" opacity=".7"/>';
  var k=P(cx,cy,45,R-26);b+='<circle cx="'+k[0]+'" cy="'+k[1]+'" r="16" fill="#14181f" stroke="#E24B4A" stroke-width="2.4" filter="url(#gl2)"/>'+T(k[0],k[1]+4,'35°',11,'#ffb0af','middle',800);
  return card(head(ibx('crosshair'),'Tilt · Technic Hub','Bubble level · stops before it tips',chip('Stop on','g'))+sv(340,300,b)+kv([['Side','14° <small>right</small>'],['Front','6° <small>down</small>'],['Stops at','35°','r']])+btns([['Level here','crosshair'],['Drag red ring','move-horizontal']]))+note('Baharu (kecil): zon amaran ambar sebelum cincin merah, jejak gelembung. Selebihnya sama seperti lakaran yang awak luluskan (build 295).')};
/* 40 Real speed */
S[40]=function(){var b='',cx=170,cy=130,R=112,v=3.4/10;b+=segs(cx,cy,R,14,-125,125,40,ringF(v,'#ffd84a'),4.4)+ticks(cx,cy,R-22,-125,125,10,7,'#8a93a0',1.6);
  for(var i=0;i<=10;i+=2){var p=P(cx,cy,-125+25*i,R-44);b+=T(p[0],p[1]+4,i,12,'#c9ced6')}
  var a=-125+250*v,n=P(cx,cy,a,R-24),t=P(cx,cy,a+180,14);b+='<line x1="'+t[0]+'" y1="'+t[1]+'" x2="'+n[0]+'" y2="'+n[1]+'" stroke="#ffd84a" stroke-width="4" stroke-linecap="round" filter="url(#gl2)"/><circle cx="'+cx+'" cy="'+cy+'" r="10" fill="url(#kn)" stroke="url(#mt)" stroke-width="2"/>';
  b+=T(cx,cy+52,'3.4',34,'#f3f4f6','middle',800)+T(cx,cy+70,'KM/H',10,'#8a93a0','middle',700,' letter-spacing="2"');
  var od='',D=['0','0','1','2','7'];D.forEach(function(d,i){od+='<rect x="'+(96+i*30)+'" y="'+(cy+86)+'" width="26" height="34" rx="6" fill="'+(i===4?'url(#gy)':'#07090c')+'" stroke="#2a313b"/>'+T(109+i*30,cy+110,d,19,i===4?'#1a1300':'#e8e8ea','middle',800)});b+=od+T(254,cy+110,'m',13,'#8a93a0','start',700)+T(76,cy+110,'TRIP',10,'#8a93a0','end',700,' letter-spacing="1.5"');
  return card(head(ibx('gauge'),'Speed · Technic Hub','Real speed from the motor turns',chip('Live','g'))+sv(340,262,b)+kv([['Average','2.1<small>km/h</small>'],['Top','4.8<small>km/h</small>','y'],['Wheel','56<small>mm</small>']]))+note('Baharu: cincin LED kelajuan bercahaya mengelilingi jarum, odometer kekal. Build 295 sudah gaya pro; ini penambahbaikan kecil.')};
/* 41 E-Stop */
S[41]=function(){var b='',cx=170,cy=104;b+='<circle cx="'+cx+'" cy="'+cy+'" r="100" fill="url(#hz)" stroke="#0d1015" stroke-width="3"/><circle cx="'+cx+'" cy="'+cy+'" r="80" fill="#15181d" stroke="url(#mt)" stroke-width="3"/>';
  b+='<circle cx="'+cx+'" cy="'+(cy+8)+'" r="66" fill="#000" opacity=".55" filter="url(#gl3)"/><circle cx="'+cx+'" cy="'+cy+'" r="66" fill="url(#kr)" stroke="#5c0d0c" stroke-width="2"/><ellipse cx="'+cx+'" cy="'+(cy-30)+'" rx="44" ry="20" fill="#fff" opacity=".22"/>';
  b+=T(cx,cy+10,'STOP',30,'#fff','middle',900,' letter-spacing="2"')+T(cx,cy+32,'ALL MOTORS',9.5,'#ffd0cf','middle',700,' letter-spacing="1.5"');
  return card(head(ibx('octagon-x','r'),'E-Stop','Stops every motor at once',chip('Ready','g'))+sv(340,210,b)+kv([['Also on','Vol keys'],['After stop','Release'],['Hub','Stops']]))+note('Baharu: butang cendawan merah di atas cincin amaran kuning-hitam, seperti butang kecemasan mesin sebenar.')};
/* 42 Safety hold */
S[42]=function(){var b='',cx=170,cy=100;b+=segs(cx,cy,92,12,0,360,36,ringF(.7,'#1D9E75'),4.4)+bezel(cx,cy,74,4);
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="60" fill="url(#hg)"/>';for(var r=14;r<=46;r+=8) b+='<path d="'+arc(cx,cy,r,-150+r,150-r)+'" fill="none" stroke="#7ff0c8" stroke-width="2" stroke-linecap="round" opacity=".55"/>';
  b+=T(cx,cy+122,'HOLDING · motors free',12,'#5fd3aa','middle',800);
  return card(head(ibx('hand','g'),'Safety hold','Motors run only while you hold here',chip('Holding','g'))+sv(340,232,b))+note('Baharu: pad cap jari besar bercahaya hijau ketika dipegang, cincin LED menunjukkan pegangan aktif.')};
/* 43 Start / stop */
S[43]=function(){var b='',cx=170,cy=120;b+=segs(cx,cy,110,14,0,360,48,ringF(.35,'#ffd84a'),5)+'<circle cx="'+cx+'" cy="'+cy+'" r="90" fill="#0b0d10" stroke="url(#mt)" stroke-width="6" filter="url(#sh)"/>';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="74" fill="url(#kn)" stroke="#0d1015" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="64" fill="none" stroke="#ffd84a" stroke-width="3" filter="url(#gl2)"/><ellipse cx="'+cx+'" cy="'+(cy-34)+'" rx="46" ry="20" fill="url(#gls)"/>';
  b+='<g transform="translate('+(cx-12)+' '+(cy-50)+')" fill="none" stroke="#ffd84a" stroke-width="2.6" stroke-linecap="round" filter="url(#gl2)"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></g>';
  b+=T(cx,cy+8,'ENGINE',13,'#c9ced6','middle',800,' letter-spacing="3"')+T(cx,cy+34,'START',24,'#ffd84a','middle',900,' letter-spacing="1"');
  b+=T(cx,cy+46,'hold 0.5 s',10,'#8a93a0');
  return card(head(ibx('power'),'Start / stop','Starts and stops the whole model',chip('Holding 35%','y'))+sv(340,240,b)+kv([['Hold for','0.5<small> s</small>'],['Starts','6 parts'],['Stop','Tap']]))+note('Baharu: butang ENGINE START bersalut krom, cincin LED mengisi semasa ditekan lama.')};

var CSSALL=CSS;
var SKW=window.SKW={css:CSSALL,has:function(n){return !!S[n]},html:function(n){var it=SKW.items[n-1]||['',''];return page(n,it[0],it[1],S[n]())},
 items:[['Slider','Drive'],['Joystick','Drive'],['Double joystick','Drive'],['Mix','Drive'],['Light','Lights'],['Toggle','Lights'],['Turbo','Lights'],['Switch (SPDT)','Lights'],['Auto-stop','Safety'],['Ramp','Drive'],
 ['Arc meter','Meters'],['Tachometer','Meters'],['LED meter','Meters'],['LED arrows','LED'],['LED bars','LED'],['Turn signals','LED'],['Gear LED','LED'],['Light panel','LED'],['Message strip','LED'],['Scope','Meters'],
 ['Dial','Drive'],['Dial selector','Drive'],['Gear','Drive'],['Steering wheel','Drive'],['Gear lever','Drive'],['D-pad','Drive'],['XY pad','Drive'],['Crossfader','Drive'],['Camera','Meters'],['Rotor','Meters'],
 ['Motor axle','Meters'],['Swing angle','Drive'],['Winch','Drive'],['Pedals','Drive'],['Fine step','Drive'],['Timeline','Drive'],['Session timer','Meters'],['Practice view','Meters'],['Tilt meter','Meters'],['Real speed','Meters'],
 ['E-Stop','Safety'],['Safety hold','Safety'],['Start / stop','Safety']]};
})();

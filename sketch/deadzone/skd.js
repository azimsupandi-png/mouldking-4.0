/* Build 300 sketches (Azim, Dec 18): 5 upgrades each for the Joystick, XY pad and Double joystick, all showing the
   Deadzone. Sketches only, nothing here is in the APK. Sample readings filled in by hand (Deadzone 20%).
   Injected into the real app page by tests/ui/shot_dz.py, so the fonts are the app's own. */
(function(){
var UID=0;
var CSS=
'.dzs{width:100%;box-sizing:border-box;padding:12px;background:#0d1014;font-family:var(--f-body,system-ui);color:#e6e9ec}'+
'.dzs *{box-sizing:border-box}'+
'.dzc{border-radius:22px;padding:1.5px;background:linear-gradient(150deg,#d9dde4,#5d646f 40%,#2a2f38 70%,#9aa3b0)}'+
'.dzi{border-radius:20.5px;background:linear-gradient(180deg,#1e232b,#13161c);padding:12px 12px 12px}'+
'.dzh{display:flex;align-items:center;gap:8px;margin-bottom:6px;min-width:0}'+
'.dzh .tg{flex:none;display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:7px;background:#d84a4a;color:#fff;font:800 14px var(--f-body,system-ui)}'+
'.dzh .ti{font:700 16px var(--f-body,system-ui);color:#eef0f3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'+
'.dzh .dz{margin-left:auto;flex:none;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:999px;font:700 11.5px var(--f-body,system-ui);color:#ffd84a;border:1px solid rgba(255,196,0,.55);background:rgba(255,196,0,.09);white-space:nowrap}'+
'.dzs svg{display:block;width:100%;height:auto}'+
'.dzf{display:grid;gap:7px;margin-top:8px}'+
'.dzf.c2{grid-template-columns:repeat(2,minmax(0,1fr))}.dzf.c3{grid-template-columns:repeat(3,minmax(0,1fr))}.dzf.c4{grid-template-columns:repeat(4,minmax(0,1fr))}'+
'.kv{padding:6px 9px 7px;border-radius:12px;background:#0d1014;box-shadow:inset 0 0 0 1px #262c35;min-width:0}'+
'.kv span{display:block;font:700 10px var(--f-body,system-ui);letter-spacing:.08em;text-transform:uppercase;color:#7d8694;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.kv b{display:block;margin-top:2px;font:800 17px var(--f-mono,monospace);color:#eef0f2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.kv b.g{color:#4fd6a3}.kv b.b{color:#6fb3ff}.kv b.y{color:#ffd84a}.kv b.m{color:#8a93a0}'+
'.bar{position:relative;height:8px;border-radius:4px;background:#262b33;margin-top:5px;overflow:hidden}.bar i{position:absolute;top:0;bottom:0;border-radius:4px}'+
'.ln{display:flex;justify-content:space-between;gap:8px;margin-top:8px;padding:7px 10px;border-radius:12px;background:#0d1014;box-shadow:inset 0 0 0 1px #262c35;font:700 13px var(--f-mono,monospace);color:#cfd4db;white-space:nowrap;overflow:hidden}'+
'.ln b{color:#4fd6a3}.ln em{font-style:normal;color:#ffd84a}'+
'.cap{margin:10px 4px 0;font:600 12.5px/1.4 var(--f-body,system-ui);color:#a9b0ba}.cap b{color:#ffd84a}';
function a(o){var s='';for(var k in o) s+=' '+k+'="'+o[k]+'"';return s}
function el(t,o,inner){return '<'+t+a(o)+(inner===undefined?'/>':'>'+inner+'</'+t+'>')}
function defs(id){
  return '<defs><radialGradient id="'+id+'k" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".35" stop-color="#ffd84a"/><stop offset=".75" stop-color="#d9a400"/><stop offset="1" stop-color="#8a6700"/></radialGradient>'+
  '<linearGradient id="'+id+'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dce3"/><stop offset=".45" stop-color="#5a6069"/><stop offset="1" stop-color="#aab1bb"/></linearGradient>'+
  '<radialGradient id="'+id+'p" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#15181d"/><stop offset="1" stop-color="#060708"/></radialGradient>'+
  '<filter id="'+id+'g" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>'+
  '<pattern id="'+id+'h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(255,196,0,.06)"/><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,196,0,.22)" stroke-width="2"/></pattern></defs>';
}
function knob(id,x,y,r){return '<g transform="translate('+x+' '+y+')">'+el('circle',{r:r+9,fill:'#f5c518',opacity:.32,filter:'url(#'+id+'g)'})+el('circle',{r:r,fill:'url(#'+id+'k)',stroke:'#a07c00','stroke-width':2})+
  el('circle',{r:r*.62,fill:'none',stroke:'rgba(120,85,0,.55)','stroke-width':2.5})+el('circle',{r:r*.22,fill:'#fff4b0',opacity:.9})+'</g>'}
function rimC(id,cx,cy,R){return el('circle',{cx:cx,cy:cy,r:R+7,fill:'url(#'+id+'r)'})+el('circle',{cx:cx,cy:cy,r:R+3,fill:'#050607'})+el('circle',{cx:cx,cy:cy,r:R,fill:'url(#'+id+'p)'})}
function cross(cx,cy,L,op){return el('line',{x1:cx-L,y1:cy,x2:cx+L,y2:cy,stroke:'rgba(255,255,255,'+(op||.12)+')'})+el('line',{x1:cx,y1:cy-L,x2:cx,y2:cy+L,stroke:'rgba(255,255,255,'+(op||.12)+')'})}
function arrows(cx,cy,R,lit){ // lit: [up,down,left,right] 0..1
  var p=['M'+(cx-9)+' '+(cy-R+20)+'l9 -11 9 11z','M'+(cx-9)+' '+(cy+R-20)+'l9 11 9 -11z','M'+(cx-R+20)+' '+(cy-9)+'l-11 9 11 9z','M'+(cx+R-20)+' '+(cy-9)+'l11 9 -11 9z'];
  return p.map(function(d,i){var o=lit?lit[i]:0;return el('path',{d:d,fill:o?'#ffe27a':'#8a6a00',opacity:o?1:.8})}).join('')}
function dzRing(cx,cy,r,lab){return el('circle',{cx:cx,cy:cy,r:r,fill:'none',stroke:'rgba(255,214,74,.7)','stroke-width':1.6,'stroke-dasharray':'4 4'})+
  (lab?el('text',{x:cx,y:cy-r-5,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#ffd84a'},lab):'')}
function col(p){p=Math.abs(p);return p<60?'#1D9E75':p<85?'#EF9F27':'#E24B4A'}
function head(tag,ti,dz){return '<div class="dzh"><span class="tg">'+tag+'</span><span class="ti">'+ti+'</span>'+(dz?'<span class="dz">'+dz+'</span>':'')+'</div>'}
function card(inner){return '<div class="dzc"><div class="dzi">'+inner+'</div></div>'}
function kv(l,v,c){return '<div class="kv"><span>'+l+'</span><b class="'+(c||'')+'">'+v+'</b></div>'}
function svg(vb,body,id){return '<svg viewBox="'+vb+'">'+defs(id)+body+'</svg>'}
// sample: knob pushed up-right; A1 Drive +44, B1 Steering +34 (Deadzone 20%)
var S={};
// ---------- Joystick ----------
S.J1=function(){var id='d'+(++UID),cx=160,cy=150,R=128,kR=34,dz=kR+.2*(R-28);
  var b=rimC(id,cx,cy,R)+el('circle',{cx:cx,cy:cy,r:dz,fill:'url(#'+id+'h)'})+cross(cx,cy,R-30)+arrows(cx,cy,R,[.9,0,0,.7])+dzRing(cx,cy,dz,'20%')+
    el('circle',{cx:cx+48,cy:cy-62,r:kR+6,fill:'none',stroke:'#1D9E75','stroke-width':3,opacity:.85})+knob(id,cx+48,cy-62,kR);
  return card(head('A1+','Drive / Steering','Deadzone 20%')+svg('0 0 320 300',b,id)+
    '<div class="dzf c2">'+kv('A1 Drive','+44','g')+kv('B1 Steering','+34','g')+'</div>');};
S.J2=function(){var id='d'+(++UID),cx=160,cy=150,R=118,kR=32,dz=kR+.2*(R-28),N=36,s='',ang=Math.atan2(62,48),pw=.56;
  for(var i=0;i<N;i++){var t=i/N*Math.PI*2-Math.PI/2,d=Math.abs(Math.atan2(Math.sin(t-(-ang)),Math.cos(t-(-ang)))),on=d<pw*Math.PI*.55;
    var c=on?col(d/(pw*Math.PI*.55)*60+30):'#262b33',x1=cx+Math.cos(t)*(R+16),y1=cy+Math.sin(t)*(R+16),x2=cx+Math.cos(t)*(R+25),y2=cy+Math.sin(t)*(R+25);
    s+=el('line',{x1:x1.toFixed(1),y1:y1.toFixed(1),x2:x2.toFixed(1),y2:y2.toFixed(1),stroke:c,'stroke-width':6,'stroke-linecap':'round'})}
  var b=s+rimC(id,cx,cy,R)+cross(cx,cy,R-26)+dzRing(cx,cy,dz)+knob(id,cx+46,cy-60,kR)+
    el('text',{x:cx,y:cy+R-18,'text-anchor':'middle','font-size':13,'font-weight':800,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'56%');
  return card(head('A1+','Drive / Steering','Deadzone 20%')+svg('0 0 320 300',b,id)+
    '<div class="dzf c2">'+kv('A1 Drive','+44','g')+kv('B1 Steering','+34','g')+'</div>');};
S.J3=function(){var id='d'+(++UID),cx=160,cy=150,R=128,kR=30,dz=kR+.2*(R-28),s='';
  [.25,.5,.75,1].forEach(function(f){var r=(R-28)*f;s+=el('circle',{cx:cx,cy:cy,r:r+kR*0,fill:'none',stroke:'rgba(255,255,255,.07)'});
    s+=el('text',{x:cx+4,y:cy-r+12,'font-size':9.5,'font-weight':700,fill:'#5d6570'},Math.round(f*100))});
  var kx=cx+52,ky=cy-66;
  var b=rimC(id,cx,cy,R)+s+cross(cx,cy,R-8,.16)+dzRing(cx,cy,dz)+
    el('line',{x1:cx,y1:cy,x2:kx,y2:ky,stroke:'#ffd84a','stroke-width':3,'stroke-linecap':'round',opacity:.9})+
    el('path',{d:'M'+cx+' '+(cy-R+4)+' A'+(R-4)+' '+(R-4)+' 0 0 1 '+(cx+(R-4)*Math.sin(.67)).toFixed(1)+' '+(cy-(R-4)*Math.cos(.67)).toFixed(1),fill:'none',stroke:'#ffd84a','stroke-width':4,opacity:.8})+
    knob(id,kx,ky,kR)+
    '<g transform="translate('+(kx+20)+' '+(ky+38)+')">'+el('rect',{x:0,y:0,width:78,height:24,rx:8,fill:'#0b0d10',stroke:'#3a404a'})+el('text',{x:39,y:16.5,'text-anchor':'middle','font-size':12.5,'font-weight':800,fill:'#eef0f2','font-family':'var(--f-mono,monospace)'},'+44 · +34')+'</g>'+
    el('text',{x:cx+(R-4)*Math.sin(.33)+6,y:cy-(R-4)*Math.cos(.33)-8,'font-size':11,'font-weight':800,fill:'#ffd84a'},'38°');
  return card(head('A1+','Drive / Steering','Axis · DZ 20%')+svg('0 0 320 300',b,id));};
S.J4=function(){var id='d'+(++UID),cx=160,cy=144,R=122,kR=32,dz=kR+.2*(R-28);
  var arc=function(r,a0,a1){var p=function(a){return (cx+r*Math.cos(a)).toFixed(1)+' '+(cy+r*Math.sin(a)).toFixed(1)};return 'M'+p(a0)+' A'+r+' '+r+' 0 0 1 '+p(a1)};
  var b=el('path',{d:arc(R+15,-Math.PI*.85,-Math.PI*.15),fill:'none',stroke:'#262b33','stroke-width':8,'stroke-linecap':'round'})+
    el('path',{d:arc(R+15,-Math.PI*.85,-Math.PI*.85+Math.PI*.7*.44),fill:'none',stroke:'#1D9E75','stroke-width':8,'stroke-linecap':'round'})+
    el('path',{d:arc(R+15,Math.PI*.15,Math.PI*.85),fill:'none',stroke:'#262b33','stroke-width':8,'stroke-linecap':'round'})+
    el('text',{x:cx,y:22,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#4fd6a3','letter-spacing':'.12em'},'FWD')+
    el('text',{x:cx,y:cy+R+34,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#5d6570','letter-spacing':'.12em'},'REV')+
    rimC(id,cx,cy,R)+cross(cx,cy,R-26)+dzRing(cx,cy,dz)+knob(id,cx+44,cy-56,kR);
  var car='<svg viewBox="0 0 320 62"><rect x="20" y="22" width="280" height="12" rx="6" fill="#262b33"/><rect x="160" y="22" width="48" height="12" rx="6" fill="#1D9E75"/>'+
    '<line x1="160" y1="14" x2="160" y2="42" stroke="#8a93a0" stroke-width="2"/><text x="20" y="56" font-size="11" font-weight="800" fill="#7d8694">L</text><text x="294" y="56" font-size="11" font-weight="800" fill="#7d8694">R</text>'+
    '<g transform="translate(160 52) rotate(14)"><rect x="-8" y="-11" width="16" height="22" rx="5" fill="#ffd84a"/><rect x="-5" y="-7" width="10" height="6" rx="2" fill="#2a2100"/></g>'+
    '<text x="214" y="56" font-size="12" font-weight="800" fill="#4fd6a3" font-family="var(--f-mono,monospace)">STEER +34</text></svg>';
  return card(head('A1+','Drive / Steering','Car · DZ 20%')+svg('0 0 320 300',b,id)+car+'<div class="dzf c2">'+kv('A1 Drive','+44','g')+kv('Gear','D','y')+'</div>');};
S.J5=function(){var id='d'+(++UID),cx=160,cy=140,R=120,kR=28,dz=kR+.2*(R-28),t='';
  for(var i=0;i<24;i++){var an=i/24*Math.PI*2,L=i%6?5:10;t+=el('line',{x1:(cx+Math.cos(an)*(R-2)).toFixed(1),y1:(cy+Math.sin(an)*(R-2)).toFixed(1),x2:(cx+Math.cos(an)*(R-2-L)).toFixed(1),y2:(cy+Math.sin(an)*(R-2-L)).toFixed(1),stroke:'#4a515b','stroke-width':1.5})}
  var b=el('circle',{cx:cx,cy:cy,r:R+2,fill:'#0a0c0f',stroke:'#3a404a','stroke-width':2})+t+cross(cx,cy,R-20,.08)+dzRing(cx,cy,dz)+knob(id,cx+44,cy-54,kR);
  return card(head('A1+','Drive / Steering','')+svg('0 0 320 280',b,id)+'<div class="ln"><span>A1 <b>+44</b></span><span>B1 <b>+34</b></span><span>DZ <em>20%</em></span></div>');};
// ---------- XY pad ----------
function xyFrame(id,X0,Y0,W,H,grid){var s=el('rect',{x:X0-6,y:Y0-6,width:W+12,height:H+12,rx:22,fill:'url(#'+id+'r)'})+el('rect',{x:X0-2,y:Y0-2,width:W+4,height:H+4,rx:19,fill:'#050607'})+el('rect',{x:X0,y:Y0,width:W,height:H,rx:17,fill:'#08090b'});
  if(grid){for(var i=1;i<8;i++){if(i===4) continue;s+=el('line',{x1:X0+W*i/8,y1:Y0+8,x2:X0+W*i/8,y2:Y0+H-8,stroke:'rgba(255,255,255,.06)'})+el('line',{x1:X0+8,y1:Y0+H*i/8,x2:X0+W-8,y2:Y0+H*i/8,stroke:'rgba(255,255,255,.06)'})}}
  return s+el('line',{x1:X0+W/2,y1:Y0+8,x2:X0+W/2,y2:Y0+H-8,stroke:'rgba(255,255,255,.16)'})+el('line',{x1:X0+8,y1:Y0+H/2,x2:X0+W-8,y2:Y0+H/2,stroke:'rgba(255,255,255,.16)'})}
function rail(x,y,n,len,val,horiz){var s='',h=n/2,q=Math.round(Math.abs(val)/100*h),st=len/n;for(var i=0;i<n;i++){var ix=horiz?i:n-1-i,on=val>=0?(ix>=h&&ix<h+q):(ix<h&&ix>=h-q),p=Math.abs(ix<h?h-ix:ix-h+1)/h*100;
  var f=on?(val<0?'#378ADD':col(p)):'rgba(150,160,175,.17)';s+=horiz?el('rect',{x:(x+i*st+1).toFixed(1),y:y,width:(st-2).toFixed(1),height:9,rx:2,fill:f}):el('rect',{x:x,y:(y+i*st+1).toFixed(1),width:9,height:(st-2).toFixed(1),rx:2,fill:f})}return s}
S.X1=function(){var id='d'+(++UID),X0=56,Y0=10,W=230,H=230,cx=X0+W/2,cy=Y0+H/2,MV=W/2-26,dz=.2*MV,kx=cx+.55*MV+20*.0,ky=cy-.45*MV-20;
  kx=cx+.62*MV;ky=cy-.5*MV;
  var b=xyFrame(id,X0,Y0,W,H,true)+el('rect',{x:cx-dz,y:Y0+4,width:2*dz,height:H-8,fill:'url(#'+id+'h)'})+el('rect',{x:X0+4,y:cy-dz,width:W-8,height:2*dz,fill:'url(#'+id+'h)'})+
    el('text',{x:cx+dz+4,y:Y0+H-10,'font-size':10,'font-weight':800,fill:'#ffd84a'},'B1 = 0')+el('text',{x:X0+10,y:cy-dz-5,'font-size':10,'font-weight':800,fill:'#ffd84a'},'A1 = 0')+
    el('rect',{x:cx-dz-20,y:cy-dz-20,width:2*dz+40,height:2*dz+40,rx:10,fill:'none',stroke:'rgba(255,214,74,.7)','stroke-dasharray':'4 4','stroke-width':1.6})+
    el('line',{x1:kx,y1:Y0+6,x2:kx,y2:Y0+H-6,stroke:'rgba(245,197,24,.45)','stroke-dasharray':'4 4'})+el('line',{x1:X0+6,y1:ky,x2:X0+W-6,y2:ky,stroke:'rgba(245,197,24,.45)','stroke-dasharray':'4 4'})+
    knob(id,kx,ky,20)+rail(X0+4,Y0+H+14,20,W-8,55,true)+rail(X0-28,Y0+4,20,H-8,44,false)+
    el('text',{x:X0+W+12,y:Y0+H+22,'font-size':12,'font-weight':800,fill:'#cfd4db'},'A1')+el('text',{x:X0-28,y:Y0-1,'font-size':12,'font-weight':800,fill:'#cfd4db'},'B1');
  return card(head('A1+','Drive / Steering','Deadzone 20%')+svg('0 0 320 272',b,id)+'<div class="dzf c2">'+kv('A1 (left / right)','+55','g')+kv('B1 (up / down)','+44','g')+'</div>');};
S.X2=function(){var id='d'+(++UID),X0=14,Y0=10,W=292,H=250,cx=X0+W/2,cy=Y0+H/2,MV=Math.min(W,H)/2-26,dz=20+.2*MV,kx=cx+.62*(W/2-26),ky=cy-.5*(H/2-26);
  var b=xyFrame(id,X0,Y0,W,H,true)+rail(X0+18,Y0+H-16,24,W-36,55,true)+rail(X0+8,Y0+16,18,H-40,44,false)+
    el('rect',{x:cx-dz,y:cy-dz,width:2*dz,height:2*dz,rx:10,fill:'none',stroke:'rgba(255,214,74,.7)','stroke-dasharray':'4 4','stroke-width':1.6})+
    knob(id,kx,ky,20)+
    el('text',{x:X0+W-14,y:Y0+24,'text-anchor':'end','font-size':13,'font-weight':800,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'A1 +55')+
    el('text',{x:X0+26,y:Y0+24,'font-size':13,'font-weight':800,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'B1 +44');
  return card(head('A1+','Drive / Steering','Deadzone 20%')+svg('0 0 320 270',b,id));};
S.X3=function(){var id='d'+(++UID),X0=40,Y0=10,W=240,H=240,cx=X0+W/2,cy=Y0+H/2,MV=W/2-26,kx=cx+.62*MV,ky=cy-.5*MV,s='',N=8,cw=W/N;
  for(var i=0;i<N;i++) for(var j=0;j<N;j++){var mx=X0+cw*(i+.5),my=Y0+cw*(j+.5),d=Math.hypot(mx-kx,my-ky),o=Math.max(0,1-d/110);if(o>.02) s+=el('rect',{x:(X0+cw*i+2).toFixed(1),y:(Y0+cw*j+2).toFixed(1),width:(cw-4).toFixed(1),height:(cw-4).toFixed(1),rx:5,fill:d<45?'#EF9F27':'#1D9E75',opacity:(o*.55).toFixed(2)})}
  var dz=20+.2*MV;
  var b=xyFrame(id,X0,Y0,W,H,true)+s+el('rect',{x:cx-dz,y:cy-dz,width:2*dz,height:2*dz,rx:10,fill:'rgba(5,6,7,.7)',stroke:'rgba(255,214,74,.7)','stroke-dasharray':'4 4','stroke-width':1.6})+
    el('text',{x:cx,y:cy+4,'text-anchor':'middle','font-size':10,'font-weight':800,fill:'#ffd84a'},'0')+
    [['FWD+R',X0+W-12,Y0+20,'end'],['FWD+L',X0+12,Y0+20,'start'],['REV+L',X0+12,Y0+H-10,'start'],['REV+R',X0+W-12,Y0+H-10,'end']].map(function(q){return el('text',{x:q[1],y:q[2],'text-anchor':q[3],'font-size':10,'font-weight':800,fill:'#5d6570','letter-spacing':'.08em'},q[0])}).join('')+
    knob(id,kx,ky,20);
  return card(head('A1+','Drive / Steering','Deadzone 20%')+svg('0 0 320 260',b,id)+'<div class="dzf c3">'+kv('A1','+55','g')+kv('B1','+44','g')+kv('Power','70%','y')+'</div>');};
S.X4=function(){var id='d'+(++UID),X0=40,Y0=10,W=240,H=240,cx=X0+W/2,cy=Y0+H/2,MV=W/2-26,kx=cx+.62*MV,ky=cy-.5*MV,dz=20+.2*MV;
  var b=xyFrame(id,X0,Y0,W,H,false)+
    el('rect',{x:cx-dz,y:cy-dz,width:2*dz,height:2*dz,rx:10,fill:'none',stroke:'rgba(255,214,74,.7)','stroke-dasharray':'4 4','stroke-width':1.6})+
    el('line',{x1:kx,y1:Y0+6,x2:kx,y2:Y0+H+6,stroke:'rgba(245,197,24,.6)','stroke-dasharray':'4 4'})+el('line',{x1:X0-6,y1:ky,x2:X0+W-6,y2:ky,stroke:'rgba(245,197,24,.6)','stroke-dasharray':'4 4'})+
    knob(id,kx,ky,20)+
    '<g transform="translate('+(kx-26)+' '+(Y0+H+8)+')">'+el('rect',{width:52,height:22,rx:7,fill:'#ffd84a'})+el('text',{x:26,y:15.5,'text-anchor':'middle','font-size':12.5,'font-weight':900,fill:'#1a1300','font-family':'var(--f-mono,monospace)'},'+55')+'</g>'+
    '<g transform="translate('+(X0-38)+' '+(ky-11)+')">'+el('rect',{width:34,height:22,rx:7,fill:'#ffd84a'})+el('text',{x:17,y:15.5,'text-anchor':'middle','font-size':12,'font-weight':900,fill:'#1a1300','font-family':'var(--f-mono,monospace)'},'+44')+'</g>'+
    el('text',{x:X0+W-10,y:Y0+H+24,'text-anchor':'end','font-size':12,'font-weight':800,fill:'#cfd4db'},'A1 →')+el('text',{x:X0-36,y:Y0+14,'font-size':12,'font-weight':800,fill:'#cfd4db'},'B1');
  return card(head('A1+','Drive / Steering','Deadzone 20%')+svg('0 0 320 284',b,id));};
S.X5=function(){var id='d'+(++UID),X0=10,Y0=10,W=190,H=190,cx=X0+W/2,cy=Y0+H/2,MV=W/2-26,kx=cx+.62*MV,ky=cy-.5*MV,dz=18+.2*MV;
  var b=xyFrame(id,X0,Y0,W,H,true)+el('rect',{x:cx-dz,y:cy-dz,width:2*dz,height:2*dz,rx:9,fill:'none',stroke:'rgba(255,214,74,.7)','stroke-dasharray':'4 4','stroke-width':1.6})+knob(id,kx,ky,18)+
    '<g font-family="var(--f-body,system-ui)">'+
    el('text',{x:216,y:24,'font-size':10,'font-weight':800,fill:'#7d8694','letter-spacing':'.1em'},'A1 DRIVE')+el('text',{x:216,y:54,'font-size':28,'font-weight':900,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'+55')+
    el('rect',{x:216,y:62,width:94,height:7,rx:3.5,fill:'#262b33'})+el('rect',{x:263,y:62,width:26,height:7,rx:3.5,fill:'#1D9E75'})+
    el('text',{x:216,y:96,'font-size':10,'font-weight':800,fill:'#7d8694','letter-spacing':'.1em'},'B1 STEER')+el('text',{x:216,y:126,'font-size':28,'font-weight':900,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'+44')+
    el('rect',{x:216,y:134,width:94,height:7,rx:3.5,fill:'#262b33'})+el('rect',{x:263,y:134,width:21,height:7,rx:3.5,fill:'#1D9E75'})+
    ['DZ 20','SN 100','LM 100'].map(function(t,i){return el('rect',{x:216+i*32,y:160,width:30,height:36,rx:8,fill:'#0d1014',stroke:'#262c35'})+el('text',{x:231+i*32,y:174,'text-anchor':'middle','font-size':8.5,'font-weight':800,fill:'#7d8694'},t.split(' ')[0])+el('text',{x:231+i*32,y:189,'text-anchor':'middle','font-size':11,'font-weight':900,fill:i?'#cfd4db':'#ffd84a'},t.split(' ')[1])}).join('')+'</g>';
  return card(head('A1+','Drive / Steering','')+svg('0 0 320 210',b,id));};
// ---------- Double joystick ----------
function mini(id,cx,cy,R,kx,ky,opt){opt=opt||{};var kR=R*.27,dz=kR+.2*(R-.6*kR*2/1.2);dz=kR+.2*(R-14);
  return rimC(id,cx,cy,R)+(opt.hatch?el('circle',{cx:cx,cy:cy,r:dz,fill:'url(#'+id+'h)'}):'')+cross(cx,cy,R-16)+(opt.arw?arrows(cx,cy,R+4,opt.arw):'')+dzRing(cx,cy,dz)+knob(id,cx+kx*(R-14),cy-ky*(R-14),kR)}
S.D1=function(){var id='d'+(++UID);
  var b=mini(id,80,86,72,.35,.5,{hatch:1,arw:[1,0,0,1]})+mini(id,240,86,72,0,-.45,{hatch:1,arw:[0,1,0,0]})+
    el('text',{x:80,y:184,'text-anchor':'middle','font-size':11.5,'font-weight':800,fill:'#cfd4db'},'A1 Drive · B1 Steer')+el('text',{x:240,y:184,'text-anchor':'middle','font-size':11.5,'font-weight':800,fill:'#cfd4db'},'C1 Boom · D1 Winch');
  return card(head('A1+','Drive / Steering / Boom / Winch','DZ 20%')+svg('0 0 320 192',b,id)+'<div class="dzf c4">'+kv('A1','+36','g')+kv('B1','+22','g')+kv('C1','0','m')+kv('D1','−31','b')+'</div>');};
S.D2=function(){var id='d'+(++UID),s='';
  function leds(cx,cy,R,dir,pw){var o='',N=28;for(var i=0;i<N;i++){var t=i/N*Math.PI*2-Math.PI/2,d=Math.abs(Math.atan2(Math.sin(t-dir),Math.cos(t-dir))),on=pw>0&&d<pw*1.6;
    o+=el('line',{x1:(cx+Math.cos(t)*(R+11)).toFixed(1),y1:(cy+Math.sin(t)*(R+11)).toFixed(1),x2:(cx+Math.cos(t)*(R+18)).toFixed(1),y2:(cy+Math.sin(t)*(R+18)).toFixed(1),stroke:on?col(d/(pw*1.6)*80):'#262b33','stroke-width':4.5,'stroke-linecap':'round'})}return o}
  s+=leds(80,96,66,-Math.atan2(.5,.35),.45)+leds(240,96,66,Math.PI/2,.32);
  s+=mini(id,80,96,66,.35,.5)+mini(id,240,96,66,0,-.45);
  s+=el('text',{x:80,y:46,'text-anchor':'middle','font-size':9.5,'font-weight':800,fill:'#5d6570'},'A1 DRIVE')+el('text',{x:136,y:99,'text-anchor':'end','font-size':9.5,'font-weight':800,fill:'#5d6570'},'B1')+
     el('text',{x:240,y:46,'text-anchor':'middle','font-size':9.5,'font-weight':800,fill:'#5d6570'},'C1 BOOM')+el('text',{x:296,y:99,'text-anchor':'end','font-size':9.5,'font-weight':800,fill:'#5d6570'},'D1');
  return card(head('A1+','Drive / Steering / Boom / Winch','DZ 20%')+svg('0 0 320 196',b=s,id)+'<div class="ln"><span>A1 <b>+36</b></span><span>B1 <b>+22</b></span><span>C1 0</span><span>D1 <b style="color:#6fb3ff">−31</b></span></div>');};
var b;
S.D3=function(){var id='d'+(++UID);
  function vb(x,lab,v){var h=96,y0=24,mid=y0+h/2,f=v/100*h/2;return el('rect',{x:x,y:y0,width:14,height:h,rx:7,fill:'#262b33'})+el('rect',{x:x,y:(v>=0?mid-f:mid).toFixed(1),width:14,height:Math.abs(f).toFixed(1),rx:6,fill:v<0?'#378ADD':'#1D9E75'})+
    el('line',{x1:x-3,y1:mid,x2:x+17,y2:mid,stroke:'#8a93a0','stroke-width':1.5})+el('text',{x:x+7,y:y0+h+16,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#cfd4db'},lab)}
  var b2=mini(id,62,82,56,.35,.5)+mini(id,258,82,56,0,-.45)+vb(130,'A1',36)+vb(150,'B1',22)+vb(170,'C1',0)+vb(190,'D1',-31)+
    el('text',{x:160,y:164,'text-anchor':'middle','font-size':10,'font-weight':800,fill:'#ffd84a'},'DZ 20%');
  return card(head('A1+','Drive / Steering / Boom / Winch','')+svg('0 0 320 172',b2,id));};
S.D4=function(){var id='d'+(++UID);
  function tb(x,v,lab){var h=150,y0=14,mid=y0+h/2,f=v/100*h/2,s=el('rect',{x:x,y:y0,width:22,height:h,rx:6,fill:'#14171c',stroke:'#2c323c'});
    for(var i=0;i<10;i++){var yy=y0+6+i*14;var on=v>=0?(yy+6<=mid&&yy>=mid-f):(yy>=mid&&yy<=mid-f);s+=el('rect',{x:x+4,y:yy,width:14,height:9,rx:2,fill:on?(v<0?'#378ADD':col(Math.abs(v))):'rgba(150,160,175,.17)'})}
    return s+el('text',{x:x+11,y:y0+h+16,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#cfd4db'},lab)}
  var b2=mini(id,74,90,64,0,.55,{hatch:1})+mini(id,246,90,64,0,.25,{hatch:1})+tb(138,55,'L')+tb(162,18,'R')+
    el('text',{x:74,y:178,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'Left +55')+el('text',{x:246,y:178,'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#4fd6a3','font-family':'var(--f-mono,monospace)'},'Right +18');
  return card(head('A1+','Tank · Left / Right track','DZ 20%')+svg('0 0 320 186',b2,id));};
S.D5=function(){var id='d'+(++UID);
  function flat(cx,cy,R,kx,ky){var kR=R*.25,dz=kR+.2*(R-14),t='';for(var i=0;i<16;i++){var an=i/16*Math.PI*2,L=i%4?4:8;t+=el('line',{x1:(cx+Math.cos(an)*(R-2)).toFixed(1),y1:(cy+Math.sin(an)*(R-2)).toFixed(1),x2:(cx+Math.cos(an)*(R-2-L)).toFixed(1),y2:(cy+Math.sin(an)*(R-2-L)).toFixed(1),stroke:'#4a515b','stroke-width':1.4})}
    return el('circle',{cx:cx,cy:cy,r:R,fill:'#0a0c0f',stroke:'#3a404a','stroke-width':2})+t+cross(cx,cy,R-14,.07)+dzRing(cx,cy,dz)+knob(id,cx+kx*(R-14),cy-ky*(R-14),kR)}
  var b2=flat(80,80,70,.35,.5)+flat(240,80,70,0,-.45);
  return card(head('A1+','Drive / Steering / Boom / Winch','')+svg('0 0 320 160',b2,id)+'<div class="ln"><span>A1 <b>+36</b></span><span>B1 <b>+22</b></span><span>C1 0</span><span>D1 <b style="color:#6fb3ff">−31</b></span><span>DZ <em>20%</em></span></div>');};
var CAP={
  J1:'<b>J1 Zon mati berjalur.</b> Kawasan dead zone berjalur kuning, nilainya tertulis atas gelang. Gelang hijau keliling knob bila motor mula jalan.',
  J2:'<b>J2 Cincin LED kuasa.</b> LED di luar rim menyala ke arah tolakan, panjang ikut kuasa. Gelang dead zone di tengah.',
  J3:'<b>J3 Vektor dan skala.</b> Garis dari tengah ke knob, bulatan 25/50/75/100%, sudut di rim, bacaan kecil ikut knob.',
  J4:'<b>J4 Mod kereta.</b> Lengkung FWD/REV untuk pacuan, bar stereng dengan kereta kecil yang membelok di bawah pad.',
  J5:'<b>J5 Kemas minimal.</b> Pad rata tanpa anak panah, tanda skala halus, satu baris bacaan A1, B1 dan DZ.',
  X1:'<b>X1 Jalur dead zone sebenar.</b> XY pad kira setiap paksi sendiri, jadi dead zone ialah dua jalur bersilang: dalam jalur tegak B1 = 0, dalam jalur melintang A1 = 0.',
  X2:'<b>X2 Pad penuh lebar.</b> Pad guna seluruh lebar kad, rel LED masuk ke dalam bingkai, bacaan di penjuru atas.',
  X3:'<b>X3 Grid haba.</b> Petak sekitar knob bercahaya ikut kuasa, empat penjuru berlabel arah, kotak dead zone gelap bertanda 0.',
  X4:'<b>X4 Tag nilai ikut garis.</b> Garis sasaran keluar ke tepi bingkai dengan tag nilai kuning yang bergerak bersama knob.',
  X5:'<b>X5 Padat untuk landskap.</b> Pad di kiri, nombor besar A1 dan B1 di kanan dengan bar kecil, serta Deadzone, Sensitivity dan Power limit.',
  D1:'<b>D1 Dua zon mati berjalur.</b> Setiap kayu ada zon berjalur dan anak panah menyala, nama saluran di bawah, empat bacaan sebaris.',
  D2:'<b>D2 Cincin LED dan label dalam.</b> LED keliling setiap kayu, nama saluran tertulis di dalam pad, satu baris bacaan.',
  D3:'<b>D3 Panel tengah.</b> Dua kayu di tepi, empat bar tegak A1 B1 C1 D1 di tengah dengan nilai Deadzone.',
  D4:'<b>D4 Mod tank.</b> Dua kayu dengan bar trek kiri dan kanan di tengah, bacaan kuasa setiap trek.',
  D5:'<b>D5 Kemas minimal.</b> Dua pad rata bertanda skala, gelang dead zone, satu baris bacaan dengan DZ.'};
var ORDER=['J1','J2','J3','J4','J5','X1','X2','X3','X4','X5','D1','D2','D3','D4','D5'];
window.SKD={css:CSS,order:ORDER,html:function(k){return '<div class="dzs" id="sk-'+k+'">'+S[k]()+'<div class="cap">'+CAP[k]+'</div></div>'}};
})();

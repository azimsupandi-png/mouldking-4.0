  /* ---------- the moving 3D excavator of the yellow cab (Azim: "full animasi 3d excavator? Contoh track berpusing, body swing kiri kanan") ----------
     A real 3D model, drawn by the phone's graphics chip (WebGL 2) on the screen of the cab. It follows what is really sent to the motors; the hubs send no
     angle back, so it shows the commands, not the place of the real model. The shape is in vendor/exc3d-p.js (made in Blender from the same excavator as
     the still picture), loaded when the cab first opens. No WebGL 2, a lost graphics chip or a phone that is too slow: the still picture comes back. */
  var X3=null,X3S={},X3P={}; // X3 the drawing, X3S its state (off = still picture), X3P the pose of each model
  var X3SP={tr:1.3,sw:38,b:13,a:21,k:46},X3L={b:[-42,22],a:[-46,56],k:[-72,62]},X3R=[42,54,104]; // units and degrees a second at full power; end stops in degrees from the rest pose; the rest pose itself, counted from the owner's side drawing. Build 398: the travel is 397's; the rest pose puts all of it inside the reach of his drawing (boom -38.5 to 66.4, arm 0 to 122, bucket 1 to 180), so no cylinder is pulled out of its sleeve
  function x3Pose(){return X3P[store.active]||(X3P[store.active]={b:0,a:0,k:0,s:0,l:0,r:0,h:0,x:0,y:0,v:{}})}
  // ---- places: the machine's own side view (x forward, z up), turned part by part
  // build 398: the pins of the new machine, written by its maker (pack8.py). bf boom foot, af arm, at bucket, R J K its rocker and link, cb bc the lifting cylinders, ar rp the arm's, kb the bucket's; xw zw rw the wheels of a track, ry its middle, oy the boom beside the middle, rx rz rr its rollers, tL its length
  var X3J={bf:[0.0824,1.7017],af:[5.2317,0.9775],at:[2.5678,0.306],R:[2.9656,0.3715],J:[2.5058,0.0892],K:[2.2006,0.4904],bc:[2.2219,2.3562],ar:[3.0685,2.4964],rp:[6.052,0.8755],kb:[4.879,0.2614],cb:[0.6248,1.1687],cy:0.2848,oy:-0.102,xw:1.683,zw:0.3719,rw:0.2996,ry:1.0893,rx:[1.2368,0.9265,0.6162,0.2065,-0.2125,-0.6205,-0.935,-1.2385],rz:0.2082,rr:0.085,tL:8.61818},X3NS=46,X3D=Math.PI/180;
  function x3T(p,o,d){var c=Math.cos(d*X3D),s=Math.sin(d*X3D),x=p[0]-o[0],z=p[1]-o[1];return [o[0]+c*x-s*z,o[1]+s*x+c*z]}
  function x3Fk(b,a,k){b+=X3R[0];a+=X3R[1];k+=X3R[2];var o={},B=function(p){return x3T(p,X3J.bf,b)},A=function(p){return B(x3T(p,X3J.af,a))};o.af=B(X3J.af);o.at=A(X3J.at);o.B=B;o.A=A;o.K=function(p){return A(x3T(p,X3J.at,k))};return o}
  // how deep the bucket or arm is in the floor, the body or a track: a move that makes it deeper stops there
  function x3Hit(b,a,k,s){var f=x3Fk(b,a,k),d=0,c=Math.cos(s),q=Math.sin(s);[[3.468,1.205],[2.885,1.292],[2.448,1.309],[2.04,1.103],[2.003,0.901],[2.09,0.51]].map(f.K).concat([f.at,f.A([2.51,.09]),f.A([3.9,.3]),f.A([4.9,.2]),f.A([6.13,.85])]).forEach(function(p){
    d=Math.max(d,.04-p[1]);if(p[1]<2.8) d=Math.max(d,Math.min(1.42-p[0],2.8-p[1]));if(p[1]<.86){var x=p[0]*c,y=-p[0]*q,ax=2.10-Math.abs(x),ay=1.85-Math.abs(y);if(ax>0&&ay>0) d=Math.max(d,Math.min(ax,ay,.86-p[1]))}});return d}
  // build 387 ("Body stay, track berpusing"), in the yellow cab too since 388 ("Ya buat juga di kabin kuning"): the tracks turn on the ground, by h, and the body keeps the way it looks
  function x3Step(P,v,dt){var mv=false,e=1-Math.exp(-dt/.11);['l','r','s','b','a','k'].forEach(function(n){var t=v[n]||0,u=P.v[n]||0;u+=(t-u)*e;if(Math.abs(t-u)<.6) u=t;P.v[n]=u;if(u) mv=true});var q=P.v;
    if(P.home){var g=1-Math.exp(-dt/.16),far=0;P.s=((P.s+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;P.h=((P.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;['b','a','k','s','h'].forEach(function(n){P[n]-=P[n]*g;far=Math.max(far,Math.abs(P[n])*(n==='s'||n==='h'?57:1))});if(far<.05){P.b=P.a=P.k=P.s=P.h=0;P.home=0}mv=true}
    if(!mv) return false;
    var yw=P.h,d0=x3Hit(P.b,P.a,P.k,P.s+yw);['b','a','k'].forEach(function(n){if(!q[n]) return;var o=P[n],w=Math.max(X3L[n][0],Math.min(X3L[n][1],o+q[n]/100*X3SP[n]*dt)),z={b:P.b,a:P.a,k:P.k};z[n]=w;var d=x3Hit(z.b,z.a,z.k,P.s+yw);if(d>d0+1e-5&&d>0) return;d0=d;P[n]=w});
    if(q.s){var s=P.s+q.s/100*X3SP.sw*X3D*dt,d2=x3Hit(P.b,P.a,P.k,s+yw);if(!(d2>d0+1e-5&&d2>0)) P.s=s}
    var L=q.l/100*X3SP.tr,R=q.r/100*X3SP.tr,m=(L+R)/2*dt;P.l+=L*dt;P.r+=R*dt;P.h+=(R-L)/(2*X3J.ry)*dt;P.x+=m*Math.cos(P.h);P.y+=m*Math.sin(P.h);
    var W=11.2;P.x-=Math.floor(P.x/W)*W;P.y-=Math.floor(P.y/W)*W;return true}
  function x3Away(P){return Math.abs(Math.sin(P.h/2))>.004||Math.abs(P.b)>.3||Math.abs(P.a)>.3||Math.abs(P.k)>.3||Math.abs(Math.sin(P.s/2))>.004}
  // ---- 4 x 4 matrices, column by column
  function m4(a,b){var o=new Float32Array(16);for(var c=0;c<4;c++) for(var r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
  function m4t(x,y,z){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1])}
  function m4z(a){var c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])}
  function m4y(o,d,y,at){var c=Math.cos(d),s=Math.sin(d),A=at||[0,0];return new Float32Array([c,0,s,0,0,1,0,0,-s,0,c,0,o[0]-c*A[0]+s*A[1],y||0,o[1]-s*A[0]-c*A[1],1])} // turn in the side view: the point at goes to o
  function v3n(a){var l=Math.hypot(a[0],a[1],a[2]);return [a[0]/l,a[1]/l,a[2]/l]}
  function v3x(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  function v3d(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
  function m4look(e,z){var x=v3n(v3x([0,0,1],z)),y=v3x(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-v3d(x,e),-v3d(y,e),-v3d(z,e),1])}
  var X3VS='#version 300 es\nprecision highp float;layout(location=0) in vec3 p;layout(location=1) in vec2 q;layout(location=2) in vec3 n;uniform mat4 V,M;uniform vec4 B,Q[97];uniform float s;out vec3 w,N;flat out int m;out float ao;out vec3 lp;\n'+
    'void main(){vec3 a=p*s,b=n;if(B.x>.5){float t=fract((float(gl_InstanceID)+.3)/'+X3NS+'.+B.y/'+X3J.tL.toFixed(5)+')*96.;int i=int(t);vec4 c=mix(Q[i],Q[i+1],t-float(i));float C=cos(c.z),S=sin(c.z);a=vec3(c.x+C*a.x-S*a.z,a.y+B.z,c.y+S*a.x+C*a.z);b=vec3(C*b.x-S*b.z,b.y,S*b.x+C*b.z);}'+
    'vec4 W=M*vec4(a,1.);w=W.xyz;lp=a;N=mat3(M)*b;m=int(q.x*255.+.5);ao=q.y;gl_Position=V*W;}';
  // the light of the studio: four soft boxes as in the still picture, each with its size, and the room
  var X3LT='const vec3 LC[4]=vec3[4](vec3(-1.,-6.,9.),vec3(9.,-5.,3.),vec3(-8.,3.,5.),vec3(3.,8.,6.));const vec2 LH[4]=vec2[4](vec2(3.5,1.5),vec2(1.,3.),vec2(1.,3.),vec2(4.5,1.));const vec3 LE[4]=vec3[4](vec3(1500.,1440.,1350.),vec3(525.,602.,700.),vec3(1300.,975.,650.),vec3(1050.,1275.,1500.));const vec3 TG=vec3(1.5,0.,2.1);\n'+
    'vec3 sky(vec3 r){float h=r.z*.5+.5;return mix(vec3(.07,.075,.08),vec3(.34,.40,.48),smoothstep(.3,.95,h))+vec3(.34,.38,.42)*exp(-abs(r.z-.08)*7.);}\n';
  var X3FS='#version 300 es\nprecision highp float;precision highp sampler2DShadow;precision highp int;in vec3 w,N,lp;flat in int m;in float ao;out vec4 o;uniform vec3 E;uniform mat4 S;uniform sampler2DShadow D;uniform float lit,fd,bk;uniform vec4 T[26];\n'+X3LT+
    'float sh(vec3 p,vec3 n){vec4 q=S*vec4(p+n*.075,1.);vec3 c=q.xyz*.5+.5;c.z-=.0016;if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))) return 1.;float a=0.,e=1./float(textureSize(D,0).x);for(int i=0;i<9;i++){vec2 k=vec2(float(i%3)-1.,float(i/3)-1.)*1.7*e;a+=texture(D,vec3(c.xy+k,c.z));}return a/9.;}\n'+
    'vec3 box(vec3 p,vec3 r,float ro){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 z=normalize(TG-LC[i]),x=normalize(cross(z,vec3(0.,0.,1.))),y=cross(x,z);float d=dot(r,-z);if(d<.02) continue;vec3 q=p+r*(dot(LC[i]-p,-z)/d)-LC[i];float g=dot(LC[i]-p,-z)/d;if(g<0.) continue;vec2 a=vec2(dot(q,x),dot(q,y)),h=LH[i];float b=ro*ro*g*1.25+.12;vec2 c=smoothstep(h+b,h-b,abs(a));vec2 k=min(vec2(1.),h/(b*.9));s+=(i==3?.35:.6)*LE[i]/(12.566*h.x*h.y)*c.x*c.y*k.x*k.y;}return s;}\n'+
    'vec3 pbr(vec3 c){float x=min(c.r,min(c.g,c.b)),f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p<.76) return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}\n'+
    'void main(){vec3 n=normalize(N),v=normalize(E-w);if(dot(n,v)<0.) n=normalize(n-v*dot(n,v)*1.02);vec4 A=T[m*2],G=T[m*2+1];vec3 al=A.rgb;float ro=A.a,me=G.x,ct=G.y,ks=sh(w,n);vec3 r=reflect(-v,n);float nv=max(dot(n,v),.03),fr=pow(1.-nv,5.);'+
    'vec3 dn=fwidth(n);ro=sqrt(sqrt(min(1.,ro*ro*ro*ro+min(dot(dn,dn)*.6,.25))));'+
    'vec3 df=vec3(0.);for(int i=0;i<4;i++){vec3 l=LC[i]-w;float d2=dot(l,l);l/=sqrt(d2);float c=max(dot(n,l)*.94+.06,0.),e=max(dot(-l,normalize(TG-LC[i])),0.);df+=LE[i]*c*e/(9.8696*d2)*(i==0?mix(.16,1.,ks):mix(.5,1.,ao));}'+
    'df+=mix(vec3(.05,.047,.045),vec3(.17,.205,.25),n.z*.5+.5)*mix(.6,1.,clamp(w.z*.3,0.,1.))*ao*ao;vec3 f0=mix(vec3(.04),al,me),F=f0+(max(vec3(1.-ro),f0)-f0)*fr;float oc=mix(ao,1.,.25);'+
    'vec3 L0=box(w,r,ro),sk=sky(r);float hs=mix(1.,ks,.35);vec3 c=al*(1.-me)*df*mix(.35,1.,ao)+(L0*hs+sk*mix(1.,.8,ro))*F*oc*mix(1.,.55,ro);'+
    'if(m==6){float q=lp.x*.9+lp.z*.55+r.x*1.6+r.z;sk+=vec3(.55,.68,.80)*(smoothstep(.30,.34,fract(q*.62))*smoothstep(.62,.58,fract(q*.62))+.6*smoothstep(.70,.73,fract(q*.62))*smoothstep(.80,.77,fract(q*.62)))*(.35+.65*smoothstep(1.4,2.9,lp.z));}if(ct>0.){float k=(.04+.96*fr)*ct;c=c*(1.-k)+(box(w,r,sqrt(sqrt(.00007+min(dot(dn,dn)*.6,.2))))*hs+sk*1.3)*k*oc;}'+
    'c+=al*G.z*(m==8?bk:1.);c*=lit*.86;c=pbr(c);c=pow(max(c,0.),vec3(1./2.2));if(fd>0.) c*=max(0.,1.+w.z*.42)*fd;o=vec4(c,1.);}';
  var X3SV='#version 300 es\nprecision highp float;void main(){}',X3BV='#version 300 es\nout vec2 u;void main(){u=vec2(gl_VertexID%2,gl_VertexID/2)*2.;gl_Position=vec4(u*2.-1.,.9999,1.);u=u*2.-1.;}';
  // the floor: slabs that slide and turn under the machine, a ring of marks, the shadow, and a dark mirror
  var X3FF='#version 300 es\nprecision highp float;precision highp sampler2DShadow;in vec2 u;out vec4 o;uniform mat4 I,S;uniform vec3 E;uniform sampler2DShadow D;uniform vec4 O;uniform vec4 K;uniform float px,ps;\n'+
    'float sh(vec3 p){vec4 q=S*vec4(p,1.);vec3 c=q.xyz*.5+.5;c.z-=.001;float a=0.,e=1./float(textureSize(D,0).x);for(int i=0;i<16;i++){vec2 k=(vec2(float(i%4),float(i/4))-1.5)*2.6*e;a+=texture(D,vec3(c.xy+k,c.z));}return a/16.;}\n'+
    'float ln(float x,float w,float a){float d=abs(fract(x-.5)-.5);return 1.-smoothstep(w,w+a,d);}\n'+
    'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}\n'+
    'void main(){vec4 a=I*vec4(u,1.,1.);vec3 d=normalize(a.xyz/a.w-E);vec3 bg=mix(vec3(.0016,.0022,.0032),vec3(.017,.024,.034),exp(-dot(u-vec2(.05,-.1),u-vec2(.05,-.1))*2.1));if(d.z>-.02){o=vec4(pow(bg,vec3(.4545)),1.);return;}'+
    'vec3 p=E+d*(-E.z/d.z);float r=length(p.xy-vec2(.6,0.)),R=length(p.xy);vec2 g=p.xy+O.xy;'+
    'float aa=px*length(p-E)/max(-d.z,.12);vec2 q=g/1.4;float l=max(ln(q.x,.007,aa*.72),ln(q.y,.007,aa*.72));vec2 ci=mod(floor(q+.5),8.);float sl=h2(ci);'+
    'float f=exp(-r*r*.032),s=sh(p);vec3 lt=vec3(.021,.028,.037)*(.80+.4*sl);vec2 sp=mod(g,11.2)*5.;float dt=h2(floor(sp));vec2 sf=fract(sp)-.5;lt+=vec3(.022,.027,.033)*step(.93,dt)*(1.-smoothstep(.06,.06+aa*5.,length(sf)));lt=mix(lt,vec3(.075,.092,.112),l*.55);lt*=f*mix(.16,1.,s);'+
    // contact shade under the tracks
    'vec2 pt=vec2(cos(O.z)*p.x+sin(O.z)*p.y,cos(O.z)*p.y-sin(O.z)*p.x);vec2 c=vec2(max(abs(pt.x)-1.8,0.),max(abs(abs(pt.y)-1.09)-.34,0.));lt*=mix(.10,1.,smoothstep(0.,.75,length(c)));lt*=mix(.55,1.,smoothstep(1.,2.6,R));'+
    'float an=atan(p.y,p.x),nt=an/6.2831853*48.,tk=abs(fract(nt+.5)-.5)*6.2831853*R/48.,id=floor(nt+.5),le=mod(id,12.)<.5?.42:mod(id,4.)<.5?.26:.15;float t=(1.-smoothstep(.022,.022+aa,tk))*smoothstep(3.0-aa,3.0,R)*(1.-smoothstep(3.0+le,3.0+le+aa,R));'+
    'float wv=K.x!=0.?pow(max(0.,cos(an*3.+K.y*sign(K.x))),3.):0.;vec3 tc=mix(vec3(.30,.36,.42)*.42,vec3(1.,.80,.12),wv*abs(K.x));float rb=wv*abs(K.x)*(1.-smoothstep(.02,.05+aa,abs(R-3.52)));'+
    'vec3 k=bg*.45+lt+tc*t*mix(.5,1.,s)+vec3(1.,.78,.08)*rb*.9;o=vec4(pow(k,vec3(.4545)),mix(1.,1.-ps,f));}';
  function x3Prog(g,v,f){var p=g.createProgram();[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].forEach(function(q){var s=g.createShader(q[0]);g.shaderSource(s,q[1]);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS)&&!g.isContextLost()) throw new Error('3D shader: '+g.getShaderInfoLog(s));g.attachShader(p,s)});g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS)) throw new Error('3D link: '+g.getProgramInfoLog(p));var u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var a=g.getActiveUniform(p,i).name.replace('[0]','');u[a]=g.getUniformLocation(p,a)}return {p:p,u:u}}
  function x3Make(data,pro){var cv=document.createElement('canvas'),g=cv.getContext('webgl2',{alpha:!!pro,antialias:true,depth:true,powerPreference:'default',preserveDrawingBuffer:!!X3S.keep,failIfMajorPerformanceCaveat:!X3S.force});if(!g) return null;
    // a picture worked out by the processor instead of a graphics chip is far too slow: then the still picture stays
    var ri=g.getExtension('WEBGL_debug_renderer_info');if(!X3S.force&&ri&&/swiftshader|llvmpipe|softpipe|software/i.test(String(g.getParameter(ri.UNMASKED_RENDERER_WEBGL)))) return null;cv.className='cab-3d';
    var G={cv:cv,g:g,d:data,pro:pro,ti:0,ms:0,n:0,lit:{b:1,u:1,o:1,a:1,k:1,l:1,r:1},cam:null,mk:0};
    var bs=atob(data.b),by=new Uint8Array(bs.length);for(var i=0;i<bs.length;i++) by[i]=bs.charCodeAt(i);var nv=data.nv*12;
    G.vao=g.createVertexArray();g.bindVertexArray(G.vao);var vb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,by.subarray(0,nv),g.STATIC_DRAW);var ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);
    // every part counts its corners from 0; here they are counted through
    var id=new Uint16Array(by.buffer.slice(nv)),ix=id;Object.keys(data.p).forEach(function(k){var q=data.p[k];for(var j=q.i;j<q.i+q.c;j++) ix[j]=id[j]+q.v});g.bufferData(g.ELEMENT_ARRAY_BUFFER,ix,g.STATIC_DRAW);
    g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.SHORT,true,12,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.UNSIGNED_BYTE,true,12,6);g.enableVertexAttribArray(2);g.vertexAttribPointer(2,3,g.BYTE,true,12,8);G.e=g.createVertexArray();
    G.A=x3Prog(g,X3VS,pro?X3FSP():X3FS);G.H=x3Prog(g,X3VS,X3SV);G.F=x3Prog(g,X3BV,pro?X3FFP():X3FF);    var tq=new Float32Array(97*4);for(i=0;i<97;i++){var tp=data.tr.p[i%96];tq[i*4]=tp[0];tq[i*4+1]=tp[1];tq[i*4+2]=tp[2]+(i===96?2*Math.PI:0)}[G.A,G.H].forEach(function(p){g.useProgram(p.p);g.uniform4fv(p.u.Q,tq)});
    var sz=G.ss=1024,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,sz,sz);[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL]].forEach(function(q){g.texParameteri(g.TEXTURE_2D,q[0],q[1])});
    G.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,G.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE) return null;g.bindFramebuffer(g.FRAMEBUFFER,null);
    // paint, dark steel, black, steel, chrome, rubber, glass, lamp, beacon, bucket link: colour + roughness, then metal, clear coat, own light
    G.T=new Float32Array(pro?X3TP:[.86,.375,.004,.30, 0,.7,0,0, .022,.024,.028,.45, 0,.2,0,0, .008,.008,.009,.7, 0,0,0,0, .32,.33,.35,.32, 1,0,0,0, .85,.86,.88,.14, 1,0,0,0, .03,.031,.034,.55, .6,0,0,0, .015,.03,.045,.06, 0,1,0,0, 1,.93,.75,.2, 0,0,2.2,0, 1,.16,.02,.3, 0,0,1.3,0, .20,.215,.235,.36, .25,.35,0,0]);
    cv.addEventListener('webglcontextlost',function(e){e.preventDefault();if(X3===G) x3Off('lost')});return G}
  // the still picture comes back; the board is drawn again with it
  function x3Off(why){X3S.off=why;X3=null;if(CAB) syncBoard()}
  // Each look has its own machine; only one is kept in the graphics chip
  function x3Load(K,cb){if(X3S.off) return;var src=K.x3;if(X3&&X3.src===src) return cb();X3S.cb=cb;if(X3S.w===src) return;X3S.w=src;libLoad(src,'MK6EXC',function(d){window.MK6EXC=null;if(X3S.w!==src) return;X3S.w=null;if(!d){X3S.off='file';return}x3Drop();try{X3=x3Make(d,K.pro);if(X3) X3.src=src;else X3S.off='no WebGL 2'}catch(e){X3=null;X3S.off='error';mk6Err('3D excavator',e)}if(X3) X3S.cb()})}
  function x3Drop(){var G=X3,e;X3=null;if(!G) return;G.cv.remove();e=G.g.getExtension('WEBGL_lose_context');if(e) e.loseContext()}
  // the list of what is drawn: [part, matrix, group that lights up, belt]
  function x3List(P){var f=x3Fk(P.b,P.a,P.k),U=m4z(-P.s),Y=m4z(P.h),J=X3J,l=[],b=(P.b+X3R[0])*X3D,a=b+(P.a+X3R[1])*X3D,k=a+(P.k+X3R[2])*X3D,y=function(m){return m4(U,m)};
    l.push(['base',Y,'b'],['upper',U,'u'],['boom',y(m4y(f.B(J.bf),b,0,J.bf)),'o'],['arm',y(m4y(f.af,a,0,J.af)),'a'],['bucket',y(m4y(f.at,k,0,J.at)),'k']);
    // the rocker and the link that turn the bucket: where two circles meet
    var R=f.A(J.R),K=f.K(J.K),l1=Math.hypot(J.J[0]-J.R[0],J.J[1]-J.R[1]),l2=Math.hypot(J.J[0]-J.K[0],J.J[1]-J.K[1]),dx=K[0]-R[0],dz=K[1]-R[1],d=Math.max(Math.abs(l1-l2)+1e-4,Math.min(l1+l2-1e-4,Math.hypot(dx,dz))),q=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-q*q)),ex=dx/Math.hypot(dx,dz),ez=dz/Math.hypot(dx,dz);
    var jj=[R[0]+ex*q-ez*h,R[1]+ez*q+ex*h];l.push(['rocker',y(m4y(R,Math.atan2(jj[1]-R[1],jj[0]-R[0])-Math.atan2(J.J[1]-J.R[1],J.J[0]-J.R[0]),0,J.R)),'k'],['link',y(m4y(jj,Math.atan2(K[1]-jj[1],K[0]-jj[0])-Math.atan2(J.K[1]-J.J[1],J.K[0]-J.J[0]),0,J.J)),'k']);
    var cy=function(n,A,B,g,yy){var t=Math.atan2(B[1]-A[1],B[0]-A[0]);l.push([n,y(m4y(A,t,yy)),g],[n+'r',y(m4y(B,t+Math.PI,yy)),g]);P.cy=P.cy||{};P.cy[n]=Math.hypot(B[0]-A[0],B[1]-A[1])};
[J.oy-J.cy,J.oy+J.cy].forEach(function(q){cy('cA',J.cb,f.B(J.bc),'o',q)});cy('cB',f.B(J.ar),f.A(J.rp),'a',J.oy);cy('cC',f.A(J.kb),jj,'k',J.oy);
    // tracks: left is the far side, right the near one; the sprocket at the back, the idler in front
    [[J.ry,P.l,'l'],[-J.ry,P.r,'r']].forEach(function(t){l.push(['shoe',Y,t[2],[1,-t[1],t[0]]],['wheel',m4(Y,m4y([-J.xw,J.zw],-t[1]/J.rw,t[0])),t[2]],['idler',m4(Y,m4y([J.xw,J.zw],-t[1]/J.rw,t[0])),t[2]]);for(var i=0;i<8;i++) l.push(['roll',m4(Y,m4y([J.rx[i],J.rz],-t[1]/J.rr,t[0])),t[2]])});l.f=f;return l}
  // the camera stands where the still picture was taken from. Only when the arm would leave the screen it steps back and follows
  var X3CD=(function(){var y=28*X3D,e=14*X3D;return [Math.sin(y)*Math.cos(e),-Math.cos(y)*Math.cos(e),Math.sin(e)]})();
  // build 398: from the front right, as in the third of the pictures, so the cab is seen past the boom
  var X3CDP=(function(){var y=48*X3D,e=9*X3D;return [Math.sin(y)*Math.cos(e),-Math.cos(y)*Math.cos(e),Math.sin(e)]})();
  function x3Mid(l){var o=[];l.forEach(function(p,i){l.slice(i+1).forEach(function(q){if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<3.4) o.push([0,1,2].map(function(j){return (p[j]+q[j])/2}))})});return o}
  function x3Cam(G,P,V,snap){var f=x3Fk(P.b,P.a,P.k),c=Math.cos(-P.s),s=Math.sin(-P.s),z=G.pro?X3CDP:X3CD,x=v3n(v3x([0,0,1],z)),y=v3x(z,x),pt=[[-2.04,-1.45,0],[2.04,-1.45,0],[-2.04,1.45,0],[2.04,1.45,0]],up=function(X,Y,Z){pt.push([c*X-s*Y,s*X+c*Y,Z])};
    [[-2.57,-.4,1.3],[-2.57,.4,1.3],[-2.05,-1.2,2.0],[-2.05,1.2,2.0],[-.9,-1.02,2.9],[.6,1.2,2.75]].forEach(function(p){up(p[0],p[1],p[2])});[f.B([2.12,2.70]),f.B([3.05,2.58]),f.A([6.14,.86]),f.A([5.9,.6]),f.A([4.9,.2])].forEach(function(p){up(p[0],0,p[1])});[[3.468,1.205],[2.6,1.32],[2.0,1.0],[2.09,.51]].forEach(function(p){var k=f.K(p);up(k[0],X3J.oy-.37,k[1]);up(k[0],X3J.oy+.37,k[1])});
    var lo=[9,9],hi=[-9,-9],l2=9,h2=-9,T=[1.5,0,2.1],D=G.dist=G.pro?20:30;pt.forEach(function(p,i){var q=[p[0]-T[0],p[1]-T[1],p[2]-T[2]],w=D/(D-v3d(q,z)),a=v3d(q,x)*w,b=v3d(q,y)*w;if(i>3){l2=Math.min(l2,a);h2=Math.max(h2,a)}lo[0]=Math.min(lo[0],a);hi[0]=Math.max(hi[0],a);lo[1]=Math.min(lo[1],b);hi[1]=Math.max(hi[1],b)});
    // fw: how far the machine above its tracks may reach to each side, where something stands beside it. V: half width and half height of the screen in machine units at rest, the place of its middle, and the room to keep free at the top
    var sx=V.hw*.95,st=V.hh*V.top,sb=V.hh*.95,fx=V.fw||sx,k=Math.max(1,(hi[0]-lo[0])/(2*sx),(h2-l2)/(2*fx),(hi[1]-lo[1])/(st+sb)),cx=Math.max(h2-fx*k,Math.min(l2+fx*k,Math.max(hi[0]-sx*k,Math.min(lo[0]+sx*k,V.cx*k)))),cy=Math.max(hi[1]-st*k,Math.min(lo[1]+sb*k,V.cy*k)),w=[cx,cy,k];
    // lx, ly: a corner at the upper left that something stands in (the logo of Pro yellow upright). A part of the machine that comes near it takes the whole picture lower, bit by bit
    if(V.lx!=null){var near=0;pt.push.apply(pt,x3Mid(pt.slice(10)));pt.slice(4).forEach(function(p){var q=[p[0]-T[0],p[1]-T[1],p[2]-T[2]],v=D/(D-v3d(q,z)),X=(v3d(q,x)*v-cx)/k,Y=(v3d(q,y)*v-cy)/k;near=Math.max(near,Math.min(1,Math.max(0,(V.lx+1.7-X)/1.2))*Math.min(1,Math.max(0,(Y-V.ly+1)/.8)))});
      if(near){st-=near*Math.max(0,st-V.ly);k=Math.max(k,(hi[1]-lo[1])/(st+sb));cx=Math.max(h2-fx*k,Math.min(l2+fx*k,Math.max(hi[0]-sx*k,Math.min(lo[0]+sx*k,V.cx*k))));cy=Math.max(hi[1]-st*k,Math.min(lo[1]+sb*k,V.cy*k));w=[cx,cy,k]}}
    var C=G.cam;if(!C||snap) C=G.cam=w.slice();else{for(var i=0;i<3;i++) C[i]+=(w[i]-C[i])*G.ce}G.cb=Math.abs(C[0]-w[0])+Math.abs(C[1]-w[1])+Math.abs(C[2]-w[2])>.004;if(!G.cb) G.cam=C=w;
    var E=[0,1,2].map(function(i){return T[i]+z[i]*D}),n=D-14,F=D+16,hw=V.hw*C[2]*n/D,hh=V.hh*C[2]*n/D,ox=C[0]*n/D,oy=C[1]*n/D,l=ox-hw,r=ox+hw,b=oy-hh,t=oy+hh;
    var Pj=new Float32Array([2*n/(r-l),0,0,0,0,2*n/(t-b),0,0,(r+l)/(r-l),(t+b)/(t-b),-(F+n)/(F-n),-1,0,0,-2*F*n/(F-n),0]),Vw=m4look(E,z);G.E=E;
    var iP=new Float32Array([(r-l)/(2*n),0,0,0,0,(t-b)/(2*n),0,0,0,0,0,-(F-n)/(2*F*n),(r+l)/(2*n),(t+b)/(2*n),-1,(F+n)/(2*F*n)]),iV=new Float32Array([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,E[0],E[1],E[2],1]);G.I=m4(iV,iP);G.V=m4(Pj,Vw);G.px=2*hh/n/G.cv.height}
  function x3Sm(P){var z=v3n([-3.0,-5.6,5.4]),x=v3n(v3x([0,0,1],z)),y=v3x(z,x),T=[2.6*Math.cos(P.s),-2.6*Math.sin(P.s),1.2],s=6.9,d=2*s/1024,a=v3d(T,x),b=v3d(T,y),c=v3d(T,z);a=Math.round(a/d)*d;b=Math.round(b/d)*d;
    var e=[0,1,2].map(function(i){return x[i]*a+y[i]*b+z[i]*(c+14)});return m4(new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-1/13,0,0,0,-14/13,1]),m4look(e,z))}
  function x3Draw(G,P,V,snap){if(X3S.nd){G.nd=(G.nd||0)+1;return}var g=G.g,q=X3Q[G.ti],W=Math.max(2,Math.round(G.w*Math.min(G.dpr,q[0]))),H=Math.max(2,Math.round(G.h*Math.min(G.dpr,q[0])));if(G.cv.width!==W||G.cv.height!==H){G.cv.width=W;G.cv.height=H}
    x3Cam(G,P,V,snap);var X3SM=x3Sm(P),L=x3List(P),L2=L,mir1=q[1]&&!G.pro,pr=G.d.p,run=function(pg,vp,main,fd,mir){var u=pg.u;g.useProgram(pg.p);g.uniformMatrix4fv(u.V,false,vp);(main?L2:L).forEach(function(q){if(q[0]==='glass'){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)}if(mir&&q[0].charAt(0)==='c') return;var p=pr[q[0]],B=q[3];g.uniformMatrix4fv(u.M,false,q[1]);g.uniform1f(u.s,p.s);g.uniform4f(u.B,B?1:0,B?B[1]:0,B?B[2]:0,0);if(main) g.uniform1f(u.lit,G.lit[q[2]]);
      if(B) g.drawElementsInstanced(g.TRIANGLES,p.c,g.UNSIGNED_SHORT,p.i*2,X3NS);else g.drawElements(g.TRIANGLES,p.c,g.UNSIGNED_SHORT,p.i*2)})};
    // the small parts (rails, bolts, plates) throw no shadow of their own; the glass comes last, for what is behind it shows through
    if(G.pro) L2=L.concat(L.slice(0,5).map(function(q){return [q[0]+'d',q[1],q[2]]}),[['glass',L[1][1],'u']]);
    g.bindVertexArray(G.vao);g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER,G.fb);g.viewport(0,0,G.ss,G.ss);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.5,2);run(G.H,X3SM,false);g.disable(g.POLYGON_OFFSET_FILL);
    g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,H);if(G.pro) g.clearColor(0,0,0,0);else g.clearColor(.02,.026,.034,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);var A=G.A;g.useProgram(A.p);g.uniform4fv(A.u.T,G.T);g.uniform3fv(A.u.E,G.E);g.uniformMatrix4fv(A.u.S,false,X3SM);g.uniform1i(A.u.D,0);g.uniform1f(A.u.bk,G.bk);
    if(mir1){g.frontFace(g.CW);g.uniform1f(A.u.fd,.62);var mz=new Float32Array([1,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,1]);run(A,m4(G.V,mz),true,1,true);g.frontFace(g.CCW);g.clear(g.DEPTH_BUFFER_BIT)}
    var F=G.F;g.useProgram(F.p);g.bindVertexArray(G.e);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);if(mir1){g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)}g.uniformMatrix4fv(F.u.I,false,G.I);g.uniformMatrix4fv(F.u.S,false,X3SM);g.uniform3fv(F.u.E,G.E);g.uniform1i(F.u.D,0);g.uniform4f(F.u.O,P.x,P.y,P.h,0);g.uniform4f(F.u.K,G.sw||0,G.swp||0,0,0);g.uniform1f(F.u.px,G.px);g.uniform1f(F.u.ps,q[1]?.36:0);g.drawArrays(g.TRIANGLES,0,3);
    g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);g.bindVertexArray(G.vao);g.useProgram(A.p);g.uniform1f(A.u.fd,0);run(A,G.V,true);g.disable(g.BLEND);g.bindVertexArray(null);G.nd=(G.nd||0)+1}
  // finest first: pixels for each screen pixel, mirror in the floor, every how many frames
  var X3Q=[[3.5,1,1],[3,1,1],[2,1,1],[1.5,0,1],[1.25,0,2]];
  // ---- in the cab: the drawing stands where the still picture stood, and takes its place once it is ready
  function x3In(A){if(X3S.off) return;x3Load(A.K,function(){if(CAB!==A||!X3) return;var G=X3,D=A.D,k=A.k,g=D.gl,u=A.ew/8.8,L=(A.w-D.W*k)/2,T=A.dy;
    G.w=(g[2]-g[0])*k;G.h=(g[3]-g[1])*k;G.dpr=window.devicePixelRatio||1;G.cv.style.cssText='left:'+(g[0]*k+L)+'px;top:'+(g[1]*k+T)+'px;width:'+G.w+'px;height:'+G.h+'px;'+(A.K.pro?'clip-path:path("'+prScr(D,k,g[0],g[1])+'")':'border-radius:'+6*k+'px');
    var cx=(g[0]+g[2])/2,cy=(g[1]+g[3])/2,mx=D.m[0]+D.m[2]/2,my=D.m[1]+D.m[2]*5.2/8.8/2;A.x3={V:{fw:(D.fw||0)*k/u,hw:G.w/2/u,hh:G.h/2/u,cx:(cx-mx)*k/u,cy:(my-cy)*k/u,lx:D.lg?(D.lg[0]-cx)*k/u:null,ly:D.lg?(cy-D.lg[1])*k/u:0,top:Math.max(.4,1-((D.tp||D.chip[1]+D.chip[3]+2)-g[1])/((g[3]-g[1])/2))},f:1,t:0};
    A.box.insertBefore(G.cv,A.camE);A.box.classList.add('cab-3');G.cv.classList.toggle('cab-3n',!G.seen&&!cabStill());G.seen=1;G.m=0;
    var b=A.rst=document.createElement('button');b.type='button';b.className='cab-hot cab-rst';b.setAttribute('aria-label','Put the excavator picture back');b.hidden=true;b.innerHTML='<i><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></i>';
    b.style.cssText='width:44px;height:44px;left:'+(D.rs?D.rs[0]*k+L+'px;top:'+(D.rs[1]*k+T)+'px':((D.pic[0]+D.pic[2])*k+L-46)+'px;top:'+((D.pic[1]+D.pic[3])*k+T-(A.mode==='land'?58:46))+'px');b.addEventListener('click',function(){x3Pose().home=1;feedback('tap')});cabDn(b);A.box.appendChild(b);x3Frame(A,performance.now())})}
  // what is really sent to each part: nothing while the E-Stop is on, after the link was lost, or for a hub that is left out
  function x3Vals(A){var ro=A.role,o=S.connected?rt.o:rt.t,v={},c0=!!S.connected;if(X3S.c&&!c0&&hubMsg) X3S.hold=1;if(c0||!hubMsg) X3S.hold=0;X3S.c=c0;
    ['l','r','s','b','a','k'].forEach(function(n){var c=ro[n];v[n]=c>=0&&!S.estop&&!X3S.hold&&!hubSkip((c/PER)|0)?Math.max(-100,Math.min(100,o[c]||0)):0});return v}
  function x3Frame(A,now){var G=X3,z=A.x3;if(!G||!z) return false;var P=x3Pose(),still=cabStill(),v=x3Vals(A),any=false,q=X3Q[G.ti],id=store.active;if(G.id!==id){G.id=id;z.f=1}
    ['l','r','s','b','a','k'].forEach(function(n){if(v[n]) any=true});if(any) P.home=0;
    var dt=Math.min(.05,(now-(z.t||now))/1000);z.t=now;G.ce=1-Math.exp(-dt/.13);
    // Animations Off: the machine stands still in its rest pose and only lights up the part that is driven, as the still picture did
    if(S.estop||X3S.hold) P.v={}; // these stop at once, without the soft end
    var mv=false;if(still){if(x3Away(P)||P.home){P=X3P[id]=null;P=x3Pose();z.f=1}}else mv=x3Step(P,v,dt);
    var on={l:v.l,r:v.r,b:v.l||v.r,u:v.s,o:v.s||v.b,a:v.s||v.a,k:v.s||v.k},li=false,e=still?1:1-Math.exp(-dt/.06);Object.keys(on).forEach(function(n){var w=!any||on[n]?1:.46,c=G.lit[n];if(c===w) return;c+=(w-c)*e;if(Math.abs(c-w)<.01) c=w;G.lit[n]=c;li=true});
    G.sw=still?(v.s?v.s/100:0):P.v.s/100||0;if(G.sw&&!still) G.swp=(G.swp||0)+dt*5;if(still&&G.sw!==z.sw){z.sw=G.sw;li=true}
    var bk=mv&&!P.home?.35+2.2*Math.pow(Math.max(0,Math.sin(now/170)),4):1;if(bk!==G.bk){G.bk=bk;li=true}
    var sh=!still&&x3Away(P)&&!mv;if(A.rst.hidden===sh) A.rst.hidden=!sh;
    if(!(mv||li||z.f||G.cb)){G.run=0;return false}
    // a slow phone gets a coarser picture, then half the pictures, and at last the still one
    if(G.run){G.ms+=now-G.last;if(!X3S.fix&&++G.n>=40){var a=G.ms/G.n;G.ms=G.n=0;if(a>(G.ti===4?75:25)){if(G.ti<4) G.ti++;else{x3Off('slow');return false}}}}else G.ms=G.n=0;G.run=1;G.last=now;
    G.odd=(G.odd||0)+1;if(G.odd%q[2]&&!z.f) return true;x3Draw(G,P,z.V,!!z.f||still);z.f=0;return true}
  // for the tests, whose computers have no graphics chip: force = draw all the same, nd = count the drawings but draw nothing, fix = keep the finest picture
  if(/[?&]mk6test\b/.test(location.search)) window.__x3={s:X3S,g:function(){return X3},cab:function(){return CAB},pose:x3Pose,put:function(P){X3P[store.active]=P},J:X3J,lim:X3L,list:x3List,hit:x3Hit,step:x3Step,draw:x3Draw,rest:X3R,set:function(i,v){setT(i,v,false)},again:function(o){X3=null;delete X3S.off;Object.keys(o||{}).forEach(function(k){X3S[k]=o[k]});syncBoard()}};

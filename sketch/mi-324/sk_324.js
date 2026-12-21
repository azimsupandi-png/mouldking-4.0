// Build 324 sketch (Dec 21). Azim: (1) Tilt drive has no setting for motor A, B and the servo: a Tilt setting page, opened
// by a gear button beside the X; (2) C1: Find hub shows the orange C1 (Bluetooth name Mi_Builder_C1B), and a C1 test box
// in Settings, Hubs that only connects and shows what the hub answers (no motor moves).
(function(){
  var css=document.createElement('style');
  css.textContent='.sk-gear{margin-left:auto}.mic-h .sk-gear + .mic-x{margin-left:8px}'+
    '.sk-c1 .hst-row b{font-weight:600;color:#d5d9df;text-align:right}.sk-c1 .sk-rx{margin:6px 0 0;padding:8px 10px;border-radius:12px;background:#0b0e12;border:1px solid #2b303a;font:12px/1.5 ui-monospace,monospace;color:#aab2bf}'+
    '@media (max-width:560px){#skTiltSet .mic-grid.mic-g3{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 6px}#skTiltSet .mic-grid>span:first-child{display:none}'+
    '#skTiltSet .mic-dir{grid-column:1/-1;margin-top:6px}#skTiltSet .mic-seg button{padding:7px 0;font-size:12px}#skTiltSet .mic-h small{display:none}#skTiltSet .mic-h .mic-x{margin-left:auto}#skTiltSet .sk-w{display:none}#skTiltSet .sk-a{display:inline}#skTiltSet .mic-row{flex-wrap:wrap}#skTiltSet .mic-row .btn.pri{flex-basis:100%}}'+
    '.sk-a{display:none}.sk-c1 .sk-rx span{display:block}.sk-c1 .sk-rx .o{color:#ffd84a}.sk-c1 .mi-test{display:flex;gap:8px;flex-wrap:wrap}.sk-c1 .mi-test .btn{flex:1;min-width:120px}';
  document.head.appendChild(css);
  var GEAR='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
  function tilt(){var o=document.getElementById('micTilt');if(!o) return;
    var x=o.querySelector('.mic-x');if(x&&!o.querySelector('.sk-gear')){var g=document.createElement('button');g.type='button';g.className='mic-x sk-gear';g.setAttribute('aria-label','Tilt setting');g.innerHTML=GEAR;
      g.addEventListener('click',function(){window.skTiltSet()});x.parentNode.insertBefore(g,x)}
    var sd=o.querySelector('.mic-side');if(sd&&!o.querySelector('.sk-sv')){var v=document.createElement('div');v.className='mic-val sk-sv';v.innerHTML='<i>SERVO 19</i><b class="y">0%</b>';sd.appendChild(v)}}
  var ROVER={u:[1,-1,0],d:[-1,1,0],l:[-1,-1,0],r:[1,1,0]},CAR={u:[1,-1,0],d:[-1,1,0],l:[0,0,-1],r:[0,0,1]};
  var DIR=[['u','Forward',0],['d','Back',180],['l','Left',270],['r','Right',90]];
  window.skTiltSet=function(car){
    var old=document.getElementById('skTiltSet');if(old) old.remove();var m=car?CAR:ROVER,t=document.getElementById('micTilt');
    var o=document.createElement('div');o.className='mic-pg';o.id='skTiltSet';o.style.top=(t?t.style.top:'64px');
    o.innerHTML='<div class="mic-h"><b>Tilt setting</b><small>Mibot \u00b7 what each tilt does to motor A, motor B and the servo</small><button type="button" class="mic-x" aria-label="Close"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div>';
    var card=document.createElement('div');card.className='mic-card';var g=document.createElement('div');g.className='mic-grid mic-g3';
    g.innerHTML='<span></span><span class="mic-hd">Motor A</span><span class="mic-hd">Motor B</span><span class="mic-hd">Servo</span>';
    DIR.forEach(function(d){var lab=document.createElement('span');lab.className='mic-dir';
      lab.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate('+d[2]+' 10 10)" d="M10 3 17 14H3z"/></svg>';lab.appendChild(document.createTextNode(d[1]));g.appendChild(lab);
      [0,1,2].forEach(function(i){var sg=document.createElement('div');sg.className='mic-seg';
        (i<2?[[1,'Fwd'],[-1,'Rev'],[0,'Off']]:[[-1,'Left'],[1,'Right'],[0,'Off']]).forEach(function(v){var b=document.createElement('button');b.type='button';if(i===2&&v[0]){b.innerHTML='<span class="sk-w">'+v[1]+'</span><span class="sk-a">'+(v[0]<0?'\u25c0':'\u25b6')+'</span>';b.setAttribute('aria-label',v[1])}else b.textContent=v[1];if(!v[0]) b.className='off';b.setAttribute('aria-pressed',String(m[d[0]][i]===v[0]));sg.appendChild(b)});
        g.appendChild(sg)})});
    card.appendChild(g);o.appendChild(card);
    var row=document.createElement('div');row.className='mic-row';
    ['Reset (Rover)','Reset (car + servo)','Done'].forEach(function(n,k){var b=document.createElement('button');b.type='button';b.className='btn'+(k===2?' pri':'');b.textContent=n;row.appendChild(b)});
    o.appendChild(row);
    var p=document.createElement('p');p.className='veh-note';p.textContent='Only for Tilt drive. Joysticks keep their own Joystick settings.';o.appendChild(p);
    document.body.appendChild(o)};
  // C1 in Find hub
  function find(){var ul=document.getElementById('hFindList');if(!ul||!ul.children.length||ul.querySelector('.sk-c1row')) return;
    var li=document.createElement('li');li.className='hub sk-c1row';li.innerHTML='<b>Mi_Builder_C1B \u00b7 F3:7F:0C:70:DB:EF</b><small>Mi Builder C1 \u00b7 -99 dBm \u00b7 tap to use for hub 2</small>';ul.appendChild(li)}
  // C1 test box in Settings, Hubs
  function c1(){var bx=document.getElementById('miBox');if(!bx||bx.hidden||bx.querySelector('.sk-c1')) return;
    var c=document.createElement('div');c.className='lg-hub mi-hub sk-c1';
    c.innerHTML='<div class="lg-top"><b>Hub 2 \u00b7 Mi Builder C1 (test)</b><span class="lg-st">Connected</span></div>'+
      '<p class="mi-rv">Test only: the app connects and asks the hub what it is. No motor or servo moves yet.</p>'+
      '<div class="hst-row"><span>Address</span><b>F3:7F:0C:70:DB:EF</b></div>'+
      '<div class="hst-row"><span>Bluetooth services</span><b>Aiqi link (6e400001)</b></div>'+
      '<div class="hst-row"><span>Mesh link</span><b>Waiting for the hub\u2026</b></div>'+
      '<div class="hst-row"><span>Version</span><b>Waiting for the hub\u2026</b></div>'+
      '<div class="mi-test"><button type="button" class="btn">Ask version</button><button type="button" class="btn">Ask mesh info</button></div>'+
      '<div class="sk-rx"><span class="o">&gt; sent: version request</span><span>&lt; hub: (its answer shows here)</span></div>';
    bx.appendChild(c)}
  function all(){tilt();find();c1()}
  new MutationObserver(all).observe(document.documentElement,{childList:true,subtree:true});all();
})();

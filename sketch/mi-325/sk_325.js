// Build 325 sketch (Dec 21, Azim: "Tambah C dan D"): Tilt setting on a Mi Builder C1 gets Motor C and Motor D columns.
// Wide screens: one row per tilt with five choices. Narrow screens: under each tilt, A, B and C on one line, D and the
// servo on the next, each with a small label. Hubs 01 and 03 keep Motor A, Motor B and Servo.
(function(){
  var css=document.createElement('style');
  css.textContent='#micTs .mic-grid.sk5{grid-template-columns:auto repeat(5,minmax(0,1fr))}#micTs .sk-cap{display:none}'+
    '#micTs .sk5 .mic-seg button{font-size:12px}'+
    '@media (max-width:560px){#micTs .mic-grid.sk5{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 6px}#micTs .sk5 .mic-hd,#micTs .sk5>span:first-child{display:none}'+
    '#micTs .sk5 .sk-cell{display:flex;flex-direction:column;gap:2px;min-width:0}#micTs .sk-cap{display:block;font-size:11px;color:#8a93a0;font-weight:600;padding-left:4px}}';
  document.head.appendChild(css);
  var MAP={u:[1,-1,0,0,0],d:[-1,1,0,0,0],l:[-1,-1,0,0,0],r:[1,1,0,0,0]};
  var DIR=[['u','Forward',0],['d','Back',180],['l','Left',270],['r','Right',90]];
  var COL=[['Motor A','A'],['Motor B','B'],['Motor C','C'],['Motor D','D'],['Servo','Servo']];
  function build(){var o=document.getElementById('micTs');if(!o||o._sk) return;o._sk=1;
    var g=o.querySelector('.mic-grid');g.className='mic-grid mic-g3 sk5';g.innerHTML='<span></span>'+COL.map(function(c){return '<span class="mic-hd">'+c[0]+'</span>'}).join('');
    DIR.forEach(function(d){var lab=document.createElement('span');lab.className='mic-dir';
      lab.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate('+d[2]+' 10 10)" d="M10 3 17 14H3z"/></svg>';lab.appendChild(document.createTextNode(d[1]));g.appendChild(lab);
      COL.forEach(function(c,i){var cell=document.createElement('div');cell.className='sk-cell';var cap=document.createElement('span');cap.className='sk-cap';cap.textContent=c[1];cell.appendChild(cap);
        var sg=document.createElement('div');sg.className='mic-seg';
        (i<4?[[1,'Fwd'],[-1,'Rev'],[0,'Off']]:[[-1,'Left'],[1,'Right'],[0,'Off']]).forEach(function(v){var b=document.createElement('button');b.type='button';if(!v[0]) b.className='off';
          if(i===4&&v[0]) b.innerHTML='<span class="mic-w">'+v[1]+'</span><span class="mic-a">'+(v[0]<0?'\u25c0':'\u25b6')+'</span>'; else b.textContent=v[1];
          b.setAttribute('aria-pressed',String(MAP[d[0]][i]===v[0]));sg.appendChild(b)});
        cell.appendChild(sg);g.appendChild(cell)})});
    var sm=o.querySelector('.mic-h small');if(sm) sm.textContent=sm.textContent.replace('motor A, motor B and the servo','motors A to D and the servo')}
  new MutationObserver(build).observe(document.documentElement,{childList:true,subtree:true});build();
})();

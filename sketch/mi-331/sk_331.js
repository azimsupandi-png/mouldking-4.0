// Build 331 sketch (Dec 22, Azim "Lakar 331" after the deep dive): the hub's MIDI sounds, which only a short program
// can play (official app: op 0x2B; drums on channel 9 notes 35-81, 9 General MIDI instruments, notes 48-83).
// 1 Drums widget: 47 drum sounds in five tabs (Kit, Toms, Cymbal, Latin, More).
// 2 Music widget: 9 instruments, 21 notes (Low, Mid, High octave x 7 keys).
// window.__skMode: 'tune' (recommended): taps fill a tune strip, Play sends one program; 'now': each tap is sent at once.
// window.__skTab picks the drum tab. The sketch draws over two placeholder widgets (k:'b').
(function(){
  var MODE=window.__skMode||'tune',TAB=window.__skTab||'kit';
  var D={kit:[['Bass drum',35],['Bass drum 2',36],['Side stick',37],['Snare',38],['Hand clap',39],['E-snare',40]],
    toms:[['Floor low',41],['Floor high',43],['Low tom',45],['Low-mid',47],['Hi-mid',48],['High tom',50]],
    cym:[['Hi-hat',42],['Pedal hat',44],['Open hat',46],['Crash',49],['Ride',51],['China',52],['Ride bell',53],['Splash',55],['Crash 2',57],['Ride 2',59]],
    latin:[['Bongo hi',60],['Bongo lo',61],['Conga mute',62],['Conga open',63],['Conga lo',64],['Timbale hi',65],['Timbale lo',66],['Agogo hi',67],['Agogo lo',68]],
    more:[['Tambourine',54],['Cowbell',56],['Vibraslap',58],['Cabasa',69],['Maracas',70],['Whistle',71],['Long whistle',72],['Guiro',73],['Long guiro',74],['Claves',75],['Block hi',76],['Block lo',77],['Cuica mute',78],['Cuica open',79],['Triangle',80],['Triangle open',81]]};
  var TABS=[['kit','Kit'],['toms','Toms'],['cym','Cymbal'],['latin','Latin'],['more','More']];
  var css=document.createElement('style');css.textContent=
    '.sk-w{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:2px 2px 4px;overflow:hidden}'+
    '.sk-tb{display:flex;gap:3px;padding:3px;border-radius:999px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.sk-tb b{flex:1;text-align:center;padding:4px 1px;border-radius:999px;font:700 11px var(--f-body);color:#8a93a0;white-space:nowrap}.sk-tb b.on{background:#ffc400;color:#1a1300}'+
    '.sk-pd{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:5px;align-content:start;overflow:hidden}'+
    '.sk-p{min-height:40px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:10px;background:radial-gradient(circle at 50% 30%,#232a35,#14181f);box-shadow:inset 0 0 0 1px #2f3743;color:#e8e8ea;font:700 10.5px var(--f-body);padding:3px;line-height:1.15}'+
    '.sk-p.hit{background:radial-gradient(circle at 50% 30%,#5a4a12,#2a2208);box-shadow:inset 0 0 0 1.5px #ffc400;color:#ffe27a}'+
    '.sk-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sk-sel{flex:1 1 150px;display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:10px;background:#14181f;box-shadow:inset 0 0 0 1px #2a3039;color:#f0f2f4;font:700 12px var(--f-body)}.sk-sel em{font-style:normal;color:#8a93a0;font-weight:600;margin-right:6px}'+
    '.sk-oc{display:flex;gap:3px;padding:3px;border-radius:999px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}.sk-oc b{padding:4px 8px;border-radius:999px;font:700 11px var(--f-body);color:#8a93a0}.sk-oc b.on{background:#ffc400;color:#1a1300}'+
    '.sk-pk{flex:1;min-height:70px;display:flex;gap:4px}.sk-pk b{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:6px;border-radius:6px 6px 10px 10px;background:linear-gradient(180deg,#f3f4f6,#cfd3d9);color:#2a2f36;font:800 11px var(--f-body);box-shadow:inset 0 -3px 0 rgba(0,0,0,.15)}.sk-pk b.hit{background:linear-gradient(180deg,#ffe27a,#ffc400)}'+
    '.sk-tn{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:5px;border-radius:12px;background:#0e1116;box-shadow:inset 0 0 0 1px #262c35}'+
    '.sk-st{flex:1 1 200px;min-width:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(40px,1fr));gap:3px}.sk-st i{min-width:0;height:26px;border-radius:7px;display:grid;place-items:center;font:700 9.5px var(--f-body);font-style:normal;color:#1a1300;background:#ffc400;white-space:nowrap;overflow:hidden}.sk-st i.e{background:transparent;box-shadow:inset 0 0 0 1px #2f3743;color:#5c6470}'+
    '.sk-ac{flex:none;display:flex;gap:6px;margin-left:auto}.sk-pl{flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:#2fd17a;color:#04170c;font:800 12px var(--f-body);display:flex;align-items:center;gap:5px}.sk-cl{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#1a1f27;color:#c9ced6;font:800 13px var(--f-body);box-shadow:inset 0 0 0 1px #2f3540}'+
    '.sk-ft{margin:0;font:600 10px var(--f-body);color:#8a93a0;text-align:center}';
  document.head.appendChild(css);
  function head(w,t){var h=w.querySelector('.bdw-h span');if(h){[].slice.call(h.childNodes).forEach(function(n){if(n.nodeType===3) n.nodeValue=''});h.insertBefore(document.createTextNode(t),h.firstChild)}
    w.querySelectorAll('.bt-chip,.bdw-h .bdw-chip').forEach(function(x){x.style.display='none'});var q=w.querySelector('.qbtn');if(q) q.remove()}
  function strip(items,cnt){var n=8,h='';for(var k=0;k<n;k++) h+=items[k]?'<i>'+items[k]+'</i>':'<i class="e">'+(k+1)+'</i>';
    return '<div class="sk-tn"><span class="sk-st">'+h+'</span><span class="sk-ac"><span class="sk-cl">\u2715</span><button class="sk-pl" type="button">\u25b6 Play</button></span></div><p class="sk-ft">'+cnt+'</p>'}
  function board(){var ws=[].slice.call(document.querySelectorAll('#boardGrid .bdw[data-k=b]'));if(ws.length<2||ws[0]._sk) return;
    var d=ws[0],m=ws[1];d._sk=m._sk=1;
    head(d,'Drums \u00b7 Hub 1 (Mi)');
    var x=document.createElement('div');x.className='sk-w';
    x.innerHTML='<div class="sk-tb">'+TABS.map(function(t){return '<b class="'+(t[0]===TAB?'on':'')+'">'+t[1]+'</b>'}).join('')+'</div>'+
      '<div class="sk-pd">'+D[TAB].map(function(p,k){return '<span class="sk-p'+(k===3?' hit':'')+'">'+p[0]+'</span>'}).join('')+'</div>'+
      (MODE==='tune'?strip(['Bass','Hat','Snare','Hat','Bass','Bass','Snare','Hat'],'8 hits \u00b7 tap pads to fill the beat, then Play'):'<p class="sk-ft">Tap a pad: the hub plays it about 1 s later</p>');
    d.appendChild(x);
    head(m,'Music \u00b7 Hub 1 (Mi)');
    var y=document.createElement('div');y.className='sk-w';
    y.innerHTML='<div class="sk-row"><span class="sk-sel"><span><em>Instrument</em>Piano</span>\u25be</span><span class="sk-oc"><b>Low</b><b class="on">Mid</b><b>High</b></span></div>'+
      '<div class="sk-pk">'+['Do','Re','Mi','Fa','So','La','Ti'].map(function(n,k){return '<b class="'+(k===4?'hit':'')+'">'+n+'</b>'}).join('')+'</div>'+
      (MODE==='tune'?strip(['Do','Do','So','So','La','La','So'],'7 of 20 notes \u00b7 tap keys to write the tune, then Play'):'<p class="sk-ft">Tap a key: the hub plays it about 1 s later</p>');
    m.appendChild(y)}
  setInterval(board,200);board();
})();

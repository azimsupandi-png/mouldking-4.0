/* Settings menu sketches (after build 292): the Settings page split into sub menus, drawn inside the real app.
   This file is the spec. Rows that already exist are the app's own rows, moved (cloned) as they are; rows marked
   "New" are proposals. Injected by tests/ui/shot_set.py, never shipped in the APK. */
(function(){
var P={
 shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
 pad:'<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/>',
 bt:'<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
 vibe:'<path d="m2 8 2 2-2 2 2 2-2 2"/><path d="m22 8-2 2 2 2-2 2 2 2"/><rect x="8" y="5" width="8" height="14" rx="2"/>',
 db:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
 move:'<path d="M12 2v20"/><path d="m15 19-3 3-3-3"/><path d="m19 9 3 3-3 3"/><path d="M2 12h20"/><path d="m5 9-3 3 3 3"/><path d="m9 5 3-3 3 3"/>',
 act:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
 bell:'<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
 vol:'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
 talk:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/>',
 sig:'<path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 4v16"/>',
 plug:'<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
 swap:'<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
 ruler:'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
 stop:'<path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z"/><path d="M8 12h8"/>',
 circ:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
 play:'<circle cx="12" cy="12" r="10"/><path d="M10 8.5v7l6-3.5z"/>'
};
var CH='<svg class="ic v2ch" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
var CSS='.sk-new{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(29,158,117,.18);border:1px solid #1D9E75;color:#3fe0a6;font:800 10px var(--f-body);letter-spacing:.04em;vertical-align:2px;text-transform:uppercase}'+
 '.v2-li.sk-n{border-color:rgba(29,158,117,.55)!important}'+
 '.sk-seg{display:flex;gap:6px;margin:-2px 0 10px;padding:0 2px}.sk-seg b{flex:1;display:flex;align-items:center;justify-content:center;min-height:36px;border-radius:10px;border:1px solid var(--line);background:var(--panel);font:700 12.5px var(--f-body);color:var(--muted)}'+
 '.sk-seg b.on{background:#ffc400;border-color:#ffc400;color:#1a1204}'+
 '.sk-note{margin:-4px 4px 12px;font-size:12px;color:#8a93a0;line-height:1.35}';
function css(){if(document.getElementById('skSetCss')) return;var s=document.createElement('style');s.id='skSetCss';s.textContent=CSS;document.head.appendChild(s)}
function ic(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+P[k]+'</svg>'}
var K=['#EF9F27','#3b8fe0','#9b6cf0','#3fe0a6','#7c8698','#1D9E75','#E24B4A','#ffc400','#5aa9ff','#c78bff'];
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild}
/* o: {i:icon, t:label, v:value, sub:line under the label, sw:true/false switch, chev:true, nw:true (new), k:colour} */
function row(o,cls){
  var b=el('<button class="v2-li ic-tile'+(o.sw!=null?' v2-sw':'')+(o.nw?' sk-n':'')+(cls?' '+cls:'')+'" type="button"'+(o.sw!=null?' role="switch" aria-checked="'+(!!o.sw)+'"':'')+'>'+ic(o.i)+
    '<span>'+o.t+(o.nw?'<em class="sk-new">New</em>':'')+(o.sub?'<small class="li-sub">'+o.sub+'</small>':'')+'</span>'+
    (o.v?'<small>'+o.v+'</small>':'')+(o.sw!=null?'<i class="tg" aria-hidden="true"></i>':'')+(o.chev?CH:'')+'</button>');
  b.style.setProperty('--k',o.k||K[(row.n=(row.n||0)+1)%K.length]);return b}
function grp(t,cls){return el('<div class="v2-grp'+(cls?' '+cls:'')+'">'+t+'</div>')}
function seg(list,on,cls){return el('<div class="sk-seg'+(cls?' '+cls:'')+'">'+list.map(function(t,i){return '<b'+(i===on?' class="on"':'')+'>'+t+'</b>'}).join('')+'</div>')}
function note(t,cls){return el('<p class="sk-note'+(cls?' '+cls:'')+'">'+t+'</p>')}
function real(id,cls){var o=/^[#\[.]/.test(id)?document.querySelector('#scrSet '+id):document.getElementById(id);if(!o) return el('<div></div>');var c=o.cloneNode(true);c.removeAttribute('id');c.classList.remove('sg-c','sg-d','sg-m','sel-hid');if(cls) c.classList.add(cls);c.hidden=false;c.style.display='';return c}
function val(id){var e=document.getElementById(id);return e?e.textContent.trim():''}
var S={css:css};

/* The proposed Settings page: 7 rows in two groups; search and quick searches stay on top */
S.main=function(){css();var sc=document.getElementById('scrSet'),keep=['setSearch','setQuick','setRes'];
  [].slice.call(sc.children).forEach(function(c){if(c.classList.contains('v2-big')||keep.some(function(k){return c.id===k||c.querySelector('#'+k)})) return;c.remove()});
  var disp=val('sDispV')||'Dark theme · Normal',bk=val('sBkV')||'No backup yet';
  [grp('Driving'),
   row({i:'shield',t:'Safety',sub:'Limits, play time, kids mode, app lock',v:'Lock off',chev:true,k:'#E24B4A'}),
   row({i:'pad',t:'Controls',sub:'Voice, sticks, E-Stop, units',v:'Right hand',chev:true,k:'#ffc400'}),
   row({i:'bt',t:'Hubs & connection',sub:'Reconnect, battery saver, lost hub',v:'Auto',chev:true,k:'#3b8fe0'}),
   grp('App'),
   row({i:'vibe',t:'Vibration & sound',sub:'Strength, what vibrates, sounds',v:'Normal',chev:true,k:'#9b6cf0'}),
   real('sDisp'),
   row({i:'db',t:'Backup & data',sub:'Backup, export, reset',v:bk,chev:true,k:'#3fe0a6'}),
   row({i:'info',t:'Help & about',sub:'Help, tour, what\u2019s new, updates',v:'Build 292',chev:true,k:'#7c8698'})
  ].forEach(function(n){sc.appendChild(n)});
  var d=sc.querySelector('.v2-li:not(.ic-tile)');if(d){d.classList.add('ic-tile');d.style.setProperty('--k','#5aa9ff')}
  [].forEach.call(sc.querySelectorAll('.v2-li'),function(b){var s=b.querySelector(':scope > span');if(s&&b.textContent.indexOf('Display')>=0&&!s.querySelector('.li-sub')) s.insertAdjacentHTML('beforeend','<small class="li-sub">Theme, text size, animations</small>')});
};
/* A sub page: shown on the s-ctl view (which shows only .sg-c rows), with its own title */
function sub(title,nodes){css();var sc=document.getElementById('scrSet');
  [].forEach.call(sc.querySelectorAll(':scope > .sg-c'),function(c){c.classList.remove('sg-c');c.classList.add('sk-old')});
  nodes.forEach(function(n){n.classList.add('sg-c');sc.appendChild(n)});
  var t=document.getElementById('subTitle');if(t) t.textContent=title}
S.vibe=function(){sub('Vibration & sound',[
  grp('Vibration'),
  real('sFb'),
  real('sFbS'),
  row({i:'bell',t:'Vibrate for',sub:'Warnings only keeps E-Stop, lost hub and low battery',nw:true}),
  seg(['All touches','Warnings only'],0),
  row({i:'move',t:'Stick end click',sub:'A tick when a stick reaches full or comes back to the middle',sw:true,nw:true}),
  row({i:'act',t:'Feel the motor',sub:'Buzzes when a LEGO motor stalls or works hard',sw:false,nw:true}),
  row({i:'play',t:'Try the warning buzzes',sub:'E-Stop, lost hub, low battery, tip-over',chev:true,nw:true}),
  grp('Sound'),
  real('sSnd'),
  row({i:'vol',t:'Click volume',v:'Medium',nw:true}),
  row({i:'talk',t:'Spoken warnings',sub:'Says \u201cHub 2 lost\u201d or \u201cBattery low\u201d out loud',sw:false,nw:true})
])};
S.conn=function(){sub('Hubs & connection',[
  grp('Connection'),
  real('sRelink'),
  row({i:'plug',t:'Connect when the app opens',sub:'Connects to the hubs of the last model',sw:false,nw:true}),
  row({i:'stop',t:'When a hub is lost',sub:'What the other hubs do',nw:true}),
  seg(['Stop all','Keep going','Stop that hub'],0),
  row({i:'sig',t:'Weak signal warning',sub:'LEGO hubs report their signal',v:'Off',nw:true}),
  grp('Battery'),
  real('sSaver'),
  row({i:'bell',t:'Low hub battery warning',v:'20%',nw:true}),
  grp('Hubs'),
  row({i:'circ',t:'Hubs & names',sub:'Also on Home \u203a Hubs',chev:true,k:'#3b8fe0'})
])};
S.ctl=function(){sub('Controls',[
  grp('Voice'),
  real('sVoice'),
  grp('Sticks'),
  row({i:'swap',t:'Left-handed',sub:'Swaps the stick sides on Drive',sw:false,nw:true}),
  row({i:'move',t:'Stick dead zone for new sticks',v:'5%',nw:true}),
  grp('E-Stop'),
  row({i:'stop',t:'Volume buttons',sub:'Either volume button stops everything',sw:false,nw:true}),
  row({i:'act',t:'Shake to stop',sw:false,nw:true}),
  grp('Units'),
  row({i:'ruler',t:'Speed',nw:true}),
  seg(['km/h','mph'],0)
])};
S.safety=function(){sub('Safety',[
  real('[data-go="safety"]'),
  real('sPlay'),
  real('sKid'),
  real('sAlk'),
  note('The same rows as today, moved here from the Settings page.')
])};
S.about=function(){sub('Help & about',[
  real('sHelp'),real('sTour'),real('sNew'),real('sLic'),real('sUpd'),
  row({i:'act',t:'Send the error log',sub:'Shares the log as a file to WhatsApp or mail',chev:true,nw:true}),
  real('sVer')
])};
S.data=function(){sub('Backup & data',[
  row({i:'db',t:'Backup & restore',sub:'Back up now, automatic backup, export, import',v:val('sBkV')||'No backup yet',chev:true,k:'#3fe0a6'}),
  row({i:'stop',t:'Reset app settings',sub:'Settings go back to new; models stay',chev:true,nw:true,k:'#E24B4A'})
])};
/* Display stays the same page; one new row: Keep screen on (today it is always on) */
S.disp=function(){css();var sc=document.getElementById('scrSet'),r=row({i:'sun',t:'Keep screen on',sub:'Today it is always on',v:'While driving',nw:true});r.classList.add('sg-d');sc.appendChild(r)};
window.mk6SkSet=S;
})();

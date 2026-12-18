/* Hub page sketches (after build 295): Azim, Dec 18: "Window bertindih. Cari jalan mcm mana nak optimize page hub yg panjang ni."
   Drawn inside the real app: rows and cards that already exist are the app's own, moved as they are; summary rows are proposals.
   Injected by tests/ui/shot_hub.py, never shipped in the APK. Each mk6SkHub[name]() changes the Hubs & names page in place. */
(function(){
var P={
 bt:'<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
 act:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
 gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
 pencil:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
 circ:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/>',
 stop:'<path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z"/><path d="M8 12h8"/>',
 tri:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
 tilt:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
 nav:'<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
 ruler:'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
 zap:'<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
 cpu:'<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
 hash:'<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
 hand:'<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
 shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
 car:'<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'
};
var CH='<svg class="ic v2ch" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
var CHD='<svg class="ic sk-chd" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
var CHU='<svg class="ic sk-chd" viewBox="0 0 24 24" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
/* fix (proposal 1, also used by 2 to 5): the note's (i)/x sits next to its own text and never reaches the row above; a long label
   goes above a full-width list; the + and its hint stay on Home only; room under the last row for the tab bar */
var FIX='#scrHome .nf-row{align-items:flex-start;margin-top:4px}#scrHome .nf-i{width:28px!important;height:28px!important;margin:-4px -4px 0 0!important;padding:0!important}'+
 '#scrHome .hst-row{flex-direction:column;align-items:stretch!important;gap:6px!important;margin:12px 0 6px!important}#scrHome .hst-row>span{font-weight:700}#scrHome .hst-row select{max-width:none!important;width:100%}'+
 'html.sk-fix #tabPlus,html.sk-fix .hint1{display:none!important}html.sk-fix #scrHome{padding-bottom:84px!important}';
var CSS='.sk-new{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(29,158,117,.18);border:1px solid #1D9E75;color:#3fe0a6;font:800 10px var(--f-body);letter-spacing:.04em;vertical-align:2px;text-transform:uppercase}'+
 '#scrHome .v2-li .li-sub{display:block;max-width:none;font-weight:500;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3}'+
 '#scrHome .v2-li.ic-tile > svg.ic:first-child{width:19px;height:19px;padding:7px;margin-left:-4px;border-radius:11px;box-sizing:content-box;flex:none;color:var(--k)!important;background:color-mix(in srgb,var(--k) 15%,transparent);border:1px solid color-mix(in srgb,var(--k) 35%,transparent)}'+
 '#scrHome .v2-li small.sk-val{color:#ffd84a;flex:none!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important;text-align:right}'+
 '.sk-wrap{margin:0 0 12px}.sk-wrap .v2-grp:first-child{margin-top:4px}'+
 '.p2.sk-f .pxc{margin-bottom:10px}.p2.sk-f .pxi{padding:12px 12px 12px 14px}.p2.sk-f .pxt{margin:0}'+
 '.sk-ib{width:34px;height:34px;border-radius:11px;flex:none;display:grid;place-items:center;color:var(--k);background:color-mix(in srgb,var(--k) 15%,transparent);border:1px solid color-mix(in srgb,var(--k) 35%,transparent)}.sk-ib .ic{width:18px;height:18px}'+
 '.sk-v{margin-left:auto;padding-left:8px;font:700 13px var(--f-body);color:#ffd84a;text-align:right;white-space:nowrap}.sk-v.g{color:#3fe0a6}'+
 '.sk-chd{width:18px;height:18px;flex:none;color:#8a93a0;margin-left:6px}'+
 '.sk-tabs{position:sticky;top:64px;z-index:6;display:flex;gap:6px;margin:0 -2px 12px;padding:8px 2px;background:var(--bg,#0d1014)}'+
 '.sk-tabs b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;border-radius:14px;border:1px solid var(--line);background:var(--panel);font:700 11.5px var(--f-body);color:var(--muted)}'+
 '.sk-tabs b .ic{width:18px;height:18px}.sk-tabs b.on{background:#ffc400;border-color:#ffc400;color:#1a1204}'+
 '.sk-box{border:1px solid var(--line);border-radius:22px;padding:14px;background:var(--panel);margin-bottom:12px}'+
 '.sk-cap{margin:0 4px 10px;font:500 12px var(--f-body);color:#8a93a0}'+
 '.sk-pick{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--well);font:700 14px var(--f-body);color:var(--fg)}.sk-pick span{font:700 10.5px var(--f-body);letter-spacing:.06em;text-transform:uppercase;color:#8a93a0}.sk-pick b{margin-left:auto;color:#ffd84a}'+
 '.hubc .sk-pick{grid-column:1/-1}'+
 '.sk-more{display:flex;align-items:center;gap:10px;margin-top:10px;padding:12px 12px 12px 14px;border:1px dashed var(--line);border-radius:16px;font:600 14px var(--f-body);color:var(--muted)}.sk-more b{color:var(--fg)}.sk-more .btn{margin-left:auto;min-height:40px;padding:0 14px}'+
 '.sk-edit{margin-left:8px;min-height:36px;padding:0 14px;border-radius:12px;border:1px solid #6b7280;background:transparent;color:#f0f2f4;font:700 13px var(--f-body)}'+
 '.sk-c .p2job .hb{display:none!important}'+
 '.sk-c .p2job .jl{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}'+
 '.sk-c .p2job .jr{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:6px!important;margin:0!important;padding:10px 4px!important;min-height:80px;text-align:center}'+
 '.sk-c .p2job .jr small,.sk-c .p2job .jr .rd{display:none!important}.sk-c .p2job .jr b{font-size:12px!important;line-height:1.15}.sk-c .p2job .jr>div{min-width:0}'+
 '.sk-cspow .well,.sk-cspow .kvr{display:none!important}.sk-cspow .p2pts:before{content:"The speed graph shows when you choose Constant speed.";display:block;grid-column:1/-1;flex-basis:100%;margin:0 2px 4px;font:500 12px/1.4 var(--f-body);color:#8a93a0}'+
 '.sk-cspow .p2pts{flex-wrap:wrap!important}.sk-cspow .p2pts:before{flex:0 0 100%!important;width:100%}'+
 '.sk-c .p2rn .pxt>div:nth-child(2){flex:1;min-width:0}.sk-c .p2rn .pxt .sb{color:#ffd84a;font-weight:700;font-size:13px}.sk-more .btn{white-space:nowrap}'+
 '#hubAdv.sk-bare{background:none!important;border:0!important;padding:0!important;box-shadow:none!important;margin:0!important;border-radius:0!important}#hubAdv.sk-bare:before,#hubAdv.sk-bare:after{display:none!important}'+
 '.sk-hide{display:none!important}';
function css(fix){var s=document.getElementById('skHubCss');if(!s){s=document.createElement('style');s.id='skHubCss';s.textContent=CSS+FIX;document.head.appendChild(s)}
  document.documentElement.classList.add('sk-fix')}
function ic(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+P[k]+'</svg>'}
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild}
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
var LOG=window.__skLog=window.__skLog||[];function log(m){LOG.push(m)}
function tx(e){return e?e.textContent.trim().replace(/\s+/g,' '):''}
/* stop the LEGO box from painting itself again, so the moved pieces stay where the sketch puts them */
function box(){var b=document.getElementById('lgBox');if(b){b.id='lgBoxSk'}b=b||document.getElementById('lgBoxSk');if(!b) log('no lgBox');return b}
function quiet(){var t=document.getElementById('toast');if(t) t.hidden=true;$$('.hint1').forEach(function(h){h.remove()})}
function row(lbl){var r=$$('#lgBoxSk label.hst-row').filter(function(x){return tx(x.querySelector('span')).indexOf(lbl)===0})[0];if(!r) log('no row '+lbl);return r}
function selTx(r){var s=r&&r.querySelector('select');return s&&s.selectedIndex>=0?s.options[s.selectedIndex].textContent:''}
function noteAfter(r){var n=r&&r.nextElementSibling;return n&&(n.classList.contains('nf-row')||n.classList.contains('note'))?n:null}
function card(cls){var c=$('#lgBoxSk .'+cls);return c?c.closest('.p2'):null}
function first(e){if(!e) return '';var n=e.childNodes[0];return n?n.textContent.trim():tx(e)}
function V(){var hub=$('#lgBoxSk .lg-hub'),vb=hub?$$('.lg-vi b',hub).map(tx):[],cs=card('p2cs'),gd=$('#p2Guard .seg2 .on'),job=$('.p2job .jr.on b');
  var chips=$$('#hubC0 .hchg [aria-checked="true"]').map(tx);
  return {st:hub?tx(hub.querySelector('.lg-st')):'',v:vb[0]||'',a:vb[1]||'',t:vb[2]||'',hubT:chips[1]||'LEGO Control+',mod:chips[0]||'M1',
    cs:cs?first(cs.querySelector('.seg2 .on')):'Power',port:cs?tx(cs.querySelector('.pxt .ti')):'',name:tx($('.p2rn .p2rnow')),
    guard:gd?first(gd)+' '+tx(gd.querySelector('small')):'',job:tx(job)||'E-Stop',warn:selTx(row('When a hub warns')),tip:selTx(row('Tip-over')),
    ds:selTx(row('Drive straight')),wheel:selTx(row('Wheel size')),drv:selTx(row('Drive motor'))}}
/* a folded card: only its head shows */
function fcard(i,k,t,sub,v,g){return el('<div class="p2 sk-f"><div class="pxc"><div class="pxi"><div class="pxt"><div class="sk-ib" style="--k:'+k+'">'+ic(i)+'</div><div style="min-width:0"><div class="ti">'+t+'</div><div class="sb">'+sub+'</div></div><div class="sk-v'+(g?' g':'')+'">'+v+'</div>'+CHD+'</div></div></div></div>')}
/* a Settings-style row that opens its own page */
function li(o){var b=el('<button class="v2-li ic-tile" type="button">'+ic(o.i)+'<span>'+o.t+(o.sub?'<small class="li-sub">'+o.sub+'</small>':'')+'</span>'+(o.v?'<small class="sk-val">'+o.v+'</small>':'')+CH+'</button>');b.style.setProperty('--k',o.k);return b}
function grp(t){return el('<div class="v2-grp">'+t+'</div>')}
function host(){var a=$('#hubAdv');a.classList.add('sk-bare');var r=$('#hubRows');if(r) r.classList.add('sk-hide');return a}
function hideHubPage(){['hubSlots'].forEach(function(id){var e=document.getElementById(id);if(e) e.classList.add('sk-hide')})}
function after(ref,n){ref.parentNode.insertBefore(n,ref.nextSibling);return n}
function top(){window.scrollTo(0,0)}

var S={};
/* where Azim's picture was: "When a hub warns" with its note open, the Tip-over row just above the tab bar */
function atWarn(){var r=row('When a hub warns'),t=row('Tip-over')||r;if(!r) return;var n=noteAfter(r),b=n&&n.querySelector('.nf-i');if(b&&!n.classList.contains('open')) b.click();
  var y=t.getBoundingClientRect().top+scrollY-(innerHeight-150);window.scrollTo(0,Math.max(0,y))}
var PREP={fix:function(){box();atWarn();return 'view'}};

/* 1 · fix only: same page, nothing covers anything */
S.fix=function(){box();css();quiet();atWarn();return 'view'};

/* 2 · folded cards: every section shows one line with its value; tap opens it (the green button card is open here) */
S.fold=function(){css();quiet();var b=box(),v=V(),adv=$('#hubAdv');if(!b||!adv) return '';
  var w=el('<div class="sk-wrap" id="skFold"></div>');
  w.appendChild(fcard('bt','#3b8fe0','Hubs on this model','Hub 1 \u00b7 '+v.hubT+' \u00b7 '+v.mod+' \u00b7 address, Hub ID','1 of 3'));
  w.appendChild(fcard('act','#1D9E75','Hub 1 health',v.v+' \u00b7 '+v.a+' \u00b7 '+v.t+' \u00b7 no warnings',(v.st.match(/\d+%/)||['78%'])[0],true));
  w.appendChild(fcard('gauge','#EF9F27','Constant speed',v.port||'Port A','Power'));
  w.appendChild(fcard('pencil','#9b6cf0','Name inside the hub','Other phones and LEGO apps show it',v.name||'Technic Hub'));
  var j=card('p2job');if(j){w.appendChild(j);var h=j.querySelector('.pxt');if(h) h.insertAdjacentHTML('beforeend',CHU)}
  w.appendChild(fcard('stop','#E24B4A','Stuck motor guard','Stops a motor that stalls',v.guard||'Quick 0.6 s'));
  w.appendChild(fcard('tri','#EF9F27','When a hub warns','Low voltage, high current, weak signal',v.warn||'Show a message'));
  w.appendChild(fcard('tilt','#E24B4A','Tip-over stop','Technic hub tilt sensor',v.tip||'35\u00b0'));
  w.appendChild(fcard('nav','#5aa9ff','Drive straight','Technic hub gyro',v.ds||'Off'));
  w.appendChild(fcard('ruler','#7c8698','Wheel size & distance',v.drv||'First LEGO motor',v.wheel||'56 mm'));
  host().appendChild(w);top();return ''};

/* 3 · tabs at the top of the page; Safety open */
S.tabs=function(){css();quiet();var b=box(),adv=$('#hubAdv');if(!b||!adv) return '';
  var t=el('<div class="sk-tabs">'+[['bt','Hubs'],['zap','Motors'],['hand','Button'],['shield','Safety',1],['car','Drive']].map(function(x){return '<b'+(x[2]?' class="on"':'')+'>'+ic(x[0])+x[1]+'</b>'}).join('')+'</div>');
  host().appendChild(t);var sl=$('#hubSlots');if(sl) sl.classList.add('sk-hide');
  var w=el('<div class="hstall lgbox sk-box" id="skTab"><p class="hst-h">Hub warnings</p></div>');
  var al=$('#lgBoxSk .lg-al');if(al) w.appendChild(al.cloneNode(true));
  var r=row('When a hub warns'),n=noteAfter(r);if(r) w.appendChild(r);if(n) w.appendChild(n);
  var tp=row('Tip-over');if(tp) w.appendChild(tp);
  host().appendChild(w);var g=$('#p2Guard');if(g) after(w,g);
  top();return ''};

/* 4 · rows that open their own pages, like Settings */
S.list=function(){css();quiet();var b=box(),v=V(),adv=$('#hubAdv');if(!b||!adv) return '';hideHubPage();
  var w=el('<div class="sk-wrap" id="skList"></div>');host().appendChild(w);
  [grp('Hub'),
   li({i:'bt',t:'Hubs on this model',sub:'Hub 1 \u00b7 '+v.hubT+' \u00b7 '+v.mod,v:'1 of 3',k:'#3b8fe0'}),
   li({i:'act',t:'Hub health',sub:'Battery, signal, volts, temperature',v:(v.st.match(/\d+%/)||['78%'])[0],k:'#1D9E75'}),
   li({i:'pencil',t:'Name inside the hub',sub:'Other phones and LEGO apps show it',v:v.name||'Technic Hub',k:'#9b6cf0'}),
   li({i:'hash',t:'Address & Hub ID',sub:'Find hub, which hub is which',k:'#7c8698'}),
   grp('Motors'),
   li({i:'gauge',t:'Constant speed',sub:(v.port||'Port A'),v:v.cs||'Power',k:'#EF9F27'}),
   li({i:'stop',t:'Stuck motor guard',sub:'Stops a motor that stalls',v:v.guard||'Quick 0.6 s',k:'#E24B4A'}),
   li({i:'ruler',t:'Wheel size & distance',sub:v.drv||'First LEGO motor',v:v.wheel||'56 mm',k:'#7c8698'}),
   grp('Button & safety'),
   li({i:'hand',t:'Green hub button',sub:'What one press does',v:v.job||'E-Stop',k:'#3fe0a6'}),
   li({i:'tri',t:'When a hub warns',sub:'Low voltage, high current, weak signal',v:v.warn||'Show a message',k:'#EF9F27'}),
   li({i:'tilt',t:'Tip-over stop',sub:'Technic hub tilt sensor',v:v.tip||'35\u00b0',k:'#E24B4A'}),
   li({i:'nav',t:'Drive straight',sub:'Technic hub gyro keeps the line',v:v.ds||'Off',k:'#5aa9ff'})
  ].forEach(function(x){w.appendChild(x)});
  top();return ''};
/* 4b · one of those pages: Green hub button */
S.listsub=function(){css();quiet();var b=box(),adv=$('#hubAdv');if(!b||!adv) return '';hideHubPage();var hc=$('#hubCard');if(hc) hc.classList.add('sk-hide');
  var t=$('#subTitle');if(t) t.textContent='Green hub button';var w=el('<div class="sk-wrap" id="skSub"></div>');host().appendChild(w);
  var j=card('p2job');if(j) w.appendChild(j);
  top();return ''};

/* 5 · same order, smaller pieces */
S.compact=function(){css();quiet();var b=box(),adv=$('#hubAdv'),v=V();if(!b||!adv) return '';document.getElementById('scrHome').classList.add('sk-c');
  var sl=$('#hubSlots');if(sl) sl.classList.add('sk-hide');
  var h0=$('#hubC0');if(h0){var ts=$$('.hubc-s',h0).filter(function(x){return /type/i.test(tx(x.querySelector('span')))})[0];
    if(ts){ts.classList.add('sk-hide');ts.parentNode.insertBefore(el('<div class="sk-pick"><span>Type</span><b>'+v.hubT+'</b>'+CH+'</div>'),ts)} else log('no type chips')
    var more=el('<div class="sk-more"><div><b>Hub 2 and Hub 3</b><br>Off</div><button class="btn" type="button">Add hub</button></div>');
    ['hubC1','hubC2'].forEach(function(id){var e=document.getElementById(id);if(e) e.classList.add('sk-hide')});after(h0,more)}
  var cs=card('p2cs');if(cs&&/power/i.test(v.cs)) cs.classList.add('sk-cspow'); else log('cs not power '+v.cs);
  var rn=card('p2rn');if(rn){var pi=rn.querySelector('.pxi'),hd=rn.querySelector('.pxt');[].slice.call(pi.children).forEach(function(c){if(c!==hd) c.classList.add('sk-hide')});
    hd.style.margin='0';var sb=hd.querySelector('.sb');if(sb) sb.textContent=v.name||'Technic Hub';hd.insertAdjacentHTML('beforeend','<button class="sk-edit" type="button">Edit</button>')}
  var ds=row('Drive straight');if(ds&&/off/i.test(v.ds)){var n=ds.nextElementSibling;while(n&&!(n.tagName==='LABEL'&&/Wheel/.test(tx(n.querySelector('span'))))&&!(n.classList&&n.classList.contains('hst-h'))){var x=n.nextElementSibling;n.classList.add('sk-hide');n=x}}
  top();return ''};

window.mk6SkHub=S;window.mk6SkHubPrep=PREP;
})();

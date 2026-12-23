  /* ---------- Layout shell ("Lakaran UI v2"): Home cockpit, focused Drive, model gallery, icon settings, hub test; minimalist icons ---------- */
  var V2={v:'home'}, R2=document.documentElement;
  var V2IC={"home": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />", "drive": "<path d=\"M10.07 11.483 2.341 9.412\" /><path d=\"M12 22v-8\" /><path d=\"m13.933 11.483 7.728-2.071\" /><circle cx=\"12\" cy=\"12\" r=\"10\" /><circle cx=\"12\" cy=\"12\" r=\"2\" />", "models": "<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\" /><path d=\"m3.3 7 8.7 5 8.7-5\" /><path d=\"M12 22V12\" />", "settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /><circle cx=\"12\" cy=\"12\" r=\"3\" />", "bt": "<path d=\"m7 7 10 10-5 5V2l5 5L7 17\" />", "hub": "<path d=\"M12 20v2\" /><path d=\"M12 2v2\" /><path d=\"M17 20v2\" /><path d=\"M17 2v2\" /><path d=\"M2 12h2\" /><path d=\"M2 17h2\" /><path d=\"M2 7h2\" /><path d=\"M20 12h2\" /><path d=\"M20 17h2\" /><path d=\"M20 7h2\" /><path d=\"M7 20v2\" /><path d=\"M7 2v2\" /><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\" /><rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" rx=\"1\" />", "shield": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /><path d=\"M12 8v4\" /><path d=\"M12 16h.01\" />", "sync": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /><path d=\"M21 3v5h-5\" /><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /><path d=\"M8 16H3v5\" />", "vibe": "<path d=\"m2 8 2 2-2 2 2 2-2 2\" /><path d=\"m22 8-2 2 2 2-2 2 2 2\" /><rect x=\"8\" y=\"5\" width=\"8\" height=\"14\" rx=\"2\" />", "cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /><path d=\"M22 10v6\" /><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />", "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /><path d=\"M2 12h20\" />", "rec": "<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"12\" cy=\"12\" r=\"10\" />", "seq": "<path d=\"M21 5H3\" /><path d=\"M10 12H3\" /><path d=\"M10 19H3\" /><path d=\"M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z\" />", "pen": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /><path d=\"m15 5 4 4\" />", "unlink": "<path d=\"m11 6 1.5-1.5a5 5 0 018.415 3.51A5 5 0 0119.5 11.5L18 13\" /><path d=\"m13 18-1.5 1.5a5 5 0 01-8.415-3.51A5 5 0 014.5 12.5L6 11\" /><path d=\"M17 20v2\" /><path d=\"M2 7h2\" /><path d=\"M20 17h2\" /><path d=\"M7 2v2\" />", "plus": "<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />", "minus": "<path d=\"M5 12h14\" />", "search": "<path d=\"m21 21-4.34-4.34\" /><circle cx=\"11\" cy=\"11\" r=\"8\" />", "more": "<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"19\" cy=\"12\" r=\"1\" /><circle cx=\"5\" cy=\"12\" r=\"1\" />", "chev": "<path d=\"m9 18 6-6-6-6\" />", "down": "<path d=\"m6 9 6 6 6-6\" />", "save": "<path d=\"M12 15V3\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /><path d=\"m7 10 5 5 5-5\" />", "load": "<path d=\"M12 3v12\" /><path d=\"m17 8-5-5-5 5\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />", "grid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" /><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" />", "tilt": "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /><path d=\"M12 18h.01\" />", "pad": "<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\" /><line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\" /><line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\" /><line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\" /><path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\" />", "list": "<path d=\"M3 5h.01\" /><path d=\"M3 12h.01\" /><path d=\"M3 19h.01\" /><path d=\"M8 5h13\" /><path d=\"M8 12h13\" /><path d=\"M8 19h13\" />", "q": "<circle cx=\"12\" cy=\"12\" r=\"8.6\" stroke-dasharray=\"2.4 2.4\"/><path d=\"M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.6M12 16.8v.1\"/>"};
  V2IC.phone="<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /> <path d=\"M12 18h.01\" />";V2IC.pad="<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\" /> <line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\" /> <line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\" /> <line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\" /> <path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\" />";
  function v2Ic(k,cls){return '<svg class="'+(cls||'ic')+'" viewBox="0 0 24 24" aria-hidden="true">'+(V2IC[k]||'')+'</svg>'}
  var V2PARENT={'h-prob':'home','h-help':'home','h-wire':'home','h-bud':'home','h-cal':'home','h-wck':'home','h-diag':'home','h-hubs':'home','d-rec':'drive','d-seq':'drive','d-qa':'drive','s-disp':'settings','s-saf':'settings','s-snd':'settings','s-hub':'settings','s-vib':'settings','s-bat':'settings','s-abt':'settings',medit:'models','m-ch':'medit',tpl:'models',safety:'s-saf',backup:'settings','m-tilt':'drive','m-pad':'drive','m-app':'settings','m-log':'drive'};
  var V2TITLE={'h-prob':'Tests','h-help':'Something wrong?','h-wire':'Hub wiring','h-bud':'Tests','h-cal':'Tests','h-wck':'Tests','h-diag':'Link diagnostics','h-hubs':'Hubs & names','d-rec':'Record & replay','d-seq':'Sequences','d-qa':'Quick actions','s-disp':'Display','s-saf':'Safety','s-snd':'Sound','s-hub':'Connection','s-vib':'Vibration','s-bat':'Battery','s-abt':'Help & about',medit:'Model settings','m-ch':'Channels & motors',tpl:'Templates',safety:'Limits & auto-stop',backup:'Backup & restore','m-tilt':'Tilt steering','m-pad':'Gamepad','m-app':'App','m-log':'Frames sent'};
  var V2UI={};try{V2UI=JSON.parse(localStorage.getItem('mk6ui')||'{}')||{}}catch(_){V2UI={}}
  function v2UiSave(){try{localStorage.setItem('mk6ui',JSON.stringify(V2UI))}catch(_){}}
  function v2Tab(v){if(/^h-/.test(v)) return 'home';if(/^d-/.test(v)||v==='m-tilt'||v==='m-pad'||v==='m-log') return 'drive';return (v==='home'||v==='drive')?v:(v==='models'||v==='medit'||v==='tpl'||v==='m-ch')?'models':'settings'}
  // build 279: a page opened from elsewhere (Hub wiring › Channel settings) goes Back to where it was opened, not to its usual parent
  var V2BACK=null;
  function v2Up(){var b=V2BACK;V2BACK=null;return (b&&b.v===V2.v&&b.to)?b.to:V2PARENT[V2.v]}
  function v2Go(v){
    if(V2BACK&&V2BACK.v!==v) V2BACK=null;
    if(typeof mmClose==='function') mmClose(); // the model card menu belongs to My models only
    if(v.indexOf('/')>0) v=v.split('/')[0];
    if(v==='m-log'){v='h-diag';setTimeout(function(){var d=document.getElementById('dtLog');if(d){d.open=true;d.scrollIntoView({block:'start'})}},60)} // build 218: Frames sent is a window in Link diagnostics
    if(v==='hub') v='home'; // the hub cards now live on Home
    if(v==='m-app') v='settings'; // the App options now live under Settings › Experience
    if(v==='s-ctl') v='s-vib'; // build 293: Sound & connection became Vibration & sound and Hubs & connection
    if(v==='s-in') v='settings'; // build 294: the Controls page is gone (voice commands are on Drive, the volume keys are always E-Stop)
    if(v==='tpl'){var tc=document.getElementById('tpCopy');if(tc) tc.hidden=!(C.board&&C.board.length)}
    if(store.prefs.kid&&store.prefs.kid.on&&(v2Tab(v)==='models'||v2Tab(v)==='settings'||/^[hdm]-/.test(v))){if(window.mk6Kid) window.mk6Kid.exit();return} // kids mode: no settings or model editing without the PIN
    // build 260: leaving the Gamepad page goes back to pad 1's settings
    if(v!=='m-pad'&&window.mk6PadEditSlot&&window.mk6PadEditSlot()) window.mk6PadEdit(0);
    V2.v=v;R2.setAttribute('data-v',v);
    var t=v2Tab(v);
    if(v!=='drive'&&bdEditing){var be=$('#bdEdit');if(be) be.click()}
    if(v!=='drive') CAM.tapOn=false;
    if(v!=='drive'&&CAM.st&&!CAM.rec) camStop(); // the phone's camera is never left on behind another page
    if(t!==v2LastTab) v2Motion(t);
    Array.prototype.forEach.call(document.querySelectorAll('#tabbar [data-tab]'),function(b){b.setAttribute('aria-pressed',String(b.dataset.tab===t&&v!=='tpl'))});var tpP=$('#tabPlus');if(tpP) tpP.setAttribute('aria-pressed',String(v==='tpl'));
    var sub=!!V2PARENT[v];$('#subHead').hidden=!sub;if(sub) $('#subTitle').textContent=V2TITLE[v];
    $('#subDone').hidden=v!=='medit';
    try{window.scrollTo(0,0)}catch(_){}
    if(v==='models') v2Models();
    if(v==='safety') sfPaint(true);
    if(v==='home'||v==='h-hubs') v2Slots();
    if(v==='h-diag'){var dg=$('#hubDiag');if(dg&&!dg.open) dg.open=true}
    if(v==='h-hubs'){var ha=$('#hubAdv');if(ha&&!ha.open) ha.open=true}
    if(v==='d-qa'&&window.mk6QaPaint) window.mk6QaPaint();
    if(window.mk6TsShow) window.mk6TsShow(v);
    if(v==='settings'&&window.mk6SetSum) window.mk6SetSum();
    if(v==='d-rec'||v==='d-seq'){var fc=$(v==='d-rec'?'#recCard':'#seqCard');if(fc) fc.classList.add('open')}
    if(v==='d-seq'&&!C.seq.length){var sn=$('#seqNew');if(sn&&!sn.disabled) sn.click()}
    if(v==='home'&&window.mk6Nh) window.mk6Nh.paint();
    if(v==='drive') v2Pick();
    if(v==='m-pad') v2GpDraw();
    if(v==='m-tilt'){TLX.k='';TLX.ck='';syncTiltUi()}
    if(v==='backup') bkPaint();
    setTimeout(function(){if(window.mk6NoteFold) window.mk6NoteFold()},60);
    v2Paint();
    v2First();
    try{window.dispatchEvent(new Event('resize'))}catch(_){}
  }
  window.mk6Go=v2Go;
  /* build 258: every page starts close under the top bar (Azim: "do the same to all pages and windows").
     Hidden or empty blocks ahead of the first thing on screen still gave it the page gap (14 px) on top of the page's own
     16 px top: mark the first shown block at each level (main, then plain wrappers inside it) so it takes no top margin. */
  var V2F=[];
  function v2Shown(e){return e.nodeType===1&&!e.hidden&&e.offsetHeight>0&&e.getClientRects().length>0}
  function v2First(){
    var m=document.querySelector('main');if(!m) return;
    var now=[],box=m;
    for(var lv=0;lv<4&&box;lv++){
      var f=null;for(var i=0;i<box.children.length;i++){if(v2Shown(box.children[i])){f=box.children[i];break}}
      if(!f) break;now.push(f);
      var cs=getComputedStyle(f);
      // go inside only plain wrappers: a card (own padding, border or background) keeps its inner layout
      if(parseFloat(cs.paddingTop)>0||parseFloat(cs.borderTopWidth)>0||(cs.backgroundColor&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent')||cs.display==='grid'||cs.display==='flex') break;
      box=f;
    }
    V2F.forEach(function(e){if(now.indexOf(e)<0) e.classList.remove('v-1st')});
    now.forEach(function(e){e.classList.add('v-1st')});V2F=now;
  }
  window.mk6First=v2First;
  (function(){var m=document.querySelector('main'),q=0;if(!m||!window.MutationObserver) return;
    // build 327 (speed): v2First measures the page, so it runs again only for a change near the top of the page
    // (main and the three wrapper levels it looks at), not for every number that changes deep inside a card
    function top4(t){for(var d=0;t&&d<5;d++){if(t===m) return true;t=t.parentElement}return false}
    new MutationObserver(function(recs){if(q) return;
      for(var i=0;i<recs.length;i++){var t=recs[i].target;if(!(t.closest&&t.closest('#boardGrid'))&&top4(t)){q=requestAnimationFrame(function(){q=0;v2First()});return}}
    }).observe(m,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
    addEventListener('resize',function(){if(!q) q=requestAnimationFrame(function(){q=0;v2First()})});
    setTimeout(v2First,0)})();
  (function(){
    var orig=window.onAppEvent;
    window.onAppEvent=function(ev){
      if(ev==='watchdog'){toast('Safety stop: the app paused, so every motor was set to 0.',4000);feedback('lost');return}
      if(ev==='sharefail'){toast('That file could not be shared or opened.',3500);return}
      // the app heard Mould King adverts (company 0xFFF0) from another phone or app while connecting; connecting goes on
      if(ev==='otherphone'){S.otherTx=Date.now();toast(tr2('Another phone or app may be controlling a Mould King hub nearby. If the hub does not follow this phone, close the Mould King app or BrickController 2 on other phones.'),9000);feedback('warn');return}
      if(orig) return orig.apply(this,arguments);
    };
  })();
  // Android back button: close an open dialog, then go up one screen, then Home; only then leave the app
  window.mk6Back=function(){
    if(window.mk6WinClose&&window.mk6WinClose()) return true;
    if(window.mk6MiClose&&window.mk6MiClose()) return true;
    if(MM){mmClose();return true}
    if(window.mk6SqMenuClose&&window.mk6SqMenuClose()) return true;
    if(window.mk6RcMenuClose&&window.mk6RcMenuClose()) return true;
    if(window.mk6LpMenuClose&&window.mk6LpMenuClose()) return true;
    if(window.mk6CalSheet&&window.mk6CalSheet()) return true;
    if(TK.el&&!TK.el.hidden){var pp=TK.el.querySelector('.tk-pop');if(pp) pp.remove(); else if(TK.sel){TK.sel=null;tkRender()} else tkClose();return true}
    var dl=['#dashTpl','#jcDlg','#lxDlg'].map(function(q){return $(q)}).filter(function(e){return e&&!e.hidden});
    if(dl.length){dl[0].hidden=true;return true}
    if(TLE){tlClose();return true}
    var gd=['#pinDlg','#wnSheet','#gEdit'].map(function(q){return $(q)}).filter(Boolean);if(gd.length){gd[0].remove();return true}
    if(v2QS){v2QuickClose();return true}
    if(window.mk6Nh&&window.mk6Nh.isOpen()){window.mk6Nh.close();return true}
    if(v2Co.el){guideClose();return true}
    if(bdEditing&&window.mk6AddClose&&window.mk6AddClose()) return true;
    if(bdEditing){var be=$('#bdEdit');if(be) be.click();return true}
    if(V2PARENT[V2.v]){v2Go(v2Up());return true}
    if(V2.v!=='home'){v2Go('home');return true}
    return false;
  };
  function v2Click(sel,fn){var e=$(sel);if(e) e.addEventListener('click',fn)}
  function v2Conn(){link.click()}
  var v2WasLive=!!S.connected;
  function v2Live(){
    var live=S.connected&&hubMsg!=='Pairing…';
    if(live&&!v2WasLive&&V2.v==='home') v2Go('drive');
    v2WasLive=live;
  }

  var V2ORD={home:0,drive:1,models:2,settings:3},v2LastTab='home';
  function v2Motion(t){
    var m=document.querySelector('main');if(!m) return;
    var dir=(V2ORD[t]||0)>=(V2ORD[v2LastTab]||0)?'r':'l';v2LastTab=t;
    // Web Animations restart the slide without forcing a full layout of the new screen first (that made tab switches slow)
    if(m.animate&&!rmOn()){try{if(m._v2a) m._v2a.cancel();m._v2a=m.animate([{opacity:.4,transform:'translateX('+(dir==='r'?14:-14)+'px)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'})}catch(_){}}
  }
  function v2Tick(){if(hapT()&&NB&&NB.haptic){try{NB.haptic('dial')}catch(_){}}}
  Array.prototype.forEach.call(document.querySelectorAll('#tabbar [data-tab]'),function(b){b.addEventListener('click',function(){
    if(V2.v!==b.dataset.tab) v2Tick();v2Go(b.dataset.tab)})});
  // build 293: a row on a Settings page that opens a page from elsewhere (Hubs & names, Something wrong?) goes Back to that Settings page
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'),function(b){b.addEventListener('click',function(){var from=V2.v;v2Go(b.dataset.go);if(/^s-/.test(from)&&V2PARENT[b.dataset.go]!==from&&V2.v===b.dataset.go) V2BACK={v:b.dataset.go,to:from}})});
  v2Click('#subBack',function(){v2Go(v2Up()||'home')});
  v2Click('#subDone',function(){v2Go('drive')});
  v2Click('#dEdit',function(){v2Go('medit')});
  v2Click('#hubConn',v2Conn);
  v2Click('#hubOff',function(){if(S.connected) v2Conn()});
  // top bar: one pill = Bluetooth | status | battery; tap it to connect (or to open Bluetooth when it is off)
  (function(){
    var bi=document.querySelector('.bar-in');if(!bi) return;
    var b=document.createElement('button');b.type='button';b.id='v2Pill';b.className='v2-pill';b.setAttribute('data-st','off');b.setAttribute('data-bt','on');
    b.innerHTML=v2Ic('bt','ic pbt')+'<i class="pdv" aria-hidden="true"></i><i class="pdot" aria-hidden="true"></i><span class="prings" aria-hidden="true"></span><span class="ptx"></span><span class="psig" hidden role="img"><s></s><s></s><s></s></span><span class="pbats"><em class="pbat" hidden>'+v2Ic('phone','pbi')+'<b></b></em><em class="pbat pdbat" hidden>'+v2Ic('pad','pbi')+'<b></b></em><em class="pbat phbat" hidden>'+v2Ic('hub','pbi')+'<b></b></em></span>';
    b.addEventListener('click',function(){if(S.bt===false){$('#btBtn').click();return}v2Conn()});
    bi.insertBefore(b,bi.firstChild);
  })();

  // ---- 2 · Drive: model chip picker, quick record, Record / Sequences fold away ----
  function v2Pick(){
    var s=$('#dPick');if(!s) return;s.innerHTML='';
    store.profiles.forEach(function(p){var o=document.createElement('option');o.value=p.id;o.textContent=profLbl(p);if(p.id===store.active) o.selected=true;s.appendChild(o)});
  }
  (function(){var s=$('#dPick');if(s) s.addEventListener('change',function(){if(s.value&&s.value!==store.active){switchProfile(s.value);v2Pick();v2Paint()}})})();
  function v2Fold(card,key,ic,title){
    if(!card) return null;
    var h=document.createElement('button');h.type='button';h.className='v2-foldh';
    h.innerHTML=v2Ic(ic)+'<span></span><small></small>'+v2Ic('down','ic fc');
    h.querySelector('span').textContent=title;
    card.insertBefore(h,card.firstChild);card.classList.add('v2-fold');
    var open=V2UI[key]===true;card.classList.toggle('open',open);h.setAttribute('aria-expanded',String(open));
    h.addEventListener('click',function(){var o=!card.classList.contains('open');card.classList.toggle('open',o);h.setAttribute('aria-expanded',String(o));V2UI[key]=o;v2UiSave()});
    return h;
  }
  var v2FR=v2Fold($('#recCard'),'fRec','rec','Record & replay'), v2FS=v2Fold($('#seqCard'),'fSeq','seq','Sequences');
  

  // Hub module numbers and names (existing rows) sit on the Hub screen under "Hub numbers & names"
  (function(){var box=$('#hubRows');['#hub0','#hubN0'].forEach(function(q){var el=$(q);var row=el&&el.closest('.set-row');if(row&&box) box.appendChild(row)})})();
  v2Click('#mCh',function(){feedback('tap');v2Go('m-ch')});
  v2Click('#hubName',function(){v2Go('h-hubs');var d=$('#hubAdv');if(d) d.open=true;var n=$('#hubN0');if(n){try{n.scrollIntoView({block:'center'});n.focus()}catch(_){}}});

  // ---- 3 · Models: gallery cards with a sketch of each board ----
  function v2Ago(t){if(!t) return 'Not used yet';var d=Date.now()-t,day=864e5,a=new Date(t),b=new Date();
    if(a.toDateString()===b.toDateString()) return 'Today';var y=new Date(b.getTime()-day);if(a.toDateString()===y.toDateString()) return 'Yesterday';
    var n=Math.floor(d/day);if(n<7) return n+' days ago';if(n<30) return Math.floor(n/7)+(n<14?' week ago':' weeks ago');return Math.floor(n/30)+(n<60?' month ago':' months ago')}
  function v2Hrs(ms){var m=Math.round((ms||0)/60000);return m<60?m+' min':(m/60).toFixed(m<600?1:0)+' h'}
  function v2Stat(p){var st=(p.cfg&&p.cfg.st)||{};return '\u23F1 '+v2Hrs(st.ms)+' \u00b7 '+v2Ago(st.last)}
  function v2Sub(p){
    var c=p.cfg||{},h=(c.hubs||[]).filter(function(x){return x>=0}).length||1,w=(c.board||[]).length;
    return h+(h===1?' hub':' hubs')+' · '+w+(w===1?' widget':' widgets');
  }
  function v2Thumb(c){
    var o='<svg class="v2-th" viewBox="0 0 48 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
    var Y=(c&&c.accent&&ACC[c.accent])||'#ffd84a',K='#3a414d',F='#1d222b';
    if(c.layout==='board'&&c.board&&c.board.length){
      c.board.forEach(function(it,ix){
        var g=it.g||[(ix%4)*12,Math.floor(ix/4)*8,12,8];
        var x=g[0]+.5,y=g[1]+.5,w=Math.max(1,g[2]-1),h=Math.max(1,g[3]-1),cx=x+w/2,cy=y+h/2,m=Math.min(w,h);
        o+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.3" fill="'+F+'" stroke="'+K+'" stroke-width=".3"/>';
        var k=it.k;
        if(k==='s'||k==='y'||k==='lv'){if(h>=w){o+='<rect x="'+(cx-.5)+'" y="'+(y+h*.15)+'" width="1" height="'+(h*.7)+'" rx=".5" fill="#0b0d11"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.min(1.6,w*.22)+'" fill="'+Y+'"/>'}else{o+='<rect x="'+(x+w*.12)+'" y="'+(cy-.5)+'" width="'+(w*.76)+'" height="1" rx=".5" fill="#0b0d11"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.min(1.6,h*.22)+'" fill="'+Y+'"/>'}}
        else if(k==='j'||k==='dp'||k==='xy'){o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+m*.34+'" fill="#0b0d11" stroke="#4a5260" stroke-width=".3"/><circle cx="'+cx+'" cy="'+cy+'" r="'+m*.13+'" fill="'+Y+'"/>'}
        else if(k==='d'){[cx-w*.24,cx+w*.24].forEach(function(px){o+='<circle cx="'+px+'" cy="'+cy+'" r="'+Math.min(m*.34,w*.2)+'" fill="#0b0d11" stroke="#4a5260" stroke-width=".3"/><circle cx="'+px+'" cy="'+cy+'" r="'+Math.min(m*.13,w*.08)+'" fill="'+Y+'"/>'})}
        else if(k==='e'){o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+m*.34+'" fill="#E24B4A"/>'}
        else if(k==='ps'){o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+m*.32+'" fill="none" stroke="'+Y+'" stroke-width=".9" stroke-dasharray=".9 .6"/>'}
        else if(k==='f'||k==='n'||k==='rs'||k==='st'||k==='g'||k==='ro'||k==='ax'){var r=m*.3,cc=2*Math.PI*r;o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="#2e3540" stroke-width=".8"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="#1D9E75" stroke-width=".8" stroke-dasharray="'+(cc*.45)+' '+cc+'" transform="rotate(135 '+cx+' '+cy+')"/>'}
        else if(k==='i'||k==='k'||k==='m'){for(var q=0;q<6;q++){var bx=x+w*.14+q*(w*.72/6);o+='<rect x="'+bx+'" y="'+(y+h*.25)+'" width="'+(w*.72/6*.6)+'" height="'+(h*.5)+'" rx=".3" fill="'+(q<3?PAL.g:q<5?PAL.o:'#2e3540')+'"/>'}}
        else{o+='<rect x="'+(cx-w*.3)+'" y="'+(cy-Math.min(1.4,h*.18))+'" width="'+(w*.6)+'" height="'+Math.min(2.8,h*.36)+'" rx="'+Math.min(1.4,h*.18)+'" fill="#2a303b" stroke="#4a5260" stroke-width=".25"/>'+(k==='l'?'<circle cx="'+(cx-w*.2)+'" cy="'+cy+'" r=".7" fill="#E24B4A"/>':'')}
      });
    }else if(c.layout==='joy'||c.layout==='dual'){
      [16,32].forEach(function(px,ix){if(c.layout==='joy'&&ix) return;var qx=c.layout==='joy'?24:px;o+='<circle cx="'+qx+'" cy="12" r="7" fill="#0b0d11" stroke="#4a5260" stroke-width=".4"/><circle cx="'+qx+'" cy="12" r="2.6" fill="'+Y+'"/>'});
    }else{
      for(var q=0;q<6;q++){var bx=6+q*6.4;o+='<rect x="'+bx+'" y="3" width="1.2" height="18" rx=".6" fill="#0b0d11"/><circle cx="'+(bx+.6)+'" cy="'+(12+((q*7)%9-4))+'" r="1.6" fill="'+Y+'"/>'}
    }
    return o+'</svg>';
  }
  function v2Models(){
    var box=$('#mList');if(!box) return;
    var q=($('#mSearch').value||'').trim().toLowerCase();box.innerHTML='';var n=0;
    var ms0=store.prefs.msort||'f', list=store.profiles.slice();
    if(ms0==='f') list.sort(function(a,b){return ((b.cfg&&b.cfg.fav)?1:0)-((a.cfg&&a.cfg.fav)?1:0)||store.profiles.indexOf(a)-store.profiles.indexOf(b)});
    else if(ms0==='r') list.sort(function(a,b){return ((b.cfg&&b.cfg.st&&b.cfg.st.last)||0)-((a.cfg&&a.cfg.st&&a.cfg.st.last)||0)});
    else list.sort(function(a,b){return profLbl(a).localeCompare(profLbl(b))});
    var sb=$('#mSort');if(sb) Array.prototype.forEach.call(sb.children,function(b){b.setAttribute('aria-pressed',String(b.dataset.s===ms0))});
    list.forEach(function(p){
      var name=profLbl(p);if(q&&name.toLowerCase().indexOf(q)<0) return;n++;
      var card=document.createElement('div');card.className='v2-mcard'+(p.id===store.active?' v2on':'');card.style.setProperty('--mc',ACC[(p.cfg&&p.cfg.accent)||0]);card.setAttribute('data-pid',p.id);
      var main=document.createElement('button');main.type='button';main.className='v2-mmain';
      main.innerHTML='<span class="v2-thw">'+(p.cfg&&p.cfg.photo?'<img class="v2-mph" alt="" src="'+p.cfg.photo+'">':v2Thumb(p.cfg||{}))+(p.cfg&&p.cfg.icon&&!p.cfg.photo?'<span class="v2-mbadge">'+v2MiSvg(p.cfg.icon)+'</span>':'')+'</span><b></b><small></small>';
      main.querySelector('b').textContent=name;var pmt=window.mk6DrvToday?window.mk6DrvToday(p.id):0;main.querySelector('small').textContent=v2Sub(p)+(pmt>=60000?' · '+Math.round(pmt/60000)+' min today':'');
      var lp=0,lpFired=false;
      main.addEventListener('pointerdown',function(){lpFired=false;clearTimeout(lp);lp=setTimeout(function(){lpFired=true;feedback('hold');mmOpen(card,p)},500)});
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){main.addEventListener(ev,function(){clearTimeout(lp)})});
      main.addEventListener('contextmenu',function(e){e.preventDefault();if(!lpFired){lpFired=true;mmOpen(card,p)}});
      main.addEventListener('click',function(){if(lpFired){lpFired=false;return}if(p.id!==store.active) switchProfile(p.id);v2Go('drive')});
      // build 212: long-press (or right-click / Shift+F10) opens the card menu; a pinned model shows a small star
      main.setAttribute('aria-haspopup','menu');main.addEventListener('keydown',function(e){if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();mmOpen(card,p,true)}});
      var stl=document.createElement('span');stl.className='v2-mst';stl.textContent=v2Stat(p);
      main.appendChild(stl);
      card.appendChild(main);if(p.cfg&&p.cfg.fav){var pin=document.createElement('span');pin.className='v2-pin';pin.textContent='\u2605';pin.setAttribute('aria-label','Pinned');card.appendChild(pin)}box.appendChild(card);
    });
    var add=document.createElement('button');add.type='button';add.className='v2-mcard v2-madd';
    add.innerHTML=v2Ic('plus','ic big')+'<b></b><small></small>';add.querySelector('b').textContent='New model';add.querySelector('small').textContent='Template or empty';
    add.addEventListener('click',function(){v2Go('tpl')});
    if(!q) box.appendChild(add);
    $('#mNone').hidden=n>0;var mnt=$('#mNoneT');if(mnt&&!n) mnt.textContent=q?'No model called \u201c'+(($('#mSearch')||{}).value||'').trim()+'\u201d':'No model matches your search';
  }
  (function(){var s=$('#mSearch');if(s) s.addEventListener('input',v2Models);
    var sb=$('#mSort');if(sb) sb.addEventListener('click',function(e){var b=e.target.closest('button[data-s]');if(!b) return;store.prefs.msort=b.dataset.s;save();feedback('tick');v2Models()})})();

  // ---- build 212 · model card menu (long-press): Pin, Model settings, Share as a code, Duplicate, Delete ----
  var MMI={pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    set:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    qr:'<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M16 12h1"/><path d="M12 21v-1"/>',
    dup:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    del:'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'};
  // ---- build 339 (Azim picked sketch 7.1 and 7.2): My models moves instead of jumping ----
  // 7.1 Delete: the deleted card fades and shrinks, the cards and the rows under them slide into the gap (idea: formkit/auto-animate, MIT).
  //     The list itself changes at once (Undo and the tests see the new list straight away); only the look catches up, in under half a second.
  function mcKey(c){return c.classList.contains('v2-madd')?'+add':c.getAttribute('data-pid')}
  function mcSnap(){var l=$('#mList'),m={},els=[];if(!l) return null;
    [].forEach.call(l.children,function(c){if(!c.getClientRects().length) return;var k=mcKey(c);if(k) m[k]=c.getBoundingClientRect()});
    var s=l.nextElementSibling;while(s){if(s.getClientRects().length) els.push([s,s.getBoundingClientRect()]);s=s.nextElementSibling}
    return {m:m,els:els}}
  function mcSlide(snap){var l=$('#mList');if(!snap||!l) return;
    function go(el,b){var a=el.getBoundingClientRect(),dx=b.left-a.left,dy=b.top-a.top;if(Math.abs(dx)<1&&Math.abs(dy)<1) return;
      try{el.animate([{transform:'translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px)'},{transform:'none'}],{duration:260,delay:110,easing:'cubic-bezier(.22,.8,.3,1)',fill:'backwards'})}catch(_){}}
    [].forEach.call(l.children,function(c){var k=mcKey(c);if(k&&snap.m[k]) go(c,snap.m[k])});
    snap.els.forEach(function(x){go(x[0],x[1])})}
  function mcClone(card){var c=card.cloneNode(true);c.classList.remove('mm-on','mc-on','mc-wait');c.removeAttribute('data-pid');c.setAttribute('aria-hidden','true');c.inert=true;return c}
  function mcGhost(card){card.style.transition='none';card.classList.remove('mm-on');var r=card.getBoundingClientRect();if(!r.width) return;
    var g=mcClone(card);g.classList.add('mc-ghost');
    g.style.cssText='position:fixed;margin:0;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none;z-index:5;box-sizing:border-box';
    document.body.appendChild(g);var done=function(){if(g.parentNode) g.remove()};
    try{var a=g.animate([{opacity:1,transform:'scale(.95)',boxShadow:'0 0 0 2px rgba(226,75,74,.9)'},{opacity:0,transform:'scale(.88)',boxShadow:'0 0 0 2px rgba(226,75,74,.45)'}],{duration:170,easing:'ease-in',fill:'forwards'});a.onfinish=done}catch(_){done()}
    setTimeout(done,700)}
  // 7.2 Model settings from the card menu: the card grows into the page (idea: View Transitions, WICG). A plain tap still opens Drive, as before.
  function mcGrow(card){if(rmOn()||!card.animate) return null;var r=card.getBoundingClientRect();if(!r.width) return null;var c=mcClone(card);
    return function(){if(V2.v!=='medit') return;
      var sec=document.querySelector('main > section.model'),tgt=sec?[].filter.call(sec.children,function(e){return e.getClientRects().length&&e.getBoundingClientRect().height>40})[0]:null;
      var tr=tgt?tgt.getBoundingClientRect():{left:12,top:80,width:innerWidth-24,height:160};
      var pl=$('#v2Pill'),top=pl?pl.getBoundingClientRect().bottom+6:56;
      var bg=document.createElement('div');bg.className='mc-grow-bg';bg.style.cssText='position:fixed;left:0;right:0;bottom:0;top:'+top+'px;z-index:8990;pointer-events:none;background:var(--bg,#12161A)';
      var ov=document.createElement('div');ov.className='mc-grow';ov.setAttribute('aria-hidden','true');
      ov.style.cssText='position:fixed;z-index:9000;overflow:hidden;pointer-events:none;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.45);left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';
      c.style.margin='0';c.style.width='100%';c.style.height='100%';c.style.boxSizing='border-box';ov.appendChild(c);
      document.body.appendChild(bg);document.body.appendChild(ov);
      var D=320,E='cubic-bezier(.65,0,.35,1)',h1=Math.max(tr.height,r.height),end=function(){if(ov.parentNode) ov.remove();if(bg.parentNode) bg.remove()};
      try{var a=ov.animate([{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',opacity:1},{opacity:1,offset:.6},{left:tr.left+'px',top:tr.top+'px',width:tr.width+'px',height:h1+'px',opacity:0}],{duration:D,easing:E,fill:'forwards'});
        bg.animate([{opacity:1},{opacity:0,offset:.8},{opacity:0}],{duration:D,easing:E,fill:'forwards'});a.onfinish=end}catch(_){end()}
      setTimeout(end,D+500)}}
  var MM=null;
  function mmClose(){if(!MM) return;MM.card.classList.remove('mm-on');MM.dim.remove();MM.pop.remove();document.removeEventListener('keydown',MM.esc);MM=null}
  function mmOpen(card,p,kb){mmClose();if(V2.v!=='models') return;
    var dim=document.createElement('div');dim.className='mm-dim';var pop=document.createElement('div');pop.className='mm-pop';pop.setAttribute('role','menu');pop.setAttribute('aria-label',profLbl(p));
    var fav=!!(p.cfg&&p.cfg.fav),one=store.profiles.length<=1;
    var it=[['pin',fav?'Unpin':'Pin to top'],['set','Model settings'],['qr','Share as a code'],['dup','Duplicate'],['del','Delete']];
    pop.innerHTML=it.map(function(x){return '<button type="button" role="menuitem" data-a="'+x[0]+'"'+(x[0]==='del'?' class="del"':'')+(x[0]==='del'&&one?' disabled':'')+'><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+MMI[x[0]]+'</svg><span></span></button>'}).join('');
    Array.prototype.forEach.call(pop.children,function(b,k){b.querySelector('span').textContent=it[k][1]});
    document.body.appendChild(dim);document.body.appendChild(pop);card.classList.add('mm-on');
    var r=card.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight,W=innerWidth,Hh=innerHeight;
    var x=r.right-14;if(x+pw>W-8) x=Math.max(8,r.left+14-pw);if(x<8) x=8;var y=r.top+16;if(y+ph>Hh-8) y=Math.max(8,Hh-8-ph);
    pop.style.left=x+'px';pop.style.top=y+'px';
    var esc=function(e){if(e.key==='Escape') mmClose()};document.addEventListener('keydown',esc);
    MM={card:card,pop:pop,dim:dim,esc:esc};dim.addEventListener('click',mmClose);
    var f=pop.querySelector('button');if(f&&kb) try{f.focus({preventScroll:true})}catch(_){}
    var armed=0;
    pop.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b||b.disabled) return;var a=b.getAttribute('data-a');
      if(a==='pin'){if(p.cfg){p.cfg.fav=!p.cfg.fav;save();feedback('tick')}mmClose();v2Models();return}
      if(a==='set'){var gr=mcGrow(card);mmClose();if(p.id!==store.active) switchProfile(p.id);v2Go('medit');if(gr) gr();return}
      if(a==='qr'){mmClose();if(p.id!==store.active) switchProfile(p.id);if(window.mk6QrShow) window.mk6QrShow();return}
      if(a==='dup'){mmClose();if(store.profiles.length>=MAX_MODELS){toast('Model list is full.');return}
        var cp={id:uid(),name:(p.name||'Model')+' copy',cfg:sanitizeCfg(JSON.parse(JSON.stringify(p.cfg||{})))};if(cp.cfg) cp.cfg.fav=false;
        store.profiles.splice(store.profiles.indexOf(p)+1,0,cp);save();feedback('ok');toast('Copied: '+cp.name);v2Models();return}
      if(a==='del'){
        if(!armed){armed=1;b.querySelector('span').textContent='Tap again to delete';b.classList.add('warn');return}
        var fl=!rmOn()&&!!card.animate,snap=fl?mcSnap():null;if(fl) mcGhost(card);
        mmClose();var pix=store.profiles.indexOf(p);store.profiles=store.profiles.filter(function(q){return q.id!==p.id});
        if(p.id===store.active) switchProfile(store.profiles[0].id); else save();
        v2Models();if(snap) mcSlide(snap);
        undoToast('"'+(p.name||'Model')+'" deleted',function(){if(store.profiles.some(function(q){return q.id===p.id})) return;store.profiles.splice(Math.min(pix,store.profiles.length),0,p);save();v2Models()});
      }});
  }
  uiEvery(function(){if(MM&&V2.v!=='models') mmClose()},300);
  window.mk6ModelMenu=function(i){var c=document.querySelectorAll('#mList .v2-mcard:not(.v2-madd)')[i||0];var name=c&&c.querySelector('b').textContent;var p=store.profiles.find(function(x){return profLbl(x)===name});if(c&&p) mmOpen(c,p)};
  var V2TPL={
    car:{name:'Car / Truck',ch:['Drive','Steering','Lights','Winch','Rear lights','Channel F'],light:[2,4]},
    exc:{name:'Excavator / crane',ch:['Left track','Right track','Boom','Bucket','Swing','Arm'],light:[]},
    dual:{name:'Dual stick car',ch:['Drive','Steering','Arm','Bucket','Lights','Channel F'],light:[4]},
    four:{name:'Robot (4 motors)',ch:['Motor 1','Motor 2','Motor 3','Motor 4','Channel E','Channel F'],light:[]},
    empty:{name:'My board',ch:null,light:[]}
  };
  // Templates page = the one place to start a model: name, template or copy, and optionally open it sideways to arrange
  function v2NewTpl(key){
    if(store.profiles.length>=MAX_MODELS){toast('Model list is full.');return}
    var t=key==='copy'?null:V2TPL[key];if(key!=='copy'&&!t) return;
    var ni=$('#tpName'),nm=(ni&&ni.value.trim().slice(0,24))||(key==='copy'?((curName()||'Model')+' copy').slice(0,24):t.name);
    var fav=$('#tpFav')&&$('#tpFav').getAttribute('aria-checked')==='true',cfg; // build 248: replaces 'Open sideways' (sideways is the default now)
    if(key==='copy'){cfg=JSON.parse(JSON.stringify(C));Object.keys(cfg).forEach(function(k){if(k.charAt(0)==='_') delete cfg[k]});delete cfg.st;delete cfg.fav}
    else{cfg=baseCfg(t.ch||undefined);t.light.forEach(function(i){cfg.ch[i].kind='light'});cfg.board=[];cfg.hubs=C.hubs.slice()}
    cfg.layout='board';cfg.dash=true;if(fav) cfg.fav=true;
    var p={id:uid(),name:nm,cfg:sanitizeCfg(cfg)};store.profiles.push(p);switchProfile(p.id);
    if(key!=='copy'&&DTPL[key]) dtplApply(DTPL[key],nm);
    save();if(ni) ni.value='';v2Go('drive');feedback('success');
    if(key==='empty'){var e=$('#bdEdit');if(e&&e.getAttribute('aria-pressed')!=='true') e.click()}
  }
  function curName(){var p=store.profiles.filter(function(x){return x.id===store.active})[0];return p&&p.name}
  v2Click('#tpFav',function(){var b=$('#tpFav'),on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));feedback('tick')});
  Array.prototype.forEach.call(document.querySelectorAll('[data-wiz]'),function(b){b.addEventListener('click',function(){v2NewTpl(b.dataset.wiz)})});
  // ---- (+) in the tab bar: a new dashboard, opened sideways in edit mode ----
  var NDASH=false, ND_FORCED=false;
  function ndTry(){if(!NDASH||!dashOn()) return;NDASH=false;if(!bdEditing){var e=$('#dbEdit');if(e) e.click()}}
  function ndDone(){if(ND_FORCED){ND_FORCED=false;try{NB.orient('auto')}catch(_){}}}
  window.addEventListener('resize',function(){setTimeout(ndTry,250)});
  $('#dbEdit').addEventListener('click',function(){if(!bdEditing) ndDone()});
  $('#dbExit').addEventListener('click',ndDone);
  v2Click('#tabPlus',function(){if(store.profiles.length>=MAX_MODELS){toast('Model list is full.');return}v2Go('tpl')});
  v2Click('#tSave',function(){$('#exBtn').click()});
  v2Click('#qaNewSeq',function(){v2Go('d-seq');var x=$('#seqNew');if(x) x.click()});
  v2Click('#qaGoRec',function(){v2Go('d-rec')});
  v2Click('#tLoad',function(){$('#imBtn').click();if(!NB) v2Go('backup')});

  // ---- 4 · Settings: switches and values on the rows ----
  function v2Practice(on){
    if(!!store.prefs.practice===on) return;
    if(S.connected) v2Conn();
    if(S.connected){S.connected=false;hubMsg=''}
    hubMsg='';store.prefs.practice=on;save();paintLink();v2Paint();
    toast(on?'Practice mode: no hub is used, outputs are only shown.':'Practice mode off.');
  }
  function v2Fire(el){if(!el) return;try{el.dispatchEvent(new Event('change',{bubbles:true}))}catch(_){}}
  // full screen switch drives the stored checkbox, so the old handler keeps doing the work
  [['#sFull','#optFull']].forEach(function(q){v2Click(q[0],function(){var c=$(q[1]);c.checked=!c.checked;v2Fire(c);v2Paint()})});
  // ---- build 294: Azim's Settings list. Each choice is a row (tap = the next choice) with its buttons under it ----
  function s294Set(k,v,msg){store.prefs[k]=v;save();s294Paint();if(msg) toast(msg,2600)}
  function segPick(id,fn){var g=$('#'+id);if(g) g.addEventListener('click',function(e){var b=e.target.closest('[data-f]');if(b) fn(b.getAttribute('data-f'))})}
  function segPaint(id,v){var g=$('#'+id);if(!g) return;Array.prototype.forEach.call(g.querySelectorAll('[data-f]'),function(b){var on=b.getAttribute('data-f')===String(v);if(b.getAttribute('aria-pressed')!==String(on)) b.setAttribute('aria-pressed',String(on))})}
  // Vibration: On (taps and warnings), On tap, Warning only, Off
  var VIBM=['on','tap','warn','off'],VIBL={on:'On',tap:'On tap',warn:'Warning only',off:'Off'};
  function vibMode(){var p=store.prefs;return p.haptic===false?'off':p.hapFor==='warn'?'warn':p.hapFor==='tap'?'tap':'on'}
  function vibSet(m){var p=store.prefs,was=vibMode();p.haptic=m!=='off';if(m!=='off') p.hapFor=m==='on'?'all':m;
    var c=$('#optHaptic');if(c&&c.checked!==p.haptic){c.checked=p.haptic;v2Fire(c)}save();s294Paint();
    if(m!==was){if(m==='on'||m==='tap') feedback('ok');else if(m==='warn') feedback('warn')}}
  v2Click('#sFb',function(){vibSet(VIBM[(VIBM.indexOf(vibMode())+1)%4])});
  segPick('sVibSeg',vibSet);
  // Vibration strength: Soft, Normal, High (1, 2, 3); each pick plays the new strength
  function hapStr(v){store.prefs.hapS=v;save();hapSend();s294Paint();if(store.prefs.haptic!==false&&NB&&NB.haptic){try{NB.haptic('ok')}catch(_){}}}
  v2Click('#sFbS',function(){var v=hapLvl();hapStr(v>=3?1:v+1)});
  segPick('sFbSSeg',function(f){hapStr(+f)});
  // Sound: App volume (the app's beeps and clicks) and System volume (the phone's media volume)
  (function(){
    var a=$('#sAppVol'),sy=$('#sSysVol'),tm=0;
    if(a){a.addEventListener('input',function(){store.prefs.vol=+a.value;store.prefs.sound=store.prefs.vol>0;var c=$('#optSound');if(c) c.checked=store.prefs.sound;s294Paint()});
      a.addEventListener('change',function(){save();clearTimeout(tm);tm=setTimeout(function(){feedback('ok')},60)})}
    if(sy) sy.addEventListener('input',function(){try{if(NB&&NB.setSysVol) NB.setSysVol(+sy.value)}catch(_){}v2T($('#sSysVolV'),sy.value+'%')});
  })();
  function sysVol(){try{if(NB&&NB.sysVol){var v=+NB.sysVol();return isFinite(v)&&v>=0?Math.round(v):-1}}catch(_){}return -1}
  window.mk6SysVol=function(){s294Paint()};
  // Connection: Auto connect hub (when the app opens, and again when the link drops)
  v2Click('#sAuto',function(){var on=!store.prefs.ac;store.prefs.ac=on;store.prefs.relink=on;var c=$('#optRelink');if(c) c.checked=on;save();s294Paint();
    if(on) toast('The app connects the hubs again when it opens (if they were linked) and when the link drops.',3200)});
  // Bluetooth: on asks the phone to turn it on; Android lets only the phone turn it off, so off opens its Bluetooth settings
  v2Click('#sBt',function(){var on=S.bt!==false;
    if(!on){try{if(NB&&NB.btEnable){NB.btEnable();return}}catch(_){}}
    try{if(NB&&NB.btSettings){NB.btSettings();toast(on?'Turn Bluetooth off in the phone\u2019s settings. Hubs disconnect while it is off.':'Turn Bluetooth on in the phone\u2019s settings.',3500);return}}catch(_){}
    toast('Bluetooth works in the Android app.')});
  // Battery: Hub battery saver (5, 10, 15 min, Off) and Hub low battery warning (5, 10, 20, 30 %, Off)
  var SAVM=[5,10,15,0],LOWB=[5,10,20,30,0];
  v2Click('#sSaver',function(){s294Set('saverMin',SAVM[(SAVM.indexOf(+store.prefs.saverMin||0)+1)%4]);store.prefs.saver=store.prefs.saverMin>0;save()});
  segPick('sSaverSeg',function(f){s294Set('saverMin',+f);store.prefs.saver=store.prefs.saverMin>0;save()});
  v2Click('#sLowB',function(){var i=LOWB.indexOf(+store.prefs.lowBat||0);s294Set('lowBat',LOWB[(i+1)%LOWB.length])});
  segPick('sLowBSeg',function(f){s294Set('lowBat',+f)});
  // Display: Keep screen on (On / Off)
  v2Click('#sKeep',function(){s294Set('keep',store.prefs.keep==='off'?'on':'off');if(window.mk6Awake) window.mk6Awake()});
  // the volume keys are always E-Stop while the app is open (build 294; build 293 had a switch for Volume Down)
  try{if(NB&&NB.volBoth) NB.volBoth(true)}catch(_){}
  function s294Paint(){
    var p=store.prefs,sw=function(id,on){var b=$('#'+id);if(b&&b.getAttribute('aria-checked')!==String(!!on)) b.setAttribute('aria-checked',String(!!on))};
    var vm=vibMode(),lv=hapLvl(),SL=['','Soft','Normal','High'];
    v2T($('#sFbV'),VIBL[vm]);segPaint('sVibSeg',vm);
    v2T($('#sFbSV'),SL[lv]);segPaint('sFbSSeg',lv);
    ['#sFbS','#sFbSSeg'].forEach(function(q){var e=$(q);if(e&&e.hidden!==(vm==='off')) e.hidden=vm==='off'});
    v2T($('#sVibV'),VIBL[vm]+(vm==='off'?'':' \u00b7 '+SL[lv]));
    var av=Math.max(0,Math.min(100,Math.round(+p.vol||0))),a=$('#sAppVol');if(a&&document.activeElement!==a&&+a.value!==av) a.value=av;
    v2T($('#sAppVolV'),av?av+'%':'Off');v2Tog($('#sAppVolR'),'off',!av);
    var sv=(/^s(ettings|-snd)$/.test(V2.v)||s294Paint.sv===undefined)?(s294Paint.sv=sysVol()):s294Paint.sv,sy=$('#sSysVol'),sr=$('#sSysVolR');
    if(sy){if(sy.disabled!==(sv<0)) sy.disabled=sv<0;if(sv>=0&&document.activeElement!==sy&&+sy.value!==sv) sy.value=sv}
    v2Tog(sr,'off',sv<0);v2T($('#sSysVolV'),sv>=0?sv+'%':'\u2013');v2T($('#sSysVolS'),sv>=0?'The phone\u2019s media volume':'Works in the Android app');
    v2T($('#sSndV'),'App '+(av?av+'%':'off'));
    sw('sAuto',p.ac);var bt=S.bt!==false;sw('sBt',bt);var bs=$('#sBt .li-sub');if(bs) v2T(bs,bt?'On: hubs can connect':'Off: hubs cannot connect. Tap to turn on');
    v2T($('#sConV'),'Auto connect '+(p.ac?'on':'off'));
    var sm=+p.saverMin||0;v2T($('#sSaverV'),sm?sm+' min':'Off');segPaint('sSaverSeg',sm);
    var lb=+p.lowBat||0;v2T($('#sLowBV'),lb?lb+'%':'Off');segPaint('sLowBSeg',lb);
    v2T($('#sBatV'),sm?'Saver '+sm+' min':'Saver off');var bm=$('#sNavT .li-sub');if(bm&&bm.lastChild&&bm.lastChild.nodeType===3){var tx=lb?' \u00b7 low battery at '+lb+'%':' \u00b7 low battery warning off';if(bm.lastChild.nodeValue!==tx) bm.lastChild.nodeValue=tx}
    sw('sKeep',p.keep!=='off');
    if(window.mk6WdPaint) window.mk6WdPaint();
  }
  var s293Paint=s294Paint;


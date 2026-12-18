
  // ---- Build 296 (Azim, Dec 18): the Hubs & names page.
  // "Window bertindih, jarakkan" + "Buat semua" + "Senarai dan sub page": cards that touched get a gap, the overlap fixes of
  // proposal 1, the landscape Tilt meter's title no longer under its buttons, and the page becomes a list of rows that each open
  // their own page (proposal 4, sketch/hub-page/sk_hub.js S.list and S.listsub; the sketch is the spec).
  // The pieces on each sub page are the app's own, moved as they are: a section key on each piece, and the pieces of the other
  // sections hidden. mk6HubSec('') shows the list, mk6HubSec(key) one section, mk6HubSec('*') the whole page as before.
  (function(){
    var HP={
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
      hash:'<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
      hand:'<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>'
    };
    var HCH='<svg class="ic v2ch" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
    var HCSS=
      // cards that touched: a clear gap between the stacked pro cards in the LEGO hubs box
      '.lgbox>.p2{margin:14px 0}.lgbox>.p2+.p2{margin-top:16px}'+
      // proposal 1: the (i)/x sits beside its own note, a long label goes above a full-width list, + and its hint stay on Home,
      // room under the last row for the tab bar
      'html[data-v=h-hubs] #scrHome .nf-row{align-items:flex-start;margin-top:10px}html[data-v=h-hubs] #scrHome .nf-row>.nf{margin-top:0!important;margin-bottom:0!important}'+
      'html[data-v=h-hubs] #scrHome .nf-i{width:28px!important;height:28px!important;margin:0 -4px 0 0!important;padding:0!important}'+
      'html[data-v=h-hubs] #scrHome .hst-row{flex-direction:column;align-items:stretch!important;gap:6px!important;margin:12px 0 6px!important}'+
      'html[data-v=h-hubs] #scrHome .hst-row>span{font-weight:700}html[data-v=h-hubs] #scrHome .hst-row select{max-width:none!important;width:100%}'+
      'html[data-v=h-hubs] #tabPlus,html[data-v=h-hubs] .hint1{display:none!important}html[data-v=h-hubs] #scrHome{padding-bottom:84px!important}'+
      // the Tilt meter in a narrow column (landscape dashboard): Level and Ring sit in a row under the readings, not over the title
      // the round level keeps its size: Level sits in the empty bottom left corner beside the dial, Ring (and the clear cross) in the bottom right
      '.hlw.col:not(.big){display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto auto auto;gap:0 2px;align-items:stretch;justify-items:stretch}'+
      '.hlw.col:not(.big)>svg{grid-area:1/1/2/4;justify-self:center;align-self:stretch;height:100%;width:auto;max-width:100%;min-height:0}'+
      '.hlw.col:not(.big) .hl-info,.hlw.col:not(.big) .hl-row{display:contents}'+
      '.hlw.col:not(.big) .hl-chip{grid-area:2/1/3/4;justify-self:center}.hlw.col:not(.big) .hl-kvs{grid-area:3/1/4/4;margin-top:2px}.hlw.col:not(.big) .hl-info>small{grid-area:4/1/5/4}'+
      '.hlw.col:not(.big) .hl-row button{position:relative;z-index:2;align-self:end;margin:0!important;font-size:10px!important;padding:2px 7px!important;line-height:1.2;min-width:0}'+
      '.hlw.col:not(.big) .hl-lv{grid-area:1/1/2/2;justify-self:start}.hlw.col:not(.big) .hl-drg{grid-area:1/3/2/4;justify-self:end}'+
      '.hlw.col:not(.big) .hl-clr{grid-area:1/3/2/4;justify-self:end;align-self:end;margin-bottom:21px!important;padding:2px 6px!important}'+
      // proposal 4: the list and its sub pages
      // a sub page starts right under the top bar: no empty space above the first piece, no second copy of the page title
      'html[data-v=h-hubs][data-hs]:not([data-hs=list]):not([data-hs="*"]) #hubRows .hubcards>.set-top{display:none}'+
      'html[data-v=h-hubs][data-hs]:not([data-hs=list]):not([data-hs="*"]) #hubRows .hubcards{margin-top:0!important}'+
      'html[data-v=h-hubs][data-hs]:not([data-hs=list]):not([data-hs="*"]) .hs-first{margin-top:0!important}'+
      '#hubSecList{display:none;margin:0 0 12px}html[data-v=h-hubs][data-hs=list] #hubSecList{display:block}'+
      'html[data-v=h-hubs][data-hs=list] #hubAdv,html[data-v=h-hubs][data-hs=list] #hubSlots{display:none!important}'+
      'html[data-v=h-hubs][data-hs]:not([data-hs=list]):not([data-hs="*"]) #hubCard{display:none!important}'+
      'html[data-v=h-hubs][data-hs]:not([data-hs=list]):not([data-hs="*"]):not([data-hs=hubs]) #hubSlots{display:none!important}'+
      'html[data-v=h-hubs] .hs-off{display:none!important}'+
      'html[data-v=h-hubs] #hubAdv.hs-bare{background:none!important;border:0!important;padding:0!important;box-shadow:none!important;margin:0!important;border-radius:0!important}'+
      'html[data-v=h-hubs] #hubAdv.hs-bare:before,html[data-v=h-hubs] #hubAdv.hs-bare:after{display:none!important}'+
      'html[data-v=h-hubs] #hubAdv.hs-bare #hubRows .set-row{margin-top:0}html[data-v=h-hubs] #hubAdv.hs-bare .lgbox{margin:0}html[data-v=h-hubs] #hubAdv.hs-bare .lgbox>.p2:first-child{margin-top:0}'+
      '#hubSecList .v2-grp:first-child{margin-top:4px}'+
      '#hubSecList .v2-li .li-sub{display:block;max-width:none;font-weight:500;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3}'+
      '#hubSecList .v2-li.ic-tile > svg.ic:first-child{width:19px;height:19px;padding:7px;margin-left:-4px;border-radius:11px;box-sizing:content-box;flex:none;color:var(--k)!important;background:color-mix(in srgb,var(--k) 15%,transparent);border:1px solid color-mix(in srgb,var(--k) 35%,transparent)}'+
      '#hubSecList .v2-li small.hs-val{color:#ffd84a;flex:none!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important;text-align:right}';
    (function(){var st=document.createElement('style');st.id='hs296css';st.textContent=HCSS;document.head.appendChild(st)})();

    // the rows: section key, group, icon, colour, title, line under the title, value (both read from the pieces themselves)
    function hT(e){return e?e.textContent.trim().replace(/\s+/g,' '):''}
    function hSelTx(lbl){var r=hRow(lbl),s=r&&r.querySelector('select');return s&&s.selectedIndex>=0?hT(s.options[s.selectedIndex]):''}
    function hRow(lbl){return [].filter.call(document.querySelectorAll('#lgBox label.hst-row'),function(x){return hT(x.querySelector('span')).indexOf(lbl)===0})[0]||null}
    function hFirst(e){if(!e) return '';var n=e.childNodes[0];return n?n.textContent.trim():hT(e)}
    function hChips(s){return [].map.call(document.querySelectorAll('#hubC'+s+' .hchg [aria-checked="true"]'),hT)}
    var HROWS=[
      ['Hub'],
      ['hubs','bt','#3b8fe0','Hubs on this model',function(){var sl=activeSlots();if(sl.length<2){var c=hChips(sl[0]||0);return 'Hub '+((sl[0]||0)+1)+(c[1]?' \u00b7 '+c[1]:'')+(c[0]?' \u00b7 '+c[0]:'')}
        return sl.map(function(s){var c=hChips(s);return 'Hub '+(s+1)+(c[1]?' \u00b7 '+c[1]:'')}).join(', ')},function(){return activeSlots().length+' of 3'}],
      ['health','act','#1D9E75','Hub health',function(){return 'Battery, signal, volts, temperature'},function(){var m=hT(document.querySelector('#lgBox .lg-hub .lg-st')).match(/\d+%/);return m?m[0]:''}],
      ['name','pencil','#9b6cf0','Name inside the hub',function(){return 'Other phones and LEGO apps show it'},function(){return hT(document.querySelector('#lgBox .p2rn .p2rnow'))}],
      ['addr','hash','#7c8698','Address & Hub ID',function(){return 'Find hub, which hub is which'},null],
      ['Motors'],
      ['cs','gauge','#EF9F27','Constant speed',function(){return hT(document.querySelector('#lgBox .p2cs .pxt .ti'))||'Holds its speed uphill and under load'},function(){return hFirst(document.querySelector('#lgBox .p2cs .seg2 .on'))}],
      ['guard','stop','#E24B4A','Stuck motor guard',function(){return 'Stops a motor that stalls'},function(){var g=document.querySelector('#p2Guard .seg2 .on');return g?(hFirst(g)+' '+hT(g.querySelector('small'))).trim():''}],
      ['stall','zap','#E24B4A','Stall protection',function(){return 'H4.0 and H6.0 hubs'},null],
      ['wheel','ruler','#7c8698','Wheel size & distance',function(){return hSelTx('Drive motor')||'Real km/h from the motor\u2019s turns'},function(){return hSelTx('Wheel size').replace(/ \(estimate km\/h\)/,'')}],
      ['sensor','circ','#3fe0a6','Colour & distance sensor',function(){return 'What the sensor does'},null],
      ['Button & safety'],
      ['btn','hand','#3fe0a6','Green hub button',function(){return 'What one press does'},function(){return hT(document.querySelector('#lgBox .p2job .jr.on b'))}],
      ['warn','tri','#EF9F27','When a hub warns',function(){return 'Low voltage, high current, weak signal'},function(){return hSelTx('When a hub warns')}],
      ['tip','tilt','#E24B4A','Tip-over stop',function(){var r=hRow('Tip-over'),t=r?hT(r.querySelector('span')):'';return /move/i.test(t)?'Move Hub tilt sensor':'Technic hub tilt sensor'},function(){return hSelTx('Tip-over')}],
      ['ds','nav','#5aa9ff','Drive straight',function(){return 'Technic hub gyro keeps the line'},function(){return hSelTx('Drive straight')}]
    ];
    var HS={sec:''},HLEGO=['health','cs','name','guard','wheel','sensor','btn','warn','tip','ds'],HCARD=['cs','name','btn','guard'];
    function hRowOf(k){return HROWS.filter(function(r){return r[0]===k})[0]}
    // which section each piece of the page belongs to
    function hKeyLg(e,cur){
      if(e.classList.contains('lg-hub')) return 'health';
      if(e.classList.contains('p2')){if(e.id==='p2Guard') return 'guard';if(e.querySelector('.p2cs')) return 'cs';if(e.querySelector('.p2rn')) return 'name';if(e.querySelector('.p2job')) return 'btn';return cur}
      if(e.classList.contains('hst-h')){var h=hT(e);return /^LEGO hubs/.test(h)?'health':/^Drive straight/.test(h)?'ds':/^Colour/.test(h)?'sensor':cur}
      if(e.tagName==='LABEL'&&e.classList.contains('hst-row')){var l=hT(e.querySelector('span'));
        return /^When a hub warns/.test(l)?'warn':/^Tip-over/.test(l)?'tip':/^Drive straight/.test(l)?'ds':/^(Wheel size|Drive motor)/.test(l)?'wheel':cur}
      var t=hT(e);if(/^Current is for the whole hub|^Battery, signal, motors and sensors/.test(t)) return 'health';
      return cur}
    function hTag(){var set=document.querySelector('#hubRows .hubcards'),lg=document.getElementById('lgBox');if(!set) return;
      [].forEach.call(document.querySelectorAll('#hubRows .hs-off'),function(e){e.classList.remove('hs-off')});
      [].forEach.call(document.querySelectorAll('#hubRows>*'),function(e){if(e!==set.closest('#hubRows>*')) e.setAttribute('data-hk','hubs')});
      [].forEach.call(set.children,function(e){var k=e.id==='hAddr'||e.id==='hubIdRow'?'addr':e.id==='hStallBox'?'stall':e.id==='lgBox'?'lego':'hubs';e.setAttribute('data-hk',k)});
      if(lg){var cur='health';[].forEach.call(lg.children,function(e){cur=hKeyLg(e,cur);e.setAttribute('data-hk',cur)})}
      var s=HS.sec,show=function(k){return s==='*'||k===s||(k==='lego'&&HLEGO.indexOf(s)>=0)};
      if(s&&s!=='*'){[].forEach.call(set.children,function(e){if(!show(e.getAttribute('data-hk'))) e.classList.add('hs-off')});
        [].forEach.call(document.querySelectorAll('#hubRows>[data-hk]'),function(e){if(!show(e.getAttribute('data-hk'))) e.classList.add('hs-off')});
        if(lg&&HLEGO.indexOf(s)>=0) [].forEach.call(lg.children,function(e){if(e.getAttribute('data-hk')!==s) e.classList.add('hs-off')})}
      var adv=document.getElementById('hubAdv');if(adv) adv.classList.toggle('hs-bare',HCARD.indexOf(s)>=0);
      [].forEach.call(document.querySelectorAll('#hubRows .hs-first'),function(e){e.classList.remove('hs-first')});
      if(s&&s!=='*'){var vis=function(e){return !e.hidden&&!e.classList.contains('hs-off')&&getComputedStyle(e).display!=='none'},first=function(p){var c=p?[].filter.call(p.children,vis)[0]:null;if(c) c.classList.add('hs-first');return c};
        first(set);if(lg&&HLEGO.indexOf(s)>=0) first(lg)}}
    // a section is offered when its pieces are on the page
    function hHas(k){var lg=document.getElementById('lgBox'),lgOn=!!(lg&&!lg.hidden&&lg.children.length);
      if(k==='hubs') return true;
      if(k==='addr'){var a=document.getElementById('hAddr'),i=document.getElementById('hubIdRow');return !!(a&&!a.hidden)||!!(i&&!i.hidden)}
      if(k==='stall'){var b=document.getElementById('hStallBox');return !!(b&&!b.hidden&&b.children.length)}
      return lgOn&&!!lg.querySelector('[data-hk="'+k+'"]')}
    function hList(){var w=document.getElementById('hubSecList');if(!w) return;hTag();var grp=null,html='',part='',any=false;
      HROWS.forEach(function(r){if(r.length===1){if(any) html+=part;grp=r[0];part='<div class="v2-grp">'+grp+'</div>';any=false;return}
        if(!hHas(r[0])) return;any=true;var sub='',val='';try{sub=r[4]()||''}catch(_){}try{val=r[5]?r[5]()||'':''}catch(_){}
        part+='<button type="button" class="v2-li ic-tile" data-hs="'+r[0]+'" style="--k:'+r[2]+'"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+HP[r[1]]+'</svg><span>'+p2E(r[3])+
          '<small class="li-sub">'+p2E(sub)+'</small></span>'+(val?'<small class="hs-val">'+p2E(val)+'</small>':'')+HCH+'</button>'});
      if(any) html+=part;if(w._h!==html){w._h=html;w.innerHTML=html}}
    var hRaf=0;function hSoon(){if(hRaf) return;hRaf=requestAnimationFrame(function(){hRaf=0;hTag();if(HS.sec===''&&V2.v==='h-hubs') hList()})}
    function hSec(k){k=k||'';HS.sec=k;document.documentElement.setAttribute('data-hs',k||'list');hTag();
      var t=document.getElementById('subTitle'),r=hRowOf(k);if(t&&V2.v==='h-hubs') t.textContent=r?r[3]:V2TITLE['h-hubs'];
      if(k==='') hList();
      if(k&&k!=='*'){var adv=document.getElementById('hubAdv');if(adv&&!adv.open) adv.open=true;if(HLEGO.indexOf(k)>=0&&window.mk6LgBox) window.mk6LgBox();
        setTimeout(function(){if(window.mk6NoteFold) window.mk6NoteFold()},80)}
      try{window.scrollTo(0,0)}catch(_){}}
    window.mk6HubSec=hSec;
    // open the section that holds a piece (search, safety score, Hub name)
    window.mk6HubReveal=function(el){if(!el||V2.v!=='h-hubs') return;if(el.closest('#hubCard')){if(HS.sec!==''&&HS.sec!=='*') hSec('');return}
      if(el.closest('#hubSlots')){hSec('hubs');return}if(!el.closest('#hubAdv')) return;hTag();
      var t=el.closest('[data-hk]'),k=t?t.getAttribute('data-hk'):'*';if(k==='lego') k='*';if(HS.sec!==k) hSec(k)};
    (function(){var sh=document.getElementById('hubCard'),w=document.createElement('div');w.id='hubSecList';w.setAttribute('role','list');
      if(sh&&sh.parentNode) sh.parentNode.insertBefore(w,sh.nextSibling);
      w.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-hs]');if(!b) return;feedback('tap');hSec(b.getAttribute('data-hs'))});
      document.documentElement.setAttribute('data-hs','list');
      var mo=new MutationObserver(hSoon),set=document.querySelector('#hubRows .hubcards'),lg=document.getElementById('lgBox'),rows=document.getElementById('hubRows');
      [rows,set,lg].forEach(function(e){if(e) mo.observe(e,{childList:true})});
      ['hAddr','hStallBox','hubIdRow','lgBox'].forEach(function(id){var e=document.getElementById(id);if(e) mo.observe(e,{attributes:true,attributeFilter:['hidden']})});
      var hc=document.getElementById('hubRows');if(hc) mo.observe(hc,{subtree:true,attributes:true,attributeFilter:['aria-checked']});
      // Back on a sub page goes to the list, not out of Hubs & names
      document.addEventListener('click',function(e){if(!(e.target.closest&&e.target.closest('#subBack'))) return;
        if(V2.v==='h-hubs'&&HS.sec&&HS.sec!=='*'){e.stopImmediatePropagation();e.preventDefault();feedback('tap');hSec('')}},true);
      var ob=window.mk6Back;window.mk6Back=function(){if(V2.v==='h-hubs'&&HS.sec&&HS.sec!=='*'){if(window.mk6WinClose&&window.mk6WinClose()) return true;hSec('');return true}return ob?ob.apply(this,arguments):false};
      setInterval(function(){if(V2.v==='h-hubs'&&HS.sec==='') hList()},1500)})();
  })();

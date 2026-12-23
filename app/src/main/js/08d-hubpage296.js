  // ---- Build 296/297 (Azim, Dec 18): the Hubs & names page.
  // "Window bertindih, jarakkan" + "Buat semua": cards that touched get a gap, the overlap fixes of proposal 1, and the
  // landscape Tilt meter's title no longer under its buttons. Build 297: "Buang sub-menu, revert kepada list sebelum ini":
  // the 296 list with sub pages is gone and Hubs & names is one long page again, as in 295.
  (function(){
    var HCSS=
      // build 298 (Azim's video, Dec 18: "Full of bug!"): on his phone the Hubs & names page was wider than the screen, so the
      // right side of every box was cut off (the (i), Find hub, Not connected, the lists). A grid column grew to the widest line
      // that could not wrap (a hub's MAC address, "Not connected" in the phone's own wider mono font). Now a column never grows past
      // its box and those lines wrap or shorten instead.
      '.set-row{grid-template-columns:minmax(0,1fr)}.set-row>*{min-width:0}#hubAdv,.hubcards,.lgbox,#hAddr,.hstall{min-width:0;max-width:100%}'+
      '.hubcards{overflow-wrap:anywhere}.hrow{flex-wrap:wrap}.hrow>span{min-width:0;flex:1 1 150px}.hrow>.btn{flex:none;margin-left:auto}'+
      '.lg-top{flex-wrap:wrap;row-gap:2px}.lg-top b{flex:1 1 auto}.lg-st{margin-left:auto}'+
      '.p2 .kvr{grid-template-columns:repeat(3,minmax(0,1fr))}.p2 .kv span,.p2 .kv b{overflow:hidden;text-overflow:ellipsis}'+
      '.hubc-s select,.hubcards select,.hubcards .txt{min-width:0;max-width:100%}'+
      '.lg-vi{grid-template-columns:repeat(3,minmax(0,1fr))}.lg-vi span,.lg-vi b{overflow:hidden;text-overflow:ellipsis}'+
      // build 297: the red HUB LINK LOST bar sits above the tab bar, not under it
      'html[data-v]:not(.dash) #lostBanner{bottom:calc(var(--nav-h,68px) + 32px + env(safe-area-inset-bottom,0px));z-index:95}html.lost-on .hint1{display:none!important}'+
      // cards that touched: a clear gap between the stacked pro cards in the LEGO hubs box
      '.lgbox>.p2{margin:14px 0}.lgbox>.p2+.p2{margin-top:16px}'+
      // proposal 1: the (i)/x sits beside its own note, a long label goes above a full-width list, + and its hint stay on Home,
      // room under the last row for the tab bar
      'html[data-v=h-hubs] #scrHome .nf-row{align-items:flex-start;margin-top:10px}html[data-v=h-hubs] #scrHome .nf-row>.nf{margin-top:0!important;margin-bottom:0!important}'+
      'html[data-v=h-hubs] #scrHome .nf-i{width:28px!important;height:28px!important;margin:0 -4px 0 0!important;padding:0!important}'+
      'html[data-v=h-hubs] #scrHome .hst-row{flex-direction:column;align-items:stretch!important;gap:6px!important;margin:12px 0 6px!important}'+
      'html[data-v=h-hubs] #scrHome .hst-row>span{font-weight:700}html[data-v=h-hubs] #scrHome .hst-row select{max-width:none!important;width:100%}'+
      // build 321: the + stays in the tab bar here too, as on every other page (Azim: it vanished on Hubs & names)
      'html[data-v=h-hubs] .hint1{display:none!important}html[data-v=h-hubs] #scrHome{padding-bottom:84px!important}'+
      // the Tilt meter in a narrow column (landscape dashboard): Level and Ring sit in a row under the readings, not over the title
      // the round level keeps its size: Level sits in the empty bottom left corner beside the dial, Ring (and the clear cross) in the bottom right
      '.hlw.col:not(.big){display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto auto auto;gap:0 2px;align-items:stretch;justify-items:stretch}'+
      '.hlw.col:not(.big)>svg{grid-area:1/1/2/4;justify-self:center;align-self:stretch;height:100%;width:auto;max-width:100%;min-height:0}'+
      '.hlw.col:not(.big) .hl-info,.hlw.col:not(.big) .hl-row{display:contents}'+
      '.hlw.col:not(.big) .hl-chip{grid-area:2/1/3/4;justify-self:center}.hlw.col:not(.big) .hl-kvs{grid-area:3/1/4/4;margin-top:2px}.hlw.col:not(.big) .hl-info>small{grid-area:4/1/5/4}'+
      '.hlw.col:not(.big) .hl-row button{position:relative;z-index:2;align-self:end;margin:0!important;font-size:10px!important;padding:2px 7px!important;line-height:1.2;min-width:0}'+
      '.hlw.col:not(.big) .hl-lv{grid-area:1/1/2/2;justify-self:start}.hlw.col:not(.big) .hl-drg{grid-area:1/3/2/4;justify-self:end}'+
      // build 338 (Azim's photo): the clear cross sat on Ring, because the button rule's margin:0 won over its own margin; now it sits above Ring
      '.hlw.col:not(.big) .hl-row .hl-clr{grid-area:1/3/2/4;justify-self:end;align-self:end;margin-bottom:21px!important;padding:2px 6px!important}';
    (function(){var st=document.createElement('style');st.id='hs296css';st.textContent=HCSS;document.head.appendChild(st)})();
  })();

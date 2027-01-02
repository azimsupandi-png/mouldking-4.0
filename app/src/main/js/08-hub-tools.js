  // ---- Hub link diagnostics (numbers from the native Bluetooth side) ----
  var V2ERR={1:'data too large',2:'too many advertisers',3:'already started',4:'internal Bluetooth error',5:'not supported by this phone'};
  var v2DiagT=0,v2DiagRows=[];
  function v2Dur(ms){if(!(ms>=0)) return '—';var s=Math.round(ms/1000);if(s<60) return s+' s';var m=Math.floor(s/60);if(m<60) return m+' min '+(s%60)+' s';return Math.floor(m/60)+' h '+(m%60)+' min'}
  function v2DiagData(){
    var d={};try{d=NB&&NB.stats?JSON.parse(NB.stats()||'{}'):{}}catch(_){d={}}
    var M={off:'Off',connecting:'Connecting',single:'1 hub',parallel:'Several hubs at once',rotate:'Several hubs, taking turns'};
    var rows=[];
    rows.push(['Link',S.connected?(RH()?hubOnTx():'Practice'):'Not connected',S.connected?'ok':'bad']);
    rows.push(['Bluetooth',S.bt===false?'Off':'On',S.bt===false?'bad':'ok']);
    if(NB&&NB.stats){
      rows.push(['Send mode',M[d.mode]||'—','']);
      rows.push(['Connected for',d.mode&&d.mode!=='off'?v2Dur(d.up):'—','']);
      rows.push(['Frames from the app',String(d.frames||0),'']);
      rows.push(['Sent by Bluetooth',String(d.ok||0),'']);
      var f=d.fail||0;rows.push(['Bluetooth errors',String(f),f?'bad':'ok']);
      if(f&&d.err) rows.push(['Last error',(V2ERR[d.err]||('code '+d.err)),'bad']);
      if(f&&d.errAgo>=0) rows.push(['Error time',v2Dur(d.errAgo)+' ago','']);
      rows.push(['Safety stops (app paused)',String(d.watchdog||0),d.watchdog?'warn':'']);
      rows.push(['Last frame',d.lastFrameAgo>=0?v2Dur(d.lastFrameAgo)+' ago':'—','']);
      if(d.tx!=null) rows.push(['Transmit power',d.tx+' dBm','']);
    }else rows.push(['Native data','Only in the Android app','']);
    rows.push(['Update rate',(1000/(window.mk6Rate?mk6Rate():50)).toFixed(0)+' per second','']);
    rows.push(['Hubs on this model',String(activeSlots().length),'']);
    return rows;
  }
  // ---- Live link centre: send rate for the last 60 s, one ring per hub, early warning ----
  // an H-hub tells which ports have a smart motor: those ports with no part set get Motor M
  function autoSmart(d){
    if(!Array.isArray(d.smart)) return;
    var sl=linkSlots(),found=[];
    sl.forEach(function(s,h){
      var row=d.smart[h];if(!isHall(s)||!Array.isArray(row)) return;
      row.forEach(function(v,p){
        // build 280: LEGO hubs name each motor exactly (lgFill), so only the H-hubs get Motor M here
        var i=s*PER+p;if(v!==1||isLego(s)||!isActive(i)||C.pf[i]) return;
        C.pf[i]='m';found.push('Hub '+(s+1)+' '+L[p])});
    });
    if(found.length){save();syncAll();toast('Smart motor found on '+found.join(', ')+'. Set to Motor M.',5000)}
  }
  var LK={h:[],hb:[],last:null,t:0,lvl:'',msg:''};
  function lkSample(force){
    var now=Date.now();if(!force&&now-LK.t<1000) return;
    var dt=LK.t?Math.max(.25,(now-LK.t)/1000):1;LK.t=now;
    var d=null;try{d=NB&&NB.stats?JSON.parse(NB.stats()||'{}'):null}catch(_){d=null}
    if(d&&S.connected) autoSmart(d);
    if(d&&S.connected&&window.mk6HallSmart) window.mk6HallSmart(d.smart);
    var on=!!(d&&S.connected&&d.mode&&d.mode!=='off'), p=LK.last, r=0, rb=0, fd=0;
    if(on&&p&&p.mode===d.mode){r=Math.max(0,((d.frames||0)-(p.frames||0))/dt);rb=Math.max(0,((d.ok||0)-(p.ok||0))/dt);fd=Math.max(0,(d.fail||0)-(p.fail||0))}
    LK.last=on?d:null;
    LK.h.push(r);LK.hb.push(rb);if(LK.h.length>60){LK.h.shift();LK.hb.shift()}
    var lvl='',msg='';
    if(on){
      var dead=(d.alive||[]).map(function(a,i){return a?-1:i}).filter(function(i){return i>=0});
      lvl='ok';msg='Link is steady.';
      if(d.mode==='connecting'){lvl='warn';msg='Connecting to the hubs…'}
      else if(fd){lvl='bad';msg='Bluetooth errors just now ('+fd+'). Hold the phone closer to the model.'}
      else if(dead.length){lvl='bad';msg='Hub M'+dead.map(function(i){return ((d.mods||[])[i]||0)+1}).join(', M')+' is not being sent to.'}
      else if(d.lastFrameAgo>1400){lvl='warn';msg='Send rate dropped: no new frame for '+v2Dur(d.lastFrameAgo)+'. Keep the app open and the screen on.'}
      else if(d.mode==='rotate'){lvl='warn';msg='Hubs take turns, so each hub gets news about every '+(d.lat||0)+' ms.'}
    }
    // build 280: a hub that reports a weak signal (LEGO, H4.0 / H6.0) warns before the link drops
    var wk=lgWeakMsg();if(on&&wk&&lvl==='ok'){lvl='warn';msg=wk}
    if(lvl==='bad'&&LK.lvl!=='bad'&&window.mk6PadEv) window.mk6PadEv('weak');
    LK.lvl=lvl;LK.msg=msg;LK.d=d;LK.r=r;
    var chip=$('#lkChip');if(chip){chip.hidden=!lvl;if(lvl){v2T(chip,lvl==='ok'?'Steady':lvl==='warn'?'Check':'Problem');if(chip.className!=='lk-chip '+lvl) chip.className='lk-chip '+lvl}}
    lkPaint();
  }
  function lkPaint(){
    var dg=$('#hubDiag');if(!dg||!dg.open) return;
    var d=LK.d||{}, has=!!(NB&&NB.stats), M={off:'Off',connecting:'Connecting',single:'1 hub',parallel:'At once',rotate:'Taking turns'};
    v2T($('#lkRate'),has?String(Math.round(LK.r||0)):'—');
    v2T($('#lkMode'),has?(M[d.mode]||'Off'):'Android app only');
    var mx=Math.max(10,Math.max.apply(null,LK.h.concat(LK.hb))*1.15);
    function path(a){var n=a.length;if(!n) return '';var o='';for(var i=0;i<n;i++){var x=(120*(60-n+i)/59).toFixed(1),y=(31-a[i]/mx*29).toFixed(1);o+=(i?'L':'M')+x+' '+y}return o}
    var sp=$('#lkSpark');if(sp){sp.querySelector('.lk-a').setAttribute('d',path(LK.h));sp.querySelector('.lk-b').setAttribute('d',path(LK.hb))}
    var hb=$('#lkHubs');if(hb){
      var mods=LK.lvl?(d.mods||[]):[], key=mods.join()+'|'+(d.alive||[]).join()+'|'+d.lat+'|'+LK.lvl;
      if(hb._k!==key){hb._k=key;hb.innerHTML='';
        mods.forEach(function(m,i){var al=d.alive?d.alive[i]:1, cl=!al?'bad':d.mode==='rotate'||d.mode==='connecting'?'warn':'ok';
          var w=document.createElement('div');w.className='lk-hub';
          w.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="bg" cx="18" cy="18" r="14"/><circle class="'+cl+'" cx="18" cy="18" r="14" stroke-dasharray="'+(al?'88 0':'10 6')+'" transform="rotate(-90 18 18)"/></svg><span><b></b><small></small></span>';
          w.querySelector('b').textContent='M'+(m+1);w.querySelector('small').textContent=al?('~'+(d.lat||0)+' ms'):'off air';
          w.setAttribute('aria-label','Hub M'+(m+1)+(al?', on air, about '+(d.lat||0)+' ms':', not on air'));hb.appendChild(w)});
      }
    }
    var ms=$('#lkMsg');if(ms){v2T(ms,LK.msg||(has?'Not connected.':'Live data is shown in the Android app.'));var c='lk-msg '+(LK.lvl||'');if(ms.className!==c) ms.className=c}
  }
  function v2Diag(force){
    var dg=$('#hubDiag');if(!dg||!dg.open||V2.v!=='h-diag') return;
    var now=Date.now();if(!force&&now-v2DiagT<1000) return;v2DiagT=now;
    var rows=v2DiagData(),dl=$('#diagList');
    if(v2DiagRows.length!==rows.length){dl.innerHTML='';v2DiagRows=rows.map(function(){var t=document.createElement('dt'),v=document.createElement('dd');dl.appendChild(t);dl.appendChild(v);return [t,v]})}
    rows.forEach(function(r,i){v2T(v2DiagRows[i][0],r[0]);v2T(v2DiagRows[i][1],r[1]);if(v2DiagRows[i][1].className!==r[2]) v2DiagRows[i][1].className=r[2]});
    v2T($('#dgAll summary'),'All '+rows.length+' readings');
    var d={};try{d=NB&&NB.stats?JSON.parse(NB.stats()||'{}'):{}}catch(_){d={}}
    var M={off:'Off',connecting:'Connecting',single:'1 hub',parallel:'At once',rotate:'Taking turns'};
    function tile(k,cls,b,e){var t=document.querySelector('#dgStat [data-k="'+k+'"]');if(!t) return;var c='dg-s '+cls;if(t.className!==c) t.className=c;v2T(t.querySelector('b'),b);v2T(t.querySelector('em'),e)}
    var on=!!S.connected,f=d.fail||0,has=!!(NB&&NB.stats);
    tile('a',on?'ok':'bad',on?(RH()?'On':'Practice'):'Off',on&&has&&d.mode&&d.mode!=='off'?v2Dur(d.up):S.bt===false?'Bluetooth off':'No link');
    tile('b',!has?'':f?'warn':'ok',has?String(f):'—',has?(f&&d.errAgo>=0?v2Dur(d.errAgo)+' ago':'None'):'Android only');
    tile('c','',String(activeSlots().length),has?(M[d.mode]||'—'):'on this model');
  }
  (function(){var dg=$('#hubDiag');if(dg) dg.addEventListener('toggle',function(){v2DiagRows=[];v2Diag(true);var hb=$('#lkHubs');if(hb) hb._k='';lkPaint()})})();
  function v2Copy(t,okMsg){
    var ok=false;try{var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}catch(_){}
    if(!ok&&navigator.clipboard){navigator.clipboard.writeText(t).then(function(){toast(okMsg)},function(){toast('Could not copy.')});return}
    toast(ok?okMsg:'Could not copy.');
  }
  function v2LogText(){var t='';try{t=NB&&NB.log?String(NB.log()||''):''}catch(_){}return t}
  function v2Report(){var t='MK6 Console diagnostics\n'+v2DiagData().map(function(r){return r[0]+': '+r[1]}).join('\n')+'\nApp: '+navigator.userAgent.replace(/.*(Android [0-9.]+).*?(Chrome\/[0-9]+).*/,'$1 · $2');
    var lg=v2LogText();if(lg) t+='\n\nConnection log:\n'+lg;var er=mk6ErrText();if(er) t+='\n\nError log:\n'+er;return t}
  // build 228: Share report sends the same text with WhatsApp, e-mail and so on
  v2Click('#diagShare',function(){var t=v2Report();
    if(NB&&NB.shareFile){try{NB.shareFile('mk6-report.txt',t,'Share report');return}catch(_){}}
    if(navigator.share){navigator.share({title:'MK6 Console report',text:t}).catch(function(){});return}
    v2Copy(t,'Sharing is not available here, so the report was copied.')});
  v2Click('#diagCopy',function(){
    var t='MK6 Console diagnostics\n'+v2DiagData().map(function(r){return r[0]+': '+r[1]}).join('\n')+'\nApp: '+navigator.userAgent.replace(/.*(Android [0-9.]+).*?(Chrome\/[0-9]+).*/,'$1 · $2');
    var lg=v2LogText();if(lg) t+='\n\nConnection log:\n'+lg;var er=mk6ErrText();if(er) t+='\n\nError log:\n'+er;
    v2Copy(t,'Report copied.');
  });
  // ---- Connection log: shows the newest lines while its box is open ----
  var v2LogTimer=0;
  function v2LogPaint(){
    var pre=$('#connLog');if(!pre) return;
    var t=v2LogText();
    if(!(NB&&NB.log)) t='The connection log is only in the Android app.';
    else if(!t) t='Nothing yet. Tap Connect on Home and the steps appear here.';
    if(pre._t!==t){pre._t=t;pre.textContent=t;pre.scrollTop=pre.scrollHeight}
  }
  (function(){var b=$('#logBox');if(!b) return;b.addEventListener('toggle',function(){
    clearInterval(v2LogTimer);if(b.open){v2LogPaint();v2LogTimer=setInterval(v2LogPaint,1000)}})})();
  // ---- Error log ----
  function errRel(t){var m=/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(t||''));if(!m) return '';var d=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime(),mn=Math.floor((Date.now()-d)/60000);
    if(mn<0||mn>=24*60) return '';return (mn<1?'just now':mn<60?mn+' min ago':Math.floor(mn/60)+' h ago')+' · '}
  function v2ErrCards(){var bx=$('#errCards');if(!bx) return;var k=ERRLOG.length+':'+(ERRLOG.length?ERRLOG[ERRLOG.length-1].t+ERRLOG[ERRLOG.length-1].n:'')+':'+Math.floor(Date.now()/60000);if(bx._k===k) return;bx._k=k;bx.innerHTML='';
    if(!ERRLOG.length){var e=document.createElement('p');e.className='err-ok';e.textContent='No errors. Good.';bx.appendChild(e);return}
    var td=new Date(),pad=function(n){return (n<10?'0':'')+n},ds=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())},T=ds(td),Y=ds(new Date(td.getTime()-864e5)),last='';
    ERRLOG.slice().reverse().forEach(function(x){var day=String(x.t||'').slice(0,10),lab=day===T?'Today':day===Y?'Yesterday':day;
      if(lab!==last){last=lab;var h=document.createElement('small');h.className='err-day';h.textContent=lab;bx.appendChild(h)}
      var c=document.createElement('div');c.className='err-card'+(/bluetooth|hub|link|gatt/i.test(x.w)?' err-r':'');c.innerHTML='<span class="err-i" aria-hidden="true">!</span><span class="err-t"><b></b> · <span></span><small></small></span>';
      c.querySelector('b').textContent=mk6ErrWhere(x);c.querySelector('.err-t > span').textContent=mk6ErrMsg(x);c.querySelector('small').textContent=errRel(x.t)+String(x.t||'').slice(11,16)+(x.n>1?' · ×'+x.n:'');bx.appendChild(c)})}
  function v2ErrPaint(){v2ErrCards();var pre=$('#errLog');if(!pre) return;var t=mk6ErrText()||tr2('No errors. Good.');if(pre._t!==t){pre._t=t;pre.textContent=t;pre.scrollTop=pre.scrollHeight}
    var sm=$('#errBox summary small');if(sm&&sm.textContent!==(ERRLOG.length?String(ERRLOG.length):'')) sm.textContent=ERRLOG.length?String(ERRLOG.length):''}
  (function(){var b=$('#errBox');if(!b) return;var tm=0;b.addEventListener('toggle',function(){clearInterval(tm);if(b.open){v2ErrPaint();tm=setInterval(v2ErrPaint,1000)}});
    // build 164: at start only the count; the text (and its scroll, which forces a full layout) waits until the box opens
    var sm=$('#errBox summary small');if(sm) sm.textContent=ERRLOG.length?String(ERRLOG.length):''})();
  // build 372: Copy errors starts with what a repair needs to know of the phone, and says of each error where in the code it was
  function v2ErrHead(){var p=store.prefs||{};return 'MK6 Console build '+window.mk6Build+' \u00b7 '+navigator.userAgent.replace(/.*(Android [0-9.]+).*?(Chrome\/[0-9]+).*/,'$1 \u00b7 $2')+' \u00b7 screen '+innerWidth+'\u00d7'+innerHeight+' \u00b7 text '+(p.fs||100)+'% \u00b7 '+(document.documentElement.getAttribute('data-ui')||'dark')+' \u00b7 animations '+(p.anim||'on')}
  v2Click('#errCopy',function(){var t=mk6ErrText();if(!t){toast('No errors to copy.');return}v2Copy(v2ErrHead()+'\n\n'+t,'Errors copied.')});
  v2Click('#errClear',function(){ERRLOG.length=0;try{localStorage.removeItem('mk6err')}catch(_){}v2ErrPaint();toast('Error log cleared.')});
  v2Click('#logCopy',function(){var t=v2LogText();if(!t){toast('The log is empty.');return}v2Copy(t,'Log copied.')});
  v2Click('#logClear',function(){try{NB&&NB.clearLog&&NB.clearLog()}catch(_){}var p=$('#connLog');if(p) p._t='';v2LogPaint()});
  // ---- H4.0 / H6.0 hubs: choose the hub by its Bluetooth address ----
  var hFindSlot=-1,hFindTimer=0;
  // build 268 (from Open Crown, MIT): stall protection per H-hub. Off is recommended: the hub's protection cut PF motors
  // so they jerked. Don't change sends nothing, so the hub keeps what it remembers. Older models keep their single switch.
  var HSTV=[['off','Off (recommended)'],['on','On'],['keep','Don\u2019t change']];
  function hStallPaint(){var bx=$('#hStallBox');if(!bx) return;var sl=activeSlots().filter(function(s){return isHH(s)});
    bx.hidden=!sl.length;if(!sl.length){bx.innerHTML='';bx._k='';return}
    var key=sl.map(function(s){return s+':'+C.hubT[s]+':'+((C.hst&&C.hst[s])||'off')}).join();if(bx._k===key) return;bx._k=key;
    bx.innerHTML='<p class="hst-h">Stall protection (H4.0 / H6.0 hubs)</p>';
    sl.forEach(function(s){var row=document.createElement('label');row.className='hst-row';
      row.innerHTML='<span></span><select></select>';row.querySelector('span').textContent='Hub '+(s+1)+' \u00b7 H'+(C.hubT[s]-10)+'.0';
      var se=row.querySelector('select');se.setAttribute('aria-label','Stall protection, hub '+(s+1));
      HSTV.forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=o[1];se.appendChild(op)});
      se.value=(C.hst&&C.hst[s])||'off';
      se.addEventListener('change',function(){if(!Array.isArray(C.hst)) C.hst=['off','off','off','off','off','off'];C.hst[s]=se.value;bx._k='';save();if(S.connected) sendHallCfg();
        toast(se.value==='keep'?'Hub '+(s+1)+': stall protection is left as the hub has it.':'Hub '+(s+1)+': stall protection '+se.value+'.')});
      bx.appendChild(row)});
    var n=document.createElement('p');n.className='note';n.textContent='Off is recommended: the protection can cut PF motors so they jerk. Don\u2019t change sends nothing, so the hub keeps its own setting.';bx.appendChild(n)}
  // build 260: hub ID (7B A7 or AE 18) for the MK 6.0 / 4.0 hubs of this model; a hub already paired keeps the old one until it reconnects
  var hid=$('#hubIdSel');if(hid){hid.addEventListener('change',function(){C.hubId=hid.value==='ae18'?'ae18':'7ba7';save();
    var nm=C.hubId==='ae18'?'AE 18':'7B A7';toast(S.connected?'Hub ID '+nm+'. Disconnect and connect again to use it.':'Hub ID '+nm+'. It is used the next time you connect.',5000)})}
  window.hAddrPaint=function(){
    hStallPaint();lgBoxPaint();
    var hi0=$('#hubIdSel');if(hi0) hi0.value=C.hubId==='ae18'?'ae18':'7ba7';
    if(window.mk6HubChips) window.mk6HubChips();
    // only MK 6.0 / 4.0 hubs use the ID (not the H-hubs, the older on/off boxes or the MK5.0 tank module)
    var hr=$('#hubIdRow');if(hr) hr.hidden=!C.hubs.some(function(m,s){return m>=0&&!isHall(s)&&!isOnOff(s)&&!(typeof isMk5==='function'&&isMk5(s))});
    var box=$('#hAddr');if(!box) return;box.textContent='';
    var any=false;
    HSLOTS.forEach(function(s){
      if(!(C.hubs[s]>=0&&isHall(s))) return;any=true;
      var row=document.createElement('div');row.className='hrow';
      var t=document.createElement('span');var a=hubAddr(s);
      t.textContent='Hub '+(s+1)+' · '+(a?((C.hubA[s].n||'hub')+' '+a):'no hub chosen');row.appendChild(t);
      var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=hFindSlot===s?'Stop':'Find hub';
      b.addEventListener('click',function(){hFind(s)});row.appendChild(b);box.appendChild(row)});
    var ul=document.createElement('ul');ul.id='hFindList';ul.className='v2-ins';box.appendChild(ul);
    box.hidden=!any;hFindPaint();
  };
  // build 260: paint once now, so a saved hub ID shows before Settings is first opened
  try{window.hAddrPaint()}catch(_){}
  function hFindPaint(){
    var ul=$('#hFindList');if(!ul) return;ul.textContent='';
    if(hFindSlot<0) return;
    var d={list:[]};try{d=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d}catch(_){}
    var hubs=(d.list||[]).filter(function(r){return scanHubType(r)>0});
    if(!hubs.length){var e=document.createElement('li');e.textContent=d.scanning?'Looking for hubs. Switch the hub on (press a LEGO hub\u2019s button so its light blinks) and hold the phone close.':'No H4.0 / H6.0, LEGO or Mi Robot Builder hub found. Switch it on, close the Mould King, LEGO or Mi app and try again.';ul.appendChild(e)}
    hubs.forEach(function(r){var li=document.createElement('li');li.className='hub';li.tabIndex=0;li.setAttribute('role','button');
      var ty=scanHubType(r),nm=r.n||hubTypeName(ty);
      var b=document.createElement('b');b.textContent=nm+' · '+r.a;li.appendChild(b);
      var sm=document.createElement('small');sm.textContent=(ty>=22?hubTypeName(ty)+' · ':'')+r.r+' dBm · tap to use for hub '+(hFindSlot+1);li.appendChild(sm);
      var pick=function(){var s=hFindSlot;C.hubA[s]={a:String(r.a).toUpperCase(),n:nm};
        var ports=ty;if(C.hubT[s]!==ports){C.hubT[s]=ports;onHubChange(s,C.hubs[s],ports)}
        hFindStop();save();window.hAddrPaint();syncAll();toast('Hub '+(s+1)+': '+nm)};
      li.addEventListener('click',pick);li.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});ul.appendChild(li)});
  }
  function hFindStop(){hFindSlot=-1;clearInterval(hFindTimer);try{NB&&NB.scanStop&&NB.scanStop()}catch(_){}}
  function hFind(s){
    if(hFindSlot===s){hFindStop();window.hAddrPaint();return}
    if(!(NB&&NB.scanStart)){toast('Finding a hub works in the Android app.');return}
    hFindSlot=s;try{NB.scanStart()}catch(_){}
    clearInterval(hFindTimer);hFindTimer=setInterval(function(){if(hFindSlot<0) return;hFindPaint();var d={};try{d=JSON.parse(NB.scanResults()||'{}')}catch(_){}if(!d.scanning){hFindStop();window.hAddrPaint()}},1000);
    window.hAddrPaint();
  }
  // ---- Connect sheet (Home › Connect): set up to three hubs (type and module), find H4.0 / H6.0 hubs, then connect ----
  var HTYPES=[[6,'MK 6.0'],[4,'MK 4.0'],[40,'MK 4.0 on/off'],[5,'MK 5.0 tank'],[14,'H4.0 (direct)'],[16,'H6.0 (direct)'],[24,'LEGO Control+'],[22,'LEGO PoweredUp'],[25,'LEGO Move Hub'],[30,'Mi Robot Builder'],[31,'Mi Builder C1']];
  window.mk6HubSheet=function(){if(!document.getElementById('wizSheet')) wizOpen()};
  function wizOpen(){
    var old=document.getElementById('wizSheet');if(old) old.remove();
    var ov=document.createElement('div');ov.id='wizSheet';ov.className='gedit';
    var bx=document.createElement('div');bx.className='gbox wn';bx.setAttribute('role','dialog');bx.setAttribute('aria-modal','true');ov.appendChild(bx);
    var timer=0;
    function mk(tag,txt,cls){var e=document.createElement(tag);if(txt!=null) e.textContent=tr2(txt);if(cls) e.className=cls;return e}
    function stopScan(){if(timer){clearInterval(timer);timer=0}try{NB&&NB.scanStop&&NB.scanStop()}catch(_){}}
    function done(){stopScan();ov.remove()}
    function btn(t,f,pri){var b=mk('button',t,'btn'+(pri?' pri':''));b.type='button';if(pri) b.setAttribute('aria-pressed','true');b.addEventListener('click',f);return b}
    bx.appendChild(mk('h3','Connect hubs'));
    bx.appendChild(mk('p','Turn the hubs on and hold them near the phone. Pick each hub’s type and module (M1, M2 or M3, chosen with the hub’s button), then tap Connect.','wn-sub'));
    var rows=mk('div',null,'wz-rows');bx.appendChild(rows);
    function paintRows(){
      rows.textContent='';
      HSLOTS.forEach(function(s){
        // build 260: rows for hubs 4-6 show once the hub before them is in use
        if(s>2&&C.hubs[s]<0&&C.hubs[s-1]<0) return;
        var r=mk('div',null,'wz-row'),lb=document.createElement('b');lb.textContent='Hub '+(s+1);r.appendChild(lb);
        var sm=document.createElement('select');sm.setAttribute('aria-label','Hub '+(s+1)+' module');
        (s?[[-1,'Off']]:[]).concat([[0,'M1'],[1,'M2'],[2,'M3']]).forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=tr2(o[1]);sm.appendChild(op)});
        sm.value=String(C.hubs[s]);
        var st=document.createElement('select');st.setAttribute('aria-label','Hub '+(s+1)+' type');
        HTYPES.forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=o[1];st.appendChild(op)});
        st.value=String(C.hubT[s]);st.disabled=C.hubs[s]<0;
        sm.addEventListener('change',function(){onHubChange(s,+sm.value);paintRows()});
        st.addEventListener('change',function(){onHubChange(s,C.hubs[s],+st.value);paintRows()});
        r.appendChild(sm);r.appendChild(st);
        if(C.hubs[s]>=0&&isHall(s)){var a=hubAddr(s),n=mk('small',null,'wz-addr');n.textContent=a?((C.hubA[s].n||'hub')+' · '+a):tr2('Not found yet: tap Find hubs');if(!a) n.classList.add('warn');r.appendChild(n)}
        rows.appendChild(r)});
      cb.disabled=!hubsReadyQuiet();
    }
    function hubsReadyQuiet(){return activeSlots().every(function(s){return !isHall(s)||!!hubAddr(s)})}
    var ul=mk('ul',null,'v2-ins');ul.hidden=true;
    var sb=btn('Find hubs (LEGO, Mi, H4.0, H6.0)',scan);
    bx.appendChild(sb);bx.appendChild(ul);
    // a found H hub goes to the H hub row still waiting for an address, else to a free row
    // build 335 (Azim's check of 333): a hub already in a row stays there, and with every row taken the sheet asks which
    // row it replaces (it used to go to Hub 1 without a word, even when it was already Hub 2)
    function slotFor(a){
      var h=HSLOTS.filter(function(k){return C.hubs[k]>=0&&hubAddr(k)===a})[0];if(h!=null) return {s:h,same:true};
      var s=activeSlots().filter(function(k){return isHall(k)&&!hubAddr(k)})[0];if(s!=null) return {s:s};
      for(var k=1;k<HMAX;k++) if(C.hubs[k]<0) return {s:k};return null;
    }
    function useRow(s,a,nm,ty){C.hubA[s]={a:a,n:nm};onHubChange(s,C.hubs[s]>=0?C.hubs[s]:0,ty);paintRows();toast('Hub '+(s+1)+': '+nm)}
    function askRow(a,nm,ty){
      var old=bx.querySelector('.wz-ask');if(old) old.remove();
      var w=mk('div',null,'wz-ask');var h=document.createElement('b');h.textContent=nm+' \u00b7 '+a;w.appendChild(h);
      w.appendChild(mk('p','All three hub rows are taken. Which hub does it replace?','wn-sub'));
      HSLOTS.forEach(function(k){if(C.hubs[k]<0) return;var b=document.createElement('button');b.type='button';b.className='btn';
        var t=document.createElement('b');t.textContent='Hub '+(k+1);var m=document.createElement('small');var ad=hubAddr(k);
        m.textContent=ad?((C.hubA[k].n||hubTypeName(C.hubT[k]))+' \u00b7 '+ad):tr2('no hub chosen');b.appendChild(t);b.appendChild(m);
        b.addEventListener('click',function(){w.remove();ul.hidden=true;useRow(k,a,nm,ty)});w.appendChild(b)});
      w.appendChild(btn('Cancel',function(){w.remove();ul.hidden=true}));
      ul.parentNode.insertBefore(w,ul.nextSibling);try{w.scrollIntoView({block:'nearest'})}catch(_){}
    }
    function paint(){
      var d={list:[]};try{d=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d}catch(_){}
      var hubs=(d.list||[]).filter(function(r){return scanHubType(r)>0});
      ul.textContent='';ul.hidden=false;
      hubs.forEach(function(r){var li=document.createElement('li');li.className='hub';li.tabIndex=0;li.setAttribute('role','button');
        var ty=scanHubType(r),nm=r.n||hubTypeName(ty);
        var b=document.createElement('b');b.textContent=nm+' · '+r.a;li.appendChild(b);
        var sm=document.createElement('small');sm.textContent=(ty>=22?hubTypeName(ty)+' · ':'')+r.r+' dBm';li.appendChild(sm);
        var pick=function(){var a=String(r.a).toUpperCase(),t=slotFor(a);
          stopScan();sb.textContent=tr2('Find hubs (LEGO, Mi, H4.0, H6.0)');
          if(!t){askRow(a,nm,ty);return}
          ul.hidden=true;if(t.same){toast('Hub '+(t.s+1)+' is already '+nm+'.');return}
          useRow(t.s,a,nm,ty)};
        li.addEventListener('click',pick);li.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});ul.appendChild(li)});
      if(!hubs.length){var e=document.createElement('li');e.textContent=tr2(d.scanning?'Looking for hubs. Switch the hub on and hold the phone close.':'No H4.0 / H6.0, LEGO or Mi Robot Builder hub found. Switch it on, close the Mould King, LEGO or Mi app and try again.');ul.appendChild(e)}
      if(!d.scanning&&timer){clearInterval(timer);timer=0;sb.textContent=tr2('Find hubs (LEGO, Mi, H4.0, H6.0)')}
    }
    function scan(){
      if(timer){stopScan();sb.textContent=tr2('Find hubs (LEGO, Mi, H4.0, H6.0)');ul.hidden=true;return}
      if(!(NB&&NB.scanStart)){toast('Finding a hub works in the Android app.');return}
      var wa=bx.querySelector('.wz-ask');if(wa) wa.remove();
      try{NB.scanStart()}catch(_){}
      sb.textContent=tr2('Stop');timer=setInterval(paint,800);setTimeout(paint,300);
    }
    var cb=btn('Connect',function(){if(!hubsReadyQuiet()) return;done();var c=document.getElementById('hubConn');if(c&&!S.connected) c.click()},true);
    var rr=mk('div',null,'rec-row');rr.appendChild(btn('Close',done));rr.appendChild(cb);bx.appendChild(rr);
    ov.addEventListener('click',function(e){if(e.target===ov) done()});
    paintRows();
    document.body.appendChild(ov);
  }
  v2Click('#hubGo',wizOpen);
  // ---- Bluetooth inspector: nearby devices, hubs highlighted ----
  var v2InsTimer=0;
  function v2InsPaint(){
    var ul=$('#insList'),btn=$('#insScan');if(!ul) return;
    var d={list:[]};try{d=NB&&NB.scanResults?JSON.parse(NB.scanResults()||'{}'):d}catch(_){}
    if(btn){var lab=d.scanning?'Scanning… tap to stop':'Scan for 30 s';v2T(btn,lab)}
    var key=JSON.stringify((d.list||[]).map(function(r){return [r.a,r.n,Math.round(r.r/3),r.m]}))+d.scanning+d.err;
    if(ul._k===key) return;ul._k=key;ul.textContent='';
    if(d.err){var e=document.createElement('li');e.textContent='The scan failed (code '+d.err+'). Turn Bluetooth off and on, then try again.';ul.appendChild(e)}
    else if(!(d.list||[]).length){var e2=document.createElement('li');e2.textContent=d.scanning?'Looking for devices…':'No devices yet. Turn the hub on, hold the phone close and scan.';ul.appendChild(e2)}
    (d.list||[]).forEach(function(r){
      var li=document.createElement('li'),ht=scanHubType(r),isHub=ht>0;
      if(isHub) li.className='hub';
      var b=document.createElement('b');b.textContent=(r.n||'(no name)')+(isHub?(ht>=22?'  · '+hubTypeName(ht):'  · Mould King hub'):'');li.appendChild(b);
      var s1=document.createElement('small');s1.textContent=r.r+' dBm · '+r.a;li.appendChild(s1);
      if(r.m){var s2=document.createElement('small');s2.textContent='Manufacturer data '+r.m;li.appendChild(s2)}
      if(r.u){var s3=document.createElement('small');s3.textContent='Services '+r.u;li.appendChild(s3)}
      ul.appendChild(li)});
  }
  (function(){var b=$('#insBox');if(!b) return;b.addEventListener('toggle',function(){
    clearInterval(v2InsTimer);if(b.open){v2InsPaint();v2InsTimer=setInterval(v2InsPaint,1000)}else{try{NB&&NB.scanStop&&NB.scanStop()}catch(_){}}})})();
  v2Click('#insScan',function(){
    if(!(NB&&NB.scanStart)){toast('The scan works in the Android app.');return}
    var d={};try{d=JSON.parse(NB.scanResults()||'{}')}catch(_){}
    try{if(d.scanning) NB.scanStop(); else NB.scanStart()}catch(_){}
    setTimeout(v2InsPaint,400);
  });
  // ---- Graphics upgrades: no-hub widgets, empty states, light theme ----
  function v2Tog(el,c,on){if(el&&el.classList.contains(c)!==on) el.classList.toggle(c,on)}
  function v2Ill(k){
    var I={board:'<rect x="6" y="5" width="138" height="74" rx="10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 4"/>'+
        '<rect x="18" y="15" width="34" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/><rect x="58" y="15" width="34" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/><rect x="98" y="15" width="34" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/>'+
        '<g class="y" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"><circle cx="75" cy="60" r="12"/><path d="M75 54v12M69 60h12"/></g>',
      seq:'<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="4" y="4" width="36" height="36" rx="9"/><path d="M11 15h13M11 22h13M11 29h8"/></g><path class="y" d="M28 25l7 4.5-7 4.5z" fill="currentColor"/>'};
    var vb=k==='board'?'0 0 150 84':'0 0 44 44';
    return '<svg class="ill" viewBox="'+vb+'" aria-hidden="true">'+I[k]+'</svg>';
  }
  function v2EmptyBox(id,k,title,sub,small){
    var d=document.createElement('div');d.className='v2-empty'+(small?' sm':'');d.id=id;d.hidden=true;
    d.innerHTML=v2Ill(k)+'<div><b></b><p></p></div>';d.querySelector('b').textContent=title;d.querySelector('p').textContent=sub;
    return d;
  }
  var v2E={};
  (function(){
    var bc=$('#boardCard'),bn=$('#bdNote');
    if(bc&&bn){
      var e=v2EmptyBox('v2BdEmpty','board','The board is empty','Pick a template or add your own widgets.');
      var r=document.createElement('div');r.className='rec-row';
      var a=document.createElement('button');a.type='button';a.className='btn pri';a.textContent='Templates';a.addEventListener('click',function(){v2Go('tpl')});
      var w=document.createElement('button');w.type='button';w.className='btn';w.textContent='Add widget';w.addEventListener('click',function(){var be=$('#bdEdit');if(be&&!bdEditing) be.click()});
      r.appendChild(a);r.appendChild(w);e.appendChild(r);bn.parentNode.insertBefore(e,bn.nextSibling);v2E.bd=e;
    }
  })();
  // build 233: Animations setting. On = always animate, Off = never, Auto = follow the phone.
  // The CSS motion rules sit in @media (prefers-reduced-motion:…) blocks; we switch those blocks on or off.
  function rmOn(){var a=store.prefs.anim;if(a==='on') return false;if(a==='off') return true;return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}
  var animDone=null;
  function animApply(){var a=store.prefs.anim||'on';document.documentElement.setAttribute('data-anim',a);
    // build 327 (speed): the 3,800 CSS rules are read again only when the setting changes, not every 250 ms
    if(animDone===a) return;animDone=a;
    [].forEach.call(document.styleSheets,function(sh){var rs;try{rs=sh.cssRules}catch(_){return}
      [].forEach.call(rs||[],function(r){if(!r.media||r.type!==4) return;if(r._mk6o==null) r._mk6o=r.media.mediaText;var o=r._mk6o,m=/^\(prefers-reduced-motion:\s*(reduce|no-preference)\)$/.exec(o.replace(/\s+/g,' ').trim());if(!m) return;
        var t=a==='auto'?o:((m[1]==='reduce')===(a==='off')?'all':'not all');if(r.media.mediaText!==t) r.media.mediaText=t})})}
  function v2Theme(){animApply();
    var au=store.prefs.ui==='auto',lt=store.prefs.ui==='light'||(au&&!!(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches));if((R2.getAttribute('data-ui')==='light')!==lt) R2.setAttribute('data-ui',lt?'light':'dark');
    var sl=$('#sLight');if(sl) sl.setAttribute('aria-checked',String(lt));
    // Android status / navigation bars follow the theme
    if(R2._bar!==lt){R2._bar=lt;try{if(NB&&NB.theme) NB.theme(lt)}catch(_){}}
    var hc=!!store.prefs.hc;if(R2.hasAttribute('data-hc')!==hc){if(hc) R2.setAttribute('data-hc','');else R2.removeAttribute('data-hc')}
    var sh=$('#sHC');if(sh) sh.setAttribute('aria-checked',String(hc));
    var thv=hc?'hc':au?'auto':lt?'light':'dark';[].forEach.call(document.querySelectorAll('#sTheme [data-th]'),function(b){b.setAttribute('aria-checked',String(b.getAttribute('data-th')===thv))});
    var cb=!!store.prefs.cb;if(R2.hasAttribute('data-cb')!==cb){if(cb) R2.setAttribute('data-cb','');else R2.removeAttribute('data-cb')}
    var sc0=$('#sCB');if(sc0) sc0.setAttribute('aria-checked',String(cb));
    var dm=true;
    if(PAL.g!==(cb?PALCB.g:PAL0.g)||DIRMK!==dm){palSet(cb);DIRMK=dm;if(typeof syncBoard==='function'&&R2._pal!==undefined) syncBoard()}R2._pal=1;
    var fs=store.prefs.fs||100;if(R2._fs!==fs){R2._fs=fs;try{if(NB&&NB.textZoom) NB.textZoom(fs)}catch(_){}}
    // build 294: Text size Small / Medium / Large, Animation Auto / On / Off, Font type App font / System
    var an=store.prefs.anim||'on';v2T($('#sAnimV'),{on:'On',off:'Off',auto:'Auto'}[an]);segPaint('sAnimSeg',an);
    v2T($('#sTextV'),fs>=120?'Large':fs<=90?'Small':'Medium');segPaint('sTextSeg',fs>=120?120:fs<=90?90:100);
    var fo=store.prefs.font==='sys'?'sys':'app';if((R2.getAttribute('data-font')||'app')!==fo) R2.setAttribute('data-font',fo);v2T($('#sFontV'),fo==='sys'?'System':'App font');segPaint('sFontSeg',fo);
  }
  (function(){var t=$('#sTheme');if(t) t.addEventListener('click',function(e){var b=e.target.closest('[data-th]');if(!b) return;var v=b.getAttribute('data-th');
    store.prefs.hc=v==='hc';store.prefs.ui=v==='light'?'light':v==='auto'?'auto':'dark';save();v2Theme();feedback('tap')})})();
  try{var mqL=matchMedia('(prefers-color-scheme: light)'),mqF=function(){if(store.prefs.ui==='auto') v2Theme()};if(mqL.addEventListener) mqL.addEventListener('change',mqF);else if(mqL.addListener) mqL.addListener(mqF)}catch(_){}
  v2Click('#sHC',function(){store.prefs.hc=!store.prefs.hc;save();v2Theme();});
  v2Click('#sCB',function(){store.prefs.cb=!store.prefs.cb;save();v2Theme();toast(store.prefs.cb?'Colour-blind colours on: blue, orange and vermillion.':'Normal colours.')});
  function animSet(a){store.prefs.anim=a;save();v2Theme();feedback('tap')}
  v2Click('#sAnim',function(){var a=store.prefs.anim||'on';animSet(a==='auto'?'on':a==='on'?'off':'auto')});
  segPick('sAnimSeg',animSet);
  function textSet(f){store.prefs.fs=f;save();v2Theme();feedback('ok');if(!(NB&&NB.textZoom)) toast('Text size works in the Android app.')}
  v2Click('#sText',function(){var f=store.prefs.fs||100;textSet(f<=90?100:f>=120?90:120)});
  segPick('sTextSeg',function(v){textSet(+v)});
  function fontSet(f){store.prefs.font=f;save();v2Theme();feedback('tap')}
  v2Click('#sFont',function(){fontSet(store.prefs.font==='sys'?'app':'sys')});
  segPick('sFontSeg',fontSet);

  // ---- Safety centre: one score for every protection, with the next best step ----
  var SFI=[
    {k:'built',t:'Stops sending if the app freezes (built in)',p:15,on:function(){return true}},
    {k:'idle',t:'Auto-stop when idle',p:30,on:function(){return !!(C.safety&&C.safety.idle)},go:'#sfIdle'},
    {k:'play',t:'Daily play time limit',p:25,on:function(){return !!store.prefs.playLim},go:'#sPlay'},
    {k:'run',t:'Stop a channel after a long run',p:10,on:function(){return !!(C.safety&&C.safety.run)},go:'#sfRun'},
    {k:'warn',t:'Warn after long full power',p:10,on:function(){return !!(C.safety&&C.safety.warn)},go:'#sfWarn'},
    {k:'ramp',t:'Acceleration smoothing at 30 or more',p:10,on:function(){return (C.ramp||0)>=30},go:'#ramp'}
  ];
  function sfScore(){var sc=0;SFI.forEach(function(x){if(x.on()) sc+=x.p});return sc}
  // build 322: the Safety score follows a change at once (the full check saw it change only on the next timer tick)
  ['sfIdle','sfRun','sfWarn','ramp'].forEach(function(id){var e=document.getElementById(id);if(e){e.addEventListener('change',function(){sfPaint(false)});e.addEventListener('input',function(){sfPaint(false)})}});
  function sfPaint(force){
    var box=$('#sfScore');if(!box) return;
    var key=SFI.map(function(x){return x.on()?1:0}).join('')+store.prefs.lang;if(!force&&box._k===key) return;box._k=key;
    var sc=sfScore(), cl=sc>=80?'ok':sc>=55?'warn':'bad', miss=SFI.filter(function(x){return !x.on()}).sort(function(a,b){return b.p-a.p})[0];
    var sh=box.querySelector('.sf-fill');sh.setAttribute('stroke-dasharray',sc+' 100');sh.setAttribute('class','sf-fill '+cl);
    box.querySelector('.sf-n').textContent=String(sc);
    var tip=box.querySelector('.sf-tip');tip.textContent=sc>=80?'High protection':'Next: '+(miss?miss.t:'')+' (+'+(miss?miss.p:0)+')';tip.className='sf-tip '+cl;
    var ul=box.querySelector('.sf-list');ul.innerHTML='';
    SFI.forEach(function(x){var on=x.on(),b=document.createElement('button');b.type='button';b.className='sf-it'+(on?' on':'');b.disabled=!x.go;
      b.innerHTML='<i aria-hidden="true">'+(on?'✓':'○')+'</i><span></span><small'+(!on&&x.go?' class="sf-to"':'')+'>'+(!on&&x.go?'Turn on ':'')+'+'+x.p+'</small>';b.querySelector('span').textContent=x.t;
      b.setAttribute('aria-label',x.t+(on?', on':', off')+', '+x.p+' points');
      if(x.go) b.addEventListener('click',function(){
        if(x.go==='#sPlay'){v2Go('s-saf'); // build 369: the limit moved to Settings › Safety in 294; on the main Settings page its row is hidden
          setTimeout(function(){var e=$('#sPlay');if(e){try{e.scrollIntoView({block:'center'})}catch(_){}srHit(e)}toast('Hold for 2 seconds to change (parents).',3000)},60);return}
        var e=$(x.go);if(e){try{e.scrollIntoView({block:'center'})}catch(_){}srHit(e.closest('.set-row,label')||e);try{e.focus()}catch(_){}}});
      ul.appendChild(b)});
    box.setAttribute('aria-label','Safety score '+sc+' of 100');
  }
  // ---- Search every setting by name ----
  var SR_SCR=[['#scrSet','settings'],['#wrCard','h-wire'],['#wrBudget','h-bud'],['#hubDiag','h-diag'],['#hubAdv','h-hubs'],['#hubCard','h-hubs'],['#scrHome','home'],['#calCard','h-cal'],['#wckCard','h-wck'],['#setCard','safety'],['#ioCard','backup'],['#tiltCard','m-tilt'],['#padCard','m-pad'],['main > section.model','medit']];
  var SR_WHERE={drive:'Drive',settings:'Settings','s-disp':'Settings › Display','s-saf':'Settings › Safety','s-snd':'Settings › Sound','s-hub':'Settings › Connection','s-vib':'Settings › Vibration','s-bat':'Settings › Battery','s-abt':'Settings › Help & about',home:'Home','h-wire':'Hub wiring','h-bud':'Tests › Battery','h-cal':'Tests › Calibration','h-wck':'Tests › Hub wiring','h-diag':'Link diagnostics','h-hubs':'Hubs & names',safety:'Limits & auto-stop',backup:'Backup & restore','m-tilt':'Tilt steering','m-pad':'Gamepad','m-app':'App',medit:'Model settings'};
  var SR_EXTRA=[['Lock board','Stop changes to the board layout','drive','#bdLock','locked layout'],['Lock hub wiring','Stop changes to the wiring picture','h-wire','#wrLock','locked'],
    // build 268: the channel cards (Channel settings) and the H-hub options
    ['Reverse top speed','Channels & motors \u203a a channel \u203a Channel settings','m-ch','#chCard','channel settings reverse smoothing curve max power start power'],
    ['Smart motor mode','Servo, end stops, range, motor position (H-hubs)','m-ch','#chCard','servo end stops position zero centre range turns'],
    ['Stall protection','Per H4.0 / H6.0 hub: Off, On or Don\u2019t change','h-hubs','#hStallBox','stall blocked motor jerk'],
    ['LEGO hubs','LEGO Control+ (Technic hub), PoweredUp (City hub) and Move Hub: hub type, Find hub, M, L and XL motors, colour & distance sensor','h-hubs','#hubCard','lego powered up control plus technic city boost move hub sensor colour color distance 88012 88009 88008 88013 88014 88006 88007']];
  var SR_PG={'sg-s':'s-saf','sg-o':'s-snd','sg-h':'s-hub','sg-v':'s-vib','sg-d':'s-disp','sg-b':'s-bat','sg-a':'s-abt'};
  function srNorm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim()}
  function srIndex(){
    var out=[],seen={};
    SR_SCR.forEach(function(sv){var root=document.querySelector(sv[0]);if(!root) return;
      var nodes=root.querySelectorAll('.v2-li > span, .set-top > span:first-child, label, summary > span, h2, .v2-grp, button.btn');
      for(var i=0;i<nodes.length;i++){var n=nodes[i],t='';
        // build 293: a row's own name, without its grey line underneath or its New chip
        if(n.parentNode&&n.parentNode.classList&&n.parentNode.classList.contains('v2-li')&&n.querySelector('.li-sub')){for(var c0=n.firstChild;c0;c0=c0.nextSibling){if(c0.nodeType===3) t+=c0.data}}
        else if(n.tagName==='LABEL'){for(var c=n.firstChild;c;c=c.nextSibling){if(c.nodeType===3) t+=c.data}if(!t.trim()){var sp=n.querySelector('.set-top > span:first-child');if(sp) continue}}
        else t=n.textContent;
        t=t.replace(/\s+/g,' ').trim();if(t.length<3||t.length>70) continue;
        var tg=n.closest('.v2-li, .set-row, label, details, .rec-row, .card')||n;
        var k=srNorm(t);if(seen[k]) continue;seen[k]=1; // build 242: one result per setting, even when it sits on two pages
        var vv=sv[1];if(vv==='settings'&&tg.classList){if(tg.classList.contains('sg-m')&&tg.dataset.go) vv=tg.dataset.go;else{for(var g in SR_PG) if(tg.classList.contains(g)) vv=SR_PG[g]}}
        out.push({t:t,v:vv,el:tg,n:srNorm(t)});
      }});
    // build 242: settings that live on other pages (the board lock is on Drive)
    SR_EXTRA.forEach(function(x){var el=document.querySelector(x[3]);if(el&&!seen[srNorm(x[0])]){seen[srNorm(x[0])]=1;out.push({t:x[0],s:x[1],v:x[2],el:el,n:srNorm(x[0]+' '+(x[4]||''))})}});
    return out;
  }
  function srScore(q,n){if(!q) return 0;var p=n.indexOf(q);if(p===0) return 4;if(p>0) return n.charAt(p-1)===' '?3.5:3;
    var j=0;for(var k=0;k<n.length&&j<q.length;k++) if(n[k]===q[j]) j++;if(j===q.length) return 1.5;
    // one typo: every word of the query must almost match a word
    var ws=n.split(' '),ok=q.split(' ').every(function(w){return w.length>3&&ws.some(function(x){return srNear(w,x.slice(0,w.length+1))})});return ok?1:0}
  function srNear(a,b){if(Math.abs(a.length-b.length)>1) return false;var i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++e>1) return false;if(a.length>b.length) i++;else if(b.length>a.length) j++;else{i++;j++}}return e+(a.length-i)+(b.length-j)<=1}
  function srHit(el){if(!el) return;el.classList.remove('sr-hit');void el.offsetWidth;el.classList.add('sr-hit');setTimeout(function(){el.classList.remove('sr-hit')},1800)}
  function srGo(r){
    var inp=$('#setSearch');if(inp){inp.value='';srDraw()}
    v2Go(r.v);feedback('tap');
    setTimeout(function(){var d=r.el.closest('details');while(d){d.open=true;d=d.parentElement&&d.parentElement.closest('details')}
      try{r.el.scrollIntoView({block:'center'})}catch(_){}srHit(r.el)},80);
  }
  function srDraw(){
    var inp=$('#setSearch'),box=$('#setRes');if(!inp||!box) return;
    var q=srNorm(inp.value);box.innerHTML='';box.hidden=!q;var sc=$('#scrSet');if(sc&&sc.classList.contains('srch')!==!!q) sc.classList.toggle('srch',!!q);if(!q) return;
    var L=srIndex().map(function(r){return [srScore(q,r.n),r]}).filter(function(x){return x[0]>0}).sort(function(a,b){return b[0]-a[0]||a[1].t.length-b[1].t.length}).slice(0,8);
    if(!L.length){var e=document.createElement('p');e.className='note';e.textContent='No setting matches.';box.appendChild(e);return}
    var best=L.some(function(x){return x[0]>=3.5})&&L.some(function(x){return x[0]<3.5}),hd=0;
    function srHd(t){var h=document.createElement('p');h.className='sr-hd';h.textContent=t;box.appendChild(h)}
    L.forEach(function(x){var r=x[1],b=document.createElement('button');b.type='button';b.className='sr-it';
      if(best&&hd===0&&x[0]>=3.5){srHd('Best match');hd=1}else if(best&&hd<2&&x[0]<3.5){srHd('Also mentions \u201c'+inp.value.trim()+'\u201d');hd=2}
      var nm=document.createElement('span'),p=srNorm(r.t).indexOf(q);
      if(p>=0&&r.t.length===srNorm(r.t).length){nm.appendChild(document.createTextNode(r.t.slice(0,p)));var m=document.createElement('mark');m.textContent=r.t.slice(p,p+q.length);nm.appendChild(m);nm.appendChild(document.createTextNode(r.t.slice(p+q.length)))}else nm.textContent=r.t;
      if(r.s){var sub=document.createElement('em');sub.textContent=r.s;nm.appendChild(sub)}
      var w=document.createElement('small');w.textContent=SR_WHERE[r.v]||'';b.appendChild(nm);b.appendChild(w);
      b.addEventListener('click',function(){srGo(r)});box.appendChild(b)});
  }
  (function(){var i=$('#setSearch');if(i){i.addEventListener('input',srDraw);i.addEventListener('keydown',function(e){if(e.key==='Enter'){var f=$('#setRes .sr-it');if(f){e.preventDefault();f.click()}}})}})();
  v2Click('#sTour',function(){v2Go('home');setTimeout(guideOpen,120)});
  // ---- Motion & haptics: a light tap on app buttons (not on the driving widgets) ----
  // build 345 (Azim: "Terasa vibration semasa scrolling"): this tap fired the moment a finger landed, so a scroll that started
  // on a row or a card vibrated too. It now waits for the finger to lift without moving; a scroll ends in pointercancel (or moves), so it stays quiet.
  var TAPD=null;
  document.addEventListener('pointerdown',function(e){
    var b=e.target&&e.target.closest&&e.target.closest('.v2-li:not(.v2-sw), .v2-scr .btn, #cols .card .btn, .gbox .btn, .v2-mmain, .v2-ib, #tabbar button');
    TAPD=(!b||b.disabled||b.closest('#boardGrid')||b.id==='sFbS')?null:{b:b,x:e.clientX,y:e.clientY,id:e.pointerId,sy:scrollY,t:Date.now()};
  },true);
  document.addEventListener('pointermove',function(e){if(TAPD&&e.pointerId===TAPD.id&&Math.abs(e.clientX-TAPD.x)+Math.abs(e.clientY-TAPD.y)>10) TAPD=null},true);
  document.addEventListener('pointercancel',function(){TAPD=null},true);
  document.addEventListener('pointerup',function(e){var d=TAPD;TAPD=null;
    if(!d||e.pointerId!==d.id||Math.abs(e.clientX-d.x)+Math.abs(e.clientY-d.y)>10||Math.abs(scrollY-d.sy)>4||d.b.disabled||!d.b.isConnected||Date.now()-d.t>450) return;feedback('tap');  // a hold of 450 ms or more is a long press: it vibrates by itself
  },true);
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('.v2-sw');if(b) setTimeout(function(){feedback('tick')},0)},true);
  // build 273: every animated control outside the board gives a vibration with its movement:
  // other switches as their knob slides, folding cards and folding rows as they open or close, the theme picker
  document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest||t.closest('#boardGrid,.v2-sw')) return;
    var b=t.closest('.qa-sw,.alk-sw,[role=switch],.v2-foldh,summary,#sTheme [data-th]');if(!b||b.disabled) return;setTimeout(function(){feedback('tick')},0)},true);


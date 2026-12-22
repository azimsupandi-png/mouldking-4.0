/* Build 335 sketch (pictures only, not app code): three fixes from Azim's build 333 check.
   type: Hubs & names Type gets a "Mi Builder C1" chip, and a hub whose Bluetooth name is Mi_Builder_C stays C1.
   err:  the top pill says which hub failed in place of "Bluetooth error", that hub's ring is red, and a message says what happened.
   conn: Connect hubs › Find: when all three rows are taken, the app asks which row the found hub goes to (no silent swap of Hub 1). */
(function(){
  var opt=window.__skOpt||'type';
  function addC1(){[0,1,2].forEach(function(s){var sel=document.getElementById('hubT'+s);if(!sel||sel.querySelector('option[value="31"]')) return;
    var o=document.createElement('option');o.value='31';o.textContent='Mi Builder C1';var was=sel.value;sel.appendChild(o);sel.value=s===2?'31':was});
    if(window.mk6HubChips) window.mk6HubChips()}
  if(opt==='type'){addC1();setInterval(addC1,300)}
  if(opt==='err'){
    onHubState('error');
    var msg='Hub 3 \u00b7 C1 failed';
    var t=document.getElementById('toast');t.textContent='Hub 3 (Mi Builder C1, F3:7F:0C:70:DB:EF) did not answer, so all hubs stopped. Switch it on, hold it near the phone and tap Connect again.';t.classList.remove('t-has');t.hidden=false;t.style.display='';
    setInterval(function(){var pl=document.getElementById('v2Pill');if(!pl) return;var x=pl.querySelector('.ptx');if(x&&x.textContent!==msg) x.textContent=msg;
      var r=pl.querySelectorAll('.pring');if(r[2]&&r[2].getAttribute('data-st')!=='lost') r[2].setAttribute('data-st','lost');
      var lt=document.getElementById('linkText');if(lt&&lt.textContent!==msg) lt.textContent=msg;
      var hs=document.querySelector('#hubStat span');if(hs&&hs.textContent!==msg) hs.textContent=msg},60);
  }
  if(opt==='conn'){
    var bx=document.querySelector('#wizSheet .gbox');if(!bx) return;
    var ul=bx.querySelector('.v2-ins');if(ul) ul.hidden=true;
    var w=document.createElement('div');w.className='wz-ask';w.style.cssText='margin-top:10px;padding:12px;border-radius:14px;background:var(--card2,#1a1f27);box-shadow:inset 0 0 0 1px #2f3540;display:flex;flex-direction:column;gap:8px';
    var h=document.createElement('b');h.textContent='Mibot \u00b7 C4:7F:51:00:00:0A';w.appendChild(h);
    var p=document.createElement('p');p.className='wn-sub';p.style.margin='0';p.textContent='All three hub rows are taken. Which hub does it replace?';w.appendChild(p);
    [['Hub 1','Mibot \u00b7 CB:AC:19:F8:40:8A'],['Hub 2','Mibot \u00b7 DA:DD:EF:76:24:33'],['Hub 3','Mi_Builder_C \u00b7 F3:7F:0C:70:DB:EF']].forEach(function(r){
      var b=document.createElement('button');b.type='button';b.className='btn';b.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;white-space:normal;height:auto;min-height:48px;padding:8px 16px';
      var a=document.createElement('b');a.textContent=r[0];var s=document.createElement('small');s.textContent=r[1];s.style.opacity='.75';b.appendChild(a);b.appendChild(s);w.appendChild(b)});
    var c=document.createElement('button');c.type='button';c.className='btn';c.textContent='Cancel';w.appendChild(c);
    var anchor=bx.querySelector('.v2-ins');(anchor&&anchor.parentNode===bx?bx.insertBefore(w,anchor.nextSibling):bx.appendChild(w));
    setTimeout(function(){w.scrollIntoView({block:'center'})},50);
  }
})();

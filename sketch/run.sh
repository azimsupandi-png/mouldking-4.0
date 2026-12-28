# Light theme sketches (nothing in app/ is changed)
S="python sketch/light/scenes.py"; export PAR=3; mkdir -p /tmp/out/{off,same,base,mk}
(OUTD=/tmp/out/off Q=40 NONOW=1 ANIM=off $S oppo light lego drive,lock,home2,chsheet,models,mmenu,rec,recmenu,prob,calsh,wckrun,diagl,new,ws-s,ws-j,pad,limits,backup,settings,medit,names,tpls; OUTD=/tmp/out/mk Q=80 $S oppo light mk port,drive,home2,home,edit) &
(REP=4 MODE=same OUTD=/tmp/out/same $S oppo dark lego pad3; NOCSS=1 REP=4 MODE=same OUTD=/tmp/out/base $S oppo dark lego pad3,medit2,ramp,drive,models; OUTD=/tmp/out/base $S oppo light lego home; NOCSS=1 OUTD=/tmp/out/base $S oppo light lego home) &
(MODE=same OUTD=/tmp/out/same $S oppo-side light lego; MODE=same OUTD=/tmp/out/same $S redmi-side light mk drive,lock,chpop,ws-s,ws-j,qs,nohub) &
(MODE=same OUTD=/tmp/out/same $S redmi dark mk drive,lock,home,home2,chsheet,models,mmenu,rec,prob,calsh,wckrun,port,diagl,new,ws-s,ws-j,limits,backup,settings,medit,names,tpls,qs; OUTD=/tmp/out/same Q=80 $S oppo-side light lego drive,chpop) &
wait; python sketch/light/send.py

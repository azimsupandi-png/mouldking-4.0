# Light theme sketches (nothing in app/ is changed)
S="python sketch/light/scenes.py"; export PAR=3; mkdir -p /tmp/out/{main,redmi,narrow,off,hc,same,base}
(OUTD=/tmp/out/main Q=80 $S oppo light lego; OUTD=/tmp/out/hc Q=45 NONOW=1 PREFS='{"hc":true}' $S oppo light lego home2,chsheet,limits,new,ws-s,rec,prob,diagl) &
(OUTD=/tmp/out/redmi Q=40 NONOW=1 $S redmi light lego; NOCSS=1 MODE=same OUTD=/tmp/out/base $S oppo light lego tilt2,pad2,pad3,padpick,home) &
(OUTD=/tmp/out/narrow Q=40 NONOW=1 WIDE=1 $S narrow light lego) &
(OUTD=/tmp/out/off Q=40 NONOW=1 ANIM=off $S oppo light lego drive,lock,home2,chsheet,models,mmenu,rec,recmenu,prob,calsh,wckrun,diagl,new,ws-s,ws-j,pad,limits,backup,settings,medit,names,tpls,port; MODE=same OUTD=/tmp/out/same $S oppo dark lego; ) &
wait; python sketch/light/send.py

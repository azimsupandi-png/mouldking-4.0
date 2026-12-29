# Light theme sketches (nothing in app/ is changed)
S="python sketch/light/scenes.py"; export PAR=2; mkdir -p /tmp/out/{main,same,base}
(NOCSS=1 REP=8 MODE=same OUTD=/tmp/out/base $S oppo dark lego pad3; MODE=same OUTD=/tmp/out/same $S oppo-side light lego drive,ws-s,chpop) &
(REP=8 MODE=same OUTD=/tmp/out/same $S oppo dark lego pad3; MODE=same OUTD=/tmp/out/same $S oppo dark lego new,home2,rec,limits) &
(OUTD=/tmp/out/main Q=80 $S oppo light lego port,tilt,tilt2,home2 ) &
wait; python sketch/light/send.py

# Build 370: the approved Light sketch (the build before with cerah.css over it) next to the real app, every screen; nothing is published
OB=4f09d28; git worktree add -f /tmp/old $OB >/dev/null 2>&1; export OLD=/tmp/old MODE=spec; S="python sketch/light/scenes.py"; mkdir -p /tmp/out/{mk,lego,mi,c1,off,narrow}
(OUTD=/tmp/out/mk PAR=5 $S oppo light mk) & (ANIM=off OUTD=/tmp/out/lego Q=45 PAR=5 $S redmi light lego) & wait
(OUTD=/tmp/out/mi Q=45 PAR=5 $S redmi light mi 'home,home2,drive,mch,mch0,wire,wireall,hubs,hubs2,cal,calsh,wck,prob,diag,diag2,medit,medit2,tools,hold,sensor,ramp,chsheet,chtest,port,seq') & (OUTD=/tmp/out/c1 Q=45 PAR=2 $S oppo light c1 'home,home2,drive,mch,wire,hubs2,tools,sensor,ramp') & (OUTD=/tmp/out/narrow Q=45 WIDE=1 PAR=3 $S narrow light off 'home,home2,drive,rec,rec2,recplay,pad,pad2,pad3,tilt,limits,limits2,backup,settings,new,qa,prob,diag,ws-j,ws-f,models,tpl,mch,cal') & wait
rm -f /tmp/out/{lego,mi,c1,narrow}/*-sketch.jpg; python sketch/light/send.py

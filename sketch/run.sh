# Build 370: its touch tests, and the final app for the side by side with the approved sketches 1 to 9 (LEGO hubs, OPPO size, as in the sketches)
git worktree add -f /tmp/old 16cf4d9 >/dev/null 2>&1; G="python tests/ui/gate_ui.py"; mkdir -p /tmp/out/final
(MK6_PAR=2 $G --only t_b370_touch1,t_b370_touch2,t_bug370_listline > /tmp/t1.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch3,t_b370_touch4 > /tmp/t2.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch5,t_b370_touch6 > /tmp/t3.txt 2>&1) &
(OLD=/tmp/old MODE=spec OUTD=/tmp/out/final Q=88 PAR=3 python sketch/light/scenes.py oppo light lego lock,chpop,voice,names,ws-j,ws-s,chshare,tpls,new,mmenu,bbx,diag,home2,chtest,huberr,models,prob,calsh,wckrun,port,rec,recmenu,diag2,pad,pad2,tilt,cal,hold,sensor,ramp,medit,limits2,backup,settings,tpl) & wait
$G --only t_bug370_listline --app /tmp/old 2>&1 | cut -c1-300 > /tmp/t4.txt; echo ==== BASE >> /tmp/t3.txt; cat /tmp/t4.txt >> /tmp/t3.txt
rm -f /tmp/out/final/*-sketch.jpg; cat /tmp/t[123].txt; python sketch/light/send.py

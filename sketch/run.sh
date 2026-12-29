# Build 370: its new tests; Colour-blind and Outdoor in Light (left: the sketch as it is, right: the app)
OB=4f09d28; git worktree add -f /tmp/old $OB >/dev/null 2>&1; export OLD=/tmp/old MODE=spec; S="python sketch/light/scenes.py"; mkdir -p /tmp/out/{cb,hc}
(MK6_PAR=2 python tests/ui/gate_ui.py --only t_b370_touch1,t_b370_touch2 > /tmp/t1.txt 2>&1) & (MK6_PAR=2 python tests/ui/gate_ui.py --only t_b370_touch3,t_b370_read2,t_b370_read1,t_b370_read3 > /tmp/t2.txt 2>&1) &
N='home,prob,diag,rec,limits,new,backup,wck'; (PREFS='{"cb":true}' OUTD=/tmp/out/cb PAR=1 $S oppo light mk $N; PREFS='{"hc":true}' OUTD=/tmp/out/hc PAR=1 $S oppo light mk $N) & wait
cat /tmp/t1.txt /tmp/t2.txt; python sketch/light/send.py

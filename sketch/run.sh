# Build 370: one touch test again, and Record & replay next to the sketch
git worktree add -f /tmp/old 16cf4d9 >/dev/null 2>&1; mkdir -p /tmp/out/final; export OLD=/tmp/old MODE=spec OUTD=/tmp/out/final Q=88 PAR=2; S="python sketch/light/scenes.py"
(MK6_PAR=1 python tests/ui/gate_ui.py --only t_b370_touch2 > /tmp/t1.txt 2>&1) & ($S oppo light lego rec,recmenu,rec2,recplay,new; $S redmi light mk rec,recplay; ANIM=off $S oppo light mi rec) & wait; cat /tmp/t1.txt; rm -f /tmp/out/final/*-sketch.jpg; python sketch/light/send.py

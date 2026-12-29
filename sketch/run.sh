# Build 370: its new tests, and the same tests on the build before (they have to fail there)
git worktree add -f /tmp/old 16cf4d9 >/dev/null 2>&1; G="python tests/ui/gate_ui.py"
(MK6_PAR=2 $G --only t_b370_touch1,t_b370_touch2,t_b370_read1 > /tmp/t1.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch3,t_b370_touch4,t_b370_read2 > /tmp/t2.txt 2>&1) &
(MK6_PAR=2 $G --only t_b370_touch5,t_b370_touch6,t_b370_read3 > /tmp/t3.txt 2>&1) & (MK6_PAR=1 $G --only t_b370_read2,t_b370_touch2 --app /tmp/old > /tmp/t4.txt 2>&1) & wait
cat /tmp/t[123].txt; echo ==== BASE; cut -c1-600 /tmp/t4.txt

# Build 370: its reading and touch tests; and every Dark screen of two pages that differs from 369, by name
git worktree add -f /tmp/old 16cf4d9 >/dev/null 2>&1; echo '[]' > tests/ui/compare_allow.json; sed 's/if len(found\[k\]) > 2: return/pass/' tests/ui/compare.py > tests/ui/compare_all.py
G="python tests/ui/gate_ui.py"; (MK6_PAR=2 $G --only t_b370_touch1,t_b370_touch2,t_b370_read1 > /tmp/t1.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch4,t_b370_read2,t_b370_touch3 > /tmp/t2.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch6,t_b370_read3,t_b370_touch5 > /tmp/t3.txt 2>&1) &
(OLD=/tmp/old OUT=/tmp/out/cmp python tests/ui/compare_all.py oppo dark mk s-abt,s-disp > /tmp/c.txt 2>&1) & wait; cat /tmp/t[123].txt /tmp/c.txt; python sketch/light/send.py

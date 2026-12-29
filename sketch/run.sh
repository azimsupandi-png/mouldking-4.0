# Build 370: its reading and touch tests
G="python tests/ui/gate_ui.py"; (MK6_PAR=2 $G --only t_b370_touch1,t_b370_touch2,t_b370_read1 > /tmp/t1.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch4,t_b370_read2,t_b370_touch3 > /tmp/t2.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch6,t_b370_read3,t_b370_touch5 > /tmp/t3.txt 2>&1) & wait; cat /tmp/t[123].txt

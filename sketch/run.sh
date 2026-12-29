# Build 370: its touch tests of the windows
G="python tests/ui/gate_ui.py"; (MK6_PAR=2 $G --only t_b370_touch2,t_b370_touch4 > /tmp/t1.txt 2>&1) & (MK6_PAR=2 $G --only t_b370_touch6,t_b370_read2 > /tmp/t2.txt 2>&1) & wait; cat /tmp/t[12].txt

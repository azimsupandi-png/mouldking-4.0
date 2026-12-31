# A held control of the cab while the hub panel changes: 385 with the fix, 384, 380 and 376; publishes nothing. Try 6
T=t_bug384_slide1,t_bug384_slide2,t_bug384_slide3
for t in pre-384-r255 pre-380-r249 pre-376-r235; do mkdir -p /tmp/w/$t; git archive $t | tar x -C /tmp/w/$t; done
(python3 tests/ui/gate_ui.py --only $T 2>&1 | cut -c1-900 | sed 's/^/NEW /') &
for t in pre-384-r255 pre-380-r249 pre-376-r235; do (python3 tests/ui/gate_ui.py --only $T --app /tmp/w/$t 2>&1 | cut -c1-600 | sed "s/^/OLD $t /") & done; wait

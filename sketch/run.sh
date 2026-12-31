# The new tests on build 384 and on 380, where they must fail, and the cab panel before and after; publishes nothing. Try 21
mkdir -p /tmp/w/old /tmp/out; git archive pre-380-r249 | tar x -C /tmp/w/old
T=t_bug384_cab3d,t_bug384_cab3dup,t_bug384_car,t_b384_glass
(python3 tests/ui/gate_ui.py --only $T,t_b376_light 2>&1 | sed 's/^/NEW /') &
(python3 tests/ui/gate_ui.py --only $T --app /tmp/w/old 2>&1 | cut -c1-600 | sed 's/^/OLD /') &
python3 sketch/glass384.py /tmp/w 2>&1 | sed 's/^/PIC /'; wait
for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done

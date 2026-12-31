# Build 385 beside 384: the cab without its rings, and the picture up to the frame; publishes nothing. Try 2
mkdir -p /tmp/w/old /tmp/out; git archive pre-384-r255 | tar x -C /tmp/w/old
(python3 tests/ui/gate_ui.py --only t_b385_rings,t_b384_glass,t_b376_light,t_bug379_cam 2>&1 | cut -c1-900 | sed 's/^/NEW /') &
(python3 tests/ui/gate_ui.py --only t_b385_rings --app /tmp/w/old 2>&1 | cut -c1-900 | sed 's/^/OLD /') &
python3 sketch/glass384.py /tmp/w 2>&1 | sed 's/^/PIC /'; wait
for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done

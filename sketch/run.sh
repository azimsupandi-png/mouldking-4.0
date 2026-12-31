# The start of the app with every saved board, on 385 and on 384, where it must fail; publishes nothing. Try 5
mkdir -p /tmp/w/old /tmp/out; git archive pre-384-r255 | tar x -C /tmp/w/old
T=t_bug384_start,t_bug384_kinds1,t_bug384_kinds2,t_bug384_kinds3,t_bug384_kinds4
(python3 tests/ui/gate_ui.py --only $T 2>&1 | cut -c1-900 | sed 's/^/NEW /') &
(python3 tests/ui/gate_ui.py --only t_bug384_start,t_bug384_kinds1 --app /tmp/w/old 2>&1 | cut -c1-500 | sed 's/^/OLD /') & wait

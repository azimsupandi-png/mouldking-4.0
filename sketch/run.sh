<<<<<<< HEAD
# Build 381 (vehicle feel, all links) photographed at every size, to lay beside the approved sketches; prints the pictures in the log, publishes nothing. Try 6
=======
# Photographs of the app at every size, to lay beside the approved sketches; prints the pictures in the log, publishes nothing. Try 7
>>>>>>> w380
export NODE_PATH=/tmp/nm/node_modules; mkdir -p /tmp/nm /tmp/out; V=$(python -c "import importlib.metadata as m;print(m.version('playwright'))")
git apply sketch/next.patch && python3 tools/join_js.py
(cd /tmp/nm && npm i --silent playwright@$V >/dev/null 2>&1 || npm i --silent playwright >/dev/null 2>&1; npx playwright install chromium >/dev/null 2>&1)
<<<<<<< HEAD
(MK6_PAR=3 MK6_ONLY=t_b380_car,t_b380_train,t_b380_joy,t_b380_pick,t_b380_every python tests/ui/test_ui.py 2>&1 | sed 's/^/TEST /') & node sketch/b381.js; wait; for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done
=======
(MK6_PAR=3 MK6_ONLY=t_b381_feel,t_b381_pages python tests/ui/test_ui.py 2>&1 | sed 's/^/TEST /') & node sketch/b381.js; wait; for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done
>>>>>>> w380

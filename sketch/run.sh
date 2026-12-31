# Photographs of the app at every size, to lay beside the approved sketches; prints the pictures in the log, publishes nothing. Try 15
export NODE_PATH=/tmp/nm/node_modules; mkdir -p /tmp/nm /tmp/out; V=$(python -c "import importlib.metadata as m;print(m.version('playwright'))")
git apply sketch/next.patch && python3 tools/join_js.py
(cd /tmp/nm && npm i --silent playwright@$V >/dev/null 2>&1 || npm i --silent playwright >/dev/null 2>&1; npx playwright install chromium >/dev/null 2>&1)
(MK6_PAR=3 MK6_ONLY=t_b384_pair,t_b384_end,t_b384_pages,t_b382_step,t_b381_feel,t_b380_every python tests/ui/test_ui.py 2>&1 | sed 's/^/TEST /') & node sketch/b384.js; wait; for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done

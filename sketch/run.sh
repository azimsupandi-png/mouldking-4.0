# Sketches of what a rival app has and this one lacks, drawn on build 375's real screens; prints the pictures in the log, publishes nothing. Try 1
export NODE_PATH=/tmp/nm/node_modules; mkdir -p /tmp/nm /tmp/out; V=$(python -c "import importlib.metadata as m;print(m.version('playwright'))")
git fetch -q --depth 1 origin claude/project-thread-1dtdla && git checkout -q FETCH_HEAD -- app tests
(cd /tmp/nm && npm i --silent playwright@$V >/dev/null 2>&1 || npm i --silent playwright >/dev/null 2>&1; npx playwright install chromium >/dev/null 2>&1)
node sketch/parity.js; for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done

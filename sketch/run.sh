# Pictures of build 374 for a study (editor and widget list, upright and sideways); prints them in the log, publishes nothing. Sizes: 360x805 too
export NODE_PATH=/tmp/nm/node_modules; mkdir -p /tmp/nm /tmp/out; V=$(python -c "import importlib.metadata as m;print(m.version('playwright'))")
(cd /tmp/nm && npm i --silent playwright@$V >/dev/null 2>&1 || npm i --silent playwright >/dev/null 2>&1; npx playwright install chromium >/dev/null 2>&1)
node sketch/study375.js; for f in /tmp/out/*.jpg; do echo "SHOT $(basename $f) $(base64 -w0 $f)"; done

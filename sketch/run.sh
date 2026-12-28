#!/bin/bash
# What to draw goes here (see .github/workflows/pictures.yml). Real app screens only; files into /tmp/out.
echo "nothing to draw"
git worktree add -q /tmp/old pre-368-r199
for a in $PWD /tmp/old; do echo "== $a"; python3 tests/ui/gate_ui.py --only t_bug369_score,t_bug369_lines --app $a --json /tmp/out/r.json; done; exit 0

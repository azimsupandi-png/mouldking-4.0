#!/bin/bash
# What to draw goes here (see .github/workflows/pictures.yml). Real app screens only; files into /tmp/out.
A="new=$PWD"; for t in 368-r199 366-r187 354 346-r160; do T=$(git tag -l "pre-$t*" | tail -1); [ -n "$T" ] && git worktree add -q /tmp/$T $T && A="$A $T=/tmp/$T"; done
python3 sketch/b369/probe.py $A

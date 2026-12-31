# All UI tests of the next build, part 3/3, before it goes to the gate; publishes nothing. Try 19
V=$(python -c "import importlib.metadata as m;print(m.version('playwright'))"); git apply sketch/next.patch && python3 tools/join_js.py
MK6_PAR=5 MK6_PART=3/3 timeout 1000 python tests/ui/test_ui.py 2>&1 | sed 's/^/TEST /'

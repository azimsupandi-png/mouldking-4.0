"""Run a few UI tests by name: python3 tests/ui/run_some.py t_xw t_b172 (helper for development)."""
import re, sys, os
src = open(os.path.join(os.path.dirname(__file__), 'test_ui.py')).read()
names = sys.argv[1:]
src = re.sub(r'TESTS = \([^)]*\)', 'TESTS = (' + ', '.join(names) + ',)', src, count=1)
exec(compile(src, 'test_ui.py', 'exec'), {'__name__': '__main__', '__file__': os.path.join(os.path.dirname(__file__), 'test_ui.py')})

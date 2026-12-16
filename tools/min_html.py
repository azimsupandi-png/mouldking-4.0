#!/usr/bin/env python3
"""Shrink app/src/main/assets/index.html for the APK build (CI only; the repo keeps the readable file).
CSS inside <style>: comments and layout whitespace go. HTML: comments and line indentation go.
Strings, url(...) and the spaces calc() needs are left alone."""
import re, sys
P = sys.argv[1] if len(sys.argv) > 1 else 'app/src/main/assets/index.html'

def min_css(css):
    out, i, n = [], 0, len(css)
    buf = []
    def flush():
        t = ''.join(buf); buf.clear()
        t = re.sub(r'\s+', ' ', t)
        t = re.sub(r'\s*([{};,>])\s*', r'\1', t)   # no + or ~ (calc and selectors need them spaced or are fine as is)
        t = re.sub(r':\s+', ':', t)
        t = t.replace(';}', '}')
        out.append(t)
    while i < n:
        c = css[i]
        if c == '/' and css.startswith('/*', i):
            j = css.find('*/', i + 2); i = n if j < 0 else j + 2; buf.append(' '); continue
        if c in '"\'':
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == '\\' else 1
            flush(); out.append(css[i:j + 1]); i = j + 1; continue
        if css.startswith('url(', i):
            j = css.find(')', i); flush(); out.append(css[i:j + 1]); i = j + 1; continue
        buf.append(c); i += 1
    flush()
    s = ''.join(out)
    # a selector like "a :hover" must keep its space; only spaces next to the tokens above were removed
    return s.strip()

src = open(P, encoding='utf-8').read()
before = len(src.encode())
parts = re.split(r'(<style[^>]*>.*?</style>|<textarea[^>]*>.*?</textarea>|<pre[^>]*>.*?</pre>|<script[^>]*>.*?</script>)', src, flags=re.S)
res = []
for p in parts:
    if p.startswith('<style'):
        m = re.match(r'(<style[^>]*>)(.*)(</style>)', p, re.S); res.append(m.group(1) + min_css(m.group(2)) + m.group(3))
    elif p.startswith(('<textarea', '<pre', '<script')):
        res.append(p)
    else:
        p = re.sub(r'<!--(?!\[).*?-->', '', p, flags=re.S)
        p = re.sub(r'\n[ \t]+', '\n', p)
        p = re.sub(r'\n{2,}', '\n', p)
        res.append(p)
out = ''.join(res)
open(P, 'w', encoding='utf-8').write(out)
print(f'index.html {before} -> {len(out.encode())} bytes')

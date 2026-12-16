"""Build 259: remove style rules that can never match anything in the app.

A selector is dead when it needs a class or an id that appears nowhere in the app: not in the page markup, not in
app.js, not in the Java code and not in the vendor scripts, not even as part of a longer word, and not as the start or
the end of a name that the code glues together ('bd-'+k, x+'-on'). Selectors inside :not(), :is(), :where() and :has()
are left alone, so a rule is only dropped when it is certain. @keyframes that nothing names are dropped too.

python3 tools/css_dead.py            report only
python3 tools/css_dead.py --write    change index.html (and write tools/css_dead.txt, the list of what went)
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'index.html')

def corpus(html_wo_style):
    parts = [html_wo_style]
    for d in ['app/src/main/js', 'app/src/main/java', 'app/src/main/assets/vendor']:
        for dp, _, fs in os.walk(os.path.join(ROOT, d)):
            for f in fs:
                if f.endswith(('.js', '.java')):
                    parts.append(open(os.path.join(dp, f), encoding='utf-8').read())
    return '\n'.join(parts)

def skip_ws_comments(css, i):
    while i < len(css):
        if css[i].isspace(): i += 1
        elif css.startswith('/*', i): i = css.index('*/', i) + 2
        else: break
    return i

def find_block_end(css, i):
    """css[i] == '{'; return the index just after the matching '}' (strings and comments skipped)."""
    depth, n = 0, len(css)
    while i < n:
        c = css[i]
        if css.startswith('/*', i): i = css.index('*/', i) + 2; continue
        if c in '"\'':
            q = c; i += 1
            while css[i] != q: i += 2 if css[i] == '\\' else 1
            i += 1; continue
        if c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return i + 1
        i += 1
    raise ValueError('unbalanced')

def parse(css, base=0):
    """[(kind, start, end, prelude, body_start, body_end)] for one level; kind is 'rule' or 'at'."""
    out, i, n = [], 0, len(css)
    while True:
        i = skip_ws_comments(css, i)
        if i >= n: break
        j, k = i, i
        # prelude runs to the first '{' or ';' outside strings/comments/parentheses
        par = 0
        while k < n:
            if css.startswith('/*', k): k = css.index('*/', k) + 2; continue
            c = css[k]
            if c in '"\'':
                q = c; k += 1
                while css[k] != q: k += 2 if css[k] == '\\' else 1
                k += 1; continue
            if c == '(': par += 1
            elif c == ')': par = max(0, par - 1)
            elif par == 0 and c in '{;': break
            k += 1
        if k >= n: break
        if css[k] == ';':  # @import / @charset
            out.append(('stmt', base + j, base + k + 1, css[j:k], None, None)); i = k + 1; continue
        e = find_block_end(css, k)
        pre = css[j:k].strip()
        out.append(('at' if pre.startswith('@') else 'rule', base + j, base + e, pre, base + k + 1, base + e - 1))
        i = e
    return out

FUNC = re.compile(r':(?:not|is|where|has|matches|-webkit-any|nth-child|nth-last-child|nth-of-type|nth-last-of-type|host|host-context|dir|lang)\(')

def strip_funcs(sel):
    out, i = [], 0
    while i < len(sel):
        m = FUNC.search(sel, i)
        if not m: out.append(sel[i:]); break
        out.append(sel[i:m.start()])
        d, k = 1, m.end()
        while k < len(sel) and d:
            if sel[k] == '(': d += 1
            elif sel[k] == ')': d -= 1
            k += 1
        i = k
    return ''.join(out)

def split_list(sel):
    items, d, cur = [], 0, ''
    for c in sel:
        if c in '([': d += 1
        elif c in ')]': d -= 1
        if c == ',' and d == 0: items.append(cur); cur = ''
        else: cur += c
    items.append(cur)
    return items

def make_alive(text):
    cache = {}
    def alive(name):
        if name in cache: return cache[name]
        ok = name in text
        if not ok:
            # glued names: a start like 'bd-' followed by + , or an end like '-on' after a +
            for m in re.finditer(r'[-_]', name):
                pre, suf = name[:m.end()], name[m.start():]
                if re.search(re.escape(pre) + r"['\"]\s*\+", text) or re.search(r"\+\s*['\"]" + re.escape(suf) + r"\b", text):
                    ok = True; break
        cache[name] = ok
        return ok
    return alive

TOK = re.compile(r'(?<![\w-])([.#])(-?[A-Za-z_][\w-]*)')

def dead_tokens(item, alive):
    s = re.sub(r'\[[^\]]*\]', '', strip_funcs(item))   # attribute values may hold dots
    return [t + n for t, n in TOK.findall(s) if not alive(n)]


NEWER = re.compile(r'-webkit-|-moz-|subgrid|fit-content|oklch|oklab|lch\(|lab\(|round\(|dvh|svh|lvh|dvw|cq[whib]|clamp\(|min\(|max\(|color-mix|env\(|var\(')

def split_decls(body):
    out, d, cur = [], 0, ''
    for ch in body:
        if ch == '(': d += 1
        elif ch == ')': d -= 1
        if ch == ';' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur)
    return out

def decl_key(x):
    x = re.sub(r'/\*.*?\*/', '', x, flags=re.S).strip()
    if ':' not in x: return None
    p, v = x.split(':', 1)
    return p.strip().lower(), v.strip(), '!important' in v.replace(' ', '')

def overridden(css, log):
    """Drop a declaration when a later rule with the very same selector, in the same @media/@supports/@container,
    sets the same property again at the same or higher importance (so the earlier one can never win)."""
    rules = []
    def walk(t, base, ctx):
        for kind, st, en, pre, bs, be in parse(t, base):
            if kind == 'at':
                if pre.split()[0].lower() in ('@media', '@supports', '@container'): walk(css[bs:be], bs, ctx + (' '.join(pre.split()),))
            elif kind == 'rule': rules.append((ctx, ' '.join(pre.split()), st, en, bs, be))
    walk(css, 0, ())
    groups = {}
    for i, r in enumerate(rules): groups.setdefault((r[0], r[1]), []).append(i)
    edits = []
    for key, ids in groups.items():
        if len(ids) < 2: continue
        for n, a in enumerate(ids):
            ctx, sel, st, en, bs, be = rules[a]
            later = [decl_key(x) for b in ids[n + 1:] for x in split_decls(css[rules[b][4]:rules[b][5]])]
            later = [k for k in later if k]
            keep, drop = [], []
            for x in split_decls(css[bs:be]):
                k = decl_key(x)
                if k and not k[0].startswith('--') and any(q == k[0] and (i2 or not k[2]) and not NEWER.search(v2) and not NEWER.search(k[1]) for q, v2, i2 in later):
                    drop.append(k[0])
                elif x.strip(): keep.append(x.strip())
            if not drop: continue
            if keep: edits.append((bs, be, ';'.join(keep)))
            else: edits.append((st, en, ''))
            log.append('overridden later: ' + sel[:120] + '  {' + ','.join(drop) + '}' + ('' if keep else '  (whole rule)'))
    edits.sort()
    out, pos = [], 0
    for st, en, rep in edits:
        out.append(css[pos:st]); out.append(rep); pos = en
    out.append(css[pos:])
    return ''.join(out), len(edits)

def main():
    write = '--write' in sys.argv
    src = open(HTML, encoding='utf-8').read()
    m = re.search(r'(<style[^>]*>)(.*?)(</style>)', src, re.S)
    css, s0 = m.group(2), m.start(2)
    alive = make_alive(corpus(src[:m.start()] + src[m.end():]))
    edits, log = [], []   # (start, end, replacement) on css
    rules = kept_rules = 0

    def walk(level_css, base):
        nonlocal rules, kept_rules
        nodes = parse(level_css, base)
        live_children = 0
        for kind, st, en, pre, bs, be in nodes:
            if kind == 'at':
                name = pre.split()[0].lower()
                if name in ('@media', '@supports', '@container', '@layer', '@document'):
                    sub_live = walk(css[bs:be], bs)
                    if sub_live == 0:
                        edits.append((st, en, '')); log.append('empty block: ' + pre[:80])
                    else: live_children += 1
                elif name.endswith('keyframes'):
                    kf = pre.split()[1] if len(pre.split()) > 1 else ''
                    rest = css[:st] + css[en:]
                    if kf and not re.search(r'(?<![\w-])' + re.escape(kf) + r'(?![\w-])', rest) and not alive(kf):
                        edits.append((st, en, '')); log.append('keyframes: ' + kf)
                    else: live_children += 1
                else: live_children += 1
                continue
            if kind != 'rule': live_children += 1; continue
            rules += 1
            if pre.count('(') != pre.count(')'):   # a broken left-over that the browser throws away
                edits.append((st, en, '')); log.append('invalid selector: ' + ' '.join(pre.split())[:120]); continue
            items = split_list(pre)
            keep, gone = [], []
            for it in items:
                d = dead_tokens(it, alive)
                (gone if d else keep).append((it, d))
            if not gone: kept_rules += 1; live_children += 1; continue
            if not keep:
                edits.append((st, en, '')); log.append('rule: ' + ' , '.join(i.strip() for i, _ in gone)[:200] + '   [' + ' '.join(sorted({x for _, d in gone for x in d})) + ']')
            else:
                kept_rules += 1; live_children += 1
                newpre = ','.join(i.strip() for i, _ in keep)
                edits.append((st, bs - 1, newpre))
                log.append('selector: ' + ' , '.join(i.strip() for i, _ in gone)[:200] + '   [' + ' '.join(sorted({x for _, d in gone for x in d})) + ']')
        return live_children

    walk(css, 0)
    # apply edits; nested edits inside a removed block are dropped
    edits.sort(key=lambda e: (e[0], -e[1]))
    final, last_end = [], -1
    for e in edits:
        if e[0] < last_end: continue
        final.append(e); last_end = e[1]
    out, pos = [], 0
    for st, en, rep in final:
        out.append(css[pos:st]); out.append(rep); pos = en
    out.append(css[pos:])
    new = ''.join(out)
    new, n2 = overridden(new, log)
    print('declarations overridden in', n2, 'rules')
    new = re.sub(r'\n[ \t]*\n(?=[ \t]*\n)', '\n', new)
    print('rules', rules, 'kept', kept_rules, 'changes', len(final))
    print('style bytes', len(css), '->', len(new), '(%.1f%% smaller)' % (100 - 100 * len(new) / len(css)))
    if write:
        open(HTML, 'w', encoding='utf-8').write(src[:s0] + new + src[m.end(2):])
        open(os.path.join(ROOT, 'tools', 'css_dead.txt'), 'w', encoding='utf-8').write('\n'.join(log) + '\n')
    else:
        print('\n'.join(log[:60]))

if __name__ == '__main__':
    main()

"""Finds 'if a: x; if b: y' followed by elif/else: GDScript gives that elif to the inner if."""
import glob, re
for f in sorted(glob.glob('*.gd') + glob.glob('*/*.gd')):
    L = open(f, encoding='utf-8').read().split('\n')
    for i, l in enumerate(L):
        m = re.match(r'(\t*)(if|elif|else|for|while)\b', l)
        if not m or not re.search(r'[:;] *(if|for|while) .*: ', l[m.end():]): continue
        if i + 1 < len(L) and re.match(r'%s(elif|else)\b' % m.group(1), L[i + 1]): print(f, i + 1, l.strip()[:150])

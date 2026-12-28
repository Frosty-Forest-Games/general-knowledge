"""python3 dev/timeline_audit_check.py 1884 leo-tolstoy …   checks audit files before they are handed in: every "covers" must be
the exact words of the new (or unchanged) text, and every sentence of a new text needs an entry. Prints what is wrong."""
import json, os, re, sys

from timeline_build import DATA, ROOT

for name in sys.argv[1:]:
    page = re.sub(r'-(caucasus|names|changes|owner|new)$', '', name)  # a second list for the same page: 1888-caucasus, 1888-changes
    D = next(p for p in (f'{DATA}/years/{page}.json', f'{DATA}/people/{page}.json', f'{DATA}/{page}.json') if os.path.exists(p))
    data, found = json.load(open(D, encoding='utf8')), json.load(open(f'{ROOT}/dev/audit/timeline/{name}.json', encoding='utf8'))

    def text(path, new):
        if path in new:
            return new[path]
        for up in (p for p in new if path.startswith(p + '.')):  # a whole object was replaced
            node = new[up]
            for k in path[len(up) + 1 :].split('.'):
                node = node[int(k)] if isinstance(node, list) else node[k]
            return node
        node = data
        for k in path.split('.'):
            node = node[int(k)] if isinstance(node, list) else node[k]
        return node

    bad = 0
    for n, x in enumerate(found):
        new = x.get('set') or {}
        for e in x.get('log') or []:
            for p in e['paths']:
                try:
                    t = text(p, new)
                except (KeyError, IndexError, TypeError):
                    bad += 1; print(f'{page} [{n}]: there is no {p}'); continue
                if e.get('covers') and e['covers'] not in str(t):
                    bad += 1; print(f'{page} [{n}]: "covers" is not in the text of {p}: {e["covers"][:70]!r}')
                if not e.get('covers') and len(str(t).split()) > 8:
                    bad += 1; print(f'{page} [{n}]: {p} is a text: its entries need "covers"')
        for p, t in new.items():
            if isinstance(t, str) and len(t.split()) > 8 and x.get('log'):
                c = [(t.find(e['covers']), len(e['covers'])) for e in x['log'] if p in e['paths'] and e.get('covers')]
                at = 0
                for s in re.split(r'(?<=[.!?;])\s+', t):
                    a = t.index(s, at); at = a + len(s)
                    if not any(0 <= i < at and i + l > a for i, l in c):
                        bad += 1; print(f'{page} [{n}]: no entry covers {s[:70]!r}')
    print(f'{page}: {len(found)} findings, {bad} to correct')

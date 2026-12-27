"""Applies an audit's findings to an Art file: python3 dev/art_apply.py vermeer [numbers of findings to skip …]
The same as dev/solar_apply.py, for the Art section's folders. Format: "The audit" in dev/SOLAR-BRIEF.md. List items set to null are removed at the end, and the log's paths move up."""
import json, os, sys

i, skip = sys.argv[1], {int(n) for n in sys.argv[2:]}
D = next(p for d in ('artists/', 'groups/', '') if os.path.exists(p := f'src/categories/art/data/{d}{i}.json'))
L, A = f'dev/sources/art/{i}.json', f'dev/audit/{i}.json'
data, log, found = (json.load(open(f, encoding='utf8')) for f in (D, L, A))
key = lambda k: int(k) if k.isdigit() else k


def parent(path):
    *up, last = path.split('.')
    node = data
    for k in up:
        node = node[key(k)]
    return node, key(last)


gone = []
for n, x in enumerate(found):
    if n in skip:
        continue
    changed = {p for e in x.get('log', []) for p in e['paths']} | set(x.get('set', {}))
    for path, v in x.get('set', {}).items():
        node, k = parent(path)
        if v is None:
            gone.append(path)
        elif isinstance(node, list) and k == len(node):
            node.append(v)
        else:
            node[k] = v
    for e in log:
        e['paths'] = [p for p in e['paths'] if not any(p == c or p.startswith(c + '.') for c in changed)]
    log = [e for e in log if e['paths']] + x.get('log', [])

for path in sorted(set(gone), key=lambda p: [(isinstance(key(k), int), key(k) if isinstance(key(k), int) else 0, k) for k in p.split('.')], reverse=True):
    node, k = parent(path)
    del node[k]
    if not isinstance(node, list):
        continue
    up = path.rsplit('.', 1)[0]
    for e in log:
        for j, p in enumerate(e['paths']):
            if p.startswith(up + '.'):
                m, *rest = p[len(up) + 1 :].split('.')
                if int(m) > k:
                    e['paths'][j] = '.'.join([up, str(int(m) - 1), *rest])

# A long text's only entry without `covers` stands for the whole text.
for e in log:
    if 'covers' not in e and len(e['paths']) == 1 and sum(e['paths'][0] in x['paths'] for x in log) == 1:
        node, k = parent(e['paths'][0])
        if isinstance(node[k], str) and len(node[k].split()) > 8:
            e['covers'] = node[k]

for f, x, ind in ((D, data, 2), (L, log, 1)):
    with open(f, 'w', encoding='utf8') as out:
        json.dump(x, out, ensure_ascii=False, indent=ind)
        out.write('\n')
print(f'{i}: {len(found) - len([n for n in skip if n < len(found)])} of {len(found)} findings applied')

"""Applies an audit's findings to a Timeline page: python3 dev/timeline_apply.py 1884 [numbers of findings to skip …]
Format: "The audit" in dev/TIMELINE-BRIEF.md. A path set to null is removed; in a list the later paths move up."""
import fcntl, json, os, re, sys

from timeline_build import DATA, LOGS, ROOT

name, skip = sys.argv[1], {int(n) for n in sys.argv[2:]}
page = re.sub(r'-(caucasus|names|changes|owner|new)$', '', name)  # a second list for the same page: 1888-caucasus, 1888-changes, 1888-names
D = next(p for p in (f'{DATA}/years/{page}.json', f'{DATA}/people/{page}.json', f'{DATA}/{page}.json') if os.path.exists(p))
L, A = f'{LOGS}/{page}.json', f'{ROOT}/dev/audit/timeline/{name}.json'
os.makedirs(f'{ROOT}/dev/page-cache', exist_ok=True)
lock = open(f'{ROOT}/dev/page-cache/timeline.lock', 'w')
fcntl.flock(lock, fcntl.LOCK_EX)  # until the end: others may be writing on the same page
data, log, found = (json.load(open(p, encoding='utf8')) for p in (D, L, A))
within = lambda p, c: p == c or p.startswith(c + '.')


def parent(path):
    *up, last = path.split('.')
    node = data
    for k in up:
        node = node[int(k)] if isinstance(node, list) else node[k]
    return node, int(last) if isinstance(node, list) else last


gone = []
for n, x in enumerate(found):
    if n in skip:
        continue
    new = x.get('log') or []
    # Without new entries the old ones stay, as long as the changed text still has the words they cover (the validator tells).
    changed = {p for e in new for p in e['paths']} | {p for p, v in (x.get('set') or {}).items() if v is None}
    for path, v in (x.get('set') or {}).items():
        node, k = parent(path)
        if v is None:
            gone.append(path)
        elif isinstance(node, list) and k == len(node):
            node.append(v)
        else:
            node[k] = v
    for e in log:
        e['paths'] = [p for p in e['paths'] if not any(within(p, c) for c in changed)]
    log = [e for e in log if e['paths']] + new

for path in sorted(set(gone), key=lambda p: [f'{int(k):05}' if k.isdigit() else k for k in p.split('.')], reverse=True):
    node, k = parent(path)
    del node[k]
    if isinstance(node, list):
        up = path.rsplit('.', 1)[0]
        for e in log:
            for j, p in enumerate(e['paths']):
                if p.startswith(up + '.'):
                    m, *rest = p[len(up) + 1 :].split('.')
                    if int(m) > k:
                        e['paths'][j] = '.'.join([up, str(int(m) - 1), *rest])

with open(D, 'w', encoding='utf8') as out:
    out.write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
with open(L, 'w', encoding='utf8') as out:
    out.write('[\n' + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False) for e in log) + '\n]\n')
print(f'{name}: {len(found) - len([n for n in skip if n < len(found)])} of {len(found)} findings applied')

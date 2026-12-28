"""Writes an Art file and its source log together, so every fact stands next to its source. Works like
dev/solar_build.py (read its first lines): f(value, says, src(url, quote)), t(text, (covers, says, src(…)), …).

    import sys; sys.path.insert(0, 'dev')
    from art_build import f, t, src, artist, group, compare
    artist({'id': 'vermeer', …})      -> src/categories/art/data/artists/vermeer.json + dev/sources/art/vermeer.json
    group({'id': 'delft', …})         -> …/groups/delft.json
    compare({'id': 'compare', 'sets': […], 'confused': […]})

    add('vermeer', [{'id': 'the-astronomer', …}, …], remove=['old-id'])   adds paintings to a page that is already
        finished: puts them in order of date and moves the log along. Running it again replaces the paintings it added.

Run it from the project folder. What art:media filled in and data:verify confirmed is kept. After the audit the JSON
files are edited directly: don't run it again then.
"""
import json
import solar_build as sb
from solar_build import f, t, src  # noqa: F401 (for the build files)


def _build(folder, page):
    sb.DATA, sb.LOG = f'src/categories/art/data/{folder}{{}}.json', 'dev/sources/art/{}.json'
    sb.build(page)


artist = lambda page: _build('artists/', page)
group = lambda page: _build('groups/', page)


def compare(page):
    _build('', page)
    path = 'src/categories/art/data/compare.json'
    data = json.load(open(path, encoding='utf8'))
    data.pop('id', None)
    json.dump(data, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=2)


def add(artist_id, paintings, remove=()):
    """New paintings for a finished page. The rest of the page and its log stay as they are."""
    page, log_file = f'src/categories/art/data/artists/{artist_id}.json', f'dev/sources/art/{artist_id}.json'
    data, log = (json.load(open(p, encoding='utf8')) for p in (page, log_file))
    new, fresh = [], []

    def walk(node, path):
        if isinstance(node, sb._Fact):
            fresh.extend({'paths': [path], **e} for e in node.entries)
            return node.value
        if isinstance(node, dict):
            return {k: walk(v, f'{path}.{k}') for k, v in node.items()}
        if isinstance(node, (list, tuple)):
            return [walk(v, f'{path}.{i}') for i, v in enumerate(node)]
        return node

    old = {p['id']: (i, p) for i, p in enumerate(data['paintings'])}
    for p in paintings:
        made = walk(p, f"paintings.new-{p['id']}")
        if (had := old.get(p['id'])) and had[1].get('img') and made.get('img') and had[1]['img'].get('commons') == made['img']['commons']:
            made['img'] = {**had[1]['img'], **made['img']}
        new.append((f"new-{p['id']}", made))
    gone = {p['id'] for p in paintings} | set(remove)
    kept = [(str(i), p) for i, p in old.values() if p['id'] not in gone]
    order = sorted(kept + new, key=lambda x: (x[1]['from'], x[1]['to']))
    data['paintings'] = [p for _, p in order]
    moved = {k: str(i) for i, (k, _) in enumerate(order)}
    seen = {(s['url'], s.get('quote')): s for e in log for s in e['sources']}
    for e in fresh:
        for s in e['sources']:
            for k, v in seen.get((s['url'], s['quote']), {}).items():
                s.setdefault(k, v)
    for e in log + fresh:
        paths = []
        for path in e['paths']:
            head, *rest = path.split('.')
            if head != 'paintings':
                paths.append(path)
            elif rest[0] in moved:
                paths.append('.'.join([head, moved[rest[0]], *rest[1:]]))
        e['paths'] = paths
    log = [e for e in log + fresh if e['paths']]
    for path, x, indent in ((page, data, 2), (log_file, log, 1)):
        with open(path, 'w', encoding='utf8') as out:
            json.dump(x, out, ensure_ascii=False, indent=indent)
            out.write('\n')
    print(f"{artist_id}: {len(order)} paintings, {len(log)} log entries")

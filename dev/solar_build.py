"""Writes a Solar System page and its source log together, so every fact stands next to its source.

In a build file (kept in your scratch folder):

    import sys; sys.path.insert(0, 'dev')
    from solar_build import f, t, src, build
    N = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html'
    page = {
      'id': 'mars', …,
      'keys': [{'label': 'Diameter', 'value': f('6,792 km', 'equatorial radius 3396.2 km', src(N, 'Equatorial radius (km) | 3396.2'), calc='2 × 3,396.2 km')}],
      'hook': t('One sentence. Another one.',
                ('One sentence', 'what the page says, in plain English', src(URL, 'the exact words')),
                ('Another one', 'what the page says', src(URL, 'the exact words'))),
    }
    build(page)

f(value, says, *sources, calc=None, rule=None, doubtful=None): a short value with its source(s).
t(text, (covers, says, *sources[, {'calc': …}]), …): a text; each part of it with its own source(s).
Plain values without f/t are written as they are (labels, ids, pictures); the source check reports those that need a source.
Run it from the project folder: python3 <your file>. It replaces data/{id}.json and the log, but keeps what the picture
script filled in and what data:verify confirmed. After the audit the JSON files are edited directly: don't run it again then.
"""
import json, os, time

DATA = 'src/categories/solar-system/data/{}.json'
LOG = 'dev/sources/solar-system/{}.json'
TODAY = time.strftime('%Y-%m-%d')


def src(url, quote, **more):
    return {'url': url, 'quote': quote, 'checked': TODAY, **more}


class _Fact:
    def __init__(self, value, entries):
        self.value, self.entries = value, entries


def f(value, says, *sources, **more):
    return _Fact(value, [{'says': says, **{k: v for k, v in more.items() if v}, 'sources': list(sources)}])


def t(text, *parts):
    entries = []
    for covers, says, *rest in parts:
        more = rest.pop() if rest and 'url' not in rest[-1] else {}
        assert covers in text, f'not in the text: {covers!r}'
        entries.append({'covers': covers, 'says': says, **more, 'sources': rest})
    return _Fact(text, entries)


def _load(path):
    return json.load(open(path, encoding='utf8')) if os.path.exists(path) else None


def build(page):
    log = []

    def walk(node, path):
        if isinstance(node, _Fact):
            log.extend({'paths': [path], **e} for e in node.entries)
            return node.value
        if isinstance(node, dict):
            return {k: walk(v, f'{path}.{k}' if path else k) for k, v in node.items()}
        if isinstance(node, (list, tuple)):
            return [walk(v, f'{path}.{i}') for i, v in enumerate(node)]
        return node

    data = walk(page, '')
    files = (DATA.format(data['id']), LOG.format(data['id']))
    old = {}

    def pictures(node, use):
        if isinstance(node, dict):
            if node.get('commons'):
                use(node)
            for v in node.values():
                pictures(v, use)
        elif isinstance(node, list):
            for v in node:
                pictures(v, use)

    pictures(_load(files[0]) or {}, lambda m: old.setdefault(m['commons'], m))
    pictures(data, lambda m: [m.setdefault(k, v) for k, v in old.get(m['commons'], {}).items() if k not in ('title', 'year')])
    seen = {(s['url'], s.get('quote')): s for e in _load(files[1]) or [] for s in e['sources']}
    for e in log:
        for s in e['sources']:
            for k, v in seen.get((s['url'], s['quote']), {}).items():
                s.setdefault(k, v)
    # Facts read from the same words share one entry.
    merged = {}
    for e in log:
        key = json.dumps({k: v for k, v in e.items() if k != 'paths'}, sort_keys=True)
        if 'covers' not in e and key in merged:
            merged[key]['paths'] += e['paths']
        else:
            merged[key + (e['paths'][0] if 'covers' in e else '')] = e
    for path, x in zip(files, (data, list(merged.values()))):
        with open(path, 'w', encoding='utf8') as out:
            json.dump(x, out, ensure_ascii=False, indent=2 if path is files[0] else 1)
            out.write('\n')
    print(f"{data['id']}: {len(merged)} log entries")

"""Writes Timeline items and people together with their source log, so every fact stands next to its source.

In a build file (kept in your scratch folder), run from the project folder:

    import sys; sys.path.insert(0, 'dev')
    from timeline_build import f, t, src, item, ongoing, person, pic
    W = 'https://en.wikipedia.org/wiki/A_Bar_at_the_Folies-Berg%C3%A8re'

    item(1882, 'a-bar-at-the-folies-bergere', {
      'kind': 'creation', 'form': 'Painting', 'region': 'europe', 'country': ['FRA'], 'highlight': True,
      'title': f('A Bar at the Folies-Bergère', 'the title', src(W, 'exact words')),
      'by': f('Édouard Manet', 'painted by Manet', src(W, 'exact words')),
      'date': f('1882', 'shown at the Salon of 1882', src(W, 'exact words')),
      'line': t('One short line.', ('One short line', 'what the page says', src(W, 'exact words'))),
      'what': [t('First sentence. Second sentence.',
                 ('First sentence', 'what the page says, in plain English', src(W, 'exact words')),
                 ('Second sentence', 'what the page says', src(W, 'exact words')))],
      'why': [t('…', ('…', '…', src(W, '…')))],
      'picture': pic('File:Name.jpg', f('Caption', 'what the Commons page says', src('https://commons.wikimedia.org/wiki/File:Name.jpg', 'exact words'))),
      'people': ['edouard-manet'],
    })
    ongoing('war-of-the-pacific', {…, 'span': {'from': f(1879, …), 'to': f(1884, …), 'what': 'War'}})
    person('leo-tolstoy', {'name': f(…), 'ru': f(…), 'born': f('1828-09-09', …), 'died': f('1910-11-20', …), …, 'portrait': pic('File:X.jpg')})

f(value, says, *sources, calc=None): a short value. t(text, (covers, says, *sources[, {'calc': …}]), …): a text.
Each call replaces that one item (or person) and its log entries and touches nothing else, so several writers can work
on one year. What the picture script and data:verify filled in is kept. After the audit the JSON files are edited
directly: don't run a build file again then, it would undo the corrections.
"""
import fcntl, json, os
from contextlib import contextmanager
from solar_build import _Fact, f, t, src  # the same building blocks as for the Solar System

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'src/categories/timeline/data')
LOGS = os.path.join(ROOT, 'dev/sources/timeline')


def pic(commons, title=None):
    return {'commons': commons, **({'title': title} if title is not None else {})}


@contextmanager
def _open(data_file, log_file, empty):
    """The two files of a page, locked while they are changed."""
    os.makedirs(os.path.join(ROOT, 'dev/page-cache'), exist_ok=True)
    with open(os.path.join(ROOT, 'dev/page-cache/timeline.lock'), 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        load = lambda p, e: json.load(open(p, encoding='utf8')) if os.path.exists(p) else e
        page = {'data': load(data_file, empty), 'log': load(log_file, [])}
        yield page
        for path, x in ((data_file, page['data']), (log_file, None)):
            with open(path + '.new', 'w', encoding='utf8') as out:
                out.write(json.dumps(x, ensure_ascii=False, indent=2) + '\n' if x is not None else '[\n' + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False) for e in page['log']) + '\n]\n')
            os.replace(path + '.new', path)


def _flatten(node, path, log):
    if isinstance(node, _Fact):
        if isinstance(node.value, str) and len(node.value.split()) > 8:  # a long value written with f(): the source covers all of it
            for e in node.entries:
                e.setdefault('covers', node.value)
        log.extend({'paths': [path], **e} for e in node.entries)
        return node.value
    if isinstance(node, dict):
        return {k: _flatten(v, f'{path}.{k}' if path else k, log) for k, v in node.items()}
    if isinstance(node, (list, tuple)):
        return [_flatten(v, f'{path}.{i}', log) for i, v in enumerate(node)]
    return node


def _put(data_file, log_file, empty, key, value):
    with _open(data_file, log_file, empty) as page:
        prefix = f'items.{key}' if key else ''
        new = []
        value = _flatten(value, prefix, new)
        old = (page['data'].get('items', {}).get(key) if key else page['data']) or {}
        if 'wikis' in old:  # filled in by dev/timeline_fame.py
            value.setdefault('wikis', old['wikis'])
        for k in ('picture', 'portrait'):
            if value.get(k) and (old.get(k) or {}).get('commons') == value[k]['commons']:
                value[k] = {**old[k], **value[k]}
        mine = lambda p: not key or p == prefix or p.startswith(prefix + '.')
        seen = {(s['url'], s.get('quote')): s for e in page['log'] for s in e['sources']}
        for e in new:
            for s in e['sources']:
                for k, v in seen.get((s['url'], s['quote']), {}).items():
                    s.setdefault(k, v)
        keep = []
        for e in page['log']:
            e['paths'] = [p for p in e['paths'] if not mine(p)]
            if e['paths']:
                keep.append(e)
        merged = {}  # facts read from the same words share one entry
        for e in new:
            k = json.dumps({a: b for a, b in e.items() if a != 'paths'}, sort_keys=True) + (e['paths'][0] if 'covers' in e else '')
            if k in merged:
                merged[k]['paths'] += e['paths']
            else:
                merged[k] = e
        page['log'] = keep + list(merged.values())
        if key:
            page['data']['items'][key] = value
        else:
            page['data'] = value


def item(year, id, value):
    _put(f'{DATA}/years/{year}.json', f'{LOGS}/{year}.json', {'year': year, 'items': {}}, id, value)
    print(f'{year}: {id}')


def ongoing(id, value):
    _put(f'{DATA}/ongoing.json', f'{LOGS}/ongoing.json', {'items': {}}, id, value)
    print(f'ongoing: {id}')


def person(id, value):
    _put(f'{DATA}/people/{id}.json', f'{LOGS}/{id}.json', {}, None, {'id': id, **value})
    print(f'person: {id}')


def native(text, lang, en, ru, says, *sources, written, latin=None, say=None, rule=None, unknown=False, doubtful=None):
    """A foreign word with its pronunciation, as in Countries. en: 'dah-stah-YEFF-skee', ru: 'да-ста-Е́Ф-ский' (accent = U+0301 on the same syllable).
    says + sources: the page with the pronunciation (IPA, printed stress), or with the language's rule: then give rule='how it applies'.
    written=(says, src(…)): the page that spells the word in its own script. say: kana, for Japanese kanji. unknown=True: no source gives the stress."""
    more = {'rule': rule, 'doubtful': doubtful}
    return {
        'text': f(text, *written), **({'latin': f(latin, *written)} if latin else {}), **({'say': f(say, says, *sources, **more)} if say else {}),
        'lang': lang, 'simpleEn': f(en, says, *sources, **more), 'simpleRu': f(ru, says, *sources, **more), **({'stressUnknown': True} if unknown else {}),
    }


def sounds(page, id=None, **fields):
    """Sets only these fields of a page that exists and leaves the rest alone:
    sounds('leo-tolstoy', native=native(…)); sounds(1888, 'azul', original=native(…), names=[{'label': 'Rubén Darío', 'native': native(…)}])"""
    page = str(page)
    file = next(p for p in (f'{DATA}/years/{page}.json', f'{DATA}/people/{page}.json', f'{DATA}/{page}.json') if os.path.exists(p))
    with _open(file, f'{LOGS}/{page}.json', None) as x:
        node = x['data']['items'][id] if id else x['data']
        for k, v in fields.items():
            path, new = f'items.{id}.{k}' if id else k, []
            node[k] = _flatten(v, path, new)
            merged = {}
            for e in new:
                key = json.dumps({a: b for a, b in e.items() if a != 'paths'}, sort_keys=True)
                merged.setdefault(key, {**e, 'paths': []})['paths'] += e['paths']
            for e in x['log']:
                e['paths'] = [p for p in e['paths'] if p != path and not p.startswith(path + '.')]
            x['log'] = [e for e in x['log'] if e['paths']] + list(merged.values())
    print(f'{page} {id or ""}: {", ".join(fields)}')


def remove(year, id):
    """Takes an item ("ongoing" instead of a year for a long-lasting thing) and its log entries out."""
    with _open(f'{DATA}/{"ongoing" if year == "ongoing" else f"years/{year}"}.json', f'{LOGS}/{year}.json', {}) as page:
        page['data']['items'].pop(id, None)
        for e in page['log']:
            e['paths'] = [p for p in e['paths'] if not p.startswith(f'items.{id}.')]
        page['log'] = [e for e in page['log'] if e['paths']]

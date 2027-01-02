"""python3 dev/solar_index.py saturn   puts the moons that have a card on this page into data/index.json, under their planet,
with the sources of their names from the page's log. The places in the index's own log move along. Can be run again."""
import json, sys

ROOT = 'src/categories/solar-system/data/'
LOGS = 'dev/sources/solar-system/'
load = lambda f: json.load(open(f, encoding='utf8'))
for planet in sys.argv[1:]:
    index, log = load(ROOT + 'index.json'), load(LOGS + 'index.json')
    page, plog = load(f'{ROOT}{planet}.json'), load(f'{LOGS}{planet}.json')
    old = [e['id'] for e in index]
    at = max(i for i, e in enumerate(index) if e['id'] == planet or e.get('of') == planet) + 1
    new = []
    for i, m in enumerate(page.get('moons', {}).get('cards', [])):
        if m['id'] in old:
            continue
        index.insert(at, {'id': m['id'], 'kind': 'moon', 'en': m['name']['en'], 'ru': m['name']['ru'], 'of': planet})
        at += 1
        new.append((m['id'], i))
    where = {e['id']: n for n, e in enumerate(index)}
    for e in log:
        e['paths'] = ['.'.join([str(where[old[int(p.split('.')[0])]]), *p.split('.')[1:]]) for p in e['paths']]
    for id, i in new:
        for k in ('en', 'ru'):
            found = [e for e in plog if f'moons.cards.{i}.name.{k}' in e['paths']]
            assert found, f'{id}: no source for the name ({k}) in the log of {planet}'
            log += [{**e, 'paths': [f'{where[id]}.{k}']} for e in found]
    with open(ROOT + 'index.json', 'w', encoding='utf8') as f:
        json.dump(index, f, ensure_ascii=False, indent=2)
        f.write('\n')
    with open(LOGS + 'index.json', 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False) for e in log) + '\n]\n')
    print(planet, 'added:', [x for x, _ in new])

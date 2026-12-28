"""Emil Nolde is protected by copyright in the EU until 31 December 2026: until then his page and pictures must not be pushed.
python3 dev/nolde.py hold     moves them to dev/held-back/ (ignored by git) and takes the links to him out of the other pages
python3 dev/nolde.py restore  (from 1 January 2027) puts everything back; afterwards: npm run art:index, node scripts/validate-art.ts, commit
"""
import datetime, json, os, shutil, sys

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HELD = 'dev/held-back'
ID = 'emil-nolde'
FILES = [f'src/categories/art/data/artists/{ID}.json', f'dev/sources/art/{ID}.json', f'public/media/art/{ID}']
GROUP = 'src/categories/art/data/groups/die-bruecke.json'
LOG = 'dev/sources/art/die-bruecke.json'
FRIEND = 'src/categories/art/data/artists/karl-schmidt-rottluff.json'
LINKS = 'src/categories/art/countries.ts'
load = lambda f: json.load(open(f))


def save(f, d, log=False):
    with open(f, 'w') as o:
        o.write('[\n' + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False) for e in d) + '\n]\n' if log else json.dumps(d, ensure_ascii=False, indent=2) + '\n')


def swap(f, a, b):
    t = open(f).read()
    assert a in t, (f, a)
    open(f, 'w').write(t.replace(a, b))


if sys.argv[1:] == ['hold']:
    os.makedirs(HELD, exist_ok=True)
    g, log = load(GROUP), load(LOG)
    assert g['artists'][-1]['id'] == ID, 'Nolde must be the last artist of the group'
    path = f'artists.{len(g["artists"]) - 1}.note'
    save(f'{HELD}/links.json', {'artist': g['artists'].pop(), 'log': [e for e in log if path in e['paths']]})
    save(GROUP, g)
    save(LOG, [e for e in log if path not in e['paths']], log=True)
    p = load(FRIEND)
    next(x for x in p['people'] if x.get('id') == ID).pop('id')
    save(FRIEND, p)
    swap(LINKS, "'DNK', ", '')
    for f in FILES:
        shutil.move(f, f'{HELD}/' + f.replace('/', '__'))
elif sys.argv[1:] == ['restore']:
    assert datetime.date.today() >= datetime.date(2027, 1, 1), 'not before 1 January 2027'
    for f in FILES:
        shutil.move(f'{HELD}/' + f.replace('/', '__'), f)
    held, g = load(f'{HELD}/links.json'), load(GROUP)
    path = f'artists.{len(g["artists"])}.note'
    g['artists'].append(held['artist'])
    save(GROUP, g)
    save(LOG, load(LOG) + [{**e, 'paths': [path]} for e in held['log']], log=True)
    p = load(FRIEND)
    for i, x in enumerate(p['people']):
        if x['name'] == 'Emil Nolde':
            p['people'][i] = {'tie': x['tie'], 'name': x['name'], 'id': ID, **{k: v for k, v in x.items() if k not in ('tie', 'name')}}
    save(FRIEND, p)
    swap(LINKS, "'JPN'", "'DNK', 'JPN'")
    print('restored')
else:
    print(__doc__)

"""How widely known is a person? Counts the Wikipedia languages with an article about them (Wikidata) and writes the number
into the people's files ("wikis"). Only used to choose who is shown first; it is never shown. python3 dev/timeline_fame.py [id …]
Without ids: everybody who has no number yet. The article is the English Wikipedia page named in the person's source log."""
import glob, json, os, re, sys, time
from urllib.parse import unquote, urlencode

from commons import curl  # polite requests, with the app's name
from timeline_build import DATA, LOGS

ids = sys.argv[1:] or sorted(i for p in glob.glob(f'{DATA}/people/*.json') if 'wikis' not in json.load(open(p, encoding='utf8')) for i in [os.path.basename(p)[:-5]])
titles = {}
for i in ids:
    for e in json.load(open(f'{LOGS}/{i}.json', encoding='utf8')):
        m = 'born' in e['paths'] and next((m for s in e['sources'] if (m := re.match(r'https://(en|ka|ru)\.wikipedia\.org/wiki/([^?#]+)', s['url']))), None)
        if m:
            titles[i] = (m[1], unquote(m[2]).replace('_', ' '))
    if i not in titles:  # else the page that the log uses most
        used = re.findall(r'https://(en)\.wikipedia\.org/wiki/([^?#"]+)"', open(f'{LOGS}/{i}.json', encoding='utf8').read())
        if used:
            lang, t = max(set(used), key=used.count)
            titles[i] = (lang, unquote(t).replace('_', ' '))
            continue
        print(f'{i}: no Wikipedia page in the log of "born"')
for i, (lang, title) in titles.items():
    q = json.loads(curl('https://www.wikidata.org/w/api.php?' + urlencode({'action': 'wbgetentities', 'format': 'json', 'sites': f'{lang}wiki', 'titles': title, 'normalize': 1, 'props': 'sitelinks|claims'})))
    e = next(iter(q['entities'].values()))
    links = [k for k in e.get('sitelinks', {}) if k.endswith('wiki') and k not in ('commonswiki', 'specieswiki', 'metawiki')]
    human = any(c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') == 'Q5' for c in e.get('claims', {}).get('P31', []))
    if not links or not human:
        print(f'{i}: "{title}" is not a person on Wikidata, check the page')
        continue
    p = f'{DATA}/people/{i}.json'
    d = json.load(open(p, encoding='utf8'))
    d['wikis'] = len(links)
    with open(p, 'w', encoding='utf8') as out:
        out.write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
    print(f'{i}: {len(links)}')

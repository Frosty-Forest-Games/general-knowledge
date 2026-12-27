"""Writes an Art file and its source log together, so every fact stands next to its source. Works like
dev/solar_build.py (read its first lines): f(value, says, src(url, quote)), t(text, (covers, says, src(…)), …).

    import sys; sys.path.insert(0, 'dev')
    from art_build import f, t, src, artist, group, compare
    artist({'id': 'vermeer', …})      -> src/categories/art/data/artists/vermeer.json + dev/sources/art/vermeer.json
    group({'id': 'delft', …})         -> …/groups/delft.json
    compare({'id': 'compare', 'sets': […], 'confused': […]})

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

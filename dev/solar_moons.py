"""The list "All other known moons" of a planet's page, from official tables, never by hand.

In a build file:   from solar_moons import others
                   'moons': {…, 'cards': […], 'others': others('jupiter', ['Io', 'Europa', …])}   (the moons that have a card)
Alone, to look:    python3 dev/solar_moons.py jupiter

Names and years of discovery: NASA/JPL's discovery table. Diameters: twice JPL's mean radius; where JPL has none, twice the
radius (or the mean of the three radii) in NASA's satellite fact sheet; otherwise none. Every moon gets its own log entry.
"""
import os, re, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '../scripts')]
import source_pages as sp
from solar_build import _Fact, src

DISCOVERY = 'https://ssd.jpl.nasa.gov/sats/discovery.html'
PHYSICAL = 'https://ssd.jpl.nasa.gov/sats/phys_par/'
SHEET = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/%ssatfact.html'
SHEETS = {'jupiter': 'jovian', 'saturn': 'saturnian', 'uranus': 'uranian', 'neptune': 'neptunian'}


def page(url):
    sp.fetch([url], 90)
    lines = [l.lstrip('\x01\x02').strip() for l in sp.lines(url) or []]
    assert lines, f'{url} could not be opened'
    return lines


def rounded(km):
    return round(km) if km >= 10 else round(km, 1) if km % 1 else int(km)


def table(planet):
    """All moons of the planet: (name, year, log sources, km, how km was calculated)."""
    P = planet.capitalize()
    lines = page(DISCOVERY)
    at = next(i for i, l in enumerate(lines) if l.startswith(f'Satellites of {P}:'))
    head, total = lines[at], int(lines[at].rsplit(':', 1)[1])
    radii = {m[1]: (m[2], l) for l in page(PHYSICAL) if (m := re.match(rf'{P} \| (.+?) \| \d+ \| [^|]*\| ([\d.]+) ', l))}
    sheet, url = {}, SHEET % SHEETS[planet]
    for l in page(url):
        # "Himalia (VI) | 0.095 | 85 | | 0.03": mass, radius; the second table (orbits) comes later and is not wanted.
        m = re.match(r'(\S[^|(]*?)(?: \(([^)]*)\))? \| ([\d.]*) ?\| ([\d.]+(?: x [\d.]+)*)(?: \||$)', l)
        if m and m[1] not in sheet:
            sheet[m[1]] = (m[4], l)
            for other in (m[2] or '').split(', '):
                sheet.setdefault(other.strip(), (m[4], l))
    out = []
    for l in lines[at + 1 :]:
        if l.startswith('Satellites of'):
            break
        m = re.match(r'(?:([IVXLCDM]+) \| )?(?:(.*?) \| )??(?:(S/\d{4} [A-Z] ?\d+)[^|]* \| |\| )?((?:1[6-9]|20)\d\d)(?:, \d{4})? \| ([^|,]+)', l)
        if not m:
            continue
        # A moon seen, lost and found again ("1975, 2000"): the first year.
        name = (m[2] or '').strip(' |') or m[3]
        # The quote: the heading of the table and the row up to the first discoverer.
        sources, km, calc = [src(DISCOVERY, f'{head} … {l[: m.end(5)].strip()}')], None, None
        if name in radii:
            r, row = radii[name]
            km, calc = rounded(2 * float(r)), f'2 × the mean radius of {r} km'
            sources.append(src(PHYSICAL, f'Mean Radius | (km) … {" | ".join(row.split(" | ")[:5])}'))
        elif name in sheet:
            r, row = sheet[name]
            n = [float(x) for x in r.split(' x ')]
            km = rounded(2 * (n[0] * n[1] * n[2]) ** (1 / 3) if len(n) == 3 else 2 * n[0])
            calc = f'2 × the radius of {r} km' if len(n) == 1 else f'2 × the mean (cube root of the product) of the radii {r} km'
            sources.append(src(url, row))
        out.append((name, int(m[4]), sources, km, calc))
    assert len(out) == total, f'{planet}: {len(out)} rows read, the table says {total}'
    return out


def others(planet, cards):
    """For the page: every moon without a card, in the table's order."""
    rows = table(planet)
    names = {r[0] for r in rows}
    assert not set(cards) - names, f'not in the table: {set(cards) - names}'

    def moon(name, year, sources, km, calc):
        says = f'{name}, discovered in {year}'
        row = {'name': _Fact(name, [{'says': says, 'sources': sources[:1]}]), 'km': None, 'year': _Fact(year, [{'says': says, 'sources': sources[:1]}])}
        if km is not None:
            row['km'] = _Fact(km, [{'says': f'{name}: {km} km across', 'calc': calc, 'sources': sources[1:]}])
        return row

    return {'asOf': time.strftime('%Y-%m-%d'), 'list': [moon(*r) for r in rows if r[0] not in cards]}


if __name__ == '__main__':
    rows = table(sys.argv[1])
    print(len(rows), 'moons,', sum(r[3] is not None for r in rows), 'with a diameter')
    for r in rows:
        print(r[0], '|', r[1], '|', r[3], '|', r[4], '|', r[2][0]['quote'].split(' … ')[1])

"""Opens every link of a source log and confirms that the supporting text is on the page.

npm run data:verify -- KEN ETH mars     confirm the quotes, fill in the sources' names
npm run data:verify -- --fill KEN       also look for the page's own words where a source has no quote yet

What the script confirms gets "seen": the day. What it can't confirm goes on the list dev/source-check/{ISO3}.md,
to be checked by opening and reading the page (then: correct the quote, or add "read": the day).
"""
import json, os, re, sys, time
from urllib.parse import unquote, urlsplit
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import source_pages as sp
import quote_match as qm
import find_quotes as fq

SITES = json.load(open(os.path.join(sp.ROOT, 'scripts/source-sites.json'), encoding='utf8'))
TODAY = time.strftime('%Y-%m-%d')
LANG = {'fr': 'French', 'de': 'German', 'es': 'Spanish', 'pt': 'Portuguese', 'ru': 'Russian', 'it': 'Italian', 'ar': 'Arabic', 'nl': 'Dutch', 'uk': 'Ukrainian', 'pl': 'Polish', 'sw': 'Swahili', 'ja': 'Japanese', 'zh': 'Chinese', 'ko': 'Korean', 'tr': 'Turkish', 'fa': 'Persian', 'he': 'Hebrew', 'sv': 'Swedish', 'da': 'Danish', 'no': 'Norwegian', 'fi': 'Finnish', 'cs': 'Czech', 'ro': 'Romanian', 'el': 'Greek', 'hu': 'Hungarian', 'vi': 'Vietnamese', 'ca': 'Catalan', 'sr': 'Serbian', 'hr': 'Croatian', 'bg': 'Bulgarian', 'id': 'Indonesian', 'am': 'Amharic', 'so': 'Somali'}


def site(url):
    """The entry of a website in scripts/source-sites.json, or None. An archived page counts as the page it is a copy of."""
    m = re.match(r'https?://web\.archive\.org/web/[^/]+/(https?://.+)', url)
    url = m[1] if m else url
    parts = sp.host(url).split('.')
    # A host that anyone can put files on: only one publisher's folder is accepted ("host/folder").
    if (k := '.'.join(parts) + '/' + (re.sub(r'^https?://[^/]*/?', '', url).split('/')[0])) in SITES:
        return SITES[k] | {'site': k}
    for i in range(len(parts) - 1):
        if (k := '.'.join(parts[i:])) in SITES:
            return SITES[k] | {'site': k}


_names = {}


def name(url):
    s = site(url) or {}
    if sp.is_wikimedia(url):
        sub = sp.host(url).split('.')[0]
        lang = f' ({LANG[sub]})' if sub in LANG else ''
        old = re.search(r'[?&]title=([^&]+)&oldid=', url)
        title = unquote(old[1] if old else urlsplit(url).path.rsplit('/wiki/', 1)[-1]).replace('_', ' ').removeprefix('File:')
        if old:
            title += ' (earlier version)'
        return f"{s.get('name', 'Wikimedia')}{lang}: {title}"[:120]
    if s.get('name'):
        return s['name']
    h = s.get('site') or sp.host(url)
    if h not in _names:
        own = re.sub(r'\s+', ' ', sp.title_of(url).split('## ')[0]).strip()
        _names[h] = own if 3 <= len(own) <= 60 and not re.search(r'https?:|^home', own, re.I) else h
    return _names[h]


# Notices of AI-written text (fact rule 5), in squeezed form: Wikipedia's warning box, and sites that say it themselves.
AI = re.compile(r'toincorporatetextfromalargelanguagemodel|producedby\w{0,30}automatedainewsroom|thisarticlewas(?:written|generated)byai')


def verify(iso, fill=False, seconds=50):
    p = os.path.join(sp.ROOT, 'dev/sources', fq.log_folder(iso), iso + '.json')
    log = json.load(open(p, encoding='utf8'))
    files = fq.load(iso)
    urls = [s if isinstance(s, str) else s['url'] for e in log for s in e['sources']]
    left = sp.fetch(urls, seconds)
    open_, done = [], 0
    for n, e in enumerate(log):
        e['sources'] = [{'url': s, 'checked': e.get('opened', TODAY)} if isinstance(s, str) else s for s in e['sources']]
        e.pop('opened', None)
        near = {}
        if not any(s.get('quote') for s in e['sources']):
            if not (fill and fill_quotes(e, files)):
                near = {u: q for u, q, *_ in fq.judge(e, files)[1]}  # not good enough for the script; a person can judge it
        for s in e['sources']:
            s['name'] = name(s['url'])
            st = site(s['url'])
            why = None
            if not st or st['type'] == 'no':
                why = 'this site is ' + ('not in scripts/source-sites.json yet' if not st else 'not an accepted source')
            elif not s.get('quote'):
                why = 'no quote'
            else:
                pg = fq.page(s['url'])
                s.pop('ai', None)
                if pg and AI.search(pg[1]):
                    s['ai'] = True
                    why = 'the page says or warns that (part of) its text is written by AI: use another source, or for Wikipedia its version of November 2022 (…/w/index.php?title=…&oldid=…)'
                elif not pg:
                    m = sp.meta(s['url'])
                    why = None if s.get('read') else 'the script could not open the page' + (f" ({m['status']})" if m and m['status'] != 200 else '')
                elif qm.on_page(s['quote'], pg[1]):
                    s['seen'] = TODAY
                    s.pop('read', None)
                else:
                    s.pop('seen', None)
                    why = None if s.get('read') else 'the quote is not on the page in these words'
            if why:
                open_.append((n, e, s, why, near.get(s['url'])))
            else:
                done += 1
        nums = missing_numbers(e, files)
        if nums and not e.get('read') and not e.get('calc'):
            open_.append((n, e, e['sources'][0], 'not in the quotes: ' + ', '.join(nums), None))
    save(p, log, iso.startswith('timeline/'))
    os.makedirs(os.path.join(sp.ROOT, 'dev/source-check'), exist_ok=True)
    os.makedirs(os.path.dirname(os.path.join(sp.ROOT, 'dev/source-check', iso)), exist_ok=True)
    with open(os.path.join(sp.ROOT, 'dev/source-check', iso + '.md'), 'w', encoding='utf8') as f:
        f.write(f'# {iso}: to be checked by opening and reading the page ({len(open_)})\n')
        for n, e, s, why, close in open_:
            f.write(f"\n- entry {n}, `{e['paths'][0]}`: {why}\n  claim: {e.get('covers') or e['says']}\n  quote: {s.get('quote', '-')}{f' (closest passage: {close})' if close else ''}\n  {s['url']}\n")
    print(f'{iso}: {done} sources confirmed, {len(open_)} to be read by hand (dev/source-check/{iso}.md)' + (f', {left} pages not opened yet: run again' if left else ''))
    return len(open_)


def save(p, log, shared):
    """Writes the log back. A Timeline log may have been changed by somebody else in the meantime: only what was found out here is added to it."""
    if not shared:
        with open(p, 'w', encoding='utf8') as f:
            f.write(dumps(log))
        return
    import fcntl
    os.makedirs(os.path.join(sp.ROOT, 'dev/page-cache'), exist_ok=True)
    with open(os.path.join(sp.ROOT, 'dev/page-cache/timeline.lock'), 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        result = {(s['url'], s.get('quote')): s for e in log for s in e['sources']}
        now = json.load(open(p, encoding='utf8'))
        for e in now:
            for s in e['sources']:
                r = result.get((s['url'], s.get('quote')))
                if r:
                    for k in ('name', 'seen', 'ai'):
                        s.pop(k, None)
                        if k in r:
                            s[k] = r[k]
                    if 'read' not in r:
                        s.pop('read', None)
        with open(p + '.new', 'w', encoding='utf8') as f:
            f.write(dumps(now))
        os.replace(p + '.new', p)


def missing_numbers(e, files):
    """Figures of the fact that are in none of its quotes (rounded and calculated ones are for a person to judge)."""
    have = set()
    for s in e['sources']:
        have |= qm.Page._toks(s.get('quote', ''))
    if not have or e.get('rule'):
        return []
    want, exact = [], []
    for p in e['paths']:
        try:
            v = fq.leaf(files, p)
        except (KeyError, IndexError, TypeError):
            continue
        if isinstance(v, (int, float)) and not isinstance(v, bool) and not p.endswith('.rank'):
            exact.append(f'{abs(v):g}' if isinstance(v, float) and v < 1e5 else str(abs(v)))
    if e.get('covers'):
        # Decades (1480s) and the year of the page itself are left out.
        want += [n for n in qm.strict_numbers(re.sub(r'\b\d{4}s', '', e['covers'])) if len(n) >= 3 and n not in {s.get('checked', '')[:4] for s in e['sources']}]
    return sorted({n for n in [*exact, *(n for w in want for n in qm.strict_numbers(w))] if '#' + n not in have and not qm.near_num('#' + n, have) and not any('#' + f'{float(n) / k:.10g}' in have for k in (1000, 1e6) if float(n) >= 1000)})


def fill_quotes(e, files):
    """Finds the page's own words; accepted sites first, the others only to know that the claim is there."""
    urls = [s['url'] for s in e['sources']]
    day = {s['url']: s.get('checked', TODAY) for s in e['sources']}
    good = [u for u in urls if (st := site(u)) and st['type'] != 'no']
    for group in ([good, urls] if len(good) < len(urls) else [urls]):
        if not group:
            continue
        state, found = fq.judge(e | {'sources': group}, files)
        if state == 'found':
            e['sources'] = [{'url': u, 'quote': q, 'checked': day[u]} for u, q, *_ in found]
            rest = [u for u in urls if u not in {x[0] for x in found}]
            if rest:
                e['also'] = rest  # read as well, not needed to support the fact
            return True
    return False


def dumps(log):
    order = ['paths', 'covers', 'says', 'rule', 'calc', 'doubtful', 'sources', 'also']
    inner = ['name', 'url', 'quote', 'checked', 'seen', 'read']
    clean = []
    for e in log:
        x = {k: e[k] for k in order if k in e} | {k: v for k, v in e.items() if k not in order}
        x['sources'] = [{k: s[k] for k in inner if k in s} | {k: v for k, v in s.items() if k not in inner} for s in e['sources']]
        clean.append(x)
    return '[\n' + ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in clean) + '\n]\n'


if __name__ == '__main__':
    args = sys.argv[1:]
    fill = '--fill' in args
    for iso in [a for a in args if not a.startswith('-')]:
        verify(iso, fill)

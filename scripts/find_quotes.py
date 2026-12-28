"""Finds the page's own words for log entries that only have our summary of them ("says").
Used once for the logs from before 25 Dec 2026; a passage is only accepted when it holds the numbers and names of the entry.
python3 -I scripts/find_quotes.py ISO3 [show n]"""
import json, os, random, re, sys
from urllib.parse import unquote
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import source_pages as sp
import quote_match as qm

DATA = os.path.join(sp.ROOT, 'src/categories/countries/data')
SOLAR = os.path.join(sp.ROOT, 'src/categories/solar-system/data')
is_solar = lambda page: os.path.exists(os.path.join(SOLAR, page + '.json'))  # a page of the Solar System: mars

ART = os.path.join(sp.ROOT, 'src/categories/art/data')
# The Art section's file with this name (an artist, a school, "compare"), or None.
art_file = lambda page: next((p for d in ('artists', 'groups', '') if os.path.exists(p := os.path.join(ART, d, page + '.json')) and page != 'index'), None)
# The folder of a page's source log inside dev/sources.
log_folder = lambda page: 'solar-system' if is_solar(page) else 'art' if art_file(page) else ''


def leaf(files, path):
    pre, _, rest = path.rpartition(':')
    node = files[pre]
    for k in rest.split('.'):
        node = node[int(k)] if isinstance(node, list) else node[k]
    return node


def load(iso):
    if iso.startswith('timeline/'):  # a page of the Timeline: timeline/1884, timeline/ongoing, timeline/leo-tolstoy
        d, i = os.path.join(sp.ROOT, 'src/categories/timeline/data'), iso[9:]
        return {'': json.load(open(next(p for p in (f'{d}/years/{i}.json', f'{d}/people/{i}.json', f'{d}/{i}.json') if os.path.exists(p)), encoding='utf8'))}
    if is_solar(iso):
        return {'': json.load(open(os.path.join(SOLAR, iso + '.json'), encoding='utf8'))}
    if art_file(iso):
        return {'': json.load(open(art_file(iso), encoding='utf8'))}
    r = lambda p: json.load(open(os.path.join(DATA, p), encoding='utf8')) if os.path.exists(os.path.join(DATA, p)) else {}
    return {'': r(f'{iso}.json'), 'gov': r(f'gov/{iso}.json'), 'official': r(f'official/{iso}.json')}


_pages = {}
# For the pages that state a pronunciation rule: the sentence that states it, chosen by reading the page.
RULES = {unquote(k): v for k, v in json.load(open(os.path.join(sp.ROOT, 'scripts/rule-quotes.json'), encoding='utf8')).items()}


def rule_quotes(entry):
    out = []
    for url in entry['sources']:
        url = url if isinstance(url, str) else url['url']
        if unquote(url.split('#')[0]) not in RULES or not (pg := page(url)):
            continue
        parts = [next((t for t, _ in pg[0].segs if qm.squeeze(f) in qm.squeeze(t)), None) for f in RULES[unquote(url.split('#')[0])].split(' | ')]
        if all(parts) and qm.on_page(q := ' … '.join(parts), pg[1]):
            out.append([url, q, {'#rule'}, set()])
    return out


def page(url):
    if url not in _pages:
        if len(_pages) > 400:
            _pages.clear()
        l = sp.lines(url)
        _pages[url] = (qm.Page(l), qm.page_squeeze(l) + qm.squeeze(sp.pdf_running_text(url)), english(l)) if l else None
    return _pages[url]


def english(lines):
    t = ' '.join(lines)[:60000].casefold()
    return len(re.findall(r'\b(the|and|of|was|with|from)\b', t)) > 0.03 * max(1, len(t.split()))


# Words of our own remarks that are not part of the claim.
REMARK = re.compile(r"""\b(Wikidata|Wikipedia|Wiktionary|Commons|P\d{2,4}|Q\d{2,}|part_of|name=|census|IPA|January|February|March|April|May|June|July|August|September|October|November|December|Census|English|Russian|Page|Table)\b""")


def tidy(says):
    says = re.sub(r"\{\{(?:lang|langx|transl|IPA)[^|{}]*\|(?:[a-z-]{2,8}\|)?([^{}]*)\}\}", lambda m: m[1].replace('|', ' '), says)
    return re.sub(r'[{}*=|]+', ' ', REMARK.sub(' ', says)).strip()


def coordinates(entry, files):
    """A map pin: the page must give the same spot (to about a kilometre)."""
    try:
        lat, lon = (float(leaf(files, re.sub(r'\.(lat|lon)$', x, entry['paths'][0]))) for x in ('.lat', '.lon'))
    except (KeyError, IndexError, TypeError, ValueError):
        return None
    for url in entry['sources']:
        url = url if isinstance(url, str) else url['url']
        pg = page(url)
        if not pg:
            continue
        for t, _ in pg[0].segs:
            if len(t) > 400 or not ('°' in t or re.search(r'\d\.\d{2}', t)):
                continue
            ns = [float(n) for n in qm.numbers(t) if '.' in n]
            if any(abs(n - abs(lat)) < 0.01 for n in ns) and any(abs(n - abs(lon)) < 0.01 for n in ns) and qm.on_page(t, pg[1]):
                return 'found', [[url, t, {'#'}, set()]]
    return None


def judge(entry, files):
    """(state, sources): 'found', 'weak' (something of the claim is not in the passages) or 'closed' (no page readable)."""
    if re.search(r'\.(lat|lon)$', entry['paths'][0]) and (c := coordinates(entry, files)):
        return c
    says = tidy(entry['says'])
    if re.match(r'(as above|same|see )', says, re.I) or not says:
        try:
            v = leaf(files, entry['paths'][0])
        except (KeyError, IndexError, TypeError):
            v = ''
        says = entry.get('covers') or (str(v) if isinstance(v, (str, int, float)) else '')
        if not says:
            return 'weak', []
    if entry.get('rule') and (rules := rule_quotes(entry)):
        a = attempt(entry | {'sources': [s for s in entry['sources'] if (s if isinstance(s, str) else s['url']) not in {r[0] for r in rules}]}, says, files)
        # The rule applied to the spelling is the support; the page of the word itself is kept when it says something too.
        return 'found', rules + (a[1] if a[0] == 'found' else [])
    a = attempt(entry, says, files)
    if a[0] == 'weak' and entry.get('covers') and not entry.get('rule'):
        b = attempt(entry, entry['covers'], files)  # our summary can be a remark about the page; then the claim itself
        if b[0] == 'found':
            return b[:2]
    if a[0] == 'weak' and not entry.get('covers') and not entry.get('rule') and re.search(r'\.(name|text|en|title|location|role)$', entry['paths'][0]):
        v = str(leaf(files, entry['paths'][0]))
        n = ' '.join(qm._num.findall(entry['says'])[:2])
        for says in (f'{v} {n}', v) if len(v) > 5 else (f'{v} {n}',) if n else ():
            b = attempt(entry, says, files)
            if b[0] == 'found':
                return b[:2]
    return a[:2]


def attempt(entry, says, files):
    vals = []
    for p in entry['paths']:
        try:
            v = leaf(files, p)
        except (KeyError, IndexError, TypeError):
            continue
        if isinstance(v, (int, float)) and not isinstance(v, bool) and not re.search(r'\.(lat|lon|rank)$', p):
            vals.append(str(v))
    extra = entry.get('covers') or ' '.join(vals)
    words = {w for w in qm._word.findall(qm.norm(says)) if len(w) > 1 and w.casefold() not in qm.STOP and not qm._ipa.search(w)}
    ipa = qm.ipa_of(says)
    nums = {'#' + n for n in qm.strict_numbers(says)} | {'#' + n for v in vals for n in qm.strict_numbers(v)}
    # "2,356.2 thousand (2356200)": the page has one of the two.
    nums = {n for n in nums if not any(m != n and float(n[1:]) >= 1000 and float(m[1:]) and round(float(n[1:]) / float(m[1:]), 6) in (1000, 1e6) for m in nums)}
    names = {qm.stem(w) for w in words if w[0].isupper()}
    plain = {qm.stem(w) for w in words if not w[0].isupper()} - names
    out, opened, any_en = [], 0, False
    have, ipa_have = set(), set()
    for url in entry['sources']:
        url = url if isinstance(url, str) else url['url']
        pg = page(url)
        if not pg:
            continue
        opened += 1
        hit = qm.find(pg[0], says, extra, pg[2])
        if not hit or not qm.on_page(hit[0], pg[1]):
            continue
        q = hit[0]
        toks = qm.Page._toks(q)
        got = {x for x in nums | names | plain if x in toks or (x[0] == '#' and (qm.near_num(x, toks) or qm.in_thousands(x, toks)))}
        sq = qm.squeeze_ipa(q)
        got_ipa = {w for w in ipa if qm.squeeze_ipa(w) in sq}
        out.append([url, q, got, got_ipa])
        any_en |= pg[2]
    if not opened:
        return 'closed', [], 0
    # Keep the pages that add something; the best one first.
    size = lambda g: sum(3 if x[0] == '#' else 1.6 if x in names else 1 for x in g)
    out.sort(key=lambda o: -(size(o[2]) + 4 * len(o[3])))
    keep = []
    for o in out:
        if not keep or (o[2] - have and size(o[2] - have) >= 1.6) or o[3] - ipa_have or size(o[2]) >= 0.7 * size(have):
            keep.append(o)
            have |= o[2]
            ipa_have |= o[3]
    if not keep:
        return 'weak', [], 0
    # Names in the page's own title need not be repeated in the passage.
    title = {qm.stem(w) for o in keep for w in qm._word.findall(qm.norm(sp.title_of(o[0]) + ' ' + unquote(o[0].rsplit('/', 1)[-1]).replace('_', ' ')))}
    if have & (nums | names) - title or len(have & plain) >= 2:
        have = have | (names & title)
    want = nums | names | (plain if any_en else set())
    if ipa:
        ok = ipa_have == ipa and (not names or len(names & have) >= 0.5 * len(names) or True)
        return ('found' if ok else 'weak'), keep, len(ipa_have) / len(ipa)
    total = size(want)
    score = size(have & want) / total if total else 0
    strong = 2 * len(nums) + len(names)
    # The figures of the claim itself must all be there; of the rest of our summary most.
    key = {'#' + n for n in qm.strict_numbers(extra)} & nums
    ok = key <= have and len(nums & have) >= 0.7 * len(nums) and (not names or len(names & have) >= 0.6 * len(names)) and score >= (0.6 if strong >= 2 else 0.7)
    ok = ok and (strong > 0 or len(plain & have) >= 2 or (plain and plain <= have))
    return ('found' if ok else 'weak'), keep, score


if __name__ == '__main__':
    from collections import Counter
    iso = sys.argv[1]
    log = json.load(open(os.path.join(sp.ROOT, 'dev/sources', iso + '.json'), encoding='utf8'))
    files = load(iso)
    res = [(e, *judge(e, files)) for e in log if e.get('says')]
    print(iso, len(res), Counter(s for _, s, _ in res))
    if len(sys.argv) > 2:
        random.seed(int(sys.argv[4]) if len(sys.argv) > 4 else 1)
        pool = [r for r in res if r[1] == sys.argv[2]]
        for e, s, o in random.sample(pool, min(len(pool), int(sys.argv[3]))):
            print('\n*', e['paths'][0], '|', (e.get('covers') or '')[:140], '\n  SAYS', e['says'][:200], '| RULE ' + e['rule'] if e.get('rule') else '')
            for x in o:
                print('   ', x[0][8:60], '::', x[1][:420])

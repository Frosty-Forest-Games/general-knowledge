"""Opens web pages for the source check and keeps a copy of each (dev/page-cache/, not in git).

One request at a time per website, with a pause; Wikimedia at most 100 a minute. A page that refuses is not
asked again in the same way: it goes on the list of pages to be read by a person.
"""
import fcntl, gzip, hashlib, html, json, os, re, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'dev', 'page-cache')
APP_AGENT = 'GeneralKnowledgeApp/1.0 (https://frosty-forest-games.github.io/general-knowledge/; non-commercial learning app; source check)'
WIKIMEDIA = re.compile(r'(^|\.)(wikipedia|wikidata|wikimedia|wiktionary|wikisource|wikivoyage|wikiquote|wikibooks)\.org$')
MAX_BYTES = 25_000_000

bare = lambda url: url.split('#')[0]
host = lambda url: (urlsplit(url).hostname or '').removeprefix('www.')
is_wikimedia = lambda url: bool(WIKIMEDIA.search(host(url)))


def _base(url):
    h = hashlib.md5(bare(url).encode()).hexdigest()
    return os.path.join(CACHE, h[:2], h)


def meta(url):
    try:
        with open(_base(url) + '.json', encoding='utf8') as f:
            return json.load(f)
    except FileNotFoundError:
        return None


def _save(url, status, raw=None, kind=''):
    b = _base(url)
    os.makedirs(os.path.dirname(b), exist_ok=True)
    if raw is not None:
        with gzip.open(b + '.gz', 'wb', 6) as f:
            f.write(raw)
    with open(b + '.json', 'w', encoding='utf8') as f:
        json.dump({'url': bare(url), 'status': status, 'type': kind, 'day': time.strftime('%Y-%m-%d')}, f, ensure_ascii=False)


def _curl(urls, wikimedia, tmp):
    """Fetches a few addresses of one website over one connection; returns [(url, status, type, file)]."""
    cfg = ''
    for i, u in enumerate(urls):
        safe = quote(bare(u), safe=":/?&=%+,;@!$'()*~[]#")
        cfg += f'url = "{safe}"\noutput = "{tmp}.{i}"\n'
    r = subprocess.run(
        ['curl', '-sL', '--globoff', '--compressed', '--rate', '100/m' if wikimedia else '60/m', '-m', '100', '--connect-timeout', '15', '--speed-limit', '500', '--speed-time', '25', '--max-filesize', str(MAX_BYTES),
         '--proto', '=http,https', '-A', APP_AGENT if wikimedia else 'curl/8', '-w', '%{http_code}\t%{content_type}\t%{exitcode}\n', '-K', '-'],
        input=cfg, capture_output=True, text=True)
    lines = (r.stdout.split('\n') + [''] * len(urls))[: len(urls)]
    # A download that stopped halfway (exit code other than 0) counts as not opened.
    cut = lambda l: l.split('\t')[2:3] not in (['0'], [])
    return [(u, '000' if cut(l) else l.split('\t')[0] or '000', (l.split('\t') + [''])[1], f'{tmp}.{i}') for i, (u, l) in enumerate(zip(urls, lines))]


def _site(job):
    name, urls, deadline, begun = job
    # One program at a time per website, also when several checks run side by side.
    with open(os.path.join(CACHE, 'lock-' + hashlib.md5(name.encode()).hexdigest()[:8]), 'w') as lock:
        while True:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if time.time() > deadline:
                    return
                time.sleep(0.5)
        fresh = lambda u: os.path.exists(_base(u) + '.json') and os.path.getmtime(_base(u) + '.json') > begun  # another check just got it
        _site_locked(name, [u for u in urls if not fresh(u)], deadline)


def _site_locked(name, urls, deadline):
    wm = name == 'wikimedia'
    tmp = os.path.join(CACHE, f'part-{os.getpid()}-{hashlib.md5(name.encode()).hexdigest()[:8]}')
    refused = 0
    step = 40 if wm else 5
    for a in range(0, len(urls), step):
        if time.time() > deadline:
            return
        stop = False
        for u, status, kind, f in _curl(urls[a : a + step], wm, tmp):
            raw = open(f, 'rb').read() if os.path.exists(f) else b''
            if os.path.exists(f):
                os.remove(f)
            if status == '429':
                stop = True  # too many requests: leave this site alone until the next run
            elif status == '200' and raw:
                _save(u, 200, raw, kind)
                refused = 0
            else:
                _save(u, int(status) if status.isdigit() else 0)
                refused += status in ('401', '403', '000')
        if stop:
            print(f'{name}: asks us to slow down; the rest waits for the next run', flush=True)
            return
        if refused >= 6 and not wm:  # the site doesn't want programs: don't keep knocking
            for u in urls[a + step :]:
                _save(u, 403)
            return


def _cut_off(url, m):
    """A PDF whose end is missing: the download stopped halfway."""
    if 'pdf' not in (m.get('type') or ''):
        return False
    with gzip.open(_base(url) + '.gz') as f:
        return b'%%EOF' not in f.read()[-4096:]


def fetch(urls, seconds=50, again=False):
    """Fetches what isn't in the cache yet; returns how many pages are still missing (run again for those)."""
    os.makedirs(CACHE, exist_ok=True)
    jobs = {}
    for u in dict.fromkeys(bare(u) for u in urls):
        m = meta(u)
        if m is None or (again and (m['status'] != 200 or _cut_off(u, m))):
            jobs.setdefault('wikimedia' if is_wikimedia(u) else host(u), []).append(u)
    deadline = time.time() + seconds
    with ThreadPoolExecutor(12) as pool:
        list(pool.map(_site, [(k, v, deadline, deadline - seconds) for k, v in sorted(jobs.items(), key=lambda kv: -len(kv[1]))]))
    return sum(meta(u) is None for u in {bare(u) for u in urls})


# ---------- Page to text ----------
BLOCK = re.compile(r'</?(p|div|li|ul|ol|dl|dt|dd|h[1-6]|section|article|header|footer|nav|table|tbody|thead|caption|figure|figcaption|blockquote|pre|form|option|br|hr|tr|main|aside|title)\b[^>]*>', re.I)
DROP = re.compile(r'<!--.*?-->|<(script|style|noscript|svg|template)\b.*?</\1\s*>|<sup[^>]*class="[^"]*reference[^"]*".*?</sup>|<span class="mw-editsection".*?</span>\s*</span>', re.S | re.I)


def to_lines(raw, kind='', url=''):
    """The page's text: one line per paragraph, list item or table row (cells joined with " | ")."""
    if raw[:5] == b'%PDF-' or 'pdf' in kind:
        r = subprocess.run(['pdftotext', '-layout', '-', '-'], input=raw, capture_output=True)
        text = r.stdout.decode('utf8', 'replace')
        paras = re.split(r'\n\s*\n', text)
        out = []
        for p in paras:
            rows = [re.sub(r'\s{3,}', ' | ', l.strip()) for l in p.split('\n') if l.strip()]
            out += rows if any(' | ' in l for l in rows) else [re.sub(r'(?<=\w)-\s(?=[a-zà-ž])', '', ' '.join(rows))]
        return [re.sub(r'\s+', ' ', l).strip() for l in out if l.strip()]
    cs = re.search(rb'charset=["\']?([\w-]+)', raw[:4000]) or re.search(r'charset=([\w-]+)', kind)
    cs = cs[1] if cs else 'utf8'
    try:
        x = raw.decode(cs.decode() if isinstance(cs, bytes) else cs, 'replace')
    except LookupError:
        x = raw.decode('utf8', 'replace')
    if 'html' not in kind and '<html' not in x[:2000].lower() and '<body' not in x[:5000].lower():
        return [re.sub(r'\s+', ' ', l).strip() for l in x.split('\n') if l.strip()]
    metas = re.findall(r'<meta[^>]+(?:name|property)="(?:og:)?(?:description|title)"[^>]*content="([^"]{15,})"', x)
    lead = re.findall(r'"articleBody"\s*:\s*"((?:[^"\\]|\\.){40,})"', x)
    x = DROP.sub(' ', x)
    x = re.sub(r'\s+', ' ', x)
    x = re.sub(r'</t[dh]>\s*(?=<t[dh]\b)', ' | ', x, flags=re.I)
    # The header row of a table is marked, so that a quoted row can carry its column names.
    x = re.sub(r'<tr\b[^>]*>((?:(?!</tr>|<td\b).)*?<th\b(?:(?!</tr>|<td\b).)*?<th\b(?:(?!</tr>|<td\b).)*?)</tr>', lambda m: '\n\x01' + m[1] + '\n', x, flags=re.I)
    x = re.sub(r'<table\b', '\n\x02\n<table', x, flags=re.I)
    x = BLOCK.sub('\n', x)
    x = html.unescape(re.sub(r'<[^>]*>', '', x))
    out = [re.sub(r'\s+', ' ', l).strip(' |') if not l or l[0] not in '\x01\x02' else l[0] + re.sub(r'\s+', ' ', l[1:]).strip(' |') for l in x.split('\n')]
    out = [l for l in out if l]
    out += [html.unescape(m) for m in metas]
    for b in lead:
        try:
            out += [html.unescape(p) for p in json.loads(f'"{b}"').split('\n') if p.strip()]
        except ValueError:
            pass
    return out


def _office(raw):
    """The kind of a spreadsheet or text document, or None."""
    if raw[:4] == b'\xd0\xcf\x11\xe0':
        return 'doc' if b'W\0o\0r\0d\0D\0o\0c\0u' in raw else 'xls'
    if raw[:2] == b'PK':
        head = raw[:3000] + raw[-6000:]
        return 'xlsx' if b'xl/' in head else 'docx' if b'word/' in head else 'ods' if b'opendocument.spreadsheet' in head else None
    return None


def _office_html(url, raw, kind):
    """A spreadsheet or document as a web page, made once by LibreOffice (macros never run)."""
    done = _base(url) + '.html.gz'
    if not os.path.exists(done):
        with tempfile.TemporaryDirectory() as d:
            with open(f'{d}/in.{kind}', 'wb') as f:
                f.write(raw)
            try:
                subprocess.run(['soffice', f'-env:UserInstallation=file://{d}/profile', '--headless', '--convert-to', 'html', '--outdir', d, f'{d}/in.{kind}'], capture_output=True, timeout=60)
                with open(f'{d}/in.html', 'rb') as f:
                    out = f.read()
            except (OSError, subprocess.TimeoutExpired):
                return None
        with gzip.open(done, 'wb', 6) as f:
            f.write(out)
    with gzip.open(done, 'rb') as f:
        return f.read()


def lines(url):
    """The text of a page in the cache as lines, or None if it couldn't be opened."""
    m = meta(url)
    if not m or m['status'] != 200:
        return None
    try:
        with gzip.open(_base(url) + '.gz', 'rb') as f:
            raw = f.read()
    except (OSError, EOFError):
        return None
    if (kind := _office(raw)):
        raw = _office_html(url, raw, kind)
        return to_lines(raw, 'text/html', url) if raw else None
    if raw[:2] == b'PK' or raw[:2] == b'\x1f\x8b':
        return None  # an archive: to be read by a person
    return to_lines(raw, m.get('type') or '', url)


def pdf_running_text(url):
    """A PDF's text in reading order: with columns, a sentence is not cut up by its neighbour. '' for other pages."""
    m = meta(url)
    if not m or m['status'] != 200:
        return ''
    try:
        with gzip.open(_base(url) + '.gz', 'rb') as f:
            raw = f.read()
    except (OSError, EOFError):
        return ''
    if raw[:5] != b'%PDF-':
        return ''
    t = subprocess.run(['pdftotext', '-', '-'], input=raw, capture_output=True).stdout.decode('utf8', 'replace')
    return re.sub(r'\s+', ' ', re.sub(r'(?<=\w)-\n(?=[a-zà-ž])', '', t))


def title_of(url):
    m = meta(url)
    if not m or m['status'] != 200:
        return ''
    try:
        with gzip.open(_base(url) + '.gz', 'rb') as f:
            head = f.read(200_000).decode('utf8', 'replace')
    except (OSError, EOFError):
        return ''
    site = re.search(r'<meta[^>]+property="og:site_name"[^>]+content="([^"]+)"|<meta[^>]+content="([^"]+)"[^>]+property="og:site_name"', head)
    t = re.search(r'<title[^>]*>(.*?)</title>', head, re.S | re.I)
    return html.unescape(((site[1] or site[2]) if site else '') + ' ## ' + re.sub(r'\s+', ' ', t[1] if t else '')).strip()


if __name__ == '__main__':  # python3 -I scripts/source_pages.py [seconds] [ISO3 …]: only fetch
    secs = int(sys.argv[1]) if len(sys.argv) > 1 else 50
    isos = sys.argv[2:] or sorted(f[:3] for f in os.listdir(os.path.join(ROOT, 'dev/sources')) if re.fullmatch(r'[A-Z]{3}\.json', f))
    todo = []
    for iso in isos:
        for e in json.load(open(os.path.join(ROOT, 'dev/sources', iso + '.json'), encoding='utf8')):
            for s in e['sources']:
                todo.append(s if isinstance(s, str) else s['url'])
    print('pages', len({bare(u) for u in todo}), 'still to fetch', fetch(todo, secs), flush=True)

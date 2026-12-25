"""Comparing the words of a source log with the words of a page."""
import math, re, unicodedata
from collections import Counter

_same = str.maketrans({'’': "'", '‘': "'", 'ʼ': "'", '`': "'", '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '–': '-', '—': '-', '‑': '-', '−': '-', '\u00ad': None, '\u200b': None, '\u200e': None, '\u200f': None, '\ufeff': None})
norm = lambda s: re.sub(r'\s+', ' ', unicodedata.normalize('NFKC', s).translate(_same)).strip()
squeeze = lambda s: ''.join(c for c in unicodedata.normalize('NFKD', norm(s)).casefold() if c.isalnum())
page_squeeze = lambda lines: squeeze(' '.join(lines))


def on_page(quote, squeezed):
    """Whether every part of a quote (parts are joined with " … ") stands on the page, word for word."""
    parts = [squeeze(p) for p in re.split(r'\s*(?:…|\.\.\.|\[…\])\s*', quote) if squeeze(p)]
    return bool(parts) and sum(map(len, parts)) >= 4 and all(p in squeezed for p in parts)


# ---------- Numbers ----------
_group = re.compile(r"(?<=\d)[ \u00a0\u202f\u2009.,'’](?=\d{3}(?!\d))")
_num = re.compile(r'\d+(?:[.,]\d+)?')


WORDS = {w: str(i) for i, w in enumerate('two three four five six seven eight nine ten eleven twelve'.split(), 2)}


def numbers(s):
    """The numbers of a text as plain strings: 4,397,073 / 4 397 073 / 4.397.073 -> 4397073; 3,5 -> 3.5; 1.40 -> 1.4."""
    s = unicodedata.normalize('NFKC', s)
    out = set()
    for d, m, sec in re.findall(r"(\d{1,3})\s?[°º]\s?(\d{1,2})\s?['′’]\s?(?:(\d{1,2}(?:[.,]\d+)?)\s?(?:[\"″”]|''))?", s):  # 1°37′N = 1.6167
        v = f"{int(d) + int(m) / 60 + float((sec or '0').replace(',', '.')) / 3600:.4f}"
        out.add(v.rstrip('0').rstrip('.'))
    out |= {WORDS[w] for w in re.findall(r'[a-z]+', s.casefold()) if w in WORDS}
    # 1.234 can mean 1234 or 1.234: both readings are kept.
    for a in _num.findall(_group.sub('', s)) + _num.findall(s.replace(',', '.') if re.search(r'\d,\d', s) else s):
        a = a.replace(',', '.')
        out.add(a.rstrip('0').rstrip('.') if '.' in a else a.lstrip('0') or '0')
    return out


def strict_numbers(s):
    """One reading per number, for what a claim needs."""
    out = []
    for a in _num.findall(_group.sub('', unicodedata.normalize('NFKC', s))):
        a = a.replace(',', '.')
        out.append(a.rstrip('0').rstrip('.') if '.' in a else a.lstrip('0') or '0')
    return out


# ---------- Finding the passage ----------
STOP = set('''the a an of in on at to for and or by from with as is are was were be been it its this that these those which who whom whose he she his her they their them has have had not no but
also than then there here into over under after before during between about around near more most other such only one two first own out up down off very many much some any all each both per via says said say
page gives given name named called known he she we our you your year years born died people city town country list table entry article title see same new old part main'''.split())
_word = re.compile(r"[^\W\d_]+(?:['’-][^\W\d_]+)*")
_ipa = re.compile(r'[ˈˌːɐɑɒɓʙɕçðɖɗəɘɚɛɜɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃ]')


def stem(w):
    w = ''.join(c for c in unicodedata.normalize('NFKD', w).casefold() if not unicodedata.combining(c))
    return w[:5]


JUNK = re.compile(r'"wt":|\{\{|\}\}|\{"|function\s*\(|^\.mw-|^Retrieved from')


NOTES = re.compile(r'(notes and )?(references|external links|further reading|see also|notes|sources|bibliography|références|liens externes|notes et références|einzelnachweise|weblinks|literatur|примечания|ссылки|литература|referencias|enlaces externos|referências|ligações externas|note|collegamenti esterni)', re.I)


class Page:
    def __init__(self, lines):
        self.segs = []  # (text, header)
        self.late = 10**9  # where the notes and link lists begin
        head = ''
        for l in lines:
            if JUNK.search(l):
                continue
            if NOTES.fullmatch(l.strip('\x01 ')) and len(self.segs) > 40:
                self.late = min(self.late, len(self.segs))
            if l[0] == '\x02':
                head = ''
                continue
            if l[0] == '\x01':
                head = l[1:]
                self.segs.append((l[1:], ''))
                continue
            if ' | ' in l or len(l) < 260:
                self.segs.append((l, head if l.count(' | ') >= 2 else ''))
            else:
                # Sentences; abbreviations and initials don't end one.
                t = re.sub(r'\b(St|Dr|Mt|Mr|Mrs|No|c|ca|[A-Z])\. ', '\\1.\u00a0', l)
                for s in re.split(r'(?<=[.!?。])["\'”’)\]]*\s+(?=["\'“‘(\[]?[A-ZÀ-ÞА-Я\d])', t):
                    if s.strip():
                        self.segs.append((s.replace('\u00a0', ' ').strip(), ''))
        self.toks = [self._toks(t) for t, _ in self.segs]
        self.df = Counter(x for t in self.toks for x in t)
        self.where = {}
        for i, t in enumerate(self.toks):
            for x in t:
                self.where.setdefault(x, []).append(i)
        self.n = max(1, len(self.segs))

    @staticmethod
    def _toks(s):
        return {'#' + n for n in numbers(s)} | {stem(w) for w in _word.findall(norm(s)) if len(w) > 1}

    def has(self, i, x):
        """Whether segment i holds token x; a decimal also matches a more precise form of itself (6.7283 ~ 6.72833)."""
        return x in self.toks[i] or (x[0] == '#' and (near_num(x, self.toks[i]) or in_thousands(x, self.toks[i])))

    def weight(self, x):
        return (3.0 if x[0] == '#' else 1.0) * (0.6 + math.log(self.n / (self.df.get(x, 0) + 1) + 1) / 4)


def in_thousands(x, toks):
    """331100 against a table in thousands (331.1) or a text in millions."""
    v = float(x[1:])
    return v >= 10000 and any(f'#{v / k:.10g}' in toks for k in (1000, 1e6))


def near_num(x, toks):
    if '.' not in x or len(x.split('.')[1]) < 2:
        return False
    v, d = float(x[1:]), len(x.split('.')[1])
    return any(
        y[0] == '#' and '.' in y and len(y.split('.')[1]) >= 2 and abs(float(y[1:]) - v) <= 0.51 * 10 ** -min(d, len(y.split('.')[1])) for y in toks)


def ipa_of(s):
    s = re.sub(r'[\[\]/()|,;"]', ' ', norm(s))
    return {w for w in s.split() if _ipa.search(w) and len(w) > 2}


def find(page, says, extra='', english=True):
    """The best passage for what the log says the page states.
    Returns (quote, score 0..1, missing numbers, missing names) or None."""
    need_num = set(strict_numbers(says))
    need_num = {n for n in need_num if not any(m != n and float(n) >= 1000 and float(m) and round(float(n) / float(m), 6) in (1000, 1e6) for m in need_num)}
    words = [w for w in _word.findall(norm(says)) if len(w) > 1 and w.casefold() not in STOP]
    names = {stem(w) for w in words if w[0].isupper()}
    plain = {stem(w) for w in words if not w[0].isupper()}
    ipa = ipa_of(says)
    want = {'#' + n: 3.0 for n in need_num}
    want |= {w: 1.6 for w in names}
    if english:
        want |= {w: 1.0 for w in plain if w not in names}
    if not want and not ipa:
        return None
    hint = {stem(w) for w in _word.findall(norm(extra)) if len(w) > 2 and w.casefold() not in STOP} | {'#' + n for n in numbers(extra)}
    W = {x: w * page.weight(x) for x, w in want.items()}
    cand = Counter()
    for x, w in W.items():
        for i in page.where.get(x, ())[:4000]:
            cand[i] += w
        if '.' in x and x[0] == '#' and x not in page.where:
            for i in range(page.n if page.segs else 0):
                if near_num(x, page.toks[i]):
                    cand[i] += w
    if ipa:
        for i, (t, _) in enumerate(page.segs):
            if _ipa.search(t):
                q = squeeze_ipa(t)
                hit = sum(squeeze_ipa(w) in q for w in ipa)
                if hit:
                    cand[i] += 6 * hit
    if not cand:
        return None
    def rank(i):
        t, h = page.segs[i]
        return cand[i] + 0.15 * sum(1 for x in hint if x in page.toks[i]) - 0.0012 * len(t) - (2 if i >= page.late else 0) + 0.3 * (1 - i / page.n) - (1.5 if t[:1] in '↑^' or 'Retrieved' in t or 'ISBN' in t else 0)
    picked, have = [], set()
    for _ in range(5 if len(need_num) > 3 else 3 if not names or len(W) > 6 else 2):
        best, gain = None, 0.0
        for i, _c in cand.most_common(400):
            if i in picked:
                continue
            g = sum(W[x] for x in W if x not in have and page.has(i, x))
            if ipa and not picked and _ipa.search(page.segs[i][0]):
                g += 6 * sum(squeeze_ipa(w) in squeeze_ipa(page.segs[i][0]) for w in ipa)
            if g <= 0:
                continue
            close = 0.4 if picked and min(abs(i - p) for p in picked) <= 3 else 0
            g = g + close + 0.1 * rank(i)
            if g > gain:
                best, gain = i, g
        if best is None:
            break
        new = {x for x in W if x not in have and page.has(best, x)}
        if picked and sum(W[x] for x in new) < 0.12 * sum(W.values()) and not any(x[0] == '#' for x in new):
            break
        picked.append(best)
        have |= new
        if all(x in have for x in W):
            break
    total = sum(W.values())
    miss_n = [x[1:] for x in W if x[0] == '#' and x not in have]
    miss_w = [x for x in names if x not in have]
    score = sum(W[x] for x in have) / total if total else 0.0
    if ipa:
        joined = ' '.join(squeeze_ipa(page.segs[i][0]) for i in picked)
        got = sum(squeeze_ipa(w) in joined for w in ipa) / len(ipa)
        score = got if not total else (score + 2 * got) / 3
        if got == 1:
            miss_w = []
    quote = ' … '.join(trim(page.segs[i], W, ipa).lstrip('↑^ ') for i in sorted(picked))
    return quote, score, miss_n, miss_w, have


squeeze_ipa = lambda s: re.sub(r"[\s.ˈˌ'\[\]/()͡ː-]", '', unicodedata.normalize('NFKD', s))


def trim(seg, W, ipa=(), limit=260):
    """A long sentence is cut to the stretch that holds the words we look for; long rows to their useful cells."""
    t, head = seg
    if ' | ' in t and head and len(t) + len(head) < limit and len(head.split(' | ')) <= len(t.split(' | ')) + 1:
        return head + ' … ' + t
    if len(t) <= limit:
        return t
    pieces = t.split(' | ') if ' | ' in t else re.split(r'(?<=[,;:.])\s+', t)
    sep = ' | ' if ' | ' in t else ' '
    if len(pieces) == 1:
        pieces, sep = t.split(' '), ' '
    val = [sum(W.get(x, 0) for x in Page._toks(p)) + (3 if ipa and _ipa.search(p) else 0) for p in pieces]
    best = (0, -1, 0, len(pieces))
    for a in range(len(pieces)):
        size = v = 0
        for b in range(a, len(pieces)):
            size += len(pieces[b]) + len(sep)
            v += val[b]
            if size > limit and b > a:
                break
            if (v, -size) > best[:2]:
                best = (v, -size, a, b + 1)
    return sep.join(pieces[best[2] : best[3]]).strip()

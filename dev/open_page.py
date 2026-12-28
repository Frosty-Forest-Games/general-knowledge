"""python3 dev/open_page.py URL ['regex' [context lines]]   opens a web page politely, through the page cache of the source
check, and prints the lines that match. Without a regex: how long it is and its first 60 lines. 'all:40-120': lines 40 to 120.
Quotes for the source log are copied from what this prints: data:verify looks for exactly these words."""
import os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../scripts'))
import source_pages as sp

url, rx, around = sys.argv[1], (sys.argv + [''])[2], int(sys.argv[3]) if len(sys.argv) > 3 else 0
sp.fetch([url], 90)
lines = sp.lines(url)
if not lines:
    m = sp.meta(url)
    sys.exit(f"could not be opened: {m and m['status']} (use another source; do not work around a refusal)")
lines = [l.lstrip('\x01\x02') for l in lines]
if 'toincorporatetextfromalargelanguagemodel' in re.sub(r'\W', '', ' '.join(lines)).lower():
    print('!! AI-TEXT WARNING ON THIS PAGE: not a source. Use another page.')
if rx.startswith('all:'):
    a, b = map(int, rx[4:].split('-'))
    show = range(a, min(b + 1, len(lines)))
elif rx:
    hits = [i for i, l in enumerate(lines) if re.search(rx, l, re.I)]
    show = sorted({j for i in hits[:40] for j in range(max(0, i - around), min(len(lines), i + around + 1))})
else:
    show = range(min(60, len(lines)))
print(len(lines), 'lines')
n = 0
for i in show:
    l = lines[i]
    if rx and not rx.startswith('all:') and len(l) > 900 and (m := re.search(rx, l, re.I)):
        l = '…' + l[max(0, m.start() - 350) : m.end() + 450] + '…'
    print(i, l[:1500])
    n += len(l[:1500])
    if n > 24000:
        print('… cut: narrow the search')
        break

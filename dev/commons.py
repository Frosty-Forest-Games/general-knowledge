"""Looks for pictures on Wikimedia Commons, politely. Only shows what the file page says; look at the picture before using it.

python3 dev/commons.py "Repin Zaporozhian Cossacks"      up to 12 files that match, with size, licence and author
python3 dev/commons.py "File:Name.jpg" …                 the whole description of these files (quote the caption from it)
python3 dev/commons.py --see out.png "File:A.jpg" …      draws the files side by side, to look at them
"""
import io, json, os, re, subprocess, sys, tempfile, time
from urllib.parse import urlencode

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../scripts'))
import source_pages as sp


def curl(url):
    for n in range(7):
        r = subprocess.run(['curl', '-sL', '-m', '60', '-A', sp.APP_AGENT, '-w', '\n%{http_code}', url], capture_output=True).stdout
        body, _, code = r.rpartition(b'\n')
        if code == b'200':
            time.sleep(0.7)
            return body
        time.sleep(5 * 2**n)
    sys.exit('Wikimedia asks us to wait: try again later')


def api(**q):
    q = {'action': 'query', 'format': 'json', 'redirects': 1, 'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiurlwidth': 500, **q}
    for n in range(7):
        x = json.loads(curl('https://commons.wikimedia.org/w/api.php?' + urlencode(q)))
        if 'error' not in x:
            return x.get('query', {}).get('pages', {})
        time.sleep(3 * 2**n)  # "Search is currently too busy"
    sys.exit(f"Commons: {x['error']['info']}")


plain = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', ' ', str(s))).strip()


def main():
    args = sys.argv[1:]
    out = args[1] if args[:1] == ['--see'] else None
    args = args[2:] if out else args
    files = [a for a in args if a.startswith('File:')]
    pages = list(api(titles='|'.join(files)).values()) if files else sorted(api(generator='search', gsrnamespace=6, gsrlimit=12, gsrsearch=' '.join(args)).values(), key=lambda p: p['index'])
    if not pages:
        print('nothing found')
    thumbs = []
    for p in pages:
        if 'imageinfo' not in p:
            print(p.get('title'), ': NOT FOUND')
            continue
        i = p['imageinfo'][0]
        m = i.get('extmetadata', {})
        v = lambda k, n=90: plain(m.get(k, {}).get('value', ''))[:n]
        print(f"{p['title']}\n   {i['width']} × {i['height']}, {v('LicenseShortName')}, author: {v('Artist')}, date: {v('DateTimeOriginal')}")
        print('   ' + v('ImageDescription', 1500 if files else 160))
        if files:
            print('   categories: ' + v('Categories', 500))
        thumbs.append(i.get('thumburl') or i['url'])
    if out:
        # Drawn with the project's own sharp: nothing to install.
        with tempfile.TemporaryDirectory() as d:
            for n, u in enumerate(thumbs):
                open(f'{d}/{n}', 'wb').write(curl(u))
            js = f"""import sharp from 'sharp'
    const n={len(thumbs)},c=Math.min(n,4),W=380,H=400
    const t=await Promise.all([...Array(n).keys()].map(async i=>({{input:await sharp('{d}/'+i,{{failOn:'none'}}).resize(W-10,H-10,{{fit:'contain',background:'#fff'}}).flatten({{background:'#fff'}}).png().toBuffer(),left:(i%c)*W+5,top:Math.floor(i/c)*H+5}})))
    await sharp({{create:{{width:c*W,height:Math.ceil(n/c)*H,channels:3,background:'#ccc'}}}}).composite(t).png().toFile({json.dumps(os.path.abspath(out))})"""
            r = subprocess.run(['node', '--input-type=module', '-e', js], cwd=sp.ROOT, capture_output=True, text=True)
            print(r.stderr[-500:] or f'{len(thumbs)} pictures → {out} (in the order above)')


if __name__ == '__main__':
    main()

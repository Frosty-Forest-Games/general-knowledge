"""Lists people our files show without a year of death although Wikidata has one.
Run it from the project folder:  python3 dev/living-check.py   (about half a minute)
A hit is a hint, not a proof: names can match someone else. Confirm each one in another source before changing a file.
"""
import json,glob,re,urllib.parse,urllib.request,urllib.error,time,sys
D='src/categories/countries/data/'
UA='GeneralKnowledgeApp/1.0 (https://frosty-forest-games.github.io/general-knowledge/; non-commercial learning app; living-people check)'
P=[]
for f in sorted(glob.glob(D+'???.json')):
    c=json.load(open(f))
    for g,l in c.get('people',{}).items():
        for i,p in enumerate(l):
            y=str(p.get('years',''))
            if not re.search(r'[–-]\s*\d{4}|died|\d{4}\s*[–-]\s*c',y): P.append((c['iso3'],f'{g}.{i}',p['name'],y))
print(len(P),'without a death year')
def get(host,q):
    r=urllib.request.Request(f'https://{host}/w/api.php',data=urllib.parse.urlencode({**q,'format':'json'}).encode(),headers={'User-Agent':UA})
    for a in range(5):
        try: return json.load(urllib.request.urlopen(r,timeout=40))
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            w=int(e.headers.get('Retry-After') or 60)+5; print('429, wait',w,flush=True); time.sleep(w)
    sys.exit('limited')
names=sorted({p[2] for p in P}); q={}
for k in range(0,len(names),50):
    b=names[k:k+50]; j=get('en.wikipedia.org',{'action':'query','redirects':1,'prop':'pageprops','ppprop':'wikibase_item','titles':'|'.join(b)})['query']
    mp={x['from']:x['to'] for t in('normalized','redirects') for x in j.get(t,[])}
    pg={x['title']:x.get('pageprops',{}).get('wikibase_item') for x in j['pages'].values()}
    for n in b:
        x=n
        for _ in range(4): x=mp.get(x,x)
        if pg.get(x): q[n]=pg[x]
    time.sleep(1)
ids=sorted(set(q.values())); E={}
for k in range(0,len(ids),50):
    E.update(get('www.wikidata.org',{'action':'wbgetentities','ids':'|'.join(ids[k:k+50]),'props':'claims'})['entities']); time.sleep(1)
def yr(e,p):
    try: return [c['mainsnak']['datavalue']['value']['time'][1:11] for c in E[e]['claims'].get(p,[]) if 'datavalue' in c['mainsnak']]
    except KeyError: return []
un=[]
for iso,p,n,y in P:
    e=q.get(n)
    if not e or not yr(e,'P569'): un.append(f'{iso} {n} ({y})'); continue
    b,d=yr(e,'P569'),yr(e,'P570'); m=re.search(r'\d{4}',y)
    if d and int(max(d)[:4])>1940 and not re.search('disappeared',y): print('has died?',iso,p,n,'| ours:',y,'| Wikidata:',b[0],'to',d[0])
    elif m and not d and all(x[:4]!=m[0] for x in b): print('birth year?',iso,p,n,'| ours:',y,'| Wikidata:',*b)
print(len(un),'people have no usable Wikidata entry under our spelling (look them up by hand):','; '.join(un))

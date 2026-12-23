# Checks a new country's source log (dev/sources/{ISO3}.json) against its data file: every fact, name,
# pronunciation and map pin needs an entry. Rules: "Source first" in dev/COUNTRY-BRIEF.md.
# Run from the project folder: python3 dev/source-check.py KEN ETH ...   (exit code 1 when something is missing)
import json,re,sys
D='src/categories/countries/data/'
# Filled in by scripts, copied from a checked list, or not a claim.
SKIP_KEYS={'file','thumb','width','height','license','licenseUrl','source','author','commons','audio','audioBy','audioFile','icon','rank','type','natural','lang','symbol'}
SKIP_TOP={'type','iso2','iso3','numericCode','region','continent','speechLang','sources','seaNeighbours','mapBounds'}
PHON={'simpleEn','simpleRu','ipa','say'}
PIN=re.compile(r'https://([a-z-]+\.)?(wikipedia|openstreetmap|wikidata)\.org/')
WEB=re.compile(r'https?://[^\s]+\.[^\s]+')
def leaves(o,p=''):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in SKIP_KEYS or (not p and k in SKIP_TOP): continue
            yield from leaves(v,f'{p}.{k}' if p else k)
    elif isinstance(o,list):
        for i,v in enumerate(o): yield from leaves(v,f'{p}.{i}')
    elif o not in (None,'',False): yield p
def at(o,p):
    for k in p.split('.'):
        o=o[int(k)] if isinstance(o,list) else o[k]
    return o
def check(iso):
    data=json.load(open(D+iso+'.json')); bad=[]
    try: log=json.load(open(f'dev/sources/{iso}.json'))
    except FileNotFoundError: return [f'dev/sources/{iso}.json is missing']
    all_=list(leaves(data)); facts={}; phon={}; doubt=0
    for n,e in enumerate(log):
        w=f'entry {n} ({", ".join(e.get("paths",[]))[:60]})'; src=e.get('sources') or []; url=any(WEB.match(s) for s in src)
        if not e.get('paths') or not e.get('says'): bad.append(f'{w}: needs "paths" and "says"')
        if e.get('doubtful'): doubt+=1
        for p in e.get('paths',[]):
            try: v=at(data,p)
            except (KeyError,IndexError,ValueError,TypeError): bad.append(f'{w}: {p} is not in the country file'); continue
            under=[x for x in all_ if x==p or x.startswith(p+'.')]
            if isinstance(v,(dict,list)) and (len(under)>12 or any(x.rsplit('.',1)[-1] in ('about','lat') for x in under)):
                bad.append(f'{w}: {p} is too broad, name the single facts'); continue
            for x in under:
                k=x.rsplit('.',1)[-1]
                if k in PHON:
                    # a dictionary or published source, or the language's rule when none exists
                    if url or e.get('rule'): phon[x]=1
                elif k in ('lat','lon'):
                    if any(PIN.match(s) for s in src): facts[x]=1
                    else: bad.append(f'{w}: a map pin must come from Wikipedia, Wikidata or OpenStreetMap')
                elif url: facts[x]=1
        if not url and not e.get('rule'): bad.append(f'{w}: no web address in "sources"')
        if e.get('rule') and any(p.rsplit('.',1)[-1] not in PHON for p in e.get('paths',[])): bad.append(f'{w}: "rule" is only for pronunciations')
    miss=[x for x in all_ if x not in facts and x not in phon]
    bad+=[f'no source: {x}' for x in miss]
    print(f'{iso}: {len(all_)} facts, {len(all_)-len(miss)} with a source, {sum(1 for e in log if e.get("rule"))} pronunciation entries by rule, {doubt} doubtful')
    return bad
fail=0
for iso in sys.argv[1:]:
    bad=check(iso); fail+=len(bad)
    print('\n'.join('  '+b for b in bad[:200]))
print('OK' if not fail else f'{fail} problems'); sys.exit(1 if fail else 0)

# Prepares an audit (dev/AUDIT-BRIEF.md): claims.txt and pictures.txt for each country.
# Run from the project folder: python3 dev/audit-prep.py <scratch folder> LAO KHM ... (or a Solar System page: mars)
import json,sys,os
SOLAR='src/categories/solar-system/data/'
S=sys.argv[1].rstrip('/')+'/'; D='src/categories/countries/data/'
SK={'file','thumb','width','height','license','licenseUrl','source','audio','audioBy','audioFile'}
for iso in sys.argv[2:]:
    d=S+iso.lower()+'/'; os.makedirs(d,exist_ok=True); out=[];pics=[]
    def walk(o,p):
        if isinstance(o,dict):
            c=o.get('commons')
            if c and not str(c).endswith('.m4a'): pics.append(f"{p}: {o.get('title') or ''} {c}")
            for k,v in o.items():
                if k not in SK: walk(v,f'{p}.{k}' if p else k)
        elif isinstance(o,list):
            for i,v in enumerate(o): walk(v,f'{p}.{i}')
        elif o not in (None,''): out.append(f'{p}: {o}')
    solar=os.path.exists(SOLAR+iso+'.json')
    for f in [SOLAR+iso+'.json'] if solar else [D+pre+iso+'.json' for pre in ('','gov/','official/')]:
        if os.path.exists(f): out.append(f'### {f}'); walk(json.load(open(f)),'')
    for f in () if solar else ('scripts/native-names.json','scripts/capitals.json'):
        out.append('### '+f); walk(json.load(open(f)).get(iso),iso)
    open(d+'claims.txt','w').write('\n'.join(out)+'\n'); open(d+'pictures.txt','w').write('\n'.join(f'{i+1}. {x}' for i,x in enumerate(pics))+'\n')
    print(iso,len(out),len(pics))

# Finds template files linked from the saved supplier pages (html-out/*.html.gz) and downloads any not already in tpl-out/.
import os,re,gzip,glob,urllib.request,urllib.parse,json
EXT=re.compile(r'''(?:href|data-href|data-url|src)\s*=\s*["']([^"']+\.(?:pdf|zip|ai|indd|eps|psd|idml)(?:\?[^"']*)?)["']''',re.I)
have=set(); [have.add(os.path.basename(f)) for f in glob.glob('tpl-out/**/*',recursive=True)]
idx={}; log=[]
for f in sorted(glob.glob('html-out/*.html.gz')):
    page=os.path.basename(f)[:-8]; h=gzip.open(f).read().decode('utf-8','ignore')
    base='https://'+page.split('__')[0]+('.com' if page.startswith('solopress') else '.co.uk')+'/'
    for u in set(EXT.findall(h)):
        u=urllib.parse.urljoin(base,u.replace('&amp;','&'))
        if re.search(r'delivery|terms|privacy|brochure-?pdf|catalogue',u,re.I): continue
        idx.setdefault(u,[]).append(page)
for u,pages in idx.items():
    host=urllib.parse.urlparse(u).netloc.replace('www.','').split('.')[0]
    name=urllib.parse.unquote(u.split('?')[0].rsplit('/',1)[-1])
    dst=f'tpl-out/{host}/{name}'
    if name in have or os.path.exists(dst): log.append(f'HAVE {dst}'); continue
    os.makedirs(os.path.dirname(dst),exist_ok=True)
    try:
        b=urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(u,safe=':/?&=%'),headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read()
        open(dst,'wb').write(b); log.append(f'OK {len(b)} {dst} <- {u}')
    except Exception as e: log.append(f'FAIL {u} {e}')
json.dump(idx,open('tpl-out/LINKS.json','w'),indent=1)
open('tpl-out/LOG-links.txt','w').write('\n'.join(log)); print(len(idx),'links;',sum(l.startswith('OK') for l in log),'downloaded')

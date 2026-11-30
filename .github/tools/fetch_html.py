# Saves the raw HTML of supplier product pages (Banana Print /upload/ pages carry the template sizes; Solopress/CPO carry template links)
import os,urllib.request,urllib.parse,gzip,time,hashlib
os.makedirs('html-out',exist_ok=True); log=[]
for u in open('tpl-inbox/html-urls.txt').read().split():
    p=urllib.parse.urlparse(u); name=(p.netloc.replace('www.','').split('.')[0]+'__'+p.path.strip('/').replace('/','__') or 'root')[:180]
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36','Accept-Language':'en-GB'}),timeout=40); b=r.read()
        open(f'html-out/{name}.html.gz','wb').write(gzip.compress(b)); log.append(f'OK {len(b)} {u}')
    except Exception as e: log.append(f'FAIL {u} {e}')
    time.sleep(.4)
open('html-out/LOG.txt','w').write('\n'.join(log)); print(sum(l.startswith('OK') for l in log),'ok of',len(log))

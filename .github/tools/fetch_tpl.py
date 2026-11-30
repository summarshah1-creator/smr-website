import os,sys,urllib.request,urllib.parse,hashlib
os.makedirs('tpl-out',exist_ok=True); log=[]
for u in [l.strip() for l in open('tpl-inbox/urls.txt') if l.strip()]:
    u=urllib.parse.quote(u,safe=':/?=&%.-_~')   # some file names have spaces
    name=urllib.parse.unquote(u.split('?')[0].rsplit('/',1)[-1]) or hashlib.md5(u.encode()).hexdigest()
    host=urllib.parse.urlparse(u).netloc.replace('www.','').split('.')[0]
    dst=f'tpl-out/{host}/{name}'; os.makedirs(os.path.dirname(dst),exist_ok=True)
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60); b=r.read()
        open(dst,'wb').write(b); log.append(f'OK {len(b)} {dst} <- {u}')
    except Exception as e: log.append(f'FAIL {u} {e}')
open('tpl-out/LOG.txt','w').write('\n'.join(log)); print('\n'.join(log))

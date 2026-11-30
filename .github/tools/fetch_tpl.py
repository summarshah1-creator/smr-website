import os,sys,urllib.request,urllib.parse,hashlib
os.makedirs('tpl-out',exist_ok=True); log=[]
for u in [l.strip() for l in open('tpl-inbox/urls.txt') if l.strip()]:
    u=urllib.parse.quote(u,safe=':/?=&%.-_~')   # some file names have spaces
    name=urllib.parse.unquote(u.split('?')[0].rsplit('/',1)[-1]) or hashlib.md5(u.encode()).hexdigest()
    host=urllib.parse.urlparse(u).netloc.replace('www.','').split('.')[0]
    dst=f'tpl-out/{host}/{name}'; os.makedirs(os.path.dirname(dst),exist_ok=True)
    if os.path.exists(dst) and os.path.getsize(dst)>1000: log.append(f'HAVE {dst}'); continue
    H={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
       'Accept':'application/pdf,application/octet-stream,*/*;q=0.8','Accept-Language':'en-GB,en;q=0.9',
       'Referer':'https://www.solopress.com/' if 'solopress' in u else 'https://'+urllib.parse.urlparse(u).netloc+'/'}
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60); b=r.read()
        open(dst,'wb').write(b); log.append(f'OK {len(b)} {dst} <- {u}')
    except Exception as e: log.append(f'FAIL {u} {e}')
open('tpl-out/LOG.txt','w').write('\n'.join(log)); print('\n'.join(log))

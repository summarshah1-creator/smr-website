# instantprint templates: for each product page find its product-page id (from the page HTML), then ask the
# template API for every size; download each blank template file into tpl-out/instantprint-api/<page>/<size>/
import json,os,re,urllib.request,urllib.parse,time
UA={'User-Agent':'Mozilla/5.0'}
def get(u,t=40):
    return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t).read()
pages=json.load(open('tpl-inbox/ip_pages.json')); out={}; log=[]
os.makedirs('tpl-out/instantprint-api',exist_ok=True)
try:
    cfg=get('https://product.instantprint.co.uk/productpages/130/template-config'); open('tpl-out/instantprint-api/template-config.json','wb').write(cfg); log.append('OK template-config')
except Exception as e: log.append(f'FAIL template-config {e}')
for slug,sizes in pages.items():
    try:
        h=get('https://www.instantprint.co.uk/'+slug).decode('utf8','ignore'); m=re.findall(r'product-pages/(\d+)/',h)
        pid=max(set(m),key=m.count) if m else None
    except Exception as e: log.append(f'FAIL page {slug} {e}'); continue
    if not pid: log.append(f'NOID {slug}'); continue
    for sid,(sslug,sname) in sizes.items():
        try:
            j=json.loads(get(f'https://product.instantprint.co.uk/productpages/{pid}/content?attributes='+urllib.parse.quote(json.dumps({"2":int(sid)}))))
            tl=j.get('blankTemplates') or []
        except Exception as e: log.append(f'FAIL api {slug} {sslug} {e}'); continue
        out.setdefault(slug,{})[sslug]={'pid':pid,'size':sname,'files':[{'name':t.get('fileName'),'type':t.get('templateType'),'key':t.get('s3Key')} for t in tl]}
        for t in tl:
            k=t.get('s3Key') or ''; k=k.split('instantprint/',1)[-1]
            if not k.lower().endswith('.pdf'): continue          # PDFs are enough to remake ours
            d=f'tpl-out/instantprint-api/{slug.replace("/","__")}/{sslug}'; os.makedirs(d,exist_ok=True)
            try: open(f'{d}/{t.get("fileName") or os.path.basename(k)}','wb').write(get('https://dp5easx94jyj0.cloudfront.net/'+k,90))
            except Exception as e: log.append(f'FAIL file {k} {e}')
        time.sleep(.3)
json.dump(out,open('tpl-out/instantprint-api/index.json','w'),indent=1)
open('tpl-out/instantprint-api/LOG.txt','w').write('\n'.join(log)); print(len(out),'pages;',len(log),'log lines')

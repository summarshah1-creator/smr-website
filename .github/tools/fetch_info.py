# Saves the text of every supplier product page (description, specs, artwork guidance, template links).
import json, re, urllib.request, urllib.parse, html, gzip, time
from concurrent.futures import ThreadPoolExecutor
pages = json.load(open('ref-inbox/allpages.json'))
extra = [u.rstrip('/') + '/upload/' for u in pages if 'banana-print.co.uk' in u]
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36', 'Accept-Language': 'en-GB'}
def get(u):
    for a in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode('utf-8', 'ignore')
        except Exception as e: err = e; time.sleep(2 + a * 3)
    raise err
def clean(h):
    ld = re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', h, re.S)
    meta = dict(re.findall(r'<meta[^>]+(?:name|property)="([^"]+)"[^>]+content="([^"]*)"', h))
    links = sorted(set(urllib.parse.unquote(x) for x in re.findall(r'href="([^"]+\.(?:pdf|zip|ai|indd|psd|eps)(?:\?[^"]*)?)"', h, re.I)))
    t = re.sub(r'<(script|style|noscript|svg)[^>]*>.*?</\1>', ' ', h, flags=re.S | re.I)
    t = re.sub(r'<(br|/p|/li|/h\d|/div|/tr|/td|/dt|/dd)[^>]*>', '\n', t, flags=re.I)
    t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
    t = '\n'.join(l.strip() for l in re.sub(r'[ \t\r\f\v]+', ' ', t).split('\n') if len(l.strip()) > 1)
    imgs = sorted(set(re.findall(r'(https?://[^"\'\s>]+?\.(?:jpe?g|png|webp))', h)))[:40]
    return {'title': meta.get('og:title') or (re.search(r'<title>(.*?)</title>', h, re.S) or [None, ''])[1].strip(),
            'desc': meta.get('description') or meta.get('og:description', ''), 'ld': ld[:5], 'templates': links, 'images': imgs, 'text': t[:60000]}
def one(u):
    try: return u, clean(get(u))
    except Exception as e: return u, {'error': str(e)}
out = {}
with ThreadPoolExecutor(6) as ex:
    for u, r in ex.map(one, pages + extra): out[u] = r
ok = sum(1 for v in out.values() if 'error' not in v)
open('ref-out/info-LOG.txt', 'w').write(f'{ok}/{len(out)} pages ok\n' + '\n'.join(f'FAIL {u} {v["error"]}' for u, v in out.items() if 'error' in v) + '\n')
with gzip.open('ref-out/pages-info.json.gz', 'wt') as f: json.dump(out, f)
print(open('ref-out/info-LOG.txt').read()[:2000])

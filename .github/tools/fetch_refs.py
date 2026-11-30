# Downloads product photos from supplier pages (reference only, not for publishing).
import json, os, re, urllib.request, urllib.parse, hashlib, html
pages = json.load(open('ref-inbox/pages.json'))
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36', 'Accept-Language': 'en-GB'}
os.makedirs('ref-out', exist_ok=True); log = []
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
for pid, urls in pages.items():
    os.makedirs(f'ref-out/{pid}', exist_ok=True)
    for u in urls:
        try: h = get(u).decode('utf-8', 'ignore')
        except Exception as e: log.append(f'{pid} PAGE FAIL {u} {e}'); continue
        cands = re.findall(r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', h)
        cands += re.findall(r'(https?://[^"\'\s>]+?\.(?:jpe?g|png|webp)(?:\?[^"\'\s>]*)?)', h)
        cands += [urllib.parse.urljoin(u, x) for x in re.findall(r'(?:src|data-src|srcset)="(/[^"\s]+?\.(?:jpe?g|png|webp))', h)]
        seen = set(); n = 0
        for c in cands:
            c = html.unescape(c)
            if c in seen or re.search(r'logo|icon|sprite|payment|trustpilot|flag-|badge|favicon', c, re.I): continue
            seen.add(c)
            try: b = get(c)
            except Exception: continue
            if len(b) < 15000: continue
            ext = 'png' if b[:4] == b'\x89PNG' else 'webp' if b[8:12] == b'WEBP' else 'jpg'
            slug = re.sub(r'[^a-z0-9]+', '-', urllib.parse.urlparse(u).path.lower()).strip('-')[-40:]
            os.makedirs(f'ref-out/{pid}/{slug}', exist_ok=True); open(f'ref-out/{pid}/{slug}/{hashlib.md5(c.encode()).hexdigest()[:6]}.{ext}', 'wb').write(b); n += 1
            if n >= 8: break
        log.append(f'{pid} {u} -> {n} images')
open('ref-out/LOG.txt', 'w').write('\n'.join(log) + '\n'); print('\n'.join(log))

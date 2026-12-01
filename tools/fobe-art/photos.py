"""Fetch free-to-reuse photos from Wikimedia Commons for FOBE fundraising page covers.
Keeps only CC0 / public domain / CC BY / CC BY-SA files and records credits."""
import json, os, re, urllib.parse, urllib.request
OUT = os.path.join(os.path.dirname(__file__), 'photos')
os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'FOBE-site-photo-fetch/1.0 (charity website build)'}
Q = {
 'santa-run': 'Santa fun run',
 'xmas-jumper': 'Christmas jumper knitted',
 'bake-sale': 'cupcakes bake sale',
 'pen-y-fan': 'Pen y Fan summit',
 'brecon-walk': 'Brecon Beacons hikers ridge',
 'forget-me-not': 'Myosotis forget-me-not flowers',
 'birthday': 'birthday cake candles',
 'minibus': 'wheelchair accessible minibus',
 'xmas-gifts': 'Christmas presents wrapped',
 'xmas-lights': 'Christmas lights bokeh',
 'swimming': 'swimming pool lanes',
 'gaming': 'video game controller',
}
OK = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)', re.I)
def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40))
credits = {}
for key, q in Q.items():
    p = {'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6, 'gsrsearch': q + ' filetype:bitmap', 'gsrlimit': 20,
         'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 1280}
    try:
        pages = sorted(get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(p))['query']['pages'].values(), key=lambda x: x.get('index', 99))
    except Exception as e:
        print(key, 'search failed', e); continue
    n = 0
    for pg in pages:
        ii = (pg.get('imageinfo') or [{}])[0]; m = ii.get('extmetadata', {})
        lic = m.get('LicenseShortName', {}).get('value', '')
        if not OK.match(lic) or ii.get('width', 0) < 1000 or ii.get('width', 0) < ii.get('height', 1): continue
        url = ii.get('thumburl') or ii['url']
        fn = f'{key}-{n+1}.jpg'
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception as e:
            print('dl fail', url, e); continue
        open(os.path.join(OUT, fn), 'wb').write(data)
        art = re.sub('<[^>]+>', '', m.get('Artist', {}).get('value', '')).strip()
        credits[fn] = {'title': pg['title'], 'page': 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote(pg['title'].replace(' ', '_')), 'author': art, 'licence': lic, 'licence_url': m.get('LicenseUrl', {}).get('value', '')}
        n += 1
        if n >= 4: break
    print(key, n)
json.dump(credits, open(os.path.join(OUT, 'credits.json'), 'w'), indent=1)

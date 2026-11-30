import base64, json, os, sys, urllib.request, urllib.error, mimetypes, time
KEY = os.environ['GEMINI_API_KEY']
MODELS = os.environ.get('NB_MODELS', 'gemini-3-pro-image-preview,gemini-2.5-flash-image').split(',')
jobs = json.load(open('nb-inbox/jobs.json'))
os.makedirs('nb-out', exist_ok=True)
log = []
def call(model, parts):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['TEXT', 'IMAGE'], 'imageConfig': {'aspectRatio': '1:1'}}}
    req = urllib.request.Request(url, json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)
def run(job):
    log = []
    parts = [{'text': job['prompt']}]
    for p in job.get('images', []):
        mt = mimetypes.guess_type(p)[0] or 'image/png'
        parts.append({'inline_data': {'mime_type': mt, 'data': base64.b64encode(open(p, 'rb').read()).decode()}})
    for i in range(int(job.get('n', 1))):
        done = False
        for m in MODELS:
            try:
                res = call(m.strip(), parts)
            except urllib.error.HTTPError as e:
                log.append(f"{job['name']}#{i} {m}: HTTP {e.code} {e.read()[:300]!r}"); continue
            except Exception as e:
                log.append(f"{job['name']}#{i} {m}: {e}"); continue
            for c in res.get('candidates', []):
                for part in c.get('content', {}).get('parts', []):
                    d = part.get('inlineData') or part.get('inline_data')
                    if d:
                        ext = 'png' if 'png' in d.get('mimeType', d.get('mime_type', '')) else 'jpg'
                        fn = f"nb-out/{job['name']}-{i+1}.{ext}"
                        open(fn, 'wb').write(base64.b64decode(d['data'])); log.append(f'{fn} via {m}'); done = True
            if done: break
            log.append(f"{job['name']}#{i} {m}: no image {json.dumps(res)[:300]}")
        time.sleep(1)
    return log
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(int(os.environ.get('NB_THREADS', '3'))) as ex:
    for l in ex.map(run, jobs): log += l
open(f"nb-out/LOG-{os.environ.get('GITHUB_RUN_ID', 'x')}.txt", 'w').write('\n'.join(log) + '\n'); print('\n'.join(log))

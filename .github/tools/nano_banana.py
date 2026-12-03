#!/usr/bin/env python3
"""Generate pictures with Google's Nano Banana (Gemini image models) from a job list.

Run by .github/workflows/nano-banana.yml on a branch that has a folder gen-inbox/ with:
  jobs.json  [{"name": "set-house", "prompt": "...", "refs": ["refs/hero.png", "out/set-house.png", ...],
               "aspect": "16:9", "size": "2K", "model": "gemini-3-pro-image", "count": 1}, ...]
  refs/      reference pictures named in "refs" (paths are relative to gen-inbox/)
Jobs run in order, so a later job can use an earlier job's picture as a reference ("out/<name>.png").
Pictures are written to gen-inbox/out/<name>.png (or <name>-2.png … when count > 1); a job whose
out file already exists is skipped, so a re-run only makes what's missing. Notes go to gen-inbox/out/log.json.
Needs the repository secret GEMINI_API_KEY.
"""
import base64, json, mimetypes, os, sys, time, urllib.request, urllib.error

ROOT = sys.argv[1] if len(sys.argv) > 1 else 'gen-inbox'
KEY = os.environ.get('GEMINI_API_KEY', '').strip()
DEFAULT_MODEL = os.environ.get('NB_MODEL', '').strip() or 'gemini-3-pro-image'
FALLBACK = ['gemini-3-pro-image', 'gemini-3-pro-image-preview', 'gemini-3.1-flash-image', 'gemini-2.5-flash-image']
if not KEY:
    sys.exit('GEMINI_API_KEY secret is missing')

jobs = json.load(open(os.path.join(ROOT, 'jobs.json'), encoding='utf-8'))
# Owner rule (3 Dec): only jobs he has approved by name in chat are ever made.
APPROVED = {a.strip() for a in os.environ.get('NB_APPROVED', '').split(',') if a.strip()}
skipped = [j['name'] for j in jobs if j['name'] not in APPROVED]
jobs = [j for j in jobs if j['name'] in APPROVED]
if skipped: print('Not approved, skipped:', ', '.join(skipped))
if not jobs: print('Nothing approved: no pictures made.'); sys.exit(0)
out_dir = os.path.join(ROOT, 'out'); os.makedirs(out_dir, exist_ok=True)
log_path = os.path.join(out_dir, 'log.json')
log = json.load(open(log_path)) if os.path.exists(log_path) else {}

def part_for(path):
    p = os.path.join(ROOT, path)
    mt = mimetypes.guess_type(p)[0] or 'image/png'
    if mt == 'image/webp' or mt == 'image/heic':
        pass
    return {'inline_data': {'mime_type': mt, 'data': base64.b64encode(open(p, 'rb').read()).decode()}}

def call(model, body):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method='POST',
                                 headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)

for job in jobs:
    name = job['name']; count = int(job.get('count', 1))
    targets = [os.path.join(out_dir, f'{name}.png' if i == 0 else f'{name}-{i + 1}.png') for i in range(count)]
    if all(os.path.exists(t) for t in targets):
        print('skip', name); continue
    parts = [{'text': job['prompt']}] + [part_for(r) for r in job.get('refs', [])]
    cfg = {'responseModalities': ['IMAGE', 'TEXT'], 'imageConfig': {'aspectRatio': job.get('aspect', '16:9')}}
    if job.get('size'): cfg['imageConfig']['imageSize'] = job['size']
    body = {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': cfg}
    models = [job.get('model') or DEFAULT_MODEL] + [m for m in FALLBACK if m != (job.get('model') or DEFAULT_MODEL)]
    for i, target in enumerate(targets):
        if os.path.exists(target): continue
        done = False
        for model in models:
            for attempt in range(3):
                try:
                    res = call(model, body)
                except urllib.error.HTTPError as e:
                    msg = e.read().decode()[:600]
                    print(f'{name}: {model} HTTP {e.code} {msg}')
                    log.setdefault(name, []).append({'model': model, 'error': e.code, 'msg': msg})
                    if e.code in (429, 500, 503): time.sleep(8 * (attempt + 1)); continue
                    if e.code == 400 and 'imageSize' in msg and 'imageSize' in cfg['imageConfig']:
                        cfg['imageConfig'].pop('imageSize'); continue
                    break   # 404 / 403 etc: try the next model
                except Exception as e:
                    print(f'{name}: {model} {e}'); time.sleep(5); continue
                imgs = [p for c in res.get('candidates', []) for p in c.get('content', {}).get('parts', []) if 'inlineData' in p or 'inline_data' in p]
                texts = [p.get('text', '') for c in res.get('candidates', []) for p in c.get('content', {}).get('parts', []) if 'text' in p]
                if not imgs:
                    print(f'{name}: {model} gave no picture', texts, res.get('promptFeedback'))
                    log.setdefault(name, []).append({'model': model, 'noimage': texts[:2], 'feedback': res.get('promptFeedback')})
                    time.sleep(3); continue
                d = imgs[0].get('inlineData') or imgs[0].get('inline_data')
                raw = base64.b64decode(d['data'])
                if not d.get('mimeType', d.get('mime_type', 'image/png')).endswith('png'):
                    from PIL import Image; import io
                    Image.open(io.BytesIO(raw)).save(target)
                else:
                    open(target, 'wb').write(raw)
                log.setdefault(name, []).append({'model': model, 'file': os.path.basename(target), 'text': texts[:1]})
                print(f'{name}: saved {target} with {model}')
                done = True; break
            if done: break
        if not done:
            print(f'{name}: FAILED')
    json.dump(log, open(log_path, 'w'), indent=1)
json.dump(log, open(log_path, 'w'), indent=1)

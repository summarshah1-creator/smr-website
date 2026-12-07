#!/usr/bin/env python3
"""Make short video clips with Google's video models (Gemini API) from start/end frames.

Run by .github/workflows/google-video.yml on a branch that has gen-inbox/ with:
  video-jobs.json  [{"name": "k6", "start": "refs/k6-start.jpg", "end": "refs/k6-end.jpg",
                     "prompt": "...", "aspect": "9:16", "resolution": "720p", "seconds": 6,
                     "model": "gemini-omni-1.1-flash"}, ...]
Clips go to gen-inbox/out/<name>.mp4 (a job whose file exists is skipped). Notes in gen-inbox/out/video-log.json.
OWNER RULE: only jobs named in the `approved` input are made; each one costs money.
Tries the Interactions API (Gemini Omni) first, then Veo predictLongRunning (first + last frame) as a fallback.
Needs the repository secret GEMINI_API_KEY.
"""
import base64, json, mimetypes, os, sys, time, urllib.request, urllib.error

ROOT = sys.argv[1] if len(sys.argv) > 1 else 'gen-inbox'
KEY = os.environ.get('GEMINI_API_KEY', '').strip()
if not KEY: sys.exit('GEMINI_API_KEY secret is missing')
BASE = 'https://generativelanguage.googleapis.com/v1beta'
APPROVED = {a.strip() for a in os.environ.get('GV_APPROVED', '').split(',') if a.strip()}
MODEL_OVERRIDE = os.environ.get('GV_MODEL', '').strip()
jobs = [j for j in json.load(open(os.path.join(ROOT, 'video-jobs.json'))) if j['name'] in APPROVED]
if not jobs: print('Nothing approved: no clips made.'); sys.exit(0)
out = os.path.join(ROOT, 'out'); os.makedirs(out, exist_ok=True)
logp = os.path.join(out, 'video-log.json')
log = json.load(open(logp)) if os.path.exists(logp) else {}
def save_log(): json.dump(log, open(logp, 'w'), indent=1)

def req(method, url, body=None, timeout=900, raw=False):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method=method,
                               headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    with urllib.request.urlopen(r, timeout=timeout) as f:
        data = f.read()
        return data if raw else json.loads(data)

def b64(path):
    p = os.path.join(ROOT, path)
    return base64.b64encode(open(p, 'rb').read()).decode(), (mimetypes.guess_type(p)[0] or 'image/jpeg')

# Record which video models this key can see (no cost).
try:
    ms = req('GET', BASE + '/models?pageSize=1000').get('models', [])
    log['_models'] = [m['name'] for m in ms if any(k in m['name'] for k in ('veo', 'omni', 'video'))]
    print('video models:', log['_models']); save_log()
except Exception as e:
    print('model list failed', e)

def find_video(o):
    """Walk any response and return ('data', b64) or ('uri', uri)."""
    if isinstance(o, dict):
        if o.get('type') == 'video' or str(o.get('mime_type', o.get('mimeType', ''))).startswith('video'):
            if o.get('data'): return ('data', o['data'])
            if o.get('uri'): return ('uri', o['uri'])
        for k in ('bytesBase64Encoded',):
            if o.get(k): return ('data', o[k])
        if 'video' in o and isinstance(o['video'], dict):
            v = o['video']
            if v.get('uri'): return ('uri', v['uri'])
            if v.get('bytesBase64Encoded'): return ('data', v['bytesBase64Encoded'])
        for v in o.values():
            r = find_video(v)
            if r: return r
    elif isinstance(o, list):
        for v in o:
            r = find_video(v)
            if r: return r
    return None

def fetch_uri(uri):
    if '/files/' in uri and ':download' not in uri and 'generativelanguage' in uri:
        fid = uri.split('/files/')[1].split('?')[0].split(':')[0]
        for _ in range(120):
            st = req('GET', f'{BASE}/files/{fid}')
            if st.get('state') in ('ACTIVE', None): break
            time.sleep(5)
        uri = f'{BASE}/files/{fid}:download?alt=media'
    return req('GET', uri, raw=True, timeout=600)

def omni(job, model):
    s, sm = b64(job['start']); inp = [{'type': 'image', 'data': s, 'mime_type': sm}]
    if job.get('end'):
        e, em = b64(job['end']); inp.append({'type': 'image', 'data': e, 'mime_type': em})
    inp.append({'type': 'text', 'text': job['prompt']})
    body = {'model': model, 'input': inp,
            'response_format': {'type': 'video', 'aspect_ratio': job.get('aspect', '9:16'),
                                'resolution': job.get('resolution', '720p'), 'delivery': 'uri'}}
    res = req('POST', BASE + '/interactions', body, timeout=1200)
    # background / long-running?
    iid = res.get('id') or res.get('name')
    for _ in range(180):
        hit = find_video(res)
        if hit: return hit, res
        if res.get('status') in ('failed', 'cancelled'): break
        time.sleep(10)
        if not iid: break
        res = req('GET', f'{BASE}/interactions/{iid}')
    return None, res

def veo(job, model):
    s, sm = b64(job['start'])
    inst = {'prompt': job['prompt'], 'image': {'bytesBase64Encoded': s, 'mimeType': sm}}
    if job.get('end'):
        e, em = b64(job['end']); inst['lastFrame'] = {'bytesBase64Encoded': e, 'mimeType': em}
    params = {'aspectRatio': job.get('aspect', '9:16'), 'resolution': job.get('resolution', '720p'),
              'durationSeconds': int(job.get('seconds', 8))}
    if job.get('negative'): params['negativePrompt'] = job['negative']
    op = req('POST', f'{BASE}/models/{model}:predictLongRunning', {'instances': [inst], 'parameters': params})
    for _ in range(120):
        if op.get('done'): break
        time.sleep(10); op = req('GET', f"{BASE}/{op['name']}")
    return find_video(op.get('response', {})), op

for job in jobs:
    name = job['name']; target = os.path.join(out, f'{name}.mp4')
    if os.path.exists(target): print('skip', name); continue
    first = MODEL_OVERRIDE or job.get('model') or 'gemini-omni-1.1-flash'
    tries = [first] + [m for m in ['gemini-omni-1.1-flash', 'veo-3.1-fast-generate-001', 'veo-3.1-fast-generate-preview'] if m != first]
    for model in tries:
        t0 = time.time()
        try:
            hit, res = (veo if model.startswith('veo') else omni)(job, model)
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:800]; print(name, model, 'HTTP', e.code, msg)
            log.setdefault(name, []).append({'model': model, 'error': e.code, 'msg': msg}); save_log()
            if e.code in (402, 429) and 'quota' in msg.lower(): break   # spend cap: stop, don't hammer
            continue
        except Exception as e:
            print(name, model, repr(e)); log.setdefault(name, []).append({'model': model, 'exc': repr(e)}); save_log(); continue
        if not hit:
            snippet = json.dumps(res)[:1500]; print(name, model, 'no video', snippet)
            log.setdefault(name, []).append({'model': model, 'novideo': snippet}); save_log(); break  # may already be billed: don't retry on another model
        kind, val = hit
        data = base64.b64decode(val) if kind == 'data' else fetch_uri(val)
        open(target, 'wb').write(data)
        print(name, 'saved', len(data), 'bytes with', model, f'{time.time()-t0:.0f}s')
        log.setdefault(name, []).append({'model': model, 'ok': True, 'bytes': len(data), 'secs': round(time.time()-t0)}); save_log()
        break

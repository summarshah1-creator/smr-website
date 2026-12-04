#!/usr/bin/env python3
"""Make video clips on fal.ai from still images (Grill House opening video, owner approved 4 Dec).

gen-inbox/videos.json: {"approved": ["name", ...], "jobs": [{"name", "endpoint", "image", "prompt", "args": {...}}]}
Only jobs named in "approved" run (owner rule: every paid render needs his yes for that exact job).
A job whose gen-inbox/vout/<name>.mp4 already exists is skipped. Needs the repository secret FAL_KEY.
"""
import base64, json, os, sys, time, urllib.request, urllib.error

ROOT = 'gen-inbox'
KEY = ''
for _n in ('FAL_KEY', 'FAL_API_KEY', 'FAL_AI_KEY', 'FALAI_KEY'):
    if os.environ.get(_n, '').strip():
        KEY = os.environ[_n].strip(); print('using secret', _n); break
if not KEY:
    sys.exit('no fal key secret found (tried FAL_KEY, FAL_API_KEY, FAL_AI_KEY, FALAI_KEY)')
cfg = json.load(open(os.path.join(ROOT, 'videos.json')))
approved = set(cfg.get('approved', []))
out = os.path.join(ROOT, 'vout'); os.makedirs(out, exist_ok=True)
logp = os.path.join(out, 'log.json')
log = json.load(open(logp)) if os.path.exists(logp) else {}

def req(url, data=None, method='GET'):
    r = urllib.request.Request(url, data=json.dumps(data).encode() if data is not None else None, method=method,
                               headers={'Authorization': 'Key ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=120) as f:
        return json.load(f)

for job in cfg['jobs']:
    name = job['name']
    if name not in approved:
        print('not approved, skipped:', name); continue
    target = os.path.join(out, name + '.mp4')
    if os.path.exists(target):
        print('exists, skipped:', name); continue
    img = base64.b64encode(open(os.path.join(ROOT, job['image']), 'rb').read()).decode()
    body = dict(job.get('args', {}))
    body['prompt'] = job['prompt']
    body['image_url'] = 'data:image/jpeg;base64,' + img
    try:
        sub = req('https://queue.fal.run/' + job['endpoint'], body, 'POST')
    except urllib.error.HTTPError as e:
        msg = e.read().decode()[:600]; print('submit failed', name, e.code, msg); log[name] = {'error': msg}; continue
    status_url, resp_url = sub['status_url'], sub['response_url']
    print('submitted', name, sub.get('request_id'))
    t0 = time.time(); ok = False
    while time.time() - t0 < 1500:
        time.sleep(10)
        try:
            st = req(status_url)
        except urllib.error.HTTPError as e:
            print('status error', e.code); continue
        if st.get('status') == 'COMPLETED':
            ok = True; break
        if st.get('status') in ('FAILED', 'ERROR'):
            break
    if not ok:
        print('failed or timed out', name); log[name] = {'error': 'failed/timeout'}; continue
    try:
        res = req(resp_url)
    except urllib.error.HTTPError as e:
        msg = e.read().decode()[:600]; print('result error', name, msg); log[name] = {'error': msg}; continue
    vid = (res.get('video') or {}).get('url')
    if not vid:
        print('no video in result', name, str(res)[:300]); log[name] = {'error': 'no video', 'res': str(res)[:300]}; continue
    urllib.request.urlretrieve(vid, target)
    log[name] = {'endpoint': job['endpoint'], 'seconds': round(time.time() - t0), 'bytes': os.path.getsize(target)}
    print('saved', target, os.path.getsize(target))
    json.dump(log, open(logp, 'w'), indent=1)
json.dump(log, open(logp, 'w'), indent=1)

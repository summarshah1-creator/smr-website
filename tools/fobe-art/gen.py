"""Make FOBE brand illustrations with Google's Gemini image model (Nano Banana).
Runs in GitHub Actions on the fobe-illustrations branch only. Illustrations only, never realistic people."""
import os, json, base64, urllib.request, urllib.error, pathlib
KEY = os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY') or ''
out = pathlib.Path('tools/fobe-art/out'); out.mkdir(parents=True, exist_ok=True)
status = {'key_found': bool(KEY), 'key_name': 'GEMINI_API_KEY' if os.environ.get('GEMINI_API_KEY') else ('GOOGLE_API_KEY' if KEY else None), 'images': {}, 'errors': {}}
STYLE = ("Flat vector-style editorial illustration for a children's disability charity website. Clean simple shapes, no outlines or thin dark outlines, "
 "limited palette only: bright cyan #00AEEF, magenta #EC008C, deep navy #14233a, soft cream #FFF6E0, plain white background. "
 "Warm, friendly, calm, lots of white space. Small accent of three short magenta rays bursting from a point, like eyes shining. "
 "Any people are simple stylised illustrated characters with dot eyes and simple shapes, clearly not photographic, diverse skin tones. "
 "Show disability naturally where it fits (a wheelchair user, ear defenders). No text, no letters, no logos, no watermark. Not photorealistic, no 3D, no gradients.")
ITEMS = {
 'yp-arrive': 'A child arriving at an after-school club, waving to a smiling helper at a bright doorway.',
 'yp-sensory': 'Two children relaxing in a sensory room with bubble tube lights and soft cushions.',
 'yp-paint': 'Children painting together at a low table, one child in a wheelchair, paint pots and paper.',
 'yp-garden': 'A child and a helper planting flowers in a raised bed in a sensory garden.',
 'yp-home': 'A wheelchair-accessible minibus with a ramp, a child waving goodbye from the window.',
 'parents-call': 'A parent sitting at a kitchen table on the phone, a mug of tea, looking relieved and calm.',
 'parents-form': 'A parent and child sitting side by side filling in a simple form on a tablet together.',
 'empty-holiday': 'A simple calendar page with a smiling sun and three magenta rays, holiday feeling.',
 'empty-wall': 'A few overlapping speech bubbles with a small heart, friendly messages theme.',
 'pattern': 'Seamless repeating pattern of small three-ray bursts and tiny confetti dots in cyan and magenta on cream.',
}
MODELS = ['gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview', 'gemini-3-pro-image-preview']
def call(model, prompt, ratio):
    body = {'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': ratio}}}
    req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
        headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    with urllib.request.urlopen(req, timeout=180) as r: d = json.load(r)
    for p in d['candidates'][0]['content']['parts']:
        if 'inlineData' in p: return base64.b64decode(p['inlineData']['data']), p['inlineData'].get('mimeType', 'image/png')
    raise RuntimeError('no image in response')
if KEY:
    for name, desc in ITEMS.items():
        ratio = '1:1' if name in ('pattern', 'empty-holiday', 'empty-wall') else '4:3'
        for m in MODELS:
            try:
                data, mime = call(m, STYLE + ' Scene: ' + desc, ratio)
                ext = 'jpg' if 'jpeg' in mime else 'png'
                (out / f'{name}.{ext}').write_bytes(data); status['images'][name] = m; break
            except urllib.error.HTTPError as e:
                status['errors'][f'{name}:{m}'] = f'{e.code} {e.read()[:300].decode(errors="ignore")}'
            except Exception as e:
                status['errors'][f'{name}:{m}'] = str(e)[:300]
(out / 'status.json').write_text(json.dumps(status, indent=1))
print(json.dumps(status, indent=1))

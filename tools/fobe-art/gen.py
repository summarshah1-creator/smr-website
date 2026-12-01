"""Make FOBE brand illustrations with Google's Gemini image model (Nano Banana).
Runs in GitHub Actions on the fobe-illustrations branch only. Illustrations, plus photo textures shah approved (1 Dec 2026). Never people, faces or real places."""
import os, json, base64, urllib.request, urllib.error, pathlib
KEY = os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY') or ''
out = pathlib.Path('tools/fobe-art/out'); out.mkdir(parents=True, exist_ok=True)
status = {'key_found': bool(KEY), 'key_name': 'GEMINI_API_KEY' if os.environ.get('GEMINI_API_KEY') else ('GOOGLE_API_KEY' if KEY else None), 'images': {}, 'errors': {}}
STYLE = ("Flat vector-style editorial illustration for a children's disability charity website. Clean simple shapes, no outlines or thin dark outlines, "
 "limited palette only: bright cyan #00AEEF, magenta #EC008C, deep navy #14233a, soft cream #FFF6E0, plain white background. "
 "Warm, friendly, calm, lots of white space. Small accent of three short magenta rays bursting from a point, like eyes shining. "
 "Any people are simple stylised illustrated characters with dot eyes and simple shapes, clearly not photographic, diverse skin tones. "
 "Show disability naturally where it fits (a wheelchair user, ear defenders). No text, no letters, no logos, no watermark. Not photorealistic, no 3D, no gradients. "
 "Every person is shown with their whole body inside the picture: heads, arms, legs and feet all visible, nothing cut off by the edge or hidden behind furniture. "
 "Everyone is drawn at a believable size for their age, on the same floor line. Each person wears clearly different clothing colours from anyone they touch, so they never blend together. Keep the scene simple and realistic.")
PHOTO = ("Photorealistic close-up texture photograph for a website background, shallow depth of field, soft natural light, calm and warm. "
 "Abstract or still-life only: absolutely no people, no hands, no faces, no body parts, no buildings, no recognisable places, no text, no letters, no logos, no watermark. "
 "Colour story: bright cyan #00AEEF and magenta #EC008C accents with soft cream and white; plenty of quiet, softly blurred space so text can sit on top.")
PROP = ("Single isolated object illustration for a charity event poster, soft 3D clay-style illustration (stylised, rounded, matte, gentle soft shading), "
 "clearly an illustration and not a photograph. Centred on a plain pure white background with generous empty margin all round, nothing touching the edges, "
 "a soft small contact shadow only. No people, no hands, no faces, no text, no letters, no numbers unless asked, no logos, no watermark.")
REFS = {'prop-easel-a': 'tools/fobe-art/ref/sip-easel.jpg', 'prop-easel-b': 'tools/fobe-art/ref/sip-easel.jpg'}
ITEMS = {
 'prop-easel-a': 'Redraw the attached picture as a clean, sharp, high-resolution watercolour-style illustration in exactly the same style and colours: a small wooden table easel holding a paint-by-numbers canvas of a seaside cove (green cliffs, blue sea, pale sunset sky, coral flowers in the foreground, part of the canvas still unpainted white with small grey numbers 1 to 5), a paintbrush resting on the easel ledge, a row of small numbered paint pots in front (blue, green, yellow, coral, orange, cream, grey) and a speckled cream mug of coffee with a navy heart on it. Remove the hand completely. Plain white background, no table top, objects sitting on a soft shadow.',
 'prop-easel-b': 'Recreate the attached easel scene as a crisp, high-resolution illustration in the same soft watercolour style: wooden easel with the seaside paint-by-numbers canvas (half painted, half white with small numbers), numbered paint pots lined up in front, a speckled mug of coffee with a navy heart, a paintbrush leaning on the canvas. No hand, no people. Plain white background.',
 'prop-coins': 'A friendly stack of chunky gold pound coins (each coin shows a simple embossed pound sign) with two coins tumbling beside it, warm gold with soft highlights.',
 'prop-piggy': 'A cute rounded magenta-pink (#EC008C) piggy bank with a gold coin half inserted in its slot, soft highlights, cheerful.',
 'prop-crafts': 'A cheerful craft-table cluster: a fluffy magenta (#EC008C) ball of yarn with two wooden knitting needles, a pair of scissors with cyan (#00AEEF) handles, a few big round coloured buttons (yellow, green, cyan), a small felt heart and a reel of thread. Arranged together as one tidy group.',

 'tex-hero': 'Soft out-of-focus bokeh of cyan and pink sensory-room fibre-optic and bubble-tube lights glowing in a calm, dim room. Gentle round light circles, mostly blurred, dreamy.',
 'tex-give': 'Macro photograph of bright paint splashes and drips of cyan and magenta paint on clean white paper, a child\'s painting texture, fresh and joyful, lots of white space on one side.',
 'tex-parents': 'Warm close-up of a ceramic mug of tea and an open spiral notebook with a pen on a light wooden kitchen table, morning sunlight, cosy and calm, blank notebook pages with no writing.',
 'tex-young': 'Floating soap bubbles catching the light against a soft pale background, iridescent cyan and pink reflections, playful and calm, out-of-focus bubbles behind sharp ones.',
}
MODELS = ['gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview', 'gemini-3-pro-image-preview']
def call(model, prompt, ratio, ref=None):
    parts = [{'text': prompt}]
    if ref: parts.insert(0, {'inlineData': {'mimeType': 'image/jpeg', 'data': base64.b64encode(open(ref, 'rb').read()).decode()}})
    body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': ratio}}}
    req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(),
        headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
    with urllib.request.urlopen(req, timeout=180) as r: d = json.load(r)
    for p in d['candidates'][0]['content']['parts']:
        if 'inlineData' in p: return base64.b64decode(p['inlineData']['data']), p['inlineData'].get('mimeType', 'image/png')
    raise RuntimeError('no image in response')
if KEY:
    for name, desc in ITEMS.items():
        if not name.startswith('prop-'): continue  # this run: poster props only
        ratio = '4:3' if name.startswith('prop-easel') else ('1:1' if name.startswith('prop-') else '16:9' if name.startswith('tex-') else ('1:1' if name in ('pattern', 'empty-holiday', 'empty-wall') else '4:3'))
        for m in MODELS:
            try:
                prompt = (PROP + ' Object: ' + desc) if name.startswith('prop-') else (PHOTO + ' Subject: ' + desc) if name.startswith('tex-') else (STYLE + ' Scene: ' + desc)
                if name.startswith('prop-easel'): prompt = desc + ' No people, no hands, no faces, no logos, no watermark, no extra text.'
                data, mime = call(m, prompt, ratio, REFS.get(name))
                ext = 'jpg' if 'jpeg' in mime else 'png'
                (out / f'{name}.{ext}').write_bytes(data); status['images'][name] = m; break
            except urllib.error.HTTPError as e:
                status['errors'][f'{name}:{m}'] = f'{e.code} {e.read()[:300].decode(errors="ignore")}'
            except Exception as e:
                status['errors'][f'{name}:{m}'] = str(e)[:300]
(out / 'status.json').write_text(json.dumps(status, indent=1))
print(json.dumps(status, indent=1))

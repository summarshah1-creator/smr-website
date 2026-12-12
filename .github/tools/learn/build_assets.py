#!/usr/bin/env python3
"""Learning Lab asset library builder.

Draws the starter icon set, backgrounds, palettes and sound stings into learn/assets/
and (re)writes learn/assets/manifest.json. Existing manifest entries (including ones added
later by the pipeline or by hand) are kept: an entry is only added when its id is new, so
"date added" and "where used" survive re-runs.

Run: python3 .github/tools/learn/build_assets.py
All drawings are SMR's own (made in code here); fonts are OFL (see fonts/OFL-*.txt);
sound stings are synthesised here (no samples)."""
import json, math, os, struct, subprocess, wave, datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
A = os.path.join(ROOT, 'learn', 'assets')
TODAY = datetime.date.today().isoformat()
OWN = 'SMR own drawing (made in code, .github/tools/learn/build_assets.py)'

# ---------- icons: 24x24 stroke icons, provider-neutral ----------
ICONS = {
 'pound': ('£ sign', ['money', 'price'], '<path d="M16 6.5A4 4 0 0 0 9 9v9M6.5 12.5h7M6 18.5h12"/>'),
 'dollar': ('$ sign', ['money', 'price'], '<path d="M12 3v18M16.5 7.5c-.8-1.4-2.4-2-4.5-2-2.6 0-4.3 1.2-4.3 3.1 0 4.6 9 2.4 9 7 0 2-1.9 3.4-4.7 3.4-2.3 0-4-.8-4.8-2.3"/>'),
 'price-tag': ('Price tag', ['price'], '<path d="M3 12.2V4.5A1.5 1.5 0 0 1 4.5 3h7.7l8.8 8.8a1.5 1.5 0 0 1 0 2.1l-7.1 7.1a1.5 1.5 0 0 1-2.1 0z"/><circle cx="7.8" cy="7.8" r="1.4"/>'),
 'arrow-down': ('Price down arrow', ['price', 'cut'], '<path d="M12 4v15M6 13l6 6 6-6"/>'),
 'arrow-up': ('Price up arrow', ['price', 'rise', 'warning'], '<path d="M12 20V5M6 11l6-6 6 6"/>'),
 'arrow-right': ('Arrow right', ['flow'], '<path d="M4 12h15M13 6l6 6-6 6"/>'),
 'phone': ('Phone', ['device'], '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'),
 'laptop': ('Laptop', ['device'], '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>'),
 'takeaway': ('Takeaway shop front', ['luton', 'shop', 'food'], '<path d="M3 9h18l-1.5-5h-15z"/><path d="M4 9v11h16V9"/><path d="M3 9c0 1.4 1 2.4 2.3 2.4S7.5 10.4 7.5 9c0 1.4 1 2.4 2.2 2.4S12 10.4 12 9c0 1.4 1 2.4 2.3 2.4S16.5 10.4 16.5 9c0 1.4 1 2.4 2.2 2.4S21 10.4 21 9"/><path d="M9.5 20v-5h5v5"/>'),
 'corner-shop': ('Corner shop (small, dear)', ['shop', 'markup'], '<path d="M5 21V9.5L12 5l7 4.5V21z"/><path d="M9.5 21v-5h5v5"/><path d="M8.5 11.5h7"/>'),
 'warehouse': ('Warehouse (bulk, cheap)', ['shop', 'direct'], '<path d="M2 21V8.5L12 3l10 5.5V21"/><path d="M6 21v-8h12v8"/><path d="M6 16h12M6 18.5h12"/>'),
 'box': ('Parcel / bulk order', ['batch'], '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>'),
 'moon': ('Overnight / batch', ['batch', 'time'], '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
 'image': ('Picture model', ['images', 'model'], '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M3.5 18l5.5-5.5 4 4 2.5-2.5 5 5"/>'),
 'video': ('Video model', ['video', 'model'], '<rect x="2.5" y="6" width="13.5" height="12" rx="2"/><path d="M16 10.5l5.5-3v9l-5.5-3z"/>'),
 'mic': ('Voice model', ['voice', 'model'], '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
 'music': ('Music model', ['music', 'model'], '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
 'code': ('Coding agent', ['coding', 'model'], '<path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>'),
 'chip': ('AI model (generic)', ['model'], '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 9.5h5v5h-5zM9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>'),
 'trophy': ('Leaderboard / top 3', ['leaderboard'], '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v3.5M8 21h8M9.5 17.5h5"/>'),
 'warning': ('Warning', ['warning'], '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.01"/>'),
 'check': ('Tick', ['ok'], '<path d="M4.5 12.5l5 5 10-11"/>'),
 'cross': ('Cross', ['no'], '<path d="M6 6l12 12M18 6L6 18"/>'),
 'clock': ('Clock / date', ['time'], '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
 'calendar': ('Calendar / deadline', ['time'], '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>'),
 'billboard': ('Billboard (over-spec)', ['resolution'], '<rect x="2.5" y="3.5" width="19" height="11" rx="1"/><path d="M8 14.5V21M16 14.5V21M5 21h14"/>'),
 'card': ('Business card', ['resolution', 'print'], '<rect x="3" y="6.5" width="18" height="11" rx="1.5"/><path d="M6.5 10.5h6M6.5 13.5h4"/>'),
 'gym': ('Gym / unused membership', ['subscription'], '<path d="M3 9.5v5M6 7.5v9M18 7.5v9M21 9.5v5M6 12h12"/>'),
 'dough': ('Dough already rolled (caching)', ['caching'], '<ellipse cx="12" cy="13" rx="9" ry="4.5"/><path d="M3 13v1.5c0 2.5 4 4.5 9 4.5s9-2 9-4.5V13"/>'),
 'league': ('League table', ['leaderboard'], '<path d="M4 5h16M4 10h16M4 15h16M4 20h16"/><path d="M7.5 5v15"/>'),
 'list': ('Price list / changelog', ['changelog'], '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'),
 'retake': ('Retake / loop', ['retakes'], '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>'),
 'speaker': ('Speaker', ['sound'], '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>'),
 'bulb': ('Idea', ['idea', 'try'], '<path d="M9 17.5h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v1.6h5v-1.6c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>'),
 'bus': ('Luton street: bus', ['luton', 'street'], '<rect x="4" y="3.5" width="16" height="14" rx="2.5"/><path d="M4 11h16M8 17.5V20M16 17.5V20"/><circle cx="8" cy="14.3" r=".8"/><circle cx="16" cy="14.3" r=".8"/>'),
 'streetlamp': ('Luton street: lamp post', ['luton', 'street'], '<path d="M8 21V6a3 3 0 0 1 3-3h5"/><path d="M14 3v2.5h4V3"/><path d="M5.5 21h5"/>'),
 'plane': ('Luton airport plane', ['luton'], '<path d="M21 4L3 11l7 2.5L12.5 21 21 4z"/><path d="M10 13.5L21 4"/>'),
 'car': ('Car (Leagrave Road)', ['luton', 'street'], '<path d="M3.5 16.5V12l2.2-5h12.6l2.2 5v4.5"/><path d="M3.5 12h17"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>'),
 'football': ('Football', ['luton', 'sport'], '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.5 2.5-1.3 4h-4.4l-1.3-4z"/><path d="M12 3v4.5M20.5 9.5l-5 .5M17 19.5l-2.8-5.5M7 19.5l2.8-5.5M3.5 9.5l5 .5"/>'),
 'play': ('Play', ['ui', 'audio'], '<path d="M7 4.5v15l12.5-7.5z"/>'),
 'pause': ('Pause', ['ui', 'audio'], '<path d="M8 5v14M16 5v14"/>'),
 'bell': ('Notification', ['push'], '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>'),
 'save': ('Save to playbook', ['ui'], '<path d="M6 3.5h12v17l-6-4-6 4z"/>'),
 'share': ('Share', ['ui'], '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V20h14v-7.5"/>'),
 'link': ('Source link', ['ui'], '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'),
 'flask': ('Try this / test', ['try'], '<path d="M9.5 3h5M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7.5 14.5h9"/>'),
 'hand': ('Whiteboard hand (pen)', ['whiteboard'], '<path d="M14 3l7 7-9.5 9.5-4.5 1 1-4.5z"/><path d="M12 5l7 7"/>'),
}

PALETTES = {
 'base':       {'bg': '#0d0f13', 'panel': '#171a21', 'paper': '#f4f1ea', 'ink': '#14161b', 'text': '#f6f4ef', 'mut': '#a6a8b0', 'accent': '#c9f25a'},
 'model':      {'accent': '#8fb8ff', 'accent2': '#3f6fd6', 'note': 'new model: calm blue'},
 'price':      {'accent': '#c9f25a', 'accent2': '#43b36b', 'note': 'price change: SMR Graphics lime to emerald'},
 'capability': {'accent': '#b9a2ff', 'accent2': '#7a55e0', 'note': 'capability: SMR Digital purple'},
 'method':     {'accent': '#ffd166', 'accent2': '#f08c2e', 'note': 'method: SMR Marketing yellow to orange'},
 'money':      {'accent': '#5ee0a0', 'accent2': '#15905a', 'note': 'money idea: green'},
 'warning':    {'accent': '#ff8a6b', 'accent2': '#d9432a', 'note': 'warning: coral'},
 'conf':       {'official': '#3ccf7d', 'leaderboard': '#f2b233', 'rumour': '#ef5a4c', 'note': 'source dot: green / amber / red'},
}

BGS = {
 'grid-dark': ('Fine grid, dark', ['background'], '<rect width="1080" height="1920" fill="#0d0f13"/><g stroke="#ffffff" stroke-opacity=".05">' + ''.join(f'<path d="M{x} 0V1920"/>' for x in range(0, 1081, 60)) + ''.join(f'<path d="M0 {y}H1080"/>' for y in range(0, 1921, 60)) + '</g>'),
 'paper': ('Off-white paper (whiteboard, comic)', ['background', 'whiteboard', 'comic'], '<rect width="1080" height="1920" fill="#f4f1ea"/><g fill="#14161b" fill-opacity=".035">' + ''.join(f'<circle cx="{(i*137)%1080}" cy="{(i*251)%1920}" r="{1+(i%3)}"/>' for i in range(420)) + '</g>'),
 'news-desk': ('Breaking-news studio', ['background', 'news'], '<rect width="1080" height="1920" fill="#10131a"/><rect y="1180" width="1080" height="740" fill="#1b2030"/><rect y="1170" width="1080" height="10" fill="#ef5a4c"/><g fill="#ffffff" fill-opacity=".04">' + ''.join(f'<rect x="{x}" y="160" width="140" height="900" rx="6"/>' for x in range(40, 1080, 180)) + '</g>'),
 'luton-street': ('Luton high street at dusk', ['background', 'luton', 'takeaway'], '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2340"/><stop offset="1" stop-color="#3b2d4d"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#s)"/><g fill="#141824">' + ''.join(f'<rect x="{x}" y="{900-h}" width="{w}" height="{h+600}"/>' for x, w, h in [(0,220,260),(210,180,380),(380,240,300),(610,200,420),(800,280,330)]) + '</g><g fill="#ffd166" fill-opacity=".55">' + ''.join(f'<rect x="{x}" y="{y}" width="26" height="34" rx="3"/>' for x in range(40, 1060, 90) for y in (760, 840)) + '</g><rect y="1500" width="1080" height="420" fill="#20242e"/><g fill="#f4f1ea" fill-opacity=".5">' + ''.join(f'<rect x="{x}" y="1700" width="80" height="12" rx="6"/>' for x in range(30, 1080, 170)) + '</g>'),
}

def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w') as f: f.write(s)

def tone(path, notes, dur=0.9, sr=44100):
    """Simple synth sting: sum of decaying sines. notes = [(start_s, freq_hz, length_s, gain)]."""
    n = int(sr * dur); buf = [0.0] * n
    for st, fr, ln, g in notes:
        a = int(st * sr)
        for i in range(int(ln * sr)):
            j = a + i
            if j >= n: break
            t = i / sr; env = math.exp(-t * 5.5) * min(1, t * 200)
            buf[j] += g * env * (math.sin(2 * math.pi * fr * t) + .3 * math.sin(4 * math.pi * fr * t))
    peak = max(1e-6, max(abs(x) for x in buf))
    wav = path[:-4] + '.wav'
    with wave.open(wav, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(b''.join(struct.pack('<h', int(x / peak * 0.8 * 32767)) for x in buf))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '96k', path], check=True)
    os.remove(wav)

STINGS = {
 'sting-open': ('Opening sting', [(0, 523.25, .5, 1), (.09, 659.25, .5, .9), (.18, 783.99, .7, .9)], 1.0),
 'sting-price-drop': ('Price drop', [(0, 880, .3, 1), (.12, 659.25, .3, .9), (.24, 523.25, .6, 1)], .95),
 'sting-warning': ('Warning bump', [(0, 220, .4, 1), (.18, 207.65, .6, 1)], .9),
 'sting-end': ('End card chime', [(0, 659.25, .8, .8), (0, 987.77, .8, .5)], 1.0),
 'tick': ('Soft tick (text slam)', [(0, 1600, .06, 1)], .12),
}

# Reusable scene components (code lives in learn/assets/components/<id>.js)
COMPONENTS = {
 'compare': ('Compare and contrast: Then vs now / This vs that / Old vs new / Yours vs new, as side-by-side bars, a before/after price tag, a time race or a table (dated, sourced figures only)', ['compare', 'then-now', 'this-that', 'price', 'time']),
 'price-bar': ('Price-bar race: horizontal bars that grow to each price', ['price', 'compare']),
 'price-tag-battle': ('Two price tags swing in, the cheaper one wins', ['price', 'compare', 'markup']),
 'before-after': ('Split screen with a sliding divider', ['compare']),
 'phone-frame': ('Phone with a screen that shows steps or a result', ['device', 'demo']),
 'news-desk': ('Breaking-news desk with ticker and lower third', ['news']),
 'comic-panel': ('Comic strip panels with speech bubbles', ['comic', 'story']),
 'whiteboard': ('Whiteboard doodle: lines draw on with a pen hand', ['whiteboard']),
 'kinetic-text': ('Big words that slam in, one idea per screen', ['text']),
 'takeaway-story': ('Luton takeaway scene: shop front, counter, customer and owner', ['luton', 'takeaway', 'story']),
 'captions': ('Caption bar: white on dark pill, two lines max, always on', ['captions']),
 'end-card': ('"What this means for SMR" end card with one thing to try', ['end-card']),
 'transitions': ('Wipe, push and flash transitions between beats', ['transition']),
 'source-badge': ('Source + confidence dot (green/amber/red) + date checked', ['source']),
}

def main():
    mp = os.path.join(A, 'manifest.json')
    old = {}
    if os.path.exists(mp):
        for e in json.load(open(mp)).get('assets', []): old[e['id']] = e
    out = {}
    def add(e):
        k = e['id']
        if k in old:
            keep = old[k]; keep.update({x: e[x] for x in ('file', 'type', 'name') if x in e}); out[k] = keep
        else:
            e.setdefault('used_in', []); e['added'] = TODAY; out[k] = e
    for k, (name, tags, body) in ICONS.items():
        write(os.path.join(A, 'icons', k + '.svg'), f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{body}</svg>\n')
        add({'id': 'icon/' + k, 'type': 'icon', 'name': name, 'file': f'icons/{k}.svg', 'tags': tags, 'licence': OWN})
    for k, (name, tags, body) in BGS.items():
        write(os.path.join(A, 'bg', k + '.svg'), f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920">{body}</svg>\n')
        add({'id': 'bg/' + k, 'type': 'background', 'name': name, 'file': f'bg/{k}.svg', 'tags': tags, 'licence': OWN})
    write(os.path.join(A, 'palettes.json'), json.dumps(PALETTES, indent=1) + '\n')
    for k in PALETTES:
        add({'id': 'palette/' + k, 'type': 'palette', 'name': f'Palette: {k}', 'file': 'palettes.json', 'tags': ['colour', k], 'licence': OWN})
    for k, (name, notes, dur) in STINGS.items():
        p = os.path.join(A, 'sfx', k + '.mp3')
        if not os.path.exists(p): tone(p, notes, dur)
        add({'id': 'sfx/' + k, 'type': 'sound', 'name': name, 'file': f'sfx/{k}.mp3', 'tags': ['sound'], 'licence': 'SMR own sound (synthesised in code, build_assets.py)'})
    for f, name in [('poppins-latin-800-normal.woff2', 'Poppins ExtraBold'), ('poppins-latin-700-normal.woff2', 'Poppins Bold'), ('poppins-latin-600-normal.woff2', 'Poppins SemiBold'), ('poppins-latin-400-normal.woff2', 'Poppins Regular'),
                    ('manrope-latin-400-normal.woff2', 'Manrope Regular'), ('manrope-latin-500-normal.woff2', 'Manrope Medium'), ('manrope-latin-700-normal.woff2', 'Manrope Bold'), ('manrope-latin-800-normal.woff2', 'Manrope ExtraBold'),
                    ('caveat-latin-700-normal.woff2', 'Caveat Bold (handwriting)')]:
        fam = f.split('-')[0]
        add({'id': 'font/' + f.replace('-latin', '').replace('-normal.woff2', ''), 'type': 'font', 'name': name, 'file': 'fonts/' + f, 'tags': ['font', fam],
             'licence': f'SIL Open Font License 1.1 (fonts/OFL-{fam.capitalize()}.txt), from the Fontsource package; free to use, embed and reuse'})
    for k, (name, tags) in COMPONENTS.items():
        add({'id': 'comp/' + k, 'type': 'component', 'name': name, 'file': f'components/{k}.js', 'tags': tags, 'licence': OWN})
    for k, e in old.items():   # entries added later (pipeline or by hand) stay
        if k not in out: out[k] = e
    man = {'version': 1, 'updated': TODAY, 'rule': 'Look in this library first. Only draw a new asset when nothing fits, then save it here with its manifest entry.',
           'assets': sorted(out.values(), key=lambda e: (e['type'], e['id']))}
    write(mp, json.dumps(man, indent=1, ensure_ascii=False) + '\n')
    # icons.js: every icon inline, so the player works offline and in previews
    import re
    ic = {}
    for f in sorted(os.listdir(os.path.join(A, 'icons'))):
        s = open(os.path.join(A, 'icons', f)).read()
        ic[f[:-4]] = re.search(r'>(.*)</svg>', s, re.S).group(1)
    write(os.path.join(A, 'icons.js'), '/* Learning Lab icon set (generated by .github/tools/learn/build_assets.py; ids match manifest icon/<id>) */\nwindow.LL_ICONS=' + json.dumps(ic, separators=(',', ':')) + ';\n')
    print(len(man['assets']), 'assets in manifest,', len(ic), 'icons')

if __name__ == '__main__':
    main()

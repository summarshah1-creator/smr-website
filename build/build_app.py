"""My Sirat build v2: latest Inspire FM engine (inspire2) minus radio and Inspire branding,
plus the NGS Pathfinder and Skills & Training Finder. Run: python3 build/build_app.py"""
import shutil, os, re, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ROOT + '/sources/inspire-engine'; OUT = ROOT + '/app'; MT = ROOT + '/sources/mysirat-skin'; NGS = ROOT + '/sources/ngs'
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns('sw.js', 'audio', 'full', 'winter', 'vid', 'presenters.js', 'liveroom.js', 'studio.js'))
os.makedirs(OUT + '/winter', exist_ok=True); shutil.copy(SRC + '/winter/live-data.js', OUT + '/winter/live-data.js')
os.makedirs(OUT + '/mt', exist_ok=True)
for f in os.listdir(MT): shutil.copy(f'{MT}/{f}', f'{OUT}/mt/{f}')
os.makedirs(OUT + '/ngs', exist_ok=True)
for f in ('pathfinder.js', 'skills.js', 'skills.css'): shutil.copy(f'{NGS}/{f}', f'{OUT}/ngs/{f}')
shutil.move(OUT + '/mt/manifest.webmanifest', OUT + '/manifest.webmanifest')
for n in ('icon-192.png', 'apple-touch-icon.png', 'badge-96.png'): shutil.copy(MT + '/icon-192.png', f'{OUT}/icons/{n}')
shutil.copy(MT + '/icon-512.png', f'{OUT}/icons/icon-512.png'); shutil.copy(MT + '/maskable-512.png', f'{OUT}/icons/maskable-512.png')
shutil.copy(MT + '/icon-180.png', f'{OUT}/icons/apple-touch-icon.png')

def sub(path, pairs, rx=()):
    p = f'{OUT}/{path}'; s = open(p, encoding='utf-8').read(); o = s
    for a, b in pairs:
        if a not in s: print('  !! not found in', path, ':', a[:70])
        s = s.replace(a, b)
    for a, b in rx:
        s2 = re.sub(a, b, s, flags=re.S)
        if s2 == s: print('  !! regex no match in', path, ':', a[:70])
        s = s2
    open(p, 'w', encoding='utf-8').write(s)

# ---------- index.html ----------
TAB_PRAYER = '<a href="#prayer" data-t="prayer" class="mid" aria-label="Prayer times"><b class="av"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg></b><span>Prayer</span></a>'
PF_TILE = '''      <a class="tbt" href="#tb-pathfinder" data-kw="pathfinder career careers job gcse a level college sixth form university apprenticeship options school"><span class="ai"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gpathf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e4f7a"/><stop offset="1" stop-color="#0c2238"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#gpathf)"/><circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#f8c62b" stroke-width="3" stroke-linecap="round"/><path d="M40 24l-5 12-11 4 5-12z" fill="#f8c62b"/><circle cx="32" cy="32" r="2.6" fill="#0c2238"/></svg></span><b>Pathfinder</b><small>School to a career</small></a>
      <a class="tbt" href="#tb-skills" data-kw="skills training course courses jobs apprenticeship employment free funded adult learning work"><span class="ai"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gskillf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#0e5a3c"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#gskillf)"/><path d="M14 26l18-9 18 9-18 9z" fill="#fff"/><path d="M22 30v9c0 3 5 6 10 6s10-3 10-6v-9" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M50 26v12" stroke="#f8c62b" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="40" r="3" fill="#f8c62b"/></svg></span><b>Skills &amp; training</b><small>Courses &amp; jobs near you</small></a>
'''
FOOT = '''<footer>
  <div class="wrap">
    <div class="fgrid">
      <div><img class="flogo" src="mt/icon-192.png" alt="My Sirat" style="width:56px;height:56px;border-radius:15px"><p style="color:#9da59a;font-size:.9rem;max-width:34ch">My Sirat: prayer, Quran, your masjid and your town in one app. No adverts. No data sold.</p></div>
      <div><h5>Faith</h5><a href="#prayer">Prayer times</a><a href="#toolbox">The toolkit</a><a href="#jummah">Jummah finder</a><a href="#duas">Duas</a><a href="#quran">Quran</a><a href="#seasons">Seasons</a></div>
      <div><h5>Local</h5><a href="#local">Discover</a><a href="#community">Events</a><a href="#news">News</a><a href="#help">Find help</a><a href="#give">Give</a></div>
      <div><h5>Watch</h5><a href="#watch">Watch free</a><a href="#tb-pathfinder">Pathfinder</a><a href="#tb-skills">Skills &amp; training</a><a href="#privacy">Privacy</a></div>
    </div>
    <div class="ftools"><button type="button" id="darkBtn"><svg><use href="#i-moon"/></svg><span>Dark mode</span></button><button type="button" id="ttsBtn" class="tts"><svg><use href="#i-speak"/></svg><span>Listen to this page</span></button>'''
p = f'{OUT}/index.html'; h = open(p, encoding='utf-8').read()
h = re.sub(r'<title>.*?</title>', '<title>My Sirat</title>', h, 1, flags=re.S)
h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="My Sirat: prayer times, local jamaat, qibla, tasbih, duas, Quran, zakat, careers and more in one ad-free app. Designed & built by SMR Digital.">', h, 1)
h = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#0b0b0c">', h)
h = re.sub(r'<link rel="icon" href="[^"]*">', '<link rel="icon" href="mt/icon-192.png">', h, 1)
h = h.replace('content="Inspire FM"', 'content="My Sirat"')
h = re.sub(r'<a href="#listen" data-t="listen" class="mid".*?</a>', TAB_PRAYER, h, 1, flags=re.S)
h = re.sub(r'<footer>.*?<div class="ftools">.*?(<select id="langSel")', lambda m: FOOT + m.group(1), h, 1, flags=re.S)
h = re.sub(r'<span>© <span id="yr">2026</span> Inspire FM[^<]*</span>', '<span>© <span id="yr">2026</span> My Sirat</span>', h, 1)
h = re.sub(r'navigator\.serviceWorker\.register\([^)]*\)', 'Promise.resolve()', h)
# toolkit tiles: Pathfinder + Skills after the Learn tiles
k = h.find('<h3 class="tb-sec">Learn</h3>'); k2 = h.find('</div>', h.find('<div class="tb-grid">', k))
h = h[:k2] + PF_TILE + h[k2:]
# holder for the Pathfinder (moved into the tool screen when opened)
h = h.replace('<script src="pathfinder.js" defer></script>', '')
h = h.replace('</head>', '<link rel="stylesheet" href="mt/mt.css">\n</head>', 1)
h = h.replace('<script src="outings.js"></script>', '<script src="outings.js"></script>\n<div id="mtHold" hidden><div class="pth" id="pthRoot" hidden></div></div>\n<script src="ngs/pathfinder.js"></script>\n<script src="mt/mt.js"></script>', 1)
for s in ('presenters.js', 'liveroom.js', 'studio.js'): h = h.replace(f'<script src="{s}"></script>', '')
open(p, 'w', encoding='utf-8').write(h)
print('index ok', 'pthRoot' in h, 'tb-pathfinder' in h, 'data-t="prayer"' in h)

# ---------- desktop header: MySirat mark, no Listen menu, no Advertise ----------
h = re.sub(r'<img class="lt" src="img/logo\.webp"[^>]*><img class="dkl"[^>]*>', '<span class="mt-wm"><img src="mt/icon-192.png" alt="" width="40" height="40"><b>My Sirat</b></span>', h, count=1)
h = re.sub(r'<div class="dd"><button type="button" aria-expanded="false">Listen<svg>.*?</div>\s*</div>', '', h, count=1, flags=re.S)
h = h.replace('<a href="#advertise">Advertise</a>', '', 1)
# ---------- desktop: same app home as phones, in a centred column ----------
def mob_rules(css):
    out = []; i = 0
    while True:
        k = css.find('@media (max-width:760px){', i)
        if k < 0: break
        j = k + len('@media (max-width:760px){'); d = 1; st = j
        while d:
            c = css[j]
            if c == '{': d += 1
            elif c == '}': d -= 1
            j += 1
        body = css[st:j - 1]; q = 0
        while q < len(body):
            o = body.find('{', q)
            if o < 0: break
            sel = body[q:o].strip(); dd = 1; e = o + 1
            while dd and e < len(body):
                if body[e] == '{': dd += 1
                elif body[e] == '}': dd -= 1
                e += 1
            if '@' not in sel and re.search(r'(\.ah\b|\.ah-|#ah[A-Z]|\.fbw)', sel) and not re.search(r'tabbar|pill2|\.hdr|hero', sel): out.append(sel + body[o:e])
            q = e
        i = j
    return out
blk = mob_rules(h)
desk = '@media (min-width:761px){\n' + '\n'.join(blk) + '\n.ah{max-width:560px;margin:24px auto 40px;border-radius:28px!important}\n}\n'
h = h.replace('<link rel="stylesheet" href="mt/mt.css">', '<style id="mtDeskHome">' + desk + '</style>\n<link rel="stylesheet" href="mt/mt.css">', 1)
open(p_idx := f'{OUT}/index.html', 'w', encoding='utf-8').write(h)
print('desk rules', len(blk))
# ---------- watch.js: no Inspire FM channel, playlists or wording ----------
sub('watch.js', [
  ("['inspire', 'Inspire FM podcast'], ", "['dawah', 'Dawah'], "),
  ("['inspire', 'Inspire FM podcast', 'Shows, interviews & appeals'], ", ''),
  ("Put together by the Inspire FM team", 'Put together by the My Sirat team'),
  ("on the Inspire FM app", 'on My Sirat'),
  ("['kids', 'Kids learning', 'Cartoons, songs and stories'],", "['dawah', 'Dawah & good watches', 'Islam explained, revert stories, reminders'], ['kids', 'Kids learning', 'Cartoons, songs and stories'],"),
], rx=[
  (r"\n  \{ k: 'inspire'.*?(?=\n  \{ k: 'omarhana')", ''),
  (r"\n  \{ n: 'Best of Inspire FM'[^\n]*", ''),
  (r"'EBFIUf8ZmdU'\]\.map", "'XCN6O7QibMM'].map"),
  (r"return `<a class=\"wc-card\"", 'return ""; `<a class="wc-card"'),
])
DAWAH = '''
  { k: 'eternity', n: 'Towards Eternity', by: 'Towards Eternity', c: 'dawah', yt: '', handle: '@TowardsEternity', age: 'Teens & adults', d: 'Revert stories and Islam explained clearly, in more than 10 languages.', g: ['#38bdf8', '#0c4a6e'], m: 'moon',
    v: [['XCN6O7QibMM', 'Portuguese church student becomes Muslim'], ['3W0973c6Z_s', '"I cried when the adhan was called": a revert story']] },
  { k: 'yqrem', n: 'Daily Reminders', by: 'Yaqeen Institute', c: 'dawah', yt: '', handle: '@YaqeenInstitute', age: 'Teens & adults', d: 'Short, sincere reminders and lectures on faith, worship and doubt.', g: ['#fcd34d', '#78350f'], m: 'heart',
    v: [['dXyKSnpzz8E', 'The Days of Allah'], ['d-jT7hkoHtM', 'Loving the world too much'], ['JH-9I4aiDgk', 'Allah provides for you'], ['fObB8rOAKN0', 'The scholar who pretended he could not hear'], ['aet-5Qurdog', 'To kill or be killed by a prophet'], ['_C5ox2zZl0U', 'Atheism: doubting your doubts'], ['5OpWnUeYTy4', 'Freeing yourself from other than Allah'], ['Tn0cK99H50Y', 'Khatm al-Quran du\\'a 2026']] },
  { k: 'hijab', n: 'Mohammed Hijab', by: 'Mohammed Hijab', c: 'dawah', yt: '', handle: '@MohammedHijab', age: 'Adults', d: 'Debates and talks making the case for Islam.', g: ['#a3a3a3', '#171717'], m: 'mic',
    v: [['3k6MBedWTww', 'Full debate: Tawheed vs Trinity']] },'''
p2 = f'{OUT}/watch.js'; w = open(p2, encoding='utf-8').read(); k = w.find("\n  { k: 'omarhana'"); w = w[:k] + DAWAH + w[k:]; open(p2, 'w', encoding='utf-8').write(w)
# ---------- app.js: Prayer tab ----------
sub('app.js', [("prayer: 'toolbox'", "prayer: 'prayer', adhan: 'prayer'")])
# ---------- desk.js: toolkit groups ----------
sub('desk.js', [("['learn', 'Learn', '#1d4ed8', '#93c5fd', ['salah', 'dress', 'kids', 'watch']],",
                 "['learn', 'Learn', '#1d4ed8', '#93c5fd', ['salah', 'dress', 'kids', 'watch']], ['future', 'Future and careers', '#12324f', '#f8c62b', ['pathfinder', 'skills']],"),
                ("'Masjid and Luton'", "'Masjid and local'")])
# ---------- Pathfinder share line ----------
sub('ngs/pathfinder.js', [("<small><b>NGS</b> Student</small>", "<small>Student</small>"), ('<h1 class="pth-vh">NGS Student Pathfinder</h1>', '<h1 class="pth-vh">Student Pathfinder</h1>'), ("Made with Pathfinder on the NGS app: https://nextgenerationscheme.co.uk/pathfinder", 'Made with Pathfinder on My Sirat')])
# ---------- service worker off everywhere ----------
for f in os.listdir(OUT):
    if f.endswith('.js'):
        s = open(f'{OUT}/{f}', encoding='utf-8').read(); s2 = re.sub(r'navigator\.serviceWorker\.register\([^)]*\)', 'Promise.resolve()', s)
        if s2 != s: open(f'{OUT}/{f}', 'w', encoding='utf-8').write(s2)
# ---------- MySirat palette: black, charcoal and the stone grey of the logo ----------
PAL = [('#8cc63f', '#a8a49d'), ('#6fa82a', '#7f7b75'), ('#4c7d16', '#55524e'), ('#eef7e1', '#efeeeb'), ('#9fd36a', '#cfccc6'), ('#0d1a05', '#0b0b0c'), ('#1c2a10', '#1a1918'), ('#0f1c18', '#121212'), ('#1b2f28', '#252422'), ('#0c1714', '#0b0b0b'), ('140,198,63', '168,164,157'), ('140, 198, 63', '168, 164, 157'), ('#5aa02c', '#82807b'), ('#a6dc55', '#c0beb9'), ('#5c9a1f', '#7d7b76'), ('#a6d65a', '#bdbbb6'), ('#2f8a1e', '#66645f'), ('#6fae26', '#908e89'), ('#3d6a12', '#56544f'), ('#9be15d', '#c1bfba'), ('#9fdc4f', '#bebcb7'), ('#b6e57a', '#cfcdc8'), ('#b9e27f', '#ceccc7'), ('#5e9b1f', '#7f7d78'), ('#4d8a17', '#6f6d68'), ('#a8d95c', '#c0beb9'), ('#3f7a14', '#615f5a'), ('#2f5a10', '#484641'), ('#2d5a12', '#484641'), ('#3f7d1f', '#64625d'), ('#2f7d1a', '#5e5c57'), ('#2f5f12', '#4c4a45'), ('#0e1a02', '#171510'), ('111,174,38', '127,123,117')]
for root, _, fs in os.walk(OUT):
    rel = os.path.relpath(root, OUT)
    if rel.split(os.sep)[0] in ('ngs', 'mt'): continue
    for f in fs:
        if not f.endswith(('.js', '.html', '.css')): continue
        q = os.path.join(root, f); t = open(q, encoding='utf-8').read(); o = t
        for a, b in PAL: t = t.replace(a, b).replace(a.upper(), b)
        if t != o: open(q, 'w', encoding='utf-8').write(t)
# ---------- sleeker type: Manrope + Inter, no heavy weights ----------
FONT_OLD = 'https://fonts.googleapis.com/css2?family=Saira:wght@400;500;600;700;800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Amiri:wght@400;700&display=swap'
FONT_NEW = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Inter:wght@400;500;600&family=Amiri:wght@400;700&display=swap'
for root, _, fs in os.walk(OUT):
    if os.path.relpath(root, OUT).split(os.sep)[0] in ('ngs', 'mt'): continue
    for f in fs:
        if not f.endswith(('.js', '.html', '.css')): continue
        q = os.path.join(root, f); t = open(q, encoding='utf-8').read(); o = t
        t = t.replace(FONT_OLD, FONT_NEW).replace('"Saira",system-ui', '"Manrope",system-ui').replace('"DM Sans",system-ui', '"Inter",system-ui')
        t = re.sub(r'font-weight:\s*(800|900)', 'font-weight:600', t); t = re.sub(r'font-weight:\s*700', 'font-weight:600', t)
        t = re.sub(r'font:\s*(700|800|900) ', 'font:600 ', t)
        if t != o: open(q, 'w', encoding='utf-8').write(t)
print('done')
# ---------- launch clean-up (owner, 28 Nov 2026): no Inspire FM pages, nothing made up ----------
GONE = ('give', 'eid', 'involved', 'about', 'contact', 'advertise')
_p = f'{OUT}/index.html'; _t = open(_p, encoding='utf-8').read()
for _k in GONE:
    _t, _n = re.subn(r'\n<div class="page" data-page="%s" hidden>.*?\n</div>\n(?=\n<!--)' % _k, '\n', _t, flags=re.S)
    if not _n: print('!! page not found:', _k)
PRIVACY = '''<div class="page" data-page="privacy" hidden>
  <div class="backbar"><div class="wrap"><a href="#home" class="back"><svg><use href="#i-left"/></svg>Home</a><span class="crumb">My Sirat / <b>Privacy</b></span></div></div>
  <section class="sec"><div class="wrap" style="max-width:820px"><span class="eyebrow">Your data</span><h1 style="font-size:clamp(2rem,4vw,3rem);margin:12px 0">Privacy notice</h1>
    <p class="lead">My Sirat is made by SMR Digital in Luton. It has no adverts, no tracking and no analytics, and we never sell your data. <b>Last updated: 29 November 2026</b></p>
    <div class="ptable" style="margin-top:20px;gap:14px">
      <div><b>What stays on your phone</b><p style="margin:4px 0 0;color:var(--char)">Your prayer tracker, tasbih counts, streaks, saved duas, reading progress and settings are saved in your browser on this phone only. We can't see them, and they never leave your phone.</p></div>
      <div><b>Your location</b><p style="margin:4px 0 0;color:var(--char)">If you tap "Use my location" or type a postcode, My Sirat uses it on your phone to work out prayer times, the qibla, your nearest masjids and the weather. It isn't sent to us or stored by us. To do this, the app asks these free services: postcodes.io (to turn a postcode into a place), BigDataCloud (to name the town you're in) and Open-Meteo (for the weather). They receive your rough location, never your name.</p></div>
      <div><b>Quran, videos and translation</b><p style="margin:4px 0 0;color:var(--char)">Quran text and recitations load from alquran.cloud, quran.com and everyayah.com. Videos in Watch play from YouTube, which may set its own cookies. If you pick another language, the page is translated by Google Translate. Like any website, these services see your device's internet address when they send you their content.</p></div>
      <div><b>Prayer alerts</b><p style="margin:4px 0 0;color:var(--char)">Alerts are set up on your phone, with your permission. We don't send them from a server.</p></div>
      <div><b>Accounts and forms</b><p style="margin:4px 0 0;color:var(--char)">Saving your progress to an account, and sending us messages or listings, aren't switched on yet. We'll update this notice before they are, to say exactly what we keep and for how long.</p></div>
      <div><b>Deleting your data</b><p style="margin:4px 0 0;color:var(--char)">Go to Settings › Reset the app on this phone, or clear this site's data in your browser. That removes everything My Sirat has saved.</p></div>
      <div><b>Questions or complaints</b><p style="margin:4px 0 0;color:var(--char)">Contact us at <a href="mailto:summar@smrgraphics.co.uk">summar@smrgraphics.co.uk</a>. You can also complain to the Information Commissioner's Office at ico.org.uk.</p></div>
    </div></div></section>
</div>
'''
_t, _n = re.subn(r'<div class="page" data-page="privacy" hidden>.*?\n</div>\n', lambda m: PRIVACY, _t, count=1, flags=re.S)
if not _n: print('!! privacy page not found')
open(_p, 'w', encoding='utf-8').write(_t)
sub('settings.js', [('<a class="st-row st-link" href="#about" data-stclose><div><b>About Inspire FM</b></div><span>›</span></a>', '')])
sub('weather.js', [('const DEMO = true;', 'const DEMO = false;')])
sub('eid.js', [("""  <h3 class="eid-h">Eid events near you</h3>
  <div class="eid-ev">${EVENTS.map(([t, d, x]) => `<div><b>${esc(t)}</b><p>${esc(d)}</p><span>${esc(x)}</span></div>`).join('')}</div>
  <p class="eid-p">Masjids and local organisers add their Eid events from the Inspire FM back office. See everything else on in <a href="#whats-on">What's on</a>.</p></div>`;""", """  <p class="eid-p">For Eid events near you, see <a href="#whats-on">What's on</a>.</p></div>`;""")])
_lf = open(f'{OUT}/life.js', encoding='utf-8').read()
_lf, _n = re.subn(r"const PICKS = \{ wedding: \[.*?\n  baby: \[.*?\] \};", "const PICKS = { wedding: [], baby: [] }; /* sponsored picks: add real sponsors here */", _lf, count=1, flags=re.S)
if not _n: print('!! life.js PICKS not found')
open(f'{OUT}/life.js', 'w', encoding='utf-8').write(_lf)
for _f in ('help.js', 'ngs/help.js'):
    sub(_f, [(""", or <a href="#contact">message us</a> and we'll help you find the right place.""", '.')])
# ---------- Quran text: never typed by hand. Arabic (Uthmani) and English (Saheeh International) come from sources/quran/quran_en.json ----------
_Q = {(c['id'], v['id']): v for c in json.load(open(os.path.join(os.path.dirname(OUT), 'sources/quran/quran_en.json'), encoding='utf-8')) for v in c['verses']}
def _qn(s):
    s = re.sub(r'[ً-ٰٟۖ-ۭـ]', '', s)
    for a, b in (('ٱ', 'ا'), ('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ى', 'ي'), ('ة', 'ه'), ('ؤ', 'و'), ('ئ', 'ي'), ('ء', '')): s = s.replace(a, b)
    s = re.sub(r'[^ء-ي]', '', s)
    return s.replace('ا', '').replace('ي', '').replace('و', '')  # Uthmani spelling writes many long vowels small: compare on the other letters
def _qpart(typed, key):
    """the verified words of ayah `key` that the typed (partial) ayah covers"""
    w = _Q[key]['text'].split(); n = _qn(typed)
    for i in range(len(w)):
        for j in range(i + 1, len(w) + 1):
            if _qn(' '.join(w[i:j])) == n: return ' '.join(w[i:j])
    print('!! Quran words not matched', key, typed[:30]); return typed
_js = lambda s: s.replace('\\', '\\\\').replace("'", "\\'")
# Ayah a day: Arabic and English for every ayah
_p = f'{OUT}/ayah.js'; _t = open(_p, encoding='utf-8').read()
_m = re.search(r'const S = \[.*?\n\];', _t, re.S); _blk = _m.group(0)
_keys = [(s, a) for s, n in ((1, 7), (112, 4), (113, 5), (114, 6), (108, 3), (103, 3), (110, 3), (106, 4), (109, 6)) for a in range(1, n + 1)]
_it = iter(_keys)
def _ay(m):
    k = next(_it); v = _Q[k]
    if _qn(m.group(1)) != _qn(v['text']): print('!! ayah.js order mismatch at', k)
    return f"['{_js(v['text'])}', '{m.group(2)}', '{_js(v['translation'])}']"
_blk2, _n = re.subn(r"\['([^']*[؀-ۿ][^']*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\]", _ay, _blk)
if _n != len(_keys): print('!! ayah.js: replaced', _n, 'of', len(_keys))
_t = _t.replace(_blk, _blk2)
_t = _t.replace("Arabic to be checked by Inspire FM's scholars before launch.", "Arabic: Uthmani text (The Noble Qur'an Encyclopedia). English: Saheeh International.")
_t = _t.replace("Arabic text to be checked by Inspire FM's scholars before launch.", "Arabic: Uthmani text from The Noble Qur'an Encyclopedia. English: Saheeh International.")
open(_p, 'w', encoding='utf-8').write(_t)
# Learn to pray: al-Fatihah
_p = f'{OUT}/salah.js'; _t = open(_p, encoding='utf-8').read()
_t, _n = re.subn(r"const FAT = \[.*?\]\.map", lambda m: 'const FAT = [' + ', '.join(f"'{_js(_Q[(1, a)]['text'])}'" for a in range(1, 8)) + '].map', _t, count=1)
if not _n: print('!! salah.js FAT not found')
open(_p, 'w', encoding='utf-8').write(_t)
# short Quranic duas: the verified words of the ayah they quote
for _f, _pairs in (('data.js', ((3, 173), (17, 24), (2, 201), (21, 87))), ('life.js', ((3, 38), (28, 24)))):
    _p = f'{OUT}/{_f}'; _t = open(_p, encoding='utf-8').read()
    for _k in _pairs:
        _full = _qn(_Q[_k]['text'])
        def _fix(m, _k=_k, _full=_full):
            s = m.group(1)
            return "'" + _js(_qpart(s, _k)) + "'" if len(_qn(s)) > 10 and _qn(s) in _full else m.group(0)
        _t2 = re.sub(r"'([^'\n]*[؀-ۿ][^'\n]*)'", _fix, _t)
        if _t2 == _t: print('!! no Quranic dua found for', _k, 'in', _f)
        _t = _t2
    open(_p, 'w', encoding='utf-8').write(_t)
# ---------- My Sirat look: black and grey base, every other colour a pastel of its own hue ----------
import colorsys
SAT_K, SAT_MAX, PASTEL = .78, .62, .2
def _mute(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if l < .30:
        # dark shades are page and panel backgrounds: keep them near grey so the base stays black and grey
        s = min(s * .3, .16)
    else:
        # everything else becomes a pastel of its own hue: softer and a little lighter (royal blue -> soft blue, hot pink -> pastel pink)
        s = min(s * SAT_K, SAT_MAX); l = l + (1 - l) * PASTEL
    return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, s))
def _hex(m):
    pre, x = m.group(1), m.group(2)
    if len(x) == 3: rgb = [int(c * 2, 16) for c in x]; a = ''
    else: rgb = [int(x[i:i + 2], 16) for i in (0, 2, 4)]; a = x[6:]
    if max(rgb) - min(rgb) < 6: return m.group(0)
    r, g, b = _mute(*rgb)
    return f'{pre}{r:02x}{g:02x}{b:02x}{a}'
def _rgb(m):
    r, g, b = (int(float(v)) for v in (m.group(2), m.group(3), m.group(4)))
    if max(r, g, b) > 255 or max(r, g, b) - min(r, g, b) < 6: return m.group(0)
    r, g, b = _mute(r, g, b)
    return f'{m.group(1)}{r},{g},{b}{m.group(5)}'
HEX = re.compile(r'(#|%23)([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])')
RGB = re.compile(r'(rgba?\(\s*)(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(\s*[,)])')
RGBQ = re.compile(r"(['\"])(\d{1,3}),\s?(\d{1,3}),\s?(\d{1,3})(['\"])")
nm = 0
for root, _, fs in os.walk(OUT):
    for f in fs:
        # other organisations' logos keep their real colours
        if not f.endswith(('.js', '.html', '.css')) or f == 'help-logos.js': continue
        q = os.path.join(root, f); t = open(q, encoding='utf-8').read(); o = t
        t = HEX.sub(_hex, t); t = RGB.sub(_rgb, t)
        t = RGBQ.sub(lambda m: m.group(1) + '{},{},{}'.format(*_mute(*(min(255, int(m.group(i))) for i in (2, 3, 4)))) + m.group(5), t)
        if t != o: open(q, 'w', encoding='utf-8').write(t); nm += 1
print('muted colours in', nm, 'files')
# ---------- dark (black) by default ----------
sub('settings.js', [("const DEF = { theme: 'light'", "const DEF = { theme: 'dark'"), ("m.content = d ? '#0f1113'", "m.content = d ? '#0b0b0c'"), ("if (S.theme === 'auto') S.theme = 'light';", "if (S.theme === 'auto') S.theme = 'dark';")])
sub('app.js', [("setDark(store.get('dark', false))", "setDark(store.get('dark', true))")])

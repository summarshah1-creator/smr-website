"""Nasons: every UI string in every language. Fails (exit 1) on any missing key.
Checks
 1. retail: every T()/E() key used in retail/*.js (dynamic ones expanded from the data) is in retail/i18n/en.json,
    and every language file has every en.json key (non-empty).
 2. shared sign-in sheet (shared/auth/auth.js): every t('…') string has a translation in shared/i18n/auth/<lang>.json.
 3. trade portal + landing (shared/i18n/dom.js): every string in shared/i18n/ui/en.json (keys = English text) is in shared/i18n/ui/<lang>.json.
 4. shared/i18n/*.json stays a copy of retail/i18n/*.json.
Run: python3 .github/tools/nasons_i18n_check.py [--list]"""
import json, glob, os, re, sys

ROOT = os.environ.get('NF_ROOT') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'nasons')
R = lambda *p: os.path.join(ROOT, *p)
LANGS = sorted({(l.get('file') or l['code'] + '.json')[:-5] for l in json.load(open(R('retail/i18n/languages.json')))} - {'en'})
fails = []


def load(p):
    try:
        return json.load(open(p))
    except Exception as e:
        fails.append(f'{p}: {e}'); return {}


def js(path):
    return open(path, encoding='utf-8').read()


# ---------- 1. retail ----------
en = load(R('retail/i18n/en.json'))
src = ''.join(js(f) for f in glob.glob(R('retail/*.js')))
used = set(re.findall(r"\b[TE]\('([\w.-]+)'\s*[,)]", src))
data = js(R('retail/data.js'))
offers = re.findall(r"\{ id: '(\w+)', example: true", data)
for o in offers:
    used |= {f'x4.o.{o}', f'x4.o.{o}.s', f'x4.o.{o}.terms'}
bundles = re.findall(r"\{ id: '(\w+)', kind: '\w+'[^\n]*desc:", data)
for b in bundles:
    used |= {f'bdesc.{b}', f'bpitch.{b}'}
for k in ['cut', 'fresh', 'time', 'staff', 'packed']:
    used.add('x2.tag.' + k)
chat = js(R('retail/chat.js'))
m = re.search(r"\n    en: \{ hi:(.*?)\n    ru: \{", chat, re.S)
if m:
    for k in re.findall(r"(?:^|[\s,{])(\w+): '", ' hi: ' + m.group(1)):
        used.add('chat.r.' + k)
missing_en = sorted(k for k in used if k not in en and not k.endswith('.'))
if missing_en:
    fails.append(f'retail en.json lacks {len(missing_en)} keys used in code: {missing_en[:30]}')
for c in LANGS:
    f = R('retail/i18n', c + '.json')
    if not os.path.exists(f):
        fails.append(f'retail/i18n/{c}.json missing'); continue
    d = load(f)
    miss = [k for k in en if not str(d.get(k, '')).strip()]
    if miss:
        fails.append(f'retail {c}: {len(miss)} missing: {miss[:12]}')
    # placeholders must survive translation
    bad = [k for k in en if k in d and set(re.findall(r'\{\w+\}', str(en[k]))) - set(re.findall(r'\{\w+\}', str(d[k])))]
    if bad:
        fails.append(f'retail {c}: placeholders lost in {bad[:8]}')

# ---------- 2. sign-in sheet ----------
auth = js(R('shared/auth/auth.js'))
astr = set(re.findall(r"\bt\('((?:[^'\\]|\\.)+)'\)", auth))
aen = load(R('shared/i18n/auth/en.json')) if os.path.exists(R('shared/i18n/auth/en.json')) else {}
if not astr:
    fails.append('auth.js has no t() strings')
for s in astr:
    if s not in aen:
        fails.append(f'auth en.json lacks "{s}"')
astr |= set(aen)
for c in LANGS:
    f = R('shared/i18n/auth', c + '.json')
    d = load(f) if os.path.exists(f) else {}
    miss = [s for s in astr if not str(d.get(s, '')).strip()]
    if miss:
        fails.append(f'auth {c}: {len(miss)} missing: {miss[:6]}')

# ---------- 3. trade + landing ----------
for app in ['ui']:
    ten = load(R('shared/i18n', app, 'en.json'))
    if not ten:
        fails.append(f'shared/i18n/{app}/en.json empty')
    for c in LANGS:
        f = R('shared/i18n', app, c + '.json')
        d = load(f) if os.path.exists(f) else {}
        miss = [s for s in ten if not str(d.get(s, '')).strip()]
        if miss:
            fails.append(f'{app} {c}: {len(miss)} missing: {miss[:6]}')

# ---------- 4. shared copy ----------
for f in glob.glob(R('retail/i18n/*.json')):
    g = R('shared/i18n', os.path.basename(f))
    if os.path.exists(g) and open(f, 'rb').read() != open(g, 'rb').read():
        fails.append(f'shared/i18n/{os.path.basename(f)} differs from retail/i18n (copy it)')

print(f'i18n: {len(LANGS)} languages · retail {len(en)} keys ({len(used)} used in code) · sign-in {len(astr)} strings')
for f in fails:
    print('FAIL', f)
print('OK' if not fails else f'{len(fails)} problems')
sys.exit(1 if fails else 0)

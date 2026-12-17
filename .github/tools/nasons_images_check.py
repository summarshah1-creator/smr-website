"""Nasons images: every scene image is unique and every photo is a checked MAIN pick.
 - offers / deals / rewards / scene keys used in retail + trade must map to different pictures (photo id or drawn graphic)
 - every Unsplash id in shared/photos.js is the MAIN id for its name in /home/claude/nasons/photos/unsplash-picks.txt (if present)
 - the drawn graphics for different keys are different drawings
Run: python3 .github/tools/nasons_images_check.py"""
import os, re, sys
ROOT = os.environ.get('NF_ROOT') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'nasons')
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
fails = []
photos = rd('shared/photos.js'); art = rd('shared/ui/art.js')
P = {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(r"'([\w-]+)': \{ id: '([\w-]+)'.*?name: '([^']+)'", photos)}
MAP = dict(re.findall(r"'?([\w-]+)'?: '(\w+)'", re.search(r"var MAP = \{(.*?)\};", art).group(1)))
used = set()
for f in ['retail/app.js', 'trade/app.js', 'retail/data.js', 'trade/data.js']:
    s = rd(f)
    used |= set(re.findall(r"NFPhoto\.img\('([\w-]+)'", s)) | set(re.findall(r"photo: '([\w-]+)'", s))
# rewards is drawn twice on purpose with different drawings (tile = none, pop-up = stamps)
seen = {}
for k in sorted(used):
    pic = ('art:' + MAP[k]) if k in MAP else ('photo:' + P[k][0]) if k in P else None
    if not pic:
        fails.append(f'image key "{k}" has neither a photo nor a drawn graphic'); continue
    if pic in seen:
        fails.append(f'same picture for "{seen[pic]}" and "{k}" ({pic})')
    seen[pic] = k
picks = '/home/claude/nasons/photos/unsplash-picks.txt'
if os.path.exists(picks):
    main = {l.split('|')[0].strip(): l.split('|')[1].strip() for l in open(picks) if l.count('|') >= 1}
    for k, (i, n) in P.items():
        if n in main and main[n] != i:
            fails.append(f'photos.js "{k}" uses {i}, the checked MAIN pick for "{n}" is {main[n]}')
        if n not in main:
            fails.append(f'photos.js "{k}" ({n}) is not in unsplash-picks.txt')
print(f'images: {len(used)} scene keys in use, {len(seen)} distinct pictures')
for f in fails: print('FAIL', f)
sys.exit(1 if fails else 0)

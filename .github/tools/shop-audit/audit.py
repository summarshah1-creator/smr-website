"""Money-safety audit of every shop product (data level). Writes audit-data.json, which audit_ui.py and
audit_server.php then check against the page and the server, and audit_report.py turns into AUDIT.md.
Fixed 'now' = Monday 30 Nov 2026 10:00 (London)."""
import csv, json, re, random, datetime, collections, glob, os
SUP = '/home/claude/suppliers/'; D = 'site/data'
NOW = datetime.datetime(2026, 11, 30, 10, 0)
HOL = {'2026-12-25', '2026-12-28', '2027-01-01', '2027-04-02', '2027-04-05', '2027-05-03', '2027-05-31', '2027-08-30'}
cfg = open('site/config.js').read()
BUF = float(re.search(r'cutoffBufferHours:\s*([\d.]+)', cfg).group(1))
DEL = {'IP': (5.99, 75, None, False), 'SP': (0, None, None, False), 'CPO': (0, None, None, False), 'BP': (4.95, None, None, True), 'EE': (5, None, 100, True), 'VB': (14.99, None, None, False), 'VP': (5.99, None, 55, False)}
def fee(s, c):
    f, ex, inc, _ = DEL[s]
    if ex and c / 1.2 >= ex: return 0
    if inc and c >= inc: return 0
    return f
def isWD(d): return d.weekday() < 5 and d.isoformat() not in HOL
def nextWD(d):
    d += datetime.timedelta(1)
    while not isWD(d): d += datetime.timedelta(1)
    return d
def addWD(n, d):
    for _ in range(int(n)): d = nextWD(d)
    return d
def arrive(days, cut):
    cut = cut - BUF; start = NOW.date(); h = NOW.hour + NOW.minute / 60
    if not isWD(start) or h >= cut: start = nextWD(start)
    return addWD(days, start).isoformat()

print('reading CSV…')
CSV = {}
for r in csv.DictReader(open(SUP + 'SMR-all-supplier-prices.csv')):
    CSV[r['Price ID']] = {k: r[k] for k in ('Supplier', 'Category', 'Product', 'Spec', 'Quantity', 'Turnaround', 'Delivery / receive by', 'Price shown by supplier £', 'Shown as', 'Price ex VAT £', 'VAT rate', 'YOUR COST inc VAT £', 'Source URL')}
BAN = json.load(open(SUP + 'banana.json'))
def bp_old(pid):  # 'BP/path/i' (hand-built products) -> (price, speed)
    m = re.match(r'BP(/[^/]+/)(\d+)$', pid); path, i = m.group(1), int(m.group(2))
    v = BAN[path]; vals, price = v['rows'][i]
    lab = [re.split(r'(?<=[a-z\)])(?=[A-Z])|\.column|\?|:', l, maxsplit=1)[0].strip() for l in v['labels']]
    sp = next((x for l, x in zip(lab, vals) if l.startswith('Production Speed')), 'Standard')
    return float(price), sp, path

# ---------- independent turnaround rules (DELIVERY-RULES.md) ----------
BSTD = {'/business-cards/': 2, '/leaflets-flyers/': 2, '/postcards/': 2, '/disposable-menus/': 2, '/presentation-folders/': 4, '/table-talkers/': 3}
MON = {m: i + 1 for i, m in enumerate(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'])}
def rule(pid):
    if pid.startswith('BP/'):
        _, sp, path = bp_old(pid)
        return (1, 14) if sp.startswith('Express') else (BSTD.get(path, 4), 24)
    r = CSV[pid]; s = r['Supplier']; t = r['Turnaround']
    if s == 'instantprint': return {'Same day express': (1, 17), '1 working day': (2, 18.5), '4 working days': (5, 18.5), '10 working days': (11, 18.5)}[t]
    if s == 'Cheapest Print Online':
        if t.startswith('Standard'): return (5, 12)
        if t.startswith('Express'): return (2, 12)
        if t.startswith('Fast'): return (1, 12)
        return (1, 16)
    if s == 'Solopress':
        d = r['Delivery / receive by']
        m = re.search(r'(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)', d); c = re.search(r'order by Today (\d{1,2})(?::(\d\d))?\s*(am|pm)', d)
        mo = MON[m.group(2)]; y = 2026 if mo >= 11 else 2027; tgt = datetime.date(y, mo, int(m.group(1)))
        n = 0; x = datetime.date(2026, 11, 30)
        while x < tgt:
            x += datetime.timedelta(1)
            if x.weekday() < 5: n += 1
        return (max(1, n), int(c.group(1)) % 12 + (12 if c.group(3) == 'pm' else 0) + int(c.group(2) or 0) / 60)
    if s == 'Banana Print':
        path = r['Source URL'].split('.co.uk', 1)[1]
        if t.startswith('Express'): return (1, 14)
        m = re.search(r'(\d+)\s*hr', t)
        return (int(m.group(1)) // 24 + 1, 24) if m else (BSTD.get(path, 4), 24)
    if s == 'Elegant Event Essentials': return (7, 11)
    raise ValueError(s)
def csv_cost(pid):
    if pid.startswith('BP/'): return bp_old(pid)[0]
    return float(CSV[pid]['YOUR COST inc VAT £'])
def vat_ok(pid):
    """the cost includes VAT where the supplier charges it, and CPO carries +5%"""
    if pid.startswith('BP/'): return True, 'Banana Print price shown inc VAT = cost'
    r = CSV[pid]; cost = float(r['YOUR COST inc VAT £']); shown = float(r['Price shown by supplier £'])
    rate = 0.2 if r['VAT rate'] == '20%' else 0.0
    if r['Supplier'] == 'Cheapest Print Online' and '+5% buffer' not in r['Spec']: return False, 'CPO row without the +5% buffer'
    if r['Shown as'] == 'ex VAT':
        return abs(cost - round(shown * (1 + rate), 2)) <= .011, f'ex VAT {shown} × {1 + rate} = {cost}'
    return abs(cost - shown) <= .011, f'inc VAT {shown} = {cost}'

# ---------- load products ----------
IX = json.load(open(f'{D}/index.json'))['products']
bundles = {}
def load(e):
    if e.get('f'):
        if e['f'] not in bundles: bundles[e['f']] = json.load(open(f"{D}/{e['f']}"))
        return bundles[e['f']][e['id']]
    p = json.load(open(f"{D}/{e['id']}.json"))
    if p.get('chunks'):
        for f in set(p['chunks']['files'].values()): p['prices'].update(json.load(open(f'{D}/{f}')))
    return p
RAW = json.load(open('raw.json')); SAMP = json.load(open('audit-samples.json'))
def samples_for(e, p):
    if e['id'] in SAMP: return SAMP[e['id']]
    rnd = random.Random(e['id']); by = collections.defaultdict(list)
    for opts, q, d, cost, sup, pid, cut in RAW[e['id']]['rows']:
        by[('|'.join(opts), q)].append([{'instantprint': 'IP', 'Solopress': 'SP', 'Cheapest Print Online': 'CPO', 'Banana Print': 'BP'}[sup], d, cut, cost, pid, ''])
    keys = [k for k in sorted(by) if k[0] in p['prices'] and str(k[1]) in p['prices'][k[0]]]
    return [{'key': k, 'q': q, 'src': by[(k, q)]} for k, q in rnd.sample(keys, min(4, len(keys)))]
NUM = re.compile(r'\d+(?:\.\d+)?')
def unit_nums(tx):   # the same sizes in mm (merged products show every size in mm; "BC" is the 85 x 55 mm business-card size)
    out = ['85 55'] if re.search(r'\bBC\b', tx) else []
    for n, u in re.findall(r'(\d+(?:\.\d+)?)\s*(cm|m)\b', tx): out.append(f"{float(n) * (10 if u == 'cm' else 1000):g}")
    return ' '.join(out)
out = []; summary = collections.Counter()
for e in IX:
    p = load(e); res = {'id': e['id'], 'name': e['name'], 'cat': e['cat'], 'checks': {}, 'fails': [], 'ui': [], 'opts': p['opts'], 'values': p['values']}
    def bad(c, msg): res['fails'].append(f'{c}: {msg}')
    # no blank prices: every option combination has at least one price, every chip value is in some combination
    keys = list(p['prices'])
    for k, t in p['prices'].items():
        if not t or not any(t.values()): bad('blank', f'no prices for {k}')
    for i, vs in enumerate(p['values']):
        have = {k.split('|')[i] for k in keys}
        for v in vs:
            if v not in have: bad('blank', f'chip {p["opts"][i]} = {v} has no prices')
    # every price in the data: cost = CSV cost, timing = rule, VAT/buffer right, > 0
    nE = 0
    for k, t in p['prices'].items():
        for q, L in t.items():
            for d, c, s, pid, cut in L:
                nE += 1
                if c <= 0: bad('cost', f'{pid} costs {c}')
                if abs(c - csv_cost(pid)) > .011: bad('cost', f'{pid}: data £{c} vs supplier list £{csv_cost(pid)}')
                rd, rc = rule(pid)
                if (d, round(cut, 2)) != (rd, round(rc, 2)): bad('timing', f'{pid}: data {d} days / cut-off {cut} vs rule {rd} / {rc}')
                ok, why = vat_ok(pid)
                if not ok: bad('vat', f'{pid}: {why}')
    res['checks']['entries'] = nE; res['sups'] = sorted({x[2] for t in p['prices'].values() for L in t.values() for x in L})
    # samples: nothing cheaper was dropped, and the right supplier is cheapest for every date
    for smp in samples_for(e, p):
        key, q, src = smp['key'], smp['q'], smp['src']
        data = p['prices'].get(key, {}).get(str(q), [])
        if not data: bad('blank', f'sample {key} × {q} has no prices'); continue
        for sc, d, cut, cost, pid, turn in src:
            if abs(cost - csv_cost(pid)) > .011: bad('cost', f'source {pid} £{cost} vs £{csv_cost(pid)}')
        dates = sorted({arrive(x[0], x[4]) for x in data})
        expect = []
        for D_ in dates:
            cand_src = [(c + fee(s, c), s, pid) for s, d, cut, c, pid, _ in src if arrive(d, cut) <= D_]
            cand_dat = [(x[1] + fee(x[2], x[1]), x[2], x[3]) for x in data if arrive(x[0], x[4]) <= D_]
            ms, md = min(cand_src), min(cand_dat)
            if abs(ms[0] - md[0]) > .011: bad('cheapest', f'{key} × {q} by {D_}: data £{md[0]:.2f} ({md[1]}) but supplier list has £{ms[0]:.2f} ({ms[1]} {ms[2]})')
            expect.append({'date': D_, 'price': round(md[0], 2), 'sup': md[1], 'pid': md[2], 'cost': next(x[1] for x in data if x[3] == md[2])})
        # option values really come from the supplier's own spec (numbers in the chip must appear in the supplier text)
        # option values really come from the supplier's own spec: every number in the chosen values must be in the
        # supplier's text for that price (wording is tidied into one style when products are merged, numbers never change)
        for v in key.split('|'):
            if v in ('—', 'Standard'): continue
            texts = [(CSV[x[4]]['Spec'] + ' ' + CSV[x[4]]['Product'] + ' ' + CSV[x[4]].get('Size', '')) if not x[4].startswith('BP/') else ' '.join(BAN[bp_old(x[4])[2]]['rows'][int(x[4].rsplit('/', 1)[1])][0]) for x in src]
            texts = [tx + ' ' + unit_nums(tx) for tx in texts]
            for n in NUM.findall(v):
                if not any(n in tx for tx in texts): bad('spec', f'"{v}": {n} not in the supplier spec')
        res['ui'].append({'key': key, 'sel': dict(zip(p['opts'], key.split('|'))), 'q': q, 'expect': expect})
    res['checks']['samples'] = len(res['ui'])
    for f in res['fails']: summary[f.split(':')[0]] += 1
    out.append(res)
json.dump(out, open('audit-data.json', 'w'))
print(len(out), 'products;', sum(1 for r in out if not r['fails']), 'pass data checks'); print(dict(summary))
for r in out:
    if r['fails']: print(r['id'], r['fails'][:3])

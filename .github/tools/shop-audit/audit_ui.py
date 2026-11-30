"""Page-level audit: every product page at 390 px (and 1280 px load check) with the clock fixed at Mon 30 Nov 2026 10:00.
- the sampled spec + quantity shows, for every delivery date, exactly the price audit.py expects (cheapest supplier, cost + delivery)
- every value of every option dropdown, and every quantity, leads to a price and an enabled Add to basket
- no JS errors. Writes audit-ui.json."""
import asyncio, json, sys, datetime, re
from playwright.async_api import async_playwright
URL = 'http://localhost:8765/'
import os
DATA = json.load(open('audit-data.json'))
if os.environ.get('ONLY'): DATA = [r for r in DATA if r['id'] in os.environ['ONLY'].split(',')]
NOW = datetime.datetime(2026, 11, 30, 10, 0)
def hdr(iso):
    d = datetime.date.fromisoformat(iso); return d.strftime('%a ') + str(d.day) + d.strftime(' %b')
def money(v): return '£' + f'{v:,.2f}'
async def table(pg):
    return await pg.evaluate("""() => { const ths=[...document.querySelectorAll('.qtable thead th')].slice(1).map(t=>t.childNodes[0].textContent.trim());
      const rows={}; document.querySelectorAll('.qtable tbody tr').forEach(tr=>{ const q=tr.querySelector('th').textContent.replace(/,/g,'').trim(); rows[q]=[...tr.querySelectorAll('td')].map(td=>{const b=td.querySelector('button'); return b? b.childNodes[0].textContent.trim(): null;}); });
      return {ths, rows, add: !!document.querySelector('#add') && !document.querySelector('#add').disabled}; }""")
async def ready(pg):
    await pg.wait_for_function("document.querySelector('.qtable') || document.querySelector('.empty')", timeout=20000)
    await pg.wait_for_timeout(120)
async def pick(pg, o, v):
    # the options are native dropdowns: set the value and fire "change", as the phone's own picker does
    r = await pg.evaluate(PICK_JS, [o, v])
    if r == -1: return False
    if r == 1: await ready(pg)
    return True
PICK_JS = """([o, v]) => { const s = [...document.querySelectorAll('select.osel[data-o]')].find(s => s.dataset.o === o);
  if (!s || ![...s.options].some(x => x.value === v)) return -1; if (s.value !== v) { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); return 1; } return 0; }"""
QTY_JS = """qv => { const s = document.querySelector('#o-qty'); s.value = qv; s.dispatchEvent(new Event('change', { bubbles: true })); }"""
async def worker(items, out, width):
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={'width': width, 'height': 900})
        pg = await ctx.new_page(); await pg.clock.set_fixed_time(NOW)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        for r in items:
            res = {'id': r['id'], 'w': width, 'fails': [], 'checked_prices': 0, 'chips': 0}
            errs.clear()
            try:
                await pg.goto(URL + '#/p/' + r['id']); await pg.evaluate('location.reload()'); await ready(pg)
                if await pg.locator('.empty').count(): res['fails'].append('page did not load'); out.append(res); continue
                if width == 390:
                    for smp in r['ui']:
                        for o, v in smp['sel'].items():
                            if o == 'Option': continue
                            if not await pick(pg, o, v): res['fails'].append(f'dropdown {o}={v} missing')
                        T = await table(pg); row = T['rows'].get(str(smp['q']))
                        if row is None: res['fails'].append(f"qty {smp['q']} not offered for {smp['key']}"); continue
                        for ex in smp['expect']:
                            h = hdr(ex['date'])
                            if h not in T['ths']: res['fails'].append(f"date {h} missing for {smp['key']} × {smp['q']}"); continue
                            cell = row[T['ths'].index(h)]
                            res['checked_prices'] += 1
                            if cell != money(ex['price']): res['fails'].append(f"{smp['key']} × {smp['q']} by {h}: page {cell} vs expected {money(ex['price'])} ({ex['sup']})")
                    # every value of every dropdown leads to a price
                    for i, o in enumerate(r['opts']):
                        if o == 'Option': continue
                        for v in r['values'][i]:
                            if not await pick(pg, o, v): res['fails'].append(f'dropdown {o}={v} missing'); continue
                            T = await table(pg); res['chips'] += 1
                            if not T['add'] or not any(c for row in T['rows'].values() for c in row): res['fails'].append(f'dropdown {o}={v}: no price')
                    # every quantity in the quantity dropdown has a price
                    qn = await pg.evaluate("() => [...document.querySelectorAll('#o-qty option')].map(o => o.value)")
                    for qv in qn:
                        await pg.evaluate(QTY_JS, qv); await ready(pg)
                        pr = await pg.inner_text('.buy .price'); res['chips'] += 1
                        if '£' not in pr: res['fails'].append(f'quantity {qv}: no price')
                else:
                    T = await table(pg)
                    if not T['add']: res['fails'].append('no price on load')
            except Exception as e:
                res['fails'].append('error: ' + str(e)[:160])
            if errs: res['fails'] += ['js: ' + x[:160] for x in errs]
            out.append(res); print(width, r['id'], 'OK' if not res['fails'] else res['fails'][:2], flush=True)
        await br.close()
async def main():
    width = int(sys.argv[1]) if len(sys.argv) > 1 else 390
    n = 4; out = []
    await asyncio.gather(*[worker(DATA[i::n], out, width) for i in range(n)])
    json.dump(out, open(f'audit-ui-{width}.json', 'w'), indent=0)
    print('done', sum(1 for r in out if not r['fails']), '/', len(out))
asyncio.run(main())

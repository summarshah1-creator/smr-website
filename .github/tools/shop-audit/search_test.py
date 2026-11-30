"""20 realistic searches: the expected product must be the top result, and spec searches open the product
with those options picked. Also checks the header box on a phone-sized screen."""
import json, sys
from playwright.sync_api import sync_playwright
URL = 'http://localhost:8765/'
CASES = [  # query, expected top product id, options expected picked {option: value} (or None)
 ('business cards', 'business-cards', None),
 ('visiting cards', 'business-cards', None),
 ('roll up banner', 'roller-banners', None),
 ('wedding menus', 'menus', None),
 ('leaflets', 'flyers', None),
 ('A5 flyers 130gsm silk', 'flyers', {'Size': 'A5', 'Paper': '130gsm Silk'}),
 ('DL leaflets', 'flyers', {'Size': 'DL'}),
 ('85x55 business cards rounded corners', 'business-cards', {'Corners': 'Rounded corners'}),
 ('soft touch business cards', 'business-cards', {'Finish': 'Soft touch lamination'}),
 ('carbonless invoice book', 'ncr-pads', None),
 ('NCR', 'ncr-pads', None),
 ('labels', 'stickers-labels', None),
 ('kraft stickers', 'stickers-labels', None),
 ('table cover', 'tablecloths-table-runners', None),
 ('wedding invitations', 'invitations', None),
 ('funeral order of service', 'orders-of-service', None),
 ('restaurant menus', 'menus', None),
 ('A-frame pavement sign', 'a-boards', None),
 ('foil business cards gold', 'business-cards', {'Foil colour': 'Gold'}),
 ('market stall gazebo', 'gazebos', None),
]
fails = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_function('window.__shopTest')
    for q, want, sel in CASES:
        top = pg.evaluate("async q => { const ix = await __shopTest.index(); return __shopTest.search(ix, q).slice(0, 3).map(x => [x.p.id, x.r.spec]); }", q)
        ok = top and top[0][0] == want
        line = f"{'PASS' if ok else 'FAIL'}  {q!r} → {[t[0] for t in top]}"
        if ok and sel:
            # through the header box, like a customer
            pg.goto(URL + '#/'); pg.fill('#hq', ''); pg.fill('#hq', q); pg.wait_for_function("q => document.querySelector('#hres') && !document.querySelector('#hres').hidden && document.querySelector('#hres').textContent.includes(q)", arg=q)
            pg.click('#hres a.hr >> nth=0'); pg.wait_for_selector('select.osel')
            got = pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('select.osel[data-o]')].map(s => [s.dataset.o, s.value]))")
            bad = {k: (v, got.get(k)) for k, v in sel.items() if got.get(k) != v}
            price = pg.inner_text('.buy .price')
            if bad or '£' not in price: ok = False; line = f"FAIL  {q!r} picked {bad} price {price!r}"
            else: line += f"  picked {sel} · {price.splitlines()[0]}"
        print(line); (fails.append(line) if not ok else None)
    # the header search box on a phone: visible, full width, results drawn, no zoom-triggering font
    pg.goto(URL + '#/basket'); box = pg.locator('#hq').bounding_box()
    fs = pg.evaluate("getComputedStyle(document.querySelector('#hq')).fontSize")
    print('header search on phone', box, fs)
    if not box or box['width'] < 300 or float(fs[:-2]) < 16: fails.append('header search not usable on a phone')
    if errs: fails.append('JS errors: ' + '; '.join(errs))
    b.close()
print('\n%d of %d searches pass' % (len(CASES) - len([f for f in fails if f.startswith('FAIL')]), len(CASES)))
json.dump(fails, open('search-test.json', 'w'), indent=1)
sys.exit(1 if fails else 0)

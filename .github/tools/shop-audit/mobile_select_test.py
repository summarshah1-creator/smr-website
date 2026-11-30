"""Phones (iPhone and Pixel emulation): the option dropdowns are plain native <select>s, so tapping one opens the
phone's own picker and nothing of ours pops up with it. Checks size (48px+, 16px+ text so iPhone doesn't zoom)."""
import json, sys
from playwright.sync_api import sync_playwright
URL = 'http://localhost:8765/'
fails = []
with sync_playwright() as pw:
    b = pw.webkit.launch() if 'webkit' in sys.argv else pw.chromium.launch()
    for dev in ['iPhone 13', 'Pixel 7']:
        ctx = b.new_context(**pw.devices[dev]); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        for pid in ['flyers', 'business-cards', 'stickers-labels', 'christmas-cards']:
            pg.goto(URL + '#/p/' + pid); pg.wait_for_selector('select.osel')
            info = pg.evaluate("""() => [...document.querySelectorAll('select.osel')].map(s => { const r = s.getBoundingClientRect(), cs = getComputedStyle(s);
               return { tag: s.tagName, h: r.height, w: r.width, fs: parseFloat(cs.fontSize), multiple: s.multiple, size: s.size, label: !!document.querySelector(`label[for="${s.id}"]`) }; })""")
            for i in info:
                if i['tag'] != 'SELECT' or i['h'] < 48 or i['fs'] < 16 or i['multiple'] or i['size'] > 1 or not i['label']: fails.append(f'{dev} {pid}: {i}')
            before = pg.evaluate("() => document.querySelectorAll('*').length")
            pg.evaluate("document.querySelector('select.osel').scrollIntoView({block: 'center'})"); pg.wait_for_timeout(150); before = pg.evaluate("() => document.querySelectorAll('*').length"); pg.tap('select.osel >> nth=0'); pg.wait_for_timeout(400)
            after = pg.evaluate("() => ({ n: document.querySelectorAll('*').length, pop: [...document.querySelectorAll('[role=listbox],[role=menu],.dropdown,.popup')].filter(e => e.offsetParent && e.id !== 'hres').length, active: document.activeElement && document.activeElement.tagName })")
            if after['n'] != before or after['pop']: fails.append(f'{dev} {pid}: something of ours opened with the picker {after} (was {before})')
            print(dev, pid, len(info), 'dropdowns', 'focus on', after['active'])
        if errs: fails.append(f'{dev} JS errors: {errs}')
        ctx.close()
    b.close()
print('fails', fails); json.dump(fails, open('mobile-select-test.json', 'w'), indent=1)
sys.exit(1 if fails else 0)

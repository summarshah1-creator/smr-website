#!/usr/bin/env python3
"""Wires the print shop front end (shop/app.js + index.html, built in the Claude preview) to the live server.
Run after copying a new front end into shop/: python3 .github/tools/shop_frontend_patch.py shop
Idempotent (each change is marked //LIVE). Fails loudly if app.js changed so much that a hook point is gone."""
import sys, re, pathlib

d = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'shop')
app = (d / 'app.js').read_text()
idx = (d / 'index.html').read_text()
done = []

def sub(old, new, text, what, count=1, regex=False):
    m = re.search(r'//LIVE \w+', new)
    if m and m.group(0) in text:
        return text
    n = len(re.findall(old, text)) if regex else text.count(old)
    if n == 0:
        sys.exit('shop_frontend_patch: hook point not found: ' + what)
    done.append(what)
    return re.sub(old, new, text, count=0 if count == 0 else count) if regex else text.replace(old, new, -1 if count == 0 else count)

# 1. delivery dates include the owner's extra safety days (SMR Admin → Shop → Settings)
if 'C.extraDays' not in app:
    app = sub('addWD(e[0], start)', 'addWD(e[0] + (C.extraDays || 0), start)', app, 'extra safety days', count=0)

# 2. discount codes are checked by the server (codes are never sent to the page)
app = sub("const code = $('#dc').value.trim().toUpperCase(); const d = C.discounts[code];",
          "const code = $('#dc').value.trim().toUpperCase(); //LIVE discount\n"
          "    if (window.SHOP_SERVER && code) { SHOP_SERVER.discount(basket, code).then(j => { if (!j.ok) { toast(j.error || 'That code isn’t valid'); return; } store.set('discount', { code: j.code, type: j.type === 'fixed' ? 'fixed' : 'percent', value: j.value }); toast('Discount applied'); viewBasket(); }); return; }\n"
          "    const d = C.discounts[code];", app, 'server discount codes')

# 3. Pay button: server quote shown on the button, artwork uploaded, then Stripe Checkout
app = sub("function wireReview(f) {\n",
          "function wireReview(f) { //LIVE pay\n"
          "  const pay = $('#pay');\n"
          "  if (pay && window.SHOP_SERVER) {\n"
          "    const disc = store.get('discount', null);\n"
          "    const showTotal = t => { pay._total = t; pay.textContent = 'Pay ' + money(t / 100) + ' securely by card'; const tt = app.querySelector('.sum .r.t span:last-child'); if (tt) tt.textContent = money(t / 100); };\n"
          "    pay.disabled = true; pay.textContent = 'Checking prices…';\n"
          "    SHOP_SERVER.quote(basket, disc && disc.code, f.dpostcode).then(q => {\n"
          "      pay.disabled = false;\n"
          "      if (!q.ok) { pay.textContent = 'Pay securely by card'; toast(q.error || 'Please refresh the page'); return; }\n"
          "      if (q.postcode && !q.postcode.mainland) { pay.disabled = true; pay.textContent = 'We can’t deliver to this postcode'; $('#need-proof') || app.querySelector('.panel').insertAdjacentHTML('afterend', '<div class=\"note bad\"><b>Sorry, we only deliver to mainland UK at the moment.</b> Please <a href=\"#/checkout/2\">use a mainland UK address</a>.</div>'); return; }\n"
          "      showTotal(q.quote.total);\n"
          "    }, () => { pay.disabled = false; pay.textContent = 'Pay securely by card'; });\n"
          "    pay.onclick = async () => {\n"
          "      if (basket.some(l => !proofDone(l))) { toast('Please approve your proof first'); $('#need-proof').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }\n"
          "      if (!$('#t1').checked) { toast('Please agree to the terms'); return; }\n"
          "      if (!pay._total) { toast('Just a moment, still checking prices'); return; }\n"
          "      pay.disabled = true;\n"
          "      const r = await SHOP_SERVER.order(f, basket, disc && disc.code, pay._total, $('#t2') && $('#t2').checked);\n"
          "      pay.disabled = false;\n"
          "      if (r.ok && r.pay_url) { store.set('pending', { token: r.token, no: r.no }); location.href = r.pay_url; return; }\n"
          "      if (r.changed && r.quote) { showTotal(r.quote.total); toast('The price has just changed. Please check the new total.'); return; }\n"
          "      toast(r.error || 'Something went wrong. Please try again or message us on WhatsApp.');\n"
          "    };\n"
          "  }\n", app, 'pay with Stripe')

# 4. order page from the server: now built into app.js (viewServerOrder, marked //LIVE order); just check it is there
if '//LIVE order' not in app or 'function viewServerOrder' not in app:
    sys.exit('shop_frontend_patch: app.js has no server order page (viewServerOrder)')

# 5. index.html: live settings + hook script, preview bar only while checkout is closed
if 'config.php' not in idx:
    idx = sub(r'(<script src="config\.js(?:\?v=(\w+))?"></script>)', r'\1\n<script src="config.php"></script>\n<script src="shop-api.js?v=\2"></script>', idx, 'live scripts in index.html', regex=True)
if 'preview-bar' in idx:   # the live page never shows the preview bar (it offers cost prices)
    idx = sub(r'<div id="preview-bar"[^\n]*</div>\n?', '', idx, 'remove preview bar', regex=True)

# 6. config.js: the live copy keeps only what customers may see (no supplier names, delivery costs or profit rules);
#    config.php lays the live settings over it.
import json, subprocess
if 'SMR live copy' not in (d / 'config.js').read_text():
    js = subprocess.run(['node', '-e', "global.window={};require(process.argv[1]);const c=window.SHOP_CONFIG,o=[];"
        "for(const k of ['vatRegistered','blockPostcodes','designService','spellCheckLive'])if(k in c)o.push(JSON.stringify(k)+': '+(c[k] instanceof RegExp?c[k].toString():JSON.stringify(c[k])));"
        "console.log('// SMR live copy: customer-safe settings only. Live prices, delivery and checkout come from config.php.\\nwindow.SHOP_CONFIG = {'+o.join(', ')+', discounts: {}};')",
        str((d / 'config.js').resolve())], capture_output=True, text=True, check=True).stdout
    (d / 'config.js').write_text(js)
    done.append('public config.js')

# 7. price data: the cost files are stored as .json.php (first line <?php exit; ?>) so the web server never hands them out;
#    the page reads customer prices from api.php?a=pdata.
dd = d / 'data'
for f in sorted(dd.glob('*.json')):
    (dd / (f.name + '.php')).write_text('<?php exit; ?>\n' + f.read_text())
    f.unlink()
    if 'price data protected' not in done: done.append('price data protected')

(d / 'app.js').write_text(app)
(d / 'index.html').write_text(idx)
print('patched:', ', '.join(done) or 'nothing to do')

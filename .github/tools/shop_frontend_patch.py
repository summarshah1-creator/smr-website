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

# 4. order page from the server (after paying, and from the link in their emails)
app = sub("function viewOrder(no) {\n  const o = store.get('orders', []).find(x => x.no === no);\n",
          "function viewOrder(no) {\n  const o = store.get('orders', []).find(x => x.no === no);\n"
          "  if (!o && window.SHOP_SERVER) { viewServerOrder(no); return; } //LIVE order\n", app, 'server order page')
if 'function viewServerOrder' not in app:
    app = sub("function viewHelp(k) {",
          "async function viewServerOrder(token) {\n"
          "  app.innerHTML = '<div class=\"empty\"><h1>Loading your order…</h1></div>';\n"
          "  const j = await SHOP_SERVER.orderInfo(token);\n"
          "  if (!j.ok) { app.innerHTML = '<div class=\"empty\"><h1>Order not found</h1><p>Please check the link in your email, or message us on WhatsApp.</p></div>'; return; }\n"
          "  const o = j.order, pend = store.get('pending', null);\n"
          "  if (o.status !== 'pending' && pend && pend.token === token) { basket = []; saveBasket(); store.set('discount', null); store.set('pending', null); }\n"
          "  const fd = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';\n"
          "  const st = { art: 'We need your artwork', proof: 'We’re checking your file and will send a proof', design: 'Our designer will be in touch', to_place: 'Going to print', placed: 'Being printed', printing: 'Being printed', dispatched: 'On its way', delivered: 'Delivered', issue: 'We’re sorting something out and will be in touch', cancelled: 'Cancelled' };\n"
          "  app.innerHTML = `<div class=\"center\"><span class=\"eyebrow\">Order ${esc(o.no)}</span><h1>${o.status === 'pending' ? 'Payment not finished' : 'Thank you, ' + esc(o.first)}</h1><p class=\"lede\">${o.status === 'pending' ? 'Your card hasn’t been charged. You can go back to your basket and try again.' : 'Here’s where your order is up to. We’ve emailed a copy to ' + esc(o.email) + '.'}</p></div>\n"
          "  <div class=\"two\"><div class=\"panel\">${o.lines.map(l => `<div style=\"margin:0 0 16px\"><b>${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</b><br><span style=\"font-size:14px\">${esc(st[l.status] || l.status_label)}${l.arrive && ['to_place', 'placed', 'printing', 'dispatched'].includes(l.status) ? ' · arriving ' + fd(l.arrive) + (l.delayed ? ' (new date)' : '') : ''}</span>${l.tracking ? `<br><span style=\"font-size:14px\">Tracking: ${/^https?:/.test(l.tracking) ? `<a href=\"${esc(l.tracking)}\" target=\"_blank\" rel=\"noopener\">track your parcel</a>` : esc(l.tracking)}</span>` : ''}${l.proof && l.proof.status === 'approved' ? `<br><span style=\"font-size:13px;color:var(--ink2)\">Proof approved by ${esc(l.proof.by)}. Reference ${esc(l.proof.ref)}.</span>` : ''}${l.status === 'art' ? `<br><label class=\"btn small green\" style=\"margin-top:6px\">Upload your artwork<input type=\"file\" class=\"sr\" multiple accept=\".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png\" data-att=\"${l.n}\"></label>` : ''}</div>`).join('')}\n"
          "  ${o.invoice ? `<p style=\"font-size:14px\"><a href=\"${esc(o.invoice)}\" target=\"_blank\" rel=\"noopener\">Your invoice</a></p>` : ''}</div>\n"
          "  <aside class=\"sum\"><h3>Order summary</h3>${o.lines.map(l => `<div class=\"r\"><span>${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(l.sell / 100)}</span></div>`).join('')}<div class=\"r\"><span>Delivery</span><span>${o.delivery ? money(o.delivery / 100) : 'Free'}</span></div>${o.discount ? `<div class=\"r\"><span>Discount</span><span>−${money(o.discount / 100)}</span></div>` : ''}<div class=\"r t\"><span>Total</span><span>${money(o.total / 100)}</span></div></aside></div>\n"
          "  <p class=\"center\">${o.status === 'pending' ? '<a class=\"btn green\" href=\"#/basket\">Back to your basket</a>' : '<a class=\"btn ghost\" href=\"#/products\">Back to the shop</a>'}</p>`;\n"
          "  app.querySelectorAll('[data-att]').forEach(inp => inp.onchange = async () => { const files = [...inp.files]; if (!files.length) return; const line = o.lines.find(l => l.n === +inp.dataset.att); try { const r = await SHOP_SERVER.attach(token, line ? line.id || 0 : 0, files); toast(r.ok ? 'Thanks, we’ve got your artwork' : (r.error || 'Upload failed')); } catch (e) { toast(e.message); } viewServerOrder(token); });\n"
          "}\n"
          "function viewHelp(k) {", app, 'server order view')

# 5. index.html: live settings + hook script, preview bar only while checkout is closed
if 'config.php' not in idx:
    idx = sub('<script src="config.js"></script>', '<script src="config.js"></script>\n<script src="config.php"></script>\n<script src="shop-api.js"></script>', idx, 'live scripts in index.html')
if 'preview-bar' in idx and 'SHOP_CONFIG.checkoutEnabled' not in idx:
    idx = sub('<script src="app.js"></script>', '<script>if(window.SHOP_CONFIG&&SHOP_CONFIG.server&&SHOP_CONFIG.checkoutEnabled){var pb=document.getElementById(\'preview-bar\');pb&&pb.remove()}</script>\n<script src="app.js"></script>', idx, 'hide preview bar when live')

(d / 'app.js').write_text(app)
(d / 'index.html').write_text(idx)
print('patched:', ', '.join(done) or 'nothing to do')

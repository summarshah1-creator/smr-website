# Print shop: go-live checklist

The shop is on the `print-shop` branch. Nothing here is live until the branch is merged into `main`.
Checkout stays closed on the server until a markup is set **and** checkout is switched on **and** a Stripe key is there.

## Owner decisions (needed before launch)
- [ ] **Markup**: SMR Admin → Print shop → Settings → Markup (percent on top, or multiply). Prices round up to whole pounds.
- [ ] **Cut-off buffer**: bring supplier cut-offs forward by 2–3 hours so there's time to place orders by hand (Settings → "Bring cut-offs forward"). Currently 0.
- [ ] **Extra safety day** on delivery dates (Settings, currently 0).
- [ ] **Delivery**: the server currently shows delivery as a separate line (matches today's shop page). Once the shop page builds the supplier delivery charge into each price ("free delivery", bundle prices), switch Settings → Delivery to "Free delivery" and check the review step's total matches the product page (see "Keep in step").
- [ ] **Returns, reprints and cancellations wording** for the Terms page (#/help/terms is still a draft).
- [ ] **Vinyl Banners Printing**: is VAT in their prices, and what does delivery really cost? (£14.99 assumed.)
- [ ] **Elegant Event Essentials**: 15% off the website price (done in the price data).
- [ ] **Supplier trade accounts / plain-label delivery** answers (Banana Print, Vinyl Banners Printing, Elegant Event Essentials, Cheapest Print Online).

## Set up in SMR Admin
- [ ] Stripe: Print shop → Settings → Card payments. It uses the Jobs & payments key by default, or paste a separate key. Never paste a key in chat.
- [ ] Anthropic key + monthly cap for the free spelling & grammar check (Proofs ⚙; the shop's own monthly limit is in Print shop → Settings, default $10).
- [ ] SMR Admin → Email set up (customer confirmations and delay emails go from summar@smrgraphics.co.uk).
- [ ] Supplier order mailbox (Print shop → Settings): the address used to order from suppliers. Put our order number (SMR-P…) in every supplier order's reference so their emails match up.
- [ ] Discount codes (Settings → Discount codes), if any.
- [ ] Optional: SiteGround cron every 5 min `php …/demo-admin/cron.php` so payments, the supplier inbox and cut-off warnings are checked even when nobody has SMR Admin open.

## Apple Pay and Google Pay
- Stripe Checkout shows Apple Pay and Google Pay by itself (the shop no longer fixes payment_method_types). Turn both on in Stripe → Settings → Payment methods.
- Apple Pay on a Stripe-hosted Checkout page needs nothing on our domain. Only if we ever move to an on-page payment form: Stripe → Settings → Payment method domains → add smrgraphics.co.uk (and smrdigital.co.uk once it resolves).

## Prices and what customers can see (30 Nov 2026)
- Pricing model (project doc claude/print-shop-pricing-model.md): profit per line = max(£10, £5 + 25% of the first £100 of cost + 10% above); the 1.5% + 20p card fee is covered; price = nearest whole pound ending in 5 or 9, rounded down only if that loses no more than £1.50. Same maths in app.js (priceFor) and demo-lib/shop_more.php (shop_price_for); every figure editable in SMR Admin → Print shop → Settings → Pricing, with a live examples table.
- On the live site the price data is stored as shop/data/*.json.php (first line `<?php exit; ?>`), so nobody can download costs. The page reads customer prices from api.php?a=pdata (whole pounds, suppliers shown only as s1…s6 tags, no `src`). shop/config.js is a customer-safe copy written by the patch script. Check after each deploy: `curl https://smrgraphics.co.uk/shop/data/index.json.php` returns nothing.
- Saved quotes (shop_quotes): held 7 days; an order that matches a live quote never pays more than quoted. Saving one emails the link and adds a lead.
- Problem reports (customer order page → Report a problem): photos required (whole item + close-up, plus the parcel and label for delivery damage; 2–10), kept as sent with sha256 + camera time; within 7 days of delivery (Settings). SMR Admin → Print shop → Problems: photos, signed proof, evidence pack ZIP, ready supplier + customer messages, status.

## Test before switching on
- [ ] Put a Stripe **test** key in, check the pricing figures (Settings → Pricing, examples table), switch checkout on.
- [ ] Place a test order end to end on a phone (upload artwork, approve the proof, pay with 4242 4242 4242 4242), check: order in SMR Admin → Print shop, confirmation email, invoice, order page.
- [ ] Try a refund on the test order.
- [ ] Swap to the live Stripe key.
- [ ] `php .github/tools/shop_test.php` passes (135 checks, fake Stripe/email/AI).

## Keep in step (when the front end changes)
- The front end is built in the Claude preview (/home/claude/shop/site, artifact 276d58c8…). To update: copy site/ into shop/ (keep api.php, admin.php, config.php, shop-api.js, admin-light.css; docs live in .github/tools/shop-docs/, never in shop/), then run `python3 .github/tools/shop_frontend_patch.py shop`.
- The server re-prices everything from shop/data with the same rules as app.js: when()/candidates()/route(), supplier delivery fees + free thresholds, markup rounding, discounts (demo-lib/shop.php: shop_when, shop_candidates, shop_route, shop_quote). If app.js changes how delivery or bundles are priced, change shop_quote to match. The Pay button always shows the server's total, so a mismatch shows as a price change on the review step, never a wrong charge.
- UK bank holidays: SHOP_HOL in demo-lib/shop.php and HOL in app.js (add 2028 dates before the end of 2027).
- Mainland-UK-only postcode rule: SHOP_BLOCK_PC in demo-lib/shop.php (server) and the shop page's own check.

## How an order flows
1. Customer uploads artwork (checked + spelling check), approves the proof (5 ticks + full name), pays by card (Stripe Checkout).
2. SMR Admin → Print shop: the item shows "Place with <supplier>", the price ID, the exact spec to copy, the supplier cut-off, cost vs sell. Place it, type the supplier's order number, set "Placed".
3. Supplier emails land in the ordering mailbox and are matched to the order: dispatch emails fill in tracking, delays and problems push to your phone with a ready message for the customer.
4. Delays: "Delayed…" sets a new date and emails/WhatsApps the customer. Problems: photos + a ready message for the supplier. Refunds go back through Stripe.
5. Design-service requests go to Leads.

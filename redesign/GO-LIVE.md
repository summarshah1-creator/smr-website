# SMR Studios redesign: going live

Status: **preview only**. Nothing here is on the live site. The source is in `redesign/` on the branch `redesign-preview`. Never merge that branch into main without the owner's OK.

Preview: Claude artifact 83c6f9fa-5f26-41a1-9775-f288103aa9a2.

## Build
`python3 build.py` writes index.html, digital.html, graphics.html, marketing.html and plates.html. It uses `parts/` (splash, language menu, accessibility panel and plate-builder markup taken from the live site and NGS).

## Before going live
1. In `build.py` → `page()`: remove `<meta name="robots" content="noindex">` (preview only).
2. Change the game links from `https://smrgraphics.co.uk/flappykabootar?s=site` and `/jummahdash?s=site` to the relative paths `/flappykabootar?s=site` and `/jummahdash?s=site` (absolute only so they work in the preview).
3. Delete the copied `calculator/`; the live site already has `/calculator/`. Keep the iframe `calculator/?embed=1` (it then points at the live one). Check the `{smrCalcHeight}` postMessage still resizes it.
4. Replace the copies `js/plate.js` and `js/mockup.js` with the live `plate.js` and `mockup.js`, or point the script tags at them.
5. Language switcher: Google Translate only loads on the real domain, so test it there. Until then it shows "Translation will switch on once the website is live on smrstudios.co.uk."

## Files that replace the live single page
- New: `index.html` (home), `digital.html`, `graphics.html`, `marketing.html`, `plates.html`, `css/site.css`, `css/plates.css`, `js/site.js`, `js/showcase.js`, `js/lang.js`, `js/a11y.js`, `js/plates.js`.
- New assets: `assets/event/*`, `assets/work/*` (new: krispy-leaflet, tutorbook-roller, alloy-roller, snw-cap, kaya-hoodie), `assets/ic-mockup.svg`, `assets/ic-plates.svg`, `assets/flags/*`, `fonts/opendyslexic-*`, `fonts/Poppins-*`.
- The live `index.html` (with all its views) is replaced. **Keep everything else** on the server: `/demo/`, `/demo-admin/`, `/flappy/`, `/jummahdash/`, `/music/`, `/hub/`, `/share/`, `/proofs/`, `/plans/`, `/invoices/`, `/jobs/`, `/designs/`, `/kayafootball/`, `/grillhouse/`, `/calculator/`, `carplate.js`, `assets/ai/`, `assets/brand/`, `assets/clients/`, `assets/apps/` and the root `.htaccess` rules for /m/, /p/, /j/, /i/, /c/, /d/, /app-demo/ and /player.

## .htaccess changes (root)
```
# Plates is now its own page
RewriteRule ^plates/?$ plates.html [L]
# clean URLs for the division pages (optional)
RewriteRule ^(digital|graphics|marketing)/?$ $1.html [L]
```
Remove the old `RewriteRule ^plates$ index.html [L]`.

Old links keep working through the script at the top of every page:
- `/#digital`, `/#graphics`, `/#marketing` and `/#plates` go to the matching page.
- `/?mockup=<product>&img=…&back=…` (used by Proofs → "See it for real") goes to `graphics.html?mockup=…`, which opens Mock-up Studio.

Check `go()` links in other places, such as emails and posts. `smrgraphics.co.uk/plates` keeps working through the rule above.

## Live rules carried over
- The intro splash shows once per session (sessionStorage `smr-splash`). It is skipped with reduced motion, and a tap skips it.
- Enquiry forms open WhatsApp as `Hi {Brand}! I'm {name}[ from {business}].\nI'm interested in: {service}\n{details}`, using the live SVCOPTS lists. Plates uses `Number plates / Show plates / Private registration / Something else`.
- Plate builder:
  - Live code, with the same steps and the same show-only rules (tint, hex and bevelled force a show plate).
  - The WhatsApp order message is unchanged.
  - "See it on your car" is in the markup but hidden (`[data-carplate]{display:none}`). Remove that rule to bring it back; it also needs `carplate.js`.
  - No Beta labels.
- Saved settings: language is stored in localStorage `smrLang` and accessibility in `smrA11y`.

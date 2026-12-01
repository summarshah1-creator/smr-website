(function () {
'use strict';
const C = window.SHOP_CONFIG;
/* Shop contact (owner 1 Dec): WhatsApp / phone are settings (SHOP_CONFIG.contact; live: SMR Admin → Print shop → Settings → Contact).
   Blank = not shown anywhere; every WhatsApp button falls back to an email with the same message filled in. */
const CT = (() => { const c = C.contact || {}, d = s => String(s || '').replace(/\D/g, ''), i = s => { s = d(s); return s.startsWith('0') ? '44' + s.slice(1) : s; };
  const wa = i(c.whatsapp), ph = d(c.phone), sp = s => s.replace(/^(\d{5})(\d+)$/, '$1 $2');
  return { wa, waShow: wa ? sp(d(c.whatsapp)) : '', phone: ph, phoneShow: ph ? sp(ph) : '', tel: ph ? '+' + i(ph) : '', email: String(c.email || 'summar@smrgraphics.co.uk').toLowerCase() }; })();
const mailTo = (subject, body) => 'mailto:' + CT.email + '?subject=' + encodeURIComponent(subject || 'SMR Print enquiry') + (body ? '&body=' + encodeURIComponent(body) : '');
// a link that asks us something: WhatsApp when a number is set, else an email with the same words
const askHref = (subject, text) => CT.wa ? 'https://wa.me/' + CT.wa + (text ? '?text=' + encodeURIComponent(text) : '') : mailTo(subject, text);
const askVia = () => CT.wa ? 'on WhatsApp' : 'by email';
window.SHOP_ASK = { href: askHref, via: askVia, ct: CT };
(fc => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fc) : fc())(() => { const f = document.getElementById('ft-ct'); if (f) f.textContent = [CT.waShow || CT.phoneShow].filter(Boolean).map(x => ' · ' + x).join(''); });   // footer number
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('smrshop-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('smrshop-' + k, JSON.stringify(v)); } catch (e) { } }
};
let INDEX = null; const PROD = {}; let PENDING_DESIGN = null; let CARRY = null; let EDIT = null;
const ART = {};   // in-memory artwork: lineId or product id -> { art (proof + mock-up picture), files }
let basket = store.get('basket', []);

/* ---------------- money ---------------- */
/* Pricing model (owner, 30 Nov 2026; project doc claude/print-shop-pricing-model.md). Same maths as shop_price_for() in demo-lib/shop.php.
   cost = what SMR pays for the line (supplier price inc VAT + the delivery it carries). Profit per line = max(min, base + banded % of cost);
   the card fee (cardPct % + cardFixed) is covered; then the nearest whole pound ending in 5 or 9, down only if the profit after the card fee
   stays at or above the floor (owner, 1 Dec: floorProfit() = max(£5, 20% of cost; 15% over £300)), else up. Same as shop_round_price(). */
const SHOWCOST = !C.server && store.get('showcost', false);      // preview only: show SMR's cost instead of the customer price
function targetProfit(c, M) { let t = +M.base, lo = 0; for (const [hi, pct] of M.bands) { if (c > lo) t += (Math.min(c, hi) - lo) * pct / 100; lo = hi; } return Math.max(+M.min, t); }
function floorProfit(c, M) { let pct = 0; for (const [hi, p] of M.bands) { pct = +p; if (c <= hi) break; } return Math.max(+M.min, c * pct / 100); }
const afterFee = (P, cost, M) => P - cost - (+M.cardFixed || 0) - (+M.cardPct || 0) / 100 * P;
function roundPrice(R, M, downOk) {
  const ends = (M.ends || [5, 9]).map(Number), ok = n => ends.includes(((n % 10) + 10) % 10);
  const r = Math.round(R * 100) / 100;
  let up = Math.ceil(r - 1e-9); while (!ok(up)) up++;
  let dn = Math.floor(r + 1e-9); while (!ok(dn)) dn--;
  if (up - r < 1e-9) return up;
  return (r - dn) <= (up - r) + 1e-9 && downOk && downOk(dn) ? dn : up;   // down only when the floor still holds
}
function priceTotal(c, M) { return roundPrice(c + targetProfit(c, M), M, dn => dn - c >= floorProfit(c, M) - 1e-9); }   // c already includes the card fee
function priceFor(cost, M) {
  let fee = +M.cardFixed || 0;
  for (let k = 0; k < 5; k++) { const c = cost + fee; fee = (+M.cardFixed || 0) + (+M.cardPct || 0) / 100 * (c + targetProfit(c, M)); }
  const c = Math.round((cost + fee) * 100) / 100;
  return roundPrice(c + targetProfit(c, M), M, dn => afterFee(dn, cost, M) >= floorProfit(cost, M) - 1e-9);
}
window.SHOP_PRICE = { priceFor, priceTotal, targetProfit, roundPrice, floorProfit };
(function pvBar() { const b = document.getElementById('pv-cost'), t = document.getElementById('pv-t'); if (!b) return;
  if (C.server) { const bar = document.getElementById('preview-bar'); bar && bar.remove(); return; }
  t.textContent = SHOWCOST ? 'Preview · showing YOUR COST prices (not what customers pay) · checkout locked' : 'Preview · customer prices with the agreed pricing · checkout locked';
  b.textContent = SHOWCOST ? 'Show customer prices' : 'Show my cost prices';
  b.onclick = () => { store.set('showcost', !SHOWCOST); location.reload(); }; })();
function sell(cost) {
  if (C.served) return cost;             // live site: the server sends customer prices, never costs
  if (!C.markup || SHOWCOST) return cost; // preview: cost price
  if (C.markup.type === 'model') return priceFor(cost, C.markup);
  const v = C.markup.type === 'percent' ? cost * (1 + C.markup.value / 100) : cost * C.markup.value;
  return Math.ceil(v);                   // whole pounds, never .99 / .90
}
/* Quantity ladder (owner, 30 Nov 2026), preview only (the live server sends prices with it done). Same as shop_ladder() in
   demo-lib/shop_more.php: per delivery speed, each bigger quantity costs clearly more than the one below (about +40% for double
   the quantity, steps £3–£10, never more than max(£5, 15%) over its normal price); the smallest quantity alone may drop (to 30%
   of cost profit, £3–£6) so the second keeps its normal price. Sets e[6] = ladder price, e[7] = normal price (whole pounds). */
const okE = (n, M) => (M.ends || [5, 9]).map(Number).includes(((n % 10) + 10) % 10);
const up59 = (n, M) => { while (!okE(n, M)) n++; return n; }, dn59 = (n, M) => { while (n > 0 && !okE(n, M)) n--; return n; };
function floorPrice(cost, M) { const min = M && M.bands ? floorProfit(cost, M) : Math.max(3, Math.min(6, .3 * cost));   // the floor (owner, 1 Dec)
  for (let n = Math.max(1, Math.floor(cost)); n < cost + 1e5; n++) if (okE(n, M) && n - (+M.cardFixed || 0) - (+M.cardPct || 0) / 100 * n - cost >= min - 1e-9) return n; return Infinity; }
const lstep = (below, qa, qb) => Math.max(3, Math.min(10, .4 * below * (qb / Math.max(1, qa) - 1)));
const LADDERED = new WeakSet();
function ladder(byQ, ov) {
  if (!byQ || LADDERED.has(byQ) || C.served || !C.markup || C.markup.type !== 'model') return; LADDERED.add(byQ);
  const M = C.markup, qs = Object.keys(byQ).map(Number).sort((a, b) => a - b), days = new Set();
  for (const q of qs) for (const e of byQ[q] || []) { e._c = e[1] + lineFee(e[2], e[1]); e[7] = priceFor(e._c, M); e[6] = e[7]; days.add(e[0]); }
  for (const d of days) {
    const base = {}, bc = {};
    for (const q of qs) for (const e of byQ[q] || []) if (e[0] === d && (base[q] == null || e[7] < base[q])) { base[q] = e[7]; bc[q] = e._c; }
    const lq = qs.filter(q => base[q] != null); if (!lq.length) continue;
    const L = { [lq[0]]: base[lq[0]] };
    if (lq.length > 1) { const want = dn59(Math.floor(base[lq[1]] - lstep(base[lq[0]], lq[0], lq[1])), M); if (want < base[lq[0]]) L[lq[0]] = Math.max(want, Math.min(base[lq[0]], floorPrice(bc[lq[0]], M))); }
    for (let k = 1; k < lq.length; k++) { const q = lq[k], pq = lq[k - 1], nb = base[q];
      const t = up59(Math.ceil(L[pq] + lstep(L[pq], pq, q) - 1e-9), M), cap = dn59(Math.floor(nb + Math.max(5, .15 * nb)), M);
      L[q] = Math.max(nb, Math.min(t, cap)); }
    for (const q of lq) for (const e of byQ[q]) if (e[0] === d) e[6] = L[q] < e[7] ? Math.max(L[q], floorPrice(e._c, M)) : Math.max(L[q], e[7]);
  }
  // speed premium (owner 1 Dec, lanyards): for the suppliers in C.speedPremium a faster speed always costs more than a slower one at the same quantity (next price ending 5/9). Same as shop_ladder().
  for (const q of qs) { const W = (byQ[q] || []).filter(e => (C.speedPremium || []).includes(e[2])).sort((a, b) => b[0] - a[0]); let top = null;
    for (const e of W) { if (top && e[0] < top[0] && e[6] <= top[1]) e[6] = up59(top[1] + 1, M); top = top && e[0] === top[0] ? [top[0], Math.max(top[1], e[6])] : [e[0], Math.max(top ? top[1] : 0, e[6])]; } }
  if (ov && Object.keys(ov).length) ownerApply(byQ, qs, ov, M);
}
/* Owner-set prices (owner, 1 Dec; index.json "ownerPrices", live: SMR Admin): on the standard (lowest-priced) speed the price IS the owner's,
   faster speeds never under it; below the profit floor only once he has confirmed it; then each bigger quantity stays dearer on every speed.
   e[8] = 1 marks an owner price (no ladder-floor clamp). Same as shop_owner_apply() in demo-lib/shop_more.php. */
function ownerFor(ids, sel) { const o = {}; for (const e of (INDEX && INDEX.ownerPrices) || []) if (ids.includes(e.pid) && Object.entries(e.sel || {}).every(([k, v]) => sel[k] === v)) o[e.qty] = { p: +e.price, ok: !!e.ok_below }; return o; }
function ownerApply(byQ, qs, ov, M) {
  let hit = false;
  for (const q in ov) { const es = byQ[q]; if (!es) continue; const o = ov[q], best = {};
    for (const e of es) if (best[e[0]] == null || e[6] < best[e[0]]) best[e[0]] = e[6];
    let std = null; for (const d in best) if (std === null || best[d] < best[std] || (best[d] === best[std] && +d > +std)) std = d;
    for (const e of es) { if (!o.ok && afterFee(o.p, e._c, M) < floorProfit(e._c, M) - 1e-9) continue;
      e[6] = String(e[0]) === String(std) ? o.p : Math.max(e[6], o.p); e[8] = 1; hit = true; } }
  if (!hit) return;
  const ds = [...new Set(qs.flatMap(q => (byQ[q] || []).map(e => e[0])))];
  for (const d of ds) { let prev = null;
    for (const q of qs) { const es = (byQ[q] || []).filter(e => e[0] === d); if (!es.length) continue; let mn = Math.min(...es.map(e => e[6]));
      if (prev !== null && mn <= prev) { const to = up59(prev + 1, M); es.forEach(e => { if (e[6] < to) { e[6] = to; e[8] = 1; } }); mn = to; }
      prev = mn; } }
}
// a ladder cut never takes a line under the ladder floor on what it really costs (a bundled line carries no delivery). Same as shop_quote().
const capSell = (e, c) => { const v = sell(c); return e && e[6] != null && e[7] != null && !SHOWCOST && !C.served ? Math.max(1, v + e[6] - e[7], e[6] < e[7] && !e[8] ? floorPrice(c, C.markup) : 0) : v; };   // e[8] = owner price: as he set it
const wholePounds = () => !!(C.served || (C.markup && !SHOWCOST));
function money(v) { return '£' + (wholePounds() ? Number(v).toLocaleString('en-GB', { maximumFractionDigits: 0 }) : Number(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })); }
// price per item: "8p each" / "£1.20 each"
function each(total, qty) { if (!qty) return ''; const u = total / qty; return u < 1 ? (u < 0.1 ? (Math.round(u * 1000) / 10) : Math.round(u * 100)) + 'p each' : '£' + u.toFixed(2) + ' each'; }
// every data file carries the build id, so a phone never reuses a file from an older version of the shop
const BUILD = window.SHOP_BUILD || '';
const dataUrl = f => (C.dataUrl ? C.dataUrl + encodeURIComponent(f) : 'data/' + f) + (BUILD ? (C.dataUrl ? '&' : '?') + 'v=' + BUILD : '');
async function getJSON(f, fresh) { const r = await fetch(dataUrl(f) + (fresh ? (dataUrl(f).includes('?') ? '&' : '?') + 'r=' + Date.now() : ''), fresh ? { cache: 'no-store' } : {}); if (!r.ok) throw new Error('missing ' + f); return r.json(); }
/* ---------------- dates ---------------- */
const HOL = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-04-02', '2027-04-05', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28'];   // same list as SHOP_HOL in demo-lib/shop.php
const isWD = d => d.getDay() % 6 !== 0 && !HOL.includes(iso(d));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function nextWD(d) { const x = new Date(d); do { x.setDate(x.getDate() + 1); } while (!isWD(x)); return x; }
function addWD(n, from) { let d = from ? new Date(from) : lnow(); for (let k = 0; k < n; k++) d = nextWD(d); return d; }
// Our order/approval deadline is the supplier's advertised cut-off (in the price data) minus a buffer: 2 hours by default
// (owner 30 Nov), set in SMR Admin → Print shop → Settings, per supplier if needed. Same as shop_buffer() in demo-lib/shop.php.
const bufH = s => { const o = C.cutoffBuffers ? C.cutoffBuffers[s] : null; const v = o != null && o !== '' ? o : (C.cutoffBufferHours != null ? C.cutoffBufferHours : 2); return Math.max(0, Math.min(12, +v || 0)); };
// Shop times are London times whatever the visitor's clock is set to: lnow() = London's wall clock as a local Date.
const LFMT = (() => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch (e) { return null; } })();
function lnow() { const n = new Date(); if (!LFMT) return n; const p = {}; for (const x of LFMT.formatToParts(n)) p[x.type] = +x.value; return new Date(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second, n.getMilliseconds()); }
// When an option arrives if ordered (and artwork approved) now, and our deadline to get that date (London time).
function when(e, now = lnow()) {
  const cut = Math.max(0, e[4] - bufH(e[2]));
  let start = new Date(now); start.setHours(0, 0, 0, 0);
  const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  if (!isWD(start) || h >= cut) start = nextWD(start);
  const deadline = new Date(start); deadline.setHours(Math.floor(cut), Math.round((cut % 1) * 60), 0, 0);
  return { arrive: addWD(e[0] + (C.extraDays || 0), start), deadline, key: iso(addWD(e[0] + (C.extraDays || 0), start)) };
}
const fmtT = d => { if (d.getHours() === 0 && d.getMinutes() === 0) return 'midnight'; const h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? 'am' : 'pm'); };
// "3:00pm today" / "4:30pm tomorrow" / "3:00pm on Wednesday 2 Dec" (short: "3:00pm Wed")
function fmtDeadline(d, short) {
  if (d.getHours() === 0 && d.getMinutes() === 0) { const y = new Date(d - 1); return 'midnight ' + fmtDeadline(y, short).replace(/^\S+ /, '').replace(/^today$/, 'tonight').replace(/^tomorrow$/, 'tomorrow night'); }
  const t = lnow(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0);
  const days = Math.round((x - t) / 864e5);
  return fmtT(d) + ' ' + (days === 0 ? 'today' : days === 1 ? 'tomorrow' : short ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : 'on ' + d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }));
}
const fmtD = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const speedName = d => { const t = lnow(); t.setHours(0,0,0,0); let n = 0, x = new Date(t); while (iso(x) < iso(d)) { x = nextWD(x); n++; } return n <= 1 ? 'Next working day' : n + ' working days'; };
/* ---------------- toast ---------------- */
let tt; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2600); }
/* ---------------- data ---------------- */
async function index(fresh) { if (!INDEX || fresh) { const j = await getJSON('index.json', fresh); j.held = j.products.filter(p => p.hold); j.soon = j.products.filter(p => p.soon && !p.hold); j.products = j.products.filter(p => !p.soon && !p.hold); j.shown = j.products.filter(p => !p.hub); INDEX = j; } return INDEX; }
// size listings (A5 Flyers, DL Flyers…) open their base product with that size fixed; the base (hub) is hidden from the lists
const lstOf = id => INDEX && INDEX.products.find(x => x.id === id && x.base);
const famOf = base => INDEX ? INDEX.products.filter(x => x.base === base) : [];
const inCat = (p, cat) => !cat || p.cat === cat || (p.xcat || []).includes(cat);
const BUNDLES = {};
async function loadProduct(id, fresh) {
  const ix = await index(fresh), e = ix.products.find(x => x.id === id);
  if (e && e.base) return product(e.base);
  if (e && e.f) { if (fresh || !BUNDLES[e.f]) BUNDLES[e.f] = getJSON(e.f, fresh); const b = await BUNDLES[e.f]; if (!b[id]) throw new Error('missing'); return b[id]; }
  return getJSON(id + '.json', fresh);
}
// if a file didn't load (old copy cached on the phone, or a blip), fetch the list again fresh and try once more
async function product(id) {
  if (!PROD[id]) {
    try { PROD[id] = await loadProduct(id); }
    catch (e) { delete BUNDLES[(INDEX && (INDEX.products.find(x => x.id === id) || {}).f) || '']; PROD[id] = await loadProduct(id, true); }
    if (PROD[id] && PROD[id].prices) stripHidden(PROD[id].prices);
  }
  return PROD[id];
}
// product picture: the photo for hand-built products, a drawn sample for the rest
// second pictures: our 3D render beside the real-life photo (img/p-<id>-3d.webp)
const ALT_IMG = Object.fromEntries(['printed-t-shirts', 'branded-clothing-hoodies-sweatshirts-fle', 'lanyards', 'cushions', 'cube-seats', 'roller-banners', 'flags', 'exhibition-stands', 'printed-umbrellas', 'printed-water-bottles', 'compliment-slips', 'presentation-folders', 'letterheads', 'perfect-bound-booklets', 'caf-barrier-banners', 'crowd-barrier-covers', 'diaries', 'heras-fence-covers', 'magnetic-signs', 'usb-sticks', 'partition-screens', 'snap-frames', 'printed-parasols', 'parasol-bases', 'wireless-chargers', 'desk-planners', 'ice-scrapers', 'bag-toppers', 'bottle-neck-tags', 'boxes-with-handles', 'belly-bands', 'box-sleeves', 'pillow-boxes', 'coffee-cup-sleeves', 'magnetic-calendars', 'flyers', 'business-cards', 'postcards', 'greeting-cards', 'posters', 'pvc-banners', 'menus', 'perforated-leaflets-sheets', 'loyalty-cards', 'bookmarks', 'christmas-cards', 'door-hangers', 'gift-vouchers', 'invitations', 'mouse-mats', 'notepads', 'rsvp-cards', 'save-the-date-cards', 'place-cards', 'selfie-frames', 'strut-cards', 'wall-calendars', 'desk-calendars', 'wall-planners', 'envelopes', 'rigid-signs-foamex-foam-board-correx-alu', 'a-boards', 'correx-a-boards', 'light-boxes', 'printed-bags', 'bollard-covers', 'table-talkers'].map(k => [k, [k + '-3d']]));
// branded chairs: the four chair styles as extra pictures (owner: never a person sitting in a chair)
ALT_IMG['custom-printed-lanyards'] = ['lanyards-3d'];
ALT_IMG['branded-chairs'] = ['branded-chairs-deck', 'branded-chairs-deck-arms', 'branded-chairs-alu', 'branded-chairs-director'];
ALT_IMG['power-banks'] = ['power-banks-all', 'power-banks-4000-red', 'power-banks-2200-red', 'power-banks-1200-red', 'power-banks-wheat-straw', 'power-banks-biodegradable'];
// one picture per fabric colour (owner 30 Nov): img/p-<id>-c-<colour-slug>.webp, made from the owner's own photos;
// the main picture follows the colour the customer picks
const COLOUR_IMG = {"fitted-tablecloths":{"o":"Background Colour","c":["black","blush-pink","burgundy","green","light-grey","lilac","mustard-gold","navy-blue","pink","purple","red","royal-blue","sage-green","sky-blue","white","yellow"]},"flat-tablecloths":{"o":"Background Colour","c":["black","blush-pink","burgundy","green","light-grey","lilac","mustard-gold","navy-blue","pink","purple","red","royal-blue","sage-green","sky-blue","white","yellow"]},"stretch-tablecloths":{"o":"Background Colour","c":["black","white"]},"table-runners":{"o":"Background Colour","c":["black","burgundy","hot-pink","navy-blue","purple","red","royal-blue","white"]}};
const colourImg = (id, sel) => { const m = COLOUR_IMG[id]; if (!m || !sel) return null; const v = String(sel[m.o] || '').toLowerCase().replace(/\s+/g, '-'); return m.c.includes(v) ? id + '-c-' + v : null; };
// size listings (A5 Flyers, A4 Tri-Fold Leaflets…) show their base product's photo/render, not a drawn flat sheet (owner 30 Nov)
const imgOf = p => p.img || (p.base && INDEX && (INDEX.products.find(x => x.id === p.base) || {}).img) || null;
// Homepage (owner 30 Nov): each category tile shows a realistic photo of that category's products (img/cat-<slug>.webp)
const CAT_IMG = { 'Lanyards & ID': 'lanyards-id', 'Flyers & leaflets': 'flyers-leaflets', 'Folded leaflets': 'folded-leaflets', 'Booklets & brochures': 'booklets-brochures', 'Business cards': 'business-cards', 'Stationery': 'stationery', 'Cards & invitations': 'cards-invitations', 'Posters': 'posters', 'Large format & banners': 'large-format-banners', 'Signs & boards': 'signs-boards', 'Stickers & labels': 'stickers-labels', 'Menus & hospitality': 'menus-hospitality', 'Packaging': 'packaging', 'Event & table': 'event-table', 'Promotional & clothing': 'promotional-clothing' };
// Homepage best sellers: a realistic photo in place of a plain render, home page only (img/p-<id>-home.webp)
const HOME_IMG = new Set(['appointment-cards', 'booklets', 'caf-barrier-banners', 'certificates', 'custom-packaging-boxes', 'diaries', 'exhibition-replacement-graphics', 'fabric-displays', 'light-boxes', 'mouse-mats', 'ncr-pads', 'new-address-cards', 'notebooks', 'paper-bags', 'paper-cups', 'partition-screens', 'perforated-leaflets-sheets', 'personalised-keyrings', 'pizza-boxes', 'placemats', 'printed-bags', 'save-the-date-cards', 'snap-frames', 'stickers-labels', 'tickets', 'wall-calendars', 'window-clings-stickers', 'wire-bound-booklets', 'wireless-chargers', 'wrapping-paper']);
const pimg = (p, size = 400) => imgOf(p) ? `src="img/p-${imgOf(p)}.webp?v=${window.SHOP_BUILD || 1}"` : `src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" data-thumb="${esc(p.id)}" data-size="${size}"`;
// owner 30 Nov: no drawn placeholder (a flat sheet with the product name) anywhere; a product with no photo/render yet
// shows a plain blank tile instead (thumbs.js is no longer used for product pictures)
const NOPIC = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#f1efea"/></svg>');
function fillThumbs(root) { (root || app).querySelectorAll('img[data-thumb]').forEach(im => { im.removeAttribute('data-thumb'); im.src = NOPIC; }); }
// big products keep their prices in smaller files (per size, or size + pages); load the one we need
// price lines that failed the price check (index.json hidePid) are never shown or sold
const stripHidden = pr => { const H = INDEX && INDEX._hid || (INDEX && (INDEX._hid = new Set(INDEX.hidePid || []))); if (!H || !H.size || !pr) return pr; for (const k in pr) { const r = pr[k]; for (const q in r) { r[q] = (r[q] || []).filter(e => !H.has(String(e[3]))); if (!r[q].length) delete r[q]; } if (!Object.keys(r).length) delete pr[k]; } return pr; };
async function ensurePrices(p, sel) {
  if (!p.chunks) return;
  const f = p.chunks.files[p.opts.slice(0, p.chunks.n).map(o => sel[o]).join('|')];
  if (!f) return; p._got = p._got || {};
  if (!p._got[f]) p._got[f] = getJSON(f).catch(() => getJSON(f, true)).then(part => Object.assign(p.prices, stripHidden(part.prices || part)));
  try { await p._got[f]; } catch (e) { delete p._got[f]; throw e; }
}
// One photo per product, chosen to match the selected size. 'wall'/'table' are drawn to real scale.
// Owner 30 Nov: the live mock-up ("see your design on the product") is switched off for now; all the code stays so it can be tuned and turned back on.
const MOCKUP_ON = false;
const SCENES_FOR = {
  'flyers': s => s.Size === 'DL' ? 'dl' : /^(A5|A6|A7)$/.test(s.Size) ? 'a5' : /^(A4|A3)$/.test(s.Size) ? 'a4' : 'table',
  'business-cards': () => 'bc',
  'posters': () => 'wall',
  'roller-banners': () => 'roll',
  'pvc-banners': s => { const m = sizeMM(s, 'pvc-banners'); const r = m ? m[0] / m[1] : 2; return r > 1.85 && r < 2.45 ? 'pvc' : 'wall'; }, 'stickers': () => 'sticker', 'table-talkers': () => 'table',   // owner 30 Nov: card prism only, never the acrylic stand scene
  'folded-leaflets': () => 'table', 'booklets': () => 'table', 'postcards': () => 'table', 'letterheads': () => 'table',
  'compliment-slips': () => 'table', 'ncr-pads': () => 'table', 'menus': () => 'table', 'greeting-cards': () => 'table',
  'presentation-folders': () => 'table'
};
const PREFER = ['A5', '85 x 55 mm', 'A2', 'Standard', '800 x 2000 mm', '150gsm Silk', '400gsm Silk', '170gsm Gloss', 'Double sided', 'No lamination', 'Square corners', 'Half fold', '130gsm Silk', '8 pages', 'Self cover', '120gsm', '2-part', '200 pages per pad', '350gsm Silk', '2 x 1 m', '440gsm PVC', 'Hemmed with eyelets', 'Glued', 'Matt lamination'];
function unitName(p, st) {
  if (p.id === 'ncr-pads' && st && st.sel && /^Loose/.test(st.sel['Sets per pad'] || '')) return 'NCR sets';
  const n = p.name.replace(/\s*\(.*?\)\s*/g, ' ').trim().replace(/\b(?!NCR|PVC)([A-Z])([a-z]+)/g, (m, a, b) => a.toLowerCase() + b);
  return st && +st.qty === 1 ? oneOf(n) : n;
}
// owner 30 Nov: wording right for quantity 1 ("1 roller banner", "1 mug or tumbler")
function oneOf(n) {
  const w = s => s.replace(/([A-Za-z]+)$/, x => /ies$/.test(x) ? x.slice(0, -3) + 'y' : /(ch|sh|x|ss)es$/.test(x) ? x.slice(0, -2) : /[^s]s$/.test(x) ? x.slice(0, -1) : x);
  return n.split(/\s+&\s+/).map(w).join(' or ');
}
// owner 30 Nov: saved quotes and order lines name the category and the listing ("Flyers & leaflets: A5 Flyers")
function lineTitle(l) {
  const n = l.name || ''; if (/: /.test(n)) return n;
  const e = INDEX && INDEX.products.find(x => x.id === (l.listing || l.pid)), c = e && e.cat;
  return c && norm(c) !== norm(n) ? c + ': ' + n : n;
}
const REC_QTY = { flyers: 500, 'folded-leaflets': 500, 'business-cards': 500, postcards: 250, 'stickers-labels': 250, menus: 250, 'greeting-cards': 100, 'christmas-cards': 100, invitations: 100 };
const PREFER_BY = { flyers: ['A5', '130gsm Gloss', 'Single sided', 'No lamination'], postcards: ['A6', '350gsm Silk', 'Double sided'], 'greeting-cards': ['A6', '350gsm Silk', 'Single sided'], 'presentation-folders': ['A4', 'Glued', 'Single sided'], 'ncr-pads': ['A4', '200 pages per pad'], menus: ['A4', 'Half fold', '250gsm Silk', 'Double sided'], 'folded-leaflets': ['A4', 'C-fold (roll fold)', '130gsm Silk'], booklets: ['A5', '8 pages', '130gsm Silk', 'Self cover'], letterheads: ['120gsm', 'Single sided'], 'compliment-slips': ['120gsm', 'Single sided'], 'pvc-banners': ['2 x 1 m', '440gsm PVC', 'Hemmed with eyelets'], 'table-talkers': ['A6'] };
/* ---------------- size maths ---------------- */
const ISO = { A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148], A7: [74, 105], DL: [99, 210], B0: [1000, 1400], B1: [707, 1000], B2: [500, 707], 'A4 Slim': [105, 297], 'A5 Slim': [74, 210] };
function sizeMM(sel, pid) {
  const GP = PROD[pid]; if (GP && GP.kind) { if (GP.mmOpt && GP.mm && GP.mm[sel[GP.mmOpt]]) return GP.mm[sel[GP.mmOpt]]; return GP.fixedMM || null; }
  const FIXED = { 'business-cards': '85 x 55 mm', letterheads: 'A4', 'compliment-slips': 'DL' };
  const s = sel.Size || sel['Flat size'] || FIXED[pid] || '';
  if (pid === 'presentation-folders') return { A4: [220, 310], A5: [153, 215], DL: [104, 215] }[s] || null;
  let mm = s.match(/^([\d.]+) x ([\d.]+) m$/); if (mm) return [mm[1] * 1000, mm[2] * 1000];
  if (ISO[s]) return ISO[s];
  let m = s.match(/^(A[0-4]) Strip/); if (m) { const [a, b] = ISO[m[1]]; return [a / 2, b]; }
  m = s.match(/Square (\d+)/); if (m) return [+m[1], +m[1]];
  m = s.match(/(\d+) x (\d+) mm/); if (m) return [+m[1], +m[2]];
  m = s.match(/(\d+) (?:in )?x (\d+) in/); if (m) return [m[1] * 25.4, m[2] * 25.4];
  return null;
}
/* ---------------- basket ---------------- */
function saveBasket() { store.set('basket', basket); badge(); acctPushBasket(); }
function badge() { const n = basket.length, b = $('#basket-count'); b.hidden = !n; b.textContent = n; }
// Which of two options for one line is better: item + the delivery it carries on its own (a dearer, faster option can be
// cheaper overall once it passes a supplier's free-delivery threshold), then the lower customer price (quantity ladder), then the
// later order deadline. Same as shop_cand_better() in demo-lib/shop.php, so the page and the server pick the same option.
function candBetter(a, b) {
  const x = a[1] + lineFee(a[2], a[1]), y = b[1] + lineFee(b[2], b[1]);
  if (Math.abs(x - y) > 1e-9) return x < y;
  const pa = a[6] != null ? +a[6] : 0, pb = b[6] != null ? +b[6] : 0; if (pa !== pb) return pa < pb;
  return when(a).deadline > when(b).deadline;
}
function candidates(line) {
  // best entry per supplier that arrives in time
  const by = {};
  for (const e of line.entries) { const sup = e[2]; if (when(e).key <= line.days && (!by[sup] || candBetter(e, by[sup]))) by[sup] = e; }
  if (!Object.keys(by).length) { // chosen date no longer possible (cut-off passed): fall back to the earliest arrival
    const soon = line.entries.map(e => when(e).key).sort()[0];
    for (const e of line.entries) if (when(e).key === soon && (!by[e[2]] || candBetter(e, by[e[2]]))) by[e[2]] = e;
    line.late = true;
  }
  return Object.values(by).sort((a, b) => candBetter(a, b) ? -1 : candBetter(b, a) ? 1 : 0);
}
// Supplier delivery, as SMR pays it. A supplier with bundle:true charges once per order; otherwise each item is costed on its own.
function lineFee(s, cost) {
  const r = C.delivery[s] || { fee: 0 }; let f = r.fee || 0;
  if (r.freeOverExVat && cost / 1.2 >= r.freeOverExVat) f = 0;
  if (r.freeOverIncVat && cost >= r.freeOverIncVat) f = 0;
  return f;
}
const groupFee = (s, sub) => sub > 0 ? lineFee(s, sub) : 0;
// delivery charge carried by each line (bundle suppliers: the whole charge sits on that supplier's first line)
function perFees(pick) {
  const per = pick.map(() => 0), subs = {}, first = {};
  pick.forEach((e, i) => { const s = e[2], r = C.delivery[s] || {}; if (r.bundle) { subs[s] = (subs[s] || 0) + e[1]; if (first[s] == null) first[s] = i; } else per[i] = lineFee(s, e[1]); });
  for (const s in subs) per[first[s]] = groupFee(s, subs[s]);
  return per;
}
// Some suppliers (sameTurn) make every item in one order at the same turnaround: use the fastest one any line needs.
function harmonise(lines, pick) {
  if (!C.harmonise) return pick.slice();   // owner 1 Dec: a price never goes up without the customer choosing it: each line keeps its own speed. Same as shop_harmonise().
  const ps = pick.slice(), idx = ps.map((e, i) => (C.delivery[e[2]] || {}).sameTurn ? i : -1).filter(i => i >= 0);
  if (idx.length < 2) return ps;
  const T = Math.min(...idx.map(i => ps[i][0]));
  for (const i of idx) if (ps[i][0] !== T) {
    let b = null; for (const e of lines[i].entries) if (e[2] === ps[i][2] && e[0] === T && (!b || e[1] < b[1])) b = e;
    if (!b) return null; ps[i] = b;
  }
  return ps;
}
function route(lines) {
  // choose a supplier per line to minimise item cost + supplier delivery charges
  const cands = lines.map(candidates);
  let best = null; const pick = new Array(lines.length);
  const total = () => {
    const ps = harmonise(lines, pick); if (!ps) return null;
    const per = perFees(ps); let items = 0, del = 0; const fees = {};
    ps.forEach((e, i) => { items += e[1]; del += per[i]; fees[e[2]] = (fees[e[2]] || 0) + per[i]; });
    return { items, del, fees, per, pick: ps };
  };
  let n = 0;
  (function rec(i) {
    if (n > 20000) return;
    if (i === lines.length) { n++; const t = total(); if (t && (!best || t.items + t.del < best.items + best.del - 1e-9)) best = t; return; }
    for (const c of cands[i].slice(0, 4)) { pick[i] = c; rec(i + 1); }
  })(0);
  if (best) best.lines = lines;
  return best;
}
// Parcels: suppliers that send an order together arrive on their slowest item's date.
function parcels(R) {
  const g = []; const by = {};
  R.pick.forEach((e, i) => {
    const r = C.delivery[e[2]] || {}; const w = promised(R, i, when(e).arrive);
    if (r.together) { if (!by[e[2]]) { by[e[2]] = { idx: [], arrive: w }; g.push(by[e[2]]); } by[e[2]].idx.push(i); if (w > by[e[2]].arrive) by[e[2]].arrive = w; }
    else g.push({ idx: [i], arrive: w });
  });
  return g;
}
const lineArrive = (R, i) => parcels(R).find(p => p.idx.includes(i)).arrive;
// a line is promised the date the customer chose, never an earlier one (a faster option at the same price may be picked): same as shop_arrivals()
const promised = (R, i, w) => { const L = R.lines && R.lines[i]; return L && !L.late && /^\d{4}-\d\d-\d\d$/.test(L.days || '') && L.days < '2999' && L.days > iso(w) ? new Date(L.days + 'T00:00:00') : w; };
// a line rides along with another line's delivery (no charge of its own although its supplier normally charges)
const bundled = (R, i) => C.served ? !!(C.delivery[R.pick[i][2]] || {}).bundle && R.pick.findIndex(e => e[2] === R.pick[i][2]) !== i && R.pick[i][5] < R.pick[i][1]
  : R.per[i] === 0 && (C.delivery[R.pick[i][2]] || {}).bundle && lineFee(R.pick[i][2], R.pick[i][1]) > 0;
// what the customer pays for one basket line (live site: the server's prices; preview: our maths on cost)
const linePrice = (R, i) => C.served ? (bundled(R, i) ? R.pick[i][5] : R.pick[i][1]) : capSell(R.pick[i], R.pick[i][1] + R.per[i]);
// what one option costs SMR on the product page: item + the delivery it adds to the current basket
function addCost(e, BX) {
  const s = e[2], r = C.delivery[s] || {};
  if (C.served) { const b = !!(r.bundle && BX && (BX.subs[s] || 0) > 0 && e[5] < e[1]); return { c: b ? e[5] : e[1], bundle: b }; }
  if (!r.bundle || !BX) return { c: e[1] + lineFee(s, e[1]), bundle: false };
  const sub = BX.subs[s] || 0;
  const add = groupFee(s, sub + e[1]) - groupFee(s, sub);
  return { c: e[1] + add, bundle: sub > 0 && add < lineFee(s, e[1]) - 1e-9 };
}
/* ---------------- reassurance, countdown, often ordered with ---------------- */
const trust = () => `<ul class="trust"><li>Secure card payment by Stripe, with Apple Pay and Google Pay. We never see your card details</li><li>Nothing is printed until you approve your proof</li><li>Free UK delivery, ${C.vatRegistered ? 'VAT included' : 'no VAT to add'}</li><li>Something wrong when it arrives? Report it with photos from your order page</li></ul>`;
const assure = () => `<p class="assure">Free UK delivery · ${C.vatRegistered ? 'VAT included' : 'No VAT to add'} · No extra costs at checkout</p>`;
// honest countdown to our real order/approval deadline (London time), only in the last 2 hours: "Order within 1h 20m for delivery Thu 3 Dec";
// ticks every 30 s and re-draws the page when it passes (the date then moves on)
function countdown(dl, arr) { const ms = dl - lnow(); if (ms <= 0 || ms > 72e5) return ''; const f = arr ? fmtD(arr) : ''; return `<span class="cd" data-dl="${dl.getTime()}" data-for="${f}">${cdText(ms, f)}</span>`; }
function cdText(ms, f) { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60); return 'Order within ' + (h ? h + 'h ' : '') + (m % 60) + 'm' + (f ? ' for delivery ' + f : ''); }
setInterval(() => { document.querySelectorAll('.cd[data-dl]').forEach(el => { const ms = +el.dataset.dl - lnow(); if (ms <= 0) { el.removeAttribute('data-dl'); routeTo && routeTo(); } else el.textContent = cdText(ms, el.dataset.for); }); }, 30000);
const TEAM_CHECK = 'One of our team checks every file before it goes to print.';   // owner-approved wording (30 Nov)
// a basket line whose date counts from a later approval (artwork after ordering, design service, or a file not approved yet)
const noArt = pid => !!(INDEX && INDEX.products.some(x => x.id === pid && x.noart));   // ready-made (owner 1 Dec: lanyards & ID): no artwork, no proof
const fromApproval = l => l.artMode !== 'none' && (l.artMode === 'later' || l.artMode === 'design' || !l.art || !(l.proof && l.proof.status === 'approved'));
// "Often ordered with": by product id first, then by category
const ALSO = { 'flyers': ['business-cards', 'posters', 'roller-banners'], 'business-cards': ['flyers', 'letterheads', 'compliment-slips'], 'menus': ['table-talkers', 'flyers', 'business-cards'],
  'table-talkers': ['menus', 'posters', 'stickers-labels'], 'roller-banners': ['pvc-banners', 'flyers', 'business-cards'], 'pvc-banners': ['roller-banners', 'flyers', 'posters'],
  'posters': ['flyers', 'roller-banners', 'pvc-banners'], 'folded-leaflets': ['flyers', 'business-cards', 'posters'], 'letterheads': ['compliment-slips', 'business-cards', 'presentation-folders'],
  'compliment-slips': ['letterheads', 'business-cards'], 'presentation-folders': ['letterheads', 'business-cards', 'booklets'], 'booklets': ['flyers', 'presentation-folders', 'posters'],
  'postcards': ['flyers', 'business-cards', 'stickers-labels'], 'greeting-cards': ['postcards', 'stickers-labels'], 'stickers-labels': ['business-cards', 'flyers', 'postcards'], 'ncr-pads': ['letterheads', 'business-cards'] };
const ALSO_CAT = { 'Menus & hospitality': ['menus', 'table-talkers', 'flyers'], 'Packaging': ['stickers-labels', 'business-cards'], 'Event & table': ['roller-banners', 'pvc-banners', 'flyers'],
  'Large format & banners': ['roller-banners', 'flyers', 'business-cards'], 'Signs & boards': ['pvc-banners', 'posters'], 'Cards & invitations': ['postcards', 'stickers-labels'], 'Promotional & clothing': ['flyers', 'business-cards'] };
function alsoList(ids) {
  if (!INDEX) return [];
  const have = new Set([...ids, ...basket.map(l => l.pid)]), out = [];
  for (const id of ids) { const p = INDEX.products.find(x => x.id === id); for (const o of [...(ALSO[id] || []), ...(p ? ALSO_CAT[p.cat] || [] : [])]) if (!have.has(o) && !out.includes(o) && INDEX.products.some(x => x.id === o)) out.push(o); }
  return out.slice(0, 3).map(id => INDEX.products.find(x => x.id === id));
}
function alsoBlock(ids, title) {
  const L = alsoList(ids); if (!L.length) return '';
  return `<section class="also"><h3>${title || 'Often ordered with'}</h3><div class="also-g">${L.map(p => `<a href="#/p/${p.id}"><img ${pimg(p, 160)} alt="" width="64" height="64"><span><b>${esc(p.name)}</b><small>from ${money(sell(p.from))}</small></span></a>`).join('')}</div><p class="hint">Free UK delivery on everything. If it ships with something already in your basket, you’ll see a bundle price.</p></section>`;
}
function basketCtx(skipId) {
  const L = basket.filter(l => l.id !== skipId); if (!L.length) return null;
  const R = route(L); if (!R) return null;
  const subs = {}, names = {};
  R.pick.forEach((e, i) => { subs[e[2]] = (subs[e[2]] || 0) + e[1]; (names[e[2]] = names[e[2]] || []).push(L[i].name.toLowerCase()); });
  return { subs, names };
}
// promo colours (owner 1 Dec): umbrellas, power banks, pens come in the supplier's own colours, which don't change the price, so the
// colour is a choice outside the price key: index.json "colours" {product: {o: model option, sup: supplier option it replaces, label,
// m: {model: [[supplier name, hex, shown name?]]}}}; kept in sel under COL_K (server: SHOP_COL_K in demo-lib/shop.php)
const COL_K = 'Chosen colour';
function colDef(pid, sel) { const c = INDEX && INDEX.colours && INDEX.colours[pid], L = c && sel && c.m[[].concat(c.o).map(o => sel[o]).join('|')]; return L && L.length ? { o: [].concat(c.o)[0], os: [].concat(c.o), sup: c.sup, label: c.label, list: L } : null; }
const colName = c => c[2] || c[0];   // "Biege" shows as "Beige"; the supplier's spelling stays in sel and the supplier spec
// a line's options as the customer reads them: the chosen colour replaces the colour the supplier's price was read in
function selShown(pid, sel) { const d = colDef(pid, sel), o = {}; const c = d && d.list.find(c => c[0] === sel[COL_K]);
  for (const [k, v] of Object.entries(sel || {})) { if (k === COL_K) continue; if (d && k === d.sup) o[d.label] = c ? colName(c) : 'not chosen'; else o[k] = v; } return o; }
// spec line: no blanks, a bare "Standard" only when it's the first (type) option, and no value twice (verification 1 Dec)
function lineSpec(l) { const d = colDef(l.pid, l.sel), seen = new Set(); return Object.entries(selShown(l.pid, l.sel)).filter(([o, v], k) => v !== '—' && !(/^standard$/i.test(v) && k > 0) && !seen.has(v) && seen.add(v)).map(([o, v]) => d && o === d.label ? o + ': ' + v : vlabel(o, v)).join(' · '); }
// owner 30 Nov: customer-facing names for supplier values everywhere (index.json display._all.labels, e.g. "C-fold (roll fold)" reads "Tri-fold")
function vlabel(o, v, dflt) { const L = INDEX && INDEX.display && INDEX.display._all && INDEX.display._all.labels; return (L && L[o] && L[o][v]) || (dflt ? dflt(v) : v); }   // QA 30 Nov: no '—' or repeated 'Standard' in the spec line
/* ---------------- views ---------------- */
const CAT_ORDER = ['Flyers & leaflets', 'Folded leaflets', 'Booklets & brochures', 'Order of service', 'Business cards', 'Stationery', 'Cards & invitations', 'Posters', 'Large format & banners', 'Signs & boards', 'Stickers & labels', 'Menus & hospitality', 'Packaging', 'Event & table', 'Lanyards & ID', 'Promotional & clothing'];
function catList(ix) { const n = {}; ix.shown.forEach(p => [p.cat, ...(p.xcat || [])].forEach(c => n[c] = (n[c] || 0) + 1)); return Object.keys(n).sort((a, b) => (CAT_ORDER.indexOf(a) + 1 || 99) - (CAT_ORDER.indexOf(b) + 1 || 99)).map(c => ({ c, n: n[c] })); }
const catSlug = c => encodeURIComponent(c);
function searchBox(v = '') { return `<form class="psearch" role="search" onsubmit="return false"><label for="psq" class="vh">Search products</label><input id="psq" type="search" placeholder="Search ${INDEX ? INDEX.shown.length : ''} products" value="${esc(v)}" autocomplete="off"></form>`; }
/* ---------- search: names, synonyms and spec tags ---------- */
// phrases people use → the words our products use (applied to the query before matching)
const SYN = [
  [/\b(roll ?ups?|pull ?ups?|pop ?ups? banners?|roller ?banners?|banner stands?)\b/g, 'roller banner'],
  [/\b(visiting|calling|contact) cards?\b/g, 'business card'], [/\bbiz cards?\b/g, 'business card'],
  [/\b(carbonless|ncr|invoice books?|receipt books?|duplicate books?|triplicate books?|order pads?)\b/g, 'ncr pad'],
  [/\b(table covers?|table cloths?)\b/g, 'tablecloth'], [/\bflyers?\b/g, 'flyer leaflet'], [/\bleaflets?\b/g, 'flyer leaflet'],
  [/\b(labels?)\b/g, 'sticker label'], [/\bstickers?\b/g, 'sticker label'], [/\b(brochures?|booklets?|catalogues?|magazines?)\b/g, 'booklet'],
  [/\b(vinyl banners?|outdoor banners?)\b/g, 'pvc banner'], [/\b(pavement signs?|sandwich boards?|a ?frames?|a boards?)\b/g, 'a-board'],
  [/\b(compliments? slips?)\b/g, 'compliment slip'], [/\b(headed paper|letter ?heads?)\b/g, 'letterhead'], [/\b(xmas)\b/g, 'christmas'],
  [/\b(takeaway|take away) menus?\b/g, 'menu'], [/\b(mugs?|cups?) printing\b/g, 'mug'], [/\btote bags?\b/g, 'bag tote'],
  [/\b(gift cards?|gift certificates?)\b/g, 'gift voucher'], [/\b(wedding stationery)\b/g, 'wedding'], [/\b(signage|signs)\b/g, 'sign'],
  [/\bfoamex\b/g, 'foamex foam'], [/\bsoft ?touch\b/g, 'soft touch'], [/\bmatt?e?\b/g, 'matt'], [/\blaminated\b/g, 'lamination'],
  [/\b(round|rounded) corners?\b/g, 'rounded corners'], [/\bspot ?uv\b/g, 'spot uv'], [/\bdouble[- ]sided\b/g, 'double sided'], [/\bsingle[- ]sided\b/g, 'single sided'],
];
const STOP = new Set(['a', 'an', 'the', 'and', 'for', 'of', 'with', 'my', 'me', 'i', 'some', 'printing', 'printed', 'print', 'custom', 'personalised', 'cheap', 'buy', 'x', 'mm', 'in', 'on', 'to']);
const norm = t => t.toLowerCase().replace(/&/g, 'and').replace(/(\d)\s*x\s*(\d)/g, '$1 x $2').replace(/(\d+)\s*gsm/g, '$1gsm').replace(/[^a-z0-9 ]/g, ' ');
const stem = w => w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1') : w;
function qWords(q) { let n = ' ' + norm(q) + ' '; for (const [rx, to] of SYN) n = n.replace(rx, ' ' + to + ' '); n = norm(n); return [...new Set(n.split(/\s+/).filter(w => w && !STOP.has(w)).map(stem))]; }
const hasW = (hay, w) => (' ' + hay + ' ').includes(' ' + w + ' ') || (w.length > 3 && hay.includes(w));
function scoreP(p, q) {
  const words = qWords(q); if (!words.length) return null;
  const name = norm(p.name).split(/\s+/).map(stem).join(' '), cat = norm(p.cat).split(/\s+/).map(stem).join(' '), tags = norm(p.t || '').split(/\s+/).map(stem).join(' ');
  let s = 0, spec = [];
  if (norm(p.name).trim() === norm(q).trim()) s += 1000;
  for (const w of words) {
    if (hasW(name, w)) s += 40;
    else if (hasW(cat, w)) s += 12;
    else if (hasW(tags, w)) { s += 6; spec.push(w); }
    else return null;
  }
  if (words.every(w => hasW(name, w))) s += 200;
  if (name.startsWith(words[0])) s += 30;
  return { s, spec };
}
function search(ix, q) { return ix.shown.map(p => ({ p, r: scoreP(p, q) })).filter(x => x.r).sort((a, b) => b.r.s - a.r.s || a.p.name.localeCompare(b.p.name)); }
function matches(p, q) { return !!scoreP(p, q); }
const resultHref = (p, q, r) => '#/p/' + p.id + (r && r.spec.length ? '?q=' + encodeURIComponent(q) : '');
function wireSearch(ix, onq) { const i = $('#psq'); if (!i) return; i.oninput = () => onq(i.value); }
async function viewHome() {
  const ix = await index();
  const cats = [...new Set(ix.products.map(p => p.cat))];
  app.innerHTML = `
  ${heroHTML()}
  <section class="section center"><h2>Shop by category</h2>${searchBox()}<div id="hsr"></div>
    <div class="cat-tiles">${catList(ix).map(({ c, n }) => { const first = ix.products.find(p => p.cat === c && p.img) || ix.products.find(p => p.cat === c); return `<a class="ctile" href="#/products/${catSlug(c)}"><img ${CAT_IMG[c] ? `src="img/cat-${CAT_IMG[c]}.webp?v=${window.SHOP_BUILD || 1}"` : pimg(first, 240)} alt="" loading="lazy" width="120" height="120"><b>${esc(c)}</b><span>${n} product${n === 1 ? '' : 's'}</span></a>`; }).join('')}</div>
    <p style="margin-top:14px"><a href="#/az">All ${ix.shown.length} products A–Z</a></p></section>
  <section class="section"><h2 class="center">Best sellers</h2><div class="grid">${ix.products.filter(p => p.img).map(p => cardHTML(p, null, true)).join('')}</div></section>
  ${soonHTML(ix.soon || [])}
  ${heldHTML(ix.held || [])}
  <section class="section">${designTile('home').replace('</div></aside>', '<a class="btn" href="#/products">Choose a product to start</a></div></aside>')}</section>`;
  heroStart();
  wireSearch(ix, q => { const L = q.trim().length > 1 ? search(ix, q).slice(0, 12) : []; $('#hsr').innerHTML = q.trim().length > 1 ? (L.length ? `<div class="grid">${L.map(x => cardHTML(x.p, resultHref(x.p, q, x.r))).join('')}</div>` : '<p class="empty-s">No products match that. <a href="#/az">See everything A–Z</a>.</p>') : ''; });
}
/* ---------- home hero: headline over a slideshow of our product photos (owner 30 Nov, from the reference he chose) ----------
   Realistic photos only (homepage category photos + the best -home product photos; no flat renders, nothing on hold).
   First picture loads straight away; each next one is fetched while the current one shows. Pauses when the tab is
   hidden or the hero is off screen; one still picture for people who ask for less motion. */
const HERO_IMG = ['cat-business-cards', 'cat-flyers-leaflets', 'cat-large-format-banners', 'p-paper-cups-home', 'cat-packaging', 'p-fabric-displays-home', 'cat-stickers-labels', 'cat-menus-hospitality', 'p-window-clings-stickers-home', 'cat-booklets-brochures', 'p-printed-bags-home', 'cat-event-table'];
const HERO_MS = 2000;
const heroSrc = k => `img/${k}.webp?v=${window.SHOP_BUILD || 1}`;
function heroHTML() {
  return `<section class="hero hs" aria-labelledby="hs-h">
    <div class="hs-pics" aria-hidden="true">${HERO_IMG.map((k, i) => `<img alt="" width="800" height="800" decoding="async"${i ? ` data-src="${heroSrc(k)}"` : ` src="${heroSrc(k)}" class="on" fetchpriority="high"`}>`).join('')}</div>
    <div class="hs-in">
      <h1 id="hs-h">Print for your business, done properly</h1>
      <p>Pick a product, upload your design and check your proof. Nothing is printed until you approve it, and UK delivery is free.</p>
      <a class="btn" href="#/products">Browse products</a>
    </div>
  </section>`;
}
let HERO = null;
function heroStop() { if (HERO) { clearTimeout(HERO.t); HERO.io && HERO.io.disconnect(); HERO = null; } }
function heroStart() {
  heroStop();
  const sec = app.querySelector('.hs'); if (!sec) return;
  const pics = [...sec.querySelectorAll('.hs-pics img')];
  if (pics.length < 2 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const H = HERO = { i: 0, t: 0, seen: true, io: null };
  const load = im => { if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute('data-src'); } return im.complete && im.naturalWidth ? Promise.resolve() : new Promise(ok => { im.onload = im.onerror = ok; }); };
  const live = () => HERO === H && sec.isConnected;
  const tick = () => {
    if (!live()) { heroStop(); return; }
    if (document.hidden || !H.seen) { H.t = 0; return; }   // paused: started again by visibility / scroll
    const nx = (H.i + 1) % pics.length, im = pics[nx];
    if (!(im.complete && im.naturalWidth) || im.dataset.src) { load(im).then(() => { if (live()) H.t = setTimeout(tick, 200); }); H.t = -1; return; }
    pics[H.i].classList.remove('on'); im.classList.add('on'); H.i = nx;
    load(pics[(nx + 1) % pics.length]);                       // fetch the one after while this one shows
    H.t = setTimeout(tick, HERO_MS);
  };
  const resume = () => { if (live() && !H.t && !document.hidden && H.seen) H.t = setTimeout(tick, HERO_MS); };
  H.vis = resume;
  if ('IntersectionObserver' in window) { H.io = new IntersectionObserver(es => { H.seen = es[es.length - 1].isIntersecting; if (H.seen) resume(); }, { threshold: 0.15 }); H.io.observe(sec); }
  const firstReady = load(pics[0]);
  firstReady.then(() => { if (live()) { load(pics[1]); H.t = setTimeout(tick, HERO_MS); } });
}
document.addEventListener('visibilitychange', () => { if (HERO && !document.hidden && HERO.vis) HERO.vis(); });
addEventListener('hashchange', heroStop);

function cardHTML(p, href, home) {
  return `<a class="card" href="${href || '#/p/' + p.id}"><img ${home && HOME_IMG.has(p.id) ? `src="img/p-${p.id}-home.webp?v=${window.SHOP_BUILD || 1}"` : pimg(p)} alt="" loading="lazy" width="400" height="400"><div class="b"><h3>${esc(p.name)}</h3><div class="from">From <b>${money(sell(p.from))}</b></div></div></a>`;
}
// Owner (30 Nov): products put aside for him to look at again later. Never shown on the live site; preview only.
function heldHTML(list) {
  const OH = Object.entries((INDEX && INDEX.optHold) || {});
  const RN = (INDEX && INDEX.reviewNotes) || [], rn = RN.length ? `<div class="center" style="margin:10px auto 18px;max-width:640px;text-align:left"><b>Specs hidden until checked</b><ul>${RN.map(n => `<li><b>${esc(n.what)}</b>: ${esc(n.why)}</li>`).join('')}</ul></div>` : '';
  if (C.server || (!list.length && !OH.length && !RN.length)) return '';
  const opt = OH.length ? `<div class="center" style="margin:10px auto 18px;max-width:640px;text-align:left"><b>Options on hold</b> (bespoke quotes only, hidden from customers)${INDEX.optHoldWhy ? `<p class="hint" style="margin:4px 0 0">${esc(INDEX.optHoldWhy)}</p>` : ''}<ul>${OH.map(([id, hs]) => hs.map(h => `<li>${esc(id)}: ${esc(h.o)} ${esc(h.v.join(', '))}${h.unless ? ' (except ' + esc(Object.entries(h.unless).map(([o, v]) => o + ' ' + v.join('/')).join('; ')) + ')' : ''}</li>`).join('')).join('')}</ul></div>` : '';
  return `<section class="section soon held"><h2 class="center">Things to review</h2><p class="center lede">Only you can see this (preview). Customers can't see or order these ${list.length} product${list.length === 1 ? '' : 's'} or the options below.</p>${rn}${opt}<div class="grid">${list.map(p => `<a class="card soon-c" href="#/p/${p.id}"><span class="soon-tag">On hold</span><img ${pimg(p)} alt="" loading="lazy" width="400" height="400"><div class="b"><h3>${esc(p.name)}</h3><div class="from">${esc(p.why || 'On hold')}</div></div></a>`).join('')}</div></section>`;
}
function soonHTML(list) {
  if (!list.length) return '';
  return `<section class="section soon"><h2 class="center">Coming soon</h2><p class="center lede">New products we’re adding. Message us if you’d like one before it goes live.</p><div class="grid">${list.map(p => `<a class="card soon-c" href="#/p/${p.id}"><span class="soon-tag">Coming soon</span><img ${pimg(p)} alt="" loading="lazy" width="400" height="400"><div class="b"><h3>${esc(p.name)}</h3><div class="from">Coming soon</div></div></a>`).join('')}</div></section>`;
}
async function viewProducts(cat, q0 = '') {
  const ix = await index(); cat = cat ? decodeURIComponent(cat) : '';
  const list = ix.shown.filter(p => inCat(p, cat)).sort((a, b) => (cat ? (a.cat !== cat) - (b.cat !== cat) : 0) || (a.ord || 99) - (b.ord || 99) || (b.img ? 1 : 0) - (a.img ? 1 : 0) || a.name.localeCompare(b.name));
  const CL = catList(ix);
  // listings with a group (Flyers by size, Half fold leaflets…) show under headings, in the order they're listed
  const gl = cat && list.some(p => p.grp), gcat = g => ix.shown.find(p => p.grp === g).cat;
  const listHTML = () => !gl ? list.map(p => lcard(p)).join('') : (cat === 'Folded leaflets' ? foldRow('Shop by fold') : '') + [...new Set(ix.shown.filter(p => p.grp && inCat(p, cat)).map(p => p.grp))].sort((a, b) => (gcat(a) !== cat) - (gcat(b) !== cat)).map(g => {
    const I = ix.shown.filter(p => p.grp === g && inCat(p, cat)), oc = gcat(g) !== cat ? gcat(g) : '';
    return `<h2 class="pgrp">${esc(g)}${oc ? ` <a href="#/products/${catSlug(oc)}">See every fold</a>` : ''}</h2>` + I.map(p => lcard(p)).join('') + (g === 'Flyers by size' && cat === 'Flyers & leaflets' ? foldRow('Need more room? Shop by fold') : ''); }).join('')
    + (list.some(p => !p.grp) ? `<h2 class="pgrp">More ${esc(cat.toLowerCase())}</h2>` + list.filter(p => !p.grp).map(p => cardHTML(p)).join('') : '');
  app.innerHTML = `<div class="center"><h1>${esc(cat || 'All products')}</h1>${searchBox(q0).replace('class="psearch"', 'class="psearch big"')}</div>
  <div class="plwrap"><nav class="cat-row" aria-label="Categories"><a href="#/products" class="${cat ? '' : 'on'}">All <small>${ix.shown.length}</small></a>${CL.map(({ c, n }) => `<a href="#/products/${catSlug(c)}" class="${c === cat ? 'on' : ''}">${esc(c)} <small>${n}</small></a>`).join('')}<a href="#/az">A–Z</a></nav>
  <div class="plmain"><div class="grid" id="plist">${listHTML()}</div><div id="paperc"></div>
  ${soonHTML((ix.soon || []).filter(p => !cat || p.cat === cat))}</div></div>
  <section class="section">${designTile('home').replace('</div></aside>', '<p class="dt-s" style="margin-top:8px">Pick a product above, then choose “Design it for me”.</p></div></aside>')}</section>`;
  const show = q => { const L = q.trim() ? search(ix, q).filter(x => inCat(x.p, cat)).map(x => cardHTML(x.p, resultHref(x.p, q, x.r))) : [listHTML()]; $('#plist').innerHTML = L.length ? L.join('') : '<p class="empty-s">No products match that. Try a shorter word, or <a href="#/az">see everything A–Z</a>.</p>'; };
  wireSearch(ix, show); if (q0) show(q0);
  paperTable(cat);
}
function viewAZ() {
  const ix = INDEX, by = {};
  ix.shown.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(p => { const L = /[a-z]/i.test(p.name[0]) ? p.name[0].toUpperCase() : '0–9'; (by[L] = by[L] || []).push(p); });
  app.innerHTML = `<div class="center"><h1>All products A–Z</h1><p class="lede">${ix.shown.length} products in ${catList(ix).length} categories.</p>${searchBox()}</div>
  <nav class="az-jump" aria-label="Jump to letter">${Object.keys(by).map(l => `<a href="#az-${esc(l)}" onclick="document.getElementById('az-${esc(l)}').scrollIntoView();return false">${esc(l)}</a>`).join('')}</nav>
  <div class="az" id="azl">${Object.entries(by).map(([l, ps]) => `<section id="az-${esc(l)}"><h2>${esc(l)}</h2><ul>${ps.map(p => `<li data-n="${esc(norm(p.name + ' ' + p.cat))}"><a href="#/p/${p.id}">${esc(p.name)}</a> <small>${esc(p.cat)} · from ${money(sell(p.from))}</small></li>`).join('')}</ul></section>`).join('')}</div>`;
  wireSearch(ix, q => { app.querySelectorAll('#azl li').forEach(li => li.hidden = q.trim() && !matches({ name: li.textContent, cat: '', blurb: '' }, q)); app.querySelectorAll('#azl section').forEach(se => se.hidden = !se.querySelector('li:not([hidden])')); });
}
/* ---------- plain-English notes for choices (owner 30 Nov: tiles, category pages, paper table) ---------- */
const psplitG = v => { v = String(v); let m = v.match(/^(\d+(?:\.\d+)?)\s?(gsm|mic)\b\s*(.*)$/i); if (!m) { const e = v.match(/^(.*?)\s*(\d+(?:\.\d+)?)\s?(gsm|mic)$/i); if (e) m = [v, e[2], e[3], e[1]]; } return m ? { w: m[1] + m[2].toLowerCase(), n: +m[1], t: (m[3] || '').replace(/^\((.*)\)$/, '$1').replace(/\s+(cover|paper)$/i, '').trim() || 'Standard' } : { w: 'Other', n: 1e9, t: v }; };
function wNote(w) { const m = String(w).match(/^(\d+(?:\.\d+)?)(gsm|mic)/i); if (!m) return ''; const n = +m[1]; if (/mic/i.test(m[2])) return 'Measured by thickness, not weight';
  return n <= 90 ? 'Thin, like everyday printer paper' : n <= 100 ? 'Light, a touch thicker than printer paper' : n <= 120 ? 'Light paper, a step up from printer paper' : n <= 130 ? 'Standard leaflet feel' : n <= 150 ? 'A touch thicker than standard' : n <= 170 ? 'Thicker, feels more substantial' : n <= 200 ? 'Heavy paper, close to card' : n <= 250 ? 'Light card' : n <= 300 ? 'Card, like a thin postcard' : n <= 350 ? 'Thick card, postcard feel' : n <= 400 ? 'Very thick card, classic business card feel' : 'Extra-thick card'; }
function tNote(t) { t = String(t); return /spot uv/i.test(t) ? 'Matt film with shiny spot UV' : /matt laminated/i.test(t) ? 'Comes with a matt film on' : /silk/i.test(t) ? 'Smooth, low shine. Good for photos and text' : /gloss/i.test(t) ? 'Shiny, makes colours bright' : /kraft/i.test(t) ? 'Brown, natural-looking card' : /recycled/i.test(t) ? 'Made from recycled paper' : /textured/i.test(t) ? 'Card with a textured surface' : /uncoated/i.test(t) ? 'Natural matt paper, easy to write on' : /^standard$/i.test(t) ? 'Our usual paper for this product' : ''; }   // untyped stock: we can't confirm it's uncoated
const OPT_NOTE = { 'Double sided': 'Printed on the front and back', 'Single sided': 'Printed on the front only', 'No lamination': 'No film, just the paper', 'Matt lamination': 'Thin matt film: tougher, no shine', 'Gloss lamination': 'Thin shiny film: tougher, colours pop', 'Soft touch lamination': 'Velvety matt film with a soft feel', 'Square corners': 'Standard straight corners', 'Rounded corners': 'Corners cut round' };
const FLYER_USE = { A3: 'Big flyers and small posters', A4: 'Menus, price lists and info sheets', A5: 'Offers, price lists and takeaway menus', A6: 'Handouts, vouchers and invitations', A7: 'Pocket-sized handouts and vouchers', DL: 'Fits a standard DL envelope', 'A4 Slim': 'Tall and narrow, for menus and rate cards', 'A5 Slim': 'Narrow handouts that are easy to hold', 'Square 74mm': 'Small square cards that stand out', 'Square 148mm': 'Square flyers that stand out', 'Square 210mm': 'Large square flyers' };
const FOLDS = { 'Half fold': ['Half fold', 'Folded once down the middle, 4 sides', 'M11 6 L30 20 L11 34'], 'C-fold (roll fold)': ['Tri-fold', 'Two folds, the end tucked inside, 6 sides', 'M33 32 H7 V8 H33 V21 H15'], 'Z-fold': ['Z-fold', 'Two folds in a zig-zag, 6 sides', 'M7 9 H33 V20 H7 V31 H33'], 'Concertina': ['Concertina', 'Folds back and forth like an accordion', 'M5 30 L11 10 L17 30 L23 10 L29 30 L35 10'], 'Cross fold': ['Cross fold', 'Folded in half, then in half again the other way', 'M6 8 H34 V32 H6 Z', 'M20 8 V32 M6 20 H34'], 'Gate fold': ['Gate fold', 'Two side panels fold in to meet in the middle', 'M17 9 L7 17 V32 H33 V17 L23 9'], '8pp A6 (Map Fold)': ['Map fold', '8 panels that fold down to A6', 'M5 9 H35 V31 H5 Z', 'M12.5 9 V31 M20 9 V31 M27.5 9 V31 M5 20 H35'], '8pp A6 Strip (Double Parallel Fold)': ['Double parallel fold', 'Folded in half, then in half again the same way, 8 panels', 'M33 32 H7 V8 H33 V26 H13 V14 H27'] };
const foldIcon = f => { const F = FOLDS[f]; return F ? `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="${F[2]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${F[3] ? `<path d="${F[3]}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/>` : ''}</svg>` : ''; };
function mmTxt(v) { v = String(v || ''); const m = v.match(/(\d+)\s*x\s*(\d+)\s*mm/i); let d = m ? [+m[1], +m[2]] : null; if (!d) { const s = v.match(/^Square (\d+)mm$/i); if (s) d = [+s[1], +s[1]]; } if (!d) d = ISO[v.replace(/\s*\(.*\)$/, '')]; return d ? d[0] + ' × ' + d[1] + ' mm' : ''; }
// category pages: size listings show their size in mm and a one-line use (owner 30 Nov)
function lcard(p) {
  if (!p.base) return cardHTML(p);
  const fx = p.fix || {}, sz = (fx.Size || fx['Flat size'] || [])[0], fold = (fx.Fold || [])[0];
  const mm = p.mm ? p.mm[0] + ' × ' + p.mm[1] + ' mm' : mmTxt(sz), use = fold ? (FOLDS[fold] || [])[1] : p.base === 'flyers' ? FLYER_USE[sz] : '';
  const sub = (mm ? `<span class="mm">${p.base === 'folded-leaflets' ? 'Flat size ' : ''}${esc(mm)}</span>` : '') + (use ? `<span class="use">${esc(use)}</span>` : '');
  return cardHTML(p).replace('<div class="from">', sub + '<div class="from">');
}
function foldRow(h) {
  const by = {}; INDEX.shown.filter(x => x.base === 'folded-leaflets' && x.fix && x.fix.Fold).forEach(x => { const f = x.fix.Fold[0]; (by[f] = by[f] || []).push(x); });
  const order = Object.keys(FOLDS).filter(f => by[f]); if (!order.length) return '';
  return `<h2 class="pgrp">${esc(h)}</h2><div class="folds">${order.map(f => { const xs = by[f], to = xs.find(x => (x.fix['Flat size'] || [])[0] === 'A4') || xs[0];
    return `<a class="fold" href="#/p/${to.id}">${foldIcon(f)}<span><b>${esc(FOLDS[f][0])}</b><small>${esc(FOLDS[f][1])}</small><em>From <b>${money(sell(Math.min(...xs.map(x => x.from))))}</b></em></span></a>`; }).join('')}</div>`;
}
// a simple paper comparison under flyers, folded leaflets and business cards (only papers we actually sell)
const PAPER_FOR = { 'Flyers & leaflets': 'flyers', 'Folded leaflets': 'folded-leaflets', 'Business cards': 'business-cards' };
async function paperTable(cat) {
  const pid = PAPER_FOR[cat]; if (!pid) return;
  let p; try { p = await product(pid); } catch (e) { return; }
  const el = $('#paperc'), pi = p.opts.indexOf('Paper'); if (!el || pi < 0) return;
  const H = (INDEX.optHold || {})[pid] || [], oi = o => p.opts.indexOf(o);
  const ks = (p.keys || Object.keys(p.prices || {})).map(k => k.split('|')).filter(k => !H.some(h => h.v.includes(k[oi(h.o)]) && !Object.entries(h.unless || {}).some(([o, vs]) => vs.includes(k[oi(o)]))));
  const DX = (INDEX.display || {})[pid] || {}, DXV = new Set([...((DX.hideVals || {}).Paper || []), ...(DX.finish || []).filter(f => f.o === 'Paper').flatMap(f => f.v)]);   // finish-only stocks aren't plain papers (owner 30 Nov)
  const papers = [...new Set(ks.map(k => k[pi]))].filter(v => !DXV.has(v)).map(v => psplitG(v)), ws = {}, types = new Set();
  papers.forEach(x => { if (x.w === 'Other') return; (ws[x.w] = ws[x.w] || { n: x.n, t: new Set() }).t.add(x.t); types.add(x.t); });
  const other = papers.filter(x => x.w === 'Other').map(x => x.t), tn = t => t === 'Standard' ? 'Standard' : t.replace(/ paper \(white\)$/i, '');
  if (Object.keys(ws).length < 2) return;
  el.innerHTML = `<section class="section papers"><h2>Which paper?</h2><p class="lede">gsm is the paper’s weight: the higher the number, the thicker it feels.</p>
    <div class="ptw"><table class="ptab"><thead><tr><th>Weight</th><th>What it feels like</th><th>Finishes</th></tr></thead><tbody>${Object.entries(ws).sort((a, b) => a[1].n - b[1].n).map(([w, x]) => `<tr><th>${esc(w)}</th><td>${esc(wNote(w))}</td><td>${esc([...new Set([...x.t].map(tn))].sort().join(', '))}</td></tr>`).join('')}</tbody></table></div>
    <ul class="fins">${[...new Map([...types].filter(t => tNote(t)).map(t => [tn(t), tNote(t)]))].sort().map(([t, n]) => `<li><b>${esc(t)}</b> ${esc(n)}</li>`).join('')}</ul>
    <p class="hint">${other.length ? 'Also: ' + esc(other.join(', ')) + '. ' : ''}Not every paper comes in every size. Each product page shows what’s available.</p></section>`;
}
/* ---------- product page ---------- */
async function viewProduct(id, q = '') {
  { const ix = await index(); const sp = (ix.soon || []).find(x => x.id === id) || (C.server ? null : (ix.held || []).find(x => x.id === id));
    if (sp) { app.innerHTML = `<div class="crumb"><a href="#/products">Products</a> › ${esc(sp.name)}</div><div class="center soon-page"><img ${pimg(sp)} alt="" width="320" height="320"><h1>${esc(sp.name)}</h1><p class="lede">Coming soon. We’re getting this one ready and it isn’t available to order yet.</p><a class="btn" href="#/products">See our other products</a></div>`; return; } }
  // a size listing opens its base product with the size fixed; the hub itself opens the listing that fits (A5, or what was searched)
  const LST = lstOf(id), HUB = (INDEX.products.find(x => x.id === (LST ? LST.base : id)) || {}).hub;
  if (!LST && HUB && famOf(id).length) { const F = famOf(id), s = q && search({ shown: F }, q)[0]; const to = s ? s.p : F.find(x => x.id === HUB.def) || F[0]; location.replace('#/p/' + to.id + (q ? '?q=' + encodeURIComponent(q) : '')); return; }
  if (LST) id = LST.base;
  let p; try { p = await product(id); } catch (e) { loadFail(INDEX && INDEX.products.some(x => x.id === id)); return; }
  await Promise.all([loadTpl(), loadDesc()]);
  const allKeys = (p.keys || Object.keys(p.prices)).map(k => k.split('|'));
  const FOS = LST ? Object.keys(LST.fix) : [], NAME = LST ? LST.name : p.name, BLURB = LST ? LST.blurb : p.blurb;
  const CAT = (LST || INDEX.products.find(x => x.id === p.id) || p).cat;   // QA 30 Nov: the shop index decides the category (crumb)
  // owner's on-hold options (bespoke quotes only): never offered online
  const HOLD = (INDEX.optHold || {})[id] || [], isHeld = k => HOLD.some(h => h.v.includes(k[p.opts.indexOf(h.o)]) && !Object.entries(h.unless || {}).some(([o, vs]) => vs.includes(k[p.opts.indexOf(o)])));
  const DSP = (INDEX.display || {})[id] || {}, DHV = DSP.hideVals || {};   // owner 30 Nov: how supplier options are laid out (labels, finishes, hidden values)
  const keys = allKeys.filter(k => FOS.every(o => LST.fix[o].includes(k[p.opts.indexOf(o)])) && !isHeld(k) && !Object.entries(DHV).some(([o, vs]) => vs.includes(k[p.opts.indexOf(o)])));
  const DK = LST ? LST.id : id, LEDE = (DESC && DESC[DK] && DESC[DK].line) || BLURB;   // owner 30 Nov: every product has its own one-line description
  const st = { sel: {}, qty: null, days: null, art: ART[id] ? ART[id].art : null, files: ART[id] ? ART[id].files : null, proof: ART[id] && ART[id].art && ART[id].art.logo ? LOGO_PROOF() : null, artMode: noArt(id) ? 'none' : 'upload', scene: 0, brief: {} };
  st.title = NAME;   // the listing's own name ("A5 Flyers") on the proof, not the base product's
  if (PENDING_DESIGN === id) { st.artMode = 'design'; PENDING_DESIGN = null; }
  // default selection
  const pref = PREFER_BY[id] || [];
  // recommended = the house favourites, then the mainstream spec (offered in the most quantities, plain finish)
  const breadth = k => { const t = p.prices && p.prices[k.join('|')]; return t ? Math.min(Object.keys(t).length, 15) * 0.4 : 0; };
  const plain = k => k.reduce((a, v) => a + (/^(no (lamination|foil|spot uv|white ink|metallic ink)|square corners|—|standard)$/i.test(v) ? 0.3 : 0), 0);
  const score = k => k.reduce((a, v) => a + (pref.includes(v) ? 3 : 0) + (PREFER.includes(v) ? 1 : 0), 0) + breadth(k) + plain(k);
  // a search like "A5 flyers 350gsm" opens with those options picked
  const qw = q ? qWords(q) : [];
  const vhit = v => qw.reduce((a, w) => a + (hasW(norm(v).split(/\s+/).map(stem).join(' '), w) ? (/\d/.test(w) ? 3 : 2) : 0), 0);
  const qscore = k => qw.length ? k.reduce((a, v) => a + vhit(v), 0) * 100 : 0;
  const def = keys.slice().sort((a, b) => (qscore(b) + score(b)) - (qscore(a) + score(a)))[0];
  const recK = keys.slice().sort((a, b) => score(b) - score(a))[0]; const REC = {}; p.opts.forEach((o, i) => REC[o] = recK[i]);
  p.opts.forEach((o, i) => st.sel[o] = def[i]);
  const valid = (sel) => keys.some(k => p.opts.every((o, i) => k[i] === sel[o]));
  // Owner (30 Nov): nothing counts as chosen until the customer picks it. The page opens on a starting spec so it can
  // show a price, but greying only reacts to options the customer has picked (st.picked); untouched options just follow.
  st.picked = new Set(qw.length ? p.opts.filter((o, i) => vhit(def[i]) > 0) : []);
  const oi = o => p.opts.indexOf(o);
  const keepsPicked = (k, o) => [...st.picked].every(po => po === o || k[oi(po)] === st.sel[po]);
  // cheapest cost of a spec at the current quantity (Infinity when its prices aren't loaded yet)
  const costOf = k => { const t = p.prices && p.prices[k.join('|')]; if (!t) return Infinity; const q = t[st.qty] ? st.qty : Object.keys(t).map(Number).sort((a, b) => a - b)[0]; return Math.min(...(t[q] || []).map(e => e[1] / (t[st.qty] ? 1 : q)), Infinity); };
  // how many options nobody picked would go from "none" to a paid extra (QA 30 Nov: never add one that isn't needed)
  const NOX = v => /^(no\b|none$|not needed$|not required$|standard$|square corners$|—$)/i.test(String(v));
  const addsExtra = (k, t, o) => p.opts.reduce((s, oo, i) => s + (oo !== o && !st.picked.has(oo) && NOX(t[oo]) && !NOX(k[i]) ? 1 : 0), 0);
  const best = (o, v) => {   // closest valid combination with this choice: keep picked options first, then the rest
    const t = { ...st.sel, [o]: v }, i0 = oi(o);
    return keys.filter(k => k[i0] === v).sort((a, b) => {
      const sc = k => p.opts.reduce((s, oo, i) => s + (k[i] === t[oo] ? (st.picked.has(oo) || oo === o ? 100 : .5) : 0), 0) + score(k) * .05 + plain(k) * 2 - addsExtra(k, t, o) * 2;   // untouched options fall back to the plain, usual choice
      return (sc(b) - sc(a)) || (costOf(a) - costOf(b)); })[0];   // QA 30 Nov: a tie goes to the cheaper spec, never a paid extra nobody picked
  };
  // came here by switching size on another listing: keep the customer's other choices where this size has them
  if (CARRY && CARRY.pid === id) { const s0 = { ...st.sel }; st.sel = { ...CARRY.sel }; const m = best(CARRY.o, CARRY.sel[CARRY.o]); if (m) { p.opts.forEach((o, i) => st.sel[o] = m[i]); st.picked = new Set([...CARRY.picked, CARRY.o]); st.qty = CARRY.qty; st.qChosen = !!CARRY.qChosen; if (CARRY.reproof && st.files) setTimeout(reproof); } else st.sel = s0; }
  // QA 30 Nov: "Change" in the basket reopens the line's own options, and saving replaces that line
  let ED = (CARRY && CARRY.pid === id && CARRY.edit) || (EDIT && EDIT.pid === id ? EDIT : null); EDIT = null;
  if (ED && !(CARRY && CARRY.edit) && valid(ED.sel)) { st.sel = { ...ED.sel }; st.picked = new Set(p.opts); st.qty = ED.qty; st.days = ED.days; st.qChosen = st.dChosen = true; }
  if (ED && !basket.some(l => l.id === ED.lid)) ED = null;
  CARRY = null;
  // the change the customer's OWN earlier picks would need for this choice (null when it fits what they've picked)
  function fixFor(o, v) {
    const i0 = oi(o); if (keys.some(k => k[i0] === v && keepsPicked(k, o))) return null;
    const m = best(o, v); if (!m) return null;
    const r = {}; p.opts.forEach((oo, i) => r[oo] = m[i]); return r;
  }
  function choose(o, v) {
    // a finish switched off: the paper goes back to what it was before the finish (never swapped for another paid extra)
    for (const f of FIN) if (f.by.includes(o) && NOX(v) && f.v.includes(st.sel[f.o]) && f.by.every(b => b === o || NOX(st.sel[b]))) {
      ['', '#w', '#t'].forEach(x => st.picked.delete(f.o + x)); const pv = (st.preFin || {})[f.o]; if (pv) { st.sel[f.o] = pv; st.picked.add(f.o); } }
    const m = best(o, v), was = { ...st.sel };
    st.sel[o] = v; if (m) p.opts.forEach((oo, i) => st.sel[oo] = m[i]);
    // QA 30 Nov: tell the customer when their pick needed another option changed (e.g. foil needs lamination)
    const chg = p.opts.filter(oo => oo !== o && was[oo] !== st.sel[oo] && !HIDE.test(oo) && !(DET[oi(oo)] >= 0));
    st.changed = chg.length ? `${dshow(o, v)} comes with ${chg.map(oo => label(oo).toLowerCase() + ': ' + dshow(oo, st.sel[oo])).join(', ')}, so we’ve changed ${chg.length > 1 ? 'those' : 'that'} for you.` : '';
    if (FIN.some(f => chg.includes(f.o) && f.v.includes(st.sel[f.o]))) st.changed = '';
    for (const f of FIN) if (f.v.includes(st.sel[f.o]) && !f.v.includes(was[f.o])) (st.preFin = st.preFin || {})[f.o] = was[f.o];   // the finish note below says what it's printed on
    st.picked.add(o); if (st.rec) st.rec.edited = true;
    st.qty = null;
    if (st.files) reproof(); else render();
  }
  async function reproof() {
    if (isLogo(p.id)) { render(); return; }
    const had = st.proof && st.proof.status === 'approved';
    const A = await makeProof(st.files, p.id, st.sel, st.title || p.name);
    if (A) { st.art = A; st.proof = null; ART[p.id] = { art: A, files: st.files }; Proof.spell(A.job, { product: p.name, size: st.sel.Size || st.sel['Flat size'] || '' }, () => { A.job._rerender && A.job._rerender(); if (st.art === A) render(); }); if (had) toast('You changed the options, so we’ve checked your artwork again. Please approve the new proof.'); }
    render();
  }
  const key = () => p.opts.map(o => st.sel[o]).join('|');
  function table() { const t = p.prices[key()] || {}; ladder(t, ownerFor([p.id, DK], st.sel)); return t; }
  const BX = basketCtx();
  const eff = e => addCost(e, BX);
  // cheapest option (item + delivery) that arrives by d; a tie goes to the lower customer price, then the later deadline (same order as the server)
  function cell(t, q, d) { let b = null; for (const e of t[q] || []) { const w = when(e); if (w.key > d) continue; if (!b) { b = e; continue; }
    const x = eff(e).c, y = eff(b).c; if (Math.abs(x - y) > 1e-9) { if (x < y) b = e; continue; }
    const pe = capSell(e, x), pb = capSell(b, y); if (pe < pb || (pe === pb && w.deadline > when(b).deadline)) b = e; } return b; }
  // never a Recommended tag on a colour choice (owner 30 Nov): colour options get rec = null
  const recT = () => '';   // owner 30 Nov: no "Recommended" tags in option lists; the Recommended specification button replaces them
  // ---- option dropdowns: matching choices first, the rest in their own group that says what they change ----
  const PH = v => /^(standard|—|none|no|not required|no thank you|no foil|no holes?|no envelopes|not available.*)$/i.test(String(v).trim());
  const PRIMARY = /^(size|flat size|paper|material|card stock|paper type|cover|inner paper|cover stock|printed sides|sides printed|finish|lamination|coating|coating \(laminated\)|fold|pages|printed pages|type|shape|style|kit options|capacity|fabric|print sides|parts|sets per pad|binding type|sticker type|sticker material|thickness)$/i;
  const HIDE = /^(should we resize your artwork|send five additional file copies.*)$/i;
  const NICE = { 'Additional Finishing Options (Lamination': 'Extra lamination', 'Foiling or Spot UV': 'Foil or spot UV', 'Spot UV and Foiling': 'Foil or spot UV', 'Specification': 'Extras', 'Paper Weight': 'Heavier card', 'Total Pages (includes front and back cov': 'Total pages (including covers)', 'Hole For RIbbon': 'Ribbon hole', 'Number of parallel Perforations': 'Perforations', 'Would You Like To Add holes': 'Holes', 'Euro': 'Euro hang slot', 'My custom shape fits into': 'Custom shape size', 'Coating (Laminated)': 'Lamination', 'Sides Printed': 'Printed sides', 'Card Stock': 'Card', 'Options': 'Style', 'Background Colour': 'Fabric colour' };
  const label = o => (DSP.optLabels || {})[o] || NICE[o] || o;
  const shown = v => v === '—' ? 'Not needed' : /^standard$/i.test(v) ? 'None' : v;
  const dshow = (o, v) => ((DSP.labels || {})[o] || {})[v] || vlabel(o, v, x => /^standard$/i.test(x) && PRIMARY.test(o) ? 'Standard' : shown(x));   // a main choice (size, paper, printed sides…) reads "Standard", never "None"
  // a finish (foil, spot UV…) that the supplier only prints on one stock: the finish is the customer's choice, the stock follows it
  const FIN = DSP.finish || [], finOn = f => f.by.some(o => st.sel[o] != null && !NOX(st.sel[o])), finStock = (o, v) => FIN.find(f => f.o === o && f.v.includes(v)), isFin = o => FIN.some(f => f.by.includes(o));
  const finNote = () => FIN.filter(f => f.v.includes(st.sel[f.o])).map(f => `<p class="note info finnote">${esc(f.note)}</p>`).join('');
  const fits = (o, v) => !fixFor(o, v);
  const changedBy = (o, v) => { const f = fixFor(o, v); return f ? p.opts.filter(oo => oo !== o && st.picked.has(oo) && f[oo] !== st.sel[oo]) : []; };
  // an add-on that only means something once another add-on is switched on (e.g. foil colour needs foiling)
  function dependent(o, vals) {
    const fv = vals.filter(v => fits(o, v)); if (!fv.every(PH)) return false;
    const others = vals.filter(v => !fits(o, v) && !PH(v)); if (!others.length) return true;
    return others.every(v => changedBy(o, v).some(oo => PH(st.sel[oo]) && !PRIMARY.test(oo)));
  }
  // what has to change for value v of option o, as a short note, e.g. "needs Paper type: Kraft"
  function needs(o, v) { const f = fixFor(o, v); if (!f) return ''; return p.opts.filter(oo => oo !== o && st.picked.has(oo) && f[oo] !== st.sel[oo] && !HIDE.test(oo)).map(oo => NOX(f[oo]) ? 'no ' + label(oo).toLowerCase() : `${label(oo).toLowerCase()} ${dshow(oo, f[oo])}`).join(', '); }
  function groupsHTML(o, vals, rec, disp = v => dshow(o, v)) {
    const ok = vals.filter(v => fits(o, v) || isFin(o)), other = vals.filter(v => !ok.includes(v));
    const opt = v => `<option value="${esc(v)}"${st.sel[o] === v ? ' selected' : ''}>${esc(disp(v))}${vals.length > 1 ? recT(v, rec) : ''}</option>`;
    const off = v => `<option value="${esc(v)}" disabled>${esc(disp(v))} – needs ${esc(needs(o, v))}</option>`;
    return ok.map(opt).join('') + (other.length ? `<optgroup label="Not available with your current choices">${other.map(off).join('')}</optgroup>` : '');
  }
  // an option whose value always follows from an earlier one (e.g. "Options" repeating "Type") isn't a real choice
  const DET = p.opts.map((o, i) => { for (let j = 0; j < i; j++) { const m = {}; let ok = true; for (const k of keys) { if (m[k[j]] === undefined) m[k[j]] = k[i]; else if (m[k[j]] !== k[i]) { ok = false; break; } } if (ok && new Set(keys.map(k => k[j])).size > 1) return j; } return -1; });
  function infoLine() {
    const CD = colDef(p.id, st.sel);   // the colour the price was read in isn't shown: the customer picks theirs below
    const L = p.opts.map((o, i) => DET[i] >= 0 && !(CD && o === CD.sup) && !HIDE.test(o) && !PH(st.sel[o]) && new Set(keys.map(k => k[i])).size > 1 ? `${label(o)}: ${dshow(o, st.sel[o])}` : '').filter(Boolean);
    return L.length ? `<p class="optinfo">${esc(L.join(' · '))}</p>` : '';
  }
  // size / fold switch on a listing: every value in the family (only values some listing sells); one from another listing opens that listing
  const famTo = (o, v) => famOf(id).filter(L => L.fix[o] && L.fix[o].includes(v)).map(L => ({ L, s: (Object.keys(L.fix).join() === FOS.join() ? 10 : 0) + FOS.filter(oo => oo !== o && L.fix[oo] && L.fix[oo].includes(st.sel[oo])).length * 5 })).sort((a, b) => b.s - a.s).map(x => x.L)[0];
  function famHTML(o, i) {
    const cur = st.sel[o], twin = v => String(v).replace(/\s*\(.*\)$/, '').toLowerCase(), vals = [...new Set(famOf(id).filter(L => L.fix[o]).flatMap(L => L.fix[o]))].filter(v => allKeys.some(k => k[i] === v))
      .filter((v, j, a) => v === cur || !a.some((w, jj) => w !== v && twin(w) === twin(v) && (w === cur || jj < j)));   // QA 30 Nov: no doubles
    const same = v => LST.fix[o].includes(v) || FOS.every(oo => oo === o || ((famTo(o, v) || {}).fix || {})[oo] && famTo(o, v).fix[oo].includes(st.sel[oo]));
    const opt = v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(dshow(o, v))}</option>`, oth = vals.filter(v => !same(v));
    const more = FOS[0] === o ? (HUB.more || []).filter(m => INDEX.products.some(x => x.id === m.id)).map(m => `<option value="#${esc(m.id)}">${esc(m.label)} →</option>`).join('') : '';
    const others = FOS.filter(oo => oo !== o).map(oo => label(oo).toLowerCase()).join(' and ');
    return `<div class="opt"><label class="ol" for="o-${i}">${esc(label(o))}</label><div class="selw"><select id="o-${i}" class="osel fam" data-f="${esc(o)}">${vals.filter(same).map(opt).join('')}${oth.length ? `<optgroup label="Also available (changes the ${esc(others)})">${oth.map(opt).join('')}</optgroup>` : ''}${more ? `<optgroup label="Other kinds">${more}</optgroup>` : ''}</select></div></div>`;
  }
  function optHTML(o, i) {
    if (FOS.includes(o)) return famHTML(o, i);
    const vals = p.values[i].filter(v => keys.some(k => k[i] === v) && (!finStock(o, v) || finOn(finStock(o, v))));
    if (HIDE.test(o) || vals.length <= 1 || DET[i] >= 0 || (DSP.hide || []).includes(o)) return '';
    // rows that can only be "None" for the rest of the spec (e.g. Perforations on an 85 x 55 mm card) aren't shown
    if ((DSP.hideNone || []).includes(o) && PH(st.sel[o]) && !keys.some(k => !PH(k[i]) && p.opts.every((oo, j) => j === i || k[j] === st.sel[oo] || PH(st.sel[oo])))) return '';
    if (/^(paper|material|card stock|paper type|cover|inner paper|cover stock|inner paper stock|cover paper)$/i.test(o)) { const h = paperHTML(o, i, vals); if (h !== null) return h; }
    return `<div class="opt"><label class="ol" for="o-${i}">${esc(label(o))}</label><div class="selw"><select id="o-${i}" class="osel" data-o="${esc(o)}">${groupsHTML(o, vals, /colou?r/i.test(o) && !/number of|spot/i.test(o) ? null : REC[o])}</select></div></div>`;
  }
  // "300gsm Silk", "300gsm Kraft" … become two choices: weight (thickness) and type
  const PSPLIT = v => { v = String(v); let m = v.match(/^(\d+(?:\.\d+)?)\s?(gsm|mic)\b\s*(.*)$/i); if (!m) { const e = v.match(/^(.*?)\s*(\d+(?:\.\d+)?)\s?(gsm|mic)$/i); if (e) m = [v, e[2], e[3], e[1]]; } return m ? { w: m[1] + m[2].toLowerCase(), n: +m[1], t: (m[3] || '').replace(/^\((.*)\)$/, '$1').replace(/\s+(cover|paper)$/i, '').trim() || 'Standard' } : { w: 'Other', n: 1e9, t: v }; };
  function paperHTML(o, i, vals) {
    const P = vals.map(v => { const x = { v, ...PSPLIT(v) }, f = finStock(o, v); if (f && f.type) x.t = f.type; return x; });
    if (P.filter(x => x.w !== 'Other').length < 2) return null;
    const cur = PSPLIT(st.sel[o]), rec = PSPLIT(REC[o]);
    const base = /cover/i.test(o) ? 'Cover' : /inner/i.test(o) ? 'Inside pages' : /card/i.test(o) ? 'Card' : 'Paper';
    const okP = x => fits(o, x.v);
    const ws = [...new Map(P.map(x => [x.w, x.n])).entries()].sort((a, b) => a[1] - b[1]).map(x => x[0]);
    const ts = [...new Set(P.map(x => x.t))].sort((a, b) => a === 'Standard' ? -1 : b === 'Standard' ? 1 : a.localeCompare(b));
    // weight list: weights that come in the chosen type (and fit the other choices) first
    const exact = x => keys.some(k => k[i] === x.v && p.opts.every((oo, j) => j === i || k[j] === st.sel[oo]));   // QA 30 Nov: no other option has to change
    const pickW = w => P.find(x => x.w === w && x.t === cur.t && okP(x)) || P.find(x => x.w === w && x.t === cur.t) || P.filter(x => x.w === w && okP(x) && exact(x)).sort((a, b) => costOf(p.opts.map((oo, j) => j === i ? a.v : st.sel[oo])) - costOf(p.opts.map((oo, j) => j === i ? b.v : st.sel[oo])))[0] || P.find(x => x.w === w && okP(x)) || P.find(x => x.w === w);
    const pickT = t => P.find(x => x.t === t && x.w === cur.w && okP(x)) || P.find(x => x.t === t && x.w === cur.w) || P.filter(x => x.t === t).sort((a, b) => (okP(b) - okP(a)) || Math.abs(a.n - cur.n) - Math.abs(b.n - cur.n))[0];
    const tName = t => t;   // owner 30 Nov: untyped stock is just "Standard" (we can't confirm it's uncoated)
    const sel = (id, lab, list, curV, recV, pick, same, otherName, disp) => {
      const good = list.filter(v => { const x = pick(v); return x && same(x) && okP(x); }), rest = list.filter(v => !good.includes(v));
      const opt = v => { const x = pick(v); return `<option value="${esc(x ? x.v : '')}"${v === curV ? ' selected' : ''}>${esc(disp(v))}${list.length > 1 ? recT(v, recV) : ''}</option>`; };
      const off = v => { const alts = P.filter(x => (x.w === v || x.t === v)); const in_ = [...new Set(alts.map(x => otherName.endsWith('weight') ? x.w : tName(x.t)))].slice(0, 4).join(', '); const x = pick(v); const nd = x && x.w === cur.w && x.t === cur.t ? '' : (x ? needs(o, x.v) : ''); return `<option value="${esc(x ? x.v : '')}" disabled>${esc(disp(v))} – ${in_ && !(x && same(x)) ? 'only in ' + esc(in_) : 'needs ' + esc(nd || 'other choices')}</option>`; };
      return `<div class="opt"><label class="ol" for="${id}">${lab}</label><div class="selw"><select id="${id}" class="osel psel" data-o="${esc(o)}">${good.map(opt).join('')}${rest.length ? `<optgroup label="Not available in this ${otherName}">${rest.map(off).join('')}</optgroup>` : ''}</select></div></div>`;
    };
    const tOut = ts.length > 1 ? sel('o-' + i + 't', base + ' type', ts, cur.t, rec.t, pickT, x => !st.picked.has(o + '#w') || x.w === cur.w, base.toLowerCase() + ' weight', tName) : '';
    const wOut = ws.length > 1 ? sel('o-' + i + 'w', base + ' weight (thickness)', ws, cur.w, rec.w, pickW, x => !st.picked.has(o + '#t') || x.t === cur.t, base.toLowerCase() + ' type', w => w === 'Other' ? 'Other' : w) : '';
    return wOut + tOut;
  }
  // ---- Recommended specification (owner 30 Nov): a button the customer taps, never a default. Specs: index.json recSpec ----
  const RS = (INDEX.recSpec || {})[LST ? LST.id : id];
  let recNow = null;
  async function recFind() {
    recNow = null; if (!RS) return null;
    const c = (RS.list || [RS]).find(c => Object.entries(c.if || {}).every(([o, v]) => [].concat(v).includes(st.sel[o])));
    if (!c || !c.sel) return null;
    const isCol = o => /colou?r/i.test(o) && !/number of|spot/i.test(o);   // never touches colour choices
    const m = keys.filter(k => p.opts.every((o, i) => isCol(o) ? k[i] === st.sel[o] : c.sel[o] != null ? k[i] === c.sel[o] : c.if && c.if[o] != null ? [].concat(c.if[o]).includes(k[i]) : true));
    if (!m.length) { console.warn('recSpec: not sold', LST ? LST.id : id, c.sel); return null; }
    const sel0 = k => Object.fromEntries(p.opts.map((o, i) => [o, k[i]]));
    for (const k of m) { try { await ensurePrices(p, sel0(k)); } catch (e) { } }
    const pt = k => { const t = p.prices && p.prices[k.join('|')]; return t && Object.keys(t).length ? t : null; };
    const extras = k => p.opts.reduce((s, o, i) => s + (c.sel[o] == null && !NOX(k[i]) ? 1 : 0), 0);   // never a paid extra nobody asked for
    const cost = k => { const t = pt(k), qs = Object.keys(t).map(Number).sort((a, b) => a - b), q = qs.find(q => q >= (c.qty || 0)) || qs[qs.length - 1]; return Math.min(...t[q].map(e => e[1])); };
    const ok = m.filter(pt); if (!ok.length) { console.warn('recSpec: no live price', LST ? LST.id : id, c.sel); return null; }
    const ex0 = Math.min(...ok.map(extras)), best = ok.filter(k => extras(k) === ex0).sort((a, b) => cost(a) - cost(b))[0];
    return (recNow = { k: best, c });
  }
  const SIDEW = { 'Double sided': 'printed both sides', 'Single sided': 'printed on one side' };
  const recSummary = R => [...Object.keys(R.c.if || {}).filter(o => !FOS.includes(o)).map(o => dshow(o, st.sel[o])), ...p.opts.filter(o => R.c.sel[o] != null && !NOX(R.c.sel[o]) && !FOS.includes(o)).map(o => SIDEW[R.c.sel[o]] || dshow(o, R.c.sel[o]))].join(', ');
  const STAR = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.5l-5.4 2.9 1.2-5.9L3.4 9.4l6-.7z" fill="currentColor"/></svg>';
  function recHTML() {
    const R = recNow; if (!R) return '';
    if (st.rec) return `<div class="recspec on" role="status">${STAR}<div><b>${st.rec.edited ? 'Based on our recommended spec' : 'Recommended spec added'}</b><p>${esc(recSummary(R))}. ${esc(R.c.why || '')}</p><p class="rs-s">${st.rec.edited ? 'You’ve changed some options since.' : 'You can still change anything below.'} <button type="button" class="rs-undo" id="recundo">Undo</button></p></div></div>`;
    return `<button type="button" class="recbtn" id="recbtn">${STAR}<span><b>Recommended specification</b><small>Not sure which paper? Tap and we’ll fill in what we’d choose.</small></span></button>`;
  }
  function applyRec() {
    const R = recNow; if (!R) return;
    st.rec = { undo: { sel: { ...st.sel }, picked: [...st.picked], qty: st.qty, days: st.days }, edited: false };
    p.opts.forEach((o, i) => st.sel[o] = R.k[i]);
    [...Object.keys(R.c.sel), ...Object.keys(R.c.if || {})].forEach(o => { st.picked.add(o); st.picked.add(o + '#w'); st.picked.add(o + '#t'); });
    st.qty = null; st.days = null; st.qChosen = st.dChosen = false; st.changed = '';   // owner 30 Nov: customers choose the quantity themselves
    if (st.files) reproof(); else render();
  }
  function undoRec() {
    const u = st.rec && st.rec.undo; if (!u) return;
    st.sel = u.sel; st.picked = new Set(u.picked); st.qty = u.qty; st.days = u.days; st.rec = null; st.changed = '';
    if (st.files) reproof(); else render();
  }
  // while options are untouched the grid shows a starting spec: say which, so nothing looks chosen for them
  function startNote() {
    const L = p.opts.filter((o, i) => !FOS.includes(o) && !HIDE.test(o) && DET[i] < 0 && !st.picked.has(o) && new Set(keys.map(k => k[i])).size > 1 && !PH(st.sel[o]) && !NOX(st.sel[o])).map(o => SIDEW[st.sel[o]] || dshow(o, st.sel[o]));
    return L.length ? `<p class="startnote">Prices below are for ${esc(L.join(', '))} until you choose.</p>` : '';
  }
  // main choices as tiles with a one-line note; the (hidden) select underneath still does the work
  const TILE_O = /^(size|flat size|fold|paper|card|cover|printed sides|sides printed|lamination)/i;
  function tileNote(o, v, kind) {
    if (kind === 'w' && v === 'Other') { const oi = p.opts.indexOf(o), ns = [...new Set(keys.map(k => k[oi]).filter(x => PSPLIT(x).w === 'Other' && !finStock(o, x)).map(x => dshow(o, x)))]; return ns.some(x => !/^standard$/i.test(x)) ? ns.filter(x => !/^standard$/i.test(x)).slice(0, 3).join(', ') : 'Our usual paper for this product'; }   // sweep 1 Dec: say which stocks "Other" means
    if (kind === 'w') return wNote(v);
    if (kind === 't') return tNote(v);
    if (/^standard$/i.test(v) && PRIMARY.test(o)) return /^fold$/i.test(o) ? 'Flat, no fold' : 'The usual option for this product';
    if (/^(size|flat size)$/i.test(o)) { if (/\d\s*x\s*\d/i.test(v)) return ''; const mm = mmTxt(v); return mm ? (/flat/i.test(o) ? 'Flat ' : '') + mm : ''; }
    if (/^fold$/i.test(o)) return (FOLDS[v] || [])[1] || '';
    return OPT_NOTE[v] || '';
  }
  function tileize() {
    app.querySelectorAll('select.osel').forEach(s => {
      if (s.id === 'o-qty') return;
      const lab = app.querySelector(`label[for="${s.id}"]`), name = lab ? lab.textContent : '', ops = [...s.options];
      if (ops.length < 2 || ops.length > 12 || !TILE_O.test(name)) return;
      const o = s.dataset.o || s.dataset.f, psel = s.classList.contains('psel'), kind = psel && /weight/i.test(name) ? 'w' : psel ? 't' : s.classList.contains('fam') ? 'f' : 'o';
      const on = kind === 'f' ? true : kind === 'w' ? st.picked.has(o + '#w') || (st.picked.has(o) && !st.picked.has(o + '#t')) : kind === 't' ? st.picked.has(o + '#t') || (st.picked.has(o) && !st.picked.has(o + '#w')) : st.picked.has(o);
      const g = document.createElement('div'); g.className = 'tiles' + (kind === 'f' && /size/i.test(o) ? ' sz' : ''); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name);
      g.innerHTML = ops.map((op, j) => { const [txt, why] = op.textContent.split(' – '), v = op.value, sel = on && op.selected && !op.disabled;
        const note = op.disabled ? (why ? why[0].toUpperCase() + why.slice(1) : '') : v[0] === '#' ? '' : tileNote(o, psel ? txt : v, kind);
        return `<button type="button" class="tile${sel ? ' on' : ''}" data-j="${j}" aria-pressed="${sel}"${op.disabled ? ' disabled' : ''}><b>${esc(txt)}</b>${note ? `<small>${esc(note)}</small>` : ''}</button>`; }).join('');
      g.querySelectorAll('.tile').forEach(b => b.onclick = () => { const op = ops[+b.dataset.j]; if (op.disabled) return; s.value = op.value; s.dispatchEvent(new Event('change')); });
      s.closest('.selw').hidden = true; if (lab) { lab.removeAttribute('for'); lab.id = s.id + '-l'; g.setAttribute('aria-labelledby', lab.id); }
      s.closest('.selw').after(g);
    });
  }
  // promo colours: a required choice from that model's supplier colours, shown once the model is picked (none pre-selected)
  function colHTML() {
    const d = colDef(p.id, st.sel); if (!d) return '';
    const on = st.sel[COL_K], head = `<div class="opt" id="colpick"><span class="ol" id="colpick-l">${esc(d.label)}</span>`;
    // the colours of the model shown, straight away (also the first one the page opens on: tester 1 Dec, the picker used to stay empty)
    return head + `<div class="tiles cols" role="radiogroup" aria-labelledby="colpick-l">${d.list.map(c => `<button type="button" class="tile col${on === c[0] ? ' on' : ''}" role="radio" aria-checked="${on === c[0]}" data-col="${esc(c[0])}">${/^#[0-9a-f]{6}$/i.test(c[1] || '') ? `<i class="sw" style="background:${c[1]}"></i>` : ''}<b>${esc(colName(c))}</b></button>`).join('')}</div>`
      + `<p class="qhint">${on ? 'Every colour is the same price.' : `Please choose a colour. ${d.list.length > 1 ? 'Every colour is the same price.' : 'This one comes in one colour only.'}`}</p></div>`;
  }
  // owner 1 Dec: a page opens with nothing chosen. Every choice that has more than one value shows "Choose…" until the customer picks
  // it; the price bar says what's still to choose and "Add to basket" lists it. Greying still only follows real picks (st.picked).
  function chosenPass() {
    const miss = [], first = [];
    const pk = (o, w) => st.picked.has(o) || (w && st.picked.has(o + w));
    app.querySelectorAll('select.osel[data-o]').forEach(s => {
      const o = s.dataset.o, w = s.classList.contains('psel') ? (/w$/.test(s.id) ? '#w' : '#t') : '';
      if ([...s.options].filter(x => !x.disabled).length < 2 || pk(o, w)) return;
      const lab = (s.closest('.opt') && s.closest('.opt').querySelector('.ol') || {}).textContent || o;
      if (!s.querySelector('option[data-ph]')) { const ph = document.createElement('option'); ph.value = ''; ph.textContent = 'Choose…'; ph.disabled = true; ph.dataset.ph = 1; s.prepend(ph); }
      s.value = ''; miss.push(lab.trim().toLowerCase()); first.push(s);
    });
    { const d = colDef(p.id, st.sel); if (d && !st.sel[COL_K]) { miss.push(d.label.toLowerCase()); first.push($('#colpick')); } }
    if (!st.qChosen) { miss.push('quantity'); first.push($('#o-qty')); }
    else if (!st.dChosen) { miss.push('delivery date (tap a price)'); first.push(app.querySelector('.qtable')); }
    st.miss = [...new Set(miss)];
    first.filter(Boolean).slice(0, 1).forEach(e => e.classList.add('miss-first'));
    if (!st.miss.length) return;
    const say = 'Still to choose: ' + st.miss.join(', ');
    app.querySelectorAll('.bbar .price, .gbuy .gp').forEach(e => { e.textContent = 'Choose your options'; });
    app.querySelectorAll('.bbar .bq, .gbuy span').forEach(e => { e.textContent = ''; });
    app.querySelectorAll('.bbar .bwhen, .gbuy small').forEach(e => { e.textContent = say; });
  }
  let rid = 0;
  async function render() {
    { const d = colDef(p.id, st.sel); if (st.sel[COL_K] && !(d && d.list.some(c => c[0] === st.sel[COL_K]))) delete st.sel[COL_K]; }   // a new model keeps the colour only if it comes in it
    const my = ++rid; try { await ensurePrices(p, st.sel); } catch (e) { if (my === rid) loadFail(true); return; } if (my !== rid) return;
    await recFind(); if (my !== rid) return;
    const t = table(); const qsAll = Object.keys(t).map(Number).sort((a, b) => a - b);
    const dsAll = [...new Set(qsAll.flatMap(q => t[q].map(e => when(e).key)))].sort();
    // Only show choices that make sense: a later delivery date only where it's cheaper, and no quantity
    // that costs the same as (or more than) a bigger one on the same dates.
    const pr = (q, d) => { const e = cell(t, q, d); return e ? capSell(e, eff(e).c) : null; };
    const SHOW = {};
    for (const q of qsAll) { let last = Infinity; for (const d of dsAll) { const v = pr(q, d); if (v != null && v < last) { SHOW[q + '|' + d] = v; last = v; } } }
    const qs = qsAll.filter((q, i) => !qsAll.slice(i + 1).some(q2 => dsAll.every(d => { const a = SHOW[q + '|' + d]; if (a == null) return true; const b = pr(q2, d); return b != null && b <= a; })));
    const ds = dsAll.filter(d => qs.some(q => SHOW[q + '|' + d] != null));
    const recQ = qs.find(q => q >= (qsAll[0] === 1 ? 1 : (REC_QTY[id] || p.dq || 250))) || qs[0];
    if (!st.qty || !qs.includes(st.qty)) { st.qty = (t[st.qty] && qs.find(q => q >= st.qty)) || recQ; st.qChosen = false; }   // the page's starting quantity is never 'chosen'
    if (!st.days || !ds.includes(st.days)) { st.days = ds[ds.length - 1]; st.dChosen = false; }
    const cur = cell(t, st.qty, st.days); st.cur = cur;
    // our approval deadline for each delivery date column (the chosen quantity's option, else any quantity's)
    const dlFor = d => { const e = cell(t, st.qty, d) || qs.map(q => cell(t, q, d)).find(Boolean); return e ? when(e).deadline : null; };
    // "save x% each" against the smallest quantity, on the chosen delivery date
    const unitAt = q => { const e = cell(t, q, st.days); return e ? capSell(e, eff(e).c) / q : null; };
    const u0 = qs.length ? unitAt(qs[0]) : null;
    const saveTag = q => { if (q === qs[0] || !u0) return ''; const u = unitAt(q); if (!u) return ''; const pc = Math.round((1 - u / u0) * 100); return pc >= 5 ? `<small class="save">save ${pc}% each</small>` : ''; };
    const W = cur ? when(cur) : null;
    // a later order-by time for the same arrival date (usually a bit dearer)
    let later = null; if (cur) for (const e of t[st.qty]) { const w = when(e); if (w.key <= st.days && w.deadline > W.deadline && (!later || eff(e).c < eff(later).c)) later = e; }
    const dt = k => new Date(k + 'T12:00:00');
    const mm = sizeMM(st.sel, id);
    st.sp = Proof.spec(id, st.sel, mm, p.name, tplFor(id, st.sel));
    const aspect = mm ? mm[0] / mm[1] : 1;
    app.innerHTML = `
    <div class="crumb"><a href="#/products">Products</a> › <a href="#/products/${encodeURIComponent(CAT)}">${esc(CAT)}</a> › ${esc(NAME)}</div>
    <div class="pp">
      <div class="gallery">
        <div class="main" id="g-main"></div>
        <div class="thumbs" id="g-thumbs"></div>
        <div class="gbuy">${cur ? `<div><b class="gp">${money(capSell(cur, eff(cur).c))}</b> <span>${st.qty.toLocaleString('en-GB')} ${esc(unitName(LST ? { id: p.id, name: NAME } : p, st))}</span>${W ? `<small>Arrives <b>${fmtD(W.arrive)}</b> · approve by ${fmtDeadline(W.deadline, true)}</small>` : ''}</div><button class="btn green" type="button" data-add>${ED ? 'Update basket' : 'Add to basket'}</button>` : ''}</div>
        <div class="see"${st.artMode === 'none' ? ' style="display:none"' : ''}>${MOCKUP_ON && (SCENES_FOR[id] || p.scene) ? '<b>See it in action</b><p>Upload your design below and it appears on the real product straight away.</p>' : '<b>Check your design</b><p>Upload your design below. We check it in a few seconds and show you a proof to approve.</p>'}
          <button class="btn small ghost" id="go-upload" type="button">Upload my design</button>
          ${MOCKUP_ON && st.art && st.art.img ? '<button class="btn small" id="dl-mock" type="button" style="margin-left:6px">Download mock-up</button>' : ''}</div>
      </div>
      <div>
        <h1>${esc(NAME)}</h1>
        <p class="lede" style="margin-left:0">${esc(LEDE)}</p>
        ${p.details && p.details.length ? `<ul class="spec-list">${p.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
        ${recHTML()}${p.opts.map((o, i) => optHTML(o, i)).join('')}${infoLine()}${colHTML()}${st.changed ? `<p class="note info" id="optchg" role="status">${esc(st.changed)}</p>` : ''}${finNote()}
        <div class="opt"><label class="ol" for="o-qty">Quantity</label><div class="selw"><select id="o-qty" class="osel">${st.qChosen ? '' : '<option value="" selected disabled>Choose a quantity</option>'}${qs.map(q => `<option value="${q}"${st.qChosen && q === st.qty ? ' selected' : ''}>${q.toLocaleString('en-GB')}</option>`).join('')}</select></div></div>
        <div class="opt"><span class="ol">Price and delivery date</span>${startNote()}<p class="qhint">Tap a price to choose the quantity and delivery date in one go.</p>
          <div class="qwrap"><table class="qtable"><thead><tr><th>Qty</th>${ds.map(d => { const dl = dlFor(d); return `<th>${fmtD(dt(d))}<small>${speedName(dt(d))}</small>${dl ? `<small class="abd">Approve by ${fmtDeadline(dl, true)}</small>` : ''}</th>`; }).join('')}</tr></thead>
          <tbody>${qs.map(q => `<tr><th>${q.toLocaleString('en-GB')}${saveTag(q)}</th>${ds.map(d => { const e = cell(t, q, d); if (!e || SHOW[q + '|' + d] == null) return '<td class="na">–</td>'; const x = eff(e); return `<td><button type="button" data-q="${q}" data-d="${d}" class="${st.qChosen && st.dChosen && q === st.qty && d === st.days ? 'on' : ''}${x.bundle ? ' bdl' : ''}" aria-label="${q} for ${money(capSell(e, x.c))}${x.bundle ? ', bundle price' : ''}, arrives ${fmtD(dt(d))}">${money(capSell(e, x.c))}${x.bundle ? '<i class="btag">Bundle price</i>' : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
          <p class="hint" style="font-size:13px;color:var(--mut);margin:6px 0 0">Free UK mainland delivery on every order. Arrival dates are for orders with artwork approved by the time shown. ${wholePounds() ? '' : '<b>Prices shown are cost prices (preview).</b>'}</p>
          ${cur && eff(cur).bundle ? `<p class="bnote">Bundle price: ships together with the ${esc(BX.names[cur[2]].join(' and '))} in your basket.</p>` : ''}
        </div>
        ${aboutHTML(DESC && DESC[DK] ? DK : p.id)}
        ${artBox()}
        <div class="buy${st.buyOpen ? ' open' : ''}" id="buy"><div class="bbar"><button type="button" class="bsum" id="bsum" aria-expanded="${!!st.buyOpen}" aria-controls="bmore"><span class="price">${cur ? money(capSell(cur, eff(cur).c)) : '–'}${cur && eff(cur).bundle ? '<i class="btag">Bundle price</i>' : ''}</span><span class="bq">${st.qty ? st.qty.toLocaleString('en-GB') : ''} ${esc(unitName(LST ? { id: p.id, name: NAME } : p, st))}${cur && st.qty > 1 ? ' · ' + each(sell(eff(cur).c), st.qty) : ''}</span>
          <span class="bwhen">${W ? `Arrives <b>${fmtD(W.arrive)}</b> · approve by ${fmtDeadline(W.deadline, true)}` : ''}</span><i class="bchev" aria-hidden="true"></i><span class="vh">Show delivery details</span></button>
          <button class="btn green" id="add" type="button" ${cur ? '' : 'disabled'}>${ED ? 'Update basket' : 'Add to basket'}</button></div>
          <div class="bmore" id="bmore">${W ? `<div class="deadline" role="note">${countdown(W.deadline, W.arrive)}<b>Approve by ${fmtDeadline(W.deadline)} to keep this date</b> (delivery ${fmtD(W.arrive)}). Approve later and it moves to the next working day; your order waits.${later ? ` <span>Need a little longer? Order by ${fmtDeadline(when(later).deadline)} for ${money(capSell(later, eff(later).c))}, same delivery date.</span>` : ''}${st.artMode !== 'upload' || !st.art ? ` <span>${st.artMode === 'later' ? 'Uploading after you order? ' : ''}Your delivery date counts from when you approve your proof, so the sooner the better.</span>` : ''}</div>` : ''}${assure()}</div></div>
          ${cur && !C.server ? `<details class="costs"><summary>Cost breakdown (preview only)</summary><table><tr><td>Cheapest supplier</td><td>${esc(C.delivery[cur[2]].name)}</td></tr><tr><td>Price ID</td><td>${esc(cur[3])}</td></tr><tr><td>Supplier cut-off</td><td>${fmtT(when(cur).deadline)}${C.cutoffBufferHours ? ' (incl. ' + C.cutoffBufferHours + 'h buffer)' : ''}</td></tr><tr><td>Your cost inc VAT</td><td>£${cur[1].toFixed(2)} + delivery £${(eff(cur).c - cur[1]).toFixed(2)}</td></tr><tr><td>Other suppliers</td><td>${(t[st.qty] || []).filter(e => when(e).key <= st.days && e[2] !== cur[2]).map(e => C.delivery[e[2]].name + ' £' + e[1].toFixed(2)).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'none for this date'}</td></tr></table></details>` : ''}
        </div>
        ${alsoBlock([p.id])}
        <div class="desc">${productInfo(p, st.sel, mm)}</div>
      </div>
    </div>`;
    if (st.artMode === 'none') orderWords(app);   // ready-made: nothing to approve, so the deadlines are order-by times
    // gallery: one scene that matches the selection
    const gm = $('#g-main'), th = $('#g-thumbs'); th.hidden = true;
    let scene = (SCENES_FOR[id] || (() => p.scene || null))(st.sel);
    // owner 30 Nov: the live mock-up scenes show a flat sheet with the product name on it until a design is uploaded; with no design
    // yet, show the product's real photo/render instead (the live mock-up of their own design comes back once they upload it)
    if (scene && p.img && !st.art) scene = null;
    if (!MOCKUP_ON) scene = null;
    const artSrc = st.art && st.art.url ? st.art.url : await sampleArt(p, st.sel, mm || [210, 297]);
    if (!document.body.contains(gm)) return;
    let stageEl;
    if (scene && Mockup.FLAT[scene]) stageEl = await Mockup.flatStage(scene, artSrc, (mm || [210, 297])[0], (mm || [210, 297])[1]);
    else if (scene) stageEl = await Mockup.stage(scene, artSrc, aspect);
    else if (colourImg(id, st.sel)) stageEl = Object.assign(document.createElement('img'), { src: 'img/p-' + colourImg(id, st.sel) + '.webp?v=' + (window.SHOP_BUILD || 1), alt: p.name + ' in ' + st.sel[COLOUR_IMG[id].o] });
    else if (LST && LST.img) stageEl = Object.assign(document.createElement('img'), { src: 'img/p-' + LST.img + '.webp?v=' + (window.SHOP_BUILD || 1), alt: NAME });   // a listing with its own picture (e.g. Hard Cover Notebooks)
    else if (p.img) stageEl = Object.assign(document.createElement('img'), { src: 'img/p-' + p.img + '.webp', alt: p.name });
    else if (imgOf(p)) stageEl = Object.assign(document.createElement('img'), { src: 'img/p-' + imgOf(p) + '.webp?v=' + (window.SHOP_BUILD || 1), alt: p.name });
    else { stageEl = Object.assign(document.createElement('img'), { alt: p.name, width: 800, height: 800, src: NOPIC }); stageEl.style.cssText = 'width:100%;height:auto;aspect-ratio:1/1;object-fit:contain;display:block'; }
    gm.innerHTML = ''; gm.appendChild(stageEl);
    // extra pictures (owner: show our 3D render next to the real-life photo)
    // with a live mock-up (scene) the first thumbnail goes back to the customer's design
    const extra = p.img && !(LST && LST.img) ? (ALT_IMG[p.id] || []) : [];
    if (extra.length) { const all = scene ? ['', p.img, ...extra] : [p.img, ...extra]; th.hidden = false;
      const pic = scene ? Object.assign(document.createElement('img'), { alt: p.name }) : stageEl;
      th.innerHTML = all.map((k, i) => `<button type="button" class="g-th${i ? '' : ' on'}" data-k="${esc(k)}" aria-label="${k ? 'Picture ' + (i + 1) : 'Your design'}">${k ? `<img src="img/p-${esc(k)}.webp?v=${window.SHOP_BUILD || 1}" alt="" width="64" height="64">` : '<span class="g-mk">Your design</span>'}</button>`).join('');
      th.querySelectorAll('.g-th').forEach(b => b.onclick = () => { th.querySelectorAll('.g-th').forEach(x => x.classList.toggle('on', x === b));
        if (!b.dataset.k) { gm.innerHTML = ''; gm.appendChild(stageEl); return; }
        pic.src = 'img/p-' + b.dataset.k + '.webp?v=' + (window.SHOP_BUILD || 1); if (pic !== stageEl && pic.parentNode !== gm) { gm.innerHTML = ''; gm.appendChild(pic); } }); }
    // events
    app.querySelectorAll('select.fam').forEach(fs => fs.onchange = () => { const v = fs.value, o = fs.dataset.f;
      if (v[0] === '#') { location.hash = '#/p/' + v.slice(1); return; }
      if (LST.fix[o].includes(v)) { choose(o, v); return; }
      const to = famTo(o, v); if (!to) return;
      CARRY = { pid: id, o, sel: { ...st.sel, [o]: v }, picked: [...st.picked], qty: st.qty, qChosen: st.qChosen, reproof: !!st.files, edit: ED }; location.hash = '#/p/' + to.id; });
    app.querySelectorAll('select.osel[data-o]').forEach(b => b.onchange = () => { if (b.classList.contains('psel')) st.picked.add(b.dataset.o + (/w$/.test(b.id) ? '#w' : '#t')); choose(b.dataset.o, b.value); });
    $('#o-qty').onchange = e => { if (!e.target.value) return; st.qty = +e.target.value; st.qChosen = true; if (!cell(t, st.qty, st.days)) { st.days = null; st.dChosen = false; } render(); };
    app.querySelectorAll('.qtable td button').forEach(b => b.onclick = () => { st.qty = +b.dataset.q; st.days = b.dataset.d; st.qChosen = st.dChosen = true; render(); });
    app.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { st.sel[COL_K] = b.dataset.col; render(); });
    tileize(); { const rb = $('#recbtn'), ru = $('#recundo'); if (rb) rb.onclick = applyRec; if (ru) ru.onclick = undoRec; }
    chosenPass();   // owner 1 Dec: nothing shows as chosen until the customer picks it
    app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => $('#add').click());
    $('#bsum').onclick = () => { if (matchMedia('(min-width:900px)').matches) return; st.buyOpen = !st.buyOpen; const bx = $('#buy'); bx.classList.toggle('open', st.buyOpen); $('#bsum').setAttribute('aria-expanded', st.buyOpen); };
    $('#go-upload').onclick = () => { st.artMode = 'upload'; render(); setTimeout(() => { const f = $('#art-file'); f && f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); };
    const dm = $('#dl-mock'); if (dm) dm.onclick = () => { if (stageEl._canvas) Mockup.flatDownload(stageEl, 'my-' + p.id + '-mock-up.jpg'); else Mockup.download(scene, st.art.img, aspect, 'my-' + p.id + '-mock-up.jpg'); };
    wireArt(p, st, mm, render);
    const ab = $('#about-p'); if (ab) ab.ontoggle = () => { ABOUT_OPEN = ab.open; };
    $('#add').onclick = async () => {
      if (st.miss && st.miss.length) { toast('Please choose: ' + st.miss.join(', ')); const e = app.querySelector('.miss-first'); e && e.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      { const d = colDef(p.id, st.sel); if (d && !st.sel[COL_K]) { toast('Please choose a ' + d.label.toLowerCase()); const e = $('#colpick'); e && e.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } }
      if (st.artMode === 'design' && !briefOK(st)) { toast('Please fill in the design brief'); const e = $('#brief'); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const lid = 'L' + Date.now().toString(36);
      const up = st.artMode === 'upload' && st.art;
      if (up) { ART[lid] = { art: st.art, files: st.files }; await Proof.saveFiles(lid, st.files); }
      if (st.artMode === 'design' && st.briefFiles) await Proof.saveFiles(lid + '-brief', st.briefFiles);
      const NL = ({ id: lid, pid: p.id, ...(LST ? { listing: LST.id } : {}), name: NAME, img: (LST && LST.img) || p.img, sel: { ...st.sel }, qty: st.qty, days: st.days, entries: t[st.qty], artMode: st.artMode === 'upload' && !st.art ? 'later' : st.artMode,
        art: up ? { name: st.art.name, type: st.art.type, w: st.art.w, h: st.art.h, dpi: st.art.dpi, thumb: st.art.thumb, hash: st.art.job.hash, issues: Proof.needsDecision(st.art.job).length } : null,
        proof: up ? st.proof : null, brief: st.artMode === 'design' ? { ...st.brief, mode: st.brief.mode || (st.files ? 'improve' : 'new'), current: st.files ? st.files.map(f => f.name) : (st.brief.cur || []) } : null });
      const ei = ED ? basket.findIndex(l => l.id === ED.lid) : -1;
      if (ei >= 0) { const old = basket[ei];
        // no new file or brief on this visit: keep the line's artwork; a different spec needs the proof approving again
        if (!up && st.artMode !== 'design' && old.art) { const same = JSON.stringify(old.sel) === JSON.stringify(NL.sel); Object.assign(NL, { id: old.id, artMode: old.artMode, art: old.art, proof: same ? old.proof : null }); }
        else if (st.artMode === 'design' && old.artMode === 'design' && !st.brief.purpose && old.brief) Object.assign(NL, { id: old.id, brief: old.brief });
        if (NL.id !== old.id) Proof.dropFiles(old.id);
        basket[ei] = NL; } else basket.push(NL);
      saveBasket();
      toast(ei >= 0 ? 'Basket updated' : up && !st.proof ? 'Added. Please approve your proof before you check out.' : 'Added to your basket'); location.hash = '#/basket';
    };
  }
  function artBox() {
    const m = st.artMode, A = st.art;
    if (m === 'none') return `<div class="art-box" id="artbox"><h3>No artwork needed</h3><p class="team-chk">These come ready-made, exactly as described, so there’s nothing to upload or approve. Your delivery date counts from when you order.</p></div>`;
    if (isLogo(p.id)) return logoBox(st);
    return `<div class="art-box" id="artbox"><h3>Your artwork</h3><p class="team-chk">${TEAM_CHECK}</p>
      <label class="radio ${m === 'upload' ? 'on' : ''}"><input type="radio" name="am" value="upload" ${m === 'upload' ? 'checked' : ''}><div><b>Upload my design now</b><span>PDF, JPG or PNG. We check it in a few seconds and show you a proof to approve, with a free spelling &amp; grammar check.</span></div></label>
      ${m === 'upload' ? `<div class="drop" id="drop"><input type="file" id="art-file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" class="sr">
        ${A ? proofCard(A, st.proof, 'pp') : `<label for="art-file" class="btn small">Choose file</label><div style="font-size:13px;color:var(--mut);margin-top:6px">or drag it here${st.sp && st.sp.sides === 2 ? '. Printed both sides? Choose the front and back together, or one PDF with both pages.' : ''}</div><button type="button" class="art-tpl" data-tpl>No file yet? Use our template</button>`}</div>` : ''}
      <label class="radio ${m === 'later' ? 'on' : ''}"><input type="radio" name="am" value="later" ${m === 'later' ? 'checked' : ''}><div><b>Upload after ordering</b><span>We’ll email you a link to send your file. Your delivery date starts once you approve the proof.</span></div></label>
      <label class="radio ${m === 'design' ? 'on' : ''}"><input type="radio" name="am" value="design" ${m === 'design' ? 'checked' : ''}><div><b>Design it for me</b><span>${esc(C.designService.note)}</span></div></label>
      ${m === 'design' ? briefForm() : ''}
    </div>
    ${m !== 'design' ? designTile('product') : ''}`;
  }
  function briefForm() {
    const b = st.brief, f = (k, label, type = 'text', hint = '') => `<div class="field"><label for="b-${k}">${label}</label>${type === 'area' ? `<textarea id="b-${k}" data-b="${k}">${esc(b[k] || '')}</textarea>` : `<input id="b-${k}" data-b="${k}" type="${type}" value="${esc(b[k] || '')}">`}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
    const mode = b.mode || (st.files ? 'improve' : 'new');
    return `<div style="margin-top:10px" id="brief">
      <div class="bf-for">For: <b>${esc(p.name)}${st.sel.Size || st.sel['Flat size'] ? ' · ' + esc(st.sel.Size || st.sel['Flat size']) : ''}</b></div>
      <div class="seg" role="group" aria-label="What do you need?"><button type="button" data-bm="improve" class="${mode === 'improve' ? 'on' : ''}" aria-pressed="${mode === 'improve'}">Improve my design</button><button type="button" data-bm="new" class="${mode === 'new' ? 'on' : ''}" aria-pressed="${mode === 'new'}">Create a new design</button></div>
      ${mode === 'improve' ? `<div class="field"><label for="b-cur">Your current design</label>${st.files ? `<div class="hint" style="margin:0 0 6px">We’ll start from ${esc(st.files.map(f => f.name).join(', '))}.</div>` : ''}<input id="b-cur" type="file" multiple accept="image/*,.pdf,.ai,.eps,.svg">${(b.cur || []).length ? `<div class="hint">${esc(b.cur.join(', '))}</div>` : ''}</div>${(b.ideas || []).length ? `<div class="note info"><b>What we’d improve first</b><ul style="margin:6px 0 0;padding-left:18px">${b.ideas.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}` : ''}
      <p class="note info">Tell us what you need. Our designer will contact you to agree the design and the price before any work starts.</p>
      ${f('purpose', 'What is it for?', 'text', 'For example: grand opening, menu, event, new offer')}
      ${f('business', 'Business or organisation name')}
      ${f('front', 'Wording for the front', 'area', 'Headline, offer and main text, exactly as you want it to read')}
      ${f('back', 'Wording for the back (if double sided)', 'area')}
      ${f('contact', 'Contact details to include', 'area', 'Phone, email, website, address, social media handles')}
      <div class="field"><label for="b-files">Logo, photos or anything we should use</label><input id="b-files" type="file" multiple accept="image/*,.pdf,.ai,.eps,.svg"><div class="hint">${(b.files || []).length ? esc(b.files.join(', ')) : 'Optional. You can send them later too.'}</div></div>
      ${f('colours', 'Brand colours or a style you like', 'text', 'For example: green and black, clean and modern')}
      ${f('examples', 'Examples you like (links)', 'text')}
      ${f('deadline', 'When do you need it by?', 'date')}
      ${f('notes', 'Anything else?', 'area')}
    </div>`;
  }
  render();
}
function briefOK(st) { const b = st.brief; return (b.mode || (st.files ? 'improve' : 'new')) === 'improve' ? !!(b.business && (st.files || (b.cur || []).length)) : !!(b.purpose && b.business && b.front); }
/* ---------- proofs ---------- */
function proofState(pr) {
  if (!pr) return ['todo', 'Proof ready to check and approve'];
  if (pr.status === 'approved') return ['ok', `Proof approved by ${pr.by}`];
  if (pr.status === 'fix') return ['send', `We’ll fix ${pr.fixes.length === 1 ? 'one thing' : pr.fixes.length + ' things'} and send you a proof`];
  return ['send', 'We’ll check it and send you a proof'];
}
function proofCard(A, pr, where) {
  const [k, label] = proofState(pr); const J = A.job;
  const n = J ? Proof.needsDecision(J).length : 0;
  const sp = J ? J.spell.status : '';
  return `<div class="pcard ${k}">
    ${A.thumb ? `<img src="${A.thumb}" alt="">` : ''}
    <div class="pc-b"><b>${esc(A.name)}</b>
      <span class="pc-s">${k === 'ok' ? '✓ ' : ''}${esc(label)}</span>
      ${J ? `<span class="pc-n">${pr ? 'Checked' : n ? n + ' thing' + (n > 1 ? 's' : '') + ' to look at' : 'No problems found'} · ${sp === 'running' || sp === 'waiting' ? 'checking spelling…' : sp === 'done' ? 'spelling checked' : sp === 'error' ? 'spelling check unavailable' : 'spelling check on the live site'}</span>` : ''}
      <div class="pc-a"><button type="button" class="btn small ${k === 'todo' ? 'green' : 'ghost'}" data-proof="${where}">${k === 'todo' ? 'Check and approve your proof' : 'See your proof'}</button>${where === 'pp' ? '<label for="art-file" class="btn small ghost">Change file</label>' : ''}</div>
    </div></div>`;
}
function busy(t) { let el = $('#busy'); if (t == null) { el && el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'busy'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.innerHTML = `<div><span class="spin"></span>${esc(t)}</div>`; }
async function makeProof(files, pid, sel, name) {
  if (isLogo(pid)) return logoArt(files);
  const sp = Proof.spec(pid, sel, sizeMM(sel, pid), name);
  const ui = Proof.checker(name + (sel.Size || sel['Flat size'] ? ' · ' + (sel.Size || sel['Flat size']) : ''), files);   // "Checking your file…" with the checks ticking through
  try {
    const job = await Proof.analyse(files, sp, ui.progress); ui.done(job);
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = job.mock; });
    const tn = document.createElement('canvas'), k = 160 / Math.max(job.mockW, job.mockH); tn.width = Math.round(job.mockW * k); tn.height = Math.round(job.mockH * k); img && tn.getContext('2d').drawImage(img, 0, 0, tn.width, tn.height);
    return { name: files.map(f => f.name).join(', '), type: files[0].type, url: job.mock, img, w: job.mockW, h: job.mockH, dpi: job.lowestDpi, thumb: tn.toDataURL('image/jpeg', .8), job, specKey: JSON.stringify(sp) };
  } catch (e) { console.warn(e); ui.fail(); toast('We couldn’t read that file. Please try a PDF, JPG or PNG.'); return null; }
}
const _logo = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'img/smr-graphics-print.svg'; });
const _sampleCache = {};
// Sample artwork for the mock-ups: the product's own name (never a size), in the product's fixed layout, at the true shape.
const artLabel = p => p.name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/[:–].*$/, '').replace(/ & Leaflets$/, '').trim();
const artVariant = p => { const e = INDEX && INDEX.products.find(x => x.id === p.id); return e && e.v != null ? e.v : 0; };
async function sampleArt(p, sel, mm) {
  const label = artLabel(p), v = artVariant(p);
  const ck = p.id + '|' + v + '|' + mm.join('x'); if (_sampleCache[ck]) return _sampleCache[ck];
  await document.fonts.load('700 40px Poppins'); await document.fonts.load('600 20px Manrope');
  const logos = await SMRArt.logos();
  const W = mm[0] >= mm[1] ? 1600 : Math.round(1600 * mm[0] / mm[1]), H = Math.round(W * mm[1] / mm[0]);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  SMRArt.draw(c.getContext('2d'), 0, 0, W, H, v, logos, label, false);
  return (_sampleCache[ck] = c.toDataURL('image/jpeg', .9));
}
function wireArt(p, st, mm, render) {
  app.querySelectorAll('input[name=am]').forEach(r => r.onchange = () => { st.artMode = r.value; render(); });
  app.querySelectorAll('[data-b]').forEach(i => i.oninput = () => { st.brief[i.dataset.b] = i.value; });
  app.querySelectorAll('[data-bm]').forEach(b => b.onclick = () => { st.brief.mode = b.dataset.bm; render(); });
  const bf = $('#b-files'); if (bf) bf.onchange = () => { st.brief.files = [...bf.files].map(f => f.name); };
  const bc = $('#b-cur'); if (bc) bc.onchange = () => { st.brief.cur = [...bc.files].map(f => f.name); st.briefFiles = [...bc.files]; render(); };
  app.querySelectorAll('[data-design]').forEach(b => b.onclick = () => { st.artMode = 'design'; st.brief.mode = st.files ? 'improve' : 'new'; render(); setTimeout(() => { const e = $('#artbox'); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); });
  const pb = app.querySelector('[data-proof=pp]'); if (pb) pb.onclick = () => openStProof(p, st, render);
  const tb = app.querySelector('[data-tpl]'); if (tb) tb.onclick = () => { const d = app.querySelector('details.tg') || [...app.querySelectorAll('details')].find(x => /Artwork guide/.test(x.textContent)); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
  const fi = $('#art-file'), dr = $('#drop');
  if (!fi) return;
  const take = async list => {
    const files = [...list].filter(Boolean); if (!files.length) return;
    if (isLogo(p.id) ? files.some(f => !LOGO_EXT.test(f.name)) : files.some(f => !/pdf|jpe?g|png/i.test(f.type + f.name))) { toast(isLogo(p.id) ? 'Please choose an AI, EPS, PDF, SVG, PNG or JPG file' : 'Please choose a PDF, JPG or PNG'); return; }
    if (files.reduce((a, f) => a + f.size, 0) > 200 * 1024 * 1024) { toast('That’s over 200 MB. Please send a smaller file.'); return; }
    const A = await makeProof(files, p.id, st.sel, st.title || p.name); if (!A) return;
    if (A.logo) { st.files = files; st.art = A; st.proof = LOGO_PROOF(); ART[p.id] = { art: A, files }; render(); return; }
    st.files = files; st.art = A; st.proof = null; ART[p.id] = { art: A, files }; render();
    Proof.spell(A.job, { product: p.name, size: st.sel.Size || st.sel['Flat size'] || '' }, () => { A.job._rerender && A.job._rerender(); if (st.art === A) render(); });
    if ((C.proofAt || 'upload') === 'upload') openStProof(p, st, render);
  };
  fi.onchange = () => take(fi.files);
  ['dragenter', 'dragover'].forEach(e => dr.addEventListener(e, ev => { ev.preventDefault(); dr.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(e => dr.addEventListener(e, ev => { ev.preventDefault(); dr.classList.remove('over'); }));
  dr.addEventListener('drop', ev => take(ev.dataTransfer.files));
}
function openStProof(p, st, render) {
  if (!st.art || !st.art.job) return;
  Proof.open(st.art.job, { title: (st.title || p.name) + (st.sel.Size || st.sel['Flat size'] ? ' · ' + (st.sel.Size || st.sel['Flat size']) : ''),
    when: () => { if (!st.cur) return ''; const W = when(st.cur); return `Approve by ${fmtDeadline(W.deadline)} to keep this date: delivery ${fmtD(W.arrive)}.`; }, team: TEAM_CHECK,
    onDone: r => { st.proof = r; render(); toast(r.status === 'approved' ? 'Proof approved' : 'Thanks. We’ll send you a proof to approve'); },
    onReplace: () => { const f = $('#art-file'); if (f) { f.value = ''; f.click(); } }, options: { ...st.sel, Quantity: st.qty },
    onRedesign: ideas => { st.artMode = 'design'; st.brief.mode = 'improve'; st.brief.ideas = ideas; render(); setTimeout(() => { const e = $('#brief'); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); } });
}
function designTile(where) {
  const btn = where === 'product' ? '<button type="button" class="btn small" data-design="1">Get a professional design</button>' : '';
  return `<aside class="dtile ${where}"><div><span class="eyebrow">Professional design</span><h3>Great print starts with great design</h3>
    <p>Already have a design? We’ll make it look its best.<br>No design yet? We’ll create it for you.</p><p class="dt-s">You’re paying for the print. Make sure the design earns it.</p></div>${btn}</aside>`;
}
/* ---------- artwork templates (tpl/index.json, made by shop/tpl/make_templates.py) ---------- */
/* ---------- product descriptions (data/desc.json: intro, what you can choose, good to know) ---------- */
let DESC = null, DESCP = null, ABOUT_OPEN = null;
function loadDesc() { if (!DESCP) DESCP = getJSON('desc.json').catch(() => ({})).then(j => (DESC = j || {})); return DESCP; }
function aboutHTML(id) {
  const d = DESC && DESC[id]; if (!d) return '';
  const open = ABOUT_OPEN != null ? ABOUT_OPEN : !matchMedia('(max-width:699px)').matches;   // closed on phones until tapped
  const list = (h, a) => a && a.length ? `<h3>${h}</h3><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  return `<details class="about-p" id="about-p"${open ? ' open' : ''}><summary>About this product</summary><div class="ap-in"><p>${esc(d.intro)}</p>${list('What you can choose', d.choose)}${list('Good to know', d.know)}</div></details>`;
}
let TPL = null, TPLP = null;
function loadTpl() { if (!TPLP) TPLP = fetch('tpl/index.json?v=' + encodeURIComponent(BUILD || '1')).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => (TPL = window.SHOP_TPL = j || {})); return TPLP; }
function tplFor(pid, sel) {
  const T = TPL && TPL[pid]; if (!T) return null;
  const v = (sel && (sel.Size || sel['Flat size'])) || '_';
  const round = sel && /round/i.test(sel.Corners || '');
  // a folded product with a fold picked uses that fold's template only (never the plain flat-sheet one, which has no fold lines)
  const fk = sel && sel.Fold && !/^(flat|standard)/i.test(sel.Fold) && Object.keys(T).some(k => k.startsWith(v + ' | ')) ? v + ' | ' + sel.Fold : '';
  return (round && T[v + ' | rounded corners']) || (sel && sel.Type && T[v + ' | ' + sel.Type]) || (fk ? T[fk] || null : T[v] || null);
}
window.tplFor = tplFor;
const fmm = v => (Math.round(v * 10) / 10).toLocaleString('en-GB');
/* logo-type promo items (pens, mugs, caps…): no template, the customer sends a logo and we send a proof (owner rule 30 Nov) */
const LOGO_PIDS = ['promotional-pens', 'usb-sticks', 'power-banks', 'caps-hats', 'printed-umbrellas', 'branded-chairs', 'sunglasses', 'lanyards', 'custom-printed-lanyards', 'printed-water-bottles', 'cushions', 'cube-seats', 'wireless-chargers', 'ice-scrapers', 'printed-t-shirts', 'branded-clothing-hoodies-sweatshirts-fle', 'personalised-keyrings', 'printed-mugs-tumblers', 'printed-bags', 'paper-bags'];
const isLogo = pid => LOGO_PIDS.includes(pid) || !!(TPL && TPL._logo && TPL._logo.includes(pid));
const LOGO_EXT = /\.(ai|eps|pdf|svg|png|jpe?g)$/i, LOGO_ACCEPT = '.ai,.eps,.pdf,.svg,.png,.jpg,.jpeg,application/pdf,image/svg+xml,image/png,image/jpeg,application/postscript,application/illustrator';
const LOGO_PROOF = () => ({ status: 'proofFirst', logo: true, at: new Date().toISOString() });
const LOGO_FACTS = [['Item colour', ['Colour', 'Bag Colour', 'Lid Colour', 'Grip Colour', 'Background Colour']], ['Print colours', ['Number of Spot Colours', 'Colour Type']], ['Print position', ['Print Position', 'Print Sides', 'Orientation', 'Printed sides']], ['Print method', ['Print Style']], ['Print area', ['Print Area']]];
function logoFacts(p, sel) {
  const out = [];
  for (const [label, opts] of LOGO_FACTS) for (const o of opts) {
    const i = p.opts.indexOf(o); if (i < 0) continue;
    const ok = x => x && x !== '—' && !/^standard$/i.test(x);
    // supplier colours (umbrellas, pens…): the colour the customer picked, or nothing when this model has no colours to pick (verification 1 Dec)
    const CM = INDEX && INDEX.colours && INDEX.colours[p.id];
    if (CM && o === CM.sup) { const d = colDef(p.id, sel); if (!d) continue; const c = d.list.find(c => c[0] === (sel || {})[COL_K]); out.push(`<li><b>${esc(d.label)}:</b> ${c ? esc(colName(c)) : 'choose above'}</li>`); continue; }
    // only what this model comes in: with a model chosen, its own value (none = nothing to list)
    const cur = sel && o in sel ? (ok(sel[o]) ? [sel[o]] : []) : (p.values[i] || []).filter(ok);
    if (!cur.length) continue;
    const lab = o === 'Colour' && p.opts.includes('Bag Colour') ? 'Print colour' : o === 'Colour' || o === 'Print Area' || o === 'Print Style' ? label : o === 'Bag Colour' ? 'Bag colour' : o === 'Lid Colour' ? 'Lid colour' : o === 'Grip Colour' ? 'Grip colour' : label;
    out.push(`<li><b>${esc(lab)}:</b> ${esc(cur.join(', '))}${cur.length > 1 ? ' (choose above)' : ''}</li>`);
  }
  return out;
}
function logoGuide(p, sel) {
  const facts = logoFacts(p, sel);
  return `<details class="tg" open><summary>Artwork guide · Send us your logo</summary><div class="tg-in">
    <p>No template needed. Upload your logo and we’ll place it for you.</p>
    ${facts.length ? `<ul class="tg-l">${facts.join('')}</ul>` : ''}
    <ul class="tg-l"><li><b>Best file:</b> a vector logo (AI, EPS, PDF or SVG).</li><li><b>Or:</b> a large, high-resolution PNG with a transparent background.</li></ul>
    <p class="tg-s">We’ll send you a proof before anything is made. Nothing is made until you approve it.</p></div></details>`;
}
async function logoArt(files) {
  const f = files[0]; let thumb = '';
  if (/\.(png|jpe?g|svg)$/i.test(f.name)) {
    const url = URL.createObjectURL(f);
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
    if (img && img.naturalWidth) { const c = document.createElement('canvas'), k = 160 / Math.max(img.naturalWidth, img.naturalHeight); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); thumb = c.toDataURL('image/jpeg', .8); }
    URL.revokeObjectURL(url);
  }
  const hash = files.map(x => x.name + ':' + x.size + ':' + x.lastModified).join('|');
  return { logo: true, name: files.map(x => x.name).join(', '), type: f.type, thumb, w: null, h: null, dpi: null, job: { logo: true, hash, issues: [], spell: { status: 'off', issues: [] } } };
}
function logoBox(st) {
  if (st.artMode === 'design') st.artMode = 'upload';            // no design briefs or free text for logo items
  const m = st.artMode === 'later' ? 'later' : 'upload', A = st.art;
  return `<div class="art-box" id="artbox"><h3>Your logo</h3>
    <label class="radio ${m === 'upload' ? 'on' : ''}"><input type="radio" name="am" value="upload" ${m === 'upload' ? 'checked' : ''}><div><b>Upload my logo now</b><span>AI, EPS, PDF or SVG is best. A large PNG with a transparent background works too.</span></div></label>
    ${m === 'upload' ? `<div class="drop" id="drop"><input type="file" id="art-file" multiple accept="${LOGO_ACCEPT}" class="sr">
      ${A && A.logo ? `<div class="pcard send">${A.thumb ? `<img src="${A.thumb}" alt="">` : ''}<div class="pc-b"><b>${esc(A.name)}</b><span class="pc-s">✓ Logo received</span><span class="pc-n">We’ll send you a proof before anything is made.</span><div class="pc-a"><label for="art-file" class="btn small ghost">Change file</label></div></div></div>` : `<label for="art-file" class="btn small">Choose your logo</label><div style="font-size:13px;color:var(--mut);margin-top:6px">or drag it here</div>`}</div>` : ''}
    <label class="radio ${m === 'later' ? 'on' : ''}"><input type="radio" name="am" value="later" ${m === 'later' ? 'checked' : ''}><div><b>Send my logo after ordering</b><span>We’ll email you a link to upload it. We’ll send you a proof before anything is made.</span></div></label>
  </div>`;
}
const WA_TPL = (p, size) => askHref('Artwork template: ' + p.name, `Hi SMR, please can you send me the artwork template for ${p.name}${size ? ' (' + size + ')' : ''}?`);
function tplGuide(p, sel) {
  if (noArt(p.id)) return ' ';   // ready-made: no artwork guide or template
  if (isLogo(p.id)) return logoGuide(p, sel);
  const t0 = tplFor(p.id, sel), t = t0 && t0.trim_mm ? t0 : null, size = (t && t.title ? String(t.title).split(' · ').map(x => vlabel('Fold', x)).join(' · ') : '') || sel.Size || sel['Flat size'] || '';   // fold names as customers see them (C-fold reads Tri-fold)
  const tips = '<p class="tg-s">PDF is best. JPG and PNG work at 300 dpi at the printed size. Use CMYK colours where you can. We check your file as soon as you upload it and show you a proof. Nothing is printed until you approve it.</p>';
  const wait = `<p class="tg-wait">Template being checked — message us for the exact template.</p><a class="btn small ghost tg-wa" href="${WA_TPL(p, size)}" target="_blank" rel="noopener">${CT.wa ? 'Message us on WhatsApp' : 'Email us for the template'}</a>`;
  // nothing is pre-selected: until the size (and a door hanger's type) is chosen there is no template to show
  const TT = TPL && TPL[p.id], so = p.opts.includes('Size') ? 'Size' : p.opts.includes('Flat size') ? 'Flat size' : null;
  const need = so && !sel[so] ? 'size' : TT && so && !TT[sel[so]] && p.opts.includes('Type') && !sel.Type && Object.keys(TT).some(k => k.startsWith(sel[so] + ' | ')) ? 'type' : TT && so && p.opts.includes('Fold') && !sel.Fold && Object.keys(TT).some(k => k.startsWith(sel[so] + ' | ')) ? 'fold' : '';
  if (need) return `<details class="tg" open><summary>Artwork guide</summary><div class="tg-in"><p class="tg-s" style="font-size:15px;color:var(--ink2)">Choose your ${need} above to see its artwork template.</p>${tips}</div></details>`;
  if (!t) return `<details class="tg" open><summary>Artwork guide${size ? ' · ' + esc(size) : ''}</summary><div class="tg-in">${size ? `<ul class="tg-l"><li><b>Size:</b> ${esc(size)}</li></ul>` : ''}<div class="tg-act">${wait}</div>${tips}</div></details>`;
  const [W, H] = t.trim_mm, b = t.bleed_mm, sf = t.safe_mm;
  const folded = (t.folds && t.folds.length) || / · /.test(t.title || '');   // per-fold templates ("A4 · Cross fold") are the flat sheet even before the fold lines are confirmed
  const rows = [];
  rows.push(`<li><b>${folded ? 'Flat size (before folding)' : t.shape === 'circle' ? 'Diameter' : 'Finished size'}:</b> ${t.shape === 'circle' ? fmm(W) + ' mm' : fmm(W) + ' × ' + fmm(H) + ' mm'}</li>`);
  rows.push(b ? `<li><b>Bleed:</b> ${fmm(b)} mm on every edge, so your artwork is ${fmm(W + 2 * b)} × ${fmm(H + 2 * b)} mm. Run background colours and photos right to the outer edge.</li>` : '<li><b>Bleed:</b> not confirmed yet for this size. Message us before you start.</li>');
  // owner rule: one standard, words and logos 5 mm inside the cut (as the proof checks); templates drawn at the printer's 3 mm limit say so
  rows.push(sf ? `<li><b>Safe area:</b> keep text and logos at least ${fmm(Math.max(5, sf))} mm inside the cut.${sf < 5 ? ` (The green line on the template is the printer’s ${fmm(sf)} mm limit.)` : ''}</li>` : '<li><b>Safe area:</b> not confirmed yet. Keep text and logos well inside the cut.</li>');
  if (folded) t.folds.forEach((f, i) => rows.push(`<li><b>Fold${t.folds.length > 1 ? ' ' + (i + 1) : ''}:</b> ${f.axis === 'x' ? 'upright line ' + fmm(f.at_mm) + ' mm from the left edge' : 'across, ' + fmm(f.at_mm) + ' mm from the top edge'} of the flat sheet. Keep text away from the fold.</li>`));
  (t.holes || []).forEach(h => rows.push(`<li><b>Hole:</b> ${fmm(h.diameter_mm)} mm, ${esc(h.position)}${h.drawn ? '' : ' (exact position not marked on the template)'}. Keep this area clear.</li>`));
  if (t.shape === 'circle') rows.push('<li><b>Shape:</b> round. The cut follows the circle, so keep important parts away from the edge.</li>');
  if (t.corner_radius_mm) rows.push(`<li><b>Corners:</b> rounded, ${fmm(t.corner_radius_mm)} mm radius.</li>`);
  (t.notes || []).filter(n => !/^(folds in half|round shape|rounded corners|hole:)/i.test(n)).forEach(n => rows.push(`<li>${esc(n.charAt(0).toUpperCase() + n.slice(1) + (/[.!?]$/.test(n) ? '' : '.'))}</li>`));
  const V = encodeURIComponent(BUILD || '1');
  const dl = t.verified && t.pdf
    ? `<a class="btn small tg-dl" href="${esc(t.pdf)}" download>Download template (PDF)</a>${t.psd ? `<a class="btn small ghost tg-dl" href="${esc(t.psd)}" download>Photoshop${t.psd_inside ? ' outside' : ''} (PSD)</a>` : ''}${t.psd_inside ? `<a class="btn small ghost tg-dl" href="${esc(t.psd_inside)}" download>Photoshop inside (PSD)</a>` : ''}${t.overlay ? `<a class="btn small ghost tg-dl" href="${esc(t.overlay)}" download>Canva${t.overlay_inside ? ' outside' : ''} (PNG)</a>` : ''}${t.overlay_inside ? `<a class="btn small ghost tg-dl" href="${esc(t.overlay_inside)}" download>Canva inside (PNG)</a>` : ''}`
    : wait;
  const sheet = t.verified && t.sheet ? `<a class="tg-sh" href="${esc(t.sheet)}?v=${V}" target="_blank" rel="noopener"><img src="${esc(t.sheet)}?v=${V}" alt="How to use the template in Canva, Photoshop and Illustrator" loading="lazy"><span>How to use it: Canva, Photoshop, Illustrator (tap to open)</span></a>` : '';
  return `<details class="tg" open><summary>Artwork guide${size ? ' · ' + esc(size) : ''}</summary>
    <div class="tg-in">${t.verified && t.png ? `<img class="tg-pic" src="${esc(t.png)}?v=${V}" alt="Template for ${esc(p.name)}${size ? ', ' + esc(size) : ''}: pink bleed, black cut line, green safe area" loading="lazy">` : ''}
    <ul class="tg-l">${rows.join('')}</ul>
    <div class="tg-act">${dl}</div>${sheet}${tips}</div></details>`;
}
function productInfo(p, sel, mm) {
  const tg = tplGuide(p, sel);
  return `${DESC && DESC[p.id] ? '' : `<details open><summary>About this product</summary><p>${esc(p.blurb)}</p>${mm && !tg ? `<p>Finished size: <b>${mm[0]} × ${mm[1]} mm</b>. Please supply artwork at ${mm[0] + 6} × ${mm[1] + 6} mm (3 mm bleed on each side) with text at least 3 mm inside the edge.</p>` : ''}</details>`}
  ${tg || `<details><summary>Artwork guide</summary><ul><li>PDF is best. JPG and PNG work if they are large enough (300 dpi at print size).</li><li>Add 3 mm bleed on every edge and keep text 3 mm inside the trim.</li><li>Use CMYK colours where you can. Bright RGB colours can print slightly duller.</li><li>We check your file as soon as you upload it and show you a proof, including a free spelling and grammar check. Nothing is printed until you approve it.</li></ul></details>`}
  <details><summary>Delivery</summary><p>Free delivery to mainland UK addresses. Choose your arrival date in the table above: dates depend on your artwork being approved by the time shown. We can’t deliver to Northern Ireland, the Highlands and Islands, the Isle of Man, the Channel Islands or the Isles of Scilly yet.</p></details>`;
}
/* ---------- postcodes: mainland UK only ---------- */
const fmtPC = v => { const p = String(v || '').toUpperCase().replace(/\s+/g, ''); return p.length > 3 ? p.slice(0, -3) + ' ' + p.slice(-3) : p; };
const pcValid = v => /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/.test(fmtPC(v));
const pcBad = v => !pcValid(v) || C.blockPostcodes.test(fmtPC(v));
function pcMsg(v) {
  if (!v) return '<p class="hint">We deliver to mainland UK addresses.</p>';
  if (!pcValid(v)) return '<p class="pcm bad">Please enter a full UK postcode.</p>';
  if (C.blockPostcodes.test(fmtPC(v))) return '<p class="pcm bad">Sorry, we can only deliver to mainland UK at the moment, so we can’t send to ' + esc(fmtPC(v)) + ' (Northern Ireland, the Highlands and Islands, the Isle of Man, the Channel Islands and the Isles of Scilly).</p>';
  return '<p class="pcm ok">✓ We deliver to ' + esc(fmtPC(v)) + ' free.</p>';
}
// a product (or its prices) didn't load: never a dead end
function loadFail(known) {
  app.innerHTML = known === false ? '<div class="empty"><h1>We couldn’t find that product</h1><p>It may have a new name. Try searching, or see everything we print.</p><a class="btn" href="#/products">See all products</a></div>'
    : '<div class="empty"><h1>This product didn’t load</h1><p>It’s usually a weak signal. Tap to try again.</p><button class="btn green" type="button" id="retry">Try again</button> <a class="btn ghost" href="#/products">All products</a></div>';
  const b = $('#retry'); if (b) b.onclick = async () => { INDEX = null; for (const k in PROD) delete PROD[k]; for (const k in BUNDLES) delete BUNDLES[k]; try { await index(true); } catch (x) { } routeTo(); };
}
/* ---------- rebuild basket lines (saved quotes, reorder) ---------- */
async function addSaved(lines, why) {
  let added = 0, gone = [];
  for (const l of lines) {
    try {
      const p = await product(l.pid), LS = lstOf(l.listing || l.pid) || famOf(l.pid).find(L => Object.entries(L.fix).every(([o, a]) => a.includes(l.sel[o]))); await ensurePrices(p, l.sel);
      if (LS && Object.entries(LS.fix).some(([o, a]) => !a.includes(l.sel[o]))) { gone.push(l.name); continue; }
      const key = p.opts.map(o => l.sel[o]).join('|'), ent = (p.prices[key] || {})[l.qty];
      if (!ent || !ent.length) { gone.push(l.name); continue; }
      basket.push({ id: Math.random().toString(36).slice(2, 10), pid: p.id, ...(LS ? { listing: LS.id } : {}), name: LS ? LS.name : p.name, img: p.img, sel: { ...l.sel }, qty: +l.qty, days: '2999-12-31', entries: ent, artMode: noArt(p.id) ? 'none' : 'later' });
      added++;
    } catch (e) { gone.push(l.name); }
  }
  saveBasket();
  if (gone.length) toast((added ? 'Added. ' : '') + gone.join(', ') + (gone.length > 1 ? ' aren’t' : ' isn’t') + ' available in that size any more');
  else toast(why || 'Added to your basket');
  if (added) location.hash = '#/basket';
}
/* ---------- saved quotes (prices held for 7 days) ---------- */
function saveQuote(R) {
  const co = store.get('checkout', {});
  const box = document.createElement('div'); box.className = 'modal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = `<div class="mbox"><h2>Save this quote</h2><p>We’ll hold these prices for 7 days and email you a link, so you can order when you’re ready.</p>
    <div class="field"><label for="qn">Your name</label><input id="qn" autocomplete="name" value="${esc([co.first, co.last].filter(Boolean).join(' '))}"></div>
    <div class="field"><label for="qe">Email</label><input id="qe" type="email" autocomplete="email" value="${esc(co.email || '')}"></div>
    <div class="field"><label for="qp">Mobile (optional)</label><input id="qp" type="tel" autocomplete="tel" value="${esc(co.phone || '')}"></div>${acctMe() ? '' : `<label class="radio acct-tick"><input type="checkbox" id="qacct"><div><b>Create an account with this email too</b><span>Your quotes and orders in one place. We’ll email you a link, no password.</span></div></label>`}
    <div class="mrow"><button class="btn ghost" type="button" id="qx">Cancel</button><button class="btn green" type="button" id="qs">Save quote</button></div><div id="qr"></div></div>`;
  document.body.appendChild(box); $('#qe', box).focus();
  $('#qx', box).onclick = () => box.remove();
  $('#qs', box).onclick = async () => {
    const name = $('#qn', box).value.trim(), email = $('#qe', box).value.trim(), phone = $('#qp', box).value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { toast('Please enter your email'); return; }
    let url;
    if (window.SHOP_SERVER) { const j = await SHOP_SERVER.saveQuote(basket, name, email, phone); if (!j.ok) { toast(j.error || 'Couldn’t save the quote'); return; } url = j.url; }
    else { const id = Math.random().toString(36).slice(2, 12); const qs = store.get('quotes', {}); qs[id] = { at: Date.now(), until: Date.now() + 7 * 864e5, name, email, lines: basket.map((l, i) => ({ ...l, price: linePrice(R, i) })) }; store.set('quotes', qs); url = location.href.split('#')[0] + '#/quote/' + id; }
    $('#qr', box).innerHTML = `<p class="pcm ok">✓ Saved. ${window.SHOP_SERVER ? 'We’ve emailed you this link:' : 'Your link (preview: kept in this browser only):'}</p><p><a href="${esc(url)}">${esc(url)}</a></p><button class="btn small ghost" type="button" id="qc">Copy link</button>`;
    $('#qc', box).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(url); toast('Link copied'); };
    $('#qs', box).remove();
    const qa = $('#qacct', box); if (qa && qa.checked) acctCreate(email);
  };
}
async function viewQuote(id) {
  let q;
  if (window.SHOP_SERVER) { const j = await SHOP_SERVER.getQuote(id); q = j.ok ? j.quote : null; }
  else q = store.get('quotes', {})[id] || null;
  if (!q) { app.innerHTML = '<div class="empty"><h1>Quote not found</h1><p>This link may have expired. Prices are held for 7 days.</p><a class="btn" href="#/products">Browse products</a></div>'; return; }
  const live = q.until > Date.now(), total = q.lines.reduce((a, l) => a + (+l.price || 0), 0);
  if (window.SHOP_SERVER) rememberMine('q', { id, at: q.at || 0, until: q.until, total: Math.round(total * 100) });
  app.innerHTML = `<div class="center"><h1>Your saved quote</h1><p class="lede">${live ? 'Prices held until ' + new Date(q.until).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'This quote has expired, so prices may have changed.'}</p></div>
  <div class="two"><div class="lines">${q.lines.map(l => `<div class="line"><div><b>${esc(lineTitle(l))}</b><div class="spec">${esc(lineSpec(l))}<br>${(+l.qty).toLocaleString('en-GB')}</div></div><div class="lp">${money(l.price)}${l.qty > 1 ? `<small>${each(l.price, l.qty)}</small>` : ''}</div></div>`).join('')}</div>
  <aside class="sum"><div class="r t"><span>Total</span><span>${money(total)}</span></div><div class="r"><span>UK delivery</span><span>Free</span></div>${assure()}
  <button class="btn green" style="width:100%" type="button" id="q-add">Add to my basket</button></aside></div>`;
  $('#q-add').onclick = async () => { if (live) store.set('quoteRef', id); await addSaved(q.lines, live ? 'Added. Your held prices apply at checkout' : 'Added to your basket'); };
}
/* ---------- basket ---------- */
function viewBasket() {
  if (!basket.length) { app.innerHTML = '<div class="empty"><h1>Your basket is empty</h1><p>Find a product, choose your options and add it here.</p><a class="btn" href="#/products">Browse products</a></div>'; return; }
  const R = route(basket); const disc = store.get('discount', null);
  const lp = i => linePrice(R, i);
  const itemsSell = basket.reduce((a, l, i) => a + lp(i), 0);
  const delSell = 0;
  const P = parcels(R); const co = store.get('checkout', { sameBilling: true });
  const discAmt = disc ? Math.min(itemsSell, disc.type === 'percent' ? itemsSell * disc.value / 100 : disc.value) : 0;
  const total = itemsSell + delSell - discAmt;
  const arrive = new Date(Math.max(...P.map(p => p.arrive)));
  const deadline = new Date(Math.min(...basket.map((l, i) => when(R.pick[i]).deadline)));
  app.innerHTML = `<div class="center"><h1>Your basket</h1></div>
  <div class="two"><div><div class="lines">${basket.map((l, i) => `<div class="line"><img ${l.img ? `src="img/p-${l.img}.webp"` : `src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" data-thumb="${esc(l.pid)}" data-size="160"`} alt=""><div><b>${esc(lineTitle(l))}</b><div class="spec">${esc(lineSpec(l))}<br>${l.qty.toLocaleString('en-GB')} · ${fromApproval(l) ? `delivery from approval: ${fmtD(lineArrive(R, i))} if you approve by ${fmtDeadline(when(R.pick[i]).deadline)}` : `arrives ${fmtD(lineArrive(R, i))}<br><span class="abd">${l.artMode === 'none' ? 'Order' : 'Approve'} by ${fmtDeadline(when(R.pick[i]).deadline)} to keep this date</span>`} ${countdown(when(R.pick[i]).deadline, lineArrive(R, i))}${bundled(R, i) ? '<br><span class="bok">Bundle deal applied ✓</span>' : ''}</div>${lineArt(l, i)}
      <div class="acts"><button type="button" data-edit="${i}">Change</button><button type="button" data-rm="${i}">Remove</button></div></div><div class="lp">${money(lp(i))}${l.qty > 1 ? `<small>${each(lp(i), l.qty)}</small>` : ''}</div></div>`).join('')}</div>
      ${basket.some(l => l.artMode !== 'design' && l.artMode !== 'none' && !isLogo(l.pid)) ? designTile('basket').replace('</div></aside>', `<div class="dt-b">${basket.map((l, i) => l.artMode !== 'design' && l.artMode !== 'none' && !isLogo(l.pid) ? `<button type="button" class="btn small ghost" data-wantdesign="${i}">Design for ${esc(l.name)}</button>` : '').join('')}</div></div></aside>`) : ''}
      ${alsoBlock([...new Set(basket.map(l => l.pid))], 'Often ordered with')}
      <p class="center" style="margin-top:16px"><a href="#/products">Continue shopping</a></p></div>
    <aside class="sum"><h2>Order summary</h2>
      <div class="r"><span>Items</span><span>${money(itemsSell)}</span></div>
      <div class="r"><span>UK delivery</span><span>Free</span></div>
      ${disc ? `<div class="r"><span>Discount (${esc(disc.code)})</span><span>−${money(discAmt)}</span></div>` : ''}
      <div class="r t"><span>Total</span><span>${money(total)}</span></div>
      ${P.length > 1 ? `<div class="parcels"><b>Your deliveries</b>${P.map((p, k) => `<div class="pr"><span>Parcel ${k + 1}: ${p.idx.map(i => esc(basket[i].name)).join(', ')}</span><span>${fmtD(p.arrive)}</span></div>`).join('')}</div>` : ''}
      <div class="arrive" style="margin:6px 0 12px">${P.length > 1 ? 'Everything arrives by' : 'Arrives'} <b>${fmtD(arrive)}</b></div>
      <form id="pcf" class="field pcf"><label for="pcq">Delivery postcode</label><div style="display:flex;gap:8px"><input id="pcq" autocomplete="postal-code" value="${esc(co.dpostcode || '')}" placeholder="e.g. LU1 1AA"><button class="btn small ghost" type="submit">Check</button></div><div id="pcmsg">${pcMsg(co.dpostcode)}</div></form><div class="deadline"><b>Approve by ${fmtDeadline(deadline)} to keep these dates</b> and prices. Approve later and the date moves to the next working day; your order waits.</div>
      <form id="disc" class="field" style="display:flex;gap:8px;align-items:flex-end"><div style="flex:1"><label for="dc">Discount code</label><input id="dc" autocomplete="off" value="${disc ? esc(disc.code) : ''}"></div><button class="btn small ghost" type="submit">${disc ? 'Remove' : 'Apply'}</button></form>
      <a class="btn green" style="width:100%" href="#/checkout/1" id="go-co">Checkout</a>${assure()}
      <button class="btn ghost" style="width:100%;margin-top:8px" type="button" id="save-q">Not ready? Save this quote</button>
      ${!C.server ? `<details class="costs"><summary>Supplier routing (preview only)</summary><table>${basket.map((l, i) => `<tr><td>${esc(l.name)} ×${l.qty}</td><td>${esc(C.delivery[R.pick[i][2]].name)} · £${R.pick[i][1].toFixed(2)}${R.per[i] ? ' + delivery £' + R.per[i].toFixed(2) : ''}</td></tr>`).join('')}${Object.entries(R.fees).map(([s, f]) => `<tr><td>Delivery: ${esc(C.delivery[s].name)}</td><td>£${f.toFixed(2)}</td></tr>`).join('')}<tr><td><b>Your total cost</b></td><td><b>£${(R.items + R.del).toFixed(2)}</b></td></tr></table></details>` : ''}
    </aside></div>`;
  $('#save-q').onclick = () => saveQuote(R);
  $('#pcf').onsubmit = e => { e.preventDefault(); const v = fmtPC($('#pcq').value); co.dpostcode = v; store.set('checkout', co); $('#pcq').value = v; $('#pcmsg').innerHTML = pcMsg(v); };
  $('#go-co').onclick = e => { if (co.dpostcode && pcBad(co.dpostcode)) { e.preventDefault(); $('#pcmsg').innerHTML = pcMsg(co.dpostcode); toast('Sorry, we can only deliver to mainland UK at the moment'); } };
  app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const l = basket.splice(+b.dataset.rm, 1)[0]; Proof.dropFiles(l.id); saveBasket(); viewBasket(); });
  app.querySelectorAll('[data-lproof]').forEach(b => b.onclick = () => lineProof(+b.dataset.lproof));
  app.querySelectorAll('[data-lup]').forEach(inp => inp.onchange = () => lineUpload(+inp.dataset.lup, [...inp.files]));
  app.querySelectorAll('[data-wantdesign]').forEach(b => b.onclick = () => { const l = basket[+b.dataset.wantdesign]; PENDING_DESIGN = l.pid; location.hash = '#/p/' + (l.listing || l.pid); });
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const l = basket[+b.dataset.edit]; EDIT = { lid: l.id, pid: l.pid, sel: { ...l.sel }, qty: l.qty, days: l.days }; location.hash = '#/p/' + (l.listing || l.pid); });
  $('#disc').onsubmit = e => {
    e.preventDefault();
    if (disc) { store.set('discount', null); viewBasket(); return; }
    const code = $('#dc').value.trim().toUpperCase(); //LIVE discount
    if (window.SHOP_SERVER && code) { SHOP_SERVER.discount(basket, code).then(j => { if (!j.ok) { toast(j.error || 'That code isn’t valid'); return; } store.set('discount', { code: j.code, type: j.type === 'fixed' ? 'fixed' : 'percent', value: j.value }); toast(j.note || 'Discount applied'); viewBasket(); }); return; }
    const d = C.discounts[code];
    if (!code) return;
    if (!d) { toast('That code isn’t valid'); return; }
    store.set('discount', { code, ...d }); toast('Discount applied'); viewBasket();
  };
}
function lineArt(l, i) {
  if (l.artMode === 'none') return `<div class="la ok"><div><span class="pc-s ok">✓ No artwork needed</span><span class="pc-n">Ready-made, sent as described.</span></div></div>`;
  if (isLogo(l.pid) && l.artMode !== 'design') return !l.art || l.artMode === 'later'
    ? `<div class="la"><div><span class="pc-s send">Logo: send after ordering</span><span class="pc-n">Or add it now. We’ll send you a proof before anything is made.</span><label class="btn small ghost">Upload logo<input type="file" class="sr" multiple accept="${LOGO_ACCEPT}" data-lup="${i}"></label></div></div>`
    : `<div class="la send">${l.art.thumb ? `<img src="${l.art.thumb}" alt="">` : ''}<div><span class="pc-s send">✓ Logo received</span><span class="pc-n">${esc(l.art.name)} · we’ll send you a proof before anything is made</span></div></div>`;
  if (l.artMode === 'design') return `<div class="la"><div><span class="pc-s send">Design it for me · ${l.brief && l.brief.mode === 'improve' ? 'improve my design' : 'new design'}</span><span class="pc-n">Our designer will be in touch. Your delivery date starts once you approve the design.</span></div></div>`;
  if (l.artMode === 'later' || !l.art) return `<div class="la"><div><span class="pc-s send">Artwork: upload after ordering</span><span class="pc-n">Or add it now and see your proof in a few seconds.</span><label class="btn small ghost">Upload now<input type="file" class="sr" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-lup="${i}"></label></div></div>`;
  const [k, label] = proofState(l.proof);
  return `<div class="la ${k}">${l.art.thumb ? `<img src="${l.art.thumb}" alt="">` : ''}<div><span class="pc-s ${k}">${k === 'ok' ? '✓ ' : ''}${esc(label)}</span><span class="pc-n">${esc(l.art.name)}</span>
    <button type="button" class="btn small ${k === 'todo' ? 'green' : 'ghost'}" data-lproof="${i}">${k === 'todo' ? 'Check and approve your proof' : 'See your proof'}</button></div></div>`;
}
async function lineJob(l) {
  if (ART[l.id] && ART[l.id].art && ART[l.id].art.job) return ART[l.id];
  const files = await Proof.loadFiles(l.id);
  if (!files || !files.length) return null;
  const A = await makeProof(files, l.pid, l.sel, l.name); if (!A) return null;
  ART[l.id] = { art: A, files }; Proof.spell(A.job, { product: l.name, size: l.sel.Size || l.sel['Flat size'] || '' }, () => A.job._rerender && A.job._rerender());
  return ART[l.id];
}
async function lineProof(i) {
  const l = basket[i]; if (isLogo(l.pid)) return; const got = await lineJob(l);
  if (!got) { toast('Please upload your file again: this browser didn’t keep a copy.'); l.art = null; l.artMode = 'later'; l.proof = null; saveBasket(); routeTo(); return; }
  if (got.art.job.hash !== (l.art && l.art.hash)) l.proof = null;
  Proof.open(got.art.job, { title: l.name + ' · ' + lineSpec(l), options: { ...selShown(l.pid, l.sel), Quantity: l.qty }, team: TEAM_CHECK,
    when: () => { const R = route(basket), W = when(R.pick[i]), A = lineArrive(R, i); return l.days && iso(A) > l.days ? `The approval time for ${fmtD(new Date(l.days + 'T12:00:00'))} has passed, so if you approve now your order arrives on ${fmtD(A)}. Your order waits for you: nothing is cancelled.` : `Approve by ${fmtDeadline(W.deadline)} to keep this date: delivery ${fmtD(A)}.`; }, onDone: r => { l.proof = r; saveBasket(); routeTo(); toast(r.status === 'approved' ? 'Proof approved' : 'Thanks. We’ll send you a proof to approve'); },
    onRedesign: ideas => { l.artMode = 'design'; l.brief = { mode: 'improve', ideas, current: got.files.map(f => f.name) }; l.proof = null; saveBasket(); routeTo(); toast('Our designer will contact you about improving it'); },
    onReplace: () => { const f = document.createElement('input'); f.type = 'file'; f.multiple = true; f.accept = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'; f.onchange = () => lineUpload(i, [...f.files]); f.click(); } });
}
async function lineUpload(i, files) {
  if (!files.length) return; const l = basket[i];
  if (isLogo(l.pid) ? files.some(f => !LOGO_EXT.test(f.name)) : files.some(f => !/pdf|jpe?g|png/i.test(f.type + f.name))) { toast(isLogo(l.pid) ? 'Please choose an AI, EPS, PDF, SVG, PNG or JPG file' : 'Please choose a PDF, JPG or PNG'); return; }
  const A = await makeProof(files, l.pid, l.sel, l.name); if (!A) return;
  if (A.logo) { ART[l.id] = { art: A, files }; await Proof.saveFiles(l.id, files); l.artMode = 'upload'; l.proof = LOGO_PROOF(); l.art = { name: A.name, type: A.type, thumb: A.thumb, hash: A.job.hash, issues: 0, logo: true }; saveBasket(); routeTo(); return; }
  ART[l.id] = { art: A, files }; await Proof.saveFiles(l.id, files);
  l.artMode = 'upload'; l.proof = null; l.art = { name: A.name, type: A.type, w: A.w, h: A.h, dpi: A.dpi, thumb: A.thumb, hash: A.job.hash, issues: Proof.needsDecision(A.job).length };
  saveBasket(); routeTo();
  Proof.spell(A.job, { product: l.name, size: l.sel.Size || l.sel['Flat size'] || '' }, () => A.job._rerender && A.job._rerender());
  setTimeout(() => lineProof(i), 50);
}
// ready-made items on the product page: "approve by" becomes "order by" (there’s nothing to approve)
function orderWords(root) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (/approve/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\bApprove by\b/g, 'Order by').replace(/\bapprove by\b/g, 'order by').replace(/\bApprove later\b/g, 'Order later').replace(/\bif you approve\b/g, 'if you order').replace('for orders with artwork approved by the time shown', 'for orders placed by the time shown').replace('dates depend on your artwork being approved by the time shown', 'dates depend on ordering by the time shown'); }
const proofDone = l => l.artMode !== 'upload' || !l.art || (l.proof && ['approved', 'fix', 'proofFirst'].includes(l.proof.status));
/* ---------- checkout ---------- */
const STEPS = ['Your details', 'Delivery', 'Billing', 'Review & pay'];
function viewCheckout(step) {
  if (!basket.length) { location.hash = '#/basket'; return; }
  step = Math.min(4, Math.max(1, +step || 1));
  const f = store.get('checkout', { sameBilling: true }); acctFill(f);
  const inp = (k, label, type = 'text', ac = '', req = true, hint = '') => `<div class="field"><label for="f-${k}">${label}${req ? '' : ' <span style="font-weight:500;color:var(--mut)">(optional)</span>'}</label><input id="f-${k}" name="${k}" type="${type}" ${ac ? `autocomplete="${ac}"` : ''} value="${esc(f[k] || '')}" ${req ? 'required' : ''}>${hint ? `<div class="hint">${hint}</div>` : ''}<div class="err" id="e-${k}"></div></div>`;
  let body = '';
  if (step === 1) body = `<h2>Your details</h2>${acctLine(f)}<div class="grid2">${inp('first', 'First name', 'text', 'given-name')}${inp('last', 'Last name', 'text', 'family-name')}</div>${inp('email', 'Email', 'email', 'email', true, 'We send your proof, order updates and invoice here.')}${acctTick(f)}${inp('phone', 'Mobile number', 'tel', 'tel', true, 'For delivery updates and quick questions about your artwork.')}${inp('company', 'Business name', 'text', 'organization', false)}`;
  if (step === 2) body = `<h2>Delivery address</h2>${addr('d', f)}<div class="field"><label for="f-dnotes">Delivery instructions <span style="font-weight:500;color:var(--mut)">(optional)</span></label><input id="f-dnotes" name="dnotes" value="${esc(f.dnotes || '')}" placeholder="For example: leave with reception"></div><div id="remote"></div>`;
  if (step === 3) body = `<h2>Billing</h2><label class="radio ${f.sameBilling ? 'on' : ''}"><input type="checkbox" id="same" ${f.sameBilling ? 'checked' : ''}><div><b>Billing address is the same as delivery</b></div></label>${f.sameBilling ? '' : addr('b', f)}${inp('po', 'Purchase order or reference', 'text', '', false, 'Shown on your invoice.')}`;
  if (step === 4) body = review(f);
  app.innerHTML = `<ol class="steps">${STEPS.map((s, i) => `<li class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}">${i + 1}. ${s}</li>`).join('')}</ol>
  <div class="two"><form id="co" class="panel" novalidate>${body}
    ${step < 4 ? `<div style="display:flex;gap:10px;justify-content:space-between;margin-top:8px">${step > 1 ? `<a class="btn ghost" href="#/checkout/${step - 1}">Back</a>` : '<a class="btn ghost" href="#/basket">Basket</a>'}<button class="btn green" type="submit">Continue</button></div>` : ''}
  </form>${summaryAside()}</div>`;
  const form = $('#co');
  const pc = $('#f-dpostcode'); if (pc) { const chk = () => { const v = pc.value.trim(); $('#remote').innerHTML = v && pcValid(v) && pcBad(v) ? pcMsg(v) : ''; }; pc.oninput = chk; chk(); }
  const same = $('#same'); if (same) same.onchange = () => { f.sameBilling = same.checked; store.set('checkout', f); viewCheckout(3); };
  form.onsubmit = e => {
    e.preventDefault(); if (step === 4) return;
    let ok = true;
    form.querySelectorAll('input[name]').forEach(i => { f[i.name] = i.value.trim(); const er = $('#e-' + i.name); if (er) er.textContent = ''; });
    form.querySelectorAll('input[required]').forEach(i => { if (!i.value.trim()) { ok = false; const er = $('#e-' + i.name); if (er) er.textContent = 'Please fill this in'; } });
    const em = $('#f-email'); if (em && em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value)) { ok = false; $('#e-email').textContent = 'Please check your email address'; }
    const ph = $('#f-phone'); if (ph && ph.value && ph.value.replace(/\D/g, '').length < 10) { ok = false; $('#e-phone').textContent = 'Please check your number'; }
    ['d', 'b'].forEach(p => { const x = $('#f-' + p + 'postcode'); if (x && x.value && !pcValid(x.value)) { ok = false; $('#e-' + p + 'postcode').textContent = 'Please enter a UK postcode'; } else if (x && x.value) { x.value = fmtPC(x.value); f[p + 'postcode'] = x.value; } });
    const dp = $('#f-dpostcode'); if (dp && dp.value && pcValid(dp.value) && pcBad(dp.value)) { ok = false; $('#e-dpostcode').textContent = 'Sorry, we can only deliver to mainland UK at the moment'; }
    if (f.email) f.email = f.email.toLowerCase();
    store.set('checkout', f);
    if (!ok) { const first = form.querySelector('.err:not(:empty)'); first && first.previousElementSibling && first.parentElement.querySelector('input').focus(); return; }
    if (step === 2) acctAddAddr(f);
    const mk = $('#mkacct'); if (mk) { f.makeAcct = mk.checked; store.set('checkout', f); if (mk.checked && f.acctSent !== f.email) { f.acctSent = f.email; store.set('checkout', f); acctCreate(f.email); } }
    location.hash = '#/checkout/' + (step + 1);
  };
  if (step === 4) wireReview(f);
}
function addr(p, f) {
  const k = n => p + n;
  const i = (n, label, ac, req = true) => `<div class="field"><label for="f-${k(n)}">${label}${req ? '' : ' <span style="font-weight:500;color:var(--mut)">(optional)</span>'}</label><input id="f-${k(n)}" name="${k(n)}" autocomplete="${ac}" value="${esc(f[k(n)] || '')}" ${req ? 'required' : ''}><div class="err" id="e-${k(n)}"></div></div>`;
  return `${p === 'd' ? i('name', 'Name for delivery', 'name') : ''}${i('line1', 'Address line 1', 'address-line1')}${i('line2', 'Address line 2', 'address-line2', false)}<div class="grid2">${i('town', 'Town or city', 'address-level2')}${i('postcode', 'Postcode', 'postal-code')}</div><p class="hint" style="font-size:13px;color:var(--mut);margin:-6px 0 12px">UK addresses only.</p>`;
}
function summaryAside() {
  const R = route(basket); const disc = store.get('discount', null);
  const items = basket.reduce((a, l, i) => a + linePrice(R, i), 0), del = 0;
  const d = disc ? Math.min(items, disc.type === 'percent' ? items * disc.value / 100 : disc.value) : 0;
  return `<aside class="sum"><h3>Your order</h3>${basket.map((l, i) => `<div class="r"><span>${esc(lineTitle(l))} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(linePrice(R, i))}</span></div>`).join('')}
  <div class="r"><span>UK delivery</span><span>Free</span></div>${d ? `<div class="r"><span>Discount</span><span>−${money(d)}</span></div>` : ''}<div class="r t"><span>Total</span><span>${money(items + del - d)}</span></div></aside>`;
}
function review(f) {
  const a = p => [f[p + 'line1'], f[p + 'line2'], f[p + 'town'], (f[p + 'postcode'] || '').toUpperCase()].filter(Boolean).map(esc).join(', ');
  const needArt = basket.some(l => l.artMode !== 'none' && (l.artMode !== 'upload' || !l.art || (l.proof && l.proof.status !== 'approved')));
  const waiting = basket.filter(l => !proofDone(l));
  return `<h2>Check and pay</h2>
  <div class="panel" style="padding:12px 14px"><b>${esc(f.first)} ${esc(f.last)}</b>${f.company ? ' · ' + esc(f.company) : ''}<br>${esc(f.email)} · ${esc(f.phone)} <a href="#/checkout/1">Change</a></div>
  <div class="panel" style="padding:12px 14px"><b>Delivery to</b><br>${esc(f.dname)}, ${a('d')} <a href="#/checkout/2">Change</a><br><b>Billing</b><br>${f.sameBilling ? 'Same as delivery' : a('b')} <a href="#/checkout/3">Change</a></div>
  ${f.dpostcode && pcBad(f.dpostcode) ? `<div class="note bad" id="bad-pc"><b>Sorry, we can only deliver to mainland UK at the moment.</b> Please <a href="#/checkout/2">use a mainland UK address</a>.</div>` : ''}
  ${waiting.length ? `<div class="note bad" id="need-proof"><b>Please approve your proof first</b><br>${waiting.map(l => esc(l.name)).join(', ')} ${waiting.length > 1 ? 'have' : 'has'} a proof waiting. Approve it, or choose “send me a proof first”, in your <a href="#/basket">basket</a>.</div>` : ''}
  ${needArt ? '<p class="note">Some items need a proof or artwork from you after you order. We’ll email you a link. Nothing is printed until you approve your proof, and the delivery date starts from then.</p>' : ''}
  <label class="radio"><input type="checkbox" id="t1"><div><b>I agree to the terms</b><span>Nothing is printed until I approve a proof. I’m responsible for checking spelling, numbers, sizes and colours on my proof.</span></div></label>
  <label class="radio"><input type="checkbox" id="t2"><div><b>Keep me updated by email${CT.wa ? ' and WhatsApp' : ''} about this order</b><span>Order updates only, no marketing.</span></div></label>
  ${C.checkoutEnabled && (C.markup || C.served) ? '<button class="btn green" id="pay" type="button" style="width:100%">Pay securely by card</button>' + trust()
    : C.server ? `<div class="lock"><b>Online payment isn’t open yet.</b> Send us your basket ${askVia()} and we’ll confirm your order and how to pay.</div><a class="btn green" style="width:100%" target="_blank" rel="noopener" href="${askHref('My print order', 'Hi SMR, I’d like to order:\n' + basket.map(l => '• ' + l.name + ' (' + lineSpec(l) + ') × ' + l.qty.toLocaleString('en-GB')).join('\n') + (CT.wa ? '' : '\n\nMy name:\nMy phone number:\nDelivery postcode:'))}">${CT.wa ? 'Send my order on WhatsApp' : 'Email my order'}</a>${CT.wa ? '' : `<p class="hint center" style="margin-top:8px">This opens your email with your basket filled in. No email app? Send the same list to <a href="mailto:${CT.email}">${CT.email}</a>.</p>`}`   // QA 30 Nov: no "test order" on the live site
    : `<div class="lock"><b>Checkout is locked.</b> This is a preview: payments switch on once SMR turns checkout on in SMR Admin and Stripe is connected.</div>${trust()}<button class="btn ghost" id="test" type="button" style="width:100%;margin-top:10px">Place a test order (preview only)</button>`}`;
}
function wireReview(f) { //LIVE pay
  const pay = $('#pay');
  if (pay && window.SHOP_SERVER) {
    const disc = store.get('discount', null);
    const showTotal = t => { pay._total = t; pay.textContent = 'Pay ' + money(t / 100) + ' securely by card'; const tt = app.querySelector('.sum .r.t span:last-child'); if (tt) tt.textContent = money(t / 100); };
    pay.disabled = true; pay.textContent = 'Checking prices…';
    SHOP_SERVER.quote(basket, disc && disc.code, f.dpostcode).then(q => {
      pay.disabled = false;
      if (!q.ok) { pay.textContent = 'Pay securely by card'; toast(q.error || 'Please refresh the page'); return; }
      if (q.postcode && !q.postcode.mainland) { pay.disabled = true; pay.textContent = 'We can’t deliver to this postcode'; $('#need-proof') || app.querySelector('.panel').insertAdjacentHTML('afterend', '<div class="note bad"><b>Sorry, we only deliver to mainland UK at the moment.</b> Please <a href="#/checkout/2">use a mainland UK address</a>.</div>'); return; }
      showTotal(q.quote.total);
    }, () => { pay.disabled = false; pay.textContent = 'Pay securely by card'; });
    pay.onclick = async () => {
      if (basket.some(l => !proofDone(l))) { toast('Please approve your proof first'); $('#need-proof').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (!$('#t1').checked) { toast('Please agree to the terms'); return; }
      if (!pay._total) { toast('Just a moment, still checking prices'); return; }
      pay.disabled = true;
      const r = await SHOP_SERVER.order(f, basket, disc && disc.code, pay._total, $('#t2') && $('#t2').checked);
      pay.disabled = false;
      if (r.ok && r.pay_url) { store.set('pending', { token: r.token, no: r.no }); location.href = r.pay_url; return; }
      if (r.changed && r.quote) { showTotal(r.quote.total); toast('The price has just changed. Please check the new total.'); return; }
      toast(r.error || 'Something went wrong. Please try again or ' + (CT.wa ? 'message us on WhatsApp.' : 'email us at ' + CT.email + '.'));
    };
  }
  const t = $('#test'); if (t) t.onclick = () => {
    if (basket.some(l => !proofDone(l))) { toast('Please approve your proof first'); $('#need-proof').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (!$('#t1').checked) { toast('Please agree to the terms'); return; }
    if (!f.dpostcode || pcBad(f.dpostcode)) { toast('Sorry, we can only deliver to mainland UK at the moment'); return; }
    const R = route(basket);
    const no = 'SMR-' + String(Date.now()).slice(-6);
    const order = { no, at: new Date().toISOString(), customer: f, lines: basket.map((l, i) => ({ ...l, cost: R.pick[i][1] + R.per[i], supplier: R.pick[i][2], priceId: R.pick[i][3] })), deliveryCost: 0, supplierDelivery: R.del, test: true };
    const orders = store.get('orders', []); orders.unshift(order); store.set('orders', orders.slice(0, 20));
    basket = []; saveBasket(); store.set('discount', null);
    location.hash = '#/order/' + no;
  };
}
function viewOrder(no) {
  const o = store.get('orders', []).find(x => x.no === no);
  if (!o && window.SHOP_SERVER) { viewServerOrder(no); return; } //LIVE order
  if (!o) { app.innerHTML = '<div class="empty"><h1>Order not found</h1></div>'; return; }
  const allOK = o.lines.every(l => l.artMode === 'none' || (l.artMode === 'upload' && l.proof && l.proof.status === 'approved'));
  const steps = allOK ? [['Order received', 'Thank you. We’ve emailed your confirmation.', 1], ['Proof approved', 'You approved your proof' + (o.lines.length > 1 ? 's' : '') + ' before paying, so your order goes straight into production.', 1], ['Printing', 'Your order goes to print.', 0], ['Dispatched', 'You get a tracking link by email.', 0], ['Delivered', '', 0]]
    : [['Order received', 'Thank you. We’ve emailed your confirmation.', 1], ['Artwork check', 'We check your file and fix anything you asked us to.', 0], ['Proof to approve', 'We email you a proof link. Nothing prints until you approve it, and your delivery date starts from then.', 0], ['Printing', 'Your order goes to print once approved.', 0], ['Dispatched', 'You get a tracking link by email.', 0], ['Delivered', '', 0]];
  app.innerHTML = `<div class="center"><span class="eyebrow">Order ${esc(o.no)}${o.test ? ' · test' : ''}</span><h1>Thank you, ${esc(o.customer.first)}</h1><p class="lede">Your order is in. Here’s what happens next.</p></div>
  <div class="two"><div class="panel"><ol style="padding-left:20px;margin:0">${steps.map(s => `<li style="margin:0 0 12px;${s[2] ? '' : 'color:var(--mut)'}"><b>${s[0]}</b>${s[1] ? '<br><span style="font-size:14px">' + s[1] + '</span>' : ''}</li>`).join('')}</ol>
  ${o.lines.some(l => l.artMode !== 'none' && (l.artMode !== 'upload' || !l.art)) ? '<p class="note">We’ll email you a link to upload your artwork or to start your design.</p>' : ''}
  ${o.lines.filter(l => l.proof && l.proof.status === 'approved').map(l => `<p style="font-size:14px;color:var(--ink2)">${esc(l.name)}: proof approved by ${esc(l.proof.by)} on ${new Date(l.proof.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. Reference ${esc((l.proof.hash || '').slice(0, 12))}.</p>`).join('')}
  <p style="font-size:14px;color:var(--ink2)">Your invoice is emailed to ${esc(o.customer.email)} and you can download it from your order link.</p></div>
  <aside class="sum"><h3>Order summary</h3>${o.lines.map(l => `<div class="r"><span>${esc(lineTitle(l))} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(sell(l.cost))}</span></div>`).join('')}<div class="r"><span>Delivery</span><span>${o.deliveryCost ? money(sell(o.deliveryCost)) : 'Free'}</span></div></aside></div>
  <p class="center"><button class="btn green" type="button" id="reorder">Order this again</button> <a class="btn ghost" href="#/products">Back to the shop</a></p>`;
  $('#reorder').onclick = () => addSaved(o.lines, 'Added again. Prices are today’s');
  acctCard(o.customer.email, 'order');
}
async function viewServerOrder(token) {
  app.innerHTML = '<div class="empty"><h1>Loading your order…</h1></div>';
  let j; try { j = await SHOP_SERVER.orderInfo(token); } catch (e) { j = { ok: false }; }
  if (!j.ok) { app.innerHTML = '<div class="empty"><h1>Order not found</h1><p>Please check the link in your email, or ' + (CT.wa ? `<a href="https://wa.me/${CT.wa}" target="_blank" rel="noopener">message us on WhatsApp</a>` : `email us at <a href="${mailTo('My order')}">${CT.email}</a>`) + '.</p></div>'; return; }
  const o = j.order, pend = store.get('pending', null);
  if (o.status !== 'pending') { rememberMine('o', { id: token, no: o.no, at: o.created ? o.created * 1000 : Date.now() }); setTimeout(() => acctCard(o.email, 'order'), 0); }
  if (o.status !== 'pending' && pend && pend.token === token) { basket = []; saveBasket(); store.set('discount', null); store.set('pending', null); store.set('quoteRef', null); }
  const fd = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const st = { art: 'We need your artwork', proof: 'We’re checking your file and will send a proof', design: 'Our designer will be in touch', to_place: 'Going to print', placed: 'Being printed', printing: 'Being printed', dispatched: 'On its way', delivered: 'Delivered', issue: 'We’re looking into the problem you reported and will be in touch', cancelled: 'Cancelled' };
  app.innerHTML = `<div class="center"><span class="eyebrow">Order ${esc(o.no)}</span><h1>${o.status === 'pending' ? 'Payment not finished' : o.status === 'check' ? 'We’re checking your payment' : 'Thank you, ' + esc(o.first)}</h1><p class="lede">${o.status === 'pending' ? 'Your card hasn’t been charged and nothing has been ordered yet.' : o.status === 'check' ? 'Your payment needs a quick check before we start. We’ll be in touch, and nothing is printed until it’s sorted.' : 'Here’s where your order is up to.' + (o.emailed ? ' We’ve emailed a copy to ' + esc(o.email) + '.' : '')}</p></div>
  ${o.status === 'pending' ? `<div class="note bad pendnote" role="note"><b>Please finish paying first.</b> Go back to your basket and check out again. Any artwork you’ve added stays with your basket; if you haven’t uploaded it yet, you can do that after paying. Nothing is printed until you approve your proof.</div>` : ''}
  <div class="two"><div class="panel">${o.lines.map(l => `<div class="oline"><b>${esc(lineTitle(l))} ×${l.qty.toLocaleString('en-GB')}</b><br><span style="font-size:14px">${esc(o.status === 'pending' ? 'Waiting for payment' : l.status === 'proof' && l.proof_url ? 'Your proof is ready to check and approve' : st[l.status] || l.status_label)}${l.arrive && ['to_place', 'placed', 'printing', 'dispatched'].includes(l.status) ? ' · arriving ' + fd(l.arrive) + (l.delayed ? ' (new date)' : '') : l.from_approval ? ' · delivery ' + l.from_approval + ' working day' + (l.from_approval === 1 ? '' : 's') + ' from approval' : ''}</span>${l.tracking ? `<br><span style="font-size:14px">Tracking: ${/^https?:/.test(l.tracking) ? `<a href="${esc(l.tracking)}" target="_blank" rel="noopener">track your parcel</a>` : esc(l.tracking)}</span>` : ''}${l.proof && l.proof.status === 'approved' ? `<br><span style="font-size:13px;color:var(--ink2)">Proof approved by ${esc(l.proof.by)}. Reference ${esc(l.proof.ref)}.</span>` : ''}${o.status !== 'pending' && ['art', 'proof'].includes(l.status) ? `<div class="onext">${l.status === 'proof' && l.proof_url ? `<a class="btn small green" href="${esc(l.proof_url)}">Check and approve your proof</a>` : l.status === 'proof' ? '<span>We’ve got your file. One of our team checks it and emails you a proof to approve.</span>' : `<span>Upload your file here whenever you’re ready. We check it and email you a proof to approve.</span><label class="btn small green">${isLogo(l.pid) ? 'Upload your logo' : 'Upload your artwork'}<input type="file" class="sr" multiple accept="${isLogo(l.pid) ? LOGO_ACCEPT : '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'}" data-att="${l.n}"></label>`}${l.approve ? `<small>${esc(l.approve)}</small>` : ''}<small>Nothing is printed until you approve your proof.</small></div>` : ''}
    ${o.status === 'pending' ? '' : `<div class="obtn">${l.pid ? `<button class="btn small ghost" type="button" data-re="${l.n}">Order again</button>` : ''}${l.can_report ? `<button class="btn small ghost" type="button" data-rp="${l.n}">Report a problem</button>` : ''}</div>`}</div>`).join('')}
  ${o.invoice ? `<p style="font-size:14px"><a href="${esc(o.invoice)}" target="_blank" rel="noopener">Your invoice</a></p>` : ''}</div>
  <aside class="sum"><h3>Order summary</h3>${o.lines.map(l => `<div class="r"><span>${esc(lineTitle(l))} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(l.sell / 100)}</span></div>`).join('')}<div class="r"><span>Delivery</span><span>${o.delivery ? money(o.delivery / 100) : 'Free'}</span></div>${o.discount ? `<div class="r"><span>Discount</span><span>−${money(o.discount / 100)}</span></div>` : ''}<div class="r t"><span>Total</span><span>${money(o.total / 100)}</span></div>
  ${o.status !== 'pending' && o.lines.some(l => l.pid) ? '<button class="btn green" type="button" id="reorder" style="width:100%;margin-top:10px">Order everything again</button>' : ''}</aside></div>
  <p class="center">${o.status === 'pending' ? '<a class="btn green" href="#/basket">Back to your basket</a>' : '<a class="btn ghost" href="#/products">Back to the shop</a>'}</p>`;
  app.querySelectorAll('[data-att]').forEach(inp => inp.onchange = async () => { const files = [...inp.files]; if (!files.length) return; const line = o.lines.find(l => l.n === +inp.dataset.att); try { const r = await SHOP_SERVER.attach(token, line ? line.id || 0 : 0, files); toast(r.ok ? 'Thanks, we’ve got your artwork. We’ll email you a proof to approve.' : (r.error || 'Upload failed')); } catch (e) { toast(e.message); } viewServerOrder(token); });
  const again = L => addSaved(L.filter(l => l.pid).map(l => ({ pid: l.pid, listing: l.listing, sel: l.sel, qty: l.qty, name: l.name })), 'Added again. Prices are today’s');
  app.querySelectorAll('[data-re]').forEach(b => b.onclick = () => again(o.lines.filter(l => l.n === +b.dataset.re)));
  const ro = $('#reorder'); if (ro) ro.onclick = () => again(o.lines);
  app.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => reportProblem(token, o, o.lines.find(l => l.n === +b.dataset.rp)));
}
/* ---------- report a problem (live site; photos are required so the printer can check the claim) ---------- */
const ISSUE_KINDS = [['damaged', 'Damaged in delivery'], ['print', 'Print fault'], ['wrong', 'Wrong item or quantity'], ['missing', 'Items missing'], ['late', 'Late delivery'], ['other', 'Something else']];
function issueSlots(k) {
  if (k === 'late') return [];
  if (k === 'missing') return [['parcel', 'The parcel and its label'], ['arrived', 'Everything that did arrive']];
  return [['whole', 'The whole item'], ['close', 'A close-up of the problem']].concat(k === 'damaged' ? [['parcel', 'The parcel and its label']] : []);
}
function reportProblem(token, o, l) {
  const box = document.createElement('div'); box.className = 'modal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  const S = { kind: '', photos: [] };
  const draw = () => {
    const slots = issueSlots(S.kind);
    box.innerHTML = `<div class="mbox"><h2>Report a problem</h2><p class="hint">${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</p>
    <div class="field"><label>What went wrong?</label><div class="kinds">${ISSUE_KINDS.map(([k, t]) => `<button type="button" class="chip${S.kind === k ? ' on' : ''}" data-k="${k}">${t}</button>`).join('')}</div></div>
    ${S.kind ? `${S.kind !== 'late' ? `<div class="field"><label for="iq">How many items are affected?</label><input id="iq" type="number" inputmode="numeric" min="1" max="${l.qty}" value="${esc(S.qty || '')}"></div>` : ''}
    <div class="field"><label for="in">Tell us what happened</label><textarea id="in" rows="4" placeholder="For example: the corners of 40 cards are bent">${esc(S.note || '')}</textarea></div>
    ${slots.length ? `<div class="field"><label>Photos (at least 2, up to 10)</label><p class="hint">Please take one of each below. Our printer checks every claim from the photos.</p>
      ${slots.map(([k, t]) => { const got = S.photos.filter(p => p.slot === k); return `<div class="slot${got.length ? ' ok' : ''}"><span>${got.length ? '✓ ' : ''}${t}</span><label class="btn small ghost">${got.length ? 'Add another' : 'Add photo'}<input type="file" class="sr" accept="image/*" data-slot="${k}"></label></div>`; }).join('')}
      <div class="slot"><span>Anything else (optional)</span><label class="btn small ghost">Add photo<input type="file" class="sr" accept="image/*" multiple data-slot="other"></label></div>
      <div class="thumbs">${S.photos.map((p, i) => `<span><img src="${p.url}" alt=""><button type="button" data-rm="${i}" aria-label="Remove photo">×</button></span>`).join('')}</div></div>
    <label class="radio"><input type="checkbox" id="ih" ${S.have ? 'checked' : ''}><div><b>I still have the items</b><span>Please keep them until this is sorted, in case the printer asks for them back.</span></div></label>` : ''}` : ''}
    <p class="hint" style="font-size:13px">Problems need reporting within ${C.issueDays || 7} days of delivery. Claims follow our printer’s check. Mistakes that were on a proof you approved aren’t covered.</p>
    <div class="mrow"><button class="btn ghost" type="button" id="ix">Cancel</button><button class="btn green" type="button" id="is" ${S.kind ? '' : 'disabled'}>Send report</button></div></div>`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { keep(); S.kind = b.dataset.k; draw(); });
    box.querySelectorAll('[data-slot]').forEach(inp => inp.onchange = async () => {
      keep(); const files = [...inp.files]; if (!files.length) return;
      if (S.photos.length + files.length > 10) { toast('Up to 10 photos please'); return; }
      for (const f of files) {
        toast('Uploading photo…');
        const r = await SHOP_SERVER.issuePhoto(token, f);
        if (!r.ok) { toast(r.error || 'That photo didn’t upload'); continue; }
        S.photos.push({ id: r.id, slot: inp.dataset.slot, url: URL.createObjectURL(f) });
      }
      draw();
    });
    box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { keep(); S.photos.splice(+b.dataset.rm, 1); draw(); });
    $('#ix', box).onclick = () => box.remove();
    $('#is', box).onclick = async () => {
      keep();
      for (const [k, t] of issueSlots(S.kind)) if (!S.photos.some(p => p.slot === k)) { toast('Please add a photo of ' + t.toLowerCase()); return; }
      if (issueSlots(S.kind).length && S.photos.length < 2) { toast('Please add at least 2 photos'); return; }
      if ((S.note || '').length < 15) { toast('Please describe the problem in a sentence or two'); return; }
      if (S.kind !== 'late' && !S.have) { toast('Please tick to say you still have the items'); return; }
      const b = $('#is', box); b.disabled = true; b.textContent = 'Sending…';
      const r = await SHOP_SERVER.reportIssue({ k: token, line: l.id, kind: S.kind, qty: S.qty, note: S.note, still_have: S.have ? 1 : 0, photos: S.photos.map(p => ({ id: p.id, slot: p.slot })) });
      if (!r.ok) { b.disabled = false; b.textContent = 'Send report'; toast(r.error || 'Something went wrong'); return; }
      box.querySelector('.mbox').innerHTML = '<h2>Thanks, we’ve got it</h2><p>We’ll check your photos with our printer and come back to you, usually within 1–2 working days. Please keep the items until it’s sorted.</p><div class="mrow"><button class="btn green" type="button" id="idone">Done</button></div>';
      $('#idone', box).onclick = () => { box.remove(); viewServerOrder(token); };
    };
  };
  const keep = () => { const q = $('#iq', box), n = $('#in', box), h = $('#ih', box); if (q) S.qty = +q.value || 0; if (n) S.note = n.value.trim(); if (h) S.have = h.checked; };
  document.body.appendChild(box); draw();
}
function viewHelp(k) {
  const H = {
    delivery: ['Delivery', '<p>UK mainland delivery is free on every order. Pick your arrival date on each product: the date depends on your artwork being approved by the time shown.</p><p>If your order is made in more than one place, it can come in more than one parcel, and your basket shows when each one arrives.</p><p>For now we deliver to mainland UK only, so we can’t send to Northern Ireland, the Highlands and Islands, the Isle of Man, the Channel Islands or the Isles of Scilly.</p>'],
    artwork: ['Artwork guide', '<ul><li>PDF is best. JPG and PNG work if they’re 300 dpi at the printed size.</li><li>Add 3 mm bleed on every edge. Keep text at least 3 mm inside the trim.</li><li>Use CMYK colours where you can.</li><li>Outline your fonts or embed them in the PDF.</li><li>Your file is checked as soon as you upload it, with a free spelling and grammar check. The check is done automatically: it’s very good, but not perfect, so please read your proof carefully.</li><li>Nothing is printed until you approve your proof.</li></ul>'],
    terms: ['Terms', '<p class="note">Draft: SMR to confirm the final wording (returns, reprints, cancellations) before launch.</p><p>Nothing is printed until you approve your proof. You’re responsible for checking spelling, numbers, sizes and colours on the proof. Colours can vary slightly between screens and print.</p><h3>If something’s wrong</h3><p>Please report it from your order page within ' + (C.issueDays || 7) + ' days of delivery, with photos of the whole item and a close-up of the problem (and of the parcel and its label if it was damaged in delivery). Please keep the items until it’s sorted.</p><p>Every claim is checked by our printer, and reprints or refunds follow their decision. Mistakes that were on a proof you approved aren’t covered, and nor are small colour differences between screens and print.</p>'],
    problems: ['Something wrong with your order?', '<p>Sorry about that. Open your order from the link in your confirmation email and tap <b>Report a problem</b> next to the item.</p><ul><li>Report within ' + (C.issueDays || 7) + ' days of delivery.</li><li>Add photos of the whole item and a close-up of the problem. If the parcel was damaged, add the parcel and its label too.</li><li>Keep the items until we’ve sorted it.</li></ul><p>We send everything to our printer to check and usually come back to you within 1–2 working days.</p>']
  }[k] || null;
  if (k === 'templates') { viewTemplates(); return; }
  if (k === 'contact') { app.innerHTML = `<div class="panel" style="max-width:760px;margin:0 auto"><h1 class="center">Contact us</h1>${contactHTML()}</div>`; return; }
  if (!H) { app.innerHTML = `<div class="center"><h1>Help</h1><p class="lede">Quick answers, or get in touch and a real person will help.</p></div><div class="helpi">${HELP_LINKS.map(([h, t, s]) => `<a href="${h}"><b>${t}</b><span>${s}</span></a>`).join('')}</div><div class="panel" style="max-width:760px;margin:18px auto 0"><h2>Talk to us</h2>${contactHTML()}</div>`; return; }
  app.innerHTML = `<div class="panel" style="max-width:760px;margin:0 auto"><h1 class="center">${H[0]}</h1>${H[1]}</div>`;
}
const WA_URL = askHref('Question about printing', '');
const HELP_LINKS = [['#/help/delivery', 'Delivery', 'Free UK mainland delivery and how dates work'], ['#/help/artwork', 'Artwork guide', 'File types, bleed and getting your file print-ready'], ['#/help/templates', 'Templates', 'Artwork templates at the exact size, with bleed'], ['#/help/problems', 'Report a problem', 'Something wrong with an order you’ve received'], ['#/account', 'My orders and quotes', 'Find an order or a saved quote'], ['#/help/terms', 'Terms', 'Proofs, reprints and refunds']];
function contactHTML() {
  return `<ul class="contact">${CT.wa ? `<li><a href="https://wa.me/${CT.wa}" target="_blank" rel="noopener"><b>WhatsApp</b><span>${CT.waShow}</span></a></li>` : ''}${CT.phone ? `<li><a href="tel:${CT.tel}"><b>Call</b><span>${CT.phoneShow}</span></a></li>` : ''}<li><a href="${mailTo('Question about printing')}"><b>Email</b><span>${CT.email}</span></a></li></ul>`;
}
async function viewTemplates() {
  await loadTpl(); const ix = INDEX, T = TPL || {};
  const L = ix.shown.filter(p => T[p.id] && !T[p.id]._logo).sort((a, b) => a.name.localeCompare(b.name));
  app.innerHTML = `<div class="center"><h1>Templates</h1><p class="lede">Each product page has its artwork template at the exact size, with bleed and safe area marked. Pick your product, choose your size, then download the template under “Your artwork”.</p></div>
  ${L.length ? `<div class="also-g">${L.map(p => `<a href="#/p/${p.id}"><img ${pimg(p, 120)} alt="" width="64" height="64" loading="lazy"><span><b>${esc(p.name)}</b><small>${esc(p.cat)}</small></span></a>`).join('')}</div>` : ''}
  <p class="center" style="margin-top:18px">Can’t see your product? <a href="${askHref('Artwork template', 'Hi SMR, please can you send me the artwork template for: ')}" target="_blank" rel="noopener">${CT.wa ? 'Message us on WhatsApp' : 'Email us'}</a> and we’ll send you the right template.</p>`;
}
/* ---------- My account: no passwords. Orders and saved quotes found by email (we send a private sign-in link),
   or straight from the order and quote links this device has already opened. ---------- */
const ORDER_STAGE = { art: 'We need your artwork', proof: 'Proof on its way', design: 'Being designed', to_place: 'Going to print', placed: 'Being printed', printing: 'Being printed', dispatched: 'On its way', delivered: 'Delivered', issue: 'Problem being looked at', cancelled: 'Cancelled' };
function rememberMine(kind, item) { const k = kind === 'q' ? 'myquotes' : 'myorders', L = store.get(k, []).filter(x => x.id !== item.id); L.unshift({ ...item, seen: Date.now() }); store.set(k, L.slice(0, 30)); }
const fday = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
async function viewAccount(k) {
  const S = window.SHOP_SERVER;
  if (k && S && S.acctOpen) {
    app.innerHTML = '<div class="empty"><h1>Signing you in…</h1></div>';
    const r = await S.acctOpen(k).catch(() => ({ ok: false }));
    if (!r.ok) { app.innerHTML = `<div class="empty"><h1>That sign-in link has expired</h1><p>Each link works once, for 30 minutes. Please ask for a new one.</p><a class="btn" href="#/account">Get a new link</a></div>`; return; }
    history.replaceState(null, '', '#/account'); toast('You’re signed in');
  }
  let A = null;
  if (S && S.account) { app.innerHTML = '<div class="empty"><h1>My account</h1><p>Loading…</p></div>'; A = await S.account().catch(() => null); if (!A || !A.ok || !A.signedIn) A = null; }
  if (S) acctKeep(A);
  const devO = store.get('myorders', []), devQ = store.get('myquotes', []);
  const prevO = !S ? store.get('orders', []).map(o => ({ id: o.no, no: o.no, at: Date.parse(o.at) || 0, total: null, stage: 'Test order (preview)', items: o.lines.map(l => l.name) })) : [];
  const prevQ = !S ? Object.entries(store.get('quotes', {})).map(([id, q]) => ({ id, at: q.at, until: q.until, total: null, items: q.lines.map(l => l.name) })) : [];
  const more = it => it && it.length ? ' · ' + esc(it.slice(0, 2).join(', ')) + (it.length > 2 ? ' and ' + (it.length - 2) + ' more' : '') : '';
  const oRow = (o, i) => `<div class="arow"><a href="#/order/${esc(o.token || o.id)}"><b>Order ${esc(o.no || '')}</b><small>${o.at ? fday(o.at) : ''}${more(o.items)}</small></a><span class="ar-r">${o.total != null ? `<b>${money(o.total / 100)}</b>` : ''}<small>${esc(o.stage || '')}</small>${o.lines && o.lines.length ? `<button type="button" class="linkb" data-again="${i}">Order again</button>` : ''}</span></div>`;
  const qRow = q => `<a class="arow" href="#/quote/${esc(q.token || q.id)}"><span><b>Saved quote</b><small>${q.at ? fday(q.at) : ''}${more(q.items)}</small></span><span class="ar-r">${q.total != null ? `<b>${money(q.total / 100)}</b>` : ''}<small>${q.until ? (q.until > Date.now() ? 'Prices held until ' + fday(q.until) : 'Expired') : ''}</small></span></a>`;
  const list = (title, rows, empty) => `<section class="acard"><h2>${title}</h2>${rows.length ? rows.join('') : `<p class="hint">${empty}</p>`}</section>`;
  const fld = (id, label, v, type = 'text', ac = '') => `<div class="field"><label for="ap-${id}">${label}</label><input id="ap-${id}" type="${type}" ${ac ? `autocomplete="${ac}"` : ''} value="${esc(v || '')}"></div>`;
  let body;
  if (A) {
    const bk = A.basket && A.basket.length && A.basket_at ? `<section class="acard"><h2>Your saved basket</h2><p>${A.basket.length} item${A.basket.length === 1 ? '' : 's'}, saved ${fday(A.basket_at)}. Artwork you added stays on the device you added it on.</p><button type="button" class="btn small ghost" id="a-bk">Use this basket here</button></section>` : '';
    body = `<p class="center lede">Signed in as <b>${esc(A.email)}</b>. <button type="button" class="linkb" id="a-out">Sign out</button></p>
    ${list('My orders', A.orders.map(oRow), 'No orders yet. Orders you place with this email address show here, including any you placed as a guest.')}
    ${list('My saved quotes', A.quotes.map(qRow), 'No saved quotes for this email address.')}${bk}
    <section class="acard"><h2>Your details</h2><p class="hint" style="margin:0 0 10px">Filled in for you at checkout.</p><div class="grid2">${fld('first', 'First name', A.first, 'text', 'given-name')}${fld('last', 'Last name', A.last, 'text', 'family-name')}</div>${fld('company', 'Business name', A.company, 'text', 'organization')}${fld('phone', 'Mobile number', A.phone, 'tel', 'tel')}
      <h3 style="margin-top:14px">Delivery addresses</h3><div id="a-addr">${(A.addresses || []).map((a, i) => `<div class="aaddr"><span>${esc([a.name, a.line1, a.line2, a.town, a.postcode].filter(Boolean).join(', '))}</span><button type="button" class="linkb" data-rmaddr="${i}">Remove</button></div>`).join('') || '<p class="hint">No saved addresses yet. Addresses you use at checkout are saved here.</p>'}</div>
      <details class="aadd"><summary>Add an address</summary>${fld('aname', 'Name for delivery', '', 'text', 'name')}${fld('aline1', 'Address line 1', '', 'text', 'address-line1')}${fld('aline2', 'Address line 2 (optional)', '', 'text', 'address-line2')}<div class="grid2">${fld('atown', 'Town or city', '', 'text', 'address-level2')}${fld('apc', 'Postcode', '', 'text', 'postal-code')}</div></details>
      <button type="button" class="btn green" id="a-save" style="margin-top:12px">Save my details</button></section>`;
  } else {
    const dO = S ? devO.map(o => ({ token: o.id, no: o.no, at: o.at })) : prevO, dQ = S ? devQ.map(q => ({ token: q.id, at: q.at, until: q.until, total: q.total })) : prevQ;
    body = `<section class="acard asign"><h2>Sign in or create an account</h2><p>Enter your email address and we’ll email you a private sign-in link. There’s no password. Orders you’ve placed as a guest with the same email are added to your account.</p>
      <form id="a-form" novalidate><label for="a-email">Email address</label><div class="a-in"><input id="a-email" type="email" autocomplete="email" inputmode="email" enterkeyhint="send" required placeholder="you@yourbusiness.co.uk"><button class="btn green" type="submit" id="a-go">Email me a link</button></div></form>
      <div id="a-msg" role="status" aria-live="polite">${S ? '' : '<p class="note">Preview: sign-in works on the live shop. Nothing is emailed from this preview.</p>'}</div>
      <p class="hint">The link works once, for 30 minutes, and keeps you signed in on that device for 30 days.</p>
      <ul class="trust"><li>Your orders and saved quotes in one place</li><li>Your details and delivery addresses filled in at checkout</li><li>Your basket on your phone and your computer</li><li>Order again in a couple of taps</li></ul></section>
      ${dO.length || dQ.length ? `<h2 class="center" style="margin-top:26px">Opened on this device</h2>${dO.length ? list('Orders', dO.map(oRow), '') : ''}${dQ.length ? list('Saved quotes', dQ.map(qRow), '') : ''}` : ''}`;
  }
  app.innerHTML = `<div class="acct-pg"><div class="center"><h1>My account</h1></div>${body}
    <p class="center hint" style="margin-top:22px">Need a hand? ${CT.wa ? `<a href="https://wa.me/${CT.wa}" target="_blank" rel="noopener">WhatsApp ${CT.waShow}</a> or ` : 'Email '}<a href="${mailTo('My account')}">${CT.email}</a></p></div>`;
  if (A) {
    $('#a-out').onclick = async () => { await S.signout().catch(() => {}); acctKeep(null); toast('Signed out'); viewAccount(); };
    app.querySelectorAll('[data-again]').forEach(b => b.onclick = () => addSaved(A.orders[+b.dataset.again].lines, 'Added again. Prices are today’s. Please add your artwork'));
    const bkb = $('#a-bk'); if (bkb) bkb.onclick = () => { basket = A.basket.filter(l => l.entries && l.entries.length); saveBasket(); toast('Basket restored'); location.hash = '#/basket'; };
    let addr = (A.addresses || []).slice();
    app.querySelectorAll('[data-rmaddr]').forEach(b => b.onclick = () => { addr.splice(+b.dataset.rmaddr, 1); b.closest('.aaddr').remove(); });
    $('#a-save').onclick = async () => {
      const v = id => $('#ap-' + id).value.trim();
      if (v('aline1')) { if (!pcValid(v('apc'))) { toast('Please enter a UK postcode'); return; } addr.push({ name: v('aname'), line1: v('aline1'), line2: v('aline2'), town: v('atown'), postcode: fmtPC(v('apc')) }); }
      const r = await S.saveProfile({ first: v('first'), last: v('last'), company: v('company'), phone: v('phone'), addresses: addr }).catch(() => ({ ok: false }));
      if (r.ok && r.signedIn) { acctKeep(r); toast('Details saved'); viewAccount(); } else toast(r.error || 'That didn’t save. Please try again.');
    };
    return;
  }
  const f = $('#a-form'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault(); const em = $('#a-email').value.trim(), msg = $('#a-msg'), go = $('#a-go');
    if (!emailOK(em)) { msg.innerHTML = '<p class="note bad">Please check your email address.</p>'; $('#a-email').focus(); return; }
    if (!S || !S.signin) { msg.innerHTML = `<p class="note">Preview: on the live shop we’d now email a sign-in link to <b>${esc(em)}</b>.</p>`; return; }
    go.disabled = true; go.textContent = 'Sending…';
    const r = await S.signin(em, false).catch(() => ({ ok: false }));
    go.disabled = false; go.textContent = 'Email me a link';
    msg.innerHTML = r.ok ? `<p class="note ok">If we have orders, quotes or an account for <b>${esc(em)}</b>, a sign-in link is on its way. It can take a minute or two, so check your junk folder too. New here? <button type="button" class="linkb" id="a-new">Create an account with this email</button></p>` : `<p class="note bad">${esc(r.error || 'That didn’t send. Please try again, or ' + (CT.wa ? 'message us on WhatsApp.' : 'email us at ' + CT.email + '.'))}</p>`;
    const nb = $('#a-new'); if (nb) nb.onclick = () => acctCreate(em);
  };
}
/* account helpers: signed-in details kept on this device (cleared on sign out), the "create an account" prompts
   (basket/checkout, order confirmation, saving a quote: offered, never forced) and basket progress across devices */
const emailOK = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const acctMe = () => window.SHOP_SERVER ? store.get('acct', null) : null;
function acctKeep(A) { store.set('acct', A ? { email: A.email, first: A.first, last: A.last, company: A.company, phone: A.phone, addresses: A.addresses || [] } : null); }
async function acctCreate(email) {
  const S = window.SHOP_SERVER;
  if (!S || !S.signin) { toast('Preview: on the live shop we’d email a link to create the account'); return false; }
  const r = await S.signin(email, true).catch(() => ({ ok: false }));
  toast(r.ok ? 'Check your email: we’ve sent a link to finish your account' : (r.error || 'That didn’t send. Please try again.'));
  return r.ok;
}
function acctFill(f) {
  const A = acctMe(); if (!A || f.email) return;
  ['first', 'last', 'company', 'phone'].forEach(k => { if (!f[k] && A[k]) f[k] = A[k]; }); f.email = A.email;
  const a = (A.addresses || [])[0]; if (a && !f.dline1) { f.dname = a.name || [A.first, A.last].filter(Boolean).join(' '); f.dline1 = a.line1; f.dline2 = a.line2 || ''; f.dtown = a.town; f.dpostcode = a.postcode; }
}
function acctLine(f) {
  const A = acctMe();
  if (A) return `<p class="guest">Signed in as <b>${esc(A.email)}</b>. Your details are filled in from your account.</p>`;
  return `<p class="guest">No account needed: you can check out as a guest.</p>`;
}
function acctTick(f) {
  if (acctMe()) return '';
  return `<label class="radio acct-tick ${f.makeAcct ? 'on' : ''}"><input type="checkbox" id="mkacct" ${f.makeAcct ? 'checked' : ''}><div><b>Save your details for next time</b><span>We’ll email you a link to create your account with this email. No password, and you can still check out as a guest.</span></div></label>`;
}
function acctCard(email, where) {
  if (acctMe() || !email || !app) return;
  const t = where === 'order' ? ['Create your account to track this order and reorder', 'Your orders, saved quotes and details in one place. One tap and we’ll email a link to <b>' + esc(email) + '</b>. No password.'] : ['Save your details for next time', ''];
  const at = app.querySelector('.two') || app.lastElementChild; if (!at || app.querySelector('.acta')) return;
  at.insertAdjacentHTML('afterend', `<section class="acard acta"><div><h2>${t[0]}</h2><p>${t[1]}</p></div><button type="button" class="btn green" id="acta-go">Create my account</button></section>`);
  $('#acta-go').onclick = async e => { e.currentTarget.disabled = true; if (await acctCreate(email)) e.currentTarget.textContent = 'Link sent'; else e.currentTarget.disabled = false; };
}
function acctAddAddr(f) {   // signed in: a new delivery address used at checkout is kept on the account (up to 5)
  const A = acctMe(); if (!A || !window.SHOP_SERVER || !f.dline1) return;
  const L = (A.addresses || []).slice(), same = a => (a.line1 || '').toLowerCase() === f.dline1.toLowerCase() && (a.postcode || '').replace(/\s/g, '') === (f.dpostcode || '').toUpperCase().replace(/\s/g, '');
  if (L.some(same)) return;
  L.unshift({ name: f.dname || '', line1: f.dline1, line2: f.dline2 || '', town: f.dtown || '', postcode: f.dpostcode || '' });
  SHOP_SERVER.saveProfile({ addresses: L.slice(0, 5) }).then(r => { if (r && r.ok && r.signedIn) acctKeep(r); }).catch(() => {});
}
let acctBT = 0;
function acctPushBasket() {
  if (!acctMe() || !window.SHOP_SERVER || !SHOP_SERVER.saveBasket) return;
  clearTimeout(acctBT); acctBT = setTimeout(() => {
    const lines = JSON.parse(JSON.stringify(basket, (k, v) => k === 'art' || k === 'files' || (typeof v === 'string' && v.length > 4000) ? undefined : v));
    SHOP_SERVER.saveBasket(lines).catch(() => {});
  }, 1500);
}
/* ---------- header: menu (slides in from the left on phones, drops down on desktop) + category row ---------- */
const CAT_ICON = { 'Order of service': 'booklets-brochures' };
function buildNav(ix) {
  const CL = catList(ix), cimg = c => CAT_IMG[c] || CAT_ICON[c];
  const nav = $('#catnav');
  if (nav && !nav.dataset.done) { nav.dataset.done = 1; nav.innerHTML = `<div class="cn-l"><a href="#/products">All products</a>${CL.map(({ c }) => `<a href="#/products/${catSlug(c)}">${esc(c)}</a>`).join('')}</div>`; }
  const m = $('#menu'); if (!m || m.dataset.done) return; m.dataset.done = 1;
  m.innerHTML = `<div class="mn-h"><b>Menu</b><button type="button" class="tic" data-mclose aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
  <div class="mn-b"><h3>Products</h3><ul class="mn-cats"><li><a href="#/products"><span class="mn-i mn-all" aria-hidden="true"></span><span>All products <small>${ix.shown.length}</small></span></a></li>${CL.map(({ c, n }) => `<li><a href="#/products/${catSlug(c)}">${cimg(c) ? `<img src="img/cat-${cimg(c)}.webp?v=${window.SHOP_BUILD || 1}" alt="" width="40" height="40" loading="lazy" class="mn-i">` : '<span class="mn-i" aria-hidden="true"></span>'}<span>${esc(c)} <small>${n}</small></span></a></li>`).join('')}<li><a href="#/az"><span class="mn-i mn-az" aria-hidden="true">A–Z</span><span>Every product A–Z</span></a></li></ul>
  <div class="mn-side"><h3>Help</h3><ul class="mn-links"><li><a href="#/account">My account</a></li><li><a href="#/help/templates">Templates</a></li><li><a href="#/help/artwork">Artwork guide</a></li><li><a href="#/help/delivery">Delivery</a></li><li><a href="#/help">Help</a></li><li><a href="#/help/contact">Contact us</a></li></ul>
  <div class="mn-ct">${CT.wa ? `<a class="btn green" href="https://wa.me/${CT.wa}" target="_blank" rel="noopener">WhatsApp ${CT.waShow}</a>` : `<a class="btn green" href="${mailTo('Question about printing')}">Email us</a>`}<a href="${mailTo('Question about printing')}">${CT.email}</a></div></div></div>`;
}
(function menu() {
  const wrap = $('#menu-wrap'), m = $('#menu'), btn = $('#menu-btn'); if (!wrap) return;
  let last = null;
  const triggers = () => document.querySelectorAll('#menu-btn,[data-menu]');
  const open = async from => { last = from || btn; await index().then(buildNav).catch(() => {}); wrap.hidden = false; document.body.classList.add('menu-open'); requestAnimationFrame(() => wrap.classList.add('on')); triggers().forEach(b => b.setAttribute('aria-expanded', 'true')); m.focus({ preventScroll: true }); };
  const close = () => { if (wrap.hidden) return; wrap.classList.remove('on'); document.body.classList.remove('menu-open'); triggers().forEach(b => b.setAttribute('aria-expanded', 'false')); setTimeout(() => { if (!wrap.classList.contains('on')) wrap.hidden = true; }, 260); last && last.focus && last.focus({ preventScroll: true }); };
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#menu-btn,[data-menu]'); if (t) { e.preventDefault(); wrap.hidden ? open(t) : close(); return; } if (e.target.closest && (e.target.closest('[data-mclose]') || (e.target.closest('#menu a') ))) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('hashchange', close);
  // swipe left to close on phones
  let sx = null; m.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); m.addEventListener('touchend', e => { if (sx != null && e.changedTouches[0].clientX - sx < -60) close(); sx = null; }, { passive: true });
  index().then(buildNav).catch(() => {});
})();
/* highlight the current place in the header */
function markNav() {
  const h = location.hash || '#/';
  document.querySelectorAll('#catnav .cn-l a, #menu .mn-cats a').forEach(a => a.classList.toggle('on', h === a.getAttribute('href')));
  const ac = $('.top .acct'); if (ac) ac.classList.toggle('on', /^#\/account/.test(h));
}
addEventListener('hashchange', markNav);
/* ---------------- header search (every page) ---------------- */
(function () {
  const f = $('#hsearch'), i = $('#hq'), box = $('#hres'); if (!f) return;
  let t = 0;
  const close = () => { box.hidden = true; i.setAttribute('aria-expanded', 'false'); };
  async function run() {
    const q = i.value; if (q.trim().length < 2) { close(); return; }
    const ix = await index(); const L = search(ix, q).slice(0, 8);
    box.innerHTML = L.length ? L.map(x => `<a role="option" class="hr" href="${resultHref(x.p, q, x.r)}"><img ${pimg(x.p, 120)} alt="" width="48" height="48"><span><b>${esc(x.p.name)}</b><small>${esc(x.p.cat)} · from ${money(sell(x.p.from))}</small></span></a>`).join('') + `<a class="hr all" href="#/search/${encodeURIComponent(q)}">See all results for “${esc(q)}”</a>`
      : `<div class="hr none">No products match “${esc(q)}”. <a href="#/az">See everything A–Z</a></div>`;
    box.hidden = false; i.setAttribute('aria-expanded', 'true'); fillThumbs(box);
  }
  i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 80); });
  i.addEventListener('focus', () => { if (i.value.trim().length > 1) run(); });
  f.addEventListener('submit', e => { e.preventDefault(); const q = i.value.trim(); if (!q) return; const first = box.querySelector('a.hr:not(.all)'); location.hash = '#/search/' + encodeURIComponent(q); close(); i.blur(); });
  box.addEventListener('click', e => { if (e.target.closest('a')) { close(); i.blur(); } });
  document.addEventListener('click', e => { if (!f.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('hashchange', close);   // QA 30 Nov: results never stay open over the next page
})();
/* ---------------- router ---------------- */
addEventListener('hashchange', () => document.querySelectorAll('.modal').forEach(m => m.remove()));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = document.querySelector('.modal'); m && m.remove(); } });
async function routeTo() {
  try { await Promise.all([document.fonts.load('700 40px Poppins'), document.fonts.load('500 20px Poppins'), document.fonts.load('600 20px Manrope')]); } catch (e) { }
  const h = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  try {
    await index();
    if (!h[0]) await viewHome();
    else if (h[0] === 'az') viewAZ();
    else if (h[0] === 'products') await viewProducts(h[1]);
    else if (h[0] === 'p') { const [pid, qs] = (h[1] || '').split('?'); await viewProduct(pid, qs ? new URLSearchParams(qs).get('q') || '' : ''); }
    else if (h[0] === 'search') await viewProducts('', decodeURIComponent(h[1] || ''));
    else if (h[0] === 'basket') viewBasket();
    else if (h[0] === 'checkout') viewCheckout(h[1]);
    else if (h[0] === 'order') viewOrder(h[1]);
    else if (h[0] === 'help') viewHelp(h[1]);
    else if (h[0] === 'quote') await viewQuote(h[1]);
    else if (h[0] === 'account') await viewAccount(h[1]);
    else await viewHome();
  } catch (e) { console.error(e); app.innerHTML = `<div class="empty"><h1>${h[0] === 'p' ? 'This product didn’t load' : 'This page didn’t load'}</h1><p>It’s usually a weak signal. Tap to try again.</p><button class="btn green" type="button" id="retry">Try again</button> <a class="btn ghost" href="#/products">All products</a></div>`; $('#retry').onclick = async () => { INDEX = null; for (const k in PROD) delete PROD[k]; for (const k in BUNDLES) delete BUNDLES[k]; try { await index(true); } catch (x) { } routeTo(); }; }
  const h1 = app.querySelector('h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  markNav();
}
window.addEventListener('hashchange', routeTo);
new MutationObserver(() => { if (app.querySelector('img[data-thumb]')) fillThumbs(); }).observe(app, { childList: true, subtree: true });
// lines saved without entries can't be priced: drop them
basket = basket.filter(l => l.entries && l.entries.length);
badge(); routeTo();
// read-only hooks for the automated checks
window.__shopTest = { when, index, product, sizeMM, lineFee, C, search };
})();
// Keep taps on in-page links inside the page. Some app viewers (the Claude phone app) treat a tapped
// #link as leaving the page and show "content unavailable"; changing the hash in code avoids that.
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  const h = a.getAttribute('href'); if (!h || h === '#') return;
  if (/^#az-/.test(h)) return; // letter jumps scroll themselves
  e.preventDefault(); if (location.hash !== h) location.hash = h; else routeTo();
}, true);

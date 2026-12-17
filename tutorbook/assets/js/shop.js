/* TutorBook public shop: catalogue, product pages, basket (drawer + page), embedded checkout,
   paid consultation booking and the confirmation page. Talks to the store only through
   DB.all/get/settings and DB.call(action) as set out in SHOP-SPEC.md. */
(function () {
  'use strict';
  const { $, $$, esc, icon, money, field, formData, toast, route, go, fmtDate, fmtTime, isoDay, gcalLink, waLink, hydrate, RM } = TB;
  const B = window.BRAND || { contact: {} };

  /* ---------------- Constants ---------------- */
  const CATS = [
    { id: 'guides', label: 'TutorBook guides' },
    { id: 'books', label: 'Revision books' },
    { id: 'calculators', label: 'Calculators' },
    { id: 'equipment', label: 'Maths equipment' },
    { id: 'kit', label: 'TutorBook kit' },
    { id: 'personalised', label: 'Personalised' },
    { id: 'bundles', label: 'Bundles' },
    { id: 'online', label: 'Online services' },
    { id: 'downloads', label: 'Downloads' },
    { id: 'vouchers', label: 'Gift vouchers' },
  ];
  CATS.forEach((c) => { CATS[c.id] = c.label; });
  const catLabel = (id) => CATS[id] || 'Shop';
  const EXAMPLE = '';
  const DEMO_NOTE = 'Test checkout. No money is taken.';
  const PAY_LOGOS = ['cards', 'applepay', 'googlepay', 'paypal', 'klarna', 'clearpay', 'dd', 'bank'];
  const PAY_ALT = { cards: 'Visa, Mastercard and Amex', applepay: 'Apple Pay', googlepay: 'Google Pay', paypal: 'PayPal', klarna: 'Klarna', clearpay: 'Clearpay', dd: 'Direct Debit', bank: 'Pay by bank' };
  const YEARS = (window.Site && Site.YEARS) || ['Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'];
  const SUBJECTS = ((window.Site && Site.SUBJECTS) || ['Maths', 'English', 'Science']).concat(['More than one', 'Not sure yet']);

  const settings = () => (DB.settings && DB.settings()) || {};
  const delivery = () => Object.assign({ collect: 0, post: 295, freeOver: 4000 }, (settings().shop || {}).delivery || {});
  const bookingCfg = () => settings().booking || null;
  const moveHours = () => { const b = bookingCfg(); return b && b.cancelHours != null ? b.cancelHours : 24; };
  const me = () => { try { return DB.me && DB.me(); } catch (e) { return null; } };

  /* ---------------- Catalogue helpers ---------------- */
  const catIndex = (id) => { const i = CATS.findIndex((c) => c.id === id); return i < 0 ? 99 : i; };
  const products = () => DB.where('products', (p) => p.active !== false && p.cat).sort((a, b) => catIndex(a.cat) - catIndex(b.cat) || (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(b.name));
  const prod = (id) => DB.get('products', id);
  const services = () => DB.where('services', (s) => s.active !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const isSoon = (p) => /coming soon/i.test(p.badge || '') || p.stock === 0;
  const isPhysical = (p) => p && (p.kind === 'physical' || p.fulfil === 'stock' || p.fulfil === 'made');
  const hasText = (p) => (p.options || []).some((o) => o.type === 'text');
  const optVals = (o) => (o.values || []).map((v) => (Array.isArray(v) ? v : [v, v]));
  function defaultOpts(p) { const o = {}; (p.options || []).forEach((x) => { if (x.type === 'text') o[x.key] = ''; else { const v = optVals(x)[0]; if (v) o[x.key] = String(v[0]); } }); return o; }
  function unitPrice(p, opts = {}) {
    const L = window.TBShopLogic;
    if (L && typeof L.unitPrice === 'function') { try { const v = L.unitPrice(p, opts); if (Number.isFinite(v)) return v; } catch (e) {} }
    if (p.kind === 'voucher') { const o = (p.options || []).find((x) => x.type !== 'text' && optVals(x).every((v) => !isNaN(+v[0]))); if (o && opts[o.key] && !isNaN(+opts[o.key])) return +opts[o.key]; }
    return p.price;
  }
  function fromPrice(p) {
    if (p.kind !== 'voucher') return null;
    const o = (p.options || []).find((x) => x.type !== 'text' && optVals(x).every((v) => !isNaN(+v[0])));
    return o ? Math.min(...optVals(o).map((v) => +v[0])) : null;
  }
  function optText(p, opts) {
    if (!p || !opts) return '';
    return (p.options || []).map((o) => {
      const v = opts[o.key]; if (v == null || v === '') return '';
      if (o.type === 'text') return `${o.label}: "${v}"`;
      const m = optVals(o).find((x) => String(x[0]) === String(v));
      return m ? (o.type === 'swatch' ? m[1] : m[1]) : v;
    }).filter(Boolean).join(' · ');
  }
  const imgsOf = (p) => [p.img, ...(p.imgs || [])].filter((x, i, a) => x && a.indexOf(x) === i);

  /* Square frames on paper. Upright book and calculator shots sit inside the frame on white. */
  function fitImg(img) { if (!img.naturalWidth) return; const r = img.naturalWidth / img.naturalHeight; img.classList.toggle('fit', r < 0.92 || r > 1.08); img.classList.add('ok'); }
  document.addEventListener('load', (e) => { const t = e.target; if (t && t.classList && t.classList.contains('sp-pic')) fitImg(t); }, true);
  document.addEventListener('error', (e) => { const t = e.target; if (t && t.classList && t.classList.contains('sp-pic')) { t.classList.add('ok', 'broken'); t.removeAttribute('src'); } }, true);
  // Pictures can finish loading before the page is attached, where the document listener above can't hear them: listen on each one too.
  // Sticky shop bars sit right under the header while it shows, and at the very top once it has scrolled away (no see-through gap).
  { let tk = 0; const setTop = () => { tk = 0; const h = document.getElementById('hdr'); const b = h ? Math.max(0, Math.round(h.getBoundingClientRect().bottom)) : 0; document.documentElement.style.setProperty('--stTop', b + 'px'); };
    addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(setTop); }, { passive: true }); addEventListener('resize', setTop); addEventListener('tb:route', () => setTimeout(setTop, 60)); setTimeout(setTop, 300); }
  const fitAll = (root) => $$('img.sp-pic', root).forEach((i) => { if (i.complete && i.naturalWidth) fitImg(i); else if (!i.dataset.w) { i.dataset.w = 1; i.addEventListener('load', () => fitImg(i), { once: true }); } });

  /* ---------------- Basket store ---------------- */
  const KEY = 'tb.basket';
  const sortObj = (o) => Object.keys(o || {}).sort().reduce((a, k) => { if (o[k] !== '' && o[k] != null) a[k] = String(o[k]); return a; }, {});
  const sameOpts = (a, b) => JSON.stringify(sortObj(a)) === JSON.stringify(sortObj(b));
  function basket() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => x && x.id && x.qty > 0) : []; } catch (e) { return []; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} document.dispatchEvent(new CustomEvent('tb:basket', { detail: { count: count(v) } })); }
  function count(v) { return (v || basket()).reduce((a, i) => a + (+i.qty || 0), 0); }
  const maxQty = (p) => (typeof p.stock === 'number' && p.stock > 0 ? Math.min(p.stock, 20) : 20);
  function add(id, qty = 1, opts) {
    const p = prod(id); if (!p || isSoon(p)) return false;
    const o = sortObj(opts || defaultOpts(p));
    const v = basket(); const ex = v.find((x) => x.id === id && sameOpts(x.opts, o));
    if (ex) ex.qty = Math.min(maxQty(p), ex.qty + qty); else v.push({ id, qty: Math.min(maxQty(p), qty), opts: o });
    save(v); return true;
  }
  function setQty(i, q) { const v = basket(); if (!v[i]) return; const p = prod(v[i].id); v[i].qty = Math.max(0, Math.min(p ? maxQty(p) : 20, q)); save(v.filter((x) => x.qty > 0)); }
  function removeAt(i) { const v = basket(); v.splice(i, 1); save(v); }
  function clear() { save([]); }
  window.addEventListener('storage', (e) => { if (e.key === KEY) document.dispatchEvent(new CustomEvent('tb:basket', { detail: { count: count() } })); });
  const resolved = () => basket().map((it, i) => { const p = prod(it.id); return p ? { ...it, i, p, unit: unitPrice(p, it.opts), total: unitPrice(p, it.opts) * it.qty } : null; }).filter(Boolean);
  const subtotalOf = (rows) => rows.reduce((a, r) => a + r.total, 0);

  /* ---------------- Shared page blocks (same look as site.js) ---------------- */
  function head(title, lead, { crumbs = [], tone = 'purple', ctas = '', compact = false } = {}) {
    return `<section class="sec sec-${tone} ruled sp-head${compact ? ' sp-head-c' : ''}"><div class="wrap center" style="max-width:900px">
      ${crumbs.length ? `<nav class="small sp-crumbs" aria-label="Breadcrumb"><a class="link" href="#/">Home</a>${crumbs.map(([h, t]) => ` <span aria-hidden="true">/</span> ${h ? `<a class="link" href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}`).join('')}</nav>` : ''}
      <h1 class="split">${title}</h1>${lead ? `<p class="lead" data-reveal>${lead}</p>` : ''}${ctas ? `<div class="hero-ctas" data-reveal>${ctas}</div>` : ''}</div></section>`;
  }
  const explore = (items) => `<section class="sec sec-tight sec-paper2"><div class="wrap center"><h2 style="font-size:clamp(26px,3vw,36px)">Keep exploring</h2><div class="chips" style="margin-top:18px" data-stagger>${items.map(([h, t]) => `<a class="chip" href="${h}" data-reveal>${t}${icon('arrow')}</a>`).join('')}</div></div></section>`;
  const priceHtml = (p, val) => `${money(val)}${p.compareAt && p.compareAt > val ? ` <s class="sp-was"><span class="sr">was </span>${money(p.compareAt)}</s>` : ''}`;
  const emptyBlock = (text, action = '') => `<div class="sp-empty" data-reveal>${icon('bag')}<p>${text}</p>${action}</div>`;

  function card(p, i = 0) {
    const soon = isSoon(p), from = fromPrice(p);
    const btn = soon ? `<a class="btn btn-xs btn-ghost" href="#/shop/p/${esc(p.id)}">${icon('bell')}Tell me</a>`
      : hasText(p) ? `<a class="btn btn-xs" href="#/shop/p/${esc(p.id)}" aria-label="Choose options for ${esc(p.name)}">${p.cat === 'personalised' ? 'Personalise' : 'Choose'}</a>`
      : `<button class="btn btn-xs" type="button" data-spadd="${esc(p.id)}" aria-label="Add ${esc(p.name)} to basket">${icon('plus')}Add</button>`;
    return `<article class="sp-card${soon ? ' is-soon' : ''}" data-reveal style="--i:${i % 4}">
      ${p.badge ? `<span class="sp-rib${soon ? ' soon' : ''}">${esc(p.badge)}</span>` : ''}
      <div class="sp-img"><img class="sp-pic" src="${esc(p.img || '')}" alt="" loading="lazy" decoding="async"></div>
      <div class="sp-body">${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ''}<h3><a href="#/shop/p/${esc(p.id)}">${esc(p.name)}</a></h3>
      <div class="sp-buy"><span class="sp-price">${from != null ? `<small>from</small> ${money(from)}` : priceHtml(p, p.price)}</span>${btn}</div></div></article>`;
  }
  const grid = (list) => `<div class="st-grid st-grid-4">${list.map(stCard).join('')}</div>`;

  /* ---------------- Header basket button + drawer ---------------- */
  function hdrBtn() {
    const cta = $('.hdr-cta'); if (!cta) return null;
    let b = $('#sbHdr', cta);
    if (!b) {
      b = document.createElement('a'); b.id = 'sbHdr'; b.className = 'sb-hbtn'; b.href = '#/basket';
      b.innerHTML = `<span class="sb-ic">${icon('bag')}<b class="sb-n" aria-hidden="true"></b></span><span class="sb-t">Basket</span>`;
      const bur = $('#burger', cta); cta.insertBefore(b, bur || null);
      b.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); if (TB.current && TB.current.path === '/basket') return; openBasket(); });
    }
    return b;
  }
  function syncCount(bump) {
    const b = hdrBtn(); if (!b) return;
    const n = count(), el = $('.sb-n', b);
    el.textContent = n > 99 ? '99+' : n; b.classList.toggle('has', n > 0);
    b.setAttribute('aria-label', n ? `Basket, ${n} item${n === 1 ? '' : 's'}` : 'Basket, empty');
    if (bump && !RM.matches) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  document.addEventListener('tb:route', () => { syncCount(); destroyStripe(); closeBasket(true); });
  document.addEventListener('tb:basket', () => { syncCount(true); if (drawer && drawer.classList.contains('open')) drawBasket(); });

  let drawer = null, lastFocus = null;
  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('div'); drawer.className = 'sb-wrap'; drawer.hidden = true;
    drawer.innerHTML = `<div class="sb-bg" data-sbclose></div><aside class="sb-drawer" role="dialog" aria-modal="true" aria-labelledby="sbTitle" tabindex="-1">
      <div class="sb-head"><h2 id="sbTitle">Your basket</h2><button class="icon-btn" type="button" data-sbclose aria-label="Close basket">${icon('close')}</button></div>
      <div class="sb-body" id="sbBody"></div><div class="sb-foot" id="sbFoot"></div></aside>`;
    document.body.appendChild(drawer);
    drawer.addEventListener('click', (e) => {
      if (e.target.closest('[data-sbclose]')) { closeBasket(); return; }
      if (e.target.closest('a[href^="#/"]')) { closeBasket(true); return; }
      const q = e.target.closest('[data-q]'); if (q) { const v = basket()[+q.dataset.q]; if (v) setQty(+q.dataset.q, v.qty + +q.dataset.d); return; }
      const r = e.target.closest('[data-rm]'); if (r) { removeAt(+r.dataset.rm); }
    });
    drawer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeBasket(); }
      if (e.key === 'Tab') {
        const f = $$('a[href],button:not([disabled]),input,select,textarea', $('.sb-drawer', drawer)).filter((x) => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    return drawer;
  }
  function lineRow(r, { big = false } = {}) {
    const ot = optText(r.p, r.opts);
    return `<li class="sb-line${big ? ' big' : ''}">
      <a class="sb-thumb" href="#/shop/p/${esc(r.p.id)}" tabindex="-1" aria-hidden="true"><img class="sp-pic" src="${esc(r.p.img || '')}" alt=""></a>
      <div class="sb-info"><a class="sb-name" href="#/shop/p/${esc(r.p.id)}">${esc(r.p.name)}</a>${ot ? `<span class="sb-opts">${esc(ot)}</span>` : ''}
        ${r.p.fulfil === 'made' ? `<span class="sb-opts">Made to order, ready in ${r.p.leadDays || 5} working days</span>` : ''}
        <div class="sb-qty"><div class="sp-step" role="group" aria-label="Quantity for ${esc(r.p.name)}"><button type="button" data-q="${r.i}" data-d="-1" aria-label="One fewer">${icon('minus')}</button><output aria-live="polite">${r.qty}</output><button type="button" data-q="${r.i}" data-d="1" aria-label="One more" ${r.qty >= maxQty(r.p) ? 'disabled' : ''}>${icon('plus')}</button></div>
        <button type="button" class="sb-rm" data-rm="${r.i}">Remove<span class="sr"> ${esc(r.p.name)}</span></button></div></div>
      <b class="sb-price">${money(r.total)}</b></li>`;
  }
  function postHint(rows) {
    const d = delivery(); if (!rows.some((r) => isPhysical(r.p))) return 'Nothing to post. Digital items are emailed and marking is booked online.';
    const sub = subtotalOf(rows);
    if (d.freeOver && sub >= d.freeOver) return 'Free postage on this order, or collect at the centre.';
    return `Collect at the centre for free, or post for ${money(d.post)}${d.freeOver ? `. Free postage over ${money(d.freeOver, { whole: true })}` : ''}.`;
  }
  function drawBasket() {
    const rows = resolved(), body = $('#sbBody', drawer), foot = $('#sbFoot', drawer);
    if (!rows.length) {
      body.innerHTML = emptyBlock('Your basket is empty.', `<a class="btn btn-sm" href="#/shop">Browse the shop${icon('arrow')}</a>`);
      foot.innerHTML = ''; return;
    }
    body.innerHTML = `<ul class="sb-lines">${rows.map((r) => lineRow(r)).join('')}</ul>`;
    fitAll(body);
    foot.innerHTML = `<div class="sb-sum"><span>Subtotal</span><b>${money(subtotalOf(rows))}</b></div><p class="small muted sb-hint">${esc(postHint(rows))}</p>
      <a class="btn btn-block" href="#/checkout">Go to checkout${icon('arrow')}</a><a class="btn btn-ghost btn-block btn-sm" href="#/basket">View full basket</a>`;
  }
  function openBasket() {
    ensureDrawer(); drawBasket();
    if (drawer.classList.contains('open')) return;
    lastFocus = document.activeElement; drawer.hidden = false; TB.lockScroll(true); document.documentElement.classList.add('sb-open');
    requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('open')));
    setTimeout(() => { const c = $('.sb-head .icon-btn', drawer); c && c.focus({ preventScroll: true }); }, 80);
  }
  function closeBasket(instant) {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('open'); TB.lockScroll(false); document.documentElement.classList.remove('sb-open');
    const fin = () => { if (!drawer.classList.contains('open')) drawer.hidden = true; };
    if (instant || RM.matches) fin(); else setTimeout(fin, 420);
    if (!instant && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* Add to basket from anywhere: data-add on a button. Small flight from the picture to the header count. */
  function flyFrom(btn) {
    const target = hdrBtn(); if (!target || RM.matches) return;
    const src = btn.closest('.sp-card, .sp-prod') ? $('.sp-img img, .sp-main img', btn.closest('.sp-card, .sp-prod')) : null;
    const from = (src || btn).getBoundingClientRect(), to = $('.sb-ic', target).getBoundingClientRect();
    const dot = document.createElement('div'); dot.className = 'sp-fly';
    if (src && src.src) dot.style.backgroundImage = `url("${src.src}")`;
    const s = Math.min(from.width, 90);
    Object.assign(dot.style, { left: from.left + from.width / 2 - s / 2 + 'px', top: from.top + from.height / 2 - s / 2 + 'px', width: s + 'px', height: s + 'px' });
    document.body.appendChild(dot);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const a = dot.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 60}px) scale(.55)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: 0.2 }], { duration: 720, easing: 'cubic-bezier(.5,0,.2,1)' });
    a.onfinish = () => dot.remove();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-spadd]'); if (!b) return;
    e.preventDefault();
    const p = prod(b.dataset.spadd); if (!p) return;
    if (add(p.id, 1)) { flyFrom(b); toast(`Added ${p.name} to your basket`); }
  });

  /* ---------------- #/shop and #/shop/c/:cat ---------------- */
  function featuredService() { const s = services(); return s.find((x) => x.hero) || s.find((x) => /diagnostic/i.test(x.name)) || s.find((x) => x.featured) || s[0] || null; }
  function diagStrip() {
    const s = featuredService(); if (!s) return '';
    return `<section class="sec sec-plum ruled sp-strip"><div class="wrap center narrow"><span class="tag sun">${esc(s.mins)} minutes · ${money(s.price)}</span><h2 class="split">Not sure what they need? Book a ${esc(s.name.toLowerCase())}</h2>
      <p class="lead" data-reveal>${esc(s.short || 'A senior tutor works through it with your child and writes you a plan.')}${s.credit ? ` The fee comes off your first month if you join.` : ''}</p>
      <div class="hero-ctas" data-reveal><a class="btn btn-sun" href="#/consultation?s=${esc(s.id)}">Book a ${esc(s.name.toLowerCase())}${icon('arrow')}</a><a class="btn btn-outline-light" href="#/consultation">See all consultations</a></div></div></section>`;
  }
  /* ---------------- #/shop: a retailer-style catalogue ----------------
     Category list with counts on the left, search, sort and filters on top, a plain product grid.
     Filters live in the address (#/shop?c=books&lvl=GCSE&sort=low) so a filtered view can be shared and Back works. */
  const LEVELS = ['KS2', 'KS3', 'GCSE', 'A-level'];
  const SUBJ = ['Maths', 'English', 'Science'];
  const PRICES = [['u5', 'Under £5', 0, 499], ['5-10', '£5 to £10', 500, 1000], ['10-25', '£10 to £25', 1001, 2500], ['25', 'Over £25', 2501, 1e9]];
  const TYPES = [['physical', 'Books and kit'], ['made', 'Made to order'], ['digital', 'Downloads and courses'], ['service', 'Marked by a tutor'], ['voucher', 'Gift vouchers']];
  const SORTS = [['', 'Recommended'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['az', 'Name, A to Z']];
  const hay = (p) => `${p.name} ${p.tag || ''} ${p.desc || ''} ${p.level || ''} ${p.subject || ''}`;
  function levelsOf(p) {
    const t = hay(p), out = new Set();
    if (/\bKS2\b|SATs|Year 6|primary/i.test(t)) out.add('KS2');
    if (/\bKS3\b|Year 7|Years 7/i.test(t)) out.add('KS3');
    if (/GCSE/i.test(t)) out.add('GCSE');
    if (/A-level/i.test(t)) out.add('A-level');
    return [...out];
  }
  function subjectsOf(p) {
    const t = hay(p), out = new Set();
    if (/math|calculat|geometry|arithmetic/i.test(t)) out.add('Maths');
    if (/english|essay|literature|language paper/i.test(t)) out.add('English');
    if (/science|chemistry|biology|physics/i.test(t)) out.add('Science');
    return [...out];
  }
  function typeOf(p) {
    if (p.kind === 'voucher') return 'voucher';
    if (p.kind === 'service' || p.fulfil === 'tutor') return 'service';
    if (p.kind === 'digital' || p.digital) return 'digital';
    if (p.fulfil === 'made') return 'made';
    return 'physical';
  }
  const priceOf = (p) => (fromPrice(p) != null ? fromPrice(p) : p.price);
  const listQ = (q, k) => String(q[k] || '').split(',').filter(Boolean);

  function stCard(p, i) {
    const soon = isSoon(p), from = fromPrice(p);
    const btn = soon ? `<a class="st-add ghost" href="#/shop/p/${esc(p.id)}">${icon('bell')}Tell me</a>`
      : hasText(p) ? `<a class="st-add ghost" href="#/shop/p/${esc(p.id)}">${p.cat === 'personalised' ? 'Personalise' : 'Choose options'}<span class="sr"> for ${esc(p.name)}</span></a>`
      : `<button class="st-add" type="button" data-spadd="${esc(p.id)}">${icon('plus')}Add to basket<span class="sr">: ${esc(p.name)}</span></button>`;
    const low = typeof p.stock === 'number' && p.stock > 0 && p.stock <= 5 && p.fulfil === 'stock';
    return `<article class="st-card sp-card" style="--i:${Math.min(i, 8)}">
      <a class="st-img sp-img" href="#/shop/p/${esc(p.id)}" tabindex="-1" aria-hidden="true">${p.badge ? `<span class="st-badge">${esc(p.badge)}</span>` : p.compareAt && p.compareAt > p.price ? '<span class="st-badge sale">Save</span>' : ''}<img class="sp-pic" src="${esc(p.img || '')}" alt="" loading="lazy" decoding="async"></a>
      <div class="st-body"><span class="st-cat">${esc(catLabel(p.cat))}</span><h3><a href="#/shop/p/${esc(p.id)}">${esc(p.name)}</a></h3>
        ${p.tag ? `<p class="st-tag">${esc(p.tag)}</p>` : ''}
        <p class="st-price">${from != null ? `<small>From</small> ${money(from)}` : priceHtml(p, p.price)}</p>
        <p class="st-stock">${p.fulfil === 'made' ? `Made to order, ${p.leadDays || 5} working days` : typeOf(p) === 'digital' || typeOf(p) === 'voucher' ? 'Emailed after payment' : typeOf(p) === 'service' ? 'Booked online after payment' : low ? `Only ${p.stock} left` : 'In stock, collect or post'}</p>
        ${btn}</div></article>`;
  }

  function shopPage(cat, query = {}) {
    const host = document.createElement('div');
    const all = products();
    const st = { c: cat || query.c || '', q: query.q || '', sort: query.sort || '', lvl: listQ(query, 'lvl'), sub: listQ(query, 'sub'), pr: listQ(query, 'pr'), ty: listQ(query, 'ty') };
    const cats = CATS.filter((c) => all.some((p) => p.cat === c.id));
    const match = (p, skip) => (skip === 'c' || !st.c || p.cat === st.c)
      && (!st.q || st.q.toLowerCase().split(/\s+/).every((w) => hay(p).toLowerCase().includes(w)))
      && (skip === 'lvl' || !st.lvl.length || levelsOf(p).some((l) => st.lvl.includes(l)))
      && (skip === 'sub' || !st.sub.length || subjectsOf(p).some((s) => st.sub.includes(s)))
      && (skip === 'pr' || !st.pr.length || PRICES.some(([k, , lo, hi]) => st.pr.includes(k) && priceOf(p) >= lo && priceOf(p) <= hi))
      && (skip === 'ty' || !st.ty.length || st.ty.includes(typeOf(p)));
    const sorted = (list) => { const l = list.slice(); if (st.sort === 'low') l.sort((a, b) => priceOf(a) - priceOf(b)); else if (st.sort === 'high') l.sort((a, b) => priceOf(b) - priceOf(a)); else if (st.sort === 'az') l.sort((a, b) => String(a.name).localeCompare(b.name)); else l.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)); return l; };
    const active = () => st.lvl.length + st.sub.length + st.pr.length + st.ty.length;
    const box = (group, key, label, n) => `<label class="st-check${n ? '' : ' none'}"><input type="checkbox" data-g="${group}" value="${esc(key)}" ${st[group].includes(key) ? 'checked' : ''}><span class="st-box" aria-hidden="true">${icon('check')}</span><span class="st-l">${esc(label)}</span><span class="st-n">${n}</span></label>`;
    const facet = (title, group, items, test) => { const base = all.filter((p) => match(p, group)); return `<fieldset class="st-facet"><legend>${title}</legend>${items.map(([k, l]) => box(group, k, l, base.filter((p) => test(p, k)).length)).join('')}</fieldset>`; };
    const side = () => {
      const base = all.filter((p) => match(p, 'c'));
      return `<nav class="st-cats" aria-label="Shop categories"><h2>Categories</h2><ul>
        <li><a href="#/shop" data-c="" ${!st.c ? 'aria-current="page"' : ''}><span>All products</span><span class="st-n">${base.length}</span></a></li>
        ${cats.map((c) => `<li><a href="#/shop/c/${c.id}" data-c="${c.id}" ${st.c === c.id ? 'aria-current="page"' : ''}><span>${esc(c.label)}</span><span class="st-n">${base.filter((p) => p.cat === c.id).length}</span></a></li>`).join('')}</ul></nav>
        <div class="st-facets"><h2>Filter</h2>
        ${facet('Level', 'lvl', LEVELS.map((l) => [l, l]), (p, k) => levelsOf(p).includes(k))}
        ${facet('Subject', 'sub', SUBJ.map((s) => [s, s]), (p, k) => subjectsOf(p).includes(k))}
        ${facet('Price', 'pr', PRICES.map(([k, l]) => [k, l]), (p, k) => { const r = PRICES.find((x) => x[0] === k); return priceOf(p) >= r[2] && priceOf(p) <= r[3]; })}
        ${facet('Type', 'ty', TYPES, (p, k) => typeOf(p) === k)}</div>`;
    };
    const chipsOn = () => { const c = []; st.lvl.forEach((v) => c.push(['lvl', v, v])); st.sub.forEach((v) => c.push(['sub', v, v])); st.pr.forEach((v) => c.push(['pr', v, (PRICES.find((x) => x[0] === v) || [, v])[1]])); st.ty.forEach((v) => c.push(['ty', v, (TYPES.find((x) => x[0] === v) || [, v])[1]])); if (st.q) c.unshift(['q', st.q, `“${st.q}”`]); return c; };
    const syncUrl = () => {
      const qs = new URLSearchParams(); if (st.q) qs.set('q', st.q); if (st.sort) qs.set('sort', st.sort); ['lvl', 'sub', 'pr', 'ty'].forEach((k) => st[k].length && qs.set(k, st[k].join(',')));
      const h = '#/shop' + (st.c ? '/c/' + st.c : '') + (qs.toString() ? '?' + qs : '');
      if (location.hash !== h) history.replaceState(null, '', h);
      document.title = (st.c ? catLabel(st.c) : 'Shop') + ' · ' + (B.name || 'TutorBook');
    };
    const paint = (animate) => {
      const list = sorted(all.filter((p) => match(p)));
      $('#stSide', host).innerHTML = side();
      $('#stDrawerBody', host).innerHTML = side();
      $('#stTitle', host).textContent = st.c ? catLabel(st.c) : 'All products';
      $('#stLead', host).textContent = st.c ? catLead(st.c) : 'Revision books, calculators, exam kit and stationery our tutors use. Collect from the centre or we post it.';
      $('#stCount', host).textContent = `${list.length} product${list.length === 1 ? '' : 's'}`;
      $('#stFiltN', host).textContent = active() ? `(${active()})` : '';
      const cs = chipsOn();
      $('#stOn', host).innerHTML = cs.length ? cs.map(([g, v, l]) => `<button type="button" class="st-chip" data-off="${g}" data-v="${esc(v)}">${esc(l)}${icon('close')}<span class="sr"> remove filter</span></button>`).join('') + '<button type="button" class="st-clear" data-clear>Clear all</button>' : '';
      $('#stOn', host).hidden = !cs.length;
      $('#stGrid', host).innerHTML = list.length ? list.map(stCard).join('') : `<div class="st-none">${icon('search')}<p>Nothing matches all of those. Try removing a filter, or ask us and we can order it in.</p><button type="button" class="btn btn-sm btn-ghost" data-clear>Clear filters</button></div>`;
      $('#stGrid', host).classList.toggle('anim', !!animate && !RM.matches);
      const ic = (!st.c || st.c === 'online') && !st.q && !active() ? services().find((x) => x.id === 'svc-consultation') || services().find((x) => /initial/i.test(x.name)) : null;
      $('#stConsult', host).innerHTML = ic ? `<a class="st-consult" href="#/consultation?s=${esc(ic.id)}"><span class="st-consult-t"><span class="st-consult-k">Start here</span><b>${esc(ic.name)}</b><small>${esc(ic.short || '')} ${esc(ic.mins)} minutes, at the centre or online.</small></span><span class="st-consult-p"><b>${money(ic.price)}</b><span class="btn btn-sun btn-sm">Book a time${icon('arrow')}</span></span></a>` : '';
      $$('.st-mcats a', host).forEach((a) => (a.dataset.c === st.c ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
      fitAll(host); syncUrl();
    };
    host.innerHTML = `
      <section class="st-top"><div class="wrap"><nav class="small st-crumbs" aria-label="Breadcrumb"><a href="#/">Home</a> <span aria-hidden="true">/</span> <a href="#/shop" data-c="">Shop</a><span id="stCrumb"></span></nav>
        <div class="st-titlebar"><div><h1 id="stTitle">All products</h1><p id="stLead" class="st-lead"></p></div>
        <ul class="st-perks"><li>${icon('home')}Free collection from the centre</li><li>${icon('bag')}Free UK post over ${money(delivery().freeOver || 4000, { whole: true })}</li><li>${icon('shield')}Secure checkout</li></ul></div></div></section>
      <div class="st-mcats" role="navigation" aria-label="Categories"><div class="st-mcats-in"><a href="#/shop" data-c="">All</a>${cats.map((c) => `<a href="#/shop/c/${c.id}" data-c="${c.id}">${esc(c.label)}</a>`).join('')}</div></div>
      <section class="st-main"><div class="wrap st-layout">
        <aside class="st-side" id="stSide" aria-label="Categories and filters"></aside>
        <div class="st-results">
          <div class="st-bar">
            <form class="st-search" role="search" id="stSearch"><label class="sr" for="stQ">Search the shop</label>${icon('search')}<input id="stQ" type="search" placeholder="Search books, calculators, kit" value="${esc(st.q)}" autocomplete="off"></form>
            <button type="button" class="st-filt-btn" id="stFiltBtn" aria-controls="stDrawer" aria-expanded="false">${icon('filter')}Filters <span id="stFiltN"></span></button>
            <label class="st-sort"><span>Sort by</span><select id="stSort">${SORTS.map(([v, l]) => `<option value="${v}" ${st.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          </div>
          <div class="st-meta"><p id="stCount" aria-live="polite"></p><div class="st-on" id="stOn" hidden></div></div>
          <div id="stConsult"></div>
          <div class="st-grid" id="stGrid"></div>
        </div></div></section>
      <div class="st-drawer" id="stDrawer" hidden><div class="st-dbg" data-dclose></div><div class="st-dpanel" role="dialog" aria-modal="true" aria-labelledby="stDH" tabindex="-1"><div class="st-dhead"><h2 id="stDH">Filter and categories</h2><button type="button" class="icon-btn" data-dclose aria-label="Close filters">${icon('close')}</button></div><div class="st-dbody" id="stDrawerBody"></div><div class="st-dfoot"><button type="button" class="btn btn-ghost btn-sm" data-clear>Clear all</button><button type="button" class="btn btn-sm" data-dclose id="stShow">Show products</button></div></div></div>
      ${diagStrip()}`;
    const dr = $('#stDrawer', host);
    const openD = (o) => {
      $('#stFiltBtn', host).setAttribute('aria-expanded', o);
      document.documentElement.classList.toggle('st-dopen', o);
      if (o) { dr.hidden = false; TB.lockScroll(true); requestAnimationFrame(() => dr.classList.add('open')); setTimeout(() => $('.st-dpanel', dr).focus(), 60); }
      else { dr.classList.remove('open'); TB.lockScroll(false); setTimeout(() => { if (!dr.classList.contains('open')) dr.hidden = true; }, RM.matches ? 0 : 320); $('#stFiltBtn', host).focus({ preventScroll: true }); }
    };
    host.addEventListener('click', (e) => {
      const ca = e.target.closest('a[data-c]'); if (ca && !e.metaKey && !e.ctrlKey) { e.preventDefault(); st.c = ca.dataset.c; if (!dr.hidden) openD(false); paint(true); const t = $('.st-results', host); if (t.getBoundingClientRect().top < 0) scrollTo({ top: t.getBoundingClientRect().top + scrollY - 90, behavior: RM.matches ? 'auto' : 'smooth' }); return; }
      const off = e.target.closest('[data-off]'); if (off) { const g = off.dataset.off; if (g === 'q') { st.q = ''; $('#stQ', host).value = ''; } else st[g] = st[g].filter((v) => v !== off.dataset.v); paint(true); return; }
      if (e.target.closest('[data-clear]')) { st.lvl = []; st.sub = []; st.pr = []; st.ty = []; st.q = ''; $('#stQ', host).value = ''; paint(true); return; }
      if (e.target.closest('#stFiltBtn')) { openD(true); return; }
      if (e.target.closest('[data-dclose]')) { openD(false); }
    });
    host.addEventListener('change', (e) => {
      const g = e.target.dataset.g; if (g) { const v = e.target.value; st[g] = e.target.checked ? [...new Set([...st[g], v])] : st[g].filter((x) => x !== v); const keep = e.target.closest('.st-dbody') ? 'd' : 's'; paint(true); const sel = $(`${keep === 'd' ? '#stDrawerBody' : '#stSide'} input[data-g="${g}"][value="${CSS.escape(v)}"]`, host); sel && sel.focus({ preventScroll: true }); return; }
      if (e.target.id === 'stSort') { st.sort = e.target.value; paint(true); }
    });
    let qt = 0;
    host.addEventListener('input', (e) => { if (e.target.id !== 'stQ') return; clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value.trim(); paint(true); }, 180); });
    host.addEventListener('submit', (e) => { if (e.target.id === 'stSearch') { e.preventDefault(); st.q = $('#stQ', host).value.trim(); paint(true); } });
    host.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dr.hidden) { e.stopPropagation(); openD(false); } });
    if (!all.length) { host.innerHTML = `${head('The TutorBook shop', '', { crumbs: [[null, 'Shop']], compact: true })}<section class="sec"><div class="wrap">${emptyBlock('Call us and we can order what you need.', `<a class="btn btn-sm" href="#/contact">Contact us${icon('arrow')}</a>`)}</div></section>`; return host; }
    setTimeout(() => paint(false));
    return host;
  }
  function catLead(c) {
    return ({
      guides: 'Our own revision guides, written by TutorBook tutors around the way we teach.',
      books: 'The revision guides our tutors recommend most, for the main exam boards.',
      calculators: 'Standard Casio calculators. Check your exam board rules before buying a graphic one.',
      equipment: 'Geometry sets, clear cases and the bits students forget on exam day.',
      kit: 'Pens, pencil cases, flashcards and planners with the TutorBook logo.',
      personalised: 'Made to order with your child\'s name. Lovely as a gift.',
      bundles: 'Sets we put together so you only have to order once.',
      online: 'Mock exam marking, essay feedback and recorded courses.',
      downloads: 'Printable packs, emailed to you straight after paying.',
      vouchers: 'Give tuition, kit or books as a gift. The voucher code is emailed.',
    })[c] || '';
  }
  document.addEventListener('tb:route', () => document.documentElement.classList.remove('st-dopen'));
  route('/shop', ({ query }) => shopPage('', query), { title: 'Shop' });
  route('/shop/c/:cat', ({ params, query }) => shopPage(params.cat, query), { title: (p) => catLabel(p.cat) });

  /* ---------------- #/shop/p/:id ---------------- */
  route('/shop/p/:id', ({ params }) => {
    const host = document.createElement('div');
    const p = prod(params.id);
    if (!p || p.active === false) {
      host.innerHTML = `${head('That item is not in the shop', 'It may have sold out or been renamed.', { crumbs: [['#/shop', 'Shop'], [null, 'Not found']], compact: true })}<section class="sec"><div class="wrap center"><a class="btn" href="#/shop">Back to the shop${icon('arrow')}</a></div></section>`;
      return host;
    }
    const soon = isSoon(p), imgs = imgsOf(p), d = delivery();
    const st = { opts: defaultOpts(p), qty: 1, img: 0 };
    const optHtml = (p.options || []).map((o) => {
      const req = !!o.req;
      if (o.type === 'text') return `<div class="field sp-opt"><label for="op_${esc(o.key)}">${esc(o.label)}${req ? '' : ' <span class="opt">(optional)</span>'}</label><div class="sp-count-wrap"><input id="op_${esc(o.key)}" name="${esc(o.key)}" ${o.max ? `maxlength="${o.max}"` : ''} ${req ? 'required' : ''} autocomplete="off" data-opt="${esc(o.key)}">${o.max ? `<span class="sp-count" data-cnt="${esc(o.key)}" aria-live="polite">0 of ${o.max} letters</span>` : ''}</div></div>`;
      const vals = optVals(o);
      if (o.type === 'swatch') return `<fieldset class="sp-opt"><legend>${esc(o.label)}: <span data-lab="${esc(o.key)}">${esc(vals[0] ? vals[0][1] : '')}</span></legend><div class="sp-sw">${vals.map(([v, l, css], i) => `<label title="${esc(l)}"><input type="radio" name="${esc(o.key)}" value="${esc(v)}" data-opt="${esc(o.key)}" ${i ? '' : 'checked'}><span style="--sw:${esc(css || '#ccc')}"><span class="sr">${esc(l)}</span></span></label>`).join('')}</div></fieldset>`;
      return `<fieldset class="sp-opt"><legend>${esc(o.label)}</legend><div class="sp-seg" style="--n:${Math.min(vals.length, 4)}">${vals.map(([v, l], i) => `<label><input type="radio" name="${esc(o.key)}" value="${esc(v)}" data-opt="${esc(o.key)}" ${i ? '' : 'checked'}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>`;
    }).join('');
    const meta = [];
    if (p.fulfil === 'made') meta.push(['clock', `Made to order, ready in ${p.leadDays || 5} working days`]);
    else if (p.fulfil === 'stock' && typeof p.stock === 'number' && p.stock > 0 && p.stock <= 5) meta.push(['bag', `Only ${p.stock} left at the centre`]);
    if (isPhysical(p)) meta.push(['pin', `Collect at the centre for free, or post for ${money(d.post)}${d.freeOver ? ` (free over ${money(d.freeOver, { whole: true })})` : ''}`]);
    if (p.fulfil === 'email') meta.push(['mail', p.kind === 'voucher' ? 'The voucher code is emailed straight after paying' : 'Emailed to you straight after paying']);
    if (p.fulfil === 'tutor') meta.push(['upload', 'Upload the script after paying. A tutor marks it within 5 working days']);
    if (p.kind === 'voucher' && p.fulfil !== 'email') meta.push(['gift', 'The voucher code is emailed straight after paying']);
    const buy = soon ? `<form class="sp-notify" id="spNotify"><h3>Tell me when it's ready</h3><p class="small muted">${/coming soon/i.test(p.badge || '') ? 'This one is still being made.' : 'This is out of stock at the moment.'} Leave your email and we will let you know once.</p>${field({ name: 'email', label: 'Your email', type: 'email', req: true, value: (me() && me().email) || '' })}<button class="btn btn-block">${icon('bell')}Tell me when it's ready</button></form>`
      : `<form class="sp-buyform" id="spBuy" novalidate>${optHtml}
        <div class="sp-qtyrow"><span class="sp-qlab" id="qLab">Quantity</span><div class="sp-step" role="group" aria-labelledby="qLab"><button type="button" data-qd="-1" aria-label="One fewer">${icon('minus')}</button><output id="spQty" aria-live="polite">1</output><button type="button" data-qd="1" aria-label="One more">${icon('plus')}</button></div></div>
        <button class="btn btn-block sp-addbtn" id="spAdd">${icon('bag')}<span>Add to basket · <span data-live>${money(unitPrice(p, st.opts))}</span></span></button></form>`;
    host.innerHTML = `<section class="sec sp-sec sp-prod-sec"><div class="wrap">
      <nav class="small sp-crumbs sp-crumbs-ink" aria-label="Breadcrumb"><a class="link" href="#/shop">Shop</a> <span aria-hidden="true">/</span> <a class="link" href="#/shop/c/${esc(p.cat)}">${esc(catLabel(p.cat))}</a> <span aria-hidden="true">/</span> <span aria-current="page">${esc(p.name)}</span></nav>
      <div class="sp-prod">
        <div class="sp-gal" data-reveal>
          <div class="sp-main">${p.badge ? `<span class="sp-rib${soon ? ' soon' : ''}">${esc(p.badge)}</span>` : ''}<img class="sp-pic" src="${esc(imgs[0] || '')}" alt="${esc(p.name)}"></div>
          ${imgs.length > 1 ? `<div class="sp-thumbs">${imgs.map((u, i) => `<button type="button" data-img="${i}" aria-label="Show picture ${i + 1} of ${imgs.length}" aria-pressed="${i === 0}"><img class="sp-pic" src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}
        </div>
        <div class="sp-info" data-reveal style="--i:1">
          ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ''}
          <h1>${esc(p.name)}</h1>
          <div class="sp-bigprice" aria-live="polite" data-pricebox>${priceHtml(p, unitPrice(p, st.opts))}</div>
          ${p.desc ? `<p class="sp-desc">${esc(p.desc)}</p>` : ''}
          ${(p.bullets || []).length ? `<ul class="sp-bul">${p.bullets.map((b) => `<li>${icon('check')}<span>${esc(b)}</span></li>`).join('')}</ul>` : ''}
          ${buy}
          ${meta.length ? `<ul class="sp-meta">${meta.map(([ic, t]) => `<li>${icon(ic)}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
          ${EXAMPLE}
        </div>
      </div></div></section>
      ${related(p)}
      ${explore([['#/shop/c/' + p.cat, 'More ' + catLabel(p.cat).toLowerCase()], ['#/shop', 'Whole shop'], ['#/consultation', 'Book a consultation']])}`;
    const live = () => {
      const v = unitPrice(p, st.opts) ;
      const pb = $('[data-pricebox]', host); if (pb) pb.innerHTML = priceHtml(p, v);
      const l = $('[data-live]', host); if (l) l.textContent = money(v * st.qty);
      const q = $('#spQty', host); if (q) q.textContent = st.qty;
      $$('[data-qd]', host).forEach((b) => { b.disabled = (+b.dataset.qd < 0 && st.qty <= 1) || (+b.dataset.qd > 0 && st.qty >= maxQty(p)); });
    };
    host.addEventListener('input', (e) => {
      const k = e.target.dataset.opt; if (!k) return;
      st.opts[k] = e.target.value;
      const c = $(`[data-cnt="${k}"]`, host); if (c) { const o = p.options.find((x) => x.key === k); c.textContent = `${e.target.value.length} of ${o.max} letters`; c.classList.toggle('full', e.target.value.length >= o.max); }
      const lab = $(`[data-lab="${k}"]`, host); if (lab) { const o = p.options.find((x) => x.key === k); const m = optVals(o).find((v) => String(v[0]) === e.target.value); lab.textContent = m ? m[1] : ''; }
      live();
    });
    host.addEventListener('click', (e) => {
      const q = e.target.closest('[data-qd]'); if (q) { st.qty = Math.max(1, Math.min(maxQty(p), st.qty + +q.dataset.qd)); live(); return; }
      const t = e.target.closest('[data-img]'); if (t) {
        const i = +t.dataset.img; const img = $('.sp-main img', host);
        $$('[data-img]', host).forEach((b) => b.setAttribute('aria-pressed', b === t));
        const swap = () => { img.classList.remove('fit'); img.src = imgs[i]; };
        if (RM.matches) swap(); else img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140 }).onfinish = () => { swap(); img.animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); };
      }
    });
    host.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      if (f.id === 'spBuy') {
        if (!f.checkValidity()) { f.reportValidity(); const bad = $(':invalid', f); bad && bad.focus(); return; }
        const opts = {}; (p.options || []).forEach((o) => { if (st.opts[o.key] !== '' && st.opts[o.key] != null) opts[o.key] = String(st.opts[o.key]).trim(); });
        if (add(p.id, st.qty, opts)) { flyFrom($('#spAdd', host)); toast(`Added ${st.qty > 1 ? st.qty + ' x ' : ''}${p.name} to your basket`); }
      }
      if (f.id === 'spNotify') {
        if (!f.checkValidity()) { f.reportValidity(); return; }
        const em = formData(f).email; const btn = $('button', f); btn.disabled = true;
        try { await DB.call('enquiry', { kind: 'notify', email: em, name: em, subject: p.name, productId: p.id }); const o = document.createElement('div'); o.className = 'out'; o.innerHTML = `<h3>Thank you</h3><p style="margin:0">We will email ${esc(em)} when ${esc(p.name)} is ready.</p>`; f.replaceWith(o); }
        catch (er) { btn.disabled = false; toast(er.message || 'That did not save. Please try again.', 'err'); }
      }
    });
    setTimeout(() => { live(); fitAll(host); });
    return host;
  }, { title: (pr) => { const p = prod(pr.id); return p ? p.name : 'Shop'; } });

  function related(p) {
    const all = products().filter((x) => x.id !== p.id && !isSoon(x));
    let r = all.filter((x) => x.cat === p.cat);
    if (r.length < 4) r = r.concat(all.filter((x) => x.cat !== p.cat && (x.featured || crossFor([p]).includes(x.id))).slice(0, 4 - r.length));
    r = r.slice(0, 4); if (!r.length) return '';
    return `<section class="sec sec-paper2 sp-sec"><div class="wrap"><div class="sec-head" style="margin-bottom:28px"><h2 class="split" style="font-size:clamp(28px,3.4vw,40px)">You might also like</h2></div>${grid(r)}</div></section>`;
  }

  /* ---------------- Cross-sell ---------------- */
  function crossFor(ps) {
    const want = [];
    const has = (c) => ps.some((p) => p.cat === c);
    if (has('calculators')) want.push('exam-kit', 'clear-case-kit', 'geometry-set');
    if (has('books') || has('guides')) want.push('flashcards-set', 'planner', 'pens-pack');
    if (has('equipment')) want.push('casio-fx83gtcw', 'pens-pack');
    if (has('kit') || has('personalised')) want.push('flashcards-set', 'exam-kit');
    if (has('online')) want.push('tutorbook-guide-higher', 'planner');
    if (!want.length) want.push('exam-kit', 'flashcards-set', 'planner');
    return want;
  }
  function crossSell(rows) {
    const inB = new Set(rows.map((r) => r.p.id));
    const ids = crossFor(rows.map((r) => r.p));
    const all = products().filter((p) => !inB.has(p.id) && !isSoon(p) && !hasText(p));
    let list = ids.map((id) => all.find((p) => p.id === id || (p.img || '').includes('/' + id + '.'))).filter(Boolean);
    list = list.filter((x, i) => list.indexOf(x) === i).slice(0, 3);
    if (!list.length) return '';
    return `<div class="sp-cross" data-reveal><h2>You might also need</h2><ul>${list.map((p) => `<li><img class="sp-pic" src="${esc(p.img)}" alt=""><a href="#/shop/p/${esc(p.id)}">${esc(p.name)}</a><b>${money(p.price)}</b><button class="btn btn-xs" type="button" data-spadd="${esc(p.id)}" aria-label="Add ${esc(p.name)} to basket">${icon('plus')}Add</button></li>`).join('')}</ul></div>`;
  }

  /* ---------------- #/basket ---------------- */
  route('/basket', () => {
    const host = document.createElement('div');
    host.innerHTML = `${head('Your basket', '', { crumbs: [['#/shop', 'Shop'], [null, 'Basket']], compact: true })}<section class="sec sp-sec"><div class="wrap" id="bkWrap"></div></section>${explore([['#/shop', 'Keep shopping'], ['#/consultation', 'Book a consultation'], ['#/contact', 'Ask us a question']])}`;
    const draw = (first) => {
      const rows = resolved(), w = $('#bkWrap', host);
      if (!rows.length) { w.innerHTML = emptyBlock('Your basket is empty.', `<a class="btn" href="#/shop">Browse the shop${icon('arrow')}</a>`) + EXAMPLE; if (!first) hydrate(w); return; }
      w.innerHTML = `<div class="sp-basket"><ul class="sb-lines sb-page">${rows.map((r) => lineRow(r, { big: true })).join('')}</ul>${crossSell(rows)}
        <aside class="sp-sumcard" aria-label="Basket total"><h2>Total</h2><div class="sb-sum"><span>Subtotal</span><b>${money(subtotalOf(rows))}</b></div><p class="small muted">${esc(postHint(rows))}</p><a class="btn btn-block" href="#/checkout">Go to checkout${icon('arrow')}</a><p class="tiny muted" style="margin:12px 0 0">Vouchers and delivery are added at checkout.</p></aside></div>${EXAMPLE}`;
      fitAll(w); if (!first) hydrate(w);
    };
    host.addEventListener('click', (e) => {
      const q = e.target.closest('[data-q]'); if (q) { const v = basket()[+q.dataset.q]; if (v) setQty(+q.dataset.q, v.qty + +q.dataset.d); return; }
      const r = e.target.closest('[data-rm]'); if (r) removeAt(+r.dataset.rm);
    });
    const on = () => { if (!host.isConnected) { document.removeEventListener('tb:basket', on); return; } draw(); };
    document.addEventListener('tb:basket', on);
    draw(true);
    return host;
  }, { title: 'Basket' });

  /* ---------------- Payment (embedded Stripe live, demo panel otherwise) ---------------- */
  let stripeP = null, embedded = null;
  function loadStripe() {
    if (window.Stripe) return Promise.resolve();
    if (stripeP) return stripeP;
    stripeP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://js.stripe.com/endive/stripe.js'; s.async = true; s.onload = res; s.onerror = () => { stripeP = null; rej(new Error('The payment form did not load. Check your connection and try again.')); }; document.head.appendChild(s); });
    return stripeP;
  }
  function destroyStripe() { if (embedded) { try { embedded.destroy(); } catch (e) {} embedded = null; } }
  const logosRow = () => `<div class="sp-logos" aria-label="Ways to pay">${PAY_LOGOS.map((n) => `<img src="assets/img/pay/logo-${n}.png" alt="${PAY_ALT[n]}" loading="lazy">`).join('')}</div><p class="tiny muted sp-split">Klarna and Clearpay split the cost with no interest.</p>`;
  const split = (total, n) => { const base = Math.floor(total / n); return [total - base * (n - 1), ...Array(n - 1).fill(base)]; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  const METHODS = [
    ['card', 'Card', 'Visa, Mastercard, Amex', 'cards'],
    ['apple_pay', 'Apple Pay', 'on iPhone, iPad or Mac', 'applepay'],
    ['google_pay', 'Google Pay', 'on Android or Chrome', 'googlepay'],
    ['paypal', 'PayPal', 'pay with your PayPal account', 'paypal'],
    ['klarna', 'Klarna Pay in 3', '3 payments, 0% interest', 'klarna'],
    ['clearpay', 'Clearpay in 4', '4 payments, 0% interest', 'clearpay'],
    ['bacs_debit', 'Bacs Direct Debit', 'from your bank account', 'dd'],
    ['pay_by_bank', 'Pay by bank', 'straight from your banking app', 'bank'],
  ];
  function methodPanel(m, total, who) {
    const t0 = new Date();
    if (m === 'card') return `<div class="sp-fields"><div class="field full"><label for="pc1">Card number</label><input id="pc1" inputmode="numeric" autocomplete="off" value="4242 4242 4242 4242"></div><div class="field"><label for="pc2">Expiry</label><input id="pc2" value="12 / 34" autocomplete="off"></div><div class="field"><label for="pc3">Security code</label><input id="pc3" value="123" inputmode="numeric" autocomplete="off"></div><div class="field full"><label for="pc4">Name on card</label><input id="pc4" value="${esc(who.name || '')}" autocomplete="off"></div></div><p class="tiny muted">Test card. Your bank may ask you to approve the payment in its app.</p>`;
    if (m === 'apple_pay') return `<p class="small muted">A sheet opens on your device. Confirm with Face ID, Touch ID or your passcode.</p>`;
    if (m === 'google_pay') return `<p class="small muted">Google Pay opens. Pick a saved card and confirm.</p>`;
    if (m === 'paypal') return `<p class="small muted">PayPal opens in a small window. Log in, check the amount and confirm. You come straight back here.</p>`;
    if (m === 'klarna') { const s = split(total, 3); return `<ol class="sp-plan">${s.map((v, i) => `<li><b>${money(v)}</b><span>${i ? fmtDate(addDays(t0, 30 * i), { day: 'numeric', month: 'short' }) : 'Today'}</span></li>`).join('')}</ol><p class="tiny muted">3 interest-free payments, every 30 days. Klarna may run a soft credit check. Late fees may apply.</p>`; }
    if (m === 'clearpay') { if (total < 100 || total > 120000) return `<p class="small muted">Clearpay works on orders from £1 to £1,200. Please choose another way to pay.</p>`; const s = split(total, 4); return `<ol class="sp-plan four">${s.map((v, i) => `<li><b>${money(v)}</b><span>${i ? fmtDate(addDays(t0, 14 * i), { day: 'numeric', month: 'short' }) : 'Today'}</span></li>`).join('')}</ol><p class="tiny muted">4 interest-free payments, every 2 weeks. Late fees may apply.</p>`; }
    if (m === 'bacs_debit') return `<div class="sp-fields"><div class="field full"><label for="pb1">Account holder</label><input id="pb1" value="${esc(who.name || '')}" autocomplete="off"></div><div class="field"><label for="pb2">Sort code</label><input id="pb2" value="10-88-00" inputmode="numeric" autocomplete="off"></div><div class="field"><label for="pb3">Account number</label><input id="pb3" value="00012345" inputmode="numeric" autocomplete="off"></div></div>${field({ name: 'mandate', label: 'I hold this account and I can set up Direct Debits on it on my own.', type: 'checkbox', value: true })}<p class="tiny muted">Bacs payments take 3 working days to clear. You are protected by the Direct Debit Guarantee.</p>`;
    if (m === 'pay_by_bank') return `<div class="field"><label for="pk1">Your bank</label><select id="pk1">${['Barclays', 'HSBC', 'Lloyds', 'NatWest', 'Santander', 'Nationwide', 'Monzo', 'Starling', 'Halifax', 'TSB', 'Other'].map((b) => `<option>${b}</option>`).join('')}</select></div><p class="tiny muted">Your banking app opens so you can approve ${money(total)}. No card needed.</p>`;
    return '';
  }
  function payBtnLabel(m, total) {
    return ({
      card: `${icon('lock')}Pay ${money(total)}`,
      apple_pay: `Pay with <span class="sp-brand">Apple Pay</span>`,
      google_pay: `Pay with <span class="sp-brand">Google Pay</span>`,
      paypal: `Pay with <span class="sp-brand">PayPal</span>`,
      klarna: `Pay ${money(split(total, 3)[0])} today with Klarna`,
      clearpay: `Pay ${money(split(total, 4)[0])} today with Clearpay`,
      bacs_debit: `${icon('lock')}Set up Direct Debit · ${money(total)}`,
      pay_by_bank: `Continue to your bank${icon('arrow')}`,
    })[m];
  }
  /* host: element to fill. res: shopCheckout/bookingHold result. */
  function payPanel(host, res, who) {
    const order = res.order || {}; const total = order.total != null ? order.total : 0;
    const ret = '/checkout/return?order=' + encodeURIComponent(order.id);
    if (res.paid || (total === 0 && order.payStatus === 'paid')) { go(ret); return; }
    if (DB.mode === 'live' && res.clientSecret) {
      host.innerHTML = `<div class="sp-pay"><div class="sp-pay-h"><span>${icon('lock')}Pay securely</span><b>${money(total)}</b></div>
        <div class="sp-stripe" id="stripeMount"><div class="sp-load" role="status"><span class="sp-spin" aria-hidden="true"></span>Loading the payment form</div></div>
        ${logosRow()}<p class="tiny muted sp-stay">You stay on our site. Payments are handled by Stripe.</p></div>`;
      (async () => {
        try {
          await loadStripe(); destroyStripe();
          const stripe = window.Stripe(res.publishableKey || (settings().shop || {}).publishableKey);
          const fn = stripe.createEmbeddedCheckoutPage || stripe.initEmbeddedCheckout;
          const co = await fn.call(stripe, { fetchClientSecret: async () => res.clientSecret });
          const mount = $('#stripeMount', host); if (!mount || !mount.isConnected) { try { co.destroy(); } catch (e) {} return; }
          mount.innerHTML = ''; co.mount('#stripeMount'); embedded = co;
        } catch (er) {
          const mount = $('#stripeMount', host);
          if (mount) mount.innerHTML = `<div class="sp-err" role="alert"><p>${esc(er.message || 'The payment form did not load.')}</p><button class="btn btn-sm" type="button" data-retrypay>Try again</button></div>`;
        }
      })();
      host.onclick = (e) => { if (e.target.closest('[data-retrypay]')) payPanel(host, res, who); };
      return;
    }
    let m = 'card';
    host.innerHTML = `<div class="sp-pay"><div class="sp-pay-h"><span>${icon('lock')}Pay securely</span><b>${money(total)}</b></div>
      <p class="sp-demo" role="note">${icon('shield')}${DEMO_NOTE}</p>
      <div class="sp-methods" role="radiogroup" aria-label="How would you like to pay?">${METHODS.map(([k, l, h, lg], i) => `<div class="sp-m${i ? '' : ' on'}" data-m="${k}"><label><input type="radio" name="pm" value="${k}" ${i ? '' : 'checked'}><span class="sp-dot" aria-hidden="true"></span><img src="assets/img/pay/logo-${lg}.png" alt=""><span class="sp-ml"><b>${l}</b><small>${h}</small></span></label><div class="sp-mp"><div><div class="sp-mp-in">${i ? '' : methodPanel(k, total, who)}</div></div></div></div>`).join('')}</div>
      <button class="btn btn-block sp-paybtn" type="button" id="spPay" data-m="card">${payBtnLabel('card', total)}</button>
      ${logosRow()}</div>`;
    host.onchange = (e) => {
      if (e.target.name !== 'pm') return; m = e.target.value;
      $$('.sp-m', host).forEach((x) => { const on = x.dataset.m === m; x.classList.toggle('on', on); const inn = $('.sp-mp-in', x); if (on) inn.innerHTML = methodPanel(m, total, who); });
      const b = $('#spPay', host); b.dataset.m = m; b.innerHTML = payBtnLabel(m, total);
      b.disabled = m === 'clearpay' && (total < 100 || total > 120000);
    };
    host.onclick = async (e) => {
      const b = e.target.closest('#spPay'); if (!b) return;
      if (m === 'bacs_debit') { const c = $('input[name=mandate]', host); if (c && !c.checked) { toast('Please tick the box to confirm you hold the account.', 'err'); c.focus(); return; } }
      b.disabled = true; b.innerHTML = `<span class="sp-spin" aria-hidden="true"></span>${m === 'pay_by_bank' ? 'Waiting for your bank' : m === 'bacs_debit' ? 'Setting up the Direct Debit' : 'Confirming payment'}`;
      try {
        await TB.sleep(RM.matches ? 200 : 1100);
        await DB.call('demoPay', { orderId: order.id, method: 'demo_' + m });
        go(ret);
      } catch (er) { b.disabled = false; b.innerHTML = payBtnLabel(m, total); toast(er.message || 'The payment did not go through.', 'err'); }
    };
  }
  const stepsBar = (n, of, label) => `<div class="sp-steps" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><span class="tag sp-steptag">Step ${n} of ${of}<span class="sr">: ${esc(label)}</span></span>`;

  function summaryHtml(q, { title = 'Order summary', extra = '' } = {}) {
    const lines = q.lines || [];
    return `<h2>${title}</h2><ul class="sp-sum">${lines.map((l) => { const p = prod(l.id); const ot = p ? optText(p, l.opts) : ''; return `<li><span><b>${esc(l.name)}</b>${l.qty > 1 ? ` <span class="muted">× ${l.qty}</span>` : ''}${ot ? `<small>${esc(ot)}</small>` : ''}</span><b>${money((l.total != null ? l.total : l.price * l.qty))}</b></li>`; }).join('')}</ul>
      <dl class="sp-tot"><div><dt>Subtotal</dt><dd>${money(q.subtotal)}</dd></div>${q.delivery !== 'none' && q.shipping != null ? `<div><dt>${q.delivery === 'post' ? 'Postage' : 'Collect at the centre'}</dt><dd>${q.shipping ? money(q.shipping) : 'Free'}</dd></div>` : ''}${q.discount ? `<div class="disc"><dt>Voucher</dt><dd>-${money(q.discount)}</dd></div>` : ''}<div class="grand"><dt>Total</dt><dd>${money(q.total)}</dd></div></dl>${extra}`;
  }

  /* ---------------- #/checkout ---------------- */
  async function quote(items, deliveryMode, voucher) {
    try {
      const q = await DB.call('shopQuote', { items, delivery: deliveryMode, voucher: voucher || '' });
      return Object.assign({ delivery: deliveryMode }, q);
    } catch (er) {
      if (!/unknown action/i.test(er.message || '')) throw er;
      const rows = resolved(), sub = subtotalOf(rows), d = delivery();
      const ship = deliveryMode === 'post' ? (d.freeOver && sub >= d.freeOver ? 0 : d.post) : 0;
      return { lines: rows.map((r) => ({ id: r.p.id, name: r.p.name, qty: r.qty, price: r.unit, opts: r.opts })), subtotal: sub, shipping: ship, discount: 0, total: sub + ship, delivery: deliveryMode, errors: [] };
    }
  }
  function whoFromSession() {
    const u = me(); if (!u) return {};
    const f = u.familyId ? DB.get('families', u.familyId) : null;
    const kid = f ? DB.where('students', (s) => s.familyId === f.id)[0] : null;
    return { name: u.name || (f && f.parentName) || '', email: u.email || (f && f.email) || '', phone: (f && f.phone) || u.phone || '', child: kid ? String(kid.name || '').split(' ')[0] : '', year: kid ? kid.year : '' };
  }
  route('/checkout', () => {
    const host = document.createElement('div');
    const rows = resolved();
    if (!rows.length) {
      host.innerHTML = `${head('Checkout', '', { crumbs: [['#/shop', 'Shop'], [null, 'Checkout']], compact: true })}<section class="sec"><div class="wrap">${emptyBlock('Your basket is empty, so there is nothing to pay for yet.', `<a class="btn" href="#/shop">Browse the shop${icon('arrow')}</a>`)}</div></section>`;
      return host;
    }
    const needsPost = rows.some((r) => isPhysical(r.p));
    const d = delivery();
    const st = { step: 1, quote: null, data: Object.assign({ delivery: needsPost ? 'collect' : 'none', voucher: '' }, whoFromSession()) };
    host.innerHTML = `${head('Checkout', 'Two short steps. Your details first, then payment on this page.', { crumbs: [['#/shop', 'Shop'], ['#/basket', 'Basket'], [null, 'Checkout']], compact: true })}
      <section class="sec sp-sec"><div class="wrap"><div class="sp-co"><div class="sp-co-main" id="coMain"></div><aside class="sp-sumcard sp-co-sum" id="coSum" aria-live="polite"></aside></div>${EXAMPLE}</div></section>`;
    const items = () => basket().map((x) => ({ id: x.id, qty: x.qty, opts: x.opts || {} }));
    const refresh = async () => {
      const sum = $('#coSum', host); sum.classList.add('busy');
      try {
        st.quote = await quote(items(), st.data.delivery, st.data.voucher);
        sum.innerHTML = summaryHtml(st.quote, { extra: st.quote.errors && st.quote.errors.length ? `<div class="sp-err" role="alert">${st.quote.errors.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : '' });
        const t = $('[data-cototal]', host); if (t) t.textContent = money(st.quote.total);
      } catch (er) { sum.innerHTML = `<div class="sp-err" role="alert"><p>${esc(er.message)}</p></div>`; }
      sum.classList.remove('busy');
    };
    const anim = (el) => { if (!RM.matches && el.firstElementChild) el.firstElementChild.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' }); };
    const drawDetails = () => {
      const x = st.data, el = $('#coMain', host);
      el.innerHTML = `<div class="sp-stepwrap">${stepsBar(1, 2, 'Your details')}<h2 class="sp-h2">Your details</h2>
        <form class="form" id="coForm" novalidate>
          ${field({ name: 'name', label: 'Your name', req: true, value: x.name || '', attrs: 'autocomplete="name"' })}
          ${field({ name: 'phone', label: 'Mobile', type: 'tel', req: true, value: x.phone || '', attrs: 'autocomplete="tel"', hint: 'We text you when it is ready to collect.' })}
          ${field({ name: 'email', label: 'Email', type: 'email', req: true, value: x.email || '', full: true, attrs: 'autocomplete="email"', hint: 'Your receipt and any download links go here.' })}
          ${needsPost ? `<fieldset class="full sp-fs"><legend>Collect or post?</legend><div class="radio-cards"><label><input type="radio" name="delivery" value="collect" ${x.delivery === 'collect' ? 'checked' : ''}><span>Collect at the centre</span><small>Free. We text you when it is ready.</small></label><label><input type="radio" name="delivery" value="post" ${x.delivery === 'post' ? 'checked' : ''}><span>Post it to me</span><small>${money(d.post)}${d.freeOver ? `, free over ${money(d.freeOver, { whole: true })}` : ''}. Royal Mail, sent within 2 working days.</small></label></div></fieldset>
          <div class="full sp-addr" id="coAddr" ${x.delivery === 'post' ? '' : 'hidden'}><div class="form">${field({ name: 'line1', label: 'Address line 1', req: true, value: x.line1 || '', full: true, attrs: 'autocomplete="address-line1"' })}${field({ name: 'line2', label: 'Address line 2', value: x.line2 || '', full: true, attrs: 'autocomplete="address-line2"' })}${field({ name: 'town', label: 'Town or city', req: true, value: x.town || '', attrs: 'autocomplete="address-level2"' })}${field({ name: 'postcode', label: 'Postcode', req: true, value: x.postcode || '', attrs: 'autocomplete="postal-code" style="text-transform:uppercase"' })}</div></div>` : `<p class="full small muted sp-nopost">${icon('mail')}Nothing to post or collect. Downloads are emailed and marking is arranged by email.</p>`}
          <div class="full field sp-vou"><label for="coV">Gift voucher code <span class="opt">(optional)</span></label><div class="sp-vrow"><input id="coV" name="voucher" value="${esc(x.voucher || '')}" autocomplete="off" style="text-transform:uppercase"><button class="btn btn-ghost btn-sm" type="button" id="coVBtn">Apply</button></div></div>
          <div class="actions center full"><button class="btn btn-block sp-cta">Continue to payment · <span data-cototal>${st.quote ? money(st.quote.total) : ''}</span>${icon('arrow')}</button><a class="link small" href="#/basket">Back to the basket</a></div>
        </form></div>`;
      anim(el);
      const addr = $('#coAddr', el);
      if (addr) $$('input', addr).forEach((i) => { i.dataset.req = i.required ? '1' : ''; i.required = i.required && x.delivery === 'post'; });
    };
    host.addEventListener('change', async (e) => {
      if (e.target.name === 'delivery') {
        st.data.delivery = e.target.value; const a = $('#coAddr', host);
        if (a) { const on = st.data.delivery === 'post'; a.hidden = !on; $$('input', a).forEach((i) => { i.required = on && i.dataset.req === '1'; }); if (on && !RM.matches) a.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }); }
        refresh();
      }
    });
    host.addEventListener('click', async (e) => {
      if (e.target.closest('#coVBtn')) {
        const v = $('#coV', host).value.trim().toUpperCase(); st.data.voucher = v; await refresh();
        const errs = (st.quote && st.quote.errors) || [];
        if (!v) toast('Voucher removed', 'info'); else if (st.quote && st.quote.discount) toast(`Voucher applied: ${money(st.quote.discount)} off`); else toast(errs[0] || 'That voucher code is not valid.', 'err');
      }
      if (e.target.closest('[data-coback]')) { destroyStripe(); st.step = 1; drawDetails(); refresh(); }
    });
    host.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; if (f.id !== 'coForm') return;
      if (!f.checkValidity()) { f.reportValidity(); return; }
      Object.assign(st.data, formData(f)); st.data.voucher = (st.data.voucher || '').toUpperCase();
      if (st.data.postcode) st.data.postcode = st.data.postcode.toUpperCase();
      const btn = $('.sp-cta', f); btn.disabled = true;
      try {
        const x = st.data;
        const res = await DB.call('shopCheckout', { items: items(), delivery: x.delivery, address: x.delivery === 'post' ? { line1: x.line1, line2: x.line2 || '', town: x.town, postcode: x.postcode } : null, name: x.name, email: x.email, phone: x.phone, voucher: x.voucher });
        if (res.errors && res.errors.length) throw new Error(res.errors[0]);
        if (res.order) st.quote = Object.assign({}, st.quote || {}, { lines: res.order.lines || (st.quote && st.quote.lines), subtotal: res.order.subtotal, shipping: res.order.shipping, discount: res.order.discount, total: res.order.total, delivery: res.order.delivery || x.delivery });
        st.step = 2;
        const el = $('#coMain', host);
        el.innerHTML = `<div class="sp-stepwrap">${stepsBar(2, 2, 'Pay')}<h2 class="sp-h2">Pay and confirm</h2><p class="small muted sp-orderno">Order ${esc((res.order && res.order.number) || '')} for ${esc(x.name)}. <button type="button" class="link sp-linkbtn" data-coback>Change details</button></p><div id="coPay"></div></div>`;
        anim(el);
        $('#coSum', host).innerHTML = summaryHtml(st.quote);
        payPanel($('#coPay', el), res, x);
        scrollTo({ top: el.getBoundingClientRect().top + scrollY - 100, behavior: RM.matches ? 'auto' : 'smooth' });
      } catch (er) { btn.disabled = false; toast(er.message || 'That did not go through. Please try again.', 'err'); }
    });
    setTimeout(() => { drawDetails(); refresh(); });
    return host;
  }, { title: 'Checkout' });

  /* ---------------- #/checkout/return ---------------- */
  function bookingOf(order, line) {
    const b = order.booking || (order.bookings && order.bookings[0]) || (line && line.bookingId && DB.get('bookings', line.bookingId)) || null;
    if (!b) return null;
    const s = b.serviceId ? DB.get('services', b.serviceId) : null;
    return Object.assign({}, b, { serviceName: b.serviceName || b.service || (s && s.name) || (line && line.name) || 'Consultation', mins: b.mins || (s && s.mins) });
  }
  function nextFor(l, order) {
    const p = prod(l.id);
    const fulfil = l.fulfil || (p && p.fulfil), kind = l.kind || (p && p.kind);
    if (l.bookingId || kind === 'service' || kind === 'booking' || l.queue === 'bookings') return null;
    if (l.status === 'cancelled') return ['close', 'Cancelled.'];
    if (fulfil === 'made') return ['clock', `Made to order. Ready in about ${(p && p.leadDays) || 5} working days, then ${order.delivery === 'post' ? 'we post it' : 'we text you to collect it'}.`];
    if (fulfil === 'email') return ['mail', kind === 'voucher' ? `The voucher code is on its way to ${order.email || 'your email'} now.` : `Emailed to ${order.email || 'you'} now. Check your junk folder if it has not arrived in 10 minutes.`];
    if (fulfil === 'tutor') return ['upload', 'Upload the script from the email we just sent, or bring it to the centre. A tutor marks it within 5 working days.'];
    if (order.delivery === 'post') return ['send', 'Posted within 2 working days, Royal Mail.'];
    return ['pin', 'Collect at the centre when we text you that it is ready.'];
  }
  function bookingCard(b) {
    const s = new Date(b.start), e = b.end ? new Date(b.end) : new Date(s.getTime() + (b.mins || 30) * 60000);
    const where = b.mode === 'online' ? 'Online, in the TutorBook classroom. We email the link the day before.' : `At the centre: ${B.contact.address || ''}`;
    const when = `${fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long' })} at ${fmtTime(s)}`;
    const txt = `Hi TutorBook, I've booked ${b.serviceName}${b.child ? ' for ' + b.child : ''} on ${when}${b.number ? ' (booking ' + b.number + ')' : ''}.`;
    return `<div class="sp-bk">
      <div class="sp-bk-date"><span>${fmtDate(s, { weekday: 'short' })}</span><b>${s.getDate()}</b><span>${fmtDate(s, { month: 'short' })}</span></div>
      <div class="sp-bk-i"><h3>${esc(b.serviceName)}</h3><p><b>${fmtTime(s)} to ${fmtTime(e)}</b>${b.child ? ` · for ${esc(b.child)}` : ''}</p><p class="small muted">${esc(where)}</p>${b.number ? `<p class="tiny muted">Booking ${esc(b.number)}</p>` : ''}</div>
      <div class="sp-bk-a"><a class="btn btn-sm" href="${gcalLink({ title: 'TutorBook: ' + b.serviceName, start: s, end: e, details: `${b.serviceName}${b.number ? ', booking ' + b.number : ''}. Free to move up to ${moveHours()} hours before.`, location: b.mode === 'online' ? 'Online classroom' : (B.contact.address || '') })}" download="tutorbook-booking.ics">${icon('calendar')}Add to your calendar</a><a class="btn btn-ghost btn-sm" href="${waLink(txt)}">${icon('chat')}Message us</a></div>
      <p class="tiny muted sp-bk-n">Need to move it? Free up to ${moveHours()} hours before. Call ${esc(B.contact.phone || 'us')} or use the parent app.</p></div>`;
  }
  route('/checkout/return', ({ query }) => {
    const host = document.createElement('div');
    host.innerHTML = `${head('Thank you', '', { crumbs: [[null, 'Order confirmation']], compact: true })}<section class="sec sp-sec"><div class="wrap narrow" id="retW"><div class="sp-load" role="status"><span class="sp-spin" aria-hidden="true"></span>Checking your payment</div></div></section>`;
    let tries = 0;
    const load = async () => {
      const w = $('#retW', host); if (!w || !w.isConnected) return;
      let order;
      try { order = (await DB.call('orderStatus', { orderId: query.order, sessionId: query.session_id || '' })).order; }
      catch (er) { w.innerHTML = `<div class="sp-err" role="alert"><p>${esc(er.message || 'We could not find that order.')}</p></div><p class="center"><a class="btn" href="#/shop">Back to the shop</a></p>`; return; }
      if (!order) { w.innerHTML = emptyBlock('We could not find that order. If you paid, we have it and will email you.', `<a class="btn" href="#/contact">Contact us</a>`); return; }
      const ps = order.payStatus;
      if (ps === 'awaiting' && tries < 6) { tries++; setTimeout(load, 2000); return; }
      const ok = ps === 'paid' || ps === 'processing';
      if (ok && (order.lines || []).some((l) => !(l.bookingId || l.kind === 'service' || l.kind === 'booking' || l.queue === 'bookings'))) clear();
      const bkLines = (order.lines || []).filter((l) => l.bookingId || l.kind === 'service' || l.kind === 'booking' || l.queue === 'bookings');
      const shopLines = (order.lines || []).filter((l) => !bkLines.includes(l));
      const bks = bkLines.map((l) => bookingOf(order, l)).filter(Boolean);
      if (!bkLines.length && order.booking) bks.push(bookingOf(order, null));
      const u = me();
      const h1 = $('.sp-head h1', host);
      if (h1) h1.textContent = ps === 'failed' ? 'Payment did not go through' : ps === 'awaiting' ? 'Waiting for your payment' : bks.length && !shopLines.length ? 'You are booked in' : 'Thank you, order placed';
      let top;
      if (ps === 'failed') top = `<div class="sp-err" role="alert"><p>The payment was declined or cancelled, so nothing was taken. ${bks.length ? 'The time is no longer held.' : 'Your basket is still saved.'}</p></div><div class="hero-ctas"><a class="btn" href="${bks.length ? '#/consultation' : '#/checkout'}">Try again${icon('arrow')}</a><a class="btn btn-ghost" href="#/contact">Contact us</a></div>`;
      else if (ps === 'awaiting') top = `<div class="sp-note-box">${icon('clock')}<p>We have not heard back from the payment provider yet. If you finished paying, this page updates on its own, and we email you either way.</p></div><button class="btn btn-ghost btn-sm" type="button" data-recheck>${icon('refresh')}Check again</button>`;
      else top = `<div class="sp-tick" aria-hidden="true">${icon('check')}</div><p class="lead">Order <b>${esc(order.number || '')}</b>. ${order.email ? `A receipt is on its way to ${esc(order.email)}.` : ''}</p>${ps === 'processing' ? `<div class="sp-note-box">${icon('clock')}<p>You paid by Bacs Direct Debit, which takes 3 working days to clear. We start on your order as soon as it has.</p></div>` : ''}`;
      w.innerHTML = `<div class="sp-ret" data-reveal>${top}
        ${ps !== 'failed' && bks.length ? `<h2 class="sp-h2">Your booking</h2>${bks.map(bookingCard).join('')}` : ''}
        ${ps !== 'failed' && shopLines.length ? `<h2 class="sp-h2">What happens next</h2><ul class="sp-next">${shopLines.map((l) => { const n = nextFor(l, order); return `<li><span class="sp-next-ic">${icon(n ? n[0] : 'check')}</span><div><b>${esc(l.name)}${l.qty > 1 ? ` × ${l.qty}` : ''}</b><p>${esc(n ? n[1] : '')}</p></div><span class="sp-next-p">${money((l.price || 0) * (l.qty || 1))}</span></li>`; }).join('')}</ul>` : ''}
        ${ps !== 'failed' ? `<dl class="sp-tot sp-ret-tot">${order.shipping ? `<div><dt>Postage</dt><dd>${money(order.shipping)}</dd></div>` : ''}${order.discount ? `<div class="disc"><dt>Voucher</dt><dd>-${money(order.discount)}</dd></div>` : ''}<div class="grand"><dt>${ps === 'paid' ? 'Paid' : 'Total'}</dt><dd>${money(order.total)}</dd></div></dl>` : ''}
        ${DB.mode !== 'live' && ps !== 'failed' ? `<p class="tiny muted">${DEMO_NOTE}</p>` : ''}
        <div class="hero-ctas">${u && u.role === 'parent' ? `<a class="btn" href="#/portal/orders">See your orders and bookings${icon('arrow')}</a>` : ''}${shopLines.length || ps === 'failed' ? `<a class="btn ${u && u.role === 'parent' ? 'btn-ghost' : ''}" href="#/shop">Back to the shop</a>` : `<a class="btn ${u && u.role === 'parent' ? 'btn-ghost' : ''}" href="#/">Back to the home page</a>`}<a class="btn btn-ghost" href="${waLink(`Hi TutorBook, a question about order ${order.number || ''}.`)}" target="_blank" rel="noopener">${icon('whatsapp')}WhatsApp us</a></div></div>`;
      hydrate(w);
    };
    host.addEventListener('click', (e) => { if (e.target.closest('[data-recheck]')) { tries = 0; load(); } });
    setTimeout(load);
    return host;
  }, { title: 'Order confirmation' });

  /* ---------------- #/consultation ---------------- */
  route('/services', () => { setTimeout(() => go('/consultation', { replace: true })); return '<section class="sec"></section>'; }, { title: 'Consultations' });

  function creditLine(s) {
    const parts = [`${money(s.price)} to book.`];
    if (s.credit && s.credit >= s.price) parts.push('It comes off your first month if you join.');
    else if (s.credit) parts.push(`${money(s.credit)} of it comes off your first month if you join.`);
    parts.push(`Free to move up to ${moveHours()} hours before.`);
    return parts.join(' ');
  }
  const modeText = (m) => (m === 'online' ? 'online' : m === 'centre' ? 'at the centre' : 'at the centre or online');
  const whoText = (s) => s.who || 'a senior tutor';
  async function getSlots(svc) {
    const b = bookingCfg() || {}; const days = b.maxDaysAhead || 28; const from = isoDay(new Date());
    try { return await DB.call('bookingSlots', { serviceId: svc.id, from, days }); }
    catch (er) {
      if (!/unknown action/i.test(er.message || '')) throw er;
      const L = window.TBShopLogic;
      if (L && typeof L.bookingSlots === 'function') { try { const r = L.bookingSlots({ serviceId: svc.id, from, days }); if (r && r.days) return r; } catch (e) {} }
      return localSlots(svc, from, days);
    }
  }
  function localSlots(svc, from, days) {
    const b = bookingCfg(); if (!b || !b.week) return { days: [] };
    const now = Date.now(), minT = now + (b.minNoticeHours != null ? b.minNoticeHours : 24) * 36e5;
    const taken = DB.all('bookings').filter((x) => ['confirmed', 'attended'].includes(x.status) || (x.status === 'held' && new Date(x.holdUntil).getTime() > now));
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], out = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(from + 'T00:00:00'); d.setDate(d.getDate() + i);
      const key = isoDay(d); if ((b.blocked || []).includes(key)) continue;
      const wins = b.week[names[d.getDay()]] || []; if (!wins.length) continue;
      const slots = [];
      wins.forEach(([a, z]) => {
        const [ah, am] = a.split(':').map(Number), [zh, zm] = z.split(':').map(Number);
        const end = new Date(d); end.setHours(zh, zm, 0, 0);
        let t = new Date(d); t.setHours(ah, am, 0, 0);
        while (t.getTime() + (svc.mins || 30) * 6e4 <= end.getTime()) {
          const st = t.getTime(), en = st + (svc.mins || 30) * 6e4;
          const clash = taken.some((x) => new Date(x.start).getTime() < en && new Date(x.end).getTime() > st);
          slots.push({ start: new Date(st).toISOString(), ok: st >= minT && !clash });
          t = new Date(st + (b.slotMins || 30) * 6e4);
        }
      });
      out.push({ date: key, slots });
    }
    return { days: out };
  }

  route('/consultation', ({ query }) => {
    const host = document.createElement('div');
    const svcs = services();
    const pre = query.s && svcs.find((s) => s.id === query.s);
    const st = { step: pre ? 2 : 1, svc: pre || null, slots: null, day: null, start: null, mode: pre && pre.mode !== 'either' ? pre.mode : '', data: whoFromSession(), hold: null };
    host.innerHTML = `${head('Book a consultation', 'Start with an initial consultation, at the centre or online. We talk about where your child is now and what would help most.', { crumbs: [[null, 'Book a consultation']], compact: true })}
      <section class="sec sp-sec"><div class="wrap" id="csW"></div></section>
      <section class="sec sec-sun sp-why"><div class="wrap narrow center"><h2 class="split">Why we charge to book</h2><p class="lead" data-reveal>A booking holds a senior tutor's time just for your child, so we ask for a small fee up front. If you join, it comes off your first month. If something comes up, you can move it for free up to ${moveHours()} hours before.</p></div></section>
      ${explore([['#/book', 'Free trial lesson'], ['#/level-check', 'Free level check'], ['#/shop', 'Shop'], ['#/prices', 'Prices']])}`;
    const W = () => $('#csW', host);
    const anim = (el) => { if (!RM.matches && el.firstElementChild) el.firstElementChild.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' }); };
    const top = () => { const el = W(); if (el && el.getBoundingClientRect().top < 60) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 100, behavior: RM.matches ? 'auto' : 'smooth' }); };
    const svcBox = (s) => `<div class="sp-svcbox"><div class="sp-mins"><b>${esc(s.mins)}</b><span>min</span></div><div><b>${esc(s.name)}</b><small>${esc(s.mins)} minutes with ${esc(whoText(s))}, ${esc(modeText(st.mode || s.mode))}</small></div><button type="button" class="link sp-linkbtn" data-to="1">Change</button></div>`;

    const step1 = () => {
      if (!svcs.length) { W().innerHTML = emptyBlock('Online booking opens soon. Call us and we will book you in by phone.', `<a class="btn" href="tel:${esc(B.contact.phoneIntl || '')}">${icon('phone')}Call ${esc(B.contact.phone || 'us')}</a>`); return; }
      const big = svcs.find((s) => s.id === 'svc-consultation') || svcs.find((s) => /initial consultation/i.test(s.name)) || svcs.find((s) => s.hero) || svcs.find((s) => s.featured) || svcs[0];
      const second = svcs.find((s) => s !== big && (s.hero || /diagnostic/i.test(s.name))) || svcs.find((s) => s !== big && s.featured);
      const isCons = /consultation/i.test(big.name);
      const rest = svcs.filter((s) => s !== big && s !== second);
      W().innerHTML = `<div class="sp-stepwrap center">${stepsBar(1, 4, 'Choose')}<h2 class="sp-h2">What would you like to book?</h2></div>
        <article class="sp-feat" data-reveal>
          <div class="sp-feat-l"><span class="tag sun">Where we suggest you start</span><h3>${esc(big.name)}</h3><div class="sp-feat-p">${money(big.price)}<small>${esc(big.mins)} minutes</small></div><p>${esc(big.short || '')}</p><button class="btn btn-sun" type="button" data-svc="${esc(big.id)}">Choose a time${icon('arrow')}</button><p class="tiny sp-feat-c">${esc(creditLine(big))}</p></div>
          <div class="sp-feat-r">
            <div><span class="sp-n">1</span><h4>What happens</h4><p>${esc(big.desc || `Your child works through short tasks with ${whoText(big)} while you wait or join in.`)}</p></div>
            <div><span class="sp-n">2</span><h4>Who runs it</h4><p>${esc(whoText(big).replace(/^./, (c) => c.toUpperCase()))}, ${esc(modeText(big.mode))}. ${isCons ? 'Bring any questions you have.' : 'You can stay for the end and ask anything.'}</p></div>
            <div><span class="sp-n">3</span><h4>What you get afterwards</h4><p>${isCons ? 'Clear advice on the right class, tutor or course for your child and what to do first. No pressure to sign up on the day.' : 'A written plan: where your child is now, the gaps that matter most and what we would do about them. Yours to keep, whether or not you join.'}</p></div>
          </div></article>
        ${second ? `<article class="sp-second" data-reveal><div class="sp-mins"><b>${esc(second.mins)}</b><span>min</span></div><div class="sp-second-t"><h3>${esc(second.name)}</h3><p>${esc(second.short || second.desc || '')}</p><p class="tiny muted">${esc(creditLine(second))}</p></div><div class="sp-second-a"><b class="sp-pr">${money(second.price)}</b><button class="btn btn-sm" type="button" data-svc="${esc(second.id)}">Choose${icon('arrow')}</button></div></article>` : ''}
        ${rest.length ? `<h3 class="sp-also">Other sessions</h3><ul class="sp-svclist">${rest.map((s, i) => `<li data-reveal style="--i:${i % 3}"><button type="button" data-svc="${esc(s.id)}"><span class="sp-sl-t"><b>${esc(s.name)}</b><small>${esc(s.short || '')}</small><span class="sp-sl-m">${icon('clock')}${esc(s.mins)} min · ${esc(modeText(s.mode))}</span></span><span class="sp-sl-p">${money(s.price)}<small>Choose</small>${icon('chev')}</span></button></li>`).join('')}</ul>` : ''}
        ${EXAMPLE}`;
      hydrate(W());
    };
    const step2 = async () => {
      const s = st.svc;
      W().innerHTML = `<div class="sp-stepwrap sp-narrow center">${stepsBar(2, 4, 'Pick a time')}<h2 class="sp-h2">Pick a time</h2>${svcBox(s)}<div id="csSlots"><div class="sp-load" role="status"><span class="sp-spin" aria-hidden="true"></span>Finding free times</div></div></div>`;
      anim(W());
      try { if (!st.slots || st.slots.svc !== s.id) st.slots = Object.assign(await getSlots(s), { svc: s.id }); }
      catch (er) { $('#csSlots', host).innerHTML = `<div class="sp-err" role="alert"><p>${esc(er.message)}</p></div>`; return; }
      drawSlots();
    };
    const drawSlots = () => {
      const s = st.svc, el = $('#csSlots', host); if (!el) return;
      const days = (st.slots.days || []).filter((d) => d.slots && d.slots.length);
      if (!days.length) { el.innerHTML = emptyBlock(`No free times in the next few weeks. Call ${esc(B.contact.phone || 'us')} and we will find one.`, ''); return; }
      if (!st.day || !days.find((d) => d.date === st.day)) st.day = (days.find((d) => d.slots.some((x) => x.ok)) || days[0]).date;
      const cur = days.find((d) => d.date === st.day);
      const month = fmtDate(cur.date + 'T12:00:00', { month: 'long', year: 'numeric' });
      el.innerHTML = `<p class="sp-month" aria-live="polite">${month}</p>
        <div class="sp-days" role="radiogroup" aria-label="Day">${days.map((d) => { const dt = new Date(d.date + 'T12:00:00'); const free = d.slots.some((x) => x.ok); return `<button type="button" role="radio" aria-checked="${d.date === st.day}" data-day="${d.date}" ${free ? '' : 'disabled'} aria-label="${fmtDate(dt, { weekday: 'long', day: 'numeric', month: 'long' })}${free ? '' : ', full'}"><span>${fmtDate(dt, { weekday: 'short' })}</span><b>${dt.getDate()}</b>${free ? '' : '<small>Full</small>'}</button>`; }).join('')}</div>
        <fieldset class="sp-times"><legend class="sr">Time on ${fmtDate(cur.date + 'T12:00:00', { weekday: 'long', day: 'numeric', month: 'long' })}</legend>${cur.slots.map((x) => `<label class="${x.ok ? '' : 'off'}"><input type="radio" name="slot" value="${esc(x.start)}" ${x.ok ? '' : 'disabled'} ${st.start === x.start ? 'checked' : ''}><span>${fmtTime(x.start)}${x.ok ? '' : '<span class="sr"> taken</span>'}</span></label>`).join('')}</fieldset>
        ${s.mode === 'either' ? `<fieldset class="sp-fs sp-modes"><legend>Where?</legend><div class="radio-cards"><label><input type="radio" name="mode" value="centre" ${st.mode === 'centre' ? 'checked' : ''}><span>At the centre</span><small>${esc(B.contact.addressShort || 'Our centre')}</small></label><label><input type="radio" name="mode" value="online" ${st.mode === 'online' ? 'checked' : ''}><span>Online</span><small>In our own classroom, nothing to install</small></label></div></fieldset>` : ''}
        <p class="sp-cnote">${esc(creditLine(s))}</p>
        <button class="btn btn-block" type="button" id="csNext2" ${st.start && st.mode ? '' : 'disabled'}>Continue · ${money(s.price)}${icon('arrow')}</button>
        <p class="tiny muted" id="csHint" aria-live="polite">${!st.start ? 'Pick a time to carry on.' : !st.mode ? 'Choose the centre or online.' : ''}</p>`;
      const on = $('.sp-days [aria-checked=true]', el); if (on) { const sc = on.parentElement; sc.scrollLeft = on.offsetLeft - sc.clientWidth / 2 + on.offsetWidth / 2; }
    };
    const step3 = () => {
      const s = st.svc, x = st.data, t = new Date(st.start);
      W().innerHTML = `<div class="sp-stepwrap sp-narrow center">${stepsBar(3, 4, 'Your details')}<h2 class="sp-h2">Your details</h2>
        <div class="sp-svcbox"><div class="sp-mins"><b>${t.getDate()}</b><span>${fmtDate(t, { month: 'short' })}</span></div><div><b>${esc(s.name)}</b><small>${fmtDate(t, { weekday: 'long' })} at ${fmtTime(t)}, ${esc(modeText(st.mode))}</small></div><button type="button" class="link sp-linkbtn" data-to="2">Change</button></div>
        <form class="form" id="csForm" novalidate>
          ${field({ name: 'name', label: 'Your name', req: true, value: x.name || '', attrs: 'autocomplete="name"' })}
          ${field({ name: 'phone', label: 'Mobile', type: 'tel', req: true, value: x.phone || '', attrs: 'autocomplete="tel"' })}
          ${field({ name: 'email', label: 'Email', type: 'email', req: true, value: x.email || '', full: true, attrs: 'autocomplete="email"' })}
          ${field({ name: 'child', label: "Child's first name", req: true, value: x.child || '' })}
          ${field({ name: 'year', label: 'Year group', type: 'select', req: true, opts: YEARS, value: x.year || 'Year 10' })}
          ${field({ name: 'subject', label: 'Subject', type: 'select', req: true, opts: SUBJECTS, value: x.subject || SUBJECTS[0], full: true })}
          ${field({ name: 'notes', label: 'Anything we should know?', type: 'textarea', value: x.notes || '', full: true, ph: 'For example a target grade, SEN, or what is worrying you' })}
          <div class="full">${field({ name: 'consent', label: 'I am the parent or guardian and I agree to TutorBook using these details for this booking. See the <a class="link" href="#/privacy">privacy notice</a>.', type: 'checkbox', req: true, value: !!x.consent })}</div>
          <div class="actions full center"><button class="btn btn-block">Continue to payment · ${money(s.price)}${icon('arrow')}</button><button type="button" class="link sp-linkbtn small" data-to="2">Back to times</button></div>
        </form></div>`;
      anim(W());
    };
    const step4 = (res) => {
      const s = st.svc, t = new Date(st.start); const b = res.booking || {};
      W().innerHTML = `<div class="sp-co sp-co-bk"><div class="sp-co-main"><div class="sp-stepwrap">${stepsBar(4, 4, 'Pay')}<h2 class="sp-h2">Pay and confirm</h2>
        ${b.holdUntil ? `<p class="sp-hold" aria-live="polite">${icon('timer')}<span>We are holding ${fmtTime(t)} for you for <b data-hold>${Math.max(0, Math.ceil((new Date(b.holdUntil) - Date.now()) / 60000))} minutes</b>.</span></p>` : ''}
        <div id="csPay"></div></div></div>
        <aside class="sp-sumcard sp-co-sum">${summaryHtml({ lines: (res.order && res.order.lines) || [{ name: s.name, qty: 1, price: s.price }], subtotal: res.order ? res.order.subtotal : s.price, delivery: 'none', discount: res.order ? res.order.discount : 0, total: res.order ? res.order.total : s.price }, { title: 'Your booking', extra: `<p class="small sp-sum-when">${icon('calendar')}${fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' })} at ${fmtTime(t)}<br>${icon('pin')}${esc(st.mode === 'online' ? 'Online classroom' : 'At the centre')}</p><p class="tiny muted">${esc(creditLine(s))}</p><button type="button" class="link sp-linkbtn small" data-to="3">Change details</button>` })}</aside></div>`;
      anim(W());
      payPanel($('#csPay', host), res, st.data);
      if (b.holdUntil) {
        const iv = setInterval(() => {
          const el = $('[data-hold]', host); if (!el) { clearInterval(iv); return; }
          const mins = Math.ceil((new Date(b.holdUntil) - Date.now()) / 60000);
          if (mins <= 0) { clearInterval(iv); destroyStripe(); el.closest('.sp-hold').innerHTML = `${icon('clock')}<span>The hold has run out. <button type="button" class="link sp-linkbtn" data-to="2">Pick a time again</button></span>`; const pay = $('#csPay', host); if (pay) pay.innerHTML = ''; }
          else el.textContent = mins + (mins === 1 ? ' minute' : ' minutes');
        }, 15000);
      }
    };
    const show = (n) => { st.step = n; if (n === 1) step1(); if (n === 2) step2(); if (n === 3) step3(); top(); };

    host.addEventListener('click', (e) => {
      const sv = e.target.closest('[data-svc]'); if (sv) { st.svc = svcs.find((s) => s.id === sv.dataset.svc); st.start = null; st.mode = st.svc.mode === 'either' ? '' : st.svc.mode; history.replaceState(null, '', '#/consultation?s=' + encodeURIComponent(st.svc.id)); show(2); return; }
      const to = e.target.closest('[data-to]'); if (to) { destroyStripe(); if (+to.dataset.to === 2) st.slots = null; show(+to.dataset.to); return; }
      const dy = e.target.closest('[data-day]'); if (dy && !dy.disabled) { st.day = dy.dataset.day; st.start = null; drawSlots(); const g = $('.sp-times', host); if (g && !RM.matches) g.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); const nb = $(`[data-day="${st.day}"]`, host); nb && nb.focus({ preventScroll: true }); return; }
      if (e.target.closest('#csNext2')) { if (st.start && st.mode) show(3); }
    });
    host.addEventListener('keydown', (e) => {
      const dy = e.target.closest('[data-day]'); if (!dy || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const all = $$('[data-day]:not([disabled])', host); const i = all.indexOf(dy); const n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      if (n) { e.preventDefault(); n.click(); }
    });
    host.addEventListener('change', (e) => {
      if (e.target.name === 'slot') st.start = e.target.value;
      if (e.target.name === 'mode') st.mode = e.target.value;
      if (e.target.name === 'slot' || e.target.name === 'mode') { const b = $('#csNext2', host); if (b) b.disabled = !(st.start && st.mode); const h = $('#csHint', host); if (h) h.textContent = !st.start ? 'Pick a time to carry on.' : !st.mode ? 'Choose the centre or online.' : ''; }
    });
    host.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; if (f.id !== 'csForm') return;
      if (!f.checkValidity()) { f.reportValidity(); return; }
      Object.assign(st.data, formData(f));
      const btn = $('button.btn', f); btn.disabled = true;
      try {
        const x = st.data;
        const res = await DB.call('bookingHold', { serviceId: st.svc.id, start: st.start, mode: st.mode, name: x.name, email: x.email, phone: x.phone, child: x.child, year: x.year, subject: x.subject, notes: x.notes || '' });
        st.hold = res; st.step = 4;
        if (res.paid || (res.booking && res.booking.status === 'confirmed' && res.order && !res.order.total)) { go('/checkout/return?order=' + encodeURIComponent(res.order.id)); return; }
        step4(res); top();
      } catch (er) {
        btn.disabled = false;
        toast(er.message || 'That time could not be held. Please pick another.', 'err');
        if (/taken|held|available|slot/i.test(er.message || '')) { st.slots = null; st.start = null; show(2); }
      }
    });
    setTimeout(() => show(st.step));
    return host;
  }, { title: 'Book a consultation' });

  window.TBShop = { CATS, add, count: () => count(), basket, openBasket, clear, closeBasket, unitPrice };
})();

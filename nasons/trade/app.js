/* Nasons trade portal: app shell, pages and the assistant chat.
   Demo account (Flame Yard Peri Peri) with DEMO PRICES from data.js.
   Live AI: /nasons/api.php on smrgraphics.co.uk (key stays on the server). Anywhere else
   (a Claude preview, local files) the scripted assistant in assistant.js answers instead. */
(function () {
  'use strict';
  var A = NFT.account, $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var P = {}; NFT.products.forEach(function (p) { P[p.id] = p; });
  Object.keys(NFT.compat || {}).forEach(function (k) { if (!P[k] && P[NFT.compat[k]]) P[k] = P[NFT.compat[k]]; });
  function grpOk(p) { return !p.grp || MODE() !== 'single'; }
  var IMG = '../shared/img/';
  function imgSrc(f) { return /^https?:/.test(f || '') ? f : IMG + f; }
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---------- state (kept on this device) ---------- */
  /* saved state is merged over defaults (with a version), so older or partial saves never break the page */
  var STATE_V = 3;
  function DEF() {
    return { v: STATE_V, mode: 'single', cart: {}, carts: {}, placed: false, placedBy: {}, waiting: {}, favs: {}, subs: { wings: 'alt' },
      standing: { day: A.standingDay, paused: false, items: JSON.parse(JSON.stringify(NFT.lastFriday)) },
      offered: {}, chat: [], seenOnb: false, check: null, prefs: {}, a11y: {}, reqs: {}, notify: {}, chatTag: {}, queued: 0 };
  }
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function merge(d, s) { if (!isObj(s)) return d; Object.keys(s).forEach(function (k) { var v = s[k]; if (v == null) return; if (isObj(d[k]) && !isObj(v)) return; if (isObj(d[k]) && isObj(v) && k !== 'cart' && k !== 'items' && k !== 'carts') d[k] = merge(d[k], v); else d[k] = v; }); return d; }
  var S = merge(DEF(), load());
  if (['single', 'hq', 'site', 'staff'].indexOf(S.mode) < 0) S.mode = 'single';
  ['cart', 'carts', 'waiting', 'favs', 'subs', 'offered', 'prefs', 'a11y', 'reqs', 'notify', 'chatTag', 'placedBy'].forEach(function (k) { if (!isObj(S[k])) S[k] = {}; });
  if (!isObj(S.standing.items)) S.standing.items = {};
  Object.keys(S.cart).forEach(function (id) { if (!P[id] || !(S.cart[id] > 0)) delete S.cart[id]; });
  S.v = STATE_V;
  NFT.products.forEach(function (p) { if (p.fav && S.favs[p.id] == null) S.favs[p.id] = 1; });
  function load() { try { return JSON.parse(localStorage.getItem('nft-trade') || 'null'); } catch (e) { return null; } }
  function save() { try { localStorage.setItem('nft-trade', JSON.stringify(S)); } catch (e) {} }
  var undoStack = [];
  function snap() { undoStack.push(JSON.stringify(S.cart)); if (undoStack.length > 20) undoStack.shift(); }

  /* ---------- money & dates ---------- */
  function money(n) { return '£' + (Math.round(n * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* account types: single business, franchise HQ, franchise site (manager or kitchen staff) */
  var G = NFT.group, BASE_A = JSON.parse(JSON.stringify(A));
  function MODE() { return S.mode || 'single'; }
  function isFr() { return MODE() !== 'single'; }
  function isSite() { return MODE() === 'site' || MODE() === 'staff'; }
  function spec(id) { return isFr() ? G.spec[id] : null; }
  function allowed(id) { if (!isSite()) return true; var x = G.spec[id]; return !!(x && x.s !== 'off'); }
  function priceOf(p) { var x = spec(p.id); if (x && x.band) return Math.min(x.band, p.special || x.band); return p.special || p.p; }
  function applyMode() {
    var m = MODE(); for (var k in BASE_A) A[k] = JSON.parse(JSON.stringify(BASE_A[k]));
    if (m === 'hq') { A.name = G.name; A.short = G.short; A.initials = 'HQ'; A.tier = 'Franchise'; A.creditLimit = G.creditLimit; }
    if (m === 'site' || m === 'staff') { var st = G.sites[0]; A.name = st.n; A.short = 'Pepe’s Dunstable Rd'; A.initials = m === 'staff' ? 'DK' : 'PD'; A.tier = 'Pepe’s franchise'; A.address = st.area; A.billing = st.billing; A.slot = st.slot; }
    var av = $('.avatar'); if (av) av.textContent = A.initials;
  }
  function lineTotal(id, q) { return priceOf(P[id]) * q; }
  function totals(cart) {
    cart = cart || S.cart; var ex = 0, vat = 0, n = 0;
    Object.keys(cart).forEach(function (id) { var q = cart[id]; if (!q || !P[id]) return; var t = lineTotal(id, q); ex += t; vat += t * P[id].vat / 100; n += q; });
    return { ex: ex, vat: vat, inc: ex + vat, n: n };
  }
  function nextDelivery(now) {
    now = now || new Date(); var d = new Date(now), passed = now.getHours() >= A.cutoffHour;
    d.setDate(d.getDate() + (passed ? 2 : 1)); var first = new Date(d);
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    var cut = new Date(d); cut.setDate(cut.getDate() - 1); if (cut.getDay() === 0) cut.setDate(cut.getDate() - 1); cut.setHours(A.cutoffHour, 0, 0, 0);
    var tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    return { date: d, day: DAYS[d.getDay()], short: DAYS[d.getDay()].slice(0, 3), slot: A.slot, cut: cut,
      tomorrow: d.toDateString() === tomorrow.toDateString(),
      afterCut: passed ? DAYS[first.getDay() === 0 ? 1 : first.getDay() - 1 < 0 ? 6 : (new Date(now.getTime() + 864e5)).getDay()] : null };
  }
  function leftTxt(ms) { if (ms <= 0) return 'closed'; var h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h ? h + 'h ' + m + 'm' : m + ' min'; }
  function cdClass(ms) { return ms < 36e5 ? 'r' : ms < 3 * 36e5 ? 'a' : 'g'; }
  function fmtDate(d) { return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; }

  /* ---------- account money (demo) ---------- */
  var today = new Date();
  function daysAgo(n) { var d = new Date(today); d.setDate(d.getDate() - n); return d; }
  var INVOICES = [
    { no: 'NF-48213', d: daysAgo(4), amt: 612.40, paid: false },
    { no: 'NF-48077', d: daysAgo(11), amt: 588.15, paid: false },
    { no: 'NF-47902', d: daysAgo(18), amt: 640.90, paid: false },
    { no: 'NF-47755', d: daysAgo(25), amt: 571.30, paid: false },
    { no: 'NF-47581', d: daysAgo(32), amt: 603.75, paid: true },
    { no: 'NF-47402', d: daysAgo(39), amt: 559.20, paid: true },
    { no: 'NF-47240', d: daysAgo(46), amt: 621.05, paid: true }
  ];
  INVOICES.forEach(function (v) { v.due = new Date(v.d.getTime() + A.terms * 864e5); });
  A.open = INVOICES.filter(function (v) { return !v.paid; }).reduce(function (s, v) { return s + v.amt; }, 0);
  A.creditLeft = A.creditLimit - A.open;

  /* ---------- icons ---------- */
  var ICO = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    order: '<path d="M4 5h2l2 11h10l2-8H7"/><circle cx="10" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/>',
    van: '<path d="M2 6h11v10H2zM13 9h5l3 4v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    money: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 11v6"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM19 19v2H6"/>',
    check: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    mark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    spk: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 3 2.6 15 0 18M12 3c-2.6 3-2.6 15 0 18"/>',
    a11y: '<circle cx="12" cy="4.5" r="1.8"/><path d="M4 8l8 1.5L20 8M12 9.5V14l-3 7M12 14l3 7"/>',
    person: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M17 8h5M19.5 5.5V10.5"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    meat: '<path d="M15 4c3 0 5 2 5 5 0 4-5 9-10 9-3 0-6-2-6-5 0-5 6-9 11-9z"/><circle cx="14" cy="9" r="2"/>',
    wa: '<path fill="currentColor" stroke="none" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>'
  };
  function ico(k, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICO[k] || ICO.meat) + '</svg>'; }
  function cdnW(u, w) { return /cdn\.shopify\.com/.test(u) ? u.replace(/_(\d+x\d*|\d*x\d+|small|medium|large|grande|compact|thumb)(?=\.\w+$)/, '') + (u.indexOf('?') > -1 ? '&' : '?') + 'width=' + w : u; }
  function thumb(p) { var u = p.img && imgSrc(p.img); return '<span class="thumb">' + (p.img ? '<img src="' + cdnW(u, 160) + '" srcset="' + cdnW(u, 160) + ' 1x, ' + cdnW(u, 320) + ' 2x, ' + cdnW(u, 480) + ' 3x" alt="" loading="lazy" decoding="async">' : ico('meat')) + '</span>'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- navigation ---------- */
  var NAV = [
    { r: 'home', n: 'Home', i: 'home' }, { r: 'order', n: 'Next order', i: 'order' }, { r: 'deliveries', n: 'Deliveries', i: 'van' },
    { r: 'invoices', n: 'Account & invoices', i: 'money' }, { sep: 1 },
    { r: 'prices', n: 'Price list', i: 'list' }, { r: 'profit', n: 'Price calculator', i: 'calc' }, { r: 'guides', n: 'Kitchen guides', i: 'book' },
    { r: 'check', n: 'Free Kitchen Check', i: 'check' }
  ];
  var TABS = [{ r: 'home', n: 'Home', i: 'home' }, { r: 'order', n: 'Order', i: 'order' }, { r: 'deliveries', n: 'Deliveries', i: 'van' }, { r: 'invoices', n: 'Account', i: 'money' }, { r: 'more', n: 'More', i: 'more' }];
  var NAV_SINGLE = NAV, TABS_SINGLE = TABS, MORE_R = ['prices', 'profit', 'guides', 'check'];
  var NAV_HQ = [{ r: 'home', n: 'All sites', i: 'home' }, { r: 'approvals', n: 'Approvals', i: 'check' }, { r: 'spec', n: 'Brand spec & prices', i: 'list' }, { r: 'billing', n: 'Billing', i: 'money' }, { sep: 1 }, { r: 'reports', n: 'Reports', i: 'calc' }, { r: 'compliance', n: 'Compliance', i: 'book' }, { r: 'team', n: 'Sites & staff', i: 'user' }];
  var TABS_HQ = [{ r: 'home', n: 'Sites', i: 'home' }, { r: 'approvals', n: 'Approvals', i: 'check' }, { r: 'spec', n: 'Spec', i: 'list' }, { r: 'billing', n: 'Billing', i: 'money' }, { r: 'more', n: 'More', i: 'more' }];
  var NAV_SITE = [{ r: 'home', n: 'Home', i: 'home' }, { r: 'order', n: 'Next order', i: 'order' }, { r: 'deliveries', n: 'Deliveries', i: 'van' }, { r: 'invoices', n: 'Account', i: 'money' }, { sep: 1 }, { r: 'compliance', n: 'Compliance', i: 'book' }, { r: 'profit', n: 'Price calculator', i: 'calc' }, { r: 'guides', n: 'Kitchen guides', i: 'book' }];
  function setNav() {
    var m = MODE();
    if (m === 'hq') { NAV = NAV_HQ; TABS = TABS_HQ; MORE_R = ['reports', 'compliance', 'team']; }
    else if (isSite()) { NAV = NAV_SITE.filter(function (x) { return !(m === 'staff' && x.r === 'invoices'); }); TABS = TABS_SINGLE.map(function (x) { return x.r === 'invoices' && m === 'staff' ? { r: 'compliance', n: 'Compliance', i: 'book' } : x; }); MORE_R = ['compliance', 'profit', 'guides']; }
    else { NAV = NAV_SINGLE; TABS = TABS_SINGLE; MORE_R = ['prices', 'profit', 'guides', 'check']; }
  }
  function drawNav(r) {
    setNav();
    var n = totals().n;
    if (!$('#a11yTop')) { var ab = document.createElement('button'); ab.id = 'a11yTop'; ab.className = 'a11yb'; ab.dataset.act = 'a11y'; ab.setAttribute('aria-label', 'Accessibility: text size, contrast, read aloud'); ab.innerHTML = ico('a11y'); $('.topm').insertBefore(ab, $('.avatar')); }
    if (!$('#langTop')) { var lb = document.createElement('button'); lb.id = 'langTop'; lb.className = 'a11yb'; lb.dataset.act = 'lang'; lb.setAttribute('aria-label', 'Language'); lb.innerHTML = ico('globe'); $('.topm').insertBefore(lb, $('#a11yTop')); }
    $('#sideNav').innerHTML = NAV.map(function (x) {
      if (x.sep) return '<div class="nvsep"></div>';
      return '<a class="nv' + (x.r === r ? ' on' : '') + '" href="#' + x.r + '"' + (x.r === r ? ' aria-current="page"' : '') + '><i></i>' + x.n + (x.r === 'order' && n ? '<em class="bd">' + n + '</em>' : '') + '</a>';
    }).join('') + '<div class="nvsep"></div><button class="nv" data-act="lang"><i></i>Language</button><button class="nv" data-act="a11y"><i></i>Text size & read aloud</button>';
    $('#tabbar').innerHTML = TABS.map(function (x) {
      var on = x.r === r || (x.r === 'more' && MORE_R.indexOf(r) > -1);
      return x.r === 'more' ? '<button class="tab' + (on ? ' on' : '') + '" data-act="more">' + ico(x.i) + x.n + '</button>'
        : '<a class="tab' + (on ? ' on' : '') + '" href="#' + x.r + '"' + (on ? ' aria-current="page"' : '') + '>' + ico(x.i) + x.n + (x.r === 'order' && n ? '<em class="bd">' + n + '</em>' : '') + '</a>';
    }).join('');
  }

  var route = 'home';
  function go(r) { if (location.hash.slice(1) === r) render(); else location.hash = r; }
  var navGen = 0;
  window.addEventListener('hashchange', function () {
    var old = $('#main > .page');
    if (old && !RM && !document.documentElement.classList.contains('rm')) { var g = ++navGen; old.classList.add('leave'); setTimeout(function () { if (g === navGen) render(); }, 110); }
    else render();
  });
  var lastRoute = null;
  function render() {
    var r = (location.hash.slice(1) || 'home').split('/')[0];
    if (!PAGES[r]) r = 'home';
    setNav(); if (!NAV.some(function (x) { return x.r === r; }) && ['more', 'check', 'prices'].indexOf(r) < 0 && !(isSite() && r === 'invoices' && MODE() !== 'staff')) r = 'home';
    if (MODE() === 'hq' && ['order', 'deliveries', 'invoices', 'prices', 'profit', 'guides', 'check'].indexOf(r) > -1) r = 'home';
    if (r === 'locker') r = 'home';   // out-of-hours locker removed for now
    route = r; drawNav(r);
    navGen++; var same = r === lastRoute; lastRoute = r;
    var m = $('#main'); m.innerHTML = '<div class="page' + (same ? ' same' : '') + '">' + PAGES[r]() + '</div>';
    if (AFTER[r]) AFTER[r]();
    fillPhotos();
    window.scrollTo(0, 0); m.focus({ preventScroll: true });
    bar(); tick();
    $('.shell').dataset.mode = MODE();
    document.title = (r === 'home' ? '' : (NAV.filter(function (x) { return x.r === r; })[0] || { n: '' }).n + ' · ') + 'Nasons Trade · ' + A.short;
  }

  /* ---------- countdown ---------- */
  function tick() {
    var nd = nextDelivery(), ms = nd.cut - new Date(), c = $('#cdTop');
    c.className = 'cdchip ' + cdClass(ms); c.innerHTML = '<i></i><span class="cdw">Cut-off </span>' + leftTxt(ms);
    c.setAttribute('aria-label', 'Order by 8pm for ' + nd.day + '. ' + leftTxt(ms) + ' left');
    $$('[data-cd]').forEach(function (e) { e.textContent = leftTxt(ms); e.className = 'h cd-' + cdClass(ms); });
  }
  setInterval(tick, 30000);

  /* ---------- order bar (phones) ---------- */
  function bar() {
    var t = totals(), b = $('#orderbar'), show = t.n > 0 && route !== 'order';
    b.classList.toggle('on', show); $('#aiFab').classList.toggle('lift', show);
    if (show) b.innerHTML = '<div class="ot"><b>' + money(t.ex) + '</b><span>' + t.n + ' case' + (t.n > 1 ? 's' : '') + ' · ' + nextDelivery().day + ' ' + A.slot + '</span></div><a class="btn" href="#order">Review order</a>';
  }

  /* ---------- cart ops ---------- */
  function setQty(id, q, quiet) {
    snap(); q = Math.max(0, Math.min(99, q | 0));
    if (q) S.cart[id] = q; else delete S.cart[id];
    if (!navigator.onLine) { S.queued = (S.queued || 0) + 1; offlinePill(); }
    S.placed = S.placed && totals().n > 0; save(); bar(); drawNav(route);
    if (!quiet) refreshOrderBits(id);
  }
  function addQty(id, q) { setQty(id, (S.cart[id] || 0) + q); }
  function refreshOrderBits(id) {
    $$('[data-row="' + id + '"]').forEach(function (row) { row.outerHTML = prow(P[id]); });
    var sum = $('#sum'); if (sum) sum.innerHTML = summary();
    var q = $$('[data-row="' + id + '"] .step span')[0]; if (q && !RM) { q.classList.remove('bump'); void q.offsetWidth; q.classList.add('bump'); }
  }

  /* ---------- toasts ---------- */
  function toast(msg, opt) {
    opt = opt || {};
    var t = document.createElement('div'); t.className = 'toast';
    if (opt.img) { var im = document.createElement('img'); im.src = imgSrc(opt.img); im.alt = ''; t.appendChild(im); }
    var s = document.createElement('span'); s.style.flex = '1'; s.textContent = msg; t.appendChild(s);
    if (opt.undo) { var b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = function () { opt.undo(); kill(); }; t.appendChild(b); }
    $('#toasts').appendChild(t);
    var tm = setTimeout(kill, opt.ms || 4200);
    function kill() { clearTimeout(tm); t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }
  }
  function undoCart() { var u = undoStack.pop(); if (u) { S.cart = JSON.parse(u); save(); render(); } }

  /* ---------- sheets ---------- */
  var lastFocus;
  function sheet(html, wide) {
    lastFocus = document.activeElement;
    var sh = $('#sheet'); sh.classList.toggle('wide', !!wide);
    $('#sheetBody').innerHTML = '<button class="shx" data-act="close" aria-label="Close">×</button>' + html;
    sh.classList.add('on'); sh.setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('on');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { var f = sh.querySelector('input,select,textarea,.btn,button:not(.shx)'); if (f && matchMedia('(min-width:861px)').matches) f.focus(); }, 60);
  }
  function closeSheet() {
    var sh = $('#sheet'); sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('on');
    document.body.style.overflow = ''; document.body.classList.remove('printing-sheet'); if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  // swipe the sheet down to close (phones)
  (function () {
    var sh = $('#sheet'), y0 = null, dy = 0;
    sh.addEventListener('touchstart', function (e) { if (sh.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = 'translateY(' + dy + 'px)'; } }, { passive: true });
    sh.addEventListener('touchend', function () { if (y0 == null) return; sh.style.transition = ''; sh.style.transform = ''; if (dy > 110) closeSheet(); y0 = null; });
  })();

  /* ---------- show more ---------- */
  function skel(n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="prow skel" aria-hidden="true"><span class="thumb sk"></span><div class="pinfo"><div class="sk" style="width:60%;height:14px"></div><div class="sk" style="width:40%;height:11px;margin-top:6px"></div></div><div class="sk" style="width:64px;height:36px;border-radius:10px"></div></div>'; return h; }
  function offlinePill() { var o = $('#offl'); if (!o) { o = document.createElement('div'); o.id = 'offl'; o.className = 'offl'; o.setAttribute('role', 'status'); document.body.appendChild(o); } o.textContent = navigator.onLine ? '' : 'Offline · ' + (S.queued || 0) + ' change' + (S.queued === 1 ? '' : 's') + ' saved on this phone, syncing when you’re back'; o.classList.toggle('on', !navigator.onLine); }
  window.addEventListener('offline', offlinePill);
  window.addEventListener('online', function () { if (S.queued) toast('Back online · ' + S.queued + ' change' + (S.queued > 1 ? 's' : '') + ' synced'); S.queued = 0; save(); offlinePill(); });
  function more(txt, id) { return '<p class="more-t" id="mt-' + id + '">' + txt + '</p><button class="more-b" data-act="more-t" data-id="' + id + '" aria-expanded="false">Show more</button>'; }

  /* ---------- product row ---------- */
  function prow(p, opts) {
    opts = opts || {}; var q = S.cart[p.id] || 0, pr = priceOf(p);
    var last = NFT.lastFriday[p.id] || (NFT.history[NFT.history.length - 1] || {})[p.id];
    var yours = isFr() ? !!spec(p.id) : MODE() === 'single';
    var sub = q ? '<div class="subsel"><label for="sub-' + p.id + '">If short:</label><select id="sub-' + p.id + '" data-sub="' + p.id + '">' +
      NFT.subRules.map(function (r) { return '<option value="' + r.id + '"' + ((S.subs[p.id] || (p.short ? 'alt' : 'call')) === r.id ? ' selected' : '') + '>' + r.n + '</option>'; }).join('') + '</select></div>' : '';
    var mv = isFr() ? 0 : NFT.priceMoves[p.id], sp = spec(p.id);
    if (isSite() && !allowed(p.id)) {
      var rq = (S.reqs || {})[p.id];
      return '<div class="prow off" data-row="' + p.id + '">' + thumb(p) + '<div class="pinfo"><div class="pn">' + esc(p.n) + '</div><div class="pd">Not on your approved list · ' + esc(p.d) + '</div></div><button class="addb ghostb" data-req="' + p.id + '" aria-pressed="' + !!rq + '">' + (rq ? '✓ Asked head office' : 'Ask head office') + '</button></div>';
    }
    return '<div class="prow' + (opts.nowrap ? ' nowrap' : '') + '" data-row="' + p.id + '">' + thumb(p) +
      '<div class="pinfo"><div class="pn">' + esc(p.n) + (p.short ? '<span class="shortflag">Short this week</span>' : '') + (NFT.oos[p.id] ? '<span class="shortflag oosf">Out · ' + NFT.oos[p.id] + '</span>' : '') + (sp && sp.s === 'lock' ? '<span class="shortflag lockf">Brand spec</span>' : '') + '</div><div class="pd">' + (last ? '<span class="lastq">Last ' + last + '</span> · ' : '') + esc(p.d) + ' · ' + money(pr / p.w) + (p.u === 'kg' ? '/kg' : p.u === 'l' ? '/L' : ' each') + (mv ? ' · <span class="' + (mv > 0 ? 'up' : 'dn') + '">' + (mv > 0 ? '▲ ' : '▼ ') + money(Math.abs(mv)) + '</span>' : '') + '</div>' + sub + '</div>' +
      '<div class="pp">' + money(pr) + (yours ? '<span class="yp">Your price</span>' : '') + (p.special && !isFr() ? '<s>' + money(p.p) + '</s>' : '') + '</div>' +
      (opts.nofav ? '' : '<button class="fav' + (S.favs[p.id] ? ' on' : '') + '" data-fav="' + p.id + '" aria-pressed="' + !!S.favs[p.id] + '" aria-label="Save ' + esc(p.n) + ' to favourites">' + ico('mark') + '</button>') +
      (NFT.oos[p.id] && !q ? '<button class="addb ghostb" data-notify="' + p.id + '" aria-pressed="' + !!(S.notify || {})[p.id] + '">' + ((S.notify || {})[p.id] ? '✓ We’ll tell you' : 'Notify me') + '</button>' : q ? '<div class="step"><button data-q="' + p.id + '" data-d="-1" aria-label="One less ' + esc(p.n) + '">−</button><input class="qin" type="number" inputmode="numeric" min="0" max="99" value="' + q + '" data-qin="' + p.id + '" aria-label="Cases of ' + esc(p.n) + '"><button data-q="' + p.id + '" data-d="1" aria-label="One more ' + esc(p.n) + '">+</button></div>'
        : '<button class="addb" data-q="' + p.id + '" data-d="1" aria-label="Add ' + esc(p.n) + '">Add</button>') + '</div>';
  }

  /* ---------- summary ---------- */
  var FREE = 250;
  function summary() {
    var t = totals(), nd = nextDelivery(), pct = Math.min(100, t.ex / FREE * 100);
    if (!t.n) return (window.NFArt ? '<figure class="nfart emptyart">' + NFArt.svg('basket') + '</figure>' : '') + '<div class="lab m">Your order for ' + nd.day + '</div><div class="h" style="font-size:26px;margin-top:6px">Nothing on it yet</div><p class="mut" style="margin-top:8px;font-size:14px">Start with your usual. It’s one tap.</p><button class="btn full" style="margin-top:14px" data-act="reorder">' + ico('repeat') + 'Reorder Friday’s order</button>';
    return '<div class="lab m">' + nd.day + ' · ' + A.slot + ' · ' + A.van + '</div><div class="h" style="font-size:26px;margin-top:6px">' + (S.placed ? 'Order placed' : 'Your order') + '</div>' +
      '<div class="sgrid"><span>' + t.n + ' case' + (t.n > 1 ? 's' : '') + ', ex VAT</span><span>' + money(t.ex) + '</span><span>VAT (sauces, packaging, drinks)</span><span>' + money(t.vat) + '</span><span>Delivery</span><span>' + (t.ex >= FREE ? 'Free' : money(9.5)) + '</span></div>' +
      '<div class="stot"><span class="m">Total</span><span class="h">' + money(t.inc + (t.ex >= FREE ? 0 : 9.5)) + '</span></div>' +
      (t.ex < FREE ? '<div class="thresh">' + money(FREE - t.ex) + ' more for free delivery<div class="bar"><i style="width:' + pct + '%"></i></div></div>' : '<div class="thresh">Free delivery ✓<div class="bar"><i style="width:100%"></i></div></div>') +
      (S.waiting[MODE()] && isSite() ? '<div class="waithq">' + ico('lock') + '<span><b>Waiting for HQ</b> · over ' + money(G.approvalOver) + ' needs Faisal’s OK. You’ll get a message.</span></div>' : '') +
      (MODE() === 'staff' ? '<button class="btn full red" style="margin-top:14px" data-act="sendMgr">Send basket to Hamza</button><div class="note">Kitchen staff build the basket; a manager places it.</div>'
        : '<button class="btn full red" style="margin-top:14px" data-act="place">' + (S.placed ? 'Update order' : isSite() && t.ex > G.approvalOver ? 'Send to HQ for approval' : 'Place order') + '</button>' +
      '<div class="note">' + (isSite() ? (A.billing === 'hq' ? 'Billed to HQ' : 'On your 30-day account') + (t.ex > G.approvalOver ? ' · orders over ' + money(G.approvalOver) + ' need HQ approval' : '') : 'On your 30-day account') + ' · edit until <b>8pm ' + DAYS[nd.cut.getDay()].slice(0, 3) + '</b></div>');
  }

  /* ---------- pages ---------- */
  var PAGES = {}, AFTER = {};
  function hour() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }

  PAGES.home = function () { if (MODE() === 'hq') return hqHome(); return homeSB(); };
  function homeSB() {
    var nd = nextDelivery(), t = totals(), wings = P.wings;
    var recs = (isSite() ? ['periwings', 'extrahot', 'garlicmayo', 'dippots', 'buns', 'cheese'] : ['fourway', 'cheeseburgers', 'garlicmayo', 'dippots', 'cheese']).filter(function (id) { return !S.cart[id]; }).slice(0, 4);
    return '<div class="dhead"><div><div class="m">' + esc(A.name) + ' · ' + A.tier + ' trade account</div><div class="h">' + hour() + ', ' + esc(A.short) + '</div></div>' +
      '<div class="hright"><button class="btn ghost" data-act="ai">Ask Nasons</button><a class="btn" href="#order">' + (t.n ? 'Review order' : 'Start order') + '</a></div></div>' +
      '<div class="kpis stag">' +
        '<a class="kpi g" href="#order"><div class="m">Order by 8pm for ' + nd.short + '</div><div class="h" data-cd>–</div><div class="s">' + A.slot + ' · ' + A.van + '</div></a>' +
        '<a class="kpi" href="#order"><div class="m">Next order</div><div class="h">' + money(t.ex) + '</div><div class="s">' + (t.n ? t.n + ' cases' + (S.placed ? ' · placed' : ' · not placed') : 'Nothing yet') + '</div></a>' +
        '<a class="kpi" href="#deliveries"><div class="m">Last delivery</div><div class="h">7:18am</div><div class="s">Today · van at 3.2°C</div></a>' +
        (isSite() ? '<a class="kpi" href="#' + (MODE() === 'staff' ? 'compliance' : 'invoices') + '"><div class="m">Billing</div><div class="h" style="font-size:26px">' + (A.billing === 'hq' ? 'HQ pays' : '30 days') + '</div><div class="s">' + esc(G.name) + '</div></a>' : '<a class="kpi" href="#invoices"><div class="m">Credit left</div><div class="h">' + money(A.creditLeft) + '</div><div class="s">£0.00 overdue</div></a>') +
      '</div>' +
      '<div class="cols"><div class="main">' +
        welcomeCard() + (isSite() ? siteBits() : '') + remindCard() + statusCard() + (t.n ? '' : draftCard()) +
        (function () { var SP = isFr() ? NFT.specialSite : NFT.special, sp = P[SP.id]; if (!sp || (isSite() && !allowed(SP.id))) return ''; return '<div class="card special"><img src="' + imgSrc(sp.img) + '" alt="" loading="lazy"><div style="flex:1;min-width:0"><div class="pill dark">Trade special · this week</div><div class="h">' + esc(SP.title) + ' ' + money(SP.price) + '</div>' +
          more(esc(sp.n) + ' · ' + esc(sp.d) + ', down from ' + money(sp.p) + '. ' + SP.text, 'sp') +
          '<div><button class="btn" style="margin-top:10px" data-act="add" data-p="' + SP.id + '">Add a case</button></div></div></div>'; })() +
        '<div class="card"><div class="chead"><div class="ctitle h">Heads up</div></div><div class="alerts">' +
          '<div class="alert"><div class="at"><b>Hotwings are short this week</b>Your order is set to “send an alternative”. Nuggets or chicken strips go on the same van.</div><a class="chip sm" href="#order">Check</a></div>' +
          '<div class="alert gr"><div class="at"><b>Breast fillets down ' + money(1.5) + ' a case</b>' + money(P.breast.p) + ' this week. Good time to stock the freezer.</div><button class="chip sm" data-act="add" data-p="breast">Add</button></div>' +
          '<div class="alert r"><div class="at"><b>Invoice ' + INVOICES[3].no + ' due in ' + Math.round((INVOICES[3].due - today) / 864e5) + ' days</b>' + money(INVOICES[3].amt) + ' on your 30-day account.</div><a class="chip sm" href="#invoices">View</a></div>' +
        '</div></div>' +
        (isSite() ? '' : bundlesCard()) + dealsCard() + '<div class="card"><div class="chead"><div class="ctitle h">' + (isSite() ? 'Also on your approved list' : 'Kitchens like yours also order') + '</div></div>' + recs.filter(allowed).map(function (id) { return prow(P[id], { nofav: 1 }); }).join('') + '</div>' +
      '</div><div class="aside">' +
        '<div class="card"><div class="chead"><div class="ctitle h">Quick jobs</div></div><div class="quick">' +
          qt('order', 'repeat', 'Reorder', 'Last Friday', 'reorder') + qt('profit', 'calc', 'Price calculator', 'Menu margins') + qt('check', 'check', 'Kitchen Check', 'Free, 20 min') +
          qt('guides', 'book', 'Guides', 'Cook & store') + qt('invoices', 'money', 'Statements', 'PDF & print') +
        '</div></div>' +
        '<div class="card g"><div class="lab m">Your rep</div><div class="h" style="font-size:28px;margin-top:6px">Imran</div><p style="font-size:14px;opacity:.85;margin-top:6px">Chat first: the assistant answers stock, prices, cut-off and the van in seconds, in your language.</p><div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" style="background:var(--paper);color:var(--g)" data-act="ai">Ask Nasons</button><a class="btn" style="background:rgba(242,237,227,.14)" href="https://wa.me/' + A.rep.wa + '?text=' + encodeURIComponent('Hi Imran, it’s ' + A.short + '.') + '" target="_blank" rel="noopener">' + ico('wa') + 'WhatsApp</a></div></div>' +
      '</div></div>';
  }
  function qt(r, i, b, s, act) { return (act ? '<button class="qt" data-act="' + act + '">' : '<a class="qt" href="#' + r + '">') + ico(i) + '<b>' + b + '</b><span>' + s + '</span>' + (act ? '</button>' : '</a>'); }

  var OF = { cat: 'usual', q: '' };
  PAGES.order = function () {
    var nd = nextDelivery();
    return '<div class="dhead"><div><div class="m">Delivery ' + nd.day + ' ' + fmtDate(nd.date) + ' · ' + A.slot + '</div><div class="h">Next order</div></div>' +
      '<div class="hright"><button class="btn ghost" data-act="reorder">' + ico('repeat') + 'Reorder Friday’s</button></div></div>' +
      '<div class="cols"><div class="main"><div class="card">' +
        '<div class="row" style="gap:10px;flex-wrap:wrap"><label class="sr" for="ocat">Show</label><select class="inp" id="ocat" style="flex:1;min-width:170px">' +
          '<option value="usual">Order guide: your usual (' + NFT.usualRank.length + ')</option><option value="fav">Favourites</option><option value="cart">On this order</option>' +
          NFT.cats.filter(function (c) { return !c.grp || MODE() !== 'single'; }).map(function (c) { return '<option value="' + c.id + '">' + c.n + '</option>'; }).join('') + '<option value="all">' + (isSite() ? 'Everything approved' : 'Everything') + '</option>' + (isSite() ? '<option value="offlist">Not on the approved list (ask HQ)</option>' : '') + '</select>' +
          '<div style="flex:2;min-width:200px;position:relative"><label class="sr" for="oq">Search products</label><input class="inp" id="oq" type="search" placeholder="Search: breast, doner, seekh, boxes…" autocomplete="off" value="' + esc(OF.q) + '"></div></div>' +
        '<div class="upfront"><span>Next slot <b>' + nd.short + ' ' + A.slot + '</b></span><span>Cut-off <b>8pm</b></span><span>Delivery <b>free over £250</b>, else £9.50</span></div>' +
        (S.tipOff ? '' : '<div class="ptip">' + ico('bulb') + '<span>Need it cut a certain way, or ordering from a paper list? <button class="lnk" data-act="ai">Ask me</button> or <button class="lnk" data-act="photoOrder">snap the list</button>.</span><button class="x" data-act="tipOff" aria-label="Hide tip">×</button></div>') +
        '<div id="olist" style="margin-top:8px"></div></div></div>' +
      '<div class="aside"><div class="card sum" id="sum">' + summary() + '</div>' +
        '<div class="card"><div class="lab m">Standing order</div><p style="font-size:14px;margin-top:6px">Every <b>' + DAYS[S.standing.day] + '</b>, ' + Object.keys(S.standing.items).length + ' lines · ' + money(totals(S.standing.items).ex) + (S.standing.paused ? ' · <b class="red">paused</b>' : '') + '</p><a class="chip sm" style="margin-top:10px" href="#deliveries">Manage</a></div>' +
      '</div></div>';
  };
  function matches(p, q) {
    if (!q) return true; q = q.toLowerCase();
    var hay = (p.n + ' ' + p.d + ' ' + p.c + ' ' + p.id + ' ' + (ALIASES[p.id] || '')).toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) > -1 || hay.split(/\W+/).some(function (h) { return h.length > 3 && w.length > 3 && lev1(h, w); }); });
  }
  function lev1(a, b) { // within one edit (typo-friendly search)
    if (Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  var ALIASES = { breast: 'fillet seena brest', fil200: 'fillet seena', fil140: 'fillet seena', wings: 'pankh wingz hot wings', minifillet: 'strips tenders mini', fries: 'chips aloo mccain mc cain', surecrisp: 'chips mccain', lw99: 'chips fries', rice: 'chawal basmati', box: 'packaging chicken box', fc0: 'packaging box', fc3: 'packaging box', doner: 'donner donar kebab cone', doner7: 'donner kebab', doner12: 'donner kebab', doner14: 'donner kebab', doner18: 'donner kebab', seekh: 'seek sheekh sheek kabab kebab', cseekh: 'seek sheekh sheek kabab kebab', cans: 'coke cola drink', garlicmayo: 'mayo mayonnaise', cheese: 'slices', perihot: 'peri piri sauce', oil: 'tel cooking', dippots: 'dip pots cups', pola: 'polo burger' };
  function drawList() {
    var el = $('#olist'); if (!el) return;
    var uhit = [];
    if (OF.q && U) { try { uhit = uIds(U.search(OF.q).results); } catch (e) {} }
    var list = NFT.products.filter(function (p) {
      if (!grpOk(p)) return false;
      if (OF.cat === 'offlist') return isSite() && !allowed(p.id);
      if (isSite() && !allowed(p.id) && !OF.q) return false;
      if (OF.q) return uhit.indexOf(p.id) > -1 || matches(p, OF.q);
      if (OF.cat === 'usual') return NFT.usualRank.indexOf(p.id) > -1;
      if (OF.cat === 'fav') return S.favs[p.id];
      if (OF.cat === 'cart') return S.cart[p.id];
      if (OF.cat === 'all') return true;
      return p.c === OF.cat;
    });
    if (OF.q && uhit.length) list.sort(function (a, b) { var x = uhit.indexOf(a.id), y = uhit.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    if (OF.cat === 'usual' && !OF.q) list.sort(function (a, b) { return NFT.usualRank.indexOf(a.id) - NFT.usualRank.indexOf(b.id); });
    if (!list.length && OF.q) {
      var close = closest(OF.q, 4);
      el.innerHTML = '<div class="empty" style="padding:16px 6px 6px"><div class="h" style="font-size:20px">No exact match for “' + esc(OF.q) + '”</div>Closest matches:</div>' + close.map(function (p) { return prow(p); }).join('') +
        '<div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px"><button class="chip sm" data-askq="' + esc(OF.q) + '">Ask the assistant about “' + esc(OF.q) + '”</button><button class="chip sm" data-act="clearSearch">See everything</button></div>';
      return;
    }
    var groupIt = !OF.q && (OF.cat === 'usual' || OF.cat === 'all' || OF.cat === 'fav');
    if (groupIt && list.length) { var html = ''; NFT.cats.forEach(function (c) { var g = list.filter(function (p) { return p.c === c.id; }); if (g.length) html += '<div class="ghead m">' + c.n + '</div>' + g.map(function (p) { return prow(p); }).join(''); }); el.innerHTML = html; return; }
    el.innerHTML = list.length ? list.map(function (p) { return prow(p); }).join('') : '<div class="empty"><div class="h">Nothing here yet</div>Tap the star on any product to keep it in Favourites.<br><button class="btn ghost" style="margin-top:12px" data-act="clearSearch">See everything</button></div>';
  }
  AFTER.order = function () {
    $('#ocat').value = OF.cat;
    if (!OF.drawn && !RM) { OF.drawn = 1; $('#olist').innerHTML = skel(5); setTimeout(drawList, 260); } else drawList();
    $('#ocat').onchange = function () { OF.cat = this.value; OF.q = ''; $('#oq').value = ''; drawList(); };
    var tm; $('#oq').oninput = function () { var v = this.value; clearTimeout(tm); tm = setTimeout(function () { OF.q = v.trim(); drawList(); }, 120); };
  };

  PAGES.deliveries = function () {
    var nd = nextDelivery(), st = S.standing;
    return '<div class="dhead"><div><div class="m">' + A.van + ' · Driver ' + A.driver + '</div><div class="h">Deliveries</div></div></div>' +
      '<div class="cols"><div class="main">' +
        '<div class="card trk"><div class="chead"><div class="ctitle h">Next: ' + nd.day + ' ' + fmtDate(nd.date) + '</div><span class="pill ok">' + A.slot + '</span></div>' +
          '<div class="bars"><i class="on"></i><i class="now" style="--p:40%"></i><i></i><i></i></div>' +
          '<p><b>Order open</b> until <b>8pm ' + DAYS[nd.cut.getDay()] + '</b> (<span data-cd class="h">–</span> left). Picked and packed overnight, chilled at 0–4°C, on the van by 6:15am.</p>' +
          '<div class="map" aria-label="Delivery route map, demo"><svg viewBox="0 0 400 175"><rect width="400" height="175" fill="#E9E3D6"/>' +
            '<path d="M0 120 C80 110 120 60 200 70 S330 130 400 90" stroke="#fff" stroke-width="14" fill="none"/><path d="M60 0 L90 175 M250 0 L230 175" stroke="#fff" stroke-width="9"/>' +
            '<path id="route" d="M30 116 C80 110 120 60 200 70 S300 118 345 100" stroke="#0B3F1C" stroke-width="3" stroke-dasharray="7 6" fill="none"/>' +
            '<g transform="translate(22 102)"><rect width="22" height="22" rx="5" fill="#0B3F1C"/><text x="11" y="15" font-size="10" fill="#F2EDE3" text-anchor="middle" font-family="sans-serif" font-weight="700">N</text></g>' +
            '<g transform="translate(336 86)"><circle cx="9" cy="9" r="9" fill="#D23A1E"/><circle cx="9" cy="9" r="3.5" fill="#fff"/></g>' +
            '<g id="vanIco"><rect x="-13" y="-8" width="26" height="16" rx="4" fill="#D23A1E"/><circle cx="-6" cy="9" r="3" fill="#141414"/><circle cx="7" cy="9" r="3" fill="#141414"/></g></svg></div>' +
          '<div class="row" style="justify-content:space-between;margin-top:12px;gap:10px;flex-wrap:wrap"><span class="mut" style="font-size:13.5px">Today: delivered <b>7:18am</b>, signed by Ali, van at <b>3.2°C</b>.</span><button class="chip sm" data-act="liveTrack">See live tracking (demo)</button></div><div class="eta" id="eta" aria-live="polite"></div></div>' +
        rateCard() +
        '<div class="card"><div class="chead"><div class="ctitle h">Standing order</div><button class="toggle" role="switch" aria-checked="' + !st.paused + '" aria-label="Standing order on" data-act="stPause"></button></div>' +
          '<p class="mut" style="font-size:14px">Goes on automatically. You get a reminder the day before, and you can change it until 8pm.</p>' +
          '<div class="field"><label for="stDay">Delivery day</label><select class="inp" id="stDay">' + [1, 2, 3, 4, 5, 6].map(function (d) { return '<option value="' + d + '"' + (d === st.day ? ' selected' : '') + '>Every ' + DAYS[d] + '</option>'; }).join('') + '</select></div>' +
          '<div id="stList" style="margin-top:8px">' + standingList() + '</div>' +
          '<div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap"><label class="sr" for="stAdd">Add a product</label><select class="inp" id="stAdd" style="flex:1;min-width:180px"><option value="">+ Add a product…</option>' + NFT.cats.map(function (c) { return '<optgroup label="' + c.n + '">' + NFT.products.filter(function (p) { return p.c === c.id; }).map(function (p) { return '<option value="' + p.id + '">' + esc(p.n) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div></div>' +
      '</div><div class="aside">' +
        '<div class="card"><div class="lab m">Your slot</div><div class="h" style="font-size:30px;margin-top:6px">' + A.slot + '</div><div class="field"><label for="slot">Change slot</label><select class="inp" id="slot"><option>6:00–7:00</option><option selected>7:00–8:00</option><option>8:00–9:00</option><option>9:00–10:00</option></select></div><p class="mut" style="font-size:12.5px;margin-top:8px">Mon–Sat. No Sunday vans. Cut-off is <b>8pm</b> the evening before.</p></div>' +
        prefsCard() +
      '</div></div>';
  };
  function standingList() {
    var it = S.standing.items, ids = Object.keys(it);
    if (!ids.length) return '<div class="empty">No lines yet.</div>';
    return ids.map(function (id) { var p = P[id]; return '<div class="prow nowrap">' + thumb(p) + '<div class="pinfo"><div class="pn">' + esc(p.n) + '</div><div class="pd">' + money(priceOf(p) * it[id]) + '</div></div><div class="step"><button data-sq="' + id + '" data-d="-1" aria-label="One less">−</button><span>' + it[id] + '</span><button data-sq="' + id + '" data-d="1" aria-label="One more">+</button></div></div>'; }).join('') +
      '<div class="stot"><span class="m">Each week, ex VAT</span><span class="h" style="font-size:26px">' + money(totals(it).ex) + '</span></div>';
  }
  AFTER.deliveries = function () {
    var path = $('#route'), van = $('#vanIco'), L = path.getTotalLength(), at = L * .08;
    function place(d) { var pt = path.getPointAtLength(d); van.setAttribute('transform', 'translate(' + pt.x + ' ' + (pt.y - 4) + ')'); }
    place(at);
    AFTER._track = function () {
      var t0 = null, dur = RM ? 1 : 7000;
      function f(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur); place(at + (L * .97 - at) * (1 - Math.pow(1 - k, 2))); if (k < 1 && document.body.contains(van)) requestAnimationFrame(f); else if (k >= 1) toast('Demo: van arrived 7:18am · 3.2°C · signed by Ali'); }
      requestAnimationFrame(f); toast('Demo tracking: out for delivery, 2 stops away, ETA 7:24');
      var eta = $('#eta'), msgs = ['🚐 Bilal is 3 stops away · ETA 7:24', '🚐 2 stops away · ETA 7:21', '🚐 Next stop is you · ETA 7:18', '✅ Delivered 7:18am · 3.2°C · signed by Ali'];
      msgs.forEach(function (m, i) { setTimeout(function () { if (eta && document.body.contains(eta)) { eta.textContent = m; eta.classList.add('on'); } }, RM ? 0 : i * 2200); });
    };
    $('#stDay').onchange = function () { S.standing.day = +this.value; save(); toast('Standing order moved to ' + DAYS[S.standing.day] + 's'); };
    $('#stAdd').onchange = function () { if (!this.value) return; S.standing.items[this.value] = (S.standing.items[this.value] || 0) + 1; save(); $('#stList').innerHTML = standingList(); this.value = ''; };
    $('#slot').onchange = function () { A.slot = this.value; toast('Slot changed to ' + this.value + ' from your next delivery'); };
  };

  PAGES.invoices = function () {
    if (isSite() && A.billing === 'hq') return '<div class="dhead"><div><div class="m">' + esc(A.name) + '</div><div class="h">Account</div></div></div>' +
      '<div class="cols"><div class="main"><div class="card g"><div class="lab m">Billing</div><div class="h" style="font-size:34px;margin-top:6px">Billed to HQ</div><p style="opacity:.85;margin-top:8px;font-size:14px">Pepe’s HQ pays for every Dunstable Road delivery on one monthly invoice. You don’t need to pay anything here.</p></div>' +
      '<div class="card"><div class="ctitle h">Delivery notes</div><table class="tbl stack" style="margin-top:8px"><tbody>' + INVOICES.slice(0, 5).map(function (v) { return '<tr><td><b>DN-' + v.no.slice(3) + '</b></td><td class="r">' + fmtDate(v.d) + '</td><td class="r mut">' + money(v.amt * .27) + '</td><td class="r"><span class="pill ok">Signed</span></td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="aside"><div class="card"><div class="lab m">Your HQ</div><p style="font-size:14px;margin-top:6px"><b>' + esc(G.name) + '</b><br>' + esc(G.hq) + '</p><p class="mut" style="font-size:13px;margin-top:8px">Orders over <b>' + money(G.approvalOver) + '</b> or off-list items need HQ approval.</p></div></div></div>';
    var open = INVOICES.filter(function (v) { return !v.paid; });
    return '<div class="dhead"><div><div class="m">' + esc(A.name) + ' · account NF-2219</div><div class="h">Account & invoices</div></div><div class="hright"><button class="btn ghost" data-act="statement">' + ico('print') + 'Statement</button></div></div>' +
      '<div class="kpis stag"><div class="kpi g"><div class="m">On account</div><div class="h">' + money(A.open) + '</div><div class="s">Not due yet</div></div>' +
        '<div class="kpi"><div class="m">Overdue</div><div class="h">£0.00</div><div class="s">All paid on time</div></div>' +
        '<div class="kpi"><div class="m">Credit limit</div><div class="h">' + money(A.creditLimit) + '</div><div class="s">' + money(A.creditLeft) + ' left</div></div>' +
        '<div class="kpi"><div class="m">Terms</div><div class="h">' + A.terms + ' days</div><div class="s">From invoice date</div></div></div>' +
      '<div class="cols"><div class="main"><div class="card"><div class="chead"><div class="ctitle h">Invoices</div><span class="pill">' + open.length + ' open</span></div>' +
        '<table class="tbl stack"><thead><tr><th>Invoice</th><th>Date</th><th class="hm">Due</th><th class="r">Amount</th><th class="r">Status</th></tr></thead><tbody>' +
        INVOICES.map(function (v, i) { var dl = Math.round((v.due - today) / 864e5); return '<tr class="click" data-inv="' + i + '" tabindex="0"><td><b>' + v.no + '</b></td><td class="mut">' + fmtDate(v.d) + '</td><td class="hm mut">' + fmtDate(v.due) + '</td><td class="r"><b>' + money(v.amt) + '</b></td><td class="r">' + (v.paid ? '<span class="pill ok">Paid</span>' : '<span class="pill' + (dl < 7 ? ' warn' : '') + '">Due in ' + dl + 'd</span>') + '</td></tr>'; }).join('') +
        '</tbody></table></div></div>' +
      '<div class="aside"><div class="card"><div class="lab m">Your account</div><div class="h" style="font-size:26px;margin-top:6px">30 days on account</div>' +
        more('Approved for ' + esc(A.name) + '. Pay each invoice within ' + A.terms + ' days of its date by card, bank transfer or direct debit. 30-day accounts are offered subject to eligibility and trade references, and the limit is reviewed every six months.', 'acc') +
        '<button class="btn ghost full" style="margin-top:12px" data-act="pay">Pay an invoice</button></div>' +
        '<div class="card"><div class="lab m">New site or new business?</div><p style="font-size:14px;margin-top:6px">Apply for 30 days on account. Takes 3 minutes; we’ll check references and come back within 2 working days.</p><button class="btn full" style="margin-top:12px" data-act="apply">Apply for an account</button><button class="btn ghost full" style="margin-top:8px" data-act="signin">Already trade? Sign in</button></div>' +
      '</div></div>';
  };

  var PL = { q: '', cat: 'all' };
  PAGES.prices = function () {
    return '<div class="dhead"><div><div class="m">Week of ' + fmtDate(today) + ' · ' + A.tier + ' prices, ex VAT · Nasons trade prices</div><div class="h">Price list</div></div><div class="hright"><button class="btn ghost" data-act="print">' + ico('print') + 'Print</button></div></div>' +
      '<div class="card" style="margin-top:20px"><div class="row" style="gap:10px;flex-wrap:wrap"><label class="sr" for="pcat">Category</label><select class="inp" id="pcat" style="flex:1;min-width:170px"><option value="all">All categories</option><option value="moved">Price changed this week</option>' + NFT.cats.map(function (c) { return '<option value="' + c.id + '">' + c.n + '</option>'; }).join('') + '</select>' +
      '<label class="sr" for="pq">Search</label><input class="inp" id="pq" type="search" style="flex:2;min-width:200px" placeholder="Search prices"></div>' +
      '<table class="tbl stack" style="margin-top:10px"><thead><tr><th>Product</th><th class="hm">Pack</th><th class="r">Per kg / unit</th><th class="r">Case</th><th class="r hm">Change</th></tr></thead><tbody id="plb"></tbody></table></div>';
  };
  function drawPL() {
    var rows = NFT.products.filter(function (p) { return grpOk(p) && (PL.cat === 'all' || (PL.cat === 'moved' ? NFT.priceMoves[p.id] : p.c === PL.cat)) && matches(p, PL.q); });
    $('#plb').innerHTML = rows.map(function (p) { var mv = NFT.priceMoves[p.id], pr = priceOf(p);
      return '<tr class="click" data-addp="' + p.id + '" tabindex="0"><td><b>' + esc(p.n) + '</b><div class="pd">' + esc(p.d) + '</div></td><td class="hm mut">' + esc(p.d.split(' · ')[0]) + '</td><td class="r mut">' + money(pr / p.w) + (p.u === 'kg' ? '/kg' : p.u === 'l' ? '/L' : '') + '</td><td class="r"><b>' + money(pr) + '</b>' + (p.special ? ' <span class="pill warn">Special</span>' : '') + '</td><td class="r hm">' + (mv ? '<span class="' + (mv > 0 ? 'up' : 'dn') + '">' + (mv > 0 ? '▲ ' : '▼ ') + money(Math.abs(mv)) + '</span>' : '<span class="mut">–</span>') + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="empty">Nothing matches.</td></tr>';
  }
  AFTER.prices = function () { drawPL(); $('#pcat').onchange = function () { PL.cat = this.value; drawPL(); }; $('#pq').oninput = function () { PL.q = this.value.trim(); drawPL(); }; };

  /* price calculator: per case / kg / portion + menu margin */
  var PC = { dish: 'wings6', ch: 'counter', price: null, g: {}, prod: 'breast', portion: 200 };
  PAGES.profit = function () {
    return '<div class="phead"><div class="m">Free tool for Nasons trade customers</div><div class="h">Price calculator</div><p>What a case really costs per kilo and per portion, and what each dish makes after the apps take their cut.</p></div>' +
      '<div class="cols"><div class="main">' +
        '<div class="card"><div class="ctitle h">Case → kilo → portion</div><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px">' +
          '<div class="field" style="flex:2;min-width:200px"><label for="cprod">Product</label><select class="inp" id="cprod">' + NFT.cats.map(function (c) { return '<optgroup label="' + c.n + '">' + NFT.products.filter(function (p) { return p.c === c.id && p.u !== 'ea'; }).map(function (p) { return '<option value="' + p.id + '">' + esc(p.n) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div>' +
          '<div class="field" style="flex:1;min-width:120px"><label for="cport">Portion (g)</label><input class="inp" id="cport" type="number" inputmode="numeric" min="10" max="2000" value="' + PC.portion + '"></div></div>' +
          '<div class="facts" id="cfacts"></div></div>' +
        '<div class="card"><div class="ctitle h">Menu margin</div>' +
          '<div class="field"><label for="pdish">Dish</label><select class="inp" id="pdish">' + NFT.dishes.map(function (d) { return '<option value="' + d.id + '">' + esc(d.n) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><span class="flab">Where it’s sold</span><div class="seg" id="pch" role="group" aria-label="Sales channel">' + NFT.channels.map(function (c) { return '<button data-ch="' + c.id + '">' + c.n + '</button>'; }).join('') + '</div></div>' +
          '<div class="field"><label for="pprice">Menu price (inc VAT)</label><input class="inp" id="pprice" type="number" inputmode="decimal" step="0.01" min="0"></div>' +
          '<div id="pingr" style="margin-top:12px"></div>' +
          '<div class="stockup"><div class="field" style="margin-top:0;flex:1"><label for="pport">Portions you sell a week</label><input class="inp" id="pport" type="number" inputmode="numeric" min="1" max="5000" value="' + (PC.week || 150) + '"></div><div id="pneed" style="flex:2;min-width:200px"></div></div></div>' +
      '</div><div class="aside"><div class="card"><div class="gauge" id="pgauge"></div><div class="sgrid" id="psum"></div></div>' +
        '<div class="card"><div class="lab m">Ways to lift it</div><div class="tips" id="ptips" style="margin-top:10px"></div></div></div></div>';
  };
  function calcCase() {
    var p = P[PC.prod], pr = priceOf(p), perKg = pr / p.w, port = Math.max(10, PC.portion || 0), per = perKg * port / 1000, n = Math.floor(p.w * 1000 / port);
    var u = p.u === 'l' ? 'L' : 'kg';
    $('#cfacts').innerHTML = '<div class="fact"><div class="m">Case</div><b>' + money(pr) + '</b></div><div class="fact"><div class="m">Per ' + u + '</div><b>' + money(perKg) + '</b></div><div class="fact"><div class="m">Per portion</div><b>' + money(per) + '</b></div><div class="fact"><div class="m">Portions a case</div><b>' + n + '</b></div>';
  }
  function unitCost(l) { var p = P[l.p], pr = priceOf(p); return p.u === 'ea' ? pr / p.w * l.q : pr / p.w / 1000 * l.q; }
  function calcDish() {
    var d = NFT.dishes.filter(function (x) { return x.id === PC.dish; })[0], ch = NFT.channels.filter(function (c) { return c.id === PC.ch; })[0];
    if (PC.price == null) PC.price = d.price;
    var cost = 0;
    $('#pingr').innerHTML = d.lines.map(function (l, i) { var q = PC.g[d.id + i] != null ? PC.g[d.id + i] : l.q, c = unitCost({ p: l.p, q: q }); cost += c; var p = P[l.p];
      return '<div class="ingr"><span>' + esc(l.l) + '</span><span class="row" style="gap:6px"><input class="inp" type="number" inputmode="decimal" min="0" value="' + q + '" data-gi="' + i + '" aria-label="' + esc(l.l) + ' amount"><span class="u">' + (p.u === 'ea' ? 'x' : p.u === 'l' ? 'ml' : 'g') + '</span></span><b style="text-align:right">' + money(c) + '</b></div>'; }).join('') +
      '<div class="ingr" style="border-top:2px solid var(--ink)"><b>Food & packaging</b><span></span><b style="text-align:right">' + money(cost) + '</b></div>';
    var price = +PC.price || 0, net = price / 1.2, fee = price * ch.pct / 100 + ch.fixed, feeVat = fee * .2, keep = net - fee - feeVat - cost, gp = net ? (net - cost) / net : 0, pct = net ? keep / net : 0;
    var col = pct >= .45 ? '#14592A' : pct >= .25 ? '#C27A0E' : '#D23A1E', ang = Math.max(0, Math.min(1, pct)) * 180;
    var x = 110 - 90 * Math.cos(ang * Math.PI / 180), y = 115 - 90 * Math.sin(ang * Math.PI / 180);
    $('#pgauge').innerHTML = '<svg viewBox="0 0 220 125" aria-hidden="true"><path d="M20 115 A90 90 0 0 1 200 115" stroke="#E8E1D3" stroke-width="18" fill="none" stroke-linecap="round"/>' + (ang > 0 ? '<path d="M20 115 A90 90 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="' + col + '" stroke-width="18" fill="none" stroke-linecap="round"/>' : '') + '</svg><div class="h" style="color:' + col + '">' + Math.round(pct * 100) + '%</div><div class="m mut" style="margin-top:6px">You keep, after ' + esc(ch.n) + '</div>';
    $('#psum').innerHTML = '<span>Menu price</span><span>' + money(price) + '</span><span>VAT (20%)</span><span>−' + money(price - net) + '</span><span>Food & packaging</span><span>−' + money(cost) + '</span>' +
      (ch.pct || ch.fixed ? '<span>' + esc(ch.n) + ' commission + VAT</span><span>−' + money(fee + feeVat) + '</span>' : '') + '<span><b>Profit per dish</b></span><span><b>' + money(keep) + '</b></span><span>Gross profit (before apps)</span><span>' + Math.round(gp * 100) + '%</span>';
    var tips = [];
    if (ch.pct) tips.push(['+' + money((fee + feeVat)), 'Each order through your own app or the counter saves this commission.']);
    var wing = d.lines.filter(function (l) { return l.p === 'wings'; })[0];
    if (wing && isFr()) tips.push([money(unitCost({ p: 'periwings', q: wing.q }) - unitCost(wing)), 'Marinated wings this week: no marinade, no prep time. Price difference per dish.']);
    tips.push([money(.3), 'Raise the price by 30p: you keep ' + money(.3 / 1.2 * (1 - ch.pct / 100 * 1.2)) + ' more each time.']);
    var need = {}, wk = PC.week || 150;
    d.lines.forEach(function (l, i) { var q = PC.g[d.id + i] != null ? PC.g[d.id + i] : l.q, p = P[l.p], amt = q * wk, per = p.u === 'ea' ? p.w : p.w * 1000; need[l.p] = (need[l.p] || 0) + Math.ceil(amt / per); });
    PC.need = Object.keys(need).map(function (id) { return { p: id, q: need[id] }; });
    $('#pneed').innerHTML = '<div class="lab m">To make ' + wk + ' a week you need</div><div class="needl">' + PC.need.map(function (l) { return '<span><b>' + l.q + '</b> × ' + esc(P[l.p].n) + '</span>'; }).join('') + '</div><button class="btn full" style="margin-top:10px" data-act="stockUp">Add to next order · ' + money(PC.need.reduce(function (s, l) { return s + priceOf(P[l.p]) * l.q; }, 0)) + '</button>';
    $('#ptips').innerHTML = tips.map(function (t) { return '<div class="tip"><div class="h">' + t[0] + '</div><div>' + t[1] + '</div></div>'; }).join('');
  }
  AFTER.profit = function () {
    $('#cprod').value = PC.prod; calcCase();
    $('#cprod').onchange = function () { PC.prod = this.value; calcCase(); };
    $('#cport').oninput = function () { PC.portion = +this.value; calcCase(); };
    $('#pdish').value = PC.dish; $('#pprice').value = (PC.price != null ? PC.price : NFT.dishes[0].price).toFixed(2);
    function seg() { $$('#pch button').forEach(function (b) { b.classList.toggle('on', b.dataset.ch === PC.ch); b.setAttribute('aria-pressed', b.dataset.ch === PC.ch); }); }
    seg();
    $('#pch').onclick = function (e) { var b = e.target.closest('[data-ch]'); if (!b) return; PC.ch = b.dataset.ch; seg(); calcDish(); };
    $('#pdish').onchange = function () { PC.dish = this.value; PC.price = NFT.dishes.filter(function (x) { return x.id === PC.dish; })[0].price; $('#pprice').value = PC.price.toFixed(2); calcDish(); };
    $('#pprice').oninput = function () { PC.price = +this.value; calcDish(); };
    $('#pport').oninput = function () { PC.week = Math.max(1, +this.value || 1); calcDish(); };
    $('#pingr').addEventListener('change', function (e) { var i = e.target.dataset.gi; if (i == null) return; PC.g[PC.dish + i] = +e.target.value; calcDish(); });
    calcDish();
  };

  /* guides */
  var STEPI = { knife: 'M4 20L16 8l3 3L7 23zM16 8l3-5 2 2-2 6', towel: 'M5 4h14v16H5zM5 9h14M5 14h14', bowl: 'M3 11h18a9 9 0 0 1-18 0zM8 6c0-2 2-2 2-4M14 6c0-2 2-2 2-4', flame: 'M12 22c-4 0-7-3-7-7 0-5 5-7 5-12 3 2 9 6 9 12 0 4-3 7-7 7z', thermo: 'M10 14V4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z', book: 'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14', scale: 'M4 20h16l-2-10H6zM12 10V5M8 5h8', press: 'M6 3h12v5H6zM12 8v6M4 18h16v3H4z', timer: 'M12 22a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM12 14V10M9 2h6', box: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9', fridge: 'M6 2h12v20H6zM6 10h12M9 5v2M9 13v3' };
  function stepIll(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="#0B3F1C" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><g class="spin" style="transform-origin:12px 12px"><path d="' + (STEPI[k] || STEPI.box) + '"/></g></svg>'; }
  var GD = { cut: 'breast' };
  /* Kitchen guides (owner 16 Dec): pick what you've got → what you're making (or your kitchen) → how-to, temps, yield, menu idea, what you'll need. */
  var KG = { item: 'breast', dish: 'periGrill', kit: '' };
  function kgItems() { return NFT.kg.items.filter(function (it) { return P[it.p] && grpOk(P[it.p]); }); }
  function kgYield(d, p) { var case_ = priceOf(p); if (d.unit) { var per = p.u === 'ea' ? p.w / d.portion : null; return per ? { n: Math.floor(per), cost: case_ / per } : (p.u === 'kg' && d.unit ? { n: null, cost: null } : { n: null, cost: null }); } var n = p.u === 'kg' ? Math.floor(p.w * 1000 / d.portion) : null; return { n: n, cost: n ? case_ / n : null }; }
  function kgCost(d, p) {
    var y = kgYield(d, p), meat = y.cost;
    if (meat == null && d.unit && p.u === 'kg') { var g = { pieces: 130, quarter: 330, wings: 60, half: 700 }[d.unit] || 200; meat = priceOf(p) / p.w * (g * d.portion / 1000); y.n = Math.floor(p.w * 1000 / (g * d.portion)); }
    var food = (meat || 0) + d.extra, net = d.sell / 1.2;
    return { yieldN: y.n, food: food, gp: Math.round((net - food) / net * 100) };
  }
  function kgCore(d, p) { return p.c === 'frozen' && /doner/.test(p.id) ? '75°C on shaved meat' : '75°C core'; }
  function kgCards(ids) {
    return '<div class="kgneed">' + ids.filter(function (id) { return P[id] && grpOk(P[id]); }).map(function (id) {
      var p = P[id], q = S.cart[id] || 0, ok = allowed(id);
      return '<div class="kgcard">' + thumb(p) + '<div class="kgci"><b>' + esc(p.n) + '</b><span class="mut">' + esc(p.d) + ' · ' + money(priceOf(p)) + '</span><span class="kgp">' + esc(pitch(id)) + '</span></div>' +
        (!ok ? '<button class="addb ghostb" data-req="' + id + '">' + ((S.reqs || {})[id] ? '✓ Asked HQ' : 'Ask head office') + '</button>' : q ? '<span class="pill ok">On order · ' + q + '</span>' : '<button class="addb" data-kgadd="' + id + '">Add</button>') + '</div>';
    }).join('') + '</div>';
  }
  /* Easy-read cooking steps: one icon per step, times / temperatures / heat / equipment in bold, and "Other ways" for kitchens without that kit. */
  var STEP_IC = {
    knife: '<path d="M4 20L16 8l3 3L7 23z" transform="translate(0 -3)"/><path d="M16 5l3-2 2 2-2 3"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
    fire: '<path d="M12 21c-4 0-7-3-7-7 0-4 4-6 4-10 3 2 4 4 4 6 1-1 2-2 2-4 2 2 4 5 4 8 0 4-3 7-7 7z"/>',
    probe: '<path d="M14 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M16 14v3"/><path d="M4 20l8-8"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
    fryer: '<path d="M4 9h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 9V5h8v4M2 9h2M20 9h2"/>',
    pot: '<path d="M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M2 10h20M9 6c0-1.5 1-1.5 1-3M14 6c0-1.5 1-1.5 1-3"/>',
    snow: '<path d="M12 3v18M4 7.5l16 9M4 16.5l16-9"/>',
    wrap: '<path d="M5 8c4-3 10-3 14 0v8c-4 3-10 3-14 0z"/><path d="M5 12c4 2 10 2 14 0"/>'
  };
  function stepIcon(t) {
    t = t.toLowerCase();
    if (/probe|°c core|core temp/.test(t)) return 'probe';
    if (/cool|fridge|freez|thaw|defrost/.test(t) && !/marinat/.test(t)) return 'snow';
    if (/marinat|dip|toss|season|coat|breading|mix/.test(t)) return 'bowl';
    if (/\bfry|fryer/.test(t)) return 'fryer';
    if (/rest|hold|steam|simmer/.test(t) && !/grill/.test(t)) return /pot|simmer|steam|lid/.test(t) ? 'pot' : 'clock';
    if (/^(cut|slice|butterfl|score|lay the|open like|use \d)|\b(cut into|slice|butterfly|score|flatten|trim)\b/.test(t)) return 'knife';
    if (/grill|griddle|tandoor|oven|char|sear|seal|cook/.test(t)) return 'fire';
    if (/wrap|bun|roll|serve|build|box/.test(t)) return 'wrap';
    return 'clock';
  }
  function boldSteps(x) {
    var e = esc(x);
    return e.replace(/(\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+(?:[.,]\d+)?)?\s?(?:°C|°F))(\s(?:core|fan))?/g, '<b class="kgt">$1$2</b>')
      .replace(/(\d+(?:\s?[–-]\s?\d+)?\s?(?:min|mins|minutes|h|hrs|hours|seconds|secs|s)\b(?:\s(?:a side|each side))?)/g, '<b class="kgtm">$1</b>')
      .replace(/\b(high heat|medium heat|low heat|on high|on low|hot grill|hot griddle|medium-hot grill|hottest spot|single layer)\b/gi, '<b>$1</b>')
      .replace(/\b(fryer|griddle|grill|oven|tandoor|karahi|skewers?|pan|pot|lid|fridge|freezer|probe)\b/gi, '<b class="kge">$1</b>');
  }
  function stepLi(x, k) { return '<li><span class="kgic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + STEP_IC[stepIcon(x)] + '</svg></span><span class="kgn">' + (k + 1) + '</span><span class="kgx">' + boldSteps(x) + '</span></li>'; }
  var OTHER = [
    [/deep fry from frozen/i, ['No fryer: air fryer at 200°C for 12–15 min, shake halfway', 'Oven: 220°C fan on a wire rack for 18–22 min, turn once']],
    [/fry/i, ['No fryer: air fryer at 190°C for 14–18 min, spray the coating with oil first', 'Shallow fry: 2cm oil in a heavy pan at 170°C, 4–5 min a side']],
    [/chargrill|grill|tandoor/i, ['No grill: ridged griddle pan on high heat, same times, turn every 3 min', 'Oven: 220°C fan on a rack over a tray for 18–25 min, then 2 min under a hot grill for colour']],
    [/griddle/i, ['No griddle: heavy frying pan on high heat, cook in small batches', 'Oven: 220°C fan on a lined tray, 12–15 min, turn halfway']],
    [/karahi|pan|pot|simmer/i, ['No karahi: any wide heavy pan or casserole', 'Batch: cool below 8°C within 90 min, reheat to 75°C core']],
    [/dum|steam/i, ['No dum pot: oven at 160°C, dish sealed with foil and a lid, 25–30 min']],
    [/oven/i, ['No oven space: covered griddle on medium heat, turning, until 75°C core']]
  ];
  function otherWays(d) {
    var m = OTHER.filter(function (o) { return o[0].test(d.method); })[0]; if (!m) return '';
    return '<div class="kgalt"><div class="m">Other ways</div><ul>' + m[1].map(function (x) { return '<li>' + boldSteps(x) + '</li>'; }).join('') + '</ul></div>';
  }
  function kgResult() {
    var it = NFT.kg.items.filter(function (x) { return x.id === KG.item; })[0], d = NFT.kg.dishes[KG.dish], p = P[it.p];
    if (!d || !p) return '';
    var c = kgCost(d, p), cut = NFT.cuts.filter(function (x) { return x.id === it.id || x.id === it.p; })[0];
    var q = 'How do I make ' + d.n.toLowerCase() + ' with ' + p.n + '? Give me tips for a busy kitchen.';
    return '<div class="card kgres" id="kgres"><div class="m mut">' + esc(p.n) + '</div><div class="h" style="font-size:28px">' + esc(d.n) + '</div>' +
      '<div class="facts"><div class="fact"><div class="m">Method</div><b>' + esc(d.method) + '</b></div><div class="fact"><div class="m">Time</div><b>' + esc(d.time) + '</b></div><div class="fact"><div class="m">Heat</div><b>' + esc(d.heat) + '</b></div><div class="fact"><div class="m">Safe</div><b>' + kgCore(d, p) + '</b></div></div>' +
      '<ol class="kgsteps">' + d.steps.map(function (x, k) { return stepLi(x, k); }).join('') + '</ol>' + otherWays(d) +
      '<div class="kgmenu"><div class="m">Menu idea</div><b>' + esc(d.menu) + '</b><div class="kgnums"><span>Sell at <b>' + money(d.sell) + '</b></span><span>Food cost about <b>' + money(c.food) + '</b></span><span><b>' + (c.gp > 0 ? c.gp : 0) + '%</b> gross margin after VAT</span>' + (c.yieldN ? '<span>About <b>' + c.yieldN + '</b> portions a case</span>' : '') + '</div><p class="mut" style="font-size:12px;margin-top:6px">Guide only: based on today’s case price, ' + (d.unit ? d.portion + ' ' + d.unit : d.portion + 'g raw') + ' a portion and about ' + money(d.extra) + ' for sides and packaging.</p></div>' +
      '<div class="lab m" style="margin-top:14px">What you’ll need</div>' + kgCards([it.p].concat(d.need)) +
      '<button class="btn ghost full" style="margin-top:12px" data-askq="' + esc(q) + '">' + ico('bulb') + ' Ask the assistant about this</button>' +
      (cut ? '<div class="kgsafe"><div class="m mut">Storage &amp; safety</div><p style="font-size:13.5px;margin-top:4px"><b>Store</b> ' + cut.store + ' · <b>Shelf life</b> ' + cut.life + ' · <b>Prep</b> ' + cut.prep + '</p></div>' : '') +
      '<p class="mut" style="font-size:12px;margin-top:10px">Always follow your own food safety plan and probe the thickest piece.</p></div>';
  }
  PAGES.guides = function () {
    var items = kgItems(); if (!items.some(function (x) { return x.id === KG.item; })) KG.item = items[0].id;
    var it = NFT.kg.items.filter(function (x) { return x.id === KG.item; })[0];
    if (it.dishes.indexOf(KG.dish) < 0) KG.dish = it.dishes[0];
    return '<div class="phead"><div class="m">Kitchen guides</div><div class="h">What are you cooking today?</div><p>Pick what you’ve got and what you’re making: how to cook it, safe temps, portions and what it could earn.</p></div>' +
      '<div class="card kgpick"><div class="lab m">Your kitchen <span class="mut">(optional)</span></div><div class="kgrow" role="group" aria-label="Your kitchen">' + NFT.kg.kitchens.map(function (k) { return '<button class="chip sm' + (KG.kit === k.id ? ' on' : '') + '" data-kgkit="' + k.id + '" aria-pressed="' + (KG.kit === k.id) + '">' + esc(k.n) + '</button>'; }).join('') + '</div>' +
      '<div class="lab m" style="margin-top:14px">1 · What have you got?</div><div class="kgprods" role="group" aria-label="Product">' + items.map(function (x) { var p = P[x.p], dim = KG.kit && !NFT.kg.kitchens.filter(function (k) { return k.id === KG.kit; })[0].pick[x.id]; return '<button class="kgprod' + (x.id === KG.item ? ' on' : '') + (dim ? ' dim' : '') + '" data-kgitem="' + x.id + '" aria-pressed="' + (x.id === KG.item) + '">' + thumb(p) + '<span>' + esc(x.n) + '</span></button>'; }).join('') + '</div>' +
      '<div class="lab m" style="margin-top:14px">2 · What are you making?</div><div class="kgrow" role="group" aria-label="Dish">' + it.dishes.map(function (id) { return '<button class="chip' + (id === KG.dish ? ' on' : '') + '" data-kgdish="' + id + '" aria-pressed="' + (id === KG.dish) + '">' + esc(NFT.kg.dishes[id].n) + '</button>'; }).join('') + '</div></div>' +
      '<div id="kgout">' + kgResult() + '</div>' +
      '<div class="chead" style="margin-top:22px"><div class="ctitle h">Walkthroughs</div></div><div class="walk stag">' +
        NFT.walkthroughs.map(function (w) { return '<button class="wcard" data-walk="' + w.id + '"><span class="m mut">' + w.steps.length + ' steps · ' + w.time + '</span><span class="h">' + esc(w.n) + '</span><span class="wsteps">' + w.steps.map(function () { return '<i></i>'; }).join('') + '</span></button>'; }).join('') + '</div>';
  };
  function kgRedraw(full) {
    var y = window.scrollY;
    if (full) { render(); window.scrollTo(0, y); } else { var o = $('#kgout'); if (o) o.innerHTML = kgResult(); }
    var r = $('#kgres'); if (r && !RM) { r.classList.remove('kgin'); void r.offsetWidth; r.classList.add('kgin'); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kgitem],[data-kgdish],[data-kgkit],[data-kgadd]'); if (!b) return;
    if (b.dataset.kgadd) { var id = b.dataset.kgadd; addQty(id, 1); toast('1 × ' + P[id].n + ' added', { img: P[id].img, undo: undoCart }); kgRedraw(false); return; }
    if (b.dataset.kgkit) { KG.kit = KG.kit === b.dataset.kgkit ? '' : b.dataset.kgkit; if (KG.kit) { var pk = NFT.kg.kitchens.filter(function (k) { return k.id === KG.kit; })[0].pick; if (pk[KG.item]) KG.dish = pk[KG.item]; else { var f = kgItems().filter(function (x) { return pk[x.id]; })[0]; if (f) { KG.item = f.id; KG.dish = pk[f.id]; } } } kgRedraw(true); return; }
    if (b.dataset.kgitem) { KG.item = b.dataset.kgitem; var it = NFT.kg.items.filter(function (x) { return x.id === KG.item; })[0], pk2 = KG.kit ? NFT.kg.kitchens.filter(function (k) { return k.id === KG.kit; })[0].pick : {}; KG.dish = pk2[KG.item] || it.dishes[0]; kgRedraw(true); return; }
    if (b.dataset.kgdish) { KG.dish = b.dataset.kgdish; $$('[data-kgdish]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); kgRedraw(false); return; }
  });
  AFTER.guides = function () {};
  function walk(id, i) {
    var w = NFT.walkthroughs.filter(function (x) { return x.id === id; })[0], s = w.steps[i || 0]; i = i || 0;
    sheet('<div class="m mut" style="text-align:center">' + esc(w.n) + '</div><div class="wsteps" style="margin:12px 0">' + w.steps.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="wstage wslide"><div class="ill">' + stepIll(s.i) + '</div><div class="m mut">Step ' + (i + 1) + ' of ' + w.steps.length + '</div><div class="h">' + esc(s.t) + '</div><p>' + esc(s.d) + '</p></div>' +
      '<div class="onb"><div class="btns">' + (i ? '<button class="btn ghost" data-walk="' + id + '" data-i="' + (i - 1) + '">Back</button>' : '') + (i < w.steps.length - 1 ? '<button class="btn" data-walk="' + id + '" data-i="' + (i + 1) + '">Next</button>' : '<button class="btn" data-act="close">Done ✓</button>') + '</div></div>');
  }

  /* Free Kitchen Check */
  var KC = { step: 0, d: { type: '', days: {}, buy: {}, pain: {}, when: '' } };
  var KQ = [
    { k: 'type', t: 'What kind of kitchen?', o: ['Peri-peri / grill', 'Fried chicken', 'Burgers', 'Kebab & grill', 'Curry house', 'Pizza', 'Café or caterer'] },
    { k: 'buy', t: 'What do you buy most?', m: 1, o: ['Fresh chicken', 'Wings', 'Lamb & doner', 'Beef & burgers', 'Frozen chips', 'Sauces', 'Packaging', 'Drinks'] },
    { k: 'pain', t: 'What costs you most right now?', m: 1, o: ['Late or missed deliveries', 'Running out on a Friday', 'Cuts not consistent', 'Prices keep moving', 'Too much waste', 'App commission', 'Ordering takes too long'] },
    { k: 'days', t: 'When can we visit?', m: 1, days: 1, o: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }
  ];
  PAGES.check = function () {
    if (S.check) return '<div class="kc"><div class="phead"><div class="m">Free Kitchen Check · booked</div><div class="h">See you soon</div><p>Imran will WhatsApp you to confirm a time. It takes about 20 minutes and you’ll get a written report with savings worked out.</p></div><svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#14592A" stroke-width="6"/><path d="M30 52l14 14 27-30" fill="none" stroke="#14592A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg><div style="text-align:center;margin-top:16px"><a class="btn" href="#home">Back home</a></div></div>';
    var q = KQ[KC.step];
    return '<div class="kc"><div class="phead"><div class="m">Free Kitchen Check · step ' + (KC.step + 1) + ' of ' + (KQ.length + 1) + '</div><div class="h">' + (KC.step < KQ.length ? esc(q.t) : 'Where do we send it?') + '</div>' +
      (KC.step === 0 ? '<p>We look at what you buy, what you waste and what the apps take, then show where you could save. Free, no obligation, price isn’t the only thing we look at.</p>' : '') + '</div>' +
      '<div class="kcprog">' + KQ.concat([0]).map(function (_, k) { return '<i class="' + (k <= KC.step ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      (KC.step < KQ.length ? '<div class="' + (q.days ? 'days' : 'cklist') + ' stag">' + q.o.map(function (o) { var on = q.m ? !!KC.d[q.k][o] : KC.d[q.k] === o; return '<button class="ck" data-kc="' + esc(o) + '" aria-pressed="' + on + '"><span class="bx"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7l3 3 7-7" stroke="#fff" stroke-width="2.4" fill="none"/></svg></span>' + esc(o) + '</button>'; }).join('') + '</div>'
        : '<div class="card"><div class="field" style="margin-top:0"><label for="kcn">Your name</label><input class="inp" id="kcn" autocomplete="name" value="Hamza"></div><div class="field"><label for="kcp">WhatsApp number</label><input class="inp" id="kcp" type="tel" inputmode="tel" autocomplete="tel" value="07700 900123"></div><div class="field"><label for="kct">Best time</label><select class="inp" id="kct"><option>Morning, before service</option><option>Afternoon, 2–5pm</option><option>Late, after close</option></select></div></div>') +
      '<div class="onb"><div class="btns" style="margin-top:18px">' + (KC.step ? '<button class="btn ghost" data-act="kcBack">Back</button>' : '') + '<button class="btn" data-act="kcNext">' + (KC.step < KQ.length ? 'Next' : 'Book my Kitchen Check') + '</button></div></div></div>';
  };

  /* locker */
  PAGES.locker = function () {
    return '<div class="phead"><div class="m">97–105 Wingate Road · open 24/7</div><div class="h">Never run out</div><p>Ran out mid-service? Reserve emergency stock and collect it from the locker with a PIN, any time. It goes on your account.</p></div>' +
      '<div class="bays stag">' + NFT.locker.map(function (b) { return '<button class="bay" data-bay="' + b.bay + '"' + (b.left ? '' : ' disabled') + '><span class="bn">BAY ' + b.bay + '</span><span class="pill tp ' + (b.t === 'frozen' ? '' : b.t === 'chilled' ? 'ok' : 'warn') + '">' + b.t + '</span><b>' + esc(b.n) + '</b><span class="mut" style="font-size:13px">' + b.size + '</span><span class="row" style="justify-content:space-between"><b>' + money(b.price) + '</b><span class="mut" style="font-size:12.5px">' + (b.left ? b.left + ' left' : 'Empty, refilled 6am') + '</span></span></button>'; }).join('') + '</div>';
  };

  PAGES.more = PAGES.home;

  /* ---------- order placing & payment ---------- */
  function forgot() {
    var miss = NFT.usualRank.filter(function (id) { return !S.cart[id] && allowed(id) && (NFT.lastFriday[id] || NFT.history.filter(function (o) { return o[id]; }).length >= 2); }).slice(0, 4);
    if (!miss.length) return '';
    return '<div class="forgot"><div class="lab m">Did you forget?</div><div class="fchips">' + miss.map(function (id) { var lq = NFT.lastFriday[id] || 1; return '<button class="chip sm" data-forgot="' + id + '" data-n="' + lq + '">+ ' + lq + ' × ' + esc(P[id].n) + '</button>'; }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-forgot]'); if (!b) return; addQty(b.dataset.forgot, +b.dataset.n); b.disabled = true; b.textContent = '✓ ' + b.textContent.slice(2); var sl = $('#sheet .sl'); if (sl) sl.innerHTML = sl.innerHTML.replace(/£[\d,]+\.\d\d/, money(totals().inc + (totals().ex >= FREE ? 0 : 9.5))); });
  function placeSheet() {
    var t = totals(), nd = nextDelivery();
    if (!t.n) { toast('Your order is empty'); return; }
    if (MODE() === 'staff') { sendMgr(); return; }
    if (isSite()) {
      var needs = t.ex > G.approvalOver;
      sheet(reviewBar() + '<div class="h st">' + (needs ? 'Send to HQ' : 'Place order') + '</div><p class="sl">' + nd.day + ' ' + fmtDate(nd.date) + ' · ' + A.slot + ' · <b>' + money(t.ex) + '</b> ex VAT · ' + (A.billing === 'hq' ? 'billed to HQ' : 'your 30-day account') + '</p>' +
        (needs ? '<p class="risk">Pepe’s HQ approves orders over <b>' + money(G.approvalOver) + '</b>. Faisal gets it straight away; it stays on the ' + nd.day + ' van if approved before 8pm.</p><div class="field"><label for="hqNote">Note for HQ (optional)</label><input class="inp" id="hqNote" placeholder="e.g. Match on Saturday, expecting a busy night"></div>' : '<p class="risk">All items are on your approved list at HQ prices.</p>') +
        forgot() + '<button class="btn full red" style="margin-top:16px" data-act="' + (needs ? 'sendHQ' : 'confirm') + '">' + (needs ? 'Send for approval' : 'Confirm order') + '</button>');
      return;
    }
    sheet(reviewBar() + '<div class="h st">' + (S.placed ? 'Update order' : 'Place order') + '</div><p class="sl">' + nd.day + ' ' + fmtDate(nd.date) + ' · ' + A.slot + ' · ' + money(t.inc + (t.ex >= FREE ? 0 : 9.5)) + ' inc VAT</p>' +
      '<div class="opts" role="radiogroup" aria-label="How to pay">' +
        opt('acc', 'On your 30-day account', 'Due ' + fmtDate(new Date(nd.date.getTime() + A.terms * 864e5)) + ' · ' + money(A.creditLeft) + ' credit left', true) +
        opt('card', 'Card, Apple Pay or Google Pay', 'Paid now, receipt by email', false, '<span class="paylogo"><img src="../shared/img/brands/visa.svg" alt="Visa" height="11"></span><span class="paylogo"><img src="../shared/img/brands/apple-pay.svg" alt="Apple Pay" height="15"></span><span class="paylogo"><img src="../shared/img/brands/google-pay.svg" alt="Google Pay" height="15"></span>') +
        opt('cod', 'Card on delivery', 'Bilal brings the card machine', false) +
      '</div>' + forgot() + '<button class="btn full red" style="margin-top:16px" data-act="confirm">Confirm order</button><p class="note">You can change it until 8pm ' + DAYS[nd.cut.getDay()] + '. Card payments are secured by Stripe, with fraud checks built in.</p><button class="more-b" style="display:block;margin:6px auto 0" data-act="waOrder">Prefer WhatsApp? Send this order to Imran</button>');
  }
  function reviewBar() { return '<div class="revbar"><button class="rb-back" data-act="backOrder">' + ico('back') + '<span>Back to ordering</span></button><button class="rb-home" data-act="homeClose">' + ico('home') + '<span>Home</span></button></div>'; }
  function opt(v, b, s, on, ic) { return '<button class="opt' + (on ? ' on' : '') + '" role="radio" aria-checked="' + !!on + '" data-pay="' + v + '"><span class="rd"></span><span class="ot"><b>' + b + '</b><span>' + s + '</span></span>' + (ic ? '<span class="ic">' + ic + '</span>' : '') + '</button>'; }
  function confirmed() {
    S.placed = true; S.lastSource = Object.keys(S.cart).some(function (id) { return (S.chatTag || {})[id]; }) ? 'chat' : 'portal'; save(); var nd = nextDelivery();
    sheet('<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#14592A" stroke-width="6"/><path d="M30 52l14 14 27-30" fill="none" stroke="#14592A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="h st" style="margin-top:12px">Order placed</div><p class="sl">' + nd.day + ' ' + A.slot + ' on ' + A.van + '. We’ll WhatsApp you when the van leaves.</p>' + (S.lastSource === 'chat' ? '<p class="note">Started in the assistant chat · tagged for reporting</p>' : '') +
      '<div class="opts"><button class="opt" data-act="makeStanding"><span class="ot"><b>Make this my standing order</b><span>Same order every ' + DAYS[S.standing.day] + ', change any time</span></span></button></div><button class="btn full" style="margin-top:14px" data-act="close">Done</button>');
    drawNav(route); if (route === 'order') { $('#sum').innerHTML = summary(); }
  }

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-q],[data-fav],[data-act],[data-walk],[data-kc],[data-bay],[data-inv],[data-addp],[data-sq],[data-pay],[data-chip],[data-addall],[data-notify],[data-askq],[data-bundle],[data-star],[data-pref],.prof[data-mode],[data-req],[data-apv],[data-specs],[data-bill],[data-rpt]');
    if (!t) return;
    if (t.dataset.q) { var id = t.dataset.q, d = +t.dataset.d, was = S.cart[id] || 0; setQty(id, was + d); if (!was && d > 0) afterAdd(id); return; }
    if (t.dataset.fav) { S.favs[t.dataset.fav] = S.favs[t.dataset.fav] ? 0 : 1; save(); t.classList.toggle('on'); t.setAttribute('aria-pressed', !!S.favs[t.dataset.fav]); return; }
    if (t.dataset.walk) { walk(t.dataset.walk, +(t.dataset.i || 0)); return; }
    if (t.dataset.kc != null) { var q = KQ[KC.step], o = t.dataset.kc; if (q.m) { KC.d[q.k][o] = !KC.d[q.k][o]; t.setAttribute('aria-pressed', KC.d[q.k][o]); } else { KC.d[q.k] = o; $$('[data-kc]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); setTimeout(function () { KC.step++; render(); }, RM ? 0 : 220); } return; }
    if (t.dataset.bay) { lockerSheet(t.dataset.bay); return; }
    if (t.dataset.inv) { invSheet(+t.dataset.inv); return; }
    if (t.dataset.addp) { addQty(t.dataset.addp, 1); toast('1 case of ' + P[t.dataset.addp].n + ' added', { img: P[t.dataset.addp].img, undo: undoCart }); return; }
    if (t.dataset.sq) { var it = S.standing.items, k = t.dataset.sq; it[k] = Math.max(0, (it[k] || 0) + +t.dataset.d); if (!it[k]) delete it[k]; save(); $('#stList').innerHTML = standingList(); return; }
    if (t.dataset.pay) { $$('[data-pay]').forEach(function (b) { b.classList.toggle('on', b === t); b.setAttribute('aria-checked', b === t); }); return; }
    if (t.dataset.mode) { setMode(t.dataset.mode); return; }
    if (t.dataset.req) { requestHQ(t.dataset.req); return; }
    if (t.dataset.apv) { decide(t.dataset.apv, t.dataset.d); return; }
    if (t.dataset.specs) { var sp = t.dataset.specs.split(':'); G.spec[sp[0]] = G.spec[sp[0]] || { s: 'off', band: P[sp[0]].p }; G.spec[sp[0]].s = sp[1]; saveSpec(); $$('[data-specs^="' + sp[0] + ':"]').forEach(function (b) { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); }); toast(P[sp[0]].n + ': ' + ({ ok: 'sites may order', lock: 'locked brand spec', off: 'not allowed' })[sp[1]]); return; }
    if (t.dataset.bill) { var bs = t.dataset.bill.split(':'); G.sites.filter(function (x) { return x.id === bs[0]; })[0].billing = bs[1]; saveSpec(); render(); return; }
    if (t.dataset.rpt) { RPT = t.dataset.rpt; render(); return; }
    if (t.dataset.notify) { S.notify = S.notify || {}; S.notify[t.dataset.notify] = !S.notify[t.dataset.notify]; save(); refreshOrderBits(t.dataset.notify); toast(S.notify[t.dataset.notify] ? 'We’ll message you when ' + P[t.dataset.notify].n + ' is back' : 'Alert removed'); return; }
    if (t.dataset.askq) { openAI(); send(t.dataset.askq); return; }
    if (t.dataset.bundle) { var bd = NFT.bundles.filter(function (x) { return x.id === t.dataset.bundle; })[0]; snap(); Object.keys(bd.items).forEach(function (id) { S.cart[id] = (S.cart[id] || 0) + bd.items[id]; }); save(); bar(); drawNav(route); toast(bd.n + ' added · ' + money(totals(bd.items).ex), { undo: undoCart }); return; }
    if (t.dataset.star) { S.rated = +t.dataset.star; save(); $$('[data-star]').forEach(function (b) { b.classList.toggle('on', +b.dataset.star <= S.rated); b.setAttribute('aria-pressed', +b.dataset.star <= S.rated); }); var rf = $('#rateMore'); if (rf) rf.hidden = false; return; }
    if (t.dataset.pref) { var g = t.dataset.pref.split(':'); S.prefs = S.prefs || {}; S.prefs[g[0]] = g[1]; save(); $$('[data-pref^="' + g[0] + ':"]').forEach(function (b) { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); }); return; }
    if (t.dataset.chip != null) { chipAct(CHIPS[+t.dataset.chip], t); return; }
    if (t.dataset.addall != null) { addAll(BATCH[+t.dataset.addall], t); return; }
    var a = t.dataset.act;
    switch (a) {
      case 'close': closeSheet(); break;
      case 'more-t': var p = $('#mt-' + t.dataset.id), op = p.classList.toggle('open'); t.textContent = op ? 'Show less' : 'Show more'; t.setAttribute('aria-expanded', op); break;
      case 'reorder': S.chatTag = S.chatTag; snap(); Object.keys(NFT.lastFriday).forEach(function (id) { S.cart[id] = Math.max(S.cart[id] || 0, NFT.lastFriday[id]); }); save(); closeSheet(); if (route !== 'order') go('order'); else render(); toast('Friday’s order added: ' + money(totals().ex), { undo: undoCart }); break;
      case 'add': addQty(t.dataset.p, 1); afterAdd(t.dataset.p); break;
      case 'place': MODE() === 'staff' ? sendMgr() : placeSheet(); break;
      case 'confirm': confirmed(); break;
      case 'sendHQ': S.waiting[MODE()] = true; S.placed = true; G.approvals.unshift({ id: 'A-' + (119 + Math.floor(Math.random() * 50)), site: 'dunstable', who: 'Hamza', when: 'Just now', total: totals().ex, lines: JSON.parse(JSON.stringify(S.cart)), why: 'Over ' + money(G.approvalOver), note: ($('#hqNote') || {}).value || '' }); saveSpec(); save();
        sheet('<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#C27A0E" stroke-width="6"/><path d="M50 26v26l14 10" fill="none" stroke="#C27A0E" stroke-width="7" stroke-linecap="round"/></svg><div class="h st" style="margin-top:12px">Waiting for HQ</div><p class="sl">Sent to Faisal at Pepe’s HQ. You’ll get a message when it’s approved, usually within the hour.</p><button class="btn full" style="margin-top:14px" data-act="close">OK</button>'); if (route === 'order') $('#sum').innerHTML = summary(); break;
      case 'sendMgr': sendMgr(); break;
      case 'addSite': addSiteSheet(); break;
      case 'addStaff': addStaffSheet(); break;
      case 'siteSave': closeSheet(); toast('Site added. Nasons will set up its delivery slot.'); break;
      case 'staffSave': closeSheet(); toast('Invite sent by WhatsApp'); break;
      case 'consol': consolSheet(); break;
      case 'hqMsg': hqMsgSheet(); break;
      case 'hqMsgSend': var hmv = ($('#hm') || {}).value; if (hmv) G.messages.unshift({ from: 'Faisal · HQ', when: 'Just now', t: hmv }); saveSpec(); closeSheet(); toast('Message sent to all sites'); break;
      case 'joinOk': var jr = G.joinReqs.splice(+t.dataset.i, 1)[0]; G.sites.push({ id: 'new' + Date.now(), n: jr.biz.replace(' (new)', ''), area: 'To confirm', mgr: jr.n, spendW: 0, spendM: 0, due: 0, overdue: 0, billing: 'hq', par: 'ok', slot: '7:00–8:00' }); G.staff.push({ n: jr.n, role: 'Manager', site: jr.biz.replace(' (new)', '') }); saveSpec(); render(); toast(jr.n + ' approved as manager of ' + jr.biz.replace(' (new)', '')); break;
      case 'joinNo': G.joinReqs.splice(+t.dataset.i, 1); saveSpec(); render(); toast('Request declined'); break;
      case 'rmSite': var rs = t.dataset.s; if (t.dataset.sure) { G.sites = G.sites.filter(function (x) { return x.id !== rs; }); saveSpec(); render(); toast('Site removed. Its orders and invoices are kept.'); } else { t.dataset.sure = 1; t.textContent = 'Tap again to remove'; t.classList.add('on'); } break;
      case 'shareCode': window.open('https://wa.me/?text=' + encodeURIComponent('Join Pepe’s on the Nasons trade portal: sign up and enter code ' + G.joinCodes[0].code + ' (' + G.joinCodes[0].exp + ').'), '_blank', 'noopener'); break;
      case 'newCode': G.joinCodes = [{ code: 'PEPES-' + Math.random().toString(36).slice(2, 6).toUpperCase(), uses: 'Multi-use, HQ approves each request', exp: 'Expires in 14 days', used: 0 }]; saveSpec(); render(); toast('New single-use code made'); break;
      case 'offTog': var of = G.offers.filter(function (x) { return x.id === t.dataset.o; })[0]; of.on = !of.on; t.setAttribute('aria-checked', of.on); saveSpec(); toast(of.n + (of.on ? ' is live at every site' : ' paused')); break;
      case 'newOffer': sheet('<div class="h st">New group deal</div><div class="field"><label for="g1">Type</label><select class="inp" id="g1"><option>HQ-funded money off (all sites)</option><option>Volume tier across the group</option><option>Launch pack for a new site</option></select></div><div class="field"><label for="g2">Products</label><select class="inp" id="g2">' + NFT.products.filter(function (p) { return G.spec[p.id]; }).map(function (p) { return '<option>' + esc(p.n) + '</option>'; }).join('') + '</select></div><div class="field"><label for="g3">Amount off a case</label><input class="inp" id="g3" type="number" inputmode="decimal" value="1.50"></div><div class="field"><label for="g4">Runs</label><select class="inp" id="g4"><option>Next 7 days</option><option>This month</option></select></div><button class="btn full" style="margin-top:14px" data-act="close">Start the deal (demo)</button>'); break;
      case 'welcomeOff': S.seenOnb = true; save(); var wc = $('.welcome'); if (wc) { wc.classList.add('leaving'); setTimeout(function () { wc.remove(); }, RM ? 0 : 400); } break;
      case 'docOpen': toast('Opens the PDF (demo)'); break;
      case 'recallDone': G.recalls[0].done.dunstable = true; saveSpec(); render(); toast('Thanks. HQ and Nasons can see it’s been removed.'); break;
      case 'makeStanding': S.standing.items = JSON.parse(JSON.stringify(S.cart)); save(); closeSheet(); toast('Saved as your ' + DAYS[S.standing.day] + ' standing order'); break;
      case 'ai': openAI(); break;
      case 'aiClose': closeAI(); break;
      case 'more': moreSheet(); break;
      case 'switcher': switcher(); break;
      case 'talkImran': e.preventDefault(); window.open('https://wa.me/' + A.rep.wa + '?text=' + encodeURIComponent('Hi Imran, it’s ' + A.short + '.'), '_blank', 'noopener'); break;
      case 'liveTrack': if (AFTER._track) AFTER._track(); break;
      case 'stPause': S.standing.paused = !S.standing.paused; save(); t.setAttribute('aria-checked', !S.standing.paused); toast(S.standing.paused ? 'Standing order paused' : 'Standing order back on'); break;
      case 'saveNote': toast('Note saved for Bilal'); break;
      case 'statement': statementSheet(); break;
      case 'print': window.print(); break;
      case 'printSheet': document.body.classList.add('printing-sheet'); window.print(); setTimeout(function () { document.body.classList.remove('printing-sheet'); }, 500); break;
      case 'pay': paySheet(); break;
      case 'homeClose': closeSheet(); go('home'); break;
      case 'backOrder': closeSheet(); if (route !== 'order') go('order'); break;
      case 'apply': applySheet(); break;
      case 'signin': closeSheet(); setTimeout(function () { authOpen(null); }, RM ? 0 : 200); break;
      case 'signup': closeSheet(); setTimeout(function () { authOpen('up', true); }, RM ? 0 : 200); break;
      case 'ssoFill': var f1 = $('#ap1'); if (f1) { f1.value = 'Flame Yard Peri Peri Ltd'; toast('Signed in (demo): name and email filled in'); } break;
      case 'applySend': closeSheet(); toast('Application sent. We’ll check references and reply within 2 working days.', { ms: 5200 }); break;
      case 'kcNext': if (KC.step < KQ.length) { KC.step++; render(); } else { S.check = { at: Date.now(), d: KC.d }; save(); render(); toast('Kitchen Check booked'); } break;
      case 'kcBack': KC.step = Math.max(0, KC.step - 1); render(); break;
      case 'lockRes': var b = NFT.locker.filter(function (x) { return x.bay === t.dataset.bay; })[0]; lockerDone(b); break;
      case 'aiPhoto': $('#aiFile').click(); break;
      case 'photoOrder': openAI(); setTimeout(function () { $('#aiFile').click(); }, 200); break;
      case 'tipOff': S.tipOff = 1; save(); t.parentNode.remove(); break;
      case 'clearSearch': OF.q = ''; OF.cat = 'all'; render(); break;
      case 'draftEdit': applyDraft(); go('order'); toast('Draft added. Change anything, then place it.', { undo: undoCart }); break;
      case 'draftConfirm': applyDraft(); placeSheet(); break;
      case 'stockUp': snap(); PC.need.forEach(function (l) { S.cart[l.p] = (S.cart[l.p] || 0) + l.q; }); save(); bar(); drawNav(route); toast('Added ' + PC.need.length + ' lines to ' + nextDelivery().day + '’s order', { undo: undoCart }); break;
      case 'rateSend': S.ratedSent = true; save(); var rc = $('#rateCard'); if (rc) rc.innerHTML = '<div class="lab m">Today’s delivery</div><p style="margin-top:6px"><b>Thanks.</b> Imran sees every rating, and anything under 4 stars gets a call back.</p>'; break;
      case 'savePrefs': S.prefs = S.prefs || {}; S.prefs.note = ($('#dnote') || {}).value || ''; save(); toast('Saved. Bilal and the cutting room will see this.'); break;
      case 'a11y': a11ySheet(); break;
      case 'lang': closeSheet(); setTimeout(function () { window.NFDom && NFDom.pop(); }, $('#sheet.on') ? 220 : 0); break;
      case 'human': handover(); break;
      case 'voiceMode': AI.voice = !AI.voice; t.setAttribute('aria-pressed', AI.voice); t.classList.toggle('on', AI.voice); if (!AI.voice && window.speechSynthesis) speechSynthesis.cancel(); toast(AI.voice ? 'Replies will be read aloud' : 'Read aloud off'); break;
      case 'mic': dictate(t); break;
      case 'waOrder': window.open('https://wa.me/' + A.rep.wa + '?text=' + encodeURIComponent('Hi Imran, ' + A.short + ' here. Order for ' + nextDelivery().day + ': ' + (Object.keys(S.cart).map(function (id) { return S.cart[id] + ' × ' + P[id].n; }).join(', ') || 'same as usual')), '_blank', 'noopener'); break;
      case 'wa': window.open(t.dataset.href, '_blank', 'noopener'); break;
    }
  });
  document.addEventListener('change', function (e) { if (e.target.dataset.qin) { setQty(e.target.dataset.qin, +e.target.value || 0); return; } if (e.target.dataset.sub) { S.subs[e.target.dataset.sub] = e.target.value; save(); toast('If short: ' + NFT.subRules.filter(function (r) { return r.id === e.target.value; })[0].n); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('#sheet').classList.contains('on')) closeSheet(); else if ($('#ai').classList.contains('open')) closeAI(); }
    if (e.key === 'Enter' && e.target.matches('tr[data-inv],tr[data-addp]')) e.target.click();
  });
  $('#scrim').onclick = closeSheet;

  function afterAdd(id) {
    var p = P[id], g = NFT.goesWith[id];
    if (g && !S.cart[g] && !S.offered['t' + g]) { S.offered['t' + g] = 1; save(); toast(p.n + ' added. Need ' + P[g].n + ' too? ' + money(priceOf(P[g])) + (NFT.pitch[g] ? ' · ' + NFT.pitch[g] : ''), { img: P[g].img }); }
    else toast('1 case of ' + p.n + ' added', { img: p.img, undo: undoCart });
  }

  /* ---------- sheets: more, switcher, invoice, statement, pay, apply, locker ---------- */
  function moreSheet() {
    var L = { prices: ['list', 'Price list', 'This week’s prices and changes'], profit: ['calc', 'Price calculator', 'Per kg, per portion, menu margins'], guides: ['book', 'Kitchen guides', 'Storage, cooking, walkthroughs'], check: ['check', 'Free Kitchen Check', 'We show you where to save'], locker: ['lock', 'Out-of-hours locker', 'Emergency stock, 24/7'], reports: ['calc', 'Reports', 'Spend by site and by product'], compliance: ['book', 'Compliance', 'Certificates, allergens, temperatures'], team: ['user', 'Sites & staff', 'Add sites, staff and roles'] };
    sheet('<div class="h st">More</div><div class="opts">' + MORE_R.map(function (r) { return [r].concat(L[r]); }).map(function (x) { return '<a class="opt" href="#' + x[0] + '" data-act="close">' + ico(x[1]) + '<span class="ot"><b>' + x[2] + '</b><span>' + x[3] + '</span></span></a>'; }).join('') + '</div>');
  }
  function switcher() {
    var m = MODE(), L = [['single', 'FY', 'var(--red)', 'Flame Yard Peri Peri', 'Single business · account NF-2219'], ['hq', 'HQ', 'var(--g)', 'Pepe’s Piri Piri · franchise HQ', 'Franchise admin · ' + G.sites.length + ' sites'], ['site', 'PD', 'var(--g2)', 'Pepe’s Luton – Dunstable Road', 'Franchise site · manager (Hamza)'], ['staff', 'DK', '#C27A0E', 'Pepe’s Luton – Dunstable Road', 'Kitchen staff (Danyal): can build a basket only']];
    sheet('<div class="h st">Switch account</div><p class="sl">Demo: see the portal as each type of trade customer.</p><div class="opts">' + L.map(function (x) { return '<button class="prof' + (x[0] === m ? ' on' : '') + '" data-mode="' + x[0] + '" aria-pressed="' + (x[0] === m) + '"><span class="av" style="background:' + x[2] + '">' + x[1] + '</span><span class="ot"><b>' + x[3] + '</b><span class="mut" style="font-size:12.5px;display:block">' + x[4] + '</span></span></button>'; }).join('') + '</div><button class="btn ghost full" style="margin-top:14px" data-act="signin">Sign in to a different trade account</button>');
  }
  function setMode(m) {
    S.carts[MODE()] = S.cart; S.waiting = S.waiting || {};
    var pl = S.placedBy || {}; pl[MODE()] = S.placed; S.placedBy = pl;
    S.mode = m; S.cart = S.carts[m] || {}; S.placed = !!pl[m]; undoStack = [];
    applyMode(); save(); closeSheet(); log.innerHTML = ''; HIST = []; $('#aiQuick').innerHTML = '';
    if (location.hash === '#home' || !location.hash) render(); else location.hash = 'home';
    toast(m === 'hq' ? 'Now viewing as Pepe’s HQ' : m === 'site' ? 'Now viewing as Pepe’s Dunstable Road (manager)' : m === 'staff' ? 'Now viewing as Dunstable Road kitchen staff' : 'Now viewing as Flame Yard Peri Peri');
  }
  function invLines(v) {
    var base = NFT.lastFriday, k = v.amt / totals(base).inc;
    return Object.keys(base).map(function (id) { var q = base[id]; return [P[id].n, q, priceOf(P[id]) * k]; });
  }
  function invSheet(i) {
    var v = INVOICES[i], L = invLines(v);
    sheet('<div class="inv"><div class="ih"><div><div class="h" style="font-size:30px">Invoice</div><div class="m mut">' + v.no + '</div></div><img src="' + IMG + 'logo_c.png" alt="Nasons Farm Fresh"></div>' +
      '<div class="meta"><div><div class="m">Date</div><b>' + fmtDate(v.d) + '</b></div><div><div class="m">Due</div><b>' + fmtDate(v.due) + '</b></div><div><div class="m">Status</div><b>' + (v.paid ? 'Paid' : 'On account') + '</b></div></div>' +
      '<table class="tbl"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead><tbody>' + L.map(function (l) { return '<tr><td>' + esc(l[0]) + '</td><td class="r">' + l[1] + '</td><td class="r">' + money(l[1] * l[2]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="stot"><span class="m">Total inc VAT</span><span class="h">' + money(v.amt) + '</span></div><p class="note">Demo invoice · Nasons Farm Fresh Ltd, 97–105 Wingate Road, Luton LU4 8PZ</p></div>' +
      '<div class="row noprint" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" data-act="printSheet">' + ico('print') + 'Print / PDF</button>' + (v.paid ? '' : '<button class="btn" style="flex:1" data-act="pay">Pay now</button>') + '</div>', true);
  }
  function statementSheet() {
    var open = INVOICES.filter(function (v) { return !v.paid; });
    sheet('<div class="inv"><div class="ih"><div><div class="h" style="font-size:30px">Statement</div><div class="m mut">' + esc(A.name) + ' · ' + fmtDate(today) + '</div></div><img src="' + IMG + 'logo_c.png" alt="Nasons Farm Fresh"></div>' +
      '<table class="tbl" style="margin-top:14px"><thead><tr><th>Invoice</th><th>Date</th><th>Due</th><th class="r">Amount</th></tr></thead><tbody>' + open.map(function (v) { return '<tr><td>' + v.no + '</td><td>' + fmtDate(v.d) + '</td><td>' + fmtDate(v.due) + '</td><td class="r">' + money(v.amt) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="stot"><span class="m">Balance · £0.00 overdue</span><span class="h">' + money(A.open) + '</span></div></div><button class="btn ghost full noprint" style="margin-top:14px" data-act="printSheet">' + ico('print') + 'Print / PDF</button>', true);
  }
  function paySheet() {
    var open = INVOICES.filter(function (v) { return !v.paid; });
    sheet('<div class="h st">Pay an invoice</div><div class="field"><label for="payi">Invoice</label><select class="inp" id="payi">' + open.map(function (v) { return '<option>' + v.no + ' · ' + money(v.amt) + ' · due ' + fmtDate(v.due) + '</option>'; }).join('') + '<option>All open invoices · ' + money(A.open) + '</option></select></div>' +
      '<div class="opts">' + opt('card', 'Card, Apple Pay or Google Pay', 'Secure checkout by Stripe', true) + opt('dd', 'Direct debit', 'Set it once, paid on the due date', false) + '</div><button class="btn full" style="margin-top:16px" data-act="close">Continue (demo)</button>');
  }
  function authOpen(start, fromApply) {
    if (!window.NasonsAuth) return;
    NasonsAuth.open({ mode: 'trade', start: start, img: IMG + 'google_g.svg',
      onApply: function () { applySheet(); },
      onDone: function (u) { if (fromApply) { applySheet(); setTimeout(function () { var f = $('#ap1'); if (f && !f.value) f.value = u.name + (u.via === 'email' ? '' : ' Ltd'); }, 30); toast('Signed in (demo) as ' + u.name + '. Finish your application below.'); } else toast('Signed in (demo) as ' + u.name); } });
  }
  function applySheet() {
    sheet('<div class="h st">Apply for 30 days on account</div><p class="sl">Subject to eligibility and trade references.</p>' +
      '<div class="row" style="gap:8px;margin-top:14px"><button class="btn ghost" style="flex:1" data-act="ssoFill"><img src="' + IMG + 'google_g.svg" alt="" width="18" height="18">Google</button><button class="btn ghost" style="flex:1" data-act="ssoFill"><svg width="16" height="18" viewBox="0 0 16 19" aria-hidden="true"><path fill="currentColor" d="M13.3 10c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.9-.9-3.1-.8C3.7 4.7 2.2 5.6 1.4 7c-1.7 2.9-.4 7.2 1.2 9.6.8 1.1 1.7 2.4 2.9 2.4 1.2-.1 1.6-.8 3-.8s1.8.8 3 .7c1.3 0 2.1-1.2 2.8-2.3.9-1.3 1.3-2.6 1.3-2.7 0 0-2.4-.9-2.3-3.9zM11 3c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z"/></svg>Apple</button></div><button class="btn ghost full" style="margin-top:8px" data-act="signup">Use email and password</button><p class="note">Sign up with Google, Apple or email to fill in your name and email. Already trade? <button class="lnk" data-act="signin">Sign in</button></p>' +
      '<div class="field"><label for="ap1">Business name</label><input class="inp" id="ap1" autocomplete="organization"></div>' +
      '<div class="field"><label for="ap2">Business type</label><select class="inp" id="ap2"><option>Limited company</option><option>Sole trader</option><option>Partnership</option><option>Charity or community kitchen</option></select></div>' +
      '<div class="field"><label for="ap3">Trading for</label><select class="inp" id="ap3"><option>Less than 1 year</option><option>1–3 years</option><option>3+ years</option></select></div>' +
      '<div class="field"><label for="ap4">Two trade references (supplier name and phone)</label><textarea class="inp" id="ap4" rows="3"></textarea></div>' +
      '<div class="field"><label for="ap5">Monthly spend you expect</label><select class="inp" id="ap5"><option>Up to £1,000</option><option>£1,000–£3,000</option><option>£3,000–£8,000</option><option>£8,000+</option></select></div>' +
      '<p class="risk">We check references and may run a business credit check. If an account isn’t right yet, you can still order and pay by card.</p><button class="btn full" style="margin-top:14px" data-act="applySend">Send application</button>');
  }
  function lockerSheet(bay) {
    var b = NFT.locker.filter(function (x) { return x.bay === bay; })[0];
    sheet('<div class="h st">Bay ' + b.bay + '</div><p class="sl">' + esc(b.n) + ' · ' + b.size + ' · <b>' + money(b.price) + '</b> on your account</p><button class="btn full red" style="margin-top:18px" data-act="lockRes" data-bay="' + b.bay + '">Reserve and get my PIN</button><p class="note">Held for 2 hours. 97–105 Wingate Road, side gate.</p>');
  }
  function lockerDone(b) {
    var pin = String(1000 + Math.floor(Math.random() * 9000));
    b.left = Math.max(0, b.left - 1);
    sheet('<div class="h st">Your PIN</div><p class="sl">Bay ' + b.bay + ' · ' + esc(b.n) + '</p><div class="pin">' + pin.split('').map(function (n, i) { return '<span style="animation-delay:' + i * .08 + 's">' + n + '</span>'; }).join('') + '</div><p class="note">Valid for 2 hours. We’ve also sent it to your WhatsApp.</p><button class="btn full" style="margin-top:14px" data-act="close">Done</button>');
    if (route === 'locker') render();
  }

  /* =====================================================================
     ASSISTANT CHAT
     ===================================================================== */
  var AI = { live: false, busy: false };
  var CHIPS = [], BATCH = [];
  var log = $('#aiLog');
  (function () {
    var hd = $('#ai header'), x = $('#ai .x');
    var tools = document.createElement('div'); tools.className = 'aitools';
    tools.innerHTML = '<label class="sr" for="aiLang">Reply language</label><select id="aiLang" class="ailang"><option value="auto">Auto</option><option value="en-GB">English</option><option value="ur-PK">اردو Urdu</option><option value="ur-Latn">Roman Urdu</option><option value="pa-PK">پنجابی Punjabi</option><option value="bn-BD">বাংলা Bengali</option><option value="ar">العربية Arabic</option><option value="so">Soomaali</option><option value="ps">پښتو Pashto</option><option value="pl-PL">Polski</option><option value="ro-RO">Română</option><option value="tr">Türkçe</option><option value="fa">فارسی Farsi/Dari</option><option value="gu">ગુજરાતી Gujarati</option><option value="hi">हिन्दी Hindi</option><option value="pa-IN">ਪੰਜਾਬੀ Punjabi (India)</option><option value="syl">Sylheti</option><option value="pot">Pothwari</option><option value="ta">தமிழ் Tamil</option><option value="it">Italiano</option><option value="lt">Lietuvių</option><option value="pt">Português</option><option value="fr">Français</option><option value="es">Español</option></select>' +
      '<button type="button" class="aib" data-act="voiceMode" aria-pressed="false" aria-label="Read replies aloud" title="Read replies aloud">' + ico('spk') + '</button>' +
      '<button type="button" class="aib human" data-act="human" aria-label="Talk to a person" title="Talk to a person">' + ico('person') + '<span>Person</span></button>';
    hd.insertBefore(tools, x);
    var sel = tools.querySelector('#aiLang'); sel.value = S.aiLang || 'auto'; sel.onchange = function () { S.aiLang = sel.value; save(); toast(sel.value === 'auto' ? 'I’ll reply in the language you write in' : 'Replies in ' + sel.options[sel.selectedIndex].text); };
  })();
  // photo button + hidden file input (owner: photo of a written order list)
  (function () {
    var f = $('#aiForm'), mic = document.createElement('button'); mic.type = 'button'; mic.className = 'ai-cam'; mic.dataset.act = 'mic'; mic.setAttribute('aria-label', 'Speak your message'); mic.innerHTML = ico('mic');
    f.insertBefore(mic, f.lastElementChild);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ai-cam'; b.dataset.act = 'aiPhoto'; b.setAttribute('aria-label', 'Photo of your order list'); b.title = 'Photo of your order list'; b.innerHTML = ico('cam');
    f.insertBefore(b, f.firstChild);
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'aiFile'; inp.hidden = true; f.appendChild(inp);
    inp.onchange = function () { if (inp.files[0]) photoList(inp.files[0]); inp.value = ''; };
  })();

  function liveHost() { return /(^|\.)smrgraphics\.co\.uk$|(^|\.)smrstudios\.co\.uk$/.test(location.hostname); }
  if (liveHost()) {
    fetch('/nasons/api.php?a=ping', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      AI.live = !!(j.ai && j.withinCap); var tag = $('#ai .demo'); if (tag) tag.textContent = AI.live ? 'Live · replies in seconds' : 'Demo · set replies';
    }).catch(function () {});
  }

  function openAI() {
    var ai = $('#ai'); ai.classList.add('open'); ai.setAttribute('aria-hidden', 'false'); $('#aiFab').classList.add('hide');
    if (!log.children.length) greet();
    setTimeout(function () { if (matchMedia('(min-width:861px)').matches) $('#aiText').focus(); }, 80);
  }
  function closeAI() { var ai = $('#ai'); ai.classList.remove('open'); ai.setAttribute('aria-hidden', 'true'); $('#aiFab').classList.remove('hide'); $('#aiFab').focus(); }

  function greet() {
    var nd = nextDelivery();
    botMsg('Hi ' + A.short + ' 👋 Ask me anything: stock, prices, the van, invoices. Type or speak in any language, typos are fine. Order by **8pm** for **' + nd.day + ' ' + A.slot + '**.', { auto: false });
    quick();
  }
  function quick() {
    if (MODE() === 'hq') { $('#aiQuick').innerHTML = ['Approvals waiting', 'Which sites are below normal?', 'Group spend this week', 'Talk to Imran'].map(function (x) { return '<button class="chip sm" data-qk="' + esc(x) + '">' + esc(x) + '</button>'; }).join(''); return; }
    var q = ['Prices', 'Delivery slot', 'My order', 'Reorder usual', 'Invoice copy', 'Talk to Imran', '📷 Photo of my list', 'wings ka rate?', '100 × 6 wings meals a week'];
    $('#aiQuick').innerHTML = q.map(function (x) { return '<button class="chip sm" data-qk="' + esc(x) + '">' + esc(x) + '</button>'; }).join('');
  }
  $('#aiQuick').addEventListener('click', function (e) { var b = e.target.closest('[data-qk]'); if (!b) return; if (/Photo/.test(b.dataset.qk)) { $('#aiFile').click(); return; } if (b.dataset.qk === 'Talk to Imran') { meMsg('Talk to Imran'); handover(); return; } send(b.dataset.qk); });
  $('#aiForm').addEventListener('submit', function (e) { e.preventDefault(); var v = $('#aiText').value.trim(); if (!v || AI.busy) return; $('#aiText').value = ''; send(v); });

  /* safe rich text: only **bold** (and the demo's <b>) become <strong>; everything else is text */
  var FACT = /(£\d[\d,]*(?:\.\d\d)?(?:\s?(?:\/kg|\/L|each|a case))?|\b\d{1,2}(?::\d\d)?\s?(?:am|pm)\b|\b\d{1,2}:\d\d–\d{1,2}:\d\d\b|\b\d+(?:\.\d+)?\s?kg\b|\b\d+\s?×\s?[A-Z][^,.;]*?(?=[,.;]|$)|\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b|\b\d+\s?days?\b|\b-?\d+(?:\.\d)?°C\b)/g;
  function rich(el, text, auto) {
    text = String(text).replace(/<b>(.*?)<\/b>/g, '**$1**').replace(/<[^>]+>/g, '');
    String(text).split(/\n/).forEach(function (line, li) {
      if (li) el.appendChild(document.createElement('br'));
      line.split(/(\*\*[^*]+\*\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*\*[^*]+\*\*$/.test(seg)) { var s = document.createElement('strong'); s.textContent = seg.slice(2, -2); el.appendChild(s); return; }
        if (!auto) { el.appendChild(document.createTextNode(seg)); return; }
        var last = 0, m; FACT.lastIndex = 0;
        while ((m = FACT.exec(seg))) { if (m.index > last) el.appendChild(document.createTextNode(seg.slice(last, m.index))); var st = document.createElement('strong'); st.textContent = m[0]; el.appendChild(st); last = m.index + m[0].length; }
        if (last < seg.length) el.appendChild(document.createTextNode(seg.slice(last)));
      });
    });
  }
  function scroll() { log.scrollTo({ top: log.scrollHeight, behavior: RM ? 'auto' : 'smooth' }); }
  function meMsg(text) { var d = document.createElement('div'); d.className = 'msg me'; d.textContent = text; log.appendChild(d); scroll(); }
  function botMsg(text, o) {
    o = o || {};
    var d = document.createElement('div'), body = document.createElement('div'); d.className = 'msg bot'; rich(body, text, o.auto !== false); d.appendChild(body);
    if (String(text).length > 260) { body.className = 'more-t'; body.style.webkitLineClamp = 5; var mb = document.createElement('button'); mb.className = 'more-b'; mb.textContent = 'Show more'; mb.onclick = function () { var op = body.classList.toggle('open'); mb.textContent = op ? 'Show less' : 'Show more'; }; d.appendChild(mb); }
    if (AI.voice && o.speak !== false) readAloud(body.innerText);
    if (o.cards && o.cards.length) d.appendChild(cards(o.cards));
    if (o.addLines && o.addLines.length) {
      var bi = BATCH.push(o.addLines) - 1, ab = document.createElement('button'); ab.className = 'btn full'; ab.style.marginTop = '8px'; ab.style.minHeight = '44px'; ab.dataset.addall = bi;
      ab.textContent = o.addLines.length > 1 ? 'Add all to order (' + o.addLines.length + ' lines)' : 'Add ' + o.addLines[0].q + ' × ' + P[o.addLines[0].p].n; d.appendChild(ab);
    }
    if (o.chips && o.chips.length) {
      var a = document.createElement('div'); a.className = 'acts';
      o.chips.forEach(function (c) { var b = document.createElement('button'); b.className = 'chip sm'; b.textContent = c.l; b.dataset.chip = CHIPS.push(c) - 1; a.appendChild(b); });
      d.appendChild(a);
    }
    log.appendChild(d); scroll(); return d;
  }
  function cards(ids) {
    var row = document.createElement('div'); row.className = 'aicards';
    ids.slice(0, 6).forEach(function (x) {
      var id = typeof x === 'string' ? x : x.p, q = typeof x === 'string' ? 1 : x.q, p = P[id]; if (!p) return;
      var c = document.createElement('div'); c.className = 'aicard';
      var th = document.createElement('div'); th.className = 'aiimg';
      if (p.img) { var im = document.createElement('img'); im.src = imgSrc(p.img); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; th.appendChild(im); } else th.innerHTML = ico('meat');
      c.appendChild(th);
      var n = document.createElement('b'); n.textContent = p.n; c.appendChild(n);
      var dd = document.createElement('span'); dd.className = 'aid'; dd.textContent = p.d; c.appendChild(dd);
      var pt = pitch(id); if (pt) { var pe = document.createElement('span'); pe.className = 'aipitch'; pe.textContent = pt; c.appendChild(pe); }
      var pr = document.createElement('span'); pr.className = 'aip'; pr.textContent = money(priceOf(p)) + (q > 1 ? ' × ' + q : ''); c.appendChild(pr);
      if (isSite() && !allowed(id)) { var rb = document.createElement('button'); rb.className = 'addb ghostb'; rb.textContent = (S.reqs || {})[id] ? '✓ Asked HQ' : 'Ask head office'; rb.onclick = function () { if (!(S.reqs || {})[id]) requestHQ(id); rb.textContent = '✓ Asked HQ'; }; c.appendChild(rb); row.appendChild(c); return; }
      var b = document.createElement('button'); b.className = 'addb'; b.textContent = S.cart[id] ? 'On order · ' + S.cart[id] : 'Add'; b.setAttribute('aria-label', 'Add ' + p.n);
      b.onclick = function () { tagChat(id); addQty(id, q); b.textContent = 'On order · ' + S.cart[id]; b.classList.add('done'); if (!RM) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } if (route === 'order') drawList(); toast(q + ' × ' + p.n + ' added', { img: p.img, undo: undoCart }); };
      c.appendChild(b); row.appendChild(c);
    });
    return row;
  }
  function typing() { var d = document.createElement('div'); d.className = 'msg bot typing'; d.setAttribute('aria-label', 'Nasons is typing'); d.innerHTML = '<span></span><span></span><span></span>'; log.appendChild(d); scroll(); return d; }

  function tagChat(id) { S.chatTag = S.chatTag || {}; S.chatTag[id] = 1; }
  function addAll(lines, btn) {
    if (isSite()) { var bl = lines.filter(function (l) { return !allowed(l.p); }); lines = lines.filter(function (l) { return allowed(l.p); }); if (bl.length) toast(bl.map(function (l) { return P[l.p].n; }).join(', ') + ' not on your approved list'); if (!lines.length) return; }
    snap(); lines.forEach(function (l) { tagChat(l.p); S.cart[l.p] = (S.cart[l.p] || 0) + l.q; }); save(); bar(); drawNav(route); if (route === 'order') render();
    btn.textContent = '✓ Added ' + lines.length + ' line' + (lines.length > 1 ? 's' : '') + ' · ' + money(totals().ex); btn.disabled = true;
    toast('Added to ' + nextDelivery().day + '’s order', { undo: undoCart });
  }

  function ctxFor() {
    var nd = nextDelivery(), now = new Date();
    return {
      products: P, special: (isSite() && allowed(NFT.specialSite.id)) ? NFT.specialSite : (MODE() === 'single' ? NFT.special : null), account: A, next: nd, cutLeft: leftTxt(nd.cut - now), afterCut: nd.afterCut,
      van: now.getHours() < 9 ? { status: 'Out for delivery, 2 stops away, ETA 7:24', driver: A.driver, van: A.van, temp: '3.1°C' } : { status: 'Today’s delivery arrived 7:18am. Next van ' + nd.day + ' ' + A.slot, driver: A.driver, van: A.van, temp: '3.2°C' },
      money: money, priceOf: priceOf, cuts: NFT.cuts, backups: NFT.backups, usual: NFT.lastFriday, locker: NFT.locker, goesWith: NFT.goesWith,
      cart: S.cart, offered: S.offered, standingHas: function (id) { return !!S.standing.items[id]; },
      previewTotal: function (ops) { var c = JSON.parse(JSON.stringify(S.cart)); ops.forEach(function (o) { if (o.op === 'set') c[o.p] = o.q; else c[o.p] = (c[o.p] || 0) + o.q; if (!c[o.p]) delete c[o.p]; }); return totals(c).ex; }
    };
  }
  function contextText() {
    var nd = nextDelivery(), t = totals();
    var cat = NFT.products.filter(grpOk).map(function (p) { return p.id + ' | ' + p.n + ' | ' + p.d + ' | ' + money(priceOf(p)) + ' a case' + (p.special ? ' (special, was ' + money(p.p) + ')' : '') + ' | ' + money(priceOf(p) / p.w) + (p.u === 'kg' ? '/kg' : p.u === 'l' ? '/L' : ' each') + ' | VAT ' + p.vat + '%' + (p.short ? ' | SHORT this week, backups: ' + (NFT.backups[p.id] || []).join(', ') : ''); }).join('\n');
    var cart = Object.keys(S.cart).map(function (id) { return S.cart[id] + ' × ' + id; }).join(', ') || 'empty';
    var stat = 'Goes well together: ' + Object.keys(NFT.goesWith).map(function (k) { return k + '→' + NFT.goesWith[k]; }).join(', ') + '.\n' +
      'Kitchen guides: ' + NFT.cuts.map(function (x) { return x.n + ': store ' + x.store + ', cook ' + x.cook + ', ' + x.core; }).join('; ') + '.\n' +
      'Allergens (stored data only; if a product is missing, say you will check): ' + Object.keys(NFT.allergens).map(function (k) { return k + ': ' + (NFT.allergens[k].join('/') || 'none of 14'); }).join('; ') + '.\nHalal certification wording: not confirmed yet, hand halal questions to Imran.\n' +
      'Bundles: ' + NFT.bundles.map(function (b) { return b.n + ' = ' + Object.keys(b.items).map(function (k) { return b.items[k] + '×' + k; }).join(' '); }).join('; ') + '.\n' +
      'No Sunday vans. Free delivery over £250 ex VAT, else £9.50.\n' +
      'Catalogue (id | name | pack | Nasons trade price ex VAT | unit price | VAT | stock):\n' + cat;
    var c = 'Account: ' + A.name + ', ' + A.tier + ' tier, 30 days on account, credit limit ' + money(A.creditLimit) + ', on account ' + money(A.open) + ' not due, £0.00 overdue, credit left ' + money(A.creditLeft) + '. Rep Imran, WhatsApp 07481 770435.\n' +
      'Next delivery: ' + nd.day + ' ' + fmtDate(nd.date) + ', slot ' + A.slot + ', ' + A.van + ', driver ' + A.driver + '. Cut-off 8pm ' + DAYS[nd.cut.getDay()] + ' (' + leftTxt(nd.cut - new Date()) + ' left). No Sunday vans. Free delivery over £250 ex VAT, else £9.50.\n' +
      'Van now: ' + ctxFor().van.status + ', van temp ' + ctxFor().van.temp + '.\n' +
      'Order for next delivery: ' + cart + ' (' + money(t.ex) + ' ex VAT, ' + (S.placed ? 'placed' : 'not placed yet') + '). Usual Friday order: ' + Object.keys(NFT.lastFriday).map(function (id) { return NFT.lastFriday[id] + ' × ' + id; }).join(', ') + '. Standing order every ' + DAYS[S.standing.day] + (S.standing.paused ? ' (paused)' : '') + '.';
    var pf = S.prefs || {}, m = MODE();
    var acct = m === 'single' ? 'Account type: single business.' : m === 'hq' ? 'Account type: FRANCHISE HQ (Pepe’s Piri Piri, ' + G.sites.length + ' sites). Help with approvals (' + G.approvals.filter(function (a) { return !a.done; }).length + ' waiting), brand spec, billing, deals, reports. Sites: ' + G.sites.map(function (x) { return x.n + ' ' + money(x.spendW) + ' this week' + (x.par === 'low' ? ' (below normal: ' + x.why + ')' : ''); }).join('; ') + '.'
      : 'Account type: FRANCHISE SITE (' + A.name + ', ' + (m === 'staff' ? 'kitchen staff: can build a basket and send it to the manager, cannot place orders' : 'manager') + '). Only items on the HQ approved list can be ordered, at HQ prices; off-list items: say it is not on their approved list and offer "Ask head office". Orders over ' + money(G.approvalOver) + ' need HQ approval ("Waiting for HQ"). Billing: ' + (A.billing === 'hq' ? 'billed to HQ' : 'site pays, 30 days') + '. Approved list: ' + Object.keys(G.spec).filter(function (k) { return G.spec[k].s !== 'off'; }).join(', ') + '.';
    c = acct + '\nReply language: ' + (S.aiLang && S.aiLang !== 'auto' ? S.aiLang : 'same as the customer writes') + '.\nPreferences: fillets ' + (pf.fillet || 'as they come') + ', lamb trim ' + (pf.trim || 'standard') + (pf.note ? ', delivery note: ' + pf.note : '') + '.\nOut of stock: ' + Object.keys(NFT.oos).map(function (k) { return k + ' (' + NFT.oos[k] + ')'; }).join(', ') + '.\nDraft order predicted from history: ' + JSON.stringify(predictDraft().items) + '.\n' + c;
    // ctxStatic = the same for the whole chat (cached on the server); context = what changes (account, delivery, order)
    return { ctxStatic: stat.slice(0, 21500), context: c.slice(0, 8000) };
  }

  var HIST = [];

  /* Advice questions ("what meat for lamb curry?", "best cut for biryani") are never answered by keyword matching:
     they go to the live AI, or to this small butcher's guide when the AI is off. */
  function pitch(id) { var p = P[id]; if (!p) return ''; return NFT.pitch[id] || ({ sauce: 'Flavour that sells: a little goes a long way.', pack: 'Keeps food hot and looking good on the way home.', drinks: 'Make it a meal: drinks add profit to every order.', frozen: 'Cook from frozen: quick, consistent, no waste.', bread: 'Turn any grilled chicken into a quick seller.', poultry: 'Fresh, halal and cut to spec.', clean: 'Keep the kitchen spotless between rushes.', misc: 'Kitchen basics at a steady price.', pepes: 'Pepe’s brand spec, ready to cook.' })[p.c] || ''; }
  function pitchLine(ids) { var x = (ids || []).filter(function (id) { return P[id]; }).slice(0, 2).map(function (id) { return '**' + P[id].n + '**: ' + pitch(id); }); return x.join('\n'); }
  function isAdvice(t) {
    var dishy = /curry|karahi|biryani|pulao|burger|wrap|fried|grill|tandoori|peri|menu|recipe|kaise|how to|banaye|banana|bnaye|kebab curry|for \d+ (people|guests|portions)|budget|cheap|kam paise/i.test(t);
    if (/\b(lamb|mutton|goat|gosht|bakra)\b/i.test(t) && !/seekh|seek|sheekh|doner|donner|kebab|kabab/i.test(t)) return true;
    if (/\b(rate|price|prices|how much|kitna|kitne|dam|daam|cost of|koto)\b/i.test(t) && !dishy) return false;
    if (dishy && !/\b\d+\s*(x|×|cases?|kg|boxes?|box)\b/i.test(t)) return true;
    try { if (U && U.understand(t).advice) return true; } catch (e) {}
    return /\b(what|which|best|good for|recommend|suggest|should i|for (a |my |our )?(curry|biryani|karahi|nihari|roast|bbq|grill|stew|kebab|tikka|pulao|haleem|menu)|how (much|many)\b.*\bfor\b|kya (lun|loon|lena)|kaunsa|konsa|budget|cheap|cheapest|what to get|for \d+ (people|guests|portions))\b/i.test(t) && !/\b(\d+)\s*(x|×|cases?|kg|boxes?)\b/i.test(t);
  }
  var NOLAMB = 'We don’t currently stock **fresh lamb**. ';
  var DISH = [
    { re: /lamb|gosht|mutton|goat|bakra/i, dish: /curry|karahi|salan|stew|gosht|handi|bhuna/i, ids: ['eightway', 'fourway', 'seekh'], say: NOLAMB + 'But have you tried a **seekh kebab karahi**? 😋 Sear our **Lamb Seekh Kebabs**, drop them into your masala for the last **10–15 min**, and it’s a new curry on the menu for pennies. Or go **chicken curry on the bone** with the **8 Way Cut** (breast for boneless).', imran: 1 },
    { re: /lamb|gosht|mutton|goat/i, dish: /biryani|pulao|pilau/i, ids: ['eightway', 'breast', 'rice'], say: NOLAMB + 'Chicken biryani is the bigger seller anyway 🍛 **8 Way Cut** on the bone gives the most flavour, **breast** for boneless; allow about **200g raw per portion**.', imran: 1 },
    { re: /lamb|gosht|mutton|goat/i, dish: /chop|grill|tandoori|roast|nihari|slow|raan|kebab|kabab|seekh|mince|qeema|keema/i, ids: ['seekh', 'doner', 'eightway'], say: NOLAMB + 'For lamb on the grill, our **Lamb Seekh Kebabs** (**50 in a box**, cook from frozen) and **Fakir doner** cones are what kitchens reorder every week 🔥 For a grill plate, the **chicken 8 Way Cut** is a great margin.', imran: 1 },
    { re: /lamb|gosht|mutton|goat/i, dish: /.*/, ids: ['seekh', 'doner'], say: NOLAMB + 'Our lamb favourites are the **Lamb Seekh Kebabs** and **Fakir doner** cones: both sell fast and cook with no prep.', imran: 1 },
    { re: /.*/i, dish: /seekh|kebab|kabab|kofta/i, ids: ['seekh', 'cseekh'], say: 'Our **Lamb** and **Chicken Seekh Kebabs** come **50 in a box** and grill from frozen in **8–10 min**. Fancy a new menu item? Sear them and simmer in your karahi masala for **10–15 min**: seekh kebab karahi 😋' },
    { re: /chicken|murgh|murgi/i, dish: /curry|karahi|salan|biryani|handi/i, ids: ['eightway', 'fourway', 'breast'], say: 'For **chicken karahi**, the **8 Way Cut** on the bone makes the gravy customers come back for; **breast** if they want boneless. Same cut works for biryani 🍛' },
    { re: /.*/i, dish: /biryani|pulao|pilau/i, ids: ['eightway', 'breast', 'rice'], say: 'Biryani that brings them back 🍛 **8 Way Cut** on the bone for flavour, **breast** if they want boneless, layered with our **basmati**. Allow about **200g raw chicken a portion**.' },
    { re: /.*/i, dish: /curry|karahi|salan|biryani|handi/i, ids: ['eightway', 'breast', 'seekh'], say: 'Curry winners from our list: **8 Way Cut** on the bone, **breast** for boneless, or try a **seekh kebab curry**: cheap per portion and stands out on the menu.' },
    { re: /.*/i, dish: /grill|tandoori|peri/i, ids: ['eightway', 'fourway', 'breast'], say: 'Grill plates that sell: **4 Way Cut** quarters for peri or tandoori (a proper main at a great margin), and **breast** butterflied for fast, even cooking 🔥' },
    { re: /.*/i, dish: /wrap|shawarma|strips?/i, ids: ['breast', 'minifillet', 'wraps'], say: 'Wraps are quick money 🌯 **breast** sliced thin or ready-cut **strips**, griddled hot, in our **12" tortilla wraps** with **garlic mayo**: a lunch seller that takes minutes.' },
    { re: /.*/i, dish: /burger/i, ids: ['breast', 'burgers', 'buns'], say: 'Burgers are where the margin is 🍔 **crispy or peri fillet burgers** from **breast fillets**, or quick **4oz beef burgers**, in **Americana buns**. Add cheese, add 50p.' },
    { re: /.*/i, dish: /fried|fry|crispy|bucket/i, ids: ['eightway', 'minifillet', 'breading'], say: 'Fried chicken that brings them back: **8 Way Cut** for bucket pieces, **strips** for tenders (pure profit), both in **SFC breading** for the crunch.' }
  ];
  function perPortion(id, g) { var p = P[id]; return p && p.u === 'kg' ? priceOf(p) / p.w * g / 1000 : null; }
  var BUDGET = [
    { re: /chicken|murg|.*/i, dish: /curry|karahi|salan|handi|bhuna/i, ids: ['fourway', 'eightway', 'breast'], say: function () { return 'Budget chicken curry? 💷 Go **on the bone**: the **4 Way Cut** works out about **' + money(perPortion('fourway', 250)) + ' a portion** (250g raw) and the bone makes the gravy taste richer for free. **8 Way Cut** is about **' + money(perPortion('eightway', 250)) + '** with smaller pieces that cook faster. Boneless **breast** is about **' + money(perPortion('breast', 180)) + '** for 180g.'; } },
    { re: /chicken|murg|.*/i, dish: /biryani|pulao|pilau/i, ids: ['eightway', 'fourway', 'rice'], say: function () { return 'Budget biryani that still tastes premium 🍛 **8 Way Cut** on the bone is about **' + money(perPortion('eightway', 200)) + ' a portion** (200g raw), and our **basmati** stretches it to a proper plate.'; } },
    { re: /chicken|murg|.*/i, dish: /burger|wrap|strip/i, ids: ['breast', 'minifillet', 'buns'], say: function () { return 'Cheapest way to a fillet burger: buy **breast** (about **' + money(perPortion('breast', 180)) + '** per 180g burger) and cut the trim into **strips** for wraps, so nothing is wasted 💪'; } },
    { re: /chicken|murg|.*/i, dish: /peri|grill|tandoori/i, ids: ['fourway', 'eightway'], say: function () { return 'Budget grill plates: **4 Way Cut** quarters at about **' + money(perPortion('fourway', 330)) + ' a quarter**: a filling main that sells at £6+ 🔥'; } },
    { re: /chicken|murg|.*/i, dish: /fried|fry|crispy|bucket/i, ids: ['eightway', 'breading'], say: function () { return 'Budget fried chicken: **8 Way Cut** pieces at about **' + money(perPortion('eightway', 130)) + ' a piece**, coated in **SFC breading**. A 2-piece meal costs pennies and sells all night 🍗'; } },
    { re: /.*/i, dish: /.*/, ids: ['fourway', 'eightway', 'breast'], say: function () { return 'On a budget, **chicken on the bone** gives the most per pound: **4 Way Cut** is about **' + money(perPortion('fourway', 250)) + '** per 250g portion. Tell me the dish and I’ll work out the cost per plate 👍'; } }
  ];
  function adviceAnswer(t) {
    try { if (U) { var uu = U.understand(t); t = t + ' ' + (uu.corrections || []).map(function (c) { return c.to; }).join(' '); } } catch (e) {}
    t = t.replace(/\bch[a-z]{0,2}k[a-z]{0,2}n\b|chciken|chikn/ig, 'chicken');
    var budget = /budget|cheap|cheapest|afford|tight|low cost|sasta|kam (paise|qeemat)/i.test(t);
    if (budget) { for (var bi = 0; bi < BUDGET.length; bi++) { var bd = BUDGET[bi]; if (bd.dish.test(t) && bd.re.test(t)) { var bids = bd.ids.filter(function (id) { return P[id] && grpOk(P[id]); }); return { text: bd.say(), cards: bids, chips: [{ l: 'Talk to Imran', a: 'human' }] }; } } }
    for (var i = 0; i < DISH.length; i++) { var d = DISH[i]; if (d.dish.test(t) && d.re.test(t)) { var ids = d.ids.filter(function (id) { return P[id] && grpOk(P[id]); }); return { text: d.say + (d.imran ? '\nNeed fresh lamb quoted? Imran can help.' : ''), cards: ids, chips: [{ l: d.imran ? 'Ask Imran about lamb' : 'Talk to Imran', a: 'human' }] }; } }
    return null;
  }

  function send(text) {
    meMsg(text); HIST.push({ role: 'user', text: text });
    if (COOKQ.test(text)) return cookAsk(text);
    var loc = null, ex = null;
    try { ex = demoExtra(text); } catch (e) {}
    if (!ex) { try { loc = localUnderstand(text); } catch (e) {} }
    var adv = isAdvice(text);
    // Live AI answers everything except screen actions (ex) and plain order lines like "3 cases breast"
    var simple = loc && !loc.needsAI && ((loc.adds && loc.adds.length) || (loc.cards && loc.cards.length)) && /\d/.test(text) && text.trim().split(/\s+/).length <= 8 && !adv;
    if (AI.live && !ex && !simple) return liveAsk();
    if (adv) { var la = adviceAnswer(text); if (la) { ex = la; loc = null; } else ex = { text: 'Good question 👍 Which dish is it for, and roughly how many portions? I’ll suggest the best cut from our list and what it costs per plate.', chips: [{ l: 'Chicken curry', a: 'say', t: 'what is good for chicken curry' }, { l: 'Fried chicken', a: 'say', t: 'what is best for fried chicken' }, { l: 'Burgers', a: 'say', t: 'what is best for burgers' }, { l: 'Talk to Imran', a: 'human' }] }; }
    var answer = ex || (loc && !loc.needsAI ? loc : null);
    if (answer) {   // answered free on the phone: no AI call
      AI.busy = true; var ty = typing();
      return setTimeout(function () { ty.remove(); AI.busy = false; botMsg(answer.text, { cards: answer.adds || answer.cards, addLines: answer.adds, chips: answer.chips, auto: false }); HIST.push({ role: 'assistant', text: answer.text }); AI.free = (AI.free || 0) + 1; }, RM ? 100 : 420);
    }
    if (AI.live) return liveAsk();
    demoAsk(text);
  }
  /* "what can I make / recipe ideas" → dishes from the Nasons recipe book with cost per portion (retail/cook.js, loaded on first use) */
  var COOKQ = /\b(recipes?|what (can|could|should) (i|we) (make|cook|sell|put on)|menu ideas?|new (menu )?items?|how (do|to) (i )?(make|cook))\b|ترکیب|ترکيب/i;
  function cookLoad(cb) {
    if (window.NFCook && window.NFCook.trade) return cb();
    if (!document.querySelector('link[href*="retail/cook.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '../retail/cook.css'; document.head.appendChild(l); }
    var fs = ['../retail/data.js', '../retail/recipes.js', '../retail/cook-i18n.js', '../retail/dish-art.js', '../retail/cook.js'], i = 0;
    (function nx() { if (i >= fs.length) return cb(); var sc = document.createElement('script'); sc.src = fs[i++]; sc.onload = nx; sc.onerror = function () { cb(); }; document.head.appendChild(sc); })();
  }
  function cookAsk(text) {
    AI.busy = true; var ty = typing();
    cookLoad(function () {
      var out = null; try { out = window.NFCook && window.NFCook.trade(text); } catch (e) {}
      ty.remove(); AI.busy = false;
      if (!out) { if (AI.live) return liveAsk(); return demoAsk(text); }
      var d = botMsg(out.text, { auto: false }); d.appendChild(out.node); scroll(); HIST.push({ role: 'assistant', text: out.text });
    });
  }
  function demoAsk(text) {
    AI.busy = true; var ty = typing();
    setTimeout(function () {
      ty.remove(); AI.busy = false;
      var out; try { out = window.askAssistant(text, ctxFor()); } catch (e) { out = { text: 'Sorry, I didn’t catch that. Try “3 cases breast” or tap a button.', chips: [] }; }
      var ids = [];
      (out.ops || []).forEach(function (o) { if (o.q > 0 && ids.indexOf(o.p) < 0) ids.push(o.p); });
      // the demo adds straight away (it says "Done"); live mode only suggests
      if (isSite() && out.ops) { var bo = out.ops.filter(function (o) { return !allowed(o.p); }); if (bo.length) { out.ops = out.ops.filter(function (o) { return allowed(o.p); }); out.text = bo.map(function (o) { return '<b>' + P[o.p].n + '</b>'; }).join(', ') + ' isn’t on your approved list, so I left it off. Ask head office?'; out.chips = bo.map(function (o) { return { l: 'Ask head office for ' + P[o.p].n, a: 'reqHQ', p: o.p }; }); } }
      if (out.ops && out.ops.length) { out.ops.forEach(function (o) { tagChat(o.p); }); snap(); out.ops.forEach(function (o) { if (o.op === 'set') S.cart[o.p] = o.q; else S.cart[o.p] = (S.cart[o.p] || 0) + o.q; if (!S.cart[o.p]) delete S.cart[o.p]; }); save(); bar(); drawNav(route); if (route === 'order') render(); }
      if (!ids.length) (out.chips || []).forEach(function (c) { if (c.a === 'add' && P[c.p] && ids.indexOf(c.p) < 0 && ids.length < 3) ids.push(c.p); });
      botMsg(out.text, { cards: ids.map(function (id) { return id; }), chips: out.chips, auto: true });
      HIST.push({ role: 'assistant', text: out.text.replace(/<[^>]+>/g, '') });
    }, RM ? 150 : 550 + Math.min(900, text.length * 12));
  }
  function parseReply(t) {
    var cardsIds = [], adds = [];
    t = t.replace(/^\s*PRODUCTS:\s*(.+)$/gim, function (_, l) { l.split(/[,\s]+/).forEach(function (id) { id = id.trim(); if (P[id] && cardsIds.indexOf(id) < 0) cardsIds.push(id); }); return ''; });
    t = t.replace(/^\s*ADD:\s*(.+)$/gim, function (_, l) { l.split(/[,;]/).forEach(function (x) { var m = x.trim().match(/^([a-z0-9]+)\s*[x×*]\s*(\d+)/i); if (m && P[m[1]]) adds.push({ p: m[1], q: Math.min(99, +m[2]) }); }); return ''; });
    return { text: t.replace(/\n{3,}/g, '\n\n').trim(), cards: cardsIds, adds: adds };
  }
  function liveAsk(images) {
    AI.busy = true; var ty = typing();
    var cx = contextText(); var body = { mode: 'trade', messages: HIST.slice(-12), context: cx.context, ctxStatic: cx.ctxStatic };
    if (images) body.images = images;
    fetch('/nasons/api.php?a=chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        if (!j.text) throw new Error('empty');
        ty.remove(); AI.busy = false;
        var r = parseReply(j.text), addIds = r.adds.map(function (a) { return a.p; });
        var cs = r.adds.length ? r.adds.concat(r.cards.filter(function (id) { return addIds.indexOf(id) < 0; })) : r.cards;
        botMsg(r.text, { cards: cs, addLines: r.adds, auto: false, chips: [{ l: 'Talk to Imran', a: 'ticket', who: 'imran' }].filter(function () { return /imran|ticket|whatsapp/i.test(r.text); }) });
        HIST.push({ role: 'assistant', text: r.text });
      })
      .catch(function () {
        ty.remove(); AI.busy = false; AI.live = false; var tag = $('#ai .demo'); if (tag) tag.textContent = 'Demo · set replies';
        if (images) return demoPhoto();
        var last = HIST[HIST.length - 1]; demoAsk(last ? last.text : '');
      });
  }

  /* photo of a written order list → shrink in the browser → AI reads it */
  function photoList(file) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var data = c.toDataURL('image/jpeg', .8);
      var d = document.createElement('div'); d.className = 'msg me photo'; var im = document.createElement('img'); im.src = data; im.alt = 'Your order list'; d.appendChild(im); log.appendChild(d); scroll();
      HIST.push({ role: 'user', text: '[Photo of my written order list. Read each line, match it to the catalogue, and give ADD lines. Ask about any line you can’t read.]' });
      if (AI.live) liveAsk([data]); else { AI.busy = true; var ty = typing(); setTimeout(function () { ty.remove(); AI.busy = false; demoPhoto(); }, RM ? 200 : 1400); }
    };
    img.onerror = function () { botMsg('I couldn’t open that picture. Try a photo (JPG or PNG) of the written list.', { auto: false }); };
    img.src = url;
  }
  function demoPhoto() {
    var lines = [{ p: 'breast', q: 4 }, { p: 'wings', q: 3 }, { p: 'fries', q: 6 }, { p: 'perihot', q: 2 }, { p: 'box', q: 1 }];
    var tot = lines.reduce(function (s, l) { return s + priceOf(P[l.p]) * l.q; }, 0);
    var t = 'Got your list ✅ I read **5 lines**: **4 × breast fillets**, **3 × wings**, **6 × McCain fries**, **2 × hot peri sauce**, **1 × chicken boxes**. That’s **' + money(tot) + '** ex VAT for **' + nextDelivery().day + '**.\nOne line I can’t read: “2 … mayo”. Did you mean **garlic mayo**?';
    botMsg(t, { cards: lines, addLines: lines, auto: false, chips: [{ l: 'Yes, 2 × garlic mayo', a: 'add', p: 'garlicmayo', q: 2 }, { l: 'No, leave it out', a: 'dismiss' }] });
    HIST.push({ role: 'assistant', text: t });
  }

  /* chips from the demo assistant (and live hand-over) */
  function chipAct(c, btn) {
    if (!c) return;
    var row = btn.parentNode; if (row) $$('button', row).forEach(function (b) { b.disabled = true; }); btn.classList.add('on');
    switch (c.a) {
      case 'human': handover(); break;
      case 'add': tagChat(c.p); addQty(c.p, c.q || 1); botMsg('✅ **' + (c.q || 1) + ' × ' + P[c.p].n + '** on ' + nextDelivery().day + '’s order. Order total now **' + money(totals().ex) + '**.', { auto: false }); if (route === 'order') render(); break;
      case 'say': send(c.t); break;
      case 'swap': snap(); var q = S.cart[c.from] || 1; S.cart[c.from] = Math.max(0, q - 1); if (!S.cart[c.from]) delete S.cart[c.from]; S.cart[c.to] = (S.cart[c.to] || 0) + 1; save(); bar(); botMsg('Swapped **1 case** to **' + P[c.to].n + '**, same van.', { cards: [c.to], auto: false }); break;
      case 'undo': undoCart(); botMsg('Undone. Your order is back to **' + money(totals().ex) + '**.', { auto: false }); break;
      case 'go': closeAI(); go(c.r); break;
      case 'standing': S.standing.items[c.p] = c.q; save(); botMsg('Added to your **' + DAYS[S.standing.day] + '** standing order. Change it any time in Deliveries.', { auto: false }); break;
      case 'ticket': ticket(c.who); break;
      case 'dismiss': break;
      case 'slot': A.slot = c.v; botMsg('Done ✅ Your slot is now **' + c.v + '** from **' + nextDelivery().day + '**. Bilal has been told.', { auto: false }); tick(); bar(); break;
      case 'inv': invSheet(c.i); break;
      case 'place': MODE() === 'staff' ? sendMgr() : placeSheet(); break;
      case 'say': send(c.v); break;
      case 'reqHQ': if (!(S.reqs || {})[c.p]) requestHQ(c.p); botMsg('Sent to **Pepe’s HQ**. Faisal will see **' + P[c.p].n + '** in his approvals; you’ll get a message here.', { auto: false }); break;
    }
  }
  function ticket(who) {
    var ref = 'NF-' + (1000 + Math.floor(Math.random() * 9000)), last = (HIST.filter(function (h) { return h.role === 'user'; }).slice(-1)[0] || { text: '' }).text;
    var href = 'https://wa.me/' + A.rep.wa + '?text=' + encodeURIComponent('Hi ' + (who === 'imran' ? 'Imran' : 'Nasons trade desk') + ', it’s ' + A.short + ' (ticket ' + ref + '). ' + last);
    botMsg('Sent to ' + (who === 'imran' ? 'Imran' : 'the trade desk') + '. Your reference is **' + ref + '**, they normally reply within **15 minutes** in opening hours. Want to WhatsApp as well?', { auto: false, chips: [{ l: 'WhatsApp ' + (who === 'imran' ? 'Imran' : 'the desk'), a: 'wa', href: href }] });
    CHIPS[CHIPS.length - 1].a = 'wa';
  }
  // wa chip handled here (opens in new tab)
  var _chipAct = chipAct; chipAct = function (c, b) { if (c && c.a === 'wa') { window.open(c.href, '_blank', 'noopener'); return; } _chipAct(c, b); };


  /* =====================================================================
     RESEARCH FEATURES (draft order, reminders, bundles, search, ratings,
     preferences, accessibility, hand-over, voice)
     ===================================================================== */
  function statusCard() {
    var t = totals(), nd = nextDelivery(), step = !t.n ? 0 : S.waiting[MODE()] ? 1 : S.placed ? 2 : 1;
    var st = [['Building', 'Order open'], [S.waiting[MODE()] ? 'Waiting for HQ' : 'Placed', S.placed ? 'Edit until 8pm' : 'Not placed yet'], ['Picked', 'Overnight, 0–4°C'], ['On the van', nd.short + ' ' + A.slot.split('–')[0]], ['Delivered', A.slot]];
    return '<div class="card stat"><div class="chead"><div class="ctitle h" style="font-size:22px">' + nd.day + '’s order</div><a class="chip sm" href="#deliveries">' + ico('van') + 'Track</a></div><ol class="tl">' + st.map(function (x, i) { return '<li class="' + (i < step ? 'done' : i === step ? 'now' : '') + '"><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ol>' +
      '<a class="trackt" href="#deliveries"><span class="m mut" style="font-size:10.5px">Today’s van</span><b>Delivered 7:18am · 3.2°C</b><span class="mut" style="font-size:12.5px">Signed by Ali · ' + A.van + ' · driver ' + A.driver + '</span></a></div>';
  }
  function welcomeCard() {
    if (S.seenOnb) return '';
    return '<div class="card welcome"><div class="row" style="justify-content:space-between;gap:10px"><div class="lab m">Welcome to your trade portal</div><button class="x" data-act="welcomeOff" aria-label="Hide">×</button></div><ul class="wl"><li>' + ico('repeat') + '<span><b>Your usual, one tap.</b> Change anything until 8pm the night before.</span></li><li>' + ico('calc') + '<span><b>Know your margins</b> with the price calculator.</span></li><li>' + ico('wa') + '<span><b>Ask, don’t ring.</b> The assistant answers in any language: Urdu, Bengali, Punjabi, Arabic, Polish and more.</span></li></ul><button class="btn full" style="margin-top:10px" data-act="welcomeOff">Got it</button></div>';
  }
  function predictDraft() {
    var H = NFT.history, ids = {}, out = {}, notes = [];
    H.forEach(function (o) { Object.keys(o).forEach(function (id) { ids[id] = 1; }); });
    Object.keys(ids).forEach(function (id) {
      var seen = H.filter(function (o) { return o[id]; }).length; if (seen < 3) return; // only regulars
      var last3 = H.slice(-3).map(function (o) { return o[id] || 0; }), avg = last3.reduce(function (a, b) { return a + b; }, 0) / 3;
      out[id] = Math.max(1, Math.round(avg));
      if (out[id] !== (NFT.lastFriday[id] || 0) && NFT.lastFriday[id]) notes.push(P[id].n.toLowerCase() + ' ' + (out[id] > NFT.lastFriday[id] ? 'up' : 'down') + ' to ' + out[id]);
    });
    if (P.wings.short && out.wings) notes.push('wings set to “send an alternative” if short');
    return { items: out, notes: notes };
  }
  function draftCard() {
    var d = predictDraft(), t = totals(d.items), ids = Object.keys(d.items);
    return '<div class="card draft"><div class="row" style="gap:10px;justify-content:space-between;flex-wrap:wrap"><span class="pill dark">Draft order ready</span><span class="m mut" style="font-size:10.5px">From your last 6 Fridays</span></div>' +
      '<div class="h" style="font-size:28px;margin-top:10px">' + ids.length + ' lines · ' + money(t.ex) + '</div>' +
      '<div class="dlines">' + ids.map(function (id) { return '<span>' + thumb(P[id]) + '<b>' + d.items[id] + '</b> ' + esc(P[id].n) + '</span>'; }).join('') + '</div>' +
      (d.notes.length ? '<p class="mut" style="font-size:13px;margin-top:8px">Changed from last week: ' + esc(d.notes.join('; ')) + '.</p>' : '') +
      '<div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn red" style="flex:1" data-act="draftConfirm">Confirm draft</button><button class="btn ghost" style="flex:1" data-act="draftEdit">Edit first</button></div></div>';
  }
  function applyDraft() { var d = predictDraft().items; snap(); Object.keys(d).forEach(function (id) { S.cart[id] = Math.max(S.cart[id] || 0, d[id]); }); save(); bar(); drawNav(route); }
  function remindCard() {
    var nd = nextDelivery(), ms = nd.cut - new Date(), t = totals();
    if (S.placed || ms > 3 * 36e5 || ms <= 0) return '';
    return '<div class="alert r remind"><div class="at"><b>' + (t.n ? 'Your ' + nd.day + ' order isn’t placed yet' : 'Nothing ordered for ' + nd.day + ' yet') + '</b>' + leftTxt(ms) + ' until the 8pm cut-off. ' + (t.n ? t.n + ' cases waiting, ' + money(t.ex) + '.' : 'Your draft is ready below.') + '</div>' + (t.n ? '<button class="chip sm" data-act="place">Place it</button>' : '') + '</div>';
  }
  /* Bundles: type, what it's for, a one-line pitch, and "See what's inside" with your own case counts. */
  var TB = {};
  var KIND = { recipe: 'Recipe bundle', basics: 'Basics', party: 'Party pack' };
  function bundleRows(b) {
    var q = TB[b.id] || (TB[b.id] = JSON.parse(JSON.stringify(b.items)));
    var ids = Object.keys(b.items);
    var tot = totals(q).ex, same = ids.every(function (id) { return q[id] === b.items[id]; });
    return ids.map(function (id) { var p = P[id]; if (!p) return ''; var n = q[id] || 0; return '<div class="tbl-i' + (n ? '' : ' gone') + '">' + thumb(p) + '<div class="nm"><b>' + esc(p.n) + '</b><span class="mut">' + esc(p.d) + ' · ' + money(priceOf(p)) + ' a case</span></div><div class="step sm" role="group" aria-label="' + esc(p.n) + '"><button data-tbq="' + b.id + ':' + id + ':-1" aria-label="One fewer">−</button><b class="num">' + n + '</b><button data-tbq="' + b.id + ':' + id + ':1" aria-label="One more">+</button></div><b class="num lt">' + money(priceOf(p) * n) + '</b><button class="x" data-tbq="' + b.id + ':' + id + ':x" aria-label="Remove ' + esc(p.n) + '">×</button></div>'; }).join('') +
      '<div class="tbl-t"><span class="m">Total ex VAT</span><b class="h num">' + money(tot) + '</b></div><p class="note" style="text-align:left;margin-top:2px">' + (same ? 'The usual amounts for this bundle.' : 'Your amounts. Change any line before adding.') + '</p>';
  }
  function bundlesCard() {
    return '<div class="card" id="bundles"><div class="chead"><div class="ctitle h">Bundles</div><span class="m mut">Built from what sells together</span></div><div class="bundles">' +
      NFT.bundles.map(function (b) { var ids = Object.keys(b.items); return '<div class="bundle" id="tb-' + b.id + '"><span class="pill dark" style="align-self:flex-start">' + (KIND[b.kind] || 'Basics') + '</span><div class="bimgs" style="margin-top:6px">' + ids.slice(0, 4).map(function (id) { return thumb(P[id]); }).join('') + '</div><b style="font-size:15px">' + esc(b.n) + '</b><span class="mut">' + esc(b.s) + ' · ' + ids.length + ' lines</span>' + (b.pitch ? '<span class="pitch">' + esc(b.pitch) + '</span>' : '') +
        '<div class="row" style="justify-content:space-between;margin-top:8px;gap:8px"><b>' + money(totals(b.items).ex) + '</b><button class="addb" data-bundle="' + b.id + '">Quick add</button></div>' +
        '<button class="tbsee" data-tbsee="' + b.id + '" aria-expanded="false"><span>See what’s inside</span><span class="car" aria-hidden="true">▾</span></button>' +
        '<div class="collapse" id="tbin-' + b.id + '"><div class="tbin" id="tbr-' + b.id + '">' + bundleRows(b) + '</div>' + (b.recipe ? '<a class="more-b" href="#profit" style="display:inline-block;margin-top:4px">Cost it per burger in the calculator →</a>' : '') + '<button class="btn full" style="margin-top:10px" data-tbadd="' + b.id + '">Add bundle to order</button></div></div>'; }).join('') + '</div></div>';
  }
  function tExpand(el, open) {
    if (!el) return;
    if (RM || document.documentElement.classList.contains('rm')) { el.classList.toggle('open', open); el.style.height = open ? 'auto' : '0px'; return; }
    var from = el.getBoundingClientRect().height; el.classList.toggle('open', open); el.style.height = 'auto'; var to = open ? el.scrollHeight : 0;
    el.style.height = from + 'px'; void el.offsetHeight; el.style.height = to + 'px'; clearTimeout(el._t); el._t = setTimeout(function () { if (open) el.style.height = 'auto'; }, 360);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tbsee],[data-tbq],[data-tbadd],[data-dealmore]'); if (!t) return;
    if (t.dataset.tbsee) { var o = t.getAttribute('aria-expanded') === 'true'; tExpand($('#tbin-' + t.dataset.tbsee), !o); t.setAttribute('aria-expanded', String(!o)); return; }
    if (t.dataset.tbq) { var x = t.dataset.tbq.split(':'), b = NFT.bundles.filter(function (y) { return y.id === x[0]; })[0], q = TB[b.id]; q[x[1]] = x[2] === 'x' ? 0 : Math.max(0, Math.min(50, (q[x[1]] || 0) + (+x[2]))); $('#tbr-' + b.id).innerHTML = bundleRows(b); return; }
    if (t.dataset.tbadd) { var bd = NFT.bundles.filter(function (y) { return y.id === t.dataset.tbadd; })[0], qq = TB[bd.id] || bd.items; snap(); Object.keys(qq).forEach(function (id) { if (qq[id] > 0 && allowed(id)) S.cart[id] = (S.cart[id] || 0) + qq[id]; }); save(); bar(); drawNav(route); toast(bd.n + ' added · ' + money(totals(qq).ex), { undo: true }); return; }
    if (t.dataset.dealmore) { var m = $('#dm-' + t.dataset.dealmore), op = t.getAttribute('aria-expanded') === 'true'; tExpand(m, !op); t.setAttribute('aria-expanded', String(!op)); t.textContent = op ? 'Show more' : 'Show less'; }
  });
  function dealsCard() {
    if (!NFT.deals || isSite()) return '';
    var dow = new Date().getDay();
    return '<div class="card" id="deals"><div class="chead"><div class="ctitle h">Trade deals</div><span class="pill" style="background:var(--pink);color:var(--ink)">Examples</span></div><p class="mut" style="font-size:13px;margin:-2px 0 8px">Example deals to show how they’ll look. Real deals are set by Nasons.</p><div class="deals">' +
      NFT.deals.map(function (d) { return '<div class="deal">' + (window.NFPhoto ? '<div class="dph" data-ph="' + d.photo + '"></div>' : '') + '<div class="dpad"><span class="pill dark">' + (d.p ? 'Trade only' : 'On now') + '</span><b class="dt">' + esc(d.t) + '</b><span class="mut" style="font-size:13px">' + esc(d.s) + '</span><div class="collapse" id="dm-' + d.id + '"><p class="note" style="text-align:left;margin-top:6px">' + esc(d.terms) + '</p></div><button class="more-b" data-dealmore="' + d.id + '" aria-expanded="false">Show more</button>' + (d.p && P[d.p] ? '<button class="btn" style="margin-top:8px" data-act="add" data-p="' + d.p + '">Add a case</button>' : '') + '</div></div>'; }).join('') + '</div></div>';
  }
  function fillPhotos() { if (!window.NFPhoto) return; $$('[data-ph]').forEach(function (el) { if (el.firstChild) return; el.appendChild(NFPhoto.img(el.dataset.ph, { w: 700, credit: true })); }); }
  function levd(a, b) { var d = [], i, j; for (i = 0; i <= a.length; i++) d[i] = [i]; for (j = 0; j <= b.length; j++) d[0][j] = j; for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  function closest(q, n) {
    q = q.toLowerCase();
    return NFT.products.map(function (p) {
      var words = (p.n + ' ' + (ALIASES[p.id] || '') + ' ' + p.id).toLowerCase().split(/\W+/).filter(Boolean), best = 99;
      q.split(/\s+/).forEach(function (w) { words.forEach(function (x) { best = Math.min(best, levd(w, x) / Math.max(w.length, 1) + (x.indexOf(w.slice(0, 2)) === 0 ? 0 : .3)); }); });
      return { p: p, s: best };
    }).sort(function (a, b) { return a.s - b.s; }).slice(0, n).map(function (x) { return x.p; });
  }
  function rateCard() {
    if (S.ratedSent) return '';
    return '<div class="card" id="rateCard"><div class="lab m">Rate today’s delivery</div><p style="font-size:14px;margin-top:6px">How were the cuts, the temperature and the timing? Only you and Nasons see this.</p><div class="stars" role="group" aria-label="Rating">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-star="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '" aria-pressed="' + (n <= (S.rated || 0)) + '" class="' + (n <= (S.rated || 0) ? 'on' : '') + '">' + ico('star') + '</button>'; }).join('') + '</div>' +
      '<div id="rateMore"' + (S.rated ? '' : ' hidden') + '><label class="sr" for="rateTxt">Comment</label><textarea class="inp" id="rateTxt" rows="2" placeholder="Anything we should know? (optional)"></textarea><button class="btn full" style="margin-top:8px" data-act="rateSend">Send rating</button></div></div>';
  }
  function prefsCard() {
    var pf = S.prefs || {};
    function seg(k, opts) { return '<div class="seg" role="group">' + opts.map(function (o) { var on = (pf[k] || opts[0]) === o; return '<button data-pref="' + k + ':' + o + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o + '</button>'; }).join('') + '</div>'; }
    return '<div class="card"><div class="lab m">Your preferences</div><p class="mut" style="font-size:12.5px;margin-top:4px">The cutting room, Bilal and the assistant all use these.</p>' +
      '<div class="field"><span class="flab">Breast fillets</span>' + seg('fillet', ['As they come', 'Butterflied', 'Trimmed 200g']) + '</div>' +
      '<div class="field"><span class="flab">Fat trim on lamb</span>' + seg('trim', ['Standard', 'Lean', 'Extra lean']) + '</div>' +
      '<div class="field"><label for="dnote">Delivery note for Bilal</label><textarea class="inp" id="dnote" rows="2" placeholder="e.g. Back door on Hastings St, ring twice">' + esc(pf.note || '') + '</textarea></div><button class="btn ghost full" style="margin-top:10px" data-act="savePrefs">Save preferences</button></div>';
  }

  /* accessibility panel: text size, contrast, motion, read aloud */
  function applyA11y() {
    var a = S.a11y || {}, d = document.documentElement;
    d.style.fontSize = a.size ? (100 + a.size * 12) + '%' : '';
    document.body.style.zoom = '';
    d.classList.toggle('hc', !!a.hc); d.classList.toggle('rm', !!a.rm);
    $$('body, main').forEach(function () {});
    document.body.style.fontSize = a.size ? (15 * (1 + a.size * .12)) + 'px' : '';
  }
  function a11ySheet() {
    var a = S.a11y || {};
    sheet('<div class="h st">Make it easier to use</div><div class="opts">' +
      '<div class="opt" style="cursor:default"><span class="ot"><b>Text size</b><span>Bigger words everywhere</span></span><div class="seg">' + ['A', 'A+', 'A++'].map(function (x, i) { return '<button data-a11y="size:' + i + '" class="' + ((a.size || 0) === i ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div></div>' +
      '<button class="opt" data-a11y="hc"><span class="ot"><b>High contrast</b><span>Darker text, stronger lines</span></span><span class="toggle" aria-checked="' + !!a.hc + '"></span></button>' +
      '<button class="opt" data-a11y="rm"><span class="ot"><b>Less movement</b><span>Turns off slides and bounces</span></span><span class="toggle" aria-checked="' + !!a.rm + '"></span></button>' +
      '<button class="opt" data-a11y="read"><span class="ot"><b>Read this page aloud</b><span>Uses your phone’s own voice</span></span>' + ico('spk') + '</button>' +
      '<button class="opt" data-a11y="simple"><span class="ot"><b>Simple words</b><span>Ask the assistant to explain anything in plain English or Urdu</span></span></button>' +
      '</div>');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a11y]'); if (!b) return;
    var a = S.a11y = S.a11y || {}, k = b.dataset.a11y;
    if (k.indexOf('size:') === 0) { a.size = +k.split(':')[1]; $$('[data-a11y^="size:"]').forEach(function (x) { x.classList.toggle('on', x === b); }); }
    else if (k === 'hc' || k === 'rm') { a[k] = !a[k]; b.querySelector('.toggle').setAttribute('aria-checked', !!a[k]); }
    else if (k === 'read') { closeSheet(); readAloud(($('#main').innerText || '').slice(0, 2500)); }
    else if (k === 'simple') { closeSheet(); openAI(); send('Explain this page in simple words'); }
    save(); applyA11y();
  });
  function readAloud(txt) {
    if (!window.speechSynthesis) { toast('Read aloud isn’t available in this browser'); return; }
    speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(txt.replace(/\*\*/g, ''));
    u.lang = /[؀-ۿ]/.test(txt) ? 'ur-PK' : 'en-GB'; u.rate = .98; speechSynthesis.speak(u);
  }

  /* hand-over to a person with a summary */
  function handover() {
    var nd = nextDelivery(), t = totals(), asked = HIST.filter(function (h) { return h.role === 'user'; }).slice(-3).map(function (h) { return '• ' + h.text; }).join('\n');
    var ref = 'NF-' + (1000 + Math.floor(Math.random() * 9000));
    var sum = 'Hi Imran, ' + A.short + ' here (chat ' + ref + ').\n' + (asked ? 'I asked:\n' + asked + '\n' : '') + 'Order for ' + nd.day + ': ' + (t.n ? t.n + ' cases, ' + money(t.ex) + (S.placed ? ', placed' : ', not placed') : 'empty') + '.';
    var open = new Date().getHours() >= 7 && new Date().getHours() < 20;
    botMsg('I’ll pass this to **Imran** with a summary, so you don’t have to repeat yourself. Reference **' + ref + '**. ' + (open ? 'He usually replies within **15 minutes**.' : 'The desk opens at **7am**; you’ll get a reply first thing.'), { auto: false, chips: [{ l: 'Open WhatsApp with the summary', a: 'wa', href: 'https://wa.me/' + A.rep.wa + '?text=' + encodeURIComponent(sum) }, { l: 'Call the trade desk', a: 'wa', href: 'tel:01582455922' }] });
  }

  /* voice: phone dictation into the box */
  function dictate(btn) {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { $('#aiText').focus(); toast('Tap the microphone on your keyboard to speak'); return; }
    var r = new R(); r.lang = (S.aiLang && S.aiLang !== 'auto') ? S.aiLang : 'en-GB'; r.interimResults = true;
    btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true');
    r.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; $('#aiText').value = t; };
    r.onend = function () { btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); var v = $('#aiText').value.trim(); if (v) { $('#aiText').value = ''; send(v); } };
    r.onerror = function () { btn.classList.remove('on'); };
    try { r.start(); } catch (e) { btn.classList.remove('on'); }
  }

  /* demo-only extra intents (the live model handles these itself) */
  var DLANG = function (t) { return /[؀-ۿ]/.test(t) ? 'ur' : /\b(kya|hai|kitna|kab|mera|meri|bhej|chahiye|batao|kardo|nahi)\b/i.test(t) ? 'ru' : 'en'; };
  function demoExtra(text) {
    var low = text.toLowerCase(), L = DLANG(text), nd = nextDelivery();
    if (MODE() === 'hq') {
      if (/approv/.test(low)) { var w = G.approvals.filter(function (a) { return !a.done; }); return { text: w.length ? '**' + w.length + '** waiting: ' + w.map(function (a) { return '**' + siteName(a.site) + '** ' + money(a.total) + ' (' + a.why + ')'; }).join('; ') + '. Approve before **8pm** to keep them on the van.' : 'Nothing waiting for you 👍', chips: [{ l: 'Open approvals', a: 'go', r: 'approvals' }] }; }
      if (/below|par|normal|low/.test(low)) return { text: G.sites.filter(function (x) { return x.par === 'low'; }).map(function (x) { return '**' + x.n + '**: ' + x.why; }).join('\n') || 'Every site is ordering normally.', chips: [{ l: 'All sites', a: 'go', r: 'home' }] };
      if (/spend|week|month/.test(low)) return { text: 'Group spend this week: **' + money(G.sites.reduce(function (s, x) { return s + x.spendW; }, 0)) + '**, this month **' + money(G.sites.reduce(function (s, x) { return s + x.spendM; }, 0)) + '** across **' + G.sites.length + ' sites**.', chips: [{ l: 'Reports', a: 'go', r: 'reports' }] };
    }
    function T3(en, ru, ur) { return L === 'ur' ? ur : L === 'ru' ? ru : en; }
    // allergens: only from stored data
    var al = low.match(/allerg|gluten|wheat|milk|dairy|egg|mustard|sesame|celery|soya|nuts?\b/);
    if (al) {
      var ids = Object.keys(P).filter(function (id) { var n = P[id].n.toLowerCase(); return n.split(/\W+/).some(function (w) { return w.length > 3 && low.indexOf(w) > -1; }) || low.indexOf(id) > -1; });
      if (ids.length) {
        var id = ids[0], a = NFT.allergens[id];
        var txt = a == null ? 'I don’t have checked allergen data for **' + P[id].n + '**, so I won’t guess. I’ll ask Imran to confirm.' : a.length ? '**' + P[id].n + '** contains: **' + a.join(', ') + '** (from our product data).' : '**' + P[id].n + '**: none of the 14 main allergens in our product data.';
        return { text: txt + ' If anyone has a severe allergy, please check the label and ask us before serving.', cards: [id], chips: a == null ? [{ l: 'Ask Imran', a: 'ticket', who: 'imran' }] : [] };
      }
    }
    if (/explain this page|simple words/.test(low)) return { text: 'This is your **' + (NAV.filter(function (x) { return x.r === route; })[0] || { n: 'home' }).n + '** page. Your next van is **' + nd.day + ' ' + A.slot + '**. Order by **8pm** the night before. Tap **Add** to put a case on the order, and **Place order** when you’re done. Ask me anything, in any language.' };
    if (/(change|move|different|badal).{0,20}(slot|time)|slot (change|badal)/.test(low)) return { text: T3('Sure. Your slot is **' + A.slot + '**. Which one from **' + nd.day + '**?', 'Zaroor. Abhi slot **' + A.slot + '** hai. ' + nd.day + ' ke liye kaun sa?', 'جی۔ ابھی سلاٹ **' + A.slot + '** ہے۔ کون سا چاہیے؟'), chips: ['6:00–7:00', '8:00–9:00', '9:00–10:00'].map(function (x) { return { l: x, a: 'slot', v: x }; }) };
    if (/invoice (copy|bhej|send)|copy of (my |the )?invoice|send.*invoice|invoice.*copy/.test(low)) return { text: T3('Here are your latest invoices. Tap one to open, print or save as PDF.', 'Yeh aap ki latest invoices hain. Kholne ke liye tap karein.', 'یہ آپ کی تازہ انوائسز ہیں۔ کھولنے کے لیے ٹیپ کریں۔'), chips: INVOICES.slice(0, 3).map(function (v, i) { return { l: v.no + ' · ' + money(v.amt), a: 'inv', i: i }; }) };
    if (/my order|mera order|what.?s on (my )?order|order (dikhao|check)|current order/.test(low)) {
      var ids2 = Object.keys(S.cart), t = totals();
      if (!ids2.length) return { text: T3('Nothing on **' + nd.day + '**’s order yet. Your draft from the last 6 Fridays is ready:', nd.day + ' ka order abhi khali hai. Aap ka draft tayyar hai:', nd.day + ' کا آرڈر ابھی خالی ہے۔ آپ کا ڈرافٹ تیار ہے:'), adds: Object.keys(predictDraft().items).map(function (id) { return { p: id, q: predictDraft().items[id] }; }) };
      return { text: T3('**' + nd.day + ' ' + A.slot + '**: ' + t.n + ' cases, **' + money(t.ex) + '** ex VAT, ' + (S.placed ? '**placed**' : '**not placed yet**') + '. Edit until **8pm**.', nd.day + ' ' + A.slot + ': ' + t.n + ' case, **' + money(t.ex) + '**. ' + (S.placed ? 'Placed hai.' : 'Abhi place nahi hua.'), nd.day + ': ' + t.n + ' کیس، **' + money(t.ex) + '**۔'), cards: ids2.map(function (id) { return { p: id, q: S.cart[id] }; }), chips: S.placed ? [] : [{ l: 'Place order', a: 'place' }] };
    }
    if (/reorder|usual|same as last|pichli baar|wohi order|wahi order/.test(low)) { var dr = predictDraft().items; return { text: T3('Your usual, from the last 6 Fridays. Check it and tap **Add all**:', 'Aap ka usual order. Dekh kar **Add all** dabaein:', 'آپ کا معمول کا آرڈر۔ دیکھ کر **Add all** دبائیں:'), adds: Object.keys(dr).map(function (id) { return { p: id, q: dr[id] }; }) }; }
    var dm = low.match(/(\d+)\s*(?:x|×|portions?|meals?|plates?)?\s*(?:of\s*)?(.+)/);
    if (dm && /portion|meal|plate|week|serve|bana/.test(low)) {
      var dish = NFT.dishes.filter(function (d) { return d.n.toLowerCase().split(/\W+/).filter(function (w) { return w.length > 3; }).some(function (w) { return low.indexOf(w) > -1; }); })[0];
      if (dish) {
        var n = +dm[1], need = {};
        dish.lines.forEach(function (l) { var p = P[l.p], per = p.u === 'ea' ? p.w : p.w * 1000; need[l.p] = (need[l.p] || 0) + Math.ceil(l.q * n / per); });
        var lines = Object.keys(need).map(function (id) { return { p: id, q: need[id] }; });
        return { text: 'For **' + n + ' × ' + dish.n + '** you need ' + lines.map(function (l) { return '**' + l.q + ' × ' + P[l.p].n + '**'; }).join(', ') + '. That’s **' + money(lines.reduce(function (s, l) { return s + priceOf(P[l.p]) * l.q; }, 0)) + '** ex VAT.', adds: lines };
      }
    }
    if (/^(prices?|rates?)$|price list|rate list/.test(low)) return { text: 'This week’s prices that moved: **Ceekays Hotwings ▲ £1.20**, **Chicken Breast ▼ £1.50**, **Fakir Doner ▼ £2.00**. Trade special: **' + (isFr() ? NFT.specialSite.title + ' ' + money(NFT.specialSite.price) : NFT.special.title + ' ' + money(NFT.special.price)) + '**.', cards: ['breast', 'wings', isFr() ? NFT.specialSite.id : NFT.special.id, 'doner'], chips: [{ l: 'Full price list', a: 'go', r: 'prices' }] };
    if (/^delivery slot|^(my )?slot$|delivery (time|slot)|kab aayega|next van|next delivery/.test(low)) return { text: 'Next van: **' + nd.day + ' ' + A.slot + '**, ' + A.van + ', driver ' + A.driver + '. Order by **8pm** the night before.', chips: [{ l: 'Change slot', a: 'say', v: 'change slot' }, { l: 'Open tracking', a: 'go', r: 'deliveries' }] };
    return null;
  }

  /* ---------- shared understanding layer (typos, Roman Urdu, Urdu, Bengali…) ---------- */
  var U = null;
  var UMAP = { 'whole-chicken': 'whole', breast: 'breast', thigh: 'minifillet', wings: 'wings', drums: 'nuggets', 'lamb-chops': null, mutton: null, 'lamb-leg': null, 'lamb-boti': null, 'lamb-mince': null, seekh: 'seekh', 'beef-mince': 'burgers', burgers: 'burgers', 'peri-wings': 'periwings', 'peri-butterfly': 'perifillet', fries: 'fries', nuggets: 'nuggets', 'hot-wings': 'wings', 'rice-5': 'rice', cola: 'cans', breading: 'breading', doner: 'doner', sauces: 'perihot' };
  if (window.NasUnderstand && window.fetch) fetch('../shared/understand/lexicon.json').then(function (r) { return r.json(); }).then(function (lex) { U = NasUnderstand.create(lex); if (route === 'order' && OF.q) drawList(); }).catch(function () {});
  function uIds(list) { var out = []; (list || []).forEach(function (x) { var id = UMAP[x.id] || (P[x.id] ? x.id : null); if (id && out.indexOf(id) < 0) out.push(id); }); return out; }
  function localUnderstand(text) {
    if (!U) return null;
    var u; try { u = U.understand(text); } catch (e) { return null; }
    if (u.intents.indexOf('halal') > -1 || /allerg|gluten|certif|hmc|hfa/i.test(text)) return null;
    var lang = u.lang.primary === 'ur' ? 'ur' : u.lang.primary === 'bn' ? 'bn' : /^(ur|pa|pot)-Latn/.test(u.lang.primary) || (u.lang.latin && /^ur|^pa/.test(u.lang.latin)) ? 'ru' : 'en';
    function L(o) { return o[lang] || o.en; }
    var lines = u.lines.map(function (l) { return { p: UMAP[l.id] || (P[l.id] ? l.id : null), q: l.qty, l: l }; });
    if (/cheese ?burger/i.test(text)) lines.forEach(function (l) { if (l.p === 'burgers') l.p = 'cheeseburgers'; });
    var szF = /200\s*[-–]?\s*230/.test(text) ? 'fil200' : /140\s*[-–]?\s*170/.test(text) ? 'fil140' : null; if (szF) lines.forEach(function (l) { if (l.p === 'breast') l.p = szF; });
    var known = lines.filter(function (l) { return l.p; });
    if (u.advice) return { needsAI: true, advice: true };
    if (!known.length) {
      var hd = null;
      if (/\bchi?c?k[a-z]{0,3}n\b|murg|murgi|chikn|chiken|chciken/i.test(text)) hd = 'chicken';
      if (hd === 'chicken') {
        var opts = ['breast', 'eightway', 'fourway', 'minifillet', 'wings'].filter(function (id) { return P[id] && allowed(id); });
        var qn = (u.quantities && u.quantities[0]) ? u.quantities[0].value : (text.match(/\d+/) || [''])[0];
        return { text: L({ en: 'Which chicken did you mean? 🐔', ru: 'Kaunsa chicken chahiye? 🐔', ur: 'کون سا چکن چاہیے؟ 🐔', bn: 'কোন চিকেন চান? 🐔' }), chips: opts.map(function (id) { return { l: P[id].n, a: 'say', t: (qn ? qn + ' cases ' : '') + P[id].n }; }) };
      }
      return u.needsAI ? { needsAI: true } : null;
    }
    var unknownLine = lines.filter(function (l) { return !l.p; })[0];
    if (unknownLine) return { needsAI: true };
    // unsure → did you mean
    var dym = u.didYouMean && u.didYouMean.length ? (u.didYouMean[0].options ? uIds(u.didYouMean[0].options) : uIds(u.didYouMean)) : [];
    if (u.confidence === 'low' && !known.some(function (l) { return l.q; })) return { needsAI: true };
    if (u.confidence !== 'high' && dym.length > 1) {
      return { text: L({ en: 'Did you mean one of these? 🙂', ru: 'Aap ka matlab in mein se koi hai? 🙂', ur: 'کیا آپ کا مطلب ان میں سے کوئی ہے؟ 🙂', bn: 'আপনি কি এর মধ্যে কোনটা বোঝাচ্ছেন? 🙂' }) + '\n' + pitchLine(dym.slice(0, 2)), cards: dym.slice(0, 3) };
    }
    var blocked = isSite() ? known.filter(function (l) { return !allowed(l.p); }) : [];
    if (blocked.length) {
      var bn = blocked.map(function (l) { return '**' + P[l.p].n + '**'; }).join(', ');
      return { text: L({ en: bn + ' isn’t on your approved list from Pepe’s HQ, so I can’t add it. Want me to ask head office? 🙏', ru: bn + ' aap ki approved list mein nahi hai. Head office se poochun?', ur: bn + ' آپ کی منظور شدہ فہرست میں نہیں ہے۔ ہیڈ آفس سے پوچھوں؟', bn: bn + ' আপনার অনুমোদিত তালিকায় নেই। হেড অফিসকে জিজ্ঞেস করব?' }), chips: blocked.map(function (l) { return { l: 'Ask head office for ' + P[l.p].n, a: 'reqHQ', p: l.p }; }).concat(known.filter(function (l) { return allowed(l.p); }).length ? [] : []) };
    }
    var nd = nextDelivery(), wantQty = known.some(function (l) { return l.q; }), isPrice = u.intents.indexOf('price') > -1, isStock = u.intents.indexOf('stock') > -1 && !isPrice;
    if (isPrice && !wantQty) {
      var t = known.map(function (l) { var p = P[l.p], pr = priceOf(p); return L({ en: '**' + p.n + '**: **' + money(pr) + '** a case (' + p.d + '), **' + money(pr / p.w) + (p.u === 'kg' ? '/kg' : p.u === 'l' ? '/L' : ' each') + '**, ex VAT.', ru: '**' + p.n + '**: **' + money(pr) + '** ek case (' + p.d + '), yani **' + money(pr / p.w) + (p.u === 'kg' ? '/kg' : '') + '**, VAT ke baghair.', ur: '**' + p.n + '**: فی کیس **' + money(pr) + '** (' + p.d + ')، یعنی **' + money(pr / p.w) + (p.u === 'kg' ? '/kg' : '') + '**، وی اے ٹی کے بغیر۔', bn: '**' + p.n + '**: প্রতি কেস **' + money(pr) + '** (' + p.d + '), অর্থাৎ **' + money(pr / p.w) + (p.u === 'kg' ? '/kg' : '') + '**, ভ্যাট ছাড়া।' }) + (p.special ? L({ en: ' Special this week (was ' + money(p.p) + ').', ru: ' Is hafte special hai.', ur: ' اس ہفتے خاص قیمت۔', bn: ' এই সপ্তাহের বিশেষ দাম।' }) : ''); }).join('\n');
      return { text: t, cards: known.map(function (l) { return l.p; }) };
    }
    if (isStock && !wantQty) {
      var t2 = known.map(function (l) { var p = P[l.p]; if (NFT.oos[p.id]) return L({ en: '**' + p.n + '** is out this week (' + NFT.oos[p.id] + '). Want a message when it’s back?', ru: '**' + p.n + '** is hafte khatam hai (' + NFT.oos[p.id] + ').', ur: '**' + p.n + '** اس ہفتے ختم ہے۔', bn: '**' + p.n + '** এই সপ্তাহে নেই।' }); if (p.short) return L({ en: '**' + p.n + '** are short this week. Backups on the same van: ' + (NFT.backups[p.id] || []).map(function (b) { return '**' + P[b].n + '**'; }).join(' or ') + '.', ru: '**' + p.n + '** is hafte kam hain. Same van pe backup: ' + (NFT.backups[p.id] || []).map(function (b) { return '**' + P[b].n + '**'; }).join(' ya ') + '.', ur: '**' + p.n + '** اس ہفتے کم ہیں۔ اسی وین پر متبادل موجود ہے۔', bn: '**' + p.n + '** এই সপ্তাহে কম আছে।' }); return L({ en: '**' + p.n + '**: in stock for **' + nd.day + '**.', ru: '**' + p.n + '** ' + nd.day + ' ke liye stock mein hai.', ur: '**' + p.n + '** ' + nd.day + ' کے لیے اسٹاک میں ہے۔', bn: '**' + p.n + '** ' + nd.day + '-এর জন্য স্টকে আছে।' }); }).join('\n');
      var bk = []; known.forEach(function (l) { if (P[l.p].short) bk = bk.concat(NFT.backups[l.p] || []); });
      return { text: t2, cards: known.map(function (l) { return l.p; }).concat(bk) };
    }
    if (wantQty || u.intents.indexOf('order') > -1) {
      var adds = known.map(function (l) { return { p: l.p, q: Math.min(99, Math.max(1, Math.round(l.q || 1))) }; });
      var tot = adds.reduce(function (s, a) { return s + priceOf(P[a.p]) * a.q; }, 0);
      var list = adds.map(function (a) { return '**' + a.q + ' × ' + P[a.p].n + '**'; }).join(', ');
      var note = adds.some(function (a) { return P[a.p].short; }) ? L({ en: ' Wings are short this week; your line is set to “send an alternative”.', ru: ' Is hafte wings kam hain, alternative bhej denge.', ur: ' اس ہفتے ونگز کم ہیں، متبادل بھیج دیں گے۔', bn: ' এই সপ্তাহে উইংস কম, বিকল্প পাঠানো হবে।' }) : '';
      var corr = u.corrections && u.corrections.length ? L({ en: ' (I read “' + u.corrections.map(function (c) { return c.from; }).join(', ') + '” as you meant.)', ru: '', ur: '', bn: '' }) : '';
      return { text: L({ en: 'Ready for **' + nd.day + '**’s van: ' + list + ', **' + money(tot) + '** ex VAT. Tap **Add all** to put it on the order.' + note, ru: nd.day + ' ki van ke liye: ' + list + ', **' + money(tot) + '**. Order mein daalne ke liye **Add all** dabaein.' + note, ur: nd.day + ' کی وین کے لیے: ' + list + '، **' + money(tot) + '**۔ آرڈر میں ڈالنے کے لیے **Add all** دبائیں۔' + note, bn: nd.day + '-এর ভ্যানের জন্য: ' + list + ', **' + money(tot) + '**। অর্ডারে যোগ করতে **Add all** চাপুন।' + note }) + corr, adds: adds };
    }
    if (u.needsAI) return { needsAI: true };
    var kid = known.map(function (l) { return l.p; });
    return { text: pitchLine(kid) + '\n' + L({ en: 'Tap **Add** for a case 👇', ru: 'Ek case ke liye **Add** dabaein 👇', ur: 'ایک کیس کے لیے **Add** دبائیں 👇', bn: 'এক কেসের জন্য **Add** চাপুন 👇' }), cards: kid };
  }


  /* =====================================================================
     FRANCHISE: HQ pages, site extras, onboarding both ways
     ===================================================================== */
  function saveSpec() { try { localStorage.setItem('nft-group', JSON.stringify({ spec: G.spec, sites: G.sites, approvals: G.approvals, offers: G.offers, joinCodes: G.joinCodes, joinReqs: G.joinReqs, approvalOver: G.approvalOver, staff: G.staff })); } catch (e) {} }
  (function () { try { var x = JSON.parse(localStorage.getItem('nft-group') || 'null'); if (x && typeof x === 'object') for (var k in x) { if (x[k] != null && typeof x[k] === typeof G[k] && Array.isArray(x[k]) === Array.isArray(G[k])) G[k] = x[k]; } } catch (e) {} })();
  function siteIni(n) { var w = n.replace(/^Pepe’s (Luton – )?/, '').split(/\s+/); return esc((w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase()); }
  var siteName = function (id) { return (G.sites.filter(function (x) { return x.id === id; })[0] || { n: id }).n; };
  function siteBits() {
    var out = '';
    (G.recalls || []).forEach(function (r) { if (r.sites.indexOf('dunstable') > -1 && !r.done.dunstable) out += '<div class="alert r"><div class="at"><b>Recall: check your stock</b>' + esc(r.t) + '</div><button class="chip sm" data-act="recallDone">Confirm removed</button></div>'; });
    if (S.waiting[MODE()]) out += '<div class="alert"><div class="at"><b>Waiting for HQ</b>Your ' + nextDelivery().day + ' order (' + money(totals().ex) + ') is with Faisal for approval. It stays on the van if approved before 8pm.</div></div>';
    var reqs = Object.keys(S.reqs || {}); if (reqs.length) out += '<div class="alert"><div class="at"><b>Asked HQ to add</b>' + reqs.map(function (id) { return P[id].n; }).join(', ') + '. You’ll get a message here.</div></div>';
    out += '<div class="card"><div class="chead"><div class="ctitle h">From HQ</div><span class="pill">' + G.messages.length + '</span></div>' + G.messages.map(function (m, i) { return '<div class="hqmsg"><div class="m mut" style="font-size:10.5px">' + esc(m.from) + ' · ' + esc(m.when) + '</div>' + more(esc(m.t), 'hq' + i) + '</div>'; }).join('') + '</div>';
    var live = G.offers.filter(function (o) { return o.on && o.items; });
    if (live.length) out += '<div class="card offer"><div class="pill dark">Group deal</div>' + live.map(function (o) { return '<p style="margin-top:8px;font-size:14px"><b>' + esc(o.n) + ':</b> ' + esc(o.d) + '</p>'; }).join('') + '</div>';
    return out;
  }
  function requestHQ(id) {
    S.reqs = S.reqs || {}; S.reqs[id] = !S.reqs[id]; save();
    if (S.reqs[id]) { G.approvals.unshift({ id: 'A-' + (120 + Math.floor(Math.random() * 60)), site: 'dunstable', who: 'Hamza', when: 'Just now', total: priceOf(P[id]), lines: (function () { var o = {}; o[id] = 1; return o; })(), why: 'Off-list item request: ' + P[id].n, offList: [id] }); saveSpec(); }
    refreshOrderBits(id); toast(S.reqs[id] ? 'Asked HQ to add ' + P[id].n + ' to your list' : 'Request withdrawn');
  }
  function sendMgr() { if (!totals().n) { toast('Your basket is empty'); return; } S.waiting.staff = 'mgr'; save(); toast('Basket sent to Hamza to check and place'); if (route === 'order') $('#sum').innerHTML = summary(); }

  function hqHome() {
    var sw = G.sites.reduce(function (s, x) { return s + x.spendW; }, 0), sm = G.sites.reduce(function (s, x) { return s + x.spendM; }, 0), pend = G.approvals.filter(function (a) { return !a.done; }).length, od = G.sites.filter(function (x) { return x.overdue; }).length;
    return '<div class="dhead"><div><div class="m">Franchise HQ · ' + G.sites.length + ' sites · demo</div><div class="h">' + hour() + ', Faisal</div></div><div class="hright"><button class="btn ghost" data-act="hqMsg">Message all sites</button><a class="btn" href="#approvals">Approvals · ' + pend + '</a></div></div>' +
      '<div class="kpis stag"><div class="kpi g"><div class="m">Group spend · this week</div><div class="h">' + money(sw) + '</div><div class="s">' + money(sm) + ' this month</div></div>' +
        '<a class="kpi" href="#approvals"><div class="m">Waiting for you</div><div class="h">' + pend + '</div><div class="s">Orders to approve</div></a>' +
        '<div class="kpi"><div class="m">Orders due</div><div class="h">' + G.sites.reduce(function (s, x) { return s + x.due; }, 0) + ' / ' + G.sites.length + '</div><div class="s">For ' + nextDelivery().day + '</div></div>' +
        '<a class="kpi" href="#billing"><div class="m">Overdue invoices</div><div class="h' + (od ? ' cd-r' : '') + '">' + od + '</div><div class="s">Sites paying their own</div></a></div>' +
      '<div class="cols"><div class="main"><div class="card"><div class="chead"><div class="ctitle h">Your sites</div><button class="chip sm" data-act="addSite">+ Add a site</button></div>' +
        G.sites.map(function (x) { var mx = Math.max.apply(null, G.sites.map(function (y) { return y.spendW; })); return '<div class="siter"><div class="sav">' + siteIni(x.n) + '</div><div class="pinfo"><div class="pn">' + esc(x.n) + (x.par === 'low' ? '<span class="shortflag oosf">Below par</span>' : '') + '</div><div class="pd">' + esc(x.mgr) + ' · ' + (x.billing === 'hq' ? 'HQ pays' : 'Pays own') + ' · ' + (x.due ? 'order in for ' + nextDelivery().short : '<b class="red">no order yet</b>') + (x.overdue ? ' · <b class="red">1 overdue</b>' : '') + '</div><div class="bar"><i style="width:' + Math.round(x.spendW / mx * 100) + '%"></i></div>' + (x.why ? '<p class="mut" style="font-size:12.5px;margin-top:4px">' + esc(x.why) + '</p>' : '') + '</div><div class="pp">' + money(x.spendW) + '<s style="text-decoration:none">this week</s></div></div>'; }).join('') + '</div>' +
        offersCard() + '</div>' +
      '<div class="aside"><div class="card"><div class="lab m">Order rules</div><div class="field"><label for="apOver">Approve orders over</label><select class="inp" id="apOver">' + [300, 450, 600, 800, 1000].map(function (v) { return '<option value="' + v + '"' + (v === G.approvalOver ? ' selected' : '') + '>' + money(v) + '</option>'; }).join('') + '</select></div><div class="field"><label for="dep">Deputy approver (holidays)</label><select class="inp" id="dep"><option>' + esc(G.deputy || 'No deputy') + '</option><option>No deputy</option></select></div><p class="mut" style="font-size:12.5px;margin-top:8px">Off-list items always need your OK. Locked brand-spec items can’t be swapped. Anything still waiting at <b>6pm</b> pings you and your deputy before the 8pm cut-off.</p></div>' +
        '<div class="card"><div class="lab m">Off-list buying</div><div class="h" style="font-size:30px;margin-top:6px">4%</div><p class="mut" style="font-size:13px">of group spend this month was off the approved list. Ordering below normal: ' + G.sites.filter(function (x) { return x.par === 'low'; }).map(function (x) { return esc(x.n.replace(/^Pepe’s (Luton – )?/, '')); }).join(', ') + '.</p></div>' +
        '<div class="card"><div class="lab m">Join requests</div>' + (G.joinReqs.length ? G.joinReqs.map(function (j, i) { return '<p style="font-size:14px;margin-top:8px"><b>' + esc(j.n) + '</b> · ' + esc(j.biz) + '<br><span class="mut" style="font-size:12.5px">Used code ' + esc(j.code) + ' · ' + esc(j.when) + '</span></p><div class="row" style="gap:8px;margin-top:8px"><button class="chip sm" data-act="joinOk" data-i="' + i + '">Approve & assign</button><button class="chip sm" data-act="joinNo" data-i="' + i + '">Decline</button></div>'; }).join('') : '<p class="mut" style="font-size:13px;margin-top:6px">None waiting.</p>') + '<a class="chip sm" style="margin-top:12px" href="#team">Invite & join codes</a></div></div></div>';
  }
  AFTER.home = function () { var a = $('#apOver'); if (a) a.onchange = function () { G.approvalOver = +a.value; saveSpec(); toast('Orders over ' + money(G.approvalOver) + ' now need your approval'); }; };
  function offersCard() {
    return '<div class="card"><div class="chead"><div class="ctitle h">Group deals</div><span class="m mut" style="font-size:10.5px">HQ-funded and volume tiers</span></div>' + G.offers.map(function (o) {
      return '<div class="offrow"><div class="pinfo"><div class="pn">' + esc(o.n) + '</div>' + more(esc(o.d), 'of' + o.id) + (o.tier ? '<div class="thresh">' + o.progress + ' of ' + o.tier + ' cases this month<div class="bar"><i style="width:' + Math.min(100, o.progress / o.tier * 100) + '%"></i></div></div>' : '') + '</div><button class="toggle" role="switch" aria-checked="' + !!o.on + '" aria-label="' + esc(o.n) + ' on" data-act="offTog" data-o="' + o.id + '"></button></div>';
    }).join('') + '<button class="btn ghost full" style="margin-top:12px" data-act="newOffer">+ New group deal</button></div>';
  }

  PAGES.approvals = function () {
    var L = G.approvals.filter(function (a) { return !a.done; }), D = G.approvals.filter(function (a) { return a.done; }).slice(0, 4);
    return '<div class="phead"><div class="m">Pepe’s HQ · orders over ' + money(G.approvalOver) + ' and off-list items</div><div class="h">Approvals</div><p>Approve before 8pm and it goes on the next van.</p></div><div style="max-width:760px;margin:0 auto" class="stag">' +
      (L.length ? L.map(function (a) { var ids = Object.keys(a.lines); return '<div class="card apv"><div class="chead"><div><div class="m mut" style="font-size:10.5px">' + a.id + ' · ' + esc(a.when) + '</div><div class="ctitle h" style="font-size:24px">' + esc(siteName(a.site)) + '</div></div><div class="h" style="font-size:28px">' + money(a.total) + '</div></div><span class="pill warn">' + esc(a.why) + '</span>' + (a.note ? '<p style="font-size:14px;margin-top:8px">“' + esc(a.note) + '” · ' + esc(a.who) + '</p>' : '') +
        '<div class="dlines">' + ids.map(function (id) { return '<span' + ((a.offList || []).indexOf(id) > -1 ? ' class="offl"' : '') + '>' + thumb(P[id]) + '<b>' + a.lines[id] + '</b> ' + esc(P[id].n) + '</span>'; }).join('') + '</div>' +
        '<div class="field"><label for="n-' + a.id + '">Note to the site (optional)</label><input class="inp" id="n-' + a.id + '" placeholder="e.g. OK this week, keep wings to 4 cases next time"></div>' +
        '<div class="row" style="gap:10px;margin-top:12px"><button class="btn" style="flex:1" data-apv="' + a.id + '" data-d="ok">Approve</button><button class="btn ghost" style="flex:1" data-apv="' + a.id + '" data-d="no">Decline</button></div>' + ((a.offList || []).length ? '<button class="more-b" style="display:block;margin:8px auto 0" data-apv="' + a.id + '" data-d="okadd">Approve and add to the approved list</button>' : '') + '</div>'; }).join('')
        : '<div class="empty"><div class="h">All clear</div>Nothing waiting for you.</div>') +
      (D.length ? '<div class="card"><div class="lab m">Recently decided</div>' + D.map(function (a) { return '<p style="font-size:14px;margin-top:8px">' + (a.done === 'ok' ? '✅' : '✖️') + ' <b>' + esc(siteName(a.site)) + '</b> · ' + money(a.total) + (a.hqNote ? ' · “' + esc(a.hqNote) + '”' : '') + '</p>'; }).join('') + '</div>' : '') + '</div>';
  };
  function decide(id, d) {
    var a = G.approvals.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    a.done = d === 'no' ? 'no' : 'ok'; a.hqNote = ($('#n-' + id) || {}).value || '';
    if (d === 'okadd') (a.offList || []).forEach(function (pid) { G.spec[pid] = { s: 'ok', band: P[pid].p }; });
    if (a.site === 'dunstable' && S.carts.site !== undefined) { S.waiting.site = false; save(); }
    saveSpec(); render(); toast(a.done === 'ok' ? 'Approved. ' + siteName(a.site) + ' has been told.' : 'Declined. ' + siteName(a.site) + ' has your note.');
  }

  var SPQ = '';
  PAGES.spec = function () {
    return '<div class="phead"><div class="m">What every Pepe’s site may order, at your agreed prices</div><div class="h">Brand spec & prices</div><p>Locked items keep every site consistent. Sites can ask for anything else; you approve it.</p></div>' +
      '<div class="card"><div class="row" style="gap:10px;flex-wrap:wrap"><label class="sr" for="spq">Search</label><input class="inp" id="spq" type="search" placeholder="Search products" style="flex:1;min-width:200px" value="' + esc(SPQ) + '"><div class="legend"><span class="pill dark">Locked</span><span class="pill ok">Allowed</span><span class="pill">Not allowed</span></div></div><div id="spl" style="margin-top:8px"></div></div>';
  };
  function drawSpec() {
    $('#spl').innerHTML = NFT.products.filter(function (p) { return !SPQ || matches(p, SPQ); }).map(function (p) {
      var x = G.spec[p.id] || { s: 'off' };
      return '<div class="prow spec">' + thumb(p) + '<div class="pinfo"><div class="pn">' + esc(p.n) + '</div><div class="pd">' + esc(p.d) + ' · Nasons list ' + money(p.p) + '</div></div>' +
        '<label class="band"><span class="sr">HQ price for ' + esc(p.n) + '</span><span class="m">HQ £</span><input class="inp" type="number" inputmode="decimal" step="0.05" min="0" value="' + (x.band || p.p).toFixed(2) + '" data-band="' + p.id + '"></label>' +
        '<div class="seg sm" role="group" aria-label="' + esc(p.n) + '">' + [['lock', 'Locked'], ['ok', 'Allowed'], ['off', 'No']].map(function (o) { return '<button data-specs="' + p.id + ':' + o[0] + '" class="' + (x.s === o[0] ? 'on' : '') + '" aria-pressed="' + (x.s === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
    }).join('');
  }
  AFTER.spec = function () { drawSpec(); $('#spq').oninput = function () { SPQ = this.value.trim(); drawSpec(); }; $('#spl').addEventListener('change', function (e) { var id = e.target.dataset.band; if (!id) return; G.spec[id] = G.spec[id] || { s: 'ok' }; G.spec[id].band = +e.target.value; saveSpec(); toast('HQ price for ' + P[id].n + ': ' + money(+e.target.value)); }); };

  PAGES.billing = function () {
    var hq = G.sites.filter(function (x) { return x.billing === 'hq'; }), tot = hq.reduce(function (s, x) { return s + x.spendM; }, 0);
    return '<div class="phead"><div class="m">Choose who pays for each site</div><div class="h">Billing</div><p>HQ can pay for every site on one monthly invoice on 30 days, or each site can pay its own.</p></div><div class="cols"><div class="main"><div class="card">' +
      G.sites.map(function (x) { return '<div class="prow nowrap"><div class="sav">' + siteIni(x.n) + '</div><div class="pinfo"><div class="pn">' + esc(x.n) + '</div><div class="pd">' + money(x.spendM) + ' this month' + (x.overdue ? ' · <b class="red">1 overdue</b>' : '') + '</div></div><div class="seg sm" role="group">' + [['hq', 'HQ pays'], ['own', 'Site pays']].map(function (o) { return '<button data-bill="' + x.id + ':' + o[0] + '" class="' + (x.billing === o[0] ? 'on' : '') + '" aria-pressed="' + (x.billing === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div></div>' +
      '<div class="aside"><div class="card g"><div class="lab m">Consolidated invoice · this month</div><div class="h" style="font-size:36px;margin-top:6px">' + money(tot) + '</div><p style="opacity:.85;font-size:13.5px;margin-top:6px">' + hq.length + ' sites · due 30 days after month end · one line per site and delivery</p><button class="btn" style="margin-top:12px;background:var(--paper);color:var(--g)" data-act="consol">See the invoice</button></div></div></div>';
  };
  function consolSheet() {
    var hq = G.sites.filter(function (x) { return x.billing === 'hq'; });
    sheet('<div class="inv"><div class="ih"><div><div class="h" style="font-size:30px">Monthly invoice</div><div class="m mut">' + esc(G.name) + ' · ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][today.getMonth()] + ' ' + today.getFullYear() + '</div></div><img src="' + IMG + 'logo_c.png" alt="Nasons Farm Fresh"></div><table class="tbl" style="margin-top:12px"><thead><tr><th>Site</th><th class="r">Deliveries</th><th class="r">Amount</th></tr></thead><tbody>' + hq.map(function (x) { return '<tr><td>' + esc(x.n) + '</td><td class="r">' + (12 + x.n.length % 5) + '</td><td class="r">' + money(x.spendM) + '</td></tr>'; }).join('') + '</tbody></table><div class="stot"><span class="m">Total · 30 days</span><span class="h">' + money(hq.reduce(function (s, x) { return s + x.spendM; }, 0)) + '</span></div><p class="note">Demo invoice</p></div><button class="btn ghost full noprint" style="margin-top:14px" data-act="printSheet">' + ico('print') + 'Print / PDF</button>', true);
  }

  var RPT = 'site';
  PAGES.reports = function () {
    var rows;
    if (RPT === 'site') { var mx = Math.max.apply(null, G.sites.map(function (x) { return x.spendM; })); rows = G.sites.map(function (x) { return [x.n, x.spendM, x.spendM / mx]; }); }
    else { var tot = {}; NFT.history.forEach(function (o) { Object.keys(o).forEach(function (id) { tot[id] = (tot[id] || 0) + o[id] * priceOf(P[id]) * G.sites.length * .7; }); }); var ids = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }), m2 = tot[ids[0]]; rows = ids.map(function (id) { return [P[id].n, tot[id], tot[id] / m2]; }); }
    return '<div class="phead"><div class="m">Last 30 days · demo figures</div><div class="h">Reports</div></div><div class="card" style="max-width:820px;margin:0 auto"><div class="seg" role="group"><button data-rpt="site" class="' + (RPT === 'site' ? 'on' : '') + '">By site</button><button data-rpt="product" class="' + (RPT === 'product' ? 'on' : '') + '">By product</button></div><div class="rbars stag">' +
      rows.map(function (r) { return '<div class="rbar"><span>' + esc(r[0]) + '</span><div class="bar"><i style="width:' + Math.round(r[2] * 100) + '%"></i></div><b>' + money(r[1]) + '</b></div>'; }).join('') + '</div><button class="btn ghost" style="margin-top:14px" data-act="print">' + ico('print') + 'Print / export</button></div>';
  };

  PAGES.compliance = function () {
    var rc = (G.recalls || []).filter(function (r) { return MODE() === 'hq' || r.sites.indexOf('dunstable') > -1; });
    return '<div class="phead"><div class="m">Shared with every Pepe’s site</div><div class="h">Compliance</div><p>Certificates, allergen sheets and delivery temperature records in one place, ready for an EHO visit.</p></div>' +
      rc.map(function (r) { return '<div class="card recall" style="max-width:760px;margin:0 auto 16px"><span class="pill bad">Recall · ' + esc(r.when) + '</span><p style="margin-top:8px;font-weight:700">' + esc(r.t) + '</p><p class="mut" style="font-size:13px;margin-top:6px">Nasons sent this only to the sites that bought this batch: ' + r.sites.map(function (id) { return esc(siteName(id)) + (r.done[id] ? ' ✓ removed' : ' · waiting'); }).join(', ') + '.</p></div>'; }).join('') +
      '<div class="card" style="max-width:760px;margin:0 auto">' +
      G.compliance.map(function (c) { return '<div class="prow nowrap"><span class="thumb">' + ico('book') + '</span><div class="pinfo"><div class="pn">' + esc(c.n) + '</div><div class="pd">' + esc(c.t) + ' · ' + esc(c.d) + '</div></div>' + (c.st === 'ok' ? '<button class="chip sm" data-act="docOpen">Open</button>' : '<span class="pill warn">Pending</span>') + '</div>'; }).join('') +
      '<p class="note">The halal certificate is shown only once Nasons confirms the certifier’s wording.</p></div>';
  };

  PAGES.team = function () {
    return '<div class="phead"><div class="m">Pepe’s HQ</div><div class="h">Sites & staff</div><p>Bring new sites on with a join code, or set the account up for them and send an invite.</p></div><div class="cols"><div class="main">' +
      '<div class="card"><div class="chead"><div class="ctitle h">Sites</div><button class="chip sm" data-act="addSite">+ Set up a site</button></div>' + G.sites.map(function (x) { return '<div class="prow nowrap"><div class="sav">' + siteIni(x.n) + '</div><div class="pinfo"><div class="pn">' + esc(x.n) + '</div><div class="pd">' + esc(x.area) + ' · ' + esc(x.mgr) + ' · slot ' + x.slot + '</div></div><button class="chip sm" data-act="rmSite" data-s="' + x.id + '">Remove</button></div>'; }).join('') + '</div>' +
      '<div class="card"><div class="chead"><div class="ctitle h">Staff & roles</div><button class="chip sm" data-act="addStaff">+ Invite staff</button></div><table class="tbl stack"><tbody>' + G.staff.map(function (x) { return '<tr><td><b>' + esc(x.n) + '</b><div class="pd">' + esc(x.site) + '</div></td><td class="r"><span class="pill' + (x.role === 'Owner' ? ' dark' : x.role === 'Manager' ? ' ok' : '') + '">' + x.role + '</span></td></tr>'; }).join('') + '</tbody></table>' +
        more('<b>Owner</b>: everything, all sites. <b>Manager</b>: orders, deliveries and invoices for their site. <b>Kitchen staff</b>: can build a basket and send it to their manager; no prices on invoices, no placing orders.', 'roles') + '</div></div>' +
      '<div class="aside"><div class="card"><div class="lab m">Best way: set it up for them</div><p style="font-size:14px;margin-top:6px">Fill in the site and send the manager a single-use invite (7 days, tied to their phone or email).</p><button class="btn full" style="margin-top:10px" data-act="addSite">Set up a site</button></div><div class="card"><div class="lab m">Or share a join code</div>' + G.joinCodes.map(function (c) { return '<div class="code">' + c.code + '</div><p class="mut" style="font-size:12.5px;text-align:center">' + c.uses + ' · ' + c.exp + ' · used ' + c.used + ' times</p>'; }).join('') +
        '<div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" data-act="shareCode">Share link</button><button class="btn ghost" style="flex:1" data-act="newCode">New code</button></div><p class="mut" style="font-size:12.5px;margin-top:10px">A franchisee signs up, types the code, and appears in Join requests. They see no group prices or list until you approve and assign a site and role.</p></div></div></div>';
  };
  function addSiteSheet() {
    sheet('<div class="h st">Set up a site</div><p class="sl">Fill it in for them; they just tap the invite.</p>' +
      '<div class="field"><label for="s1">Site name</label><input class="inp" id="s1" value="Pepe’s Luton Airport"></div><div class="field"><label for="s2">Address</label><input class="inp" id="s2" value="Airport Way, Luton LU2 9LY"></div>' +
      '<div class="field"><label for="s3">Manager and WhatsApp</label><input class="inp" id="s3" value="Imran Ali · 07700 900456"></div>' +
      '<div class="field"><label for="s4">Billing</label><select class="inp" id="s4"><option>HQ pays (consolidated monthly)</option><option>Site pays its own (30 days, subject to references)</option></select></div>' +
      '<div class="field"><label for="s5">Delivery days and slot</label><select class="inp" id="s5"><option>Mon–Sat · 7:00–8:00</option><option>Tue, Thu, Sat · 8:00–9:00</option><option>Mon, Wed, Fri · 6:00–7:00</option></select></div>' +
      '<div class="field"><label for="s6">Approved list</label><select class="inp" id="s6"><option>Group brand spec (' + Object.keys(G.spec).filter(function (k) { return G.spec[k].s !== 'off'; }).length + ' items)</option><option>Brand spec + drinks</option></select></div>' +
      '<div class="field"><label for="s7">First delivery</label><select class="inp" id="s7"><option>New site launch pack (first delivery free)</option><option>No launch pack</option></select></div>' +
      '<p class="note">Single-use invite, valid 7 days, only for this phone or email.</p><div class="row" style="gap:8px;margin-top:10px"><button class="btn" style="flex:1" data-act="siteSave">Send invite on WhatsApp</button><button class="btn ghost" style="flex:1" data-act="siteSave">By email</button></div>');
  }
  function addStaffSheet() {
    sheet('<div class="h st">Invite staff</div><div class="field"><label for="t1">Name</label><input class="inp" id="t1"></div><div class="field"><label for="t2">WhatsApp or email</label><input class="inp" id="t2" inputmode="email"></div>' +
      '<div class="field"><label for="t3">Site</label><select class="inp" id="t3"><option>All sites</option>' + G.sites.map(function (x) { return '<option>' + esc(x.n) + '</option>'; }).join('') + '</select></div><div class="field"><label for="t4">Role</label><select class="inp" id="t4"><option>Kitchen staff (basket only)</option><option>Manager</option><option>Owner</option></select></div><button class="btn full" style="margin-top:14px" data-act="staffSave">Send invite</button>');
  }
  function hqMsgSheet() { sheet('<div class="h st">Message all sites</div><label class="sr" for="hm">Message</label><textarea class="inp" id="hm" rows="4" style="margin-top:14px" placeholder="e.g. New marinade locked from Friday"></textarea><button class="btn full" style="margin-top:12px" data-act="hqMsgSend">Send to ' + G.sites.length + ' sites</button>'); }

  /* ---------- first visit ---------- */
  function onboarding(i) {
    var steps = [
      ['repeat', 'Your usual, one tap', 'Last Friday’s order is ready to go again. Change anything until 8pm the night before.'],
      ['calc', 'Know your margins', 'The price calculator shows cost per kilo and per portion, and what each dish makes after app commission.'],
      ['wa', 'Ask, don’t ring', 'The assistant answers stock, prices and the van in any language. Imran is one tap away.']
    ];
    var s = steps[i];
    sheet('<div class="onb"><div class="ill">' + ico(s[0]) + '</div><div class="h st">' + s[1] + '</div><p class="sl">' + s[2] + '</p><div class="dots">' + steps.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('') + '</div><div class="btns">' +
      (i < steps.length - 1 ? '<button class="btn ghost" data-act="close">Skip</button><button class="btn" id="onbNext">Next</button>' : '<button class="btn" data-act="close">Let’s go</button>') + '</div></div>');
    var n = $('#onbNext'); if (n) n.onclick = function () { onboarding(i + 1); };
  }

  var lastY = 0;
  function fabMini(sc) { var fb = $('#aiFab'); if (!fb.classList.contains('mini')) { var lb = fb.querySelector('span:not(.dot)'); if (lb && lb.scrollWidth) fb.style.setProperty('--lw', (lb.scrollWidth + 2) + 'px'); } fb.classList.toggle('mini', sc || (route !== 'home' && matchMedia('(max-width:860px)').matches)); }
  window.addEventListener('hashchange', function () { fabMini(false); });
  window.addEventListener('scroll', function () { var y = window.scrollY; fabMini(y > 160 && y > lastY - 4); lastY = y; }, { passive: true });
  applyA11y();
  applyMode();
  render();
  fabMini(false);
  offlinePill();
})();

/* SMR Toolkit: core (state, API, router, landing, accounts, dashboard, business profile, account, privacy).
   Tools live in tools.js, the check-up in quiz.js. Without the PHP API (Claude preview) mock.js keeps everything on the device. */
(function () {
'use strict';
var TK = window.TK = {
  S: { user: null, biz: {}, handle: '', live: 0, views: 0, logo: '', csrf: '', ai: false, mock: false, ready: false },
  tools: {}, order: [],
  SMR_WA: '447931814538'
};
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
TK.$ = $; TK.$$ = $$;
var esc = TK.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

/* ---------- icons (stroke 1.8, 24 box) ---------- */
var I = TK.ICONS = {
  wa: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  order: '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  menu: '<path d="M5 4h14v16H5z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  booking: '<path d="M4 6h16v14H4z"/><path d="M4 10h16M8 3v5M16 3v5"/>',
  website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="3.8"/><path d="M17.3 6.7h.01"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.6 2.4 4.4 5 4.6"/>',
  facebook: '<path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8.9v3h2.6V21"/>',
  maps: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  review: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  email: '<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2h-2z"/>',
  page: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M9.5 8h5M9.5 11.5h5M9.5 15h5"/>',
  wifi: '<path d="M2 8.8a15 15 0 0 1 20 0M5.5 12.4a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5h.01"/>',
  contact: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 16.5c.6-1.7 2-2.5 3.5-2.5s2.9.8 3.5 2.5M15 9.5h3M15 13h3"/>',
  idea: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  pen: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/><path d="M14 7l3 3"/>',
  pound: '<path d="M16.5 6.5A4 4 0 0 0 9 8.5V12H7.5M9 12h5M9 12c0 3-.5 5-2.5 7.5H17"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/>',
  check: '<path d="M4 12.5l5 5 11-11"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9"/><path d="M5 11.5V20h14v-8.5M10 20v-5h4v5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  share: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  dl: '<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  sms: '<path d="M4 5h16v11H9l-5 4z"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
};
var icon = TK.icon = function (k, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[k] || I.link) + '</svg>'; };
TK.ARW = '<svg class="arw" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.2 14.6 10.4 6.4" stroke="currentColor" stroke-width="2.3" fill="none"/><path d="M5.6 1.9 14.6 1.2 13.9 10.3Z" fill="currentColor"/></svg>';

/* ---------- small helpers ---------- */
var toastT;
TK.toast = function (t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, 2400); };
TK.copy = function (t, msg) {
  var done = function () { TK.toast(msg || 'Copied'); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  function fallback() { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { TK.toast('Press and hold to copy'); } a.remove(); }
};
TK.share = function (o) {
  if (navigator.share) { navigator.share(o).catch(function () {}); return true; }
  TK.copy(o.url || o.text || '', 'Link copied'); return false;
};
TK.shareFile = function (blob, name, text) {
  try { var f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text: text || '' }).catch(function () {}); return; } } catch (e) {}
  TK.download(blob, name);
};
TK.download = function (blob, name) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); TK.toast('Saved ' + name); };
/* UK number → 447… for wa.me */
TK.waNum = function (n) { n = String(n || '').replace(/\D/g, ''); if (n.indexOf('00') === 0) n = n.slice(2); if (n.charAt(0) === '0') n = '44' + n.slice(1); return n; };
TK.validMobile = function (n) { n = TK.waNum(n); return /^447\d{9}$/.test(n) || (/^\d{10,15}$/.test(n) && n.indexOf('44') !== 0); };
TK.openSMR = function (text, ev) { TK.ev(ev || 'wa_smr'); window.open('https://wa.me/' + TK.SMR_WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener'); };
TK.slug = function (s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ''); };
TK.debounce = function (f, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { f.apply(s, a); }, ms); }; };
TK.ls = function (k, v) { try { if (arguments.length > 1) { localStorage.setItem('tk_' + k, JSON.stringify(v)); return v; } var r = localStorage.getItem('tk_' + k); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
/* link pages are shared on the brand address (smrstudios.co.uk sends visitors on to this site, keeping the path and ?s=) */
TK.LINK_BASE = 'https://smrgraphics.co.uk';   // replaced by the server's TK_LINK_BASE (sent as linkBase)
TK.PAGE_HOST = 'smrgraphics.co.uk';
TK.EMAIL = 'hello@smrstudios.co.uk';
TK.pageURL = function (h) { return TK.LINK_BASE + '/@' + (h || TK.S.handle || ''); };
TK.pageURLShort = function (h) { return TK.LINK_BASE.replace(/^https?:\/\//, '') + '/@' + (h || TK.S.handle || ''); };

/* ---------- API (falls back to the on-device preview when the server isn't there) ---------- */
TK.api = function (a, body, get) {
  if (TK.S.mock) return window.TKMock.call(a, body || {}, get || {});
  var q = 'api.php?a=' + encodeURIComponent(a);
  if (get) Object.keys(get).forEach(function (k) { q += '&' + k + '=' + encodeURIComponent(get[k]); });
  var o = { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: {} };
  if (body) { o.headers['Content-Type'] = 'application/json'; o.headers['X-CSRF'] = TK.S.csrf || ''; o.body = JSON.stringify(body); }
  return fetch(q, o).then(function (r) {
    var ct = r.headers.get('content-type') || '';
    if (ct.indexOf('json') < 0) throw { nojson: true };
    return r.json().then(function (j) { if (!r.ok) { if (j.login) { TK.setMe({ user: null }); } throw j; } return j; });
  });
};
TK.setMe = function (j) {
  var S = TK.S;
  if (j.linkBase && /^https:\/\/[a-z0-9.-]+$/i.test(j.linkBase)) TK.LINK_BASE = j.linkBase;
  S.user = j.user || null;
  if ('signups' in j) S.signups = j.signups !== 0; if ('announce' in j) S.announce = j.announce || ''; if ('names' in j) S.names = j.names !== 0;
  S.down = j.user && j.down ? j.down : null;
  if (j.user) { S.biz = j.biz || {}; S.handle = j.handle || ''; S.live = j.live || 0; S.views = j.views || 0; S.logo = j.logo || ''; S.logoAbs = j.logoAbs || ''; S.csrf = j.csrf || S.csrf; S.ai = !!j.ai; }
  else { S.biz = {}; S.handle = ''; S.live = 0; S.logo = ''; S.csrf = ''; }
  drawAcct();
};
TK.ev = function (ev, val) { try { if (!TK.S.mock) fetch('api.php?a=ev', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ev: ev, val: val || '' }), keepalive: true }).catch(function () {}); } catch (e) {} };
TK.err = function (e) { return (e && e.error) || (e && e.nojson ? 'Can\'t reach the toolkit right now.' : 'Something went wrong. Please try again.'); };
TK.save = function (patch, extra) {
  var b = Object.assign({}, TK.S.biz, patch || {});
  return TK.api('save', Object.assign({ biz: b }, extra || {})).then(function (j) { TK.setMe(j); return j; });
};

/* ---------- saved work: account first, this device as back-up (owner 29 Nov) ----------
   TK.ST[k] = {v, rev, at}. TK.put(k, v) saves after a short pause; every change is also kept on this device until the account copy is confirmed.
   A copy changed elsewhere (another tab or the shop tablet) is never overwritten without asking. */
TK.ST = {};
var LEGACY = { margin: 'margin', ideas: 'short', sig: 'sig' };
TK.storeLoad = function () {
  if (!TK.S.user) { TK.ST = {}; return Promise.resolve(); }
  return TK.api('store').then(function (j) {
    TK.ST = j.store || {}; TK.S.storeOK = true;
    Object.keys(LEGACY).forEach(function (k) {   // first time on this account: bring over what was kept on this device
      var loc = TK.ls(LEGACY[k]); if (loc && !TK.ST[k]) TK.put(k, loc, true);
    });
    var pend = TK.ls('pend') || {};
    Object.keys(pend).forEach(function (k) { if (pend[k] && (!TK.ST[k] || TK.ST[k].rev === pend[k].rev)) TK.put(k, pend[k].v, true); });
  }).catch(function () { TK.S.storeOK = false; });
};
TK.get = function (k, d) { var x = TK.ST[k]; if (x && x.v != null) return x.v; var pend = (TK.ls('pend') || {})[k]; return pend ? pend.v : d; };
var putT = {}, putState = {}, inflight = {}, queued = {};
function pend(k, v) { var p = TK.ls('pend') || {}; if (v === undefined) delete p[k]; else p[k] = { v: v, rev: (TK.ST[k] || {}).rev || 0 }; TK.ls('pend', p); }
TK.saveState = function (k, st, msg) {
  putState[k] = st;
  $$('[data-svk="' + k + '"]').forEach(function (e) {
    e.className = 'svst ' + st;
    e.innerHTML = st === 'busy' ? 'Saving…' : st === 'ok' ? icon('check') + ' Saved to your account' : st === 'dirty' ? 'Unsaved changes' : st === 'bad' ? esc(msg || 'Couldn\'t save. It\'s kept on this device.') + ' <button type="button" data-retry="' + k + '">Try again</button>'
      : st === 'conflict' ? 'Changed on another device. <button type="button" data-newer="' + k + '">Use the newer copy</button> <button type="button" data-mine="' + k + '">Keep mine</button>' : '';
    var sv = e.querySelector('svg'); if (sv) sv.style.cssText = 'width:15px;height:15px';
  });
};
TK.svBadge = function (k) { return '<span class="svst" data-svk="' + k + '" role="status" aria-live="polite"></span>'; };
TK.put = function (k, v, now) {
  pend(k, v); TK.saveState(k, 'dirty');
  clearTimeout(putT[k]);
  var go = function () {
    if (inflight[k]) { queued[k] = v; return; }   // one save at a time per item, so our own saves never clash
    inflight[k] = 1; TK.saveState(k, 'busy');
    var sent = JSON.stringify(v);
    var done = function () { inflight[k] = 0; if (queued[k] !== undefined) { var nx = queued[k]; delete queued[k]; v = nx; go(); } };
    TK.api('store_put', { k: k, v: v, rev: (TK.ST[k] || {}).rev || 0 }).then(function (j) {
      TK.ST[k] = { v: v, rev: j.rev, at: j.at };
      var p = (TK.ls('pend') || {})[k]; if (p && JSON.stringify(p.v) === sent) pend(k);
      if (queued[k] === undefined) TK.saveState(k, 'ok');
      done();
    }).catch(function (e) {
      inflight[k] = 0; delete queued[k];
      if (e && e.conflict) { TK._conf = TK._conf || {}; TK._conf[k] = { mine: v, cur: e.cur }; TK.saveState(k, 'conflict'); return; }
      TK.saveState(k, 'bad', e && e.login ? 'You\'ve been logged out. Log in again to save; it\'s kept on this device.' : null);
    });
  };
  if (now) go(); else putT[k] = setTimeout(go, 700);
};
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-retry],[data-newer],[data-mine]'); if (!b) return;
  var k = b.getAttribute('data-retry') || b.getAttribute('data-newer') || b.getAttribute('data-mine'), c = (TK._conf || {})[k];
  if (b.hasAttribute('data-retry')) { var p = (TK.ls('pend') || {})[k]; if (p) TK.put(k, p.v, true); return; }
  if (!c) return;
  TK.ST[k] = c.cur;
  if (b.hasAttribute('data-newer')) { pend(k); TK.saveState(k, 'ok'); TK.markY(); route(); TK.toast('Loaded the newer copy'); }
  else TK.put(k, c.mine, true);
});

/* ---------- header account button ---------- */
function drawAcct() {
  var a = $('#acct'), u = TK.S.user;
  if (!a) return;
  if (!TK.S.ready) { a.innerHTML = ''; return; }
  if (u) {
    var ini = (u.name || '?').trim().charAt(0).toUpperCase();
    a.innerHTML = '<a href="#account" aria-label="Your account"><span class="lbl">' + esc((u.name || '').split(' ')[0]) + '</span><span class="av">' + (TK.S.logo ? '<img src="' + esc(TK.S.logo) + '" alt="">' : esc(ini)) + '</span></a>';
  } else a.innerHTML = '<a href="#login">Log in</a>';
}

/* ---------- business profile completeness ---------- */
var PARTS = [['biz', 'Business name'], ['logo', 'Logo'], ['about', 'A line about you'], ['wa', 'WhatsApp number'], ['address', 'Address'], ['hours', 'Opening hours'], ['review', 'Google review link'], ['instagram', 'Instagram or TikTok']];
TK.progress = function () {
  var b = TK.S.biz, done = 0, miss = [];
  PARTS.forEach(function (p) {
    var ok = p[0] === 'logo' ? !!TK.S.logo : p[0] === 'instagram' ? !!(b.instagram || b.tiktok || b.facebook) : !!(b[p[0]] && String(b[p[0]]).trim());
    if (ok) done++; else miss.push(p[1]);
  });
  return { pct: Math.round(done / PARTS.length * 100), miss: miss };
};

/* ---------- the link page, drawn in the page (same layout as page.php) ---------- */
TK.LP_LABEL = { wa: 'Message us on WhatsApp', call: 'Call us', order: 'Order online', menu: 'See the menu', booking: 'Book now', website: 'Our website', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', maps: 'Find us', review: 'Leave us a review', email: 'Email us' };
TK.LP_ALL = ['wa', 'call', 'order', 'menu', 'booking', 'website', 'instagram', 'tiktok', 'facebook', 'maps', 'review', 'email'];
TK.mapsURL = function (b) { return b.maps || ((b.address || b.postcode) ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([b.biz, b.address, b.postcode].filter(Boolean).join(' ')) : ''); };
TK.lpHas = function (k, b) {
  b = b || TK.S.biz;
  return { wa: !!TK.waNum(b.wa), call: !!b.phone, order: !!b.order, menu: !!b.menu, booking: !!b.booking, website: !!b.website, instagram: !!b.instagram, tiktok: !!b.tiktok, facebook: !!b.facebook, maps: !!TK.mapsURL(b), review: !!b.review, email: !!b.email }[k];
};
TK.lpURL = function (k, b) {
  var wa = TK.waNum(b.wa);
  return { wa: 'https://wa.me/' + wa + (b.waMsg ? '?text=' + encodeURIComponent(b.waMsg) : ''), call: 'tel:' + String(b.phone || '').replace(/[^\d+]/g, ''), order: b.order, menu: b.menu, booking: b.booking, website: b.website, instagram: 'https://instagram.com/' + b.instagram, tiktok: 'https://www.tiktok.com/@' + b.tiktok, facebook: b.facebook, maps: TK.mapsURL(b), review: b.review, email: 'mailto:' + b.email }[k];
};
TK.lpButtons = function (b) {
  var order = (b.buttons && b.buttons.length) ? b.buttons : TK.LP_ALL, out = [];
  order.forEach(function (k) { if (TK.lpHas(k, b)) out.push({ k: k, t: TK.LP_LABEL[k], u: TK.lpURL(k, b) }); });
  (b.links || []).forEach(function (l) { if (l.t && l.u) out.push({ k: 'link', t: l.t, u: l.u }); });
  return out;
};
TK.lpHTML = function (b, logo, opts) {
  opts = opts || {};
  var light = b.theme === 'light', acc = /^#[0-9a-f]{6}$/i.test(b.colour || '') ? b.colour : '';
  var st = acc ? '--lp-acc:' + acc + ';--lp-grad:' + acc + ';' : '';
  var name = b.biz || 'Your business', ini = name.replace(/^the\s+/i, '').charAt(0).toUpperCase();
  var bs = TK.lpButtons(b);
  var h = '<div class="lp' + (light ? ' light' : '') + '" style="' + st + '">';
  h += '<div class="lg">' + (logo ? '<img src="' + esc(logo) + '" alt="">' : '<b>' + esc(ini) + '</b>') + '</div>';
  h += '<h4>' + esc(name) + '</h4>' + (b.about ? '<p class="ab">' + esc(b.about) + '</p>' : '<div style="height:12px"></div>');
  h += '<div class="bs">';
  if (!bs.length) h += '<div class="empty">Add your WhatsApp, menu or links and your buttons appear here.</div>';
  bs.forEach(function (x, i) { h += '<a class="b ' + x.k + (i === 0 ? ' first' : '') + '"' + (opts.live ? ' href="' + esc(x.u) + '" target="_blank" rel="noopener"' : '') + '>' + icon(x.k === 'link' ? 'link' : x.k) + '<span>' + esc(x.t) + '</span><i>›</i></a>'; });
  h += '</div>';
  if ((b.hours || '').trim()) h += '<div class="hr"><strong>Opening hours</strong>' + esc(b.hours) + '</div>';
  var ad = [b.address, b.postcode].filter(Boolean).join(', ');
  if (ad) h += '<div class="ad">' + esc(ad) + '</div>';
  h += '<span class="bd">Made with <img src="../assets/brand/smr-link' + (light ? '-dark' : '') + '.svg" alt="SMR Link"></span></div>';
  return h;
};

/* ---------- screens ---------- */
var app = $('#app');
TK.render = function (html, cls) {
  if (html.indexOf('class="tkback"') >= 0) html += '<div class="wrap c endback"><a class="btn line" href="#">' + icon('back') + 'Back to all tools</a></div>';
  app.innerHTML = '<div class="scr ' + (cls || '') + '">' + html + '</div>' + footer();
  bindFooter();
  var st = history.state, y = st && typeof st.y === 'number' && st.h === location.hash ? st.y : -1;
  window.scrollTo({ top: Math.max(y, 0), left: 0, behavior: 'instant' });
  if (y < 0) { var hd = $('.scr h1', app); if (hd) { hd.setAttribute('tabindex', '-1'); try { hd.focus({ preventScroll: true }); } catch (e) {} } }
  try { document.documentElement.style.setProperty('--hdrh', $('.tk-hdr').offsetHeight + 'px'); } catch (e) {}
  return $('.scr', app);
};
TK.toolHead = function (t, title, lede) {
  return '<div class="tkback"><div class="wrap"><a class="back" href="#">' + icon('back') + 'All tools</a></div></div><div class="wrap c tool"><span class="eyebrow">' + esc(t) + '</span><h1>' + title + '</h1>' + (lede ? '<p class="lede">' + lede + '</p>' : '') + '</div>';
};
TK.pro = function (eyebrow, title, text, btn, msg) {   // low-key: one per tool, at the very end, worded as an option
  return '<div class="pro"><p><b>' + esc(title) + '</b> ' + esc(text) + '</p><button class="lnk" type="button" data-pro="' + esc(msg) + '">' + esc(btn) + '</button></div>';
};
document.addEventListener('click', function (e) {
  var p = e.target.closest('[data-pro]'); if (p) { var b = TK.S.biz; TK.openSMR(p.getAttribute('data-pro') + (b.biz ? '\n\nBusiness: ' + b.biz : ''), 'pro'); }
  var c = e.target.closest('[data-copy]'); if (c) TK.copy(c.getAttribute('data-copy'));
});
function footer() {
  return '<footer class="ftr tk-ftr"><div class="wrap">'
    + '<img src="../assets/brand/smr-digital.svg" alt="SMR Digital" style="height:30px;width:auto;margin:0 auto">'
    + '<p>Free tools from SMR Digital in Luton. We build apps and websites, design and print, and run marketing for businesses like yours.</p>'
    + '<div class="ask"><button class="btn line sm" type="button" data-chat="">' + icon('sms') + 'Ask us a question</button></div>'
    + '<div class="quiet"><a href="mailto:' + TK.EMAIL + '">' + TK.EMAIL + '</a><a href="https://wa.me/' + TK.SMR_WA + '" target="_blank" rel="noopener">WhatsApp 07931 814538</a><a href="tel:+447931814538">Call 07931 814538</a></div>'
    + '<div class="links"><a href="../digital.html">Apps &amp; websites</a><a href="../graphics.html">Graphics &amp; Print</a><a href="../marketing.html">Marketing</a><a href="#terms">Terms of use</a><a href="#privacy">Privacy</a></div>'
    + '<p class="small">No ads. We never sell your details.</p></div></footer>';
}
function bindFooter() {}
try { history.scrollRestoration = 'manual'; } catch (e) {}
TK.markY = function () { try { history.replaceState(Object.assign({}, history.state || {}, { y: Math.round(window.scrollY), h: location.hash }), ''); } catch (e) {} };
document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey) TK.markY(); }, true);
TK.go = function (h) { TK.markY(); location.hash = h; };
window.addEventListener('pagehide', function () { TK.markY(); });

/* ---------- landing ---------- */
function landing() {
  var sample = { biz: 'Golden Crust Bakery', about: 'Fresh bread, cakes and coffee, baked every morning', wa: '07000000000', menu: 'https://x', maps: 'https://x', review: 'https://x', instagram: 'goldencrust', hours: 'Mon – Sat 7am – 5pm', buttons: ['wa', 'menu', 'maps', 'review', 'instagram'] };
  var go = function (id, lbl, ic) { return '<a class="start" href="#signup?t=' + id + '"><span class="ic">' + icon(ic) + '</span><b>' + lbl + '</b>' + TK.ARW + '</a>'; };
  var s = TK.render(
    '<section class="tk-hero"><div class="wrap c">'
    + '<span class="eyebrow">Free tools from SMR Digital</span>'
    + '<h1>Your business links, QR codes and prices. Set them up once.</h1>'
    + '<p class="lede">Add your business details once. Every tool fills itself in, and your work is saved for next time.</p>'
    + '<div class="starts">' + go('qr', 'Make a QR code', 'qr') + go('page', 'Build my business link', 'page') + go('margin', 'Check my prices', 'pound') + '</div>'
    + '<p class="fine" style="margin-top:12px">Free account. No outside ads. <a href="#check">Not sure where to start? Take the 2-minute check-up</a></p>'
    + '<div class="show"><div class="cut panel"><div class="show-in"><div class="mph"><div class="s">' + TK.lpHTML(sample, '') + '</div></div><div class="qrcard" id="lqr"><b>Scan to see the menu</b></div></div></div>'
    + '<span class="cap"><b>Example: a local bakery</b><span>Its business link page, and a QR for the counter. Yours looks like this with your details.</span></span></div>'
    + '</div></section>'
    + '<section class="sec"><div class="wrap c"><h2>All the tools</h2><p class="lede">Make a free account to use them. Your details and saved work stay in your account.</p>' + groupsHTML(false) + '</div></section>'
    + '<section class="why"><div class="col c"><h2>Why is it free?</h2><p>We\'re SMR Digital, a studio in Luton. We make these tools free because some businesses will want us for the bigger jobs: a website, an ordering app, print or marketing. That\'s the only thing you\'ll ever see suggested here. No outside ads, and we never sell your details.</p></div></section>'
  );
  if (window.TKQR) { var c = window.TKQR.canvas('https://smrgraphics.co.uk/toolkit', { size: 360, body: 'round', eye: 'round', ball: 'round', fg: '#111111' }); $('#lqr', s).insertBefore(c, $('#lqr b', s)); }
}
function groupsHTML(signedIn) {
  var G = [['found', 'Get found', 'Make it easy for customers to reach you.'], ['brand', 'Start & brand', 'From a name to a real logo.'], ['money', 'Money', 'See what you\'re really making.'], ['docs', 'Paperwork', 'Get contracts and forms signed without printing.']];
  var h = '<div class="tgroups">';
  G.forEach(function (g) {
    var ts = TK.order.filter(function (id) { return TK.tools[id].group === g[0]; });
    if (!ts.length) return;
    h += '<div class="tgroup"><h3>' + g[1] + '</h3><p>' + g[2] + '</p><div class="tiles">';
    ts.forEach(function (id) {
      var t = TK.tools[id], href = signedIn || t.open ? '#tool=' + id : '#signup?t=' + id, pill = '';
      if (signedIn && id === 'page') pill = TK.S.live ? '<span class="pill on">Live</span>' : '';
      h += '<a class="tile ' + (t.tint || '') + '" href="' + href + '" data-tool="' + id + '"><span class="ic">' + icon(t.icon) + '</span><b>' + esc(t.name) + '</b><span>' + esc(t.line) + '</span><em class="op">' + esc(t.cta || 'Open') + TK.ARW + '</em>' + pill + '</a>';
    });
    h += '</div></div>';
  });
  return h + '</div>';
}

/* ---------- sign up / log in / reset ---------- */
var TYPES = ['Takeaway or restaurant', 'Café or dessert shop', 'Barber or beauty', 'Shop or retail', 'Trades or services', 'Events or venue', 'Charity or community', 'Other'];
TK.TYPES = TYPES;
function pwField(id, label, auto) {
  return '<div class="fld"><label for="' + id + '">' + label + '</label><div class="pw"><input id="' + id + '" type="password" autocomplete="' + auto + '" minlength="8" required><button type="button" data-pw="' + id + '">Show</button></div></div>';
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-pw]'); if (!b) return;
  var i = document.getElementById(b.getAttribute('data-pw')); i.type = i.type === 'password' ? 'text' : 'password'; b.textContent = i.type === 'password' ? 'Show' : 'Hide';
});
function busy(btn, on, txt) { if (on) { btn.dataset.t = btn.textContent; btn.textContent = txt || 'One moment…'; btn.disabled = true; } else { btn.textContent = btn.dataset.t || btn.textContent; btn.disabled = false; } }
TK.busy = busy;
function signup(q) {
  var quiz = TK.ls('quiz');
  if (TK.S.signups === false) {
    TK.render('<div class="auth"><span class="eyebrow">Back soon</span><h1>New accounts are paused</h1><p class="lede">We\'re making a few improvements, so new sign-ups are switched off for a little while. Please come back soon.</p><div class="btns"><a class="btn line" href="#check">Take the free check-up</a><button class="btn line" type="button" data-chat="">Ask us a question</button></div><p class="alt">Already have an account? <a href="#login">Log in</a></p></div>');
    return;
  }
  var why = q && q.t && TK.tools[q.t] && TK.tools[q.t].why ? TK.tools[q.t].why : 'Add your business once and every tool fills itself in.';
  var t = TK.render('<div class="auth"><span class="eyebrow">Free, no card needed</span><h1>Make your free account</h1><p class="lede">' + esc(why) + '</p>'
    + (quiz ? '<div class="msg info" style="margin-top:18px">Your check-up score (' + quiz.score + '/100) will be saved to your account.</div>' : '')
    + '<form id="f" novalidate>'
    + '<div class="fld"><label for="n">Your name</label><input id="n" autocomplete="name" required maxlength="60"></div>'
    + '<div class="fld"><label for="b">Business name</label><input id="b" autocomplete="organization" required maxlength="80" placeholder="e.g. Golden Crust Bakery"><span class="help">Not started yet? Put a working name. You can change it later.</span></div>'
    + '<div class="fld"><label for="ty">What kind of business?</label><select id="ty"><option value="">Pick one</option>' + TYPES.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>'
    + '<div class="fld"><label for="e">Email</label><input id="e" type="email" autocomplete="email" required maxlength="120" inputmode="email"></div>'
    + pwField('p', 'Password <span class="opt">(8 or more characters)</span>', 'new-password')
    + '<label class="chk"><input type="checkbox" id="terms"> <span>I agree to the <a href="#terms" target="_blank">terms of use</a> and <a href="#privacy" target="_blank">privacy notice</a>.</span></label>'
    + '<label class="chk"><input type="checkbox" id="tips"> <span>Send me the odd tip and offer by email. No spam. <span class="opt">(optional)</span></span></label>'
    + '<div class="msg bad" id="m" role="alert"></div>'
    + '<button class="btn ink full" type="submit">Make my account</button>'
    + '</form><p class="alt">Already have one? <a href="#login' + (q && q.t ? '?t=' + esc(q.t) : '') + '">Log in</a></p></div>');
  var f = $('#f', t);
  f.onsubmit = function (e) {
    e.preventDefault();
    var m = $('#m', t), btn = $('button[type=submit]', f);
    var d = { name: $('#n', f).value.trim(), biz: $('#b', f).value.trim(), type: $('#ty', f).value, email: $('#e', f).value.trim(), pass: $('#p', f).value, tips: $('#tips', f).checked, terms: $('#terms', f).checked, src: TK.src, quiz: quiz };
    m.textContent = '';
    if (!d.name || !d.biz) { m.textContent = 'Add your name and your business name.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { m.textContent = 'That email doesn\'t look right.'; return; }
    if (d.pass.length < 8) { m.textContent = 'Use at least 8 characters for your password.'; return; }
    if (!d.terms) { m.textContent = 'Please tick to agree to the terms of use and privacy notice.'; return; }
    busy(btn, true, 'Making your account…');
    TK.api('signup', d).then(function (j) {
      TK.setMe(j); TK.ls('quiz', null);
      if (quiz) TK.ls('lastquiz', quiz);
      TK.toast('Welcome to SMR Toolkit');
      TK.storeLoad().then(function () { if (quiz) TK.put('quiz', quiz, true); location.hash = q && q.t ? '#tool=' + q.t + (q.r ? '?' + q.r : '') : '#tool=profile?first=1'; });
    }).catch(function (er) { busy(btn, false); m.innerHTML = esc(TK.err(er)) + (er && er.exists ? ' <a href="#login">Log in</a>' : ''); });
  };
}
function login(q) {
  var t = TK.render('<div class="auth"><span class="eyebrow">Welcome back</span><h1>Log in</h1><form id="f" novalidate>'
    + '<div class="fld"><label for="e">Email</label><input id="e" type="email" autocomplete="email" required inputmode="email"></div>'
    + pwField('p', 'Password', 'current-password')
    + '<div class="msg bad" id="m" role="alert"></div>'
    + '<button class="btn ink full" type="submit">Log in</button>'
    + '<p class="fine"><a href="#forgot">Forgotten your password?</a></p>'
    + '</form><p class="alt">New here? <a href="#signup">Make a free account</a></p></div>');
  var f = $('#f', t);
  f.onsubmit = function (e) {
    e.preventDefault();
    var m = $('#m', t), btn = $('button[type=submit]', f); m.textContent = '';
    busy(btn, true, 'Logging in…');
    TK.api('login', { email: $('#e', f).value.trim(), pass: $('#p', f).value }).then(function (j) { TK.setMe(j); return TK.storeLoad(); }).then(function () { location.hash = q && q.t ? '#tool=' + q.t + (q.r ? '?' + q.r : '') : '#'; })
      .catch(function (er) { busy(btn, false); m.textContent = TK.err(er); });
  };
}
function forgot() {
  var t = TK.render('<div class="auth"><span class="eyebrow">No problem</span><h1>Reset your password</h1><p class="lede">Type your email and we\'ll send you a link to choose a new one.</p><form id="f" novalidate>'
    + '<div class="fld"><label for="e">Email</label><input id="e" type="email" autocomplete="email" required inputmode="email"></div>'
    + '<div class="msg" id="m" role="status"></div>'
    + '<button class="btn ink full" type="submit">Send me the link</button></form><p class="alt"><a href="#login">Back to log in</a></p></div>');
  var f = $('#f', t);
  f.onsubmit = function (e) {
    e.preventDefault();
    var m = $('#m', t), btn = $('button[type=submit]', f);
    busy(btn, true, 'Sending…');
    TK.api('forgot', { email: $('#e', f).value.trim() }).then(function (j) {
      busy(btn, false);
      m.className = 'msg ' + (j.mail ? 'ok' : 'info');
      m.innerHTML = j.mail ? 'If there\'s an account with that email, the link is on its way. Check your junk folder too.' : 'We couldn\'t send the email just now. <button class="lnk" type="button" data-chat="Hi SMR, I need help getting back into my SMR Toolkit account. My email is ' + esc($('#e', f).value.trim()) + '." data-topic="chat" style="color:inherit">Ask us in the chat</button> and we\'ll sort it.';
    }).catch(function (er) { busy(btn, false); m.className = 'msg bad'; m.textContent = TK.err(er); });
  };
}
function reset(tok) {
  var t = TK.render('<div class="auth"><span class="eyebrow">Nearly there</span><h1>Choose a new password</h1><form id="f" novalidate>'
    + pwField('p', 'New password <span class="opt">(8 or more characters)</span>', 'new-password')
    + '<div class="msg bad" id="m" role="alert"></div><button class="btn ink full" type="submit">Save and log in</button></form></div>');
  var f = $('#f', t);
  f.onsubmit = function (e) {
    e.preventDefault(); var m = $('#m', t), btn = $('button[type=submit]', f);
    busy(btn, true);
    TK.api('reset', { token: tok, pass: $('#p', f).value }).then(function (j) { TK.setMe(j); return TK.storeLoad(); }).then(function () { TK.toast('Password changed'); location.hash = '#'; })
      .catch(function (er) { busy(btn, false); m.textContent = TK.err(er); });
  };
}

/* ---------- dashboard ---------- */
function dash() {
  var S = TK.S, p = TK.progress(), first = (S.user.name || '').split(' ')[0], b = S.biz;
  var lq = TK.get('quiz') || TK.ls('lastquiz');
  var W = [];   // "Your work": only things that really exist
  var row = function (ic, title, sub, btns) { return '<div class="wk"><span class="ic">' + icon(ic) + '</span><div class="t"><b>' + title + '</b><span>' + sub + '</span></div><div class="a">' + btns + '</div></div>'; };
  var btn = function (href, t, cls) { return '<a class="btn ' + (cls || 'line') + ' sm" href="' + href + '">' + t + '</a>'; };
  W.push(row('page', 'My business page', S.handle ? (S.live ? '<em class="on">Live</em> ' : '<em>Draft, not public</em> ') + esc(TK.pageURLShort()) + (S.live ? '<span id="lpst"></span>' : '') : 'Not set up yet',
    S.live ? '<button class="btn line sm" type="button" id="cp">' + icon('copy') + 'Copy link</button>' + btn('#tool=page', 'Edit') : btn('#tool=page', S.handle ? 'Preview &amp; publish' : 'Set it up', 'grad')));
  var mg = TK.get('margin'), items = mg && mg.items ? mg.items.filter(function (x) { return x.n && x.p; }) : [];
  if (items.length) { var li = items[items.length - 1]; W.push(row('menu', 'My menu', items.length + ' item' + (items.length === 1 ? '' : 's') + ' · latest: ' + esc(li.n) + ' £' + esc(li.p), btn('#tool=margin?m=menu', 'Edit prices'))); }
  if (b.wa) W.push(row('wa', 'My WhatsApp link', esc(b.waMsg ? '“' + (b.waMsg.length > 46 ? b.waMsg.slice(0, 44) + '…' : b.waMsg) + '”' : 'No message typed for them'), '<button class="btn line sm" type="button" id="cpw">' + icon('copy') + 'Copy link</button>' + btn('#tool=wa', 'Edit')));
  var qs = (TK.get('qr') || {}).saved || [];
  if (qs.length) W.push(row('qr', 'My QR codes', qs.slice(0, 3).map(function (x) { return esc(x.name); }).join(' · ') + (qs.length > 3 ? ' and ' + (qs.length - 3) + ' more' : ''), btn('#tool=qr?saved=1', 'Open')));
  var ideas = TK.get('ideas') || [];
  if (ideas.length) W.push(row('idea', 'My saved ideas', ideas.slice(0, 3).map(function (x) { return esc(x.t); }).join(' · '), btn('#tool=names', 'View')));
  var bd = TK.get('brief');
  if (bd && bd.draft && !bd.sent) W.push(row('pen', 'My designer brief', 'Draft' + (bd.draft.nm ? ' for ' + esc(bd.draft.nm) : '') + ', not sent yet', btn('#tool=brief', 'Carry on')));
  if (lq) W.push(row('chart', 'My check-up', 'Score ' + lq.score + '/100', btn('#check?r=1', 'See results')));
  var t = TK.render('<div class="wrap c dash"><span class="eyebrow">' + esc(b.biz || 'Your toolkit') + '</span><h1>Hi ' + esc(first) + '.</h1>'
    + (S.announce ? '<div class="msg info" style="width:min(560px,100%);margin:16px auto 0">' + esc(S.announce) + '</div>' : '')
    + TK.downNote()
    + '<div class="mywork"><h2>Your work</h2>' + W.join('') + '</div>'
    + (p.pct < 100 ? '<a class="setup1" href="#tool=profile"><b>Business details ' + p.pct + '% done</b><span>Add ' + esc(p.miss.slice(0, 2).join(' and ').toLowerCase()) + ' so the tools fill themselves in</span><i class="bar"><i style="width:' + p.pct + '%"></i></i></a>' : '<p class="fine" style="margin-top:14px"><a href="#tool=profile">Edit my business details</a></p>')
    + '<h2 class="alltools">All tools</h2>' + groupsHTML(true)
    + '<div class="tgroups"><div class="tgroup"><h3>Business check-up</h3><p>' + (lq ? 'Last score: ' + lq.score + '/100.' : 'See what\'s stopping customers finding you.') + '</p><div class="tiles"><a class="tile m" href="#check" data-tool="check"><span class="ic">' + icon('chart') + '</span><b>' + (lq ? 'Take it again' : 'Business check-up') + '</b><span>12 quick questions, a score and your biggest win.</span><em class="op">Start the check-up' + TK.ARW + '</em></a></div></div></div>'
    + '<div style="width:min(620px,100%);margin:clamp(40px,6vw,64px) auto 0">' + TK.pro('', 'Rather we did some of it?', 'We\'re a Luton studio and happy to help with websites, apps, print or marketing.', 'Ask us a question', 'Hi SMR! I\'m using the SMR Toolkit and I\'d like a hand with something.') + '</div>'
    + '</div>');
  var cp = $('#cp', t); if (cp) cp.onclick = function () { TK.copy(TK.pageURL(), 'Link copied'); };
  var cpw = $('#cpw', t); if (cpw) cpw.onclick = function () { TK.copy('https://wa.me/' + TK.waNum(b.wa) + (b.waMsg ? '?text=' + encodeURIComponent(b.waMsg) : ''), 'WhatsApp link copied'); };
  if (S.live && TK.stats) TK.stats().then(function (st) {
    var sp = $('#lpst', t); if (!sp || st.preview) return;
    var taps = Object.keys(st.taps || {}).reduce(function (a, k) { return a + (+st.taps[k] || 0); }, 0);
    sp.textContent = ' · ' + st.week + ' visit' + (st.week === 1 ? '' : 's') + ' this week' + (typeof st.taps === 'object' ? ' · ' + taps + ' button tap' + (taps === 1 ? '' : 's') + ' in 30 days' : '');
  }).catch(function () {});
}

/* ---------- account ---------- */
function account() {
  var u = TK.S.user;
  var t = TK.render(TK.toolHead('Your account', 'Account', esc(u.email))
    + '<div class="tbody stack">'
    + '<div class="box stack"><h3>Your details</h3><div class="fld"><label for="n">Your name</label><input id="n" value="' + esc(u.name) + '" maxlength="60"></div>'
    + '<label class="chk"><input type="checkbox" id="tips"' + (u.tips ? ' checked' : '') + '> Send me the odd tip and offer by email</label><div class="msg" id="m1"></div><button class="btn ink" id="s1" style="justify-self:center">Save</button></div>'
    + '<div class="box stack"><h3>Change password</h3>' + pwField('p0', 'Current password', 'current-password') + pwField('p1', 'New password', 'new-password') + '<div class="msg" id="m2"></div><button class="btn line" id="s2" style="justify-self:center">Change password</button></div>'
    + '<div class="box stack" style="text-align:center"><a class="btn line" href="#tool=profile">Edit business details</a><button class="btn line" id="out">Log out</button></div>'
    + '<details class="more"><summary>Delete my account</summary><div class="in"><p class="sub" style="margin:0">This removes your account, business details, logo and SMR Link page straight away. It can\'t be undone, and your page link will stop working.</p>' + pwField('p2', 'Type your password to confirm', 'current-password') + '<div class="msg" id="m3"></div><button class="btn line" id="del" style="justify-self:center;color:#ff8e8e">Delete everything</button></div></details>'
    + '</div>');
  $('#s1', t).onclick = function () { var b = this, m = $('#m1', t); busy(b, true); TK.api('account', { name: $('#n', t).value, tips: $('#tips', t).checked }).then(function (j) { busy(b, false); TK.setMe(j); m.className = 'msg ok'; m.textContent = 'Saved.'; }).catch(function (e) { busy(b, false); m.className = 'msg bad'; m.textContent = TK.err(e); }); };
  $('#s2', t).onclick = function () { var b = this, m = $('#m2', t); busy(b, true); TK.api('account', { pass: $('#p0', t).value, newpass: $('#p1', t).value }).then(function (j) { busy(b, false); TK.setMe(j); m.className = 'msg ok'; m.textContent = 'Password changed.'; $('#p0', t).value = $('#p1', t).value = ''; }).catch(function (e) { busy(b, false); m.className = 'msg bad'; m.textContent = TK.err(e); }); };
  $('#out', t).onclick = function () { TK.api('logout', {}).then(function () { TK.setMe({ user: null }); TK.ST = {}; location.hash = '#'; TK.toast('Logged out'); }); };
  $('#del', t).onclick = function () { var b = this, m = $('#m3', t); busy(b, true); TK.api('delete', { pass: $('#p2', t).value }).then(function () { TK.setMe({ user: null }); TK.ls('lastquiz', null); location.hash = '#'; TK.toast('Your account has been deleted'); }).catch(function (e) { busy(b, false); m.className = 'msg bad'; m.textContent = TK.err(e); }); };
}

/* ---------- privacy ---------- */
/* shown when SMR has taken their SMR Link down (dashboard + link page tool) */
TK.downNote = function () {
  var d = TK.S.down; if (!d) return '';
  return '<div class="msg bad" style="width:min(560px,100%);margin:20px auto 0;text-align:left">Your SMR Link has been taken down by SMR, so visitors can\'t see it right now.' + (d.why ? '<br><span style="font-weight:500">Reason: ' + esc(d.why) + '</span>' : '') + '<br><button class="btn line sm" type="button" data-chat="Hi SMR, my SMR Link was taken down. Can we sort it out?" style="margin-top:10px">Ask us a question</button></div>';
};
function terms() {
  TK.render(TK.toolHead('Plain English', 'Terms of use', 'The short rules for using SMR Toolkit and SMR Link.')
    + '<div class="prose">'
    + '<h2>Who runs it</h2><p>SMR Toolkit and SMR Link are run by SMR Digital (SMR Studios), Luton. Questions: ask us in the chat, or email ' + TK.EMAIL + '.</p>'
    + '<h2>A free service, as it is</h2><p>The toolkit is free. We work hard to keep it running and accurate, but we provide it as it is, without promises that it will always be available or error-free. We may change, pause or stop any tool, or the whole toolkit, at any time.</p>'
    + '<h2>Your page, your responsibility</h2><p>You\'re responsible for everything you put on your SMR Link and in your account: your business details, logo, links and wording. Only add things you have the right to use.</p>'
    + '<h2>Not allowed</h2><ul><li>Scams, phishing, fake businesses or pretending to be someone else.</li><li>Anything illegal, or links to illegal goods or services.</li><li>Hateful, threatening, sexual or adult content.</li><li>Misleading claims, fake offers or fake reviews.</li><li>Other people\'s trademarks, logos or photos without permission.</li><li>Links to malware, or anything that harms people\'s phones or computers.</li></ul>'
    + '<h2>What we can do</h2><p>If a page or account breaks these rules, or we get a report we need to look into, we can take the page down, pause the account or delete it. Where it makes sense we\'ll tell you why. Anyone can report a page using the "Report this page" link at the bottom of every SMR Link.</p>'
    + '<h2>Guidance, not advice</h2><p>Calculators, check-ups, templates and tips are general guidance to help you. They aren\'t legal, tax or financial advice. Check anything important with a qualified adviser.</p>'
    + '<h2>Your data</h2><p>How we use your details is in our <a href="#privacy">privacy notice</a>. You can delete your account any time in Account.</p>'
    + '<h2>Changes</h2><p>We may update these terms. If it\'s a big change, we\'ll let you know in the toolkit.</p>'
    + '<p style="margin-top:22px">Last updated 29 November 2026.</p>'
    + '</div>');
}
function privacy() {
  TK.render(TK.toolHead('Plain English', 'Privacy', 'What we keep, why, and how to delete it.')
    + '<div class="prose">'
    + '<h2>Who we are</h2><p>SMR Toolkit is run by SMR Digital (SMR Studios), Luton. Questions: ask us in the chat, or email ' + TK.EMAIL + '.</p>'
    + '<h2>What we keep</h2><ul><li>Your name, email and password (the password is scrambled so nobody, including us, can read it).</li><li>The business details and logo you add, and the work you save in the tools (your menu and prices, saved QR codes, kept name ideas, an unsent designer brief and your check-up result), so it\'s there on any device you log in on. Wi-Fi passwords you put in a QR code stay on your own device and are never sent to us.</li><li>Simple counts of which tools get used.</li><li>Messages you send us in the chat, with the name and any email or number you leave, so we can reply.</li><li>For your SMR Link page: daily totals of visits and button taps, and roughly where visitors came from (for example Instagram or a QR code). We don\'t keep anything about who the visitors are, and we don\'t set cookies for them.</li></ul>'
    + '<p>The Wi-Fi password in the QR tool is never sent to us. It stays on your phone.</p>'
    + '<h2>Why</h2><ul><li>To run your toolkit and your link page.</li><li>To get in touch about your account, or once to say hello and ask if you need a hand.</li><li>To send tips and offers, only if you ticked the box. Untick it any time in Account.</li></ul>'
    + '<h2>What\'s public</h2><p>Only your link page, and only once you switch it on. Everything else is private to you.</p>'
    + '<h2>What we never do</h2><p>We never sell or share your details, and there are no outside ads or trackers in the toolkit.</p>'
    + '<h2>Deleting</h2><p>Delete your account any time in Account → Delete my account. Everything goes straight away, including your chat. To have a chat deleted without an account, ask us in the chat or email ' + TK.EMAIL + '.</p>'
    + '</div>');
}

/* ---------- business profile ---------- */
var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function hrsDefault() { return DAYS.map(function () { return { c: false, o: '09:00', e: '17:00' }; }); }
TK.hoursText = function (g) {
  var line = function (d) { return d.c ? 'Closed' : (d.o || '?') + ' – ' + (d.e || '?'); }, out = [], i = 0;
  while (i < 7) { var j = i; while (j + 1 < 7 && line(g[j + 1]) === line(g[i])) j++; out.push((i === j ? DAYS[i] : DAYS[i] + '–' + DAYS[j]) + '  ' + line(g[i])); i = j + 1; }
  if (out.length === 1) out = ['Every day  ' + line(g[0])];
  return out.join('\n');
};
function profile(q) {
  var back = TK._f && TK.prev === TK._f ? TK._f : '';   // came here from a tool to add something: go straight back to it after saving
  var b = TK.S.biz, g, touched = !!b.hrsj;
  try { g = JSON.parse(b.hrsj || 'null'); } catch (e) {} if (!g || g.length !== 7) g = hrsDefault();
  var f = function (id, label, val, o) {
    o = o || {};
    return '<div class="fld"><label for="' + id + '">' + label + (o.opt ? ' <span class="opt">(optional)</span>' : '') + '</label>'
      + (o.pre ? '<div class="pre" style="--pl:' + (o.pl || 46) + 'px"><span>' + o.pre + '</span>' : '')
      + (o.area ? '<textarea id="' + id + '" maxlength="' + (o.max || 200) + '" rows="2" style="min-height:70px">' + esc(val) + '</textarea>' : '<input id="' + id + '" value="' + esc(val) + '" maxlength="' + (o.max || 200) + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.im ? ' inputmode="' + o.im + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.ac ? ' autocomplete="' + o.ac + '"' : '') + '>')
      + (o.pre ? '</div>' : '') + (o.help ? '<span class="help">' + o.help + '</span>' : '') + '</div>';
  };
  var t = TK.render(TK.toolHead(q && q.first ? 'Step 2 of 3' : 'Your business', q && q.first ? 'Add your business once' : 'Business details', 'Every tool fills itself in from these. Only add what you have: you can come back any time.')
    + '<div class="tbody stack">'
    + '<div class="box stack"><h3>The basics</h3>'
    + '<div class="logo-pick"><label class="lg" for="lgf" id="lgp">' + (TK.S.logo ? '<img src="' + esc(TK.S.logo) + '" alt="Your logo">' : icon('img')) + '</label><input type="file" id="lgf" accept="image/png,image/jpeg,image/webp" hidden><div><label class="lnk" for="lgf">' + (TK.S.logo ? 'Change logo' : 'Add your logo') + '</label>' + (TK.S.logo ? ' · <button class="lnk" id="lgx" type="button">Remove</button>' : '') + '</div><span class="help" style="color:var(--dim);font-size:.8125rem">A square logo with a see-through or plain background looks best.</span><p class="lgnote" id="lgn" hidden>Want it sharper? We can redraw your logo as a clean, print-ready file. <a href="#tool=brief?kind=refresh">Tell us about it</a></p></div>'
    + f('biz', 'Business name', b.biz, { max: 80, ac: 'organization' })
    + '<div class="fld"><label for="type">What kind of business?</label><select id="type"><option value="">Pick one</option>' + TYPES.map(function (x) { return '<option' + (b.type === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>'
    + f('about', 'One line about you', b.about, { max: 160, ph: 'e.g. Smash burgers & wings, open late', opt: 1 })
    + '</div>'
    + '<div class="box stack"><h3>How customers reach you</h3>'
    + f('wa', 'WhatsApp number', b.wa, { type: 'tel', im: 'tel', ph: '07…', help: 'The number customers message. We never message it.' })
    + f('phone', 'Phone number for calls', b.phone, { type: 'tel', im: 'tel', opt: 1, help: 'Leave empty if it\'s the same as WhatsApp and you don\'t want a Call button.' })
    + f('email', 'Business email', b.email, { type: 'email', im: 'email', opt: 1 })
    + '<div class="row2">' + f('address', 'Address', b.address, { opt: 1, ac: 'street-address' }) + f('postcode', 'Postcode', b.postcode, { max: 12, opt: 1, ac: 'postal-code' }) + '</div>'
    + '</div>'
    + '<div class="box stack"><h3>Opening hours<small>Shown on your SMR Link once you change them. Tap Closed for days you\'re shut.</small></h3><div class="hrs" id="hrs"></div><label class="chk"><input type="checkbox" id="nohrs"' + (b.hrsj === 'none' ? ' checked' : '') + '> Don\'t show opening hours</label></div>'
    + '<div class="box stack"><h3>Your links<small>Paste whatever you have. Buttons only show for the ones you fill in.</small></h3>'
    + f('order', 'Order online', b.order, { type: 'url', im: 'url', ph: 'https://', opt: 1 })
    + f('menu', 'Menu or price list', b.menu, { type: 'url', im: 'url', ph: 'https://', opt: 1 })
    + f('booking', 'Bookings', b.booking, { type: 'url', im: 'url', ph: 'https://', opt: 1, help: 'Fresha, Booksy, a form, anything.' })
    + f('website', 'Website', b.website, { type: 'url', im: 'url', ph: 'https://', opt: 1 })
    + f('review', 'Google review link', b.review, { type: 'url', im: 'url', ph: 'https://g.page/r/…', opt: 1, help: '<a href="#tool=reviews" style="color:var(--mut)">How to find your review link</a>' })
    + f('maps', 'Google Maps link', b.maps, { type: 'url', im: 'url', ph: 'https://maps.app.goo.gl/…', opt: 1, help: 'Leave empty and we\'ll use your address.' })
    + '</div>'
    + '<div class="box stack"><h3>Social media</h3>'
    + f('instagram', 'Instagram', b.instagram, { pre: '@', pl: 34, opt: 1, ph: 'yourname' })
    + f('tiktok', 'TikTok', b.tiktok, { pre: '@', pl: 34, opt: 1, ph: 'yourname' })
    + f('facebook', 'Facebook page link', b.facebook, { type: 'url', im: 'url', ph: 'https://facebook.com/…', opt: 1 })
    + '</div>'
    + '<div class="msg bad" id="m" role="alert"></div>'
    + '<div class="savebar"><button class="btn ink" id="sv">Save details</button></div>'
    + '</div>');
  var hb = $('#hrs', t);
  function drawH() {
    hb.innerHTML = g.map(function (d, i) { return '<div class="hrow' + (d.c ? ' cl' : '') + '"><b>' + DAYS[i] + '</b><div class="tm"><input type="time" data-i="' + i + '" data-k="o" value="' + d.o + '" aria-label="' + DAYS[i] + ' opens"><span>–</span><input type="time" data-i="' + i + '" data-k="e" value="' + d.e + '" aria-label="' + DAYS[i] + ' closes"></div><button class="chip" type="button" data-c="' + i + '" aria-pressed="' + d.c + '">Closed</button></div>'; }).join('')
      + '<button class="lnk" type="button" id="cpd" style="justify-self:center;margin-top:6px">Copy Monday to every day</button>';
  }
  drawH();
  hb.addEventListener('change', function (e) { touched = true; var i = e.target.getAttribute('data-i'); if (i != null) g[i][e.target.getAttribute('data-k')] = e.target.value; });
  hb.addEventListener('click', function (e) {
    if (e.target.closest('[data-c],#cpd')) touched = true;
    var c = e.target.closest('[data-c]'); if (c) { var i = +c.getAttribute('data-c'); g[i].c = !g[i].c; drawH(); }
    if (e.target.id === 'cpd') { g = g.map(function () { return Object.assign({}, g[0]); }); drawH(); TK.toast('Done'); }
  });
  var lgf = $('#lgf', t), chk = TK.ls('logochk');
  if (chk && chk.need && TK.S.logo && chk.k === TK.S.logo.slice(-48)) $('#lgn', t).hidden = false;
  lgf.onchange = function () {
    var file = lgf.files[0]; if (!file) return;
    var ou = URL.createObjectURL(file), info = null;
    TK.logoInfo(ou, { type: file.type }).then(function (i) { info = i; URL.revokeObjectURL(ou); });
    TK.squareImage(file, 600).then(function (data) {
      $('#lgp', t).innerHTML = '<img src="' + data + '" alt="">';
      return TK.api('logo_up', { data: data });
    }).then(function (j) {
      TK.setMe(j); TK.toast('Logo saved');
      setTimeout(function () { TK.ls('logochk', { k: (TK.S.logo || '').slice(-48), need: !!(info && info.need) }); $('#lgn', t).hidden = !(info && info.need); }, 300);
    }).catch(function (e) { TK.toast(TK.err(e)); });
  };
  var lgx = $('#lgx', t); if (lgx) lgx.onclick = function () { TK.api('logo_up', { data: '' }).then(function (j) { TK.setMe(j); profile(q); TK.toast('Logo removed'); }); };
  $('#sv', t).onclick = function () {
    var btn = this, m = $('#m', t), v = function (id) { return $('#' + id, t).value.trim(); };
    m.textContent = '';
    if (!v('biz')) { m.textContent = 'Add your business name.'; $('#biz', t).focus(); return; }
    if (v('wa') && !TK.validMobile(v('wa'))) { m.textContent = 'That WhatsApp number doesn\'t look right. Use a mobile, e.g. 07700 900123.'; $('#wa', t).focus(); return; }
    var no = $('#nohrs', t).checked;
    var patch = { biz: v('biz'), type: $('#type', t).value, about: v('about'), wa: v('wa'), phone: v('phone'), email: v('email'), address: v('address'), postcode: v('postcode').toUpperCase(),
      order: v('order'), menu: v('menu'), booking: v('booking'), website: v('website'), review: v('review'), maps: v('maps'), instagram: v('instagram').replace(/^@/, ''), tiktok: v('tiktok').replace(/^@/, ''), facebook: v('facebook'),
      hrsj: no ? 'none' : touched ? JSON.stringify(g) : '', hours: no || !touched ? '' : TK.hoursText(g) };
    busy(btn, true, 'Saving…');
    TK.save(patch).then(function () {
      busy(btn, false); TK.toast('Saved');
      if (q && q.first) location.hash = '#tool=page?first=1'; else if (back) { if (TK.prev === back) history.back(); else location.hash = back; } else location.hash = '#';
    }).catch(function (e) { busy(btn, false); m.textContent = TK.err(e); });
  };
}
/* square, padded logo on a transparent background (PNG keeps transparency; ≤ max px) */
TK.squareImage = function (file, max) {
  return new Promise(function (res, rej) {
    if (!/^image\//.test(file.type)) return rej({ error: 'Pick a picture (PNG, JPG or WebP).' });
    var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(max, Math.max(w, h)), k = s / Math.max(w, h) * 0.9;
      var c = document.createElement('canvas'); c.width = c.height = s;
      var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
      x.drawImage(img, (s - w * k) / 2, (s - h * k) / 2, w * k, h * k);
      URL.revokeObjectURL(u);
      var d = c.toDataURL('image/png');
      if (d.length > 560000) d = c.toDataURL('image/webp', 0.9);
      if (d.indexOf('data:image/webp') !== 0 && d.length > 560000) { var c2 = document.createElement('canvas'); c2.width = c2.height = 400; c2.getContext('2d').drawImage(c, 0, 0, 400, 400); d = c2.toDataURL('image/png'); }
      res(d);
    };
    img.onerror = function () { URL.revokeObjectURL(u); rej({ error: 'That picture couldn\'t be opened.' }); };
    img.src = u;
  });
};

/* ---------- logo check (size, background, sharpness) + its main colour ---------- */
TK.logoInfo = function (src, meta) {
  meta = meta || {};
  return new Promise(function (res) {
    if (!src) return res(null);
    var img = new Image();
    img.onload = function () {
      try {
        var W = img.naturalWidth, H = img.naturalHeight, k = Math.min(1, 160 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
        var d = x.getImageData(0, 0, w, h).data, n = w * h, clear = 0, op = 0, lsum = 0, bins = {};
        for (var i = 0; i < d.length; i += 4) {
          var a = d[i + 3]; if (a < 200) { clear++; continue; }
          var r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, sat = mx ? (mx - mn) / mx : 0;
          op++; lsum += l;
          if (l > .9 || l < .1 || sat < .28) continue;
          var key = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5), e = bins[key] || (bins[key] = { n: 0, r: 0, g: 0, b: 0 }); e.n++; e.r += r; e.g += g; e.b += b;
        }
        var best = null; Object.keys(bins).forEach(function (kk) { if (!best || bins[kk].n > best.n) best = bins[kk]; });
        var hex = function (e) { return '#' + [e.r, e.g, e.b].map(function (v) { return ('0' + Math.round(v / e.n).toString(16)).slice(-2); }).join(''); };
        var col = best && best.n > op * .04 ? hex(best) : '';
        var transparent = clear > n * .03;
        // corner colour = the background when it isn't see-through
        var cn = x.getImageData(1, 1, 1, 1).data, bgL = (Math.max(cn[0], cn[1], cn[2]) + Math.min(cn[0], cn[1], cn[2])) / 510;
        // sharpness: how much detail there is at the logo's own size (Laplacian on a 256px copy)
        var S = Math.min(256, Math.max(W, H)), s2 = S / Math.max(W, H), sw = Math.max(3, Math.round(W * s2)), sh = Math.max(3, Math.round(H * s2));
        var c2 = document.createElement('canvas'); c2.width = sw; c2.height = sh; var x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, sw, sh); x2.drawImage(img, 0, 0, sw, sh);
        var g2 = x2.getImageData(0, 0, sw, sh).data, Y = new Float32Array(sw * sh); for (var j = 0; j < sw * sh; j++) Y[j] = .3 * g2[j * 4] + .59 * g2[j * 4 + 1] + .11 * g2[j * 4 + 2];
        var sum = 0, sq = 0, cnt = 0, edge = 0;
        for (var yy = 1; yy < sh - 1; yy++) for (var xx = 1; xx < sw - 1; xx++) { var q = yy * sw + xx, L = 4 * Y[q] - Y[q - 1] - Y[q + 1] - Y[q - sw] - Y[q + sw]; sum += L; sq += L * L; cnt++; if (Math.abs(L) > 40) edge++; }
        var vr = cnt ? sq / cnt - Math.pow(sum / cnt, 2) : 0, soft = cnt > 400 && vr < 25 && edge < cnt * .01;
        var jpg = /jpe?g/i.test(meta.type || '') || /^data:image\/jpe?g/i.test(src);
        var small = Math.max(W, H) < 300;
        res({ w: W, h: H, col: col, transparent: transparent, bgLight: !transparent && bgL > .75, bgDark: !transparent && bgL < .25, inkDark: op ? lsum / op < .4 : false,
          need: small || soft || (jpg && !transparent), small: small, soft: soft });
      } catch (e) { res(null); }
    };
    img.onerror = function () { res(null); };
    img.src = src;
  });
};
TK.logoTheme = function (i) { if (!i) return ''; if (i.transparent) return i.inkDark ? 'light' : 'dark'; if (i.bgLight) return 'light'; if (i.bgDark) return 'dark'; return ''; };

/* ---------- router ---------- */
function parse() {
  var h = location.hash.replace(/^#/, ''), q = {}, i = h.indexOf('?');
  if (i >= 0) { h.slice(i + 1).split('&').forEach(function (p) { var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '1'); }); h = h.slice(0, i); }
  return { h: h, q: q };
}
function route() {
  var r = parse(), h = r.h, S = TK.S;
  if (!S.ready) return;
  TK.prev = TK.cur; TK.cur = location.hash; TK._f = TK.from; TK.from = '';
  var dl = document.getElementById('dlg'); if (dl && dl.open) { try { dl.close(); } catch (e) { dl.removeAttribute('open'); } }
  if (h.indexOf('reset=') === 0) return reset(h.slice(6));
  if (h === 'check') return window.TKQuiz ? window.TKQuiz.start(r.q) : landing();
  if (h === 'privacy') return privacy();
  if (h === 'terms') return terms();
  if (h === 'chat') { if (S.user) dash(); else landing(); return; }   // chat.js opens the chat on #chat
  if (h === 'signup') return S.user ? (location.hash = '#') : signup(r.q);
  if (h === 'login') return S.user ? (location.hash = '#') : login(r.q);
  if (h === 'forgot') return forgot();
  if (h.indexOf('sign=') === 0) return window.ESign ? window.ESign.signer(h.slice(5)) : landing();   // e-signature link (no account needed)
  if (h === 'account') return S.user ? account() : login({});
  if (h.indexOf('tool=') === 0) {
    var id = h.slice(5), t = TK.tools[id];
    if (id === 'profile') return S.user ? profile(r.q) : login({ t: 'profile' });
    TK.from = location.hash;
    if (!t) return S.user ? dash() : landing();
    if (!S.user && !t.open) return signup({ t: id });
    TK.ev('tool', id);
    return t.render(r.q);
  }
  return S.user ? dash() : landing();
}
TK.route = route;
TK.reg = function (id, o) { TK.tools[id] = o; TK.order.push(id); };
window.addEventListener('hashchange', route);
TK.src = (function () { var m = /[?&](?:s|src|utm_source)=([a-z0-9_-]{1,30})/i.exec(location.search); return m ? m[1] : (document.referrer && document.referrer.indexOf(location.host) < 0 ? 'ref' : 'direct'); })();

document.addEventListener('DOMContentLoaded', function () {
  app.innerHTML = '<div class="skel"></div>';
  TK.api('me').catch(function (e) { if (e && e.nojson || e instanceof TypeError) { TK.S.mock = true; return TK.api('me'); } throw e; })
    .catch(function () { TK.S.mock = true; return TK.api('me'); })
    .then(function (j) { TK.setMe(j); return TK.storeLoad(); }).then(function () { TK.S.ready = true; drawAcct(); route(); });
});
})();

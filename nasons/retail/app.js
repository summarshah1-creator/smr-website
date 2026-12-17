/* Nasons Farm Fresh · retail app (demo). Vanilla JS, hash router, no build step.
   Every price comes from data.js (DEMO PRICES). User text is never put into innerHTML;
   only our own SVG strings from ill.js are. */
(function () {
  'use strict';
  const NF = window.NF, NFI = window.NFI;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  /* ---------- tiny DOM builder ---------- */
  function h(tag, a, ...kids) {
    const el = document.createElement(tag);
    if (a) for (const k in a) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;          // only for our own SVG strings
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style') el.style.cssText = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(9)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }
  const svg = (s, cls) => h('span', { class: cls || 'ic', html: s, 'aria-hidden': 'true' });
  const IC = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6L2.5 9.3l6.6-.8z"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10l1.5-5h13L20 10M4 10v9h16v-9M4 10h16M9 19v-5h6v5"/></svg>',
    cook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0zM8 7c0-1 1-1.5 1-3M12 7c0-1 1-1.5 1-3M16 7c0-1 1-1.5 1-3"/></svg>',
    offers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
    basket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.3 11.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    stamp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c2 0 3.5 1.6 3.5 3.6 0 1.6-1 2.6-1.6 3.9h4.6c1 0 1.5.6 1.5 1.5V14H4v-2c0-.9.5-1.5 1.5-1.5h4.6C9.5 9.2 8.5 8.2 8.5 6.6 8.5 4.6 10 3 12 3zM4 16h16v2.5H4z"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>'
  };

  /* ---------- state ---------- */
  const KEY = 'nf_r';
  const DEF = () => ({ lang: 'en', dial: '', mode: 'collect', basket: [], orders: [], stamps: 2, user: null, a11y: { fs: 1, hc: false, dys: false, simple: false, rm: false }, ram: false, subst: 'similar', marFlav: '', reward: '', chat: [], pc: '', prefs: {}, notify: [], remind: { basket: true, stock: true, offers: false }, rescueSeen: 0, chatAt: 0,
    orders: [{ n: 4171, demo: true, at: Date.now() - 6 * 864e5, mode: 'collect', day: 'Last Thu', slot: '17:00', name: 'Aisha', code: 'NF-7Q2K', pay: 'apple', stamp: true, total: 26.45,
      lines: [{ id: 'whole-chicken', qty: 2, o: { size: '1.3', cut: 'curry', skin: 'off', piece: 'small', split: 1 } }, { id: 'breast', qty: 1, o: { w: 1 } }, { id: 'naan', qty: 2, o: {} }] }] });
  let S;
  try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEF(); }
  /* switched-off products (NF.OFF, e.g. fresh lamb) never stay in a basket; old orders keep them for the record */
  try { S.basket = (S.basket || []).filter((l) => !(NF.isOff && NF.isOff(l.id)) && NF.PRODUCTS.some((p) => p.id === l.id)); S.orders = (S.orders || []).filter((o) => o && Array.isArray(o.lines)); } catch (e) {}
  // never change the basket silently: anything we can't sell any more is listed in S.gone and shown in the basket
  if (Array.isArray(S.basket)) {
    const keep = [];
    S.basket.forEach((l) => { const p = l && NF.PRODUCTS.find((x) => x.id === l.id); if (p) keep.push(l); else if (l) (S.gone = S.gone || []).push(l.name || l.id); });
    S.basket = keep;
  } else S.basket = [];
  S.a11y = Object.assign(DEF().a11y, S.a11y || {}); S.prefs = S.prefs || {}; S.notify = S.notify || []; S.remind = Object.assign(DEF().remind, S.remind || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  /* ---------- languages ---------- */
  // Muslim communities first, then the other big Luton languages (2021 census). ready = file in i18n/.
  let LANGS = [
    { c: 'en', n: 'English', e: 'English', f: 'gb', g: 1 },
    { c: 'ur', n: 'اردو', e: 'Urdu', f: 'pk', rtl: 1, nast: 1, g: 1 },
    { c: 'pot', n: 'پوٹھواری', e: 'Pothwari (Pahari)', f: 'pk', rtl: 1, nast: 1, g: 1 },
    { c: 'bn', n: 'বাংলা', e: 'Bengali', f: 'bd', g: 1 },
    { c: 'syl', n: 'সিলটি', e: 'Sylheti', f: 'bd', g: 1 },
    { c: 'pa-PK', n: 'پنجابی', e: 'Punjabi (Pakistan)', f: 'pk', rtl: 1, nast: 1, g: 1 },
    { c: 'ar', n: 'العربية', e: 'Arabic', f: 'sa', rtl: 1, g: 1, dial: [['lev', 'شامي', 'Levantine', 'lb'], ['egy', 'مصري', 'Egyptian', 'eg'], ['gulf', 'خليجي', 'Gulf', 'sa'], ['mag', 'مغاربي', 'Maghrebi (Darija)', 'ma']] },
    { c: 'so', n: 'Soomaali', e: 'Somali', f: 'so', g: 1 },
    { c: 'ps', n: 'پښتو', e: 'Pashto', f: 'af', rtl: 1, g: 1 },
    { c: 'fa', n: 'فارسی / دری', e: 'Farsi / Dari', f: 'ir', rtl: 1, g: 1, note: 'ax.dari' },
    { c: 'tr', n: 'Türkçe', e: 'Turkish', f: 'tr', g: 1 },
    { c: 'ku', n: 'Kurdî', e: 'Kurdish', f: '', g: 1 },
    { c: 'sd', n: 'سنڌي', e: 'Sindhi', f: 'pk', rtl: 1, g: 1 },
    { c: 'sq', n: 'Shqip', e: 'Albanian', f: 'al', g: 1 },
    { c: 'pl', n: 'Polski', e: 'Polish', f: 'pl', g: 2 },
    { c: 'ro', n: 'Română', e: 'Romanian', f: 'ro', g: 2 },
    { c: 'gu', n: 'ગુજરાતી', e: 'Gujarati', f: 'in', g: 2 },
    { c: 'pa-IN', n: 'ਪੰਜਾਬੀ', e: 'Punjabi (India)', f: 'in', g: 2 },
    { c: 'ta', n: 'தமிழ்', e: 'Tamil', f: 'in', g: 2 },
    { c: 'it', n: 'Italiano', e: 'Italian', f: 'it', g: 2 },
    { c: 'lt', n: 'Lietuvių', e: 'Lithuanian', f: 'lt', g: 2 },
    { c: 'hi', n: 'हिन्दी', e: 'Hindi', f: 'in', g: 2 },
    { c: 'te', n: 'తెలుగు', e: 'Telugu', f: 'in', g: 2 },
    { c: 'pt', n: 'Português', e: 'Portuguese', f: 'pt', g: 2 },
    { c: 'fr', n: 'Français', e: 'French', f: 'fr', g: 2 },
    { c: 'es', n: 'Español', e: 'Spanish', f: 'es', g: 2 }
  ];
  const LG = (c) => LANGS.find((l) => l.c === c) || LANGS[0];
  const DICT = { en: {} };
  function T(k, v) {
    let s = (DICT[S.lang] && DICT[S.lang][k]) || DICT.en[k] || k;
    if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
    return s;
  }
  const E = (k, en, v) => { let s = (DICT[S.lang] && DICT[S.lang][k]) || (DICT.en && DICT.en[k]) || en; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
  const nm = (o, f) => { f = f || 'en'; const l = S.lang; if (o[l + (f === 'en' ? '' : f)]) return o[l + (f === 'en' ? '' : f)]; if (l === 'ur' && f === 'en' && o.ur) return o.ur; return o[f]; };
  const N = (o) => { if (o._k && S.lang !== 'en' && DICT[S.lang] && DICT[S.lang][o._k]) return DICT[S.lang][o._k]; return (S.lang === 'ur' && o.ur) ? o.ur : o.en; };
  const SUB = (p) => (S.lang !== 'en' && DICT[S.lang] && DICT[S.lang]['prod.' + p.id + '.sub']) || (S.lang === 'ur' && p.subUr) || p.sub;
  const NAST = ['ur', 'pot', 'pa-PK'];
  async function loadLangList() {
    try {
      const r = await fetch('i18n/languages.json', { cache: 'no-cache' }); if (!r.ok) return;
      const list = await r.json(); const old = LANGS;
      LANGS = list.map((l) => ({ c: l.code, n: l.native, e: l.english, f: l.flag || '', rtl: l.dir === 'rtl', nast: NAST.includes(l.code), naskh: l.dir === 'rtl' && !NAST.includes(l.code), g: l.group ?? 1, file: l.file, dial: (old.find((o) => o.c === l.code) || {}).dial }))
        .sort((a, b) => (a.g === 0 ? -1 : b.g === 0 ? 1 : 0)).map((l) => Object.assign(l, { g: l.g === 0 ? 1 : l.g }));
      NFApp.LANGS = LANGS;
    } catch (e) {}
  }
  async function loadLang(c) {
    if (DICT[c] && Object.keys(DICT[c]).length) return true;
    const file = (LANGS.find((l) => l.c === c) || {}).file || (c + '.json');
    if (file === 'fa.json' && DICT.fa && Object.keys(DICT.fa).length) { DICT[c] = DICT.fa; return true; }
    try { const r = await fetch('i18n/' + file, { cache: 'no-cache' }); if (!r.ok) return false; DICT[c] = await r.json(); return true; } catch (e) { return false; }
  }
  function applyLang() {
    const L = LG(S.lang);
    document.documentElement.lang = S.lang === 'en' ? 'en-GB' : S.lang;
    document.documentElement.dir = L.rtl ? 'rtl' : 'ltr';
    document.documentElement.classList.toggle('nast', !!L.nast);
    document.documentElement.classList.toggle('naskh', !!L.naskh);
    $$('[data-t]').forEach((el) => { el.textContent = T(el.dataset.t); });
    const lb = $('#langBtn'); lb.textContent = '';
    lb.append(flagEl(L)); lb.setAttribute('aria-label', T('a11y.access') + ' · ' + L.e);
  }
  function flagEl(L, cls) {
    return L.f ? h('img', { class: cls || 'flag', src: 'flags/' + L.f + '.svg', alt: '', width: 28, height: 21 }) : svg(IC.globe, 'globe');
  }

  /* ---------- money & products ---------- */
  const money = (x) => '£' + (Math.round(x * 100) / 100).toFixed(2);
  const P = (id) => NF.PRODUCTS.find((p) => p.id === id) || (NF.PRODUCTS_OFF || []).find((p) => p.id === id);   // off products still name old orders
  const kgTxt = (w) => (w < 1 ? (w * 1000) + 'g' : (+w.toFixed(2)) + 'kg');
  function defOpts(p) {
    const o = {};
    if (p.sizesEach) o.size = p.sizesEach[Math.min(1, p.sizesEach.length - 1)].k;
    if (p.id === 'rice-5') o.size = '5';
    if (p.cuts && p.cuts.length) o.cut = p.cuts[0];
    if (p.unit === 'kg') o.w = p.weights ? (p.weights.includes(1) ? 1 : p.weights[0]) : 1;
    if (p.skin) o.skin = 'off';
    if (p.piece) o.piece = 'medium';
    if (p.trim) o.trim = 'trim';
    if (p.grade) o.grade = 'std';
    if (p.thick) o.thick = 'std';
    if (p.split) o.split = 1;
    return o;
  }
  function unitPrice(p, o) {
    o = o || defOpts(p);
    let base = p.price;
    if (p.sizesEach) { const s = p.sizesEach.find((x) => x.k === o.size) || p.sizesEach[0]; base = s.price; }
    const cut = o.cut && NF.CUTS[o.cut]; const ex = (cut && cut.extra) || 0;
    if (p.unit === 'kg') {
      let per = base + ex + ((o.trim && NF.TRIMS[o.trim].extra) || 0) + ((o.grade && NF.GRADES[o.grade].extra) || 0);
      return per * (o.w || 1);
    }
    return base + ex;
  }
  const lineTotal = (l) => unitPrice(P(l.id), l.o) * l.qty;
  function priceLabel(p) {
    if (p.unit === 'kg') return { p: money(p.price), u: T('gen.perkg') };
    if (p.sizesEach) return { p: T('gen.from') + ' ' + money(Math.min(...p.sizesEach.map((s) => s.price))), u: '' };
    if (p.unit === 'each') return { p: money(p.price), u: T('gen.each') };
    return { p: money(p.price), u: p.packOf ? T('gen.packOf', { n: p.packOf }) : '' };
  }
  function describe(p, o) {
    const b = [];
    if (o.size && p.sizesEach) { const s = p.sizesEach.find((x) => x.k === o.size); if (s) b.push(s.en); }
    if (o.cut) { const c = (p.cutLabels && p.cutLabels[o.cut]) || NF.CUTS[o.cut]; b.push(N(c)); }
    if (p.unit === 'kg' && o.w) b.push(kgTxt(o.w));
    if (o.skin) b.push(T('skin.' + o.skin));
    if (o.piece) b.push(N(NF.SIZES[o.piece]) + ' ' + T('p.piece').toLowerCase());
    if (o.trim && o.trim !== 'trim') b.push(N(NF.TRIMS[o.trim]));
    if (o.grade && o.grade !== 'std') b.push(N(NF.GRADES[o.grade]));
    if (o.thick && o.thick !== 'std') b.push(T('thick.' + o.thick));
    if (o.split > 1) b.push(T('split.n', { n: o.split }));
    return b.join(' · ');
  }
  function pimg(p, big) {
    if (p.img && !p.noPhoto) {
      const im = h('img', { src: 'img/' + p.img + '.webp', alt: '', loading: big ? 'eager' : 'lazy', decoding: 'async', class: 'imgfade' });
      im.addEventListener('load', () => im.classList.add('ld')); if (im.complete && im.naturalWidth) im.classList.add('ld');
      im.addEventListener('error', () => { const f = NFI.ILL[p.ill] || NFI.ILL.cubes; im.replaceWith(h('span', { html: f(p.illCol, p.illTxt), 'aria-hidden': 'true', style: 'display:contents' })); });
      return im;
    }
    const f = NFI.ILL[p.ill] || NFI.ILL.cubes;
    const s = h('span', { html: f(p.illCol, p.illTxt), 'aria-hidden': 'true', style: 'display:contents' });
    if (big) { const el = s.querySelector('svg'); if (el) el.classList.add('ill'); }
    return s;
  }

  /* ---------- basket ---------- */
  const keyOf = (id, o) => id + '|' + JSON.stringify(o || {});
  const prefOpts = (p) => Object.assign(defOpts(p), S.prefs[p.id] || {});
  function addLine(id, qty, o, opts) {
    const p = P(id); if (!p) return;
    o = Object.assign(defOpts(p), o || {});
    const k = keyOf(id, o);
    if (p.cuts && p.cuts.length || p.unit === 'kg') { const pr = Object.assign({}, o); delete pr.note; S.prefs[id] = pr; }
    if (opts && opts.chat) S.chatAt = Date.now();
    const ex = S.basket.find((l) => l.key === k);
    if (ex) ex.qty += qty || 1; else S.basket.push({ key: k, id, qty: qty || 1, o, pp: unitPrice(p, o) });
    save(); badge(true);
    if (!(opts && opts.quiet)) toast(T('gen.added') + ' · ' + N(p), () => { const l = S.basket.find((x) => x.key === k); if (l) { l.qty -= qty || 1; if (l.qty <= 0) S.basket = S.basket.filter((x) => x !== l); save(); badge(); rerender(); } });
  }
  const count = () => S.basket.reduce((a, l) => a + l.qty, 0);
  const subtotal = () => S.basket.reduce((a, l) => a + lineTotal(l), 0);
  function bundleSaving() {
    let s = 0; const hit = [];
    for (const b of NF.BUNDLES) if (b.items.every(([id]) => S.basket.some((l) => l.id === id))) { s += b.save; hit.push(b); }
    for (const b of NF.IFTAR) if (!hit.length && b.items.every(([id]) => S.basket.some((l) => l.id === id))) { const sv = Math.max(0, bundleFull(b) - b.price); if (sv > s) { s = sv; hit.push(b); } }
    return { s, hit };
  }
  function totals() {
    const sub = subtotal(), bs = bundleSaving().s;
    const del = S.mode === 'delivery' && sub > 0 ? (sub >= NF.SHOP.freeDeliveryOver ? 0 : curFee()) : 0;
    const rw = myReward(); const rew = rw && sub >= (rw.min || 0) ? Math.min(rw.amt, sub) : 0;
    return { sub, bs, del, rew, total: Math.max(0, sub - bs - rew + del) };
  }
  function badge(bump) {
    const n = count();
    $$('.cnt').forEach((b) => { b.textContent = n; b.hidden = !n; if (bump && n) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
    const d = $('#dBadge'); d.textContent = n; d.hidden = !n; if (bump && n) { d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); }
    $$('.ctl').forEach((w) => w._draw && w._draw(false));
    mini();
  }
  function fly(fromEl, p) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || S.a11y.rm || !fromEl) return;
    const target = innerWidth >= 960 ? $('#dBasket') : $('.tabs a[data-r="basket"]');
    if (!target) return;
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    const f = h('div', { class: 'flyer' }, pimg(p));
    f.style.left = (a.left + a.width / 2 - 32) + 'px'; f.style.top = (a.top + a.height / 2 - 32) + 'px';
    document.body.append(f);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    f.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .5 - 80}px) scale(.8)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.3)`, opacity: .2 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => f.remove();
  }

  /* ---------- fuzzy matching (typos, Roman Urdu, scripts) ---------- */
  const fold = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/(.)\1{2,}/g, '$1$1').trim();
  const KB = 'qwertyuiop|asdfghjkl|zxcvbnm'.split('|');
  const near = (a, b) => { for (let r = 0; r < 3; r++) { const i = KB[r].indexOf(a); if (i < 0) continue; for (let r2 = Math.max(0, r - 1); r2 <= Math.min(2, r + 1); r2++) { const j = KB[r2].indexOf(b); if (j >= 0 && Math.abs(i - j) <= 1) return true; } } return false; };
  function dist(a, b) { // Damerau-Levenshtein, neighbouring keys cost less
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    const d = [...Array(m + 1)].map((_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : (near(a[i - 1], b[j - 1]) ? .6 : 1);
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + .5);
    }
    return d[m][n];
  }
  let VOCAB = null;
  function vocab() {
    if (VOCAB) return VOCAB;
    VOCAB = new Map();
    const add = (w, id) => { w = fold(w); if (w.length < 2) return; if (!VOCAB.has(w)) VOCAB.set(w, new Set()); VOCAB.get(w).add(id); };
    for (const p of NF.PRODUCTS) {
      (p.en + ' ' + (p.tags || '') + ' ' + p.cat + ' ' + (p.ur || '')).split(/[\s,&()/0-9.×%]+/).forEach((w) => add(w, p.id));
    }
    return VOCAB;
  }
  // returns [{p, score}] sorted; meant = corrected query if typos were fixed
  function findProducts(q) {
    const U = window.NasU; // shared understanding layer (typos, Roman Urdu, Banglish, Arabizi, scripts)
    if (U) { try { const r = U.search(q); const list = (r.results || []).map((x) => ({ p: P(x.id), score: x.score })).filter((x) => x.p); if (list.length) return { list, meant: (r.corrections || []).map((c) => c.to || c.word || '').filter(Boolean).join(' ') }; } catch (e) {} }
    const V = vocab(); const words = fold(q).split(/[\s,]+/).filter((w) => w.length > 1 && !/^(the|and|for|of|a|please|plz|pls|mujhe|chahiye|hai|ka|ki|ke|kitna|kitne|price|how|much)$/.test(w));
    const sc = new Map(); const fixed = [];
    for (let w of words) {
      w = NF.SEARCH_SYNONYMS[w] || w;
      let best = null, bd = 9;
      for (const [k, ids] of V) {
        let d = k === w ? 0 : (k.startsWith(w) && w.length >= 3 ? .3 : dist(w, k));
        const tol = w.length <= 3 ? .6 : w.length <= 5 ? 1.2 : 2.1;
        if (d <= tol && d < bd) { bd = d; best = [k, ids]; }
        if (d <= tol) for (const id of ids) sc.set(id, (sc.get(id) || 0) + (1 - d / 3));
      }
      if (best) fixed.push(best[0]); else fixed.push(w);
    }
    const list = [...sc].map(([id, s]) => ({ p: P(id), score: s })).sort((a, b) => b.score - a.score);
    const meant = fixed.join(' ') !== words.join(' ') ? fixed.join(' ') : '';
    return { list, meant };
  }
  function findRecipe(q) {
    const f = fold(q); let best = null, bd = 9;
    for (const r of NF.RECIPES) for (const k of r.keys.split(' ')) for (const w of f.split(/\s+/)) {
      const d = w === k ? 0 : dist(w, k); const tol = k.length <= 5 ? 1 : 2.2;
      if (d <= tol && d < bd) { bd = d; best = r; }
    }
    return best ? { r: best, sure: bd < 1.01 } : null;
  }
  const peopleIn = (q) => { const m = String(q).match(/(\d{1,3})/); return m ? Math.max(1, Math.min(200, +m[1])) : 0; };

  /* recipe → basket lines, scaled */
  function scaleRecipe(r, n) {
    const f = n / r.serves;
    return r.items.map(([id, amt, opt]) => {
      const p = P(id); if (!p) return null;
      const o = Object.assign(defOpts(p), typeof opt === 'object' ? opt : {});
      let qty = 1;
      if (p.unit === 'kg') { o.w = Math.max(.5, Math.ceil(amt * f * 2) / 2); if (p.weights && !p.weights.includes(o.w)) { /* keep custom */ } }
      else if (p.id === 'rice-5') { qty = 1; o.size = n > 16 ? '20' : n > 8 ? '10' : '5'; }
      else qty = Math.max(1, Math.ceil(amt * f - .2));
      if (typeof opt === 'number') { if (p.unit === 'kg') o.w = Math.max(.5, Math.ceil(opt * f * 2) / 2); }
      return { id, qty, o };
    }).filter(Boolean);
  }

  /* ---------- toast & sheets ---------- */
  let tT;
  function toast(msg, undo) {
    const t = $('#toast'); t.textContent = ''; t.append(h('span', null, msg));
    if (undo) t.append(h('button', { type: 'button', onclick: () => { undo(); t.classList.remove('on'); } }, T('gen.undo')));
    t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 3600);
  }
  let lastFocus;
  let sheetGen = 0;
  // Sheets and pop-ups sit on their own history entry, so the phone's back gesture closes them (not the page).
  let sheetHist = false, backPending = false, afterBack = null;
  function sheet(title, body, opts) {
    sheetGen++;
    const sh = $('#sheet'), sc = $('#scrim');
    const wasOpen = !sh.hidden && sh.classList.contains('on');
    if (!wasOpen) lastFocus = document.activeElement;
    const pop = !!(opts && opts.pop);
    sh.textContent = '';
    sh.classList.toggle('pop', pop); sc.classList.toggle('light', pop);
    sh.append(h('div', { class: 'grab' }), h('div', { class: 'sh' }, h('b', { class: 'h h3', id: 'shT' }, title), h('button', { class: 'tbtn shx', type: 'button', 'aria-label': T('gen.close'), onclick: () => closeSheet() }, svg(IC.x))), h('div', { class: 'sb' }, body));
    sh.setAttribute('aria-labelledby', 'shT');
    if (wasOpen && !S.a11y.rm) { sh.classList.remove('swap'); void sh.offsetWidth; sh.classList.add('swap'); }
    sh.hidden = false; sc.hidden = false;
    requestAnimationFrame(() => { sh.classList.add('on'); sc.classList.add('on'); });
    setTimeout(() => { const f = sh.querySelector('input:not([type=range]),button.lrow.on,button:not(.tbtn)') || sh.querySelector('button'); f && f.focus({ preventScroll: true }); }, 60);
    sh._onclose = opts && opts.onclose;
    if (!sheetHist && !backPending) { try { history.pushState({ nfSheet: 1 }, ''); sheetHist = true; } catch (e) {} }
    // swipe down to close (phones and pop-ups)
    let y0 = null;
    sh.ontouchstart = (e) => { if (e.target.closest('.sb') && sh.querySelector('.sb').scrollTop > 0) return; if (e.target.closest('input[type=range]')) return; y0 = e.touches[0].clientY; };
    sh.ontouchmove = (e) => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.translate = '0 ' + dy + 'px'; } };
    sh.ontouchend = (e) => { if (y0 == null) return; const dy = (e.changedTouches[0].clientY - y0); y0 = null; sh.style.transition = ''; sh.style.translate = ''; if (dy > 90) closeSheet(); };
    return sh;
  }
  function closeSheet(fromHistory) {
    const sh = $('#sheet'), sc = $('#scrim');
    if (sh.hidden) return;
    sh.classList.remove('on'); sc.classList.remove('on');
    const g = sheetGen; setTimeout(() => { if (g !== sheetGen) return; sh.hidden = true; sc.hidden = true; sh.textContent = ''; sh.classList.remove('pop', 'swap'); sc.classList.remove('light'); }, 380);
    if (sh._onclose) { const f = sh._onclose; sh._onclose = null; f(); }
    if (sheetHist) { sheetHist = false; if (fromHistory !== true && history.state && history.state.nfSheet) { backPending = true; history.back(); setTimeout(() => { backPending = false; if (afterBack) { const a = afterBack; afterBack = null; location.hash = a; } }, 600); } }
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  addEventListener('popstate', () => {
    if (backPending) { backPending = false; if (afterBack) { const a = afterBack; afterBack = null; location.hash = a; } else if (!$('#sheet').hidden && $('#sheet').classList.contains('on') && !sheetHist) { try { history.pushState({ nfSheet: 1 }, ''); sheetHist = true; } catch (e) {} } return; }
    if (sheetHist) { sheetHist = false; closeSheet(true); }
  });
  $('#scrim').addEventListener('click', () => closeSheet());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (window.NFChat && NFChat.isOpen()) NFChat.close(); } });

  /* ---------- show more ---------- */
  function more(text, lines) {
    const p = h('p', { class: 'lede more', style: `max-height:${(lines || 2) * 1.45}em` }, text);
    const b = h('button', { type: 'button', class: 'morebtn', 'aria-expanded': 'false' }, T('gen.more'));
    b.onclick = () => { const open = b.getAttribute('aria-expanded') === 'true'; p.style.maxHeight = open ? (lines || 2) * 1.45 + 'em' : p.scrollHeight + 'px'; b.setAttribute('aria-expanded', String(!open)); b.textContent = T(open ? 'gen.more' : 'gen.less'); };
    const w = h('div', null, p, b);
    requestAnimationFrame(() => { if (p.scrollHeight <= p.clientHeight + 2) b.remove(); });
    return w;
  }

  /* ---------- segmented control with sliding pill ---------- */
  function seg(items, val, on, cls) {
    const w = h('div', { class: 'seg ' + (cls || ''), role: 'radiogroup' });
    const pill = h('i', { class: 'pill' }); w.append(pill);
    const place = () => { const b = w.querySelector('button.on'); if (!b) return; pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; };
    items.forEach(([v, label]) => w.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === val), class: v === val ? 'on' : '', onclick: (e) => { $$('button', w).forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); }); place(); on(v); } }, label)));
    requestAnimationFrame(place); setTimeout(place, 300); new ResizeObserver(place).observe(w);
    return w;
  }
  const chipRow = (items, val, on, cls) => h('div', { class: cls || 'chips', role: 'radiogroup' }, items.map(([v, label, dis]) => h('button', { type: 'button', role: 'radio', class: 'chip' + (v === val ? ' on' : ''), 'aria-checked': String(v === val), disabled: dis || null, onclick: (e) => { $$('.chip', e.currentTarget.parentNode).forEach((c) => { c.classList.toggle('on', c === e.currentTarget); c.setAttribute('aria-checked', String(c === e.currentTarget)); }); on(v); } }, label)));
  function selectEl(label, items, val, on) {
    const s = h('select', { class: 'inp', onchange: (e) => on(e.target.value) }, items.map(([v, t]) => h('option', { value: v, selected: v === val || null }, t)));
    return h('label', { class: 'field' }, h('span', null, label), s);
  }

  /* ---------- product card ---------- */
  /* "+" that turns into a − qty + stepper once the product is in the basket (typeable) */
  const inBasket = (id) => S.basket.filter((l) => l.id === id).reduce((a, l) => a + l.qty, 0);
  function ctl(p) {
    const w = h('span', { class: 'ctl', 'data-pid': p.id });
    const draw = (anim) => {
      w.textContent = '';
      const n = inBasket(p.id);
      if (!n) { w.append(h('button', { type: 'button', class: 'plus', 'aria-label': T('p.add') + ': ' + N(p), onclick: (e) => { e.preventDefault(); e.stopPropagation(); if (p.oos) return go('#/p/' + p.id); addLine(p.id, 1, S.prefs[p.id], { quiet: true }); fly(e.currentTarget, p); buzz(); draw(true); } }, svg(IC.plus))); return; }
      const set = (q) => { q = Math.max(0, Math.min(999, Math.round(+q || 0))); const ls = S.basket.filter((l) => l.id === p.id); const diff = q - n; if (!ls.length) return; if (diff > 0) ls[0].qty += diff; else { let d = -diff; for (const l of ls.reverse()) { const t = Math.min(d, l.qty); l.qty -= t; d -= t; } S.basket = S.basket.filter((l) => l.qty > 0); } save(); badge(true); refreshCtl(p.id); mini(); };
      const inp = h('input', { class: 'num', type: 'text', inputmode: 'numeric', value: n, 'aria-label': T('p.qty') + ': ' + N(p), onclick: (e) => { e.preventDefault(); e.stopPropagation(); e.target.select(); }, onchange: (e) => set(e.target.value), onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
      w.append(h('span', { class: 'step sm cstep' + (anim ? ' morph' : ''), onclick: (e) => { e.preventDefault(); e.stopPropagation(); } },
        h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => set(n - 1) }, '−'), inp, h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { set(n + 1); buzz(); } }, '+')));
    };
    w._draw = draw; draw(false); return w;
  }
  function refreshCtl(id) { $$('.ctl[data-pid="' + id + '"]').forEach((w) => w._draw && w._draw(false)); }
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
  function pcard(p) {
    const pl = priceLabel(p);
    const plus = ctl(p);
    return h('a', { class: 'pc rise', href: '#/p/' + p.id },
      p.oos ? h('span', { class: 'tag pink' }, E('x.outToday', 'Out today')) : p.today ? h('span', { class: 'tag red' }, T('gen.today')) : p.special ? h('span', { class: 'tag' }, '★') : null,
      h('div', { class: 'pim' }, pimg(p)),
      h('div', { class: 'pn' }, N(p)),
      h('div', { class: 'pp2' }, h('div', null, h('b', { class: 'price num' }, pl.p), ' ', h('span', null, pl.u)), plus));
  }

  /* ---------- header nav ---------- */
  const NAV = [['', 'shop', 'nav.shop'], ['cook', 'cook', 'nav.cook'], ['offers', 'offers', 'nav.offers'], ['orders', 'orders', 'nav.orders'], ['basket', 'basket', 'nav.basket']];
  function buildNav() {
    const d = $('#dnav'); d.textContent = '';
    NAV.slice(0, 4).forEach(([r, , k]) => d.append(h('a', { href: '#/' + r, 'data-r': r || 'home' }, T(k))));
    const t = $('#tabs'); t.textContent = '';
    NAV.forEach(([r, ic, k]) => t.append(h('a', { href: '#/' + r, 'data-r': r || 'home' }, svg(IC[ic]), h('span', null, T(k)), r === 'basket' ? h('span', { class: 'badge cnt', hidden: true }, '0') : r === 'offers' ? h('span', { class: 'badge g', hidden: true }, '0') : null)));
    badge(); offersBadge();
  }
  function markNav(root) {
    const r = root || 'home';
    const map = { p: 'home', shop: 'home', checkout: 'basket', order: 'orders', rewards: 'account' };
    const cur = map[r] || r;
    $$('#dnav a,#tabs a').forEach((a) => { const on = a.dataset.r === cur; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  }

  /* ---------- router ---------- */
  let curView = null, prevDepth = 0;
  const DEPTH = { home: 0, shop: 1, cook: 1, offers: 1, orders: 1, basket: 1, account: 1, p: 2, checkout: 2, order: 3, rewards: 2, access: 2 };
  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const parts = path.split('/').filter(Boolean);
    return { root: parts[0] || 'home', arg: parts[1] ? decodeURIComponent(parts[1]) : '', q: new URLSearchParams(qs || '') };
  }
  function go(h2) { if (backPending) { afterBack = h2; return; } location.hash = h2; }
  function rerender() { render(true); }
  function setAct(nodes) {
    const a = $('#actIn'); a.textContent = '';
    if (nodes) { a.append(...[].concat(nodes)); document.body.classList.add('act'); $('#act').setAttribute('aria-hidden', 'false'); }
    else { document.body.classList.remove('act'); $('#act').setAttribute('aria-hidden', 'true'); }
  }
  let navGen = 0;
  function render(same) {
    const old = $('#view > .page');
    if (!same && old && !(S.a11y.rm || matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      const g = ++navGen; old.classList.add('leave');
      setTimeout(() => { if (g === navGen) draw(false); }, 110);
      return;
    }
    navGen++; draw(same);
  }
  function draw(same) {
    const R = parse();
    const V = VIEWS[R.root] || VIEWS.home;
    setAct(null);
    const page = h('div', { class: 'page' });
    V(page, R);
    const view = $('#view');
    const d = (DEPTH[R.root] || 1) + (R.root === 'checkout' ? (+R.q.get('s') || 1) / 10 : 0);
    if (!same && !(S.a11y.rm || matchMedia('(prefers-reduced-motion: reduce)').matches)) page.classList.add('enter'), d < prevDepth && page.classList.add('back');
    prevDepth = d;
    view.textContent = ''; view.append(page);
    if (!same) { scrollTo(0, 0); }
    markNav(R.root); mini(); slotLabel();
    if (!same) { document.title = (page.dataset.title ? page.dataset.title + ' · ' : '') + 'Nasons Farm Fresh'; $('#live').textContent = page.dataset.title || ''; }
  }
  addEventListener('hashchange', () => { if (sheetHist) { sheetHist = false; closeSheet(true); } render(false); });
  addEventListener('scroll', () => $('#top').classList.toggle('sc', scrollY > 4), { passive: true });

  /* ---------- views ---------- */
  const VIEWS = {};
  const back = (to) => h('button', { type: 'button', class: 'tbtn back', 'aria-label': T('gen.back'), onclick: () => (history.length > 1 ? history.back() : go(to || '#/')) }, svg(IC.back));

  const backBar = (label, to) => h('nav', { class: 'backbar', 'aria-label': T('gen.back') },
    h('a', { class: 'bb-back', href: to }, svg(IC.back), h('span', null, label)),
    h('a', { class: 'bb-home', href: '#/' }, h('span', null, E('x.home', 'Home'))));

  function modeSeg() {
    return seg([['collect', T('mode.collect')], ['delivery', T('mode.delivery')]], S.mode, (v) => { S.mode = v; save(); const l = $('#ledeMode'); if (l) l.textContent = T(v === 'collect' ? 'home.ledeC' : 'home.ledeD'); const n = $('#modeNote'); if (n) n.textContent = T(v === 'collect' ? 'home.collectNote' : 'home.deliverNote'); });
  }
  function searchBox(val, onq) {
    const inp = h('input', { type: 'search', id: 'q', enterkeyhint: 'search', placeholder: T('search.ph'), 'aria-label': T('search.label'), value: val || '', autocomplete: 'off' });
    const w = h('form', { class: 'search' + (val ? ' has' : ''), role: 'search', onsubmit: (e) => { e.preventDefault(); inp.blur(); onq(inp.value, true); } }, svg(IC.search), inp,
      h('button', { type: 'button', class: 'clr', 'aria-label': T('search.clear'), onclick: () => { inp.value = ''; w.classList.remove('has'); onq('', false); inp.focus(); } }, svg(IC.x)));
    let t; inp.addEventListener('input', () => { w.classList.toggle('has', !!inp.value); clearTimeout(t); t = setTimeout(() => onq(inp.value, false), 180); });
    return w;
  }
  function ramBlock() { return ramadanBlock(); }
  VIEWS.home = (pg) => {
    pg.dataset.title = '';
    const sp = P('peri-wings');
    const res = h('div', { id: 'qres' });
    const left = h('div', null,
      trackTile(),
      h('div', { class: 'eyebrow', style: 'margin-top:6px' }, T('home.addr')),
      h('h1', { class: 'h hero', style: 'margin-top:14px' }, T('home.t1'), h('br'), h('span', { class: 'red' }, T('home.t2'))),
      h('p', { class: 'lede', id: 'ledeMode' }, T(S.mode === 'collect' ? 'home.ledeC' : 'home.ledeD')),
      searchBox('', (q, enter) => { if (enter && q) return go('#/shop?q=' + encodeURIComponent(q)); res.textContent = ''; if (q.trim().length > 1) res.append(searchResults(q, 4)); }),
      res,
      usualCard(),
      infoStrip(),
      rescueBanner(),
      S.ram ? ramBlock() : null,
      h('a', { class: 'special', href: '#/p/' + sp.id },
        h('span', { class: 'tag red' }, T('home.today')),
        h('div', { class: 'h' }, N(sp)),
        h('p', null, SUB(sp)),
        h('span', { class: 'pp' }, T('home.todayBtn', { p: money(sp.price) })),
        h('img', { class: 'plate', src: 'img/wings_plate.webp', alt: '', loading: 'eager' })),
      h('div', { class: 'cookbox' },
        h('div', { class: 'h h3' }, T('home.cookT')), h('p', { class: 'lede', style: 'font-size:.9rem' }, T('home.cookL')),
        (() => { const i = h('input', { class: 'inp', placeholder: T('home.cookPh'), 'aria-label': T('home.cookT'), enterkeyhint: 'go' }); return h('form', { onsubmit: (e) => { e.preventDefault(); go('#/cook?q=' + encodeURIComponent(i.value || 'biryani 6')); } }, i, h('button', { type: 'submit', 'aria-label': T('home.go') }, svg(IC.arrow))); })(),
        h('button', { type: 'button', class: 'lnk', style: 'gap:6px', onclick: () => NFChat.photo() }, h('span', { html: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>', style: 'display:contents' }), E('x.photoHome', 'Photo of a list · we fill the basket'))),
      h('div', { class: 'card pad sec stampmini', role: 'link', tabindex: 0, onclick: () => rewardsPop(), onkeydown: (e) => e.key === 'Enter' && rewardsPop() },
        h('div', { class: 'dots' }, [...Array(10)].map((_, i) => h('i', { class: i < S.stamps ? 'on' : '' }))),
        h('div', null, h('b', null, T('home.stamps')), h('div', { class: 'mut', style: 'font-size:.85rem' }, T('home.stampsL', { n: S.stamps, left: Math.max(0, 10 - S.stamps) })))));
    const fresh = NF.PRODUCTS.filter((p) => ['whole-chicken', 'breast', 'lamb-chops', 'lamb-boti', 'beef-mince', 'seekh', 'tikka', 'wings'].includes(p.id));
    const right = h('div', null,
      h('div', { class: 'sec' }, h('div', { class: 'chips' }, h('a', { class: 'chip on', href: '#/shop' }, T('home.all')), NF.CATS.map((c) => h('a', { class: 'chip', href: '#/shop/' + c.id }, N(c))))),
      h('div', { class: 'sec' }, h('div', { class: 'sech' }, h('h2', { class: 'h h2' }, T('home.popular')), h('a', { href: '#/shop' }, T('home.seeAll'))),
        h('div', { class: 'pgrid' }, fresh.map(pcard))),
      forYou(),
      h('div', { class: 'sec' }, h('div', { class: 'sech' }, h('h2', { class: 'h h2' }, T('home.recipes')), h('a', { href: '#/cook' }, T('home.seeAll'))), recipeCards()),
      h('p', { class: 'fine', style: 'text-align:center;margin-top:24px' }, T('acc.demoNote')));
    pg.append(h('div', { class: 'homegrid' }, left, right));
  };
  function recipeCards() {
    return h('div', { class: 'rcards' }, NF.RECIPES.map((r) => h('a', { class: 'rc', href: '#/cook/' + r.id },
      h('div', { class: 'ri' }, r.img ? h('img', { src: 'img/' + r.img + '.webp', alt: '', loading: 'lazy', class: ['eightway', 'rice', 'seekh'].includes(r.img) ? 'cut' : '' }) : h('span', { html: NFI.ILL[r.ill](), style: 'display:contents' })),
      h('div', { class: 'rb' }, h('b', null, N(r)), h('small', null, T('k.serves', { n: r.serves }) + ' · ' + (r.mins >= 60 ? T('gen.hrs', { n: Math.round(r.mins / 60) }) : T('gen.mins', { n: r.mins })))))));
  }
  function searchResults(q, max) {
    const { list, meant } = findProducts(q);
    const w = h('div', { class: 'sec', style: 'margin-top:14px' });
    const rc = findRecipe(q); const ppl = peopleIn(q);
    if (rc && rc.sure) w.append(h('a', { class: 'card pad row gap12', href: '#/cook/' + rc.r.id + (ppl ? '?n=' + ppl : ''), style: 'margin-bottom:10px;border-color:var(--g)' }, h('span', { class: 'thumb' }, rc.r.img ? h('img', { src: 'img/' + rc.r.img + '.webp', alt: '' }) : h('span', { html: NFI.ILL[rc.r.ill](), style: 'display:contents' })), h('span', { class: 'grow' }, h('b', null, N(rc.r) + (ppl ? ' · ' + ppl + ' ' + T('gen.people') : '')), h('small', { class: 'mut', style: 'display:block' }, T('home.cookL'))), svg(IC.arrow)));
    if (!list.length) {
      // never a dead end: closest products, categories and the chat
      const V = vocab(); const words = fold(q).split(/\s+/).filter((x) => x.length > 1); const sc = new Map();
      for (const wd of words) for (const [k, ids] of V) { const d = dist(wd, k) / Math.max(wd.length, k.length); for (const id of ids) sc.set(id, Math.min(sc.get(id) ?? 9, d)); }
      const close = [...sc].sort((a, b) => a[1] - b[1]).slice(0, 4).map(([id]) => P(id));
      w.append(h('div', { class: 'card pad' }, h('b', null, T('search.none', { q })), h('p', { class: 'lede', style: 'font-size:.9rem' }, T('search.try')),
        h('div', { class: 'sugg' }, NF.CATS.slice(0, 4).map((c) => h('a', { class: 'chip', href: '#/shop/' + c.id }, N(c))), h('button', { type: 'button', class: 'chip', style: 'border-color:var(--red);color:var(--red)', onclick: () => NFChat.open(q) }, T('chat.fab')))),
        h('div', { class: 'sech', style: 'margin-top:14px' }, h('h3', { class: 'h h3' }, T('k.didMean') + '…')), h('div', { class: 'pgrid' }, close.map(pcard)));
      return w;
    }
    if (meant) w.append(h('p', { class: 'mut', style: 'font-size:.88rem;margin-bottom:8px' }, T('search.meant', { q: meant })));
    w.append(h('div', { class: 'pgrid' }, list.slice(0, max || 40).map((x) => pcard(x.p))));
    return w;
  }

  VIEWS.shop = (pg, R) => {
    const cat = R.arg, q = R.q.get('q') || '';
    pg.dataset.title = cat ? N(NF.CATS.find((c) => c.id === cat) || { en: T('nav.shop') }) : T('nav.shop');
    const body = h('div');
    const draw = (qq) => {
      body.textContent = '';
      if (qq && qq.trim().length > 1) { body.append(searchResults(qq)); return; }
      const ps = NF.PRODUCTS.filter((p) => !cat || p.cat === cat);
      body.append(h('div', { class: 'pgrid sec' }, ps.map(pcard)));
    };
    pg.append(h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, pg.dataset.title), h('p', { class: 'lede' }, T('p.cutfresh'))),
      searchBox(q, (v) => draw(v)),
      h('div', { class: 'sec' }, h('div', { class: 'chips' }, h('a', { class: 'chip' + (!cat ? ' on' : ''), href: '#/shop' }, T('home.all')), NF.CATS.map((c) => h('a', { class: 'chip' + (c.id === cat ? ' on' : ''), href: '#/shop/' + c.id }, N(c))))),
      body);
    draw(q);
  };

  VIEWS.p = (pg, R) => {
    const p0 = P(R.arg);
    if (p0 && NF.isOff && NF.isOff(p0.id)) { pg.dataset.title = N(p0); pg.append(h('div', { class: 'phead narrow' }, h('h1', { class: 'h h1' }, N(p0)), h('p', { class: 'lede' }, E('x.offNow', 'Not available right now. Have a look at what we do have.')), h('a', { class: 'btn', href: '#/shop', style: 'margin-top:16px' }, T('b.shop')), h('a', { class: 'btn sec2', href: '#/', style: 'margin-top:8px' }, E('x.home', 'Home')))); return; }
    const p = p0;
    if (!p) { pg.append(h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, T('p.notfound')), h('a', { class: 'btn', href: '#/shop', style: 'margin-top:16px' }, T('b.shop')))); return; }
    pg.dataset.title = N(p);
    const editKey = R.q.get('edit');
    const editing = editKey && S.basket.find((l) => l.key === editKey);
    const o = editing ? Object.assign({}, editing.o) : prefOpts(p);
    const usual = !editing && S.prefs[p.id];
    jsonLd(p);
    let qty = editing ? editing.qty : 1;
    const priceEl = h('b', { class: 'num' });
    const btnLabel = h('span');
    const upd = () => { const t = unitPrice(p, o) * qty; priceEl.textContent = money(t); btnLabel.textContent = (editing ? T('p.update') : T('p.add')) + ' · ' + money(t); wn && (wn.lastChild.textContent = T('p.wnote', { w: p.unit === 'kg' ? kgTxt(o.w * qty) : '' })); };
    const cat = NF.CATS.find((c) => c.id === p.cat);
    const pl = priceLabel(p);
    const opts = h('div');
    // size / bag
    if (p.sizesEach) opts.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T(p.cat === 'dry' ? 'p.bag' : 'p.size')),
      chipRow(p.sizesEach.map((s) => [s.k, s.en + ' · ' + money(s.price)]), o.size, (v) => { o.size = v; upd(); })));
    // cut: visual grid
    if (p.cuts && p.cuts.length) {
      const g = h('div', { class: 'cutg', role: 'radiogroup', 'aria-label': T('p.cut') });
      p.cuts.forEach((c) => {
        const C = (p.cutLabels && p.cutLabels[c]) || NF.CUTS[c]; const ex = NF.CUTS[c].extra;
        g.append(h('button', { type: 'button', role: 'radio', class: 'cutb' + (o.cut === c ? ' on' : ''), 'aria-checked': String(o.cut === c), onclick: (e) => { $$('.cutb', g).forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); }); o.cut = c; upd(); } },
          h('span', { html: NFI.cutDiagram(NF.CUTS[c].d), style: 'display:contents' }), N(C), ex ? h('small', null, p.unit === 'kg' ? T('p.kgExtra', { x: money(ex) }) : T('p.extra', { x: money(ex) })) : null));
      });
      opts.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('p.cut')), g));
    }
    // weight
    if (p.unit === 'kg') opts.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('p.weight')),
      chipRow((p.weights || [0.5, 1, 2]).map((w) => [w, kgTxt(w)]), o.w, (v) => { o.w = +v; upd(); })));
    if (p.skin) opts.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('p.skin')), seg([['off', T('skin.off')], ['on', T('skin.on')]], o.skin, (v) => { o.skin = v; })));
    if (p.piece) opts.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('p.piece')), seg(Object.keys(NF.SIZES).map((k) => [k, N(NF.SIZES[k])]), o.piece, (v) => { o.piece = v; })));
    // the rest live in dropdowns, so the page stays short
    const dd = h('div', { class: 'grid2', style: 'margin-top:18px' });
    if (p.trim) dd.append(selectEl(T('p.trim'), Object.keys(NF.TRIMS).map((k) => [k, N(NF.TRIMS[k]) + (NF.TRIMS[k].extra ? ' (+' + money(NF.TRIMS[k].extra) + '/kg)' : '')]), o.trim, (v) => { o.trim = v; upd(); }));
    if (p.grade) dd.append(selectEl(T('p.grade'), Object.keys(NF.GRADES).map((k) => [k, N(NF.GRADES[k]) + (NF.GRADES[k].extra ? ' (+' + money(NF.GRADES[k].extra) + '/kg)' : '')]), o.grade, (v) => { o.grade = v; upd(); }));
    if (p.thick) dd.append(selectEl(T('p.thick'), ['thin', 'std', 'thick'].map((k) => [k, T('thick.' + k)]), o.thick, (v) => { o.thick = v; }));
    if (p.split) dd.append(selectEl(T('p.split'), [1, 2, 3, 4].map((n) => [String(n), n === 1 ? T('split.one') : T('split.n', { n })]), String(o.split), (v) => { o.split = +v; }));
    if (dd.children.length) opts.append(dd);
    // butcher's note, folded away
    const noteW = h('div', { class: 'opt' });
    const ta = h('textarea', { class: 'inp', maxlength: 200, placeholder: T('p.notePh'), oninput: (e) => { o.note = e.target.value; } }); ta.value = o.note || '';
    if (o.note) noteW.append(h('label', { class: 'field' }, h('span', null, T('p.note')), ta));
    else noteW.append(h('button', { type: 'button', class: 'lnk', onclick: (e) => { e.currentTarget.replaceWith(h('label', { class: 'field' }, h('span', null, T('p.note')), ta)); ta.focus(); } }, '+ ' + T('p.note')));
    opts.append(noteW);
    const wn = p.unit === 'kg' ? h('p', { class: 'wnote' }, svg(IC.info), h('span')) : null;
    const desc = [SUB(p) ? SUB(p).replace(/\.?$/, '.') : '', p.cuts && p.cuts.length ? T('p.cutfresh') + '.' : '', p.allergens && p.allergens.length ? T('al.contains', { x: p.allergens.join(', ') }) + '.' : (p.brand ? T('al.brand') : T('al.none'))].filter(Boolean).join(' ');
    const goes = (p.goes || []).map(P).filter(Boolean);
    pg.append(h('div', { class: 'pd-wrap' },
      h('div', { class: 'pd-img' }, back('#/shop'), p.today ? h('span', { class: 'tag red' }, T('gen.today')) : null, pimg(p, true)),
      h('div', { class: 'pd-body' },
        h('a', { class: 'eyebrow', href: '#/shop/' + p.cat }, N(cat)),
        h('h1', { class: 'h h1', style: 'margin-top:4px' }, N(p)),
        h('div', { style: 'margin-top:6px;font-size:1.05rem' }, h('b', { class: 'price num' }, pl.p), ' ', h('span', { class: 'mut' }, pl.u), usual ? h('span', { class: 'tag pink', style: 'margin-inline-start:8px;vertical-align:2px' }, E('x.usualCut', 'Your usual cut')) : null),
        useBy(p) ? h('div', { class: 'useby', style: 'margin-top:6px' }, useByTxt(p)) : null,
        p.oos ? oosBox(p) : null,
        infoStrip(),
        more(desc, 2),
        tipBubble(p),
        opts, wn,
        h('div', { class: 'halal' }, h('div', { class: 'hb' }, 'HALAL'), h('div', null, h('b', null, T('p.halalT')), h('p', null, T('p.halal')))),
        reviewsBox(p),
        goes.length ? h('div', { class: 'sec' }, h('div', { class: 'sech' }, h('h2', { class: 'h h3' }, T('p.goes'))), upsellRow(goes)) : null)));
    upd();
    const st = h('div', { class: 'step' },
      h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => { if (qty > 1) { qty--; qb.textContent = qty; upd(); } } }, '−'),
      (() => { const b = h('b', { class: 'num', 'aria-live': 'polite' }, qty); return b; })(),
      h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { qty++; qb.textContent = qty; upd(); } }, '+'));
    const qb = st.querySelector('b');
    const addB = h('button', { type: 'button', class: 'btn grow', disabled: p.oos || null, onclick: (e) => {
      if (editing) { S.basket = S.basket.filter((l) => l !== editing); }
      addLine(p.id, qty, o, { quiet: !!editing }); fly(e.currentTarget, p);
      if (editing) { toast(T('gen.updated')); go('#/basket'); } else upsellSheet(p);
    } }, btnLabel);
    setAct([st, addB]);
  };
  function upsellRow(list) {
    return h('div', { class: 'upsell' }, list.map((q) => h('div', { class: 'up' },
      h('a', { class: 'pim', href: '#/p/' + q.id, 'aria-label': N(q) }, pimg(q)), h('b', null, N(q)),
      h('div', { class: 'row' }, h('span', { class: 'price num' }, priceLabel(q).p), ctl(q)))));
  }
  function upsellSheet(p) {
    const goes = (p.goes || []).map(P).filter((q) => q && !S.basket.some((l) => l.id === q.id));
    if (!goes.length) return;
    setTimeout(() => sheet(T('up.title'), h('div', null, h('p', { class: 'lede', style: 'margin:0 0 12px' }, T('up.lede')), upsellRow(goes),
      h('button', { type: 'button', class: 'btn sec2', style: 'margin-top:14px', onclick: closeSheet }, T('up.no')))), 450);
  }

  /* ---------- basket ---------- */
  VIEWS.basket = (pg) => {
    pg.dataset.title = T('b.title');
    if (!S.basket.length) {
      pg.append(h('div', { class: 'phead narrow', style: 'padding-top:40px' },
        window.NFPhoto ? NFPhoto.img('empty-basket', { w: 700, cls: 'emptyph', credit: true }) : h('div', { style: 'width:120px;margin:0 auto', html: NFI.ILL.cubes() }),
        h('h1', { class: 'h h1', style: 'margin-top:14px' }, T('b.empty')), h('p', { class: 'lede' }, T('b.emptyL')),
        h('a', { class: 'btn', href: '#/shop', style: 'margin-top:18px' }, T('b.shop')),
        h('a', { class: 'btn sec2', href: '#/cook', style: 'margin-top:8px' }, T('home.cookT')),
        h('a', { class: 'btn sec2', href: '#/offers', style: 'margin-top:8px' }, E('x4.seeBundles', 'See bundles & deals')),
        h('a', { class: 'lnk', href: '#/', style: 'margin:10px auto 0;display:flex;justify-content:center' }, E('x.home', 'Home'))));
      return;
    }
    const t = totals();
    const addOrd = addTarget();
    const changed = S.basket.filter((l) => priceMoved(l));
    const lines = h('div', { class: 'card pad' }, S.basket.map((l) => {
      const p = P(l.id);
      const qs = h('div', { class: 'step sm' },
        h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => { l.qty--; if (l.qty <= 0) { S.basket = S.basket.filter((x) => x !== l); toast(T('gen.removed') + ' · ' + N(p), () => { l.qty = 1; S.basket.push(l); save(); badge(); rerender(); }); } save(); badge(); rerender(); } }, '−'),
        h('b', { class: 'num' }, l.qty),
        h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { l.qty++; save(); badge(); rerender(); } }, '+'));
      return h('div', { class: 'li' },
        h('a', { class: 'thumb', href: '#/p/' + p.id + '?edit=' + encodeURIComponent(l.key), 'aria-label': T('b.edit') }, pimg(p)),
        h('div', { class: 'grow' }, h('b', null, N(p)), h('small', null, describe(p, l.o)), l.o.note ? h('small', null, '“' + l.o.note + '”') : null,
          useBy(p) ? h('small', { class: 'useby' }, useByTxt(p)) : null,
          priceMoved(l) ? h('small', { class: 'pchg' }, E('x2.priceMoved', 'Price changed: was {a}, now {b}', { a: money(l.pp * l.qty), b: money(lineTotal(l)) })) : null,
          h('div', { class: 'row', style: 'justify-content:space-between;margin-top:8px;gap:8px' }, qs, h('b', { class: 'num' }, money(lineTotal(l)))),
          (p.cuts && p.cuts.length) || p.unit === 'kg' ? h('a', { class: 'lnk', style: 'min-height:36px;font-size:.82rem', href: '#/p/' + p.id + '?edit=' + encodeURIComponent(l.key) }, T('b.edit')) : null,
          subPick(l, p)));
    }));
    // progress to free delivery / marinade
    const prog = (label, have, need) => h('div', { style: 'margin-top:12px' }, h('div', { style: 'font-size:.88rem;font-weight:700' }, label), h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.min(100, have / need * 100) + '%' })));
    const perks = h('div', { class: 'card pad sec' });
    if (S.mode === 'delivery') perks.append(t.sub >= NF.SHOP.freeDeliveryOver ? h('div', { class: 'ok' }, '✓ ' + T('b.delivery') + ': ' + T('b.free')) : prog(T('b.toDel', { x: money(NF.SHOP.freeDeliveryOver - t.sub) }), t.sub, NF.SHOP.freeDeliveryOver));
    if (t.sub >= NF.SHOP.freeMarinadeOver) {
      perks.append(h('div', { class: 'ok', style: 'margin-top:10px' }, '✓ ' + T('b.gotMar')), h('div', { style: 'margin-top:8px' }, chipRow([['lh', T('mar.lh')], ['peri', T('mar.peri')], ['tikka', T('mar.tikka')]], S.marFlav, (v) => { S.marFlav = v; save(); })));
    } else perks.append(prog(T('b.toMar', { x: money(NF.SHOP.freeMarinadeOver - t.sub) }), t.sub, NF.SHOP.freeMarinadeOver));
    // bundle hint
    for (const b of NF.BUNDLES) {
      const have = b.items.filter(([id]) => S.basket.some((l) => l.id === id));
      if (have.length && have.length < b.items.length) { const miss = b.items.find(([id]) => !S.basket.some((l) => l.id === id)); const mp = P(miss[0]); perks.append(h('div', { style: 'margin-top:12px;display:flex;gap:10px;align-items:center' }, h('div', { class: 'grow', style: 'font-size:.88rem' }, T('b.bundleHint', { x: N(mp), b: N(b), s: money(b.save) })), h('button', { type: 'button', class: 'plus', 'aria-label': T('p.add') + ': ' + N(mp), onclick: () => { addLine(mp.id, 1); rerender(); } }, svg(IC.plus)))); break; }
    }
    const rws = myRewards(); const rwOn = myReward();
    if (rwOn) perks.append(h('div', { class: 'rwline' }, h('span', { class: 'tag g' }, E('x4.yoursTag', 'Yours')), h('span', { class: 'grow' }, rwName(rwOn), t.rew ? '' : ' · ' + E('x4.minLeft', 'Add {x} more to use it', { x: money((rwOn.min || 0) - t.sub) })), h('button', { type: 'button', class: 'lnk', onclick: () => { S.reward = ''; save(); offersBadge(); rerender(); } }, E('x4.remove', 'Remove'))));
    else if (rws.length) perks.append(h('div', { class: 'rwline' }, h('span', { class: 'tag g' }, E('x4.yoursTag', 'Yours')), h('span', { class: 'grow' }, rwName(rws[0])), h('button', { type: 'button', class: 'btn sm', style: 'width:auto', onclick: () => useReward(rws[0]) }, E('x4.useIt', 'Use it'))));
    const regs = [...new Set([...S.orders.flatMap((o) => o.lines.map((l) => l.id)), ...Object.keys(S.prefs)])].filter((id) => P(id) && !S.basket.some((l) => l.id === id)).map(P);
    const sub = regs.length ? h('div', { class: 'card pad sec forget' }, h('div', { class: 'sech' }, h('h2', { class: 'h h3' }, E('x.forget', 'Did you forget?')), h('small', { class: 'mut' }, E('x.forgetS', 'From your usual'))), upsellRow(regs.slice(0, 6))) : null;
    const others = [...new Set(S.basket.flatMap((l) => P(l.id).goes || []))].map(P).filter((q) => q && !S.basket.some((l) => l.id === q.id)).slice(0, 6);
    const side = h('div', { class: 'side' }, h('div', { class: 'card pad' },
      h('div', { class: 'sumr' }, h('span', null, T('b.subtotal')), h('b', { class: 'num' }, money(t.sub))),
      t.bs ? h('div', { class: 'sumr ok', style: 'margin:0' }, h('span', null, T('b.bundle', { x: '' })), h('b', { class: 'num' }, '−' + money(t.bs))) : null,
      t.rew ? h('div', { class: 'sumr ok', style: 'margin:0' }, h('span', null, rwName(myReward())), h('b', { class: 'num' }, '−' + money(t.rew))) : null,
      h('div', { class: 'sumr' }, h('span', null, S.mode === 'delivery' ? T('b.delivery') : T('b.collect')), h('b', { class: 'num' }, t.del ? money(t.del) : T('b.free'))),
      S.preorder && S.preorder.date > Date.now() ? h('div', { class: 'sumr' }, h('span', null, E('x4.eidPre', 'Eid pre-order')), h('b', null, fmtD(S.preorder.date))) : null,
      h('div', { class: 'sumt' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, T('b.est')), h('span', { class: 'h num' }, money(t.total))),
      h('p', { class: 'fine' }, T('b.weightNote') + '.'),
      saveStrip(t),
      addOrd ? h('button', { type: 'button', class: 'btn', style: 'margin-top:12px', onclick: () => addToOrder(addOrd) }, E('x2.addToBtn', 'Add to order #{n}', { n: addOrd.n }) + ' · ' + money(t.sub - t.bs)) : h('a', { class: 'btn', href: '#/checkout', style: 'margin-top:12px' }, T('b.checkout') + ' · ' + money(t.total)),
      h('p', { class: 'fine', style: 'text-align:center' }, h('b', null, T('pay.klarna')), ' · Klarna · Clearpay')));
    pg.append(backBar(E('x.keepShop', 'Back to shopping'), '#/shop'));
    pg.append(h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, T('b.title')), h('p', { class: 'lede' }, count() === 1 ? E('x.oneItem', '1 item') : T('b.items', { n: count() }))),
      addOrd ? addBanner(addOrd) : h('div', { style: 'display:flex;justify-content:center;margin:6px 0 14px' }, slotPill()),
      goneNote() || '',
      changed.length ? h('div', { class: 'card pad notice', role: 'status' }, h('b', null, E('x2.pricesT', 'Some prices changed since you added them')), h('p', { class: 'mut', style: 'margin:4px 0 10px;font-size:.88rem' }, E('x2.pricesL', 'We never change your basket without telling you. Check the new prices below.')), h('button', { type: 'button', class: 'btn sm sec2', onclick: () => { changed.forEach((l) => { l.pp = unitPrice(P(l.id), l.o); }); save(); rerender(); } }, E('x2.pricesOk', 'OK, keep them'))) : '',
      h('div', { class: 'two' }, h('div', null, lines, perks, sub, others.length ? h('div', { class: 'sec' }, h('div', { class: 'sech' }, h('h2', { class: 'h h3' }, T('b.goes'))), upsellRow(others)) : null), side));
    if (innerWidth < 960) setAct([h('div', { class: 'grow', style: 'display:flex;flex-direction:column;justify-content:center' }, h('span', { class: 'eyebrow' }, addOrd ? E('x2.toAdd', 'To add') : T('b.est')), h('b', { class: 'h num', style: 'font-size:1.7rem' }, money(addOrd ? t.sub - t.bs : t.total))), addOrd ? h('button', { type: 'button', class: 'btn', style: 'width:auto;flex:1.3', onclick: () => addToOrder(addOrd) }, E('x2.addToBtn', 'Add to order #{n}', { n: addOrd.n })) : h('a', { class: 'btn', href: '#/checkout', style: 'width:auto;flex:1.3' }, T('b.checkout'))]);
  };

  /* ---------- checkout ---------- */
  const DAYS = () => [0, 1, 2, 3].map((i) => { const d = new Date(); d.setDate(d.getDate() + i); return { k: i, d, label: i === 0 ? T('gen.today') : i === 1 ? T('gen.tomorrow') : d.toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'short', day: 'numeric' }) }; });
  function slots(day, mode) {
    const now = new Date(); const out = [];
    if (mode === 'collect') for (let hh = NF.SHOP.open[0] + 1; hh < NF.SHOP.open[1]; hh++) out.push({ k: hh + ':00', t: hh + ':00', full: (hh * 7 + day) % 5 === 0 || (day === 0 && hh <= now.getHours() + 1) });
    else[[10, 12], [12, 14], [14, 16], [16, 18], [18, 20]].forEach(([a, b]) => {
      const kind = a === 14 || (a === 10 && day > 0) ? 'saver' : a === 18 ? 'peak' : 'std';
      const fee = kind === 'saver' ? Math.max(0, +(NF.SHOP.deliveryFee - 2).toFixed(2)) : kind === 'peak' ? +(NF.SHOP.deliveryFee + 1).toFixed(2) : NF.SHOP.deliveryFee;
      out.push({ k: a + '-' + b, t: a + '–' + b, kind, fee, full: (a + day) % 7 === 0 || (day === 0 && a <= now.getHours() + 1) });
    });
    if (mode === 'collect') out.forEach((x) => { x.kind = 'free'; x.fee = 0; });
    return out;
  }
  // Checkout in three steps (when & where → your details → pay). Each step is its own history entry,
  // so the phone's back gesture goes back one step; "‹ Back" does the same.
  let CK = null; const ckFwd = {};
  VIEWS.checkout = (pg, R) => {
    pg.dataset.title = T('c.title');
    if (!S.basket.length) return go('#/basket');
    const step = Math.min(3, Math.max(1, +(R.q.get('s') || 1)));
    if (!CK || step === 1 && !ckFwd[2]) CK = { day: (S.slot && S.slot.day) || 0, slot: (S.slot && S.slot.mode === S.mode && S.slot.slot) || '', pay: (CK && CK.pay) || 'apple', name: (S.user && S.user.name) || (CK && CK.name) || '', phone: (S.user && S.user.phone) || (CK && CK.phone) || '', addr: (CK && CK.addr) || '', pc: S.pc || '' };
    const C = CK;
    let drawSide = null, updPay = null;
    const sl = h('div'); const err = h('div', { class: 'err', role: 'alert' });
    const t0 = () => totals();
    const showErr = (m) => { err.textContent = m; toast(m); };
    const STEPS = [E('x3.stWhen', 'When & where'), E('x3.stDetails', 'Your details'), E('x3.stPay', 'Pay')];
    const toStep = (n) => { if (n > step) { ckFwd[n] = true; go('#/checkout?s=' + n); } else if (ckFwd[step] && history.length > 1) { ckFwd[step] = false; history.back(); } else location.replace('#/checkout' + (n > 1 ? '?s=' + n : '')); };
    const stepper = h('ol', { class: 'cksteps', 'aria-label': E('x3.stepOf', 'Step {n} of {m}', { n: step, m: 3 }) }, STEPS.map((t, i) => h('li', { class: i + 1 < step ? 'done' : i + 1 === step ? 'now' : '', 'aria-current': i + 1 === step ? 'step' : null },
      h('span', { class: 'ckn' }, i + 1 < step ? svg(IC.check) : String(i + 1)), h('span', { class: 'ckt' }, t))));
    // --- step 1: when & where
    const drawSlots = () => {
      sl.textContent = '';
      const ss = slots(C.day, S.mode); if (!ss.find((x) => x.k === C.slot && !x.full)) C.slot = (ss.find((x) => !x.full) || {}).k || '';
      if (C.slot) { S.slot = { mode: S.mode, day: C.day, slot: C.slot }; save(); slotLabel(); }
      sl.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('c.day')), chipRow(DAYS().map((d) => [d.k, d.label]), C.day, (v) => { C.day = +v; NFMotion.swap ? NFMotion.swap(sl, drawSlots) : drawSlots(); })),
        h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('c.time')), slotGrid(ss, C.slot, (x, e) => { C.slot = x.k; S.slot = { mode: S.mode, day: C.day, slot: x.k }; save(); slotLabel(); pulse(e.currentTarget); $$('.slotg .sg', sl).forEach((c) => { c.classList.toggle('on', c === e.currentTarget); c.setAttribute('aria-pressed', String(c === e.currentTarget)); }); drawSide && drawSide(); })));
    };
    const where = h('div');
    let pcOk = () => true;
    const drawWhere = () => {
      where.textContent = ''; pcOk = () => true;
      if (S.mode === 'collect') { where.append(h('div', { class: 'card pad', style: 'display:flex;gap:12px;align-items:center;margin-top:14px' }, h('img', { src: '../shared/img/map_wingate.png', alt: '', style: 'width:72px;height:72px;border-radius:10px;object-fit:cover;flex:none' }), h('div', { class: 'grow' }, h('b', null, 'Nasons Farm Fresh'), h('small', { class: 'mut', style: 'display:block' }, NF.SHOP.addr), h('small', { class: 'mut' }, T('home.collectNote'))))); return; }
      const pcIn = h('input', { class: 'inp', value: C.pc, placeholder: 'LU4 8QA', autocomplete: 'postal-code', 'aria-label': T('c.postcode'), style: 'text-transform:uppercase' });
      const msg = h('div', { role: 'status' });
      const check = () => {
        const v = pcIn.value.toUpperCase().replace(/\s+/g, ''); msg.textContent = '';
        if (!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v)) { msg.append(h('div', { class: 'err' }, T('pc.bad'))); return false; }
        const pc = v.slice(0, -3) + ' ' + v.slice(-3); C.pc = S.pc = pc; save(); slotLabel();
        const pre = v.slice(0, -3);
        if (NF.SHOP.deliverPrefixes.includes(pre)) { msg.append(h('div', { class: 'ok' }, '✓ ' + T('pc.ok', { pc }))); return true; }
        msg.append(h('div', { class: 'err' }, NF.SHOP.soonPrefixes.includes(pre) ? T('pc.soon', { pc }) : T('pc.no'))); return false;
      };
      pcOk = check;
      where.append(h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('c.postcode')), h('div', { class: 'row gap8' }, pcIn, h('button', { type: 'button', class: 'btn sm', style: 'width:auto', onclick: check }, T('c.check'))), msg));
      if (t0().sub < NF.SHOP.minDelivery) where.append(h('p', { class: 'err' }, T('c.min', { x: money(NF.SHOP.minDelivery) })));
      if (C.pc) check();
    };
    // --- step 2: details
    const fld = (k, label, a) => { const i = h('input', Object.assign({ class: 'inp', value: C[k], oninput: (e) => { C[k] = e.target.value; } }, a || {})); return h('label', { class: 'field', style: 'margin-top:10px' }, h('span', null, label), i); };
    const MAILI = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
    const BR = '../shared/img/brands/';
    let details = null;
    const signBox = !S.user ? h('div', { class: 'signw' },
      h('p', { class: 'fine', style: 'margin:6px 0 0' }, E('si.fast', 'Sign in for a faster checkout, or carry on as a guest.')),
      h('div', { class: 'grid2', style: 'margin-top:8px' },
        h('button', { type: 'button', class: 'btn sec2 sm', style: 'width:100%', onclick: () => quickSign('google') }, h('img', { src: BR + 'google.svg', alt: '', width: 18, height: 18 }), 'Google'),
        h('button', { type: 'button', class: 'btn black sm', style: 'width:100%', onclick: () => quickSign('apple') }, h('img', { src: BR + 'apple.svg', alt: '', width: 16, height: 18, class: 'inv' }), 'Apple'),
        h('button', { type: 'button', class: 'btn sec2 sm', style: 'width:100%', onclick: () => signIn('in') }, h('span', { html: MAILI, style: 'display:contents' }), E('si.emailS', 'Email')),
        h('button', { type: 'button', class: 'btn sec2 sm guestb', style: 'width:100%', onclick: () => { NFMotion.toggle(signBox, false); setTimeout(() => { const n = details.querySelector('input'); n && n.focus({ preventScroll: true }); }, 300); } }, E('si.guestS', 'Guest')))) : null;
    // --- step 3: pay
    const it = (n) => money(t0().total / n);
    const PAY = [
      ['apple', 'pay.apple', 'pay.appleS', h('span', { class: 'lg', style: 'background:#000' }, h('img', { src: BR + 'apple-pay.svg', alt: 'Apple Pay', class: 'inv', style: 'height:20px;width:auto' }))],
      ['google', 'pay.google', 'pay.googleS', h('span', { class: 'lg', style: 'background:#fff;border:1.5px solid var(--line)' }, h('img', { src: BR + 'google-pay.svg', alt: 'Google Pay', style: 'height:20px;width:auto' }))],
      ['card', 'pay.card', 'pay.cardS', h('span', { class: 'lg cards', style: 'background:#fff;border:1.5px solid var(--line)' }, h('img', { src: BR + 'visa.svg', alt: 'Visa', style: 'height:12px;width:auto' }), h('img', { src: BR + 'mastercard.svg', alt: 'Mastercard', style: 'height:14px;width:auto' }))],
      ['paypal', 'pay.paypal', 'pay.paypalS', h('span', { class: 'lg', style: 'background:#FFC439' }, h('img', { src: BR + 'paypal.svg', alt: 'PayPal', style: 'height:18px;width:auto' }))],
      ['klarna', 'pay.klarna', 'pay.klarnaS', h('span', { class: 'lg', style: 'background:#FFB3C7' }, h('img', { src: BR + 'klarna-mono.svg', alt: 'Klarna', style: 'height:14px;width:auto' })), 3],
      ['clear', 'pay.clear', 'pay.clearS', h('span', { class: 'lg', style: 'background:#B2FCE4' }, h('img', { src: BR + 'clearpay-mono.svg', alt: 'Clearpay', style: 'height:16px;width:auto' })), 4]
    ];
    const payBtn = h('button', { type: 'button', class: 'btn grow' });
    updPay = () => { const k = { apple: 'pay.btnApple', google: 'pay.btnGoogle', paypal: 'pay.btnPaypal', klarna: 'pay.btnKlarna', clear: 'pay.btnClear', card: 'pay.btn' }[C.pay]; payBtn.textContent = T(k, { x: C.pay === 'klarna' ? it(3) : C.pay === 'clear' ? it(4) : money(t0().total) }); payBtn.classList.toggle('black', C.pay === 'apple'); };
    const pays = h('div', { role: 'radiogroup', 'aria-label': T('c.payT') }, PAY.map(([k, a, b, lg, n]) => h('button', { type: 'button', role: 'radio', class: 'payo' + (C.pay === k ? ' on' : ''), 'aria-checked': String(C.pay === k), onclick: (e) => { C.pay = k; $$('.payo', pays).forEach((x) => { x.classList.toggle('on', x === e.currentTarget); x.setAttribute('aria-checked', String(x === e.currentTarget)); }); updPay(); } },
      lg, h('div', { class: 'grow' }, h('b', null, T(a)), h('small', null, n ? T(b, { x: it(n) }) : T(b))), h('span', { class: 'radio' }))));
    const side = h('div', { class: 'side' });
    drawSide = () => {
      const t = t0(); side.textContent = '';
      const rw = myReward();
      side.append(h('div', { class: 'card pad' }, h('b', null, T('o.items')),
        S.basket.map((l) => h('div', { class: 'sumr' }, h('span', { style: 'font-size:.88rem' }, l.qty + ' × ' + N(P(l.id))), h('span', { class: 'num' }, money(lineTotal(l))))),
        h('div', { class: 'hr' }),
        t.bs ? h('div', { class: 'sumr ok', style: 'margin:0' }, h('span', null, T('b.bundle', { x: '' })), h('b', { class: 'num' }, '−' + money(t.bs))) : null,
        t.rew ? h('div', { class: 'sumr ok', style: 'margin:0' }, h('span', null, rw ? rwName(rw) : T('r.opt1')), h('b', { class: 'num' }, '−' + money(t.rew))) : null,
        h('div', { class: 'sumr' }, h('span', null, S.mode === 'delivery' ? T('b.delivery') : T('b.collect')), h('b', { class: 'num' }, t.del ? money(t.del) : T('b.free'))),
        step > 1 ? h('div', { class: 'sumr' }, h('span', { class: 'mut' }, T('o.when')), h('b', null, whenText())) : null,
        saveStrip(t),
        h('div', { class: 'sumt' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, T('b.total')), h('span', { class: 'h num' }, money(t.total))),
        h('p', { class: 'fine' }, T('pay.demo'))));
      updPay && updPay();
    };
    const backStep = step === 1 ? backBar(E('x.backBasket', 'Back to basket'), '#/basket')
      : h('nav', { class: 'backbar', 'aria-label': T('gen.back') }, h('button', { type: 'button', class: 'bb-back', onclick: () => toStep(step - 1) }, svg(IC.back), h('span', null, E('x3.back', 'Back'))), h('a', { class: 'bb-home', href: '#/' }, h('span', null, E('x.home', 'Home'))));
    let main;
    if (step === 1) {
      main = h('div', { class: 'card pad' }, h('h2', { class: 'h h3', style: 'margin-bottom:12px' }, STEPS[0]), seg([['collect', T('c.collectFree')], ['delivery', T('c.deliverLU')]], S.mode, (v) => { if (S.mode === v) return; S.mode = v; save(); NFMotion.swap(where, drawWhere); NFMotion.swap(sl, drawSlots); drawSide(); slotLabel(); mini(); }, 'sq'), where, sl);
    } else if (step === 2) {
      const addrF = S.mode === 'delivery' ? fld('addr', T('c.addr'), { placeholder: T('c.addrPh'), autocomplete: 'street-address' }) : null;
      details = h('div', { class: 'card pad' }, h('h2', { class: 'h h3' }, T('c.details')), signBox,
        fld('name', T('c.name'), { autocomplete: 'given-name' }), fld('phone', T('c.phone'), { type: 'tel', inputmode: 'tel', autocomplete: 'tel' }),
        h('small', { class: 'mut' }, T('c.phoneHint')), addrF);
      main = details;
    } else {
      main = h('div', null, h('div', { class: 'card pad ckrecap' }, h('div', { class: 'row', style: 'justify-content:space-between;gap:10px' }, h('div', { class: 'grow' }, h('small', { class: 'mut', style: 'display:block' }, S.mode === 'delivery' ? T('mode.delivery') : T('mode.collect')), h('b', null, whenText())), h('button', { type: 'button', class: 'lnk', onclick: () => location.replace('#/checkout') }, T('ax.change'))),
          h('div', { class: 'row', style: 'justify-content:space-between;gap:10px;margin-top:8px' }, h('div', { class: 'grow' }, h('small', { class: 'mut', style: 'display:block' }, T('c.details')), h('b', null, C.name + ' · ' + C.phone)), h('button', { type: 'button', class: 'lnk', onclick: () => toStep(2) }, T('ax.change')))),
        h('div', { class: 'card pad sec' }, h('h2', { class: 'h h3', style: 'margin-bottom:12px' }, T('c.payT')), pays, h('p', { class: 'fine' }, T('pay.note'))));
    }
    pg.append(backStep, h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, T('c.title')), stepper),
      h('div', { class: 'two' }, h('div', null, main), side));
    drawSide();
    if (step === 1) { drawWhere(); drawSlots(); }
    updPay();
    const next = h('button', { type: 'button', class: 'btn grow ckgo' }, E('x3.continue', 'Continue'), svg(IC.arrow));
    next.onclick = () => {
      err.textContent = '';
      if (step === 1) {
        if (S.mode === 'delivery') { if (!C.pc || !pcOk()) return showErr(T('pc.bad')); if (t0().sub < NF.SHOP.minDelivery) return showErr(T('c.min', { x: money(NF.SHOP.minDelivery) })); }
        if (!C.slot) return showErr(T('c.time'));
        return toStep(2);
      }
      if (!C.name.trim()) return showErr(T('c.need', { x: T('c.name').toLowerCase() }));
      if (!/\d{10,}/.test(C.phone.replace(/\D/g, ''))) return showErr(T('c.need', { x: T('c.phone').toLowerCase() }));
      if (S.mode === 'delivery' && !C.addr.trim()) return showErr(T('c.need', { x: T('c.addr').toLowerCase() }));
      toStep(3);
    };
    payBtn.onclick = () => {
      err.textContent = '';
      if (!C.name.trim() || !/\d{10,}/.test(C.phone.replace(/\D/g, ''))) return toStep(2);
      if (!C.slot) return location.replace('#/checkout');
      payFlow(C);
    };
    setAct([h('div', { style: 'display:flex;flex-direction:column;gap:6px;width:100%' }, err, step < 3 ? next : payBtn)]);
  };
  function welcome() { if (!S.welcomed) { S.welcomed = 1; earn({ k: 'welcome', amt: 5, min: 30, exp: Date.now() + 14 * DAY }); } }
  function quickSign(kind) {
    S.user = { name: kind === 'apple' ? 'Aisha' : 'Bilal', via: kind }; welcome(); save();
    toast(T('si.done')); rerender();
  }
  function payFlow(C) {
    const t = totals();
    const box = h('div', { style: 'text-align:center;padding:24px 0' }, h('div', { class: 'skel', style: 'width:64px;height:64px;border-radius:32px;margin:0 auto' }), h('p', { class: 'lede', style: 'margin-top:14px' }, T('pay.proc')));
    sheet(T('c.payT'), box);
    setTimeout(() => {
      const n = 4180 + S.orders.length + 1;
      const days = DAYS(); const day = days.find((d) => d.k === C.day);
      const o = { dayK: C.day, n, viaChat: Date.now() - (S.chatAt || 0) < 2 * 3600e3, at: Date.now(), mode: S.mode, day: day.label, slot: C.slot, lines: S.basket.map((l) => ({ ...l })), total: t.total, pay: C.pay, name: C.name.trim(), code: 'NF-' + (Math.random().toString(36).slice(2, 6).toUpperCase()), stamp: t.sub >= NF.SHOP.stampOver };
      S.orders.unshift(o); if (S.user) { if (o.stamp) S.stamps = Math.min(RW().stamps.need, S.stamps + 1); const was = S.spent || 0; S.spent = was + t.sub; if (RW().mode === 'spend') for (let k = Math.floor(was / RW().spend.target); k < Math.floor(S.spent / RW().spend.target); k++) earn({ k: 'off', amt: RW().spend.reward }); S.points = (S.points || 0) + Math.floor(t.sub * RW().points.perPound); }
      if (S.reward) { const rr = (S.earned || []).find((x) => x.id === S.reward); if (rr && t.rew) rr.used = Date.now(); }
      S.basket = []; S.reward = ''; CK = null; Object.keys(ckFwd).forEach((k) => { ckFwd[k] = false; }); save(); badge(); closeSheet(true);
      location.replace('#/order/' + n);
    }, 1400);
  }

  /* ---------- order status ---------- */
  VIEWS.order = (pg, R) => {
    const o = S.orders.find((x) => String(x.n) === R.arg);
    if (!o) return go('#/orders');
    pg.dataset.title = T('o.title', { n: o.n });
    const age = (Date.now() - o.at) / 1000;
    const stage = age > 16 ? 2 : age > 6 ? 1 : 0;
    const keys = ['received', 'cut', 'ready'];
    const hd = o.mode === 'delivery' && stage === 2 ? 'o.h.readyD' : 'o.h.' + keys[stage];
    const sd = o.mode === 'delivery' && stage === 2 ? 'o.s.readyD' : 'o.s.' + keys[stage];
    const fresh = age < 4;
    pg.append(h('div', { class: 'narrow' },
      fresh ? h('div', { class: 'phead' }, h('div', { class: 'tick', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }), h('h1', { class: 'h h1', style: 'margin-top:12px' }, T('o.thanks', { n: o.name }))) : h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, T('o.title', { n: o.n }))),
      h('div', { class: 'live' },
        h('div', { class: 'row', style: 'justify-content:space-between;gap:12px;align-items:flex-start' },
          h('div', null, h('span', { class: 'tag pink' }, '● ' + T('o.live')), h('div', { class: 'h', style: 'font-size:1.8rem;margin-top:10px' }, T(hd)), h('p', { style: 'opacity:.85;font-size:.9rem;margin-top:6px' }, T(sd)),
            h('div', { class: 'm', style: 'font-size:.62rem;margin-top:12px;opacity:.8' }, T('o.code')), h('div', { class: 'code' }, o.code)),
          h('div', { class: 'qr', html: NFI.qr(o.code, 92) })),
        h('div', { class: 'prog' }, keys.map((k, i) => h('i', { class: i < stage ? 'on' : i === stage ? (stage === 2 ? 'on' : 'now') : '' }))),
        h('div', { class: 'progl' }, keys.map((k, i) => h('span', { class: i <= stage ? 'on' : '' }, T('st.' + k))))),
      h('div', { class: 'card pad sec' },
        h('div', { class: 'sumr' }, h('span', { class: 'mut' }, T('o.when')), h('b', null, o.day + ' · ' + o.slot.replace('-', '–'))),
        h('div', { class: 'sumr' }, h('span', { class: 'mut' }, T('o.where')), h('b', null, o.mode === 'collect' ? 'Wingate Rd' : (S.pc || 'LU'))),
        h('div', { class: 'sumr' }, h('span', { class: 'mut' }, T('o.paid')), h('b', null, T('pay.' + o.pay))),
        h('div', { class: 'hr' }),
        o.lines.map((l) => h('div', { class: 'sumr' }, h('span', { style: 'font-size:.88rem' }, l.qty + ' × ' + N(P(l.id))), h('span', { class: 'num' }, money(lineTotal(l))))),
        h('div', { class: 'sumt' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, T('b.total')), h('span', { class: 'h num' }, money(o.total)))),
      h('div', { class: 'card pad sec row gap12' }, h('div', { class: 'st on', style: 'width:44px;flex:none;color:var(--red);background:var(--p2)', html: IC.stamp }), h('b', null, o.stamp ? T('o.stamp', { n: S.stamps }) : T('o.nostamp', { x: money(NF.SHOP.stampOver) }))),
      canAdd(o) ? h('div', { class: 'card pad sec row gap12 addcard' }, h('div', { class: 'grow' }, h('b', null, E('x2.forgotT', 'Forgot something?')), h('small', { class: 'mut', style: 'display:block' }, E('x2.forgotS', 'Add to this order until {t}. No need to check out again.', { t: cutTxt(o) }))), h('button', { type: 'button', class: 'btn sm', style: 'width:auto', onclick: () => { S.addTo = o.n; save(); toast(E('x2.addingT', 'Adding to order #{n}', { n: o.n })); go('#/shop'); } }, E('x2.addItems', 'Add items'))) : null,
      o.added && o.added.length ? h('p', { class: 'fine', style: 'text-align:center' }, '＋ ' + E('x2.addedN', '{n} item(s) added after ordering', { n: o.added.reduce((a, x) => a + x.lines.reduce((b, l) => b + l.qty, 0), 0) })) : null,
      stage === 2 ? rateBox(o) : null,
      o.mode === 'collect' ? h('button', { type: 'button', class: 'btn black sec', onclick: () => showCode(o) }, E('x.showCode', 'Show at counter')) : null,
      o.mode === 'delivery' && stage === 2 ? etaBox() : null,
      o.viaChat ? h('p', { class: 'fine', style: 'text-align:center' }, '💬 ' + E('x.viaChat', 'Started with the Nasons Assistant')) : null,
      h('div', { class: 'grid2 sec' }, h('button', { type: 'button', class: 'btn sec2', onclick: () => again(o) }, T('o.again')), h('a', { class: 'btn', href: '#/cook' }, T('o.tryRecipe'))),
      h('div', { class: 'grid2', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn sec2 sm', style: 'width:100%', onclick: () => receipt(o) }, E('x.receipt', 'Receipt')), h('button', { type: 'button', class: 'btn sec2 sm', style: 'width:100%', onclick: () => problem(o) }, E('x.problem', 'Report a problem')))));
    if (stage < 2) setTimeout(() => { if (location.hash === '#/order/' + o.n) rerender(); }, stage === 0 ? (6 - age) * 1000 + 50 : (16 - age) * 1000 + 50);
  };
  function again(o) { const ok = o.lines.filter((l) => !(NF.isOff && NF.isOff(l.id)) && NF.PRODUCTS.some((p) => p.id === l.id)); ok.forEach((l) => addLine(l.id, l.qty, l.o, { quiet: true })); toast(T('os.again') + (ok.length < o.lines.length ? ' · ' + E('x.someOff', 'Some items aren’t available right now') : '')); go('#/basket'); }
  VIEWS.orders = (pg) => {
    pg.dataset.title = T('os.title');
    pg.append(h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, T('os.title')), h('p', { class: 'lede' }, T('os.lede'))));
    if (!S.orders.length) { pg.append(h('div', { class: 'card narrow', style: 'text-align:center;overflow:hidden' }, window.NFPhoto ? NFPhoto.img('empty-orders', { w: 700, cls: 'emptyph2', credit: true }) : null, h('div', { class: 'pad' }, h('b', null, T('os.none')), h('p', { class: 'lede' }, T('os.noneL')), h('a', { class: 'btn', href: '#/shop', style: 'margin-top:14px' }, T('b.shop'))))); return; }
    const act = activeOrder();
    if (act) pg.append(h('div', { class: 'narrow', style: 'margin-bottom:14px' }, timeline(act)));
    pg.append(h('div', { class: 'narrow' }, S.orders.map((o) => h('div', { class: 'card pad', style: 'margin-bottom:10px' },
      h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, T('o.title', { n: o.n })), h('b', { class: 'num' }, money(o.total))),
      h('small', { class: 'mut' }, o.day + ' · ' + o.slot.replace('-', '–') + ' · ' + o.lines.map((l) => N(P(l.id))).join(', ')),
      o.rating ? h('small', { class: 'rated', 'aria-label': E('x2.ratedA', 'You rated this {n} out of 5', { n: o.rating.stars }) }, '★'.repeat(o.rating.stars) + '☆'.repeat(5 - o.rating.stars) + (o.rating.tags.length ? ' · ' + o.rating.tags.map((k) => E('x2.tag.' + k, TAGS[k])).join(', ') : '')) : (o.demo || (Date.now() - o.at) / 1000 > 16) ? h('button', { type: 'button', class: 'lnk', style: 'min-height:36px;font-size:.85rem', onclick: () => sheet(E('x2.rateT', 'How was order #{n}?', { n: o.n }), rateBox(o, true)) }, '☆ ' + E('x2.rateBtn', 'Rate this order')) : null,
      h('div', { class: 'grid2', style: 'margin-top:10px' }, h('a', { class: 'btn sm sec2', style: 'width:100%', href: '#/order/' + o.n }, T('o.track')), h('button', { type: 'button', class: 'btn sm', style: 'width:100%', onclick: () => again(o) }, T('o.again')))))));
  };

  /* ---------- cook ---------- */
  VIEWS.cook = (pg, R) => {
    if (window.NFCook && NFCook.view) return NFCook.view(pg, R);   // Cook with Nasons (cook.js): recipe book, scaling, no-waste packs
    pg.dataset.title = T('nav.cook');
    const q = R.q.get('q') || '';
    let rec = R.arg ? NF.RECIPES.find((r) => r.id === R.arg) : null, sure = true;
    if (!rec && q) { const f = findRecipe(q); if (f) { rec = f.r; sure = f.sure; } }
    const n0 = +(R.q.get('n') || peopleIn(q) || (rec && rec.serves) || 4);
    const inp = h('input', { class: 'inp', value: q, placeholder: T('home.cookPh'), 'aria-label': T('home.cookT'), enterkeyhint: 'go' });
    pg.append(h('div', { class: 'phead' }, h('div', { class: 'eyebrow' }, T('k.eyebrow')), h('h1', { class: 'h hero', style: 'margin-top:6px' }, T('k.t1'), ' ', h('span', { class: 'red' }, T('k.t2'))), h('p', { class: 'lede' }, T('k.lede'))),
      h('div', { class: 'narrow' }, h('form', { class: 'cookbox', style: 'margin-top:8px', onsubmit: (e) => { e.preventDefault(); go('#/cook?q=' + encodeURIComponent(inp.value)); } }, h('div', { style: 'display:flex;gap:8px' }, inp, h('button', { type: 'submit', 'aria-label': T('home.go'), style: 'width:52px;flex:none;border-radius:12px;background:var(--g-grad);color:var(--paper);display:flex;align-items:center;justify-content:center' }, svg(IC.arrow))))));
    if (q && !rec) pg.append(h('div', { class: 'card pad sec narrow' }, h('b', null, T('k.no')), h('p', { class: 'lede' }, T('k.noL')), h('button', { type: 'button', class: 'btn sm sec2', style: 'margin-top:10px', onclick: () => NFChat.open(q) }, T('chat.fab'))));
    if (!rec) { pg.append(h('div', { class: 'sec' }, h('div', { class: 'sech' }, h('h2', { class: 'h h2' }, T('k.pick'))), recipeCards())); return; }
    pg.dataset.title = N(rec);
    const body = h('div', { class: 'sec' });
    let n = n0; const skip = new Set();
    const draw = () => {
      body.textContent = '';
      const lines = scaleRecipe(rec, n);
      const tot = lines.reduce((a, l, i) => a + (skip.has(i) ? 0 : unitPrice(P(l.id), l.o) * l.qty), 0);
      const people = h('div', { class: 'step' }, h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => { n = Math.max(1, n - 1); draw(); } }, '−'), h('b', { class: 'num' }, n), h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { n = Math.min(200, n + 1); draw(); } }, '+'));
      body.append(...[
        !sure && q ? h('div', { class: 'card pad', style: 'margin-bottom:12px' }, T('k.didMean'), ' ', h('b', null, N(rec)), '?') : null,
        h('div', { class: 'two' },
          h('div', null,
            h('div', { class: 'card', style: 'overflow:hidden' },
              h('div', { class: 'rc', style: 'max-width:none;border:0;border-radius:0' }, h('div', { class: 'ri', style: 'height:200px' }, rec.img ? h('img', { src: 'img/' + rec.img + '.webp', alt: '', class: 'cut' }) : h('span', { html: NFI.ILL[rec.ill](), style: 'display:contents' }))),
              h('div', { class: 'pad' }, h('h2', { class: 'h h2' }, N(rec)), more(S.lang === 'ur' && rec.blurbUr ? rec.blurbUr : rec.blurb, 2),
                h('div', { class: 'row', style: 'justify-content:space-between;margin-top:12px' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, T('k.people')), people))),
            h('div', { class: 'card pad sec' }, h('b', null, T('k.forN', { n, d: S.mode === 'collect' ? T('gen.today') : T('gen.tomorrow') })), h('small', { class: 'mut', style: 'display:block' }, T('k.have')),
              lines.map((l, i) => { const p = P(l.id); return h('label', { class: 'li', style: 'cursor:pointer' + (skip.has(i) ? ';opacity:.5' : '') },
                h('input', { type: 'checkbox', checked: !skip.has(i) || null, style: 'width:22px;height:22px;accent-color:var(--g)', onchange: (e) => { e.target.checked ? skip.delete(i) : skip.add(i); draw(); } }),
                h('span', { class: 'thumb' }, pimg(p)), h('span', { class: 'grow' }, h('b', null, (l.qty > 1 ? l.qty + ' × ' : '') + N(p)), h('small', null, describe(p, l.o))), h('b', { class: 'num' }, money(unitPrice(p, l.o) * l.qty))); }))),
          h('div', { class: 'side' },
            h('div', { class: 'card pad' }, h('span', { class: 'eyebrow', style: 'color:var(--red)' }, T('k.tip')), h('p', { style: 'margin-top:4px' }, S.lang === 'ur' && rec.tipUr ? rec.tipUr : rec.tip)),
            h('div', { class: 'card pad sec' }, h('h3', { class: 'h h3' }, T('k.steps')), (() => { const ol = h('ol', { style: 'padding-inline-start:20px;margin-top:8px;display:grid;gap:8px' }, ((S.lang === 'ur' && rec.stepsUr) || rec.steps).map((s) => h('li', null, s))); const w = h('div', { class: 'more', style: 'max-height:7.5em' }, ol); const b = h('button', { type: 'button', class: 'morebtn', 'aria-expanded': 'false', onclick: () => { const o = b.getAttribute('aria-expanded') === 'true'; w.style.maxHeight = o ? '7.5em' : w.scrollHeight + 'px'; b.setAttribute('aria-expanded', String(!o)); b.textContent = T(o ? 'gen.more' : 'gen.less'); } }, T('gen.more')); return h('div', null, w, b); })())))].filter(Boolean));
      setAct([h('button', { type: 'button', class: 'btn grow', disabled: tot ? null : true, onclick: (e) => { let k = 0; lines.forEach((l, i) => { if (!skip.has(i)) { addLine(l.id, l.qty, l.o, { quiet: true }); k++; } }); fly(e.currentTarget, P(lines[0].id)); toast(T('k.addedAll', { n: k, p: n })); } }, T('k.addAll', { x: money(tot) }))]);
    };
    pg.append(body); draw();
  };

  /* ---------- offers ---------- */
  VIEWS.offers = (pg) => {
    pg.dataset.title = T('f.title');
    const tog = h('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': String(S.ram), 'aria-label': T('f.ram'), onclick: () => { S.ram = !S.ram; save(); toast(T(S.ram ? 'f.ramOn' : 'f.ramOff')); rerender(); } });
    const mine = myRewards();
    pg.append(h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, T('f.title')), h('p', { class: 'lede' }, T('f.lede'))),
      h('div', { class: 'narrow' },
        rewardsTile(),
        mine.length ? h('div', { class: 'sec' }, h('h2', { class: 'h h2', style: 'margin-bottom:10px' }, E('x4.yours', 'Yours to use')), mine.map(yourCard)) : null,
        h('div', { class: 'card pad setrow sec', id: 'ramadan', style: 'border:1px solid var(--line)' }, h('div', { class: 'grow' }, h('b', null, T('f.ram')), h('small', null, T('f.ramS'))), tog),
        S.ram ? ramadanBlock() : null,
        S.ram ? h('div', { class: 'sec' }, h('h2', { class: 'h h2', style: 'margin-bottom:10px' }, T('ram.bundles')), NF.IFTAR.map((b) => bundleCard(b, true))) : null,
        S.ram ? eidPlanner() : null,
        bundlesSection(),
        h('div', { class: 'sec', id: 'deals' }, h('div', { class: 'sech' }, h('h2', { class: 'h h2' }, E('x4.deals', 'Deals')), h('span', { class: 'tag pink' }, E('x4.examples', 'Examples'))),
          h('p', { class: 'fine', style: 'margin:-2px 0 10px' }, E('x4.exampleNote', 'These are example offers to show how deals will look. Real offers will be set by Nasons.')),
          h('div', { class: 'offgrid' }, NF.OFFERS.filter((o) => !o.ramadan || S.ram).map(offerCard))),
        S.notify.length ? h('div', { class: 'card pad sec' }, h('b', null, '🔔 ' + E('x.alerts', 'Back-in-stock alerts')), S.notify.map((id) => h('div', { class: 'li' }, h('span', { class: 'thumb' }, pimg(P(id))), h('b', { class: 'grow' }, N(P(id))), h('button', { type: 'button', class: 'x', 'aria-label': T('b.remove', { x: N(P(id)) }), onclick: () => { S.notify = S.notify.filter((x) => x !== id); save(); rerender(); } }, svg(IC.x))))) : null,
        h('div', { class: 'sec' }, h('h2', { class: 'h h2', style: 'margin-bottom:10px' }, E('x4.news', 'From the shop')), feedList())));
    const hs = location.hash.split('#')[2]; if (hs) setTimeout(() => { const t = document.getElementById(hs); t && t.scrollIntoView({ block: 'start', behavior: S.a11y.rm ? 'auto' : 'smooth' }); }, 120);
  };
  function feedList() {
    const items = NF.FEED.map((f) => h('article', { class: 'post rise' },
      h('div', { class: 'pim' }, f.img ? h('img', { src: 'img/' + f.img + '.webp', alt: '', loading: 'lazy' }) : h('span', { html: NFI.ILL[f.ill](), style: 'display:contents' })),
      h('div', { class: 'pb' }, h('span', { class: 'tag' + (f.kind === 'offer' ? ' red' : f.kind === 'recipe' ? ' pink' : '') }, T('kind.' + f.kind)), h('h3', null, S.lang === 'ur' ? f.ur : f.en), h('p', null, S.lang === 'ur' && f.bodyUr ? f.bodyUr : f.body),
        f.link ? h('a', { class: 'lnk', href: '#/' + f.link }, T('f.open') + ' →') : null)));
    if (items.length <= 3) return h('div', null, items);
    const rest = h('div', { class: 'collapse' }, items.slice(3));
    const b = h('button', { type: 'button', class: 'morebtn', 'aria-expanded': 'false', onclick: () => { const o = b.getAttribute('aria-expanded') === 'true'; expand(rest, !o); b.setAttribute('aria-expanded', String(!o)); b.textContent = o ? E('x4.moreNews', 'Show {n} more', { n: items.length - 3 }) : T('gen.less'); } }, E('x4.moreNews', 'Show {n} more', { n: items.length - 3 }));
    return h('div', null, items.slice(0, 3), rest, b);
  }
  // smooth open/close of any block (height + fade); reduced motion = instant
  function expand(el, open) {
    const rm = S.a11y.rm || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) { el.classList.toggle('open', open); el.style.height = open ? 'auto' : '0px'; return; }
    const from = el.getBoundingClientRect().height; el.classList.toggle('open', open);
    el.style.height = 'auto'; const to = open ? el.scrollHeight : 0;
    el.style.height = from + 'px'; void el.offsetHeight; el.style.height = to + 'px';
    clearTimeout(el._t); el._t = setTimeout(() => { if (open) el.style.height = 'auto'; }, 360);
  }

  /* ---------- rewards (stamps / spend / points, switch in NF.REWARDS.mode) ---------- */
  const RW = () => NF.REWARDS || { mode: 'stamps', stamps: { need: 10, minOrder: 20, reward: 10 }, expiryDays: 30 };
  const DAY = 864e5;
  function myRewards() { const now = Date.now(); return (S.earned || []).filter((r) => !r.used && r.exp > now); }
  function myReward() {
    if (S.reward === 'off10' || S.reward === 'kg1') { earn(S.reward === 'off10' ? { k: 'off', amt: 10 } : { k: 'kg', pid: 'breast' }); S.reward = (S.earned[S.earned.length - 1] || {}).id || ''; save(); }
    return myRewards().find((r) => r.id === S.reward) || null;
  }
  function earn(r) {
    const p = r.k === 'kg' ? P(r.pid || 'breast') : null;
    const o = Object.assign({ id: 'rw' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), min: 0, exp: Date.now() + RW().expiryDays * DAY, at: Date.now() }, r);
    if (p) o.amt = Math.round(unitPrice(p, Object.assign(defOpts(p), { w: 1 })) * 100) / 100;
    S.earned = (S.earned || []).concat(o); save(); offersBadge(); return o;
  }
  function rwName(r) {
    if (r.k === 'kg') return E('x4.rwKg', 'Free 1kg of {x}', { x: N(P(r.pid || 'breast')) });
    if (r.k === 'welcome') return E('x4.rwWelcome', '£{a} off your next order over £{m}', { a: r.amt, m: r.min });
    return E('x4.rwOff', '£{a} off your order', { a: r.amt });
  }
  const fmtD = (t) => new Date(t).toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { day: 'numeric', month: 'short' });
  function useReward(r) {
    if (r.k === 'kg' && !S.basket.some((l) => l.id === (r.pid || 'breast'))) addLine(r.pid || 'breast', 1, { w: 1 }, { quiet: true });
    S.reward = r.id; save(); toast(E('x4.applied', 'Applied to your basket: {x}', { x: rwName(r) })); offersBadge(); rerender();
  }
  function yourCard(r) {
    const on = S.reward === r.id; const sub = subtotal(); const short = sub < (r.min || 0);
    return h('div', { class: 'card pad yours' + (on ? ' on' : '') },
      h('div', { class: 'row', style: 'gap:8px;justify-content:space-between;align-items:flex-start' }, h('span', { class: 'tag g' }, E('x4.yoursTag', 'Yours')), h('small', { class: 'mut' }, E('x4.useBy', 'Use by {d}', { d: fmtD(r.exp) }))),
      h('b', { class: 'yt' }, rwName(r)),
      r.min ? h('small', { class: 'mut', style: 'display:block' }, short ? E('x4.minLeft', 'Add {x} more to use it', { x: money(r.min - sub) }) : E('x4.minOk', 'Your basket qualifies')) : null,
      h('div', { class: 'row', style: 'gap:8px;margin-top:10px;flex-wrap:wrap' },
        on ? h('span', { class: 'ok', style: 'margin:0' }, '✓ ' + E('x4.inBasket', 'In your basket')) : h('button', { type: 'button', class: 'btn sm', style: 'width:auto', onclick: () => useReward(r) }, E('x4.useIt', 'Use it')),
        on ? h('button', { type: 'button', class: 'lnk', onclick: () => { S.reward = ''; save(); offersBadge(); rerender(); } }, E('x4.remove', 'Remove')) : null));
  }
  function rwProgress() {
    const R = RW(), m = R.mode;
    if (m === 'spend') { const sp = S.spent || 0, t = R.spend.target; return { m, have: sp % t, need: t, label: E('x4.spendL', '£{x} to your next £{r} off', { x: (t - sp % t).toFixed(2), r: R.spend.reward }) }; }
    if (m === 'points') { const pts = S.points || 0; const tiers = R.points.tiers; let tier = tiers[0]; tiers.forEach((x) => { if (pts >= x[1]) tier = x; }); const nx = tiers.find((x) => x[1] > pts); return { m, pts, tier: tier[0], next: nx, label: nx ? E('x4.ptsL', '{n} points to {t}', { n: nx[1] - pts, t: nx[0] }) : E('x4.ptsTop', 'Top tier') }; }
    const need = R.stamps.need; return { m: 'stamps', have: S.stamps, need, label: T('home.stampsL', { n: S.stamps, left: Math.max(0, need - S.stamps) }) };
  }
  function rewardsTile() {
    const g = rwProgress(), guest = !S.user;
    const vis = g.m === 'stamps' ? h('div', { class: 'rwst' }, [...Array(g.need)].map((_, i) => h('i', { class: 'st' + (!guest && i < g.have ? ' on' : ''), html: !guest && i < g.have ? IC.stamp : '' })))
      : g.m === 'spend' ? h('div', { class: 'bar rwbar' }, h('i', { style: 'width:' + (guest ? 0 : Math.min(100, g.have / g.need * 100)) + '%' }))
      : h('div', { class: 'rwpts' }, h('b', { class: 'h num' }, guest ? '0' : String(g.pts)), h('span', null, E('x4.points', 'points')), h('span', { class: 'tag' }, guest ? RW().points.tiers[0][0] : g.tier));
    return h('button', { type: 'button', class: 'rwtile rise', onclick: rewardsPop, 'aria-haspopup': 'dialog' },
      window.NFPhoto ? NFPhoto.img('rewards', { w: 900, cls: 'rwbg' }) : null,
      h('div', { class: 'rwin' },
        h('div', { class: 'row', style: 'justify-content:space-between;gap:8px' }, h('span', { class: 'eyebrow', style: 'color:var(--pink)' }, T('r.title')), h('span', { class: 'rwinfo' }, svg(IC.info), E('x4.how', 'How it works'))),
        h('b', { class: 'h rwh' }, guest ? E('x4.signCollect', 'Sign in to start collecting') : g.label),
        vis,
        guest ? h('span', { class: 'btn sm rwsign', role: 'presentation' }, T('acc.signin')) : null));
  }
  function rewardsPop() {
    const R = RW(), g = rwProgress();
    const how = g.m === 'spend' ? [E('x4.spH1', 'Every £1 you spend counts, collection or delivery.'), E('x4.spH2', 'Reach £{t} and you get £{r} off, added to your offers.', { t: R.spend.target, r: R.spend.reward }), E('x4.spH3', 'Your progress carries on to the next £{t}.', { t: R.spend.target })]
      : g.m === 'points' ? [E('x4.ptH1', '{n} point for every £1 you spend.', { n: R.points.perPound }), E('x4.ptH2', '{p} points = £{v} off, whenever you like.', { p: R.points.redeem[0], v: R.points.redeem[1] }), E('x4.ptH3', 'Silver and Gold members get early access to Eid pre-orders.')]
      : [T('r.h1'), T('r.h2'), T('r.h3')];
    const full = g.m === 'stamps' && S.stamps >= R.stamps.need, canPts = g.m === 'points' && (S.points || 0) >= R.points.redeem[0];
    const body = h('div', null,
      window.NFPhoto ? NFPhoto.img('rewards', { w: 900, cls: 'popph', credit: true }) : null,
      !S.user ? h('div', { class: 'card pad', style: 'margin-bottom:12px' }, h('b', null, E('x4.signCollect', 'Sign in to start collecting')), h('p', { class: 'mut', style: 'margin:4px 0 10px;font-size:.9rem' }, E('x4.guestNote', 'Guest orders don’t collect rewards. It takes a minute.')), h('button', { type: 'button', class: 'btn', onclick: () => { closeSheet(); setTimeout(() => signIn(), 200); } }, T('acc.signin'))) : null,
      full ? h('div', { class: 'card pad', style: 'margin-bottom:12px' }, h('b', null, T('r.choose')), h('div', { class: 'grid2', style: 'margin-top:10px' }, [['off', 'r.opt1'], ['kg', 'r.opt2']].map(([k, t], i) => h('button', { type: 'button', class: 'btn sm' + (i ? ' sec2' : ''), style: 'width:100%', onclick: () => { earn(k === 'off' ? { k: 'off', amt: R.stamps.reward } : { k: 'kg', pid: 'breast' }); S.stamps = 0; save(); closeSheet(); toast(T('r.claimed')); rerender(); } }, T(t))))) : null,
      canPts ? h('button', { type: 'button', class: 'btn', style: 'margin-bottom:12px', onclick: () => { S.points -= R.points.redeem[0]; earn({ k: 'off', amt: R.points.redeem[1] }); save(); closeSheet(); toast(T('r.claimed')); rerender(); } }, E('x4.redeem', 'Swap {p} points for £{v} off', { p: R.points.redeem[0], v: R.points.redeem[1] })) : null,
      h('h3', { class: 'h h3' }, T('r.how')), h('ul', { class: 'ticks' }, how.map((x) => h('li', null, x))),
      h('details', { class: 'terms' }, h('summary', null, E('x4.terms', 'Terms')), h('p', { class: 'fine' }, E('x4.rwTerms', 'Demo scheme. Rewards last {d} days from when you earn them and can’t be swapped for cash. One reward per order. Nasons may change the scheme with notice.', { d: R.expiryDays }))));
    sheet(T('r.title'), body, { pop: true });
  }
  function offersBadge() {
    const n = myRewards().filter((r) => r.id !== S.reward).length;
    $$('#tabs a[data-r="offers"] .badge, #dnav a[data-r="offers"] .badge').forEach((b) => { b.textContent = n; b.hidden = !n; });
  }
  function offerState(o) {
    const d = new Date().getDay();
    if (o.days) { const on = o.days.includes(d); const name = new Date(2024, 0, 7 + o.days[0]).toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'long' }); return on ? [1, E('x4.onToday', 'On today')] : [0, E('x4.backOn', 'Back on {d}', { d: name })]; }
    if (o.ramadan) return ramInfo().inRam ? [1, E('x4.onNow', 'On now')] : [0, E('x4.duringRam', 'During Ramadan')];
    if (o.first) return S.orders.some((x) => !x.demo) ? [0, E('x4.used', 'Used')] : [1, E('x4.forYou', 'For you')];
    if (o.spend) { const sub = subtotal(); return sub >= o.spend ? [1, E('x4.unlocked', 'Unlocked')] : [1, E('x4.toGo', '{x} to go', { x: money(o.spend - sub) })]; }
    return [1, E('x4.onNow', 'On now')];
  }
  function offerCard(o) {
    const [live, st] = offerState(o);
    return h('article', { class: 'card offcard rise' + (live ? '' : ' off') },
      window.NFPhoto ? NFPhoto.img(o.photo, { w: 700, cls: 'offph', credit: true }) : null,
      h('div', { class: 'pad' },
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, h('span', { class: 'tag ' + (live ? 'g' : '') }, st), o.example ? h('span', { class: 'tag pink' }, E('x4.example', 'Example')) : null),
        h('h3', { class: 'h h3', style: 'margin-top:8px' }, E('x4.o.' + o.id, o.t)), h('p', { class: 'mut', style: 'font-size:.9rem;margin-top:4px' }, E('x4.o.' + o.id + '.s', o.s)),
        more(E('x4.o.' + o.id + '.terms', o.terms), 0),
        h('a', { class: 'btn sm sec2', style: 'margin-top:8px', href: '#/' + o.link }, E('x4.shopOffer', 'Shop this offer'))));
  }

  /* ---------- bundles: type, short description, pitch, what's inside, add with your own amounts ---------- */
  const KIND = (k) => ({ recipe: E('x4.kRecipe', 'Recipe bundle'), basics: E('x4.kBasics', 'Basics'), party: E('x4.kParty', 'Party pack') })[k] || E('x4.kBasics', 'Basics');
  const bItems = (b) => b.items.map(([id, q, w]) => { const p = P(id); const o = defOpts(p); if (w && p.unit === 'kg') o.w = w; return { p, o, qty: p.unit === 'kg' ? 1 : (q || 1) }; }).filter((x) => x.p);
  function bundleFull(b) { return bItems(b).reduce((a, x) => a + unitPrice(x.p, x.o) * x.qty, 0); }
  const bPrice = (b) => b.price != null ? b.price : bundleFull(b) - (b.save || 0);
  function bundleCard(b, iftar) {
    const full = bundleFull(b), price = bPrice(b);
    const its = bItems(b); const qs = its.map((x) => x.qty);
    const quick = () => { its.forEach((x, i) => { if (qs[i] > 0) addLine(x.p.id, qs[i], x.o, { quiet: true }); }); buzz(); toast(T('gen.added') + ' · ' + N(b)); };
    const list = h('div', { class: 'bin' });
    const tot = h('b', { class: 'num' });
    const recalc = () => { const t = its.reduce((a, x, i) => a + unitPrice(x.p, x.o) * qs[i], 0); const same = qs.every((q, i) => q === its[i].qty); tot.textContent = money(same ? price : t); note.textContent = same ? E('x4.bundlePrice', 'Bundle price, you save {x}', { x: money(Math.max(0, full - price)) }) : E('x4.custom', 'Changed amounts: normal prices apply'); };
    const note = h('small', { class: 'mut' });
    its.forEach((x, i) => {
      const n = h('b', { class: 'num' }, qs[i]);
      const row = h('div', { class: 'bli' },
        h('span', { class: 'thumb' }, pimg(x.p)),
        h('div', { class: 'grow' }, h('b', null, N(x.p)), h('small', { class: 'mut', style: 'display:block' }, [describe(x.p, x.o), money(unitPrice(x.p, x.o)) + ' ' + E('x4.each', 'each')].filter(Boolean).join(' · '))),
        h('div', { class: 'step sm' }, h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => { qs[i] = Math.max(0, qs[i] - 1); n.textContent = qs[i]; row.classList.toggle('gone', !qs[i]); recalc(); } }, '−'), n, h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { qs[i] = Math.min(20, qs[i] + 1); n.textContent = qs[i]; row.classList.remove('gone'); recalc(); } }, '+')),
        h('button', { type: 'button', class: 'x', 'aria-label': T('b.remove', { x: N(x.p) }), onclick: () => { qs[i] = 0; n.textContent = 0; row.classList.add('gone'); recalc(); } }, svg(IC.x)));
      list.append(row);
    });
    recalc();
    const inside = h('div', { class: 'collapse' }, list,
      h('div', { class: 'sumt', style: 'margin-top:8px' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, T('b.total')), tot), note,
      b.recipe ? h('a', { class: 'lnk', href: '#/cook/' + b.recipe, style: 'display:flex' }, E('x4.seeRecipe', 'See the recipe') + ' →') : null,
      h('button', { type: 'button', class: 'btn', style: 'margin-top:10px', onclick: (e) => { quick(); fly(e.currentTarget, its[0].p); } }, E('x4.addBundle', 'Add bundle to basket')));
    const tg = h('button', { type: 'button', class: 'bsee', 'aria-expanded': 'false', onclick: () => { const o = tg.getAttribute('aria-expanded') === 'true'; expand(inside, !o); tg.setAttribute('aria-expanded', String(!o)); } }, h('span', null, E('x4.inside', 'See what’s inside')), h('span', { class: 'car', 'aria-hidden': 'true' }, '▾'));
    return h('div', { class: 'card pad bcard', id: 'b-' + b.id },
      h('div', { class: 'row', style: 'justify-content:space-between;gap:8px;align-items:flex-start' }, h('div', { class: 'grow' }, h('span', { class: 'tag g' }, KIND(b.kind)), h('h3', { class: 'h h3', style: 'margin-top:8px' }, N(b))), h('span', { class: 'tag red', style: 'flex:none' }, T('ram.save', { x: money(Math.max(0, full - price)) }))),
      h('p', { style: 'font-size:.92rem;margin-top:6px' }, E('bdesc.' + b.id, b.desc || '')),
      b.pitch ? h('p', { class: 'pitch' }, E('bpitch.' + b.id, b.pitch)) : null,
      h('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap' }, its.map((x) => h('span', { class: 'thumb', style: 'width:44px;height:44px', title: N(x.p) }, pimg(x.p)))),
      iftar ? h('small', { class: 'mut', style: 'display:block;margin-top:6px' }, T('ram.for', { n: b.people })) : null,
      h('div', { class: 'row', style: 'justify-content:space-between;margin-top:10px;gap:8px;flex-wrap:wrap' }, h('span', null, h('b', { class: 'num' }, money(price)), ' ', h('span', { class: 'strike num' }, money(full))),
        h('button', { type: 'button', class: 'btn sm', style: 'width:auto', onclick: (e) => { quick(); fly(e.currentTarget, its[0].p); } }, E('x4.quickAdd', 'Quick add'))),
      tg, inside);
  }
  function bundlesSection() {
    return h('div', { class: 'sec', id: 'bundles' }, h('h2', { class: 'h h2', style: 'margin-bottom:10px' }, E('x.bundles', 'Bundles')), NF.BUNDLES.map((b) => bundleCard(b, false)));
  }

  /* ---------- Ramadan & Eid: real Luton times for today (Europe/London) ---------- */
  const LUTON = { lat: 51.8787, lng: -0.4200 };
  function sunTimes(date) {
    // NOAA solar position; returns UTC hours for Fajr (sun 18° below, Muslim World League) and Maghrib (sunset, 0.833°)
    const d0 = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    const n = d0 / DAY + 2440587.5 - 2451545.0;
    const L = (280.46 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI / 180, eps = (23.439 - 0.0000004 * n) * Math.PI / 180;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    let ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * 180 / Math.PI; ra = ((ra % 360) + 360) % 360;
    let eot = (L - ra); if (eot > 180) eot -= 360; if (eot < -180) eot += 360; eot *= 4; // minutes
    const noon = 12 - LUTON.lng / 15 - eot / 60;
    const phi = LUTON.lat * Math.PI / 180;
    const ha = (alt) => { const c = (Math.sin(-alt * Math.PI / 180) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)); return c > 1 || c < -1 ? null : Math.acos(c) * 180 / Math.PI / 15; };
    const hf = ha(18), hs = ha(0.833);
    const at = (hrs) => hrs == null ? null : new Date(d0 - 12 * 3600e3 + hrs * 3600e3);
    return { fajr: at(hf == null ? noon - 12 + 1.5 : noon - hf), maghrib: at(noon + hs) };
  }
  const hm = (dt) => dt ? dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) : '–';
  function hijri(dt) {
    try { const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/London' }).formatToParts(dt); const g = (t) => +((p.find((x) => x.type === t) || {}).value || '').replace(/\D/g, ''); return { d: g('day'), m: g('month'), y: g('year') }; } catch (e) { return null; }
  }
  let ramCache = null;
  function ramInfo() {
    const today = new Date(); const key = today.toDateString();
    if (ramCache && ramCache.key === key) return ramCache;
    const H = hijri(today); let start = null, eidF = null, eidA = null;
    for (let i = 0; i < 420 && (!start || !eidF || !eidA); i++) { const d = new Date(today.getTime() + i * DAY); const x = hijri(d); if (!x) break; if (!start && x.m === 9 && x.d === 1) start = d; if (!eidF && x.m === 10 && x.d === 1) eidF = d; if (!eidA && x.m === 12 && x.d === 10) eidA = d; }
    if (!H) { start = new Date(2027, 1, 8); eidF = new Date(2027, 2, 10); eidA = new Date(2027, 4, 16); }  // fallback (expected dates)
    const inRam = !!H && H.m === 9;
    const eidSoon = (H && ((H.m === 9 && H.d >= 20) || (H.m === 10 && H.d <= 3) || (H.m === 12 && H.d <= 13))) || false;
    const daysTo = start ? Math.round((new Date(start.toDateString()) - new Date(key)) / DAY) : null;
    ramCache = { key, H, inRam, day: inRam ? H.d : 0, start, daysTo, eidF, eidA, eidSoon };
    return ramCache;
  }
  function ramadanBlock() {
    const R = ramInfo(); const now = new Date();
    const t = sunTimes(now), tm = sunTimes(new Date(now.getTime() + DAY));
    const first = R.start ? sunTimes(R.start) : null;
    const cd = h('div', { class: 'cd num' }); const cdl = h('div', { class: 'm', style: 'margin-top:8px;font-size:.7rem' });
    const tick = () => {
      if (!cd.isConnected) return;
      const n = new Date(); let target, lab;
      if (R.inRam) {
        if (n < t.fajr) { target = t.fajr; lab = E('x4.suhoorIn', 'Suhoor ends in'); } else if (n < t.maghrib) { target = t.maghrib; lab = T('ram.iftarIn'); } else { target = tm.fajr; lab = E('x4.suhoorIn', 'Suhoor ends in'); }
      } else if (R.start) { target = first.fajr; lab = E('x4.firstFastIn', 'First fast begins in'); }
      let s2 = Math.max(0, Math.floor((target - n) / 1000));
      cdl.textContent = lab;
      cd.textContent = s2 > 2 * 86400 ? E('x4.days', '{n} days', { n: Math.ceil(s2 / 86400) }) : [Math.floor(s2 / 3600), Math.floor(s2 / 60) % 60, s2 % 60].map((x) => String(x).padStart(2, '0')).join(':');
      setTimeout(tick, 1000);
    };
    setTimeout(tick, 0);
    const startTxt = R.start ? R.start.toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' }) : '';
    const times = R.inRam ? [[E('x4.suhoorEnds', 'Suhoor ends'), hm(now < t.maghrib ? t.fajr : tm.fajr)], [E('x4.iftar', 'Iftar'), hm(t.maghrib)]]
      : [[E('x4.suhoorEnds', 'Suhoor ends'), hm(first && first.fajr)], [E('x4.iftar', 'Iftar'), hm(first && first.maghrib)]];
    // pre-order slot: collect in the hours before iftar
    const ifH = (R.inRam ? t.maghrib : first && first.maghrib);
    const ifHour = ifH ? +hm(ifH).slice(0, 2) : 16;
    const slotsB4 = [ifHour - 3, ifHour - 2, ifHour - 1].filter((x) => x >= NF.SHOP.open[0] + 1 && x < NF.SHOP.open[1]);
    return h('div', { class: 'ramadan' },
      window.NFPhoto ? NFPhoto.img('ramadan', { w: 900, cls: 'ramph' }) : null,
      h('div', { class: 'ramin' },
        svg('<svg class="moon" viewBox="0 0 86 110"><g class="lantern"><path d="M43 0v14" stroke="#F4B9A9" stroke-width="2"/><path d="M33 16h20l4 8v36l-4 8H33l-4-8V24z" fill="#D23A1E"/><path d="M36 28h14v30H36z" fill="#F7D48A" class="twinkle"/></g><path d="M70 74a18 18 0 1 1-12-30 14 14 0 1 0 12 30z" fill="#F2EDE3"/></svg>', 'x'),
        h('div', { class: 'eyebrow', style: 'color:var(--pink)' }, R.inRam ? E('x4.ramDay', 'Ramadan · day {n}', { n: R.day }) : T('ram.eyebrow')),
        R.inRam ? null : h('div', { class: 'h ramsoon' }, R.daysTo != null ? E('x4.ramIn', 'Ramadan starts in {n} days', { n: R.daysTo }) : ''),
        R.inRam ? null : h('small', { class: 'ramexp' }, E('x4.ramExp', 'Expected {d}, subject to moon sighting.', { d: startTxt })),
        cdl, cd,
        h('div', { class: 'ramt' }, times.map(([a, b]) => h('div', null, h('small', null, a + (R.inRam ? '' : ' · ' + E('x4.day1', 'day 1'))), h('b', { class: 'num' }, b)))),
        h('p', { class: 'rammeth' }, E('x4.method', 'Luton times, Europe/London. Suhoor ends at Fajr (sun 18° below the horizon, Muslim World League); iftar at sunset. Follow your masjid’s timetable.')),
        slotsB4.length ? h('div', { class: 'ramslots' }, h('small', null, E('x4.preIftar', 'Pre-order, collect before iftar')), h('div', { class: 'chips wrap' }, slotsB4.map((x) => h('button', { type: 'button', class: 'chip', onclick: () => { S.mode = 'collect'; const dayK = R.inRam ? 0 : Math.min(3, Math.max(0, R.daysTo || 0)); S.slot = { mode: 'collect', day: dayK, slot: x + ':00' }; save(); slotLabel(); toast(E('x4.slotSet', 'Collection set for {t}', { t: x + ':00' })); } }, x + ':00')))) : null));
  }
  function eidPlanner() {
    const R = ramInfo(); const ei = R.eidF && (!R.eidA || R.eidF < R.eidA) ? ['fitr', R.eidF] : ['adha', R.eidA];
    if (!ei[1]) return null;
    const d = ei[1]; const dTxt = d.toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
    const days = Math.round((new Date(d.toDateString()) - new Date(new Date().toDateString())) / DAY);
    let guests = 12, pick = 1;
    const b = NF.IFTAR.find((x) => x.id === 'eid12');
    const out = h('div');
    const pre = [2, 1].map((k) => { const x = new Date(d.getTime() - k * DAY); return [k, x.toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'short', day: 'numeric', month: 'short' })]; });
    const draw = () => {
      out.textContent = ''; const packs = Math.max(1, Math.ceil(guests / 12));
      out.append(h('div', { class: 'row', style: 'justify-content:space-between;gap:10px;margin-top:10px' }, h('b', null, E('x4.guests', 'Guests')),
        h('div', { class: 'step sm' }, h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => { guests = Math.max(4, guests - 2); draw(); } }, '−'), h('b', { class: 'num' }, guests), h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { guests = Math.min(80, guests + 2); draw(); } }, '+'))),
        h('p', { style: 'margin-top:8px;font-size:.92rem' }, E('x4.eidSuggest', 'We suggest {n} × {b} ({x}).', { n: packs, b: N(b), x: money(b.price * packs) })),
        h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, E('x4.collectOn', 'Collect on')), chipRow(pre.map(([k, l]) => [k, l]), pick, (v) => { pick = +v; })),
        h('button', { type: 'button', class: 'btn', style: 'margin-top:12px', onclick: () => { for (let i = 0; i < packs; i++) bItems(b).forEach((x) => addLine(x.p.id, x.qty, x.o, { quiet: true })); S.preorder = { eid: ei[0], date: d.getTime() - pick * DAY }; save(); toast(E('x4.preordered', 'Added for Eid. Collect {d}.', { d: pre.find((x) => x[0] === pick)[1] })); go('#/basket'); } }, E('x4.preorder', 'Pre-order for Eid')));
    };
    draw();
    return h('div', { class: 'card eidcard sec' }, window.NFPhoto ? NFPhoto.img('eid', { w: 900, cls: 'eidph', credit: true }) : null,
      h('div', { class: 'pad' }, h('span', { class: 'eyebrow' }, E('x4.eidPlanner', 'Eid planner')),
        h('h3', { class: 'h h3', style: 'margin-top:6px' }, ei[0] === 'fitr' ? E('x4.eidFitr', 'Eid al-Fitr') : E('x4.eidAdha', 'Eid al-Adha')),
        h('small', { class: 'mut', style: 'display:block' }, E('x4.eidWhen', 'Expected {d} ({n} days), subject to moon sighting.', { d: dTxt, n: days })), out));
  }

  /* ---------- rewards page (kept for old links) opens the pop-up over Offers ---------- */
  VIEWS.rewards = (pg) => { VIEWS.offers(pg); history.replaceState(null, '', '#/offers'); setTimeout(rewardsPop, 80); };

  /* ---------- account ---------- */
  VIEWS.account = (pg) => {
    pg.dataset.title = T('acc.title');
    const row = (label, sub, on, ic) => h('button', { type: 'button', class: 'setrow', onclick: on }, ic || null, h('div', { class: 'grow' }, h('b', null, label), sub ? h('small', null, sub) : null), h('span', { class: 'mut', html: IC.arrow, style: 'width:20px;display:inline-flex', 'aria-hidden': 'true' }));
    pg.append(h('div', { class: 'phead' }, h('h1', { class: 'h h1' }, S.user ? T('acc.hi', { n: S.user.name }) : T('acc.title')), h('p', { class: 'lede' }, S.user ? (S.user.via === 'apple' ? 'Apple' : S.user.via === 'google' ? 'Google' : '') : T('acc.guestL'))),
      h('div', { class: 'narrow' },
        !S.user ? h('button', { type: 'button', class: 'btn', onclick: signIn }, T('acc.signin')) : null,
        h('div', { class: 'card pad sec' },
          row(T('r.title'), rwProgress().label, () => rewardsPop()),
          row(T('os.title'), '', () => go('#/orders')),
          row(T('a11y.access'), LG(S.lang).n + ' · ' + LG(S.lang).e, () => accessPop(), flagEl(LG(S.lang))),
          row(T('acc.help'), T('chat.sub'), () => NFChat.open()),
          row(T('acc.halal'), '', () => sheet(T('p.halalT'), h('div', null, h('p', null, T('p.halal')), h('p', { class: 'lede' }, T('p.halalQ'))))),
          row(E('x.savedCuts', 'Your saved cuts'), E('x.savedCutsS', '{n} remembered · used as your defaults', { n: Object.keys(S.prefs).length }), () => prefsSheet()),
          row(E('x.waOrder', 'Order on WhatsApp'), E('x.waOrderS', 'Send your list, we reply with a basket'), () => window.open('https://wa.me/447481770435?text=' + encodeURIComponent('Salaam Nasons, I would like to order:\n'), '_blank'), h('img', { src: '../shared/img/brands/whatsapp.svg', alt: '', width: 26, height: 26, style: 'flex:none' })),
          row(E('x.call', 'Call the shop'), E('x.callS', '01582 455922 · out of hours, leave a message'), () => { location.href = 'tel:+441582455922'; }),
          row(T('acc.trade'), 'Nasons Trade', () => { location.href = '../trade/'; })),
        h('div', { class: 'card pad sec' }, h('span', { class: 'eyebrow', style: 'display:block;color:var(--ink)' }, E('x.reminders', 'Reminders')),
          [['basket', E('x.remBasket', 'Basket reminder'), E('x.remBasketS', 'One nudge if you leave something behind')], ['stock', E('x.remStock', 'Back in stock'), E('x.remStockS', 'When a cut you asked for returns')], ['offers', E('x.remOffers', 'Offers & Ramadan deals'), E('x.remOffersS', 'At most one a week')]].map(([k, a, b]) => h('div', { class: 'setrow' }, h('div', { class: 'grow' }, h('b', null, a), h('small', null, b)), h('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': String(!!S.remind[k]), 'aria-label': a, onclick: (e) => { S.remind[k] = !S.remind[k]; e.currentTarget.setAttribute('aria-checked', String(S.remind[k])); save(); } })))),
        S.user ? h('button', { type: 'button', class: 'btn sec2 sec', onclick: () => { S.user = null; save(); rerender(); } }, T('acc.signout')) : null,
        h('button', { type: 'button', class: 'lnk', style: 'margin:18px auto 0;display:flex', onclick: () => { if (confirmSheet()) return; } }, T('acc.reset')),
        h('p', { class: 'fine', style: 'text-align:center' }, T('acc.demoNote'))));
  };
  function confirmSheet() {
    sheet(T('acc.reset'), h('div', null, h('p', null, T('acc.resetQ')), h('div', { class: 'grid2', style: 'margin-top:16px' },
      h('button', { type: 'button', class: 'btn sec2', onclick: closeSheet }, T('gen.close')),
      h('button', { type: 'button', class: 'btn', onclick: () => { const l = S.lang; S = DEF(); S.lang = l; save(); closeSheet(); applyA11y(); badge(); toast(T('acc.resetDone')); rerender(); if (window.NFChat) NFChat.reset(); } }, T('gen.done')))));
    return true;
  }
  function signIn(start) {
    if (!window.NasonsAuth) return;
    NasonsAuth.open({ mode: 'retail', start: typeof start === 'string' ? start : null, img: 'img/google_g.svg',
      labels: { title: T('si.title'), lede: T('si.lede'), google: T('si.google'), apple: T('si.apple'), email: E('si.emailBtn', 'Continue with email'), guest: E('si.guest', 'Continue as guest') },
      onDone: (u) => { S.user = { name: u.name, via: u.via, email: u.email || '', phone: u.phone || '' }; welcome(); save(); toast(T('si.done')); rerender(); } });
  }

  /* ---------- language & access ---------- */
  function applyA11y() {
    const a = S.a11y; document.documentElement.style.setProperty('--fs', a.fs || 1);
    document.body.classList.toggle('hc', !!a.hc); document.body.classList.toggle('dys', !!a.dys); document.body.classList.toggle('simple', !!a.simple); document.body.classList.toggle('rm', !!a.rm);
  }
  function langSheet() {
    const list = h('div');
    const q = h('input', { class: 'inp', type: 'search', placeholder: T('ax.search'), 'aria-label': T('ax.search') });
    const draw = () => {
      list.textContent = ''; const f = fold(q.value);
      [1, 2].forEach((g) => {
        const ls = LANGS.filter((l) => l.g === g && (!f || fold(l.n + ' ' + l.e).includes(f)));
        if (!ls.length) return;
        list.append(h('div', { class: 'lgroup' }, T(g === 1 ? 'ax.g1' : 'ax.g2')));
        ls.forEach((l) => list.append(h('button', { type: 'button', class: 'lrow' + (l.c === S.lang ? ' on' : ''), lang: l.c, onclick: () => pickLang(l) },
          flagEl(l), h('div', null, h('div', { class: 'nat', dir: l.rtl ? 'rtl' : 'ltr' }, l.n), h('div', { class: 'en' }, l.e + (l.note ? ' · ' + T(l.note) : ''))),
          l.c === S.lang ? h('span', { class: 'chk', html: IC.check, style: 'width:22px;display:inline-flex' }) : null)));
      });
    };
    q.addEventListener('input', draw); draw();
    sheet(T('ax.lang'), h('div', null, q, list), { pop: true });
  }
  let langTok = 0;
  async function pickLang(l, fromDial) {
    const tok = ++langTok;                       // only the latest pick wins (no races)
    const ok = l.c === 'en' || await loadLang(l.c);
    if (tok !== langTok) return S.lang;
    if (!ok) {
      sheet(T('ax.soonT', { l: l.n + ' · ' + l.e }), h('div', null, h('p', null, T('ax.soonL')), h('button', { type: 'button', class: 'btn', style: 'margin-top:14px', onclick: () => { closeSheet(); NFChat.open(); } }, T('chat.fab')), h('p', { class: 'fine' }, T('chat.sub'))));
      return;
    }
    S.lang = l.c; save(); try { localStorage.setItem('nf-lang', l.c); } catch (e) {} closeSheet(); applyLang(); buildNav(); slotLabel(); rerender();
    // Arabic: language is already applied; the dialect is an optional refinement afterwards
    if (l.dial && !fromDial && !S.dial) setTimeout(() => { if (tok !== langTok || S.lang !== l.c) return;
      sheet(T('ax.dialect'), h('div', null, l.dial.map(([k, n2, e, f]) => h('button', { type: 'button', class: 'lrow', lang: 'ar', onclick: () => { S.dial = k; save(); closeSheet(); } }, h('img', { class: 'flag', src: 'flags/' + f + '.svg', alt: '' }), h('div', null, h('div', { class: 'nat', dir: 'rtl' }, n2), h('div', { class: 'en' }, e))))), { pop: true }); }, 420);
    return S.lang;
  }
  // Language & access is a pop-up over the page you're on (not a page of its own).
  function accessPop() {
    const a = S.a11y;
    const tg = (k, label, sub) => h('div', { class: 'setrow' }, h('div', { class: 'grow' }, h('b', null, label), sub ? h('small', null, sub) : null),
      h('button', { type: 'button', class: 'tog', role: 'switch', 'aria-checked': String(!!a[k]), 'aria-label': label, onclick: (e) => { a[k] = !a[k]; e.currentTarget.setAttribute('aria-checked', String(a[k])); save(); applyA11y(); } }));
    const rng = h('input', { type: 'range', min: 1, max: 1.5, step: .125, value: a.fs || 1, 'aria-label': T('ax.size'), oninput: (e) => { a.fs = +e.target.value; save(); applyA11y(); } });
    const L = LG(S.lang);
    let speaking = false;
    const rd = h('button', { type: 'button', class: 'btn sec2 sm', onclick: () => {
      if (!('speechSynthesis' in window)) return toast(T('ax.noSpeech'));
      if (speaking) { speechSynthesis.cancel(); speaking = false; rd.lastChild.textContent = T('ax.play'); return; }
      const text = $('#view').innerText.slice(0, 1800);
      const u = new SpeechSynthesisUtterance(text);
      const vs = speechSynthesis.getVoices(); const v = vs.find((x) => x.lang.toLowerCase().startsWith(S.lang.slice(0, 2))) || vs.find((x) => /en-GB/i.test(x.lang));
      if (v) u.voice = v; else if (S.lang !== 'en') toast(T('ax.noVoice'));
      u.lang = v ? v.lang : 'en-GB'; u.rate = .95; u.onend = () => { speaking = false; rd.lastChild.textContent = T('ax.play'); };
      speechSynthesis.speak(u); speaking = true; rd.lastChild.textContent = T('ax.stop');
    } }, svg(IC.speaker), h('span', null, T('ax.play')));
    sheet(T('ax.title'), h('div', { class: 'axpop' },
      h('div', { class: 'axsec' }, h('span', { class: 'eyebrow' }, T('ax.lang')),
        h('button', { type: 'button', class: 'curlang', onclick: langSheet }, flagEl(L), h('div', { class: 'grow' }, h('b', { dir: L.rtl ? 'rtl' : 'ltr', style: 'display:block' }, L.n), h('small', { class: 'mut' }, L.e)), h('span', { class: 'lnk' }, T('ax.change'))),
        h('div', { class: 'chips wrap', style: 'margin-top:10px' }, LANGS.filter((l) => l.g === 1).slice(0, 8).map((l) => h('button', { type: 'button', class: 'chip lchip2' + (l.c === S.lang ? ' on' : ''), lang: l.c, 'aria-pressed': String(l.c === S.lang), onclick: () => pickLang(l) }, flagEl(l), h('span', { dir: l.rtl ? 'rtl' : 'ltr' }, l.n))))),
      h('div', { class: 'axsec' }, h('span', { class: 'eyebrow' }, T('ax.size')), h('div', { class: 'rangewrap' }, h('span', { style: 'font-size:.85rem;font-weight:700' }, 'A'), rng, h('span', { style: 'font-size:1.4rem;font-weight:700' }, 'A'))),
      h('div', { class: 'axsec' }, tg('hc', T('ax.contrast')), tg('dys', T('ax.dys'), T('ax.dysS')), tg('simple', T('ax.simple'), T('ax.simpleS')), tg('rm', T('ax.motion'))),
      h('div', { class: 'axsec row', style: 'justify-content:space-between;gap:12px;flex-wrap:wrap' }, h('b', null, T('ax.read')), rd)), { pop: true });
  }
  // old links to #/access open the pop-up over the home page
  VIEWS.access = (pg) => { VIEWS.home(pg); history.replaceState(null, '', '#/'); setTimeout(accessPop, 60); };

  /* ---------- extra features (research list) ---------- */
  function nextSlot() {
    const now = new Date(); const hh = now.getHours() + 2;
    if (S.mode === 'delivery') return hh < 16 ? (T('gen.today') + ' ' + (Math.ceil(hh / 2) * 2) + '–' + (Math.ceil(hh / 2) * 2 + 2)) : T('gen.tomorrow') + ' 10–12';
    return hh < 19 && hh >= 10 ? T('gen.today') + ' ' + hh + ':00' : T('gen.tomorrow') + ' 10:00';
  }
  function infoStrip() {
    const sub = subtotal();
    return h('div', { class: 'infostrip' },
      h('div', null, h('span', { class: 'mut' }, S.mode === 'delivery' ? T('b.delivery') : T('b.collect')), h('b', null, S.mode === 'delivery' ? (sub >= NF.SHOP.freeDeliveryOver ? T('b.free') : E('x.delFee', '{f} · free over {o}', { f: money(NF.SHOP.deliveryFee), o: money(NF.SHOP.freeDeliveryOver) })) : T('b.free') + ' · Wingate Rd')),
      h('div', null, h('span', { class: 'mut' }, E('x.nextSlot', 'Next slot')), h('b', null, whenText())));
  }
  function jsonLd(p) {
    let el = document.getElementById('ld'); if (!el) { el = h('script', { type: 'application/ld+json', id: 'ld' }); document.head.append(el); }
    const pl = p.sizesEach ? Math.min(...p.sizesEach.map((x) => x.price)) : p.price;
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.en, sku: p.id, description: (p.sub || '') + '. Halal. ' + (p.allergens && p.allergens.length ? 'Contains: ' + p.allergens.join(', ') + '.' : 'None of the 14 major allergens.'),
      image: new URL(p.img ? 'img/' + p.img + '.webp' : 'img/icon512.png', location.href).href, brand: { '@type': 'Brand', name: p.brand ? 'Branded' : 'Nasons Farm Fresh' }, category: p.cat,
      additionalProperty: [{ '@type': 'PropertyValue', name: 'Halal', value: 'Yes (certifier to be confirmed)' }, { '@type': 'PropertyValue', name: 'Sold by', value: p.unit === 'kg' ? 'weight (per kg)' : p.unit }],
      offers: { '@type': 'Offer', priceCurrency: 'GBP', price: pl.toFixed(2), unitText: p.unit === 'kg' ? 'KGM' : 'EA', availability: p.oos ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', seller: { '@type': 'Organization', name: 'Nasons Farm Fresh', address: NF.SHOP.addr } } });
  }
  function oosBox(p) {
    const sw = P(p.swap); const on = S.notify.includes(p.id);
    return h('div', { class: 'card pad', style: 'margin-top:12px;border-color:var(--red)' },
      h('b', { class: 'red' }, E('x.outToday', 'Out today')), h('p', { class: 'lede', style: 'font-size:.9rem;margin-top:2px' }, E('x.backTomorrow', 'Back tomorrow morning.'), sw ? ' ' + E('x.closest', 'The closest cut is {x}.', { x: N(sw) }) : ''),
      h('div', { class: 'grid2', style: 'margin-top:10px' },
        sw ? h('a', { class: 'btn sm', style: 'width:100%', href: '#/p/' + sw.id }, E('x.swapTo', 'Swap to {x}', { x: N(sw).split(' (')[0] })) : null,
        h('button', { type: 'button', class: 'btn sm sec2', style: 'width:100%', onclick: (e) => { if (!S.notify.includes(p.id)) S.notify.push(p.id); save(); e.currentTarget.textContent = '🔔 ' + E('x.willTell', 'We’ll tell you'); toast(E('x.backToast', 'We’ll let you know when {x} is back', { x: N(p) })); } }, on ? '🔔 ' + E('x.willTell', 'We’ll tell you') : E('x.notify', 'Notify me when back'))));
  }
  function tipBubble(p) {
    if (!(p.cuts && p.cuts.length) || S.tipOff) return null;
    const q = 'How should I get the ' + p.en.toLowerCase() + ' cut for karahi?';
    const b = h('div', { class: 'tipb rise' }, h('button', { type: 'button', class: 'grow', style: 'text-align:start;min-height:44px', onclick: () => NFChat.open(q) }, '💬 ' + E('x.tipQ', 'Not sure which cut?') + ' ', h('b', null, E('x.tipAsk', 'Ask the assistant'))),
      h('button', { type: 'button', class: 'x', 'aria-label': T('gen.close'), onclick: () => { S.tipOff = 1; save(); b.remove(); } }, svg(IC.x)));
    return b;
  }
  function reviewsBox(p) {
    if (!(p.cat === 'chicken' || p.cat === 'lamb' || p.cat === 'marinated')) return null;
    return h('div', { class: 'card pad sec' },
      h('div', { class: 'row', style: 'justify-content:space-between;gap:8px' }, h('b', null, E('x.revT', 'What customers say')), h('span', { class: 'tag pink' }, E('x.revEx', 'Example layout'))),
      h('p', { class: 'fine', style: 'margin-top:4px' }, E('x.revNote', 'Real reviews only. This summary appears once customers have left enough reviews, with the count and the downsides shown too.')),
      h('div', { class: 'row gap8', style: 'margin-top:10px' }, h('span', { class: 'red', style: 'display:inline-flex;gap:2px' }, [1, 2, 3, 4, 5].map((i) => h('span', { style: 'width:16px;display:inline-flex;opacity:' + (i < 5 ? 1 : .35), html: IC.star }))), h('small', { class: 'mut' }, E('x.revEg', 'e.g. 4.0 from 24 reviews'))),
      h('ul', { style: 'margin:8px 0 0;padding-inline-start:18px;font-size:.88rem;display:grid;gap:4px' }, h('li', null, E('x.revLike', 'Likes: cut to size, fresh on the day')), h('li', null, E('x.revDis', 'Not so keen: busy Saturday collections'))));
  }
  function etaBox() {
    return h('div', { class: 'card pad sec' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, '🚐 ' + E('x.etaStops', 'Bilal is 3 stops away')), h('span', { class: 'tag' }, E('x.eta', 'ETA 25 min'))),
      h('div', { class: 'bar', style: 'margin-top:10px' }, h('i', { style: 'width:62%' })), h('small', { class: 'mut', style: 'display:block;margin-top:6px' }, E('x.etaNote', 'Live van tracking (demo). Kept chilled all the way.')));
  }
  function receipt(o) {
    sheet(E('x.receipt', 'Receipt') + ' · #' + o.n, h('div', null,
      h('p', { class: 'mut', style: 'font-size:.85rem' }, 'Nasons Farm Fresh Ltd · ' + NF.SHOP.addr + ' · (01582) 455922'),
      h('div', { class: 'hr' }), o.lines.map((l) => h('div', { class: 'sumr' }, h('span', null, l.qty + ' × ' + N(P(l.id))), h('span', { class: 'num' }, money(lineTotal(l))))),
      h('div', { class: 'sumt' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, T('b.total')), h('span', { class: 'h num' }, money(o.total))),
      h('p', { class: 'fine' }, E('x.paidWith', 'Paid with {x}. Final weights confirmed at the counter; we refund any difference.', { x: T('pay.' + o.pay) })),
      h('button', { type: 'button', class: 'btn sec2', style: 'margin-top:12px', onclick: () => print() }, E('x.print', 'Save as PDF / print'))));
  }
  function problem(o) {
    const why = h('select', { class: 'inp' }, [E('x.pb1', 'Something was missing'), E('x.pb2', 'Wrong cut or weight'), E('x.pb3', 'Quality problem'), E('x.pb4', 'Late or not delivered'), E('x.pb5', 'Something else')].map((x) => h('option', null, x)));
    const note = h('textarea', { class: 'inp', placeholder: E('x.pbPh', 'Tell us what happened') });
    sheet(E('x.problem', 'Report a problem'), h('div', null, h('p', { class: 'lede', style: 'margin:0 0 12px' }, E('x.pbLede', 'Order #{n}. A person reads every report, usually within 2 hours in opening times.', { n: o.n })),
      h('label', { class: 'field' }, h('span', null, E('x.pbWhat', 'What went wrong?')), why), h('label', { class: 'field', style: 'margin-top:10px' }, h('span', null, E('x.pbDetails', 'Details')), note),
      h('label', { class: 'field', style: 'margin-top:10px' }, h('span', null, E('x.pbPhoto', 'Photo (optional)')), h('input', { type: 'file', accept: 'image/*', class: 'inp' })),
      h('button', { type: 'button', class: 'btn', style: 'margin-top:12px', onclick: () => { closeSheet(); toast(E('x.pbSent', 'Sent · ref {r}. We’ll be in touch.', { r: 'NF-' + (1000 + o.n % 9000) })); } }, T('tk.send'))));
  }
  function rescueBanner() {
    if (!S.basket.length || !S.remind.basket || Date.now() - S.rescueSeen < 864e5) return null;
    const p = P(S.basket[0].id);
    const b = h('div', { class: 'card pad sec row gap12 rise', style: 'border-color:var(--g)' }, h('span', { class: 'thumb' }, pimg(p)),
      h('a', { class: 'grow', href: '#/basket', onclick: () => { S.rescueSeen = Date.now(); save(); } }, h('b', null, E('x.rescueT', 'Still want the {x}?', { x: N(p) })), h('small', { class: 'mut', style: 'display:block' }, E('x.rescueS', 'Your basket is saved. Next slot: {s}', { s: whenText() }))),
      h('button', { type: 'button', class: 'x', 'aria-label': T('gen.close'), onclick: () => { S.rescueSeen = Date.now(); save(); b.remove(); } }, svg(IC.x)));
    return b;
  }
  function usualCard() {
    const o = S.orders[0]; if (!o) return null;
    const lines = o.lines.filter((l) => P(l.id));
    const tot = lines.reduce((a, l) => a + unitPrice(P(l.id), Object.assign(defOpts(P(l.id)), l.o)) * l.qty, 0);
    return h('div', { class: 'card pad sec usual', style: 'margin-top:16px' },
      h('div', { class: 'thumbs' }, lines.slice(0, 3).map((l) => h('span', { class: 'thumb' }, pimg(P(l.id))))),
      h('div', { class: 'grow', style: 'padding-inline-start:8px' }, h('b', null, E('x.usual', 'Your usual')), h('small', { class: 'mut', style: 'display:block;font-size:.8rem' }, lines.map((l) => N(P(l.id))).join(', '))),
      h('button', { type: 'button', class: 'btn sm', onclick: (e) => { lines.forEach((l) => addLine(l.id, l.qty, l.o, { quiet: true })); fly(e.currentTarget, P(lines[0].id)); toast(T('os.again')); } }, '+ ' + money(tot)));
  }
  function forYou() {
    const seen = new Set([...S.orders.flatMap((o) => o.lines.map((l) => l.id)), ...Object.keys(S.prefs)]);
    if (!seen.size) return null;
    const rec = [...new Set([...seen].flatMap((id) => (P(id) && P(id).goes) || []))].filter((id) => !seen.has(id) && P(id)).slice(0, 6).map(P);
    if (!rec.length) return null;
    return h('div', { class: 'sec' }, h('div', { class: 'sech' }, h('h2', { class: 'h h2' }, E('x.forYou', 'Picked for you'))), upsellRow(rec));
  }
  function prefsSheet() {
    const ids = Object.keys(S.prefs);
    sheet(E('x.savedCuts', 'Your saved cuts'), h('div', null, h('p', { class: 'lede', style: 'margin:0 0 10px' }, E('x.savedLede', 'We remember how you like each cut and use it as your default. Change it any time on the product.')),
      ids.length ? ids.map((id) => h('div', { class: 'li' }, h('span', { class: 'thumb' }, pimg(P(id))), h('div', { class: 'grow' }, h('b', null, N(P(id))), h('small', null, describe(P(id), S.prefs[id]))),
        h('button', { type: 'button', class: 'x', 'aria-label': T('b.remove', { x: N(P(id)) }), onclick: () => { delete S.prefs[id]; save(); prefsSheet(); } }, svg(IC.x)))) : h('p', { class: 'mut' }, E('x.nothingSaved', 'Nothing saved yet.'))));
  }

  /* ---------- round 2: slot fees, savings, use-by, add to order, rating, basket guard ---------- */
  function curFee() {
    const sl = S.slot && S.slot.mode === 'delivery' && S.slot.slot ? S.slot : null;
    if (!sl) return NF.SHOP.deliveryFee;
    const x = slots(sl.day, 'delivery').find((y) => y.k === sl.slot);
    return x ? x.fee : NF.SHOP.deliveryFee;
  }
  function slotGrid(ss, curKey, onPick) {
    const sub = subtotal(), freeD = sub >= NF.SHOP.freeDeliveryOver;
    return h('div', { class: 'slotg', role: 'group' }, ss.map((x) => {
      const fee = x.kind === 'free' || freeD ? 0 : x.fee;
      const lab = fee ? money(fee) : T('b.free');
      return h('button', { type: 'button', class: 'sg' + (x.k === curKey ? ' on' : '') + (x.kind === 'saver' && !freeD ? ' saver' : '') + (x.kind === 'peak' && !freeD ? ' peak' : ''), disabled: x.full || null, 'aria-pressed': String(x.k === curKey),
        'aria-label': x.t + ' · ' + (x.full ? T('c.full') : lab + (x.kind === 'saver' && !freeD ? ' · ' + E('x2.saver', 'Saver') : '')), onclick: (e) => onPick(x, e) },
        h('b', { class: 'num' }, x.t), h('small', null, x.full ? T('c.full') : lab),
        x.kind === 'saver' && !freeD && !x.full ? h('span', { class: 'sgb' }, E('x2.saver', 'Saver')) : null);
    }));
  }
  function savingsOf(t) {
    let s = t.bs + t.rew;
    if (S.mode === 'delivery' && t.sub > 0) s += Math.max(0, NF.SHOP.deliveryFee - t.del);
    return Math.round(s * 100) / 100;
  }
  function saveStrip(t) {
    const s = savingsOf(t); if (s < 0.01) return null;
    const why = [];
    if (t.bs) why.push(E('x2.whyBundle', 'bundle deal'));
    if (t.rew) why.push(E('x2.whyReward', 'reward'));
    if (S.mode === 'delivery' && t.sub > 0 && t.del < NF.SHOP.deliveryFee) why.push(t.del === 0 ? E('x2.whyFreeDel', 'free delivery') : E('x2.whySaver', 'Saver slot'));
    return h('div', { class: 'savestrip', role: 'status' }, h('span', { html: IC.offers, class: 'ic', 'aria-hidden': 'true' }), h('b', null, E('x2.saving', 'You’re saving {x}', { x: money(s) })), why.length ? h('small', null, why.join(' · ')) : null);
  }
  const LIFE = { chicken: 3, lamb: 4, beef: 4, marinated: 3 };
  function useBy(p) {
    if (!LIFE[p.cat] || p.unit === 'pack' && p.cat !== 'marinated' && p.cat !== 'lamb') return null;
    let d = LIFE[p.cat]; if (/mince/.test(p.id)) d = 2;
    const sl = S.slot && S.slot.mode === S.mode ? S.slot.day || 0 : 0;
    const dt = new Date(); dt.setDate(dt.getDate() + sl + d); return dt;
  }
  function useByTxt(p) {
    const d = useBy(p); if (!d) return '';
    return E('x2.useBy', 'Use by {d} or later · keep chilled', { d: d.toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'short', day: 'numeric', month: 'short' }) });
  }
  function cutoffOf(o) {
    if (o.dayK == null || !o.slot) return 0;
    const m = String(o.slot).match(/^(\d+)/); if (!m) return 0;
    const d = new Date(o.at); d.setDate(d.getDate() + o.dayK); d.setHours(+m[1] - (o.mode === 'delivery' ? 2 : 1), 0, 0, 0);
    return d.getTime();
  }
  const canAdd = (o) => !!o && !o.done && Date.now() < cutoffOf(o);
  const cutTxt = (o) => { const d = new Date(cutoffOf(o)); const today = new Date().toDateString() === d.toDateString(); return (today ? '' : d.toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, { weekday: 'short' }) + ' ') + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  function addTarget() {
    if (!S.addTo) return null;
    const o = S.orders.find((x) => x.n === S.addTo);
    if (canAdd(o)) return o;
    S.addTo = null; save();
    if (o) toast(E('x2.tooLate', 'Order #{n} has passed its cut-off. Check out as a new order instead.', { n: o.n }));
    return null;
  }
  function addBanner(o) {
    return h('div', { class: 'card pad addban row gap12', role: 'status' },
      h('div', { class: 'grow' }, h('b', null, E('x2.addingT', 'Adding to order #{n}', { n: o.n })), h('small', { class: 'mut', style: 'display:block' }, E('x2.addingS', '{d} · {s} · until {t}', { d: o.day, s: o.slot.replace('-', '–'), t: cutTxt(o) }))),
      h('button', { type: 'button', class: 'btn sm sec2', style: 'width:auto', onclick: () => { S.addTo = null; save(); rerender(); } }, E('x2.newOrder', 'New order instead')));
  }
  function addToOrder(o) {
    if (!canAdd(o)) { addTarget(); rerender(); return; }
    const t = totals(), amt = Math.round((t.sub - t.bs) * 100) / 100;
    const body = h('div', null,
      h('p', { class: 'lede', style: 'margin:0 0 10px' }, E('x2.confirmL', 'These go into order #{n} for {d} {s}. Same payment, same collection code.', { n: o.n, d: o.day, s: o.slot.replace('-', '–') })),
      S.basket.map((l) => h('div', { class: 'sumr' }, h('span', { style: 'font-size:.88rem' }, l.qty + ' × ' + N(P(l.id))), h('span', { class: 'num' }, money(lineTotal(l))))),
      h('div', { class: 'sumt' }, h('span', { class: 'eyebrow', style: 'color:var(--ink)' }, E('x2.extra', 'Extra to pay')), h('span', { class: 'h num' }, money(amt))),
      h('p', { class: 'fine' }, E('x2.chargedTo', 'Charged to {p}. Demo: nothing is charged.', { p: T('pay.' + o.pay) })),
      h('button', { type: 'button', class: 'btn', style: 'margin-top:12px', onclick: () => {
        const lines = S.basket.map((l) => ({ ...l }));
        lines.forEach((nl) => { const ex = o.lines.find((x) => x.key === nl.key); if (ex) ex.qty += nl.qty; else o.lines.push({ ...nl }); });
        o.added = (o.added || []).concat([{ at: Date.now(), lines, amt }]);
        o.total = Math.round((o.total + amt) * 100) / 100;
        S.basket = []; S.addTo = null; save(); badge(); closeSheet();
        toast(E('x2.addedOk', 'Added to order #{n}', { n: o.n })); go('#/order/' + o.n);
      } }, E('x2.confirmBtn', 'Add to order · {x}', { x: money(amt) })));
    sheet(E('x2.addToBtn', 'Add to order #{n}', { n: o.n }), body);
  }
  const TAGS = { cut: 'Cut right', fresh: 'Fresh', time: 'On time', staff: 'Friendly staff', packed: 'Well packed' };
  function rateBox(o, inSheet) {
    if (o.rating && !inSheet) return h('div', { class: 'card pad sec', style: 'text-align:center' }, h('b', null, E('x2.thanksRate', 'Thanks for rating us')), h('div', { class: 'rated', style: 'font-size:1.2rem' }, '★'.repeat(o.rating.stars) + '☆'.repeat(5 - o.rating.stars)));
    const R = { stars: 0, tags: [], note: '' };
    const box = h('div', { class: inSheet ? '' : 'card pad sec rate' });
    const starsEl = h('div', { class: 'stars', role: 'radiogroup', 'aria-label': E('x2.starsA', 'Stars') });
    const tagsEl = h('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px;margin-top:12px' });
    const ta = h('textarea', { class: 'inp', maxlength: 200, rows: 2, placeholder: E('x2.notePh', 'Anything else? (optional)'), oninput: (e) => { R.note = e.target.value; }, style: 'margin-top:12px' });
    const send = h('button', { type: 'button', class: 'btn', style: 'margin-top:12px', disabled: true });
    send.textContent = E('x2.send', 'Send');
    for (let i = 1; i <= 5; i++) starsEl.append(h('button', { type: 'button', role: 'radio', class: 'star', 'aria-checked': 'false', 'aria-label': String(i), onclick: () => { R.stars = i; $$('.star', starsEl).forEach((b, j) => { b.classList.toggle('on', j < i); b.setAttribute('aria-checked', String(j === i - 1)); }); send.disabled = false; pulse(starsEl.children[i - 1]); } }, '★'));
    Object.keys(TAGS).forEach((k) => tagsEl.append(h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: (e) => { const on = !R.tags.includes(k); R.tags = on ? R.tags.concat(k) : R.tags.filter((x) => x !== k); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', String(on)); } }, E('x2.tag.' + k, TAGS[k]))));
    send.onclick = () => {
      if (!R.stars) return;
      o.rating = { stars: R.stars, tags: R.tags, note: R.note.trim(), at: Date.now() }; save();
      if (inSheet) closeSheet();
      toast(E('x2.thanksRate', 'Thanks for rating us'));
      if (R.stars <= 2) setTimeout(() => problem(o), 400);
      rerender();
    };
    box.append(h('b', null, E('x2.howWas', 'How was it?')), h('p', { class: 'mut', style: 'margin:2px 0 8px;font-size:.88rem' }, E('x2.howWasS', 'Two taps. It helps the butchers.')), starsEl, tagsEl, ta, send);
    return box;
  }
  const priceMoved = (l) => { const p = P(l.id); return !!(p && l.pp && Math.abs(unitPrice(p, l.o) - l.pp) > 0.005); };
  function goneNote() {
    if (!S.gone || !S.gone.length) return null;
    const names = S.gone.slice();
    return h('div', { class: 'card pad notice', role: 'status' }, h('b', null, E('x2.goneT', 'No longer sold')), h('p', { class: 'mut', style: 'margin:4px 0 10px;font-size:.88rem' }, E('x2.goneL', 'We took these out of your basket because we don’t sell them any more: {x}', { x: names.join(', ') })),
      h('button', { type: 'button', class: 'btn sm sec2', onclick: () => { S.gone = []; save(); rerender(); } }, E('x2.ok', 'OK')));
  }

  /* ---------- method + slot in the header ---------- */
  function slotText() {
    const when = whenText();
    return S.mode === 'delivery' ? T('mode.delivery') + ' · ' + (S.pc || E('x.addPc', 'Add postcode')) + ' · ' + when : T('mode.collect') + ' · Wingate Rd · ' + when;
  }
  function whenText() {
    const sl = S.slot && S.slot.mode === S.mode && S.slot.slot ? S.slot : null;
    const d = sl ? DAYS().find((x) => x.k === sl.day) : null;
    return sl && d ? d.label + ' ' + sl.slot.replace('-', '–') : nextSlot();
  }
  function slotLabel() {
    ['#slotBtn', '#slotBtnM'].forEach((sel) => { const b = $(sel); if (!b) return; b.textContent = ''; b.append(svg(S.mode === 'delivery' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>' : IC.shop), h('span', null, slotText()), h('span', { class: 'car', 'aria-hidden': 'true' }, '▾')); b.setAttribute('aria-label', slotText() + ' · ' + E('x.change', 'change')); });
  }
  const slotPill = () => { const b = h('button', { type: 'button', class: 'slotbtn', onclick: slotSheet }); b.append(h('span', null, slotText()), h('span', { class: 'car' }, '▾')); return b; };
  function slotSheet() {
    const body = h('div');
    const draw = () => {
      body.textContent = '';
      const cur = S.slot && S.slot.mode === S.mode ? S.slot : { day: 0, slot: '' };
      const ss = slots(cur.day, S.mode);
      const pc = h('input', { class: 'inp', value: S.pc || '', placeholder: 'LU4 8QA', 'aria-label': T('c.postcode'), style: 'text-transform:uppercase', onchange: (e) => { const v = e.target.value.toUpperCase().replace(/\s+/g, ''); if (/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v)) { S.pc = v.slice(0, -3) + ' ' + v.slice(-3); save(); slotLabel(); } } });
      body.append(seg([['collect', T('c.collectFree')], ['delivery', T('c.deliverLU')]], S.mode, (v) => { S.mode = v; save(); slotLabel(); mini(); setTimeout(draw, 250); }, 'sq'),
        S.mode === 'delivery' ? h('label', { class: 'field', style: 'margin-top:12px' }, h('span', null, T('c.postcode')), pc) : h('p', { class: 'mut', style: 'margin-top:12px;font-size:.88rem' }, NF.SHOP.addr + ' · 9am–7pm'),
        h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('c.day')), chipRow(DAYS().map((d) => [d.k, d.label]), cur.day, (v) => { S.slot = { mode: S.mode, day: +v, slot: '' }; save(); draw(); })),
        h('div', { class: 'opt' }, h('span', { class: 'eyebrow' }, T('c.time')), slotGrid(ss, cur.slot, (x, e) => { S.slot = { mode: S.mode, day: cur.day, slot: x.k }; save(); slotLabel(); pulse(e.currentTarget); setTimeout(() => { closeSheet(); rerender(); }, 260); })),
        h('p', { class: 'fine' }, S.mode === 'delivery' ? T('b.delivery') + ' ' + E('x.delTerms', '{f} · free over {o} · min {m}', { f: money(NF.SHOP.deliveryFee), o: money(NF.SHOP.freeDeliveryOver), m: money(NF.SHOP.minDelivery) }) : T('home.collectNote')));
    };
    draw(); sheet(S.mode === 'delivery' ? T('mode.delivery') : T('mode.collect'), body, { onclose: () => { slotLabel(); } });
  }

  /* ---------- running total with free-delivery / marinade progress ---------- */
  let miniWas = null;
  function mini() {
    const m = $('#mini'); if (!m) return;
    const r = parse().root;
    const show = S.basket.length && !['basket', 'checkout', 'p', 'cook', 'order'].includes(r);
    document.body.classList.toggle('hasmini', !!show);
    if (!show) { m.hidden = true; return; }
    m.hidden = false;
    const t = totals(); const del = S.mode === 'delivery';
    const goal = del ? NF.SHOP.freeDeliveryOver : NF.SHOP.freeMarinadeOver;
    const hit = t.sub >= goal;
    const label = hit ? '🎉 ' + (del ? E('x.freeDelOn', 'Free delivery unlocked') : E('x.freeMarOn', 'Free 500g marinade unlocked')) : (del ? T('b.toDel', { x: money(goal - t.sub) }) : T('b.toMar', { x: money(goal - t.sub) }));
    const ob = m.querySelector('.bar i'), oldW = ob ? ob.style.width : null, oldT = (m.querySelector('.mt b') || {}).textContent;
    m.textContent = '';
    m.append(h('span', { class: 'mt' }, h('b', { class: 'num' + (oldT && oldT !== money(t.total) ? ' tick' : '') }, money(t.total)), h('small', null, count() === 1 ? E('x.oneItem', '1 item') : T('b.items', { n: count() }))),
      h('span', { class: 'mp grow' }, h('small', null, label), h('span', { class: 'bar' }, h('i', { style: 'width:' + Math.min(100, t.sub / goal * 100) + '%' }))),
      h('span', { class: 'mg' }, T('nav.basket'), svg(IC.arrow)));
    if (oldW != null) { const nb = m.querySelector('.bar i'); if (nb && nb.style.width !== oldW) { const w = nb.style.width; nb.style.width = oldW; void nb.offsetWidth; nb.style.width = w; } }
    m.classList.toggle('hit', hit);
    if (hit && miniWas === false) { m.classList.remove('cele'); void m.offsetWidth; m.classList.add('cele'); pop(m); buzz(); }
    miniWas = hit;
  }
  function pop(el) {
    if (S.a11y.rm || matchMedia('(prefers-reduced-motion: reduce)').matches || !el) return;
    const r = el.getBoundingClientRect(); const cx = r.left + r.width * .35, cy = r.top + 10;
    for (let i = 0; i < 12; i++) {
      const d = h('i', { class: 'conf', style: `left:${cx}px;top:${cy}px;background:${['#D23A1E', '#F4B9A9', '#0B3F1C', '#F7D48A'][i % 4]}` }); document.body.append(d);
      const a = (i / 12) * Math.PI * 2, dist = 30 + (i % 3) * 14;
      d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist - 20}px) scale(.4)`, opacity: 0 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => d.remove();
    }
  }
  function pulse(el) { if (!el || S.a11y.rm) return; el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); }

  /* ---------- per-item substitution ---------- */
  function bestSwap(p) { return P(p.swap) || NF.PRODUCTS.find((q) => q.cat === p.cat && q.id !== p.id && q.unit === p.unit && !q.oos) || null; }
  function subPick(l, p) {
    const best = bestSwap(p);
    const own = l.subId && P(l.subId);
    const cur = l.subst || (best ? 'best' : 'leave');
    const s2 = h('select', { class: 'inp subsel', 'aria-label': E('x.ifOutAria', 'If {x} is out of stock', { x: N(p) }), onchange: (e) => {
      const v = e.target.value;
      if (v === 'own') { ownSheet(l, p); return; }
      l.subst = v; save();
    } },
      best ? h('option', { value: 'best', selected: cur === 'best' || null }, E('x.bestSwap', 'Best swap: {x}', { x: N(best) })) : null,
      h('option', { value: 'own', selected: cur === 'own' || null }, own ? E('x.myPick', 'My pick: {x}', { x: N(own) }) : E('x.pickOwn', 'Pick my own…')),
      h('option', { value: 'call', selected: cur === 'call' || null }, T('sub.call')),
      h('option', { value: 'leave', selected: cur === 'leave' || null }, T('sub.leave')));
    return h('label', { class: 'subrow' }, h('span', null, E('x.ifOut', 'If out:')), s2);
  }
  function ownSheet(l, p) {
    const q = h('input', { class: 'inp', type: 'search', placeholder: T('search.ph'), 'aria-label': T('search.label') });
    const list = h('div');
    const draw = () => {
      list.textContent = '';
      const items = q.value.trim().length > 1 ? findProducts(q.value).list.map((x) => x.p) : NF.PRODUCTS.filter((x) => x.cat === p.cat);
      items.filter((x) => x.id !== p.id).slice(0, 12).forEach((x) => list.append(h('button', { type: 'button', class: 'li', style: 'width:100%;text-align:start', onclick: () => { l.subst = 'own'; l.subId = x.id; save(); closeSheet(); toast(E('x.subToast', 'If it’s out, we’ll use {x}', { x: N(x) })); rerender(); } }, h('span', { class: 'thumb' }, pimg(x)), h('span', { class: 'grow' }, h('b', null, N(x)), h('small', null, priceLabel(x).p + ' ' + priceLabel(x).u)))));
    };
    q.addEventListener('input', draw); draw();
    sheet(E('x.ifOutT', 'If {x} is out…', { x: N(p) }), h('div', null, h('p', { class: 'lede', style: 'margin:0 0 10px' }, E('x.ifOutL', 'Pick what we should use instead. We’ll also tell you when it’s back.')), q, list), { onclose: () => rerender() });
  }

  /* ---------- order tracking ---------- */
  const activeOrder = () => S.orders.find((o) => !o.demo && Date.now() - o.at < 12 * 3600e3) || null;
  const stageOf = (o) => { const a = (Date.now() - o.at) / 1000; return a > 16 ? 2 : a > 6 ? 1 : 0; };
  function slotCountdown(o) {
    const m = String(o.slot).match(/^(\d+)/); if (!m || o.day !== T('gen.today')) return '';
    const t = new Date(); t.setHours(+m[1], 0, 0, 0); const mins = Math.round((t - Date.now()) / 60000);
    return mins > 0 ? E('x.toSlot', '{t} to your slot', { t: mins >= 60 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm' : mins + ' min' }) : E('x.slotNow', 'Your slot is now');
  }
  function timeline(o) {
    const st2 = stageOf(o); const t0 = new Date(o.at);
    const tm = (s) => new Date(t0.getTime() + s * 60000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const steps = [['received', 'o.h.received', tm(0)], ['cut', 'o.h.cut', tm(4)], ['ready', o.mode === 'delivery' ? 'o.h.readyD' : 'o.h.ready', st2 === 2 ? tm(30) : '']];
    return h('div', { class: 'card pad tl' },
      h('div', { class: 'row', style: 'justify-content:space-between;gap:8px' }, h('b', null, T('o.title', { n: o.n })), h('span', { class: 'tag pink' }, '● ' + T('o.live'))),
      h('small', { class: 'mut' }, (o.mode === 'collect' ? T('mode.collect') + ' · Wingate Rd · ' : T('mode.delivery') + ' · ') + o.day + ' ' + o.slot.replace('-', '–') + (slotCountdown(o) ? ' · ' + slotCountdown(o) : '')),
      h('ol', { class: 'tlist' }, steps.map(([k, hd, t], i) => h('li', { class: i < st2 || st2 === 2 ? 'done' : i === st2 ? 'now' : '' }, h('i'), h('div', null, h('b', null, T(hd)), h('small', { class: 'mut' }, t || T('o.s.' + (k === 'ready' && o.mode === 'delivery' ? 'readyD' : k))))))),
      h('div', { class: 'grid2', style: 'margin-top:10px' }, o.mode === 'collect' ? h('button', { type: 'button', class: 'btn sm black', style: 'width:100%', onclick: () => showCode(o) }, E('x.showCode', 'Show at counter')) : h('a', { class: 'btn sm', style: 'width:100%', href: '#/order/' + o.n }, T('o.track')),
        h('a', { class: 'btn sm sec2', style: 'width:100%', href: '#/order/' + o.n }, E('x.details', 'Details'))));
  }
  function trackTile() {
    const o = activeOrder(); if (!o) return null;
    const st2 = stageOf(o); const k = ['received', 'cut', 'ready'][st2];
    return h('a', { class: 'track rise', href: '#/orders' },
      h('span', { class: 'tdot' + (st2 < 2 ? ' pulsing' : '') }),
      h('span', { class: 'grow' }, h('b', null, T('o.title', { n: o.n }) + ' · ' + T('st.' + k)), h('small', null, o.day + ' ' + o.slot.replace('-', '–') + (slotCountdown(o) ? ' · ' + slotCountdown(o) : ''))),
      h('span', { class: 'prog' }, [0, 1, 2].map((i) => h('i', { class: i < st2 || st2 === 2 ? 'on' : i === st2 ? 'now' : '' }))));
  }
  function showCode(o) {
    sheet(E('x.showCode', 'Show at counter'), h('div', { style: 'text-align:center' }, h('div', { class: 'big-qr', html: NFI.qr(o.code, 220) }), h('div', { class: 'code', style: 'font-size:2rem;margin-top:12px' }, o.code),
      h('p', { class: 'lede' }, T('o.title', { n: o.n }) + ' · ' + o.name + ' · ' + o.lines.length + ' items'), h('p', { class: 'fine' }, E('x.brightness', 'Turn your screen brightness up. Counter 2, Wingate Road.'))));
  }

  /* ---------- Ask Nasons never covers what you're typing ---------- */
  function fabWatch() {
    document.addEventListener('focusin', (e) => { if (e.target.matches('input,textarea,select') && !e.target.closest('#chat')) document.body.classList.add('kbdon'); });
    document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !a.matches('input,textarea,select')) document.body.classList.remove('kbdon'); }, 60));
    let y = scrollY;
    addEventListener('scroll', () => { const f = $('#fab'); if (!f) return; if (!f.classList.contains('small')) { const l = f.querySelector('span'); if (l && l.scrollWidth) f.style.setProperty('--lw', (l.scrollWidth + 2) + 'px'); } f.classList.toggle('small', scrollY > 160 && scrollY > y); if (scrollY < y - 8) f.classList.remove('small'); y = scrollY; }, { passive: true });
  }

  /* data names get i18n keys */
  NF.PRODUCTS.forEach((p) => { p._k = 'prod.' + p.id; }); NF.CATS.forEach((c) => { c._k = 'cat.' + c.id; });
  NF.RECIPES.forEach((x) => { x._k = 'rec.' + x.id; }); NF.BUNDLES.forEach((x) => { x._k = 'bundle.' + x.id; }); NF.IFTAR.forEach((x) => { x._k = 'iftar.' + x.id; });
  Object.keys(NF.CUTS).forEach((k) => { NF.CUTS[k]._k = 'cut.' + k; }); Object.keys(NF.SIZES).forEach((k) => { NF.SIZES[k]._k = 'size.' + k; });
  Object.keys(NF.TRIMS).forEach((k) => { NF.TRIMS[k]._k = 'trim.' + k; }); Object.keys(NF.GRADES).forEach((k) => { NF.GRADES[k]._k = 'grade.' + k; });
  NF.PRODUCTS.forEach((p) => { if (p.cutLabels) Object.keys(p.cutLabels).forEach((k) => { p.cutLabels[k]._k = 'cut.' + p.id + '.' + k; }); });

  /* ---------- boot ---------- */
  async function boot() {
    try { const r = await fetch('i18n/en.json', { cache: 'no-cache' }); DICT.en = await r.json(); } catch (e) {}
    if (window.NasUnderstand) fetch('../shared/understand/lexicon.json').then((r) => r.json()).then((lex) => { window.NasU = NasUnderstand.create(lex); }).catch(() => {});
    await loadLangList();
    if (S.lang !== 'en' && !(await loadLang(S.lang))) S.lang = 'en';
    applyLang(); applyA11y(); buildNav(); slotLabel(); fabWatch();
    $('#slotBtn').onclick = slotSheet; $('#slotBtnM').onclick = slotSheet;
    $('#langBtn').onclick = () => accessPop();
    $('#fab').onclick = () => NFChat.open();
    window.NFTopLabel = () => E('x.toTop', 'Back to top');
    render(false);
    if (!location.hash) history.replaceState(null, '', '#/');
  }
  window.NFApp = { accessPop: () => accessPop(), E, SUB, receipt: (o) => receipt(o), problem: (o) => problem(o), nextSlot: () => whenText(), slotLabel: () => slotLabel(), T, N, money, P, pimg, addLine, fly, unitPrice, defOpts, describe, priceLabel, findProducts, findRecipe, scaleRecipe, peopleIn, fold, dist, h, svg, IC, S: () => S, save, go, toast, sheet, closeSheet, LANGS, LG, pickLang, totals, count, badge, rerender, setAct };
  document.addEventListener('DOMContentLoaded', boot);
})();

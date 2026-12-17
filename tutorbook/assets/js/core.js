/* TutorBook core: helpers, icons, router with animated page transitions, modal/sheet/toast/drawer, scroll reveal. */
(function () {
  'use strict';
  const B = window.BRAND;
  const RMq = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = { get matches() { return RMq.matches || document.documentElement.classList.contains('a11y-still'); }, addEventListener: (...a) => RMq.addEventListener(...a) };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const money = (p, opts = {}) => {
    if (p == null || isNaN(p)) return '£–';
    const v = p / 100;
    return '£' + (opts.whole || Number.isInteger(v) ? v.toLocaleString('en-GB') : v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  };
  const pad = (n) => String(n).padStart(2, '0');
  const d2 = (d) => (d instanceof Date ? d : new Date(d));
  const fmtDate = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => d2(d).toLocaleDateString('en-GB', o);
  const fmtTime = (d) => { const x = d2(d); return pad(x.getHours()) + ':' + pad(x.getMinutes()); };
  const isoDay = (d) => { const x = d2(d); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const ago = (d) => {
    const s = (Date.now() - d2(d).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago';
    return fmtDate(d, { day: 'numeric', month: 'short' });
  };

  /* ---------- Icons: one hand-drawn line style, 24px grid, 1.8 stroke, round joins ---------- */
  const P = {
    arrow: '<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>',
    back: '<path d="M19 12H6M11 6.5 5.5 12l5.5 5.5"/>',
    menu: '<path d="M4 7.5h16M4 12h11M4 16.5h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    phone: '<path d="M6.6 3.8 9 4.3l1.3 3.6-1.8 1.5a11 11 0 0 0 6.1 6.1l1.5-1.8 3.6 1.3.5 2.4c.1.7-.4 1.4-1.1 1.5C11.6 19.4 4.6 12.4 5.1 5c.1-.8.8-1.3 1.5-1.2Z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/>',
    chat: '<path d="M4.5 18.5 5.6 15A7.5 7.5 0 1 1 9 18.4Z"/>',
    whatsapp: '<path d="M4.5 19.5 5.7 16a8 8 0 1 1 2.6 2.5Z"/><path d="M9.3 8.6c.2-.4.6-.4.8 0l.6 1.3c.1.3 0 .5-.2.7l-.4.4c.5 1 1.3 1.8 2.3 2.3l.4-.4c.2-.2.5-.3.7-.2l1.3.6c.4.2.4.6 0 .8-1 .8-2.1.9-3.3.2a7 7 0 0 1-2.4-2.4c-.7-1.2-.6-2.3.2-3.3Z"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 19.5c1.2-3.3 4-5 7.2-5s6 1.7 7.2 5"/>',
    users: '<circle cx="9" cy="9" r="3.3"/><path d="M3 19c.9-2.9 3.2-4.4 6-4.4s5.1 1.5 6 4.4"/><path d="M15.5 5.8a3.2 3.2 0 0 1 0 6.3M17.6 14.8c1.6.6 2.8 2 3.4 4"/>',
    book: '<path d="M12 6.5C10 5 7.5 4.5 4 4.8v13c3.5-.3 6 .2 8 1.7 2-1.5 4.5-2 8-1.7v-13c-3.5-.3-6 .2-8 1.7Z"/><path d="M12 6.5v13"/>',
    access: '<circle cx="12" cy="4.8" r="1.9"/><path d="M4.5 8.5c2.4.8 4.9 1.2 7.5 1.2s5.1-.4 7.5-1.2M12 9.7v4.6m0 0-3 6.2m3-6.2 3 6.2"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.4 5.3 3.4 8.5s-1 6-3.4 8.5c-2.4-2.5-3.4-5.3-3.4-8.5s1-6 3.4-8.5Z"/>',
    video: '<rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 10.5 5-3v9l-5-3"/>',
    videoOff: '<path d="M7 6.5h6c1.4 0 2.5 1.1 2.5 2.5v6M15.5 17.5H5.5c-1.4 0-2.5-1.1-2.5-2.5V9M15.5 10.5l5-3v9l-3.3-2M3 3l18 18"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>',
    micOff: '<path d="M9 9V6.5a3 3 0 0 1 6 0v5M14.4 13.9A3 3 0 0 1 9 12M5.5 11.5a6.5 6.5 0 0 0 10.8 4.9M18.5 11.5c0 .7-.1 1.3-.3 1.9M12 18v2.5M3.5 3.5l17 17"/>',
    screen: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20M12 13V8M9.5 10.5 12 8l2.5 2.5"/>',
    pen: '<path d="M4.5 19.5 5.5 15 15.8 4.7a2 2 0 0 1 2.9 0l.6.6a2 2 0 0 1 0 2.9L9 18.5Z"/><path d="m14 6.5 3.5 3.5"/>',
    hand: '<path d="M8 12V5.8a1.4 1.4 0 0 1 2.8 0V11M10.8 10.5V4.5a1.4 1.4 0 0 1 2.8 0v6M13.6 10.5V6a1.4 1.4 0 0 1 2.8 0v6.5M16.4 11a1.4 1.4 0 0 1 2.8 0v2.7c0 4-2.5 6.8-6.3 6.8-2.4 0-3.9-1-5.2-2.9L5 13.8a1.4 1.4 0 0 1 2.2-1.7L8 13"/>',
    star: '<path d="m12 3.8 2.5 5.2 5.6.7-4.1 3.9 1 5.6-5-2.8-5 2.8 1-5.6-4.1-3.9 5.6-.7Z"/>',
    trophy: '<path d="M8 4.5h8v4.5a4 4 0 0 1-8 0Z"/><path d="M8 6H4.8c0 2.4 1.2 4 3.4 4.3M16 6h3.2c0 2.4-1.2 4-3.4 4.3M12 13v3.5M8.5 20h7l-.7-3.5H9.2Z"/>',
    chart: '<path d="M4 4v16h16"/><path d="m7.5 14.5 3.5-4 3 2.5 5-6"/>',
    home: '<path d="M4 11 12 4.5 20 11"/><path d="M6 9.5V19.5h12V9.5"/><path d="M10 19.5v-5h4v5"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
    bag: '<path d="M5 8h14l-1 12H6Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    file: '<path d="M6.5 3.5h7l4 4v13h-11Z"/><path d="M13.5 3.5v4h4M9 12.5h6M9 16h6"/>',
    upload: '<path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 15v4.5h15V15"/>',
    download: '<path d="M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M4.5 15v4.5h15V15"/>',
    settings: '<circle cx="12" cy="12" r="2.8"/><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6"/>',
    logout: '<path d="M14 4.5H6.5v15H14M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4 4"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    edit: '<path d="M4.5 19.5h4L19 9a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4.5 15.5Z"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
    eye: '<path d="M2.8 12S6 5.5 12 5.5 21.2 12 21.2 12 18 18.5 12 18.5 2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    bulb: '<path d="M9 17.5h6M10 20.5h4M8.5 14.5a6 6 0 1 1 7 0c-.8.6-1 1.3-1 2.5h-5c0-1.2-.2-1.9-1-2.5Z"/>',
    school: '<path d="M3 9.5 12 5l9 4.5-9 4.5Z"/><path d="M6.5 11.3v4.5c1.5 1.5 3.4 2.2 5.5 2.2s4-.7 5.5-2.2v-4.5M21 9.5v5"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
    timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 13V9.5M9.5 3h5M18.5 6.5l1.5-1.5"/>',
    layers: '<path d="m12 4 8.5 4.5L12 13 3.5 8.5Z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>',
    cards: '<rect x="6.5" y="3.5" width="12" height="16" rx="2" transform="rotate(8 12 12)"/><rect x="4.5" y="4.5" width="12" height="16" rx="2"/>',
    spinner: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v8.5l6 6M12 12l-7.3 4.3"/>',
    code: '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
    quiz: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1v.8M12 16.6v.1"/>',
    traffic: '<rect x="8" y="2.5" width="8" height="19" rx="4"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    record: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.8" fill="currentColor"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M21.5 12h-2M4.5 12h-2M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4M18.7 18.7l-1.4-1.4M6.7 6.7 5.3 5.3"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>',
    speaker: '<path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    lang: '<path d="M4 5.5h9M8.5 3.5v2M11 5.5c-.8 3.8-3.4 6.8-6.5 8.2M6.5 9c1 1.8 2.6 3.2 4.5 4"/><path d="m12.5 20.5 4-9.5 4 9.5M14 17h5"/>',
    shield: '<path d="M12 3.5 19 6v5.5c0 4.4-3 8-7 9-4-1-7-4.6-7-9V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    heart: '<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10Z"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3.5 9h17v-3h-17ZM12 6v14M12 6c-1-2.5-4.5-3.3-4.5-1 0 1.2 1.5 1 4.5 1ZM12 6c1-2.5 4.5-3.3 4.5-1 0 1.2-1.5 1-4.5 1Z"/>',
    send: '<path d="M4 12 20 4.5 15.5 20l-3.3-6.2Z"/><path d="m12.2 13.8 7.8-9.3"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>',
    copy: '<rect x="8" y="8" width="11.5" height="11.5" rx="2"/><path d="M15.5 8V5.5a1.5 1.5 0 0 0-1.5-1.5H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5H8"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.5"/>',
    expand: '<path d="M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5"/>',
    undo: '<path d="M8.5 5.5 4.5 9.5l4 4"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
    redo: '<path d="m15.5 5.5 4 4-4 4"/><path d="M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3"/>',
    eraser: '<path d="m4.5 15.5 9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8l-7 7h-4Z"/><path d="M9 11l4.5 4.5M11.5 19.5h8"/>',
    text: '<path d="M5.5 6.5V4.5h13v2M12 4.5v15M9 19.5h6"/>',
    shapes: '<rect x="3.5" y="12" width="8" height="8" rx="1"/><circle cx="16.5" cy="7.5" r="4"/><path d="m16.5 13.5 4 6.5h-8Z"/>',
    line: '<path d="M5 19 19 5"/>',
    square: '<rect x="4.5" y="4.5" width="15" height="15" rx="1.5"/>',
    circle: '<circle cx="12" cy="12" r="8"/>',
    arrowTool: '<path d="M5 19 18.5 5.5M11 5.5h7.5V13"/>',
    hl: '<path d="m14.5 4.5 5 5-8 8H6.5v-5Z"/><path d="M4 20.5h9"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
    pip: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="12" y="11.5" width="6.5" height="5" rx="1"/>',
    wifi: '<path d="M3 9.5a13 13 0 0 1 18 0M6 12.8a8.6 8.6 0 0 1 12 0M9 16a4.2 4.2 0 0 1 6 0"/><circle cx="12" cy="19" r=".9"/>',
    smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c.8 1.3 2 2 3.5 2s2.7-.7 3.5-2M9 9.8v.4M15 9.8v.4"/>',
    flag: '<path d="M5.5 20.5V4.5M5.5 5c4-2 6.5 2 11 0v8c-4.5 2-7-2-11 0"/>',
    briefcase: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5h6v2.5M3.5 12.5h17"/>',
    play: '<path d="M7.5 5v14l11-7Z"/>',
    pause: '<path d="M8 5.5v13M16 5.5v13"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1"/>',
    pound: '<path d="M16.5 6.5A3.8 3.8 0 0 0 9 7.8V18.5M6.5 12.5h7M6.5 18.5h11"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.7"/><circle cx="16.9" cy="7.1" r=".6" fill="currentColor"/>',
    tiktok: '<path d="M13.5 4v10.5a3.5 3.5 0 1 1-3-3.5M13.5 4c.4 2.4 2 4 4.5 4.3"/>',
    linkedin: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 10.5v5.5M8.5 7.8v.1M12 16v-3.2c0-1.4.9-2.3 2-2.3s2 .9 2 2.3V16M12 10.5V16"/>',
    facebook: '<path d="M13.5 20.5v-7h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4a20 20 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4V10.5H8v3h2.5v7"/>',
    sparkle: '<path d="M12 4c.6 3.8 2.2 5.4 6 6-3.8.6-5.4 2.2-6 6-.6-3.8-2.2-5.4-6-6 3.8-.6 5.4-2.2 6-6Z"/>',
    dot: '<circle cx="12" cy="12" r="3" fill="currentColor"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.7-8.7M16.5 6.5l2.5 2.5M14 9l2 2"/>',
    inbox: '<path d="M4 13.5 6.5 5h11l2.5 8.5V19H4Z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.dot}</svg>`;

  /* ---------- Animated mount/unmount helpers ---------- */
  function animateOut(el, cls = 'is-leaving', fallback = 420) {
    return new Promise((res) => {
      if (!el || RM.matches) { res(); return; }
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      el.classList.add(cls);
      el.addEventListener('animationend', fin, { once: true });
      el.addEventListener('transitionend', fin, { once: true });
      setTimeout(fin, fallback);
    });
  }

  /* ---------- Toasts ---------- */
  function toast(msg, kind = 'ok', ms = 3600) {
    let host = $('#toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const t = document.createElement('div');
    t.className = 'toast toast-' + kind;
    t.innerHTML = icon(kind === 'err' ? 'close' : kind === 'info' ? 'bell' : 'check') + '<span>' + esc(msg) + '</span>';
    host.appendChild(t);
    setTimeout(async () => { await animateOut(t, 'is-leaving', 500); t.remove(); }, ms);
  }

  /* ---------- Modal / sheet (animated in and out, focus trapped, Esc closes) ---------- */
  const stack = [];
  function modal({ title = '', body = '', wide = false, full = false, onClose, actions = '', cls = '' } = {}) {
    const lastFocus = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal-bg" data-close></div>
      <div class="modal ${wide ? 'modal-wide' : ''} ${full ? 'modal-full' : ''} ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head"><h2 class="modal-title">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
        <div class="modal-body"></div>
        ${actions ? `<div class="modal-actions">${actions}</div>` : ''}
      </div>`;
    const bodyEl = $('.modal-body', wrap);
    if (typeof body === 'string') bodyEl.innerHTML = body; else bodyEl.appendChild(body);
    document.body.appendChild(wrap);
    lockScroll(true);
    requestAnimationFrame(() => wrap.classList.add('is-open'));
    const api = {
      el: wrap, body: bodyEl,
      async close(val) {
        if (api.closed) return; api.closed = true;
        wrap.classList.remove('is-open'); wrap.classList.add('is-closing');
        await animateOut($('.modal', wrap), 'is-leaving', 380);
        wrap.remove(); stack.splice(stack.indexOf(api), 1);
        if (!stack.length) lockScroll(false);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        onClose && onClose(val);
      },
    };
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) api.close(); });
    stack.push(api);
    setTimeout(() => { const f = $('input,select,textarea,button:not([data-close])', $('.modal', wrap)); (f || $('.modal', wrap)).focus({ preventScroll: true }); }, 60);
    return api;
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stack.length) stack[stack.length - 1].close();
    if (e.key === 'Tab' && stack.length) {
      const m = $('.modal', stack[stack.length - 1].el);
      const f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', m).filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  function confirmBox(text, { ok = 'Yes, go ahead', cancel = 'Cancel', danger = false } = {}) {
    return new Promise((res) => {
      const m = modal({ title: 'Please confirm', body: `<p>${esc(text)}</p>`, actions: `<button class="btn btn-ghost" data-v="0">${esc(cancel)}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-v="1">${esc(ok)}</button>`, onClose: (v) => res(v === true) });
      m.el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) m.close(b.dataset.v === '1'); });
    });
  }
  let scrollY0 = 0;
  function lockScroll(on) {
    const h = document.documentElement;
    if (on && !h.classList.contains('locked')) { scrollY0 = window.scrollY; h.classList.add('locked'); document.body.style.top = -scrollY0 + 'px'; }
    else if (!on && h.classList.contains('locked')) { h.classList.remove('locked'); document.body.style.top = ''; window.scrollTo({ top: scrollY0, left: 0, behavior: 'instant' }); }
  }

  /* ---------- Forms ---------- */
  function formData(form) {
    const o = {};
    new FormData(form).forEach((v, k) => { if (k in o) { o[k] = [].concat(o[k], v); } else o[k] = typeof v === 'string' ? v.trim() : v; });
    $$('input[type=checkbox]', form).forEach((c) => { if (!c.name) return; const many = $$(`input[type=checkbox][name="${c.name}"]`, form).length > 1; if (!many) o[c.name] = c.checked; else if (!(c.name in o)) o[c.name] = []; });
    return o;
  }
  function field({ name, label, type = 'text', value = '', req = false, opts = null, hint = '', ph = '', attrs = '', full = false }) {
    const id = 'f_' + name + '_' + Math.random().toString(36).slice(2, 6);
    let input;
    if (type === 'select') input = `<select id="${id}" name="${name}" ${req ? 'required' : ''} ${attrs}>${(opts || []).map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    else if (type === 'textarea') input = `<textarea id="${id}" name="${name}" rows="4" placeholder="${esc(ph)}" ${req ? 'required' : ''} ${attrs}>${esc(value)}</textarea>`;
    else if (type === 'checkbox') return `<label class="check ${full ? 'full' : ''}"><input type="checkbox" name="${name}" ${value ? 'checked' : ''} ${req ? 'required' : ''} ${attrs}><span class="check-box">${icon('check')}</span><span>${label}</span></label>`;
    else input = `<input id="${id}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(ph)}" ${req ? 'required' : ''} ${attrs}>`;
    return `<div class="field ${full ? 'full' : ''}"><label for="${id}">${esc(label)}${req ? '' : ' <span class="opt">(optional)</span>'}</label>${input}${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
  }

  /* ---------- Router with View Transitions ---------- */
  const routes = [];
  let current = null, navigating = false, pendingHash = null;
  function route(pattern, handler, meta = {}) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    routes.push({ re, keys, handler, meta, pattern });
  }
  function match(path) {
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) { const params = {}; r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); return { r, params }; }
    }
    return null;
  }
  function parseHash() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs || '')) };
  }
  function go(path, { replace = false } = {}) {
    const h = '#' + path;
    if (location.hash === h) { render(); return; }
    if (replace) history.replaceState(null, '', h); else history.pushState(null, '', h);
    render();
  }
  async function render() {
    if (navigating) { pendingHash = location.hash; return; }
    navigating = true;
    const { path, query } = parseHash();
    const anchor = path.includes('~') ? path.split('~')[1] : null;
    const cleanPath = path.split('~')[0];
    const m = match(cleanPath) || match('/404');
    const view = $('#view');
    const doSwap = async () => {
      const out = document.createElement('div');
      out.className = 'page';
      try {
        const res = await m.r.handler({ params: m.params, query, path: cleanPath });
        if (typeof res === 'string') out.innerHTML = res; else if (res) out.appendChild(res);
      } catch (err) { console.error(err); out.innerHTML = `<section class="sec"><div class="wrap narrow"><h1>Something went wrong</h1><p>${esc(err.message || err)}</p><a class="btn btn-primary" href="#/">Back home</a></div></section>`; }
      view.replaceChildren(out);
      document.body.dataset.area = m.r.meta.area || 'site';
      document.title = (m.r.meta.title ? (typeof m.r.meta.title === 'function' ? m.r.meta.title(m.params) : m.r.meta.title) + ' · ' : '') + B.name;
      if (!anchor) window.scrollTo({ top: 0, behavior: 'instant' });
      current = { path: cleanPath, query, params: m.params, meta: m.r.meta };
      document.dispatchEvent(new CustomEvent('tb:route', { detail: current }));
      hydrate(out);
      if (anchor) setTimeout(() => { const t = document.getElementById(anchor); t && t.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' }); }, 120);
    };
    const sameArea = current && current.path === cleanPath;
    if (document.startViewTransition && !RM.matches && current && !sameArea) {
      const dir = depth(cleanPath) < depth(current.path) ? 'back' : 'fwd';
      document.documentElement.dataset.nav = dir;
      const vt = document.startViewTransition(doSwap);
      try { await vt.finished; } catch (e) {}
    } else if (current && !RM.matches && !sameArea) {
      await animateOut(view.firstElementChild, 'page-out', 260);
      await doSwap();
    } else await doSwap();
    navigating = false;
    if (pendingHash && pendingHash !== '#' + (current && current.path)) { pendingHash = null; render(); } else pendingHash = null;
  }
  const depth = (p) => p.split('/').filter(Boolean).length;
  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', () => { if (!navigating) render(); });

  /* ---------- Hydration: reveals, counters, tabs, accordions ---------- */
  let io;
  function hydrate(root = document) {
    if (!io) io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); if (en.target.dataset.count != null) countUp(en.target); } }), { rootMargin: '0px 0px -24px 0px', threshold: 0 });
    $$('[data-reveal],[data-count],.split', root).forEach((el) => {
      if (el.classList.contains('split') && !el.dataset.split) splitWords(el);
      if (RM.matches) { el.classList.add('in'); if (el.dataset.count != null) el.textContent = Number(el.dataset.count).toLocaleString('en-GB') + (el.dataset.suffix || ''); } else io.observe(el);
    });
    // Safety net: anything already on screen or scrolled past shows, so no area is ever left empty.
    setTimeout(() => $$('[data-reveal]:not(.in),[data-count]:not(.in),.split:not(.in)', root).forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('in'); io.unobserve(el); if (el.dataset.count != null) countUp(el); } }), 1600);
    $$('[data-stagger]', root).forEach((g) => $$(':scope > *', g).forEach((c, i) => c.style.setProperty('--i', i)));
    $$('.tabs', root).forEach(initTabs);
  }
  function splitWords(el) {
    el.dataset.split = '1';
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w));
            else { const s = document.createElement('span'); s.className = 'w'; s.innerHTML = '<span>' + esc(w) + '</span>'; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
      });
    };
    walk(el);
    $$('.w', el).forEach((w, i) => w.style.setProperty('--i', i));
  }
  function countUp(el) {
    const to = Number(el.dataset.count), suf = el.dataset.suffix || '', dur = 1400, t0 = performance.now();
    const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * e).toLocaleString('en-GB') + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function initTabs(t) {
    if (t.dataset.ready) return; t.dataset.ready = '1';
    const btns = $$('[role=tab]', t), ind = document.createElement('span');
    ind.className = 'tab-ind'; $('.tab-list', t).appendChild(ind);
    const sel = (b, focus) => {
      btns.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute('aria-controls')); if (p) { if (on) { p.hidden = false; p.classList.remove('in'); requestAnimationFrame(() => p.classList.add('in')); } else p.hidden = true; } });
      ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`;
      if (focus) b.focus();
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => sel(b));
      b.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') sel(btns[(i + 1) % btns.length], true); if (e.key === 'ArrowLeft') sel(btns[(i - 1 + btns.length) % btns.length], true); });
    });
    requestAnimationFrame(() => sel(btns.find((b) => b.getAttribute('aria-selected') === 'true') || btns[0]));
  }
  function tabs(id, items) {
    return `<div class="tabs"><div class="tab-list" role="tablist">${items.map((it, i) => `<button role="tab" id="${id}-t${i}" aria-controls="${id}-p${i}" aria-selected="${i === 0}">${it.label}</button>`).join('')}</div>${items.map((it, i) => `<div class="tab-panel" role="tabpanel" id="${id}-p${i}" aria-labelledby="${id}-t${i}" ${i ? 'hidden' : ''}>${it.html}</div>`).join('')}</div>`;
  }
  function accordion(items) {
    return `<div class="acc">${items.map((it, i) => `<div class="acc-item"><button class="acc-q" aria-expanded="false" aria-controls="acc-${i}-${it.q.length}"><span>${esc(it.q)}</span><span class="acc-pm">${icon('plus')}</span></button><div class="acc-a" id="acc-${i}-${it.q.length}"><div><div class="acc-in">${it.a}</div></div></div></div>`).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const q = e.target.closest('.acc-q');
    if (q) { const open = q.getAttribute('aria-expanded') === 'true'; q.setAttribute('aria-expanded', !open); q.parentElement.classList.toggle('open', !open); }
    const a = e.target.closest('a[href^="#/"]');
    if (a && !e.metaKey && !e.ctrlKey && !a.target) { e.preventDefault(); go(a.getAttribute('href').slice(1)); }
    const c = e.target.closest('[data-copy]');
    if (c) { navigator.clipboard.writeText(c.dataset.copy).then(() => toast('Copied'), () => toast('Copy failed. Select and copy it by hand.', 'err')); }
  });

  /* ---------- Ripple on buttons (position-aware hover fill) ---------- */
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn,.icon-btn,.chip');
    if (!b || RM.matches) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--rx', e.clientX - r.left + 'px');
    b.style.setProperty('--ry', e.clientY - r.top + 'px');
    b.classList.remove('rip'); void b.offsetWidth; b.classList.add('rip');
  });
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest('.btn');
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--hx', ((e.clientX - r.left) / r.width) * 100 + '%');
  });

  /* ---------- Misc ---------- */
  /* No visitor-facing link leaves the site. waLink and mailLink now open the in-site "Message us" form (TB.messageUs,
     set up in site.js), and gcalLink gives an .ics file the phone or laptop adds to any calendar. The real WhatsApp and
     email links are kept for staff tools only, as waOut and mailOut. */
  const msgHref = (topic, text) => '#msg?topic=' + encodeURIComponent(topic || '') + '&text=' + encodeURIComponent(text || '');
  function waLink(text) { return msgHref('', text); }
  function mailLink(subject, body) { return msgHref(subject, body); }
  function waOut(text, num = B.contact.whatsapp) { return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text); }
  function mailOut(subject, body, to = B.contact.email) { return 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); }
  function ics({ title, start, end, details = '', location = '', desc, loc }) {
    const f = (d) => d2(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const e = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TutorBook//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + uid('ev') + '@' + (B.domain || 'tutorbook'), 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(start), 'DTEND:' + f(end || d2(start).getTime() + 3600000), 'SUMMARY:' + e(title), 'DESCRIPTION:' + e(desc || details), 'LOCATION:' + e(loc || location), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function gcalLink(ev) { return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics(ev)); }
  function addToCalendar(ev, name) { download((name || String(ev.title || 'event').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, '') || 'event') + '.ics', ics(ev), 'text/calendar'); toast('Calendar file saved. Open it to add the date.'); }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#msg"], a[href^="data:text/calendar"]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    const href = a.getAttribute('href');
    if (href.startsWith('data:')) { download('tutorbook-' + isoDay(new Date()) + '.ics', decodeURIComponent(href.slice(href.indexOf(',') + 1)), 'text/calendar'); toast('Calendar file saved. Open it to add the date.'); return; }
    const q = new URLSearchParams(href.split('?')[1] || '');
    if (window.TB && TB.messageUs) TB.messageUs({ topic: q.get('topic') || '', message: q.get('text') || '' });
  }, true);
  function initials(n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join(''); }
  function avatar(name, cls = '') { const hue = [...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % 4; return `<span class="av av-${hue} ${cls}" aria-hidden="true">${esc(initials(name))}</span>`; }
  function empty(text, ic = 'sparkle', action = '') { return `<div class="empty">${icon(ic)}<p>${esc(text)}</p>${action}</div>`; }
  function sparkline(vals, w = 120, h = 36) {
    if (!vals.length) return '';
    const max = Math.max(...vals, 1), min = Math.min(...vals, 0), sx = w / Math.max(1, vals.length - 1);
    const pts = vals.map((v, i) => [i * sx, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path d="M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="3" fill="currentColor"/></svg>`;
  }
  function download(name, content, type = 'text/plain') {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function csv(rows) { return rows.map((r) => r.map((c) => { const s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n'); }

  window.TB = { $, $$, esc, sleep, uid, money, fmtDate, fmtTime, isoDay, ago, pad, icon, ICONS: P, toast, modal, confirmBox, lockScroll, formData, field, route, go, render, hydrate, tabs, accordion, animateOut, waLink, mailLink, gcalLink, waOut, mailOut, ics, addToCalendar, initials, avatar, empty, sparkline, download, csv, RM, get current() { return current; } };
})();

/* TutorBook public site: shell (header, drawer, footer, floating actions) and every public page. */
(function () {
  'use strict';
  const { $, $$, esc, icon, toast, modal, route, go, field, formData, waLink, mailLink, gcalLink, money, fmtDate, fmtTime, isoDay, accordion, tabs, pad } = TB;
  const B = window.BRAND;
  const IMG = (n, sm) => `assets/img/photos/${n}${sm ? '-sm' : ''}.webp`;
  const pic = (n, alt, cls = '') => `<img src="${IMG(n)}" srcset="${IMG(n, 1)} 720w, ${IMG(n)} 1400w" sizes="(max-width: 760px) 100vw, 50vw" alt="${esc(alt)}" loading="lazy" decoding="async" class="${cls}">`;
  const tel = `<a class="link" href="tel:${B.contact.phoneIntl}">${B.contact.phone}</a>`;
  const SUBJECTS = ['English', 'Maths', 'Science'];
  const LEVELS = [['KS2', 'Years 3 to 6, including SATs'], ['KS3', 'Years 7 to 9'], ['GCSE', 'Years 10 and 11'], ['A-level', 'Years 12 and 13']];
  const YEARS = ['Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'];
  const levelOf = (y) => { const n = parseInt(String(y).replace(/\D/g, ''), 10); return n <= 6 ? 'KS2' : n <= 9 ? 'KS3' : n <= 11 ? 'GCSE' : 'A-level'; };

  /* ---------------- Shell ---------------- */
  const NAV = [
    { label: 'Tuition', items: [['#/online', 'video', 'Online tuition', 'Live 1-to-1 and small groups in our own classroom'], ['#/in-centre', 'home', 'In-centre tuition', 'Small groups and 1-to-1 at the centre'], ['#/consultation', 'calendar', 'Consultations and assessments', 'Book a diagnostic assessment or a chat with a senior tutor'], ['#/prices', 'pound', 'Prices', 'Monthly costs and a calculator'], ['#/schools', 'school', 'Schools and community', 'Workshops, crash courses and partner programmes'], ['#/mentoring', 'compass', 'Mentoring and consulting', 'University, apprenticeships, careers and interviews']] },
    { label: 'Subjects', items: [['#/subjects/maths', 'chart', 'Maths', 'KS2 to A-level'], ['#/subjects/english', 'book', 'English', 'KS2 to A-level'], ['#/subjects/science', 'bulb', 'Science', 'Biology, Chemistry, Physics'], ['#/tutors', 'users', 'Find a tutor', 'Filter by subject and level']] },
    { label: 'Free tools', items: [['#/level-check', 'quiz', 'Free level check', 'Ten minutes, instant result'], ['#/revision-planner', 'calendar', 'Revision timetable builder', 'Make a plan and download it'], ['#/brain-teaser', 'sparkle', 'Daily brain teaser', 'A new puzzle every day'], ['#/resources', 'file', 'Free resources', 'Past papers and revision sheets'], ['#/dates', 'timer', 'Exam countdowns and term dates', 'Plus holiday courses']] },
    { label: 'About', items: [['#/about', 'heart', 'Our story', 'Why TutorBook exists'], ['#/results', 'trophy', 'Results and reviews', 'What families say'], ['#/faq', 'quiz', 'Parent FAQs', 'Safeguarding, cancellations, homework'], ['#/contact', 'phone', 'Contact us', 'Call, send a message or visit'], ['#/careers', 'briefcase', 'Become a tutor', 'Join the team'], ['#/refer', 'gift', 'Refer a friend and gift vouchers', 'Share TutorBook']] },
    { label: 'Shop', href: '#/shop' },
  ];
  const LANGS = [['', 'English', 'English', 'gb'], ['ur', 'اردو', 'Urdu', 'pk'], ['bn', 'বাংলা', 'Bengali', 'bd'], ['pa', 'ਪੰਜਾਬੀ', 'Punjabi', 'in'], ['gu', 'ગુજરાતી', 'Gujarati', 'in'], ['hi', 'हिन्दी', 'Hindi', 'in'], ['ar', 'العربية', 'Arabic', 'sa'], ['so', 'Soomaali', 'Somali', 'so'], ['pl', 'Polski', 'Polish', 'pl'], ['ro', 'Română', 'Romanian', 'ro'], ['lt', 'Lietuvių', 'Lithuanian', 'lt'], ['tr', 'Türkçe', 'Turkish', 'tr'], ['fr', 'Français', 'French', 'fr'], ['es', 'Español', 'Spanish', 'es'], ['pt', 'Português', 'Portuguese', 'pt'], ['zh-CN', '中文', 'Chinese', 'cn']];
  const RTL = ['ur', 'ar'];
  const flag = (f, cls = '') => `<img class="flag notranslate ${cls}" translate="no" src="assets/img/flags/${f}.svg" alt="" width="22" height="16" decoding="async">`;
  const langOf = (l) => LANGS.find((x) => x[0] === l) || LANGS[0];
  const curLang = () => { try { return localStorage.getItem('tb.lang') || ''; } catch (e) { return ''; } };
  function showLang(l) {
    const code = l ? l.split('-')[0].toUpperCase() : 'EN';
    $$('.tr-code').forEach((x) => (x.textContent = code));
    $$('.tr-cur').forEach((x) => (x.src = 'assets/img/flags/' + langOf(l)[3] + '.svg'));
    $$('.ftr-lang-name').forEach((x) => (x.textContent = langOf(l)[1]));
    $$('[data-lang]').forEach((b) => { const on = b.dataset.lang === l; b.setAttribute(b.getAttribute('role') === 'menuitemradio' ? 'aria-checked' : 'aria-pressed', on); });
    $$('#langSel, #drLang').forEach((x) => (x.value = l));
    const n = (LANGS.find((x) => x[0] === l) || LANGS[0])[2];
    const tb = $('#trBtn'); if (tb) tb.setAttribute('aria-label', 'Translate this site. Now showing ' + n);
  }
  let gtP = null;
  function gtLoad() {
    if (gtP) return gtP;
    gtP = new Promise((res, rej) => {
      if (!document.getElementById('gt')) { const d = document.createElement('div'); d.id = 'gt'; d.className = 'gt-host'; document.body.appendChild(d); }
      window.tbGTReady = () => { try { new google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: LANGS.slice(1).map((x) => x[0]).join(','), autoDisplay: false }, 'gt'); } catch (e) { rej(e); return; } let n = 0; const w = setInterval(() => { const c = document.querySelector('.goog-te-combo'); if (c || ++n > 60) { clearInterval(w); c ? res(c) : rej(new Error('no combo')); } }, 100); };
      const s = document.createElement('script'); s.src = 'https://translate.google.com/translate_a/element.js?cb=tbGTReady'; s.async = true;
      s.onerror = () => rej(new Error('blocked')); document.head.appendChild(s);
      setTimeout(() => rej(new Error('timeout')), 9000);
    }).catch((e) => { gtP = null; throw e; });
    return gtP;
  }
  function gtCookie(v) {
    const parts = location.hostname.split('.'); const doms = ['', location.hostname, parts.length > 1 ? '.' + parts.slice(-2).join('.') : ''];
    doms.forEach((d) => { document.cookie = 'googtrans=' + (v ? '/en/' + v : '') + ';path=/' + (d ? ';domain=' + d : '') + (v ? '' : ';expires=Thu, 01 Jan 1970 00:00:00 GMT'); });
  }
  async function setLang(l, quiet) {
    const was = curLang();
    try { l ? localStorage.setItem('tb.lang', l) : localStorage.removeItem('tb.lang'); } catch (e) {}
    showLang(l);
    // Only the page text reads right to left for Urdu and Arabic; the header, menu and footer keep their places so nothing jumps.
    document.documentElement.dir = 'ltr';
    const vw = document.getElementById('view'); if (vw) vw.dir = RTL.includes(l) ? 'rtl' : 'ltr';
    document.documentElement.lang = l || 'en-GB';
    if (!l) { gtCookie(''); const r = document.documentElement.classList; if (was && (r.contains('translated-ltr') || r.contains('translated-rtl'))) location.reload(); return; }
    gtCookie(l);
    try {
      const c = await gtLoad();
      c.value = l; c.dispatchEvent(new Event('change'));
      if (!quiet) toast('Translating with Google. Some words may not be exact.', 'info');
    } catch (e) {
      if (location.hostname.endsWith(B.domain)) location.href = `https://translate.google.com/translate?sl=en&tl=${l}&u=${encodeURIComponent(location.href)}`;
      else if (!quiet) toast('Google Translate could not load here. It works on the live site.', 'info');
    }
  }
  // accessibility options
  const A11Y = [['contrast', 'eye', 'High contrast', 'Stronger colours'], ['font', 'text', 'Easier font', 'Clear letter shapes'], ['still', 'pause', 'Stop motion', 'No animations'], ['links', 'line', 'Underline links', 'Spot every link'], ['space', 'list', 'More spacing', 'Lines and letters'], ['guide', 'target', 'Reading guide', 'A band that follows you'], ['dark', 'moon', 'Dark mode', 'Easier at night'], ['cursor', 'arrowTool', 'Big cursor', 'Easier to find']];
  const SIZES = [100, 115, 130, 150];
  const a11yGet = () => { try { return JSON.parse(localStorage.getItem('tb.a11y') || '{}') || {}; } catch (e) { return {}; } };
  const a11ySet = (o) => { try { localStorage.setItem('tb.a11y', JSON.stringify(o)); } catch (e) {} };
  function a11yApply(o) {
    const r = document.documentElement;
    A11Y.forEach(([k]) => { if (k !== 'dark') r.classList.toggle('a11y-' + k, !!o[k]); });
    r.style.setProperty('--a11y-zoom', (o.size || 100) / 100);
    r.classList.toggle('a11y-zoom', (o.size || 100) > 100);
    if (o.font && !document.getElementById('a11yFont')) { const l = document.createElement('link'); l.id = 'a11yFont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap'; document.head.appendChild(l); }
  }
  a11yApply(a11yGet());
  function listen() {
    const sp = $$('#listenBtn span, #a11yListen span'); const set = (t) => sp.forEach((x) => (x.textContent = t));
    if (!('speechSynthesis' in window)) { toast('Your browser cannot read pages aloud.', 'err'); return; }
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); set('Listen to this page'); return; }
    const u = new SpeechSynthesisUtterance($('#view').innerText.slice(0, 6000)); u.lang = 'en-GB'; u.rate = 1;
    u.onend = () => set('Listen to this page');
    speechSynthesis.speak(u); set('Stop reading');
  }
  function a11yWire() {
    const btn = $('#a11yBtn'), pop = $('#a11yPop'), g = $('.read-guide');
    const sync = () => {
      const o = a11yGet(), dark = document.documentElement.dataset.theme === 'dark';
      $$('.a11y-opt', pop).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === 'dark' ? dark : !!o[b.dataset.k]));
      $('#a11ySizeOut').textContent = (o.size || 100) + '%';
      $('#a11yMinus').disabled = (o.size || 100) <= SIZES[0]; $('#a11yPlus').disabled = (o.size || 100) >= SIZES[SIZES.length - 1];
      btn.classList.toggle('on', A11Y.some(([k]) => k !== 'dark' && o[k]) || (o.size || 100) > 100);
    };
    const openP = (o) => { if (o) { pop.hidden = false; requestAnimationFrame(() => pop.classList.add('open')); sync(); setTimeout(() => $('#a11yClose').focus(), 80); } else { pop.classList.remove('open'); setTimeout(() => { if (!pop.classList.contains('open')) pop.hidden = true; }, 350); } btn.setAttribute('aria-expanded', o); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); openP(pop.hidden || !pop.classList.contains('open')); });
    $('#a11yClose').addEventListener('click', () => { openP(false); btn.focus(); });
    document.addEventListener('click', (e) => { if (!pop.hidden && !e.target.closest('#a11yPop, #a11yBtn')) openP(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { openP(false); btn.focus(); } });
    $$('.a11y-opt', pop).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k === 'dark') { $('#themeBtn').click(); sync(); return; }
      const o = a11yGet(); o[k] = !o[k]; a11ySet(o); a11yApply(o); sync();
    }));
    const step = (d) => { const o = a11yGet(); const i = Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(o.size || 100) + d)); o.size = SIZES[i]; a11ySet(o); a11yApply(o); sync(); };
    $('#a11yMinus').addEventListener('click', () => step(-1)); $('#a11yPlus').addEventListener('click', () => step(1));
    $('#a11yListen').addEventListener('click', () => listen());
    $('#a11yReset').addEventListener('click', () => { a11ySet({}); a11yApply({}); sync(); toast('Accessibility options reset.'); });
    addEventListener('pointermove', (e) => { if (document.documentElement.classList.contains('a11y-guide')) g.style.transform = `translateY(${e.clientY - 22}px)`; }, { passive: true });
    sync();
  }
  function gRating() {
    const live = (DB.settings() || {}).googleRating;
    if (live && live.rating) return { rating: +live.rating, count: live.count || 0, live: true };
    const f = B.contact.googleRating || {}; return f.rating ? { rating: +f.rating, count: f.count || 0, live: false, note: f.note } : null;
  }
  // The real four-colour Google G (Shah, 17 Dec), never a typed letter.
  const GLOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
  function gStars(r) { return Array.from({ length: 5 }, (_, i) => `<span class="gs${r >= i + 0.75 ? ' on' : r >= i + 0.25 ? ' half' : ''}">${icon('star')}</span>`).join(''); }
  function gBadge(cls = '', hero = false) {
    const g = gRating(); if (!g) return '';
    // Hero (Shah, 17 Dec): five real gold stars and the score, no review count.
    if (hero) return `<a class="g-badge g-hero ${cls}" href="${B.contact.googleReviewUrl}" target="_blank" rel="noopener" aria-label="Rated ${g.rating.toFixed(1)} out of 5 on Google. Opens Google."><span class="g-g" aria-hidden="true">${GLOGO}</span><span class="g-stars" aria-hidden="true">${gStars(g.rating)}</span><b>${g.rating.toFixed(1)}</b></a>`;
    return `<a class="g-badge ${cls}" href="${B.contact.googleReviewUrl}" target="_blank" rel="noopener" aria-label="Rated ${g.rating.toFixed(1)} out of 5 on Google from ${g.count} reviews. Opens Google."><span class="g-g" aria-hidden="true">${GLOGO}</span><span class="g-stars" aria-hidden="true">${gStars(g.rating)}</span><b>${g.rating.toFixed(1)}</b><span class="g-n">on Google${g.count ? ` · ${g.count} reviews` : ''}</span></a>`;
  }
  function tpBadge(cls = '') {
    const t = B.contact.trustpilotRating; if (!t || !t.rating) return '';
    const st = Array.from({ length: 5 }, (_, i) => `<span class="tps${t.rating >= i + 0.75 ? ' on' : t.rating >= i + 0.25 ? ' half' : ''}">${icon('star')}</span>`).join('');
    return `<a class="g-badge tp-badge ${cls}" href="${B.contact.trustpilotUrl}" target="_blank" rel="noopener" aria-label="TrustScore ${t.rating.toFixed(1)} out of 5 on Trustpilot from ${t.count} reviews. Opens Trustpilot."><span class="tp-mark" aria-hidden="true">${icon('star')}</span><span class="tp-stars" aria-hidden="true">${st}</span><b>${t.rating.toFixed(1)}</b><span class="g-n">on Trustpilot${t.count ? ` · ${t.count} reviews` : ''}</span></a>`;
  }
  function reviewCarousel(dark) {
    const rv = (B.contact.reviews || []); if (!rv.length) return '';
    return `<div class="rv-car${dark ? ' on-dark' : ''}" data-car>
      <div class="rv-track" tabindex="0" role="region" aria-label="Reviews from Google and Trustpilot">${rv.map((r, i) => `<figure class="rv-card"><div class="rv-src">${r.source === 'Trustpilot' ? `<span class="tp-mark sm" aria-hidden="true">${icon('star')}</span>` : `<span class="g-g sm" aria-hidden="true">${GLOGO}</span>`}<span>${esc(r.source)} review</span></div><blockquote>${esc(r.text)}</blockquote><button type="button" class="rv-more" hidden>Read more</button><figcaption>${esc(r.name)}</figcaption></figure>`).join('')}</div>
      <div class="rv-ctl"><button type="button" class="icon-btn rv-prev" aria-label="Previous reviews">${icon('back')}</button><span class="rv-dots" aria-hidden="true"></span><button type="button" class="icon-btn rv-next" aria-label="Next reviews">${icon('arrow')}</button></div></div>`;
  }
  function wireCarousels(root = document) {
    $$('[data-car]', root).forEach((c) => {
      if (c.dataset.wired) return; c.dataset.wired = '1';
      const tr = $('.rv-track', c), cards = $$('.rv-card', c), dots = $('.rv-dots', c);
      const step = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : tr.clientWidth;
      const per = () => Math.max(1, Math.round(tr.clientWidth / step()));
      const pages = () => Math.max(1, Math.ceil((cards.length - per()) / per()) + 1);
      const cur = () => Math.min(pages() - 1, Math.round(tr.scrollLeft / (step() * per())));
      const go = (i) => { const n = pages(); i = (i + n) % n; tr.scrollTo({ left: i * per() * step(), behavior: TB.RM.matches ? 'auto' : 'smooth' }); };
      const paint = () => { const n = pages(), k = cur(); if (dots.childElementCount !== n) dots.innerHTML = '<i></i>'.repeat(n); [...dots.children].forEach((d, j) => d.classList.toggle('on', j === k)); };
      let t = null; const stop = () => { clearInterval(t); t = null; };
      const start = () => { if (!TB.RM.matches && !t && !document.documentElement.classList.contains('a11y-still')) t = setInterval(() => { if (document.body.contains(c)) go(cur() + 1); else stop(); }, 6500); };
      $('.rv-prev', c).addEventListener('click', () => { stop(); go(cur() - 1); });
      $('.rv-next', c).addEventListener('click', () => { stop(); go(cur() + 1); });
      tr.addEventListener('scroll', () => requestAnimationFrame(paint), { passive: true });
      addEventListener('resize', paint);
      ['pointerenter', 'focusin', 'touchstart'].forEach((ev) => c.addEventListener(ev, stop, { passive: true }));
      c.addEventListener('pointerleave', start);
      cards.forEach((cd) => { const q = $('blockquote', cd), m = $('.rv-more', cd); if (q.scrollHeight > q.clientHeight + 2) { m.hidden = false; m.addEventListener('click', () => { const o = cd.classList.toggle('open'); m.textContent = o ? 'Show less' : 'Read more'; stop(); }); } });
      paint(); start();
    });
  }
  function header() {
    return `<a class="skip" href="#view">Skip to content</a><div class="prog" aria-hidden="true"></div>
    <header class="hdr" id="hdr"><div class="wrap hdr-in">
      <a class="brand" href="#/" aria-label="TutorBook home">${TBLogo.inline({ fg: 'currentColor' })}</a>
      <nav class="nav" aria-label="Main">${NAV.map((n, i) => n.href ? `<a href="${n.href}"${n.label === 'Shop' ? ' class="nav-shop"' : ''}>${n.label}</a>` : `<div class="nav-dd" data-i="${i}"><button aria-expanded="false" aria-haspopup="true">${n.label}${icon('down')}</button><div class="dd" role="menu">${n.items.map(([h, ic, t, d], j) => `<a href="${h}" role="menuitem" style="--i:${j}"><span class="dd-ic">${icon(ic)}</span><b>${t}</b><span>${d}</span></a>`).join('')}</div></div>`).join('')}</nav>
      <div class="hdr-cta"><div class="tr-wrap notranslate" translate="no"><button class="icon-btn tr-btn" id="trBtn" type="button" aria-label="Translate this site" aria-expanded="false" aria-haspopup="true" aria-controls="trPop">${flag('gb', 'tr-cur')}<span class="tr-code">EN</span></button>
        <div class="tr-pop" id="trPop" role="menu" aria-label="Choose a language"><div class="tr-list">${LANGS.map(([c, n, e, f], i) => `<button type="button" role="menuitemradio" data-lang="${c}" style="--i:${i}">${flag(f)}<b>${n}</b>${n !== e ? `<span>${e}</span>` : ''}</button>`).join('')}</div><small>Translated by Google</small></div></div>
      <a class="btn btn-ghost btn-sm hide-m" href="#/login">${icon('user')}Log in</a>
      <button class="icon-btn burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="drawer">${icon('menu')}</button></div>
    </div></header>
    <div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="drawer-bar"><a class="drawer-brand" href="#/" aria-label="TutorBook home">${TBLogo.inline({ fg: '#fff' })}</a><button type="button" class="drawer-x" id="drawerX" aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18"/><path d="M18 6 6 18"/></svg></button></div>
      <div class="drawer-space" aria-hidden="true"></div>
      <div class="drawer-tiles">${[['#/book', 'calendar', 'Book a free trial'], ['#/login', 'user', 'Log in'], ['#/shop', 'bag', 'Shop'], ['tel:' + B.contact.phoneIntl, 'phone', 'Call us']].map(([h, ic, t], i) => `<a href="${h}" style="--i:${i}"><span class="dt-bg" aria-hidden="true">${icon(ic)}</span><b>${t}</b></a>`).join('')}</div>
      ${NAV.filter((n) => n.label !== 'Shop').map((n, i) => `<div class="drawer-sec${n.href ? ' ds-link' : ''}" style="--i:${i + 4}">${n.href ? `<a class="ds-h" href="${n.href}">${n.label}${icon('arrow')}</a>` : `<button type="button" class="ds-h" aria-expanded="false" aria-controls="ds${i}" id="dsb${i}">${n.label}${icon('down')}</button><div class="ds-b" id="ds${i}" role="region" aria-labelledby="dsb${i}"><div class="ds-in">${n.items.map(([h, ic, t], j) => `<a href="${h}" style="--j:${j}">${icon(ic)}<span>${t}</span></a>`).join('')}</div></div>`}</div>`).join('')}
    </div>`;
  }
  function footer() {
    const cols = [
      ['Tuition', [['#/online', 'Online tuition'], ['#/in-centre', 'In-centre tuition'], ['#/schools', 'Schools and community'], ['#/mentoring', 'Mentoring and consulting'], ['#/prices', 'Prices']]],
      ['Free tools', [['#/level-check', 'Level check'], ['#/revision-planner', 'Revision planner'], ['#/brain-teaser', 'Brain teaser'], ['#/shop', 'Shop'], ['#/consultation', 'Consultations'], ['#/dates', 'Exam countdowns']]],
      ['TutorBook', [['#/about', 'Our story'], ['#/results', 'Results and reviews'], ['#/faq', 'Parent FAQs'], ['#/careers', 'Become a tutor'], ['#/refer', 'Refer a friend'], ['#/login', 'Parent, student and staff log in']]],
    ];
    return `<footer class="ftr"><div class="wrap">
      <div class="ftr-top">${TBLogo.inline({ fg: '#fff' })}
        <p style="max-width:34em;margin:0;color:rgba(255,255,255,.8)">English, Maths and Science tuition for KS2, KS3, GCSE and A-level. Live online and in centre.</p>
        <form id="newsForm" class="row c" style="width:min(520px,100%)" novalidate><label class="sr" for="newsEmail">Email for the newsletter</label><input id="newsEmail" type="email" name="email" placeholder="Your email for term updates" required style="flex:1;min-width:200px;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.2);color:#fff"><button class="btn btn-sun btn-sm">Subscribe</button></form>
        <div class="socials">${Object.entries(B.socials).filter(([, u]) => u).map(([k, u]) => `<a href="${u}" target="_blank" rel="noopener" aria-label="TutorBook on ${k}">${icon(k)}</a>`).join('')}</div>
      </div>
      <div class="ftr-cols">${cols.map(([h, ls]) => `<div><h4>${h}</h4>${ls.map(([u, t]) => `<a href="${u}">${t}</a>`).join('')}</div>`).join('')}
        <div><h4>Contact</h4><a href="tel:${B.contact.phoneIntl}">${B.contact.phone}</a><a href="#/contact" data-msg>Send us a message</a><p>${esc(B.contact.address)}</p><a href="#/contact">Opening hours</a></div></div>
      <div class="ftr-tools"><button id="ftrA11y" type="button" class="m-only">${icon('access')}<span>Accessibility</span></button><button id="themeBtn" type="button">${icon('moon')}<span>Dark mode</span></button><button id="listenBtn" type="button">${icon('speaker')}<span>Listen to this page</span></button>
        <button id="ftrLang" type="button" class="notranslate" translate="no" aria-label="Change language">${flag('gb', 'tr-cur')}<span class="ftr-lang-name">English</span>${icon('down')}</button></div>
      <div class="ftr-bottom"><span>© ${new Date().getFullYear()} ${esc(B.name)}. All rights reserved. <a href="#/privacy" style="color:#fff">Privacy</a> · <a href="#/safeguarding" style="color:#fff">Safeguarding</a></span>
        <a class="credit" href="${B.credit.url}" target="_blank" rel="noopener" aria-label="Designed and built by SMR Digital (opens smrstudios.co.uk in a new tab)"><span>Designed &amp; built by</span><img class="credit-logo" src="assets/img/smr-digital.svg" alt="SMR Digital" width="122" height="24"></a></div>
    </div></footer>
    <div class="a11y-pop notranslate" id="a11yPop" role="dialog" aria-modal="false" aria-labelledby="a11yH" hidden>
      <div class="a11y-head"><h3 id="a11yH">Accessibility</h3><button class="icon-btn" id="a11yClose" type="button" aria-label="Close accessibility options">${icon('close')}</button></div>
      <div class="a11y-size"><span>Text size</span><div><button type="button" id="a11yMinus" aria-label="Smaller text">A−</button><output id="a11ySizeOut">100%</output><button type="button" id="a11yPlus" aria-label="Bigger text">A+</button></div></div>
      <div class="a11y-grid">${A11Y.map(([k, ic, t, d], i) => `<button type="button" class="a11y-opt" data-k="${k}" aria-pressed="false" style="--i:${i}">${icon(ic)}<b>${t}</b><span>${d}</span></button>`).join('')}</div>
      <div class="a11y-foot"><button type="button" class="btn btn-ghost btn-sm" id="a11yListen">${icon('speaker')}<span>Listen to this page</span></button><button type="button" class="btn btn-ghost btn-sm" id="a11yReset">${icon('refresh')}Reset</button></div>
    </div>
    <div class="read-guide" aria-hidden="true"></div>
    <div class="fab-wrap"><button class="fab fab-top" id="toTop" aria-label="Back to top">${icon('down', '')}<span class="fab-top-t">Back to top</span></button><button class="fab fab-a11y" id="a11yBtn" type="button" aria-label="Accessibility options" aria-expanded="false" aria-controls="a11yPop">${icon('access')}</button></div>`;
  }
  function shell() {
    document.getElementById('top').innerHTML = header();
    document.getElementById('bottom').innerHTML = footer();
    $('#toTop .ic').style.transform = 'rotate(180deg)';
    // dropdown keyboard / touch support
    $$('.nav-dd > button').forEach((b) => b.addEventListener('click', () => { const dd = b.parentElement; const o = !dd.classList.contains('open'); $$('.nav-dd').forEach((x) => { x.classList.remove('open'); $('button', x).setAttribute('aria-expanded', 'false'); }); dd.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }));
    document.addEventListener('click', (e) => { if (!e.target.closest('.nav-dd')) $$('.nav-dd').forEach((x) => x.classList.remove('open')); if (e.target.closest('.dd a')) { const dd = e.target.closest('.nav-dd'); $$('.nav-dd').forEach((x) => { x.classList.remove('open'); x.querySelector('button').setAttribute('aria-expanded', 'false'); }); if (document.activeElement) document.activeElement.blur(); if (dd) { dd.classList.add('shut'); dd.addEventListener('pointerleave', () => dd.classList.remove('shut'), { once: true }); } } });
    $$('.nav-dd').forEach((d) => d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { d.classList.remove('open'); d.classList.add('shut'); const b = $('button', d); b.setAttribute('aria-expanded', 'false'); b.focus(); const un = (ev) => { if (!d.contains(ev.relatedTarget)) { d.classList.remove('shut'); d.removeEventListener('focusout', un); } }; d.addEventListener('focusout', un); d.addEventListener('pointerleave', () => d.classList.remove('shut'), { once: true }); } }));
    const dr = $('#drawer'), bu = $('#burger');
    // The menu is a purple circle that grows out of the menu button. Its own white logo and yellow X sit exactly over
    // the header's logo and button, so the circle wipes the purple logo to white and the lines to an X with no jump.
    const place = () => {
      const lg = $('.hdr .brand .logo-inline'), br = lg.getBoundingClientRect(), bb = bu.getBoundingClientRect(), s = dr.style;
      const seen = br.bottom > 0 && br.height > 0;
      s.setProperty('--lx', (seen ? br.left : 20) + 'px'); s.setProperty('--ly', (seen ? br.top : 19) + 'px'); s.setProperty('--lh', (seen ? br.height : 38) + 'px');
      const ok = bb.width > 0 && bb.bottom > 0;
      s.setProperty('--ox', (ok ? bb.left + bb.width / 2 : innerWidth - 41) + 'px'); s.setProperty('--oy', (ok ? bb.top + bb.height / 2 : 38) + 'px');
    };
    const open = () => { if (dr.classList.contains('open')) return; place(); clearTimeout(dr._t); dr.classList.remove('closing'); document.documentElement.classList.add('menu-lock'); dr.classList.add('open'); document.body.classList.add('menu-open'); bu.setAttribute('aria-expanded', 'true'); setTimeout(() => dr.classList.contains('open') && $('#drawerX').focus({ preventScroll: true }), 350); };
    const close = () => { if (!dr.classList.contains('open')) return; dr.classList.remove('open'); dr.classList.add('closing'); document.body.classList.remove('menu-open'); bu.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('menu-lock'); bu.focus({ preventScroll: true }); dr._t = setTimeout(() => { dr.classList.remove('closing'); $$('.drawer-sec.on', dr).forEach((x) => { x.classList.remove('on'); $('.ds-h', x).setAttribute('aria-expanded', 'false'); }); }, 700); };
    bu.addEventListener('click', open);
    $('#drawerX').addEventListener('click', close);
    dr.addEventListener('click', (e) => { const h = e.target.closest('button.ds-h'); if (!h) return; const sec = h.parentElement, on = !sec.classList.contains('on'); $$('.drawer-sec.on', dr).forEach((x) => { if (x !== sec) { x.classList.remove('on'); $('.ds-h', x).setAttribute('aria-expanded', 'false'); } }); sec.classList.toggle('on', on); h.setAttribute('aria-expanded', String(on)); });
    dr.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.addEventListener('tb:route', (e) => { close(); markNav(e.detail.path); });
    // scroll effects
    const hdr = $('#hdr'), prog = $('.prog'), top = $('#toTop');
    let tick = false;
    addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { const y = scrollY, h = document.documentElement.scrollHeight - innerHeight; hdr.classList.toggle('scrolled', y > 10); prog.style.setProperty('--p', h > 0 ? y / h : 0); top.classList.toggle('show', y > 900); tick = false; }); }, { passive: true });
    top.addEventListener('click', () => scrollTo({ top: 0, behavior: TB.RM.matches ? 'auto' : 'smooth' }));
    // footer tools
    const th = () => { const d = document.documentElement.dataset.theme === 'dark'; $('#themeBtn span').textContent = d ? 'Light mode' : 'Dark mode'; $('#themeBtn').innerHTML = icon(d ? 'sun' : 'moon') + `<span>${d ? 'Light mode' : 'Dark mode'}</span>`; };
    try { const t = localStorage.getItem('tb.theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
    th();
    $('#themeBtn').addEventListener('click', () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('tb.theme', r.dataset.theme); } catch (e) {} th(); });
    $('#listenBtn').addEventListener('click', () => listen());
    // translate
    const trB = $('#trBtn'), trP = $('#trPop');
    const trToggle = (o) => { trP.classList.toggle('open', o); trB.setAttribute('aria-expanded', o); if (o) setTimeout(() => ($('.tr-list button[aria-checked=true]', trP) || $('.tr-list button', trP)).focus(), 60); };
    trB.addEventListener('click', (e) => { e.stopPropagation(); trToggle(!trP.classList.contains('open')); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.tr-wrap')) trToggle(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && trP.classList.contains('open')) { trToggle(false); trB.focus(); } });
    $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { trToggle(false); setLang(b.dataset.lang); }));
    const fl = $('#ftrLang'); if (fl) fl.addEventListener('click', (e) => { e.stopPropagation(); scrollTo({ top: 0, behavior: TB.RM.matches ? 'auto' : 'smooth' }); setTimeout(() => trToggle(true), TB.RM.matches ? 0 : 450); });
    showLang(curLang());
    if (curLang()) setLang(curLang(), true);
    // Google Translate rewrites the page as it works; put the current flag and code back each time it does.
    let trT = 0; new MutationObserver(() => { clearTimeout(trT); trT = setTimeout(() => { showLang(curLang()); if (document.documentElement.dir !== 'ltr') document.documentElement.dir = 'ltr'; }, 120); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'dir', 'lang'] });
    // accessibility
    a11yWire();
    // On phones the accessibility options live in the footer and menu, so only the chat button floats.
    const fa = $('#ftrA11y'); if (fa) fa.addEventListener('click', (e) => { e.stopPropagation(); $('#a11yBtn').click(); });
    // Floating buttons step aside while someone is typing on a phone, so they never cover a field.
    document.addEventListener('focusin', (e) => { if (e.target.matches('input:not([type=checkbox]):not([type=radio]), select, textarea') && !e.target.closest('.tbc-panel, #tbcPanel, .a11y-pop')) document.body.classList.add('typing'); });
    document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !a.matches('input, select, textarea')) document.body.classList.remove('typing'); }, 80));
    $('#newsForm').addEventListener('submit', async (e) => { e.preventDefault(); const em = $('#newsEmail'); if (!em.checkValidity()) { em.reportValidity(); return; } await DB.call('enquiry', { kind: 'newsletter', email: em.value, name: em.value }); em.value = ''; toast('Thanks. You are on the list for term updates.'); });
  }
  function markNav(path) {
    $$('.nav > a').forEach((a) => (a.getAttribute('href') === '#' + path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    $$('.nav-dd').forEach((d) => d.classList.toggle('cur', $$('a', d).some((a) => a.getAttribute('href') === '#' + path)));
  }

  /* ---------------- Shared blocks ---------------- */
  const pageHead = (title, lead, { crumbs = [], tone = 'purple', ctas = '', compact = false } = {}) => `<section class="sec sec-${tone} ruled page-head${compact ? ' page-head-sm' : ''}"><div class="wrap center" style="max-width:900px">
    ${crumbs.length ? `<nav class="small" aria-label="Breadcrumb" style="margin-bottom:16px;opacity:.85"><a class="link" style="color:inherit" href="#/">Home</a>${crumbs.map(([h, t]) => ` <span aria-hidden="true">/</span> ${h ? `<a class="link" style="color:inherit" href="${h}">${t}</a>` : `<span>${t}</span>`}`).join('')}</nav>` : ''}
    <h1 class="split">${title}</h1>${lead ? `<p class="lead" data-reveal>${lead}</p>` : ''}${ctas ? `<div class="hero-ctas" data-reveal>${ctas}</div>` : ''}</div></section>`;
  const keepExploring = (items) => `<section class="sec sec-tight sec-paper2"><div class="wrap center"><h2 style="font-size:clamp(26px,3vw,36px)">Keep exploring</h2><div class="chips" style="margin-top:18px" data-stagger>${items.map(([h, t]) => `<a class="chip" href="${h}" data-reveal>${t}${icon('arrow')}</a>`).join('')}</div></div></section>`;
  const ctaBand = (title = 'Book a free trial lesson', body = 'We start with a free assessment so we can see exactly where your child is. No obligation, and you get the results either way.') => `<section class="sec sec-sun"><div class="wrap center narrow"><h2 class="split">${title}</h2><p class="lead">${body}</p><div class="hero-ctas"><a class="btn" href="#/book">Book a free trial lesson${icon('arrow')}</a><button class="btn btn-ghost" data-callback>${icon('phone')}Request a callback</button></div><p class="small" style="margin:0">Or call ${tel} · <button type="button" class="link link-btn" data-msg>send us a message</button></p></div></section>`;

  /* ---------------- Home ---------------- */
  route('/', () => {
    const imp = B.impact.items;
    return `
    <section class="hero hero-has-video"><div class="hero-video" aria-hidden="true">${B.heroImage ? `<div class="hero-photo" style="background-image:url('${B.heroImage}')"></div>` : ''}<video id="heroVid" muted loop playsinline preload="metadata"${B.heroImage ? ` poster="${B.heroImage}"` : ''}>${(B.heroVideo || []).map((u) => `<source src="${u}" type="video/mp4">`).join('')}</video></div><button class="hero-vid-btn" id="heroVidBtn" type="button" aria-label="Pause background video">${icon('pause')}</button>
      <div class="wrap"><div class="hero-in">
        <div class="g-wrap" data-reveal>${gBadge('on-dark', true)}</div>
        <h1><span class="split">We steer students towards</span><br><span class="rot" id="rot"><span class="on">success</span><span>confidence</span><span>their next grade</span><span>the right university</span></span></h1>
        <p class="lead" data-reveal>English, Maths and Science tuition for KS2, KS3, GCSE and A-level. Live online in our own classroom, or in small groups at our centre.</p>
        <div class="hero-ctas" data-reveal><a class="btn btn-sun" href="#/book">Book a free trial lesson${icon('arrow')}</a><a class="btn btn-outline-light" href="#/level-check">${icon('quiz')}Try a free level check</a></div>
        <div class="hero-facts" data-reveal><span>${icon('shield')}Enhanced DBS-checked tutors</span><span>${icon('chart')}A progress note after every lesson</span><span>${icon('globe')}Online or in centre</span></div>
      </div>
      </div>
    </section>
    <section class="sec-sun" style="padding-block:clamp(26px,4vw,40px)"><div class="wrap"><div class="stats">${imp.map((s, i) => `<div class="stat" data-reveal style="--i:${i}"><b data-count="${s.value}" data-suffix="${s.suffix}">0</b><span>${esc(s.label)}</span></div>`).join('')}</div></div></section>
    <section class="sec"><div class="wrap"><div class="sec-head"><span class="kick">Results and reviews</span><h2 class="split">What our families say</h2><p class="lead" data-reveal>Rated by parents and students on Google and Trustpilot. A few of their words, and a couple of moments from results day.</p></div>
      <div class="grid g3" data-stagger>
        <div class="photo tall" data-reveal>${pic('results-day', 'Founder Saif Ali with a student holding his GCSE results')}<span class="cap">Results day. Exam slip blurred for privacy.</span></div>
        <div class="photo tall" data-reveal>${pic('student-feedback-note', 'Handwritten note from a GCSE student: good, interactive lesson, polite, kind teacher, 10 out of 10 service')}<span class="cap">A note left by a GCSE student</span></div>
        <div class="card rv-score" data-reveal>${(() => { const g = gRating(), t = B.contact.trustpilotRating; return `${g ? `<div><div class="stars">${gStars(g.rating)}</div><h3>${g.rating.toFixed(1)} on Google</h3><p class="muted">${g.count} reviews</p></div>` : ''}${t ? `<div><div class="stars tp-row">${Array.from({ length: 5 }, (_, i) => `<span class="tps${t.rating >= i + 0.75 ? ' on' : ''}">${icon('star')}</span>`).join('')}</div><h3>${t.rating.toFixed(1)} on Trustpilot</h3><p class="muted">${t.count} reviews</p></div>` : ''}`; })()}<div class="row c"><a class="btn btn-sm" href="${B.contact.googleReviewUrl}" target="_blank" rel="noopener">Read Google reviews</a><a class="btn btn-ghost btn-sm" href="${B.contact.trustpilotUrl}" target="_blank" rel="noopener">Trustpilot</a></div></div>
      </div>
      ${reviewCarousel()}</div></section>
    <section class="sec sec-paper2"><div class="wrap"><div class="sec-head"><span class="kick">What we do</span><h2 class="split">Four ways we help</h2><p class="lead" data-reveal>Every plan is written for one child. The way we deliver it depends on what suits your family.</p></div>
      <div class="offers" data-stagger>
        ${[['#/online', 'video', 'Online tuition', '1-to-1 and small live groups in the TutorBook classroom. HD video, a shared whiteboard, live quizzes and a recording you can watch back.', ['KS2', 'GCSE', 'A-level']],
          ['#/in-centre', 'home', 'In-centre tuition', 'Small groups and 1-to-1 sessions at the centre, with the same tutor each week and a register parents can see.', ['Small groups', '1-to-1']],
          ['#/schools', 'school', 'Schools and community programmes', 'Crash courses, extra tuition, study skills and motivation sessions, run with schools and community groups.', ['Workshops', 'Crash courses']],
          ['#/mentoring', 'compass', 'Mentoring and consulting', 'University and apprenticeship applications, personal statements, mock interviews and real insight days with employers.', ['Sixth form', 'Careers']]].map(([h, ic, t, d, tg]) => `<a class="offer" href="${h}" data-reveal><h3>${t}${icon('arrow')}</h3><p>${d}</p><div class="tags">${tg.map((x) => `<span class="tag">${x}</span>`).join('')}</div></a>`).join('')}
      </div></div></section>
    <div class="marq sec-lilac" aria-hidden="true"><div class="marq-in">${[1, 2].map(() => `<span>English</span><span>Maths</span><span>Biology</span><span>Chemistry</span><span>Physics</span><span>SATs</span><span>11+</span><span>GCSE</span><span>A-level</span><span>Personal statements</span>`).join('')}</div></div>
    <section class="sec ruled"><div class="wrap"><div class="sec-head"><span class="kick">How it works</span><h2 class="split">From first chat to first grade jump</h2></div>
      <div class="steps" data-stagger>${[['A quick chat', 'Tell us about your child on a 15 minute call or through the booking form. We listen first.'], ['A free assessment', 'Your child sits a short diagnostic in the subject. You get a written summary of what is secure and what is not.'], ['Lessons begin', 'Same tutor each week, online or in centre. Each lesson follows a plan built from the assessment.'], ['Progress you can see', 'After every lesson you get a short note in the parent app: what they covered, how it went and the homework set.']].map(([t, d], i) => `<div class="step" data-reveal><div class="num">${i + 1}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
      <div class="center" style="margin-top:34px" data-reveal><a class="btn" href="#/book">Start with a free assessment${icon('arrow')}</a></div></div></section>
    <section class="sec sec-plum founder-sec"><div class="wrap split2">
      <div data-reveal><figure class="founder-photo"><img src="assets/img/photos/founder-saif-ali-sq.webp" srcset="assets/img/photos/founder-saif-ali-sq-sm.webp 360w, assets/img/photos/founder-saif-ali-sq.webp 720w" sizes="(max-width: 760px) 62vw, 300px" width="720" height="720" alt="Saif Ali, founder of TutorBook" loading="lazy"></figure></div>
      <div data-reveal><span class="kick" style="color:var(--sun);font-weight:700">Meet the founder</span><h2>${esc(B.founder.name)}</h2><p class="lead">${esc(B.founder.bio)}</p>
        <p style="color:rgba(255,255,255,.8)">Our tutors are graduates of leading UK universities with top grades in the subjects they teach. They lead by example, and they know what it takes because they have done it recently.</p><a class="btn btn-sun" href="#/about">Read our story${icon('arrow')}</a></div>
    </div></section>
    <section class="sec"><div class="wrap"><div class="sec-head"><span class="kick">Why parents choose TutorBook</span><h2 class="split">More than tutoring</h2><p class="lead" data-reveal>Grades matter. So do confidence, good habits and a clear idea of what comes next.</p></div>
      <div class="split2"><div class="photo-stack" data-reveal="scale"><div class="photo tall">${pic('primary-reading', 'A tutor reading with a primary pupil')}</div><div class="photo">${pic('tutor-whiteboard-fractions', 'A tutor writing fractions to decimals questions on a whiteboard')}</div></div>
      <div><ul class="plain" style="display:grid;gap:22px;margin:0" data-stagger>${[['target', 'A plan for one child', 'Built from the free assessment and updated as they improve.'], ['users', 'Tutors who have just done it', 'Graduates with top GCSE and A-level grades in their subjects.'], ['chart', 'Progress after every lesson', 'Scores by topic, homework and attendance in the parent app.'], ['book', 'Resources included', 'Past papers, flashcards and study guides for their exam board.'], ['compass', 'Career mentoring', 'Insight days, CV help and a mentor who has been through it.'], ['shield', 'Safe and properly run', 'Enhanced DBS checks, a named safeguarding lead and clear policies.']].map(([ic, t, d]) => `<li data-reveal><div style="display:inline-grid;place-items:center;width:52px;height:52px;border-radius:16px;background:var(--lilac);color:var(--purple);margin-bottom:8px">${icon(ic)}</div><h3 style="margin-bottom:4px">${t}</h3><p class="muted" style="margin:0;max-width:30em">${d}</p></li>`).join('')}</ul></div></div></div></section>
    <section class="sec sec-purple"><div class="wrap"><div class="sec-head"><span class="kick">The TutorBook classroom</span><h2 class="split">No Teams. No Zoom. Just open the lesson.</h2><p class="lead" data-reveal>Students join from a phone, tablet or laptop browser. Everything happens in one place, and parents can watch the recording afterwards.</p></div>
      <div data-reveal="scale">${classroomMock()}</div>
      <div class="chips" style="margin-top:28px" data-stagger>${['HD video and screen share', 'Shared maths whiteboard', 'Live quizzes with a leaderboard', 'Worksheet annotation', 'Hands up and "I\'m stuck"', 'Timed exam questions', 'Flashcards and a name spinner', 'Lesson recordings'].map((t) => `<span class="chip" data-reveal style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.2);color:#fff">${icon('check')}${t}</span>`).join('')}</div>
      <div class="center" style="margin-top:28px"><a class="btn btn-sun" href="#/online">How online lessons work${icon('arrow')}</a></div></div></section>
    <section class="sec sec-lilac"><div class="wrap"><div class="sec-head"><span class="kick">Free tools for families</span><h2 class="split">Try something now</h2></div>
      <div class="grid g4" data-stagger>${[['#/level-check', 'quiz', 'Free level check', 'A short quiz for their year group with an instant result.'], ['#/revision-planner', 'calendar', 'Revision planner', 'Build a weekly timetable up to exam day and download it.'], ['#/brain-teaser', 'sparkle', "Today's brain teaser", 'One puzzle a day. Keep your streak going.'], ['#/dates', 'timer', 'Exam countdowns', 'Days to SATs, GCSEs and A-levels, plus term dates.']].map(([h, ic, t, d]) => `<a class="card hov center" href="${h}" data-reveal><div style="display:inline-grid;place-items:center;width:56px;height:56px;border-radius:18px;background:var(--purple);color:#fff;margin-bottom:12px">${icon(ic)}</div><h3>${t}</h3><p class="muted" style="margin:0">${d}</p></a>`).join('')}</div></div></section>
    <section class="sec"><div class="wrap"><div class="sec-head"><span class="kick">On Instagram</span><h2 class="split">@tutorbooklearning</h2><p class="lead" data-reveal>Insight days, results days and life at the centre.</p></div>
      <div class="ig-grid" data-stagger>${[['founder-video', 'Saif Ali, founder, talking to camera'], ['centre-tour', 'A tour of the TutorBook centre'], ['maths-tip', 'A maths tip from one of our tutors'], ['students-planning', 'Students working at the centre'], ['leavers-day', 'TutorBook Leavers Day'], ['centre-stand', 'The TutorBook stand at a local event'], ['tutor-topic', 'A tutor explaining a topic outdoors'], ['founder-campus', 'Saif Ali on a university campus']].map(([n, a]) => `<a href="${(B.igPosts || {})[n] || B.socials.instagram}" target="_blank" rel="noopener" data-reveal="scale" aria-label="${a}, on Instagram"><img src="assets/img/ig/${n}.webp" alt="${a}" loading="lazy" width="504" height="630"><span class="ig-play">${icon('play')}</span></a>`).join('')}</div>
      <div class="center" style="margin-top:22px"><a class="btn btn-ghost" href="${B.socials.instagram}" target="_blank" rel="noopener">${icon('instagram')}Follow us on Instagram</a></div></div></section>
    ${ctaBand()}`;
  }, { title: 'English, Maths and Science tuition' });

  function classroomMock() {
    return `<div style="max-width:980px;margin:0 auto;border-radius:24px;background:#140622;padding:12px;box-shadow:0 30px 80px -30px rgba(0,0,0,.6);text-align:left">
      <div style="display:grid;grid-template-columns:2.2fr 1fr;gap:10px" class="mock-grid">
        <div style="position:relative;border-radius:16px;background:#fff;min-height:280px;overflow:hidden">
          <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><pattern id="gp" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#EEE6F7"/></pattern></defs><rect width="640" height="400" fill="url(#gp)"/>
          <path d="M150 40 Q340 580 530 40" fill="none" stroke="#6A03B4" stroke-width="5" stroke-linecap="round" class="draw"/>
          <path d="M60 250H610M100 380V30" stroke="#1D1328" stroke-width="2.5"/><text x="80" y="70" font-family="Bricolage Grotesque,sans-serif" font-size="30" fill="#1D1328">y = x² − 4x + 3</text>
          <circle cx="340" cy="310" r="8" fill="#F5217F"/><text x="356" y="300" font-size="18" fill="#F5217F" font-family="Albert Sans">turning point</text></svg>
          <div style="position:absolute;right:10px;bottom:10px;display:flex;gap:6px">${['pen', 'line', 'shapes', 'text', 'eraser'].map((i, k) => `<span style="width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:${k ? '#F4EEE4' : '#6A03B4'};color:${k ? '#1D1328' : '#fff'}">${icon(i)}</span>`).join('')}</div>
        </div>
        <div style="display:grid;gap:10px;grid-template-rows:auto auto auto">
          <div style="border-radius:14px;overflow:hidden;position:relative;background:#2B1048;aspect-ratio:4/3"><img src="${IMG('online-hand-up', 1)}" alt="" style="width:100%;height:100%;object-fit:cover"><span style="position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.55);color:#fff;font-size:12px;padding:3px 8px;border-radius:8px">Student</span><span style="position:absolute;right:8px;top:8px;background:#F2C14E;color:#1F0A36;border-radius:8px;padding:3px 8px;font-size:12px;font-weight:700">Hand up</span></div>
          <div style="border-radius:14px;overflow:hidden;position:relative;background:#2B1048;aspect-ratio:4/3"><img src="${IMG('whiteboard-lesson', 1)}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top"><span style="position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.55);color:#fff;font-size:12px;padding:3px 8px;border-radius:8px">Tutor</span></div>
          <div style="border-radius:14px;background:#2B1048;color:#fff;padding:10px;font-size:13px"><b style="color:#F2C14E">Live quiz</b> · 4 of 5 answered</div>
        </div>
      </div>
      <div style="display:flex;justify-content:center;gap:8px;padding:12px 0 2px">${['mic', 'video', 'screen', 'hand', 'chat', 'record'].map((i, k) => `<span style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${k === 5 ? '#B3261E' : 'rgba(255,255,255,.1)'};color:#fff">${icon(i)}</span>`).join('')}</div>
    </div><style>@media(max-width:620px){.mock-grid{grid-template-columns:1fr!important}.mock-grid>div:last-child{grid-template-rows:auto!important;grid-template-columns:1fr 1fr}.mock-grid>div:last-child>div{aspect-ratio:4/3}.mock-grid>div:last-child>div:last-child{grid-column:1/-1;aspect-ratio:auto}}</style>`;
  }
  function reviewsBlock(n) {
    const rv = DB.where('reviews', (r) => r.approved).slice(0, n);
    if (!rv.length) return '';
    return rv.map((r) => `<blockquote style="margin:0;font-family:var(--f-d);font-size:18px">"${esc(r.text)}"<br><span class="small muted" style="font-family:var(--f-b)">${esc(r.name)}, ${esc(r.source || 'Google')}</span></blockquote>`).join('');
  }

  /* ---------------- Tuition pages ---------------- */
  route('/online', () => `${pageHead('Online tuition, live and properly interactive', 'Lessons run in the TutorBook classroom, inside your browser. Your child joins from a laptop, tablet or phone with one tap. Nothing to install.', { crumbs: [[null, 'Online tuition']], ctas: `<a class="btn btn-sun" href="#/book">Book a free online trial${icon('arrow')}</a>` })}
    <section class="sec"><div class="wrap split2"><div class="photo wide" data-reveal="clip">${pic('online-hand-up', 'A student taking part in an online lesson')}</div>
      <div data-reveal><h2>How an online lesson runs</h2><ul class="plain" style="display:grid;gap:14px">${[['Five minutes before', 'A reminder arrives with a Join button. The camera and microphone check runs first so nothing goes wrong at the start.'], ['First ten minutes', 'A quick recap quiz on last week, so the tutor sees what stuck.'], ['The main part', 'New work on the shared whiteboard. Your child writes and draws on it too, and can raise a hand or press "I\'m stuck" at any time.'], ['The last ten minutes', 'A timed exam-style question, marked live, and the homework set in the app.'], ['After the lesson', 'You get a short note with the topic, how it went, quiz scores and the recording if you allowed it.']].map(([t, d]) => `<li><h4 style="margin-bottom:2px">${t}</h4><p class="muted" style="margin:0">${d}</p></li>`).join('')}</ul></div></div></section>
    <section class="sec sec-plum"><div class="wrap"><div class="sec-head"><h2 class="split">Everything happens in one window</h2><p class="lead">Built for tutoring, not for office meetings.</p></div>${classroomMock()}
      <div class="grid g3" style="margin-top:36px" data-stagger>${[['video', 'HD video, steady on a phone', 'The tutor stays sharp. Video adapts when the connection drops, so the lesson carries on.'], ['pen', 'A shared whiteboard', 'Graph paper, shapes, a protractor, equations and as many pages as needed. Saved after the lesson.'], ['file', 'Worksheets you can write on', 'The tutor opens a past paper and both of you annotate it together.'], ['quiz', 'Live quizzes and polls', 'Instant answers, a class leaderboard and points that show up in the parent app.'], ['users', 'Organised group lessons', 'Breakout rooms, mute all, hands up and spotlight keep a group lesson organised.'], ['record', 'Recordings and captions', 'Watch back before a test. Live captions help with hearing or concentration.']].map(([ic, t, d]) => `<div class="card" data-reveal><div style="color:var(--sun)">${icon(ic)}</div><h3 style="margin-top:10px">${t}</h3><p style="margin:0;color:rgba(255,255,255,.78)">${d}</p></div>`).join('')}</div></div></section>
    <section class="sec"><div class="wrap narrow center"><div class="photo wide" data-reveal="clip" style="margin-bottom:28px">${pic('online-laptop-view', 'A laptop open on an online lesson with a past paper on screen')}</div><h2>What you need</h2><p class="lead">A recent Chrome, Safari, Edge or Firefox browser, a camera and headphones. A quiet spot helps. We test the set-up with you in the free trial.</p><a class="btn btn-ghost" href="#/faq~online-setup">Online set-up questions</a></div></section>
    ${ctaBand('Try an online lesson free')}${keepExploring([['#/in-centre', 'In-centre tuition'], ['#/prices', 'Prices'], ['#/level-check', 'Free level check']])}`, { title: 'Online tuition' });

  route('/in-centre', () => {
    const groups = DB.where('groups', (g) => !g.oneToOne && g.mode !== 'online');
    const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return `${pageHead('In-centre tuition in small groups', 'Small groups and 1-to-1 sessions with the same tutor every week, a register you can see and a progress note after every lesson.', { crumbs: [[null, 'In-centre tuition']], ctas: `<a class="btn btn-sun" href="#/book">Book a free assessment${icon('arrow')}</a>` })}
    <section class="sec"><div class="wrap split2"><div data-reveal><h2>What a session looks like</h2><p class="lead">Groups are small, so every student gets time with the tutor. Work is set at their level from the assessment, not the average of the group.</p><ul class="plain" style="display:grid;gap:10px;margin-top:16px">${['Signed in on arrival, and you get a message when they are in', 'Starter questions on the board while everyone settles', 'Teaching, then practice at their own level', 'Exam-style questions in the last part of the session', 'Collected only by an adult on your approved list'].map((t) => `<li class="row c">${icon('check')}<span>${t}</span></li>`).join('')}</ul></div>
      <div class="photo tall" data-reveal="clip">${pic('centre-group-work', 'Students working in pairs at the TutorBook centre')}</div></div></section>
    <section class="sec sec-plum"><div class="wrap grid g3">${[['centre-classroom', 'A busy session at the centre'], ['tutor-whiteboard-fractions', 'A tutor at the whiteboard with a small group'], ['student-screen', 'A student copying a worked example from the board']].map(([n, a], i) => `<div class="photo tall" data-reveal="clip" style="--i:${i}">${pic(n, a)}<span class="cap">${a}</span></div>`).join('')}</div></section>
    <section class="sec sec-lilac"><div class="wrap"><div class="sec-head"><h2 class="split">This term's groups</h2><p class="lead">Live spaces. Full groups have a waiting list that offers the next place fairly.</p></div>
      <div class="scroll-x"><table class="price-table" style="min-width:620px;background:var(--surface);border-radius:18px;overflow:hidden"><thead><tr><th>Group</th><th>When</th><th>Where</th><th>Spaces</th><th></th></tr></thead><tbody>${groups.map((g) => { const left = g.capacity - g.studentIds.length; return `<tr><td><b style="font-size:17px;font-family:var(--f-b)">${esc(g.name)}</b></td><td class="nowrap">${day[g.day]} ${g.start} to ${g.end}</td><td>${g.mode === 'online' ? 'Online' : esc(g.room)}</td><td>${left > 0 ? `<span class="tag ok">${left} left</span>` : '<span class="tag warn">Full</span>'}</td><td><a class="btn btn-xs" href="#/book?group=${g.id}">${left > 0 ? 'Book a trial' : 'Join waitlist'}</a></td></tr>`; }).join('')}</tbody></table></div></div></section>
    <section class="sec"><div class="wrap narrow center"><h2>Where we are</h2><p class="lead">${esc(B.contact.address)}</p><a class="btn btn-ghost" href="https://www.google.com/maps/place/TutorBook+Learning/@51.8876172,-0.4310026,17z" target="_blank" rel="noopener">${icon('pin')}Open in Google Maps</a> <a class="btn btn-ghost" href="#/contact">Contact and opening hours</a></div></section>
    ${ctaBand()}${keepExploring([['#/online', 'Online tuition'], ['#/prices', 'Prices'], ['#/faq', 'Parent FAQs']])}`;
  }, { title: 'In-centre tuition' });

  route('/schools', () => `${pageHead('Schools and community partner programmes', 'We work with schools, trusts and community groups to run focused programmes for the students who need them most.', { crumbs: [[null, 'Schools and community']], ctas: `<a class="btn btn-sun" href="#/schools~partner">Talk to us about a programme${icon('arrow')}</a>` })}
    <section class="sec"><div class="wrap"><div class="offers">${[['Workshops and crash courses', 'Intensive courses in English, Maths and Science before mocks and exams, run at your school or online.'], ['Extra tuition and support', 'One-to-one or small group sessions for students who need extra help, reported back to you each week.'], ['Motivational and study skills sessions', 'Resilience, focus, managing stress, time management and revision technique.'], ['Custom programmes', 'A mix of workshops, tuition and mentoring, built around your students and your budget.']].map(([t, d]) => `<div class="offer" data-reveal><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></div></section>
    <section class="sec sec-plum"><div class="wrap grid g2" style="align-items:center"><div class="photo wide" data-reveal="clip">${pic('seminar-room', 'Students at a TutorBook programme in a city venue')}</div><div class="photo wide" data-reveal="clip" style="--i:1">${pic('exam-workshop', 'A tutor leading a GCSE exam success workshop')}</div><div class="photo wide" data-reveal="clip" style="--i:2">${pic('centre-session', 'Students at a study skills session')}</div><div class="photo wide" data-reveal="clip" style="--i:3">${pic('workshop-tables', 'Students working in groups during a workshop')}</div></div></section>
    <section class="sec" id="partner"><div class="wrap narrow"><div class="sec-head"><h2>Start a conversation</h2><p class="lead">Tell us a little about your students and we will come back with ideas and costs.</p></div>
      <form class="form" data-enquiry="partner">${field({ name: 'name', label: 'Your name', req: true })}${field({ name: 'org', label: 'School or organisation', req: true })}${field({ name: 'email', label: 'Email', type: 'email', req: true })}${field({ name: 'phone', label: 'Phone', type: 'tel' })}${field({ name: 'interest', label: 'What are you interested in?', type: 'select', opts: ['Workshops and crash courses', 'Extra tuition and support', 'Study skills and motivation', 'A custom programme'], full: true })}${field({ name: 'message', label: 'Students, year groups and timing', type: 'textarea', full: true })}<div class="actions center"><button class="btn">Send enquiry${icon('send')}</button></div></form></div></section>
    ${keepExploring([['#/mentoring', 'Mentoring and consulting'], ['#/about', 'Our story'], ['#/contact', 'Contact']])}`, { title: 'Schools and community' });

  route('/mentoring', () => `${pageHead('Mentoring and consulting', 'More than tutoring. We help students work out what comes next and give them the contacts and practice to get there.', { crumbs: [[null, 'Mentoring and consulting']], ctas: `<a class="btn btn-sun" href="#/mentoring~start">Get started${icon('arrow')}</a>` })}
    <section class="sec"><div class="wrap split2"><div class="photo wide" data-reveal="clip">${pic('city-insight-day', 'Students at an insight day in a London office')}<span class="cap">An insight day with a City law firm</span></div>
      <div data-reveal><h2>Mentoring</h2>${[['Professional connections', 'Meet people working in the careers students are curious about.'], ['Skill development', 'Public speaking, teamwork and the habits employers look for.'], ['Real-world opportunities', 'Networking events, insight days and help finding work experience and internships.']].map(([t, d]) => `<h4 style="margin:18px 0 2px">${t}</h4><p class="muted" style="margin:0">${d}</p>`).join('')}</div></div></section>
    <section class="sec sec-plum"><div class="wrap narrow center"><div class="photo tall" data-reveal="clip" style="max-width:520px;margin:0 auto">${pic('insight-day-group', 'TutorBook students dressed for business at an insight day')}</div><p class="lead" style="margin-top:20px">Students at a TutorBook insight day. They met people working in law, finance and business, and asked them anything.</p></div></section>
    <section class="sec sec-lilac"><div class="wrap"><div class="sec-head"><h2 class="split">Consulting</h2></div><div class="grid g4" data-stagger>${[['Application support', 'University, apprenticeship and job applications, start to finish.'], ['Personal statements', 'From a blank page to a final draft that sounds like them.'], ['Interview preparation', 'Mock interviews with honest feedback, for university and jobs.'], ['Gap year planning', 'A plan that adds something real to their next application.']].map(([t, d]) => `<div class="card center" data-reveal><h3>${t}</h3><p class="muted" style="margin:0">${d}</p></div>`).join('')}</div>
      <div class="sec-head" style="margin:48px auto 24px"><h3>Also available</h3></div><div class="chips">${['Academic coaching', 'Parental guidance', 'Skill development workshops'].map((t) => `<span class="chip">${t}</span>`).join('')}</div></div></section>
    <section class="sec" id="start"><div class="wrap narrow"><div class="sec-head"><h2>Get started today</h2></div><form class="form" data-enquiry="mentoring">${field({ name: 'name', label: 'Your name', req: true })}${field({ name: 'email', label: 'Email', type: 'email', req: true })}${field({ name: 'phone', label: 'Phone', type: 'tel' })}${field({ name: 'year', label: 'Year group', type: 'select', opts: ['Year 10', 'Year 11', 'Year 12', 'Year 13', 'Gap year', 'Other'] })}${field({ name: 'subject', label: 'What do you need help with?', type: 'select', opts: ['Personal statement', 'University application', 'Apprenticeship application', 'Interview practice', 'Insight days and work experience', 'Something else'], full: true })}${field({ name: 'message', label: 'Anything else', type: 'textarea', full: true })}<div class="actions center"><button class="btn">Send${icon('send')}</button></div></form></div></section>
    ${keepExploring([['#/schools', 'Schools and community'], ['#/about', 'Our story'], ['#/book', 'Book a free trial']])}`, { title: 'Mentoring and consulting' });

  /* ---------------- Subjects ---------------- */
  const SUBJ = {
    maths: { name: 'Maths', ic: 'chart', levels: { KS2: ['Times tables and arithmetic', 'Fractions, decimals and percentages', 'Reasoning papers for SATs', 'Problem solving'], KS3: ['Algebra foundations', 'Ratio and proportion', 'Geometry and angles', 'Data and probability'], GCSE: ['Foundation and Higher tier', 'Algebra and graphs', 'Trigonometry and vectors', 'Exam technique on non-calculator papers'], 'A-level': ['Pure: calculus, proof, sequences', 'Statistics', 'Mechanics', 'Further Maths on request'] } },
    english: { name: 'English', ic: 'book', levels: { KS2: ['Reading comprehension', 'Grammar, punctuation and spelling', 'Creative and persuasive writing', 'SATs reading papers'], KS3: ['Close reading of fiction and non-fiction', 'Essay structure', 'Shakespeare and poetry', 'Spelling and vocabulary'], GCSE: ['Language Paper 1 and Paper 2', 'Literature set texts', 'Unseen poetry', 'Writing for top bands'], 'A-level': ['Literature essays and coursework', 'Critical theory', 'Comparative writing', 'Timed exam practice'] } },
    science: { name: 'Science', ic: 'bulb', levels: { KS2: ['Living things and habitats', 'Forces and magnets', 'Electricity', 'Working scientifically'], KS3: ['Cells and organisms', 'Particles and chemical reactions', 'Energy and forces', 'Practical skills'], GCSE: ['Combined and Triple Science', 'Biology, Chemistry and Physics papers', 'Required practicals', 'Maths skills in science'], 'A-level': ['Chemistry and Biology', 'Physics', 'Practical endorsement', 'Long answer questions'] } },
  };
  route('/subjects', () => go('/subjects/maths', { replace: true }));
  route('/subjects/:s', ({ params }) => {
    const s = SUBJ[params.s] || SUBJ.maths;
    return `${pageHead(`${s.name} tuition from KS2 to A-level`, `We teach to your child's exam board. Every course starts with a free assessment so we know exactly where to begin.`, { crumbs: [['#/subjects/maths', 'Subjects'], [null, s.name]] })}
    <section class="sec"><div class="wrap"><div class="chips" style="margin-bottom:28px">${Object.entries(SUBJ).map(([k, v]) => `<a class="chip ${v === s ? 'on' : ''}" href="#/subjects/${k}">${icon(v.ic)}${v.name}</a>`).join('')}</div>
      ${tabs('lv', LEVELS.map(([l, d]) => ({ label: l, html: `<div class="center"><p class="lead">${d}</p><div class="grid g2" style="max-width:900px;margin:20px auto 0">${s.levels[l].map((t) => `<div class="card">${icon('check')}<h4 style="margin:8px 0 0">${t}</h4></div>`).join('')}</div><div class="hero-ctas"><a class="btn" href="#/book?subject=${s.name}&level=${l}">Book a free ${l} ${s.name} trial</a><a class="btn btn-ghost" href="#/level-check?subject=${s.name}">Free level check</a></div></div>` })))}
      <p class="small muted center" style="margin-top:22px">Exam boards we teach: ${B.examBoards.join(', ')}.</p></div></section>
    ${ctaBand()}${keepExploring([['#/tutors', 'Find a tutor'], ['#/prices', 'Prices'], ['#/resources', 'Resources']])}`;
  }, { title: 'Subjects' });

  route('/tutors', ({ query }) => {
    const host = document.createElement('div');
    host.innerHTML = `${pageHead('Find the right tutor', 'Filter by subject, level and how you would like lessons to run. Every tutor holds an enhanced DBS check.', { crumbs: [[null, 'Find a tutor']], compact: true })}
    <section class="sec"><div class="wrap"><form id="tf" class="row c" style="gap:10px;margin-bottom:30px">
      ${field({ name: 'subject', label: 'Subject', type: 'select', opts: [['', 'Any subject'], ...SUBJECTS, 'Mentoring'], value: query.subject || '' })}${field({ name: 'level', label: 'Level', type: 'select', opts: [['', 'Any level'], ...LEVELS.map((l) => l[0])] })}${field({ name: 'mode', label: 'Lessons', type: 'select', opts: [['', 'Online or in centre'], ['online', 'Online'], ['centre', 'In centre']] })}</form>
      <div id="tl" class="grid g3"></div></div></section>${ctaBand()}`;
    const draw = () => {
      const f = formData($('#tf', host));
      const list = DB.where('staff', (s) => ['tutor', 'owner'].includes(s.role)).filter((s) => (!f.subject || s.subjects.includes(f.subject)) && (!f.level || s.levels.includes(f.level)) && (!f.mode || DB.where('groups', (g) => g.tutorId === s.id).some((g) => g.mode === f.mode)));
      $('#tl', host).innerHTML = list.length ? list.map((s, i) => `<div class="card center" style="animation:pop .5s var(--e-back) ${i * 60}ms both">${s.role === 'owner' ? `<div class="founder-img" style="width:96px;margin-bottom:12px"><img src="assets/img/photos/founder-saif-ali-sq-sm.webp" alt=""></div>` : `<div style="display:grid;place-items:center;margin-bottom:12px">${TB.avatar(s.name.replace(/^Sample /, ''), 'lg')}</div>`}<h3 style="margin-bottom:4px">${esc(s.name.replace(/^Sample /, ''))}</h3><p class="muted small">${esc((s.bio || '').replace(/\s*\(sample profile\)/i, ''))}</p><div class="chips" style="margin:10px 0">${s.subjects.map((x) => `<span class="tag">${x}</span>`).join('')}${s.levels.map((x) => `<span class="tag grey">${x}</span>`).join('')}</div><a class="btn btn-sm" href="#/book?tutor=${s.id}">Book a trial with ${esc(s.name.split(' ')[0] === 'Sample' ? 'this tutor' : s.name.split(' ')[0])}</a></div>`).join('') : TB.empty('No tutor matches all three. Try fewer filters, or ask us and we will find one.', 'search', '<a class="btn btn-sm" href="#/contact">Ask us</a>');
    };
    host.addEventListener('change', draw); setTimeout(draw);
    return host;
  }, { title: 'Find a tutor' });

  /* ---------------- Prices + calculator ---------------- */
  route('/prices', () => {
    const host = document.createElement('div');
    const progs = DB.all('programmes');
    host.innerHTML = `${pageHead('Prices', 'Pay monthly for the lessons in that month. No registration fee, and the first assessment lesson is free.', { crumbs: [[null, 'Prices']] })}
    <section class="sec"><div class="wrap narrow">
      <div class="scroll-x"><table class="price-table"><thead><tr><th>Course</th><th>Level</th><th>Format</th><th>Per hour</th></tr></thead><tbody>${progs.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.level}</td><td>${p.format === 'one' ? '1-to-1' : p.mode === 'online' ? 'Group' : 'Small group'}${p.mode === 'online' ? ', online' : ', in centre'}</td><td><b>${money(p.rate)}</b></td></tr>`).join('')}</tbody></table></div></div></section>
    <section class="sec sec-lilac" id="calculator"><div class="wrap narrow"><div class="sec-head"><h2 class="split">Work out a monthly cost</h2><p class="lead">Add each child and course. Brothers and sisters get ${B.money.siblingDiscount}% off from the second child.</p></div>
      <div id="calc"></div><div class="center" style="margin-top:14px"><button class="btn btn-ghost btn-sm" id="addKid">${icon('plus')}Add another child</button></div>
      <div class="out" id="calcOut" aria-live="polite"></div></div></section>
    ${ctaBand()}${keepExploring([['#/faq', 'Parent FAQs'], ['#/refer', 'Refer a friend'], ['#/book', 'Book a free trial']])}`;
    let kids = [{ courses: [{ prog: progs[4] && progs[4].id, hrs: 1.5 }] }];
    const hrsOpts = [[1, '1 hour'], [1.5, '1.5 hours'], [2, '2 hours'], [3, '3 hours'], [4, '4 hours']];
    const draw = () => {
      $('#calc', host).innerHTML = kids.map((k, i) => `<div class="card calc-kid"><div class="calc-kid-h"><h3>Child ${i + 1}</h3>${i ? `<button type="button" class="link-btn" data-rm="${i}">Remove<span class="sr"> child ${i + 1}</span></button>` : ''}</div>${k.courses.map((c, j) => `<div class="calc-row">${field({ name: `prog${i}_${j}`, label: j ? 'Another course' : 'Course', type: 'select', opts: progs.map((p) => [p.id, p.name + ' (' + money(p.rate) + '/h)']), value: c.prog, attrs: `data-k="${i}" data-c="${j}" data-f="prog"` })}${field({ name: `hrs${i}_${j}`, label: 'Hours a week', type: 'select', opts: hrsOpts, value: c.hrs, attrs: `data-k="${i}" data-c="${j}" data-f="hrs"` })}${j ? `<button type="button" class="icon-btn calc-x" data-rmc="${i}_${j}" aria-label="Remove this course">${icon('close')}</button>` : '<span class="calc-x" aria-hidden="true"></span>'}</div>`).join('')}<button type="button" class="btn btn-ghost btn-sm" data-addc="${i}">${icon('plus')}Add another course for child ${i + 1}</button></div>`).join('');
      let total = 0; const lines = [];
      kids.forEach((k, i) => { const m = k.courses.reduce((t, c) => { const p = DB.get('programmes', c.prog); return t + (p ? Math.round(p.rate * c.hrs * 4.33) : 0); }, 0); const d = i ? Math.round(m * B.money.siblingDiscount / 100) : 0; total += m - d; lines.push(`Child ${i + 1}: ${money(m, { whole: true })}${d ? ` less ${money(d)} sibling discount` : ''}`); });
      const first = kids[0].courses.map((c) => DB.get('programmes', c.prog)).filter(Boolean);
      const bookHref = `#/book?course=${encodeURIComponent(first.map((p) => p.id).join(','))}`;
      $('#calcOut', host).innerHTML = `<p class="muted" style="margin:0 0 6px">${lines.join('<br>')}</p><div style="font-family:var(--f-d);font-size:44px;font-weight:700;line-height:1.1">${money(total)}<span class="small muted" style="font-family:var(--f-b)"> a month on average</span></div><p class="small muted" style="margin:8px 0 14px">Based on 4.33 weeks a month. Your invoice counts the actual lessons in each month.</p><a class="btn" href="${bookHref}">Book a free trial for ${kids.length > 1 ? 'child 1' : 'these courses'}${icon('arrow')}</a>`;
    };
    host.addEventListener('change', (e) => { const k = e.target.dataset.k, c = e.target.dataset.c; if (k == null || c == null) return; kids[k].courses[c][e.target.dataset.f] = e.target.dataset.f === 'hrs' ? Number(e.target.value) : e.target.value; draw(); });
    host.addEventListener('click', (e) => {
      if (e.target.closest('#addKid')) { kids.push({ courses: [{ prog: progs[0].id, hrs: 1 }] }); draw(); const cs = $$('.calc-kid', host); cs[cs.length - 1].scrollIntoView({ block: 'nearest', behavior: TB.RM.matches ? 'auto' : 'smooth' }); return; }
      const ac = e.target.closest('[data-addc]'); if (ac) { const k = kids[+ac.dataset.addc]; const used = k.courses.map((c) => c.prog); k.courses.push({ prog: (progs.find((p) => !used.includes(p.id)) || progs[0]).id, hrs: 1 }); draw(); return; }
      const rc = e.target.closest('[data-rmc]'); if (rc) { const [i, j] = rc.dataset.rmc.split('_').map(Number); kids[i].courses.splice(j, 1); draw(); return; }
      const rm = e.target.closest('[data-rm]'); if (rm) { kids.splice(+rm.dataset.rm, 1); draw(); }
    });
    setTimeout(draw);
    return host;
  }, { title: 'Prices' });

  /* ---------------- Book a free trial (4 steps) ---------------- */
  route('/book', ({ query }) => {
    const host = document.createElement('div');
    // Anything another page sends (subject page, level check, tutor finder, timetable, price calculator) is carried in here.
    const qSubs = String(query.subject || '').split(',').map((x) => x.trim()).filter((x) => [...SUBJECTS, 'Mentoring'].includes(x));
    const qYear = YEARS.includes(query.year) ? query.year : '';
    const tutor = query.tutor ? DB.get('staff', query.tutor) : null;
    const grp = query.group ? DB.get('groups', query.group) : null;
    const courses = String(query.course || '').split(',').map((id) => DB.get('programmes', id)).filter(Boolean);
    const grpProg = grp && DB.get('programmes', grp.programmeId);
    if (grpProg && SUBJECTS.includes(grpProg.subject) && !qSubs.includes(grpProg.subject)) qSubs.push(grpProg.subject);
    courses.forEach((c) => { if (SUBJECTS.includes(c.subject) && !qSubs.includes(c.subject)) qSubs.push(c.subject); if (c.subject === 'Mentoring' && !qSubs.includes('Mentoring')) qSubs.push('Mentoring'); });
    const qFormat = query.format || (grp ? 'group' : courses.length && courses.every((c) => c.format === 'one') ? 'one' : courses.length && courses.every((c) => c.format !== 'one') ? 'group' : '');
    const qMode = ['online', 'centre'].includes(query.mode) ? query.mode : grp ? (grp.mode === 'online' ? 'online' : 'centre') : 'either';
    const lc = query.score ? { score: query.score, of: query.of, band: query.band, subject: query.lcsubject || qSubs[0] || '' } : null;
    const st = { step: 0, data: { subjects: qSubs, year: qYear, format: qFormat, mode: qMode, group: query.group || '', tutor: query.tutor || '' } };
    const tutorName = tutor ? String(tutor.name).replace(/^Sample /, '') : '';
    host.innerHTML = `${pageHead('Book a free trial lesson', 'Four quick steps. We call to confirm and send you the details.', { crumbs: [[null, 'Book a free trial']], compact: true })}
      <section class="sec bk-sec"><div class="wrap narrow"><ol class="bk-steps" id="bkSteps" aria-label="Booking steps"></ol><div id="bk" aria-live="polite"></div></div></section>`;
    const labels = ['Your child', 'Lessons', 'Time', 'Your details'];
    const slots = () => {
      const out = []; const now = new Date();
      for (let d = 1; d <= 12 && out.length < 24; d++) {
        const day = new Date(now); day.setDate(now.getDate() + d);
        const h = B.hours.find((x) => x.day === day.toLocaleDateString('en-GB', { weekday: 'long' }));
        if (!h || !h.open) continue;
        const [oh] = h.open.split(':').map(Number), [ch] = h.close.split(':').map(Number);
        for (let t = oh; t < ch; t += 1) { const s = new Date(day); s.setHours(t, 0, 0, 0); out.push(s); }
      }
      return out;
    };
    const FORMATS = [['one', '1-to-1', 'Just your child and the tutor'], ['group', 'Small group', 'A few students at the same level'], ['', 'Not sure yet', 'We will advise after the trial']];
    const MODES = [['online', 'Online', 'From home'], ['centre', 'In centre', 'At the centre in Luton'], ['either', 'Either', 'Advise me']];
    const lbl = (arr, v) => (arr.find((x) => x[0] === v) || [, ''])[1];
    const subList = (d) => (d.subjects || []).join(', ');
    const summary = (d) => {
      const s = d.slot ? new Date(d.slot) : null;
      const rows = [
        ['Child', `${esc(d.child || '')}${d.year ? ', ' + esc(d.year) : ''}${d.school ? ', ' + esc(d.school) : ''}`, 0],
        ['Subjects', esc(subList(d)), 1],
        ['Lessons', `${esc(lbl(FORMATS, d.format) || 'Not sure yet')}, ${esc(lbl(MODES, d.mode).toLowerCase())}`, 1],
        tutorName ? ['Tutor', esc(tutorName), 1] : null,
        grp ? ['Group', `${esc(grp.name)}`, 1] : null,
        courses.length ? ['From the price calculator', courses.map((c) => esc(c.name)).join(', '), 1] : null,
        lc ? ['Level check', `${esc(lc.subject)} ${esc(lc.score)}/${esc(lc.of)}${lc.band ? ', ' + esc(lc.band) : ''}`, null] : null,
        s ? ['Trial time', `${fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long' })} at ${fmtTime(s)}`, 2] : null,
        d.needs ? ['Notes', esc(d.needs), 0] : null,
      ].filter(Boolean);
      return `<div class="bk-sum full"><h3>Check your request</h3><dl>${rows.map(([k, v, stp]) => `<div><dt>${k}</dt><dd>${v}${stp != null ? ` <button type="button" class="link-btn bk-edit" data-goto="${stp}">Change<span class="sr"> ${k.toLowerCase()}</span></button>` : ''}</dd></div>`).join('')}</dl></div>`;
    };
    const draw = () => {
      $('#bkSteps', host).innerHTML = labels.map((l, i) => `<li class="${i === st.step ? 'now' : i < st.step ? 'done' : ''}"${i === st.step ? ' aria-current="step"' : ''}><span>${i < st.step ? icon('check') : i + 1}</span>${l}</li>`).join('');
      const d = st.data; let h = '';
      const carried = [tutorName ? `with ${esc(tutorName)}` : '', grp ? `in ${esc(grp.name)}` : '', courses.length ? `for ${courses.map((c) => esc(c.name)).join(', ')}` : ''].filter(Boolean);
      if (st.step === 0) h = `<form class="form" data-step>${carried.length || lc ? `<p class="bk-carry full">${icon('check')}<span>${carried.length ? 'Booking a trial ' + carried.join(' ') + '.' : ''}${lc ? ` Your level check result (${esc(lc.subject)} ${esc(lc.score)}/${esc(lc.of)}) is attached.` : ''}</span></p>` : ''}${field({ name: 'child', label: "Child's first name", req: true, value: d.child || '' })}${field({ name: 'year', label: 'Year group', type: 'select', opts: [['', 'Choose a year group'], ...YEARS], value: d.year || '', req: true })}${field({ name: 'school', label: 'School', value: d.school || '' })}${field({ name: 'needs', label: 'Anything we should know?', ph: 'For example SEN, confidence, a target grade', value: d.needs || '' })}<div class="actions center"><button class="btn">Next${icon('arrow')}</button></div></form>`;
      if (st.step === 1) h = `<form class="form" data-step><fieldset class="full field"><legend>Subjects <span class="opt">(pick one or more)</span></legend><div class="radio-cards">${[...SUBJECTS, 'Mentoring'].map((s) => `<label><input type="checkbox" name="subjects" value="${s}" ${(d.subjects || []).includes(s) ? 'checked' : ''}><span>${s}</span></label>`).join('')}</div></fieldset><fieldset class="full field"><legend>1-to-1 or a small group?</legend><div class="radio-cards">${FORMATS.map(([v, l, s]) => `<label><input type="radio" name="format" value="${v}" ${(d.format || '') === v ? 'checked' : ''}><span>${l}</span><small>${s}</small></label>`).join('')}</div></fieldset><fieldset class="full field"><legend>Where?</legend><div class="radio-cards">${MODES.map(([v, l, s]) => `<label><input type="radio" name="mode" value="${v}" ${d.mode === v ? 'checked' : ''}><span>${l}</span><small>${s}</small></label>`).join('')}</div></fieldset><div class="actions row c"><button type="button" class="btn btn-ghost" data-back>${icon('back')}Back</button><button class="btn">Next${icon('arrow')}</button></div></form>`;
      if (st.step === 2) { const ss = slots(); const byDay = {}; ss.forEach((s) => (byDay[isoDay(s)] = byDay[isoDay(s)] || []).push(s)); h = `<form class="form" data-step><fieldset class="full"><legend class="sr">Choose a time for the trial</legend>${Object.entries(byDay).slice(0, 6).map(([k, arr]) => `<div style="margin-bottom:16px"><h4 style="margin-bottom:8px">${fmtDate(arr[0], { weekday: 'long', day: 'numeric', month: 'long' })}</h4><div class="chips">${arr.map((s) => `<label class="chip ${d.slot === s.toISOString() ? 'on' : ''}"><input class="sr" type="radio" name="slot" value="${s.toISOString()}" ${d.slot === s.toISOString() ? 'checked' : ''} required>${fmtTime(s)}</label>`).join('')}</div></div>`).join('')}<p class="small muted">Times follow our opening hours. We confirm the exact time when we call.</p></fieldset><div class="actions row c"><button type="button" class="btn btn-ghost" data-back>${icon('back')}Back</button><button class="btn">Next${icon('arrow')}</button></div></form>`; }
      if (st.step === 3) h = `<form class="form" data-step>${summary(d)}${field({ name: 'name', label: 'Your name', req: true, value: d.name || '' })}${field({ name: 'phone', label: 'Mobile', type: 'tel', req: true, value: d.phone || '', attrs: 'autocomplete="tel" inputmode="tel"' })}${field({ name: 'email', label: 'Email', type: 'email', req: true, value: d.email || '', full: true, attrs: 'autocomplete="email"' })}${field({ name: 'heard', label: 'How did you hear about us?', type: 'select', opts: [['', 'Choose one'], 'Google', 'Instagram', 'TikTok', 'A friend or family', 'School', 'Walked past the centre', 'Other'], value: d.heard || '' })}${field({ name: 'ref', label: 'Referral code', ph: 'If a friend gave you one', value: d.ref || '' })}<div class="full">${field({ name: 'consent', label: 'I am the parent or guardian and I agree to TutorBook contacting me about this booking. See the <a class="link" href="#/privacy">privacy notice</a>.', type: 'checkbox', req: true })}</div><div class="actions row c"><button type="button" class="btn btn-ghost" data-back>${icon('back')}Back</button><button class="btn btn-sun" data-submit>Request my free trial${icon('check')}</button></div></form>`;
      if (st.step === 4) { const s = new Date(d.slot); const txt = `Free trial for ${d.child} (${d.year}, ${subList(d)}) on ${fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long' })} at ${fmtTime(s)}. ${d.name}, ${d.phone}.`; h = `<div class="out" style="padding:34px 22px"><div style="display:inline-grid;place-items:center;width:72px;height:72px;border-radius:50%;background:var(--ok);color:#fff;margin-bottom:14px">${icon('check')}</div><h2>Request sent</h2><p class="lead">We have your request for ${esc(d.child)} on ${fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long' })} at ${fmtTime(s)}. We will call ${esc(d.phone)} to confirm.</p><p class="muted">Pop it in your calendar now. If anything changes, send us a message and we will sort it.</p><div class="hero-ctas"><button type="button" class="btn" data-ics-trial>${icon('calendar')}Add to my calendar</button><button type="button" class="btn btn-ghost" data-msg="Free trial" data-msg-text="${esc('About my free trial request: ' + txt + ' ')}">${icon('chat')}Send us a message</button></div><button class="btn btn-ghost btn-sm" data-copy="${esc(txt)}">${icon('copy')}Copy the details</button></div>`; }
      const el = $('#bk', host); el.innerHTML = h; if (!TB.RM.matches && el.firstElementChild) el.firstElementChild.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
      const f = $('form', el); f && setTimeout(() => { const x = $('input:not(.sr):not([type=checkbox]):not([type=radio]),select', f) || $('input', f); x && x.focus({ preventScroll: true }); }, 60);
    };
    const toTop = () => { const t = $('#bkSteps', host); if (t && t.getBoundingClientRect().top < 80) scrollTo({ top: t.getBoundingClientRect().top + scrollY - 110, behavior: TB.RM.matches ? 'auto' : 'smooth' }); };
    host.addEventListener('change', (e) => { if (e.target.name === 'slot') { $$('.chip', host).forEach((c) => c.classList.toggle('on', $('input', c) && $('input', c).checked)); } });
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-back]')) { const f = $('#bk form', host); if (f) Object.assign(st.data, keep(formData(f))); st.step--; draw(); toTop(); }
      const g = e.target.closest('[data-goto]'); if (g) { const f = $('#bk form', host); if (f) Object.assign(st.data, keep(formData(f))); st.step = +g.dataset.goto; draw(); toTop(); }
      if (e.target.closest('[data-ics-trial]')) { const d = st.data, s = new Date(d.slot); TB.addToCalendar({ title: 'TutorBook free trial: ' + d.child, start: s, end: new Date(s.getTime() + 3600000), details: 'Free assessment lesson. TutorBook will call to confirm the time.', location: d.mode === 'online' ? 'Online classroom' : B.contact.address }, 'tutorbook-free-trial'); }
    });
    // keep what was typed when someone goes back a step, but never the consent tick
    const keep = (o) => { const x = { ...o }; delete x.consent; if ('subjects' in x) x.subjects = [].concat(x.subjects || []).filter(Boolean); return x; };
    let sending = false;
    host.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
      const fd = keep(formData(f));
      if (st.step === 1 && !fd.subjects.length) { toast('Pick at least one subject.', 'err'); $('input[name=subjects]', f).focus(); return; }
      Object.assign(st.data, fd);
      if (st.step === 3) {
        if (sending) return; sending = true;
        const btn = $('[data-submit]', f); btn.disabled = true; btn.classList.add('busy'); btn.firstChild.textContent = 'Sending…';
        const d = st.data;
        try {
          await DB.call('enquiry', { kind: 'trial', name: d.name, email: d.email, phone: d.phone, child: d.child, year: d.year, subject: subList(d), format: lbl(FORMATS, d.format) || 'Not sure', mode: d.mode, slot: d.slot, school: d.school, needs: d.needs, heard: d.heard, ref: d.ref, group: grp ? grp.name : '', tutor: tutorName, course: courses.map((c) => c.name).join(', '), levelCheck: lc ? `${lc.subject} ${lc.score}/${lc.of} ${lc.band || ''}`.trim() : '' });
        } catch (er) { sending = false; btn.disabled = false; btn.classList.remove('busy'); btn.firstChild.textContent = 'Request my free trial'; toast((er && er.message) || 'That did not send. Check your connection and try again, or call us.', 'err'); return; }
      }
      st.step++; draw(); toTop();
    });
    setTimeout(draw);
    return host;
  }, { title: 'Book a free trial' });

  /* ---------------- Level check quizzes ---------------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[rnd(0, arr.length - 1)];
  const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const r2 = (n) => Math.round(n * 100) / 100;
  /* A maths question: the right answer plus wrong answers that come from real mistakes, topped up with near misses. */
  function mq(topic, q, a, wrong = []) {
    const isNum = typeof a === 'number';
    const pool = [...new Set(wrong.map((w) => (isNum ? r2(w) : String(w))).filter((w) => String(w) !== String(isNum ? r2(a) : a)))];
    if (isNum) { const near = [a + 1, a - 1, a + 2, a * 2, a + 10, a - 2].map(r2).filter((w) => w !== r2(a) && (a < 0 || w >= 0)); for (const w of near) { if (pool.length >= 3) break; if (!pool.includes(w)) pool.push(w); } }
    const opts = shuffle([isNum ? r2(a) : String(a), ...pool.slice(0, 3)]).map(String);
    return { q, opts, a: String(isNum ? r2(a) : a), topic };
  }
  const MATHS = {
    KS2: [
      () => { const x = rnd(140, 480), y = rnd(150, 470); return mq('Addition and subtraction', `${x} + ${y}`, x + y, [x + y - 100, x + y + 10]); },
      () => { const x = rnd(402, 905), y = rnd(118, 386); return mq('Addition and subtraction', `${x} − ${y}`, x - y, [x - y + 10, x - y - 10, x - y + 100]); },
      () => { const x = rnd(13, 48), y = rnd(3, 9); return mq('Times tables and multiplication', `${x} × ${y}`, x * y, [x * y - y, x * y + 10]); },
      () => { const d = rnd(3, 9), n = d * rnd(21, 98); return mq('Division', `${n} ÷ ${d}`, n / d, [n / d + 1, n / d - 10]); },
      () => { const den = pick([4, 5, 8, 10]), num = rnd(2, den - 1), n = den * rnd(3, 9); return mq('Fractions', `${num}/${den} of ${n}`, n / den * num, [n / den, n * num, n / num]); },
      () => { const v = r2(rnd(12, 98) / 10), k = pick([10, 100]); return mq('Place value and decimals', `${v} × ${k}`, v * k, [v * k / 10, v * k * 10, v + k]); },
      () => { const h = pick([1.5, 2.5, 3.5]); return mq('Measures and time', `How many minutes are in ${h} hours?`, h * 60, [h * 100, h * 60 - 30, h * 60 + 30]); },
      () => { const l = rnd(5, 14), w = rnd(2, 9); return mq('Shape and perimeter', `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter in cm?`, 2 * (l + w), [l * w, l + w, 2 * l + w]); },
      () => { const n = rnd(1050, 9949); return mq('Rounding', `Round ${n.toLocaleString('en-GB')} to the nearest hundred.`, Math.round(n / 100) * 100, [Math.floor(n / 100) * 100 === Math.round(n / 100) * 100 ? Math.ceil(n / 100) * 100 : Math.floor(n / 100) * 100, Math.round(n / 10) * 10, Math.round(n / 1000) * 1000]); },
      () => { const p = pick([25, 35, 45, 65]), k = rnd(3, 8); return mq('Word problems', `Pencils cost ${p}p each. How much do ${k} pencils cost, in pence?`, p * k, [p + k, p * k - p, p * (k + 1)]); },
    ],
    KS3: [
      () => { const x = -rnd(3, 12), y = rnd(4, 15); return mq('Negative numbers', `${x} + ${y}`, x + y, [-(x + y), x - y, y - x + 2]); },
      () => { const a = rnd(2, 9), b = rnd(2, 6), c = rnd(3, 9); return mq('Order of operations', `${a} + ${b} × ${c}`, a + b * c, [(a + b) * c, a * b + c]); },
      () => { const p = pick([15, 35, 45, 12.5]), n = pick([40, 80, 120, 160]); return mq('Percentages', `${p}% of ${n}`, n * p / 100, [n * p / 10, n - n * p / 100, p]); },
      () => { const den = pick([3, 4, 6]), num = den - 1, n = den * rnd(4, 12); return mq('Fractions', `${num}/${den} of ${n}`, n / den * num, [n / den, n - num, n * num]); },
      () => { const x = rnd(3, 11), m = rnd(2, 6), c = rnd(2, 14); return mq('Solving equations', `Solve 3x − ${c} = ${3 * x - c}. What is x?`, x, [(3 * x - c + c) / 3 + c, (3 * x - c - c) / 3, 3 * x]); },
      () => { const a = rnd(2, 7), b = -rnd(1, 5); return mq('Substitution', `If a = ${a} and b = ${b}, work out 3a − 2b.`, 3 * a - 2 * b, [3 * a + 2 * b, 3 * a - 2, a - b]); },
      () => { const k = rnd(4, 12), p = 2, q = 3; return mq('Ratio', `Share £${5 * k} in the ratio 2 : 3. How much is the larger share, in £?`, q * k, [p * k, 5 * k / 2, 5 * k / 3]); },
      () => { const b = 2 * rnd(3, 9), h = rnd(3, 10); return mq('Area', `A triangle has base ${b} cm and height ${h} cm. What is its area in cm²?`, b * h / 2, [b * h, b + h, 2 * (b + h)]); },
      () => { const a = rnd(35, 80), b = rnd(30, 70); return mq('Angles', `Two angles in a triangle are ${a}° and ${b}°. What is the third angle, in degrees?`, 180 - a - b, [360 - a - b, 90 - (a + b) / 4 | 0, a + b]); },
      () => { const xs = Array.from({ length: 5 }, () => rnd(2, 14)); const s = xs.reduce((t, v) => t + v, 0); const extra = 5 - (s % 5 || 5); xs[4] += extra; const s2 = s + extra; return mq('Averages', `Find the mean of ${xs.join(', ')}.`, s2 / 5, [s2, [...xs].sort((p, q) => p - q)[2], Math.max(...xs) - Math.min(...xs)]); },
    ],
    GCSE: [
      () => { const x = rnd(2, 9), a = rnd(4, 7), b = rnd(1, 3), c = rnd(1, 9); const d = a * x + c - b * x; return mq('Linear equations', `Solve ${a}x + ${c} = ${b}x + ${d}. What is x?`, x, [(d - c) / (a + b), (d + c) / (a - b), d - c]); },
      () => { const p = rnd(2, 5), q = p + rnd(1, 4); return mq('Quadratics', `Solve x² − ${p + q}x + ${p * q} = 0. Give the larger solution.`, q, [p, -q, p * q]); },
      () => { const a = rnd(3, 9), b = rnd(2, 8); return mq('Indices', `2^${a} × 2^${b} = 2^n. What is n?`, a + b, [a * b, a + b + 1, Math.abs(a - b)]); },
      () => { const m = pick([3.2, 4.5, 6.1, 7.8]), e = rnd(3, 5); return mq('Standard form', `Write ${m} × 10^${e} as an ordinary number.`, Math.round(m * 10 ** e), [Math.round(m * 10 ** (e - 1)), Math.round(m * 10 ** (e + 1)), m * e]); },
      () => { const n = pick([40, 60, 80, 120]), p = pick([15, 25, 35]); return mq('Percentage change', `A coat costs £${n}. The price goes up by ${p}%. What is the new price, in £?`, n * (1 + p / 100), [n * p / 100, n + p, n * (1 - p / 100)]); },
      () => { const n = pick([48, 60, 72, 96]); return mq('Reverse percentages', `After a 20% discount a bike costs £${n}. What was the original price, in £?`, n / 0.8, [n * 1.2, n + 20, n * 0.8]); },
      () => { const [a, b, c] = pick([[6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]); return mq('Pythagoras', `A right-angled triangle has shorter sides ${a} cm and ${b} cm. How long is the hypotenuse, in cm?`, c, [a + b, Math.round(Math.sqrt(b * b - a * a) * 10) / 10, (a * b) / 2]); },
      () => { const x = rnd(4, 11), y = rnd(1, x - 1); return mq('Simultaneous equations', `x + y = ${x + y} and x − y = ${x - y}. What is x?`, x, [y, x + y, (x + y) * (x - y) / 2]); },
      () => { const r = rnd(2, 5), bl = rnd(3, 7); return mq('Probability', `A bag has ${r} red and ${bl} blue counters. One is taken at random. What is the probability it is red?`, `${r}/${r + bl}`, [`${r}/${bl}`, `${bl}/${r + bl}`, `1/${r}`]); },
      () => { const x1 = rnd(0, 3), y1 = rnd(-2, 5), m = rnd(2, 5), dx = rnd(1, 3); return mq('Straight-line graphs', `What is the gradient of the line through (${x1}, ${y1}) and (${x1 + dx}, ${y1 + m * dx})?`, m, [m * dx, 1 / m, -m]); },
    ],
    'A-level': [
      () => { const n = rnd(3, 6), k = rnd(2, 5); return mq('Differentiation', `y = ${k}x^${n}. Find dy/dx when x = 1.`, k * n, [k, n, k * (n - 1)]); },
      () => { const b = pick([2, 3, 5]), e = rnd(3, 5); return mq('Logarithms', `Solve ${b}^x = ${b ** e}.`, e, [b ** e / b, e + 1, b * e]); },
      () => { const k = rnd(2, 6); return mq('Integration', `Work out the integral of ${2 * k}x from x = 0 to x = 1.`, k, [2 * k, k / 2, 4 * k]); },
      () => { const a = rnd(2, 9), d = rnd(2, 6), n = pick([10, 15, 20]); return mq('Sequences and series', `An arithmetic sequence has first term ${a} and common difference ${d}. Find the ${n}th term.`, a + (n - 1) * d, [a + n * d, a * n, n * d]); },
      () => { const a = pick([6, 8, 12, 20]); return mq('Sequences and series', `A geometric series has first term ${a} and common ratio 1/2. Find the sum to infinity.`, 2 * a, [a / 2, a, 3 * a / 2]); },
      () => { const a = pick([2, 3]), n = 4; return mq('Binomial expansion', `Find the coefficient of x² in the expansion of (1 + ${a}x)^${n}.`, 6 * a * a, [6 * a, 4 * a * a, a * a]); },
      () => { const [ang, v, w] = pick([[30, '1/2', ['√3/2', '1/√2', '√3']], [60, '√3/2', ['1/2', '1/√2', '√3']], [45, '1/√2', ['1/2', '√3/2', '1']]]); return mq('Trigonometry', `Give the exact value of sin ${ang}°.`, v, w); },
      () => { const h = rnd(2, 7), c = rnd(1, 20); return mq('Stationary points', `Find the x-coordinate of the stationary point of y = x² − ${2 * h}x + ${c}.`, h, [2 * h, -h, c]); },
      () => { const [a, b, m] = pick([[3, 4, 5], [5, 12, 13], [8, 6, 10]]); return mq('Vectors', `Find the magnitude of the vector ${a}i + ${b}j.`, m, [a + b, a * b, m * m]); },
      () => { const u = rnd(2, 6), a = rnd(2, 4), t = rnd(3, 6); return mq('Mechanics', `A particle starts at ${u} m/s and accelerates at ${a} m/s² for ${t} seconds. What is its final speed, in m/s?`, u + a * t, [a * t, u * a * t, u + a + t]); },
    ],
  };
  const mathsQ = (level) => shuffle((MATHS[level] || MATHS.GCSE).map((f) => f()));
  /* English and Science banks: [question, options, index of the right answer, topic] */
  const BANK = {
    English: { KS2: [['Which word is a verb?', ['quickly', 'jumped', 'happy', 'table'], 1], ['Choose the correct spelling', ['becuase', 'because', 'becase', 'becouse'], 1], ['Which sentence uses a comma correctly?', ['After lunch, we played.', 'After, lunch we played.', 'After lunch we, played.', 'After lunch we played,'], 0], ['What is the plural of "child"?', ['childs', 'childes', 'children', 'childrens'], 2], ['Which is a synonym for "big"?', ['tiny', 'large', 'quick', 'soft'], 1], ['"The dog barked." The subject is', ['The', 'dog', 'barked', 'none'], 1], ['Which word is an adjective?', ['run', 'blue', 'slowly', 'under'], 1], ['Pick the correct word: "They ___ late."', ['was', 'were', 'is', 'be'], 1]], KS3: [['"The sea was a hungry beast" is a', ['simile', 'metaphor', 'alliteration', 'rhyme'], 1], ['Which is a complex sentence?', ['I ran.', 'I ran and I fell.', 'Although I ran, I was late.', 'Run!'], 2], ['A word that means the opposite is an', ['synonym', 'antonym', 'homophone', 'acronym'], 1], ['"Their / there / they\'re": "___ going home."', ['Their', 'There', "They're", 'Thier'], 2], ['The narrator in "I opened the door" is', ['first person', 'second person', 'third person', 'omniscient'], 0], ['Which technique repeats the first sound?', ['alliteration', 'onomatopoeia', 'hyperbole', 'irony'], 0], ['A persuasive text mainly aims to', ['entertain', 'inform', 'convince', 'describe'], 2], ['Choose the correctly punctuated speech', ['"Stop," she said.', '"Stop" she said.', 'Stop, she said."', '"Stop she said."'], 0]], GCSE: [['Pathetic fallacy is', ['weather reflecting mood', 'a sad character', 'a type of rhyme', 'a plot twist'], 0], ['In Macbeth, "Out, damned spot!" is said by', ['Macbeth', 'Banquo', 'Lady Macbeth', 'Duncan'], 2], ['Language Paper 1 Question 5 asks you to', ['analyse structure', 'write creatively', 'compare texts', 'summarise'], 1], ['An oxymoron is', ['two contrasting words together', 'an exaggeration', 'a comparison with "like"', 'a rhetorical question'], 0], ['Juxtaposition means', ['placing contrasting ideas side by side', 'repeating a word', 'an extended metaphor', 'a long sentence'], 0], ['In An Inspector Calls, the Inspector mainly represents', ['capitalism', 'social responsibility', 'the upper class', 'the police force'], 1], ['A volta in a poem is', ['a turn or shift', 'the rhyme scheme', 'the title', 'a stanza break'], 0], ['Which best describes "semantic field"?', ['a group of words on one theme', 'a list of synonyms', 'a paragraph', 'a quotation'], 0]] },
    Science: { KS2: [['Which is a solid at room temperature?', ['water', 'oxygen', 'iron', 'steam'], 2], ['Plants make food by', ['respiration', 'photosynthesis', 'digestion', 'evaporation'], 1], ['Which is a magnetic material?', ['wood', 'plastic', 'iron', 'glass'], 2], ['The force that pulls objects to Earth', ['friction', 'gravity', 'magnetism', 'air resistance'], 1], ['Which organ pumps blood?', ['lungs', 'heart', 'brain', 'liver'], 1], ['A complete circuit needs', ['a gap', 'a power source', 'a switch only', 'water'], 1], ['Evaporation turns liquid into', ['solid', 'gas', 'ice', 'rock'], 1], ['The Sun is a', ['planet', 'star', 'moon', 'comet'], 1]], KS3: [['The smallest unit of life', ['atom', 'cell', 'organ', 'tissue'], 1], ['pH 7 is', ['acidic', 'neutral', 'alkaline', 'toxic'], 1], ['Energy is measured in', ['newtons', 'joules', 'watts', 'volts'], 1], ['Which gas do we breathe out more of?', ['oxygen', 'nitrogen', 'carbon dioxide', 'helium'], 2], ['Speed = distance ÷', ['mass', 'time', 'force', 'area'], 1], ['H₂O is', ['hydrogen', 'water', 'salt', 'oxygen'], 1], ['Where does photosynthesis happen?', ['mitochondria', 'chloroplasts', 'nucleus', 'cell wall'], 1], ['A word for "won\'t conduct electricity"', ['conductor', 'insulator', 'magnet', 'resistor'], 1]], GCSE: [['Moles = mass ÷', ['volume', 'Mr', 'density', 'Avogadro'], 1], ['Ohm\'s law: V =', ['I × R', 'I ÷ R', 'P × t', 'm × a'], 0], ['Enzymes are made of', ['lipids', 'proteins', 'carbohydrates', 'DNA'], 1], ['Ionic bonding happens between', ['two non-metals', 'a metal and a non-metal', 'two metals', 'noble gases'], 1], ['Kinetic energy =', ['½mv²', 'mgh', 'Fd', 'VI'], 0], ['Mitosis produces', ['2 identical cells', '4 different cells', 'gametes', 'one cell'], 0], ['Group 1 metals get more reactive', ['up the group', 'down the group', 'they do not change', 'across the period'], 1], ['Unit of power', ['joule', 'watt', 'newton', 'ohm'], 1]] },
  };
  // topic for each question above, in the same order
  const BANK_TOPICS = {"English": {"KS2": ["Grammar", "Spelling", "Punctuation", "Spelling", "Vocabulary", "Grammar", "Grammar", "Grammar"], "KS3": ["Language techniques", "Sentence structure", "Vocabulary", "Spelling and homophones", "Narrative voice", "Language techniques", "Reading for purpose", "Punctuation"], "GCSE": ["Language techniques", "Set texts", "Exam technique", "Language techniques", "Structure", "Set texts", "Poetry", "Language analysis"]}, "Science": {"KS2": ["Materials", "Living things", "Forces and magnets", "Forces and magnets", "Living things", "Electricity", "States of matter", "Earth and space"], "KS3": ["Biology", "Chemistry", "Physics", "Biology", "Physics", "Chemistry", "Biology", "Physics"], "GCSE": ["Chemistry", "Physics", "Biology", "Chemistry", "Physics", "Biology", "Chemistry", "Physics"]}};
  Object.entries(BANK_TOPICS).forEach(([sub, lv]) => Object.entries(lv).forEach(([l, ts]) => BANK[sub][l].forEach((q, k) => (q[3] = ts[k]))));
  BANK.English['A-level'] = [["In criticism, a Marxist reading looks mainly at", ["class and power", "the author's life", "rhyme and metre", "religious imagery"], 0, "Critical approaches"], ["Free indirect discourse is", ["narration that slips into a character's thoughts without speech marks", "a speech made straight to the audience", "a poem with no rhyme scheme", "dialogue written in dialect"], 0, "Narrative technique"], ["An Aristotelian tragic hero has", ["a fatal flaw (hamartia)", "no flaws at all", "a happy ending", "no social standing"], 0, "Genre"], ["Which of these is a modal verb?", ["might", "quickly", "beautiful", "although"], 0, "Language analysis"], ["A regular line of iambic pentameter has how many syllables?", ["8", "10", "12", "14"], 1, "Poetry"], ["In a comparative essay, the strongest paragraphs usually", ["compare both texts throughout", "cover one text, then the other", "retell the plot", "list techniques without effects"], 0, "Essay technique"], ["Context in an A-level essay works best when it is", ["linked to how it shapes meaning", "a separate history paragraph", "left out", "just the author's dates"], 0, "Context"], ["An unreliable narrator is one who", ["the reader cannot fully trust", "narrates in the third person", "never speaks", "is always the author"], 0, "Narrative technique"]];
  BANK.Science['A-level'] = [["The rate-determining step of a reaction is", ["the slowest step", "the fastest step", "always the first step", "always the last step"], 0, "Chemistry: kinetics"], ["Which bonds hold the two strands of DNA together?", ["hydrogen bonds", "ionic bonds", "peptide bonds", "glycosidic bonds"], 0, "Biology: DNA"], ["The SI unit of momentum is", ["kg m/s", "N/m", "J/s", "kg m/s²"], 0, "Physics: mechanics"], ["A buffer solution", ["resists changes in pH", "always has a pH of 7", "is a strong acid", "does not conduct"], 0, "Chemistry: acids and bases"], ["Most ATP in a cell is made in the", ["mitochondria", "ribosomes", "Golgi apparatus", "nucleus"], 0, "Biology: respiration"], ["Doubling the amplitude of a wave multiplies its intensity by", ["4", "2", "8", "1, it does not change"], 0, "Physics: waves"], ["E/Z isomers are an example of", ["stereoisomerism", "structural isomerism", "chain isomerism", "positional isomerism"], 0, "Chemistry: organic"], ["The half-life of a radioactive isotope is", ["the time for half the nuclei to decay", "half the time for all of them to decay", "the time for the activity to reach zero", "the time between two decays"], 0, "Physics: nuclear"]];
  route('/level-check', ({ query }) => {
    const host = document.createElement('div');
    host.innerHTML = `${pageHead('Free level check', 'A short quiz for your child\'s year group. It takes about five minutes and you see the result straight away, topic by topic.', { crumbs: [[null, 'Free level check']], compact: true })}<section class="sec"><div class="wrap narrow" id="lc" aria-live="polite"></div></section>${keepExploring([['#/book', 'Book a free trial'], ['#/brain-teaser', 'Brain teaser'], ['#/revision-planner', 'Revision planner']])}`;
    const st = { subject: SUBJECTS.includes(query.subject) ? query.subject : '', year: YEARS.includes(query.year) ? query.year : '', qs: [], i: 0, score: 0, answers: [] };
    const el = () => $('#lc', host);
    const anim = (n) => { if (n && !TB.RM.matches) n.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); };
    const start = () => {
      el().innerHTML = `<form class="form" id="lcStart" style="text-align:center"><fieldset class="full field"><legend>Subject</legend><div class="radio-cards">${SUBJECTS.map((s) => `<label><input type="radio" name="subject" value="${s}" ${st.subject === s ? 'checked' : ''} required><span>${s}</span></label>`).join('')}</div></fieldset>${field({ name: 'year', label: 'Year group', type: 'select', opts: [['', 'Choose a year group'], ...YEARS], value: st.year, req: true, full: true })}<div class="actions center"><button class="btn">Start the level check${icon('arrow')}</button></div></form>`;
      anim(el().firstElementChild);
    };
    const ask = () => {
      const q = st.qs[st.i];
      el().innerHTML = `<div class="center"><div class="row c small muted" style="margin-bottom:10px">${st.subject} · ${esc(st.year)} · Question ${st.i + 1} of ${st.qs.length}</div><div class="progress-bar" style="max-width:420px;margin:0 auto 22px" role="progressbar" aria-valuemin="0" aria-valuemax="${st.qs.length}" aria-valuenow="${st.i}" aria-label="Questions answered"><i style="width:${(st.i / st.qs.length) * 100}%"></i></div><p class="tag grey" style="margin:0 0 10px">${esc(q.topic || '')}</p><h2 style="font-size:clamp(22px,3.2vw,34px)">${esc(q.q)}</h2><div class="quiz-opts" style="margin-top:22px">${q.opts.map((o, k) => `<button type="button" class="quiz-opt" data-o="${k}">${esc(o)}</button>`).join('')}</div></div>`;
      anim(el().firstElementChild);
      const first = $('.quiz-opt', el()); first && first.focus({ preventScroll: true });
    };
    const result = () => {
      const n = st.qs.length, pct = Math.round(st.score / n * 100);
      // A short quiz can only point the way, so the wording stays modest.
      const band = pct >= 90 ? ['Strong on these questions', 'Your child handled this check well. The free assessment will test harder, longer questions to see how far they can stretch.'] : pct >= 70 ? ['Mostly secure, a few gaps', 'Most of this is in place. The topics below are the ones to tighten up.'] : pct >= 40 ? ['Some gaps to close', 'There are a few topics to rebuild. That is exactly what the free assessment and a plan are for.'] : ['Needs some support', 'Some foundations need work. A tutor can find where it starts to go wrong and build up from there.'];
      const by = {}; st.answers.forEach(({ topic, right }) => { const t = topic || 'General'; by[t] = by[t] || [0, 0]; by[t][1]++; if (right) by[t][0]++; });
      const strong = Object.entries(by).filter(([, [r, of]]) => r === of).map(([t]) => t), work = Object.entries(by).filter(([, [r, of]]) => r < of).map(([t]) => t);
      const lv = levelOf(st.year);
      el().innerHTML = `<div class="out lc-out" style="padding:30px 22px"><p class="muted" style="margin:0">${st.subject}, ${esc(st.year)}</p><div style="font-family:var(--f-d);font-size:68px;font-weight:700;line-height:1">${st.score}/${n}</div><h2 style="margin-top:8px">${band[0]}</h2><p class="lead">${band[1]}</p>
        <div class="lc-topics">${work.length ? `<div><h3>Worth working on</h3><ul>${work.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}${strong.length ? `<div><h3>Went well</h3><ul>${strong.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}</div>
        <p class="small muted">${n} questions can only give a rough picture. The free trial lesson includes a proper assessment and a written summary.</p>
        <div class="hero-ctas"><a class="btn" href="#/book?subject=${encodeURIComponent(st.subject)}&year=${encodeURIComponent(st.year)}&level=${encodeURIComponent(lv)}&score=${st.score}&of=${n}&band=${encodeURIComponent(band[0])}&lcsubject=${encodeURIComponent(st.subject)}">Book the free assessment${icon('arrow')}</a><button type="button" class="btn btn-ghost" id="lcAgain">${icon('refresh')}Try again</button></div>
        <form id="lcSave" class="row c" style="max-width:520px;margin:12px auto 0" novalidate><label class="sr" for="lcEm">Email</label><input id="lcEm" type="email" required placeholder="Email me this result and a study tip sheet" autocomplete="email" style="flex:1;min-width:220px"><button class="btn btn-sm">Save result</button></form></div>`;
      st.result = { score: st.score, of: n, band: band[0], workOn: work.join(', ') };
      anim(el().firstElementChild);
    };
    host.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (e.target.id === 'lcStart') {
        const f = formData(e.target); if (!f.subject) { toast('Pick a subject first.', 'err'); return; } if (!f.year) { e.target.reportValidity(); return; }
        st.subject = f.subject; st.year = f.year; const lv = levelOf(f.year);
        st.qs = f.subject === 'Maths' ? mathsQ(lv) : shuffle(BANK[f.subject][lv] || BANK[f.subject].GCSE).map(([q, o, a, topic]) => ({ q, opts: shuffle(o.slice()), a: o[a], topic }));
        st.i = 0; st.score = 0; st.answers = []; ask();
      }
      if (e.target.id === 'lcSave') {
        const inp = $('#lcEm', host); if (!inp.checkValidity()) { inp.reportValidity(); return; }
        const b = $('button', e.target); b.disabled = true;
        try { await DB.call('enquiry', { kind: 'levelcheck', email: inp.value, name: inp.value, subject: st.subject, year: st.year, ...st.result }); e.target.outerHTML = '<p class="tag ok" style="margin-top:12px">Saved. We will email the tip sheet.</p>'; } catch (er) { b.disabled = false; toast((er && er.message) || 'That did not save. Try again.', 'err'); }
      }
    });
    host.addEventListener('click', (e) => {
      const b = e.target.closest('.quiz-opt'); if (b && !st.locked) {
        st.locked = true; const q = st.qs[st.i]; const val = q.opts[b.dataset.o]; const right = String(val) === String(q.a);
        if (right) st.score++;
        st.answers.push({ topic: q.topic, right });
        $$('.quiz-opt', host).forEach((x) => (x.disabled = true));
        b.classList.add(right ? 'right' : 'wrong'); if (!right) { const c = $$('.quiz-opt', host).find((x) => String(q.opts[x.dataset.o]) === String(q.a)); c && c.classList.add('right'); }
        setTimeout(() => { st.locked = false; st.i++; st.i < st.qs.length ? ask() : result(); }, right ? 650 : 1300);
      }
      if (e.target.closest('#lcAgain')) start();
    });
    setTimeout(start);
    return host;
  }, { title: 'Free level check' });

  /* ---------------- Brain teaser ---------------- */
  const TEASERS = [['I am an odd number. Take away one letter and I become even. What number am I?', 'seven', 'Think about the spelling.'], ['What is the next number: 2, 6, 12, 20, 30, ?', '42', 'Look at the gaps between the numbers.'], ['A bat and a ball cost £1.10. The bat costs £1 more than the ball. How many pence is the ball?', '5', 'It is not 10.'], ['How many times can you take 3 from 21?', 'once', 'After the first time it is not 21 any more.'], ['Which word is spelt wrong in every dictionary?', 'wrong', 'Read the question very literally.'], ['If 5 machines make 5 widgets in 5 minutes, how many minutes do 100 machines take to make 100 widgets?', '5', 'Each machine makes one widget in…'], ['What is half of 2 + 2?', '3', 'Order of operations.'], ['Complete the pattern: J, F, M, A, M, J, J, ?', 'a', 'Think about the calendar.'], ['What has keys but cannot open locks?', 'piano', 'You can play it.'], ['A rectangle has a perimeter of 20 cm and sides in whole cm. What is the largest area in cm²?', '25', 'Squares are rectangles too.'], ['What is 15% of 80?', '12', '10% plus 5%.'], ['Rearrange the letters of "listen" to make a word meaning quiet.', 'silent', 'Same letters, different order.'], ['What is the smallest prime number?', '2', 'It is even.'], ['If you write all the numbers from 1 to 100, how many times do you write the digit 9?', '20', 'Count units and tens separately.']];
  route('/brain-teaser', () => {
    const host = document.createElement('div');
    const dayN = Math.floor(Date.now() / 864e5); const t = TEASERS[dayN % TEASERS.length];
    let streak = { n: 0, last: -1 }; try { streak = JSON.parse(localStorage.getItem('tb.teaser') || '{"n":0,"last":-1}'); } catch (e) {}
    const solved = streak.last === dayN;
    host.innerHTML = `${pageHead("Today's brain teaser", 'One puzzle a day. Solve it to keep your streak going.', { crumbs: [[null, 'Brain teaser']] })}<section class="sec"><div class="wrap narrow center"><div class="note" style="font-size:clamp(20px,2.6vw,28px);max-width:640px;padding:28px;line-height:1.4">${esc(t[0])}</div>
      <form id="bt" class="row c" style="max-width:480px;margin:30px auto 0"><label class="sr" for="btA">Your answer</label><input id="btA" placeholder="Your answer" required style="flex:1;min-width:200px" ${solved ? 'disabled' : ''}><button class="btn" ${solved ? 'disabled' : ''}>Check</button></form>
      <div class="row c" style="margin-top:14px"><button class="btn btn-ghost btn-sm" id="btHint">${icon('bulb')}Show a hint</button><span class="tag sun">${icon('star')}Streak: <b id="btS">${streak.n}</b> day${streak.n === 1 ? '' : 's'}</span></div><div id="btOut" aria-live="polite">${solved ? '<div class="out">Solved today. Come back tomorrow for a new one.</div>' : ''}</div></div></section>${ctaBand('Enjoy puzzles?', 'Our tutors use problems like these to build confidence before exams.')}`;
    host.addEventListener('click', (e) => { if (e.target.closest('#btHint')) $('#btOut', host).innerHTML = `<div class="out">${icon('bulb')} ${esc(t[2])}</div>`; });
    host.addEventListener('submit', (e) => {
      e.preventDefault(); const v = $('#btA', host).value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      if (v === t[1]) { streak.n = streak.last === dayN - 1 ? streak.n + 1 : 1; streak.last = dayN; try { localStorage.setItem('tb.teaser', JSON.stringify(streak)); } catch (er) {} $('#btS', host).textContent = streak.n; $('#btOut', host).innerHTML = '<div class="out"><h3>Correct</h3><p style="margin:0">Nice work. Your streak is now ' + streak.n + '.</p></div>'; $('#btA', host).disabled = true; }
      else { $('#btA', host).animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 }); $('#btOut', host).innerHTML = '<div class="out">Not quite. Try again, or take a hint.</div>'; }
    });
    return host;
  }, { title: 'Brain teaser' });

  /* ---------------- Revision timetable builder ---------------- */
  route('/revision-planner', () => {
    const host = document.createElement('div');
    const s = DB.settings();
    host.innerHTML = `${pageHead('Revision timetable builder', 'Pick the subjects, the exam date and how much time there is each day. You get a weekly plan you can download.', { crumbs: [[null, 'Revision planner']], compact: true })}
    <section class="sec"><div class="wrap narrow"><form class="form" id="rp" style="text-align:center">
      <div class="full field"><label>Subjects</label><div class="chips" id="rpSubs">${['Maths', 'English Language', 'English Literature', 'Biology', 'Chemistry', 'Physics', 'Combined Science', 'History', 'Geography', 'Religious Studies', 'French', 'Spanish', 'Computer Science', 'Business'].map((x, i) => `<button type="button" class="chip ${i < 3 ? 'on' : ''}" aria-pressed="${i < 3}">${x}</button>`).join('')}</div></div>
      ${field({ name: 'exam', label: 'First exam date', type: 'date', value: (s.exams || [])[1] ? s.exams[1].date : '', req: true })}${field({ name: 'name', label: "Student's name", value: '' })}
      ${field({ name: 'wk', label: 'Minutes on a school day', type: 'select', opts: [[30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']], value: 60 })}${field({ name: 'we', label: 'Minutes on a weekend day', type: 'select', opts: [[60, '1 hour'], [90, '1.5 hours'], [120, '2 hours'], [180, '3 hours']], value: 120 })}
      ${field({ name: 'block', label: 'Session length', type: 'select', opts: [[25, '25 minutes (Pomodoro)'], [30, '30 minutes'], [45, '45 minutes']], value: 30 })}${field({ name: 'off', label: 'Day off', type: 'select', opts: [['', 'No day off'], ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday']], value: 'Fri' })}
      <div class="actions center"><button class="btn">Build my timetable${icon('arrow')}</button></div></form><div id="rpOut"></div></div></section>${ctaBand('Want a tutor to plan it with you?')}`;
    host.addEventListener('click', (e) => { const c = e.target.closest('#rpSubs .chip'); if (c) { c.classList.toggle('on'); c.setAttribute('aria-pressed', c.classList.contains('on')); } });
    host.addEventListener('submit', (e) => {
      e.preventDefault(); const f = formData(e.target); const subs = $$('#rpSubs .chip.on', host).map((c) => c.textContent);
      if (!subs.length) { toast('Pick at least one subject.', 'err'); return; }
      const exam = new Date(f.exam + 'T09:00:00');
      if (!f.exam || isNaN(exam) || exam <= new Date()) { toast('Choose an exam date in the future.', 'err'); $('[name=exam]', e.target).focus(); return; }
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], long = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
      let k = 0;
      // Fill the time they said they have: sessions plus 5 minute breaks between them (not after the last one).
      const plan = days.map((d) => {
        if (d === f.off) return { d, s: [], block: 0 };
        const mins = ['Sat', 'Sun'].includes(d) ? +f.we : +f.wk, block = Math.min(+f.block, mins);
        const n = Math.max(1, Math.round((mins + 5) / (block + 5)));
        return { d, s: Array.from({ length: n }, () => subs[k++ % subs.length]), block };
      });
      const weeks = Math.max(1, Math.ceil((exam - new Date()) / (7 * 864e5)));
      const perSub = {}; plan.forEach((p) => p.s.forEach((x) => (perSub[x] = (perSub[x] || 0) + p.block)));
      const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : m + ' min');
      const examTxt = fmtDate(exam, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      st.plan = { plan, subs, f, weeks, examTxt, perSub, long, hm };
      $('#rpOut', host).innerHTML = `<div class="out rp-out"><h3>${f.name ? esc(f.name) + "'s plan" : 'Your weekly plan'}</h3><p class="muted">${weeks} week${weeks === 1 ? '' : 's'} until ${examTxt}. Repeat this week until then, and swap subjects round as topics feel secure.</p>
        <div class="rp-week">${plan.map((p) => `<div class="rp-day${p.s.length ? '' : ' rest'}"><h4>${long[p.d]}</h4>${p.s.length ? `<ol>${p.s.map((x) => `<li><b>${esc(x)}</b><span>${p.block} min</span></li>`).join('')}</ol>` : '<p>Rest day</p>'}</div>`).join('')}</div>
        <p class="small muted rp-tot">Each week: ${Object.entries(perSub).map(([x, m]) => `${esc(x)} ${hm(m)}`).join(' · ')}</p>
        <div class="hero-ctas"><button type="button" class="btn" id="rpPdf">${icon('download')}Download PDF</button><button type="button" class="btn btn-ghost" data-copy="${esc(plan.map((p) => long[p.d] + ': ' + (p.s.map((x) => `${x} (${p.block} min)`).join(', ') || 'Rest')).join('\n'))}">${icon('copy')}Copy as text</button></div></div>`;
      const o = $('#rpOut .out', host); o && o.scrollIntoView({ block: 'start', behavior: TB.RM.matches ? 'auto' : 'smooth' });
    });
    const st = {};
    host.addEventListener('click', async (e) => {
      if (!e.target.closest('#rpPdf')) return;
      try {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        const P = st.plan; const { jsPDF } = window.jspdf; const doc = new jsPDF({ orientation: 'landscape' });
        doc.setFillColor(106, 3, 180); doc.rect(0, 0, 297, 26, 'F'); doc.setTextColor(255); doc.setFontSize(18); doc.text('TutorBook revision timetable' + (P.f.name ? ' for ' + P.f.name : ''), 12, 16);
        doc.setTextColor(30); doc.setFontSize(11); doc.text(`${P.weeks} week${P.weeks === 1 ? '' : 's'} until the first exam on ${P.examTxt}. Five minute breaks between sessions.`, 12, 36);
        P.plan.forEach((p, i) => { const x = 12 + i * 39.5; doc.setFillColor(241, 231, 251); doc.rect(x, 44, 37, 10, 'F'); doc.setFontSize(12); doc.text(P.long[p.d], x + 3, 51); doc.setFontSize(10); let y = 62; (p.s.length ? p.s.map((s) => `${s} (${p.block} min)`) : ['Rest day']).forEach((s) => { const lines = doc.splitTextToSize(s, 34); doc.text(lines, x + 3, y); y += lines.length * 5 + 4; }); });
        doc.setFontSize(10); doc.text('Each week: ' + Object.entries(P.perSub).map(([x, m]) => `${x} ${P.hm(m)}`).join(', '), 12, 186, { maxWidth: 270 });
        doc.setFontSize(9); doc.text('tutorbooklearning.com · ' + B.contact.phone, 12, 200); doc.save('revision-timetable.pdf'); toast('PDF downloaded');
      } catch (er) { toast('The PDF could not be made here. It works on the live site.', 'err'); }
    });
    return host;
  }, { title: 'Revision planner' });
  const loaded = {};
  function loadScript(src) { if (loaded[src]) return loaded[src]; loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); return loaded[src]; }
  window.loadScript = loadScript;

  /* ---------------- Dates, countdowns, holiday courses ---------------- */
  route('/dates', () => {
    const s = DB.settings();
    const host = document.createElement('div');
    host.innerHTML = `${pageHead('Exam countdowns and term dates', 'How long is left, when the centre is open, and the holiday courses coming up.', { crumbs: [[null, 'Exam countdowns and term dates']] })}
    <section class="sec sec-plum"><div class="wrap"><div class="grid g2">${(s.exams || []).map((x) => `<div class="card center" data-reveal><h3>${esc(x.label)}</h3><div class="countdown" data-cd="${x.date}"></div><p class="small" style="margin:12px 0 0;opacity:.75">${fmtDate(x.date, { day: 'numeric', month: 'long', year: 'numeric' })}. ${esc(/placeholder|confirm/i.test(x.note || '') ? '' : (x.note || ''))}</p><button type="button" class="link link-btn small" style="color:var(--sun)" data-ics-exam="${esc(x.id || x.label)}">${icon('calendar')}Add to calendar</button></div>`).join('')}</div></div></section>
    <section class="sec"><div class="wrap narrow"><div class="sec-head"><h2>Term dates</h2></div><div class="scroll-x"><table class="price-table"><thead><tr><th>Term</th><th>Starts</th><th>Ends</th></tr></thead><tbody>${(s.terms || []).map((t) => `<tr><td><b style="font-size:18px">${esc(t.name)}</b></td><td>${fmtDate(t.from, { day: 'numeric', month: 'long', year: 'numeric' })}</td><td>${fmtDate(t.to, { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>`).join('')}</tbody></table></div></div></section>
    <section class="sec sec-lilac" id="holiday"><div class="wrap"><div class="sec-head"><h2 class="split">Holiday courses</h2><p class="lead">Short, focused courses in the school holidays.</p></div><div class="photo wide" data-reveal="clip" style="max-width:760px;margin:0 auto 28px">${pic('exam-season-study', 'Students revising quietly at the centre during exam season')}</div><div class="grid g3">${(s.holidayCourses || []).map((c) => `<div class="card center" data-reveal><span class="tag">${esc(c.level)}</span><h3 style="margin-top:10px">${esc(c.title)}</h3><p class="muted">${esc(c.dates)}${c.note && !/confirm|placeholder/i.test(c.note) ? ' · ' + esc(c.note) : ''}</p><button class="btn btn-sm" data-notify="${esc(c.title)}">${icon('bell')}Tell me when booking opens</button></div>`).join('')}</div></div></section>${keepExploring([['#/revision-planner', 'Revision planner'], ['#/book', 'Book a free trial'], ['#/resources', 'Resources']])}`;
    const tickCd = () => $$('[data-cd]', host).forEach((el) => { const ms = new Date(el.dataset.cd + 'T09:00:00') - Date.now(); if (ms <= 0) { el.innerHTML = '<span class="tag ok">Under way or finished</span>'; return; } const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60; el.innerHTML = [[d, 'days'], [h, 'hours'], [m, 'mins'], [sec, 'secs']].map(([v, l]) => `<div><b>${pad(v)}</b><span>${l}</span></div>`).join(''); });
    tickCd(); const iv = setInterval(() => { if (!host.isConnected) clearInterval(iv); else tickCd(); }, 1000);
    host.addEventListener('click', (e) => { const ic = e.target.closest('[data-ics-exam]'); if (ic) { const x = (s.exams || []).find((y) => (y.id || y.label) === ic.dataset.icsExam); if (x) TB.addToCalendar({ title: x.label, start: x.date + 'T09:00:00', end: x.date + 'T12:00:00', details: x.note || '' }); return; } const b = e.target.closest('[data-notify]'); if (!b) return; const m = modal({ title: 'Get notified', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'email', label: 'Email', type: 'email', req: true })}<button class="btn">Notify me</button></form>` }); m.body.addEventListener('submit', async (ev) => { ev.preventDefault(); const f = ev.target; if (!f.checkValidity()) return f.reportValidity(); await DB.call('enquiry', { kind: 'notify', email: formData(f).email, name: formData(f).email, subject: b.dataset.notify }); m.close(); toast('Saved. We will email you when booking opens.'); }); });
    return host;
  }, { title: 'Exam countdowns and term dates' });

  /* ---------------- Resources + shop ---------------- */
  const cart = { get() { try { return JSON.parse(localStorage.getItem('tb.cart') || '[]'); } catch (e) { return []; } }, set(v) { try { localStorage.setItem('tb.cart', JSON.stringify(v)); } catch (e) {} } };
  route('/resources', () => {
    const host = document.createElement('div');
    const draw = () => {
            host.innerHTML = `${pageHead('Free resources', 'Past papers and revision sheets you can download today.', { crumbs: [[null, 'Resources']] })}
      <section class="sec"><div class="wrap"><div class="sec-head"><h2 class="split">Free downloads</h2><p class="lead">Pop your email in once and get all of them.</p></div><div class="grid g3">${DB.all('resources').map((r) => `<div class="card center"><div style="color:var(--purple)">${icon('file')}</div><h3 style="margin-top:8px">${esc(r.title)}</h3><p class="small muted">${r.subject} · ${r.level}</p><button class="btn btn-sm btn-ghost" data-res="${r.id}">${icon('download')}Get it free</button></div>`).join('')}</div></div></section>
      <section class="sec sec-lilac"><div class="wrap"><div class="sec-head"><h2 class="split">Revision books, calculators and exam kit</h2><p class="lead">The guides and equipment our tutors use, plus our own TutorBook revision guides. Collect from the centre or we post it.</p></div><div class="hero-ctas" style="justify-content:center"><a class="btn" href="#/shop">${icon('bag')}Visit the shop</a><a class="btn btn-ghost" href="#/shop/c/vouchers">${icon('gift')}Buy a gift voucher</a></div></div></section>${keepExploring([['#/level-check', 'Free level check'], ['#/revision-planner', 'Revision planner'], ['#/book', 'Book a free trial']])}`;
      TB.hydrate(host);
    };
    host.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-add]');
      if (a) { const it = cart.get(); const ex = it.find((x) => x.id === a.dataset.add); ex ? ex.qty++ : it.push({ id: a.dataset.add, qty: 1 }); cart.set(it); toast('Added to your basket'); draw(); }
      const r = e.target.closest('[data-res]');
      if (r) { const res = DB.get('resources', r.dataset.res); const m = modal({ title: res.title, body: `<p>Enter your email and we will send this and the other free sheets.</p><form class="form" style="grid-template-columns:1fr">${field({ name: 'email', label: 'Email', type: 'email', req: true })}${field({ name: 'ok', label: 'Send me occasional term updates too', type: 'checkbox' })}<button class="btn">Send me the sheets</button></form>` }); m.body.addEventListener('submit', async (ev) => { ev.preventDefault(); const f = ev.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f); await DB.call('enquiry', { kind: 'resource', email: d.email, name: d.email, subject: res.title, resourceId: res.id, marketing: d.ok }); m.body.innerHTML = `<div class="out"><h3>Request saved</h3><p style="margin:0">TutorBook will email the sheets to ${esc(d.email)}.</p></div>`; }); }
      if (e.target.closest('#cartBtn')) openCart(draw);
    });
    setTimeout(draw);
    return host;
  }, { title: 'Free resources' });
  function openCart(after) {
    const items = cart.get();
    const total = items.reduce((a, i) => { const p = DB.get('products', i.id); return a + (p ? p.price * i.qty : 0); }, 0);
    const m = modal({ title: 'Your basket', body: items.length ? `<div style="display:grid;gap:10px">${items.map((i) => { const p = DB.get('products', i.id); return p ? `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:10px"><span>${esc(p.name)}</span><span class="row"><button class="icon-btn" data-q="${i.id}" data-d="-1" aria-label="One fewer">${icon('minus')}</button><b>${i.qty}</b><button class="icon-btn" data-q="${i.id}" data-d="1" aria-label="One more">${icon('plus')}</button><b class="nowrap">${money(p.price * i.qty)}</b></span></div>` : ''; }).join('')}</div><form class="form" style="grid-template-columns:1fr;margin-top:16px">${field({ name: 'email', label: 'Email for the download links', type: 'email', req: true })}${field({ name: 'voucher', label: 'Gift voucher code', ph: 'For example WELCOME10' })}<button class="btn btn-sun">Pay ${money(total)}${icon('card')}</button><p class="small muted" style="margin:0">${DB.mode === 'demo' ? 'Demo mode: no payment is taken.' : 'You will pay securely with Stripe.'}</p></form>` : TB.empty('Your basket is empty.', 'bag') });
    m.body.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; let it = cart.get(); const x = it.find((y) => y.id === b.dataset.q); x.qty += +b.dataset.d; it = it.filter((y) => y.qty > 0); cart.set(it); m.close(); after && after(); setTimeout(() => openCart(after), 380); });
    m.body.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f); try { const r = await DB.call('checkoutOrder', { items: cart.get(), email: d.email, voucher: d.voucher }); if (r.url) { location.href = r.url; return; } cart.set([]); m.body.innerHTML = `<div class="out"><h3>Order ${esc(r.order.id.slice(-6).toUpperCase())} placed</h3><p style="margin:0">Total ${money(r.order.total)}${r.order.discount ? ` after ${money(r.order.discount)} voucher` : ''}. ${DB.mode === 'demo' ? 'Demo mode, so nothing was charged.' : ''}</p></div>`; after && after(); } catch (er) { toast(er.message, 'err'); } });
  }

  /* ---------------- About, results, FAQ, contact, careers, refer ---------------- */
  route('/about', () => `${pageHead("We're more than just tutors", 'TutorBook was started to give students the support that changes how they see themselves, as well as their grades.', { crumbs: [[null, 'Our story']] })}
    <section class="sec"><div class="wrap split2"><div data-reveal="left"><div class="founder-img"><img src="assets/img/photos/founder-saif-ali-sq-sm.webp" alt="Saif Ali"></div><h3 style="margin-top:18px">${esc(B.founder.name)}</h3><p class="muted">${esc(B.founder.role)}</p></div><div data-reveal="right"><h2>Every child is unique, and so is our approach</h2><p class="lead">${esc(B.founder.bio)}</p><p>We build confidence, resilience and independence alongside the subject. Students learn to manage their time, think critically and solve problems on their own, so the progress lasts after the lessons stop.</p></div></div></section>
    <section class="sec sec-purple ruled"><div class="wrap"><div class="sec-head"><h2 class="split">Our tutors lead by example</h2><p class="lead">They are graduates of leading UK universities, with grade 9s at GCSE and A*s at A-level in the subjects they teach.</p></div><div class="grid g3" data-stagger>${[['Confidence', 'Students who believe they can do it try harder questions.'], ['Independence', 'We teach how to revise, not just what to revise.'], ['Aspiration', 'We build aspirations, not just grades.']].map(([t, d]) => `<div class="card center" data-reveal><h3>${t}</h3><p style="margin:0;color:rgba(255,255,255,.8)">${d}</p></div>`).join('')}</div></div></section>
    <section class="sec"><div class="wrap grid g2"><div class="photo wide" data-reveal="clip">${pic('city-insight-day', 'Students at an insight day')}</div><div class="photo wide" data-reveal="clip" style="--i:1">${pic('centre-classroom', 'A busy session at the centre')}</div><div class="photo wide" data-reveal="clip" style="--i:2">${pic('event-stand', 'The TutorBook stand at a summer community event')}</div><div class="photo wide" data-reveal="clip" style="--i:3">${pic('sticky-note-board', 'Students planning on a board')}</div></div></section>
    <section class="sec sec-lilac"><div class="wrap narrow center"><h2>Safe, and properly run</h2><p class="lead">Every tutor holds an enhanced DBS check. We have a named safeguarding lead, a written safeguarding policy and clear rules for online lessons.</p><a class="btn btn-ghost" href="#/safeguarding">Read our safeguarding approach</a></div></section>
    ${ctaBand()}${keepExploring([['#/results', 'Results and reviews'], ['#/tutors', 'Find a tutor'], ['#/careers', 'Become a tutor']])}`, { title: 'Our story' });

  route('/results', () => `${pageHead('Results and reviews', 'Real moments from TutorBook students and families. We never publish a review or a grade without permission.', { crumbs: [[null, 'Results and reviews']] })}
    <section class="sec"><div class="wrap grid g2"><div class="photo tall" data-reveal="clip">${pic('results-day', 'Results day at TutorBook')}<span class="cap">Results day. Exam slip blurred for privacy.</span></div><div class="photo tall" data-reveal="clip" style="--i:1">${pic('student-feedback-note', 'Handwritten feedback from a GCSE student')}<span class="cap">"Good, interactive lesson… 10/10 service." A GCSE student</span></div></div></section>
    <section class="sec sec-plum"><div class="wrap"><div class="sec-head"><div class="g-wrap">${gBadge('on-dark')}${tpBadge('on-dark')}</div><h2>What families say</h2><p class="lead">A few of their reviews, copied word for word. Read every one on Google and Trustpilot.</p></div>${reviewCarousel(true)}<div class="hero-ctas" style="margin-bottom:0"><a class="btn btn-sun" href="${B.contact.googleReviewUrl}" target="_blank" rel="noopener">Read them on Google</a><a class="btn btn-outline-light" href="${B.contact.trustpilotUrl}" target="_blank" rel="noopener">Trustpilot</a></div></div></section>
    ${ctaBand()}${keepExploring([['#/about', 'Our story'], ['#/book', 'Book a free trial'], ['#/refer', 'Refer a friend']])}`, { title: 'Results and reviews' });

  const FAQS = [
    ['Are your tutors DBS checked?', 'Yes. Every tutor holds an enhanced DBS check, which we renew or check on the update service. We also have a named designated safeguarding lead and a written safeguarding policy.', 'dbs'],
    ['What happens in the free trial?', 'Your child has a short assessment lesson in the subject. Afterwards you get a written summary of what is secure, what needs work and what we would do first. There is no obligation to book.', 'trial'],
    ['How do I cancel or move a lesson?', `Give us at least ${B.money.cancelHours} hours' notice in the parent app and the lesson is not charged, or you can book a free catch-up. Later than that, the lesson is charged because the tutor's time is already booked.`, 'cancel'],
    ['Is homework set?', 'Yes, most weeks. It is short and focused on what was covered. It appears in the parent and student apps, and students can upload their work for marking.', 'homework'],
    ['What do I need for online lessons?', 'A laptop, tablet or phone with a recent Chrome, Safari, Edge or Firefox browser, a camera and headphones. Lessons run in our own classroom, so you do not need Teams or Zoom. We test it with you in the free trial.', 'online-setup'],
    ['Are online lessons recorded?', 'Only if you agree. Recordings are kept for the student and parent to watch back, are stored securely and are deleted after the period set in our privacy notice.', 'recording'],
    ['How do I pay?', 'One monthly invoice for the lessons in that month, paid by card or Direct Debit in the parent app. Brothers and sisters get a sibling discount.', 'pay'],
    ['How big are the groups?', 'In-centre groups are small, usually under ten. Online groups use breakout rooms, so everyone still works closely with the tutor. If your child needs more attention, 1-to-1 lessons are always an option.', 'groups'],
    ['How will I know if it is working?', 'After every lesson you get a short note: the topic, scores, quiz results and homework. Termly reports and parent calls show the bigger picture.', 'progress'],
    ['Which exam boards do you teach?', `We teach to your child's exam board, including ${B.examBoards.join(', ')}.`, 'boards'],
  ];
  route('/faq', () => `${pageHead('Parent FAQs', 'The questions parents ask us most.', { crumbs: [[null, 'Parent FAQs']] })}<section class="sec"><div class="wrap">${FAQS.map(([q, a, id]) => `<div id="${id}"></div>`).join('')}${accordion(FAQS.map(([q, a]) => ({ q, a: `<p style="margin:0">${a}</p>` })))}</div></section>${ctaBand('Still have a question?', 'Call us, send us a message from this page or book a free trial and ask in person.')}${keepExploring([['#/prices', 'Prices'], ['#/safeguarding', 'Safeguarding'], ['#/contact', 'Contact']])}`, { title: 'Parent FAQs' });
  document.addEventListener('tb:route', (e) => {
    if (e.detail.path === '/faq') { const h = location.hash.split('~')[1]; if (h) { const i = FAQS.findIndex((f) => f[2] === h); const q = $$('.acc-q')[i]; if (q) { q.click(); setTimeout(() => q.scrollIntoView({ block: 'center', behavior: 'smooth' }), 200); } } }
  });

  route('/contact', () => {
    const host = document.createElement('div');
    host.innerHTML = `${pageHead('Contact us', 'Call us, or send a message here. We reply the same working day.', { crumbs: [[null, 'Contact']] })}
    <section class="sec"><div class="wrap split2"><div><form class="form" id="cf" novalidate>${field({ name: 'name', label: 'Your name', req: true, attrs: 'autocomplete="name"' })}${field({ name: 'phone', label: 'Phone', type: 'tel', attrs: 'autocomplete="tel"' })}${field({ name: 'email', label: 'Email', type: 'email', req: true, full: true, attrs: 'autocomplete="email"' })}${field({ name: 'about', label: 'What is it about?', type: 'select', opts: ['Tuition for my child', 'Online lessons', 'Schools and community', 'Mentoring', 'Becoming a tutor', 'Shop or an order', 'Something else'], full: true })}${field({ name: 'message', label: 'Message', type: 'textarea', req: true, full: true })}${field({ name: 'reply', label: 'How should we reply?', type: 'select', opts: ['Email', 'Phone call', 'Text message', 'Either is fine'], full: true })}${honeypot()}<div class="full">${field({ name: 'consent', label: 'I agree to TutorBook using these details to reply. See the <a class="link" href="#/privacy">privacy notice</a>.', type: 'checkbox', req: true })}</div><div class="actions center"><button class="btn">${icon('send')}Send message</button></div></form><div id="cfOut"></div><div class="card wa-card" style="margin-top:28px"><h3 style="margin-top:0">Prefer WhatsApp?</h3><p class="muted" style="margin:0 0 6px">Pick a few options and we'll open WhatsApp with your message ready to send.</p><form class="form" id="waf">${field({ name: 'name', label: 'Your name', req: true, attrs: 'autocomplete="name"' })}${field({ name: 'who', label: 'Who is it for?', type: 'select', opts: ['My child', 'More than one child', 'Myself'] })}${field({ name: 'year', label: 'Year group', type: 'select', opts: ['Not sure', 'Reception to Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13', 'University or adult'] })}${field({ name: 'subject', label: 'Subject', type: 'select', opts: ['Maths', 'English', 'Science', 'Maths and English', '11+', 'More than one', 'Not sure yet'] })}${field({ name: 'after', label: 'What are you after?', type: 'select', opts: ['A free trial lesson', 'Prices', 'Regular weekly lessons', 'Exam or mock preparation', 'A consultation or assessment', 'Schools and community', 'Becoming a tutor', 'Something else'] })}${field({ name: 'mode', label: 'Online or centre?', type: 'select', opts: ['Either is fine', 'Online', 'At the centre'] })}${field({ name: 'when', label: 'Best time to reach you', type: 'select', opts: ['Any time', 'Weekday daytime', 'Weekday evening', 'Weekend'], full: true })}${field({ name: 'message', label: 'Anything else?', type: 'textarea', full: true })}<div class="actions center full"><button class="btn">${icon('whatsapp')}Open WhatsApp</button></div></form></div></div>
      <div class="card center"><h3>Talk to us</h3><p style="font-size:22px;font-weight:700;margin:0">${tel}</p><p class="muted">${esc(B.contact.address)}</p><h4>Opening hours</h4><table class="price-table" style="font-size:15px"><tbody>${B.hours.map((h) => `<tr><td>${h.day}</td><td class="nowrap">${h.open ? h.open + ' to ' + h.close : 'Closed'}</td></tr>`).join('')}</tbody></table><button class="btn btn-sm" data-callback style="margin-top:14px">${icon('phone')}Request a callback</button><div class="socials" style="margin-top:16px">${Object.entries(B.socials).filter(([, u]) => u).map(([k, u]) => `<a href="${u}" target="_blank" rel="noopener" style="background:var(--lilac);color:var(--purple)" aria-label="TutorBook on ${k}">${icon(k)}</a>`).join('')}</div></div></div></section>${keepExploring([['#/book', 'Book a free trial'], ['#/faq', 'Parent FAQs'], ['#/prices', 'Prices']])}`;
    host.addEventListener('submit', (e) => {
      if (e.target.id !== 'waf') return;
      e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f);
      const txt = [`Hi TutorBook, this is ${d.name}.`, `For: ${d.who}`, `Year group: ${d.year}`, `Subject: ${d.subject}`, `Looking for: ${d.after}`, `Online or centre: ${d.mode}`, `Best time to reach me: ${d.when}`, d.message ? `\n${d.message}` : ''].filter(Boolean).join('\n');
      window.open(waLink(txt), '_blank', 'noopener');
    });
    host.addEventListener('submit', async (e) => {
      if (e.target.id !== 'cf') return;
      e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f);
      const btn = $('button:not([type=button])', f); btn.disabled = true;
      try { await DB.call('enquiry', { kind: 'contact', ...d }); } catch (er) { btn.disabled = false; toast(er.message, 'err'); return; }
      const out = document.createElement('div'); out.className = 'out pop-in'; out.innerHTML = thanks(d.name, `We have your message about ${esc(String(d.about).toLowerCase())} and will reply by ${esc(String(d.reply).toLowerCase() === 'either is fine' ? 'email or phone' : String(d.reply).toLowerCase())} within one working day.`);
      f.replaceWith(out); out.scrollIntoView({ block: 'center', behavior: TB.RM.matches ? 'auto' : 'smooth' });
    });
    return host;
  }, { title: 'Contact' });

  /* ---------------- Become a tutor: full application form, saved as an 'applications' row ---------------- */
  const chipSet = (name, items, legend, req) => `<fieldset class="full chip-field" ${req ? 'data-need-one' : ''}><legend>${legend}${req ? '' : ' <span class="opt">(optional)</span>'}</legend><div class="chips chips-pick">${items.map((it) => { const [v, l] = Array.isArray(it) ? it : [it, it]; return `<label class="chip"><input type="checkbox" name="${name}" value="${esc(v)}">${esc(l)}</label>`; }).join('')}</div></fieldset>`;
  const honeypot = () => `<div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>`;
  const thanks = (name, body) => `<div style="display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;background:var(--ok);color:#fff;margin-bottom:12px">${icon('check')}</div><h3>Thank you${name ? ', ' + esc(String(name).split(' ')[0]) : ''}</h3><p style="margin:0">${body}</p>`;
  route('/careers', () => {
    const host = document.createElement('div');
    host.innerHTML = `${pageHead('Become a TutorBook tutor', 'We look for recent graduates and students at strong universities with top grades in their subject, who explain things clearly and care about the student in front of them.', { crumbs: [[null, 'Become a tutor']], ctas: `<a class="btn btn-sun" href="#/careers~apply">Apply now${icon('arrow')}</a>` })}
    <section class="sec"><div class="wrap narrow"><div class="photo wide" data-reveal="clip" style="margin-bottom:32px">${pic('tutor-whiteboard-fractions', 'A TutorBook tutor teaching at the whiteboard')}</div><div class="grid g3" style="margin-bottom:12px">${[['Flexible hours', 'Evenings and weekends, online or in centre.'], ['Training', 'Safeguarding, our lesson structure and the TutorBook classroom.'], ['Everything in one app', 'Your timetable, registers, pay and team chat in the staff app.']].map(([t, d]) => `<div class="card center"><h3>${t}</h3><p class="muted" style="margin:0">${d}</p></div>`).join('')}</div></div></section>
    <section class="sec sec-lilac" id="apply"><div class="wrap narrow"><div class="sec-head"><h2>Apply to tutor with us</h2><p class="lead">It takes about ten minutes. We read every application and reply within a week.</p></div>
      <form class="form app-form" id="apf" novalidate>
        <h3 class="full form-h">About you</h3>
        ${field({ name: 'name', label: 'Full name', req: true, attrs: 'autocomplete="name"' })}${field({ name: 'email', label: 'Email', type: 'email', req: true, attrs: 'autocomplete="email"' })}${field({ name: 'phone', label: 'Mobile', type: 'tel', req: true, attrs: 'autocomplete="tel"' })}${field({ name: 'postcode', label: 'Postcode or area', req: true, ph: 'For example LU1 or Luton', attrs: 'autocomplete="postal-code"' })}
        ${field({ name: 'rightToWork', label: 'Do you have the right to work in the UK?', type: 'select', req: true, opts: [['', 'Choose one'], 'Yes', 'Yes, on a student visa with limited hours', 'No'], full: true })}
        <h3 class="full form-h">Education</h3>
        ${field({ name: 'university', label: 'University', req: true })}${field({ name: 'course', label: 'Course', req: true })}
        ${field({ name: 'yearOfStudy', label: 'Year of study', type: 'select', req: true, opts: [['', 'Choose one'], 'First year', 'Second year', 'Third year', 'Fourth year or above', 'Postgraduate', 'Graduated'] })}${field({ name: 'gradYear', label: 'Graduation year', type: 'number', req: true, attrs: 'min="1980" max="2035" inputmode="numeric"' })}
        ${field({ name: 'grades', label: 'GCSE and A-level grades in the subjects you would teach', type: 'textarea', req: true, full: true, ph: 'For example GCSE Maths 9, A-level Maths A*, A-level Chemistry A' })}
        <h3 class="full form-h">What you could teach</h3>
        ${chipSet('subjects', ['Maths', 'English', 'Science', 'Biology', 'Chemistry', 'Physics'], 'Subjects', true)}
        ${chipSet('levels', ['11+', 'KS2', 'KS3', 'GCSE', 'A-level'], 'Levels', true)}
        <h3 class="full form-h">Experience</h3>
        ${field({ name: 'expYears', label: 'Tutoring or teaching experience', type: 'select', req: true, opts: [['', 'Choose one'], 'None yet', 'Less than a year', '1 to 2 years', '3 to 5 years', 'More than 5 years'], full: true })}
        ${field({ name: 'experience', label: 'Tell us about it', type: 'textarea', full: true, ph: 'Who you taught, what, and how it went. Volunteering and mentoring count.' })}
        ${field({ name: 'sen', label: 'Have you supported students with SEN?', type: 'select', opts: [['', 'Choose one'], 'Yes', 'No', 'A little'] })}${field({ name: 'senDetail', label: 'SEN experience', ph: 'For example dyslexia, ADHD, autism' })}
        ${field({ name: 'dbs', label: 'Enhanced DBS on the update service?', type: 'select', req: true, opts: [['', 'Choose one'], 'Yes', 'No', 'Not sure'], full: true, hint: 'If not, we can arrange one when we offer you a place.' })}
        <h3 class="full form-h">When and where</h3>
        ${chipSet('days', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => [d, d]), 'Days you could work', true)}
        ${chipSet('times', ['After school (3pm to 6pm)', 'Evenings (6pm to 9pm)', 'Weekend daytime'], 'Times', true)}
        <fieldset class="full chip-field"><legend>Where could you teach?</legend><div class="radio-cards">${[['online', 'Online', 'From home'], ['centre', 'In centre', 'At our centre'], ['both', 'Both', 'Either works']].map(([v, l, d], i) => `<label><input type="radio" name="where" value="${v}" ${i === 2 ? 'checked' : ''}><span>${l}</span><small>${d}</small></label>`).join('')}</div></fieldset>
        <h3 class="full form-h">Your CV and a few words</h3>
        <div class="field full"><label for="apCv">CV <span class="opt">(PDF or Word, up to 2 MB)</span></label><input id="apCv" class="sr" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"><label class="file-drop" for="apCv">${icon('upload')}<span id="apCvName">Choose a file</span></label><small>Optional, but it helps.</small></div>
        ${field({ name: 'why', label: 'Why tutoring, and why TutorBook?', type: 'textarea', req: true, full: true })}
        ${field({ name: 'heard', label: 'How did you hear about us?', type: 'select', opts: [['', 'Choose one'], 'Google', 'Instagram', 'TikTok', 'LinkedIn', 'University careers service', 'A friend or another tutor', 'Other'], full: true })}
        ${honeypot()}
        <div class="full">${field({ name: 'consent', label: 'I agree to TutorBook keeping this application for 12 months for recruitment. See the <a class="link" href="#/privacy">privacy notice</a>.', type: 'checkbox', req: true })}</div>
        <div class="actions center"><button class="btn btn-sun">${icon('send')}Send my application</button></div></form></div></section>${keepExploring([['#/about', 'Our story'], ['#/safeguarding', 'Safeguarding'], ['#/login', 'Staff log in']])}`;
    let cv = null;
    host.addEventListener('change', (e) => {
      if (e.target.id !== 'apCv') return; const f = e.target.files[0]; const nm = $('#apCvName', host);
      if (!f) { cv = null; nm.textContent = 'Choose a file'; return; }
      if (!/\.(pdf|docx?)$/i.test(f.name)) { toast('Please choose a PDF or Word file.', 'err'); e.target.value = ''; cv = null; nm.textContent = 'Choose a file'; return; }
      if (f.size > 2 * 1024 * 1024) { toast('That file is over 2 MB. Please save a smaller copy.', 'err'); e.target.value = ''; cv = null; nm.textContent = 'Choose a file'; return; }
      cv = f; nm.textContent = f.name + ' (' + Math.max(1, Math.round(f.size / 1024)) + ' KB)';
    });
    host.addEventListener('submit', async (e) => {
      if (e.target.id !== 'apf') return; e.preventDefault(); const f = e.target;
      const missing = $$('[data-need-one]', f).find((fs) => !$$('input:checked', fs).length);
      $$('[data-need-one]', f).forEach((fs) => fs.classList.toggle('bad', fs === missing));
      if (!f.checkValidity()) return f.reportValidity();
      if (missing) { toast('Please pick at least one: ' + $('legend', missing).textContent.replace(' (optional)', '').toLowerCase() + '.', 'err'); missing.scrollIntoView({ block: 'center', behavior: TB.RM.matches ? 'auto' : 'smooth' }); return; }
      const d = formData(f); ['subjects', 'levels', 'days', 'times'].forEach((k) => { d[k] = [].concat(d[k] || []); }); const btn = $('.actions .btn', f); btn.disabled = true; btn.innerHTML = icon('spinner') + 'Sending';
      try {
        if (cv) {
          const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('That file could not be read.')); r.readAsDataURL(cv); });
          if (DB.mode === 'live') d.cvFile = { name: cv.name, data };
          else { const up = await DB.call('upload', { name: cv.name, data }); d.cv = { name: cv.name, size: cv.size, type: cv.type, url: up.url }; }
        }
        await DB.call('apply', d);
      } catch (er) { btn.disabled = false; btn.innerHTML = icon('send') + 'Send my application'; toast(er.message, 'err'); return; }
      const out = document.createElement('div'); out.className = 'out pop-in'; out.innerHTML = thanks(d.name, `Your application is with our recruitment team. We reply to ${esc(d.email)} within a week.${cv ? ' We have your CV too.' : ''}`);
      f.replaceWith(out); out.scrollIntoView({ block: 'center', behavior: TB.RM.matches ? 'auto' : 'smooth' });
    });
    return host;
  }, { title: 'Become a tutor' });

  route('/refer', () => {
    const host = document.createElement('div');
    host.innerHTML = `${pageHead('Refer a friend and gift vouchers', 'Share TutorBook with a family you know, or give tuition as a gift.', { crumbs: [[null, 'Refer a friend']] })}
    <section class="sec"><div class="wrap split2"><div class="center"><h2>Refer a friend</h2><p class="lead">When a family you refer starts lessons, you both get ${money(B.money.referralCredit)} off your next invoice.</p><ol style="text-align:center;list-style-position:inside;padding:0;display:grid;gap:8px"><li>Find your code in the parent app, under Refer a friend.</li><li>Your friend enters it when they book a free trial.</li><li>The credit appears on both accounts after their first paid month.</li></ol><a class="btn" href="#/login">Get my referral code</a>
        <div class="card" style="margin-top:26px;text-align:left"><h3 class="center">Or tell us about them</h3><p class="small muted center">Only fill this in if your friend has said we can get in touch.</p><form class="form" data-enquiry="referral" novalidate>${field({ name: 'name', label: 'Your name', req: true })}${field({ name: 'email', label: 'Your email', type: 'email', req: true })}${field({ name: 'friendName', label: "Friend's name", req: true })}${field({ name: 'friendPhone', label: "Friend's phone or email", req: true })}${field({ name: 'message', label: 'Anything we should know?', type: 'textarea', full: true, ph: 'For example Year 9, needs help with Maths' })}${honeypot()}<div class="full">${field({ name: 'consent', label: 'My friend has agreed that TutorBook can contact them.', type: 'checkbox', req: true })}</div><div class="actions center"><button class="btn">${icon('send')}Send referral</button></div></form></div></div>
      <div class="card center"><span class="badge-ic" style="width:64px;height:64px;margin:0 auto 10px">${icon('gift')}</span><h3>Buy a gift voucher</h3><p class="muted">Vouchers from ${money(2500)} can be spent on lessons, assessments and anything in the shop. You pay on this site and the code is emailed straight away.</p><a class="btn btn-sun" href="#/shop/c/vouchers">${icon('gift')}Choose a gift voucher</a></div></div></section>${keepExploring([['#/resources', 'Resources'], ['#/prices', 'Prices'], ['#/book', 'Book a free trial']])}`;
    return host;
  }, { title: 'Refer a friend and gift vouchers' });

  route('/privacy', () => `${pageHead('Privacy notice', 'How TutorBook uses personal information.', { crumbs: [[null, 'Privacy']] })}<section class="sec"><div class="wrap narrow"><p class="lead">TutorBook is the controller of the personal information you give us. We only use it to run lessons, keep children safe, bill for lessons and, if you agree, send updates.</p><div class="scroll-x"><table class="price-table"><thead><tr><th>What</th><th>Why</th><th>Lawful basis</th><th>Kept for</th></tr></thead><tbody>${[['Contact and booking details', 'To arrange lessons', 'Contract', 'While a customer, then 2 years'], ['Progress, homework and attendance', 'To teach and report progress', 'Legitimate interests', 'While a customer, then 1 year'], ['Lesson recordings', 'For students to watch back', 'Consent', '90 days'], ['Safeguarding records', 'To keep children safe', 'Legal obligation', 'As required by law'], ['Payment records', 'Accounts and tax', 'Legal obligation', '6 years'], ['Marketing email', 'Term updates and offers', 'Consent', 'Until you unsubscribe']].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p style="margin-top:20px">You can ask for a copy of your data, ask us to correct or delete it, or withdraw consent at any time in the parent app or with the form below. You can also complain to the ICO.</p>
    <div class="card" id="data-request" style="margin-top:28px"><h2 class="center" style="font-size:clamp(24px,3vw,32px)">Ask about your data</h2><p class="muted center">Families with an account can also do this in the parent app, under Family and consents.</p><form class="form" data-enquiry="gdpr" novalidate>${field({ name: 'name', label: 'Your name', req: true })}${field({ name: 'email', label: 'Email we have for you', type: 'email', req: true })}${field({ name: 'request', label: 'What would you like?', type: 'select', req: true, opts: ['A copy of my data', 'Correct something we hold', 'Delete my data', 'Stop marketing emails', 'Something else'], full: true })}${field({ name: 'message', label: 'Details', type: 'textarea', full: true })}${honeypot()}<div class="actions center"><button class="btn">${icon('send')}Send request</button></div></form></div></div></section>`, { title: 'Privacy notice' });
  route('/safeguarding', () => `${pageHead('Safeguarding', 'Keeping children safe comes before everything else we do.', { crumbs: [[null, 'Safeguarding']] })}<section class="sec"><div class="wrap narrow"><ul class="plain" style="display:grid;gap:16px">${['Every tutor holds an enhanced DBS check, recorded in our staff system with reminders before it needs renewing.', 'We have a designated safeguarding lead. Their name and contact are in the parent app.', 'Online lessons run only in the TutorBook classroom, never on personal accounts. Tutors cannot message students privately outside the platform.', 'Recordings happen only with parental consent and are stored securely.', 'Children are collected only by adults on the approved list, checked by staff.', 'Staff log concerns in a private, restricted safeguarding log that only the safeguarding lead and owner can see.'].map((t) => `<li class="card">${icon('shield')}<p style="margin:8px 0 0">${t}</p></li>`).join('')}</ul></div></section>`, { title: 'Safeguarding' });

  route('/404', () => `${pageHead('That page is not here', 'It may have moved. Try one of these instead.')}${keepExploring([['#/', 'Home'], ['#/book', 'Book a free trial'], ['#/contact', 'Contact']])}`, { title: 'Not found' });

  /* ---------------- Generic enquiry forms + callback + "Message us" ---------------- */
  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('form[data-enquiry]'); if (!f) return;
    e.preventDefault(); if (!f.checkValidity()) { f.reportValidity(); return; }
    const d = formData(f); let kind = f.dataset.enquiry;
    if (kind === 'gdpr') kind = /delete/i.test(d.request || '') ? 'gdpr-erasure' : 'gdpr-access';
    const btn = $('.actions .btn', f); if (btn) btn.disabled = true;
    try { await DB.call('enquiry', { kind, page: (TB.current && TB.current.path) || '', ...d }); } catch (er) { if (btn) btn.disabled = false; toast(er.message, 'err'); return; }
    const out = document.createElement('div'); out.className = 'out pop-in';
    out.innerHTML = thanks(d.name, kind === 'referral' ? `We will get in touch with ${esc(d.friendName || 'your friend')} and let you know if they join.` : kind.startsWith('gdpr') ? 'We have your request and will reply within one month, as UK GDPR requires.' : 'We have your details and will be in touch within one working day.');
    f.replaceWith(out);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-callback]')) return;
    const m = modal({ title: 'Request a callback', body: `<p class="muted">Leave a number and a good time. We will call you back.</p><form class="form">${field({ name: 'name', label: 'Your name', req: true })}${field({ name: 'phone', label: 'Phone', type: 'tel', req: true })}${field({ name: 'when', label: 'Best time', type: 'select', opts: ['As soon as possible', 'Weekday daytime', 'Weekday evening', 'Weekend'], full: true })}${field({ name: 'about', label: 'About', type: 'select', opts: ['Tuition', 'Online lessons', 'Mentoring', 'Schools', 'Other'], full: true })}${honeypot()}<div class="actions center"><button class="btn">Call me back</button></div></form>` });
    m.body.addEventListener('submit', async (ev) => { ev.preventDefault(); const f = ev.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f); try { await DB.call('enquiry', { kind: 'callback', ...d }); } catch (er) { toast(er.message, 'err'); return; } m.body.innerHTML = `<div class="out pop-in">${thanks(d.name, `We will call ${esc(d.phone)} (${esc(d.when.toLowerCase())}).`)}</div>`; });
  });
  /* One "Message us" form for every place that used to open WhatsApp or an email app. Saves to the forms inbox. */
  function messageUs({ topic = '', message = '' } = {}) {
    const u = DB.me();
    const topics = ['Tuition', 'Free trial', 'Online lessons', 'Prices and billing', 'Shop or an order', 'Booking', 'Schools and community', 'Mentoring', 'Becoming a tutor', 'Something else'];
    const t = topics.find((x) => x.toLowerCase() === String(topic).toLowerCase()) || (topic ? 'Something else' : 'Tuition');
    const m = modal({ title: 'Send us a message', cls: 'msg-modal', body: `<p class="muted" style="margin-top:0">We reply the same working day. For anything urgent, call ${tel}.</p><form class="form" novalidate>${field({ name: 'name', label: 'Your name', req: true, value: u ? u.name : '', attrs: 'autocomplete="name"' })}${field({ name: 'phone', label: 'Phone', type: 'tel', value: '', attrs: 'autocomplete="tel"' })}${field({ name: 'email', label: 'Email', type: 'email', value: u ? u.email : '', full: true, attrs: 'autocomplete="email"', hint: 'Give us an email or a phone number so we can reply.' })}${field({ name: 'topic', label: 'Topic', type: 'select', opts: topics, value: t, full: true })}${field({ name: 'message', label: 'Message', type: 'textarea', req: true, full: true, value: message })}${honeypot()}<div class="actions center"><button class="btn">${icon('send')}Send message</button></div></form>` });
    m.body.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const f = ev.target; if (!f.checkValidity()) return f.reportValidity();
      const d = formData(f); if (!d.email && !d.phone) { toast('Please give an email or a phone number so we can reply.', 'err'); $('[name=email]', f).focus(); return; }
      const b = $('.actions .btn', f); b.disabled = true;
      try { await DB.call('enquiry', { kind: 'message', page: (TB.current && TB.current.path) || '', ...d }); } catch (er) { b.disabled = false; toast(er.message, 'err'); return; }
      m.body.innerHTML = `<div class="out pop-in" style="margin:0">${thanks(d.name, `Your message is with the team. We will reply ${d.email ? 'to ' + esc(d.email) : 'on ' + esc(d.phone)} within one working day.`)}</div>`;
    });
    return m;
  }
  TB.messageUs = messageUs;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-msg]'); if (!b) return;
    e.preventDefault(); messageUs({ topic: b.dataset.msg || '', message: b.dataset.msgText || '' });
  });

  document.addEventListener('tb:route', () => setTimeout(() => wireCarousels(), 50));
  /* ---------------- Rotating hero word + hero globe ---------------- */
  document.addEventListener('tb:route', (e) => {
    if (e.detail.path !== '/') return;
    const rot = $('#rot'); if (rot) { let i = 0; const sp = $$('span', rot); const iv = setInterval(() => { if (!rot.isConnected) return clearInterval(iv); sp[i].classList.remove('on'); sp[i].classList.add('off'); const prev = sp[i]; setTimeout(() => prev.classList.remove('off'), 700); i = (i + 1) % sp.length; sp[i].classList.add('on'); }, 2600); }
    const v = $('#heroVid'), vb = $('#heroVidBtn');
    if (v && vb) {
      // No pause button: the video just plays. A play button only appears if the phone or browser stops it from playing (Low Power Mode, data saver, reduced motion).
      try { localStorage.removeItem('tb.heroVid'); } catch (err) {}
      vb.hidden = true; vb.innerHTML = icon('play'); vb.setAttribute('aria-label', 'Play background video');
      const blocked = () => { if (v.paused && !v.ended) vb.hidden = false; };
      v.addEventListener('playing', () => { v.parentElement.classList.add('on'); vb.hidden = true; });
      v.addEventListener('loadeddata', () => v.parentElement.classList.add('on'));
      v.addEventListener('error', () => vb.hidden = true, true);
      if (TB.RM.matches) blocked(); else { const pr = v.play(); if (pr && pr.catch) pr.catch(blocked); setTimeout(blocked, 2500); }
      vb.addEventListener('click', () => { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); });
    }
  });

  window.Site = { shell, messageUs, pageHead, keepExploring, IMG, pic, levelOf, YEARS, SUBJECTS, mathsQ, BANK, shuffle };
})();

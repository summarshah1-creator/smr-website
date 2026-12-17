/* Nasons sign in / sign up (demo only: nothing leaves the phone; the account is kept in localStorage).
   NasonsAuth.open({ mode: 'retail' | 'trade', start: 'in' | 'up', onDone(user), onGuest(), onApply(), img: 'path/to/google_g.svg' })
   Four ways: Google, Apple, a normal account (email + password) and Continue as guest (retail) / Apply for a trade account (trade).
   States sign in / create account / forgot password swap with a height + crossfade animation. */
(function () {
  var KEY = 'nasons-accounts';
  var css = '' +
    '.na-scrim{position:fixed;inset:0;z-index:2147480000;background:rgba(10,24,14,.45);opacity:0;transition:opacity .28s ease}' +
    '.na-scrim.on{opacity:1}' +
    '.na-sheet{position:fixed;left:0;right:0;bottom:0;z-index:2147480001;background:#fff;color:#14201a;border-radius:22px 22px 0 0;padding:10px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -20px 60px rgba(0,0,0,.18);transform:translateY(105%);transition:transform .38s cubic-bezier(.2,.8,.2,1);max-height:92vh;overflow:auto;font-family:inherit}' +
    '.na-sheet.on{transform:none}' +
    '@media (min-width:760px){.na-sheet{left:50%;right:auto;bottom:auto;top:50%;width:440px;border-radius:22px;transform:translate(-50%,-46%) scale(.97);opacity:0;transition:transform .32s cubic-bezier(.2,.8,.2,1),opacity .24s ease}.na-sheet.on{transform:translate(-50%,-50%);opacity:1}}' +
    '.na-grab{width:42px;height:5px;border-radius:3px;background:#d9d3c7;margin:0 auto 12px}' +
    '.na-x{position:absolute;top:10px;right:12px;width:40px;height:40px;border:0;background:none;font-size:26px;line-height:1;color:#6b6b6b;cursor:pointer;border-radius:50%}' +
    '.na-h{font-family:"BS","Big Shoulders Display",system-ui,sans-serif;font-weight:900;text-transform:uppercase;font-size:30px;line-height:1;margin:6px 0 4px;letter-spacing:.01em}' +
    '.na-sub{margin:0 0 14px;color:#5b5b5b;font-size:14.5px}' +
    '.na-body{overflow:hidden;transition:height .3s cubic-bezier(.2,.8,.2,1)}' +
    '.na-pane{transition:opacity .22s ease,transform .26s cubic-bezier(.2,.8,.2,1)}' +
    '.na-pane.out{opacity:0;transform:translateX(-14px)}.na-pane.in0{opacity:0;transform:translateX(14px)}' +
    '.na-b{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:50px;border-radius:14px;font:inherit;font-weight:800;font-size:15.5px;cursor:pointer;border:1.5px solid #d9d3c7;background:#fff;color:#1d1d1d;margin-top:8px;transition:transform .12s ease,background .2s,box-shadow .2s}' +
    '.na-b:active{transform:scale(.98)}.na-b.blk{background:#000;color:#fff;border-color:#000}.na-b.pri{background:#0B3F1C;color:#F2EDE3;border-color:#0B3F1C}.na-b.ghost{background:transparent;border-color:transparent;color:#0B3F1C;text-decoration:underline;text-underline-offset:3px;min-height:44px}' +
    '.na-b[disabled]{opacity:.55;cursor:default}' +
    '.na-or{display:flex;align-items:center;gap:10px;color:#8a8a8a;font-size:12.5px;margin:14px 0 4px;text-transform:uppercase;letter-spacing:.08em}.na-or:before,.na-or:after{content:"";flex:1;height:1px;background:#e7e2d8}' +
    '.na-f{display:block;margin-top:10px}.na-f>span{display:block;font-size:13px;font-weight:700;margin-bottom:5px}' +
    '.na-i{width:100%;min-height:48px;border-radius:12px;border:1.5px solid #d9d3c7;padding:0 14px;font:inherit;font-size:16px;background:#fff;color:#14201a;transition:border-color .2s,box-shadow .2s}' +
    '.na-i:focus{outline:0;border-color:#0B3F1C;box-shadow:0 0 0 3px rgba(11,63,28,.15)}' +
    '.na-f.bad .na-i{border-color:#c0392b}.na-err{color:#b03020;font-size:12.5px;max-height:0;overflow:hidden;opacity:0;transition:max-height .22s ease,opacity .2s ease,margin .2s}' +
    '.na-f.bad .na-err{max-height:40px;opacity:1;margin-top:4px}' +
    '.na-pw{position:relative}.na-pw .na-i{padding-right:70px}.na-show{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:none;font:inherit;font-weight:700;font-size:13px;color:#0B3F1C;min-height:40px;padding:0 10px;cursor:pointer}' +
    '.na-row{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:13.5px}' +
    '.na-link{border:0;background:none;font:inherit;font-weight:700;color:#0B3F1C;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:6px 0;min-height:36px}' +
    '.na-seg{display:flex;position:relative;background:#f1ede4;border-radius:12px;padding:4px;margin:6px 0 4px}.na-seg button{flex:1;position:relative;z-index:1;border:0;background:none;font:inherit;font-weight:800;font-size:14px;min-height:40px;border-radius:9px;cursor:pointer;color:#5b5b5b;transition:color .25s}' +
    '.na-seg button.on{color:#0B3F1C}.na-seg i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:9px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.08);transition:transform .3s cubic-bezier(.2,.8,.2,1)}.na-seg.up i{transform:translateX(100%)}' +
    '.na-fine{font-size:12px;color:#8a8a8a;text-align:center;margin:14px 0 0}' +
    '.na-ok{text-align:center;padding:16px 0 4px}.na-ok svg{width:64px;height:64px}.na-ok b{display:block;font-size:18px;margin-top:8px}' +
    '.na-ok circle{stroke-dasharray:300;stroke-dashoffset:300;animation:na-d .6s ease forwards}.na-ok path{stroke-dasharray:80;stroke-dashoffset:80;animation:na-d .4s .45s ease forwards}@keyframes na-d{to{stroke-dashoffset:0}}' +
    '@media (prefers-reduced-motion:reduce){.na-scrim,.na-sheet,.na-body,.na-pane,.na-seg i{transition:none!important}.na-ok circle,.na-ok path{animation:none;stroke-dashoffset:0}}' +
    'body.rm .na-scrim,body.rm .na-sheet,body.rm .na-body,body.rm .na-pane,body.rm .na-seg i{transition:none!important}';
  function el(tag, attrs, kids) {
    var e = document.createElement(tag); attrs = attrs || {};
    for (var k in attrs) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var APPLE = '<svg width="17" height="20" viewBox="0 0 16 19" fill="currentColor" aria-hidden="true"><path d="M13.3 10.1c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8C3.4 4.6 1.9 5.6 1 7.1c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.5 1.3-.1 1.8-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.2-1.2 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.3zM10.8 3c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z"/></svg>';
  var MAIL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
  /* Translations: shared/i18n/auth/<lang>.json (English text → translation), picked by <html lang>. Loaded once, cached. */
  var AT = {}, base = (document.currentScript && document.currentScript.src || '').replace(/auth\/auth\.js.*$/, '');
  function lang() { var l = (document.documentElement.getAttribute('lang') || 'en'); return l === 'fa-AF' ? 'fa' : l; }
  function loadT(cb) { var l = lang(); if (l === 'en' || AT[l]) return cb(); fetch(base + 'i18n/auth/' + l + '.json').then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { AT[l] = j; cb(); }, function () { AT[l] = {}; cb(); }); }
  function t(s, v) { var d = AT[lang()] || {}; var r = d[s] || s; if (v) for (var k in v) r = r.split('{' + k + '}').join(v[k]); return r; }
  function accounts() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function saveAcc(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
  var phoneOk = function (v) { return /^(\+44\s?7\d{3}|\(?07\d{3}\)?)\s?\d{3}\s?\d{3}$/.test(v.replace(/\s+/g, ' ').trim()) || v.replace(/\D/g, '').length >= 10; };

  function open(o) {
    o = o || {};
    if (!document.getElementById('na-css')) document.head.appendChild(el('style', { id: 'na-css', text: css }));
    var prev = document.activeElement;
    var scrim = el('div', { class: 'na-scrim' }), sheet = el('div', { class: 'na-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'na-h' });
    var title = el('div', { class: 'na-h', id: 'na-h' }), sub = el('p', { class: 'na-sub' }), body = el('div', { class: 'na-body' });
    sheet.appendChild(el('div', { class: 'na-grab', 'aria-hidden': 'true' }));
    sheet.appendChild(el('button', { class: 'na-x', type: 'button', 'aria-label': t('Close'), text: '×', onclick: close }));
    sheet.appendChild(title); sheet.appendChild(sub); sheet.appendChild(body);
    document.body.appendChild(scrim); document.body.appendChild(sheet);
    requestAnimationFrame(function () { requestAnimationFrame(function () { scrim.classList.add('on'); sheet.classList.add('on'); }); });
    scrim.addEventListener('click', close);
    document.addEventListener('keydown', esc);
    function esc(e) { if (e.key === 'Escape') close(); }
    function close() {
      document.removeEventListener('keydown', esc);
      scrim.classList.remove('on'); sheet.classList.remove('on');
      setTimeout(function () { scrim.remove(); sheet.remove(); if (prev && prev.focus) prev.focus(); }, 400);
    }
    function finish(user) {
      try { localStorage.setItem('nasons-user', JSON.stringify(user)); } catch (e) {}
      swap(function () {
        title.textContent = t('You’re in'); sub.textContent = '';
        return el('div', { class: 'na-ok' }, [el('span', { html: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#14592A" stroke-width="6"/><path d="M30 52l14 14 27-30" fill="none" stroke="#14592A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>' }), el('b', { text: t('Welcome, {n}!', { n: user.name || t('friend') }) }), el('p', { class: 'na-fine', text: t('Demo account: kept on this phone only.') })]);
      });
      setTimeout(function () { close(); if (o.onDone) o.onDone(user); }, 900);
    }
    function field(label, attrs, errTxt) {
      var input = el('input', Object.assign({ class: 'na-i' }, attrs));
      var f = el('label', { class: 'na-f' }, [el('span', { text: t(label) }), input, el('div', { class: 'na-err', role: 'alert', text: errTxt ? t(errTxt) : '' })]);
      input.addEventListener('input', function () { f.classList.remove('bad'); });
      f.input = input; f.err = f.lastChild; return f;
    }
    function pwField(label, attrs) {
      var f = field(label, Object.assign({ type: 'password' }, attrs), t('At least 8 characters.'));
      var wrap = el('div', { class: 'na-pw' }); f.insertBefore(wrap, f.input); wrap.appendChild(f.input);
      var b = el('button', { type: 'button', class: 'na-show', text: t('Show'), 'aria-label': t('Show password'), 'aria-pressed': 'false' });
      b.addEventListener('click', function (e) { e.preventDefault(); var s = f.input.type === 'password'; f.input.type = s ? 'text' : 'password'; b.textContent = s ? t('Hide') : t('Show'); b.setAttribute('aria-pressed', s); f.input.focus(); });
      wrap.appendChild(b); return f;
    }
    function bad(f, msg) { if (msg) f.err.textContent = t(msg); f.classList.add('bad'); return false; }
    var current = null; sheet.setAttribute('data-auth', 'start');
    function swap(build) {
      var start = body.offsetHeight, pane = el('div', { class: 'na-pane' }); pane.appendChild(build());
      if (!current) { body.appendChild(pane); current = pane; return; }
      var old = current; old.classList.add('out');
      setTimeout(function () {
        old.remove(); pane.classList.add('in0'); body.appendChild(pane); current = pane;
        var end = body.scrollHeight; body.style.height = start + 'px'; void body.offsetHeight; body.style.height = end + 'px';
        requestAnimationFrame(function () { pane.classList.remove('in0'); });
        setTimeout(function () { body.style.height = ''; }, 320);
        var first = pane.querySelector('input'); if (first && matchMedia('(min-width:760px)').matches) first.focus();
      }, 170);
    }
    function provider(kind) {
      return el('button', { type: 'button', class: 'na-b' + (kind === 'apple' ? ' blk' : ''), html: (kind === 'apple' ? APPLE : '<img src="' + (o.img || 'img/google_g.svg') + '" alt="" width="20" height="20">') + '<span>' + ((o.labels || {})[kind] || (kind === 'apple' ? t('Continue with Apple') : t('Continue with Google'))) + '</span>', onclick: function () {
        finish({ name: kind === 'apple' ? 'Aisha' : 'Bilal', email: kind === 'apple' ? 'aisha@icloud.com' : 'bilal@gmail.com', via: kind });
      } });
    }
    function start() {
      sheet.setAttribute('data-auth', 'start');
      title.textContent = (o.labels || {}).title || (o.mode === 'trade' ? t('Sign in to Nasons Trade') : t('Sign in or join'));
      sub.textContent = (o.labels || {}).lede || (o.mode === 'trade' ? t('Order, reorder and see your account in one place.') : t('Save your usual, track orders and earn stamps.'));
      return el('div', null, [provider('google'), provider('apple'),
        el('button', { type: 'button', class: 'na-b pri', html: MAIL + '<span>' + ((o.labels || {}).email || t('Continue with email')) + '</span>', onclick: function () { swap(function () { return form(o.start === 'up' ? 'up' : 'in'); }); } }),
        el('div', { class: 'na-or', text: t('or') }),
        o.mode === 'trade'
          ? el('button', { type: 'button', class: 'na-b', text: t('Apply for a trade account'), onclick: function () { close(); if (o.onApply) setTimeout(o.onApply, 380); } })
          : el('button', { type: 'button', class: 'na-b ghost', text: (o.labels || {}).guest || t('Continue as guest'), onclick: function () { close(); if (o.onGuest) o.onGuest(); } }),
        el('p', { class: 'na-fine', text: t('Demo: nothing is sent anywhere. Real sign-in connects when the site goes live.') })]);
    }
    function form(state) {
      sheet.setAttribute('data-auth', state);
      title.textContent = state === 'up' ? t('Create your account') : t('Welcome back');
      sub.textContent = state === 'up' ? t('Takes a minute. We only use your number for order updates.') : t('Sign in with your email and password.');
      var seg = el('div', { class: 'na-seg' + (state === 'up' ? ' up' : ''), role: 'tablist' }, [el('i'), el('button', { type: 'button', role: 'tab', 'aria-selected': state === 'in', class: state === 'in' ? 'on' : '', text: t('Sign in'), onclick: function () { if (state !== 'in') swap(function () { return form('in'); }); } }), el('button', { type: 'button', role: 'tab', 'aria-selected': state === 'up', class: state === 'up' ? 'on' : '', text: t('Create account'), onclick: function () { if (state !== 'up') swap(function () { return form('up'); }); } })]);
      var nm = field(o.mode === 'trade' ? 'Your name' : 'First name', { autocomplete: 'given-name' }, 'Please add your name.');
      var ph = field('Mobile number', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '07…' }, 'Please check the number, e.g. 07481 770435.');
      var em = field('Email', { type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'you@example.com' }, 'Please enter a valid email.');
      var pw = pwField('Password', { autocomplete: state === 'up' ? 'new-password' : 'current-password' });
      var go = el('button', { type: 'submit', class: 'na-b pri', text: state === 'up' ? t('Create account') : t('Sign in') });
      var f = el('form', { novalidate: '' }, [seg].concat(state === 'up' ? [nm, ph] : []).concat([em, pw,
        state === 'in' ? el('div', { class: 'na-row' }, [el('span'), el('button', { type: 'button', class: 'na-link', text: t('Forgot password?'), onclick: function () { swap(forgot); } })]) : null, go,
        el('button', { type: 'button', class: 'na-link', style: 'display:block;margin:10px auto 0', text: '← ' + t('Other ways to sign in'), onclick: function () { swap(start); } })]).filter(Boolean));
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var ok = true, A = accounts(), mail = em.input.value.trim().toLowerCase();
        if (state === 'up' && !nm.input.value.trim()) ok = bad(nm);
        if (state === 'up' && !phoneOk(ph.input.value)) ok = bad(ph) && ok;
        if (!emailOk(mail)) ok = bad(em) && ok;
        if (pw.input.value.length < 8) ok = bad(pw, 'At least 8 characters.') && ok;
        if (ok && state === 'up' && A[mail]) ok = bad(em, 'There’s already an account with this email. Sign in instead?');
        if (ok && state === 'in' && A[mail] && A[mail].pw !== pw.input.value) ok = bad(pw, 'That password doesn’t match. Try again or reset it.');
        if (!ok) { var b = f.querySelector('.na-f.bad .na-i'); if (b) b.focus(); return; }
        go.disabled = true; go.textContent = state === 'up' ? t('Creating…') : t('Signing in…');
        setTimeout(function () {
          var user;
          if (state === 'up') { A[mail] = { pw: pw.input.value, name: nm.input.value.trim(), phone: ph.input.value.trim() }; saveAcc(A); user = { name: A[mail].name, email: mail, phone: A[mail].phone, via: 'email' }; }
          else { user = A[mail] ? { name: A[mail].name, email: mail, phone: A[mail].phone, via: 'email' } : { name: mail.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }), email: mail, via: 'email' }; }
          finish(user);
        }, 550);
      });
      return f;
    }
    function forgot() {
      sheet.setAttribute('data-auth', 'forgot');
      title.textContent = t('Reset your password'); sub.textContent = t('We’ll send a reset link to your email.');
      var em = field('Email', { type: 'email', inputmode: 'email', autocomplete: 'email' }, 'Please enter a valid email.');
      var msg = el('p', { class: 'na-fine', style: 'text-align:left;color:#14592A;font-weight:700;margin-top:10px', role: 'status' });
      var go = el('button', { type: 'submit', class: 'na-b pri', text: t('Send reset link') });
      var f = el('form', { novalidate: '' }, [em, go, msg, el('button', { type: 'button', class: 'na-link', style: 'display:block;margin:10px auto 0', text: '← ' + t('Back to sign in'), onclick: function () { swap(function () { return form('in'); }); } })]);
      f.addEventListener('submit', function (e) { e.preventDefault(); if (!emailOk(em.input.value.trim())) { bad(em); em.input.focus(); return; } go.disabled = true; msg.textContent = '✓ ' + t('Demo: a reset link would go to {e}.', { e: em.input.value.trim() }); setTimeout(function () { go.disabled = false; }, 1500); });
      return f;
    }
    loadT(function () { swap(o.start === 'in' || o.start === 'up' ? function () { return form(o.start); } : start); });
    return { close: close };
  }
  window.NasonsAuth = { open: open, user: function () { try { return JSON.parse(localStorage.getItem('nasons-user') || 'null'); } catch (e) { return null; } } };
})();

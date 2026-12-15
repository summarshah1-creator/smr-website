/* SnW Staff: shop tablet, staff phone and owner screens. One app, plain JS. */
(function () {
'use strict';
var W = window, D = document, BOOT = W.SW_BOOT || {};
var S = { dev: null, admin: !!BOOT.admin, me: null, tix: null, staff: null, off: 0, cats: {}, mod: {}, now: null, items: null, view: null, stack: [], alarmK: null, audioOk: false, set: {} };
var $ = function (s, r) { return (r || D).querySelector(s); };
var $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function now() { return Math.floor(Date.now() / 1000) + S.off; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function tm(t) { var d = new Date(t * 1000); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function dt(t) { var d = new Date(t * 1000); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; }
function dday(s) { var p = s.split('-'); return dt(new Date(+p[0], p[1] - 1, +p[2], 12).getTime() / 1000); }
function hm(m) { m = Math.max(0, Math.round(m)); return Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm'; }
function money(v) { return '£' + (Math.round((+v || 0) * 100) / 100).toFixed(2); }
function lsget(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function lsset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
W.SWU = { esc: esc, tm: tm, dt: dt, dday: dday, hm: hm, money: money, $: $, $$: $$ };

/* ---------- API ---------- */
function api(a, body, q) {
  var h = { 'Content-Type': 'application/json' };
  var tok = lsget('sw_dev', ''); if (tok) h['X-SW-Dev'] = tok;
  if (S.tix) h['X-SW-Staff'] = S.tix;
  return fetch('/snwstaff/api.php?a=' + a + (q ? '&' + q : ''), { method: body ? 'POST' : 'GET', headers: h, credentials: 'same-origin', body: body ? JSON.stringify(body) : undefined })
    .then(function (r) { return r.json().catch(function () { return { error: 'Server problem (' + r.status + ')' }; }).then(function (j) { if (r.status === 401 && S.tix && !S.admin) { endStaff(true); } if (j && j.error) { var e = new Error(j.error); e.j = j; throw e; } return j; }); });
}
W.SWAPI = api;

/* ---------- UI bits ---------- */
var toastT;
function toast(msg, bad) { var t = $('#toast'); t.textContent = msg; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(function () { t.className = bad ? 'bad' : ''; }, 3200); if (bad) buzz([60, 40, 60]); }
function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
W.SWtoast = toast;
function err(e) { toast(e && e.message ? e.message : 'Something went wrong. Try again.', true); }

/* Sheets: slide up, spring. Returns {el, close}. */
function sheet(html, opt) {
  opt = opt || {};
  var host = $('#sheets'), sc = D.createElement('div'), sh = D.createElement('div');
  sc.className = 'scrim'; sh.className = 'sheet'; sh.innerHTML = (opt.noX ? '' : '<button class="x" data-x>×</button>') + html;
  host.appendChild(sc); host.appendChild(sh);
  requestAnimationFrame(function () { requestAnimationFrame(function () { sc.classList.add('on'); sh.classList.add('on'); }); });
  var done = false;
  function close(v) { if (done) return; done = true; sc.classList.remove('on'); sh.classList.remove('on'); setTimeout(function () { sc.remove(); sh.remove(); }, 450); if (opt.onClose) opt.onClose(v); }
  if (!opt.sticky) sc.onclick = function () { close(); };
  sh.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) close(); });
  return { el: sh, close: close };
}
W.SWsheet = sheet;
function confirmSheet(title, sub, yes, danger) {
  return new Promise(function (res) {
    var s = sheet('<h2>' + esc(title) + '</h2><p class="sub">' + esc(sub || '') + '</p><div class="btns"><button class="btn" data-n>Cancel</button><button class="btn ' + (danger ? 'r' : 'y') + '" data-y>' + esc(yes || 'Yes') + '</button></div>', { onClose: function (v) { res(!!v); } });
    $('[data-y]', s.el).onclick = function () { s.close(true); }; $('[data-n]', s.el).onclick = function () { s.close(false); };
  });
}
W.SWconfirm = confirmSheet;
function lightbox(src) { var d = D.createElement('div'); d.className = 'lb'; d.innerHTML = '<img src="' + esc(src) + '">'; d.onclick = function () { d.remove(); }; D.body.appendChild(d); }
W.SWlight = lightbox;
D.addEventListener('click', function (e) { var t = e.target.closest('[data-zoom]'); if (t) lightbox(t.getAttribute('data-zoom')); });

/* Success tick, animated. */
function success(title, sub, bad) {
  var s = sheet('<div class="done-big' + (bad ? ' bad' : '') + '"><svg viewBox="0 0 130 130"><circle cx="65" cy="65" r="58"/>' + (bad ? '<path d="M45 45l40 40M85 45l-40 40"/>' : '<path d="M40 67l17 17 34-36"/>') + '</svg><h2>' + esc(title) + '</h2><p>' + esc(sub || '') + '</p></div>', { noX: true });
  beep(bad ? 'bad' : 'ok'); buzz(bad ? [80, 60, 80] : 40);
  setTimeout(function () { s.close(); }, bad ? 3600 : 2400);
  return s;
}
W.SWsuccess = success;

/* First-use hint: one line, once per feature. */
function hint(key, text) {
  if (lsget('sw_h_' + key, '')) return '';
  return '<div class="hint" data-hint="' + key + '"><span class="i">💡</span><span>' + esc(text) + '</span><button data-hok>Got it</button></div>';
}
D.addEventListener('click', function (e) { var b = e.target.closest('[data-hok]'); if (!b) return; var h = b.closest('.hint'); lsset('sw_h_' + h.getAttribute('data-hint'), '1'); h.style.transition = 'opacity .3s,transform .3s'; h.style.opacity = 0; h.style.transform = 'scale(.96)'; setTimeout(function () { h.remove(); }, 300); });

/* ---------- sound ---------- */
var AC = null;
function audio() { if (!AC) { try { AC = new (W.AudioContext || W.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, t0, d, v, type) { var c = audio(); if (!c) return; var o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, c.currentTime + t0); g.gain.exponentialRampToValueAtTime(v, c.currentTime + t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + d); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + d + 0.05); }
function beep(k) { if (!S.audioOk) return; if (k === 'ok') { tone(880, 0, .12, .2); tone(1320, .1, .22, .2); } else if (k === 'bad') { tone(240, 0, .25, .25, 'square'); tone(180, .22, .3, .2, 'square'); } else if (k === 'key') tone(660, 0, .05, .06); else if (k === 'alarm') { for (var i = 0; i < 3; i++) { tone(988, i * .32, .16, .35, 'square'); tone(740, i * .32 + .16, .14, .3, 'square'); } } }
function unlockAudio() { if (S.audioOk) return; audio(); S.audioOk = true; var u = $('.unlock'); if (u) u.remove(); }
D.addEventListener('pointerdown', unlockAudio, { once: false, passive: true });

/* ---------- photos: one tap, camera straight away, shrunk to ~1600px ---------- */
function shrink(file, max, q) {
  return new Promise(function (res, rej) {
    var done = function (img, w, h) { var k = Math.min(1, max / Math.max(w, h)), c = D.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q || .8)); };
    if (W.createImageBitmap) createImageBitmap(file).then(function (b) { done(b, b.width, b.height); }).catch(fallback); else fallback();
    function fallback() { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { done(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(u); }; im.onerror = rej; im.src = u; }
  });
}
function takePhoto() {
  return new Promise(function (res) {
    var i = D.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.style.display = 'none';
    i.onchange = function () { var f = i.files && i.files[0]; i.remove(); if (!f) return res(null); shrink(f, 1600, .8).then(res).catch(function () { toast('Couldn\'t read that photo', true); res(null); }); };
    D.body.appendChild(i); i.click();
  });
}
W.SWphoto = takePhoto;
/* A photo button: <button class="ph" data-ph="key">. Stores data URL in store[key]. */
function phBtn(key, label, need) { return '<button type="button" class="ph' + (need ? ' need' : '') + '" data-ph="' + esc(key) + '">📷 ' + esc(label || 'Photo') + '</button>'; }
function wirePh(root, store) {
  $$('[data-ph]', root).forEach(function (b) {
    b.onclick = function () { takePhoto().then(function (d) { if (!d) return; store[b.getAttribute('data-ph')] = d; b.classList.add('ok'); b.classList.remove('need'); b.innerHTML = '<img src="' + d + '"> Photo ✓'; beep('key'); }); };
  });
}
W.SWph = { btn: phBtn, wire: wirePh };

/* ---------- selfie with countdown (clock in/out, breaks) ---------- */
function selfie(title) {
  return new Promise(function (res) {
    var stream = null, killed = false;
    var s = sheet('<h2>' + esc(title) + '</h2><p class="sub">Look at the camera. Photo in 3 seconds.</p><div class="cam"><video playsinline autoplay muted></video><div class="ring"></div><div class="cd"></div></div><div class="btns" style="margin-top:14px"><button class="btn" data-x>Cancel</button></div>', { onClose: function () { killed = true; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); res(null); } });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { s.close(); toast('This tablet has no camera access. Ask the owner.', true); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 960 } }, audio: false }).then(function (st) {
      if (killed) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = st; var v = $('video', s.el); v.srcObject = st;
      var n = 3, cd = $('.cd', s.el);
      var tick = function () {
        if (killed) return;
        if (n === 0) {
          var c = D.createElement('canvas'), w = v.videoWidth, h = v.videoHeight, m = Math.min(w, h), k = Math.min(1, 720 / m);
          c.width = c.height = Math.round(m * k);
          var g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(v, (w - m) / 2, (h - m) / 2, m, m, 0, 0, c.width, c.height);
          var px = g.getImageData(0, 0, 40, 40).data, sum = 0; for (var i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
          var fl = D.createElement('div'); fl.className = 'flash'; D.body.appendChild(fl); setTimeout(function () { fl.remove(); }, 600);
          beep('key');
          var data = c.toDataURL('image/jpeg', .78);
          st.getTracks().forEach(function (t) { t.stop(); }); stream = null;
          if (!w || sum / (px.length / 4 * 3) < 6) { killed = true; s.close(); toast('The photo is too dark. Stand in the light and try again.', true); return; }
          var r = res; res = function () {}; s.close(); r(data);
          return;
        }
        cd.innerHTML = '<span>' + n + '</span>'; beep('key'); n--; setTimeout(tick, 900);
      };
      v.onloadedmetadata = function () { setTimeout(tick, 400); };
    }).catch(function () { s.close(); toast('Allow the camera to clock in. A photo is needed every time.', true); });
  });
}

/* ---------- PIN pad ---------- */
function pinPad(title, sub) {
  return new Promise(function (res) {
    var pin = '';
    var s = sheet('<h2 class="ctr">' + esc(title) + '</h2><p class="sub ctr">' + esc(sub || 'Type your 4-number PIN') + '</p><div class="pinbox"><i></i><i></i><i></i><i></i></div><div class="keys">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-k="' + n + '">' + n + '</button>'; }).join('') + '<button data-k="del" style="font-size:22px">⌫</button><button data-k="0">0</button><button data-k="x" style="font-size:18px;font-family:Jost">Cancel</button></div>', { onClose: function (v) { res(v || null); }, noX: true });
    var box = $('.pinbox', s.el);
    function draw() { $$('i', box).forEach(function (d, i) { d.classList.toggle('f', i < pin.length); }); }
    $$('[data-k]', s.el).forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-k'); beep('key'); buzz(8);
        if (k === 'x') return s.close();
        if (k === 'del') { pin = pin.slice(0, -1); return draw(); }
        if (pin.length < 4) pin += k; draw();
        if (pin.length === 4) setTimeout(function () { s.close(pin); }, 160);
      };
    });
    s.shake = function () { box.classList.add('shake'); setTimeout(function () { box.classList.remove('shake'); }, 500); };
  });
}

/* Who's doing this? PIN → staff ticket (tablet). Owner (admin mode) skips. */
function needStaff(why) {
  if (S.admin) return Promise.resolve({ name: 'Owner' });
  if (S.tix && S.staff) { bumpStaff(); return Promise.resolve(S.staff); }
  return pinPad(why || 'Who\'s doing this?', 'Type your PIN').then(function (pin) {
    if (!pin) return null;
    return api('pin', { pin: pin }).then(function (j) { S.tix = j.ticket; S.staff = j.staff; S.staff.state = j.state; drawTop(); bumpStaff(); return S.staff; })
      .catch(function (e) { err(e); return null; });
  });
}
var staffT;
function bumpStaff() { clearTimeout(staffT); staffT = setTimeout(function () { endStaff(); }, 170000); }
function endStaff(silent) { if (S.tix && !silent) api('logout', {}).catch(function () {}); S.tix = null; S.staff = null; clearTimeout(staffT); drawTop(); }
W.SWneedStaff = needStaff;

/* ---------- top bar + clock ---------- */
function drawTop(title) {
  if (title !== undefined) S.title = title;
  var t = $('.top');
  var who = S.staff ? '<button class="chip who" data-endstaff><span class="av">' + esc(S.staff.name[0]) + '</span>' + esc(S.staff.name.split(' ')[0]) + ' ✓</button>' : (S.me ? '<span class="chip"><span class="av">' + esc(S.me.name[0]) + '</span>' + esc(S.me.name.split(' ')[0]) + '</span>' : '');
  t.innerHTML = '<div class="logo"><img src="/snwstaff/img/logo.png" alt="Smash N Wings"><sup>™</sup></div><div class="ttl">' + esc(S.title || '') + '</div>' + who + '<div class="clock" id="clk"></div>';
  var b = $('[data-endstaff]', t); if (b) b.onclick = function () { endStaff(); toast('Logged out. Thanks!'); };
  tickClock();
}
function tickClock() { var c = $('#clk'); if (!c) return; var t = now(); c.innerHTML = tm(t) + '<small>' + dt(t) + '</small>'; }
setInterval(tickClock, 5000);

/* ---------- views with slide animation ---------- */
var VIEWS = {};
W.SWV = VIEWS;
function go(name, arg, back) {
  var host = $('#views'), old = $('.view.cur', host);
  var v = D.createElement('div'); v.className = 'view cur ' + (old ? (back ? 'in-l' : 'in-r') : 'in-f');
  v.innerHTML = '<div class="wrap"><div class="loading"><span class="sp"></span></div></div>';
  host.appendChild(v);
  if (old) { old.classList.remove('cur', 'in-r', 'in-l', 'in-f'); old.classList.add(back ? 'out-r' : 'out-l'); setTimeout(function () { old.remove(); }, 400); }
  if (!back && S.view) S.stack.push([S.view, S.arg]);
  S.view = name; S.arg = arg;
  $$('.nav button,.side button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-go') === name); });
  try { VIEWS[name](v.firstChild, arg); } catch (e) { console.error(e); v.firstChild.innerHTML = '<div class="empty">Something went wrong.</div>'; }
  return v;
}
function goBack() { var p = S.stack.pop(); if (p) go(p[0], p[1], true); else go(home(), null, true); }
function home() { return S.admin ? 'adash' : (S.dev ? 'now' : (S.me ? 'mine' : 'gate')); }
W.SWgo = go; W.SWback = goBack;
function head(title, noBack) { return '<div class="vh">' + (noBack ? '' : '<button class="back" data-back>‹</button>') + '<h1>' + esc(title) + '</h1></div>'; }
W.SWhead = head;
D.addEventListener('click', function (e) { if (e.target.closest('[data-back]')) goBack(); var g = e.target.closest('[data-go]'); if (g && !g.closest('.nav') && !g.closest('.side')) go(g.getAttribute('data-go'), g.getAttribute('data-arg') || null); });

/* ---------- fuzzy search: words, trigrams, typos ---------- */
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function lev(a, b) { if (Math.abs(a.length - b.length) > 3) return 9; var m = [], i, j; for (i = 0; i <= b.length; i++) m[i] = [i]; for (j = 0; j <= a.length; j++) m[0][j] = j; for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++) m[i][j] = b[i - 1] === a[j - 1] ? m[i - 1][j - 1] : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1); return m[b.length][a.length]; }
function tri(s) { s = '  ' + s + ' '; var o = {}; for (var i = 0; i < s.length - 2; i++) o[s.substr(i, 3)] = 1; return o; }
function dice(a, b) { var x = tri(a), y = tri(b), n = 0, t = 0, k; for (k in x) { t++; if (y[k]) n++; } for (k in y) t++; return t ? 2 * n / t : 0; }
function score(q, it) {
  var hay = norm([it.name, it.aliases, it.brand, it.supplier, S.cats[it.cat] || ''].join(' ')); if (!q) return 1;
  var nm = norm(it.name); if (hay.indexOf(q) >= 0) return 3 + (nm.indexOf(q) >= 0 ? 1 : 0) + (nm.indexOf(q) === 0 ? .5 : 0);
  var words = hay.split(' '), sc = 0;
  q.split(' ').forEach(function (w) { if (!w) return; var best = 0; words.forEach(function (h) { if (h.indexOf(w) === 0) best = Math.max(best, 1); else if (w.length >= 4 && lev(w, h.slice(0, w.length + 1)) <= (w.length >= 6 ? 2 : 1)) best = Math.max(best, .8); else if (w.length >= 5 && lev(w, h) <= (w.length >= 6 ? 2 : 1)) best = Math.max(best, .75); }); sc += best; });
  sc = sc / q.split(' ').length;
  return Math.max(sc, dice(q, norm(it.name)) * 1.1);
}
function search(q, list) { q = norm(q); return list.map(function (it) { return [score(q, it), it]; }).filter(function (x) { return x[0] >= .55; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; }); }
function similar(it, list) { return list.filter(function (o) { return o.id !== it.id && (o.cat === it.cat) && dice(norm(o.name), norm(it.name)) > .32; }).slice(0, 6); }
W.SWsearch = search; W.SWsimilar = similar;
function loadItems(force) { if (S.items && !force) return Promise.resolve(S.items); return api('items').then(function (j) { S.items = j.items; S.reports = j.reports; return S.items; }); }
W.SWitems = loadItems;

/* Item picker: fuzzy search and pick (goods in, waste, money out). */
function pickItem(title) {
  return loadItems().then(function () {
    return new Promise(function (res) {
      var s = sheet('<h2>' + esc(title || 'Which item?') + '</h2><div class="search"><span class="i">🔎</span><input class="in" placeholder="Type a few letters… spelling doesn\'t matter" autocomplete="off"></div><div class="res"></div>', { onClose: function (v) { res(v || null); } });
      var inp = $('input', s.el), out = $('.res', s.el);
      function draw() {
        var r = inp.value.trim() ? search(inp.value, S.items).slice(0, 12) : [];
        out.innerHTML = r.length ? r.map(function (it) { return '<button class="row" data-id="' + it.id + '"><span class="ic">' + CATI[it.cat] + '</span><span class="tx"><b>' + esc(it.name) + '</b><small>' + esc([it.pack, it.supplier].filter(Boolean).join(' · ')) + '</small></span></button>'; }).join('')
          : (inp.value.trim() ? '<div class="empty">Nothing found. <button class="btn sm" data-new>+ Add “' + esc(inp.value.trim()) + '”</button></div>' : '<div class="empty">Start typing the item name</div>');
        $$('[data-id]', out).forEach(function (b) { b.onclick = function () { s.close(S.items.find(function (x) { return x.id == b.getAttribute('data-id'); })); }; });
        var nb = $('[data-new]', out); if (nb) nb.onclick = function () { api('item_save', { name: inp.value.trim(), cat: 'dry' }).then(function (j) { S.items.push(j.item); s.close(j.item); }).catch(err); };
      }
      inp.oninput = draw; draw(); setTimeout(function () { inp.focus(); }, 350);
    });
  });
}
W.SWpick = pickItem;

var CATI = { frozen: '❄️', chilled: '🧊', dry: '🥫', sauce: '🥫', drinks: '🥤', pack: '📦', clean: '🧴', small: '🍴', equip: '🔌', paper: '🧾' };
CATI.sauce = '🌶️';
var CATC = { frozen: '#9be7ff', chilled: '#a7f3d0', dry: '#fde68a', sauce: '#fca5a5', drinks: '#c4b5fd', pack: '#fcd9a8', clean: '#a5f3fc', small: '#e9d5ff', equip: '#fbcfe8', paper: '#f5f5f4' };
W.SWCAT = { i: CATI, c: CATC };

/* Stepper HTML */
function stepper(id, val, step) { return '<div class="step" data-step="' + esc(id) + '" data-s="' + (step || 1) + '"><button type="button" data-m>−</button><input inputmode="decimal" value="' + (val == null ? '' : val) + '" placeholder="–"><button type="button" data-p>+</button></div>'; }
function wireSteppers(root, onChange) {
  $$('[data-step]', root).forEach(function (st) {
    var inp = $('input', st), k = +st.getAttribute('data-s');
    function set(v) { inp.value = v; inp.classList.remove('bump'); void inp.offsetWidth; inp.classList.add('bump'); beep('key'); buzz(6); onChange && onChange(st.getAttribute('data-step'), inp.value, st); }
    $('[data-m]', st).onclick = function () { var v = parseFloat(inp.value); set(Math.max(0, Math.round(((isNaN(v) ? 0 : v) - k) * 100) / 100)); };
    $('[data-p]', st).onclick = function () { var v = parseFloat(inp.value); set(Math.round(((isNaN(v) ? 0 : v) + k) * 100) / 100); };
    inp.oninput = function () { onChange && onChange(st.getAttribute('data-step'), inp.value, st); };
  });
}
W.SWstep = { html: stepper, wire: wireSteppers };

/* ================= GATE (not the tablet) ================= */
VIEWS.gate = function (el) {
  drawTop('');
  el.innerHTML = '<div class="stag" style="max-width:520px;margin:6vh auto 0;text-align:center">' +
    '<div style="font-size:64px">📱</div><h1 style="font-size:40px;margin:10px 0">This device isn\'t the shop tablet</h1><p class="mut big" style="margin-bottom:26px">Clocking in only works on the shop tablet.</p>' +
    '<button class="btn y full" data-me style="margin-bottom:12px">👤 See my hours (staff)</button>' +
    '<button class="btn full" data-pair>🔗 Set up this device as the shop tablet</button>' +
    '<p class="dim small" style="margin-top:22px"><a href="/snw/guide" style="color:var(--y)">How it works (guide)</a></p></div>';
  $('[data-me]', el).onclick = phoneLogin;
  $('[data-pair]', el).onclick = pairSheet;
};
function pairSheet() {
  var s = sheet('<h2>Set up the shop tablet</h2><p class="sub">The owner makes a 6-number code in SMR Admin → Staff (SnW) → Settings → Tablets. Type it here.</p><input class="in num" inputmode="numeric" maxlength="6" placeholder="000000"><div class="btns" style="margin-top:14px"><button class="btn y" data-go2>Register this tablet</button></div>');
  var inp = $('input', s.el); setTimeout(function () { inp.focus(); }, 300);
  $('[data-go2]', s.el).onclick = function () {
    api('pair', { code: inp.value }).then(function (j) { lsset('sw_dev', j.token); s.close(); success('Tablet ready', 'This is now “' + j.name + '”'); setTimeout(function () { location.reload(); }, 1800); }).catch(err);
  };
}
function phoneLogin() {
  var s = sheet('<h2>See my hours</h2><p class="sub">Your first name and your PIN.</p><div class="f"><input class="in" placeholder="First name" autocomplete="given-name"></div><div class="f"><input class="in num" type="password" inputmode="numeric" maxlength="4" placeholder="PIN"></div><button class="btn y full" data-ok>Log in</button>');
  var ins = $$('input', s.el); setTimeout(function () { ins[0].focus(); }, 300);
  $('[data-ok]', s.el).onclick = function () { api('phone_login', { name: ins[0].value, pin: ins[1].value }).then(function (j) { S.me = j.me; s.close(); go('mine'); drawNav(); drawTop(); }).catch(err); };
}

/* ================= NOW (tablet home) ================= */
var nowTimer;
VIEWS.now = function (el) {
  drawTop('');
  el.innerHTML = '<div class="loading"><span class="sp"></span></div>';
  refreshNow(el);
  clearInterval(nowTimer); nowTimer = setInterval(function () { if (S.view === 'now') refreshNow(el, true); }, 30000);
};
function refreshNow(el, quiet) {
  return api('now').then(function (j) {
    S.now = j; S.mod = j.mod; S.off = j.now - Math.floor(Date.now() / 1000);
    checkAlarm();
    if (!el.isConnected) return;
    var due = j.due.filter(function (d) { return !d.done || (now() - d.due < 7200); });
    var html = '';
    if (!quiet || !$('.nowgrid', el)) html += hint('now', 'This screen shows only what needs doing now. Tap a red card to do it.');
    html += '<div class="nowgrid stag"><div>';
    if (S.mod.clock) {
      html += '<button class="clockbtn" data-clock><span class="ci">⏱️</span><span><b>Clock in / out</b><small>Breaks too · PIN + photo</small></span></button>';
      html += '<div class="inlist">' + (j['in'].length ? j['in'].map(function (p) { return '<span class="chip' + (p.brk ? ' brk' : '') + '"><span class="av">' + esc(p.name[0]) + '</span>' + esc(p.name.split(' ')[0]) + ' <span class="dim">' + (p.brk ? '☕ break' : 'since ' + tm(p.since)) + '</span></span>'; }).join('') : '<span class="dim small">Nobody clocked in yet</span>') + '</div>';
    }
    html += '<div class="sec">Right now</div>';
    if (!due.length) html += '<div class="card ctr mut">Nothing due right now 👌</div>';
    due.forEach(function (d) {
      var ic = { checks: '✅', sales: '💷', temps: '🌡️', daily: '📋', cashup: '💰', delivery: '🚚' }[d.kind] || '•';
      var cls = d.done ? 'done' : (d.over ? 'over' : (d.due - now() < 3600 ? 'soon' : ''));
      var end = d.done ? '<span class="tag g">Done</span>' : (d.over ? '<span class="tag r">' + (d.snooze ? 'Snoozed' : 'Due ' + tm(d.due)) + '</span>' : '<span class="tag y">' + tm(d.due) + '</span>');
      html += '<button class="row ' + cls + '" data-due="' + esc(d.go) + '"><span class="ic">' + ic + '</span><span class="tx"><b>' + esc(d.title) + '</b>' + (d.sub ? '<small>' + esc(d.sub) + '</small>' : '') + '</span><span class="end">' + end + '</span></button>';
    });
    html += '</div><div>';
    if (j.reviews && S.mod.reviews) {
      var r = j.reviews, pc = Math.min(100, Math.round(r.got / Math.max(1, r.target) * 100));
      html += '<div class="sec">Google reviews this week</div><div class="card"><div class="revbar"><span style="font-size:28px">⭐</span><div class="prog"><i style="width:' + pc + '%"></i></div><b class="bc" style="font-size:24px">' + r.got + '/' + r.target + '</b></div>' + (r.prize ? '<p class="small mut" style="margin-top:8px">🎁 ' + esc(r.prize) + '</p>' : '') + (r.got >= r.target ? '<p class="bc" style="font-size:22px;color:var(--y);margin-top:6px">Target hit! 🎉</p>' : '') + '</div>';
      if (r.got >= r.target && lsget('sw_cel', '') !== r.wk) { lsset('sw_cel', r.wk); setTimeout(confetti, 600); }
    }
    var notes = j.notes || [];
    if (notes.length && (S.mod.news || S.mod.handover)) {
      html += '<div class="sec">Notes</div>';
      notes.slice(0, 4).forEach(function (n) {
        var pin = n.kind === 'pinned';
        html += '<div class="card" style="' + (pin ? 'border-color:rgba(255,198,26,.5)' : '') + '"><div class="small dim">' + (pin ? '📌 From the owner' : '📝 Handover · ' + esc(n.by_name)) + ' · ' + dt(+n.at) + ' ' + tm(+n.at) + '</div><div style="margin-top:6px;white-space:pre-wrap">' + esc(n.text) + '</div>' + (pin ? '<div class="small dim" style="margin-top:8px">Read by: ' + (n.read_by.length ? esc(n.read_by.join(', ')) : 'nobody yet') + '</div><button class="btn sm" data-read="' + n.id + '" style="margin-top:8px">👍 I\'ve read it</button>' : '') + '</div>';
      });
    }
    html += '<div class="sec">Everything else</div><div class="tiles">' + tiles() + '</div></div></div>';
    el.innerHTML = html;
    var cb = $('[data-clock]', el); if (cb) cb.onclick = clockFlow;
    $$('[data-due]', el).forEach(function (b) { b.onclick = function () { openDue(b.getAttribute('data-due')); }; });
    $$('[data-read]', el).forEach(function (b) { b.onclick = function () { needStaff('Who read it?').then(function (st) { if (!st) return; api('read', { id: +b.getAttribute('data-read') }).then(function () { toast('Thanks, ' + st.name.split(' ')[0]); refreshNow(el, true); }).catch(err); }); }; });
    wireTiles(el);
  }).catch(function (e) { if (!quiet) el.innerHTML = '<div class="empty">Can\'t reach the server. Check the Wi-Fi.<br><br><button class="btn" onclick="location.reload()">Try again</button></div>'; });
}
var TILES = [
  ['sales', '💷', 'Sales log', '#ffd65c', 'sales'], ['cashup', '💰', 'Cash-up', '#7cf0b2', 'cashup'], ['daily', '📋', 'Daily stock', '#9be7ff', 'daily'],
  ['goodsin', '🚚', 'Something arrived', '#fcd9a8', 'goodsin'], ['waste', '🗑️', 'Waste / staff meal', '#fca5a5', 'waste'], ['petty', '💸', 'Money out', '#c4b5fd', 'petty'],
  ['temps', '🌡️', 'Temperatures', '#fdba74', 'temps'], ['clean', '🧽', 'Cleaning', '#a5f3fc', 'clean'], ['stock', '📦', 'Stock', '#fde68a', 'stock'],
  ['handover', '📝', 'Handover note', '#e9d5ff', 'handover'], ['help', '🆘', 'Help', '#ff9cad', 'help'], ['allergens', '⚠️', 'Allergens', '#fde047', 'allergens'],
  ['prep', '🔪', 'Prep guide', '#bbf7d0', 'prep'], ['hours', '🕐', 'My hours', '#ddd6fe', 'myhours'], ['guide', '❓', 'How it works', '#f5f5f4', 'guide']];
function tiles() { return TILES.filter(function (t) { return t[0] === 'hours' || t[0] === 'guide' || S.mod[t[4]]; }).map(function (t) { return '<button class="tile" data-tile="' + t[0] + '"><span class="ti" style="background:' + t[3] + '">' + t[1] + '</span>' + t[2] + '</button>'; }).join(''); }
function wireTiles(el) { $$('[data-tile]', el).forEach(function (b) { b.onclick = function () { openTile(b.getAttribute('data-tile')); }; }); }
function openTile(k, arg) {
  if (k === 'hours') return needStaff('Your hours').then(function (s) { if (s) go('myhours'); });
  if (k === 'guide') return go('guide');
  if (k === 'help' || k === 'allergens' || k === 'stock' || k === 'prep') return go(k, arg);
  needStaff().then(function (s) { if (s) go(k, arg); });
}
function openDue(g) { var p = g.split(':'); openTile(p[0], p.slice(1).join(':') || null); }
W.SWopen = openTile;

/* ---------- clock flow ---------- */
function clockFlow() {
  pinPad('Clock in / out').then(function (pin) {
    if (!pin) return;
    api('pin', { pin: pin }).then(function (j) {
      S.tix = j.ticket; S.staff = j.staff; drawTop(); bumpStaff();
      var st = j.state, n = esc(j.staff.name.split(' ')[0]), opts;
      if (!st['in']) opts = '<button class="btn g full" data-a="in" style="min-height:80px;font-size:24px">▶ Clock in</button>';
      else if (st['break']) opts = '<p class="sub">On break since ' + tm(st['break']) + '</p><button class="btn y full" data-a="bend" style="min-height:80px;font-size:24px">↩ End break</button>';
      else opts = '<p class="sub">Clocked in since ' + tm(st.since) + ' (' + hm((now() - st.since) / 60) + ')</p><div class="grid"><button class="btn y" data-a="bstart" style="min-height:72px;font-size:21px">☕ Start break</button><button class="btn r" data-a="out" style="min-height:72px;font-size:21px">■ Clock out</button></div>';
      var s = sheet('<h2>Hi ' + n + ' 👋</h2>' + opts + '<button class="btn full" data-a="hours" style="margin-top:12px">🕐 My hours</button>');
      $$('[data-a]', s.el).forEach(function (b) {
        b.onclick = function () {
          var act = b.getAttribute('data-a'); s.close();
          if (act === 'hours') return go('myhours');
          if (act === 'out' && S.mod.handover) return handoverPrompt().then(function () { doClock(act); });
          doClock(act);
        };
      });
    }).catch(err);
  });
}
function doClock(act) {
  var lbl = { 'in': 'Clock in', out: 'Clock out', bstart: 'Start break', bend: 'End break' }[act];
  setTimeout(function () {
    selfie(lbl).then(function (photo) {
      if (!photo) return;
      api('clock', { act: act, photo: photo }).then(function (j) {
        var t = tm(j.at), msg = { 'in': ['Clocked in', 'at ' + t + '. Have a good shift!'], out: ['Clocked out', 'at ' + t + ' · ' + hm(j.mins || 0) + ' today. Thank you!'], bstart: ['Break started', 'at ' + t + '. Enjoy!'], bend: ['Back from break', 'at ' + t] }[act];
        S.tix = null; S.staff = null; drawTop();
        success(msg[0], msg[1]);
        if (S.view === 'now') refreshNow($('.view.cur .wrap'), true);
      }).catch(err);
    });
  }, 420);
}
function handoverPrompt() {
  return new Promise(function (res) {
    var s = sheet('<h2>Anything for the next shift?</h2><p class="sub">Running low, broken, a customer issue… (optional)</p><textarea class="in" placeholder="Type here, or skip"></textarea><div class="btns" style="margin-top:12px"><button class="btn" data-skip>Skip</button><button class="btn y" data-save>Save note</button></div>', { onClose: function () { res(); } });
    $('[data-skip]', s.el).onclick = function () { s.close(); };
    $('[data-save]', s.el).onclick = function () { var t = $('textarea', s.el).value.trim(); if (!t) return s.close(); api('note_add', { text: t }).then(function () { toast('Note saved'); s.close(); }).catch(err); };
  });
}

/* ---------- alarm (tablet) ---------- */
var alarmLoop;
function checkAlarm() {
  if (!S.dev || S.admin || !S.now) return stopAlarm();
  var t = now(), a = (S.now.due || []).filter(function (d) { return d.alarm && !d.done && t >= d.due && !(d.snooze && d.snooze[0] > t); })[0];
  if (!a) return stopAlarm();
  if (S.alarmK === a.k && $('#alarm').classList.contains('on')) return;
  S.alarmK = a.k;
  var al = $('#alarm');
  al.innerHTML = '<div class="pulse"></div><div class="ab">⏰</div><h1>' + esc(a.title) + '</h1><p>Due at ' + tm(a.due) + (a.sub ? ' · ' + esc(a.sub) : '') + '</p><div class="btns"><button class="btn y" data-do style="min-height:72px;font-size:22px">Do it now</button><button class="btn" data-sn style="background:rgba(0,0,0,.25)">Snooze 10 min (PIN)</button></div>';
  al.classList.add('on');
  $('[data-do]', al).onclick = function () { stopAlarm(true); openDue(a.go); };
  $('[data-sn]', al).onclick = function () { stopAlarm(true); needStaff('Snooze: who?').then(function (s) { if (!s) return checkAlarm(); api('snooze', { k: a.k, mins: 10 }).then(function () { toast('Snoozed for 10 minutes'); refreshNow($('.view.cur .wrap'), true); }).catch(err); }); };
  clearInterval(alarmLoop); var ring = function () { beep('alarm'); buzz([400, 200, 400]); }; ring(); alarmLoop = setInterval(ring, 3500);
  if (!S.audioOk && !$('.unlock')) { var u = D.createElement('div'); u.className = 'unlock'; u.textContent = '🔔 Tap anywhere to turn on alarm sound'; D.body.appendChild(u); }
}
function stopAlarm(keepKey) { clearInterval(alarmLoop); var al = $('#alarm'); if (al) al.classList.remove('on'); if (!keepKey) S.alarmK = null; }
// After an action, the alarm can return later; re-check after leaving the flow.
setInterval(function () { if (S.dev && !S.admin && S.view !== 'now') api('now').then(function (j) { S.now = j; if (!$('#sheets .sheet')) checkAlarm(); }).catch(function () {}); }, 60000);

/* ---------- confetti ---------- */
function confetti() {
  var c = D.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; D.body.appendChild(c);
  var g = c.getContext('2d'), P = [], col = ['#FFC61A', '#ff4d6a', '#2fd27a', '#9be7ff', '#fff', '#c4b5fd'];
  for (var i = 0; i < 160; i++) P.push({ x: c.width / 2 + (Math.random() - .5) * 200, y: c.height * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, r: Math.random() * 360, s: 6 + Math.random() * 8, c: col[i % col.length] });
  var t0 = performance.now(); beep('ok');
  (function f(t) { g.clearRect(0, 0, c.width, c.height); P.forEach(function (p) { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += p.vx; g.save(); g.translate(p.x, p.y); g.rotate(p.r / 57); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }); if (t - t0 < 3200) requestAnimationFrame(f); else c.remove(); })(t0);
}
W.SWconfetti = confetti;

/* ================= nav (phone / admin) ================= */
function drawNav() {
  var n = $('.nav'); if (!n) return;
  if (S.admin || S.dev || !S.me) { n.style.display = 'none'; return; }
  n.style.display = '';
  n.innerHTML = [['mine', '🕐', 'My hours'], ['help', '🆘', 'Help'], ['guide', '❓', 'Guide']].map(function (x) { return '<button data-go="' + x[0] + '"><span class="i">' + x[1] + '</span>' + x[2] + '</button>'; }).join('');
  $$('button', n).forEach(function (b) { b.onclick = function () { S.stack = []; go(b.getAttribute('data-go')); }; });
}

/* ---------- start ---------- */
W.SWS = S; W.SWapiErr = err; W.SWhint = hint; W.SWbeep = beep; W.SWtop = drawTop; W.SWrefreshNow = function () { var w = $('.view.cur .wrap'); if (S.view === 'now' && w) refreshNow(w, true); };
function start() {
  D.body.insertAdjacentHTML('beforeend', '<div id="sheets"></div><div id="toast"></div><div id="alarm"></div>');
  api('boot').then(function (b) {
    S.off = b.now - Math.floor(Date.now() / 1000); S.dev = b.device; S.me = b.me; S.cats = b.cats; S.set = b.settings;
    if (!S.dev && lsget('sw_dev', '') && !S.admin) lsset('sw_dev', '');
    if (S.admin && W.SWAdmin) return W.SWAdmin.start(b);
    drawTop(''); drawNav();
    if (S.dev) { api('now').then(function (j) { S.mod = j.mod; }).catch(function () {}).then(function () { go('now'); }); }
    else if (S.me) { api('my').then(function (j) { S.mod = j.mod; }).catch(function () {}).then(function () { go('mine'); }); }
    else go('gate');
  }).catch(function () { $('#views').innerHTML = '<div class="empty" style="padding-top:30vh">Can\'t reach the server. Check the Wi-Fi.<br><br><button class="btn" onclick="location.reload()">Try again</button></div>'; });
}
/* No zoom, no pull-to-refresh. */
D.addEventListener('gesturestart', function (e) { e.preventDefault(); });
var lastT = 0; D.addEventListener('touchend', function (e) { var t = Date.now(); if (t - lastT < 300 && !e.target.closest('input,textarea')) e.preventDefault(); lastT = t; }, { passive: false });
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();

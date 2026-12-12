/* SMR Toolkit → Send for signature (owner 12 Dec): e-signatures to the standard of Dropbox Sign / Jotform Sign.
   Owner (tool "esign"): upload a PDF → add signers (any order or one after another, optional email code) → place boxes
   (signature, initials, name, date, text, tick box) per signer → send by email and/or share each private link (WhatsApp).
   Then track who has opened and signed, remind, cancel, use again, download the original and the signed copy, read the trail.
   Signer (#sign=<token>, no account needed): confirm the emailed code → read the document → "Next" walks every box →
   draw or type the signature once, used in every signature box → agree to sign electronically → sign, or decline with a reason.
   The completing browser stamps every box into the PDF with pdf-lib and adds an audit certificate page, then uploads it;
   the server keeps both fingerprints and emails everyone the signed copy (toolkit/esign.php, demo-lib/esign.php).
   Pages drawn with pdf.js 3.11 and stamped with pdf-lib 1.17 from hub/vendor (licences beside them).
   Without the PHP API (the Claude preview) everything runs in this browser (ES.mock), and the preview shows each signer's link. */
(function () {
'use strict';
var TK = window.TK, $ = TK.$, $$ = TK.$$, esc = TK.esc, icon = TK.icon;
var ES = window.ESign = {};
var VENDOR = window.ES_VENDOR || '../hub/vendor/';
var COLS = ['#a855f7', '#22c55e', '#f59e0b', '#38bdf8', '#f43f5e', '#14b8a6', '#eab308', '#fb7185', '#818cf8', '#4ade80'];
var TYPES = { sig: ['Signature', 'pen'], init: ['Initials', 'pen'], name: ['Full name', 'user'], date: ['Date signed', 'booking'], text: ['Text', 'menu'], check: ['Tick box', 'check'] };
var STAT = { draft: 'Draft', out: 'Waiting for signatures', done: 'Signed by everyone', void: 'Cancelled', declined: 'Declined' };
var PST = { waiting: 'Waiting their turn', sent: 'Not opened yet', viewed: 'Opened', signed: 'Signed', declined: 'Declined' };
Object.assign(TK.ICONS, {
  sign: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 17c1.4-1.8 2.3-3.6 2.8-3.1s-.4 1.8.9 1.8c1 0 1.4-1.2 2.3-.9"/>',
  trail: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/><path d="M20.2 18.2 22 20"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', redo: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/>'
});

/* ================= helpers ================= */
var load = function (src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej({ error: 'Couldn\'t load the PDF tools. Check your connection and try again.' }); }; document.head.appendChild(s); }); };
var libsP = null;
ES.libs = function () {
  return libsP || (libsP = Promise.all([window.PDFLib ? 0 : load(VENDOR + 'pdf-lib.min.js'), window.pdfjsLib ? 0 : load(VENDOR + 'pdf.min.js')]).then(function () {
    var pj = window.pdfjsLib || window['pdfjs-dist/build/pdf']; pj.GlobalWorkerOptions.workerSrc = VENDOR + 'pdf.worker.min.js'; window.pdfjsLib = pj;
  }).catch(function (e) { libsP = null; throw e; }));
};
var FONTS = [['Dancing Script', 'dancing-script.woff2'], ['Caveat', 'caveat.woff2']];
var fontsP = null;
var fontsReady = function () { return fontsP || (fontsP = Promise.all(FONTS.map(function (f) { try { var ff = new FontFace(f[0], 'url(' + VENDOR + 'fonts/' + f[1] + ')'); return ff.load().then(function (x) { document.fonts.add(x); }).catch(function () {}); } catch (e) { return 0; } }))); };
var when = function (t) { if (!t) return ''; var d = new Date(t * 1000); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
var ago = function (t) { var s = Math.floor(Date.now() / 1000) - t; if (s < 90) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; return when(t); };
var col = function (i) { return COLS[i % COLS.length]; };
var uid = function () { return Math.random().toString(36).slice(2, 10); };
var todayUK = function () { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); };
var hex = function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };
var sha256 = function (bytes) { return crypto.subtle && crypto.subtle.digest ? crypto.subtle.digest('SHA-256', bytes).then(hex) : Promise.resolve(''); };
var first = function (n) { return String(n || '').trim().split(/\s+/)[0] || 'there'; };

/* ================= API (server, or this browser in the preview) ================= */
ES.mock = function () { return !!TK.S.mock; };
ES.api = function (a, body, get, pdf) {
  if (ES.mock()) return Mock.call(a, body || {}, get || {}, pdf);
  var q = 'esign.php?a=' + encodeURIComponent(a);
  if (get) Object.keys(get).forEach(function (k) { q += '&' + k + '=' + encodeURIComponent(get[k]); });
  var o = { method: body || pdf ? 'POST' : 'GET', credentials: 'same-origin', headers: {} };
  if (pdf) { o.headers['Content-Type'] = 'application/pdf'; o.body = pdf; }
  else if (body) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  if (o.method === 'POST') o.headers['X-CSRF'] = TK.S.csrf || '';
  return fetch(q, o).then(function (r) {
    var ct = r.headers.get('content-type') || '';
    if (ct.indexOf('json') < 0) throw { error: 'Can\'t reach the signing service right now.' };
    return r.json().then(function (j) { if (!r.ok) throw j; return j; });
  });
};
/* the PDF bytes: owner ?id&f=orig|signed, signer ?k (orig) or ?k&f=signed */
ES.bytes = function (o) {
  if (ES.mock()) return Promise.resolve(Mock.bytes(o));
  var u = o.k ? 'esign.php?a=' + (o.f === 'signed' ? 'sv_file' : 'sv_pdf') + '&k=' + encodeURIComponent(o.k) : 'esign.php?a=file&id=' + o.id + '&f=' + (o.f || 'orig');
  return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw { error: 'Couldn\'t open the document.' }; return r.arrayBuffer(); });
};
ES.fileURL = function (o) {
  if (ES.mock()) { var b = Mock.bytes(o); return b ? URL.createObjectURL(new Blob([b], { type: 'application/pdf' })) : '#'; }
  return o.k ? 'esign.php?a=' + (o.f === 'signed' ? 'sv_file' : 'sv_pdf') + '&k=' + encodeURIComponent(o.k) + (o.dl ? '&dl=1' : '') : 'esign.php?a=file&id=' + o.id + '&f=' + (o.f || 'orig') + (o.dl ? '&dl=1' : '');
};
ES.signLink = function (tok) { return ES.mock() ? location.href.split('#')[0] + '#sign=' + tok : location.origin + '/sign/' + tok; };

/* ================= pages (pdf.js), drawn when they come into view ================= */
ES.pages = function (host, bytes, opts) {
  opts = opts || {};
  return ES.libs().then(function () { return pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice ? bytes.slice(0) : bytes) }).promise; }).then(function (pdf) {
    var pages = [], io = null, n = pdf.numPages;
    host.innerHTML = '';
    var chain = Promise.resolve();
    for (var i = 1; i <= n; i++) (function (i) {
      chain = chain.then(function () { return pdf.getPage(i); }).then(function (pg) {
        var vp = pg.getViewport({ scale: 1 }), el = document.createElement('div');
        el.className = 'es-page'; el.style.aspectRatio = vp.width + ' / ' + vp.height; el.setAttribute('data-p', i - 1);
        el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="es-lay" data-lay="' + (i - 1) + '"></div><span class="es-pno">Page ' + i + ' of ' + n + '</span>';
        host.appendChild(el);
        pages.push({ pg: pg, el: el, w: vp.width, h: vp.height, drawn: false });
      });
    })(i);
    var draw = function (P) {
      if (P.drawn) return; P.drawn = true;
      var cv = P.el.querySelector('canvas'), wpx = P.el.clientWidth || 600, dpr = Math.min(2, window.devicePixelRatio || 1), sc = wpx / P.w * dpr;
      var vp = P.pg.getViewport({ scale: sc }); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      P.pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.catch(function () {});
    };
    return chain.then(function () {
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (ents) { ents.forEach(function (e) { if (e.isIntersecting) { var P = pages[+e.target.getAttribute('data-p')]; draw(P); io.unobserve(e.target); } }); }, { rootMargin: '600px 0px' });
        pages.forEach(function (P) { io.observe(P.el); });
      } else pages.forEach(draw);
      return { pdf: pdf, pages: pages, n: n };
    });
  });
};

/* ================= signature maker (draw or type), on a sheet ================= */
ES.pad = function (kind, name, prev) {
  return new Promise(function (res) {
    var isSig = kind === 'sig', init = String(name || '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').toUpperCase().slice(0, 4);
    TK.dlg('<span class="eyebrow">' + (isSig ? 'Your signature' : 'Your initials') + '</span><h2>' + (isSig ? 'Sign here' : 'Add your initials') + '</h2>'
      + '<div class="es-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-pt="draw">Draw</button><button type="button" role="tab" aria-selected="false" data-pt="type">Type</button></div>'
      + '<div data-pp="draw"><div class="es-padbox"><canvas id="esCv" aria-label="Draw your ' + (isSig ? 'signature' : 'initials') + ' with your finger or mouse"></canvas><span class="es-padln"></span><span class="es-padhint">' + (isSig ? 'Sign with your finger' : 'Initials') + '</span></div>'
      + '<div class="es-padrow"><span class="es-inks"><button type="button" class="on" data-ink="#111111" style="background:#111" aria-label="Black ink"></button><button type="button" data-ink="#1d3a8a" style="background:#1d3a8a" aria-label="Blue ink"></button></span><button type="button" class="lnk" data-clear>Clear</button></div></div>'
      + '<div data-pp="type" hidden><div class="fld" style="text-align:left"><label for="esTy">Type your ' + (isSig ? 'full name' : 'initials') + '</label><input id="esTy" maxlength="60" value="' + esc(isSig ? name || '' : init) + '" autocomplete="off"></div><div class="es-fonts">' + FONTS.map(function (f, i) { return '<button type="button" data-font="' + f[0] + '" aria-pressed="' + (i ? 'false' : 'true') + '" style="font-family:\'' + f[0] + '\'">' + esc((isSig ? name : init) || 'Your name') + '</button>'; }).join('') + '</div></div>'
      + (prev ? '<button type="button" class="btn line sm" data-prev style="margin-top:12px">Use the one I just made</button>' : '')
      + '<p class="fine" style="margin-top:12px">By tapping “Use this”, you agree this is your ' + (isSig ? 'signature' : 'initials') + ' for this document.</p>'
      + '<div class="cta-row"><button type="button" class="btn grad" data-use>Use this</button><button type="button" class="btn line" data-cancel>Cancel</button></div>');
    var box = $('#dlgIn'), cv = $('#esCv', box), cx = cv.getContext('2d'), tab = 'draw', ink = '#111111', font = FONTS[0][0], strokes = [], cur = null, done = false;
    var size = function () { var r = cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0); redraw(); };
    var seg = function (a, b, c, w) { cx.lineWidth = w; cx.beginPath(); cx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); cx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); cx.stroke(); };
    var redraw = function () { var r = cv.getBoundingClientRect(); cx.clearRect(0, 0, r.width, r.height); cx.lineCap = 'round'; cx.lineJoin = 'round';
      strokes.forEach(function (s) { cx.strokeStyle = ink; cx.fillStyle = ink; if (s.length === 1) { cx.beginPath(); cx.arc(s[0].x, s[0].y, 1.7, 0, 7); cx.fill(); } for (var i = 1; i < s.length; i++) seg(s[Math.max(0, i - 2)], s[i - 1], s[i], s[i].w); });
      $('.es-padhint', box).hidden = strokes.length > 0; };
    requestAnimationFrame(size);
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} var r = cv.getBoundingClientRect(); cur = [{ x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp, w: 2.5 }]; strokes.push(cur); redraw(); });
    cv.addEventListener('pointermove', function (e) { if (!cur) return; var r = cv.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }, l = cur[cur.length - 1], dist = Math.hypot(p.x - l.x, p.y - l.y); if (dist < 1.2) return;
      var v = dist / Math.max(1, p.t - l.t), pr = e.pressure && e.pointerType === 'pen' ? e.pressure : 0; p.w = pr ? 1 + pr * 3.2 : Math.max(1.2, Math.min(3.5, 3.7 - v * 1.6)); p.w = l.w * .6 + p.w * .4; cur.push(p);
      cx.strokeStyle = ink; cx.lineCap = 'round'; var n = cur.length; seg(cur[Math.max(0, n - 3)], cur[n - 2], cur[n - 1], p.w); });
    var end = function () { cur = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    var trim = function (c) { var x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, a = c.width, b = c.height, C = 0, D = 0;
      for (var y = 0; y < c.height; y++) for (var X = 0; X < c.width; X++) if (d[(y * c.width + X) * 4 + 3] > 20) { if (X < a) a = X; if (X > C) C = X; if (y < b) b = y; if (y > D) D = y; }
      if (C <= a || D <= b) return null; var p = 8, o = document.createElement('canvas'), k = Math.min(1, 900 / (C - a + p * 2)); o.width = Math.round((C - a + p * 2) * k); o.height = Math.round((D - b + p * 2) * k);
      o.getContext('2d').drawImage(c, a - p, b - p, C - a + p * 2, D - b + p * 2, 0, 0, o.width, o.height); return { img: o.toDataURL('image/png'), ar: o.width / o.height }; };
    var make = function () {
      if (tab === 'draw') return strokes.length ? trim(cv) : null;
      var t = ($('#esTy', box).value || '').trim(); if (!t) return null;
      var c = document.createElement('canvas'); c.width = 1500; c.height = 380; var x = c.getContext('2d'); x.fillStyle = ink; x.font = (font === 'Caveat' ? 200 : 170) + 'px \'' + font + '\''; x.textBaseline = 'middle'; x.fillText(t, 30, 200); return trim(c);
    };
    var finish = function (v) { if (done) return; done = true; box.removeEventListener('click', onClick); var d = $('#dlg'); if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } res(v); };
    var onClick = function (e) {
      var t = e.target.closest('[data-pt]'); if (t) { tab = t.getAttribute('data-pt'); $$('[data-pt]', box).forEach(function (b) { b.setAttribute('aria-selected', b === t ? 'true' : 'false'); }); $$('[data-pp]', box).forEach(function (p) { p.hidden = p.getAttribute('data-pp') !== tab; }); if (tab === 'draw') requestAnimationFrame(size); else fontsReady().then(function () { $$('[data-font]', box).forEach(function (b) { b.textContent = $('#esTy', box).value || 'Your name'; }); }); return; }
      var i = e.target.closest('[data-ink]'); if (i) { ink = i.getAttribute('data-ink'); $$('[data-ink]', box).forEach(function (b) { b.classList.toggle('on', b === i); }); redraw(); return; }
      if (e.target.closest('[data-clear]')) { strokes = []; redraw(); return; }
      var f = e.target.closest('[data-font]'); if (f) { font = f.getAttribute('data-font'); $$('[data-font]', box).forEach(function (b) { b.setAttribute('aria-pressed', b === f ? 'true' : 'false'); }); return; }
      if (e.target.closest('[data-prev]')) return finish(prev);
      if (e.target.closest('[data-use]')) { var o = make(); if (!o) { TK.toast(tab === 'draw' ? 'Sign in the box first' : 'Type your name first'); return; } return finish(o); }
      if (e.target.closest('[data-cancel]')) return finish(null);
    };
    box.addEventListener('click', onClick);
    $('#esTy', box).addEventListener('input', function (e) { $$('[data-font]', box).forEach(function (b) { b.textContent = e.target.value || 'Your name'; }); });
    $('#dlg').addEventListener('close', function () { finish(null); }, { once: true });
    fontsReady();
  });
};

/* ================= the signed copy: stamp every box + an audit certificate page ================= */
/* A box is stored as fractions of the page as shown (pdf.js viewport, rotation included). place() turns a point on the
   shown page into PDF space, so the stamp lands upright on rotated pages too. */
function frame(page) {
  var cb = page.getCropBox ? page.getCropBox() : { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() };
  var r = ((page.getRotation().angle % 360) + 360) % 360;
  return { x0: cb.x, y0: cb.y, W: cb.width, H: cb.height, r: r, dw: r % 180 ? cb.height : cb.width, dh: r % 180 ? cb.width : cb.height };
}
function toPdf(F, u, v) {   // u,v = fractions across/down the shown page
  if (F.r === 90) return { x: F.x0 + v * F.W, y: F.y0 + u * F.H };
  if (F.r === 180) return { x: F.x0 + (1 - u) * F.W, y: F.y0 + v * F.H };
  if (F.r === 270) return { x: F.x0 + (1 - v) * F.W, y: F.y0 + (1 - u) * F.H };
  return { x: F.x0 + u * F.W, y: F.y0 + (1 - v) * F.H };
}
ES.assemble = function (origBytes, P) {
  return ES.libs().then(function () { return PDFLib.PDFDocument.load(origBytes, { ignoreEncryption: true }); }).then(function (doc) {
    var L = PDFLib, font, bold, pages = doc.getPages(), vals = {}, who = {};
    P.people.forEach(function (p) { Object.keys(p.vals || {}).forEach(function (k) { vals[k] = p.vals[k]; }); who[p.idx] = p; });
    var ok = function (f, s) { try { f.encodeText(s); return true; } catch (e) { return false; } };
    var safe = function (f, s) { s = String(s == null ? '' : s); if (ok(f, s)) return s; return s.split('').map(function (c) { return ok(f, c) ? c : '?'; }).join(''); };
    var textImg = function (t, px) { var c = document.createElement('canvas'), s = 4; var x = c.getContext('2d'); x.font = px * s + 'px Arial, sans-serif'; c.width = Math.ceil(x.measureText(t).width + 8); c.height = Math.ceil(px * s * 1.35); x = c.getContext('2d'); x.font = px * s + 'px Arial, sans-serif'; x.fillStyle = '#111118'; x.textBaseline = 'top'; x.fillText(t, 4, px * s * .12); return c.toDataURL('image/png'); };
    return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold)]).then(function (fs) {
      font = fs[0]; bold = fs[1];
      var jobs = P.fields.map(function (f) {
        var page = pages[f.p]; if (!page) return null;
        var F = frame(page), v = vals[f.id], bw = f.w * F.dw, bh = f.h * F.dh, rot = L.degrees(F.r);
        var at = function (u, vv) { return toPdf(F, u, vv); };   // bottom-left of what we draw, in shown-page fractions
        if (f.t === 'sig' || f.t === 'init') {
          if (!v) return null;
          return doc.embedPng(v).then(function (im) {
            var ar = im.width / im.height, w = bw, h = w / ar; if (h > bh) { h = bh; w = h * ar; }
            var ou = f.x + (f.t === 'init' ? (bw - w) / 2 : 0) / F.dw, ov = f.y + (bh - h) / 2 / F.dh;
            var p = at(ou, ov + h / F.dh); page.drawImage(im, { x: p.x, y: p.y, width: w, height: h, rotate: rot });
          });
        }
        if (f.t === 'check') {
          if (!v) return null;
          var s = Math.min(bw, bh), c0 = at(f.x + (bw - s) / 2 / F.dw, f.y + (bh - s) / 2 / F.dh + s / F.dh);
          var pt = function (a, b) { var q = at(f.x + ((bw - s) / 2 + a * s) / F.dw, f.y + ((bh - s) / 2 + b * s) / F.dh); return q; };
          var A = pt(.18, .52), B = pt(.42, .76), C = pt(.84, .22), th = Math.max(.8, s * .12);
          page.drawLine({ start: A, end: B, thickness: th, color: L.rgb(.07, .07, .1) }); page.drawLine({ start: B, end: C, thickness: th, color: L.rgb(.07, .07, .1) });
          return c0 && null;
        }
        var txt = f.t === 'date' ? (who[f.who] && who[f.who].signedDate) || v || '' : String(v == null ? '' : v);
        if (!txt) return null;
        var size = Math.min(12, bh * .62);
        if (ok(font, txt)) {
          while (size > 5 && font.widthOfTextAtSize(txt, size) > bw - 2) size -= .5;
          var b0 = at(f.x + 1.5 / F.dw, f.y + (bh / 2 + size * .36) / F.dh);
          page.drawText(txt, { x: b0.x, y: b0.y, size: size, font: font, color: L.rgb(.07, .07, .1), rotate: rot });
          return null;
        }
        return doc.embedPng(textImg(txt, 28)).then(function (im) {
          var h = size * 1.3, w = h * im.width / im.height; if (w > bw - 2) { w = bw - 2; h = w * im.height / im.width; }
          var p = at(f.x + 1.5 / F.dw, f.y + (bh + h) / 2 / F.dh); page.drawImage(im, { x: p.x, y: p.y, width: w, height: h, rotate: rot });
        });
      });
      return Promise.all(jobs);
    }).then(function () {
      /* ---- audit certificate ---- */
      var W = 595.28, H = 841.89, M = 48, pg, y;
      var ink = L.rgb(.08, .08, .11), mut = L.rgb(.38, .38, .44), line = L.rgb(.86, .86, .9), acc = L.rgb(.55, .33, .97);
      var newPage = function () { pg = doc.addPage([W, H]); y = H - M; pg.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: acc }); };
      var need = function (h) { if (y - h < M + 30) { foot(); newPage(); } };
      var wrap = function (f, s, size, maxW) { var words = safe(f, s).split(/\s+/), out = [], cur = ''; words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(t, size) > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out.length ? out : ['']; };
      var text = function (s, o) { o = o || {}; var f = o.b ? bold : font, size = o.s || 9.5, lines = wrap(f, s, size, o.w || W - 2 * M - (o.x || 0)); lines.forEach(function (l) { need(size + 4); pg.drawText(l, { x: M + (o.x || 0), y: y - size, size: size, font: f, color: o.c || ink }); y -= size + (o.gap || 4); }); };
      var kv = function (k, v) { need(14); pg.drawText(safe(font, k), { x: M, y: y - 9.5, size: 9, font: font, color: mut }); var lines = wrap(font, v, 9.5, W - 2 * M - 130); lines.forEach(function (l, i) { if (i) need(13); pg.drawText(l, { x: M + 130, y: y - 9.5, size: 9.5, font: font, color: ink }); y -= 13.5; }); };
      var rule = function () { y -= 6; need(8); pg.drawLine({ start: { x: M, y: y }, end: { x: W - M, y: y }, thickness: .8, color: line }); y -= 12; };
      var nPages = 0;
      var foot = function () { nPages++; pg.drawText(safe(font, 'Audit certificate · "' + P.title + '" · document ' + P.id), { x: M, y: 26, size: 7.5, font: font, color: mut }); pg.drawText('SMR Toolkit e-signatures · smrgraphics.co.uk/toolkit', { x: W - M - font.widthOfTextAtSize('SMR Toolkit e-signatures · smrgraphics.co.uk/toolkit', 7.5), y: 26, size: 7.5, font: font, color: mut }); };
      newPage();
      text('AUDIT CERTIFICATE', { b: 1, s: 9, c: acc, gap: 6 });
      text(P.title || 'Document', { b: 1, s: 18, gap: 6 });
      text('This page records how and when this document was signed electronically. It forms part of the signed document.', { c: mut, s: 9.5, gap: 10 });
      kv('Document', (P.title || 'Document') + ' (ID ' + P.id + ', ' + P.pages + ' page' + (P.pages === 1 ? '' : 's') + ' before this certificate)');
      kv('Original fingerprint', 'SHA-256 ' + P.hashOrig);
      kv('Sent by', [P.sender.name, P.sender.biz, P.sender.email].filter(Boolean).join(', '));
      kv('Sent', P.sent); kv('Completed', P.done);
      rule();
      var sigImgs = {};
      return Promise.all(P.people.map(function (p) { var f = P.fields.filter(function (x) { return x.who === p.idx && x.t === 'sig'; })[0]; var v = f && p.vals[f.id]; return v ? doc.embedPng(v).then(function (im) { sigImgs[p.idx] = im; }) : null; })).then(function () {
        text('Signers', { b: 1, s: 12, gap: 8 });
        P.people.forEach(function (p) {
          need(110);
          var top = y, im = sigImgs[p.idx];
          text(p.name, { b: 1, s: 11, gap: 5 });
          kv('Email', p.email || 'Not given'); if (p.phone) kv('Mobile', p.phone);
          kv('Identity check', p.verified); kv('Opened', p.viewed || ''); kv('Agreed to sign electronically', p.consent || ''); kv('Signed', p.signed); kv('IP address', p.ip || ''); kv('Device', p.device || '');
          if (im) { var bw = 150, bh = 44, ar = im.width / im.height, w = bw, h = w / ar; if (h > bh) { h = bh; w = h * ar; } pg.drawRectangle({ x: W - M - bw - 8, y: top - bh - 16, width: bw + 8, height: bh + 12, borderColor: line, borderWidth: .8 }); pg.drawImage(im, { x: W - M - bw - 4 + (bw - w) / 2, y: top - bh - 10 + (bh - h) / 2, width: w, height: h }); }
          y -= 6;
        });
        rule();
        text('History', { b: 1, s: 12, gap: 8 });
        P.events.forEach(function (e) { need(14); var l = wrap(font, e.what + (e.who ? ' · ' + e.who : '') + (e.ip ? ' · IP ' + e.ip : ''), 9, W - 2 * M - 150); pg.drawText(safe(font, e.when), { x: M, y: y - 9, size: 8.5, font: font, color: mut }); l.forEach(function (t, i) { if (i) need(12); pg.drawText(t, { x: M + 150, y: y - 9, size: 9, font: font, color: ink }); y -= 12.5; }); });
        rule();
        text('Each signer opened the document from a private link sent only to them, agreed to sign electronically and applied their signature themselves. The original fingerprint above identifies the document they were shown. The fingerprint of this signed copy is recorded by SMR Toolkit and emailed to every signer.', { c: mut, s: 8.5 });
        foot();
        return doc.save();
      });
    });
  });
};

/* ================= owner: the tool ================= */
TK.reg('esign', { name: 'Send for signature', line: 'Get contracts, quotes and forms signed online. Free e-signatures.', cta: 'Send a document', why: 'Create your free account to send documents for signature and keep every signed copy.', icon: 'sign', group: 'docs', tint: 'm', render: function (q) {
  if (q.d) return openDoc(+q.d);
  list();
} });

function head(lede) { return TK.toolHead('Paperwork', 'Send for signature', lede || 'Send a PDF, choose who signs and where. They sign on their phone in a minute, and everyone gets the signed copy.'); }

function list() {
  var t = TK.render(head() + '<div class="tbody stack" id="esL"><div class="box" style="text-align:center;color:var(--mut)">Loading…</div></div>');
  ES.api('es_list').then(function (j) {
    ES.me = j.me; ES.mail = j.mail;
    var left = Math.max(0, j.limit - j.used), docs = j.docs || [];
    var h = '<label class="es-drop" id="esDrop"><input type="file" accept="application/pdf,.pdf" id="esF" hidden>' + icon('sign') + '<b>Choose a PDF to send</b><span>or drop it here · up to 10 MB</span></label>'
      + '<p class="fine">' + left + ' of ' + j.limit + ' free sends left this month.' + (ES.mock() ? ' <b>Preview:</b> everything stays in this browser.' : '') + '</p>';
    if (docs.length) {
      h += '<div class="box stack"><h3>Your documents</h3><div class="es-docs">' + docs.map(function (d) {
        var signed = d.people.filter(function (p) { return p.status === 'signed'; }).length;
        var sub = d.status === 'draft' ? 'Draft, not sent' : d.status === 'out' ? signed + ' of ' + d.people.length + ' signed' : d.status === 'done' ? 'Signed ' + when(d.done) : STAT[d.status];
        return '<a class="es-doc" href="#tool=esign?d=' + d.id + '"><span class="es-dic ' + d.status + '">' + icon(d.status === 'done' ? 'check' : 'sign') + '</span><span class="t"><b>' + esc(d.title || 'Untitled') + '</b><span>' + esc(sub) + ' · ' + esc(d.people.map(function (p) { return p.name; }).filter(Boolean).join(', ') || 'No signers yet') + '</span></span><span class="es-st ' + d.status + '">' + STAT[d.status] + '</span></a>';
      }).join('') + '</div></div>';
    }
    h += '<div class="box"><h3>How it works</h3><ol class="steps2"><li><b>Upload</b> the PDF: a contract, quote, agreement or form.</li><li><b>Add who signs</b> and drop signature, name and date boxes where each person signs.</li><li><b>Send.</b> They get a private link by email or WhatsApp and sign on any phone. No account or app needed.</li><li><b>Done.</b> Everyone gets the signed PDF with an audit certificate showing who signed, when and from where.</li></ol></div>'
      + '<div class="box"><h3>Is it legal?</h3><p class="fine" style="text-align:left">In England and Wales, an electronic signature is valid for most everyday agreements: contracts, quotes, terms, consent forms and loan agreements between people. Use paper (and a witness) for deeds, wills, lasting powers of attorney and property transfers. If a document matters a lot, ask a solicitor.</p></div>'
      + TK.pro('', 'Want your own contract written?', 'we can turn your quotes and terms into a clean template you can send again and again.', 'Ask us a question', 'Hi SMR! I\'d like help with a contract or quote template I can send for signature.');
    var L = $('#esL', t); L.innerHTML = h;
    var inp = $('#esF', L), drop = $('#esDrop', L);
    inp.onchange = function () { if (inp.files[0]) upload(inp.files[0]); };
    ['dragover', 'dragenter'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); if (ev === 'drop' && e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]); }); });
  }).catch(function (e) { $('#esL', t).innerHTML = '<div class="msg bad">' + esc(TK.err(e)) + '</div>'; });
}

function upload(file) {
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) { TK.toast('Choose a PDF file'); return; }
  if (file.size > 10485760) { TK.toast('That PDF is over 10 MB'); return; }
  var drop = $('#esDrop'); if (drop) drop.innerHTML = '<b>Opening ' + esc(file.name) + '…</b>';
  file.arrayBuffer().then(function (buf) {
    return ES.libs().then(function () { return pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }).then(function (pdf) {
      var n = pdf.numPages; if (n > 60) throw { error: 'That PDF has more than 60 pages. Send just the pages that need signing.' };
      return ES.api('es_new', null, { name: file.name, pages: n }, buf);
    });
  }).then(function (j) { TK.go('#tool=esign?d=' + j.doc.id); })
    .catch(function (e) { TK.toast((e && e.error) || 'That PDF couldn\'t be opened. It may be password-protected.'); list(); });
}

function openDoc(id) {
  var t = TK.render(head(' ') + '<div class="tbody stack"><div class="box" style="text-align:center;color:var(--mut)">Opening…</div></div>');
  ES.api('es_get', null, { id: id }).then(function (j) { ES.mail = j.mail; if (!ES.me) ES.me = { name: TK.S.user ? TK.S.user.name : '', email: TK.S.user ? TK.S.user.email : '' }; return j.doc.status === 'draft' ? editor(j.doc) : detail(j.doc); })
    .catch(function (e) { TK.render(head() + '<div class="tbody stack"><div class="msg bad">' + esc(TK.err(e)) + '</div><a class="btn line" href="#tool=esign">Back to my documents</a></div>'); });
}

/* ---------- editor (draft) ---------- */
function editor(D) {
  var S = { D: D, who: 0, tool: 'sig', sel: null, people: D.people.length ? D.people.map(function (p) { return { name: p.name, email: p.email || '', phone: p.phone || '' }; }) : [{ name: '', email: '', phone: '' }], fields: D.fields || [], P: null };
  var t = TK.render('<div class="tkback"><div class="wrap"><a class="back" href="#tool=esign">' + icon('back') + 'My documents</a></div></div><div class="wrap c tool"><span class="eyebrow">Send for signature</span><h1 class="es-h1">' + esc(D.title || 'Untitled') + '</h1><p class="lede">' + D.pages + ' page' + (D.pages === 1 ? '' : 's') + ' · draft, saved as you go</p></div>'
    + '<div class="tbody wide stack es-ed">'
    + '<section class="box stack"><h3><span class="es-num">1</span> Who\'s signing?</h3><div id="esPeople" class="stack"></div>'
    + '<div class="chips c"><button type="button" class="chip" id="esAdd">' + icon('plus') + 'Add someone</button><button type="button" class="chip" id="esMe">' + icon('user') + 'Add me</button></div>'
    + '<label class="chk"><input type="checkbox" id="esOrd"' + (D.ordered ? ' checked' : '') + '> <span>Sign one after another, in this order <span class="opt">(otherwise everyone can sign at once)</span></span></label>'
    + (ES.mail ? '<label class="chk"><input type="checkbox" id="esCode"' + (D.code !== 0 ? ' checked' : '') + '> <span>Ask each signer for a code we email them <span class="opt">(proves it\'s really them; recommended)</span></span></label>' : '')
    + '</section>'
    + '<section class="box stack"><h3><span class="es-num">2</span> Place the boxes</h3><p class="fine">Pick who it\'s for and what kind of box, then tap the page where it goes. Drag to move, pull the corner to resize.</p>'
    + '<div class="es-tool"><div class="es-who" id="esWho"></div><div class="segs" id="esTypes">' + Object.keys(TYPES).map(function (k) { return '<button type="button" class="seg" role="tab" data-ty="' + k + '" aria-selected="' + (k === 'sig') + '">' + icon(TYPES[k][1]) + TYPES[k][0] + '</button>'; }).join('') + '</div></div>'
    + '<div class="es-selbar" id="esSel" hidden></div>'
    + '<div class="es-doc-v" id="esPages"><div class="es-wait">Opening the document…</div></div></section>'
    + '<section class="box stack"><h3><span class="es-num">3</span> Message</h3>'
    + '<div class="fld"><label for="esT">Document name</label><input id="esT" maxlength="120" value="' + esc(D.title || '') + '"></div>'
    + '<div class="fld"><label for="esM">Message to signers <span class="opt">(optional)</span></label><textarea id="esM" maxlength="600" placeholder="Hi, here\'s the agreement we talked about. Any questions, just call me.">' + esc(D.msg || '') + '</textarea></div></section>'
    + '<div class="msg bad" id="esErr"></div>'
    + '<div class="es-send"><button type="button" class="btn grad" id="esGo">' + icon('share') + (ES.mail ? 'Send for signature' : 'Get the signing links') + '</button><span class="svst" data-svk="es">Draft saved</span></div>'
    + '<p class="fine"><button type="button" class="lnk" id="esDel">Delete this draft</button></p>'
    + '</div>');
  var saveT, saving = Promise.resolve();
  var save = function (now) {
    clearTimeout(saveT); $$('[data-svk="es"]', t).forEach(function (e) { e.textContent = 'Saving…'; });
    var go = function () { saving = saving.then(function () { return ES.api('es_save', { id: D.id, title: $('#esT', t).value, msg: $('#esM', t).value, ordered: $('#esOrd', t).checked, code: $('#esCode', t) ? $('#esCode', t).checked : true, people: S.people, fields: S.fields }); })
      .then(function (j) { S.D = D = j.doc; $$('[data-svk="es"]', t).forEach(function (e) { e.textContent = 'Draft saved'; }); }).catch(function (e) { $$('[data-svk="es"]', t).forEach(function (el) { el.textContent = 'Couldn\'t save: ' + TK.err(e); }); }); return saving; };
    if (now) return go(); saveT = setTimeout(go, 700); return saving;
  };
  /* people */
  var drawPeople = function () {
    $('#esPeople', t).innerHTML = S.people.map(function (p, i) {
      return '<div class="es-person" style="--c:' + col(i) + '"><span class="es-dot">' + (i + 1) + '</span><div class="es-pf"><div class="fld"><label for="pn' + i + '">Name</label><input id="pn' + i + '" data-pk="name" data-pi="' + i + '" value="' + esc(p.name) + '" maxlength="80" autocomplete="off" placeholder="Their full name"></div>'
        + '<div class="fld"><label for="pe' + i + '">Email ' + (ES.mail ? '' : '<span class="opt">(optional)</span>') + '</label><input id="pe' + i + '" data-pk="email" data-pi="' + i + '" type="email" inputmode="email" value="' + esc(p.email) + '" maxlength="120" autocomplete="off" placeholder="name@example.com"></div>'
        + '<div class="fld"><label for="pm' + i + '">Mobile <span class="opt">(for WhatsApp, optional)</span></label><input id="pm' + i + '" data-pk="phone" data-pi="' + i + '" type="tel" inputmode="tel" value="' + esc(p.phone) + '" maxlength="20" autocomplete="off" placeholder="07…"></div></div>'
        + '<div class="es-pact">' + (i ? '<button type="button" class="es-ib" data-up="' + i + '" aria-label="Move up">' + icon('up') + '</button>' : '') + (S.people.length > 1 ? '<button type="button" class="es-ib" data-rm="' + i + '" aria-label="Remove ' + esc(p.name || 'this signer') + '">' + icon('x') + '</button>' : '') + '</div></div>';
    }).join('');
    drawWho();
  };
  var drawWho = function () {
    if (S.who >= S.people.length) S.who = 0;
    $('#esWho', t).innerHTML = '<span class="lbl2">Boxes for</span><div class="chips">' + S.people.map(function (p, i) { return '<button type="button" class="chip es-wc" data-who="' + i + '" aria-pressed="' + (i === S.who) + '" style="--c:' + col(i) + '"><i></i>' + esc(p.name || 'Signer ' + (i + 1)) + '</button>'; }).join('') + '</div>';
    drawFields();
  };
  $('#esPeople', t).addEventListener('input', function (e) { var k = e.target.getAttribute('data-pk'); if (!k) return; S.people[+e.target.getAttribute('data-pi')][k] = e.target.value; if (k === 'name') { $$('.es-wc', t).forEach(function (b, i) { b.lastChild.textContent = S.people[i].name || 'Signer ' + (i + 1); }); } save(); });
  $('#esPeople', t).addEventListener('click', function (e) {
    var rm = e.target.closest('[data-rm]'), up = e.target.closest('[data-up]');
    if (rm) { var i = +rm.getAttribute('data-rm'); S.people.splice(i, 1); S.fields = S.fields.filter(function (f) { return f.who !== i; }).map(function (f) { if (f.who > i) f.who--; return f; }); drawPeople(); save(); }
    if (up) { var j = +up.getAttribute('data-up'), a = S.people[j]; S.people[j] = S.people[j - 1]; S.people[j - 1] = a; S.fields.forEach(function (f) { if (f.who === j) f.who = j - 1; else if (f.who === j - 1) f.who = j; }); drawPeople(); save(); }
  });
  $('#esAdd', t).onclick = function () { if (S.people.length >= 10) { TK.toast('Up to 10 signers'); return; } S.people.push({ name: '', email: '', phone: '' }); S.who = S.people.length - 1; drawPeople(); var ins = $$('[data-pk="name"]', t); ins[ins.length - 1].focus(); save(); };
  $('#esMe', t).onclick = function () { var me = ES.me || {}; if (S.people.some(function (p) { return p.email && p.email === me.email; })) { TK.toast('You\'re already on the list'); return; } var blank = S.people.filter(function (p) { return !p.name && !p.email; })[0]; if (blank) { blank.name = me.name || ''; blank.email = me.email || ''; } else S.people.push({ name: me.name || '', email: me.email || '', phone: '' }); drawPeople(); save(); };
  $('#esWho', t).addEventListener('click', function (e) { var b = e.target.closest('[data-who]'); if (!b) return; S.who = +b.getAttribute('data-who'); drawWho(); });
  $('#esTypes', t).addEventListener('click', function (e) { var b = e.target.closest('[data-ty]'); if (!b) return; S.tool = b.getAttribute('data-ty'); $$('[data-ty]', t).forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); });
  ['esT', 'esM'].forEach(function (k) { $('#' + k, t).addEventListener('input', function () { if (k === 'esT') $('.es-h1', t).textContent = this.value || 'Untitled'; save(); }); });
  $('#esOrd', t).onchange = function () { save(); };
  if ($('#esCode', t)) $('#esCode', t).onchange = function () { save(); };
  /* fields on the pages */
  var SIZE = { sig: [.3, .055], init: [.1, .045], name: [.3, .032], date: [.18, .032], text: [.3, .032], check: [.035, 0] };
  var drawFields = function () {
    if (!S.P) return;
    S.P.pages.forEach(function (pg, pi) {
      var lay = pg.el.querySelector('.es-lay');
      lay.innerHTML = S.fields.filter(function (f) { return f.p === pi; }).map(function (f) {
        return '<div class="es-f' + (S.sel === f.id ? ' sel' : '') + '" data-f="' + f.id + '" style="--c:' + col(f.who) + ';left:' + f.x * 100 + '%;top:' + f.y * 100 + '%;width:' + f.w * 100 + '%;height:' + f.h * 100 + '%"><span>' + (f.t === 'check' ? '✓' : esc(f.label || TYPES[f.t][0])) + '</span><i class="es-rs" data-rs></i></div>';
      }).join('');
    });
    var sel = S.fields.filter(function (f) { return f.id === S.sel; })[0], bar = $('#esSel', t);
    bar.hidden = !sel;
    if (sel) bar.innerHTML = '<span class="es-dot" style="--c:' + col(sel.who) + '">' + (sel.who + 1) + '</span><b>' + TYPES[sel.t][0] + ' for ' + esc(S.people[sel.who] ? S.people[sel.who].name || 'Signer ' + (sel.who + 1) : '') + '</b>'
      + (sel.t === 'text' || sel.t === 'check' ? '<label class="chk sm"><input type="checkbox" data-req' + (sel.req ? ' checked' : '') + '> <span>Must be ' + (sel.t === 'check' ? 'ticked' : 'filled in') + '</span></label>' : '')
      + (sel.t === 'text' ? '<input class="es-lab" data-lab maxlength="40" placeholder="Label, e.g. Job title" value="' + esc(sel.label || '') + '">' : '')
      + '<button type="button" class="btn line sm" data-dup>Copy</button><button type="button" class="btn line sm" data-del>' + icon('bin') + 'Remove</button>';
  };
  var pageOf = function (el) { return el.closest('.es-page'); };
  var dragging = null;
  var onDown = function (e) {
    var fe = e.target.closest('.es-f'), pageEl = pageOf(e.target);
    if (!pageEl) return;
    var r = pageEl.getBoundingClientRect(), pi = +pageEl.getAttribute('data-p');
    if (fe) {
      e.preventDefault(); var f = S.fields.filter(function (x) { return x.id === fe.getAttribute('data-f'); })[0]; if (!f) return;
      S.sel = f.id; drawFields(); var nf = $('[data-f="' + f.id + '"]', t);
      dragging = { f: f, rs: !!e.target.closest('[data-rs]'), sx: e.clientX, sy: e.clientY, x: f.x, y: f.y, w: f.w, h: f.h, r: r, moved: false, el: nf };
      try { pageEl.setPointerCapture(e.pointerId); } catch (x) {}
      return;
    }
    S.downAt = { x: e.clientX, y: e.clientY, pi: pi, r: r, t: Date.now() };
  };
  var onMove = function (e) {
    if (!dragging) return; e.preventDefault();
    var d = dragging, dx = (e.clientX - d.sx) / d.r.width, dy = (e.clientY - d.sy) / d.r.height; if (Math.abs(dx) + Math.abs(dy) > .003) d.moved = true;
    if (d.rs) { d.f.w = Math.max(.02, Math.min(1 - d.f.x, d.w + dx)); d.f.h = d.f.t === 'check' ? d.f.w * d.r.width / d.r.height : Math.max(.015, Math.min(1 - d.f.y, d.h + dy)); }
    else { d.f.x = Math.max(0, Math.min(1 - d.f.w, d.x + dx)); d.f.y = Math.max(0, Math.min(1 - d.f.h, d.y + dy)); }
    d.el.style.left = d.f.x * 100 + '%'; d.el.style.top = d.f.y * 100 + '%'; d.el.style.width = d.f.w * 100 + '%'; d.el.style.height = d.f.h * 100 + '%';
  };
  var onUp = function (e) {
    if (dragging) { var m = dragging.moved; dragging = null; if (m) save(); return; }
    var a = S.downAt; S.downAt = null; if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 10) return;
    var sz = SIZE[S.tool], w = sz[0], h = S.tool === 'check' ? w * a.r.width / a.r.height : sz[1] * (a.r.width / a.r.height) * 1.3;
    h = Math.min(h, .2);
    var fx = (e.clientX - a.r.left) / a.r.width - w / 2, fy = (e.clientY - a.r.top) / a.r.height - h / 2;
    var f = { id: uid(), t: S.tool, p: a.pi, who: S.who, x: Math.max(0, Math.min(1 - w, fx)), y: Math.max(0, Math.min(1 - h, fy)), w: w, h: h, req: S.tool !== 'check', label: '' };
    S.fields.push(f); S.sel = f.id; drawFields(); save();
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
  };
  var pagesEl = $('#esPages', t);
  pagesEl.addEventListener('pointerdown', onDown); pagesEl.addEventListener('pointermove', onMove); pagesEl.addEventListener('pointerup', onUp); pagesEl.addEventListener('pointercancel', function () { dragging = null; S.downAt = null; });
  $('#esSel', t).addEventListener('click', function (e) {
    var f = S.fields.filter(function (x) { return x.id === S.sel; })[0]; if (!f) return;
    if (e.target.closest('[data-del]')) { S.fields = S.fields.filter(function (x) { return x !== f; }); S.sel = null; drawFields(); save(); }
    if (e.target.closest('[data-dup]')) { var c = Object.assign({}, f, { id: uid(), y: Math.min(1 - f.h, f.y + f.h + .01) }); S.fields.push(c); S.sel = c.id; drawFields(); save(); }
  });
  $('#esSel', t).addEventListener('change', function (e) { var f = S.fields.filter(function (x) { return x.id === S.sel; })[0]; if (f && e.target.hasAttribute('data-req')) { f.req = e.target.checked; save(); } });
  $('#esSel', t).addEventListener('input', function (e) { var f = S.fields.filter(function (x) { return x.id === S.sel; })[0]; if (f && e.target.hasAttribute('data-lab')) { f.label = e.target.value; var sp = $('[data-f="' + f.id + '"] span', t); if (sp) sp.textContent = f.label || TYPES[f.t][0]; save(); } });
  document.addEventListener('keydown', function kd(e) { if (!document.body.contains(t)) { document.removeEventListener('keydown', kd); return; } if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { S.fields = S.fields.filter(function (x) { return x.id !== S.sel; }); S.sel = null; drawFields(); save(); } });
  ES.bytes({ id: D.id }).then(function (b) { return ES.pages(pagesEl, b); }).then(function (P) { S.P = P; drawFields(); }).catch(function (e) { pagesEl.innerHTML = '<div class="msg bad">' + esc(TK.err(e)) + '</div>'; });
  drawPeople();
  /* send */
  $('#esGo', t).onclick = function () {
    var er = $('#esErr', t); er.textContent = '';
    var bad = S.people.map(function (p, i) { if (!p.name.trim()) return 'Add a name for signer ' + (i + 1) + '.'; if (ES.mail && !p.email.trim() && !p.phone.trim()) return 'Add an email or mobile for ' + p.name + ', so they get the link.'; if (!S.fields.some(function (f) { return f.who === i && f.t === 'sig'; })) return (p.name || 'Signer ' + (i + 1)) + ' has no signature box yet. Pick their name above, then tap the page.'; return ''; }).filter(Boolean);
    if (bad.length) { er.textContent = bad[0]; er.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    var withEmail = S.people.filter(function (p) { return p.email; }).length;
    TK.dlg('<span class="eyebrow">Ready to send</span><h2>' + esc($('#esT', t).value || 'This document') + '</h2><p>' + S.people.length + ' signer' + (S.people.length === 1 ? '' : 's') + ': ' + esc(S.people.map(function (p) { return p.name; }).join(', ')) + '. Once it\'s sent it can\'t be changed, only cancelled.</p>'
      + '<div class="cta-row">' + (ES.mail && withEmail ? '<button class="btn grad" data-send="1">' + icon('email') + 'Send by email</button><button class="btn line" data-send="0">Just give me the links</button>' : '<button class="btn grad" data-send="0">Make the signing links</button>') + '<button class="btn line" data-close>Not yet</button></div>'
      + (ES.mail && withEmail ? '<p class="fine" style="margin-top:12px">Either way you can also share each link on WhatsApp.</p>' : '<p class="fine" style="margin-top:12px">You\'ll send each person their own link, by WhatsApp or text.</p>'));
    $('#dlgIn').onclick = function (e) {
      var b = e.target.closest('[data-send]'); if (!b) return;
      TK.busy(b, true, 'Sending…');
      save(true).then(function () { return ES.api('es_send', { id: D.id, email: b.getAttribute('data-send') === '1' }); }).then(function (j) {
        var d = $('#dlg'); if (d.close) d.close();
        TK.toast(j.mailed ? 'Sent to ' + j.mailed + ' by email' : 'Ready to share');
        TK.go('#tool=esign?d=' + D.id + '&sent=1');
      }).catch(function (e) { TK.busy(b, false); var d = $('#dlg'); if (d.close) d.close(); er.textContent = TK.err(e); });
    };
  };
  $('#esDel', t).onclick = function () { if (!confirm('Delete this draft?')) return; ES.api('es_del', { id: D.id }).then(function () { TK.go('#tool=esign'); }); };
}

/* ---------- detail (sent) ---------- */
function detail(D) {
  var signed = D.people.filter(function (p) { return p.status === 'signed'; }).length;
  var wa = function (p) { var n = TK.waNum(p.phone); var msg = 'Hi ' + first(p.name) + ', please sign "' + D.title + '" here. It takes about a minute: ' + ES.signLink(p.link.split('/').pop()); return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg) : 'https://wa.me/?text=' + encodeURIComponent(msg); };
  var tok = function (p) { return (p.link || '').split('/').pop(); };
  var t = TK.render('<div class="tkback"><div class="wrap"><a class="back" href="#tool=esign">' + icon('back') + 'My documents</a></div></div><div class="wrap c tool"><span class="eyebrow">' + STAT[D.status] + '</span><h1>' + esc(D.title || 'Untitled') + '</h1><p class="lede">'
    + (D.status === 'out' ? signed + ' of ' + D.people.length + ' signed · links work until ' + new Date(D.expires * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : D.status === 'done' ? 'Signed by everyone ' + when(D.done) : D.status === 'void' ? 'You cancelled this' + (D.voidWhy ? ': ' + esc(D.voidWhy) : '') : 'Someone declined to sign') + '</p></div>'
    + '<div class="tbody stack">'
    + (D.status === 'done' ? '<div class="box es-done stack">' + icon('check') + '<h3>All signed</h3><div class="cta-row">' + (D.signed ? '<a class="btn grad" href="' + ES.fileURL({ id: D.id, f: 'signed', dl: 1 }) + '" download>' + icon('dl') + 'Download the signed PDF</a><a class="btn line" href="' + ES.fileURL({ id: D.id, f: 'signed' }) + '" target="_blank" rel="noopener">View it</a>' : '<button class="btn grad" id="esMake">Make the signed copy</button>') + '</div>' + (D.signed ? '<p class="fine">Includes the audit certificate. Everyone with an email has been sent a copy.</p>' : '<p class="fine">The signed copy wasn\'t finished on the last signer\'s phone. Make it here in a few seconds.</p>') + '</div>' : '')
    + '<div class="box stack"><h3>Signers</h3><div class="es-ppl">' + D.people.map(function (p) {
      var st = p.status, sub = st === 'signed' ? 'Signed ' + when(p.signed) : st === 'viewed' ? 'Opened ' + ago(p.viewed) : st === 'declined' ? 'Declined' + (p.why ? ': “' + esc(p.why) + '”' : '') : st === 'waiting' ? 'Gets the link when the person before signs' : (p.mailed ? 'Emailed ' + ago(p.mailed) + ', not opened yet' : 'Not opened yet');
      var can = D.status === 'out' && (st === 'sent' || st === 'viewed');
      return '<div class="es-pr" style="--c:' + col(p.idx) + '"><span class="es-dot">' + (p.idx + 1) + '</span><div class="t"><b>' + esc(p.name) + '</b><span>' + esc([p.email, p.phone].filter(Boolean).join(' · ')) + '</span><span class="es-ps ' + st + '">' + sub + '</span></div>'
        + (can ? '<div class="es-pbtns"><button type="button" class="btn line sm" data-copy="' + esc(ES.signLink(tok(p))) + '">' + icon('copy') + 'Copy link</button><a class="btn line sm" href="' + wa(p) + '" target="_blank" rel="noopener">' + icon('wa') + 'WhatsApp</a>'
          + (p.email && ES.mail ? '<button type="button" class="btn line sm" data-' + (p.mailed ? 'remind' : 'mail') + '="' + p.id + '">' + icon(p.mailed ? 'bell' : 'email') + (p.mailed ? 'Remind' : 'Email it') + '</button>' : '')
          + (ES.mock() ? '<a class="btn ink sm" href="#sign=' + tok(p) + '">Open their signing page</a>' : '') + '</div>' : '') + '</div>';
    }).join('') + '</div>' + (ES.mock() && D.status === 'out' ? '<p class="msg info">Preview: “Open their signing page” shows exactly what each person sees. On the live site they get their link by email or WhatsApp.</p>' : '') + '</div>'
    + '<div class="box stack"><h3>The document</h3><div class="cta-row es-row"><a class="btn line sm" href="' + ES.fileURL({ id: D.id, f: 'orig' }) + '" target="_blank" rel="noopener">' + icon('open') + 'View the original</a><button type="button" class="btn line sm" id="esTr">' + icon('trail') + 'History</button>'
    + (D.status === 'out' ? '<button type="button" class="btn line sm" id="esVoid">' + icon('x') + 'Cancel it</button>' : '<button type="button" class="btn line sm" id="esDup">' + icon('redo') + 'Use again</button>') + '<button type="button" class="btn line sm" id="esDelD">' + icon('bin') + 'Delete</button></div>'
    + '<p class="fine">Original fingerprint (SHA-256): <span class="es-hash">' + esc(D.hashOrig) + '</span>' + (D.hashFinal ? '<br>Signed copy: <span class="es-hash">' + esc(D.hashFinal) + '</span>' : '') + '</p></div>'
    + '</div>');
  $('.tbody', t).addEventListener('click', function (e) {
    var m = e.target.closest('[data-mail]'), r = e.target.closest('[data-remind]');
    if (m || r) { var b = m || r; TK.busy(b, true, 'Sending…'); ES.api(m ? 'es_mailone' : 'es_remind', { id: D.id, pid: +b.getAttribute(m ? 'data-mail' : 'data-remind') }).then(function (j) { if (j.error) throw j; TK.toast(m ? 'Emailed' : 'Reminder sent'); detail(j.doc); }).catch(function (x) { TK.busy(b, false); TK.toast(TK.err(x)); }); }
  });
  $('#esTr', t).onclick = function () {
    TK.dlg('<span class="eyebrow">Audit trail</span><h2>History</h2><div class="es-trail">' + D.events.map(function (e) { return '<div><b>' + esc(evText(e.ev, e.detail)) + '</b><span>' + esc(when(e.at)) + (e.who ? ' · ' + esc(e.who) : '') + (e.ip ? ' · IP ' + esc(e.ip) : '') + (e.ua ? ' · ' + esc(e.ua) : '') + '</span></div>'; }).join('') + '</div><div class="cta-row"><button class="btn line" data-close>Close</button></div>');
  };
  if ($('#esVoid', t)) $('#esVoid', t).onclick = function () {
    TK.dlg('<span class="eyebrow">Cancel it</span><h2>Stop collecting signatures?</h2><p>The links stop working straight away. You can send it again with “Use again”.</p><div class="fld" style="text-align:left;margin-top:14px"><label for="esWhy">Reason <span class="opt">(optional, kept in the history)</span></label><input id="esWhy" maxlength="200"></div><div class="cta-row"><button class="btn grad" id="esVoidGo">Cancel it</button><button class="btn line" data-close>Keep it going</button></div>');
    $('#esVoidGo').onclick = function () { ES.api('es_void', { id: D.id, why: $('#esWhy').value }).then(function (j) { var d = $('#dlg'); if (d.close) d.close(); detail(j.doc); }).catch(function (x) { TK.toast(TK.err(x)); }); };
  };
  if ($('#esDup', t)) $('#esDup', t).onclick = function () { ES.api('es_dup', { id: D.id }).then(function (j) { TK.go('#tool=esign?d=' + j.doc.id); }).catch(function (x) { TK.toast(TK.err(x)); }); };
  $('#esDelD', t).onclick = function () { if (!confirm('Delete this document, its signed copy and its history? This can\'t be undone.')) return; ES.api('es_del', { id: D.id }).then(function () { TK.go('#tool=esign'); }); };
  if ($('#esMake', t)) $('#esMake', t).onclick = function () {
    var b = this; TK.busy(b, true, 'Making it…');
    Promise.all([ES.api('es_pieces', null, { id: D.id }), ES.bytes({ id: D.id })]).then(function (r) { return ES.assemble(r[1], r[0].pieces); })
      .then(function (pdf) { return ES.api('es_final', null, { id: D.id }, pdf); }).then(function () { return ES.api('es_get', null, { id: D.id }); }).then(function (j) { detail(j.doc); })
      .catch(function (x) { TK.busy(b, false); TK.toast(TK.err(x)); });
  };
}
function evText(ev, detail) {
  var m = { created: 'Uploaded', sent: 'Sent for signature', emailed: 'Link emailed', reminded: 'Reminder sent', opened: 'Opened', code: 'Code emailed', verified: 'Email code confirmed', consent: 'Agreed to sign electronically', signed: 'Signed', declined: 'Declined', completed: 'Signed by everyone', sealed: 'Signed copy made', void: 'Cancelled', mailed_done: 'Signed copies emailed' };
  return (m[ev] || ev) + (detail ? ': ' + detail : '');
}

/* ================= signer: #sign=<token> ================= */
ES.signer = function (k) {
  var t = TK.render('<div class="wrap c tool es-sg"><span class="eyebrow">Signing</span><h1>Opening your document…</h1></div>');
  ES.api('sv_get', null, { k: k }).then(function (V) { signerView(k, V); }).catch(function (e) {
    TK.render('<div class="wrap c tool es-sg"><span class="eyebrow">Signing</span><h1>Link not working</h1><p class="lede">' + esc(TK.err(e)) + '</p></div><div class="tbody stack"><p class="fine">If you think this is a mistake, ask the person who sent it to send the link again.</p></div>');
  });
};
function signerView(k, V) {
  var me = V.me, title = esc(V.title || 'Document');
  var msgBox = V.msg ? '<div class="es-note"><b>Message from ' + esc(V.from) + '</b><p>' + esc(V.msg) + '</p></div>' : '';
  var shell = function (eb, h1, lede, body) { return TK.render('<div class="wrap c tool es-sg"><span class="eyebrow">' + eb + '</span><h1>' + h1 + '</h1>' + (lede ? '<p class="lede">' + lede + '</p>' : '') + '</div><div class="tbody stack">' + body + '</div>'); };
  var orig = '<a class="btn line sm" href="' + ES.fileURL({ k: k }) + '" target="_blank" rel="noopener">' + icon('open') + 'Read the document</a>';
  if (V.status === 'void') return shell('Cancelled', title, esc(V.from) + ' cancelled this document' + (V.voidWhy ? ': ' + esc(V.voidWhy) : '') + '.', '<p class="fine">There\'s nothing for you to do. If you weren\'t expecting this, contact ' + esc(V.from) + '.</p>');
  if (me.status === 'declined') return shell('Declined', title, 'You declined to sign this. ' + esc(V.from) + ' has been told.', '');
  if (V.status === 'declined') return shell('Stopped', title, 'Someone declined to sign, so this document has been stopped. ' + esc(V.from) + ' may send a new one.', '');
  if (me.status === 'signed') {
    var all = V.status === 'done';
    var s = shell(all ? 'All signed' : 'Signed', all ? 'Everyone has signed' : 'Thanks, ' + esc(first(me.name)) + '. You\'ve signed.', all ? title + ' is complete.' : 'We\'ll email you the signed copy when everyone has signed.',
      '<div class="box es-done stack">' + icon('check') + '<h3>' + title + '</h3>' + (V.signedCopy ? '<div class="cta-row"><a class="btn grad" href="' + ES.fileURL({ k: k, f: 'signed', dl: 1 }) + '" download>' + icon('dl') + 'Download the signed PDF</a><a class="btn line" href="' + ES.fileURL({ k: k, f: 'signed' }) + '" target="_blank" rel="noopener">View it</a></div>' : all ? '<p class="fine" id="esMk">Making the signed copy…</p>' : '<div class="es-ppl">' + V.people.map(function (p) { return '<div class="es-pr" style="--c:' + col(p.idx) + '"><span class="es-dot">' + (p.idx + 1) + '</span><div class="t"><b>' + esc(p.name) + '</b><span class="es-ps ' + p.status + '">' + (p.status === 'signed' ? 'Signed' : 'Still to sign') + '</span></div></div>'; }).join('') + '</div>') + '</div>'
      + '<p class="fine">Signed with SMR Toolkit: free e-signatures for your own business. <a href="#">See the free tools</a></p>');
    return s;
  }
  if (V.expired) return shell('Link ended', title, 'This signing link has run out. Ask ' + esc(V.from) + ' to send it again.', '');
  if (!V.canSign) return shell('Not your turn yet', title, 'Someone needs to sign before you. We\'ll email you as soon as it\'s your turn.', '<div class="cta-row">' + orig + '</div>');
  if (V.needCode) return codeStep(k, V, shell, msgBox);
  signScreen(k, V, msgBox);
}
function codeStep(k, V, shell, msgBox) {
  var t = shell('Signing', esc(V.from) + ' sent you a document to sign', '<b>' + esc(V.title) + '</b>',
    msgBox + '<div class="box stack" style="text-align:center"><h3>First, a quick check it\'s you</h3><p class="fine">We\'ll email a 6-digit code to <b>' + esc(V.maskEmail) + '</b>.</p><button class="btn grad" id="esSend" type="button">' + icon('email') + 'Email me the code</button>'
    + '<div id="esCodeBox" hidden class="stack"><div class="fld"><label for="esC">Code from the email</label><input id="esC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" style="text-align:center;font-size:1.5rem;letter-spacing:.3em"></div><button class="btn grad" type="button" id="esVer">Carry on</button><button class="lnk" type="button" id="esAgain">Send a new code</button></div><div class="msg bad" id="esE"></div></div>'
    + '<p class="fine">Not you? Close this page. Questions about the document? Contact ' + esc(V.from) + (V.fromEmail ? ' at ' + esc(V.fromEmail) : '') + '.</p>');
  var send = function (b) { TK.busy(b, true, 'Sending…'); ES.api('sv_code', { k: k }).then(function (j) { TK.busy(b, false); $('#esSend', t).hidden = true; $('#esCodeBox', t).hidden = false; $('#esC', t).focus(); if (j.preview) TK.toast('Preview code: ' + j.preview); else TK.toast('Code sent. Check your email'); }).catch(function (e) { TK.busy(b, false); $('#esE', t).textContent = TK.err(e); }); };
  $('#esSend', t).onclick = function () { send(this); };
  $('#esAgain', t).onclick = function () { send(this); };
  var ver = function () { var b = $('#esVer', t); TK.busy(b, true, 'Checking…'); ES.api('sv_verify', { k: k, code: $('#esC', t).value }).then(function (V2) { signScreen(k, V2, msgBox); }).catch(function (e) { TK.busy(b, false); $('#esE', t).textContent = TK.err(e); }); };
  $('#esVer', t).onclick = ver;
  $('#esC', t).addEventListener('input', function () { this.value = this.value.replace(/\D/g, ''); if (this.value.length === 6) ver(); });
}
function signScreen(k, V, msgBox) {
  var me = V.me, mine = V.fields.filter(function (f) { return f.who === me.idx; }), vals = {}, sig = null, ini = null;
  mine.forEach(function (f) { if (f.t === 'name') vals[f.id] = me.name; if (f.t === 'date') vals[f.id] = todayUK(); });
  var t = TK.render('<div class="wrap c tool es-sg"><span class="eyebrow">' + esc(V.from) + ' sent you a document to sign</span><h1>' + esc(V.title) + '</h1><p class="lede">Hi ' + esc(first(me.name)) + '. Read it, then fill in the ' + mine.length + ' box' + (mine.length === 1 ? '' : 'es') + ' marked for you.</p></div>'
    + '<div class="tbody wide stack">' + msgBox
    + '<div class="es-doc-v sg" id="esPages"><div class="es-wait">Opening the document…</div></div>'
    + '<p class="fine"><button type="button" class="lnk" id="esDecl">I don\'t want to sign this</button> · <a href="' + ES.fileURL({ k: k }) + '" target="_blank" rel="noopener">Open the PDF</a></p></div>'
    );
  /* the action bar lives on <body> (the screen's entry animation would otherwise pin it inside the page) and goes when the page changes */
  var oldBar = document.getElementById('esBar'); if (oldBar) oldBar.remove();
  var bar = document.createElement('div'); bar.className = 'es-bar'; bar.id = 'esBar';
  bar.innerHTML = '<div class="es-prog"><i id="esPg"></i></div><span id="esCnt"></span><button type="button" class="btn grad" id="esNext">Start</button>';
  document.body.appendChild(bar);
  var dropBar = function () { bar.remove(); window.removeEventListener('hashchange', dropBar); }; window.addEventListener('hashchange', dropBar);
  var P = null;
  var req = function (f) { return f.t === 'sig' || f.t === 'init' || f.t === 'name' || (f.t === 'text' && f.req) || (f.t === 'check' && f.req); };
  var filled = function (f) { var v = vals[f.id]; return f.t === 'check' ? !!v : !!(v && String(v).trim()); };
  var draw = function () {
    if (!P) return;
    P.pages.forEach(function (pg, pi) {
      pg.el.querySelector('.es-lay').innerHTML = V.fields.filter(function (f) { return f.p === pi; }).map(function (f) {
        var pos = 'left:' + f.x * 100 + '%;top:' + f.y * 100 + '%;width:' + f.w * 100 + '%;height:' + f.h * 100 + '%;--c:' + col(f.who);
        if (f.who !== me.idx) { var ov = V.vals[f.id]; return '<div class="es-o" style="' + pos + '">' + (ov && (f.t === 'sig' || f.t === 'init') ? '<img src="' + ov + '" alt="">' : ov && f.t !== 'check' ? '<span>' + esc(ov) + '</span>' : ov ? '<span>✓</span>' : '') + '</div>'; }
        var v = vals[f.id], done = filled(f), cls = 'es-m ' + f.t + (done ? ' done' : '') + (req(f) ? ' req' : '');
        if (f.t === 'sig' || f.t === 'init') return '<button type="button" class="' + cls + '" data-m="' + f.id + '" style="' + pos + '">' + (v ? '<img src="' + v + '" alt="Your ' + (f.t === 'sig' ? 'signature' : 'initials') + '">' : '<span>' + icon('pen') + (f.t === 'sig' ? 'Sign' : 'Initials') + '</span>') + '</button>';
        if (f.t === 'check') return '<button type="button" class="' + cls + '" data-m="' + f.id + '" style="' + pos + '" role="checkbox" aria-checked="' + !!v + '" aria-label="' + esc(f.label || 'Tick box') + '">' + (v ? '✓' : '') + '</button>';
        if (f.t === 'date') return '<div class="' + cls + '" style="' + pos + '"><span>' + esc(v) + '</span></div>';
        return '<input class="' + cls + '" data-m="' + f.id + '" style="' + pos + '" value="' + esc(v || '') + '" placeholder="' + esc(f.label || (f.t === 'name' ? 'Full name' : 'Type here')) + '" aria-label="' + esc(f.label || (f.t === 'name' ? 'Your full name' : 'Text')) + '" maxlength="' + (f.t === 'name' ? 80 : 300) + '">';
      }).join('');
    });
    progress();
  };
  var progress = function () {
    var need = mine.filter(req), d = need.filter(filled).length, all = d === need.length;
    $('#esPg', bar).style.width = (need.length ? d / need.length * 100 : 100) + '%';
    $('#esCnt', bar).textContent = d + ' of ' + need.length + ' done';
    var b = $('#esNext', bar); b.textContent = all ? 'Finish and sign' : d ? 'Next' : 'Start'; b.classList.toggle('fin', all);
  };
  var order = mine.slice().sort(function (a, b) { return a.p - b.p || a.y - b.y || a.x - b.x; });
  var go = function () {
    var nx = order.filter(function (f) { return req(f) && !filled(f); })[0];
    if (!nx) return finish();
    var el = $('[data-m="' + nx.id + '"]', t) || $('.es-page[data-p="' + nx.p + '"]', t);
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(function () { if (el.tagName === 'INPUT') el.focus({ preventScroll: true }); else if (el.matches && el.matches('button.es-m')) { el.classList.add('pulse'); setTimeout(function () { el.classList.remove('pulse'); }, 900); if (nx.t === 'sig' || nx.t === 'init') tapSig(nx); } }, 420); }
  };
  var tapSig = function (f) {
    var have = f.t === 'sig' ? sig : ini;
    var apply = function (o) { if (!o) return; if (f.t === 'sig') sig = o.img; else ini = o.img; mine.forEach(function (x) { if (x.t === f.t) vals[x.id] = o.img; }); draw(); };
    if (have && !vals[f.id]) { vals[f.id] = have; draw(); return; }
    ES.pad(f.t, me.name, have ? { img: have } : null).then(function (o) { if (o) apply(o); });
  };
  var pagesEl = $('#esPages', t);
  pagesEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-m]'); if (!b) return;
    var f = mine.filter(function (x) { return x.id === b.getAttribute('data-m'); })[0]; if (!f) return;
    if (f.t === 'check') { vals[f.id] = vals[f.id] ? 0 : 1; draw(); return; }
    tapSig(f);
  });
  pagesEl.addEventListener('input', function (e) { var id = e.target.getAttribute('data-m'); if (!id) return; vals[id] = e.target.value; e.target.classList.toggle('done', !!e.target.value.trim()); progress(); });
  $('#esNext', bar).onclick = go;
  $('#esDecl', t).onclick = function () {
    TK.dlg('<span class="eyebrow">Decline</span><h2>Don\'t want to sign?</h2><p>' + esc(V.from) + ' will be told, and the document will be stopped for everyone.</p><div class="fld" style="text-align:left;margin-top:14px"><label for="esWhy">Why? <span class="opt">(helps them fix it)</span></label><textarea id="esWhy" maxlength="300" style="min-height:90px" placeholder="For example: the dates are wrong"></textarea></div><div class="cta-row"><button class="btn grad" id="esDGo">Decline to sign</button><button class="btn line" data-close>Go back</button></div>');
    $('#esDGo').onclick = function () { ES.api('sv_decline', { k: k, why: $('#esWhy').value }).then(function (V2) { var d = $('#dlg'); if (d.close) d.close(); dropBar(); signerView(k, V2); }).catch(function (x) { TK.toast(TK.err(x)); }); };
  };
  var finish = function () {
    TK.dlg('<span class="eyebrow">Last step</span><h2>Sign “' + esc(V.title) + '”</h2>' + (sig ? '<div class="es-sigprev"><img src="' + sig + '" alt="Your signature"></div>' : '')
      + '<label class="chk" style="text-align:left;margin-top:14px"><input type="checkbox" id="esAgree"> <span>I agree to sign this document electronically, and that my electronic signature is as legally binding as signing it on paper.</span></label>'
      + '<div class="msg bad" id="esFE"></div><div class="cta-row"><button class="btn grad" id="esSignGo">Sign it</button><button class="btn line" data-close>Check it again</button></div><p class="fine" style="margin-top:10px">We record the time, your IP address and device in the document\'s audit certificate.</p>');
    $('#esSignGo').onclick = function () {
      var b = this; if (!$('#esAgree').checked) { $('#esFE').textContent = 'Please tick to agree first.'; return; }
      TK.busy(b, true, 'Signing…');
      var payload = {}; mine.forEach(function (f) { payload[f.id] = vals[f.id] == null ? '' : vals[f.id]; });
      ES.api('sv_sign', { k: k, consent: true, vals: payload }).then(function (V2) {
        var d = $('#dlg'); if (d.close) d.close();
        dropBar(); signerView(k, V2);
        if (V2.pieces) seal(k, V2.pieces);
      }).catch(function (x) { TK.busy(b, false); $('#esFE').textContent = TK.err(x); if (x && x.needCode) { var d = $('#dlg'); if (d.close) d.close(); ES.signer(k); } });
    };
  };
  ES.bytes({ k: k }).then(function (b) { return ES.pages(pagesEl, b); }).then(function (p) { P = p; draw(); }).catch(function (e) { pagesEl.innerHTML = '<div class="msg bad">' + esc(TK.err(e)) + '</div>'; });
  progress();
}
/* the completing signer's browser makes the signed copy and hands it to the server */
function seal(k, pieces) {
  ES.bytes({ k: k }).then(function (b) { return ES.assemble(b, pieces); }).then(function (pdf) { return ES.api('sv_final', null, { k: k }, pdf); })
    .then(function () { return ES.api('sv_get', null, { k: k }); }).then(function (V) { if (location.hash === '#sign=' + k) signerView(k, V); })
    .catch(function () { var m = $('#esMk'); if (m) m.textContent = 'Your signed copy will arrive by email shortly.'; });
}

/* ================= preview: everything in this browser ================= */
var Mock = (function () {
  var DB = { docs: [], next: 1 }, bytes = {}, final = {};
  var me = function () { return TK.S.user || { name: 'You', email: 'you@example.com' }; };
  var now = function () { return Math.floor(Date.now() / 1000); };
  var doc = function (id) { return DB.docs.filter(function (d) { return d.id === +id; })[0]; };
  var ev = function (d, who, e, det) { d.events.push({ at: now(), who: who, ev: e, detail: det || '', ip: '203.0.113.7', ua: 'Preview browser' }); };
  var row = function (d, full) { var r = JSON.parse(JSON.stringify(d)); r.signed = !!final[d.id]; r.people.forEach(function (p) { p.link = p.token ? '/sign/' + p.token : ''; delete p.vals; delete p.token; }); if (!full) { delete r.fields; delete r.events; } return r; };
  var byTok = function (k) { var out = null; DB.docs.forEach(function (d) { d.people.forEach(function (p) { if (p.token === k) out = [d, p]; }); }); return out; };
  var canSign = function (d, p) { return !d.ordered || d.people.every(function (q) { return q.idx >= p.idx || q.status === 'signed'; }); };
  var view = function (d, p) {
    var vals = {}; d.people.forEach(function (q) { if (q.status === 'signed') Object.assign(vals, q.vals); });
    return { title: d.title, msg: d.msg, from: (TK.S.biz && TK.S.biz.biz) || me().name, fromName: me().name, fromEmail: me().email, pages: d.pages, status: d.status,
      me: { idx: p.idx, name: p.name, email: p.email, status: p.status, verified: !!p.verified, signed: p.signedAt || 0 }, needCode: d.code && !!p.email && !p.verified,
      maskEmail: p.email ? p.email.replace(/^(.).*?(@.*)$/, '$1•••$2') : '', canSign: d.status === 'out' && (p.status === 'sent' || p.status === 'viewed') && canSign(d, p), expired: false, voidWhy: d.voidWhy,
      signedCopy: !!final[d.id], people: d.people.map(function (q) { return { idx: q.idx, name: q.name, status: q.status }; }), fields: d.fields, vals: vals, expires: d.expires };
  };
  var fmt = function (t) { var x = new Date(t * 1000); return x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + x.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' (UK time)'; };
  var pieces = function (d) {
    return { title: d.title, id: d.id, fields: d.fields, hashOrig: d.hashOrig, pages: d.pages, sender: { name: me().name, biz: (TK.S.biz && TK.S.biz.biz) || '', email: me().email }, sent: fmt(d.sent), done: fmt(d.done),
      people: d.people.map(function (p) { return { idx: p.idx, name: p.name, email: p.email, phone: p.phone, vals: p.vals, signed: fmt(p.signedAt), signedDate: new Date(p.signedAt * 1000).toLocaleDateString('en-GB'), viewed: p.viewed ? fmt(p.viewed) : '', verified: p.verified ? 'Email code confirmed ' + fmt(p.verified) : 'Signed from their private link', consent: fmt(p.signedAt), ip: '203.0.113.7', device: 'Preview browser' }; }),
      events: d.events.map(function (e) { return { when: fmt(e.at), who: e.who, what: evText(e.ev, e.detail), ip: e.ip }; }) };
  };
  var R = function (x) { return Promise.resolve(JSON.parse(JSON.stringify(x))); }, E = function (m, x) { return Promise.reject(Object.assign({ error: m }, x || {})); };
  return {
    bytes: function (o) { if (o.k) { var x = byTok(o.k); if (!x) return null; return o.f === 'signed' ? final[x[0].id] : bytes[x[0].id]; } return o.f === 'signed' ? final[o.id] : bytes[o.id]; },
    call: function (a, b, g, pdf) {
      var d, x, used = DB.docs.filter(function (q) { return q.sent; }).length;
      switch (a) {
        case 'es_list': return R({ docs: DB.docs.slice().reverse().map(function (q) { return row(q); }), used: used, limit: 10, mail: true, me: { name: me().name, email: me().email } });
        case 'es_new': return sha256(pdf).then(function (h) { var id = DB.next++; bytes[id] = pdf.slice(0); d = { id: id, title: String(g.name || 'document').replace(/\.pdf$/i, ''), msg: '', fname: g.name, pages: +g.pages, status: 'draft', ordered: 0, code: 1, fields: [], people: [], hashOrig: h, hashFinal: '', created: now(), sent: 0, done: 0, expires: 0, voidWhy: '', events: [] }; ev(d, me().name, 'created', g.name); DB.docs.push(d); return R({ doc: row(d, true) }); });
        case 'es_get': d = doc(g.id); return d ? R({ doc: row(d, true), mail: true }) : E('That document isn\'t in your account.');
        case 'es_save': d = doc(b.id); if (!d || d.status !== 'draft') return E('This one has already been sent.'); d.title = b.title || d.title; d.msg = b.msg || ''; d.ordered = b.ordered ? 1 : 0; d.code = b.code === false ? 0 : 1;
          d.people = (b.people || []).map(function (p, i) { return { id: i + 1, idx: i, name: p.name, email: p.email, phone: p.phone, status: 'waiting', token: '', vals: {}, viewed: 0, verified: 0, signedAt: 0, why: '', mailed: 0, reminded: 0 }; });
          d.fields = JSON.parse(JSON.stringify(b.fields || [])); return R({ doc: row(d, true) });
        case 'es_send': d = doc(b.id); if (used >= 10) return E('Free limit reached'); d.status = 'out'; d.sent = now(); d.expires = now() + 30 * 86400;
          d.people.forEach(function (p) { p.token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + 'pv'; p.status = d.ordered && p.idx > 0 ? 'waiting' : 'sent'; if (b.email && p.email && p.status === 'sent') { p.mailed = now(); ev(d, p.name, 'emailed', 'Email sent to ' + p.email); } });
          ev(d, me().name, 'sent', d.people.length + ' signers'); return R({ doc: row(d, true), mailed: b.email ? d.people.filter(function (p) { return p.mailed; }).length : 0 });
        case 'es_mailone': case 'es_remind': d = doc(b.id); x = d.people.filter(function (p) { return p.id === b.pid; })[0]; if (a === 'es_mailone') x.mailed = now(); else x.reminded = now(); ev(d, x.name, a === 'es_mailone' ? 'emailed' : 'reminded', x.email); return R({ doc: row(d, true) });
        case 'es_void': d = doc(b.id); d.status = 'void'; d.voidWhy = b.why || ''; ev(d, me().name, 'void', b.why); return R({ doc: row(d, true) });
        case 'es_dup': d = doc(b.id); x = JSON.parse(JSON.stringify(d)); x.id = DB.next++; bytes[x.id] = bytes[d.id]; x.status = 'draft'; x.sent = x.done = 0; x.events = []; x.people.forEach(function (p) { p.token = ''; p.status = 'waiting'; p.vals = {}; p.viewed = p.verified = p.signedAt = 0; }); ev(x, me().name, 'created', 'Copied'); DB.docs.push(x); return R({ doc: row(x, true) });
        case 'es_del': DB.docs = DB.docs.filter(function (q) { return q.id !== +b.id; }); return R({ ok: true });
        case 'es_pieces': return R({ pieces: pieces(doc(g.id)) });
        case 'es_final': case 'sv_final': d = a === 'es_final' ? doc(g.id) : byTok(g.k)[0]; if (final[d.id]) return R({ ok: true }); final[d.id] = pdf; return sha256(pdf).then(function (h) { d.hashFinal = h; ev(d, 'SMR Toolkit', 'sealed', 'SHA-256 ' + h); ev(d, 'SMR Toolkit', 'mailed_done'); return R({ ok: true, hash: h }); });
        case 'sv_get': x = byTok(g.k); if (!x) return E('This signing link isn\'t right.'); d = x[0]; if (d.status === 'out' && x[1].status === 'sent') { x[1].status = 'viewed'; x[1].viewed = now(); ev(d, x[1].name, 'opened'); } return R(view(d, x[1]));
        case 'sv_code': x = byTok(b.k); x[1].code = String(100000 + Math.floor(Math.random() * 900000)); ev(x[0], x[1].name, 'code'); return R({ ok: true, preview: x[1].code });
        case 'sv_verify': x = byTok(b.k); if (String(b.code) !== x[1].code) return E('That code isn\'t right. Check the latest email.'); x[1].verified = now(); ev(x[0], x[1].name, 'verified'); return R(view(x[0], x[1]));
        case 'sv_sign': x = byTok(b.k); d = x[0]; var p = x[1]; p.vals = b.vals; d.fields.forEach(function (f) { if (f.who === p.idx && f.t === 'date') p.vals[f.id] = todayUK(); }); p.status = 'signed'; p.signedAt = now(); ev(d, p.name, 'consent'); ev(d, p.name, 'signed');
          if (d.people.every(function (q) { return q.status === 'signed'; })) { d.status = 'done'; d.done = now(); ev(d, 'SMR Toolkit', 'completed'); return R(Object.assign(view(d, p), { pieces: pieces(d) })); }
          if (d.ordered) { var nx = d.people.filter(function (q) { return q.status === 'waiting'; })[0]; if (nx) { nx.status = 'sent'; if (nx.email) { nx.mailed = now(); ev(d, nx.name, 'emailed', nx.email); } } }
          return R(view(d, p));
        case 'sv_decline': x = byTok(b.k); x[1].status = 'declined'; x[1].why = b.why || ''; x[0].status = 'declined'; ev(x[0], x[1].name, 'declined', b.why); return R(view(x[0], x[1]));
      }
      return E('Not in the preview.');
    }
  };
})();
})();

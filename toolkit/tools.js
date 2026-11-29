/* SMR Toolkit: the tools. TKQR = styled QR codes (one set of path data, drawn on a canvas and exported as SVG). */
(function () {
'use strict';
var TK = window.TK, $ = TK.$, $$ = TK.$$, esc = TK.esc, icon = TK.icon;

/* =====================================================================
   TKQR: styled QR codes
   ===================================================================== */
var Q = window.TKQR = {};
if (window.qrcode && qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
var f3 = function (v) { return Math.round(v * 1000) / 1000; };
function rr(x, y, w, h, r) {   // rounded rect, r = [tl, tr, br, bl] (or one number)
  if (typeof r === 'number') r = [r, r, r, r];
  var a = r[0], b = r[1], c = r[2], d = r[3];
  return 'M' + f3(x + a) + ' ' + f3(y) + 'H' + f3(x + w - b) + (b ? 'A' + b + ' ' + b + ' 0 0 1 ' + f3(x + w) + ' ' + f3(y + b) : '')
    + 'V' + f3(y + h - c) + (c ? 'A' + c + ' ' + c + ' 0 0 1 ' + f3(x + w - c) + ' ' + f3(y + h) : '')
    + 'H' + f3(x + d) + (d ? 'A' + d + ' ' + d + ' 0 0 1 ' + f3(x) + ' ' + f3(y + h - d) : '')
    + 'V' + f3(y + a) + (a ? 'A' + a + ' ' + a + ' 0 0 1 ' + f3(x + a) + ' ' + f3(y) : '') + 'Z';
}
function circ(cx, cy, r) { return 'M' + f3(cx - r) + ' ' + f3(cy) + 'A' + r + ' ' + r + ' 0 1 0 ' + f3(cx + r) + ' ' + f3(cy) + 'A' + r + ' ' + r + ' 0 1 0 ' + f3(cx - r) + ' ' + f3(cy) + 'Z'; }
function eyeFrame(x, y, s) {
  if (s === 'circle') return circ(x + 3.5, y + 3.5, 3.5) + circ(x + 3.5, y + 3.5, 2.5);
  if (s === 'rounded') return rr(x, y, 7, 7, 2.2) + rr(x + 1, y + 1, 5, 5, 1.4);
  if (s === 'leaf') return rr(x, y, 7, 7, [2.8, 0, 2.8, 0]) + rr(x + 1, y + 1, 5, 5, [1.8, 0, 1.8, 0]);
  return rr(x, y, 7, 7, 0) + rr(x + 1, y + 1, 5, 5, 0);
}
function eyeBall(x, y, s) {
  if (s === 'circle') return circ(x + 3.5, y + 3.5, 1.5);
  if (s === 'rounded') return rr(x + 2, y + 2, 3, 3, .9);
  if (s === 'leaf') return rr(x + 2, y + 2, 3, 3, [1.4, 0, 1.4, 0]);
  return rr(x + 2, y + 2, 3, 3, 0);
}
function cell(x, y, s, nb) {   // nb = [top, right, bottom, left] neighbours dark?
  if (s === 'dots') return circ(x + .5, y + .5, .45);
  if (s === 'diamond') return 'M' + f3(x + .5) + ' ' + f3(y - .02) + 'L' + f3(x + 1.02) + ' ' + f3(y + .5) + 'L' + f3(x + .5) + ' ' + f3(y + 1.02) + 'L' + f3(x - .02) + ' ' + f3(y + .5) + 'Z';
  if (s === 'rounded' || s === 'soft') {
    var R = s === 'rounded' ? .5 : .3;
    return rr(x, y, 1, 1, [!nb[0] && !nb[3] ? R : 0, !nb[0] && !nb[1] ? R : 0, !nb[2] && !nb[1] ? R : 0, !nb[2] && !nb[3] ? R : 0]);
  }
  return rr(x, y, 1, 1, 0);
}
Q.LOGO = { s: .18, m: .22, l: .26 };
/* Geometry in module units (quiet zone m included). */
Q.paths = function (text, o) {
  o = o || {};
  var ecc = o.logo ? 'H' : (o.ecc || 'M'), q;
  try { q = qrcode(0, ecc); q.addData(String(text || ' '), 'Byte'); q.make(); }
  catch (e) { q = qrcode(0, 'L'); q.addData(String(text || ' ').slice(0, 1200), 'Byte'); q.make(); }
  var n = q.getModuleCount(), m = 3, body = '', eyes = '', balls = '';
  var fin = function (r, c) { return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7); };
  var lb = null;
  if (o.logo) { var k = Math.ceil(n * (Q.LOGO[o.logoSize || 'm'] || .22)); if ((n - k) % 2) k++; var a = (n - k) / 2; lb = { a: a, k: k }; }
  var inLogo = function (r, c) { return lb && r >= lb.a - .01 && r < lb.a + lb.k && c >= lb.a && c < lb.a + lb.k; };
  var D = function (r, c) { return r >= 0 && c >= 0 && r < n && c < n && q.isDark(r, c) && !fin(r, c) && !inLogo(r, c); };
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
    if (!D(r, c)) continue;
    body += cell(c + m, r + m, o.body || 'square', [D(r - 1, c), D(r, c + 1), D(r + 1, c), D(r, c - 1)]);
  }
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(function (p) { eyes += eyeFrame(p[1] + m, p[0] + m, o.eye || 'square'); balls += eyeBall(p[1] + m, p[0] + m, o.ball || 'square'); });
  return { n: n, m: m, u: n + 2 * m, body: body, eyes: eyes, balls: balls, logo: lb ? { x: lb.a + m, k: lb.k } : null };
};
function lum(hex) {
  var v = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!v) return 1;
  var i = parseInt(v[1], 16), ch = [(i >> 16) & 255, (i >> 8) & 255, i & 255].map(function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
  return .2126 * ch[0] + .7152 * ch[1] + .0722 * ch[2];
}
Q.contrast = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
Q.textOn = function (hex) { return lum(hex) > .45 ? '#111111' : '#ffffff'; };
/* How well will it scan? */
Q.check = function (o, P) {
  var bg = o.bg === 'transparent' ? '#ffffff' : (o.bg || '#ffffff');
  var cols = [o.fg || '#111111']; if (o.grad) cols.push(o.fg2 || '#111111'); if (o.eyeCol) cols.push(o.eyeCol);
  var worst = Math.min.apply(null, cols.map(function (c) { return Q.contrast(c, bg); }));
  var inverted = cols.some(function (c) { return lum(c) > lum(bg); });
  if (inverted) return { lvl: 'bad', t: 'Light code on a dark background: some phones can\'t read that. Swap the colours round.' };
  if (worst < 2.5) return { lvl: 'bad', t: 'Not enough contrast: make the code darker or the background lighter.' };
  if (worst < 4) return { lvl: 'warn', t: 'Contrast is a bit low. A darker code scans more reliably.' };
  if (o.bg === 'transparent') return { lvl: 'warn', t: 'See-through background: put it on something light when you use it.' };
  if (P && P.n > 61) return { lvl: 'warn', t: 'Lots of information in this one: print it at least 4 cm wide.' };
  return { lvl: 'ok', t: 'Good contrast. This should scan well.' };
};
Q.FRAME_H = .26;   // label height as a share of the code width
function layout(o, W) {
  var f = o.frame || 'none', pad = f === 'bubble' ? W * .045 : 0, code = W - pad * 2, lab = f === 'none' ? 0 : W * Q.FRAME_H;
  if (f === 'label') lab = W * .2;
  var H = f === 'none' ? W : (f === 'bubble' ? pad + code + lab : W + W * .045 + lab);
  return { W: W, H: Math.round(H), pad: pad, code: code, lab: lab, f: f };
}
function fontReady() { try { return document.fonts && document.fonts.load ? document.fonts.load('700 40px Man') : Promise.resolve(); } catch (e) { return Promise.resolve(); } }
Q.fontReady = fontReady;
/* Draw onto a canvas. o.logoImg = loaded Image (optional). Returns the canvas. */
Q.draw = function (cv, text, o) {
  o = o || {};
  var W = o.size || 600, P = Q.paths(text, o), L = layout(o, W);
  cv.width = W; cv.height = L.H;
  var x = cv.getContext('2d'), bg = o.bg === 'transparent' ? null : (o.bg || '#ffffff'), fc = o.frameCol || '#111111';
  x.clearRect(0, 0, W, L.H);
  if (L.f === 'bubble') {
    x.fillStyle = fc; x.beginPath(); roundRect(x, 0, 0, W, L.H, W * .07); x.fill();
    if (bg || true) { x.fillStyle = bg || '#ffffff'; x.beginPath(); roundRect(x, L.pad, L.pad, L.code, L.code, W * .045); x.fill(); }
  } else if (bg) {
    x.fillStyle = bg; x.beginPath(); roundRect(x, 0, 0, W, L.f === 'none' ? W : L.H, L.f === 'none' ? 0 : W * .05); x.fill();
  }
  var s = L.code / P.u, ox = L.pad, oy = L.pad;
  x.save(); x.translate(ox, oy); x.scale(s, s);
  var paint = function (col, col2) {
    if (!o.grad) return col;
    var g = o.gradType === 'radial' ? x.createRadialGradient(P.u / 2, P.u / 2, 0, P.u / 2, P.u / 2, P.u * .62) : x.createLinearGradient(P.m, P.m, P.u - P.m, P.u - P.m);
    g.addColorStop(0, col); g.addColorStop(1, col2); return g;
  };
  x.fillStyle = paint(o.fg || '#111111', o.fg2 || '#111111');
  x.fill(new Path2D(P.body));
  x.fillStyle = o.eyeCol ? o.eyeCol : paint(o.fg || '#111111', o.fg2 || '#111111');
  x.fill(new Path2D(P.eyes), 'evenodd');
  x.fill(new Path2D(P.balls));
  x.restore();
  if (P.logo && o.logoImg) {
    var lx = ox + P.logo.x * s, lk = P.logo.k * s, pd = lk * .06;
    x.fillStyle = bg || '#ffffff'; x.beginPath(); roundRect(x, lx + pd * .3, oy + P.logo.x * s + pd * .3, lk - pd * .6, lk - pd * .6, lk * .18); x.fill();
    var im = o.logoImg, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = (lk - pd * 3) / Math.max(iw, ih);
    x.drawImage(im, lx + (lk - iw * k) / 2, oy + P.logo.x * s + (lk - ih * k) / 2, iw * k, ih * k);
  }
  if (L.f !== 'none' && o.frameText) {
    var ty, th;
    if (L.f === 'bubble') { ty = L.pad + L.code; th = L.H - ty; x.fillStyle = Q.textOn(fc); }
    else {
      ty = W + W * .045; th = L.lab; var pw = W * .92;
      x.fillStyle = fc; x.beginPath(); roundRect(x, (W - pw) / 2, ty, pw, th, th / 2); x.fill();
      x.fillStyle = Q.textOn(fc);
    }
    var fs = th * .42, t = o.frameText;
    x.font = '700 ' + fs + 'px Man, "Helvetica Neue", Arial, sans-serif';
    while (x.measureText(t).width > W * .84 && fs > 8) { fs -= 1; x.font = '700 ' + fs + 'px Man, "Helvetica Neue", Arial, sans-serif'; }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(t, W / 2, ty + th / 2 + (L.f === 'bubble' ? -L.pad * .15 : 0));
  }
  cv._qrP = P;
  return cv;
};
function roundRect(x, a, b, w, h, r) { x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
Q.canvas = function (text, o) { var c = document.createElement('canvas'); Q.draw(c, text, o); return c; };
/* SVG export (logo as an embedded picture). */
Q.svg = function (text, o, logoData) {
  o = o || {};
  var W = 1000, P = Q.paths(text, o), L = layout(o, W), s = L.code / P.u, bg = o.bg === 'transparent' ? null : (o.bg || '#ffffff'), fc = o.frameCol || '#111111';
  var fill = o.fg || '#111111', defs = '';
  if (o.grad) {
    defs = o.gradType === 'radial'
      ? '<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="' + P.u / 2 + '" cy="' + P.u / 2 + '" r="' + f3(P.u * .62) + '"><stop offset="0" stop-color="' + fill + '"/><stop offset="1" stop-color="' + (o.fg2 || fill) + '"/></radialGradient>'
      : '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="' + P.m + '" y1="' + P.m + '" x2="' + (P.u - P.m) + '" y2="' + (P.u - P.m) + '"><stop offset="0" stop-color="' + fill + '"/><stop offset="1" stop-color="' + (o.fg2 || fill) + '"/></linearGradient>';
    fill = 'url(#g)';
  }
  var ec = o.eyeCol || fill;
  var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + L.H + '" width="' + W + '" height="' + L.H + '">';
  if (L.f === 'bubble') out += '<rect width="' + W + '" height="' + L.H + '" rx="' + W * .07 + '" fill="' + fc + '"/><rect x="' + L.pad + '" y="' + L.pad + '" width="' + L.code + '" height="' + L.code + '" rx="' + W * .045 + '" fill="' + (bg || '#ffffff') + '"/>';
  else if (bg) out += '<rect width="' + W + '" height="' + (L.f === 'none' ? W : L.H) + '"' + (L.f === 'none' ? '' : ' rx="' + W * .05 + '"') + ' fill="' + bg + '"/>';
  out += '<g transform="translate(' + L.pad + ' ' + L.pad + ') scale(' + f3(s) + ')">' + (defs ? '<defs>' + defs + '</defs>' : '')
    + '<path d="' + P.body + '" fill="' + fill + '"/><path d="' + P.eyes + '" fill="' + ec + '" fill-rule="evenodd"/><path d="' + P.balls + '" fill="' + ec + '"/></g>';
  if (P.logo && logoData) {
    var lx = L.pad + P.logo.x * s, lk = P.logo.k * s, pd = lk * .06;
    out += '<rect x="' + f3(lx + pd * .3) + '" y="' + f3(L.pad + P.logo.x * s + pd * .3) + '" width="' + f3(lk - pd * .6) + '" height="' + f3(lk - pd * .6) + '" rx="' + f3(lk * .18) + '" fill="' + (bg || '#ffffff') + '"/>'
      + '<image href="' + logoData + '" x="' + f3(lx + pd * 1.5) + '" y="' + f3(L.pad + P.logo.x * s + pd * 1.5) + '" width="' + f3(lk - pd * 3) + '" height="' + f3(lk - pd * 3) + '" preserveAspectRatio="xMidYMid meet"/>';
  }
  if (L.f !== 'none' && o.frameText) {
    var ty, th, tc = Q.textOn(fc);
    if (L.f === 'bubble') { ty = L.pad + L.code; th = L.H - ty; }
    else { ty = W + W * .045; th = L.lab; var pw = W * .92; out += '<rect x="' + (W - pw) / 2 + '" y="' + ty + '" width="' + pw + '" height="' + th + '" rx="' + th / 2 + '" fill="' + fc + '"/>'; }
    var fs = Math.min(th * .42, W * .84 / Math.max(1, o.frameText.length * .56));
    out += '<text x="' + W / 2 + '" y="' + f3(ty + th / 2 + (L.f === 'bubble' ? -L.pad * .15 : 0)) + '" fill="' + tc + '" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="700" font-size="' + f3(fs) + '" text-anchor="middle" dominant-baseline="central">' + esc(o.frameText) + '</text>';
  }
  return out + '</svg>';
};
/* Does it really scan? (Chrome on Android and some desktops have a built-in reader.) */
Q.verify = function (cv, text) {
  if (!('BarcodeDetector' in window)) return Promise.resolve(null);
  try {
    var bd = new window.BarcodeDetector({ formats: ['qr_code'] });
    return bd.detect(cv).then(function (r) { return !!(r && r[0] && r[0].rawValue === String(text)); }).catch(function () { return null; });
  } catch (e) { return Promise.resolve(null); }
};
Q.loadImg = function (src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); };
Q.toDataURL = function (img) { if (!img) return ''; try { var c = document.createElement('canvas'), k = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight)); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/png'); } catch (e) { return ''; } };
/* WhatsApp mark as a small picture for the centre of WhatsApp codes */
Q.waLogo = function () {
  var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#25d366"/><g transform="translate(3.6 3.6) scale(.7)"><path fill="#fff" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></g></svg>';
  return 'data:image/svg+xml;base64,' + btoa(s);
};
Q.blob = function (cv) { return new Promise(function (res) { cv.toBlob(res, 'image/png'); }); };

/* payloads */
function wifiEsc(s) { return String(s || '').replace(/([\\;,:"])/g, '\\$1'); }
Q.wifi = function (ssid, pass, sec) { return 'WIFI:T:' + (sec === 'none' ? 'nopass' : sec || 'WPA') + ';S:' + wifiEsc(ssid) + ';' + (sec === 'none' ? '' : 'P:' + wifiEsc(pass) + ';') + 'H:false;;'; };
function vEsc(s) { return String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'); }
Q.vcard = function (c) {
  var nm = String(c.name || '').trim().split(/\s+/), first = nm.shift() || '', last = nm.join(' ');
  var l = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + vEsc(last) + ';' + vEsc(first) + ';;;', 'FN:' + vEsc(c.name || c.org || '')];
  if (c.org) l.push('ORG:' + vEsc(c.org));
  if (c.title) l.push('TITLE:' + vEsc(c.title));
  if (c.tel) l.push('TEL;TYPE=CELL:' + String(c.tel).replace(/[^\d+]/g, ''));
  if (c.email) l.push('EMAIL:' + c.email);
  if (c.url) l.push('URL:' + c.url);
  if (c.adr || c.pc) l.push('ADR;TYPE=WORK:;;' + vEsc(c.adr) + ';;;' + vEsc(c.pc) + ';United Kingdom');
  l.push('END:VCARD');
  return l.join('\r\n');
};

/* =====================================================================
   shared bits
   ===================================================================== */
var SW = ['#8b5cf6', '#ec4899', '#10b981', '#0ea5e9', '#f97316', '#ef4444', '#eab308', '#111827'];
function swatches(name, cur, list, withDefault) {
  var h = '<div class="sws" data-sws="' + name + '">';
  if (withDefault) h += '<button type="button" class="swt" data-col="" aria-pressed="' + (!cur) + '" style="background:linear-gradient(135deg,#8b5cf6,#ec4899)" aria-label="SMR purple to pink"></button>';
  list.forEach(function (c) { h += '<button type="button" class="swt" data-col="' + c + '" aria-pressed="' + (cur === c) + '" style="background:' + c + '" aria-label="' + c + '"></button>'; });
  var custom = cur && list.indexOf(cur) < 0;
  h += '<label class="swt cust" aria-pressed="' + !!custom + '"' + (custom ? ' style="background:' + cur + '"' : '') + ' aria-label="Pick your own colour"><input type="color" value="' + (cur || '#8b5cf6') + '"></label>';
  return h + '</div>';
}
function bindSwatches(root, name, cb) {
  var box = $('[data-sws="' + name + '"]', root); if (!box) return;
  var mark = function (el) { $$('.swt', box).forEach(function (b) { b.setAttribute('aria-pressed', b === el); }); };
  box.addEventListener('click', function (e) { var b = e.target.closest('button.swt'); if (!b) return; mark(b); cb(b.getAttribute('data-col')); });
  var inp = $('input[type=color]', box), lab = inp.parentNode;
  inp.addEventListener('input', function () { mark(lab); lab.style.background = inp.value; cb(inp.value); });
}
function chips(name, opts, cur, multi) {
  return '<div class="chips c" data-chips="' + name + '"' + (multi ? ' data-multi="1"' : '') + '>' + opts.map(function (o) {
    var v = typeof o === 'string' ? o : o[0], l = typeof o === 'string' ? o : o[1];
    var on = multi ? (cur || []).indexOf(v) >= 0 : cur === v;
    return '<button type="button" class="chip" data-v="' + esc(v) + '" aria-pressed="' + on + '">' + l + '</button>';
  }).join('') + '</div>';
}
function bindChips(root, name, cb) {
  var box = $('[data-chips="' + name + '"]', root); if (!box) return;
  var multi = box.hasAttribute('data-multi');
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    if (multi) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); cb($$('.chip[aria-pressed=true]', box).map(function (x) { return x.getAttribute('data-v'); })); }
    else { $$('.chip', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); cb(b.getAttribute('data-v')); }
  });
}
TK.chips = chips; TK.bindChips = bindChips;
function fld(id, label, val, o) {
  o = o || {};
  return '<div class="fld"><label for="' + id + '">' + label + (o.opt ? ' <span class="opt">(optional)</span>' : '') + '</label>'
    + (o.area ? '<textarea id="' + id + '" maxlength="' + (o.max || 300) + '" rows="' + (o.rows || 3) + '" style="min-height:' + (o.rows ? o.rows * 26 + 24 : 100) + 'px"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(val || '') + '</textarea>'
      : '<input id="' + id + '" value="' + esc(val || '') + '" maxlength="' + (o.max || 200) + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.im ? ' inputmode="' + o.im + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.ac ? ' autocomplete="' + o.ac + '"' : '') + '>')
    + (o.help ? '<span class="help">' + o.help + '</span>' : '') + '</div>';
}
function v(root, id) { var e = $('#' + id, root); return e ? e.value.trim() : ''; }
function host(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return u; } }
function niceURL(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); }
function needLive() { return !TK.S.live ? '<div class="msg info">Your SMR Link isn\'t live yet. <a href="#tool=page" style="color:var(--ink)">Switch it on</a> so this code opens it.</div>' : ''; }

/* =====================================================================
   1. Link page
   ===================================================================== */
TK.reg('page', { name: 'Your SMR Link', line: 'One link for your bio with WhatsApp, menu, directions and reviews.', cta: 'Build my link page', why: 'Create your free account to build your business link page. You can keep it private until you\'re ready to publish.', icon: 'page', group: 'found', render: function (q) {
  var S = TK.S, d = JSON.parse(JSON.stringify(S.biz)), handle = S.handle, live = !!S.live, hOK = true;
  d.links = d.links || [];
  var all = TK.LP_ALL;
  var enabled = (d.buttons && d.buttons.length ? d.buttons : all.filter(function (k) { return TK.lpHas(k, d); })).slice();
  var t = TK.render(TK.toolHead(q.first ? 'Step 3 of 3' : 'Get found', 'Your SMR Link', 'Your own free link page with everything customers need. Put the link in your Instagram and TikTok bio, Google profile and WhatsApp.')
    + TK.downNote()
    + '<div class="tbody wide"><div class="split"><div class="stack">'
    + '<div class="box stack"><h3>Your page address</h3><div class="fld"><label for="hd">' + esc(String(TK.LINK_BASE || 'https://smrgraphics.co.uk').replace(/^https?:\/\//, '')) + '/@</label><div class="pre" style="--pl:16px"><input id="hd" value="' + esc(handle) + '" maxlength="30" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url"></div><span class="help" id="hdm">Letters, numbers and dashes. Keep it short and like your business name.</span></div></div>'
    + '<div class="box stack"><h3>Buttons<small>Turn them on or off and put the most important first.</small></h3><div class="lst" id="bl"></div></div>'
    + '<div class="box stack"><h3>Extra links<small>Anything else: a deal, a form, a video. Up to 6.</small></h3><div class="lst" id="xl"></div><button class="btn line sm" id="xa" type="button" style="justify-self:center">' + icon('plus') + 'Add a link</button></div>'
    + '<div class="box stack"><h3>The look</h3><span class="lbl2" style="text-align:center;margin:0">Background</span>' + chips('th', [['dark', 'Dark'], ['light', 'Light']], d.theme || 'dark') + '<span class="lbl2" style="text-align:center;margin:6px 0 0">Main colour</span><div class="chips c" id="mlw" hidden><button type="button" class="chip" id="ml"><i id="mld" style="width:14px;height:14px;border-radius:50%"></i>Match my logo</button></div>' + swatches('col', d.colour || '', SW, true) + '</div>'
    + '<div class="box stack"><h3>WhatsApp message<small>Typed in for customers when they tap WhatsApp. They can change it before sending.</small></h3>' + fld('wm', 'Message', d.waMsg || ('Hi ' + (d.biz || '') + '! ').trim() + ' ', { area: 1, rows: 2, max: 200 }) + '</div>'
    + '<div class="box stack" style="text-align:center"><h3>Go live</h3><div style="display:flex;align-items:center;justify-content:center;gap:12px"><span id="lvt" style="font-weight:700">' + (live ? 'Your page is live' : 'Not live yet') + '</span><button class="sw2" type="button" role="switch" id="lv" aria-checked="' + live + '" aria-label="Page live"></button></div><p class="sub" style="margin:0">Only you can see it until it\'s live.</p></div>'
    + '<div class="msg bad" id="m"></div>'
    + '<div class="savebar"><button class="btn ink" id="sv">Save my page</button></div>'
    + '</div><div class="side"><div class="mph"><div class="s" id="pv"></div></div>'
    + '<div class="out" style="width:100%"><code id="u"></code><button class="btn ink sm" id="cp" type="button">Copy</button></div>'
    + '<div class="cta-row" style="margin:0"><button class="btn line sm" id="sh" type="button">' + icon('share') + 'Share</button><button class="btn line sm" id="op" type="button">' + icon('open') + 'Open</button><a class="btn line sm" href="#tool=qr?t=page">' + icon('qr') + 'QR code</a></div>'
    + '</div></div>'
    + '<div class="box stack" id="stx"><h3>Your stats<small>Last 30 days. Visits and taps only: nothing about who your visitors are.</small></h3><div id="stb"><p class="sub" style="text-align:center;margin:0">Loading…</p></div></div>'
    + (TK.S.live ? TK.pro('', 'Page live. Want it in the shop too?', 'we print tabletop QR signs, counter stands, menus and window graphics that point to this page.', 'Ask about printing', 'Hi SMR! My SMR Link page is live (' + TK.pageURLShort() + '). I\'d like to ask about tabletop QR signs, printed menus or window graphics.') : TK.pro('', 'If you\'d rather we did it:', 'when you want your own web address or online ordering, we can build it in your brand.', 'Ask us a question', 'Hi SMR! I\'ve made my free SMR Link page and I\'d like to ask about a website or ordering app.'))
    + '</div>');
  function preview() { $('#pv', t).innerHTML = TK.lpHTML(Object.assign({}, d, { buttons: enabled }), S.logo); $('#u', t).textContent = TK.pageURLShort((handle || 'yourname')); }
  function drawList() {
    var rows = enabled.concat(all.filter(function (k) { return enabled.indexOf(k) < 0; }));
    $('#bl', t).innerHTML = rows.map(function (k) {
      var has = TK.lpHas(k, d), on = enabled.indexOf(k) >= 0 && has, ei = enabled.indexOf(k);
      var sub = has ? esc(k === 'call' ? d.phone : k === 'wa' ? d.wa : k === 'email' ? d.email : k === 'instagram' ? '@' + d.instagram : k === 'tiktok' ? '@' + d.tiktok : k === 'maps' ? (d.maps ? niceURL(d.maps) : 'From your address') : niceURL(TK.lpURL(k, d))) : '';
      return '<div class="li' + (on ? '' : ' off') + '">' + icon(k, 'i') + '<div class="t"><b>' + TK.LP_LABEL[k] + '</b>' + (has ? '<small>' + sub + '</small>' : '<small class="miss">Not in your details yet</small>') + '</div>'
        + (has ? (on ? '<button class="ib" type="button" data-mv="' + k + '" data-d="-1" aria-label="Move up"' + (ei === 0 ? ' disabled' : '') + '>' + icon('up') + '</button><button class="ib" type="button" data-mv="' + k + '" data-d="1" aria-label="Move down"' + (ei === enabled.length - 1 ? ' disabled' : '') + '>' + icon('down') + '</button>' : '')
          + '<button class="sw2" type="button" role="switch" data-tg="' + k + '" aria-checked="' + on + '" aria-label="Show ' + TK.LP_LABEL[k] + '"></button>'
          : '<a class="btn line sm" href="#tool=profile" style="padding:0 14px">Add</a>') + '</div>';
    }).join('');
    enabled = enabled.filter(function (k) { return TK.lpHas(k, d); });
  }
  function drawX() {
    $('#xl', t).innerHTML = d.links.map(function (l, i) { return '<div class="li" style="flex-wrap:wrap"><div class="t" style="display:grid;gap:6px"><input data-x="' + i + '" data-k="t" value="' + esc(l.t) + '" placeholder="Button text, e.g. This week\'s deal" maxlength="40" style="background:#0d0d10;border:1px solid #2e2e35;color:var(--ink);border-radius:10px;padding:10px;font:600 .9375rem Man,sans-serif"><input data-x="' + i + '" data-k="u" value="' + esc(l.u) + '" placeholder="https://" inputmode="url" style="background:#0d0d10;border:1px solid #2e2e35;color:var(--ink);border-radius:10px;padding:10px;font:500 .9062rem Man,sans-serif"></div><button class="ib" type="button" data-xd="' + i + '" aria-label="Remove">' + icon('x') + '</button></div>'; }).join('') || '<p class="sub" style="text-align:center;margin:0">No extra links yet.</p>';
    $('#xa', t).style.display = d.links.length >= 6 ? 'none' : '';
  }
  drawList(); drawX(); preview();
  TK.statsHTML().then(function (h) { var e = $('#stb', t); if (e) e.innerHTML = h; });
  var isNew = !S.live && !(S.biz.buttons && S.biz.buttons.length) && !S.biz.colour;
  TK.logoInfo(S.logo).then(function (i) {
    if (!i || !i.col) return;
    var th = TK.logoTheme(i), mlw = $('#mlw', t), ml = $('#ml', t);
    $('#mld', t).style.background = i.col; mlw.hidden = false;
    var use = function () { d.colour = i.col; if (th) { d.theme = th; $$('[data-chips="th"] .chip', t).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-v') === th); }); } $$('[data-sws="col"] .swt', t).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); ml.setAttribute('aria-pressed', 'true'); preview(); };
    ml.onclick = use;
    ml.setAttribute('aria-pressed', d.colour === i.col);
    if (isNew) use();
  });
  $('#bl', t).addEventListener('click', function (e) {
    var tg = e.target.closest('[data-tg]'), mv = e.target.closest('[data-mv]');
    if (tg) { var k = tg.getAttribute('data-tg'), i = enabled.indexOf(k); if (i >= 0) enabled.splice(i, 1); else enabled.push(k); }
    else if (mv) { var k2 = mv.getAttribute('data-mv'), j = enabled.indexOf(k2), dd = +mv.getAttribute('data-d'); if (j + dd >= 0 && j + dd < enabled.length) { enabled.splice(j, 1); enabled.splice(j + dd, 0, k2); } }
    else return;
    drawList(); preview();
  });
  $('#xa', t).onclick = function () { d.links.push({ t: '', u: '' }); drawX(); $$('#xl input', t).slice(-2)[0].focus(); };
  $('#xl', t).addEventListener('input', function (e) { var i = e.target.getAttribute('data-x'); if (i == null) return; d.links[i][e.target.getAttribute('data-k')] = e.target.value; preview(); });
  $('#xl', t).addEventListener('click', function (e) { var b = e.target.closest('[data-xd]'); if (!b) return; d.links.splice(+b.getAttribute('data-xd'), 1); drawX(); preview(); });
  bindChips(t, 'th', function (x) { d.theme = x; preview(); });
  bindSwatches(t, 'col', function (c) { d.colour = c; var ml = $('#ml', t); if (ml) ml.setAttribute('aria-pressed', 'false'); preview(); });
  $('#wm', t).oninput = function () { d.waMsg = this.value; };
  var hd = $('#hd', t), hdm = $('#hdm', t);
  var chk = TK.debounce(function () {
    var h = hd.value.trim().toLowerCase(); if (h === S.handle) { hOK = true; hdm.className = 'help'; hdm.textContent = 'That\'s your address.'; return; }
    TK.api('handle', { h: h }).then(function (j) { hOK = j.ok; hdm.className = j.ok ? 'ok' : 'no'; hdm.textContent = j.ok ? 'Free. It\'s yours when you save.' : j.why; }).catch(function () {});
  }, 400);
  hd.oninput = function () { var c = hd.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); if (c !== hd.value) hd.value = c; handle = c; preview(); chk(); };
  var lv = $('#lv', t);
  lv.onclick = function () { live = !live; lv.setAttribute('aria-checked', live); $('#lvt', t).textContent = live ? 'Live when you save' : 'Not live'; };
  $('#cp', t).onclick = function () { TK.copy(TK.pageURL(handle), 'Link copied'); };
  $('#sh', t).onclick = function () { TK.share({ title: d.biz, text: (d.biz || '') + ': message us, see the menu and find us here', url: TK.pageURL(handle) }); TK.ev('page_share'); };
  $('#op', t).onclick = function () {
    if (TK.S.mock) { TK.dlg('<div class="mph" style="margin:0 auto"><div class="s">' + TK.lpHTML(Object.assign({}, d, { buttons: enabled }), S.logo, { live: 1 }) + '</div></div><div class="cta-row"><button class="btn line" data-close>Close</button></div>'); return; }
    window.open('/@' + (S.handle || handle), '_blank', 'noopener');
  };
  $('#sv', t).onclick = function () {
    var btn = this, m = $('#m', t); m.textContent = '';
    if (!handle || handle.length < 3) { m.textContent = 'Pick a page address (3 letters or more).'; hd.focus(); return; }
    if (!hOK) { m.textContent = 'That page address is taken. Try another.'; hd.focus(); return; }
    d.links = d.links.filter(function (l) { return l.t.trim() && l.u.trim(); }).map(function (l) { return { t: l.t.trim(), u: /^https?:\/\//i.test(l.u.trim()) ? l.u.trim() : 'https://' + l.u.trim() }; });
    TK.busy(btn, true, 'Saving…');
    var p = handle !== S.handle ? TK.api('handle', { h: handle, set: 1 }).then(function (j) { if (!j.ok) throw { error: j.why }; S.handle = j.h; }) : Promise.resolve();
    p.then(function () { return TK.save({ buttons: enabled, links: d.links, theme: d.theme || 'dark', colour: d.colour || '', waMsg: d.waMsg || '' }, { live: live ? 1 : 0 }); })
      .then(function () {
        TK.busy(btn, false); drawX();
        if (live) TK.dlg('<span class="eyebrow">' + (q.first ? 'All set up' : 'Saved') + '</span><h2>Your page is live</h2><p>' + esc(TK.pageURLShort(S.handle)) + '</p><div class="cta-row"><button class="btn ink" data-copy="' + esc(TK.pageURL(S.handle)) + '">Copy the link</button><a class="btn line" href="#tool=qr?t=page" data-close>Make a QR code for it</a><a class="btn line" href="#" data-close>Back to my tools</a></div><ol class="steps2"><li>Put the link in your Instagram and TikTok bio.</li><li>Add it to your Google Business Profile as your website if you don\'t have one.</li><li>Print the QR code for your counter and window.</li></ol>');
        else TK.toast('Saved. Switch it on when you\'re ready.');
      }).catch(function (e) { TK.busy(btn, false); m.textContent = TK.err(e); });
  };
} });

/* little sheet */
TK.dlg = function (html) {
  var d = $('#dlg'); $('#dlgIn').innerHTML = html;
  if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
};
document.addEventListener('click', function (e) {
  var d = $('#dlg');
  if (e.target.closest('[data-close]') || e.target === d) { if (d.close) d.close(); else d.removeAttribute('open'); }
});


/* ---------- link page stats ---------- */
var SRC_LABEL = { qr: 'QR code', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', whatsapp: 'WhatsApp', google: 'Google', direct: 'Typed in or saved', site: 'Other websites' };
var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
TK.stats = function () { return TK.api('stats'); };
function hbars(list, total) {
  return '<div class="hb">' + list.map(function (x) { return '<div class="hbr"><span>' + esc(x[0]) + '</span><b>' + x[1] + '</b><i style="width:' + Math.max(3, Math.round(x[1] / total * 100)) + '%"></i></div>'; }).join('') + '</div>';
}
TK.statsHTML = function () {
  return TK.stats().then(function (s) {
    if (s.preview) return '<p class="sub" style="text-align:center;margin:0">Preview: on the live site you\'ll see visits and taps here.</p>';
    if (!s.views && !s.tapsN) return '<div style="text-align:center"><p class="sub" style="margin:0 0 12px">No visits yet: share your link.</p><button class="btn line sm" type="button" data-copy="' + esc(TK.pageURL()) + '">Copy my link</button></div>';
    var days = Object.keys(s.days), mx = Math.max.apply(null, days.map(function (d) { return s.days[d]; }).concat([1]));
    var h = '<div class="kv" style="grid-template-columns:repeat(3,1fr)"><div><small>Visits</small><b>' + s.views + '</b></div><div><small>This week</small><b>' + s.week + '</b></div><div><small>Button taps</small><b>' + s.tapsN + '</b></div></div>';
    h += '<span class="lbl2" style="margin:16px 0 6px">Visits each day</span><div class="dbars" role="img" aria-label="Visits each day for the last 30 days">' + days.map(function (d) { var n = s.days[d]; return '<i title="' + d + ': ' + n + '" style="height:' + Math.max(n ? 6 : 2, Math.round(n / mx * 100)) + '%"' + (n ? '' : ' class="z"') + '></i>'; }).join('') + '</div><div class="dbl"><span>' + new Date(days[0]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</span><span>Today</span></div>';
    var taps = Object.keys(s.taps).map(function (k) { var l = TK.LP_LABEL[k] || (/^x\d$/.test(k) ? ((TK.S.biz.links || [])[+k.slice(1)] || {}).t || 'Extra link' : k); return [l, s.taps[k]]; });
    if (taps.length) h += '<span class="lbl2" style="margin:18px 0 6px">What people tapped</span>' + hbars(taps, Math.max.apply(null, taps.map(function (x) { return x[1]; })));
    var src = Object.keys(s.src).map(function (k) { return [SRC_LABEL[k] || k, s.src[k]]; });
    if (src.length) h += '<span class="lbl2" style="margin:18px 0 6px">Where visitors came from</span>' + hbars(src, Math.max.apply(null, src.map(function (x) { return x[1]; })));
    var dow = [0, 0, 0, 0, 0, 0, 0]; days.forEach(function (d) { dow[new Date(d + 'T12:00:00').getDay()] += s.days[d]; });
    var bd = dow.indexOf(Math.max.apply(null, dow)), hrs = s.hours.map(function (n, i) { return [i, n]; }).filter(function (x) { return x[1]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 2);
    var fh = function (i) { return (i % 12 || 12) + (i < 12 ? 'am' : 'pm'); };
    h += '<p class="sub" style="margin-top:16px;text-align:center">Busiest day: <b style="color:var(--ink)">' + DOW[bd] + '</b>' + (hrs.length ? ' · busiest time: <b style="color:var(--ink)">' + hrs.map(function (x) { return fh(x[0]) + '–' + fh((x[0] + 1) % 24); }).join(', ') + '</b>' : '') + '. Good times to post.</p>';
    return h;
  }).catch(function () { return '<p class="sub" style="text-align:center;margin:0">Stats aren\'t available right now.</p>'; });
};

/* =====================================================================
   2. WhatsApp link
   ===================================================================== */
var WA_PRESETS = {
  'Takeaway or restaurant': ['Hi! I\'d like to place an order for collection.', 'Hi! Do you have a table free tonight?', 'Hi! Are you open now?'],
  'Café or dessert shop': ['Hi! I\'d like to order a cake.', 'Hi! Are you open now?', 'Hi! Do you take bookings?'],
  'Barber or beauty': ['Hi! I\'d like to book an appointment.', 'Hi! Have you got any free slots today?', 'Hi! How much is a…'],
  'Shop or retail': ['Hi! Do you have this in stock?', 'Hi! Do you deliver?', 'Hi! What time do you close today?'],
  'Trades or services': ['Hi! I\'d like a quote for…', 'Hi! Are you free this week?', 'Hi! I saw your page and I need help with…'],
  'Events or venue': ['Hi! I\'d like to ask about a booking.', 'Hi! Is this date free?', 'Hi! What packages do you have?'],
  'Charity or community': ['Hi! I\'d like to volunteer.', 'Hi! How can I donate?', 'Hi! I need some help with…'],
  '': ['Hi! I saw your page and I have a question.', 'Hi! I\'d like to order.', 'Hi! I\'d like to book.']
};
TK.reg('wa', { name: 'WhatsApp link', line: 'A link and QR that opens a chat with you, message already typed.', cta: 'Make my WhatsApp link', why: 'Create your free account to make your WhatsApp link and keep it saved for next time.', icon: 'wa', group: 'found', render: function () {
  var b = TK.S.biz, pre = WA_PRESETS[b.type] || WA_PRESETS[''];
  var t = TK.render(TK.toolHead('Get found', 'Your WhatsApp link', 'Customers tap it and a chat with you opens, with a message already typed. No saving your number first.')
    + '<div class="tbody stack">'
    + '<div class="box stack">' + fld('n', 'Your WhatsApp number', b.wa, { type: 'tel', im: 'tel', ph: '07…' }) + '<div class="fld"><label for="msg">Message typed for them <span class="opt">(optional)</span></label><textarea id="msg" maxlength="200" rows="2" style="min-height:76px">' + esc(b.waMsg || pre[0]) + '</textarea></div>'
    + '<div class="chips c" id="pr">' + pre.map(function (p) { return '<button type="button" class="chip" data-p="' + esc(p) + '">' + esc(p.length > 34 ? p.slice(0, 32) + '…' : p) + '</button>'; }).join('') + '</div><div class="msg bad" id="m"></div></div>'
    + '<div class="box stack" style="text-align:center"><h3>Your link</h3><div class="out"><code id="u"></code><button class="btn ink sm" id="cp" type="button">Copy</button></div>'
    + '<div class="cta-row" style="margin:0"><button class="btn wa sm" id="ts" type="button">' + icon('wa') + 'Test it</button><button class="btn line sm" id="sh" type="button">' + icon('share') + 'Share</button><button class="btn line sm" id="sp" type="button">Save to my details</button></div>'
    + '<div class="qrcard" id="qr" style="margin:6px auto 0;box-shadow:none"><b>Scan to message us</b></div><a class="btn line sm" href="#tool=qr?t=wa" style="justify-self:center">' + icon('qr') + 'Style this QR code</a></div>'
    + '<div class="box"><h3>Where to use it</h3><ol class="steps2"><li>Your Instagram and TikTok bio, as the link or under "Contact".</li><li>Google Business Profile: add it as your chat or website link.</li><li>Flyers, menus and the shop window, as the QR code.</li><li>Facebook posts and ads: "Message us to order".</li></ol></div>'
    + TK.pro('', 'If you\'d rather we did it:', 'we can set up an ordering app that takes the order and payment for you.', 'Ask us a question', 'Hi SMR! I use WhatsApp for orders and I\'d like to ask about an ordering app.')
    + '</div>');
  var qrBox = $('#qr', t), cv = document.createElement('canvas'); qrBox.insertBefore(cv, $('b', qrBox));
  function link() { var n = TK.waNum(v(t, 'n')), m = $('#msg', t).value.trim(); return 'https://wa.me/' + n + (m ? '?text=' + encodeURIComponent(m) : ''); }
  function upd() {
    var ok = TK.validMobile(v(t, 'n'));
    $('#m', t).textContent = v(t, 'n') && !ok ? 'That number doesn\'t look right. Use a mobile, e.g. 07700 900123.' : '';
    $('#u', t).textContent = ok ? link().replace('https://', '') : 'Add your number above';
    Q.draw(cv, ok ? link() : 'https://wa.me/', { size: 320, body: 'rounded', eye: 'rounded', ball: 'rounded', fg: '#111111' });
    cv.style.opacity = ok ? 1 : .25;
  }
  upd();
  $('#n', t).oninput = upd; $('#msg', t).oninput = upd;
  $('#pr', t).onclick = function (e) { var c = e.target.closest('[data-p]'); if (c) { $('#msg', t).value = c.getAttribute('data-p'); upd(); } };
  var ok = function () { if (!TK.validMobile(v(t, 'n'))) { TK.toast('Add your WhatsApp number first'); $('#n', t).focus(); return false; } return true; };
  $('#cp', t).onclick = function () { if (ok()) TK.copy(link(), 'Link copied'); };
  $('#ts', t).onclick = function () { if (ok()) window.open(link(), '_blank', 'noopener'); };
  $('#sh', t).onclick = function () { if (ok()) TK.share({ text: 'Message us on WhatsApp', url: link() }); };
  $('#sp', t).onclick = function () { if (!ok()) return; var btn = this; TK.busy(btn, true, 'Saving…'); TK.save({ wa: v(t, 'n'), waMsg: $('#msg', t).value.trim() }).then(function () { TK.busy(btn, false); TK.toast('Saved. Your SMR Link uses it too.'); }).catch(function (e) { TK.busy(btn, false); TK.toast(TK.err(e)); }); };
} });

/* =====================================================================
   3. QR studio
   ===================================================================== */
var QTYPES = [['link', 'Any link', 'link'], ['page', 'Link page', 'page'], ['wa', 'WhatsApp', 'wa'], ['review', 'Reviews', 'review'], ['wifi', 'Wi-Fi', 'wifi'], ['contact', 'Contact', 'contact'], ['instagram', 'Instagram', 'instagram'], ['tiktok', 'TikTok', 'tiktok'], ['email', 'Email', 'email'], ['call', 'Call', 'call']];
var LOOKS = [
  { n: 'Classic', body: 'square', eye: 'square', ball: 'square', fg: '#111111', grad: 0 },
  { n: 'Rounded', body: 'rounded', eye: 'rounded', ball: 'rounded', fg: '#111111', grad: 0 },
  { n: 'Dots', body: 'dots', eye: 'circle', ball: 'circle', fg: '#111111', grad: 0 },
  { n: 'SMR', body: 'rounded', eye: 'leaf', ball: 'leaf', fg: '#6d28d9', fg2: '#db2777', grad: 1, gradType: 'linear' },
  { n: 'Ocean', body: 'soft', eye: 'rounded', ball: 'circle', fg: '#0c4a6e', fg2: '#0e7490', grad: 1, gradType: 'radial' },
  { n: 'Forest', body: 'dots', eye: 'leaf', ball: 'circle', fg: '#065f46', grad: 0 },
  { n: 'Gem', body: 'diamond', eye: 'square', ball: 'rounded', fg: '#1e1b4b', grad: 0 }
];
var CTA = ['Scan me', 'Scan to order', 'Scan for the menu', 'Message us', 'Leave us a review', 'Join our Wi-Fi', 'Follow us', 'Save our number'];
var DEF_CTA = { page: 'Scan me', wa: 'Message us', review: 'Leave us a review', wifi: 'Join our Wi-Fi', contact: 'Save our number', instagram: 'Follow us', tiktok: 'Follow us', link: 'Scan me', email: 'Email us', call: 'Call us' };
function shapeThumb(kind, s) {
  var d, ev = '';
  if (kind === 'body') { var g = [[1, 1, 0], [1, 0, 1], [0, 1, 1]], D = function (r, c) { return r >= 0 && c >= 0 && r < 3 && c < 3 && g[r][c]; }; d = ''; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) if (g[r][c]) d += cell(c, r, s, [D(r - 1, c), D(r, c + 1), D(r + 1, c), D(r, c - 1)]); return '<svg viewBox="-.2 -.2 3.4 3.4"><path d="' + d + '" fill="currentColor"/></svg>'; }
  if (kind === 'eye') { d = eyeFrame(0, 0, s); ev = ' fill-rule="evenodd"'; }
  else d = eyeFrame(0, 0, 'square').replace(/.*/, '') + eyeBall(0, 0, s);
  return '<svg viewBox="-.3 -.3 7.6 7.6">' + (kind === 'ball' ? '<path d="' + eyeFrame(0, 0, 'square') + '" fill="currentColor" fill-rule="evenodd" opacity=".35"/>' : '') + '<path d="' + d + '" fill="currentColor"' + ev + '/></svg>';
}
function shapes(name, list, cur, kind) { return '<div class="shapes" data-shp="' + name + '">' + list.map(function (s) { return '<button type="button" class="shp" data-v="' + s[0] + '" aria-pressed="' + (cur === s[0]) + '" aria-label="' + s[1] + '" title="' + s[1] + '">' + shapeThumb(kind, s[0]) + '</button>'; }).join('') + '</div>'; }
TK.reg('qr', { name: 'QR code studio', line: 'QR codes in your colours with your logo, ready to print.', cta: 'Make a QR code', why: 'Create your free account to make QR codes. Your codes and designs are saved, ready to print again.', icon: 'qr', group: 'found', render: function (q) {
  var b = TK.S.biz, QS = JSON.parse(JSON.stringify(TK.get('qr', null) || { cur: null, saved: [] })), cur = QS.cur || {};
  if (!QS.saved) QS.saved = [];
  var from = q.d ? QS.saved.filter(function (x) { return x.id === q.d; })[0] : null;
  if (from) cur = { type: from.type, f: from.f, design: from.design };
  var DEF_O = { body: 'rounded', eye: 'rounded', ball: 'rounded', fg: '#111111', fg2: '#6d28d9', grad: 0, gradType: 'linear', eyeCol: '', bg: '#ffffff', logo: 0, logoSrc: 'mine', logoSize: 'm', frame: 'label', frameText: '', frameCol: '#111111' };
  var o = Object.assign({}, DEF_O, TK.ls('qrd') || {}, cur.design || {});
  var F = Object.assign({}, cur.f || {});   // what was typed in each mode (except Wi-Fi), so nothing is swapped back to the profile on return
  var okT = function (x) { return QTYPES.some(function (y) { return y[0] === x; }); };
  var type = q.t && okT(q.t) ? q.t : cur.type && okT(cur.type) ? cur.type : 'link';
  if (q.u && type === 'link') F.ql = q.u;
  var wifi = TK.ls('wifi') || { s: '', p: '', sec: 'WPA' }, ownLogo = null, ownLogoSrc = TK.ls('qrlogo') || '';
  if (!o.frameText) o.frameText = DEF_CTA[type];
  var t = TK.render(TK.toolHead('Get found', 'QR code studio', 'Pick what it opens, make it yours, then download it for print or socials.')
    + '<div class="tbody wide">' + (QS.saved.length ? '<div class="box stack" id="svl" style="margin-bottom:14px"><h3>Your saved QR codes</h3><div class="res">' + QS.saved.map(function (x) { return '<div class="ri"><div class="t"><b>' + esc(x.name) + '</b><small>' + esc(x.label || '') + '</small></div><a class="btn line sm" href="#tool=qr?d=' + esc(x.id) + '" style="min-height:36px;padding:0 12px">Open</a><button class="ib" type="button" data-qdel="' + esc(x.id) + '" aria-label="Delete ' + esc(x.name) + '">' + icon('x') + '</button></div>'; }).join('') + '</div></div>' : '')
    + '<div class="segs" role="tablist" id="ty">' + QTYPES.map(function (x) { return '<button class="seg" role="tab" data-t="' + x[0] + '" aria-selected="' + (x[0] === type) + '">' + icon(x[2]) + x[1] + '</button>'; }).join('') + '</div>'
    + '<div class="split" style="margin-top:16px"><div class="stack">'
    + '<div class="box stack" id="ct"></div>'
    + '<div class="box stack"><h3>Style</h3><div class="chips c" id="lk">' + LOOKS.map(function (l, i) { return '<button type="button" class="chip" data-l="' + i + '">' + l.n + '</button>'; }).join('') + '</div>'
    + '<details class="more" open><summary>Shapes</summary><div class="in"><span class="lbl2">Pattern</span>' + shapes('body', [['square', 'Square'], ['rounded', 'Rounded'], ['soft', 'Soft'], ['dots', 'Dots'], ['diamond', 'Diamond']], o.body, 'body')
    + '<span class="lbl2">Corner frames</span>' + shapes('eye', [['square', 'Square'], ['rounded', 'Rounded'], ['circle', 'Circle'], ['leaf', 'Leaf']], o.eye, 'eye')
    + '<span class="lbl2">Corner centres</span>' + shapes('ball', [['square', 'Square'], ['rounded', 'Rounded'], ['circle', 'Circle'], ['leaf', 'Leaf']], o.ball, 'ball') + '</div></details>'
    + '<details class="more" open><summary>Colours</summary><div class="in"><span class="lbl2">Code colour</span>' + swatches('fg', o.fg, ['#111111', '#1e1b4b', '#6d28d9', '#be185d', '#065f46', '#0c4a6e', '#9a3412', '#7f1d1d'])
    + '<label class="chk" style="justify-content:center"><input type="checkbox" id="gr"' + (o.grad ? ' checked' : '') + '> Fade into a second colour</label><div id="gro"' + (o.grad ? '' : ' hidden') + ' class="stack">' + swatches('fg2', o.fg2, ['#6d28d9', '#db2777', '#0e7490', '#047857', '#b45309', '#111111']) + chips('gt', [['linear', 'Corner to corner'], ['radial', 'From the middle']], o.gradType) + '</div>'
    + '<label class="chk" style="justify-content:center"><input type="checkbox" id="ec"' + (o.eyeCol ? ' checked' : '') + '> Different colour for the corners</label><div id="eco"' + (o.eyeCol ? '' : ' hidden') + '>' + swatches('eyc', o.eyeCol || '#db2777', ['#db2777', '#6d28d9', '#ea580c', '#059669', '#111111']) + '</div>'
    + '<span class="lbl2">Background</span>' + chips('bg', [['#ffffff', 'White'], ['transparent', 'See-through'], ['#fbf6ee', 'Cream'], ['custom', 'Pick']], ['#ffffff', 'transparent', '#fbf6ee'].indexOf(o.bg) >= 0 ? o.bg : 'custom') + '<input type="color" id="bgc" value="' + (/^#/.test(o.bg) ? o.bg : '#ffffff') + '" hidden></div></details>'
    + '<details class="more" open><summary>Logo in the middle</summary><div class="in" id="lgo"></div></details>'
    + '<details class="more" open><summary>Frame and words</summary><div class="in">' + chips('fr', [['none', 'No frame'], ['label', 'Label underneath'], ['bubble', 'Full frame']], o.frame)
    + '<div id="fro" class="stack"><div class="chips c" id="ctc">' + CTA.map(function (c) { return '<button type="button" class="chip" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>'
    + '<div class="fld"><label for="ft">Words</label><input id="ft" maxlength="28" value="' + esc(o.frameText) + '"></div><span class="lbl2" style="text-align:center">Frame colour</span>' + swatches('fc', o.frameCol, ['#111111', '#6d28d9', '#db2777', '#25d366', '#0c4a6e', '#ea580c', '#b91c1c']) + '</div></div></details>'
    + '</div></div>'
    + '<div class="side"><div class="qrstage" id="stage"><div class="qrprev" id="qp"><canvas id="cv"></canvas></div><span class="scan ok" id="sc"></span>'
    + '<p class="qrdest" id="qdst"></p>'
    + '<div class="cta-row" style="margin:0"><button class="btn ink sm" id="dp" type="button">' + icon('dl') + 'Download PNG</button><button class="btn line sm" id="ds" type="button">SVG for print</button><button class="btn line sm" id="sh" type="button">' + icon('share') + 'Share</button></div>'
    + '<div class="cta-row" style="margin:0"><button class="btn line sm" id="sv" type="button">' + icon('plus') + (from ? 'Update “' + esc(from.name) + '”' : 'Save this QR code') + '</button></div>' + TK.svBadge('qr')
    + '<p class="fine" style="max-width:300px">This code holds the address shown above and can\'t be changed after printing. If you might change where it goes, use your business link page: you can change what\'s on that page any time. Print it at least 2.5 cm wide and test it with your own phone first.</p></div></div></div>'
    + TK.pro('', 'Want it printed?', 'we design and print tabletop QR signs, counter stands, stickers and window graphics with your code on, for tables, takeaway counters and windows.', 'Ask about printing', 'Hi SMR! I\'ve made a QR code with the SMR Toolkit and I\'d like to ask about printed tabletop QR signs.')
    + '</div>');
  var cv = $('#cv', t);
  var payload = function () {
    var W = function (id) { return v(t, id); };
    switch (type) {
      case 'page': return TK.S.handle ? TK.pageURL(TK.S.handle) + '?s=qr' : '';
      case 'wa': { var n = TK.waNum(W('qn')); return TK.validMobile(W('qn')) ? 'https://wa.me/' + n + (W('qm') ? '?text=' + encodeURIComponent(W('qm')) : '') : ''; }
      case 'review': return W('qr') ? (/^https?:/i.test(W('qr')) ? W('qr') : 'https://' + W('qr')) : '';
      case 'link': return W('ql') ? (/^[a-z]+:/i.test(W('ql')) ? W('ql') : 'https://' + W('ql')) : '';
      case 'wifi': return W('ws') ? Q.wifi(W('ws'), W('wp'), wifi.sec) : '';
      case 'contact': return (W('cn') || W('co')) ? Q.vcard({ name: W('cn'), org: W('co'), title: W('cj'), tel: W('ct'), email: W('cem'), url: W('cu'), adr: W('ca'), pc: W('cpc') }) : '';
      case 'instagram': return W('qi') ? 'https://instagram.com/' + W('qi').replace(/^@/, '') : '';
      case 'tiktok': return W('qt') ? 'https://www.tiktok.com/@' + W('qt').replace(/^@/, '') : '';
      case 'email': return W('qe') ? 'mailto:' + W('qe') + (W('qs') ? '?subject=' + encodeURIComponent(W('qs')) : '') : '';
      case 'call': return W('qc') ? 'tel:' + W('qc').replace(/[^\d+]/g, '') : '';
    }
    return '';
  };
  function content() {
    var h = '';
    switch (type) {
      case 'page': h = '<h3>Your link page</h3>' + (TK.S.handle ? '<div class="out"><code>' + esc(TK.pageURLShort(TK.S.handle)) + '</code></div>' + (TK.S.live ? '' : '<div class="msg info">Your page isn\'t public yet, so anyone scanning this code will see "This page isn\'t available". You can still download a proof to check the design. <a class="btn grad sm" href="#tool=page" style="margin-top:8px">Publish my page</a></div>') : '<div class="msg info">Set up your SMR Link first.</div><a class="btn ink sm" href="#tool=page" style="justify-self:center">Make my link page</a>'); break;
      case 'wa': h = '<h3>WhatsApp chat</h3>' + fld('qn', 'WhatsApp number', b.wa, { type: 'tel', im: 'tel', ph: '07…' }) + fld('qm', 'Message typed for them', b.waMsg || 'Hi! ', { opt: 1, max: 200 }); break;
      case 'review': h = '<h3>Google reviews</h3>' + fld('qr', 'Your Google review link', b.review, { type: 'url', im: 'url', ph: 'https://g.page/r/…', help: '<a href="#tool=reviews" style="color:var(--mut)">How to find it</a>' }); break;
      case 'link': h = '<h3>Any link<small>Paste any web address: a menu, a booking page, a form, a video, a post. The code opens exactly this address.</small></h3>' + fld('ql', 'Web address', 'ql' in F ? F.ql : '', { type: 'url', im: 'url', ph: 'https://' }) + (b.website || b.menu ? '<div class="chips c" id="qlq">' + [['website', 'My website'], ['menu', 'My menu'], ['order', 'My ordering page'], ['booking', 'My booking page']].filter(function (x) { return b[x[0]]; }).map(function (x) { return '<button type="button" class="chip" data-ql="' + esc(b[x[0]]) + '">' + x[1] + '</button>'; }).join('') + '</div>' : ''); break;
      case 'wifi': h = '<h3>Wi-Fi<small>Customers scan it to join, no typing. This is never sent to us: it stays on this phone.</small></h3>' + fld('ws', 'Network name', wifi.s, { ac: 'off' }) + fld('wp', 'Password', wifi.p, { ac: 'off' }) + chips('sec', [['WPA', 'WPA/WPA2'], ['WEP', 'WEP'], ['none', 'No password']], wifi.sec); break;
      case 'contact': h = '<h3>Save my contact<small>Scanning adds you straight to their phone\'s contacts. Great on business cards.</small></h3><div class="row2">' + fld('cn', 'Name', TK.S.user ? TK.S.user.name : '', { ac: 'name' }) + fld('cj', 'Job title', '', { opt: 1 }) + '</div>' + fld('co', 'Business', b.biz) + '<div class="row2">' + fld('ct', 'Phone', b.phone || b.wa, { type: 'tel', im: 'tel' }) + fld('cem', 'Email', b.email, { type: 'email', im: 'email' }) + '</div>' + fld('cu', 'Website', b.website || (TK.S.handle && TK.S.live ? TK.pageURL(TK.S.handle) : ''), { opt: 1, type: 'url', im: 'url' }) + '<div class="row2">' + fld('ca', 'Address', b.address, { opt: 1 }) + fld('cpc', 'Postcode', b.postcode, { opt: 1, max: 12 }) + '</div>'; break;
      case 'instagram': h = '<h3>Instagram</h3>' + fld('qi', 'Instagram name', b.instagram ? '@' + b.instagram : '', { ph: '@yourname' }); break;
      case 'tiktok': h = '<h3>TikTok</h3>' + fld('qt', 'TikTok name', b.tiktok ? '@' + b.tiktok : '', { ph: '@yourname' }); break;
      case 'email': h = '<h3>Email</h3>' + fld('qe', 'Email address', b.email, { type: 'email', im: 'email' }) + fld('qs', 'Subject', 'Enquiry', { opt: 1 }); break;
      case 'call': h = '<h3>Call</h3>' + fld('qc', 'Phone number', b.phone || b.wa, { type: 'tel', im: 'tel' }); break;
    }
    $('#ct', t).innerHTML = h;
    $$('#ct input', t).forEach(function (i) { if (type !== 'wifi' && i.id && (i.id in F)) i.value = F[i.id]; });
    var qlq = $('#qlq', t); if (qlq) qlq.onclick = function (e) { var c = e.target.closest('[data-ql]'); if (c) { $('#ql', t).value = c.getAttribute('data-ql'); keep(); draw(); } };
    if (type === 'wifi') bindChips(t, 'sec', function (x) { wifi.sec = x; TK.ls('wifi', wifi); draw(); });
    logoUI();
  }
  function logoUI() {
    var opts = [['0', 'No logo']];
    if (TK.S.logo) opts.push(['mine', 'My logo']);
    if (type === 'wa') opts.push(['wa', 'WhatsApp']);
    opts.push(['up', ownLogoSrc ? 'Other picture' : 'Upload a picture']);
    var cur = !o.logo ? '0' : o.logoSrc;
    if (cur === 'mine' && !TK.S.logo) cur = '0';
    if (cur === 'wa' && type !== 'wa') cur = TK.S.logo ? 'mine' : '0';
    if (cur === '0') o.logo = 0; else o.logoSrc = cur;
    $('#lgo', t).innerHTML = chips('lg', opts, cur) + '<input type="file" id="lgf" accept="image/*" hidden>' + '<div id="lgs"' + (o.logo ? '' : ' hidden') + '><span class="lbl2" style="text-align:center">Size</span>' + chips('ls', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], o.logoSize) + '</div><p class="fine">With a logo we add extra back-up so the code still scans. ' + (TK.S.logo ? '' : '<a href="#tool=profile">Add your logo to your details</a> to use it everywhere.') + '</p>';
    bindChips(t, 'lg', function (x) {
      if (x === 'up') { $('#lgf', t).click(); return; }
      o.logo = x === '0' ? 0 : 1; if (o.logo) o.logoSrc = x; $('#lgs', t).hidden = !o.logo; draw();
    });
    bindChips(t, 'ls', function (x) { o.logoSize = x; draw(); });
    $('#lgf', t).onchange = function () { var f = this.files[0]; if (!f) return; TK.squareImage(f, 500).then(function (d) { ownLogoSrc = d; TK.ls('qrlogo', d); o.logo = 1; o.logoSrc = 'up'; logoUI(); draw(); }).catch(function (e) { TK.toast(TK.err(e)); }); };
  }
  function logoSrc() { return !o.logo ? '' : o.logoSrc === 'mine' ? TK.S.logo : o.logoSrc === 'wa' ? Q.waLogo() : ownLogoSrc; }
  var verT, lastImg = null, lastSrc = null;
  function draw() {
    var txt = payload(), src = logoSrc();
    TK.ls('qrd', Object.assign({}, o, { frameText: o.frameText }));
    var dd = $('#qdst', t); if (dd) dd.innerHTML = txt ? 'Opens: <b>' + esc(destLabel(txt)) + '</b>' + (type === 'page' && !TK.S.live ? '<br>Proof only: this page isn\'t public yet' : '') : 'Fill in the details to make your code';
    var go = function (img) {
      lastImg = img;
      var oo = Object.assign({}, o, { size: 720, logo: !!(o.logo && img), logoImg: img, frameText: o.frame === 'none' ? '' : o.frameText });
      Q.draw(cv, txt || 'https://smrgraphics.co.uk/toolkit', oo);
      cv.style.opacity = txt ? 1 : .2;
      $('#qp', t).style.background = o.bg === 'transparent' ? 'repeating-conic-gradient(#e9e9ee 0 25%,#fff 0 50%) 50%/16px 16px' : '#fff';
      var sc = $('#sc', t), c = Q.check(oo, cv._qrP);
      if (!txt) { sc.className = 'scan warn'; sc.textContent = 'Fill in the details to make your code'; }
      else { sc.className = 'scan ' + c.lvl; sc.textContent = c.t; }
      clearTimeout(verT);
      if (txt) verT = setTimeout(function () { Q.verify(cv, txt).then(function (r) { if (r === true && c.lvl !== 'bad') { sc.className = 'scan ok'; sc.textContent = 'Checked: this code scans'; } else if (r === false) { sc.className = 'scan warn'; sc.textContent = 'Our check couldn\'t read it. Try simpler shapes or more contrast.'; } }); }, 500);
      $$('#lk .chip', t).forEach(function (x) { var L = LOOKS[+x.getAttribute('data-l')]; x.setAttribute('aria-pressed', L.body === o.body && L.eye === o.eye && L.ball === o.ball && L.fg === o.fg && !!L.grad === !!o.grad); });
    };
    if (src === lastSrc) go(lastImg); else Q.loadImg(src).then(function (i) { lastSrc = src; go(i); });
  }
  function destLabel(x) {
    if (type === 'wifi') return 'Join Wi-Fi “' + v(t, 'ws') + '”';
    if (type === 'contact') return 'Save contact: ' + [v(t, 'cn'), v(t, 'co')].filter(Boolean).join(', ');
    if (type === 'wa') return 'WhatsApp chat with ' + v(t, 'qn') + (v(t, 'qm') ? ', message: “' + v(t, 'qm') + '”' : '');
    return x.replace(/^mailto:/, 'Email ').replace(/^tel:/, 'Call ');
  }
  var saveCur = TK.debounce(function () { QS.cur = { type: type, f: F, design: o }; TK.put('qr', QS); }, 600);
  function keep() { $$('#ct input,#ct textarea', t).forEach(function (i) { if (type !== 'wifi' && i.id) F[i.id] = i.value; }); saveCur(); }
  content(); Q.fontReady().then(draw);
  $('#ty', t).onclick = function (e) {
    var s = e.target.closest('[data-t]'); if (!s) return;
    var was = DEF_CTA[type]; type = s.getAttribute('data-t');
    $$('#ty .seg', t).forEach(function (x) { x.setAttribute('aria-selected', x === s); });
    if (o.frameText === was || !o.frameText) { o.frameText = DEF_CTA[type]; $('#ft', t).value = o.frameText; }
    content(); draw(); saveCur();
  };
  $('#ct', t).addEventListener('input', function () { if (type === 'wifi') { wifi.s = v(t, 'ws'); wifi.p = v(t, 'wp'); TK.ls('wifi', wifi); } else keep(); });
  $('#ct', t).addEventListener('input', TK.debounce(draw, 150));
  t.addEventListener('click', function (e) { if (e.target.closest('.chip,.shp,.swt,#ty .seg')) setTimeout(function () { saveCur(); }, 0); });
  t.addEventListener('change', function () { saveCur(); });
  $('#sv', t).onclick = function () {
    if (!ready()) return;
    var nm = from ? from.name : prompt('Name this QR code (for example "Table menu" or "Counter reviews")', o.frameText || DEF_CTA[type]);
    if (!nm) return;
    var item = { id: from ? from.id : Date.now().toString(36), name: String(nm).slice(0, 40), type: type, f: type === 'wifi' ? {} : JSON.parse(JSON.stringify(F)), design: JSON.parse(JSON.stringify(o)), label: type === 'wifi' ? 'Wi-Fi (details stay on the device that made it)' : destLabel(payload()).slice(0, 80), at: Date.now() };
    QS.saved = QS.saved.filter(function (x) { return x.id !== item.id; }); QS.saved.unshift(item); QS.saved = QS.saved.slice(0, 30);
    QS.cur = { type: type, f: F, design: o }; TK.put('qr', QS, true); TK.toast(from ? 'Updated' : 'Saved as “' + item.name + '”');
  };
  var svl = $('#svl', t); if (svl) svl.onclick = function (e) { var d = e.target.closest('[data-qdel]'); if (!d || !confirm('Delete this saved QR code? Printed copies keep working.')) return; QS.saved = QS.saved.filter(function (x) { return x.id !== d.getAttribute('data-qdel'); }); TK.put('qr', QS, true); d.closest('.ri').remove(); };
  $('#lk', t).onclick = function (e) { var c = e.target.closest('[data-l]'); if (!c) return; var L = LOOKS[+c.getAttribute('data-l')]; Object.assign(o, { body: L.body, eye: L.eye, ball: L.ball, fg: L.fg, fg2: L.fg2 || o.fg2, grad: L.grad, gradType: L.gradType || 'linear', eyeCol: '' }); syncDesign(); draw(); };
  function syncDesign() {
    ['body', 'eye', 'ball'].forEach(function (k) { $$('[data-shp="' + k + '"] .shp', t).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-v') === o[k]); }); });
    $('#gr', t).checked = !!o.grad; $('#gro', t).hidden = !o.grad; $('#ec', t).checked = !!o.eyeCol; $('#eco', t).hidden = !o.eyeCol;
    $$('[data-sws="fg"] .swt', t).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-col') === o.fg); });
  }
  ['body', 'eye', 'ball'].forEach(function (k) { $('[data-shp="' + k + '"]', t).onclick = function (e) { var x = e.target.closest('.shp'); if (!x) return; o[k] = x.getAttribute('data-v'); syncDesign(); draw(); }; });
  bindSwatches(t, 'fg', function (c) { o.fg = c; draw(); });
  bindSwatches(t, 'fg2', function (c) { o.fg2 = c; draw(); });
  bindSwatches(t, 'eyc', function (c) { o.eyeCol = c; draw(); });
  bindSwatches(t, 'fc', function (c) { o.frameCol = c; draw(); });
  $('#gr', t).onchange = function () { o.grad = this.checked ? 1 : 0; $('#gro', t).hidden = !o.grad; draw(); };
  $('#ec', t).onchange = function () { o.eyeCol = this.checked ? ($('[data-sws="eyc"] .swt[aria-pressed=true]', t) || {}).getAttribute ? ($('[data-sws="eyc"] .swt[aria-pressed=true]', t).getAttribute('data-col') || '#db2777') : '#db2777' : ''; $('#eco', t).hidden = !o.eyeCol; draw(); };
  bindChips(t, 'gt', function (x) { o.gradType = x; draw(); });
  bindChips(t, 'bg', function (x) { if (x === 'custom') { var c = $('#bgc', t); c.click(); return; } o.bg = x; draw(); });
  $('#bgc', t).oninput = function () { o.bg = this.value; draw(); };
  bindChips(t, 'fr', function (x) { o.frame = x; $('#fro', t).hidden = x === 'none'; draw(); });
  $('#fro', t).hidden = o.frame === 'none';
  $('#ctc', t).onclick = function (e) { var c = e.target.closest('[data-c]'); if (!c) return; o.frameText = c.getAttribute('data-c'); $('#ft', t).value = o.frameText; draw(); };
  $('#ft', t).oninput = function () { o.frameText = this.value; draw(); };
  var fname = function (ext) { return 'qr-' + (TK.slug(b.biz) || 'smr') + '-' + type + '.' + ext; };
  var ready = function () { if (!payload()) { TK.toast('Fill in the details first'); return false; } return true; };
  function big() { var c = document.createElement('canvas'); Q.draw(c, payload(), Object.assign({}, o, { size: 2000, logo: !!(o.logo && lastImg), logoImg: lastImg, frameText: o.frame === 'none' ? '' : o.frameText })); return c; }
  $('#dp', t).onclick = function () { if (!ready()) return; Q.blob(big()).then(function (bl) { TK.download(bl, fname('png')); TK.ev('qr_dl', type); }); };
  $('#ds', t).onclick = function () { if (!ready()) return; var s = Q.svg(payload(), Object.assign({}, o, { logo: !!(o.logo && lastImg), frameText: o.frame === 'none' ? '' : o.frameText }), Q.toDataURL(lastImg)); TK.download(new Blob([s], { type: 'image/svg+xml' }), fname('svg')); TK.ev('qr_svg', type); };
  $('#sh', t).onclick = function () { if (!ready()) return; Q.blob(big()).then(function (bl) { TK.shareFile(bl, fname('png'), o.frameText); }); };
} });

/* =====================================================================
   4. More Google reviews
   ===================================================================== */
TK.reg('reviews', { name: 'Get more reviews', line: 'Your Google review link, ready messages and a counter QR.', cta: 'Get my review link', why: 'Create your free account to set up your Google review link, messages and counter QR.', icon: 'review', group: 'found', render: function () {
  var b = TK.S.biz, nm = b.biz || 'us';
  var t = TK.render(TK.toolHead('Get found', 'Get more Google reviews', 'More good reviews means more people pick you. The trick is making it one tap for happy customers.')
    + '<div class="tbody stack">'
    + '<div class="box"><h3>1. Find your review link</h3><ol class="steps2"><li>On your phone, search your business name on Google while signed in to the Google account that manages your Business Profile.</li><li>Your profile tools appear above the results. Tap <b>Ask for reviews</b> (on some phones it\'s <b>Get more reviews</b>).</li><li>Copy the link it gives you and paste it below.</li></ol><p class="fine" style="margin-top:12px">No Google Business Profile yet? That comes first: <a href="https://www.google.com/business/" target="_blank" rel="noopener">create or claim it on Google</a> (free), then come back for the review link. We can set it up for you too.</p></div>'
    + '<div class="box stack"><h3>2. Paste it here</h3>' + fld('rl', 'Your Google review link', b.review, { type: 'url', im: 'url', ph: 'https://g.page/r/…' }) + '<div class="msg" id="rm"></div><div class="cta-row" style="margin:0"><button class="btn ink sm" id="rs" type="button">Save it</button><button class="btn line sm" id="rt" type="button">' + icon('open') + 'Test it</button></div></div>'
    + '<div class="box stack"><h3>3. Ask every customer<small>Right after their visit or order. Copy a message, or send it on WhatsApp.</small></h3><div id="msgs" class="stack"></div></div>'
    + '<div class="box stack" style="text-align:center"><h3>4. Put it on the counter</h3><div class="qrcard" id="qr" style="margin:0 auto;box-shadow:none"></div><div class="cta-row" style="margin:0"><button class="btn ink sm" id="qd" type="button">' + icon('dl') + 'Download</button><a class="btn line sm" href="#tool=qr?t=review" id="sty">' + icon('qr') + 'Style it</a></div></div>'
    + '<div class="box"><h3>Good to know</h3><ol class="steps2"><li>Google doesn\'t allow paying for reviews or giving discounts or freebies in return for them, so just ask nicely.</li><li>Ask everyone, not only the people you think will be kind. Picking and choosing is also against Google\'s rules.</li><li>Reply to every review, good or bad. Other customers read the replies.</li></ol></div>'
    + TK.pro('', 'If you\'d rather we did it:', 'we can make you a tap-and-scan review stand or card for your counter or tables (customers tap their phone or scan the code and land straight on your review page), and our apps and websites can send review requests after each order.', 'Ask us a question', 'Hi SMR! I\'d like to ask about a tap-and-scan review stand or card for my shop, and getting more Google reviews.')
    + '</div>');
  var cv = document.createElement('canvas'); $('#qr', t).appendChild(cv);
  function link() { var u = v(t, 'rl'); return u ? (/^https?:/i.test(u) ? u : 'https://' + u) : ''; }
  function upd() {
    var u = link(), m = $('#rm', t);
    m.className = 'msg'; m.textContent = '';
    if (u && !/google\.|g\.page|goo\.gl/i.test(u)) { m.className = 'msg info'; m.textContent = 'That doesn\'t look like a Google link. Tap Test it and check it opens your review box.'; }
    else if (u) { m.className = 'msg'; m.textContent = 'Tap Test it to check it opens your review box.'; }
    $('#qd', t).disabled = !u;
    var M = [
      'Hi! Thanks for coming to ' + nm + ' today. We\'d really value your honest feedback. Could you leave us a quick Google review? ',
      'Thank you for your order! If you have a minute, we\'d love your honest thoughts in a Google review: ',
      'Thanks for choosing us! Reviews help other people find a local business like ours. Tell us how we did here, it takes 30 seconds: '
    ];
    $('#msgs', t).innerHTML = (u ? '' : '<p class="fine" style="margin:0">Examples. Paste your review link above and they\'re ready to send.</p>') + M.map(function (x) { var full = x + u; return '<div class="say' + (u ? '' : ' ex') + '">' + esc(x) + (u ? esc(u) : '<i style="opacity:.7">(your review link goes here)</i>') + '</div>' + (u ? '<div class="cta-row" style="margin:-6px 0 4px"><button class="btn line sm" type="button" data-copy="' + esc(full) + '">' + icon('copy') + 'Copy</button><a class="btn wa sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(full) + '">' + icon('wa') + 'Send on WhatsApp</a></div>' : ''); }).join('');
    Q.fontReady().then(function () { Q.draw(cv, u || 'https://smrgraphics.co.uk/toolkit', { size: 360, body: 'rounded', eye: 'rounded', ball: 'circle', fg: '#111111', frame: 'label', frameText: 'Leave us a review', frameCol: '#111111' }); cv.style.opacity = u ? 1 : .2; });
  }
  upd();
  $('#rl', t).oninput = TK.debounce(upd, 250);
  $('#sty', t).onclick = function () { if (link() && link() !== b.review) TK.save({ review: link() }).catch(function () {}); };
  $('#rt', t).onclick = function () { if (link()) window.open(link(), '_blank', 'noopener'); else TK.toast('Paste your link first'); };
  $('#rs', t).onclick = function () { var btn = this; if (!link()) { TK.toast('Paste your link first'); return; } TK.busy(btn, true, 'Saving…'); TK.save({ review: link() }).then(function () { TK.busy(btn, false); TK.toast('Saved. It\'s on your SMR Link too.'); }).catch(function (e) { TK.busy(btn, false); TK.toast(TK.err(e)); }); };
  $('#qd', t).onclick = function () { if (!link()) { TK.toast('Paste your link first'); return; } var c = document.createElement('canvas'); Q.draw(c, link(), { size: 2000, body: 'rounded', eye: 'rounded', ball: 'circle', fg: '#111111', frame: 'label', frameText: 'Leave us a review', frameCol: '#111111' }); Q.blob(c).then(function (bl) { TK.download(bl, 'review-qr-' + (TK.slug(b.biz) || 'smr') + '.png'); }); };
} });

/* =====================================================================
   Website check
   ===================================================================== */
function ymd(d) { return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
function longDate(ts) { return new Date(ts * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
TK.ics = function (title, ts, note) {
  var d = new Date(ts * 1000), rem = new Date(d.getTime() - 30 * 86400000), end = new Date(rem.getTime() + 86400000);
  var esc2 = function (s) { return String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); };
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SMR Digital//SMR Toolkit//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    'UID:' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@smrtoolkit', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
    'DTSTART;VALUE=DATE:' + ymd(rem), 'DTEND;VALUE=DATE:' + ymd(end), 'SUMMARY:' + esc2(title), 'DESCRIPTION:' + esc2(note + ' Due on ' + longDate(ts) + '.'),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc2(title), 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return L.join('\r\n');
};
TK.gcal = function (title, ts, note) { var rem = new Date(ts * 1000 - 30 * 86400000), end = new Date(rem.getTime() + 86400000); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + ymd(rem) + '/' + ymd(end) + '&details=' + encodeURIComponent(note + ' Due on ' + longDate(ts) + '.'); };
TK.reg('webcheck', { name: 'Website check', line: 'Is your website working, secure, quick and phone-friendly?', cta: 'Check my website', why: 'Create your free account to check your website.', icon: 'website', group: 'found', render: function (q) {
  var b = TK.S.biz;
  var t = TK.render(TK.toolHead('Get found', 'Website check', 'One quick look at your website: does it work, is it secure, is it quick, and does it look right on phones?')
    + '<div class="tbody stack"><div class="box stack"><div class="fld"><label for="wu">Your website</label><input id="wu" value="' + esc(niceURL(b.website || '')) + '" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="yourbusiness.co.uk" maxlength="200"></div><button class="btn ink" id="go" type="button" style="justify-self:center">Check my website</button><p class="fine">We look at the page once, like a visitor would. Nothing is saved.</p></div>'
    + '<div id="res" class="stack"></div>'
    + TK.pro('', 'If you\'d rather we fixed these:', 'our care plan keeps an eye on your website, security and renewals for you, or we can build you a new one.', 'Ask us a question', 'Hi SMR! I\'ve run the website check in the SMR Toolkit and I\'d like help with my website.')
    + '</div>');
  var res = $('#res', t);
  function row(lvl, title, val, what, tip, extra) {
    var c = { ok: 'free', warn: 'unknown', bad: 'taken' }[lvl], lab = { ok: 'Good', warn: 'Check', bad: 'Fix' }[lvl];
    return '<div class="fix" style="padding:16px"><div style="display:flex;align-items:center;gap:10px;justify-content:space-between"><b style="font:700 1rem Man,sans-serif">' + esc(title) + '</b><span class="st ' + c + '"' + (lvl === 'bad' ? ' style="background:#2a1214;color:#ffb3b3"' : '') + '>' + lab + '</span></div>'
      + (val ? '<p style="margin-top:4px;color:var(--ink)">' + val + '</p>' : '') + '<p style="margin-top:4px">' + esc(what) + '</p>' + (lvl !== 'ok' && tip ? '<p class="us"><b>Free fix:</b> ' + esc(tip) + '</p>' : '') + (extra || '') + '</div>';
  }
  function cal(kind, ts, title, note) {
    return '<div class="cta-row" style="justify-content:flex-start;margin-top:10px"><button class="btn line sm" type="button" data-ics="' + kind + '">' + icon('booking') + 'Add to my calendar</button><a class="btn line sm" target="_blank" rel="noopener" href="' + esc(TK.gcal(title, ts, note)) + '">Google Calendar</a></div>';
  }
  var last = null;
  function show(r) {
    last = r;
    if (r.preview) { res.innerHTML = '<div class="msg info">Preview: the live site checks your website for real.</div>'; return; }
    var when = new Date((r.at || Date.now() / 1000) * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    var head = '<p class="fine" style="margin:0 0 4px">Checked <b style="color:#fff">' + esc(r.host) + '</b> at ' + when + (r.path && r.path !== '/' ? '. We check the home page (' + esc(r.host) + '/), not ' + esc(r.path) + '.' : '') + '</p>';
    if (!r.ok && r.blocked) { res.innerHTML = head + '<div class="box" style="text-align:center"><b class="poor" style="font:400 1.375rem Pop,sans-serif">The site blocked our checker</b><p class="sub">' + esc(r.host) + ' has bot protection that stopped our check, so we couldn\'t look at the page. Visitors in a normal browser may see it fine. Open it on your phone to make sure.</p></div>'; return; }
    if (!r.ok && !r.code) { res.innerHTML = head + '<div class="box" style="text-align:center"><b class="poor" style="font:400 1.375rem Pop,sans-serif">Our checker couldn\'t reach this address</b><p class="sub">' + esc(r.why || 'Nothing answered at ' + r.host + '. It may be down, blocking checks like ours, or the address may be wrong.') + '</p></div>'; return; }
    var now = Date.now() / 1000, pts = 0, max = 0, add = function (w, lvl) { max += w; pts += lvl === 'ok' ? w : lvl === 'warn' ? w / 2 : 0; };
    var rows = [];
    var L1 = r.ok ? 'ok' : 'bad'; add(20, L1);
    rows.push(row(L1, 'It opens', r.ok ? 'Yes' : 'It answered with an error (' + r.code + ')', r.ok ? 'Your website loads for visitors.' : 'Visitors see an error instead of your site.', 'Check your hosting account, or ask whoever built the site to look at it.'));
    var L2 = r.https ? 'ok' : 'bad'; add(15, L2);
    rows.push(row(L2, 'Secure (the padlock)', r.https ? 'Yes, it uses https' : 'No padlock', r.https ? 'Browsers show it as safe.' : 'Browsers may warn people that your site isn\'t secure.', 'Most hosts give you a free SSL certificate: switch it on in your hosting control panel.'));
    var L3 = r.httpRedirect ? 'ok' : r.https ? 'warn' : 'bad'; add(5, L3);
    rows.push(row(L3, 'Old links go to the secure version', r.httpRedirect ? 'Yes' : 'No', r.httpRedirect ? 'People who type it without https still land on the safe version.' : 'Someone typing your address without https may get the unsafe version.', 'Turn on "force HTTPS" in your hosting settings.'));
    if (r.sslExpires) {
      var dl = Math.floor((r.sslExpires - now) / 86400), L4 = dl < 0 ? 'bad' : dl < 14 ? 'warn' : 'ok'; add(10, L4);
      rows.push(row(L4, 'Security certificate', (dl < 0 ? 'Ran out on ' : 'Valid until ') + longDate(r.sslExpires), dl < 0 ? 'The padlock has stopped working.' : 'Most certificates renew themselves. If yours doesn\'t, the padlock disappears on that date.', 'Ask your host to set the certificate to renew automatically.', dl >= 0 ? cal('ssl', r.sslExpires, 'Website security certificate renews: ' + r.host, 'Check the padlock still shows on ' + r.host + '.') : ''));
    }
    var sp = r.ttfb, L5 = sp && sp < .8 ? 'ok' : sp < 2 ? 'warn' : 'bad'; add(10, L5);
    var ms = function (x) { return x < 1 ? Math.round(x * 1000) + ' ms' : x.toFixed(1) + ' s'; };
    rows.push(row(L5, 'Server speed', 'First reply in ' + ms(sp) + ' · page code (' + Math.round(r.size / 1024) + ' KB) fetched in ' + ms(r.total), L5 === 'ok' ? 'The server answers quickly.' : 'A slow server makes every visit start slowly, especially on phones.', 'Shrink big photos before uploading, and remove plugins or apps you don\'t use. If it\'s still slow, your hosting may be the problem.', '<p class="fine" style="margin-top:6px">Measured from our server, for the page code only. Pictures, fonts and scripts load after this, so a phone can take longer to show the full page.</p>'));
    var L6 = r.viewport ? 'ok' : 'bad'; add(15, L6);
    rows.push(row(L6, 'Set up for phones', r.viewport ? 'Yes, it asks phones to fit the screen' : 'No phone setting found', r.viewport ? 'The page has the setting that tells phones to fit it to the screen. Check it on your own phone too: this doesn\'t prove everything fits.' : 'On a phone it probably shows tiny, zoomed-out text.', 'Most website builders have a mobile setting: make sure it\'s on, and check the site on your own phone.'));
    var L7 = r.title ? 'ok' : 'bad'; add(5, L7);
    rows.push(row(L7, 'Page title', r.title ? '"' + esc(r.title) + '"' : 'Missing', 'This is the headline Google shows for your site.', 'Set a title like "Your Business Name · What you do in Your Town".'));
    var L8 = r.desc ? 'ok' : 'warn'; add(5, L8);
    rows.push(row(L8, 'Google description', r.desc ? 'Yes' : 'Missing', 'The short text under your name in Google results.', 'Add a one- or two-line description of what you do and where, in your site\'s SEO or page settings.'));
    var L9 = r.noindex ? 'bad' : 'ok'; add(5, L9);
    rows.push(row(L9, 'Google can list it', r.noindex ? 'No: it\'s set to stay hidden' : 'Yes', r.noindex ? 'Your site is telling Google not to show it.' : 'Nothing is stopping Google listing your site.', 'Look for a "hide from search engines" or "noindex" setting and switch it off.'));
    var L10 = (r.phone || r.wa) ? 'ok' : 'warn'; add(7, L10);
    rows.push(row(L10, 'Tap to call or message', [r.phone ? 'Call link' : '', r.wa ? 'WhatsApp link' : ''].filter(Boolean).join(' · ') || 'Not found on the home page', 'On phones, people expect to tap to call or message you.', 'Add a tap-to-call link and your WhatsApp link to the top of the home page.', !(r.phone || r.wa) ? '<div class="cta-row" style="justify-content:flex-start;margin-top:10px"><a class="btn line sm" href="#tool=wa">Make my WhatsApp link</a></div>' : ''));
    var L11 = r.favicon ? 'ok' : 'warn'; add(3, L11);
    rows.push(row(L11, 'Little icon in the tab', r.favicon ? 'Yes' : 'Missing', 'The small logo in the browser tab and bookmarks.', 'Upload a square version of your logo as the site icon (favicon) in your website settings.'));
    if (r.domainExpires) {
      var dd = Math.floor((r.domainExpires - now) / 86400), L12 = dd < 0 ? 'bad' : dd < 30 ? 'warn' : 'ok'; add(5, L12);
      rows.push(row(L12, 'Domain renewal', esc(r.domain) + ' · ' + (dd < 0 ? 'ran out ' : 'registered until ') + longDate(r.domainExpires), dd < 30 ? 'If it isn\'t renewed, your website and email stop working.' : 'Make sure it\'s set to renew automatically, so your site and email never stop.', 'Log in where you bought the domain and turn on auto-renew with a card that won\'t expire.', dd >= 0 ? cal('dom', r.domainExpires, 'Domain renewal due: ' + r.domain, 'Make sure ' + r.domain + ' renews, or your website and email will stop.') : ''));
    }
    var score = Math.round(pts / max * 100), cls = score >= 80 ? 'good' : score >= 55 ? 'meh' : 'poor';
    res.innerHTML = '<div class="box" style="text-align:center"><span class="lbl2" style="margin:0">' + esc(r.host) + '</span><div class="big ' + cls + '">' + score + '<span style="font-size:.4em;color:var(--mut)"> / 100</span></div><p class="sub">' + (score >= 80 ? 'Looking healthy.' : score >= 55 ? 'Not bad, with a few things worth fixing.' : 'A few important things need fixing.') + ' The page code is ' + Math.round(r.size / 1024) + ' KB.</p></div>' + rows.join('');
  }
  res.onclick = function (e) {
    var c = e.target.closest('[data-ics]'); if (!c || !last) return;
    var k = c.getAttribute('data-ics'), s = k === 'ssl' ? TK.ics('Website security certificate renews: ' + last.host, last.sslExpires, 'Check the padlock still shows on ' + last.host + '.') : TK.ics('Domain renewal due: ' + last.domain, last.domainExpires, 'Make sure ' + last.domain + ' renews, or your website and email will stop.');
    TK.download(new Blob([s], { type: 'text/calendar' }), (k === 'ssl' ? 'certificate' : 'domain') + '-reminder.ics');
  };
  var seq = 0;
  function run() {
    var u = v(t, 'wu'), btn = $('#go', t), my = ++seq;
    if (!u) { TK.toast('Type your website first'); return; }
    TK.busy(btn, true, 'Checking… (up to 20 seconds)');
    res.innerHTML = '<div class="box" style="text-align:center;color:var(--mut)">Checking ' + esc(u) + '…</div>'; last = null;
    try { history.replaceState(Object.assign({}, history.state || {}), '', '#tool=webcheck?u=' + encodeURIComponent(u)); } catch (e) {}
    TK.api('webcheck', null, { u: u }).then(function (r) { if (my !== seq || !t.isConnected) return; TK.busy(btn, false); show(r); res.scrollIntoView({ block: 'start' }); })
      .catch(function (e) { if (my !== seq) return; TK.busy(btn, false); res.innerHTML = '<div class="msg bad">' + esc(TK.err(e)) + '</div>'; });
  }
  $('#wu', t).addEventListener('input', function () { if (last || res.innerHTML) { seq++; TK.busy($('#go', t), false); res.innerHTML = ''; last = null; } });
  $('#go', t).onclick = run;
  $('#wu', t).onkeydown = function (e) { if (e.key === 'Enter') run(); };
  if (q.u) { $('#wu', t).value = q.u; run(); }
} });

/* =====================================================================
   5. Name & slogan ideas
   ===================================================================== */
var VIBES = ['Friendly', 'Premium', 'Fun', 'Traditional', 'Modern', 'Bold', 'Local'];
TK.reg('names', { name: 'Name & slogan ideas', line: 'Ideas for a business name or tagline, then check the domain.', cta: 'Get name ideas', why: 'Create your free account to get name and slogan ideas and keep the ones you like.', icon: 'idea', group: 'brand', tint: 'g', render: function (q) {
  var b = TK.S.biz, mode = q.m === 'slogans' ? 'slogans' : 'names', vibe = 'Friendly', short = (TK.get('ideas') || []).slice();
  var t = TK.render(TK.toolHead('Start & brand', 'Name & slogan ideas', 'Tell us what you do and how you want to come across. You pick, we\'ll help with the logo.')
    + '<div class="tbody stack">'
    + '<div class="segs" id="md" role="tablist"><button class="seg" data-m="names" aria-selected="' + (mode === 'names') + '">' + icon('idea') + 'Business names</button><button class="seg" data-m="slogans" aria-selected="' + (mode === 'slogans') + '">' + icon('pen') + 'Slogans</button></div>'
    + '<div class="box stack">'
    + '<div id="nmw">' + fld('nm', 'Business name', b.biz, { max: 80 }) + '</div>'
    + fld('wt', 'What does the business do?', b.about || b.type || '', { max: 200, ph: 'e.g. Smash burgers and wings takeaway in Luton' })
    + '<div id="wdw">' + fld('wd', 'Words you like', '', { opt: 1, max: 120, ph: 'e.g. smoke, grill, your name, your area' }) + '</div>'
    + '<span class="lbl2" style="text-align:center;margin:0">How should it feel?</span>' + chips('vb', VIBES, vibe)
    + '<div class="msg bad" id="m"></div><button class="btn grad" id="go" type="button" style="justify-self:center">Give me ideas</button>'
    + (TK.S.mock ? '<p class="fine">Preview: ideas here are made on this phone. On the live site our AI helper writes them.</p>' : '') + '</div>'
    + '<div id="res" class="stack"></div>'
    + '<div class="box stack" id="sl"></div>'
    + '<div class="next"><b>Found the one?</b><p>When you\'re ready for a logo, our designers can draw one for you. Send a quick brief, no obligation.</p><a class="btn line sm" href="#tool=brief" id="tob">Brief an SMR designer</a></div>'
    + '</div>');
  function setMode(m) { mode = m; $$('#md .seg', t).forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-m') === m); }); $('#nmw', t).hidden = m === 'names'; $('#wdw', t).hidden = m === 'slogans'; $('#go', t).textContent = m === 'names' ? 'Give me name ideas' : 'Give me slogans'; }
  setMode(mode);
  $('#md', t).onclick = function (e) { var s = e.target.closest('[data-m]'); if (s) { setMode(s.getAttribute('data-m')); last = []; $('#res', t).innerHTML = ''; $('#m', t).textContent = ''; } };
  bindChips(t, 'vb', function (x) { vibe = x; });
  function drawShort() {
    var box = $('#sl', t);
    box.hidden = !short.length;
    box.innerHTML = '<h3>Your saved ideas ' + TK.svBadge('ideas') + '</h3><div class="res">' + short.map(function (s, i) { return '<div class="ri"><div class="t"><b>' + esc(s.t) + '</b><small>' + (s.k === 'slogans' ? 'Slogan' : 'Name') + '</small></div>' + (s.k !== 'slogans' ? '<a class="btn line sm" href="#tool=domain?n=' + encodeURIComponent(TK.slug(s.t)) + '&name=' + encodeURIComponent(s.t) + '" style="min-height:36px;padding:0 12px">Domain</a><a class="btn line sm" href="#tool=brief?name=' + encodeURIComponent(s.t) + '" style="min-height:36px;padding:0 12px">Brief</a>' : '') + '<button class="heart" type="button" data-un="' + i + '" aria-pressed="true" aria-label="Remove">' + icon('heart') + '</button></div>'; }).join('') + '</div>';
    var fav = short.filter(function (s) { return s.k !== 'slogans'; })[0];
    $('#tob', t).href = '#tool=brief' + (fav ? '?name=' + encodeURIComponent(fav.t) : '');
  }
  drawShort();
  $('#sl', t).onclick = function (e) { var u = e.target.closest('[data-un]'); if (!u) return; short.splice(+u.getAttribute('data-un'), 1); TK.ls('short', short); TK.put('ideas', short, true); drawShort(); drawRes(); };
  var last = [];
  function drawRes() {
    $('#res', t).innerHTML = !last.length ? '' : '<div class="box stack"><h3>' + (mode === 'names' ? 'Name ideas' : 'Slogan ideas') + '<small>Tap the heart to keep one.</small></h3><div class="res">' + last.map(function (it, i) {
      var on = short.some(function (s) { return s.t === it.t; });
      return '<div class="ri"><div class="t"><b>' + esc(it.t) + '</b>' + (it.why ? '<small>' + esc(it.why) + '</small>' : '') + '</div>' + (mode === 'names' ? '<a class="btn line sm" href="#tool=domain?n=' + encodeURIComponent(TK.slug(it.t)) + '&name=' + encodeURIComponent(it.t) + '" style="min-height:36px;padding:0 12px">Domain</a>' : '<button class="ib" type="button" data-copy="' + esc(it.t) + '" aria-label="Copy">' + icon('copy') + '</button>') + '<button class="heart" type="button" data-h="' + i + '" aria-pressed="' + on + '" aria-label="Keep">' + icon('heart') + '</button></div>';
    }).join('') + '</div><button class="btn line sm" id="more" type="button" style="justify-self:center">More ideas</button></div>';
    var mr = $('#more', t); if (mr) mr.onclick = function () { $('#go', t).click(); };
  }
  $('#res', t).onclick = function (e) {
    var h = e.target.closest('[data-h]'); if (!h) return;
    var it = last[+h.getAttribute('data-h')], i = -1;
    short.forEach(function (s, j) { if (s.t === it.t) i = j; });
    if (i >= 0) short.splice(i, 1); else short.unshift({ t: it.t, k: mode });
    short = short.slice(0, 20); TK.ls('short', short); TK.put('ideas', short, true); h.setAttribute('aria-pressed', i < 0); drawShort();
  };
  $('#go', t).onclick = function () {
    var btn = this, m = $('#m', t), my = mode; m.textContent = '';
    if (!v(t, 'wt')) { m.textContent = 'Say what the business does first.'; $('#wt', t).focus(); return; }
    TK.busy(btn, true, 'Thinking…');
    TK.api('names', { mode: mode, what: v(t, 'wt'), words: v(t, 'wd'), vibe: vibe, name: v(t, 'nm') }).then(function (j) {
      TK.busy(btn, false); if (my !== mode) return; last = j.items || [];
      if (!last.length) { m.innerHTML = 'No ideas came back that time. <button class="lnk" type="button" id="again" style="color:inherit">Try again</button>'; $('#again', t).onclick = function () { $('#go', t).click(); }; return; }
      drawRes(); $('#res', t).scrollIntoView({ block: 'start' });
    }).catch(function (e) { TK.busy(btn, false); if (my !== mode) return; m.innerHTML = esc(TK.err(e)) + ' <button class="lnk" type="button" id="again" style="color:inherit">Try again</button> or <button class="lnk" type="button" data-chat="Hi SMR! I\'d like help choosing a business name." style="color:inherit">ask us instead</button>'; var ag = $('#again', t); if (ag) ag.onclick = function () { $('#go', t).click(); }; });
  };
} });

/* =====================================================================
   6. Domain check
   ===================================================================== */
TK.reg('domain', { name: 'Domain check', line: 'See if your .co.uk or .com is free before someone else takes it.', cta: 'Check a domain', why: 'Create your free account to check if your web address is free.', icon: 'globe', group: 'brand', tint: 'g', render: function (q) {
  var b = TK.S.biz, start = q.n || TK.slug(b.biz);
  var t = TK.render(TK.toolHead('Start & brand', 'Is your domain free?', 'Your web address and email (like you@yourname.co.uk). Check the endings UK customers trust most.')
    + '<div class="tbody stack"><div class="box stack"><div class="fld"><label for="dn">Name to check</label><div class="pre" style="--pl:16px"><input id="dn" value="' + esc(start) + '" maxlength="50" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url" placeholder="yourbusiness"></div><span class="help">Just the name: no www or .co.uk.</span></div><button class="btn ink" id="go" type="button" style="justify-self:center">Check it</button></div>'
    + '<div id="res" class="stack"></div>'
    + '<div class="box"><h3>Which ending?</h3><ol class="steps2"><li><b>.co.uk</b> is the one most UK customers expect for a local business.</li><li><b>.com</b> is good if you want to grow beyond the UK.</li><li>If you can, get both, so nobody else takes the other.</li></ol></div>'
    + TK.pro('', 'If you\'d rather we did it:', 'we can register it in your name and set up your website and email.', 'Ask us a question', 'Hi SMR! I\'d like to ask about a domain, website and email for my business.')
    + '</div>');
  var inp = $('#dn', t);
  inp.oninput = function () { var c = inp.value.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\..*$/, '').replace(/[^a-z0-9-]/g, ''); if (c !== inp.value) inp.value = c; };
  function check(n) {
    n = n || inp.value; inp.value = n;
    var r = $('#res', t), btn = $('#go', t);
    if (n.length < 2) { TK.toast('Type a name first'); return; }
    TK.busy(btn, true, 'Checking…');
    r.innerHTML = '<div class="box" style="text-align:center;color:var(--mut)">Checking ' + esc(n) + '…</div>';
    TK.api('domain', null, { n: n }).then(function (j) {
      TK.busy(btn, false);
      if (n !== inp.value) return;
      var free = j.list.filter(function (x) { return x.s === 'free'; }), lab = { free: 'Looks free', taken: 'Taken', unknown: 'Couldn\'t check' };
      var h = '<div class="box stack"><h3>' + esc(j.n) + '</h3>' + (j.preview ? '<div class="msg info">Preview: the live site checks each one for real.</div>' : '') + '<div class="res">' + j.list.map(function (x) {
        return '<div class="ri"><div class="t"><b>' + esc(x.d) + '</b></div><span class="st ' + x.s + '">' + lab[x.s] + '</span>' + (x.s === 'free' ? '<button class="btn line sm" type="button" data-want="' + esc(x.d) + '" style="min-height:36px;padding:0 12px">Ask SMR to register it</button>' : x.s === 'unknown' ? '<button class="btn line sm" type="button" data-try="' + esc(j.n) + '" style="min-height:36px;padding:0 12px">Try again</button>' : '') + '</div>';
      }).join('') + '</div>';
      h += free.length ? '<p class="fine">"Looks free" means the registry had no record of it when we checked. That can change at any time, and some names are reserved or premium, so it isn\'t yours until it\'s registered.</p>' : '';
      var sug = [j.n + 'luton', 'get' + j.n, j.n + 'uk', 'the' + j.n, j.n + 'ltd'].filter(function (s) { return s.length <= 50; });
      if (j.list.some(function (x) { return x.s === 'taken'; })) h += '<span class="lbl2" style="text-align:center;margin:6px 0 0">Try another</span><div class="chips c">' + sug.map(function (s) { return '<button type="button" class="chip" data-try="' + s + '">' + s + '</button>'; }).join('') + '</div>';
      r.innerHTML = h + '</div>';
    }).catch(function (e) { TK.busy(btn, false); r.innerHTML = '<div class="msg bad">' + esc(TK.err(e)) + '</div>'; });
  }
  $('#go', t).onclick = function () { check(); };
  inp.onkeydown = function (e) { if (e.key === 'Enter') check(); };
  $('#res', t).onclick = function (e) {
    var w = e.target.closest('[data-want]'); if (w) TK.openSMR('Hi SMR! Could you check and register ' + w.getAttribute('data-want') + ' for my business' + (q.name ? ' (' + q.name + ')' : '') + '? It showed as "looks free" in the toolkit.', 'domain_want');
    var tr = e.target.closest('[data-try]'); if (tr) check(tr.getAttribute('data-try'));
  };
  if (q.n) check(q.n);
} });

/* =====================================================================
   7. Logo brief
   ===================================================================== */
TK.reg('brief', { name: 'Brief an SMR designer', line: 'Tell our designers what logo you want. Drawn by people, not AI.', cta: 'Start a brief', why: 'Create your free account to send a brief to our designers and see their reply here.', icon: 'pen', group: 'brand', tint: 'g', render: function (q) {
  var b = TK.S.biz, BR = JSON.parse(JSON.stringify(TK.get('brief', null) || {})), D = (!BR.sent || BR.draft) && BR.draft ? BR.draft : {};
  if (q.name && q.name !== D.nm) D = { nm: q.name };
  var st = D.st || [], cols = D.cols || [], use = D.use || [], when = D.when || 'In the next month', refresh = q.kind === 'refresh';
  var COLS = [['Black & white', '<i style="width:12px;height:12px;border-radius:50%;background:linear-gradient(90deg,#111 50%,#fff 50%);box-shadow:0 0 0 1px #555"></i>Black & white'], ['Red', '<i style="width:12px;height:12px;border-radius:50%;background:#dc2626"></i>Red'], ['Orange', '<i style="width:12px;height:12px;border-radius:50%;background:#f97316"></i>Orange'], ['Yellow / gold', '<i style="width:12px;height:12px;border-radius:50%;background:#eab308"></i>Yellow / gold'], ['Green', '<i style="width:12px;height:12px;border-radius:50%;background:#16a34a"></i>Green'], ['Blue', '<i style="width:12px;height:12px;border-radius:50%;background:#2563eb"></i>Blue'], ['Purple', '<i style="width:12px;height:12px;border-radius:50%;background:#7c3aed"></i>Purple'], ['Pink', '<i style="width:12px;height:12px;border-radius:50%;background:#ec4899"></i>Pink'], ['You choose', 'You choose']];
  var t = TK.render(TK.toolHead('Start & brand', refresh ? 'Refresh my logo' : 'Get a logo made', refresh ? 'We redraw your logo as a clean, sharp file that works on signs, print and screens. Tell us a bit about it.' : 'Answer a few questions and our designers will get back to you. Drawn by people, not AI, and no obligation.')
    + '<div class="tbody stack"><div class="box stack">'
    + '<div style="text-align:center">' + TK.svBadge('brief') + '</div>'
    + fld('nm', 'Business name', D.nm || b.biz, { max: 80 })
    + fld('wt', 'What do you do?', D.wt != null ? D.wt : (b.about || b.type || ''), { max: 200, ph: 'e.g. Peri peri chicken takeaway' })
    + '<span class="lbl2" style="text-align:center;margin:4px 0 0">What style? <span style="color:var(--dim)">(pick any)</span></span>' + chips('st', ['Simple & clean', 'Bold', 'Classic', 'Hand-drawn', 'Luxury', 'Playful', 'Modern'], st, 1)
    + '<span class="lbl2" style="text-align:center;margin:4px 0 0">Colours you like</span>' + chips('cl', COLS, cols, 1)
    + '<span class="lbl2" style="text-align:center;margin:4px 0 0">Where will you use it?</span>' + chips('us', ['Shop sign', 'Social media', 'Packaging', 'Uniforms', 'Menus & flyers', 'Website or app', 'Vehicle'], use, 1)
    + fld('lk', 'Logos you like', D.lk || '', { opt: 1, area: 1, rows: 2, max: 300, ph: 'Names of brands, or describe them' })
    + fld('av', 'Anything to avoid?', D.av || '', { opt: 1, max: 200, ph: 'e.g. no cartoon chickens' })
    + '<span class="lbl2" style="text-align:center;margin:4px 0 0">When do you need it?</span>' + chips('wn', ['As soon as possible', 'In the next 2 weeks', 'In the next month', 'No rush'], when)
    + fld('ph', 'Best number to reach you', D.ph != null ? D.ph : (b.wa || b.phone), { type: 'tel', im: 'tel' })
    + '<div class="msg bad" id="m"></div><button class="btn ink" id="go" type="button" style="justify-self:center">Send my brief to SMR</button><p class="fine">It goes straight to our designers. Their reply shows up in the chat (the Ask us button) on every page of the toolkit, and we email you if you\'ve left the page. No obligation, and we\'ll tell you the price before we start.</p></div><div id="done"></div></div>');
  function draft() { return { nm: v(t, 'nm'), wt: v(t, 'wt'), st: st, cols: cols, use: use, lk: v(t, 'lk'), av: v(t, 'av'), when: when, ph: v(t, 'ph') }; }
  function keep() { BR.draft = draft(); TK.put('brief', BR); }
  bindChips(t, 'st', function (x) { st = x; keep(); }); bindChips(t, 'cl', function (x) { cols = x; keep(); }); bindChips(t, 'us', function (x) { use = x; keep(); }); bindChips(t, 'wn', function (x) { when = x; keep(); });
  t.addEventListener('input', function (e) { if (e.target.closest('.box')) keep(); });
  var sending = false;
  $('#go', t).onclick = function () {
    var m = $('#m', t), btn = this; m.textContent = '';
    if (!v(t, 'nm')) { m.textContent = 'Add the business name.'; $('#nm', t).focus(); return; }
    if (!v(t, 'wt')) { m.textContent = 'Say what the business does.'; $('#wt', t).focus(); return; }
    var L = [refresh ? 'Hi SMR! I\'d like my logo redrawn as a clean, print-ready file (I can send you the one I have).' : 'Hi SMR! I\'d like a logo made.', '', 'Name: ' + v(t, 'nm'), 'What we do: ' + v(t, 'wt')];
    if (st.length) L.push('Style: ' + st.join(', '));
    if (cols.length) L.push('Colours: ' + cols.join(', '));
    if (use.length) L.push('Used on: ' + use.join(', '));
    if (v(t, 'lk')) L.push('Logos I like: ' + v(t, 'lk'));
    if (v(t, 'av')) L.push('Avoid: ' + v(t, 'av'));
    L.push('When: ' + when);
    if (v(t, 'ph')) L.push('Number: ' + v(t, 'ph'));
    L.push('', '(Logo brief from the SMR Toolkit)');
    var text = L.join('\n');
    if (sending) return;
    if (BR.sent && BR.sentText === text) { m.textContent = 'You\'ve already sent this brief. Open the chat to see the reply or add anything.'; return; }
    sending = true; TK.busy(btn, true, 'Sending…');
    TK.chat.send(text, refresh ? 'logo refresh brief' : 'logo brief').then(function () {
      TK.busy(btn, false); sending = false; BR = { sent: Date.now(), sentText: text, draft: null }; TK.put('brief', BR, true);
      $('#done', t).innerHTML = '<div class="msg ok" style="text-align:center">Sent. Our designers have your brief, and their reply will show up in the chat on this page. <button class="lnk" type="button" data-chat="" style="color:inherit">Open the chat</button></div>';
    }).catch(function (e) { TK.busy(btn, false); sending = false; m.textContent = TK.err(e) + ' Your brief is still here, so you can try again.'; });
  };
} });

/* =====================================================================
   Email signature
   ===================================================================== */
TK.reg('signature', { name: 'Email signature', line: 'A smart signature with your logo for Gmail, Outlook and Apple Mail.', cta: 'Make my signature', why: 'Create your free account to make your email signature with your logo.', icon: 'email', group: 'brand', tint: 'g', render: function () {
  var b = TK.S.biz, u = TK.S.user || {};
  var st = Object.assign({ name: u.name || '', title: '', phone: b.phone || b.wa || '', wa: !!b.wa, email: b.email || u.email || '', web: b.website || (TK.S.live && TK.S.handle ? TK.pageURLShort(TK.S.handle) : ''), addr: [b.address, b.postcode].filter(Boolean).join(', '), socials: true, offer: '', layout: 'side', col: b.colour || '', logo: true }, TK.ls('sig') || {});
  var logoURL = (location.protocol === 'https:' && TK.S.logoAbs) || TK.S.logo || '';
  var t = TK.render(TK.toolHead('Start & brand', 'Email signature', 'A clean signature with your logo and details. Make it here, copy it, paste it into your email settings.')
    + '<div class="tbody wide"><div class="split"><div class="stack">'
    + '<div class="box stack"><h3>Layout</h3>' + chips('ly', [['side', 'Logo on the left'], ['top', 'Logo on top'], ['bar', 'Colour bar'], ['plain', 'Text only']], st.layout) + '<span class="lbl2" style="text-align:center;margin:6px 0 0">Colour</span><div class="chips c" id="mlw" hidden><button type="button" class="chip" id="ml"><i id="mld" style="width:14px;height:14px;border-radius:50%"></i>Match my logo</button></div>' + swatches('sc', st.col, SW, false) + '</div>'
    + '<div class="box stack"><h3>Your details</h3><div class="row2">' + fld('sn', 'Your name', st.name, { max: 60 }) + fld('stt', 'Job title', st.title, { opt: 1, max: 60, ph: 'e.g. Owner' }) + '</div>'
    + '<div class="row2">' + fld('sp', 'Phone', st.phone, { type: 'tel', im: 'tel', opt: 1 }) + fld('se', 'Email', st.email, { type: 'email', im: 'email', opt: 1 }) + '</div>'
    + fld('sw', 'Website', st.web, { opt: 1, im: 'url' }) + fld('sa', 'Address', st.addr, { opt: 1, max: 160 })
    + fld('so', 'One line under it', st.offer, { opt: 1, max: 90, ph: 'e.g. Now taking Christmas bookings' })
    + '<label class="chk"><input type="checkbox" id="swa"' + (st.wa ? ' checked' : '') + (b.wa ? '' : ' disabled') + '> Add a WhatsApp link' + (b.wa ? '' : ' (add your WhatsApp in your details)') + '</label>'
    + '<label class="chk"><input type="checkbox" id="ssoc"' + (st.socials ? ' checked' : '') + '> Add my Instagram, TikTok and Facebook</label>'
    + '<label class="chk"><input type="checkbox" id="slg"' + (st.logo ? ' checked' : '') + (logoURL ? '' : ' disabled') + '> Show my logo' + (logoURL ? '' : ' (<a href="#tool=profile" style="color:var(--mut)">add it in your details</a>)') + '</label>'
    + '<p class="lgnote" id="lgn" hidden>Want it sharper? We can redraw your logo as a clean, print-ready file. <a href="#tool=brief?kind=refresh">Tell us about it</a></p>'
    + '</div></div>'
    + '<div class="side" style="align-items:stretch"><div class="box" style="background:#fff;color:#111;padding:18px"><div id="pv" style="overflow:auto"></div></div>'
    + '<button class="btn ink" id="cp" type="button">' + icon('copy') + 'Copy signature</button><button class="btn line sm" id="cpt" type="button">Copy as plain text</button>'
    + (TK.S.mock ? '<p class="fine">Preview: on the live site your logo is linked from our server so it shows in every email app.</p>' : '') + '</div></div>'
    + '<div class="tbody" style="width:100%;margin-top:16px"><div class="box"><h3>How to add it</h3>'
    + '<details class="more" style="margin-top:12px"><summary>Gmail on a computer</summary><div class="in"><ol class="steps2"><li>Open Gmail, click the cog (top right), then <b>See all settings</b>.</li><li>On the <b>General</b> tab, scroll to <b>Signature</b> and click <b>Create new</b>.</li><li>Paste (Ctrl+V or ⌘+V) into the box.</li><li>Scroll to the bottom and click <b>Save changes</b>.</li></ol></div></details>'
    + '<details class="more" style="margin-top:8px"><summary>Gmail app on a phone</summary><div class="in"><ol class="steps2"><li>The Gmail app only does plain-text signatures, so tap <b>Copy as plain text</b> above.</li><li>In the app, tap the menu, <b>Settings</b>, then your email address.</li><li>Tap <b>Mobile signature</b> and paste.</li><li>Emails you send from a computer still use the full signature.</li></ol></div></details>'
    + '<details class="more" style="margin-top:8px"><summary>Outlook</summary><div class="in"><ol class="steps2"><li>Open Outlook and go to <b>Settings</b>, then <b>Accounts</b> (or <b>Mail</b>), then <b>Signatures</b>.</li><li>Click <b>New signature</b>, give it a name and paste into the box.</li><li>Choose it as the default for new emails and replies, then <b>Save</b>.</li></ol></div></details>'
    + '<details class="more" style="margin-top:8px"><summary>Apple Mail on a Mac</summary><div class="in"><ol class="steps2"><li>Open Mail, then <b>Mail</b> → <b>Settings</b> → <b>Signatures</b>.</li><li>Pick your account, click <b>+</b>, and paste into the box on the right.</li><li>Untick <b>Always match my default message font</b> so it keeps its look.</li></ol></div></details>'
    + '<details class="more" style="margin-top:8px"><summary>iPhone Mail</summary><div class="in"><ol class="steps2"><li>Open <b>Settings</b>, then <b>Apps</b> → <b>Mail</b> → <b>Signature</b> (on older iPhones: Settings → Mail → Signature).</li><li>Paste it in. Pictures don\'t always paste on iPhone, so if the logo doesn\'t appear, use <b>Copy as plain text</b> instead.</li></ol></div></details>'
    + '</div>'
    + TK.pro('', 'If you\'d rather we did it:', 'we can design matching email signatures, business cards and letterheads for your whole team.', 'Ask us a question', 'Hi SMR! I\'ve made an email signature with the SMR Toolkit and I\'d like help with matching branding.')
    + '</div></div>');
  var chk = TK.ls('logochk'); if (chk && chk.need && TK.S.logo && chk.k === TK.S.logo.slice(-48)) $('#lgn', t).hidden = false;
  var col = function () { return st.col || '#7c3aed'; };
  function html() {
    var c = col(), F = 'font-family:Arial,Helvetica,sans-serif;', a = function (href, txt) { return '<a href="' + esc(href) + '" style="color:' + c + ';text-decoration:none">' + esc(txt) + '</a>'; };
    var web = st.web ? (/^https?:\/\//i.test(st.web) ? st.web : 'https://' + st.web) : '';
    var lines = [];
    if (st.phone) lines.push('<span style="color:#888">T</span>&nbsp;' + a('tel:' + st.phone.replace(/[^\d+]/g, ''), st.phone));
    if (st.wa && b.wa) lines.push(a('https://wa.me/' + TK.waNum(b.wa), 'WhatsApp'));
    if (st.email) lines.push('<span style="color:#888">E</span>&nbsp;' + a('mailto:' + st.email.toLowerCase(), st.email.toLowerCase()));
    if (web) lines.push('<span style="color:#888">W</span>&nbsp;' + a(web, niceURL(web)));
    var soc = [];
    if (st.socials) { if (b.instagram) soc.push(a('https://instagram.com/' + b.instagram, 'Instagram')); if (b.tiktok) soc.push(a('https://www.tiktok.com/@' + b.tiktok, 'TikTok')); if (b.facebook) soc.push(a(b.facebook, 'Facebook')); }
    var nm = '<div style="' + F + 'font-size:16px;font-weight:bold;color:#111;line-height:1.3">' + esc(st.name || 'Your name') + '</div>'
      + ((st.title || b.biz) ? '<div style="' + F + 'font-size:13px;color:#555;line-height:1.4">' + esc([st.title, b.biz].filter(Boolean).join(' · ')) + '</div>' : '');
    var det = '<div style="' + F + 'font-size:13px;color:#333;line-height:1.6;margin-top:6px">' + lines.join(' &nbsp;|&nbsp; ') + '</div>'
      + (st.addr ? '<div style="' + F + 'font-size:12px;color:#777;line-height:1.5">' + esc(st.addr) + '</div>' : '')
      + (soc.length ? '<div style="' + F + 'font-size:12px;line-height:1.6;margin-top:2px">' + soc.join(' &nbsp;·&nbsp; ') + '</div>' : '')
      + (st.offer ? '<div style="' + F + 'font-size:12px;font-weight:bold;color:' + c + ';line-height:1.5;margin-top:6px">' + esc(st.offer) + '</div>' : '');
    var lg = st.logo && logoURL ? '<img src="' + esc(logoURL) + '" width="72" height="72" alt="' + esc(b.biz || 'Logo') + '" style="display:block;width:72px;height:72px;border:0;border-radius:10px">' : '';
    if (st.layout === 'top') return '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="padding:0 0 8px">' + lg.replace(/72/g, '60') + '</td></tr><tr><td style="padding:0">' + nm + det + '</td></tr></table>';
    if (st.layout === 'bar') return '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td width="4" style="width:4px;background:' + c + ';padding:0">&nbsp;</td><td style="padding:2px 0 2px 14px">' + (lg ? '<table cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0 12px 0 0;vertical-align:top">' + lg.replace(/72/g, '56') + '</td><td style="vertical-align:top">' + nm + '</td></tr></table>' : nm) + det + '</td></tr></table>';
    if (st.layout === 'plain' || !lg) return '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="padding:0">' + nm + det + '</td></tr></table>';
    return '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="padding:0 14px 0 0;vertical-align:top">' + lg + '</td><td style="padding:0 0 0 14px;border-left:2px solid ' + c + ';vertical-align:top">' + nm + det + '</td></tr></table>';
  }
  function text() {
    var L = [st.name, [st.title, b.biz].filter(Boolean).join(' · ')];
    if (st.phone) L.push('T ' + st.phone);
    if (st.wa && b.wa) L.push('WhatsApp https://wa.me/' + TK.waNum(b.wa));
    if (st.email) L.push('E ' + st.email.toLowerCase());
    if (st.web) L.push('W ' + niceURL(st.web));
    if (st.addr) L.push(st.addr);
    if (st.offer) L.push(st.offer);
    return L.filter(Boolean).join('\n');
  }
  function draw() { $('#pv', t).innerHTML = html(); TK.ls('sig', st); }
  draw();
  bindChips(t, 'ly', function (x) { st.layout = x; draw(); });
  bindSwatches(t, 'sc', function (c) { st.col = c; var ml = $('#ml', t); if (ml) ml.setAttribute('aria-pressed', 'false'); draw(); });
  TK.logoInfo(TK.S.logo).then(function (i) {
    if (!i || !i.col) return; $('#mld', t).style.background = i.col; $('#mlw', t).hidden = false;
    var ml = $('#ml', t); ml.onclick = function () { st.col = i.col; ml.setAttribute('aria-pressed', 'true'); $$('[data-sws="sc"] .swt', t).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); draw(); };
    if (!st.col) ml.onclick(); else ml.setAttribute('aria-pressed', st.col === i.col);
  });
  var map = { sn: 'name', stt: 'title', sp: 'phone', se: 'email', sw: 'web', sa: 'addr', so: 'offer' };
  t.addEventListener('input', function (e) { var k = map[e.target.id]; if (k) { st[k] = e.target.value.trim(); draw(); } });
  $('#swa', t).onchange = function () { st.wa = this.checked; draw(); };
  $('#ssoc', t).onchange = function () { st.socials = this.checked; draw(); };
  $('#slg', t).onchange = function () { st.logo = this.checked; draw(); };
  $('#cp', t).onclick = function () {
    var h = html(), tx = text();
    var fallback = function () {
      var d = document.createElement('div'); d.contentEditable = 'true'; d.innerHTML = h; d.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff'; document.body.appendChild(d);
      var r = document.createRange(); r.selectNodeContents(d); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} s.removeAllRanges(); d.remove();
      TK.toast(ok ? 'Signature copied. Now paste it into your email settings.' : 'Press and hold the signature to copy it');
    };
    try {
      if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) {
        navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([tx], { type: 'text/plain' }) })]).then(function () { TK.toast('Signature copied. Now paste it into your email settings.'); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
    TK.ev('sig_copy', st.layout);
  };
  $('#cpt', t).onclick = function () { TK.copy(text(), 'Plain text copied'); };
} });

/* =====================================================================
   8. Price & profit
   ===================================================================== */
var gbp = function (n) { return isFinite(n) ? (n < 0 ? '−£' : '£') + Math.abs(n).toFixed(2) : '–'; };
var pct = function (n) { return isFinite(n) ? Math.round(n * 10) / 10 + '%' : '–'; };
function nice(p) { if (!(p > 0)) return p; var f = Math.floor(p), r = p - f; return r <= .49 ? f + .49 : f + .99; }
TK.reg('margin', { name: 'Price & profit', line: 'What to charge, what you keep, and your whole menu at a glance.', cta: 'Check my prices', why: 'Create your free account to work out your prices and keep your menu saved, on your phone and the shop tablet.', icon: 'pound', group: 'money', tint: 'm', render: function (q) {
  var st = Object.assign({ mode: 'charge', vat: false, fee: '', cost: '', target: 65, nice: true, price: '', cost2: '', items: [{ n: '', p: '', c: '' }] }, JSON.parse(JSON.stringify(TK.get('margin', null) || TK.ls('margin') || {})));
  if (q && /^(charge|keep|menu)$/.test(q.m || '')) st.mode = q.m;
  var t = TK.render(TK.toolHead('Money', 'Price & profit', 'Know what you really keep from every sale, after costs, VAT and any app fees.')
    + '<div class="tbody stack"><div class="segs" id="md" role="tablist"><button class="seg" data-m="charge">' + icon('pound') + 'What to charge</button><button class="seg" data-m="keep">' + icon('chart') + 'What I keep</button><button class="seg" data-m="menu">' + icon('menu') + 'My menu</button></div>'
    + '<div class="box stack"><label class="chk" style="justify-content:center"><input type="checkbox" id="vat"' + (st.vat ? ' checked' : '') + '> I\'m VAT registered (prices include 20% VAT)</label>'
    + '<div class="fld"><label for="fee">Fee taken from each sale <span class="opt">(optional)</span></label><div class="pre" style="--pl:16px"><input id="fee" inputmode="decimal" value="' + esc(st.fee) + '" placeholder="e.g. 30 for a delivery app"></div><span class="help">The % a delivery app or booking site takes. Leave empty if you sell direct.</span></div></div>'
    + '<div style="text-align:center">' + TK.svBadge('margin') + '</div><div id="body" class="stack"></div>'
    + '<details class="more"><summary>Margin or markup?</summary><div class="in"><p class="sub" style="margin:0"><b style="color:var(--ink)">Margin</b> is the share of the price you keep. Sell for £10, it costs £4, you keep £6: a 60% margin.</p><p class="sub" style="margin:0"><b style="color:var(--ink)">Markup</b> is how much you add on top of the cost. £4 cost, £6 added: a 150% markup. Same sale, different number, so always check which one someone means.</p><p class="sub" style="margin:0">Costs here means what goes into each item: ingredients, packaging, the product itself. Rent, wages and bills come out of what you keep.</p></div></details>'
    + '<a class="btn line" href="#tool=apps" style="justify-self:center">Open the savings calculator</a>'
    + TK.pro('', 'If you\'d rather we did it:', 'we build ordering apps with 0% commission, so more of each order stays with you.', 'Ask us a question', 'Hi SMR! I\'ve worked out my margins with the SMR Toolkit and I\'d like to ask about an ordering app.') + '</div>');
  var save = function () { TK.ls('margin', st); TK.put('margin', JSON.parse(JSON.stringify(st))); };
  var num = function (x) { var n = parseFloat(String(x).replace(/[^\d.]/g, '')); return isFinite(n) ? n : NaN; };
  var vf = function () { return st.vat ? 5 / 6 : 1; }, ff = function () { var f = num(st.fee); return isFinite(f) ? Math.min(f, 95) / 100 : 0; };
  function body() {
    $$('#md .seg', t).forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-m') === st.mode); });
    var h = '';
    if (st.mode === 'charge') h = '<div class="box stack">' + fld('c1', 'Cost to make one', st.cost, { im: 'decimal', ph: '£', help: 'Ingredients, packaging or what you paid for it.' })
      + '<div class="fld"><label for="tg">Margin you want: <b id="tgv" style="color:var(--ink)">' + st.target + '%</b></label><input type="range" class="range" id="tg" min="10" max="85" step="1" value="' + st.target + '"><span class="help">Food businesses often aim for well over half. Pick what works for you.</span></div>'
      + '<label class="chk" style="justify-content:center"><input type="checkbox" id="nc"' + (st.nice ? ' checked' : '') + '> Round to a nice price (.49 or .99)</label></div><div class="box" id="out" style="text-align:center"></div>';
    else if (st.mode === 'keep') h = '<div class="box stack"><div class="row2">' + fld('p2', 'You sell it for', st.price, { im: 'decimal', ph: '£' }) + fld('c2', 'It costs you', st.cost2, { im: 'decimal', ph: '£' }) + '</div></div><div class="box" id="out" style="text-align:center"></div>';
    else h = '<div class="box stack"><h3>Your menu<small>Add each item with its price and cost. It\'s saved to your account, so it\'s on your phone and the shop tablet.</small></h3><table class="items"><thead><tr><th>Item</th><th style="width:22%">Price</th><th style="width:22%">Cost</th><th style="width:18%;text-align:right">Margin</th><th style="width:36px"></th></tr></thead><tbody id="rows"></tbody></table><button class="btn line sm" id="ad" type="button" style="justify-self:center">' + icon('plus') + 'Add an item</button></div><div class="box" id="out" style="text-align:center"></div>';
    $('#body', t).innerHTML = h;
    if (st.mode === 'menu') rows();
    calc();
  }
  function addBox(p, c) { return '<div class="row2" style="margin-top:14px;align-items:end"><div class="fld"><label for="anm">Save to My menu as</label><input id="anm" maxlength="40" placeholder="e.g. Latte" value="' + esc(anm) + '"></div><button class="btn line sm" type="button" id="add" data-p="' + esc(p) + '" data-c="' + esc(c) + '">' + icon('plus') + 'Add to My menu</button></div>'; }
  function rows() {
    $('#rows', t).innerHTML = st.items.map(function (it, i) { return '<tr><td><input data-i="' + i + '" data-k="n" value="' + esc(it.n) + '" placeholder="e.g. Burger meal" maxlength="40"></td><td><input data-i="' + i + '" data-k="p" value="' + esc(it.p) + '" inputmode="decimal" placeholder="£"></td><td><input data-i="' + i + '" data-k="c" value="' + esc(it.c) + '" inputmode="decimal" placeholder="£"></td><td class="m" id="mg' + i + '">–</td><td><button class="ib" type="button" data-del="' + i + '" aria-label="Remove">' + icon('x') + '</button></td></tr>'; }).join('');
  }
  function keepOf(price, cost) { var net = price * vf(), fee = price * ff(), k = net - fee - cost; return { net: net, fee: fee, keep: k, m: net > 0 ? k / net * 100 : NaN, mu: cost > 0 ? k / cost * 100 : NaN, vat: price - net }; }
  function cls(m) { return m >= 60 ? 'good' : m >= 35 ? 'meh' : 'poor'; }
  function calc() {
    var o = $('#out', t); if (!o) return;
    if (st.mode === 'charge') {
      var c = num(st.cost), m = st.target / 100, den = vf() * (1 - m) - ff();
      if (!(c > 0)) { o.innerHTML = '<p class="sub" style="margin:0">Type what one costs you to see the price.</p>'; return; }
      if (den <= 0) { o.innerHTML = '<p class="poor" style="font-weight:700">That margin isn\'t possible with this fee and VAT. Lower the margin or the fee.</p>'; return; }
      var p = c / den, pn = st.nice ? nice(p) : p, k = keepOf(pn, c);
      o.innerHTML = '<span class="lbl2" style="margin:0">Charge at least</span><div class="big">' + gbp(pn) + '</div>' + (st.nice && Math.abs(pn - p) > .004 ? '<p class="sub">Exact price for ' + st.target + '%: ' + gbp(p) + '</p>' : '')
        + '<div class="kv"><div><small>You keep</small><b class="' + cls(k.m) + '">' + gbp(k.keep) + '</b></div><div><small>Margin</small><b>' + pct(k.m) + '</b></div><div><small>Markup</small><b>' + pct(k.mu) + '</b></div>' + (st.vat ? '<div><small>VAT</small><b>' + gbp(k.vat) + '</b></div>' : '') + (ff() ? '<div><small>App fee</small><b>' + gbp(k.fee) + '</b></div>' : '') + '</div>' + addBox(pn.toFixed(2), String(c));
    } else if (st.mode === 'keep') {
      var pr = num(st.price), co = num(st.cost2);
      if (!(pr > 0) || !(co >= 0)) { o.innerHTML = '<p class="sub" style="margin:0">Type the price and the cost.</p>'; return; }
      var r = keepOf(pr, co);
      o.innerHTML = '<span class="lbl2" style="margin:0">You keep from each one</span><div class="big ' + cls(r.m) + '">' + gbp(r.keep) + '</div><p class="sub">Out of every £10 you take, about ' + gbp(r.keep / pr * 10) + ' is yours before rent, wages and bills.</p>'
        + '<div class="kv"><div><small>Margin</small><b>' + pct(r.m) + '</b></div><div><small>Markup</small><b>' + pct(r.mu) + '</b></div>' + (st.vat ? '<div><small>VAT</small><b>' + gbp(r.vat) + '</b></div>' : '') + (ff() ? '<div><small>App fee</small><b>' + gbp(r.fee) + '</b></div>' : '') + '</div>'
        + (ff() ? '<p class="sub">Selling direct, you\'d keep ' + gbp(r.keep + r.fee) + ' instead.</p>' : '') + addBox(String(pr), String(co));
    } else {
      var tot = 0, n = 0, low = null;
      st.items.forEach(function (it, i) { var p2 = num(it.p), c2 = num(it.c), e = $('#mg' + i, t); if (p2 > 0 && c2 >= 0) { var r2 = keepOf(p2, c2); e.textContent = pct(r2.m); e.className = 'm ' + cls(r2.m); tot += r2.m; n++; if (!low || r2.m < low.m) low = { n: it.n || 'Item ' + (i + 1), m: r2.m }; } else { e.textContent = '–'; e.className = 'm'; } });
      o.innerHTML = n ? '<span class="lbl2" style="margin:0">Average margin</span><div class="big ' + cls(tot / n) + '">' + pct(tot / n) + '</div>' + (low && n > 1 ? '<p class="sub">Lowest: <b style="color:var(--ink)">' + esc(low.n) + '</b> at ' + pct(low.m) + '. Worth a look at its price or portion.</p>' : '') : '<p class="sub" style="margin:0">Add your items to see your margins.</p>';
    }
    save();
  }
  $('#md', t).onclick = function (e) { var s = e.target.closest('[data-m]'); if (s) { st.mode = s.getAttribute('data-m'); body(); } };
  $('#vat', t).onchange = function () { st.vat = this.checked; calc(); };
  $('#fee', t).oninput = function () { st.fee = this.value; calc(); };
  var anm = '';
  $('#body', t).addEventListener('input', function (e) {
    var id = e.target.id, i = e.target.getAttribute('data-i');
    if (id === 'anm') { anm = e.target.value; return; }   // the name box sits in the result: don't redraw while typing in it
    if (id === 'c1') st.cost = e.target.value; else if (id === 'p2') st.price = e.target.value; else if (id === 'c2') st.cost2 = e.target.value;
    else if (id === 'tg') { st.target = +e.target.value; $('#tgv', t).textContent = st.target + '%'; }
    else if (i != null) st.items[i][e.target.getAttribute('data-k')] = e.target.value;
    calc();
  });
  $('#body', t).addEventListener('change', function (e) { if (e.target.id === 'nc') { st.nice = e.target.checked; calc(); } });
  $('#body', t).addEventListener('click', function (e) {
    var ad = e.target.closest('#add'); if (ad) { var nm = v(t, 'anm'); if (!nm) { TK.toast('Give it a name first'); $('#anm', t).focus(); return; } st.items = st.items.filter(function (x) { return x.n || x.p || x.c; }); var ex = st.items.filter(function (x) { return x.n.toLowerCase() === nm.toLowerCase(); })[0]; if (ex) { ex.p = ad.getAttribute('data-p'); ex.c = ad.getAttribute('data-c'); } else st.items.push({ n: nm, p: ad.getAttribute('data-p'), c: ad.getAttribute('data-c') }); anm = ''; save(); TK.toast(ex ? 'Updated ' + nm + ' in My menu' : 'Added to My menu'); $('#anm', t).value = ''; return; }
    if (e.target.closest('#ad')) { if (st.items.length < 40) st.items.push({ n: '', p: '', c: '' }); rows(); calc(); var ins = $$('#rows input[data-k=n]', t); ins[ins.length - 1].focus(); }
    var d = e.target.closest('[data-del]'); if (d) { st.items.splice(+d.getAttribute('data-del'), 1); if (!st.items.length) st.items.push({ n: '', p: '', c: '' }); rows(); calc(); }
  });
  body();
} });

/* =====================================================================
   9. Ordering app savings (the existing calculator)
   ===================================================================== */
TK.reg('apps', { name: 'App fees calculator', line: 'See what Uber Eats, Just Eat and Deliveroo really take each month.', cta: 'Work out my fees', why: 'Create your free account to work out what the delivery apps take from you.', icon: 'order', group: 'money', tint: 'm', render: function () {
  var t = TK.render(TK.toolHead('Money', 'What do the apps take?', 'Put in your orders and see what the delivery apps take each week, month and year.')
    + '<div class="tbody wide"><iframe id="cf" src="../calculator/index.html?embed=1" title="App fees calculator" style="width:100%;height:1200px;border:0;border-radius:20px;background:transparent;overflow-anchor:none;display:block"></iframe></div>'
    + '<div class="tbody">' + TK.pro('', 'If you\'d rather we did it:', 'we build ordering apps in your brand with 0% commission on each order.', 'Ask us a question', 'Hi SMR! I\'ve used the toolkit\'s app costs calculator and I\'d like to ask about my own ordering app.') + '</div>');
  var f = $('#cf', t);
  var cur = 0, on = function (e) {   // only resize when the height really changes, and never while someone is pressing a button in it (stops the page moving under their finger)
    if (!(e.data && e.data.smrCalcHeight && f.isConnected) || e.source !== f.contentWindow) return;
    var h = e.data.smrCalcHeight + 24; if (Math.abs(h - cur) < 8) return;
    if (h < cur && e.data.busy) return;
    cur = h; f.style.height = h + 'px';
  };
  document.body.style.overflowAnchor = 'none';
  window.addEventListener('message', on);
} });
})();

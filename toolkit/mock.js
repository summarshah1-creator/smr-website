/* SMR Toolkit preview mode: when the PHP API isn't there (the Claude preview), every action runs here and is kept in this browser. */
(function () {
'use strict';
var K = 'tkm_';
var g = function (k, d) { try { var v = localStorage.getItem(K + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
var p = function (k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
var users = function () { return g('users', {}); }, me = function () { var e = g('sess', ''); return e ? users()[e] || null : null; };
var RES = ['admin', 'smr', 'smrdigital', 'smrgraphics', 'smrstudios', 'toolkit', 'api', 'login', 'signup', 'help', 'support', 'www'];
var hOK = function (h) { return /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(h) && RES.indexOf(h) < 0; };
var taken = function (h, email) { var u = users(); return Object.keys(u).some(function (e) { return e !== email && u[e].handle === h; }); };
var out = function (u) {
  if (!u) return { user: null };
  return { user: { name: u.name, email: u.email, tips: u.tips ? 1 : 0, since: u.created }, csrf: 'preview', biz: u.biz || {}, handle: u.handle || '', live: u.live ? 1 : 0, views: u.views || 0, logo: u.logo || '', ai: true };
};
var put = function (u) { var all = users(); all[u.email] = u; p('users', all); };
var err = function (m, x) { return Promise.reject(Object.assign({ error: m }, x || {})); };
var url = function (s) { s = String(s || '').trim(); if (!s) return ''; if (!/^https?:\/\//i.test(s)) s = 'https://' + s; return s; };
function clean(b) {
  var o = {};
  ['biz', 'type', 'about', 'phone', 'wa', 'waMsg', 'email', 'address', 'postcode', 'hours', 'instagram', 'tiktok', 'colour', 'theme', 'hrsj', 'cta'].forEach(function (k) { o[k] = String(b[k] || '').slice(0, 600); });
  ['website', 'facebook', 'review', 'maps', 'menu', 'booking', 'order'].forEach(function (k) { o[k] = url(b[k]); });
  o.instagram = o.instagram.replace(/^@/, ''); o.tiktok = o.tiktok.replace(/^@/, '');
  o.buttons = (b.buttons || []).slice(0, 12); o.links = (b.links || []).slice(0, 6);
  return o;
}
function suggest(name, email) {
  var h = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 26); if (h.length < 3) h = 'shop' + Math.floor(Math.random() * 900 + 100);
  var b = h, i = 2; while (!hOK(h) || taken(h, email)) h = b.slice(0, 24) + i++;
  return h;
}
/* local idea maker for the preview (the live site uses the AI helper) */
function ideas(body) {
  var words = (String(body.words || '') + ' ' + String(body.what || '')).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && ['and', 'the', 'for', 'with', 'shop', 'takeaway', 'business', 'our', 'from', 'that'].indexOf(w) < 0; });
  if (!words.length) words = ['local'];
  var cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };
  var vibe = body.vibe || 'Friendly';
  if (body.mode === 'slogans') {
    var n = body.name || 'Us';
    return ['Made fresh, made for you', 'Your local favourite', 'Good food, no fuss', 'Worth the trip', 'Proper ' + cap(words[0]) + ', done right', 'Always on your side', 'Come hungry, leave happy', n + ': the one you\'ll come back to'].map(function (t) { return { t: t, why: 'Preview idea (' + vibe.toLowerCase() + ')' }; });
  }
  var ends = { Friendly: ['Corner', 'Spot', 'House', 'Kitchen', 'Place'], Premium: ['& Co', 'Atelier', 'Reserve', 'House', 'Studio'], Fun: ['Shack', 'Bros', 'Club', 'Bar', 'Box'], Traditional: ['& Sons', 'Original', 'Traders', 'Kitchen', 'House'], Modern: ['Lab', 'Studio', 'Works', 'Co', 'Hub'], Bold: ['Republic', 'Nation', 'Kings', 'Works', 'Club'], Local: ['Luton', 'Local', 'Town', 'Street', 'Corner'] }[vibe] || ['Co'];
  var out = [];
  words.slice(0, 4).forEach(function (w) { ends.forEach(function (e) { out.push(cap(w) + ' ' + e); }); });
  out = out.filter(function (x, i) { return out.indexOf(x) === i; }).slice(0, 10);
  return out.map(function (t) { return { t: t, why: 'Preview idea' }; });
}
window.TKMock = { call: function (a, body, get) {
  var u = me();
  switch (a) {
    case 'me': return Promise.resolve(out(u));
    case 'signup': {
      var e = String(body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return err('That email doesn\'t look right.');
      if ((body.pass || '').length < 8) return err('Use at least 8 characters for your password.');
      if (users()[e]) return err('There\'s already an account with that email. Log in instead.', { exists: true });
      var nu = { email: e, pass: body.pass, name: body.name, tips: !!body.tips, created: Math.floor(Date.now() / 1000), biz: clean({ biz: body.biz, type: body.type, email: e }), handle: '', live: 0, views: 0, logo: '' };
      nu.handle = suggest(body.biz, e); put(nu); p('sess', e); return Promise.resolve(out(nu));
    }
    case 'login': { var x = users()[String(body.email || '').trim().toLowerCase()]; if (!x || x.pass !== body.pass) return err('That email and password don\'t match.'); p('sess', x.email); return Promise.resolve(out(x)); }
    case 'logout': p('sess', ''); return Promise.resolve({ ok: true });
    case 'forgot': return Promise.resolve({ ok: true, mail: false });
    case 'reset': return err('Password resets work on the live site.');
    case 'save': if (!u) return err('Please log in again.', { login: true }); u.biz = clean(body.biz || {}); if ('live' in body) u.live = !!body.live; put(u); return Promise.resolve(out(u));
    case 'handle': {
      if (!u) return err('Please log in again.', { login: true });
      var h = String(body.h || '').toLowerCase();
      if (!hOK(h)) return Promise.resolve({ ok: false, why: '3–30 letters, numbers or dashes, starting and ending with a letter or number.' });
      if (taken(h, u.email)) return Promise.resolve({ ok: false, why: 'Someone already has that one.' });
      if (body.set) { u.handle = h; put(u); }
      return Promise.resolve({ ok: true, h: h });
    }
    case 'logo_up': if (!u) return err('Please log in again.', { login: true }); u.logo = body.data || ''; put(u); return Promise.resolve(out(u));
    case 'account':
      if (!u) return err('Please log in again.', { login: true });
      if ('name' in body) u.name = body.name; if ('tips' in body) u.tips = !!body.tips;
      if ('newpass' in body) { if (body.pass !== u.pass) return err('Your current password isn\'t right.'); if ((body.newpass || '').length < 8) return err('Use at least 8 characters for the new one.'); u.pass = body.newpass; }
      put(u); return Promise.resolve(out(u));
    case 'delete': { if (!u) return err('Please log in again.'); if (body.pass !== u.pass) return err('That password isn\'t right.'); var all = users(); delete all[u.email]; p('users', all); p('sess', ''); return Promise.resolve({ ok: true }); }
    case 'names': return new Promise(function (r) { setTimeout(function () { r({ items: ideas(body), preview: true }); }, 500); });
    case 'brief': return Promise.resolve({ ok: true });
    case 'domain': { var n = String(get.n || '').toLowerCase().replace(/[^a-z0-9-]/g, ''); if (n.length < 2) return err('Type a name, e.g. kayalounge'); return Promise.resolve({ n: n, preview: true, list: ['co.uk', 'uk', 'com', 'org.uk', 'co', 'shop'].map(function (e2) { return { d: n + '.' + e2, s: 'unknown' }; }) }); }
    case 'stats': return Promise.resolve({ preview: true });
    case 'webcheck': return new Promise(function (r) { setTimeout(function () { r({ preview: true }); }, 400); });
    case 'ev': return Promise.resolve({ ok: true });
  }
  return err('Unknown action');
} };
})();

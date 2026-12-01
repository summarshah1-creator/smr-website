/* Live-site hook for the print shop. Loaded after config.php, before app.js.
   When the server is there (SHOP_CONFIG.server, set by config.php) the shop uses it for prices, discount codes,
   artwork uploads and checkout; in the Claude preview (no config.php) this file does nothing and the page runs on its own. */
(function () {
  'use strict';
  var C = window.SHOP_CONFIG || {};
  if (!C.server) return;
  var API = '/shop/api.php?a=';
  function post(a, body) {
    return fetch(API + a, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'The server didn’t answer. Please try again.' }; }); });
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  // one artwork file, in 2 MB pieces; onProgress(0..1)
  function upload(file, onProgress) {
    return post('up_start', { name: file.name, size: file.size, type: file.type }).then(function (s) {
      if (!s.ok) throw new Error(s.error || 'Upload refused');
      var id = s.id, size = s.chunk || 2097152, off = 0, tries = 0;
      function next() {
        if (off >= file.size) return Promise.resolve();
        return fetch(API + 'up_chunk&id=' + encodeURIComponent(id) + '&off=' + off, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/octet-stream' }, body: file.slice(off, off + size) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j.ok) { if (++tries > 3) throw new Error(j.error || 'Upload failed'); return next(); }
            tries = 0; off = j.got; onProgress && onProgress(off / file.size); return next();
          }, function (e) { if (++tries > 3) throw e; return new Promise(function (ok) { setTimeout(ok, 1200 * tries); }).then(next); });
      }
      return next().then(function () {
        return file.size <= 120 * 1048576 && window.crypto && crypto.subtle ? file.arrayBuffer().then(function (b) { return crypto.subtle.digest('SHA-256', b); }).then(hex) : '';
      }).then(function (sha) { return post('up_finish', { id: id, sha: sha }); }).then(function (f) { if (!f.ok) throw new Error(f.error || 'Upload failed'); return f.id; });
    });
  }
  function lines(basket) {
    return basket.map(function (l) {
      return { pid: l.pid, sel: l.sel, qty: l.qty, days: l.days, artMode: l.artMode, proof: l.proof || null, brief: l.brief || null, ref: l.id };
    });
  }
  function overlay(t) {
    var el = document.getElementById('busy');
    if (t == null) { el && el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'busy'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = '<div><span class="spin"></span>' + String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</div>';
  }
  function quoteRef() { try { var v = JSON.parse(localStorage.getItem('smrshop-quoteRef') || 'null'); return typeof v === 'string' ? v : ''; } catch (e) { return ''; } }
  window.SHOP_SERVER = {
    saveQuote: function (basket, name, email, phone) { return post('quote_save', { lines: lines(basket), name: name, email: email, phone: phone }); },
    getQuote: function (id) { return fetch(API + 'quote_get&k=' + encodeURIComponent(id), { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }); },
    // one problem-report photo, sent as it is (the original keeps its camera details); returns {ok, id, sha}
    issuePhoto: function (token, file) {
      return fetch(API + 'issue_photo&k=' + encodeURIComponent(token) + '&n=' + encodeURIComponent(file.name || '') + '&t=' + encodeURIComponent(file.lastModified ? new Date(file.lastModified).toISOString() : ''),
        { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/octet-stream' }, body: file })
        .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'That photo didn’t upload. Please try again.' }; }); });
    },
    reportIssue: function (d) { return post('issue', d); },
    quote: function (basket, code, postcode) { return post('quote', { lines: lines(basket), discount: code || '', postcode: postcode || '', quote_ref: quoteRef() }); },
    discount: function (basket, code) { return post('discount', { lines: lines(basket), code: code }); },
    postcode: function (pc) { return post('postcode', { postcode: pc }); },
    brief: function (b) { return post('brief', b); },
    order: function (customer, basket, code, shownTotal, updates) {
      var L = lines(basket), i = 0;
      function up() {
        if (i >= basket.length) return Promise.resolve();
        var l = basket[i], k = i++;
        if (l.artMode !== 'upload' || !l.art || !window.Proof) return up();
        return Proof.loadFiles(l.id).then(function (files) {
          if (!files || !files.length) throw new Error('Please upload your artwork for ' + l.name + ' again: this browser didn’t keep a copy.');
          var ids = [], j = 0, total = files.reduce(function (a, f) { return a + f.size; }, 0), done = 0;
          function one() {
            if (j >= files.length) return Promise.resolve();
            var f = files[j++];
            return upload(f, function (p) { overlay('Uploading your artwork for ' + l.name + '… ' + Math.round((done + p * f.size) / total * 100) + '%'); })
              .then(function (id) { done += f.size; ids.push(id); return one(); });
          }
          // the print file: the customer's own PDF when it already matches (plan.orig: nothing to make), otherwise made here
          // from the approved proof (exact size + bleed, vectors and original pictures kept) and sent with the order. If it
          // can't be made on this device the order still goes through and the owner makes it by hand from the placement.
          function print() {
            var plan = l.proof && l.proof.status === 'approved' && l.proof.print;
            if (!plan) return Promise.resolve();
            if (plan.manual) { L[k].print_manual = String(plan.manual).slice(0, 160); return Promise.resolve(); }   // crop marks / margin and no trim box
            if (plan.orig) { L[k].print_orig = 1; return Promise.resolve(); }
            if (!Proof.printFile) { L[k].print_manual = 'not made on this device'; return Promise.resolve(); }
            overlay('Making the print file for ' + l.name + '…');
            return Proof.printFile(files, plan, function (n, t) { overlay('Making the print file for ' + l.name + '… ' + (t > 1 ? 'page ' + (n + 1) + ' of ' + t : '')); })
              .then(function (pf) {
                var f = new File([pf.blob], 'print-file-' + String(plan.hash || '').slice(0, 10) + '.pdf', { type: 'application/pdf' });
                return upload(f, function (p) { overlay('Sending the print file for ' + l.name + '… ' + Math.round(p * 100) + '%'); }).then(function (id) { L[k].print_upload = id; });
              })
              .catch(function (e) { console.warn('print file', e); L[k].print_manual = String((e && e.message) || 'not made').slice(0, 160); });
          }
          return one().then(print).then(function () { L[k].uploads = ids; return up(); });
        });
      }
      overlay('Getting your order ready…');
      return up().then(function () {
        overlay('Taking you to secure payment…');
        return post('order', { customer: customer, lines: L, discount: code || '', shown_total: shownTotal, terms: 1, updates: updates ? 1 : 0, quote_ref: quoteRef() });
      }).then(function (j) { if (!j.ok) overlay(null); return j; }, function (e) { overlay(null); return { ok: false, error: e.message }; });
    },
    orderInfo: function (token) { return fetch(API + 'order&k=' + encodeURIComponent(token), { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }); },
    attach: function (token, line, files) {
      var ids = [], j = 0;
      function one() { if (j >= files.length) return Promise.resolve(); return upload(files[j++], function (p) { overlay('Uploading… ' + Math.round(p * 100) + '%'); }).then(function (id) { ids.push(id); return one(); }); }
      return one().then(function () { overlay(null); return post('attach', { k: token, line: line, uploads: ids }); }, function (e) { overlay(null); throw e; });
    },
    upload: upload,
    // customer accounts: emailed sign-in links, no passwords (demo-lib/shop_account.php)
    signin: function (email, create) { return post('acct_link', { email: email, create: create ? 1 : 0 }); },
    acctOpen: function (k) { return post('acct_open', { k: k }); },
    account: function () { return post('acct', {}); },
    saveProfile: function (p) { return post('acct_save', { profile: p }); },
    saveBasket: function (lines) { return post('acct_basket', { lines: lines }); },
    signout: function () { return post('acct_out', {}); }
  };
})();

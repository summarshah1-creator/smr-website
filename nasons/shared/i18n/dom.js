/* Nasons: page translator for the trade portal and the landing page.
   Dictionaries: shared/i18n/ui/<lang>.json = { "English text": "translation" } (exact text, trimmed).
   Every text node, placeholder, aria-label and title is swapped when its English text is in the dictionary;
   new content (pages, sheets, toasts, the assistant) is caught by a MutationObserver. The English is kept on
   the node, so switching language (or back to English) always starts from the original.
   Language: localStorage 'nf-lang', else the shop app's choice (nf_r.lang), else English.
   NFDom.set(code) switches; NFDom.lang() reads; NFDom.t('English') translates one string; NFDom.pop() opens the picker. */
(function () {
  var base = (document.currentScript && document.currentScript.src || '').replace(/dom\.js.*$/, '');
  var D = {}, cur = 'en', LIST = null, mo = null, busy = false;
  var RTL = { ur: 1, ar: 1, fa: 1, 'fa-AF': 1, ps: 1, sd: 1, ku: 0, 'pa-PK': 1, pot: 1 };
  var NAST = { ur: 1, pot: 1, 'pa-PK': 1 };
  function saved() {
    try { var l = localStorage.getItem('nf-lang'); if (l) return l; var r = JSON.parse(localStorage.getItem('nf_r') || 'null'); if (r && r.lang) return r.lang; } catch (e) {}
    return 'en';
  }
  function file(c) { return c === 'fa-AF' ? 'fa' : c; }
  function load(c, cb) {
    if (c === 'en' || D[c]) return cb();
    fetch(base + 'ui/' + file(c) + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { D[c] = j; cb(); }, function () { D[c] = {}; cb(); });
  }
  function t(s) { if (cur === 'en' || !s) return s; var d = D[cur] || {}; var k = s.trim(); return d[k] ? s.replace(k, d[k]) : s; }
  var ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
  function txt(n) {
    if (n.__en === undefined) { if (!/[A-Za-z]{2}/.test(n.nodeValue)) return; n.__en = n.nodeValue; }
    var v = t(n.__en); if (n.nodeValue !== v) n.nodeValue = v;
  }
  function el(e) {
    if (e.closest && e.closest('script,style,svg,[data-notr],.ai-log')) return;
    for (var i = 0; i < ATTR.length; i++) {
      var a = ATTR[i]; if (!e.hasAttribute || !e.hasAttribute(a)) continue;
      var k = '__en_' + a; if (e[k] === undefined) e[k] = e.getAttribute(a);
      var v = t(e[k]); if (e.getAttribute(a) !== v) e.setAttribute(a, v);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!(root.parentElement && root.parentElement.closest('script,style,[data-notr],.ai-log'))) txt(root); return; }
    if (root.nodeType !== 1) return;
    el(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: function (n) { return n.nodeType === 1 && /^(SCRIPT|STYLE|svg)$/.test(n.nodeName) || (n.nodeType === 1 && (n.hasAttribute('data-notr') || n.classList.contains('ai-log'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    var n; while ((n = w.nextNode())) { if (n.nodeType === 3) txt(n); else el(n); }
  }
  function apply() {
    var h = document.documentElement;
    h.setAttribute('lang', cur); h.setAttribute('dir', RTL[cur] ? 'rtl' : 'ltr');
    h.classList.toggle('nast', !!NAST[cur]);
    busy = true; walk(document.body); busy = false;
    if (!mo) {
      mo = new MutationObserver(function (ms) { if (busy) return; busy = true; ms.forEach(function (m) { if (m.type === 'characterData') { var n = m.target; if (n.__en !== undefined && n.nodeValue !== t(n.__en)) { n.__en = n.nodeValue; } txt(n); } else m.addedNodes.forEach(walk); }); busy = false; });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    document.dispatchEvent(new CustomEvent('nf-lang', { detail: cur }));
  }
  function set(c, cb) { c = c || 'en'; load(c, function () { cur = c; try { localStorage.setItem('nf-lang', c); } catch (e) {} apply(); cb && cb(); }); }
  function list(cb) {
    if (LIST) return cb(LIST);
    fetch(base + 'languages.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { LIST = j; cb(j); }, function () { LIST = [{ code: 'en', native: 'English', english: 'English' }]; cb(LIST); });
  }
  /* Language pop-up: springs in, X to close, back gesture/Escape closes, tap a language = switch. */
  function pop() {
    list(function (L) {
      var rm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('rm');
      if (!document.getElementById('nfl-css')) {
        var st = document.createElement('style'); st.id = 'nfl-css';
        st.textContent = '.nfl-s{position:fixed;inset:0;background:rgba(20,20,20,.42);z-index:2147480000;opacity:0;transition:opacity .25s}.nfl-s.on{opacity:1}' +
          '.nfl{position:fixed;left:50%;top:50%;width:min(440px,calc(100vw - 28px));max-height:min(640px,calc(100dvh - 48px));display:flex;flex-direction:column;background:#fff;color:#14201a;border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.25);z-index:2147480001;transform:translate(-50%,-46%) scale(.94);opacity:0;transition:transform .42s cubic-bezier(.34,1.4,.5,1),opacity .25s;font-family:inherit}' +
          '.nfl.on{transform:translate(-50%,-50%) scale(1);opacity:1}.nfl h2{font-size:20px;margin:18px 56px 4px 20px;line-height:1.4}.nfl p{margin:0 20px 10px;font-size:13.5px;color:#5c6660;line-height:1.5}' +
          '.nfl .x{position:absolute;top:10px;inset-inline-end:10px;width:44px;height:44px;border-radius:22px;border:0;background:#f2ede3;font-size:24px;line-height:1;cursor:pointer;color:#14201a}' +
          '.nfl ul{list-style:none;margin:0;padding:0 10px 14px;overflow-y:auto;overscroll-behavior:contain}.nfl li button{width:100%;display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 12px;border:0;background:none;border-radius:12px;text-align:start;cursor:pointer;font:inherit;color:inherit;transition:background .2s,transform .12s}' +
          '.nfl li button:hover{background:#f4f1ea}.nfl li button:active{transform:scale(.98)}.nfl li button.on{background:rgba(20,89,42,.1)}.nfl li b{font-weight:700;line-height:1.9;overflow-wrap:anywhere}.nfl li span{font-size:12.5px;color:#5c6660;margin-inline-start:auto;text-align:end}' +
          '.nfl li button.on::after{content:"✓";color:#14592A;font-weight:800;margin-inline-start:8px}.nfl [lang=ur] b,.nfl [lang=pot] b,.nfl [lang=pa-PK] b{font-family:Nast,serif;font-weight:400;line-height:2.1}' +
          '@media (prefers-reduced-motion:reduce){.nfl,.nfl-s{transition:none}}html.rm .nfl,html.rm .nfl-s{transition:none}';
        document.head.appendChild(st);
      }
      var s = document.createElement('div'); s.className = 'nfl-s';
      var b = document.createElement('div'); b.className = 'nfl'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-labelledby', 'nflH');
      b.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h2 id="nflH">Language</h2><p>Pick the language for the menus and buttons.</p><ul></ul>';
      var ul = b.querySelector('ul');
      L.forEach(function (l) {
        var li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.setAttribute('lang', l.code); bt.setAttribute('data-notr', '');
        if (l.code === cur) { bt.className = 'on'; bt.setAttribute('aria-current', 'true'); }
        bt.innerHTML = '<b></b><span></span>'; bt.firstChild.textContent = l.native; bt.lastChild.textContent = l.english === l.native ? '' : l.english;
        bt.onclick = function () { set(l.code); close(); };
        li.appendChild(bt); ul.appendChild(li);
      });
      var prev = document.activeElement;
      document.body.appendChild(s); document.body.appendChild(b);
      requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.add('on'); b.classList.add('on'); var on = ul.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); b.querySelector('.x').focus({ preventScroll: true }); }); });
      function key(e) { if (e.key === 'Escape') close(); }
      function close() { document.removeEventListener('keydown', key); s.classList.remove('on'); b.classList.remove('on'); setTimeout(function () { s.remove(); b.remove(); }, rm ? 0 : 320); prev && prev.focus && prev.focus({ preventScroll: true }); }
      s.onclick = close; b.querySelector('.x').onclick = close; document.addEventListener('keydown', key);
    });
  }
  window.NFDom = { set: set, lang: function () { return cur; }, t: function (s) { return t(s); }, pop: pop, refresh: function () { busy = true; walk(document.body); busy = false; } };
  var go = function () { set(saved()); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();

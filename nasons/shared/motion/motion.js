/* Nasons motion helpers (both apps).
   1. Sliding selection: in any single-choice group (chips, slot grid, payment options, segmented controls, tabs, account choosers)
      the highlighted box glides from the old choice to the new one instead of snapping. Drawn with the group's ::before/::after,
      so no elements are added. Remembers where it was across re-renders, so a re-drawn page still slides.
   2. NFMotion.swap(el, fn): fade the old content out, run fn() to redraw, animate the height and fade the new content in.
   3. Pictures fade in once loaded (no pop-in).
   Reduced motion (system setting, body.rm or html.rm): everything instant. */
(function () {
  var CFG = window.NFMotionCfg || {};
  var ITEMS = CFG.items || [];
  var BARS = CFG.bars || [];
  var ROOTS = CFG.imgRoots || [];
  var EASE = 'cubic-bezier(.2,.8,.2,1)';
  function rm() { return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.classList.contains('rm') || (document.body && document.body.classList.contains('rm')); }
  var css = '' +
    ':where(.nfg){position:relative}' +   // zero specificity: never overrides a fixed/sticky bar (the tab bar went position:relative and scrolled away)
    '.nfg.nfgb::before,.nfg.nfga::after{content:"";position:absolute;left:0;top:0;width:var(--mgw,0);height:var(--mgh,0);transform:translate3d(var(--mgx,0),var(--mgy,0),0);background:var(--mgbg,transparent);border:var(--mgbw,0) solid var(--mgbd,transparent);box-shadow:var(--mgsh,none);border-radius:var(--mgr,0);box-sizing:border-box;pointer-events:none;z-index:0;opacity:var(--mgo,0);transition:transform .32s ' + EASE + ',width .32s ' + EASE + ',height .32s ' + EASE + ',opacity .2s ease,border-radius .32s ' + EASE + '}' +
    '.nfg.nfg0::before,.nfg.nfg0::after{transition:none!important}' +
    '.nfg>.nfgi{position:relative;z-index:1}' +
    '.nfg>.nfgi.nfgsel{background:transparent!important;border-color:transparent!important;box-shadow:none!important}' +
    '.nfg>.nfgi.nfgsel::after{opacity:0}' +
    '.nfg.nfgbar>.nfgi.nfgsel::after{display:none}' +
    '.nfg.nfgmove>.nfgi:not(.nfgsel){background-color:transparent!important;transition:background-color .15s ease}' +
    'img.mldw{opacity:0}img.mldw.mld{opacity:1;transition:opacity .35s ease}' +
    '.mswap{overflow:hidden;transition:height .3s ' + EASE + '}' +
    '.mswap>.mout{opacity:0;transform:translateY(-4px);transition:opacity .14s ease,transform .14s ease}' +
    '.mswap>.min0{opacity:0;transform:translateY(6px)}' +
    '.mswap>.min1{opacity:1;transform:none;transition:opacity .26s ease,transform .3s ' + EASE + '}' +
    '@media (prefers-reduced-motion:reduce){.nfg::before,.nfg::after,.mswap,.mswap>*,img.mldw{transition:none!important}img.mldw{opacity:1}}' +
    'html.rm .nfg::before,html.rm .nfg::after,body.rm .nfg::before,body.rm .nfg::after{transition:none!important}html.rm img.mldw,body.rm img.mldw{opacity:1}';
  var st = document.createElement('style'); st.id = 'nf-motion'; st.textContent = css; document.head.appendChild(st);

  var MEM = {};
  var groups = new Set();
  var SEL = ITEMS.concat(BARS).join(',');
  function isSel(el) { return el.classList.contains('on') || el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-current') === 'page'; }
  function itemsOf(g) { var out = []; for (var i = 0; i < g.children.length; i++) { var c = g.children[i]; if (c.matches(g.__sel)) out.push(c); } return out; }
  function key(g, its) { return ((CFG.global || []).indexOf(g.__sel) > -1 || g.__bar ? '' : location.hash.split('?')[0]) + '|' + g.className.replace(/\bnfg\w*\b/g, '').trim() + '|' + its.map(function (x) { return (x.textContent || '').trim().slice(0, 18); }).join('/'); }
  function readStyle(g, el) {
    var cs = getComputedStyle(el);
    var bw = parseFloat(cs.borderTopWidth) || 0, bd = cs.borderTopColor, bg = (cs.backgroundImage && cs.backgroundImage !== 'none') ? cs.backgroundImage : cs.backgroundColor;
    var s = g.style;
    if (g.__bar) { s.setProperty('--mgbg', CFG.barColor || cs.color); s.setProperty('--mgr', '0 0 3px 3px'); s.setProperty('--mgbw', '0px'); s.setProperty('--mgsh', 'none'); return; }
    s.setProperty('--mgbg', bg); s.setProperty('--mgbw', bw + 'px'); s.setProperty('--mgbd', bd); s.setProperty('--mgsh', cs.boxShadow === 'none' ? 'none' : cs.boxShadow); s.setProperty('--mgr', cs.borderRadius);
    g.__styled = true;
  }
  function rectOf(g, el) {
    if (g.__bar) { var w = Math.min(28, el.offsetWidth); return { x: el.offsetLeft + (el.offsetWidth - w) / 2, y: CFG.barTop != null ? CFG.barTop : 0, w: w, h: 3 }; }
    return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  }
  function put(g, r, instant) {
    if (instant || rm()) g.classList.add('nfg0');
    var s = g.style; s.setProperty('--mgx', r.x + 'px'); s.setProperty('--mgy', r.y + 'px'); s.setProperty('--mgw', r.w + 'px'); s.setProperty('--mgh', r.h + 'px'); s.setProperty('--mgo', '1');
    if (instant || rm()) { void g.offsetWidth; g.classList.remove('nfg0'); }
  }
  function update(g, fromMem) {
    if (!g.isConnected) { groups.delete(g); return; }
    var its = itemsOf(g); if (its.length < 2) return;
    var sel = its.filter(isSel);
    if (sel.length > 1) { off(g); return; }
    var cur = sel[0] || null;
    if (cur === g.__cur && !fromMem) return;
    var prev = g.__cur; g.__cur = cur;
    its.forEach(function (x) { if (x !== cur) x.classList.remove('nfgsel'); });
    if (!cur) { g.style.setProperty('--mgo', '0'); return; }
    if (!g.__styled) { cur.classList.remove('nfgsel'); readStyle(g, cur); }
    cur.classList.add('nfgsel');
    var r = rectOf(g, cur), k = g.__key;
    if (fromMem && MEM[k] && !rm()) {
      put(g, MEM[k], true);
      if (Math.abs(MEM[k].x - r.x) > 1 || Math.abs(MEM[k].y - r.y) > 1) { g.classList.add('nfgmove'); requestAnimationFrame(function () { put(g, r); }); setTimeout(function () { g.classList.remove('nfgmove'); }, 340); }
      else put(g, r, true);
    } else if (prev && prev.isConnected && !rm()) { g.classList.add('nfgmove'); put(g, r); clearTimeout(g.__mt); g.__mt = setTimeout(function () { g.classList.remove('nfgmove'); }, 340); }
    else put(g, r, true);
    MEM[k] = r;
  }
  function off(g) { g.classList.remove('nfg', 'nfgb', 'nfga', 'nfgbar'); itemsOf(g).forEach(function (x) { x.classList.remove('nfgi', 'nfgsel'); }); g.__off = true; }
  function setup(g, selector) {
    if (g.__mg || g.__off) return;
    if (g.matches('[data-noglide]')) return;
    g.__sel = selector; g.__bar = BARS.indexOf(selector) > -1;
    var its = itemsOf(g); if (its.length < 2) return;
    if (its.filter(isSel).length > 1) return;
    var pos = getComputedStyle(g).position;
    var pb = getComputedStyle(g, '::before').content, pa = getComputedStyle(g, '::after').content;
    var useB = pb === 'none' || pb === 'normal', useA = pa === 'none' || pa === 'normal';
    if (!useB && !useA) return;
    g.__mg = true; groups.add(g);
    if (pos === 'static') g.style.position = 'relative';
    g.classList.add('nfg', useB ? 'nfgb' : 'nfga'); if (g.__bar) g.classList.add('nfgbar');
    its.forEach(function (x) { x.classList.add('nfgi'); });
    g.__key = key(g, its);
    update(g, true);
    if (window.ResizeObserver) { var t; new ResizeObserver(function () { if (!g.__cur) return; cancelAnimationFrame(t); t = requestAnimationFrame(function () { if (g.__cur && g.__cur.isConnected) { var r = rectOf(g, g.__cur); MEM[g.__key] = r; put(g, r, true); } }); }).observe(g); }
  }
  function scan(root) {
    if (!SEL) return;
    (root || document).querySelectorAll(SEL).forEach(function (el) {
      var g = el.parentElement; if (!g || g.__mg || g.__off) return;
      var s = ITEMS.concat(BARS).filter(function (q) { return el.matches(q); })[0];
      setup(g, s);
    });
  }
  function imgs(root) {
    if (!ROOTS.length) return;
    var list = root.tagName === 'IMG' ? [root] : root.querySelectorAll ? root.querySelectorAll('img') : [];
    for (var i = 0; i < list.length; i++) {
      var im = list[i]; if (im.__mf) continue; im.__mf = 1;
      if (!im.closest(ROOTS.join(','))) continue;
      if (im.complete && im.naturalWidth) continue;
      im.classList.add('mldw');
      (function (im) { var done = function () { im.classList.add('mld'); }; im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); setTimeout(done, 2500); })(im);
    }
  }
  var pend = false;
  var mo = new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) { var n = m.addedNodes[j]; if (n.nodeType === 1) imgs(n); } if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; scan(); groups.forEach(function (g) { if (!g.isConnected) groups.delete(g); }); }); } }
      else if (m.type === 'attributes') {
        var t = m.target, g = t.parentElement;
        if (g && g.__mg && t.classList.contains('nfgi')) { if (m.attributeName === 'class' && (m.oldValue || '').replace(/\s*nfgsel/, '') === t.className.replace(/\s*nfgsel/, '')) continue; update(g); }
      }
    }
  });
  var rq = 0;
  function relayout() { cancelAnimationFrame(rq); rq = requestAnimationFrame(function () { rq = requestAnimationFrame(function () { groups.forEach(function (g) { if (!g.isConnected) { groups.delete(g); return; } if (g.__cur && g.__cur.isConnected) { var r = rectOf(g, g.__cur), o = MEM[g.__key]; if (!o || Math.abs(o.x - r.x) > .5 || Math.abs(o.y - r.y) > .5 || Math.abs(o.w - r.w) > .5) { MEM[g.__key] = r; put(g, r, true); } } }); }); }); }
  function start() {
    new MutationObserver(relayout).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir', 'class', 'style'] });
    new MutationObserver(relayout).observe(document.body, { attributes: true, attributeFilter: ['class', 'dir'] });
    addEventListener('resize', relayout); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', relayout);
    scan(); imgs(document.body);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'aria-checked', 'aria-selected', 'aria-pressed', 'aria-current'] });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  function swap(el, fn) {
    if (rm() || !el.isConnected || !el.firstChild) { fn(); return; }
    var h0 = el.offsetHeight;
    el.classList.add('mswap');
    var olds = [].slice.call(el.children); olds.forEach(function (c) { c.classList.add('mout'); });
    clearTimeout(el.__sw);
    el.__sw = setTimeout(function () {
      el.style.height = h0 + 'px';
      fn();
      var kids = [].slice.call(el.children); kids.forEach(function (c) { c.classList.add('min0'); });
      el.style.height = 'auto'; var h1 = el.offsetHeight; el.style.height = h0 + 'px'; void el.offsetHeight;
      requestAnimationFrame(function () { el.style.height = h1 + 'px'; kids.forEach(function (c) { c.classList.add('min1'); c.classList.remove('min0'); }); });
      el.__sw = setTimeout(function () { el.style.height = ''; el.classList.remove('mswap'); kids.forEach(function (c) { c.classList.remove('min1'); }); }, 340);
    }, 140);
  }
  /* collapse/expand an element smoothly (height + fade) */
  function toggle(el, show) {
    if (rm()) { el.hidden = !show; return; }
    if (show) { el.hidden = false; var h = el.scrollHeight; el.style.overflow = 'hidden'; el.style.height = '0px'; el.style.opacity = '0'; void el.offsetHeight; el.style.transition = 'height .3s ' + EASE + ',opacity .25s ease'; el.style.height = h + 'px'; el.style.opacity = '1'; setTimeout(function () { el.style.height = ''; el.style.overflow = ''; el.style.transition = ''; }, 320); }
    else { el.style.overflow = 'hidden'; el.style.height = el.offsetHeight + 'px'; void el.offsetHeight; el.style.transition = 'height .26s ' + EASE + ',opacity .2s ease'; el.style.height = '0px'; el.style.opacity = '0'; setTimeout(function () { el.hidden = true; el.style.height = ''; el.style.opacity = ''; el.style.overflow = ''; el.style.transition = ''; }, 280); }
  }
  window.NFMotion = { swap: swap, toggle: toggle, rm: rm, scan: scan, refresh: relayout };
})();

/* Nasons back-to-top button (both apps). Appears after about one screen of scrolling, bottom-right,
   stacked just above the Ask Nasons button (measured every scroll, so the two never overlap),
   safe-area aware, hidden while the chat, a sheet or a pop-up is open.
   Config: window.NFTopCfg = { fab: '#fab', hideWhen: ['body.chat', '#sheet.on'], label: 'Back to top' } */
(function () {
  var C = window.NFTopCfg || {};
  var css = '.nf-top{position:fixed;inset-inline-end:16px;z-index:39;width:46px;height:46px;border-radius:23px;border:1.5px solid rgba(11,63,28,.18);background:#fff;color:#0B3F1C;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(20,20,20,.14);opacity:0;transform:translateY(14px) scale(.9);pointer-events:none;transition:opacity .22s ease,transform .3s cubic-bezier(.2,.8,.2,1),bottom .26s cubic-bezier(.2,.8,.2,1);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.nf-top.on{opacity:1;transform:none;pointer-events:auto}.nf-top:active{transform:scale(.92)}' +
    '.nf-top svg{width:22px;height:22px}' +
    '@media (prefers-reduced-motion:reduce){.nf-top{transition:none}}html.rm .nf-top,body.rm .nf-top{transition:none}' +
    '@media print{.nf-top{display:none}}';
  function boot() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'nf-top'; b.setAttribute('aria-label', C.label || 'Back to top'); b.tabIndex = -1;
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>';
    document.body.appendChild(b);
    var rm = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('rm') || document.body.classList.contains('rm'); };
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: rm() ? 'auto' : 'smooth' }); var m = document.querySelector('main'); if (m) setTimeout(function () { m.focus({ preventScroll: true }); }, rm() ? 0 : 400); });
    var raf = 0;
    function place() {
      raf = 0;
      var blocked = (C.hideWhen || []).some(function (s) { try { return !!document.querySelector(s); } catch (e) { return false; } });
      var on = window.scrollY > window.innerHeight * 0.9 && !blocked;
      b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1;
      if (C.label && window.NFTopLabel) b.setAttribute('aria-label', window.NFTopLabel());
      var f = C.fab && document.querySelector(C.fab), bottom = null;
      if (f) {
        var r = f.getBoundingClientRect(), cs = getComputedStyle(f);
        if (r.height && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05 && cs.display !== 'none') bottom = window.innerHeight - r.top + 10;
      }
      if (bottom == null) { var t = C.bottomEl && document.querySelector(C.bottomEl); var tb = t ? t.getBoundingClientRect() : null; bottom = (tb && tb.height ? window.innerHeight - tb.top : 0) + 16; }
      b.style.bottom = 'calc(' + Math.round(bottom) + 'px + 0px)';
    }
    function q() { if (!raf) raf = requestAnimationFrame(place); }
    addEventListener('scroll', q, { passive: true }); addEventListener('resize', q);
    new MutationObserver(q).observe(document.body, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true });
    setInterval(q, 700); q();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

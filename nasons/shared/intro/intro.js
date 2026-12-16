/* Nasons logo intro: the rooster lands on the O, then the app fades in.
   Plays only when someone arrives from outside (link, QR, typed address), never on moves inside
   Nasons, reload or Back. Tap anywhere to skip.
   If the phone blocks video autoplay (e.g. iPhone Low Power Mode), an animated WebP plays instead.
   Reduced motion: shows the finished logo for a moment. window.nasonsIntro() replays it. */
(function () {
  var base = (document.currentScript && document.currentScript.src || '').replace(/intro\.js.*$/, '');

  function play() {
    if (document.getElementById('nIntro')) return;
    var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var d = document.createElement('div');
    d.id = 'nIntro'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#F2EDE3;display:flex;align-items:center;justify-content:center;transition:opacity .45s ease;cursor:pointer';
    var box = 'width:min(86vw,620px);max-height:80vh;height:auto;object-fit:contain';
    var mk = 'linear-gradient(to right,transparent,#000 9%,#000 91%,transparent),linear-gradient(to bottom,transparent,#000 9%,#000 91%,transparent)';
    function masked(el) { el.style.cssText = box; el.style.webkitMaskImage = mk; el.style.maskImage = mk; el.style.webkitMaskComposite = 'source-in'; el.style.maskComposite = 'intersect'; return el; }
    var done = false, started = false;
    function end() { if (done) return; done = true; d.style.opacity = '0'; setTimeout(function () { d.remove(); }, 480); }
    function still(src, ms) {
      var i = masked(document.createElement('img')); i.alt = ''; i.src = src;
      d.innerHTML = ''; d.appendChild(i); setTimeout(end, ms);
    }
    function fallback() { if (started || done) return; started = true; still(base + 'nasons-intro.webp?t=' + Date.now(), 4000); }
    d.addEventListener('click', end);
    (document.body || document.documentElement).appendChild(d);
    if (rm) { started = true; still(base + 'nasons-intro-end.webp', 1200); return; }
    var v = masked(document.createElement('video'));
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.autoplay = true; v.preload = 'auto'; v.src = base + 'nasons-intro.mp4';
    d.appendChild(v);
    v.addEventListener('playing', function () { started = true; });
    v.addEventListener('ended', function () { setTimeout(end, 350); });
    v.addEventListener('error', fallback);
    try { var p = v.play(); if (p && p.catch) p.catch(fallback); } catch (e) { fallback(); }
    setTimeout(function () { if (!started) fallback(); }, 900);   // autoplay silently blocked
    setTimeout(end, 7000);                                          // never block the app
  }
  window.nasonsIntro = play;

  if (/[?&]intro=1/.test(location.search)) { if (document.body) play(); else document.addEventListener('DOMContentLoaded', play); return; }   // ?intro=1 forces it
  if (navigator.webdriver) return;   // automated tests
  // Only when someone arrives from outside (a link, QR code, typed address), never when moving
  // between Nasons pages (landing -> app, Home, logo), on reload or on Back.
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  if (nav.type === 'reload' || nav.type === 'back_forward') return;
  var ref = document.referrer, internal = false;
  try { internal = !!ref && new URL(ref).host === location.host && /\/nasons(\/|$)/.test(new URL(ref).pathname); } catch (e) {}
  if (internal) return;
  if (document.body) play(); else document.addEventListener('DOMContentLoaded', play);
})();

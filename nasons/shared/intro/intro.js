/* Nasons logo intro: the rooster lands on the O, then the app fades in.
   Plays once per browser session (sessionStorage nasons-intro), tap anywhere to skip.
   Reduced motion: shows the finished logo for a moment instead of the video. */
(function () {
  if (navigator.webdriver) return;   // automated tests
  try { if (sessionStorage.getItem('nasons-intro')) return; sessionStorage.setItem('nasons-intro', '1'); } catch (e) {}
  var base = (document.currentScript && document.currentScript.src || '').replace(/intro\.js.*$/, '');
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var d = document.createElement('div');
  d.id = 'nIntro'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#F2EDE3;display:flex;align-items:center;justify-content:center;transition:opacity .45s ease;cursor:pointer';
  var m = rm ? document.createElement('img') : document.createElement('video');
  m.style.cssText = 'width:min(86vw,620px);max-height:80vh;height:auto;object-fit:contain';
  var mk = 'linear-gradient(to right,transparent,#000 9%,#000 91%,transparent),linear-gradient(to bottom,transparent,#000 9%,#000 91%,transparent)';
  m.style.webkitMaskImage = mk; m.style.maskImage = mk; m.style.webkitMaskComposite = 'source-in'; m.style.maskComposite = 'intersect';
  if (rm) { m.src = base + 'nasons-intro-end.webp'; m.alt = ''; }
  else { m.src = base + 'nasons-intro.mp4'; m.muted = true; m.playsInline = true; m.setAttribute('playsinline', ''); m.autoplay = true; m.preload = 'auto'; m.poster = ''; }
  d.appendChild(m);
  var done = false;
  function end() { if (done) return; done = true; d.style.opacity = '0'; setTimeout(function () { d.remove(); }, 480); }
  d.addEventListener('click', end);
  if (rm) setTimeout(end, 1200);
  else {
    m.addEventListener('ended', function () { setTimeout(end, 350); });
    m.addEventListener('error', end);
    var p = m.play && m.play(); if (p && p.catch) p.catch(function () { end(); });
    setTimeout(end, 6000);   // never block the app
  }
  (document.body || document.documentElement).appendChild(d);
})();

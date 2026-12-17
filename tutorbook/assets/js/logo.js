/* TutorBook logo: inline/stacked lockups built from the vectorised artwork, and the brand intro animation.
   Intro: the globe spins up and draws itself, the book opens page by page, the two figures rise out of it,
   then the wordmark slides up letter by letter. Plays once per visit, can be skipped, respects reduced motion. */
(function () {
  'use strict';
  const D = window.TB_LOGO;
  const COL = { white: '#FFFFFF', sun: '#F2C14E', rose: '#F5217F' };
  const ink = (c) => c || 'currentColor';

  function markGroup({ fg, ids = false } = {}) {
    const m = D.mark, w = ink(fg);
    const p = (k, fill) => `<path ${ids ? `class="lg-${k}"` : ''} fill="${fill}" fill-rule="evenodd" d="${m[k]}"/>`;
    return `<g class="lg-mark">
      ${ids ? globe3d() : p('globe', w)}
      ${p('bookL', w)}${p('bookR', w)}
      ${p('page3', w)}${p('page2', w)}${p('page1', w)}
      ${p('yellow', COL.sun)}${p('pink', COL.rose)}
    </g>`;
  }
  function lettersGroup({ fg, ids = false } = {}) {
    return `<g class="lg-text">${D.letters.map((d, i) => `<path ${ids ? `class="lg-l" style="--i:${i}"` : ''} fill="${ink(fg)}" d="${d}"/>`).join('')}</g>`;
  }
  /* Inline lockup, same layout as the supplied wordmark. */
  function inline({ fg, cls = '', title = 'TutorBook' } = {}) {
    return `<svg class="logo-inline ${cls}" viewBox="50 30 1995 722" role="img" aria-label="${title}"><g transform="translate(1300 0)">${markGroup({ fg })}</g><g transform="translate(0 440)">${lettersGroup({ fg })}</g></svg>`;
  }
  /* Stacked lockup, same layout as the square icon. */
  function stacked({ fg, cls = '', ids = false } = {}) {
    return `<svg class="logo-stacked ${cls}" viewBox="-52 20 672 590" role="img" aria-label="TutorBook" overflow="visible">
      ${ids ? defs() : ''}
      <g class="lg-markwrap" ${ids ? 'mask="url(#lgBookMask)"' : ''}>${markGroup({ fg, ids })}</g>
      ${ids ? burst() : ''}
      <g transform="translate(-42 500) scale(.33) translate(-60 -17)" ${ids ? 'clip-path="url(#lgTextClip)"' : ''}>${lettersGroup({ fg, ids })}</g>
    </svg>`;
  }
  function mark({ fg, cls = '' } = {}) {
    return `<svg class="logo-mark ${cls}" viewBox="44 32 480 440" role="img" aria-label="TutorBook">${markGroup({ fg })}</svg>`;
  }
  function defs() {
    return `<defs>
      <clipPath id="lgTextClip" clipPathUnits="userSpaceOnUse"><rect x="0" y="-40" width="2200" height="360"/></clipPath>
      <mask id="lgBookMask" maskUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="800">
        <rect x="-100" y="-100" width="800" height="572" fill="#fff"/>
      </mask>
      <clipPath id="lgSphere"><rect class="g3-clip" x="40" y="20" width="480" height="249"/></clipPath>
      <mask id="lgKnock" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="520">
        <rect x="0" y="0" width="600" height="520" fill="#fff"/>
        <g fill="#000" stroke="#000" stroke-width="22" stroke-linejoin="round">${['page1', 'page2', 'page3', 'pink', 'yellow'].map((k) => `<path class="lk-${k}" d="${D.mark[k]}"/>`).join('')}</g>
      </mask>
    </defs>`;
  }
  /* A real 3D wireframe globe in the logo's line weight. It keeps turning after the intro. */
  const G = { cx: 270, cy: 236, r: 184 };
  function globe3d() {
    return `<g class="lg-globe3d" clip-path="url(#lgSphere)"><g class="g3-mask" mask="url(#lgKnock)">
      <path class="g3-back" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="6" stroke-linecap="round"/>
      <path class="g3-front" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
      <circle class="g3-ring" cx="${G.cx}" cy="${G.cy}" r="${G.r}" fill="none" stroke="#fff" stroke-width="15" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="100" transform="rotate(-200 ${G.cx} ${G.cy})"/>
    </g></g>`;
  }
  function globePaths(theta) {
    const { cx, cy, r } = G, tilt = 0.2, front = [], back = [];
    const f = (n) => n.toFixed(1);
    for (let k = 0; k < 8; k++) {
      const lam = theta + k * Math.PI / 4;
      const sl = Math.sin(lam), cl = Math.cos(lam);
      let d = '';
      for (let i = 0; i <= 24; i++) {
        const phi = -Math.PI / 2 + Math.PI * i / 24;
        const x = cx + r * Math.cos(phi) * sl, y = cy - r * Math.sin(phi) * Math.cos(tilt) + r * Math.cos(phi) * cl * Math.sin(tilt);
        d += (i ? 'L' : 'M') + f(x) + ' ' + f(y);
      }
      (cl > 0 ? front : back).push(d);
    }
    [0.17, 0.61].forEach((phi) => {
      let d = '';
      for (let i = 0; i <= 30; i++) {
        const lam = -Math.PI / 2 + Math.PI * i / 30;
        const x = cx + r * Math.cos(phi) * Math.sin(lam), y = cy - r * Math.sin(phi) * Math.cos(tilt) + r * Math.cos(phi) * Math.cos(lam) * Math.sin(tilt);
        d += (i ? 'L' : 'M') + f(x) + ' ' + f(y);
      }
      front.push(d);
    });
    return { front: front.join(''), back: back.join('') };
  }
  function spinGlobe(svg, { fast = true } = {}) {
    const fr = svg.querySelector('.g3-front'), bk = svg.querySelector('.g3-back');
    if (!fr) return () => {};
    let theta = 0.35, last = performance.now(), t0 = last, raf = 0, alive = true;
    const step = (now) => {
      if (!alive || !svg.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const el = (now - t0) / 1000;
      const speed = fast ? 0.32 + 7 * Math.exp(-el * 1.6) : 0.32;
      theta += speed * dt;
      const p = globePaths(theta); fr.setAttribute('d', p.front); bk.setAttribute('d', p.back);
      raf = requestAnimationFrame(step);
    };
    const p = globePaths(theta); fr.setAttribute('d', p.front); bk.setAttribute('d', p.back);
    if (!RM.matches) raf = requestAnimationFrame(step);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }
  function burst() {
    return `<g class="lg-burst" stroke="${COL.sun}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M248 150l-10-26"/><path d="M270 160l14-24"/><path d="M226 162l-24-12"/></g>`;
  }

  /* ---------- The intro ---------- */
  const RMq = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = { get matches() { return RMq.matches || document.documentElement.classList.contains('a11y-still'); } };
  function play(host, { onDone, loop = false, keep = false, speed = 1 } = {}) {
    host.innerHTML = `<div class="lg-stage">${stacked({ fg: '#fff', ids: true })}</div>`;
    const svg = host.querySelector('svg');
    const q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
    const E = { out: 'cubic-bezier(.16,1,.3,1)', back: 'cubic-bezier(.34,1.56,.64,1)', io: 'cubic-bezier(.65,0,.35,1)' };
    const anims = [];
    const A = (el, kf, o) => {
      if (!el) return;
      o = { ...o, duration: (o.duration || 0) * speed, delay: (o.delay || 0) * speed };
      const a = el.animate(kf, { fill: 'both', ...o }); anims.push(a);
      const k = [...el.classList].find((c) => c.startsWith('lg-'));
      const twin = k && svg.querySelector('.lk-' + k.slice(3));
      if (twin) { twin.style.transformOrigin = el.style.transformOrigin; twin.style.transformBox = 'view-box'; anims.push(twin.animate(kf.map((f) => { const g = { ...f }; delete g.opacity; return g; }), { fill: 'both', ...o })); }
      return a;
    };
    const px = (el, x, y) => { el.style.transformOrigin = `${x}px ${y}px`; el.style.transformBox = 'view-box'; };

    if (RM.matches) { spinGlobe(svg, { fast: false }); setTimeout(() => onDone && onDone(), 600); return { skip() {}, stop() {}, anims }; }

    // 1. Globe: the outline draws round, the 3D wireframe spins up fast and settles into a slow turn
    const stopSpin = spinGlobe(svg, { fast: true });
    const ring = q('.g3-ring');
    A(ring, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 1100, delay: 150, easing: E.out });
    A(q('.g3-front'), [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 250, easing: 'linear' });
    A(q('.g3-back'), [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 250, easing: 'linear' });
    const gl = q('.lg-globe3d'); px(gl, 270, 236);
    A(gl, [{ transform: 'scale(.82)' }, { transform: 'scale(1)' }], { duration: 1300, delay: 150, easing: E.out });
    // The full sphere is visible at first; as the book opens, its lower half tucks away behind it.
    const clip = q('.g3-clip'); px(clip, 270, 20);
    A(clip, [{ transform: 'scaleY(1.75)' }, { transform: 'scaleY(1.75)', offset: .35 }, { transform: 'scaleY(1)' }], { duration: 1500, delay: 400, easing: E.io });

    // 2. Book base slides open from the spine
    ['.lg-bookL', '.lg-bookR'].forEach((s, i) => { const el = q(s); px(el, 272, 466); A(el, [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 700, delay: 900 + i * 60, easing: E.out }); });

    // 3. Pages flip open one after another, pivoting on the spine
    ['.lg-page3', '.lg-page2', '.lg-page1'].forEach((s, i) => {
      const el = q(s); px(el, 284, 464);
      A(el, [{ transform: 'rotate(-118deg) scaleX(.15)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'rotate(4deg) scaleX(1.02)', offset: .8 }, { transform: 'rotate(0) scaleX(1)', opacity: 1 }], { duration: 760, delay: 1150 + i * 170, easing: E.out });
    });

    // 4. The two figures rise out of the book, the pink one cheers
    const y = q('.lg-yellow'), p = q('.lg-pink');
    px(y, 150, 470); px(p, 240, 470);
    A(y, [{ transform: 'translateY(300px) rotate(-8deg)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translateY(-10px) rotate(2deg)', offset: .75 }, { transform: 'translateY(0) rotate(0)' }], { duration: 900, delay: 1650, easing: E.out });
    A(p, [{ transform: 'translateY(320px) rotate(6deg)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translateY(-16px) rotate(-3deg)', offset: .7 }, { transform: 'translateY(0) rotate(0)' }], { duration: 950, delay: 1800, easing: E.out });
    const b = q('.lg-burst');
    qa('.lg-burst path').forEach((l) => { const len = 30; l.style.strokeDasharray = len; });
    A(b, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.1)', offset: .5 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 700, delay: 2450, easing: E.out });
    px(b, 248, 165);

    // 5. Wordmark rises letter by letter
    qa('.lg-l').forEach((l, i) => A(l, [{ transform: 'translateY(330px)' }, { transform: 'translateY(0)' }], { duration: 760, delay: 2150 + i * 55, easing: E.out }));

    // 6. A gentle settle of the whole lockup
    const stage = host.querySelector('.lg-stage');
    A(stage, [{ transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 3200, easing: E.out });

    let finished = false;
    const total = 3300 * speed;
    const t = setTimeout(() => finish(), total);
    function finish() {
      if (finished) return; finished = true; clearTimeout(t);
      if (loop) return;
      onDone && onDone();
    }
    return {
      anims,
      skip() { anims.forEach((a) => { try { a.finish(); } catch (e) {} }); finish(); },
      stop() { stopSpin(); },
      replay() { finished = true; clearTimeout(t); return play(host, { onDone, loop, keep, speed }); },
    };
  }

  /* Full-screen intro once per visit, then wipes away to reveal the site; the header logo takes over. */
  function intro({ force = false } = {}) {
    return new Promise((resolve) => {
      let seen = false;
      try { seen = sessionStorage.getItem('tb.intro') === '1'; } catch (e) {}
      // Only on the home page: someone arriving on a deep link (a search result, a shared booking link) goes straight to the content.
      const home = /^#?\/?$/.test(location.hash);
      if ((seen && !force) || RM.matches || (!home && !force)) { resolve(); return; }
      try { sessionStorage.setItem('tb.intro', '1'); } catch (e) {}
      const el = document.createElement('div');
      el.className = 'intro';
      el.innerHTML = `<div class="intro-host"></div><button class="intro-skip" type="button">Skip intro</button><p class="intro-line">English, Maths and Science<br>KS2 to A-level</p>`;
      document.body.appendChild(el);
      document.documentElement.classList.add('intro-on');
      const ctl = play(el.querySelector('.intro-host'), { onDone: leave, speed: 0.72 });
      el.querySelector('.intro-skip').addEventListener('click', () => ctl.skip());
      // Any tap, key, wheel or swipe skips straight to the site.
      const skipAny = () => ctl.skip();
      const evs = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
      evs.forEach((ev) => addEventListener(ev, skipAny, { passive: true, once: true }));
      let gone = false;
      function leave() {
        if (gone) return; gone = true;
        ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => removeEventListener(ev, skipAny));
        el.classList.add('intro-leave');
        document.documentElement.classList.remove('intro-on');
        document.documentElement.classList.add('intro-done');
        setTimeout(() => { el.remove(); resolve(); }, 700);
      }
    });
  }

  window.TBLogo = { inline, stacked, mark, play, intro, spinGlobe, globePaths };
})();

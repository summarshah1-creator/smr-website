/* Nasons · drawn dish illustrations for recipes without a photo that is clearly that dish (owner rule: no loosely related photos).
   NFDish.svg(kind, opts) → SVG string, 4:3 (400×300), fills its box like the photos. Kinds: curry, rice, kebab, wrap, flatbread, bowl, sandwich, box, dates, platter. */
(function (root) {
  'use strict';
  const rnd = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const BG = (a, b) => `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <radialGradient id="sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#0b3f1c" opacity=".07"/></pattern></defs>
    <rect width="400" height="300" fill="url(#bg)"/><rect width="400" height="300" fill="url(#dots)"/>`;
  const plate = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy + 14}" rx="${rx + 14}" ry="${ry + 10}" fill="url(#sh)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="#e4dccb" stroke-width="2"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * .78}" ry="${ry * .76}" fill="#faf7f0" stroke="#efe8da"/>`;
  const herbs = (r, cx, cy, w, h, n) => { let s = ''; for (let i = 0; i < (n || 9); i++) { const x = cx + (r() - .5) * w, y = cy + (r() - .5) * h, a = r() * 180;
    s += `<path d="M${x} ${y}c3-5 9-6 12-2-4 3-9 4-12 2z" fill="${r() > .5 ? '#2f8a3a' : '#4fa64a'}" transform="rotate(${a} ${x} ${y})"/>`; } return s; };
  const chunks = (r, cx, cy, w, h, n, col) => { let s = ''; for (let i = 0; i < n; i++) { const x = cx + (r() - .5) * w, y = cy + (r() - .5) * h, rw = 13 + r() * 9, rh = 9 + r() * 6;
    s += `<ellipse cx="${x}" cy="${y}" rx="${rw}" ry="${rh}" fill="${col[0]}" transform="rotate(${r() * 60 - 30} ${x} ${y})"/><ellipse cx="${x - 3}" cy="${y - 3}" rx="${rw * .55}" ry="${rh * .4}" fill="${col[1]}" opacity=".7"/>`; } return s; };
  const K = {
    curry(o, r) { const sauce = o.sauce || '#b8461d', hi = o.hi || '#d8692e';
      return plate(200, 170, 150, 72) + `<ellipse cx="200" cy="172" rx="112" ry="52" fill="#3a3a3a"/><ellipse cx="200" cy="166" rx="106" ry="47" fill="${sauce}"/>
        <path d="M120 160c30-14 70 10 120-6s40 8 40 8" stroke="${hi}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>
        <path d="M86 168c-14-2-24 2-30 8M314 168c14-2 24 2 30 8" stroke="#3a3a3a" stroke-width="9" stroke-linecap="round" fill="none"/>` +
        chunks(r, 200, 166, 150, 52, 7, o.meat || ['#e7a25c', '#f6c98b']) + (o.peppers ? chunks(r, 200, 166, 150, 50, 5, ['#2f8a3a', '#66b85b']) : '') + herbs(r, 200, 160, 150, 50, 10) +
        `<path d="M196 138l6-14 5 14" stroke="#2f8a3a" stroke-width="3" fill="#43a047"/>`; },
    rice(o, r) { let g = ''; for (let i = 0; i < 160; i++) { const x = 200 + (r() - .5) * 230, y = 160 + (r() - .5) * 80; if (((x - 200) / 118) ** 2 + ((y - 160) / 44) ** 2 > 1) continue;
        g += `<rect x="${x}" y="${y}" width="7" height="2.4" rx="1.2" fill="${r() > .78 ? (o.spice || '#f2b134') : '#fffaf0'}" transform="rotate(${r() * 180} ${x} ${y})"/>`; }
      return plate(200, 170, 158, 74) + `<ellipse cx="200" cy="162" rx="122" ry="50" fill="#f3e6c9"/><path d="M82 160c20-44 216-44 236 0" fill="#f6ecd6"/>` + g + chunks(r, 200, 150, 140, 40, o.n || 4, o.meat || ['#c9732f', '#e9a45a']) + herbs(r, 200, 150, 160, 50, 8) +
        (o.nuts ? '<g fill="#d9b77a">' + [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${150 + i * 25}" cy="${140 + (i % 2) * 14}" rx="6" ry="3.5"/>`).join('') + '</g>' : ''); },
    kebab(o, r) { let s = plate(200, 172, 160, 70); const n = o.round ? 0 : 4;
      for (let i = 0; i < n; i++) { const y = 140 + i * 18, x0 = 90 + i * 6; s += `<line x1="${x0 - 22}" y1="${y + 4}" x2="${x0 + 240}" y2="${y - 10}" stroke="#b9a07a" stroke-width="3"/><rect x="${x0}" y="${y - 12}" width="190" height="20" rx="10" fill="${o.meat || '#8a4a26'}" transform="rotate(-3 ${x0} ${y})"/>
        <path d="M${x0 + 20} ${y - 6}h150" stroke="#5e2f16" stroke-width="2" stroke-dasharray="6 10" opacity=".7" transform="rotate(-3 ${x0} ${y})"/>`; }
      if (o.round) for (let i = 0; i < 5; i++) { const x = 120 + i * 40, y = 160 + (i % 2) * 18; s += `<ellipse cx="${x}" cy="${y}" rx="24" ry="16" fill="${o.meat || '#8a4a26'}"/><ellipse cx="${x - 6}" cy="${y - 5}" rx="11" ry="5" fill="#b5703c" opacity=".7"/>`; }
      return s + `<circle cx="300" cy="200" r="13" fill="#f4e36b"/><path d="M290 200h20" stroke="#e0c23e"/>` + `<g fill="#e9e3f3"><ellipse cx="110" cy="205" rx="18" ry="6"/><ellipse cx="128" cy="210" rx="14" ry="5"/></g>` + herbs(r, 200, 205, 120, 20, 7); },
    wrap(o, r) { return plate(200, 178, 150, 66) + `<g transform="rotate(-14 200 160)"><rect x="96" y="128" width="210" height="64" rx="32" fill="#f1d9a6"/><path d="M100 160h200" stroke="#e2bf7f" stroke-width="2"/>
        <ellipse cx="304" cy="160" rx="26" ry="32" fill="#f6e3b8"/>` + chunks(r, 300, 160, 24, 40, 3, o.meat || ['#c7652a', '#e99a52']) + `<path d="M286 140q14 6 0 14M290 168q12 6-2 12" stroke="#3f9a3c" stroke-width="5" fill="none"/>
        <path d="M150 128l-30 64h80l-20-64z" fill="#fff" opacity=".85"/></g>` + herbs(r, 150, 215, 80, 16, 5); },
    flatbread(o, r) { let s = plate(200, 170, 160, 74) + `<ellipse cx="200" cy="164" rx="134" ry="56" fill="#e7b96a"/><ellipse cx="200" cy="162" rx="120" ry="48" fill="${o.top || '#c4522a'}"/>`;
      for (let i = 0; i < 12; i++) { const x = 200 + (r() - .5) * 200, y = 162 + (r() - .5) * 70; s += `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="${o.meat || '#7a3a1c'}"/>`; }
      if (o.cheese) for (let i = 0; i < 10; i++) { const x = 200 + (r() - .5) * 200, y = 162 + (r() - .5) * 64; s += `<ellipse cx="${x}" cy="${y}" rx="14" ry="7" fill="#fbe7a1" opacity=".9"/>`; }
      return s + herbs(r, 200, 160, 200, 60, 12) + `<path d="M200 162L334 162" stroke="#a5682a" stroke-width="2" opacity=".4"/><path d="M200 162L130 120" stroke="#a5682a" stroke-width="2" opacity=".4"/>`; },
    bowl(o, r) { return `<ellipse cx="200" cy="232" rx="140" ry="22" fill="url(#sh)"/><path d="M70 140h260c0 60-50 96-130 96S70 200 70 140z" fill="#fff" stroke="#e4dccb" stroke-width="2"/>
        <ellipse cx="200" cy="140" rx="130" ry="30" fill="${o.base || '#7fb24f'}"/>` + chunks(r, 160, 136, 80, 20, 4, o.meat || ['#cf7a35', '#eeac66']) +
        `<g fill="#e8463a">` + [0, 1, 2].map((i) => `<circle cx="${245 + i * 18}" cy="${130 + (i % 2) * 10}" r="8"/>`).join('') + `</g><g fill="#fffbea"><ellipse cx="230" cy="148" rx="20" ry="8"/></g>` + herbs(r, 200, 134, 200, 30, 10) +
        (o.dates ? '<g fill="#6b3416">' + [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${150 + i * 26}" cy="${132 + (i % 2) * 8}" rx="13" ry="8"/>`).join('') + '</g>' : ''); },
    sandwich(o, r) { return plate(200, 180, 150, 62) + `<rect x="108" y="152" width="184" height="28" rx="10" fill="#d9a65a"/><rect x="108" y="152" width="184" height="8" fill="#f1d9a6"/><rect x="104" y="140" width="192" height="16" rx="6" fill="${o.meat || '#8a3e1f'}"/>
        <path d="M104 136c20-8 40 8 60 0s40 8 60 0 40 8 72 0" stroke="#4fa64a" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="106" y="112" width="188" height="24" rx="12" fill="#d9a65a"/>
        <g fill="#f5deb0">` + [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${130 + i * 28}" cy="${118}" rx="4" ry="2"/>`).join('') + `</g>` + herbs(r, 270, 210, 40, 14, 4); },
    box(o, r) { return `<ellipse cx="200" cy="236" rx="150" ry="20" fill="url(#sh)"/><path d="M80 120h240l-16 110H96z" fill="#fff" stroke="#e4dccb" stroke-width="2"/><path d="M80 120h240v14H80z" fill="#0b3f1c"/>
        <g>` + [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${120 + i * 9}" y="${70 + (i % 3) * 8}" width="8" height="64" rx="2" fill="#f2c14e" transform="rotate(${-10 + i * 3} ${124 + i * 9} 134)"/>`).join('') + `</g>` +
        chunks(r, 250, 112, 70, 20, 4, ['#d48a3c', '#f0bb6e']) + `<circle cx="122" cy="214" r="8" fill="#e8463a" opacity=".85"/><text x="200" y="192" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="18" fill="#0b3f1c" opacity=".55">NASONS</text>`; },
    platter(o, r) { let s = plate(200, 172, 168, 76); s += chunks(r, 150, 160, 90, 50, 5, o.meat || ['#b84d22', '#e07c43']);
      s += `<ellipse cx="270" cy="150" rx="36" ry="20" fill="#fff" stroke="#e4dccb"/><ellipse cx="270" cy="148" rx="30" ry="15" fill="${o.dip || '#f3f1e7'}"/>` + herbs(r, 270, 146, 40, 14, 4);
      return s + `<g fill="#f4e36b"><path d="M250 195a14 14 0 0 1 28 0z"/></g><g fill="#e8463a"><circle cx="300" cy="190" r="7"/><circle cx="314" cy="196" r="6"/></g>` + herbs(r, 200, 205, 200, 20, 8); }
  };
  function svg(kind, o) { o = o || {}; const f = K[kind] || K.platter; const r = rnd(hash(o.seed || kind) % 233280);
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">` + BG(o.bg1 || '#f6f1e6', o.bg2 || '#e9f1e7') + f(o, r) + '</svg>'; }
  root.NFDish = { svg, kinds: Object.keys(K) };
})(typeof window !== 'undefined' ? window : globalThis);

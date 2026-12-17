/* Drawn illustrations (for products without a cut-out photo), cut diagrams and the collect code. */
(function () {
  const W = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;
  const sh = '<ellipse cx="100" cy="122" rx="70" ry="9" fill="#000" opacity=".07"/>';
  const meat = (c) => ({ base: c || '#C9564A', dark: shade(c || '#C9564A', -.22), fat: '#F6E7DA', light: shade(c || '#C9564A', .2) });
  function shade(hex, p) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p)));
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  const ILL = {
    whole(c) { const m = meat(c || '#EFC0A8'); return W('0 0 200 140', sh + `<g><path d="M58 92c-14-6-18-20-10-28 6-6 16-4 20 2" fill="${m.base}" stroke="${m.dark}" stroke-width="1.5"/><path d="M142 92c14-6 18-20 10-28-6-6-16-4-20 2" fill="${m.base}" stroke="${m.dark}" stroke-width="1.5"/>` +
      `<path d="M50 84c0-28 22-46 50-46s50 18 50 46c0 22-22 34-50 34s-50-12-50-34z" fill="${m.base}"/><path d="M66 70c8-16 22-22 34-22" stroke="${m.light}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>` +
      `<path d="M74 110c-8 4-14 10-12 16M126 110c8 4 14 10 12 16" stroke="${m.dark}" stroke-width="2" fill="none" opacity=".5"/>` +
      `<g><path d="M70 104c-14 8-26 10-30 4-3-6 6-12 18-14" fill="${m.base}" stroke="${m.dark}" stroke-width="1.5"/><circle cx="38" cy="108" r="5" fill="#F4EBDF" stroke="#DCCBB6" stroke-width="2"/>` +
      `<path d="M130 104c14 8 26 10 30 4 3-6-6-12-18-14" fill="${m.base}" stroke="${m.dark}" stroke-width="1.5"/><circle cx="162" cy="108" r="5" fill="#F4EBDF" stroke="#DCCBB6" stroke-width="2"/></g>` +
      `<g fill="${m.dark}" opacity=".25"><circle cx="88" cy="80" r="1.4"/><circle cx="110" cy="74" r="1.4"/><circle cx="120" cy="92" r="1.4"/><circle cx="96" cy="98" r="1.4"/><circle cx="78" cy="92" r="1.4"/></g></g>`); },
    mince(c) { const m = meat(c); let s = sh + `<path d="M34 98c0-30 30-52 66-52s66 22 66 52c0 12-30 20-66 20s-66-8-66-20z" fill="${m.base}"/>`;
      for (let i = 0; i < 70; i++) { const a = (i * 137.5) % 360, r = 8 + (i * 7) % 56, x = 100 + Math.cos(a) * r, y = 88 + Math.sin(a) * r * .38;
        s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q4 -3 8 0" stroke="${i % 3 ? m.dark : m.fat}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; }
      return W('0 0 200 140', s); },
    cubes(c) { const m = meat(c); let s = sh; const pos = [[58, 82], [96, 70], [132, 84], [76, 100], [116, 102], [150, 104], [44, 104]];
      pos.forEach(([x, y], i) => { s += `<g transform="translate(${x} ${y}) rotate(${(i * 23) % 40 - 20})"><rect x="-17" y="-15" width="34" height="30" rx="7" fill="${m.base}"/><path d="M-17 -6h34" stroke="${m.fat}" stroke-width="4" opacity=".8"/><rect x="-17" y="-15" width="34" height="9" rx="5" fill="${m.light}" opacity=".5"/></g>`; });
      return W('0 0 200 140', s); },
    curry(c) { const m = meat(c || '#B9473F'); let s = sh; const pos = [[60, 84], [100, 74], [138, 86], [82, 104], [122, 106]];
      pos.forEach(([x, y], i) => { s += `<g transform="translate(${x} ${y}) rotate(${(i * 31) % 50 - 25})"><path d="M-22 -10q22-14 44 0v18q-22 12-44 0z" fill="${m.base}"/><circle cx="${i % 2 ? 10 : -8}" cy="0" r="6" fill="#F3E9DC" stroke="#E0CDB8" stroke-width="2"/><path d="M-20 -6q20-10 40 0" stroke="${m.fat}" stroke-width="3" fill="none" opacity=".7"/></g>`; });
      return W('0 0 200 140', s); },
    chops() { const m = meat('#C65347'); let s = sh;
      [[70, 80, -18], [104, 76, 0], [138, 82, 18]].forEach(([x, y, r]) => { s += `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-4" y="-46" width="8" height="34" rx="4" fill="#F2E8DA" stroke="#DCCBB6" stroke-width="2"/><path d="M-24 -12c0-14 48-14 48 0v22c0 16-48 16-48 0z" fill="${m.fat}"/><path d="M-19 -8c0-10 38-10 38 0v16c0 12-38 12-38 0z" fill="${m.base}"/><ellipse cx="-4" cy="2" rx="9" ry="7" fill="${m.light}" opacity=".55"/></g>`; });
      return W('0 0 200 140', s); },
    leg() { const m = meat('#C25A4C'); return W('0 0 200 140', sh + `<path d="M40 80c0-26 40-44 82-36 18 4 26 14 30 24l20 4c8 2 8 14 0 16l-22 4c-6 14-22 24-48 24-38 0-62-14-62-36z" fill="${m.fat}"/><path d="M48 82c0-20 34-34 70-28 26 4 32 30 6 46-12 8-26 10-40 10-24 0-36-12-36-28z" fill="${m.base}"/><path d="M60 78c16-12 40-14 58-8" stroke="${m.light}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/><circle cx="176" cy="86" r="8" fill="#F2E8DA" stroke="#DCCBB6" stroke-width="2"/>`); },
    shin() { const m = meat('#A84236'); return W('0 0 200 140', sh + `<g transform="translate(100 84)"><circle r="50" fill="${m.fat}"/><circle r="44" fill="${m.base}"/><path d="M-30 -20q20 10 8 30M20 -32q-6 22 18 26M-8 26q14-14 30 6" stroke="${m.dark}" stroke-width="3" fill="none" opacity=".5"/><circle r="15" fill="#F2E8DA" stroke="#DCCBB6" stroke-width="3"/><circle r="8" fill="#D9A45A"/></g>`); },
    steak() { const m = meat('#B4463A'); return W('0 0 200 140', sh + `<path d="M36 84c-4-26 26-46 62-44 40 2 70 16 66 44-4 24-38 34-70 32-34-2-54-12-58-32z" fill="${m.fat}"/><path d="M46 84c-2-20 22-34 52-32 32 2 56 12 52 32-2 18-30 26-56 24-28-2-46-8-48-24z" fill="${m.base}"/><path d="M70 70q20 16 10 34M110 62q-10 20 14 36" stroke="${m.fat}" stroke-width="4" fill="none" opacity=".85"/><ellipse cx="116" cy="80" rx="13" ry="9" fill="${m.fat}" opacity=".9"/>`); },
    thigh() { const m = meat('#EBA894'); return W('0 0 200 140', sh + [[64, 84, -12], [110, 78, 8], [146, 92, -4]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-30 -6c4-20 52-22 60-4 6 14-6 28-30 28s-34-10-30-24z" fill="${m.base}"/><path d="M-22 -4c8-10 32-12 44-2" stroke="${m.light}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`).join('')); },
    drum(c) { const m = meat(c || '#EDB59E'); return W('0 0 200 140', sh + [[70, 84, -30], [108, 80, -10], [142, 86, 14]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-4" y="-46" width="8" height="26" rx="4" fill="#F4EBDF" stroke="#DCCBB6" stroke-width="2"/><circle cx="0" cy="-48" r="7" fill="#F4EBDF" stroke="#DCCBB6" stroke-width="2"/><path d="M-6 -22c-16 6-22 30-16 44 6 14 38 14 44 0 6-14 0-38-16-44z" fill="${m.base}"/><path d="M-12 -2c4-8 12-10 18-6" stroke="${m.light}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`).join('')); },
    trotters() { return W('0 0 200 140', sh + [[72, 80, -14], [104, 76, 2], [136, 82, 16]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-11" y="-40" width="22" height="58" rx="10" fill="#E9CDB5"/><path d="M-11 16l-4 18h12l3-10 3 10h12l-4-18z" fill="#8A6A55"/><path d="M-6 -30v40" stroke="#D3B095" stroke-width="3"/></g>`).join('')); },
    spice(c, t) { return W('0 0 200 140', sh + `<path d="M62 30h76l6 86c0 6-4 8-8 8H64c-4 0-8-2-8-8z" fill="${c}"/><rect x="62" y="22" width="76" height="14" rx="3" fill="${shade(c, -.25)}"/><rect x="70" y="52" width="60" height="46" rx="8" fill="#F2EDE3"/><text x="100" y="74" text-anchor="middle" font-family="BS,Arial Narrow,sans-serif" font-weight="900" font-size="15" fill="${shade(c, -.2)}">${t}</text><text x="100" y="90" text-anchor="middle" font-family="Mono,monospace" font-size="8" letter-spacing="1.5" fill="#6B665C">MASALA</text><circle cx="86" cy="110" r="3" fill="#F2EDE3" opacity=".6"/><circle cx="100" cy="112" r="3" fill="#F2EDE3" opacity=".6"/><circle cx="114" cy="110" r="3" fill="#F2EDE3" opacity=".6"/>`); },
    jar(c, t) { return W('0 0 200 140', sh + `<rect x="66" y="26" width="68" height="16" rx="4" fill="#0B3F1C"/><path d="M64 44h72v68c0 8-6 12-12 12H76c-6 0-12-4-12-12z" fill="${c}"/><rect x="70" y="62" width="60" height="38" rx="6" fill="#fff"/><text x="100" y="86" text-anchor="middle" font-family="BS,Arial Narrow,sans-serif" font-weight="900" font-size="17" fill="#0B3F1C">${t}</text>`); },
    tub() { return W('0 0 200 140', sh + `<path d="M52 44h96l-8 70c-1 6-6 10-12 10H72c-6 0-11-4-12-10z" fill="#fff" stroke="#D9D1C1" stroke-width="3"/><rect x="48" y="34" width="104" height="14" rx="5" fill="#3D7FC1"/><rect x="66" y="64" width="68" height="30" rx="6" fill="#E8F0F8"/><text x="100" y="84" text-anchor="middle" font-family="BS,Arial Narrow,sans-serif" font-weight="900" font-size="15" fill="#2A5F97">YOGHURT</text>`); },
    onion() { let s = sh; [[74, 84], [118, 80], [98, 100]].forEach(([x, y]) => { s += `<g transform="translate(${x} ${y})"><path d="M0 -34c4 8 26 18 26 36 0 16-12 24-26 24s-26-8-26-24c0-18 22-28 26-36z" fill="#B8692E"/><path d="M0 -30c2 10 14 20 14 32 0 14-6 22-14 22" stroke="#8E4C1C" stroke-width="2" fill="none"/><path d="M0 -34v-8" stroke="#6E8A3A" stroke-width="3" stroke-linecap="round"/></g>`; });
      s += `<path d="M44 70l112 0M50 92h100M56 112h88M70 60v62M100 56v66M130 60v62" stroke="#C9A47A" stroke-width="1.5" opacity=".5"/>`; return W('0 0 200 140', s); },
    naan() { return W('0 0 200 140', sh + [[86, 86, -14], [112, 78, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-48 0c0-24 30-40 58-34 26 6 42 22 38 40-4 18-32 28-56 26-26-2-40-14-40-32z" fill="#E9C38A"/>${[[-20, -8], [4, -16], [18, 6], [-8, 10], [-30, 6]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="7" ry="4" fill="#B97A3A" opacity=".7"/>`).join('')}</g>`).join('')); },
    dates() { let s = sh + `<ellipse cx="100" cy="100" rx="66" ry="20" fill="#E8E1D3"/>`; [[70, 92, -20], [96, 86, 10], [124, 92, -6], [84, 104, 30], [112, 106, -24]].forEach(([x, y, r]) => { s += `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="18" ry="10" fill="#5E2A18"/><path d="M-12 -3q12 -6 24 0" stroke="#8B4A2A" stroke-width="2.5" fill="none"/></g>`; }); return W('0 0 200 140', s); }
  };

  /* Cut diagrams: little chicken / meat drawings with dashed cut lines (animate in). */
  const bird = '<path d="M14 30c-6-2-9-8-7-13 2-6 9-9 18-9h14c8 0 14 3 16 9 2 6-1 11-7 13z" fill="#F3C9B5" stroke="#C99A82" stroke-width="1.4"/><path d="M12 30c-3 3-6 3-7 1M52 30c3 3 6 3 7 1" stroke="#C99A82" stroke-width="2.2" stroke-linecap="round"/>';
  const L = (d) => `<path class="cutl" d="${d}" pathLength="1" stroke="#D23A1E" stroke-width="1.6" stroke-dasharray="1" fill="none" stroke-linecap="round"/>`;
  const CUTD = {
    whole: bird,
    four: bird + L('M32 6v26') + L('M7 19h50'),
    eight: bird + L('M32 6v26') + L('M7 19h50') + L('M17 9l30 20') + L('M47 9l-30 20'),
    curry: bird + L('M22 7v24') + L('M32 6v26') + L('M42 7v24') + L('M7 15h50') + L('M8 24h48'),
    butter: '<path d="M6 24c0-8 10-14 26-14s26 6 26 14c0 5-12 8-26 8s-26-3-26-8z" fill="#F3C9B5" stroke="#C99A82" stroke-width="1.4"/>' + L('M32 10v22'),
    boneless: '<path d="M10 22c0-8 10-12 22-12 14 0 22 4 22 12 0 6-10 9-22 9s-22-3-22-9z" fill="#F6D2C2" stroke="#C99A82" stroke-width="1.4"/><path d="M18 20q14-6 28 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>',
    fillet: '<path d="M8 22c2-10 16-12 30-10 12 2 20 6 18 12-2 6-16 8-28 7-14-1-22-3-20-9z" fill="#F6D2C2" stroke="#C99A82" stroke-width="1.4"/>',
    strips: [0, 1, 2, 3].map(i => `<rect x="${10 + i * 12}" y="${8 + (i % 2) * 3}" width="8" height="22" rx="4" fill="#F6D2C2" stroke="#C99A82" stroke-width="1.2"/>`).join(''),
    diced: [[12, 8], [26, 8], [40, 8], [19, 20], [33, 20], [47, 20]].map(([x, y]) => `<rect x="${x}" y="${y}" width="11" height="10" rx="2.5" fill="#E7A08E" stroke="#B9705F" stroke-width="1.2"/>`).join(''),
    mince: '<ellipse cx="32" cy="22" rx="22" ry="10" fill="#D97B6C"/>' + [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${16 + i * 5} ${18 + (i % 3) * 3}q2 -2 4 0" stroke="#A9493C" stroke-width="1.4" fill="none"/>`).join(''),
    leg: '<path d="M8 20c0-8 12-13 26-11 8 1 12 5 13 9l9 1c3 0 3 5 0 5l-10 1c-3 5-10 8-20 8-12 0-18-5-18-13z" fill="#D97B6C" stroke="#A9493C" stroke-width="1.2"/>',
    leghalf: '<path d="M8 20c0-8 12-13 26-11 8 1 12 5 13 9l9 1c3 0 3 5 0 5l-10 1c-3 5-10 8-20 8-12 0-18-5-18-13z" fill="#D97B6C" stroke="#A9493C" stroke-width="1.2"/>' + L('M30 8v24'),
    steak: '<path d="M8 20c0-8 10-12 24-12s24 4 24 12-10 11-24 11S8 28 8 20z" fill="#C9564A" stroke="#F6E7DA" stroke-width="2.4"/>',
    chops: [0, 1, 2].map(i => `<g transform="translate(${16 + i * 16} 20)"><rect x="-1.5" y="-14" width="3" height="10" fill="#F2E8DA"/><ellipse rx="7" ry="8" fill="#C9564A" stroke="#F6E7DA" stroke-width="2"/></g>`).join(''),
    rack: '<path d="M8 26h48v-6H8z" fill="#C9564A"/>' + [0, 1, 2, 3, 4].map(i => `<rect x="${11 + i * 10}" y="6" width="3" height="15" rx="1.5" fill="#F2E8DA" stroke="#DCCBB6"/>`).join(''),
    frenched: '<path d="M8 26h48v-6H8z" fill="#C9564A"/>' + [0, 1, 2, 3, 4].map(i => `<rect x="${11 + i * 10}" y="4" width="3" height="17" rx="1.5" fill="#fff" stroke="#DCCBB6"/>`).join('') + L('M8 19h48')
  };
  function cutDiagram(k) { return W('0 0 64 38', CUTD[k] || CUTD.whole); }

  /* QR-style collect code: real finder patterns, data modules seeded from the code. */
  function qr(code, size) {
    const n = 25; let seed = 0; for (const ch of code) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const g = [...Array(n)].map(() => Array(n).fill(0));
    const finder = (r, c) => { for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const y = r + i, x = c + j; if (y < 0 || x < 0 || y >= n || x >= n) continue; g[y][x] = (i >= 0 && i <= 6 && (j === 0 || j === 6) && j >= 0) || (j >= 0 && j <= 6 && (i === 0 || i === 6) && i >= 0) || (i >= 2 && i <= 4 && j >= 2 && j <= 4) ? 1 : 2; } };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g[y][x] = rnd() > .52 ? 1 : 0;
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    for (let i = 8; i < n - 8; i++) { g[6][i] = i % 2 ? 0 : 1; g[i][6] = i % 2 ? 0 : 1; }
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) g[18 + i][18 + j] = (Math.max(Math.abs(i), Math.abs(j)) !== 1) ? 1 : 0;
    let s = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (g[y][x] === 1) s += `M${x} ${y}h1v1h-1z`;
    return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" width="${size || 96}" height="${size || 96}" role="img" aria-label="Collect code ${code}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${s}" fill="#141414"/></svg>`;
  }

  window.NFI = { ILL, cutDiagram, qr, shade };
})();

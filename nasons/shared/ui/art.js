/* Nasons drawn graphics (no stock photos): empty states, offers, rewards, Eid, trade deals.
   Style: cream ground, green gradient (#0B3F1C→#2E9447) shapes and lines, warm red accent, soft shadow.
   NFArt.svg(key) → SVG markup; NFArt.fig(key, cls) → <figure class="nfart"> that drops in gently (reduced-motion safe).
   shared/photos.js hands every key listed here to NFArt, so only genuinely relevant photos stay photos. */
(function () {
  var G = '#0B3F1C', G2 = '#2E9447', R = '#D23A1E', R2 = '#F0643F', C = '#F2EDE3', P = '#FBF8F2', K = '#E3DACB', Y = '#F2B33D';
  var n = 0;
  function defs(id) {
    return '<defs><linearGradient id="g' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + G + '"/><stop offset="1" stop-color="' + G2 + '"/></linearGradient>' +
      '<linearGradient id="r' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + R2 + '"/><stop offset="1" stop-color="' + R + '"/></linearGradient>' +
      '<radialGradient id="s' + id + '" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#14201a" stop-opacity=".22"/><stop offset="1" stop-color="#14201a" stop-opacity="0"/></radialGradient></defs>';
  }
  function shadow(id, x, y, w) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + (w * .16) + '" fill="url(#s' + id + ')"/>'; }
  function dots(id) { var s = ''; for (var i = 0; i < 9; i++) s += '<circle cx="' + (20 + i * 36) + '" cy="' + (22 + (i % 3) * 7) + '" r="1.6" fill="' + G2 + '" opacity=".18"/>'; return s; }
  var A = {
    basket: function (i) {
      var weave = ''; for (var x = 104; x <= 216; x += 16) weave += '<path d="M' + x + ' 92 L' + (x + (x - 160) * .1) + ' 146" stroke="' + P + '" stroke-width="3" opacity=".55" stroke-linecap="round"/>';
      return shadow(i, 160, 156, 78) +
        '<path d="M112 86c0-34 20-52 48-52s48 18 48 52" fill="none" stroke="url(#g' + i + ')" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M86 84h148a8 8 0 0 1 7.8 9.8l-12 54A10 10 0 0 1 220 156H100a10 10 0 0 1-9.8-8.2l-12-54A8 8 0 0 1 86 84z" fill="url(#g' + i + ')"/>' + weave +
        '<path d="M92 108h136M96 128h128" stroke="' + P + '" stroke-width="3" opacity=".35"/>' +
        '<rect x="80" y="80" width="160" height="14" rx="7" fill="' + G + '"/>' +
        '<g class="nfa-b"><circle cx="232" cy="56" r="16" fill="url(#r' + i + ')"/><path d="M225 56h14M232 49v14" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>';
    },
    orders: function (i) {
      return shadow(i, 160, 158, 70) +
        '<path d="M110 36h100v118l-12.5-8-12.5 8-12.5-8-12.5 8-12.5-8-12.5 8-12.5-8-12.5 8z" fill="#fff" stroke="' + K + '" stroke-width="2"/>' +
        '<rect x="124" y="52" width="46" height="8" rx="4" fill="url(#g' + i + ')"/>' +
        '<g stroke="' + K + '" stroke-width="5" stroke-linecap="round"><path d="M124 78h56M124 94h44M124 110h52"/></g>' +
        '<g stroke="' + G2 + '" stroke-width="5" stroke-linecap="round" opacity=".5"><path d="M192 78h6M188 94h10M190 110h8"/></g>' +
        '<path d="M124 128h72" stroke="' + G + '" stroke-width="2" stroke-dasharray="4 4"/>' +
        '<g class="nfa-b"><circle cx="214" cy="132" r="22" fill="url(#g' + i + ')"/><path d="M204 132l7 7 13-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>';
    },
    rewards: function (i) {
      return shadow(i, 160, 158, 84) +
        '<rect x="88" y="78" width="144" height="74" rx="8" fill="url(#g' + i + ')"/>' +
        '<rect x="80" y="62" width="160" height="26" rx="7" fill="' + G2 + '"/>' +
        '<rect x="150" y="62" width="20" height="90" fill="url(#r' + i + ')"/>' +
        '<path d="M160 62c-10-22-38-30-42-14-3 12 22 15 42 14zM160 62c10-22 38-30 42-14 3 12-22 15-42 14z" fill="url(#r' + i + ')"/>' +
        '<g class="nfa-b" fill="' + Y + '"><path d="M244 44l4 9 10 1-7.5 7 2 10-8.5-5-8.5 5 2-10-7.5-7 10-1z"/><circle cx="72" cy="56" r="4"/><circle cx="256" cy="98" r="3"/></g>';
    },
    wings: function (i) {
      function drum(x, y, r) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><g fill="#FFF8EC" stroke="#BFA888" stroke-width="1.5"><circle cx="50" cy="-5" r="6"/><circle cx="50" cy="5" r="6"/><rect x="18" y="-4" width="32" height="8" rx="4"/></g><path d="M-26 0c0-16 14-24 30-20 10 3 20 12 22 20-2 8-12 17-22 20-16 4-30-4-30-20z" fill="url(#r' + i + ')"/><path d="M-16-8c6-6 14-7 20-5" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round" fill="none"/><g fill="#8E2412" opacity=".45"><circle cx="-6" cy="4" r="2"/><circle cx="6" cy="-6" r="1.6"/><circle cx="10" cy="8" r="1.8"/></g></g>'; }
      return shadow(i, 160, 156, 92) +
        '<ellipse cx="160" cy="132" rx="96" ry="22" fill="#fff" stroke="' + K + '" stroke-width="2"/><ellipse cx="160" cy="128" rx="80" ry="15" fill="' + P + '"/>' +
        drum(104, 120, -12) + drum(214, 118, 192) + drum(150, 100, -58) +
        '<g fill="' + G2 + '"><path d="M128 132l6-4 1 6zM182 132l7-2-2 6z"/></g>' +
        '<g class="nfa-b"><rect x="214" y="38" width="62" height="30" rx="15" fill="url(#g' + i + ')"/><text x="245" y="58" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="#fff">-20%</text></g>';
    },
    multibuy: function (i) {
      function tub(x, c) { return '<rect x="' + x + '" y="70" width="58" height="70" rx="9" fill="' + c + '"/><rect x="' + (x - 3) + '" y="64" width="64" height="14" rx="6" fill="' + G + '"/><rect x="' + (x + 9) + '" y="92" width="40" height="22" rx="4" fill="#fff" opacity=".85"/>'; }
      return shadow(i, 160, 152, 100) + tub(86, Y) + tub(132, R2) + tub(178, '#E8D24A') +
        '<g class="nfa-b"><circle cx="246" cy="56" r="24" fill="url(#r' + i + ')"/><text x="246" y="54" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="14" fill="#fff">3 for</text><text x="246" y="70" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="13" fill="#fff">£15</text></g>';
    },
    delivery: function (i) {
      return shadow(i, 160, 152, 104) +
        '<path d="M70 70h112v70H70z" fill="url(#g' + i + ')"/><path d="M182 88h40l22 26v26h-62z" fill="' + G2 + '"/><path d="M190 94h28l14 18h-42z" fill="#CFE8D6"/>' +
        '<rect x="84" y="86" width="70" height="10" rx="5" fill="#fff" opacity=".85"/><rect x="84" y="104" width="46" height="8" rx="4" fill="#fff" opacity=".5"/>' +
        '<g fill="#14201a"><circle cx="102" cy="142" r="14"/><circle cx="220" cy="142" r="14"/></g><g fill="' + K + '"><circle cx="102" cy="142" r="6"/><circle cx="220" cy="142" r="6"/></g>' +
        '<g class="nfa-b" stroke="' + R + '" stroke-width="4" stroke-linecap="round"><path d="M36 92h22M28 108h28M40 124h16"/></g>';
    },
    bundle: function (i) {
      return shadow(i, 160, 156, 96) +
        '<path d="M86 84l74-22 74 22v62l-74 16-74-16z" fill="#C9A273"/><path d="M86 84l74 18 74-18-74-22z" fill="#E0BE8E"/><path d="M160 102v60" stroke="#A9814F" stroke-width="2"/>' +
        '<path d="M120 73l74 20v18" fill="none" stroke="url(#r' + i + ')" stroke-width="8"/>' +
        '<g class="nfa-b"><rect x="104" y="112" width="44" height="26" rx="5" fill="#fff" opacity=".9"/><rect x="110" y="118" width="32" height="5" rx="2.5" fill="url(#g' + i + ')"/><rect x="110" y="127" width="20" height="5" rx="2.5" fill="' + K + '"/></g>';
    },
    first: function (i) {
      return shadow(i, 160, 156, 76) +
        '<path d="M106 58h96l28 40-28 40h-96a8 8 0 0 1-8-8V66a8 8 0 0 1 8-8z" fill="url(#g' + i + ')"/><circle cx="206" cy="98" r="8" fill="' + P + '"/>' +
        '<path d="M214 98c22 0 30 18 48 22" fill="none" stroke="' + R + '" stroke-width="3" stroke-linecap="round"/>' +
        '<text x="150" y="108" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="30" fill="#fff">10%</text>' +
        '<g class="nfa-b" fill="' + Y + '"><circle cx="86" cy="46" r="4"/><circle cx="246" cy="54" r="3"/><circle cx="96" cy="150" r="3"/></g>';
    },
    pot: function (i) {
      return shadow(i, 160, 156, 92) +
        '<ellipse cx="160" cy="84" rx="78" ry="16" fill="#E8C46A"/><g fill="#F3DFA2"><circle cx="128" cy="82" r="3"/><circle cx="150" cy="78" r="2.5"/><circle cx="176" cy="84" r="3"/><circle cx="196" cy="80" r="2.5"/><circle cx="140" cy="88" r="2.5"/></g>' +
        '<g fill="' + R2 + '"><circle cx="162" cy="80" r="6"/><circle cx="118" cy="86" r="4"/><circle cx="200" cy="88" r="5"/></g><g fill="' + G2 + '"><path d="M140 76l6-6 2 7zM186 74l7-4 0 7z"/></g>' +
        '<path d="M82 86h156l-10 54a14 14 0 0 1-14 12H106a14 14 0 0 1-14-12z" fill="url(#g' + i + ')"/><path d="M66 92h18M236 92h18" stroke="' + G + '" stroke-width="8" stroke-linecap="round"/>' +
        '<g class="nfa-b" fill="none" stroke="' + K + '" stroke-width="3" stroke-linecap="round"><path d="M136 58c-6-8 6-12 0-22M160 56c-6-8 6-12 0-22M184 58c-6-8 6-12 0-22"/></g>';
    },
    crescent: function (i) {
      var lamp = function (x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0-40v14" stroke="' + K + '" stroke-width="2"/><path d="M-12-26h24l-4 8h-16z" fill="' + G + '"/><path d="M-14-18h28l-4 34h-20z" fill="url(#g' + i + ')"/><path d="M-7-12h14l-2 22h-10z" fill="' + Y + '" class="nfa-glow"/><path d="M-10 16h20l-4 6h-12z" fill="' + G + '"/></g>'; };
      return '<circle cx="200" cy="66" r="34" fill="' + Y + '"/><circle cx="214" cy="56" r="30" fill="' + C + '"/>' +
        '<g class="nfa-b" fill="' + Y + '"><path d="M112 40l3 7 7 1-5 5 1.5 7-6.5-3.5-6.5 3.5 1.5-7-5-5 7-1z"/><circle cx="250" cy="110" r="3"/><circle cx="84" cy="78" r="2.5"/></g>' +
        lamp(120, 112, 1.1) + lamp(258, 70, .8) + shadow(i, 132, 152, 40);
    },
    masjid: function (i) {
      return shadow(i, 160, 158, 110) +
        '<path d="M120 150V96h80v54z" fill="url(#g' + i + ')"/><path d="M118 98c0-26 18-42 42-46 24 4 42 20 42 46z" fill="url(#g' + i + ')"/><path d="M160 52v-12" stroke="' + Y + '" stroke-width="3"/><circle cx="160" cy="36" r="5" fill="' + Y + '"/>' +
        '<path d="M92 150V70h14v80zM214 150V70h14v80z" fill="' + G + '"/><path d="M90 72l9-16 9 16zM212 72l9-16 9 16z" fill="' + G2 + '"/>' +
        '<path d="M148 150v-26a12 12 0 0 1 24 0v26z" fill="' + C + '"/><g fill="' + Y + '" opacity=".9"><rect x="130" y="108" width="8" height="12" rx="4"/><rect x="182" y="108" width="8" height="12" rx="4"/></g>' +
        '<g class="nfa-b"><circle cx="252" cy="52" r="18" fill="' + Y + '"/><circle cx="260" cy="46" r="16" fill="' + C + '"/><path d="M70 44l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="' + Y + '"/></g>';
    },
    stamps: function (i) {
      var st = ''; for (var k = 0; k < 8; k++) { var x = 112 + (k % 4) * 32, y = 86 + Math.floor(k / 4) * 32; st += k < 5 ? '<circle cx="' + x + '" cy="' + y + '" r="12" fill="url(#g' + i + ')"/><path d="M' + (x - 5) + ' ' + y + 'l4 4 7-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="' + x + '" cy="' + y + '" r="12" fill="none" stroke="' + K + '" stroke-width="2.5" stroke-dasharray="4 4"/>'; }
      return shadow(i, 160, 156, 92) + '<rect x="84" y="48" width="152" height="102" rx="12" fill="#fff" stroke="' + K + '" stroke-width="2"/><rect x="84" y="48" width="152" height="20" rx="10" fill="url(#r' + i + ')"/><rect x="84" y="58" width="152" height="10" fill="url(#r' + i + ')"/>' + st +
        '<g class="nfa-b"><path d="M250 40l4 9 10 1-7.5 7 2 10-8.5-5-8.5 5 2-10-7.5-7 10-1z" fill="' + Y + '"/></g>';
    },
    cases: function (i) {
      function box(x, y) { return '<rect x="' + x + '" y="' + y + '" width="54" height="34" rx="3" fill="#C9A273"/><rect x="' + x + '" y="' + y + '" width="54" height="8" fill="#B48C5C"/><rect x="' + (x + 16) + '" y="' + (y + 14) + '" width="22" height="10" rx="2" fill="#fff" opacity=".8"/>'; }
      return shadow(i, 156, 152, 110) + box(70, 112) + box(128, 112) + box(186, 112) + box(99, 78) + box(157, 78) + box(128, 44) +
        '<g class="nfa-b"><rect x="224" y="40" width="60" height="30" rx="15" fill="url(#r' + i + ')"/><text x="254" y="60" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="14" fill="#fff">FREE</text></g>';
    },
    calendar: function (i) {
      var d = ''; for (var r = 0; r < 3; r++) for (var c = 0; c < 6; c++) d += '<rect x="' + (104 + c * 19) + '" y="' + (80 + r * 18) + '" width="13" height="12" rx="3" fill="' + (r * 6 + c < 13 ? G2 : K) + '" opacity="' + (r * 6 + c < 13 ? '.8' : '1') + '"/>';
      return shadow(i, 160, 156, 80) + '<rect x="92" y="46" width="136" height="104" rx="10" fill="#fff" stroke="' + K + '" stroke-width="2"/><path d="M92 56a10 10 0 0 1 10-10h116a10 10 0 0 1 10 10v12H92z" fill="url(#g' + i + ')"/>' +
        '<path d="M118 38v16M202 38v16" stroke="' + G + '" stroke-width="6" stroke-linecap="round"/>' + d +
        '<g class="nfa-b"><circle cx="232" cy="132" r="22" fill="url(#r' + i + ')"/><text x="232" y="138" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="16" fill="#fff">£0</text></g>';
    }
  };
  var MAP = { 'empty-basket': 'basket', 'empty-orders': 'orders', rewards: 'rewards', 'offer-wings': 'wings', 'offer-multibuy': 'multibuy', 'offer-delivery': 'delivery', 'offer-bundle': 'bundle', 'offer-first': 'first', 'offer-jummah': 'pot', 'offer-ramadan': 'crescent', eid: 'masjid', 'trade-volume': 'cases', 'trade-bundle': 'calendar', 'offer-trade': 'cases', basket: 'basket', orders: 'orders' };
  function svg(key) { var f = A[MAP[key] || key]; if (!f) return ''; var i = 'nfa' + (++n); return '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true" focusable="false">' + defs(i) + dots(i) + f(i) + '</svg>'; }
  function fig(key, cls) { if (key === 'rewards' && /popph/.test(cls || '')) key = 'stamps'; if (/rwbg/.test(cls || '')) { var e = document.createElement('figure'); e.className = cls; return e; } var f = document.createElement('figure'); f.className = 'nfart' + (cls ? ' ' + cls : ''); f.innerHTML = svg(key); return f; }
  var css = '.nfart{position:relative;margin:0;overflow:hidden;background:' + C + ';display:flex;align-items:center;justify-content:center}.nfart svg{width:100%;height:100%;max-height:100%;display:block}' +
    '.nfart svg{animation:nfaIn .6s cubic-bezier(.34,1.3,.5,1) both}.nfart .nfa-b{animation:nfaBob 3.2s ease-in-out .6s infinite;transform-box:fill-box;transform-origin:center}.nfart .nfa-glow{animation:nfaGlow 2.4s ease-in-out infinite}' +
    '@keyframes nfaIn{from{opacity:0;transform:translateY(-14px) scale(.96)}to{opacity:1;transform:none}}@keyframes nfaBob{50%{transform:translateY(-4px)}}@keyframes nfaGlow{50%{opacity:.6}}' +
    '@media (prefers-reduced-motion:reduce){.nfart svg,.nfart .nfa-b,.nfart .nfa-glow{animation:none}}html.rm .nfart svg,html.rm .nfart .nfa-b,html.rm .nfart .nfa-glow,body.rm .nfart svg,body.rm .nfart .nfa-b{animation:none}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  window.NFArt = { svg: svg, fig: fig, has: function (k) { return !!(MAP[k] || A[k]); } };
})();

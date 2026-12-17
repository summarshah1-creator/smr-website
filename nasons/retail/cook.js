/* Nasons Farm Fresh · Cook with Nasons (recipes page, scaling, no-waste packs, chat cards, trade chat).
   Part 1 (NFCook.core) is pure logic with no DOM, so Node tests can load it.
   Part 2 builds the Cook page in the retail app (window.NFApp) and the chat cards.
   Part 3 answers "what can I make" in the trade chat.
   Recipe data: recipes.js (NF.COOK). Labels: cook-i18n.js (NF.COOK.I18N). */
(function (root) {
  'use strict';
  const NF = root.NF = root.NF || {};
  const C = NF.COOK;
  if (!C) return;

  /* ===================== Part 1 · core ===================== */
  const DIGITS = [[0x0660, 0x0669], [0x06F0, 0x06F9], [0x0966, 0x096F], [0x09E6, 0x09EF], [0x0A66, 0x0A6F], [0x0AE6, 0x0AEF], [0x0BE6, 0x0BEF], [0x0C66, 0x0C6F]];
  function fold(s) {
    s = String(s == null ? '' : s).toLowerCase();
    s = s.replace(/[\u0660-\u0669\u06F0-\u06F9\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0BE6-\u0BEF\u0C66-\u0C6F]/g, (ch) => {
      const c = ch.charCodeAt(0); for (const [a, b] of DIGITS) if (c >= a && c <= b) return String(c - a); return ch;
    });
    s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    // Arabic-script spelling variants (Urdu / Arabic / Persian / Pashto / Sindhi)
    s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ہھۃةۂ]/g, 'ه')
      .replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ی').replace(/ڭ/g, 'گ');
    s = s.replace(/[’'`]/g, '').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ß/g, 'ss');
    return s.replace(/[^\p{L}\p{N}\p{M}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  const words = (s) => fold(s).split(/[\s-]+/).filter(Boolean);
  function dl(a, b) {
    if (a === b) return 0;
    const al = a.length, bl = b.length; if (Math.abs(al - bl) > 3) return 9;
    let prev2 = null, prev = Array.from({ length: bl + 1 }, (_, i) => i);
    for (let i = 1; i <= al; i++) {
      const cur = [i];
      for (let j = 1; j <= bl; j++) {
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur.push(v);
      }
      prev2 = prev; prev = cur;
    }
    return prev[bl];
  }
  function sim(q, t) {
    if (q === t) return 1;
    const ql = [...q].length, tl = [...t].length;
    if (ql >= 3 && t.startsWith(q)) return ql >= 5 ? 0.92 : 0.82;
    if (tl >= 4 && q.startsWith(t) && ql - tl <= 3) return 0.8;
    const tol = ql <= 3 ? 0 : ql <= 5 ? 1 : ql <= 8 ? 2 : 3;
    if (!tol) return 0;
    const d = dl(q, t); if (d > tol) return 0;
    return Math.max(0, 1 - d / (Math.max(ql, tl) + 1) * 1.15);
  }

  /* synonyms → canonical */
  const SYN = new Map();
  Object.keys(C.SYN).forEach((k) => { SYN.set(k, k); C.SYN[k].split(/\s+/).forEach((w) => { w = fold(w); if (w) w.split(/[\s-]+/).forEach((x) => { if (!SYN.has(x)) SYN.set(x, k); }); }); });
  const canon = (w) => SYN.get(w) || w;
  const STOP = new Set(words(C.STOP));
  const LAMB = new Set(words(C.LAMB));
  const GENERIC = new Set(['chicken', 'beef', 'mince', 'rice', 'wings', 'fries', 'naan', 'egg', 'potato', 'yoghurt', 'nuggets', 'burger', 'seekh', 'kebab', 'tikka', 'steak', 'tandoori', 'fried', 'grill', 'roast',
    'cheap', 'guests', 'quick', 'iftar', 'kids', 'healthy', 'family', 'desi', 'british', 'arabic', 'peri', 'piri', 'spicy', 'mild', 'hot', 'boneless', 'breast', 'thigh', 'drumsticks', 'fillet', 'fillets', 'whole', 'bbq']);
  const TAGW = { south: 'desi pakistani indian bangladeshi asian', me: 'arabic middle eastern turkish lebanese', brit: 'british english classic western', quick: 'quick', budget: 'cheap', guests: 'guests', ramadan: 'iftar', kids: 'kids', grill: 'grill', light: 'healthy', family: 'family' };
  const WANT = { cheap: 'budget', guests: 'guests', quick: 'quick', iftar: 'ramadan', kids: 'kids', healthy: 'light', grill: 'grill' };

  const products = () => NF.PRODUCTS || [];
  const P = (id) => products().find((p) => p.id === id);
  const byId = new Map(); C.R.forEach((r) => byId.set(r.id, r));
  const get = (id) => byId.get(id) || (C.OLD[id] ? byId.get(C.OLD[id]) : null);

  /* index: [token, weight, field] */
  function indexOf(r) {
    if (r._ix) return r._ix;
    const ix = new Map();
    const put = (w, wt, f) => { w = canon(w); if (!w || STOP.has(w)) return; const o = ix.get(w); if (!o || o[0] < wt) ix.set(w, [wt, f]); };
    words(r.en + ' ' + (r.ur || '') + ' ' + (r.aka || '')).forEach((w) => put(w, 3, 'n'));
    r.tags.split(' ').forEach((t) => (TAGW[t] || t).split(' ').forEach((w) => put(w, 1.5, 't')));
    r.n.forEach(([id]) => { const p = P(id); if (p) words(p.en + ' ' + (p.tags || '')).forEach((w) => put(w, 1.2, 'i')); words(id).forEach((w) => put(w, 1.2, 'i')); });
    r.c.forEach(([nm]) => words(nm.replace(/\(.*?\)/g, '')).forEach((w) => put(w, 0.7, 'c')));
    const phr = [fold(r.en)].concat((r.aka || '').split(/\s+/).filter((a) => a.includes('-')).map((a) => fold(a.replace(/-/g, ' '))));
    r._ix = { list: [...ix].map(([w, [wt, f]]) => [w, wt, f]), phr, en: words(r.en.replace(/\(.*?\)/g, '')).map(canon) };
    return r._ix;
  }

  /* how many people: "for 6", "6 people", "biryani 12", "for six", "۶ لوگ" */
  function servesIn(q) {
    const f = fold(q);
    const m = f.match(/(?:^|\s)(?:for|x|serves?|feed(?:s|ing)?)\s+(\d{1,3})(?!\s*(?:kg|g|gram|min|mins|minutes|hr|hrs|hours|pm|am|p)\b)/) ||
      f.match(/(\d{1,3})\s*(?:people|persons?|ppl|pax|guests|log|logon|logo|bande|jon|jan|of us|portions?|plates?|lok|লোক|জন|लोग|لوگ|افراد|اشخاص|نفر|kisi|osob|persoane|kişi|kisi)/) ||
      f.match(/(?:^|\s)(\d{1,3})(?:\s|$)(?!.*\b(?:kg|g|gram)\b)/);
    if (m) { const n = +m[1]; if (n >= 1 && n <= 200) return n; }
    const ws = f.split(' ');
    for (let i = 0; i < ws.length; i++) if (C.NUMW[ws[i]] && (ws[i - 1] === 'for' || /^(people|log|guests|persons?|bande)$/.test(ws[i + 1] || ''))) return C.NUMW[ws[i]];
    return 0;
  }

  function search(q, opt) {
    opt = opt || {};
    const raw = String(q || '');
    const out = { items: [], serves: servesIn(raw), lamb: false, have: C.HAVE.test(raw), want: [], sure: false, fuzzy: false };
    let toks = words(raw).filter((w) => !/^\d+$/.test(w));
    const qs = [];
    for (const w0 of toks) {
      if (LAMB.has(w0)) { out.lamb = true; continue; }
      const w = canon(w0);
      if (STOP.has(w0) || STOP.has(w) || C.NUMW[w0] && out.serves) continue;
      if (WANT[w]) out.want.push(WANT[w]);
      qs.push(w);
    }
    out.tokens = qs;
    const tagOnly = qs.length && qs.every((w) => WANT[w] || w === 'chicken' || w === 'beef');
    const fq = ' ' + fold(raw).replace(/-/g, ' ') + ' ';
    const scored = [];
    for (const r of C.R) {
      if (opt.filter && !opt.filter(r)) continue;
      const ix = indexOf(r);
      let sc = 0, hit = 0, nameHit = false, fz = false;
      for (const w of qs) {
        let best = 0, bf = '', bs = 0;
        for (const [t, wt, f] of ix.list) {
          const s = sim(w, t); if (!s) continue;
          let wt2 = wt; if (out.have && (f === 'i' || f === 'c')) wt2 = f === 'i' ? 2.6 : 1.6;
          if (s * wt2 > best) { best = s * wt2; bf = f; bs = s; }
        }
        if (best) { sc += best; hit++; if (bf === 'n' && bs >= 0.78 && !GENERIC.has(w) && !WANT[w]) { nameHit = true; if (bs < 1) fz = true; } }
      }
      if (qs.length) { const m = ix.en.filter((t) => qs.some((w) => sim(w, t) >= 0.78)).length; sc += 0.8 * m / ix.en.length; }
      for (const t of out.want) if (r.tags.includes(t) || (t === 'quick' && r.mins <= 30)) sc += 2;
      for (const ph of ix.phr) if (ph.includes(' ') && fq.includes(' ' + ph + ' ')) sc += 4;
      if (out.lamb && C.LAMB_ALT.includes(r.id)) sc += 1.5 + (C.LAMB_ALT.length - C.LAMB_ALT.indexOf(r.id)) * 0.2;
      if (qs.length && hit < qs.length) sc *= 0.55 + 0.45 * hit / qs.length;
      if (out.have && hit < Math.min(2, qs.length)) sc *= 0.6;
      if (sc > 0) scored.push({ r, score: sc, nameHit: nameHit && hit === qs.length, fz });
    }
    scored.sort((a, b) => b.score - a.score || a.r.mins - b.r.mins);
    if (out.want.includes('budget')) scored.sort((a, b) => (b.score - a.score) || costPP(a.r) - costPP(b.r));
    const top = scored[0];
    if (top) {
      const cut = tagOnly ? top.score * 0.5 : Math.max(1.4, top.score * 0.38);
      out.items = scored.filter((x) => x.score >= cut);
      out.sure = !!top.nameHit;
      out.fuzzy = top.fz;
    }
    if (!qs.length && out.lamb) out.items = C.LAMB_ALT.map((id) => ({ r: get(id), score: 1 })).filter((x) => x.r);
    return out;
  }

  /* ---------- scaling ---------- */
  const SUBL = /\b(salt|pepper|peppercorns?|chill(i|ies|y)|cumin|coriander|turmeric|garam|paprika|cinnamon|cardamom|cloves?|bay|anise|fenugreek|methi|ajwain|nigella|kalonji|mustard|fennel|curry leaves|saffron|colour|garlic|ginger|stock cubes?|oil|ghee|herbs?|thyme|oregano|rosemary|sumac|allspice|spice|seasoning|masala|soy|vinegar|sugar|kewra|rose water|sesame|flakes|loomi|dried lime|mint|parsley)\b/i;
  function modeOf(c) {
    const [name, , unit, m] = c;
    if (m) return m;
    if (/deep fry/i.test(name)) return 'f';
    if (/^eggs?\b|\begg\b/i.test(name) || /^(tin|pack|bag|tub|bottle|bulb|head)$/.test(unit || '')) return 'w';
    if (SUBL.test(name)) return 's';
    return 'l';
  }
  function scale(amt, base, n, mode) {
    const f = n / base;
    if (mode === 'f') return amt;
    if (mode === 's') return amt * Math.pow(f, 0.7);
    return amt * f;
  }
  const FR = [[0.25, '¼'], [0.5, '½'], [0.75, '¾']];
  function frac(v) {
    const w = Math.floor(v + 1e-9), r = v - w;
    const fr = FR.find(([x]) => Math.abs(x - r) < 0.01);
    if (!fr) return String(+v.toFixed(2));
    return (w ? w : '') + fr[1];
  }
  const roundTo = (v, s) => Math.round(v / s) * s;
  const PLURAL = { tin: 'tins', pack: 'packs', bag: 'bags', tub: 'tubs', bottle: 'bottles', bulb: 'bulbs', head: 'heads', handful: 'handfuls', bunch: 'bunches', pinch: 'pinches', sprig: 'sprigs', slice: 'slices', drop: 'drops', clove: 'cloves' };
  function fmtMass(v, u) {
    // g / ml
    if (v >= 1000) { const k = roundTo(v / 1000, v >= 10000 ? 0.5 : 0.05); return (+k.toFixed(2)) + (u === 'ml' ? ' l' : ' kg'); }
    const r = v < 20 ? Math.max(1, Math.round(v)) : v < 100 ? roundTo(v, 5) : v < 500 ? roundTo(v, 10) : roundTo(v, 25);
    return r + ' ' + u;
  }
  /* cupboard quantity → text */
  function qtyText(v, unit, mode) {
    unit = unit || '';
    if (unit === 'kg' || unit === 'l') return v < 1 ? fmtMass(v * 1000, unit === 'kg' ? 'g' : 'ml') : fmtMass(v * 1000, unit === 'kg' ? 'g' : 'ml');
    if (unit === 'g' || unit === 'ml') return fmtMass(v, unit);
    if (unit === 'tsp' || unit === 'tbsp') {
      let tsp = unit === 'tsp' ? v : v * 3;
      if (tsp < 3) { const r = Math.max(0.25, roundTo(tsp, tsp < 1 ? 0.25 : 0.5)); return frac(r) + ' tsp'; }
      let tb = tsp / 3;
      if (tb >= 16) return fmtMass(tb * 15, 'ml');
      tb = Math.max(1, roundTo(tb, 0.5)); return frac(tb) + ' tbsp';
    }
    let r;
    if (mode === 'w') r = Math.max(1, Math.ceil(v - 0.05));
    else if (v < 1) r = Math.max(0.25, roundTo(v, 0.25));
    else if (v < 3) r = roundTo(v, 0.5);
    else r = Math.round(v);
    const num = frac(r);
    if (!unit) return num;
    return num + ' ' + (r > 1 && PLURAL[unit] ? PLURAL[unit] : unit);
  }
  function cupboard(r, n) {
    return r.c.map((c) => {
      const mode = modeOf(c);
      const v = scale(c[1], r.serves, n, mode);
      return { name: c[0], mode, v, txt: qtyText(v, c[2], mode) };
    });
  }

  /* ---------- no-waste packs (retail) ---------- */
  function bestCombo(need, sizes) {
    // smallest total >= need using any number of each size; tie → fewer packs
    sizes = [...new Set(sizes)].sort((a, b) => a - b);
    const max = sizes[sizes.length - 1];
    let best = null;
    const consider = (combo) => { const tot = combo.reduce((a, b) => a + b, 0); if (tot + 1e-9 < need) return; if (!best || tot < best.tot - 1e-9 || (Math.abs(tot - best.tot) < 1e-9 && combo.length < best.c.length)) best = { tot, c: combo.slice() }; };
    const kMax = Math.ceil(need / max) + 1;
    for (let k = Math.max(0, Math.floor(need / max) - 1); k <= kMax; k++) {
      const base = Array(k).fill(max), rem = need - k * max;
      if (rem <= 1e-9) { consider(base); continue; }
      const small = sizes.slice(0, -1).concat([max]);
      const rec = (start, acc, sum, depth) => {
        if (sum + 1e-9 >= rem) { consider(base.concat(acc)); return; }
        if (depth >= 4) return;
        for (let i = start; i < small.length; i++) { acc.push(small[i]); rec(i, acc, sum + small[i], depth + 1); acc.pop(); }
      };
      rec(0, [], 0, 0);
    }
    return best;
  }
  const group = (arr) => { const m = new Map(); arr.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m].sort((a, b) => b[0] - a[0]); };

  /* one Nasons line scaled for n people → what to buy */
  function nasonsLine(r, item, n) {
    const [id, amt, opts0] = item; const opts = opts0 || {};
    const p = P(id); const pk = C.PACK[id] || { k: p && p.unit === 'kg' ? 'kg' : 'pc', size: (p && p.packOf) || 1 };
    const mode = opts.s || pk.s || 'l';
    let need = scale(amt, r.serves, n, mode);
    const out = { id, p, opts, pk, need, have: !!opts.have, lines: [], ok: !!p && !p.oos, total: 0, left: 0, unit: 'g' };
    if (!out.ok) return out;
    const extra = {}; for (const k in opts) if (!['s', 'have'].includes(k)) extra[k] = opts[k];
    if (pk.k === 'kg') {
      const ws = (p.weights && p.weights.length ? p.weights : [0.5, 1, 2]).map((w) => Math.round(w * 1000));
      const b = bestCombo(need, ws);
      group(b.c).forEach(([w, q]) => out.lines.push({ qty: q, o: Object.assign({}, extra, { w: w / 1000 }) }));
      out.buy = b.tot; out.left = b.tot - need;
    } else if (pk.k === 'bird') {
      const sizes = (p.sizesEach || [{ k: '1', w: 1.4 }]).map((s) => ({ k: s.k, g: Math.round((s.w || +s.k) * 1000) }));
      let best = null;
      for (let c = 1; c <= Math.ceil(need / sizes[0].g) + 1; c++) {
        const s = sizes.find((x) => x.g * c >= need - 1e-9) || null; if (!s) continue;
        const tot = s.g * c; if (!best || tot < best.tot - 1e-9) best = { tot, c, s };
      }
      out.lines.push({ qty: best.c, o: Object.assign({}, extra, { size: best.s.k }) });
      out.buy = best.tot; out.left = best.tot - need;
    } else if (pk.k === 'bag') {
      const sizes = (p.sizesEach || [{ k: '5' }]).map((s) => +s.k * 1000);
      const b = bestCombo(need, sizes);
      group(b.c).forEach(([g, q]) => out.lines.push({ qty: q, o: Object.assign({}, extra, { size: String(g / 1000) }) }));
      out.buy = b.tot; out.left = b.tot - need;
    } else {
      // pc: pieces (round the pieces you need up first), pack / cov: fixed pack size
      if (pk.k === 'pc') need = Math.max(1, Math.ceil(need - 0.15));
      const size = pk.size || 1;
      const q = Math.max(1, Math.ceil(need / size - 1e-9));
      out.lines.push({ qty: q, o: Object.assign({}, extra) });
      out.buy = q * size; out.left = q * size - need; out.need = need;
      out.unit = pk.k === 'pc' ? 'pc' : pk.u;
    }
    out.keep = !!pk.keep;
    out.freeze = !!pk.freeze;
    return out;
  }
  function plan(r, n, priceOf) {
    const items = r.n.map((it) => nasonsLine(r, it, n));
    if (priceOf) items.forEach((x) => { if (x.ok) { x.total = x.lines.reduce((a, l) => a + priceOf(x.p, l.o) * l.qty, 0); x.share = x.buy ? x.total * Math.min(1, x.need / x.buy) : x.total; } });
    const bsz = r.b === 0 ? 0 : (r.b || 8);
    return { r, n, items, cup: cupboard(r, n), batches: bsz && n > bsz ? Math.ceil(n / bsz) : 0 };
  }
  function leftRecipe(r, id) {
    const l = (C.LEFT[id] || []).find((x) => x !== r.id && byId.has(x));
    return l ? byId.get(l) : null;
  }
  /* cost per person of the Nasons items actually used (DEMO prices) */
  const _cpp = new Map();
  function costPP(r) {
    if (_cpp.has(r.id)) return _cpp.get(r.id);
    let s = 0; r.n.forEach(([id, amt, o]) => { const p = P(id); if (!p || o && o.have) return; const pk = C.PACK[id] || {};
      if (p.unit === 'kg') s += p.price * amt / 1000;
      else if (pk.k === 'bird') s += (p.price || 5) * amt / 1400;
      else s += p.price * amt / (pk.size || p.packOf || 1); });
    const v = s / r.serves; _cpp.set(r.id, v); return v;
  }

  /* parse an AI quantity ("1.2kg", "500 g", "2 packs", "12") into product units */
  function parseQty(p, txt) {
    const pk = C.PACK[p.id] || {}; const t = String(txt || '').toLowerCase().replace(',', '.');
    const m = t.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|g|gram|grams|ml|l|litre|liter|pack|packs|x|bags?|birds?|pcs|pieces)?/);
    if (!m) return null;
    let v = +m[1]; const u = m[2] || '';
    const sizeOf = pk.size || p.packOf || 1;
    if (/^kg|kilo/.test(u)) v *= 1000; else if (u === 'l' || /^lit/.test(u)) v *= 1000;
    else if (/pack|bag|^x$/.test(u)) v *= (pk.k === 'kg' ? 1000 : pk.k === 'bird' ? 1400 : pk.k === 'bag' ? 5000 : sizeOf);
    else if (/bird/.test(u) && pk.k === 'bird') v *= 1400;
    else if (!u && pk.k === 'kg' && v < 20) v *= 1000;
    else if (!u && pk.k === 'bird' && v < 10) v *= 1400;
    else if (!u && (pk.k === 'pack' || pk.k === 'cov' || pk.k === 'bag') && v < 20) v *= (pk.k === 'bag' ? 1000 : sizeOf);
    return v;
  }


  /* ---------- readable method: bold times / temperatures / heat / equipment, step icon, other ways ---------- */
  const DUR = '\\d+(?:\\.\\d+)?(?:\\s*[–-]\\s*\\d+)?\\s*(?:minutes?|mins?|hours?|hrs?|seconds?|secs?)';
  const BOLD = new RegExp('(' + [
    DUR + '(?:\\s+(?:each|a|per) side|\\s+per 500g(?: plus \\d+ minutes)?)?',
    '\\d+°C(?:\\s*/\\s*\\d+°C fan)?', 'gas mark \\d+',
    '(?:on |over )?(?:a )?(?:very |medium[- ])?(?:high|medium|low|lowest|gentle) heat', 'on (?:high|medium|low)\\b',
    'lid on', 'cover(?:ed)?(?: tightly)?(?: with (?:a lid|foil))?', 'top shelf', 'middle shelf', 'bottom shelf',
    'air[- ]fry(?:er)?', 'frying pan', 'griddle pan', 'non-stick pan', 'saucepan', 'large pot', 'pot', 'wok', 'karahi', 'pan', 'oven(?: tray| dish)?', 'baking (?:tray|dish|sheet)', 'roasting tin', 'tray',
    'microwave', 'grill', 'BBQ', 'barbecue', 'skewers?', 'foil', 'blender', 'food processor', 'deep[- ]fry', 'thermometer'
  ].join('|') + ')(?![a-z])', 'gi');
  function oven(t) { return /\b(bake|roast|oven)/i.test(t) && !/air[- ]?fr/i.test(t); }
  /* oven steps get the fan temperature and a shelf: "Bake at 200°C" → "Bake at 200°C / 180°C fan … · middle shelf" */
  function tidyStep(t) {
    let x = String(t);
    if (oven(x)) {
      x = x.replace(/(\d{3})°C(?!\s*\/)/g, (m, c) => c + '°C / ' + (+c - 20) + '°C fan');
      if (!/shelf/i.test(x) && /\b(bake|roast)/i.test(x)) x = x.replace(/\.?\s*$/, ', middle shelf.');
    }
    return x;
  }
  function stepParts(t) {
    const x = tidyStep(t), out = []; let last = 0, m; BOLD.lastIndex = 0;
    while ((m = BOLD.exec(x))) { if (m.index > last) out.push({ t: x.slice(last, m.index) }); out.push({ t: m[0], b: 1 }); last = m.index + m[0].length; }
    if (last < x.length) out.push({ t: x.slice(last) });
    return out;
  }
  function stepKind(t) {
    if (/air[- ]?fr/i.test(t)) return 'airfryer';
    if (/microwave/i.test(t)) return 'micro';
    if (/deep[- ]?fr/i.test(t)) return 'fry';
    if (oven(t)) return 'oven';
    if (/\b(grill|griddle|bbq|barbecue|chargrill|skewer)/i.test(t)) return 'grill';
    if (/\b(fry|fried|frying|pan|brown|sear|saut|wok|karahi|stir-fry|tadka|tarka|toast)/i.test(t) || /\bcook the (mince|chicken|onions?|keema|beef|meat)/i.test(t)) return 'pan';
    if (/\b(boil|parboil|simmer|stew|soup|stock|pot|steam|dum|pressure)/i.test(t)) return 'pot';
    if (/\b(marinate|marinade|rest|soak|chill|cool|leave|overnight|fridge)/i.test(t)) return 'timer';
    return 'prep';
  }
  const WAYS = [
    [/warm (the |your )?(naans?|breads?|wraps?|tortillas?|pittas?|flatbreads?|rotis?|parathas?|buns?)/i, 'Microwave **30 s** wrapped in a damp towel, or a dry **frying pan** for **1 min each side**.'],
    [/air[- ]?fry(?:er)? at (\d{3})°C for (\d+)(?:\s*[–-]\s*(\d+))? min/i, (m) => 'No air fryer? **Oven ' + (+m[1] + 20) + '°C / ' + m[1] + '°C fan** for about **' + Math.round((+(m[3] || m[2])) * 1.25) + ' min**, middle shelf, turn halfway.'],
    [/\b(bake|roast)\w* (?:\S+ ){0,6}?at (\d{3})°C for (\d+)(?:\s*[–-]\s*(\d+))? min/i, (m, t) => /\b(wings?|drumsticks?|thighs?|chips|wedges|nuggets|potato\w*|tikka|kebabs?|fries|fillets?|strips|pieces)\b/i.test(t) && +(m[4] || m[3]) <= 45 ? 'Air fryer: **' + (+m[2] - 20) + '°C** for about **' + Math.round(+(m[4] || m[3]) * 0.8) + ' min**, shake or turn halfway.' : null],
    [/deep[- ]?fry/i, (m, t) => /\b(samosas?|pakoras?|nuggets|chicken|strips|popcorn|wings|spring rolls?|fries|chips)\b/i.test(t) ? 'Lighter: spray with oil and **air fry at 190°C** for **12–15 min**, turning halfway.' : null],
    [/\b(grill|bbq|barbecue|chargrill)/i, (m, t) => /air[- ]?fr/i.test(t) ? null : 'No grill? A **griddle pan** on **high heat**, a few minutes each side, works well.'],
    [/\bsteam\w* (?:\S+ ){0,5}?(lowest heat|\(dum\)|dum)/i, 'Or seal the pot with foil and put it in the **oven at 160°C / 140°C fan** for **20 min**.'],
    [/\b(boil|cook) the rice\b(?!.*(70%|parboil|drain|bite))/i, 'A **rice cooker** works too: same rice, water to the line for that amount.']
  ];
  function stepWays(t) {
    const out = [];
    for (const [re, v] of WAYS) { const m = t.match(re); if (!m) continue; const s = typeof v === 'function' ? v(m, t) : v; if (s) out.push(s); }
    return out;
  }
  const mdParts = (s) => String(s).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) => /^\*\*.*\*\*$/.test(x) ? { t: x.slice(2, -2), b: 1 } : { t: x });
  const KIT = [['airfryer', /air[- ]?fr/i, 'Air fryer'], ['oven', /\b(oven|bake|roast)/i, 'Oven'], ['tray', /\b(tray|baking dish|roasting tin|ovenproof dish)\b/i, 'Oven tray or dish'],
    ['pan', /\b(frying pan|non-stick pan|pan[- ]fr\w*|(?<!air[- ])fry|pan|sear|brown)\b/i, 'Frying pan'], ['karahi', /\b(wok|karahi)\b/i, 'Wok or karahi'], ['pot', /\b(pot|saucepan|boil|parboil|simmer|stew|soup)\b/i, 'Large pot with a lid'],
    ['fry', /deep[- ]?fr/i, 'Deep pan or fryer + thermometer'], ['grill', /\b(grill|griddle|bbq|barbecue|skewer)/i, 'Grill, BBQ or griddle pan'], ['micro', /microwave/i, 'Microwave'],
    ['bowl', /\b(marinate|marinade|mix|whisk|toss|bowls?|coat|spoon)\b/i, 'Mixing bowl'], ['blender', /\b(blend|blender|food processor|whizz)\b/i, 'Blender'], ['foil', /\bfoil\b/i, 'Foil'], ['skewers', /\bskewers?\b/i, 'Skewers']];
  function kitOf(steps) { const all = (steps || []).join(' '); return KIT.filter(([, re]) => re.test(all)).map(([k, , n]) => ({ k, n })); }
  /* hands-on time ≈ total minus the waiting (marinating, simmering, baking, resting) */
  function handsOn(r) {
    let wait = 0;
    (r.s || []).forEach((t) => { if (!/\b(marinat|simmer|bake|roast|rest|soak|steam|dum|chill|cool|overnight|slow|oven|air fry)/i.test(t)) return;
      [...t.matchAll(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(minutes?|mins?|hours?|hrs?)/gi)].forEach((m) => { const v = +(m[2] || m[1]); wait += /^h/i.test(m[3]) ? v * 60 : v; }); });
    const h = Math.max(10, r.mins - Math.min(wait, r.mins * 0.8));
    return Math.min(r.mins, Math.round(h / 5) * 5);
  }
  const core = { fold, words, dl, sim, canon, servesIn, search, scale, modeOf, qtyText, cupboard, bestCombo, nasonsLine, plan, leftRecipe, costPP, parseQty, get, fmtMass, stepParts, stepKind, stepWays, kitOf, handsOn, tidyStep, mdParts };
  root.NFCook = { core };

  /* ===================== shared helpers ===================== */
  const imgURL = (pid, w, ar) => 'https://images.unsplash.com/photo-' + pid + '?w=' + (w || 800) + '&q=75&auto=format&fit=crop&crop=entropy&ar=' + (ar || '4:3');
  /* where the dish sits when it isn't centred: C.POS[recipe id] = CSS object-position, e.g. '50% 70%' */
  const posOf = (r) => (C.POS && C.POS[r.id]) || '';
  const credit = (pid) => 'https://unsplash.com/photos/' + pid;
  const LOCAL = {'achari-chicken':1,'aloo-chicken':1,'bbq-chicken-drumsticks':1,'bbq-party':1,'bbq-wings':1,'beef-aloo-gosht':1,'beef-haleem':1,'beef-keema-aloo':1,'beef-kofta-kebab':1,'beef-nihari':1,'beef-pulao':1,'beef-shami-kebab':1,'burger-and-wedges':1,'chicken-biryani':1,'chicken-chapli-kebab':1,'chicken-drumstick-masala':1,'chicken-handi':1,'chicken-jalfrezi':1,'chicken-kabsa':1,'chicken-karahi':1,'chicken-katsu-curry':1,'chicken-keema-matar':1,'chicken-mandi':1,'chicken-seekh-homemade':1,'chicken-shawarma-bowl':1,'chicken-soup':1,'chicken-tikka-naan':1,'chicken-tikka-raita-plate':1,'chicken-tikka-skewers-bbq':1,'chicken-yakhni-soup':1,'dates-yoghurt-bowl':1,'eid-biryani-feast':1,'family-curry-night':1,'guest-platter-tandoori':1,'iftar-platter':1,'kids-party-box':1,'lahmacun':1,'masala-fries':1,'mixed-grill':1,'musakhan':1,'naan-pizza':1,'nugget-wraps':1,'popcorn-chicken':1,'seekh-kebab-curry':1,'seekh-kebab-pulao':1,'seekh-kebab-wrap':1,'steak-and-chips':1,'steak-sandwich':1,'takeaway-night':1,'white-karahi':1};
  const photoOf = (r) => (C.PHOTO && C.PHOTO[r.id]) ? C.PHOTO[r.id][0] : null;
  function el(tag, a, ...kids) {
    const e = document.createElement(tag);
    if (a) for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }
  const lang = () => { try { return root.NFApp ? root.NFApp.S().lang : 'en'; } catch (e) { return 'en'; } };
  function CT(k, v) {
    const D = C.I18N || {}; const l = lang();
    let s = (D[l] && D[l][k]) || (D.en && D.en[k]) || k;
    if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
    return s;
  }
  const nameOf = (r) => (lang() === 'ur' || lang() === 'pot') && r.ur ? r.ur : r.en;
  const altName = (r) => (lang() === 'ur' || lang() === 'pot') ? r.en : r.ur;
  const rm = () => { try { return root.NFApp.S().a11y.rm || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const ICO = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    ppl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.5c2.6.2 4.3 1.8 5 4.5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 5.6L19.5 9l-5.7 1.6L12 16l-1.8-5.4L4.5 9l5.7-1.4zM19 14l.9 2.4 2.4.9-2.4.9L19 20.6l-.9-2.4-2.4-.9 2.4-.9z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5" stroke-linecap="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    pan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><ellipse cx="10" cy="13" rx="7" ry="4"/><path d="M17 13h5"/></svg>',
    pot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h20M9 6c0-1 1-1.5 1-2.5M14 6c0-1 1-1.5 1-2.5"/></svg>',
    oven: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18"/><rect x="7" y="11" width="10" height="7" rx="1"/><path d="M7 5.5h.01M10 5.5h.01"/></svg>',
    airfryer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3h12l1 18H5z"/><path d="M8 13h8v5H8z"/><circle cx="12" cy="7.5" r="1.6"/></svg>',
    micro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><rect x="5" y="8" width="10" height="8" rx="1"/><path d="M18.5 9v.01M18.5 12v.01"/></svg>',
    grill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10h16a8 8 0 0 1-16 0z"/><path d="M8 18l-2 4M16 18l2 4M8 6c0-1 1-1.5 1-3M12 6c0-1 1-1.5 1-3M16 6c0-1 1-1.5 1-3"/></svg>',
    fry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h16v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M7 13c1.5-1 3.5 1 5 0s3.5 1 5 0"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
    prep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21L15 9l3 3L6 21z"/><path d="M15 9l4-4a2 2 0 0 1 2 2l-3 5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
  };
  const ic = (k) => el('span', { class: 'ck-ic', html: ICO[k], 'aria-hidden': 'true' });
  function mins(m) { return m >= 60 ? CT('ck.hrs', { n: (Math.round(m / 30) / 2) }) : CT('ck.mins', { n: m }); }

  /* photo with lazy-load, fade-in and an illustrated fallback */
  /* drawn dish for recipes without a photo that is clearly that dish (NF.COOK.ART), or when a photo can't load */
  function artGuess(r) {
    const t = (r.en + ' ' + r.tags).toLowerCase();
    if (/biryani|pilau|pulao|rice|mandi|kabsa/.test(t)) return ['rice', {}];
    if (/wrap|roll/.test(t)) return ['wrap', {}];
    if (/kebab|skewer|tikka|tawook/.test(t)) return ['kebab', {}];
    if (/pizza|lahmacun|flatbread/.test(t)) return ['flatbread', { cheese: /pizza/.test(t) }];
    if (/salad|bowl/.test(t)) return ['bowl', {}];
    if (/burger|sandwich/.test(t)) return ['sandwich', {}];
    if (/curry|karahi|masala|korma|handi|nihari|haleem|gosht|keema|stew/.test(t)) return ['curry', {}];
    return ['platter', {}];
  }
  function drawn(box, r) {
    box.classList.add('ill'); box.textContent = '';
    const a = (C.ART && C.ART[r.id]) || artGuess(r);
    if (root.NFDish) box.append(el('span', { class: 'ck-art', html: root.NFDish.svg(a[0], Object.assign({ seed: r.id }, a[1])) }));
    else box.append(el('span', { class: 'ck-ill', text: '🍽' }));
  }
  function photo(r, w, cls, ar) {
    const pid = photoOf(r);
    const box = el('div', { class: 'ck-ph ' + (cls || '') });
    if (!pid && LOCAL[r.id]) {   // our own dish photos (Nano Banana, owner approved 17 Dec; 18 more replaced weak/duplicate stock photos)
      const b = (window.NF_BASE || '') + 'img/dish/' + r.id;
      const im = el('img', { src: b + (w && w <= 700 ? '-600' : '') + '.webp', srcset: b + '-600.webp 600w, ' + b + '.webp 1200w', sizes: w && w <= 700 ? '(max-width:700px) 92vw, 600px' : '(max-width:700px) 100vw, 1200px', alt: r.en, loading: 'lazy', decoding: 'async' });
      im.addEventListener('load', () => box.classList.add('ld'));
      im.addEventListener('error', () => drawn(box, r));
      box.append(im); return box;
    }
    if (!pid) { drawn(box, r); return box; }
    const im = el('img', { src: imgURL(pid, w, ar), alt: r.en, loading: 'lazy', decoding: 'async', style: posOf(r) ? 'object-position:' + posOf(r) : null });
    im.addEventListener('load', () => box.classList.add('ld'));
    im.addEventListener('error', () => drawn(box, r));
    box.append(im);
    return box;
  }
  const creditEl = (r) => { const pid = photoOf(r); return pid ? el('a', { class: 'ck-cr', href: credit(pid), target: '_blank', rel: 'noopener' }, CT('ck.photo')) : null; };

  /* ===================== Part 2 · retail Cook page ===================== */
  const FILTERS = [['', 'ck.f.all'], ['south', 'ck.f.south'], ['me', 'ck.f.me'], ['brit', 'ck.f.brit'], ['quick', 'ck.f.quick'], ['budget', 'ck.f.budget'], ['guests', 'ck.f.guests'], ['ramadan', 'ck.f.ramadan'], ['kids', 'ck.f.kids'], ['grill', 'ck.f.grill'], ['light', 'ck.f.light']];
  const SERVES = [1, 2, 3, 4, 6, 8, 10, 12, 20];
  const A = () => root.NFApp;
  const money = (x) => (A() ? A().money(x) : '£' + x.toFixed(2));
  const priceOf = (p, o) => A().unitPrice(p, Object.assign(A().defOpts(p), o || {}));

  function card(r, n, i) {
    const href = '#/cook/' + r.id + (n ? '?n=' + n : '');
    const tagk = ['budget', 'quick', 'guests', 'ramadan', 'kids'].find((t) => r.tags.includes(t) || (t === 'quick' && r.mins <= 30));
    return el('a', { class: 'ck-card', href, style: rm() ? '' : '--d:' + Math.min(i || 0, 12) * 35 + 'ms' },
      photo(r, 600),
      el('div', { class: 'ck-cb' },
        el('div', { class: 'ck-meta' }, ic('clock'), el('span', null, mins(r.mins)), tagk ? el('span', { class: 'ck-pill' }, CT('ck.f.' + tagk)) : null),
        el('b', { class: 'ck-cn', dir: 'auto' }, nameOf(r)),
        altName(r) ? el('small', { class: 'ck-alt', dir: 'auto', lang: lang() === 'ur' ? 'en' : 'ur' }, altName(r)) : null,
        el('p', { class: 'ck-pitch', lang: 'en', dir: 'ltr' }, r.p),
        el('span', { class: 'ck-pp' }, CT('ck.perHead', { x: money(costPP(r)) }))));
  }

  function listView(pg, R) {
    const q = R.q.get('q') || ''; let tag = R.q.get('t') || '';
    const res = q ? search(q) : null;
    const n = (res && res.serves) || +R.q.get('n') || 0;
    pg.dataset.title = CT('ck.title');
    const inp = el('input', { class: 'inp ck-inp', value: q, placeholder: CT('ck.searchPh'), 'aria-label': CT('ck.searchPh'), enterkeyhint: 'search', autocomplete: 'off', dir: 'auto' });
    const form = el('form', { class: 'ck-search', role: 'search', onsubmit: (e) => { e.preventDefault(); const v = inp.value.trim(); A().go('#/cook' + (v ? '?q=' + encodeURIComponent(v) : '')); } },
      ic('search'), inp, el('button', { type: 'submit', class: 'ck-go', 'aria-label': CT('ck.go') }, el('span', { html: ICO.arrow, 'aria-hidden': 'true', class: 'ck-ic' })));
    pg.append(el('div', { class: 'phead ck-head' },
      el('div', { class: 'eyebrow' }, CT('ck.eyebrow')),
      el('h1', { class: 'h hero ck-h1' }, CT('ck.title')),
      el('p', { class: 'lede' }, CT('ck.lede', { n: C.R.length }))), form);
    // quick ideas
    if (!q) pg.append(el('div', { class: 'ck-try' }, el('span', { class: 'mut' }, CT('ck.try')), ['chicken pilau for 6', 'I’ve got chicken and rice', CT('ck.f.budget'), CT('ck.f.guests')].map((t) => el('button', { type: 'button', class: 'ck-tchip', onclick: () => A().go('#/cook?q=' + encodeURIComponent(t)) }, t))));
    const grid = el('div', { class: 'ck-grid' });
    const chips = el('div', { class: 'chips ck-filters', role: 'radiogroup', 'aria-label': CT('ck.filter') });
    const head = el('div', { class: 'ck-rhead' });
    const draw = () => {
      grid.textContent = ''; head.textContent = '';
      let list = res ? res.items.map((x) => x.r) : C.R.slice();
      if (tag) list = list.filter((r) => r.tags.includes(tag) || (tag === 'quick' && r.mins <= 30));
      if (!res && tag === 'budget') list.sort((a, b) => costPP(a) - costPP(b));
      if (res && res.lamb) head.append(el('div', { class: 'ck-note warn' }, ic('info'), el('span', null, CT('ck.noLamb'))));
      if (res && res.have && list.length) head.append(el('div', { class: 'ck-note' }, ic('leaf'), el('span', null, CT('ck.youHave'))));
      if (res && res.fuzzy && list[0]) head.append(el('div', { class: 'ck-note' }, el('span', null, CT('ck.didMean', { x: nameOf(list[0]) }))));
      head.append(el('p', { class: 'ck-count', 'aria-live': 'polite' }, CT('ck.results', { n: list.length }) + (n ? ' · ' + CT('ck.serves', { n }) : '')));
      list.forEach((r, i) => grid.append(card(r, n, i)));
      if (q && (!list.length || (res && !res.sure && !res.have && !res.want.length))) grid.append(aiOffer(q, n || 4, !list.length));
    };
    FILTERS.forEach(([v, k]) => chips.append(el('button', { type: 'button', role: 'radio', class: 'chip' + (v === tag ? ' on' : ''), 'aria-checked': String(v === tag), onclick: (e) => { tag = v; [...chips.children].forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); }); draw(); } }, CT(k))));
    pg.append(chips, head, grid);
    draw();
  }

  function aiOffer(q, n, none) {
    return el('div', { class: 'ck-ai' },
      el('span', { class: 'ck-ai-ic', html: ICO.spark, 'aria-hidden': 'true' }),
      el('div', null, el('b', null, none ? CT('ck.none') : CT('ck.notQuite')), el('p', null, CT('ck.aiL'))),
      el('a', { class: 'btn sm', href: '#/cook/ai?q=' + encodeURIComponent(q) + '&n=' + n }, CT('ck.ai')));
  }

  /* servings picker: chips + "Other" (free number) */
  function servesPicker(n, on) {
    const w = el('div', { class: 'ck-serves', role: 'radiogroup', 'aria-label': CT('ck.people') });
    const other = el('input', { class: 'ck-other', type: 'number', inputmode: 'numeric', min: 1, max: 200, placeholder: CT('ck.other'), 'aria-label': CT('ck.otherPh'), value: SERVES.includes(n) ? '' : n });
    const mark = (v) => [...w.querySelectorAll('button')].forEach((b) => { const on2 = +b.dataset.n === v; b.classList.toggle('on', on2); b.setAttribute('aria-checked', String(on2)); });
    SERVES.forEach((v) => w.append(el('button', { type: 'button', role: 'radio', class: 'ck-sv' + (v === n ? ' on' : ''), 'aria-checked': String(v === n), 'data-n': v, onclick: () => { other.value = ''; other.classList.remove('on'); mark(v); on(v); } }, v === 20 ? '20+' : String(v))));
    const set = () => { const v = Math.round(+other.value); if (v >= 1 && v <= 200) { mark(-1); other.classList.add('on'); on(v); } };
    other.addEventListener('change', set); other.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); set(); other.blur(); } });
    if (!SERVES.includes(n)) other.classList.add('on');
    w.append(other);
    return w;
  }

  function needText(x) {
    if (x.unit === 'pc') return CT('ck.pcs', { n: Math.round(x.need) });
    const u = x.pk.k === 'cov' ? 'g' : (x.pk.u === 'ml' ? 'ml' : 'g');
    return fmtMass(x.need, u) + (x.pk.k === 'cov' ? ' ' + CT('ck.ofChicken') : '');
  }
  function buyText(x) {
    return x.lines.map((l) => {
      const d = A().describe(x.p, Object.assign(A().defOpts(x.p), l.o)).split(' · ').slice(0, 2).join(' · ');
      return (l.qty > 1 || x.p.unit !== 'kg' ? l.qty + ' × ' : '') + (x.p.unit === 'kg' ? d : (d || A().N(x.p)));
    }).join(' + ');
  }
  /* one line for chat lists: "1 × Biryani masala 100g" for packs, "Whole fresh chicken · 3 × 1.1–1.3kg" for weighed meat */
  const chatLine = (x) => (x.p.unit === 'kg' || x.pk.k === 'bird' || x.pk.k === 'bag') ? A().N(x.p) + ' · ' + buyText(x) : x.lines.map((l) => l.qty + ' × ').join('') + A().N(x.p);
  function leftText(x) {
    if (x.unit === 'pc') return CT('ck.pcs', { n: Math.round(x.left) });
    if (x.pk.k === 'bird') return fmtMass(x.left, 'g');
    return fmtMass(x.left, x.pk.u === 'ml' ? 'ml' : 'g');
  }
  function bigLeft(x) {
    if (x.unit === 'pc') return x.left >= 1;
    if (x.keep) return x.left > 0;
    return x.left >= 120;
  }

  function nasonsCard(pl, skip, redraw) {
    const r = pl.r; const box = el('section', { class: 'card ck-box', 'aria-labelledby': 'ckN' });
    const fx = String(CT('ck.fromX') || 'From {n}').split('{n}');
    box.append(el('div', { class: 'ck-bh' }, el('h2', { class: 'h h3 ck-fromx', id: 'ckN' }, fx[0] ? el('span', null, fx[0].trim()) : null, el('img', { class: 'ck-logo', src: '../shared/img/nasons-wordmark.svg', alt: 'Nasons', width: 120, height: 36 }), fx[1] ? el('span', null, fx[1].trim()) : null)),
      el('p', { class: 'ck-sub' }, CT('ck.fromNs')));
    pl.items.forEach((x, i) => {
      if (!x.ok) { box.append(el('div', { class: 'ck-row off' }, el('span', { class: 'ck-th' }), el('div', { class: 'ck-rb' }, el('b', null, x.p ? A().N(x.p) : x.id), el('small', null, CT('ck.notNow'))))); return; }
      const on = !skip.has(i);
      const cb = el('input', { type: 'checkbox', checked: on || null, 'aria-label': A().N(x.p), onchange: (e) => { e.target.checked ? skip.delete(i) : skip.add(i); redraw(); } });
      const lr = !x.keep ? leftRecipe(r, x.id) : null;
      box.append(el('label', { class: 'ck-row' + (on ? '' : ' skip') }, cb,
        el('span', { class: 'ck-th' }, A().pimg(x.p)),
        el('div', { class: 'ck-rb' },
          el('b', { dir: 'auto' }, A().N(x.p)),
          el('small', null, CT('ck.need', { x: needText(x) }) + ' · ' + CT('ck.buy', { x: buyText(x) })),
          x.have ? el('small', { class: 'ck-opt' }, CT('ck.optional')) : null,
          bigLeft(x) ? el('small', { class: 'ck-left' }, x.keep ? CT('ck.keeps', { x: leftText(x) }) : CT('ck.left', { x: leftText(x) }) + (x.freeze || x.p.cat !== 'dry' ? ' ' + CT('ck.freeze') : ''),
            lr ? [' ', el('a', { href: '#/cook/' + lr.id, onclick: (e) => e.stopPropagation() }, CT('ck.leftUse', { r: nameOf(lr) }))] : null) : null),
        el('b', { class: 'num ck-price' }, money(x.total))));
    });
    return box;
  }
  function cupCard(pl) {
    return el('section', { class: 'card ck-box', 'aria-labelledby': 'ckC' },
      el('div', { class: 'ck-bh' }, el('h2', { class: 'h h3', id: 'ckC' }, CT('ck.cup'))),
      el('p', { class: 'ck-sub' }, CT('ck.cupS')),
      el('ul', { class: 'ck-cup' }, pl.cup.map((c) => el('li', null, el('span', { dir: 'auto' }, c.name), el('b', { class: 'num' }, c.mode === 'f' ? c.txt + ' · ' + CT('ck.fixed') : c.txt)))));
  }
  const partsEl = (parts) => parts.map((p) => p.b ? el('b', null, p.t) : p.t);
  /* "You'll need" + total / hands-on time, above the method */
  function kitCard(r, steps) {
    const kit = kitOf(steps);
    return el('section', { class: 'card ck-box ck-kit' },
      el('div', { class: 'ck-times' },
        r.mins ? el('span', null, ic('clock'), el('b', null, CT('ck.total', { x: mins(r.mins) }))) : null,
        r.s && r.mins ? el('span', null, ic('timer'), CT('ck.hands', { x: mins(handsOn(r)) })) : null),
      kit.length ? [el('h2', { class: 'h h3' }, CT('ck.kit')), el('ul', { class: 'ck-kitl', lang: 'en', dir: 'ltr' }, kit.map((k) => el('li', null, el('span', { class: 'ck-ic', html: ICO[k.k] || ICO.prep, 'aria-hidden': 'true' }), k.n)))] : null);
  }
  function stepsCard(steps, tips, alts, note, r) {
    const s = el('section', { class: 'card ck-box' }, el('h2', { class: 'h h3' }, CT('ck.steps')),
      lang() !== 'en' ? el('p', { class: 'ck-sub' }, CT('ck.enOnly')) : null,
      el('ol', { class: 'ck-steps', lang: 'en', dir: 'ltr' }, steps.map((t) => {
        const ways = stepWays(t), k = stepKind(t);
        return el('li', null,
          el('span', { class: 'ck-sk k-' + k, html: ICO[k] || ICO.prep, 'aria-hidden': 'true' }),
          el('div', { class: 'ck-st' }, el('p', null, partsEl(stepParts(t))),
            ways.length ? el('div', { class: 'ck-ways' }, el('b', { class: 'ck-wl', lang: lang(), dir: 'auto' }, CT('ck.ways')), ways.map((w) => el('p', null, partsEl(mdParts(w))))) : null));
      })));
    const out = [];
    if (note) out.push(el('div', { class: 'ck-note warn' }, ic('info'), el('span', { dir: 'auto' }, note)));
    if (r) out.push(kitCard(r, steps));
    out.push(s);
    if (tips && tips.length) out.push(el('section', { class: 'card ck-box ck-tips' }, el('h2', { class: 'h h3' }, CT('ck.tips')), el('ul', { lang: 'en', dir: 'ltr' }, tips.map((t) => el('li', null, partsEl(stepParts(t)))))));
    if (alts && alts.length) out.push(el('section', { class: 'card ck-box ck-alts' }, el('h2', { class: 'h h3' }, CT('ck.alts')), el('ul', { lang: 'en', dir: 'ltr' }, alts.map((t) => el('li', null, typeof t === 'string' ? t : [el('b', null, t.title), t.why ? ' · ' + t.why : ''])))));
    return out;
  }
  function addAll(pl, skip, n, btn) {
    let k = 0, first = null;
    pl.items.forEach((x, i) => { if (!x.ok || skip.has(i)) return; x.lines.forEach((l) => { A().addLine(x.id, l.qty, l.o, { quiet: true }); }); k++; first = first || x.p; });
    if (!k) return;
    if (btn && first) A().fly(btn, first);
    A().toast(CT('ck.added', { n: k, p: n }));
  }

  function recipeView(pg, R, r) {
    let n = +R.q.get('n') || r.serves; n = Math.max(1, Math.min(200, n));
    pg.dataset.title = nameOf(r);
    pg.classList.add('ck-page');
    const skip = new Set(r.n.map((it, i) => (it[2] && it[2].have ? i : -1)).filter((i) => i >= 0));
    const hero = el('div', { class: 'ck-hero' }, photo(r, 1200, 'big', '16:9'), creditEl(r));
    pg.append(el('nav', { class: 'ck-back', 'aria-label': CT('ck.back') }, el('a', { class: 'ck-bb', href: '#/cook' }, el('span', { html: ICO.back, 'aria-hidden': 'true', style: 'display:contents' }), el('span', null, CT('ck.back')))),
      hero,
      el('div', { class: 'ck-title' },
        el('h1', { class: 'h h1 ck-h1', dir: 'auto' }, nameOf(r)),
        altName(r) ? el('p', { class: 'ck-alt big', dir: 'auto' }, altName(r)) : null,
        el('div', { class: 'ck-meta' }, ic('clock'), el('span', null, mins(r.mins)), ic('ppl'), el('span', null, CT('ck.serves', { n: r.serves })),
          r.tags.split(' ').filter((t) => FILTERS.some(([v]) => v === t)).slice(0, 3).map((t) => el('span', { class: 'ck-pill' }, CT('ck.f.' + t)))),
        el('p', { class: 'ck-pitchbig', lang: 'en', dir: 'ltr' }, r.p)));
    const body = el('div', { class: 'ck-body' });
    const peopleBox = el('section', { class: 'card ck-box ck-pbox' }, el('h2', { class: 'h h3' }, CT('ck.people')), servesPicker(n, (v) => { n = v; history.replaceState(null, '', '#/cook/' + r.id + '?n=' + v); draw(true); }));
    const batchEl = el('div');
    pg.append(peopleBox, batchEl, body);
    const draw = (anim) => {
      const pl = plan(r, n, priceOf);
      batchEl.textContent = '';
      if (pl.batches) batchEl.append(el('div', { class: 'ck-note' }, ic('info'), el('span', null, CT('ck.batches', { n, b: pl.batches }))));
      body.textContent = '';
      const tot = pl.items.reduce((a, x, i) => a + (x.ok && !skip.has(i) ? x.total : 0), 0);
      const cols = el('div', { class: 'ck-cols' + (anim && !rm() ? ' flash' : '') },
        el('div', null, nasonsCard(pl, skip, () => draw(false)), cupCard(pl)),
        el('div', null, stepsCard(r.s, r.t, r.a, null, r)));
      body.append(cols);
      A().setAct([el('button', { type: 'button', class: 'btn grow ck-addall', disabled: tot ? null : true, onclick: (e) => addAll(pl, skip, n, e.currentTarget) }, CT('ck.addAll', { x: money(tot) }))]);
    };
    draw(false);
  }

  /* ---------- AI recipe (anything not in the library) ---------- */
  function catalogue() {
    return products().filter((p) => p.cat !== 'lamb' || p.id === 'seekh').filter((p) => !p.oos)
      .map((p) => p.id + ' | ' + p.en + ' | ' + (p.unit === 'kg' ? 'per kg' : (p.sub || '')) + ' | ' + money(p.price)).join('\n');
  }
  const aiCache = {};
  function askAI(q, n, mode) {
    const key = [q, n, lang(), mode || 'retail'].join('|');
    try { const s = sessionStorage.getItem('ck-ai:' + key); if (s) return Promise.resolve(JSON.parse(s)); } catch (e) {}
    if (aiCache[key]) return aiCache[key];
    aiCache[key] = fetch('/nasons/api.php?a=recipe', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ask: q, serves: n, mode: mode || 'retail', catalogue: mode === 'trade' ? tradeCatalogue() : catalogue(), lang: lang() }) })
      .then((r) => r.json()).then((j) => { if (!j || !j.recipe) throw new Error((j && j.error) || 'bad'); try { sessionStorage.setItem('ck-ai:' + key, JSON.stringify(j.recipe)); } catch (e) {} return j.recipe; })
      .catch((e) => { delete aiCache[key]; throw e; });
    return aiCache[key];
  }
  /* AI recipe → the same plan shape as a library recipe */
  function aiPlan(rec, n) {
    const items = (rec.nasons || []).map((it) => {
      const p = P(it.id); if (!p || (p.cat === 'lamb' && p.id !== 'seekh')) return null;
      const amt = parseQty(p, it.qty) || (C.PACK[p.id] && C.PACK[p.id].size) || 1000;
      const x = nasonsLine({ serves: n, id: 'ai' }, [p.id, amt, {}], n);
      x.why = it.why; x.total = x.lines.reduce((a, l) => a + priceOf(p, l.o) * l.qty, 0);
      return x;
    }).filter(Boolean);
    const cup = (rec.also || []).map((a) => ({ name: a.item, txt: a.qty || '', mode: 'l' }));
    return { r: { id: 'ai', serves: n, n: [] }, n, items, cup, batches: 0 };
  }
  function aiView(pg, R) {
    const q = R.q.get('q') || ''; const n = Math.max(1, Math.min(200, +R.q.get('n') || servesIn(q) || 4));
    pg.dataset.title = CT('ck.ai');
    pg.classList.add('ck-page');
    pg.append(el('nav', { class: 'ck-back' }, el('a', { class: 'ck-bb', href: '#/cook?q=' + encodeURIComponent(q) }, el('span', { html: ICO.back, 'aria-hidden': 'true', style: 'display:contents' }), el('span', null, CT('ck.back')))));
    const box = el('div', { class: 'ck-aibox' }, el('div', { class: 'ck-loading' }, el('span', { class: 'ck-ai-ic spin', html: ICO.spark, 'aria-hidden': 'true' }), el('b', null, CT('ck.aiBusy')), el('small', { class: 'mut' }, q)));
    pg.append(box);
    askAI(q, n).then((rec) => {
      if (!pg.isConnected) return;
      box.textContent = '';
      const pl = aiPlan(rec, n); const skip = new Set();
      box.append(el('div', { class: 'ck-title' }, el('span', { class: 'ck-pill ai' }, CT('ck.aiTag')), el('h1', { class: 'h h1 ck-h1', dir: 'auto' }, rec.title || q),
        el('div', { class: 'ck-meta' }, ic('ppl'), el('span', null, CT('ck.serves', { n })), rec.time ? [ic('clock'), el('span', null, rec.time)] : null),
        rec.pitch ? el('p', { class: 'ck-pitchbig', dir: 'auto' }, rec.pitch) : null));
      const body = el('div'); box.append(body);
      const draw = () => {
        body.textContent = '';
        const tot = pl.items.reduce((a, x, i) => a + (x.ok && !skip.has(i) ? x.total : 0), 0);
        body.append(el('div', { class: 'ck-cols' }, el('div', null, pl.items.length ? nasonsCard(pl, skip, draw) : null, pl.cup.length ? cupCard(pl) : null),
          el('div', null, stepsCard(rec.steps || [], rec.tips, rec.alternatives, rec.note, { mins: parseInt(rec.time, 10) || 0, s: null }))));
        A().setAct(pl.items.length ? [el('button', { type: 'button', class: 'btn grow', disabled: tot ? null : true, onclick: (e) => addAll(pl, skip, n, e.currentTarget) }, CT('ck.addAll', { x: money(tot) }))] : null);
      };
      draw();
    }).catch(() => {
      if (!pg.isConnected) return;
      box.textContent = '';
      box.append(el('div', { class: 'ck-note warn' }, ic('info'), el('span', null, CT('ck.aiErr'))), el('a', { class: 'btn sm sec2', href: '#/cook' }, CT('ck.back')));
    });
  }

  function view(pg, R) {
    if (R.arg === 'ai') return aiView(pg, R);
    if (R.arg) {
      const r = get(R.arg);
      if (r) return recipeView(pg, R, r);
      if (C.OLD[R.arg] === '') { R.q = new URLSearchParams('q=lamb'); return listView(pg, R); }
    }
    return listView(pg, R);
  }

  /* ===================== chat (retail) ===================== */
  const COOK_INTENT = /\b(recipes?|cook|cooking|make|making|bana|banana|banaun|banao|banaye|pakana|pakaun|pakao|ideas?|what (can|should|do) (i|we)|how (do|to|can) (i )?(make|cook)|for (dinner|tea|iftar|sehri|lunch)|tonight|dinner ideas?|tea tonight|tarkeeb|tareeqa|tariqa|nuskha)\b|ترکیب|ترکيب|طریقہ|بنا|پکا|وصفة|طبخ|রেসিপি|রান্না|বানা|रेसिपी|बनाना|बनाऊ|पकाना|tarif|przepis|reteta|ricetta|receta|recette|receita/i;
  const PRICE_Q = /\b(price|prices|how much|kitna|kitne|koto|dam|cost|rate|stock|deliver|delivery|order|slot)\b|قیمت|دام|দাম|কত/i;
  function chatReply(text) {
    const intent = COOK_INTENT.test(text);
    if (PRICE_Q.test(text) && !intent) return null;
    const res = search(text);
    const n = res.serves || 0;
    if (res.lamb && (intent || res.serves || res.tokens.some((w) => !GENERIC.has(w)))) return { t: CT('ck.noLamb'), cook: { ids: (res.items.length ? res.items.map((x) => x.r.id) : C.LAMB_ALT).slice(0, 4), n } };
    if (res.items.length && res.sure && (res.items.length === 1 || res.items[0].score > (res.items[1].score * 1.25) || res.serves || intent)) return { t: CT('ck.chatOne'), cook: { id: res.items[0].r.id, n: n || res.items[0].r.serves } };
    if (res.items.length && (intent || res.sure || res.have)) return { t: res.have ? CT('ck.youHave') : CT('ck.chatPick'), cook: { ids: res.items.slice(0, 5).map((x) => x.r.id), n } };
    if (intent && res.tokens.length) return { t: CT('ck.aiBusy'), cook: { ai: text, n: n || 4 } };
    return null;
  }
  function chatCard(m, opts) {
    opts = opts || {};
    const close = () => { if (innerWidth < 960 && root.NFChat && root.NFChat.close) root.NFChat.close(); };
    if (m.ids) {
      return el('div', { class: 'ck-chatlist' }, m.ids.map(get).filter(Boolean).map((r) => el('a', { class: 'ck-mini', href: '#/cook/' + r.id + (m.n ? '?n=' + m.n : ''), onclick: close },
        photo(r, 400), el('b', { dir: 'auto' }, nameOf(r)), el('small', null, mins(r.mins) + ' · ' + CT('ck.perHead', { x: money(costPP(r)) })))));
    }
    const c = el('div', { class: 'ck-chat' });
    if (m.ai) {
      const draw = (rec) => {
        c.textContent = '';
        const n = m.n || 4; const pl = aiPlan(rec, n);
        const tot = pl.items.reduce((a, x) => a + x.total, 0);
        c.append(el('div', { class: 'ck-cb' }, el('span', { class: 'ck-pill ai' }, CT('ck.aiTag')), el('b', { class: 'ck-cn', dir: 'auto' }, rec.title || m.ai), rec.pitch ? el('small', { dir: 'auto' }, rec.pitch) : null,
          el('ul', { class: 'ck-cl' }, pl.items.map((x) => el('li', null, el('span', { dir: 'auto' }, chatLine(x)), el('b', { class: 'num' }, money(x.total))))),
          pl.items.length ? el('button', { type: 'button', class: 'btn sm', style: 'width:100%;margin-top:8px', onclick: (e) => { addAll(pl, new Set(), n, e.currentTarget); e.currentTarget.textContent = '✓ ' + CT('ck.addedShort'); } }, CT('ck.addAll', { x: money(tot) })) : null,
          el('a', { class: 'lnk', href: '#/cook/ai?q=' + encodeURIComponent(m.ai) + '&n=' + n, onclick: close }, CT('ck.full') + ' →')));
      };
      if (m.res) draw(m.res);
      else {
        c.append(el('div', { class: 'ck-loading sm' }, el('span', { class: 'ck-ai-ic spin', html: ICO.spark, 'aria-hidden': 'true' }), el('small', null, CT('ck.aiBusy'))));
        askAI(m.ai, m.n || 4).then((rec) => { m.res = rec; try { A().save(); } catch (e) {} draw(rec); })
          .catch(() => { c.textContent = ''; c.append(el('small', null, CT('ck.aiErr')), el('a', { class: 'lnk', href: '#/cook?q=' + encodeURIComponent(m.ai), onclick: close }, ' ' + CT('ck.book') + ' →')); });
      }
      return c;
    }
    const r = get(m.id); if (!r) return null;
    let n = m.n || r.serves;
    const draw = () => {
      c.textContent = '';
      const pl = plan(r, n, priceOf); const skip = new Set(r.n.map((it, i) => (it[2] && it[2].have ? i : -1)).filter((i) => i >= 0));
      const tot = pl.items.reduce((a, x, i) => a + (x.ok && !skip.has(i) ? x.total : 0), 0);
      c.append(photo(r, 600), creditEl(r),
        el('div', { class: 'ck-cb' },
          el('div', { class: 'ck-crow' }, el('b', { class: 'ck-cn', dir: 'auto' }, nameOf(r)),
            el('div', { class: 'step sm' }, el('button', { type: 'button', 'aria-label': CT('ck.less'), onclick: () => { n = Math.max(1, n - 1); m.n = n; draw(); } }, '−'), el('b', { class: 'num' }, n), el('button', { type: 'button', 'aria-label': CT('ck.more'), onclick: () => { n = Math.min(200, n + 1); m.n = n; draw(); } }, '+'))),
          el('small', { class: 'mut' }, CT('ck.serves', { n }) + ' · ' + mins(r.mins)),
          el('ul', { class: 'ck-cl' }, pl.items.filter((x, i) => x.ok && !skip.has(i)).map((x) => el('li', null, el('span', { dir: 'auto' }, chatLine(x)), el('b', { class: 'num' }, money(x.total))))),
          pl.batches ? el('small', { class: 'ck-left' }, CT('ck.batches', { n, b: pl.batches })) : null,
          el('button', { type: 'button', class: 'btn sm', style: 'width:100%;margin-top:8px', onclick: (e) => { addAll(pl, skip, n, e.currentTarget); e.currentTarget.textContent = '✓ ' + CT('ck.addedShort'); } }, CT('ck.addAll', { x: money(tot) })),
          el('a', { class: 'lnk', href: '#/cook/' + r.id + '?n=' + n, onclick: close }, CT('ck.full') + ' →')));
    };
    draw(); return c;
  }

  /* ===================== Part 3 · trade chat ===================== */
  const TP = (id) => (root.NFT && root.NFT.products || []).find((p) => p.id === id);
  function tradeCatalogue() { return (root.NFT && root.NFT.products || []).filter((p) => ['poultry', 'pepes', 'frozen', 'sauce', 'bread', 'misc'].includes(p.c)).map((p) => p.id + ' | ' + p.n + ' | ' + p.d + ' | £' + p.p).join('\n'); }
  /* per-portion cost for a takeaway: only lines on the trade list */
  function tradePlan(r, n) {
    const items = [], cup = cupboard(r, n);
    r.n.forEach(([id, amt, o]) => {
      const tid = C.TRADE[id]; const tp = tid && TP(tid);
      const need = scale(amt, r.serves, n, (o && o.s) || (C.PACK[id] && C.PACK[id].s) || 'l');
      const pk = C.PACK[id] || {};
      if (!tp) { const rp = P(id); cup.push({ name: rp ? rp.en.replace(/\s*\d.*$/, '') : id, txt: pk.k === 'pc' ? String(Math.ceil(need)) : fmtMass(need, pk.u === 'ml' ? 'ml' : 'g'), mode: 'l' }); return; }
      let cost = 0, txt;
      if (tp.u === 'kg' || tp.u === 'l') { const g = pk.k === 'pc' ? need * 100 : need; cost = tp.p / tp.w * g / 1000; txt = fmtMass(g, tp.u === 'l' ? 'ml' : 'g'); }
      else { const pcs = Math.ceil(need - 0.15); cost = tp.p / tp.w * pcs; txt = pcs + ' pcs'; }
      items.push({ tp, txt, cost });
    });
    return { items, cup, per: items.reduce((a, x) => a + x.cost, 0) / n };
  }
  const TRADE_INTENT = /\b(recipes?|what (can|could|should) (i|we) (make|cook|sell|put on)|ideas?|dish(es)?|menu idea|new item|special|how (do|to) (i )?(make|cook)|bana|banana|pakana)\b|ترکیب|بنا/i;
  function trade(text) {
    if (!root.NFT) return null;
    const intent = TRADE_INTENT.test(text);
    if (!intent) return null;
    const res = search(text, { filter: (r) => r.n.some(([id]) => C.TRADE[id] && TP(C.TRADE[id])) });
    let list = res.items.map((x) => x.r);
    if (!list.length && !res.tokens.length) list = ['chicken-shawarma', 'peri-chicken-wrap', 'chicken-karahi', 'chicken-burger', 'seekh-kebab-curry', 'loaded-fries'].map(get).filter(Boolean);
    if (!list.length) return null;
    list = list.slice(0, 4);
    const node = el('div', { class: 'ck-trade' });
    list.forEach((r) => {
      let n = 10; const d = el('details', { class: 'ck-td' });
      const body = el('div', { class: 'ck-tb' });
      const sum = el('summary', null, photo(r, 300, 'sm'), el('span', null, el('b', null, r.en), el('small', null, '')));
      const draw = () => {
        const tp = tradePlan(r, n);
        sum.querySelector('small').textContent = '≈ £' + tp.per.toFixed(2) + ' a portion in Nasons stock · ' + mins(r.mins);
        body.textContent = '';
        body.append(el('div', { class: 'ck-crow' }, el('small', null, 'Portions'), el('div', { class: 'step sm' }, el('button', { type: 'button', 'aria-label': 'Fewer', onclick: () => { n = Math.max(1, n - (n > 10 ? 10 : 1)); draw(); } }, '−'), el('b', { class: 'num' }, n), el('button', { type: 'button', 'aria-label': 'More', onclick: () => { n = Math.min(500, n + (n >= 10 ? 10 : 1)); draw(); } }, '+'))),
          el('b', { class: 'ck-tl' }, 'From Nasons'), el('ul', { class: 'ck-cl' }, tp.items.map((x) => el('li', null, el('span', null, x.tp.n + ' · ' + x.txt), el('b', { class: 'num' }, '£' + x.cost.toFixed(2))))),
          el('b', { class: 'ck-tl' }, 'Your own stock (not from Nasons)'), el('ul', { class: 'ck-cl' }, tp.cup.map((c) => el('li', null, el('span', null, c.name), el('b', null, c.txt)))),
          el('b', { class: 'ck-tl' }, 'Method'), el('ol', { class: 'ck-steps' }, r.s.map((s) => el('li', null, s))),
          el('small', { class: 'mut' }, 'Costs use your trade prices for the meat and sauces only. ' + (C.PHOTO[r.id] ? 'Photo: Unsplash.' : '')));
      };
      draw(); d.append(sum, body); node.append(d);
    });
    const t = res.lamb ? 'We have no fresh lamb at the moment, so here are dishes that sell just as well from what we stock. Tap one for quantities and cost per portion.'
      : 'Here are dishes you can make from Nasons stock. Tap one for quantities, method and cost per portion.';
    return { text: t, node };
  }

  Object.assign(root.NFCook, { view, chatReply, chatCard, trade, CT, photoOf, imgURL });
})(typeof window !== 'undefined' ? window : globalThis);

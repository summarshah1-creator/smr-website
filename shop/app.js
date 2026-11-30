(function () {
'use strict';
const C = window.SHOP_CONFIG;
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('smrshop-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('smrshop-' + k, JSON.stringify(v)); } catch (e) { } }
};
let INDEX = null; const PROD = {}; let PENDING_DESIGN = null;
const ART = {};   // in-memory artwork: lineId or product id -> { art (proof + mock-up picture), files }
let basket = store.get('basket', []);

/* ---------------- money ---------------- */
function sell(cost) {
  if (!C.markup) return cost;            // preview: cost price
  const v = C.markup.type === 'percent' ? cost * (1 + C.markup.value / 100) : cost * C.markup.value;
  return Math.ceil(v);                   // whole pounds, never .99 / .90
}
function money(v) { return '£' + (C.markup ? Number(v).toLocaleString('en-GB', { maximumFractionDigits: 0 }) : Number(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })); }
/* ---------------- dates ---------------- */
const HOL = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-04-02', '2027-04-05', '2027-05-03', '2027-05-31', '2027-08-30'];
const isWD = d => d.getDay() % 6 !== 0 && !HOL.includes(iso(d));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function nextWD(d) { const x = new Date(d); do { x.setDate(x.getDate() + 1); } while (!isWD(x)); return x; }
function addWD(n, from) { let d = from ? new Date(from) : new Date(); for (let k = 0; k < n; k++) d = nextWD(d); return d; }
// When an option arrives if ordered (and artwork approved) now, and the deadline to get that date.
function when(e, now = new Date()) {
  const cut = e[4] - (C.cutoffBufferHours || 0);
  let start = new Date(now); start.setHours(0, 0, 0, 0);
  const h = now.getHours() + now.getMinutes() / 60;
  if (!isWD(start) || h >= cut) start = nextWD(start);
  const deadline = new Date(start); deadline.setHours(Math.floor(cut), Math.round((cut % 1) * 60), 0, 0);
  return { arrive: addWD(e[0] + (C.extraDays || 0), start), deadline, key: iso(addWD(e[0] + (C.extraDays || 0), start)) };
}
const fmtT = d => { if (d.getHours() === 0 && d.getMinutes() === 0) return 'midnight'; const h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };
function fmtDeadline(d) {
  if (d.getHours() === 0 && d.getMinutes() === 0) { const y = new Date(d - 1); return 'midnight ' + fmtDeadline(y).replace(/^\S+ /, '').replace(/^today$/, 'tonight').replace(/^tomorrow$/, 'tomorrow night'); }
  const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0);
  const days = Math.round((x - t) / 864e5);
  return fmtT(d) + ' ' + (days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'on ' + d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }));
}
const fmtD = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const speedName = d => { const t = new Date(); t.setHours(0,0,0,0); let n = 0, x = new Date(t); while (iso(x) < iso(d)) { x = nextWD(x); n++; } return n <= 1 ? 'Next working day' : n + ' working days'; };
/* ---------------- toast ---------------- */
let tt; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2600); }
/* ---------------- data ---------------- */
async function index() { if (!INDEX) INDEX = await fetch('data/index.json').then(r => r.json()); return INDEX; }
async function product(id) { if (!PROD[id]) PROD[id] = await fetch('data/' + id + '.json').then(r => { if (!r.ok) throw new Error('missing'); return r.json(); }); return PROD[id]; }
// big products keep their prices in smaller files (per size, or size + pages); load the one we need
async function ensurePrices(p, sel) {
  if (!p.chunks) return;
  const f = p.chunks.files[p.opts.slice(0, p.chunks.n).map(o => sel[o]).join('|')];
  if (!f) return; p._got = p._got || {};
  if (!p._got[f]) p._got[f] = fetch('data/' + f).then(r => { if (!r.ok) throw new Error('missing'); return r.json(); }).then(part => Object.assign(p.prices, part));
  await p._got[f];
}
// One photo per product, chosen to match the selected size. 'wall'/'table' are drawn to real scale.
const SCENES_FOR = {
  'flyers': s => s.Size === 'DL' ? 'dl' : /^(A5|A6|A7)$/.test(s.Size) ? 'a5' : /^(A4|A3)$/.test(s.Size) ? 'a4' : 'table',
  'business-cards': () => 'bc',
  'posters': () => 'wall',
  'roller-banners': () => 'roll',
  'pvc-banners': s => { const m = sizeMM(s, 'pvc-banners'); const r = m ? m[0] / m[1] : 2; return r > 1.85 && r < 2.45 ? 'pvc' : 'wall'; }, 'stickers': () => 'sticker', 'table-talkers': s => s.Size === 'A6' ? 'talker' : 'table',
  'folded-leaflets': () => 'table', 'booklets': () => 'table', 'postcards': () => 'table', 'letterheads': () => 'table',
  'compliment-slips': () => 'table', 'ncr-pads': () => 'table', 'menus': () => 'table', 'greeting-cards': () => 'table',
  'presentation-folders': () => 'table'
};
const PREFER = ['A5', '85 x 55 mm', 'A2', 'Standard', '800 x 2000 mm', '150gsm Silk', '400gsm Silk', '170gsm Gloss', 'Double sided', 'No lamination', 'Square corners', 'Half fold', '130gsm Silk', '8 pages', 'Self cover', '120gsm', '2-part', '50 sets per pad', '350gsm Silk', '2 x 1 m', '440gsm PVC', 'Hemmed with eyelets', 'Glued', 'Matt lamination'];
function unitName(p, st) {
  if (p.id === 'ncr-pads' && st && st.sel && /^Loose/.test(st.sel['Sets per pad'] || '')) return 'NCR sets';
  return p.name.replace(/\b(?!NCR|PVC)([A-Z])([a-z]+)/g, (m, a, b) => a.toLowerCase() + b);
}
const PREFER_BY = { postcards: ['A6', '350gsm Silk', 'Double sided'], 'greeting-cards': ['A6', '350gsm Silk', 'Single sided'], 'presentation-folders': ['A4', 'Glued', 'Single sided'], 'ncr-pads': ['A4', '50 sets per pad'], menus: ['A4', 'Half fold', '250gsm Silk', 'Double sided'], 'folded-leaflets': ['A4', 'C-fold (roll fold)', '130gsm Silk'], booklets: ['A5', '8 pages', '130gsm Silk', 'Self cover'], letterheads: ['120gsm', 'Single sided'], 'compliment-slips': ['120gsm', 'Single sided'], 'pvc-banners': ['2 x 1 m', '440gsm PVC', 'Hemmed with eyelets'], 'table-talkers': ['A6'] };
/* ---------------- size maths ---------------- */
const ISO = { A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148], A7: [74, 105], DL: [99, 210], B0: [1000, 1400], B1: [707, 1000], B2: [500, 707], 'A4 Slim': [99, 297], 'A5 Slim': [74, 210] };
function sizeMM(sel, pid) {
  const FIXED = { 'business-cards': '85 x 55 mm', letterheads: 'A4', 'compliment-slips': 'DL' };
  const s = sel.Size || sel['Flat size'] || FIXED[pid] || '';
  if (pid === 'presentation-folders') return { A4: [220, 310], A5: [153, 215], DL: [104, 215] }[s] || null;
  let mm = s.match(/^([\d.]+) x ([\d.]+) m$/); if (mm) return [mm[1] * 1000, mm[2] * 1000];
  if (ISO[s]) return ISO[s];
  let m = s.match(/^(A[0-4]) Strip/); if (m) { const [a, b] = ISO[m[1]]; return [a / 2, b]; }
  m = s.match(/Square (\d+)/); if (m) return [+m[1], +m[1]];
  m = s.match(/(\d+) x (\d+) mm/); if (m) return [+m[1], +m[2]];
  m = s.match(/(\d+) (?:in )?x (\d+) in/); if (m) return [m[1] * 25.4, m[2] * 25.4];
  return null;
}
/* ---------------- basket ---------------- */
function saveBasket() { store.set('basket', basket); badge(); }
function badge() { const n = basket.length, b = $('#basket-count'); b.hidden = !n; b.textContent = n; }
function candidates(line) {
  // cheapest entry per supplier that arrives in time
  const by = {};
  for (const e of line.entries) { const [d, c, sup, id] = e; if (when(e).key <= line.days && (!by[sup] || c < by[sup][1])) by[sup] = e; }
  if (!Object.keys(by).length) { // chosen date no longer possible (cut-off passed): fall back to the earliest arrival
    const soon = line.entries.map(e => when(e).key).sort()[0];
    for (const e of line.entries) if (when(e).key === soon && (!by[e[2]] || e[1] < by[e[2]][1])) by[e[2]] = e;
    line.late = true;
  }
  return Object.values(by).sort((a, b) => a[1] - b[1]);
}
// Supplier delivery, as SMR pays it. A supplier with bundle:true charges once per order; otherwise each item is costed on its own.
function lineFee(s, cost) {
  const r = C.delivery[s] || { fee: 0 }; let f = r.fee || 0;
  if (r.freeOverExVat && cost / 1.2 >= r.freeOverExVat) f = 0;
  if (r.freeOverIncVat && cost >= r.freeOverIncVat) f = 0;
  return f;
}
const groupFee = (s, sub) => sub > 0 ? lineFee(s, sub) : 0;
// delivery charge carried by each line (bundle suppliers: the whole charge sits on that supplier's first line)
function perFees(pick) {
  const per = pick.map(() => 0), subs = {}, first = {};
  pick.forEach((e, i) => { const s = e[2], r = C.delivery[s] || {}; if (r.bundle) { subs[s] = (subs[s] || 0) + e[1]; if (first[s] == null) first[s] = i; } else per[i] = lineFee(s, e[1]); });
  for (const s in subs) per[first[s]] = groupFee(s, subs[s]);
  return per;
}
// Cheapest Print Online makes every item in one order at the same turnaround: use the fastest one any line needs.
function harmonise(lines, pick) {
  const ps = pick.slice(), idx = ps.map((e, i) => e[2] === 'CPO' ? i : -1).filter(i => i >= 0);
  if (idx.length < 2) return ps;
  const T = Math.min(...idx.map(i => ps[i][0]));
  for (const i of idx) if (ps[i][0] !== T) {
    let b = null; for (const e of lines[i].entries) if (e[2] === 'CPO' && e[0] === T && (!b || e[1] < b[1])) b = e;
    if (!b) return null; ps[i] = b;
  }
  return ps;
}
function route(lines) {
  // choose a supplier per line to minimise item cost + supplier delivery charges
  const cands = lines.map(candidates);
  let best = null; const pick = new Array(lines.length);
  const total = () => {
    const ps = harmonise(lines, pick); if (!ps) return null;
    const per = perFees(ps); let items = 0, del = 0; const fees = {};
    ps.forEach((e, i) => { items += e[1]; del += per[i]; fees[e[2]] = (fees[e[2]] || 0) + per[i]; });
    return { items, del, fees, per, pick: ps };
  };
  let n = 0;
  (function rec(i) {
    if (n > 20000) return;
    if (i === lines.length) { n++; const t = total(); if (t && (!best || t.items + t.del < best.items + best.del - 1e-9)) best = t; return; }
    for (const c of cands[i].slice(0, 4)) { pick[i] = c; rec(i + 1); }
  })(0);
  return best;
}
// Parcels: suppliers that send an order together (Banana Print, CPO, EE) arrive on their slowest item's date.
function parcels(R) {
  const g = []; const by = {};
  R.pick.forEach((e, i) => {
    const r = C.delivery[e[2]] || {}; const w = when(e).arrive;
    if (r.together) { if (!by[e[2]]) { by[e[2]] = { idx: [], arrive: w }; g.push(by[e[2]]); } by[e[2]].idx.push(i); if (w > by[e[2]].arrive) by[e[2]].arrive = w; }
    else g.push({ idx: [i], arrive: w });
  });
  return g;
}
const lineArrive = (R, i) => parcels(R).find(p => p.idx.includes(i)).arrive;
// a line rides along with another line's delivery (no charge of its own although its supplier normally charges)
const bundled = (R, i) => R.per[i] === 0 && (C.delivery[R.pick[i][2]] || {}).bundle && lineFee(R.pick[i][2], R.pick[i][1]) > 0;
// what one option costs SMR on the product page: item + the delivery it adds to the current basket
function addCost(e, BX) {
  const s = e[2], r = C.delivery[s] || {};
  if (!r.bundle || !BX) return { c: e[1] + lineFee(s, e[1]), bundle: false };
  const sub = BX.subs[s] || 0;
  const add = groupFee(s, sub + e[1]) - groupFee(s, sub);
  return { c: e[1] + add, bundle: sub > 0 && add < lineFee(s, e[1]) - 1e-9 };
}
function basketCtx(skipId) {
  const L = basket.filter(l => l.id !== skipId); if (!L.length) return null;
  const R = route(L); if (!R) return null;
  const subs = {}, names = {};
  R.pick.forEach((e, i) => { subs[e[2]] = (subs[e[2]] || 0) + e[1]; (names[e[2]] = names[e[2]] || []).push(L[i].name.toLowerCase()); });
  return { subs, names };
}
function lineSpec(l) { return Object.entries(l.sel).map(([k, v]) => v).join(' · '); }
/* ---------------- views ---------------- */
async function viewHome() {
  const ix = await index();
  const cats = [...new Set(ix.products.map(p => p.cat))];
  app.innerHTML = `
  <section class="hero">
    <span class="eyebrow" style="color:#bff59a;-webkit-text-fill-color:#bff59a">SMR Graphics &amp; Print</span>
    <h1>Print for your business, done properly</h1>
    <p>Pick your product, upload your design and see it on the real thing before you pay. Your file is checked straight away, with a free spelling and grammar check, and nothing is printed until you approve your proof.</p>
    <a class="btn" href="#/products">Browse products</a>
    <ul class="ticks"><li>See your design in action</li><li>Instant proof</li><li>Free spelling &amp; grammar check</li></ul>
  </section>
  <section class="section center"><h2>Shop by category</h2>
    <nav class="cat-row" aria-label="Categories">${cats.map(c => `<a href="#/products/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</nav></section>
  <section class="section"><h2 class="center">Best sellers</h2><div class="grid">${ix.products.map(cardHTML).join('')}</div></section>
  <section class="section">${designTile('home').replace('</div></aside>', '<a class="btn" href="#/products">Choose a product to start</a></div></aside>')}</section>`;
}
function cardHTML(p) {
  return `<a class="card" href="#/p/${p.id}"><img src="img/p-${p.img}.webp" alt="" loading="lazy" width="400" height="400"><div class="b"><h3>${esc(p.name)}</h3><div class="from">From <b>${money(sell(p.from))}</b></div></div></a>`;
}
async function viewProducts(cat) {
  const ix = await index(); cat = cat ? decodeURIComponent(cat) : '';
  const cats = [...new Set(ix.products.map(p => p.cat))];
  const list = ix.products.filter(p => !cat || p.cat === cat);
  app.innerHTML = `<div class="center"><h1>${esc(cat || 'All products')}</h1></div>
  <nav class="cat-row" aria-label="Categories"><a href="#/products" class="${cat ? '' : 'on'}">All</a>${cats.map(c => `<a href="#/products/${encodeURIComponent(c)}" class="${c === cat ? 'on' : ''}">${esc(c)}</a>`).join('')}</nav>
  <div class="grid">${list.map(cardHTML).join('')}</div>
  <section class="section">${designTile('home').replace('</div></aside>', '<p class="dt-s" style="margin-top:8px">Pick a product above, then choose “Design it for me”.</p></div></aside>')}</section>`;
}
/* ---------- product page ---------- */
async function viewProduct(id) {
  let p; try { p = await product(id); } catch (e) { app.innerHTML = '<div class="empty"><h1>Product not found</h1><a href="#/products">See all products</a></div>'; return; }
  const keys = (p.keys || Object.keys(p.prices)).map(k => k.split('|'));
  const st = { sel: {}, qty: null, days: null, art: ART[id] ? ART[id].art : null, files: ART[id] ? ART[id].files : null, proof: null, artMode: 'upload', scene: 0, brief: {} };
  if (PENDING_DESIGN === id) { st.artMode = 'design'; PENDING_DESIGN = null; }
  // default selection
  const pref = PREFER_BY[id] || [];
  const score = k => k.reduce((a, v) => a + (pref.includes(v) ? 3 : 0) + (PREFER.includes(v) ? 1 : 0), 0);
  const def = keys.slice().sort((a, b) => score(b) - score(a))[0];
  p.opts.forEach((o, i) => st.sel[o] = def[i]);
  const valid = (sel) => keys.some(k => p.opts.every((o, i) => k[i] === sel[o]));
  function choose(o, v) {
    st.sel[o] = v;
    if (!valid(st.sel)) {
      // keep this choice, fix the others to the closest valid combination
      const i0 = p.opts.indexOf(o);
      const m = keys.filter(k => k[i0] === v).sort((a, b) => p.opts.filter((oo, i) => a[i] === st.sel[oo]).length > p.opts.filter((oo, i) => b[i] === st.sel[oo]).length ? -1 : 1)[0];
      p.opts.forEach((oo, i) => st.sel[oo] = m[i]);
    }
    st.qty = null;
    if (st.files) reproof(); else render();
  }
  async function reproof() {
    const had = st.proof && st.proof.status === 'approved';
    const A = await makeProof(st.files, p.id, st.sel, p.name);
    if (A) { st.art = A; st.proof = null; ART[p.id] = { art: A, files: st.files }; Proof.spell(A.job, { product: p.name, size: st.sel.Size || st.sel['Flat size'] || '' }, () => { A.job._rerender && A.job._rerender(); if (st.art === A) render(); }); if (had) toast('You changed the options, so we’ve checked your artwork again. Please approve the new proof.'); }
    render();
  }
  const key = () => p.opts.map(o => st.sel[o]).join('|');
  function table() { return p.prices[key()] || {}; }
  const BX = basketCtx();
  const eff = e => addCost(e, BX);
  function cell(t, q, d) { let b = null; for (const e of t[q] || []) { const w = when(e); if (w.key <= d && (!b || eff(e).c < eff(b).c || (eff(e).c === eff(b).c && w.deadline > when(b).deadline))) b = e; } return b; }
  let rid = 0;
  async function render() {
    const my = ++rid; await ensurePrices(p, st.sel); if (my !== rid) return;
    const t = table(); const qs = Object.keys(t).map(Number).sort((a, b) => a - b);
    const ds = [...new Set(qs.flatMap(q => t[q].map(e => when(e).key)))].sort();
    if (!st.qty || !t[st.qty]) st.qty = qs.find(q => q >= (id === 'roller-banners' || id === 'posters' ? 1 : 250)) || qs[0];
    if (!st.days || !ds.includes(st.days)) st.days = ds[ds.length - 1];
    const cur = cell(t, st.qty, st.days);
    const W = cur ? when(cur) : null;
    // a later order-by time for the same arrival date (usually a bit dearer)
    let later = null; if (cur) for (const e of t[st.qty]) { const w = when(e); if (w.key <= st.days && w.deadline > W.deadline && (!later || eff(e).c < eff(later).c)) later = e; }
    const dt = k => new Date(k + 'T12:00:00');
    const mm = sizeMM(st.sel, id);
    st.sp = Proof.spec(id, st.sel, mm, p.name);
    const aspect = mm ? mm[0] / mm[1] : 1;
    app.innerHTML = `
    <div class="crumb"><a href="#/products">Products</a> › <a href="#/products/${encodeURIComponent(p.cat)}">${esc(p.cat)}</a> › ${esc(p.name)}</div>
    <div class="pp">
      <div class="gallery">
        <div class="main" id="g-main"></div>
        <div class="thumbs" id="g-thumbs"></div>
        <div class="see"><b>See it in action</b><p>Upload your design below and it appears on the real product straight away.</p>
          <button class="btn small ghost" id="go-upload" type="button">Upload my design</button>
          ${st.art && st.art.img ? '<button class="btn small" id="dl-mock" type="button" style="margin-left:6px">Download mock-up</button>' : ''}</div>
      </div>
      <div>
        <h1>${esc(p.name)}</h1>
        <p class="lede" style="margin-left:0">${esc(p.blurb)}</p>
        ${p.opts.map((o, i) => `<div class="opt"><span class="ol">${esc(o)}</span><div class="chips" role="group" aria-label="${esc(o)}">${p.values[i].map(v => {
          const test = { ...st.sel, [o]: v }; const ok = valid(test);
          return `<button type="button" data-o="${esc(o)}" data-v="${esc(v)}" class="${st.sel[o] === v ? 'on' : ''}" ${ok ? '' : 'data-x="1" title="Not available with your other choices: picking it changes them"'} aria-pressed="${st.sel[o] === v}">${esc(v)}</button>`;
        }).join('')}</div></div>`).join('')}
        <div class="opt"><span class="ol">Quantity and delivery</span>
          <div class="qwrap"><table class="qtable"><thead><tr><th>Qty</th>${ds.map(d => `<th>${fmtD(dt(d))}<small>${speedName(dt(d))}</small></th>`).join('')}</tr></thead>
          <tbody>${qs.map(q => `<tr><th>${q.toLocaleString('en-GB')}</th>${ds.map(d => { const e = cell(t, q, d); if (!e) return '<td class="na">–</td>'; const x = eff(e); return `<td><button type="button" data-q="${q}" data-d="${d}" class="${q === st.qty && d === st.days ? 'on' : ''}${x.bundle ? ' bdl' : ''}" aria-label="${q} for ${money(sell(x.c))}${x.bundle ? ', bundle price' : ''}, arrives ${fmtD(dt(d))}">${money(sell(x.c))}${x.bundle ? '<i class="btag">Bundle price</i>' : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
          <p class="hint" style="font-size:13px;color:var(--mut);margin:6px 0 0">Free UK mainland delivery on every order. Arrival dates are for orders with artwork approved by the time shown. ${C.markup ? '' : '<b>Prices shown are cost prices (preview).</b>'}</p>
          ${cur && eff(cur).bundle ? `<p class="bnote">Bundle price: ships together with the ${esc(BX.names[cur[2]].join(' and '))} in your basket.</p>` : ''}
        </div>
        ${artBox()}
        <div class="buy"><div class="row"><div><div class="price">${cur ? money(sell(eff(cur).c)) : '–'}${cur && eff(cur).bundle ? '<i class="btag">Bundle price</i>' : ''}<small>${st.qty ? st.qty.toLocaleString('en-GB') : ''} ${esc(unitName(p, st))}${C.vatRegistered ? ' + VAT' : ' · no VAT to add'}</small></div>
          <div class="arrive">Arrives <b>${W ? fmtD(W.arrive) : ''}</b></div></div>
          ${W ? `<div class="deadline" role="note"><b>Order and approve your artwork by ${fmtDeadline(W.deadline)}</b> to get this price and delivery by ${fmtD(W.arrive)}.${later ? ` <span>Need a little longer? Order by ${fmtDeadline(when(later).deadline)} for ${money(sell(eff(later).c))}, same delivery date.</span>` : ''}${st.artMode !== 'upload' || !st.art ? ' <span>Dates start once your artwork is approved, so the sooner the better.</span>' : ''}</div>` : ''}
          <button class="btn green" id="add" type="button" ${cur ? '' : 'disabled'}>Add to basket</button></div>
          ${cur && !C.markup ? `<details class="costs"><summary>Cost breakdown (preview only)</summary><table><tr><td>Cheapest supplier</td><td>${esc(C.delivery[cur[2]].name)}</td></tr><tr><td>Price ID</td><td>${esc(cur[3])}</td></tr><tr><td>Supplier cut-off</td><td>${fmtT(when(cur).deadline)}${C.cutoffBufferHours ? ' (incl. ' + C.cutoffBufferHours + 'h buffer)' : ''}</td></tr><tr><td>Your cost inc VAT</td><td>£${cur[1].toFixed(2)} + delivery £${(eff(cur).c - cur[1]).toFixed(2)}</td></tr><tr><td>Other suppliers</td><td>${(t[st.qty] || []).filter(e => when(e).key <= st.days && e[2] !== cur[2]).map(e => C.delivery[e[2]].name + ' £' + e[1].toFixed(2)).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'none for this date'}</td></tr></table></details>` : ''}
        </div>
        <div class="desc">${productInfo(p, st.sel, mm)}</div>
      </div>
    </div>`;
    // gallery: one scene that matches the selection
    const gm = $('#g-main'), th = $('#g-thumbs'); th.hidden = true;
    const scene = (SCENES_FOR[id] || (() => null))(st.sel);
    const artSrc = st.art && st.art.url ? st.art.url : await sampleArt(p, st.sel, mm || [210, 297]);
    if (!document.body.contains(gm)) return;
    let stageEl;
    if (scene && Mockup.FLAT[scene]) stageEl = await Mockup.flatStage(scene, artSrc, (mm || [210, 297])[0], (mm || [210, 297])[1]);
    else if (scene) stageEl = await Mockup.stage(scene, artSrc, aspect);
    else stageEl = Object.assign(document.createElement('img'), { src: 'img/p-' + p.img + '.webp', alt: p.name });
    gm.innerHTML = ''; gm.appendChild(stageEl);
    // events
    app.querySelectorAll('.chips button').forEach(b => b.onclick = () => choose(b.dataset.o, b.dataset.v));
    app.querySelectorAll('.qtable td button').forEach(b => b.onclick = () => { st.qty = +b.dataset.q; st.days = b.dataset.d; render(); });
    $('#go-upload').onclick = () => { st.artMode = 'upload'; render(); setTimeout(() => { const f = $('#art-file'); f && f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); };
    const dm = $('#dl-mock'); if (dm) dm.onclick = () => { if (stageEl._canvas) Mockup.flatDownload(stageEl, 'my-' + p.id + '-mock-up.jpg'); else Mockup.download(scene, st.art.img, aspect, 'my-' + p.id + '-mock-up.jpg'); };
    wireArt(p, st, mm, render);
    $('#add').onclick = async () => {
      if (st.artMode === 'design' && !briefOK(st)) { toast('Please fill in the design brief'); const e = $('#brief'); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const lid = 'L' + Date.now().toString(36);
      const up = st.artMode === 'upload' && st.art;
      if (up) { ART[lid] = { art: st.art, files: st.files }; await Proof.saveFiles(lid, st.files); }
      if (st.artMode === 'design' && st.briefFiles) await Proof.saveFiles(lid + '-brief', st.briefFiles);
      basket.push({ id: lid, pid: p.id, name: p.name, img: p.img, sel: { ...st.sel }, qty: st.qty, days: st.days, entries: t[st.qty], artMode: st.artMode === 'upload' && !st.art ? 'later' : st.artMode,
        art: up ? { name: st.art.name, type: st.art.type, w: st.art.w, h: st.art.h, dpi: st.art.dpi, thumb: st.art.thumb, hash: st.art.job.hash, issues: Proof.needsDecision(st.art.job).length } : null,
        proof: up ? st.proof : null, brief: st.artMode === 'design' ? { ...st.brief, mode: st.brief.mode || (st.files ? 'improve' : 'new'), current: st.files ? st.files.map(f => f.name) : (st.brief.cur || []) } : null });
      saveBasket();
      toast(up && !st.proof ? 'Added. Please approve your proof before you check out.' : 'Added to your basket'); location.hash = '#/basket';
    };
  }
  function artBox() {
    const m = st.artMode, A = st.art;
    return `<div class="art-box" id="artbox"><h3>Your artwork</h3>
      <label class="radio ${m === 'upload' ? 'on' : ''}"><input type="radio" name="am" value="upload" ${m === 'upload' ? 'checked' : ''}><div><b>Upload my design now</b><span>PDF, JPG or PNG. We check it straight away and show you a proof, with a free spelling &amp; grammar check.</span></div></label>
      ${m === 'upload' ? `<div class="drop" id="drop"><input type="file" id="art-file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" class="sr">
        ${A ? proofCard(A, st.proof, 'pp') : `<label for="art-file" class="btn small">Choose file</label><div style="font-size:13px;color:var(--mut);margin-top:6px">or drag it here${st.sp && st.sp.sides === 2 ? '. Printed both sides? Choose the front and back together, or one PDF with both pages.' : ''}</div>`}</div>` : ''}
      <label class="radio ${m === 'later' ? 'on' : ''}"><input type="radio" name="am" value="later" ${m === 'later' ? 'checked' : ''}><div><b>Upload after ordering</b><span>We’ll email you a link to send your file. Your delivery date starts once you approve the proof.</span></div></label>
      <label class="radio ${m === 'design' ? 'on' : ''}"><input type="radio" name="am" value="design" ${m === 'design' ? 'checked' : ''}><div><b>Design it for me</b><span>${esc(C.designService.note)}</span></div></label>
      ${m === 'design' ? briefForm() : ''}
    </div>
    ${m !== 'design' ? designTile('product') : ''}`;
  }
  function briefForm() {
    const b = st.brief, f = (k, label, type = 'text', hint = '') => `<div class="field"><label for="b-${k}">${label}</label>${type === 'area' ? `<textarea id="b-${k}" data-b="${k}">${esc(b[k] || '')}</textarea>` : `<input id="b-${k}" data-b="${k}" type="${type}" value="${esc(b[k] || '')}">`}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
    const mode = b.mode || (st.files ? 'improve' : 'new');
    return `<div style="margin-top:10px" id="brief">
      <div class="bf-for">For: <b>${esc(p.name)}${st.sel.Size || st.sel['Flat size'] ? ' · ' + esc(st.sel.Size || st.sel['Flat size']) : ''}</b></div>
      <div class="seg" role="group" aria-label="What do you need?"><button type="button" data-bm="improve" class="${mode === 'improve' ? 'on' : ''}" aria-pressed="${mode === 'improve'}">Improve my design</button><button type="button" data-bm="new" class="${mode === 'new' ? 'on' : ''}" aria-pressed="${mode === 'new'}">Create a new design</button></div>
      ${mode === 'improve' ? `<div class="field"><label for="b-cur">Your current design</label>${st.files ? `<div class="hint" style="margin:0 0 6px">We’ll start from ${esc(st.files.map(f => f.name).join(', '))}.</div>` : ''}<input id="b-cur" type="file" multiple accept="image/*,.pdf,.ai,.eps,.svg">${(b.cur || []).length ? `<div class="hint">${esc(b.cur.join(', '))}</div>` : ''}</div>${(b.ideas || []).length ? `<div class="note info"><b>What we’d improve first</b><ul style="margin:6px 0 0;padding-left:18px">${b.ideas.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}` : ''}
      <p class="note info">Tell us what you need. Our designer will contact you to agree the design and the price before any work starts.</p>
      ${f('purpose', 'What is it for?', 'text', 'For example: grand opening, menu, event, new offer')}
      ${f('business', 'Business or organisation name')}
      ${f('front', 'Wording for the front', 'area', 'Headline, offer and main text, exactly as you want it to read')}
      ${f('back', 'Wording for the back (if double sided)', 'area')}
      ${f('contact', 'Contact details to include', 'area', 'Phone, email, website, address, social media handles')}
      <div class="field"><label for="b-files">Logo, photos or anything we should use</label><input id="b-files" type="file" multiple accept="image/*,.pdf,.ai,.eps,.svg"><div class="hint">${(b.files || []).length ? esc(b.files.join(', ')) : 'Optional. You can send them later too.'}</div></div>
      ${f('colours', 'Brand colours or a style you like', 'text', 'For example: green and black, clean and modern')}
      ${f('examples', 'Examples you like (links)', 'text')}
      ${f('deadline', 'When do you need it by?', 'date')}
      ${f('notes', 'Anything else?', 'area')}
    </div>`;
  }
  render();
}
function briefOK(st) { const b = st.brief; return (b.mode || (st.files ? 'improve' : 'new')) === 'improve' ? !!(b.business && (st.files || (b.cur || []).length)) : !!(b.purpose && b.business && b.front); }
/* ---------- proofs ---------- */
function proofState(pr) {
  if (!pr) return ['todo', 'Proof ready to check and approve'];
  if (pr.status === 'approved') return ['ok', `Proof approved by ${pr.by}`];
  if (pr.status === 'fix') return ['send', `We’ll fix ${pr.fixes.length === 1 ? 'one thing' : pr.fixes.length + ' things'} and send you a proof`];
  return ['send', 'We’ll check it and send you a proof'];
}
function proofCard(A, pr, where) {
  const [k, label] = proofState(pr); const J = A.job;
  const n = J ? Proof.needsDecision(J).length : 0;
  const sp = J ? J.spell.status : '';
  return `<div class="pcard ${k}">
    ${A.thumb ? `<img src="${A.thumb}" alt="">` : ''}
    <div class="pc-b"><b>${esc(A.name)}</b>
      <span class="pc-s">${k === 'ok' ? '✓ ' : ''}${esc(label)}</span>
      ${J ? `<span class="pc-n">${pr ? 'Checked' : n ? n + ' thing' + (n > 1 ? 's' : '') + ' to look at' : 'No problems found'} · ${sp === 'running' || sp === 'waiting' ? 'checking spelling…' : sp === 'done' ? 'spelling checked' : sp === 'error' ? 'spelling check unavailable' : 'spelling check on the live site'}</span>` : ''}
      <div class="pc-a"><button type="button" class="btn small ${k === 'todo' ? 'green' : 'ghost'}" data-proof="${where}">${k === 'todo' ? 'Check and approve your proof' : 'See your proof'}</button>${where === 'pp' ? '<label for="art-file" class="btn small ghost">Change file</label>' : ''}</div>
    </div></div>`;
}
function busy(t) { let el = $('#busy'); if (t == null) { el && el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'busy'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.innerHTML = `<div><span class="spin"></span>${esc(t)}</div>`; }
async function makeProof(files, pid, sel, name) {
  const sp = Proof.spec(pid, sel, sizeMM(sel, pid), name);
  busy('Checking your artwork…');
  try {
    const job = await Proof.analyse(files, sp, t => busy(t));
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = job.mock; });
    const tn = document.createElement('canvas'), k = 160 / Math.max(job.mockW, job.mockH); tn.width = Math.round(job.mockW * k); tn.height = Math.round(job.mockH * k); img && tn.getContext('2d').drawImage(img, 0, 0, tn.width, tn.height);
    return { name: files.map(f => f.name).join(', '), type: files[0].type, url: job.mock, img, w: job.mockW, h: job.mockH, dpi: job.lowestDpi, thumb: tn.toDataURL('image/jpeg', .8), job, specKey: JSON.stringify(sp) };
  } catch (e) { console.warn(e); toast('We couldn’t read that file. Please try a PDF, JPG or PNG.'); return null; }
  finally { busy(null); }
}
const _logo = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'img/smr-graphics-print.svg'; });
const _sampleCache = {};
async function sampleArt(p, sel, mm) {
  const SZ = sel.Size || sel['Flat size'] || ({ letterheads: 'A4', 'compliment-slips': 'DL' })[p.id] || ''; const sq = SZ.match(/Square (\d+)/), dims = SZ.match(/^(\d+) x (\d+) mm$/);
  const label = sq ? sq[1] + ' × ' + sq[1] : dims ? dims[1] + ' × ' + dims[2] : SZ && SZ.length <= 12 ? SZ : (p.id === 'business-cards' ? '85 × 55' : p.name.split(' ')[0]);
  const ck = p.id + '|' + label + '|' + mm.join('x'); if (_sampleCache[ck]) return _sampleCache[ck];
  await document.fonts.load('700 40px Poppins'); await document.fonts.load('600 20px Manrope');
  const logo = await _logo;
  const W = 1200, H = Math.round(1200 * mm[1] / mm[0]), u = Math.min(W, H) / 100, land = W > H;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#111114'; g.fillRect(0, 0, W, H);
  if (W / H > 3) { // long banner layout: logo on the left, size + name on a band to the right
    const gb = g.createLinearGradient(0, 0, W, H); gb.addColorStop(0, '#7bdc3c'); gb.addColorStop(1, '#10b981'); g.fillStyle = gb;
    const x0 = W * .42; g.beginPath(); g.moveTo(x0 + H * .25, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(x0, H); g.fill();
    if (logo) { let lh = H * .42, lw = lh * logo.naturalWidth / logo.naturalHeight; if (lw > W * .34) { lw = W * .34; lh = lw * logo.naturalHeight / logo.naturalWidth; } g.drawImage(logo, W * .04, (H - lh) / 2, lw, lh); }
    g.fillStyle = '#0d1f14'; let f2 = H * .42; g.font = `700 ${f2}px Poppins`; while (g.measureText(label).width > W * .3) { f2 *= .9; g.font = `700 ${f2}px Poppins`; }
    g.fillText(label, x0 + H * .35, H * .55);
    g.font = `500 ${f2 * .34}px Poppins`; g.fillText(p.name.replace(/s$/, ''), x0 + H * .37, H * .55 + f2 * .5);
    g.textAlign = 'right'; g.fillStyle = '#0d1f14'; g.font = `600 ${H * .1}px Manrope`; g.fillText('smrstudios.co.uk', W * .97, H * .9);
    return (_sampleCache[ck] = c.toDataURL('image/jpeg', .9));
  }
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#7bdc3c'); gr.addColorStop(1, '#10b981'); g.fillStyle = gr;
  const t0 = H * (land ? .26 : .24), t1 = H * (land ? .78 : .74), sk = H * .045;
  g.beginPath(); g.moveTo(0, t0 + sk); g.lineTo(W, t0); g.lineTo(W, t1 - sk); g.lineTo(0, t1); g.fill();
  if (logo) { const lw = W * (land ? .44 : .62), lh = lw * logo.naturalHeight / logo.naturalWidth; g.drawImage(logo, W * .08, H * .07, lw, lh); }
  g.fillStyle = '#9a9aa3'; g.font = `600 ${u * 1.6}px Manrope`; g.textAlign = 'right'; g.fillText('SAMPLE MOCK-UP', W * .92, H * .08 + u * 1.6); g.textAlign = 'left';
  g.fillStyle = '#0d1f14'; let fs = u * 20; g.font = `700 ${fs}px Poppins`; while (g.measureText(label).width > W * .84) { fs *= .9; g.font = `700 ${fs}px Poppins`; }
  g.fillText(label, W * .08, t0 + sk + (t1 - t0) * .42);
  g.font = `500 ${u * 6.2}px Poppins`; g.fillText(p.name.replace(/s$/, '').replace(' & Leaflet', ''), W * .085, t0 + sk + (t1 - t0) * .42 + u * 11);
  g.fillStyle = '#9a9aa3'; g.font = `400 ${u * 1.8}px Manrope`; g.fillText('Your artwork goes here.', W * .08, H - H * .055);
  g.textAlign = 'right'; g.fillStyle = '#f4f4f2'; g.font = `600 ${u * 1.8}px Manrope`; g.fillText('smrstudios.co.uk', W * .92, H - H * .055);
  return (_sampleCache[ck] = c.toDataURL('image/jpeg', .9));
}
function wireArt(p, st, mm, render) {
  app.querySelectorAll('input[name=am]').forEach(r => r.onchange = () => { st.artMode = r.value; render(); });
  app.querySelectorAll('[data-b]').forEach(i => i.oninput = () => { st.brief[i.dataset.b] = i.value; });
  app.querySelectorAll('[data-bm]').forEach(b => b.onclick = () => { st.brief.mode = b.dataset.bm; render(); });
  const bf = $('#b-files'); if (bf) bf.onchange = () => { st.brief.files = [...bf.files].map(f => f.name); };
  const bc = $('#b-cur'); if (bc) bc.onchange = () => { st.brief.cur = [...bc.files].map(f => f.name); st.briefFiles = [...bc.files]; render(); };
  app.querySelectorAll('[data-design]').forEach(b => b.onclick = () => { st.artMode = 'design'; st.brief.mode = st.files ? 'improve' : 'new'; render(); setTimeout(() => { const e = $('#artbox'); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); });
  const pb = app.querySelector('[data-proof=pp]'); if (pb) pb.onclick = () => openStProof(p, st, render);
  const fi = $('#art-file'), dr = $('#drop');
  if (!fi) return;
  const take = async list => {
    const files = [...list].filter(Boolean); if (!files.length) return;
    if (files.some(f => !/pdf|jpe?g|png/i.test(f.type + f.name))) { toast('Please choose a PDF, JPG or PNG'); return; }
    if (files.reduce((a, f) => a + f.size, 0) > 200 * 1024 * 1024) { toast('That’s over 200 MB. Please send a smaller file.'); return; }
    const A = await makeProof(files, p.id, st.sel, p.name); if (!A) return;
    st.files = files; st.art = A; st.proof = null; ART[p.id] = { art: A, files }; render();
    Proof.spell(A.job, { product: p.name, size: st.sel.Size || st.sel['Flat size'] || '' }, () => { A.job._rerender && A.job._rerender(); if (st.art === A) render(); });
    openStProof(p, st, render);
  };
  fi.onchange = () => take(fi.files);
  ['dragenter', 'dragover'].forEach(e => dr.addEventListener(e, ev => { ev.preventDefault(); dr.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(e => dr.addEventListener(e, ev => { ev.preventDefault(); dr.classList.remove('over'); }));
  dr.addEventListener('drop', ev => take(ev.dataTransfer.files));
}
function openStProof(p, st, render) {
  if (!st.art || !st.art.job) return;
  Proof.open(st.art.job, { title: p.name + (st.sel.Size || st.sel['Flat size'] ? ' · ' + (st.sel.Size || st.sel['Flat size']) : ''),
    onDone: r => { st.proof = r; render(); toast(r.status === 'approved' ? 'Proof approved' : 'Thanks. We’ll send you a proof to approve'); },
    onRedesign: ideas => { st.artMode = 'design'; st.brief.mode = 'improve'; st.brief.ideas = ideas; render(); setTimeout(() => { const e = $('#brief'); e && e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); } });
}
function designTile(where) {
  const btn = where === 'product' ? '<button type="button" class="btn small" data-design="1">Get a professional design</button>' : '';
  return `<aside class="dtile ${where}"><div><span class="eyebrow">Professional design</span><h3>Great print starts with great design</h3>
    <p>Already have a design? We’ll make it look its best.<br>No design yet? We’ll create it for you.</p><p class="dt-s">You’re paying for the print. Make sure the design earns it.</p></div>${btn}</aside>`;
}
function productInfo(p, sel, mm) {
  return `<details open><summary>About this product</summary><p>${esc(p.blurb)}</p>${mm ? `<p>Finished size: <b>${mm[0]} × ${mm[1]} mm</b>. Please supply artwork at ${mm[0] + 6} × ${mm[1] + 6} mm (3 mm bleed on each side) with text at least 3 mm inside the edge.</p>` : ''}</details>
  <details><summary>Artwork guide</summary><ul><li>PDF is best. JPG and PNG work if they are large enough (300 dpi at print size).</li><li>Add 3 mm bleed on every edge and keep text 3 mm inside the trim.</li><li>Use CMYK colours where you can. Bright RGB colours can print slightly duller.</li><li>We check your file as soon as you upload it and show you a proof, including a free spelling and grammar check. Nothing is printed until you approve it.</li></ul></details>
  <details><summary>Delivery</summary><p>Free delivery to mainland UK addresses. Choose your arrival date in the table above: dates depend on your artwork being approved by the time shown. We can’t deliver to Northern Ireland, the Highlands and Islands, the Isle of Man, the Channel Islands or the Isles of Scilly yet.</p></details>`;
}
/* ---------- postcodes: mainland UK only ---------- */
const fmtPC = v => { const p = String(v || '').toUpperCase().replace(/\s+/g, ''); return p.length > 3 ? p.slice(0, -3) + ' ' + p.slice(-3) : p; };
const pcValid = v => /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/.test(fmtPC(v));
const pcBad = v => !pcValid(v) || C.blockPostcodes.test(fmtPC(v));
function pcMsg(v) {
  if (!v) return '<p class="hint">We deliver to mainland UK addresses.</p>';
  if (!pcValid(v)) return '<p class="pcm bad">Please enter a full UK postcode.</p>';
  if (C.blockPostcodes.test(fmtPC(v))) return '<p class="pcm bad">Sorry, we can only deliver to mainland UK at the moment, so we can’t send to ' + esc(fmtPC(v)) + ' (Northern Ireland, the Highlands and Islands, the Isle of Man, the Channel Islands and the Isles of Scilly).</p>';
  return '<p class="pcm ok">✓ We deliver to ' + esc(fmtPC(v)) + ' free.</p>';
}
/* ---------- basket ---------- */
function viewBasket() {
  if (!basket.length) { app.innerHTML = '<div class="empty"><h1>Your basket is empty</h1><p>Find a product, choose your options and add it here.</p><a class="btn" href="#/products">Browse products</a></div>'; return; }
  const R = route(basket); const disc = store.get('discount', null);
  const lp = i => sell(R.pick[i][1] + R.per[i]);
  const itemsSell = basket.reduce((a, l, i) => a + lp(i), 0);
  const delSell = 0;
  const P = parcels(R); const co = store.get('checkout', { sameBilling: true });
  const discAmt = disc ? Math.min(itemsSell, disc.type === 'percent' ? itemsSell * disc.value / 100 : disc.value) : 0;
  const total = itemsSell + delSell - discAmt;
  const arrive = new Date(Math.max(...P.map(p => p.arrive)));
  const deadline = new Date(Math.min(...basket.map((l, i) => when(R.pick[i]).deadline)));
  app.innerHTML = `<div class="center"><h1>Your basket</h1></div>
  <div class="two"><div><div class="lines">${basket.map((l, i) => `<div class="line"><img src="img/p-${l.img}.webp" alt=""><div><b>${esc(l.name)}</b><div class="spec">${esc(lineSpec(l))}<br>${l.qty.toLocaleString('en-GB')} · arrives ${fmtD(lineArrive(R, i))} if approved by ${fmtDeadline(when(R.pick[i]).deadline)}${bundled(R, i) ? '<br><span class="bok">Bundle deal applied ✓</span>' : ''}</div>${lineArt(l, i)}
      <div class="acts"><button type="button" data-edit="${i}">Change</button><button type="button" data-rm="${i}">Remove</button></div></div><div class="lp">${money(lp(i))}</div></div>`).join('')}</div>
      ${basket.some(l => l.artMode !== 'design') ? designTile('basket').replace('</div></aside>', `<div class="dt-b">${basket.map((l, i) => l.artMode !== 'design' ? `<button type="button" class="btn small ghost" data-wantdesign="${i}">Design for ${esc(l.name)}</button>` : '').join('')}</div></div></aside>`) : ''}
      <p class="center" style="margin-top:16px"><a href="#/products">Continue shopping</a></p></div>
    <aside class="sum"><h2>Order summary</h2>
      <div class="r"><span>Items</span><span>${money(itemsSell)}</span></div>
      <div class="r"><span>UK delivery</span><span>Free</span></div>
      ${disc ? `<div class="r"><span>Discount (${esc(disc.code)})</span><span>−${money(discAmt)}</span></div>` : ''}
      <div class="r t"><span>Total</span><span>${money(total)}</span></div>
      ${P.length > 1 ? `<div class="parcels"><b>Your deliveries</b>${P.map((p, k) => `<div class="pr"><span>Parcel ${k + 1}: ${p.idx.map(i => esc(basket[i].name)).join(', ')}</span><span>${fmtD(p.arrive)}</span></div>`).join('')}</div>` : ''}
      <div class="arrive" style="margin:6px 0 12px">${P.length > 1 ? 'Everything arrives by' : 'Arrives'} <b>${fmtD(arrive)}</b></div>
      <form id="pcf" class="field pcf"><label for="pcq">Delivery postcode</label><div style="display:flex;gap:8px"><input id="pcq" autocomplete="postal-code" value="${esc(co.dpostcode || '')}" placeholder="e.g. LU1 1AA"><button class="btn small ghost" type="submit">Check</button></div><div id="pcmsg">${pcMsg(co.dpostcode)}</div></form><div class="deadline"><b>Order and approve artwork by ${fmtDeadline(deadline)}</b> to keep these prices and dates.</div>
      <form id="disc" class="field" style="display:flex;gap:8px;align-items:flex-end"><div style="flex:1"><label for="dc">Discount code</label><input id="dc" autocomplete="off" value="${disc ? esc(disc.code) : ''}"></div><button class="btn small ghost" type="submit">${disc ? 'Remove' : 'Apply'}</button></form>
      <a class="btn green" style="width:100%" href="#/checkout/1" id="go-co">Checkout</a>
      ${!C.markup ? `<details class="costs"><summary>Supplier routing (preview only)</summary><table>${basket.map((l, i) => `<tr><td>${esc(l.name)} ×${l.qty}</td><td>${esc(C.delivery[R.pick[i][2]].name)} · £${R.pick[i][1].toFixed(2)}${R.per[i] ? ' + delivery £' + R.per[i].toFixed(2) : ''}</td></tr>`).join('')}${Object.entries(R.fees).map(([s, f]) => `<tr><td>Delivery: ${esc(C.delivery[s].name)}</td><td>£${f.toFixed(2)}</td></tr>`).join('')}<tr><td><b>Your total cost</b></td><td><b>£${(R.items + R.del).toFixed(2)}</b></td></tr></table></details>` : ''}
    </aside></div>`;
  $('#pcf').onsubmit = e => { e.preventDefault(); const v = fmtPC($('#pcq').value); co.dpostcode = v; store.set('checkout', co); $('#pcq').value = v; $('#pcmsg').innerHTML = pcMsg(v); };
  $('#go-co').onclick = e => { if (co.dpostcode && pcBad(co.dpostcode)) { e.preventDefault(); $('#pcmsg').innerHTML = pcMsg(co.dpostcode); toast('Sorry, we can only deliver to mainland UK at the moment'); } };
  app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const l = basket.splice(+b.dataset.rm, 1)[0]; Proof.dropFiles(l.id); saveBasket(); viewBasket(); });
  app.querySelectorAll('[data-lproof]').forEach(b => b.onclick = () => lineProof(+b.dataset.lproof));
  app.querySelectorAll('[data-lup]').forEach(inp => inp.onchange = () => lineUpload(+inp.dataset.lup, [...inp.files]));
  app.querySelectorAll('[data-wantdesign]').forEach(b => b.onclick = () => { const l = basket[+b.dataset.wantdesign]; PENDING_DESIGN = l.pid; location.hash = '#/p/' + l.pid; });
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const l = basket[+b.dataset.edit]; location.hash = '#/p/' + l.pid; });
  $('#disc').onsubmit = e => {
    e.preventDefault();
    if (disc) { store.set('discount', null); viewBasket(); return; }
    const code = $('#dc').value.trim().toUpperCase(); //LIVE discount
    if (window.SHOP_SERVER && code) { SHOP_SERVER.discount(basket, code).then(j => { if (!j.ok) { toast(j.error || 'That code isn’t valid'); return; } store.set('discount', { code: j.code, type: j.type === 'fixed' ? 'fixed' : 'percent', value: j.value }); toast('Discount applied'); viewBasket(); }); return; }
    const d = C.discounts[code];
    if (!code) return;
    if (!d) { toast('That code isn’t valid'); return; }
    store.set('discount', { code, ...d }); toast('Discount applied'); viewBasket();
  };
}
function lineArt(l, i) {
  if (l.artMode === 'design') return `<div class="la"><div><span class="pc-s send">Design it for me · ${l.brief && l.brief.mode === 'improve' ? 'improve my design' : 'new design'}</span><span class="pc-n">Our designer will be in touch. Your delivery date starts once you approve the design.</span></div></div>`;
  if (l.artMode === 'later' || !l.art) return `<div class="la"><div><span class="pc-s send">Artwork: upload after ordering</span><span class="pc-n">Or add it now and get your proof straight away.</span><label class="btn small ghost">Upload now<input type="file" class="sr" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-lup="${i}"></label></div></div>`;
  const [k, label] = proofState(l.proof);
  return `<div class="la ${k}">${l.art.thumb ? `<img src="${l.art.thumb}" alt="">` : ''}<div><span class="pc-s ${k}">${k === 'ok' ? '✓ ' : ''}${esc(label)}</span><span class="pc-n">${esc(l.art.name)}</span>
    <button type="button" class="btn small ${k === 'todo' ? 'green' : 'ghost'}" data-lproof="${i}">${k === 'todo' ? 'Check and approve your proof' : 'See your proof'}</button></div></div>`;
}
async function lineJob(l) {
  if (ART[l.id] && ART[l.id].art && ART[l.id].art.job) return ART[l.id];
  const files = await Proof.loadFiles(l.id);
  if (!files || !files.length) return null;
  const A = await makeProof(files, l.pid, l.sel, l.name); if (!A) return null;
  ART[l.id] = { art: A, files }; Proof.spell(A.job, { product: l.name, size: l.sel.Size || l.sel['Flat size'] || '' }, () => A.job._rerender && A.job._rerender());
  return ART[l.id];
}
async function lineProof(i) {
  const l = basket[i]; const got = await lineJob(l);
  if (!got) { toast('Please upload your file again: this browser didn’t keep a copy.'); l.art = null; l.artMode = 'later'; l.proof = null; saveBasket(); routeTo(); return; }
  if (got.art.job.hash !== (l.art && l.art.hash)) l.proof = null;
  Proof.open(got.art.job, { title: l.name + ' · ' + lineSpec(l), onDone: r => { l.proof = r; saveBasket(); routeTo(); toast(r.status === 'approved' ? 'Proof approved' : 'Thanks. We’ll send you a proof to approve'); },
    onRedesign: ideas => { l.artMode = 'design'; l.brief = { mode: 'improve', ideas, current: got.files.map(f => f.name) }; l.proof = null; saveBasket(); routeTo(); toast('Our designer will contact you about improving it'); } });
}
async function lineUpload(i, files) {
  if (!files.length) return; const l = basket[i];
  if (files.some(f => !/pdf|jpe?g|png/i.test(f.type + f.name))) { toast('Please choose a PDF, JPG or PNG'); return; }
  const A = await makeProof(files, l.pid, l.sel, l.name); if (!A) return;
  ART[l.id] = { art: A, files }; await Proof.saveFiles(l.id, files);
  l.artMode = 'upload'; l.proof = null; l.art = { name: A.name, type: A.type, w: A.w, h: A.h, dpi: A.dpi, thumb: A.thumb, hash: A.job.hash, issues: Proof.needsDecision(A.job).length };
  saveBasket(); routeTo();
  Proof.spell(A.job, { product: l.name, size: l.sel.Size || l.sel['Flat size'] || '' }, () => A.job._rerender && A.job._rerender());
  setTimeout(() => lineProof(i), 50);
}
const proofDone = l => l.artMode !== 'upload' || !l.art || (l.proof && ['approved', 'fix', 'proofFirst'].includes(l.proof.status));
/* ---------- checkout ---------- */
const STEPS = ['Your details', 'Delivery', 'Billing', 'Review & pay'];
function viewCheckout(step) {
  if (!basket.length) { location.hash = '#/basket'; return; }
  step = Math.min(4, Math.max(1, +step || 1));
  const f = store.get('checkout', { sameBilling: true });
  const inp = (k, label, type = 'text', ac = '', req = true, hint = '') => `<div class="field"><label for="f-${k}">${label}${req ? '' : ' <span style="font-weight:500;color:var(--mut)">(optional)</span>'}</label><input id="f-${k}" name="${k}" type="${type}" ${ac ? `autocomplete="${ac}"` : ''} value="${esc(f[k] || '')}" ${req ? 'required' : ''}>${hint ? `<div class="hint">${hint}</div>` : ''}<div class="err" id="e-${k}"></div></div>`;
  let body = '';
  if (step === 1) body = `<h2>Your details</h2><div class="grid2">${inp('first', 'First name', 'text', 'given-name')}${inp('last', 'Last name', 'text', 'family-name')}</div>${inp('email', 'Email', 'email', 'email', true, 'We send your proof, order updates and invoice here.')}${inp('phone', 'Mobile number', 'tel', 'tel', true, 'For delivery updates and quick questions about your artwork.')}${inp('company', 'Business name', 'text', 'organization', false)}`;
  if (step === 2) body = `<h2>Delivery address</h2>${addr('d', f)}<div class="field"><label for="f-dnotes">Delivery instructions <span style="font-weight:500;color:var(--mut)">(optional)</span></label><input id="f-dnotes" name="dnotes" value="${esc(f.dnotes || '')}" placeholder="For example: leave with reception"></div><div id="remote"></div>`;
  if (step === 3) body = `<h2>Billing</h2><label class="radio ${f.sameBilling ? 'on' : ''}"><input type="checkbox" id="same" ${f.sameBilling ? 'checked' : ''}><div><b>Billing address is the same as delivery</b></div></label>${f.sameBilling ? '' : addr('b', f)}${inp('po', 'Purchase order or reference', 'text', '', false, 'Shown on your invoice.')}`;
  if (step === 4) body = review(f);
  app.innerHTML = `<ol class="steps">${STEPS.map((s, i) => `<li class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}">${i + 1}. ${s}</li>`).join('')}</ol>
  <div class="two"><form id="co" class="panel" novalidate>${body}
    ${step < 4 ? `<div style="display:flex;gap:10px;justify-content:space-between;margin-top:8px">${step > 1 ? `<a class="btn ghost" href="#/checkout/${step - 1}">Back</a>` : '<a class="btn ghost" href="#/basket">Basket</a>'}<button class="btn green" type="submit">Continue</button></div>` : ''}
  </form>${summaryAside()}</div>`;
  const form = $('#co');
  const pc = $('#f-dpostcode'); if (pc) { const chk = () => { const v = pc.value.trim(); $('#remote').innerHTML = v && pcValid(v) && pcBad(v) ? pcMsg(v) : ''; }; pc.oninput = chk; chk(); }
  const same = $('#same'); if (same) same.onchange = () => { f.sameBilling = same.checked; store.set('checkout', f); viewCheckout(3); };
  form.onsubmit = e => {
    e.preventDefault(); if (step === 4) return;
    let ok = true;
    form.querySelectorAll('input[name]').forEach(i => { f[i.name] = i.value.trim(); const er = $('#e-' + i.name); if (er) er.textContent = ''; });
    form.querySelectorAll('input[required]').forEach(i => { if (!i.value.trim()) { ok = false; const er = $('#e-' + i.name); if (er) er.textContent = 'Please fill this in'; } });
    const em = $('#f-email'); if (em && em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value)) { ok = false; $('#e-email').textContent = 'Please check your email address'; }
    const ph = $('#f-phone'); if (ph && ph.value && ph.value.replace(/\D/g, '').length < 10) { ok = false; $('#e-phone').textContent = 'Please check your number'; }
    ['d', 'b'].forEach(p => { const x = $('#f-' + p + 'postcode'); if (x && x.value && !pcValid(x.value)) { ok = false; $('#e-' + p + 'postcode').textContent = 'Please enter a UK postcode'; } else if (x && x.value) { x.value = fmtPC(x.value); f[p + 'postcode'] = x.value; } });
    const dp = $('#f-dpostcode'); if (dp && dp.value && pcValid(dp.value) && pcBad(dp.value)) { ok = false; $('#e-dpostcode').textContent = 'Sorry, we can only deliver to mainland UK at the moment'; }
    if (f.email) f.email = f.email.toLowerCase();
    store.set('checkout', f);
    if (!ok) { const first = form.querySelector('.err:not(:empty)'); first && first.previousElementSibling && first.parentElement.querySelector('input').focus(); return; }
    location.hash = '#/checkout/' + (step + 1);
  };
  if (step === 4) wireReview(f);
}
function addr(p, f) {
  const k = n => p + n;
  const i = (n, label, ac, req = true) => `<div class="field"><label for="f-${k(n)}">${label}${req ? '' : ' <span style="font-weight:500;color:var(--mut)">(optional)</span>'}</label><input id="f-${k(n)}" name="${k(n)}" autocomplete="${ac}" value="${esc(f[k(n)] || '')}" ${req ? 'required' : ''}><div class="err" id="e-${k(n)}"></div></div>`;
  return `${p === 'd' ? i('name', 'Name for delivery', 'name') : ''}${i('line1', 'Address line 1', 'address-line1')}${i('line2', 'Address line 2', 'address-line2', false)}<div class="grid2">${i('town', 'Town or city', 'address-level2')}${i('postcode', 'Postcode', 'postal-code')}</div><p class="hint" style="font-size:13px;color:var(--mut);margin:-6px 0 12px">UK addresses only.</p>`;
}
function summaryAside() {
  const R = route(basket); const disc = store.get('discount', null);
  const items = basket.reduce((a, l, i) => a + sell(R.pick[i][1] + R.per[i]), 0), del = 0;
  const d = disc ? Math.min(items, disc.type === 'percent' ? items * disc.value / 100 : disc.value) : 0;
  return `<aside class="sum"><h3>Your order</h3>${basket.map((l, i) => `<div class="r"><span>${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(sell(R.pick[i][1] + R.per[i]))}</span></div>`).join('')}
  <div class="r"><span>UK delivery</span><span>Free</span></div>${d ? `<div class="r"><span>Discount</span><span>−${money(d)}</span></div>` : ''}<div class="r t"><span>Total</span><span>${money(items + del - d)}</span></div></aside>`;
}
function review(f) {
  const a = p => [f[p + 'line1'], f[p + 'line2'], f[p + 'town'], (f[p + 'postcode'] || '').toUpperCase()].filter(Boolean).map(esc).join(', ');
  const needArt = basket.some(l => l.artMode !== 'upload' || !l.art || (l.proof && l.proof.status !== 'approved'));
  const waiting = basket.filter(l => !proofDone(l));
  return `<h2>Check and pay</h2>
  <div class="panel" style="padding:12px 14px"><b>${esc(f.first)} ${esc(f.last)}</b>${f.company ? ' · ' + esc(f.company) : ''}<br>${esc(f.email)} · ${esc(f.phone)} <a href="#/checkout/1">Change</a></div>
  <div class="panel" style="padding:12px 14px"><b>Delivery to</b><br>${esc(f.dname)}, ${a('d')} <a href="#/checkout/2">Change</a><br><b>Billing</b><br>${f.sameBilling ? 'Same as delivery' : a('b')} <a href="#/checkout/3">Change</a></div>
  ${f.dpostcode && pcBad(f.dpostcode) ? `<div class="note bad" id="bad-pc"><b>Sorry, we can only deliver to mainland UK at the moment.</b> Please <a href="#/checkout/2">use a mainland UK address</a>.</div>` : ''}
  ${waiting.length ? `<div class="note bad" id="need-proof"><b>Please approve your proof first</b><br>${waiting.map(l => esc(l.name)).join(', ')} ${waiting.length > 1 ? 'have' : 'has'} a proof waiting. Approve it, or choose “send me a proof first”, in your <a href="#/basket">basket</a>.</div>` : ''}
  ${needArt ? '<p class="note">Some items need a proof or artwork from you after you order. We’ll email you a link. Nothing is printed until you approve your proof, and the delivery date starts from then.</p>' : ''}
  <label class="radio"><input type="checkbox" id="t1"><div><b>I agree to the terms</b><span>Nothing is printed until I approve a proof. I’m responsible for checking spelling, numbers, sizes and colours on my proof.</span></div></label>
  <label class="radio"><input type="checkbox" id="t2"><div><b>Keep me updated by email and WhatsApp about this order</b><span>Order updates only, no marketing.</span></div></label>
  ${C.checkoutEnabled && C.markup ? '<button class="btn green" id="pay" type="button" style="width:100%">Pay securely by card</button><p class="hint" style="font-size:13px;text-align:center;color:var(--mut)">Card payments by Stripe. We never see your card details.</p>'
    : `<div class="lock"><b>Checkout is locked.</b> This is a cost-price preview: payments switch on once the markup is set in SMR Admin and Stripe is connected.</div><button class="btn ghost" id="test" type="button" style="width:100%;margin-top:10px">Place a test order (preview only)</button>`}`;
}
function wireReview(f) { //LIVE pay
  const pay = $('#pay');
  if (pay && window.SHOP_SERVER) {
    const disc = store.get('discount', null);
    const showTotal = t => { pay._total = t; pay.textContent = 'Pay ' + money(t / 100) + ' securely by card'; const tt = app.querySelector('.sum .r.t span:last-child'); if (tt) tt.textContent = money(t / 100); };
    pay.disabled = true; pay.textContent = 'Checking prices…';
    SHOP_SERVER.quote(basket, disc && disc.code, f.dpostcode).then(q => {
      pay.disabled = false;
      if (!q.ok) { pay.textContent = 'Pay securely by card'; toast(q.error || 'Please refresh the page'); return; }
      if (q.postcode && !q.postcode.mainland) { pay.disabled = true; pay.textContent = 'We can’t deliver to this postcode'; $('#need-proof') || app.querySelector('.panel').insertAdjacentHTML('afterend', '<div class="note bad"><b>Sorry, we only deliver to mainland UK at the moment.</b> Please <a href="#/checkout/2">use a mainland UK address</a>.</div>'); return; }
      showTotal(q.quote.total);
    }, () => { pay.disabled = false; pay.textContent = 'Pay securely by card'; });
    pay.onclick = async () => {
      if (basket.some(l => !proofDone(l))) { toast('Please approve your proof first'); $('#need-proof').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (!$('#t1').checked) { toast('Please agree to the terms'); return; }
      if (!pay._total) { toast('Just a moment, still checking prices'); return; }
      pay.disabled = true;
      const r = await SHOP_SERVER.order(f, basket, disc && disc.code, pay._total, $('#t2') && $('#t2').checked);
      pay.disabled = false;
      if (r.ok && r.pay_url) { store.set('pending', { token: r.token, no: r.no }); location.href = r.pay_url; return; }
      if (r.changed && r.quote) { showTotal(r.quote.total); toast('The price has just changed. Please check the new total.'); return; }
      toast(r.error || 'Something went wrong. Please try again or message us on WhatsApp.');
    };
  }
  const t = $('#test'); if (t) t.onclick = () => {
    if (basket.some(l => !proofDone(l))) { toast('Please approve your proof first'); $('#need-proof').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (!$('#t1').checked) { toast('Please agree to the terms'); return; }
    if (!f.dpostcode || pcBad(f.dpostcode)) { toast('Sorry, we can only deliver to mainland UK at the moment'); return; }
    const R = route(basket);
    const no = 'SMR-' + String(Date.now()).slice(-6);
    const order = { no, at: new Date().toISOString(), customer: f, lines: basket.map((l, i) => ({ ...l, cost: R.pick[i][1] + R.per[i], supplier: R.pick[i][2], priceId: R.pick[i][3] })), deliveryCost: 0, supplierDelivery: R.del, test: true };
    const orders = store.get('orders', []); orders.unshift(order); store.set('orders', orders.slice(0, 20));
    basket = []; saveBasket(); store.set('discount', null);
    location.hash = '#/order/' + no;
  };
}
function viewOrder(no) {
  const o = store.get('orders', []).find(x => x.no === no);
  if (!o && window.SHOP_SERVER) { viewServerOrder(no); return; } //LIVE order
  if (!o) { app.innerHTML = '<div class="empty"><h1>Order not found</h1></div>'; return; }
  const allOK = o.lines.every(l => l.artMode === 'upload' && l.proof && l.proof.status === 'approved');
  const steps = allOK ? [['Order received', 'Thank you. We’ve emailed your confirmation.', 1], ['Proof approved', 'You approved your proof' + (o.lines.length > 1 ? 's' : '') + ' before paying, so your order goes straight into production.', 1], ['Printing', 'Your order goes to print.', 0], ['Dispatched', 'You get a tracking link by email.', 0], ['Delivered', '', 0]]
    : [['Order received', 'Thank you. We’ve emailed your confirmation.', 1], ['Artwork check', 'We check your file and fix anything you asked us to.', 0], ['Proof to approve', 'We email you a proof link. Nothing prints until you approve it, and your delivery date starts from then.', 0], ['Printing', 'Your order goes to print once approved.', 0], ['Dispatched', 'You get a tracking link by email.', 0], ['Delivered', '', 0]];
  app.innerHTML = `<div class="center"><span class="eyebrow">Order ${esc(o.no)}${o.test ? ' · test' : ''}</span><h1>Thank you, ${esc(o.customer.first)}</h1><p class="lede">Your order is in. Here’s what happens next.</p></div>
  <div class="two"><div class="panel"><ol style="padding-left:20px;margin:0">${steps.map(s => `<li style="margin:0 0 12px;${s[2] ? '' : 'color:var(--mut)'}"><b>${s[0]}</b>${s[1] ? '<br><span style="font-size:14px">' + s[1] + '</span>' : ''}</li>`).join('')}</ol>
  ${o.lines.some(l => l.artMode !== 'upload' || !l.art) ? '<p class="note">We’ll email you a link to upload your artwork or to start your design.</p>' : ''}
  ${o.lines.filter(l => l.proof && l.proof.status === 'approved').map(l => `<p style="font-size:14px;color:var(--ink2)">${esc(l.name)}: proof approved by ${esc(l.proof.by)} on ${new Date(l.proof.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. Reference ${esc((l.proof.hash || '').slice(0, 12))}.</p>`).join('')}
  <p style="font-size:14px;color:var(--ink2)">Your invoice is emailed to ${esc(o.customer.email)} and you can download it from your order link.</p></div>
  <aside class="sum"><h3>Order summary</h3>${o.lines.map(l => `<div class="r"><span>${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(sell(l.cost))}</span></div>`).join('')}<div class="r"><span>Delivery</span><span>${o.deliveryCost ? money(sell(o.deliveryCost)) : 'Free'}</span></div></aside></div>
  <p class="center"><a class="btn ghost" href="#/products">Back to the shop</a></p>`;
}
async function viewServerOrder(token) {
  app.innerHTML = '<div class="empty"><h1>Loading your order…</h1></div>';
  const j = await SHOP_SERVER.orderInfo(token);
  if (!j.ok) { app.innerHTML = '<div class="empty"><h1>Order not found</h1><p>Please check the link in your email, or message us on WhatsApp.</p></div>'; return; }
  const o = j.order, pend = store.get('pending', null);
  if (o.status !== 'pending' && pend && pend.token === token) { basket = []; saveBasket(); store.set('discount', null); store.set('pending', null); }
  const fd = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const st = { art: 'We need your artwork', proof: 'We’re checking your file and will send a proof', design: 'Our designer will be in touch', to_place: 'Going to print', placed: 'Being printed', printing: 'Being printed', dispatched: 'On its way', delivered: 'Delivered', issue: 'We’re sorting something out and will be in touch', cancelled: 'Cancelled' };
  app.innerHTML = `<div class="center"><span class="eyebrow">Order ${esc(o.no)}</span><h1>${o.status === 'pending' ? 'Payment not finished' : 'Thank you, ' + esc(o.first)}</h1><p class="lede">${o.status === 'pending' ? 'Your card hasn’t been charged. You can go back to your basket and try again.' : 'Here’s where your order is up to. We’ve emailed a copy to ' + esc(o.email) + '.'}</p></div>
  <div class="two"><div class="panel">${o.lines.map(l => `<div style="margin:0 0 16px"><b>${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</b><br><span style="font-size:14px">${esc(st[l.status] || l.status_label)}${l.arrive && ['to_place', 'placed', 'printing', 'dispatched'].includes(l.status) ? ' · arriving ' + fd(l.arrive) + (l.delayed ? ' (new date)' : '') : ''}</span>${l.tracking ? `<br><span style="font-size:14px">Tracking: ${/^https?:/.test(l.tracking) ? `<a href="${esc(l.tracking)}" target="_blank" rel="noopener">track your parcel</a>` : esc(l.tracking)}</span>` : ''}${l.proof && l.proof.status === 'approved' ? `<br><span style="font-size:13px;color:var(--ink2)">Proof approved by ${esc(l.proof.by)}. Reference ${esc(l.proof.ref)}.</span>` : ''}${l.status === 'art' ? `<br><label class="btn small green" style="margin-top:6px">Upload your artwork<input type="file" class="sr" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-att="${l.n}"></label>` : ''}</div>`).join('')}
  ${o.invoice ? `<p style="font-size:14px"><a href="${esc(o.invoice)}" target="_blank" rel="noopener">Your invoice</a></p>` : ''}</div>
  <aside class="sum"><h3>Order summary</h3>${o.lines.map(l => `<div class="r"><span>${esc(l.name)} ×${l.qty.toLocaleString('en-GB')}</span><span>${money(l.sell / 100)}</span></div>`).join('')}<div class="r"><span>Delivery</span><span>${o.delivery ? money(o.delivery / 100) : 'Free'}</span></div>${o.discount ? `<div class="r"><span>Discount</span><span>−${money(o.discount / 100)}</span></div>` : ''}<div class="r t"><span>Total</span><span>${money(o.total / 100)}</span></div></aside></div>
  <p class="center">${o.status === 'pending' ? '<a class="btn green" href="#/basket">Back to your basket</a>' : '<a class="btn ghost" href="#/products">Back to the shop</a>'}</p>`;
  app.querySelectorAll('[data-att]').forEach(inp => inp.onchange = async () => { const files = [...inp.files]; if (!files.length) return; const line = o.lines.find(l => l.n === +inp.dataset.att); try { const r = await SHOP_SERVER.attach(token, line ? line.id || 0 : 0, files); toast(r.ok ? 'Thanks, we’ve got your artwork' : (r.error || 'Upload failed')); } catch (e) { toast(e.message); } viewServerOrder(token); });
}
function viewHelp(k) {
  const H = {
    delivery: ['Delivery', '<p>UK mainland delivery is free on every order. Pick your arrival date on each product: the date depends on your artwork being approved by the time shown.</p><p>If your order is made in more than one place, it can come in more than one parcel, and your basket shows when each one arrives.</p><p>For now we deliver to mainland UK only, so we can’t send to Northern Ireland, the Highlands and Islands, the Isle of Man, the Channel Islands or the Isles of Scilly.</p>'],
    artwork: ['Artwork guide', '<ul><li>PDF is best. JPG and PNG work if they’re 300 dpi at the printed size.</li><li>Add 3 mm bleed on every edge. Keep text at least 3 mm inside the trim.</li><li>Use CMYK colours where you can.</li><li>Outline your fonts or embed them in the PDF.</li><li>Your file is checked as soon as you upload it, with a free spelling and grammar check. The check is done automatically: it’s very good, but not perfect, so please read your proof carefully.</li><li>Nothing is printed until you approve your proof.</li></ul>'],
    terms: ['Terms', '<p class="note">Draft: SMR to confirm the final wording (returns, reprints, cancellations) before launch.</p><p>Nothing is printed until you approve your proof. You’re responsible for checking spelling, numbers, sizes and colours on the proof. Colours can vary slightly between screens and print.</p>']
  }[k] || ['Help', ''];
  app.innerHTML = `<div class="panel" style="max-width:760px;margin:0 auto"><h1 class="center">${H[0]}</h1>${H[1]}</div>`;
}
/* ---------------- router ---------------- */
async function routeTo() {
  try { await Promise.all([document.fonts.load('700 40px Poppins'), document.fonts.load('500 20px Poppins'), document.fonts.load('600 20px Manrope')]); } catch (e) { }
  const h = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  try {
    if (!h[0]) await viewHome();
    else if (h[0] === 'products') await viewProducts(h[1]);
    else if (h[0] === 'p') await viewProduct(h[1]);
    else if (h[0] === 'basket') viewBasket();
    else if (h[0] === 'checkout') viewCheckout(h[1]);
    else if (h[0] === 'order') viewOrder(h[1]);
    else if (h[0] === 'help') viewHelp(h[1]);
    else await viewHome();
  } catch (e) { console.error(e); app.innerHTML = '<div class="empty"><h1>Something went wrong</h1><p>Please refresh the page.</p></div>'; }
  const h1 = app.querySelector('h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
}
window.addEventListener('hashchange', routeTo);
// lines saved without entries can't be priced: drop them
basket = basket.filter(l => l.entries && l.entries.length);
badge(); routeTo();
})();

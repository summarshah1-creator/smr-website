/* SnW Staff: the work screens (sales, cash-up, stock, goods in, waste, money out, temps, cleaning, notes, help, allergens, hours, guide). */
(function () {
'use strict';
var W = window, D = document, V = W.SWV, U = W.SWU, $ = U.$, $$ = U.$$, esc = U.esc, api = W.SWAPI, S = W.SWS, head = W.SWhead, hint = W.SWhint, toast = W.SWtoast, err = W.SWapiErr;
var PH = W.SWph, ST = W.SWstep, CAT = W.SWCAT;
function done(title, sub, bad) { W.SWsuccess(title, sub, bad); setTimeout(function () { W.SWback(); W.SWrefreshNow(); }, 900); }
function busy(b, on) { if (!b) return; b.disabled = on; if (on) { b.dataset.t = b.innerHTML; b.innerHTML = '<span class="sp"></span>'; } else if (b.dataset.t) b.innerHTML = b.dataset.t; }

/* ================= SALES LOG ================= */
V.sales = function (el, slot) {
  W.SWtop('Sales log');
  api('sales_cfg').then(function (c) {
    if (!slot) slot = c.slots.filter(function (s) { return c.logged.indexOf(s) < 0; })[0] || c.slots[c.slots.length - 1];
    var ph = {};
    var h = head('Sales log') + hint('sales', 'Every few hours: orders and £ from each tablet since the last log, plus a photo of each screen.');
    h += '<div class="chips" style="margin-bottom:14px">' + c.slots.map(function (s) { return '<button data-slot="' + esc(s) + '" class="' + (s === slot ? 'on' : '') + '">' + (s === 'close' ? 'Closing' : esc(s)) + (c.logged.indexOf(s) >= 0 ? ' ✓' : '') + '</button>'; }).join('') + '</div><div class="stag">';
    c.channels.forEach(function (ch, i) {
      h += '<div class="card"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><b class="bc" style="font-size:24px;flex:1">' + esc(ch.n) + '</b><button class="btn sm" data-help="' + i + '">Where is it? ❔</button></div>' +
        '<div class="grid" style="grid-template-columns:1fr 1fr 1fr;align-items:end"><div><label class="small mut">Orders</label><input class="in num" inputmode="numeric" data-o="' + esc(ch.n) + '" placeholder="0"></div><div><label class="small mut">Total £</label><input class="in num" inputmode="decimal" data-t="' + esc(ch.n) + '" placeholder="0.00"></div><div>' + PH.btn(ch.n, 'Photo', !!ch.photo) + '</div></div></div>';
    });
    h += '</div><div class="card" style="display:flex;justify-content:space-between;align-items:center"><span class="mut">This log</span><span class="tot" id="stot">£0.00</span></div><button class="btn y full" data-save style="min-height:68px;font-size:21px">Save sales log</button>';
    el.innerHTML = h;
    PH.wire(el, ph);
    $$('[data-slot]', el).forEach(function (b) { b.onclick = function () { slot = b.getAttribute('data-slot'); $$('[data-slot]', el).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $$('[data-help]', el).forEach(function (b) { b.onclick = function () { var ch = c.channels[+b.getAttribute('data-help')]; W.SWsheet('<h2>' + esc(ch.n) + '</h2><p style="white-space:pre-wrap;font-size:17px">' + esc(ch.help || 'Find the orders / daily summary screen on this tablet.') + '</p>'); }; });
    var sum = function () { var t = 0; $$('[data-t]', el).forEach(function (i) { t += parseFloat(i.value) || 0; }); $('#stot').textContent = U.money(t); };
    $$('[data-t]', el).forEach(function (i) { i.oninput = sum; });
    $('[data-save]', el).onclick = function () {
      var b = this, rows = {}, miss = '';
      c.channels.forEach(function (ch) {
        var o = $('[data-o="' + ch.n + '"]', el).value, t = $('[data-t="' + ch.n + '"]', el).value;
        if (o === '' || t === '') miss = miss || ch.n;
        if (ch.photo && !ph[ch.n] && !S.admin) miss = miss || ch.n + ' photo';
        rows[ch.n] = { orders: +o || 0, total: +t || 0, photo: ph[ch.n] || '' };
      });
      if (miss) return toast('Missing: ' + miss + ' (type 0 if none)', true);
      busy(b, true);
      api('sales_save', { slot: slot, rows: rows }).then(function (j) { done('Sales saved', 'Tonight so far: ' + U.money(j.day.total) + ' · ' + j.day.orders + ' orders'); }).catch(function (e) { busy(b, false); err(e); });
    };
  }).catch(err);
};

/* ================= CASH-UP ================= */
V.cashup = function (el) {
  W.SWtop('Cash-up');
  api('cash_cfg').then(function (c) {
    var den = [['50', '£50'], ['20', '£20'], ['10', '£10'], ['5', '£5'], ['2', '£2'], ['1', '£1'], ['0.5', '50p'], ['0.2', '20p'], ['0.1', '10p'], ['0.05', '5p'], ['0.02', '2p'], ['0.01', '1p']], ph = {};
    var exp = c['float'] + c.cash_sales - c.petty;
    var h = head('Cash-up') + hint('cashup', 'Count every note and coin in the till. The app checks it against the cash sales.') +
      (c.logs ? '' : '<div class="banner">No sales log yet tonight. Do the closing sales log first so the cash can be checked.</div>') +
      '<div class="card"><div class="kv"><span class="mut">Float</span><b>' + U.money(c['float']) + '</b></div><div class="kv"><span class="mut">Cash sales (from logs)</span><b>' + U.money(c.cash_sales) + '</b></div><div class="kv"><span class="mut">Money out</span><b>−' + U.money(c.petty) + '</b></div><div class="kv"><span>Should be in the till</span><b class="bc" style="font-size:26px">' + U.money(exp) + '</b></div></div><div class="stag">';
    den.forEach(function (d) { h += '<div class="cnt"><div class="tx"><b class="bc" style="font-size:26px">' + d[1] + '</b><small data-sub="' + d[0] + '">£0.00</small></div>' + ST.html(d[0], '', 1) + '</div>'; });
    h += '</div><div class="card" id="cres" style="text-align:center"></div><div class="f"><textarea class="in" id="cnote" placeholder="Note (optional)" style="min-height:60px"></textarea></div><div class="btns" style="margin-bottom:12px">' + PH.btn('bag', 'Photo of the cash bag', true) + '</div><button class="btn y full" data-save style="min-height:68px;font-size:21px">Finish cash-up</button>';
    el.innerHTML = h; PH.wire(el, ph);
    function calc() {
      var t = 0; den.forEach(function (d) { var v = parseFloat($('[data-step="' + d[0] + '"] input', el).value) || 0, s = v * +d[0]; t += s; $('[data-sub="' + d[0] + '"]', el).textContent = U.money(s); var row = $('[data-step="' + d[0] + '"]', el).closest('.cnt'); row.classList.toggle('set', v > 0); });
      var diff = Math.round((t - exp) * 100) / 100, r = $('#cres');
      r.innerHTML = '<div class="mut">Counted</div><div class="tot">' + U.money(t) + '</div>' + (Math.abs(diff) <= 2 ? '<span class="tag g">Balanced</span>' : (diff < 0 ? '<span class="tag r">Short ' + U.money(-diff) + '</span>' : '<span class="tag y">Over ' + U.money(diff) + '</span>'));
      return t;
    }
    ST.wire(el, calc); calc();
    $('[data-save]', el).onclick = function () {
      var b = this; if (!ph.bag && !S.admin) return toast('Take a photo of the cash bag first', true);
      var cnt = {}; den.forEach(function (d) { cnt[d[0]] = parseInt($('[data-step="' + d[0] + '"] input', el).value) || 0; });
      busy(b, true);
      api('cashup_save', { count: cnt, photo: ph.bag || '', note: $('#cnote').value }).then(function (j) {
        done(j.status === 'ok' ? 'Cash balanced' : (j.status === 'short' ? 'Cash is short' : 'Cash is over'), 'Counted ' + U.money(j.total) + ' · should be ' + U.money(j.expected), j.status === 'short');
      }).catch(function (e) { busy(b, false); err(e); });
    };
  }).catch(err);
};

/* ================= DAILY STOCK CHECK ================= */
V.daily = function (el) {
  W.SWtop('Daily stock check');
  api('daily_items').then(function (c) {
    var it = c.items, vals = {};
    var h = head('Daily stock check') + hint('daily', 'Quick count of the main items at close. Use + and −, or tap the number to type.') + (c.done ? '<div class="card mut ctr">Already done today. Saving again replaces it.</div>' : '') +
      '<div class="card" style="position:sticky;top:0;z-index:3;padding:12px 16px"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>Counted</b><b id="dprog">0 / ' + it.length + '</b></div><div class="prog"><i id="dbar"></i></div></div><div class="stag">';
    it.forEach(function (x) { h += '<div class="cnt"><span style="font-size:28px">' + CAT.i[x.cat] + '</span><div class="tx"><b>' + esc(x.name) + '</b><small>' + esc(x.pack || (x.size ? x.size + ' ' + x.unit : 'count units')) + (x.qty != null ? ' · last ' + (+x.qty) : '') + '</small></div>' + ST.html(x.id, '', 1) + '</div>'; });
    h += '</div>' + (it.length ? '<button class="btn y full" data-save style="min-height:68px;font-size:21px">Save stock check</button>' : '<div class="empty">The owner hasn\'t picked the daily items yet.</div>');
    el.innerHTML = h;
    function prog() { var n = 0; it.forEach(function (x) { var v = $('[data-step="' + x.id + '"] input', el).value; if (v !== '') n++; $('[data-step="' + x.id + '"]', el).closest('.cnt').classList.toggle('set', v !== ''); }); $('#dprog').textContent = n + ' / ' + it.length; $('#dbar').style.width = (it.length ? n / it.length * 100 : 0) + '%'; return n; }
    ST.wire(el, prog);
    var sb = $('[data-save]', el); if (sb) sb.onclick = function () {
      var b = this, n = prog(); if (n < it.length) return W.SWconfirm('Not everything is counted', (it.length - n) + ' items are empty. Save anyway?', 'Save').then(function (y) { if (y) save(b); });
      save(b);
    };
    function save(b) { var l = {}; it.forEach(function (x) { var v = $('[data-step="' + x.id + '"] input', el).value; if (v !== '') l[x.id] = +v; }); busy(b, true); api('daily_save', { lines: l }).then(function () { done('Stock check saved', 'Thanks! Owner will see the usage.'); }).catch(function (e) { busy(b, false); err(e); }); }
  }).catch(err);
};

/* ================= GOODS IN ================= */
V.goodsin = function (el, sup) {
  W.SWtop('Something arrived');
  var st = { kind: 'supplier', from: sup || '', lines: [], ph: {} };
  var kinds = [['supplier', '🚚', 'Supplier delivery'], ['post', '📮', 'Post / parcel'], ['owner', '🙋', 'Owner dropped off'], ['shoprun', '🛒', 'Shop run']];
  var sched = (S.set.deliveries || []);
  function draw() {
    var cold = st.lines.some(function (l) { return l.cat === 'chilled' || l.cat === 'frozen'; });
    var h = head('Something arrived') + hint('goodsin', 'Log everything that comes in. Stock goes up by itself.') +
      '<div class="tiles" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">' + kinds.map(function (k) { return '<button class="tile' + (st.kind === k[0] ? '" style="border-color:var(--y);background:rgba(255,198,26,.12)' : '') + '" data-k="' + k[0] + '"><span style="font-size:30px">' + k[1] + '</span>' + k[2] + '</button>'; }).join('') + '</div>' +
      '<div class="f"><label>From</label><input class="in" id="gfrom" value="' + esc(st.from) + '" placeholder="' + (st.kind === 'supplier' ? 'Supplier name' : 'Who / which shop') + '" list="gsup"><datalist id="gsup">' + ['MS Foods', 'Tayyab Foods', 'Booker', 'FR Packaging', 'Costco', 'Bestway'].map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist></div>' +
      '<div class="sec">What came</div>' + st.lines.map(function (l, i) { return '<div class="cnt"><span style="font-size:26px">' + CAT.i[l.cat] + '</span><div class="tx"><b>' + esc(l.name) + '</b><small>' + esc(l.pack || '') + '</small></div>' + ST.html('l' + i, l.qty, 1) + '<button class="btn sm" data-rm="' + i + '">✕</button></div>'; }).join('') +
      '<button class="btn full" data-add style="margin-bottom:14px">＋ Add item</button>' +
      (cold ? '<div class="f"><label>🌡️ Temperature of the cold items (°C)</label><input class="in num" id="gtemp" inputmode="decimal" placeholder="e.g. 3"></div>' : '') +
      '<div class="btns" style="margin-bottom:12px">' + PH.btn('inv', st.kind === 'supplier' ? 'Invoice / delivery note' : 'Receipt (optional)', st.kind === 'supplier') + '<button class="btn sm" data-prob style="min-height:48px">⚠️ Short or damaged?</button></div>' +
      '<div class="f" id="probf" style="display:' + (st.prob ? 'block' : 'none') + '"><textarea class="in" id="gprob" placeholder="What\'s missing or damaged?">' + esc(st.prob || '') + '</textarea></div>' +
      '<button class="btn y full" data-save style="min-height:68px;font-size:21px">Save</button>';
    el.innerHTML = h;
    if (st.ph.inv) { var pb = $('[data-ph="inv"]', el); pb.classList.add('ok'); pb.innerHTML = '<img src="' + st.ph.inv + '"> Photo ✓'; }
    PH.wire(el, st.ph);
    $$('[data-k]', el).forEach(function (b) { b.onclick = function () { st.from = $('#gfrom').value; st.kind = b.getAttribute('data-k'); draw(); }; });
    $('[data-add]', el).onclick = function () { st.from = $('#gfrom').value; W.SWpick('What arrived?').then(function (it) { if (!it) return; st.lines.push({ id: it.id, name: it.name, cat: it.cat, pack: it.pack, qty: 1 }); draw(); }); };
    $$('[data-rm]', el).forEach(function (b) { b.onclick = function () { st.lines.splice(+b.getAttribute('data-rm'), 1); draw(); }; });
    ST.wire(el, function (id, v) { st.lines[+id.slice(1)].qty = +v || 0; });
    $('[data-prob]', el).onclick = function () { var f = $('#probf'); f.style.display = 'block'; $('#gprob').focus(); };
    $('[data-save]', el).onclick = function () {
      var b = this; st.from = $('#gfrom').value.trim(); if (!st.from) return toast('Who is it from?', true);
      if (st.kind === 'supplier' && !st.ph.inv && !S.admin) return toast('Take a photo of the invoice / delivery note', true);
      var t = $('#gtemp'), frozen = st.lines.some(function (l) { return l.cat === 'frozen'; }) && !st.lines.some(function (l) { return l.cat === 'chilled'; });
      busy(b, true);
      api('goodsin_save', { from: st.from, kind: st.kind, lines: st.lines, photo: st.ph.inv || '', temp: t ? t.value : '', frozen: frozen, problem: ($('#gprob') || {}).value || '' }).then(function () { S.items = null; done('Saved', st.lines.length + ' item' + (st.lines.length === 1 ? '' : 's') + ' added to stock'); }).catch(function (e) { busy(b, false); err(e); });
    };
  }
  if (!sup && sched.length) { var dow = String((new Date().getDay() + 6) % 7 + 1); var due = sched.filter(function (d) { return (d.days || []).indexOf(dow) >= 0; })[0]; if (due) st.from = due.sup; }
  draw();
};

/* ================= WASTE / STAFF MEAL ================= */
V.waste = function (el) {
  W.SWtop('Waste');
  var st = { it: null, qty: 1, reason: '', ph: {} };
  var reasons = ['Dropped', 'Burnt / overcooked', 'Out of date', 'Wrong order', 'Returned by customer', 'Staff meal', 'Other'];
  function draw() {
    el.innerHTML = head('Waste / staff meal') + hint('waste', 'Anything binned or eaten by staff. It comes off the stock.') +
      '<button class="row" data-it><span class="ic">' + (st.it ? CAT.i[st.it.cat] : '🔎') + '</span><span class="tx"><b>' + (st.it ? esc(st.it.name) : 'Pick the item') + '</b><small>' + (st.it ? esc(st.it.pack || '') : 'Tap to search') + '</small></span></button>' +
      '<div class="cnt"><div class="tx"><b>How many?</b></div>' + ST.html('q', st.qty, 1) + '</div>' +
      '<div class="sec">Why?</div><div class="chips" style="margin-bottom:14px">' + reasons.map(function (r) { return '<button class="' + (st.reason === r ? 'on' : '') + '" data-r="' + esc(r) + '">' + esc(r) + '</button>'; }).join('') + '</div>' +
      '<div class="btns" style="margin-bottom:14px">' + PH.btn('w', 'Photo (optional)') + '</div><button class="btn y full" data-save style="min-height:68px;font-size:21px">Save</button>';
    PH.wire(el, st.ph);
    $('[data-it]', el).onclick = function () { W.SWpick('What was wasted?').then(function (it) { if (it) { st.it = it; draw(); } }); };
    ST.wire(el, function (id, v) { st.qty = +v || 0; });
    $$('[data-r]', el).forEach(function (b) { b.onclick = function () { st.reason = b.getAttribute('data-r'); $$('[data-r]', el).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $('[data-save]', el).onclick = function () {
      if (!st.it) return toast('Pick the item', true); if (!st.reason) return toast('Pick why', true);
      var b = this; busy(b, true);
      api('waste', { item_id: st.it.id, qty: st.qty, reason: st.reason, photo: st.ph.w || '' }).then(function () { S.items = null; done('Saved', st.qty + ' × ' + st.it.name); }).catch(function (e) { busy(b, false); err(e); });
    };
  }
  draw();
};

/* ================= MONEY OUT ================= */
V.petty = function (el) {
  W.SWtop('Money out');
  var st = { lines: [], ph: {} };
  function draw() {
    el.innerHTML = head('Money out of the till') + hint('petty', 'Took cash from the till to buy something? Log it here with the receipt.') +
      '<div class="f"><label>How much? (£)</label><input class="in num" id="pa" inputmode="decimal" placeholder="0.00" value="' + esc(st.a || '') + '"></div>' +
      '<div class="f"><label>What did you buy?</label><input class="in" id="pw" placeholder="e.g. milk and lettuce" value="' + esc(st.w || '') + '"></div>' +
      '<div class="f"><label>Which shop? (optional)</label><input class="in" id="ps" placeholder="e.g. Tesco" value="' + esc(st.s || '') + '"></div>' +
      '<div class="sec">Add to stock? (optional)</div>' + st.lines.map(function (l, i) { return '<div class="cnt"><div class="tx"><b>' + esc(l.name) + '</b></div>' + ST.html('l' + i, l.qty, 1) + '<button class="btn sm" data-rm="' + i + '">✕</button></div>'; }).join('') +
      '<button class="btn full" data-add style="margin-bottom:14px">＋ Add item</button><div class="btns" style="margin-bottom:14px">' + PH.btn('r', 'Photo of the receipt', true) + '</div><button class="btn y full" data-save style="min-height:68px;font-size:21px">Save</button>';
    if (st.ph.r) { var pb = $('[data-ph="r"]', el); pb.classList.add('ok'); pb.innerHTML = '<img src="' + st.ph.r + '"> Photo ✓'; }
    PH.wire(el, st.ph);
    var keep = function () { st.a = $('#pa').value; st.w = $('#pw').value; st.s = $('#ps').value; };
    $('[data-add]', el).onclick = function () { keep(); W.SWpick('What did you buy?').then(function (it) { if (it) { st.lines.push({ id: it.id, name: it.name, qty: 1 }); draw(); } }); };
    $$('[data-rm]', el).forEach(function (b) { b.onclick = function () { keep(); st.lines.splice(+b.getAttribute('data-rm'), 1); draw(); }; });
    ST.wire(el, function (id, v) { st.lines[+id.slice(1)].qty = +v || 0; });
    $('[data-save]', el).onclick = function () {
      keep(); if (!(+st.a > 0)) return toast('How much?', true); if (!st.w) return toast('What did you buy?', true); if (!st.ph.r && !S.admin) return toast('Take a photo of the receipt', true);
      var b = this; busy(b, true);
      api('petty_save', { amount: st.a, what: st.w, shop: st.s, lines: st.lines, photo: st.ph.r || '' }).then(function () { done('Saved', U.money(st.a) + ' · ' + st.w); }).catch(function (e) { busy(b, false); err(e); });
    };
  }
  draw();
};

/* ================= TEMPERATURES ================= */
V.temps = function (el) {
  W.SWtop('Temperatures');
  api('temps').then(function (c) {
    var last = {}; c.today.forEach(function (t) { if (!last[t.point]) last[t.point] = t; });
    var lim = { fridge: '5°C or colder', freezer: '−18°C or colder', hot: '63°C or hotter', cook: '75°C or hotter in the middle' };
    var ic = { fridge: '🧊', freezer: '❄️', hot: '🔥', cook: '🍗' };
    var h = head('Temperatures') + hint('temps', 'Put the probe in, wait for the number to stop, then type it in.') + '<div class="stag">';
    c.points.concat([{ n: 'Cooking check', k: 'cook' }]).forEach(function (p, i) {
      var l = last[p.n];
      h += '<div class="card"><div style="display:flex;align-items:center;gap:12px"><span style="font-size:32px">' + ic[p.k] + '</span><div style="flex:1"><b style="font-size:18px">' + esc(p.n) + '</b><div class="small mut">Should be ' + lim[p.k] + (l ? ' · last ' + (+l.value) + '°C at ' + U.tm(+l.at) + ' ' + (+l.ok ? '✅' : '❌') : '') + '</div></div></div>' +
        '<div style="display:flex;gap:10px;margin-top:12px">' + (p.k === 'cook' ? '<input class="in" data-item="' + i + '" placeholder="What food?" style="flex:1.3">' : '') + '<input class="in num" data-v="' + i + '" inputmode="decimal" placeholder="°C" style="flex:1"><button class="btn y" data-s="' + i + '">Save</button></div></div>';
    });
    h += '</div>';
    el.innerHTML = h;
    var pts = c.points.concat([{ n: 'Cooking check', k: 'cook' }]);
    $$('[data-s]', el).forEach(function (b) {
      b.onclick = function () {
        var i = +b.getAttribute('data-s'), p = pts[i], v = $('[data-v="' + i + '"]', el).value.replace(',', '.'), it = $('[data-item="' + i + '"]', el);
        if (v === '' || isNaN(+v)) return toast('Type the temperature', true);
        var send = function (action) { busy(b, true); return api('temp_add', { point: p.n, kind: p.k, value: +v, action: action || '', item: it ? it.value : '' }).then(function (j) { busy(b, false); if (j.good) { W.SWsuccess('Good', p.n + ' ' + v + '°C'); } else W.SWsuccess('Logged', 'Owner told about ' + p.n, true); setTimeout(function () { V.temps(el); }, 1600); }).catch(function (e) { busy(b, false); if (e.j && e.j.need_action) askAction(); else err(e); }); };
        var askAction = function () {
          var acts = ['Checked again in 15 min', 'Moved the food to another fridge', 'Turned the dial colder', 'Binned the food', 'Cooked it longer', 'Called the owner'];
          var s = W.SWsheet('<h2>⚠️ Not safe: ' + esc(v) + '°C</h2><p class="sub">Should be ' + lim[p.k] + '. What did you do?</p><div class="chips" style="margin-bottom:12px">' + acts.map(function (a) { return '<button data-a="' + esc(a) + '">' + esc(a) + '</button>'; }).join('') + '</div><textarea class="in" placeholder="Or type it"></textarea><button class="btn y full" data-ok style="margin-top:12px">Save</button>');
          var pick = ''; $$('[data-a]', s.el).forEach(function (x) { x.onclick = function () { pick = x.getAttribute('data-a'); $$('[data-a]', s.el).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
          $('[data-ok]', s.el).onclick = function () { var a = [pick, $('textarea', s.el).value.trim()].filter(Boolean).join('. '); if (a.length < 3) return toast('Say what you did', true); s.close(); send(a); };
        };
        send();
      };
    });
  }).catch(err);
};

/* ================= CLEANING + CHECKS ================= */
V.clean = function (el, tab) {
  W.SWtop('Cleaning & checks');
  api('tasks').then(function (c) {
    var tabs = [['open', 'Opening'], ['close', 'Closing'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']];
    tab = tab || (new Date().getHours() >= 21 || new Date().getHours() < 6 ? 'close' : 'open');
    function draw() {
      var list = c.tasks.filter(function (t) { return t.freq === tab; }), left = list.filter(function (t) { return !t.done; }).length;
      el.innerHTML = head('Cleaning & checks') + hint('clean', 'Tap a job when it\'s done. Some need a quick photo.') +
        '<div class="chips" style="margin-bottom:12px">' + tabs.map(function (t) { var n = c.tasks.filter(function (x) { return x.freq === t[0] && !x.done; }).length; return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + (n ? ' · ' + n : ' ✓') + '</button>'; }).join('') + '</div>' +
        '<div class="card" style="padding:12px 16px"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>' + (left ? left + ' left' : 'All done 🎉') + '</b><span class="mut">' + (list.length - left) + ' / ' + list.length + '</span></div><div class="prog"><i style="width:' + (list.length ? (list.length - left) / list.length * 100 : 100) + '%"></i></div></div><div class="stag">' +
        list.map(function (t) { return '<button class="row' + (t.done ? ' done' : '') + '" data-id="' + t.id + '"><span class="ic">' + (t.done ? '✓' : (+t.photo ? '📷' : '○')) + '</span><span class="tx"><b>' + esc(t.title) + '</b><small>' + esc(t.area || '') + (t.done ? ' · ' + esc(t.done.by) + ' ' + U.tm(t.done.at) : '') + '</small></span></button>'; }).join('') + '</div>';
      $$('[data-t]', el).forEach(function (b) { b.onclick = function () { tab = b.getAttribute('data-t'); draw(); }; });
      $$('[data-id]', el).forEach(function (b) {
        b.onclick = function () {
          var t = c.tasks.filter(function (x) { return x.id == b.getAttribute('data-id'); })[0];
          if (t.done) return W.SWconfirm('Undo this?', t.title, 'Undo').then(function (y) { if (y) api('task_done', { id: t.id, undo: 1 }).then(function () { t.done = null; draw(); }).catch(err); });
          var send = function (photo) { b.classList.add('done'); api('task_done', { id: t.id, photo: photo || '' }).then(function () { W.SWbeep('ok'); t.done = { by: (S.staff || { name: 'Owner' }).name, at: Math.floor(Date.now() / 1000) }; draw(); if (!c.tasks.some(function (x) { return x.freq === tab && !x.done; })) W.SWconfetti(); }).catch(function (e) { b.classList.remove('done'); err(e); }); };
          if (+t.photo && !S.admin) W.SWphoto().then(function (d) { if (d) send(d); }); else send();
        };
      });
    }
    draw();
  }).catch(err);
};

/* ================= HANDOVER ================= */
V.handover = function (el) {
  W.SWtop('Handover note');
  api('notes').then(function (c) {
    el.innerHTML = head('Handover note') + hint('handover', 'Leave a note for the next shift. They see it on the home screen.') + '<textarea class="in" id="hn" placeholder="Running low, broken, a customer issue, things to do…" style="min-height:130px"></textarea><button class="btn y full" data-save style="margin:12px 0 6px">Save note</button><div class="sec">Recent</div>' +
      (c.notes.length ? c.notes.map(function (n) { return '<div class="card"><div class="small dim">' + (n.kind === 'pinned' ? '📌 Owner' : '📝 ' + esc(n.by_name)) + ' · ' + U.dt(+n.at) + ' ' + U.tm(+n.at) + '</div><div style="margin-top:6px;white-space:pre-wrap">' + esc(n.text) + '</div></div>'; }).join('') : '<div class="empty">No notes yet</div>');
    $('[data-save]', el).onclick = function () { var t = $('#hn').value.trim(); if (!t) return toast('Write something first', true); api('note_add', { text: t }).then(function () { done('Note saved', 'The next shift will see it'); }).catch(err); };
  }).catch(err);
};

/* ================= HELP ================= */
V.help = function (el) {
  W.SWtop('Help');
  api('help').then(function (c) {
    var what = c.cards.filter(function (x) { return x.kind === 'what'; }), how = c.cards.filter(function (x) { return x.kind === 'how'; });
    var card = function (x) { return '<details class="card"><summary style="list-style:none;display:flex;align-items:center;gap:12px;cursor:pointer;font-weight:600;font-size:18px">' + esc(x.title) + '<span style="margin-left:auto;color:var(--dim)">▾</span></summary><div style="white-space:pre-wrap;margin-top:12px;font-size:17px;line-height:1.55">' + esc(x.body) + '</div></details>'; };
    el.innerHTML = head('Help') + '<a class="btn r full" href="tel:999" style="margin-bottom:14px;text-decoration:none;min-height:64px;font-size:20px">📞 Emergency: call 999</a><div class="sec">What to do if…</div><div class="stag">' + what.map(card).join('') + '</div>' + (how.length ? '<div class="sec">How to make</div>' + how.map(card).join('') : '');
  }).catch(err);
};

/* ================= ALLERGENS ================= */
V.allergens = function (el) {
  W.SWtop('Allergens');
  api('allergens').then(function (c) {
    var unconf = c.list.filter(function (x) { return !x.confirmed; }).length;
    function draw(q) {
      var list = q ? W.SWsearch(q, c.list.map(function (x, i) { return { id: i, name: x.name, cat: '', aliases: x.cat, row: x }; })).map(function (x) { return x.row; }) : c.list;
      $('#alist').innerHTML = list.map(function (x) {
        return '<div class="card"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><b style="font-size:18px;flex:1">' + esc(x.name) + '</b>' + (x.confirmed ? '<span class="tag g">Checked</span>' : '<span class="tag y">To confirm</span>') + '</div><div class="al">' +
          c.names.map(function (n) { var v = x.a[n]; return '<div class="' + (v === 'y' ? 'y' : v === 'n' ? 'n' : v === 'm' ? 'm' : 'q') + '"><b>' + (v === 'y' ? '●' : v === 'n' ? '–' : v === 'm' ? '?' : '?') + '</b>' + esc(n) + '</div>'; }).join('') + '</div></div>';
      }).join('') || '<div class="empty">Not found</div>';
    }
    el.innerHTML = head('Allergens') + (unconf ? '<div class="banner">⚠️ ' + unconf + ' items are not checked yet. If a customer asks, DON\'T guess: say you\'ll check, and call the owner.</div>' : '') +
      '<div class="small mut" style="margin-bottom:12px">● contains · – doesn\'t contain · ? not confirmed / may contain</div><div class="search"><span class="i">🔎</span><input class="in" placeholder="Search a menu item"></div><div id="alist"></div>' +
      (S.staff || S.me ? '<button class="btn y full" data-read style="margin-top:8px">👍 I\'ve read the allergen info</button>' : '');
    draw(''); $('input', el).oninput = function () { draw(this.value); };
    var rb = $('[data-read]', el); if (rb) rb.onclick = function () { api('read', { id: -1 }).then(function () { toast('Thanks, noted'); }).catch(err); };
  }).catch(err);
};

/* ================= PREP GUIDE ================= */
V.prep = function (el) {
  W.SWtop('Prep guide');
  api('prep').then(function (c) {
    el.innerHTML = head('Tonight\'s prep') + '<div class="small mut" style="margin-bottom:12px">' + (c.from_sales ? 'Based on this weekday\'s usual sales (×' + c.factor + ').' : 'Owner\'s standard amounts.') + '</div>' +
      (c.rows.length ? c.rows.map(function (r) { return '<div class="row"><span class="tx"><b>' + esc(r.name) + '</b></span><span class="end bc" style="font-size:26px">' + r.amt + ' ' + esc(r.unit) + '</span></div>'; }).join('') : '<div class="empty">The owner hasn\'t set prep amounts yet.</div>');
  }).catch(err);
};

/* ================= STOCK ================= */
V.stock = function (el, cat) {
  W.SWtop('Stock');
  W.SWitems(true).then(function (items) {
    var cats = S.cats;
    function list(arr) { return arr.map(function (it) { var low = it.min_level != null && it.qty != null && +it.qty <= +it.min_level; var exp = (it.batches || []).some(function (b) { return b.expiry <= new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10); }); return '<button class="row" data-id="' + it.id + '"><span class="ic">' + CAT.i[it.cat] + '</span><span class="tx"><b>' + esc(it.name) + '</b><small>' + esc([it.pack || (it.size ? it.size + ' ' + it.unit : ''), it.location].filter(Boolean).join(' · ')) + '</small></span><span class="end">' + (it.cond === 'broken' ? '<span class="tag r">Broken</span>' : it.cond === 'attention' ? '<span class="tag y">Needs attention</span>' : '') + (low ? '<span class="tag r">Low</span>' : '') + (exp ? '<span class="tag y">Date</span>' : '') + '<b class="bc" style="font-size:22px">' + (it.qty == null ? '–' : +it.qty) + '</b></span></button>'; }).join(''); }
    function draw(q) {
      var res = $('#sres');
      if (q) res.innerHTML = '<div class="stag">' + (list(W.SWsearch(q, items).slice(0, 30)) || '<div class="empty">Nothing found</div>') + '</div>';
      else if (cat) res.innerHTML = '<div class="stag">' + list(items.filter(function (i) { return i.cat === cat; })) + '</div>';
      else res.innerHTML = '<div class="cats stag">' + Object.keys(cats).map(function (k) { var n = items.filter(function (i) { return i.cat === k; }).length; return '<button class="cat" data-cat="' + k + '"><span class="ti" style="background:' + CAT.c[k] + '">' + CAT.i[k] + '</span><b>' + esc(cats[k]) + '</b><small>' + n + ' items</small></button>'; }).join('') + '</div>';
      $$('[data-id]', res).forEach(function (b) { b.onclick = function () { itemSheet(items.filter(function (i) { return i.id == b.getAttribute('data-id'); })[0], function () { V.stock(el, cat); }); }; });
      $$('[data-cat]', res).forEach(function (b) { b.onclick = function () { W.SWgo('stock', b.getAttribute('data-cat')); }; });
    }
    var expiring = []; items.forEach(function (i) { (i.batches || []).forEach(function (b) { if (b.expiry <= new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10)) expiring.push([i, b]); }); });
    el.innerHTML = head(cat ? cats[cat] : 'Stock') + hint('stock', 'Search any item, even with wrong spelling. Tap it to report low, add a date or a problem.') +
      '<div class="search"><span class="i">🔎</span><input class="in" placeholder="Search stock… e.g. chiken, sosage, cups"></div>' +
      (!cat ? '<div class="btns" style="margin-bottom:14px"><button class="btn" data-full>📋 Full count (A–Z)</button><button class="btn" data-new>＋ New item</button></div>' + (expiring.length ? '<div class="card" style="border-color:rgba(255,176,32,.5)"><b>📅 Use-by dates soon</b>' + expiring.map(function (x) { var past = x[1].expiry < new Date().toISOString().slice(0, 10); return '<div class="kv"><span>' + esc(x[0].name) + ' <span class="dim small">' + esc(x[1].qty || '') + '</span></span><span class="tag ' + (past ? 'r' : 'y') + '">' + (past ? 'PAST ' : '') + esc(x[1].expiry) + '</span></div>'; }).join('') + '</div>' : '') : '') +
      '<div id="sres"></div>';
    draw('');
    $('.search input', el).oninput = function () { draw(this.value.trim()); };
    var fb = $('[data-full]', el); if (fb) fb.onclick = function () { W.SWneedStaff('Who\'s counting?').then(function (s) { if (s) W.SWgo('count'); }); };
    var nb = $('[data-new]', el); if (nb) nb.onclick = function () { W.SWneedStaff().then(function (s) { if (s) itemSheet({ cat: cat || 'dry', name: '' }, function () { V.stock(el, cat); }); }); };
  }).catch(err);
};
function itemSheet(it, after) {
  var eq = it.cat === 'equip' || it.cat === 'small', isNew = !it.id;
  var opt = function (v, l, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>'; };
  var fld = function (k, l, ph, t) { return '<div class="f"><label>' + l + '</label><input class="in" data-f="' + k + '" value="' + esc(it[k] == null ? '' : it[k]) + '" placeholder="' + esc(ph || '') + '"' + (t ? ' inputmode="decimal"' : '') + '></div>'; };
  var bat = (it.batches || []).map(function (b) { return '<div class="kv"><span>📅 ' + esc(b.expiry) + ' <span class="dim small">' + esc(b.qty || '') + '</span></span><button class="btn sm" data-bd="' + b.id + '">Used / gone</button></div>'; }).join('');
  var h = '<h2>' + (isNew ? 'New item' : esc(it.name)) + '</h2>' + (isNew ? '' : '<p class="sub">' + esc(S.cats[it.cat]) + (it.counted_at ? ' · counted ' + U.dt(+it.counted_at) + ' by ' + esc(it.counted_by) : '') + '</p>') +
    (isNew ? '' : '<div class="cnt"><div class="tx"><b>How many now?</b><small>' + esc(it.pack || it.unit || 'units') + '</small></div>' + ST.html('qty', it.qty == null ? '' : +it.qty, 1) + '</div>' +
      (eq ? '' : '<div class="btns" style="margin-bottom:14px"><button class="btn" data-rep="low">📉 Running low</button><button class="btn r" data-rep="out">🚫 Out</button></div>') +
      (eq ? '<div class="sec">Condition</div><div class="chips" style="margin-bottom:12px">' + [['ok', '✅ OK'], ['attention', '⚠️ Needs attention'], ['broken', '❌ Broken']].map(function (c) { return '<button data-cond="' + c[0] + '" class="' + ((it.cond || 'ok') === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div><div class="f"><textarea class="in" data-f="issue" placeholder="What\'s wrong? (if anything)" style="min-height:70px">' + esc(it.issue || '') + '</textarea></div><div class="btns" style="margin-bottom:12px">' + PH.btn('iss', 'Photo of the problem') + '</div>' : '') +
      (!eq ? '<div class="sec">Use-by dates</div>' + (bat || '<div class="dim small" style="margin-bottom:8px">None logged</div>') + '<div style="display:flex;gap:8px;margin:8px 0 12px"><input class="in" type="date" id="bdate" style="flex:1"><input class="in" id="bqty" placeholder="How many" style="flex:1"><button class="btn y" data-badd>Add</button></div>' : '')) +
    '<details' + (isNew ? ' open' : '') + '><summary class="sec" style="cursor:pointer">Details</summary>' +
    fld('name', 'Name') + '<div class="f"><label>Category</label><select class="in" data-f="cat">' + Object.keys(S.cats).map(function (k) { return opt(k, S.cats[k], it.cat); }).join('') + '</select></div>' +
    fld('pack', 'Pack / packaging', 'e.g. box of 4 × 2.5kg, 500 cups') + '<div class="grid" style="grid-template-columns:1fr 1fr 1fr">' + fld('size', 'Size', '2.5', 1) + '<div class="f"><label>Unit</label><select class="in" data-f="unit">' + ['', 'g', 'kg', 'ml', 'L', 'units'].map(function (u) { return opt(u, u || '–', it.unit || ''); }).join('') + '</select></div>' + fld('per_pack', 'Units per pack', '4', 1) + '</div>' +
    fld('supplier', 'Supplier') + fld('location', 'Where it\'s kept', 'Freezer, dry store…') + (eq ? fld('model', 'Make / model') + (S.admin ? fld('serial', 'Serial number') : '') + fld('warranty', 'Warranty until', 'YYYY-MM-DD') : fld('halal', 'Halal', 'Yes / check') + '<div class="grid g2">' + fld('min_level', 'Minimum (order when below)', '', 1) + fld('par', 'Full level', '', 1) + '</div>') +
    fld('aliases', 'Other names (helps search)', 'e.g. chips, fries') + '<div class="f"><label>Notes</label><textarea class="in" data-f="notes" style="min-height:70px">' + esc(it.notes || '') + '</textarea></div>' +
    (S.admin ? '<div class="grid g2">' + fld('cost', 'Cost per unit £ (for waste)', '', 1) + '<div class="f"><label>Daily check list</label><select class="in" data-f="daily">' + opt('0', 'No', String(+it.daily || 0)) + opt('1', 'Yes', String(+it.daily || 0)) + '</select></div></div>' : '') + '</details>' +
    '<button class="btn y full" data-save style="margin-top:8px">Save</button>' + (!isNew && W.SWsimilar(it, S.items || []).length ? '<div class="sec">Similar items</div>' + W.SWsimilar(it, S.items).map(function (o) { return '<div class="kv"><span>' + CAT.i[o.cat] + ' ' + esc(o.name) + '</span><b>' + (o.qty == null ? '–' : +o.qty) + '</b></div>'; }).join('') : '') +
    (S.admin && !isNew ? '<button class="btn sm" data-del style="margin-top:16px">Remove item</button>' : '');
  var s = W.SWsheet(h), ph = {}, cond = it.cond || 'ok';
  ST.wire(s.el); PH.wire(s.el, ph);
  $$('[data-cond]', s.el).forEach(function (b) { b.onclick = function () { cond = b.getAttribute('data-cond'); $$('[data-cond]', s.el).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
  $$('[data-rep]', s.el).forEach(function (b) { b.onclick = function () { W.SWneedStaff().then(function (st) { if (!st) return; api('report', { kind: b.getAttribute('data-rep'), item_id: it.id }).then(function () { toast('Owner told: ' + it.name + (b.getAttribute('data-rep') === 'out' ? ' is out' : ' is running low')); }).catch(err); }); }; });
  var ba = $('[data-badd]', s.el); if (ba) ba.onclick = function () { W.SWneedStaff().then(function (st) { if (!st) return; api('batch_add', { item_id: it.id, expiry: $('#bdate', s.el).value, qty: $('#bqty', s.el).value }).then(function () { toast('Date added'); s.close(); after && after(); }).catch(err); }); };
  $$('[data-bd]', s.el).forEach(function (b) { b.onclick = function () { api('batch_done', { id: +b.getAttribute('data-bd') }).then(function () { b.closest('.kv').remove(); }).catch(err); }; });
  var del = $('[data-del]', s.el); if (del) del.onclick = function () { W.SWconfirm('Remove ' + it.name + '?', 'It disappears from the stock list.', 'Remove', true).then(function (y) { if (y) api('item_del', { id: it.id }).then(function () { s.close(); after && after(); }).catch(err); }); };
  $('[data-save]', s.el).onclick = function () {
    W.SWneedStaff().then(function (st) {
      if (!st) return;
      var d = { id: it.id || 0, cond: eq ? cond : '' }; ['aliases', 'supplier', 'brand', 'pack', 'unit', 'location', 'halal', 'notes', 'issue', 'model', 'serial', 'warranty', 'size', 'par', 'min_level', 'per_pack', 'cost', 'daily', 'name', 'cat', 'multipack'].forEach(function (k) { d[k] = it[k] == null ? '' : it[k]; });
      $$('[data-f]', s.el).forEach(function (f) { d[f.getAttribute('data-f')] = f.value; });
      var q = $('[data-step="qty"] input', s.el); d.qty = q ? q.value : (it.qty == null ? '' : it.qty);
      if (ph.iss) d.issue_photo_new = ph.iss;
      if (!S.admin) { delete d.cost; delete d.daily; delete d.serial; }
      api('item_save', d).then(function () { s.close(); toast('Saved'); S.items = null; after && after(); }).catch(err);
    });
  };
}
W.SWitemSheet = itemSheet;

/* Full A–Z count, category by category. */
V.count = function (el) {
  W.SWtop('Full count');
  W.SWitems(true).then(function (items) {
    var cats = Object.keys(S.cats), ci = 0, vals = JSON.parse(localStorage.getItem('sw_count') || '{}');
    function draw() {
      var k = cats[ci], list = items.filter(function (i) { return i.cat === k; }), n = Object.keys(vals).length;
      el.innerHTML = head('Full count') + hint('count', 'Go through each category. Your counts are kept on this tablet until you finish.') +
        '<div class="card" style="padding:12px 16px"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>' + CAT.i[k] + ' ' + esc(S.cats[k]) + ' (' + (ci + 1) + ' of ' + cats.length + ')</b><span class="mut">' + n + ' counted</span></div><div class="prog"><i style="width:' + ((ci) / cats.length * 100) + '%"></i></div></div><div class="stag">' +
        list.map(function (x) { return '<div class="cnt' + (vals[x.id] != null ? ' set' : '') + '"><div class="tx"><b>' + esc(x.name) + '</b><small>' + esc(x.pack || (x.size ? x.size + ' ' + x.unit : 'units')) + (x.location ? ' · ' + esc(x.location) : '') + '</small></div>' + ST.html(x.id, vals[x.id] == null ? '' : vals[x.id], 1) + '</div>'; }).join('') + '</div>' +
        '<div class="btns">' + (ci > 0 ? '<button class="btn" data-prev>‹ Back</button>' : '') + (ci < cats.length - 1 ? '<button class="btn y" data-next>Next: ' + esc(S.cats[cats[ci + 1]]) + ' ›</button>' : '<button class="btn g" data-fin>✓ Finish count</button>') + '</div>';
      ST.wire(el, function (id, v, st) { if (v === '') delete vals[id]; else vals[id] = +v; st.closest('.cnt').classList.toggle('set', v !== ''); localStorage.setItem('sw_count', JSON.stringify(vals)); });
      var p = $('[data-prev]', el), nx = $('[data-next]', el), f = $('[data-fin]', el);
      if (p) p.onclick = function () { ci--; draw(); el.parentNode.scrollTop = 0; };
      if (nx) nx.onclick = function () { ci++; draw(); el.parentNode.scrollTop = 0; };
      if (f) f.onclick = function () { var b = this; busy(b, true); api('count_save', { lines: vals }).then(function () { localStorage.removeItem('sw_count'); S.items = null; done('Count saved', Object.keys(vals).length + ' items counted'); }).catch(function (e) { busy(b, false); err(e); }); };
    }
    draw();
  }).catch(err);
};

/* ================= MY HOURS ================= */
function hoursHtml(j) {
  var wk = j.week, weeks = {};
  j.shifts.forEach(function (s) { var d = new Date(s.day + 'T12:00:00'), m = new Date(d - ((d.getDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); (weeks[m] = weeks[m] || []).push(s); });
  var keys = Object.keys(weeks).sort().reverse(); if (keys.indexOf(wk) < 0) keys.unshift(wk);
  return keys.map(function (k, i) {
    var arr = weeks[k] || [], tot = arr.reduce(function (a, s) { return a + s.mins; }, 0);
    return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b class="bc" style="font-size:22px">' + (i === 0 && k === wk ? 'This week' : 'Week of ' + U.dday(k)) + '</b><b class="bc" style="font-size:28px;color:var(--y)">' + U.hm(tot) + '</b></div>' +
      (arr.length ? arr.map(function (s) { return '<div class="kv"><span>' + U.dday(s.day) + '</span><span class="mut">' + U.tm(s['in']) + ' – ' + (s.out ? U.tm(s.out) : 'now') + (s.bmins ? ' · break ' + s.bmins + 'm' : '') + '</span><b>' + U.hm(s.mins) + '</b></div>'; }).join('') : '<div class="dim small" style="margin-top:6px">No shifts</div>') + '</div>';
  }).join('');
}
V.myhours = function (el) {
  W.SWtop('My hours');
  api('myhours').then(function (j) { el.innerHTML = head(j.name.split(' ')[0] + '\'s hours') + hoursHtml(j); }).catch(err);
};

/* ================= STAFF PHONE ================= */
V.mine = function (el) {
  W.SWtop('');
  Promise.all([api('myhours'), api('my')]).then(function (r) {
    var j = r[0], m = r[1]; S.mod = m.mod;
    var h = head('Hi ' + esc(j.name.split(' ')[0]) + ' 👋', true);
    if (j.state && j.state['in']) h += '<div class="card" style="border-color:rgba(47,210,122,.5)">🟢 Clocked in since <b>' + U.tm(j.state.since) + '</b></div>';
    if (!m.push && 'PushManager' in window) h += '<div class="card"><b>🔔 Get reminders on your phone</b><p class="small mut" style="margin:4px 0 10px">When something is due on shift (sales log, temperatures…). On iPhone: add this page to your Home Screen first.</p><button class="btn y full" data-push>Turn on notifications</button></div>';
    var unread = m.notes.filter(function (n) { return !n.read_at; });
    unread.forEach(function (n) { h += '<div class="card" style="border-color:rgba(255,198,26,.5)"><div class="small dim">📌 From the owner · ' + U.dt(+n.at) + '</div><div style="margin:6px 0 10px;white-space:pre-wrap">' + esc(n.text) + '</div><button class="btn sm y" data-read="' + n.id + '">👍 I\'ve read it</button></div>'; });
    if (m.mod.rota) {
      h += '<div class="sec">My shifts</div>' + (m.shifts.length ? m.shifts.map(function (s) { return '<div class="row"><span class="ic">📅</span><span class="tx"><b>' + U.dday(s.data.day) + '</b><small>' + esc(s.data.start) + ' – ' + esc(s.data.end) + '</small></span></div>'; }).join('') : '<div class="dim small">No shifts booked</div>') +
        '<div class="btns" style="margin:12px 0"><button class="btn" data-hol>🏖️ Ask for time off</button><button class="btn" data-av>🗓️ My availability</button></div>' +
        m.holidays.slice(-4).reverse().map(function (x) { return '<div class="kv"><span>🏖️ ' + esc(x.data.from) + (x.data.to !== x.data.from ? ' → ' + esc(x.data.to) : '') + '</span><span class="tag ' + (x.status === 'approved' ? 'g' : x.status === 'declined' ? 'r' : 'y') + '">' + esc(x.status) + '</span></div>'; }).join('');
    }
    h += '<div class="sec">My hours</div>' + hoursHtml(j);
    if (m.mod.allergens) h += '<button class="btn full" data-go="allergens" style="margin-top:6px">⚠️ Allergen info</button>';
    h += '<button class="btn full" data-out style="margin-top:14px">Log out</button>';
    el.innerHTML = h;
    var pb = $('[data-push]', el); if (pb) pb.onclick = function () { enablePush().then(function () { toast('Notifications on'); pb.closest('.card').remove(); }).catch(function (e) { toast(e.message || 'Couldn\'t turn on notifications', true); }); };
    $$('[data-read]', el).forEach(function (b) { b.onclick = function () { api('read', { id: +b.getAttribute('data-read') }).then(function () { b.closest('.card').remove(); toast('Thanks'); }).catch(err); }; });
    var ho = $('[data-hol]', el); if (ho) ho.onclick = function () { var s = W.SWsheet('<h2>Ask for time off</h2><div class="grid g2"><div class="f"><label>From</label><input class="in" type="date" id="hf"></div><div class="f"><label>To</label><input class="in" type="date" id="ht"></div></div><div class="f"><input class="in" id="hw" placeholder="Reason (optional)"></div><button class="btn y full" data-ok>Send to the owner</button>'); $('[data-ok]', s.el).onclick = function () { api('holiday_req', { from: $('#hf', s.el).value, to: $('#ht', s.el).value || $('#hf', s.el).value, why: $('#hw', s.el).value }).then(function () { s.close(); W.SWsuccess('Sent', 'The owner will reply in the app'); setTimeout(function () { V.mine(el); }, 1500); }).catch(err); }; };
    var av = $('[data-av]', el); if (av) av.onclick = function () { var last = (m.avail[0] || { data: { days: {} } }).data.days || {}; var dn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; var s = W.SWsheet('<h2>When can you work?</h2><p class="sub">e.g. 17:00-01:00, or leave empty if not available</p>' + dn.map(function (d, i) { return '<div class="f" style="display:flex;gap:10px;align-items:center"><b style="width:50px">' + d + '</b><input class="in" data-d="' + (i + 1) + '" value="' + esc(last[i + 1] || '') + '" placeholder="Not available"></div>'; }).join('') + '<button class="btn y full" data-ok>Save</button>'); $('[data-ok]', s.el).onclick = function () { var d = {}; $$('[data-d]', s.el).forEach(function (x) { if (x.value.trim()) d[x.getAttribute('data-d')] = x.value.trim(); }); api('avail_save', { days: d }).then(function () { s.close(); toast('Saved'); }).catch(err); }; };
    $('[data-out]', el).onclick = function () { api('phone_logout', {}).then(function () { location.reload(); }); };
  }).catch(err);
};
function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.reject(new Error('This phone can\'t do notifications here. On iPhone, add to Home Screen first.'));
  return Notification.requestPermission().then(function (p) {
    if (p !== 'granted') throw new Error('Notifications were blocked. Allow them in your phone settings.');
    return Promise.all([navigator.serviceWorker.register('/snwstaff/sw.js', { scope: '/snwstaff/' }).then(function () { return navigator.serviceWorker.ready; }), api('vapid')]);
  }).then(function (r) {
    var k = r[1].key, raw = atob(k.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - k.length % 4) % 4)), arr = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return r[0].pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: arr });
  }).then(function (sub) { return api('sub', sub.toJSON()); });
}

/* ================= GUIDE ================= */
var GUIDE = [
  ['⏱️', 'Clock in', 'Tap the big yellow button. Type your PIN. Look at the camera. Done.'],
  ['☕', 'Breaks', 'Same button: Start break, then End break when you\'re back.'],
  ['■', 'Clock out', 'Same button: Clock out. Leave a note for the next shift if needed.'],
  ['🏠', 'Home screen', 'Only shows what needs doing now. Red = do it now.'],
  ['⏰', 'Alarms', 'If something is late, the tablet beeps until it\'s done. Snooze = 10 minutes, with your PIN.'],
  ['💷', 'Sales log', 'Orders and £ from each tablet, plus a photo of each screen.'],
  ['📋', 'Daily stock check', 'At close: count the main items with + and −. Takes 3 minutes.'],
  ['🚚', 'Something arrived', 'Log every delivery, parcel or shop run. Photo the invoice.'],
  ['🗑️', 'Waste / staff meal', 'Anything binned or eaten. Pick the item, how many, why.'],
  ['💸', 'Money out', 'Took cash from the till? Amount, what for, photo the receipt.'],
  ['🌡️', 'Temperatures', 'Probe in, wait, type the number. Too warm? Say what you did.'],
  ['🧽', 'Cleaning', 'Tap each job when it\'s done. Some need a photo.'],
  ['💰', 'Cash-up', 'At close: count notes and coins, photo the bag.'],
  ['📦', 'Stock', 'Search anything (spelling doesn\'t matter). Report Running low / Out.'],
  ['🆘', 'Help', 'What to do in an emergency. Call 999 if someone is in danger.']];
V.guide = function (el) {
  W.SWtop('How it works');
  el.innerHTML = head('How it works') + '<div class="grid g2 stag">' + GUIDE.map(function (g, i) { return '<div class="card" style="display:flex;gap:14px;align-items:flex-start"><span style="font-size:36px;width:52px;height:52px;display:grid;place-items:center;background:var(--card2);border-radius:16px;flex:none">' + g[0] + '</span><div><b class="bc" style="font-size:22px">' + (i + 1) + '. ' + esc(g[1]) + '</b><p class="mut" style="margin-top:2px">' + esc(g[2]) + '</p></div></div>'; }).join('') + '</div><a class="btn full" href="/snw/guide" target="_blank" style="text-decoration:none;margin-top:10px">🖨️ Printable guide</a>';
};
W.SWGUIDE = GUIDE;
})();

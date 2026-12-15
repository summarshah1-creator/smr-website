/* SnW Staff: owner screens (inside SMR Admin). */
(function () {
'use strict';
var W = window, D = document, V = W.SWV, U = W.SWU, $ = U.$, $$ = U.$$, esc = U.esc, api = W.SWAPI, S = W.SWS, head = W.SWhead, toast = W.SWtoast, err = W.SWapiErr;
var DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function img(f, cls) { return f ? '<img class="' + (cls || 'thumb') + '" src="/snwstaff/photo.php?f=' + encodeURIComponent(f) + '" data-zoom="/snwstaff/photo.php?f=' + encodeURIComponent(f) + '" loading="lazy" alt="">' : '<span class="thumb" style="display:inline-grid;place-items:center">–</span>'; }
function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function addD(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
function monday(s) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); }
function shopDay() { var d = new Date(Date.now() - 6 * 3600e3); return ymd(d); }
function dtl(t) { var d = new Date(t * 1000); return ymd(d) + 'T' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
var FL = { late: 'Late', 'forgot-out': 'Forgot to clock out', short: 'Very short shift', 're-clock': 'Clocked in again quickly', manual: 'Added by hand' };
function flags(f) { return (f || '').split(',').filter(Boolean).map(function (x) { return '<span class="tag r">' + esc(FL[x] || x) + '</span>'; }).join(' '); }

var MENU = [['adash', '🏠', 'Now'], ['atimes', '⏱️', 'Timesheets'], ['asales', '💷', 'Sales & cash'], ['stock', '📦', 'Stock'], ['adaily', '📋', 'Daily stock'], ['arecs', '🚚', 'In & out'], ['asafety', '🌡️', 'Food safety'], ['astaff', '👥', 'Staff'], ['arota', '📅', 'Rota & time off', 'rota'], ['amaint', '🔧', 'Maintenance', 'maint'], ['aorders', '🛒', 'Suggested orders', 'orders'], ['anews', '📌', 'Messages'], ['atablet', '📱', 'Tablet screens'], ['aset', '⚙️', 'Settings']];
function drawMenu() {
  var mod = S.mod || {}, items = MENU.filter(function (m) { return !m[3] || mod[m[3]]; });
  var side = $('.side'); side.innerHTML = '<div style="padding:4px 10px 14px"><img src="/snwstaff/img/logo.png" style="height:24px"><div class="small dim" style="margin-top:4px">Staff app · Owner</div></div>' + items.map(function (m) { return '<button data-go="' + m[0] + '"><span class="i">' + m[1] + '</span>' + m[2] + '</button>'; }).join('');
  var nav = $('.nav'); nav.style.display = ''; nav.style.overflowX = 'auto'; nav.style.justifyContent = 'flex-start';
  nav.innerHTML = items.map(function (m) { return '<button data-go="' + m[0] + '"><span class="i">' + m[1] + '</span>' + m[2] + '</button>'; }).join('');
  $$('.side button,.nav button').forEach(function (b) { b.onclick = function () { S.stack = []; W.SWgo(b.getAttribute('data-go')); }; });
}

/* ================= NOW ================= */
V.adash = function (el) {
  W.SWtop('Owner');
  Promise.all([api('adm_now'), api('now')]).then(function (r) {
    var j = r[0], n = r[1], h = head('Right now', true);
    try { parent.postMessage({ snwBadge: j.alerts.total }, '*'); } catch (e) {}
    if (!j.devices || !j.staff) h += '<div class="banner">Getting started: ' + (!j.devices ? '1) register the shop tablet (Settings → Tablets). ' : '') + (!j.staff ? '2) add your staff with a PIN (Staff).' : '') + '</div>';
    h += '<div class="grid g3 stag" style="margin-bottom:12px"><div class="card"><div class="small mut">Clocked in</div><div class="tot">' + j['in'].length + '</div></div><div class="card"><div class="small mut">Hours this week</div><div class="tot">' + U.hm(j.week_mins) + '</div></div><div class="card"><div class="small mut">Cleaning today</div><div class="tot">' + j.clean[0] + '/' + j.clean[1] + '</div></div></div>';
    h += '<div class="sec">Who\'s in</div>' + (j['in'].length ? j['in'].map(function (s) { return '<div class="row">' + img(s.in_photo) + img(s.ref_photo) + '<span class="tx"><b>' + esc(s.name) + '</b><small>since ' + U.tm(+s.in_at) + (s.brk ? ' · ☕ on break' : '') + ' · ' + U.hm((Date.now() / 1000 - s.in_at) / 60) + '</small></span><span class="end small dim">today · first photo</span></div>'; }).join('') : '<div class="dim">Nobody is clocked in</div>');
    h += '<div class="sec">Due today</div>' + (n.due.length ? n.due.map(function (d) { return '<div class="row' + (d.done ? ' done' : d.over ? ' over' : '') + '"><span class="tx"><b>' + esc(d.title) + '</b><small>' + esc(d.sub || '') + '</small></span><span class="end">' + (d.done ? '<span class="tag g">Done</span>' : '<span class="tag ' + (d.over ? 'r' : 'y') + '">' + U.tm(d.due) + '</span>') + '</span></div>'; }).join('') : '<div class="dim">Shop closed</div>');
    if (j.flags.length) h += '<div class="sec">Clock-in flags</div>' + j.flags.map(function (f) { return '<div class="row"><span class="tx"><b>' + esc(f.name) + ' · ' + U.dt(+f.in_at) + ' ' + U.tm(+f.in_at) + (f.out_at ? '–' + U.tm(+f.out_at) : '') + '</b><small>' + flags(f.flags) + '</small></span><button class="btn sm" data-fok="' + f.id + '">Checked ✓</button></div>'; }).join('');
    if (j.reports.length) h += '<div class="sec">Reported by staff</div>' + j.reports.map(function (r) { return '<div class="row"><span class="ic">' + ({ low: '📉', out: '🚫', fault: '🔧', other: '📝' }[r.kind] || '•') + '</span>' + (r.photo ? img(r.photo) : '') + '<span class="tx"><b>' + esc(r.item || '') + ' ' + esc({ low: 'running low', out: 'OUT', fault: 'problem', other: '' }[r.kind]) + '</b><small>' + esc(r.text || '') + ' · ' + esc(r.by_name) + ' ' + U.dt(+r.at) + ' ' + U.tm(+r.at) + '</small></span><button class="btn sm" data-rd="' + r.id + '">Sorted ✓</button></div>'; }).join('');
    var bad = j.temps.filter(function (t) { return !+t.ok; });
    if (bad.length) h += '<div class="sec">Temperature problems today</div>' + bad.map(function (t) { return '<div class="row over"><span class="tx"><b>' + esc(t.point) + ' ' + (+t.value) + '°C</b><small>' + esc(t.action) + ' · ' + esc(t.by_name) + ' ' + U.tm(+t.at) + '</small></span></div>'; }).join('');
    if (j.expiry.length) h += '<div class="sec">Use-by dates</div>' + j.expiry.map(function (b) { return '<div class="kv"><span>' + esc(b.name) + '</span><span class="tag y">' + esc(b.expiry) + '</span></div>'; }).join('');
    el.innerHTML = h;
    $$('[data-fok]', el).forEach(function (b) { b.onclick = function () { api('adm_flag_ok', { id: +b.getAttribute('data-fok') }).then(function () { b.closest('.row').remove(); }).catch(err); }; });
    $$('[data-rd]', el).forEach(function (b) { b.onclick = function () { api('adm_report_done', { id: +b.getAttribute('data-rd') }).then(function () { b.closest('.row').remove(); }).catch(err); }; });
  }).catch(err);
};

/* ================= TIMESHEETS ================= */
V.atimes = function (el, wk) {
  W.SWtop('Timesheets');
  wk = wk || monday(shopDay());
  var to = addD(wk, 6);
  api('adm_sheets', null, 'from=' + wk + '&to=' + to).then(function (j) {
    var by = {}; j.shifts.forEach(function (s) { (by[s.staff_id] = by[s.staff_id] || []).push(s); });
    var appr = j.approved[wk], totP = 0, totM = 0;
    var h = head('Timesheets', true) + '<div class="btns" style="margin-bottom:14px"><button class="btn sm" data-wk="' + addD(wk, -7) + '">‹</button><button class="btn sm" style="flex:3">Week of ' + U.dday(wk) + '</button><button class="btn sm" data-wk="' + addD(wk, 7) + '">›</button></div>';
    j.staff.forEach(function (st) {
      var arr = by[st.id] || []; if (!arr.length && !+st.active) return;
      var m = arr.reduce(function (a, s) { return a + s.mins; }, 0), pay = m / 60 * st.rate_p / 100; totM += m; totP += pay;
      h += '<div class="card"><div style="display:flex;align-items:center;gap:12px;margin-bottom:6px">' + img(st.ref_photo) + '<b class="bc" style="font-size:24px;flex:1">' + esc(st.name) + '</b><div style="text-align:right"><b class="bc" style="font-size:26px;color:var(--y)">' + U.hm(m) + '</b><div class="small dim">' + (st.rate_p ? U.money(pay) + ' est.' : 'no rate set') + '</div></div></div>' +
        (arr.length ? '<table class="t"><tr><th>Day</th><th>In</th><th>Out</th><th>Break</th><th>Hours</th><th></th></tr>' + arr.map(function (s) { return '<tr><td>' + U.dday(s.day) + '<div>' + flags(s.flags) + '</div></td><td>' + img(s.in_photo) + ' ' + U.tm(+s.in_at) + '</td><td>' + (s.out_at ? img(s.out_photo) + ' ' + U.tm(+s.out_at) : '<span class="tag g">In now</span>') + '</td><td>' + s.bmins + 'm</td><td><b>' + U.hm(s.mins) + '</b></td><td><button class="btn sm" data-ed="' + s.id + '">Edit</button></td></tr>'; }).join('') + '</table>' : '<div class="dim small">No shifts</div>') + '</div>';
    });
    h += '<div class="card"><div class="kv"><span>Total hours</span><b>' + U.hm(totM) + '</b></div><div class="kv"><span>Pay estimate (before tax/NI)</span><b>' + U.money(totP) + '</b></div></div>' +
      '<div class="btns"><button class="btn" data-add>＋ Add a shift</button><a class="btn" style="text-decoration:none" href="/snwstaff/api.php?a=adm_csv&from=' + wk + '&to=' + to + '">⬇ CSV for payroll</a><button class="btn ' + (appr ? 'g' : 'y') + '" data-ap>' + (appr ? '✓ Approved ' + U.dt(appr) : 'Approve this week') + '</button></div>';
    el.innerHTML = h;
    $$('[data-wk]', el).forEach(function (b) { b.onclick = function () { V.atimes(el, b.getAttribute('data-wk')); }; });
    $$('[data-ed]', el).forEach(function (b) { b.onclick = function () { shiftSheet(j.shifts.filter(function (s) { return s.id == b.getAttribute('data-ed'); })[0], j.staff, function () { V.atimes(el, wk); }); }; });
    $('[data-add]', el).onclick = function () { shiftSheet(null, j.staff, function () { V.atimes(el, wk); }); };
    $('[data-ap]', el).onclick = function () { api('adm_approve', { wk: wk, undo: appr ? 1 : 0 }).then(function () { V.atimes(el, wk); }).catch(err); };
  }).catch(err);
};
function shiftSheet(s, staff, after) {
  var h = '<h2>' + (s ? 'Edit shift · ' + esc(s.name) : 'Add a shift') + '</h2><p class="sub">Every change is saved in the audit log with your reason.</p>' +
    (s ? '' : '<div class="f"><label>Who</label><select class="in" id="ss">' + staff.filter(function (x) { return +x.active; }).map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select></div>') +
    '<div class="grid g2"><div class="f"><label>Clock in</label><input class="in" type="datetime-local" id="si" value="' + (s ? dtl(+s.in_at) : '') + '"></div><div class="f"><label>Clock out</label><input class="in" type="datetime-local" id="so" value="' + (s && s.out_at ? dtl(+s.out_at) : '') + '"></div></div>' +
    '<div class="f"><label>Break (minutes)</label><input class="in" id="sb" inputmode="numeric" value="' + (s ? s.bmins : 0) + '"></div><div class="f"><label>Reason (required)</label><input class="in" id="sr" placeholder="e.g. forgot to clock out, left at 01:10"></div>' +
    '<div class="btns"><button class="btn y" data-ok>Save</button>' + (s ? '<button class="btn r" data-void>Remove shift</button>' : '') + '</div>';
  var sh = W.SWsheet(h);
  $('[data-ok]', sh.el).onclick = function () { api('adm_shift_save', { id: s ? s.id : 0, staff_id: s ? s.staff_id : +$('#ss', sh.el).value, 'in': $('#si', sh.el).value, out: $('#so', sh.el).value, 'break': $('#sb', sh.el).value, reason: $('#sr', sh.el).value, okflag: 1 }).then(function () { sh.close(); toast('Saved'); after(); }).catch(err); };
  var v = $('[data-void]', sh.el); if (v) v.onclick = function () { api('adm_shift_void', { id: s.id, reason: $('#sr', sh.el).value }).then(function () { sh.close(); after(); }).catch(err); };
}

/* ================= SALES ================= */
V.asales = function (el, day) {
  W.SWtop('Sales & cash');
  day = day || shopDay();
  api('adm_sales', null, 'day=' + day).then(function (j) {
    var t = j.today, lw = j.lastweek, avg = t.orders ? t.total / t.orders : 0, chg = lw.total ? Math.round((t.total - lw.total) / lw.total * 100) : null;
    var mx = Math.max.apply(null, j.series.map(function (x) { return x.total; }).concat([1]));
    var h = head('Sales & cash', true) + '<div class="btns" style="margin-bottom:14px"><button class="btn sm" data-d="' + addD(day, -1) + '">‹</button><button class="btn sm" style="flex:3">' + U.dday(day) + '</button><button class="btn sm" data-d="' + addD(day, 1) + '">›</button></div>' +
      '<div class="grid g3 stag"><div class="card"><div class="small mut">Takings</div><div class="tot">' + U.money(t.total) + '</div>' + (chg !== null ? '<span class="tag ' + (chg >= 0 ? 'g' : 'r') + '">' + (chg >= 0 ? '+' : '') + chg + '% vs last ' + DN[(new Date(day + 'T12:00').getDay() + 6) % 7] + '</span>' : '') + '</div><div class="card"><div class="small mut">Orders</div><div class="tot">' + t.orders + '</div><span class="small dim">last week ' + lw.orders + '</span></div><div class="card"><div class="small mut">Average order</div><div class="tot">' + U.money(avg) + '</div><span class="small dim">waste ' + U.money(j.waste_cost) + '</span></div></div>' +
      '<div class="card"><b>Last 14 days</b><div class="bars" style="margin-top:12px">' + j.series.map(function (x, i) { return '<div title="' + esc(x.day) + ' ' + U.money(x.total) + '"><s style="height:' + Math.max(2, x.total / mx * 100) + '%;animation-delay:' + (i * .03) + 's"></s><em>' + x.day.slice(8) + '</em></div>'; }).join('') + '</div></div>' +
      '<div class="card"><b>By channel</b><table class="t" style="margin-top:8px"><tr><th>Channel</th><th>Orders</th><th>£</th><th>Last week</th></tr>' + Object.keys(Object.assign({}, lw.ch, t.ch)).map(function (c) { var a = t.ch[c] || { orders: 0, total: 0 }, b = lw.ch[c] || { orders: 0, total: 0 }; return '<tr><td>' + esc(c) + '</td><td>' + a.orders + '</td><td><b>' + U.money(a.total) + '</b></td><td class="dim">' + U.money(b.total) + '</td></tr>'; }).join('') + '</table></div>';
    h += '<div class="sec">Sales logs</div>' + (j.logs.length ? j.logs.map(function (l) { return '<div class="card"><b>' + (l.data.slot === 'close' ? 'Closing' : esc(l.data.slot)) + '</b> <span class="dim small">by ' + esc(l.by_name) + ' at ' + U.tm(+l.at) + '</span><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + Object.keys(l.data.rows).map(function (c) { var r = l.data.rows[c]; return '<div style="background:var(--card2);border-radius:12px;padding:8px;display:flex;gap:8px;align-items:center">' + img(r.photo) + '<div class="small"><b>' + esc(c) + '</b><br>' + r.orders + ' · ' + U.money(r.total) + '</div></div>'; }).join('') + '</div></div>'; }).join('') : '<div class="dim">No logs</div>');
    h += '<div class="sec">Cash-up</div>' + (j.cashup.length ? j.cashup.map(function (c) { var d = c.data; return '<div class="card"><div style="display:flex;gap:12px;align-items:center">' + img(c.photos[0]) + '<div style="flex:1"><b>' + esc(c.by_name) + ' · ' + U.tm(+c.at) + '</b><div class="small mut">Counted ' + U.money(d.total) + ' · expected ' + U.money(d.expected) + ' (float ' + U.money(d['float']) + ' + cash ' + U.money(d.cash_sales) + ' − out ' + U.money(d.petty) + ')</div>' + (d.note ? '<div class="small">' + esc(d.note) + '</div>' : '') + '</div><span class="tag ' + (c.status === 'ok' ? 'g' : c.status === 'short' ? 'r' : 'y') + '">' + (c.status === 'ok' ? 'Balanced' : (d.diff < 0 ? 'Short ' : 'Over ') + U.money(Math.abs(d.diff))) + '</span></div></div>'; }).join('') : '<div class="dim">Not done</div>');
    h += '<div class="sec">Money out</div>' + (j.petty.length ? j.petty.map(function (p) { return '<div class="row">' + img(p.photos[0]) + '<span class="tx"><b>' + U.money(p.data.amount) + ' · ' + esc(p.data.what) + '</b><small>' + esc(p.data.shop || '') + ' · ' + esc(p.by_name) + ' ' + U.tm(+p.at) + '</small></span></div>'; }).join('') : '<div class="dim">None</div>');
    el.innerHTML = h;
    $$('[data-d]', el).forEach(function (b) { b.onclick = function () { V.asales(el, b.getAttribute('data-d')); }; });
  }).catch(err);
};

/* ================= DAILY STOCK ================= */
V.adaily = function (el) {
  W.SWtop('Daily stock');
  api('adm_daily').then(function (j) {
    var daily = j.items.filter(function (i) { return +i.daily; });
    var days = {}; Object.keys(j.usage).forEach(function (id) { Object.keys(j.usage[id]).forEach(function (d) { days[d] = 1; }); });
    var dl = Object.keys(days).sort().slice(-7);
    var h = head('Daily stock check', true) + '<p class="mut" style="margin-bottom:12px">Used each day = last count + goods in − waste − today\'s count. Red = much more than usual (check it).</p>';
    h += dl.length ? '<div class="card" style="overflow:auto"><table class="t"><tr><th>Item</th>' + dl.map(function (d) { return '<th>' + d.slice(5) + '</th>'; }).join('') + '<th>Now</th></tr>' + daily.map(function (i) { var u = j.usage[i.id] || {}, vals = Object.keys(u).map(function (k) { return u[k]; }), avg = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : 0; return '<tr><td>' + esc(i.name) + '</td>' + dl.map(function (d) { var v = u[d]; return '<td style="' + (v != null && avg > 0 && v > avg * 1.6 && v - avg >= 1 ? 'color:#ff8fa3;font-weight:700' : '') + '">' + (v == null ? '·' : v) + '</td>'; }).join('') + '<td><b>' + (i.qty == null ? '–' : +i.qty) + '</b></td></tr>'; }).join('') + '</table></div>' : '<div class="card mut">Usage shows after two daily checks.</div>';
    h += '<div class="sec">Items on the daily list (' + daily.length + ')</div><div class="search"><span class="i">🔎</span><input class="in" placeholder="Find an item to add or remove"></div><div id="dl"></div>';
    el.innerHTML = h;
    function draw(q) { var arr = q ? W.SWsearch(q, j.items).slice(0, 20) : daily; $('#dl').innerHTML = arr.map(function (i) { return '<div class="row"><span class="tx"><b>' + esc(i.name) + '</b><small>' + esc(S.cats[i.cat] || '') + '</small></span><button class="sw' + (+i.daily ? ' on' : '') + '" data-t="' + i.id + '"></button></div>'; }).join(''); $$('[data-t]', el).forEach(function (b) { b.onclick = function () { var it = j.items.filter(function (x) { return x.id == b.getAttribute('data-t'); })[0]; it.daily = +it.daily ? 0 : 1; b.classList.toggle('on', !!it.daily); api('adm_daily_set', { id: it.id, on: it.daily }).catch(err); daily = j.items.filter(function (i) { return +i.daily; }); }; }); }
    draw(''); $('.search input', el).oninput = function () { draw(this.value.trim()); };
  }).catch(err);
};

/* ================= IN & OUT (goods in, money out, waste, counts) ================= */
V.arecs = function (el, tab) {
  W.SWtop('In & out'); tab = tab || 'goodsin';
  var tabs = [['goodsin', '🚚 Goods in'], ['waste', '🗑️ Waste'], ['petty', '💸 Money out'], ['counts', '📋 Counts']];
  var q = tab === 'waste' || tab === 'counts' ? api('adm_logs', null, 'k=' + tab + '&days=60') : api('adm_recs', null, 'k=' + tab + '&days=60');
  q.then(function (j) {
    var h = head('In & out', true) + '<div class="chips" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var r = j.rows;
    if (tab === 'goodsin') h += r.map(function (x) { var d = x.data; return '<div class="card"><div style="display:flex;gap:12px">' + img(x.photos[0]) + '<div style="flex:1"><b>' + esc(d.from) + '</b> <span class="dim small">' + U.dt(+x.at) + ' ' + U.tm(+x.at) + ' · ' + esc(x.by_name) + '</span><div class="small mut">' + (d.lines || []).map(function (l) { return esc(l.qty + ' × ' + l.name); }).join(', ') + (d.temp != null ? ' · ' + d.temp + '°C' : '') + '</div>' + (d.problem ? '<div class="tag r">' + esc(d.problem) + '</div>' : '') + '</div></div></div>'; }).join('');
    if (tab === 'petty') h += r.map(function (x) { return '<div class="row">' + img(x.photos[0]) + '<span class="tx"><b>' + U.money(x.data.amount) + ' · ' + esc(x.data.what) + '</b><small>' + U.dt(+x.at) + ' · ' + esc(x.by_name) + '</small></span></div>'; }).join('');
    if (tab === 'waste') { var tot = 0; r.forEach(function (x) { tot += +x.cost || 0; }); h += '<div class="card"><div class="kv"><span>Cost of waste (60 days, items with a cost set)</span><b>' + U.money(tot) + '</b></div></div>' + r.map(function (x) { return '<div class="row">' + (x.photo ? img(x.photo) : '') + '<span class="tx"><b>' + esc(x.qty + ' × ' + (x.item || '?')) + '</b><small>' + esc(x.reason) + ' · ' + esc(x.by_name) + ' ' + U.dt(+x.at) + '</small></span><span class="end">' + (x.cost != null ? U.money(x.cost) : '') + '</span></div>'; }).join(''); }
    if (tab === 'counts') h += r.map(function (x) { return '<button class="row" data-c="' + x.id + '"><span class="tx"><b>' + (x.kind === 'daily' ? 'Daily check' : 'Full count') + ' · ' + U.dt(+x.at) + '</b><small>' + x.lines + ' items · ' + esc(x.by_name) + '</small></span><span class="end">›</span></button>'; }).join('');
    if (!r.length) h += '<div class="empty">Nothing yet</div>';
    el.innerHTML = h;
    $$('[data-t]', el).forEach(function (b) { b.onclick = function () { V.arecs(el, b.getAttribute('data-t')); }; });
    $$('[data-c]', el).forEach(function (b) { b.onclick = function () { api('adm_count', null, 'id=' + b.getAttribute('data-c')).then(function (c) { W.SWsheet('<h2>Count</h2><table class="t">' + c.rows.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="dim">' + esc(x.pack || x.unit || '') + '</td><td><b>' + (+x.qty) + '</b></td></tr>'; }).join('') + '</table>'); }).catch(err); }; });
  }).catch(err);
};

/* ================= FOOD SAFETY ================= */
V.asafety = function (el, tab) {
  W.SWtop('Food safety'); tab = tab || 'days';
  var to = shopDay(), from = addD(to, -6);
  var tabs = [['days', '📆 Day by day'], ['temps', '🌡️ Temperatures'], ['allerg', '⚠️ Allergens']];
  if (S.mod.pack) tabs.push(['pack', '🖨️ Inspection pack']);
  var head2 = head('Food safety', true) + '<div class="chips" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
  function wireTabs() { $$('[data-t]', el).forEach(function (b) { b.onclick = function () { V.asafety(el, b.getAttribute('data-t')); }; }); }
  if (tab === 'allerg') return allergenEditor(el, head2, wireTabs);
  if (tab === 'pack') { el.innerHTML = head2 + '<div class="card"><p class="mut">Pick dates, then print or save as PDF.</p><div class="grid g2" style="margin-top:10px"><div class="f"><label>From</label><input class="in" type="date" id="pf" value="' + addD(to, -27) + '"></div><div class="f"><label>To</label><input class="in" type="date" id="pt" value="' + to + '"></div></div><button class="btn y full" data-go2>Open inspection pack</button></div>'; wireTabs(); $('[data-go2]', el).onclick = function () { window.open('/snwstaff/pack.php?from=' + $('#pf').value + '&to=' + $('#pt').value, '_blank'); }; return; }
  api('adm_compliance', null, 'from=' + from + '&to=' + to).then(function (j) {
    var h = head2;
    if (tab === 'temps') {
      h += j.temps.length ? '<div class="card"><table class="t"><tr><th>When</th><th>What</th><th>°C</th><th>Who</th><th></th></tr>' + j.temps.slice().reverse().map(function (t) { return '<tr><td>' + U.dt(+t.at) + ' ' + U.tm(+t.at) + '</td><td>' + esc(t.point) + (t.item ? ' · ' + esc(t.item) : '') + '</td><td><b>' + (+t.value) + '</b></td><td>' + esc(t.by_name) + '</td><td>' + (+t.ok ? '✅' : '<span class="tag r">' + esc(t.action) + '</span>') + '</td></tr>'; }).join('') + '</table></div>' : '<div class="empty">No readings yet</div>';
    } else {
      var d = to; h += '<p class="mut" style="margin-bottom:10px">Red = not done that day.</p>';
      for (var i = 0; i < 7 && d >= j.since; i++, d = addD(d, -1)) {
        var key = 'd' + d, miss = j.tasks.filter(function (t) { return ['open', 'close', 'daily'].indexOf(t.freq) >= 0 && !j.done.some(function (x) { return x.task_id == t.id && x.pkey === key; }); });
        var dAt = new Date(d + 'T06:00').getTime() / 1000, temps = j.temps.filter(function (t) { return t.at >= dAt && t.at < dAt + 86400 && t.kind !== 'delivery'; });
        var dues = j.due.filter(function (x) { return x.k.slice(-10) === d; });
        h += '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b class="bc" style="font-size:22px">' + U.dday(d) + '</b>' + (miss.length ? '<span class="tag r">' + miss.length + ' jobs missed</span>' : '<span class="tag g">All jobs done</span>') + '</div><div class="small mut" style="margin-top:6px">🌡️ ' + temps.length + ' readings' + (temps.some(function (t) { return !+t.ok; }) ? ' · <span style="color:#ff8fa3">problem logged</span>' : '') + (dues.filter(function (x) { return x.late_min > 0; }).length ? ' · ⏰ ' + dues.filter(function (x) { return x.late_min > 0; }).map(function (x) { return esc(x.k.split('-')[0]) + ' ' + x.late_min + 'm late'; }).join(', ') : '') + '</div>' + (miss.length ? '<details style="margin-top:6px"><summary class="small" style="color:#ff8fa3;cursor:pointer">Show missed</summary>' + miss.map(function (t) { return '<div class="small flagline">• ' + esc(t.title) + '</div>'; }).join('') + '</details>' : '') + '</div>';
      }
    }
    el.innerHTML = h; wireTabs();
  }).catch(err);
};
function allergenEditor(el, head2, wireTabs) {
  api('allergens').then(function (j) {
    var L = j.list, N = j.names, cyc = { '?': 'y', y: 'n', n: 'm', m: '?' }, lab = { '?': '?', y: '●', n: '–', m: 'may' };
    function draw() {
      var unc = L.filter(function (x) { return !x.confirmed; }).length;
      el.innerHTML = head2 + '<div class="banner">Never guess allergens. Only ticks that the menu itself proves are filled in (e.g. cheese = milk). Check each item against the supplier spec sheets, then tap “Checked”. ' + unc + ' left.</div><p class="small mut" style="margin-bottom:10px">Tap a box to change it: ? → ● contains → – none → may contain.</p>' +
        L.map(function (x, i) { return '<div class="card"><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><b style="flex:1">' + esc(x.name) + '</b><button class="btn sm ' + (x.confirmed ? 'g' : '') + '" data-cf="' + i + '">' + (x.confirmed ? '✓ Checked' : 'Mark checked') + '</button></div><div class="al">' + N.map(function (n) { var v = x.a[n]; return '<div class="' + (v === 'y' ? 'y' : v === 'n' ? 'n' : v === 'm' ? 'm' : 'q') + '" data-c="' + i + '|' + esc(n) + '" style="cursor:pointer"><b>' + lab[v] + '</b>' + esc(n) + '</div>'; }).join('') + '</div></div>'; }).join('') +
        '<div class="btns noprint"><button class="btn y" data-save>Save matrix</button><a class="btn" style="text-decoration:none" target="_blank" href="/snwstaff/pack.php?allergens=1">🖨️ Print</a></div>';
      wireTabs();
      $$('[data-c]', el).forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-c').split('|'), x = L[+p[0]]; x.a[p[1]] = cyc[x.a[p[1]]] || '?'; x.confirmed = false; var v = x.a[p[1]]; b.className = v === 'y' ? 'y' : v === 'n' ? 'n' : v === 'm' ? 'm' : 'q'; $('b', b).textContent = lab[v]; }; });
      $$('[data-cf]', el).forEach(function (b) { b.onclick = function () { var x = L[+b.getAttribute('data-cf')]; if (!x.confirmed && N.some(function (n) { return x.a[n] === '?'; })) return toast('Fill every box first (no ? left)', true); x.confirmed = !x.confirmed; draw(); }; });
      $('[data-save]', el).onclick = function () { api('adm_allergens_save', { list: L }).then(function () { toast('Saved'); }).catch(err); };
    }
    draw();
  }).catch(err);
}

/* ================= STAFF ================= */
V.astaff = function (el) {
  W.SWtop('Staff');
  Promise.all([api('adm_staff'), api('adm_reads'), S.mod.training ? api('adm_recs', null, 'k=cert&days=3000') : Promise.resolve({ rows: [] }), S.mod.training ? api('adm_recs', null, 'k=induction&days=3000') : Promise.resolve({ rows: [] })]).then(function (r) {
    var st = r[0].staff, rd = r[1], certs = r[2].rows, ind = r[3].rows;
    var h = head('Staff', true) + '<button class="btn y full" data-new style="margin-bottom:14px">＋ Add staff member</button>' +
      st.map(function (s) { var al = rd.allergens.filter(function (a) { return a.name === s.name; }).length; var cs = certs.filter(function (c) { return +c.staff_id === +s.id || +(c.data.staff_id || 0) === +s.id; }); return '<button class="row" data-ed="' + s.id + '" style="' + (+s.active ? '' : 'opacity:.5') + '">' + (s.ref_photo ? '<img class="thumb" src="/snwstaff/photo.php?f=' + encodeURIComponent(s.ref_photo) + '">' : '<span class="ic">👤</span>') + '<span class="tx"><b>' + esc(s.name) + (+s.active ? '' : ' (left)') + '</b><small>' + esc(s.role || '') + (s.rate_p ? ' · ' + U.money(s.rate_p / 100) + '/h' : '') + (s.has_pin ? '' : ' · no PIN') + (S.mod.allergens ? ' · allergens ' + (al ? 'read ✓' : 'not read') : '') + (S.mod.training ? ' · ' + cs.length + ' certificates' : '') + '</small></span><span class="end">›</span></button>'; }).join('');
    if (S.mod.training) {
      var soon = certs.filter(function (c) { return c.data.expires && c.data.expires <= addD(shopDay(), 30); });
      h += '<div class="sec">Certificates</div>' + (soon.length ? soon.map(function (c) { return '<div class="row over"><span class="tx"><b>' + esc(c.data.title) + ' · ' + esc(c.data.who) + '</b><small>expires ' + esc(c.data.expires) + '</small></span></div>'; }).join('') : '') +
        certs.map(function (c) { return '<div class="row">' + img(c.photos[0]) + '<span class="tx"><b>' + esc(c.data.title) + '</b><small>' + esc(c.data.who) + ' · expires ' + esc(c.data.expires || '–') + '</small></span><button class="btn sm" data-dc="' + c.id + '">✕</button></div>'; }).join('') + '<button class="btn full" data-cert>＋ Add certificate</button>';
    }
    el.innerHTML = h;
    $('[data-new]', el).onclick = function () { staffSheet(null, function () { V.astaff(el); }); };
    $$('[data-ed]', el).forEach(function (b) { b.onclick = function () { staffSheet(st.filter(function (s) { return s.id == b.getAttribute('data-ed'); })[0], function () { V.astaff(el); }, ind); }; });
    var cb = $('[data-cert]', el); if (cb) cb.onclick = function () { var ph = {}; var s = W.SWsheet('<h2>Add certificate</h2><div class="f"><label>Who</label><select class="in" id="cw">' + st.filter(function (x) { return +x.active; }).map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select></div><div class="f"><label>What</label><input class="in" id="ct" value="Food hygiene level 2"></div><div class="f"><label>Expires</label><input class="in" type="date" id="ce"></div><div class="btns" style="margin-bottom:12px">' + W.SWph.btn('c', 'Photo of certificate') + '</div><button class="btn y full" data-ok>Save</button>'); W.SWph.wire(s.el, ph); $('[data-ok]', s.el).onclick = function () { var sel = $('#cw', s.el); api('adm_rec_save', { kind: 'cert', data: { staff_id: +sel.value, who: sel.options[sel.selectedIndex].text, title: $('#ct', s.el).value, expires: $('#ce', s.el).value }, photo: ph.c || '' }).then(function () { s.close(); V.astaff(el); }).catch(err); }; };
    $$('[data-dc]', el).forEach(function (b) { b.onclick = function () { api('adm_rec_del', { id: +b.getAttribute('data-dc') }).then(function () { V.astaff(el); }).catch(err); }; });
  }).catch(err);
};
function staffSheet(s, after, ind) {
  s = s || { active: 1 }; var u = {}; try { u = JSON.parse(s.usual || '{}'); } catch (e) {}
  var fld = function (k, l, ph, t) { return '<div class="f"><label>' + l + '</label><input class="in" data-f="' + k + '" value="' + esc(s[k] || '') + '" placeholder="' + esc(ph || '') + '"' + (t ? ' type="' + t + '"' : '') + '></div>'; };
  var h = '<h2>' + (s.id ? esc(s.name) : 'New staff member') + '</h2>' + fld('name', 'Full name') + fld('role', 'Job', 'e.g. Kitchen, Front, Manager') +
    '<div class="f"><label>' + (s.id ? 'New PIN (leave empty to keep)' : 'PIN (4 numbers)') + '</label><div style="display:flex;gap:8px"><input class="in num" data-f="pin" inputmode="numeric" maxlength="4" style="flex:1"><button class="btn" data-sug>Make one</button></div></div>' +
    '<div class="grid g2"><div class="f"><label>Hourly rate £</label><input class="in" data-f="rate" inputmode="decimal" value="' + (s.rate_p ? (s.rate_p / 100).toFixed(2) : '') + '" placeholder="12.71"></div>' + fld('start_date', 'Started', '', 'date') + '</div>' +
    '<div class="f"><label>Usual start time each day (for late alerts)</label><div class="grid" style="grid-template-columns:repeat(7,1fr);gap:6px">' + DN.map(function (d, i) { return '<div><div class="small dim ctr">' + d + '</div><input class="in" data-u="' + (i + 1) + '" value="' + esc(u[i + 1] || '') + '" placeholder="–" style="padding:8px 4px;text-align:center;font-size:14px;min-height:44px"></div>'; }).join('') + '</div></div>' +
    '<details><summary class="sec" style="cursor:pointer">Personal details (only you see these)</summary>' + fld('phone', 'Phone') + fld('email', 'Email') + fld('ni', 'National Insurance number') + fld('dob', 'Date of birth', '', 'date') + fld('address', 'Address') + fld('emergency', 'Emergency contact') + '<div class="f"><label>Notes</label><textarea class="in" data-f="notes">' + esc(s.notes || '') + '</textarea></div></details>';
  if (s.id && S.mod.training && ind) {
    var mine = ind.filter(function (r) { return +r.staff_id === +s.id || +(r.data.staff_id || 0) === +s.id; }).map(function (r) { return r.data.item; });
    h += '<div class="sec">Induction</div>' + (S.set.induction || W.SWS.indList || []).map(function (it) { var ok = mine.indexOf(it) >= 0; return '<div class="kv"><span>' + esc(it) + '</span>' + (ok ? '<span class="tag g">Done</span>' : '<button class="btn sm" data-ind="' + esc(it) + '">Mark done</button>') + '</div>'; }).join('');
  }
  h += '<div class="btns" style="margin-top:8px"><button class="btn y" data-ok>Save</button>' + (s.id && +s.active ? '<button class="btn r" data-del>They left</button>' : '') + '</div>';
  var sh = W.SWsheet(h);
  $('[data-sug]', sh.el).onclick = function () { api('adm_pin_suggest', {}).then(function (j) { $('[data-f="pin"]', sh.el).value = j.pin; }).catch(err); };
  $$('[data-ind]', sh.el).forEach(function (b) { b.onclick = function () { api('adm_rec_save', { kind: 'induction', data: { staff_id: s.id, item: b.getAttribute('data-ind') } }).then(function () { b.outerHTML = '<span class="tag g">Done</span>'; }).catch(err); }; });
  $('[data-ok]', sh.el).onclick = function () {
    var d = { id: s.id || 0, usual: {} }; $$('[data-f]', sh.el).forEach(function (f) { d[f.getAttribute('data-f')] = f.value; }); $$('[data-u]', sh.el).forEach(function (f) { if (f.value.trim()) d.usual[f.getAttribute('data-u')] = f.value.trim().replace('.', ':').replace(/^(\d):/, '0$1:'); });
    api('adm_staff_save', d).then(function () { sh.close(); toast('Saved' + (d.pin ? ' · PIN ' + d.pin : '')); after(); }).catch(err);
  };
  var del = $('[data-del]', sh.el); if (del) del.onclick = function () { W.SWconfirm(s.name + ' left?', 'Their PIN stops working. Their hours stay in the timesheets.', 'Yes, they left', true).then(function (y) { if (y) api('adm_staff_del', { id: s.id }).then(function () { sh.close(); after(); }).catch(err); }); };
}

/* ================= ROTA + TIME OFF (module) ================= */
V.arota = function (el, wk) {
  W.SWtop('Rota'); wk = wk || monday(shopDay());
  Promise.all([api('adm_staff'), api('adm_recs', null, 'k=shift&days=60'), api('adm_recs', null, 'k=holiday&days=400'), api('adm_recs', null, 'k=avail&days=400')]).then(function (r) {
    var st = r[0].staff.filter(function (s) { return +s.active; }), sh = r[1].rows, hol = r[2].rows, av = r[3].rows;
    var days = []; for (var i = 0; i < 7; i++) days.push(addD(wk, i));
    var h = head('Rota & time off', true) + '<div class="btns" style="margin-bottom:12px"><button class="btn sm" data-wk="' + addD(wk, -7) + '">‹</button><button class="btn sm" style="flex:3">Week of ' + U.dday(wk) + '</button><button class="btn sm" data-wk="' + addD(wk, 7) + '">›</button></div>';
    var pend = hol.filter(function (x) { return x.status === 'pending'; });
    if (pend.length) h += '<div class="sec">Time off to answer</div>' + pend.map(function (x) { return '<div class="row' + (x.data.clash ? ' over' : '') + '"><span class="tx"><b>' + esc(x.by_name) + ' · ' + esc(x.data.from) + (x.data.to !== x.data.from ? ' → ' + esc(x.data.to) : '') + '</b><small>' + esc(x.data.why || '') + (x.data.clash ? ' · clashes with ' + x.data.clash + ' booked shift(s)' : '') + '</small></span><button class="btn sm g" data-h="' + x.id + '|approved">Yes</button><button class="btn sm" data-h="' + x.id + '|declined">No</button></div>'; }).join('');
    h += '<div class="card" style="overflow:auto"><table class="t"><tr><th></th>' + days.map(function (d) { return '<th>' + U.dday(d).slice(0, 6) + '</th>'; }).join('') + '</tr>' + st.map(function (s) {
      var a = (av.filter(function (x) { return +x.staff_id === +s.id; })[0] || { data: { days: {} } }).data.days || {};
      return '<tr><td><b>' + esc(s.name.split(' ')[0]) + '</b></td>' + days.map(function (d, i) {
        var mine = sh.filter(function (x) { return +x.data.staff_id === +s.id && x.data.day === d; }), off = hol.some(function (x) { return +x.staff_id === +s.id && x.status === 'approved' && x.data.from <= d && x.data.to >= d; });
        return '<td style="min-width:86px">' + mine.map(function (x) { return '<button class="tag ' + (off ? 'r' : 'y') + '" data-ds="' + x.id + '">' + esc(x.data.start + '–' + x.data.end) + ' ✕</button>'; }).join('') + (off ? '<span class="tag r">Off</span>' : '') + (!mine.length && !off ? '<button class="btn sm" data-ns="' + s.id + '|' + d + '" title="' + esc(a[i + 1] || 'availability not set') + '" style="min-height:34px;padding:0 10px">＋</button><div class="small dim">' + esc(a[i + 1] || '') + '</div>' : '') + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</table></div>';
    el.innerHTML = h;
    $$('[data-wk]', el).forEach(function (b) { b.onclick = function () { V.arota(el, b.getAttribute('data-wk')); }; });
    $$('[data-h]', el).forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-h').split('|'); api('adm_rec_save', { kind: 'holiday', id: +p[0], status: p[1], data: {} }).then(function () { V.arota(el, wk); }).catch(err); }; });
    $$('[data-ds]', el).forEach(function (b) { b.onclick = function () { api('adm_rec_del', { id: +b.getAttribute('data-ds') }).then(function () { V.arota(el, wk); }).catch(err); }; });
    $$('[data-ns]', el).forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-ns').split('|'); var s = W.SWsheet('<h2>Book a shift · ' + U.dday(p[1]) + '</h2><div class="grid g2"><div class="f"><label>Start</label><input class="in" type="time" id="rs" value="' + esc(S.set.open || '17:00') + '"></div><div class="f"><label>End</label><input class="in" type="time" id="re" value="' + esc(S.set.close || '01:00') + '"></div></div><button class="btn y full" data-ok>Book</button>'); $('[data-ok]', s.el).onclick = function () { api('adm_rec_save', { kind: 'shift', data: { staff_id: +p[0], day: p[1], start: $('#rs', s.el).value, end: $('#re', s.el).value } }).then(function () { s.close(); V.arota(el, wk); }).catch(err); }; }; });
  }).catch(err);
};

/* ================= MAINTENANCE (module) ================= */
V.amaint = function (el) {
  W.SWtop('Maintenance');
  api('adm_recs', null, 'k=maint&days=3000').then(function (j) {
    var types = ['Pest control visit', 'Extraction / duct clean', 'Gas safety check', 'Fire extinguisher service', 'PAT testing', 'Equipment repair', 'Other'];
    var h = head('Pest & maintenance', true) + '<button class="btn y full" data-new style="margin-bottom:14px">＋ Log a visit / job</button>' + (j.rows.length ? j.rows.map(function (r) { var d = r.data, due = d.next && d.next <= addD(shopDay(), 7); return '<div class="row' + (due ? ' over' : '') + '">' + img(r.photos[0]) + '<span class="tx"><b>' + esc(d.type) + '</b><small>' + esc(d.date || '') + (d.note ? ' · ' + esc(d.note) : '') + (d.next ? ' · next due ' + esc(d.next) : '') + '</small></span><button class="btn sm" data-del="' + r.id + '">✕</button></div>'; }).join('') : '<div class="empty">Nothing logged yet</div>');
    el.innerHTML = h;
    $('[data-new]', el).onclick = function () { var ph = {}; var s = W.SWsheet('<h2>Log a visit / job</h2><div class="f"><label>What</label><select class="in" id="mt">' + types.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></div><div class="grid g2"><div class="f"><label>Date</label><input class="in" type="date" id="md" value="' + shopDay() + '"></div><div class="f"><label>Next due</label><input class="in" type="date" id="mn"></div></div><div class="f"><input class="in" id="mo" placeholder="Notes (company, what was done, cost)"></div><div class="btns" style="margin-bottom:12px">' + W.SWph.btn('m', 'Photo of report / certificate') + '</div><button class="btn y full" data-ok>Save</button>'); W.SWph.wire(s.el, ph); $('[data-ok]', s.el).onclick = function () { api('adm_rec_save', { kind: 'maint', data: { type: $('#mt', s.el).value, date: $('#md', s.el).value, next: $('#mn', s.el).value, note: $('#mo', s.el).value, title: $('#mt', s.el).value }, photo: ph.m || '' }).then(function () { s.close(); V.amaint(el); }).catch(err); }; };
    $$('[data-del]', el).forEach(function (b) { b.onclick = function () { api('adm_rec_del', { id: +b.getAttribute('data-del') }).then(function () { V.amaint(el); }).catch(err); }; });
  }).catch(err);
};

/* ================= SUGGESTED ORDERS (module) ================= */
V.aorders = function (el) {
  W.SWtop('Suggested orders');
  api('adm_orders').then(function (j) {
    var by = {}; j.rows.forEach(function (r) { (by[r.supplier || 'No supplier set'] = by[r.supplier || 'No supplier set'] || []).push(r); });
    var h = head('Suggested orders', true) + '<p class="mut" style="margin-bottom:12px">Items at or below their minimum. Set minimums on each item in Stock.</p>';
    h += Object.keys(by).length ? Object.keys(by).map(function (s) { return '<div class="card"><b class="bc" style="font-size:22px">' + esc(s) + '</b>' + by[s].map(function (r) { var need = r.par != null ? Math.max(0, r.par - (r.qty || 0)) : ''; return '<div class="kv"><span>' + esc(r.name) + ' <span class="dim small">' + esc(r.pack || '') + '</span></span><span>have ' + (r.qty == null ? '?' : +r.qty) + (need !== '' ? ' · <b>order ' + need + '</b>' : '') + '</span></div>'; }).join('') + '</div>'; }).join('') : '<div class="empty">Nothing below minimum</div>';
    var sug = Object.keys(j.suggest_min); if (sug.length) h += '<div class="sec">Suggested minimums (about two days of use)</div>' + sug.map(function (id) { var it = (S.items || []).filter(function (x) { return x.id == id; })[0]; return '<div class="kv"><span>' + esc(it ? it.name : '#' + id) + '</span><b>' + j.suggest_min[id] + '</b></div>'; }).join('');
    el.innerHTML = h;
  }).catch(err);
};

/* ================= MESSAGES ================= */
V.anews = function (el) {
  W.SWtop('Messages');
  Promise.all([api('adm_logs', null, 'k=notes&days=30'), api('adm_reads')]).then(function (r) {
    var rows = r[0].rows, rd = r[1], names = rd.staff.map(function (s) { return s.name; });
    var h = head('Messages', true) + '<div class="card"><b>📌 Announcement to staff</b><p class="small mut" style="margin:4px 0 10px">Shows on the tablet and their phones until they tap “I\'ve read it”.</p><textarea class="in" id="nt" placeholder="e.g. New menu starts Monday. Read the allergen list."></textarea><button class="btn y full" data-pin style="margin-top:10px">Post announcement</button></div>';
    h += rows.map(function (n) { var who = rd.rows.filter(function (x) { return +x.note_id === +n.id; }).map(function (x) { return x.name; }), not = names.filter(function (x) { return who.indexOf(x) < 0; }); return '<div class="card"><div class="small dim">' + (n.kind === 'pinned' ? '📌 Announcement' : '📝 Handover · ' + esc(n.by_name)) + ' · ' + U.dt(+n.at) + ' ' + U.tm(+n.at) + '</div><div style="white-space:pre-wrap;margin:6px 0">' + esc(n.text) + '</div>' + (n.kind === 'pinned' ? '<div class="small">✅ ' + (who.length ? esc(who.join(', ')) : 'nobody yet') + (not.length ? '<br><span class="flagline">Not read: ' + esc(not.join(', ')) + '</span>' : '') + '</div>' : '') + '<button class="btn sm" data-del="' + n.id + '" style="margin-top:8px">Delete</button></div>'; }).join('');
    el.innerHTML = h;
    $('[data-pin]', el).onclick = function () { var t = $('#nt').value.trim(); if (!t) return; api('note_add', { text: t, pinned: 1 }).then(function () { toast('Posted'); V.anews(el); }).catch(err); };
    $$('[data-del]', el).forEach(function (b) { b.onclick = function () { api('adm_note_del', { id: +b.getAttribute('data-del') }).then(function () { b.closest('.card').remove(); }).catch(err); }; });
  }).catch(err);
};

/* ================= TABLET SCREENS (owner can use every screen) ================= */
V.atablet = function (el) {
  W.SWtop('Tablet screens');
  var T = [['sales', '💷', 'Sales log'], ['cashup', '💰', 'Cash-up'], ['daily', '📋', 'Daily stock'], ['goodsin', '🚚', 'Something arrived'], ['waste', '🗑️', 'Waste'], ['petty', '💸', 'Money out'], ['temps', '🌡️', 'Temperatures'], ['clean', '🧽', 'Cleaning'], ['count', '📦', 'Full count A–Z'], ['handover', '📝', 'Handover'], ['help', '🆘', 'Help'], ['allergens', '⚠️', 'Allergens'], ['prep', '🔪', 'Prep guide'], ['guide', '❓', 'How it works']];
  el.innerHTML = head('Tablet screens', true) + '<p class="mut" style="margin-bottom:12px">Use any staff screen yourself (logged as Owner). Good for the first A–Z count.</p><div class="tiles">' + T.map(function (t) { return '<button class="tile" data-go="' + t[0] + '"><span style="font-size:32px">' + t[1] + '</span>' + t[2] + '</button>'; }).join('') + '</div>';
};

/* ================= SETTINGS ================= */
V.aset = function (el, tab) {
  W.SWtop('Settings'); tab = tab || 'modules';
  var tabs = [['modules', 'Features'], ['tablets', 'Tablets'], ['times', 'Times & money'], ['channels', 'Sales channels'], ['deliv', 'Deliveries'], ['tasks', 'Cleaning jobs'], ['help', 'Help cards'], ['more', 'More'], ['audit', 'Audit log']];
  api('adm_devices').then(function (j) {
    var set = j.settings; S.set = set;
    var h = head('Settings', true) + '<div class="chips" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="sbody"></div>';
    el.innerHTML = h;
    $$('[data-t]', el).forEach(function (b) { b.onclick = function () { V.aset(el, b.getAttribute('data-t')); }; });
    var B = $('#sbody'), save = function (d, msg) { return api('adm_settings', d).then(function (r) { S.set = r.settings; S.mod = r.settings.modules; drawMenu(); toast(msg || 'Saved'); }).catch(err); };
    if (tab === 'modules') {
      var ML = { clock: 'Clock in / out', now: 'Now screen', sales: 'Sales logs', cashup: 'Cash-up', petty: 'Money out', goodsin: 'Goods in + delivery schedule', waste: 'Waste & staff meals', daily: 'Daily stock check', stock: 'Stock list & full count', clean: 'Cleaning & checks', temps: 'Temperatures', handover: 'Handover notes', news: 'Announcements', help: 'Help cards', rota: 'Rota, availability & time off', training: 'Training & certificates', maint: 'Pest & maintenance log', reviews: 'Google reviews target', prep: 'Prep guide', orders: 'Suggested orders', pack: 'Inspection pack', allergens: 'Allergens for staff (only once you\'ve checked them)' };
      B.innerHTML = '<p class="mut" style="margin-bottom:12px">Turn features on when you\'re ready. Off = staff don\'t see it.</p>' + Object.keys(ML).map(function (k) { return '<div class="row"><span class="tx"><b>' + ML[k] + '</b></span><button class="sw' + (set.modules[k] ? ' on' : '') + '" data-m="' + k + '"></button></div>'; }).join('');
      $$('[data-m]', B).forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-m'), m = {}; m[k] = set.modules[k] ? 0 : 1; set.modules[k] = m[k]; b.classList.toggle('on', !!m[k]); save({ modules: m }); }; });
    }
    if (tab === 'tablets') {
      B.innerHTML = '<div class="card"><b>Register the shop tablet</b><ol class="mut" style="margin:8px 0 12px 20px;line-height:1.7"><li>On the tablet, open <b>smrgraphics.co.uk/snw</b></li><li>Tap “Set up this device as the shop tablet”</li><li>Type the code below (works for 15 minutes)</li><li>Add it to the Home Screen so it opens full screen</li></ol><div style="display:flex;gap:8px"><input class="in" id="tn" placeholder="Name (e.g. Counter tablet)" style="flex:1"><button class="btn y" data-code>Make a code</button></div><div id="code"></div></div>' +
        j.devices.map(function (d) { return '<div class="row" style="' + (+d.revoked ? 'opacity:.5' : '') + '"><span class="ic">📱</span><span class="tx"><b>' + esc(d.name) + '</b><small>added ' + U.dt(+d.created_at) + ' · last used ' + U.dt(+d.last_seen) + ' ' + U.tm(+d.last_seen) + '</small></span><button class="btn sm" data-rv="' + d.id + '|' + (+d.revoked) + '">' + (+d.revoked ? 'Restore' : 'Remove') + '</button></div>'; }).join('');
      $('[data-code]', B).onclick = function () { api('adm_pair_code', { name: $('#tn').value }).then(function (c) { $('#code').innerHTML = '<div class="ctr" style="margin-top:14px"><div class="tot" style="font-size:64px;letter-spacing:.12em;animation:pop .5s var(--sp)">' + c.code + '</div><div class="small mut">Type this on the tablet within 15 minutes</div></div>'; }).catch(err); };
      $$('[data-rv]', B).forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-rv').split('|'); api('adm_device_revoke', { id: +p[0], undo: +p[1] }).then(function () { V.aset(el, 'tablets'); }).catch(err); }; });
    }
    if (tab === 'times') {
      B.innerHTML = '<div class="grid g2"><div class="f"><label>Opens</label><input class="in" type="time" id="o" value="' + set.open + '"></div><div class="f"><label>Closes</label><input class="in" type="time" id="c" value="' + set.close + '"></div><div class="f"><label>Late after (minutes)</label><input class="in" id="g" inputmode="numeric" value="' + set.grace + '"></div><div class="f"><label>Till float £</label><input class="in" id="fl" inputmode="decimal" value="' + set['float'] + '"></div></div>' +
        '<div class="f"><label>Sales log times (comma between; “close” = closing)</label><input class="in" id="sl" value="' + esc(set.sales_slots.join(', ')) + '"></div><div class="f"><label>Temperature check times</label><input class="in" id="tt" value="' + esc(set.temp_times.join(', ')) + '"></div>' +
        '<div class="f"><label>Fridges, freezers, hot holding (one per line: name | fridge/freezer/hot)</label><textarea class="in" id="pts" style="min-height:150px">' + esc(set.points.map(function (p) { return p.n + ' | ' + p.k; }).join('\n')) + '</textarea></div><button class="btn y full" data-save>Save</button>';
      $('[data-save]', B).onclick = function () { save({ open: $('#o').value, close: $('#c').value, grace: +$('#g').value, 'float': +$('#fl').value, sales_slots: $('#sl').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean), temp_times: $('#tt').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean), points: $('#pts').value.split('\n').map(function (l) { var p = l.split('|'); return { n: (p[0] || '').trim(), k: (p[1] || 'fridge').trim() }; }) }); };
    }
    if (tab === 'channels') {
      var ch = set.channels.slice();
      var draw = function () { B.innerHTML = ch.map(function (c, i) { return '<div class="card"><div style="display:flex;gap:8px;margin-bottom:8px"><input class="in" data-n="' + i + '" value="' + esc(c.n) + '" style="flex:1"><button class="btn sm" data-rm="' + i + '">✕</button></div><label class="small mut"><input type="checkbox" data-p="' + i + '"' + (c.photo ? ' checked' : '') + '> Photo required</label><textarea class="in" data-h="' + i + '" style="margin-top:8px;min-height:70px" placeholder="Where to find it on the tablet">' + esc(c.help || '') + '</textarea></div>'; }).join('') + '<div class="btns"><button class="btn" data-add>＋ Channel</button><button class="btn y" data-save>Save</button></div>'; $$('[data-rm]', B).forEach(function (b) { b.onclick = function () { ch.splice(+b.getAttribute('data-rm'), 1); draw(); }; }); $('[data-add]', B).onclick = function () { collect(); ch.push({ n: '', photo: 1, help: 'Find the orders / daily summary screen on this tablet.' }); draw(); }; $('[data-save]', B).onclick = function () { collect(); save({ channels: ch }); }; };
      var collect = function () { ch = ch.map(function (c, i) { return { n: $('[data-n="' + i + '"]', B).value, photo: $('[data-p="' + i + '"]', B).checked ? 1 : 0, help: $('[data-h="' + i + '"]', B).value }; }); };
      draw();
    }
    if (tab === 'deliv') {
      var dl = (set.deliveries || []).slice();
      var drawD = function () { B.innerHTML = '<p class="mut" style="margin-bottom:12px">Expected deliveries show on the Now screen that day, and get flagged LATE if not logged by the end of the window.</p>' + dl.map(function (d, i) { return '<div class="card"><div style="display:flex;gap:8px;margin-bottom:8px"><input class="in" data-s="' + i + '" value="' + esc(d.sup) + '" placeholder="Supplier" style="flex:1"><button class="btn sm" data-rm="' + i + '">✕</button></div><div class="chips" style="margin-bottom:8px">' + DN.map(function (n, k) { return '<button data-dy="' + i + '|' + (k + 1) + '" class="' + ((d.days || []).indexOf(String(k + 1)) >= 0 ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div><div class="grid g2"><input class="in" type="time" data-f="' + i + '" value="' + esc(d.from || '12:00') + '"><input class="in" type="time" data-to="' + i + '" value="' + esc(d.to || '17:00') + '"></div><input class="in" data-w="' + i + '" value="' + esc(d.what || '') + '" placeholder="What\'s expected" style="margin-top:8px"></div>'; }).join('') + '<div class="btns"><button class="btn" data-add>＋ Delivery</button><button class="btn y" data-save>Save</button></div>';
        $$('[data-dy]', B).forEach(function (b) { b.onclick = function () { colD(); var p = b.getAttribute('data-dy').split('|'), d = dl[+p[0]]; d.days = d.days || []; var k = d.days.indexOf(p[1]); if (k >= 0) d.days.splice(k, 1); else d.days.push(p[1]); drawD(); }; });
        $$('[data-rm]', B).forEach(function (b) { b.onclick = function () { colD(); dl.splice(+b.getAttribute('data-rm'), 1); drawD(); }; });
        $('[data-add]', B).onclick = function () { colD(); dl.push({ sup: '', days: [], from: '12:00', to: '17:00', what: '' }); drawD(); };
        $('[data-save]', B).onclick = function () { colD(); save({ deliveries: dl }); };
      };
      var colD = function () { dl.forEach(function (d, i) { d.sup = $('[data-s="' + i + '"]', B).value; d.from = $('[data-f="' + i + '"]', B).value; d.to = $('[data-to="' + i + '"]', B).value; d.what = $('[data-w="' + i + '"]', B).value; }); };
      drawD();
    }
    if (tab === 'tasks') {
      api('tasks').then(function (t) {
        var F = [['open', 'Opening'], ['close', 'Closing'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']];
        B.innerHTML = F.map(function (f) { return '<div class="sec">' + f[1] + '</div>' + t.tasks.filter(function (x) { return x.freq === f[0]; }).map(function (x) { return '<div class="row"><span class="tx"><b>' + esc(x.title) + '</b><small>' + esc(x.area) + (+x.photo ? ' · 📷 photo needed' : '') + '</small></span><button class="btn sm" data-e="' + x.id + '">Edit</button></div>'; }).join(''); }).join('') + '<button class="btn y full" data-e="0">＋ Add a job</button>';
        $$('[data-e]', B).forEach(function (b) { b.onclick = function () { var x = t.tasks.filter(function (y) { return y.id == b.getAttribute('data-e'); })[0] || { id: 0, freq: 'daily', photo: 0, title: '', area: '' }; var s = W.SWsheet('<h2>' + (x.id ? 'Edit job' : 'New job') + '</h2><div class="f"><input class="in" id="tt" value="' + esc(x.title) + '" placeholder="What needs doing"></div><div class="f"><select class="in" id="tf">' + F.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === x.freq ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select></div><div class="f"><input class="in" id="ta" value="' + esc(x.area) + '" placeholder="Area (Kitchen, Front…)"></div><label class="small"><input type="checkbox" id="tp"' + (+x.photo ? ' checked' : '') + '> Needs a photo</label><div class="btns" style="margin-top:12px"><button class="btn y" data-ok>Save</button>' + (x.id ? '<button class="btn r" data-d>Delete</button>' : '') + '</div>'); $('[data-ok]', s.el).onclick = function () { api('adm_task_save', { id: x.id, title: $('#tt', s.el).value, freq: $('#tf', s.el).value, area: $('#ta', s.el).value, photo: $('#tp', s.el).checked ? 1 : 0 }).then(function () { s.close(); V.aset(el, 'tasks'); }).catch(err); }; var dd = $('[data-d]', s.el); if (dd) dd.onclick = function () { api('adm_task_del', { id: x.id }).then(function () { s.close(); V.aset(el, 'tasks'); }).catch(err); }; }; });
      }).catch(err);
    }
    if (tab === 'help') {
      api('help').then(function (hj) {
        var C = hj.cards;
        var drawH = function () { B.innerHTML = C.map(function (c, i) { return '<div class="card"><div style="display:flex;gap:8px;margin-bottom:8px"><select class="in" data-k="' + i + '" style="width:140px"><option value="what"' + (c.kind === 'what' ? ' selected' : '') + '>What to do if</option><option value="how"' + (c.kind === 'how' ? ' selected' : '') + '>How to make</option></select><input class="in" data-ti="' + i + '" value="' + esc(c.title) + '" style="flex:1"><button class="btn sm" data-rm="' + i + '">✕</button></div><textarea class="in" data-b="' + i + '" style="min-height:120px">' + esc(c.body) + '</textarea></div>'; }).join('') + '<div class="btns"><button class="btn" data-add>＋ Card</button><button class="btn y" data-save>Save</button></div>'; $$('[data-rm]', B).forEach(function (b) { b.onclick = function () { colH(); C.splice(+b.getAttribute('data-rm'), 1); drawH(); }; }); $('[data-add]', B).onclick = function () { colH(); C.push({ kind: 'how', title: '', body: '' }); drawH(); }; $('[data-save]', B).onclick = function () { colH(); api('adm_help_save', { cards: C }).then(function () { toast('Saved'); }).catch(err); }; };
        var colH = function () { C = C.map(function (c, i) { return { kind: $('[data-k="' + i + '"]', B).value, title: $('[data-ti="' + i + '"]', B).value, body: $('[data-b="' + i + '"]', B).value }; }); };
        drawH();
      }).catch(err);
    }
    if (tab === 'more') {
      var wk = monday(shopDay()), rv = (set.reviews || {})[wk] || { target: 10, got: 0, credit: '', prize: '' };
      B.innerHTML = '<div class="card"><b>⭐ Google reviews this week' + (set.modules.reviews ? '' : ' (feature off)') + '</b><div class="grid g2" style="margin-top:10px"><div class="f"><label>Target</label><input class="in" id="rt" value="' + rv.target + '"></div><div class="f"><label>Got so far</label><input class="in" id="rg" value="' + rv.got + '"></div></div><div class="f"><input class="in" id="rc" value="' + esc(rv.credit) + '" placeholder="Credited to (names)"></div><div class="f"><input class="in" id="rp" value="' + esc(rv.prize) + '" placeholder="Reward (shown to staff)"></div><button class="btn y full" data-rv>Save</button></div>' +
        '<div class="card"><b>🔪 Prep guide amounts' + (set.modules.prep ? '' : ' (feature off)') + '</b><p class="small mut">One per line: item | amount | unit. Scaled by each weekday\'s usual sales once there are logs.</p><textarea class="in" id="pp" style="min-height:120px">' + esc((set.prep || []).map(function (p) { return p.name + ' | ' + p.base + ' | ' + p.unit; }).join('\n')) + '</textarea><button class="btn y full" data-pp style="margin-top:8px">Save</button></div>' +
        '<div class="card"><b>🎓 Induction checklist</b><textarea class="in" id="ic" style="min-height:120px;margin-top:8px">' + esc((set.induction || []).join('\n')) + '</textarea><button class="btn y full" data-ic style="margin-top:8px">Save</button></div>';
      $('[data-rv]', B).onclick = function () { save({ review: { wk: wk, target: $('#rt').value, got: $('#rg').value, credit: $('#rc').value, prize: $('#rp').value } }); };
      $('[data-pp]', B).onclick = function () { save({ prep: $('#pp').value.split('\n').map(function (l) { var p = l.split('|'); return { name: (p[0] || '').trim(), base: parseFloat(p[1]) || 0, unit: (p[2] || '').trim() }; }) }); };
      $('[data-ic]', B).onclick = function () { save({ induction: $('#ic').value.split('\n') }); };
    }
    if (tab === 'audit') {
      api('adm_logs', null, 'k=audit').then(function (a) { B.innerHTML = a.rows.length ? '<div class="card"><table class="t"><tr><th>When</th><th>Who</th><th>What</th><th>Change</th><th>Reason</th></tr>' + a.rows.map(function (r) { return '<tr><td>' + U.dt(+r.at) + ' ' + U.tm(+r.at) + '</td><td>' + esc(r.who) + '</td><td>' + esc(r.what) + ' <span class="dim">' + esc(r.ref) + '</span></td><td>' + esc(r.old) + (r['new'] ? ' → ' + esc(r['new']) : '') + '</td><td>' + esc(r.reason) + '</td></tr>'; }).join('') + '</table></div>' : '<div class="empty">Nothing yet</div>'; }).catch(err);
    }
  }).catch(err);
};

W.SWAdmin = {
  start: function (b) {
    S.admin = true;
    api('adm_devices').then(function (j) { S.set = j.settings; S.mod = j.settings.modules; }).catch(function () {}).then(function () {
      W.SWtop(''); drawMenu();
      var h = (location.hash || '').slice(1);
      W.SWgo(V[h] ? h : 'adash');
      W.addEventListener('hashchange', function () { var k = (location.hash || '').slice(1); if (V[k] && k !== S.view) { S.stack = []; W.SWgo(k); } });
      W.SWitems().catch(function () {});
    });
  }
};
})();

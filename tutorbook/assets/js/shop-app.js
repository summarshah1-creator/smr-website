/* TutorBook shop and booking screens inside the app.
   Parent: Orders and bookings. Staff: My jobs. Admin: Orders (board by queue), Bookings, Products and services.
   Every change goes through DB.call actions (store.js in demo mode, api/shop.php live), so the rules live in one place. */
(function () {
  'use strict';
  const { $, $$, esc, icon, toast, modal, route, go, field, formData, money, fmtDate, fmtTime, isoDay, ago, empty, mailLink, gcalLink, download } = TB;
  const B = window.BRAND, L = Logic, SL = window.TBShopLogic;
  const P = (path, title, build) => route(path, (ctx) => App.page('portal', { title }, (body, u) => build(body, u, ctx)), { area: 'app', title });
  const S = (path, title, build) => route(path, (ctx) => App.page('staff', { title }, (body, u) => build(body, u, ctx)), { area: 'app', title });
  const A = (path, title, build) => route(path, (ctx) => App.page('admin', { title }, (body, u) => build(body, u, ctx)), { area: 'app', title });
  const short = (n) => String(n || '').replace(' (sample)', '');
  const tag = (t, cls = '') => `<span class="tag ${cls}">${esc(t)}</span>`;
  const isMgr = (u) => App.isManager(u) || App.can(u, 'shop') || App.can(u, 'bookings');
  /* Redraw when the data changes (other tab, 15 s poll in live mode), but not while someone is typing in this screen. */
  const live = (fn, body) => { const off = DB.on(() => { if (!body.isConnected) return off(); const a = document.activeElement; if (a && body.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; fn(); }); };
  const run = async (name, args, ok) => { try { const r = await DB.call(name, args); if (ok) toast(ok); return r; } catch (e) { toast(e.message, 'err'); return null; } };

  /* ---------- one-off styles ---------- */
  if (!document.getElementById('shop-app-css')) {
    const st = document.createElement('style'); st.id = 'shop-app-css';
    st.textContent = `
      .sa-row { flex-wrap: wrap; row-gap: 8px; }
      .sa-row > .grow { min-width: min(100%, 220px); }
      .sa-acts { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .sa-acts .btn-sm { padding: 0 14px; }
      .sa-board { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); align-items: start; }
      .sa-board .kan-col { min-height: 0; animation: pop .45s var(--e-back) both; animation-delay: calc(var(--i, 0) * 50ms); }
      .sa-board .kan-col h4 { align-items: center; gap: 8px; font-size: 16px; }
      .sa-card { display: block; width: 100%; text-align: left; font: inherit; color: inherit; cursor: pointer; min-height: 44px; }
      .sa-card:focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; }
      .sa-card .t { display: flex; justify-content: space-between; gap: 8px; font-weight: 700; }
      .sa-card .s { display: block; font-size: 13.5px; color: var(--muted); overflow-wrap: anywhere; }
      .sa-card .sa-ln { display: flex; justify-content: space-between; gap: 8px; align-items: center; font-size: 14px; margin-top: 6px; }
      .sa-card .sa-ln span:first-child { min-width: 0; overflow-wrap: anywhere; }
      .sa-none { font-size: 14px; color: var(--muted); padding: 6px 2px; margin: 0; }
      .sa-day { margin: 18px 0 4px; font: 700 15px var(--f-b); color: var(--purple); display: flex; align-items: center; gap: 8px; }
      .sa-day:first-child { margin-top: 0; }
      .sa-day .tag { font-size: 12px; }
      .sa-lines { display: grid; gap: 12px; }
      .sa-line { border: 1px solid var(--line); border-radius: 14px; padding: 12px; display: grid; gap: 10px; animation: liIn .4s var(--e-out) both; animation-delay: calc(var(--i, 0) * 40ms); }
      .sa-line-h { display: flex; gap: 10px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; }
      .sa-line-h b { overflow-wrap: anywhere; }
      .sa-ctl { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); align-items: end; }
      .sa-ctl .field label { font-size: 13.5px; }
      .sa-sum { display: grid; gap: 4px; font-size: 15px; }
      .sa-sum div { display: flex; justify-content: space-between; gap: 12px; }
      .sa-sum .tot { font-weight: 800; border-top: 1px solid var(--line); padding-top: 6px; margin-top: 2px; }
      .sa-hist { display: grid; gap: 6px; font-size: 14px; max-height: 260px; overflow-y: auto; }
      .sa-hist div { border-left: 3px solid var(--lilac-2); padding: 2px 0 2px 10px; }
      .sa-hist small { display: block; color: var(--muted); }
      .sa-thumb { width: 52px; height: 52px; border-radius: 12px; object-fit: cover; background: var(--paper-2); flex: none; }
      .sa-days { display: flex; gap: 8px; overflow-x: auto; padding: 4px 2px 8px; scroll-snap-type: x proximity; }
      .sa-days button { flex: none; scroll-snap-align: start; min-width: 64px; min-height: 64px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); font: inherit; cursor: pointer; display: grid; place-items: center; line-height: 1.15; transition: border-color .2s, background .2s, transform .25s var(--e-back); }
      .sa-days button b { font: 700 19px var(--f-d); }
      .sa-days button small { font-size: 12px; color: var(--muted); }
      .sa-days button[aria-pressed=true] { border-color: var(--purple); background: var(--lilac); transform: translateY(-2px); }
      .sa-days button:disabled { opacity: .4; cursor: not-allowed; }
      .sa-times { display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); margin-top: 8px; }
      .sa-times button { min-height: 44px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface); font: 700 15px var(--f-b); cursor: pointer; animation: pop .35s var(--e-back) both; animation-delay: calc(var(--i, 0) * 25ms); }
      .sa-times button[aria-pressed=true] { background: var(--purple); color: #fff; border-color: var(--purple); }
      .sa-times button:disabled { text-decoration: line-through; opacity: .45; cursor: not-allowed; }
      .sa-week { display: grid; gap: 8px; }
      .sa-week .row { flex-wrap: nowrap; }
      .sa-week label { width: 48px; font-weight: 700; flex: none; }
      .sa-week input { max-width: 340px; }
      .sa-kv { display: grid; grid-template-columns: max-content 1fr; gap: 4px 14px; font-size: 15px; }
      .sa-kv dt { color: var(--muted); }
      .sa-kv dd { margin: 0; overflow-wrap: anywhere; }
      .sa-net { font: 700 22px var(--f-d); }
      @media (max-width: 560px) { .sa-kv { grid-template-columns: 1fr; } .sa-kv dt { margin-top: 6px; } }
      @media (prefers-reduced-motion: reduce) { .sa-board .kan-col, .sa-line, .sa-times button { animation: none; } }`;
    document.head.appendChild(st);
  }

  /* ---------- shared bits ---------- */
  const PAYCLS = { paid: 'ok', processing: 'sun', awaiting: 'grey', failed: 'bad', refunded: 'grey', part_refunded: 'warn' };
  const payTag = (o) => tag(SL.PAY_STATUS[o.payStatus] || o.payStatus || 'Unknown', PAYCLS[o.payStatus] || 'grey');
  const BCLS = { held: 'sun', confirmed: '', attended: 'ok', no_show: 'bad', cancelled: 'grey' };
  const bookTag = (b) => tag(SL.BOOKING_STATUS[b.status] || b.status, BCLS[b.status] || '');
  const LCLS = { new: 'rose', in_progress: 'sun', ready: 'ok', posted: 'ok', done: 'ok', cancelled: 'grey' };
  const lineLabel = (s) => (SL.LINE_STATUS.find(([k]) => k === s) || [s, s || 'New'])[1];
  const lineTag = (l) => { const b = l.bookingId && l.status !== 'cancelled' && DB.get('bookings', l.bookingId); return b ? bookTag(b) : tag(lineLabel(l.status || 'new'), LCLS[l.status] || 'grey'); };
  const queueLabel = (q) => (SL.QUEUES.find(([k]) => k === q) || [q, 'Not routed yet'])[1];
  const svcOf = (b) => DB.get('services', b.serviceId) || { name: 'Booking', mins: 30, price: 0 };
  const staffName = (id) => (id ? short(L.staffName(id)) : 'Not given to anyone');
  const optsText = (l) => {
    const p = DB.get('products', l.id); const o = l.opts || {};
    return Object.keys(o).filter((k) => o[k] !== '' && o[k] != null).map((k) => { const op = p && (p.options || []).find((x) => x.key === k); const v = op && op.values ? (op.values.find((x) => String(x[0]) === String(o[k])) || [0, o[k]])[1] : o[k]; return `${op ? op.label : k}: ${v}`; }).join(' · ');
  };
  const when = (iso) => `${fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' })}, ${fmtTime(iso)}`;
  const dayHead = (k) => { const today = isoDay(new Date()); const t = new Date(); t.setDate(t.getDate() + 1); return k === today ? 'Today' : k === isoDay(t) ? 'Tomorrow' : fmtDate(k + 'T12:00:00', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const staffOpts = (withNone = true) => [...(withNone ? [['', 'Nobody yet']] : []), ...DB.all('staff').map((s) => [s.id, short(s.name) + (s.role === 'tutor' ? '' : ' (' + s.role + ')')])];
  const bookingOrder = (b) => b.orderId && DB.get('orders', b.orderId);
  const demoNote = (t) => (DB.mode === 'demo' ? `<p class="small muted" style="margin:0">${t}</p>` : '');
  const calLinks = (b) => { const s = svcOf(b); return { title: 'TutorBook: ' + s.name, start: b.start, end: b.end, details: `Booking ${b.number}. ${b.mode === 'online' ? 'Online. TutorBook emails the video link before the session.' : 'At the centre: ' + (B.contact.address || '')}`, location: b.mode === 'online' ? 'Online' : B.contact.address || '' }; };

  /* Day and time picker for moving a booking. Resolves with the new start (ISO) or null. */
  function pickSlot(b) {
    const svc = svcOf(b);
    return new Promise((resolve) => {
      let from = isoDay(new Date()), days = [], day = null, start = null;
      const m = modal({ title: 'Move ' + svc.name, body: '<div data-pick><p class="muted">Loading times</p></div>', actions: `<button class="btn btn-ghost btn-sm" data-close>Cancel</button><button class="btn btn-sm" data-ok disabled>Move to this time</button>`, onClose: (v) => resolve(v || null) });
      const box = $('[data-pick]', m.el);
      const draw = () => {
        const d = days.find((x) => x.date === day) || { slots: [] };
        box.innerHTML = `<p class="small muted" style="margin-top:0">Now: ${esc(when(b.start))}. ${svc.mins} minutes.</p>
          <div class="row" style="justify-content:space-between;margin-bottom:6px"><b>Pick a day</b><span class="row" style="gap:4px"><button class="icon-btn" data-wk="-1" aria-label="Earlier days" ${from <= isoDay(new Date()) ? 'disabled' : ''}>${icon('back')}</button><button class="icon-btn" data-wk="1" aria-label="Later days">${icon('arrow')}</button></span></div>
          <div class="sa-days" role="group" aria-label="Days">${days.map((x) => { const dt = new Date(x.date + 'T12:00:00'); const n = x.slots.filter((s) => s.ok).length; return `<button type="button" data-day="${x.date}" aria-pressed="${x.date === day}" ${n ? '' : 'disabled'} aria-label="${fmtDate(dt, { weekday: 'long', day: 'numeric', month: 'long' })}, ${n} times free"><small>${fmtDate(dt, { weekday: 'short' })}</small><b>${dt.getDate()}</b><small>${fmtDate(dt, { month: 'short' })}</small></button>`; }).join('')}</div>
          ${day ? `<b>Pick a time</b><div class="sa-times" role="group" aria-label="Times">${d.slots.map((s, i) => `<button type="button" style="--i:${i}" data-t="${s.start}" aria-pressed="${s.start === start}" ${s.ok ? '' : 'disabled'}>${fmtTime(s.start)}</button>`).join('') || '<p class="sa-none">No times this day.</p>'}</div>` : `<p class="sa-none">${days.some((x) => x.slots.some((s) => s.ok)) ? 'Choose a day to see the times.' : 'No free times in these days. Try later days.'}</p>`}`;
        $('[data-ok]', m.el).disabled = !start;
      };
      const load = async () => { const r = await run('bookingSlots', { serviceId: svc.id, from, days: 14 }); days = r ? r.days : []; const first = days.find((x) => x.slots.some((s) => s.ok)); day = first ? first.date : null; start = null; draw(); };
      m.el.addEventListener('click', (e) => {
        const w = e.target.closest('[data-wk]'); if (w && !w.disabled) { const d = new Date(from + 'T12:00:00'); d.setDate(d.getDate() + 14 * +w.dataset.wk); const t = isoDay(new Date()); from = isoDay(d) < t ? t : isoDay(d); load(); }
        const dd = e.target.closest('[data-day]'); if (dd && !dd.disabled) { day = dd.dataset.day; start = null; draw(); }
        const t = e.target.closest('[data-t]'); if (t && !t.disabled) { start = t.dataset.t; $$('[data-t]', m.el).forEach((x) => x.setAttribute('aria-pressed', x === t)); $('[data-ok]', m.el).disabled = false; }
        if (e.target.closest('[data-ok]') && start) m.close(start);
      });
      load();
    });
  }
  async function cancelBooking(b, u) {
    const mgr = isMgr(u); const o = bookingOrder(b); const paid = o && o.payStatus === 'paid';
    const fam = b.familyId && DB.get('families', b.familyId);
    if (!mgr) { if (!(await TB.confirmBox(`Cancel your ${svcOf(b).name} on ${when(b.start)}?${paid ? ' The fee goes on your account as credit and comes off your next invoice.' : ''}`, { ok: 'Cancel the booking', cancel: 'Keep it', danger: true }))) return false; return !!(await run('bookingChange', { id: b.id, action: 'cancel' }, 'Booking cancelled')); }
    const m = modal({ title: 'Cancel booking ' + b.number, body: `<p>${esc(svcOf(b).name)} for ${esc(short(b.child || b.name))}, ${esc(when(b.start))}.</p>${paid ? `<form class="form" style="grid-template-columns:1fr">${fam ? field({ name: 'credit', label: `Add ${money(o.lines.find((l) => l.bookingId === b.id)?.price || 0)} to ${esc(fam.name)}'s account as credit`, type: 'checkbox', value: true }) : '<p class="small muted" style="margin:0">This booking is not linked to a family account, so refund it from the order if needed.</p>'}</form>` : ''}`, actions: `<button class="btn btn-ghost btn-sm" data-close>Keep it</button><button class="btn btn-danger btn-sm" data-yes>Cancel the booking</button>` });
    return new Promise((res) => {
      m.el.addEventListener('click', async (e) => { if (!e.target.closest('[data-yes]')) return; const c = $('[name=credit]', m.el); const r = await run('bookingChange', { id: b.id, action: 'cancel', credit: c ? c.checked : false }, 'Booking cancelled'); m.close(); res(!!r); });
    });
  }
  async function moveBooking(b) { const start = await pickSlot(b); if (!start) return false; return !!(await run('bookingChange', { id: b.id, action: 'reschedule', start }, 'Booking moved to ' + when(start))); }
  function receipt(o) {
    const rows = o.lines.map((l) => `<tr><td>${esc(l.name)}${optsText(l) ? `<br><span class="small muted">${esc(optsText(l))}</span>` : ''}</td><td class="r">${l.qty}</td><td class="r">${money(l.price * l.qty)}</td></tr>`).join('');
    modal({ title: 'Receipt ' + o.number, wide: true, body: `<div class="print-area"><div class="row" style="justify-content:space-between;align-items:flex-start"><div>${TBLogo.inline({})}<p class="small">${esc(B.contact.address || '')}</p></div><div style="text-align:right"><b>Order ${esc(o.number)}</b><br><span class="small">${fmtDate(o.at, { day: 'numeric', month: 'long', year: 'numeric' })}</span></div></div>
      <p><b>${esc(short(o.name))}</b><br>${esc(o.email)}</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="sa-sum" style="margin-top:12px;max-width:340px;margin-left:auto"><div><span>Items</span><span>${money(o.subtotal)}</span></div>${o.shipping ? `<div><span>Postage</span><span>${money(o.shipping)}</span></div>` : ''}${o.discount ? `<div><span>Voucher</span><span>-${money(o.discount)}</span></div>` : ''}<div class="tot"><span>Total</span><span>${money(o.total)}</span></div>${o.refunded ? `<div><span>Refunded</span><span>-${money(o.refunded)}</span></div>` : ''}</div>
      <p class="small muted">${SL.PAY_STATUS[o.payStatus] || ''}${o.method ? ' by ' + esc(SL.methodLabel(o.method)) : ''}. Example prices. ${DB.mode === 'demo' ? 'Demo mode: no payment is taken.' : ''}</p></div>`, actions: `<button class="btn btn-ghost btn-sm" data-close>Close</button><button class="btn btn-sm" onclick="window.print()">${icon('download')}Print or save</button>` });
  }

  /* ================= Parent: Orders and bookings ================= */
  P('/portal/orders', 'Orders and bookings', (body, u) => {
    if (u.role !== 'parent') { body.innerHTML = `<div class="panel">${empty('Your parent can see orders and bookings from their account.', 'bag')}</div>`; return; }
    const draw = () => {
      const now = Date.now();
      const bks = DB.where('bookings', (b) => (b.familyId && b.familyId === u.familyId) || b.userId === u.id).filter((b) => b.status !== 'held' || SL.taking(b));
      const up = bks.filter((b) => new Date(b.end) > now && b.status !== 'cancelled').sort((a, b) => (a.start < b.start ? -1 : 1));
      const past = bks.filter((b) => !up.includes(b)).sort((a, b) => (a.start < b.start ? 1 : -1));
      const ords = DB.where('orders', (o) => ((o.familyId && o.familyId === u.familyId) || o.userId === u.id) && !(o.lines.length === 1 && o.lines[0].bookingId && o.payStatus !== 'paid' && o.payStatus !== 'processing')).sort((a, b) => (a.at < b.at ? 1 : -1));
      const fam = DB.get('families', u.familyId) || {};
      const st = SL.bookingSettings();
      const bRow = (b, i, isPast) => {
        const s = svcOf(b); const can = !isPast && SL.canCancel(b, false);
        return `<div class="li sa-row" style="--i:${i}">${App.dateChip(b.start)}<span class="grow"><span class="t">${esc(s.name)} ${bookTag(b)}</span><span class="s">${esc(when(b.start))} to ${fmtTime(b.end)} · ${b.mode === 'online' ? 'Online' : 'At the centre'}${b.child ? ' · ' + esc(short(b.child)) : ''}${b.staffId ? ' · with ' + esc(staffName(b.staffId)) : ''} · ${esc(b.number)}</span>
          ${!isPast && b.mode === 'online' ? '<span class="s">We email the video link before the session.</span>' : ''}${!isPast && !can && b.status !== 'held' ? `<span class="s">Less than ${st.cancelHours} hours to go. To change it, call ${esc(B.contact.phone)} or message us.</span>` : ''}${isPast && b.outcome ? `<span class="s">Notes: ${esc(b.outcome)}</span>` : ''}</span>
          ${!isPast ? `<span class="sa-acts"><a class="btn btn-sm btn-ghost" href="${gcalLink(calLinks(b))}" download="tutorbook-booking.ics">${icon('calendar')}Add to calendar</a>${can ? `<button class="btn btn-sm btn-ghost" data-move="${b.id}">Move</button><button class="btn btn-sm btn-ghost" data-cancel="${b.id}">Cancel</button>` : ''}</span>` : ''}</div>`;
      };
      const oRow = (o, i) => `<div class="li sa-row" style="--i:${i};align-items:flex-start"><span class="li-ic">${icon('bag')}</span><span class="grow"><span class="t">Order ${esc(o.number)} ${payTag(o)}</span><span class="s">${fmtDate(o.at, { day: 'numeric', month: 'short', year: 'numeric' })} · ${money(o.total)}${o.delivery === 'post' ? ' · posted' : o.delivery === 'collect' ? ' · collect from the centre' : ''}</span>
        <span style="display:grid;gap:6px;margin-top:8px">${o.lines.map((l) => `<span class="row" style="gap:8px;align-items:flex-start;flex-wrap:nowrap"><span style="flex:1;min-width:0"><b style="font-size:15px">${esc(l.name)}${l.qty > 1 ? ' x' + l.qty : ''}</b><span class="s">${optsText(l) ? esc(optsText(l)) + ' · ' : ''}${esc(['paid', 'part_refunded'].includes(o.payStatus) ? SL.nextStep(l, o) : o.payStatus === 'processing' ? 'Waiting for the payment to clear.' : '')}${l.tracking && l.status !== 'posted' ? ' Tracking ' + esc(l.tracking) : ''}${l.voucherCodes ? ' Code: ' + esc(l.voucherCodes.join(', ')) : ''}</span>${l.fulfil === 'tutor' && l.status !== 'done' && ['paid', 'part_refunded'].includes(o.payStatus) ? `<a class="link small" href="${mailLink('Script for order ' + o.number, 'Please find the script attached for ' + l.name + '.')}">Email the script to us</a>` : ''}</span>${['paid', 'part_refunded'].includes(o.payStatus) ? lineTag(l) : ''}</span>`).join('')}</span></span>
        <span class="sa-acts"><button class="btn btn-sm btn-ghost" data-receipt="${o.id}">${icon('file')}Receipt</button></span></div>`;
      body.innerHTML = `<div class="row"><a class="btn btn-sm" href="#/consultation">${icon('calendar')}Book a consultation</a><a class="btn btn-sm btn-ghost" href="#/shop">${icon('bag')}Visit the shop</a></div>
        ${fam.credit > 0 ? `<div class="panel" style="background:var(--sun-2);border:0"><b>${money(fam.credit)} account credit.</b> It comes off your next invoice.</div>` : ''}
        <div class="panel"><div class="panel-h"><h2>Bookings</h2></div>${up.length ? up.map((b, i) => bRow(b, i, false)).join('') : empty('No bookings coming up.', 'calendar', '<a class="btn btn-sm btn-ghost" href="#/consultation">See what you can book</a>')}
          <p class="small muted" style="margin:10px 0 0">${esc(st.policy)}</p>
          ${past.length ? `<details style="margin-top:12px"><summary class="link" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Past and cancelled (${past.length})</summary>${past.map((b, i) => bRow(b, i, true)).join('')}</details>` : ''}</div>
        <div class="panel"><div class="panel-h"><h2>Orders</h2></div>${ords.length ? ords.map(oRow).join('') : empty('No orders yet.', 'bag', '<a class="btn btn-sm btn-ghost" href="#/shop">Visit the shop</a>')}${demoNote('Demo mode: no payment is taken. Example prices.')}</div>`;
    };
    body.addEventListener('click', async (e) => {
      const mv = e.target.closest('[data-move]'); if (mv) { if (await moveBooking(DB.get('bookings', mv.dataset.move))) draw(); }
      const c = e.target.closest('[data-cancel]'); if (c) { if (await cancelBooking(DB.get('bookings', c.dataset.cancel), u)) draw(); }
      const r = e.target.closest('[data-receipt]'); if (r) receipt(DB.get('orders', r.dataset.receipt));
    });
    live(draw, body); draw();
  });

  /* ================= Staff: My jobs ================= */
  S('/staff/jobs', 'My jobs', (body, u) => {
    const me = u.staffId; const mgr = isMgr(u);
    const draw = () => {
      const now = Date.now(); const today = isoDay(new Date());
      const mine = DB.where('bookings', (b) => (b.staffId === me || (mgr && !b.staffId)) && ['confirmed', 'attended', 'no_show'].includes(b.status));
      const toMark = mine.filter((b) => b.status === 'confirmed' && new Date(b.end) < now && new Date(b.start) > now - 14 * 864e5).sort((a, b) => (a.start < b.start ? -1 : 1));
      const upcoming = mine.filter((b) => new Date(b.end) >= now && b.status === 'confirmed').sort((a, b) => (a.start < b.start ? -1 : 1));
      const jobs = [];
      DB.where('orders', (o) => ['paid', 'part_refunded'].includes(o.payStatus)).forEach((o) => o.lines.forEach((l, i) => { if (l.queue === 'bookings' || l.queue === 'auto' || ['done', 'cancelled'].includes(l.status)) return; if (l.assignee === me || (l.queue === 'tutor' && !l.assignee)) jobs.push({ o, l, i }); }));
      const marking = jobs.filter((j) => j.l.queue === 'tutor'); const office = jobs.filter((j) => j.l.queue !== 'tutor');
      const bRow = (b, i, mark) => { const s = svcOf(b); return `<div class="li sa-row" style="--i:${i}">${App.dateChip(b.start)}<span class="grow"><span class="t">${esc(s.name)} ${isoDay(b.start) === today ? tag('Today', 'sun') : ''} ${!b.staffId ? tag('Not given to anyone', 'rose') : ''}</span><span class="s">${esc(when(b.start))} to ${fmtTime(b.end)} · ${b.mode === 'online' ? 'Online' : 'Centre'} · ${esc(short(b.child || 'Child not named'))}${b.year ? ', ' + esc(b.year) : ''}${b.subject ? ', ' + esc(b.subject) : ''}</span><span class="s">${esc(short(b.name))}${b.phone ? ' · <a class="link" href="tel:' + esc(b.phone.replace(/\s/g, '')) + '">' + esc(b.phone) + '</a>' : ''}${b.notes ? ' · "' + esc(b.notes) + '"' : ''}</span></span>
        <span class="sa-acts">${mark || new Date(b.start) <= now + 3600000 ? `<button class="btn btn-sm" data-att="${b.id}">${icon('check')}Attended</button><button class="btn btn-sm btn-ghost" data-ns="${b.id}">No show</button>` : ''}${!b.staffId ? `<button class="btn btn-sm btn-ghost" data-takeb="${b.id}">Take it</button>` : ''}<button class="btn btn-sm btn-ghost" data-bnote="${b.id}">${icon('edit')}Note</button></span></div>`; };
      const jRow = ({ o, l, i }, n) => `<div class="li sa-row" style="--i:${n}"><span class="li-ic ${l.queue === 'tutor' ? '' : 'sun'}">${icon(l.queue === 'tutor' ? 'pen' : l.queue === 'post' ? 'send' : 'bag')}</span><span class="grow"><span class="t">${esc(l.name)}${l.qty > 1 ? ' x' + l.qty : ''} ${lineTag(l)} ${!l.assignee ? tag('Free to take', 'rose') : ''}</span><span class="s">${optsText(l) ? esc(optsText(l)) + ' · ' : ''}${esc(o.number)} · ${esc(short(o.name))} · paid ${ago(o.paidAt || o.at)}${l.queue !== 'tutor' ? ' · ' + queueLabel(l.queue) : ''}</span>${l.note ? `<span class="s">Note: ${esc(l.note)}</span>` : ''}</span>
        <span class="sa-acts">${!l.assignee ? `<button class="btn btn-sm" data-take="${o.id}:${i}">Take it</button>` : ''}${l.status === 'new' && l.assignee ? `<button class="btn btn-sm btn-ghost" data-ls="${o.id}:${i}:in_progress">Start</button>` : ''}${l.queue === 'office' || (l.queue === 'made' && o.delivery !== 'post') ? (l.status !== 'ready' ? `<button class="btn btn-sm btn-ghost" data-ls="${o.id}:${i}:ready">Ready to collect</button>` : `<button class="btn btn-sm btn-ghost" data-ls="${o.id}:${i}:done">Collected</button>`) : ''}${l.queue === 'post' || (l.queue === 'made' && o.delivery === 'post') ? `<button class="btn btn-sm btn-ghost" data-post="${o.id}:${i}">Posted</button>` : ''}${l.queue === 'tutor' && l.assignee ? `<button class="btn btn-sm" data-done="${o.id}:${i}">${icon('check')}Marked</button>` : ''}</span></div>`;
      body.innerHTML = `${toMark.length ? `<div class="panel"><div class="panel-h"><h2>Mark these up</h2>${tag(toMark.length, 'rose')}</div><p class="small muted" style="margin-top:0">These have finished. Say if they came, and add a short note for the office.</p>${toMark.map((b, i) => bRow(b, i, true)).join('')}</div>` : ''}
        <div class="panel"><div class="panel-h"><h2>My bookings</h2>${mgr ? '<a class="btn btn-sm btn-ghost" href="#/admin/bookings">All bookings</a>' : ''}</div>${upcoming.length ? upcoming.map((b, i) => bRow(b, i, false)).join('') : empty('No consultations or assessments booked with you.', 'calendar')}</div>
        <div class="panel"><div class="panel-h"><h2>Marking</h2>${tag(marking.length, marking.length ? 'sun' : 'grey')}</div>${marking.length ? marking.map(jRow).join('') : empty('No marking waiting. Paid mock and essay marking lands here.', 'pen')}</div>
        ${office.length || mgr ? `<div class="panel"><div class="panel-h"><h2>Shop jobs given to me</h2>${mgr ? '<a class="btn btn-sm btn-ghost" href="#/admin/orders">Orders board</a>' : ''}</div>${office.length ? office.map(jRow).join('') : empty('Nothing to pick or post.', 'bag')}</div>` : ''}`;
    };
    const ask = (title, label, req) => new Promise((res) => { const m = modal({ title, body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'v', label, type: 'textarea', req })}<div class="actions"><button class="btn btn-sm">Save</button></div></form>`, onClose: (v) => res(v == null ? null : v) }); m.el.addEventListener('submit', (e) => { e.preventDefault(); if (!e.target.checkValidity()) return e.target.reportValidity(); m.close(formData(e.target).v); }); });
    body.addEventListener('click', async (e) => {
      const t = (sel) => { const x = e.target.closest(sel); return x ? x.getAttribute(sel.slice(1, -1)).split(':') : null; };
      let a;
      if ((a = t('[data-att]'))) { const note = await ask('How did it go?', 'Outcome note for the office (optional)', false); if (note === null) return; await run('bookingUpdate', { id: a[0], status: 'attended', note }, 'Marked as attended'); }
      if ((a = t('[data-ns]'))) { await run('bookingUpdate', { id: a[0], status: 'no_show' }, 'Marked as no show'); }
      if ((a = t('[data-takeb]'))) { await run('bookingUpdate', { id: a[0], staffId: me }, 'Booking is yours'); }
      if ((a = t('[data-bnote]'))) { const note = await ask('Add a note', 'Note', true); if (note) await run('bookingUpdate', { id: a[0], note }, 'Note saved'); }
      if ((a = t('[data-take]'))) { await run('orderUpdate', { id: a[0], line: +a[1], assignee: me, status: 'in_progress' }, 'Job is yours'); }
      if ((a = t('[data-ls]'))) { await run('orderUpdate', { id: a[0], line: +a[1], status: a[2] }, 'Updated'); }
      if ((a = t('[data-post]'))) { const tr = await ask('Posted', 'Tracking number (optional)', false); if (tr === null) return; await run('orderUpdate', { id: a[0], line: +a[1], status: 'posted', tracking: tr || undefined }, 'Marked as posted'); }
      if ((a = t('[data-done]'))) { const note = await ask('Marking done', 'Mark and feedback for the family', true); if (!note) return; await run('orderUpdate', { id: a[0], line: +a[1], status: 'done', note }, 'Marking sent'); }
      draw();
    });
    live(draw, body); draw();
  });

  /* ================= Admin: Orders ================= */
  function orderModal(id, u, after) {
    let o = DB.get('orders', id); if (!o) { toast('Order not found', 'err'); return; }
    const m = modal({ title: 'Order ' + o.number, wide: true, body: '<div data-om></div>', onClose: after });
    const box = $('[data-om]', m.el);
    const draw = () => {
      o = DB.get('orders', id);
      const fee = o.feeEst != null ? o.feeEst : SL.fee(o.method, o.total); const paidish = ['paid', 'part_refunded', 'refunded', 'processing'].includes(o.payStatus);
      const net = o.total - (paidish ? fee : 0) - (o.refunded || 0);
      const fam = o.familyId && DB.get('families', o.familyId);
      box.innerHTML = `<div class="row" style="margin-bottom:12px">${payTag(o)}<span class="small muted">${fmtDate(o.at, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} ${fmtTime(o.at)}</span>${o.sample ? tag('sample', 'grey') : ''}</div>
        <div class="cols"><div><h3 style="margin:0 0 8px;font-size:17px">Customer</h3><dl class="sa-kv"><dt>Name</dt><dd>${esc(o.name)}</dd><dt>Email</dt><dd><a class="link" href="mailto:${esc(o.email)}">${esc(o.email)}</a></dd>${o.phone ? `<dt>Phone</dt><dd><a class="link" href="tel:${esc(o.phone.replace(/\s/g, ''))}">${esc(o.phone)}</a></dd>` : ''}${fam ? `<dt>Family</dt><dd>${esc(fam.name)}</dd>` : ''}<dt>Delivery</dt><dd>${o.delivery === 'post' ? 'Post' : o.delivery === 'collect' ? 'Collect from the centre' : 'Nothing to send'}</dd>${o.address ? `<dt>Address</dt><dd>${[o.address.line1, o.address.line2, o.address.town, o.address.postcode].filter(Boolean).map(esc).join(', ')}</dd>` : ''}</dl></div>
          <div><h3 style="margin:0 0 8px;font-size:17px">Payment</h3><div class="sa-sum"><div><span>Items</span><span>${money(o.subtotal)}</span></div>${o.shipping ? `<div><span>Postage</span><span>${money(o.shipping)}</span></div>` : ''}${o.discount ? `<div><span>Voucher</span><span>-${money(o.discount)}</span></div>` : ''}<div class="tot"><span>Total</span><span>${money(o.total)}</span></div>${o.method ? `<div><span>Method</span><span>${esc(SL.methodLabel(o.method))}</span></div>` : ''}${paidish ? `<div><span>Stripe fee (estimate)</span><span>-${money(fee)}</span></div>` : ''}${o.refunded ? `<div><span>Refunded</span><span>-${money(o.refunded)}</span></div>` : ''}<div class="tot"><span>Net</span><span class="sa-net">${money(paidish ? net : 0)}</span></div></div>
          <p class="small muted" style="margin:6px 0 0">Fee is an estimate from Stripe's UK prices. Stripe's own report is the real figure.</p>
          ${App.can(u, 'billing') && ['paid', 'part_refunded'].includes(o.payStatus) ? `<button class="btn btn-sm btn-ghost" data-refund style="margin-top:10px">${icon('undo')}Refund</button>` : ''}</div></div>
        <h3 style="margin:18px 0 8px;font-size:17px">Lines</h3><div class="sa-lines">${o.lines.map((l, i) => { const bk = l.bookingId && DB.get('bookings', l.bookingId); return `<div class="sa-line" style="--i:${i}"><div class="sa-line-h"><span><b>${esc(l.name)}${l.qty > 1 ? ' x' + l.qty : ''}</b><span class="small muted" style="display:block">${optsText(l) ? esc(optsText(l)) + ' · ' : ''}${money(l.price * l.qty)} · ${esc(queueLabel(l.queue))}${bk ? ' · ' + esc(bk.number) + ', ' + esc(when(bk.start)) : ''}${l.voucherCodes ? ' · code ' + esc(l.voucherCodes.join(', ')) : ''}</span></span>${lineTag(l)}</div>
          ${o.payStatus === 'paid' || o.payStatus === 'part_refunded' || o.payStatus === 'processing' ? (bk ? `<p class="small" style="margin:0">${bookTag(bk)} with ${esc(staffName(bk.staffId))}. <a class="link" href="#/admin/bookings">Open bookings</a></p>` : `<div class="sa-ctl">${field({ name: 'status', label: 'Status', type: 'select', req: true, value: l.status || 'new', opts: SL.LINE_STATUS, attrs: `data-line="${i}"` })}${field({ name: 'assignee', label: 'Who does it', type: 'select', req: true, value: l.assignee || '', opts: staffOpts(), attrs: `data-line="${i}"` })}${l.queue === 'post' || o.delivery === 'post' ? `<div class="field"><label for="tr${i}">Tracking</label><div class="row" style="flex-wrap:nowrap;gap:6px"><input id="tr${i}" value="${esc(l.tracking || '')}" data-track="${i}" placeholder="RM…"><button class="btn btn-sm btn-ghost" data-savetrack="${i}" aria-label="Save tracking">Save</button></div></div>` : ''}</div>${l.note ? `<p class="small muted" style="margin:0">Note: ${esc(l.note)}</p>` : ''}`) : ''}</div>`; }).join('')}</div>
        <h3 style="margin:18px 0 8px;font-size:17px">History</h3><div class="sa-hist">${(o.history || []).slice().reverse().map((h) => `<div>${esc(h.text)}<small>${esc(short(h.by || ''))} · ${fmtDate(h.at, { day: 'numeric', month: 'short' })} ${fmtTime(h.at)}</small></div>`).join('') || '<p class="sa-none">Nothing yet.</p>'}</div>
        <form class="row" data-note style="margin-top:12px;flex-wrap:nowrap"><label class="sr" for="onote">Add a note</label><input id="onote" name="note" placeholder="Add a note to the history" required><button class="btn btn-sm">Add</button></form>`;
    };
    box.addEventListener('change', async (e) => { const s = e.target.closest('select[data-line]'); if (!s) return; await run('orderUpdate', { id, line: +s.dataset.line, [s.name]: s.value || null }, 'Saved'); draw(); });
    box.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-savetrack]'); if (t) { const i = t.dataset.savetrack; const v = $(`[data-track="${i}"]`, box).value.trim(); const l = o.lines[+i]; await run('orderUpdate', { id, line: +i, tracking: v, status: v && l.status !== 'done' ? 'posted' : undefined }, 'Tracking saved'); draw(); }
      if (e.target.closest('[data-refund]')) {
        const left = o.total - (o.refunded || 0);
        const r = modal({ title: 'Refund ' + o.number, body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'amount', label: 'Amount (£)', type: 'number', value: (left / 100).toFixed(2), req: true, attrs: `step="0.01" min="0.01" max="${(left / 100).toFixed(2)}"`, hint: 'Up to ' + money(left) })}${field({ name: 'reason', label: 'Reason', req: true })}<p class="small muted" style="margin:0">${DB.mode === 'demo' ? 'Demo mode: the refund is only recorded.' : 'Stripe sends the money back to the card or account used. Stripe keeps its fee.'}</p><div class="actions"><button class="btn btn-danger btn-sm">Refund</button></div></form>` });
        r.el.addEventListener('submit', async (ev) => { ev.preventDefault(); const f = formData(ev.target); const res = await run('refundOrder', { id, amount: Math.round(parseFloat(f.amount) * 100), reason: f.reason }, 'Refund recorded'); if (res) { r.close(); draw(); } });
      }
    });
    box.addEventListener('submit', async (e) => { if (!e.target.matches('[data-note]')) return; e.preventDefault(); const v = formData(e.target).note; if (await run('orderUpdate', { id, note: v }, 'Note added')) draw(); });
    draw();
  }

  A('/admin/orders', 'Orders', (body, u, ctx) => {
    let view = 'open', q = '';
    const OPEN = (l) => !['done', 'cancelled'].includes(l.status || 'new');
    const draw = () => {
      const all = DB.all('orders').slice().sort((a, b) => (a.at < b.at ? 1 : -1));
      const paid = all.filter((o) => ['paid', 'part_refunded', 'processing'].includes(o.payStatus));
      const match = (o) => !q || [o.number, o.name, o.email].some((x) => String(x || '').toLowerCase().includes(q));
      const today = isoDay(new Date()); const mk = today.slice(0, 7);
      const toAction = paid.reduce((a, o) => a + o.lines.filter((l) => OPEN(l) && l.queue !== 'auto' && l.queue !== 'bookings').length, 0);
      const bkToday = DB.where('bookings', (b) => isoDay(b.start) === today && ['confirmed', 'attended', 'no_show'].includes(b.status)).length;
      const monthPaid = paid.filter((o) => (o.paidAt || o.at).slice(0, 7) === mk);
      const takings = monthPaid.reduce((a, o) => a + o.total - (o.refunded || 0), 0), fees = monthPaid.reduce((a, o) => a + (o.feeEst != null ? o.feeEst : SL.fee(o.method, o.total)), 0);
      const awaiting = all.filter((o) => ['awaiting', 'failed'].includes(o.payStatus));
      let main = '';
      if (view === 'open' || view === 'all') {
        main = `<div class="sa-board">${SL.QUEUES.map(([k, label], qi) => {
          const cards = paid.filter(match).map((o) => ({ o, ls: o.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.queue === k && (view === 'all' || OPEN(l))) })).filter((c) => c.ls.length);
          return `<div class="kan-col" style="--i:${qi}"><h4>${esc(label)}${tag(cards.length, cards.length && k !== 'auto' ? 'rose' : 'grey')}</h4>${cards.map(({ o, ls }) => `<button class="kan-card sa-card" data-o="${o.id}"><span class="t"><span>${esc(o.number)}</span>${o.payStatus !== 'paid' ? payTag(o) : `<span class="small muted" style="font-weight:600">${ago(o.paidAt || o.at)}</span>`}</span><span class="s">${esc(short(o.name))}${o.delivery === 'post' && o.address ? ' · ' + esc(o.address.postcode) : ''}</span>${ls.map(({ l }) => `<span class="sa-ln"><span>${esc(l.name)}${l.qty > 1 ? ' x' + l.qty : ''}${l.assignee ? `<span class="s">${esc(staffName(l.assignee))}</span>` : k === 'tutor' ? '<span class="s">Nobody yet</span>' : ''}</span>${lineTag(l)}</span>`).join('')}</button>`).join('') || `<p class="sa-none">${view === 'open' ? 'Nothing to do.' : 'None.'}</p>`}</div>`;
        }).join('')}</div>`;
      } else {
        const list = (view === 'unpaid' ? awaiting : all.filter((o) => ['refunded', 'part_refunded'].includes(o.payStatus))).filter(match);
        main = `<div class="panel">${list.length ? list.map((o, i) => `<div class="li sa-row" style="--i:${i}"><span class="li-ic ${o.payStatus === 'failed' ? 'rose' : ''}">${icon('bag')}</span><span class="grow"><span class="t">${esc(o.number)} · ${esc(short(o.name))} ${payTag(o)}</span><span class="s">${o.lines.map((l) => esc(l.name)).join(', ')} · ${money(o.total)} · ${ago(o.at)}</span></span><button class="btn btn-sm btn-ghost" data-o="${o.id}">Open</button></div>`).join('') : empty(view === 'unpaid' ? 'No unpaid orders.' : 'No refunds.', 'bag')}<p class="small muted" style="margin:10px 0 0">${view === 'unpaid' ? 'Baskets where the payment was not finished, and bookings whose hold ran out. Nothing to send.' : ''}</p></div>`;
      }
      body.innerHTML = `<div class="kpis"><div class="kpi purple" style="--i:0"><span>Lines to action</span><b>${toAction}</b><small>pick, post, make or mark</small></div><div class="kpi" style="--i:1"><span>Bookings today</span><b>${bkToday}</b><small><a class="link" href="#/admin/bookings">See bookings</a></small></div><div class="kpi sun" style="--i:2"><span>Taken this month</span><b>${money(takings)}</b><small>about ${money(fees)} in Stripe fees</small></div><div class="kpi" style="--i:3"><span>Not paid</span><b>${awaiting.length}</b><small>abandoned or expired</small></div></div>
        <div class="row"><div class="seg" role="group" aria-label="Show">${[['open', 'To do'], ['all', 'Everything'], ['unpaid', 'Not paid'], ['refunds', 'Refunds']].map(([k, l]) => `<button aria-pressed="${view === k}" data-v="${k}">${l}</button>`).join('')}</div><label class="sr" for="oq">Search orders</label><input id="oq" type="search" placeholder="Search by number, name or email" value="${esc(q)}" style="max-width:320px;flex:1;min-width:200px"></div>
        ${main}${demoNote('Demo mode: no payment is taken. Orders marked sample are made up so the screens can be tried.')}`;
    };
    body.addEventListener('click', (e) => { const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; draw(); } const o = e.target.closest('[data-o]'); if (o) orderModal(o.dataset.o, u, draw); });
    body.addEventListener('input', (e) => { if (e.target.id === 'oq') { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; draw(); const i = $('#oq', body); i.focus(); i.setSelectionRange(pos, pos); } });
    live(draw, body); draw();
    if (ctx.query && ctx.query.o) setTimeout(() => orderModal(ctx.query.o, u, draw), 200);
  });

  /* ================= Admin: Bookings ================= */
  A('/admin/bookings', 'Bookings', (body, u) => {
    let view = 'upcoming';
    const draw = () => {
      const now = Date.now(); const today = isoDay(new Date());
      const all = DB.all('bookings');
      const pick = {
        upcoming: (b) => new Date(b.end) >= now && ['confirmed', 'held'].includes(b.status) && (b.status !== 'held' || SL.taking(b)),
        today: (b) => isoDay(b.start) === today && b.status !== 'cancelled' && (b.status !== 'held' || SL.taking(b)),
        held: (b) => b.status === 'held' && SL.taking(b),
        noshow: (b) => b.status === 'no_show',
        past: (b) => new Date(b.end) < now && ['attended', 'confirmed', 'no_show'].includes(b.status),
        cancelled: (b) => b.status === 'cancelled',
      };
      const list = all.filter(pick[view]).sort((a, b) => (view === 'past' || view === 'cancelled' || view === 'noshow' ? (a.start < b.start ? 1 : -1) : (a.start < b.start ? -1 : 1)));
      const byDay = {}; list.forEach((b) => (byDay[isoDay(b.start)] = byDay[isoDay(b.start)] || []).push(b));
      const counts = Object.fromEntries(Object.keys(pick).map((k) => [k, all.filter(pick[k]).length]));
      const row = (b, i) => { const s = svcOf(b); const o = bookingOrder(b); const past = new Date(b.end) < now; return `<div class="li sa-row" style="--i:${i}"><span class="date-chip" style="padding:8px 0"><b style="font-size:16px">${fmtTime(b.start)}</b><span>${s.mins} min</span></span><span class="grow"><span class="t">${esc(s.name)} ${bookTag(b)} ${b.sample ? tag('sample', 'grey') : ''}</span><span class="s">${esc(short(b.child || 'Child not named'))}${b.year ? ', ' + esc(b.year) : ''}${b.subject ? ', ' + esc(b.subject) : ''} · ${b.mode === 'online' ? 'Online' : 'Centre'} · ${esc(b.number)}${o ? ' · ' + money(o.total) + ' ' + (SL.PAY_STATUS[o.payStatus] || '').toLowerCase() : ''}</span><span class="s">${esc(short(b.name))} · <a class="link" href="mailto:${esc(b.email)}">${esc(b.email)}</a>${b.phone ? ' · <a class="link" href="tel:' + esc(b.phone.replace(/\s/g, '')) + '">' + esc(b.phone) + '</a>' : ''}</span>${b.status === 'held' ? `<span class="s">Hold runs out ${fmtTime(b.holdUntil)} unless they pay.</span>` : ''}${b.outcome ? `<span class="s">Notes: ${esc(b.outcome)}</span>` : ''}</span>
        <span class="sa-acts">${b.status !== 'cancelled' ? `<label class="sr" for="bs${b.id}">Staff for ${esc(b.number)}</label><select id="bs${b.id}" data-staff="${b.id}" style="width:auto;min-height:44px;padding:8px 36px 8px 12px">${staffOpts().map(([v, l]) => `<option value="${v}" ${String(b.staffId || '') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
          ${b.status === 'confirmed' && new Date(b.start) <= now + 3600000 ? `<button class="btn btn-sm" data-st="${b.id}:attended">Attended</button><button class="btn btn-sm btn-ghost" data-st="${b.id}:no_show">No show</button>` : ''}${b.status === 'no_show' || (b.status === 'attended' && past) ? `<button class="btn btn-sm btn-ghost" data-st="${b.id}:${b.status === 'no_show' ? 'attended' : 'no_show'}">Mark ${b.status === 'no_show' ? 'attended' : 'no show'}</button>` : ''}
          ${['confirmed', 'held'].includes(b.status) && !past ? `<button class="btn btn-sm btn-ghost" data-mv="${b.id}">Move</button><button class="btn btn-sm btn-ghost" data-cx="${b.id}">Cancel</button>` : ''}<button class="icon-btn" data-hist="${b.id}" aria-label="History for ${esc(b.number)}">${icon('list')}</button>${o ? `<button class="icon-btn" data-ord="${o.id}" aria-label="Order for ${esc(b.number)}">${icon('bag')}</button>` : ''}</span></div>`; };
      body.innerHTML = `<div class="kpis"><div class="kpi purple" style="--i:0"><span>Today</span><b>${counts.today}</b><small>${today}</small></div><div class="kpi" style="--i:1"><span>Coming up</span><b>${counts.upcoming}</b><small>confirmed and held</small></div><div class="kpi sun" style="--i:2"><span>Held, not paid</span><b>${counts.held}</b><small>released after ${SL.bookingSettings().holdMins} minutes</small></div><div class="kpi" style="--i:3"><span>No shows</span><b>${counts.noshow}</b><small>fee kept</small></div></div>
        <div class="row"><div class="seg" role="group" aria-label="Show">${[['upcoming', 'Coming up'], ['today', 'Today'], ['held', 'Held'], ['noshow', 'No shows'], ['past', 'Past'], ['cancelled', 'Cancelled']].map(([k, l]) => `<button aria-pressed="${view === k}" data-v="${k}">${l} <span class="muted">${counts[k]}</span></button>`).join('')}</div><button class="btn btn-sm btn-ghost" data-remind>${icon('bell')}Send due reminders now</button></div>
        <div class="panel">${list.length ? Object.entries(byDay).map(([k, bs]) => `<h3 class="sa-day">${esc(dayHead(k))} ${tag(bs.length, 'grey')}</h3>${bs.map(row).join('')}`).join('') : empty('No bookings here.', 'calendar')}${demoNote('Demo mode: no payment is taken and reminders only go to the app. Bookings marked sample are made up.')}</div>
        ${settingsPanel()}`;
    };
    const settingsPanel = () => {
      const st = SL.bookingSettings();
      const rng = (a) => (a || []).map((x) => x.join('-')).join(', ');
      return `<div class="panel"><div class="panel-h"><h2>Availability and reminders</h2></div><form class="form" data-bset>
        ${field({ name: 'slotMins', label: 'Start times every', type: 'select', req: true, value: st.slotMins, opts: [[15, '15 minutes'], [20, '20 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '60 minutes']] })}
        ${field({ name: 'minNoticeHours', label: 'Least notice (hours)', type: 'number', value: st.minNoticeHours, req: true, attrs: 'min="0" max="336"' })}
        ${field({ name: 'maxDaysAhead', label: 'Book up to (days ahead)', type: 'number', value: st.maxDaysAhead, req: true, attrs: 'min="1" max="120"' })}
        ${field({ name: 'cancelHours', label: 'Families can move or cancel up to (hours before)', type: 'number', value: st.cancelHours, req: true, attrs: 'min="0" max="168"' })}
        ${field({ name: 'holdMins', label: 'Hold a time while paying (minutes)', type: 'number', value: st.holdMins, req: true, attrs: 'min="5" max="60"' })}
        <div class="field full"><label>Hours for bookings</label><small>Times like 16:00-19:30. Two blocks: 10:00-12:00, 13:00-15:00. Leave empty for closed.</small><div class="sa-week" style="margin-top:6px">${SL.DOW.slice(1).concat('Sun').map((d) => `<div class="row"><label for="wk${d}">${d}</label><input id="wk${d}" name="wk_${d}" value="${esc(rng(st.week[d]))}" placeholder="Closed" pattern="^\\s*(\\d{1,2}:\\d{2}\\s*-\\s*\\d{1,2}:\\d{2}\\s*(,\\s*)?)*$"></div>`).join('')}</div></div>
        ${field({ name: 'blocked', label: 'Closed days', type: 'textarea', value: (st.blocked || []).join('\n'), hint: 'One date per line, like 2026-12-24. Bank holidays from Settings are closed too.', full: true })}
        <fieldset class="full" style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:8px">Reminders</legend><div class="row" style="gap:16px">${[['h48', '48 hours before'], ['h24', '24 hours before'], ['h2', '2 hours before']].map(([k, l]) => field({ name: 'r_' + k, label: l, type: 'checkbox', value: st.reminders[k] })).join('')}</div><div class="row" style="gap:16px;margin-top:10px">${[['email', 'Email'], ['whatsapp', 'WhatsApp (when connected)'], ['sms', 'Text message (when connected)']].map(([k, l]) => field({ name: 'r_' + k, label: l, type: 'checkbox', value: st.reminders[k] })).join('')}</div></fieldset>
        ${field({ name: 'policy', label: 'Policy shown to families', type: 'textarea', req: true, value: st.policy, full: true })}
        <div class="actions"><button class="btn btn-sm">${icon('check')}Save</button></div></form></div>`;
    };
    body.addEventListener('click', async (e) => {
      const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; draw(); return; }
      const s = e.target.closest('[data-st]'); if (s) { const [id, st] = s.dataset.st.split(':'); let note; if (st === 'attended') { note = await new Promise((res) => { const m = modal({ title: 'Attended', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'n', label: 'Outcome note', type: 'textarea' })}<div class="actions"><button class="btn btn-sm">Save</button></div></form>`, onClose: (x) => res(x) }); m.el.addEventListener('submit', (ev) => { ev.preventDefault(); m.close(formData(ev.target).n || ''); }); }); if (note == null) return; } await run('bookingUpdate', { id, status: st, note }, st === 'attended' ? 'Marked as attended' : 'Marked as no show'); draw(); }
      const mv = e.target.closest('[data-mv]'); if (mv && (await moveBooking(DB.get('bookings', mv.dataset.mv)))) draw();
      const cx = e.target.closest('[data-cx]'); if (cx && (await cancelBooking(DB.get('bookings', cx.dataset.cx), u))) draw();
      const h = e.target.closest('[data-hist]'); if (h) { const b = DB.get('bookings', h.dataset.hist); modal({ title: 'Booking ' + b.number, body: `<dl class="sa-kv"><dt>Service</dt><dd>${esc(svcOf(b).name)}</dd><dt>When</dt><dd>${esc(when(b.start))} to ${fmtTime(b.end)}</dd><dt>Child</dt><dd>${esc(short(b.child || '-'))} ${esc(b.year || '')}</dd><dt>Notes from family</dt><dd>${esc(b.notes || '-')}</dd><dt>Reminders</dt><dd>${Object.entries(b.reminders || {}).map(([k, t]) => esc(k.replace('h', '') + ' h: ' + fmtDate(t) + ' ' + fmtTime(t))).join('<br>') || 'None sent yet'}</dd></dl><h3 style="font-size:17px;margin:16px 0 8px">History</h3><div class="sa-hist">${(b.history || []).slice().reverse().map((x) => `<div>${esc(x.text)}<small>${esc(short(x.by || ''))} · ${fmtDate(x.at, { day: 'numeric', month: 'short' })} ${fmtTime(x.at)}</small></div>`).join('')}</div>` }); }
      const o = e.target.closest('[data-ord]'); if (o) orderModal(o.dataset.ord, u, draw);
      if (e.target.closest('[data-remind]')) { const r = await run('runBookingReminders', {}); if (r) { toast(`${r.sent} reminder${r.sent === 1 ? '' : 's'} sent${r.released ? `, ${r.released} hold${r.released === 1 ? '' : 's'} released` : ''}`, 'info'); draw(); } }
    });
    body.addEventListener('change', async (e) => { const s = e.target.closest('[data-staff]'); if (s) { await run('bookingUpdate', { id: s.dataset.staff, staffId: s.value || null }, 'Saved'); draw(); } });
    body.addEventListener('submit', async (e) => {
      if (!e.target.matches('[data-bset]')) return; e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity();
      const d = formData(f); const week = {};
      for (const day of SL.DOW) { const raw = String(d['wk_' + day] || '').trim(); week[day] = raw ? raw.split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.split('-').map((t) => t.trim().padStart(5, '0'))) : []; if (week[day].some(([a, b]) => !b || a >= b)) { toast(`Check the hours for ${day}: the end must be after the start.`, 'err'); return; } }
      const blocked = String(d.blocked || '').split(/[\s,]+/).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
      const booking = { slotMins: +d.slotMins, minNoticeHours: +d.minNoticeHours, maxDaysAhead: +d.maxDaysAhead, cancelHours: +d.cancelHours, holdMins: +d.holdMins, week, blocked, reminders: Object.fromEntries(['h48', 'h24', 'h2', 'email', 'whatsapp', 'sms'].map((k) => [k, !!d['r_' + k]])), policy: d.policy || SL.bookingSettings().policy };
      try { await DB.patch('settings', 'settings', { booking }); toast('Booking settings saved'); draw(); } catch (er) { toast(er.message, 'err'); }
    });
    live(draw, body); draw();
  });

  /* ================= Admin: Products and services ================= */
  A('/admin/products', 'Products and services', (body) => {
    let tab = 'products', cat = 'all';
    const KINDS = [['physical', 'Physical item'], ['digital', 'Download'], ['service', 'Service (done by a tutor)'], ['voucher', 'Gift voucher']];
    const FUL = [['stock', 'From stock (collect or post)'], ['made', 'Made to order'], ['email', 'Emailed automatically'], ['tutor', 'Tutor does the work']];
    const draw = () => {
      if (tab === 'products') {
        const ps = DB.all('products').filter((p) => cat === 'all' || p.cat === cat).sort((a, b) => (SL.CATS.findIndex((c) => c.id === a.cat) - SL.CATS.findIndex((c) => c.id === b.cat)) || ((a.sort || 0) - (b.sort || 0)));
        body.innerHTML = `${head()}<div class="row"><label class="sr" for="pcat">Category</label><select id="pcat" data-cat style="width:auto">${[['all', 'Every category'], ...SL.CATS.map((c) => [c.id, c.label]), ['', 'No category']].map(([v, l]) => `<option value="${v}" ${cat === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><button class="btn btn-sm" data-edit="">${icon('plus')}Add product</button></div>
          <div class="panel">${ps.length ? ps.map((p, i) => `<div class="li sa-row" style="--i:${i}">${p.img ? `<img class="sa-thumb" src="${esc(p.img)}" alt="" loading="lazy">` : `<span class="li-ic">${icon('bag')}</span>`}<span class="grow"><span class="t">${esc(p.name)} ${p.badge ? tag(p.badge, p.badge === 'Coming soon' ? 'grey' : 'sun') : ''}${p.active === false ? tag('Hidden', 'grey') : ''}</span><span class="s">${esc(SL.catLabel(p.cat) || 'No category')} · ${esc((FUL.find((f) => f[0] === p.fulfil) || [0, p.fulfil || ''])[1])} · ${p.stock == null ? 'no stock limit' : p.stock === 0 ? 'none in stock' : p.stock + ' in stock'}${p.leadDays ? ' · ' + p.leadDays + ' days to make' : ''}${(p.options || []).length ? ' · ' + p.options.length + ' option' + (p.options.length > 1 ? 's' : '') : ''}</span></span>
            <b style="white-space:nowrap">${money(p.price)}${p.compareAt ? ` <s class="small muted">${money(p.compareAt)}</s>` : ''}</b><span class="sa-acts"><label class="row small" style="gap:6px;font-weight:600"><input type="checkbox" class="switch" data-tog="active:${p.id}" ${p.active !== false ? 'checked' : ''} aria-label="On sale: ${esc(p.name)}">On sale</label><label class="row small" style="gap:6px;font-weight:600"><input type="checkbox" class="switch" data-tog="featured:${p.id}" ${p.featured ? 'checked' : ''} aria-label="Featured: ${esc(p.name)}">Featured</label><button class="btn btn-sm btn-ghost" data-edit="${p.id}">${icon('edit')}Edit</button></span></div>`).join('') : empty('No products here.', 'bag')}<p class="small muted" style="margin:10px 0 0">Example prices. TutorBook confirms real prices before launch.</p></div>`;
      } else {
        const ss = DB.all('services').slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
        body.innerHTML = `${head()}<div class="row"><button class="btn btn-sm" data-sedit="">${icon('plus')}Add a service</button><a class="btn btn-sm btn-ghost" href="#/admin/bookings">Booking hours and reminders</a></div>
          <div class="panel">${ss.map((s, i) => `<div class="li sa-row" style="--i:${i}"><span class="li-ic ${s.hero ? 'sun' : ''}">${icon('calendar')}</span><span class="grow"><span class="t">${esc(s.name)} ${s.hero ? tag('Big tile', 'sun') : s.featured ? tag('Featured') : ''}${s.active === false ? tag('Hidden', 'grey') : ''}</span><span class="s">${s.mins} minutes · ${{ either: 'centre or online', centre: 'centre only', online: 'online only' }[s.mode] || s.mode} · ${s.credit ? money(s.credit) + ' off the first month' : 'no credit'} · ${(s.staffIds || []).map((x) => esc(staffName(x))).join(', ') || 'nobody set'}</span></span><b>${money(s.price)}</b><span class="sa-acts"><label class="row small" style="gap:6px;font-weight:600"><input type="checkbox" class="switch" data-stog="${s.id}" ${s.active !== false ? 'checked' : ''} aria-label="Bookable: ${esc(s.name)}">Bookable</label><button class="btn btn-sm btn-ghost" data-sedit="${s.id}">${icon('edit')}Edit</button></span></div>`).join('') || empty('No services yet.', 'calendar')}<p class="small muted" style="margin:10px 0 0">Example prices. TutorBook confirms real prices before launch.</p></div>`;
      }
    };
    const head = () => `<div class="seg" role="group" aria-label="Show"><button aria-pressed="${tab === 'products'}" data-tab="products">Products ${tag(DB.all('products').length, 'grey')}</button><button aria-pressed="${tab === 'services'}" data-tab="services">Bookable services ${tag(DB.all('services').length, 'grey')}</button></div>`;
    const pounds = (p) => (p == null || p === '' ? '' : (p / 100).toFixed(2));
    const pence = (v) => (v === '' || v == null ? null : Math.round(parseFloat(v) * 100));
    const editProduct = (id) => {
      const x = id ? DB.get('products', id) : { kind: 'physical', fulfil: 'stock', active: true, stock: null, example: true, cat: cat !== 'all' ? cat : 'guides', options: [], bullets: [] };
      const m = modal({ title: id ? 'Edit ' + x.name : 'Add a product', wide: true, body: `<form class="form">
        ${field({ name: 'name', label: 'Name', value: x.name || '', req: true, full: true })}
        ${field({ name: 'cat', label: 'Category', type: 'select', value: x.cat || '', opts: SL.CATS.map((c) => [c.id, c.label]) })}
        ${field({ name: 'tag', label: 'Short line above the name', value: x.tag || '', ph: 'GCSE · Edexcel' })}
        ${field({ name: 'price', label: 'Price (£)', type: 'number', value: pounds(x.price), req: true, attrs: 'step="0.01" min="0"' })}
        ${field({ name: 'compareAt', label: 'Was price (£)', type: 'number', value: pounds(x.compareAt), attrs: 'step="0.01" min="0"', hint: 'Shown crossed out. Leave empty if none.' })}
        ${field({ name: 'stock', label: 'Stock', type: 'number', value: x.stock == null ? '' : x.stock, attrs: 'min="0" step="1"', hint: 'Leave empty for no limit. 0 shows as not ready.' })}
        ${field({ name: 'badge', label: 'Badge', value: x.badge || '', ph: 'Our own, Coming soon' })}
        ${field({ name: 'kind', label: 'Type', type: 'select', value: x.kind || 'physical', opts: KINDS })}
        ${field({ name: 'fulfil', label: 'How it gets to them', type: 'select', value: x.fulfil || 'stock', opts: FUL })}
        ${field({ name: 'leadDays', label: 'Days to make', type: 'number', value: x.leadDays || '', attrs: 'min="0" max="60"' })}
        ${field({ name: 'sort', label: 'Order on the page', type: 'number', value: x.sort || 0, attrs: 'step="1"' })}
        ${field({ name: 'img', label: 'Image path', value: x.img || '', ph: 'assets/img/shop/name.webp', full: true })}
        ${field({ name: 'desc', label: 'Description', type: 'textarea', value: x.desc || '', full: true })}
        ${field({ name: 'bullets', label: 'Key points, one per line', type: 'textarea', value: (x.bullets || []).join('\n'), full: true })}
        ${field({ name: 'options', label: 'Options (JSON)', type: 'textarea', value: JSON.stringify(x.options || [], null, 1), full: true, hint: 'For example [{"key":"colour","label":"Colour","type":"swatch","req":true,"values":[["purple","Purple","#6A03B4"]]}]. Types: swatch, seg, text (with max).' })}
        ${field({ name: 'active', label: 'On sale', type: 'checkbox', value: x.active !== false })}${field({ name: 'featured', label: 'Featured', type: 'checkbox', value: !!x.featured })}
        <div class="actions row" style="justify-content:space-between"><span class="small muted">${x.img ? `<img class="sa-thumb" src="${esc(x.img)}" alt="" style="vertical-align:middle">` : ''}</span><button class="btn btn-sm">${icon('check')}Save</button></div></form>` });
      m.el.addEventListener('submit', async (e) => {
        e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f);
        let options; try { options = JSON.parse(d.options || '[]'); if (!Array.isArray(options) || options.some((o) => !o || !o.key || !o.label || !['swatch', 'seg', 'text'].includes(o.type))) throw new Error(); } catch (er) { toast('The options are not valid JSON. Each needs key, label and type.', 'err'); return; }
        const obj = { ...x, name: d.name, cat: d.cat, tag: d.tag, price: pence(d.price) || 0, compareAt: pence(d.compareAt), stock: d.stock === '' ? null : Math.max(0, parseInt(d.stock, 10)), badge: d.badge || undefined, kind: d.kind, fulfil: d.fulfil, leadDays: d.leadDays ? +d.leadDays : undefined, sort: +d.sort || 0, img: d.img, desc: d.desc, bullets: String(d.bullets || '').split('\n').map((s) => s.trim()).filter(Boolean), options, active: !!d.active, featured: !!d.featured };
        if (!obj.compareAt) delete obj.compareAt; if (!obj.badge) delete obj.badge; if (!obj.leadDays) delete obj.leadDays;
        if (!id) obj.id = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + (DB.get('products', d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)) ? '-' + Math.random().toString(36).slice(2, 5) : '');
        try { await DB.put('products', obj); toast('Saved'); m.close(); draw(); } catch (er) { toast(er.message, 'err'); }
      });
    };
    const editService = (id) => {
      const x = id ? DB.get('services', id) : { mins: 30, price: 2500, credit: 0, mode: 'either', active: true, example: true, staffIds: [] };
      const staff = DB.all('staff');
      const m = modal({ title: id ? 'Edit ' + x.name : 'Add a service', wide: true, body: `<form class="form">
        ${field({ name: 'name', label: 'Name', value: x.name || '', req: true, full: true })}
        ${field({ name: 'mins', label: 'Length (minutes)', type: 'number', value: x.mins, req: true, attrs: 'min="10" max="240" step="5"' })}
        ${field({ name: 'mode', label: 'Where', type: 'select', value: x.mode, opts: [['either', 'Centre or online'], ['centre', 'Centre only'], ['online', 'Online only']] })}
        ${field({ name: 'price', label: 'Price (£)', type: 'number', value: pounds(x.price), req: true, attrs: 'step="0.01" min="0"' })}
        ${field({ name: 'credit', label: 'Comes off the first month (£)', type: 'number', value: pounds(x.credit), attrs: 'step="0.01" min="0"' })}
        ${field({ name: 'who', label: 'Who they see', value: x.who || '', ph: 'a senior tutor' })}
        ${field({ name: 'sort', label: 'Order on the page', type: 'number', value: x.sort || 0 })}
        ${field({ name: 'short', label: 'One line summary', value: x.short || '', full: true })}
        ${field({ name: 'desc', label: 'Description', type: 'textarea', value: x.desc || '', full: true })}
        <fieldset class="full" style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:8px">Who can take it (first free person gets it)</legend><div class="row" style="gap:16px">${staff.map((s) => `<label class="check"><input type="checkbox" name="staffIds" value="${s.id}" ${(x.staffIds || []).includes(s.id) ? 'checked' : ''}><span class="check-box">${icon('check')}</span><span>${esc(short(s.name))}</span></label>`).join('')}</div></fieldset>
        ${field({ name: 'active', label: 'Bookable', type: 'checkbox', value: x.active !== false })}${field({ name: 'featured', label: 'Featured', type: 'checkbox', value: !!x.featured })}${field({ name: 'hero', label: 'Big tile on the booking page', type: 'checkbox', value: !!x.hero })}
        <div class="actions"><button class="btn btn-sm">${icon('check')}Save</button></div></form>` });
      m.el.addEventListener('submit', async (e) => {
        e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity(); const d = formData(f);
        const staffIds = $$('[name=staffIds]', f).filter((c) => c.checked).map((c) => c.value);
        const obj = { ...x, name: d.name, mins: +d.mins, mode: d.mode, price: pence(d.price) || 0, credit: pence(d.credit) || 0, who: d.who, sort: +d.sort || 0, short: d.short, desc: d.desc, staffIds, active: !!d.active, featured: !!d.featured, hero: !!d.hero };
        if (!id) obj.id = 'svc-' + d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
        try { if (obj.hero) for (const s of DB.where('services', (y) => y.hero && y.id !== obj.id)) await DB.put('services', { ...s, hero: false }); await DB.put('services', obj); toast('Saved'); m.close(); draw(); } catch (er) { toast(er.message, 'err'); }
      });
    };
    body.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; draw(); }
      const ed = e.target.closest('[data-edit]'); if (ed) editProduct(ed.dataset.edit);
      const se = e.target.closest('[data-sedit]'); if (se) editService(se.dataset.sedit);
    });
    body.addEventListener('change', async (e) => {
      if (e.target.matches('[data-cat]')) { cat = e.target.value; draw(); }
      const tg = e.target.closest('[data-tog]'); if (tg) { const [k, id] = tg.dataset.tog.split(':'); const p = DB.get('products', id); await DB.put('products', { ...p, [k]: tg.checked }); toast(k === 'active' ? (tg.checked ? 'On sale' : 'Hidden from the shop') : 'Saved'); }
      const sg = e.target.closest('[data-stog]'); if (sg) { const s = DB.get('services', sg.dataset.stog); await DB.put('services', { ...s, active: sg.checked }); toast(sg.checked ? 'Bookable' : 'Hidden from the booking page'); }
    });
    draw();
  });
})();

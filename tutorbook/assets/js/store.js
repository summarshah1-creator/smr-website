/* TutorBook data layer.
   - Demo mode: everything lives in localStorage and syncs between tabs with BroadcastChannel.
   - Live mode: the PHP API (api/index.php) is the source of truth; this keeps a scoped in-memory cache
     that is refreshed after every write and polled every 15 seconds.
   UI code reads synchronously from the cache (DB.all / DB.get) and writes through DB.put / DB.del / DB.call. */
(function () {
  'use strict';
  const { uid, isoDay, pad } = TB;
  const B = window.BRAND;
  const KEY = 'tb.db.v4', SKEY = 'tb.session.v3';
  const COLLS = ['users', 'families', 'students', 'staff', 'branches', 'programmes', 'groups', 'lessons', 'homework', 'progress', 'reports', 'invoices', 'products', 'orders', 'vouchers', 'enquiries', 'threads', 'messages', 'quizzes', 'decks', 'presets', 'tasks', 'shifts', 'clock', 'leave', 'sickness', 'docs', 'concerns', 'meetings', 'notifications', 'recordings', 'reviews', 'announcements', 'plans', 'resources', 'log', 'settings', 'inbox', 'social', 'reminders', 'applications'];
  let mode = 'demo', data = {}, session = null, bc = null, api = 'api/index.php', csrf = '';
  const listeners = new Set();
  const emit = (what) => listeners.forEach((f) => { try { f(what); } catch (e) { console.error(e); } });

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function persist() { if (mode === 'demo') { safeSet(KEY, JSON.stringify(data)); bc && bc.postMessage({ t: 'db' }); } }

  const DB = {
    get mode() { return mode; },
    get session() { return session; },
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    all(c) { return data[c] || []; },
    get(c, id) { return (data[c] || []).find((x) => x.id === id) || null; },
    where(c, pred) { return (data[c] || []).filter(pred); },
    settings() { return (data.settings || [])[0] || {}; },
    async put(c, obj) {
      obj = { ...obj };
      if (!obj.id) obj.id = uid(c.slice(0, 3));
      obj.updatedAt = new Date().toISOString();
      if (!obj.createdAt) obj.createdAt = obj.updatedAt;
      if (mode === 'live') { const r = await call('put', { c, obj }); obj = r.obj; }
      const arr = data[c] || (data[c] = []);
      const i = arr.findIndex((x) => x.id === obj.id);
      if (i >= 0) arr[i] = obj; else arr.push(obj);
      persist(); emit(c);
      return obj;
    },
    async patch(c, id, changes) { const cur = DB.get(c, id); if (!cur) throw new Error('Not found'); return DB.put(c, { ...cur, ...changes }); },
    async del(c, id) {
      if (mode === 'live') await call('del', { c, id });
      data[c] = (data[c] || []).filter((x) => x.id !== id);
      persist(); emit(c);
    },
    async call(action, args = {}) {
      if (mode === 'live') { const r = await call(action, args); if (r.refresh) await refresh(); return r; }
      const fn = DemoActions[action];
      if (!fn) throw new Error('Unknown action ' + action);
      const r = await fn(args);
      persist(); emit(action);
      return r;
    },
    async init() {
      bc = 'BroadcastChannel' in window ? new BroadcastChannel('tb-db') : null;
      try {
        const r = await fetch(api + '?a=ping', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        const j = r.ok ? await r.json() : null;
        if (j && j.ok && j.app === 'tutorbook') { mode = 'live'; csrf = j.csrf; session = j.session || null; }
      } catch (e) {}
      if (mode === 'demo') {
        const raw = safeGet(KEY);
        try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
        if (!data || !data.users) { data = Seed.build(); persist(); }
        try { session = JSON.parse(tabGet() || safeGet(SKEY) || 'null'); } catch (e) { session = null; }
        if (bc) bc.onmessage = (e) => { if (e.data && e.data.t === 'db') { try { data = JSON.parse(safeGet(KEY)); } catch (er) {} emit('*'); } };
      } else {
        await refresh();
        setInterval(() => { if (document.visibilityState === 'visible') refresh().then(() => emit('*')).catch(() => {}); }, 15000);
      }
    },
    async login(email, password) {
      if (mode === 'live') { const r = await call('login', { email, password }); session = r.session; await refresh(); emit('session'); return session; }
      const u = data.users.find((x) => x.email.toLowerCase() === String(email).toLowerCase().trim());
      if (!u || u.password !== password) throw new Error('That email and password do not match.');
      return setSession(u);
    },
    async loginPin(staffId, pin) {
      if (mode === 'live') { const r = await call('loginPin', { staffId, pin }); session = r.session; await refresh(); emit('session'); return session; }
      const u = data.users.find((x) => x.staffId === staffId);
      if (!u || u.pin !== pin) throw new Error('Wrong PIN.');
      return setSession(u);
    },
    demoLogin(userId) { const u = DB.get('users', userId); return setSession(u); },
    async logout() { if (mode === 'live') await call('logout', {}); session = null; safeSet(SKEY, 'null'); tabSet('null'); emit('session'); },
    me() { return session ? DB.get('users', session.userId) : null; },
    reset() { data = Seed.build(); persist(); emit('*'); },
    exportAll() { return JSON.stringify(data, null, 1); },
  };
  /* Each tab keeps its own sign-in, so a tutor and a student can be tested side by side in two tabs. New tabs start as the last person who signed in. */
  function tabGet() { try { return sessionStorage.getItem(SKEY); } catch (e) { return null; } }
  function tabSet(v) { try { sessionStorage.setItem(SKEY, v); } catch (e) {} }
  function setSession(u) {
    session = { userId: u.id, role: u.role, at: Date.now() };
    safeSet(SKEY, JSON.stringify(session)); tabSet(JSON.stringify(session));
    emit('session');
    return session;
  }
  async function call(a, args) {
    const r = await fetch(api + '?a=' + encodeURIComponent(a), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf, Accept: 'application/json' }, body: JSON.stringify(args) });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j || j.error) throw new Error((j && j.error) || 'The server could not complete that. Please try again.');
    if (j.csrf) csrf = j.csrf;
    return j;
  }
  async function refresh() {
    const r = await call('sync', {});
    data = r.data || {};
    session = r.session || session;
  }

  /* ---------------- Business rules (mirrored in api/actions.php) ---------------- */
  const L = {
    rate(progId) { const p = DB.get('programmes', progId); return p ? p.rate : 0; },
    hours(l) { return (new Date(l.end) - new Date(l.start)) / 3600000; },
    studentName(id) { const s = DB.get('students', id); return s ? s.name : 'Student'; },
    staffName(id) { const s = DB.get('staff', id); return s ? s.name : 'Staff'; },
    firstName(n) { return String(n || '').split(' ')[0]; },
    childrenOf(familyId) { return DB.where('students', (s) => s.familyId === familyId); },
    lessonsFor(studentId) { return DB.where('lessons', (l) => (l.studentIds || []).includes(studentId)).sort((a, b) => new Date(a.start) - new Date(b.start)); },
    upcoming(list, n = 99) { const now = Date.now() - 60 * 60000; return list.filter((l) => new Date(l.end) > now && l.status !== 'cancelled').slice(0, n); },
    groupName(g) { const p = DB.get('programmes', g.programmeId); return g.name || (p ? p.name : 'Class'); },
    lessonTitle(l) { const p = DB.get('programmes', l.programmeId); const g = l.groupId && DB.get('groups', l.groupId); return g ? L.groupName(g) : p ? p.name : 'Lesson'; },
    isLiveNow(l) { const t = Date.now(); return t > new Date(l.start).getTime() - 15 * 60000 && t < new Date(l.end).getTime() + 10 * 60000 && l.status !== 'cancelled'; },
    /* Monthly invoice for a family: every non-cancelled lesson in the month at the programme's hourly rate,
       sibling discount on the 2nd child onwards, account credit applied last. */
    invoiceDraft(familyId, month) {
      const kids = L.childrenOf(familyId).sort((a, b) => a.createdAt < b.createdAt ? -1 : 1);
      const lines = [];
      kids.forEach((k, idx) => {
        const ls = DB.where('lessons', (l) => l.studentIds.includes(k.id) && l.start.slice(0, 7) === month && l.status !== 'cancelled');
        const byProg = {};
        ls.forEach((l) => { const key = l.programmeId; (byProg[key] = byProg[key] || { n: 0, h: 0, rate: L.rate(key) }); byProg[key].n++; byProg[key].h += L.hours(l); });
        Object.entries(byProg).forEach(([pid, v]) => {
          const amount = Math.round(v.h * v.rate);
          lines.push({ desc: `${k.name}: ${DB.get('programmes', pid).name} (${v.n} lesson${v.n > 1 ? 's' : ''}, ${v.h} h)`, amount });
          if (idx > 0 && B.money.siblingDiscount) lines.push({ desc: `Sibling discount ${B.money.siblingDiscount}% (${k.name})`, amount: -Math.round(amount * B.money.siblingDiscount / 100) });
        });
      });
      const fam = DB.get('families', familyId);
      let total = lines.reduce((a, l) => a + l.amount, 0);
      if (fam && fam.credit > 0 && total > 0) { const c = Math.min(fam.credit, total); lines.push({ desc: 'Account credit', amount: -c, credit: c }); total -= c; }
      return { familyId, month, lines, total };
    },
    pointsFor(studentId) { const s = DB.get('students', studentId); return s ? s.points || 0 : 0; },
    async award(studentId, pts, why) {
      const s = DB.get('students', studentId); if (!s) return;
      const log = (s.pointsLog || []).concat({ at: new Date().toISOString(), pts, why });
      const points = (s.points || 0) + pts;
      const badges = new Set(s.badges || []);
      BADGES.forEach((b) => { if (b.test({ ...s, points, pointsLog: log })) badges.add(b.key); });
      await DB.put('students', { ...s, points, pointsLog: log.slice(-200), badges: [...badges] });
    },
    workingDays(from, to) {
      let n = 0; const d = new Date(from); const end = new Date(to);
      const bh = (DB.settings().bankHolidays || []);
      while (d <= end) { const w = d.getDay(); if (w !== 0 && w !== 6 && !bh.includes(isoDay(d))) n++; d.setDate(d.getDate() + 1); }
      return n;
    },
    leaveUsed(staffId, year = new Date().getFullYear()) { return DB.where('leave', (l) => l.staffId === staffId && l.type === 'annual' && l.status !== 'declined' && l.from.slice(0, 4) == year).reduce((a, l) => a + l.days, 0); },
    clockHours(staffId, from, to) { return DB.where('clock', (c) => c.staffId === staffId && c.out && c.in >= from && c.in <= to).reduce((a, c) => a + (new Date(c.out) - new Date(c.in)) / 3600000, 0); },
    teachingHours(staffId, from, to) { return DB.where('lessons', (l) => l.tutorId === staffId && l.status === 'done' && l.start >= from && l.start <= to).reduce((a, l) => a + L.hours(l), 0); },
    attendanceRate(studentId) {
      const ls = DB.where('lessons', (l) => l.studentIds.includes(studentId) && l.attendance && l.attendance[studentId]);
      if (!ls.length) return null;
      return Math.round(ls.filter((l) => ['present', 'late'].includes(l.attendance[studentId])).length / ls.length * 100);
    },
    videoCostGBP(participantMinutes) {
      const v = Object.assign({}, B.video, DB.settings().video || {});
      const billable = Math.max(0, participantMinutes - (v.freeMinutesPerMonth || 0));
      return billable * v.ratePerParticipantMinuteUSD * (v.usdToGbp || 0.79);
    },
    /* Rule-based lesson report: built only from what the tutor recorded. No AI, nothing invented. */
    lessonSummary(l, studentId) {
      const name = L.firstName(L.studentName(studentId));
      const parts = [];
      const att = l.attendance && l.attendance[studentId];
      if (att === 'absent') return `${name} was marked absent from this lesson.`;
      if (l.topic) parts.push(`Today ${name} worked on ${l.topic}.`);
      const pr = DB.where('progress', (p) => p.lessonId === l.id && p.studentId === studentId);
      pr.forEach((p) => parts.push(`${p.topic}: ${['', 'needs a lot of support', 'getting there with help', 'secure with a few slips', 'confident', 'excellent and ready to stretch'][p.score] || p.score}.`));
      const acts = (l.activities || []).filter((a) => a.results && a.results[studentId] != null);
      acts.forEach((a) => { const r = a.results[studentId]; if (a.kind === 'quiz') parts.push(`Live quiz "${a.title}": ${r.score} out of ${r.of}.`); if (a.kind === 'timed') parts.push(`Timed question: ${r.mark != null ? r.mark + ' out of ' + r.of + ' marks' : 'answered, marking to follow'}.`); if (a.kind === 'confidence') parts.push(`Said they felt "${r}" by the end.`); });
      if (l.notes && l.notes[studentId]) parts.push(l.notes[studentId]);
      const hw = DB.where('homework', (h) => h.lessonId === l.id && h.studentIds.includes(studentId));
      hw.forEach((h) => parts.push(`Homework set: ${h.title}, due ${TB.fmtDate(h.due)}.`));
      return parts.join(' ') || `${name} attended. The tutor has not added notes yet.`;
    },
  };
  const BADGES = [
    { key: 'first', label: 'First lesson', icon: 'flag', test: (s) => (s.pointsLog || []).length >= 1 },
    { key: 'p100', label: '100 points', icon: 'star', test: (s) => s.points >= 100 },
    { key: 'p500', label: '500 points', icon: 'trophy', test: (s) => s.points >= 500 },
    { key: 'quiz', label: 'Quiz whizz', icon: 'quiz', test: (s) => (s.pointsLog || []).filter((p) => /quiz/i.test(p.why)).length >= 5 },
    { key: 'hw', label: 'Homework hero', icon: 'book', test: (s) => (s.pointsLog || []).filter((p) => /homework/i.test(p.why)).length >= 5 },
    { key: 'hand', label: 'Brave question', icon: 'hand', test: (s) => (s.pointsLog || []).some((p) => /question/i.test(p.why)) },
  ];

  /* ---------------- Demo-mode actions (the API implements the same names) ---------------- */
  const DemoActions = {
    async enquiry(d) { const e = { id: uid('enq'), at: new Date().toISOString(), status: 'new', ...d }; (data.enquiries = data.enquiries || []).push(e); notifyRole('admin', `New ${e.kind} enquiry from ${e.name || e.email || 'a visitor'}`, '#/admin/enquiries'); return { ok: true, id: e.id }; },
    async generateInvoices({ month }) {
      const made = [];
      for (const f of data.families) {
        if (data.invoices.some((i) => i.familyId === f.id && i.month === month)) continue;
        const d = L.invoiceDraft(f.id, month);
        if (!d.lines.length) continue;
        const inv = { id: uid('inv'), number: 'TB-' + month.replace('-', '') + '-' + pad(data.invoices.length + 1), ...d, status: d.total > 0 ? 'due' : 'paid', createdAt: new Date().toISOString(), due: month + '-07' };
        const used = d.lines.find((l) => l.credit); if (used) f.credit -= used.credit;
        data.invoices.push(inv); made.push(inv.id);
        notifyFamily(f.id, `Invoice ${inv.number} for ${TB.money(inv.total)} is ready`, '#/portal/billing');
      }
      return { made: made.length };
    },
    async payInvoice({ id }) { const inv = data.invoices.find((i) => i.id === id); inv.status = 'paid'; inv.paidAt = new Date().toISOString(); inv.method = 'card (demo)'; return { ok: true, demo: true }; },
    async checkoutOrder({ items, email, voucher }) {
      let total = 0; const lines = [];
      items.forEach((it) => { const p = data.products.find((x) => x.id === it.id); if (p) { total += p.price * it.qty; lines.push({ id: p.id, name: p.name, qty: it.qty, price: p.price }); } });
      let discount = 0;
      if (voucher) { const v = data.vouchers.find((x) => x.code.toUpperCase() === voucher.toUpperCase() && !x.used); if (!v) throw new Error('That voucher code is not valid.'); discount = Math.min(v.value, total); v.used = true; }
      const o = { id: uid('ord'), email, lines, total: total - discount, discount, status: 'paid (demo)', at: new Date().toISOString() };
      data.orders.push(o); notifyRole('admin', `Shop order ${TB.money(o.total)} from ${email}`, '#/admin/shop');
      return { ok: true, order: o };
    },
    async buyVoucher({ value, from, to, email }) {
      const code = 'TB' + Math.random().toString(36).slice(2, 8).toUpperCase();
      data.vouchers.push({ id: uid('vou'), code, value, from, to, email, used: false, createdAt: new Date().toISOString() });
      return { ok: true, code };
    },
    async signup({ parentName, email, phone, password, childName, year, ref }) {
      if (data.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error('An account with that email already exists. Try signing in.');
      const fam = { id: uid('fam'), name: parentName.split(' ').slice(-1)[0] + ' family', parentName, email, phone, credit: 0, referralCode: 'TB' + Math.random().toString(36).slice(2, 7).toUpperCase(), consents: {}, createdAt: new Date().toISOString() };
      if (ref) { const r = data.families.find((f) => f.referralCode === ref.toUpperCase()); if (r) { r.credit = (r.credit || 0) + B.money.referralCredit; fam.credit = B.money.referralCredit; fam.referredBy = r.id; } }
      data.families.push(fam);
      if (childName) data.students.push({ id: uid('stu'), familyId: fam.id, name: childName, year, subjects: [], points: 0, badges: [], createdAt: new Date().toISOString() });
      const u = { id: uid('usr'), role: 'parent', name: parentName, email, password, familyId: fam.id };
      data.users.push(u);
      setSession(u);
      notifyRole('admin', `New family sign-up: ${parentName}`, '#/admin/families');
      return { ok: true };
    },
    async dailyRoom({ lessonId, meetingId }) { return { demo: true, room: 'demo-' + (lessonId || meetingId) }; },
    async saveDb() { return { ok: true }; },
    async upload({ data: d2 }) { return { url: d2, demo: true }; },
    async forgot() { return { ok: true, demo: true }; },
    async socialPost({ id }) { const p = data.social.find((x) => x.id === id); p.status = 'posted (demo)'; p.postedAt = new Date().toISOString(); return { ok: true, demo: true }; },
    async inboxReply({ id, text }) { const m = data.inbox.find((x) => x.id === id); m.thread.push({ who: 'us', text, at: new Date().toISOString(), demo: true }); return { ok: true, demo: true }; },
    async reviewRequest({ familyId, via }) { const f = data.families.find((x) => x.id === familyId); f.reviewAskedAt = new Date().toISOString(); f.reviewAskedVia = via; return { ok: true, demo: true }; },
    async syncReviews() { return { ok: true, demo: true, added: 0, note: 'Connect Google Business Profile and Trustpilot in Settings to bring in real reviews.' }; },
  };
  function notify(userId, text, link) { (data.notifications = data.notifications || []).push({ id: uid('not'), userId, text, link, at: new Date().toISOString(), read: false }); }
  function notifyRole(role, text, link) { data.users.filter((u) => u.role === role || (role === 'admin' && ['owner', 'manager'].includes(u.role))).forEach((u) => notify(u.id, text, link)); }
  function notifyFamily(fid, text, link) { data.users.filter((u) => u.familyId === fid && u.role === 'parent').forEach((u) => notify(u.id, text, link)); }
  async function notifyUser(userId, text, link) { const n = { id: uid('not'), userId, text, link, at: new Date().toISOString(), read: false }; await DB.put('notifications', n); }

  /* ---------------- Seed (sample data, clearly labelled as sample in the UI) ---------------- */
  const Seed = {
    build() {
      const d = {}; COLLS.forEach((c) => (d[c] = []));
      const now = new Date(); const iso = (x) => x.toISOString();
      const at = (dayOffset, h, m = 0) => { const x = new Date(now); x.setDate(x.getDate() + dayOffset); x.setHours(h, m, 0, 0); return x; };
      const add = (c, o) => { o.id = o.id || uid(c.slice(0, 3)); o.createdAt = o.createdAt || iso(at(-60, 9)); d[c].push(o); return o; };

      d.settings.push({ id: 'settings', modules: {}, terms: [
        { name: 'Autumn term', from: '2026-09-07', to: '2026-12-18' }, { name: 'Spring term', from: '2027-01-05', to: '2027-03-26' }, { name: 'Summer term', from: '2027-04-12', to: '2027-07-21' }],
        holidayCourses: [
          { id: 'hc1', title: 'GCSE Maths mock-prep crash course', dates: 'Christmas holidays, 3 mornings', level: 'GCSE', note: 'Dates to confirm' },
          { id: 'hc2', title: 'Year 6 SATs reading and maths bootcamp', dates: 'February half term, 3 days', level: 'KS2', note: 'Dates to confirm' },
          { id: 'hc3', title: 'A-level Chemistry exam technique', dates: 'Easter holidays, 2 days', level: 'A-level', note: 'Dates to confirm' }],
        exams: [
          { id: 'ex1', label: 'KS2 SATs', date: '2027-05-10', note: 'Placeholder date, confirm with the STA timetable' },
          { id: 'ex2', label: 'GCSE exams begin', date: '2027-05-10', note: 'Placeholder date, confirm with JCQ' },
          { id: 'ex3', label: 'A-level exams begin', date: '2027-05-13', note: 'Placeholder date, confirm with JCQ' },
          { id: 'ex4', label: '11+ (most areas)', date: '2026-09-12', note: 'Varies by area, set yours in Admin' }],
        bankHolidays: ['2026-12-25', '2026-12-28', '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30'],
        video: {}, integrations: { daily: { domain: '', keySet: false }, stripe: { keySet: false }, smtp: { set: false } } });

      const br = add('branches', { name: 'Main centre', address: B.contact.address });
      add('branches', { name: 'Online', address: 'Online classroom' });

      // Staff (sample, except the founder whose details come from the current site)
      const staffDefs = [
        ['Saif Ali', 'owner', ['English', 'Maths', 'Science', 'Mentoring'], ['GCSE', 'A-level'], '#6A03B4', 'Founder. UCL, Economics and Politics.'],
        ['Sample Manager', 'manager', ['Maths'], ['KS3', 'GCSE'], '#2E7D6B', 'Centre manager (sample profile).'],
        ['Sample Tutor A', 'tutor', ['Maths', 'Science'], ['GCSE', 'A-level'], '#C2185B', 'Maths and Chemistry tutor (sample profile).'],
        ['Sample Tutor B', 'tutor', ['English'], ['KS2', 'KS3', 'GCSE'], '#E0A100', 'English tutor (sample profile).'],
        ['Sample Tutor C', 'tutor', ['Science', 'Maths'], ['KS2', 'KS3', 'GCSE'], '#3949AB', 'Science tutor (sample profile).'],
        ['Sample Tutor D', 'tutor', ['English', 'Maths'], ['KS2', 'KS3'], '#00838F', 'Primary and KS3 tutor (sample profile).'],
      ];
      const staff = staffDefs.map(([name, role, subjects, levels, colour, bio], i) => add('staff', { name, role, subjects, levels, colour, bio, email: i === 0 ? 'saif@tutorbook.example' : name.toLowerCase().replace(/ /g, '.') + '@tutorbook.example', phone: '07700 9000' + pad(i + 10), dbsNumber: '0012' + (34567 + i), dbsExpiry: isoDay(at(i === 3 ? 20 : 300 + i * 40, 9)), rightToWork: true, contractHours: role === 'tutor' ? 15 : 37.5, hourlyRate: role === 'tutor' ? 2200 : 0, salary: role === 'tutor' ? 0 : 1, leaveAllowance: role === 'tutor' ? 12 : 28, startDate: '2024-09-01', branchId: br.id, sample: i > 0 }));
      staff.forEach((s, i) => add('users', { role: s.role, name: s.name, email: s.email, password: 'tutorbook', pin: String(1111 * (i + 1)).slice(0, 4), staffId: s.id }));

      const progs = [
        ['KS2 English and SATs', 'English', 'KS2', 'group', 'centre', 2000, 8],
        ['KS2 Maths and SATs', 'Maths', 'KS2', 'group', 'centre', 2000, 8],
        ['KS3 Maths', 'Maths', 'KS3', 'group', 'online', 2200, 12],
        ['KS3 English', 'English', 'KS3', 'group', 'centre', 2200, 8],
        ['GCSE Maths', 'Maths', 'GCSE', 'group', 'online', 2500, 20],
        ['GCSE English Language and Literature', 'English', 'GCSE', 'group', 'centre', 2500, 8],
        ['GCSE Combined and Triple Science', 'Science', 'GCSE', 'group', 'online', 2500, 15],
        ['A-level Maths', 'Maths', 'A-level', 'one', 'online', 4500, 1],
        ['A-level Chemistry', 'Science', 'A-level', 'one', 'online', 4500, 1],
        ['GCSE 1-to-1 (any subject)', 'Any', 'GCSE', 'one', 'online', 3800, 1],
        ['KS2 and KS3 1-to-1 (any subject)', 'Any', 'KS3', 'one', 'online', 3200, 1],
        ['University and career mentoring', 'Mentoring', 'A-level', 'one', 'online', 4000, 1],
      ].map(([name, subject, level, format, modeX, rate, capacity]) => add('programmes', { name, subject, level, format, mode: modeX, rate, capacity, example: true }));
      const P = Object.fromEntries(progs.map((p) => [p.name, p]));

      const famNames = [['Sample Parent One', 'One'], ['Sample Parent Two', 'Two'], ['Sample Parent Three', 'Three'], ['Sample Parent Four', 'Four'], ['Sample Parent Five', 'Five'], ['Sample Parent Six', 'Six'], ['Sample Parent Seven', 'Seven'], ['Sample Parent Eight', 'Eight']];
      const kidsDef = [[0, 'Amira', 'Year 11'], [0, 'Zayn', 'Year 6'], [1, 'Leo', 'Year 10'], [2, 'Maya', 'Year 13'], [2, 'Noah', 'Year 8'], [3, 'Ella', 'Year 11'], [4, 'Ibrahim', 'Year 5'], [5, 'Sofia', 'Year 9'], [6, 'Jacob', 'Year 11'], [7, 'Hana', 'Year 12'], [7, 'Adam', 'Year 7']];
      const fams = famNames.map(([n, s], i) => add('families', { name: 'Family ' + s, parentName: n, email: i === 0 ? 'parent@tutorbook.example' : 'parent' + (i + 1) + '@family.example', phone: '07700 9001' + pad(i), credit: i === 2 ? 2500 : 0, referralCode: 'TB' + s.toUpperCase().slice(0, 4) + (i + 10), consents: { recording: i % 3 !== 2, photos: i % 2 === 0, marketing: i % 2 === 1 }, sample: true }));
      fams.forEach((f) => add('users', { role: 'parent', name: f.parentName, email: f.email, password: 'tutorbook', familyId: f.id }));
      const kids = kidsDef.map(([fi, n, y], i) => add('students', { familyId: fams[fi].id, name: n + ' (sample)', year: y, school: 'Sample School', subjects: [], points: 40 + i * 37, badges: ['first'], pointsLog: [{ at: iso(at(-20, 17)), pts: 10, why: 'First lesson' }], targets: y === 'Year 11' ? 'Move from a 6 to a 7 in Maths by the mocks' : 'Build confidence in written answers', exam: y === 'Year 11' || y === 'Year 13' ? 'Summer 2027' : '', createdAt: iso(at(-90 + i, 10)), sample: true }));
      kids.forEach((k, i) => { if (i < 4) add('users', { role: 'student', name: k.name, email: i === 0 ? 'student@tutorbook.example' : 'student' + (i + 1) + '@family.example', password: 'tutorbook', studentId: k.id, familyId: k.familyId }); });
      const K = (n) => kids.find((k) => k.name.startsWith(n));

      const groupsDef = [
        ['KS2 Maths and SATs', 'Saturday Year 5 and 6 Maths', 3, 6, '10:00', '11:30', 'centre', ['Zayn', 'Ibrahim']],
        ['KS2 English and SATs', 'Saturday Year 6 English', 5, 6, '11:45', '13:15', 'centre', ['Zayn', 'Ibrahim']],
        ['KS3 Maths', 'KS3 Maths online, Tuesday', 4, 2, '17:00', '18:00', 'online', ['Noah', 'Sofia', 'Adam']],
        ['GCSE Maths', 'GCSE Maths Higher, live online', 2, 3, '18:00', '19:30', 'online', ['Amira', 'Leo', 'Ella', 'Jacob']],
        ['GCSE English Language and Literature', 'GCSE English, Thursday', 3, 4, '17:30', '19:00', 'centre', ['Amira', 'Ella', 'Leo']],
        ['GCSE Combined and Triple Science', 'GCSE Science online, Monday', 4, 1, '18:00', '19:30', 'online', ['Amira', 'Jacob', 'Leo']],
      ];
      const groups = groupsDef.map(([pn, name, si, dow, s, e, m, kn]) => add('groups', { programmeId: P[pn].id, name, tutorId: staff[si].id, day: dow, start: s, end: e, mode: m, room: m === 'online' ? 'Online classroom' : 'Room ' + (dow % 3 + 1), capacity: P[pn].capacity, studentIds: kn.map((x) => K(x).id), waitlist: [], branchId: br.id, presetId: '' }));
      const ones = [
        ['A-level Maths', 2, 'Maya', 2, '17:00', '18:00'], ['A-level Chemistry', 2, 'Hana', 4, '18:00', '19:00'], ['GCSE 1-to-1 (any subject)', 0, 'Amira', 5, '17:00', '18:00'],
        ['KS2 and KS3 1-to-1 (any subject)', 5, 'Adam', 1, '16:30', '17:30'], ['University and career mentoring', 0, 'Maya', 0, '11:00', '12:00'],
      ].map(([pn, si, kn, dow, s, e]) => add('groups', { programmeId: P[pn].id, name: pn.replace(' (any subject)', '') + ' with ' + kn, tutorId: staff[si].id, day: dow, start: s, end: e, mode: 'online', room: 'Online classroom', capacity: 1, studentIds: [K(kn).id], waitlist: [], branchId: br.id, oneToOne: true }));
      const allGroups = groups.concat(ones);
      allGroups.forEach((g) => g.studentIds.forEach((sid) => { const s = d.students.find((x) => x.id === sid); const sub = d.programmes.find((p) => p.id === g.programmeId).subject; if (sub !== 'Any' && !s.subjects.includes(sub)) s.subjects.push(sub); }));

      const topics = { Maths: ['Simultaneous equations', 'Fractions and ratio', 'Trigonometry', 'Probability trees', 'Quadratic graphs', 'Vectors', 'Circle theorems', 'Percentages and interest'], English: ['Language Paper 1 Q5 descriptive writing', 'Macbeth: ambition', 'Inference and retrieval', 'An Inspector Calls: responsibility', 'SPaG: commas and clauses', 'Poetry comparison'], Science: ['Moles and concentration', 'Electrolysis', 'Cell biology', 'Forces and motion', 'Energy changes', 'Organic chemistry'], Any: ['Exam technique', 'Revision planning'], Mentoring: ['Personal statement draft', 'Interview practice', 'Choosing universities'] };
      // Lessons: 5 weeks back, 3 weeks forward
      allGroups.forEach((g, gi) => {
        const prog = d.programmes.find((p) => p.id === g.programmeId);
        for (let w = -5; w <= 3; w++) {
          const day = new Date(now); day.setDate(day.getDate() + ((g.day - day.getDay() + 7) % 7) + w * 7);
          const [sh, sm] = g.start.split(':').map(Number), [eh, em] = g.end.split(':').map(Number);
          const st = new Date(day); st.setHours(sh, sm, 0, 0); const en = new Date(day); en.setHours(eh, em, 0, 0);
          const past = en < now;
          const tl = topics[prog.subject] || topics.Any;
          const l = add('lessons', { groupId: g.id, programmeId: g.programmeId, tutorId: g.tutorId, studentIds: g.studentIds.slice(), start: iso(st), end: iso(en), mode: g.mode, room: g.room, status: past ? 'done' : 'scheduled', topic: tl[(w + 5 + gi) % tl.length], attendance: {}, notes: {}, activities: [], roomName: 'tb-' + g.id.slice(-6) + '-' + isoDay(st).replace(/-/g, '') });
          if (past) {
            g.studentIds.forEach((sid, si) => {
              const r = (gi * 7 + w * 3 + si * 5 + 50) % 17;
              l.attendance[sid] = r === 0 ? 'absent' : r === 3 ? 'late' : 'present';
              if (l.attendance[sid] !== 'absent') add('progress', { studentId: sid, subject: prog.subject === 'Any' ? 'Maths' : prog.subject, topic: l.topic, score: Math.min(5, 2 + ((w + 6 + si + gi) % 4)), date: l.start, tutorId: g.tutorId, lessonId: l.id });
            });
            if (w === -1) { l.activities.push({ id: uid('act'), kind: 'quiz', title: l.topic + ' check', results: Object.fromEntries(g.studentIds.map((sid, i) => [sid, { score: 3 + (i % 3), of: 5 }])) }); l.notes[g.studentIds[0]] = 'Great focus today. Keep practising the method we used for the last question.'; }
          }
        }
      });
      // Homework
      allGroups.slice(0, 8).forEach((g, i) => {
        const prog = d.programmes.find((p) => p.id === g.programmeId);
        const lastLesson = d.lessons.filter((l) => l.groupId === g.id && l.status === 'done').pop();
        add('homework', { tutorId: g.tutorId, groupId: g.id, lessonId: lastLesson && lastLesson.id, studentIds: g.studentIds.slice(), title: (topics[prog.subject] || topics.Any)[i % 4] + ' practice', details: 'Complete questions 1 to 12 in the worksheet. Show your working for every question.', due: iso(at(2 + (i % 4), 17)), subs: i % 2 ? { [g.studentIds[0]]: { text: 'Done, I got stuck on question 9.', at: iso(at(-1, 19)), status: 'submitted' } } : {} });
      });
      // Invoices for last month
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1); const lmKey = lm.getFullYear() + '-' + pad(lm.getMonth() + 1);
      data = d; // L.invoiceDraft reads from data
      fams.forEach((f, i) => { const dr = L.invoiceDraft(f.id, lmKey); if (dr.lines.length) add('invoices', { number: 'TB-' + lmKey.replace('-', '') + '-' + pad(i + 1), ...dr, status: i % 4 === 1 ? 'overdue' : i % 3 === 0 ? 'due' : 'paid', due: lmKey + '-07', paidAt: i % 3 ? iso(at(-20, 12)) : null, method: i % 3 ? 'card' : null }); });

      // Shop products (example prices)
      [['GCSE Maths Higher past paper pack', 'pack', 'Maths', 'GCSE', 1200, 'Twelve full papers with mark schemes and a topic tracker.'],
        ['GCSE English Language revision guide', 'guide', 'English', 'GCSE', 900, 'Paper 1 and Paper 2 question by question, with model answers.'],
        ['A-level Chemistry flashcards (digital)', 'flashcards', 'Science', 'A-level', 700, '300 cards covering physical, inorganic and organic chemistry.'],
        ['KS2 SATs arithmetic practice book', 'pack', 'Maths', 'KS2', 600, 'Ten timed arithmetic papers with answers.'],
        ['GCSE Combined Science formula sheets', 'guide', 'Science', 'GCSE', 400, 'Every equation you need to learn, laid out for the wall.'],
        ['KS3 reading comprehension workbook', 'pack', 'English', 'KS3', 800, 'Twenty texts with retrieval, inference and language questions.']].forEach(([name, kind, subject, level, price, desc]) => add('products', { name, kind, subject, level, price, desc, digital: true, stock: null, example: true, active: true }));
      add('vouchers', { code: 'WELCOME10', value: 1000, used: false, note: 'Sample voucher' });

      // Enquiries
      [['trial', 'Sample enquiry: Mrs A', 'Year 9', 'Maths', 'new'], ['trial', 'Sample enquiry: Mr B', 'Year 12', 'Chemistry', 'contacted'], ['callback', 'Sample enquiry: Ms C', 'Year 4', 'English', 'new'], ['partner', 'Sample School Trust', '', 'Crash course', 'new'], ['mentoring', 'Sample enquiry: D', 'Year 13', 'Personal statement', 'booked'], ['tutorApp', 'Sample applicant', '', 'Physics', 'new']].forEach(([kind, name, year, subject, status], i) => add('enquiries', { kind, name, year, subject, status, email: 'enquiry' + i + '@example.com', phone: '07700 9002' + pad(i), message: 'Sample enquiry for the demo.', at: iso(at(-i - 1, 10 + i)), sample: true }));

      // Staff comms: channels + DMs
      const allStaffIds = staff.map((s) => s.id);
      const ch1 = add('threads', { kind: 'channel', name: 'General', members: allStaffIds, desc: 'Everyone at TutorBook' });
      const ch2 = add('threads', { kind: 'channel', name: 'Maths team', members: staff.filter((s) => s.subjects.includes('Maths')).map((s) => s.id), desc: 'Planning and resources' });
      const ch3 = add('threads', { kind: 'channel', name: 'Cover requests', members: allStaffIds, desc: 'Ask for and offer cover' });
      [[ch1, 0, -2, 'Morning all. Mock season starts in two weeks, so please get your GCSE groups onto timed questions.'], [ch1, 2, -2, 'Will do. I have a set of 6-mark questions ready if anyone wants them.'], [ch2, 2, -1, 'Uploaded a vectors worksheet to the GCSE Maths folder.'], [ch3, 4, -1, 'Can anyone cover my Monday Science group next week? I have a hospital appointment.'], [ch1, 1, 0, 'Reminder: timesheets for this month are due on Friday.']].forEach(([t, si, day, body], i) => add('messages', { threadId: t.id, fromUser: d.users.find((u) => u.staffId === staff[si].id).id, body, at: iso(at(day, 9 + i)) }));
      // Parent threads with tutors
      const pt = add('threads', { kind: 'parent', name: 'Amira (sample): GCSE Maths', members: [d.users.find((u) => u.familyId === fams[0].id && u.role === 'parent').id, d.users.find((u) => u.staffId === staff[2].id).id], familyId: fams[0].id, studentId: K('Amira').id });
      add('messages', { threadId: pt.id, fromUser: pt.members[1], body: 'Amira did really well on the trigonometry quiz this week. Next we will push on to 3D problems.', at: iso(at(-3, 19)) });
      add('messages', { threadId: pt.id, fromUser: pt.members[0], body: 'Thank you. She said the whiteboard examples helped a lot.', at: iso(at(-3, 20)) });

      // Tasks, shifts, clock, leave, docs, meetings
      [['Write Year 11 mock feedback sheets', 2, 3, 'todo'], ['Order new KS2 workbooks', 1, 5, 'doing'], ['Call back trial enquiries', 1, 1, 'todo'], ['Plan Christmas crash course', 0, 10, 'doing'], ['Upload Macbeth essay plans', 3, -1, 'done'], ['Renew DBS update service check', 3, 14, 'todo']].forEach(([title, si, due, status]) => add('tasks', { title, assignee: staff[si].id, createdBy: staff[0].id, due: isoDay(at(due, 9)), status, notes: '' }));
      for (let dd = -14; dd <= 13; dd++) {
        const day = at(dd, 9); const dow = day.getDay();
        staff.forEach((s, si) => {
          const works = s.role !== 'tutor' ? dow >= 1 && dow <= 5 : allGroups.some((g) => g.tutorId === s.id && g.day === dow);
          if (!works) return;
          const st = s.role !== 'tutor' ? '09:00' : (allGroups.filter((g) => g.tutorId === s.id && g.day === dow).map((g) => g.start).sort()[0]);
          const en = s.role !== 'tutor' ? '17:30' : (allGroups.filter((g) => g.tutorId === s.id && g.day === dow).map((g) => g.end).sort().pop());
          add('shifts', { staffId: s.id, date: isoDay(day), start: st, end: en, branchId: br.id, kind: s.role === 'tutor' ? 'teaching' : 'office' });
          if (dd < 0) { const [h1, m1] = st.split(':').map(Number), [h2, m2] = en.split(':').map(Number); const i1 = new Date(day); i1.setHours(h1, m1 - 5 + (si % 3) * 2, 0, 0); const o1 = new Date(day); o1.setHours(h2, m2 + 5, 0, 0); add('clock', { staffId: s.id, in: iso(i1), out: iso(o1), approved: dd < -7, note: '' }); }
        });
      }
      add('leave', { staffId: staff[2].id, type: 'annual', from: isoDay(at(18, 9)), to: isoDay(at(22, 9)), days: 3, status: 'pending', note: 'Family wedding' });
      add('leave', { staffId: staff[3].id, type: 'annual', from: isoDay(at(-30, 9)), to: isoDay(at(-28, 9)), days: 3, status: 'approved', note: '' });
      add('sickness', { staffId: staff[4].id, from: isoDay(at(-9, 9)), to: isoDay(at(-9, 9)), days: 1, reason: 'Cold', returnToWork: true });
      staff.forEach((s, i) => { add('docs', { staffId: s.id, kind: 'DBS certificate', name: 'Enhanced DBS', expiry: s.dbsExpiry }); add('docs', { staffId: s.id, kind: 'Training', name: 'Safeguarding level 2', expiry: isoDay(at(i === 4 ? 25 : 200 + i * 30, 9)) }); add('docs', { staffId: s.id, kind: 'Contract', name: 'Contract of employment', expiry: '' }); });
      add('meetings', { title: 'Weekly team catch-up', start: iso(at(1, 9, 30)), end: iso(at(1, 10)), attendees: allStaffIds, roomName: 'tb-staff-weekly', notes: '', createdBy: staff[0].id });
      add('meetings', { title: 'Maths department planning', start: iso(at(3, 15)), end: iso(at(3, 16)), attendees: ch2.members, roomName: 'tb-staff-maths', notes: '', createdBy: staff[1].id });

      // Question banks, decks, presets
      add('quizzes', { title: 'GCSE Maths: quick-fire algebra', subject: 'Maths', level: 'GCSE', questions: [
        { q: 'Solve 3x + 7 = 22', opts: ['x = 5', 'x = 7', 'x = 29/3', 'x = 15'], a: 0, explain: 'Take 7 from both sides to get 3x = 15, then divide by 3.' },
        { q: 'Expand (x + 4)(x − 2)', opts: ['x² + 2x − 8', 'x² − 8', 'x² + 6x − 8', 'x² + 2x + 8'], a: 0, explain: 'x² − 2x + 4x − 8 = x² + 2x − 8.' },
        { q: 'Factorise x² − 9', opts: ['(x − 3)²', '(x + 3)(x − 3)', 'x(x − 9)', '(x + 9)(x − 1)'], a: 1, explain: 'Difference of two squares.' },
        { q: 'Gradient of y = 4 − 2x', opts: ['4', '2', '−2', '−4'], a: 2, explain: 'In y = mx + c, m is the number in front of x.' },
        { q: 'Make t the subject: v = u + at', opts: ['t = (v − u)/a', 't = v − u − a', 't = a(v − u)', 't = (v + u)/a'], a: 0, explain: 'Subtract u, then divide by a.' }] });
      add('quizzes', { title: 'KS2 SATs arithmetic warm-up', subject: 'Maths', level: 'KS2', questions: [
        { q: '348 + 275', opts: ['623', '613', '523', '633'], a: 0 }, { q: '7 × 8', opts: ['54', '56', '64', '48'], a: 1 }, { q: '3/4 of 20', opts: ['5', '12', '15', '16'], a: 2 }, { q: '1000 − 457', opts: ['543', '653', '557', '443'], a: 0 }, { q: '0.6 × 10', opts: ['0.06', '6', '60', '0.6'], a: 1 }] });
      add('quizzes', { title: 'GCSE English: language techniques', subject: 'English', level: 'GCSE', questions: [
        { q: '"The wind howled" is an example of', opts: ['Simile', 'Personification', 'Alliteration', 'Hyperbole'], a: 1 }, { q: 'A word that sounds like its meaning', opts: ['Onomatopoeia', 'Metaphor', 'Sibilance', 'Juxtaposition'], a: 0 }, { q: '"As brave as a lion" is a', opts: ['Metaphor', 'Simile', 'Oxymoron', 'Pathetic fallacy'], a: 1 }, { q: 'Weather that reflects mood is called', opts: ['Foreshadowing', 'Pathetic fallacy', 'Imagery', 'Tone'], a: 1 }] });
      add('quizzes', { title: 'GCSE Chemistry: bonding', subject: 'Science', level: 'GCSE', questions: [
        { q: 'Sodium chloride has which bonding?', opts: ['Covalent', 'Ionic', 'Metallic', 'Hydrogen'], a: 1 }, { q: 'Electrons in the outer shell of carbon', opts: ['2', '4', '6', '8'], a: 1 }, { q: 'Why do metals conduct electricity?', opts: ['Free ions', 'Delocalised electrons', 'Strong covalent bonds', 'They are shiny'], a: 1 }, { q: 'Diamond is an example of', opts: ['Simple molecular', 'Giant covalent', 'Ionic lattice', 'Polymer'], a: 1 }] });
      add('decks', { title: 'Trigonometry essentials', subject: 'Maths', level: 'GCSE', cards: [{ f: 'SOH', b: 'sin θ = opposite ÷ hypotenuse' }, { f: 'CAH', b: 'cos θ = adjacent ÷ hypotenuse' }, { f: 'TOA', b: 'tan θ = opposite ÷ adjacent' }, { f: 'sin 30°', b: '1/2' }, { f: 'cos 60°', b: '1/2' }, { f: 'tan 45°', b: '1' }, { f: 'Sine rule', b: 'a/sin A = b/sin B = c/sin C' }, { f: 'Cosine rule', b: 'a² = b² + c² − 2bc cos A' }] });
      add('decks', { title: 'Macbeth key quotes', subject: 'English', level: 'GCSE', cards: [{ f: 'Fair is foul, and foul is fair', b: 'The witches, Act 1 Scene 1. Things are not as they seem.' }, { f: 'Stars, hide your fires', b: 'Macbeth, Act 1 Scene 4. Hiding his dark ambition.' }, { f: 'Look like the innocent flower, but be the serpent under it', b: 'Lady Macbeth, Act 1 Scene 5. Deception.' }, { f: 'Out, damned spot!', b: 'Lady Macbeth, Act 5 Scene 1. Guilt.' }] });
      add('decks', { title: 'Chemistry: moles', subject: 'Science', level: 'GCSE', cards: [{ f: 'Moles formula', b: 'moles = mass ÷ Mr' }, { f: 'Avogadro constant', b: '6.02 × 10²³ per mole' }, { f: 'Concentration', b: 'mol/dm³ = moles ÷ volume in dm³' }] });
      ['Maths', 'English', 'Science', 'Mentoring'].forEach((s) => add('presets', { scope: 'subject', key: s, tools: s === 'Maths' ? ['whiteboard', 'quiz', 'timed', 'confidence', 'spinner', 'flashcards', 'graph', 'timer'] : s === 'English' ? ['whiteboard', 'annotate', 'editor', 'quiz', 'confidence', 'flashcards', 'timer', 'poll'] : s === 'Science' ? ['whiteboard', 'annotate', 'quiz', 'timed', 'flashcards', 'confidence', 'timer'] : ['editor', 'poll', 'timer', 'files'] }));

      // Plans, resources, reviews, announcements
      add('plans', { tutorId: staff[2].id, groupId: groups[3].id, title: 'Vectors: column vectors to proof', date: isoDay(at(3, 9)), objectives: 'Add and subtract column vectors. Use vectors to prove points are collinear.', starter: 'Five quick column vector questions on the board.', main: 'Worked examples on the whiteboard, then a timed 5-mark proof question.', plenary: 'Confidence check and exit quiz.', resources: 'Vectors worksheet (Maths team channel)' });
      [['GCSE Maths formula checklist', 'Maths', 'GCSE'], ['KS2 times tables tracker', 'Maths', 'KS2'], ['GCSE English Paper 1 planning sheet', 'English', 'GCSE'], ['A-level Chemistry required practicals list', 'Science', 'A-level'], ['KS3 spelling list: Year 7 to 9', 'English', 'KS3'], ['Revision timetable template', 'Any', 'All']].forEach(([title, subject, level]) => add('resources', { title, subject, level, gated: true, url: '', note: 'File to upload in Admin' }));
      // Unified inbox and social: clearly marked samples so the screens can be tried. Nothing here is a real message or review.
      [['instagram', 'dm', 'Sample Instagram user', 'Hi, do you do GCSE Chemistry on Saturdays?', 0], ['facebook', 'comment', 'Sample Facebook user', 'Is the Year 6 SATs group still open?', 1], ['whatsapp', 'dm', 'Sample WhatsApp contact', 'Can I move Leo\'s lesson to Thursday this week?', 0], ['web', 'enquiry', 'Sample website visitor', 'Looking for A-level Maths help for my daughter.', 2], ['email', 'dm', 'Sample email sender', 'Please send me the invoice for October.', 3]].forEach(([platform, kind, from, text, d], i) => add('inbox', { platform, kind, from, text, at: iso(at(-d, 9 + i)), status: i > 3 ? 'done' : 'open', thread: [{ who: 'them', text, at: iso(at(-d, 9 + i)) }], sample: true }));
      add('social', { text: 'Mock exam season starts soon. Our Year 11 groups will sit one timed paper a week, marked within 48 hours. Ask about a trial lesson.', platforms: ['instagram', 'facebook'], at: iso(at(2, 18)), status: 'scheduled', image: 'assets/img/photos/exam-season-study.webp', sample: true });
      add('social', { text: 'Fractions on the whiteboard this Saturday. Small groups mean every student gets a turn.', platforms: ['instagram', 'tiktok', 'facebook'], at: iso(at(-3, 17)), status: 'draft-sample', image: 'assets/img/photos/tutor-whiteboard-fractions.webp', sample: true });
      add('announcements', { title: 'Christmas timetable', body: 'The centre closes from 19 December and reopens on 4 January. Online lessons can still run if you agree it with your tutor.', at: iso(at(-2, 10)), audience: 'all' });
      add('announcements', { title: 'Mock exam season', body: 'Year 11 and Year 13 students will get one timed paper a week in lessons from next week.', at: iso(at(-6, 10)), audience: 'all' });

      // Notifications for demo users
      d.users.forEach((u) => { if (u.role === 'parent' && u.familyId === fams[0].id) { add('notifications', { userId: u.id, text: 'Amira (sample) got 4 out of 5 in a live quiz', link: '#/portal', at: iso(at(-1, 19)), read: false }); } });
      return d;
    },
  };

  window.DB = DB; window.Logic = L; window.BADGES = BADGES; window.notifyUser = notifyUser;
})();

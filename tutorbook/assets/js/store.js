/* TutorBook data layer.
   - Demo mode: everything lives in localStorage and syncs between tabs with BroadcastChannel.
   - Live mode: the PHP API (api/index.php) is the source of truth; this keeps a scoped in-memory cache
     that is refreshed after every write and polled every 15 seconds.
   UI code reads synchronously from the cache (DB.all / DB.get) and writes through DB.put / DB.del / DB.call. */
(function () {
  'use strict';
  const { uid, isoDay, pad } = TB;
  const B = window.BRAND;
  const KEY = 'tb.db.v5', SKEY = 'tb.session.v3';
  const COLLS = ['users', 'families', 'students', 'staff', 'branches', 'programmes', 'groups', 'lessons', 'homework', 'progress', 'reports', 'invoices', 'products', 'orders', 'vouchers', 'enquiries', 'threads', 'messages', 'quizzes', 'decks', 'presets', 'tasks', 'shifts', 'clock', 'leave', 'sickness', 'docs', 'concerns', 'meetings', 'notifications', 'recordings', 'reviews', 'announcements', 'plans', 'resources', 'log', 'settings', 'inbox', 'social', 'reminders', 'applications', 'services', 'bookings'];
  let mode = 'demo', data = {}, session = null, bc = null, api = 'api/index.php', csrf = '';
  const listeners = new Set();
  const emit = (what) => listeners.forEach((f) => { try { f(what); } catch (e) { console.error(e); } });

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function persist() { if (mode === 'demo') { safeSet(KEY, JSON.stringify(data)); bc && bc.postMessage({ t: 'db' }); } }

  /* ---------------- Staff roles and privileges (mirrored in api/bootstrap.php) ----------------
     Each staff user has a role and, optionally, a list of privileges (users[].perms). With no list the role preset applies.
     The owner always has everything. */
  const PERM_KEYS = [
    ['forms', 'Forms inbox', 'Every form sent from the website and portal, and tutor applications'],
    ['enquiries', 'Messages inbox', 'Instagram, Facebook, WhatsApp and email messages'],
    ['families', 'Families and students', 'Family records, children and their details'],
    ['classes', 'Classes and timetable', 'Groups, lessons and rooms'],
    ['billing', 'Billing and income', 'Invoices, payments, refunds and income figures'],
    ['shop', 'Shop', 'Orders, products and vouchers'],
    ['bookings', 'Bookings', 'Consultations, assessments and booking times'],
    ['social', 'Social media', 'Write and schedule posts'],
    ['reviews', 'Reviews', 'Google and Trustpilot reviews and replies'],
    ['reports', 'Lesson reports and reminders', 'Reports to parents and reminder messages'],
    ['safeguarding', 'Safeguarding', 'Read and manage every concern'],
    ['gdpr', 'GDPR and consents', 'Data requests and consent records'],
    ['content', 'Website content', 'Notices, free resources, term and exam dates'],
    ['settings', 'Settings and keys', 'Payments, video, email and branches'],
    ['staff', 'Staff', 'Rota, timesheets, leave, staff files and DBS'],
  ];
  const ALL_PERMS = PERM_KEYS.map((p) => p[0]);
  const PERM_PRESETS = {
    owner: ALL_PERMS.slice(), admin: ALL_PERMS.slice(),
    manager: ALL_PERMS.filter((p) => p !== 'settings'),
    office: ['forms', 'enquiries', 'families', 'bookings', 'shop'],
    tutor: [],
  };
  const STAFF_ROLES = [['tutor', 'Tutor'], ['office', 'Office assistant'], ['manager', 'Manager'], ['owner', 'Owner']];
  const Perms = {
    KEYS: PERM_KEYS, ALL: ALL_PERMS, PRESETS: PERM_PRESETS, ROLES: STAFF_ROLES,
    isStaff: (u) => !!u && ['tutor', 'office', 'manager', 'owner', 'admin'].includes(u.role),
    list(u) { if (!Perms.isStaff(u)) return []; if (u.role === 'owner' || u.role === 'admin') return ALL_PERMS.slice(); return Array.isArray(u.perms) ? u.perms.filter((p) => ALL_PERMS.includes(p)) : (PERM_PRESETS[u.role] || []).slice(); },
    has(u, p) { return !!u && (u.role === 'owner' || u.role === 'admin' || Perms.list(u).includes(p)); },
    any(u) { return Perms.list(u).length > 0; },
  };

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
        if (!data || !data.users) { data = Seed.build(); data.shopV = 3; persist(); }
        else if (migrate(data)) persist();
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
    reset() { data = Seed.build(); data.shopV = 3; persist(); emit('*'); },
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

  /* Older demo data in this browser: add the office assistant so every role can be tried without a reset. */
  function migrate(d) {
    let changed = false;
    if (!(d.users || []).some((u) => u.role === 'office')) {
      const br = (d.branches || [])[0];
      const st = { id: uid('sta'), name: 'Sample Office Assistant', role: 'office', subjects: [], levels: [], colour: '#7B1FA2', bio: 'Office and front desk (sample profile).', email: 'office@tutorbook.example', phone: '07700 900016', rightToWork: true, contractHours: 25, hourlyRate: 1300, salary: 0, leaveAllowance: 20, startDate: '2025-09-01', branchId: br ? br.id : null, sample: true, createdAt: new Date().toISOString() };
      (d.staff = d.staff || []).push(st);
      d.users.push({ id: uid('use'), role: 'office', name: st.name, email: st.email, password: 'tutorbook', pin: '7777', staffId: st.id, createdAt: st.createdAt });
      (d.threads || []).filter((t) => t.kind === 'channel' && ['General', 'Cover requests'].includes(t.name)).forEach((t) => { if (!t.members.includes(st.id)) t.members.push(st.id); });
      changed = true;
    }
    if (!d.applications) { d.applications = []; changed = true; }
    if ((d.shopV || 0) < 2) {
      // Browsers that saved demo data before the shop existed (or with the old "coming soon" items) get the current catalogue.
      const keep = data, fresh = Seed.build(); data = keep; // build() points `data` at the new set while it runs
      ['products', 'services'].forEach((c) => {
        const have = d[c] = d[c] || [];
        (fresh[c] || []).forEach((row) => { const i = have.findIndex((x) => x.id === row.id); if (i < 0) have.push(row); else if (c === 'products' && (have[i].stock === 0 || /coming soon/i.test(have[i].badge || ''))) have[i] = row; });
      });
      if (!(d.vouchers || []).length) d.vouchers = fresh.vouchers || [];
      d.shopV = 2; changed = true;
    }
    if ((d.shopV || 0) < 3) {
      // New product pictures (17 Dec): swap our own old pictures for the new ones, keep any the owner uploaded.
      const keep = data, fresh = Seed.build(); data = keep;
      (fresh.products || []).forEach((row) => { const h = (d.products || []).find((x) => x.id === row.id); if (h && h.img !== row.img && /^assets\//.test(h.img || '')) h.img = row.img; });
      d.shopV = 3; changed = true;
    }
    return changed;
  }
  const FORM_KEEP = 4000;
  const clean = (d) => { const o = {}; Object.entries(d || {}).forEach(([k, v]) => { if (!/^[a-zA-Z][a-zA-Z0-9]{0,30}$/.test(k) || ['id', 'status', 'readBy', 'notes', 'assignee', 'history', 'replies', 'stage', 'createdAt', 'updatedAt', 'website'].includes(k)) return; if (typeof v === 'string') o[k] = v.trim().slice(0, FORM_KEEP); else if (typeof v === 'number' || typeof v === 'boolean') o[k] = v; else if (Array.isArray(v)) o[k] = v.filter((x) => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 80)); }); return o; };
  const KIND_WORDS = { trial: 'free trial request', callback: 'callback request', partner: 'school enquiry', mentoring: 'mentoring enquiry', contact: 'contact form', message: 'message', newsletter: 'newsletter sign-up', notify: 'notify me request', resource: 'free resource request', levelcheck: 'level check result', referral: 'referral', 'gdpr-erasure': 'data deletion request', 'gdpr-access': 'data copy request', chat: 'live chat' };

  /* ---------------- Demo-mode actions (the API implements the same names) ---------------- */
  const DemoActions = {
    async enquiry(d) {
      if (d && d.website) return { ok: true };
      const e = { id: uid('enq'), ...clean(d), kind: String((d && d.kind) || 'contact'), at: new Date().toISOString(), status: 'new', readBy: {} };
      const me = DB.me(); if (me && !e.userId) { e.userId = me.id; if (me.familyId && !e.familyId) e.familyId = me.familyId; }
      (data.enquiries = data.enquiries || []).push(e);
      notifyPerm('forms', `New ${KIND_WORDS[e.kind] || e.kind} from ${e.name || e.email || 'a visitor'}`, '#/admin/forms?id=' + e.id);
      return { ok: true, id: e.id };
    },
    /* Tutor application from #/careers. The CV arrives as { name, size, type, url } (a data URL in demo mode). */
    async apply(d) {
      if (d && d.website) return { ok: true };
      const cv = d.cv && d.cv.url ? { name: String(d.cv.name || 'cv').slice(0, 120), size: +d.cv.size || 0, type: String(d.cv.type || ''), url: d.cv.url } : null;
      const a = { id: uid('app'), ...clean(d), kind: 'application', cv, at: new Date().toISOString(), status: 'new', stage: 'new', readBy: {}, notes: [] };
      (data.applications = data.applications || []).push(a);
      notifyPerm('forms', `New tutor application from ${a.name || a.email}`, '#/admin/forms?id=' + a.id);
      return { ok: true, id: a.id };
    },
    /* Reply to a form by email. Live mode sends it with send_mail; demo mode only records it. */
    async formReply({ coll, id, text, subject }) {
      const u = DB.me(); if (!Perms.has(u, 'forms')) throw new Error('Ask the owner for access to the forms inbox.');
      const c = coll === 'applications' ? 'applications' : 'enquiries';
      const r = (data[c] || []).find((x) => x.id === id); if (!r) throw new Error('Not found.');
      if (!r.email) throw new Error('This form has no email address. Call them instead.');
      if (!String(text || '').trim()) throw new Error('Write a reply first.');
      r.replies = (r.replies || []).concat({ at: nowIso(), by: u.id, byName: u.name, subject: subject || 'Your message to TutorBook', text: String(text).trim(), demo: true });
      if (r.status === 'new') r.status = 'in_progress';
      return { ok: true, demo: true };
    },
    async formFile({ id }) { const a = (data.applications || []).find((x) => x.id === id); if (!a || !a.cv) throw new Error('No CV on this application.'); return { url: a.cv.url, name: a.cv.name }; },
    /* Owner only: set a staff member's role and privileges. */
    async setPerms({ userId, role, perms }) {
      const u = DB.me(); if (!u || u.role !== 'owner') throw new Error('Only the owner can change privileges.');
      const t = (data.users || []).find((x) => x.id === userId); if (!t || !Perms.isStaff(t)) throw new Error('Staff member not found.');
      if (t.id === u.id && role && role !== 'owner') throw new Error('You cannot remove your own owner role.');
      if (role && STAFF_ROLES.some(([k]) => k === role)) { t.role = role; const st = (data.staff || []).find((x) => x.id === t.staffId); if (st) st.role = role; }
      if (perms === null) delete t.perms; else if (Array.isArray(perms)) t.perms = perms.filter((p) => ALL_PERMS.includes(p));
      return { ok: true };
    },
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
    /* Older resources-page basket: now goes through the new shop checkout so orders look the same everywhere. */
    async checkoutOrder({ items, email, voucher }) {
      const r = await ShopActions.shopCheckout({ items, email, name: email, voucher, delivery: 'collect' });
      if (!r.paid) markPaid(r.order, 'demo_card');
      return { ok: true, order: r.order };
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
  /* ---------------- Shop, checkout and paid booking (mirrored in api/shop.php) ----------------
     Pure helpers are exported as window.TBShopLogic so the public shop pages and the app screens work out
     prices, fees, slots and queues the same way. All money is integer pence. */
  const SHOP_CATS = [['guides', 'TutorBook guides'], ['books', 'Revision books'], ['calculators', 'Calculators'], ['equipment', 'Maths equipment'], ['kit', 'TutorBook kit'], ['personalised', 'Personalised'], ['bundles', 'Bundles'], ['online', 'Online services'], ['downloads', 'Downloads'], ['vouchers', 'Gift vouchers']].map(([id, label]) => ({ id, label }));
  /* Stripe UK fees, December 2026. Used for admin estimates only: Stripe's own report is the real figure. */
  const FEES = {
    card: { label: 'Card', pct: 1.5, fixed: 20 },
    apple_pay: { label: 'Apple Pay', pct: 1.5, fixed: 20 },
    google_pay: { label: 'Google Pay', pct: 1.5, fixed: 20 },
    link: { label: 'Link', pct: 1.5, fixed: 20 },
    card_premium: { label: 'Premium or Amex card', pct: 2.8, fixed: 20 },
    bacs_debit: { label: 'Bacs Direct Debit', pct: 1, fixed: 0, min: 20, cap: 400 },
    pay_by_bank: { label: 'Pay by bank', pct: 0.5, fixed: 20, cap: 500 },
    paypal: { label: 'PayPal', pct: 3.1, fixed: 40, note: '0.2% + 10p Stripe, plus 2.9% + 30p PayPal' },
    klarna: { label: 'Klarna, Pay in 3', pct: 4.99, fixed: 35 },
    clearpay: { label: 'Clearpay, 4 payments', pct: 6, fixed: 30 },
    none: { label: 'Nothing to pay', pct: 0, fixed: 0 },
  };
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const BOOKING_DEFAULTS = { slotMins: 30, minNoticeHours: 24, maxDaysAhead: 28, cancelHours: 24, holdMins: 20, week: { Mon: [['16:00', '19:30']], Tue: [['16:00', '19:30']], Wed: [['16:00', '19:30']], Thu: [['16:00', '19:30']], Fri: [['16:00', '18:00']], Sat: [['10:00', '14:00']], Sun: [] }, blocked: [], reminders: { h48: false, h24: true, h2: true, email: true, sms: false, whatsapp: true }, policy: 'Free to move up to 24 hours before. If you join, the fee comes off your first month.' };
  const SHOP_DEFAULTS = { delivery: { collect: 0, post: 295, freeOver: 4000 }, routing: { stock: 'office', made: 'office', email: 'auto', tutor: 'tutor' }, defaultAssignee: { office: null, tutor: null }, publishableKey: '' };
  const QUEUES = [['office', 'Office pick'], ['post', 'Post'], ['made', 'Made to order'], ['tutor', 'Tutor marking'], ['bookings', 'Bookings'], ['auto', 'Auto']];
  const LINE_STATUS = [['new', 'New'], ['in_progress', 'In progress'], ['ready', 'Ready to collect'], ['posted', 'Posted'], ['done', 'Done'], ['cancelled', 'Cancelled']];
  const PAY_STATUS = { awaiting: 'Awaiting payment', processing: 'Payment processing', paid: 'Paid', failed: 'Not paid', refunded: 'Refunded', part_refunded: 'Part refunded' };
  const BOOKING_STATUS = { held: 'Held, not paid yet', confirmed: 'Confirmed', attended: 'Attended', no_show: 'No show', cancelled: 'Cancelled' };
  const ShopLogic = {
    CATS: SHOP_CATS, FEES, QUEUES, LINE_STATUS, PAY_STATUS, BOOKING_STATUS, DOW,
    catLabel(id) { const c = SHOP_CATS.find((x) => x.id === id); return c ? c.label : id; },
    bookingSettings(s) { const b = (s || DB.settings()).booking || {}; return Object.assign({}, BOOKING_DEFAULTS, b, { week: Object.assign({}, BOOKING_DEFAULTS.week, b.week || {}), reminders: Object.assign({}, BOOKING_DEFAULTS.reminders, b.reminders || {}) }); },
    shopSettings(s) { const x = (s || DB.settings()).shop || {}; return Object.assign({}, SHOP_DEFAULTS, x, { delivery: Object.assign({}, SHOP_DEFAULTS.delivery, x.delivery || {}), defaultAssignee: Object.assign({}, SHOP_DEFAULTS.defaultAssignee, x.defaultAssignee || {}) }); },
    /* Estimated Stripe fee in pence for a payment of `amount` pence by `method`. */
    fee(method, amount) {
      const f = FEES[String(method || 'card').replace(/^demo_/, '')] || FEES.card;
      if (!amount || amount <= 0) return 0;
      let v = Math.round(amount * f.pct / 100 + f.fixed);
      if (f.min) v = Math.max(v, f.min);
      if (f.cap) v = Math.min(v, f.cap);
      return v;
    },
    methodLabel(m) { if (!m) return ''; const k = String(m).replace(/^demo_/, ''); return (FEES[k] ? FEES[k].label : k.replace(/_/g, ' ')) + (String(m).startsWith('demo_') ? ' (demo)' : ''); },
    /* Unit price for a product with chosen options. Gift vouchers take the chosen value. */
    unitPrice(p, opts = {}) {
      if (p && p.kind === 'voucher') { const o = (p.options || []).find((x) => x.key === 'value'); const v = parseInt(opts.value, 10); if (o && (o.values || []).some((x) => parseInt(x[0], 10) === v)) return v; return p.price; }
      return p ? p.price : 0;
    },
    /* A booking holds its slot while confirmed or attended, or while held and the hold has not run out. */
    taking(b, now = Date.now()) { return b.status === 'confirmed' || b.status === 'attended' || (b.status === 'held' && new Date(b.holdUntil).getTime() > now); },
    /* Day-by-day slots for a service: [{ date, slots: [{ start, ok }] }]. */
    slots(service, from, days = 7, o = {}) {
      const st = ShopLogic.bookingSettings(o.settings); const now = o.now || Date.now();
      const all = o.bookings || DB.all('bookings');
      const mins = (service && service.mins) || st.slotMins; const step = Math.max(5, st.slotMins || 30);
      const taken = all.filter((b) => b.id !== o.exceptId && ShopLogic.taking(b, now)).map((b) => [new Date(b.start).getTime(), new Date(b.end).getTime()]);
      const blocked = new Set([...(st.blocked || []), ...((o.settings || DB.settings()).bankHolidays || [])]);
      const earliest = now + st.minNoticeHours * 3600000, latest = now + st.maxDaysAhead * 86400000;
      const [y, m, d] = String(from || isoDay(new Date())).split('-').map(Number);
      const out = [];
      for (let i = 0; i < Math.min(days, 62); i++) {
        const day = new Date(y, m - 1, d + i); const key = isoDay(day); const slots = [];
        if (!blocked.has(key)) (st.week[DOW[day.getDay()]] || []).forEach(([a, b]) => {
          const [ah, am] = a.split(':').map(Number), [bh, bm] = b.split(':').map(Number);
          const end = new Date(y, m - 1, d + i, bh, bm).getTime();
          for (let t = new Date(y, m - 1, d + i, ah, am).getTime(); t + mins * 60000 <= end; t += step * 60000) {
            const e = t + mins * 60000;
            slots.push({ start: new Date(t).toISOString(), ok: t >= earliest && t <= latest && !taken.some(([s2, e2]) => t < e2 && e > s2) });
          }
        });
        out.push({ date: key, slots });
      }
      return out;
    },
    slotOk(service, start, o = {}) { const day = isoDay(new Date(start)); const t = new Date(start).getTime(); return ShopLogic.slots(service, day, 1, o)[0].slots.some((s) => new Date(s.start).getTime() === t && s.ok); },
    /* Which queue a paid line goes to, who picks it up and its first status. */
    route(line, order, o = {}) {
      const sh = ShopLogic.shopSettings(o.settings);
      if (line.bookingId || line.kind === 'booking') { const b = (o.bookings || DB.all('bookings')).find((x) => x.id === line.bookingId); return { queue: 'bookings', assignee: b ? b.staffId || null : null, status: 'new' }; }
      if (line.fulfil === 'email' || line.kind === 'voucher') return { queue: 'auto', assignee: null, status: 'done' };
      if (line.fulfil === 'tutor') {
        const subj = (line.opts || {}).subject;
        const t = subj ? (o.staff || DB.all('staff')).find((s) => s.role === 'tutor' && (s.subjects || []).includes(subj)) : null;
        return { queue: 'tutor', assignee: t ? t.id : sh.defaultAssignee.tutor || null, status: 'new' };
      }
      if (line.fulfil === 'made') return { queue: 'made', assignee: sh.defaultAssignee.office || null, status: 'new' };
      return { queue: order && order.delivery === 'post' ? 'post' : 'office', assignee: sh.defaultAssignee.office || null, status: 'new' };
    },
    /* Price a basket from the catalogue. items = [{ id, qty, opts }]. Never trusts prices from the browser. */
    quote(items, delivery, voucherCode, o = {}) {
      const products = o.products || DB.all('products'); const vouchers = o.vouchers || DB.all('vouchers');
      const sh = ShopLogic.shopSettings(o.settings);
      const lines = [], errors = [];
      (Array.isArray(items) ? items : []).forEach((it) => {
        const p = products.find((x) => x.id === (it && it.id));
        if (!p || p.active === false) { errors.push('One item is no longer for sale, so it was taken out.'); return; }
        const qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
        const opts = {}; let bad = false;
        (p.options || []).forEach((op) => {
          let v = it.opts && it.opts[op.key] != null ? String(it.opts[op.key]).trim() : '';
          if (op.type === 'text' && op.max) v = v.slice(0, op.max);
          if (v && op.values && op.type !== 'text' && !op.values.some((x) => String(x[0]) === v)) v = '';
          if (!v && op.req) { errors.push(`Choose ${op.label.toLowerCase()} for ${p.name}.`); bad = true; }
          if (v) opts[op.key] = v;
        });
        if (bad) return;
        if (p.stock === 0 || p.badge === 'Coming soon') { errors.push(`${p.name} is not ready yet.`); return; }
        if (typeof p.stock === 'number' && p.stock < qty) { errors.push(`Only ${p.stock} left of ${p.name}.`); return; }
        lines.push({ id: p.id, name: p.name, qty, price: ShopLogic.unitPrice(p, opts), opts, kind: p.kind || 'physical', fulfil: p.fulfil || (p.digital ? 'email' : 'stock'), img: p.img || '' });
      });
      const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
      const physical = lines.some((l) => l.kind === 'physical');
      const del = !physical ? 'none' : delivery === 'post' ? 'post' : 'collect';
      const goods = lines.filter((l) => l.kind === 'physical').reduce((a, l) => a + l.price * l.qty, 0);
      const shipping = del === 'post' ? (sh.delivery.freeOver && goods >= sh.delivery.freeOver ? 0 : sh.delivery.post) : 0;
      let discount = 0, voucherId = null;
      if (voucherCode) {
        const v = vouchers.find((x) => String(x.code).toUpperCase() === String(voucherCode).trim().toUpperCase() && !x.used && !x.pending);
        if (!v) errors.push('That voucher code is not valid.'); else { discount = Math.min(v.value, subtotal + shipping); voucherId = v.id; }
      }
      return { lines, subtotal, delivery: del, shipping, discount, voucherId, total: subtotal + shipping - discount, errors };
    },
    serviceLine(svc, booking) { return { id: svc.id, name: svc.name, qty: 1, price: svc.price, opts: {}, kind: 'booking', fulfil: 'booking', bookingId: booking.id, queue: 'bookings', assignee: booking.staffId || null, status: 'new' }; },
    canCancel(b, isMgr, now = Date.now()) { if (isMgr) return true; const st = ShopLogic.bookingSettings(); return ['held', 'confirmed'].includes(b.status) && new Date(b.start).getTime() - now >= st.cancelHours * 3600000; },
    /* What happens next, in words, for a line on the confirmation page and in the portal. */
    nextStep(line, order) {
      if (line.status === 'cancelled') return 'Cancelled.';
      if (line.queue === 'bookings' || line.bookingId) return 'Booked. You will get a reminder the day before.';
      if (line.kind === 'voucher') return 'The voucher code is emailed to you.';
      if (line.fulfil === 'email') return 'Emailed to you straight away.';
      if (line.fulfil === 'tutor') return line.status === 'done' ? 'Marked. Feedback sent.' : 'Upload the script after paying. A tutor marks it within 5 working days.';
      if (line.status === 'posted') return 'On its way' + (line.tracking ? ': tracking ' + line.tracking : '.');
      if (line.status === 'ready') return 'Ready to collect from the centre.';
      if (line.fulfil === 'made') return 'Made to order. We tell you when it is ready.';
      return order && order.delivery === 'post' ? 'We post it within 2 working days.' : 'We tell you when it is ready to collect.';
    },
  };

  /* Demo-mode versions of the shop actions. The PHP API in api/shop.php does the same on the server. */
  const nowIso = () => new Date().toISOString();
  const who = () => { const u = DB.me(); return u ? u.name : 'Website'; };
  const hist = (o, text) => { (o.history = o.history || []).push({ at: nowIso(), by: who(), text }); };
  const newNumber = (prefix, coll, chars) => { let n; do { n = prefix + (chars ? Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('') : String(10000 + Math.floor(Math.random() * 90000))); } while ((data[coll] || []).some((x) => x.number === n)); return n; };
  const userOfStaff = (sid) => (data.users || []).find((x) => x.staffId === sid);
  const isMgr = (u, p) => !!u && (p ? Perms.has(u, p) : ['manager', 'owner', 'admin'].includes(u.role));
  const isStf = (u) => Perms.isStaff(u);
  const familyFor = (u, email) => { if (u && u.familyId && u.role === 'parent') return u.familyId; const f = email && (data.families || []).find((x) => String(x.email || '').toLowerCase() === String(email).toLowerCase()); return f ? f.id : null; };
  const tellCustomer = (o, text, link = '#/portal/orders') => { if (o.familyId) notifyFamily(o.familyId, text, link); else if (o.userId) notify(o.userId, text, link); };
  function trimOrder(o) {
    if (!o) return null;
    const bk = o.lines.map((l) => l.bookingId && (data.bookings || []).find((b) => b.id === l.bookingId)).find(Boolean);
    const svc = bk && (data.services || []).find((s) => s.id === bk.serviceId);
    return { id: o.id, number: o.number, email: o.email, name: o.name, lines: o.lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty, price: l.price, opts: l.opts, kind: l.kind, fulfil: l.fulfil, queue: l.queue, status: l.status, tracking: l.tracking || null, bookingId: l.bookingId || null })), subtotal: o.subtotal, shipping: o.shipping, discount: o.discount, total: o.total, payStatus: o.payStatus, method: o.method || null, delivery: o.delivery, at: o.at,
      booking: bk ? { id: bk.id, number: bk.number, start: bk.start, end: bk.end, mode: bk.mode, status: bk.status, service: svc ? svc.name : '', staff: bk.staffId ? L.staffName(bk.staffId) : null } : null };
  }
  function markPaid(o, method) {
    if (o.payStatus === 'paid') return o;
    o.payStatus = 'paid'; o.method = method || o.method || 'card'; o.feeEst = ShopLogic.fee(o.method, o.total); o.paidAt = nowIso();
    const codes = [];
    o.lines.forEach((l) => {
      if (l.status === 'cancelled') return;
      Object.assign(l, ShopLogic.route(l, o));
      const p = (data.products || []).find((x) => x.id === l.id);
      if (p && typeof p.stock === 'number' && l.kind !== 'booking') p.stock = Math.max(0, p.stock - l.qty);
      if (l.kind === 'voucher') { l.voucherCodes = []; for (let i = 0; i < l.qty; i++) { const code = 'TB' + Math.random().toString(36).slice(2, 8).toUpperCase(); data.vouchers.push({ id: uid('vou'), code, value: l.price, email: o.email, from: o.name, orderId: o.id, used: false, createdAt: nowIso() }); l.voucherCodes.push(code); codes.push(code); } }
      if (l.bookingId) { const b = (data.bookings || []).find((x) => x.id === l.bookingId); if (b) { b.status = 'confirmed'; b.paid = true; delete b.holdUntil; hist(b, 'Paid and confirmed'); if (b.staffId) { const su = userOfStaff(b.staffId); su && notify(su.id, `New booking: ${l.name}, ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)}`, '#/staff/jobs'); } } }
      if (l.queue === 'tutor' && l.assignee) { const su = userOfStaff(l.assignee); su && notify(su.id, `New marking job: ${l.name} (${o.number})`, '#/staff/jobs'); }
    });
    if (o.voucherId) { const v = data.vouchers.find((x) => x.id === o.voucherId); if (v) v.used = true; }
    hist(o, `Paid ${TB.money(o.total)} by ${ShopLogic.methodLabel(o.method)}` + (codes.length ? `. Voucher code${codes.length > 1 ? 's' : ''} ${codes.join(', ')} emailed` : ''));
    notifyRole('admin', `Order ${o.number} paid: ${TB.money(o.total)}`, '#/admin/orders?o=' + o.id);
    tellCustomer(o, `Order ${o.number} confirmed. Thank you.`);
    return o;
  }
  function releaseHolds(now = Date.now()) {
    let n = 0;
    (data.bookings || []).forEach((b) => {
      if (b.status !== 'held' || new Date(b.holdUntil).getTime() > now) return;
      b.status = 'cancelled'; hist(b, 'Hold expired'); n++;
      const o = (data.orders || []).find((x) => x.id === b.orderId);
      if (o && o.payStatus === 'awaiting') { o.payStatus = 'failed'; o.lines.forEach((l) => { if (l.bookingId === b.id) l.status = 'cancelled'; }); hist(o, 'Hold expired'); }
    });
    return n;
  }
  function pickStaff(svc, start, end, exceptId) {
    const busy = (sid) => (data.bookings || []).some((b) => b.id !== exceptId && b.staffId === sid && ShopLogic.taking(b) && new Date(b.start) < end && new Date(b.end) > start)
      || (data.lessons || []).some((l) => l.tutorId === sid && l.status !== 'cancelled' && new Date(l.start) < end && new Date(l.end) > start);
    return (svc.staffIds || []).find((sid) => !busy(sid)) || (svc.staffIds || [])[0] || null;
  }
  function makeOrder({ lines, quote, delivery, address, name, email, phone }) {
    const u = DB.me();
    const o = { id: uid('ord'), number: newNumber('TB-', 'orders'), email: String(email || '').trim(), name: String(name || '').trim(), phone: String(phone || '').trim(), familyId: familyFor(u, email), userId: u ? u.id : null,
      lines, subtotal: quote.subtotal, delivery, shipping: quote.shipping, discount: quote.discount, voucherId: quote.voucherId || null, total: quote.total, address: delivery === 'post' ? address : null,
      payStatus: 'awaiting', history: [], at: nowIso(), createdAt: nowIso() };
    hist(o, 'Order started');
    data.orders.push(o);
    return o;
  }
  const needEmail = (e) => { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '').trim())) throw new Error('Check the email address.'); };
  const ShopActions = {
    async shopQuote({ items, delivery, voucher }) { return ShopLogic.quote(items, delivery, voucher); },
    async shopCheckout({ items, delivery, address, name, email, phone, voucher, bookingId }) {
      needEmail(email); if (!String(name || '').trim()) throw new Error('Add your name.');
      const q = ShopLogic.quote(items, delivery, voucher);
      if (q.errors.length) throw new Error(q.errors[0]);
      const lines = q.lines.map((l) => ({ ...l, queue: null, assignee: null, status: 'new' }));
      let bk = null;
      if (bookingId) {
        bk = (data.bookings || []).find((b) => b.id === bookingId && b.status === 'held');
        if (!bk) throw new Error('That booking has run out. Please pick the time again.');
        const svc = data.services.find((s) => s.id === bk.serviceId); lines.push(ShopLogic.serviceLine(svc, bk));
        q.subtotal += svc.price; q.total += svc.price;
      }
      if (!lines.length) throw new Error('Your basket is empty.');
      if (q.delivery === 'post' && (!address || !address.line1 || !address.postcode)) throw new Error('Add the address to post it to.');
      const o = makeOrder({ lines, quote: q, delivery: q.delivery, address, name, email, phone });
      if (bk) { const old = data.orders.find((x) => x.id === bk.orderId && x.payStatus === 'awaiting'); if (old) { old.payStatus = 'failed'; old.lines.forEach((l) => (l.status = 'cancelled')); hist(old, 'Moved to order ' + o.number); } bk.orderId = o.id; }
      if (o.total <= 0) { markPaid(o, 'none'); return { order: o, paid: true }; }
      return { order: o, demo: true };
    },
    async demoPay({ orderId, method }) {
      const o = (data.orders || []).find((x) => x.id === orderId); if (!o) throw new Error('Order not found.');
      if (o.payStatus === 'paid') return { order: o };
      const held = o.lines.map((l) => l.bookingId && data.bookings.find((b) => b.id === l.bookingId)).filter(Boolean);
      for (const b of held) {
        if (b.status === 'cancelled') { const svc = data.services.find((s) => s.id === b.serviceId); if (!ShopLogic.slotOk(svc, b.start, { exceptId: b.id })) throw new Error('Sorry, that time has gone. Please pick another.'); b.status = 'held'; }
      }
      return { order: markPaid(o, method || 'demo_card') };
    },
    async orderStatus({ orderId }) { const o = (data.orders || []).find((x) => x.id === orderId); if (!o) throw new Error('Order not found.'); return { order: trimOrder(o) }; },
    async bookingSlots({ serviceId, from, days = 7 }) { const svc = (data.services || []).find((s) => s.id === serviceId); if (!svc) throw new Error('Service not found.'); releaseHolds(); return { days: ShopLogic.slots(svc, from, days) }; },
    async bookingHold({ serviceId, start, mode, name, email, phone, child, year, subject, notes }) {
      needEmail(email); if (!String(name || '').trim()) throw new Error('Add your name.');
      releaseHolds();
      const svc = (data.services || []).find((s) => s.id === serviceId && s.active !== false); if (!svc) throw new Error('That service is not available.');
      if (!ShopLogic.slotOk(svc, start)) throw new Error('Sorry, that time has just gone. Please pick another.');
      const st = ShopLogic.bookingSettings(); const u = DB.me();
      const s0 = new Date(start), e0 = new Date(s0.getTime() + svc.mins * 60000);
      const m = svc.mode === 'either' ? (mode === 'online' ? 'online' : 'centre') : svc.mode;
      const b = { id: uid('bkg'), number: newNumber('B-', 'bookings', true), serviceId, start: s0.toISOString(), end: e0.toISOString(), mode: m, staffId: pickStaff(svc, s0, e0), familyId: familyFor(u, email), userId: u ? u.id : null, name, email, phone: phone || '', child: child || '', year: year || '', subject: subject || '', notes: notes || '', status: 'held', paid: false, holdUntil: new Date(Date.now() + st.holdMins * 60000).toISOString(), reminders: {}, history: [], createdAt: nowIso() };
      hist(b, 'Time held while paying');
      (data.bookings = data.bookings || []).push(b);
      const o = makeOrder({ lines: [ShopLogic.serviceLine(svc, b)], quote: { subtotal: svc.price, shipping: 0, discount: 0, total: svc.price }, delivery: 'none', name, email, phone });
      b.orderId = o.id;
      notifyRole('admin', `New booking held: ${svc.name}, ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)}`, '#/admin/bookings');
      if (o.total <= 0) { markPaid(o, 'none'); return { booking: b, order: o, paid: true }; }
      return { booking: b, order: o, demo: true };
    },
    async bookingChange({ id, action, start, credit = true }) {
      const u = DB.me(); if (!u) throw new Error('Please sign in.');
      const b = (data.bookings || []).find((x) => x.id === id); if (!b) throw new Error('Booking not found.');
      const mgr = isMgr(u, 'bookings'); const mine = (b.familyId && b.familyId === u.familyId) || b.userId === u.id;
      if (!mgr && !mine) throw new Error('That booking is not yours.');
      if (!ShopLogic.canCancel(b, mgr)) throw new Error(`Bookings can only be changed online up to ${ShopLogic.bookingSettings().cancelHours} hours before. Please call or message the centre.`);
      const svc = data.services.find((s) => s.id === b.serviceId) || { name: 'Booking', mins: 30, price: 0 };
      const o = data.orders.find((x) => x.id === b.orderId);
      if (action === 'cancel') {
        const was = b.status; b.status = 'cancelled'; hist(b, 'Cancelled');
        if (o) {
          o.lines.forEach((l) => { if (l.bookingId === b.id) l.status = 'cancelled'; });
          if (o.payStatus === 'paid') {
            const line = o.lines.find((l) => l.bookingId === b.id); const amt = line ? line.price : svc.price;
            const fam = b.familyId && data.families.find((f) => f.id === b.familyId);
            if (fam && credit && amt > 0) { fam.credit = (fam.credit || 0) + amt; hist(o, `Booking ${b.number} cancelled. ${TB.money(amt)} added to the family account as credit.`); }
            else hist(o, `Booking ${b.number} cancelled.` + (amt > 0 ? ' Refund or credit to be sorted by the office.' : ''));
          } else if (o.payStatus === 'awaiting') { o.payStatus = 'failed'; hist(o, 'Booking cancelled before payment'); }
        }
        if (was !== 'held') notifyRole('admin', `Booking ${b.number} cancelled: ${svc.name}, ${TB.fmtDate(b.start)}`, '#/admin/bookings');
        if (b.staffId) { const su = userOfStaff(b.staffId); su && notify(su.id, `Booking cancelled: ${svc.name}, ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)}`, '#/staff/jobs'); }
        if (!mine) tellCustomer(b, `Your ${svc.name} on ${TB.fmtDate(b.start)} has been cancelled.`);
      } else if (action === 'reschedule') {
        if (!start) throw new Error('Pick a new time.');
        if (!ShopLogic.slotOk(svc, start, { exceptId: b.id })) throw new Error('Sorry, that time is not free. Please pick another.');
        const s0 = new Date(start), e0 = new Date(s0.getTime() + svc.mins * 60000);
        hist(b, `Moved from ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)} to ${TB.fmtDate(s0)} ${TB.fmtTime(s0)}`);
        b.start = s0.toISOString(); b.end = e0.toISOString(); b.reminders = {};
        if (b.staffId && (data.bookings || []).some((x) => x.id !== b.id && x.staffId === b.staffId && ShopLogic.taking(x) && new Date(x.start) < e0 && new Date(x.end) > s0)) b.staffId = pickStaff(svc, s0, e0, b.id);
        notifyRole('admin', `Booking ${b.number} moved to ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)}`, '#/admin/bookings');
        if (b.staffId) { const su = userOfStaff(b.staffId); su && notify(su.id, `Booking moved: ${svc.name}, now ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)}`, '#/staff/jobs'); }
        if (!mine) tellCustomer(b, `Your ${svc.name} has moved to ${TB.fmtDate(b.start)} at ${TB.fmtTime(b.start)}.`);
      } else throw new Error('Unknown change.');
      return { booking: b };
    },
    async orderUpdate({ id, line, status, assignee, tracking, note }) {
      const u = DB.me(); if (!isStf(u)) throw new Error('Staff only.');
      const o = (data.orders || []).find((x) => x.id === id); if (!o) throw new Error('Order not found.');
      const l = line != null && line !== '' ? o.lines[+line] : null;
      if (line != null && line !== '' && !l) throw new Error('Line not found.');
      if (!isMgr(u, 'shop') && (!l || !(l.queue === 'tutor' || l.assignee === u.staffId))) throw new Error('Only managers can change that.');
      if (!isMgr(u, 'shop') && assignee !== undefined && assignee !== u.staffId) throw new Error('You can only take jobs for yourself.');
      if (l) {
        if (status && status !== l.status) { if (!LINE_STATUS.some(([k]) => k === status)) throw new Error('Unknown status.'); l.status = status; hist(o, `${l.name}: ${LINE_STATUS.find(([k]) => k === status)[1].toLowerCase()}`);
          if (status === 'ready') tellCustomer(o, `Ready to collect: ${l.name} (${o.number})`);
          if (status === 'posted') tellCustomer(o, `On its way: ${l.name} (${o.number})${tracking || l.tracking ? ', tracking ' + (tracking || l.tracking) : ''}`);
          if (status === 'done' && l.queue === 'tutor') tellCustomer(o, `Marking done: ${l.name} (${o.number})`); }
        if (assignee !== undefined && assignee !== l.assignee) { l.assignee = assignee || null; hist(o, `${l.name}: given to ${assignee ? L.staffName(assignee) : 'nobody'}`); if (assignee && assignee !== u.staffId) { const su = userOfStaff(assignee); su && notify(su.id, `New job: ${l.name} (${o.number})`, '#/staff/jobs'); } }
        if (tracking !== undefined && tracking !== (l.tracking || '')) { l.tracking = tracking; hist(o, `${l.name}: tracking ${tracking || 'removed'}`); }
        if (note) { l.note = note; hist(o, `${l.name}: ${note}`); }
      } else if (note) hist(o, note);
      return { order: o };
    },
    async bookingUpdate({ id, status, staffId, note }) {
      const u = DB.me(); if (!isStf(u)) throw new Error('Staff only.');
      const b = (data.bookings || []).find((x) => x.id === id); if (!b) throw new Error('Booking not found.');
      if (!isMgr(u, 'bookings') && b.staffId && b.staffId !== u.staffId) throw new Error('That booking is with someone else.');
      if (!isMgr(u, 'bookings') && staffId !== undefined && staffId !== u.staffId) throw new Error('Only managers can give bookings to others.');
      if (status && status !== b.status) { if (!['confirmed', 'attended', 'no_show'].includes(status)) throw new Error('Unknown status.'); b.status = status; hist(b, 'Marked ' + BOOKING_STATUS[status].toLowerCase());
        const o = data.orders.find((x) => x.id === b.orderId); if (o) o.lines.forEach((l) => { if (l.bookingId === b.id) l.status = status === 'confirmed' ? 'new' : 'done'; }); }
      if (staffId !== undefined && staffId !== b.staffId) { b.staffId = staffId || null; hist(b, 'Given to ' + (staffId ? L.staffName(staffId) : 'nobody')); const o = data.orders.find((x) => x.id === b.orderId); if (o) o.lines.forEach((l) => { if (l.bookingId === b.id) l.assignee = b.staffId; }); if (staffId && staffId !== u.staffId) { const su = userOfStaff(staffId); su && notify(su.id, `New booking: ${TB.fmtDate(b.start)} ${TB.fmtTime(b.start)}`, '#/staff/jobs'); } }
      if (note) { b.outcome = note; hist(b, note); }
      return { booking: b };
    },
    async refundOrder({ id, amount, reason }) {
      const u = DB.me(); if (!isMgr(u, 'billing')) throw new Error('Ask the owner for billing access to give refunds.');
      const o = (data.orders || []).find((x) => x.id === id); if (!o) throw new Error('Order not found.');
      if (!['paid', 'part_refunded'].includes(o.payStatus)) throw new Error('Only paid orders can be refunded.');
      const left = o.total - (o.refunded || 0); const amt = Math.round(+amount);
      if (!(amt > 0) || amt > left) throw new Error(`Refund between 1p and ${TB.money(left)}.`);
      o.refunded = (o.refunded || 0) + amt; o.payStatus = o.refunded >= o.total ? 'refunded' : 'part_refunded';
      hist(o, `Refunded ${TB.money(amt)}${reason ? ': ' + reason : ''} (demo, nothing sent to Stripe)`);
      tellCustomer(o, `Refund of ${TB.money(amt)} on order ${o.number}`);
      return { order: o };
    },
    async runBookingReminders() {
      const u = DB.me(); if (!isMgr(u, 'bookings')) throw new Error('Ask the owner for bookings access.');
      const st = ShopLogic.bookingSettings(); const now = Date.now(); let sent = 0;
      const released = releaseHolds(now);
      (data.bookings || []).filter((b) => b.status === 'confirmed').forEach((b) => {
        const t = new Date(b.start).getTime() - now; if (t <= 0) return;
        const svc = data.services.find((s) => s.id === b.serviceId) || { name: 'Booking' };
        b.reminders = b.reminders || {};
        const send = (k, words) => { const text = `Reminder: ${svc.name} ${words} at ${TB.fmtTime(b.start)}${b.mode === 'online' ? ' (online)' : ' at the centre'}`; if (b.familyId) notifyFamily(b.familyId, text, '#/portal/orders'); else if (b.userId) notify(b.userId, text, '#/portal/orders'); b.reminders[k] = nowIso(); hist(b, `${k === 'h2' ? '2 hour' : k === 'h48' ? '48 hour' : '24 hour'} reminder sent (demo: ${[st.reminders.email && 'email', st.reminders.whatsapp && 'WhatsApp', st.reminders.sms && 'text'].filter(Boolean).join(', ') || 'app only'})`); sent++; };
        if (st.reminders.h2 && t <= 2 * 3600000) { if (!b.reminders.h2) send('h2', 'today'); }
        else if (st.reminders.h24 && t <= 24 * 3600000) { if (!b.reminders.h24) send('h24', TB.isoDay(b.start) === TB.isoDay(new Date()) ? 'today' : 'tomorrow'); }
        else if (st.reminders.h48 && t <= 48 * 3600000) { if (!b.reminders.h48) send('h48', 'on ' + TB.fmtDate(b.start)); }
      });
      const s = data.settings[0]; s.reminderLog = (s.reminderLog || []).concat({ at: nowIso(), text: `Booking reminders: ${sent} sent, ${released} expired hold${released === 1 ? '' : 's'} released (demo)` }).slice(-50);
      return { sent, released };
    },
  };
  Object.assign(DemoActions, ShopActions);

  function notify(userId, text, link) { (data.notifications = data.notifications || []).push({ id: uid('not'), userId, text, link, at: new Date().toISOString(), read: false }); }
  function notifyRole(role, text, link) { data.users.filter((u) => u.role === role || (role === 'admin' && ['owner', 'manager'].includes(u.role))).forEach((u) => notify(u.id, text, link)); }
  function notifyPerm(perm, text, link) { (data.users || []).filter((u) => Perms.has(u, perm)).forEach((u) => notify(u.id, text, link)); }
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
      { const os = add('staff', { name: 'Sample Office Assistant', role: 'office', subjects: [], levels: [], colour: '#7B1FA2', bio: 'Office and front desk (sample profile).', email: 'office@tutorbook.example', phone: '07700 900016', rightToWork: true, contractHours: 25, hourlyRate: 1300, salary: 0, leaveAllowance: 20, startDate: '2025-09-01', branchId: br.id, sample: true }); add('users', { role: 'office', name: os.name, email: os.email, password: 'tutorbook', pin: '7777', staffId: os.id }); }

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

      // Shop catalogue (example prices; TutorBook confirms real prices before launch)
      const swatch = (key, label) => ({ key, label, type: 'swatch', req: true, values: [['purple', 'Purple', '#6A03B4'], ['yellow', 'Yellow', '#F2C14E']] });
      const kitOpts = [swatch('colour', 'Colour'), { key: 'logo', label: 'Logo style', type: 'seg', req: true, values: [['wide', 'Wide logo'], ['stacked', 'Stacked logo']] }];
      const img = (n) => 'assets/img/shop/' + n + '.webp';
      let sort = 0;
      const prod = (o) => add('products', Object.assign({ kind: 'physical', fulfil: 'stock', stock: 25, active: true, example: true, sort: sort++, bullets: [] }, o));
      prod({ id: 'guide-higher', cat: 'guides', tag: 'GCSE · Maths Higher', name: 'TutorBook Revision Guide: GCSE Maths Higher', price: 999, img: img('tutorbook-guide-higher'), featured: true, badge: 'Our own', stock: 40, desc: 'Our own guide, written by our tutors from the questions students get stuck on in lessons. Worked examples, then exam-style questions with full answers.', bullets: ['Every Higher topic, grade 4 to 9', 'Worked examples on every page', 'Exam-style questions with answers'] });
      prod({ id: 'guide-foundation', cat: 'guides', tag: 'GCSE · Maths Foundation', name: 'TutorBook Revision Guide: GCSE Maths Foundation', price: 999, img: img('tutorbook-guide-foundation'), stock: 30, badge: 'Our own', desc: 'The Foundation version of our Maths guide, written by our tutors. Worked examples on every topic up to grade 5, then exam-style questions with full answers.' });
      prod({ id: 'guide-english', cat: 'guides', tag: 'GCSE · English', name: 'TutorBook Revision Guide: GCSE English', price: 999, img: img('tutorbook-guide-english'), stock: 30, badge: 'Our own', desc: 'Language and Literature in one book, with model paragraphs, planning frames and the key quotations for the set texts we teach most.' });
      prod({ id: 'guide-science', cat: 'guides', tag: 'GCSE · Combined Science', name: 'TutorBook Revision Guide: GCSE Combined Science', price: 999, img: img('tutorbook-guide-science'), stock: 30, badge: 'Our own', desc: 'Biology, Chemistry and Physics in one book, with every required practical explained and exam-style questions with answers.' });
      prod({ id: 'guide-ks2', cat: 'guides', tag: 'KS2 · SATs', name: 'TutorBook Revision Guide: KS2 SATs', price: 799, img: img('tutorbook-guide-ks2'), stock: 30, badge: 'Our own', desc: 'Reading, maths and grammar for Year 6, with short practice sets after every topic and a full mock SATs paper at the back.' });
      prod({ id: 'cgp-maths-higher', cat: 'books', tag: 'GCSE · Edexcel', name: 'CGP GCSE Maths Revision Guide: Higher (Edexcel)', price: 799, img: img('cgp-maths-higher'), stock: 12, desc: 'The CGP guide our GCSE students use most. Clear, short and full of examples.' });
      prod({ id: 'cgp-english', cat: 'books', tag: 'GCSE · AQA', name: 'CGP GCSE English Language Revision Guide (AQA)', price: 799, img: img('cgp-english'), stock: 10, desc: 'Paper 1 and Paper 2 skills, question by question.' });
      prod({ id: 'cgp-science', cat: 'books', tag: 'GCSE · Higher', name: 'CGP GCSE Combined Science Revision Guide: Higher', price: 799, img: img('cgp-science'), stock: 10, desc: 'Biology, Chemistry and Physics in one book.' });
      prod({ id: 'cgp-ks2-sats', cat: 'books', tag: 'KS2 · SATs', name: 'CGP KS2 SATs Maths Revision Guide', price: 699, img: img('cgp-ks2-sats'), stock: 10, desc: 'Year 6 maths explained simply, with practice questions.' });
      prod({ id: 'revision-books', cat: 'books', tag: 'GCSE · Any 3', name: 'Revision guide bundle: any 3 GCSE guides', price: 2100, img: img('revision-books'), stock: null, desc: 'Pick any three GCSE revision guides and save. Tell us which ones and we put them aside for you.', options: [{ key: 'choose', label: 'Choose 3', type: 'text', max: 80, req: true }] });
      prod({ id: 'casio-fx83gtcw', cat: 'calculators', tag: 'Exam-board approved', name: 'Casio fx-83GT CW+', price: 1499, img: img('casio-fx83gtcw'), stock: 15, desc: 'The standard scientific calculator for GCSE, Years 7 to 11. Allowed in GCSE and A-level exams.', bullets: ['Allowed in GCSE and A-level exams', 'Solar with battery back-up'] });
      prod({ id: 'casio-fx991cw', cat: 'calculators', tag: 'Exam-board approved', name: 'Casio fx-991CW+', price: 2499, img: img('casio-fx991cw'), stock: 8, desc: 'The A-level classwiz, with statistics, tables and equation solving. Allowed in GCSE and A-level exams.', bullets: ['Allowed in GCSE and A-level exams', 'Good for A-level Maths and Further Maths'] });
      prod({ id: 'casio-fxcg100', cat: 'calculators', tag: 'Graphic calculator', name: 'Casio fx-CG100 graphic calculator', price: 10999, img: img('casio-fxcg100'), stock: 3, desc: 'Colour graphic calculator for A-level. Check your exam board\'s rules for graphic calculators before buying.' });
      prod({ id: 'geometry-set', cat: 'equipment', tag: 'Maths equipment', name: 'Geometry set', price: 499, img: img('geometry-set'), desc: 'Compass, protractor, ruler, set squares, pencil, sharpener and rubber.' });
      prod({ id: 'clear-case-kit', cat: 'equipment', tag: 'Exam ready', name: 'Clear exam case kit', price: 699, img: img('clear-case-kit'), desc: 'A see-through case with black pens, pencils, ruler and rubber.' });
      prod({ id: 'exam-kit', cat: 'equipment', tag: 'Exam ready', name: 'TutorBook exam kit', price: 999, img: img('exam-kit'), desc: 'Everything for the exam hall in a clear case. Exam-hall legal.' });
      [['pens-pack', 'TutorBook pens, 5-pack', 399, 'Smooth black pens with the TutorBook logo.'], ['pens-case', 'TutorBook pen and pencil case set', 899, 'A pencil case with pens and pencils inside.'], ['pencil-case', 'TutorBook pencil case', 599, 'Zipped pencil case with the TutorBook logo.', 'pencil-cases'], ['exercise-books', 'TutorBook exercise books, 5-pack', 499, 'A4 exercise books with margins, squared or lined.'], ['flashcards-set', 'TutorBook flashcards, 200 cards', 499, 'Lined revision cards with a box to keep them in.'], ['planner', 'TutorBook revision planner', 699, 'Week-by-week planner for the run-up to exams.']].forEach(([id, name, price, desc, im]) => prod({ id, cat: 'kit', tag: 'TutorBook kit', name, price, img: img(im || id), desc, options: kitOpts }));
      prod({ id: 'notebook', cat: 'personalised', tag: 'Personalised', name: 'Name notebook, A5 hardback', price: 1299, img: img('notebook'), fulfil: 'made', leadDays: 5, stock: null, desc: 'A hardback notebook with their name on the front in foil. Made to order.', options: [swatch('cover', 'Cover colour'), { key: 'name', label: 'Name on the cover', type: 'text', max: 14, req: true }, { key: 'foil', label: 'Foil', type: 'seg', req: true, values: [['gold', 'Gold'], ['silver', 'Silver'], ['purple', 'Purple']] }] });
      prod({ id: 'personalised-pencil-case', cat: 'personalised', tag: 'Personalised', name: 'Personalised pencil case', price: 999, img: img('pencil-cases'), fulfil: 'made', leadDays: 5, stock: null, desc: 'A pencil case with their name on it. Made to order.', options: [swatch('colour', 'Colour'), { key: 'name', label: 'Name', type: 'text', max: 14, req: true }] });
      prod({ id: 'year7-pack', cat: 'bundles', tag: 'Bundle', name: 'Year 7 starter pack', price: 2499, img: img('year7-pack'), desc: 'Pencil case, pens, geometry set, exercise books and a planner for the start of secondary school.' });
      prod({ id: 'exam-bundle', cat: 'bundles', tag: 'Bundle', name: 'GCSE exam season bundle', price: 2750, compareAt: 2997, img: img('bundle'), desc: 'TutorBook exam kit, Casio fx-83GT CW+ and a set of flashcards.', bullets: ['TutorBook exam kit', 'Casio fx-83GT CW+', 'Flashcards, 200 cards'] });
      prod({ id: 'mock-marking', cat: 'online', tag: 'Marked by a tutor', name: 'Mock exam marking, one paper', price: 2500, img: 'assets/img/shop/mock-marking.webp', kind: 'service', fulfil: 'tutor', stock: null, desc: 'Upload the script after paying, a tutor marks it within 5 working days. You get a mark, what went well and what to work on next.', options: [{ key: 'subject', label: 'Subject', type: 'seg', req: true, values: [['Maths', 'Maths'], ['English', 'English'], ['Science', 'Science']] }, { key: 'level', label: 'Level', type: 'seg', req: true, values: [['GCSE', 'GCSE'], ['A-level', 'A-level']] }] });
      prod({ id: 'essay-marking', cat: 'online', tag: 'Marked by a tutor', name: 'Essay marking with feedback', price: 1800, img: 'assets/img/shop/essay-marking.webp', kind: 'service', fulfil: 'tutor', stock: null, desc: 'Send one essay up to 1,500 words. A tutor marks it and writes clear next steps within 5 working days.', options: [{ key: 'subject', label: 'Subject', type: 'seg', req: true, values: [['English', 'English'], ['Science', 'Science']] }] });
      prod({ id: 'course-gcse-maths', cat: 'online', tag: 'Recorded course', name: 'Recorded revision course: GCSE Maths, 12 videos', price: 3900, img: 'assets/img/shop/course-gcse-maths.webp', kind: 'digital', fulfil: 'email', stock: null, desc: 'Twelve short videos on the topics that come up most, each with a worksheet and answers. Watch them as often as you like for a year.' });
      [['GCSE Maths Higher past paper pack', 'Maths', 'GCSE', 1200, 'Twelve full papers with mark schemes and a topic tracker.'],
        ['A-level Chemistry flashcards (digital)', 'Science', 'A-level', 700, '300 cards covering physical, inorganic and organic chemistry.'],
        ['KS2 SATs arithmetic practice book', 'Maths', 'KS2', 600, 'Ten timed arithmetic papers with answers.']].forEach(([name, subject, level, price, desc], i) => prod({ id: 'download-' + (i + 1), cat: 'downloads', tag: level + ' · ' + subject + ' · Download', name, subject, level, price, desc, img: 'assets/img/shop/' + ['download-pastpapers', 'download-chem-cards', 'download-ks2-sats'][i] + '.webp', kind: 'digital', fulfil: 'email', digital: true, stock: null }));
      prod({ id: 'gift-voucher', cat: 'vouchers', tag: 'Gift voucher', name: 'TutorBook gift voucher', price: 2500, img: img('gift-voucher'), kind: 'voucher', fulfil: 'email', stock: null, desc: 'Use it for lessons, bookings or anything in the shop. We email the code straight away.', options: [{ key: 'value', label: 'Value', type: 'seg', req: true, values: [['2500', '£25'], ['5000', '£50'], ['10000', '£100'], ['20000', '£200']] }] });
      add('vouchers', { code: 'WELCOME10', value: 1000, used: false, note: 'Sample voucher' });

      // Paid bookings (consultations and assessments). Example prices.
      const svcDefs = [
        ['svc-diagnostic', 'Diagnostic assessment', 75, 4500, 4500, 'either', 'A senior tutor sets short tasks to find out exactly where your child is and what to work on first.', 'We start with a short chat, then your child works through questions at the right level while the tutor watches how they think. You get a written summary with the gaps we found and a plan. If you join, the fee comes off your first month.', 'a senior tutor', [2, 3, 4], true, 1],
        ['svc-consultation', 'Initial consultation', 30, 2500, 2500, 'either', 'Talk to us about your child, the subjects and the right class or tutor.', 'A relaxed 30 minutes with our founder or centre manager. Bring their latest report or mock results if you have them. If you join, the fee comes off your first month.', 'our founder or centre manager', [0, 1], true, 2],
        ['svc-progress', 'Progress review', 30, 3000, 0, 'either', 'For current families: a sit-down with the tutor about how things are going.', 'We go through recent work, quiz scores and homework, and agree what to focus on next term.', 'your child\'s tutor', [2, 3, 4, 5], false, 3],
        ['svc-11plus', '11+ readiness check', 60, 4000, 4000, 'centre', 'A timed practice paper and a talk about where they are for the 11+.', 'Your child sits a short timed paper in verbal and non-verbal reasoning, maths and English. We mark it there and then and talk you through it.', 'a primary tutor', [5, 3], false, 4],
        ['svc-pathway', 'Sixth form and university pathway planning', 45, 4500, 4500, 'either', 'Choosing A-levels, courses and universities, with a plan for the next two years.', 'For Year 10 to 13. We look at grades, interests and options, then write up a plan with the next steps and dates.', 'our founder', [0], false, 5],
        ['svc-learning', 'Learning needs review', 60, 5000, 5000, 'centre', 'We look at how they learn and suggest support.', 'We look at how they learn and suggest support; it is not a medical or educational psychology assessment. We watch how your child reads, writes and works through problems, then suggest ways to help at home and in lessons.', 'a senior tutor', [1, 3], false, 6],
        ['svc-study', 'Study skills session', 60, 3500, 3500, 'either', 'How to revise, plan and remember, for Year 9 upwards.', 'One hour on revision methods that work: planning, active recall, flashcards and past papers. They leave with a plan for the next four weeks.', 'a tutor', [2, 4], false, 7],
        ['svc-workshop', 'Parent workshop: helping at home', 60, 1500, 0, 'centre', 'Practical ways to help with homework and revision, for parents.', 'A small group session at the centre on helping without doing it for them, setting up a routine and talking about exams.', 'our founder', [0], false, 8],
      ];
      const services = svcDefs.map(([id, name, mins, price, credit, modeX, short, desc, whoX, si, featured, sortN]) => add('services', { id, name, mins, price, credit, mode: modeX, short, desc, who: whoX, featured, hero: id === 'svc-diagnostic', staffIds: si.map((k) => staff[k].id), active: true, example: true, sort: sortN }));
      d.settings[0].booking = { slotMins: 30, minNoticeHours: 24, maxDaysAhead: 28, cancelHours: 24, holdMins: 20, week: { Mon: [['16:00', '19:30']], Tue: [['16:00', '19:30']], Wed: [['16:00', '19:30']], Thu: [['16:00', '19:30']], Fri: [['16:00', '18:00']], Sat: [['10:00', '14:00']], Sun: [] }, blocked: ['2026-12-24', '2026-12-31'], reminders: { h48: false, h24: true, h2: true, email: true, sms: false, whatsapp: true }, policy: 'Free to move up to 24 hours before. If you join, the fee comes off your first month.' };
      d.settings[0].shop = { delivery: { collect: 0, post: 295, freeOver: 4000 }, routing: { stock: 'office', made: 'office', email: 'auto', tutor: 'tutor' }, defaultAssignee: { office: staff[1].id, tutor: null }, publishableKey: '' };

      // Sample orders and bookings so the admin and staff screens have something in them. Names marked sample.
      const parentOne = d.users.find((x) => x.familyId === fams[0].id && x.role === 'parent');
      const H = (dayOff, h, text, by = 'Website') => ({ at: iso(at(dayOff, h)), by, text });
      const svc = (id) => services.find((s) => s.id === id);
      const P2 = (id) => d.products.find((p) => p.id === id);
      const line = (pid, qty, opts, queue, status, assignee, extra = {}) => { const p = P2(pid); return Object.assign({ id: p.id, name: p.name, qty, price: p.kind === 'voucher' ? +opts.value : p.price, opts, kind: p.kind, fulfil: p.fulfil, img: p.img, queue, assignee, status }, extra); };
      let on = 10400;
      const order = (o, dayOff, method) => { const sub = o.lines.reduce((a, l) => a + l.price * l.qty, 0); const ship = o.delivery === 'post' ? (sub >= 4000 ? 0 : 295) : 0; const total = sub + ship - (o.discount || 0); const paid = o.payStatus === 'paid'; return add('orders', Object.assign({ number: 'TB-' + (on += 17), phone: '', familyId: null, userId: null, subtotal: sub, shipping: ship, discount: 0, total, method: paid ? method : null, feeEst: paid ? ShopLogic.fee(method, total) : null, at: iso(at(dayOff, 11)), createdAt: iso(at(dayOff, 11)), paidAt: paid ? iso(at(dayOff, 11)) : null, history: [H(dayOff, 11, 'Order started'), ...(paid ? [H(dayOff, 11, 'Paid ' + TB.money(total) + ' by ' + ShopLogic.methodLabel(method))] : [])], sample: true }, o)); };
      const weekday = (off) => { while ([0, 6].includes(at(off, 12).getDay())) off += off < 0 ? -1 : 1; return off; };
      const booking = (b, dayOff, h, m = 0) => { const s = svc(b.serviceId); const st = at(dayOff === 0 ? 0 : weekday(dayOff), h, m); const en = new Date(st.getTime() + s.mins * 60000); return add('bookings', Object.assign({ number: 'B-' + Math.random().toString(36).slice(2, 7).toUpperCase(), start: iso(st), end: iso(en), mode: 'centre', familyId: null, userId: null, phone: '07700 900' + (300 + d.bookings.length), year: '', subject: '', notes: '', paid: true, reminders: {}, history: [H(-3, 10, 'Paid and confirmed')], sample: true }, b)); };
      const withOrder = (b, dayOff, method = 'card') => { const s = svc(b.serviceId); const o = order({ email: b.email, name: b.name, familyId: b.familyId, userId: b.userId, delivery: 'none', payStatus: b.status === 'held' ? 'awaiting' : 'paid', lines: [{ id: s.id, name: s.name, qty: 1, price: s.price, opts: {}, kind: 'booking', fulfil: 'booking', bookingId: b.id, queue: 'bookings', assignee: b.staffId, status: b.status === 'attended' || b.status === 'no_show' ? 'done' : b.status === 'cancelled' ? 'cancelled' : 'new' }] }, dayOff, method); b.orderId = o.id; return o; };
      const b1 = booking({ serviceId: 'svc-diagnostic', staffId: staff[5].id, familyId: fams[0].id, userId: parentOne.id, name: fams[0].parentName, email: fams[0].email, child: kids[1].name, year: 'Year 6', subject: 'Maths', notes: 'Wants to see if he is on track for SATs.', status: 'confirmed' }, 3, 16);
      withOrder(b1, -2, 'apple_pay');
      const b2 = booking({ serviceId: 'svc-consultation', staffId: staff[1].id, name: 'Sample enquirer Ms E (sample)', email: 'ms.e@example.com', child: 'Sample child (sample)', year: 'Year 9', subject: 'Science', status: 'confirmed', mode: 'online' }, 0, 17, 30);
      withOrder(b2, -4, 'card');
      const b3 = booking({ serviceId: 'svc-11plus', staffId: staff[5].id, name: 'Sample parent Mr F (sample)', email: 'mr.f@example.com', child: 'Sample child (sample)', year: 'Year 5', status: 'held', paid: false, holdUntil: new Date(now.getTime() + 15 * 60000).toISOString(), history: [H(0, now.getHours(), 'Time held while paying')] }, 4, 16, 30);
      withOrder(b3, 0);
      const b4 = booking({ serviceId: 'svc-progress', staffId: staff[2].id, familyId: fams[1].id, name: fams[1].parentName, email: fams[1].email, child: kids[2].name, year: 'Year 10', status: 'no_show' }, -1, 16, 30);
      withOrder(b4, -6, 'card');
      const b5 = booking({ serviceId: 'svc-diagnostic', staffId: staff[3].id, name: 'Sample parent Mrs G (sample)', email: 'mrs.g@example.com', child: 'Sample child (sample)', year: 'Year 11', subject: 'English', status: 'attended', outcome: 'Reading is strong. Needs structure for longer answers. Suggested the Thursday GCSE English group.' }, -3, 17);
      withOrder(b5, -8, 'klarna');
      const b6 = booking({ serviceId: 'svc-study', staffId: staff[4].id, name: 'Sample parent Mr H (sample)', email: 'mr.h@example.com', child: 'Sample child (sample)', year: 'Year 10', status: 'confirmed', mode: 'online' }, 6, 17);
      withOrder(b6, -1, 'pay_by_bank');
      const m = staff[1].id;
      order({ email: fams[1].email, name: fams[1].parentName, familyId: fams[1].id, delivery: 'collect', payStatus: 'paid', lines: [line('guide-higher', 1, {}, 'office', 'new', m), line('casio-fx83gtcw', 1, {}, 'office', 'new', m)] }, 0, 'card');
      order({ email: 'sample.buyer1@example.com', name: 'Sample buyer One (sample)', delivery: 'post', address: { line1: '1 Sample Street', line2: '', town: 'Sampletown', postcode: 'AB1 2CD' }, payStatus: 'paid', lines: [line('exam-bundle', 1, {}, 'post', 'posted', m, { tracking: 'RM123456785GB' })] }, -2, 'paypal');
      order({ email: 'sample.buyer2@example.com', name: 'Sample buyer Two (sample)', delivery: 'post', address: { line1: '22 Example Road', line2: 'Flat 3', town: 'Sampleton', postcode: 'EF3 4GH' }, payStatus: 'paid', lines: [line('pens-pack', 2, { colour: 'purple', logo: 'wide' }, 'post', 'new', m), line('planner', 1, { colour: 'yellow', logo: 'stacked' }, 'post', 'new', m)] }, -1, 'google_pay');
      order({ email: fams[3].email, name: fams[3].parentName, familyId: fams[3].id, delivery: 'collect', payStatus: 'paid', lines: [line('notebook', 1, { cover: 'purple', name: 'Ella', foil: 'gold' }, 'made', 'in_progress', m)] }, -3, 'card');
      order({ email: fams[0].email, name: fams[0].parentName, familyId: fams[0].id, userId: parentOne.id, delivery: 'none', payStatus: 'paid', lines: [line('mock-marking', 1, { subject: 'Maths', level: 'GCSE' }, 'tutor', 'in_progress', staff[2].id, { note: 'Script uploaded: Paper 2 Higher' })] }, -2, 'card');
      order({ email: 'sample.buyer3@example.com', name: 'Sample buyer Three (sample)', delivery: 'none', payStatus: 'paid', lines: [line('essay-marking', 1, { subject: 'English' }, 'tutor', 'new', null)] }, -1, 'link');
      order({ email: 'sample.buyer4@example.com', name: 'Sample buyer Four (sample)', delivery: 'none', payStatus: 'paid', lines: [line('download-1', 1, {}, 'auto', 'done', null)] }, -5, 'card');
      const gv = order({ email: 'sample.buyer5@example.com', name: 'Sample buyer Five (sample)', delivery: 'none', payStatus: 'paid', lines: [line('gift-voucher', 1, { value: '5000' }, 'auto', 'done', null, { voucherCodes: ['TBGIFT50'] })] }, -6, 'card');
      add('vouchers', { code: 'TBGIFT50', value: 5000, used: false, email: gv.email, from: gv.name, orderId: gv.id, note: 'Sample gift voucher' });
      order({ email: 'sample.buyer6@example.com', name: 'Sample buyer Six (sample)', delivery: 'collect', payStatus: 'awaiting', lines: [line('casio-fx991cw', 1, {}, null, 'new', null)] }, 0);
      order({ email: 'sample.buyer7@example.com', name: 'Sample buyer Seven (sample)', delivery: 'collect', payStatus: 'processing', method: 'bacs_debit', lines: [line('year7-pack', 1, {}, 'office', 'new', m)] }, -1);

      // Enquiries
      [['trial', 'Sample enquiry: Mrs A', 'Year 9', 'Maths', 'new'], ['trial', 'Sample enquiry: Mr B', 'Year 12', 'Chemistry', 'contacted'], ['callback', 'Sample enquiry: Ms C', 'Year 4', 'English', 'new'], ['partner', 'Sample School Trust', '', 'Crash course', 'new'], ['mentoring', 'Sample enquiry: D', 'Year 13', 'Personal statement', 'booked'], ['tutorApp', 'Sample applicant', '', 'Physics', 'new']].forEach(([kind, name, year, subject, status], i) => add('enquiries', { kind, name, year, subject, status, email: 'enquiry' + i + '@example.com', phone: '07700 9002' + pad(i), message: 'Sample enquiry for the demo.', at: iso(at(-i - 1, 10 + i)), sample: true }));

      // Staff comms: channels + DMs
      const allStaffIds = d.staff.map((s) => s.id);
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

  window.DB = DB; window.Logic = L; window.TBShopLogic = ShopLogic; window.TBShopFees = FEES; window.BADGES = BADGES; window.notifyUser = notifyUser; window.TBPerms = Perms;
})();

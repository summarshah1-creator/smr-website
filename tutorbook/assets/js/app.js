/* TutorBook portal shell: login, role-based navigation, notifications and shared app helpers. */
(function () {
  'use strict';
  const { $, $$, esc, icon, toast, modal, route, go, field, formData, fmtDate, fmtTime, ago, avatar } = TB;
  const B = window.BRAND;

  const NAVS = {
    parent: [['/portal', 'home', 'Home'], ['/portal/lessons', 'calendar', 'Lessons'], ['/portal/progress', 'chart', 'Progress'], ['/portal/homework', 'book', 'Homework'], ['/portal/messages', 'chat', 'Messages'], ['/portal/billing', 'card', 'Billing'], ['/portal/family', 'users', 'Family and consents'], ['/portal/refer', 'gift', 'Refer a friend']],
    student: [['/portal', 'home', 'Home'], ['/portal/lessons', 'calendar', 'Lessons'], ['/portal/homework', 'book', 'Homework'], ['/portal/revise', 'cards', 'Revise'], ['/portal/mocks', 'timer', 'Mock exams'], ['/portal/progress', 'trophy', 'Points and badges'], ['/portal/recordings', 'record', 'Recordings']],
    tutor: [['/staff', 'home', 'Today'], ['/staff/timetable', 'calendar', 'Timetable'], ['/staff/chat', 'chat', 'Chat'], ['/staff/meetings', 'video', 'Meetings'], ['/staff/tasks', 'check', 'Tasks'], ['/staff/plans', 'edit', 'Lesson plans'], ['/staff/marking', 'pen', 'Marking'], ['/staff/library', 'layers', 'Quizzes and decks'], ['/staff/me', 'clock', 'My hours and leave'], ['/staff/concern', 'shield', 'Log a concern']],
    manager: [['/staff', 'home', 'Today'], ['/staff/timetable', 'calendar', 'Timetable'], ['/staff/chat', 'chat', 'Chat'], ['/staff/meetings', 'video', 'Meetings'], ['/staff/tasks', 'check', 'Tasks'], ['/staff/plans', 'edit', 'Lesson plans'], ['/staff/marking', 'pen', 'Marking'], ['/staff/library', 'layers', 'Quizzes and decks'], ['/staff/me', 'clock', 'My hours and leave'], ['/staff/rota', 'grid', 'Rota'], ['/staff/timesheets', 'list', 'Timesheets'], ['/staff/leave', 'sun', 'Leave and sickness'], ['/staff/people', 'briefcase', 'Staff files and DBS'], ['/staff/concern', 'shield', 'Safeguarding']],
    admin: [['/admin', 'chart', 'Overview'], ['/admin/enquiries', 'mail', 'Enquiries'], ['/admin/chat', 'chat', 'Live chat'], ['/admin/inbox', 'chat', 'Unified inbox'], ['/admin/social', 'instagram', 'Social media'], ['/admin/reviews', 'star', 'Reviews'], ['/admin/families', 'users', 'Families and students'], ['/admin/classes', 'school', 'Classes and timetable'], ['/admin/billing', 'pound', 'Billing'], ['/admin/shop', 'bag', 'Shop and vouchers'], ['/admin/reports', 'file', 'Lesson reports'], ['/admin/reminders', 'bell', 'Reminders'], ['/admin/safeguarding', 'shield', 'Safeguarding'], ['/admin/gdpr', 'lock', 'GDPR and consents'], ['/admin/content', 'edit', 'Website content'], ['/admin/settings', 'settings', 'Settings and keys']],
  };
  const TABS = {
    parent: ['/portal', '/portal/lessons', '/portal/progress', '/portal/messages', '/portal/billing'],
    student: ['/portal', '/portal/lessons', '/portal/homework', '/portal/revise', '/portal/progress'],
    tutor: ['/staff', '/staff/timetable', '/staff/chat', '/staff/tasks', '/staff/me'],
    manager: ['/staff', '/staff/timetable', '/staff/chat', '/staff/rota', '/staff/me'],
    admin: ['/admin', '/admin/enquiries', '/admin/inbox', '/admin/social', '/admin/families'],
  };
  const ROLE_LABEL = { parent: 'Parent', student: 'Student', tutor: 'Tutor', manager: 'Manager', owner: 'Owner', admin: 'Admin' };
  const isStaff = (u) => u && ['tutor', 'manager', 'owner', 'admin'].includes(u.role);
  const isManager = (u) => u && ['manager', 'owner', 'admin'].includes(u.role);
  const navKey = (u, area) => area === 'admin' ? 'admin' : area === 'staff' ? (isManager(u) ? 'manager' : 'tutor') : u.role === 'student' ? 'student' : 'parent';

  /* Guard + layout. area: 'portal' | 'staff' | 'admin'. Returns a DOM node. */
  function page(area, { title, actions = '' }, build) {
    const u = DB.me();
    const allowed = !u ? false : area === 'portal' ? ['parent', 'student'].includes(u.role) : area === 'staff' ? isStaff(u) : isManager(u);
    if (!allowed) { setTimeout(() => go('/login?next=' + encodeURIComponent(location.hash.slice(1)) + (u ? '&denied=1' : ''), { replace: true })); return document.createElement('div'); }
    const key = navKey(u, area);
    const path = TB.current ? TB.current.path : location.hash.slice(1).split('?')[0];
    const cur = (p) => (location.hash.slice(1).split('?')[0].split('~')[0] === p ? 'aria-current="page"' : '');
    const nots = DB.where('notifications', (n) => n.userId === u.id && !n.read).length;
    const staff = u.staffId && DB.get('staff', u.staffId);
    const el = document.createElement('div');
    el.className = 'app';
    const switchers = [];
    if (isStaff(u)) { switchers.push(['/staff', 'school', 'Staff app']); if (isManager(u)) switchers.push(['/admin', 'chart', 'Admin']); }
    el.innerHTML = `<aside class="side" id="side" aria-label="Portal menu">
        <a class="brand" href="#/" aria-label="TutorBook website">${TBLogo.inline({ fg: '#fff' })}</a>
        <div class="side-who">${avatar(u.name)}<div><b>${esc(u.name)}</b><span>${ROLE_LABEL[u.role] || u.role}${staff && staff.sample ? ' · sample' : ''}</span></div></div>
        ${switchers.length > 1 ? `<div class="seg" style="background:rgba(255,255,255,.08);margin:0 4px 6px">${switchers.map(([h, , l]) => `<button aria-pressed="${location.hash.startsWith('#' + h)}" data-go="${h}" class="side-sw">${l}</button>`).join('')}</div>` : ''}
        ${NAVS[key].map(([h, ic, l]) => `<a class="nv" href="#${h}" ${cur(h)}>${icon(ic)}<span>${l}</span>${h.endsWith('/messages') || h.endsWith('/chat') ? unreadCount(u) : ''}${h === '/admin/enquiries' ? countBadge(DB.where('enquiries', (e) => e.status === 'new').length) : ''}${h === '/admin/inbox' ? countBadge(DB.where('inbox', (m) => m.status === 'open').length) : ''}</a>`).join('')}
        <div class="side-foot"><a class="nv" href="#/" >${icon('globe')}<span>Website</span></a><a class="nv" href="#/logout">${icon('logout')}<span>Log out</span></a></div>
      </aside><div class="side-scrim" data-close-side></div>
      <div class="main"><header class="topbar"><button class="icon-btn menu-btn" data-open-side aria-label="Open menu">${icon('menu')}</button><h1>${esc(title)}</h1>${actions}<button class="icon-btn bell" data-notes aria-label="Notifications">${icon('bell')}${nots ? '<span class="dot"></span>' : ''}</button></header>
        <div class="content">${DB.mode === 'demo' ? `<div class="demo-bar no-print">${icon('sparkle')}<span><b>Demo mode.</b> Sample data saved in this browser only. Names marked sample are not real.</span><button class="btn btn-xs btn-ghost" data-switch>Switch demo user</button></div>` : ''}<div class="body"></div></div></div>
      <nav class="tabbar" aria-label="Quick links">${TABS[key].map((h) => { const n = NAVS[key].find((x) => x[0] === h); return n ? `<a href="#${h}" ${cur(h)}>${icon(n[1])}<span>${n[2].split(' ')[0]}</span></a>` : ''; }).join('')}</nav>`;
    const body = $('.body', el);
    body.style.display = 'contents';
    Promise.resolve(build(body, u)).catch((e) => { console.error(e); body.innerHTML = `<div class="panel">${esc(e.message)}</div>`; });
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-side]')) $('#side', el).classList.add('open');
      if (e.target.closest('[data-close-side]') || e.target.closest('.side a')) $('#side', el).classList.remove('open');
      const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
      if (e.target.closest('[data-notes]')) openNotes(u);
      if (e.target.closest('[data-switch]')) demoSwitcher();
    });
    return el;
  }
  const countBadge = (n) => (n ? `<span class="count">${n}</span>` : '');
  function unreadCount(u) {
    const mine = DB.where('threads', (t) => (t.members || []).includes(u.staffId) || (t.members || []).includes(u.id));
    const seen = (u.seen || {});
    const n = mine.reduce((a, t) => a + DB.where('messages', (m) => m.threadId === t.id && m.fromUser !== u.id && m.at > (seen[t.id] || '')).length, 0);
    return countBadge(Math.min(n, 99));
  }
  async function markSeen(u, threadId) { const seen = Object.assign({}, u.seen, { [threadId]: new Date().toISOString() }); await DB.patch('users', u.id, { seen }); }

  function openNotes(u) {
    const list = DB.where('notifications', (n) => n.userId === u.id).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 40);
    const m = modal({ title: 'Notifications', body: list.length ? `<div class="list">${list.map((n, i) => `<a class="li" href="${esc(n.link || '#/portal')}" style="--i:${i}" data-n="${n.id}"><span class="li-ic ${n.read ? '' : 'rose'}">${icon('bell')}</span><span class="grow"><span class="t">${esc(n.text)}</span><span class="s">${ago(n.at)}</span></span></a>`).join('')}</div>` : TB.empty('Nothing new.', 'bell'), actions: list.some((n) => !n.read) ? `<button class="btn btn-sm btn-ghost" data-all>Mark all as read</button>` : '' });
    m.el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-all]')) { for (const n of list.filter((x) => !x.read)) await DB.patch('notifications', n.id, { read: true }); m.close(); TB.render(); }
      const a = e.target.closest('[data-n]'); if (a) { await DB.patch('notifications', a.dataset.n, { read: true }); m.close(); }
    });
  }
  function demoSwitcher() {
    const users = DB.all('users');
    const pick = (role) => users.filter((u) => u.role === role);
    const groups = [['Owner and managers', [...pick('owner'), ...pick('manager')]], ['Tutors', pick('tutor')], ['Parents', pick('parent').slice(0, 4)], ['Students', pick('student')]];
    const m = modal({ title: 'Switch demo user', body: `<p class="muted">Every demo account uses the password <b>tutorbook</b>. Staff PINs are 1111, 2222 and so on.</p>${groups.map(([h, us]) => `<h4 style="margin:14px 0 4px">${h}</h4><div class="list">${us.map((u) => `<button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-u="${u.id}">${avatar(u.name, 'sm')}<span class="grow"><span class="t">${esc(u.name)}</span><span class="s">${esc(u.email)}</span></span>${icon('arrow')}</button>`).join('')}</div>`).join('')}<div class="row" style="margin-top:16px"><button class="btn btn-sm btn-ghost" data-reset>${icon('refresh')}Reset demo data</button></div>` });
    m.el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-u]'); if (b) { DB.demoLogin(b.dataset.u); m.close(); go(homeFor(DB.me())); }
      if (e.target.closest('[data-reset]')) { if (await TB.confirmBox('Reset all demo data in this browser?')) { DB.reset(); toast('Demo data reset'); TB.render(); } }
    });
  }
  const homeFor = (u) => (!u ? '/login' : u.role === 'parent' || u.role === 'student' ? '/portal' : u.role === 'tutor' ? '/staff' : '/admin');

  /* ---------------- Login ---------------- */
  route('/login', ({ query }) => {
    const el = document.createElement('div');
    let who = query.who || 'family';
    const draw = () => {
      el.innerHTML = `<div class="login"><div class="login-art"><svg class="globe-bg" viewBox="44 32 480 440" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round"><path class="g3-back" stroke-width="2" stroke-opacity=".4"/><path class="g3-front" stroke-width="4"/><circle cx="270" cy="236" r="184" stroke-width="5"/></g></svg>
        <div class="logo-stacked">${TBLogo.stacked({ fg: '#fff' })}</div><p>Lessons, homework, progress and payments for families. Timetables, chat, hours and leave for staff. One login.</p><a class="btn btn-outline-light btn-sm" href="#/" style="position:relative">${icon('back')}Back to the website</a></div>
        <div class="login-form"><div>
          <h1 style="font-size:36px;margin-bottom:6px">Log in</h1><p class="muted" style="margin-top:0">${query.denied ? 'That page needs a different account. ' : ''}Choose who you are.</p>
          <div class="who-pick" role="group" aria-label="Account type">${[['family', 'users', 'Parent or student'], ['staff', 'school', 'Staff']].map(([k, ic, l]) => `<button type="button" aria-pressed="${who === k}" data-who="${k}">${icon(ic)}${l}</button>`).join('')}</div>
          <div id="lgBody"></div>
          ${DB.mode === 'demo' ? `<div class="panel" style="margin-top:22px;background:var(--sun-2);border:0"><b>Try the demo</b><p class="small" style="margin:4px 0 10px">Open any portal with sample data. Nothing is sent anywhere.</p><div class="row">${[['parent', 'Parent'], ['student', 'Student'], ['tutor', 'Tutor'], ['owner', 'Owner and admin']].map(([r, l]) => `<button class="btn btn-xs" data-demo="${r}">${l}</button>`).join('')}</div></div>` : ''}
        </div></div></div>`;
      const g = $('.globe-bg', el); TBLogo.spinGlobe(g, { fast: false });
      body();
    };
    let pin = '';
    const body = () => {
      const b = $('#lgBody', el);
      if (who === 'family') b.innerHTML = `<form class="form" id="lgF" style="grid-template-columns:1fr">${field({ name: 'email', label: 'Email', type: 'email', req: true, attrs: 'autocomplete="username"' })}${field({ name: 'password', label: 'Password', type: 'password', req: true, attrs: 'autocomplete="current-password"' })}<button class="btn btn-block">Log in${icon('arrow')}</button><p class="small" style="margin:0"><a class="link" href="#/signup">New family? Create an account</a> · <a class="link" href="#" data-forgot>Forgot password</a></p></form>`;
      else {
        const staff = DB.all('staff');
        b.innerHTML = `<form class="form" id="lgS" style="grid-template-columns:1fr">${field({ name: 'staffId', label: 'Your name', type: 'select', opts: staff.map((s) => [s.id, s.name]) })}<div class="field"><label>PIN</label><div class="pin-dots" aria-live="polite">${[0, 1, 2, 3].map((i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div><div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((k) => `<button type="button" data-k="${k}" aria-label="${k === 'C' ? 'Clear' : k === 'OK' ? 'Log in' : k}">${k === 'C' ? icon('back') : k === 'OK' ? icon('check') : k}</button>`).join('')}</div></div><p class="small muted" style="margin:0;text-align:center">Or <a class="link" href="#" data-staff-email>log in with email and password</a></p></form>`;
      }
    };
    const done = (u) => { toast(`Welcome, ${esc(Logic.firstName(u.name))}`); go(query.next && !query.denied ? query.next : homeFor(u)); };
    el.addEventListener('click', async (e) => {
      const w = e.target.closest('[data-who]'); if (w) { who = w.dataset.who; pin = ''; $$('[data-who]', el).forEach((x) => x.setAttribute('aria-pressed', x === w)); body(); $('#lgBody', el).animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' }); }
      const d = e.target.closest('[data-demo]'); if (d) { const u = DB.all('users').find((x) => x.role === d.dataset.demo && (d.dataset.demo !== 'parent' || x.email === 'parent@tutorbook.example') && (d.dataset.demo !== 'student' || x.email === 'student@tutorbook.example')); DB.demoLogin(u.id); done(u); }
      const k = e.target.closest('[data-k]');
      if (k) {
        const v = k.dataset.k;
        if (v === 'C') pin = pin.slice(0, -1); else if (v === 'OK' || pin.length === 3) { if (v !== 'OK') pin += v; try { await DB.loginPin($('[name=staffId]', el).value, pin); done(DB.me()); return; } catch (er) { pin = ''; $('.pin-dots', el).animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 300 }); toast(er.message, 'err'); } } else pin += v;
        $$('.pin-dots i', el).forEach((x, i) => x.classList.toggle('on', i < pin.length));
      }
      if (e.target.closest('[data-staff-email]')) { e.preventDefault(); who = 'family'; body(); }
      if (e.target.closest('[data-forgot]')) { e.preventDefault(); toast(DB.mode === 'demo' ? 'In demo mode every password is "tutorbook".' : 'We have emailed you a reset link if that account exists.', 'info'); if (DB.mode === 'live') DB.call('forgot', { email: $('[name=email]', el).value }).catch(() => {}); }
    });
    el.addEventListener('submit', async (e) => { e.preventDefault(); const f = formData(e.target); try { await DB.login(f.email, f.password); done(DB.me()); } catch (er) { toast(er.message, 'err'); } });
    setTimeout(draw);
    if (DB.me() && !query.denied) setTimeout(() => go(homeFor(DB.me()), { replace: true }));
    return el;
  }, { area: 'login', title: 'Log in' });

  route('/logout', async () => { await DB.logout(); setTimeout(() => go('/login', { replace: true })); return '<div></div>'; }, { area: 'login', title: 'Logging out' });

  route('/signup', ({ query }) => {
    const el = document.createElement('div');
    el.innerHTML = `<div class="login"><div class="login-art"><div class="logo-stacked">${TBLogo.stacked({ fg: '#fff' })}</div><p>Create a family account to see lessons, homework and progress, and to pay invoices.</p></div><div class="login-form"><div><h1 style="font-size:34px">Create a family account</h1>
      <form class="form" style="grid-template-columns:1fr">${field({ name: 'parentName', label: 'Your name', req: true })}${field({ name: 'email', label: 'Email', type: 'email', req: true })}${field({ name: 'phone', label: 'Mobile', type: 'tel', req: true })}${field({ name: 'password', label: 'Password', type: 'password', req: true, hint: 'At least 8 characters', attrs: 'minlength="8" autocomplete="new-password"' })}${field({ name: 'childName', label: "Child's first name" })}${field({ name: 'year', label: 'Year group', type: 'select', opts: Site.YEARS })}${field({ name: 'ref', label: 'Referral code', value: query.ref || '' })}${field({ name: 'consent', label: 'I agree to the <a class="link" href="#/privacy">privacy notice</a>.', type: 'checkbox', req: true })}<button class="btn btn-block">Create account</button><p class="small" style="margin:0">Already have one? <a class="link" href="#/login">Log in</a></p></form></div></div></div>`;
    el.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity(); try { await DB.call('signup', formData(f)); toast('Account created'); go('/portal'); } catch (er) { toast(er.message, 'err'); } });
    return el;
  }, { area: 'login', title: 'Create an account' });

  /* ---------------- Shared helpers for portals ---------------- */
  const dateChip = (d) => { d = new Date(d); return `<span class="date-chip"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })}</span></span>`; };
  function lessonRow(l, { i = 0, showTutor = true, sub = '', extra = '' } = {}) {
    const live = Logic.isLiveNow(l);
    const tutor = DB.get('staff', l.tutorId);
    return `<div class="li" style="--i:${i}">${dateChip(l.start)}<span class="grow"><span class="t">${esc(Logic.lessonTitle(l))}</span><span class="s">${fmtDate(l.start, { weekday: 'short' })} ${fmtTime(l.start)} to ${fmtTime(l.end)} · ${l.mode === 'online' ? 'Online' : esc(l.room || 'Centre')}${showTutor && tutor ? ' · ' + esc(tutor.name) : ''}${l.topic ? ' · ' + esc(l.topic) : ''}${sub}</span></span>
      ${l.status === 'cancelled' ? '<span class="tag bad">Cancelled</span>' : live ? `<a class="btn btn-sm btn-sun" href="#/class/${l.id}">${icon('video')}Join</a>` : l.mode === 'online' && new Date(l.start) > Date.now() ? `<a class="btn btn-xs btn-ghost" href="#/class/${l.id}">Test my set-up</a>` : l.status === 'done' ? '<span class="tag ok">Done</span>' : ''}${extra}</div>`;
  }
  function chat(threadId, u, { height } = {}) {
    const el = document.createElement('div'); el.className = 'chatbox'; if (height) el.style.height = height;
    const t = DB.get('threads', threadId);
    const draw = () => {
      const ms = DB.where('messages', (m) => m.threadId === threadId).sort((a, b) => (a.at < b.at ? -1 : 1));
      const box = $('.msgs', el); const atBottom = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      el.querySelector('.msgs').innerHTML = ms.length ? ms.map((m) => { const from = DB.get('users', m.fromUser); const me = m.fromUser === u.id; return `<div class="msg ${me ? 'me' : ''}">${me ? '' : `<span class="who">${esc(from ? from.name : 'Someone')}</span>`}${esc(m.body).replace(/\n/g, '<br>')}${m.file ? `<br><a class="link" style="color:inherit" href="${esc(m.file.url)}" download="${esc(m.file.name)}">${icon('file')}${esc(m.file.name)}</a>` : ''}<time>${fmtDate(m.at, { day: 'numeric', month: 'short' })} ${fmtTime(m.at)}</time></div>`; }).join('') : TB.empty('No messages yet. Say hello.', 'chat');
      if (atBottom) { const b = $('.msgs', el); b.scrollTop = b.scrollHeight; }
    };
    el.innerHTML = `<div class="msgs" aria-live="polite"></div><form class="composer"><label class="sr" for="cm-${threadId}">Message</label><textarea id="cm-${threadId}" rows="1" placeholder="Write a message" required></textarea><label class="icon-btn" title="Attach a file" style="cursor:pointer">${icon('upload')}<input type="file" class="sr" data-file></label><button class="btn btn-sm" aria-label="Send">${icon('send')}</button></form>`;
    const send = async (body, file) => { await DB.put('messages', { threadId, fromUser: u.id, body, file, at: new Date().toISOString() }); (t.members || []).forEach((mid) => { const target = DB.all('users').find((x) => x.id === mid || x.staffId === mid); if (target && target.id !== u.id) notifyUser(target.id, `${u.name}: ${body.slice(0, 60)}`, isStaff(target) ? '#/staff/chat~' + threadId : '#/portal/messages'); }); };
    el.addEventListener('submit', async (e) => { e.preventDefault(); const ta = $('textarea', el); const v = ta.value.trim(); if (!v) return; ta.value = ''; await send(v); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.tagName === 'TEXTAREA') { e.preventDefault(); el.querySelector('form').requestSubmit(); } });
    el.addEventListener('change', (e) => { if (!e.target.matches('[data-file]')) return; const f = e.target.files[0]; if (!f) return; if (f.size > 2e6) { toast('Files over 2 MB need the live site.', 'err'); return; } const r = new FileReader(); r.onload = () => send('Shared a file', { name: f.name, url: r.result }); r.readAsDataURL(f); });
    const off = DB.on(() => { if (!el.isConnected) return off(); draw(); });
    setTimeout(() => { draw(); markSeen(u, threadId); });
    return el;
  }
  function weekStart(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  function monthCal(year, month, eventsFor) {
    const first = new Date(year, month, 1); const start = weekStart(first); const today = TB.isoDay(new Date());
    let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dh">${d}</div>`).join('');
    for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const k = TB.isoDay(d); h += `<div class="d ${k === today ? 'today' : ''} ${d.getMonth() !== month ? 'off' : ''}"><span class="n">${d.getDate()}</span>${eventsFor(k, d)}</div>`; if (i >= 34 && d.getMonth() !== month && d.getDay() === 0) break; }
    return `<div class="cal">${h}</div>`;
  }
  function icsFile({ title, start, end, desc = '', loc = '' }) {
    const f = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TutorBook//EN', 'BEGIN:VEVENT', 'UID:' + TB.uid('ev') + '@' + B.domain, 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(start), 'DTEND:' + f(end), 'SUMMARY:' + title, 'DESCRIPTION:' + desc.replace(/\n/g, '\\n'), 'LOCATION:' + loc, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  const stars = (n) => `<span class="stars-sm" aria-label="${n} stars">${icon('star').repeat(n)}</span>`;

  window.App = { shell() {}, page, isStaff, isManager, homeFor, lessonRow, dateChip, chat, weekStart, monthCal, icsFile, stars, countBadge, markSeen, NAVS };
})();

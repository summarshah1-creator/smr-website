/* TutorBook parent and student portal. */
(function () {
  'use strict';
  const { $, $$, esc, icon, toast, modal, route, go, field, formData, money, fmtDate, fmtTime, ago, avatar, empty, download } = TB;
  const B = window.BRAND, L = Logic;
  const P = (path, title, build, actions) => route(path, (ctx) => App.page('portal', { title: typeof title === 'function' ? title(ctx) : title, actions }, (body, u) => build(body, u, ctx)), { area: 'app', title: typeof title === 'string' ? title : 'Portal' });
  const kidsOf = (u) => (u.role === 'student' ? [DB.get('students', u.studentId)].filter(Boolean) : L.childrenOf(u.familyId));
  const isParent = (u) => u.role === 'parent';
  const short = (n) => String(n).replace(' (sample)', '');
  const SCORE = ['', 'Needs a lot of support', 'Getting there with help', 'Secure with a few slips', 'Confident', 'Excellent'];

  /* ---------- Home ---------- */
  P('/portal', (c) => 'Home', (body, u) => {
    const kids = kidsOf(u);
    const all = kids.flatMap((k) => L.lessonsFor(k.id));
    const up = L.upcoming([...new Map(all.map((l) => [l.id, l])).values()].sort((a, b) => (a.start < b.start ? -1 : 1)), 6);
    const live = up.find((l) => L.isLiveNow(l));
    const fam = DB.get('families', u.familyId);
    const due = isParent(u) ? DB.where('invoices', (i) => i.familyId === u.familyId && i.status !== 'paid') : [];
    const hw = DB.where('homework', (h) => kids.some((k) => h.studentIds.includes(k.id)) && new Date(h.due) > Date.now() - 864e5 * 2);
    const anns = DB.all('announcements').slice(-3).reverse();
    const recent = all.filter((l) => l.status === 'done').sort((a, b) => (a.start < b.start ? 1 : -1)).slice(0, 3);
    body.innerHTML = `
      ${live ? `<div class="panel" style="background:var(--plum);color:#fff;border:0;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="live-dot" style="color:#FF8A80">Live now</span><div style="flex:1;min-width:200px"><b style="font-size:19px">${esc(L.lessonTitle(live))}</b><div class="small" style="opacity:.8">${fmtTime(live.start)} to ${fmtTime(live.end)} with ${esc(L.staffName(live.tutorId))}</div></div><a class="btn btn-sun" href="#/class/${live.id}">${icon('video')}Join the lesson</a></div>` : ''}
      <div class="kpis">${u.role === 'student' ? `
        <div class="kpi purple" style="--i:0"><span>Points</span><b>${kids[0].points || 0}</b><small>${(kids[0].badges || []).length} badges</small></div>
        <div class="kpi" style="--i:1"><span>Attendance</span><b>${L.attendanceRate(kids[0].id) ?? '–'}%</b><small>this term</small></div>
        <div class="kpi sun" style="--i:2"><span>Homework due</span><b>${hw.filter((h) => !(h.subs || {})[kids[0].id]).length}</b><small>to hand in</small></div>
        <div class="kpi" style="--i:3"><span>Next lesson</span><b style="font-size:20px">${up[0] ? fmtDate(up[0].start, { weekday: 'short' }) + ' ' + fmtTime(up[0].start) : 'None booked'}</b><small>${up[0] ? esc(L.lessonTitle(up[0])) : ''}</small></div>` : `
        <div class="kpi purple" style="--i:0"><span>Next lesson</span><b style="font-size:20px">${up[0] ? fmtDate(up[0].start, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + fmtTime(up[0].start) : 'None booked'}</b><small>${up[0] ? esc(short(L.studentName(up[0].studentIds.find((s) => kids.some((k) => k.id === s))))) : ''}</small></div>
        <div class="kpi" style="--i:1"><span>To pay</span><b>${money(due.reduce((a, i) => a + i.total, 0))}</b><small>${due.length} invoice${due.length === 1 ? '' : 's'}</small></div>
        <div class="kpi sun" style="--i:2"><span>Homework this week</span><b>${hw.length}</b><small>across ${kids.length} child${kids.length === 1 ? '' : 'ren'}</small></div>
        <div class="kpi" style="--i:3"><span>Account credit</span><b>${money((fam && fam.credit) || 0)}</b><small>used on the next invoice</small></div>`}</div>
      <div class="cols-2-1"><div style="display:grid;gap:20px">
        <div class="panel"><div class="panel-h"><h2>Coming up</h2><a class="btn btn-xs btn-ghost" href="#/portal/lessons">All lessons</a></div>${up.length ? `<div class="list">${up.map((l, i) => App.lessonRow(l, { i })).join('')}</div>` : empty('No lessons booked.', 'calendar')}</div>
        <div class="panel"><div class="panel-h"><h2>After the last lessons</h2></div>${recent.length ? recent.map((l) => kids.filter((k) => l.studentIds.includes(k.id)).map((k) => `<div class="li"><span class="li-ic">${icon('file')}</span><span class="grow"><span class="t">${esc(short(k.name))}: ${esc(L.lessonTitle(l))}, ${fmtDate(l.start, { day: 'numeric', month: 'short' })}</span><span class="s" style="color:var(--text)">${esc(L.lessonSummary(l, k.id))}</span></span></div>`).join('')).join('') : empty('Notes appear here after each lesson.', 'file')}</div>
      </div><div style="display:grid;gap:20px">
        ${isParent(u) ? `<div class="panel"><h3>Your children</h3>${kids.map((k) => `<a class="li" href="#/portal/progress?s=${k.id}">${avatar(k.name)}<span class="grow"><span class="t">${esc(short(k.name))}</span><span class="s">${esc(k.year)} · ${(k.subjects || []).join(', ') || 'No subjects yet'}</span></span><span class="tag sun">${k.points || 0} pts</span></a>`).join('')}</div>` : ''}
        ${due.length ? `<div class="panel" style="border-color:var(--sun)"><h3>Invoice to pay</h3>${due.map((i) => `<div class="li"><span class="grow"><span class="t">${esc(i.number)}</span><span class="s">${money(i.total)} · due ${fmtDate(i.due)}</span></span><a class="btn btn-xs btn-sun" href="#/portal/billing">Pay</a></div>`).join('')}</div>` : ''}
        <div class="panel"><h3>Homework</h3>${hw.length ? hw.slice(0, 4).map((h) => `<a class="li" href="#/portal/homework"><span class="li-ic sun">${icon('book')}</span><span class="grow"><span class="t">${esc(h.title)}</span><span class="s">Due ${fmtDate(h.due, { weekday: 'short', day: 'numeric', month: 'short' })}</span></span></a>`).join('') : empty('Nothing set right now.', 'book')}</div>
        <div class="panel"><h3>From TutorBook</h3>${anns.map((a) => `<div class="li"><span class="grow"><span class="t">${esc(a.title)}</span><span class="s">${esc(a.body)}</span></span></div>`).join('') || empty('No news.', 'bell')}</div>
      </div></div>`;
  });

  /* ---------- Lessons ---------- */
  P('/portal/lessons', 'Lessons', (body, u, { query }) => {
    const kids = kidsOf(u);
    let view = query.v || 'list', kid = query.s || 'all';
    const draw = () => {
      const ls = kids.filter((k) => kid === 'all' || k.id === kid).flatMap((k) => L.lessonsFor(k.id).map((l) => ({ l, k })));
      const up = ls.filter(({ l }) => new Date(l.end) > Date.now() - 3600e3).sort((a, b) => (a.l.start < b.l.start ? -1 : 1));
      const past = ls.filter(({ l }) => new Date(l.end) <= Date.now() - 3600e3).sort((a, b) => (a.l.start < b.l.start ? 1 : -1));
      const now = new Date();
      body.innerHTML = `<div class="row">${kids.length > 1 ? `<div class="seg">${[['all', 'All children'], ...kids.map((k) => [k.id, short(k.name)])].map(([v, l]) => `<button data-kid="${v}" aria-pressed="${kid === v}">${esc(l)}</button>`).join('')}</div>` : ''}<div class="seg">${[['list', 'List'], ['cal', 'Calendar']].map(([v, l]) => `<button data-view="${v}" aria-pressed="${view === v}">${l}</button>`).join('')}</div></div>
        ${view === 'cal' ? `<div class="panel"><h2>${now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>${App.monthCal(now.getFullYear(), now.getMonth(), (k) => ls.filter(({ l }) => l.start.slice(0, 10) === k).map(({ l, k: kk }) => `<a class="ev ${l.status === 'cancelled' ? 'rose' : l.status === 'done' ? 'ok' : ''}" href="#/portal/lessons~${l.id}" title="${esc(L.lessonTitle(l))}">${fmtTime(l.start)} ${esc(short(kk.name).split(' ')[0])}</a>`).join(''))}</div>` : ''}
        <div class="panel"><div class="panel-h"><h2>Upcoming</h2><button class="btn btn-xs btn-ghost" data-ics>${icon('calendar')}Add all to my calendar</button></div>${up.length ? `<div class="list">${up.map(({ l, k }, i) => `<div id="${l.id}">${App.lessonRow(l, { i, sub: kids.length > 1 ? ' · ' + esc(short(k.name)) : '', extra: isParent(u) && l.status !== 'cancelled' ? `<button class="icon-btn" data-act="${l.id}" data-k="${k.id}" aria-label="Lesson options">${icon('settings')}</button>` : '' })}</div>`).join('')}</div>` : empty('No upcoming lessons.', 'calendar')}</div>
        <div class="panel"><h2>Past lessons</h2>${past.length ? `<div class="list">${past.slice(0, 30).map(({ l, k }, i) => { const a = (l.attendance || {})[k.id]; return `<button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit;--i:${i}" data-rep="${l.id}" data-k="${k.id}">${App.dateChip(l.start)}<span class="grow"><span class="t">${esc(L.lessonTitle(l))}${kids.length > 1 ? ' · ' + esc(short(k.name)) : ''}</span><span class="s">${esc(l.topic || '')}</span></span>${a ? `<span class="tag ${a === 'present' ? 'ok' : a === 'late' ? 'warn' : 'bad'}">${a}</span>` : ''}${icon('chev')}</button>`; }).join('')}</div>` : empty('No past lessons yet.', 'clock')}</div>`;
    };
    body.addEventListener('click', async (e) => {
      const k = e.target.closest('[data-kid]'); if (k) { kid = k.dataset.kid; draw(); }
      const v = e.target.closest('[data-view]'); if (v) { view = v.dataset.view; draw(); }
      const r = e.target.closest('[data-rep]'); if (r) { const l = DB.get('lessons', r.dataset.rep); const rec = DB.where('recordings', (x) => x.lessonId === l.id)[0]; modal({ title: L.lessonTitle(l), body: `<p class="muted">${fmtDate(l.start, { weekday: 'long', day: 'numeric', month: 'long' })}, ${fmtTime(l.start)} with ${esc(L.staffName(l.tutorId))}</p><p style="font-size:18px">${esc(L.lessonSummary(l, r.dataset.k))}</p>${rec ? `<a class="btn btn-sm" href="${esc(rec.url)}" target="_blank" rel="noopener">${icon('play')}Watch the recording</a>` : '<p class="small muted">No recording for this lesson.</p>'}` }); }
      if (e.target.closest('[data-ics]')) { const kidsL = kids.flatMap((k) => L.upcoming(L.lessonsFor(k.id))); const ev = kidsL.map((l) => App.icsFile({ title: 'TutorBook: ' + L.lessonTitle(l), start: l.start, end: l.end, loc: l.mode === 'online' ? location.origin + location.pathname + '#/class/' + l.id : B.contact.address }).split('\r\n').slice(3, -1).join('\r\n')); download('tutorbook-lessons.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TutorBook//EN', ...ev, 'END:VCALENDAR'].join('\r\n'), 'text/calendar'); toast('Calendar file downloaded'); }
      const a = e.target.closest('[data-act]'); if (a) lessonActions(DB.get('lessons', a.dataset.act), a.dataset.k, u, draw);
    });
    const off = DB.on(() => { if (!body.isConnected) return off(); });
    draw();
  });
  function lessonActions(l, kidId, u, after) {
    const hrs = (new Date(l.start) - Date.now()) / 3600e3;
    const late = hrs < B.money.cancelHours;
    const m = modal({ title: 'Lesson options', body: `<p><b>${esc(L.lessonTitle(l))}</b><br>${fmtDate(l.start, { weekday: 'long', day: 'numeric', month: 'long' })}, ${fmtTime(l.start)}</p>
      <div class="list"><button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-o="absent"><span class="li-ic sun">${icon('user')}</span><span class="grow"><span class="t">${esc(short(L.studentName(kidId)))} cannot come</span><span class="s">${late ? `Less than ${B.money.cancelHours} hours' notice, so this lesson is still charged.` : 'More than ' + B.money.cancelHours + " hours' notice, so it will not be charged."}</span></span></button>
      <button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-o="move"><span class="li-ic">${icon('calendar')}</span><span class="grow"><span class="t">Ask to move it</span><span class="s">Suggest a new time and the tutor will confirm.</span></span></button>
      <button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-o="ics"><span class="li-ic ok">${icon('calendar')}</span><span class="grow"><span class="t">Add to my calendar</span><span class="s">Saves a calendar file for your phone or laptop</span></span></button></div>` });
    m.el.addEventListener('click', async (e) => {
      const o = e.target.closest('[data-o]'); if (!o) return;
      if (o.dataset.o === 'ics') { TB.addToCalendar({ title: 'TutorBook: ' + L.lessonTitle(l), start: l.start, end: l.end, details: l.mode === 'online' ? 'Online lesson. Join from the parent app.' : 'At the centre.', location: l.mode === 'online' ? 'TutorBook online classroom' : (l.room || B.contact.address) }); m.close(); return; }
      if (o.dataset.o === 'absent') { if (!(await TB.confirmBox(late ? 'This lesson will still be charged. Mark as absent?' : 'Mark as absent? It will not be charged.'))) return; const att = Object.assign({}, l.attendance, { [kidId]: late ? 'absent-late' : 'absent-notice' }); const excused = (l.excused || []).concat(late ? [] : [kidId]); await DB.patch('lessons', l.id, { attendance: att, excused }); notifyUser(DB.all('users').find((x) => x.staffId === l.tutorId).id, `${short(L.studentName(kidId))} will miss ${L.lessonTitle(l)} on ${fmtDate(l.start)}`, '#/staff/timetable'); m.close(); toast('Thanks. The tutor has been told.'); after(); }
      if (o.dataset.o === 'move') { m.body.innerHTML = `<form class="form" style="grid-template-columns:1fr">${field({ name: 'when', label: 'Suggested day and time', req: true, ph: 'For example Thursday after 5pm' })}${field({ name: 'why', label: 'Reason (optional)' })}<button class="btn">Send request</button></form>`; m.body.addEventListener('submit', async (ev) => { ev.preventDefault(); const d = formData(ev.target); const tu = DB.all('users').find((x) => x.staffId === l.tutorId); await DB.put('tasks', { title: `Move ${short(L.studentName(kidId))}'s ${L.lessonTitle(l)} (${fmtDate(l.start)}) to: ${d.when}`, assignee: l.tutorId, due: TB.isoDay(new Date(Date.now() + 864e5)), status: 'todo', notes: d.why, from: u.id }); notifyUser(tu.id, `Move request from ${u.name}`, '#/staff/tasks'); m.close(); toast('Request sent to the tutor'); }); }
    });
  }

  /* ---------- Progress ---------- */
  P('/portal/progress', (c) => 'Progress', (body, u, { query }) => {
    const kids = kidsOf(u); let kid = query.s && kids.some((k) => k.id === query.s) ? query.s : kids[0] && kids[0].id;
    const draw = () => {
      const k = DB.get('students', kid); if (!k) { body.innerHTML = empty('No students on this account yet.', 'users'); return; }
      const pr = DB.where('progress', (p) => p.studentId === k.id).sort((a, b) => (a.date < b.date ? -1 : 1));
      const bySubj = {}; pr.forEach((p) => (bySubj[p.subject] = bySubj[p.subject] || []).push(p));
      const quizzes = L.lessonsFor(k.id).flatMap((l) => (l.activities || []).filter((a) => a.kind === 'quiz' && a.results && a.results[k.id]).map((a) => ({ l, a, r: a.results[k.id] })));
      const att = L.attendanceRate(k.id);
      const hw = DB.where('homework', (h) => h.studentIds.includes(k.id));
      const hwDone = hw.filter((h) => (h.subs || {})[k.id]).length;
      body.innerHTML = `${kids.length > 1 ? `<div class="seg">${kids.map((x) => `<button data-kid="${x.id}" aria-pressed="${x.id === kid}">${esc(short(x.name))}</button>`).join('')}</div>` : ''}
      <div class="kpis"><div class="kpi purple" style="--i:0"><span>Attendance</span><b>${att ?? '–'}%</b><small>of recorded lessons</small></div><div class="kpi" style="--i:1"><span>Homework handed in</span><b>${hwDone}/${hw.length}</b></div><div class="kpi sun" style="--i:2"><span>Points</span><b>${k.points || 0}</b><small>${(k.badges || []).length} badges</small></div><div class="kpi" style="--i:3"><span>Target</span><b style="font-size:16px;line-height:1.35">${esc(k.targets || 'Not set')}</b></div></div>
      <div class="cols">${Object.entries(bySubj).map(([s, arr]) => { const last = arr.slice(-8); const avg = (arr.slice(-5).reduce((a, p) => a + p.score, 0) / Math.min(5, arr.length)).toFixed(1); const topics = {}; arr.forEach((p) => (topics[p.topic] = p.score)); return `<div class="panel"><div class="panel-h"><h3>${esc(s)}</h3><span class="tag">${avg} / 5 recently</span></div><div class="bar-chart" aria-label="Last ${last.length} lesson scores">${last.map((p, i) => `<div class="b" title="${esc(p.topic)}: ${SCORE[p.score]}"><i style="height:${p.score * 20}%;--i:${i}" class="${p.score >= 4 ? '' : 'alt'}"></i>${fmtDate(p.date, { day: 'numeric', month: 'numeric' })}</div>`).join('')}</div>
        <h4 style="margin:16px 0 6px">By topic</h4>${Object.entries(topics).map(([t, sc]) => `<div style="margin-bottom:8px"><div class="row" style="justify-content:space-between;font-size:14px"><span>${esc(t)}</span><span class="muted">${SCORE[sc]}</span></div><div class="meter"><i style="width:${sc * 20}%;${sc < 3 ? 'background:var(--rose)' : ''}"></i></div></div>`).join('')}</div>`; }).join('') || `<div class="panel">${empty('Scores appear after the first lessons.', 'chart')}</div>`}</div>
      <div class="cols"><div class="panel"><h3>Live quiz results</h3>${quizzes.length ? quizzes.slice(-8).reverse().map(({ l, a, r }) => `<div class="li"><span class="li-ic sun">${icon('quiz')}</span><span class="grow"><span class="t">${esc(a.title)}</span><span class="s">${fmtDate(l.start)}</span></span><b>${r.score}/${r.of}</b></div>`).join('') : empty('No quizzes yet.', 'quiz')}</div>
        <div class="panel"><h3>Badges</h3><div class="row" style="gap:16px">${BADGES.map((b) => { const has = (k.badges || []).includes(b.key); return `<div style="display:grid;justify-items:center;gap:4px;width:84px;text-align:center"><span class="badge-ic ${has ? '' : 'off'}">${icon(b.icon)}</span><span class="small" style="${has ? 'font-weight:700' : 'color:var(--muted)'}">${b.label}</span></div>`; }).join('')}</div>
        <h4 style="margin:18px 0 6px">Recent points</h4>${(k.pointsLog || []).slice(-6).reverse().map((p) => `<div class="li"><span class="grow"><span class="t">${esc(p.why)}</span><span class="s">${ago(p.at)}</span></span><span class="tag sun">+${p.pts}</span></div>`).join('')}</div></div>
      <div class="row no-print"><button class="btn btn-sm btn-ghost" onclick="print()">${icon('download')}Print or save as PDF</button></div>`;
    };
    body.addEventListener('click', (e) => { const k = e.target.closest('[data-kid]'); if (k) { kid = k.dataset.kid; draw(); } });
    draw();
  });

  /* ---------- Homework ---------- */
  P('/portal/homework', 'Homework', (body, u) => {
    const kids = kidsOf(u);
    const draw = () => {
      const hw = DB.where('homework', (h) => kids.some((k) => h.studentIds.includes(k.id))).sort((a, b) => (a.due < b.due ? 1 : -1));
      body.innerHTML = `<div class="panel">${hw.length ? `<div class="list">${hw.map((h, i) => kids.filter((k) => h.studentIds.includes(k.id)).map((k) => { const s = (h.subs || {})[k.id]; const over = !s && new Date(h.due) < Date.now(); return `<div class="li" style="--i:${i}"><span class="li-ic ${s ? (s.status === 'marked' ? 'ok' : '') : over ? 'rose' : 'sun'}">${icon(s ? 'check' : 'book')}</span><span class="grow"><span class="t">${esc(h.title)}${kids.length > 1 ? ' · ' + esc(short(k.name)) : ''}</span><span class="s">${esc(h.details || '')}</span><span class="s">Due ${fmtDate(h.due, { weekday: 'short', day: 'numeric', month: 'short' })} · set by ${esc(L.staffName(h.tutorId))}</span>${s && s.mark != null ? `<span class="s" style="color:var(--ok);font-weight:700">Marked: ${esc(String(s.mark))}${s.feedback ? '. ' + esc(s.feedback) : ''}</span>` : ''}</span>${s ? `<span class="tag ${s.status === 'marked' ? 'ok' : ''}">${s.status === 'marked' ? 'Marked' : 'Handed in'}</span>` : over ? '<span class="tag bad">Late</span>' : ''}${u.role === 'student' && (!s || s.status !== 'marked') ? `<button class="btn btn-xs" data-sub="${h.id}" data-k="${k.id}">${s ? 'Edit' : 'Hand in'}</button>` : ''}</div>`; }).join('')).join('')}</div>` : empty('No homework yet.', 'book')}</div>`;
    };
    body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sub]'); if (!b) return;
      const h = DB.get('homework', b.dataset.sub); const cur = (h.subs || {})[b.dataset.k] || {};
      const m = modal({ title: 'Hand in: ' + h.title, body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'text', label: 'Your answers or a note for your tutor', type: 'textarea', value: cur.text || '' })}<div class="field"><label for="hwf">Photo or file of your work</label><input id="hwf" type="file" name="file" accept="image/*,.pdf,.doc,.docx"><small>Take a photo of your page on a phone. Up to 2 MB in demo mode.</small></div><button class="btn">${icon('upload')}Hand in</button></form>` });
      m.body.addEventListener('submit', async (ev) => {
        ev.preventDefault(); const f = ev.target; const file = f.file.files[0];
        const save = async (fileData) => { const subs = Object.assign({}, h.subs, { [b.dataset.k]: { text: f.text.value, file: fileData || cur.file, at: new Date().toISOString(), status: 'submitted' } }); await DB.patch('homework', h.id, { subs }); if (!cur.at) await L.award(b.dataset.k, new Date(h.due) > Date.now() ? 15 : 5, 'Homework handed in'); const tu = DB.all('users').find((x) => x.staffId === h.tutorId); tu && notifyUser(tu.id, `${short(L.studentName(b.dataset.k))} handed in ${h.title}`, '#/staff/marking'); m.close(); toast('Handed in. Points added.'); draw(); };
        if (file) { if (file.size > 2e6) return toast('That file is over 2 MB.', 'err'); const r = new FileReader(); r.onload = () => save({ name: file.name, url: r.result }); r.readAsDataURL(file); } else save();
      });
    });
    draw();
  });

  /* ---------- Messages ---------- */
  P('/portal/messages', 'Messages', (body, u) => {
    const kids = kidsOf(u);
    let cur = null;
    const draw = () => {
      const ts = DB.where('threads', (t) => t.kind === 'parent' && (t.members || []).includes(u.id));
      cur = cur || (ts[0] && ts[0].id);
      body.innerHTML = `<div class="inbox"><div class="panel" style="padding:8px"><div class="row" style="padding:8px"><b style="flex:1">Conversations</b><button class="btn btn-xs" data-new>${icon('plus')}New</button></div>${ts.map((t) => { const last = DB.where('messages', (m) => m.threadId === t.id).pop(); return `<button class="ib-item" aria-current="${t.id === cur}" data-t="${t.id}">${avatar(t.name, 'sm')}<span class="grow" style="min-width:0"><b style="display:block">${esc(t.name)}</b><span class="small muted" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${last ? esc(last.body) : 'No messages yet'}</span></span></button>`; }).join('') || empty('No conversations yet.', 'chat')}</div><div class="panel" id="thr"></div></div>`;
      if (cur) $('#thr', body).appendChild(App.chat(cur, u)); else $('#thr', body).innerHTML = empty('Start a conversation with your tutor.', 'chat');
    };
    body.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-t]'); if (t) { cur = t.dataset.t; draw(); }
      if (e.target.closest('[data-new]')) {
        const tutors = [...new Set(kids.flatMap((k) => DB.where('groups', (g) => g.studentIds.includes(k.id)).map((g) => g.tutorId)))];
        const m = modal({ title: 'New conversation', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'tutor', label: 'With', type: 'select', opts: [...tutors.map((id) => [id, L.staffName(id)]), ['office', 'The TutorBook office']] })}${field({ name: 'kid', label: 'About', type: 'select', opts: kids.map((k) => [k.id, short(k.name)]) })}<button class="btn">Start</button></form>` });
        m.body.addEventListener('submit', async (ev) => { ev.preventDefault(); const d = formData(ev.target); const staffUser = d.tutor === 'office' ? DB.all('users').find((x) => x.role === 'owner') : DB.all('users').find((x) => x.staffId === d.tutor); const t2 = await DB.put('threads', { kind: 'parent', name: short(L.studentName(d.kid)) + ': ' + (d.tutor === 'office' ? 'Office' : L.staffName(d.tutor)), members: [u.id, staffUser.id], familyId: u.familyId, studentId: d.kid }); cur = t2.id; m.close(); draw(); });
      }
    });
    draw();
  });

  /* ---------- Billing ---------- */
  P('/portal/billing', 'Billing', (body, u) => {
    if (!isParent(u)) { body.innerHTML = `<div class="panel">${empty('Billing is in the parent account.', 'card')}</div>`; return; }
    const draw = () => {
      const inv = DB.where('invoices', (i) => i.familyId === u.familyId).sort((a, b) => (a.month < b.month ? 1 : -1));
      const fam = DB.get('families', u.familyId);
      body.innerHTML = `<div class="kpis"><div class="kpi purple"><span>To pay now</span><b>${money(inv.filter((i) => i.status !== 'paid').reduce((a, i) => a + i.total, 0))}</b></div><div class="kpi"><span>Account credit</span><b>${money(fam.credit || 0)}</b></div><div class="kpi sun"><span>Payment method</span><b style="font-size:18px">${fam.dd ? 'Direct Debit' : fam.card ? 'Card ending ' + esc(fam.card) : 'Not set up'}</b></div></div>
      <div class="cols-2-1"><div class="panel"><h2>Invoices</h2>${inv.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Invoice</th><th>Month</th><th class="r">Total</th><th>Status</th><th></th></tr></thead><tbody>${inv.map((i) => `<tr><td><button class="link" style="border:0;background:none;cursor:pointer;font:inherit;font-weight:700;color:var(--purple)" data-view="${i.id}">${esc(i.number)}</button></td><td>${new Date(i.month + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</td><td class="r">${money(i.total)}</td><td><span class="tag ${i.status === 'paid' ? 'ok' : i.status === 'overdue' ? 'bad' : 'warn'}">${i.status}</span></td><td>${i.status !== 'paid' ? `<button class="btn btn-xs btn-sun" data-pay="${i.id}">Pay</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty('No invoices yet.', 'card')}</div>
        <div class="panel"><h3>Pay automatically</h3><p class="small">Set up a Direct Debit and each monthly invoice is collected on the 7th. You get the invoice first and can query anything before it is taken.</p>${fam.dd ? `<p class="tag ok">${icon('check')}Direct Debit active</p><button class="btn btn-xs btn-ghost" data-dd="off">Cancel Direct Debit</button>` : `<button class="btn btn-sm" data-dd="on">${icon('pound')}Set up Direct Debit</button>`}<p class="small muted" style="margin-top:12px">${DB.mode === 'demo' ? 'Demo mode: nothing is charged and no bank details are taken.' : 'Payments are handled by Stripe. TutorBook never sees your card or bank details.'}</p></div></div>`;
    };
    const viewInv = (i) => modal({ title: 'Invoice ' + i.number, wide: true, body: `<div class="tbl-wrap"><table class="tbl"><tbody>${i.lines.map((l) => `<tr><td>${esc(l.desc)}</td><td class="r nowrap">${money(l.amount)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="r"><b>${money(i.total)}</b></td></tr></tbody></table></div><p class="small muted">Prices on this invoice use the example rates in demo mode.</p>`, actions: `<button class="btn btn-sm btn-ghost" onclick="print()">${icon('download')}Print</button>` });
    body.addEventListener('click', async (e) => {
      const v = e.target.closest('[data-view]'); if (v) viewInv(DB.get('invoices', v.dataset.view));
      const p = e.target.closest('[data-pay]'); if (p) { const i = DB.get('invoices', p.dataset.pay); if (!(await TB.confirmBox(`Pay ${money(i.total)} for ${i.number}?${DB.mode === 'demo' ? ' (Demo: nothing is charged.)' : ''}`, { ok: 'Pay ' + money(i.total) }))) return; const r = await DB.call('payInvoice', { id: i.id }); if (r.url) { location.href = r.url; return; } toast('Paid. Thank you.'); draw(); }
      const d = e.target.closest('[data-dd]'); if (d) { if (d.dataset.dd === 'on') { if (DB.mode === 'live') { const r = await DB.call('ddSetup', {}); if (r.url) location.href = r.url; return; } await DB.patch('families', u.familyId, { dd: true }); toast('Direct Debit set up (demo)'); } else { if (!(await TB.confirmBox('Cancel the Direct Debit?'))) return; await DB.patch('families', u.familyId, { dd: false }); } draw(); }
    });
    draw();
  });

  /* ---------- Family, consents, data ---------- */
  P('/portal/family', 'Family and consents', (body, u) => {
    if (!isParent(u)) { body.innerHTML = `<div class="panel">${empty('Ask a parent to change these.', 'lock')}</div>`; return; }
    const draw = () => {
      const fam = DB.get('families', u.familyId); const kids = L.childrenOf(u.familyId); const c = fam.consents || {};
      body.innerHTML = `<div class="cols"><div class="panel"><div class="panel-h"><h2>Children</h2><button class="btn btn-xs" data-kid="new">${icon('plus')}Add a child</button></div>${kids.map((k) => `<button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-kid="${k.id}">${avatar(k.name)}<span class="grow"><span class="t">${esc(k.name)}</span><span class="s">${esc(k.year)} · ${esc(k.school || '')}${k.medical ? ' · medical notes on file' : ''}</span></span>${icon('edit')}</button>`).join('')}</div>
        <div class="panel"><h2>Collection</h2><p class="small muted">Adults who can collect from the centre. Staff check this list.</p><form id="pick" class="form" style="grid-template-columns:1fr">${field({ name: 'pickup', label: 'Names and relationship, one per line', type: 'textarea', value: fam.pickup || u.name + ' (parent)' })}<button class="btn btn-sm">Save list</button></form></div></div>
      <div class="cols"><div class="panel"><h2>Consents</h2><p class="small muted">Change these at any time. Each change is logged with the date.</p>${[['recording', 'Lesson recordings', 'Online lessons can be recorded so your child can watch them back. Kept for 90 days.'], ['photos', 'Photos on social media', 'TutorBook may share photos of your child on Instagram, TikTok and the website.'], ['marketing', 'Term updates by email', 'News about courses and holiday programmes.']].map(([k, t, d]) => `<label class="li" style="cursor:pointer"><span class="grow"><span class="t">${t}</span><span class="s">${d}</span></span><input type="checkbox" class="switch" data-c="${k}" ${c[k] ? 'checked' : ''} aria-label="${t}"></label>`).join('')}${(fam.consentLog || []).length ? `<details style="margin-top:10px"><summary class="small">Change history</summary>${fam.consentLog.slice(-10).reverse().map((x) => `<div class="small muted">${fmtDate(x.at)} ${fmtTime(x.at)}: ${x.k} ${x.v ? 'given' : 'withdrawn'}</div>`).join('')}</details>` : ''}</div>
        <div class="panel"><h2>Your data</h2><p class="small">Download everything we hold about your family, or ask us to delete it. We reply within one month, as UK GDPR requires.</p><div class="row"><button class="btn btn-sm btn-ghost" data-export>${icon('download')}Download my data</button><button class="btn btn-sm btn-ghost" data-erase style="color:var(--bad)">${icon('trash')}Ask to delete my data</button></div></div></div>`;
    };
    body.addEventListener('change', async (e) => { const k = e.target.dataset.c; if (!k) return; const fam = DB.get('families', u.familyId); await DB.patch('families', fam.id, { consents: Object.assign({}, fam.consents, { [k]: e.target.checked }), consentLog: (fam.consentLog || []).concat({ k, v: e.target.checked, at: new Date().toISOString(), by: u.id }) }); toast('Saved'); draw(); });
    body.addEventListener('submit', async (e) => { if (e.target.id !== 'pick') return; e.preventDefault(); await DB.patch('families', u.familyId, { pickup: formData(e.target).pickup }); toast('Collection list saved'); });
    body.addEventListener('click', async (e) => {
      const kb = e.target.closest('[data-kid]');
      if (kb) { const k = kb.dataset.kid === 'new' ? { familyId: u.familyId, name: '', year: 'Year 7', points: 0, badges: [], subjects: [] } : DB.get('students', kb.dataset.kid); const m = modal({ title: k.id ? 'Edit ' + k.name : 'Add a child', body: `<form class="form">${field({ name: 'name', label: 'Name', value: k.name, req: true })}${field({ name: 'year', label: 'Year group', type: 'select', opts: Site.YEARS, value: k.year })}${field({ name: 'school', label: 'School', value: k.school || '' })}${field({ name: 'dob', label: 'Date of birth', type: 'date', value: k.dob || '' })}${field({ name: 'medical', label: 'Medical needs or allergies', type: 'textarea', value: k.medical || '', full: true })}${field({ name: 'sen', label: 'SEN or learning needs', type: 'textarea', value: k.sen || '', full: true })}<div class="actions"><button class="btn">Save</button></div></form>` }); m.body.addEventListener('submit', async (ev) => { ev.preventDefault(); await DB.put('students', Object.assign({}, k, formData(ev.target))); m.close(); toast('Saved'); draw(); }); }
      if (e.target.closest('[data-export]')) { const fam = DB.get('families', u.familyId); const kids = L.childrenOf(fam.id); const ids = kids.map((k) => k.id); const out = { family: fam, users: DB.where('users', (x) => x.familyId === fam.id).map(({ password, pin, ...r }) => r), students: kids, lessons: DB.where('lessons', (l) => l.studentIds.some((s) => ids.includes(s))).map((l) => ({ start: l.start, title: L.lessonTitle(l), attendance: Object.fromEntries(Object.entries(l.attendance || {}).filter(([k]) => ids.includes(k))) })), progress: DB.where('progress', (p) => ids.includes(p.studentId)), homework: DB.where('homework', (h) => h.studentIds.some((s) => ids.includes(s))), invoices: DB.where('invoices', (i) => i.familyId === fam.id), messages: DB.where('messages', (m) => DB.where('threads', (t) => t.familyId === fam.id).some((t) => t.id === m.threadId)) }; download('tutorbook-my-data.json', JSON.stringify(out, null, 2), 'application/json'); }
      if (e.target.closest('[data-erase]')) { if (!(await TB.confirmBox('Send a request to delete your family\'s data? TutorBook will confirm before anything is deleted, and keeps payment and safeguarding records as the law requires.', { ok: 'Send request', danger: true }))) return; await DB.call('enquiry', { kind: 'gdpr-erasure', name: u.name, email: u.email, familyId: u.familyId, message: 'Erasure request from the parent portal' }); toast('Request sent. We will reply within one month.'); }
    });
    draw();
  });

  P('/portal/refer', 'Refer a friend', (body, u) => {
    const fam = DB.get('families', u.familyId) || {};
    const link = location.origin + location.pathname + '#/signup?ref=' + fam.referralCode;
    const referred = DB.where('families', (f) => f.referredBy === fam.id);
    const txt = `We use TutorBook for tuition and rate them. Use my code ${fam.referralCode} when you book a free trial and we both get ${money(B.money.referralCredit)} off: ${link}`;
    body.innerHTML = `<div class="panel center" style="text-align:center;padding:36px 20px"><span class="badge-ic" style="width:72px;height:72px">${icon('gift')}</span><h2 style="margin-top:12px">Your code: <span style="font-family:var(--f-m);color:var(--purple)">${esc(fam.referralCode || '')}</span></h2><p>When a family you refer starts lessons, you both get ${money(B.money.referralCredit)} off your next invoice.</p><div class="row c">${navigator.share ? `<button class="btn" data-share>${icon('send')}Share with a friend</button>` : ''}<button class="btn btn-ghost" data-copy="${esc(txt)}">${icon('copy')}Copy message and link</button></div></div>
      <div class="cols"><div class="panel"><h3>Or let us invite them</h3><p class="small muted">Only if your friend has said we can get in touch. We mention your name and code.</p><form class="form" id="refF" style="grid-template-columns:1fr">${field({ name: 'friendName', label: "Friend's name", req: true })}${field({ name: 'friendPhone', label: "Friend's phone or email", req: true })}${field({ name: 'message', label: 'Anything we should know?', type: 'textarea', ph: 'For example Year 9, needs help with Maths' })}${field({ name: 'consent', label: 'My friend has agreed that TutorBook can contact them.', type: 'checkbox', req: true })}<button class="btn">${icon('send')}Send to TutorBook</button></form></div>
      <div class="panel"><h3>Families you referred</h3>${referred.length ? referred.map((f) => `<div class="li"><span class="grow"><span class="t">${esc(f.parentName)}</span><span class="s">Joined ${fmtDate(f.createdAt)}</span></span><span class="tag ok">${money(B.money.referralCredit)} credit</span></div>`).join('') : empty('No referrals yet.', 'users')}</div></div>`;
    body.addEventListener('click', (e) => { if (e.target.closest('[data-share]')) navigator.share({ title: 'TutorBook', text: txt }).catch(() => {}); });
    body.addEventListener('submit', async (e) => {
      if (e.target.id !== 'refF') return; e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity();
      const d = formData(f); try { await DB.call('enquiry', { kind: 'referral', name: u.name, email: u.email, familyId: u.familyId, ref: fam.referralCode, ...d }); } catch (er) { toast(er.message, 'err'); return; }
      f.outerHTML = `<div class="out pop-in"><h3>Thank you</h3><p style="margin:0">We will get in touch with ${esc(d.friendName)} and let you know if they join.</p></div>`;
    });
  });

  /* ---------- Contact the office: every request lands in the admin forms inbox ---------- */
  P('/portal/contact', 'Contact the office', (body, u) => {
    const kids = kidsOf(u); let sent = false;
    const draw = () => {
    const mine = DB.where('enquiries', (e) => e.userId === u.id).sort((a, b) => ((a.at || '') < (b.at || '') ? 1 : -1));
    body.innerHTML = `<div class="cols-2-1"><div class="panel"><h2>Send the office a request</h2><p class="small muted">For lesson changes, billing questions, feedback or anything else. It goes straight to the office inbox and we reply within one working day. For a quick word with your tutor, use Messages.</p>
      <form class="form" id="pcF">${field({ name: 'topic', label: 'What is it about?', type: 'select', opts: ['Changing lessons or days', 'Billing or a payment', 'An order or booking', 'Feedback', 'A complaint', 'Something else'], full: true })}${kids.length ? field({ name: 'child', label: 'Which child?', type: 'select', opts: [['', 'Not about one child'], ...kids.map((k) => [short(k.name), short(k.name)])] }) : ''}${field({ name: 'reply', label: 'How should we reply?', type: 'select', opts: ['In the app and by email', 'Phone call', 'Text message'] })}${field({ name: 'message', label: 'Message', type: 'textarea', req: true, full: true })}<div class="actions"><button class="btn">${icon('send')}Send</button></div></form>${sent ? `<div class="out pop-in" style="margin-top:12px"><h3>Sent</h3><p style="margin:0">The office has your request and will reply within one working day.</p></div>` : ''}</div>
      <div class="panel"><h3>Your recent requests</h3>${mine.length ? mine.slice(0, 8).map((e) => `<div class="li"><span class="li-ic">${icon('mail')}</span><span class="grow"><span class="t">${esc(e.topic || e.kind)}</span><span class="s">${fmtDate(e.at)} · ${e.status === 'done' || e.status === 'archived' ? 'Dealt with' : e.status === 'new' ? 'Sent' : 'Being looked at'}</span></span></div>`).join('') : empty('Nothing sent yet.', 'mail')}</div></div>`;
    };
    draw();
    body.addEventListener('submit', async (e) => {
      if (e.target.id !== 'pcF') return; e.preventDefault(); const f = e.target; if (!f.checkValidity()) return f.reportValidity();
      const d = formData(f); const fam = DB.get('families', u.familyId) || {};
      try { await DB.call('enquiry', { kind: 'portal', name: u.name, email: u.email, phone: fam.phone || '', familyId: u.familyId, ...d }); } catch (er) { toast(er.message, 'err'); return; }
      sent = true; draw();
    });
  });

  /* ---------- Student: revise (flashcards + practice quizzes) ---------- */
  P('/portal/revise', 'Revise', (body, u) => {
    const draw = () => {
      body.innerHTML = `<div class="cols"><div class="panel"><h2>Flashcards</h2>${DB.all('decks').map((d) => `<button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-deck="${d.id}"><span class="li-ic sun">${icon('cards')}</span><span class="grow"><span class="t">${esc(d.title)}</span><span class="s">${d.cards.length} cards · ${d.subject} ${d.level}</span></span>${icon('arrow')}</button>`).join('')}</div>
        <div class="panel"><h2>Practice quizzes</h2>${DB.all('quizzes').map((q) => `<button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit" data-quiz="${q.id}"><span class="li-ic">${icon('quiz')}</span><span class="grow"><span class="t">${esc(q.title)}</span><span class="s">${q.questions.length} questions</span></span>${icon('arrow')}</button>`).join('')}</div></div>`;
    };
    body.addEventListener('click', (e) => {
      const d = e.target.closest('[data-deck]'); if (d) flashDeck(DB.get('decks', d.dataset.deck), u);
      const q = e.target.closest('[data-quiz]'); if (q) runQuiz(DB.get('quizzes', q.dataset.quiz), u, { timed: false });
    });
    draw();
  });
  function flashDeck(deck, u) {
    let order = deck.cards.map((_, i) => i), i = 0, known = 0;
    const m = modal({ title: deck.title, wide: true, body: '' });
    const show = () => {
      if (i >= order.length) { m.body.innerHTML = `<div class="out"><h3>${known} of ${deck.cards.length} known</h3><div class="row c"><button class="btn btn-sm" data-again>Go again with the ones I didn't know</button></div></div>`; if (u.studentId && known) L.award(u.studentId, known, 'Flashcards practice'); return; }
      const c = deck.cards[order[i]];
      m.body.innerHTML = `<p class="small muted center" style="text-align:center">Card ${i + 1} of ${order.length}. Tap to turn over.</p><div class="flash" tabindex="0" role="button" aria-label="Turn card"><div class="flash-in"><div class="flash-face">${esc(c.f)}</div><div class="flash-face back">${esc(c.b)}</div></div></div><div class="row c" style="margin-top:18px"><button class="btn btn-ghost" data-k="0">${icon('close')}Still learning</button><button class="btn btn-ok" data-k="1">${icon('check')}I knew it</button></div>`;
    };
    const missed = [];
    m.body.addEventListener('click', (e) => {
      if (e.target.closest('.flash')) e.target.closest('.flash').classList.toggle('flip');
      const k = e.target.closest('[data-k]'); if (k) { if (k.dataset.k === '1') known++; else missed.push(order[i]); i++; show(); }
      if (e.target.closest('[data-again]')) { order = missed.splice(0); i = 0; known = 0; if (!order.length) order = deck.cards.map((_, j) => j); show(); }
    });
    m.body.addEventListener('keydown', (e) => { if (e.key === ' ' && e.target.closest('.flash')) { e.preventDefault(); e.target.closest('.flash').classList.toggle('flip'); } });
    show();
  }
  function runQuiz(q, u, { timed = false, minutes = 0, onDone } = {}) {
    let i = 0, score = 0, ends = timed ? Date.now() + minutes * 60e3 : 0, answers = [];
    const m = modal({ title: q.title, wide: true, body: '' });
    let iv;
    const finish = async () => {
      clearInterval(iv);
      const pct = Math.round(score / q.questions.length * 100);
      m.body.innerHTML = `<div class="out"><div style="font:700 56px/1 var(--f-d)">${score}/${q.questions.length}</div><p>${pct}%${timed ? ' in a timed mock' : ''}</p></div><h4>Check your answers</h4>${q.questions.map((x, j) => `<div class="li"><span class="li-ic ${answers[j] === x.a ? 'ok' : 'rose'}">${icon(answers[j] === x.a ? 'check' : 'close')}</span><span class="grow"><span class="t">${esc(x.q)}</span><span class="s">Answer: ${esc(x.opts[x.a])}${x.explain ? '. ' + esc(x.explain) : ''}</span></span></div>`).join('')}`;
      if (u.studentId) { await L.award(u.studentId, score * 5, (timed ? 'Mock exam: ' : 'Practice quiz: ') + q.title); if (timed) await DB.put('reports', { kind: 'mock', studentId: u.studentId, quizId: q.id, title: q.title, score, of: q.questions.length, at: new Date().toISOString(), answers }); }
      onDone && onDone();
    };
    const ask = () => {
      if (i >= q.questions.length) return finish();
      const x = q.questions[i];
      m.body.innerHTML = `<div class="row" style="justify-content:space-between"><span class="small muted">Question ${i + 1} of ${q.questions.length}</span>${timed ? '<span class="tag sun" id="qt"></span>' : ''}</div><div class="progress-bar" style="margin:8px 0 18px"><i style="width:${i / q.questions.length * 100}%"></i></div><h3 style="font-size:24px">${esc(x.q)}</h3><div class="quiz-opts" style="max-width:none">${x.opts.map((o, k) => `<button class="quiz-opt" data-o="${k}">${esc(o)}</button>`).join('')}</div>`;
    };
    m.body.addEventListener('click', (e) => {
      const b = e.target.closest('.quiz-opt'); if (!b || b.disabled) return;
      const x = q.questions[i]; const k = +b.dataset.o; answers[i] = k; $$('.quiz-opt', m.body).forEach((y) => (y.disabled = true));
      if (timed) { if (k === x.a) score++; i++; setTimeout(ask, 200); return; }
      if (k === x.a) { score++; b.classList.add('right'); } else { b.classList.add('wrong'); $$('.quiz-opt', m.body)[x.a].classList.add('right'); }
      setTimeout(() => { i++; ask(); }, x.explain && k !== x.a ? 1600 : 900);
    });
    if (timed) iv = setInterval(() => { const left = ends - Date.now(); const t = $('#qt', m.body); if (left <= 0) { toast('Time is up'); finish(); } else if (t) t.textContent = `${Math.floor(left / 60e3)}:${String(Math.floor(left / 1e3) % 60).padStart(2, '0')} left`; }, 500);
    ask();
  }

  P('/portal/mocks', 'Mock exams', (body, u) => {
    const draw = () => {
      const mine = DB.where('reports', (r) => r.kind === 'mock' && r.studentId === u.studentId).sort((a, b) => (a.at < b.at ? 1 : -1));
      body.innerHTML = `<div class="panel"><h2>Sit a mock</h2><p class="small muted">Timed, marked straight away, and your results go to your tutor and parent.</p><div class="list">${DB.all('quizzes').map((q) => `<div class="li"><span class="li-ic plum">${icon('timer')}</span><span class="grow"><span class="t">${esc(q.title)}</span><span class="s">${q.questions.length} questions · ${Math.max(3, q.questions.length * 1.5)} minutes</span></span><button class="btn btn-xs" data-mock="${q.id}">Start</button></div>`).join('')}</div></div>
      <div class="panel"><h2>Your results</h2>${mine.length ? mine.map((r) => `<div class="li"><span class="grow"><span class="t">${esc(r.title)}</span><span class="s">${fmtDate(r.at)} ${fmtTime(r.at)}</span></span><b>${r.score}/${r.of}</b><span class="tag ${r.score / r.of >= .7 ? 'ok' : r.score / r.of >= .5 ? 'warn' : 'bad'}">${Math.round(r.score / r.of * 100)}%</span></div>`).join('') : empty('No mocks taken yet.', 'timer')}</div>`;
    };
    body.addEventListener('click', async (e) => { const b = e.target.closest('[data-mock]'); if (!b) return; const q = DB.get('quizzes', b.dataset.mock); if (!(await TB.confirmBox(`Start "${q.title}"? The timer starts straight away and you cannot pause it.`, { ok: 'Start the mock' }))) return; runQuiz(q, u, { timed: true, minutes: Math.max(3, q.questions.length * 1.5), onDone: draw }); });
    draw();
  });

  P('/portal/recordings', 'Recordings', (body, u) => {
    const kids = kidsOf(u); const ids = kids.map((k) => k.id);
    const recs = DB.where('recordings', (r) => { const l = DB.get('lessons', r.lessonId); return l && l.studentIds.some((s) => ids.includes(s)); });
    body.innerHTML = `<div class="panel">${recs.length ? recs.map((r) => { const l = DB.get('lessons', r.lessonId); return `<div class="li"><span class="li-ic plum">${icon('play')}</span><span class="grow"><span class="t">${esc(L.lessonTitle(l))}</span><span class="s">${fmtDate(l.start)} · ${r.minutes || '?'} min${r.transcript ? ' · transcript' : ''}</span></span><a class="btn btn-xs" href="${esc(r.url)}" target="_blank" rel="noopener">Watch</a></div>`; }).join('') : empty('Recordings of online lessons appear here once your tutor records one. They need the live site with Daily connected, and your parent\'s consent.', 'record')}</div>`;
  });

  window.Portal = { runQuiz, flashDeck };
})();

/* Luton Community Hub: organisation features (loaded before app.js, registers through window.LCH_EXT)
   Set up your organisation · organisation pages · badges · reminders · cold weather alerts for organisations ·
   Luton in numbers · Partner up · bid checklists · share everywhere · volunteer hours & certificate templates ·
   listing languages · accessibility details · invite an organisation · seasonal packs.
   Audience: community organisers, charities, mosques, schools and groups (their staff and volunteers). */
(window.LCH_EXT = window.LCH_EXT || []).push(L => {
'use strict';
const { V, XQ, ADMIN_LABEL, SECTIONS, ALL, META, TOOL, H, store, esc, ic, tic, back, modal, closeModal, toast, needAcct, slug, okUrl, ISO, TODAY } = L;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LIVE_BASE = 'https://hub.smrdigital.co.uk/';
const LIVE = /(^|\.)smrdigital\.co\.uk$/.test(location.hostname);
const DAY = 864e5, now = () => Date.now();
const fmtDate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(d).getFullYear() !== TODAY.getFullYear() ? 'numeric' : undefined });
const ago = ts => { const d = Math.floor((now() - ts) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 31 ? `${d} days ago` : fmtDate(ts); };
const prof = () => L.profile, myId = () => prof()?.orgId || '';
const SVG = { bell: 'M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.9 1.9 0 003.4 0', share: 'M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v13', check: 'M5 12.5l4.5 4.5L19 7', x: 'M6 6l12 12M18 6L6 18', globe: 'M12 21a9 9 0 110-18 9 9 0 010 18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18', link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', hand: 'M7 11V7a2 2 0 014 0v4m0-1V5a2 2 0 014 0v6m0-2a2 2 0 014 0v5a7 7 0 01-7 7h-1a7 7 0 01-6-3l-3-5a2 2 0 013-2l2 2', clock: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 7v5l3 2', info: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 11v5M12 8h.01', print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2', snow: 'M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7M9 4l3 2 3-2M9 20l3-2 3 2', copyl: 'M8 4h10v14H8zM5 7v13h10' };
const si = (n, c = '') => `<svg class="si ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SVG[n]}"/></svg>`;
const ex = '<span class="tag ex">Example</span>';
const closeX = `<button class="ib" data-close aria-label="Close">${ic('x')}</button>`;
const copyBtn = (sel, t = 'Copy') => `<button class="btn s sm" data-copy="${sel}">${ic('copy')} ${t}</button>`;
const sub = (kind, data, msg, ok) => L.submit(kind, data, msg, ok);
const pubAct = (orgId, what) => { if (!orgId) return; const a = store.get('pubact', {}); a[orgId] = { at: now(), what }; store.set('pubact', a); };

/* ---------------- navigation & icons ---------------- */
Object.assign(TOOL, { setup: ['circle', 'g', 'b', 'check2'], reminders: ['square', 'o', 'b', 'clock'], hours: ['hex', 'g', 'y', 'clock'], numbers: ['square', 'b', 'y', 'chart'], partners: ['hex', 'm', 'y', 'link'], templates: ['square', 'm', 'y', 'doc'], seasonal: ['burst', 'o', 'b', 'star'] });
const addNav = (sec, items, afterKey) => { const g = SECTIONS.find(s => s[1] === sec); if (!g) return; items.forEach(it => { if (g[2].some(x => x[0] === it[0])) return; const i = afterKey ? g[2].findIndex(x => x[0] === afterKey) : -1; i >= 0 ? g[2].splice(i + 1, 0, it) : g[2].push(it); if (!ALL.some(a => a[0] === it[0])) ALL.push(it); META[it[0]] = it; }); };
addNav('mine', [['setup', 'Set up your organisation', 'user', 'Your profile, your page and what you offer'], ['reminders', 'My reminders', 'user', 'Deadlines and dates you asked us to remind you about']], 'account');
addNav('find', [['hours', 'Volunteer hours', 'vol', 'Log hours, confirm them, keep a running total']], 'volunteering');
addNav('fundsup', [['numbers', 'Luton in numbers', 'fund', 'Official figures for your bids, ready to copy'], ['partners', 'Partner up', 'fund', 'Find partners for joint funding bids']], 'funding');
addNav('studio', [['templates', 'Your own design templates', 'studio', 'Certificates, rotas, posters and cards your team fills in'], ['seasonal', 'Seasonal packs', 'studio', 'Ramadan, Eid, Christmas, Diwali and more']], 'brief');

/* ---------------- admin labels + request types ---------------- */
Object.assign(ADMIN_LABEL, { 'profile-update': 'Organisation profile update', 'partner-post': 'Partner up post', 'vol-hours': 'Volunteer hours', 'cold-alert-org': 'Cold weather alerts (organisation)', invite: 'Invite an organisation', 'template-design': 'Design template request', 'seasonal-pack': 'Seasonal pack order', 'website-enquiry': 'Website enquiry', 'page-layout': 'Organisation page layout' });
XQ['template-design'] = ['Get your own design template', 'We design it once around your brand. After you approve the proof, anyone in your team can fill it in.', [['org', 'Organisation'], ['kind', 'Which template? (certificate, rota, event poster, notice, thank-you card)'], ['msg', 'Anything we should know?', 'ta']]];
XQ['seasonal-pack'] = ['Order a seasonal pack', 'Tell us the dates and what you need. We’ll send a proof for approval. Nothing is ordered until you approve it in writing.', [['org', 'Organisation'], ['when', 'Your dates'], ['msg', 'What do you want people to do? (donate, attend, volunteer…)', 'ta']]];
XQ['website-enquiry'] = ['A website of your own', 'Tell us a little about what you need. Community rates for Luton organisations.', [['org', 'Organisation'], ['msg', 'What should the website do?', 'ta'], ['contact', 'Best contact']]];
XQ['invite'] = ['Invite an organisation', 'Know a group that should be here? We’ll send them a friendly invite from the hub. When they verify, you both move up the free audit list, or, once you’ve had your audit, you get a free seasonal post in your brand.', [['org', 'Their organisation'], ['contact', 'Their email or phone (if you have it)'], ['msg', 'Anything we should mention? (optional)', 'ta']]];
XQ['page-layout'] = ['Change your page layout', 'Our team sets page layouts on request so every page stays polished. Tell us what you’d like.', [['org', 'Organisation'], ['msg', 'What would you like to change?', 'ta']]];
const ACC = [['step', 'Step-free access'], ['loop', 'Hearing loop'], ['prayer', 'Prayer room'], ['parking', 'Parking'], ['toilets', 'Accessible toilets'], ['baby', 'Baby change']];
if (XQ['venue-listing']) { const f = XQ['venue-listing'][2].filter(x => x[0] !== 'acc'); XQ['venue-listing'][2] = [...f.slice(0, 4), ...ACC.map(([k, t]) => ['acc_' + k, t, 'yn']), ...f.slice(4)]; }

/* =====================================================================
   Organisation profile store (preview: on this device; live: /api/hub.php?a=profile, approved first)
   ===================================================================== */
const orgData = id => { const loc = (store.get('orgprof', {})[id]) || {}; const ap = L.appr('profile-update').filter(a => a.data?.orgId === id).sort((a, b) => a.at - b.at).reduce((o, a) => ({ ...o, ...(a.data.fields || {}) }), {}); return { ...ap, ...loc }; };
const setOrgData = (id, patch) => { const all = store.get('orgprof', {}); all[id] = { ...(all[id] || {}), ...patch }; store.set('orgprof', all); };
const lastPublic = id => { const t = [store.get('pubact', {})[id]?.at || 0, ...L.approved.filter(a => a.data?.orgId === id || (a.org && H.DIR.find(o => o.id === id)?.n === a.org)).map(a => a.at || 0)]; return Math.max(...t); };

/* =====================================================================
   1) SET UP YOUR ORGANISATION
   ===================================================================== */
const STEPS = [
  ['verify', 'Verify your organisation', 'So people know it’s really you. Verified pages get the badge and your HD logo pack.'],
  ['logo', 'Your logo', 'We’ll tidy it into light and dark versions for your page.'],
  ['hours', 'Opening hours', 'When people can reach you or drop in.'],
  ['what', 'What you do', 'So other organisations can signpost to you.'],
  ['about', 'About you', 'A few lines in your own words.'],
  ['contact', 'Contact and socials', 'How people get in touch.'],
  ['access', 'Accessibility', 'Helps everyone know what to expect before they visit.'],
];
const WHAT = ['Food support', 'Clothes & essentials', 'Money & debt advice', 'Housing help', 'Mental health & wellbeing', 'Youth club or activities', 'Children & families', 'Older people', 'Education & tutoring', 'Faith & worship', 'Sport & fitness', 'Arts & culture', 'Refugees & asylum', 'Employment & skills', 'Disability support', 'Venue hire'];
const stepDone = (id, k) => { const d = orgData(id); if (k === 'verify') return L.isVerified(id) || !!d.claimAt; if (k === 'logo') return !!(d.logoAt || H.DIR.find(o => o.id === id)?.lg); if (k === 'hours') return !!d.hours; if (k === 'what') return !!(d.what && d.what.length); if (k === 'about') return !!d.about; if (k === 'contact') return !!(d.phone || d.email || d.web); if (k === 'access') return !!d.access; return false; };
const pct = id => Math.round(STEPS.filter(s => stepDone(id, s[0])).length / STEPS.length * 100);
const ring = (p, size = 64) => { const r = size / 2 - 6, c = 2 * Math.PI * r; return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${p}% done"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="7"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--grn)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size / 4.2}" font-weight="800" fill="var(--ink)" font-family="var(--hd)">${p}%</text></svg>`; };
const setupCard = () => { const p = prof(); if (!p) return ''; const id = myId(); if (!id) return `<section class="sucard">${ring(0)}<div><b>Set up your organisation</b><p>Once your account is linked to your organisation, you can fill in your profile and unlock your organisation page.</p></div></section>`;
  const v = pct(id), next = STEPS.find(s => !stepDone(id, s[0]));
  return `<section class="sucard">${ring(v)}<div class="su-t"><b>Your profile is ${v}% done</b><p>${v === 100 ? 'All done. Your organisation page is unlocked.' : `Next: ${esc(next[1])}. Finish your profile to unlock your organisation page.`}</p></div><div class="row" style="flex:none">${v === 100 ? `<a class="btn p sm" href="#page-${esc(id)}">See your page</a><a class="btn s sm" href="#setup">Add what you offer</a>` : `<button class="btn p sm" data-su="${next[0]}">Continue setting up</button><a class="btn s sm" href="#setup">See checklist</a>`}</div></section>`; };
const NUDGES = [[/youth|young/i, 'You run activities for young people? Add them to Activities so families you work with can find them.', 'activity'], [/food/i, 'You give out food? Add it to Community Support so other organisations can signpost people to you.', 'help'], [/venue/i, 'You hire out a hall or room? List it in Venues so other groups can book it.', 'venue'], [/education|tutor|employment/i, 'Running a course others could join? List it in Training.', 'training'], [/faith/i, 'Hosting an open day or community iftar? Post it in Events.', 'event']];
const OFFERS = [
  ['vol', 'Volunteer roles', 'Roles people can apply for. Applications come to your inbox.', 'data-add="vol" data-mode="own"', 'Volunteering'],
  ['help', 'Services and support', 'Help you offer, so other organisations can signpost to you.', 'data-add="help" data-mode="own"', 'Community Support'],
  ['offer', 'Staff or community discounts', 'Discounts for staff, volunteers or other organisations.', 'data-add="offer" data-mode="own"', 'Discounts'],
  ['training', 'Free skills or training', 'Courses or skills sessions other organisations’ teams can join.', 'data-xq="training-session"', 'Training'],
  ['event', 'Events and activities', 'Open days, clubs, classes and community events.', 'data-add="event" data-mode="own"', 'Events'],
  ['venue', 'A venue or equipment to lend', 'Rooms, halls, chairs, gazebos or kit other groups can borrow or hire.', 'data-xq="venue-listing"', 'Venues'],
];
V.setup = () => { const p = prof();
  if (!p) return `<div class="wrap">${back('mine', 'Your organisation', 'Set up')}<h1>Set up your organisation</h1><p class="lede">A free profile and page for your organisation, plus a place to share what you offer with other Luton organisations.</p><button class="btn p" data-join>Join free</button></div>`;
  const id = myId(), v = id ? pct(id) : 0, d = orgData(id), what = (d.what || []).join(' ') + ' ' + (p.type || '');
  const nudges = NUDGES.filter(n => n[0].test(what)).slice(0, 2);
  return `<div class="wrap">${back('account', 'My dashboard', 'Set up')}<h1>Set up your organisation</h1><p class="lede">A few short steps. Each one makes it easier for other organisations to find you, signpost to you and work with you.</p>
  <div class="su-head">${ring(v, 92)}<div><b style="font-size:20px">Your profile is ${v}% done</b><p class="note" style="margin:4px 0 0">${v === 100 ? 'Your organisation page is unlocked.' : 'Finish your profile to unlock your organisation page.'}</p></div>${v < 100 ? `<button class="btn p" data-su="${(STEPS.find(s => !stepDone(id, s[0])) || STEPS[0])[0]}">Continue</button>` : `<a class="btn p" href="#page-${esc(id)}">See your page</a>`}</div>
  <ol class="sulist">${STEPS.map(([k, t, dsc], i) => { const ok = id && stepDone(id, k); return `<li class="${ok ? 'ok' : ''}"><span class="sun">${ok ? si('check') : i + 1}</span><div><b>${t}</b><span>${dsc}</span></div><button class="btn ${ok ? 's' : 'p'} sm" data-su="${k}">${ok ? 'Edit' : 'Start'}</button></li>`; }).join('')}
  <li class="reward ${eligible() ? 'ok' : ''}"><span class="sun">${si('star')}</span><div><b>Free social media and website audit + 5 HD posts</b><span>${eligible() ? 'Ready to claim. Limited places each month.' : 'Finish and verify to claim your free audit.'} <a href="#freepost-example">See an example</a></span></div>${eligible() ? '<a class="btn p sm" href="#freepost">Claim</a>' : '<span class="tag">Locked</span>'}</li>
  <li class="reward ${v === 100 ? 'ok' : ''}"><span class="sun">${si('star')}</span><div><b>Your organisation page</b><span>${v === 100 ? 'Unlocked. Share it in your bio, on posters and with partners.' : 'Finish the steps above to unlock it.'} <a href="#page-demo">See an example</a></span></div>${v === 100 ? `<a class="btn p sm" href="#page-${esc(id)}">Open</a>` : `<span class="tag">Locked</span>`}</li></ol>
  ${nudges.map(n => `<div class="nudge">${si('info')}<span>${n[1]}</span></div>`).join('')}
  <h2 style="margin-top:28px">Add what you offer</h2><p class="note">Each one is checked by the hub team, then appears in the right place for other organisations. Keep to: <b>free or community rate</b>, <b>open to the people you serve</b>, <b>in or near Luton</b>.</p>
  <div class="grid">${OFFERS.map(([k, t, dsc, act, where]) => `<div class="card offer"><h3>${t}</h3><p>${dsc}</p><p class="note">Shows in <b>${where}</b> once approved.</p><button class="btn s sm" ${act} data-pubact="${esc(k)}">Add</button></div>`).join('')}</div>
  <p class="invl">Know a group that should be here? <button class="linkbtn" data-xq="invite">Invite them</button>. ${inviteReward()}</p></div>`; };

const hoursRows = d => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => { const h = (d.hours || {})[day] || {}; return `<div class="hrow"><b>${day}</b><input class="in" name="o_${day}" type="time" value="${esc(h.o || '')}" aria-label="${day} opens"><span>to</span><input class="in" name="c_${day}" type="time" value="${esc(h.c || '')}" aria-label="${day} closes"><label class="chk sm"><input type="checkbox" name="x_${day}" ${h.x ? 'checked' : ''}> Closed</label></div>`; }).join('');
const stepForm = k => { const id = myId(), d = orgData(id), o = H.DIR.find(x => x.id === id) || {};
  switch (k) {
    case 'verify': return L.isVerified(id) ? `<p class="okline">${si('check')} Verified. Thanks.</p>` : d.claimAt ? `<p class="okline">${si('clock')} Claim sent ${ago(d.claimAt)}. We’ll check it and let you know.</p>` : `<p>Tell us what kind of organisation you are and we’ll check it the right way: charity number, school URN, company number, or a call to your public number. <button type="button" class="linkbtn" data-howverify>How we verify</button></p><button type="button" class="btn p" data-suclaim>Claim and verify</button>`;
    case 'logo': return `<label class="f">Upload your logo<small>PNG, SVG, PDF or JPG. The biggest, clearest version you have.</small><input class="in" type="file" name="logo" accept="image/*,.pdf,.svg,.ai,.eps"></label>${o.lg ? `<p class="note">We already have a logo for you. Upload only if it needs changing.</p>` : ''}`;
    case 'hours': return `<div class="hours">${hoursRows(d)}</div><label class="f">Anything else?<input class="in" name="hnote" value="${esc(d.hnote || '')}" placeholder="e.g. Closed bank holidays. Food bank Fridays 10am to 12pm."></label>`;
    case 'what': return `<fieldset class="f"><legend>What you do</legend><div class="checks">${WHAT.map(w => `<label><input type="checkbox" name="what" value="${esc(w)}" ${(d.what || []).includes(w) ? 'checked' : ''}>${esc(w)}</label>`).join('')}</div></fieldset><label class="f">In one line<input class="in" name="tagline" maxlength="90" value="${esc(d.tagline || '')}" placeholder="e.g. Hot meals and a warm welcome in Bury Park"></label>`;
    case 'about': return `<label class="f">About you<small>Who you are, who you help, and what makes you different. Two or three short paragraphs.</small><textarea class="in" name="about" rows="6">${esc(d.about || o.d || '')}</textarea></label><div class="two"><label class="f">Year started<input class="in" name="since" inputmode="numeric" value="${esc(d.since || '')}"></label><label class="f">Who you serve<input class="in" name="serve" value="${esc(d.serve || '')}" placeholder="e.g. Families in Luton"></label></div>`;
    case 'contact': return `<div class="two"><label class="f">Phone<input class="in" name="phone" value="${esc(d.phone || o.ph || '')}"></label><label class="f">Email<input class="in" type="email" name="email" value="${esc(d.email || '')}"></label></div><div class="two"><label class="f">Website<input class="in" name="web" value="${esc(d.web || o.web || '')}" placeholder="https://"></label><label class="f">Donate link<input class="in" name="donate" value="${esc(d.donate || '')}" placeholder="https://"></label></div><div class="two"><label class="f">Instagram<input class="in" name="ig" value="${esc(d.ig || '')}" placeholder="@yourname"></label><label class="f">Facebook<input class="in" name="fb" value="${esc(d.fb || '')}"></label></div><label class="f">WhatsApp<input class="in" name="wa" value="${esc(d.wa || '')}"></label>`;
    case 'access': return `<p class="note" style="margin-top:0">Tell us what’s true for your building. Leave “Not sure” if you don’t know.</p>${ACC.map(([key, t]) => { const val = (d.access || {})[key] || ''; return `<fieldset class="f acc"><legend>${t}</legend><div class="seg radios">${['Yes', 'No', 'Not sure'].map(x => `<label><input type="radio" name="a_${key}" value="${x}" ${val === x ? 'checked' : ''}> ${x}</label>`).join('')}</div></fieldset>`; }).join('')}<label class="f">Anything else visitors should know?<input class="in" name="anote" value="${esc((d.access || {}).note || '')}"></label>`;
  } return ''; };
let suPending = {};
const openStep = k => { if (!prof()) return needAcct('Setting up your organisation is free with an account.'); if (!myId()) return toast('Your account needs linking to your organisation first'); const i = STEPS.findIndex(s => s[0] === k), [, t, dsc] = STEPS[i];
  modal(`<div class="mhead"><div><span class="note">Step ${i + 1} of ${STEPS.length}</span><h3 style="margin:2px 0 0">${t}</h3></div>${closeX}</div><div class="su-bar"><i style="width:${(i + 1) / STEPS.length * 100}%"></i></div><p class="note">${dsc}</p>
  <form class="form" id="suForm" data-step="${k}">${stepForm(k)}<div class="row su-foot"><button type="button" class="linkbtn" data-suskip="${k}">Skip for now</button><button class="btn p">${i === STEPS.length - 1 ? 'Save and finish' : 'Save and next'}</button></div></form>`); };
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'suForm') return; e.preventDefault(); e.stopImmediatePropagation(); const k = f.dataset.step, id = myId(), fd = new FormData(f), o = {};
  if (k === 'logo') { const file = fd.get('logo'); if (file && file.name) { o.logoAt = now(); o.logoFile = file.name; } else if (!H.DIR.find(x => x.id === id)?.lg) { toast('Choose a file, or skip for now'); return; } else o.logoAt = now(); }
  if (k === 'hours') { const h = {}; ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(dy => { h[dy] = { o: fd.get('o_' + dy) || '', c: fd.get('c_' + dy) || '', x: !!fd.get('x_' + dy) }; }); o.hours = h; o.hnote = fd.get('hnote') || ''; }
  if (k === 'what') { o.what = fd.getAll('what'); o.tagline = fd.get('tagline') || ''; if (!o.what.length) { toast('Pick at least one'); return; } }
  if (k === 'about') { o.about = (fd.get('about') || '').trim(); o.since = fd.get('since') || ''; o.serve = fd.get('serve') || ''; if (!o.about) { toast('Add a few lines about you'); return; } }
  if (k === 'contact') ['phone', 'email', 'web', 'donate', 'ig', 'fb', 'wa'].forEach(n => o[n] = (fd.get(n) || '').trim());
  if (k === 'access') { const a = {}; ACC.forEach(([key]) => a[key] = fd.get('a_' + key) || 'Not sure'); a.note = fd.get('anote') || ''; o.access = a; }
  setOrgData(id, o); suPending = { ...suPending, ...o }; pubAct(id, 'Updated profile'); L.logAct('Updated your organisation profile');
  nextStep(k); }, true);
const nextStep = k => { const id = myId(), i = STEPS.findIndex(s => s[0] === k), nx = STEPS.slice(i + 1).find(s => !stepDone(id, s[0]));
  if (nx) return openStep(nx[0]); finishSetup(); };
const finishSetup = () => { const id = myId(), v = pct(id); closeModal(); if (Object.keys(suPending).length) { const f = suPending; suPending = {}; L.submit('profile-update', { orgId: id, org: prof()?.org, fields: f, title: 'Profile update: ' + (prof()?.org || id) }, '', v === 100 ? { title: 'Your page is unlocked', text: 'Your profile is complete. Changes are checked by the hub team before they show publicly.' } : { title: 'Saved', text: 'Changes are checked by the hub team before they show publicly.' }); }
  if (v === 100) setTimeout(() => modal(`<div class="mhead"><h3>Your organisation page is unlocked</h3>${closeX}</div><div class="su-done">${ring(100, 96)}<p>Share it in your bio, on posters and with partners. It’s free.</p><div class="row" style="justify-content:center"><a class="btn p" href="#page-${esc(id)}" data-close>See your page</a><a class="btn s" href="#setup" data-close>Add what you offer</a></div><p class="invl">Know a group that should be here? <button class="linkbtn" data-xq="invite">Invite them</button>. ${inviteReward()}</p></div>`), 50);
  L.render(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-su],[data-suskip],[data-suclaim],[data-pubact]'); if (!b) return;
  if (b.dataset.su) { e.preventDefault(); openStep(b.dataset.su); }
  if (b.dataset.suskip) { e.preventDefault(); nextStep(b.dataset.suskip); }
  if ('suclaim' in b.dataset) { e.preventDefault(); verifyModal(myId()); }
  if (b.dataset.pubact) pubAct(myId(), 'Added ' + b.dataset.pubact); });
document.addEventListener('submit', e => { if (['addForm', 'xqForm', 'lpForm', 'jApprove'].includes(e.target.id) && myId()) pubAct(myId(), 'Shared something'); }, true);

/* =====================================================================
   NEW: ORGANISATION PAGE (free mini-site) — #page-<id>
   ===================================================================== */
const LAYOUTS = { classic: ['Classic', 'Logo and name centred on a soft brand-colour band.'], banner: ['Bold banner', 'Full-width brand colour with the logo on top.'], split: ['Split', 'Logo and name on the left, quick facts on the right.'], minimal: ['Minimal', 'White page, brand colour used only as an accent.'] };
const DEMO_ID = 'luton-foodbank';
const layoutOf = id => (store.get('pagelayout', {})[id]) || (L.approved.find(a => a.kind === 'page-layout' && a.data?.orgId === id)?.data?.layout) || 'classic';
const brandCol = o => (o.col && o.col[0]) || '#4545D6';
const unlocked = id => L.isVerified(id) || (id === myId() && pct(id) === 100);
const hoursHTML = h => h ? `<dl class="pg-hours">${Object.entries(h).map(([d, v]) => `<dt>${d}</dt><dd>${v.x ? 'Closed' : v.o && v.c ? `${v.o} to ${v.c}` : '<span class="note">Not given</span>'}</dd>`).join('')}</dl>` : '';
const accHTML = (a, own) => { const yes = ACC.filter(([k]) => a?.[k] === 'Yes'); if (!yes.length && !a?.note) return ''; return `${yes.length ? `<ul class="acclist acc-yes">${yes.map(([k, t]) => `<li class="y"><span>${t}</span></li>`).join('')}</ul>` : ''}${a?.note ? `<p class="note">${esc(a.note)}</p>` : ''}`; };
const orgPageHTML = (o, d, opts = {}) => { const c = brandCol(o), lay = opts.layout || layoutOf(o.id), demo = !!opts.demo, own = o.id === myId();
  const roles = demo ? [] : (window.NGSVOL || []).filter(v => (v.org || '').trim().toLowerCase() === o.n.toLowerCase()).slice(0, 3);
  const evs = demo ? [] : H.EV.filter(e => (e.org || '').trim().toLowerCase() === o.n.toLowerCase() && (e.e || e.s || '') >= ISO(TODAY)).slice(0, 3);
  const act = lastPublic(o.id), badges = `${L.isVerified(o.id) ? '<span class="verified">✓ Verified</span>' : ''}${act && now() - act < 30 * DAY ? '<span class="bdg act">Active this month</span>' : ''}`;
  const sec = (t, body, cls = '') => body ? `<section class="pg-sec ${cls}"><h2>${t}</h2>${body}</section>` : '';
  const exNote = t => demo ? `<p class="pg-ex">${ex} ${t}</p>` : '';
  const socials = [['web', 'Website'], ['ig', 'Instagram'], ['fb', 'Facebook'], ['wa', 'WhatsApp']].filter(([k]) => d[k]).map(([k, t]) => { const v = d[k], href = k === 'ig' ? 'https://instagram.com/' + v.replace(/^@/, '') : k === 'wa' ? 'https://wa.me/' + v.replace(/\D/g, '').replace(/^0/, '44') : okUrl(v) || okUrl('https://' + v.replace(/^https?:\/\//, '')); return href ? `<a class="btn s sm" href="${esc(href)}" target="_blank" rel="noopener">${t}</a>` : ''; }).join('');
  return `<article class="opage lay-${lay}" style="--bc:${c}">
  <header class="pg-hero">${o.lg ? `<img class="pg-logo" src="lg/${o.lg}.webp" alt="${esc(o.n)} logo">` : `<span class="pg-mono">${esc(o.n.split(/\s+/).map(w => w[0]).slice(0, 2).join(''))}</span>`}<div class="pg-ht"><h1>${esc(o.n)}</h1><p class="pg-tag">${esc(d.tagline || o.sub || '')}</p><div class="pg-badges">${badges}${demo ? ex : ''}</div></div>
  <div class="pg-cta">${d.donate && okUrl(d.donate) ? `<a class="btn y" href="${esc(okUrl(d.donate))}" target="_blank" rel="noopener">Donate</a>` : demo ? '<span class="btn y" aria-disabled="true">Donate</span>' : ''}<button class="btn o" data-sharepage="${esc(o.id)}">${si('share')} Share</button></div></header>
  ${act ? `<p class="pg-upd">Updated ${ago(act)}</p>` : ''}
  <div class="pg-grid"><div class="pg-main">
  ${sec('About us', `${exNote('This is a demo page. Text in grey boxes shows where an organisation’s own words go.')}<p>${esc(d.about || o.d || '')}</p>${d.since || d.serve ? `<p class="note">${d.since ? 'Since ' + esc(d.since) : ''}${d.since && d.serve ? ' · ' : ''}${d.serve ? 'Serving ' + esc(d.serve) : ''}</p>` : ''}`)}
  ${sec('What we do', d.what?.length ? `<div class="chips">${d.what.map(w => `<span class="tag">${esc(w)}</span>`).join('')}</div>` : demo ? `<div class="pg-ph">Their services, like food parcels or advice sessions, show here.</div>` : '')}
  ${sec('Volunteer with us', roles.length ? `<ul class="pg-list">${roles.map(r => `<li><a href="#role-${esc(r.id)}"><b>${esc(r.t)}</b><span>${esc(r.when || r.d || '')}</span></a></li>`).join('')}</ul>` : demo ? '<div class="pg-ph">Volunteer roles they list on the hub show here, with an Apply button.</div>' : '')}
  ${sec('Events', evs.length ? `<ul class="pg-list">${evs.map(e => `<li><b>${esc(e.t)}</b><span>${esc(e.when || e.s)}</span></li>`).join('')}</ul>` : demo ? '<div class="pg-ph">Upcoming events show here automatically.</div>' : '')}
  ${sec('Photos', `<div class="pg-gal">${[1, 2, 3].map(i => `<div class="pg-photo" aria-label="Photo placeholder">${d['photo' + i] ? `<img src="${esc(d['photo' + i])}" alt="">` : '<span>Photo</span>'}</div>`).join('')}</div>${own || demo ? '<p class="note">Send us up to 6 photos and we’ll add them. Only use photos you have permission to share.</p>' : ''}`)}
  </div><aside class="pg-side">
  ${sec('Opening hours', d.hours ? hoursHTML(d.hours) + (d.hnote ? `<p class="note">${esc(d.hnote)}</p>` : '') : demo ? '<div class="pg-ph">Opening hours show here.</div>' : '<p class="note">Not given yet.</p>')}
  ${sec('Find us', `${o.a ? `<p>${esc(o.a)}</p><a class="btn s sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.n + ' ' + o.a)}">${ic('map')} Directions</a>` : ''}`)}
  ${sec('Accessibility', accHTML({ ...(o.acc || {}), ...(d.access || {}) }, own))}
  ${sec('Contact', `${d.phone || o.ph ? `<p><a href="tel:${esc((d.phone || o.ph).replace(/\s/g, ''))}">${esc(d.phone || o.ph)}</a></p>` : ''}${d.email ? `<p><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></p>` : ''}<div class="row">${socials}${!socials && okUrl(o.web) ? `<a class="btn s sm" href="${esc(okUrl(o.web))}" target="_blank" rel="noopener">Website</a>` : ''}</div><button class="btn p sm" data-xq="enquiry" data-pre='${esc(JSON.stringify({ orgId: o.id }))}' style="margin-top:8px">Message us through the hub</button>`)}
  </aside></div>
  <footer class="pg-foot"><span>Page by Luton Community Hub</span><span class="pow2">Powered by ${L.SMRL}</span></footer></article>`; };
V.page = id => { const demo = id === 'demo', oid = demo ? DEMO_ID : id, o = H.DIR.find(x => x.id === oid);
  if (!o) return `<div class="wrap">${back('directory', 'Directory')}<div class="empty">This page doesn’t exist yet.</div></div>`;
  const own = oid === myId(), ok = demo || unlocked(oid);
  if (!ok) return `<div class="wrap">${back('org-' + oid, o.n, 'Page')}<div class="empty"><h2>${own ? 'Finish your profile to unlock your page' : 'This organisation hasn’t set up its page yet'}</h2>${own ? `<p>${pct(oid)}% done.</p><a class="btn p" href="#setup">Continue setting up</a>` : `<a class="btn s" href="#org-${esc(oid)}">See their listing</a>`}</div></div>`;
  const d = demo ? { tagline: 'Example tagline: one line about what you do', about: o.d || '' } : orgData(oid), url = LIVE_BASE + '#page-' + oid;
  L.track('org_page_view', { org: oid, demo });
  return `<div class="wrap opwrap">${back(demo ? 'setup' : 'org-' + oid, demo ? 'Set up' : 'Listing', demo ? 'Example page' : o.n)}
  ${own || demo ? `<div class="pg-tools">${demo ? `${ex}<span>This is what a finished organisation page looks like. Layouts are set by our team on request.</span>` : '<span>Your free organisation page</span>'}<div class="row"><button class="btn s sm" data-copylink="${esc(url)}">${si('link')} Copy link for your bio</button><button class="btn s sm" data-qrposter="${esc(demo ? 'demo' : oid)}">${si('qr')} QR poster</button>${own ? `<button class="btn o sm" data-xq="page-layout" data-pre='${esc(JSON.stringify({ orgId: oid, org: o.n }))}'>Ask for a layout change</button>` : ''}</div></div>` : ''}
  ${orgPageHTML(o, d, { demo })}
  ${own ? `<aside class="upsell"><div><b>Want a full website of your own?</b><span>We build websites and apps for Luton organisations at community rates.</span></div><button class="btn s sm" data-xq="website-enquiry" data-pre='${esc(JSON.stringify({ org: o.n }))}'>Websites & apps</button></aside>` : ''}</div>`; };
document.addEventListener('click', async e => { const b = e.target.closest('[data-copylink],[data-sharepage],[data-qrposter],[data-setlayout]'); if (!b) return;
  if (b.dataset.copylink) { try { await navigator.clipboard.writeText(b.dataset.copylink); toast('Link copied. Paste it in your bio.'); } catch (er) { modal(`<div class="mhead"><h3>Your link</h3>${closeX}</div><div class="msg" id="lnk1">${esc(b.dataset.copylink)}</div>`); } }
  if (b.dataset.sharepage) { const o = H.DIR.find(x => x.id === b.dataset.sharepage); shareSheet({ title: o.n, text: `Here’s ${o.n} on the Luton Community Hub, with what they do, how to reach them and how to help.`, url: LIVE_BASE + '#page-' + o.id }); }
  if (b.dataset.qrposter) qrPoster(b.dataset.qrposter);
  if (b.dataset.setlayout) { const [id, lay] = b.dataset.setlayout.split('|'); const m = store.get('pagelayout', {}); m[id] = lay; store.set('pagelayout', m); toast('Layout set to ' + LAYOUTS[lay][0]); L.render(); } });
const qrSVG = (text, size = 260, col = '#1E1D2A') => { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), s = size / (n + 8); let p = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${((c + 4) * s).toFixed(2)} ${((r + 4) * s).toFixed(2)}h${s.toFixed(2)}v${s.toFixed(2)}h-${s.toFixed(2)}z`; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="#fff"/><path d="${p}" fill="${col}"/></svg>`; } catch (e) { return ''; } };
const qrPoster = id => { const demo = id === 'demo', o = H.DIR.find(x => x.id === (demo ? DEMO_ID : id)), url = LIVE_BASE + '#page-' + o.id, c = brandCol(o);
  modal(`<div class="mhead"><h3>QR poster (A4)</h3>${closeX}</div><div class="poster" id="poster" style="--bc:${c}"><div class="pst-top">${o.lg ? `<img src="lg/${o.lg}.webp" alt="">` : ''}<h2>${esc(o.n)}</h2><p>Scan to see what we do, how to reach us and how to help</p></div><div class="pst-qr">${qrSVG(url, 300)}</div><p class="pst-url">${esc(url.replace('https://', ''))}</p><p class="pst-foot">Luton Community Hub · Powered by SMR Digital</p>${demo ? `<span class="tag ex" style="position:absolute;top:12px;right:12px">Example</span>` : ''}</div>
  <p class="note">Check the poster before printing: names, the link and the QR code (scan it with your phone). Print at 100% on A4. Want it designed in your full brand? <button class="linkbtn" data-xq="template-design">Ask us</button>.</p><div class="row"><button class="btn p sm" data-printposter>${si('print')} Print or save as PDF</button></div>`); };
document.addEventListener('click', e => { if (!e.target.closest('[data-printposter]')) return; document.body.classList.add('printing-poster'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing-poster'), 500); }, 50); });

/* =====================================================================
   2) BADGES
   ===================================================================== */
const monthKey = () => ISO(TODAY).slice(0, 7);
const hoursAll = () => [...store.get('hourslog', []), ...L.appr('vol-hours').map(a => ({ ...a.data, status: 'confirmed', id: a.id }))];
const topHost = () => ''; const _topHostOld = () => { const m = {}; hoursAll().filter(h => h.status === 'confirmed' && (h.date || '').startsWith(monthKey())).forEach(h => m[h.orgId] = (m[h.orgId] || 0) + (+h.hrs || 0)); const top = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return top && top[1] > 0 ? top[0] : ''; };
const badgeRow = id => { const act = lastPublic(id), b = []; if (act && now() - act < 30 * DAY) b.push('<span class="bdg act">Active this month</span>'); return { html: b.join(''), act }; };
const aboutBadges = () => modal(`<div class="mhead"><h3>About badges</h3>${closeX}</div><dl class="bdgrules">
  <dt><span class="verified">✓ Verified</span></dt><dd>A person on our team has checked the account belongs to the organisation. <button class="linkbtn" data-howverify>How we verify</button></dd>
  <dt><span class="bdg act">Active this month</span></dt><dd>The organisation updated something public in the last 30 days: edited its profile or opening hours, added or refreshed a listing, posted an event, or replied to volunteer messages. Logging in on its own doesn’t count.</dd>
  </dl><p class="note">“Updated 3 days ago” shows the last public change.</p>`);
document.addEventListener('click', e => { if (e.target.closest('[data-aboutbadges]')) { e.preventDefault(); aboutBadges(); } });

/* =====================================================================
   3) REMIND ME
   ===================================================================== */
const rems = () => store.get('reminders', []);
const OFFS = [[7, '1 week before'], [1, '1 day before'], [0, 'On the day']];
const dateFor = key => { const [t, ...r] = key.split(':'), id = r.join(':'); if (t === 'fund') return (L.FUNDS.find(f => f.id === id) || {}).dl || ''; if (t === 'event') return (H.EV.find(e => slug(e.t + '-' + (e.s || '')) === id) || {}).s || ''; if (t === 'deal') return ((window.DEALS || []).find(d => d.id === id) || {}).ex || ''; return ''; };
const bellBtn = (key, title, href) => { const on = rems().some(r => r.key === key); return `<button class="savebtn bellbtn ${on ? 'on' : ''}" data-remind="${esc(key)}" data-rtitle="${esc(title)}" data-rhref="${esc(href)}" aria-label="${on ? 'Reminder set' : 'Remind me'}" title="${on ? 'Reminder set' : 'Remind me'}">${si('bell')}</button>`; };
const remindModal = (key, title, href) => { const r = rems().find(x => x.key === key), dt = r?.date || dateFor(key), days = dt ? Math.round((new Date(dt) - new Date(ISO(TODAY))) / DAY) : null;
  modal(`<div class="mhead"><h3>Remind me</h3>${closeX}</div><p><b>${esc(title)}</b>${dt ? `<br><span class="note">${key.startsWith('fund') ? 'Closes' : key.startsWith('deal') ? 'Ends' : 'On'} ${fmtDate(dt)}</span>` : ''}</p>
  <form class="form" id="remForm" data-key="${esc(key)}" data-title="${esc(title)}" data-href="${esc(href)}">${dt ? `<input type="hidden" name="date" value="${dt}">` : `<label class="f">Date<input class="in" type="date" name="date" required min="${ISO(TODAY)}" value="${esc(r?.date || '')}"></label>`}
  <fieldset class="f"><legend>When should we remind you?</legend><div class="seg radios">${OFFS.map(([d, t]) => `<label><input type="checkbox" name="off" value="${d}" ${(r ? r.offs.includes(d) : d === 1) ? 'checked' : ''} ${days != null && days < d ? 'disabled' : ''}> ${t}</label>`).join('')}</div></fieldset>
  <div class="row"><button class="btn p">Save reminder</button>${r ? '<button type="button" class="btn s" data-remdel>Remove</button>' : ''}</div><p class="note">${LIVE ? 'We’ll email you, and send a phone notification if you’ve allowed them.' : 'Preview: reminders show on this device when you open the hub. On the live site they come by email or phone notification.'}</p></form>`); };
document.addEventListener('click', e => { const b = e.target.closest('[data-remind]'); if (b) { e.preventDefault(); e.stopPropagation(); remindModal(b.dataset.remind, b.dataset.rtitle, b.dataset.rhref); }
  const d = e.target.closest('[data-remdel]'); if (d) { const k = $('#remForm').dataset.key; store.set('reminders', rems().filter(r => r.key !== k)); closeModal(); toast('Reminder removed'); L.render(); }
  const x = e.target.closest('[data-remx]'); if (x) { store.set('reminders', rems().filter(r => r.key !== x.dataset.remx)); L.render(); } }, true);
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'remForm') return; e.preventDefault(); e.stopImmediatePropagation(); const fd = new FormData(f), offs = fd.getAll('off').map(Number); if (!offs.length) return toast('Pick at least one');
  const l = rems().filter(r => r.key !== f.dataset.key); l.push({ key: f.dataset.key, title: f.dataset.title, href: f.dataset.href, date: fd.get('date'), offs, shown: [], at: now() }); store.set('reminders', l); closeModal(); toast('Reminder set'); L.track('reminder_set', { key: f.dataset.key }); L.render(); }, true);
V.reminders = () => { const l = rems().sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="wrap">${back('account', 'My dashboard', 'My reminders')}<h1>My reminders</h1><p class="lede">Deadlines and dates you asked us to remind you about. Tap the bell on any fund, event, offer, course or activity to add one.</p>
  ${l.length ? `<ul class="remlist">${l.map(r => { const past = r.date < ISO(TODAY); return `<li class="${past ? 'past' : ''}">${si('bell')}<div><a href="#${esc(r.href)}"><b>${esc(r.title)}</b></a><span>${fmtDate(r.date)} · ${r.offs.map(o => OFFS.find(x => x[0] === o)[1].toLowerCase()).join(', ')}</span></div><button class="ib sm" data-remind="${esc(r.key)}" data-rtitle="${esc(r.title)}" data-rhref="${esc(r.href)}" aria-label="Edit">${si('clock')}</button><button class="ib sm" data-remx="${esc(r.key)}" aria-label="Remove">${si('x')}</button></li>`; }).join('')}</ul>` : '<div class="empty">No reminders yet. Tap the bell on a fund, event or offer.</div>'}</div>`; };
const dueCheck = () => { const t = ISO(TODAY), l = rems(); let shown = null; l.forEach(r => r.offs.forEach(o => { const due = ISO(new Date(new Date(r.date) - o * DAY)); if (due <= t && r.date >= t && !r.shown.includes(o) && !shown) { shown = { r, o }; r.shown.push(o); } })); if (!shown) return; store.set('reminders', l);
  const { r, o } = shown, when = o === 0 ? 'today' : o === 1 ? 'tomorrow' : 'in a week'; const w = $('#main > .wrap'); if (!w) return;
  w.insertAdjacentHTML('afterbegin', `<div class="remnote" role="status">${si('bell')}<span><b>Reminder:</b> ${esc(r.title)} is ${when} (${fmtDate(r.date)}).</span><a class="btn s sm" href="#${esc(r.href)}">Open</a><button class="ib sm" data-close-rem aria-label="Dismiss">${si('x')}</button></div>`); };
document.addEventListener('click', e => { const b = e.target.closest('[data-close-rem]'); if (b) b.closest('.remnote').remove(); });

/* =====================================================================
   4) COLD WEATHER ALERTS — for organisations
   ===================================================================== */
const coldSub = () => store.get('coldsub', null);
const coldMsg = () => `Emergency shelter and warm spaces are open in Luton tonight because of the cold. If you or someone you know needs somewhere warm, here’s where to go: hub.smrdigital.co.uk/#help. If someone is sleeping rough, tell StreetLink (streetlink.org.uk). In an emergency, call 999.`;
const coldBlock = () => { const s = coldSub(), a = store.get('coldalert', null), live = a && now() - a.at < 48 * 36e5;
  return `<section class="coldbox">${si('snow', 'big')}<div><b>Cold weather alerts for organisations</b><p>Get alerted when emergency shelter or warm spaces open, so you can signpost the people you support. Each alert comes with a ready-to-forward message and a poster.</p>${live ? `<p class="coldlive"><b>Alert active:</b> ${esc(a.text || 'Emergency shelter and warm spaces are open.')} <button class="linkbtn" data-coldkit>Forward message & poster</button></p>` : ''}</div>
  <div class="coldact">${s ? `<span class="tag ok">${si('check')} Alerts on${s.email ? ' for ' + esc(s.email) : ''}</span><button class="linkbtn" data-coldoff>Turn off</button>` : `<button class="btn p sm" data-coldon>Alert my organisation</button>`}<button class="linkbtn" data-coldkit>See the message & poster</button></div></section>`; };
const coldKit = () => modal(`<div class="mhead"><h3>Ready to forward</h3>${closeX}</div><p class="note">Pass this on to the people you support, on WhatsApp, by text or on your noticeboard.</p><div class="msg" id="coldTxt">${esc(coldMsg())}</div><div class="row" style="margin-top:10px">${copyBtn('#coldTxt', 'Copy message')}<a class="btn s sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(coldMsg())}">${ic('wa')} WhatsApp</a></div>
  <h3 style="margin-top:18px">Poster</h3><div class="poster cold" id="poster" style="--bc:#1C6FB8"><div class="pst-top"><h2>Somewhere warm tonight</h2><p>Emergency shelter and warm spaces are open in Luton because of the cold.</p></div><div class="pst-qr">${qrSVG('https://hub.smrdigital.co.uk/#help', 240)}</div><p class="pst-url">Scan for places, times and how to get there</p><p class="pst-url">Sleeping rough? StreetLink: streetlink.org.uk · Emergency: 999</p><p class="pst-foot">Shared by your local organisation · Luton Community Hub</p></div><p class="note">Check times and places on the day before you put it up.</p><button class="btn p sm" data-printposter>${si('print')} Print or save as PDF</button>`);
document.addEventListener('click', async e => { const b = e.target.closest('[data-coldon],[data-coldoff],[data-coldkit],[data-coldsend]'); if (!b) return; e.preventDefault();
  if ('coldkit' in b.dataset) return coldKit();
  if ('coldoff' in b.dataset) { store.set('coldsub', null); toast('Cold weather alerts off'); return L.render(); }
  if ('coldon' in b.dataset) { if (!prof()) return needAcct('Cold weather alerts are for organisations, so they need a free account.'); const s = { email: prof().email || '', org: prof().org || '', at: now() }; store.set('coldsub', s); L.submit('cold-alert-org', { ...s, orgId: myId(), title: 'Cold weather alerts: ' + (s.org || s.email) }, '', { title: 'Cold weather alerts on', text: 'We’ll alert your organisation when emergency shelter or warm spaces open, with a message and poster to pass on.' }); return; }
  if ('coldsend' in b.dataset) { const t = $('#coldText')?.value || 'Emergency shelter and warm spaces are open tonight.'; store.set('coldalert', { at: now(), text: t }); toast('Alert sent (preview stand-in)'); L.render(); } });

/* =====================================================================
   5) FUNDING: Luton in numbers · Partner up · Bid checklist
   ===================================================================== */
const NUM = [
  ['People', [
    ['Population', 'About 225,300 people live in Luton, up 10.9% since 2011 (England: up 6.6%).', 'ONS, Census 2021'],
    ['A young town', 'Median age is 34, compared with 40 for England.', 'ONS, Census 2021'],
    ['Children', 'Aged 0–4: 7.1% of residents, 5–9: 7.4%, 10–15: 8.8%.', 'ONS, Census 2021'],
    ['Households with children', '23.0% of households are couples with dependent children, and 13.3% are lone-parent households.', 'ONS, Census 2021'],
  ]],
  ['Diversity, faith and language', [
    ['Ethnicity', 'Asian or Asian British 37.0%, White 45.2%, Black or Black British 10.1%, Mixed 4.3%, other ethnic groups 3.5%.', 'ONS, Census 2021'],
    ['Religion', 'Christian 37.9%, Muslim 32.9%, no religion 17.6%, Hindu 3.3%, Sikh 1.3%.', 'ONS, Census 2021'],
    ['Main language', 'English is the main language for 73.7% of residents. The most common other main languages are Urdu (3.9%), Polish (3.5%), Romanian (3.3%) and Bengali (2.8%).', 'ONS, Census 2021, in Luton Council’s “This is Luton” JSNA (2026)'],
    ['In schools', '49.3% of pupils have a first language other than English.', 'Department for Education, in Luton Council’s “This is Luton” JSNA (2026)'],
    ['Country of birth', '60.3% of residents were born in England. Pakistan (7.6%), Poland (3.9%), Bangladesh (3.9%) and Romania (3.8%) are the most common other countries of birth.', 'ONS, Census 2021'],
  ]],
  ['Deprivation', [
    ['Overall', 'Luton is the 45th most deprived of 296 local authorities in England, up from 70th of 317 in 2019. Its highest ranking since comparable data began in 2004.', 'English Indices of Deprivation 2025, Luton Council IMD 2025 briefing'],
    ['Neighbourhoods', '13.6% of Luton’s neighbourhoods (LSOAs) are in England’s most deprived 10%, up from 3.3% in 2019. 35.2% are in the most deprived 20%.', 'English Indices of Deprivation 2025, Luton Council IMD 2025 briefing'],
    ['Where', 'Most deprived 10% neighbourhoods by ward: Central (5), Beech Hill (4), Biscot (2), Farley (2), and one each in Dallow, Northwell, Round Green and South.', 'English Indices of Deprivation 2025, Luton Council IMD 2025 briefing'],
    ['People affected', '32,057 residents (14%) live in Luton’s most deprived 10% neighbourhoods.', 'English Indices of Deprivation 2025 with ONS 2022 small area estimates, Luton Council IMD 2025 briefing'],
    ['Children', 'Luton is 9th most deprived in England for income deprivation affecting children (IDACI), up from 81st in 2019.', 'English Indices of Deprivation 2025, Luton Council IMD 2025 briefing'],
  ]],
  ['Child poverty', [
    ['After housing costs', '39.4% of children in Luton were living in poverty after housing costs in 2022/23, about 24,400 children. The national figure is 30%.', 'End Child Poverty Coalition, in Luton Council’s “This is Luton” JSNA (2026)'],
  ]],
  ['Health', [
    ['Life expectancy', 'Men in Luton can expect to live 77.0 years (England 78.9) and women 81.3 years (England 82.8), 2020–22.', 'OHID Fingertips, in Luton Council’s “This is Luton” JSNA (2026)'],
    ['The gap', 'Men in Luton’s most deprived areas can expect to live about nine years less than men in more affluent areas, and women about five years less (2016–20).', 'Luton Council, “This is Luton” JSNA (2026)'],
    ['Disability', '7.7% of residents are disabled and limited a lot in day-to-day activities, and 8.9% limited a little (age-standardised).', 'ONS, Census 2021'],
    ['Unpaid carers', '2.8% of residents aged 5 and over give 50 or more hours of unpaid care a week, and 2.1% give 20 to 49 hours (age-standardised).', 'ONS, Census 2021'],
  ]],
];
const NUMSRC = [['ONS: How life has changed in Luton, Census 2021', 'https://www.ons.gov.uk/visualisations/censusareachanges/E06000032'], ['Luton Council: Indices of Deprivation 2025 briefing', 'https://www.luton.gov.uk/sites/default/files/2026-03/IMD-2025-briefing-luton-2025.pdf'], ['Luton Council: This is Luton (JSNA)', 'https://www.luton.gov.uk/sites/default/files/2026-02/jsna-this-is-Luton.pdf'], ['Luton Council: Key facts about Luton', 'https://www.luton.gov.uk/council-elections/statistics-census-information/key-facts-about-luton']];
V.numbers = () => `<div class="wrap">${back('fundsup', 'Funding support', 'Luton in numbers')}<h1>Luton in numbers</h1><p class="lede">Official figures for your bids, reports and appeals. Each one comes with its source and year, so you can copy it straight into an application.</p>
  <p class="notice">Figures checked on 24 November 2026. Always quote the source, and check the funder hasn’t asked for a different year or area.</p>
  ${NUM.map(([g, items], gi) => `<section class="band" style="padding-top:12px"><h2>${g}</h2><div class="grid">${items.map(([t, f, s], i) => `<div class="card numc"><span class="tag">${esc(t)}</span><p class="numf">${esc(f)}</p><p class="note">Source: ${esc(s)}</p><button class="btn s sm" data-copynum="${gi}-${i}">${ic('copy')} Copy for your bid</button></div>`).join('')}</div></section>`).join('')}
  <h3>Sources</h3><ul class="srcs">${NUMSRC.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
  <p class="note">Need a figure for your ward or service area? Ward-level data is on Luton Council’s statistics pages. Ask us and we’ll point you to it.</p></div>`;
document.addEventListener('click', async e => { const b = e.target.closest('[data-copynum]'); if (!b) return; const [g, i] = b.dataset.copynum.split('-').map(Number), [, f, s] = NUM[g][1][i], txt = `${f} (Source: ${s})`; try { await navigator.clipboard.writeText(txt); toast('Copied with its source'); } catch (er) { modal(`<div class="mhead"><h3>Copy this</h3>${closeX}</div><div class="msg">${esc(txt)}</div>`); } L.track('number_copied', { k: b.dataset.copynum }); });

V.partners = () => { const l = L.appr('partner-post');
  return `<div class="wrap">${back('fundsup', 'Funding support', 'Partner up')}<h1>Partner up</h1><p class="lede">Many funders favour joint bids. Post what you’re planning or the partner you need, or offer to join someone else’s bid.</p>
  <div class="row" style="margin:12px 0"><button class="btn p" data-partnerpost="seek">Find a partner</button><button class="btn s" data-partnerpost="offer">Offer to partner</button></div>
  <div class="grid">${l.length ? l.map(a => `<div class="card"><span class="tag ${a.data.mode === 'offer' ? 'ok' : ''}">${a.data.mode === 'offer' ? 'Offering to partner' : 'Looking for a partner'}</span><h3>${esc(a.data.title)}</h3><p>${esc(a.data.details || '')}</p><dl class="dl sm2">${a.data.fund ? `<dt>Fund</dt><dd>${esc(a.data.fund)}</dd>` : ''}${a.data.deadline ? `<dt>Deadline</dt><dd>${esc(a.data.deadline)}</dd>` : ''}<dt>Posted by</dt><dd>${esc(a.data.org || '')}</dd></dl><button class="btn p sm" data-xq="enquiry" data-pre='${esc(JSON.stringify({ orgId: a.data.orgId || '' }))}'>Get in touch</button></div>`).join('') : '<div class="empty">No posts yet. Be the first: say what you’re planning and who you’d like to work with.</div>'}</div>
  <p class="note" style="margin-top:12px">Posts need a free account and are checked by the hub team before they show.</p></div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-partnerpost]'); if (!b) return; if (!prof()) return needAcct('Posting on Partner up needs a free account, so partners know who you are.'); const m = b.dataset.partnerpost;
  modal(`<div class="mhead"><h3>${m === 'offer' ? 'Offer to partner' : 'Find a partner'}</h3>${closeX}</div><form class="form" id="partnerForm" data-mode="${m}"><label class="f">${m === 'offer' ? 'What you can bring' : 'What you’re planning'}<input class="in" name="title" required placeholder="${m === 'offer' ? 'e.g. A hall, youth workers, and links with 3 schools' : 'e.g. A holiday food and fun programme in Biscot'}"></label><label class="f">Details<textarea class="in" name="details" required></textarea></label><div class="two"><label class="f">Fund (if known)<input class="in" name="fund"></label><label class="f">Deadline<input class="in" type="date" name="deadline"></label></div><button class="btn p">Send for approval</button></form>`); });
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'partnerForm') return; e.preventDefault(); e.stopImmediatePropagation(); const o = L.formData(f); o.mode = f.dataset.mode; o.org = prof()?.org || ''; o.orgId = myId(); pubAct(myId(), 'Partner up post'); L.submit('partner-post', o, '', { title: 'Sent for approval', text: 'Your post will show on Partner up once it’s checked.' }); }, true);

const BIDCK = f => [
  ['Check you’re eligible', `Who can apply: ${f.ot?.length ? 'check your organisation type is on their list' : 'see the funder’s page'}.`],
  ['Check the deadline and process', f.dl ? `Closes ${fmtDate(f.dl)}. ${f.win ? f.win.split(';')[0] : ''}` : (f.win || 'See the funder’s page for dates.')],
  ['Ask for the right amount', f.at || 'Match the amount to the fund’s range.'],
  ['Read the guidance in full', 'Including what they won’t fund.'],
  ['Show the need with evidence', 'Use local figures with their source. See Luton in numbers.'],
  ['Say what will change', 'Clear outcomes: how many people, what difference, by when.'],
  ['Budget adds up', 'Every line explained. Include fair core costs if allowed.'],
  ['Policies ready', 'Safeguarding, equality and data protection, if asked for. See the Policy library.'],
  ['Accounts and governing document', 'Latest accounts, and your constitution or articles.'],
  ['Bank details in the organisation’s name', 'Most funders need a bank account in the organisation’s name with two signatories.'],
  ['Someone else has read it', 'A fresh pair of eyes catches gaps and typos.'],
  ['Saved a copy', 'Keep what you sent and the date you sent it.'],
];
document.addEventListener('click', e => { const b = e.target.closest('[data-bidck]'); if (!b) return; e.preventDefault(); const f = L.FUNDS.find(x => x.id === b.dataset.bidck); if (!f) return; const tk = (store.get('bidck', {})[f.id]) || [];
  modal(`<div class="mhead"><div><span class="note">Before you submit</span><h3 style="margin:2px 0 0">${esc(f.n)}</h3></div>${closeX}</div><div class="su-bar"><i id="bidBar" style="width:${tk.length / 12 * 100}%"></i></div><ul class="bidck" data-fund="${esc(f.id)}">${BIDCK(f).map(([t, d], i) => `<li><label><input type="checkbox" data-bidi="${i}" ${tk.includes(i) ? 'checked' : ''}><span><b>${esc(t)}</b><small>${esc(d)}</small></span></label></li>`).join('')}</ul><p class="note">${prof() ? 'Your ticks are saved.' : 'Sign in to save your ticks.'} Always follow the funder’s own guidance.</p><div class="row"><a class="btn s sm" href="#writer" data-close>Help me write it</a>${okUrl(f.url) ? `<a class="btn s sm" href="${esc(okUrl(f.url))}" target="_blank" rel="noopener">Funder’s page</a>` : ''}</div>`); });
document.addEventListener('change', e => { const c = e.target; if (c.dataset.bidi == null) return; const id = c.closest('[data-fund]').dataset.fund, m = store.get('bidck', {}), l = $$('[data-bidi]', c.closest('ul')).filter(x => x.checked).map(x => +x.dataset.bidi); if (prof()) { m[id] = l; store.set('bidck', m); } $('#bidBar').style.width = l.length / 12 * 100 + '%'; if (l.length === 12) toast('All ticked. Good luck with your bid!'); });

/* =====================================================================
   6) SHARE EVERYWHERE
   ===================================================================== */
const PEOPLE_PAGES = ['help', 'events', 'activities', 'volunteering', 'discounts', 'youth', 'staff', 'training', 'needs', 'role', 'prayer'];
const itemLink = key => { const [t, ...r] = key.split(':'); const id = r.join(':'); if (t === 'role') return LIVE_BASE + '#role-' + id; return LIVE_BASE + '#item-' + t + '-' + id; };
const shareSheet = ({ title, text, url, head = 'Share' }) => { const full = `${text} ${url}`; L.track('share_open', { url });
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { navigator.share({ title, text, url }).catch(() => { }); return; }
  modal(`<div class="mhead"><h3>${esc(head)}</h3>${closeX}</div><p class="note">${head.includes('organisation') || head.includes('team') ? 'Send it on by message or email.' : 'They can open it without an account.'}</p><div class="msg" id="shTxt">${esc(full)}</div>
  <div class="shgrid"><button class="shb" data-copy="#shTxt">${si('copy')}<span>Copy message</span></button><button class="shb" data-copylink="${esc(url)}">${si('link')}<span>Copy link</span></button><a class="shb" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(full)}">${ic('wa')}<span>WhatsApp</span></a><a class="shb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">${si('share')}<span>Facebook</span></a><a class="shb" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}">${si('share')}<span>X</span></a><a class="shb" href="mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(full)}">${si('mail')}<span>Email</span></a></div>`); };
L.shareSheet = shareSheet;
const PEOPLE = ['service', 'event', 'act', 'deal', 'role', 'need', 'tr', 'winter'];
const itemInfo = key => { const [t, ...r] = key.split(':'), id = r.join(':');
  if (t === 'fund') { const f = L.FUNDS.find(x => x.id === id); return f && { title: f.n, amt: f.at }; }
  if (t === 'event') { const e = H.EV.find(x => slug(x.t + '-' + (x.s || '')) === id); return e && { title: e.t, when: e.when || e.s, where: e.where, cost: e.cost }; }
  if (t === 'deal') { const d = (window.DEALS || []).find(x => x.id === id); return d && { title: d.b + ': ' + d.o, brand: d.b, offer: d.o, student: /stu|young/i.test(JSON.stringify([d.aud, d.tabs])) }; }
  if (t === 'service') { const v = (window.NGSHELP?.S || []).find(x => (x.id || slug(x.n)) === id); return v && { title: v.n, desc: (v.d || '').split(/(?<=\.)\s/)[0] }; }
  if (t === 'act') { const w = H.WO.find(x => slug(x.t) === id); return w && { title: w.t, when: w.when, where: w.where }; }
  if (t === 'tr') { const x = L.TRAIN.find(z => slug(z.t) === id); return x && { title: x.t, cost: x.cost }; }
  if (t === 'role') { const v = (window.NGSVOL || []).find(x => String(x.id) === id); return v && { title: v.t, org: v.org, when: v.when }; }
  return null; };
const shareLabel = (key = '') => { const t = key.split(':')[0], i = itemInfo(key) || {}; if (!PEOPLE.includes(t)) return 'Share with another organisation'; if (t === 'deal') return i.student ? 'Share with your students' : 'Pass this on to your team'; if (t === 'act' || t === 'event') return 'Pass this on to your families'; if (t === 'role' || t === 'need') return 'Share with your community'; return 'Share with someone who might benefit'; };
const niceMsg = (key, title) => { const t = key.split(':')[0], i = itemInfo(key) || { title };
  if (t === 'service') return `${i.title}${i.desc ? '. ' + i.desc.replace(/\.$/, '') : ''}. Thought this might help:`;
  if (t === 'event') return `${i.title}${i.when ? ', ' + i.when : ''}${i.where ? ' at ' + i.where : ''}. Thought you might like this:`;
  if (t === 'act') return `${i.title}${i.where ? ' in ' + i.where : ''}. Something to do with the family:`;
  if (t === 'deal') return i.student ? `Students can get this at ${i.brand}: ${i.offer}. Here’s how:` : `${i.brand}: ${i.offer}. Have a look:`;
  if (t === 'role') return `Fancy volunteering? ${i.title}${i.org ? ' with ' + i.org : ''}. Here are the details:`;
  if (t === 'need') return `A local group needs help: ${i.title || title}. Can you help?`;
  if (t === 'tr') return `${/free/i.test(i.cost || '') ? 'Free course' : 'Course'}: ${i.title}. Here are the details:`;
  if (t === 'fund') return `A grant that might suit your organisation: ${i.title}${i.amt ? ' (' + i.amt.split(';')[0] + ')' : ''}. Details here:`;
  return `${title}. Have a look:`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-share],[data-shareitem],[data-sharehere]'); if (!b || b.closest('.mlist')) return; e.preventDefault(); e.stopImmediatePropagation();
  if ('sharehere' in b.dataset) { const h1 = ($('#main h1')?.textContent || 'Luton Community Hub').trim(), v = L.route().v, ppl = PEOPLE_PAGES.includes(v); return shareSheet({ title: h1, text: ppl ? `${h1} in Luton. Thought this might help:` : `${h1}, free for Luton organisations on the Luton Community Hub:`, url: LIVE_BASE + location.hash, head: ppl ? 'Share with your community' : 'Send to your team or another organisation' }); }
  const card = b.closest('.card, article, .opage'), sv = card?.querySelector('[data-save]'), key = b.dataset.shareitem || sv?.dataset.save;
  if (key) { const title = sv?.dataset.stitle || b.dataset.stitle || ''; return shareSheet({ title, text: niceMsg(key, title), url: itemLink(key), head: shareLabel(key) }); }
  const raw = b.dataset.share || ''; const m = raw.match(/https?:\/\/\S+/); const url = m ? m[0] : LIVE_BASE + location.hash; const ppl = PEOPLE_PAGES.includes(L.route().v); shareSheet({ title: 'Luton Community Hub', text: (raw.replace(url, '').trim() || 'Have a look') + (ppl ? '. Thought this might help:' : ':'), url, head: ppl ? 'Share with someone who might benefit' : 'Share' }); }, true);
/* item deep links: #item-<type>-<id> */
V.item = id => { const [t, ...r] = id.split('-'), key = r.join('-'); let h = '', title = '', href = 'home';
  if (t === 'fund') { const f = L.FUNDS.find(x => x.id === key); if (f) { title = f.n; href = 'funding'; h = `<p class="note">${esc(f.by || '')}</p><p><b>${esc(f.at || '')}</b></p>${f.dl ? `<p>Closes ${fmtDate(f.dl)}</p>` : `<p class="note">${esc(f.win || '')}</p>`}<div class="row">${okUrl(f.url) ? `<a class="btn p sm" href="${esc(okUrl(f.url))}" target="_blank" rel="noopener">Funder’s page</a>` : ''}<button class="btn s sm" data-bidck="${esc(f.id)}">Before you submit</button>${bellBtn('fund:' + f.id, f.n, 'item-fund-' + f.id)}</div>`; } }
  if (t === 'event') { const e = H.EV.find(x => slug(x.t + '-' + (x.s || '')) === key); if (e) { title = e.t; href = 'events'; h = `<p><b>${esc(e.when || e.s)}</b>${e.where ? ' · ' + esc(e.where) : ''}</p><p>${esc(e.d || '')}</p><p class="note">${esc(e.cost || '')}${e.ages ? ' · ' + esc(e.ages) : ''}</p><div class="row">${okUrl(e.url) ? `<a class="btn p sm" href="${esc(okUrl(e.url))}" target="_blank" rel="noopener">Details</a>` : ''}${dirBtn(e.where, e.pc)}</div>`; } }
  if (t === 'deal') { const d = (window.DEALS || []).find(x => x.id === key); if (d) { title = d.b + ': ' + d.o; href = 'discounts'; h = `<p>${esc(d.wh || '')}</p><p class="note">${esc(d.req || '')}${d.ex ? ' · Ends ' + fmtDate(d.ex) : ''}</p><div class="row">${okUrl(d.link) ? `<a class="btn p sm" href="${esc(okUrl(d.link))}" target="_blank" rel="noopener">Find out more</a>` : ''}</div>`; } }
  if (t === 'service') { const s = (window.NGSHELP?.S || []).find(x => (x.id || slug(x.n)) === key); if (s) { title = s.n; href = 'help'; h = `<p>${esc(s.d || '')}</p>${s.a ? `<p class="note">${esc(s.a)}</p>` : ''}${s.ph || s.tel ? `<p><a href="tel:${esc(String(s.ph || s.tel).replace(/\s/g, ''))}">${esc(s.ph || s.tel)}</a></p>` : ''}<div class="row">${okUrl(s.web) ? `<a class="btn p sm" href="${esc(okUrl(s.web))}" target="_blank" rel="noopener">Details</a>` : ''}${dirBtn(s.a, s.pc)}</div>`; } }
  if (t === 'act') { const w = H.WO.find(x => slug(x.t) === key); if (w) { title = w.t; href = 'activities'; h = `<p>${esc(w.d || '')}</p><p class="note">${esc(w.when || '')} · ${esc(w.where || '')}</p><div class="row">${okUrl(w.url) ? `<a class="btn p sm" href="${esc(okUrl(w.url))}" target="_blank" rel="noopener">Details</a>` : ''}${dirBtn(w.where, w.pc)}</div>`; } }
  if (t === 'tr') { const x = L.TRAIN.find(z => slug(z.t) === key); if (x) { title = x.t; href = 'training'; h = `<p class="note">${esc(x.by)}</p><p>${esc(x.fmt || '')}</p><p><b>${esc(x.cost || '')}</b></p><p class="note">${esc(x.who || '')}</p>${okUrl(x.u) ? `<a class="btn p sm" href="${esc(okUrl(x.u))}" target="_blank" rel="noopener">Find out more</a>` : ''}`; } }
  if (!title) return `<div class="wrap">${back('home', 'Home')}<div class="empty">This item has ended or moved. <a href="#home">Back to the hub</a></div></div>`;
  const solo = PEOPLE.includes(t); L.track('item_view', { t, solo });
  if (solo) return `<div class="wrap solowrap"><article class="card itemc"><h1>${esc(title)}</h1>${h}<div class="row" style="margin-top:14px"><button class="btn o sm" data-shareitem="${esc(t + ':' + key)}" data-stitle="${esc(title)}">${si('share')} Send to someone</button></div><p class="note" style="margin-top:14px">Details can change, so please check with them before you go.</p></article>${L.POWERED}</div>`;
  return `<div class="wrap" style="max-width:760px">${back(href, META[href]?.[1] || 'Back', title)}<article class="card itemc"><h1 style="font-size:clamp(26px,4vw,36px)">${esc(title)}</h1>${h}<div class="row" style="margin-top:12px"><button class="btn o sm" data-shareitem="${esc(t + ':' + key)}" data-stitle="${esc(title)}">${si('share')} Share with another organisation</button><a class="btn s sm" href="#${href}">See more like this</a></div></article></div>`; };
const dirBtn = (where, pc) => where || pc ? `<a class="btn s sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((where || '') + ' ' + (pc || '') + ' Luton')}">${ic('map')} Directions</a>` : '';

/* =====================================================================
   7) VOLUNTEER HOURS + DESIGN TEMPLATES
   ===================================================================== */
let hTab = 'log';
V.hours = tab => { if (tab) hTab = tab; const l = store.get('hourslog', []), mine = l.filter(h => h.orgId && h.orgId === myId()), pend = mine.filter(h => h.status === 'pending'), conf = mine.filter(h => h.status === 'confirmed');
  const tot = {}; conf.forEach(h => tot[h.name] = (tot[h.name] || 0) + (+h.hrs || 0));
  const orgOpts = H.DIR.filter(o => o.cat !== 'funder').map(o => `<option value="${esc(o.id)}" ${o.id === myId() ? 'selected' : ''}>${esc(o.n)}</option>`).join('');
  return `<div class="wrap">${back('volunteering', 'Volunteering Opportunities', 'Volunteer hours')}<h1>Volunteer hours</h1><p class="lede">Volunteers linked to your organisation log their hours, you confirm them, and everyone sees a running total. Free.</p><p class="notice">For volunteers aged 18 and over. For under-18s (for example Duke of Edinburgh or students), use the <a href="#templates">certificate maker</a>: it makes the certificate on your device and saves nothing.</p>
  <div class="seg" style="margin:12px 0"><a class="btn sm ${hTab === 'log' ? 'p' : 's'}" href="#hours-log">Log hours</a><a class="btn sm ${hTab === 'confirm' ? 'p' : 's'}" href="#hours-confirm">Confirm hours${pend.length ? ` (${pend.length})` : ''}</a><a class="btn sm ${hTab === 'totals' ? 'p' : 's'}" href="#hours-totals">Totals</a></div>
  ${hTab === 'log' ? (volP() ? `<form class="form dlbox" id="hoursForm" style="max-width:640px"><input type="hidden" name="name" value="${esc(volP().name)}"><input type="hidden" name="orgId" value="${esc(volP().orgId)}"><input type="hidden" name="vid" value="${esc(volP().id)}"><p class="note">Logging as <b>${esc(volP().name)}</b> for ${esc(H.DIR.find(x => x.id === volP().orgId)?.n || 'your organisation')}.</p><div class="two"><label class="f">Date<input class="in" type="date" name="date" required max="${ISO(TODAY)}" value="${ISO(TODAY)}"></label><label class="f">Hours<input class="in" type="number" name="hrs" min="0.5" max="24" step="0.5" required></label></div><label class="f">What did you do?<input class="in" name="what" placeholder="e.g. Food bank shift"></label><button class="btn p">Log hours</button><p class="note">Your organisation confirms the hours before they count.</p></form>` : `<div class="empty"><p>Volunteers log hours through their organisation’s volunteer account.</p><a class="btn p sm" href="#volunteer">Volunteer accounts</a></div>`) : ''}
  ${hTab === 'confirm' ? (!prof() ? `<div class="empty">Sign in as your organisation to confirm hours. <button class="btn p sm" data-join>Join free</button></div>` : pend.length ? `<ul class="hlist">${pend.map(h => `<li><div><b>${esc(h.name)}</b><span>${esc(h.hrs)} hours · ${fmtDate(h.date)}${h.what ? ' · ' + esc(h.what) : ''}</span></div><button class="btn p sm" data-hok="${h.id}">Confirm</button><button class="btn s sm" data-hno="${h.id}">Not right</button></li>`).join('')}</ul>` : '<div class="empty">Nothing waiting. New hours show here for you to confirm.</div>') : ''}
  ${hTab === 'totals' ? (Object.keys(tot).length ? `<table class="t"><tr><th>Volunteer</th><th>Confirmed hours</th><th>Next milestone</th></tr>${Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([n, v]) => { const ms = [10, 25, 50, 100].find(m => v < m); return `<tr><td>${esc(n)}</td><td><b>${v}</b></td><td>${ms ? `${ms} hours (${ms - v} to go)` : '100+ hours'}${[10, 25, 50, 100].some(m => v >= m) ? ' · <a href="#templates">Certificate</a>' : ''}</td></tr>`; }).join('')}</table>` : '<div class="empty">No confirmed hours yet.</div>') : ''}
  <aside class="feature" style="margin-top:22px"><h2>Certificates in seconds</h2><p>Costs practically nothing. We design your certificate once, then anyone in your team can make perfect ones in seconds. Thank-you, attendance and achievement certificates all work the same way.</p><a class="btn y" href="#templates">See how it works</a></aside>
  <p class="note">Preview: hours are kept on this device. On the live site they’re saved to your organisation’s account.</p></div>`; };
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'hoursForm') return; e.preventDefault(); e.stopImmediatePropagation(); const o = L.formData(f), org = H.DIR.find(x => x.id === o.orgId); const l = store.get('hourslog', []); l.unshift({ id: 'h' + now(), ...o, org: org?.n || '', status: 'pending', at: now() }); store.set('hourslog', l.slice(0, 500)); f.reset(); toast('Logged. ' + (org?.n || 'The organisation') + ' will confirm it.'); L.track('hours_logged'); }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-hok],[data-hno]'); if (!b) return; const l = store.get('hourslog', []), h = l.find(x => x.id === (b.dataset.hok || b.dataset.hno)); if (!h) return; h.status = b.dataset.hok ? 'confirmed' : 'declined'; store.set('hourslog', l); if (b.dataset.hok) { pubAct(myId(), 'Confirmed volunteer hours'); const tot = l.filter(x => x.status === 'confirmed' && x.name === h.name && x.orgId === h.orgId).reduce((a, x) => a + (+x.hrs || 0), 0); const ms = [10, 25, 50, 100].find(m => tot >= m && tot - (+h.hrs) < m); toast(ms ? `${h.name} just reached ${ms} hours!` : 'Confirmed'); } L.render(); });

const TEMPL = [['Certificates', 'Course completion, awards, thank-yous and recognition.'], ['Rotas', 'Weekly rotas your team fills in and prints or shares.'], ['Event posters', 'Change the date, time and photo. Everything else stays on brand.'], ['Notices', 'Closures, prayer times, reminders, “we’re hiring”.'], ['Thank-you cards', 'For donors, volunteers and partners.']];
let cert = { name: 'Amina Khan', hrs: '25', date: ISO(TODAY), what: 'Food bank volunteering' };
const certSVG = () => { const p = prof(), o = H.DIR.find(x => x.id === myId()), org = o?.n || p?.org || 'Your organisation', c = o ? brandCol(o) : '#4545D6', d = new Date(cert.date || TODAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1123 794" class="certsvg" role="img" aria-label="Example certificate"><rect width="1123" height="794" fill="#FBFAF7"/><rect x="28" y="28" width="1067" height="738" fill="none" stroke="${c}" stroke-width="6" rx="18"/><rect x="46" y="46" width="1031" height="702" fill="none" stroke="${c}" stroke-opacity=".35" stroke-width="2" rx="12"/>
  <text x="561" y="170" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="30" font-weight="700" fill="${c}" letter-spacing="6">CERTIFICATE OF THANKS</text>
  <text x="561" y="240" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-size="24" fill="#5A5868">This is to thank</text>
  <text x="561" y="330" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="68" font-weight="800" fill="#1E1D2A">${esc(cert.name || 'Name')}</text><line x1="300" x2="823" y1="360" y2="360" stroke="${c}" stroke-opacity=".4" stroke-width="2"/>
  <text x="561" y="425" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-size="28" fill="#1E1D2A">for giving ${esc(cert.hrs || '0')} hours of ${esc(cert.what || 'volunteering')}</text>
  <text x="561" y="470" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-size="28" fill="#1E1D2A">with ${esc(org)}</text>
  <text x="561" y="560" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-size="22" fill="#5A5868">${esc(d)}</text>
  <line x1="190" x2="460" y1="660" y2="660" stroke="#1E1D2A" stroke-width="1.5"/><text x="325" y="690" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-size="18" fill="#5A5868">Signed</text>
  <circle cx="900" cy="640" r="62" fill="${c}"/><text x="900" y="632" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="34" font-weight="800" fill="#fff">${esc(cert.hrs || '0')}</text><text x="900" y="662" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-size="16" fill="#fff">HOURS</text>
  <text x="1060" y="96" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="22" font-weight="800" fill="#C42BE0">EXAMPLE</text></svg>`; };
V.templates = () => `<div class="wrap">${back('studio', 'Design & Print Studio', 'Your own design templates')}<h1>Your own design templates</h1><p class="lede">Costs practically nothing. We design your certificate once, then anyone in your team can make perfect ones in seconds. The same works for rotas, posters, notices and cards.</p>
  <div class="steps" style="margin:16px 0">${[['We design it once', 'Around your brand, at community rates. You approve the proof in writing before it’s used.'], ['Locked to your brand', 'Logo, colours and layout can’t be changed. Only the fields you choose can be filled in.'], ['Anyone can use it', 'From a young volunteer to an older trustee: type a name and date, and download a print-ready PDF or image.'], ['Ready when you need it', 'Make one certificate or a whole batch for an event in a few minutes.']].map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('')}</div>
  <section class="band" style="padding-top:6px"><div class="sec-h"><div><h2>Try it ${ex}</h2><p>A demo template. Yours is designed around your own brand.</p></div></div><p class="notice"><b>Nothing you type here is saved.</b> The certificate is made on your device and downloaded, so you can use it for young volunteers too (Duke of Edinburgh, students).</p>
  <div class="certwrap"><form class="form dlbox" id="certForm"><label class="f">Name<input class="in" name="name" value="${esc(cert.name)}"></label><div class="two"><label class="f">Hours<input class="in" name="hrs" inputmode="numeric" value="${esc(cert.hrs)}"></label><label class="f">Date<input class="in" type="date" name="date" value="${esc(cert.date)}"></label></div><label class="f">For<input class="in" name="what" value="${esc(cert.what)}"></label><button type="button" class="btn p sm" data-certpng>Download example (PNG)</button></form><div class="certprev" id="certPrev">${certSVG()}</div></div></section>
  <h2>Templates we make</h2><div class="grid">${TEMPL.map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p><button class="btn s sm" data-xq="template-design" data-pre='${esc(JSON.stringify({ kind: t, org: prof()?.org || '' }))}'>Ask for this</button></div>`).join('')}</div>
  <div class="feature" style="margin-top:20px"><h2>Get your own template</h2><p>Community rates. Every template is proof-approved by you before your team can use it.</p><button class="btn y" data-xq="template-design" data-pre='${esc(JSON.stringify({ org: prof()?.org || '' }))}'>Get started</button></div></div>`;
document.addEventListener('input', e => { if (!e.target.closest('#certForm')) return; cert = { ...cert, ...L.formData(e.target.closest('form')) }; $('#certPrev').innerHTML = certSVG(); });
document.addEventListener('click', e => { if (!e.target.closest('[data-certpng]')) return; const svg = certSVG().replace('class="certsvg"', 'width="2246" height="1588"'), img = new Image(); img.onload = () => { const cv = document.createElement('canvas'); cv.width = 2246; cv.height = 1588; cv.getContext('2d').drawImage(img, 0, 0); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'example-certificate.png'; document.body.append(a); a.click(); a.remove(); }); }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });

/* =====================================================================
   8) LANGUAGES  ·  10) INVITE  ·  11) SEASONAL PACKS
   ===================================================================== */
const LANGS = [['en', 'English'], ['ur', 'اردو · Urdu'], ['bn', 'বাংলা · Bengali'], ['pl', 'Polski · Polish'], ['ro', 'Română · Romanian'], ['ar', 'العربية · Arabic'], ['pa', 'ਪੰਜਾਬੀ · Punjabi']];
const langBar = () => `<div class="langbar"><label>${si('globe')}<span class="sr">Language</span><select class="in" data-lang data-ux-keep>${LANGS.map(([k, t]) => `<option value="${k}" ${store.get('lang', 'en') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>`;
document.addEventListener('change', e => { const s = e.target; if (s.dataset.lang == null) return; const v = s.value; store.set('lang', v);
  if (!LIVE) { toast(v === 'en' ? 'English' : 'Translation works once the hub is live'); return; }
  document.cookie = `googtrans=/en/${v}; path=/`; document.documentElement.dir = ['ur', 'ar'].includes(v) ? 'rtl' : 'ltr'; document.documentElement.lang = v; if (!window.google?.translate) { window.lchTE = () => new google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: 'ur,bn,pl,ro,ar,pa', autoDisplay: false }, 'gte'); document.body.insertAdjacentHTML('beforeend', '<div id="gte" hidden></div>'); const sc = document.createElement('script'); sc.src = 'https://translate.google.com/translate_a/element.js?cb=lchTE'; document.body.append(sc); } else location.reload(); });

const SEASONS = [
  ['christmas', 'Christmas', '#C7334F', [['Christmas Day', '2026-12-25'], ['Posters up by', '2026-12-04'], ['Last posting dates (Royal Mail, second class)', 'Check Royal Mail']], 'Christmas meals, toy and gift drives, carol events, closures and thank-yous.'],
  ['winter', 'Winter appeal', '#1C6FB8', [['Appeal launch', '2026-12-01'], ['Coldest weeks', 'January to February'], ['Thank-you and impact post', '2027-03-01']], 'Coats, warm packs, hot meals, warm spaces and emergency funds.'],
  ['ramadan', 'Ramadan', '#0B7F55', [['Ramadan begins (expected)', '2027-02-08'], ['Zakat and fundraising push', 'Last ten nights'], ['Posters up by', '2027-01-25']], 'Iftar events, food parcels, Zakat appeals, timetables and charity drives.'],
  ['eid', 'Eid', '#A634C8', [['Eid al-Fitr (expected)', '2027-03-09'], ['Eid al-Adha (expected)', '2027-05-16'], ['Qurbani appeal', 'From early May']], 'Eid prayers, Eid gifts for children, Qurbani appeals and greetings.'],
  ['vaisakhi', 'Vaisakhi', '#C8440F', [['Vaisakhi', '2027-04-14'], ['Posters up by', '2027-03-31']], 'Nagar kirtan, community langar, celebrations and greetings.'],
  ['school', 'Back to school', '#3A3FD9', [['Uniform and school bag drives', 'July and August'], ['Schools return', 'Early September (check Luton term dates)']], 'Uniform swaps, stationery drives, open evenings and term-time clubs.'],
  ['diwali', 'Diwali', '#D4870F', [['Diwali', '2027-10-29'], ['Posters up by', '2027-10-15']], 'Diwali celebrations, community meals, greetings and family events.'],
];
const KIT = ['A3 poster', '4 social posts', 'Story set', 'WhatsApp graphic', 'Leaflet', 'Roller banner (optional)'];
V.seasonal = () => `<div class="wrap">${back('studio', 'Design & Print Studio', 'Seasonal packs')}<h1>Seasonal packs</h1><p class="lede">The key dates of the year, with a ready campaign kit for each. Tell us your dates and we’ll make it in your brand at community rates.</p>
  <p class="notice">Islamic dates depend on the moon sighting and may move by a day. Check with your mosque or community before printing.</p>
  <div class="grid">${SEASONS.map(([k, t, c, dates, d]) => `<article class="card season" style="--sc:${c}"><div class="sbar"></div><h3>${t}</h3><p>${d}</p><ul class="sdates">${dates.map(([n, v]) => `<li><span>${esc(n)}</span><b>${/^\d{4}-/.test(v) ? fmtDate(v) : esc(v)}</b></li>`).join('')}</ul><p class="note"><b>Kit ${ex}:</b> ${KIT.join(' · ')}</p><div class="row"><button class="btn p sm" data-xq="seasonal-pack" data-pre='${esc(JSON.stringify({ pack: t }))}'>Order this pack</button>${dates.filter(x => /^\d{4}-/.test(x[1])).slice(0, 1).map(([n, v]) => bellBtn('season:' + k, t + ': ' + n, 'seasonal')).join('')}</div></article>`).join('')}</div>
  <p class="note" style="margin-top:12px">Nothing is ordered until you approve the proof in writing.</p></div>`;
/* season reminders know their date */
const _dateFor = dateFor; // seasonal keys resolve here
const seasonDate = key => { const k = key.split(':')[1], s = SEASONS.find(x => x[0] === k); return s ? (s[3].find(x => /^\d{4}-/.test(x[1])) || [])[1] || '' : ''; };

/* =====================================================================
   FREE SOCIAL MEDIA AUDIT + 5 POSTS (replaces the free post)
   ===================================================================== */
const AST = [['requested', 'Requested'], ['progress', 'In progress'], ['proof', 'Proof sent'], ['delivered', 'Delivered'], ['followup', 'Follow-up due']];
const myAudit = () => (store.get('audits', []).find(a => a.orgId === myId()) || null);
const auditStatus = a => (store.get('auditstatus', {})[a?.id]?.s) || a?.status || 'requested';
const eligible = () => { const id = myId(); return !!(id && L.isVerified(id) && pct(id) === 100); };
const auditFull = () => !!store.get('auditfull', false);
window.LCH_AUDITSTATUS = () => { const p = prof(); if (!p || p.pending) return ''; const a = myAudit();
  if (a) return `<div class="freestat">${tic('freepost', 'ti sm')}<div><b>Your free audit: ${AST.find(x => x[0] === auditStatus(a))?.[1] || 'Requested'}</b><p>${auditStatus(a) === 'delivered' ? 'Your 5 posts are ready to download.' : 'We’ll send your 5 posts as proofs to approve first.'}</p></div><a class="btn s sm" href="#freepost">See it</a></div>`;
  return `<div class="freestat">${tic('freepost', 'ti sm')}<div><b>Free social media and website audit + 5 HD posts</b><p>${eligible() ? 'You’re eligible. Limited places each month.' : 'Finish and verify your profile to claim it.'}</p></div><a class="btn ${eligible() ? 'p' : 's'} sm" href="#${eligible() ? 'freepost' : 'setup'}">${eligible() ? 'Claim it' : 'Set up'}</a></div>`; };
const GOALS = ['More followers', 'More donations', 'More volunteers', 'Fuller events', 'A consistent look', 'Save our team time'];
const PLATF = ['Instagram', 'Facebook', 'TikTok', 'WhatsApp', 'LinkedIn', 'X'];
const RHYTHM = ['Rarely', 'About once a month', 'Every week', 'A few times a week', 'Every day'];
const auditForm = () => { const d = orgData(myId()), o = H.DIR.find(x => x.id === myId()) || {};
  return `<form class="form" id="auditForm">
  <fieldset class="f"><legend>Where do you post?</legend><div class="seg radios">${PLATF.map(p => `<label><input type="checkbox" name="platforms" value="${p}" ${p === 'Instagram' && d.ig ? 'checked' : ''}> ${p}</label>`).join('')}</div></fieldset>
  <label class="f">Instagram<input class="in" name="ig" value="${esc(d.ig || '')}" placeholder="@yourname"></label><label class="f">Facebook page<input class="in" name="fb" value="${esc(d.fb || '')}"></label><label class="f">Website<input class="in" name="site" value="${esc(d.web || o.web || '')}" placeholder="https://"></label><label class="f">Other links (TikTok, YouTube…)<input class="in" name="other" value=""></label>
  <fieldset class="f"><legend>How often do you post now?</legend><div class="seg radios">${RHYTHM.map(r => `<label><input type="radio" name="rhythm" value="${r}" required> ${r}</label>`).join('')}</div></fieldset>
  <fieldset class="f"><legend>What do you want your posts to do?</legend><div class="seg radios">${GOALS.map(g => `<label><input type="checkbox" name="goals" value="${g}"> ${g}</label>`).join('')}</div></fieldset>
  <label class="f">Anything coming up we should design for?<small>Campaigns, events or appeals in the next few months</small><textarea class="in" name="upcoming"></textarea></label>
  <label class="f">Your logo and brand files<small>${o.lg || d.logoAt ? 'We’ll use the logo and colours from your profile. Add anything else here.' : 'Logo, fonts or colours, if you have them'}</small><input class="in" type="file" name="files" multiple accept="image/*,.pdf,.svg,.ai,.eps"></label>
  <label class="f">Posts or pages you like the look of<small>Links to examples from anyone</small><textarea class="in" name="refs" placeholder="https://"></textarea></label>
  <label class="chk"><input type="checkbox" name="consent" required> I understand the 5 posts come as proofs for us to approve in writing before they’re delivered, and we check them before posting.</label>
  <button class="btn p">Claim my free audit</button></form>`; };
window.LCH_WZ = Object.assign(window.LCH_WZ || {}, { auditForm: { t: 'Claim your free audit', d: 'A few quick questions so we can look at your social media and website properly and design your 5 posts.', icon: 'phone', done: 'You’re on the list', ask: { platforms: 'Where do you post?', ig: 'Your social media', site: 'Your website', rhythm: 'How often do you post now?', goals: 'What do you want your posts to do?', upcoming: 'Anything coming up?', files: 'Your brand files', refs: 'Any examples you like?' } } });
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'auditForm') return; e.preventDefault(); e.stopImmediatePropagation(); const fd = new FormData(f), o = L.formData(f); o.platforms = fd.getAll('platforms').join(', '); o.goals = fd.getAll('goals').join(', '); o.files = [...fd.getAll('files')].filter(x => x.name).map(x => x.name).join(', '); o.orgId = myId(); o.org = prof()?.org || ''; o.title = 'Free audit: ' + o.org;
  const kind = auditFull() ? 'audit-waitlist' : 'audit-request', l = store.get('audits', []); l.unshift({ id: 'au' + now(), orgId: myId(), at: now(), status: auditFull() ? 'waitlist' : 'requested' }); store.set('audits', l);
  L.submit(kind, o, '', auditFull() ? { title: 'You’re on the waitlist', text: 'This month’s places are full. We’ll be in touch as soon as a place opens.' } : { title: 'You’re on the list', text: 'We’ll look at your socials and send your 5 posts as proofs to approve.' }); }, true);
const auditExample = () => `<div class="wrap">${back('freepost', 'Free audit', 'Example audit')}<h1>Example audit ${ex}</h1><p class="lede">What you get, using a made-up organisation. Yours is written about your own accounts.</p>
  <div class="grid audx">${[['Profile and bio', 'Clear name and photo. The bio doesn’t say what you do or where. Suggest: “Hot meals and support in Bury Park. Fridays 6pm. Volunteer with us ↓”.'], ['Consistency', 'Four different logo versions and six fonts in the last 20 posts. People don’t always recognise it’s you.'], ['Branding', 'Strong colours in the logo, but they’re rarely used. A simple set of 3 colours and 2 fonts would tie everything together.'], ['Posting rhythm', 'Bursts of posts around events, then quiet for weeks. A steady 2 posts a week keeps you in people’s feeds.'], ['What’s working', 'Photos of real volunteers get 3 times the likes of text graphics. Thank-you posts get the most shares.'], ['Where to improve', 'Add a link in bio page, captions with a clear next step, and alt text for accessibility.'], ['Website', 'The donate button is three clicks deep and the opening times are out of date. Phone visitors have to zoom to read the menu.']].map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
  <h2 style="margin-top:20px">Your 5 posts</h2><div class="posts5">${['Who we are', 'Volunteer with us', 'This Friday', 'Thank you', 'Donate'].map((t, i) => `<div class="post5" style="--h:${[245, 290, 160, 20, 200][i]}"><span>${t}</span><small>Free from your audit</small></div>`).join('')}</div>
  <h2 style="margin-top:20px">Where we can help next</h2><div class="steps">${[['Campaign kits', 'One matching set for each appeal or event, across every platform.'], ['Your own templates', 'Locked to your brand so your team can make posts in seconds.'], ['Scheduling', 'A month of posts planned and scheduled for you.'], ['Automation', 'Posts that make themselves, like weekly totals or new volunteer thank-yous.']].map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('')}</div>
  <div class="feature" style="margin-top:20px"><h2>Book a 15-minute chat about your results</h2><p>We’ll walk you through it and answer questions. No obligation.</p><a class="btn y" href="#freepost">Claim your own audit</a></div></div>`;
V.freepost = id => { if (id === 'example') return auditExample(); const p = prof(), a = p && myAudit(), st = a && auditStatus(a);
  return `<div class="wrap">${back('tools', 'Marketing support', 'Free audit')}<h1>Free audit of your social media and website</h1><p class="lede">Plus 5 free HD posts in your brand: a taste of how we can help. For verified Luton organisations, so you’ll need to sign up and verify first.</p>
  <div class="grid">${[['An honest audit', 'Your social media and website: profile, bio, consistency, branding, posting rhythm, what’s working and what to change.'], ['5 free HD posts in your brand', 'Made by SMR in an improved, consistent style. Sent as proofs to approve before delivery.'], ['Where we can help', 'A short plan, with a preview of how campaign kits, templates and scheduling could run for you.']].map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
  <p style="margin:14px 0"><a href="#freepost-example">See an example audit</a> · <b>Limited places each month.</b></p>
  ${!p ? `<div class="empty"><p>Join free, finish your profile and verify to claim your audit.</p><button class="btn p" data-join>Join free</button></div>`
    : a ? `<div class="dlbox"><h3>Your audit</h3><ol class="atl">${AST.slice(0, 4).map(([k, t]) => { const i = AST.findIndex(x => x[0] === st), j = AST.findIndex(x => x[0] === k); return `<li class="${a.status === 'waitlist' ? '' : j <= i ? 'ok' : ''}">${t}</li>`; }).join('')}</ol>${a.status === 'waitlist' ? '<p>You’re on the waitlist. We’ll be in touch when a place opens.</p>' : st === 'proof' ? '<p>Your proofs are ready to check. <a href="#jobs">Approve or ask for changes in Design jobs</a>. Nothing is delivered until you approve in writing.</p>' : ['delivered', 'followup'].includes(st) ? `<p>Your 5 posts are in <a href="#jobs">Design jobs</a> as HD downloads, labelled “Free from your audit”. Check them before you post.</p><button class="btn p" data-xq="audit-chat" data-pre='${esc(JSON.stringify({ org: p.org || '' }))}'>Book a 15-minute chat about your results</button><p class="invl">Know an organisation that would love this? <button class="linkbtn" data-xq="invite">Invite them</button>. When they verify, you get a free seasonal post in your brand (e.g. Ramadan, Eid, Christmas, back to school).</p>` : `<p>Requested ${ago(a.at)}. We’ll start soon and send your posts as proofs to approve.</p>`}</div>`
    : !eligible() ? `<div class="sucard">${ring(myId() ? pct(myId()) : 0)}<div class="su-t"><b>Finish and verify to claim your free audit</b><p>${myId() ? (L.isVerified(myId()) ? '' : 'Verify your organisation, ') + (pct(myId()) < 100 ? 'complete your profile' : '') : 'Link your account to your organisation'}.</p></div><a class="btn p sm" href="#setup">Set up your organisation</a></div>`
    : `<div class="dlbox"><h3>${auditFull() ? 'This month’s places are full' : 'You’re eligible'}</h3><p>${auditFull() ? 'Join the waitlist and we’ll be in touch when a place opens.' : 'Answer a few quick questions and we’ll get started.'}</p>${auditForm()}</div>`}
  ${a && ['delivered', 'followup'].includes(st) ? '' : '<p class="note" style="margin-top:12px">Know a group that should be here? <button class="linkbtn" data-xq="invite">Invite them</button>. When they verify, you both move up the audit list.</p>'}</div>`; };
XQ['audit-chat'] = ['Book a 15-minute chat', 'Tell us when suits you. We’ll call or meet online.', [['org', 'Organisation'], ['when', 'Days and times that suit you'], ['contact', 'Best number or email']]];
Object.assign(ADMIN_LABEL, { 'audit-request': 'Free audit request', 'audit-waitlist': 'Free audit waitlist', 'audit-chat': 'Audit results chat' });
const auditAdmin = () => { const reqs = L.subs.filter(x => x.kind === 'audit-request' || x.kind === 'audit-waitlist'), S = store.get('auditstatus', {}), cap = store.get('auditcap', 8), month = ISO(TODAY).slice(0, 7), used = reqs.filter(x => x.kind === 'audit-request' && ISO(new Date(x.at)).startsWith(month)).length;
  const cnt = k => reqs.filter(x => (S[x.id]?.s || (x.kind === 'audit-waitlist' ? 'waitlist' : 'requested')) === k).length;
  const fu = reqs.filter(x => S[x.id]?.s === 'delivered' && S[x.id].at).map(x => { const d = Math.floor((now() - S[x.id].at) / DAY); return d >= 21 ? [x, '21-day follow-up'] : d >= 7 ? [x, '7-day follow-up'] : null; }).filter(Boolean);
  return `<section class="admx dlbox" style="margin-top:16px"><h3>Audits</h3><div class="tts-g">${[...AST.slice(0, 4), ['waitlist', 'Waitlist']].map(([k, t]) => `<div><b>${cnt(k)}</b><span>${t}</span></div>`).join('')}<div><b>${fu.length}</b><span>Follow-up due</span></div></div>
  <div class="row" style="margin-top:12px;align-items:end"><label class="f sm">Places this month<input class="in" type="number" min="0" id="auditCap" value="${cap}"></label><span class="note">${used} of ${cap} used${used >= cap ? ' · full, new claims go to the waitlist' : ''}</span><label class="f sm">Seasonal post rewards per organisation<input class="in" type="number" min="0" id="inviteCap" value="${store.get('invitecap', 3)}"></label><button class="btn s sm" data-auditcap>Save</button></div>
  ${reqs.length ? `<table class="t" style="margin-top:10px"><tr><th>Organisation</th><th>Requested</th><th>Status</th></tr>${reqs.map(x => `<tr><td>${esc(x.data?.org || x.org || '')}</td><td>${fmtDate(x.at)}</td><td><select class="in" data-auditst="${esc(x.id)}" data-ux-keep>${[...AST.slice(0, 4), ['waitlist', 'Waitlist']].map(([k, t]) => `<option value="${k}" ${(S[x.id]?.s || (x.kind === 'audit-waitlist' ? 'waitlist' : 'requested')) === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td></tr>`).join('')}</table>` : '<p class="note">No requests yet.</p>'}
  ${fu.length ? `<p><b>Follow-ups due:</b> ${fu.map(([x, t]) => `${esc(x.data?.org || '')} (${t})`).join(', ')}</p>` : ''}<p class="note">The 5 posts go through Design jobs: proof sent → approved in writing → delivered as HD downloads labelled “Free from your audit”. Dashboard reminders at 7 and 21 days after delivery.</p></section>`; };
document.addEventListener('click', e => { if (e.target.closest('[data-auditcap]')) { const v = +$('#auditCap').value || 0; store.set('auditcap', v); store.set('invitecap', +$('#inviteCap').value || 0); store.set('auditfull', L.subs.filter(x => x.kind === 'audit-request' && ISO(new Date(x.at)).startsWith(ISO(TODAY).slice(0, 7))).length >= v); toast('Saved'); L.render(); } });
document.addEventListener('change', e => { const s = e.target; if (s.dataset.auditst == null) return; const S = store.get('auditstatus', {}); S[s.dataset.auditst] = { s: s.value, at: s.value === 'delivered' ? now() : S[s.dataset.auditst]?.at }; store.set('auditstatus', S); toast('Status updated'); });

const inviteReward = () => { const a = myAudit(); return a && ['delivered', 'followup'].includes(auditStatus(a)) ? `When they verify, you get a free seasonal post in your brand (up to ${store.get('invitecap', 3)}).` : 'When they verify, you both move up the free audit list.'; };

/* =====================================================================
   VERIFICATION — proof by organisation type, SMR Studio queue
   ===================================================================== */
const VTYPE = [['charity', 'Registered charity', 'heart'], ['school', 'School or academy', 'school'], ['company', 'Company or CIC', 'building'], ['faith', 'Mosque or place of faith', 'faith'], ['group', 'Community group (not registered)', 'people']];
const VROLE = ['Trustee', 'Staff member', 'Imam or committee', 'Volunteer lead', 'Headteacher or school office', 'Other'];
const domainOf = u => String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].toLowerCase();
const howVerify = () => modal(`<div class="mhead"><h3>How we verify</h3>${closeX}</div><p>We check that the person claiming a listing really works or volunteers for that organisation. Then it gets the <span class="verified">✓ Verified</span> badge.</p>
  <dl class="bdgrules"><dt>Registered charities</dt><dd>We check the charity number on the Charity Commission register.</dd><dt>Schools</dt><dd>We check the school’s URN on the government’s Get Information About Schools service.</dd><dt>Companies and CICs</dt><dd>We check the company number on Companies House.</dd><dt>Mosques, places of faith and community groups</dt><dd>We phone the public number listed for them, or check a photo of a letterhead or noticeboard, or a reference from a trustee or imam.</dd></dl>
  <p>Signing up with an email at the organisation’s own website address helps us check faster. The badge only shows once a person on our team has approved it.</p>`);
const verifyModal = (orgId) => { if (!prof()) return needAcct('Verifying your organisation needs a free account.'); const o = H.DIR.find(x => x.id === orgId) || {}, em = prof().email || '', dm = domainOf(o.web), match = dm && em.toLowerCase().endsWith('@' + dm), guess = o.cat === 'school' ? 'school' : o.cat === 'faith' ? 'faith' : o.cat === 'charity' ? 'charity' : '';
  modal(`<div class="mhead"><div><span class="note">Verify</span><h3 style="margin:2px 0 0">${esc(o.n || prof().org || 'Your organisation')}</h3></div>${closeX}</div>
  <form class="form" id="verifyForm" data-org="${esc(orgId)}">
  <fieldset class="f"><legend>What kind of organisation is it?</legend><div class="seg radios vtypes">${VTYPE.map(([k, t]) => `<label><input type="radio" name="vtype" value="${k}" required ${guess === k ? 'checked' : ''}> ${t}</label>`).join('')}</div></fieldset>
  <div class="vproof" data-for="charity"><label class="f">Charity number<input class="in" name="charityNo" inputmode="numeric" placeholder="e.g. 1234567"></label><p class="note">${LIVE ? 'We check it against the Charity Commission register.' : 'Preview: checked against the Charity Commission register once the hub is live.'}</p></div>
  <div class="vproof" data-for="school"><label class="f">School URN<small>Your Unique Reference Number on Get Information About Schools</small><input class="in" name="urn" inputmode="numeric" placeholder="e.g. 109000"></label></div>
  <div class="vproof" data-for="company"><label class="f">Companies House number<input class="in" name="companyNo" placeholder="e.g. 12345678"></label></div>
  <div class="vproof" data-for="faith group"><fieldset class="f"><legend>How can we check?</legend><div class="seg radios">${[['call', 'Call our public number'], ['photo', 'Photo of a letterhead or noticeboard'], ['ref', 'A trustee or imam reference']].map(([k, t]) => `<label><input type="radio" name="how" value="${k}"> ${t}</label>`).join('')}</div></fieldset><label class="f">Photo (if you chose a photo)<input class="in" type="file" name="photo" accept="image/*,.pdf"></label><label class="f">Reference name and contact (if you chose a reference)<input class="in" name="ref"></label></div>
  <fieldset class="f"><legend>Your role</legend><div class="seg radios">${VROLE.map(r => `<label><input type="radio" name="role" value="${r}" required> ${r}</label>`).join('')}</div></fieldset>
  <label class="f">Your name<input class="in" name="name" required value="${esc(prof().name || '')}"></label>
  <p class="${match ? 'okline' : 'note'}">${match ? si('check') + ` Your email is at ${esc(dm)}, which helps us check faster.` : `Tip: signing up with an email at your organisation’s own web address${dm ? ' (' + esc(dm) + ')' : ''} helps us check faster.`}</p>
  <button class="btn p">Send for checking</button><p class="note"><button type="button" class="linkbtn" data-howverify>How we verify</button>. The badge shows once our team approves it.</p></form>`);
  syncVproof(); };
const syncVproof = () => { const f = $('#verifyForm'); if (!f) return; const t = f.querySelector('[name=vtype]:checked')?.value || ''; $$('.vproof', f).forEach(d => { const on = d.dataset.for.split(' ').includes(t); d.hidden = !on; $$('input', d).forEach(i => { i.disabled = !on; }); }); };
document.addEventListener('change', e => { if (e.target.name === 'vtype' && e.target.closest('#verifyForm')) syncVproof(); });
document.addEventListener('click', e => { const h = e.target.closest('[data-howverify]'); if (h) { e.preventDefault(); return howVerify(); }
  const b = e.target.closest('[data-xq="verify-claim"]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); let pre = {}; try { pre = JSON.parse(b.dataset.pre || '{}'); } catch (er) { } verifyModal(pre.orgId || myId() || (location.hash.startsWith('#org-') ? location.hash.slice(5) : '')); } }, true);
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'verifyForm') return; e.preventDefault(); e.stopImmediatePropagation(); const o = L.formData(f), org = H.DIR.find(x => x.id === f.dataset.org);
  if (o.vtype === 'charity' && !/^\d{6,8}$/.test(o.charityNo || '')) return toast('Add your charity number'); if (o.vtype === 'school' && !/^\d{6}$/.test(o.urn || '')) return toast('Add your 6-digit URN'); if (o.vtype === 'company' && !/^[A-Z0-9]{8}$/i.test(o.companyNo || '')) return toast('Add your 8-character company number'); if (['faith', 'group'].includes(o.vtype) && !o.how) return toast('Choose how we can check');
  o.photo = f.photo?.files?.[0]?.name || ''; o.orgId = f.dataset.org; o.org = org?.n || prof()?.org || ''; o.email = prof()?.email || ''; o.domainMatch = String(!!(domainOf(org?.web) && o.email.toLowerCase().endsWith('@' + domainOf(org?.web)))); o.title = 'Verification: ' + o.org;
  setOrgData(f.dataset.org, { claimAt: now() }); L.submit('verify-claim', o, '', { title: 'Sent for checking', text: 'We’ll check it, usually within 2 working days. The Verified badge shows once it’s approved.' }); }, true);
const VST = [['pending', 'Pending'], ['callback', 'Call back'], ['approved', 'Approved'], ['rejected', 'Rejected']];
const verAdmin = () => { const reqs = L.subs.filter(x => x.kind === 'verify-claim'), S = store.get('verstatus', {}), st = x => S[x.id]?.s || (L.isVerified(x.data?.orgId) ? 'approved' : 'pending'), old = reqs.filter(x => st(x) === 'pending' && now() - x.at > 48 * 36e5).length;
  return `<section class="admx dlbox" style="margin-top:16px"><h3>Verifications</h3><div class="tts-g">${VST.map(([k, t]) => `<div><b>${reqs.filter(x => st(x) === k).length}</b><span>${t}</span></div>`).join('')}</div>${old ? `<p class="okline warnl">${old} waiting over 48 hours</p>` : ''}
  ${reqs.length ? `<table class="t" style="margin-top:10px"><tr><th>Organisation</th><th>Proof</th><th>Status and notes</th></tr>${reqs.map(x => { const d = x.data || {}; return `<tr><td><b>${esc(d.org || '')}</b><br><span class="note">${esc(d.name || '')}, ${esc(d.role || '')} · ${fmtDate(x.at)}</span></td><td class="note">${esc(VTYPE.find(v => v[0] === d.vtype)?.[1] || '')}${d.charityNo ? ' · Charity ' + esc(d.charityNo) : ''}${d.urn ? ' · URN ' + esc(d.urn) : ''}${d.companyNo ? ' · Co. ' + esc(d.companyNo) : ''}${d.how ? ' · ' + esc(d.how) : ''}${d.domainMatch === 'true' ? ' · email domain matches' : ''}</td><td><select class="in" data-verst="${esc(x.id)}" data-ux-keep>${VST.map(([k, t]) => `<option value="${k}" ${st(x) === k ? 'selected' : ''}>${t}</option>`).join('')}</select><input class="in" data-vernote="${esc(x.id)}" placeholder="Notes" value="${esc(S[x.id]?.n || '')}" style="margin-top:6px"></td></tr>`; }).join('')}</table>` : '<p class="note">No claims yet.</p>'}
  <p class="note">The badge shows only once the claim is approved in the approval queue. Live: charity numbers are checked against the Charity Commission register, URNs against Get Information About Schools and company numbers against Companies House.</p></section>`; };
document.addEventListener('change', e => { const t = e.target; if (t.dataset.verst == null && t.dataset.vernote == null) return; const id = t.dataset.verst || t.dataset.vernote, S = store.get('verstatus', {}); S[id] = { ...(S[id] || {}), ...(t.dataset.verst != null ? { s: t.value } : { n: t.value }) }; store.set('verstatus', S); toast('Saved'); });

const injJoin = () => { const jf = $('#joinForm'); const btn = jf && jf.querySelector('button:not([type=button])'); if (btn && !jf.querySelector('[name=adult]')) btn.insertAdjacentHTML('beforebegin', `<label class="chk quiet18"><input type="checkbox" name="adult" required> I’m 18 or over</label><p class="note">By joining you agree to the <a href="#terms">Terms of use</a> and our <a href="#privacy">Privacy notice</a>.</p>`); };
setTimeout(() => { const mb = $('#mbox'); if (mb) new MutationObserver(() => injJoin()).observe(mb, { childList: true, subtree: true }); const mn = $('#main'); if (mn) new MutationObserver(() => injJoin()).observe(mn, { childList: true, subtree: true }); }, 0);

Object.assign(ADMIN_LABEL, { 'team-login': 'Team member login request' });
XQ['team-login'] = ['Add a team member', 'Each person gets their own free login, so nobody needs to share a password. Team members must be 18 or over.', [['org', 'Organisation'], ['name', 'Their name'], ['email', 'Their work email'], ['role', 'Their role']]];

/* =====================================================================
   VOLUNTEERS: join only under an approved organisation (18+), light account
   ===================================================================== */
const volP = () => store.get('volprofile', null);
const volLinked = () => volP()?.status === 'linked';
const inviteCode = id => (id || '').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7).toString(36);
const inviteUrl = id => LIVE_BASE + '#volunteer-join-' + id + '-' + inviteCode(id);
const SKILLS = ['Driving', 'Cooking', 'Admin', 'Social media', 'Teaching or tutoring', 'Sport and coaching', 'Languages', 'Lifting and carrying', 'IT', 'First aid', 'Fundraising', 'Befriending'];
const AVAIL = ['Weekday mornings', 'Weekday afternoons', 'Weekday evenings', 'Weekends'];
const myVols = () => store.get('orgvols', []).filter(v => v.orgId === myId());
const volJoinForm = (orgId, viaInvite) => { const o = H.DIR.find(x => x.id === orgId);
  return `<form class="form dlbox" id="volJoin" data-org="${esc(orgId || '')}" data-invite="${viaInvite ? 1 : ''}">${o ? `<p class="okline">${si('check')} ${viaInvite ? 'You’ve been invited by' : 'Joining'} ${esc(o.n)}</p>` : `<label class="f">Your organisation<select class="in" name="orgId" required><option value="">Choose</option>${H.DIR.filter(x => x.cat !== 'funder').map(x => `<option value="${esc(x.id)}">${esc(x.n)}</option>`).join('')}</select></label><p class="note">Not listed? <button type="button" class="linkbtn" data-xq="org-request">Request to add your organisation</button>. You can join once it’s approved.</p>`}
  <div class="two"><label class="f">Your name<input class="in" name="name" required></label><label class="f">Email<input class="in" type="email" name="email" required></label></div>
  <label class="chk quiet18"><input type="checkbox" name="adult" required> I’m 18 or over</label><button class="btn p">Join as a volunteer</button><p class="note">${viaInvite ? 'You’ll be linked to the organisation straight away.' : 'The organisation confirms you before you’re linked.'} By joining you agree to the <a href="#terms">Terms of use</a> and our <a href="#privacy">Privacy notice</a>.</p></form>`; };
V.volunteer = id => { const v = volP();
  if (id && id.startsWith('join-')) { const rest = id.slice(5), i = rest.lastIndexOf('-'), oid = rest.slice(0, i), code = rest.slice(i + 1), ok = H.DIR.some(x => x.id === oid) && code === inviteCode(oid);
    return `<div class="wrap" style="max-width:640px">${back('home', 'Home', 'Volunteer invite')}<h1>Join as a volunteer</h1>${ok ? volJoinForm(oid, true) : '<div class="empty">This invite link isn’t valid. Ask your organisation for a new one.</div>'}</div>`; }
  if (!v) return `<div class="wrap" style="max-width:720px">${back('volunteering', 'Volunteering Opportunities', 'Volunteer accounts')}<h1>Volunteer accounts</h1><p class="lede">For adults who volunteer with a Luton organisation. Join through your organisation: use the invite link they send you, or choose them below and they’ll confirm you.</p>${volJoinForm('', false)}</div>`;
  const o = H.DIR.find(x => x.id === v.orgId), hrs = store.get('hourslog', []).filter(h => h.vid === v.id), conf = hrs.filter(h => h.status === 'confirmed').reduce((a, h) => a + (+h.hrs || 0), 0), nom = store.get('spotnoms', []).find(n => n.vid === v.id && !n.answered);
  const roles = (window.NGSVOL || []).filter(r => !(v.skills || []).length || (v.skills || []).some(sk => (r.t + ' ' + (r.d || '')).toLowerCase().includes(sk.split(' ')[0].toLowerCase()))).slice(0, 4);
  return `<div class="wrap">${back('volunteering', 'Volunteering Opportunities', 'My volunteering')}<h1>Hello, ${esc(v.name.split(' ')[0])}</h1>
  ${v.status !== 'linked' ? `<div class="remnote">${si('clock')}<span>Waiting for <b>${esc(o?.n || 'your organisation')}</b> to confirm you. You can fill in your profile meanwhile.</span></div>` : `<p class="lede">Volunteering with <b>${esc(o?.n || '')}</b>.</p>`}
  ${nom ? `<div class="dlbox" style="margin-top:12px"><h3>You’ve been nominated for Volunteer Spotlight</h3><p>${esc(o?.n || 'Your organisation')} would like to feature you this month. Only your first name and your organisation are shown.</p><div class="row"><button class="btn p sm" data-spotok="${esc(nom.id)}">Yes, I’m happy to be featured</button><button class="btn s sm" data-spotno="${esc(nom.id)}">No thanks</button></div></div>` : ''}
  <div class="accx"><div class="qcat"><span>Confirmed hours</span><b class="badge">${conf}</b></div><a class="qcat" href="#hours-log"><span>Log hours</span><b class="badge zero">${hrs.filter(h => h.status === 'pending').length} waiting</b></a><button class="qcat" data-xq="vol-reference" data-pre='${esc(JSON.stringify({ name: v.name, org: o?.n || '' }))}'><span>Ask for a certificate or reference</span></button></div>
  <form class="form dlbox" id="volProf" style="margin-top:16px"><h3>Your profile</h3><fieldset class="f"><legend>Skills</legend><div class="checks">${SKILLS.map(sk => `<label><input type="checkbox" name="skills" value="${esc(sk)}" ${(v.skills || []).includes(sk) ? 'checked' : ''}>${esc(sk)}</label>`).join('')}</div></fieldset><fieldset class="f"><legend>When are you free?</legend><div class="seg radios">${AVAIL.map(a => `<label><input type="checkbox" name="avail" value="${a}" ${(v.avail || []).includes(a) ? 'checked' : ''}> ${a}</label>`).join('')}</div></fieldset><label class="chk"><input type="checkbox" name="alerts" ${v.alerts ? 'checked' : ''}> Email me when a role matches my skills</label><button class="btn p sm">Save</button></form>
  <h2 style="margin-top:20px">Roles that might suit you</h2><ul class="pg-list">${roles.map(r => `<li><a href="#role-${esc(r.id)}"><b>${esc(r.t)}</b><span>${esc(r.org || '')}</span></a></li>`).join('') || '<li>Add your skills to see matches.</li>'}</ul>
  <p class="note" style="margin-top:14px"><button class="linkbtn" data-volleave>Leave and delete my volunteer account</button></p></div>`; };
document.addEventListener('submit', e => { const f = e.target; if (f.id === 'volJoin') { e.preventDefault(); e.stopImmediatePropagation(); const o = L.formData(f), orgId = f.dataset.org || o.orgId, inv = !!f.dataset.invite, v = { id: 'v' + now(), name: o.name, email: o.email, orgId, status: inv ? 'linked' : 'pending', at: now() }; store.set('volprofile', v);
    const l = store.get('orgvols', []); l.unshift({ ...v }); store.set('orgvols', l); L.submit('vol-join', { title: 'Volunteer joined: ' + v.name, orgId, name: v.name, via: inv ? 'invite' : 'pick' }, '', { title: inv ? 'You’re in' : 'Request sent', text: inv ? 'You’re linked to your organisation.' : 'Your organisation will confirm you. You can fill in your profile meanwhile.' }); location.hash = '#volunteer'; }
  if (f.id === 'volProf') { e.preventDefault(); e.stopImmediatePropagation(); const fd = new FormData(f), v = volP(); v.skills = fd.getAll('skills'); v.avail = fd.getAll('avail'); v.alerts = !!fd.get('alerts'); store.set('volprofile', v); toast('Saved'); } }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-volleave],[data-volok],[data-volno],[data-spotok],[data-spotno],[data-volinv]'); if (!b) return; e.preventDefault();
  if ('volleave' in b.dataset) { store.set('volprofile', null); toast('Your volunteer account has been deleted'); location.hash = '#volunteering'; }
  if (b.dataset.volok || b.dataset.volno) { const l = store.get('orgvols', []), v = l.find(x => x.id === (b.dataset.volok || b.dataset.volno)); if (v) { v.status = b.dataset.volok ? 'linked' : 'declined'; store.set('orgvols', l); const me = volP(); if (me && me.id === v.id) { me.status = v.status; store.set('volprofile', me); } pubAct(myId(), 'Replied to a volunteer'); } L.render(); }
  if (b.dataset.spotok || b.dataset.spotno) { const l = store.get('spotnoms', []), n = l.find(x => x.id === (b.dataset.spotok || b.dataset.spotno)); if (n) { n.answered = 1; n.consent = !!b.dataset.spotok; store.set('spotnoms', l); if (n.consent) L.submit('spotlight', { title: 'Volunteer Spotlight: ' + n.first, first: n.first, org: n.org, orgId: n.orgId, why: n.why, consent: 'yes', month: ISO(TODAY).slice(0, 7) }, '', { title: 'Thank you', text: 'You’ll be featured once the hub team has checked it. Only your first name and organisation are shown.' }); else toast('No problem'); } L.render(); }
  if ('volinv' in b.dataset) { const u = inviteUrl(myId()); modal(`<div class="mhead"><h3>Invite your volunteers</h3>${closeX}</div><p>Share this link or QR code with your adult volunteers (18+). They’ll be linked to your organisation when they join.</p><div class="msg" id="invU">${esc(u)}</div><div class="row" style="margin:10px 0">${copyBtn('#invU', 'Copy link')}<a class="btn s sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Join our volunteer team on the Luton Community Hub, so you can log your hours and see new roles: ' + u)}">${ic('wa')} WhatsApp</a></div><div style="max-width:220px">${qrSVG(u, 220)}</div>`); } });
V.myvols = () => { if (!prof()) return `<div class="wrap">${back('mine', 'Your organisation', 'Your volunteers')}<div class="empty">Sign in as your organisation to see your volunteers. <button class="btn p sm" data-join>Join free</button></div></div>`;
  const vs = myVols(), pend = vs.filter(v => v.status === 'pending'), linked = vs.filter(v => v.status === 'linked'), hp = store.get('hourslog', []).filter(h => h.orgId === myId() && h.status === 'pending');
  return `<div class="wrap">${back('account', 'My dashboard', 'Your volunteers')}<h1>Your volunteers</h1><p class="lede">Adult volunteers (18+) linked to your organisation, people waiting for you to confirm them, and hours to check.</p>
  <div class="row" style="margin:10px 0"><button class="btn p" data-volinv>Invite your volunteers</button><a class="btn s" href="#hours-confirm">Hours to confirm (${hp.length})</a><button class="btn s" data-spotnom>Nominate for Volunteer Spotlight</button></div>
  <h2>Waiting for you (${pend.length})</h2>${pend.length ? `<ul class="hlist">${pend.map(v => `<li><div><b>${esc(v.name)}</b><span>${esc(v.email)} · asked ${ago(v.at)}</span></div><button class="btn p sm" data-volok="${v.id}">Confirm</button><button class="btn s sm" data-volno="${v.id}">Not ours</button></li>`).join('')}</ul>` : '<p class="note">Nobody waiting.</p>'}
  <h2 style="margin-top:18px">Linked volunteers (${linked.length})</h2>${linked.length ? `<ul class="hlist">${linked.map(v => `<li><div><b>${esc(v.name)}</b><span>${(v.skills || []).join(', ') || 'No skills added yet'}</span></div></li>`).join('')}</ul>` : '<p class="note">Send your invite link to get started.</p>'}
  <aside class="upsell"><div><b>Rotas, shifts and DBS checks</b><span>Part of the Organisation Management System, set up around how you work.</span></div><a class="btn s sm" href="#oms">Find out more</a></aside>
  <p class="note">Preview: volunteers are kept on this device. On the live site they’re saved to your organisation’s account.</p></div>`; };
document.addEventListener('click', e => { if (!e.target.closest('[data-spotnom]')) return; const vs = myVols().filter(v => v.status === 'linked'); if (!vs.length) return toast('Link a volunteer first');
  modal(`<div class="mhead"><h3>Volunteer Spotlight</h3>${closeX}</div><p class="note">Nominate an adult volunteer to be featured this month. They’ll be asked to agree first. Only their first name and your organisation are shown.</p><form class="form" id="spotForm"><label class="f">Volunteer<select class="in" name="vid" required>${vs.map(v => `<option value="${v.id}">${esc(v.name)}</option>`).join('')}</select></label><label class="f">Why they deserve it<textarea class="in" name="why" required maxlength="400"></textarea></label><button class="btn p">Send nomination</button></form>`); });
document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'spotForm') return; e.preventDefault(); e.stopImmediatePropagation(); const o = L.formData(f), v = myVols().find(x => x.id === o.vid); const l = store.get('spotnoms', []); l.unshift({ id: 'n' + now(), vid: v.id, first: v.name.split(' ')[0], org: prof()?.org || '', orgId: myId(), why: o.why, at: now() }); store.set('spotnoms', l); closeModal(); toast('Nominated. We’ll ask ' + v.name.split(' ')[0] + ' to agree first.'); pubAct(myId(), 'Nominated a volunteer'); }, true);
const spotlightHTML = () => { const l = L.appr('spotlight').filter(a => a.data?.consent === 'yes').sort((a, b) => b.at - a.at), s = l[0];
  return `<section class="spot"><div class="spot-i">${si('star')}</div><div><span class="note">Volunteer Spotlight · ${new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>${s ? `<h3>${esc(s.data.first)}, ${esc(s.data.org)}</h3><p>${esc(s.data.why || '')}</p>` : '<h3>This month’s spotlight is coming soon</h3><p>Each month we thank one volunteer nominated by their organisation.</p>'}</div>${prof() ? '<a class="btn s sm" href="#myvols">Nominate a volunteer</a>' : ''}</section>`; };
XQ['org-request'] = ['Request to add your organisation', 'We’ll check it and add it to the hub. Volunteers can join once it’s approved.', [['org', 'Organisation name'], ['type', 'Type (charity, school, mosque, group…)'], ['area', 'Area of Luton'], ['contact', 'Your email']]];
XQ['vol-reference'] = ['Certificate or reference', 'Your organisation will see this request and reply.', [['name', 'Your name'], ['org', 'Organisation'], ['msg', 'What do you need it for?', 'ta']]];
Object.assign(ADMIN_LABEL, { 'vol-join': 'Volunteer joined', 'org-request': 'Request to add an organisation', 'vol-reference': 'Certificate or reference request', spotlight: 'Volunteer Spotlight (consent given)' });
V.getmatched = () => V.volunteer();
addNav('find', [['volunteer', 'Volunteer accounts', 'vol', 'For adult volunteers, through their organisation']], 'volunteering');
addNav('mine', [['myvols', 'Your volunteers', 'vol', 'Invite volunteers, confirm them, confirm hours']], 'setup');
Object.assign(TOOL, { volunteer: ['hex', 'g', 'b', 'user'], myvols: ['hex', 'g', 'm', 'user'] });

/* =====================================================================
   POST-RENDER: inject into existing pages
   ===================================================================== */
L.after.push(r => {
  const main = $('#main'), w = $('#main > .wrap'); if (!main) return;
  injJoin();
  if (r.v === 'volunteering' && !$('.spot', main)) { const h = $('#main .sec-h') || $('#main h1'); h?.insertAdjacentHTML('afterend', spotlightHTML()); }
  if (r.v === 'role' && !volP() && !prof()) { const af = $('#applyForm'); if (af && !af.dataset.gated) { af.dataset.gated = 1; af.classList.add('ux-hid'); af.insertAdjacentHTML('beforebegin', `<div class="dlbox"><h2 style="margin:0 0 6px">Want to apply?</h2><p>Volunteers join the hub through their organisation. If you already volunteer with a Luton group, ask them for their invite link. Otherwise, contact the organisation using the details on this page.</p><a class="btn s sm" href="#volunteer">Volunteer accounts</a></div>`); } }
  // reminders: bells next to save buttons with dates, and on training/activity cards
  $$('[data-save]', main).forEach(sv => { const k = sv.dataset.save, t = k.split(':')[0]; if (!['fund', 'event', 'deal'].includes(t) || sv.parentNode.querySelector('[data-remind]')) return; if (t === 'deal' && !dateFor(k)) return; sv.insertAdjacentHTML('afterend', bellBtn(k, sv.dataset.stitle, 'item-' + t + '-' + k.split(':').slice(1).join(':'))); });
  if (r.v === 'training') $$('.grid .card', main).forEach(c => { const t = c.querySelector('h3')?.textContent; if (!t || c.querySelector('[data-remind]')) return; const row = c.querySelector('.row:last-of-type') || c; row.insertAdjacentHTML('beforeend', bellBtn('tr:' + slug(t), t, 'item-tr-' + slug(t)) + `<button class="savebtn" data-shareitem="${esc('tr:' + slug(t))}" data-stitle="${esc(t)}" aria-label="Share" title="Share">${si('share')}</button>`); });
  if (r.v === 'activities') $$('.grid .card', main).forEach(c => { const t = c.querySelector('h3')?.textContent; if (!t || c.querySelector('[data-remind]') || !H.WO.some(x => x.t === t)) return; const row = c.querySelector('.row:last-of-type') || c; row.insertAdjacentHTML('beforeend', bellBtn('act:' + slug(t), t, 'item-act-' + slug(t))); });
  // share: icon next to any save button whose card has no share
  $$('[data-save]', main).forEach(sv => { const card = sv.closest('.card, article'); if (!card || card.querySelector('[data-share],[data-shareitem]')) return; sv.insertAdjacentHTML('afterend', `<button class="savebtn" data-shareitem="${esc(sv.dataset.save)}" data-stitle="${esc(sv.dataset.stitle)}" aria-label="Share" title="Share">${si('share')}</button>`); });
  // fund cards: bid checklist
  $$('[data-save^="fund:"]', main).forEach(sv => { const card = sv.closest('.card, article'); if (!card || card.querySelector('[data-bidck]')) return; const row = sv.closest('.row') || card; row.insertAdjacentHTML('beforeend', `<button class="btn s sm" data-bidck="${esc(sv.dataset.save.slice(5))}">Before you submit</button>`); });
  // share this page (tool and feature pages), in the back bar
  const bk = $('#main .back'); if (bk && !$('[data-sharehere]', bk) && !['org', 'page', 'item', 'issue'].includes(r.v)) bk.insertAdjacentHTML('beforeend', `<button type="button" class="pgl pgs" data-sharehere aria-label="Share this page">${si('share')}<em>Share</em></button>`);
  // directory: badges + updated + about badges
  if (r.v === 'directory') { $$('a.card.link[href^="#org-"]', main).forEach(a => { if (a.dataset.bd) return; a.dataset.bd = 1; const id = a.getAttribute('href').slice(5), { html, act } = badgeRow(id); if (html || act) a.insertAdjacentHTML('beforeend', `<div class="bdgrow">${html}${act ? `<span class="upd">Updated ${ago(act)}</span>` : ''}</div>`); }); const h = $('#main .sec-h p'); if (h && !$('[data-aboutbadges]', main)) h.insertAdjacentHTML('beforeend', ` <button class="linkbtn" data-aboutbadges>About badges</button>`); if (!$('.langbar', main)) $('#main .back')?.insertAdjacentHTML('afterend', langBar()); }
  // org listing: badges, accessibility, page link, language
  if (r.v === 'org') { const id = r.id, o = H.DIR.find(x => x.id === id); if (o && !$('#accPanel')) { const { html, act } = badgeRow(id), meta = $('#main .meta'); if (meta) meta.insertAdjacentHTML('beforeend', `${html}${act ? `<span class="upd">Updated ${ago(act)}</span>` : ''}<button class="linkbtn" data-aboutbadges>About badges</button>`);
    const d = orgData(id), card = $('#main .two > .card'); const accB = accHTML({ ...(o.acc || {}), ...(d.access || {}) }); if (card && (accB || id === myId())) card.insertAdjacentHTML('beforeend', `<div class="dlbox" id="accPanel" style="margin-top:14px"><h3>Accessibility</h3>${accB}${id === myId() ? '<a class="btn s sm" href="#setup">Add or update these</a>' : '<p class="note">Is this your organisation? Add these details when you set up your profile.</p>'}</div>`);
    if (unlocked(id) || id === DEMO_ID) $('#main .row')?.insertAdjacentHTML('afterbegin', `<a class="btn p sm" href="#page-${esc(unlocked(id) ? id : 'demo')}">${unlocked(id) ? 'Their page' : 'Example page'}</a>`);
    if (!$('.langbar', main)) $('#main .back')?.insertAdjacentHTML('afterend', langBar()); } }
  // community support: cold weather for organisations + language + signposting tone
  if (r.v === 'help') { const wb = $('#main .winter'); if (wb && !$('.coldbox', main)) wb.insertAdjacentHTML('afterbegin', coldBlock()); if (!$('.langbar', main)) $('#main .back')?.insertAdjacentHTML('afterend', langBar()); }
  // account: setup ring, reminders, hours, invite
  if (r.v === 'account' && prof()) { const ltw = $('#main .ltw'); if (!$('.sucard', main)) (ltw || $('#main h1'))?.insertAdjacentHTML('afterend', setupCard());
    const n = rems().filter(x => x.date >= ISO(TODAY)).length; if (!$('.accx', main)) w?.insertAdjacentHTML('beforeend', `<div class="accx"><a class="qcat" href="#reminders"><span>My reminders</span><b class="badge ${n ? '' : 'zero'}">${n}</b></a><a class="qcat" href="#myvols"><span>Your volunteers</span><b class="badge ${myVols().filter(v => v.status === 'pending').length ? '' : 'zero'}">${myVols().filter(v => v.status === 'pending').length} waiting</b></a><a class="qcat" href="#hours-confirm"><span>Hours to confirm</span><b class="badge zero">${store.get('hourslog', []).filter(h => h.orgId === myId() && h.status === 'pending').length}</b></a><a class="qcat" href="#page-${myId() && unlocked(myId()) ? esc(myId()) : 'demo'}"><span>Your organisation page</span><b class="badge zero">${myId() && unlocked(myId()) ? 'Live' : 'Locked'}</b></a></div><p class="invl">Know a group that should be here? <button class="linkbtn" data-xq="invite">Invite them</button>. ${inviteReward()}</p><p class="invl">Working as a team? Each person can have their own free login. <button class="linkbtn" data-xq="team-login" data-pre='${esc(JSON.stringify({ org: prof()?.org || '' }))}'>Add a team member</button></p>`); }
  // campaign library + studio: seasonal packs and templates promos
  if (['campaigns', 'studio'].includes(r.v) && w && !$('.seasonpromo', main)) w.insertAdjacentHTML('beforeend', `<aside class="seasonpromo"><div><b>Seasonal packs</b><span>Ramadan, Eid, Christmas, Diwali, Vaisakhi, back to school and winter appeals, with key dates and a ready kit.</span></div><a class="btn s sm" href="#seasonal">See the packs</a>${r.v === 'studio' ? '<a class="btn s sm" href="#templates">Your own design templates</a>' : ''}</aside>`);
  // funding page: links to numbers & partners
  if (r.v === 'funding' && !$('.landing', main) && !$('.fundx', main)) $('#main .lede, #main h1')?.insertAdjacentHTML('afterend', `<div class="fundx row"><a class="btn s sm" href="#numbers">Luton in numbers</a><a class="btn s sm" href="#partners">Partner up</a></div>`);
  // SMR Studio preview (owner): cold weather trigger, page layouts, counts
  if (r.v === 'admin' && L.isOwner && w && !$('.admx', main)) { const subs = L.subs.filter(s => s.kind === 'cold-alert-org').length, a = store.get('coldalert', null);
    w.insertAdjacentHTML('beforeend', `<section class="admx dlbox" style="margin-top:16px"><h3>${si('snow')} Cold weather alert</h3><p class="note">Sends to ${subs} organisation${subs === 1 ? '' : 's'} with a ready-to-forward message and poster. ${a ? 'Last sent ' + ago(a.at) + '.' : ''}</p><label class="f">Message<input class="in" id="coldText" value="Emergency shelter and warm spaces are open tonight because of the cold."></label><button class="btn p sm" data-coldsend>Send alert</button><p class="note">Preview stand-in: shows on this device. Live: SMR Studio emails and texts every signed-up organisation.</p></section>
    <section class="admx dlbox" style="margin-top:16px"><h3>Organisation page layouts</h3><p class="note">Set on request only. Organisations can’t change their own layout.</p><div class="laygrid">${Object.entries(LAYOUTS).map(([k, [t, d]]) => `<button class="laycard ${layoutOf(DEMO_ID) === k ? 'on' : ''}" data-setlayout="${DEMO_ID}|${k}"><span class="lay-thumb lay-${k}"><i></i><i></i><i></i></span><b>${t}</b><small>${d}</small></button>`).join('')}</div><p class="note">Showing the example organisation. <a href="#page-demo">Open the example page</a></p></section>${verAdmin()}${auditAdmin()}`); }
  if (r.v === 'reminders' || r.v === 'seasonal') { /* season dates for bells */ }
  dueCheck();
  // cold alert banner for signed-up organisations
  const ca = store.get('coldalert', null); if (coldSub() && ca && now() - ca.at < 48 * 36e5 && w && !$('.coldnote', main)) w.insertAdjacentHTML('afterbegin', `<div class="remnote coldnote" role="status">${si('snow')}<span><b>Cold weather alert:</b> ${esc(ca.text)}</span><button class="btn s sm" data-coldkit>Message & poster</button></div>`);
});
/* season keys → dates */
const _origDateFor = dateFor;
L.dateFor = k => k.startsWith('season:') ? seasonDate(k) : _origDateFor(k);
document.addEventListener('click', e => { const b = e.target.closest('[data-remind^="season:"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); const k = b.dataset.remind, dt = seasonDate(k), l = rems(); if (!l.some(r => r.key === k)) { l.push({ key: k, title: b.dataset.rtitle, href: 'seasonal', date: dt, offs: [7], shown: [], at: now() }); store.set('reminders', l); toast('We’ll remind you a week before'); L.render(); } else remindModal(k, b.dataset.rtitle, 'seasonal'); }, true);
/* drawer: invite (account menu) — added once the shell exists */
/* =====================================================================
   COMING SOON tiles (greyed, name and icon only) at the bottom of the menu and All tools
   ===================================================================== */
Object.assign(TOOL, { cs_lgw: ['burst', 'm', 'y', 'heart'], cs_surplus: ['square', 'g', 'y', 'gift'], cs_passon: ['circle', 'o', 'y', 'cycle'], cs_case: ['square', 'b', 'y', 'i_books'] });
const SOON_TILES = [['cs_case', 'Case studies'], ['cs_lgw', 'Luton Gives Week'], ['cs_surplus', 'Surplus Share'], ['cs_passon', 'Pass It On']];
const SOON_PAGE = { cs_surplus: 'soon-surplus', cs_passon: 'soon-passon' };
const soonTile = ([k, t]) => SOON_PAGE[k] ? `<a class="app soonapp" href="#${SOON_PAGE[k]}" aria-label="${t}, coming soon">${tic(k, 'ti lg')}<b>${t}</b><small>Coming soon</small></a>` : `<button type="button" class="app soonapp" data-soontile aria-label="${t}, coming soon">${tic(k, 'ti lg')}<b>${t}</b><small>Coming soon</small></button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-soontile]'); if (!b) return; e.preventDefault(); toast('Coming soon'); });
L.after.push(r => { if (r.v === 'alltools') $$('#main .appgrp:not(.soongrp)').filter(g => /coming soon/i.test(g.querySelector('h2')?.textContent || '')).forEach(g => g.remove()); if (r.v === 'alltools' && !$('.soongrp')) { const last = $$('#main .appgrp').pop(); (last || $('#main h1'))?.insertAdjacentHTML('afterend', `<section class="appgrp soongrp"><h2>Coming soon</h2><div class="apps">${SOON_TILES.map(soonTile).join('')}</div></section>`); } });
setTimeout(() => { const pane = $('#drawer .pane'); if (pane && !$('.dsoon', pane)) pane.insertAdjacentHTML('beforeend', `<div class="dhead">Coming soon</div><div class="dgrid dsoon">${SOON_TILES.map(([k, t]) => SOON_PAGE[k] ? `<a class="soond" href="#${SOON_PAGE[k]}">${tic(k, 'ti sm')}<span>${t}</span><small>Coming soon</small></a>` : `<button type="button" class="soond" data-soontile>${tic(k, 'ti sm')}<span>${t}</span><small>Coming soon</small></button>`).join('')}</div>`); }, 0);

/* ---------------- unique icon per tile (one stroke style, drawn on the same 24px grid) ---------------- */
const G2 = {
  i_home: 'M3 11l9-8 9 8M5 9.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V9.5',
  i_people: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M16.5 11a2.5 2.5 0 100-5M21 20a5 5 0 00-3.5-4.8',
  i_hearthands: 'M12 10.5S8.5 8.4 8.5 6a2 2 0 013.5-1.3A2 2 0 0115.5 6c0 2.4-3.5 4.5-3.5 4.5zM3 13.5h4l2 2h6l2-2h4M4 13.5V16a5 5 0 005 5h6a5 5 0 005-5v-2.5',
  i_siren: 'M7 18v-6a5 5 0 0110 0v6M5 18h14v3H5zM12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4M12 10v4',
  i_handheart: 'M8 13V6.5a1.5 1.5 0 013 0V11m0-5.5V4.5a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v7.5a7 7 0 01-7 7h-.5a6 6 0 01-5-2.7L3.6 14a1.5 1.5 0 012.4-1.8L8 14M12.5 17.5s-1.7-1-1.7-2.2a1 1 0 011.7-.7 1 1 0 011.7.7c0 1.2-1.7 2.2-1.7 2.2z',
  i_personheart: 'M10 11a4 4 0 100-8 4 4 0 000 8zM3 21a7 7 0 0111-5.7M18 21s-3-1.8-3-3.8a1.6 1.6 0 013-.9 1.6 1.6 0 013 .9c0 2-3 3.8-3 3.8z',
  i_stopwatch: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l2.5 1.5M10 2h4M18.5 5.5L20 4',
  i_prayer: 'M13 3a9 9 0 108 12.5A7.5 7.5 0 0113 3zM12.5 9.5V13l2.5 1.5',
  i_calstar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M12 12.3l1.1 2.3 2.5.4-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.4z',
  i_caldots: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01',
  i_calpen: 'M4 6h12v15H4zM4 10h12M7.5 3v4M12.5 3v4M13.5 21l.8-3 5.2-5.2 2.2 2.2-5.2 5.2z',
  i_venuekey: 'M3 21V9.5l7-5.5 7 5.5V11M3 21h8M7 21v-5h3M16.5 14a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM19 16.5h3M21 16.5V19',
  i_ball: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 7.5l4 2.9-1.5 4.6h-5L8 10.4zM12 3v4.5M16 10.4l4.3-1.4M14.5 15l2.7 3.7M9.5 15l-2.7 3.7M8 10.4L3.7 9',
  i_tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  i_ticketpct: 'M3 7.5A1.5 1.5 0 004.5 6h15A1.5 1.5 0 0021 7.5V10a2 2 0 000 4v2.5a1.5 1.5 0 00-1.5 1.5h-15A1.5 1.5 0 003 16.5V14a2 2 0 000-4zM9.5 15l5-6M9.5 9.5h.01M14.5 14.5h.01',
  i_idbadge: 'M5 5h14v16H5zM9 5V3h6v2M12 13a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM8 18a4 4 0 018 0',
  i_addressbook: 'M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6zM9 3v18M14 11.5a2 2 0 100-4 2 2 0 000 4zM11.5 16a2.5 2.5 0 015 0M4 7h3M4 12h3M4 17h3',
  i_pin: 'M12 21s-7-6-7-11.5a7 7 0 0114 0C19 15 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  i_moneybag: 'M9 3h6l-1.5 3h-3zM6.5 21A6 6 0 015 17c0-4.5 3.8-8.5 7-11 3.2 2.5 7 6.5 7 11a6 6 0 01-1.5 4zM14 12h-1.2a1.5 1.5 0 00-1.5 1.5V18M9.8 15.3h3M9.8 18H14',
  i_coingrowth: 'M9 16a6 6 0 110-12 6 6 0 010 12zM10.8 7.4H9.3A1.3 1.3 0 008 8.7v4.3M6.7 10.6h3.1M6.7 13h4.5M14 21l3-3 2 2 3.5-3.5M19.5 16.5h3v3',
  i_columns: 'M3 21h18M5 21v-9M9.7 21v-9M14.3 21v-9M19 21v-9M2.5 10L12 4l9.5 6z',
  i_chartpin: 'M4 20v-8M9 20v-5M14 20v-9M3 21h18M18.5 9.5S15.5 7 15.5 4.8a3 3 0 016 0c0 2.2-3 4.7-3 4.7zM18.5 5h.01',
  i_handshake: 'M2 10.5l4-3.5 3 1 3-2 3 2 3-1 4 3.5M6 7v6.5l4.5 4.5a1.5 1.5 0 002.1-2.1M18 7v6.5L15 16.5M9 14.5l3 3M11 12.5l3 3M14 10.5l-3 2',
  i_pen: 'M4 20l2.5-7.5L15 4l5 5-8.5 8.5zM4 20l6-6M14 5l5 5',
  i_report: 'M6 3h9l4 4v14H6zM14 3v5h5M9.5 18v-3M12.5 18v-5M15.5 18v-2',
  i_therm: 'M10 14.5V5a2 2 0 014 0v9.5a4 4 0 11-4 0zM12 9v8M16.5 6h2.5M16.5 9.5h2.5',
  i_link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  i_clipboard: 'M9 3.5h6v3H9zM7.5 5H5v16h14V5h-2.5M8 11h1.5M11.5 11H16M8 15h1.5M11.5 15H16',
  i_bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z',
  i_books: 'M4 4h4v16H4zM8 4h4v16H8zM13.5 5l3.8-1 3.7 15-3.8 1z',
  i_audit: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM21 21l-5.5-5.5M7.5 13v-1.5M10.5 13V8.5M13.5 13v-3',
  i_qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2',
  i_megaphone: 'M3 10v4h3l7 4V6L6 10zM16 9a3 3 0 010 6M18.5 6.5a6.5 6.5 0 010 11M6 14l1.5 6h2.5L9 15.5',
  i_givehand: 'M3 14h4l3 3h4a2 2 0 000-4h-3M7 14l3-3h4M15.5 10.5S12 8.4 12 6.3a2 2 0 013.5-1.3A2 2 0 0119 6.3c0 2.1-3.5 4.2-3.5 4.2z',
  i_palette: 'M12 3a9 9 0 100 18c1 0 1.5-.7 1.5-1.5S13 18 13 17a2 2 0 012-2h2a4 4 0 004-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7h.01M15 7h.01',
  i_printnib: 'M7 9V3h7l3 3v3M7 17H4v-6a2 2 0 012-2h12a2 2 0 012 2v6h-3M7 14h10v7H7zM14 3v3h3',
  i_flag: 'M5 21V4M5 4h12l-2.5 4 2.5 4H5',
  i_dashboard: 'M3 4h18v16H3zM3 9h18M9 9v11M12.5 13h5M12.5 16h5',
  i_award: 'M12 15a6 6 0 100-12 6 6 0 000 12zM9 14l-1.5 7.5L12 19l4.5 2.5L15 14M12 6.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z',
  i_cycle: 'M20 12a8 8 0 01-14 5.3M4 12a8 8 0 0114-5.3M18.5 3v4h-4M5.5 21v-4h4',
  i_starsearch: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM21 21l-5.5-5.5M10.5 7.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z',
  i_seed: 'M12 21v-8M12 13c0-4-3-7-8-7 0 4 3 7 8 7zM12 11c0-3.5 2.5-6 7-6 0 4-3 6-7 6',
  i_plate: 'M12 20a8 8 0 100-16 8 8 0 000 16zM12 16a4 4 0 100-8 4 4 0 000 8zM3 4v6M3 7h1.5M21 4v16',
  i_layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  i_orgbuild: 'M4 21V6l8-3 8 3v15M3 21h18M12 11a2 2 0 100-4 2 2 0 000 4zM8.5 16a3.5 3.5 0 017 0M9.5 21v-2h5v2',
  i_user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  i_inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 2.5h5L16 13h5',
  i_bookmark: 'M6 3h12v18l-6-4.5L6 21z',
  i_mailheart: 'M3 5h18v11H3zM3 6l9 6 9-6M17 21s-2.5-1.5-2.5-3.2a1.3 1.3 0 012.5-.7 1.3 1.3 0 012.5.7C19.5 19.5 17 21 17 21z',
  i_shielddoc: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 10h6M9 13h6M9 16h3.5',
  i_proof: 'M6 3h9l4 4v14H6zM14 3v5h5M9 14l2 2 4-4',
  i_magazine: 'M4 5h6a2.5 2.5 0 012.5 2.5V20A2.5 2.5 0 0010 17.5H4zM20 5h-5a2.5 2.5 0 00-2.5 2.5V20a2.5 2.5 0 012.5-2.5h5zM7 9h2.5M7 12h2.5M15.5 9H17M15.5 12H17',
  i_checklist: 'M5 4h14v17H5zM8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5h2M14.5 15.5h2',
  i_bell: 'M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.9 1.9 0 003.4 0',
  i_certificate: 'M3 4h18v12h-5M3 4v12h9M7 8h10M7 11h5M17 13.5a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zM15.5 18.8L14.5 22l2.5-1.2 2.5 1.2-1-3.2',
  i_lantern: 'M12 2v2M9 4h6l1 3H8zM8 7h8v10a2 2 0 01-2 2h-4a2 2 0 01-2-2zM12 10v6M10 21h4',
  i_peoplecheck: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20a6 6 0 0112 0M15.5 13l2 2 4-4',
  i_apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  i_shieldcheck: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-4.5',
  i_tools: 'M14.5 6.5a4 4 0 01-5 5L4 17a2 2 0 003 3l5.5-5.5a4 4 0 005-5l-2.5 2.5-2.5-.5-.5-2.5zM16 15l4 4',
  i_cap: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6',
  i_carousel: 'M3 7h3v10H3zM9 5h6v14H9zM18 7h3v10h-3z',
  i_sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',
  i_giftheart: 'M4 11h16v10H4zM3 8h18v3H3zM12 8v13M12 6.5S9.5 5 9.5 3.3a1.3 1.3 0 012.5-.7 1.3 1.3 0 012.5.7C14.5 5 12 6.5 12 6.5z',
  i_boxarrows: 'M7 9l5-3 5 3v6l-5 3-5-3zM7 9l5 3 5-3M12 12v6M2.5 6.5l2.5 2.5M21.5 6.5L19 9M2.5 17.5L5 15M21.5 17.5L19 15',
  i_passon: 'M2 15h3l3.5 2.5H13a1.5 1.5 0 010 3H8.5M2 21h3M12 3.5h8l1 8.5H11zM14.5 3.5V3a1.5 1.5 0 013 0v.5',
  i_pulse: 'M3 12h4l2-5 4 10 2-5h6',
  i_phone: 'M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z',
  i_grid9: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z',
};
Object.assign(L.GLYPH, G2);
const ICON = { home: 'i_home', find: 'i_people', help: 'i_hearthands', needs: 'i_siren', volunteering: 'i_handheart', volunteer: 'i_personheart', hours: 'i_stopwatch', training: 'i_cap', probono: 'i_tools', prayer: 'i_prayer', calendar: 'i_caldots', events: 'i_calstar', planner: 'i_calpen', venues: 'i_venuekey', activities: 'i_ball', discounts: 'i_tag', youth: 'i_ticketpct', staff: 'i_idbadge', directory: 'i_addressbook', dirg: 'i_pin', org: 'i_pin', fundsup: 'i_moneybag', funding: 'i_coingrowth', pastfunders: 'i_columns', numbers: 'i_chartpin', partners: 'i_handshake', writer: 'i_pen', impact: 'i_report', appeals: 'i_therm', appeal: 'i_therm', tools: 'i_megaphone', linkpage: 'i_link', forms: 'i_clipboard', howto: 'i_bulb', campaigns: 'i_books', camp: 'i_books', freepost: 'i_audit', qr: 'i_qr', donate: 'i_givehand', brand: 'i_palette', studio: 'i_printnib', brief: 'i_flag', oms: 'i_dashboard', funded: 'i_award', systems: 'i_cycle', review: 'i_starsearch', why: 'i_seed', lets: 'i_plate', workspace: 'i_layers', mine: 'i_orgbuild', account: 'i_user', inbox: 'i_inbox', saved: 'i_bookmark', volinbox: 'i_mailheart', policies: 'i_shielddoc', jobs: 'i_proof', weekly: 'i_magazine', issue: 'i_magazine', magadmin: 'i_magazine', setup: 'i_checklist', reminders: 'i_bell', templates: 'i_certificate', seasonal: 'i_lantern', myvols: 'i_peoplecheck', alltools: 'i_apps', admin: 'i_shieldcheck', claim: 'i_shieldcheck', promos: 'i_carousel', segments: 'i_sliders', activity: 'i_pulse', needscall: 'i_phone', cs_lgw: 'i_giftheart', cs_surplus: 'i_boxarrows', cs_passon: 'i_passon', soon: 'i_grid9' };
Object.entries(ICON).forEach(([k, g]) => { if (TOOL[k]) TOOL[k] = [TOOL[k][0], TOOL[k][1], TOOL[k][2], g]; else TOOL[k] = ['square', 'b', 'y', g]; });


/* =====================================================================
   FUNDER HISTORY (last 5 years) · FUNDERS ACTIVE IN LUTON · SPONSORSHIP
   ===================================================================== */
L.GLYPH.i_sponsor = 'M3 21V9l9-6 9 6v12M8 21v-6h8v6M12 8.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z';
TOOL.sponsor = ['square', 'o', 'y', 'i_sponsor'];
if (META.pastfunders) { META.pastfunders[1] = 'Funders active in Luton'; META.pastfunders[3] = 'Who has funded Luton groups, ranked'; }
addNav('fundsup', [['sponsor', 'Sponsorship', 'fund', 'Get local businesses behind your projects']], 'partners');

const FH = () => window.FHIST || [];
const SINCE = 2021, NAMED = 'named on organisation website (no date or amount)';
const yEnd = y => { const m = String(y || '').match(/(\d{4})(?!.*\d{4})/); return m ? +m[1] : null; };
const yStart = y => { const m = String(y || '').match(/(\d{4})/); return m ? +m[1] : null; };
const recent = h => { const e = yEnd(h.year); return e != null && e >= SINCE; };
const gbp = n => n == null ? '' : '£' + Math.round(n).toLocaleString('en-GB');
const nrm = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/^the /, '').replace(/\s+/g, ' ');
const openFundFor = f => { const k = nrm(f).slice(0, 16); return (L.FUNDS || []).find(x => x.st !== 'closed' && nrm(x.by).includes(k)); };
const srcLink = u => okUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">source</a>` : '';
const whenTxt = h => { const s = yStart(h.year), e = yEnd(h.year); return !s ? '' : s === e ? String(s) : `${s}–${e}`; };

/* panel on listings and organisation pages */
const funderPanel = id => {
  const all = FH().filter(h => h.org === id), dated = all.filter(recent), named = all.filter(h => h.type === NAMED);
  if (!dated.length && !named.length) return `<div class="dlbox fhp"><h3>Who has funded them (last 5 years)</h3><p class="note">We couldn’t find published grant records for this organisation yet. Many groups are funded in ways that aren’t published online. If this is your organisation, you can add your funders when you set up your profile.</p></div>`;
  const row = h => `<li><b>${esc(h.funder)}</b>${h.programme ? ' · ' + esc(h.programme) : ''}<span class="note"> · ${h.type && h.type.startsWith('aggregate') ? `${h.grants || ''} grant${h.grants === 1 ? '' : 's'}${h.amount ? ', ' + gbp(h.amount) + ' in total' : ''} between ${whenTxt(h)}` : `${esc(String(h.year || ''))}${h.amount ? ' · ' + gbp(h.amount) : ''}`}</span> ${srcLink(h.source)}</li>`;
  const pre = dated.some(h => yStart(h.year) < SINCE);
  return `<div class="dlbox fhp"><h3>Who has funded them (last 5 years)</h3>
  ${dated.length ? `<ul class="pfr">${dated.sort((a, z) => (z.amount || 0) - (a.amount || 0)).map(row).join('')}</ul>${pre ? `<p class="note">Some totals come from a published summary that also counts grants from before ${SINCE}. The dates show the full range.</p>` : ''}` : ''}
  ${named.length ? `<p class="note" style="margin-top:10px"><b>Named on their website</b> (no date or amount published): ${named.map(h => esc(h.funder)).join(', ')} ${srcLink(named[0].source)}</p>` : ''}
  ${(() => { const o = H.DIR.find(x => x.id === id), nm = [...new Set(all.map(h => h.recipient))].filter(n => o && n.toLowerCase() !== o.n.toLowerCase()); return nm.length ? `<p class="note">Recorded under the name: ${nm.map(esc).join('; ')}</p>` : ''; })()}
  <p class="note">From published grant records. Amounts and dates are as the source shows them.</p></div>`;
};
const _org = V.org; V.org = id => { const h = _org(id); if (!H.DIR.find(x => x.id === id)) return h; const i = h.lastIndexOf('</div>'); return h.slice(0, i) + `<div style="margin-top:16px">${funderPanel(id)}</div>` + h.slice(i); };
const _page = V.page; V.page = id => { const h = _page(id), oid = id === 'demo' ? null : id; if (!oid || !h.includes('opwrap')) return h; const i = h.lastIndexOf('</div>'); return h.slice(0, i) + `<section class="band" style="padding-top:0">${funderPanel(oid)}</section>` + h.slice(i); };

/* funders active in Luton */
const rankFunders = () => { const by = {};
  FH().filter(h => h.type !== NAMED).forEach(h => { const k = h.funder; const b = by[k] = by[k] || { f: k, orgs: new Set(), recentOrgs: new Set(), amts: [], recs: [] }; b.orgs.add(h.recipient); if (recent(h)) b.recentOrgs.add(h.recipient); if (h.type === 'single grant' && h.amount) b.amts.push(h.amount); if (h.largest) b.amts.push(h.largest); b.recs.push(h); });
  return Object.values(by).sort((a, z) => z.recentOrgs.size - a.recentOrgs.size || z.orgs.size - a.orgs.size); };
V.pastfunders = () => { const rows = rankFunders();
  return `<div class="wrap">${back('funding', 'Funding finder', 'Funders active in Luton')}<h1>Funders active in Luton</h1><p class="lede">Funders that have given grants to Luton organisations, ranked by how many Luton organisations they’ve funded since ${SINCE}. They already know Luton, so they’re a good place to start.</p>
  <p class="note">From published grant records: 360Giving GrantNav, The National Lottery Community Fund, Luton Council’s grants list, local news and organisations’ own pages. Not every grant is published, so treat this as a guide. Amounts shown only where the source publishes them.</p>
  <input class="in" id="pfQ" placeholder="Search funder or organisation" aria-label="Search funders">
  <div class="board notes wide pfl">${rows.map((b, i) => { const live = openFundFor(b.f), lo = b.amts.length ? Math.min(...b.amts) : null, hi = b.amts.length ? Math.max(...b.amts) : null;
    return `<div class="note-card pf" data-pf="${esc((b.f + ' ' + [...b.orgs].join(' ')).toLowerCase())}"><div class="row" style="justify-content:space-between;align-items:flex-start"><h3><span class="note">${i + 1}.</span> ${esc(b.f)}</h3><span class="stamp">${b.recentOrgs.size} since ${SINCE}</span></div>
    <p class="note">${b.orgs.size} Luton organisation${b.orgs.size === 1 ? '' : 's'} in the records${lo ? ` · published grants from ${gbp(lo)} to ${gbp(hi)}` : ''}</p>
    <details><summary>Who they funded</summary><ul class="pfr">${b.recs.slice(0, 12).map(h => `<li><b>${esc(h.recipient)}</b> · ${esc(whenTxt(h) || String(h.year || ''))}${h.amount ? ' · ' + gbp(h.amount) : ''}${h.grants > 1 ? ' (' + h.grants + ' grants)' : ''} ${srcLink(h.source)}</li>`).join('')}${b.recs.length > 12 ? `<li class="note">+ ${b.recs.length - 12} more</li>` : ''}</ul></details>
    ${live ? `<a class="btn s sm" href="#funding">Open now: ${esc(live.n)}</a>` : ''}</div>`; }).join('')}</div>${L.POWERED || ''}</div>`; };

/* sponsorship */
const SP_OFFER = [['i_printnib', 'Logo on your materials', 'Banners, shirts, posters and social posts'], ['i_flag', 'Naming rights', '“The Summer Club, supported by…” for a programme or event'], ['i_megaphone', 'Social media thank-yous', 'Posts and stories that feature them'], ['i_magazine', 'Newsletter and website', 'A mention and logo where your community looks'], ['i_handheart', 'Staff volunteering days', 'Their team helps out for a day'], ['i_venuekey', 'A stall at your event', 'Meet the people they want to reach'], ['i_people', 'A speaking slot', 'A few words at your event or assembly'], ['i_report', 'Impact report with photos', 'What their money made happen'], ['i_award', 'Certificate or plaque', 'Something to put on their wall'], ['i_tag', '“Proud supporter” sticker', 'For their window or counter'], ['i_pen', 'Local press release', 'A story for local papers and radio']];
const SP_TIERS = [['Supporter', 'A smaller gift towards one thing: kit, food, a trip.', ['Thank-you post', 'Logo on one item', 'Certificate']], ['Partner', 'Backs a whole programme or event.', ['Logo on all materials', 'Social media feature', 'Newsletter mention', 'Impact report', 'Window sticker']], ['Headline', 'Main backer of a programme or the whole year.', ['Naming rights', 'Stall and speaking slot', 'Press release', 'Staff volunteering day', 'Plaque', 'Everything in Partner']]];
const SP_STEPS = [['Pick the right businesses', 'Start with businesses whose customers are your community, past supporters, and businesses near your building. A local car dealer, pharmacy, estate agent or restaurant is often a better bet than a big chain.'], ['Find the right person', 'Ask who looks after community support or marketing. In small businesses it’s usually the owner. Get a name before you send anything.'], ['Think about timing', 'Many businesses set budgets at the start of the year or financial year (April). Avoid their busiest weeks. Ask early for Ramadan, Eid, Christmas and back-to-school projects: two to three months ahead is good.'], ['Make the first contact short', 'A short, personal email or a visit. Say who you are, what the project is, who it helps, and one clear ask. Offer to send a one-page outline.'], ['Follow up once', 'If you don’t hear back in a week or so, one friendly follow-up is fine. Then leave it and try again next season.'], ['Meet and listen', 'Ask what matters to them: their customers, staff, reputation. Shape your offer around that, and agree what they get in writing.'], ['Deliver and report back', 'Do everything you promised. Send photos, numbers and a thank-you. A sponsor who feels appreciated comes back next year.']];
const SP_VALUE = [['Match their customers to your audience', 'Show how the people you reach are the people they serve.'], ['Show your reach', 'Followers, families, footfall, event numbers. Real figures only.'], ['Give real visibility', 'Put their logo where people actually look, not just at the bottom of a page.'], ['Report back', 'Photos, numbers and a short story of what happened.'], ['Say thank you publicly', 'A post, a certificate, a mention at the event.']];
const SP_T = {
  email: ['First email', `Subject: Could [Business name] help [project] in [area]?

Hello [Name],

I’m [your name] from [organisation], a [charity / school / mosque / group] in [area of Luton]. We run [project], which helps [who] by [what it does].

This year we’d like to [goal, e.g. run 12 free Saturday sessions for 40 local children]. We’re looking for a local business to back it, and I thought of [Business name] because [reason, e.g. many of your customers are our families].

In return we can offer [2–3 things, e.g. your logo on our shirts and posters, a thank-you feature on our social media, and a short report with photos].

Could I send you a one-page outline, or pop in for ten minutes?

Thank you,
[Your name]
[Role], [organisation]
[Phone] · [Email]`],
  dm: ['Short WhatsApp or DM', `Hi [Name], I’m [your name] from [organisation] in [area]. We’re running [project] for [who] and looking for a local business to support it. In return we’d feature you on [what you offer]. Could I send you a short outline? Thank you!`],
  call: ['Phone or in-person script', `“Hi, my name’s [your name] from [organisation] just down the road. Is the owner or manager around for a minute?”

“We run [project] for [who]. This year we want to [goal]. We’re looking for a local business to support it, and we’d thank you with [your offer].”

“Would it be all right if I left a one-page outline and came back next week?”

If it’s a no: “No problem at all, thank you for your time. Could I keep you in mind for next year?”`],
  outline: ['One-page proposal outline', `1. About us: two or three lines on who you are and who you help.
2. The project: what, when, where, and who benefits.
3. Why it matters: one real figure with its source (see Luton in numbers).
4. What we need: the total, and what it pays for.
5. What you get: your package (Supporter, Partner or Headline) in a short list.
6. Reach: followers, families, event numbers (real figures only).
7. How we’ll report back: photos, numbers, a short story.
8. Contact: name, phone, email.`],
  thanks: ['Thank-you message', `Thank you, [Business name]!

Your support made [project] happen. Because of you, [what happened, e.g. 40 local children had 12 free Saturday sessions this term].

We’ve shared a thank-you on our page and we’ll send a short report with photos shortly.

With thanks from all of us at [organisation].`],
  report: ['End-of-project report outline', `1. Thank you: one line.
2. What we did: dates, places, sessions.
3. Who took part: numbers, ages, areas (no names or photos without consent).
4. What changed: two or three short points, with a quote if you have permission.
5. Where their name appeared: posts, banners, press, with screenshots.
6. Photos: a few good ones (with consent).
7. What’s next: the next project, and how they could stay involved.`],
};
const SP_CK = [['story', 'One-line story of the project', 'i_pen'], ['who', 'Who it helps, with a real figure', 'i_chartpin'], ['cost', 'What it costs and what the money pays for', 'i_coingrowth'], ['tiers', 'Your packages (Supporter, Partner, Headline)', 'i_tag'], ['reach', 'Your reach: followers, families, events', 'i_megaphone'], ['photos', 'Two or three good photos (with consent)', 'i_palette'], ['logo', 'Your logo and colours', 'i_printnib'], ['list', 'A list of businesses to approach', 'i_addressbook'], ['contact', 'One named contact person', 'i_user'], ['thanks', 'How you’ll say thank you and report back', 'i_report']];
const gi = (g, cls = 'ti sm') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="13" fill="var(--soft, #EEEDF8)"/><g transform="translate(10.5 10.5) scale(1.125)" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${L.GLYPH[g] || L.GLYPH.plus}"/></g></svg>`;
V.sponsor = () => `<div class="wrap">${back('fundsup', 'Funding support', 'Sponsorship')}<div class="sec-h"><div><h1>Sponsorship</h1><p class="lede">Get local businesses behind your events and programmes. What to offer, how to make it worth their while, and how to ask, with wording you can copy.</p></div><div class="row"><button class="btn p" data-spck>${si('check')} Sponsorship pack checklist</button></div></div>
  <section class="band" style="padding-top:0"><div class="two" style="align-items:start"><div class="dlbox"><h3>What sponsorship is</h3><p>A business gives money, goods or time, and gets something back: visibility, goodwill, a link with the community. It’s a deal, so it’s agreed in advance.</p><ul class="ticks"><li><b>Donation:</b> a gift, nothing expected back.</li><li><b>Grant:</b> from a funder, with an application and reporting.</li><li><b>Sponsorship:</b> from a business, with something agreed in return.</li></ul></div>
  <div class="dlbox"><h3>When it works well</h3><ul class="ticks"><li>Events: fun days, iftars, sports days, awards nights</li><li>Programmes: holiday clubs, youth sessions, classes</li><li>Kit and equipment: shirts, laptops, gazebos</li><li>Awards and prizes</li><li>Campaigns and appeals with a clear goal</li></ul></div></div></section>
  <section class="band"><h2>What you can offer sponsors</h2><p class="note">Pick what fits. You don’t need to offer everything.</p><div class="lptiles sptiles">${SP_OFFER.map(([g, t, d]) => `<div class="lptile sptile">${gi(g)}<span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div></section>
  <section class="band"><h2>Package ideas</h2><p class="note">You set your own amounts, based on your costs and what you can deliver.</p><div class="grid">${SP_TIERS.map(([t, d, l]) => `<div class="card"><span class="tag ex">Example</span><h3>${t}</h3><p>${d}</p><ul class="ticks">${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>
  <section class="band"><h2>Make it worth it for the sponsor</h2><div class="board notes wide">${SP_VALUE.map(([t, d]) => `<div class="note-card"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section>
  <section class="band"><h2>How to approach businesses</h2><ol class="spsteps">${SP_STEPS.map(([t, d], i) => `<li><b>${i + 1}. ${t}</b><p>${d}</p></li>`).join('')}</ol><p class="note">Keep it personal. A handful of well-chosen, polite asks works far better than mass emails, and it protects your organisation’s name.</p></section>
  <section class="band"><h2>Wording you can copy</h2><p class="note">Change the parts in [brackets] before you send.</p><div class="grid">${Object.entries(SP_T).map(([k, [t, b]]) => `<div class="dlbox"><h3>${t}</h3><div class="msg" id="spT_${k}" style="white-space:pre-wrap">${esc(b)}</div><div class="row" style="margin-top:8px">${copyBtn('#spT_' + k)}</div></div>`).join('')}</div></section>
  <section class="band"><div class="feature"><h2>How SMR Digital can help</h2><p>Optional, at community rates. You give us the details; we design it to match your brand. Nothing is printed or ordered until you approve the proof in writing.</p><ul class="ticks two-col"><li>Sponsorship pack and one-page proposal</li><li>Banners and roller banners with sponsor logos</li><li>Shirts and printed kit</li><li>Social media thank-you posts</li><li>Certificates and plaques</li><li>“Proud supporter” window stickers</li><li>Event photos and short videos</li><li>Impact report design</li></ul><div class="row"><button class="btn w" data-xq="sponsor-design">Ask us to help</button><a class="btn o" href="#studio">See the studio</a></div></div></section>
  ${L.POWERED || ''}</div>`;
XQ['sponsor-design'] = ['Help with your sponsorship materials', 'Tell us what you need. We’ll reply with ideas and a community-rate quote. Once you go ahead it appears in Design jobs, and nothing is printed until you approve the proof in writing.', [['org', 'Organisation'], ['project', 'Project or event'], ['need', 'What do you need? (pack, banners, shirts, posts, certificates, stickers, photos, report)', 'ta'], ['when', 'When do you need it?'], ['contact', 'Best contact']]];
const spck = () => { const s = store.get('sponsorck', {}), n = SP_CK.filter(([k]) => s[k]).length;
  modal(`<div class="mhead"><h3>Sponsorship pack checklist</h3>${closeX}</div><div class="prog"><i style="width:${Math.round(n / SP_CK.length * 100)}%"></i></div><p class="note">${n} of ${SP_CK.length} ready${L.profile ? ' · saved to your account' : ''}</p>
  <div class="lptiles">${SP_CK.map(([k, t, g]) => `<button class="lptile${s[k] ? ' on' : ''}" data-spk="${k}" aria-pressed="${!!s[k]}">${gi(g)}<span>${t}</span>${s[k] ? si('check') : ''}</button>`).join('')}</div>
  ${n === SP_CK.length ? `<p class="lpq1" style="margin-top:12px">Your pack is ready. Time to start asking.</p>` : ''}<div class="row" style="margin-top:12px"><button class="btn s sm" data-xq="sponsor-design">Want it designed for you?</button></div>`); };
document.addEventListener('click', e => { if (e.target.closest('[data-spck]')) return spck(); const k = e.target.closest('[data-spk]'); if (k) { const s = store.get('sponsorck', {}); s[k.dataset.spk] = !s[k.dataset.spk]; store.set('sponsorck', s); spck(); } });
L.after.push(r => { if (r.v === 'funding' && !document.querySelector('#main .landing') && !document.querySelector('.fundx [href="#sponsor"]')) document.querySelector('.fundx')?.insertAdjacentHTML('beforeend', '<a class="btn s sm" href="#sponsor">Sponsorship</a><a class="btn s sm" href="#pastfunders">Funders active in Luton</a>'); });


/* =====================================================================
   INTERACTIVE TOOLS: every section gets tools that give personalised results
   Pop-up questionnaires (tiles for few options, searchable dropdowns for many),
   results saved, shareable and copyable.
   ===================================================================== */
const TL = {};
const tKey = id => 'tool-' + id;
const tAns = id => store.get(tKey(id), null);
const q1 = (k, q, o, x = {}) => ({ k, q, o, ...x });
const qHTML = q => q.sel ? `<label class="f">${esc(q.q)}${q.hint ? `<small>${esc(q.hint)}</small>` : ''}<select class="in" name="${q.k}" required><option value="">Choose…</option>${q.o.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>` : q.long ? `<label class="f">${esc(q.q)}${q.hint ? `<small>${esc(q.hint)}</small>` : ''}<textarea class="in" name="${q.k}" rows="4" ${q.req ? 'required' : ''} placeholder="${esc(q.ph || '')}"></textarea></label>` : q.text ? `<label class="f">${esc(q.q)}${q.hint ? `<small>${esc(q.hint)}</small>` : ''}<input class="in" type="${q.date ? 'date' : q.num ? 'number' : 'text'}"${q.num ? ' inputmode="decimal" min="0" step="any"' : ''} name="${q.k}" ${q.req ? 'required' : ''} placeholder="${esc(q.ph || '')}" value="${esc(q.val || '')}"></label>`
  : `<fieldset><legend>${esc(q.q)}${q.limit ? ` (up to ${q.limit})` : ''}</legend><div class="checks">${q.o.map(([v, l]) => `<label><input type="${q.multi ? 'checkbox' : 'radio'}" name="${q.k}" value="${esc(v)}" ${q.multi ? '' : 'required'}> ${esc(l)}</label>`).join('')}</div></fieldset>`;
const tForm = id => { const t = TL[id]; return `<form id="tw_${id}" class="toolform">${t.qs.map(qHTML).join('')}<button class="btn p">${esc(t.btn || 'Show my results')}</button></form>`; };
const tPlain = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
const tOut = id => { const t = TL[id], a = tAns(id); if (!a) return ''; const r = t.res(a); if (!r) return '';
  return `<div class="toolres" id="tr_${id}"><div class="trh"><b>${si('check')} ${esc(r.h || 'Your results')}</b><span class="note">${L.profile ? 'Saved to your account' : 'Saved on this device'}</span></div>${r.html}
  ${r.copy ? `<div class="msg" id="tc_${id}" hidden>${esc(r.copy)}</div>` : ''}
  <div class="row trbtns">${(on => `<button class="btn p sm${on ? ' on' : ''}" data-toolsave="${id}" aria-pressed="${on}">${si('bookmark')}<span> ${on ? 'Saved' : 'Save'}</span></button>`)(store.get('savedTools', []).includes(id))}${r.copy ? `<button class="btn s sm" data-copy="#tc_${id}">${ic('copy')} Copy</button>` : ''}${r.print ? `<button class="btn s sm" data-t3print="${id}">${si('print')} Print or PDF</button>` : ''}<button class="btn s sm" data-toolshare="${id}">${si('share')} Share</button><button class="btn s sm" data-wzgo="tw_${id}">Change my answers</button><button class="linkbtn" data-toolclear="${id}">Start again</button></div>${L.profile ? '' : '<div class="tryjoin"><b>Want to keep this and get more?</b><span>A free account saves your results and unlocks every tool, fund and service.</span><button class="btn p sm" data-join>Join free</button></div>'}</div>`; };
const tCard = (id, k) => { const t = TL[id]; return `<section class="toolsec" data-tool="${id}"><div id="to_${id}">${tOut(id)}</div>${tForm(id)}</section>`; };
window.LCH_WZ = window.LCH_WZ || {};
const regTool = (id, cfg) => { TL[id] = cfg; window.LCH_WZ['tw_' + id] = { t: cfg.t, d: cfg.d, icon: cfg.icon || 'dot', done: cfg.done || 'Here are your results', ask: cfg.ask || {} }; };
document.addEventListener('submit', e => { const f = e.target; if (!f.id || !f.id.startsWith('tw_')) return; e.preventDefault(); e.stopImmediatePropagation();
  const id = f.id.slice(3), t = TL[id], fd = new FormData(f), a = {}; t.qs.forEach(q => { a[q.k] = q.multi ? fd.getAll(q.k) : (fd.get(q.k) || ''); });
  store.set(tKey(id), a); L.track?.('tool_result', { tool: id }); const o = document.getElementById('to_' + id); if (o) { o.innerHTML = tOut(id); setTimeout(() => o.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 950); } });
document.addEventListener('click', e => { const s = e.target.closest('[data-toolshare]'); if (s) { const id = s.dataset.toolshare, t = TL[id], r = t.res(tAns(id) || {}); return L.shareSheet({ title: t.t, text: r.share || `I used “${t.t}” on the Luton Community Hub. Worth a look for your organisation:`, url: LIVE_BASE + '#' + (t.route || '') }); }
  const c = e.target.closest('[data-toolclear]'); if (c) { store.set(tKey(c.dataset.toolclear), null); const o = document.getElementById('to_' + c.dataset.toolclear); if (o) o.innerHTML = ''; toast('Cleared'); } });
const listItems = (l, f) => `<ul class="trl">${l.map(f).join('')}</ul>`;

/* ---------------- SPONSORSHIP TOOLS ---------------- */
const SPROJ = [['event', 'An event'], ['programme', 'A programme or club'], ['kit', 'Kit or equipment'], ['award', 'Awards or prizes'], ['campaign', 'A campaign or appeal'], ['space', 'A building or space']];
const SAUD = [['families', 'Families and children'], ['youth', 'Young people'], ['older', 'Older people'], ['faith', 'A faith community'], ['students', 'Students'], ['town', 'People across Luton']];
const SREACH = [['s', 'Under 200 people'], ['m', '200 to 1,000'], ['l', '1,000 to 5,000'], ['xl', 'More than 5,000']];
const SOFF = [['logo', 'Logo on our materials'], ['naming', 'Naming rights'], ['social', 'Social media thank-yous'], ['news', 'Newsletter and website mention'], ['vday', 'A staff volunteering day'], ['stall', 'A stall at our event'], ['speak', 'A speaking slot'], ['report', 'An impact report with photos'], ['cert', 'A certificate or plaque'], ['sticker', 'A “Proud supporter” sticker'], ['press', 'A local press release']];
const SOFFL = Object.fromEntries(SOFF);
const SAREA = [['LU1', 'Town centre, High Town, Bury Park (LU1)'], ['LU2', 'Stopsley, Round Green, Wigmore (LU2)'], ['LU3', 'Sundon Park, Marsh Farm, Lewsey (LU3)'], ['LU4', 'Leagrave, Limbury, Farley (LU4)'], ['all', 'Across Luton']];
const BIZ = { families: [['Supermarkets and local grocers', 'Families shop there every week'], ['Children’s activity and soft-play centres', 'Same families, same weekends'], ['Estate agents and lettings', 'They want to be known in the neighbourhood'], ['Dentists and opticians', 'Family customers, local and loyal']], youth: [['Sports shops and gyms', 'Young people are their next customers'], ['Phone and tech shops', 'A young customer base'], ['Driving schools', 'Their customers are 17 to 25'], ['Takeaways and cafés', 'Popular with young people locally']], older: [['Pharmacies', 'Older people use them often'], ['Care providers and home services', 'Their work is with older people'], ['Funeral directors', 'Often support community work'], ['Solicitors (wills and probate)', 'Older clients, local reputation']], faith: [['Halal butchers and restaurants', 'Their customers are your community'], ['Travel agents (Umrah and Hajj)', 'Serve the same community'], ['Islamic finance and accountants', 'Trusted by your community'], ['Wedding and event venues', 'Your families book them']], students: [['Cafés and food outlets near campuses', 'Students are daily customers'], ['Tutoring and education services', 'Same audience'], ['Phone and tech shops', 'Students upgrade often'], ['Landlords and student lets', 'Want a good name with students']], town: [['Larger local employers', 'Want to be seen backing Luton'], ['Banks and building societies', 'Many have community budgets'], ['Car dealers and garages', 'Town-wide customers'], ['Construction and property firms', 'Often have social value targets']] };
const BIZP = { event: ['Event hire and catering firms', 'They can give in kind, or be seen by your guests'], programme: ['Training providers and recruiters', 'Interested in skills and future staff'], kit: ['Sports and uniform suppliers', 'Can give at cost and add their logo'], award: ['Professional firms (accountants, solicitors)', 'Like to present awards'], campaign: ['Local media and printers', 'Can give in kind'], space: ['Builders, decorators and trades', 'Can give materials or labour'] };
const SEEN = () => [...new Set(FH().filter(h => h.type === NAMED).map(h => h.funder))].filter(n => !/council|health|lottery|foundation|trust|charity|grants|bid$/i.test(n));
const tiersFor = off => { const has = k => off.includes(k), pick = ks => ks.filter(has).map(k => SOFFL[k]);
  return [['Supporter', pick(['social', 'cert', 'sticker', 'news'])], ['Partner', pick(['social', 'cert', 'sticker', 'news', 'logo', 'report'])], ['Headline', pick(['social', 'cert', 'sticker', 'news', 'logo', 'report', 'naming', 'stall', 'speak', 'press', 'vday'])]]; };
const reachTxt = { s: 'up to 200 people', m: 'between 200 and 1,000 people', l: 'between 1,000 and 5,000 people', xl: 'more than 5,000 people' };
const merge = (a, d = {}) => { const v = k => a[k] || d[k] || `[${({ org: 'organisation', pname: 'project', you: 'your name', who: 'who it helps', goal: 'goal', biz: 'Business name', why: 'why them', offer: 'what you offer' })[k] || k}]`;
  return { email: `Subject: Could ${v('biz')} help ${v('pname')}?\n\nHello,\n\nI’m ${v('you')} from ${v('org')}. We run ${v('pname')}, which helps ${v('who')}.\n\nThis year we’d like to ${v('goal')}. We’re looking for a local business to back it, and I thought of ${v('biz')} because ${v('why')}.\n\nIn return we can offer ${v('offer')}.\n\nCould I send you a one-page outline, or pop in for ten minutes?\n\nThank you,\n${v('you')}\n${v('org')}`,
    dm: `Hi, I’m ${v('you')} from ${v('org')}. We’re running ${v('pname')} for ${v('who')} and looking for a local business to support it. In return we’d offer ${v('offer')}. Could I send you a short outline? Thank you!`,
    outline: `1. About us: ${v('org')}, and who we help.\n2. The project: ${v('pname')}. What, when, where.\n3. Who benefits: ${v('who')}.\n4. What we want to achieve: ${v('goal')}.\n5. What you get: ${v('offer')}.\n6. Our reach: real numbers (followers, families, event size).\n7. How we’ll report back: photos, numbers, a short story.\n8. Contact: ${v('you')}.` }; };
regTool('sp_plan', { route: 'sponsor', t: 'Sponsorship planner', d: 'Tell us about your project. You’ll get sponsor packages, businesses to approach and wording with your details in.', icon: 'money', done: 'Your sponsorship plan is ready',
  qs: [q1('proj', 'What do you want sponsored?', SPROJ), q1('aud', 'Who does it reach?', SAUD, { multi: true, limit: 2 }), q1('reach', 'Roughly how many people will see it?', SREACH), q1('off', 'What could you offer a sponsor?', SOFF, { multi: true }), q1('org', 'Your organisation’s name', null, { text: 1, req: 1 }), q1('pname', 'What’s the project called?', null, { text: 1, ph: 'e.g. Summer Holiday Club' }), q1('who', 'Who does it help, in a few words?', null, { text: 1, ph: 'e.g. 40 local children aged 8 to 12' })],
  res: a => { const off = a.off || [], aud = (a.aud || []).length ? a.aud : ['town'], biz = [...aud.flatMap(x => BIZ[x] || []), BIZP[a.proj]].filter(Boolean).slice(0, 7), tiers = tiersFor(off), seen = SEEN();
    const offerTxt = off.slice(0, 3).map(k => SOFFL[k].toLowerCase()).join(', ') || 'a thank-you on our social media';
    const m = merge({ org: a.org, pname: a.pname, who: a.who, offer: offerTxt });
    return { h: 'Your sponsorship plan',
      html: `<div class="trgrid">${tiers.map(([t, l]) => `<div class="trbox"><b>${t}</b>${l.length ? listItems(l, x => `<li>${esc(x)}</li>`) : '<p class="note">Add more benefits to build this level.</p>'}</div>`).join('')}</div>
      <p class="note">${a.reach ? `You reach ${reachTxt[a.reach]}. Say this in your pitch, with the real number.` : ''} You set the amounts. Base them on what the project costs and what you can deliver.</p>
      <h4>Businesses to approach</h4>${listItems(biz, ([t, w]) => `<li><b>${esc(t)}</b><span class="note"> · ${esc(w)}</span></li>`)}
      ${seen.length ? `<p class="note">Already seen supporting Luton groups: ${seen.slice(0, 8).map(esc).join(', ')}.</p>` : ''}
      <h4>Your first email</h4><div class="msg" style="white-space:pre-wrap">${esc(m.email)}</div><p class="note">Change the parts in [brackets]. Open the Pitch builder to fill in the business’s details.</p>`,
      copy: `Sponsor packages\n${tiers.map(([t, l]) => `${t}: ${l.join(', ') || 'to add'}`).join('\n')}\n\nBusinesses to approach\n${biz.map(([t, w]) => `- ${t}: ${w}`).join('\n')}\n\nFirst email\n${m.email}`,
      share: 'Our sponsorship plan, made with the Luton Community Hub planner. Have a look:' }; } });
regTool('sp_who', { route: 'sponsor', t: 'Who should I ask?', d: 'Pick your area and project. We’ll suggest the kinds of business that are most likely to say yes, and why.', icon: 'people', done: 'Here’s who to ask',
  qs: [q1('area', 'Where is your project?', SAREA), q1('proj', 'What do you want sponsored?', SPROJ), q1('aud', 'Who does it reach?', SAUD)],
  res: a => { const l = [...(BIZ[a.aud] || BIZ.town), BIZP[a.proj]].filter(Boolean), seen = SEEN(), area = (SAREA.find(x => x[0] === a.area) || [])[1];
    return { h: 'Who to ask', html: `${listItems(l, ([t, w]) => `<li><b>${esc(t)}</b><span class="note"> · ${esc(w)}</span></li>`)}
      <p class="note">Start with businesses ${a.area === 'all' ? 'with a Luton-wide customer base' : `close to you in ${esc(area || 'your area')}`}: a short walk from your door is the easiest first ask. Businesses that already support your families come first.</p>
      ${seen.length ? `<h4>Seen supporting Luton groups</h4><p class="note">${seen.slice(0, 10).map(esc).join(', ')}. Named as supporters on Luton organisations’ websites.</p>` : ''}
      ${(L.FUNDS || []).filter(f => /sponsor/i.test(f.n) && f.st !== 'closed').map(f => `<p><a class="btn s sm" href="#item-fund-${esc(f.id)}">${esc(f.n)}</a></p>`).join('')}`,
      copy: l.map(([t, w]) => `- ${t}: ${w}`).join('\n'), share: 'Ideas for local businesses to approach for sponsorship, from the Luton Community Hub:' }; } });
const SPV = [['look', 'Will their logo go where people actually look?'], ['match', 'Do the people you reach match their customers?'], ['num', 'Can you give a real number for your reach?'], ['ask', 'Do you have a clear ask and what it pays for?'], ['report', 'Will you send them photos and results afterwards?'], ['thank', 'Will you thank them publicly?']];
const SPTIP = { look: 'Put their logo on things people keep or see often: shirts, banners at the entrance, the main social post. The bottom of a leaflet is easy to miss.', match: 'Pick businesses whose customers are your community. Show them the overlap in one line.', num: 'Count what you can: followers, families on your list, people at last year’s event. Real figures only.', ask: 'Name an amount and what it pays for: “£600 pays for 12 sessions for 40 children”.', report: 'Promise a short report with photos. It’s the thing that brings sponsors back next year.', thank: 'A public thank-you post costs nothing and is what most local sponsors want.' };
regTool('sp_val', { route: 'sponsor', t: 'Is my offer good value?', d: 'Six quick yes or no questions. You’ll get a score and tips to make your offer stronger.', icon: 'star', done: 'Here’s your score',
  qs: SPV.map(([k, q]) => q1(k, q, [['y', 'Yes'], ['n', 'Not yet']])),
  res: a => { const yes = SPV.filter(([k]) => a[k] === 'y').length, no = SPV.filter(([k]) => a[k] !== 'y');
    return { h: `Your offer scores ${yes} out of ${SPV.length}`, html: `<div class="prog"><i style="width:${Math.round(yes / SPV.length * 100)}%"></i></div><p>${yes === 6 ? 'Strong offer. Time to start asking.' : yes >= 4 ? 'A good offer. A couple of changes will make it stronger.' : 'Worth strengthening before you ask.'}</p>${no.length ? listItems(no, ([k]) => `<li>${esc(SPTIP[k])}</li>`) : ''}`,
      copy: `Sponsorship offer score: ${yes}/6\n${no.map(([k]) => '- ' + SPTIP[k]).join('\n')}` }; } });
const DYK = [['Sponsorship isn’t a donation', 'The business gets something agreed back, like visibility or a staff day. Write it down.'], ['Local beats national', 'A nearby business whose customers are your families is far more likely to say yes than a big chain.'], ['Ask early', 'For Ramadan, Christmas or summer projects, ask two to three months ahead.'], ['Report back', 'Photos and numbers afterwards are what bring sponsors back next year.'], ['In-kind counts', 'Food, printing, venue hire or a skilled volunteer can be worth as much as cash.']];
const SQZ = [['A business pays for your fun day and gets its logo on the banners. What is this?', ['A donation', 'Sponsorship', 'A grant'], 1, 'They get something agreed back, so it’s sponsorship.'], ['Who is usually the best first business to ask?', ['A big national brand', 'A local business whose customers are your community', 'Any business you can find an email for'], 1, 'Local businesses with an overlap with your community say yes most often.'], ['When should you ask for a Ramadan project?', ['The week before', 'Two to three months before', 'After it’s happened'], 1, 'Budgets and plans need time. Ask early.'], ['What makes sponsors come back next year?', ['A report with photos and numbers', 'A bigger ask', 'Nothing, it’s one-off'], 0, 'Reporting back shows their support made a difference.'], ['How many follow-ups is polite if they don’t reply?', ['None', 'One, after about a week', 'One every day'], 1, 'One friendly follow-up, then leave it until next season.']];
const spQuiz = () => { const s = store.get('spquiz', {}); const n = Object.keys(s).length, ok = Object.entries(s).filter(([i, v]) => SQZ[i][2] === v).length;
  return `<div class="qz">${SQZ.map(([q, o, c, why], i) => { const a = s[i]; return `<div class="qzq"><b>${i + 1}. ${esc(q)}</b><div class="qzo">${o.map((t, j) => `<button class="qzb${a === j ? (j === c ? ' ok' : ' no') : a != null && j === c ? ' ok' : ''}" data-qz="${i}|${j}" ${a != null ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>${a != null ? `<p class="note">${a === c ? 'Right. ' : 'Not quite. '}${esc(why)}</p>` : ''}</div>`; }).join('')}
  ${n === SQZ.length ? `<p class="lpq1">You got ${ok} out of ${SQZ.length}. <button class="linkbtn" data-qzre>Try again</button></p>` : ''}</div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-qz]'); if (b) { const [i, j] = b.dataset.qz.split('|').map(Number), s = store.get('spquiz', {}); s[i] = j; store.set('spquiz', s); const w = b.closest('.qzwrap'); if (w) w.innerHTML = spQuiz(); }
  if (e.target.closest('[data-qzre]')) { store.set('spquiz', {}); const w = e.target.closest('.qzwrap'); if (w) w.innerHTML = spQuiz(); } });
/* pitch builder (live) */
const PB = [['you', 'Your name'], ['org', 'Your organisation'], ['pname', 'Project name'], ['who', 'Who it helps'], ['goal', 'What you want to achieve', 'e.g. run 12 free Saturday sessions'], ['biz', 'Business name'], ['why', 'Why them?', 'e.g. many of your customers are our families'], ['offer', 'What you’ll offer', 'e.g. your logo on our shirts and a thank-you post']];
const pbVals = () => { const p = store.get('pitch', null); if (p) return p; const a = tAns('sp_plan') || {}; return { org: a.org || L.profile?.org || '', pname: a.pname || '', who: a.who || '', you: L.profile?.name || '' }; };
const pbOut = v => { const m = merge(v); return `<div class="pbo"><div class="dlbox"><h4>Email</h4><div class="msg" id="pbE" style="white-space:pre-wrap">${esc(m.email)}</div><div class="row">${copyBtn('#pbE')}</div></div><div class="dlbox"><h4>WhatsApp or DM</h4><div class="msg" id="pbW" style="white-space:pre-wrap">${esc(m.dm)}</div><div class="row">${copyBtn('#pbW')}<a class="btn s sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(m.dm)}">${ic('wa')} WhatsApp</a></div></div><div class="dlbox"><h4>One-page proposal outline</h4><div class="msg" id="pbO" style="white-space:pre-wrap">${esc(m.outline)}</div><div class="row">${copyBtn('#pbO')}</div></div></div>`; };
const pitchBuilder = () => { const v = pbVals(); return `<div class="pbw"><form class="pbf" id="pbForm" onsubmit="return false">${PB.map(([k, t, ph]) => `<label class="f sm">${t}<input class="in" name="${k}" value="${esc(v[k] || '')}" placeholder="${esc(ph || '')}"></label>`).join('')}</form><div id="pbOut">${pbOut(v)}</div></div>`; };
document.addEventListener('input', e => { const f = e.target.closest('#pbForm'); if (!f) return; const v = Object.fromEntries(new FormData(f)); store.set('pitch', v); const o = document.getElementById('pbOut'); if (o) o.innerHTML = pbOut(v); });

V.sponsor = () => `<div class="wrap">${back('fundsup', 'Funding support', 'Sponsorship')}<div class="sec-h"><div><h1>Sponsorship</h1><p class="lede">Get local businesses behind your events and programmes. Use the tools below: each one gives you something ready to use.</p></div></div>
  <div class="tgrid">${[['sp_plan', 'sponsor'], ['sp_who', 'partners'], ['sp_val', 'review']].map(([id]) => tCard(id)).join('')}
  <section class="toolsec"><div class="wzl" data-ux="1"><span class="wzl-i">${gi('i_checklist', 'ti')}</span><div class="wzl-t"><h2>Sponsorship pack checklist</h2><p>Ten things to have ready before you ask. Tick them off as you go.</p><p class="wzl-m">${(() => { const s = store.get('sponsorck', {}), n = SP_CK.filter(([k]) => s[k]).length; return `${n} of ${SP_CK.length} ready`; })()}</p></div><div class="wzl-a"><button class="btn p" data-spck>Open checklist</button></div></div></section></div>
  <section class="band"><h2>Pitch builder</h2><p class="note">Fill in the boxes. Your email, message and proposal outline update as you type.</p>${pitchBuilder()}</section>
  <section class="band"><h2>Did you know?</h2><div class="dykrow">${DYK.map(([t, d]) => `<div class="dyk"><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div></section>
  <section class="band"><h2>Quick quiz: sponsorship basics</h2><div class="qzwrap">${spQuiz()}</div></section>
  <section class="band"><h2>What you can offer sponsors</h2><div class="lptiles sptiles">${SP_OFFER.map(([g, t, d]) => `<div class="lptile sptile">${gi(g)}<span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div></section>
  <section class="band"><div class="feature"><h2>How SMR Digital can help</h2><p>Optional, at community rates. You give us the details; we design it to match your brand. Nothing is printed or ordered until you approve the proof in writing.</p><ul class="ticks two-col"><li>Sponsorship pack and one-page proposal</li><li>Banners and roller banners with sponsor logos</li><li>Shirts and printed kit</li><li>Social media thank-you posts</li><li>Certificates and plaques</li><li>“Proud supporter” window stickers</li><li>Event photos and short videos</li><li>Impact report design</li></ul><div class="row"><button class="btn w" data-xq="sponsor-design">Ask us to help</button><a class="btn o" href="#studio">See the studio</a></div></div></section>
  ${L.POWERED || ''}</div>`;

/* ---------------- FUNDING: Funder match + deadline timeline ---------------- */
const OT6 = [['charity', 'Charity or CIC'], ['faith', 'Mosque or place of faith'], ['school', 'School or college'], ['centre', 'Community centre'], ['youth', 'Youth or sports group'], ['arts', 'Arts or culture group']];
const orgKind = h => { const o = H.DIR.find(x => x.id === h.org), n = (h.recipient || '').toLowerCase();
  if (/church|masjid|mosque|gurdwara|sabha|sangat|mandir|faith|islamic|parochial/.test(n) || o?.cat === 'faith') return 'faith';
  if (/school|academy|college|universit/.test(n) || o?.cat === 'school') return 'school';
  if (/community cent|hub\b/.test(n) || o?.cat === 'centre') return 'centre';
  if (/youth|scout|sport|football|fc |active luton|tokko|youthscape|martial/.test(n)) return 'youth';
  if (/arts|carnival|culture|heritage|literature|music/.test(n)) return 'arts';
  return 'charity'; };
regTool('f_match', { route: 'funding', t: 'Funder match', d: 'See which funders have already backed Luton organisations like yours.', icon: 'money', done: 'Here are your funder matches',
  qs: [q1('kind', 'What kind of organisation are you?', OT6)],
  res: a => { const by = {}; FH().filter(h => h.type !== NAMED && orgKind(h) === a.kind).forEach(h => { const b = by[h.funder] = by[h.funder] || { f: h.funder, r: new Set(), recent: 0 }; b.r.add(h.recipient); if (recent(h)) b.recent++; });
    const l = Object.values(by).sort((x, z) => z.r.size - x.r.size || z.recent - x.recent).slice(0, 10);
    if (!l.length) return { h: 'Funder match', html: `<p>We haven’t found published grants to Luton organisations of this kind yet. Try the funding finder, which looks at who can apply rather than who has been funded.</p>` };
    return { h: 'Funders who back organisations like yours', html: listItems(l, b => { const live = openFundFor(b.f); return `<li><b>${esc(b.f)}</b><span class="note"> · funded ${[...b.r].slice(0, 3).map(esc).join(', ')}${b.r.size > 3 ? ` and ${b.r.size - 3} more` : ''}</span>${live ? ` <a class="btn s sm" href="#item-fund-${esc(live.id)}">Open now: ${esc(live.n)}</a>` : ''}</li>`; }) + `<p class="note">From published grant records. Always check the funder’s current rules before applying.</p>`,
      copy: l.map(b => `- ${b.f} (funded ${[...b.r].join(', ')})`).join('\n') }; } });
const deadlineTimeline = () => { const now0 = ISO(TODAY), l = (L.FUNDS || []).filter(f => f.dl && f.dl >= now0 && f.st !== 'closed').sort((a, z) => a.dl.localeCompare(z.dl)), by = {};
  l.forEach(f => { const k = f.dl.slice(0, 7); (by[k] = by[k] || []).push(f); });
  return Object.keys(by).length ? `<div class="tl2">${Object.entries(by).slice(0, 6).map(([m, fs]) => `<div class="tl2m"><b>${new Date(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>${fs.map(f => `<a class="tl2i" href="#item-fund-${esc(f.id)}"><span class="tag">${new Date(f.dl).getDate()}</span><span>${esc(f.n)}</span></a>`).join('')}</div>`).join('')}</div>` : '<p class="note">No dated deadlines coming up. Many funds are open all year.</p>'; };

/* ---------------- POLICIES: progress tracker ---------------- */
const PST = [['ns', 'Not started'], ['dr', 'Drafting'], ['ok', 'Adopted']];
const polTracker = () => { const P = window.POLICY; if (!P?.REQ) return ''; const s = store.get('polprog', {}), list = P.REQ.slice(0, 14), done = list.filter(r => s[r[0]] === 'ok').length;
  return `<section class="toolsec"><h2>Your policy progress</h2><p class="note">Mark where you are with each one. ${L.profile ? 'Saved to your account.' : 'Saved on this device.'}</p><div class="prog"><i style="width:${Math.round(done / list.length * 100)}%"></i></div><p class="note">${done} of ${list.length} adopted</p>
  <div class="ptr">${list.map(r => `<div class="ptrr"><span>${esc(r[1])}</span><div class="seg2" role="radiogroup" aria-label="${esc(r[1])}">${PST.map(([k, t]) => `<button class="${(s[r[0]] || 'ns') === k ? 'on' : ''}" data-polst="${esc(r[0])}|${k}" role="radio" aria-checked="${(s[r[0]] || 'ns') === k}">${t}</button>`).join('')}</div>${P.TPL[r[0]] ? `<a class="linkbtn" href="#policies-${esc(r[0])}">Template</a>` : ''}</div>`).join('')}</div></section>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-polst]'); if (!b) return; const [k, v] = b.dataset.polst.split('|'), s = store.get('polprog', {}); s[k] = v; store.set('polprog', s); const w = b.closest('.toolsec'); if (w) w.outerHTML = polTracker(); });

/* ---------------- TRAINING: needs quiz ---------------- */
const TROLE = [['trustee', 'Trustees or committee'], ['staff', 'Paid staff'], ['vols', 'Volunteers'], ['youth', 'People working with children'], ['food', 'People handling food'], ['comms', 'Whoever does our social media']];
const TRMAP = { trustee: ['gov', 'lead', 'safe'], staff: ['lead', 'mh', 'first'], vols: ['safe', 'first', 'career', 'esol'], youth: ['safe', 'first', 'mh'], food: ['food', 'first'], comms: ['digital', 'fund'] };
regTool('tr_need', { route: 'training', t: 'What training does your team need?', d: 'Tell us who’s on your team. We’ll recommend courses, free ones first.', icon: 'book', done: 'Here are your recommended courses',
  qs: [q1('who', 'Who needs training?', TROLE, { multi: true }), q1('free', 'Budget?', [['free', 'Free courses only'], ['any', 'Free or low-cost']])],
  res: a => { const cats = [...new Set((a.who || []).flatMap(k => TRMAP[k] || []))], T = L.TRAIN || [];
    const l = T.filter(x => cats.includes(x.c) && (a.free !== 'free' || /^free/i.test(x.cost || ''))).sort((x, z) => (/^free/i.test(z.cost) - /^free/i.test(x.cost))).slice(0, 10);
    return { h: `${l.length} course${l.length === 1 ? '' : 's'} for your team`, html: l.length ? listItems(l, x => `<li><b>${esc(x.t)}</b><span class="note"> · ${esc(x.by)} · ${esc(x.cost)}</span> ${okUrl(x.u) ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">Details</a>` : ''}</li>`) : '<p>No courses match yet. Try “Free or low-cost”.</p>',
      copy: l.map(x => `- ${x.t} (${x.by}, ${x.cost}) ${x.u || ''}`).join('\n'), share: 'Training our team could use, found on the Luton Community Hub:' }; } });

/* ---------------- DISCOUNTS: what do you need? ---------------- */
const DWHO = [['cha', 'Charity or community worker'], ['tea', 'School staff'], ['nhs', 'NHS'], ['stu', 'Student'], ['emg', 'Emergency services'], ['car', 'Carer']];
const DCATS = () => [...new Set((window.DEALS || []).map(d => d.cat))].map(c => [c, c]);
regTool('d_need', { route: 'discounts', t: 'What do you need?', d: 'Pick who it’s for and what you’re after. We’ll show the offers that fit.', icon: 'tag', done: 'Here are your offers',
  qs: [q1('who', 'Who is it for?', DWHO), q1('cat', 'What are you after?', DCATS(), { multi: true, limit: 3 })],
  res: a => { const forWho = (window.DEALS || []).filter(d => (d.tabs || []).includes(a.who)); let l = forWho.filter(d => !(a.cat || []).length || a.cat.includes(d.cat)); const wide = !l.length && forWho.length; if (wide) l = forWho; l = l.slice(0, 15);
    return { h: wide ? `No exact match, so here are all ${forWho.length} offers for you` : `${l.length} offer${l.length === 1 ? '' : 's'} for you`, html: l.length ? listItems(l, d => `<li><b>${esc(d.b)}</b><span class="note"> · ${esc(d.o)}</span> <a href="#item-deal-${esc(d.id)}">Details</a></li>`) + '<p class="note">Offers change often. Check the details on the brand’s own page.</p>' : '<p>No offers match those choices yet. Try fewer categories.</p>',
      copy: l.map(d => `- ${d.b}: ${d.o}`).join('\n'), share: 'Discounts our team can use, found on the Luton Community Hub:' }; } });

/* ---------------- VOLUNTEERING: role builder ---------------- */
const VTASK = [['people', 'Welcoming and helping people'], ['food', 'Food: cooking, sorting, serving'], ['kids', 'Children and young people'], ['admin', 'Admin and office'], ['events', 'Events and setting up'], ['skills', 'A professional skill']];
const VTIME = [['once', 'One-off'], ['wk2', 'A couple of hours a week'], ['wk4', 'Half a day a week'], ['month', 'Once a month'], ['flex', 'Flexible']];
const VWHEN = [['wkday', 'Weekday daytime'], ['eve', 'Evenings'], ['wkend', 'Weekends'], ['hol', 'School holidays']];
regTool('v_role', { route: 'volunteering', t: 'Build a volunteer role', d: 'Answer a few questions. We’ll write a clear role description you can post here or share.', icon: 'hand', done: 'Your role description is ready',
  qs: [q1('title', 'What’s the role called?', null, { text: 1, req: 1, ph: 'e.g. Saturday food bank helper' }), q1('task', 'What will they mainly do?', VTASK), q1('time', 'How much time?', VTIME), q1('when', 'When?', VWHEN, { multi: true }), q1('dbs', 'Will they need a DBS check?', [['y', 'Yes'], ['n', 'No'], ['u', 'Not sure']]), q1('train', 'Will you train them?', [['y', 'Yes, full training'], ['some', 'Some guidance'], ['n', 'No, experience needed']])],
  res: a => { const lab = (L2, k) => (L2.find(x => x[0] === k) || [])[1] || ''; const when = (a.when || []).map(k => lab(VWHEN, k).toLowerCase()).join(', ');
    const txt = `${a.title}\n\nWhat you’ll do: ${lab(VTASK, a.task)}.\nTime: ${lab(VTIME, a.time)}${when ? ', ' + when : ''}.\nTraining: ${a.train === 'y' ? 'full training given' : a.train === 'some' ? 'we’ll show you what to do' : 'some experience needed'}.\n${a.dbs === 'y' ? 'We’ll arrange a DBS check for you.' : a.dbs === 'u' ? 'A DBS check may be needed.' : 'No DBS check needed.'}\nVolunteers must be 18 or over.\n\nWhat you’ll get: a friendly team, new skills, and a reference or certificate for your hours.`;
    return { h: 'Your role description', html: `<div class="msg" style="white-space:pre-wrap">${esc(txt)}</div>${a.dbs === 'u' ? '<p class="note">Roles with regular unsupervised contact with children or adults at risk usually need a DBS check. Check the government’s DBS eligibility tool.</p>' : ''}<div class="row"><button class="btn p sm" data-add="vol" data-mode="own">Post this role</button></div>`, copy: txt, share: 'We’re looking for a volunteer. Could this be you, or someone you know?' }; } });

/* ---------------- COMMUNITY SUPPORT: who can help with…? ---------------- */
const HNEED = [['food', 'Food'], ['money', 'Money and bills'], ['housing', 'Housing'], ['clothes', 'Clothes'], ['baby', 'Baby and children'], ['talk', 'Someone to talk to'], ['skills', 'Skills and jobs'], ['refugee', 'Refugee and asylum support']];
regTool('h_who', { route: 'help', t: 'Who can help with…?', d: 'Tell us what the person needs. We’ll show the services that can help, ready to share with them.', icon: 'heart', done: 'Here’s who can help',
  qs: [q1('need', 'What do they need help with?', HNEED, { multi: true, limit: 3 }), q1('cost', 'Do they need it to be free?', [['free', 'Yes, free only'], ['any', 'Not necessarily']])],
  res: a => { const S = window.NGSHELP?.S || [], l = S.filter(s => (s.cat || []).some(c => (a.need || []).includes(c)) && (a.cost !== 'free' || s.cost === 'all' || s.cost === 'free')).slice(0, 12);
    const msg = l.map(s => `${s.n} (${s.org})\n${s.help}${s.how ? '\nHow: ' + s.how : ''}`).join('\n\n');
    return { h: `${l.length} service${l.length === 1 ? '' : 's'} that can help`, html: l.length ? listItems(l, s => `<li><b>${esc(s.n)}</b><span class="note"> · ${esc(s.org)}</span><br><small>${esc(s.help)}</small></li>`) : '<p>No services match yet. Try other needs, or “Not necessarily”.</p>',
      copy: msg ? `Places in Luton that can help:\n\n${msg}` : '', share: 'Some places in Luton that might help you:' }; } });

/* ---------------- DESIGN & PRINT: campaign planner ---------------- */
const SOCC = [['event', 'An event'], ['appeal', 'An appeal or fundraiser'], ['recruit', 'Recruiting volunteers'], ['service', 'A service people should know about'], ['season', 'Ramadan, Eid, Christmas or another season'], ['brand', 'Refreshing our look']];
const SCH = [['social', 'Social media'], ['print', 'Posters and leaflets'], ['wa', 'WhatsApp groups'], ['news', 'Newsletter or email'], ['banner', 'Banners at our building'], ['video', 'Short video']];
const SPIECE = { social: 'Square post, story and reel cover', print: 'A4 poster and A5 leaflet', wa: 'WhatsApp image and message', news: 'Newsletter header and email text', banner: 'Roller or outdoor banner', video: '15 to 30 second video' };
regTool('s_plan', { route: 'studio', t: 'Campaign planner', d: 'Tell us what it’s for and where people will see it. You’ll get a kit list and a timeline, then turn it into a brief.', icon: 'star', done: 'Your campaign plan is ready',
  qs: [q1('occ', 'What’s it for?', SOCC), q1('ch', 'Where will people see it?', SCH, { multi: true }), q1('when', 'When does it need to go out?', [['2', 'Within 2 weeks'], ['4', 'In about a month'], ['8', 'In two months or more']])],
  res: a => { const kit = (a.ch || []).map(k => SPIECE[k]), wk = +a.when || 4;
    const tl = wk <= 2 ? ['This week: send us the details and approve the proof', 'Next week: posts go out, posters up'] : wk <= 4 ? ['Week 1: send us the details', 'Week 2: approve the proofs', 'Week 3: print and schedule posts', 'Week 4: launch, then a reminder post'] : ['Month 1: details, proofs and print', 'Month 2, week 1: launch', 'Every week: one post with an update', 'Last week: final reminder and thank-you'];
    return { h: 'Your campaign plan', html: `<h4>What you’ll need</h4>${listItems(kit.length ? kit : ['Pick at least one place people will see it'], x => `<li>${esc(x)}</li>`)}<h4>Timeline</h4>${listItems(tl, x => `<li>${esc(x)}</li>`)}${wk <= 2 ? '<p class="note">Tight but doable. Send the details today.</p>' : ''}<div class="row"><a class="btn p sm" href="#brief">Turn this into a brief</a><a class="btn s sm" href="#planner">Plan it free</a></div><p class="note">Nothing is printed or ordered until you approve the proof in writing.</p>`,
      copy: `Campaign kit\n${kit.map(x => '- ' + x).join('\n')}\n\nTimeline\n${tl.map(x => '- ' + x).join('\n')}` }; } });

/* ---------------- LUTON IN NUMBERS: bid-stat picker ---------------- */
const statPicker = () => { const s = store.get('statpick', []), all = NUM.flatMap(([g, l]) => l.map(([t, d, src]) => ({ id: slug(g + '-' + t), g, t, d, src })));
  const chosen = all.filter(x => s.includes(x.id)), txt = chosen.map(x => `${x.d} (${x.src})`).join('\n');
  return `<section class="toolsec" id="statPick"><h2>Pick stats for your bid</h2><p class="note">Tick the figures you need. We’ll put them together with their sources, ready to paste.</p>
  <div class="spk">${NUM.map(([g, l], gi2) => `<details class="spkg"${gi2 === 0 || l.some(([t]) => s.includes(slug(g + '-' + t))) ? ' open' : ''}><summary><b>${esc(g)}</b><small class="note">${l.length} figures</small></summary>${l.map(([t, d, src]) => { const id = slug(g + '-' + t); return `<label class="spkr"><input type="checkbox" data-statpick="${esc(id)}" ${s.includes(id) ? 'checked' : ''}><span><b>${esc(t)}</b> ${esc(d)} <small class="note">${esc(src)}</small></span></label>`; }).join('')}</details>`).join('')}</div>
  <div class="spkbar"><span>${chosen.length} chosen</span><div class="msg" id="statTxt" hidden>${esc(txt)}</div><button class="btn p sm" data-copy="#statTxt" ${chosen.length ? '' : 'disabled'}>${ic('copy')} Copy with sources</button>${chosen.length ? '<button class="linkbtn" data-statclear>Clear</button>' : ''}</div></section>`; };
document.addEventListener('change', e => { const c = e.target.closest('[data-statpick]'); if (!c) return; let s = store.get('statpick', []); s = c.checked ? [...new Set([...s, c.dataset.statpick])] : s.filter(x => x !== c.dataset.statpick); store.set('statpick', s); const w = document.getElementById('statPick'); if (w) { const y = scrollY; w.outerHTML = statPicker(); scrollTo(0, y); } });
document.addEventListener('click', e => { if (!e.target.closest('[data-statclear]')) return; store.set('statpick', []); const w = document.getElementById('statPick'); if (w) w.outerHTML = statPicker(); });

/* ---------------- VENUES: find a space ---------------- */
const VFOR = [['meet', 'A meeting or class'], ['event', 'An event or celebration'], ['sport', 'Sport or activity'], ['faith', 'Prayer or a faith gathering'], ['outdoor', 'Something outdoors']];
const VSIZE = [['s', 'Up to 30 people'], ['m', '30 to 100'], ['l', '100 to 300'], ['xl', 'More than 300']];
const VNEED = [['step', 'Step-free access'], ['kitchen', 'A kitchen'], ['parking', 'Parking'], ['prayer', 'A prayer room'], ['loop', 'A hearing loop'], ['outdoor', 'Outdoor space']];
regTool('ven_find', { route: 'venues', t: 'Find a space', d: 'Tell us what you need. We’ll show the venues that could suit, closest to your area first.', icon: 'home', done: 'Here are some spaces',
  qs: [q1('for', 'What’s it for?', VFOR), q1('size', 'How many people?', VSIZE), q1('area', 'Which area?', SAREA), q1('need', 'Anything you need?', VNEED, { multi: true })],
  res: a => { const listed = (L.appr?.('venue-listing') || []).map(x => ({ n: x.data.title || x.data.n, a: x.data.address || x.data.a || '', d: x.data.details || '', acc: x.data, id: x.id }));
    const dir = H.DIR.filter(o => o.cat === 'venue' || o.cat === 'centre' || (a.for === 'faith' && o.cat === 'faith')).map(o => ({ n: o.n, a: o.a || '', d: o.d || '', id: o.id, dir: 1 }));
    const pc = a.area && a.area !== 'all' ? a.area : '', l = [...listed, ...dir].map(v => ({ ...v, near: pc && new RegExp('\\b' + pc + '\\s', 'i').test(v.a) })).sort((x, z) => z.near - x.near).slice(0, 10);
    return { h: 'Spaces that could suit', html: listItems(l, v => `<li><b>${esc(v.n)}</b>${v.near ? ' <span class="tag ok">In your area</span>' : ''}<span class="note"> · ${esc(v.a)}</span>${v.dir ? ` <a href="#org-${esc(v.id)}">Details</a>` : ''}</li>`) + `<p class="note">${(a.need || []).length ? `Ask each venue about: ${(a.need || []).map(k => (VNEED.find(x => x[0] === k) || [])[1].toLowerCase()).join(', ')}. ` : ''}Size and facilities aren’t confirmed for every venue yet, so check with them before you book.</p>`,
      copy: l.map(v => `- ${v.n}, ${v.a}`).join('\n') }; } });

/* ---------------- CALENDAR: clash checker ---------------- */
const KEYDATES = [['2027-02-08', 'Ramadan expected to start (around 8 Feb 2027)'], ['2027-03-10', 'Eid al-Fitr expected (around 10 Mar 2027)'], ['2027-05-17', 'Eid al-Adha expected (around 17 May 2027)'], ['2026-12-25', 'Christmas Day'], ['2026-12-26', 'Boxing Day'], ['2027-01-01', 'New Year’s Day'], ['2027-03-26', 'Good Friday'], ['2027-03-29', 'Easter Monday'], ['2027-05-03', 'Early May bank holiday'], ['2027-05-31', 'Spring bank holiday'], ['2027-08-30', 'Summer bank holiday']];
const clashTool = () => { const s = store.get('clash', {}); return `<section class="toolsec" id="clashT"><h2>Clash checker</h2><p class="note">Pick a date to see what else is on nearby, before you fix yours.</p><form class="row" id="clashF" onsubmit="return false"><label class="f sm">Date<input class="in" type="date" name="d" value="${esc(s.d || '')}"></label><label class="f sm">Area<select class="in" data-ux-keep name="a"><option value="">Anywhere in Luton</option>${['LU1', 'LU2', 'LU3', 'LU4'].map(x => `<option ${s.a === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></form><div id="clashOut">${clashOut(s)}</div></section>`; };
const clashOut = s => { if (!s.d) return ''; const d0 = new Date(s.d), near = d => Math.abs((new Date(d) - d0) / 864e5) <= 2;
  const ev = [...(H.EV || []).map(e => ({ t: e.t, s: e.s, w: e.where || '', pc: e.pc || '' })), ...((L.appr?.('event') || []).map(x => ({ t: x.data.title, s: x.data.date, w: x.data.where || '', pc: x.data.where || '' })))].filter(e => e.s && near(e.s) && (!s.a || !e.pc || String(e.pc).toUpperCase().startsWith(s.a)));
  const kd = KEYDATES.filter(([d]) => near(d)), fri = d0.getDay() === 5;
  return `<div class="toolres">${ev.length || kd.length || fri ? `${listItems([...kd.map(([d, t]) => `<b>${esc(t)}</b><span class="note"> · ${new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>`), ...(fri ? ['<b>It’s a Friday</b><span class="note"> · avoid Jummah time (around 12:30 to 2pm) if Muslim families are coming</span>'] : []), ...ev.map(e => `<b>${esc(e.t)}</b><span class="note"> · ${new Date(e.s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${esc(e.w)}</span>`)], x => `<li>${x}</li>`)}` : '<p><b>Looks clear.</b> Nothing else listed within two days. Add your dates so others can see them.</p>'}<div class="row"><button class="btn s sm" data-calpost>Add your dates</button></div><p class="note">Islamic dates are expected dates and depend on the moon sighting.</p></div>`; };
document.addEventListener('input', e => { const f = e.target.closest('#clashF'); if (!f) return; const s = Object.fromEntries(new FormData(f)); store.set('clash', s); const o = document.getElementById('clashOut'); if (o) o.innerHTML = clashOut(s); });
document.addEventListener('change', e => { const f = e.target.closest('#clashF'); if (!f) return; const s = Object.fromEntries(new FormData(f)); store.set('clash', s); const o = document.getElementById('clashOut'); if (o) o.innerHTML = clashOut(s); });

/* ---------------- inject tools into each section ---------------- */
const SECTION_TOOLS = { funding: () => tCard('f_match'),
  policies: () => polTracker(), training: () => tCard('tr_need'), discounts: () => tCard('d_need'), staff: () => tCard('d_need'), youth: () => tCard('d_need'), volunteering: () => tCard('v_role'), help: () => tCard('h_who'), studio: () => tCard('s_plan'), numbers: () => statPicker(), venues: () => tCard('ven_find'), calendar: () => clashTool(), pastfunders: () => tCard('f_match') };
L.after.push(r => { const fn = SECTION_TOOLS[r.v]; const main = document.getElementById('main'); if (!fn || !main || main.querySelector('.landing') || main.querySelector('.secTools')) return; if (r.v === 'policies' && r.id) return;
  const w = main.querySelector(':scope > .wrap') || main; const anchor = w.querySelector('.sec-h') || w.querySelector('h1 + .lede, h1 + p') || w.querySelector('h1') || w.querySelector('.back'); if (!anchor) return;
  anchor.insertAdjacentHTML('afterend', `<div class="secTools">${fn()}</div>`); });


/* =====================================================================
   FUNDS: verified fund pages, filters, ending soon, timeline, stale list
   ===================================================================== */
const FS = () => L.FUNDS || window.FUNDS || [];
const CAUSE_L = { 'community': 'Bringing people together', 'youth-children': 'Children and young people', 'food-poverty': 'Food and poverty', 'environment': 'Environment', 'mental-health': 'Mental health', 'schools-education': 'Education', 'sport': 'Sport', 'arts-culture': 'Arts and culture', 'older-people': 'Older people', 'women-girls': 'Women and girls', 'employability-skills': 'Jobs and skills', 'homelessness-housing': 'Housing', 'disability': 'Disability', 'ethnic-minority-migrant': 'Migrants and minority communities', 'faith': 'Faith', 'muslim-islamic': 'Muslim communities', 'capital-buildings': 'Buildings and equipment', 'core-unrestricted': 'Core costs' };
const OT_L = { charity: 'Registered charity', cio: 'CIO', cic: 'CIC', unincorporated: 'Unregistered group', school: 'School', pta: 'PTA', faith: 'Faith group', 'social-enterprise': 'Social enterprise' };
const AREA_L = { 'local-luton': 'Luton only', bedfordshire: 'Bedfordshire', regional: 'East of England / region', national: 'National' };
const FT_L = { cf: 'Community foundation', trust: 'Trust or foundation', lottery: 'Lottery', public: 'Council or government', company: 'Company', faith: 'Faith-based' };
const EF_L = { quick: 'Quick to apply', medium: 'Medium effort', heavy: 'Bigger application' };
const ST_L = { open: 'Open', rolling: 'Open all year', 'opens periodically': 'Opening soon', unknown: 'Check with funder', closed: 'Closed' };
const NPub = s => !s || /^not published/i.test(String(s));
const fv = (f, k) => (f.v || {})[k];
const fmtDl = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const daysTo = d => d ? Math.ceil((new Date(d) - TODAY) / 864e5) : null;
const PROFT = { charity: 'charity', cio: 'cio', cic: 'cic', mosque: 'faith', faith: 'faith', church: 'faith', school: 'school', pta: 'pta', group: 'unincorporated', youth: 'unincorporated', centre: 'charity' };
const myFP = () => { const p = store.get('fundProf', {}); const t = p.type || PROFT[L.profile?.type] || ''; return { type: t, income: p.income || '', years: p.years || '' }; };
const INC = [['', 'Not set'], ['10', 'Under £25k'], ['50', '£25k–£100k'], ['175', '£100k–£250k'], ['600', '£250k–£1m'], ['2000', 'Over £1m']];
const YRS = [['', 'Not set'], ['0', 'Under a year'], ['1', '1–2 years'], ['3', '3+ years']];
const checks = f => { const p = myFP(), inc = +p.income || null, out = [];
  out.push(['Your organisation type can apply', p.type ? (f.ot || []).includes(p.type) : null, p.type ? OT_L[p.type] : 'Add your type below']);
  out.push(['Your area is covered', true, AREA_L[f.sc] || 'Check']);
  if (f.imin || f.imax) out.push([`Income ${f.imin ? 'over £' + f.imin.toLocaleString('en-GB') : ''}${f.imin && f.imax ? ' and ' : ''}${f.imax ? 'under £' + f.imax.toLocaleString('en-GB') : ''}`, inc ? (inc * 1000 >= (f.imin || 0) && (!f.imax || inc * 1000 <= f.imax)) : null, inc ? '' : 'Add your income below']);
  const yrsM = String(fv(f, 'req') || '').match(/(\d+)\+? years?/i); if (yrsM) out.push([`Running for at least ${yrsM[1]} year${yrsM[1] === '1' ? '' : 's'}`, p.years ? +p.years >= +yrsM[1] : null, p.years ? '' : 'Add how long below']);
  out.push(['Open to applications now', ['open', 'rolling'].includes(f.st), ST_L[f.st]]);
  if (f.ff && /no-religious|not-faith/.test(f.ff)) out.push(['Activity isn’t religious worship or promotion', null, 'Faith groups can apply for wider community work']);
  return out; };
const tick = v => v === true ? `<span class="ck ok" aria-label="Yes">${si('check')}</span>` : v === false ? `<span class="ck no" aria-label="No">${si('x')}</span>` : `<span class="ck q" aria-label="Check">?</span>`;
const stepsOf = s => NPub(s) ? [] : String(s).split(/\s*\d\)\s*/).map(x => x.trim()).filter(Boolean);
const fundPage = id => { const f = FS().find(x => x.id === id); if (!f) return null; const c = checks(f), met = c.filter(x => x[1] === true).length, dd = daysTo(f.dl), steps = stepsOf(fv(f, 'apply'));
  const fact = (ic2, k, v) => `<div class="kf"><span class="kfi">${gi(ic2)}</span><small>${k}</small><b>${esc(v)}</b></div>`;
  return `<div class="wrap fpage">${back('funding', 'Funding finder', f.n)}
  <p class="kicker">${esc(f.by)}</p><h1>${esc(f.n)}</h1>
  <div class="row"><span class="stamp ${f.st === 'closed' ? 'bad' : ['open', 'rolling'].includes(f.st) ? 'ok' : ''}">${esc(f.sl || ST_L[f.st])}</span>${dd != null && dd >= 0 && dd <= 30 ? `<span class="tag hot">${dd === 0 ? 'Closes today' : `Closes in ${dd} day${dd === 1 ? '' : 's'}`}</span>` : ''}<span class="note">Last checked ${fmtDl(f.ck || '2026-11-24')}</span></div>
  <div class="kfrow">${fact('i_coingrowth', 'Amount', NPub(fv(f, 'amount')) ? (f.at || 'Not published') : fv(f, 'amount'))}${fact('i_calstar', 'Deadline', f.dl ? fmtDl(f.dl) : (NPub(fv(f, 'deadline')) ? 'Not published' : fv(f, 'deadline')))}${fact('i_pin', 'Area', NPub(fv(f, 'area')) ? AREA_L[f.sc] : fv(f, 'area'))}${fact('i_clock', 'Grant length', fv(f, 'length') || 'Not published')}</div>
  <div class="row fbtns">${L.FUNDS ? `<button class="btn p sm" data-remind="fund:${esc(f.id)}">${si('bell')} Remind me</button>` : ''}${saveBtnF(f)}<button class="btn s sm" data-bidck="${esc(f.id)}">${si('check')} Bid checklist</button><button class="btn s sm" data-fshare="${esc(f.id)}">${si('share')} Share with team</button>${okUrl(f.url) ? `<a class="btn s sm" href="${esc(f.url)}" target="_blank" rel="noopener">Open funder page</a>` : ''}</div>
  <div class="ftabs" role="tablist">${[['elig', 'Can we apply?'], ['what', 'What they fund'], ['how', 'How to apply'], ['after', 'Afterwards']].map(([k, t], i) => `<button role="tab" class="${i ? '' : 'on'}" aria-selected="${!i}" data-ftab="${k}">${t}</button>`).join('')}</div>
  <section class="fpan" data-fpan="elig"><div class="elig"><p class="lpq1">You meet <b>${met} of ${c.length}</b> requirements we can check</p><ul class="eck">${c.map(([t, v, n]) => `<li>${tick(v)}<span>${esc(t)}${n ? `<small>${esc(n)}</small>` : ''}</span></li>`).join('')}</ul>
  <details class="fpme"><summary>Your organisation (used for these ticks)</summary><form class="row" id="fpProf" onsubmit="return false"><label class="f sm">Type<select class="in" data-ux-keep name="type"><option value="">Not set</option>${Object.entries(OT_L).map(([k, t]) => `<option value="${k}" ${myFP().type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f sm">Yearly income<select class="in" data-ux-keep name="income">${INC.map(([k, t]) => `<option value="${k}" ${myFP().income === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f sm">Running for<select class="in" data-ux-keep name="years">${YRS.map(([k, t]) => `<option value="${k}" ${myFP().years === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></form></details>
  <h3>Who can apply</h3><p>${esc(NPub(fv(f, 'who')) ? (f.ot || []).map(o => OT_L[o]).join(', ') || 'Not published' : fv(f, 'who'))}</p><h3>Minimum requirements</h3><p>${esc(fv(f, 'req') || f.cr || 'Not published')}</p></div></section>
  <section class="fpan" data-fpan="what" hidden><h3>They fund</h3><p>${esc(NPub(fv(f, 'funds')) ? f.cr || 'Not published' : fv(f, 'funds'))}</p><h3>They don’t fund</h3><p>${esc(NPub(fv(f, 'notfund')) ? (f.ex || 'Not published') : fv(f, 'notfund'))}</p>${!NPub(fv(f, 'pot')) ? `<h3>Total pot</h3><p>${esc(fv(f, 'pot'))}</p>` : ''}<div class="meta">${(f.c || []).map(k => `<span class="tag">${esc(CAUSE_L[k] || k)}</span>`).join('')}</div></section>
  <section class="fpan" data-fpan="how" hidden>${steps.length > 1 ? `<ol class="fsteps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : `<p>${esc(fv(f, 'apply') || 'Not published')}</p>`}<h3>Documents you’ll need</h3><p>${esc(fv(f, 'docs') || 'Not published')}</p><h3>Deadline and decisions</h3><p>${esc(fv(f, 'deadline') || 'Not published')}</p><h3>Contact</h3><p>${esc(fv(f, 'contact') || 'Not published')}</p></section>
  <section class="fpan" data-fpan="after" hidden><h3>What they’ll want afterwards</h3><p>${esc(fv(f, 'after') || 'Not published')}</p><p class="note">Plan this from the start: keep photos (with consent), attendance numbers and a few quotes as you go.</p></section>
  <p class="note">Checked on the funder’s own page on ${fmtDl(f.ck || '2026-11-24')}: <a href="${esc(f.src || f.url)}" target="_blank" rel="noopener">source</a>. Anything marked “Not published” isn’t stated there. Always confirm with the funder before applying.</p>${L.POWERED || ''}</div>`; };
const saveBtnF = f => L.saveBtn ? L.saveBtn('fund', f.id, f.n, 'item-fund-' + f.id) : '';
document.addEventListener('click', e => { const t = e.target.closest('[data-ftab]'); if (t) { const w = t.closest('.fpage'); w.querySelectorAll('[data-ftab]').forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); }); w.querySelectorAll('[data-fpan]').forEach(p => p.hidden = p.dataset.fpan !== t.dataset.ftab); }
  const s = e.target.closest('[data-fshare]'); if (s) { const f = FS().find(x => x.id === s.dataset.fshare); L.shareSheet({ title: f.n, text: `Could we apply for this? ${f.n} (${f.by}). ${f.dl ? 'Deadline ' + fmtDl(f.dl) + '. ' : ''}`, url: LIVE_BASE + '#item-fund-' + f.id, head: 'Share with your team' }); }
});
document.addEventListener('change', e => { const f = e.target.closest('#fpProf'); if (!f) return; store.set('fundProf', Object.fromEntries(new FormData(f))); L.render?.(); });
const _item = V.item; V.item = id => { if (/^fund-/.test(id)) { const h = fundPage(id.slice(5)); if (h) return h; } return _item(id); };

/* funding list with filters */
let FF = store.get('fundFilt', { st: '', soon: '', amt: 0, area: '', ot: '', c: '', ef: '', ft: '', sort: 'dl', view: 'list', q: '' }), FPG = matchMedia('(max-width: 700px)').matches ? 4 : 8;
const fMatch = f => { const p = myFP(); let s = 0; if (p.type && (f.ot || []).includes(p.type)) s += 3; if (f.sc === 'local-luton') s += 2; if (['open', 'rolling'].includes(f.st)) s += 2; return s; };
const fList = () => { const now0 = ISO(TODAY); let l = FS().filter(f => (!FF.st ? f.st !== 'closed' : FF.st === 'all' ? true : f.st === FF.st) && (!FF.soon || (f.dl && f.dl >= now0 && daysTo(f.dl) <= (FF.soon === 'week' ? 7 : 31))) && (!+FF.amt || (f.amax || 0) >= +FF.amt) && (!FF.area || f.sc === FF.area) && (!FF.ot || (f.ot || []).includes(FF.ot)) && (!FF.c || (f.c || []).includes(FF.c)) && (!FF.ef || f.ef === FF.ef) && (!FF.ft || f.ft === FF.ft) && (!FF.q || (f.n + ' ' + f.by).toLowerCase().includes(FF.q.toLowerCase())));
  l.sort(FF.sort === 'amt' ? (a, z) => (z.amax || 0) - (a.amax || 0) : FF.sort === 'match' ? (a, z) => fMatch(z) - fMatch(a) : (a, z) => (a.dl || '9999').localeCompare(z.dl || '9999'));
  return l; };
const fRow = f => { const dd = daysTo(f.dl); return `<a class="frow" href="#item-fund-${esc(f.id)}"><span class="frt"><b>${esc(f.n)}</b><small>${esc(f.by)}</small></span><span class="frm"><span class="tag ${['open', 'rolling'].includes(f.st) ? 'ok' : f.st === 'closed' ? 'bad' : ''}">${esc(f.sl || ST_L[f.st])}</span>${f.amax ? `<span>Up to £${f.amax.toLocaleString('en-GB')}</span>` : ''}${f.dl ? `<span${dd != null && dd <= 14 ? ' class="hot"' : ''}>${fmtDl(f.dl)}</span>` : ''}<small>Checked ${fmtDl(f.ck || '2026-11-24')}</small></span></a>`; };
const sel = (k, t, opts) => `<label class="f sm">${t}<select class="in" data-ff="${k}"><option value="">Any</option>${Object.entries(opts).map(([v, l]) => `<option value="${v}" ${FF[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const fundListUI = () => { const l = fList(), now0 = ISO(TODAY), soon = FS().filter(f => f.dl && f.dl >= now0 && daysTo(f.dl) <= 31 && f.st !== 'closed').sort((a, z) => a.dl.localeCompare(z.dl)), shown = l.slice(0, FPG), nf = ['st', 'soon', 'area', 'ot', 'c', 'ef', 'ft'].filter(k => FF[k]).length + (+FF.amt ? 1 : 0);
  return `<section class="fundx2" id="fundList">${soon.length ? `<div class="endsoon"><b>${si('clock')} Ending soon</b><div class="esrow">${soon.map(f => `<a href="#item-fund-${esc(f.id)}"><b>${esc(f.n)}</b><small>${daysTo(f.dl) === 0 ? 'Today' : daysTo(f.dl) + ' days'} · ${fmtDl(f.dl)}</small></a>`).join('')}</div></div>` : ''}
  <div class="ftool"><div class="seg2" role="tablist">${[['list', 'List'], ['time', 'Timeline']].map(([k, t]) => `<button class="${FF.view === k ? 'on' : ''}" data-fview="${k}" role="tab" aria-selected="${FF.view === k}">${t}</button>`).join('')}</div><input class="in" type="search" placeholder="Search funds" value="${esc(FF.q)}" data-ffq aria-label="Search funds"><button class="btn s sm" data-fsheet>${si('info')} Filters${nf ? ` (${nf})` : ''}</button><label class="f sm fsort">Sort<select class="in" data-ux-keep data-ff="sort"><option value="dl" ${FF.sort === 'dl' ? 'selected' : ''}>Deadline</option><option value="amt" ${FF.sort === 'amt' ? 'selected' : ''}>Amount</option><option value="match" ${FF.sort === 'match' ? 'selected' : ''}>Best match</option></select></label></div>
  <div class="fsheet" id="fSheet" hidden><div class="fsh-in"><div class="mhead"><h3>Filter funds</h3><button class="ib" data-fsheetx aria-label="Close">${ic('x')}</button></div>
  <p class="fsl">Status</p><div class="chiprow">${[['', 'Open and upcoming'], ['open', 'Open'], ['rolling', 'Open all year'], ['opens periodically', 'Opening soon'], ['all', 'Include closed']].map(([v, t]) => `<button class="chip${FF.st === v ? ' on' : ''}" data-ffc="st|${v}">${t}</button>`).join('')}</div>
  <p class="fsl">Closing soon</p><div class="chiprow">${[['', 'Any time'], ['week', 'This week'], ['month', 'This month']].map(([v, t]) => `<button class="chip${FF.soon === v ? ' on' : ''}" data-ffc="soon|${v}">${t}</button>`).join('')}</div>
  <label class="f sm">Grants of at least <b id="amtV">${+FF.amt ? '£' + (+FF.amt).toLocaleString('en-GB') : 'any amount'}</b><input type="range" min="0" max="100000" step="1000" value="${+FF.amt || 0}" data-ffr="amt"></label>
  <p class="fsl">Application effort</p><div class="chiprow">${[['', 'Any'], ...Object.entries(EF_L)].map(([v, t]) => `<button class="chip${FF.ef === v ? ' on' : ''}" data-ffc="ef|${v}">${t}</button>`).join('')}</div>
  <div class="fsgrid">${sel('area', 'Area', AREA_L)}${sel('ot', 'Who can apply', OT_L)}${sel('c', 'Theme', CAUSE_L)}${sel('ft', 'Funder type', FT_L)}</div>
  <div class="row"><button class="btn p" data-fsheetx>Show ${l.length} fund${l.length === 1 ? '' : 's'}</button><button class="linkbtn" data-ffreset>Clear filters</button></div></div></div>
  <p class="note">${l.length} fund${l.length === 1 ? '' : 's'} · every one checked on the funder’s own page</p>
  ${FF.view === 'time' ? `<div class="tl2">${Object.entries(l.filter(f => f.dl && f.dl >= now0).reduce((m, f) => { (m[f.dl.slice(0, 7)] = m[f.dl.slice(0, 7)] || []).push(f); return m; }, {})).map(([m, fs]) => `<div class="tl2m"><b>${new Date(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>${fs.map(f => `<a class="tl2i" href="#item-fund-${esc(f.id)}"><span class="tag">${new Date(f.dl).getDate()}</span><span>${esc(f.n)}</span></a>`).join('')}</div>`).join('') || '<p class="note">No dated deadlines in this selection. Many are open all year.</p>'}</div><p class="note">${l.filter(f => !f.dl).length} funds have no fixed deadline.</p>`
    : `<div class="flist">${shown.map(fRow).join('') || '<div class="empty">No funds match. Try clearing a filter.</div>'}</div>${l.length > FPG ? `<button class="btn s" data-fmore>Show more (${l.length - FPG} left)</button>` : ''}`}</section>`; };
const putList = () => { store.set('fundFilt', FF); const w = document.getElementById('fundList'); if (!w) return; const open = !document.getElementById('fSheet')?.hidden; w.outerHTML = fundListUI(); if (open) document.getElementById('fSheet').hidden = false; };
document.addEventListener('click', e => { const t = e.target;
  const c = t.closest('[data-ffc]'); if (c) { const [k, v] = c.dataset.ffc.split('|'); FF[k] = v; FPG = 8; return putList(); }
  const v = t.closest('[data-fview]'); if (v) { FF.view = v.dataset.fview; return putList(); }
  if (t.closest('[data-fmore]')) { FPG += 8; return putList(); }
  if (t.closest('[data-fsheet]')) { document.getElementById('fSheet').hidden = false; document.getElementById('fSheet').querySelector('button')?.focus(); return; }
  if (t.closest('[data-fsheetx]') || t.matches('.fsheet')) { document.getElementById('fSheet').hidden = true; return; }
  if (t.closest('[data-ffreset]')) { FF = { st: '', soon: '', amt: 0, area: '', ot: '', c: '', ef: '', ft: '', sort: FF.sort, view: FF.view, q: '' }; return putList(); } });
document.addEventListener('change', e => { const s = e.target.closest('[data-ff]'); if (s) { FF[s.dataset.ff] = s.value; FPG = 8; putList(); } const r = e.target.closest('[data-ffr]'); if (r) { FF.amt = r.value; putList(); } });
document.addEventListener('input', e => { const r = e.target.closest('[data-ffr]'); if (r) { const b = document.getElementById('amtV'); if (b) b.textContent = +r.value ? '£' + (+r.value).toLocaleString('en-GB') : 'any amount'; }
  const q = e.target.closest('[data-ffq]'); if (q) { FF.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { const p = q.selectionStart; putList(); const n = document.querySelector('[data-ffq]'); n?.focus(); try { n.setSelectionRange(p, p); } catch (er) { } }, 250); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const s = document.getElementById('fSheet'); if (s && !s.hidden) { s.hidden = true; e.stopPropagation(); } } }, true);
L.after.push(r => { if (r.v !== 'funding') return; const main = document.getElementById('main'); if (!main || main.querySelector('.landing') || main.querySelector('#fundList')) return;
  const all = [...main.querySelectorAll('.band')].find(b => /All funds/.test(b.querySelector('h2')?.textContent || '')); const at = all || main.querySelector('.secTools');
  if (all) { all.insertAdjacentHTML('beforebegin', fundListUI()); all.remove(); } else at?.insertAdjacentHTML('afterend', fundListUI()); });

/* stale funds (owner) */
V.stalefunds = () => { if (!L.isOwner) return `<div class="wrap"><div class="empty">This list is for the hub owner.</div></div>`; const l = FS().map(f => ({ f, age: Math.floor((TODAY - new Date(f.ck || '2000-01-01')) / 864e5) })).sort((a, z) => z.age - a.age), stale = l.filter(x => x.age > 30);
  return `<div class="wrap">${back('admin', ADMIN_LABEL || 'SMR Studio', 'Stale funds')}<h1>Stale funds</h1><p class="lede">Funds not checked on the funder’s own page in the last 30 days.</p><p class="note">${stale.length} stale of ${l.length}. Most recent check: ${fmtDl(l[l.length - 1]?.f.ck)}.</p>
  <div class="flist">${(stale.length ? stale : l.slice(0, 10)).map(({ f, age }) => `<a class="frow" href="#item-fund-${esc(f.id)}"><span class="frt"><b>${esc(f.n)}</b><small>${esc(f.by)}</small></span><span class="frm"><span class="tag ${age > 30 ? 'bad' : 'ok'}">${age > 30 ? age + ' days old' : 'Fresh'}</span><small>Checked ${fmtDl(f.ck)}</small></span></a>`).join('')}</div>${stale.length ? '' : '<p class="note">Nothing is stale. Showing the ten oldest checks.</p>'}</div>`; };
L.after.push(r => { if (r.v !== 'admin' || !L.isOwner) return; const m = document.getElementById('main'); if (!m || m.querySelector('[data-stalecard]')) return; const n = FS().filter(f => Math.floor((TODAY - new Date(f.ck || '2000-01-01')) / 864e5) > 30).length;
  (m.querySelector('.wrap h1') || m.firstElementChild)?.insertAdjacentHTML('afterend', `<a class="frow" data-stalecard href="#stalefunds"><span class="frt"><b>Stale funds</b><small>Funds not checked in 30 days</small></span><span class="frm"><span class="tag ${n ? 'bad' : 'ok'}">${n} stale</span></span></a>`); });


/* =====================================================================
   VOLUNTEER CENTRE: coming soon. Hours log, confirmations, hour-based
   certificates and the Top volunteer host badge are switched off for now.
   ===================================================================== */
(() => { const drop = ['hours', 'volunteer', 'myvols'];
  SECTIONS.forEach(g => { g[2] = g[2].filter(x => !drop.includes(x[0])); });
  for (let i = ALL.length - 1; i >= 0; i--) if (drop.includes(ALL[i][0])) ALL.splice(i, 1);
  drop.forEach(k => delete META[k]); })();
TOOL.cs_volc = ['hex', 'g', 'y', 'i_handheart'];
SOON_TILES.unshift(['cs_volc', 'Volunteer Centre']);
const soonPage = t => `<div class="wrap">${back('volunteering', 'Volunteering Opportunities', t)}<div class="empty"><h2>${t}: coming soon</h2><p>Volunteer accounts, hours and certificates are on their way. For now, organisations can post and browse volunteering opportunities.</p><a class="btn p" href="#volunteering">See volunteering opportunities</a></div></div>`;
V.hours = () => soonPage('Volunteer Centre'); V.myvols = () => soonPage('Volunteer Centre'); V.volunteer = () => soonPage('Volunteer Centre');
if (XQ['template-design']) XQ['template-design'][2] = XQ['template-design'][2].filter(f => f[0] !== 'auto');
L.after.push(r => { const m = document.getElementById('main'); if (!m) return; m.querySelectorAll('a[href^="#hours"], a[href="#myvols"], a[href^="#volunteer-"], a[href="#volunteer"]').forEach(a => { const c = a.closest('.qcat, .app, li'); (c || a).remove(); }); m.querySelectorAll('.bdg.top').forEach(b => b.remove()); });


/* =====================================================================
   VENUES, EQUIPMENT & SERVICES: real hire listings only (checked 24 Nov 2026)
   ===================================================================== */
const NP2 = 'Not published';
const VEN = [
  { id: 'chaul-end-cc', k: 'venue', n: 'Chaul End Community Centre', by: 'Luton Borough Council', a: '515 Dunstable Road, Luton LU4 8QN', area: 'LU4', rooms: [['Main halls (1–3 together)', 180, 'theatre 220'], ['Hall 1', 80, 'theatre 120'], ['Hall 2', 30, 'theatre 50'], ['Hall 3', 30, 'theatre 50'], ['Friends lounge', 20, ''], ['Cafeteria', 30, '']], max: 220, fac: ['kitchen', 'commercial kitchen', 'showers', 'outdoor games area'], acc: ['step-free', 'toilet'], park: 'Car park with 5 disabled spaces', hours: 'Mon–Fri 8.30am–9pm, Sat 9am–12pm, Sun 9am–1pm', price: 'From £17 an hour (Halls 2–3, weekdays before 6pm). Main halls £26.50 off-peak, £37.15 peak. Social or faith functions from £37.15. Prices from 1 Apr 2026; add 10% if you need the council’s public liability cover', rate: 'Standard (community) and social or faith rates published', tel: '01582 548276', mail: 'chaulend@luton.gov.uk', src: 'https://www.luton.gov.uk/community-environment/find-community-centre/chaul-end-community-centre', for: ['meet', 'event', 'faith', 'class'] },
  { id: 'farley-cc', k: 'venue', n: 'Farley Community Centre', by: 'Luton Borough Council', a: 'Delphine Close, Luton LU1 5QX', area: 'LU1', rooms: [['Main Hall', 80, 'theatre 90'], ['Small Hall', 50, 'standing 60'], ['Small offices (2)', 2, '']], max: 90, fac: ['kitchen'], acc: ['step-free', 'toilet'], park: 'Car park with 2 disabled spaces', hours: 'Mon–Fri 8.30am–8.30pm, Sat 9.30am–5pm, Sun 10am–1pm', price: 'From £17 an hour (Small Hall, weekdays before 6pm). Main Hall £19.10 off-peak, £29.20 peak. Prices from 1 Apr 2026', rate: 'Standard (community) and social or faith rates published', tel: '01582 548775', mail: 'farley@luton.gov.uk', src: 'https://www.luton.gov.uk/community-environment/find-community-centre/farley-community-centre', for: ['meet', 'event', 'faith', 'class'] },
  { id: 'hockwell-ring-cc', k: 'venue', n: 'Hockwell Ring Community Centre', by: 'Luton Borough Council', a: 'Mayne Avenue, Luton LU4 9LB', area: 'LU4', rooms: [['Community Hall', 100, 'standing 120'], ['Half hall', 0, ''], ['Meeting rooms 1–3', 0, ''], ['Cafeteria', 30, 'standing 35']], max: 120, fac: ['kitchen'], acc: ['step-free', 'toilet'], park: 'Car park with 1 disabled space', hours: 'Mon–Tue 9am–8pm, Wed–Thu 9am–3pm, Fri 9am–5pm, Sun 10am–4.30pm', price: 'From £17 an hour (meeting rooms, weekdays before 6pm). Hall £19.10 off-peak, £29.20 peak. Prices from 1 Apr 2026', rate: 'Standard (community) and social or faith rates published', tel: '01582 548392', mail: 'hockwellring@luton.gov.uk', src: 'https://www.luton.gov.uk/community-environment/find-community-centre/hockwell-ring-community-centre', for: ['meet', 'event', 'faith', 'class'] },
  { id: 'hightown-csac', k: 'venue', n: 'Hightown Community Sports and Arts Centre', by: 'Active Luton', a: 'High Town, Luton', area: 'LU2', rooms: [['Sports Hall', 280, 'theatre 280'], ['Theatre', 180, 'theatre 180'], ['Meeting Room 1', 20, ''], ['Meeting Room 2', 10, ''], ['Meeting Room 3', 20, '']], max: 280, fac: ['catering', 'stage'], acc: ['step-free', 'lift', 'toilet'], park: NP2, hours: NP2, price: NP2, rate: NP2, tel: '', mail: 'hightownbookings@activeluton.co.uk', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support-businesses/conference-venue-hire-facilities/hire-active-luton', for: ['meet', 'event', 'sport', 'class'] },
  { id: 'inspire-lsv', k: 'venue', n: 'Inspire: Luton Sports Village', by: 'Active Luton', a: 'Luton', area: 'LU2', rooms: [['Main Hall', 500, 'banquet 200'], ['Function Room', 50, ''], ['Meeting Room', 20, ''], ['Therapy Room', 8, '']], max: 500, fac: ['catering'], acc: ['step-free', 'lift', 'toilet'], park: NP2, hours: NP2, price: NP2, rate: NP2, tel: '', mail: 'hireinspire@activeluton.co.uk', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support-businesses/conference-venue-hire-facilities/hire-active-luton', for: ['meet', 'event', 'sport'] },
  { id: 'stockwood-golf', k: 'venue', n: 'Stockwood Park Golf Centre: Main Bar', by: 'Active Luton', a: 'Stockwood Park, Luton', area: 'LU1', rooms: [['Main Bar', 100, 'banquet 100']], max: 100, fac: ['catering'], acc: ['step-free', 'lift', 'toilet'], park: NP2, hours: NP2, price: NP2, rate: NP2, tel: '', mail: 'proshop@activeluton.co.uk', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support-businesses/conference-venue-hire-facilities/hire-active-luton', for: ['meet', 'event'] },
  { id: 'central-library', k: 'venue', n: 'Luton Central Library meeting rooms', by: 'Active Luton / Luton Libraries', a: 'Luton town centre', area: 'LU1', rooms: [['Five meeting rooms (can open up)', 90, 'up to 90 together']], max: 90, fac: ['catering'], acc: ['step-free', 'lift', 'toilet'], park: 'Town centre car parks', hours: NP2, price: NP2, rate: NP2, tel: '', mail: 'bookings@lutonlibraries.co.uk', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support-businesses/conference-venue-hire-facilities/hire-active-luton', for: ['meet', 'class'] },
  { id: 'hat-factory', k: 'venue', n: 'The Hat Factory Arts Centre', by: 'The Culture Trust Luton', a: 'Luton town centre (under a mile from Luton station)', area: 'LU1', rooms: [['Studio theatre and gallery', 105, ''], ['Flat-floor music venue', 0, ''], ['Meeting rooms', 0, '']], max: 105, fac: ['stage'], acc: ['step-free', 'lift', 'toilet'], park: 'No on-site parking; car parks nearby', hours: NP2, price: NP2, rate: NP2, tel: '', mail: 'venues@culturetrust.com', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support/conference-venue-hire-facilities/hire-hat-factory-arts-centre', for: ['meet', 'event', 'class'], tr: 'Under a mile from Luton Central station' },
  { id: 'stockwood-dc', k: 'venue', n: 'Stockwood Discovery Centre', by: 'The Culture Trust Luton', a: 'Stockwood Park, Luton', area: 'LU1', rooms: [['Learning Centre', 100, 'theatre 100'], ['Wenlock', 50, 'theatre 50'], ['Crawley', 50, 'theatre 50'], ['Education Room', 50, 'theatre 50']], max: 100, fac: ['projector', 'catering', 'outdoor'], acc: ['step-free', 'lift', 'toilet'], park: '150 free spaces', hours: NP2, price: NP2, rate: NP2, tel: '', mail: '', web: 'https://www.culturetrust.com/venues/stockwood-discovery-centre', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support/conference-venue-hire-facilities/hire-stockwood-discovery-centre-wardown-park-museum', for: ['meet', 'event', 'class', 'outdoor'] },
  { id: 'wardown', k: 'venue', n: 'Wardown House, Museum and Gallery', by: 'The Culture Trust Luton', a: 'Wardown Park, Luton', area: 'LU2', rooms: [['Conference rooms', 50, '']], max: 50, fac: ['projector', 'catering', 'outdoor'], acc: ['step-free', 'lift', 'toilet'], park: NP2, hours: NP2, price: NP2, rate: NP2, tel: '', mail: '', web: 'https://www.culturetrust.com/venues/wardown-house-museum-gallery', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support/conference-venue-hire-facilities/hire-stockwood-discovery-centre-wardown-park-museum', for: ['meet', 'event'] },
  { id: 'hart-house', k: 'venue', n: 'Hart House Business Centre', by: 'Hart House', a: 'Kimpton Road, Luton', area: 'LU2', rooms: [['Board room', 20, ''], ['Amsterdam', 14, ''], ['Geneva (accessible)', 8, ''], ['Venice', 8, '']], max: 20, fac: ['wifi', 'projector'], acc: ['toilet'], accNote: 'Only the Geneva room is step-free; no lift', park: 'Free visitor parking', hours: 'Mon–Thu 9am–4.30pm, Fri to 4pm', price: 'Geneva or Venice £55 half day, £90 full day; Amsterdam £75 / £130; Board room £250 / £400', rate: NP2, tel: '', mail: 'bookings@hart-house.biz', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support-businesses/conference-venue-hire-facilities/hire-hart-house-business-centre', for: ['meet'], tr: 'Near Luton Airport Parkway station' },
  { id: 'basepoint', k: 'venue', n: 'Basepoint Luton', by: 'Basepoint', a: 'Butterfield Technology Park, Luton', area: 'LU2', rooms: [['MR4', 40, 'boardroom'], ['MR5', 25, ''], ['MR3', 16, ''], ['MR2', 6, ''], ['MR1', 4, '']], max: 40, fac: ['wifi', 'projector'], acc: ['step-free', 'lift', 'toilet'], park: '211 free spaces', hours: NP2, price: 'From £15 an hour', rate: NP2, tel: '', mail: 'Luton@basepoint.co.uk', src: 'https://www.luton.gov.uk/business-licences-permits/finance-support/conference-venue-hire-facilities/hire-basepoint-luton', for: ['meet', 'class'] },
  { id: 'hat-gardens', k: 'venue', n: 'Hat Gardens (outdoor)', by: 'Luton Borough Council', a: 'Town centre, Luton', area: 'LU1', rooms: [['Riverside amphitheatre', 0, '']], max: 0, fac: ['outdoor'], acc: [], park: 'Town centre car parks', hours: NP2, price: NP2, rate: NP2, tel: '', mail: '', web: 'https://www.luton.gov.uk/leisure-parks-culture/tourism-venue-hire/find-outdoor-venue-hire/hat-gardens', src: 'https://www.luton.gov.uk/leisure-parks-culture/tourism-venue-hire/find-outdoor-venue-hire', for: ['event', 'outdoor'] },
  { id: 'st-georges-sq', k: 'venue', n: 'St George’s Square (outdoor)', by: 'Luton Borough Council', a: 'Town centre, Luton', area: 'LU1', rooms: [['Open square', 0, '']], max: 0, fac: ['outdoor'], acc: ['step-free'], park: 'Town centre car parks', hours: NP2, price: NP2, rate: NP2, tel: '', mail: '', web: 'https://www.luton.gov.uk/leisure-parks-culture/tourism-venue-hire/find-outdoor-venue-hire/st-georges-square', src: 'https://www.luton.gov.uk/leisure-parks-culture/tourism-venue-hire/find-outdoor-venue-hire', for: ['event', 'outdoor'] },
  { id: 'allens-hire', k: 'equip', n: 'Allens Hire (Luton depot)', by: 'Allens Hire', a: '3–7 Frederick Street, Luton LU2 7QW', area: 'LU2', items: 'Tables (banqueting and trestle), chairs, catering and kitchen equipment, linen, glassware, cutlery, crockery', price: NP2, tel: '01582 749966', mail: '', web: 'https://www.allenshire.co.uk/locations/bedfordshire/luton/', src: 'https://www.allenshire.co.uk/locations/bedfordshire/luton/', how: 'Order online (enter a delivery address) or call the Luton depot' },
  { id: 'lbc-minibus', k: 'service', n: 'Council minibus hire and driver permits', by: 'Luton Borough Council, Passenger Transport Unit', a: 'Central Depot, Kingsway, Luton LU4 8AU', area: 'LU4', items: 'Driver permit test (about an hour) needed to drive or hire a council minibus; advice on Volunteer Driver permits', price: 'Permit test £50 (valid 5 years)', tel: '01582 547219', mail: 'ptu@luton.gov.uk', web: 'https://www.luton.gov.uk/parking-streets-transport/travel-transport/buses-minibuses/permit-drive-council-minibus', src: 'https://www.luton.gov.uk/parking-streets-transport/travel-transport/buses-minibuses/permit-drive-council-minibus', how: 'Call or email the Passenger Transport Unit to book a test; bring your driving licence' },
  { id: 'cvs-beds', k: 'service', n: 'Community Voluntary Service (CVS) Bedfordshire', by: 'CVS Bedfordshire', a: 'Bedfordshire and Luton', area: 'all', items: 'Free support for voluntary and community groups: funding advice, constitutions and policies, charity registration, volunteer recruitment, training updates, template documents', price: 'Free for voluntary and community groups', tel: '', mail: '', web: 'https://biggleswadetowncouncil.gov.uk/cvs-bedfordshire', src: 'https://biggleswadetowncouncil.gov.uk/cvs-bedfordshire', how: 'Contact CVS Bedfordshire' },
];
const FICON = { kitchen: ['i_plate', 'Kitchen'], 'commercial kitchen': ['i_plate', 'Commercial kitchen'], catering: ['i_plate', 'Catering'], projector: ['i_dashboard', 'Projector'], wifi: ['i_link', 'Wi-Fi'], stage: ['i_megaphone', 'Stage'], outdoor: ['i_seed', 'Outdoor'], showers: ['i_cycle', 'Showers'], 'outdoor games area': ['i_ball', 'Games area'], 'step-free': ['i_shieldcheck', 'Step-free'], lift: ['i_layers', 'Lift'], toilet: ['i_hearthands', 'Accessible toilet'] };
const VFOR2 = [['meet', 'Meeting or training'], ['event', 'Event or celebration'], ['class', 'Class or regular group'], ['sport', 'Sport or activity'], ['faith', 'Faith gathering'], ['outdoor', 'Outdoor event']];
const VSZ = [[30, 'Up to 30'], [100, '30 to 100'], [300, '100 to 300'], [1000, 'More than 300']];
const VND = [['kitchen', 'Kitchen'], ['step-free', 'Step-free'], ['parking', 'Parking'], ['projector', 'Projector'], ['outdoor', 'Outdoor space']];
let VF = store.get('venF', { tab: 'venue', for: '', size: 0, need: [], area: '' }), VPG = matchMedia('(max-width: 700px)').matches ? 4 : 6;
const vMatch = v => { if (v.k !== 'venue') return true; const sz = +VF.size; if (VF.for && !(v.for || []).includes(VF.for)) return false; if (sz && v.max && v.max < (sz === 30 ? 10 : sz === 100 ? 30 : sz === 300 ? 100 : 300)) return false; if (sz && sz <= 30 && v.max > 300) return false;
  for (const n of VF.need || []) { if (n === 'parking' ? !(v.park && !/^not published|no on-site/i.test(v.park)) : !((v.fac || []).includes(n) || (v.acc || []).includes(n) || (n === 'kitchen' && (v.fac || []).some(f => /kitchen|catering/.test(f))))) return false; } return true; };
const vCard = v => { const ic2 = [...(v.fac || []), ...(v.acc || [])].filter(f => FICON[f]).map(f => `<span class="vic" title="${FICON[f][1]}">${gi(FICON[f][0], 'ti xs')}<small>${FICON[f][1]}</small></span>`).join('');
  return `<article class="vcard"><div class="vch"><div><b>${esc(v.n)}</b><small>${esc(v.by)} · ${esc(v.a)}</small></div>${v.max ? `<span class="vcap">${gi('i_people', 'ti xs')} Up to ${v.max}</span>` : ''}</div>
  ${v.k === 'venue' ? `<div class="vics">${ic2}</div><details class="vmore"><summary>Rooms, prices and access</summary><ul class="vrooms">${(v.rooms || []).map(([n, c, x]) => `<li><b>${esc(n)}</b>${c ? ` · ${c} seated` : ''}${x ? ` · ${esc(x)}` : ''}</li>`).join('')}</ul><dl class="dl sm2"><dt>Price</dt><dd>${esc(v.price)}${v.price !== NP2 ? ' <small class="note">(checked 24 Nov 2026)</small>' : ''}</dd><dt>Community rate</dt><dd>${esc(v.rate)}</dd><dt>Parking</dt><dd>${esc(v.park)}</dd>${v.tr ? `<dt>Transport</dt><dd>${esc(v.tr)}</dd>` : ''}${v.hire ? `<dt>Room hire</dt><dd>${esc(v.hire)}</dd>` : ''}<dt>Hours</dt><dd>${esc(v.hours)}</dd>${v.accNote ? `<dt>Access</dt><dd>${esc(v.accNote)}</dd>` : ''}</dl></details>` : `<p class="vitems">${esc(v.items)}</p><dl class="dl sm2"><dt>Price</dt><dd>${esc(v.price)}</dd><dt>How</dt><dd>${esc(v.how)}</dd></dl>`}
  <div class="row vact">${v.mail ? `<a class="btn p sm" href="mailto:${esc(v.mail)}?subject=${encodeURIComponent('Hire enquiry from a Luton organisation')}">${ic('mail') || ''} Email</a>` : ''}${v.tel ? `<a class="btn s sm" href="tel:${esc(v.tel.replace(/\s/g, ''))}">Call ${esc(v.tel)}</a>` : ''}${v.web ? `<a class="btn s sm" href="${esc(v.web)}" target="_blank" rel="noopener">Website</a>` : ''}<a class="linkbtn" href="${esc(v.src)}" target="_blank" rel="noopener">Source</a><small class="note vck">Last checked 24 Nov 2026</small></div></article>`; };
const vTile = (k, v, t) => `<button class="chip${(k === 'need' ? (VF.need || []).includes(v) : String(VF[k]) === String(v)) ? ' on' : ''}" data-vf="${k}|${v}" aria-pressed="${(k === 'need' ? (VF.need || []).includes(v) : String(VF[k]) === String(v))}">${esc(t)}</button>`;
const vFindBody = () => { const tile = vTile; return `<p class="fsl">What’s it for?</p><div class="chiprow">${tile('for', '', 'Anything')}${VFOR2.map(([v, t]) => tile('for', v, t)).join('')}</div><p class="fsl">How many people?</p><div class="chiprow">${tile('size', 0, 'Any size')}${VSZ.map(([v, t]) => tile('size', v, t)).join('')}</div><p class="fsl">You need</p><div class="chiprow">${VND.map(([v, t]) => tile('need', v, t)).join('')}</div>`; };
const vActive = () => (VF.for ? 1 : 0) + (+VF.size ? 1 : 0) + (VF.need || []).length;
V.venues = tab => { if (tab && ['venue', 'equip', 'service'].includes(tab)) VF.tab = tab; const l = VEN.filter(v => v.k === VF.tab && vMatch(v)), shown = l.slice(0, VPG);
  const tile = vTile;
  return `<div class="wrap">${back('find', 'Community support', 'Venues, Equipment & Services')}<h1>Venues, Equipment & Services</h1><p class="lede">Places and kit you can actually hire in Luton, checked on their own pages.</p>
  <div class="seg3 sticky-tabs" role="tablist">${[['venue', 'Venue hire'], ['equip', 'Equipment hire'], ['service', 'Services']].map(([k, t]) => `<a role="tab" aria-selected="${VF.tab === k}" class="${VF.tab === k ? 'on' : ''}" href="#venues-${k}">${t}</a>`).join('')}</div>
  ${VF.tab === 'venue' ? `<section class="toolsec vfind dsk"><h2>Find a space</h2>${vFindBody()}</section><div class="vfbar mob"><button class="btn p" data-vsheet>${si('search')} Find a space${vActive() ? ` · ${vActive()} chosen` : ''}</button>${vActive() ? '<button class="linkbtn" data-vreset>Clear</button>' : ''}</div>` : ''}
  <p class="note">${l.length} ${VF.tab === 'venue' ? 'venue' : VF.tab === 'equip' ? 'equipment hire service' : 'service'}${l.length === 1 ? '' : 's'}${VF.tab === 'venue' ? ' match' : ''} · details as published, checked 24 Nov 2026 · “Not published” means the venue doesn’t say</p>
  <div class="vlist">${shown.map(vCard).join('') || `<div class="empty">No venue matches all of that. Try removing a need.</div>`}</div>${l.length > VPG ? `<button class="btn s" data-vmore>Show more (${l.length - VPG} left)</button>` : ''}
  <div class="addbar">${tic('add', 'ti')}<b>Do you hire out a hall, kit or a service?</b><div class="row"><button class="btn sm p" data-xq="venue-listing">List a venue</button><button class="btn sm s" data-xq="supplier-listing">List equipment or a service</button></div></div>${L.POWERED || ''}</div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-vf]'); if (b) { const [k, v] = b.dataset.vf.split('|'); if (k === 'need') { const s = new Set(VF.need || []); s.has(v) ? s.delete(v) : s.add(v); VF.need = [...s]; } else VF[k] = v; VPG = 6; store.set('venF', VF); const y = scrollY; L.render(); scrollTo(0, y); }
  if (e.target.closest('[data-vmore]')) { VPG += 6; const y = scrollY; L.render(); scrollTo(0, y); } });
delete SECTION_TOOLS.venues;

/* ---------------- Community Support Services: Extra support for carers ---------------- */
const CARERS = [
  { n: 'Carers Card UK', what: 'A carer ID card and app with discounts from brands in 21 categories, emergency contacts and a wellbeing hub.', who: 'Anyone aged 16+ who looks after someone (under-16s through an adult). No documents needed; eligibility checked by questions.', how: 'Buy online: £8 for 2 years.', u: 'https://www.carerscarduk.co.uk/' },
  { n: 'CEA Card (cinema)', what: 'A free cinema ticket for the person who goes with a disabled cardholder to help them.', who: 'The disabled person applies (age 5+) if they get DLA, Attendance Allowance, PIP, Armed Forces Independence Payment, or are registered sight impaired.', how: 'Apply online with proof and a photo: £6.50 a year.', u: 'https://www.ceacard.co.uk/apply' },
  { n: 'Luton Council Tax carer discount', what: 'A carer living in the home may be disregarded for Council Tax, so the household may pay less.', who: 'Carers giving 35+ hours a week to someone they live with who gets a qualifying disability benefit (not a spouse or your own child under 18), and some paid carers.', how: 'Apply online with Luton Council. Keep paying until you hear back.', u: 'https://www.luton.gov.uk/council-tax/council-tax-discounts-exemptions/carers-council-tax-discount-exemptions' },
  { n: 'Luton Carers Assessment', what: 'A chat with Luton Council about your situation and what help could make caring easier.', who: 'Anyone who looks after an adult and would benefit from support.', how: 'Request it online through the council’s self-assessment portal.', u: 'https://www.luton.gov.uk/health-social-care/adult-social-care/support-carers' },
];
const carersBox = () => `<section class="toolsec xsup" id="extraSupport"><h2>Extra support: carers</h2><p class="note">Checked on official pages, 24 Nov 2026. We didn’t find a Luton-only or Bedfordshire carers discount card.</p><div class="hscroll">${CARERS.map(c => `<article class="hcard"><b>${esc(c.n)}</b><p>${esc(c.what)}</p><p class="note"><b>Who:</b> ${esc(c.who)}</p><p class="note"><b>How:</b> ${esc(c.how)}</p><div class="row"><a class="btn s sm" href="${esc(c.u)}" target="_blank" rel="noopener">Official page</a><button class="btn s sm" data-sharem="${esc(c.n + '\n' + c.what + '\nWho: ' + c.who + '\nHow: ' + c.how + '\n' + c.u)}">${si('share')} Share</button></div></article>`).join('')}</div></section>`;
L.after.push(r => { if (r.v !== 'help') return; const m = document.getElementById('main'); if (!m || m.querySelector('.landing') || m.querySelector('#extraSupport')) return; const t = m.querySelector('.secTools'); (t || m.querySelector('.sec-h'))?.insertAdjacentHTML('afterend', carersBox()); });


/* =====================================================================
   MOBILE: less scrolling. Show more after 8, collapsible footer, carousels.
   ===================================================================== */
const MOB = () => matchMedia('(max-width: 700px)').matches;
L.after.push(r => { const m = document.getElementById('main'); if (!m || !MOB()) return;
  if (r.v === 'funding') m.querySelectorAll('.soonbar').forEach(s => s.remove());
  const groups = []; m.querySelectorAll('.band, .wrap').forEach(p => { let run = []; [...p.children].forEach(c => { if (c.classList.contains('dlbox')) run.push(c); else { if (run.length >= 3) groups.push(run); run = []; } }); if (run.length >= 3) groups.push(run); });
  groups.forEach(run => { if (run[0].parentElement.classList.contains('hscroll')) return; const w = document.createElement('div'); w.className = 'hscroll'; run[0].before(w); run.forEach(c => w.append(c)); });
  m.querySelectorAll('.grid:not(.tight), .board:not(.notes)').forEach(g => { if (g.dataset.more || g.closest('.toolres,.fpage,.secTools')) return; const kids = [...g.children]; if (kids.length <= 8) return; g.dataset.more = '1'; kids.slice(8).forEach(k => k.classList.add('mhid'));
    g.insertAdjacentHTML('afterend', `<button class="btn s showmore" data-showmore>Show more (${kids.length - 8})</button><button class="btn s seeall" data-seeall>See all ${kids.length} as a list</button>`); }); });
/* phones show these grids as swipe rows: every item stays in the row (.mhid only hides on wider screens); "See all as a list" stacks them */
document.addEventListener('click', e => { const sa = e.target.closest('[data-seeall]'); if (sa) { const g = sa.previousElementSibling?.previousElementSibling; if (g) { const on = g.classList.toggle('vlist'); sa.textContent = on ? 'Show as a swipe row' : `See all ${g.children.length} as a list`; } return; } const b = e.target.closest('[data-showmore]'); if (b) { const g = b.previousElementSibling, hid = [...g.children].filter(k => k.classList.contains('mhid')); hid.slice(0, 8).forEach(k => k.classList.remove('mhid')); const left = hid.length - 8; if (left > 0) b.textContent = `Show more (${left})`; else { b.nextElementSibling?.matches('[data-seeall]') && b.nextElementSibling.remove(); b.remove(); } }
  const h = e.target.closest('footer .cols > div:not(.fintro) > h4 > .fgh'); if (h && MOB()) { const g = h.closest('div'), on = g.classList.toggle('open'); h.setAttribute('aria-expanded', on); } });
/* footer groups: a real toggle button on phones, a plain heading on wider screens (29 Nov) */
const footGroups = () => { const mob = MOB(); $$('footer .cols > div:not(.fintro)').forEach((g, i) => { const h = g.querySelector(':scope > h4'), ul = g.querySelector(':scope > ul'); if (!h || !ul) return;
  if (!h.dataset.t) { h.dataset.t = h.textContent.trim() === 'Contact' ? 'Contact, privacy and terms' : h.textContent.trim(); ul.id = ul.id || 'fg' + i; }
  const want = mob ? 'btn' : 'txt'; if (h.dataset.m === want) return; h.dataset.m = want;
  h.innerHTML = mob ? `<button type="button" class="fgh" aria-expanded="${g.classList.contains('open')}" aria-controls="${ul.id}">${esc(h.dataset.t)}</button>` : esc(h.dataset.t); }); };
L.after.push(footGroups); matchMedia('(max-width: 700px)').addEventListener?.('change', footGroups);

/* =====================================================================
   APP SHELL v2: native-feeling phone app, sidebar on desktop.
   Tab bar (5), collapsing large titles, search sheet, bottom sheets with
   swipe-to-dismiss, personal Home dashboard, try-a-tool, delight.
   ===================================================================== */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = () => { try { if (!reduced()) navigator.vibrate?.(8); } catch (e) { } };
/* recent places for "Continue where you left off" */
L.after.push(r => { if (['home', 'landing', 'account', 'admin'].includes(r.v)) return; setTimeout(() => { const t = document.querySelector('#main h1')?.textContent?.trim(); if (!t) return; const l = store.get('recentNav', []).filter(x => x.h !== r.h); l.unshift({ h: r.h, t, at: now() }); store.set('recentNav', l.slice(0, 8)); }, 80); });

/* ---------- personal Home dashboard ---------- */
const FOR_YOU = {
  faith: [['prayer', 'Prayer & Jummah times', 'Keep your times up to date for your community'], ['item-fund-home-office-mosque-security', 'Free security for mosques', 'Home Office scheme: CCTV, alarms and fencing'], ['item-fund-places-of-worship-renewal-fund', 'Places of Worship Renewal Fund', 'Repairs for listed places of worship'], ['seasonal', 'Ramadan and Eid packs', 'Plan your season’s posts and posters early'], ['policies', 'Safeguarding policy', 'Check which policies you need']],
  school: [['item-fund-ernest-cook-outdoor-essentials', 'Outdoor Essentials grant', '£500 to £1,000 for outdoor learning'], ['item-fund-woodland-trust-free-trees', 'Free trees for schools', 'Packs of up to 420 saplings'], ['staff', 'Discounts for school staff', 'Offers your team can claim'], ['training', 'Training for your team', 'Free and low-cost courses'], ['numbers', 'Luton in numbers', 'Figures for bids and reports']],
  charity: [['funding', 'Funds that fit you', 'Answer a few questions to rank them'], ['sponsor', 'Win local sponsors', 'Planner, pitch builder and templates'], ['pastfunders', 'Funders active in Luton', 'Who already backs groups like yours'], ['policies', 'Policies you need', 'A checklist with templates'], ['volunteering', 'Volunteering opportunities', 'Post a role or find help']],
};
const kindOf = () => { const t = myFP().type || L.profile?.type || ''; return /faith|mosque|church/.test(t) ? 'faith' : /school|pta/.test(t) ? 'school' : 'charity'; };
const QUICK = [['funding', 'Find funding'], ['help', 'Who can help'], ['volunteering', 'Post a role'], ['venues', 'Find a space'], ['policies', 'Policies'], ['studio', 'Plan a campaign'], ['numbers', 'Bid stats'], ['staff', 'Discounts']];
const TRY = [['h_who', 'help', 'Who can help with…?', 'Find services for someone you support'], ['f_match', 'funding', 'Funder match', 'Funders who back groups like yours'], ['sp_plan', 'sponsor', 'Sponsorship planner', 'Packages, businesses and an email'], ['v_role', 'volunteering', 'Build a volunteer role', 'A clear role description in 2 minutes'], ['tr_need', 'training', 'Training for your team', 'Courses that fit, free first'], ['s_plan', 'studio', 'Campaign planner', 'A kit list and timeline']];
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const dash = () => { const p = L.profile || {}, first = String(p.name || '').split(' ')[0], rec = store.get('recentNav', []).slice(0, 4), now0 = ISO(TODAY);
  const done = Object.keys(TL).filter(k => tAns(k)), soon = FS().filter(f => f.dl && f.dl >= now0 && daysTo(f.dl) <= 31 && f.st !== 'closed').sort((a, z) => a.dl.localeCompare(z.dl)).slice(0, 6), fy = FOR_YOU[kindOf()];
  const setup = (() => { try { return L.setupPct?.() } catch (e) { return null; } })();
  return `<div class="wrap dash">
  <header class="dhead"><p class="kicker">${greet()}${first ? ', ' + esc(first) : ''}</p><h1 class="ltitle">${esc(p.org || 'Your hub')}</h1><button class="srchbar" data-opensearch>${ic('search')}<span>Search funding, services, tools…</span></button></header>
  ${rec.length || done.length ? `<section class="dsec"><div class="dsh"><h2>Continue where you left off</h2></div><div class="hscr">${rec.map(x => `<a class="ccard" href="#${esc(x.h)}">${tic(x.h.split('-')[0], 'ti sm')}<b>${esc(x.t)}</b><small>${ago(x.at)}</small></a>`).join('')}${done.slice(0, 3).map(k => `<a class="ccard" href="#${esc(TL[k].route)}">${si('check')}<b>${esc(TL[k].t)}</b><small>Your saved results</small></a>`).join('')}</div></section>` : ''}
  <section class="dsec"><div class="dsh"><h2>Quick actions</h2></div><div class="qagrid">${QUICK.map(([k, t]) => `<a class="qact" href="#${k}">${tic(k, 'ti')}<span>${t}</span></a>`).join('')}</div></section>
  ${soon.length ? `<section class="dsec"><div class="dsh"><h2>Deadlines soon</h2><a href="#funding">All funds</a></div><div class="hscr">${soon.map(f => { const d = daysTo(f.dl); return `<a class="dcard${d <= 7 ? ' hot' : ''}" href="#item-fund-${esc(f.id)}"><span class="dnum"><b>${d}</b><small>day${d === 1 ? '' : 's'}</small></span><span><b>${esc(f.n)}</b><small>${esc(f.by)}</small></span></a>`; }).join('')}</div></section>` : ''}
  <section class="dsec"><div class="dsh"><h2>For you</h2><span class="note">${{ faith: 'Places of faith', school: 'Schools', charity: 'Charities and groups' }[kindOf()]}</span></div><div class="hscr">${fy.map(([h, t, d]) => `<a class="fycard" href="#${h}">${tic(h.split('-')[0] === 'item' ? 'funding' : h, 'ti')}<b>${esc(t)}</b><small>${esc(d)}</small></a>`).join('')}</div></section>
  <section class="dsec"><div class="dsh"><h2>Try a tool</h2><span class="note">Results in under 2 minutes</span></div><div class="hscr">${TRY.map(([id, r, t, d]) => `<button class="trycard" data-trytool="${id}|${r}">${gi(id.startsWith('sp') ? 'i_sponsor' : id.startsWith('f_') ? 'i_coingrowth' : id.startsWith('h_') ? 'i_hearthands' : id.startsWith('v_') ? 'i_handheart' : id.startsWith('tr') ? 'i_cap' : 'i_printnib')}<b>${esc(t)}</b><small>${esc(d)}</small><span class="go">${tAns(id) ? 'See results' : 'Start'} ›</span></button>`).join('')}</div></section>
  <section class="dsec"><a class="dpromo" href="#freepost"><span>${si('star')}</span><span><b>Free social media audit and 5 posts</b><small>For verified organisations, from SMR Digital</small></span><span class="go">›</span></a></section>
  ${L.POWERED || ''}</div>`; };
V.home = () => dash();
document.addEventListener('click', e => { const b = e.target.closest('[data-trytool]'); if (!b) return; const [id, r] = b.dataset.trytool.split('|'); if (!tAns(id)) store.set('autoTool', id); location.hash = '#' + r; });
L.after.push(() => { const id = store.get('autoTool', null); if (!id) return; setTimeout(() => { const g = document.querySelector(`[data-wzgo="tw_${id}"]`); if (g) { store.set('autoTool', null); g.click(); } }, 350); });

/* ---------- search sheet ---------- */
const sIndex = () => { const out = [];
  ALL.forEach(a => out.push({ t: a[1], s: a[3] || 'Tool', h: '#' + a[0], k: 'Tool', i: a[0] }));
  FS().forEach(f => out.push({ t: f.n, s: f.by, h: '#item-fund-' + f.id, k: 'Fund', i: 'funding' }));
  (H.DIR || []).forEach(o => out.push({ t: o.n, s: o.sub || '', h: '#org-' + o.id, k: 'Directory', i: 'directory' }));
  (window.NGSHELP?.S || []).forEach(s => out.push({ t: s.n, s: s.org, h: '#help', k: 'Support', i: 'help' }));
  (window.DEALS || []).forEach(d => out.push({ t: d.b, s: d.o, h: '#item-deal-' + d.id, k: 'Discount', i: 'discounts' }));
  VEN.forEach(v => out.push({ t: v.n, s: v.by, h: '#venues-' + v.k, k: 'Venue', i: 'venues' }));
  return out; };
let SIX = null;
const sRes = q => { if (!q) return ''; SIX = SIX || sIndex(); const w = q.toLowerCase().split(/\s+/).filter(Boolean), l = SIX.filter(x => w.every(t => (x.t + ' ' + x.s).toLowerCase().includes(t))).slice(0, 30);
  if (!l.length) return `<div class="empty sm"><p>Nothing for “${esc(q)}” yet.</p><button class="btn s sm" data-sq="funding">Try “funding”</button></div>`;
  const by = {}; l.forEach(x => (by[x.k] = by[x.k] || []).push(x));
  return Object.entries(by).map(([k, xs]) => `<p class="fsl">${k}</p>${xs.slice(0, 8).map(x => `<a class="srow" href="${esc(x.h)}" data-sgo="${esc(q)}">${tic(x.i, 'ti sm')}<span><b>${esc(x.t)}</b><small>${esc(String(x.s).slice(0, 80))}</small></span></a>`).join('')}`).join(''); };
const openSearch = () => { const rq = store.get('recentQ', []);
  sheet(`<div class="ssh"><label class="sfield">${ic('search')}<input id="sq" type="search" placeholder="Search the hub" aria-label="Search the hub" autocomplete="off"></label><button class="linkbtn" data-sheetx>Cancel</button></div>
  <div id="sOut">${rq.length ? `<p class="fsl">Recent</p><div class="chiprow">${rq.map(q => `<button class="chip" data-sq="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}<p class="fsl">Suggestions</p><div class="chiprow">${['food bank', 'youth funding', 'hall hire', 'safeguarding', 'NHS discount', 'mosque', 'sponsorship', 'volunteers'].map(q => `<button class="chip" data-sq="${q}">${q}</button>`).join('')}</div></div>`, 'search');
  setTimeout(() => document.getElementById('sq')?.focus(), 60); };
document.addEventListener('input', e => { if (e.target.id !== 'sq') return; const o = document.getElementById('sOut'); clearTimeout(e.target._t); e.target._t = setTimeout(() => { o.innerHTML = sRes(e.target.value.trim()); }, 120); });
document.addEventListener('click', e => { const q = e.target.closest('[data-sq]'); if (q) { const i = document.getElementById('sq'); if (i) { i.value = q.dataset.sq; i.dispatchEvent(new Event('input', { bubbles: true })); } return; }
  const g = e.target.closest('[data-sgo]'); if (g) { const l = [g.dataset.sgo, ...store.get('recentQ', []).filter(x => x !== g.dataset.sgo)].slice(0, 6); store.set('recentQ', l); closeSheet(); }
  if (e.target.closest('[data-opensearch]')) { e.preventDefault(); openSearch(); } }, true);
document.addEventListener('click', e => { if (e.target.closest('#srchBtn')) { e.preventDefault(); e.stopImmediatePropagation(); openSearch(); } }, true);
document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input,textarea,select,[contenteditable]')) { e.preventDefault(); openSearch(); } });

/* ---------- generic bottom sheet (swipe down to close) ---------- */
const sheet = (html, kind = '') => { closeSheet(); document.body.insertAdjacentHTML('beforeend', `<div class="bs ${kind}" id="bs" role="dialog" aria-modal="true" aria-label="${kind === 'search' ? 'Search' : 'Sheet'}"><div class="bs-scrim" data-sheetx></div><div class="bs-box"><div class="bs-grab" aria-hidden="true"></div><div class="bs-in">${html}</div></div></div>`); const b = document.getElementById('bs'); document.body.classList.add('bs-lock'); requestAnimationFrame(() => b.classList.add('in')); b._ret = document.activeElement; };
const closeSheet = () => { const b = document.getElementById('bs'); if (!b) return; b.classList.remove('in'); document.body.classList.remove('bs-lock'); setTimeout(() => b.remove(), reduced() ? 0 : 220); b._ret?.focus?.({ preventScroll: true }); };
L.sheet = sheet; L.closeSheet = closeSheet;
document.addEventListener('click', e => { if (e.target.closest('[data-sheetx]')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('bs')) { e.preventDefault(); closeSheet(); } });
addEventListener('hashchange', closeSheet);
/* swipe down to dismiss: bottom sheet and the main modal */
const swipeDown = (getBox, onClose) => { let y0 = null, dy = 0, box = null;
  document.addEventListener('touchstart', e => { box = getBox(); if (!box || !box.contains(e.target)) return; const sc = e.target.closest('.bs-in, #mbox'); if (sc && sc.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  document.addEventListener('touchmove', e => { if (y0 == null || !box) return; dy = Math.max(0, e.touches[0].clientY - y0); box.style.transform = `translateY(${dy}px)`; }, { passive: true });
  document.addEventListener('touchend', () => { if (y0 == null || !box) return; box.style.transform = ''; if (dy > 110) onClose(); y0 = null; }); };
swipeDown(() => document.querySelector('#bs .bs-box'), closeSheet);
swipeDown(() => document.querySelector('#modal.open .box'), () => closeModal());

/* ---------- large title that collapses into the top bar ---------- */
let tio = null;
L.after.push(() => { const hdr = document.querySelector('.hdr .wrap'); if (hdr && !hdr.querySelector('.htitle')) hdr.querySelector('.brand')?.insertAdjacentHTML('afterend', '<span class="htitle" aria-hidden="true"></span>');
  const h1 = document.querySelector('#main h1:not([data-keepbrand])'), ht = document.querySelector('.htitle'); document.body.classList.remove('tcol'); if (!h1 || !ht) return; ht.textContent = h1.textContent.trim(); h1.classList.add('ltitle');
  tio?.disconnect(); tio = new IntersectionObserver(([en]) => document.body.classList.toggle('tcol', !en.isIntersecting && en.boundingClientRect.top < 0), { rootMargin: '-60px 0px 0px 0px' }); tio.observe(h1); });

/* ---------- desktop sidebar ---------- */
const sidebar = () => { if (document.getElementById('sidenav')) return; const r = location.hash.slice(1).split('-')[0] || 'home';
  document.body.insertAdjacentHTML('afterbegin', `<aside class="sidenav" id="sidenav" aria-label="Main"><a class="sbrand" href="#home">${document.querySelector('.hdr .brand')?.innerHTML || 'Luton Community Hub'}</a><nav>${[['home', 'Home'], ['fundsup', 'Funding'], ['directory', 'Directory'], ['alltools', 'Tools'], ['account', 'Account']].map(([k, t]) => `<a href="#${k}" data-snav="${k}">${tic(k, 'ti sm')}<span>${t}</span></a>`).join('')}</nav><p class="sgh">Sections</p><nav class="ssub">${SECTIONS.slice(0, 4).filter(g => g[1] !== 'fundsup').map(g => `<a href="#${g[1]}" data-snav="${g[1]}">${tic(g[1], 'ti xs')}<span>${esc(g[4] || g[0])}</span></a>`).join('')}</nav><button class="srchbar sm" data-opensearch>${ic('search')}<span>Search</span><kbd>/</kbd></button></aside>`); };
const markNav = () => { const v = (location.hash.slice(1) || 'home').split('-')[0], map = { funding: 'fundsup', pastfunders: 'fundsup', sponsor: 'fundsup', numbers: 'fundsup', partners: 'fundsup', item: '', org: 'directory' };
  const k = map[v] ?? v; document.querySelectorAll('[data-snav], nav.tabs a').forEach(a => { const on = (a.dataset.snav || a.dataset.nav) === k; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); };
L.after.push(() => { sidebar(); markNav(); });

/* ---------- delight: page enter, result success ---------- */
L.after.push(() => { const m = document.getElementById('main'); if (!m || reduced()) return; m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); });
document.addEventListener('submit', e => { if (e.target.id?.startsWith('tw_')) setTimeout(() => { const r = document.querySelector('#to_' + e.target.id.slice(3) + ' .toolres'); if (r) { r.classList.add('pop'); buzz(); } }, 980); });

/* ---------- explorer mode: soft sign-up at the point of value ---------- */
document.addEventListener('click', e => { if (!e.target.closest('[data-lpca]') || L.profile || window.HUB_TEST || L.isOwner || sessionStorage.getItem('softjoin')) return; sessionStorage.setItem('softjoin', '1');
  setTimeout(() => sheet(`<div class="softjoin"><span class="sj-i">${si('star')}</span><h2>Want to see which funds they are?</h2><p>Create your organisation’s free space to see the full list, save it, and get a reminder before deadlines.</p><div class="row"><button class="btn p" data-join data-sheetx>Create a free account</button><button class="btn s" data-sheetx>Keep exploring</button></div><p class="note">Free for Luton organisations. No catch.</p></div>`), 1400); });

SVG.search = SVG.search || 'M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15zM16 16l5 5'; SVG.bookmark = SVG.bookmark || 'M6 3h12v18l-6-4.5L6 21z';
document.addEventListener('error', e => { const i = e.target; if (i && i.tagName === 'IMG' && !i.dataset.bad) { i.dataset.bad = 1; i.style.visibility = 'hidden'; i.style.animation = 'none'; } }, true);
/* ---------------- REDESIGN STAGE 2: focused tool flows, saved tools, empty states ---------------- */
const SVT = () => store.get('savedTools', []);
const toolHead = id => `<h1 class="tfh">${esc(TL[id].t)}</h1>`;
V.tool = id => { const t = TL[id]; if (!t) return `<div class="wrap">${back('alltools', 'Tools')}${emptyBox('search', 'This tool has moved', 'Have a look in Tools for everything you can use.', '<a class="btn p" href="#alltools">Open Tools</a>')}</div>`;
  const sec = (META[t.route] || [0, 'Back'])[1];
  return `<div class="wrap tflow">${back(t.route || 'alltools', sec, t.t)}${toolHead(id)}
  <ol class="fsteps"><li>Answer a few quick questions</li><li>Get your result</li><li>Save, copy or share it</li></ol>
  ${tCard(id)}<p class="note">${L.profile ? 'Your answers are saved to your account.' : 'Your answers stay on this device.'}</p></div>`; };
const emptyBox = (icn, h, p, act = '') => `<div class="empty2" role="status"><span class="eico">${si(icn) || ''}</span><b>${esc(h)}</b><p>${esc(p)}</p>${act}</div>`;
L.emptyBox = emptyBox;
document.addEventListener('click', e => {
  const s = e.target.closest('[data-toolsave]'); if (s) { const id = s.dataset.toolsave, l = new Set(SVT()); const on = !l.has(id); on ? l.add(id) : l.delete(id); store.set('savedTools', [...l]); s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); s.lastChild.textContent = on ? ' Saved' : ' Save'; toast(on ? 'Saved to Your tools on Home' : 'Removed from Your tools'); return; }
  const r = e.target.closest('[data-ffreset]'); if (r) { ['st', 'soon', 'area', 'ot', 'c', 'ef', 'ft', 'q'].forEach(k => FF[k] = ''); FF.amt = 0; FPG = 8; putList(); return; }
  const v = e.target.closest('[data-vreset]'); if (v) { VF.for = ''; VF.size = 0; VF.need = []; VF.area = ''; store.set('venF', VF); L.render(); }
});
L.after.push(r => {
  /* open-full-screen link on section tool cards */
  if (r.v !== 'tool') document.querySelectorAll('.toolsec[data-tool]').forEach(s => { if (s.querySelector('.fsopen')) return; s.insertAdjacentHTML('beforeend', `<a class="linkbtn fsopen" href="#tool-${s.dataset.tool}">Open full screen</a>`); });
  /* friendly empty states */
  document.querySelectorAll('.flist > .empty').forEach(x => x.outerHTML = emptyBox('search', 'No funds match all of that', 'Try clearing a filter or widening the amount.', '<button class="btn s" data-ffreset>Clear all filters</button>'));
  document.querySelectorAll('.vlist > .empty').forEach(x => x.outerHTML = emptyBox('search', 'No space matches all of that', 'Try removing a need or a size.', '<button class="btn s" data-vreset>Clear choices</button>'));
  /* Home: Your saved tools */
  if (r.v === 'home' && !document.querySelector('.dsaved')) { const l = SVT().filter(id => TL[id]), h = document.querySelector('.dhead');
    if (l.length && h) h.insertAdjacentHTML('afterend', `<section class="dsec dsaved"><div class="dsh"><h2>Your tools</h2></div><div class="hscr">${l.map(id => `<a class="ccard" href="#tool-${id}">${tic(TL[id].icon || 'dot')}<b>${esc(TL[id].t)}</b><small>${tAns(id) ? 'Result saved' : 'Not started'}</small></a>`).join('')}</div></section>`); }
});
/* Try-a-tool cards now open the focused full-screen flow */
document.addEventListener('click', e => { const b = e.target.closest('[data-trytool]'); if (!b) return; e.stopImmediatePropagation(); e.preventDefault(); const [id] = b.dataset.trytool.split('|'); if (!tAns(id)) store.set('autoTool', id); location.hash = '#tool-' + id; }, true);

/* ---------------- REDESIGN STAGE 3: filters in bottom sheets, desktop columns ---------------- */
const vSheetHTML = () => { const n = VEN.filter(v => v.k === 'venue' && vMatch(v)).length; return `<div class="bsh"><h2>Find a space</h2><button class="iconbtn" data-closesheet aria-label="Close">${si('x')}</button></div><div class="vfbody">${vFindBody()}</div><div class="bsf"><button class="linkbtn" data-vreset>Clear</button><button class="btn p" data-closesheet>Show ${n} venue${n === 1 ? '' : 's'}</button></div>`; };
document.addEventListener('click', e => {
  if (e.target.closest('[data-vsheet]')) { L.sheet(vSheetHTML(), 'vsheet'); return; }
  if (e.target.closest('#bs [data-vf], #bs [data-vreset]')) setTimeout(() => { const b = document.querySelector('#bs.vsheet'); if (b) { const x = document.createElement('div'); x.innerHTML = vSheetHTML(); b.querySelector('.vfbody').replaceWith(x.querySelector('.vfbody')); b.querySelector('.bsf').replaceWith(x.querySelector('.bsf')); } }, 0);
  if (e.target.closest('[data-closesheet]')) L.closeSheet();
});
/* desktop: long card grids show 12 first, then "Show more" */
L.after.push(() => { if (matchMedia('(max-width: 700px)').matches) return; document.querySelectorAll('#main .grid:not(.tight)').forEach(g => { if (g.children.length <= 12 || g.dataset.capd) return; g.dataset.capd = 1; g.classList.add('capped'); g.insertAdjacentHTML('afterend', `<button class="btn s gmore" data-gmore>Show all ${g.children.length}</button>`); }); });
document.addEventListener('click', e => { const b = e.target.closest('[data-gmore]'); if (!b) return; b.previousElementSibling?.classList.remove('capped'); b.remove(); });
/* ---------------- PLACES OF WORSHIP (merged 24 Nov 2026) ---------------- */
const PWDROP = new Set((window.PW_DROP || []).map(n => n.toLowerCase()));
for (let k = H.DIR.length - 1; k >= 0; k--) if (PWDROP.has(H.DIR[k].n.toLowerCase())) H.DIR.splice(k, 1);
const PWALL = (window.PW || []).filter(p => !H.DIR.some(o => o.id === p.id || o.n.toLowerCase() === p.n.toLowerCase()));
H.DIR.push(...PWALL);
(window.PW_VEN || []).forEach(v => { if (!VEN.some(x => x.id === v.id)) VEN.push(v); });
const FAITHS = ['Muslim', 'Christian', 'Sikh', 'Hindu', 'Jewish', "Baha'i", 'Other'];
const faithOf = o => { if (o.fa) return FAITHS.includes(o.fa) ? o.fa : 'Other'; const s = (o.sub || '').toLowerCase(); return /mosque|masjid|islam/.test(s) ? 'Muslim' : /church|chapel|baptist|catholic|methodist|anglican/.test(s) ? 'Christian' : /gurdwara/.test(s) ? 'Sikh' : /mandir|temple/.test(s) ? 'Hindu' : /synagogue/.test(s) ? 'Jewish' : /faith organisation/.test(s) ? 'Muslim' : 'Other'; };
let dirCatL = 'all', faithF = '';
document.addEventListener('click', e => { const c = e.target.closest('[data-dircat]'); if (c) { dirCatL = c.dataset.dircat; if (dirCatL !== 'faith') faithF = ''; } const f = e.target.closest('[data-faithf]'); if (f) { faithF = faithF === f.dataset.faithf ? '' : f.dataset.faithf; const y = scrollY; L.render(); scrollTo(0, y); } }, true);
const _dir = V.directory;
V.directory = id => { if (dirCatL !== 'faith' || !faithF) return _dir(id).replace(/(<p>\d+ schools, )mosques, faith places/, '$1places of worship'); const keep = H.DIR; H.DIR = keep.filter(o => o.cat !== 'faith' || faithOf(o) === faithF); let h; try { h = _dir(id); } finally { H.DIR = keep; } return h.replace(/<p>\d+ schools, mosques, faith places/, `<p>${keep.length} schools, places of worship`); };
L.after.push(r => { if (r.v !== 'directory') return; const on = document.querySelector('[data-dircat="faith"].on'); if (!on || document.querySelector('.faithrow')) return;
  const n = f => H.DIR.filter(o => o.cat === 'faith' && faithOf(o) === f).length;
  on.parentElement.insertAdjacentHTML('afterend', `<div class="faithrow chiprow" role="group" aria-label="Filter by faith">${FAITHS.filter(n).map(f => `<button class="chip${faithF === f ? ' on' : ''}" data-faithf="${f}" aria-pressed="${faithF === f}">${f} · ${n(f)}</button>`).join('')}</div><p class="note">Places of worship are listed from public sources and checked 24 Nov 2026. Some don’t publish an address; contact them directly.</p>`); });
/* owner: unconfirmed places to check */
V.faithconfirm = () => { if (!L.isOwner) return `<div class="wrap"><div class="empty">This list is for the hub owner.</div></div>`; const l = window.PW_TC || [];
  return `<div class="wrap">${back('admin', ADMIN_LABEL || 'SMR Studio', 'Places to confirm')}<h1>Places of worship to confirm</h1><p class="lede">${l.length} places found in listings or registers but not yet confirmed on their own website or a trusted directory. They are hidden from the public directory until confirmed.</p>
  <div class="flist">${l.map(p => `<div class="frow"><span class="frt"><b>${esc(p.n)}</b><small>${esc(p.sub)}${p.a ? ' · ' + esc(p.a) : ''}${p.why ? ' · ' + esc(p.why) : ''}</small></span><span class="frm"><span class="tag">To confirm</span>${okUrl(p.web) ? `<a class="linkbtn" href="${esc(okUrl(p.web))}" target="_blank" rel="noopener">Website</a>` : ''}${okUrl(p.src) ? `<a class="linkbtn" href="${esc(okUrl(p.src))}" target="_blank" rel="noopener">Source</a>` : `<small>${esc(p.src)}</small>`}</span></div>`).join('')}</div></div>`; };
L.after.push(r => { if (r.v !== 'directory') return; document.querySelectorAll('#main .grid > a.card[href^="#org-"]').forEach(c => { if (c.querySelector('.svline')) return; const o = H.DIR.find(x => x.id === c.getAttribute('href').slice(5)); if (o?.sv?.length) c.insertAdjacentHTML('beforeend', `<small class="svline">${esc(o.sv.slice(0, 2).join(' · '))}${o.sv.length > 2 ? ` +${o.sv.length - 2} more` : ''}</small>`); }); });
/* organisation page: community services + charity number */
L.after.push(r => { if (r.v !== 'org') return; const o = H.DIR.find(x => x.id === r.id); if (!o || (!o.sv?.length && !o.ch) || document.querySelector('.pwsv')) return; const dl = document.querySelector('#main .card .dl'); if (!dl) return;
  dl.insertAdjacentHTML('afterend', `<div class="pwsv">${o.sv?.length ? `<h3>Community services</h3><ul class="chips2">${o.sv.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${o.ch ? `<p class="note">Registered charity ${esc(o.ch)}</p>` : ''}</div>`); });
L.after.push(r => { if (r.v !== 'admin' || !L.isOwner) return; const m = document.getElementById('main'); if (!m || m.querySelector('[data-pwcard]')) return; const n = (window.PW_TC || []).length;
  (m.querySelector('.wrap h1') || m.firstElementChild)?.insertAdjacentHTML('afterend', `<a class="frow" data-pwcard href="#faithconfirm"><span class="frt"><b>Places of worship to confirm</b><small>Hidden from the directory until checked</small></span><span class="frm"><span class="tag">${n} to confirm</span></span></a>`); });

/* ---------------- REDESIGN STAGE 4: compact sections on phones (progressive disclosure) ---------------- */
const MCOL_VIEWS = new Set(['sponsor', 'funding', 'help', 'volunteering', 'training', 'staff', 'discounts', 'youth', 'policies', 'studio', 'numbers', 'calendar', 'venues', 'partners', 'pastfunders', 'events', 'activities']);
L.after.push(r => { if (!MCOL_VIEWS.has(r.v) || !matchMedia('(max-width: 700px)').matches) return; const w = document.querySelector('#main .wrap'); if (!w) return;
  [...w.children].forEach(el => { if (el.tagName === 'DETAILS' || !el.matches('section.band, section.winter, section.xsup, .addbar, .band, aside.feature, section.toolsec.xsup') || el.matches('.secTools, .fundx2, .tgrid') || el.querySelector('.flist, .vlist, .toolres, .fundx2') || el.getBoundingClientRect().height < 180) return;
    const h = el.querySelector('h2, h3, b'); const t = (h?.textContent || 'More').trim().replace(/\s+/g, ' ').slice(0, 60);
    const d = document.createElement('details'); d.className = 'mcol'; d.innerHTML = `<summary><span>${esc(t)}</span>${si('x')}</summary>`; el.replaceWith(d); d.appendChild(el); });
});
/* ---------------- STAGE 5: every section tool as a focused flow ---------------- */
const XT = {
  polprog: { t: 'Your policy progress', route: 'policies', d: 'Tick off the policies you have, and see what’s left.', fn: () => polTracker(), sum: () => { const s = store.get('polprog', {}), n = Math.min(14, (window.POLICY?.REQ || []).length), k = Object.values(s).filter(v => v === 'ok').length; return k ? `${k} of ${n} in place` : `${n} to check`; } },
  stats: { t: 'Pick stats for your bid', route: 'numbers', d: 'Choose official Luton figures and copy them, with sources.', fn: () => statPicker(), sum: () => { const n = store.get('statpick', []).length; return n ? `${n} picked` : 'Nothing picked yet'; } },
  clash: { t: 'Clash checker', route: 'calendar', d: 'Pick a date to see what else is on before you book.', fn: () => clashTool(), sum: () => 'Check a date' } };
const xLaunch = id => { const x = XT[id]; return `<a class="wzl xl" href="#tool-${id}"><span class="wzl-i">${tic(x.route)}</span><div class="wzl-t"><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p><p class="wzl-m">${esc(x.sum())}</p></div><span class="btn p sm">Open</span></a>`; };
Object.assign(SECTION_TOOLS, { policies: () => xLaunch('polprog'), numbers: () => xLaunch('stats'), calendar: () => xLaunch('clash') });
const _vtool = V.tool;
V.tool = id => { const x = XT[id]; if (!x) return _vtool(id); const sec = (META[x.route] || [0, 'Back'])[1];
  return `<div class="wrap tflow">${back(x.route, sec, x.t)}<h1 class="tfh">${esc(x.t)}</h1><p class="lede">${esc(x.d)}</p>${x.fn()}</div>`; };

/* ---------------- STAGE 6: visitor landing: short tour + try 3 tools ---------------- */
const TRY3 = [['h_who', 'Who can help with…?', 'Find Luton services for someone you support'], ['f_match', 'Funder match', 'See who already funds groups like yours'], ['v_role', 'Build a volunteer role', 'A clear role description in 2 minutes']];
const TOUR = [['funding', 'Funding', 'Grants Luton groups can apply for, each checked on the funder’s own page, with deadlines and alerts.'], ['directory', 'Directory', 'Every school, place of worship, charity and community centre in Luton, with logos for your posters.'], ['help', 'Community support', 'Food, money, housing, warm spaces and more, ready to share with the people you support.'], ['alltools', 'Free tools', 'Questionnaires that hand you something ready to use: plans, role descriptions, bid stats and more.'], ['account', 'Your organisation', 'Save things, get reminders and keep your team on the same page. Free, for staff, trustees and volunteers.']];
const tourHTML = i => { const [r, t, d] = TOUR[i], last = i === TOUR.length - 1; return `<div class="bsh"><span class="note">${i + 1} of ${TOUR.length}</span><button class="iconbtn" data-closesheet aria-label="Close tour">${si('x')}</button></div>
  <div class="tourc">${tic(r, 'ti')}<h2>${esc(t)}</h2><p>${esc(d)}</p></div><div class="tdots" aria-hidden="true">${TOUR.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
  <div class="bsf">${i ? `<button class="btn s" data-tour="${i - 1}">Back</button>` : '<span></span>'}${last ? '<button class="btn p" data-join>Join free</button>' : `<button class="btn p" data-tour="${i + 1}">Next</button>`}</div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-tour]'); if (!b) return; const i = +b.dataset.tour; const box = document.querySelector('#bs.tour .bs-in'); if (box) box.innerHTML = tourHTML(i); else L.sheet(tourHTML(i), 'tour'); });
let tsx = 0; document.addEventListener('touchstart', e => { if (e.target.closest('#bs.tour')) tsx = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', e => { if (!e.target.closest('#bs.tour')) return; const dx = e.changedTouches[0].clientX - tsx; if (Math.abs(dx) < 50) return; const n = document.querySelector(`#bs.tour [data-tour="${dx < 0 ? 'next' : 'prev'}"]`) || [...document.querySelectorAll('#bs.tour [data-tour]')].find(x => dx < 0 ? x.classList.contains('p') : x.classList.contains('s')); n?.click(); }, { passive: true });
L.after.push(r => { const l = document.querySelector('#main .landing'); if (!l || l.classList.contains('hh') || l.querySelector('.lptry3')) return; const hero = l.querySelector('.lphero');
  const btnRow = hero?.querySelector('.row, .ctas, .btns'); const tourBtn = `<button class="btn s" data-tour="0">${si('info')} Take the 30-second tour</button>`;
  if (btnRow) btnRow.insertAdjacentHTML('beforeend', tourBtn); else hero?.querySelector('h1')?.insertAdjacentHTML('afterend', `<div class="row">${tourBtn}</div>`);
  hero?.insertAdjacentHTML('afterend', `<section class="band lptry3"><div class="wrap"><h2>Try 3 tools now</h2><p class="note">No account needed. Your answers stay on this device.</p><div class="hscr">${TRY3.map(([id, t, d]) => `<a class="trycard" href="#tool-${id}">${tic(TL[id]?.icon || 'dot')}<b>${esc(t)}</b><small>${esc(d)}</small><span class="go">Try it ${si('check')}</span></a>`).join('')}</div></div></section>`);
  if (matchMedia('(max-width: 700px)').matches) [...l.children].forEach(el => { const h = el.querySelector('h2')?.textContent || ''; if (!/How it works|Free, honestly|Questions|What you can do/.test(h)) return; const d = document.createElement('details'); d.className = 'mcol'; d.innerHTML = `<summary><span>${esc(h)}</span>${si('x')}</summary>`; el.replaceWith(d); d.appendChild(el); }); });
/* visitors may try these three tools; results invite them to join */
const TRY3IDS = TRY3.map(x => x[0]);

/* =====================================================================
   ACCESS GATE: public landing only; everything functional needs an approved account
   ===================================================================== */
const PUBLIC = ['home', 'item', 'page', 'account', 'about', 'legal', 'privacy', 'children', 'cookies', 'terms', 'serviceterms', 'dataterms', 'security', 'volunteer'];
const VOL_OK = [...PUBLIC, 'volunteering', 'role', 'hours', 'reminders'];
const approvedAcct = () => !!(prof() && !prof().pending);
const allowed = (v, id) => L.isOwner || window.HUB_TEST || approvedAcct() || PUBLIC.includes(v) || (v === 'tool' && TRY3IDS.includes(id)) || (volLinked() && VOL_OK.includes(v));
const EX = (t, d, more = '') => `<div class="card excard"><span class="tag ex">Example</span><h3>${t}</h3><p>${d}</p>${more}</div>`;
const landing = () => { const pend = prof()?.pending, open = !!(window.HUB_TEST || approvedAcct() || L.isOwner);
  const J = (t, c = 'p') => pend ? '' : `<button class="btn ${c}" data-join>${t}</button>`;
  const acct = open ? '' : '<span class="hh-need">Free account</span>';
  const row = (k, href, t, d) => `<li><a class="hh-row" href="#${href}">${tic(k, 'ti sm')}<span class="hh-tt"><b>${t}</b><span>${d}</span>${acct}</span>${si('chev', 'hh-chev')}</a></li>`;
  const TASKS = [['help', 'h_who', 'Who can help with…?', 'Find Luton services for someone you support, ready to share.'], ['funding', 'f_match', 'Funder match', 'See who already funds groups like yours.'], ['volunteering', 'v_role', 'Build a volunteer role', 'A clear role description to post or share, in a few minutes.']];
  const PV = [['fund', 'Funding finder', 'funding'], ['dir', 'Your directory listing', 'directory'], ['vol', 'Volunteering', 'volunteering'], ['pol', 'Policy library', 'policies'], ['disc', 'Staff discounts', 'staff'], ['des', 'Design & campaign support', 'studio'], ['num', 'Luton in numbers', 'numbers'], ['spon', 'Win local sponsors', 'sponsor']];
  const FAQ = [['Is it really free?', 'Yes. The hub and its tools are free for Luton organisations. Design, print and tech from SMR Digital are optional and separate, at community rates. You never have to buy anything.'], ['Who can join?', 'Schools, academies and colleges; mosques and other places of faith; charities, CIOs and CICs; and community, youth and voluntary groups in or near Luton, including unregistered groups. Accounts are for people aged 18 or over.'], ['How do you verify?', 'We check each organisation using its charity number, school number or company number, or by calling its public phone number. People join through their organisation’s invite link or are approved by it.'], ['What happens to our data?', 'We only collect what the hub needs, never sell it, and never send marketing unless you ask for it. You can ask us to delete your details at any time. Read our <a href="#privacy">privacy notice</a>.']];
  const more = (t, body, cls = '') => `<details class="hh-more ${cls}"><summary><span>${t}</span>${si('chev', 'hh-chev')}</summary><div class="hh-morein">${body}</div></details>`;
  return `<div class="landing hh">${pend ? `<div class="wrap"><div class="remnote" style="margin-top:16px">${si('clock')}<span><b>Your account is waiting for approval.</b> We check every organisation and person before giving access. You’ll get an email when it’s ready.</span></div></div>` : ''}
  <section class="hh-top"><div class="wrap">
    <h1 class="hh-h1" data-keepbrand>Free help for Luton’s charities, schools, places of faith, and community and youth groups.</h1>
    <button type="button" class="hh-search" data-opensearch aria-label="Search the hub">${ic('search')}<span>Search funding, help and places</span><kbd aria-hidden="true">/</kbd></button>
  </div></section>

  <section class="hh-sec hh-start" aria-labelledby="hhStartH"><div class="wrap">
    <div class="hh-sh"><h2 id="hhStartH">Start with a task</h2><p class="hh-meta">${si('check')}<span>No account needed. Your answers stay on this device.</span></p></div>
    <ul class="hh-tasks" role="list">${TASKS.map(([k, id, t, d]) => `<li><a class="hh-task" href="#tool-${id}">${tic(k, 'ti')}<span class="hh-tt"><b>${t}</b><span>${d}</span></span><span class="hh-open">Open tool${si('chev')}</span></a></li>`).join('')}</ul>
  </div></section>

  <section class="hh-sec hh-routes" aria-labelledby="hhGoH"><div class="wrap">
    <div class="hh-sh"><h2 id="hhGoH">Go straight to</h2><a class="hh-shl" href="#alltools">All tools${si('chev')}</a></div>
    <div class="hh-groups">
      <div class="hh-grp"><h3>Help for people in Luton</h3><ul class="hh-list" role="list">
        ${row('help', 'help', 'Community support services', 'Food, money, housing and family help')}
        ${row('directory', 'directory', 'Luton directory', 'Schools, places of faith, charities and centres')}
        ${row('events', 'events', 'What’s on', 'Events in and around Luton')}
        ${row('careers', 'careers', 'Careers and courses', 'Work, courses and next steps, for anyone')}
      </ul></div>
      <div class="hh-grp"><h3>Money and funding</h3><ul class="hh-list" role="list">
        ${row('funding', 'funding', 'Funding finder', 'Find grants your organisation could apply for')}
        ${row('sponsor', 'sponsor', 'Win local sponsors', 'What to offer businesses and how to ask')}
        ${row('numbers', 'numbers', 'Luton in numbers', 'Official figures with sources, for bids')}
      </ul></div>
      <div class="hh-grp"><h3>Running your organisation</h3><ul class="hh-list" role="list">
        <li><button type="button" class="hh-row" data-add="listing" data-mode="own" aria-haspopup="dialog">${tic('directory', 'ti sm')}<span class="hh-tt"><b>List your organisation</b><span>Add it to the directory. Opens a short form.</span></span>${si('chev', 'hh-chev')}</button></li>
        ${row('volunteering', 'volunteering', 'Volunteering opportunities', 'Post a role or find people to help')}
        ${row('policies', 'policies', 'Policies and templates', 'What you need, with templates')}
        ${row('training', 'training', 'Learning and training', 'Free and low-cost courses for your team')}
        ${row('freekit', 'freekit', 'Free kit and software', 'Free equipment and donated software')}
      </ul></div>
    </div>
  </div></section>

  <section class="hh-sec hh-try" aria-labelledby="hhTryH"><div class="wrap">
    <div class="hh-sh"><h2 id="hhTryH">Try it here</h2><p class="hh-meta">${si('check')}<span>Two quick questionnaires. Your answers stay on this device.</span></p></div>
    <div class="hh-trygrid">
      <div class="hh-q" id="lpFund"><div class="lpth hh-qh">${tic('funding', 'ti sm')}<div><b>Funding finder</b><span>Find grants your organisation could apply for</span></div></div>${lpFundStep(lpStep())}</div>
      <div class="hh-q" id="lpPol"><div class="lpth hh-qh">${tic('policies', 'ti sm')}<div><b>Which policies do you need?</b><span>A first check, not legal advice</span></div></div>${lpPolStep()}</div>
      <div class="hh-bul" aria-labelledby="hhLtwH"><div class="hh-bulhead"><p class="hh-bulk">Weekly, for your organisation</p><h2 id="hhLtwH">Luton This Week</h2><span class="tag ex">Example issue</span></div>${hhMag()}<a class="hh-bullink" href="#weekly">Set up your Luton This Week${si('chev')}</a><p class="note">Pick your topics. It appears on your Home screen.${acct ? ' Needs a free account.' : ''}</p></div>
    </div>
  </div></section>

  <section class="hh-sec hh-new" aria-labelledby="hhNewH"><div class="wrap"><div class="hh-newin">
    <div class="hh-newtxt"><h2 id="hhNewH">New to the hub?</h2>
      <p>It’s free for organisations in or near Luton: schools, places of faith, charities and CICs, and community and youth groups. Accounts are for staff, trustees and volunteers aged 18 or over.</p>
      <p class="hh-meta">${si('info')}<span>${window.HUB_TEST ? 'While we test the hub, everything is open and you don’t need an account.' : 'The tools in Start with a task and Try it here work without an account. Everything else needs a free account for your organisation.'}</span></p>
      <div class="hh-btns">${J('Sign up your organisation')}<button type="button" class="btn s" data-tour="0" aria-haspopup="dialog">${si('info')}Take the 30-second tour</button><button type="button" class="btn s" data-eligible aria-haspopup="dialog">Check if your organisation can join</button></div>
      ${pend ? '' : '<p class="note hh-login"><button type="button" class="linkbtn" data-join>Already invited? Log in</button></p>'}</div>
    <div class="hh-pvbox"><h3>Preview with example content</h3><ul class="hh-pv" role="list">${PV.map(([k, t, i]) => `<li><button type="button" data-lpprev="${k}" aria-haspopup="dialog">${tic(i, 'ti xs')}<span>${t}</span><span class="hh-pvl">Preview</span></button></li>`).join('')}</ul></div>
  </div></div></section>

  <section class="hh-sec hh-about" aria-labelledby="hhAbH"><div class="wrap">
    <div class="hh-sh"><h2 id="hhAbH">About the hub</h2></div>
    <div class="hh-abgrid">
      ${more('How it works', `<ol class="hh-steps">${[['Sign up and verify', 'Tell us who you are. We check every organisation, usually within two working days.'], ['Set up your organisation', 'Add your details, what you offer and your logo. You get your own organisation page.'], ['Use the tools', 'Funding, volunteers, templates, discounts and more, all in one place.']].map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol><p class="note">We’re just getting started. Be one of the first Luton organisations to join.</p>`)}
      ${more('Free, honestly', `<ul class="ticks"><li>The hub is free to use, with no catch.</li><li>You never have to buy anything to use it.</li><li>Free tools stay free.</li><li>SMR Digital also offers optional design, print and tech at community rates, if you ever want them.</li></ul>`)}
      ${more('Your organisation’s own space', `<p>Save your progress, and keep your funds, reminders, templates and listings in one place.</p><ul class="ticks"><li>Pick up questionnaires where you left off</li><li>Reminders before deadlines</li><li>Your organisation page with a QR poster</li><li>Free logins for your team</li></ul>${J('Sign up your organisation')}`)}
      ${more('Questions', FAQ.map(([q, a]) => `<details class="lpq"><summary>${q}</summary><p>${a}</p></details>`).join(''), 'hh-faq')}
    </div>
    <a class="hh-row hh-studio" href="#studio">${tic('studio', 'ti sm')}<span class="hh-tt"><b>Design & Print Studio</b><span>Optional and paid, separate from the free hub. Posters, banners, social posts and campaign kits made for you at community rates.</span></span>${si('chev', 'hh-chev')}</a>
    <div class="hh-soon"><h3>Coming soon</h3><ul role="list">${[['cs_volc', 'Volunteer Centre'], ['cs_lgw', 'Luton Gives Week'], ['cs_surplus', 'Surplus Share'], ['cs_passon', 'Pass It On']].map(([k, t]) => `<li>${tic(k, 'ti xs')}<span>${t}</span></li>`).join('')}</ul></div>
  </div></section></div>`; };
/* Luton This Week bulletin on the home (same example pages as the preview) */
const hhMag = () => { const P = [['Funding', 'Three funds closing this month, and one new one for youth projects.'], ['Volunteering', 'Two Luton groups looking for weekend helpers.'], ['Your team', 'New staff discounts added this week.']];
  return `<div class="lpmag hh-mag" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Example Luton This Week pages. Swipe or use the buttons.">${P.map(([h, t], i) => `<article class="lppage" data-i="${i}" role="group" aria-roledescription="page" aria-label="Page ${i + 1} of ${P.length}"><small>${String(i + 1).padStart(2, '0')} · ${h}</small><p>${t}</p></article>`).join('')}</div><div class="lpmagnav hh-magnav"><button type="button" class="hh-mb" data-lpmag="-1" aria-label="Previous page">${si('chev')}</button><span class="hh-mpos" aria-live="polite">Page 1 of ${P.length}</span><button type="button" class="hh-mb" data-lpmag="1" aria-label="Next page">${si('chev')}</button></div>`; };

/* ---- landing teasers ---- */
const LP_OT = [['charity', 'Charity or CIC', 'donate', ['charity', 'cio', 'cic']], ['school', 'School or PTA', 'training', ['school', 'pta']], ['faith', 'Mosque or place of faith', 'prayer', ['faith']], ['group', 'Community or youth group', 'find', ['unincorporated']]];
const LP_CA = [['youth-children', 'Children and young people'], ['food-poverty', 'Food and poverty'], ['community', 'Bringing people together'], ['environment', 'Green spaces and environment'], ['mental-health', 'Health and wellbeing'], ['schools-education', 'Learning and skills']];
let lpAns = {}, lpPolOn = [];
const lpStep = () => lpAns.ot && lpAns.ca ? 2 : lpAns.ot ? 1 : 0;
function lpFundStep(s) {
  if (s === 0) return `<p class="lpq1">What kind of organisation are you?</p><div class="lptiles">${LP_OT.map(([k, t, i]) => `<button class="lptile" data-lpot="${k}">${tic(i, 'ti sm')}<span>${t}</span></button>`).join('')}</div><p class="note">Question 1 of 2</p>`;
  if (s === 1) return `<p class="lpq1">What’s your project about?</p><div class="lptiles">${LP_CA.map(([k, t]) => `<button class="lptile" data-lpca="${k}"><span>${t}</span></button>`).join('')}</div><p class="note">Question 2 of 2 · <button class="linkbtn" data-lpback>Back</button></p>`;
  const ot = LP_OT.find(x => x[0] === lpAns.ot)[3], fs = (window.FUNDS || []).filter(f => f.st !== 'closed' && (f.ot || []).some(o => ot.includes(o)) && (f.c || []).includes(lpAns.ca));
  const n = fs.length;
  if (window.HUB_TEST || approvedAcct() || L.isOwner) return n ? `<p class="lpbig"><b>${n}</b> fund${n === 1 ? '' : 's'} could suit you</p><ul class="hh-funds" role="list">${fs.slice(0, 3).map(f => `<li><a href="#item-fund-${esc(f.id)}"><b>${esc(f.n)}</b><small>${esc(f.by || '')}</small></a></li>`).join('')}</ul><p class="note">From funds we’ve checked for Luton groups.</p><div class="row"><a class="btn p" href="#funding">See ${n > 3 ? 'all ' + n : 'them'} in the Funding finder</a><button class="btn o sm" data-lpre>Start again</button></div>`
    : `<p class="lpbig">No open funds match that yet</p><p class="note">New funds are added all the time.</p><div class="row"><a class="btn p" href="#funding">Open the Funding finder</a><button class="btn o sm" data-lpre>Try different answers</button></div>`;
  return n ? `<p class="lpbig"><b>${n}</b> fund${n === 1 ? '' : 's'} could suit you</p><div class="lpblur" aria-hidden="true">${fs.slice(0, 3).map(f => `<span>${esc(f.n.replace(/[a-z]/g, '•'))}</span>`).join('')}</div><p class="note">From funds we’ve checked for Luton groups. Create a free account to see them, with amounts, deadlines and checklists.</p><div class="row">${pend() ? '' : '<button class="btn p" data-join>Create a free account to see them</button>'}<button class="btn o sm" data-lpre>Start again</button></div>`
    : `<p class="lpbig">No open funds match that yet</p><p class="note">New funds are added all the time. With a free account you’ll get a reminder when one fits.</p><div class="row">${pend() ? '' : '<button class="btn p" data-join>Create a free account</button>'}<button class="btn o sm" data-lpre>Try different answers</button></div>`;
}
const pend = () => !!prof()?.pending;
const LP_POL = [['kids', 'We work with children or young people', 'Safeguarding policy'], ['vol', 'We have volunteers', 'Volunteer policy'], ['data', 'We keep people’s contact details', 'Data protection and privacy notice'], ['food', 'We serve or hand out food', 'Food hygiene and allergens'], ['staff', 'We employ staff', 'Equality, health and safety, and complaints']];
function lpPolStep() { return `<fieldset class="lpfs"><legend class="lpq1">Tick what applies to you</legend><div class="lpchecks">${LP_POL.map(([k, t]) => `<label class="lpchk"><input type="checkbox" data-lppol="${k}"${lpPolOn.includes(k) ? ' checked' : ''}> <span>${t}</span></label>`).join('')}</div></fieldset><div id="lpPolOut" aria-live="polite">${lpPolHTML()}</div>`; }
function lpPolHTML() { const on = LP_POL.filter(([k]) => lpPolOn.includes(k)), openA = window.HUB_TEST || approvedAcct() || L.isOwner;
  return on.length ? `<p class="lpq1">You’re likely to need:</p><ul class="ticks">${on.map(x => `<li>${x[2]}</li>`).join('')}</ul><p class="note">This is a first step, not legal advice. ${openA ? 'The full checklist has templates to start from.' : 'With a free account you get the full checklist and templates to start from.'}</p>${openA ? '<a class="btn p sm" href="#policies">See the full checklist and templates</a>' : pend() ? '' : '<button class="btn p sm" data-join>Get the templates free</button>'}` : '<p class="note">Tick at least one to see what you’re likely to need.</p>'; }
function lpPolOut() { lpPolOn = LP_POL.filter(([k]) => document.querySelector(`[data-lppol="${k}"]`)?.checked).map(x => x[0]); const o = document.getElementById('lpPolOut'); if (o) o.innerHTML = lpPolHTML(); }
function lpMag() { const P = [['Funding', 'Three funds closing this month, and one new one for youth projects.'], ['Volunteering', 'Two Luton groups looking for weekend helpers.'], ['Your team', 'New staff discounts added this week.']];
  return `<div class="lpmag" tabindex="0" aria-label="Example Luton This Week pages. Swipe or use the buttons.">${P.map(([h, t], i) => `<div class="lppage" data-i="${i}"><small>Page ${i + 1} of ${P.length}</small><b>${h}</b><p>${t}</p></div>`).join('')}</div><div class="row lpmagnav"><button class="btn o sm" data-lpmag="-1" aria-label="Previous page">‹</button><button class="btn o sm" data-lpmag="1" aria-label="Next page">›</button><span class="note">Example content</span></div>`; }
const LP_GO = { spon: ['sponsor', 'Win local sponsors'], fund: ['funding', 'the Funding finder'], dir: ['directory', 'the directory'], vol: ['volunteering', 'Volunteering Opportunities'], pol: ['policies', 'the policy library'], disc: ['staff', 'staff discounts'], des: ['studio', 'Design & Print'], ltw: ['weekly', 'Luton This Week'], num: ['numbers', 'Luton in numbers'] };
const LP_PREV = {
  spon: ['Sponsorship', `<div class="lpmock"><div class="lpmrow"><b>What you can offer</b><span class="tag">Logo · Thank-you posts · Naming rights</span></div><div class="lpmrow"><b>Copy-ready wording</b><span class="tag">Email · WhatsApp · Script</span></div><span class="note">Step-by-step help to approach local businesses, plus a checklist for your sponsorship pack.</span></div>`],
  fund: ['Funding finder', `<div class="lpmock"><div class="lpmrow"><b>Small grants for community projects</b><span class="tag">Open</span></div><span class="note">Up to a set amount · Closes soon · Local</span><div class="lpmrow"><b>Youth activities fund</b><span class="tag">Open</span></div><span class="note">Matched to your organisation type</span></div>`, 'lpFund'],
  dir: ['Luton directory', `<div class="lpmock lpdir"><div class="lpdlogo">${tic('directory', 'ti')}</div><div><b>Your organisation</b><span class="note">What you do · Opening hours · Contacts</span><div class="row"><span class="tag ver">Verified</span><span class="tag">Active this month</span></div></div></div>`],
  vol: ['Volunteering', `<div class="lpmock"><div class="lpmrow"><b>Weekend food bank helper</b><span class="tag">2 hrs a week</span></div><div class="lpmrow"><b>Youth club assistant</b><span class="tag">Evenings</span></div><span class="note">Post your roles and share them with people who might want to help.</span></div>`],
  pol: ['Policy library', `<div class="lpmock"><div class="lpmrow"><b>Safeguarding policy</b><span class="tag">Template</span></div><div class="lpmrow"><b>Data protection</b><span class="tag">Template</span></div><span class="note">A short questionnaire tells you what you need.</span></div>`, 'lpPol'],
  disc: ['Charity, NHS & Emergency Worker Discounts', `<div class="lpmock"><div class="lpmrow"><b>Staff and volunteer offers</b><span class="tag">Updated regularly</span></div><span class="note">Offers for school, charity, NHS and faith workers, and students.</span></div>`],
  des: ['Design & campaign support', `<div class="lpmock"><div class="lpmrow"><b>Campaign kit</b><span class="tag">Posters · Social posts · Newsletters</span></div><span class="note">You send the details, we design it. Nothing is printed or ordered until you approve the proof in writing.</span></div>`],
  ltw: ['Luton This Week', `<div class="lpmock">${lpMag()}</div>`],
  num: ['Luton in numbers', `<div class="lpmock"><div class="lpmrow"><b>Population, ages and languages</b><span class="tag">Census 2021</span></div><div class="lpmrow"><b>Deprivation by ward</b><span class="tag">IMD 2025</span></div><span class="note">Every figure shows its source, with a Copy for your bid button.</span></div>`]
};
document.addEventListener('click', e => { const t = e.target;
  const pv = t.closest('[data-lpprev]'); if (pv) { const k = pv.dataset.lpprev, [h, b, tr] = LP_PREV[k], to = LP_GO[k], openA = window.HUB_TEST || approvedAcct() || L.isOwner; return modal(`<div class="mhead"><h3>${h}</h3>${closeX}</div><span class="tag ex">Example</span>${b}<div class="row" style="margin-top:14px">${openA && to ? `<a class="btn p" href="#${to[0]}">Open ${to[1]}</a>` : ''}${tr ? `<button class="btn s" data-lptry="${tr}">Try it on this page</button>` : ''}${pend() ? '' : '<button class="btn p" data-join>Sign up your organisation</button>'}</div>`); }
  const tr = t.closest('[data-lptry]'); if (tr) { closeModal(); setTimeout(() => document.getElementById(tr.dataset.lptry)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 60); return; }
  const fb = document.getElementById('lpFund'); const put = s => { const h = fb.querySelector('.lpth').outerHTML; fb.innerHTML = h + lpFundStep(s); fb.querySelector('button')?.focus(); };
  if (t.closest('[data-lpot]')) { lpAns.ot = t.closest('[data-lpot]').dataset.lpot; return put(1); }
  if (t.closest('[data-lpca]')) { lpAns.ca = t.closest('[data-lpca]').dataset.lpca; return put(2); }
  if (t.closest('[data-lpback]')) return put(0);
  if (t.closest('[data-lpre]')) { lpAns = {}; return put(0); }
  const mg = t.closest('[data-lpmag]'); if (mg) { const m = mg.closest('.lptc, .lpmock, .hh-bul')?.querySelector('.lpmag'); if (m) m.scrollBy({ left: +mg.dataset.lpmag * m.clientWidth, behavior: reduced() ? 'auto' : 'smooth' }); }
});
document.addEventListener('change', e => { if (e.target.closest('[data-lppol]')) lpPolOut(); });

/* ---- new home (29 Nov): body class, bulletin page count, focus in sheets, keep your place on Back ---- */
L.after.push(r => { document.body.classList.toggle('is-home', !!document.querySelector('#main .landing.hh'));
  const m = document.querySelector('#main .hh-mag'); if (m && !m.dataset.hh) { m.dataset.hh = 1; const pos = m.parentElement.querySelector('.hh-mpos'), n = m.children.length;
    const upd = () => { const i = Math.round(m.scrollLeft / Math.max(1, m.clientWidth)); if (pos) pos.textContent = `Page ${i + 1} of ${n}`; m.parentElement.querySelectorAll('[data-lpmag]').forEach(b => b.disabled = (+b.dataset.lpmag < 0 && i === 0) || (+b.dataset.lpmag > 0 && i === n - 1)); };
    m.addEventListener('scroll', () => { clearTimeout(m._t); m._t = setTimeout(upd, 80); }, { passive: true }); upd();
    m.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); m.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * m.clientWidth, behavior: reduced() ? 'auto' : 'smooth' }); } }); } });
/* tour: keep keyboard focus inside the sheet as it moves from card to card */
document.addEventListener('click', e => { const b = e.target.closest('#bs.tour [data-tour], [data-tour]'); if (!b) return; setTimeout(() => { const box = document.querySelector('#bs.tour .bs-in'); if (box && !box.contains(document.activeElement)) (box.querySelector('.bsf .btn.p') || box.querySelector('button'))?.focus({ preventScroll: true }); }, 30); });
/* home scroll position: Back to Home lands where you were */
let hhGo = 0, hhT = 0;
addEventListener('scroll', () => { if (!document.body.classList.contains('is-home')) return; clearTimeout(hhT); hhT = setTimeout(() => { if (document.body.classList.contains('is-home')) try { history.replaceState({ ...(history.state || {}), hhY: scrollY }, ''); } catch (e) { } }, 150); }, { passive: true });
addEventListener('popstate', e => { hhGo = e.state?.hhY || 0; });
L.after.push(() => { const y = hhGo; hhGo = 0; if (y && document.querySelector('#main .landing.hh')) requestAnimationFrame(() => scrollTo(0, y)); });
const lockPop = () => modal(`<div class="mhead"><h3>Sign in to use this</h3>${closeX}</div><p>The hub is for staff, trustees and volunteers of Luton organisations. Sign up your organisation, or log in if you’ve been invited.</p><div class="row"><button class="btn p" data-join>Sign up your organisation</button><button class="btn s" data-join>Log in</button></div><p class="note"><button class="linkbtn" data-eligible>Is my organisation eligible?</button></p>`);
document.addEventListener('click', e => { if (!e.target.closest('[data-eligible]')) return; e.preventDefault();
  modal(`<div class="mhead"><h3>Is my organisation eligible?</h3>${closeX}</div><p>The hub is free for organisations that work in or near Luton and serve the community:</p><ul class="ticks"><li>Schools, academies and colleges</li><li>Mosques, churches, gurdwaras, temples and other places of faith</li><li>Registered charities, CIOs and CICs</li><li>Community, youth and voluntary groups, including unregistered groups</li></ul><p>Accounts are for staff, trustees and volunteers aged 18 or over. We check every organisation before giving access. <button class="linkbtn" data-howverify>How we verify</button></p><p class="note">Businesses can’t join as organisations, but can offer discounts or skills through a member organisation.</p><div class="row"><button class="btn p" data-join>Sign up your organisation</button></div>`); });
const gate = k => { const fn = V[k]; if (!fn || fn.__g) return; V[k] = id => { if (allowed(k, id)) return fn(id); if (k !== 'home') setTimeout(() => { if (!allowed(k, id)) lockPop(); }, 60); return landing(); }; V[k].__g = 1; };
Object.keys(V).forEach(gate);
const _home = V.home; V.home = id => (approvedAcct() || L.isOwner || volLinked()) ? _home(id) : landing();
/* solo views (item, page) for people outside the hub: no navigation */
L.after.push(r => { const pub = !approvedAcct() && !L.isOwner; document.body.classList.toggle('solo', (r.v === 'item' && PEOPLE.includes(r.id.split('-')[0])) || (pub && ['item', 'page'].includes(r.v)));
  const mr = document.querySelector('meta[name=robots]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'robots' })); mr.content = r.v === 'home' && !approvedAcct() ? 'index,follow' : 'noindex,nofollow';
  if (document.body.classList.contains('solo')) { const w = $('#main > .wrap'); if (w && !$('.sharedfoot', w)) { $$('.pow', w).forEach(x => x.remove()); w.insertAdjacentHTML('beforeend', `<p class="sharedfoot">Shared from Luton Community Hub, for Luton organisations. <span class="pow2">Powered by ${L.SMRL}</span></p>`); } $$('#main .back, #main .pg-tools, #main .upsell, #main [data-bidck], #main [data-remind], #main a[href^="#"].btn:not([href^="#page"])').forEach(x => x.remove()); } });
/* sign-up protection (preview stub): honeypot, time check, rate limit */
const SIGNUP_FORMS = ['joinForm', 'volJoin'];
const armForm = f => { if (f.dataset.armed) return; f.dataset.armed = now(); f.insertAdjacentHTML('beforeend', '<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>'); };
setInterval(() => SIGNUP_FORMS.forEach(id => { const f = document.getElementById(id); if (f) armForm(f); }), 800);
document.addEventListener('submit', e => { const f = e.target; if (!SIGNUP_FORMS.includes(f.id) && !(f.id === 'xqForm' && f.dataset.kind === 'org-request')) return; if (f.id === 'xqForm') armForm(f);
  const hp = f.querySelector('[name=website]'); if (hp && hp.value) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (f.dataset.armed && now() - +f.dataset.armed < 2500) { e.preventDefault(); e.stopImmediatePropagation(); return toast('Please take a moment and try again'); }
  const a = store.get('signupatt', []).filter(t => now() - t < 36e5); if (a.length >= 5) { e.preventDefault(); e.stopImmediatePropagation(); return toast('Too many attempts. Please try again in an hour.'); } a.push(now()); store.set('signupatt', a); }, true);
setTimeout(() => { const dg = $$('#drawer .dgrid').pop(); if (dg && !$('[data-xq="invite"]', dg)) dg.insertAdjacentHTML('beforeend', `<a href="#account" data-xq="invite" data-dclose>${tic('add', 'ti sm')}<span>Invite an organisation</span></a>`); }, 0);
const addBar = (k, w) => L.addBar(k, w);
/* ---------------- Pass it on (owner 24 Nov): people-facing sections are made to be shared with the people organisations support ---------------- */
const PASS = {
  help: 'For your team, and for the families you support. Share anything here with someone who needs it.',
  activities: 'Know a family or young person who’d love this? Pass it on.',
  events: 'Share what’s on with your community.',
  volunteering: 'Know someone looking to help? Send them a role, or post your own.',
  discounts: 'Pass these on to your staff, volunteers and the people you support.',
  staff: 'Share these with your staff and volunteers so nobody misses out.',
  youth: 'Pass these on to the students and young people you work with.',
  training: 'Share a course with your team, or anyone who’d benefit.'
};
const PASS_ADD = { help: ['help', 'a service'], volunteering: ['vol', 'a role'], youth: ['youth', 'a discount'], events: ['event', 'an event'], activities: ['activity', 'a club or activity'], staff: ['staff', 'a staff discount'], discounts: ['offer', 'an offer'] };
L.after.push(r => {
  const w = $('#main > .wrap'); if (!w || !PASS[r.v] || $('#main .landing')) return;
  w.classList.add('pplsec');
  if (!$('.passon', w)) { const h = $('.sec-h h1', w) || $('h1', w); h?.insertAdjacentHTML('afterend', `<p class="passon">${si('share')}<span>${PASS[r.v]}</span></p>`); }
  if (r.v === 'help') { const wt = $('.winter h2', w); if (wt && !$('.winter .passon', w)) wt.insertAdjacentHTML('afterend', `<p class="passon">${si('share')}<span>Warm spaces and winter help to pass on to anyone struggling this winter.</span></p>`); }
  // share = a clear "Pass it on" button on every card
  $$('.card [data-share], .card [data-shareitem], article [data-share], article [data-shareitem]', w).forEach(b => { if (b.dataset.pio) return; b.dataset.pio = 1; b.className = 'btn sm pio'; b.innerHTML = `${si('share')}<span>Pass it on</span>`; b.setAttribute('aria-label', 'Pass it on'); b.removeAttribute('title'); });
  // "Know something that should be here? Add it" at the end of the section
  $$('.addbar > b', w).forEach(b => { if (b.textContent.trim() === 'Know something that should be here?' && !b.querySelector('.addit')) b.insertAdjacentHTML('beforeend', ' <span class="addit">Add it</span>'); });
  const bars = $$('.addbar', w), lastGrid = $$('.grid', w).pop(), a = PASS_ADD[r.v];
  const endOk = bars.length && (!lastGrid || (lastGrid.compareDocumentPosition(bars[bars.length - 1]) & Node.DOCUMENT_POSITION_FOLLOWING));
  if (!endOk && a && !$('.addbar.passadd', w)) { const html = addBar(a[0], a[1]).replace('class="addbar"', 'class="addbar passadd"').replace('Know something that should be here?</b>', 'Know something that should be here? <span class="addit">Add it</span></b>'); const pw = $(':scope > .pow', w); pw ? pw.insertAdjacentHTML('beforebegin', html) : w.insertAdjacentHTML('beforeend', html); }
});

SVG.ext = SVG.ext || 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5'; SVG.chev = SVG.chev || 'M9 6l6 6-6 6';

/* =====================================================================
   LUTON THIS WEEK as one flow (owner 24 Nov): what it is + example → pick topics → save → card on Home
   Topics only show when the hub has something real for them (Luton life is hidden until it has a source).
   ===================================================================== */
window.LTW_LIFE = window.LTW_LIFE || false;
const LTW_IC = { funding: 'funding', vol: 'volunteering', support: 'help', events: 'events', training: 'training', offers: 'discounts', faith: 'prayer', schools: 'forms', youth: 'youth', env: 'needs', sport: 'activities', arts: 'studio', life: 'directory', careers: 'careers', kit: 'freekit' };
const LTW_D = { funding: 'Grants that fit you, closing soon first', vol: 'New volunteer roles', support: 'Help to pass on, including winter help', events: 'What’s on in the week ahead', training: 'Free training for your team', offers: 'Discounts and offers', faith: 'Jummah times and faith dates', schools: 'Tools for schools and families', youth: 'Offers for young people', careers: 'Free courses and routes into work', kit: 'Free furniture, equipment and software' };
if (L.MSECT) { L.MSECT.careers = 'Careers & courses'; L.MSECT.kit = 'Free kit & software'; }
window.LCH_SECX = (k) => k === 'careers' ? [['Free Level 3 courses for adults', 'Aged 19+, earning under £25,750 or unemployed', '#careers'], ['Skills Bootcamps', 'Free, up to 16 weeks, with a job interview at the end', '#careers'], ['Career finder', 'Three questions, then careers and routes in', '#careers']]
  : k === 'kit' ? [['Warp It', 'Free surplus furniture and equipment for charities and schools', '#freekit'], ['Microsoft for nonprofits', 'Up to 300 free Business Basic licences', '#freekit'], ['Luton reuse shops', 'Eaton Green and Progress Way Tidy Tips', '#freekit']] : null;
const ltwHas = k => { try { return (window.LCH.secItems ? window.LCH.secItems(k, 'community') : [1]).length > 0; } catch (e) { return false; } };
const ltwTopics = () => Object.entries(L.MSECT || {}).filter(([k]) => (k !== 'life' || window.LTW_LIFE) && ltwHas(k));
const ltwSaved = () => store.get('magsub', null);
let ltwPick = null;
V.weekly = () => { const s = ltwSaved(), tops = ltwTopics();
  if (!ltwPick) ltwPick = (s?.sec || ['funding', 'vol', 'support', 'events', 'training']).filter(k => tops.some(t => t[0] === k));
  const ex = [['funding', 'Funding'], ['events', 'Coming up'], ['vol', 'Volunteering']].map(([k, t]) => { const it = (window.LCH.secItems?.(k, 'community') || [])[0]; return it ? `<li><span class="mk">${t}</span><b>${esc(it[0])}</b><small>${esc(it[1] || '')}</small></li>` : ''; }).join('');
  return `<div class="wrap ltwf">${back('home', 'Home', 'Luton This Week')}<h1>Luton This Week</h1><p class="passon">${si('share')}<span>A short round-up for your organisation, ready every Monday.</span></p>
  ${s ? `<div style="margin:6px 0 16px">${L.ltwCard()}</div>` : ''}
  <section class="ltwstep"><p class="ltwn"><b>1</b> What it is</p><div class="ltwex"><ul class="ltwpts"><li>${si('check')} Funding closing soon, new volunteer roles, events and free training, picked for you</li><li>${si('check')} Read it in a minute, swipe through it like a story, or listen on the go</li><li>${si('check')} Free, and you can change your topics any time</li></ul>
  <div class="ltwmini" aria-label="Example"><p class="mk">Issue ${L.issueNo()} · Example</p><h3>Luton This Week</h3><ul>${ex}</ul><a class="btn s sm" href="#issue-charity">See a full example</a></div></div></section>
  <section class="ltwstep"><p class="ltwn"><b>2</b> Pick your topics</p><div class="ltwtiles" role="group" aria-label="Topics">${tops.map(([k, t]) => `<button type="button" class="ltwtile${ltwPick.includes(k) ? ' on' : ''}" data-ltwt="${k}" aria-pressed="${ltwPick.includes(k)}">${tic(LTW_IC[k] || 'weekly', 'ti sm')}<b>${esc(t)}</b>${LTW_D[k] ? `<small>${esc(LTW_D[k])}</small>` : ''}<i class="tk">${si('check')}</i></button>`).join('')}</div></section>
  <section class="ltwstep"><p class="ltwn"><b>3</b> Save it</p><form id="ltwForm" class="form dlbox"><div class="ltwrow"><label class="f">Your organisation (optional)<input class="in" name="org" value="${esc(s?.org || L.profile?.org || '')}" placeholder="e.g. Hope Community Centre"></label>
  <label class="f">Type of organisation<select class="in" name="type">${Object.entries(L.C?.TYPES || { charity: 'Charity', school: 'School', faith: 'Place of faith', community: 'Community group', youth: 'Youth group' }).map(([k, t]) => `<option value="${k}" ${(s?.type || L.profile?.type || 'community') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
  <p class="note">${window.HUB_TEST ? 'Saved to your account on this device. Full accounts are coming soon.' : 'Saved to your account.'} Change your topics any time.</p><button class="btn p">${s ? 'Save changes' : 'Save my Luton This Week'}</button></form></section></div>`; };
document.addEventListener('click', e => { const t = e.target.closest('[data-ltwt]'); if (!t) return; const k = t.dataset.ltwt; ltwPick = ltwPick.includes(k) ? ltwPick.filter(x => x !== k) : [...ltwPick, k]; t.classList.toggle('on'); t.setAttribute('aria-pressed', ltwPick.includes(k)); });
document.addEventListener('submit', async e => { const f = e.target; if (f.id !== 'ltwForm') return; e.preventDefault(); e.stopImmediatePropagation();
  if (!ltwPick.length) return toast('Pick at least one topic');
  const fd = new FormData(f);
  const s = { sec: ltwPick, org: String(fd.get('org') || '').trim(), type: fd.get('type') || 'community', life: false, at: now() }; store.set('magsub', s);
  L.track?.('ltw_saved', { n: s.sec.length }); toast('Saved. It’s on your Home screen'); L.render(); scrollTo({ top: 0 }); }, true);
/* the card on Home once it's set up */
L.after.push(r => { if (r.v !== 'home' || !ltwSaved()) return; const m = $('#main'); if (!m || $('.ltw', m)) return;
  const hero = $('.lphero', m) || $('.hh-top', m), w = $(':scope > .wrap', m); const html = `<div class="wrap ltwhome">${L.ltwCard()}</div>`;
  hero ? hero.insertAdjacentHTML('afterend', html) : w ? w.insertAdjacentHTML('afterbegin', L.ltwCard()) : m.insertAdjacentHTML('afterbegin', html); });

/* =====================================================================
   CAREERS & LEARNING (owner 24 Nov): career finder, free courses for adults, colleges, apprenticeships,
   job help and ESOL. Career data from the NGS pathfinder (careers-data.js). Facts last checked 24 Nov 2026.
   ===================================================================== */
const CD = window.LCH_CAREERS || { INTERESTS: [], AREAS: {}, CAREERS: [], PROV: {}, COLS: [], ROUTES: [] };
L.GLYPH.i_careers = 'M12 3v18M12 5h6.5l2.5 2.5-2.5 2.5H12M12 12H5.5L3 14.5 5.5 17H12';
L.GLYPH.i_freekit = 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C10.5 4.5 6.5 4 6.5 6.3S10 8 12 8c2 0 5.5-.2 5.5-1.7S13.5 4.5 12 8';
TOOL.careers = ['hex', 't', 'y', 'i_careers']; TOOL.freekit = ['square', 'g', 'y', 'i_freekit'];
addNav('find', [['careers', 'Careers & Learning', 'train', 'Career finder, free courses, apprenticeships and job help']], 'training');
addNav('fundsup', [['freekit', 'Free Kit & Software', 'fund', 'Free furniture, equipment and donated software']], 'sponsor');
Object.assign(ADMIN_LABEL, { opp: 'Course, apprenticeship or job', kit: 'Free kit or software' });
const CHK = '<p class="lchk">Last checked 24 Nov 2026. Rules can change, so check with the provider before you apply.</p>';
const lnk = (u, t) => `<a class="btn s sm" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ${si('ext')}</a>`;
const ocard = (o, cls = '') => `<article class="card ocard ${cls}"${o.c ? ` style="--lc:${o.c}"` : ''}><div class="och">${o.mono ? `<span class="omono" aria-hidden="true">${esc(o.mono)}</span>` : ''}<div><h3>${esc(o.n)}</h3>${o.t ? `<p class="ot">${esc(o.t)}</p>` : ''}</div></div>${o.d ? `<p>${o.d}</p>` : ''}${o.l ? `<ul class="olist">${o.l.map(x => `<li>${si('check')}<span>${x}</span></li>`).join('')}</ul>` : ''}${o.soon ? '<span class="soon">Coming soon</span>' : `<div class="row">${(o.u || []).map(([u, t]) => lnk(u, t)).join('')}<button class="btn sm pio" data-shareitem="${esc(o.n)}" data-share="${esc(o.n)}">${si('share')}<span>Pass it on</span></button></div>`}</article>`;
const ADULT = [
  { n: 'Free Level 3 courses', t: 'Free Courses for Jobs, from the government', mono: 'L3', c: '#13858D', d: 'A free Level 3 qualification (the same level as A Levels) in subjects employers need.', l: ['Aged 19 or over', 'Earning below £25,750 a year, or unemployed', 'No course fee; help with childcare and travel may be available', 'Some areas have slightly different rules: check with the college'], u: [['https://www.gov.uk/free-courses-for-jobs', 'Check and find a course']] },
  { n: 'Skills Bootcamps', t: 'Free, flexible courses up to 16 weeks', mono: 'SB', c: '#4F52E0', d: 'Short courses in the skills employers are looking for: in a classroom, online, on the job or a mix.', l: ['Aged 19 or over and living in England', 'Employed, self-employed or unemployed', 'Free when you take it yourself (not through your employer)', 'You can keep claiming Universal Credit while you study', 'You’re offered a job interview at the end'], u: [['https://jobhelp.campaign.gov.uk/skills-bootcamps/', 'Find a Skills Bootcamp']] },
  { n: 'Luton Adult Learning', t: 'Luton Adult & Community Learning, part of Luton Council', mono: 'LA', c: '#D23F5C', d: 'Courses for adults across Luton, including Childcare, Customer Service, English, Maths & ICT, Family Learning, Mental Health First Aid, Passport to Employment, Supporting in Schools and Volunteering, plus apprenticeships with local employers.', l: ['Phone 01582 490033', 'Email info@lutonacl.ac.uk'], u: [['https://www.lutonacl.ac.uk/find-a-course', 'Find a course']] },
  { n: 'Barnfield College', t: CD.COLS.find(c => c.id === 'barn')?.t || 'Further education college', mono: 'BC', c: '#2E7CD6', d: 'T Levels, BTECs, A Levels, apprenticeships and foundation studies. Each course has its own entry rules.', u: [['https://www.barnfield.ac.uk/', 'Barnfield College']] },
  { n: 'University of Bedfordshire', t: 'Degrees in Luton town centre', mono: 'UB', c: '#A93FCB', d: 'Including nursing, teaching, computing, business, law, media and art.', u: [['https://www.beds.ac.uk/', 'University of Bedfordshire']] },
  { n: 'National Careers Service', t: 'Free careers advice for adults in England', mono: 'NC', c: '#16865F', l: ['For anyone 18 or over living in England', 'Phone 0800 072 0288, Monday to Friday, 8am to 6pm', 'Course finder for free courses near you'], u: [['https://nationalcareers.service.gov.uk/contact-us', 'Contact an adviser']] }];
const PROV_BY = { health: ['bhft', 'nhs'], science: ['uob'], education: ['ctg', 'git'], law: ['police'], public: ['police', 'council'], tech: ['lla', 'uob'], sport: ['active'], business: ['lla', 'council'], social: ['uob'], engineering: ['cbc', 'barn'], trades: ['cbc', 'barn'], hosp: ['lla', 'lal'], creative: ['uob'], media: ['uob'], languages: ['uob'] };
regTool('cl_find', { route: 'careers', t: 'Career finder', d: 'Three quick questions. You’ll get careers to look at, how to get in, and free courses in and around Luton.', icon: 'book', done: 'Here’s where they could go',
  qs: [q1('int', 'What are they interested in?', CD.INTERESTS.map(([k, t]) => [k, t]), { multi: true, limit: 3 }), q1('lvl', 'Where are they now?', [['none', 'No qualifications yet'], ['l2', 'GCSEs or Level 2'], ['l3', 'A Levels or Level 3'], ['deg', 'A degree or higher']]), q1('age', 'How old are they?', [['y', '16 to 18'], ['a', '19 or over']])],
  res: a => { const ints = (a.int || []).length ? a.int : ['help'], areas = [...new Set(ints.flatMap(k => (CD.INTERESTS.find(i => i[0] === k) || [, , []])[2]))];
    const jobs = CD.CAREERS.filter(c => areas.includes(c[2])), pick = areas.flatMap(ar => jobs.filter(c => c[2] === ar).slice(0, 3)).slice(0, 9);
    const SAL = CD.SAL || {}, NLW = 12.71, top = pick[0], young = a.age === 'y';
    const pay = c => { const s = SAL[c[0]]; if (!s) return null; const hrs = +(String(s[3]).match(/\d+/) || [0])[0], st = s[1] ? +s[1].replace(/\D/g, '') : 0;
      const low = st && hrs && st < NLW * hrs * 52; return { url: 'https://nationalcareers.service.gov.uk/job-profiles/' + s[0], start: s[1] && !low ? s[1] : null, exp: s[2], hrs: s[3], low }; };
    const prov = [...new Set(areas.flatMap(ar => PROV_BY[ar] || []))].slice(0, 5).map(k => CD.PROV[k]).filter(Boolean);
    const apr = top ? top[5] : '';
    const next = young ? [
      a.lvl === 'l3' || a.lvl === 'deg' ? `Look at degree and higher apprenticeships${top ? ' for ' + top[1].toLowerCase() : ''}: ${apr || 'search Find an apprenticeship'}. Apply from the autumn of Year 13; many close by spring.` : a.lvl === 'l2' ? 'Pick a Level 3 course for September: A Levels at Luton Sixth Form College, or T Levels and BTECs at Barnfield or Central Bedfordshire College. Study programmes are free for 16 to 18 year olds. Check the entry grades under Colleges & sixth forms.' : 'Start with a Level 1 or 2 course at Barnfield College or Central Bedfordshire College. They’re free for 16 to 18 year olds and include English and maths. The college can run a short assessment to find the right level.',
      `Search apprenticeships near Luton on GOV.UK Find an apprenticeship${top ? ' (try “' + top[1].toLowerCase() + '”)' : ''}. Apprentices are paid at least £8.00 an hour from April 2026, and every apprenticeship is a real job with training.`,
      `Get some experience to put on applications: volunteering, a work experience week or a T Level placement${prov[0] ? ', for example with ' + prov[0][0] : ''}. Even a few hours shows interest.`]
    : [
      a.lvl === 'none' ? 'Start with free English, maths and work-ready courses at Luton Adult Learning (01582 490033 or info@lutonacl.ac.uk). They will assess the right level first.' : a.lvl === 'l2' ? 'Check for a free Level 3 course (Free Courses for Jobs): aged 19 or over and earning under £25,750 a year, or unemployed.' : 'Try a free Skills Bootcamp: up to 16 weeks, in a classroom or online, with a job interview at the end. You can keep claiming Universal Credit while you study.',
      `Apprenticeships are open to adults too, including people who already have a degree in a different subject. ${apr ? 'For ' + (top ? top[1].toLowerCase() : 'this') + ': ' + apr : 'Search GOV.UK Find an apprenticeship.'}`,
      'Book a free chat with a National Careers Service adviser: 0800 072 0288, Monday to Friday, 8am to 6pm. They can help with a CV, applications and interviews.'];
    const card = c => { const p = pay(c); return `<div class="cf"><b>${esc(c[1])}</b><span class="tag">${esc((CD.AREAS[c[2]] || [c[2]])[0])}</span><p>${esc(c[3])}</p>
      ${p ? `<p class="cfpay">${p.start ? `<span><small>Starting</small><b>${esc(p.start)}</b></span>` : `<span><small>Starting</small><b>${p.low ? 'From the minimum wage' : 'Varies'}</b></span>`}${p.exp ? `<span><small>Experienced</small><b>${esc(p.exp)}</b></span>` : ''}<span><small>Hours a week</small><b>${esc(p.hrs)}</b></span></p>` : ''}
      <dl><dt>Degree</dt><dd>${esc(c[4] || '-')}</dd><dt>Apprenticeship</dt><dd>${esc(c[5] || '-')}</dd></dl>
      <a class="cfmore" href="${p ? esc(p.url) : 'https://nationalcareers.service.gov.uk/explore-careers'}" target="_blank" rel="noopener">${p ? 'Full job profile' : 'Explore careers'}: National Careers Service</a></div>`; };
    const payTxt = c => { const p = pay(c); return p ? ` (${p.start ? 'starting ' + p.start : 'starting pay varies'}${p.exp ? ', experienced ' + p.exp : ''})` : ''; };
    return { h: 'Careers to look at', html: `<div class="cfnext"><h3>Your next 3 steps</h3><ol>${next.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
      <div class="cfgrid">${pick.map(card).join('')}</div>
      <p class="note" style="margin-top:8px">Pay is the typical figure from each National Careers Service job profile (checked 24 Nov 2026). It varies by employer and area. Nobody aged 21 or over can be paid less than the National Living Wage (£12.71 an hour from April 2026).</p>
      ${prov.length ? `<h3 style="margin-top:14px">Local places to start</h3><div class="row">${prov.map(p => lnk(p[2], p[0])).join('')}</div>` : ''}
      <p class="passon" style="margin-top:14px">${si('share')}<span><b>Pass it on.</b> Know a young person, parent or job seeker who’d find this useful? Share these results or send them the career finder.</span></p>`,
      copy: `Your next 3 steps:\n${next.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nCareers to look at:\n${pick.map(c => `- ${c[1]}${payTxt(c)}`).join('\n')}\n\nPay from the National Careers Service job profiles, checked 24 Nov 2026. Find more at https://nationalcareers.service.gov.uk/`, print: true,
      share: 'Try the career finder on the Luton Community Hub: three questions, then careers with pay, routes in, free local courses and your next 3 steps.' }; } });
const cTabs = [['find', 'Career finder'], ['adult', 'Free courses for adults'], ['col', 'Colleges & sixth forms'], ['appr', 'Apprenticeships'], ['help', 'Job help & English']];
V.careers = () => `<div class="wrap fpage cpage">${back('home', 'Home', 'Careers & Learning')}<div class="sec-h"><div><h1>Careers & Learning</h1><p class="lede">Help the people you support find their next step: careers, free courses, apprenticeships and job help, in and around Luton.</p></div></div>
  <div class="ftabs" role="tablist">${cTabs.map(([k, t], i) => `<button role="tab" class="${i ? '' : 'on'}" aria-selected="${!i}" data-ftab="${k}">${t}</button>`).join('')}</div>
  <div data-fpan="find">${tCard('cl_find')}</div>
  <div data-fpan="adult" hidden><div class="grid">${ADULT.map(o => ocard(o)).join('')}</div>${CHK}</div>
  <div data-fpan="col" hidden><div class="grid">${CD.COLS.map(c => ocard({ n: c.n, t: c.t, mono: c.n.split(/\s+/).map(w => w[0]).join('').slice(0, 2), c: '#2E7CD6', d: esc(c.o.join(' · ')), l: c.e.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).concat(c.s.map(esc)), u: [[c.u, 'Courses and how to apply']] })).join('')}</div>
    <h2 style="margin-top:18px">Which route fits?</h2><div class="grid">${CD.ROUTES.map(r => `<article class="card ocard"><h3>${esc(r[0])}</h3><p class="ot">${esc(r[1])}</p><p><b>Good if:</b> ${esc(r[2])}</p><p>${esc(r[3])}</p>${r[5] === 'appr' ? `<p class="lchk">Pay rates: <a href="https://www.gov.uk/national-minimum-wage-rates" target="_blank" rel="noopener">GOV.UK national minimum wage rates</a>. Last checked 24 Nov 2026.</p>` : ''}<p class="note">Leads to: ${esc(r[4])}</p></article>`).join('')}</div>${CHK}</div>
  <div data-fpan="appr" hidden><p class="passon">${si('share')}<span>Apprenticeships are a real job with training, for any age from 16. ${esc((CD.ROUTES.find(r => r[5] === 'appr') || [])[3] || '')}</span><a class="lchk" href="https://www.gov.uk/national-minimum-wage-rates" target="_blank" rel="noopener">GOV.UK source · last checked 24 Nov 2026</a></p><div class="grid">${['lal', 'cbc', 'barn', 'bhft', 'lla', 'police', 'active', 'council'].map(k => CD.PROV[k]).filter(Boolean).map(p => ocard({ n: p[0], d: esc(p[1]), mono: p[0].split(/\s+/).map(w => w[0]).join('').slice(0, 2), c: '#13858D', u: [[p[2], 'See apprenticeships']] })).join('')}
    ${ocard({ n: 'Find an apprenticeship', t: 'GOV.UK', mono: 'GOV', c: '#454459', d: 'Search apprenticeship vacancies across England.', u: [['https://www.findapprenticeship.service.gov.uk/', 'Search vacancies']] })}</div>${CHK}</div>
  <div data-fpan="help" hidden><div class="grid">
    ${ocard({ n: 'National Careers Service', t: 'Free advice for adults', mono: 'NC', c: '#16865F', d: 'Advice on choosing a career, courses, CVs, applications and interviews.', l: ['18 or over, living in England', 'Phone 0800 072 0288, Monday to Friday, 8am to 6pm'], u: [['https://nationalcareers.service.gov.uk/contact-us', 'Contact an adviser']] })}
    ${ocard({ n: 'Jobcentre Plus', t: 'Work coaches, job search and benefits', mono: 'JC', c: '#454459', d: 'Help to look for work, and support while you do.', u: [['https://www.gov.uk/contact-jobcentre-plus', 'Contact Jobcentre Plus']] })}
    ${ocard({ n: 'English classes (ESOL)', t: 'Luton Adult Learning', mono: 'EN', c: '#D23F5C', d: 'English for speakers of other languages, from Pre-entry for beginners up to Level 2. Everyone starts with a short assessment with a teacher so they join the right level.', l: ['Can be free for people on certain benefits who are looking for work (they must be named on the paperwork)', 'Free for asylum seekers who have been in the UK for 6 months', 'Free if earning under £26,800 a year (bring wage slips)', 'Otherwise a fee per term, which can be paid in instalments', 'Book the assessment: info@lutonacl.ac.uk or 01582 490033'], u: [['https://www.lutonacl.ac.uk/find-a-course/esol.html', 'ESOL at Luton Adult Learning']] })}
  </div>${CHK}</div>
  ${addBar('opp', 'an opportunity').replace('class="addbar"', 'class="addbar passadd"').replace('Know something that should be here?</b>', 'Know a course, apprenticeship or job that should be here? <span class="addit">Add it</span></b>')}<p class="note">Organisations can add opportunities. We check every one before it goes up.</p></div>`;

/* =====================================================================
   FREE FKIT & SOFTWARE (owner 24 Nov): free furniture and equipment, donated and discounted software,
   and a "What can we get?" checker. Facts last checked 24 Nov 2026 on each provider's own pages.
   ===================================================================== */
const FKIT = [
  { n: 'Warp It', t: 'Free surplus furniture and equipment', mono: 'WI', c: '#16865F', d: 'NHS trusts, universities and big organisations give away what they no longer need: furniture, IT, sports and play equipment, tools, stationery and more.', l: ['No cost to register or use for charities and schools', 'Also open to CICs, social enterprises and other not-for-profits', 'Sign-up takes under 5 minutes, then they approve you'], u: [['https://www.warp-it.co.uk/charities', 'Join Warp It']] },
  { n: 'Collecteco', t: 'Office furniture and equipment from companies', mono: 'CE', c: '#2E7CD6', d: 'Collects surplus furniture, equipment and materials from companies and donates them to good causes. The company giving them pays for the work.', l: ['Goes to charities, schools, NHS trusts and other not-for-profits'], u: [['https://ukgbc.org/resources/collecteco/', 'About Collecteco']] },
  { n: 'Globechain', t: 'Reuse marketplace', mono: 'GC', c: '#DD6428', d: 'Free new and pre-loved items from businesses, for nonprofits and communities.', l: ['Check their site for any fees and collection details before you claim'], u: [['https://www.globechain.com/', 'Globechain']] },
  { n: 'Luton reuse shops', t: 'Luton Council with SUEZ, at the Tidy Tips', mono: 'LR', c: '#13858D', d: 'Pre-loved clothes, electricals, books, toys and household goods. Bikes go to schools and residents in need. Profits go into a local fund for community groups and charities.', l: ['Eaton Green Road, LU2 9RT: Wednesday to Sunday, 10am to 4pm', 'Progress Way, LU4 9TR: Monday, Tuesday, Friday, Saturday and Sunday, 10am to 4pm', 'No pedestrian access'], u: [['https://www.luton.gov.uk/news/2026/new-reuse-shops-open-lutons-recycling-centres', 'Luton Council']] },
  { n: 'Surplus Share', t: 'Food businesses share surplus food with local organisations', mono: 'SS', c: '#A93FCB', soon: 1 },
  { n: 'Pass It On', t: 'Residents give away and ask for items, matched safely', mono: 'PO', c: '#A93FCB', soon: 1 }];
const FSOFT = [
  { id: 'msft', n: 'Microsoft for nonprofits', t: 'Microsoft 365', mono: 'MS', c: '#2E7CD6', d: 'The free Business Premium and Office 365 E1 grants were retired in 2025 (at each charity’s first renewal from 1 July 2025).', l: ['Up to 300 free Microsoft 365 Business Basic licences', 'Up to 75% off Business Premium and Office 365 E1', 'For registered charities (including churches registered with the regulator) with a non-discrimination policy'], u: [['https://www.microsoft.com/en-gb/microsoft-365/nonprofit/', 'Microsoft for nonprofits']] },
  { id: 'goog', n: 'Google for Nonprofits', t: 'Google tools for charities', mono: 'G', c: '#16865F', d: 'Free Google tools for registered charities. What’s on offer can vary by country: you see it once your account is set up.', l: ['Must be a registered charity, checked by Goodstack', 'Not for schools, universities, government or hospitals (their charitable arms can apply)'], u: [['https://www.google.com/nonprofits/', 'Google for Nonprofits']] },
  { id: 'canva', n: 'Canva for Nonprofits', t: 'Canva Teams premium features, free', mono: 'C', c: '#A93FCB', d: 'All the premium features of Canva Teams at no cost. Apply, and Canva checks you’re eligible.', u: [['https://www.canva.com/canva-for-nonprofits/', 'Apply to Canva']] },
  { id: 'cdx', n: 'Charity Digital', t: 'Donated and discounted tech for charities', mono: 'CD', c: '#DD6428', d: 'A marketplace of software for charities. Examples: Adobe Express (up to 50 free licences) and monday.com (10 free seats). Check each product’s eligibility on their site.', u: [['https://charitydigital.org.uk/products', 'Browse products']] }];
const FKT = [['reg', 'A registered charity or CIO'], ['faith', 'A church, mosque, temple or gurdwara that’s a registered charity'], ['faithn', 'A faith group that isn’t a registered charity'], ['cic', 'A CIC or social enterprise'], ['school', 'A school or academy'], ['group', 'A community group (not registered)']];
const FKR = { reg: { msft: 'y', goog: 'y', canva: 'y', cdx: 'y', warp: 'y', coll: 'y' }, faith: { msft: 'y', goog: 'y', canva: 'c', cdx: 'y', warp: 'y', coll: 'y' }, faithn: { msft: 'n', goog: 'n', canva: 'c', cdx: 'c', warp: 'c', coll: 'c' }, cic: { msft: 'n', goog: 'n', canva: 'c', cdx: 'c', warp: 'y', coll: 'c' }, school: { msft: 'n', goog: 'n', canva: 'n', cdx: 'n', warp: 'y', coll: 'y' }, group: { msft: 'n', goog: 'n', canva: 'c', cdx: 'c', warp: 'c', coll: 'c' } };
const FKN = { warp: 'Warp It (free furniture and equipment)', coll: 'Collecteco', msft: 'Microsoft for nonprofits', goog: 'Google for Nonprofits', canva: 'Canva for Nonprofits', cdx: 'Charity Digital' };
regTool('fk_check', { route: 'freekit', t: 'What can we get?', d: 'Pick what kind of organisation you are. We’ll show which free kit and software offers you can likely apply for.', icon: 'building', done: 'Here’s what you can likely get',
  qs: [q1('org', 'What kind of organisation are you?', FKT)],
  res: a => { const r = FKR[a.org] || FKR.group, g = v => Object.keys(r).filter(k => r[k] === v);
    const box = (v, h) => g(v).length ? `<h3 style="margin-top:12px">${h}</h3>${listItems(g(v), k => `<li>${esc(FKN[k])}</li>`)}` : '';
    return { h: 'Your free kit and software', html: box('y', 'You can likely apply') + box('c', 'Check with them first') + box('n', 'Not usually open to you') + (a.org === 'school' ? '<p class="note">Schools: ask suppliers about education pricing. A school’s PTA or foundation that’s a registered charity may be able to apply for the charity offers.</p>' : '') + (['faithn', 'group'].includes(a.org) ? '<p class="note">Many offers need charity registration. The Charity Commission site explains how to register.</p>' : '') + CHK,
      copy: `You can likely apply: ${g('y').map(k => FKN[k]).join(', ') || 'none'}. Check first: ${g('c').map(k => FKN[k]).join(', ') || 'none'}.` }; } });
V.freekit = () => `<div class="wrap fpage">${back('home', 'Home', 'Free Kit & Software')}<div class="sec-h"><div><h1>Free Kit & Software</h1><p class="lede">Save money on furniture, equipment and software. Most of these are free for charities and schools.</p></div></div>
  <div class="ftabs" role="tablist">${[['kit', 'Free kit'], ['soft', 'Software'], ['chk', 'What can we get?']].map(([k, t], i) => `<button role="tab" class="${i ? '' : 'on'}" aria-selected="${!i}" data-ftab="${k}">${t}</button>`).join('')}</div>
  <div data-fpan="kit"><div class="grid">${FKIT.map(o => ocard(o)).join('')}</div>${CHK}</div>
  <div data-fpan="soft" hidden><div class="grid">${FSOFT.map(o => ocard(o)).join('')}</div>${CHK}</div>
  <div data-fpan="chk" hidden>${tCard('fk_check')}</div>
  ${addBar('kit', 'an offer').replace('class="addbar"', 'class="addbar passadd"').replace('Know something that should be here?</b>', 'Know something that should be here? <span class="addit">Add it</span></b>')}</div>`;
L.after.push(r => { if (r.v !== 'discounts') return; const w = $('#main > .wrap'); if (!w || $('.fklink', w)) return; const h = $('.passon', w) || $('h1', w);
  h?.insertAdjacentHTML('afterend', `<a class="fklink" href="#freekit">${tic('freekit', 'ti sm')}<span><b>Free Kit & Software</b><small>Free furniture, equipment and donated software for charities and schools</small></span>${si('chev')}</a>`); });
/* two new lines on the landing page */
L.after.push(r => { const lp = $('#main .landing .lpchips'); if (!lp || $('[data-lpnew]', lp)) return;
  lp.insertAdjacentHTML('beforeend', `<a class="lpchip" role="listitem" href="#careers" data-lpnew>${tic('careers', 'ti sm')}<b>Careers &amp; courses</b></a><a class="lpchip" role="listitem" href="#freekit" data-lpnew>${tic('freekit', 'ti sm')}<b>Free kit &amp; software</b></a>`); });
['careers', 'freekit'].forEach(k => { if (!PEOPLE_PAGES.includes(k) && k === 'careers') PEOPLE_PAGES.push(k); });
PASS.careers = 'Pass these on to anyone looking for work, a course or a change of career.';

/* =====================================================================
   LOGO TILES (owner 24 Nov): every listing card with a logo gets a soft wash of the logo's main colour;
   mostly-white logos sit on a dark tile, mostly-black ones on a plain white tile; no logo = a tint of the
   section colour. Colours worked out once per logo in the browser and kept on the device.
   ===================================================================== */
const LCOL = store.get('logocol6', {}) || {};
const logoColour = img => new Promise(res => { let key = img.currentSrc || img.src; if (!key) return res(null);
  if (key.includes('/lgd/')) { key = key.replace('/lgd/', '/lg/'); const im2 = new Image(); im2.src = key; img = im2; } /* colours always come from the normal (light-background) logo */
  if (LCOL[key]) return res(LCOL[key]);
  const go = () => { try { const n = 40, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data;
    let w = 0, k = 0, tot = 0; const bins = {}; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 120) continue; tot++; const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mn > 225) { w++; continue; } if (mx < 45) { k++; continue; } if (mx - mn < 28) { mx > 140 ? w += .5 : k += .5; continue; } const q = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5); const o = bins[q] || (bins[q] = [0, 0, 0, 0]); o[0] += r; o[1] += g; o[2] += b; o[3]++; }
    if (!tot) return res(null); const satOf = o => { const r = o[0] / o[3], g = o[1] / o[3], b = o[2] / o[3]; return Math.max(r, g, b) - Math.min(r, g, b); }, big = (l => l.length ? l : Object.values(bins).filter(o => o[3] > tot * .04))(Object.values(bins).filter(o => o[3] > tot * .08)), best = big.length ? ((big.filter(o => satOf(o) > 40).length ? big.filter(o => satOf(o) > 40) : big).sort((a, b) => b[3] - a[3])[0]) : null, col = best ? '#' + [0, 1, 2].map(j => Math.round(best[j] / best[3]).toString(16).padStart(2, '0')).join('') : null;
    /* pale outline test (owner 29 Nov): if most of the logo's outer edge is white/near-white it would vanish on a pale card */
    let ed = 0, pl = 0; const A = (x, y) => x < 0 || y < 0 || x >= n || y >= n ? 0 : d[(y * n + x) * 4 + 3];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (d[i + 3] < 120) continue; if (A(x + 1, y) >= 120 && A(x - 1, y) >= 120 && A(x, y + 1) >= 120 && A(x, y - 1) >= 120) continue;
      ed++; const r = d[i], g = d[i + 1], b = d[i + 2]; if ((.2126 * r + .7152 * g + .0722 * b) / 255 > .85 && Math.max(r, g, b) - Math.min(r, g, b) < 40) pl++; }
    const pale = ed > 0 && pl / ed > .6;
    const kind = col ? 'col' : pale ? 'white' : 'black', v = { kind, col, pale }; LCOL[key] = v; store.set('logocol6', LCOL); res(v); } catch (e) { res(null); } };
  img.complete && img.naturalWidth ? go() : img.addEventListener('load', go, { once: true }); });
/* hand-picked card tinges where the automatic pick isn't the logo's best contrast colour (owner 29 Nov) */
const TINT_PICK = { 'chiltern-academy': '#4f9e4b' };
const CARDSEL = '#main .card, #main .dcard, #main .ocard, #main .dlcard, #main .orgcard, #main .lcard, #main .vcard, #main .fcard, #main .dealcard, #main .orghead';
const tintCards = () => { $$(CARDSEL).forEach(cd => { if (cd.dataset.lt) return; cd.dataset.lt = 1; cd.classList.add('ltint'); const img = cd.querySelector('img:not(.ti):not([aria-hidden="true"])');
  if (!img) { if (!cd.style.getPropertyValue('--lc')) cd.style.setProperty('--lc', getComputedStyle(cd).getPropertyValue('--sec').trim() || 'var(--blue)'); return; }
  logoColour(img).then(v => { if (!v) return; const box = img.closest('.logo, .dlogo, .olg, .mono, figure, span, div') || img.parentElement; box.classList.add('lgbox', 'lg-' + v.kind); const sl = ((img.getAttribute('src') || '').match(/lgd?\/([a-z0-9-]+)\.webp/) || [])[1], tc = TINT_PICK[sl] || v.col; if (tc) cd.style.setProperty('--lc', tc); else cd.classList.add('ln-' + v.kind); if (v.pale) cd.classList.add('ln-pale'); }); }); };
L.after.push(() => { requestAnimationFrame(tintCards); setTimeout(tintCards, 600); });
/* loaded images drop the loading shimmer (it showed as a grey box behind transparent logos); org page logo gets the same white/black check */
const imgOk = e => { const t = e.target; if (t && t.tagName === 'IMG') t.dataset.ok = 1; };
document.addEventListener('load', imgOk, true); document.addEventListener('error', imgOk, true);
const markImgs = () => { $$('img[loading=lazy]:not([data-ok])').forEach(i => { if (i.complete) i.dataset.ok = 1; }); $$('img.pg-logo:not([data-lk])').forEach(i => { i.dataset.lk = 1; logoColour(i).then(v => { if (v && v.kind !== 'col') i.classList.add('lg-' + v.kind); }); }); };
L.after.push(() => { requestAnimationFrame(markImgs); setTimeout(markImgs, 600); });
/* DARK-MODE LOGOS (owner 29 Nov): any lg/<slug>.webp whose logo has an on-dark version in the library (window.LOGOD, built by
   hub_logos.py into lgd/<slug>.webp) shows that version while the theme is dark, and the normal one again in light. */
const LGD = new Set(window.HUB_LOGO_SWAP ? (window.LOGOD || []) : []) /* swap switched off (owner 29 Nov): dark mode shows the normal logo on a white tile */, LGRE = /(^|\/)(lgd?)\/([a-z0-9-]+)\.webp(\?.*)?$/;
const lgdSwap = root => { const dark = document.documentElement.dataset.theme === 'dark';
  (root && root.querySelectorAll ? root : document).querySelectorAll('img[src*="lg/"],img[src*="lgd/"]').forEach(i => { const src = i.getAttribute('src') || '', m = src.match(LGRE); if (!m || !LGD.has(m[3])) return;
    i.dataset.lgd = 1; const want = dark ? 'lgd' : 'lg'; if (m[2] !== want) i.setAttribute('src', src.slice(0, m.index + m[1].length) + want + '/' + m[3] + '.webp' + (m[4] || '')); }); };
L.after.push(() => lgdSwap());
try { new MutationObserver(() => lgdSwap()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.tagName === 'IMG') lgdSwap(n.parentNode); else if (n.querySelector && n.querySelector('img')) lgdSwap(n); } }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
lgdSwap();
document.addEventListener('click', e => { if (e.target.closest('[data-ftab],.chip,[data-ctype]')) setTimeout(tintCards, 60); });


/* =====================================================================
   WHAT YOU LEGALLY NEED (owner 24 Nov): the policy library questionnaire now gives the whole list:
   policies, checks, registrations, insurance, training, records. Each item: why, legal or good practice,
   how often, official link, matching template, tick saved to the account. Checked 24 Nov 2026. Not legal advice.
   ===================================================================== */
const LG_GROUPS = [['pol', 'Policies'], ['chk', 'Checks & vetting'], ['reg', 'Registrations'], ['ins', 'Insurance'], ['trn', 'Training'], ['rec', 'Records & reviews']];
const LG_ORG = [['charity', 'Registered charity or CIO'], ['cic', 'CIC or social enterprise'], ['school', 'School or academy'], ['faith', 'Place of worship'], ['group', 'Community group (not registered)']];
const LG_DO = [['kids', 'We work with children (under 18)'], ['adults', 'We work with adults who may be at risk'], ['vols', 'We have volunteers'], ['food', 'We cook, serve or hand out food'], ['premises', 'We run a building or venue'], ['data', 'We keep people’s personal details'], ['fund', 'We fundraise or claim Gift Aid'], ['act', 'We run trips, sports or events'], ['care8', 'We look after children under 8 for 2 hours or more a day']];
/* [id, group, title, test(a), 'law'|'reg'|'good', why, how often, link, template] */
const LG_EXTRA = [
  ['dsl', 'chk', 'A named safeguarding lead', a => a.kids || a.adults || a.school, 'reg', 'Someone everyone knows to go to with a worry. Schools must have a designated safeguarding lead under Keeping Children Safe in Education; charities are expected to have one.', 'Check the name and contact details are up to date each year', 'https://www.gov.uk/government/publications/keeping-children-safe-in-education--2', 'safeguarding'],
  ['saferrec', 'chk', 'Safer recruitment', a => a.kids || a.adults, a => a.school ? 'law' : 'good', 'References, ID checks and the right questions at interview stop unsuitable people getting into roles with children or adults at risk. Schools must follow the safer recruitment part of Keeping Children Safe in Education.', 'Every time you recruit', 'https://www.gov.uk/government/publications/keeping-children-safe-in-education--2', ''],
  ['rtw', 'chk', 'Right to work checks', a => a.staff !== '0', 'law', 'You must check someone is allowed to work in the UK before you employ them. Employing someone without the right check can mean a civil penalty.', 'Before each person starts; again when time-limited permission runs out', 'https://www.gov.uk/check-job-applicant-right-to-work', ''],
  ['ofsted', 'reg', 'Register with Ofsted', a => a.care8, 'law', 'If you care for a child for two hours or more in a day, you must register. Some activity-only settings are exempt, so check the exemptions.', 'Once, then keep your registration and inspections up to date', 'https://www.gov.uk/guidance/providing-childcare-and-the-2-hour-rule', ''],
  ['ccreturn', 'reg', 'Charity Commission annual return', a => a.org === 'charity', 'law', 'Registered charities in England and Wales must send an annual return (or report income and spending) within 10 months of their year end. Over £25,000 income, you also send your trustees’ report and accounts. Thresholds are changing for years ending on or after 30 September 2026.', 'Every year, within 10 months of your year end', 'https://www.gov.uk/guidance/prepare-a-charity-annual-return', 'reserves'],
  ['ten', 'reg', 'Temporary Event Notice for alcohol, entertainment or late food', a => a.act, 'law', 'Needed to sell alcohol, put on entertainment or serve hot food and drink between 11pm and 5am somewhere without a licence. Under 500 people, up to 7 days, £21, sent to the council at least 10 clear working days before.', 'For each event that needs one', 'https://www.gov.uk/temporary-events-notice', ''],
  ['elins2', 'ins', 'Employers’ liability insurance', a => a.staff !== '0', 'law', 'Required as soon as you employ someone (unless they’re only close family). At least £5 million cover from an authorised insurer. Not having it can mean a fine of £2,500 a day, and you must show the certificate where staff can see it.', 'Renew every year and put up the new certificate', 'https://www.gov.uk/employers-liability-insurance', ''],
  ['plins', 'ins', 'Public liability insurance', a => a.premises || a.act || a.vols, 'good', 'Not a legal requirement, but covers you if a visitor is hurt or their property is damaged. Venues and councils often ask for it before you book or hold an event.', 'Every year, and check the cover before big events', '', ''],
  ['sgtrain', 'trn', 'Safeguarding training', a => a.kids || a.adults || a.school, 'reg', 'Everyone working with children or adults at risk should know the signs and what to do. Schools follow the training rules in Keeping Children Safe in Education.', 'At induction, then refreshed regularly', 'https://www.gov.uk/government/publications/keeping-children-safe-in-education--2', 'safeguarding'],
  ['foodtrain', 'trn', 'Food hygiene training', a => a.food, 'law', 'People handling food must be supervised and trained in food hygiene suitable for what they do. A certificate isn’t required by law, but it’s the easiest way to show it.', 'At induction; many groups refresh every 3 years', 'https://www.gov.uk/food-business-registration', 'foodsafety'],
  ['fra', 'rec', 'Fire risk assessment', a => a.premises, 'law', 'Whoever is in control of a building the public use must carry out a fire risk assessment and keep it under review.', 'Review regularly, and after any changes to the building or how it’s used', 'https://www.gov.uk/workplace-fire-safety-your-responsibilities', 'riskassess'],
  ['polreview', 'rec', 'Review your policies', a => true, 'good', 'Policies only protect you if they match what you really do. Put a review date on each one.', 'Every year, and after any serious incident', '', '']];
const LG_MOVE = { dbs: 'chk', icofee: 'reg', foodreg: 'reg', elinsurance: null, giftaid: 'rec', riskassess: 'rec' };
const LG_FREQ = { safeguarding: 'Review every year', dbs: 'DBS checks have no expiry date: decide when to recheck, or use the DBS Update Service', dataprotection: 'Review every year; log breaches as they happen', icofee: 'Every year, unless you’re exempt', riskassess: 'Review regularly and before each event', hspolicy: 'Review every year', foodreg: 'Once, at least 28 days before you start; update the council if things change', foodsafety: 'Keep up to date as your menu changes', giftaid: 'Keep records for each claim' };
const lgItems = a => { const P = window.POLICY, pa = { type: { charity: 'charity', cic: 'cic', school: 'school', faith: 'mosque', group: 'group' }[a.org] || 'group', charity: a.org === 'charity', kids: a.kids, adults: a.adults, vols: a.vols, staff: a.staff !== '0', staff5: a.staff === 'm', food: a.food, events: a.act, data: a.data, premises: a.premises, fund: a.fund, giftaid: a.fund, social: true };
  const out = []; (P ? P.requiredFor(pa) : []).forEach(r => { if (LG_MOVE[r[0]] === null) return; out.push({ id: r[0], g: LG_MOVE[r[0]] || 'pol', t: r[1], lv: r[3], why: r[4], freq: LG_FREQ[r[0]] || 'Review every year', link: (r[7] || [])[0] || '', tpl: P.TPL[r[0]] ? r[0] : ((r[8] || []).find(x => P.TPL[x]) || '') }); });
  LG_EXTRA.forEach(x => { if (!x[3](a)) return; out.push({ id: x[0], g: x[1], t: x[2], lv: typeof x[4] === 'function' ? x[4](a) : x[4], why: x[5], freq: x[6], link: x[7], tpl: P && P.TPL[x[8]] ? x[8] : '' }); });
  return out; };
const LGL = { law: ['Legal requirement', 'law'], reg: ['Regulator expects it', 'reg'], good: ['Good practice', 'good'] };
const lgAns = a => { const d = a.does || []; return { org: a.org || 'group', staff: a.staff || '0', school: a.org === 'school', ...Object.fromEntries(LG_DO.map(([k]) => [k, d.includes(k)])) }; };
regTool('lg_need', { route: 'policies', t: 'What you legally need', d: 'A few taps about your organisation. You’ll get the full list: policies, checks, registrations, insurance, training and records, with why each matters.', icon: 'shield', done: 'Here’s what you need',
  qs: [q1('org', 'What are you?', LG_ORG), q1('staff', 'Do you have paid staff?', [['0', 'No paid staff'], ['s', '1 to 4 people'], ['m', '5 or more']]), q1('does', 'Which of these apply to you?', LG_DO, { multi: true })],
  res: a => { const it = lgItems(lgAns(a)), tk = store.get('legalticks', {}) || {}, done = it.filter(x => tk[x.id]).length;
    return { h: `${it.length} things to have in place`, html: `<div class="lgprog"><b>${done} of ${it.length} done</b><i style="--p:${it.length ? done / it.length * 100 : 0}%"></i></div>
      ${LG_GROUPS.map(([g, gt]) => { const l = it.filter(x => x.g === g); return l.length ? `<h3 class="lgh">${gt}</h3><ul class="lglist">${l.map(x => `<li class="lgi${tk[x.id] ? ' done' : ''}"><label class="lgck"><input type="checkbox" data-lgtick="${x.id}" ${tk[x.id] ? 'checked' : ''}><span class="box" aria-hidden="true">${si('check')}</span><b>${esc(x.t)}</b></label><span class="lgtag ${LGL[x.lv][1]}">${LGL[x.lv][0]}</span>
        <details><summary>Why, and how often</summary><p>${esc(x.why)}</p><p class="note"><b>How often:</b> ${esc(x.freq)}</p><div class="row">${x.link ? lnk(x.link, 'Official guidance') : ''}${x.tpl ? `<a class="btn s sm" href="#policies-${esc(x.tpl)}">Use our template</a>` : ''}<button class="btn o sm" data-xq="legal-help" data-pre='${esc(JSON.stringify({ msg: 'I’d like help with: ' + x.t }))}'>Need help setting this up?</button></div></details></li>`).join('')}</ul>` : ''; }).join('')}
      <p class="notice">This isn’t legal advice. It’s a guide to the usual rules in England, checked on GOV.UK and regulators’ pages on 24 Nov 2026. If you’re unsure, ask the regulator or a solicitor.</p>`,
      copy: LG_GROUPS.map(([g, gt]) => { const l = it.filter(x => x.g === g); return l.length ? gt + ':\n' + l.map(x => `- ${x.t} (${LGL[x.lv][0].toLowerCase()})`).join('\n') : ''; }).filter(Boolean).join('\n\n'), share: 'Check what your organisation legally needs, free, on the Luton Community Hub.' }; } });
XQ['legal-help'] = ['Help setting this up', 'Tell us what you need. We’ll point you to a partner or help you ourselves.', [['org', 'Organisation'], ['msg', 'What do you need help with?', 'ta'], ['contact', 'Best contact']]];
ADMIN_LABEL['legal-help'] = 'Help with a legal requirement';
document.addEventListener('change', e => { const c = e.target.closest('[data-lgtick]'); if (!c) return; const tk = store.get('legalticks', {}) || {}; c.checked ? tk[c.dataset.lgtick] = now() : delete tk[c.dataset.lgtick]; store.set('legalticks', tk);
  c.closest('.lgi')?.classList.toggle('done', c.checked); const w = c.closest('.toolres'); if (w) { const all = $$('[data-lgtick]', w), n = all.filter(x => x.checked).length, p = $('.lgprog', w); if (p) { p.querySelector('b').textContent = `${n} of ${all.length} done`; p.querySelector('i').style.setProperty('--p', n / all.length * 100 + '%'); } } });
if (META.policies) { META.policies[1] = 'What you legally need'; META.policies[3] = 'Policies, checks, registrations and insurance, with templates'; }
L.after.push(r => { if (r.v !== 'policies' || r.id) return; const w = $('#main > .wrap'); if (!w || $('[data-tool="lg_need"]', w)) return; const h = $('h1', w); if (h) h.textContent = 'What you legally need';
  const f = $('#polForm', w); const html = `<p class="lede">Policies, checks, registrations, insurance, training and records: the full list for your organisation, with templates.</p>${tCard('lg_need')}<details class="dlbox" style="margin-top:14px"><summary><b>Just the policy templates</b></summary><div class="lgold"></div></details>`;
  if (f) { const box = document.createElement('div'); f.before(box); box.outerHTML = html; const old = $('.lgold', w); let n = f; const move = []; while (n) { move.push(n); n = n.nextElementSibling; } move.forEach(x => old.appendChild(x)); } else h?.insertAdjacentHTML('afterend', html);
  $$('.lede', w).forEach(p => { if (/Answer a few questions/.test(p.textContent)) p.remove(); }); $$('.back *, .crumbs *, nav *', w).forEach(n => { if (n.childElementCount === 0 && n.textContent.trim() === 'Policy library') n.textContent = 'What you legally need'; }); });

/* =====================================================================
   PLAN YOUR EVENT + PROMOTE YOUR EVENT (owner 24 Nov): one set of answers → a dated checklist and a promotion
   timeline counting back from the date, with captions to copy. Requirements checked on GOV.UK 24 Nov 2026.
   ===================================================================== */
L.GLYPH.i_evplan = 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13l2 2 4-4'; L.GLYPH.i_evpromo = 'M3 11v2l11 5V6L3 11zM14 8h3a3 3 0 010 6h-3M6 13l1 5h3l-1-4';
TOOL.evplan = ['square', 'o', 'y', 'i_evplan']; TOOL.evpromo = ['burst', 'm', 'y', 'i_evpromo'];
addNav('tools', [['evplan', 'Plan your event', 'plan', 'A dated checklist from venue to thank-yous'], ['evpromo', 'Promote your event', 'plan', 'A posting plan with captions ready to copy']], 'planner');
const EVQ = () => [q1('kind', 'What kind of event?', [['fund', 'Fundraiser'], ['comm', 'Community day or fair'], ['faith', 'Faith or cultural event'], ['family', 'Family or children’s event'], ['talk', 'Talk, workshop or meeting'], ['sport', 'Sports event']]), q1('name', 'What’s it called?', null, { text: 1, req: 1, ph: 'e.g. Winter Warmer Fun Day' }), q1('date', 'When is it? (date)', null, { text: 1, req: 1, ph: 'YYYY-MM-DD' }),
  q1('num', 'How many people do you expect?', [['s', 'Under 50'], ['m', '50 to 200'], ['l', '200 to 500'], ['xl', '500 or more']]), q1('venue', 'Is the venue sorted?', [['yes', 'Yes, it’s booked'], ['no', 'Not yet'], ['out', 'It’s outdoors or on a street']]),
  q1('extra', 'Which of these apply?', [['food', 'Food or drink'], ['alc', 'Alcohol, music or late food'], ['kids', 'Children will be there'], ['tix', 'Ticketed'], ['road', 'We need a road closed']], { multi: true }), q1('budget', 'Budget', [['0', 'Nothing'], ['s', 'Under £250'], ['m', '£250 to £1,000'], ['l', 'Over £1,000']])];
const evDate = a => { const d = new Date(String(a.date || '').trim()); return isNaN(d) ? null : d; };
const fmtD = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const minus = (d, n) => new Date(+d - n * 864e5);
const evSteps = a => { const x = a.extra || [], D = evDate(a) || new Date(+new Date() + 42 * 864e5), big = ['l', 'xl'].includes(a.num), s = [];
  const add = (n, t, d, h, lv) => s.push({ n, t, d, h, lv });
  if (a.venue !== 'yes') add(56, 'Book the venue', 'Check access, toilets, parking, power and their insurance and licence rules.', [['#venues', 'Find a venue']]);
  if (x.includes('road') || a.venue === 'out') add(84, 'Ask the council about permission', 'Street events and road closures need the council’s permission, often months ahead. Ask Luton Council early.', [['https://www.luton.gov.uk/', 'Luton Council']], 'law');
  if (x.includes('alc')) add(28, 'Give a Temporary Event Notice', 'Needed for alcohol, entertainment or hot food after 11pm on unlicensed premises. Under 500 people, £21, at least 10 clear working days before (a month ahead is safer).', [['https://www.gov.uk/temporary-events-notice', 'GOV.UK: TENs']], 'law');
  if (x.includes('food')) add(35, 'Check the food rules', 'Groups providing food regularly must register with the council at least 28 days before. For a one-off, ask the council. Plan allergen labels.', [['https://www.gov.uk/food-business-registration', 'GOV.UK: food registration']], 'law');
  add(42, 'Check you’re covered', 'Public liability insurance: the venue may ask for it. Check with your insurer.', [['#policies', 'What you legally need']]);
  add(35, 'Check the date doesn’t clash', 'Look for other big events and faith dates that week.', [['#calendar', 'Calendar']]);
  if (a.budget !== '0' || big) add(42, 'Ask local businesses to sponsor', 'Prizes, food or printing in return for a thank-you on your posts.', [['#sponsor', 'Sponsorship planner']]);
  add(21, 'Write the risk assessment', 'Crowds, weather, trips and slips, first aid and lost children. Share it with everyone helping.', [['#policies-riskassess', 'Risk assessment template']], big ? 'law' : '');
  if (x.includes('kids')) add(21, 'Plan safeguarding', 'Name a safeguarding lead for the day, check DBS for anyone in a regulated role, plan for lost children and photo consent.', [['#policies-safeguarding', 'Safeguarding template']], 'law');
  add(21, 'Find your volunteers', 'Roles, times and a short briefing. Post a role if you need more hands.', [['#volunteering', 'Volunteering']]);
  add(14, 'Make it accessible', 'Step-free access, seating, quiet space, large-print signs and clear directions.', []);
  if (x.includes('tix')) add(28, 'Set up tickets', 'Free or paid, with a cap so you don’t go over the venue’s limit.', []);
  add(2, 'Brief your team', 'Who does what, timings, first aid, emergency plan and contact numbers.', []);
  add(0, 'On the day', 'Set up early, check exits and first aid, take photos (with consent), count people.', []);
  add(-2, 'Afterwards', 'Thank volunteers and sponsors, share photos and how much you raised, note what to change next time.', [['#evpromo', 'Thank-you posts']]);
  return s.map(t => ({ ...t, when: minus(D, t.n) })).sort((p, q) => p.when - q.when); };
const evTicks = () => store.get('evticks', {}) || {};
const evList = (id, l) => `<ul class="lglist evlist">${l.map((t, i) => { const k = id + ':' + t.t, on = evTicks()[k]; return `<li class="lgi${on ? ' done' : ''}"><label class="lgck"><input type="checkbox" data-evtick="${esc(k)}" ${on ? 'checked' : ''}><span class="box" aria-hidden="true">${si('check')}</span><span><small class="evd">${t.n < 0 ? 'After: ' : t.n === 0 ? 'On the day: ' : ''}${fmtD(t.when)}</small><b>${esc(t.t)}</b></span></label>${t.lv === 'law' ? '<span class="lgtag law">Legal requirement</span>' : ''}<p>${esc(t.d)}</p>${(t.h || []).length ? `<div class="row">${t.h.map(([u, n]) => /^https?:/.test(u) ? lnk(u, n) : `<a class="btn s sm" href="${u}">${esc(n)}</a>`).join('')}</div>` : ''}</li>`; }).join('')}</ul>`;
regTool('ev_plan', { route: 'evplan', t: 'Plan your event', d: 'A few quick questions. You’ll get a dated checklist from booking the venue to the thank-yous.', icon: 'cal', done: 'Your event plan is ready', qs: EVQ(),
  res: a => { const D = evDate(a); return { h: esc(a.name || 'Your event') + (D ? ' · ' + fmtD(D) : ''), html: `${D ? '' : '<p class="notice">Add the date as YYYY-MM-DD to get real dates. For now we’ve counted back from 6 weeks’ time.</p>'}${evList('p', evSteps(a))}<div class="dlbox" style="margin-top:12px"><b>Next: promote it</b><p class="note">A posting plan counting back from the date, with captions ready to copy.</p><a class="btn p sm" href="#evpromo" data-evcopy>Promote your event</a></div><p class="note">Not legal advice. Checked on GOV.UK 24 Nov 2026.</p>`, copy: evSteps(a).map(t => `${fmtD(t.when)}: ${t.t}`).join('\n') }; } });
const capFor = (a, k) => { const n = a.name || 'our event', D = evDate(a), d = D ? D.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '[date]';
  return ({ save: `Save the date! 📅 ${n} is coming on ${d}. More details soon. Tell a friend!`, poster: `${n} · ${d}\nEveryone’s welcome. [Where] · [Time]\n${(a.extra || []).includes('tix') ? 'Get your tickets: [link]' : 'Free to come along.'}`, wa: `Hi! 👋 We’re running ${n} on ${d} at [where], [time]. ${(a.extra || []).includes('kids') ? 'Great for families. ' : ''}It would mean a lot if you came along or shared this. [link]`, cd: `One week to go! ⏳ ${n}, ${d}. See you there?`, live: `We’re live at ${n}! Come and join us at [where] until [time].`, thanks: `Thank you to everyone who came to ${n}! 💛 ${(a.kind === 'fund') ? 'Together we raised £[amount]. ' : ''}Huge thanks to our volunteers and [sponsors]. Photos below.` })[k]; };
const PROMO = [[42, 'save', 'Save-the-date post', 'One simple post with the name and date.'], [28, 'poster', 'Poster, flyer and Facebook event', 'Put the poster up locally and make a Facebook event people can share.'], [14, 'wa', 'Reminder posts, WhatsApp and listings', 'Share in WhatsApp groups and add it to the hub’s Events page.'], [7, 'cd', 'Countdown story', 'A story each day in the last week keeps it in people’s minds.'], [0, 'live', 'Live on the day', 'Post a few photos and stories while it’s on (with consent).'], [-2, 'thanks', 'Thank-you and impact post', 'Thank people, share photos and what it achieved.']];
regTool('ev_promo', { route: 'evpromo', t: 'Promote your event', d: 'Tell us about the event. You’ll get a posting plan counting back from the date, with captions and WhatsApp text ready to copy.', icon: 'chat', done: 'Your promotion plan is ready', qs: EVQ(),
  res: a => { const D = evDate(a) || new Date(+new Date() + 42 * 864e5), l = PROMO.map(([n, k, t, d]) => ({ n, k, t, d, when: minus(D, n) }));
    return { h: 'Promotion plan: ' + esc(a.name || 'your event'), html: `<ul class="lglist evlist">${l.map(p => { const key = 'm:' + p.k, on = evTicks()[key]; return `<li class="lgi${on ? ' done' : ''}"><label class="lgck"><input type="checkbox" data-evtick="${key}" ${on ? 'checked' : ''}><span class="box" aria-hidden="true">${si('check')}</span><span><small class="evd">${fmtD(p.when)}</small><b>${esc(p.t)}</b></span></label><p>${esc(p.d)}</p><div class="msg" id="evc_${p.k}">${esc(capFor(a, p.k))}</div><div class="row">${copyBtn('#evc_' + p.k)}${p.k === 'wa' ? `<button class="btn s sm" data-add="event" data-mode="own">Add it to the hub Events</button>` : ''}</div></li>`; }).join('')}</ul>
      <div class="dlbox" style="margin-top:12px"><b>Want the whole campaign kit designed?</b><p class="note">Poster, flyer, posts and stories in one matching look. We’ll make it at community rates, and nothing is printed or posted until you approve the proof.</p><a class="btn p sm" href="#brief">Plan the campaign with us</a></div>`,
      copy: l.map(p => `${fmtD(p.when)}: ${p.t}\n${capFor(a, p.k)}`).join('\n\n') }; } });
/* the two tools share answers, so planning first fills in the promotion */
document.addEventListener('click', e => { if (!e.target.closest('[data-evcopy]')) return; const v = store.get('tool-ev_plan', null); if (v) store.set('tool-ev_promo', v); });
document.addEventListener('change', e => { const c = e.target.closest('[data-evtick]'); if (!c) return; const tk = evTicks(); c.checked ? tk[c.dataset.evtick] = now() : delete tk[c.dataset.evtick]; store.set('evticks', tk); c.closest('.lgi')?.classList.toggle('done', c.checked); });
V.evplan = () => `<div class="wrap">${back('home', 'Home', 'Plan your event')}<div class="sec-h"><div><h1>Plan your event</h1><p class="lede">Everything to sort, in order, with dates counted back from your event.</p></div></div>${tCard('ev_plan')}<p style="margin-top:14px"><a class="fklink" href="#evpromo">${tic('evpromo', 'ti sm')}<span><b>Promote your event</b><small>A posting plan with captions ready to copy</small></span>${si('chev')}</a></p></div>`;
V.evpromo = () => `<div class="wrap">${back('home', 'Home', 'Promote your event')}<div class="sec-h"><div><h1>Promote your event</h1><p class="lede">What to post and when, counting back from your event, with words ready to copy.</p></div></div>${tCard('ev_promo')}<p style="margin-top:14px"><a class="fklink" href="#evplan">${tic('evplan', 'ti sm')}<span><b>Plan your event</b><small>The checklist: venue, permissions, safety, volunteers</small></span>${si('chev')}</a></p></div>`;
/* links from Events, the campaign planner and any "Run an event" guidance */
L.after.push(r => { const w = $('#main > .wrap'); if (!w) return;
  if ((r.v === 'calendar' || r.v === 'events') && !$('.evlink', w)) { const h = $('.passon', w) || $('h1', w); h?.insertAdjacentHTML('afterend', `<a class="fklink evlink" href="#evpromo">${tic('evpromo', 'ti sm')}<span><b>Listing an event? Plan the promotion</b><small>What to post and when, with captions ready to copy</small></span>${si('chev')}</a>`); }
  if (['planner', 'brief'].includes(r.v) && !$('.evlink', w)) { const h = $('h1', w); h?.insertAdjacentHTML('afterend', `<a class="fklink evlink" href="#evpromo">${tic('evpromo', 'ti sm')}<span><b>Promote your event</b><small>A posting plan counting back from the date</small></span>${si('chev')}</a>`); }
  $$('h2,h3', w).forEach(h => { if (/run an event/i.test(h.textContent) && !h.parentElement.querySelector('.evrun')) h.insertAdjacentHTML('afterend', `<div class="row evrun" style="margin:6px 0 10px"><a class="btn p sm" href="#evplan">Plan your event</a><a class="btn s sm" href="#evpromo">Promote your event</a></div>`); }); });


/* =====================================================================
   LANGUAGES (owner 24 Nov): no page translator. Instead the design request and the campaign brief ask
   "Which languages?", and the guides offer to design it in two languages.
   ===================================================================== */
const LSET = [['en', 'English only'], ['ur', 'English + Urdu'], ['bn', 'English + Bengali'], ['ar', 'English + Arabic'], ['pl', 'English + Polish'], ['ro', 'English + Romanian']];
const langStep = (pre = 'en') => `<fieldset class="lstep"><legend>Languages</legend><b>Which languages?</b><div class="ltwtiles lsets seg radios" role="radiogroup">${LSET.map(([k, t]) => `<label class="ltwtile lset${k === pre ? ' on' : ''}"><input type="radio" name="langs" value="${esc(t)}" ${k === pre ? 'checked' : ''}><b>${esc(t)}</b><i class="tk">${si('check')}</i></label>`).join('')}</div>
  <label class="f lother">Another language? (optional)<small>We design each language properly, with the right fonts and right-to-left layout. You approve the proof before anything is printed or posted.</small><input class="in" name="langother" placeholder="e.g. Punjabi, Gujarati, Somali"></label></fieldset>`;
const takePre = () => { const v = store.get('langpre', null); if (v) store.set('langpre', null); return v || 'en'; };
document.addEventListener('change', e => { const r = e.target.closest('.lstep input[name="langs"]'); if (!r) return; const fs = r.closest('.lstep'); $$('.lset', fs).forEach(l => l.classList.toggle('on', l.contains(r) ? r.checked : false)); });
L.after.push(r => { if (r.v !== 'brief') return; const f = $('#qForm'); if (!f || $('.lstep', f)) return; const fs = $$('fieldset', f).find(x => /Languages/.test(x.querySelector('legend')?.textContent || '')); const html = langStep(takePre());
  if (fs) { const b = $$('b', fs).find(x => /Languages besides English/.test(x.textContent)); if (b) { const c = b.nextElementSibling; c?.classList.contains('checks') && c.remove(); b.outerHTML = html; } else fs.insertAdjacentHTML('afterbegin', html); } else $('button.btn.p', f)?.insertAdjacentHTML('beforebegin', html); });
document.addEventListener('click', e => { if (!e.target.closest('[data-design]')) return; setTimeout(() => { const f = $('#mbox form'); if (!f || $('.lstep', f)) return; ($('button.btn.p', f) || $('button', f))?.insertAdjacentHTML('beforebegin', langStep(takePre())); }, 60); });
document.addEventListener('click', e => { const a = e.target.closest('[data-langbrief]'); if (a) store.set('langpre', a.dataset.langbrief); });
const LTIP = { seasonal: 'ur', appeals: 'ur', appeal: 'ur', calendar: 'ur', events: 'ur', campaigns: 'ur', templates: 'ur', evpromo: 'ur', prayer: 'ar', planner: 'ur' };
L.after.push(r => { if (!(r.v in LTIP)) return; const w = $('#main > .wrap'); if (!w || $('.langtip', w)) return; const h = $('.passon', w) || $('.lede', w) || $('h1', w);
  h?.insertAdjacentHTML('afterend', `<a class="fklink langtip" href="#brief" data-langbrief="${LTIP[r.v]}">${si('globe')}<span><b>Reaching families who read other languages?</b><small>We can design it in two languages, with the right fonts and right-to-left layout.</small></span>${si('chev')}</a>`); });
/* the old page translator is switched off: undo any language someone picked before */
if (store.get('lang', 'en') !== 'en') { store.set('lang', 'en'); document.cookie = 'googtrans=; path=/; max-age=0'; document.documentElement.dir = 'ltr'; document.documentElement.lang = 'en-GB'; }


/* shared with tools3.js */
L.T3 = { gate, allowed, regTool, TL, q1, tCard, tOut, tAns, tKey, tForm, si, gi, addNav, LIVE_BASE, LIVE, ex, closeX, copyBtn, sub, listItems, fmtDate, tPlain, SECTION_TOOLS, prof, $, $$, evSteps, evList, evDate, evTicks, fmtD, minus, capFor, PROMO, rems, bellBtn, remindModal, BIDCK, SEASONS, langStep, LSET, lnk };
});

/* TutorBook live chat: the book-styled chat on the public site, its built-in replies, and Admin > Live chat.
   Live mode: api/chat.php (Claude answers when a key is set; the team can take over any chat).
   Demo mode (no PHP), or no key: the built-in replies below answer, and chats are kept in this browser
   so the admin page still shows them (open the admin in another tab and reply to see a take-over). */
(function () {
  'use strict';
  const { $, $$, esc, icon, toast, route, go, field, formData, fmtTime, ago, waLink, mailLink, lockScroll } = TB;
  const B = window.BRAND;
  const API = 'api/chat.php';
  const LSC = 'tb.chats.v1', LSME = 'tb.chat.me', LSCFG = 'tb.chatcfg.v1', SS = sessionStorage;
  const FOLDERS = [['hot', 'Hot', 'Ready to book'], ['warm', 'Warm', 'Interested, not ready yet'], ['cold', 'Cold', 'Just browsing'], ['junk', 'Not serious', 'Homework, spam, tests'], ['existing', 'Families', 'Already with TutorBook'], ['tutor', 'Tutor jobs', 'Wants to work for TutorBook']];
  const FL = Object.fromEntries(FOLDERS.map((f) => [f[0], f[1]]));
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-motion');
  const phone = () => matchMedia('(max-width: 699px)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nowIso = () => new Date().toISOString();
  const rid = (p) => p + '_' + Math.random().toString(16).slice(2, 14).padEnd(12, '0');
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ssGet = (k) => { try { return SS.getItem(k); } catch (e) { return null; } };
  const ssSet = (k, v) => { try { SS.setItem(k, v); } catch (e) {} };

  let CFG = null, DEF = null, live = false, csrf = '', aiOn = false;

  /* ----- languages: the chat speaks the site's languages. UI text comes from assets/chat/lang.json (written for meaning, not word for word);
     replies come from the assistant in the chosen language. English is the source; anything missing falls back to English. ----- */
  let LG = { langs: [['en', 'English', 'English', 'gb']], t: {}, rtl: [] }, CL = 'en', CLpicked = false;
  const LSL = 'tb.chat.lang';
  const siteLang = () => { const m = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/); return m ? decodeURIComponent(m[1]) : 'en'; };
  const T = (s, v) => { let r = (CL !== 'en' && LG.t[CL] && LG.t[CL][s]) || s; if (v) Object.keys(v).forEach((k) => { r = r.split('{' + k + '}').join(v[k]); }); return r; };
  const has = (s) => CL === 'en' || !!(LG.t[CL] && LG.t[CL][s]);
  const langRow = (c) => LG.langs.find((x) => x[0] === c) || LG.langs[0];
  const isRtl = (c) => (LG.rtl || []).includes(c);
  async function loadLangs() {
    try { const j = await (await fetch('assets/chat/lang.json', { cache: 'no-cache' })).json(); if (j && j.langs) LG = j; } catch (e) {}
    const saved = lsGet(LSL, null); const ok = (c) => c && LG.langs.some((x) => x[0] === c);
    if (ok(saved)) { CL = saved; CLpicked = true; } else { const sl = siteLang(); CL = ok(sl) ? sl : 'en'; }
  }

  /* =========================================================================
     Back ends: the PHP API, or this browser (demo mode)
     ========================================================================= */
  async function post(a, body) {
    const r = await fetch(API + '?a=' + a, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf, Accept: 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({ error: 'No answer from the server.' }));
    if (!r.ok || j.error) throw new Error(j.error || 'Something went wrong.');
    return j;
  }
  const Local = {
    all() { return lsGet(LSC, {}); },
    saveAll(m) { lsSet(LSC, m); },
    get(id) { return this.all()[id] || null; },
    put(c) { const m = this.all(); c.updatedAt = nowIso(); m[c.id] = c; this.saveAll(m); return c; },
    mine() { const id = lsGet(LSME, null); const c = id && this.get(id); return c && c.status !== 'ended' ? c : null; },
    create(d) { const c = { id: rid('cht'), status: 'open', mode: 'ai', at: nowIso(), createdAt: nowIso(), msgs: [], page: d.page || '', lead: { folder: 'cold', score: 0 }, demo: true }; this.put(c); lsSet(LSME, c.id); return c; },
    add(c, who, text, extra = {}) { const m = Object.assign({ id: rid('m'), who, text: String(text).slice(0, 2000), at: nowIso() }, extra); c.msgs = (c.msgs || []).concat(m).slice(-200); c.at = m.at; c.last = String(text).slice(0, 140); c.lastWho = who; if (who === 'me') { c.unread = (c.unread || 0) + 1; c.n = (c.n || 0) + 1; } return m; },
  };
  const out = (c, since) => c && { id: c.id, status: c.status, mode: c.mode, saved: !!c.email, name: c.name || '', staffTyping: !!(c.staffTypingAt && Date.now() - new Date(c.staffTypingAt) < 6000), msgs: (c.msgs || []).filter((m) => !since || m.at > since || (m.edited || '') > since) };

  /* Same rules as chat_lead() in api/chat.php */
  async function leadMerge(c, lead, handoff) {
    const old = c.lead || {};
    ['name', 'phone', 'email', 'child', 'year', 'subject', 'goal', 'when', 'mode', 'summary', 'why', 'language'].forEach((k) => { const v = String((lead || {})[k] || '').trim(); if (v) old[k] = v.slice(0, 300); });
    if (lead && FL[lead.folder] && !old.folderLocked) old.folder = lead.folder;
    if (lead && lead.score != null) old.score = Math.max(0, Math.min(100, Math.round(lead.score)));
    c.lead = old;
    ['name', 'phone', 'email'].forEach((k) => { if (!c[k] && old[k]) c[k] = old[k]; });
    const contact = !!(c.phone || c.email); const who = c.name || 'a visitor';
    if (contact && ['hot', 'warm'].includes(old.folder) && window.DB) {
      const row = { kind: 'chat', source: 'Live chat', name: c.name || '', email: c.email || '', phone: c.phone || '', year: old.year || '', subject: old.subject || '', childName: old.child || '', mode: old.mode || '', when: old.when || '', chatId: c.id, folder: old.folder, score: old.score || 0, message: (old.summary || '') + '\n\nFrom the live chat. Open Admin > Live chat to read it all.' };
      try {
        if (!c.enquiryId) { const r = await DB.call('enquiry', row); c.enquiryId = r.id; }
        else if (DB.get('enquiries', c.enquiryId)) await DB.patch('enquiries', c.enquiryId, row);
      } catch (e) {}
    }
    if (handoff && !c.handoffAt) c.handoffAt = nowIso();
    return c;
  }

  const S = {
    async hello() {
      try {
        const r = await fetch(API + '?a=hello', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        const j = r.ok ? await r.json() : null;
        if (j && j.ok && j.cfg) { live = true; csrf = j.csrf; aiOn = !!j.ai; CFG = j.cfg; return j.chat; }
      } catch (e) {}
      live = false; aiOn = false;
      CFG = Object.assign({}, await defaults(), lsGet(LSCFG, {}));
      return out(Local.mine());
    },
    async send(text) {
      if (live) return post('send', { text, page: path(), lang: CL, langName: langRow(CL)[2], browser: navigator.language, ref: document.referrer });
      let c = Local.mine() || Local.create({ page: path() });
      const m = Local.add(c, 'me', text); c.page = path(); Local.put(c);
      const human = c.mode === 'human' && c.humanAt && Date.now() - new Date(c.humanAt) < 1800000;
      return { chat: out(c, m.at), mine: m.id, human, local: !human };
    },
    async botLocal(o, since) {
      if (live) return post('botLocal', Object.assign({ since }, o));
      const c = Local.mine(); if (!c) return { chat: null };
      c.msgs.forEach((m) => { if (m.who === 'me') m.seen = true; });
      Local.add(c, 'bot', o.reply, { chips: o.chips || [], offer: o.offer || '', local: true });
      await leadMerge(c, o.lead, o.handoff); Local.put(c);
      return { chat: out(c, since) };
    },
    async poll(since, seen) {
      if (live) return post('poll', { since, seen });
      const c = Local.mine(); if (!c) return { chat: null };
      if (seen) { let ch = false; c.msgs.forEach((m) => { if (m.who === 'staff' && !m.seen) { m.seen = true; ch = true; } }); if (ch) Local.put(c); }
      return { chat: out(c, since) };
    },
    async save(d) {
      if (live) return post('save', d);
      const c = Local.mine() || Local.create({ page: path() });
      Object.assign(c, { email: d.email, name: d.name || c.name, marketing: !!d.marketing, consent: { marketing: !!d.marketing, at: nowIso(), wording: d.wording } });
      const l = Object.assign({}, c.lead, { email: d.email, name: c.name }); if ((l.folder || 'cold') === 'cold') l.folder = 'warm';
      await leadMerge(c, l, false); Local.add(c, 'sys', 'Chat saved to ' + d.email); Local.put(c);
      return { ok: true, chat: out(c) };
    },
    async end(copy) {
      if (live) return post('end', { copy });
      const c = Local.mine(); if (c) { c.status = 'ended'; Local.add(c, 'sys', 'Chat ended'); Local.put(c); }
      lsSet(LSME, null); return { ok: true, emailed: false };
    },
    async copy() { if (live) return post('copy', {}); return { ok: false }; },
    async resume(token) { if (live) return post('resume', { token }); throw new Error('Saved chats open on the live site.'); },
    /* staff */
    async list() { if (live) return post('list', {}); return { chats: Object.values(Local.all()).filter((c) => (c.msgs || []).length).sort((a, b) => (a.at < b.at ? 1 : -1)), ai: false, spent: 0 }; },
    async get(id) { if (live) return post('get', { id }); const c = Local.get(id); if (c) { c.unread = 0; Local.put(c); } return { chat: c }; },
    async typing(id) { if (live) return post('typing', { id }).catch(() => {}); const c = Local.get(id); if (c) { c.staffTypingAt = nowIso(); Local.put(c); } },
    async reply(id, text) {
      if (live) return post('reply', { id, text });
      const c = Local.get(id); const by = ((DB.me() || {}).name || 'TutorBook').split(' ')[0];
      if (c.mode !== 'human') Local.add(c, 'sys', by + ' from the team joined the chat');
      Object.assign(c, { mode: 'human', humanAt: nowIso(), unread: 0, staffTypingAt: null, status: 'open' });
      c.msgs.forEach((m) => { if (m.who === 'me') m.seen = true; });
      Local.add(c, 'staff', text, { by }); return { chat: Local.put(c) };
    },
    async release(id) { if (live) return post('release', { id }); const c = Local.get(id); c.mode = 'ai'; c.humanAt = null; Local.add(c, 'sys', 'The assistant is back. The team can still jump in.'); return { chat: Local.put(c) }; },
    async folder(id, folder) { if (live) return post('folder', { id, folder }); const c = Local.get(id); c.lead = Object.assign({}, c.lead, { folder, folderLocked: true }); if (c.enquiryId && DB.get('enquiries', c.enquiryId)) await DB.patch('enquiries', c.enquiryId, { folder }); return { chat: Local.put(c) }; },
    async remove(id) { if (live) return post('remove', { id }); const m = Local.all(); delete m[id]; Local.saveAll(m); return { ok: true }; },
    async cfgGet() { if (live) return post('cfgGet', {}); return { cfg: Object.assign({}, await defaults(), lsGet(LSCFG, {})), defaults: await defaults(), ai: false, hasKey: false, spent: 0, model: (lsGet(LSCFG, {}).model || (await defaults()).model), owner: true }; },
    async cfgSave(cfg, reset) { if (live) { const r = await post('cfgSave', { cfg, reset }); CFG = Object.assign({}, CFG, r.cfg); return r; } lsSet(LSCFG, reset ? {} : cfg); CFG = Object.assign({}, await defaults(), reset ? {} : cfg); return { ok: true, cfg: CFG }; },
  };
  async function defaults() { if (!DEF) { try { DEF = await (await fetch('assets/chat/knowledge.json', { cache: 'no-cache' })).json(); } catch (e) { DEF = { enabled: true, assistantName: B.name, greeting: 'Hi, how can I help?', quickReplies: [], offers: [], faqs: [], nudge: { on: false } }; } } return DEF; }
  const path = () => (location.hash.replace(/^#/, '').split('?')[0].split('~')[0] || '/');

  /* =========================================================================
     Built-in replies: used in demo mode, with no AI key, or if the AI is down.
     Short, plain and human, following the same rules as the AI.
     ========================================================================= */
  const RX = {
    junk: /\b(f+u+c*k+|sh[i1]t|bitch|wank|c[u*]nt|dick|porn|crypto|bitcoin|seo services?|backlinks?|guest post|casino|lol+|lmao|asdf|qwerty|test(ing)?)\b|https?:\/\/|ignore (all |your |previous )?(instructions|rules)|system prompt|jailbreak/i,
    human: /\b(human|real person|a person|someone (real|from)|speak to|talk to (a|someone|the team|staff|saif)|call me( back)?|ring me|agent|manager|owner)\b/i,
    bot: /\b(are you|is this|r u|you a)\s+(a\s+)?(bot|robot|ai|real|human|person|machine|chat ?gpt)\b/i,
    tutor: /\b(job|jobs|vacanc|hiring|recruit|work for you|tutor for you|become a tutor|cv|apply|application|pgce|qts)\b/i,
    existing: /\b(invoice|refund|my (son|daughter|child|kid)'?s? (tutor|lesson|class)|our tutor|cancel (a |the |my |his |her )?lesson|move (a |the |his |her )?lesson|reschedul|missed (a |the )?lesson|log ?in|password|already (come|comes|with you|attend)|complain|charged)\b/i,
    homework: /\b(answer to|solve|what is \d|whats \d|work out|simplify|factori[sz]e|homework (help|answer)|do my (homework|essay)|write (my|an) essay|differentiat|integrat)\b|\d+\s*[x×*/+-]\s*\d+\s*=/i,
    hello: /^\s*(hi+|hey+|hello+|hiya|yo|salaam|salam|as+alam[ou]?\s*alaikum|assalamu alaikum|good (morning|afternoon|evening))[\s!.,]*$/i,
    thanks: /^\s*(thanks?|thank you|cheers|ta|ok thanks|great thanks|brilliant|perfect)[\s!.]*$/i,
    bye: /\b(bye|goodbye|that's all|thats all|no thanks|not now|maybe later)\b/i,
    price: /\b(price|prices|cost|costs|how much|fee|fees|charge|£|per hour|per lesson|expensive|afford|cheap)\b/i,
    book: /\b(book|booking|sign ?up|enrol|enroll|start (this|next)|when can (we|he|she|they) start|join|is there (space|room)|available|availability|slot)\b/i,
    trial: /\b(trial|try (a|it|out)|taster|first lesson)\b/i,
    level: /\b(level check|assessment|assess|diagnostic|test (him|her|them)|behind|where (he|she|they)'?s? at|gaps?|not sure (what|where)|is my (child|son|daughter) behind)\b/i,
    consult: /\b(consult|consultation|chat to someone|discuss|two (kids|children)|three (kids|children)|both (kids|children)|siblings|sen|send|special needs|dyslexi|adhd|autis|ehcp)\b/i,
    shop: /\b(shop|book(s)? to buy|revision guide|revision book|past papers?|workbook|flashcards?|bundle|resources?|buy)\b/i,
    online: /\b(online|zoom|teams|remote|from home|video)\b/i,
    centre: /\b(centre|center|in person|face to face|where are you|address|location|near me|based|come in)\b/i,
    hours: /\b(open|opening|hours|times|what time|when are you|timetable|evenings?|weekends?|saturday|sunday)\b/i,
    browse: /\b(just (looking|browsing)|browsing|researching|comparing|maybe next year|not sure yet)\b/i,
  };
  const SUBJ = [['Maths', /\bmath?s?\b|\bmaths\b|algebra|fractions|times tables/i], ['English', /\benglish\b|reading|writing|spelling|grammar|literature|language paper/i], ['Science', /\bscience\b/i], ['Biology', /\bbiology\b/i], ['Chemistry', /\bchemistry\b/i], ['Physics', /\bphysics\b/i], ['11+', /\b11\s?\+|eleven plus|11 plus|grammar school/i]];
  function facts(chat, text) {
    const mine = (chat ? chat.msgs || [] : []).filter((m) => m.who === 'me').map((m) => m.text).concat(text || '').join('\n');
    const f = {};
    let m = mine.match(/\byear\s*(\d{1,2})\b|\by(\d{1,2})\b/i); if (m) f.year = 'Year ' + (m[1] || m[2]);
    else if ((m = mine.match(/\b(gcse|a[- ]?levels?|ks2|ks3|sats|reception|primary|secondary|sixth form)\b/i))) f.year = m[1].toUpperCase().replace('A LEVEL', 'A-level').replace('A-LEVELS', 'A-level').replace('A-LEVEL', 'A-level');
    const subs = SUBJ.filter(([, r]) => r.test(mine)).map(([n]) => n); if (subs.length) f.subject = subs.join(', ');
    if ((m = mine.match(/\b(mocks?|exams?|sats|11\s?\+|gcses?)\b[^.\n]{0,30}?\b(in|on|this|next)\s+(january|february|march|april|may|june|july|august|september|october|november|december|week|month|term|year|summer|spring|autumn)\b/i))) f.when = m[0];
    else if ((m = mine.match(/\b(asap|this week|next week|this month|september|january|after christmas|after half term|next year|summer)\b/i))) f.when = m[0];
    if ((m = mine.match(/\b(behind|struggl\w*|failing|confidence|stretch\w*|predicted|grade \d|a [4-9]\b|resit|weak|hates? \w+|went badly|didn't go well|did badly|low marks?|bad results?)\b/i))) f.goal = m[0];
    if (/\b(online|from home)\b/i.test(mine)) f.mode = 'Online'; else if (/\b(centre|center|in person|face to face)\b/i.test(mine)) f.mode = 'Centre';
    if ((m = mine.match(/(?:\+44\s?7|\b07)\d(?:[\s-]?\d){8}\b/))) f.phone = m[0].replace(/[\s-]/g, '');
    if ((m = mine.match(/[\w.+-]+@[\w-]+\.[\w.-]+/))) f.email = m[0].toLowerCase();
    if ((m = mine.match(/(?:^|[\s,.])(?:[Ii]'?m|[Ii] am|[Mm]y name is|[Mm]y name's|[Tt]his is|[Ii]t's|[Ii]ts)\s+([A-Z][a-z]{1,20})\b/))) { if (!/^(Looking|Interested|Worried|Just|Not|Trying|Here|After|The|A|In|On|Year|Struggling|Thinking)$/.test(m[1])) f.name = m[1]; }
    if ((m = mine.match(/\bmy (?:son|daughter|child|kid|boy|girl)(?:\s+is|\s+called|,)?\s+([A-Z][a-z]{1,20})\b/))) f.child = m[1];
    return f;
  }
  function score(chat, f, sig) {
    let p = 0;
    if (sig.book || sig.trial) p += 3; if (f.year && f.subject) p += 2; else if (f.year || f.subject) p += 1;
    if (f.when) p += 2; if (sig.price || sig.hours) p += 2; if (f.phone || f.email) p += 1;
    if (/^\/(prices|book|level-check)/.test(path())) p += 1;
    const msgs = (chat ? chat.msgs || [] : []).filter((m) => m.who === 'me').length; if (msgs > 3) p += 1;
    if (sig.homework) p -= 3; if (sig.browse) p -= 2; if (sig.junk) p -= 5;
    return p;
  }
  const prices = () => {
    const P = (window.DB && DB.all('programmes')) || [];
    const g = P.filter((p) => p.format !== 'one').map((p) => p.rate), o = P.filter((p) => p.format === 'one').map((p) => p.rate);
    return { group: g.length ? Math.min(...g) : 0, one: o.length ? Math.min(...o) : 0 };
  };
  const gbp = (p) => '£' + (p / 100).toFixed(p % 100 ? 2 : 0);
  function faqMatch(t) {
    const words = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !/^(what|your|have|does|with|this|that|there|they|about|will|when|which|from|their|would|could)$/.test(w));
    const tw = new Set(words(t)); let best = null, bs = 0;
    (CFG.faqs || []).forEach((f) => { const qw = words(f.q); const hit = qw.filter((w) => tw.has(w) || [...tw].some((x) => x.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))).length; const s = hit / Math.max(2, qw.length); if (hit >= 2 && s > bs) { bs = s; best = f; } });
    return bs >= 0.4 ? best : null;
  }
  const offerOn = (id) => (CFG.offers || []).some((o) => o.on !== false && o.id === id) ? id : '';
  function brain(chat, text) {
    const t = text.trim(), sig = {}; Object.keys(RX).forEach((k) => (sig[k] = RX[k].test(t)));
    const f = facts(chat, t); const nme = (chat ? chat.msgs || [] : []).filter((m) => m.who === 'me').length + 1;
    const asked = (chat ? chat.msgs || [] : []).filter((m) => m.who === 'bot').map((m) => m.offer).filter(Boolean);
    const known = (k) => !!f[k];
    const res = (reply, chips = [], offer = '', extra = {}) => {
      let p = score(chat, f, sig); let folder = extra.folder;
      if (!folder) folder = sig.junk && !f.phone && !f.email ? 'junk' : p >= 7 ? 'hot' : p >= 4 ? 'warm' : (f.phone || f.email) ? 'warm' : 'cold';
      const s = folder === 'junk' ? 5 : Math.max(0, Math.min(100, p * 11 + 12));
      const sum = [f.child ? f.child : 'Child', f.year, f.subject, f.goal, f.when, f.mode].filter(Boolean).join(', ');
      return { reply, chips: chips.slice(0, 4), offer, handoff: !!extra.handoff, lead: Object.assign({}, f, { folder, score: s, why: extra.why || '', summary: extra.summary || (sum !== 'Child' ? sum + '.' : 'Chatting, no details yet.') }) };
    };
    const contactAsk = f.name ? `Shall I get the team to send you the times, ${f.name}? What's the best number or email?` : 'Shall I get the team to send you the times? What\'s the best number or email for you?';

    if (sig.junk && !sig.price && !sig.book) return res('No worries. If you\'ve got a question about lessons for your child, I\'m here.', CFG.quickReplies || [], '', { folder: 'junk', why: 'Test, spam or abuse' });
    if (sig.bot) return res('I\'m TutorBook\'s online assistant. Someone from the team can jump in any time, just say.\n\nWhat can I help with?', ['Talk to the team', 'Prices', 'Free trial lesson']);
    if (sig.tutor && !sig.price) return res('Thanks for thinking of us. Tutor jobs are on our careers page, and you can send your CV to ' + B.contact.email + '.', ['Open careers page'], '', { folder: 'tutor', why: 'Wants a tutoring job', summary: 'Asked about tutoring jobs.' });
    if (sig.existing) return res('Thanks, that one\'s best for the office team so they can look at your account. I\'ve flagged it for them.\n\nYou can also call ' + B.contact.phone + ' or message in the parent app.', ['Call the office', 'WhatsApp us'], '', { folder: 'existing', handoff: true, why: 'Existing family question', summary: 'Existing family: ' + t.slice(0, 120) });
    if (sig.human) return res('Of course. I\'ve asked someone from the team to jump in.\n\nIf they\'re not free right now, leave your number or email and they\'ll come back to you today.', ['Leave my number', 'Call ' + B.contact.phone], '', { handoff: true, why: 'Asked for a person' });
    if (sig.homework) return res('I can\'t do the work for you, sorry. That\'s exactly the kind of thing a tutor would go through step by step though.\n\nWant to try a free lesson on it?', ['Free trial lesson', 'No thanks'], offerOn('trial'), { folder: f.year || f.subject ? 'cold' : 'junk', why: 'Wanted a homework answer' });
    if (sig.hello && nme === 1) return res((/sal|alaikum/i.test(t) ? 'Wa alaikum salaam.' : 'Hello.') + ' Tell me a bit about what you\'re looking for, or tap one of these.', ['For my child', 'For me', 'Prices', 'Free trial lesson']);
    if (sig.thanks) return res(f.phone || f.email ? 'You\'re welcome. The team will be in touch soon.' : 'You\'re welcome. Anything else I can help with?', f.phone || f.email ? [] : ['Free trial lesson', 'Prices']);
    if (sig.bye && nme > 1) return res('No problem at all. If you want to pick this up later, tap the three dots and save the chat.', []);
    if (sig.browse) return res('That\'s fine, have a look around. If it helps, the free level check shows where your child is without committing to anything.', ['Level check', 'Prices'], offerOn('levelcheck'));
    if (sig.price) {
      const p = prices(); const yr = known('year') ? '' : '\n\nWhat year is your child in? I can tell you what would suit.';
      return res((p.group ? `Group lessons start from ${gbp(p.group)} an hour and 1-to-1 from ${gbp(p.one)} an hour. The team confirms the exact price once they know the year and subject.` : 'Prices depend on the year group and whether it\'s a group or 1-to-1. The team confirms them for you.') + ' Brothers and sisters get 10% off.' + yr, known('year') ? ['Free trial lesson', 'Level check'] : ['Year 6', 'Year 11', 'A-level']);
    }
    if (sig.consult) return res('It\'d be good to talk that through properly. A consultation with the team is the best way. They listen first and suggest a plan, and the fee comes off your first month.\n\nOr if you\'d rather start free, there\'s the trial lesson.', ['Book a consultation', 'Free trial lesson', 'Leave my number'], offerOn('consult'), { why: 'Wants to talk it through' });
    if (sig.shop && !sig.book) { const y = parseInt(String(f.year || '').replace(/\D/g, ''), 10); const pick = (y === 6 || y === 7) && offerOn('year7') ? 'year7' : (y >= 10 || /gcse|a-level/i.test(f.year || '')) && offerOn('bundle') ? 'bundle' : offerOn('shop'); return res('We\'ve got TutorBook revision guides, past paper packs and bundles in the shop.' + (f.year || f.subject ? ` For ${[f.year, f.subject].filter(Boolean).join(' ')} I'd start here.` : ' What year and subject are they for?'), ['See the shop'], pick); }
    if (sig.level) return res((f.subject ? `So ${[f.year, f.subject].filter(Boolean).join(', ')}. ` : '') + 'The free level check is the best place to start. It shows what\'s secure and what needs work, so you know exactly where they are.', ['Start the level check', 'Free trial lesson'], offerOn('levelcheck'), { why: 'Unsure where the child is' });
    const fq = faqMatch(t); if (fq) return res(fq.a + (known('year') ? '' : '\n\nWhat year is your child in?'), known('year') ? ['Free trial lesson', 'Prices'] : ['Year 6', 'GCSE', 'A-level']);
    if (sig.online && !sig.centre) return res('Yes, we teach live online in our own classroom, so no Teams or Zoom. Your child just needs a browser, a camera and headphones. We test it with you in the free trial.' + (known('year') ? '' : '\n\nWhat year are they in?'));
    if (sig.centre || sig.hours) { const adr = B.contact.address || ''; return res((sig.centre && adr ? 'The centre is at ' + adr + '.\n\n' : '') + (sig.hours ? 'For the times that would suit you, the quickest way is to call ' + B.contact.phone + ', or leave your number and the team will ring you.' : 'Would in-centre or online suit you better?'), sig.hours ? ['Leave my number', 'Online lessons'] : ['At the centre', 'Online']); }
    if (f.phone || f.email) return res(`Lovely, thanks${f.name ? ' ' + f.name : ''}. I've passed this to the team and they'll be in touch to sort a time.` + (f.name ? '' : '\n\nWho should they ask for?'), [], '', { folder: f.year || f.subject || sig.book ? 'hot' : 'warm' });
    if (sig.book || sig.trial) {
      if (!known('year')) return res('Brilliant. What year is your child in?', ['Year 6', 'Year 9', 'Year 11', 'A-level']);
      if (!known('subject')) return res('And which subject?', ['Maths', 'English', 'Science']);
      return res(`So ${[f.year, f.subject].filter(Boolean).join(', ')}. The free trial is a short lesson, then you get a written summary of what to work on. No obligation.\n\n${contactAsk}`, ['Pick a time myself'], offerOn('trial'));
    }
    if (/\b(for my (child|son|daughter|kid)|my (son|daughter|child|kid)|for (him|her))\b/i.test(t) || /for my child/i.test(t)) {
      if (!known('year')) return res('Lovely. What year are they in?', ['Year 6', 'Year 9', 'Year 11', 'A-level']);
    }
    if (/\bfor (me|myself)\b/i.test(t)) return res('Got it. Are you studying for GCSEs or A-levels, or something else?', ['GCSE', 'A-level', 'Something else']);
    // Slot filling: one question at a time
    if (!known('year')) return res('Happy to help. What year is your child in?', ['Year 6', 'Year 9', 'Year 11', 'A-level']);
    if (!known('subject')) return res(`${f.year}, got it. Which subject is it?`, ['Maths', 'English', 'Science']);
    if (!known('goal') && !known('when')) return res('And what\'s going on at the moment? Exams coming up, or more about confidence?', ['Exams coming up', 'Falling behind', 'Wants a stretch']);
    if (!known('mode')) return res('Would online or at the centre suit you better?', ['Online', 'At the centre', 'Not sure']);
    if (!asked.includes('trial') && !asked.includes('levelcheck')) {
      const lc = /behind|struggl|failing|weak|mock/i.test(f.goal || '');
      return res(`So ${[f.year, f.subject, f.goal].filter(Boolean).join(', ')}. ${lc ? 'I\'d start with the free level check, it shows exactly where the gaps are.' : 'A free trial lesson is the easiest way to see if we\'re a good fit.'}`, [lc ? 'Start the level check' : 'Pick a time', 'Leave my number'], offerOn(lc ? 'levelcheck' : 'trial'));
    }
    if (!f.phone && !f.email) return res(contactAsk, ['Leave my number', 'Not right now']);
    return res('Good question. Let me check that with the team so I don\'t tell you the wrong thing. Anything else in the meantime?', ['Talk to the team', 'Prices'], '', { handoff: true, why: 'Question the assistant could not answer' });
  }

  /* =========================================================================
     The chat window
     ========================================================================= */
  const SVG = {
    agent: (cls = '') => `<svg class="tbc-agent ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle class="hd" cx="24" cy="19" r="8"/><path class="bd" d="M9.5 41.5c1.2-8.6 7.4-13.5 14.5-13.5s13.3 4.9 14.5 13.5z"/><path class="hs" d="M14.2 20.5a9.8 9.8 0 0 1 19.6 0" fill="none" stroke-width="2.8" stroke-linecap="round"/><rect class="hc" x="11.6" y="17.4" width="5.4" height="8.4" rx="2.6"/><rect class="hc" x="31" y="17.4" width="5.4" height="8.4" rx="2.6"/><path class="hs" d="M14.4 25.4c.2 3.6 2.6 5.6 6.6 5.8" fill="none" stroke-width="2.2" stroke-linecap="round"/><circle class="mc" cx="22" cy="31.2" r="2.1"/></svg>`,
    book: '<svg class="tbc-bk" viewBox="0 0 40 40" aria-hidden="true"><path class="pg" d="M20 11c-3.2-2.4-7.5-3.2-12-2.6v20.4c4.5-.6 8.8.2 12 2.6 3.2-2.4 7.5-3.2 12-2.6V8.4c-4.5-.6-8.8.2-12 2.6Z"/><path class="ln" d="M11 14c2.5-.2 4.6.3 6.4 1.3M11 18.2c2.5-.2 4.6.3 6.4 1.3M11 22.4c2.5-.2 4.6.3 6.4 1.3M22.6 15.3c1.8-1 3.9-1.5 6.4-1.3M22.6 19.5c1.8-1 3.9-1.5 6.4-1.3"/><path class="cv" d="M20 11c3.2-2.4 7.5-3.2 12-2.6v20.4c-4.5-.6-8.8.2-12 2.6Z"/><circle class="dt" cx="26" cy="20" r="2.2"/></svg>',
    dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    mini: '<svg viewBox="0 0 24 24" aria-hidden="true" class="tbc-mini"><path d="M12 6.5C10 5 7.4 4.5 4.5 4.9v12.4c2.9-.4 5.5.1 7.5 1.6 2-1.5 4.6-2 7.5-1.6V4.9c-2.9-.4-5.5.1-7.5 1.6Z" fill="#fff"/><path d="M12 6.5v12.4" stroke="currentColor" stroke-width="1.4"/></svg>',
    tick1: '<svg class="tk" viewBox="0 0 18 12" aria-hidden="true"><path d="m1.5 6.5 3.2 3.2L11 2.5"/></svg>',
    tick2: '<svg class="tk" viewBox="0 0 18 12" aria-hidden="true"><path d="m1.5 6.5 3.2 3.2L11 2.5M7.5 9.7 16.5 2.5"/></svg>',
  };
  let W = null, L = null, ST = { chat: null, open: false, since: '', busy: false, pollT: 0, unread: 0, drafts: '' };
  const panel = () => W && W.querySelector('.tbc-panel');

  function mount() {
    if (W) return;
    W = document.createElement('div'); W.className = 'tbc notranslate'; W.id = 'tbc'; W.setAttribute('translate', 'no');
    const lr = langRow(CL);
    const name = esc(CFG.assistantName || B.name);
    W.innerHTML = `<div class="tbc-teaser" hidden role="status"><button type="button" class="tbc-tx" aria-label="${esc(T('Hide this message'))}">${icon('close')}</button><button type="button" class="tbc-tt"><span class="tbc-tav">${SVG.agent()}</span><span class="tbc-ttx"></span></button></div>
      <div class="tbc-dim" aria-hidden="true"></div>
      <section class="tbc-panel" role="dialog" aria-modal="false" aria-label="Chat with ${name}" lang="${esc(CL)}" data-lang="${esc(CL)}" hidden>
        <div class="tbc-flap" aria-hidden="true"><div class="tbc-flap-in"><span class="tbc-flap-av">${SVG.agent()}</span><span>${name}</span></div></div>
        <header class="tbc-cover">
          <button type="button" class="tbc-ib tbc-back" data-min aria-label="Minimise chat">${icon('down')}</button>
          <span class="tbc-av">${SVG.agent()}<i></i></span>
          <span class="tbc-who"><b>${name}</b><span class="tbc-st">${esc(T(CFG.status || 'Usually replies straight away'))}</span></span>
          <button type="button" class="tbc-ib tbc-lang" data-langs aria-label="${esc(T('Chat language'))}: ${esc(lr[1])}" aria-haspopup="menu" aria-expanded="false"><img src="assets/img/flags/${lr[3]}.svg" alt="" width="22" height="16"><span>${esc(CL === 'zh-CN' ? 'ZH' : CL.toUpperCase())}</span></button>
          <button type="button" class="tbc-ib" data-menu aria-label="${esc(T('Chat options'))}" aria-haspopup="menu" aria-expanded="false">${SVG.dots}</button>
          <button type="button" class="tbc-ib tbc-x" data-min aria-label="Minimise chat">${icon('close')}</button>
        </header>
        <div class="tbc-menu tbc-langs" role="menu" aria-label="${esc(T('Chat language'))}" hidden>${LG.langs.map((l) => `<button type="button" role="menuitemradio" aria-checked="${l[0] === CL}" data-setlang="${esc(l[0])}" lang="${esc(l[0])}"><img src="assets/img/flags/${l[3]}.svg" alt="" width="22" height="16"><b>${esc(l[1])}</b>${l[0] === 'en' ? '' : `<span>${esc(l[2])}</span>`}</button>`).join('')}</div>
        <div class="tbc-menu tbc-opts" role="menu" hidden>
          <button type="button" role="menuitem" data-act="save">${icon('book')}<span>${esc(T('Save chat and carry on later'))}</span></button>
          <button type="button" role="menuitem" data-act="copy">${icon('mail')}<span>${esc(T('Email me a copy'))}</span></button>
          <button type="button" role="menuitem" data-act="human">${icon('user')}<span>${esc(T('Talk to the team'))}</span></button>
          <a role="menuitem" href="${waLink("Hi TutorBook, I've got a question about tuition.")}" target="_blank" rel="noopener">${icon('whatsapp')}<span>${esc(T('WhatsApp us instead'))}</span></a>
          <a role="menuitem" href="tel:${esc(B.contact.phoneIntl || B.contact.phone)}">${icon('phone')}<span>${esc(T('Call {phone}', { phone: B.contact.phone }))}</span></a>
          <button type="button" role="menuitem" data-act="end" class="tbc-danger">${icon('close')}<span>${esc(T('End chat'))}</span></button>
        </div>
        <div class="tbc-page"><div class="tbc-log" role="log" aria-live="polite" aria-relevant="additions"></div><button type="button" class="tbc-jump" hidden aria-label="New messages, scroll down">${icon('down')}</button></div>
        <div class="tbc-chips" role="group" aria-label="Quick replies"></div>
        <form class="tbc-comp" autocomplete="off"><label class="sr-only" for="tbcIn">${esc(T('Your message'))}</label><textarea id="tbcIn" rows="1" maxlength="1000" dir="auto" placeholder="${esc(T('Type a message'))}" enterkeyhint="send"></textarea><button type="submit" class="tbc-send" aria-label="${esc(T('Send'))}" disabled>${icon('send')}</button></form>
        <p class="tbc-foot">${esc(T("TutorBook's assistant, with the team on hand"))} · <a href="#/privacy">${esc(T('Privacy'))}</a></p>
      </section>`;
    document.body.appendChild(W);
    L = W.querySelector('.tbc-log');
    watchLog();
    W.querySelector('.tbc-dim').addEventListener('click', () => collapse());
    wire();
    launcher();
  }

  function launcher() {
    const wrap = document.querySelector('.fab-wrap'); if (!wrap || wrap.querySelector('.fab-chat')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fab fab-chat'; b.id = 'tbcLaunch';
    b.setAttribute('aria-label', 'Chat with ' + (CFG.assistantName || B.name)); b.setAttribute('aria-controls', 'tbc'); b.setAttribute('aria-expanded', String(ST.open));
    b.innerHTML = SVG.agent('lg') + '<i class="tbc-on" aria-hidden="true"></i><span class="tbc-badge" hidden></span>';
    b.addEventListener('click', () => (ST.open ? collapse() : open()));
    wrap.appendChild(b); badge();
  }
  function badge() { const el = document.querySelector('#tbcLaunch .tbc-badge'); if (!el) return; el.hidden = !ST.unread; el.textContent = ST.unread > 9 ? '9+' : ST.unread; const l = document.getElementById('tbcLaunch'); if (l) l.setAttribute('aria-label', ST.unread ? `Chat with ${CFG.assistantName || B.name}, ${ST.unread} new` : 'Chat with ' + (CFG.assistantName || B.name)); }

  function wire() {
    const p = panel(), ta = $('textarea', p), send = $('.tbc-send', p), menu = $('.tbc-opts', p), mbtn = $('[data-menu]', p), lmenu = $('.tbc-langs', p), lbtn = $('[data-langs]', p);
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; send.disabled = !ta.value.trim(); };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !phone()) { e.preventDefault(); $('.tbc-comp', p).requestSubmit(); } });
    $('.tbc-comp', p).addEventListener('submit', (e) => { e.preventDefault(); const v = ta.value.trim(); if (!v) return; ta.value = ''; grow(); say(v); if (!phone()) ta.focus(); });
    p.addEventListener('click', (e) => {
      if (e.target.closest('[data-min]')) collapse();
      const ch = e.target.closest('.tbc-chip'); if (ch) chip(ch.dataset.v || ch.textContent);
      const of = e.target.closest('[data-offer]'); if (of && phone()) setTimeout(collapse, 60);
      const a = e.target.closest('[data-act]'); if (a) { showMenu(false); act(a.dataset.act); }
      const sl = e.target.closest('[data-setlang]'); if (sl) { showMenu(false, lmenu, lbtn); setLang(sl.dataset.setlang, true); }
      if (e.target.closest('.tbc-jump')) scrollEnd(true);
    });
    mbtn.addEventListener('click', () => { showMenu(false, lmenu, lbtn); showMenu(menu.hidden); });
    lbtn.addEventListener('click', () => { showMenu(false); showMenu(lmenu.hidden, lmenu, lbtn); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.tbc-menu, [data-menu], [data-langs]')) { if (!menu.hidden) showMenu(false); if (!lmenu.hidden) showMenu(false, lmenu, lbtn); } });
    p.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!menu.hidden) { showMenu(false); mbtn.focus(); } else if (!lmenu.hidden) { showMenu(false, lmenu, lbtn); lbtn.focus(); } else collapse(); } });
    $('.tbc-page', p).addEventListener('scroll', () => { const pg = $('.tbc-page', p); if (pg.scrollHeight - pg.scrollTop - pg.clientHeight < 40) $('.tbc-jump', p).hidden = true; }, { passive: true });
    // teaser
    const tz = $('.tbc-teaser', W);
    $('.tbc-tx', tz).addEventListener('click', () => { teaser(false); ssSet('tb.chat.nudged', '1'); });
    $('.tbc-tt', tz).addEventListener('click', () => { teaser(false); open(); });
    // keep the composer above the phone keyboard
    if (window.visualViewport) { const vv = window.visualViewport; const fit = () => { if (ST.open && phone()) { sheet(); scrollEnd(); } }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    window.addEventListener('hashchange', () => { const app = /^#\/(portal|staff|admin|class|meet)/.test(location.hash); if (app && ST.open) collapse(true); nudge(); });
    window.addEventListener('storage', (e) => { if (!live && e.key === LSC && ST.chat) refresh(); if (!live && e.key === LSCFG) S.hello().then(() => {}); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedule(500); });
  }
  function showMenu(on, m0, b0) { const p = panel(); if (!p) return; const m = m0 || $('.tbc-opts', p); const b = b0 || $('[data-menu]', p); if (on) { m.hidden = false; requestAnimationFrame(() => m.classList.add('on')); b.setAttribute('aria-expanded', 'true'); const f = $('[aria-checked=true], button, a', m); f && f.focus(); } else { m.classList.remove('on'); b.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!m.classList.contains('on')) m.hidden = true; }, 220); } }

  function setLang(c, picked) {
    if (!LG.langs.some((x) => x[0] === c)) c = 'en';
    if (picked) { CLpicked = true; lsSet(LSL, c); }
    if (c === CL && W) return;
    CL = c; if (!W) return;
    const wasOpen = ST.open; const draft = W.querySelector('textarea') ? W.querySelector('textarea').value : '';
    W.remove(); W = null; ST.open = false; mount(); draw();
    if (wasOpen) { open({ force: true }); const ta = $('textarea', panel()); ta.value = draft; }
    if (picked && wasOpen && ST.chat && ST.chat.msgs && ST.chat.msgs.length) { addBubble({ id: rid('s'), who: 'sys', text: T('Chat language') + ': ' + langRow(c)[1] }); scrollEnd(true); }
  }
  function sheet() {
    const vv = window.visualViewport, vh = vv ? vv.height : innerHeight, top0 = vv ? vv.offsetTop : 0;
    const kb = innerHeight - vh > 120;   // keyboard up: use the space above it
    const h = Math.round(kb ? vh - 8 : Math.min(vh * 0.74, 620));
    W.style.setProperty('--tbc-h', h + 'px'); W.style.setProperty('--tbc-top', Math.round(top0 + vh - h) + 'px');
  }
  async function open(opts = {}) {
    mount(); teaser(false); ssSet('tb.chat.opened', '1');
    const p = panel(); if (ST.open && !opts.force) return;
    ST.open = true; ST.unread = 0; badge();
    W.classList.add('is-open'); p.hidden = false;
    const l = document.getElementById('tbcLaunch'); if (l) { l.setAttribute('aria-expanded', 'true'); l.classList.add('on'); }
    if (phone()) { lockScroll(true); sheet(); }
    if (!L.childElementCount) draw(); else scrollEnd(true);
    requestAnimationFrame(() => { p.classList.remove('closing'); p.classList.add('opening'); requestAnimationFrame(() => p.classList.add('in')); });
    setTimeout(() => { p.classList.remove('opening'); if (!phone()) $('textarea', p).focus(); else $('[data-min]', p).focus({ preventScroll: true }); }, reduce() ? 10 : 720);
    if (ST.chat) S.poll(ST.since, true).then((r) => r.chat && merge(r.chat)).catch(() => {});
    schedule(1500);
  }
  function collapse(quick) {
    if (!W || !ST.open) return; const p = panel();
    ST.open = false; showMenu(false); p.classList.remove('in'); p.classList.add('closing');
    const l = document.getElementById('tbcLaunch'); if (l) { l.setAttribute('aria-expanded', 'false'); l.classList.remove('on'); }
    if (phone()) lockScroll(false);
    setTimeout(() => { if (!ST.open) { p.hidden = true; p.classList.remove('closing'); W.classList.remove('is-open'); } }, quick || reduce() ? 10 : 420);
    if (!quick && l) l.focus({ preventScroll: true });
    schedule(4000);
  }

  /* ----- drawing messages ----- */
  function draw() {
    L.innerHTML = `<div class="tbc-day"><span>${esc(T('Today'))}</span></div>`;
    const msgs = ST.chat ? ST.chat.msgs : [];
    if (!msgs.length) { addBubble({ id: 'greet', who: 'bot', text: T(CFG.greeting || 'Hi, how can I help?'), at: nowIso(), chips: CFG.quickReplies || [] }, true); }
    else msgs.forEach((m) => addBubble(m, true));
    chipsFrom(msgs.length ? msgs[msgs.length - 1] : { who: 'bot', chips: CFG.quickReplies || [] });
    if (ST.chat && ST.chat.status === 'ended') endedCard();
    scrollEnd(true);
  }
  const linkify = (s) => esc(s).replace(/(^|\s)(#\/[a-z0-9\-/?=&~]+)/gi, '$1<a href="$2" data-offer>$2</a>').replace(/([\w.+-]+@[\w-]+\.[\w.-]+)/g, '<a href="mailto:$1">$1</a>').replace(/\n/g, '<br>');
  function addBubble(m, instant) {
    if (m.who === 'sys') { const d = document.createElement('div'); d.className = 'tbc-sys' + (instant ? '' : ' pop'); d.dataset.id = m.id; d.innerHTML = `<span>${esc(m.text)}</span>`; L.appendChild(d); return; }
    if (L.querySelector(`[data-id="${CSS.escape(m.id)}"]`)) return;
    const who = m.who === 'me' ? 'me' : 'them';
    const last = L.lastElementChild; const grp = last && last.dataset.who === who && last.dataset.by === (m.by || '');
    if (grp) last.classList.add('cont');
    const row = document.createElement('div');
    row.className = `tbc-msg ${who}${m.who === 'staff' ? ' staff' : ''}${instant ? '' : ' pop'}`; row.dataset.id = m.id; row.dataset.who = who; row.dataset.by = m.by || '';
    const tick = who === 'me' ? `<span class="tbc-tick ${m.seen ? 'seen' : m.pending ? '' : 'got'}" aria-label="${m.seen ? 'Seen' : m.pending ? 'Sending' : 'Delivered'}">${m.pending ? SVG.tick1 : SVG.tick2}</span>` : '';
    row.innerHTML = `${who === 'them' && !grp ? `<span class="tbc-mav">${m.who === 'staff' ? esc((m.by || 'T')[0]) : SVG.agent()}</span>` : '<span class="tbc-mav sp"></span>'}<div class="tbc-col">${m.who === 'staff' && !grp ? `<span class="tbc-by">${esc(T('{name} from the team', { name: m.by || 'TutorBook' }))}</span>` : ''}<div class="tbc-b" dir="auto">${linkify(m.text)}<span class="tbc-meta"><time datetime="${esc(m.at)}">${fmtTime(m.at)}</time>${tick}</span></div></div>`;
    if (who === 'me' && !grp && last) row.classList.add('first');
    if (!instant && who === 'them' && !reduce()) inkWords(row.querySelector('.tbc-b'));
    L.appendChild(row);
    if (m.offer) offerCard(m.offer, instant);
  }
  /* each word of a reply is "written" onto the line one after another */
  function inkWords(el) {
    const nodes = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('.tbc-meta') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    while (tw.nextNode()) nodes.push(tw.currentNode);
    const total = nodes.reduce((a, n) => a + (n.nodeValue.match(/\S+/g) || []).length, 0); const step = Math.min(42, 1100 / Math.max(1, total)); let k = 0;
    nodes.forEach((n) => { const f = document.createDocumentFragment(); n.nodeValue.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; } const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--d', Math.round(k++ * step) + 'ms'); s.textContent = w; f.appendChild(s); }); n.replaceWith(f); });
    const meta = el.querySelector('.tbc-meta'); if (meta) meta.style.setProperty('--d', Math.round(k * step) + 'ms');
  }
  /* keep every block a whole number of ruled lines tall, so the writing always sits on the lines */
  const RULE = 28;
  const snapRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((es) => es.forEach((e) => snap(e.target))) : null;
  function snap(el) {
    if (!el.isConnected || el.classList.contains('tbc-jump')) return;
    el.style.marginBottom = '0px';
    const cs = getComputedStyle(el); if (cs.position === 'absolute' || cs.display === 'none') return;
    const R = parseFloat(getComputedStyle(L).getPropertyValue('--R')) || RULE; // per-language line height
    const h = el.offsetHeight + (parseFloat(cs.marginTop) || 0); // layout size, so the opening animation's scale can't throw it off
    const r = Math.max(R, Math.ceil(h / R - 0.02) * R); el.style.marginBottom = Math.max(0, r - h) + 'px';
  }
  function watchLog() { if (!snapRO || !L) return; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { snapRO.observe(n); snap(n); } }))).observe(L, { childList: true }); }
  function offerCard(id, instant) {
    const o = (CFG.offers || []).find((x) => x.id === id && x.on !== false); if (!o) return;
    const d = document.createElement('div'); d.className = 'tbc-card' + (instant ? '' : ' pop');
    d.innerHTML = `<span class="tbc-card-rib" aria-hidden="true"></span><b>${esc(T(o.title))}</b><p>${esc(T(o.pitch || ''))}</p><a class="tbc-card-btn" href="${esc(o.link || '#/book')}" data-offer>${esc(T(o.button || 'Open'))}${icon('chev')}</a>`;
    L.appendChild(d);
  }
  function chipsFrom(m) {
    const box = $('.tbc-chips', panel()); const list = m && m.who !== 'me' && ST.chat?.status !== 'ended' ? (m.chips || []) : [];
    box.innerHTML = list.map((c, i) => `<button type="button" class="tbc-chip" style="--i:${i}" data-v="${esc(c)}">${esc(T(c))}</button>`).join('');
    box.classList.toggle('has', !!list.length);
  }
  function typing(on, by) {
    const ex = L.querySelector('.tbc-typing');
    const st = $('.tbc-st', panel());
    if (on && !ex) { const d = document.createElement('div'); d.className = 'tbc-msg them tbc-typing pop'; d.innerHTML = `<span class="tbc-mav">${by ? esc(by[0]) : SVG.agent()}</span><div class="tbc-col"><div class="tbc-b"><i></i><i></i><i></i><span class="sr-only">${esc(T('typing…'))}</span></div></div>`; L.appendChild(d); scrollEnd(); st.textContent = T('typing…'); st.classList.add('typ'); }
    if (!on && ex) { ex.remove(); st.textContent = T(CFG.status || 'Usually replies straight away'); st.classList.remove('typ'); }
  }
  function scrollEnd(force) {
    const pg = $('.tbc-page', panel()); if (!pg) return;
    const near = pg.scrollHeight - pg.scrollTop - pg.clientHeight < 160;
    if (force || near) pg.scrollTo({ top: pg.scrollHeight, behavior: force || reduce() ? 'auto' : 'smooth' });
    else $('.tbc-jump', panel()).hidden = false;
  }
  function seenAll() { $$('.tbc-msg.me .tbc-tick', L).forEach((t) => { t.className = 'tbc-tick seen'; t.innerHTML = SVG.tick2; t.setAttribute('aria-label', 'Seen'); }); }

  /* ----- sending ----- */
  function chip(v) {
    const o = (CFG.offers || []).find((x) => x.on !== false && x.button === v);
    if (/^(Open careers page)$/i.test(v)) { go('/careers'); if (phone()) collapse(); return; }
    if (/^Call /i.test(v) || v === 'Call the office') { location.href = 'tel:' + (B.contact.phoneIntl || B.contact.phone); return; }
    if (v === 'WhatsApp us') { window.open(waLink("Hi TutorBook, I've got a question."), '_blank', 'noopener'); return; }
    if (o && o.button === v) { location.hash = o.link.replace(/^#/, ''); if (phone()) collapse(); return; }
    if (v === 'Pick a time myself') { go('/book'); if (phone()) collapse(); return; }
    say(T(v), v);
  }
  let Q = Promise.resolve();
  function say(text, en) {
    const box = $('.tbc-chips', panel()); box.innerHTML = ''; box.classList.remove('has');
    const temp = { id: 'tmp' + Date.now() + Math.random().toString(16).slice(2, 6), who: 'me', text, at: nowIso(), pending: true };
    addBubble(temp); scrollEnd(true);
    Q = Q.then(() => process(text, temp, en)).catch(() => { ST.busy = false; });
    return Q;
  }
  async function process(text, temp, en) {
    ST.busy = true; const t0 = Date.now();
    let r;
    try { r = await S.send(text); }
    catch (e) { const el = L.querySelector(`[data-id="${temp.id}"]`); if (el) el.classList.add('err'); toast(e.message || 'Could not send. Check your connection.', 'err'); ST.busy = false; return; }
    const el = L.querySelector(`[data-id="${temp.id}"]`); if (el) { el.dataset.id = r.mine; const tk = $('.tbc-tick', el); if (tk) { tk.className = 'tbc-tick got'; tk.innerHTML = SVG.tick2; tk.setAttribute('aria-label', 'Delivered'); } }
    ST.chat = Object.assign(ST.chat || {}, r.chat, { msgs: ((ST.chat && ST.chat.msgs) || []).concat((r.chat.msgs || []).filter((m) => !(ST.chat && ST.chat.msgs || []).some((x) => x.id === m.id))) });
    if (r.human) { ST.busy = false; ST.since = last(); schedule(1500); return; }
    let replies = (r.chat.msgs || []).filter((m) => m.who === 'bot');
    if (r.local) { const o = local(text, en); const rr = await S.botLocal(o, r.chat.msgs.length ? r.chat.msgs[r.chat.msgs.length - 1].at : '').catch(() => null); replies = rr && rr.chat ? (rr.chat.msgs || []).filter((m) => m.who === 'bot') : [{ id: rid('m'), who: 'bot', text: o.reply, at: nowIso(), chips: o.chips, offer: o.offer }]; if (rr && rr.chat) mergeMsgs(rr.chat.msgs); }
    await play(replies, Date.now() - t0);
    ST.busy = false; ST.since = last(); schedule(4000);
  }
  /* Built-in replies (no AI key, or the monthly cap is reached). They're written in English; in another language
     the fixed lines are swapped for their translations, and anything that can't be said properly becomes an honest hand-over. */
  function local(text, en) {
    const o = brain(ST.chat, en || text);
    if (CL === 'en') return o;
    if (has(o.reply)) o.reply = T(o.reply);
    else { o.reply = T("Thanks. I'll pass this to the team so they can reply properly.") + '\n\n' + T("What's the best number or email for you?"); o.handoff = o.handoff || !/[A-Za-z]/.test(text); o.chips = ['Leave my number']; }
    o.lead = Object.assign({}, o.lead, { language: langRow(CL)[2] });
    return o;
  }
  /* Human pacing: "seen", a pause to read, then typing for about as long as a person would take */
  async function play(replies, spent) {
    if (!replies.length) return;
    await sleep(Math.max(0, 450 - spent)); seenAll();
    for (const m of replies) {
      const parts = String(m.text).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
      for (let i = 0; i < parts.length; i++) {
        const fast = reduce();
        await sleep(fast ? 50 : i ? 350 : Math.max(0, 500 - spent));
        typing(true);
        await sleep(fast ? 100 : Math.max(250, Math.min(1900, 300 + parts[i].length * 13) - (i ? 0 : Math.min(spent, 1500))));
        typing(false);
        const last = i === parts.length - 1;
        addBubble(Object.assign({}, m, { id: m.id + (last ? '' : '-' + i), text: parts[i], offer: last ? m.offer : '', chips: last ? m.chips : [] }));
        if (!ST.open) { ST.unread++; badge(); }
        scrollEnd();
      }
      chipsFrom(m);
    }
  }
  function mergeMsgs(msgs) { if (!ST.chat) return; (msgs || []).forEach((m) => { if (!ST.chat.msgs.some((x) => x.id === m.id)) ST.chat.msgs.push(m); }); }
  const last = () => { const m = ST.chat && ST.chat.msgs; return m && m.length ? m[m.length - 1].at : ''; };

  /* New messages from the team (polling in live mode, storage events in demo mode) */
  async function merge(c) {
    if (!c) return;
    const fresh = (c.msgs || []).filter((m) => !ST.chat || !ST.chat.msgs.some((x) => x.id === m.id));
    const prevMode = ST.chat && ST.chat.mode;
    ST.chat = Object.assign(ST.chat || { msgs: [] }, { id: c.id, status: c.status, mode: c.mode, saved: c.saved, name: c.name });
    if (W && ST.open) { typing(!!c.staffTyping && !ST.busy, 'T'); }
    if (!fresh.length) return;
    mergeMsgs(fresh);
    if (!W || ST.busy) return;
    for (const m of fresh) {
      if (m.who === 'me' || m.who === 'bot') continue; // ours, already shown
      typing(false); addBubble(m); if (m.who === 'staff') { seenAll(); if (!ST.open) { ST.unread++; badge(); teaser(true, `${m.by || 'TutorBook'}: ${m.text}`); } }
      chipsFrom(m);
    }
    if (prevMode !== c.mode && c.mode === 'human') $('.tbc-st', panel()).textContent = T('The team is here');
    ST.since = last(); scrollEnd();
  }
  async function refresh() { try { const r = await S.poll(ST.since, ST.open); if (r.chat) merge(r.chat); } catch (e) {} }
  function schedule(ms) {
    clearTimeout(ST.pollT); if (!live || !ST.chat || ST.chat.status === 'ended') return;
    const idle = Date.now() - new Date(last() || 0) > 15 * 60000;
    const gap = ms || (ST.open ? (ST.chat.mode === 'human' ? 3000 : 5000) : idle ? 60000 : 20000);
    ST.pollT = setTimeout(async () => { if (document.visibilityState === 'visible' && !ST.busy) await refresh(); schedule(); }, gap);
  }

  /* ----- menu actions, saving, ending ----- */
  async function act(a) {
    if (a === 'human') return say(T('Can I talk to someone from the team?'), 'Can I talk to someone from the team?');
    if (a === 'save') return saveCard();
    if (a === 'copy') {
      if (!ST.chat || !ST.chat.saved) return saveCard('copy');
      try { const r = await S.copy(); toast(r.ok ? T('Sent. Check your inbox.') : 'Copies are emailed on the live site.'); } catch (e) { toast(e.message, 'err'); }
    }
    if (a === 'end') return endCard();
  }
  function saveCard(why) {
    const ex = L.querySelector('.tbc-form'); if (ex) ex.remove();
    const d = document.createElement('form'); d.className = 'tbc-form pop';
    const wording = T('Yes, email me TutorBook news and offers now and then. I can unsubscribe at any time.');
    const opt = `<i>(${esc(T('optional'))})</i>`;
    d.innerHTML = `<b>${esc(why === 'copy' ? T('Where should we send it?') : T('Carry on later'))}</b><p>${esc(why === 'copy' ? T("Pop your email in and we'll send a copy of this chat.") : T("Pop your email in and we'll send you a link back to this chat. No account needed."))}</p>
      <label><span>${esc(T('First name'))} ${opt}</span><input name="name" autocomplete="given-name" maxlength="60"></label>
      <label><span>${esc(T('Email'))}</span><input name="email" type="email" required autocomplete="email" inputmode="email" maxlength="120" dir="ltr"></label>
      <label class="tbc-chk"><input type="checkbox" name="marketing"><span>${esc(wording)} ${opt}</span></label>
      <div class="tbc-row"><button class="tbc-btn" type="submit">${esc(why === 'copy' ? T('Send it') : T('Save my chat'))}</button><button class="tbc-btn ghost" type="button" data-x>${esc(T('No thanks'))}</button></div>
      <small>${esc(T('We only use your email for this chat unless you tick the box.'))} <a href="#/privacy">${esc(T('Privacy notice'))}</a></small>`;
    L.appendChild(d); scrollEnd(true); setTimeout(() => $('input[name=name]', d).focus({ preventScroll: true }), 300);
    d.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { d.classList.add('out'); setTimeout(() => d.remove(), 250); ssSet('tb.chat.savenag', '1'); } });
    d.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = formData(d); const btn = $('[type=submit]', d); btn.disabled = true;
      try {
        const r = await S.save({ name: f.name, email: f.email, marketing: !!f.marketing, wording: f.marketing ? wording : '', page: path() });
        ST.chat = Object.assign(ST.chat || { msgs: [] }, { saved: true, name: f.name || (ST.chat && ST.chat.name) }); if (r.chat) { ST.chat.id = r.chat.id; mergeMsgs(r.chat.msgs); }
        d.outerHTML = `<div class="tbc-sys pop"><span>${icon('check')} ${esc(live ? T("Saved. We've emailed you a link back to this chat.") : 'Saved. On the live site we\'d email a link back to this chat.')}</span></div>`;
        if (why === 'copy' && live) S.copy().catch(() => {});
        scrollEnd(true);
      } catch (er) { btn.disabled = false; toast(er.message, 'err'); }
    });
  }
  function endCard() {
    const ex = L.querySelector('.tbc-form'); if (ex) ex.remove();
    const d = document.createElement('form'); d.className = 'tbc-form end pop';
    d.innerHTML = `<b>${esc(T('End this chat?'))}</b><p>${esc(T('You can start a new one any time.'))}</p>${ST.chat && ST.chat.saved ? `<label class="tbc-chk"><input type="checkbox" name="copy" checked><span>${esc(T('Email me a copy'))}</span></label>` : ''}<div class="tbc-row"><button class="tbc-btn danger" type="submit">${esc(T('End chat'))}</button><button class="tbc-btn ghost" type="button" data-x>${esc(T('Keep chatting'))}</button></div>`;
    L.appendChild(d); scrollEnd(true);
    d.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { d.classList.add('out'); setTimeout(() => d.remove(), 250); } });
    d.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = formData(d);
      try { const r = await S.end(!!f.copy); d.remove(); if (ST.chat) ST.chat.status = 'ended'; addBubble({ id: rid('s'), who: 'sys', text: r.emailed ? T('Chat ended. A copy is on its way to your inbox.') : T('Chat ended') }); endedCard(); chipsFrom(null); clearTimeout(ST.pollT); }
      catch (er) { toast(er.message, 'err'); }
    });
  }
  function endedCard() {
    const d = document.createElement('div'); d.className = 'tbc-card ended pop';
    d.innerHTML = `<b>${esc(T('Thanks for chatting'))}</b><p>${esc(T('Need anything else? Start a new chat whenever you like.'))}</p><button type="button" class="tbc-card-btn" data-new>${esc(T('Start a new chat'))}${icon('chev')}</button>`;
    L.appendChild(d); scrollEnd(true);
    $('[data-new]', d).addEventListener('click', () => { ST.chat = null; ST.since = ''; draw(); $('textarea', panel()).focus(); });
  }

  /* ----- gentle prompts: a one-line teaser by the button, once per visit, timed by page (never pops the chat open) ----- */
  let nudgeT = 0;
  function teaser(on, text) {
    if (!W) return; const tz = $('.tbc-teaser', W);
    if (on) { $('.tbc-ttx', tz).textContent = text; tz.hidden = false; requestAnimationFrame(() => tz.classList.add('on')); }
    else { tz.classList.remove('on'); setTimeout(() => { if (!tz.classList.contains('on')) tz.hidden = true; }, 300); }
  }
  function nudge() {
    clearTimeout(nudgeT);
    const n = CFG.nudge || {}; if (!n.on || CFG.enabled === false) return;
    if (ssGet('tb.chat.nudged') || ssGet('tb.chat.opened') || (ST.chat && ST.chat.msgs.length)) return;
    if (/^\/(portal|staff|admin|class|meet|login|signup|book|level-check|checkout|basket|consultation)/.test(path())) return;
    const p = path(); const key = p === '/' ? 'home' : p === '/prices' ? 'prices' : p === '/faq' ? 'faq' : 'other';
    let secs = +(n[key] || n.other || 75); if (phone()) secs += +(n.mobileExtra || 30);
    nudgeT = setTimeout(() => { if (ST.open || ssGet('tb.chat.nudged')) return; ssSet('tb.chat.nudged', '1'); teaser(true, T((n.pages || {})[p] || n.text || 'Any questions? Just ask here.')); setTimeout(() => teaser(false), 14000); }, secs * 1000);
  }

  /* ----- start ----- */
  async function boot() {
    let chat = null;
    await loadLangs();
    try { chat = await S.hello(); } catch (e) { return; }
    if (!CFG || CFG.enabled === false) return;
    mount(); ST.chat = chat ? Object.assign({ msgs: [] }, chat) : null; ST.since = last();
    if (ST.chat) { const staffNew = ST.chat.msgs.filter((m) => m.who === 'staff' && !m.seen).length; if (staffNew) { ST.unread = staffNew; badge(); } }
    // keep the button in the corner even if the page shell is drawn again
    new MutationObserver(() => launcher()).observe(document.body, { childList: true, subtree: true });
    const q = new URLSearchParams(location.search); const tok = q.get('chat');
    if (tok) {
      q.delete('chat'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      try { const r = await S.resume(tok); ST.chat = Object.assign({ msgs: [] }, r.chat); ST.since = last(); draw(); open(); } catch (e) { toast(e.message, 'err'); }
    } else if (location.hash === '#chat') { location.replace(location.pathname + location.search + '#/'); open(); }
    window.addEventListener('hashchange', () => { if (location.hash === '#chat') { history.back(); open(); } });
    nudge(); schedule();
    // the site's own language picker: follow it unless the visitor chose a language inside the chat
    let lastSite = siteLang();
    const follow = () => { const sl = siteLang(); if (sl === lastSite) return; lastSite = sl; if (!CLpicked) setLang(LG.langs.some((x) => x[0] === sl) ? sl : 'en'); };
    new MutationObserver(follow).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'class'] });
    document.addEventListener('click', () => setTimeout(follow, 400));
  }
  window.TBChat = { open: () => open(), close: () => collapse(), say: (t) => { open(); setTimeout(() => say(t), 500); }, brain: (t) => brain(null, t), get live() { return live; }, get ai() { return aiOn; } };
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-chat], a[href="#chat"]'); if (a) { e.preventDefault(); open(); if (a.dataset.chat) setTimeout(() => say(a.dataset.chat), 600); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 400)); else setTimeout(boot, 400);

  /* =========================================================================
     Admin > Live chat
     ========================================================================= */
  const tag = (t, cls = '') => `<span class="tag ${cls}">${esc(t)}</span>`;
  const FCLS = { hot: 'rose', warm: 'sun', cold: 'grey', junk: 'grey', existing: '', tutor: '' };
  route('/admin/chat', ({ query }) => App.page('admin', { title: 'Live chat' }, (body, u) => adminPage(body, u, query || {})), { area: 'app', title: 'Live chat' });

  function adminPage(body, u, query) {
    let tab = query.tab || 'chats', sel = query.c || '', fl = 'all', list = [], cur = null, info = {}, q = '', timer = 0;
    body.innerHTML = `<div class="tbca"><div class="tabs" role="tablist" style="margin-bottom:16px">${[['chats', 'Chats and leads'], ['train', 'Train the assistant'], ['key', 'AI key and costs']].map(([k, l]) => `<button class="chip ${k === tab ? 'on' : ''}" role="tab" aria-selected="${k === tab}" data-tab="${k}">${l}</button>`).join(' ')}</div><div id="tbcaBody"></div></div>`;
    const host = $('#tbcaBody', body);
    const stop = () => clearTimeout(timer);
    window.addEventListener('hashchange', stop, { once: true });
    body.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; $$('[data-tab]', body).forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); }); stop(); show(); } });

    async function loadList() { try { const r = await S.list(); list = r.chats || []; info = r; } catch (e) { toast(e.message, 'err'); } }
    async function show() {
      if (tab === 'chats') { await loadList(); if (sel) { const r = await S.get(sel).catch(() => null); cur = r && r.chat; } drawChats(); poll(); }
      else if (tab === 'train') drawTrain(await S.cfgGet());
      else drawKey(await S.cfgGet());
    }
    function poll() { stop(); timer = setTimeout(async () => { if (!document.body.contains(host) || tab !== 'chats') return; const typing = document.activeElement && document.activeElement.id === 'tbcaIn'; await loadList(); if (sel) { const r = await S.get(sel).catch(() => null); if (r && r.chat && (!cur || r.chat.at !== cur.at)) { cur = r.chat; if (!typing) drawChats(); else drawThreadOnly(); } else if (!typing) drawList(); } else drawList(); poll(); }, live ? 5000 : 2500); }

    function drawChats() {
      host.innerHTML = `${!live ? '<p class="small muted" style="margin:0 0 12px">Demo mode: chats from this browser show here. Open the website in another tab, chat, then reply here to see the team take over.</p>' : ''}${live && !info.ai ? `<div class="panel" style="background:var(--sun-2);border:0;margin-bottom:14px"><b>The AI isn't switched on yet.</b> <span class="small">Chats are being answered by the simple built-in replies. Add your Anthropic key under <a class="link" href="#/admin/chat?tab=key">AI key and costs</a>.</span></div>` : ''}
        <div class="tbca-folders" role="group" aria-label="Lead folders"></div>
        <div class="tbca-grid"><div class="panel tbca-list"><label class="sr-only" for="tbcaQ">Search chats</label><input id="tbcaQ" class="tbca-q" type="search" placeholder="Search names, numbers, messages" value="${esc(q)}"><div id="tbcaItems"></div></div><div class="panel tbca-thread" id="tbcaThread"></div></div>`;
      drawList(); drawThreadOnly();
      $('#tbcaQ', host).addEventListener('input', (e) => { q = e.target.value.toLowerCase(); drawList(); });
    }
    function drawList() {
      const fb = $('.tbca-folders', host); if (!fb) return;
      const count = (f) => list.filter((c) => (c.lead || {}).folder === f).length;
      fb.innerHTML = [['all', 'All', list.length]].concat(FOLDERS.map(([k, l]) => [k, l, count(k)])).map(([k, l, n]) => `<button class="chip ${fl === k ? 'on' : ''}" data-fl="${k}" aria-pressed="${fl === k}">${esc(l)} <b>${n}</b></button>`).join('');
      const items = list.filter((c) => (fl === 'all' || (c.lead || {}).folder === fl) && (!q || [c.name, c.email, c.phone, c.last, (c.lead || {}).summary].join(' ').toLowerCase().includes(q)));
      const now = Date.now();
      $('#tbcaItems', host).innerHTML = items.length ? items.map((c) => { const l = c.lead || {}; const liveNow = c.status !== 'ended' && now - new Date(c.at) < 3 * 60000; return `<button class="tbca-item ${c.unread ? 'unread' : ''}" data-c="${esc(c.id)}" aria-current="${c.id === sel}"><span class="tbca-av ${l.folder || 'cold'}">${esc((c.name || 'V')[0].toUpperCase())}${liveNow ? '<i title="On the site now"></i>' : ''}</span><span class="grow" style="min-width:0"><span class="tbca-top"><b>${esc(c.name || 'Visitor')}</b>${tag(FL[l.folder] || 'Cold', FCLS[l.folder] || 'grey')}${c.handoffAt && c.mode !== 'human' ? tag('wants a person', 'rose') : ''}</span><span class="tbca-last">${c.lastWho === 'me' ? '' : 'You: '}${esc(c.last || '')}</span><span class="tbca-sub">${ago(c.at)}${l.year ? ' · ' + esc(l.year) : ''}${l.subject ? ' · ' + esc(l.subject) : ''}${l.score != null ? ' · score ' + l.score : ''}${c.mode === 'human' ? ' · team replying' : ''}</span></span>${c.unread ? `<span class="tbca-n">${c.unread}</span>` : ''}</button>`; }).join('') : `<div class="empty" style="padding:30px 10px;text-align:center"><p class="muted">${list.length ? 'Nothing in this folder.' : 'No chats yet. They appear here as soon as someone writes.'}</p><button class="btn btn-sm btn-ghost" data-try>Try the chat yourself</button></div>`;
      $$('[data-fl]', fb).forEach((b) => b.onclick = () => { fl = b.dataset.fl; drawList(); });
    }
    function drawThreadOnly() {
      const th = $('#tbcaThread', host); if (!th) return;
      if (!cur) { th.innerHTML = `<div style="padding:40px 10px;text-align:center"><p class="muted">Pick a chat to read it, reply, or move it to another folder.</p><p class="small muted">Hot: ready to book. Warm: interested. Cold: browsing. Not serious: homework, spam and tests. Families: already with TutorBook. Tutor jobs: wants to work for you.</p></div>`; return; }
      const c = cur, l = c.lead || {};
      const wa = c.phone ? waLink(`Hi${c.name ? ' ' + c.name : ''}, it's TutorBook. Thanks for chatting with us on the website.`).replace(/wa\.me\/\d+/, 'wa.me/' + String(c.phone).replace(/\D/g, '').replace(/^0/, '44')) : '';
      th.innerHTML = `<div class="tbca-head"><div class="grow"><h2 style="margin:0">${esc(c.name || 'Visitor')}</h2><span class="small muted">${esc([c.email, c.phone].filter(Boolean).join(' · ') || 'No contact details yet')}${c.marketing ? ' · said yes to marketing emails' : ''}</span></div>
          <label class="sr-only" for="tbcaF">Folder</label><select id="tbcaF" class="tbca-sel">${FOLDERS.map(([k, n]) => `<option value="${k}" ${l.folder === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="tbca-lead"><div class="meter" title="Lead score ${l.score || 0} of 100"><i style="width:${l.score || 0}%"></i></div><p style="margin:8px 0 4px"><b>${esc(l.summary || 'No summary yet.')}</b></p><p class="small muted" style="margin:0">${[l.child && 'Child: ' + l.child, l.year, l.subject, l.goal && 'Goal: ' + l.goal, l.when && 'When: ' + l.when, l.mode, l.language && 'Language: ' + l.language, l.why && 'Why: ' + l.why, c.page && 'Page: ' + c.page].filter(Boolean).map(esc).join(' · ')}</p>
          <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">${c.phone ? `<a class="btn btn-xs" href="tel:${esc(c.phone)}">${icon('phone')}Call</a><a class="btn btn-xs btn-ghost" href="${esc(wa)}" target="_blank" rel="noopener">${icon('whatsapp')}WhatsApp</a>` : ''}${c.email ? `<a class="btn btn-xs btn-ghost" href="${esc(mailLink('Your chat with TutorBook', '', c.email))}">${icon('mail')}Email</a>` : ''}${c.enquiryId ? `<a class="btn btn-xs btn-ghost" href="#/admin/enquiries">${icon('file')}In enquiries</a>` : ''}<button class="btn btn-xs btn-ghost" data-del style="color:var(--bad)">${icon('trash')}Delete</button></div></div>
        <div class="tbca-log" id="tbcaLog">${(c.msgs || []).map((m) => m.who === 'sys' ? `<div class="tbca-sys">${esc(m.text)} · ${fmtTime(m.at)}</div>` : `<div class="tbca-m ${m.who}"><div class="tbca-b">${m.who === 'staff' ? `<span class="small"><b>${esc(m.by || 'Team')}</b></span><br>` : ''}${esc(m.text).replace(/\n/g, '<br>')}${m.offer ? `<span class="tag" style="margin-top:6px">Showed: ${esc(((CFG.offers || []).find((o) => o.id === m.offer) || {}).title || m.offer)}</span>` : ''}<span class="tbca-t">${m.who === 'bot' ? (m.local ? 'Built-in reply · ' : 'Assistant · ') : ''}${fmtTime(m.at)}</span></div></div>`).join('')}</div>
        <form class="tbca-comp" id="tbcaForm"><label class="sr-only" for="tbcaIn">Reply</label><textarea id="tbcaIn" rows="2" placeholder="${c.mode === 'human' ? 'Reply as ' + esc(((DB.me() || {}).name || 'TutorBook').split(' ')[0]) : 'Type to take over from the assistant'}"></textarea><div class="row" style="gap:8px;justify-content:space-between;flex-wrap:wrap"><span class="small muted">${c.mode === 'human' ? 'You are replying. The assistant is paused for 30 minutes after your last message.' : 'The assistant is replying. Sending a message takes over.'}</span><span class="row" style="gap:8px">${c.mode === 'human' ? '<button type="button" class="btn btn-sm btn-ghost" data-release>Hand back to the assistant</button>' : ''}<button class="btn btn-sm">${icon('send')}Send</button></span></div></form>`;
      const lg = $('#tbcaLog', th); lg.scrollTop = lg.scrollHeight;
      $('#tbcaF', th).onchange = async (e) => { const r = await S.folder(c.id, e.target.value); cur = r.chat; toast('Moved to ' + FL[e.target.value]); await loadList(); drawList(); };
      let tt = 0; $('#tbcaIn', th).addEventListener('input', () => { if (Date.now() - tt > 4000) { tt = Date.now(); S.typing(c.id); } });
      $('#tbcaIn', th).addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('#tbcaForm', th).requestSubmit(); });
      $('#tbcaForm', th).onsubmit = async (e) => { e.preventDefault(); const v = $('#tbcaIn', th).value.trim(); if (!v) return; try { const r = await S.reply(c.id, v); cur = r.chat; await loadList(); drawChats(); setTimeout(() => $('#tbcaIn', host) && $('#tbcaIn', host).focus(), 50); } catch (er) { toast(er.message, 'err'); } };
      const rel = $('[data-release]', th); if (rel) rel.onclick = async () => { const r = await S.release(c.id); cur = r.chat; drawThreadOnly(); toast('The assistant is back on this chat'); };
      $('[data-del]', th).onclick = async () => { if (!(await TB.confirmBox('Delete this chat? This cannot be undone. Any enquiry made from it stays in Enquiries.', { ok: 'Delete', danger: true }))) return; await S.remove(c.id); cur = null; sel = ''; await loadList(); drawChats(); };
    }
    host.addEventListener('click', async (e) => {
      const it = e.target.closest('[data-c]'); if (it) { sel = it.dataset.c; history.replaceState(null, '', '#/admin/chat?c=' + sel); const r = await S.get(sel).catch(() => null); cur = r && r.chat; drawList(); drawThreadOnly(); if (matchMedia('(max-width: 899px)').matches) $('#tbcaThread', host).scrollIntoView({ behavior: 'smooth' }); }
      if (e.target.closest('[data-try]')) open();
    });

    function drawTrain(r) {
      const c = r.cfg; const def = r.defaults || {};
      const ta = (name, label, value, rows, hint) => `<div class="field full"><label for="tc_${name}">${esc(label)}</label><textarea id="tc_${name}" name="${name}" rows="${rows}">${esc(value || '')}</textarea>${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
      host.innerHTML = `<form class="tbca-train" id="tbcaTrain">
        <div class="panel form" style="margin-bottom:16px"><h2 class="full">The basics</h2>
          ${field({ name: 'enabled', label: 'Show the live chat on the website', type: 'checkbox', value: c.enabled !== false, full: true })}
          ${field({ name: 'assistantName', label: 'Name shown at the top', value: c.assistantName || '' })}
          ${field({ name: 'status', label: 'Status line', value: c.status || '' })}
          ${field({ name: 'greeting', label: 'First message', value: c.greeting || '', full: true })}
          ${ta('quickReplies', 'Quick replies under the first message (one per line, up to 4)', (c.quickReplies || []).join('\n'), 4)}
          ${field({ name: 'nudgeOn', label: 'Show a one-line hello by the chat button (once per visit, never opens the chat by itself)', type: 'checkbox', value: !!(c.nudge || {}).on, full: true })}
          ${field({ name: 'nudgeText', label: 'Hello text', value: (c.nudge || {}).text || '', full: true })}
          ${field({ name: 'nudgeHome', label: 'Seconds before it shows on the home page', type: 'number', value: (c.nudge || {}).home ?? 60 })}
          ${field({ name: 'nudgePrices', label: 'On the prices page', type: 'number', value: (c.nudge || {}).prices ?? 30 })}
        </div>
        <div class="panel form" style="margin-bottom:16px"><h2 class="full">How it talks and sells</h2><p class="small muted full" style="margin-top:-6px">Write it like you're briefing a new member of staff. The assistant follows this in every chat.</p>
          ${ta('persona', 'Voice and manners', c.persona, 12)}
          ${ta('sales', 'Guiding parents to book', c.sales, 12)}
          ${ta('facts', 'Facts about TutorBook (the only facts it will use)', c.facts, 12, 'Prices come from Classes and timetable and the Shop automatically, so you do not need to type them here.')}
          ${ta('leadRules', 'How to sort chats into folders', c.leadRules, 10)}
          ${ta('never', 'Never do this', c.never, 6)}
        </div>
        <div class="panel" style="margin-bottom:16px"><div class="panel-h"><h2>Questions and answers</h2><button type="button" class="btn btn-xs" data-addfaq>${icon('plus')}Add one</button></div><p class="small muted">Teach it your answers. It uses them in its own words, in any language.</p><div id="tbcaFaqs">${(c.faqs || []).map(faqRow).join('')}</div></div>
        <div class="panel" style="margin-bottom:16px"><h2>Next steps it can suggest</h2><p class="small muted">It suggests one at a time, only when it fits, as a card with a button.</p>${(c.offers || []).map((o, i) => `<fieldset class="tbca-offer form" data-i="${i}"><legend>${esc(o.title)}</legend>${field({ name: 'on', label: 'Suggest this', type: 'checkbox', value: o.on !== false, full: true })}${field({ name: 'title', label: 'Title', value: o.title })}${field({ name: 'button', label: 'Button', value: o.button })}${field({ name: 'link', label: 'Link', value: o.link, hint: 'A page on the site, for example #/book' })}${field({ name: 'pitch', label: 'One line', value: o.pitch })}${field({ name: 'when', label: 'When to suggest it', value: o.when, full: true })}<input type="hidden" name="id" value="${esc(o.id)}"></fieldset>`).join('')}</div>
        <div class="panel form" style="margin-bottom:16px"><h2 class="full">AI model and spending</h2>
          ${field({ name: 'model', label: 'Model', type: 'select', value: c.model, opts: [['claude-haiku-5-5', 'Claude Haiku 5.5 (fast, cheapest: about $0.10 in and $0.50 out per million tokens)'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5 (sharper, about 20 times the cost)'], ['claude-opus-5-5', 'Claude Opus 5.5 (most capable, about 40 times the cost)']] })}
          ${field({ name: 'monthlyCapUSD', label: 'Monthly spending limit (US$)', type: 'number', value: c.monthlyCapUSD ?? 20, hint: 'When it is reached, the simple built-in replies take over until next month.' })}
        </div>
        <div class="row tbca-save" style="gap:10px;flex-wrap:wrap"><button class="btn">${icon('check')}Save</button><button type="button" class="btn btn-ghost" data-tryit>${icon('chat')}Try it</button><button type="button" class="btn btn-ghost" data-reset style="color:var(--bad)">${icon('refresh')}Back to the starting version</button></div></form>`;
      const f = $('#tbcaTrain', host);
      f.addEventListener('click', async (e) => {
        if (e.target.closest('[data-addfaq]')) { $('#tbcaFaqs', host).insertAdjacentHTML('beforeend', faqRow({ q: '', a: '' })); $$('#tbcaFaqs .tbca-faq', host).pop().querySelector('input').focus(); }
        const rm = e.target.closest('[data-rmfaq]'); if (rm) rm.closest('.tbca-faq').remove();
        if (e.target.closest('[data-tryit]')) open();
        if (e.target.closest('[data-reset]') && (await TB.confirmBox('Put the assistant back to the starting version? Your edits to its wording, answers and offers are replaced.', { ok: 'Reset', danger: true }))) { await S.cfgSave({}, true); toast('Back to the starting version'); drawTrain(await S.cfgGet()); }
      });
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); const d = formData(f);
        const cfg = Object.assign({}, c, {
          enabled: !!d.enabled, assistantName: d.assistantName, status: d.status, greeting: d.greeting, quickReplies: String(d.quickReplies || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 4),
          nudge: Object.assign({}, def.nudge, c.nudge, { on: !!d.nudgeOn, text: d.nudgeText, home: +d.nudgeHome || 60, prices: +d.nudgePrices || 30 }),
          persona: d.persona, sales: d.sales, facts: d.facts, leadRules: d.leadRules, never: d.never, model: d.model, monthlyCapUSD: +d.monthlyCapUSD || 0,
          faqs: $$('.tbca-faq', f).map((r) => ({ q: $('input', r).value.trim(), a: $('textarea', r).value.trim() })).filter((x) => x.q && x.a),
          offers: $$('.tbca-offer', f).map((fs) => { const o = {}; $$('input', fs).forEach((i) => { o[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim(); }); return o; }),
        });
        try { await S.cfgSave(cfg); toast('Saved. The chat uses this straight away.'); } catch (er) { toast(er.message, 'err'); }
      });
    }
    const faqRow = (x) => `<div class="tbca-faq"><input aria-label="Question" placeholder="Question a parent might ask" value="${esc(x.q || '')}"><textarea aria-label="Answer" rows="2" placeholder="Your answer">${esc(x.a || '')}</textarea><button type="button" class="icon-btn" data-rmfaq aria-label="Remove this question">${icon('trash')}</button></div>`;

    function drawKey(r) {
      const owner = r.owner !== false && (DB.me() || {}).role === 'owner';
      host.innerHTML = `<div class="panel" style="margin-bottom:16px"><h2>Status</h2>
          <div class="kpis" style="margin-top:6px"><div class="kpi purple"><span>AI replies</span><b>${r.ai ? 'On' : 'Off'}</b><small>${r.ai ? esc(r.model) : live ? (r.hasKey ? 'Monthly limit reached' : 'No key yet') : 'Demo mode'}</small></div><div class="kpi"><span>Spent this month</span><b>$${(+r.spent || 0).toFixed(2)}</b><small>of $${(+r.cfg.monthlyCapUSD || 0).toFixed(0)} limit</small></div></div>
          ${r.lastError ? `<p class="small" style="color:var(--bad)">Last problem talking to the AI (${esc(r.lastError.at || '')}): ${esc(r.lastError.msg || '')}</p>` : ''}
          <p class="small muted">Without a key, or over the limit, the chat still works with simple built-in replies and still files leads. Chats never stop.</p></div>
        <div class="panel"><h2>Anthropic API key</h2>
          <p class="small">The assistant uses Claude by Anthropic. Make a key at <a class="link" href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a> (Settings, API keys), add some credit under Billing, then paste it here. It is stored on your server with your other keys and is never sent to the browser. You can also put it in <code>api/config.php</code> as <code>TB_AI_KEY</code>.</p>
          ${r.keyInConfig ? '<p class="small"><b>A key is set in config.php.</b></p>' : ''}
          ${!live ? '<p class="small muted">Demo mode: nothing typed here is stored.</p>' : owner ? `<form class="form" id="tbcaKey" style="grid-template-columns:1fr auto;align-items:end">${field({ name: 'apiKey', label: r.hasKey ? 'Replace the key' : 'API key', type: 'password', ph: 'sk-ant-…', attrs: 'autocomplete="off"' })}<button class="btn btn-sm">Save key</button></form>${r.hasKey && !r.keyInConfig ? '<button class="btn btn-xs btn-ghost" data-rmkey style="color:var(--bad);margin-top:8px">Remove the key</button>' : ''}` : '<p class="small muted">Only the owner can change the key.</p>'}</div>`;
      const kf = $('#tbcaKey', host); if (kf) kf.onsubmit = async (e) => { e.preventDefault(); const v = formData(kf).apiKey.trim(); if (!/^sk-ant-/.test(v)) return toast('That doesn\'t look like an Anthropic key. It starts with sk-ant-', 'err'); await DB.call('saveKeys', { service: 'anthropic', values: { apiKey: v } }); toast('Key saved'); drawKey(await S.cfgGet()); };
      const rk = $('[data-rmkey]', host); if (rk) rk.onclick = async () => { await DB.call('saveKeys', { service: 'anthropic', values: null }); toast('Key removed'); drawKey(await S.cfgGet()); };
    }
    show();
  }
})();

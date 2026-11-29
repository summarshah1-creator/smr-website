/* Luton Community Hub: lists.js (whole-app redesign, 29 Nov)
   One way to show lists everywhere: a coloured category icon, a plain name, one line about it,
   the whole row tappable, fine dividers. Phase 1: Tools page (search + section switch) and the
   group pages. Loaded straight after pdfsign.js, before app.js; styles in lists.css (.ls-). */
(window.LCH_EXT = window.LCH_EXT || []).push(L => {
'use strict';
const { V, SECTIONS, esc, tic } = L;
const T = L.T3 || {};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const si = T.si || (() => '');
const chev = () => `<svg class="ls-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the row ---------- */
const lsRow = (href, key, title, desc, extra = '') => `<li><a class="ls-row" href="#${esc(href)}">${tic(key, 'ti sm')}<span class="ls-tt"><b>${esc(title)}</b>${desc ? `<span>${esc(desc)}</span>` : ''}${extra}</span>${chev()}</a></li>`;
const lsList = (items, cls = '') => `<ul class="ls-list ${cls}" role="list">${items.join('')}</ul>`;
L.lsRow = lsRow; L.lsList = lsList; L.lsChev = chev;

/* ---------- Tools page: search + section switch + rows ---------- */
const TABS = [['find', 'Help', 'find'], ['fundsup', 'Funding', 'fundsup'], ['tools', 'Marketing', 'tools'], ['studio', 'Design', 'studio'], ['mine', 'Yours', 'mine']];
const TAB_GROUPS = { find: ['find', 'dirg'], fundsup: ['fundsup'], tools: ['tools'], studio: ['studio'], mine: ['mine'] };
/* coming soon, by section (matches the Coming soon tiles in f2.js) */
const SOON = { find: [['cs_volc', 'Volunteer Centre', '', 'Volunteer accounts, hours and certificates'], ['cs_lgw', 'Luton Gives Week', '', 'A week when local businesses give back'], ['cs_surplus', 'Surplus Share', 'soon-surplus', 'Food businesses pass surplus food to community groups'], ['cs_passon', 'Pass It On', 'soon-passon', 'Residents give away what they don’t need']], studio: [['cs_case', 'Case studies', '', 'Real Luton projects and what they achieved']] };
const soonRow = ([k, t, page, d]) => page
  ? `<li><a class="ls-row ls-soon" href="#${page}">${tic(k, 'ti sm')}<span class="ls-tt"><b>${esc(t)}</b><span>${esc(d)}</span><span class="ls-badge">Coming soon</span></span>${chev()}</a></li>`
  : `<li><button type="button" class="ls-row ls-soon" data-soontile>${tic(k, 'ti sm')}<span class="ls-tt"><b>${esc(t)}</b><span>${esc(d)}</span><span class="ls-badge">Coming soon</span></span></button></li>`;
let atTab = 'find', atQ = '';
const groupsFor = tab => TAB_GROUPS[tab].map(k => SECTIONS.find(s => s[1] === k)).filter(Boolean);
const tabItems = tab => { const seen = new Set(); return groupsFor(tab).flatMap(g => g[2]).filter(a => !seen.has(a[0]) && seen.add(a[0])); };
const panelHTML = tab => { const notes = L.lsNotes || {}, g = groupsFor(tab)[0];
  return `<p class="ls-note">${esc(notes[tab] || '')}</p>${lsList(tabItems(tab).map(a => lsRow(a[0], a[0], a[1], a[3])))}${SOON[tab] ? `<div class="soongrp ls-soongrp"><h2 class="ls-h3">Coming soon</h2>${lsList(SOON[tab].map(soonRow))}</div>` : ''}`; };
const searchHTML = q => { const w = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = a => w.every(t => (a[1] + ' ' + (a[3] || '')).toLowerCase().includes(t));
  const out = TABS.map(([tab, label]) => { const l = tabItems(tab).filter(hit); return l.length ? `<h2 class="ls-h3">${label}</h2>${lsList(l.map(a => lsRow(a[0], a[0], a[1], a[3])))}` : ''; }).join('');
  return out || `<div class="ls-empty"><p>No tools match “${esc(q)}”.</p><button type="button" class="btn s" data-opensearch>Search the whole hub</button></div>`; };
const tabsHTML = cur => `<div class="ls-tabs" role="group" aria-label="Tool sections">${TABS.map(([k, t, ic]) => `<button type="button" class="ls-tab" data-lstab="${k}" aria-pressed="${k === cur}">${tic(ic, 'ti xs')}<span>${t}</span></button>`).join('')}</div>`;
const _alltools = V.alltools;
V.alltools = id => { if (id && TAB_GROUPS[id]) atTab = id;
  /* keep the section notes and the account box from the original page */
  const tmp = document.createElement('div'); tmp.innerHTML = _alltools(); const notes = {};
  $$('.appgrp', tmp).forEach(g => { const h = $('h2', g)?.textContent?.trim(), n = $('.note', g)?.textContent?.trim(); const s = SECTIONS.find(x => x[0] === h); if (s && n) notes[s[1]] = n; });
  L.lsNotes = notes; const why = $('.whyacct', tmp)?.outerHTML || '';
  return `<div class="wrap ls-page ls-tools">${L.back('home', 'Home', 'All tools')}<h1>All tools</h1><p class="lede">Every tool in the hub. Pick a section, or search.</p>
  <label class="ls-search">${L.ic('search')}<input id="lsQ" type="search" placeholder="Search tools, e.g. QR, Gift Aid" aria-label="Search tools" autocomplete="off" value="${esc(atQ)}"></label>
  ${tabsHTML(atTab)}<div id="lsPanel" aria-live="polite">${atQ ? searchHTML(atQ) : panelHTML(atTab)}</div>${why}</div>`; };
const setTab = k => { atTab = k; atQ = ''; const i = $('#lsQ'); if (i) i.value = '';
  $$('[data-lstab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lstab === k)); $('#lsPanel').innerHTML = panelHTML(k);
  try { history.replaceState(history.state, '', '#alltools-' + k); } catch (e) { }
  const bar = $('.ls-tabs'); if (bar && bar.getBoundingClientRect().top < 0) scrollTo({ top: scrollY + bar.getBoundingClientRect().top - 70, behavior: reduced() ? 'auto' : 'smooth' }); };
document.addEventListener('click', e => { const b = e.target.closest('[data-lstab]'); if (b) setTab(b.dataset.lstab); });
document.addEventListener('keydown', e => { const b = e.target.closest?.('[data-lstab]'); if (!b || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return; e.preventDefault(); const l = $$('[data-lstab]'), i = l.indexOf(b), n = l[(i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length]; n.focus(); setTab(n.dataset.lstab); });
document.addEventListener('input', e => { if (e.target.id !== 'lsQ') return; atQ = e.target.value.trim(); clearTimeout(e.target._t); e.target._t = setTimeout(() => { $('#lsPanel').innerHTML = atQ ? searchHTML(atQ) : panelHTML(atTab); $$('[data-lstab]').forEach(b => b.classList.toggle('dim', !!atQ)); }, 100); });

/* ---------- group pages: tiles become rows; duplicate launchers go ---------- */
const GROUPS = ['find', 'fundsup', 'tools', 'mine'];
L.after.push(r => { if (!GROUPS.includes(r.v) || r.id) return; const w = $('#main > .wrap'); if (!w || w.classList.contains('ls-page')) return; w.classList.add('ls-page', 'ls-group');
  $$(':scope > .board', w).forEach(b => { const items = $$('a.tile', b).map(a => { const t = $('b', a)?.textContent || '', d = $('div > span', a)?.textContent || '', h = (a.getAttribute('href') || '#').slice(1); return lsRow(h, h, t, d); });
    if (!items.length) return; let n = b.nextElementSibling; while (n && n.matches('[data-seeall],[data-showmore]')) { const x = n; n = n.nextElementSibling; x.remove(); } b.outerHTML = lsList(items); });
  const have = new Set($$('.ls-list a.ls-row', w).map(a => a.getAttribute('href')));
  setTimeout(() => $$('.t3links', w).forEach(box => { $$('a', box).forEach(a => { if (have.has(a.getAttribute('href'))) a.remove(); }); if (!box.querySelector('a')) box.remove(); }), 0); });
/* the Tools page keeps the Coming soon list f2.js adds elsewhere out of the way */
L.after.push(r => { if (r.v !== 'alltools') return; $$('#main .soongrp:not(.ls-soongrp)').forEach(x => x.remove()); });

/* ---------- Phase 2: section pages. One header, then the page's tools in one list, then the listings ---------- */
const SEC = new Set(['help', 'funding', 'directory', 'events', 'activities', 'volunteering', 'training', 'venues', 'discounts', 'staff', 'youth', 'careers', 'courses', 'freekit', 'prayer', 'calendar', 'numbers', 'sponsor', 'policies', 'pastfunders', 'appeals', 'seasonal', 'weekly', 'studio', 'needs', 'probono', 'partners', 'impact', 'writer', 'planner', 'campaigns', 'howto', 'donate', 'brand', 'linkpage', 'forms', 'freepost', 'review', 'brief', 'oms', 'funded', 'systems', 'why', 'templates', 'setup', 'reminders', 'saved', 'inbox', 'jobs', 'workspace', 'volinbox', 'qr', 'shortlinks']);
L.lsSEC = SEC;
const TOOLSEL = ':scope > .secTools, :scope > .t3links, :scope > .wzl, :scope > .tgrid';
L.after.push(r => { const on = SEC.has(r.v) && !r.id; document.body.classList.toggle('ls-sec', on); if (!on) return;
  const w = $('#main > .wrap'); if (!w || w.classList.contains('ls-sec')) return; w.classList.add('ls-page', 'ls-sec');
  /* header order: title, lede, pass-it-on line, then the small "last checked" note */
  const hd = $(':scope > .sec-h > div', w) || $(':scope > .sec-h', w); const links = hd ? $$(':scope > a.fklink', hd) : [];
  if (hd) $$(':scope > .notice', hd).forEach(n => hd.append(n));
  /* the page's own tools sit together, straight under the header (links that were inside the header join them; the languages offer goes last) */
  const tools = $$(TOOLSEL, w); if (tools.length || links.length) { const g = document.createElement('section'); g.className = 'ls-tg'; g.setAttribute('aria-label', 'Tools for this page');
    (tools[0] || $(':scope > .sec-h', w)?.nextElementSibling || w.lastChild).before(g); tools.forEach(t => g.append(t));
    const lk = links.filter(a => !a.classList.contains('langtip')), lang = links.filter(a => a.classList.contains('langtip'));
    if (lk.length) { const box = document.createElement('div'); box.className = 't3links'; lk.forEach(a => box.append(a)); g.append(box); }
    if (lang.length) { const box = document.createElement('div'); box.className = 't3links ls-lang'; lang.forEach(a => box.append(a)); g.append(box); }
    /* the same link twice in the list: keep the first */
    const seen = new Set(); $$('a.fklink', g).forEach(a => { const h = a.getAttribute('href'); if (seen.has(h)) a.remove(); else seen.add(h); });
    $$('.t3links', g).forEach(b => { if (!b.querySelector('a')) b.remove(); }); }
  /* listings: one column on phones, 8 at a time with Show more */
  $$(':scope > .grid', w).forEach(gr => { if (!gr.querySelector(':scope > .card')) return; gr.classList.add('vlist', 'ls-vlist'); const sa = gr.nextElementSibling?.matches('[data-showmore]') ? gr.nextElementSibling.nextElementSibling : null; if (sa?.matches('[data-seeall]')) sa.remove(); });
});
});

/* SMR Admin → Toolkit: manage the SMR Toolkit (owner 29 Nov). Overview (since you last checked + numbers), Accounts (search, filters,
   account page with take-down / suspend / delete / reset / message / notes), Reports (from "Report this page" on SMR Links), Settings.
   Talks to api.php?a=tk_adm_* (demo-lib/toolkit.php). Badge #tkcnt = open reports + new sign-ups since you last opened it. */
(function () {
  var A = window.SMRA; if (!A) return;
  var esc = A.esc, $ = function (id) { return document.getElementById(id); };
  var el = $('tka'); if (!el) return;
  var view = 'overview', days = 7, shown = false, q = '', filt = 'all', sort = 'new', users = [], curUser = null, repF = 'open', cfg = null;
  var SEEN = 'tk_adm_seen';
  var seen = function () { try { return +localStorage.getItem(SEEN) || 0; } catch (e) { return 0; } };
  var setSeen = function () { try { localStorage.setItem(SEEN, String(Math.floor(Date.now() / 1000))); } catch (e) {} };
  var now = function () { return Math.floor(Date.now() / 1000); };
  var ago = function (t) { if (!t) return 'never'; var s = now() - t; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago'; return new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  var day = function (t) { return t ? new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var n = function (x) { return (x || 0).toLocaleString('en-GB'); };
  var TOOL = { page: 'SMR Link', wa: 'WhatsApp link', qr: 'QR studio', reviews: 'Google reviews', webcheck: 'Website check', names: 'Name ideas', domain: 'Domain check', brief: 'Logo brief', signature: 'Email signature', margin: 'Price & profit', apps: 'App costs', profile: 'Business details' };
  var REASON = { scam: 'Scam or fake', impersonation: 'Pretending to be someone else', offensive: 'Offensive or hateful', illegal: 'Illegal', other: 'Something else' };
  var EVN = { signup: 'Signed up', page_live: 'Made their page live', page_share: 'Shared their page', qr_dl: 'Downloaded a QR', sig_copy: 'Copied a signature', brief: 'Sent a brief', names: 'Asked for name ideas', slogans: 'Asked for slogans', domain: 'Checked a domain', webcheck: 'Checked a website', quiz_start: 'Started the check-up', quiz_done: 'Finished the check-up', chat: 'Chat', chat_open: 'Opened the chat', adm_down: 'Page taken down (you)', adm_up: 'Page put back up (you)', adm_suspend: 'Suspended (you)', adm_unsuspend: 'Unsuspended (you)', tool: 'Opened a tool', login: 'Logged in' };
  var I = {
    tk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>'
  };

  var css = document.createElement('style');
  css.textContent = [
    '#tka .tkh{display:flex;align-items:flex-end;gap:10px;margin-bottom:12px}#tka .tkh h1{flex:1;margin:0}#tka .tkh small{display:block;color:var(--muted);font:600 13px Manrope,sans-serif;margin-top:2px}',
    '.tkseg{display:flex;gap:4px;padding:4px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.03);margin:0 0 14px;overflow-x:auto;scrollbar-width:none}.tkseg::-webkit-scrollbar{display:none}',
    '.tkseg button{flex:1;white-space:nowrap;padding:9px 10px;border-radius:9px;font-weight:700;font-size:13.5px;color:var(--muted)}.tkseg button.on{background:rgba(255,255,255,.1);color:var(--ink)}',
    '.tkseg button i{font-style:normal;margin-left:5px;padding:1px 7px;border-radius:9px;background:var(--bad);color:#fff;font-size:11px}',
    '.tksince{border-radius:20px;padding:16px;background:var(--grad);color:#fff;margin-bottom:14px}.tksince b.h{display:block;font-size:15px}.tksince small{opacity:.85;font-size:12.5px}',
    '.tksince .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:12px}.tksince .g div{background:rgba(255,255,255,.16);border-radius:14px;padding:10px}',
    '.tksince .g b{display:block;font-size:22px;line-height:1.1}.tksince .g span{font-size:12px;opacity:.9}',
    '.tkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin-bottom:14px}',
    '.tkt{border-radius:16px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:12px 13px}.tkt b{display:block;font-size:22px;line-height:1.15}.tkt span{color:var(--muted);font-size:12.5px;font-weight:600}',
    '.tkbox{border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:14px;margin-bottom:12px}.tkbox h3{margin:0 0 10px;font-size:15px}',
    '.tkbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 10px;align-items:center;margin-bottom:8px;font-size:13.5px}.tkbar span{color:var(--muted);font-weight:700}',
    '.tkbar i{grid-column:1/-1;display:block;height:6px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden}.tkbar i u{display:block;height:100%;background:var(--grad);border-radius:6px}',
    '.tkchart{display:flex;align-items:flex-end;gap:2px;height:90px;margin-top:6px}.tkchart div{flex:1;min-width:2px;background:var(--grad);border-radius:3px 3px 0 0;opacity:.9}',
    '.tkchart+.tkax{display:flex;justify-content:space-between;color:var(--muted);font-size:11px;margin-top:4px}',
    '.tkrow{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:12px 13px;border-radius:16px;border:1px solid var(--line);background:var(--card);margin-bottom:8px;color:var(--ink)}',
    '.tkrow .lg{width:42px;height:42px;border-radius:12px;flex:none;display:grid;place-items:center;background:var(--grad);color:#fff;font-weight:800;overflow:hidden}.tkrow .lg img{width:100%;height:100%;object-fit:contain;background:#fff}',
    '.tkrow .tx{flex:1;min-width:0}.tkrow b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tkrow .s{display:block;color:var(--muted);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tkrow .rt{flex:none;text-align:right;font-size:12px;color:var(--muted);display:flex;flex-direction:column;align-items:flex-end;gap:4px}',
    '.tkpill{display:inline-block;font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.08);color:var(--muted)}.tkpill.on{background:rgba(61,220,151,.16);color:var(--ok)}.tkpill.bad{background:rgba(255,84,112,.16);color:var(--bad)}.tkpill.warn{background:rgba(255,181,71,.16);color:var(--warn)}',
    '.tkbar2{display:flex;gap:8px;margin-bottom:10px}.tkbar2 input{flex:1}.tkbar2 select{width:auto;flex:none}',
    '.tkchips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:10px}.tkchips::-webkit-scrollbar{display:none}.tkchips button{flex:none;padding:7px 12px;border-radius:99px;border:1px solid var(--line);font-weight:700;font-size:13px;color:var(--muted)}.tkchips button.on{background:rgba(255,255,255,.1);color:var(--ink)}',
    '.tkback{display:inline-flex;align-items:center;gap:6px;color:var(--muted);font-weight:700;font-size:14px;padding:6px 0;margin-bottom:6px}',
    '.tktop{display:flex;gap:14px;align-items:center;margin-bottom:12px}.tktop .lg{width:64px;height:64px;border-radius:16px;flex:none;display:grid;place-items:center;background:var(--grad);color:#fff;font-weight:800;font-size:24px;overflow:hidden}.tktop .lg img{width:100%;height:100%;object-fit:contain;background:#fff}',
    '.tktop b{display:block;font-size:19px}.tktop span{display:block;color:var(--muted);font-size:13px;word-break:break-word}',
    '.tkact{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}',
    '.tkkv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;font-size:13.5px}.tkkv span{color:var(--muted)}.tkkv b{font-weight:600;word-break:break-word}',
    '.tkwarn{border-radius:14px;padding:11px 13px;background:rgba(255,84,112,.12);color:#ffb0bf;font-weight:700;font-size:13.5px;margin-bottom:10px}',
    '.tkev{display:flex;gap:10px;font-size:13px;padding:6px 0;border-bottom:1px solid var(--line)}.tkev:last-child{border:0}.tkev span{color:var(--muted);flex:none;width:86px}',
    '.tkrep{border-radius:16px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:13px;margin-bottom:8px}.tkrep b{font-size:15px}.tkrep .s{color:var(--muted);font-size:12.5px;margin-top:2px}.tkrep .nt{margin:8px 0;font-size:14px;white-space:pre-wrap}',
    '.tkset label.r{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-weight:700;font-size:14px}.tkset label.r small{display:block;color:var(--muted);font-weight:500;font-size:12.5px}',
    '.tkset textarea{min-height:110px;height:auto;padding:12px 14px;font:500 14px/1.45 Manrope,sans-serif}.tkset .h{font-weight:700;font-size:14px;margin:14px 0 6px}.tkset .h small{display:block;color:var(--muted);font-weight:500;font-size:12.5px}',
    '.tksw{position:relative;width:48px;height:28px;flex:none;border-radius:99px;background:rgba(255,255,255,.14);transition:background .2s}.tksw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .25s}.tksw.on{background:var(--ok)}.tksw.on::after{transform:translateX(20px)}',
    '.tkempty{padding:26px 10px;text-align:center;color:var(--muted)}'
  ].join('\n') +
    // light look: these sit on the dark page, so keep them light (not read by admin_light.py)
    '\nhtml.lt #tka .tkchips button.on{color:#f6f4ff;background:rgba(255,255,255,.12)}html.lt #tka .tkrow .lg img,html.lt #tka .tktop .lg img{background:#fff}html.lt #tka .tksw.on{background:var(--ok)}html.lt #tka .tksw::after{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)}';
  document.head.appendChild(css);

  var badge = function () {
    return A.api('tk_adm_badge', { since: seen() }).then(function (j) { var c = $('tkcnt'); if (c) c.textContent = (j.reports + (shown ? 0 : j.new)) ? String(j.reports + (shown ? 0 : j.new)) : ''; return j; }).catch(function () {});
  };
  var head = function (sub) {
    return '<div class="tkh"><h1>Toolkit<small>' + esc(sub) + '</small></h1><a class="btn sm" href="/toolkit/" target="_blank" rel="noopener">Open the toolkit</a></div>'
      + '<div class="tkseg">' + [['overview', 'Overview'], ['accounts', 'Accounts'], ['reports', 'Reports'], ['settings', 'Settings']].map(function (b) { return '<button data-tkv="' + b[0] + '" class="' + (view === b[0] ? 'on' : '') + '">' + b[1] + (b[0] === 'reports' && repOpen ? '<i>' + repOpen + '</i>' : '') + '</button>'; }).join('') + '</div>';
  };
  var repOpen = 0;
  var bars = function (list, labelFn) {
    if (!list.length) return '<div class="tkempty" style="padding:8px">Nothing yet.</div>';
    var max = Math.max.apply(null, list.map(function (x) { return x.n; })) || 1;
    return list.map(function (x) { return '<div class="tkbar"><b>' + esc(labelFn ? labelFn(x.k) : x.k) + '</b><span>' + n(x.n) + '</span><i><u style="width:' + Math.max(3, Math.round(x.n / max * 100)) + '%"></u></i></div>'; }).join('');
  };

  /* ---------- overview ---------- */
  var overview = function () {
    var since = seen();
    el.innerHTML = head('SMR Toolkit and SMR Link') + '<div class="empty">Loading…</div>';
    A.api('tk_adm_overview', { since: since, days: days }).then(function (j) {
      repOpen = j.reports; cfg = j.cfg;
      var h = head(n(j.total) + ' account' + (j.total === 1 ? '' : 's') + ' · ' + n(j.live) + ' SMR Link' + (j.live === 1 ? '' : 's') + ' live');
      if (j.since) {
        var s = j.since;
        h += '<div class="tksince"><b class="h">Since you last checked</b><small>' + esc(ago(since)) + '</small><div class="g">'
          + [[s.accounts, 'new accounts'], [s.live, 'pages gone live'], [s.chats, 'new chats'], [s.messages, 'chat messages'], [s.briefs, 'briefs'], [s.checkups, 'check-ups'], [s.reports, 'reports']].map(function (x) { return '<div><b>' + n(x[0]) + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div></div>';
      }
      if (j.reports) h += '<button class="tkwarn" style="width:100%;text-align:left" data-tkv="reports">' + j.reports + ' page report' + (j.reports === 1 ? '' : 's') + ' waiting for you · Review</button>';
      if (!j.cfg.signups) h += '<div class="tkwarn">New sign-ups are switched off in Settings.</div>';
      h += '<div class="tkchips">' + [[1, 'Today'], [7, '7 days'], [30, '30 days'], [0, 'All time']].map(function (d) { return '<button data-tkd="' + d[0] + '" class="' + (days === d[0] ? 'on' : '') + '">' + d[1] + '</button>'; }).join('') + '</div>';
      h += '<div class="tkg">' + [[j.accounts, 'new accounts'], [j.active, 'active (logged in)'], [j.live, 'SMR Links live now'], [j.views, 'link page views'], [j.taps, 'button taps'], [j.chats, 'new chats'], [j.checkups, 'check-ups taken'], [j.checkups ? j.avg + '/100' : '–', 'average check-up score']].map(function (x) { return '<div class="tkt"><b>' + (typeof x[0] === 'number' ? n(x[0]) : esc(x[0])) + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
      var keys = Object.keys(j.chart), vals = keys.map(function (k) { return j.chart[k]; }), mx = Math.max.apply(null, vals.concat([1]));
      h += '<div class="tkbox"><h3>Sign-ups per day</h3><div class="tkchart">' + vals.map(function (v, i) { return '<div title="' + esc(keys[i]) + ': ' + v + '" style="height:' + (v ? Math.max(4, v / mx * 100) : 1) + '%;' + (v ? '' : 'opacity:.25') + '"></div>'; }).join('') + '</div><div class="tkax"><span>' + esc(new Date(keys[0]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })) + '</span><span>Today</span></div></div>';
      h += '<div class="tkbox"><h3>Tools people open</h3>' + bars(j.tools, function (k) { return TOOL[k] || k; }) + '</div>';
      h += '<div class="tkbox"><h3>Where sign-ups came from</h3>' + bars(j.sources, function (k) { return { direct: 'Direct / typed in', badge: '"Made with SMR Link" badge', ref: 'Another website', homescreen: 'Home Screen app', site: 'SMR website', '404': 'Missing page link' }[k] || k; }) + '<p class="sub" style="margin:6px 0 0;font-size:12.5px">Tag your links with ?s=, e.g. smrstudios.co.uk/toolkit/?s=whatsapp-group</p></div>';
      var wk = Object.keys(j.weak || {}).map(function (k) { return { k: k, n: j.weak[k] }; });
      h += '<div class="tkbox"><h3>Check-up: weakest areas</h3>' + bars(wk) + '</div>';
      var ev = Object.keys(j.events || {}).map(function (k) { return { k: k, n: j.events[k] }; }).filter(function (x) { return EVN[x.k] && x.k.indexOf('adm_') !== 0; });
      h += '<div class="tkbox"><h3>What people do</h3>' + bars(ev, function (k) { return EVN[k] || k; }) + '</div>';
      var ai = j.ai;
      h += '<div class="tkbox"><h3>Name ideas (AI) this month</h3><div class="tkkv"><span>Times used</span><b>' + n(ai.names) + '</b><span>AI spend (all of SMR Admin)</span><b>$' + (ai.spent || 0).toFixed(2) + ' of $' + (+ai.cap || 0).toFixed(2) + ' cap</b><span>AI key</span><b>' + (ai.on ? 'Set' : 'Not set: name ideas won\'t work (Proofs ⚙)') + '</b><span>Name ideas</span><b>' + (j.cfg.names ? 'On · ' + j.cfg.names_limit + ' a day per account' : 'Switched off') + '</b></div></div>';
      h += '<div class="tkg">' + [[j.down, 'pages taken down'], [j.suspended, 'accounts suspended']].map(function (x) { return '<div class="tkt"><b>' + n(x[0]) + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
      el.innerHTML = h + '<div style="height:60px"></div>';
      setSeen(); badge();
    }).catch(function (e) { el.innerHTML = head('') + '<div class="tkempty">' + esc(e.message) + '</div>'; });
  };

  /* ---------- accounts ---------- */
  var accounts = function (keepScroll) {
    var drawn = el.querySelector('#tkq');
    if (!drawn) {
      el.innerHTML = head('Everyone with a toolkit account')
        + '<div class="tkbar2"><input type="text" id="tkq" placeholder="Search name, business, email, @link" value="' + esc(q) + '"><select id="tks"><option value="new">Newest</option><option value="last">Last seen</option><option value="views">Most views</option><option value="name">A–Z</option></select></div>'
        + '<div class="tkchips">' + [['all', 'All'], ['live', 'Live pages'], ['nopage', 'No live page'], ['down', 'Taken down'], ['suspended', 'Suspended'], ['tips', 'OK to email']].map(function (f) { return '<button data-tkf="' + f[0] + '" class="' + (filt === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
        + '<div id="tkl"><div class="empty">Loading…</div></div>'
        + '<div class="tkact" style="margin-top:14px"><button class="btn sm" data-tkcsv="1">Export everyone (CSV)</button><button class="btn sm" data-tkcsv="tips">Export only those OK to email</button></div><div style="height:60px"></div>';
      el.querySelector('#tks').value = sort;
    }
    return A.api('tk_adm_users', { q: q, f: filt, sort: sort }).then(function (j) {
      users = j.users || [];
      var l = el.querySelector('#tkl'); if (!l) return;
      l.innerHTML = '<p class="sub" style="margin:0 0 8px;font-size:13px">' + n(j.n) + ' account' + (j.n === 1 ? '' : 's') + '</p>' + (users.length ? users.map(function (u) {
        var st = u.suspended ? '<span class="tkpill bad">Suspended</span>' : u.down ? '<span class="tkpill bad">Taken down</span>' : u.live ? '<span class="tkpill on">Live</span>' : '<span class="tkpill">No page</span>';
        return '<button class="tkrow" data-tku="' + u.id + '"><span class="lg">' + (u.logo ? '<img src="' + esc(u.logo) + '" alt="">' : esc((u.biz || u.name || '?').charAt(0).toUpperCase())) + '</span><span class="tx"><b>' + esc(u.biz || u.name) + '</b><span class="s">' + esc([u.name, u.email].join(' · ')) + '</span><span class="s">' + esc([u.type, 'joined ' + day(u.joined), 'seen ' + ago(u.last)].filter(Boolean).join(' · ')) + '</span></span><span class="rt">' + st + '<span>' + n(u.views30) + ' views · 30d</span></span></button>';
      }).join('') : '<div class="tkempty">No accounts match.</div>');
    }).catch(function (e) { A.toast(e.message, true); });
  };
  var deb;
  var account = function (id) {
    el.innerHTML = '<button class="tkback" data-tkback>‹ Accounts</button><div class="empty">Loading…</div>';
    window.scrollTo(0, 0);
    return A.api('tk_adm_user', { id: id }).then(function (j) {
      curUser = j;
      var u = j.user, b = j.biz || {}, p = j.page, s = j.stats;
      var h = '<button class="tkback" data-tkback>‹ Accounts</button>';
      h += '<div class="tktop"><span class="lg">' + (u.logo ? '<img src="' + esc(u.logo) + '" alt="">' : esc((u.biz || u.name || '?').charAt(0).toUpperCase())) + '</span><div><b>' + esc(u.biz || u.name) + '</b><span>' + esc([u.name, u.email].join(' · ')) + '</span><span>' + esc([u.type, 'joined ' + day(u.joined), 'last seen ' + ago(u.last), u.src ? 'came from ' + u.src : ''].filter(Boolean).join(' · ')) + '</span></div></div>';
      if (u.suspended) h += '<div class="tkwarn">Account suspended' + (u.susp_why ? ': ' + esc(u.susp_why) : '') + '. They can\'t log in and their page is off.</div>';
      if (p.down) h += '<div class="tkwarn">Page taken down ' + esc(ago(p.down_at)) + (p.down_why ? ': ' + esc(p.down_why) : '') + '. They see this reason in their toolkit.</div>';
      h += '<div class="tkact">'
        + (u.phone ? '<a class="btn sm wa" href="' + esc(A.waUrl('', u.phone)) + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp</a>' : '')
        + '<button class="btn sm" data-tkcopy="' + esc(u.email) + '">Copy email</button>'
        + '<button class="btn sm" data-tkmsg>Message in chat</button>'
        + '<button class="btn sm" data-tkreset>Password reset link</button>'
        + '</div>';
      h += '<div class="tkbox"><h3>SMR Link</h3>' + (p.handle ? '<div class="tkkv"><span>Address</span><b><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.url.replace(/^https?:\/\//, '')) + '</a></b><span>Status</span><b>' + (u.suspended ? 'Off (account suspended)' : p.down ? 'Taken down' : p.live ? 'Live' : 'Not live yet') + '</b><span>Views (all time)</span><b>' + n(p.views) + '</b><span>Views (30 days)</span><b>' + n(s.views) + '</b><span>Button taps (30 days)</span><b>' + n(s.tapsN) + '</b></div>' : '<div class="tkempty" style="padding:6px">No page address yet.</div>')
        + '<div class="tkact" style="margin:12px 0 0">' + (p.down ? '<button class="btn sm" data-tkup>Put page back up</button>' : '<button class="btn sm bad" data-tkdown>Take page down</button>') + '</div></div>';
      var taps = Object.keys(s.taps || {}).map(function (k) { return { k: k, n: s.taps[k] }; }), src = Object.keys(s.src || {}).map(function (k) { return { k: k, n: s.src[k] }; });
      if (s.views || s.tapsN) h += '<div class="tkbox"><h3>Page stats · 30 days</h3>' + bars(taps, function (k) { return { wa: 'WhatsApp', call: 'Call', order: 'Order online', menu: 'Menu', booking: 'Book', website: 'Website', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', maps: 'Find us', review: 'Review', email: 'Email' }[k] || ('Extra link ' + k.replace('x', '')); }) + '<h3 style="margin-top:14px">Where visitors came from</h3>' + bars(src) + '</div>';
      h += '<div class="tkbox"><h3>Business details</h3><div class="tkkv">' + [['WhatsApp', b.wa], ['Phone', b.phone], ['Email', b.email], ['Address', [b.address, b.postcode].filter(Boolean).join(', ')], ['Website', b.website], ['Order online', b.order], ['Menu', b.menu], ['Bookings', b.booking], ['Instagram', b.instagram ? '@' + b.instagram : ''], ['TikTok', b.tiktok ? '@' + b.tiktok : ''], ['Facebook', b.facebook], ['Google reviews', b.review], ['About', b.about], ['Hours', b.hours]].filter(function (x) { return x[1]; }).map(function (x) { return '<span>' + x[0] + '</span><b>' + esc(x[1]) + '</b>'; }).join('') + '<span>Tips & offers</span><b>' + (u.tips ? 'Yes, OK to email' : 'No') + '</b><span>Agreed to terms</span><b>' + (u.terms_at ? day(u.terms_at) : 'Before terms existed') + '</b></div></div>';
      h += '<div class="tkbox"><h3>Your notes</h3><textarea id="tknotes" style="min-height:90px;height:auto;padding:12px 14px" placeholder="Only you see these">' + esc(u.notes || '') + '</textarea><div class="tkact" style="margin:8px 0 0"><button class="btn sm pri" data-tknotes>Save notes</button></div></div>';
      h += '<div class="tkbox"><h3>Tools they use</h3>' + bars(j.tools, function (k) { return TOOL[k] || k; }) + '</div>';
      h += '<div class="tkbox"><h3>Chats</h3>' + (j.chats.length ? j.chats.map(function (c) { return '<a class="tkrow" href="#chats" data-tkchat="' + c.id + '"><span class="tx"><b>' + esc(c.snippet || 'Chat') + '</b><span class="s">' + esc(ago(c.last)) + (c.unread ? ' · ' + c.unread + ' unread' : '') + ' · ' + esc(c.status) + '</span></span></a>'; }).join('') : '<div class="tkempty" style="padding:6px">No chats yet.</div>') + '</div>';
      h += '<div class="tkbox"><h3>Leads</h3>' + (j.leads.length ? j.leads.map(function (l) { return '<a class="tkrow" href="#leads"><span class="tx"><b>' + esc(l.what || 'Lead') + '</b><span class="s">' + esc([l.source, l.status, day(+l.created)].filter(Boolean).join(' · ')) + '</span></span></a>'; }).join('') : '<div class="tkempty" style="padding:6px">No leads with this email.</div>') + '</div>';
      if (j.reports.length) h += '<div class="tkbox"><h3>Reports about their page</h3>' + j.reports.map(function (r) { return '<div class="tkev"><span>' + esc(day(+r.at)) + '</span><div>' + esc(REASON[r.reason] || r.reason) + (r.note ? ': ' + esc(r.note) : '') + ' · <i>' + esc(r.status + (r.action ? ', ' + r.action : '')) + '</i></div></div>'; }).join('') + '</div>';
      h += '<div class="tkbox"><h3>Activity</h3>' + (j.events.length ? j.events.slice(0, 40).map(function (e) { return '<div class="tkev"><span>' + esc(ago(e.at)) + '</span><div>' + esc(e.ev === 'tool' ? 'Opened ' + (TOOL[e.val] || e.val) : (EVN[e.ev] || e.ev) + (e.val && e.ev !== 'quiz_done' ? ': ' + e.val : e.ev === 'quiz_done' ? ' (' + String(e.val).split('|')[0] + '/100)' : '')) + '</div></div>'; }).join('') : '<div class="tkempty" style="padding:6px">Nothing yet.</div>') + '</div>';
      h += '<div class="tkbox"><h3>Account</h3><div class="tkact" style="margin:0">' + (u.suspended ? '<button class="btn sm" data-tkunsusp>Unsuspend account</button>' : '<button class="btn sm bad" data-tksusp>Suspend account</button>') + '<button class="btn sm bad" data-tkdel>Delete account…</button></div><p class="sub" style="margin:8px 0 0;font-size:12.5px">Suspend = they can\'t log in and their page goes off, nothing is deleted. Delete = everything goes for good (same as them deleting it).</p></div>';
      el.innerHTML = h + '<div style="height:60px"></div>';
    }).catch(function (e) { el.innerHTML = '<button class="tkback" data-tkback>‹ Accounts</button><div class="tkempty">' + esc(e.message) + '</div>'; });
  };
  var why = function (title, text, btn, cls, cb) {
    A.openSheet('<h2>' + esc(title) + '</h2><p class="sub" style="margin-bottom:10px">' + esc(text) + '</p><textarea id="tkwhy" maxlength="300" style="min-height:90px;height:auto;padding:12px 14px" placeholder="Reason (they\'ll see this)"></textarea><div class="tkact" style="margin-top:12px"><button class="btn ' + (cls || 'pri') + '" id="tkgo">' + esc(btn) + '</button><button class="btn" id="tkno">Cancel</button></div>', function (box) {
      box.querySelector('#tkno').onclick = A.closeSheet;
      box.querySelector('#tkgo').onclick = function () { var w = box.querySelector('#tkwhy').value.trim(); A.closeSheet(); cb(w); };
    });
  };
  var act = function (a, body, msg) { return A.api(a, body).then(function (j) { if (msg) A.toast(msg); account(curUser.user.id); return j; }).catch(function (e) { A.toast(e.message, true); }); };

  /* ---------- reports ---------- */
  var reports = function () {
    el.innerHTML = head('Pages reported by visitors') + '<div class="empty">Loading…</div>';
    A.api('tk_adm_reports', { f: repF }).then(function (j) {
      repOpen = j.open;
      var h = head(j.open ? j.open + ' waiting' : 'All clear');
      h += '<div class="tkchips">' + [['open', 'Waiting'], ['all', 'All']].map(function (f) { return '<button data-tkrf="' + f[0] + '" class="' + (repF === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>';
      h += j.reports.length ? j.reports.map(function (r) {
        var st = r.gone ? '<span class="tkpill">Account deleted</span>' : r.suspended ? '<span class="tkpill bad">Suspended</span>' : r.down ? '<span class="tkpill bad">Taken down</span>' : r.live ? '<span class="tkpill on">Live</span>' : '<span class="tkpill">Not live</span>';
        return '<div class="tkrep"><b>' + esc(REASON[r.reason] || r.reason) + '</b> · <a href="' + esc((j.linkBase || 'https://smrstudios.co.uk') + '/@' + r.handle) + '" target="_blank" rel="noopener">@' + esc(r.handle) + '</a> ' + st
          + '<div class="s">' + esc([r.biz, r.owner ? 'owner ' + r.owner : '', ago(r.at), 'reporter ' + r.iph.slice(0, 8)].filter(Boolean).join(' · ')) + '</div>'
          + (r.note ? '<div class="nt">' + esc(r.note) + '</div>' : '')
          + (r.status === 'open' ? '<div class="tkact" style="margin:8px 0 0"><button class="btn sm" data-tkr="dismiss" data-id="' + r.id + '">Dismiss</button>' + (r.gone ? '' : '<button class="btn sm bad" data-tkr="down" data-id="' + r.id + '">Take page down</button><button class="btn sm bad" data-tkr="suspend" data-id="' + r.id + '">Suspend account</button><button class="btn sm" data-tku="' + r.uid + '">Open account</button>') + '</div>'
            : '<div class="s" style="margin-top:6px">' + esc(r.status + (r.action ? ' · ' + r.action : '')) + '</div>')
          + '</div>';
      }).join('') : '<div class="tkempty">' + (repF === 'open' ? 'No reports waiting. Every SMR Link has a small "Report this page" link at the bottom; reports land here.' : 'No reports yet.') + '</div>';
      el.innerHTML = h + '<div style="height:60px"></div>';
      badge();
    }).catch(function (e) { el.innerHTML = head('') + '<div class="tkempty">' + esc(e.message) + '</div>'; });
  };

  /* ---------- settings ---------- */
  var settings = function () {
    el.innerHTML = head('How the toolkit behaves') + '<div class="empty">Loading…</div>';
    A.api('tk_adm_cfg', {}).then(function (j) {
      var c = j.cfg;
      var sw = function (k, title, sub) { return '<label class="r"><span>' + title + '<small>' + sub + '</small></span><button class="tksw' + (c[k] ? ' on' : '') + '" data-tksw="' + k + '" aria-pressed="' + (!!c[k]) + '"></button></label>'; };
      var h = head('How the toolkit behaves') + '<div class="tkbox tkset">'
        + sw('signups', 'New sign-ups', 'Off = the toolkit says "back soon" to new people. Existing accounts still work.')
        + sw('names', 'Name & slogan ideas (AI)', 'Uses your AI key and monthly cap (Proofs ⚙). Off = the tool says it\'s resting.')
        + '<label class="r"><span>Name ideas per account per day<small>Default 8</small></span><input type="number" id="tknl" min="1" max="50" value="' + c.names_limit + '" style="width:90px"></label>'
        + sw('ai_remind', 'Show AI spend on the Overview', 'This month: $' + (j.ai.spent || 0).toFixed(2) + ' of $' + (+j.ai.cap || 0).toFixed(2) + (j.ai.on ? '' : ' · no AI key set'))
        + '<div class="h">Announcement<small>One short line at the top of everyone\'s toolkit dashboard. Leave empty for none.</small></div><input type="text" id="tkann" maxlength="200" value="' + esc(c.announce || '') + '" placeholder="e.g. New: email signature maker">'
        + '<div class="h">Blocked page names<small>One per line. Nobody can take these as their @name. Built in already: ' + esc(j.reservedBuiltIn.join(', ')) + '</small></div><textarea id="tkres">' + esc(c.reserved || '') + '</textarea>'
        + '<div class="h">Banned words<small>One per line. Blocked in @names, business names, the "about" line and link titles. Short words (4 letters or fewer) only match whole words.</small></div><textarea id="tkban">' + esc(c.banned || '') + '</textarea>'
        + '<div class="h">Link address<small>Set in the code (TK_LINK_BASE in demo-lib/toolkit.php). Change it there when you get a short domain.</small></div><input type="text" value="' + esc(j.linkBase) + '/@name" readonly>'
        + '<div class="tkact" style="margin-top:14px"><button class="btn pri" data-tksave>Save settings</button></div></div><div style="height:60px"></div>';
      el.innerHTML = h;
    }).catch(function (e) { el.innerHTML = head('') + '<div class="tkempty">' + esc(e.message) + '</div>'; });
  };

  var draw = function () { if (view === 'overview') overview(); else if (view === 'accounts') { if (curUser) account(curUser.user.id); else accounts(); } else if (view === 'reports') reports(); else settings(); };
  var csv = function (only) {
    A.api('tk_adm_csv', { tipsOnly: only }).then(function (j) {
      var bl = new Blob(['﻿' + j.csv], { type: 'text/csv' }), u = URL.createObjectURL(bl), a = document.createElement('a');
      a.href = u; a.download = j.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3000); A.toast('Downloaded ' + j.name);
    }).catch(function (e) { A.toast(e.message, true); });
  };

  el.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-tkv]'))) { view = b.getAttribute('data-tkv'); curUser = null; draw(); return; }
    if ((b = e.target.closest('[data-tkd]'))) { days = +b.getAttribute('data-tkd'); overview(); return; }
    if ((b = e.target.closest('[data-tkf]'))) { filt = b.getAttribute('data-tkf'); el.querySelectorAll('[data-tkf]').forEach(function (x) { x.classList.toggle('on', x === b); }); accounts(); return; }
    if ((b = e.target.closest('[data-tku]'))) { view = 'accounts'; account(+b.getAttribute('data-tku')); return; }
    if (e.target.closest('[data-tkback]')) { curUser = null; view = 'accounts'; el.innerHTML = ''; accounts(); return; }
    if ((b = e.target.closest('[data-tkcsv]'))) { csv(b.getAttribute('data-tkcsv') === 'tips'); return; }
    if ((b = e.target.closest('[data-tkrf]'))) { repF = b.getAttribute('data-tkrf'); reports(); return; }
    if ((b = e.target.closest('[data-tkr]'))) {
      var a = b.getAttribute('data-tkr'), rid = +b.getAttribute('data-id');
      if (a === 'dismiss') { A.api('tk_adm_report', { rid: rid, act: 'dismiss' }).then(function () { A.toast('Dismissed'); reports(); }).catch(function (er) { A.toast(er.message, true); }); return; }
      why(a === 'down' ? 'Take this page down?' : 'Suspend this account?', a === 'down' ? 'Visitors will see "This page isn\'t available". The owner sees your reason in their toolkit and can ask you about it.' : 'They won\'t be able to log in and their page goes off. Nothing is deleted.', a === 'down' ? 'Take page down' : 'Suspend account', 'bad', function (w) {
        A.api('tk_adm_report', { rid: rid, act: a, why: w }).then(function () { A.toast(a === 'down' ? 'Page taken down' : 'Account suspended'); reports(); }).catch(function (er) { A.toast(er.message, true); });
      });
      return;
    }
    if ((b = e.target.closest('[data-tkcopy]'))) { A.copy(b.getAttribute('data-tkcopy'), 'Email copied'); return; }
    if (!curUser) {
      if ((b = e.target.closest('[data-tksw]'))) { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); return; }
      if (e.target.closest('[data-tksave]')) {
        var on = function (k) { var x = el.querySelector('[data-tksw="' + k + '"]'); return x && x.classList.contains('on') ? 1 : 0; };
        A.api('tk_adm_cfg', { signups: on('signups'), names: on('names'), ai_remind: on('ai_remind'), names_limit: +el.querySelector('#tknl').value || 8, announce: el.querySelector('#tkann').value, reserved: el.querySelector('#tkres').value, banned: el.querySelector('#tkban').value })
          .then(function (j) { cfg = j.cfg; A.toast('Settings saved'); }).catch(function (er) { A.toast(er.message, true); });
      }
      return;
    }
    var id = curUser.user.id;
    if (e.target.closest('[data-tkdown]')) { why('Take their page down?', 'Visitors will see "This page isn\'t available". They see your reason in their toolkit and can ask you about it in the chat.', 'Take page down', 'bad', function (w) { act('tk_adm_page', { id: id, down: 1, why: w }, 'Page taken down'); }); return; }
    if (e.target.closest('[data-tkup]')) { act('tk_adm_page', { id: id, down: 0 }, 'Page is back up'); return; }
    if (e.target.closest('[data-tksusp]')) { why('Suspend this account?', 'They won\'t be able to log in and their page goes off. Nothing is deleted, and you can undo it.', 'Suspend account', 'bad', function (w) { act('tk_adm_suspend', { id: id, on: 1, why: w }, 'Account suspended'); }); return; }
    if (e.target.closest('[data-tkunsusp]')) { act('tk_adm_suspend', { id: id, on: 0 }, 'Account unsuspended'); return; }
    if (e.target.closest('[data-tknotes]')) { A.api('tk_adm_notes', { id: id, notes: el.querySelector('#tknotes').value }).then(function () { A.toast('Notes saved'); }).catch(function (er) { A.toast(er.message, true); }); return; }
    if (e.target.closest('[data-tkdel]')) {
      A.openSheet('<h2>Delete this account?</h2><p class="sub" style="margin-bottom:10px">Their account, business details, logo, SMR Link, page stats and chats are deleted for good. Leads in your Leads list stay. Type DELETE to confirm.</p><input type="text" id="tkdc" placeholder="DELETE" autocomplete="off"><div class="tkact" style="margin-top:12px"><button class="btn bad" id="tkgo">Delete for good</button><button class="btn" id="tkno">Cancel</button></div>', function (box) {
        box.querySelector('#tkno').onclick = A.closeSheet;
        box.querySelector('#tkgo').onclick = function () { A.api('tk_adm_delete', { id: id, confirm: box.querySelector('#tkdc').value }).then(function () { A.closeSheet(); A.toast('Account deleted'); curUser = null; el.innerHTML = ''; accounts(); }).catch(function (er) { A.toast(er.message, true); }); };
      });
      return;
    }
    if (e.target.closest('[data-tkreset]')) {
      A.openSheet('<h2>Password reset link</h2><p class="sub" style="margin-bottom:10px">Makes a link that lets ' + esc(curUser.user.name) + ' choose a new password. It works for 1 hour.</p><div class="tkact"><button class="btn pri" id="tkrm">Email it to them</button><button class="btn" id="tkrc">Just show me the link</button></div><div id="tkrl"></div>', function (box) {
        var go = function (mail) { A.api('tk_adm_reset', { id: id, mail: mail ? 1 : 0 }).then(function (j) { box.querySelector('#tkrl').innerHTML = '<p class="sub" style="margin:10px 0 6px">' + (mail ? (j.sent ? 'Emailed to ' + esc(curUser.user.email) + '.' : 'Couldn\'t email it (is your mailbox set up in Email?). Send this yourself:') : 'Send this to them yourself:') + '</p><input type="text" readonly value="' + esc(j.link) + '"><div class="tkact" style="margin-top:8px"><button class="btn sm" id="tkrcp">Copy link</button></div>'; box.querySelector('#tkrcp').onclick = function () { A.copy(j.link, 'Link copied'); }; }).catch(function (er) { A.toast(er.message, true); }); };
        box.querySelector('#tkrm').onclick = function () { go(true); };
        box.querySelector('#tkrc').onclick = function () { go(false); };
      });
      return;
    }
    if (e.target.closest('[data-tkmsg]')) {
      A.openSheet('<h2>Message ' + esc(curUser.user.name.split(' ')[0]) + '</h2><p class="sub" style="margin-bottom:10px">Goes into their toolkit chat. They see it next time they open the toolkit' + (curUser.user.email ? ', and get one email about it if they don\'t see it within 10 minutes.' : '.') + '</p><textarea id="tkmt" maxlength="4000" style="min-height:110px;height:auto;padding:12px 14px"></textarea><div class="tkact" style="margin-top:12px"><button class="btn pri" id="tkgo">Send</button><button class="btn" id="tkno">Cancel</button></div>', function (box) {
        box.querySelector('#tkno').onclick = A.closeSheet;
        box.querySelector('#tkgo').onclick = function () { A.api('tk_adm_message', { id: id, text: box.querySelector('#tkmt').value }).then(function () { A.closeSheet(); A.toast('Sent. It\'s in Chats too.'); account(id); }).catch(function (er) { A.toast(er.message, true); }); };
      });
      return;
    }
  });
  el.addEventListener('input', function (e) { if (e.target.id === 'tkq') { q = e.target.value; clearTimeout(deb); deb = setTimeout(function () { accounts(); }, 250); } });
  el.addEventListener('change', function (e) { if (e.target.id === 'tks') { sort = e.target.value; accounts(); } });

  window.SMRToolkit = {
    show: function () { shown = true; draw(); },
    hide: function () { shown = false; }
  };
  if (location.hash === '#toolkit') window.SMRToolkit.show();
  setTimeout(badge, 1500);
  setInterval(function () { if (!document.hidden) badge(); }, 120000);
})();

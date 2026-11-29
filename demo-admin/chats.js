/* SMR Admin → Chats: live chat from the SMR Toolkit ("Ask us a question"). List of chats (newest first, unread ones marked),
   a thread with quick replies, Mark done / Reopen, and links to the person's toolkit page and their lead.
   Talks to api.php?a=tk_chat_list / tk_chat_get / tk_chat_reply / tk_chat_status (demo-lib/toolkit.php). Badge #chcnt = unread chats. */
(function () {
  var A = window.SMRA; if (!A) return;
  var esc = A.esc, $ = function (id) { return document.getElementById(id); };
  var el = $('ch'); if (!el) return;
  var L = [], filt = 'open', cur = null, msgs = [], shown = false, timer = null, sending = false;
  var QUICK = ['Thanks for your message! I\'ll check and get back to you today.', 'Can I give you a call? What\'s the best number and time?', 'Happy to help. Could you send me a bit more detail?', 'Thanks! I\'ll put a quick quote together for you.'];
  var now = function () { return Math.floor(Date.now() / 1000); };
  var ago = function (t) { var s = now() - t; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  var tm = function (t) { var d = new Date(t * 1000), n = new Date(), hm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? hm : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + hm; };
  var WA = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M12 5l7 7-7 7"/></svg>';

  var css = document.createElement('style');
  css.textContent = [
    '#ch .chh{display:flex;align-items:center;gap:10px;margin-bottom:12px}#ch .chh h1{flex:1;margin:0}#ch .chh small{display:block;color:var(--muted);font:600 13px Manrope,sans-serif;margin-top:2px}',
    '.chseg{display:flex;gap:4px;padding:4px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.03);margin:0 0 12px}.chseg button{flex:1;padding:8px 6px;border-radius:9px;font-weight:700;font-size:13.5px;color:var(--muted)}.chseg button.on{background:rgba(255,255,255,.1);color:var(--ink)}',
    '.chr{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;padding:13px 14px;border-radius:18px;border:1px solid var(--line);background:rgba(255,255,255,.03);margin-bottom:8px;color:inherit}',
    '.chr.new{border-color:rgba(168,85,247,.65);background:rgba(168,85,247,.08)}',
    '.chr .av{width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--grad);color:#fff;font-weight:800;font-size:16px}',
    '.chr .tx{flex:1;min-width:0}.chr .tx b{display:block;font-size:15px}.chr .tx .sub2{display:block;color:var(--muted);font-size:12.5px;margin-top:1px}',
    '.chr .tx .sn{display:block;color:#cfcfe0;font-size:13.5px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.chr .rt{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:12px;color:var(--muted)}',
    '.chr .rt i{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#a855f7;color:#fff;font-weight:800;font-size:11px;display:grid;place-items:center}',
    '.chdone{font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.08);color:var(--muted)}',
    '.chback{display:inline-flex;align-items:center;gap:6px;color:var(--muted);font-weight:700;font-size:14px;padding:6px 0;margin-bottom:6px}',
    '.chtop{display:flex;align-items:center;gap:12px;padding:14px;border-radius:18px;border:1px solid var(--line);background:rgba(255,255,255,.03)}',
    '.chtop .tx{flex:1;min-width:0}.chtop b{display:block;font-size:17px}.chtop span{display:block;color:var(--muted);font-size:13px;margin-top:2px;word-break:break-word}',
    '.chact{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}',
    '.chth{display:flex;flex-direction:column;gap:8px;padding:14px 2px 10px}',
    '.chm{display:flex;flex-direction:column;max-width:84%}.chm .b{padding:10px 14px;border-radius:18px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}',
    '.chm .t{font-size:11px;color:var(--muted);margin-top:3px;padding:0 6px}',
    '.chm.u{align-self:flex-start}.chm.u .b{background:var(--card);border:1px solid var(--line);color:var(--ink);border-bottom-left-radius:6px}',
    '.chm.o{align-self:flex-end;align-items:flex-end}.chm.o .b{background:var(--grad);color:#fff;border-bottom-right-radius:6px}',
    '.chm.auto{align-self:center;max-width:92%;align-items:center}.chm.auto .b{background:transparent;border:1px dashed var(--line);color:var(--muted);font-size:12.5px}',
    '.chq{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.chq::-webkit-scrollbar{display:none}',
    '.chq button{flex:none;max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:8px 12px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.04);font-size:13px;font-weight:600;color:var(--ink)}',
    '.chf{position:sticky;bottom:0;padding:8px 0 calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bgc,#12111f) 22%)}',
    '.chf .row{display:flex;gap:8px;align-items:flex-end}',
    '.chf textarea{flex:1;min-width:0;resize:none;min-height:46px;max-height:160px;padding:12px 15px;border-radius:22px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);font:500 16px/1.4 Manrope,sans-serif}',
    '.chf .snd{flex:none;width:46px;height:46px;border-radius:50%;background:var(--grad);color:#fff;display:grid;place-items:center}.chf .snd svg{width:20px;height:20px}',
    '.chnote{font-size:12px;color:var(--muted);margin-top:6px}',
    '.chempty{padding:30px 10px;text-align:center;color:var(--muted)}'
  ].join('\n');
  document.head.appendChild(css);

  var badge = function (n) { var c = $('chcnt'); if (c) c.textContent = n ? String(n) : ''; };
  var list = function () {
    return A.api('tk_chat_list').then(function (j) { L = j.chats || []; badge(j.unread || 0); if (shown && !cur) drawList(); return j; }).catch(function () {});
  };
  var drawList = function () {
    var open = L.filter(function (c) { return c.status !== 'done'; }).length, un = L.filter(function (c) { return c.unread; }).length;
    var h = '<div class="chh"><h1>Chats<small>From the SMR Toolkit · ' + (un ? un + ' unread · ' : '') + open + ' open</small></h1></div>';
    h += '<div class="chseg">' + [['open', 'Open'], ['done', 'Done'], ['all', 'All']].map(function (b) { return '<button data-chf="' + b[0] + '" class="' + (filt === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</div>';
    var rows = L.filter(function (c) { return filt === 'all' || (filt === 'done' ? c.status === 'done' : c.status !== 'done'); });
    h += rows.length ? rows.map(function (c) {
      var biz = c.account && c.account.biz ? c.account.biz : '';
      return '<button class="chr' + (c.unread ? ' new' : '') + '" data-chopen="' + c.id + '"><span class="av">' + esc((c.name || '?').charAt(0).toUpperCase()) + '</span><span class="tx"><b>' + esc(c.name) + '</b>'
        + '<span class="sub2">' + esc([biz, c.account ? 'toolkit account' : 'visitor'].filter(Boolean).join(' · ')) + '</span><span class="sn">' + esc(c.snippet) + '</span></span>'
        + '<span class="rt">' + esc(ago(c.last)) + (c.unread ? '<i>' + c.unread + '</i>' : '') + (c.status === 'done' ? '<span class="chdone">Done</span>' : '') + '</span></button>';
    }).join('') : '<div class="chempty">' + (filt === 'open' ? 'No open chats. When someone taps "Ask us a question" in the toolkit, it lands here.' : 'Nothing here.') + '</div>';
    h += '<div style="height:70px"></div>';
    el.innerHTML = h;
  };
  var open = function (id) {
    return A.api('tk_chat_get', { id: id }).then(function (j) { cur = j.chat; msgs = j.msgs || []; drawThread(true); list(); }).catch(function (e) { A.toast(e.message); });
  };
  var drawThread = function (scroll) {
    var c = cur, a = c.account, keep = el.querySelector('#chin') ? el.querySelector('#chin').value : '';
    var contact = a ? a.email : c.contact, ph = a && a.phone ? a.phone : (/^[\d\s+()-]{10,20}$/.test(c.contact || '') ? c.contact : '');
    var em = a ? a.email : (/@/.test(c.contact || '') ? c.contact : '');
    var h = '<button class="chback" data-chlist>‹ All chats</button>';
    h += '<div class="chtop"><span class="av" style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--grad);color:#fff;font-weight:800">' + esc((c.name || '?').charAt(0).toUpperCase()) + '</span><div class="tx"><b>' + esc(c.name) + '</b><span>'
      + esc([a && a.biz, a && a.type, contact || 'No contact left', 'started ' + ago(c.created)].filter(Boolean).join(' · ')) + '</span></div></div>';
    h += '<div class="chact">'
      + (ph ? '<a class="btn sm wa" href="' + esc(A.waUrl('', ph)) + '" target="_blank" rel="noopener">' + WA + 'WhatsApp</a>' : '')
      + (em ? '<a class="btn sm" href="mailto:' + esc(em) + '">Email</a>' : '')
      + (a && a.handle ? '<a class="btn sm" href="https://smrstudios.co.uk/@' + esc(a.handle) + '" target="_blank" rel="noopener">' + (a.live ? 'Their link page' : 'Link page (not live)') + '</a>' : '')
      + (c.lead ? '<a class="btn sm" href="#leads">Lead</a>' : '')
      + '<button class="btn sm" data-chst="' + (c.status === 'done' ? 'open' : 'done') + '">' + (c.status === 'done' ? 'Reopen' : '✓ Mark done') + '</button></div>';
    h += '<div class="chth" id="chth">' + msgs.map(function (m) {
      return '<div class="chm ' + (m.who === 'u' ? 'u' : m.who === 'o' ? 'o' : 'auto') + '"><div class="b">' + esc(m.text) + '</div><span class="t">' + (m.who === 'auto' ? 'Automatic reply · ' : '') + tm(m.at) + '</span></div>';
    }).join('') + '</div>';
    h += '<div class="chf"><div class="chq">' + QUICK.map(function (q, i) { return '<button data-chq="' + i + '">' + esc(q) + '</button>'; }).join('') + '</div>'
      + '<div class="row"><textarea id="chin" rows="1" maxlength="4000" placeholder="Reply to ' + esc((c.name || '').split(' ')[0]) + '"></textarea><button class="snd" data-chsend aria-label="Send">' + SEND + '</button></div>'
      + '<div class="chnote">' + (c.seen ? 'They\'ve seen your latest reply.' : (em ? 'If they don\'t see it within 10 minutes, they get one email about it.' : 'They\'ll see it next time they open the toolkit chat.')) + '</div></div>';
    el.innerHTML = h;
    var ta = el.querySelector('#chin'); ta.value = keep; grow(ta);
    if (scroll) window.scrollTo(0, document.body.scrollHeight);
  };
  var grow = function (t) { t.style.height = 'auto'; t.style.height = Math.min(160, t.scrollHeight) + 'px'; };
  var send = function () {
    var ta = el.querySelector('#chin'); if (!ta || sending) return; var t = ta.value.trim(); if (!t) { ta.focus(); return; }
    sending = true;
    A.api('tk_chat_reply', { id: cur.id, text: t }).then(function (j) { sending = false; ta.value = ''; cur = j.chat; msgs = j.msgs || []; drawThread(true); list(); })
      .catch(function (e) { sending = false; A.toast(e.message); });
  };
  el.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-chf]'))) { filt = b.getAttribute('data-chf'); drawList(); return; }
    if ((b = e.target.closest('[data-chopen]'))) { open(+b.getAttribute('data-chopen')); return; }
    if (e.target.closest('[data-chlist]')) { cur = null; drawList(); list(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-chq]'))) { var ta = el.querySelector('#chin'); ta.value = QUICK[+b.getAttribute('data-chq')]; grow(ta); ta.focus(); return; }
    if (e.target.closest('[data-chsend]')) { send(); return; }
    if ((b = e.target.closest('[data-chst]'))) { A.api('tk_chat_status', { id: cur.id, status: b.getAttribute('data-chst') }).then(function (j) { cur = j.chat; msgs = j.msgs || []; drawThread(); list(); A.toast(cur.status === 'done' ? 'Marked done' : 'Reopened'); }).catch(function (er) { A.toast(er.message); }); }
  });
  el.addEventListener('input', function (e) { if (e.target.id === 'chin') grow(e.target); });
  el.addEventListener('keydown', function (e) { if (e.target.id === 'chin' && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } });

  /* keep the badge fresh; while a thread is open, look for new messages every 8 s */
  var tick = function () {
    clearTimeout(timer);
    if (shown && cur && !document.hidden) {
      A.api('tk_chat_get', { id: cur.id }).then(function (j) { var n = (j.msgs || []).length !== msgs.length; cur = j.chat; msgs = j.msgs || []; if (n) drawThread(true); }).catch(function () {}).then(function () { list(); timer = setTimeout(tick, 8000); });
    } else list().then(function () { timer = setTimeout(tick, shown ? 15000 : 60000); });
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.SMRChats = {
    show: function () { shown = true; if (cur) drawThread(); else { if (!L.length) el.innerHTML = '<div class="empty">Loading…</div>'; drawList(); } tick(); },
    hide: function () { shown = false; }
  };
  if (location.hash === '#chats') window.SMRChats.show(); else setTimeout(tick, 1200);
})();

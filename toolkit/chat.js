/* SMR Toolkit live chat: "Ask us a question". A small button bottom-right (after the first screen, away from the footer)
   opens a chat sheet. Messages go to SMR Admin → Chats; SMR's replies show here (checked every 5 s while open, every minute otherwise).
   Logged in = the account's chat. Visitors = this device's chat (cookie), with a first name and an optional way to reply. */
(function () {
'use strict';
var TK = window.TK; if (!TK) return;
var $ = TK.$, esc = TK.esc;
var C = { has: false, msgs: [], last: 0, open: false, unread: 0, topic: '', name: '', contact: '', busy: false, timer: null };
var ICO = {
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20l1-4.3A7.5 7.5 0 1 1 20 12.5z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
var TOPIC = { brief: 'logo brief', quiz_report: 'check-up report', domain_want: 'domain', pro: 'chat', names_help: 'chat', forgot: 'chat' };

/* ---------- markup ---------- */
var fab = document.createElement('button');
fab.className = 'tkc-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Ask us a question');
fab.innerHTML = ICO.chat + '<span>Ask us</span><i class="dot" aria-hidden="true"></i>';
var box = document.createElement('div');
box.className = 'tkc'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'tkcT');
box.innerHTML = '<div class="tkc-scrim" data-tkcx></div><div class="tkc-panel">'
  + '<div class="tkc-hd"><div><b id="tkcT">Ask us a question</b><small>SMR Digital · we usually reply within a few hours</small></div><button class="ib" type="button" data-tkcx aria-label="Close chat">' + ICO.x + '</button></div>'
  + '<div class="tkc-body" id="tkcBody" aria-live="polite"></div>'
  + '<form class="tkc-f" id="tkcF" novalidate><div class="tkc-who" id="tkcWho"></div>'
  + '<div class="tkc-row"><textarea id="tkcIn" rows="1" maxlength="2000" placeholder="Type your message" aria-label="Your message"></textarea><button class="tkc-send" type="submit" aria-label="Send">' + ICO.send + '</button></div>'
  + '<div class="tkc-err" id="tkcErr" role="alert"></div></form></div>';
document.body.appendChild(fab); document.body.appendChild(box);
var body = $('#tkcBody', box), inp = $('#tkcIn', box), who = $('#tkcWho', box), err = $('#tkcErr', box);

/* ---------- drawing ---------- */
function tm(at) {
  var d = new Date(at * 1000), n = new Date(), hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  if (d.toDateString() === n.toDateString()) return hm;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + hm;
}
function draw() {
  var h = '';
  if (!C.msgs.length) h += '<div class="tkc-m o first"><div class="b">Hi! Ask us anything about your business, the toolkit or a job you\'re thinking about. A real person at SMR reads every message.</div></div>';
  var prevDay = '';
  C.msgs.forEach(function (m) {
    var day = new Date(m.at * 1000).toDateString();
    if (day !== prevDay && prevDay) h += '<div class="tkc-day">' + esc(new Date(m.at * 1000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })) + '</div>';
    prevDay = day;
    var cls = m.who === 'u' ? 'u' : (m.who === 'auto' ? 'o auto' : 'o');
    h += '<div class="tkc-m ' + cls + '">' + (m.who === 'o' ? '<span class="nm">SMR</span>' : '') + '<div class="b">' + esc(m.text) + '</div><span class="t">' + tm(m.at) + '</span></div>';
  });
  body.innerHTML = h;
  body.scrollTop = body.scrollHeight;
  drawWho();
}
function drawWho() {
  var need = !TK.S.user && !C.has;
  if (!need) { who.innerHTML = ''; return; }
  if ($('#tkcN', who)) return;
  var saved = TK.ls('chat_me') || {};
  who.innerHTML = '<div class="row2"><div class="fld"><label for="tkcN">Your first name</label><input id="tkcN" maxlength="60" autocomplete="given-name" value="' + esc(saved.name || '') + '"></div>'
    + '<div class="fld"><label for="tkcC">How should we reply if you close this? <span class="opt">(optional)</span></label><input id="tkcC" maxlength="120" placeholder="Email or WhatsApp number" value="' + esc(saved.contact || '') + '"></div></div>';
}
function badge() {
  fab.classList.toggle('new', C.unread > 0 && !C.open);
  fab.setAttribute('aria-label', C.unread > 0 ? 'Ask us a question: new reply from SMR' : 'Ask us a question');
  vis();
}
function vis() {
  var f = document.querySelector('.tk-ftr'), near = f && f.getBoundingClientRect().top < window.innerHeight - 30;
  var show = !C.open && !near && (window.scrollY > window.innerHeight * 0.55 || C.unread > 0);
  fab.classList.toggle('on', !!show);
  fab.classList.toggle('lift', !!document.querySelector('.savebar'));
}
window.addEventListener('scroll', vis, { passive: true });
window.addEventListener('resize', vis);
new MutationObserver(function () { setTimeout(vis, 50); }).observe(document.getElementById('app'), { childList: true });

/* ---------- talking to the server ---------- */
function merge(j) {
  C.has = !!j.has; C.unread = j.unread || 0;
  (j.msgs || []).forEach(function (m) { if (m.id > C.last) { C.msgs.push(m); C.last = m.id; } });
  if (C.has) TK.ls('chat_has', 1);
}
function poll() {
  if (document.hidden && !C.open) return schedule();
  var before = C.last;
  TK.api('chat_poll', null, { since: C.last, open: C.open ? 1 : 0 }).then(function (j) {
    merge(j);
    if (C.open && C.last !== before) draw();
    badge();
  }).catch(function () {}).then(schedule);
}
function schedule() {
  clearTimeout(C.timer);
  if (!C.open && !C.has && !TK.ls('chat_has')) return;   // nothing to check until they write
  C.timer = setTimeout(poll, C.open ? 5000 : 60000);
}
function send(text, topic) {
  if (C.busy) return Promise.resolve();
  var n = $('#tkcN', who), c = $('#tkcC', who);
  var d = { text: text, page: (location.hash || '#').slice(0, 60), topic: topic || C.topic || 'chat', since: C.last, open: C.open ? 1 : 0 };
  if (n) { d.name = n.value.trim(); d.contact = c ? c.value.trim() : ''; if (!d.name) { err.textContent = 'Add your first name so we know who we\'re talking to.'; n.focus(); return Promise.resolve(); } TK.ls('chat_me', { name: d.name, contact: d.contact }); }
  C.busy = true; err.textContent = '';
  return TK.api('chat_send', d).then(function (j) {
    C.busy = false; C.topic = ''; merge(j); who.innerHTML = ''; draw(); badge(); schedule(); return j;
  }).catch(function (e) {
    C.busy = false; err.textContent = TK.err(e);
    if (e && e.need === 'name' && $('#tkcN', who)) $('#tkcN', who).focus();
    throw e;
  });
}

/* ---------- open / close ---------- */
var lastFocus = null;
function open(prefill, topic) {
  if (topic) C.topic = topic;
  C.open = true; box.hidden = false; lastFocus = document.activeElement;
  requestAnimationFrame(function () { box.classList.add('on'); });
  document.documentElement.classList.add('tkc-lock');
  if (prefill) { inp.value = prefill; }
  draw(); grow(); badge();
  setTimeout(function () { (TK.S.user || C.has ? inp : ($('#tkcN', who) && !$('#tkcN', who).value ? $('#tkcN', who) : inp)).focus(); if (prefill) inp.setSelectionRange(inp.value.length, inp.value.length); }, 260);
  poll();
}
function close() {
  C.open = false; box.classList.remove('on');
  document.documentElement.classList.remove('tkc-lock');
  setTimeout(function () { if (!C.open) box.hidden = true; }, 320);
  if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {}
  badge(); schedule();
}
function grow() { inp.style.height = 'auto'; inp.style.height = Math.min(140, inp.scrollHeight) + 'px'; }
inp.addEventListener('input', grow);
inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); $('#tkcF', box).requestSubmit ? $('#tkcF', box).requestSubmit() : $('#tkcF', box).dispatchEvent(new Event('submit', { cancelable: true })); } });
$('#tkcF', box).addEventListener('submit', function (e) {
  e.preventDefault();
  var t = inp.value.trim(); if (!t) { inp.focus(); return; }
  send(t).then(function (j) { if (j) { inp.value = ''; grow(); } }).catch(function () {});
});
box.addEventListener('click', function (e) { if (e.target.closest('[data-tkcx]')) close(); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && C.open) close(); });
fab.addEventListener('click', function () { open(); });
document.addEventListener('click', function (e) { var a = e.target.closest('[data-chat]'); if (a) { e.preventDefault(); open(a.getAttribute('data-chat') || '', a.getAttribute('data-topic') || ''); } });
document.addEventListener('visibilitychange', function () { if (!document.hidden && (C.has || C.open)) poll(); });

TK.chat = {
  open: open, close: close,
  /* send straight away (e.g. a finished logo brief), then show the chat */
  send: function (text, topic) { C.open = true; box.hidden = false; requestAnimationFrame(function () { box.classList.add('on'); }); document.documentElement.classList.add('tkc-lock'); draw(); return send(text, topic).then(function (j) { poll(); return j; }); }
};
/* every "message SMR" in the toolkit now opens the chat, with the message ready to send */
TK.openSMR = function (text, ev) { TK.ev(ev || 'chat_open'); open(text || '', TOPIC[ev] || 'chat'); };

/* first look: logged-in people may have a chat from another device; visitors only once they've written */
document.addEventListener('DOMContentLoaded', function () {
  var tries = 0;
  (function wait() { if (!TK.S.ready) { if (tries++ < 60) setTimeout(wait, 150); return; } if (TK.S.user || TK.ls('chat_has')) poll(); if (location.hash === '#chat') open(); })();
});
window.addEventListener('hashchange', function () { if (location.hash === '#chat') open(); });
})();

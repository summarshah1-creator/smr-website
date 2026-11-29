/* SMR Toolkit: the free business check-up. 12 questions, 5 areas, a score out of 100 and a free fix for every gap. */
(function () {
'use strict';
var TK = window.TK, $ = TK.$, $$ = TK.$$, esc = TK.esc, icon = TK.icon;
var AREAS = { found: 'Getting found', pro: 'Looking professional', money: 'Taking orders and money', keep: 'Keeping customers', legal: 'Staying legal' };
/* tool: the free fix inside the toolkit. help: a short "rather we did it" line (only where it fits). */
var QS = [
  { a: 'found', q: 'Can people find you on Google Maps, with the right opening hours?', why: 'It\'s often the first thing people check before they visit or order.',
    fix: 'Claim your free Google Business Profile', tip: 'Claim or create your profile on Google, and check your address, hours, phone and photos. Then ask for reviews so you show up more.', ext: ['https://www.google.com/business/', 'Claim it on Google'], tool: ['reviews', 'Then: get more reviews'] },
  { a: 'found', q: 'Do you have one link that has everything: menu, WhatsApp, directions?', why: 'Your Instagram, TikTok and Google profile each only give you one link.',
    fix: 'Make your free link page', tip: 'One page with your WhatsApp, menu, directions, hours and reviews. Put the link in every bio.', tool: ['page', 'Make my SMR Link'], help: 'want a full website instead? We can help' },
  { a: 'found', q: 'Do you post on social media at least once a week?', why: 'Regular posts keep you in people\'s heads.',
    fix: 'Pick two days and stick to them', tip: 'Choose two days a week and post your best seller, a busy moment or a happy customer (with their OK). Short videos shot on your phone are fine. Same days every week makes it a habit.', help: 'rather someone ran your socials? We can help' },
  { a: 'pro', q: 'Do you have a proper logo that looks sharp on signs, screens and print?', why: 'A blurry or stretched logo makes a good business look less trustworthy.',
    fix: 'Check your logo file', tip: 'Add your logo in the toolkit: we\'ll tell you if it\'s small or blurry. Ideally you have one with a see-through background for screens, and a large file for print.', tool: ['profile', 'Check my logo file'], tool2: ['brief', 'Brief an SMR designer'] },
  { a: 'pro', q: 'Do your menu, flyers and business cards look as good as your competitors\'?', why: 'People judge quality from what they can see before they buy.',
    fix: 'Put yours side by side', tip: 'Lay your menu or flyer next to a competitor\'s you like. Is yours easy to read? Are the prices clear? Is the phone number big enough? Fix the easy bits first.', tool: ['qr', 'Add a QR code to them'], help: 'want them redesigned and printed? We can help' },
  { a: 'money', q: 'Can customers order or book without phoning you?', why: 'Lots of people prefer to message or tap rather than call.',
    fix: 'Make your WhatsApp link', tip: 'A WhatsApp link opens a chat with you, message already typed. Put it in your bio, on Google and on a QR code at the counter.', tool: ['wa', 'Make my WhatsApp link'], help: 'want online ordering with payments? We can help' },
  { a: 'money', q: 'Do you know how much you really keep from each sale, after costs?', why: 'Busy doesn\'t always mean profitable.',
    fix: 'Work out your margins', tip: 'Put your prices and what each item costs into the calculator. It shows what you keep, and which items are dragging you down.', tool: ['margin', 'Check my prices'] },
  { a: 'money', q: 'If you use delivery apps, do you know what they take each month in total?', why: 'Small percentages add up quickly on every order.', na: 'I don\'t use them',
    fix: 'Add up what the apps take', tip: 'Put in your weekly orders and see the total the apps take each week, month and year. Then decide if it\'s worth pushing customers to order direct.', tool: ['apps', 'See what they take'] },
  { a: 'keep', q: 'Do you ask happy customers for a Google review?', why: 'Most people only leave one if you ask.',
    fix: 'Make asking easy', tip: 'Get your review link, keep a ready message to send after a good visit, and put a review QR code by the till. Ask everyone, and never offer anything in return.', tool: ['reviews', 'Get my review link'] },
  { a: 'keep', q: 'Do you keep customers\' numbers or emails, with their OK, to tell them about offers?', na: 'Doesn\'t apply to us', why: 'Your regulars are the easiest people to sell to again.',
    fix: 'Start a simple list', tip: 'Ask at the till: "Want our offers on WhatsApp?" Only add people who say yes, keep it to a few messages a month, and let anyone leave when they want.', help: 'want a loyalty app? We can help' },
  { a: 'legal', q: 'If you collect any customer details, do you tell people how you use them?', na: 'We don\'t collect any', why: 'If you keep names, numbers or emails, the law says you need to explain what you do with them.',
    fix: 'Add a short privacy notice', tip: 'Write in plain words what you collect, why, and how people can ask you to delete it. The ICO (ico.org.uk) has free guides and a template for small businesses.' },
  { a: 'legal', q: 'Are you registered for everything your business needs (for example food registration if you sell food)?', why: 'Some registrations have to be done before you start trading.',
    fix: 'Check what applies to you', tip: 'Food businesses must register with their local council at least 28 days before they start trading: it\'s free on GOV.UK ("Register a food business"). GOV.UK also lists the licences other kinds of business need.' }
];
var ORDER = [1, 5, 0, 8, 3, 6, 7, 2, 4, 9, 10, 11];   // which gap is the biggest win first
var Q = window.TKQuiz = {};
var ans = [];
Q.start = function (q) {
  var sv = TK.get('quiz') || TK.ls('lastquiz') || TK.ls('quiz');
  if (q && q.r && sv && sv.ans) { ans = sv.ans; return result(true); }
  ans = []; ask(0);
};
function ask(i) {
  var q = QS[i];
  var s = TK.render('<div class="qz"><a class="back" href="' + (i ? '#check' : '#') + '" id="bk">' + icon('back') + (i ? 'Back' : 'Leave the check-up') + '</a>'
    + '<div class="prog" aria-hidden="true"><i style="width:' + (i / QS.length * 100) + '%"></i></div>'
    + '<div class="qswap"><span class="area">' + (i + 1) + ' of ' + QS.length + ' · ' + AREAS[q.a] + '</span><h2>' + esc(q.q) + '</h2><p class="why">' + esc(q.why) + '</p>'
    + '<div class="ans">' + [['2', 'Yes'], ['1', 'Sort of'], ['0', 'No']].concat(q.na ? [['na', q.na]] : []).map(function (x) { return '<button class="an' + (ans[i] && ans[i].k === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div></div>');
  $('#bk', s).onclick = function (e) { if (i) { e.preventDefault(); ask(i - 1); } };
  $('.ans', s).onclick = function (e) {
    var b = e.target.closest('.an'); if (!b) return;
    var k = b.getAttribute('data-v'); ans[i] = { k: k, v: k === 'na' ? null : parseInt(k, 10) };
    b.classList.add('on');
    setTimeout(function () { if (i + 1 < QS.length) ask(i + 1); else result(); }, 180);
  };
  if (!i) TK.ev('quiz_start');
}
function result(reopen) {
  var tot = 0, max = 0, per = {}, cnt = {};
  QS.forEach(function (q, i) { if (ans[i] && ans[i].v === null) return; var v = ans[i] ? ans[i].v : 0; tot += v; max += 2; per[q.a] = (per[q.a] || 0) + v; cnt[q.a] = (cnt[q.a] || 0) + 2; });   // "doesn't apply" answers leave the sum
  var score = max ? Math.round(tot / max * 100) : 0;
  var gaps = ORDER.filter(function (i) { return ans[i] && ans[i].v !== null && ans[i].v < 2; });
  var areaPct = Object.keys(AREAS).filter(function (a) { return cnt[a]; }).map(function (a) { return { a: a, p: Math.round(per[a] / cnt[a] * 100) }; });
  var weak = areaPct.slice().sort(function (x, y) { return x.p - y.p; }).filter(function (x) { return x.p < 100; }).slice(0, 2).map(function (x) { return AREAS[x.a]; });
  var data = { score: score, weak: weak.join(', '), at: reopen && (TK.get('quiz') || {}).at || Date.now(), ans: ans };
  if (!reopen) TK.ev('quiz_done', score + '|' + weak.join(', '));
  try { history.replaceState(history.state, '', '#check?r=1'); } catch (e) {}
  var R = 84, C = 2 * Math.PI * R, word = score >= 80 ? 'You\'re in great shape.' : score >= 55 ? 'A good start, with some easy wins.' : 'Plenty of quick wins here.';
  var h = '<div class="qz"><span class="eyebrow">Your business check-up</span>'
    + '<div class="score"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="' + R + '" fill="none" stroke="#24242b" stroke-width="14"/><circle id="ring" cx="100" cy="100" r="' + R + '" fill="none" stroke="url(#qg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" style="transition:stroke-dashoffset 1.2s cubic-bezier(.22,.8,.24,1)"/><defs><linearGradient id="qg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs></svg><div class="v"><b id="sv">0</b><small>out of 100</small></div></div>'
    + '<h2 style="min-height:0;margin-top:12px">' + word + '</h2>'
    + '<div class="areas">' + areaPct.map(function (x) { return '<div class="ar"><b>' + AREAS[x.a] + '</b><span>' + x.p + '%</span><div class="bar"><i data-w="' + x.p + '"></i></div></div>'; }).join('') + '</div>';
  if (gaps.length) {
    h += '<div class="stack" style="margin-top:30px">';
    var lnk = function (tl) { return TK.S.user ? '#tool=' + tl : '#signup?t=' + tl; };
    gaps.forEach(function (i, n) {
      var q = QS[i];
      if (n === 3) h += '<details class="more"><summary>The full checklist (' + (gaps.length - 3) + ' more)</summary><div class="in stack">';
      h += '<div class="fix' + (n === 0 ? ' top' : '') + '"><span class="k">' + (n === 0 ? 'Do this first' : n < 3 ? 'Next step' : AREAS[q.a]) + '</span><h3>' + esc(q.fix) + '</h3><p>' + esc(q.tip) + '</p>'
        + (q.tool || q.ext ? '<div class="cta-row">' + (q.ext ? '<a class="btn ' + (n === 0 ? 'ink' : 'line') + ' sm" href="' + q.ext[0] + '" target="_blank" rel="noopener">' + esc(q.ext[1]) + '</a>' : '') + (q.tool ? '<a class="btn ' + (n === 0 && !q.ext ? 'ink' : 'line') + ' sm" href="' + lnk(q.tool[0]) + '">' + esc(q.tool[1]) + '</a>' : '') + (q.tool2 ? '<a class="btn line sm" href="' + lnk(q.tool2[0]) + '">' + esc(q.tool2[1]) + '</a>' : '') + '</div>' : '')
        + (q.help && n < 3 ? '<p class="us">Rather we did it? <button class="lnk" type="button" data-pro="Hi SMR! I did the SMR Toolkit check-up (' + score + '/100). I\'d like a hand with: ' + esc(q.fix) + '.">' + esc(q.help.replace(/^\w/, function (c) { return c.toUpperCase(); })) + '</button></p>' : '')
        + '</div>';
    });
    if (gaps.length > 3) h += '</div></details>';
    h += '</div>';
  } else h += '<p class="lede">Nothing big to fix. Keep it up, and use the free tools to keep everything up to date.</p>';
  h += '<div class="next" style="margin-top:26px">' + (TK.S.user
      ? '<b>Saved to your toolkit</b><p>Your tools are ready. Take the check-up again any time to see how far you\'ve come.</p><a class="btn ink" href="#">Go to my tools</a>'
      : '<b>Fix these for free</b><p>Make a free account to save your score and use every tool. It takes a minute.</p><a class="btn ink" href="#signup" id="sg">Make your free account and fix these</a>')
    + '</div>'
    + '<div class="cta-row"><button class="btn line sm" id="shr" type="button">' + icon('share') + 'Share with another business owner</button></div>'
    + '<p class="fine" style="margin-top:14px"><button class="lnk" type="button" id="rep">Send my results to SMR</button> · <a href="#check" id="again">Start again</a></p>'
    + '</div>';
  var s = TK.render(h);
  if (TK.S.user) { TK.ls('lastquiz', data); if (!reopen) TK.put('quiz', data, true); } else TK.ls('quiz', data);
  requestAnimationFrame(function () { setTimeout(function () {
    var ring = $('#ring', s); if (ring) ring.style.strokeDashoffset = C * (1 - score / 100);
    $$('.ar .bar i', s).forEach(function (e) { e.style.width = e.getAttribute('data-w') + '%'; });
    var n = 0, sv = $('#sv', s), step = function () { n = Math.min(score, n + Math.max(1, Math.ceil(score / 40))); sv.textContent = n; if (n < score) requestAnimationFrame(step); }; step();
  }, 60); });
  $('#again', s).onclick = function (e) { e.preventDefault(); Q.start(); };
  $('#shr', s).onclick = function () { TK.share({ title: 'Free business check-up', text: 'I just did a free 2-minute check-up on my business. See what\'s holding yours back:', url: 'https://' + TK.PAGE_HOST + '/toolkit/?s=checkup#check' }); TK.ev('quiz_share'); };
  $('#rep', s).onclick = function () {
    var lines = ['Hi SMR! I did the SMR Toolkit check-up.', 'Score: ' + score + '/100'];
    areaPct.forEach(function (x) { lines.push(AREAS[x.a] + ': ' + x.p + '%'); });
    if (gaps.length) lines.push('', 'Things to work on:', gaps.slice(0, 5).map(function (i) { return '• ' + QS[i].fix; }).join('\n'));
    TK.openSMR(lines.join('\n'), 'quiz_report');
  };
}
})();

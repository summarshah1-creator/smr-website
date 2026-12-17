/* Nasons Assistant (AI) · retail live chat.
   Live mode: /nasons/api.php on smrgraphics.co.uk (key stays on the server). Anywhere else, or on any error,
   a scripted demo engine answers. Text is rendered with textContent; only **bold** is turned into <b>. */
(function () {
  'use strict';
  const A = window.NFApp; const { h, svg, IC, T, N, P, money } = A;
  const NF = window.NF;
  const WA = '447481770435';
  const API = '/nasons/api.php';
  let live = false, open = false, busy = false, booted = false, talk = false;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SRL = { en: 'en-GB', ur: 'ur-PK', pot: 'ur-PK', 'pa-PK': 'pa-IN', bn: 'bn-BD', syl: 'bn-BD', ar: 'ar-SA', so: 'so-SO', ps: 'ps-AF', fa: 'fa-IR', tr: 'tr-TR', pl: 'pl-PL', ro: 'ro-RO', gu: 'gu-IN', 'pa-IN': 'pa-IN', ta: 'ta-IN', it: 'it-IT', lt: 'lt-LT', hi: 'hi-IN', te: 'te-IN', pt: 'pt-PT', fr: 'fr-FR', es: 'es-ES', sq: 'sq-AL', ku: 'ku', sd: 'sd' };
  function micBtn() {
    const b = h('button', { type: 'button', class: 'micb', 'aria-label': A.E('chat.voice', 'Voice note'), title: A.E('chat.voice', 'Voice note') }, h('span', { html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>', style: 'display:contents' }));
    b.onclick = () => {
      if (!SR) return A.toast(A.E('chat.voiceTip', 'Tap the 🎤 on your keyboard to speak your message'));
      const r = new SR(); r.lang = SRL[st().lang] || 'en-GB'; r.interimResults = true; r.maxAlternatives = 1;
      b.classList.add('rec'); input.placeholder = 'Listening…';
      r.onresult = (e) => { input.value = [...e.results].map((x) => x[0].transcript).join(' '); if (e.results[e.results.length - 1].isFinal) { const v = input.value.trim(); input.value = ''; if (v) say(v); } };
      r.onend = r.onerror = () => { b.classList.remove('rec'); input.placeholder = T('chat.ph'); };
      try { r.start(); } catch (e) { b.classList.remove('rec'); }
    };
    return b;
  }
  function speak(t) {
    if (!talk || !window.speechSynthesis || !t) return;
    const u = new SpeechSynthesisUtterance(t.replace(/\*\*/g, '').replace(/[\u{1F300}-\u{1FAFF}]/gu, ''));
    const lg = /[\u0980-\u09FF]/.test(t) ? 'bn' : /[\u0600-\u06FF]/.test(t) ? 'ur' : 'en';
    const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lg)) || speechSynthesis.getVoices().find((x) => /en-GB/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } speechSynthesis.speak(u);
  }
  const st = () => A.S();
  const msgs = () => { const S = st(); S.chat = S.chat || []; return S.chat; };

  /* ---------- safe bold-only markdown ---------- */
  function rich(text) {
    const f = document.createDocumentFragment();
    String(text || '').split(/(\*\*[^*\n]{1,120}\*\*)/g).forEach((part) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) f.append(h('b', null, part.slice(2, -2)));
      else if (part) f.append(document.createTextNode(part));
    });
    return f;
  }

  /* ---------- language of a message ---------- */
  function lang(t) {
    if (/[\u0980-\u09FF]/.test(t)) return 'bn';
    if (/[\u0600-\u06FF]/.test(t)) return /[ٹڈڑںےۓھ]/.test(t) || !/[ةى]/.test(t) ? 'ur' : 'ar';
    const f = A.fold(t);
    if (/\b(kitna|kitne|kitni|chahiye|chaiye|chaye|hai|hain|kal|aaj|bhai|yaar|kya|kab|mujhe|dena|bhejo|mil|wala|wali|kilo|theek|shukriya|acha|accha)\b/.test(f)) return 'ru';
    if (/\b(koto|dam|ase|ache|dao|lagbe|kal ke|bhai)\b/.test(f) && /\b(koto|lagbe|ase|ache|dao)\b/.test(f)) return 'bng';
    return S_lang();
  }
  const S_lang = () => (st().lang === 'ur' ? 'ur' : st().lang === 'bn' ? 'bn' : 'en');
  // short phrases in the customer's own way of writing
  const L = {
    en: { hi: 'Wa alaikum salaam! 👋 I can find cuts, build a basket for a dish, check slots or sort your order. What are you after?', hello: 'Hi! 👋 I can find cuts, build a basket for a dish, check slots or sort your order. What are you after?',
      found: 'Here you go:', price: '**{n}** is **{p}**', none: 'I couldn’t find that one. Did you mean one of these?', nothing: 'I’m not sure what you mean yet. Could you say the cut or the dish? Or tap **Talk to a person** and the team will help.',
      dish: 'For **{n} people**, this is what you need:', added: 'Added to your basket ✅', meant: 'Did you mean **{x}**?', yes: 'Yes', no: 'No',
      person: 'No problem, I’ll pass you to the team on WhatsApp with a summary, so you don’t have to repeat yourself.', ticket: 'Or leave a message here',
      slots: 'Next free {m} slot: **{s}**. We’re open **9am–7pm** at Wingate Road. Delivery is **£3.49**, free over **£35** (LU1–LU5).',
      deliv: 'We deliver across **LU1–LU5**. Delivery is **£3.49**, free on orders over **£35**, minimum **£20**. Collection is always free.',
      pay3: 'Yes 🙌 You can **pay in 3, interest-free** with **Klarna** (or 4 with **Clearpay**), if eligible. We get paid in full and you never pay interest. Late payments can affect your credit.',
      halal: 'All our meat is **halal**. Certificate details will show on every product once Nasons confirms its certifier. For anything specific, a butcher will answer you in person.',
      alg: '**{n}**: {a}', algAsk: 'Which product should I check allergens for?', noorder: 'You haven’t got an order yet. Want me to help you build one?',
      order: 'Order **#{o}**: **{s}**. {when}.', reorder: 'Your last order, ready to add again:', cut: 'You can still change things until **{c}**.',
      photo: 'I read your list ✍️ Here’s what I matched:', unclear: 'One line wasn’t clear: **“{x}”**. Did you mean **{a}** or **{b}**?', thanks: 'You’re welcome! 😊 Anything else?' },
    ru: { hi: 'Wa alaikum salaam bhai! 👋 Batayein kya chahiye: koi cut, kisi dish ka saman, ya order ka pata karna hai?', hello: 'Salaam! 👋 Batayein kya chahiye?',
      found: 'Yeh dekh lein:', price: '**{n}**: **{p}**', none: 'Yeh nahi mila. Kya aap yeh keh rahe thay?', nothing: 'Samajh nahi aaya, maaf kijiye. Cut ya dish ka naam bata dein, ya **Talk to a person** dabayein.',
      dish: '**{n} logon** ke liye yeh saman chahiye hoga:', added: 'Basket mein daal diya ✅', meant: 'Kya aapka matlab **{x}** tha?', yes: 'Haan', no: 'Nahi',
      person: 'Zaroor, main aap ko WhatsApp par team se mila deta hoon, poori baat ka summary saath jayega.', ticket: 'Ya yahin message chhor dein',
      slots: 'Agla khali {m} slot: **{s}**. Dukaan **9 se 7** khuli hai. Delivery **£3.49**, **£35** se upar free (LU1–LU5).',
      deliv: '**LU1–LU5** mein delivery karte hain. **£3.49**, **£35** se upar free, kam se kam **£20**. Collection hamesha free.',
      pay3: 'Ji haan 🙌 **Klarna** se **3 qiston mein, bina sood (interest-free)**, ya **Clearpay** se 4 mein, agar aap eligible hain. Qist late ho to credit par asar ho sakta hai.',
      halal: 'Hamara saara gosht **halal** hai. Certificate ki details har product par aa jayengi. Koi khaas sawal ho to butcher khud jawab dega.',
      alg: '**{n}**: {a}', algAsk: 'Kis cheez ke allergens check karoon?', noorder: 'Abhi koi order nahi hai. Banane mein madad karoon?',
      order: 'Order **#{o}**: **{s}**. {when}.', reorder: 'Pichla order, dobara daalne ke liye tayyar:', cut: '**{c}** tak tabdeeli ho sakti hai.',
      photo: 'List parh li ✍️ Yeh match hua:', unclear: 'Ek line saaf nahi thi: **“{x}”**. **{a}** ya **{b}**?', thanks: 'Koi baat nahi! 😊 Aur kuch?' },
    ur: { hi: 'وعلیکم السلام! 👋 بتائیں کیا چاہیے: کوئی کٹ، کسی ڈش کا سامان، یا آرڈر کا پتا کرنا ہے؟', hello: 'سلام! 👋 بتائیں کیا چاہیے؟',
      found: 'یہ دیکھ لیں:', price: '**{n}**: **{p}**', none: 'یہ نہیں ملا۔ کیا آپ یہ کہہ رہے تھے؟', nothing: 'معاف کیجیے، سمجھ نہیں آیا۔ کٹ یا ڈش کا نام بتا دیں، یا **Talk to a person** دبائیں۔',
      dish: '**{n} لوگوں** کے لیے یہ سامان:', added: 'باسکٹ میں ڈال دیا ✅', meant: 'کیا آپ کا مطلب **{x}** تھا؟', yes: 'جی ہاں', no: 'نہیں',
      person: 'ضرور، میں آپ کو واٹس ایپ پر ٹیم سے ملا دیتا ہوں، ساری بات کا خلاصہ ساتھ جائے گا۔', ticket: 'یا یہیں پیغام چھوڑ دیں',
      slots: 'اگلا خالی {m} سلاٹ: **{s}**۔ دکان **9 سے 7** کھلی ہے۔ ڈیلیوری **£3.49**، **£35** سے اوپر مفت۔',
      deliv: '**LU1–LU5** میں ڈیلیوری۔ **£3.49**، **£35** سے اوپر مفت، کم از کم **£20**۔ کلیکشن ہمیشہ مفت۔',
      pay3: 'جی ہاں 🙌 **Klarna** سے **3 قسطوں میں، بغیر سود**، یا **Clearpay** سے 4 میں، اگر آپ اہل ہیں۔ قسط دیر سے دینے پر کریڈٹ متاثر ہو سکتا ہے۔',
      halal: 'ہمارا سارا گوشت **حلال** ہے۔ سرٹیفکیٹ کی تفصیل ہر پروڈکٹ پر آ جائے گی۔ کوئی خاص سوال ہو تو قصائی خود جواب دے گا۔',
      alg: '**{n}**: {a}', algAsk: 'کس چیز کے الرجن چیک کروں؟', noorder: 'ابھی کوئی آرڈر نہیں۔ بنانے میں مدد کروں؟',
      order: 'آرڈر **#{o}**: **{s}**۔ {when}۔', reorder: 'پچھلا آرڈر، دوبارہ ڈالنے کے لیے تیار:', cut: '**{c}** تک تبدیلی ہو سکتی ہے۔',
      photo: 'لسٹ پڑھ لی ✍️ یہ ملا:', unclear: 'ایک لائن صاف نہیں تھی: **“{x}”**۔ **{a}** یا **{b}**؟', thanks: 'کوئی بات نہیں! 😊 اور کچھ؟' },
    bn: { hi: 'ওয়ালাইকুম আসসালাম! 👋 কী লাগবে বলুন: কোনো কাট, কোনো রান্নার জিনিস, নাকি অর্ডারের খবর?', hello: 'সালাম! 👋 কী লাগবে বলুন?',
      found: 'এই যে দেখুন:', price: '**{n}**: **{p}**', none: 'এটা পেলাম না। আপনি কি এগুলোর কথা বলছেন?', nothing: 'দুঃখিত, বুঝতে পারিনি। কাট বা রান্নার নাম বলুন, অথবা **Talk to a person** চাপুন।',
      dish: '**{n} জনের** জন্য এগুলো লাগবে:', added: 'বাস্কেটে দিয়েছি ✅', meant: 'আপনি কি **{x}** বোঝাচ্ছেন?', yes: 'হ্যাঁ', no: 'না',
      person: 'অবশ্যই, আমি আপনাকে হোয়াটসঅ্যাপে টিমের কাছে পাঠাচ্ছি, পুরো কথার সারাংশসহ।', ticket: 'অথবা এখানে মেসেজ রেখে যান',
      slots: 'পরের খালি {m} স্লট: **{s}**। দোকান খোলা **৯টা–৭টা**। ডেলিভারি **£3.49**, **£35**-এর বেশি হলে ফ্রি।',
      deliv: '**LU1–LU5**-এ ডেলিভারি দিই। **£3.49**, **£35**-এর বেশি হলে ফ্রি, সর্বনিম্ন **£20**। কালেকশন সবসময় ফ্রি।',
      pay3: 'হ্যাঁ 🙌 **Klarna** দিয়ে **৩ কিস্তিতে, কোনো সুদ ছাড়া**, অথবা **Clearpay** দিয়ে ৪ কিস্তিতে, যদি আপনি যোগ্য হন। দেরিতে দিলে ক্রেডিটে প্রভাব পড়তে পারে।',
      halal: 'আমাদের সব মাংস **হালাল**। সার্টিফিকেটের বিস্তারিত প্রতিটি পণ্যে দেখাবে। নির্দিষ্ট প্রশ্ন থাকলে কসাই নিজেই উত্তর দেবেন।',
      alg: '**{n}**: {a}', algAsk: 'কোন জিনিসের অ্যালার্জেন দেখব?', noorder: 'এখনো কোনো অর্ডার নেই। বানাতে সাহায্য করব?',
      order: 'অর্ডার **#{o}**: **{s}**। {when}।', reorder: 'আগের অর্ডার, আবার যোগ করার জন্য তৈরি:', cut: '**{c}** পর্যন্ত বদলানো যাবে।',
      photo: 'লিস্ট পড়েছি ✍️ এগুলো মিলেছে:', unclear: 'একটা লাইন পরিষ্কার না: **“{x}”**। **{a}** নাকি **{b}**?', thanks: 'স্বাগতম! 😊 আর কিছু?' }
  };
  L.bng = L.bn;
  const tl = (lg, k, v) => { let s = (lg === 'en' || !L[lg]) ? A.E('chat.r.' + k, L.en[k]) : ((L[lg] || L.en)[k] || L.en[k]); if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };

  /* ---------- panel ---------- */
  const W = document.getElementById('chat');
  let box, input, chipsEl, fileIn;
  function build() {
    W.textContent = '';
    box = h('div', { class: 'msgs', role: 'log', 'aria-live': 'polite', 'aria-label': T('chat.title') });
    input = h('input', { class: 'inp', placeholder: T('chat.ph'), 'aria-label': T('chat.ph'), enterkeyhint: 'send', autocomplete: 'off' });
    fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) photo(f); } });
    chipsEl = h('div', { class: 'qr2', role: 'group', 'aria-label': A.E('chat.quick', 'Quick replies') });
    W.append(
      h('div', { class: 'chath' },
        h('div', { class: 'av' }, h('img', { src: '../shared/img/logo_c.png', alt: '' })),
        h('div', { class: 'grow' }, h('b', { id: 'chatT' }, A.E('chat.name', 'Nasons Assistant') + ' ', h('span', { class: 'ailab' }, A.E('chat.ai', 'AI assistant'))), h('small', null, h('i'), T('chat.sub'))),
        h('button', { type: 'button', class: 'tbtn', id: 'talkB', 'aria-pressed': String(talk), 'aria-label': A.E('chat.readAloud', 'Read replies aloud'), title: A.E('chat.readAloud', 'Read replies aloud'), onclick: (e) => { talk = !talk; e.currentTarget.setAttribute('aria-pressed', String(talk)); A.toast(talk ? A.E('chat.readOn', 'Replies will be read aloud') : A.E('chat.readOff', 'Read aloud off')); if (!talk && window.speechSynthesis) speechSynthesis.cancel(); } }, svg(IC.speaker)),
        h('button', { type: 'button', class: 'tbtn', 'aria-label': T('chat.close'), onclick: close }, svg(IC.x))),
      h('div', { class: 'chatlang' }, A.LANGS.filter((l) => l.g === 1).slice(0, 8).map((l) => h('button', { type: 'button', class: 'lchip' + (st().lang === l.c ? ' on' : ''), lang: l.c, onclick: () => say(l.c === 'ur' ? 'السلام علیکم' : l.c === 'bn' ? 'আসসালামু আলাইকুম' : l.c === 'en' ? 'Salaam' : 'Salaam', true) }, l.f ? h('img', { src: 'flags/' + l.f + '.svg', alt: '' }) : null, h('span', { dir: l.rtl ? 'rtl' : 'ltr' }, l.n))), h('span', { class: 'lmore' }, '+' + Math.max(0, A.LANGS.length - 8))),
      box, chipsEl,
      h('form', { class: 'chatf', onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v || busy) return; input.value = ''; say(v); } },
        h('button', { type: 'button', class: 'camb', 'aria-label': A.E('chat.photo', 'Photo of a list'), title: A.E('chat.photo', 'Photo of a list'), onclick: () => fileIn.click() }, h('span', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>', style: 'display:contents' }), h('span', { class: 'camt' }, A.E('chat.photo', 'Photo of a list'))),
        input, fileIn, micBtn(), h('button', { type: 'submit', 'aria-label': T('chat.send') }, h('span', { html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', style: 'display:contents' }))),
      h('p', { class: 'chatnote' }, A.E('chat.note', 'AI assistant · prices and stock come from the Nasons shop. A person can take over any time.')));
    drawAll();
  }
  function quick() {
    chipsEl.textContent = '';
    const E = A.E; const Q = [['💷 ' + E('chat.c.prices', 'Prices'), E('chat.q.prices', 'Prices of chicken and lamb')], ['🕒 ' + E('chat.c.slots', 'Slots'), E('chat.q.slots', 'Next collection slot')], ['📦 ' + E('chat.c.order', 'My order'), E('chat.q.order', 'Where is my order')], ['🔁 ' + E('chat.c.reorder', 'Reorder'), E('chat.q.reorder', 'Reorder my usual')], ['🍛 ' + E('chat.c.biryani', 'Biryani for 8'), E('chat.q.biryani', 'Chicken biryani for 8')], ['💳 ' + E('chat.c.pay3', 'Pay in 3'), E('chat.q.pay3', 'Can I pay in 3?')], ['🙋 ' + E('chat.c.person', 'Talk to a person'), E('chat.q.person', 'Talk to a person')]];
    Q.forEach(([l, q], i) => chipsEl.append(h('button', { type: 'button', class: 'chip' + (i === 6 ? ' human' : ''), style: 'animation-delay:' + i * 40 + 'ms', onclick: () => say(q) }, l)));
  }

  /* ---------- rendering ---------- */
  function drawAll() { box.textContent = ''; msgs().forEach((m) => box.append(node(m))); if (!msgs().length) welcome(); quick(); scroll(); }
  function scroll() { requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; }); }
  function node(m) {
    const w = h('div', { class: 'mrow ' + (m.from === 'me' ? 'me' : 'bot') });
    if (m.thumb) w.append(h('img', { class: 'msg me mimg', src: m.thumb, alt: A.E('chat.listAlt', 'Your shopping list photo') }));
    if (m.t) { const b = h('div', { class: 'msg ' + (m.from === 'me' ? 'me' : 'bot'), dir: 'auto' }); b.append(rich(m.t)); w.append(b); }
    if (m.cards && m.cards.length) w.append(cardsRow(m.cards));
    if (m.dish) w.append(dishCard(m.dish));
    if (m.cook && window.NFCook) { const ck = NFCook.chatCard(m.cook); if (ck) w.append(ck); }
    if (m.list) w.append(listCard(m.list));
    if (m.order) w.append(orderCard(m.order));
    if (m.handoff) w.append(handoffCard());
    if (m.ask) w.append(h('div', { class: 'qr2 inl' }, m.ask.map(([l, q]) => h('button', { type: 'button', class: 'chip', onclick: () => say(q) }, l))));
    return w;
  }
  function cardsRow(items) {
    return h('div', { class: 'ccards' }, items.map((it) => {
      const id = typeof it === 'string' ? it : it.id; const p = P(id); if (!p) return null;
      const o = Object.assign(A.defOpts(p), it.o || {}); const qty = it.qty || 1;
      return h('div', { class: 'ccard' },
        h('a', { class: 'cpim', href: '#/p/' + id, onclick: () => { if (innerWidth < 960) close(); } }, A.pimg(p)),
        h('b', null, N(p)), h('small', null, p.unit === 'kg' ? A.describe(p, o) : A.priceLabel(p).u || p.sub),
        h('div', { class: 'row', style: 'justify-content:space-between;margin-top:auto;gap:6px' }, h('b', { class: 'num' }, money(A.unitPrice(p, o) * qty)),
          h('button', { type: 'button', class: 'plus', 'aria-label': T('p.add') + ': ' + N(p), onclick: (e) => { A.addLine(id, qty, o, { chat: 1 }); A.fly(e.currentTarget, p); e.currentTarget.classList.add('done'); } }, svg(IC.plus))));
    }));
  }
  function dishCard(d) {
    const r = NF.RECIPES.find((x) => x.id === d.id); if (!r) return null;
    let n = d.n || r.serves;
    const c = h('div', { class: 'dish' });
    const draw = () => {
      c.textContent = '';
      const lines = A.scaleRecipe(r, n); const tot = lines.reduce((a, l) => a + A.unitPrice(P(l.id), l.o) * l.qty, 0);
      c.append(h('div', { class: 'dimg' }, r.img ? h('img', { src: 'img/' + r.img + '.webp', alt: '' }) : h('span', { html: window.NFI.ILL[r.ill](), style: 'display:contents' })),
        h('div', { class: 'db' }, h('div', { class: 'row', style: 'justify-content:space-between;gap:8px' }, h('b', { class: 'h', style: 'font-size:1.3rem' }, N(r)),
          h('div', { class: 'step sm' }, h('button', { type: 'button', 'aria-label': T('p.less'), onclick: () => { n = Math.max(1, n - 1); draw(); } }, '−'), h('b', { class: 'num' }, n), h('button', { type: 'button', 'aria-label': T('p.moreq'), onclick: () => { n++; draw(); } }, '+'))),
          h('small', { class: 'mut' }, T('k.serves', { n }) + ' · ' + (r.mins >= 60 ? T('gen.hrs', { n: Math.round(r.mins / 60) }) : T('gen.mins', { n: r.mins }))),
          h('ul', null, lines.map((l) => h('li', null, h('span', null, (l.qty > 1 ? l.qty + ' × ' : '') + N(P(l.id)) + (P(l.id).unit === 'kg' ? ' · ' + A.describe(P(l.id), l.o).split(' · ').slice(0, 2).join(' · ') : '')), h('b', { class: 'num' }, money(A.unitPrice(P(l.id), l.o) * l.qty))))),
          h('button', { type: 'button', class: 'btn sm', style: 'width:100%;margin-top:8px', onclick: (e) => { lines.forEach((l) => A.addLine(l.id, l.qty, l.o, { quiet: true, chat: 1 })); A.fly(e.currentTarget, P(lines[0].id)); A.toast(T('k.addedAll', { n: lines.length, p: n })); e.currentTarget.textContent = '✓ ' + T('gen.added'); } }, T('k.addAll', { x: money(tot) })),
          h('a', { class: 'lnk', href: '#/cook/' + r.id + '?n=' + n, style: 'font-size:.85rem', onclick: () => { if (innerWidth < 960) close(); } }, T('k.steps') + ' →')));
    };
    draw(); return c;
  }
  function listCard(items) {
    const tot = items.reduce((a, it) => a + A.unitPrice(P(it.id), Object.assign(A.defOpts(P(it.id)), it.o || {})) * (it.qty || 1), 0);
    return h('div', null, cardsRow(items), h('button', { type: 'button', class: 'btn sm addall', onclick: (e) => { items.forEach((it) => A.addLine(it.id, it.qty || 1, it.o, { quiet: true, chat: 1 })); A.toast(T('gen.added') + ' · ' + items.length); e.currentTarget.textContent = '✓ ' + T('gen.added'); A.badge(true); } }, A.E('chat.addAll', 'Add all · {x}', { x: money(tot) })));
  }
  function orderCard(n) {
    const o = st().orders.find((x) => x.n === n); if (!o) return null;
    const age = (Date.now() - o.at) / 1000; const stage = age > 16 ? 2 : age > 6 ? 1 : 0;
    const k = ['received', 'cut', 'ready'][stage];
    return h('div', { class: 'ocard' },
      h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', null, T('o.title', { n: o.n })), h('span', { class: 'tag' + (stage === 2 ? '' : ' pink') }, T('st.' + k))),
      h('div', { class: 'prog', style: 'margin-top:10px' }, [0, 1, 2].map((i) => h('i', { class: i < stage || stage === 2 ? 'on' : i === stage ? 'now' : '' }))),
      h('small', { class: 'mut', style: 'display:block;margin-top:8px' }, o.day + ' · ' + o.slot.replace('-', '–') + ' · ' + o.code),
      h('div', { class: 'grid3', style: 'margin-top:10px' },
        h('a', { class: 'chip', href: '#/order/' + o.n, onclick: () => { if (innerWidth < 960) close(); } }, T('o.track')),
        h('button', { type: 'button', class: 'chip', disabled: stage > 0 || null, onclick: () => changeSlot(o) }, A.E('chat.changeSlot', 'Change slot')),
        h('button', { type: 'button', class: 'chip', onclick: () => A.receipt(o) }, A.E('x.receipt', 'Receipt')),
        h('button', { type: 'button', class: 'chip', onclick: () => A.problem(o) }, A.E('chat.problem', 'Problem?')),
        h('button', { type: 'button', class: 'chip', disabled: stage > 0 || null, onclick: () => { A.go('#/shop'); if (innerWidth < 960) close(); A.toast(A.E('chat.addJoin', 'Add items, they’ll join order #{n}', { n: o.n })); } }, A.E('chat.addItems', 'Add items'))));
  }
  function changeSlot(o) {
    const ss = ['11:00', '12:00', '14:00', '16:00', '17:00'];
    push({ from: 'bot', t: A.E('chat.pickTime', 'Pick a new time for order **#{n}**:', { n: o.n }), ask: ss.map((s) => [s, 'Move my order to ' + s]) });
  }
  function handoffCard() {
    const S = st();
    const lines = msgs().filter((m) => m.t).slice(-8).map((m) => (m.from === 'me' ? 'Me: ' : 'Assistant: ') + m.t.replace(/\*\*/g, '')).join('\n');
    const bask = S.basket.length ? '\nBasket: ' + S.basket.map((l) => l.qty + '× ' + P(l.id).en).join(', ') : '';
    const ord = S.orders[0] ? '\nLast order: #' + S.orders[0].n : '';
    const text = 'Salaam Nasons, I was chatting with the assistant on the app.\n' + lines + bask + ord;
    const name = h('input', { class: 'inp', placeholder: T('tk.name'), autocomplete: 'given-name' });
    const ph = h('input', { class: 'inp', placeholder: T('tk.phone'), type: 'tel', autocomplete: 'tel' });
    const tk = h('form', { class: 'tkt', hidden: true, onsubmit: (e) => { e.preventDefault(); if (!name.value.trim() || ph.value.replace(/\D/g, '').length < 10) return A.toast(T('c.need', { x: T('tk.phone').toLowerCase() })); const ref = 'NF-' + Math.floor(1000 + Math.random() * 9000); push({ from: 'bot', t: T('tk.done', { r: ref }) + '\n' + T('tk.doneL', { n: name.value.trim() }) }); } }, name, ph, h('button', { type: 'submit', class: 'btn sm', style: 'width:100%' }, T('tk.send')));
    return h('div', { class: 'ocard' },
      h('a', { class: 'btn sm wa', href: 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener' }, h('span', { html: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2s-1 .3-3.4-.7c-2.9-1.1-4.7-4.1-4.8-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.5.4.1.1.1.6-.1 1.2z"/></svg>', style: 'display:contents' }), A.E('chat.waTeam', 'WhatsApp the team')),
      h('small', { class: 'mut', style: 'display:block;margin-top:6px' }, A.E('chat.waNote', 'Opens WhatsApp with this chat summed up. Open 9am–7pm, we usually reply within 15 minutes.')),
      h('button', { type: 'button', class: 'lnk', onclick: (e) => { tk.hidden = false; e.currentTarget.remove(); name.focus(); } }, tl(S_lang(), 'ticket') + ' →'), tk);
  }
  function push(m) { msgs().push(m); if (msgs().length > 60) msgs().splice(0, msgs().length - 60); A.save(); const n = node(m); box.append(n); scroll(); return n; }
  function typing() { const t = h('div', { class: 'mrow bot' }, h('div', { class: 'msg bot typing', 'aria-label': 'typing' }, h('i'), h('i'), h('i'))); box.append(t); scroll(); return t; }
  function welcome() { const lg = S_lang(); const n = node({ from: 'bot', t: tl(lg, 'hello') }); box.append(n); }

  /* ---------- talking ---------- */
  async function say(text, langOnly) {
    if (busy) return;
    push({ from: 'me', t: text });
    busy = true; const ty = typing();
    let reply = null;
    // free layer first; the AI only for what it can't do (needsAI) or open-ended questions
    let u = null; try { u = window.NasU ? NasU.understand(text) : null; } catch (e) {}
    // recipes: "what can I make", a dish name, "biryani for 10" → a card from the recipe book (or the AI chef)
    if (!(u && u.lines && u.lines.length > 1) && window.NFCook) { try { const ck = NFCook.chatReply(text); if (ck) { await wait(450); ty.remove(); busy = false; push({ from: 'bot', t: ck.t, cook: ck.cook }); speak(ck.t); return; } } catch (e) {} }
    const openEnded = !u || u.needsAI || /\b(why|recommend|suggest|best|difference|which is better|how do i|how to)\b/i.test(text);
    if (live && openEnded) { try { reply = await askLive(text); } catch (e) { reply = null; } }
    if (!reply && u && u.lines && u.lines.length > 1) { await wait(500); reply = { t: tl(lang(text), 'found'), list: u.lines.map(lineItem).filter(Boolean) }; const unsure = u.lines.find((l) => !l.sure && l.options.length > 1); if (unsure) reply = [reply, { t: tl(lang(text), 'meant', { x: unsure.options.map((o) => o.name).join(' / ') }), ask: unsure.options.slice(0, 3).map((o) => [o.name, o.name]) }]; }
    if (!reply) { await wait(550 + Math.min(900, text.length * 12)); reply = scripted(text); }
    ty.remove(); busy = false;
    [].concat(reply).forEach((m) => { push(Object.assign({ from: 'bot' }, m)); speak(m.t); });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function lineItem(l) {
    const p = P(l.id); if (!p) return null;
    if (p.unit === 'kg') return { id: p.id, qty: 1, o: { w: l.qty && l.unit !== 'pack' ? l.qty : (A.defOpts(p).w || 1) } };
    if (p.sizesEach && l.unit === 'kg' && l.qty) { const sz = p.sizesEach.find((x) => +x.k >= l.qty); return { id: p.id, qty: 1, o: sz ? { size: sz.k } : {} }; }
    return { id: p.id, qty: l.qty && l.unit !== 'kg' ? Math.max(1, Math.round(l.qty)) : 1 };
  }

  function scripted(text) {
    const lg = lang(text); const f = A.fold(text); const S = st();
    const has = (re) => re.test(f);
    if (has(/^(move my order to) (\d\d:\d\d)/)) { const s = f.match(/(\d\d:\d\d)/)[1]; const o = S.orders[0]; if (o) { o.slot = s; A.save(); } return { t: A.E('chat.moved', 'Done ✅ Order **#{n}** is now **{s}**. We’ll text you when it’s ready.', { n: o ? o.n : '', s }) }; }
    if (has(/\b(person|human|staff|someone|agent|banda|insaan|team|whatsapp|call me|manager)\b/) || /মানুষ|انسان|بندہ/.test(text)) return { t: tl(lg, 'person'), handoff: 1 };
    if (has(/\b(thanks|thank you|shukriya|jazakallah|jzk|cheers|ty)\b/) || /شکریہ|ধন্যবাদ/.test(text)) return { t: tl(lg, 'thanks') };
    if (has(/\b(salam|salaam|slm|assalam|aoa|asalam|asalamualaikum|hi|hello|hey)\b/) || /السلام|سلام|আসসালাম|সালাম/.test(text)) return { t: tl(lg, f.includes('sal') || /سلام|সালাম/.test(text) ? 'hi' : 'hello') };
    if (has(/\b(pay in 3|klarna|clearpay|instal|installment|qist|kisti|split|later)\b/) || /قسط|কিস্তি/.test(text)) return { t: tl(lg, 'pay3') };
    if (has(/\b(reorder|usual|same again|again|dobara|repeat)\b/)) {
      const o = S.orders[0]; if (!o) return { t: tl(lg, 'noorder'), ask: [['🍛 Biryani for 6', 'Biryani for 6'], ['🍗 Chicken', 'Chicken prices']] };
      return { t: tl(lg, 'reorder'), list: o.lines.map((l) => ({ id: l.id, qty: l.qty, o: l.o })) };
    }
    if (has(/\b(order|track|status|where is|kahan|kidhar|ready)\b/) && !has(/\b(how|can i|want to)\b/)) {
      const o = S.orders[0]; if (!o) return { t: tl(lg, 'noorder') };
      const age = (Date.now() - o.at) / 1000; const k = age > 16 ? 'ready' : age > 6 ? 'cut' : 'received';
      return { t: tl(lg, 'order', { o: o.n, s: T('o.h.' + k), when: o.day + ' ' + o.slot.replace('-', '–') }) + (k !== 'ready' ? '\n' + tl(lg, 'cut', { c: A.E('chat.cutoff', '8pm the night before') }) : ''), order: o.n };
    }
    if (has(/\b(halal|certif|zabiha|hand slaughter|stun)\b/) || /حلال|হালাল/.test(text)) return { t: tl(lg, 'halal'), ask: [['🙋 ' + A.E('chat.askButcher', 'Ask a butcher'), 'Talk to a person']] };
    const R = A.findProducts(text);
    if (has(/\b(allerg|gluten|nut|milk|dairy|mustard|celery|sesame|egg)\w*/)) {
      const p = R.list[0] && R.list[0].p; if (!p) return { t: tl(lg, 'algAsk') };
      return { t: tl(lg, 'alg', { n: N(p), a: p.allergens && p.allergens.length ? T('al.contains', { x: p.allergens.join(', ') }) : (p.brand ? T('al.brand') : T('al.none')) }) + '\n⚠️ ' + A.E('chat.allergyWarn', 'Severe allergy? Please check with a butcher before you order.'), cards: [p.id], ask: [['🙋 ' + A.E('chat.askButcher', 'Ask a butcher'), 'Talk to a person']] };
    }
    if (has(/\b(slot|slots|time|times|open|opening|hours|close|closing|kab|when|timing)\b/)) { const m = S.mode === 'delivery' ? 'delivery' : 'collection'; const now = new Date(); const hh = Math.max(10, now.getHours() + 2); return { t: tl(lg, 'slots', { m, s: hh < 19 ? 'Today ' + hh + ':00' : 'Tomorrow 10:00' }) }; }
    if (has(/\b(deliver|delivery|postcode|bhej|ship|van)\b/) || /ڈیلیوری|ডেলিভারি/.test(text)) return { t: tl(lg, 'deliv') };
    // dish → recipe card, scaled to people
    const priceQ = has(/\b(price|prices|how much|kitna|kitne|koto|dam|cost|rate)\b/) || /دام|قیمت|কত|দাম/.test(text);
    const rc = priceQ && !A.peopleIn(text) ? null : A.findRecipe(text);
    if (rc && (rc.sure || has(/\b(for|people|log|jon|bande|make|making|cook|banana|recipe)\b/))) {
      const n = A.peopleIn(text) || rc.r.serves;
      if (!rc.sure) return { t: tl(lg, 'meant', { x: N(rc.r) }), ask: [[tl(lg, 'yes'), rc.r.en + ' for ' + n], [tl(lg, 'no'), 'Talk to a person']] };
      return { t: tl(lg, 'dish', { n }), dish: { id: rc.r.id, n } };
    }
    if (has(/\b(price|prices|how much|kitna|kitne|koto|dam|cost|rate)\b/) && !R.list.length) {
      return { t: tl(lg, 'found'), cards: ['whole-chicken', 'breast', 'thigh', 'seekh', 'beef-mince'].filter((id) => P(id)) };
    }
    /* fresh lamb is switched off for now (NF.OFF): say so and offer what we do have */
    if (NF.FRESH_LAMB_OFF && /\b(lamb|lam|mutton|muton|gosht|gosh|bakra|bakre|chops?|chaa?np|chanp|boti|raan|ran|paya|paye|nalli|goat)\b|بکر|مٹن|گوشت|چانپ|بوٹی|پائے|ران/i.test(text) && !/seekh|sheekh|seek\b|kebab|kabab|سیخ/i.test(text)) {
      const urq = lg === 'ur' || lg === 'pot' || lg === 'pa-PK';
      return { t: urq ? 'ابھی تازہ بکرے کا گوشت دستیاب نہیں ہے۔ ہمارے **فروزن لیمب سیخ کباب** موجود ہیں، یا **چکن سالن کٹ** سے مزیدار سالن بنتا ہے۔' : 'We don’t have **fresh lamb** right now, sorry. We do have **frozen lamb seekh kebabs** (great in a seekh kebab curry), or **chicken curry cut** makes a lovely curry.', cards: ['seekh', 'whole-chicken', 'thigh'].filter((id) => P(id)), ask: [['Seekh kebab curry', 'seekh kebab curry'], ['Chicken curry', 'chicken curry for 4']] };
    }
    if (R.list.length) {
      const top = R.list.slice(0, 5).map((x) => x.p);
      const qty = (f.match(/(\d+(?:\.\d)?)\s*(kg|kilo|killo|k)\b/) || [])[1];
      if (R.list[0].score < .55 && !priceQ) return { t: tl(lg, 'meant', { x: N(top[0]) }), ask: [[tl(lg, 'yes'), N(top[0]).toString() === top[0].en ? top[0].en : top[0].en], [tl(lg, 'no'), 'Talk to a person']], cards: top.slice(0, 3).map((p) => p.id) };
      const p = top[0]; const o = qty && p.unit === 'kg' ? { w: +qty } : undefined;
      const pr = money(A.unitPrice(p, Object.assign(A.defOpts(p), o || {})));
      const head = (priceQ || qty) ? tl(lg, 'price', { n: N(p) + (o ? ' ' + o.w + 'kg' : (p.unit === 'kg' ? ' (1kg)' : '')), p: pr }) + (R.meant ? '' : '') : tl(lg, 'found');
      const when = /\b(kal|tomorrow|tmrw|tmr|tomoro)\b/.test(f) || /কাল|کل/.test(text) ? '\n' + tl(lg, 'slots', { m: st().mode === 'delivery' ? 'delivery' : 'collection', s: 'Tomorrow 10:00' }).split('. ')[0] + '.' : '';
      return { t: (R.meant ? tl(lg, 'meant', { x: R.meant }) + '\n' : '') + head + when, cards: [o ? { id: p.id, o } : p.id, ...top.slice(1, 4).map((x) => x.id)] };
    }
    return { t: tl(lg, 'nothing'), ask: [['🍗 Chicken', 'chicken'], ['🍢 Seekh kebabs', 'seekh kebabs'], ['🍛 Biryani for 6', 'biryani for 6'], ['🙋 Talk to a person', 'Talk to a person']] };
  }

  /* ---------- live AI (server) ---------- */
  function context() {
    const S = st();
    const cat = NF.PRODUCTS.map((p) => `${p.id} | ${p.en} | ${A.priceLabel(p).p}${p.unit === 'kg' ? '/kg' : ''} | ${p.cat} | ${(p.tags || '').slice(0, 60)} | allergens: ${p.allergens && p.allergens.length ? p.allergens.join(', ') : (p.brand ? 'see label' : 'none')}`).join('\n');
    const dishes = NF.RECIPES.map((r) => `${r.id}: ${r.en}, serves ${r.serves}: ${r.items.map((i) => i[0]).join(', ')}`).join('\n');
    const bask = S.basket.map((l) => `${l.qty} x ${l.id} (${A.describe(P(l.id), l.o)})`).join('; ') || 'empty';
    const ord = S.orders[0] ? `#${S.orders[0].n} ${S.orders[0].day} ${S.orders[0].slot}` : 'none';
    // ctxStatic is the same for every message, so the server can cache it (prompt caching); context is the small changing part
    return { ctxStatic: `Delivery £3.49, free over £35, min £20, LU1–LU5. Open 9am–7pm. Cut-off for changes 8pm the night before.\nCatalogue (id | name | demo price | category | tags | allergens):\n${cat}\nDishes:\n${dishes}`.slice(0, 21500),
      context: `Language chosen: ${S.lang}. Mode: ${S.mode}.\nBasket: ${bask}\nLast order: ${ord}`.slice(0, 2000) };
  }
  async function askLive(text, images) {
    const hist = msgs().filter((m) => m.t).slice(-12).map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', text: m.t }));
    const r = await fetch(API + '?a=chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ mode: 'retail', messages: hist, images: images || undefined }, context())) });
    if (!r.ok) return null;
    const j = await r.json(); if (!j.text) return null;
    return parseLive(j.text);
  }
  function parseLive(txt) {
    const out = { t: '' }; const cards = []; const adds = [];
    txt.split('\n').forEach((line) => {
      const m1 = line.match(/^\s*PRODUCTS:\s*(.+)$/i); const m2 = line.match(/^\s*ADD:\s*([\w-]+)\s*[x×]\s*([\d.]+)/i);
      if (m1) m1[1].split(/[,\s]+/).filter((id) => P(id)).forEach((id) => cards.push(id));
      else if (m2 && P(m2[1])) { const p = P(m2[1]); const q = +m2[2]; adds.push(p.unit === 'kg' ? { id: p.id, qty: 1, o: { w: q } } : { id: p.id, qty: Math.max(1, Math.round(q)) }); }
      else out.t += line + '\n';
    });
    out.t = out.t.trim();
    if (adds.length) out.list = adds; else if (cards.length) out.cards = cards;
    return out;
  }

  /* ---------- photo of a shopping list ---------- */
  function shrink(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const big = c.toDataURL('image/jpeg', .8); const t = document.createElement('canvas'); const k2 = 240 / Math.max(c.width, c.height); t.width = c.width * k2; t.height = c.height * k2; t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); res({ big, thumb: t.toDataURL('image/jpeg', .7) }); }; im.onerror = rej; im.src = fr.result; };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  async function photo(file) {
    if (busy) return;
    let img; try { img = await shrink(file); } catch (e) { return A.toast(A.E('chat.photoErr', 'Couldn’t open that photo')); }
    push({ from: 'me', thumb: img.thumb, t: '' });
    busy = true; const ty = typing(); let reply = null;
    if (live) { try { reply = await askLive('Here is a photo of my shopping list. Read each line, match it to products with quantities (ADD lines), and ask about any unclear line.', [img.big]); } catch (e) { reply = null; } }
    if (!reply) {
      await wait(1500);
      const lg = S_lang();
      reply = [{ t: tl(lg, 'photo') + '\n• 2kg chicken curry cut\n• 1kg chicken breast\n• 12 seekh kebab\n• 5kg sella rice\n• onions', list: [{ id: 'whole-chicken', qty: 2, o: { cut: 'curry' } }, { id: 'breast', qty: 1, o: { w: 1 } }, { id: 'seekh', qty: 1 }, { id: 'rice-5', qty: 1 }, { id: 'onions', qty: 1 }] },
        { t: tl(lg, 'unclear', { x: 'tikka 1', a: 'Chicken tikka boti 1kg', b: 'Tandoori leg quarters 1kg' }), ask: [['Tikka boti', 'chicken tikka 1kg'], ['Tandoori legs', 'tandoori leg 1kg']] }];
    }
    ty.remove(); busy = false;
    [].concat(reply).forEach((m) => push(Object.assign({ from: 'bot' }, m)));
  }

  /* ---------- open / close ---------- */
  let lastF;
  function openChat(q) {
    if (!booted) { build(); booted = true; }
    lastF = document.activeElement;
    W.hidden = false; requestAnimationFrame(() => W.classList.add('on'));
    document.body.classList.add('chat'); open = true;
    if (innerWidth < 960) document.body.style.overflow = 'hidden';
    setTimeout(() => (q ? say(q) : input.focus({ preventScroll: true })), 380);
    scroll();
  }
  function close() {
    W.classList.remove('on'); document.body.classList.remove('chat'); document.body.style.overflow = ''; open = false;
    setTimeout(() => { if (!open) W.hidden = true; }, 420);
    lastF && lastF.focus && lastF.focus({ preventScroll: true });
  }
  // live mode only on the real site
  if (/(^|\.)smrgraphics\.co\.uk$/.test(location.hostname)) {
    fetch(API + '?a=ping').then((r) => r.json()).then((j) => { live = !!(j.ai && j.withinCap); }).catch(() => {});
  }
  function photoPick() { openChat(); setTimeout(() => fileIn.click(), 420); }
  window.NFChat = { photo: photoPick, open: openChat, close, isOpen: () => open, reset: () => { if (booted) drawAll(); }, say, isLive: () => live };
})();

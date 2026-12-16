/* Nasons Assistant — trade chat.
   DEMO: everything below runs in the browser with fuzzy matching and a small
   roman Urdu / Punjabi / Hindi glossary. In the live app askAssistant() will send
   the message (plus the account context) to Nasons' server, which calls the real AI
   service and returns the same {text, chips, ops} shape. The AI key stays on the
   server and is never sent to the browser. */
(function () {
  'use strict';

  /* ---------- language ---------- */
  var ROMAN = ['hai','hain','ho','gaye','gaya','gayi','kal','aaj','subah','sham','raat','bhej','bhejo','bhejna','chahiye','chaiye','kitna','kitne','kya','kyun','nahi','nai','mujhe','humain','hamein','karo','kardo','kar','dena','dedo','dabba','dabbe','peti','wala','wale','bhai','yaar','kab','kahan','kidhar','paisa','paise','baqi','khatam','hogaye','hoga','aayega','aaega','abhi','jaldi','thoda','zyada','aur','bhi','sirf','mera','meri','mere','apna','batao','bata','shukriya','salam','assalam','theek','acha','accha','ji','haan','nahin','tak','se','ka','ki','ke','ko','pe','par','wapas','hatao','nikal','nikalo','rate','bhaav','pakana','pakao','kitni','der','tez'];
  function detectLang(t) {
    if (/[؀-ۿ]/.test(t)) return 'ur';
    if (/[ঀ-৿]/.test(t)) return 'other';
    if (/[਀-੿ऀ-ॿ]/.test(t)) return 'other';
    if (/[ąćęłńóśźż]/i.test(t) || /\b(prosz[eę]|dzie[nń] dobry|skrzyd)/i.test(t)) return 'other';
    var w = tok(t), hits = 0;
    w.forEach(function (x) { if (ROMAN.indexOf(x) > -1) hits++; });
    return hits >= 2 || (hits === 1 && w.length <= 3) ? 'ru' : 'en';
  }

  function tok(t) {
    return t.toLowerCase().replace(/[’']/g, '').replace(/([0-9])([a-z])/g, '$1 $2').replace(/[^a-z0-9؀-ۿ ]+/g, ' ').split(/\s+/).filter(Boolean);
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function near(w, list) {
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (w === a) return true;
      if (w.length >= 4 && a.length >= 4) {
        var lim = a.length >= 7 ? 2 : 1;
        if (lev(w, a) <= lim) return true;
      }
    }
    return false;
  }
  function has(words, list) { return words.some(function (w) { return near(w, list); }); }
  function hasExact(words, list) { return words.some(function (w) { return list.indexOf(w) > -1; }); }

  /* ---------- products ---------- */
  var ALIAS = {
    breast: ['breast','breasts','brest','brests','fillet','fillets','filet','filets','fillit','seena','sina'],
    wings: ['wing','wings','wngs','wingz','winds','pankh','pankhe','hotwings','ceekays','ceekay'],
    eightway: ['8way','eightway'],
    whole: ['whole','birds','bird','murgi','murga','murghi','chicken'],
    fourway: ['4way','fourway','quarters','quarter'],
    minifillet: ['mini','minis','strips','strip','tenders'],
    pola: ['pola','polo'],
    nuggets: ['nugget','nuggets','nugets'],
    doner: ['doner','donner','donar','doneer','cone','fakir'],
    seekh: ['seekh','sheekh','sheek','seek','seikh','kabab','kebab','kebabs','kababs'],
    cheeseburgers: ['cheeseburger','cheeseburgers'],
    burgers: ['burger','burgers','burgr','patty','patties'],
    fries: ['fries','chips','chip','fry','frys','mccain','mcain','mccains','aloo'],
    rice: ['rice','chawal','chawel','basmati'],
    oil: ['oil','tel','ktc'],
    perihot: ['sauce','sauces','peri','perri','piri','hot'],
    garlicmayo: ['mayo','mayonnaise','wernsing'],
    breading: ['breading','sfc','coating'],
    box: ['packaging','boxes','fc1'],
    buns: ['bun','buns','bread','americana'],
    wraps: ['wrap','wraps','tortilla','roti'],
    cheese: ['cheese','slices','kerrymaid'],
    cans: ['coke','cola','cans','drinks','drink','soda'],
    water: ['water','paani','pani','saka'],
    deepio: ['deepio','degreaser'],
    bluerolls: ['blue','rolls','roll']
  };
  var MULTI = [ [/8[\s-]?way|eight[\s-]?way|aath/i, 'eightway'], [/4[\s-]?way|four[\s-]?way/i, 'fourway'], [/mini[\s-]?fillet/i, 'minifillet'],
    [/peri[\s-]?peri wings|marinated wings|peri wings/i, 'periwings'], [/lemon (and|&|n) herb|lemon herb/i, 'lemonherb'], [/mild/i, 'perimild'],
    [/(fillets?|filets?)\s*(200|230)|200\s*[-–]?\s*230/i, 'fil200'], [/(fillets?|filets?)\s*(140|170)|140\s*[-–]?\s*170/i, 'fil140'], [/extra hot/i, 'extrahot'], [/burger box|fc0/i, 'fc0'], [/fc3/i, 'fc3'], [/chicken seekh|chicken seek|chicken kebab/i, 'cseekh'], [/sure ?crisp/i, 'surecrisp'], [/lamb weston|9x9/i, 'lw99'], [/cheese ?burger/i, 'cheeseburgers'], [/pizza cheese/i, 'pizzacheese'], [/pepe.?s? (marinated )?(flat )?wings/i, 'periwings'], [/inner fillet/i, 'pinner'], [/chicken box|crispy box|boxes of 250|packaging/i, 'box'], [/dip pot|dips/i, 'dippots'] ];
  var UNIT = ['case','cases','cs','ctn','carton','cartons','box','boxes','dabba','dabbe','dibba','peti','pack','packs','tub','tubs','bag','bags','sack','pcs','qty','x'];
  var NUM = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, twelve:12, twenty:20, ek:1, teen:3, tin:3, char:4, chaar:4, panch:5, paanch:5, chhe:6, che:6, saat:7, aath:8, nau:9, das:10, bara:12 };

  var FUZZY = {};
  function findProducts(text, words) {
    var found = [];
    MULTI.forEach(function (m) { if (m[0].test(text) && found.indexOf(m[1]) < 0) found.push(m[1]); });
    var IDS = Object.keys(ALIAS);
    function best(w) {
      var hit = null, bd = 9;
      IDS.forEach(function (id) { if (ALIAS[id].indexOf(w) > -1 && bd > 0) { hit = id; bd = 0; } });
      if (hit || w.length < 4) return hit;
      IDS.forEach(function (id) { ALIAS[id].forEach(function (a) {
        if (a.length < 4) return;
        var d = lev(w, a), lim = a.length >= 7 ? 2 : 1;
        if (d <= lim && d < bd) { bd = d; hit = id; }
      }); });
      if (hit) FUZZY[hit] = w;
      return hit;
    }
    words.forEach(function (w, i) {
      var id = best(w);
      if (!id || found.indexOf(id) > -1) return;
      if (id === 'whole' && w === 'chicken') return;
      if (id === 'perihot' && (found.indexOf('periwings') > -1 || found.indexOf('perimild') > -1 || found.indexOf('extrahot') > -1 || found.indexOf('lemonherb') > -1)) return;
      if (id === 'perihot' && w === 'peri' && words[i + 1] && best(words[i + 1]) === 'wings') return;
      found.push(id);
    });
    if (found.indexOf('periwings') > -1) found = found.filter(function (x) { return x !== 'wings'; });
    if (found.indexOf('fil200') > -1 || found.indexOf('fil140') > -1) found = found.filter(function (x) { return x !== 'breast'; });
    if (found.length > 1 && found.indexOf('box') > -1 && !/packaging|chicken box/i.test(text)) found = found.filter(function (x) { return x !== 'box'; });
    if (found.length === 0 && hasExact(words, ['chicken','murgi','murga','murghi'])) found.push('whole');
    return found;
  }

  /* quantity that belongs to each product: nearest number before it (or right after) */
  function qtyFor(words, pid) {
    var idx = -1;
    words.forEach(function (w, i) { if (idx < 0 && (near(w, ALIAS[pid] || []) || (pid === 'eightway' && /8way|eightway/.test(w)))) idx = i; });
    function num(i) {
      var w = words[i];
      if (w == null) return null;
      if (words[i + 1] === 'way' || /^\d+way$/.test(w)) return null;
      if (/^\d+$/.test(w)) return +w;
      if (NUM[w] != null) {
        // urdu "do" is also "give"; only "do" before a unit/product counts as 2
        return NUM[w];
      }
      if (w === 'do' || w === 'dou') { var n = words[i + 1]; if (n && (UNIT.indexOf(n) > -1 || Object.keys(ALIAS).some(function (k) { return near(n, ALIAS[k]); }))) return 2; }
      return null;
    }
    if (idx < 0) { for (var k = 0; k < words.length; k++) { var v = num(k); if (v != null && v < 200) return v; } return null; }
    for (var j = idx - 1; j >= Math.max(0, idx - 4); j--) { var q = num(j); if (q != null && q < 200) return q; }
    for (var m = idx + 1; m <= Math.min(words.length - 1, idx + 3); m++) { var q2 = num(m); if (q2 != null && q2 < 200) return q2; }
    return null;
  }

  /* ---------- reply text, per language ---------- */
  var T = {
    hi: { en: 'Hi {n}. I can check stock, change tomorrow’s order, track the van or find an invoice. What do you need?',
          ru: 'Walaikum salam {n}. Stock, order, van ya invoice, batao kya chahiye?',
          ur: 'وعلیکم السلام {n}۔ اسٹاک، آرڈر، وین یا انوائس، بتائیں کیا چاہیے؟' },
    added: { en: 'Done: {l} on {d}’s order. Order total now {t}.', ru: 'Ho gaya: {l} {d} ke order mein daal diya. Total ab {t}.', ur: 'ہو گیا: {l} {d} کے آرڈر میں شامل۔ کل رقم {t}۔' },
    removed: { en: 'Taken off: {l}.', ru: '{l} order se hata diya.', ur: '{l} آرڈر سے ہٹا دیا۔' },
    afterCut: { en: 'Cut-off for {d0} has passed, so this goes on the next van: {d}.', ru: '{d0} ka cut-off nikal gaya, yeh agli van pe jayega: {d}.', ur: '{d0} کا کٹ آف گزر گیا، یہ اگلی وین پر جائے گا: {d}۔' },
    dayNote: { en: 'Next van is {d} ({s}), not tomorrow.', ru: 'Agli van {d} ({s}) hai, kal nahi.', ur: 'اگلی وین {d} ({s}) ہے، کل نہیں۔' },
    short: { en: '{p} are short this week. Backup on the same van: {b}. Swap 1 case?', ru: '{p} is hafte kam hain. Same van pe backup: {b}. 1 case swap karun?', ur: '{p} اس ہفتے کم ہیں۔ اسی وین پر متبادل: {b}۔ ایک کیس بدل دوں؟' },
    inStock: { en: '{p}: in stock for {d}. Your price {pr} ({pk}).', ru: '{p} {d} ke liye stock mein hai. Aap ka rate {pr} ({pk}).', ur: '{p} {d} کے لیے اسٹاک میں ہے۔ آپ کا ریٹ {pr} ({pk})۔' },
    ranOut: { en: 'Ran out of {p}? I’ll put it on {d}’s van. Need it tonight? The locker on Wingate Rd has {lk}.', ru: '{p} khatam? {d} ki van pe daal deta hun. Aaj raat chahiye? Wingate Rd locker mein {lk} hai.', ur: '{p} ختم؟ {d} کی وین پر ڈال دیتا ہوں۔ آج رات چاہیے؟ ونگیٹ روڈ لاکر میں {lk} موجود ہے۔' },
    howMany: { en: 'How many cases of {p}?', ru: '{p} ke kitne case chahiye?', ur: '{p} کے کتنے کیس چاہییں؟' },
    which: { en: 'Which product do you mean? Try “3 cases breast” or tap one below.', ru: 'Kaun sa item? Jaise “3 case breast” likhein ya neeche se chunein.', ur: 'کون سا آئٹم؟ جیسے “3 کیس بریسٹ” لکھیں یا نیچے سے چنیں۔' },
    cutoff: { en: 'Order by 8pm for {d} ({s}). That’s {l} from now. You can edit until then.', ru: '{d} ({s}) ke liye 8 baje tak order karein. Abhi {l} baqi hain. Tab tak badal sakte hain.', ur: '{d} ({s}) کے لیے رات 8 بجے تک آرڈر کریں۔ ابھی {l} باقی ہیں۔' },
    van: { en: '🚐 {st}. {dr} · {v}. Van temperature {tp}.', ru: '{st}. {dr} · {v}. Van ka temperature {tp}.', ur: '{st}۔ {dr} · {v}۔ وین کا درجہ حرارت {tp}۔' },
    bal: { en: '£0.00 overdue. {o} on account, not due yet. Credit left: {c}.', ru: 'Koi baqaya nahi. {o} account pe hai, abhi due nahi. Credit baqi: {c}.', ur: 'کوئی بقایا نہیں۔ {o} اکاؤنٹ پر ہے، ابھی واجب نہیں۔ باقی کریڈٹ: {c}۔' },
    price: { en: '{p}: {pr} a case ({pk}), ex VAT. That’s {pu}.', ru: '{p}: {pr} ek case ({pk}), VAT ke baghair. Yani {pu}.', ur: '{p}: {pr} فی کیس ({pk})، وی اے ٹی کے بغیر۔ یعنی {pu}۔' },
    cook: { en: '{p}: store {s}. {c}, {co}. Prep: {pr}', ru: '{p}: {s} pe rakhein. {c}, {co}. Tayyari: {pr}', ur: '{p}: {s} پر رکھیں۔ {c}، {co}۔ تیاری: {pr}' },
    human: { en: 'I’ll pass this to Imran and the trade desk. Send it now?', ru: 'Yeh Imran aur trade desk ko bhej deta hun. Abhi bhejun?', ur: 'یہ عمران اور ٹریڈ ڈیسک کو بھیج دیتا ہوں۔ ابھی بھیجوں؟' },
    nohelp: { en: 'I’m not sure about that one. I can send it to the support desk and someone will reply.', ru: 'Is ka mujhe pakka nahi pata. Support desk ko bhej deta hun, woh jawab denge.', ur: 'مجھے اس کا یقین نہیں۔ سپورٹ ڈیسک کو بھیج دیتا ہوں، وہ جواب دیں گے۔' },
    thanks: { en: 'Any time. Anything else for {d}?', ru: 'Koi baat nahi. {d} ke liye aur kuch?', ur: 'کوئی بات نہیں۔ {d} کے لیے اور کچھ؟' },
    didMean: { en: 'Did you mean <b>{p}</b>? 🙂', ru: 'Aap ka matlab <b>{p}</b> hai? 🙂', ur: 'کیا آپ کا مطلب <b>{p}</b> ہے؟ 🙂' },
    halal: { en: 'Halal certificates and allergen details need a person to confirm, I won’t guess on those. I’ll pass it to Imran now.', ru: 'Halal certificate aur allergen ki baat Imran khud confirm karenge, main andaza nahi lagaunga. Unhein bhej dun?', ur: 'حلال سرٹیفکیٹ اور الرجی کی تفصیل عمران خود تصدیق کریں گے، میں اندازہ نہیں لگاؤں گا۔ انہیں بھیج دوں؟' },
    goes: { en: 'Need {g} with that? It’s {pr}.', ru: '{g} bhi chahiye? {pr} ka hai.', ur: 'ساتھ میں {g} بھی چاہیے؟ {pr} کا ہے۔' },
    special: { en: 'This week’s trade special: {p} at {pr} a case.', ru: 'Is hafte ka special: {p} sirf {pr} case.', ur: 'اس ہفتے کی خاص پیشکش: {p} صرف {pr} فی کیس۔' },
    edit: { en: 'You can change it until 8pm.', ru: '8 baje tak badal sakte hain.', ur: 'رات 8 بجے تک تبدیلی ہو سکتی ہے۔' },
    other: { en: '(I’ll reply in English for now. Urdu and roman Urdu work too.) ', ru: '', ur: '' }
  };
  var CH = {
    swap: { en: 'Swap 1 case', ru: '1 case swap', ur: 'ایک کیس بدلیں' },
    imran: { en: 'Talk to Imran', ru: 'Imran se baat', ur: 'عمران سے بات' },
    desk: { en: 'Send to the support desk', ru: 'Support desk ko bhejo', ur: 'سپورٹ ڈیسک کو بھیجیں' },
    undo: { en: 'Undo', ru: 'Wapas', ur: 'واپس' },
    review: { en: 'Review order', ru: 'Order dekhein', ur: 'آرڈر دیکھیں' },
    locker: { en: 'Reserve from locker', ru: 'Locker se lein', ur: 'لاکر سے لیں' },
    track: { en: 'Open tracking', ru: 'Van dekhein', ur: 'وین دیکھیں' },
    inv: { en: 'See invoices', ru: 'Invoice dekhein', ur: 'انوائس دیکھیں' },
    guide: { en: 'Full guide', ru: 'Poori guide', ur: 'پوری گائیڈ' },
    add1: { en: 'Add 1 case', ru: '1 case daalo', ur: 'ایک کیس ڈالیں' },
    no: { en: 'No thanks', ru: 'Nahi shukriya', ur: 'نہیں شکریہ' },
    yes: { en: 'Yes, add it', ru: 'Haan, daal do', ur: 'جی، ڈال دیں' },
    sto: { en: 'Make it weekly', ru: 'Har hafte', ur: 'ہر ہفتے' },
    send: { en: 'Yes, send it', ru: 'Haan, bhej do', ur: 'جی، بھیج دیں' }
  };
  var NAMES_UR = { breast: 'بریسٹ فلے', wings: 'ونگز', fries: 'فرائز', eightway: '8-وے چکن', drums: 'ڈرم اسٹکس', doner: 'ڈونر', box: 'باکس' };

  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
  function say(key, lang, o) { var L = lang === 'other' ? 'en' : lang; return fill(T[key][L] || T[key].en, o || {}); }
  function chip(key, lang, extra) { var L = lang === 'other' ? 'en' : lang; var c = { l: CH[key][L] || CH[key].en }; for (var k in extra) c[k] = extra[k]; return c; }
  function pname(p, lang) { return lang === 'ur' && NAMES_UR[p.id] ? NAMES_UR[p.id] : p.n; }

  /* ---------- main ---------- */
  window.askAssistant = function (text, ctx) {
    var lang = detectLang(text);
    var words = tok(text);
    var low = text.toLowerCase();
    var P = ctx.products;
    FUZZY = {};
    var found = findProducts(low, words);
    var out = { lang: lang, text: '', chips: [], ops: [] };
    var pre = lang === 'other' ? T.other.en : '';
    var dlv = ctx.next;

    function done(t) { out.text = pre + t; return out; }

    var wantHuman = has(words, ['imran','human','person','someone','manager','insaan','banda','support','complain','complaint','shikayat','call','phone','baat','agent','desk']) && !has(words, ['callme']);
    var greet = words.length <= 3 && hasExact(words, ['hi','hello','hey','salam','assalam','salaam','aoa','slm','assalamualaikum','asalam']);
    var thanks = words.length <= 4 && has(words, ['thanks','thank','shukriya','cheers','jazakallah','thx','ta']);
    var isCut = /\bcut[\s-]?off\b|\bdeadline\b|last order|kab tak|last time|what time.*order|order by/.test(low) && !/\b(4|8|four|eight)[\s-]?way/.test(low);
    var isVan = has(words, ['van','driver','eta','delivery','deliver','tracking','track','aayega','aaega','aaya','late','pahunch','kidhar','kahan']) && !found.length;
    var isMoney = has(words, ['invoice','invoices','balance','statement','owe','paisa','paise','baqi','bill','due','credit','payment','pay','account']);
    var isPrice = has(words, ['price','prices','rate','rates','cost','bhaav','bhav','kitne','kitna','much']) && found.length;
    var isCook = has(words, ['cook','cooking','temp','temperature','store','storage','fridge','freezer','marinate','prep','pakana','pakao','grill','fry','thaw','core','long','der','portion']) && found.length;
    var ranOut = /finish|khatam|khtm|ran out|run out|out of|nahi bacha|over ho|hogaye|ho gaye|ho gaya|ho gayi/.test(low) && found.length;
    var askStock = has(words, ['stock','available','short','shortage','milega','milenge','hai','have','got','left']) && found.length && !ranOut && !/\d/.test(low);
    var remove = /\b(remove|delete|cancel|hata|hatao|hatado|nikal|nikalo|no more|take off|minus)\b/.test(low) && found.length;
    var setTo = /\b(make it|change|total|set|only|sirf|kardo|kar do)\b/.test(low);
    var addMore = /\b(add|more|extra|aur|plus|another|bhi)\b/.test(low);
    var orderVerb = /\b(send|bhej|bhejo|bhejna|bhejdo|chahiye|chaiye|want|need|order|daal|dal|daalo|put|get|lagao|book|give|dedo|de do|deliver)\b/.test(low) || /\d/.test(low) || addMore || setTo;

    if (/halal|haram|hmc|hfa|certif|zabiha|zabeeha|stun|allerg|gluten|\bnuts?\b|sesame|celery|mustard|dairy|lactose|vegan/.test(low)) { out.chips = [chip('send', lang, { a: 'ticket', who: 'imran' }), chip('desk', lang, { a: 'ticket', who: 'desk' })]; return done(say('halal', lang)); }
    if (wantHuman && !found.length) { out.chips = [chip('send', lang, { a: 'ticket', who: 'imran' }), chip('desk', lang, { a: 'ticket', who: 'desk' }), chip('no', lang, { a: 'dismiss' })]; return done(say('human', lang)); }
    if (greet) { out.chips = [chip('track', lang, { a: 'go', r: 'deliveries' }), chip('review', lang, { a: 'go', r: 'order' })]; return done(say('hi', lang, { n: ctx.account.short })); }
    if (thanks) return done(say('thanks', lang, { d: dlv.day }));
    if (isCut) { out.chips = [chip('review', lang, { a: 'go', r: 'order' })]; return done(say('cutoff', lang, { d: dlv.day, s: dlv.slot, l: ctx.cutLeft })); }
    if (isMoney && !found.length) { out.chips = [chip('inv', lang, { a: 'go', r: 'invoices' })]; return done(say('bal', lang, { o: ctx.money(ctx.account.open), c: ctx.money(ctx.account.creditLeft) })); }
    if (isVan) { out.chips = [chip('track', lang, { a: 'go', r: 'deliveries' })]; return done(say('van', lang, { st: ctx.van.status, dr: 'Driver ' + ctx.van.driver, v: ctx.van.van, tp: ctx.van.temp })); }

    if (found.length) {
      var p = P[found[0]];
      if (isCook) {
        var cut = ctx.cuts.filter(function (c) { return c.id === p.id || (p.id === 'periwings' && c.id === 'wings') || (p.id === 'perifillet' && c.id === 'breast') || (p.id === 'cheeseburgers' && c.id === 'doner' && false); })[0];
        if (cut) { out.chips = [chip('guide', lang, { a: 'go', r: 'guides' })]; return done(say('cook', lang, { p: cut.n, s: cut.store, c: cut.cook, co: cut.core, pr: cut.prep })); }
      }
      if (isPrice && !orderVerb) {
        var pr = ctx.priceOf(p);
        var per = p.u === 'kg' ? ctx.money(pr / p.w) + '/kg' : p.u === 'l' ? ctx.money(pr / p.w) + '/L' : ctx.money(pr / p.w) + ' each';
        out.chips = [chip('add1', lang, { a: 'add', p: p.id, q: 1 })];
        return done(say('price', lang, { p: pname(p, lang), pr: ctx.money(pr), pk: p.d, pu: per }));
      }
      if (askStock || (p.short && /short|kam|available|stock|milega/.test(low))) {
        if (p.short) {
          var b = (ctx.backups[p.id] || []).map(function (id) { return '<b>' + P[id].n + '</b>'; }).join(' or ');
          out.chips = [chip('swap', lang, { a: 'swap', from: p.id, to: ctx.backups[p.id][0] }), chip('imran', lang, { a: 'ticket', who: 'imran' })];
          return done(say('short', lang, { p: pname(p, lang), b: b }));
        }
        out.chips = [chip('add1', lang, { a: 'add', p: p.id, q: 1 })];
        return done(say('inStock', lang, { p: pname(p, lang), d: dlv.day, pr: ctx.money(ctx.priceOf(p)), pk: p.d }));
      }
      if (remove) {
        found.forEach(function (id) { out.ops.push({ op: 'set', p: id, q: 0 }); });
        out.chips = [chip('undo', lang, { a: 'undo' }), chip('review', lang, { a: 'go', r: 'order' })];
        return done(say('removed', lang, { l: found.map(function (id) { return pname(P[id], lang); }).join(', ') }));
      }
      if (orderVerb || ranOut) {
        var lines = [], missing = [];
        found.forEach(function (id) {
          var q = qtyFor(words, id);
          if (q == null && ranOut) q = Math.max(1, ctx.usual[id] || 1);
          if (q == null) { missing.push(id); return; }
          out.ops.push({ op: setTo && !addMore ? 'set' : 'add', p: id, q: q });
          lines.push(q + ' × ' + pname(P[id], lang));
        });
        if (!lines.length && missing.length) {
          var m = P[missing[0]];
          out.chips = [1, 2, 3, 4].map(function (n) { return { l: n + (n === 1 ? ' case' : ' cases'), a: 'add', p: m.id, q: n }; });
          return done(say('howMany', lang, { p: pname(m, lang) }));
        }
        var fz = out.ops.filter(function (o) { return FUZZY[o.p]; })[0];
        if (fz) {
          var alts = Object.keys(P).filter(function (id) { return id !== fz.p && P[id].c === P[fz.p].c; }).slice(0, 2);
          out.chips = [chip('yes', lang, { a: 'add', p: fz.p, q: fz.q })].concat(alts.map(function (id) { return { l: P[id].n, a: 'add', p: id, q: fz.q }; }));
          out.ops = [];
          return done(say('didMean', lang, { p: fz.q + ' × ' + pname(P[fz.p], lang) }));
        }
        var tot = ctx.previewTotal(out.ops);
        var t = say('added', lang, { l: '<b>' + lines.join(', ') + '</b>', d: dlv.day, t: ctx.money(tot) });
        if (ctx.afterCut) t = say('afterCut', lang, { d0: ctx.afterCut, d: dlv.day }) + ' ' + t;
        else if (/\b(kal|tomorrow|tmrw|tmr|tomoro|tommorow|subah)\b/.test(low) && !dlv.tomorrow) t = say('dayNote', lang, { d: dlv.day, s: dlv.slot }) + ' ' + t;
        if (ranOut) {
          var lk = ctx.locker.filter(function (x) { return x.p === found[0] && x.left > 0; })[0];
          if (lk && /abhi|now|tonight|aaj|urgent|jaldi|asap|raat/.test(low)) {
            t += ' ' + say('ranOut', lang, { p: pname(p, lang), d: dlv.day, lk: lk.size + ' (' + ctx.money(lk.price) + ')' }).split('. ').slice(1).join('. ');
            out.chips.push(chip('locker', lang, { a: 'go', r: 'locker' }));
          }
        }
        if (P[found[0]].short) t += ' ' + (lang === 'en' || lang === 'other' ? 'Heads up: wings are short this week, your line is set to “send an alternative”.' : lang === 'ru' ? 'Note: is hafte wings kam hain, alternative bhej denge.' : 'نوٹ: اس ہفتے ونگز کم ہیں، متبادل بھیج دیں گے۔');
        t = '✅ ' + t + ' ' + say('edit', lang);
        out.chips.unshift(chip('undo', lang, { a: 'undo' }));
        // one gentle add-on: something that goes with it and isn't already on the order
        var g = ctx.goesWith[found[0]];
        if (g && !ctx.cart[g] && !ctx.offered[g]) {
          ctx.offered[g] = 1;
          t += ' ' + say('goes', lang, { g: pname(P[g], lang), pr: ctx.money(ctx.priceOf(P[g])) });
          out.chips.push({ l: '+ ' + P[g].n, a: 'add', p: g, q: 1 });
        } else if (ctx.special && P[ctx.special.id] && !ctx.offered.special && !ctx.cart[ctx.special.id] && /wing|way|chicken/.test(found.join(' ')) && found.indexOf(ctx.special.id) < 0) {
          ctx.offered.special = 1;
          t += ' ' + say('special', lang, { p: P[ctx.special.id].n, pr: ctx.money(ctx.special.price) });
          out.chips.push({ l: '+ ' + P[ctx.special.id].n, a: 'add', p: ctx.special.id, q: 1 });
        } else if (!ctx.offered.standing && !ctx.standingHas(found[0])) {
          ctx.offered.standing = 1;
          out.chips.push(chip('sto', lang, { a: 'standing', p: found[0], q: out.ops[0] ? out.ops[0].q : 1 }));
        }
        out.chips.push(chip('review', lang, { a: 'go', r: 'order' }));
        return done(t);
      }
      if (isPrice) {
        var pr2 = ctx.priceOf(p);
        out.chips = [chip('add1', lang, { a: 'add', p: p.id, q: 1 })];
        return done(say('price', lang, { p: pname(p, lang), pr: ctx.money(pr2), pk: p.d, pu: ctx.money(pr2 / p.w) + (p.u === 'kg' ? '/kg' : p.u === 'l' ? '/L' : ' each') }));
      }
      out.chips = [chip('add1', lang, { a: 'add', p: p.id, q: 1 })];
      return done(say('inStock', lang, { p: pname(p, lang), d: dlv.day, pr: ctx.money(ctx.priceOf(p)), pk: p.d }));
    }

    if (orderVerb && /\d/.test(low)) {
      out.chips = ['breast', 'wings', 'fries', 'eightway'].map(function (id) { return { l: P[id].n, a: 'add', p: id, q: qtyFor(words, '_') || 1 }; });
      return done(say('which', lang));
    }
    out.chips = [chip('desk', lang, { a: 'ticket', who: 'desk' }), chip('imran', lang, { a: 'ticket', who: 'imran' })];
    return done(say('nohelp', lang));
  };
})();

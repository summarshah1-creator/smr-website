/* Run: node normalise.test.js   (messy, real-looking customer messages → what we expect to understand) */
'use strict';
var U = require('./normalise.js').create(require('./lexicon.json'));

// t(message, expect): expect keys are all optional
//  line: first line's product id | lines: [ids] | qty: [value, unit] | intent: one intent that must be there
//  time | conf: high/medium/low | ai: needsAI | dym: id that must be offered in "did you mean" | lang | kit | cat | corr: corrected word
var cases = [
  // English typos, keys next to each other, spelling by ear
  ['chiken brest 2kg plz', { line: 'breast', qty: [2, 'kg'], conf: 'high' }],
  ['chicken breats 5 kilo', { line: 'breast', qty: [5, 'kg'] }],
  ['chikn thy bonless 5kg', { line: 'thigh', qty: [5, 'kg'] }],
  ['chikkkkenn wingz x3', { line: 'wings', qty: [3, 'piece'] }],
  ['hole chicken', { line: 'whole-chicken', conf: 'high' }],
  ['Can i get 4 whole chikens', { line: 'whole-chicken', intent: 'order' }],
  ['i ned 10 kilo lam chopps for frday', { line: 'lamb-chops', qty: [10, 'kg'], time: 'friday', corr: 'frday' }],
  ['lamb chpos 2kg', { line: 'lamb-chops', qty: [2, 'kg'] }],
  ['drumstiks 10kg', { line: 'drums', qty: [10, 'kg'] }],
  ['chicken leg 10kg', { line: 'drums' }],
  ['wigns 5kg', { line: 'wings', corr: 'wigns' }],
  ['minse 2 kg', { dym: 'lamb-mince', qty: [2, 'kg'] }],
  ['ribeye stake x 4', { line: 'ribeye', qty: [4, 'piece'] }],
  ['seek kebab 20', { line: 'seekh' }],
  ['peri peri wings 2 box', { line: 'peri-wings', qty: [2, 'box'] }],
  ['hot wings', { line: 'hot-wings' }],
  ['beaf mince', { line: 'beef-mince', conf: 'high' }],
  ['do u deliver to lu4 tmrw', { intent: 'delivery', time: 'tomorrow', ai: false }],
  ['wht time u open 2day', { intent: 'open', time: 'today' }],
  ['is it halal? hand slaughtered?', { intent: 'halal' }],
  ['same as last time pls', { intent: 'reorder' }],
  ['the van was late and order missing', { intent: 'help', ai: true }],
  ['hello', { intent: 'greet', ai: false }],
  // Roman Urdu / Pothwari / Punjabi
  ['2 kilo qeema kal chahiye', { qty: [2, 'kg'], time: 'tomorrow', intent: 'order', dym: 'lamb-mince', lang: 'ur-Latn' }],
  ['kitna hai lamb chops', { line: 'lamb-chops', intent: 'price' }],
  ['qeemat kya hai keema ki', { intent: 'price', dym: 'beef-mince' }],   // qeemat = price, keema = mince
  ['aadha kilo boti', { qty: [0.5, 'kg'], dym: 'lamb-boti' }],
  ['derh kilo chota gosht boti', { line: 'lamb-boti', qty: [1.5, 'kg'] }],
  ['bara gosht ka qeema 3 kilo', { line: 'beef-mince', qty: [3, 'kg'] }],
  ['murgi ki tangri 5 kilo bhej do', { line: 'drums', intent: 'delivery' }],
  ['kukkar 2 poora', { line: 'whole-chicken' }],
  ['bakre ki ran chahiye eid ke liye', { line: 'lamb-leg', intent: 'order' }],
  ['siri paye milenge?', { line: 'paya' }],
  ['bht mehnga hai', { intent: 'price' }],
  ['1 kg mince aur 2 kg boti', { lines: ['lamb-mince', 'lamb-boti'] }],
  ['salam bhai', { intent: 'greet', ai: false }],
  // Banglish / Bengali script
  ['murgi koto taka kg', { intent: 'price', cat: 'chicken', lang: 'bn-Latn' }],
  ['khashir mangsho 2 kg lagbe kalke', { line: 'mutton', qty: [2, 'kg'], intent: 'order', time: 'tomorrow' }],
  ['gorur kima ase?', { line: 'beef-mince', intent: 'stock' }],
  ['আমার ২ কেজি গরুর মাংস লাগবে কালকে', { qty: [2, 'kg'], intent: 'order', time: 'tomorrow', cat: 'beef', lang: 'bn' }],
  ['মুরগির কিমা ১ কেজি', { line: 'chicken-mince', qty: [1, 'kg'] }],
  // Urdu script
  ['کل 2 کلو قیمہ چاہیے', { qty: [2, 'kg'], time: 'tomorrow', intent: 'order', lang: 'ur' }],
  ['مرغی کی ونگز کتنے کی ہیں', { line: 'wings', intent: 'price' }],
  // Arabizi / Arabic
  ['3ndkom djaj 7alal?', { intent: 'halal', cat: 'chicken', lang: 'ar-Latn' }],
  ['bikam kilo la7m mafroom', { intent: 'price', dym: 'lamb-mince' }],
  ['بكم صدر دجاج', { line: 'breast', intent: 'price', lang: 'ar' }],
  // Somali, Polish, Romanian, Turkish
  ['digaag imisa', { intent: 'price', cat: 'chicken' }],
  ['ile kosztuje kurczak', { intent: 'price', cat: 'chicken', lang: 'pl' }],
  ['piept de pui 2 kg', { line: 'breast', qty: [2, 'kg'] }],
  ['kuzu pirzola 1 kg', { line: 'lamb-chops' }],
  // several items, recipes, mixed
  ['2kg lamb chops, 1kg chicken wings and 3 naan', { lines: ['lamb-chops', 'wings', 'naan'], conf: 'high' }],
  ['5kg wings + 2kg drumsticks', { lines: ['wings', 'drums'] }],
  ['i want to make biryani for 10', { kit: 'biryani', intent: 'recipe' }],
  ['karahi banana hai 6 logo ke liye', { kit: 'karahi' }],
  ['boneless chicken', { dym: 'thigh' }],
  ['lamb', { cat: 'lamb' }],
  ['what do you recommend for a party, something different', { ai: true }],
];

var pass = 0, fail = 0;
cases.forEach(function (c) {
  var m = c[0], e = c[1], r = U.understand(m), errs = [];
  var first = r.lines[0];
  if (e.line && (!first || first.id !== e.line)) errs.push('line ' + (first && first.id) + ' ≠ ' + e.line);
  if (e.lines) { var got = r.lines.map(function (l) { return l.id; }); if (got.join() !== e.lines.join()) errs.push('lines ' + got.join() + ' ≠ ' + e.lines.join()); }
  if (e.qty && !r.quantities.some(function (q) { return q.value === e.qty[0] && q.unit === e.qty[1]; })) errs.push('qty ' + JSON.stringify(r.quantities));
  if (e.intent && r.intents.indexOf(e.intent) < 0) errs.push('intent ' + r.intents.join(','));
  if (e.time && r.times.indexOf(e.time) < 0) errs.push('time ' + r.times.join(','));
  if (e.conf && r.confidence !== e.conf) errs.push('conf ' + r.confidence);
  if ('ai' in e && r.needsAI !== e.ai) errs.push('needsAI ' + r.needsAI);
  if (e.dym) { var ids = []; r.didYouMean.forEach(function (d) { if (d.id) ids.push(d.id); (d.options || []).forEach(function (o) { ids.push(o.id); }); }); if (ids.indexOf(e.dym) < 0) errs.push('didYouMean ' + ids.join(',')); }
  if (e.lang && r.lang.primary !== e.lang) errs.push('lang ' + r.lang.primary);
  if (e.kit && (!r.kit || r.kit.dish !== e.kit)) errs.push('kit ' + (r.kit && r.kit.dish));
  if (e.cat && r.category !== e.cat) errs.push('cat ' + r.category);
  if (e.corr && !r.corrections.some(function (x) { return x.from === e.corr; })) errs.push('corr ' + JSON.stringify(r.corrections));
  if (errs.length) { fail++; console.log('✗ ' + m + '\n    ' + errs.join(' | ')); } else pass++;
});
// keyboard-aware distance sanity
var d1 = U.dist('wimgs', 'wings'), d2 = U.dist('wizgs', 'wings');
if (!(d1 < d2)) { fail++; console.log('✗ keyboard neighbour should cost less', d1, d2); } else pass++;
if (U.phon('qeema') !== U.phon('keema') || U.phon('kima') !== U.phon('keema')) { fail++; console.log('✗ sound key'); } else pass++;
console.log('\n' + pass + ' passed, ' + fail + ' failed of ' + (pass + fail));
process.exit(fail ? 1 : 0);

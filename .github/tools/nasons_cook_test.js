// Node unit tests for Nasons Cook (retail/cook.js core + recipes.js). Run: node .github/tools/nasons_cook_test.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const D = path.join(__dirname, '../../nasons/retail/');
const ctx = { console, URLSearchParams }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'recipes.js', 'cook-i18n.js', 'dish-art.js', 'cook.js']) vm.runInContext(fs.readFileSync(D + f, 'utf8'), ctx, { filename: f });
const K = ctx.NFCook.core, C = ctx.NF.COOK;
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('  ok  ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); } };
const R = (id) => C.R.find((r) => r.id === id);
const cup = (r, n, name) => K.cupboard(r, n).find((c) => c.name.startsWith(name));
const line = (r, n, id) => K.plan(r, n).items.find((x) => x.id === id);

console.log('Library');
t('at least 60 recipes (have ' + C.R.length + ')', () => assert(C.R.length >= 60));
t('every Nasons item exists, no lamb except seekh kebabs', () => { const ids = new Set(ctx.NF.PRODUCTS.map((p) => p.id)); C.R.forEach((r) => r.n.forEach(([id]) => { assert(ids.has(id), r.id + ' ' + id); const p = ctx.NF.PRODUCTS.find((x) => x.id === id); assert(p.cat !== 'lamb' || id === 'seekh', r.id + ' uses lamb ' + id); })); });
t('cupboard never lists something Nasons sells as a product line', () => C.R.forEach((r) => r.c.forEach(([nm]) => assert(!/^(naan|basmati|nasons)/i.test(nm), r.id + ': ' + nm))));
t('no pork or alcohol words', () => C.R.forEach((r) => assert(!/\b(pork|bacon|ham|lard|wine|beer|rum|brandy|sherry|mirin|sake|gelatine)\b/i.test(JSON.stringify(r).replace(/no mirin|without mirin or sake|alcohol-free|mirin or sake/gi, '')), r.id)));
t('every recipe has a photo, Urdu name, steps and pitch', () => C.R.forEach((r) => { assert(C.PHOTO[r.id] || C.ART[r.id], r.id + ' photo or drawing'); assert(!(C.PHOTO[r.id] && C.ART[r.id]), r.id + ' both'); assert(/[\u0600-\u06FF]/.test(r.ur), r.id + ' ur'); assert(r.s.length >= 2 && r.p, r.id); }));

console.log('Scaling (biryani, base 4)');
const bir = R('chicken-biryani');
t('meat is linear: 1 → 350g, 4 → 1400g, 10 → 3500g, 20 → 7000g', () => { [[1, 350], [4, 1400], [10, 3500], [20, 7000]].forEach(([n, g]) => assert.strictEqual(Math.round(line(bir, n, 'whole-chicken').need), g)); });
t('rice is linear: 20 → 2.5kg', () => assert.strictEqual(Math.round(line(bir, 20, 'rice-5').need), 2500));
t('salt is sublinear (n^0.7): 2 tsp → 1 at 4→1, ~2 tbsp at 20', () => { assert.strictEqual(cup(bir, 4, 'Salt').txt, '2 tsp'); assert.strictEqual(cup(bir, 1, 'Salt').txt, '¾ tsp'); assert.strictEqual(cup(bir, 20, 'Salt').txt, '2 tbsp'); assert.strictEqual(cup(bir, 10, 'Salt').txt, '1½ tbsp'); });
t('masala is sublinear: 50g at 4 → ~95g at 10', () => { const v = line(bir, 10, 'biryani-masala').need; assert(v > 90 && v < 100, v); });
t('oil (shallow) is sublinear: 120ml at 4 → under 400ml at 20', () => { const v = cup(bir, 20, 'Vegetable oil').v; assert(v < 400 && v > 300, v); });
t('whole spices / chillies round to whole numbers', () => { const c = cup(bir, 10, 'Green chillies').txt; assert(/^\d+$/.test(c), c); });
t('deep-frying oil stays fixed (samosas 6 → 20)', () => { const s = R('chicken-samosa'); assert.strictEqual(cup(s, 6, 'Oil for deep').txt, cup(s, 20, 'Oil for deep').txt); });
t('eggs and tins round up (koftas: 1 egg at 4 → 3 at 10, 1 at 1)', () => { const k = R('chicken-kofta-curry'); assert.strictEqual(cup(k, 10, 'Egg').txt, '3'); assert.strictEqual(cup(k, 1, 'Egg').txt, '1'); const s = R('spaghetti-bolognese'); assert.strictEqual(cup(s, 6, 'Chopped tomatoes').txt, '2 tins'); });
t('batch cooking flagged above 8 portions in a pan dish', () => { assert.strictEqual(K.plan(R('chicken-karahi'), 8).batches, 0); assert.strictEqual(K.plan(R('chicken-karahi'), 20).batches, 3); });

console.log('No waste');
t('breast 700g → one 1kg pack (not 0.5 + 0.5)', () => { const b = K.bestCombo(700, [500, 1000, 2000, 3000]); assert.strictEqual(JSON.stringify(b.c), '[1000]'); });
t('breast 1.5kg → 1kg + 0.5kg', () => assert.strictEqual(JSON.stringify(K.bestCombo(1500, [500, 1000, 2000, 3000]).c.sort()), '[1000,500]'));
t('3.4kg → 3kg + 0.5kg (3.5kg, not 4kg)', () => assert.strictEqual(K.bestCombo(3400, [500, 1000, 2000, 3000]).tot, 3500));
t('whole chicken 1.4kg → one 1.3–1.5kg bird, nothing left', () => { const x = line(bir, 4, 'whole-chicken'); assert.strictEqual(x.lines.length, 1); assert.strictEqual(x.lines[0].qty, 1); assert.strictEqual(x.lines[0].o.size, '1.3'); assert(x.left < 1); });
t('biryani for 10 → three small birds (3.6kg), about 100g left', () => { const x = line(bir, 10, 'whole-chicken'); assert.strictEqual(x.lines[0].qty, 3); assert.strictEqual(x.lines[0].o.size, '1.1'); assert.strictEqual(Math.round(x.left), 100); });
t('seekh kebabs 4 → 1 pack; 6 → 2 packs with 6 left', () => { const s = R('seekh-kebab-curry'); assert.strictEqual(line(s, 4, 'seekh').lines[0].qty, 1); const x = line(s, 6, 'seekh'); assert.strictEqual(x.lines[0].qty, 2); assert.strictEqual(x.left, 6); });
t('rice for 20 → one 5kg bag (keeps)', () => { const x = line(bir, 20, 'rice-5'); assert.strictEqual(x.lines[0].o.size, '5'); assert(x.keep); });
t('rice for 200 → 20kg + 5kg bags, not 30kg', () => { const x = line(bir, 200, 'rice-5'); assert.strictEqual(x.buy, 25000); });
t('leftover recipe offered and is never the same dish', () => { const lr = K.leftRecipe(R('chicken-shawarma'), 'thigh'); assert(lr && lr.id !== 'chicken-shawarma'); });
t('cupboard items are never turned into purchases', () => K.plan(bir, 10).items.forEach((x) => assert(ctx.NF.PRODUCTS.find((p) => p.id === x.id))));

console.log('Search');
const top = (q) => { const r = K.search(q); return r.items[0] && r.items[0].r.id; };
t('"chicken pilau for 6" → chicken pilau, 6 people', () => { const r = K.search('chicken pilau for 6'); assert.strictEqual(r.items[0].r.id, 'chicken-pilau'); assert.strictEqual(r.serves, 6); });
t('typos: "chiken biriyani", "karai", "shwarma", "chilli con carnee"', () => { assert.strictEqual(top('chiken biriyani'), 'chicken-biryani'); assert.strictEqual(top('karai'), 'chicken-karahi'); assert.strictEqual(top('shwarma'), 'chicken-shawarma'); assert.strictEqual(top('chilli con carnee'), 'chilli-con-carne'); });
t('Urdu: بریانی, چکن کڑاہی, پلاؤ', () => { assert.strictEqual(top('بریانی'), 'chicken-biryani'); assert.strictEqual(top('چکن کڑاہی'), 'chicken-karahi'); assert(['chicken-pilau', 'beef-pulao', 'seekh-kebab-pulao'].includes(top('پلاؤ'))); });
t('Bengali, Hindi, Arabic: বিরিয়ানি, बिरयानी, شاورما دجاج', () => { assert.strictEqual(top('বিরিয়ানি'), 'chicken-biryani'); assert.strictEqual(top('चिकन बिरयानी'), 'chicken-biryani'); assert.strictEqual(top('شاورما دجاج'), 'chicken-shawarma'); });
t('Roman Urdu: "murgh karahi 8 logon ke liye" → karahi for 8', () => { const r = K.search('murgh karahi 8 logon ke liye'); assert.strictEqual(r.items[0].r.id, 'chicken-karahi'); assert.strictEqual(r.serves, 8); });
t('Urdu digits: "بریانی ۱۲ لوگ" → 12 people', () => assert.strictEqual(K.search('بریانی ۱۲ لوگ').serves, 12));
t('"I’ve got chicken and rice what can I make" → rice dishes', () => { const r = K.search('I’ve got chicken and rice, what can I make?'); assert(r.have); const ids = r.items.slice(0, 5).map((x) => x.r.id); assert(ids.some((id) => /biryani|pilau|fried-rice|mandi|kabsa/.test(id)), ids.join()); });
t('"cheap" → budget dishes first', () => { const r = K.search('cheap'); assert(r.items.length >= 5); assert(r.items.slice(0, 5).every((x) => x.r.tags.includes('budget')), r.items.slice(0, 5).map((x) => x.r.id).join()); });
t('"fancy for guests" → guest dishes', () => { const r = K.search('something fancy for guests'); assert(r.items.slice(0, 5).every((x) => x.r.tags.includes('guests'))); });
t('"lamb curry" → no-lamb notice + seekh kebab curry / chicken curry', () => { const r = K.search('lamb curry'); assert(r.lamb); const ids = r.items.slice(0, 4).map((x) => x.r.id); assert(ids.includes('seekh-kebab-curry') && ids.includes('chicken-curry'), ids.join()); });
t('"mutton karahi" → chicken karahi with the notice', () => { const r = K.search('mutton karahi'); assert(r.lamb); assert.strictEqual(r.items[0].r.id, 'chicken-karahi'); });
t('"doner" → homemade chicken doner', () => assert.strictEqual(top('doner kebab'), 'chicken-doner'));
t('nonsense finds nothing sure', () => { const r = K.search('xqzv blorp'); assert(!r.sure); });

console.log('Method');
const bold = (t) => K.stepParts(t).filter((p) => p.b).map((p) => p.t);
t('times, temperatures and equipment are bold', () => { const b = bold('Air fry at 190°C for 22–25 minutes, turning halfway.'); assert(b.includes('190°C') && b.includes('22–25 minutes') && b.includes('Air fry'), b.join('|')); });
t('oven steps get the fan temperature and a shelf', () => { const x = K.tidyStep('Bake at 200°C for 25 minutes.'); assert(/200°C \/ 180°C fan/.test(x) && /middle shelf/.test(x), x); });
t('heat level is bold', () => assert(bold('Fry the onions over medium heat until golden.').some((b) => /medium heat/.test(b))));
t('step icons: air fryer / oven / pan / pot / timer', () => { assert.strictEqual(K.stepKind('Air fry at 190°C'), 'airfryer'); assert.strictEqual(K.stepKind('Bake at 200°C for 20 minutes'), 'oven'); assert.strictEqual(K.stepKind('Fry the onions'), 'pan'); assert.strictEqual(K.stepKind('Simmer for 20 minutes'), 'pot'); assert.strictEqual(K.stepKind('Marinate overnight'), 'timer'); });
t('other ways: naan in the microwave or a pan', () => assert(/Microwave.*frying pan/.test(K.stepWays('Warm the naans and serve.')[0])));
t('other ways: air fryer ↔ oven', () => { assert(/Oven 210°C/.test(K.stepWays('Air fry at 190°C for 20 minutes')[0])); assert(/Air fryer: \*\*180°C\*\*/.test(K.stepWays('Bake the wings at 200°C for 30 minutes')[0])); });
t('no rice cooker for part-boiled biryani rice', () => assert(!K.stepWays('Meanwhile boil the rice in salted water until 70% done. Drain.').length));
t('every recipe: kit list + hands-on ≤ total', () => C.R.forEach((r) => { assert(K.kitOf(r.s).length, r.id + ' kit'); const h = K.handsOn(r); assert(h > 0 && h <= r.mins, r.id + ' ' + h); }));
t('drawn dishes render as 4:3 SVG', () => Object.entries(C.ART).forEach(([id, [k, o]]) => { const s = ctx.NFDish.svg(k, o); assert(/viewBox="0 0 400 300"/.test(s) && s.length > 800, id); }));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

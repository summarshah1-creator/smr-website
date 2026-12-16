/* DEMO PRICES – replace with Nasons trade price list.
   Every price below is an example case price, ex VAT, for the demo account only.
   u: 'kg' (w = kg in the case), 'ea' (w = units in the case), 'l' (w = litres in the case).
   vat: 0 = zero-rated food, 20 = standard rate (check each line with Nasons' accountant). */
window.NFT = {};
NFT.account = {
  name: 'Flame Yard Peri Peri', short: 'Flame Yard', initials: 'FY',
  address: '14 Dunstable Road, Luton LU1 1EA', tier: 'Gold', terms: 30, creditLimit: 3000,
  rep: { name: 'Imran', phone: '07481 770435', wa: '447481770435' },
  van: 'Van 2', driver: 'Bilal', slot: '7:00–8:00', cutoffHour: 20,
  standingDay: 5 /* Friday */
};

NFT.cats = [
  { id: 'chicken', n: 'Fresh chicken' },
  { id: 'marinated', n: 'Marinated & coated' },
  { id: 'lamb', n: 'Lamb & mutton' },
  { id: 'beef', n: 'Beef & burgers' },
  { id: 'frozen', n: 'Frozen & dry' },
  { id: 'sauce', n: 'Sauces & marinades' },
  { id: 'pack', n: 'Packaging' },
  { id: 'bread', n: 'Bread & dairy' },
  { id: 'drinks', n: 'Drinks' }
];

NFT.products = [
  { id: 'breast', c: 'chicken', n: 'Chicken breast fillets', d: '10kg case · 180–220g', p: 58.00, u: 'kg', w: 10, vat: 0, img: 't_breast_user.png', fav: 1 },
  { id: 'wings', c: 'chicken', n: 'Fresh chicken wings', d: '10kg case · skin on', p: 34.50, u: 'kg', w: 10, vat: 0, img: 'pepes_wings_cut.png', fav: 1, short: 1 },
  { id: 'eightway', c: 'chicken', n: '8-way cut chicken', d: '10 birds · 1.3–1.5kg', p: 41.00, u: 'kg', w: 14, vat: 0, img: 't_eightway.png', fav: 1 },
  { id: 'whole', c: 'chicken', n: 'Whole birds', d: '10 × 1.4kg', p: 33.00, u: 'kg', w: 14, vat: 0, img: 'pepes_whole.jpg' },
  { id: 'fourway', c: 'chicken', n: '4-way cut chicken', d: '10 birds · quarters', p: 36.50, u: 'kg', w: 14, vat: 0, img: 'fourway.jpg' },
  { id: 'thigh', c: 'chicken', n: 'Boneless thigh, skin off', d: '10kg case', p: 52.00, u: 'kg', w: 10, vat: 0, img: '' },
  { id: 'drums', c: 'chicken', n: 'Chicken drumsticks', d: '10kg case', p: 24.50, u: 'kg', w: 10, vat: 0, img: '' },
  { id: 'minifillet', c: 'chicken', n: 'Mini fillets', d: '5kg case · 30–40g', p: 31.50, u: 'kg', w: 5, vat: 0, img: 'strips.webp' },
  { id: 'periwings', c: 'marinated', n: 'Peri-peri marinated wings', d: '10kg case · ready to grill', p: 39.50, u: 'kg', w: 10, vat: 0, img: 'pepes_wings.jpg', special: 36.90 },
  { id: 'perifillet', c: 'marinated', n: 'Peri-peri marinated fillets', d: '10kg case', p: 64.00, u: 'kg', w: 10, vat: 0, img: 'pepes_fillet.jpg' },
  { id: 'hotwings', c: 'marinated', n: 'Hot ’n spicy coated wings', d: '4 × 1kg · frozen', p: 21.80, u: 'kg', w: 4, vat: 0, img: 'wings_ck.webp' },
  { id: 'nuggets', c: 'marinated', n: 'Chicken nuggets', d: '4 × 1kg · frozen', p: 18.90, u: 'kg', w: 4, vat: 0, img: 'nuggets.webp' },
  { id: 'breading', c: 'marinated', n: 'Southern fried breading', d: '5kg bag', p: 12.60, u: 'kg', w: 5, vat: 0, img: 'sfc.jpg' },
  { id: 'doner', c: 'lamb', n: 'Lamb doner cone', d: '15kg cone · frozen', p: 68.00, u: 'kg', w: 15, vat: 0, img: 't_doner_cone_cut.png' },
  { id: 'seekh', c: 'lamb', n: 'Lamb seekh kebabs', d: '60 × 70g', p: 27.50, u: 'ea', w: 60, vat: 0, img: 'lamb_seekh.jpg' },
  { id: 'chops', c: 'lamb', n: 'Lamb chops', d: '5kg case', p: 62.50, u: 'kg', w: 5, vat: 0, img: '' },
  { id: 'mutton', c: 'lamb', n: 'Diced mutton, bone in', d: '5kg case · curry cut', p: 38.00, u: 'kg', w: 5, vat: 0, img: '' },
  { id: 'smash', c: 'beef', n: 'Smash patties 80/20', d: '60 × 90g', p: 26.00, u: 'ea', w: 60, vat: 0, img: 't_burger_stack_cut.png' },
  { id: 'burgers', c: 'beef', n: 'Beef burgers 4oz', d: '48 × 113g · frozen', p: 21.50, u: 'ea', w: 48, vat: 0, img: 'beefburger.webp' },
  { id: 'mince', c: 'beef', n: 'Beef mince 80/20', d: '5kg case', p: 29.00, u: 'kg', w: 5, vat: 0, img: '' },
  { id: 'fries', c: 'frozen', n: 'McCain 9/16 fries', d: '4 × 2.5kg', p: 19.75, u: 'kg', w: 10, vat: 0, img: 't_mccain.png', fav: 1 },
  { id: 'rice', c: 'frozen', n: 'Golden sella basmati rice', d: '20kg sack', p: 27.90, u: 'kg', w: 20, vat: 0, img: 't_rice_c.png' },
  { id: 'perihot', c: 'sauce', n: 'Peri-peri sauce, hot', d: '2.2L tub', p: 8.40, u: 'l', w: 2.2, vat: 20, img: 'aj_hot.webp', fav: 1 },
  { id: 'perimild', c: 'sauce', n: 'Peri-peri sauce, mild', d: '2.2L tub', p: 8.40, u: 'l', w: 2.2, vat: 20, img: 'aj_mild.webp' },
  { id: 'lemonherb', c: 'sauce', n: 'Lemon & herb sauce', d: '2.2L tub', p: 8.40, u: 'l', w: 2.2, vat: 20, img: 'aj_lh.webp' },
  { id: 'mangolime', c: 'sauce', n: 'Mango & lime sauce', d: '2.2L tub', p: 8.60, u: 'l', w: 2.2, vat: 20, img: 'aj_ml.webp' },
  { id: 'extrahot', c: 'sauce', n: 'Peri-peri sauce, extra hot', d: '2.2L tub', p: 8.90, u: 'l', w: 2.2, vat: 20, img: 'aj_xhot.webp' },
  { id: 'marinadelh', c: 'sauce', n: 'Lemon & herb marinade', d: '2.5kg tub', p: 11.80, u: 'l', w: 2.5, vat: 20, img: 'ct_lh.webp' },
  { id: 'marinadexh', c: 'sauce', n: 'Extra hot piri marinade', d: '2.5kg tub', p: 11.80, u: 'l', w: 2.5, vat: 20, img: 'ct_xh.webp' },
  { id: 'garlicmayo', c: 'sauce', n: 'Garlic mayo', d: '5L tub', p: 11.20, u: 'l', w: 5, vat: 20, img: '' },
  { id: 'box', c: 'pack', n: 'Crispy chicken boxes', d: 'Pack of 250', p: 22.00, u: 'ea', w: 250, vat: 20, img: 't_box.png', fav: 1 },
  { id: 'burgerbox', c: 'pack', n: 'Burger boxes, kraft', d: 'Pack of 150', p: 17.50, u: 'ea', w: 150, vat: 20, img: '' },
  { id: 'dippots', c: 'pack', n: 'Dip pots 1oz with lids', d: 'Pack of 1,000', p: 16.80, u: 'ea', w: 1000, vat: 20, img: '' },
  { id: 'bags', c: 'pack', n: 'Kraft carrier bags', d: 'Pack of 250', p: 14.20, u: 'ea', w: 250, vat: 20, img: '' },
  { id: 'buns', c: 'bread', n: 'Brioche burger buns', d: '48 × 4.5"', p: 14.40, u: 'ea', w: 48, vat: 0, img: 'buns.jpg' },
  { id: 'wraps', c: 'bread', n: 'Tortilla wraps 12"', d: '6 × 18', p: 16.20, u: 'ea', w: 108, vat: 0, img: '' },
  { id: 'cheese', c: 'bread', n: 'Burger cheese slices', d: '112 slices', p: 13.40, u: 'ea', w: 112, vat: 0, img: 'cheese.webp' },
  { id: 'salaamcola', c: 'drinks', n: 'Salaam Cola 1.5L', d: '6 bottles', p: 6.49, u: 'ea', w: 6, vat: 20, img: 't_salaam_cola_c.png' },
  { id: 'cans', c: 'drinks', n: 'Coca-Cola cans', d: '24 × 330ml', p: 13.50, u: 'ea', w: 24, vat: 20, img: 'coke_c.png' },
  { id: 'fruitcans', c: 'drinks', n: 'Fruit soda cans', d: '24 × 330ml', p: 8.99, u: 'ea', w: 24, vat: 20, img: 'salaam_yem_c.png' },
  { id: 'water', c: 'drinks', n: 'Still water', d: '24 × 500ml', p: 4.20, u: 'ea', w: 24, vat: 0, img: '' }
];

/* List price before the account's Gold tier discount (for the price list). */
NFT.listUplift = 1.06;
/* Price changes since last week (positive = up). */
NFT.priceMoves = { wings: 1.20, breast: -1.50, fries: 0.40, doner: -2.00, cans: 0.30 };

/* Last Friday's order (also the default standing order). */
NFT.lastFriday = { breast: 4, wings: 3, eightway: 2, fries: 6, perihot: 2, box: 1 };
NFT.usualRank = ['breast', 'fries', 'wings', 'eightway', 'perihot', 'box', 'buns', 'cans', 'periwings', 'garlicmayo', 'cheese', 'dippots'];

/* "Goes with" suggestions on add. */
NFT.goesWith = { breast: 'buns', wings: 'perihot', eightway: 'lemonherb', fries: 'box', whole: 'marinadexh', smash: 'cheese', doner: 'garlicmayo', minifillet: 'breading', burgers: 'buns' };

/* Backup offers when an item is short. */
NFT.backups = { wings: ['drums', 'periwings'], breast: ['thigh', 'perifillet'], fries: [], eightway: ['fourway'] };

NFT.subRules = [
  { id: 'alt', n: 'Send an alternative' },
  { id: 'call', n: 'Call me first' },
  { id: 'leave', n: 'Leave it out' }
];

/* Menu Profit calculator dishes. q = grams / ml / units per portion. */
NFT.dishes = [
  { id: 'wings6', n: '6 wings + chips', price: 6.49, lines: [
    { p: 'wings', q: 300, l: 'Wings (6 pieces)' }, { p: 'fries', q: 200, l: 'Chips' }, { p: 'perihot', q: 20, l: 'Peri-peri sauce' }, { p: 'box', q: 1, l: 'Box' }, { p: 'dippots', q: 1, l: 'Dip pot' } ] },
  { id: 'burgermeal', n: 'Chicken burger meal', price: 7.99, lines: [
    { p: 'breast', q: 200, l: 'Breast fillet' }, { p: 'buns', q: 1, l: 'Brioche bun' }, { p: 'cheese', q: 1, l: 'Cheese slice' }, { p: 'fries', q: 150, l: 'Chips' }, { p: 'cans', q: 1, l: 'Can of drink' }, { p: 'burgerbox', q: 1, l: 'Burger box' } ] },
  { id: 'halfperi', n: '½ peri chicken', price: 8.49, lines: [
    { p: 'whole', q: 700, l: 'Half bird' }, { p: 'marinadexh', q: 30, l: 'Marinade' }, { p: 'perihot', q: 30, l: 'Basting sauce' }, { p: 'box', q: 1, l: 'Box' } ] },
  { id: 'wrap', n: 'Peri chicken wrap', price: 6.29, lines: [
    { p: 'thigh', q: 120, l: 'Boneless thigh' }, { p: 'wraps', q: 1, l: '12" wrap' }, { p: 'perimild', q: 15, l: 'Sauce' }, { p: 'box', q: 1, l: 'Box' } ] },
  { id: 'smashburger', n: 'Double smash burger', price: 7.49, lines: [
    { p: 'smash', q: 2, l: 'Smash patties' }, { p: 'buns', q: 1, l: 'Brioche bun' }, { p: 'cheese', q: 2, l: 'Cheese slices' }, { p: 'burgerbox', q: 1, l: 'Burger box' } ] },
  { id: 'donerbox', n: 'Doner box', price: 7.99, lines: [
    { p: 'doner', q: 180, l: 'Doner meat' }, { p: 'fries', q: 150, l: 'Chips' }, { p: 'garlicmayo', q: 30, l: 'Garlic mayo' }, { p: 'box', q: 1, l: 'Box' } ] }
];
NFT.channels = [
  { id: 'counter', n: 'Counter / own app', pct: 0, fixed: 0 },
  { id: 'je', n: 'Just Eat', pct: 14, fixed: 0.50 },
  { id: 'ue', n: 'Uber Eats', pct: 13, fixed: 0 },
  { id: 'dr', n: 'Deliveroo', pct: 14, fixed: 0 }
];

/* Out-of-hours locker bays (demo stock). */
NFT.locker = [
  { bay: 'C1', t: 'chilled', p: 'breast', n: 'Chicken breast fillets', size: '5kg pack', price: 31.50, left: 3 },
  { bay: 'C2', t: 'chilled', p: 'wings', n: 'Fresh chicken wings', size: '5kg pack', price: 18.90, left: 2 },
  { bay: 'C3', t: 'chilled', p: 'eightway', n: '8-way cut chicken', size: '5 birds', price: 22.50, left: 4 },
  { bay: 'F1', t: 'frozen', p: 'fries', n: 'McCain 9/16 fries', size: '2 × 2.5kg', price: 10.90, left: 6 },
  { bay: 'F2', t: 'frozen', p: 'doner', n: 'Lamb doner cone', size: '15kg cone', price: 71.00, left: 1 },
  { bay: 'A1', t: 'ambient', p: 'perihot', n: 'Peri-peri sauce, hot', size: '2.2L tub', price: 9.20, left: 5 },
  { bay: 'A2', t: 'ambient', p: 'box', n: 'Crispy chicken boxes', size: '100 boxes', price: 9.80, left: 0 }
];

/* Kitchen guides per cut. */
NFT.cuts = [
  { id: 'breast', n: 'Breast fillets', store: '0–4°C', life: '3–4 days chilled · 6 months frozen', prep: 'Trim, butterfly anything over 220g so it cooks evenly.', cook: 'Grill 7–9 min a side', core: '75°C core', portion: '180–220g per burger or plate' },
  { id: 'wings', n: 'Wings', store: '0–4°C', life: '2–3 days chilled · 6 months frozen', prep: 'Joint into drum and flat, dry well, marinate 4–24h.', cook: 'Grill 18–22 min turning, or fry 10–12 min at 170°C', core: '75°C core', portion: '6 pieces ≈ 300g' },
  { id: 'eightway', n: '8-way cut', store: '0–4°C', life: '2–3 days chilled', prep: 'Score thighs and drums to the bone for even cooking.', cook: 'Pressure fry 10–12 min, or open fry 14–16 min at 165°C', core: '75°C core', portion: '2 or 3 pieces per meal' },
  { id: 'whole', n: 'Whole bird (peri)', store: '0–4°C', life: '3 days chilled', prep: 'Spatchcock, score, marinate overnight.', cook: 'Steam-oven 25 min, finish on the grill 8–10 min', core: '75°C in the thigh', portion: '½ bird ≈ 700g raw' },
  { id: 'thigh', n: 'Boneless thigh', store: '0–4°C', life: '3 days chilled', prep: 'Flatten to an even 1.5cm, marinate 2–12h.', cook: 'Grill 5–6 min a side', core: '75°C core', portion: '120g per wrap' },
  { id: 'smash', n: 'Smash patties', store: '0–4°C (fresh) · −18°C (frozen)', life: '2 days chilled once opened', prep: 'Keep fridge-cold until the second they hit the plate.', cook: 'Smash on 230°C plate, 90 sec, flip, cheese, 45 sec', core: '70°C for 2 min (or 75°C)', portion: '2 × 90g per double' },
  { id: 'doner', n: 'Doner cone', store: '−18°C frozen · 0–5°C once thawed', life: 'Cook within 24h of starting the cone', prep: 'Thaw in the fridge 12h, never at room temperature.', cook: 'Shave only the cooked outside; check each batch', core: '75°C on the shaved meat', portion: '150–180g per box' }
];

NFT.walkthroughs = [
  { id: 'periwings', n: 'Peri-peri wings, grill-ready', time: '10 min work · 4h marinate', dish: 'wings6', steps: [
    { i: 'knife', t: 'Joint the wings', d: 'Cut at each joint: keep the drum and flat, save the tips for stock.' },
    { i: 'towel', t: 'Pat them dry', d: 'Dry skin takes the marinade and chars better.' },
    { i: 'bowl', t: 'Marinate', d: '60g marinade per kilo. Cover, label, fridge 4–24h.' },
    { i: 'flame', t: 'Grill', d: 'Medium grill 18–22 min, turning every 4 min. Baste at the end.' },
    { i: 'thermo', t: 'Check the core', d: 'Biggest piece reads 75°C or more. Note it on your sheet.' } ] },
  { id: 'butterfly', n: 'Butterfly a breast fillet', time: '1 min each', dish: 'burgermeal', steps: [
    { i: 'knife', t: 'Lay it flat', d: 'Smooth side up, thick end towards your knife hand.' },
    { i: 'knife', t: 'Slice through the middle', d: 'Cut sideways along the length, stop 1cm from the edge.' },
    { i: 'book', t: 'Open it like a book', d: 'Press flat to an even thickness: one cook time for every piece.' },
    { i: 'scale', t: 'Weigh a few', d: 'Aim for 180–220g. Anything heavier: trim and use for wraps.' } ] },
  { id: 'smash', n: 'Double smash burger', time: '3 min per burger', dish: 'smashburger', steps: [
    { i: 'flame', t: 'Heat the plate', d: 'Flat-top at 230°C, scraped clean, thin film of oil.' },
    { i: 'press', t: 'Smash hard', d: 'Ball of 90g, press flat in one go within 10 seconds.' },
    { i: 'timer', t: 'Flip and cheese', d: '90 seconds, scrape under the crust, flip, cheese on, 45 seconds.' },
    { i: 'box', t: 'Stack and serve', d: 'Toasted bun, sauce, two patties, straight into the box.' } ] },
  { id: 'doner', n: 'Doner cone, safe service', time: 'Daily routine', dish: 'donerbox', steps: [
    { i: 'fridge', t: 'Thaw in the fridge', d: 'Move tomorrow’s cone down 12 hours before service.' },
    { i: 'flame', t: 'Cook the outside', d: 'Full heat until the outer layer is browned all round.' },
    { i: 'knife', t: 'Shave thin', d: 'Only take meat that is cooked through. Probe each batch.' },
    { i: 'thermo', t: 'Record it', d: '75°C on shaved meat. Cone off and cooled within 2h at close.' } ] }
];

/* ---------- added for the research features (demo data) ---------- */
/* Allergens from stored product data only (14 UK allergens). Raw meat lines carry none.
   DEMO: confirm every line with Nasons before launch. Halal wording is left empty on purpose:
   the assistant hands halal questions to a person until Nasons confirms the certifier wording. */
NFT.allergens = {
  breading: ['wheat (gluten)', 'celery', 'mustard'], hotwings: ['wheat (gluten)', 'celery'], nuggets: ['wheat (gluten)'],
  buns: ['wheat (gluten)', 'milk', 'egg', 'soya'], wraps: ['wheat (gluten)'], cheese: ['milk'],
  garlicmayo: ['egg', 'mustard'], perihot: [], perimild: [], lemonherb: [], mangolime: [], extrahot: [],
  marinadelh: ['mustard'], marinadexh: ['mustard'], periwings: ['mustard'], perifillet: ['mustard'], smash: [], burgers: ['sulphites'], doner: ['wheat (gluten)', 'soya', 'milk'], seekh: []
};
/* Out of stock this week (notify me when back). */
NFT.oos = { chops: 'Back Monday' };
/* Bundles built from what sells together. */
NFT.bundles = [
  { id: 'starter', n: 'Takeaway starter kit', s: 'For a new or relaunching shop', items: { breast: 2, wings: 2, fries: 4, perihot: 2, box: 1, dippots: 1 } },
  { id: 'friday', n: 'Friday peak pack', s: 'Top-up for the busiest night', items: { wings: 2, eightway: 1, fries: 3, cans: 1 } },
  { id: 'smashnight', n: 'Smash burger night', s: 'Patties, buns, cheese, boxes', items: { smash: 2, buns: 2, cheese: 1, burgerbox: 1 } }
];
/* Order history for the draft-order prediction (last 6 Fridays, cases). */
NFT.history = [
  { breast: 4, wings: 3, eightway: 2, fries: 6, perihot: 2, box: 1 },
  { breast: 4, wings: 3, eightway: 2, fries: 5, perihot: 2, box: 1, buns: 1 },
  { breast: 5, wings: 4, eightway: 2, fries: 6, perihot: 2, box: 1 },
  { breast: 4, wings: 4, eightway: 2, fries: 6, perihot: 3, box: 1 },
  { breast: 4, wings: 4, eightway: 2, fries: 6, perihot: 2, box: 1, cans: 1 },
  { breast: 4, wings: 4, eightway: 2, fries: 7, perihot: 2, box: 1 }
];

/* ---------- franchise demo (Flame Yard Group HQ + its sites) ---------- */
NFT.group = {
  name: 'Pepe’s Piri Piri (franchise HQ)', short: 'Pepe’s HQ', initials: 'HQ', hq: 'Head office · 2 Park Street, Luton LU1 3EP',
  terms: 30, creditLimit: 15000, approvalOver: 600,
  sites: [
    { id: 'dunstable', n: 'Pepe’s Luton – Dunstable Road', area: 'Dunstable Road, Luton', mgr: 'Hamza', spendW: 642.10, spendM: 2588.40, due: 1, overdue: 0, billing: 'hq', par: 'ok', slot: '7:00–8:00' },
    { id: 'burypark', n: 'Pepe’s Luton – Bury Park', area: 'Bury Park Road, Luton', mgr: 'Sana', spendW: 598.75, spendM: 2410.20, due: 1, overdue: 0, billing: 'hq', par: 'ok', slot: '7:00–8:00' },
    { id: 'leagrave', n: 'Pepe’s Dunstable', area: 'High Street North, Dunstable', mgr: 'Usman', spendW: 311.40, spendM: 1655.90, due: 0, overdue: 1, billing: 'own', par: 'low', why: 'No order placed for Thursday; wings 40% under usual', slot: '8:00–9:00' },
    { id: 'dunstable2', n: 'Pepe’s Bedford', area: 'Midland Road, Bedford', mgr: 'Bilal K', spendW: 488.20, spendM: 1932.60, due: 1, overdue: 0, billing: 'hq', par: 'ok', slot: '9:00–10:00' },
    { id: 'stopsley', n: 'Pepe’s Leighton Buzzard', area: 'High Street, Leighton Buzzard', mgr: 'Aisha', spendW: 205.00, spendM: 1210.35, due: 0, overdue: 0, billing: 'own', par: 'low', why: 'Ordering off-spec sauce from elsewhere? Peri sauce 0 cases in 3 weeks', slot: '7:00–8:00' }
  ],
  /* Brand spec: what sites may order. s: 'ok' allowed, 'lock' must use (core spec, no swaps), 'off' not allowed. band = HQ-agreed price per case. */
  spec: {
    breast: { s: 'lock', band: 56.00 }, wings: { s: 'lock', band: 33.50 }, eightway: { s: 'lock', band: 39.80 }, periwings: { s: 'ok', band: 36.50 },
    perifillet: { s: 'ok', band: 62.00 }, thigh: { s: 'ok', band: 50.50 }, drums: { s: 'ok', band: 23.80 }, minifillet: { s: 'ok', band: 30.50 },
    fries: { s: 'lock', band: 19.20 }, perihot: { s: 'lock', band: 8.10 }, perimild: { s: 'lock', band: 8.10 }, lemonherb: { s: 'lock', band: 8.10 },
    extrahot: { s: 'ok', band: 8.60 }, mangolime: { s: 'ok', band: 8.30 }, marinadexh: { s: 'lock', band: 11.40 }, marinadelh: { s: 'ok', band: 11.40 },
    box: { s: 'lock', band: 21.00 }, burgerbox: { s: 'ok', band: 17.00 }, dippots: { s: 'ok', band: 16.20 }, bags: { s: 'ok', band: 13.80 },
    buns: { s: 'ok', band: 14.00 }, wraps: { s: 'ok', band: 15.80 }, cheese: { s: 'ok', band: 13.00 }, garlicmayo: { s: 'ok', band: 10.90 },
    cans: { s: 'ok', band: 13.20 }, salaamcola: { s: 'ok', band: 6.30 }, water: { s: 'ok', band: 4.10 }, whole: { s: 'ok', band: 32.00 }
  },
  approvals: [
    { id: 'A-118', site: 'burypark', who: 'Sana', when: 'Today 11:42', total: 812.40, lines: { breast: 6, wings: 6, fries: 8, box: 2 }, why: 'Over £600' },
    { id: 'A-117', site: 'dunstable2', who: 'Bilal K', when: 'Today 09:15', total: 96.00, lines: { smash: 2, cheese: 1, buns: 2 }, why: 'Off-list items: smash patties', offList: ['smash'] }
  ],
  staff: [
    { n: 'Faisal', role: 'Owner', site: 'All sites' }, { n: 'Hamza', role: 'Manager', site: 'Dunstable Road' }, { n: 'Sana', role: 'Manager', site: 'Bury Park' },
    { n: 'Usman', role: 'Manager', site: 'Dunstable' }, { n: 'Bilal K', role: 'Manager', site: 'Bedford' }, { n: 'Aisha', role: 'Manager', site: 'Leighton Buzzard' },
    { n: 'Danyal', role: 'Kitchen staff', site: 'Dunstable Road' }, { n: 'Ayaan', role: 'Kitchen staff', site: 'Bury Park' }
  ],
  /* Group-wide deals (HQ-funded or volume tiers across all sites) */
  offers: [
    { id: 'o1', n: 'Wings week', d: 'HQ funds £2 off every case of wings at all sites, 5–11 Jan', items: ['wings', 'periwings'], off: 2, on: true },
    { id: 'o2', n: 'Group volume tier', d: '200+ cases of breast a month across the group: £1.20 off a case for every site', items: ['breast'], tier: 200, off: 1.2, progress: 164, on: true },
    { id: 'o4', n: 'Volume rebate (shown openly)', d: '1.5% back on group spend, shared with every site pro rata by spend. £1,842.60 so far this year.', on: true },
    { id: 'o3', n: 'New site launch pack', d: 'Opening stock for a new site at HQ prices, first delivery free', pack: { breast: 4, wings: 4, eightway: 3, fries: 8, perihot: 3, perimild: 2, lemonherb: 2, marinadexh: 2, box: 3, dippots: 2 }, on: true }
  ],
  joinCodes: [ { code: 'PEPES-7Q4K', uses: 'Multi-use, HQ approves each request', exp: 'Expires in 14 days', used: 2 } ],
  deputy: 'Zara (area manager)',
  recalls: [ { id: 'R-23', t: 'Withdrawal: Extra hot peri sauce 2.2L, batch EH-4471 (labelling error, mustard not listed)', sites: ['burypark', 'dunstable2'], when: 'Today 08:10', done: { burypark: true } } ],
  rebate: { rate: 1.5, ytd: 1842.60, share: 'pro rata by spend' },
  joinReqs: [ { n: 'Imran Ali', biz: 'Pepe’s Luton Airport (new)', phone: '07700 900456', when: 'Today 10:02', code: 'PEPES-7Q4K' } ],
  messages: [
    { from: 'Faisal · HQ', when: 'Mon', t: 'New lemon & herb marinade is locked for all sites from Friday. Please use up the old stock first.' },
    { from: 'Faisal · HQ', when: 'Last week', t: 'Reminder: core temperature checks on every batch of wings, logged in the app. EHO visits are coming up across Luton.' }
  ],
  compliance: [
    { n: 'Halal certificate (supplier)', t: 'Certificate', d: 'To confirm with Nasons', st: 'pending' },
    { n: 'Allergen matrix: full Pepe’s menu', t: 'Allergens', d: 'Updated 2 Dec', st: 'ok' },
    { n: 'Allergen sheets: all Nasons products', t: 'Allergens', d: 'Updated 9 Dec', st: 'ok' },
    { n: 'Delivery temperature records', t: 'Temperatures', d: 'Every delivery, last 90 days', st: 'ok' },
    { n: 'Product spec sheets (locked items)', t: 'Spec', d: '9 items', st: 'ok' },
    { n: 'Food safety plan template', t: 'Template', d: 'Pepe’s version 3', st: 'ok' }
  ]
};

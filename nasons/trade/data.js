/* Nasons trade price list from nasonsfarmfresh.com (logged in, 16 Dec 2026). Account, history, offers and franchise data are still demo.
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
  { id: 'poultry', n: 'Poultry' },
  { id: 'lamb', n: 'Fresh lamb & mutton' },
  { id: 'pepes', n: 'Pepe’s range (group only)', grp: 1 },
  { id: 'frozen', n: 'Frozen' },
  { id: 'sauce', n: 'Marinades & sauces' },
  { id: 'bread', n: 'Bread, wraps & cheese' },
  { id: 'pack', n: 'Packaging' },
  { id: 'drinks', n: 'Drinks' },
  { id: 'clean', n: 'Cleaning' },
  { id: 'misc', n: 'Rice & oil' }
];

/* Nasons trade list, prices as shown on nasonsfarmfresh.com when logged in (16 Dec 2026), per case/pack, ex VAT assumed.
   e: 1 = pack size/weight not stated on the site; the value is an estimate used only for per-kg/per-portion maths. */
NFT.products = [
  { id: 'breast', c: 'poultry', n: 'Chicken Breast', d: 'Fresh · 10kg', p: 52.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/bigstock--195503545_3.webp', fav: 1 },
  { id: 'fil200', c: 'poultry', n: 'Chicken Fillets 200–230g', d: '10kg', p: 62.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/owtons-raw-chicken-breast-fillets_807c65a3-a9d9-4d97-9e47-8b63b7c9351d.webp' },
  { id: 'fil140', c: 'poultry', n: 'Chicken Fillets 140–170g', d: '10kg', p: 63.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/owtons-raw-chicken-breast-fillets.webp' },
  { id: 'minifillet', c: 'poultry', n: 'Chicken Strips', d: 'Case', p: 59.00, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/strips.webp' },
  { id: 'eightway', c: 'poultry', n: '8 Way Cut 1.8', d: '1.8kg birds, cut in 8', p: 44.00, u: 'kg', w: 18, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/P8251016-255wx248h_L.webp', fav: 1 },
  { id: 'fourway', c: 'poultry', n: '4 Way Cut Chicken 1.2', d: '1.2kg birds, quartered', p: 41.00, u: 'kg', w: 12, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/howto-chx-butcher-v2-0174-mld111000_vert-906356577b844865a5361cc201a38e70.jpg' },
  { id: 'whole', c: 'poultry', n: '4 Way Cut Chicken 1.5', d: '1.5kg birds, quartered', p: 41.00, u: 'kg', w: 15, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/howto-chx-butcher-v2-0174-mld111000_vert-906356577b844865a5361cc201a38e70_46a3a51b-1d02-4561-a029-d63baaaab3d3.jpg' },
  { id: 'pola', c: 'poultry', n: 'Pola Burgers', d: 'Special cut · 10kg', p: 65.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/123.jpg' },
  /* Fresh lamb & mutton: Nasons cut these but they aren't listed on the website yet, so prices are GUIDE prices (e: 1) to confirm with Imran. */
  { id: 'lcurry', c: 'lamb', n: 'Lamb Curry Cut (bone-in)', d: 'Shoulder & leg, cut for curry · 10kg · guide price', p: 95.00, u: 'kg', w: 10, e: 1, vat: 0, img: '', tags: 'curry karahi gosht salan bone in on the bone stew' },
  { id: 'lboti', c: 'lamb', n: 'Boneless Lamb Leg (Boti)', d: 'Diced leg, trimmed · 5kg · guide price', p: 64.00, u: 'kg', w: 5, e: 1, vat: 0, img: '', tags: 'boti boneless diced cubes tikka curry biryani' },
  { id: 'lshoulder', c: 'lamb', n: 'Lamb Shoulder (whole)', d: 'Bone-in, for slow cooking & roasting · guide price', p: 9.50, u: 'kg', w: 1, e: 1, vat: 0, img: '', tags: 'shoulder raan slow cook roast nihari' },
  { id: 'lleg', c: 'lamb', n: 'Leg of Lamb (whole)', d: 'Bone-in · guide price', p: 10.50, u: 'kg', w: 1, e: 1, vat: 0, img: '', tags: 'leg raan roast' },
  { id: 'lchops', c: 'lamb', n: 'Lamb Chops', d: 'Rack & loin chops · 5kg · guide price', p: 67.50, u: 'kg', w: 5, e: 1, vat: 0, img: '', tags: 'chops champ grill tandoori' },
  { id: 'lmince', c: 'lamb', n: 'Lamb Mince (Qeema)', d: 'Fresh, 20% fat · 5kg · guide price', p: 45.00, u: 'kg', w: 5, e: 1, vat: 0, img: '', tags: 'mince qeema keema kima kebab seekh' },
  { id: 'mcurry', c: 'lamb', n: 'Mutton Curry Cut (bone-in)', d: 'Older lamb, deeper flavour · 10kg · guide price', p: 85.00, u: 'kg', w: 10, e: 1, vat: 0, img: '', tags: 'mutton gosht curry desi slow' },
  { id: 'pwhole', c: 'pepes', grp: 1, n: 'Pepe’s Marinated Chicken', d: '10 × 1.3–1.5kg · 4 pieces', p: 44.00, u: 'kg', w: 14, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Chicken21.jpg' },
  { id: 'pinner', c: 'pepes', grp: 1, n: 'Pepe’s Marinated Inner Fillets', d: 'Skinless · 10kg', p: 62.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/fillert2_6a489709-0b76-41c4-b1f5-4d6386dcee7c.jpg' },
  { id: 'perifillet', c: 'pepes', grp: 1, n: 'Pepe’s Marinated Fillets 130–150g', d: 'Skinless · 10kg', p: 63.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/fillet2.jpg' },
  { id: 'periwings', c: 'pepes', grp: 1, n: 'Pepe’s Marinated Flat Wings', d: 'Skin on · 10kg', p: 28.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Wings2.jpg' },
  { id: 'wings', c: 'frozen', n: 'Ceekays Hotwings', d: 'Frozen · coated', p: 32.00, u: 'kg', w: 4, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/ck01an5hotnspicywings600g.webp', fav: 1 },
  { id: 'nuggets', c: 'frozen', n: 'Ceekays Nuggets', d: 'Frozen', p: 27.50, u: 'kg', w: 4, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/ck03be5_battered_nuggets_1kg.webp' },
  { id: 'steakburgers', c: 'frozen', n: 'Ceekays Steak Burgers', d: 'Frozen', p: 27.50, u: 'ea', w: 48, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/ck06c5_battered_steaks_1020g.webp' },
  { id: 'burgers', c: 'frozen', n: '4oz Beef Burgers', d: 'Frozen', p: 32.50, u: 'ea', w: 48, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/P8251035-255wx248h_L_887326b4-85cc-499a-ac71-8c60358a4567.webp' },
  { id: 'cheeseburgers', c: 'frozen', n: '2oz Cheese Burgers', d: 'Frozen', p: 16.50, u: 'ea', w: 60, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/P8251035-255wx248h_L.webp' },
  { id: 'seekh', c: 'frozen', n: 'Lamb Seekh Kebabs', d: 'Frozen · 50 in a box', p: 28.00, u: 'ea', w: 50, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/f509-meat-charcoal-kebabs-15pcsx4pkts-inner-01.jpg' },
  { id: 'cseekh', c: 'frozen', n: 'Chicken Seekh Kebab', d: 'Frozen · 50 in a box', p: 28.00, u: 'ea', w: 50, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/f509-meat-charcoal-kebabs-15pcsx4pkts-inner-01_f9e73294-35c3-4bcf-8ed4-88da55e5eba8.jpg' },
  { id: 'doner', c: 'frozen', n: 'Fakir Doner 10kg', d: '10kg cone', p: 32.00, u: 'kg', w: 10, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Lamb_Doner_10kg_4bfd0e287f490_6de5003c-81c2-46da-85e4-7caee2f9eac8.webp' },
  { id: 'doner7', c: 'frozen', n: 'Fakir Doner 7kg', d: '7kg cone', p: 22.40, u: 'kg', w: 7, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Lamb_Doner_10kg_4bfd0e287f490.webp' },
  { id: 'doner12', c: 'frozen', n: 'Fakir Doner 12kg', d: '12kg cone', p: 38.40, u: 'kg', w: 12, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Lamb_Doner_10kg_4bfd0e287f490_45ad405a-b0b2-4bb1-a070-a23468a75b1b.webp' },
  { id: 'doner14', c: 'frozen', n: 'Fakir Doner 14kg', d: '14kg cone', p: 44.80, u: 'kg', w: 14, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Lamb_Doner_10kg_4bfd0e287f490_af2ea498-7a1d-4e93-bbaf-9d16a70a1a00.webp' },
  { id: 'doner18', c: 'frozen', n: 'Fakir Doner 18kg', d: '18kg cone', p: 57.50, u: 'kg', w: 18, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Lamb_Doner_10kg_4bfd0e287f490_29a94d62-cb1a-4962-8433-858527cafae8.webp' },
  { id: 'fries', c: 'frozen', n: 'McCain 3/8', d: 'Frozen fries', p: 13.50, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/FRIMCFAST-FastFoodTHIN227.webp', fav: 1 },
  { id: 'surecrisp', c: 'frozen', n: 'McCain Sure Crisp', d: 'Frozen fries', p: 17.00, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/shopping.webp' },
  { id: 'lw99', c: 'frozen', n: 'Lamb Weston 9x9', d: 'Frozen fries', p: 15.00, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/lamb-weston-private.jpg' },
  { id: 'pizzacheese', c: 'frozen', n: 'Pizza Cheese 80/20', d: 'Shredded', p: 60.00, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/bigstock-Grated-Cheese-On-The-Table-235197658.webp' },
  { id: 'perihot', c: 'sauce', n: 'AJ Hot Peri Sauce', d: 'Peri sauce', p: 8.25, u: 'l', w: 2.2, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/OLSFC120A_-_OLSFC120_-_Hot_Sauce_Bottle.webp', fav: 1 },
  { id: 'perimild', c: 'sauce', n: 'AJ Mild Peri Sauce', d: 'Peri sauce', p: 8.25, u: 'l', w: 2.2, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/OLSFC121A_-_OLSFC123_-_Mild_Sauce_Bottle.webp' },
  { id: 'lemonherb', c: 'sauce', n: 'AJ Lemon & Herb Peri Sauce', d: 'Peri sauce', p: 8.75, u: 'l', w: 2.2, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/OLSFC122A_-_OLSFC124_-_Lemon_Herb_Sauce_Bottle.webp' },
  { id: 'mangolime', c: 'sauce', n: 'AJ Mango & Lime Peri Sauce', d: 'Peri sauce', p: 10.50, u: 'l', w: 2.2, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/OLSFC118A_-_OLSFC127_-_Mango_Lime_Sauce_Bottle.webp' },
  { id: 'extrahot', c: 'sauce', n: 'AJ Extra Hot Peri Sauce', d: 'Peri sauce', p: 8.75, u: 'l', w: 2.2, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/OLSFC119A_-_OLSFC126_-_Extra_Hot_Sauce_Bottle.webp' },
  { id: 'perisalt', c: 'sauce', n: 'AJ Peri Salt', d: 'Seasoning', p: 12.50, u: 'kg', w: 1, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KESF018_-_Piri_Piri_Salt_Pot.webp' },
  { id: 'ajmild', c: 'sauce', n: 'AJ Mild (marinade)', d: 'Marinade', p: 35.00, u: 'kg', w: 10, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KEAJP124B_-_Mild_Piri_Piri_Baste.webp' },
  { id: 'ajhot', c: 'sauce', n: 'AJ Hot (marinade)', d: 'Marinade', p: 35.00, u: 'kg', w: 10, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KEAJP123B_-_Hot_Piri_Piri_Baste.webp' },
  { id: 'ajxhot', c: 'sauce', n: 'AJ Extra Hot (marinade)', d: 'Marinade', p: 45.00, u: 'kg', w: 10, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KEAJP107B_-_Xtra_Hot_Piri_Piri_Baste.webp' },
  { id: 'ajlh', c: 'sauce', n: 'AJ Lemon & Herb (marinade)', d: 'Marinade', p: 55.00, u: 'kg', w: 10, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KEAJP102B_-_Lemon_Herb_Piri_Piri_Baste.webp' },
  { id: 'ajml', c: 'sauce', n: 'AJ Mango & Lime (marinade)', d: 'Marinade', p: 60.00, u: 'kg', w: 10, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KEAJP126B_-_Mango_Lime_Piri_Piri_Baste.webp' },
  { id: 'ajpiri', c: 'sauce', n: 'AJ Piri Piri Marinade', d: 'Marinade', p: 35.00, u: 'kg', w: 10, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KEAJP1014K_-_Piri_Piri_Marinade.webp' },
  { id: 'ctbase', c: 'sauce', n: 'Chicken Train Base Marinade', d: '2kg', p: 14.50, u: 'kg', w: 2, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/20649777.webp' },
  { id: 'marinadelh', c: 'sauce', n: 'Chicken Train Lemon & Herb', d: '2kg', p: 22.50, u: 'kg', w: 2, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/20430952-ChickenTrainGFLemon_HerbPiriPiriMarinade2kg-Render03.webp' },
  { id: 'marinadexh', c: 'sauce', n: 'Chicken Train Extra Hot', d: '2kg', p: 18.50, u: 'kg', w: 2, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/20288659-ChickenTrainExtraHotPiriPiriMarinade2kg-Render01.webp' },
  { id: 'cthot', c: 'sauce', n: 'Chicken Train Hot', d: '2kg', p: 15.50, u: 'kg', w: 2, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/CEA205.jpg' },
  { id: 'ctmild', c: 'sauce', n: 'Chicken Train Mild', d: '2kg', p: 14.50, u: 'kg', w: 2, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/20288655-ChickenTrainMildPiriPiriMarinade2kg-Render02.webp' },
  { id: 'breading', c: 'sauce', n: 'SFC Breading', d: 'Coating', p: 41.00, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/southern-fry-mix-sfc-boat-16kg-684-dv-p.jpg' },
  { id: 'sfclemon', c: 'sauce', n: 'SFC Lemon Krispy Breading', d: 'Coating', p: 32.00, u: 'kg', w: 10, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Krispy-Lemon.png' },
  { id: 'sfcpremier', c: 'sauce', n: 'SFC Premier Plus', d: 'Coating', p: 75.00, u: 'kg', w: 20, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/sunfsbp20.jpg' },
  { id: 'sfcdip', c: 'sauce', n: 'SFC But-Mil Dip', d: 'Batter dip', p: 75.00, u: 'kg', w: 20, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KESF0174K_-_But_Mil_Dip.webp' },
  { id: 'garlicmayo', c: 'sauce', n: 'Wernsing Mayonnaise', d: '10 litres', p: 21.50, u: 'l', w: 10, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/WERNSING.webp' },
  { id: 'buns', c: 'bread', n: 'Americana 4.5" Buns', d: 'Frozen', p: 11.00, u: 'ea', w: 48, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/5037173000037.jpg' },
  { id: 'buns4', c: 'bread', n: 'Americana 4" Buns', d: 'Frozen', p: 8.50, u: 'ea', w: 48, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/american-4.jpg' },
  { id: 'buns5', c: 'bread', n: 'Americana 5" Buns', d: 'Frozen', p: 11.00, u: 'ea', w: 48, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/5037173100058.jpg' },
  { id: 'baps5', c: 'bread', n: 'Americana 5" Floured Baps', d: 'Frozen', p: 11.00, u: 'ea', w: 48, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/3221_42cfb7fa7c562afa15f62f26373675b2_ba5a0d13-9b3d-4f53-b934-7bb6da40367a.jpg' },
  { id: 'wraps', c: 'bread', n: '12" Tortilla Wraps', d: 'Santa Maria', p: 21.50, u: 'ea', w: 108, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/santa-maria-flour-tortillas-10x10-fronzen_382be137-7958-4c21-b57c-4eeb0b5642f8.jpg' },
  { id: 'wraps10', c: 'bread', n: '10" Tortilla Wraps', d: 'Santa Maria', p: 16.00, u: 'ea', w: 108, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/santa-maria-flour-tortillas-10x10-fronzen.jpg' },
  { id: 'cheese', c: 'bread', n: 'Kerrymaid Burger Cheese Slices', d: 'Slices', p: 8.50, u: 'ea', w: 112, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/kerrymaid-burger-cheese-slices-112pcs.jpg' },
  { id: 'box', c: 'pack', n: 'FC1 Box', d: 'Crispy fried chicken box', p: 18.50, u: 'ea', w: 250, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/64c6821e11e5240ae2f6899c_Chicken-Box-Premium.png', fav: 1 },
  { id: 'fc0', c: 'pack', n: 'FC0 Box', d: 'Crispy fried chicken box', p: 17.50, u: 'ea', w: 250, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/64c6821e11e5240ae2f6899c_Chicken-Box-Premium_f3637784-e69d-44ea-b8df-cac18b82c87d.png' },
  { id: 'fc3', c: 'pack', n: 'FC3 Box', d: 'Crispy fried chicken box', p: 19.50, u: 'ea', w: 250, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/64c6821e11e5240ae2f6899c_Chicken-Box-Premium_0b242d7c-dfe0-4002-89ab-2506796787e4.png' },
  { id: 'dippots', c: 'pack', n: 'Satco 2oz Cups', d: 'Sauce pots', p: 30.00, u: 'ea', w: 1000, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Satco2oz-q1000_8074edit_10_LR.webp' },
  { id: 'satco4', c: 'pack', n: 'Satco 4oz', d: 'Containers', p: 28.50, u: 'ea', w: 1000, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Satco4oz-q1000_8074edit_10_LR.webp' },
  { id: 'satco8', c: 'pack', n: 'Satco 8oz', d: 'Containers', p: 25.00, u: 'ea', w: 500, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/18629-a.webp' },
  { id: 'satco500', c: 'pack', n: 'Satco 500ml', d: 'Containers', p: 37.00, u: 'ea', w: 250, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Satco500ml-q250_8074_10_LR.webp' },
  { id: 'satco650', c: 'pack', n: 'Satco 650ml Containers', d: 'Containers', p: 37.00, u: 'ea', w: 250, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Satco650ml-q250_8074_10_LR.webp' },
  { id: 'serviettes', c: 'pack', n: 'Wipe Up Serviettes', d: 'Napkins', p: 21.00, u: 'ea', w: 5000, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/P8250926-255wx248h_L.webp' },
  { id: 'cans', c: 'drinks', n: 'Coke Cans', d: 'Cans', p: 13.50, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/coke-cans-gb-24x330ml-pack.jpg' },
  { id: 'dietcoke', c: 'drinks', n: 'Diet Coke', d: 'Cans', p: 11.50, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/diet-coke-24x330ml-cans-702196.webp' },
  { id: 'pepsi', c: 'drinks', n: 'Pepsi', d: 'Cans', p: 11.50, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/s-l1600.webp' },
  { id: 'fanta', c: 'drinks', n: 'Fanta', d: 'Cans', p: 11.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/s-l1600_1.webp' },
  { id: 'sevenup', c: 'drinks', n: '7up', d: 'Cans', p: 10.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/7up-Cans-330ml-x-24.webp' },
  { id: 'tango', c: 'drinks', n: 'Tango Orange', d: 'Cans', p: 10.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Tango-Original-Orange-330ml_-Case-of-24-Tango-33429633_550x550_f5c64125-ab4b-40eb-959d-afa0fc32bc7f.webp' },
  { id: 'salaamcola', c: 'drinks', n: 'Salaam Cola 1.5ltr', d: 'Bottles', p: 12.00, u: 'ea', w: 12, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/71FS4xmPmOL.jpg' },
  { id: 'salaamcans', c: 'drinks', n: 'Salaam Cola', d: 'Cans', p: 12.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/61spgG5YhnL._AC_UF894_1000_QL80.jpg' },
  { id: 'salaamdiet', c: 'drinks', n: 'Salaam Diet Cola', d: 'Cans', p: 11.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/SALAAM-NO-SUGAR-pack-of-24-Mocku.webp' },
  { id: 'fruitcans', c: 'drinks', n: 'Salaam Yemonade', d: 'Cans', p: 12.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/SALAAM-YEMONADE-pack-of-24-Mockup.webp' },
  { id: 'salaammango', c: 'drinks', n: 'Salaam Mango', d: 'Cans', p: 11.00, u: 'ea', w: 24, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Labanorange-pack-of-24-Mockup.png' },
  { id: 'water', c: 'drinks', n: 'Saka Water 500ml', d: '24 pack', p: 3.99, u: 'ea', w: 24, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/1673535297598.webp' },
  { id: 'saka15', c: 'drinks', n: 'Saka Water 1.5l', d: '6 pack', p: 2.99, u: 'ea', w: 6, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/CC081225.webp' },
  { id: 'avant', c: 'drinks', n: 'Avant Water', d: 'Pack', p: 4.50, u: 'ea', w: 24, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/Presentation1-13-430x242.jpg' },
  { id: 'deepio', c: 'clean', n: 'Deepio', d: 'Degreaser', p: 18.50, u: 'ea', w: 1, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/P8250960-255wx248h_L.webp' },
  { id: 'bluerolls', c: 'clean', n: 'Blue Rolls', d: 'Pack', p: 7.00, u: 'ea', w: 6, e: 1, vat: 20, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/P8250925-255wx248h_L.webp' },
  { id: 'rice', c: 'misc', n: 'Nasons Basmati Rice', d: 'Sack', p: 31.99, u: 'kg', w: 20, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/E400E3AC-0985-4C58-AE88-1F202D9DC737.png' },
  { id: 'oil', c: 'misc', n: 'KTC Vegetable Oil', d: 'Drum', p: 27.00, u: 'l', w: 20, e: 1, vat: 0, img: 'https://cdn.shopify.com/s/files/1/0975/2710/3790/files/KTC_20_Litre_Veg_4bfe306c6c318.webp' }
];
/* Old demo ids that features or saved baskets may still use → nearest real product. */
NFT.compat = { thigh: 'minifillet', drums: 'nuggets', chops: 'seekh', mutton: 'seekh', mince: 'cseekh', smash: 'cheeseburgers', burgerbox: 'fc0', bags: 'serviettes', hotwings: 'wings' };
/* This week's special (example offer: confirm with Nasons). Sites see their group's own special. */
NFT.special = { id: 'fourway', price: 38.50, title: '4 way cut 1.2', text: 'Example offer for the demo: confirm the real weekly special with Nasons. Same van as your usual order, so there’s no extra delivery.' };
NFT.specialSite = { id: 'periwings', price: 26.50, title: 'Pepe’s flat wings', text: 'Pepe’s marinated flat wings, skin on, 10kg. Example group offer for the demo.' };
NFT.products.forEach(function (p) { if (p.id === NFT.special.id) p.special = NFT.special.price; });

/* List price before the account's Gold tier discount (for the price list). */
NFT.listUplift = 1.06;
/* Price changes since last week (positive = up). Example movements for the demo. */
NFT.priceMoves = { wings: 1.20, breast: -1.50, fries: 0.40, doner: -2.00, cans: 0.30 };

/* Last Friday's order (also the default standing order). */
NFT.lastFriday = { breast: 4, wings: 3, eightway: 2, fries: 6, perihot: 2, box: 1 };
NFT.usualRank = ['breast', 'fries', 'wings', 'eightway', 'perihot', 'box', 'buns', 'cans', 'fourway', 'garlicmayo', 'cheese', 'dippots'];

/* "Goes with" suggestions on add. */
NFT.goesWith = { breast: 'buns', wings: 'perihot', eightway: 'lemonherb', fries: 'box', whole: 'marinadexh', fourway: 'marinadexh', cheeseburgers: 'cheese', doner: 'garlicmayo', minifillet: 'breading', burgers: 'buns', seekh: 'wraps', nuggets: 'dippots' };

/* Backup offers when an item is short. */
NFT.backups = { wings: ['nuggets', 'minifillet'], breast: ['fil200', 'fil140'], fries: ['surecrisp', 'lw99'], eightway: ['fourway', 'whole'] };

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
    { p: 'breast', q: 200, l: 'Breast fillet' }, { p: 'buns', q: 1, l: '4.5" bun' }, { p: 'cheese', q: 1, l: 'Cheese slice' }, { p: 'fries', q: 150, l: 'Chips' }, { p: 'cans', q: 1, l: 'Can of drink' }, { p: 'fc0', q: 1, l: 'FC0 box' } ] },
  { id: 'halfperi', n: '½ peri chicken', price: 8.49, lines: [
    { p: 'whole', q: 700, l: '2 quarters (½ bird)' }, { p: 'marinadexh', q: 30, l: 'Marinade' }, { p: 'perihot', q: 30, l: 'Basting sauce' }, { p: 'box', q: 1, l: 'Box' } ] },
  { id: 'wrap', n: 'Peri chicken wrap', price: 6.29, lines: [
    { p: 'minifillet', q: 120, l: 'Chicken strips' }, { p: 'wraps', q: 1, l: '12" wrap' }, { p: 'perimild', q: 15, l: 'Sauce' }, { p: 'box', q: 1, l: 'Box' } ] },
  { id: 'smashburger', n: 'Double cheeseburger', price: 6.49, lines: [
    { p: 'cheeseburgers', q: 2, l: '2oz cheese burgers' }, { p: 'buns', q: 1, l: '4.5" bun' }, { p: 'cheese', q: 2, l: 'Cheese slices' }, { p: 'fc0', q: 1, l: 'FC0 box' } ] },
  { id: 'donerbox', n: 'Doner box', price: 7.99, lines: [
    { p: 'doner', q: 180, l: 'Doner meat' }, { p: 'fries', q: 150, l: 'Chips' }, { p: 'garlicmayo', q: 30, l: 'Mayo' }, { p: 'box', q: 1, l: 'Box' } ] }
];
NFT.channels = [
  { id: 'counter', n: 'Counter / own app', pct: 0, fixed: 0 },
  { id: 'je', n: 'Just Eat', pct: 14, fixed: 0.50 },
  { id: 'ue', n: 'Uber Eats', pct: 13, fixed: 0 },
  { id: 'dr', n: 'Deliveroo', pct: 14, fixed: 0 }
];

/* Out-of-hours locker bays (demo stock). */
NFT.locker = [
  { bay: 'C1', t: 'chilled', p: 'breast', n: 'Chicken Breast', size: '5kg pack', price: 28.50, left: 3 },
  { bay: 'C2', t: 'chilled', p: 'wings', n: 'Ceekays Hotwings', size: 'Half case', price: 18.50, left: 2 },
  { bay: 'C3', t: 'chilled', p: 'eightway', n: '8 Way Cut 1.8', size: '5 birds', price: 24.50, left: 4 },
  { bay: 'F1', t: 'frozen', p: 'fries', n: 'McCain 3/8', size: 'Half case', price: 7.90, left: 6 },
  { bay: 'F2', t: 'frozen', p: 'doner', n: 'Fakir Doner 10kg', size: '10kg cone', price: 34.50, left: 1 },
  { bay: 'A1', t: 'ambient', p: 'perihot', n: 'AJ Hot Peri Sauce', size: '1 tub', price: 8.95, left: 5 },
  { bay: 'A2', t: 'ambient', p: 'box', n: 'FC1 Box', size: '100 boxes', price: 8.90, left: 0 }
];

/* Kitchen guides per cut. */
NFT.cuts = [
  { id: 'breast', n: 'Breast fillets', store: '0–4°C', life: '3–4 days chilled · 6 months frozen', prep: 'Trim, butterfly anything over 220g so it cooks evenly.', cook: 'Grill 7–9 min a side', core: '75°C core', portion: '180–220g per burger or plate' },
  { id: 'wings', n: 'Wings', store: '0–4°C', life: '2–3 days chilled · 6 months frozen', prep: 'Joint into drum and flat, dry well, marinate 4–24h.', cook: 'Grill 18–22 min turning, or fry 10–12 min at 170°C', core: '75°C core', portion: '6 pieces ≈ 300g' },
  { id: 'eightway', n: '8-way cut', store: '0–4°C', life: '2–3 days chilled', prep: 'Score thighs and drums to the bone for even cooking.', cook: 'Pressure fry 10–12 min, or open fry 14–16 min at 165°C', core: '75°C core', portion: '2 or 3 pieces per meal' },
  { id: 'whole', n: 'Whole bird (peri)', store: '0–4°C', life: '3 days chilled', prep: 'Spatchcock, score, marinate overnight.', cook: 'Steam-oven 25 min, finish on the grill 8–10 min', core: '75°C in the thigh', portion: '½ bird ≈ 700g raw' },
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
  breading: ['wheat (gluten)', 'celery', 'mustard'], nuggets: ['wheat (gluten)'],
  buns: ['wheat (gluten)', 'milk', 'egg', 'soya'], wraps: ['wheat (gluten)'], cheese: ['milk'],
  garlicmayo: ['egg', 'mustard'], perihot: [], perimild: [], lemonherb: [], mangolime: [], extrahot: [],
  marinadelh: ['mustard'], marinadexh: ['mustard'], burgers: ['sulphites'], doner: ['wheat (gluten)', 'soya', 'milk'], seekh: []
};
/* Out of stock this week (notify me when back). */
NFT.oos = { pizzacheese: 'Back Monday (example)' };
/* Bundles built from what sells together. */
NFT.bundles = [
  { id: 'starter', n: 'Takeaway starter kit', s: 'For a new or relaunching shop', items: { breast: 2, wings: 2, fries: 4, perihot: 2, box: 1, dippots: 1 } },
  { id: 'friday', n: 'Friday peak pack', s: 'Top-up for the busiest night', items: { wings: 2, eightway: 1, fries: 3, cans: 1 } },
  { id: 'smashnight', n: 'Burger night', s: 'Cheese burgers, buns, slices, boxes', items: { cheeseburgers: 2, buns: 2, cheese: 1, fc0: 1 } }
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
    periwings: { s: 'lock', band: 27.00 }, perifillet: { s: 'lock', band: 61.00 }, pinner: { s: 'lock', band: 60.50 }, pwhole: { s: 'lock', band: 43.00 },
    breast: { s: 'ok', band: 50.50 }, eightway: { s: 'ok', band: 43.00 }, fourway: { s: 'ok', band: 40.00 }, whole: { s: 'ok', band: 40.00 }, minifillet: { s: 'ok', band: 57.50 },
    fries: { s: 'lock', band: 13.20 }, perihot: { s: 'lock', band: 8.00 }, perimild: { s: 'lock', band: 8.00 }, lemonherb: { s: 'lock', band: 8.50 },
    extrahot: { s: 'ok', band: 8.50 }, mangolime: { s: 'ok', band: 10.20 }, perisalt: { s: 'ok', band: 12.20 }, marinadexh: { s: 'ok', band: 18.00 }, marinadelh: { s: 'ok', band: 22.00 },
    box: { s: 'lock', band: 18.00 }, fc0: { s: 'ok', band: 17.00 }, fc3: { s: 'ok', band: 19.00 }, dippots: { s: 'ok', band: 29.20 }, satco8: { s: 'ok', band: 24.40 }, serviettes: { s: 'ok', band: 20.50 },
    buns: { s: 'ok', band: 10.70 }, wraps: { s: 'ok', band: 21.00 }, cheese: { s: 'ok', band: 8.30 }, garlicmayo: { s: 'ok', band: 21.00 },
    cans: { s: 'ok', band: 13.20 }, dietcoke: { s: 'ok', band: 11.20 }, salaamcola: { s: 'ok', band: 11.70 }, salaamcans: { s: 'ok', band: 11.70 }, water: { s: 'ok', band: 3.90 },
    nuggets: { s: 'ok', band: 26.80 }, wings: { s: 'ok', band: 31.20 }, deepio: { s: 'ok', band: 18.00 }, bluerolls: { s: 'ok', band: 6.80 }, oil: { s: 'ok', band: 26.50 }
  },
  approvals: [
    { id: 'A-118', site: 'burypark', who: 'Sana', when: 'Today 11:42', total: 812.40, lines: { breast: 6, wings: 6, fries: 8, box: 2 }, why: 'Over £600' },
    { id: 'A-117', site: 'dunstable2', who: 'Bilal K', when: 'Today 09:15', total: 96.00, lines: { cheeseburgers: 2, cheese: 1, buns: 2 }, why: 'Off-list items: 2oz cheese burgers', offList: ['cheeseburgers'] }
  ],
  staff: [
    { n: 'Faisal', role: 'Owner', site: 'All sites' }, { n: 'Hamza', role: 'Manager', site: 'Dunstable Road' }, { n: 'Sana', role: 'Manager', site: 'Bury Park' },
    { n: 'Usman', role: 'Manager', site: 'Dunstable' }, { n: 'Bilal K', role: 'Manager', site: 'Bedford' }, { n: 'Aisha', role: 'Manager', site: 'Leighton Buzzard' },
    { n: 'Danyal', role: 'Kitchen staff', site: 'Dunstable Road' }, { n: 'Ayaan', role: 'Kitchen staff', site: 'Bury Park' }
  ],
  /* Group-wide deals (HQ-funded or volume tiers across all sites) */
  offers: [
    { id: 'o1', n: 'Wings week', d: 'HQ funds £2 off every case of Pepe’s flat wings at all sites, 5–11 Jan', items: ['periwings'], off: 2, on: true },
    { id: 'o2', n: 'Group volume tier', d: '200+ cases of breast a month across the group: £1.20 off a case for every site', items: ['breast'], tier: 200, off: 1.2, progress: 164, on: true },
    { id: 'o4', n: 'Volume rebate (shown openly)', d: '1.5% back on group spend, shared with every site pro rata by spend. £1,842.60 so far this year.', on: true },
    { id: 'o3', n: 'New site launch pack', d: 'Opening stock for a new site at HQ prices, first delivery free', pack: { pwhole: 4, periwings: 4, perifillet: 3, fries: 8, perihot: 3, perimild: 2, lemonherb: 2, marinadexh: 2, box: 3, dippots: 2 }, on: true }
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

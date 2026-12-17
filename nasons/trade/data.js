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
NFT.locker = [];   /* out-of-hours locker switched off for now */
NFT.lockerDemo = [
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
  { id: 'starter', kind: 'basics', n: 'Takeaway starter kit', s: 'For a new or relaunching shop', pitch: 'Everything to open the doors on day one, nothing you won’t sell.', items: { breast: 2, wings: 2, fries: 4, perihot: 2, box: 1, dippots: 1 } },
  { id: 'friday', kind: 'party', n: 'Friday peak pack', s: 'Top-up for the busiest night', pitch: 'Never say “sorry, sold out” on a Friday again.', items: { wings: 2, eightway: 1, fries: 3, cans: 1 } },
  { id: 'smashnight', kind: 'recipe', recipe: 'smash', n: 'Burger night', s: 'Cheese burgers, buns, slices, boxes', pitch: 'A full burger menu from one order, priced per burger in the calculator.', items: { cheeseburgers: 2, buns: 2, cheese: 1, fc0: 1 } }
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

/* Kitchen guide picker (owner 16 Dec): product → what you're making → how-to, temps, yield, menu idea, what you'll need.
   portion: grams raw per portion (kg products) or units per portion (each products). sell: suggested menu price inc VAT.
   extra: rough cost of the other ingredients/packaging per portion (bun, sauce, rice, box…). Prices are guides only. */
NFT.kg = {
  items: [
    { id: 'breast', n: 'Chicken breast fillets', p: 'breast', dishes: ['periGrill', 'butterfly', 'crispyBurger', 'tikka', 'curry', 'wrapStrips', 'biryani', 'shawarma'] },
    { id: 'strips', n: 'Chicken strips', p: 'minifillet', dishes: ['crispyStrips', 'wrapStrips', 'periStrips', 'riceBowl'] },
    { id: 'eightway', n: '8 way cut chicken', p: 'eightway', dishes: ['friedPieces', 'karahiBone', 'biryaniBone', 'tandoori'] },
    { id: 'fourway', n: '4 way cut (quarters)', p: 'fourway', dishes: ['periQuarter', 'roastQuarter', 'curryBone'] },
    { id: 'pwhole', n: 'Pepe’s marinated chicken', p: 'pwhole', dishes: ['pepesHalf'] },
    { id: 'pwings', n: 'Pepe’s flat wings', p: 'periwings', dishes: ['periWings', 'tandooriWings'] },
    { id: 'hotwings', n: 'Ceekays hot wings', p: 'wings', dishes: ['hotWings'] },
              { id: 'doner', n: 'Doner cone', p: 'doner', dishes: ['donerWrap', 'donerBox'] },
    { id: 'seekh', n: 'Lamb seekh kebabs (frozen)', p: 'seekh', dishes: ['seekhWrap', 'kebabCurry', 'mixedGrill'] },
    { id: 'burgers', n: '4oz beef burgers', p: 'burgers', dishes: ['beefBurger', 'doubleBurger'] },
    { id: 'nuggets', n: 'Ceekays nuggets', p: 'nuggets', dishes: ['kidsMeal'] }
  ],
  kitchens: [
    { id: 'peri', n: 'Peri-peri', pick: { breast: 'periGrill', strips: 'periStrips', fourway: 'periQuarter', pwhole: 'pepesHalf', pwings: 'periWings' } },
    { id: 'fried', n: 'Fried chicken', pick: { breast: 'crispyBurger', strips: 'crispyStrips', eightway: 'friedPieces', hotwings: 'hotWings', nuggets: 'kidsMeal' } },
    { id: 'burger', n: 'Burgers', pick: { breast: 'crispyBurger', burgers: 'doubleBurger', strips: 'crispyStrips' } },
    { id: 'kebab', n: 'Kebab & grill', pick: { breast: 'shawarma', doner: 'donerWrap', seekh: 'mixedGrill', eightway: 'tandoori' } },
    { id: 'curry', n: 'Curry house', pick: { breast: 'curry', eightway: 'karahiBone', fourway: 'curryBone', seekh: 'kebabCurry' } },
    { id: 'cafe', n: 'Café', pick: { breast: 'wrapStrips', strips: 'riceBowl', burgers: 'beefBurger', nuggets: 'kidsMeal' } }
  ],
  dishes: {
    periGrill: { n: 'Peri-peri grilled fillet', method: 'Chargrill', time: '12–16 min', heat: 'Medium-hot grill', portion: 200, sell: 8.99, extra: 1.10, menu: 'Peri fillet with chips & a drink', need: ['ajhot', 'ajlh', 'fries', 'box'],
      steps: ['Butterfly anything over 220g so every piece cooks in the same time.', 'Marinate 4–24h in the fridge: about 60g peri marinade per kilo.', 'Grill skin-side down first, turn every 3–4 min, keep it moving off the hottest spot.', 'Probe the thickest piece: 75°C core. Baste with sauce after, not before, so it doesn’t burn.', 'Rest 2 min, slice against the grain if it’s going in a wrap.'] },
    butterfly: { n: 'Butterflied, flame-grilled', method: 'Chargrill', time: '8–10 min', heat: 'Hot grill', portion: 200, sell: 9.49, extra: 1.10, menu: 'Butterfly fillet burger or plate', need: ['ajlh', 'buns', 'fries', 'box'],
      steps: ['Lay the fillet flat, slice sideways through the middle, stop 1cm from the edge.', 'Open like a book and press to an even thickness.', 'Marinate at least 2h.', 'Grill 4–5 min a side on a hot grill; thin and even means fast and juicy.', 'Probe: 75°C core.'] },
    crispyBurger: { n: 'Crispy fillet burger', method: 'Deep fry', time: '6–8 min', heat: 'Fryer 170°C', portion: 180, sell: 6.99, extra: 0.95, menu: 'Crispy fillet burger, cheese, mayo', need: ['breading', 'sfcdip', 'buns', 'cheese', 'garlicmayo', 'box'],
      steps: ['Butterfly or flatten to about 1.5cm so it cooks through before the coating over-browns.', 'Dip in the wet mix (SFC But-Mil dip), then press firmly into the breading; double dip for extra crunch.', 'Rest 5 min so the coating sets.', 'Fry at 170°C for 6–8 min until deep golden.', 'Probe: 75°C core, then drain 1 min before building the burger.'] },
    tikka: { n: 'Chicken tikka skewers', method: 'Grill or tandoor', time: '10–12 min', heat: 'Hot grill / tandoor', portion: 200, sell: 7.49, extra: 0.60, menu: 'Tikka starter or tikka wrap', need: ['ajpiri', 'wraps', 'garlicmayo'],
      steps: ['Cut into 3–4cm cubes, all the same size.', 'Marinate in yoghurt, spices and lemon 4–24h.', 'Skewer with small gaps so heat gets round each piece.', 'Grill 10–12 min, turning, until charred at the edges.', 'Probe a middle cube: 75°C core.'] },
    curry: { n: 'Chicken curry / karahi (boneless)', method: 'Pan or karahi', time: '20–25 min', heat: 'Medium heat', portion: 180, sell: 8.99, extra: 0.90, menu: 'Chicken karahi with rice or naan', need: ['rice', 'oil'],
      steps: ['Cut into large even chunks so they stay juicy.', 'Cook the masala (onion, tomato, garlic, ginger) until the oil separates.', 'Add the chicken, seal on high heat, then simmer 15–20 min.', 'Probe the largest piece: 75°C core.', 'Batch cook? Cool to below 8°C within 90 min and reheat to 75°C.'] },
    wrapStrips: { n: 'Chicken wraps & strips', method: 'Grill or griddle', time: '6–8 min', heat: 'Hot griddle', portion: 150, sell: 6.49, extra: 0.70, menu: 'Peri or tikka chicken wrap', need: ['wraps', 'ajmild', 'garlicmayo', 'satco4'],
      steps: ['Slice fillets into 1.5cm strips.', 'Toss in marinade, 30 min minimum.', 'Griddle hot for 6–8 min, turning.', 'Probe the thickest strip: 75°C core.', 'Warm the wrap 10 seconds a side so it doesn’t crack.'] },
    biryani: { n: 'Chicken biryani', method: 'Layer & steam (dum)', time: '45–55 min', heat: 'Low, sealed pot', portion: 200, sell: 9.49, extra: 0.80, menu: 'Chicken biryani with raita', need: ['rice', 'oil'],
      steps: ['Marinate chunks in yoghurt and spice 2h+.', 'Part-cook the basmati (70%) in salted water.', 'Cook the chicken in its masala until nearly done.', 'Layer rice over the chicken, seal the lid, steam on low 20–25 min.', 'Probe the chicken: 75°C core.'] },
    shawarma: { n: 'Chicken shawarma', method: 'Griddle or vertical grill', time: '10–12 min', heat: 'Hot griddle', portion: 170, sell: 7.49, extra: 0.75, menu: 'Shawarma wrap with garlic sauce', need: ['wraps', 'garlicmayo', 'satco4'],
      steps: ['Slice fillets thin (5–8mm).', 'Marinate with garlic, lemon and shawarma spice overnight.', 'Cook on a hot griddle in a single layer, don’t crowd it.', 'Probe: 75°C core.', 'Roll in a warm wrap with garlic sauce and pickles.'] },
    crispyStrips: { n: 'Crispy strips / tenders', method: 'Deep fry', time: '4–5 min', heat: 'Fryer 170°C', portion: 150, sell: 5.99, extra: 0.70, menu: '3 or 5 strips with a dip', need: ['breading', 'sfcdip', 'fc0', 'dippots'],
      steps: ['Dip in wet mix, then breading; press firmly.', 'Rest 5 min for the coating to set.', 'Fry 4–5 min at 170°C.', 'Probe the thickest strip: 75°C core.', 'Drain and serve with a dip pot.'] },
    periStrips: { n: 'Peri-peri strips', method: 'Grill', time: '6–8 min', heat: 'Hot grill', portion: 150, sell: 5.99, extra: 0.60, menu: 'Peri strips & rice', need: ['ajhot', 'rice', 'satco650'],
      steps: ['Marinate 2h+.', 'Grill hot, turning often.', 'Probe: 75°C core.', 'Sauce after cooking.'] },
    riceBowl: { n: 'Chicken rice bowl', method: 'Griddle', time: '6–8 min', heat: 'Hot griddle', portion: 130, sell: 7.99, extra: 1.00, menu: 'Peri chicken rice bowl with salad', need: ['rice', 'perimild', 'satco650'],
      steps: ['Season or marinate the strips.', 'Griddle hot, single layer.', 'Probe: 75°C core.', 'Serve on rice with salad and a drizzle of sauce.'] },
    friedPieces: { n: 'Fried chicken pieces (bucket)', method: 'Pressure or open fry', time: '12–16 min', heat: 'Fryer 165°C', portion: 2, unit: 'pieces', sell: 5.49, extra: 0.60, menu: '2 or 3 piece meal, or a family bucket', need: ['breading', 'sfcdip', 'fc3', 'fries'],
      steps: ['Score thighs and drums to the bone so they cook evenly.', 'Wet dip, then breading, pressing well.', 'Pressure fry 10–12 min or open fry 14–16 min at 165°C.', 'Probe the biggest thigh at the bone: 75°C core.', 'Hold no longer than your food safety plan allows (usually 90 min at 63°C+).'] },
    karahiBone: { n: 'Chicken karahi on the bone', method: 'Karahi', time: '25–30 min', heat: 'High then medium', portion: 300, sell: 10.99, extra: 0.80, menu: 'Half or full chicken karahi with naan', need: ['oil', 'rice'],
      steps: ['Use 8 way cut: the bone gives the gravy body.', 'Fry garlic, ginger and tomato hard until it breaks down.', 'Add chicken and cook on high, tossing, 10 min.', 'Lower the heat, cover, cook 12–15 min until tender.', 'Probe the thickest piece at the bone: 75°C core.'] },
    biryaniBone: { n: 'Chicken biryani on the bone', method: 'Layer & steam (dum)', time: '55–65 min', heat: 'Low, sealed pot', portion: 250, sell: 9.99, extra: 0.80, menu: 'Biryani with raita', need: ['rice', 'oil'],
      steps: ['Marinate pieces 4h+ in yoghurt and spice.', 'Part-cook the rice (70%).', 'Cook the chicken in masala until nearly done.', 'Layer, seal and steam on low 25–30 min.', 'Probe at the bone: 75°C core.'] },
    tandoori: { n: 'Tandoori chicken', method: 'Tandoor or hot oven', time: '25–30 min', heat: 'Oven 220°C', portion: 300, sell: 8.49, extra: 0.40, menu: 'Quarter or half tandoori with salad', need: ['ajpiri'],
      steps: ['Slash to the bone every 2cm.', 'Marinate in yoghurt and tandoori spice overnight.', 'Roast at 220°C or in the tandoor, 25–30 min.', 'Probe at the bone: 75°C core.'] },
    periQuarter: { n: 'Peri-peri quarter / half', method: 'Steam-oven then grill', time: '30–35 min', heat: 'Oven 180°C + grill', portion: 1, unit: 'quarter', sell: 6.49, extra: 0.90, menu: 'Quarter chicken & 2 sides', need: ['ajhot', 'fries', 'fc3'],
      steps: ['Score the quarters, marinate overnight.', 'Cook through in the oven (180°C, 20–25 min) or steam-oven.', 'Finish on the grill 6–8 min for char.', 'Probe the thigh: 75°C core.', 'Baste and serve.'] },
    roastQuarter: { n: 'Roast chicken quarters', method: 'Oven', time: '35–40 min', heat: 'Oven 200°C', portion: 1, unit: 'quarter', sell: 5.99, extra: 0.70, menu: 'Roast quarter with rice', need: ['rice', 'oil'],
      steps: ['Season or marinate.', 'Roast at 200°C for 35–40 min.', 'Probe the thigh: 75°C core.', 'Rest 5 min.'] },
    curryBone: { n: 'Chicken curry on the bone', method: 'Pot', time: '35–40 min', heat: 'Medium then low', portion: 1, unit: 'quarter', sell: 8.99, extra: 0.80, menu: 'Desi chicken curry with rice', need: ['rice', 'oil'],
      steps: ['Cut quarters in two if you want smaller pieces.', 'Cook the masala until the oil separates.', 'Add chicken, seal, then simmer covered 25–30 min.', 'Probe at the bone: 75°C core.'] },
    pepesHalf: { n: 'Pepe’s peri half chicken', method: 'Grill (brand spec)', time: '25–30 min', heat: 'Brand grill settings', portion: 1, unit: 'half', sell: 8.99, extra: 1.00, menu: 'Half chicken & 2 sides', need: ['fries'],
      steps: ['Already marinated: keep chilled, use within its date.', 'Follow the Pepe’s brand cook card for grill time and baste.', 'Turn as per spec, don’t press.', 'Probe the thigh: 75°C core.'] },
    periWings: { n: 'Peri wings', method: 'Grill', time: '18–22 min', heat: 'Medium grill', portion: 300, sell: 5.99, extra: 0.50, menu: '6 or 10 peri wings', need: ['fc0', 'dippots'],
      steps: ['Pat dry so the skin crisps.', 'Grill 18–22 min, turning every 4 min.', 'Probe the biggest wing: 75°C core.', 'Baste with sauce at the end.'] },
    tandooriWings: { n: 'Tandoori wings', method: 'Oven or tandoor', time: '20–25 min', heat: 'Oven 220°C', portion: 300, sell: 5.99, extra: 0.40, menu: 'Tandoori wings starter', need: ['dippots'],
      steps: ['Marinate in yoghurt and tandoori spice 4h+.', 'Roast at 220°C on a rack, 20–25 min.', 'Probe: 75°C core.'] },
    hotWings: { n: 'Crispy hot wings', method: 'Deep fry from frozen', time: '8–10 min', heat: 'Fryer 175°C', portion: 6, unit: 'wings', sell: 4.99, extra: 0.40, menu: '6 or 10 hot wings box', need: ['fc0', 'dippots'],
      steps: ['Cook from frozen, don’t thaw.', 'Small batches so the oil stays hot.', 'Fry 8–10 min at 175°C (check the pack).', 'Probe the biggest wing: 75°C core.'] },
    donerWrap: { n: 'Doner wrap / naan', method: 'Vertical grill', time: 'Shave as it cooks', heat: 'Full heat', portion: 150, sell: 7.49, extra: 0.70, menu: 'Doner in naan or wrap', need: ['wraps', 'garlicmayo', 'satco4'],
      steps: ['Thaw the cone in the fridge 12h, never at room temperature.', 'Cook the outside fully before shaving.', 'Shave thin and only cooked meat.', 'Check each batch: 75°C. Cone off and cooled within 2h at close.'] },
    donerBox: { n: 'Doner meat & chips box', method: 'Vertical grill', time: 'Shave as it cooks', heat: 'Full heat', portion: 170, sell: 7.99, extra: 0.80, menu: 'Doner meat & chips', need: ['fries', 'fc3', 'garlicmayo'],
      steps: ['Same safe cone routine as above.', 'Fry chips fresh.', 'Shaved meat: 75°C.', 'Box, sauce, serve.'] },
    kebabCurry: { n: 'Seekh kebab curry', method: 'Grill, then simmer', time: '25–30 min', heat: 'Hot grill, then low simmer', portion: 3, unit: 'kebabs', sell: 8.99, extra: 0.80, menu: 'Kebab curry with rice or naan', need: ['rice', 'oil'],
      steps: ['Grill or pan-sear the frozen kebabs until browned all over (8–10 min).', 'Cook your curry masala (onion, tomato, garlic, ginger) until the oil separates.', 'Cut the kebabs into chunks if you like, add to the sauce.', 'Simmer 10–15 min so they take on the flavour.', 'Piping hot, 75°C, before serving.'] },
    seekhWrap: { n: 'Seekh kebab wrap', method: 'Grill from frozen', time: '8–10 min', heat: 'Hot grill', portion: 2, unit: 'kebabs', sell: 5.99, extra: 0.60, menu: 'Seekh wrap with salad & sauce', need: ['wraps', 'garlicmayo'],
      steps: ['Cook from frozen (check the box).', 'Grill 8–10 min, turning.', 'Probe: 75°C core.', 'Wrap with salad and sauce.'] },
    mixedGrill: { n: 'Mixed grill', method: 'Grill', time: '12–15 min', heat: 'Hot grill', portion: 2, unit: 'kebabs', sell: 13.99, extra: 3.50, menu: 'Seekh, tikka & wings platter', need: ['breast', 'wraps'],
      steps: ['Start the thickest items first.', 'Add seekh kebabs for the last 8–10 min.', 'Probe each item: 75°C core.', 'Serve on a platter with naan and salad.'] },
    beefBurger: { n: 'Classic beef burger', method: 'Griddle', time: '6–8 min', heat: 'Hot griddle', portion: 1, unit: 'patty', sell: 5.49, extra: 0.80, menu: 'Cheeseburger meal', need: ['buns', 'cheese', 'box', 'fries'],
      steps: ['Cook from frozen on a hot griddle.', '3–4 min a side.', 'Burgers: 75°C core.', 'Cheese on for the last 30 seconds.'] },
    doubleBurger: { n: 'Double cheeseburger', method: 'Griddle', time: '7–9 min', heat: 'Hot griddle', portion: 2, unit: 'patties', sell: 6.99, extra: 0.90, menu: 'Double cheeseburger meal', need: ['buns', 'cheese', 'box', 'fries'],
      steps: ['Two patties on together.', '3–4 min a side.', 'Burgers: 75°C core.', 'Cheese between the patties.'] },
    kidsMeal: { n: 'Kids nugget meal', method: 'Deep fry from frozen', time: '4–5 min', heat: 'Fryer 175°C', portion: 120, sell: 3.99, extra: 0.70, menu: '5 nuggets, chips & a drink', need: ['fries', 'fc0', 'cans'],
      steps: ['Cook from frozen.', 'Fry 4–5 min at 175°C (check the pack).', 'Probe: 75°C core.', 'Serve with chips.'] }
  }
};

/* One-line sales hooks (owner 16 Dec): every suggested product gets a short reason to buy, about the kitchen's customers and profit. */
NFT.pitch = {
  breast: 'Your best all-rounder: burgers, wraps, peri plates and curry from one case 💪',
  fil200: 'Big even fillets: one cook time, perfect for butterfly burgers.',
  fil140: 'Smaller fillets that fit a bun perfectly, less trimming, less waste.',
  minifillet: 'Strips are pure profit: 3 for a box, 5 for a meal, cook in 5 minutes.',
  eightway: 'The fried chicken and karahi favourite: on the bone means flavour customers come back for.',
  fourway: 'Quarters for peri or tandoori plates: a proper main course at a great margin.',
  whole: 'Bigger quarters for half-chicken plates that look generous on the plate.',
  pola: 'Special cut for burgers: consistent size, every bun looks the same.',
  pwhole: 'Brand spec Pepe’s chicken: marinated and ready, straight to the grill.',
  pinner: 'Pepe’s inner fillets: quick-cook favourite for wraps and kids’ meals.',
  perifillet: 'Pepe’s fillets, marinated to spec: no prep, same taste at every site.',
  periwings: 'Wings sell on every order: an easy add-on at a big margin 🔥',
  wings: 'Cook from frozen in 8 minutes: hot wings are the easiest upsell on the menu 🔥',
  nuggets: 'Kids’ meals sorted: nuggets, chips, drink, done.',
  seekh: 'Try a seekh kebab karahi: sear them, drop into your masala for 10 minutes, and it’s a new dish for pennies 😋',
  cseekh: 'Chicken seekh for wraps and mixed grills: cooks from frozen in minutes.',
  doner: 'Doner shifts fast on a Friday night: wraps, boxes and naan from one cone.',
  burgers: 'Quick 4oz patties: a cheeseburger meal in under 8 minutes.',
  cheeseburgers: 'Smaller patties for doubles and kids’ burgers: stack two and charge more.',
  fries: 'Thin, crispy and quick: chips that keep customers ordering.',
  breading: 'The crunch that sells fried chicken: one bag coats a lot of pieces.',
  sfcdip: 'Wet dip first, breading second: the double crunch customers notice.',
  ajhot: 'Peri marinade that does the work for you: flavour all the way through.',
  ajlh: 'Lemon & herb for customers who want flavour without the heat.',
  ajmild: 'A mild that still tastes of peri: good for families.',
  ajpiri: 'Classic piri piri base: the go-to for grills.',
  perihot: 'A sauce bottle on every table sells more peri 🌶️',
  garlicmayo: 'Garlic mayo makes wraps and burgers: one tub goes a long way.',
  buns: 'Soft buns that hold a big fillet: the burger looks as good as it tastes.',
  wraps: 'Wraps turn any grilled chicken into a quick lunch seller.',
  cheese: 'Add cheese, add 50p: the easiest upgrade on the menu.',
  box: 'Branded-style boxes keep food hot on the way home.',
  fc0: 'Small boxes for strips, wings and sides.',
  fc3: 'Big boxes for meals and buckets.',
  dippots: 'Dip pots: charge for an extra sauce and customers happily pay.',
  satco4: 'Sauce pots that don’t leak in the bag.',
  satco650: 'Rice and curry containers that stack in the bag.',
  rice: 'Nasons basmati: long grains that hold up in biryani and on the hot plate.',
  oil: 'Fryer oil in bulk: steady price, fewer runs to the cash & carry.',
  cans: 'Make it a meal: a can adds profit to every order 🥤'
};

/* EXAMPLE trade deals (clearly labelled). Real deals set by Nasons. */
NFT.deals = [
  { id: 'vol10', example: true, photo: 'trade-volume', t: 'Volume deal: 10 cases of hotwings, 11th free', s: 'Trade accounts only. Mix hot and spicy.', terms: 'Order 10 cases of Ceekays hotwings for one delivery and the 11th case is free. Trade accounts only, one per delivery. Example deal.', p: 'wings', q: 10 },
  { id: 'month500', example: true, photo: 'trade-bundle', t: 'Spend £500 a month, free delivery all month', s: 'Every van, every day, once you pass £500.', terms: 'Counted on invoices dated in the calendar month, ex VAT. Example deal.' }
];

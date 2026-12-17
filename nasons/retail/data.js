/* ==========================================================================
   Nasons Farm Fresh · retail demo data
   DEMO PRICES – replace with Nasons price list.
   Every price on the retail app comes from this file (products, cut extras,
   delivery fee, thresholds, bundles). Nothing else holds a price.
   ========================================================================== */
window.NF = window.NF || {};

NF.SHOP = {
  name: 'Nasons Farm Fresh', addr: '97–105 Wingate Rd, Luton LU4 8QA',
  open: [9, 19],               // counter hours used for collection slots (9am–7pm)
  deliveryFee: 3.49,           // DEMO PRICE
  freeDeliveryOver: 35,        // DEMO PRICE
  minDelivery: 20,             // DEMO PRICE
  freeMarinadeOver: 50,        // DEMO PRICE: free 500g in-house marinade
  stampOver: 20,               // one stamp per order over £20
  stampsForReward: 10,
  deliverPrefixes: ['LU1', 'LU2', 'LU3', 'LU4', 'LU5'],
  soonPrefixes: ['LU6', 'LU7']
};

NF.CATS = [
  { id: 'chicken', en: 'Chicken', ur: 'مرغی (chicken)' },
  { id: 'lamb', en: 'Lamb', ur: 'بکرا (lamb)' },
  { id: 'beef', en: 'Beef', ur: 'گائے (beef)' },
  { id: 'marinated', en: 'Marinated', ur: 'مصالحہ لگا (marinated)' },
  { id: 'frozen', en: 'Frozen', ur: 'فروزن (frozen)' },
  { id: 'sauces', en: 'Sauces', ur: 'ساس (sauces)' },
  { id: 'dry', en: 'Rice & dry', ur: 'چاول اور راشن' }
];

/* Cut styles. extra = DEMO PRICE added per item (each) or per kg. */
NF.CUTS = {
  whole:   { en: 'Whole', ur: 'ثابت (whole)', d: 'whole' },
  four:    { en: '4-way', ur: 'چار ٹکڑے (4-way)', d: 'four' },
  eight:   { en: '8-way', ur: 'آٹھ ٹکڑے (8-way)', d: 'eight' },
  curry:   { en: 'Curry cut', ur: 'کڑاہی کٹ (curry cut)', d: 'curry' },
  butter:  { en: 'Butterfly', ur: 'بٹر فلائی (butterfly)', d: 'butter' },
  bonelessW: { en: 'Boneless', ur: 'بوٹی (boneless)', d: 'boneless', extra: 1.50 },
  fillet:  { en: 'Whole fillets', ur: 'پورے فلے (fillets)', d: 'fillet' },
  strips:  { en: 'Strips', ur: 'لمبی پٹیاں (strips)', d: 'strips' },
  diced:   { en: 'Diced (boti)', ur: 'بوٹی (diced)', d: 'diced' },
  mince:   { en: 'Minced', ur: 'قیمہ (mince)', d: 'mince', extra: 0.50 },
  bonein:  { en: 'Bone-in pieces', ur: 'ہڈی والی بوٹی (bone-in)', d: 'curry' },
  lwhole:  { en: 'Whole leg', ur: 'پوری ران (whole)', d: 'leg' },
  lhalf:   { en: 'Halved', ur: 'آدھی آدھی (halved)', d: 'leghalf' },
  steak:   { en: 'Steaks', ur: 'سٹیک (steaks)', d: 'steak' },
  chops2:  { en: 'Single chops', ur: 'ایک ایک چانپ', d: 'chops' },
  rack:    { en: 'Rack (uncut)', ur: 'پورا ریک (rack)', d: 'rack' },
  frenched:{ en: 'Frenched', ur: 'صاف ہڈی (frenched)', d: 'frenched', extra: 1.00 }
};

NF.SIZES = { small: { en: 'Small', ur: 'چھوٹی' }, medium: { en: 'Medium', ur: 'درمیانی' }, large: { en: 'Large', ur: 'بڑی' } };
NF.TRIMS = { on: { en: 'Leave fat on', ur: 'چربی رہنے دیں' }, trim: { en: 'Trimmed', ur: 'چربی کم' }, lean: { en: 'Extra lean', ur: 'بالکل صاف (lean)', extra: 0.80 } };
NF.GRADES = { std: { en: 'Standard 20% fat', ur: 'عام (20% fat)' }, lean: { en: 'Lean 10% fat', ur: 'کم چربی (10% fat)', extra: 1.00 }, xlean: { en: 'Extra lean 5%', ur: 'بالکل کم (5% fat)', extra: 2.00 } };

/* Products. unit: 'each' (price per item) | 'kg' (price per kg, choose weight) | 'pack'.
   ill: drawn illustration key (ill.js) when there is no cut-out photo. */
NF.PRODUCTS = [
  { id: 'whole-chicken', cat: 'chicken', ill: 'whole', unit: 'each', price: 5.49,
    en: 'Whole fresh chicken', ur: 'تازہ پوری مرغی',
    sub: 'Cut fresh to order at Wingate Road', subUr: 'آرڈر پر ونگیٹ روڈ پر تازہ کٹی',
    sizesEach: [{ k: '1.1', w: 1.2, en: '1.1–1.3kg', price: 4.99 }, { k: '1.3', w: 1.4, en: '1.3–1.5kg', price: 5.49 }, { k: '1.5', w: 1.6, en: '1.5–1.7kg', price: 5.99 }],
    cuts: ['whole', 'four', 'eight', 'curry', 'butter', 'bonelessW'], skin: true, piece: true, trim: false, split: true,
    goes: ['aj-hot', 'rice-5', 'mar-lh'], tags: 'murgh murghi murgi bird broiler desi', allergens: [], special: false },
  { id: 'breast', cat: 'chicken', img: 'breast', unit: 'kg', price: 6.99,
    en: 'Chicken breast fillets', ur: 'چکن بریسٹ فلے', sub: 'Skinless, boneless, 180–220g each', subUr: 'بغیر کھال، بغیر ہڈی',
    weights: [0.5, 1, 2, 3], cuts: ['fillet', 'strips', 'diced', 'mince'], skin: false, piece: true, split: true,
    goes: ['mar-lh', 'aj-mild', 'fries'], tags: 'fillet chest boneless tikka', allergens: [] },
  { id: 'thigh', cat: 'chicken', ill: 'thigh', unit: 'kg', price: 6.49,
    en: 'Boneless chicken thigh', ur: 'بغیر ہڈی چکن ران', sub: 'Juicier than breast, great for karahi', subUr: 'کڑاہی کے لیے بہترین',
    weights: [0.5, 1, 2, 3], cuts: ['fillet', 'diced', 'mince'], skin: true, piece: true, split: true,
    goes: ['mar-xh', 'rice-5', 'aj-hot'], tags: 'thai thighs leg boneless boti', allergens: [], noPhoto: true },
  { id: 'wings', cat: 'chicken', img: 'wings', unit: 'kg', price: 3.49,
    en: 'Chicken wings', ur: 'چکن ونگز', sub: 'Whole wings or split into flats & drums', subUr: 'پورے یا دو حصوں میں',
    weights: [1, 2, 3, 5], cuts: ['whole', 'four'], cutLabels: { four: { en: 'Split', ur: 'دو حصے (split)' } }, skin: false, piece: false, split: true,
    goes: ['aj-hot', 'mar-xh', 'fries'], tags: 'wing winglets', allergens: [] },
  { id: 'drums', cat: 'chicken', ill: 'drum', unit: 'kg', price: 3.99,
    en: 'Chicken drumsticks', ur: 'چکن ڈرم سٹک', sub: 'Skin on, scored on request', subUr: 'کھال کے ساتھ',
    weights: [1, 2, 3], cuts: [], skin: true, piece: false, split: true,
    goes: ['mar-xh', 'aj-hot'], tags: 'drum leg tangri', allergens: [] },
  { id: 'chicken-mince', cat: 'chicken', ill: 'mince', illCol: '#F1B9A7', unit: 'kg', price: 6.49,
    en: 'Chicken mince', ur: 'چکن قیمہ', sub: 'Minced fresh from thigh & breast', subUr: 'تازہ پیسا ہوا',
    weights: [0.5, 1, 2], cuts: [], skin: false, split: true,
    goes: ['naan', 'onions'], tags: 'keema qeema kima kheema', allergens: [] },
  { id: 'lamb-chops', cat: 'lamb', ill: 'chops', unit: 'kg', price: 12.50,
    en: 'Lamb chops', ur: 'بکرے کی چانپ', sub: 'Loin & rib chops, cut to thickness', subUr: 'آپ کی مرضی کی موٹائی',
    weights: [0.5, 1, 1.5, 2], cuts: ['chops2', 'rack', 'frenched'], trim: true, piece: false, thick: true, split: true,
    goes: ['mar-lh', 'aj-ml', 'naan'], tags: 'chop chaanp chanp champ chaap ribs cutlets', allergens: [], special: true },
  { id: 'lamb-leg', cat: 'lamb', ill: 'leg', unit: 'kg', price: 10.99,
    en: 'Leg of lamb', ur: 'بکرے کی ران', sub: 'About 2.2kg a leg, cut your way', subUr: 'تقریباً 2.2kg، آپ کی مرضی کا کٹ',
    weights: [1, 2.2, 4.4], cuts: ['lwhole', 'lhalf', 'bonein', 'diced', 'mince'], trim: true, piece: true, split: true,
    goes: ['rice-5', 'onions', 'yoghurt'], tags: 'raan leg roast', allergens: [], oos: true, swap: 'lamb-boti' },
  { id: 'lamb-boti', cat: 'lamb', ill: 'cubes', unit: 'kg', price: 11.49,
    en: 'Diced lamb (boti)', ur: 'بکرے کی بوٹی', sub: 'Boneless leg & shoulder', subUr: 'بغیر ہڈی',
    weights: [0.5, 1, 2], cuts: [], trim: true, piece: true, split: true,
    goes: ['rice-5', 'onions', 'yoghurt'], tags: 'boti botti bhoti diced cubes gosht', allergens: [] },
  { id: 'mutton', cat: 'lamb', ill: 'curry', unit: 'kg', price: 9.99,
    en: 'Mutton curry cut', ur: 'مٹن کڑاہی کٹ', sub: 'Bone-in pieces for slow cooking', subUr: 'ہڈی کے ساتھ، دیر سے پکانے کے لیے',
    weights: [1, 2, 3], cuts: [], trim: true, piece: true, split: true,
    goes: ['onions', 'ginger', 'naan'], tags: 'gosht bakra mutton goat curry', allergens: [] },
  { id: 'lamb-mince', cat: 'lamb', ill: 'mince', illCol: '#C25A4E', unit: 'kg', price: 9.99,
    en: 'Lamb mince', ur: 'بکرے کا قیمہ', sub: 'Minced to order', subUr: 'آرڈر پر پیسا جاتا ہے',
    weights: [0.5, 1, 2], cuts: [], grade: true, split: true,
    goes: ['naan', 'onions'], tags: 'keema qeema kima kheema', allergens: [] },
  { id: 'seekh', cat: 'lamb', img: 'seekh', unit: 'pack', price: 7.50, packOf: 12,
    en: 'Lamb seekh kebabs', ur: 'بکرے کے سیخ کباب', sub: 'Pack of 12, made in-house', subUr: '12 کا پیک، گھر کا بنا',
    cuts: [], goes: ['naan', 'aj-ml', 'yoghurt'], tags: 'sheekh seek kabab kebab skewer', allergens: [] },
  { id: 'paya', cat: 'lamb', ill: 'trotters', unit: 'pack', price: 4.99, packOf: 4,
    en: 'Lamb trotters (paya)', ur: 'بکرے کے پائے', sub: 'Cleaned & singed, pack of 4', subUr: 'صاف کیے ہوئے، 4 کا پیک',
    cuts: [], goes: ['ginger', 'naan'], tags: 'paya paye trotters feet', allergens: [] },
  { id: 'beef-mince', cat: 'beef', ill: 'mince', illCol: '#B0453B', unit: 'kg', price: 8.99,
    en: 'Beef mince', ur: 'گائے کا قیمہ', sub: 'Choose how lean', subUr: 'چربی آپ کی مرضی کی',
    weights: [0.5, 1, 2, 3], cuts: [], grade: true, split: true,
    goes: ['naan', 'onions', 'burgers'], tags: 'keema qeema kima kheema minced', allergens: [] },
  { id: 'beef-boti', cat: 'beef', ill: 'cubes', illCol: '#A33A30', unit: 'kg', price: 9.49,
    en: 'Diced beef (boti)', ur: 'گائے کی بوٹی', sub: 'Lean braising steak, diced', subUr: 'بغیر ہڈی',
    weights: [0.5, 1, 2], cuts: [], trim: true, piece: true, split: true,
    goes: ['onions', 'rice-5'], tags: 'boti botti diced stewing gosht', allergens: [] },
  { id: 'beef-shin', cat: 'beef', ill: 'shin', unit: 'kg', price: 9.99,
    en: 'Beef shin (nalli) for nihari', ur: 'نہاری کے لیے نلی والا گوشت', sub: 'Bone-in or boneless', subUr: 'ہڈی کے ساتھ یا بغیر',
    weights: [1, 1.5, 2], cuts: ['bonein', 'diced'], trim: false, piece: true, split: false,
    goes: ['nihari-masala', 'ginger', 'naan'], tags: 'nalli nali shin shank nihari nehari', allergens: [] },
  { id: 'ribeye', cat: 'beef', ill: 'steak', unit: 'kg', price: 21.99,
    en: 'Ribeye steak', ur: 'ریب آئی سٹیک', sub: 'Aged, cut to your thickness', subUr: 'آپ کی مرضی کی موٹائی',
    weights: [0.5, 1], cuts: [], trim: true, thick: true, split: true,
    goes: ['fries', 'aj-lh'], tags: 'steak ribeye rib eye', allergens: [] },
  { id: 'burgers', cat: 'beef', img: 'burgers', unit: 'pack', price: 6.49, packOf: 8,
    en: '80/20 beef burgers', ur: 'بیف برگر (80/20)', sub: 'Pack of 8 × 113g, smash-ready', subUr: '8 کا پیک',
    cuts: [], goes: ['fries', 'aj-mild'], tags: 'burger patty patties smash', allergens: [] },
  { id: 'peri-wings', cat: 'marinated', img: 'wings_plate', unit: 'pack', price: 9.99,
    en: 'Peri-peri wings 2kg', ur: 'پیری پیری ونگز 2kg', sub: 'Marinated in-house today', subUr: 'آج ہی مصالحہ لگا',
    cuts: [], goes: ['fries', 'aj-hot'], tags: 'piri peri wings', allergens: ['Mustard'], special: true, today: true },
  { id: 'tikka', cat: 'marinated', img: 'tikka', unit: 'kg', price: 8.49,
    en: 'Chicken tikka boti', ur: 'چکن تکہ بوٹی', sub: 'Yoghurt & spice marinade', subUr: 'دہی اور مصالحے میں',
    weights: [0.5, 1, 2], cuts: [], goes: ['naan', 'rice-5'], tags: 'tikka tika boti', allergens: ['Milk', 'Mustard'] },
  { id: 'peri-butterfly', cat: 'marinated', img: 'fillet_peri', unit: 'each', price: 7.49,
    en: 'Peri-peri butterfly chicken', ur: 'پیری پیری بٹر فلائی چکن', sub: 'Whole bird, flattened, ready to roast', subUr: 'پوری مرغی، تیار',
    cuts: [], goes: ['fries', 'rice-5'], tags: 'piri peri butterfly spatchcock', allergens: ['Mustard'] },
  { id: 'tandoori-legs', cat: 'marinated', ill: 'drum', illCol: '#C8452A', unit: 'kg', price: 4.49,
    en: 'Tandoori leg quarters', ur: 'تندوری چکن لیگ', sub: 'Skin off, scored & marinated', subUr: 'بغیر کھال، مصالحہ لگا',
    weights: [1, 2, 3], cuts: [], goes: ['naan', 'yoghurt'], tags: 'tandoori leg quarter', allergens: ['Milk'], photoBox: true },
  { id: 'fries', cat: 'frozen', img: 'fries', unit: 'pack', price: 5.49,
    en: 'McCain thin fries 2.27kg', ur: 'میکین چپس 2.27kg', sub: 'Fast Food Originals, 3/8" cut', subUr: 'فروزن',
    cuts: [], goes: ['nuggets', 'aj-mild'], tags: 'chips fries mccain', allergens: [], brand: true },
  { id: 'nuggets', cat: 'frozen', img: 'nuggets', unit: 'pack', price: 4.99,
    en: 'Crispy chicken nuggets 1kg', ur: 'کرسپی چکن نگٹس 1kg', sub: 'Halal, oven or fryer', subUr: 'اوون یا فرائیر',
    cuts: [], goes: ['fries'], tags: 'nugget kids', allergens: ['Wheat (gluten)'], brand: true, photoBox: true },
  { id: 'hot-wings', cat: 'frozen', img: 'hotwings', unit: 'pack', price: 5.99,
    en: 'Hot & spicy wings 1kg', ur: 'ہاٹ اینڈ سپائسی ونگز', sub: 'Breaded, ready in 20 minutes', subUr: '20 منٹ میں تیار',
    cuts: [], goes: ['fries', 'cola'], tags: 'spicy wings frozen', allergens: ['Wheat (gluten)'], brand: true, photoBox: true },
  { id: 'aj-hot', cat: 'sauces', img: 'aj_hot', unit: 'pack', price: 4.49,
    en: 'Peri-peri sauce, hot 1L', ur: 'پیری پیری ساس، تیز', sub: 'Takeaway-style, squeezy', subUr: 'تیز',
    cuts: [], goes: ['wings'], tags: 'piri peri hot sauce chilli', allergens: [], brand: true },
  { id: 'aj-mild', cat: 'sauces', img: 'aj_mild', unit: 'pack', price: 4.49,
    en: 'Peri-peri sauce, mild 1L', ur: 'پیری پیری ساس، ہلکی', sub: 'Family-friendly heat', subUr: 'ہلکی',
    cuts: [], goes: ['breast'], tags: 'piri peri mild sauce', allergens: [], brand: true },
  { id: 'aj-lh', cat: 'sauces', img: 'aj_lh', unit: 'pack', price: 4.49,
    en: 'Lemon & herb sauce 1L', ur: 'لیمن اینڈ ہرب ساس', sub: 'Zesty, no chilli kick', subUr: 'بغیر مرچ',
    cuts: [], goes: ['breast'], tags: 'lemon herb sauce', allergens: [], brand: true },
  { id: 'aj-ml', cat: 'sauces', img: 'aj_ml', unit: 'pack', price: 4.49,
    en: 'Mango & lime sauce 1L', ur: 'مینگو اینڈ لائم ساس', sub: 'Sweet, light heat', subUr: 'میٹھی',
    cuts: [], goes: ['seekh'], tags: 'mango lime sauce', allergens: [], brand: true },
  { id: 'mar-lh', cat: 'sauces', img: 'mar_lh', unit: 'pack', price: 6.99,
    en: 'Lemon & herb marinade tub', ur: 'لیمن اینڈ ہرب میرینیڈ', sub: 'Coats about 5kg of chicken', subUr: 'تقریباً 5kg مرغی کے لیے',
    cuts: [], goes: ['breast'], tags: 'marinade lemon herb', allergens: ['Mustard'], brand: true, photoBox: true },
  { id: 'mar-xh', cat: 'sauces', img: 'mar_xh', unit: 'pack', price: 6.99,
    en: 'Extra hot piri marinade tub', ur: 'ایکسٹرا ہاٹ میرینیڈ', sub: 'Coats about 5kg of chicken', subUr: 'بہت تیز',
    cuts: [], goes: ['wings'], tags: 'marinade extra hot piri peri', allergens: ['Mustard'], brand: true, photoBox: true },
  { id: 'rice-5', cat: 'dry', img: 'rice', unit: 'pack', price: 8.99,
    en: 'Nasons golden sella basmati 5kg', ur: 'نیسنز باسمتی چاول 5kg', sub: 'Long grain, holds up in biryani', subUr: 'بریانی کے لیے بہترین',
    sizesEach: [{ k: '5', en: '5kg bag', price: 8.99 }, { k: '10', en: '10kg bag', price: 16.49 }, { k: '20', en: '20kg sack', price: 29.99 }],
    cuts: [], goes: ['biryani-masala', 'whole-chicken'], tags: 'rice chawal chaawal basmati sella', allergens: [] },
  { id: 'biryani-masala', cat: 'dry', ill: 'spice', illCol: '#C8551F', illTxt: 'BIRYANI', unit: 'pack', price: 1.49,
    en: 'Biryani masala 100g', ur: 'بریانی مصالحہ', sub: 'Whole & ground spice mix', subUr: 'مصالحہ',
    cuts: [], goes: ['rice-5'], tags: 'masala spice biryani', allergens: ['Mustard'] },
  { id: 'karahi-masala', cat: 'dry', ill: 'spice', illCol: '#9E1F1F', illTxt: 'KARAHI', unit: 'pack', price: 1.49,
    en: 'Karahi masala 100g', ur: 'کڑاہی مصالحہ', sub: 'Coriander, chilli & cumin blend', subUr: 'مصالحہ',
    cuts: [], goes: ['whole-chicken'], tags: 'masala spice karahi kadai', allergens: [] },
  { id: 'nihari-masala', cat: 'dry', ill: 'spice', illCol: '#5B3A1E', illTxt: 'NIHARI', unit: 'pack', price: 1.49,
    en: 'Nihari masala 100g', ur: 'نہاری مصالحہ', sub: 'Slow-cook spice blend', subUr: 'مصالحہ',
    cuts: [], goes: ['beef-shin'], tags: 'masala spice nihari nehari', allergens: [] },
  { id: 'onions', cat: 'dry', ill: 'onion', unit: 'pack', price: 1.29,
    en: 'Brown onions 2kg', ur: 'پیاز 2kg', sub: 'Net bag', subUr: 'جالی والا تھیلا',
    cuts: [], goes: [], tags: 'onion pyaz piaz', allergens: [] },
  { id: 'ginger', cat: 'dry', ill: 'jar', illCol: '#D9B45A', illTxt: 'G+G', unit: 'pack', price: 3.49,
    en: 'Ginger garlic paste 1kg', ur: 'ادرک لہسن پیسٹ', sub: 'Ready-ground, fridge 4 weeks', subUr: 'تیار پیسٹ',
    cuts: [], goes: [], tags: 'adrak lehsan ginger garlic paste', allergens: [] },
  { id: 'yoghurt', cat: 'dry', ill: 'tub', unit: 'pack', price: 2.49,
    en: 'Natural yoghurt 1kg', ur: 'دہی 1kg', sub: 'Thick, for marinades & raita', subUr: 'گاڑھا',
    cuts: [], goes: [], tags: 'dahi yogurt yoghurt', allergens: ['Milk'] },
  { id: 'naan', cat: 'dry', ill: 'naan', unit: 'pack', price: 1.99,
    en: 'Fresh naan, pack of 5', ur: 'تازہ نان (5)', sub: 'Baked locally every morning', subUr: 'روز صبح تازہ',
    cuts: [], goes: [], tags: 'naan nan roti bread', allergens: ['Wheat (gluten)', 'Milk'] },
  { id: 'dates', cat: 'dry', ill: 'dates', unit: 'pack', price: 3.99,
    en: 'Medjool dates 500g', ur: 'کھجوریں 500g', sub: 'Soft, for iftar', subUr: 'افطار کے لیے',
    cuts: [], goes: [], tags: 'khajoor khajur dates iftar', allergens: [] },
  { id: 'cola', cat: 'dry', img: 'cola', unit: 'pack', price: 5.49,
    en: 'Salaam Cola 6 × 1.5L', ur: 'سلام کولا 6 بوتلیں', sub: 'Drinks for the table', subUr: 'مشروب',
    cuts: [], goes: [], tags: 'cola drink pop soft drink', allergens: [], brand: true },
  { id: 'breading', cat: 'dry', img: 'breading', unit: 'pack', price: 3.99,
    en: 'Southern fried breading 1kg', ur: 'فرائیڈ چکن بریڈنگ', sub: 'Crispy coating mix', subUr: 'کرسپی کوٹنگ',
    cuts: [], goes: ['breast'], tags: 'breading coating flour crispy', allergens: ['Wheat (gluten)'], brand: true, photoBox: true }
];

/* Bundles: price is the bundle price (DEMO), parts show the saving. */
NF.BUNDLES = [
  { id: 'feast', kind: 'party', desc: 'Chicken tikka, seekh kebabs and a marinade: a feast for guests with no fuss.', pitch: 'Guests at 7? This is dinner sorted in one tap.', en: 'Family feast', ur: 'فیملی دعوت', items: [['tikka', 1, 1], ['seekh', 1], ['aj-ml', 1]], save: 2.00 },
  { id: 'wings', kind: 'basics', desc: 'Peri peri wings with a bag of chips. Tea sorted in 25 minutes.', pitch: 'The quickest family tea we sell.', en: 'Wings & chips', ur: 'ونگز اور چپس', items: [['peri-wings', 1], ['fries', 1]], save: 1.50 },
  { id: 'family', kind: 'basics', desc: 'Two whole chickens, mince, naan and a drink for a Friday family meal.', pitch: 'Feeds the whole family after Jummah, for less.', en: 'Friday family pack', ur: 'جمعہ فیملی پیک', items: [['whole-chicken', 2], ['beef-mince', 1, 1], ['naan', 2], ['cola', 1]], save: 3.00 },
  { id: 'biryani', kind: 'recipe', recipe: 'biryani', desc: 'Everything for a chicken biryani for 4: chicken, rice and masala.', pitch: 'Follow our recipe and it comes out right first time.', en: 'Biryani kit', ur: 'بریانی کٹ', items: [['whole-chicken', 1], ['rice-5', 1], ['biryani-masala', 1]], save: 1.00 }
];

/* Iftar and Eid bundles (Ramadan & Eid mode). price = DEMO bundle price. */
NF.IFTAR = [
  { id: 'iftar6', kind: 'party', desc: 'Kebabs, wings, tikka, dates, naan and a drink to open the fast.', pitch: 'Open the fast together, nothing to prep but the oven.', en: 'Iftar for 6', ur: '6 لوگوں کی افطاری', people: 6, price: 29.99,
    items: [['seekh', 1], ['peri-wings', 1], ['tikka', 1, 1], ['dates', 1], ['naan', 2], ['cola', 1]] },
  { id: 'iftar10', kind: 'party', desc: 'A bigger iftar spread for 10, from kebabs to dates.', pitch: 'Hosting the family? One order covers the whole table.', en: 'Iftar for 10', ur: '10 لوگوں کی افطاری', people: 10, price: 47.99,
    items: [['seekh', 2], ['peri-wings', 1], ['tikka', 1, 2], ['dates', 2], ['naan', 3], ['cola', 2]] },
  { id: 'eid12', kind: 'party', recipe: 'biryani', desc: 'Whole chickens, tikka, seekh kebabs, rice and masala for an Eid feast for 12.', pitch: 'Pre-order now and collect it cut and ready before Eid.', en: 'Eid feast for 12', ur: '12 لوگوں کی عید دعوت', people: 12, price: 84.99,
    items: [['whole-chicken', 4], ['tikka', 1, 2], ['seekh', 2], ['rice-5', 1], ['biryani-masala', 2], ['naan', 3]] }
];

/* Recipes for "What are you cooking?". qty per `serves` people.
   [productId, amount, opts]  amount = kg for kg items, count for each/pack. */
NF.RECIPES = [
  { id: 'karahi', serves: 4, mins: 45, img: 'dish/chicken-karahi-600', keys: 'karahi kadai karai kadahi karhai',
    en: 'Chicken karahi', ur: 'چکن کڑاہی',
    blurb: 'Bone-in chicken, tomatoes, green chilli. On the table in 45 minutes.', blurbUr: 'ہڈی والی مرغی، ٹماٹر، ہری مرچ۔ 45 منٹ میں تیار۔',
    items: [['whole-chicken', 1, { cut: 'curry', skin: 'off', piece: 'small' }], ['karahi-masala', 1], ['ginger', 1], ['naan', 1]],
    tip: 'Ask for small pieces: they cook evenly in the karahi.', tipUr: 'چھوٹی بوٹیاں کہیں، کڑاہی میں برابر پکتی ہیں۔',
    steps: ['Heat 4 tbsp oil, add the chicken and 1 tbsp ginger garlic paste. Fry on high for 8 minutes.',
      'Add 4 chopped tomatoes, salt and 2 tbsp karahi masala. Cover for 10 minutes.',
      'Take the lid off, mash the tomatoes into the chicken and fry until the oil separates.',
      'Finish with green chilli, ginger strips and fresh coriander. Serve with hot naan.'],
    stepsUr: ['4 چمچ تیل گرم کریں، مرغی اور ایک چمچ ادرک لہسن ڈالیں۔ تیز آنچ پر 8 منٹ بھونیں۔',
      '4 کٹے ٹماٹر، نمک اور 2 چمچ کڑاہی مصالحہ ڈالیں۔ 10 منٹ ڈھک دیں۔',
      'ڈھکن ہٹائیں، ٹماٹر مرغی میں ملا دیں اور تیل الگ ہونے تک بھونیں۔',
      'ہری مرچ، ادرک اور ہرا دھنیا ڈالیں۔ گرم نان کے ساتھ پیش کریں۔'] },
  { id: 'biryani', serves: 4, mins: 75, img: 'dish/chicken-biryani-600', keys: 'biryani biriyani briyani biriani beryani pulao',
    en: 'Chicken biryani', ur: 'چکن بریانی',
    blurb: 'Layered sella rice and spiced curry-cut chicken.', blurbUr: 'سیلا چاول اور مصالحے دار مرغی کی تہیں۔',
    items: [['whole-chicken', 1, { cut: 'curry', skin: 'off', piece: 'large' }], ['rice-5', 1], ['biryani-masala', 1], ['onions', 1], ['yoghurt', 1]],
    tip: 'Ask for the chicken in 10 pieces for even cooking.', tipUr: 'مرغی کے 10 ٹکڑے کروائیں، برابر پکے گی۔',
    steps: ['Soak 500g rice per 4 people for 30 minutes.', 'Fry 2 sliced onions until golden; keep half for the top.',
      'Cook the chicken with yoghurt, masala and the onions until tender.', 'Boil the rice until 70% done, then layer it over the chicken.',
      'Seal the pot and steam on low (dum) for 20 minutes.'],
    stepsUr: ['ہر 4 لوگوں کے لیے 500g چاول 30 منٹ بھگو دیں۔', '2 پیاز سنہری ہونے تک تلیں، آدھے اوپر کے لیے رکھ لیں۔',
      'مرغی کو دہی، مصالحے اور پیاز کے ساتھ گلنے تک پکائیں۔', 'چاول 70% ابالیں، پھر مرغی کے اوپر تہہ لگائیں۔',
      'دیگچی بند کر کے ہلکی آنچ پر 20 منٹ دم دیں۔'] },
  { id: 'nihari', serves: 4, mins: 240, img: 'dish/beef-nihari-600', ill: 'shin', keys: 'nihari nehari nahari niari',
    en: 'Beef nihari', ur: 'بیف نہاری',
    blurb: 'Slow-cooked shin in a silky, spiced gravy.', blurbUr: 'دیر سے پکی نلی، گاڑھا شوربہ۔',
    items: [['beef-shin', 1, { cut: 'bonein' }], ['nihari-masala', 1], ['ginger', 1], ['naan', 1]],
    tip: 'Keep the bone in: the marrow makes the gravy.', tipUr: 'ہڈی رہنے دیں، گودا شوربے کو مزیدار بناتا ہے۔',
    steps: ['Brown the shin in oil with ginger garlic paste.', 'Add nihari masala and 1.5 litres of water.',
      'Simmer on the lowest heat for 3 to 4 hours.', 'Thicken with 3 tbsp flour mixed in water; cook 10 minutes more.',
      'Top with ginger, green chilli, lemon and fried onion.'],
    stepsUr: ['نلی کو تیل اور ادرک لہسن میں بھونیں۔', 'نہاری مصالحہ اور ڈیڑھ لیٹر پانی ڈالیں۔',
      'سب سے ہلکی آنچ پر 3 سے 4 گھنٹے پکائیں۔', '3 چمچ آٹا پانی میں گھول کر ڈالیں، 10 منٹ اور پکائیں۔',
      'ادرک، ہری مرچ، لیموں اور تلی پیاز سے سجائیں۔'] },
  { id: 'seekh', serves: 4, mins: 30, img: 'seekh', keys: 'seekh sheekh seek kebab kabab kabob kebob',
    en: 'Lamb seekh kebab', ur: 'سیخ کباب',
    blurb: 'Home-made kebabs from our lamb mince, on the grill in 30 minutes.', blurbUr: 'ہمارے قیمے سے گھر کے کباب، 30 منٹ میں۔',
    items: [['lamb-mince', 1, { grade: 'std' }], ['onions', 1], ['naan', 1], ['aj-ml', 1]],
    tip: 'Ask for standard mince: the fat keeps them juicy.', tipUr: 'عام قیمہ لیں، چربی کباب کو رسیلا رکھتی ہے۔',
    steps: ['Squeeze the water from 1 grated onion per kilo.', 'Mix the mince with onion, chilli, coriander and 2 tsp salt per kilo.',
      'Knead for 5 minutes, then chill for 30 minutes.', 'Shape onto skewers with wet hands.', 'Grill on high for 8 to 10 minutes, turning twice.'],
    stepsUr: ['ہر کلو کے لیے ایک کدوکش پیاز کا پانی نچوڑ لیں۔', 'قیمے میں پیاز، مرچ، دھنیا اور 2 چمچ نمک ملائیں۔',
      '5 منٹ گوندھیں، پھر 30 منٹ فریج میں رکھیں۔', 'گیلے ہاتھوں سے سیخ پر چڑھائیں۔', 'تیز آنچ پر 8 سے 10 منٹ، دو بار پلٹیں۔'] },
  { id: 'chops', serves: 4, mins: 40, img: null, ill: 'chops', keys: 'chops chop chaanp chanp chaap champ lamb',
    en: 'Masala lamb chops', ur: 'مصالحہ چانپ',
    blurb: 'Yoghurt-marinated chops, charred on the grill.', blurbUr: 'دہی میں میرینیٹ کی ہوئی چانپیں، گرل پر۔',
    items: [['lamb-chops', 1, { cut: 'frenched' }], ['yoghurt', 1], ['ginger', 1], ['aj-lh', 1]],
    tip: 'Ask us to french the bones for a neat finish.', tipUr: 'ہڈیاں صاف کروائیں، دیکھنے میں اچھی لگیں گی۔',
    steps: ['Mix yoghurt, ginger garlic paste, chilli, garam masala and lemon.', 'Coat the chops and leave for at least 2 hours.',
      'Grill on high for 4 minutes each side.', 'Rest for 5 minutes, squeeze over lemon and serve.'],
    stepsUr: ['دہی، ادرک لہسن، مرچ، گرم مصالحہ اور لیموں ملائیں۔', 'چانپوں پر لگائیں اور کم از کم 2 گھنٹے رکھیں۔',
      'تیز آنچ پر ہر طرف 4 منٹ گرل کریں۔', '5 منٹ رکھیں، لیموں نچوڑیں اور پیش کریں۔'] },
  { id: 'iftar', serves: 6, mins: 35, img: 'dish/iftar-platter-600', keys: 'iftar iftari aftari platter ramadan ramzan party',
    en: 'Iftar platter', ur: 'افطار پلیٹر',
    blurb: 'Kebabs, wings, tikka and dates: one big sharing platter.', blurbUr: 'کباب، ونگز، تکہ اور کھجور، ایک بڑی پلیٹ۔',
    items: [['seekh', 1], ['peri-wings', 1], ['tikka', 1, {}], ['dates', 1], ['naan', 1]],
    tip: 'Order before 2pm and we have it ready an hour before Maghrib.', tipUr: '2 بجے سے پہلے آرڈر کریں، مغرب سے ایک گھنٹہ پہلے تیار۔',
    steps: ['Put the wings in the oven at 200°C for 35 minutes.', 'Grill the kebabs and tikka for the last 12 minutes.',
      'Warm the naan in foil on the bottom shelf.', 'Lay out dates first, then everything on one big platter.'],
    stepsUr: ['ونگز 200°C پر 35 منٹ اوون میں رکھیں۔', 'آخری 12 منٹ میں کباب اور تکہ گرل کریں۔',
      'نان کو فوائل میں نیچے والے خانے میں گرم کریں۔', 'پہلے کھجوریں رکھیں، پھر سب ایک بڑی پلیٹ میں۔'] }
];

/* News & offers feed. */
NF.FEED = [
  { id: 'f1', kind: 'offer', date: '2026-12-16', en: 'Peri-peri wings 2kg, £9.99 today', ur: 'آج پیری پیری ونگز 2kg صرف £9.99',
    body: 'Marinated in-house this morning. While stocks last at the counter and online.', bodyUr: 'آج صبح مصالحہ لگایا گیا۔ جب تک سٹاک ہے۔', img: 'wings_plate', link: 'p/peri-wings' },
  { id: 'f2', kind: 'new', date: '2026-12-14', en: 'New: cut it your way, online', ur: 'نیا: آن لائن اپنی مرضی کا کٹ',
    body: 'Pick 4-way, 8-way, curry cut or boneless, skin on or off, and leave a note for the butcher. It is cut fresh when you order.', bodyUr: 'چار، آٹھ ٹکڑے، کڑاہی کٹ یا بوٹی چنیں، اور قصائی کے لیے نوٹ لکھیں۔', img: 'eightway', link: 'p/whole-chicken' },
  { id: 'f3', kind: 'recipe', date: '2026-12-12', en: 'Recipe: chicken karahi in 45 minutes', ur: 'ترکیب: 45 منٹ میں چکن کڑاہی',
    body: 'Four steps, one pan. Add everything you need in one tap.', bodyUr: 'چار قدم، ایک کڑاہی۔ سب کچھ ایک ٹیپ میں۔', img: 'eightway', link: 'cook/karahi' },
  { id: 'f4', kind: 'news', date: '2026-12-10', en: 'The new butcher counter is open', ur: 'نیا قصائی کاؤنٹر کھل گیا',
    body: 'Families can now buy from the same Wingate Road plant that supplies Luton’s takeaways. Order ahead, collect at the counter, no queue.', bodyUr: 'اب فیملیز بھی وہیں سے خرید سکتی ہیں جہاں سے لوٹن کے ٹیک اوے لیتے ہیں۔ پہلے آرڈر کریں، بغیر لائن کے لیں۔', img: 'counter', wide: true, link: 'shop' },
  { id: 'f5', kind: 'offer', date: '2026-12-08', en: 'Family feast bundle: save £2', ur: 'فیملی دعوت بنڈل: £2 بچت',
    body: 'Chicken tikka 1kg, 12 seekh kebabs and mango & lime sauce together.', bodyUr: 'چکن تکہ 1kg، 12 سیخ کباب اور مینگو ساس ایک ساتھ۔', img: 'seekh', link: 'offers#bundles' },
  { id: 'f6', kind: 'recipe', date: '2026-12-05', en: 'Weekend nihari, the slow way', ur: 'ویک اینڈ نہاری، آرام سے',
    body: 'Bone-in shin, four hours, and a gravy worth waking up for.', bodyUr: 'نلی والا گوشت، چار گھنٹے، اور لاجواب شوربہ۔', ill: 'shin', link: 'cook/nihari' }
];

NF.SEARCH_SYNONYMS = {
  keema: 'mince', qeema: 'mince', kima: 'mince', kheema: 'mince', qima: 'mince', 'قیمہ': 'mince',
  boti: 'diced', botti: 'diced', bhoti: 'diced', 'بوٹی': 'diced',
  chaanp: 'chops', chanp: 'chops', chaap: 'chops', champ: 'chops', 'چانپ': 'chops',
  murgh: 'chicken', murghi: 'chicken', murgi: 'chicken', 'مرغی': 'chicken', 'مرغ': 'chicken',
  gosht: 'lamb', bakra: 'lamb', 'بکرا': 'lamb', 'گوشت': 'lamb', mutton: 'mutton',
  gaye: 'beef', 'گائے': 'beef', raan: 'leg', 'ران': 'leg', nalli: 'shin', nali: 'shin', paye: 'paya', 'پائے': 'paya',
  chawal: 'rice', chaawal: 'rice', 'چاول': 'rice', pyaz: 'onions', piaz: 'onions', dahi: 'yoghurt', yogurt: 'yoghurt',
  khajoor: 'dates', khajur: 'dates', chips: 'fries', kabab: 'kebab', kebab: 'kebab', wing: 'wings', thighs: 'thigh'
};

/* Rewards (DEMO). mode: 'stamps' (drawn stamp card), 'spend' (spend £100, get £10) or 'points' (points + tier). Switch here. */
NF.REWARDS = {
  mode: 'stamps',
  stamps: { need: 10, minOrder: 20, reward: 10 },          // one stamp per order over £20; 10 stamps = £10 off
  spend: { target: 100, reward: 10 },                       // every £100 spent = £10 off
  points: { perPound: 1, tiers: [['Bronze', 0], ['Silver', 250], ['Gold', 600]], redeem: [500, 5] },   // 500 points = £5 off
  expiryDays: 30
};

/* EXAMPLE offers: clearly labelled as examples until Nasons sets real ones. days: 0 = Sunday … 6 = Saturday. */
NF.OFFERS = [
  { id: 'wingwed', example: true, photo: 'offer-wings', days: [3], link: 'p/wings',
    t: 'Wing Wednesday: 20% off wings', s: 'Fresh and peri peri wings, Wednesdays only.', terms: 'Wednesdays 9am–7pm. 20% off fresh chicken wings and peri peri wings, any amount. Not with other offers. Example offer.' },
  { id: 'multi3', example: true, photo: 'offer-multibuy', link: 'shop/marinated',
    t: 'Any 3 marinated packs for £15', s: 'Mix peri peri, tikka and tandoori.', terms: 'Any three 1kg marinated packs. Cheapest price applies at checkout. While stocks last. Example offer.' },
  { id: 'freedel40', example: true, photo: 'offer-delivery', spend: 40, link: 'shop',
    t: 'Spend £40, free delivery', s: 'Across LU1–LU5, any day.', terms: 'Orders of £40 or more before delivery, to LU1–LU5. Collection is always free. Example offer.' },
  { id: 'bundlefri', example: true, photo: 'offer-bundle', link: 'offers#bundles',
    t: 'Bundle deal: Friday family pack £3 off', s: 'Two chickens, mince, naan and a drink.', terms: 'Price shown is the bundle price. One per order. Example offer.' },
  { id: 'first10', example: true, photo: 'offer-first', first: true, link: 'shop',
    t: '10% off your first order', s: 'Welcome to Nasons. Up to £5 off.', terms: 'First app order only, one per household, up to £5 off. Example offer.' },
  { id: 'jummah', example: true, photo: 'offer-jummah', days: [5], link: 'cook/biryani',
    t: 'Jummah special: biryani kit £1 off', s: 'Fridays, collect after Jummah.', terms: 'Fridays only. Biryani kit bundle. Example offer.' },
  { id: 'ramadan', example: true, photo: 'offer-ramadan', ramadan: true, link: 'offers#ramadan',
    t: 'Ramadan special: iftar packs from £29.99', s: 'Pre-order and collect before iftar.', terms: 'During Ramadan only. Iftar packs for 6 or 10. Example offer.' }
];

/* Product photos made for the shop (owner approved, 17 Dec 2026): one matching look, product alone on white,
   800×600, files retail/img/p-<id>.webp (see-through versions in retail/img/cut/<id>.png). */
NF.PHOTOS = ['whole-chicken', 'thigh', 'drums', 'chicken-mince', 'lamb-chops', 'lamb-leg', 'lamb-boti', 'mutton', 'lamb-mince', 'paya', 'beef-mince', 'beef-boti', 'beef-shin', 'ribeye', 'tandoori-legs', 'biryani-masala', 'karahi-masala', 'nihari-masala', 'onions', 'ginger', 'yoghurt', 'naan', 'dates'];
NF.PRODUCTS.forEach(function (p) { if (NF.PHOTOS.indexOf(p.id) > -1) { p.img = 'p-' + p.id; delete p.noPhoto; } });

/* Products switched OFF for now (owner, 17 Dec 2026: no fresh lamb yet; frozen lamb seekh kebabs stay on).
   They stay listed here so they can come back: take an id out of NF.OFF and it's on sale again everywhere.
   Off products are removed from the shop, search, bundles, offers, the old recipe list and the chat/AI catalogue. */
NF.OFF = ['lamb-chops', 'lamb-leg', 'lamb-boti', 'mutton', 'lamb-mince', 'paya'];
(function () {
  var off = {}; NF.OFF.forEach(function (id) { off[id] = 1; });
  NF.isOff = function (id) { return !!off[id]; };
  NF.PRODUCTS_OFF = NF.PRODUCTS.filter(function (p) { return off[p.id]; });
  NF.PRODUCTS = NF.PRODUCTS.filter(function (p) { return !off[p.id]; });
  var ok = function (x) { return !(x.items || []).some(function (it) { return off[Array.isArray(it) ? it[0] : (it && it.id) || it]; }); };
  ['BUNDLES', 'IFTAR', 'RECIPES', 'OFFERS'].forEach(function (k) { if (Array.isArray(NF[k])) NF[k] = NF[k].filter(ok); });
  NF.FRESH_LAMB_OFF = NF.OFF.length > 0;
})();

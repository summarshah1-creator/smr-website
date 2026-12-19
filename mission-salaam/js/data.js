/* Mission Salaam: all site content in one place.
   Every figure, name and quote here comes from missionsalaam.org.uk, the Hijrah Walk fundraising page,
   the Charity Commission register or Mission Salaam's own campaign artwork (sources noted inline).
   WordPress port: each top-level key maps to a custom post type or an options page (see README notes in report). */
window.MS = {
asOf: '19 December 2026',

org: {
  name: 'Mission Salaam',
  strap: 'Love. Peace. Humanity.',
  charityNo: '1199236',
  regType: 'Charitable Incorporated Organisation, England & Wales',
  registered: '9 June 2022',
  address: [],
  phone: '020 4509 9247', phoneHref: 'tel:+442045099247',
  email: 'info@missionsalaam.uk',
  web: 'https://missionsalaam.org.uk',
  founder: 'Imam Muhammad Ehsanullah',
  bank: null /* Not published on the current site. Add {name, sort, acc, ref} when Mission Salaam supplies it. */
},

social: [
  { id: 'instagram', label: 'Instagram', handle: '@missionsalaam', url: 'https://www.instagram.com/missionsalaam/', note: '139 posts, 909 followers (19 Dec 2026)' },
  { id: 'facebook', label: 'Facebook', handle: 'Mission Salam', url: 'https://www.facebook.com/p/Mission-Salam-100079809357862/' },
  { id: 'whatsapp', label: 'WhatsApp channel', handle: 'Mission Salaam', url: 'https://whatsapp.com/channel/0029VbAjYA74yltY86kH6Z3C' },
  { id: 'youtube', label: 'YouTube', handle: 'Islam Channel Urdu documentary', url: 'https://www.youtube.com/watch?v=zQ3dU2-Leao' }
],

/* Home page impact figures: exactly as published on the current home page */
impact: [
  { n: 30, suffix: '+', label: 'masjids built' },
  { n: 300, suffix: '+', label: 'water hand pumps' },
  { n: 1500, suffix: '+', label: 'food packs' }
],
places: ['Gaza', 'Sindh', 'Azad Kashmir', 'Mbale', 'Yemen', 'Tanzania', 'Jordan', 'Punjab'],

hijrah: {
  title: "Imam Ehsan's Hijrah Walk",
  route: ['Makkah', 'Al-Abwa', 'Madinah'],
  start: '2026-12-23T06:00:00+03:00', end: '2027-01-03T18:00:00+03:00',
  km: 500,
  raised: 36679, target: 35000, donors: 427, fundraisers: 17, online: 28043, offline: 8636,
  figuresSource: 'fundraise.missionsalaam.org.uk, read 19 Dec 2026',
  url: 'https://fundraise.missionsalaam.org.uk/Imam-Ehsans-Hijrah-Walk-from-Makkah-to-Madinah',
  createUrl: 'https://fundraise.missionsalaam.org.uk/Imam-Ehsans-Hijrah-Walk-from-Makkah-to-Madinah',
  zakat: '100% Zakat eligible',
  handles: [
    { amt: 20, text: 'Contribute towards a winter kit' },
    { amt: 40, text: 'One winter kit' },
    { amt: 50, text: 'Food pack for one family' },
    { amt: 90, text: 'The Family Lifeline: food pack and winter kit' },
    { amt: 150, text: 'Water for needy families' },
    { amt: 450, text: 'Support 5 families' },
    { amt: 500, text: 'Become a leading supporter of the Hijrah Walk', plus: true }
  ],
  why: [
    'Inspired by the historic Hijrah of Prophet Muhammad ﷺ from Makkah to Madinah, I, Imam Ehsan, am undertaking the journey on foot between these two sacred cities from 23 December 2026 to 3 January 2027. The Hijrah reminds us of sacrifice, perseverance, faith and hope in the face of hardship.',
    'Through this personal challenge, I hope to raise vital funds for the suffering children, widows and refugees of Gaza, and the needy in Pakistan, and inspire communities, individuals and businesses to respond with compassion and generosity.',
    'Throughout the journey, I will share reflections inspired by the Seerah, updates from the route, and messages encouraging people to support the children of Gaza and the suffering Ummah.'
  ],
  promise: 'When my 500km journey concludes at the Prophet’s ﷺ Mosque in Madinah, I want to stand there with your name. I will make a special personalised dua for you and your loved ones as my spiritual companions on this journey.',
  promiseNote: 'Leave your name and dua request in the donation comments on the fundraising page.',
  gaza: 'According to UNICEF figures reported as of June 2026, more than 21,700 children have been reported killed and approximately 45,000 injured in Gaza. UN assessments indicate around 1.4 million people face crisis-level or worse food insecurity.',
  pakistan: 'Children in parts of Pakistan also lack food and a roof over their heads. Lack of rain, long distances from towns and markets, and few chances to earn mean their difficulties often go unnoticed.',
  hadith: { text: 'He who alleviates the suffering of a brother… Allah would alleviate his suffering… on the Day of Resurrection.', ref: 'Sahih Muslim 2699a (part of a longer hadeeth)' },
  partners: ['islam-channel-urdu', 'ary-qtv', 'luton-quran-academy']
},

types: [
  { id: 'zakat', name: 'Zakat', ar: 'زكاة', line: '2.5% of wealth held above the Nisab for a lunar year. A pillar of Islam.', route: '#/zakat' },
  { id: 'sadaqah', name: 'Sadaqah', ar: 'صدقة', line: 'Voluntary charity. Any amount, any time, by anyone.', route: '#/give/sadaqah' },
  { id: 'jariyah', name: 'Sadaqah Jariyah', ar: 'صدقة جارية', line: 'Ongoing charity: wells, masjids, learning. The reward keeps going.', route: '#/give/sadaqah-jariyah' },
  { id: 'lillah', name: 'Lillah', ar: 'لله', line: 'A gift purely for the sake of Allah, used where it is needed most.', route: '#/appeals' },
  { id: 'fitrana', name: 'Zakat al-Fitr', ar: 'زكاة الفطر', line: 'Paid for every member of the household before the Eid prayer.', route: '#/give/zakat-al-fitr' },
  { id: 'fidya', name: 'Fidya', ar: 'فدية', line: 'For fasts that can never be made up. £5 per missed fast.', route: '#/give/fidya' },
  { id: 'kaffarah', name: 'Kaffarah', ar: 'كفارة', line: 'For a fast broken on purpose, or a broken oath.', route: '#/give/kaffarah' },
  { id: 'aqeeqah', name: 'Aqeeqah', ar: 'عقيقة', line: 'The Sunnah sacrifice to mark the birth of a child.', route: '#/give/aqeeqah' }
],

/* tags: zakat = Mission Salaam states Zakat can be given here (campaign artwork, Zakat Fund option or "Your Zakat delivers Hope" banners). */
appeals: [
  { slug: 'hijrah-walk', title: 'Hijrah Walk: Makkah to Madinah', short: 'Imam Ehsan walks 500km for the widows and orphans of Gaza and Pakistan.', img: 'jordan-imam-girl', region: 'Gaza and Pakistan', tags: ['zakat', 'sadaqah'], emergency: true,
    unit: { amt: 90, text: 'The Family Lifeline: a food pack and a winter kit for a widowed family' }, external: true, route: '#/hijrah-walk' },
  { slug: 'gaza-emergency', title: 'Gaza Emergency', short: 'Flour, cooked meals, water tankers and orphan support inside Gaza.', img: 'eid-gifts-gaza', region: 'Gaza', tags: ['zakat', 'sadaqah'], emergency: true,
    unit: { amt: 100, text: 'Flour that feeds 20 people in Gaza for a month' },
    options: [[100, 'Gaza flour', 'Feeds 20 people in Gaza for a month'], [1000, 'Gaza flour', 'Feeds 200 people in Gaza for a month'], [15000, 'Flour truck', 'Feeds 3,000 people in Gaza for a month'], [150, 'Gaza cooked meals', '50 cooked meals'], [150, 'Gaza water tanker', 'Clean water for 10 families'], [175, 'Gaza Orphans Fund', 'Emergency funds for orphans'], [800, 'Gaza family support kit', 'Provides essentials'], [5000, 'Gaza food kitchen', '500 people fed daily for 30 days']],
    body: ['Since 7 October 2023, Gaza’s infrastructure has collapsed: homes, schools and hospitals have been decimated. Over 90% of Gaza’s population is displaced, living in overcrowded shelters or temporary tents. Food and clean water remain critically scarce.', 'During Ramadan 2024 and the months that followed, Mission Salaam provided meals and clean water to countless families in Gaza, and sent vital medical aid through trusted partners.', 'While a ceasefire has been declared, the conditions continue. This aid is critical for survival, and it gives hope to people enduring unimaginable hardship.'],
    gallery: ['gaza-truck-imam', 'gaza-forklift', 'gaza-warehouse-imam', 'gaza-water-tanker', 'gaza-boy-meal', 'gaza-meal-packing'] },
  { slug: 'emergency-winter-aid-for-gaza-refugees', title: 'Winter Aid for Gaza Refugees', short: 'Food packs and blankets for Gaza families in Jordan’s camps.', img: 'gaza-blanket-boy', region: 'Jordan', tags: ['zakat', 'sadaqah'], emergency: true,
    unit: { amt: 50, text: 'A food pack that feeds a family for a month' },
    options: [[50, 'Food pack for a family', 'Feeds a hungry family for a month'], [100, 'Food packs for 2 families', 'Feeds two families for a month'], [500, 'Food packs for 10 families', 'Feeds ten families for a month'], [40, '2 warm blankets', 'Two warm blankets'], [100, '5 warm blankets', 'Five warm blankets'], [0, 'Any amount', 'For families suffering this winter']],
    body: ['“I’m Imam Muhammad Ehsanullah and I cannot ignore what’s happening to our brothers and sisters.”', 'Many people assume that if families are out of Gaza, they must be safe. Jordan hosts over 2.39 million registered Palestinian refugees, and many families from Gaza live in overcrowded camps through freezing winters, with poor sanitation, little heating and unreliable access to food.', '“This is not a distant campaign. I will be there in person, witnessing, checking, and ensuring your amanah reaches those who are most vulnerable.”'],
    quote: { text: 'And they give food, in spite of love for it, to the needy, the orphan, and the captive…', ref: 'Qur’an 76:8–9' },
    gallery: ['jordan-imam-girl', 'winter-blankets-boy', 'jordan-boxes', 'gaza-blanket-boy'] },
  { slug: 'pakistan-floods', title: 'Pakistan Emergency Floods', short: 'Hot meals, food parcels, medical camps and rebuilding after the floods.', img: 'pakistan-flood-meals', region: 'Pakistan', tags: ['sadaqah'], emergency: true,
    unit: { amt: 30, text: 'Ready, hot cooked meals for flood-hit families' },
    options: [[30, 'Cooked meals', 'Ready hot cooked meals'], [50, 'Food parcel', 'All the groceries a family needs to cook hot meals'], [150, 'Emergency kit', 'Everything needed to get through the first days'], [700, 'Medical camp', 'Sets up a free mobile medical camp'], [2000, 'Rebuild a house', 'Helps a family live in a house again'], [2500, 'Renovate a damaged masjid', 'Repairs a House of Allah']],
    body: ['“It was exactly 9:00 when I took one last look at the stream and felt it was about to overflow,” recalled Saeed Ahmad, 59, a school principal who evacuated 900 children minutes before the floodwater tore through the building.', 'Not everyone was so lucky. In Swat Valley and Buner whole families were lost. Our teams on the ground ran food distributions and free medical camps, and are helping families rebuild.'],
    gallery: ['pakistan-meal-boxes', 'flood-food-dua', 'medical-camp', 'medical-camp-2', 'flood-man', 'flood-rebuild'] },
  { slug: 'orphan-care', title: 'Orphan Care', short: 'Sponsor one orphan for £30 a month or £360 a year.', img: 'gaza-boy-meal', region: 'Pakistan and Gaza', tags: ['zakat', 'sadaqah', 'monthly'],
    unit: { amt: 30, text: 'A month of meals, shelter, clothes and school for one child' },
    options: [[30, 'Sponsor one orphan', 'Monthly: education and support for one child', 'monthly'], [360, 'Sponsor one orphan for a year', 'Education and support for one child'], [150, 'Contribution towards a sponsorship', 'Towards sponsoring a child']],
    body: ['With £360 a year, or £30 a month, you can give an orphan something priceless: warm meals they can count on, a safe place to sleep, clothes to keep them warm, and access to education and healthcare.', 'You may never hear their voice, but they will whisper your name in their prayers.'],
    quote: { text: 'I and the one who sponsors an orphan will be like this in Paradise.', ref: 'Sahih al-Bukhari' }, imgNote: 'No real photo of a sponsored orphan supplied yet' },
  { slug: 'build-a-masjid', title: 'Build a Masjid', short: 'A complete masjid in Pakistan and Azad Kashmir from £7,500, in Africa from £10,000.', img: 'masjid-e-jannah-tanzania', region: 'Pakistan, Azad Kashmir, Uganda, Tanzania', tags: ['jariyah'],
    unit: { amt: 7500, text: 'A complete masjid in Pakistan or Azad Kashmir, with a name of your choice' },
    options: [[100, 'One share in a masjid', 'Join the construction of a masjid'], [7500, 'Build a masjid in Pakistan or Azad Kashmir', 'A complete masjid'], [10000, 'Build a masjid in Africa', 'In countries like Tanzania and Uganda'], [3500, 'Restore a masjid in Africa', 'Makes it safe to pray in again'], [100, 'Masjid Fund', 'Helps with masjid renovations'], [5, 'Monthly to the Masjid Fund', 'Helps with masjid renovations', 'monthly']],
    body: ['When Mission Salaam works with vulnerable communities in Pakistan, Azad Kashmir and Uganda, their first thought is often not help for themselves but a masjid for the community. It reflects their love for our Beloved Prophet ﷺ, whose first act on arrival in Madinah was building the Masjid at Quba.', 'We only build on fully verified land with all paperwork complete, or land held as Waqf. Projects are overseen by qualified architects and engineers, and most are finished within 6 to 8 months.', 'You can name your masjid and choose the names on its plaque. Every donor receives a feedback report and a video of the finished masjid with its worshippers. If you can’t pay the full amount upfront, talk to us about paying in a way that works for you.'],
    quote: { text: 'Whoever builds a masjid for Allah, Allah will build for him a house like it in Paradise.', ref: 'Sahih al-Bukhari 450, Sahih Muslim 533' },
    gallery: ['masjid-abdul-hannan-uganda', 'masjid-muhammadia-ajk', 'masjid-jannah-sindh', 'masjid-afzal-punjab', 'masjid-interior-africa', 'masjid-yaqoob-build'] },
  { slug: 'safe-water-projects', title: 'Safe Water', short: 'Hand pumps from £120, solar deep wells, and wells across Africa.', img: 'solar-well-girls', region: 'Pakistan, Bangladesh, Uganda, Tanzania', tags: ['jariyah', 'zakat', 'monthly'],
    unit: { amt: 120, text: 'A hand pump for a family in Pakistan, with your name on the plaque' },
    options: [[120, 'Water hand pump in Pakistan', 'With a plaque in your name'], [190, 'Water hand pump in Bangladesh', 'With a plaque in your name'], [700, 'Solar deep water well, Pakistan', 'Water for an entire village, with your plaque'], [2000, 'Deep water well in Africa', 'Where it is most needed'], [45, 'Sadaqah Jariyah for water', 'Water where it is most needed'], [15, 'Water every month', 'Clean water every month as Sadaqah Jariyah', 'monthly'], [0, 'Zakat Fund', 'Your Zakat, where it is most needed']],
    body: ['Over 100 hand pumps installed in Pakistan and Bangladesh. More than 10 water wells built in Uganda and Tanzania. Water tankers sent into crisis-hit areas like Yemen and Gaza.', 'We give local communities affordable hand pumps so they can take charge of their own water. Every drop is an act of compassion and a Sadaqah Jariyah that keeps rewarding you after this life.'],
    gallery: ['handpump-children', 'deep-well-uganda', 'deep-well-opening-uganda', 'handpump-plaque', 'handpump-family-pakistan', 'gaza-water-2024'] },
  { slug: 'food-packs', title: 'Food Packs', short: '£50 feeds a family for a whole month in Pakistan, with bread for families in Yemen.', img: 'food-pack-family-sindh', region: 'Pakistan and Yemen', tags: ['sadaqah'],
    unit: { amt: 50, text: 'One food pack that feeds a family for an entire month' },
    options: [[50, 'One food pack', 'Feeds a family for a month'], [100, 'Two food packs', 'Feeds two families for a month'], [500, 'Ten food packs', 'Feeds ten families for a month']],
    body: ['In Pakistan, millions of people go hungry. Our Feed the Hungry packs are put together to give a family balanced meals for a month. In Yemen, where basic food is a daily struggle, we provide bread, a staple, to the families most in need.'],
    gallery: ['food-pack-grandmother', 'food-pack-dua', 'food-pack-family-2', 'food-pack-mother-son'] },
  { slug: 'million-meals-mission', title: 'Million Meals Mission', short: '£10 provides 25 hot, nutritious meals for children.', img: 'meals-plates', region: 'Pakistan and Uganda', tags: ['sadaqah', 'monthly'],
    unit: { amt: 10, text: '25 fresh, hot, nutritious meals for a child' },
    options: [[10, '25 meals every month', 'Hot meals for a child, every month', 'monthly'], [10, '25 meals', 'Hot meals for a child for a month'], [120, 'Meals for 300 children', 'In Pakistan and Uganda']],
    body: ['Every child, every widow, every elder deserves a warm, nourishing meal. Million Meals Mission is our pledge to provide hot meals to orphans and poor children first, and also to widows, the elderly and others facing hunger.', 'We use local kitchens and trusted community partners, buying from local suppliers and cooks, so the money stays in the community.'],
    quote: { text: 'The best of you are those who feed others.', ref: 'Musnad Ahmad 23926' },
    gallery: ['meal-crowd-sindh', 'feeding-child', 'meal-dua-hall'] },
  { slug: 'widowhomes', title: 'Homes for Widows', short: 'A complete home for a widow’s family: £5,500 in Azad Kashmir, £3,800 in Sindh.', img: 'widow-house-ajk', region: 'Azad Kashmir and Sindh', tags: ['jariyah'],
    unit: { amt: 3800, text: 'A complete home for a homeless family in Sindh' },
    options: [[5500, 'House in Azad Kashmir', 'A complete home for a homeless family'], [3800, 'House in Sindh', 'A complete home for a homeless family'], [1000, 'Share in a widow’s house', 'Towards a home for a homeless family'], [500, 'Share in a widow’s house', 'Towards a home for a homeless family']],
    body: ['Over 10 widows are already settled in their new homes. Each house has at least two rooms, a separate cooking area and a washroom, built in keeping with local life. House styles and costs differ between Sindh and Azad Kashmir.', 'Each house carries a nameplate with the donor’s name (tell us if you’d rather it didn’t). Donors receive a video of the finished house and of its construction. If you can’t pay in full upfront, we offer flexibility.'],
    quote: { text: 'The one who looks after a widow or a poor person is like one who strives for Allah’s Cause, or who prays all night and fasts all day.', ref: 'Sahih al-Bukhari 5353' },
    gallery: ['widow-house-sindh', 'widow-house-sindh-2', 'widow-house-ajk-2', 'house-project-ajk', 'widow-house-before', 'widow-house-sindh-3'] },
  { slug: 'sponsor-a-hafiz', title: 'Sponsor a Hafiz', short: '£20 a month keeps a child learning the Qur’an by heart.', img: 'hafiz-class', region: 'Africa and Asia', tags: ['sadaqah', 'jariyah', 'monthly'],
    unit: { amt: 20, text: 'A month of teaching, meals and a safe place to learn for one student' },
    options: [[20, 'Sponsor a Hafiz monthly', 'Teachers, meals, Mushaf and a safe place to study', 'monthly'], [240, 'Sponsor a Hafiz for a year', 'A full year of study'], [720, 'Full Hifz', 'The whole 2 to 3 year journey']],
    body: ['In many poor communities, children long to memorise the Word of Allah but study in makeshift shelters with broken wooden slates, and many go to sleep hungry.', 'Becoming a Hafiz takes 2 to 3 years of dedication. Your sponsorship covers qualified teachers for correct Tajweed, meals, a new Mushaf and stationery, and a clean place to study and rest.'] },
  { slug: 'helpuganda', title: 'Help Mothers in Uganda', short: '£700 builds and stocks a shop for a mother in Mbale.', img: 'uganda-stall', region: 'Mbale, Uganda', tags: ['zakat', 'sadaqah'],
    unit: { amt: 700, text: 'A lockable shop, initial stock and training for one mother' },
    options: [[700, 'Build one shop', 'Gives a mother a shop in Uganda'], [0, 'Zakat Fund', 'Pay your Zakat to Mission Salaam']],
    body: ['In Mbale District, many Muslim mothers raise young children alone with no steady income, going to bed unsure how they will feed their families the next day.', 'We are building small, secure shops so they can earn a dignified income. £700 covers a fully built, lockable shop unit, initial stock, and basic training with ongoing support.', 'Give a mother a shop. Give a family a future.'], imgNote: 'Photo is unbranded: please confirm it is from the Mbale project' },
  { slug: 'income-generation', title: 'Income Generation', short: 'Business start-up funds in Azad Kashmir and Sindh, from £250.', img: 'grocery-store-ajk', region: 'Azad Kashmir and Sindh', tags: ['zakat', 'sadaqah'],
    unit: { amt: 250, text: 'Start-up capital for a local business' },
    options: [[250, 'Business start-up fund', 'Capital, mentoring and resources'], [400, 'Business start-up fund', 'Capital, mentoring and resources'], [1000, 'Business start-up fund', 'Capital, mentoring and resources']],
    body: ['In the poorest parts of Azad Kashmir and Sindh, we provide training, mentoring and money so people can start their own businesses, like this grocery store in Village Jhlari, District Poonch.', 'Turn dreams into businesses, unemployment into self-reliance, and despair into hope.'] },
  { slug: 'water-for-yemen', title: 'Yemen Emergency', short: 'Water for displaced families in Yemen: £75 for 10 families for a month.', img: 'yemen-water-girls', region: 'Yemen', tags: ['sadaqah'], emergency: true,
    unit: { amt: 75, text: 'Water for 10 families for a month' },
    options: [[75, 'Water for 10 families', 'For a month'], [150, 'Water for 20 families', 'For a month'], [10, 'Sadaqah for water in Yemen', 'Water where it is needed']],
    body: ['Yemen faces one of the most severe humanitarian crises in the world. Thousands of families have been forced from their homes into overcrowded camps, where clean water is hard to find and contaminated water spreads disease.', 'Our water trucks reach displaced families so they have safe water for their daily needs.'],
    gallery: ['yemen-water-truck', 'yemen-trucks', 'yemen-women-water'] },
  { slug: 'winterwarmers', title: 'Winter Warmers', short: 'Blankets, quilts and winter food for families in Gaza, Pakistan and Africa.', img: 'winter-blankets-boy', region: 'Gaza, Pakistan, Africa', tags: ['sadaqah'],
    unit: { amt: 40, text: 'A winter warmer pack of blankets and quilts for a family' },
    options: [[40, 'Winter warmer pack', 'Blankets and quilts for a family'], [50, 'Winter food supplies', 'Food for the most needy']],
    body: ['In Gaza, families are left with tattered tents against the cold. In Pakistan, families recovering from floods face freezing nights without proper shelter. Without blankets, warm clothes or heating, the cold brings hypothermia and illness.', 'This winter, let’s show that humanity knows no borders.'] },
  { slug: 'sadaqah-e-madinah', title: 'Sadaqah-e-Madinah', short: '£13 a month, less than 50p a day, as a permanent Sadaqah Jariyah.', img: 'food-pack-family-2', region: 'Where most needed', tags: ['jariyah', 'monthly'],
    unit: { amt: 13, text: 'A month of giving that honours the Prophet’s ﷺ first deeds in Madinah' },
    options: [[13, '£13 a month', 'Honours the Prophet’s ﷺ first commands and deeds in Madinah', 'monthly'], [26, '£26 a month', 'Double the blessings', 'monthly']],
    body: ['The Holy Prophet ﷺ spent blessed years in Madinah Munawwarah, laying the foundations of Islam and serving humanity. To honour that legacy, Mission Salaam introduces Sadaqah-e-Madinah.', 'By pledging £13 a month, less than 50p a day, you set up a permanent Sadaqah Jariyah. Connect your wealth and your family to the blessings of Madinah Munawwarah.'] },
  { slug: 'new-muslims', title: 'New Muslims', short: 'Revert packs and Qur’ans for new Muslims in Uganda.', img: 'masjid-renovation-after', region: 'Uganda', tags: ['sadaqah'],
    unit: { amt: 35, text: 'A revert pack: jubba, topi, qaida and a basic Islamic guide' },
    options: [[35, 'Revert pack', 'Support a new Muslim'], [70, '2 revert packs', 'Support two new Muslims'], [150, 'Donate 50 Qur’ans', 'For newly reverted brothers and sisters']],
    body: ['In regions like Uganda, many are embracing Islam, but their journey often begins in extreme poverty, without proper clothing, prayer essentials or Islamic education.', 'Our New Muslim Packs give modest jubbas and topis to pray with dignity, and qaidas and guides to begin with the Qur’an, alongside our Restore a Masjid work so they have a community to grow in.'], imgNote: 'Using a photo of a restored Ugandan masjid community; no revert-pack photo supplied yet' },
  { slug: 'dawah', title: 'Dawah', short: 'Help the message of Islam reach hearts, and keep young Muslims close to it.', img: 'boy-with-quran', region: 'UK and worldwide', tags: ['jariyah'],
    unit: { amt: 10, text: 'A contribution towards our Dawah fund' },
    options: [[10, 'Dawah fund', 'A £10 contribution'], [50, 'Dawah fund', 'A £50 contribution'], [100, 'Dawah fund', 'A £100 contribution']],
    body: ['Most people who discover the beauty of Islam do so through those who share it. Your support answers common questions, explains the principles of Islam, and helps young Muslims with their questions so they stay on the Deen.', 'Every prayer learned and every verse understood through these resources keeps adding to your scale of good deeds.'] },
  { slug: 'jummah-giving', title: 'Jummah Giving', short: 'A set amount every Friday at 12:45pm, so no Jummah passes without Sadaqah.', img: 'masjid-interior-africa', region: 'Where most needed', tags: ['sadaqah', 'weekly'], route: '#/jummah',
    unit: { amt: 5, text: 'Every Friday: helps cover the practical cost of delivering aid with care' } },
  { slug: 'the-mighty-fiver', title: 'The Mighty Fiver', short: '£5, £10 or £15 a month, sent each month to the most pressing need.', img: 'yemen-water-truck', region: 'Where most needed', tags: ['sadaqah', 'jariyah', 'monthly'],
    unit: { amt: 5, text: 'A month of water, food, medicine and learning where it is needed most' },
    options: [[5, 'The Mighty Fiver', '£5 a month', 'monthly'], [10, 'The Glorious Tenner', '£10 a month', 'monthly'], [15, 'The Excellent Fifteen', '£15 a month', 'monthly']],
    body: ['Small direct debits may seem insignificant on their own, but together they become a beacon of hope. Our trusted ground partners carry out need assessments, and each month we direct funds to the most pressing need.'] }
],

jummah: {
  amounts: [2, 5, 10, 25], time: 'Every Friday at 12:45pm (UK time)',
  intro: 'Most of us intend to give on Jummah. Then the khutbah ends, the masjid foyer is crowded, there’s no cash in the pocket, or family life takes over. Friday passes, and the Sadaqah we meant to give is left for next week.',
  how: [['Choose your amount', '£2, £5, £10, £25 or your own weekly Sadaqah.'], ['Set it up once', 'The first charge is taken on Friday at 12:45pm UK time.'], ['Give every Jummah', 'Your donation repeats each Friday. Cancel any time through our team.']],
  impact: [[2, 'A simple, sustained Sadaqah that keeps the work moving'], [5, 'Helps cover the practical costs of delivering aid with care'], [10, 'Strengthens ongoing relief and community programmes'], [25, 'Substantial weekly backing so we can reach further']],
  hadith: { text: 'The deeds most beloved to Allah are those that are done consistently, even if they are small.', ref: 'Ibn Majah 4240' }
},

zakat: {
  nisab: { silver: 661.35, gold: 8050.78, silverG: 612.36, goldG: 87.48, date: '19 December 2026' },
  faq: [
    ['Who has to pay Zakat?', 'Every adult Muslim of sound mind whose zakatable wealth has stayed at or above the Nisab for one full lunar (Hijri) year.'],
    ['What is the Nisab?', 'The minimum wealth you must hold before Zakat is due: the value of 87.48g of gold or 612.36g of silver. Many scholars recommend the lower silver Nisab, as it means more people pay and more people in need are helped.'],
    ['How much do I pay?', '2.5% of your total zakatable wealth after deducting debts that are due now. The calculator works it out for you.'],
    ['What counts?', 'Cash at home and in the bank, savings, gold and silver, business stock, shares and investments, and money owed to you that you expect back. Your main home, car, furniture and personal belongings are not included.'],
    ['When should I pay?', 'Once every lunar year, on the date your wealth first reached the Nisab. Many people pay in Ramadan, but it can be paid any time once it is due.'],
    ['Who can receive Zakat?', 'The Qur’an (9:60) names eight groups, including the poor, the needy, those in debt and travellers in difficulty.'],
    ['Can I add Gift Aid to my Zakat?', 'Yes. If you are a UK taxpayer, Gift Aid lets us claim an extra 25p from HMRC for every £1 you give, at no extra cost to you.']
  ],
  hadith: { text: 'Islam is based on five principles: to testify that none has the right to be worshipped but Allah and that Muhammad is the Messenger of Allah, to establish prayer, to give Zakat, to perform Hajj, and to fast during Ramadan.', ref: 'Sahih al-Bukhari 8' }
},

rates: { fidyaPerFast: 5, kaffarahPerFast: 300, kaffarahPerOath: 50, fitranaPerPerson: null /* not yet published by Mission Salaam */ },

give: {
  'sadaqah': { title: 'Sadaqah', ar: 'صدقة', lead: 'Sadaqah is voluntary charity given for the sake of Allah. It is not obligatory and can be given at any time, in any amount, by anyone.',
    sections: [['How much to give', 'There is no fixed amount. You give what you are able to give, and even small, regular donations carry great reward. What matters is sincerity, not size.'], ['Who can give', 'Anyone, regardless of wealth. At any time of the year. In any amount, large or small.']],
    hadith: { text: 'Charity does not decrease wealth.', ref: 'Sahih Muslim 2588' }, appeals: ['food-packs', 'gaza-emergency', 'million-meals-mission'] },
  'sadaqah-jariyah': { title: 'Sadaqah Jariyah', ar: 'صدقة جارية', lead: 'Voluntary charity that keeps benefiting people over time, so the reward continues for as long as the benefit remains.',
    sections: [['What it supports', 'Water wells and water systems, education, healthcare, community projects and long-term programmes that keep helping long after you give.'], ['How it differs from Sadaqah', 'Sadaqah brings an immediate or one-off benefit. Sadaqah Jariyah brings a continuous one. Islam encourages both.']],
    hadith: { text: 'When a person dies, their deeds come to an end except for three: ongoing charity, beneficial knowledge, or a righteous child who prays for them.', ref: 'Sahih Muslim 1631' }, appeals: ['safe-water-projects', 'build-a-masjid', 'widowhomes'] },
  'zakat-al-fitr': { title: 'Zakat al-Fitr', ar: 'زكاة الفطر', lead: 'A compulsory charity given at the end of Ramadan, before the Eid prayer, on behalf of each member of the household, so that those in need can celebrate Eid with dignity.',
    sections: [['Who pays', 'Every Muslim who has food or its equivalent beyond basic needs on the day of Eid, and on behalf of their dependants, including children.'], ['When to give', 'During Ramadan and before the Eid prayer. We encourage giving before the last days of Ramadan to allow time for distribution.']],
    hadith: { text: 'The Messenger of Allah ﷺ prescribed Zakat al-Fitr as a purification for the fasting person from idle and obscene speech and as food for the poor.', ref: 'Sunan Abu Dawood 1609, graded Sahih' }, calc: 'fitrana' },
  'fidya': { title: 'Fidya', ar: 'فدية', lead: 'A payment made when someone is permanently unable to fast in Ramadan and is not expected to make the fasts up later. It feeds people in need.',
    sections: [['Who pays Fidya', 'People with long-term or chronic illness, elderly people unable to fast, and those with no reasonable expectation of making up missed fasts. It does not apply to temporary illness, pregnancy or travel, where fasts can be made up later.'], ['How much', 'Fidya is based on the cost of a staple meal. Current estimated rate: £5 per missed fast. For example, 10 missed fasts × £5 = £50.'], ['A fiqh note', 'Fidya is only valid for those who cannot make up the fast later. If someone can fast later, Qada is required, not Fidya.']],
    hadith: { text: 'For those who can only fast with extreme difficulty, compensation can be made by feeding a needy person for every day not fasted. But whoever volunteers to give more, it is better for them.', ref: 'Surah Al-Baqarah 2:184' }, calc: 'fidya' },
  'kaffarah': { title: 'Kaffarah', ar: 'كفارة', lead: 'Compensation required when a Ramadan fast is broken deliberately without a valid excuse, or when a serious oath is broken. It carries a higher obligation than Fidya.',
    sections: [['A fast broken on purpose', 'Fulfilled by fasting 60 consecutive days, or feeding 60 people in need. UK rate: £300 per broken fast (60 meals × £5).'], ['A broken oath', 'Fulfilled by feeding 10 people, clothing 10 people, or fasting 3 days. UK rate: £50 per broken oath.'], ['Fidya or Kaffarah?', 'Fidya applies when fasting is permanently impossible. Kaffarah applies to deliberate actions without a valid reason.']],
    hadith: { text: 'The penalty for a broken oath is to feed ten poor people from what you normally feed your own family, or to clothe them… But if none of this is affordable, then you must fast three days.', ref: 'Surah Al-Ma’idah 5:89' }, calc: 'kaffarah' },
  'aqeeqah': { title: 'Aqeeqah', ar: 'عقيقة', lead: 'A recommended Sunnah to mark the birth of a child: an animal is sacrificed and the meat given as charity. Many families fulfil it through a charity so it reaches people in need.',
    sections: [['When', 'Ideally on the 7th day after birth. If missed, many scholars allow the 14th or 21st day, and it can still be done later, even years later.'], ['How', 'Two animals for a boy and one for a girl, meeting the same health and age conditions as Qurbani. It is a Sunnah, not an obligation, and only asked of a guardian who can afford it.']],
    hadith: { text: 'A boy is in pledge for his Aqiqah. Sacrifice is made for him on the seventh day, his head is shaved and he is given a name.', ref: 'Sunan Abu Dawood 2838, graded Hasan' }, contact: true },
  'islamic-wills': { title: 'Islamic Wills and Legacy Giving', ar: 'وصية', lead: 'Planning how your wealth is shared according to Islamic principles, while leaving a lasting charitable gift.',
    sections: [['Why it matters', 'It makes sure inheritance follows Islamic guidance, prevents family disputes, fulfils a religious duty, and lets your charity carry on after death.'], ['Charity in your will', 'Up to one-third of an estate may go to non-heirs, including charitable causes, community projects and religious institutions. Anything beyond one-third needs the heirs’ consent.'], ['When to write one', 'As soon as you own assets or have dependants, and especially when living in a non-Muslim country. Review it after marriage, children or new assets.']],
    hadith: { text: 'Islam allows up to one-third of an estate to be given to non-heirs.', ref: 'Sahih al-Bukhari 5659, Sahih Muslim 1628' }, contact: true }
},

masjids: [
  ['masjid-muhammadia-ajk', 'Masjid Muhammadia', 'Azad Kashmir'], ['masjid-shaukat-ali-ajk', 'Masjid Shaukat Ali', 'Azad Kashmir'], ['masjid-yaqoob-ajk', 'Masjid Yaqoob', 'Azad Kashmir'],
  ['masjid-aziz-ajk', 'Masjid Aziz', 'Azad Kashmir'], ['masjid-faizan-ajk', 'Masjid Faizan', 'Azad Kashmir'], ['masjid-ayesha-ajk', 'Masjid Ayesha', 'Azad Kashmir'],
  ['masjid-muhammad-uganda', 'Masjid Muhammad', 'Uganda'], ['masjid-huda-uganda', 'Masjid Huda', 'Uganda'], ['masjid-rahman-uganda', 'Masjid Rahman', 'Uganda'],
  ['masjid-mustafa-uganda', 'Masjid Mustafa', 'Uganda'], ['masjid-abdul-hannan-uganda', 'Masjid Abdul Hannan', 'Uganda'],
  ['masjid-amina-sindh', 'Masjid Amina', 'Sindh'], ['masjid-sadiq-sindh', 'Masjid Sadiq', 'Sindh'], ['masjid-afzal-punjab', 'Masjid Afzal', 'Punjab'], ['masjid-jannah-sindh', 'Masjid Jannah', 'Sindh'],
  ['masjid-e-jannah-tanzania', 'Masjid E Jannah', 'Tanzania'], ['masjid-zahid-tanzania', 'Masjid Zahid', 'Tanzania']
],
renovation: { before: 'masjid-renovation-before', after: 'masjid-renovation-after-3', note: 'A masjid renovation in Uganda, donated by a UK family.' },

journey: [
  ['You give', 'Choose an appeal, or Where Most Needed. Mark it as Zakat, Sadaqah, Lillah or Kaffarah, and add Gift Aid if you pay UK tax.'],
  ['Partners assess the need', 'Trusted ground partners in each country carry out need assessments, so money goes to the most pressing need.'],
  ['Built or bought locally', 'Food, water and building work are sourced locally, with qualified engineers on masjid builds and verified land only.'],
  ['Handed over with a name', 'Hand pumps, wells, homes and masjids carry a plaque with the donor’s name, unless you ask us not to.'],
  ['You see it', 'Donors to masjids and homes receive a feedback report and a video of the finished project. Imam Ehsan often travels to deliver aid in person.']
],

voices: [
  { who: 'Sister Kausar', text: 'Such quick and impressive feedback ma sha Allah, and I’m very appreciative that you went to the trouble of accommodating the Urdu on some of the plaques. Lots of duas for all involved.', src: 'missionsalaam.org.uk' },
  { who: 'Muhammad Nasir', text: 'Through their workshops and outreach, they have created a welcoming space where unity and understanding thrive. I am proud to support such a vital, heart-centred organisation.', src: 'missionsalaam.org.uk' },
  { who: 'A Mission Salaam orphan sponsor', text: 'Sponsoring a child through Mission Salaam gave me more than I ever expected. I feel connected, inspired, and deeply moved knowing I’m making a real difference.', src: 'missionsalaam.org.uk, Orphan Care page' }
],

founderLetter: ['At the heart of Mission Salaam lies a simple, yet profound conviction: that the values of love, compassion, and unity have the power to transform lives.', 'When we established this movement, our vision was to bridge gaps and heal wounds by drawing from the timeless, inclusive message of love embedded in Islam, a message that knows no boundaries of background, ethnicity, or belief.', 'Today, I invite you to join us on this journey. Whether through local engagement or our global outreach, every act of kindness helps us foster a world where understanding prevails.'],

about: {
  lead: 'Salaam means peace, safety and soundness, and it is a way of spreading love. Those values guide how we deliver your donations, from our base in Luton, to communities in need, handling every donation as an Amanah (trust).',
  mission: 'Spread the correct message of Islam.', vision: 'Uplift communities with good work.',
  approach: [['Community engagement', 'Events, workshops and local initiatives that bring people of different backgrounds together.'], ['Global outreach', 'Partnerships that meet humanitarian need abroad, from emergency relief to projects that break the cycle of poverty.'], ['Education', 'Programmes that share the common values that bind us and clear up misconceptions about Islam.']],
  objects: ['Advancing the Islamic religion through scholarships for children and young people to receive supplementary faith education.', 'Relieving poverty in Pakistan and Uganda by providing accessible public clean water supplies.', 'Providing food relief to people affected by war, natural disaster or catastrophe, mainly in Pakistan and Uganda.', 'Relieving hardship for employed homeless people in the UK, including those in shelters, by providing emergency food.'],
  trustees: [['Muhammad Ehsanullah', 'Chair and founder', 'Trustee since June 2022'], ['Abdul Majid', 'Trustee', 'Trustee since June 2022'], ['Hamza Shaukat', 'Trustee', 'Trustee since June 2023']],
  finances: [['2023', 30501, 12641], ['2024', 93201, 88171], ['2025', 161924, 129006], ['2026', 279809, 236171]],
  financeNote: 'Financial years ending 30 June. Source: Charity Commission register, charity 1199236.',
  areas: 'Pakistan, Uganda, and throughout England and Wales, with emergency work in Gaza, Jordan, Yemen, Tanzania, Bangladesh and India.'
},

news: [
  { slug: 'delivering-aid-to-gaza', title: 'Delivering aid to Gaza', date: '2026-06-15', img: 'gaza-truck-imam', kind: 'From the field',
    body: ['This time the journey wasn’t easy. The flight was cancelled multiple times, and the team on the ground kept advising me to wait until the situation in the region settled a bit.', 'But I had made a promise to my beloved brothers and sisters: that before Eid al-Adha, we would send another truck for Gaza. So I told them to stay ready, I would come on any available flight.', 'SubhanAllah, the flight was almost empty. Many people are avoiding travel due to the ongoing tensions in the region. But Alhamdulillah, I have arrived safely. Right now, we are preparing another truck filled with rice and flour.', 'I want to sincerely thank each and every one of you who contributed and made this possible. May Allah bring ease into your lives, just as you have brought ease to the orphans of Gaza.'],
    gallery: ['gaza-forklift', 'gaza-warehouse', 'gaza-flour-pallets', 'gaza-truck-2'] },
  { slug: 'how-your-qurbani-was-delivered', title: 'How your Qurbani was delivered, and the difference it made', date: '2026-06-15', img: 'qurbani-2026-pakistan', kind: 'Qurbani',
    body: ['When you made your intention to offer Qurbani this Eid, you trusted us with more than an act of charity. Alhamdulillah, your Qurbani was carried out with care, sincerity and responsibility.', 'Only healthy, well-fed animals of the proper age were selected. On the days of Eid the sacrifice was carried out with takbeer, in the name of Allah. The meat was cleaned, packed and divided into fair portions.', 'It reached families in remote villages with no means of buying meat, widows and orphans in refugee camps, daily wage earners struggling with rising costs, and children who hadn’t tasted meat for months.', 'Taqabbal Allah minna wa minkum. Eid Mubarak from all of us.'],
    gallery: ['qurbani-2025-india', 'qurbani-2026-pakistan'] },
  { slug: 'muharram-and-its-importance', title: 'Muharram and its importance: a sacred month in Islam', date: '2026-06-15', img: 'masjid-interior-africa', kind: 'Reflection',
    body: ['Muharram marks the beginning of the Islamic New Year and is one of the four sacred months, with Dhul-Qi’dah, Dhul-Hijjah and Rajab.', 'Its most significant day is Ashura, the 10th. The Prophet ﷺ said: “Fasting on the Day of Ashura expiates the sins of the previous year” (Sahih Muslim), and recommended fasting the 9th or 11th as well.', 'For Shia Muslims, Muharram is a month of mourning and remembrance of the martyrdom of Imam Hussain ibn Ali at Karbala. The month teaches standing for justice, patience, renewal and unity.', 'Recommended acts: fasting the 9th and 10th (or 10th and 11th), giving charity, more prayer, Qur’an and dhikr, and avoiding sin, which weighs more in the sacred months.'] },
  { slug: 'ramadan-iftar-gaza', title: 'Mission Salaam begins Ramadan with iftar meal deliveries in Gaza', date: '2025-12-12', img: 'gaza-meal-packing', kind: 'Gaza', live: 'https://missionsalaam.org.uk/news/' },
  { slug: 'masjids-azad-kashmir', title: 'Our masjids construction has started in Azad Kashmir', date: '2025-12-12', img: 'masjid-yaqoob-build', kind: 'Masjids', live: 'https://missionsalaam.org.uk/news/' },
  { slug: 'flood-food-distribution', title: 'Food distribution to flood-affected refugees in Pakistan', date: '2025-12-12', img: 'flood-food-dua', kind: 'Pakistan', live: 'https://missionsalaam.org.uk/news/' }
],
blogCount: 30, blogUrl: 'https://missionsalaam.org.uk/blogs/',
blogs: ['How to write an Islamic will in the UK: family, charity and the one-third rule', 'Can you give Zakat to family members?', 'How much does it cost to build a water well? A UK donor guide', 'Is it better to give Sadaqah in secret or in public?', 'Sadaqah Jariyah after death: what can you donate for a loved one?', 'When do I need to pay Zakat? Understanding Nisab and Hawl'],

documentary: { title: 'Islam Channel Urdu: documentary on Mission Salaam', id: 'zQ3dU2-Leao', text: 'Islam Channel Urdu travelled with Mission Salaam to meet the families your donations reach: hungry households receiving food, communities getting clean water for the first time, and villages gaining a safe place to pray.' },

partners: [
  { id: 'islam-channel-urdu', name: 'Islam Channel Urdu', logo: 'media/logos/islam-channel-urdu.webp', role: 'Media partner', text: 'Travelled with Mission Salaam to film the families your donations reach, and partners on the Hijrah Walk.', url: 'https://www.youtube.com/watch?v=zQ3dU2-Leao' },
  { id: 'ary-qtv', name: 'ARY QTV', logo: 'media/logos/ary-qtv.webp', role: 'Media partner', text: 'Partner on Imam Ehsan’s Hijrah Walk campaign.' },
  { id: 'luton-quran-academy', name: 'Luton Quran Academy', logo: 'media/logos/luton-quran-academy.webp', role: 'Community partner', text: 'Luton partner on Imam Ehsan’s Hijrah Walk campaign.' },
  { id: 'ilford-islamic-centre', name: 'Ilford Islamic Centre', logo: null, role: 'Aid partner', text: 'Co-branded Mission Salaam’s Gaza aid trucks and Eid gifts: “Aid for the people of Gaza. Your Zakat delivers Hope.”' }
],

deployments: [
  { id: 'jordan', place: 'Jordan', img: 'jordan-imam-girl', text: 'Deliver vital relief and support to displaced families and vulnerable communities.' },
  { id: 'pakistan', place: 'Pakistan', img: 'pakistan-meal-boxes', text: 'Help distribute essential aid, clean water solutions and emergency resources to remote areas.' },
  { id: 'uganda', place: 'Uganda', img: 'deep-well-opening-uganda', text: 'Work alongside local teams to hand-deliver sustainable aid and community development resources.' }
],
volunteer: {
  lead: 'Our volunteers are the heartbeat of everything we do. From raising awareness in Luton to delivering aid abroad, your time and skills create a lasting ripple. You don’t need experience, just a heart willing to serve.',
  roles: [['Events and fundraising', 'Plan, promote and run charity dinners, community challenges and local campaigns.'], ['Digital and creative', 'Photography, video, design or social media to tell our beneficiaries’ stories.'], ['Logistics and admin', 'Behind the scenes: campaign preparation, donor relations and admin.'], ['Ground deployments', 'Be the hands that distribute aid on our trips to Jordan, Pakistan and Uganda.']],
  expect: 'This isn’t just a trip. You will meet the people behind the statistics, understand the challenges they face, and distribute aid with your own hands, from packing food parcels to smiling with the children whose lives you are touching.'
},

hadithBand: { text: 'Give charity without delay, for it stands in the way of calamity.', ref: 'Narrated by Anas bin Malik (رضي الله عنه), Al-Mu’jam al-Awsat lil-Tabarani 5639' },

giftAid: {
  short: 'Add 25% at no cost to you. I’m a UK taxpayer.',
  decl: 'I want to Gift Aid my donation of {amt} and any donations I make in the future or have made in the past 4 years to Mission Salaam. I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax than the amount of Gift Aid claimed on all my donations in that tax year it is my responsibility to pay any difference.',
  notes: 'Please tell us if you want to cancel this declaration, change your name or home address, or no longer pay enough tax on your income and/or capital gains. Gift Aid applies to donations only, never to tickets or anything you receive in return.'
}
};

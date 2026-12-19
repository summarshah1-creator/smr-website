import json
# slug: (category, name, aliases, [(raw file, variant), ...], note)
# Variants: logo = full colour main logo · logo-white = version for dark backgrounds · icon = symbol only
#           crest/lockup/wordmark/tagline = other official arrangements · two-tone etc. as named
M = {
# ---------- mosques & Islamic centres (latest set: Jummah Winter Campaign) ----------
'akbaria':        ('mosques','Akbaria Mosque',[],[('winter/akbaria.svg','logo')]),
'al-bilal':       ('mosques','Al-Bilal Mosque',[],[('winter/al-bilal.svg','logo')]),
'al-furqan':      ('mosques','Al-Furqan Mosque',[],[('winter/al-furqan.svg','logo')]),
'al-hira':        ('mosques','Al-Hira Educational & Cultural Centre',[],[('winter/al-hira.svg','logo')]),
'al-huda':        ('mosques','Al-Huda Mosque',[],[('winter/al-huda.svg','logo')]),
'al-jalal':       ('mosques','Al-Jalal Mosque',[],[('winter/al-jalal.svg','logo')]),
'as-sunnah':      ('mosques','As-Sunnah Mosque',[],[('winter/as-sunnah.svg','logo')]),
'bait-ul-abraar': ('mosques','Jamiatul Uloom Al Islamia (Bait-ul-Abraar)',['Jamiatul Uloom'],[('winter/bait-ul-abraar.png','logo')]),
'bpjm':           ('mosques','Bury Park Jamia Masjid (BPJM)',['BPJM'],[('winter/bpjm.svg','logo'),('winter/bpjm-hd.png','logo')]),
'bury-park-jamia':('mosques','Bury Park Jamia Masjid (Arabic lockup)',[],[('winter/bury-park-jamia.png','logo')]),
'bushmead':       ('mosques','Bushmead Masjid',[],[('winter/bushmead.svg','logo')]),
'dallow-centre':  ('mosques','Dallow Centre',[],[('winter/dallow-centre.svg','logo')]),
'dunstable-masjid':('mosques','Dunstable Masjid',[],[('winter/dunstable-masjid.png','logo')]),
'faizan-e-mushkil-kusha':('mosques','Faizan-e-Mushkil Kusha',[],[('winter/faizan-e-mushkil-kusha.png','logo')]),
'farley-hill-cc': ('mosques','Farley Hill Community Centre',[],[('winter/farley-hill-cc.svg','logo')]),
'farley-hill-masjid':('mosques','Farley Hill Masjid',[],[('winter/farley-hill-masjid.svg','logo')]),
'ghosia-trust':   ('mosques','Jamia Islamia Ghousia Trust',['Ghosia Trust','Ghousia Trust','Jamia Islamia Ghosia Trust'],[('winter/ghosia-trust.svg','logo')]),
'hockwell-ring':  ('mosques','Hockwell Ring Masjid (HRM)',['HRM'],[('winter/hockwell-ring.png','logo')]),
'ibrahim':        ('mosques','Masjid Ibrahim',[],[('winter/ibrahim.png','logo')]),
'irshad':         ('mosques','Irshad Trust',[],[('winter/irshad.svg','logo')]),
'jalalabad':      ('mosques','Jalalabad Masjid & Islamic Centre',[],[('winter/jalalabad.png','logo')]),
'keech-hospice':  ('mosques','Keech Hospice (Jummah venue)',[],[('winter/keech-hospice.svg','logo')]),
'kokni':          ('mosques','Kokni Muslim Welfare',[],[('winter/kokni.svg','logo')]),
'leagrave-hall':  ('mosques','Leagrave Hall Masjid',[],[('winter/leagrave-hall.png','logo')]),
'lewsey-cc':      ('mosques','Lewsey Community Centre',[],[('winter/lewsey-cc.svg','logo')]),
'lucas-gardens':  ('mosques','Lucas Gardens',[],[('winter/lucas-gardens.svg','logo')]),
'luton-central':  ('mosques','Luton Central Mosque',[],[('winter/luton-central.svg','logo')]),
'luton-islamic-centre':('mosques','Luton Islamic Centre',[],[('winter/luton-islamic-centre.svg','logo')]),
'madinah':        ('mosques','Madinah Masjid',[],[('winter/madinah.svg','logo'),('let/madinah-mark.png','icon'),('let/madinah-mark-white.png','icon-white')]),
'masjid-e-ali':   ('mosques','Masjid-e-Ali',[],[('winter/masjid-e-ali.svg','logo')]),
'masjid-e-noor':  ('mosques','Masjid Noor',['Masjid-e-Noor','Masjid Noor Luton'],[('hand/masjid-e-noor-logo.svg','logo'),('hand/masjid-e-noor-logo-on-dark.svg','logo-on-dark'),('hand/masjid-e-noor-logo-white.svg','logo-white'),('hand/masjid-e-noor-logo-black.svg','logo-black'),('hand/masjid-e-noor-icon.svg','icon')]),  # owner approved HD redraw 19 Dec 2026 (source: hand/masjid-e-noor-source.jpg)
'raynham-way-cc': ('mosques','Raynham Way Community Centre',[],[('winter/raynham-way-cc.svg','logo')]),
'saints-area':    ('mosques','Saints Area Masjid',[],[('winter/saints-area.svg','logo')]),
'shah-jalal':     ('mosques','Shah Jalal Islamic Foundation',[],[('winter/shah-jalal.png','logo')]),
'suffa-tul-islam':('mosques','Suffa Tul Islam Luton',[],[('winter/suffa-tul-islam.png','logo')]),
'turkish-ca':     ('charities','Luton Turkish Community Association (LTCA)',['LTCA','Luton Turkish Cultural Association'],[('winter/turkish-ca.png','logo')]),
'venue-central':  ('mosques','Venue Central',[],[('winter/venue-central.svg','logo')]),
'yusuf-hall':     ('mosques','Yusuf Hall, Sundon Park',[],[('winter/yusuf-hall.png','logo')]),
'zakariya':       ('mosques','Zakariya Masjid',[],[('winter/zakariya.svg','logo')]),
'zuhri-academy':  ('mosques','Zuhri Academy',[],[('winter/zuhri-academy.svg','logo')]),
# ---------- schools & colleges ----------
'icknield':       ('schools','Icknield High School',['Icknield'],[('inline/icknield.svg','logo'),('let/icknield.png','icon')]),
'chiltern-academy':('schools','Chiltern Academy',[],[('chiltern/chiltern-lockup.svg','logo'),('chiltern/chiltern-lockup-2400.png','logo'),('chiltern/chiltern-lockup-white.svg','logo-white'),('chiltern/chiltern-crest.svg','crest'),('chiltern/chiltern-crest-1600.png','crest')]),
'chiltern-learning-trust':('schools','Chiltern Learning Trust',['CLT'],[('ngs/chiltern-trust.webp','logo'),('ngs/chiltern-trust-light.webp','logo-white'),('let/chiltern-tree.png','icon')]),
'farley-junior':  ('schools','Farley Junior Academy',['Farley'],[('inline/farley-badge.png','logo'),('inline/farley-tagline.png','tagline')]),
'norton-road':    ('schools','Norton Road Primary School',[],[('inline/norton-road-mark.webp','logo-compact'),('inline/norton-road-wordmark.webp','wordmark'),('inline/norton-road-intro.webp','logo')]),
'luton-sixth-form':('schools','Luton Sixth Form College',['LSFC'],[('hand/luton-sixth-form-logo.svg','logo'),('hand/luton-sixth-form-logo-on-dark.svg','logo-on-dark'),('hand/luton-sixth-form-logo-white.svg','logo-white'),('hand/luton-sixth-form-logo-black.svg','logo-black'),('hand/luton-sixth-form-icon.svg','icon')]),
'barnfield-college':('schools','Barnfield College',[],[('ngs/barnfield-college.webp','logo'),('ngs/barnfield-college-light.webp','logo-white'),('let/barnfield.png','icon')]),
'cardinal-newman':('schools','Cardinal Newman Catholic School',[],[('let/cardinal-newman.png','icon')]),
'chalk-hills':    ('schools','Chalk Hills Academy',[],[('let/chalk-hills.png','icon')]),
'challney-boys':  ('schools','Challney High School for Boys',[],[('let/challney-boys.png','icon')]),
'challney-girls': ('schools','Challney High School for Girls',[],[('let/challney-girls.png','icon')]),
'chantry':        ('schools','Chantry Primary Academy',[],[('let/chantry.png','icon')]),
'dallow':         ('schools','Dallow Primary School',[],[('let/dallow.png','icon')]),
'denbigh':        ('schools','Denbigh High School',[],[('let/denbigh.png','icon')]),
'downside':       ('schools','Downside Primary School (DPS)',['DPS'],[('let/downside.png','icon')]),
'hillborough':    ('schools','Hillborough Junior School',[],[('let/hillborough.png','icon')]),
'lea-manor':      ('schools','Lea Manor High School',[],[('let/lea-manor.png','icon')]),
'lealands':       ('schools','Lealands High School',[],[('let/lealands.png','icon')]),
'putteridge':     ('schools','Putteridge High School',[],[('let/putteridge.png','icon')]),
'qes':            ('schools',"Queen Elizabeth School (QES)",['QES'],[('let/qes.png','icon')]),
'stockwood-park': ('schools','The Stockwood Park Academy',[],[('let/stockwood-park.png','icon')]),
'stopsley':       ('schools','Stopsley High School (SHS)',['SHS'],[('let/stopsley.png','icon')]),
'wigmore':        ('schools','Wigmore Primary School',[],[('let/wigmore.png','icon')]),
'woodlands':      ('schools','Woodlands Secondary School',[],[('let/woodlands.png','icon')]),
'active-support': ('schools','Active Support Education Centre',['ASEC'],[('asec/asec-mark.svg','logo'),('asec/asec-mark-on-dark.svg','logo-white'),('asec/asec-mark-white.svg','mono-white')]),
# ---------- charities & community organisations ----------
'ngs':            ('charities','NGS Youth & Community (Next Generation Scheme)',['NGS','Next Generation Scheme'],[('ngs/ngs.svg','logo'),('ngs/ngs-light.webp','logo-white')]),
'raise-up':       ('charities','The Raise Up Foundation',['Raise Up'],[('raiseup/raise-up.svg','logo'),('raiseup/raise-up-white.svg','logo-white'),('hand/raise-up-icon.svg','icon')]),
'courtney-foundation':('charities','The Courtney Foundation',['Courtney Foundation','cf'],[('courtney/courtney-mark.webp','app-icon')]),
'luton-foodbank': ('charities','Luton Foodbank',['foodbank'],[('winter/foodbank.svg','logo'),('winter/foodbank.png','logo'),('winter/foodbank-white.svg','logo-white'),('winter/foodbank-white.png','logo-white'),('ngs/luton-foodbank.webp','logo-tagline')]),
'human-appeal':   ('charities','Human Appeal',[],[('winter/human-appeal.svg','logo'),('winter/human-appeal.png','logo'),('winter/human-appeal-white.svg','logo-white'),('winter/human-appeal-white.png','logo-white')]),
'sunnah-charity': ('charities','Sunnah (charity that never ends)',['Sunnah'],[('let/sunnah-charity.png','logo')]),
'blcf':           ('charities','Bedfordshire & Luton Community Foundation',['BLCF'],[('courtney/blcf.webp','logo')]),
'comic-relief':   ('charities','Comic Relief',[],[('courtney/comic-relief.webp','logo')]),
'discover-islam': ('charities','Discover Islam',['Discover Islam Luton'],[('hand/discover-islam-logo.svg','logo'),('hand/discover-islam-logo-on-dark.svg','logo-on-dark'),('hand/discover-islam-icon.png','icon')]),
'faces':          ('charities','FACES (Faiths Against Child Sexual Exploitation)',['FACES'],[('courtney/faces.webp','logo')]),
'groundwork':     ('charities','Groundwork',[],[('courtney/groundwork.webp','logo')]),
'grow-your-potential':('charities','Grow Your Potential',['GYP'],[('courtney/gyp.svg','logo')]),
'hilden':         ('charities','Hilden',[],[('courtney/hilden.svg','logo')]),
'hygiene-bank':   ('charities','The Hygiene Bank',[],[('courtney/hygiene-bank.svg','logo')]),
'noah':           ('charities','NOAH Enterprise',['NOAH'],[('courtney/noah.svg','logo')]),
'nijjor-manush':  ('charities','Nijjor Manush',[],[('courtney/nijjormanush.webp','logo')]),
'lets-hub':       ('charities','LETS Hub (Luton Employment Training Skills)',['letshub'],[('courtney/lets-hub.webp','logo')]),
'utilita-giving': ('charities','Utilita Giving',[],[('courtney/utilita-giving.webp','logo')]),
'hightown-baptist':('charities','Hightown Baptist Church',['HBC'],[('courtney/hightown-baptist.webp','logo')]),
'kdf':            ('charities','Kashmir Development Foundation',['KDF'],[('ngs/kdf.webp','logo')]),
'level-trust':    ('charities','Level Trust',[],[('ngs/level-trust.webp','logo'),('ngs/level-trust-light.webp','logo-white')]),
'community-fund': ('charities','The National Lottery Community Fund',['TNLCF','National Lottery'],[('ngs/community-fund.webp','logo'),('ngs/community-fund-light.webp','logo-white')]),
'empowering':     ('charities','Empowering Education',[],[('ngs/empowering.webp','logo'),('ngs/empowering-light.webp','logo-white')]),
'mary-seacole':   ('charities','Mary Seacole Housing Association',[],[('ngs/mary-seacole.webp','logo'),('ngs/mary-seacole-light.webp','logo-white')]),
'ctp':            ('charities','CTP',['CTP'],[('ngs/ctp.webp','logo')]),
'fcg':            ('charities','Farley Community Group',['FCG'],[('ngs/fcg.webp','logo')]),
'luton-point':    ('charities','Luton Point',[],[('let/luton-point.png','logo')]),
'lantern':        ('charities','Lantern (Let\'s Eat Together partner)',[],[('let/lantern.png','icon')]),
# ---------- council, public & youth ----------
'active-luton':   ('community','Active Luton',[],[('ngs/active-luton.webp','logo')]),
'luton-rising':   ('community','Luton Rising',[],[('ngs/luton-rising.webp','logo')]),
'luton-energise': ('community','Luton Energise Holiday Camps (HAF)',['Energise'],[('ngs/luton-energise.webp','logo')]),
'tokko':          ('community','Tokko Youth Hub',['Tokko'],[('ngs/tokko.webp','logo'),('ngs/tokko-light.webp','logo-white'),('ngs/tokko-stack.webp','lockup'),('ngs/tokko-wide.webp','wide')]),
'luton-allstars': ('community','Luton Allstars Football Club (MTAC)',['Allstars'],[('ngs/allstars.webp','logo')]),
'suez':           ('community','SUEZ',[],[('ngs/suez.webp','logo')]),
# ---------- campaigns & events ----------
'jummah-winter-campaign':('campaigns','Jummah Winter Campaign',['JWA','Jummah Winter Appeal'],[('winter/jummah-winter-appeal.svg','logo'),('winter/jummah-winter-campaign.png','logo'),('winter/jummah-winter-campaign-light.png','logo-white'),('winter/jwa.png','logo-compact'),('winter/jwa-light.png','logo-compact-white'),('winter/jwa-icon.png','icon')]),
'lets-eat-together':('campaigns',"Let's Eat Together",[],[('let/lets-eat-together.png','wordmark')]),
'big-iftar-luton':('campaigns','The Big Iftar Luton',['Big Iftar'],[('let/big-iftar.png','logo')]),
'wellness-walk':  ('campaigns','Wellness Walk',[],[('let/wellness-walk.png','icon')]),
# ---------- media ----------
'inspire-fm':     ('media','Inspire FM 105.1',['Inspire','Inspire FM'],[('winter/inspire-fm.svg','logo'),('winter/inspire-fm.png','logo'),('winter/inspire-fm-white.svg','logo-white'),('winter/inspire-fm-white.png','logo-white')]),
# ---------- businesses & sponsors ----------
'aa-carpets':     ('businesses','AA Carpets and Furniture',[],[('ngs/aa-carpets.webp','logo')]),
'aegis':          ('businesses','Aegis Support Services',[],[('ngs/aegis.webp','logo')]),
'taxwise':        ('businesses','TaxWise Accountancy',['TaxWise'],[('fobe/taxwise.jpeg','logo')]),
'willmott-dixon': ('businesses','Willmott Dixon',[],[('fobe/willmott-dixon.webp','logo')]),
'don-millers':    ('businesses','Don Millers',[],[('fobe/don-millers.png','logo')]),
'spud-kingz':     ('businesses','Spud Kingz',['Spud Kings'],[('fobe/spud-kingz.png','logo')]),
'woolfe-and-co':  ('businesses','Woolfe & Co Solicitors',['Woolfe and Co'],[('fobe/woolfe-and-co.jpeg','logo')]),
'aghaz':          ('businesses','Aghaz by AN',[],[('ngs/aghaz.webp','logo')]),
'al-nikah':       ('businesses','Al Nikah Wedding Services',[],[('ngs/al-nikah.webp','logo')]),
'ambala':         ('businesses','Ambala',[],[('ngs/ambala.webp','logo')]),
'amee-jee':       ('businesses','Amee Jee',[],[('ngs/amee-jee.webp','logo')]),
'bhajis-kitchen': ('businesses',"Bhaji's Kitchen",[],[('ngs/bhajis.webp','logo')]),
'bliss-boutique': ('businesses','Bliss Boutique',[],[('ngs/bliss.webp','logo')]),
'gao-express':    ('businesses','Gao Express',[],[('ngs/gao-express.webp','logo')]),
'global-groceries':('businesses','Global Groceries Luton',[],[('ngs/global-groceries.webp','logo')]),
'grand-royale':   ('businesses','Grand Royale',[],[('ngs/grand-royale.webp','logo')]),
'hannah-solicitors':('businesses','Hannah Solicitors',[],[('ngs/hannah-solicitors.webp','logo')]),
'house-of-elegance':('businesses','House of Elegance',[],[('ngs/house-of-elegance.webp','logo')]),
'kashmir-catering':('businesses','Kashmir Catering Services',[],[('ngs/kashmir-catering.webp','logo')]),
'luton-halal':    ('businesses','Luton Halal Meat Centre',[],[('ngs/luton-halal.webp','logo')]),
'maliks-khan':    ('businesses','Maliks & Khan Solicitors',[],[('ngs/maliks-khan.webp','logo')]),
'memsaab':        ('businesses','Memsaab',[],[('ngs/memsaab.webp','logo')]),
'niralla':        ('businesses','Niralla International Sweets',[],[('ngs/niralla.webp','logo')]),
'noreen':         ('businesses','Noreen Make Up Studio',[],[('ngs/noreen.webp','logo')]),
'nur-collection': ('businesses','Nur Collection',[],[('ngs/nur-collection.webp','logo')]),
'pulse-av':       ('businesses','Pulse AV',[],[('ngs/pulse-av.webp','logo'),('ngs/pulse-av-light.webp','logo-white')]),
'rainstone':      ('businesses','Rainstone Money Group',[],[('ngs/rainstone.webp','logo')]),
'shamzy':         ('businesses','Shamzy Hair & Makeup',[],[('ngs/shamzy.webp','logo')]),
'tops-pizza':     ('businesses',"Tops Pizza",[],[('ngs/tops-pizza.webp','logo')]),
'two-side':       ('businesses','Two Side Studios',[],[('ngs/two-side.webp','logo')]),
# ---------- own brand ----------
'smr-digital':    ('smr','SMR Digital',['SMR'],[('ngs/smr-digital.webp','logo'),('let/smr-digital-dark.png','logo'),('winter/smr-digital-light.png','logo-white'),('ngs/smr-mark-white.png','icon-white')]),
}

# ---------- added from the latest NGS build (venues, days out, council, faith & community) ----------
CATX={'venues':'Venues & days out'}
for s,c,n,al,f in [
 ('luton-council','community','Luton Council',['LBC','Luton Borough Council'],'luton-council.svg'),
 ('luton-bid','community','Luton BID (Step Forward Luton)',[],'luton-bid.svg'),
 ('luton-libraries','community','Luton Libraries',[],'luton-libraries.webp'),
 ('dunstable-tc','community','Dunstable Town Council',[],'dunstable-tc.svg'),
 ('ltfc','community','Luton Town Football Club',['LTFC','Hatters'],'ltfc.webp'),
 ('ltfc-trust','charities','Luton Town FC Community Trust',[],'ltfc-trust.webp'),
 ('youthscape','community','Youthscape',[],'youthscape.svg'),
 ('hangout-luton','community','Hangout Luton',[],'hangout-luton.svg'),
 ('st-marys','community',"St Mary's Church Luton",[],'st-marys.svg'),
 ('uni-beds','schools','University of Bedfordshire',['UoB'],'uni-beds.svg'),
 ('wildlife-trust','charities','Wildlife Trust BCN',[],'wildlife-trust.svg'),
 ('woodland-trust','charities','Woodland Trust',[],'woodland-trust.svg'),
 ('national-trust','charities','National Trust',[],'national-trust.svg'),
 ('keech-hospice-care','charities','Keech Hospice Care',['Keech'],'keech.svg'),
 ('skt-welfare','charities','SKT Welfare',[],'skt-welfare.svg'),
 ('muslim-undertaker','community','Muslim Undertaker',[],'muslim-undertaker.svg'),
 ('rosebuds','community','Rosebuds Luton Sisters',[],'rosebuds.webp'),
 ('muslim-panto','campaigns','Muslim Panto (Abdullah Afzal Productions)',[],'muslim-panto.webp'),
 ('venue-360','venues','Venue 360',[],'venue-360.svg'),
 ('cineworld','venues','Cineworld Luton',[],'cineworld.svg'),
 ('tenpin','venues','Tenpin Luton',[],'tenpin.svg'),
 ('funtura','venues','Funtura',[],'funtura.svg'),
 ('orbital','venues','Orbital Trampoline Park',[],'orbital.webp'),
 ('the-giggles','venues','The Giggles (Active Luton)',[],'the-giggles.webp'),
 ('padel-pass','venues','Padel Pass',[],'padel-pass.svg'),
 ('stockwood-golf','venues','Stockwood Park Golf Centre',[],'stockwood-golf.webp'),
 ('stockwood-discovery','venues','Stockwood Discovery Centre (The Culture Trust)',['Culture Trust'],'stockwood.svg'),
 ('hat-factory','venues','Hat Factory Arts Centre',[],'hat-factory.svg'),
 ('grove-theatre','venues','Grove Theatre, Dunstable',[],'grove-theatre.svg'),
 ('wardown-golf','venues','Wardown Adventure Golf',[],'wardown-golf.webp'),
 ('parkrun','venues','parkrun',[],'parkrun.svg'),
 ('everyone-active','venues','Everyone Active (The Dunstable Centre)',[],'everyone-active.svg'),
 ('teamsport','venues','TeamSport Dunstable',[],'teamsport.svg'),
 ('snakes-ladders','venues','Snakes & Ladders',[],'snakes-ladders.svg'),
 ('woodside-farm','venues','Woodside Farm',[],'woodside-farm.webp'),
 ('whipsnade','venues','ZSL Whipsnade Zoo',[],'whipsnade.svg'),
 ('woburn','venues','Woburn Safari Park',[],'woburn.webp'),
 ('dunstable-downs','venues','Dunstable Downs',[],'dunstable-downs.webp'),
 ('houghton-hall','venues','Houghton Hall Park',[],'houghton-hall.webp'),
 ('bennetts-splash','venues',"Bennett's Splash Park",[],'bennetts-splash.svg'),
 ('paintball-herts','venues','Paintball Hertfordshire',[],'paintball-herts.webp'),
 ('agent-brains','venues','Agent Brains',[],'agent-brains.svg'),
 ('luton-hoo','venues','Luton Hoo Estate',[],'luton-hoo.svg'),
 ('frasers-plus','venues','Frasers Plus Luton',[],'frasers-plus.webp'),
 ('happy-shark','venues','Happy Shark Comedy Club',[],'happy-shark.webp'),
 ('upfront-comedy','venues','Upfront Comedy',[],'upfront-comedy.webp'),
 ('luventertainment','venues','LUV Entertainment',[],'luventertainment.svg'),
 ('full-house','venues','Full House',[],'full-house.webp'),
 ('rayners','venues','Rayners Deja Vu Dance Studio',[],'rayners.svg')]:
    M[s]=(c,n,al,[('ngs2/'+f,'logo')])
M['groundwork'][3].insert(0,('ngs2/groundwork.svg','logo'))
M['grow-your-potential']=('charities','Grow Your Potential',['GYP'],[('ngs2/grow-your-potential.svg','logo')])
M['wigmore-valley-park']=('venues','Wigmore Valley Park',[],[('ngs2/wigmore.webp','logo')])
M['smr-digital'][3].append(('ngs2/smr-digital-white.webp','logo-white'))

# ---------- added 15 Nov (owner uploads) ----------
M['faces']=('charities','FACES (Faiths Against Child Sexual Exploitation)',['FACES'],[('new/faces.png','logo')])
M['lady-zia-wernher']=('schools','Lady Zia Wernher School',[],[('new/lady-zia-wernher.png','logo')])
M['avenue-centre']=('schools','Avenue Centre for Education',['Avenue'],[('new/avenue.png','logo')])
M['rabia']=('schools','Rabia Education Trust',["Rabia Girls' School","Rabia Boys' School",'Madrasa Islamia Primary','Rabia'],[('new/rabia.png','logo')])
M['mehria']=('schools','Mehria Primary School',['Mehria'],[('new/mehria.png','logo')])
M['al-falah']=('mosques','Al Falah Community Centre',['Al Falah'],[('new/al-falah.png','logo')])
M['ukim-luton']=('mosques','Madina Masjid (UKIM Luton)',['UKIM','UK Islamic Mission','Madina Masjid Oak Road'],[('new/ukim.png','icon')])
M['beds-chamber']=('community','Bedfordshire Chamber of Commerce',['Beds Chamber'],[('new/beds-chamber.png','logo'),('new/beds-chamber-small.png','logo-alt')])
M['beds-police']=('community','Bedfordshire Police',[],[('new/beds-police-crii.png','crest')])
M['beds-pcc']=('community','Bedfordshire Police & Crime Commissioner',['PCC'],[('new/beds-pcc.png','logo')])
M['luton-council'][3].append(('new/luton-wordmark.png','wordmark'))
M['lscm']=('mosques','Luton Sunni Council of Mosques',['LSCM'],[('new/lscm.png','logo'),('new/lscm-lockup.png','lockup')])
M['lcm']=('mosques','Luton Council of Mosques',['LCM'],[('new/lcm.png','logo'),('new/lcm-strip.png','logo-alt')])
# ---------- added 15 Nov, batch 2 ----------
M['higher-ground']=('community','Higher Ground',['Higher Ground Luton'],[('hand/higher-ground-logo.svg','logo'),('new/higher-ground.png','badge')])  # owner 29 Nov: wordmark is the main logo, round badge kept
M['aegis']=('businesses','Aegis Support Services',['Aegis'],[('new/aegis.png','logo'),('new/aegis-training.png','training')])
M['community-interest-luton']=('charities','Community Interest Luton',['CIL'],[('hand/community-interest-luton-logo.svg','logo'),('hand/community-interest-luton-logo-white.svg','logo-white'),('hand/community-interest-luton-logo-black.svg','logo-black'),('hand/community-interest-luton-logo-on-dark.svg','logo-on-dark')])  # owner approved redraw 28 Nov 2026 (source: hand/community-interest-luton-source.jpg)
M['one-eid']=('campaigns','1 Eid',['One Eid'],[('new/one-eid.png','logo')])
M['luton-mela']=('campaigns','Luton Mela',[],[('new/luton-mela.png','logo-tile')])
M['diverse-fm']=('media','Diverse FM',['Diverse'],[('new/diverse.png','logo')])
M['sunnah-charity'][3].insert(0,('new/sunnah.png','logo'))
M['ummah-welfare-trust']=('charities','Ummah Welfare Trust',['UWT'],[('new/ummah-welfare.png','logo')])
M['one-ummah']=('charities','One Ummah',[],[('new/one-ummah.png','logo-tile')])
M['islamic-relief']=('charities','Islamic Relief UK',['Islamic Relief','IRUK'],[('new/islamic-relief-uk.png','lockup-tile'),('new/islamic-relief.png','emblem-tile')])
M['human-appeal'][3].append(('new/human-appeal-stacked.png','logo-stacked'))
# ---------- added 15 Nov, batch 3 ----------
for s,c,n,al,f,v in [
 ('muslim-hands','charities','Muslim Hands',[],'muslim-hands','logo'),
 ('beds-hospitals','community','Bedfordshire Hospitals NHS Foundation Trust',['Bedfordshire Hospitals','NHS'],'beds-hospitals','logo'),
 ('beds-rcc','charities','Bedfordshire Rural Communities Charity',['Beds RCC','BRCC'],'beds-rcc','logo'),
 ('bedford-hospital-charity','charities','Bedford Hospital Charity & Friends',[],'bedford-hospital-charity','logo'),
 ('l-and-d-hospital','community','Luton & Dunstable University Hospital',['L&D','L and D Hospital'],'l-and-d-hospital','logo'),
 ('penrose-roots','charities','Penrose Roots',[],'penrose-roots','logo'),
 ('luton-irish-forum','community','Luton Irish Forum',[],'luton-irish-forum','logo'),
 ('luton-all-womens-centre','charities',"Luton All Women's Centre",['LAWC'],'luton-all-womens-centre','logo'),
 ('signposts','charities','SignPosts Luton',['Signposts'],'signposts','logo'),
 ('home-start','charities','Home-Start Luton',['Home Start'],'home-start','logo'),
 ('mind-blmk','charities','Mind BLMK',['Mind'],'mind-blmk','logo'),
 ('jobcentre-plus','community','Jobcentre Plus',['DWP'],'jobcentre-plus','logo-tile'),
 ('citizens-advice','charities','Citizens Advice Luton',['CAB','Citizens Advice'],'citizens-advice','logo'),
 ('age-concern-luton','charities','Age Concern Luton',[],'age-concern-luton','logo'),
 ('age-uk-beds','charities','Age UK Bedfordshire',['Age UK'],'age-uk-beds','logo'),
 ('kings-trust','charities',"The King's Trust",["Prince's Trust"],'kings-trust','logo'),
 ('youth-partnership-service','community','Luton Youth Partnership Service',['YPS'],'youth-partnership-service','logo'),
 ('sea-cadets','community','Sea Cadets (Luton Unit 226, TS Keyes)',['TS Keyes'],'sea-cadets','logo'),
 ('nxt-gen-pathways','community','NXT GEN Pathways',[],'nxt-gen-pathways','logo'),
 ('ngyt','community','Next Generation Youth Theatre',['NGYT'],'ngyt','logo-white'),
 ('luton-youth-council','community','Luton Youth Council',['LYC'],'luton-youth-council','logo')]:
    M[s]=(c,n,al,[('new/'+f+'.png',v)])
M['lantern']=('charities',"Lantern · Muslim Women's Voices",['Lantern'],[('new/lantern.png','logo'),('let/lantern.png','icon')])
M['girlguiding']=('community','Girlguiding (Bedfordshire · Luton South)',['Girlguiding Luton'],[('new/girlguiding-beds.png','logo-white'),('new/girlguiding-luton-south.png','luton-south-tile')])
# ---------- added 15 Nov, batch 4 ----------
M['al-madani']=('mosques','Masjid al-Madani',['Al Madani','Masjid al Madani'],[('new/al-madani.png','logo')])
M['penny-appeal']=('charities','Penny Appeal',[],[('new/penny-appeal.png','logo-tile')])
M['al-khair']=('charities','Al-Khair Foundation',['Al Khair'],[('new/al-khair.png','logo-tile')])
M['islamic-help']=('charities','Islamic Help',[],[('new/islamic-help.png','logo'),('new/islamic-help-tile.png','logo-stacked-tile')])
M['salam-charity']=('charities','Salam Charity',[],[('new/salam-charity.png','logo')])
M['muslim-aid']=('charities','Muslim Aid',[],[('new/muslim-aid.png','logo')])
M['luton-council-of-faiths']=('community','Luton Council of Faiths',['LCF'],[('new/luton-council-of-faiths.png','logo-tile')])
M['scouts-luton']=('community','Falkes (Luton) Scout District',['Scouts','Luton Scouts'],[('new/scouts-luton.png','logo')])
# ---------- added 15 Nov, batch 5 (charities) ----------
for _s,_n,_al,_f in [('one-nation','One Nation',[],[('one-nation','logo')]),('aghosh','Aghosh UK',['Aghosh'],[('aghosh','logo')]),
 ('muslim-charity','Muslim Charity',[],[('muslim-charity','logo')]),('nzf','National Zakat Foundation',['NZF'],[('nzf','logo')]),
 ('read-foundation','READ Foundation',['READ'],[('read-foundation','logo')]),('lady-fatemah','The Lady Fatemah Trust',['Lady Fatemah'],[('lady-fatemah','logo')]),
 ('african-relief','African Relief Fund',[],[('african-relief','logo')]),('ethar-relief','Ethar Relief',[],[('ethar-relief','logo-tile')]),
 ('kassars','Kassar\'s Foundation',[],[('kassars','logo')]),('grt','Global Relief Trust',['GRT'],[('grt','logo')]),
 ('matw','MATW Project (Muslims Around The World)',['MATW'],[('matw','logo'),('matw-tile','logo-tile')]),
 ('action-for-humanity','Action For Humanity',[],[('action-for-humanity','logo')]),('orphans-in-need','Orphans in Need',['OIN'],[('orphans-in-need','logo-tile')]),
 ('emaan-relief','Emaan Relief',[],[('emaan-relief','logo')]),('amanah','Amanah Project',[],[('amanah','logo')]),
 ('global-helping-hands','Global Helping Hands',['GHH'],[('global-helping-hands','logo-tile')]),('forgotten-women','Forgotten Women',[],[('forgotten-women','logo')]),
 ('islamic-aid','Islamic Aid',[],[('islamic-aid','logo')]),('mgr','Muslim Global Relief',['MGR'],[('mgr','logo')])]:
    M[_s]=('charities',_n,_al,[('new/'+f+'.png',v) for f,v in _f])
M['luton-council-of-faiths'][3].append(('new/lcf-white.png','logo-white'))
M['near-neighbours']=('community','Near Neighbours',[],[('new/near-neighbours.png','logo')])
M['grassroots']=('charities','Grassroots',[],[('new/grassroots.png','logo-tile')])
M['norton-road']=('schools','Norton Road Primary School',[],[('new/norton-road-colour.png','logo'),('new/norton-road-white.png','logo-white'),('new/norton-road-crest.svg','crest')])
M['tutorbook']=('businesses','TutorBook',[],[('new/tutorbook.png','logo')])
M['oakwood']=('schools','Oakwood Primary School',[],[('new/oakwood.png','logo')])
M['al-hikmah']=('schools','Al-Hikmah (Bury Park Educational Institute)',['Al Hikmah','Bury Park Educational Institute'],[('new/al-hikmah.png','logo')])
M['culture-trust']=('community','The Culture Trust Luton',['Culture Trust'],[('new/culture-trust.png','logo')])
# ---------- retyped / cleaned versions (fixes.py) ----------
M['lcm']=('mosques','Luton Council of Mosques',['LCM'],[('fixed/lcm.png','logo')])
M['lscm']=('mosques','Luton Sunni Council of Mosques',['LSCM'],[('fixed/lscm-logo.png','logo'),('fixed/lscm-lockup.png','lockup')])
M['al-hikmah'][3][:]=[('fixed/al-hikmah.png','logo')]
M['tops-pizza'][3][:]=[('fixed/tops-pizza.png','logo')]
M['kashmir-catering'][3][:]=[('fixed/kashmir-catering.png','logo')]
M['beds-pcc'][3][:]=[('fixed/beds-pcc.png','logo')]
M['girlguiding']=('community','Girlguiding (Bedfordshire · Luton South)',['Girlguiding Luton'],[('new/girlguiding-beds.png','logo-white'),('fixed/girlguiding-luton-south.png','luton-south'),('fixed/girlguiding-luton-south-tile.png','luton-south-tile')])
# ---------- hand-made versions (15 Nov review) ----------
M['denbigh'][3][:]=[('hand/denbigh-crest.svg','icon'),('hand/denbigh-crest-white.svg','icon-white'),('hand/denbigh-crest-black.svg','icon-black')]
M['global-helping-hands']=('charities','Global Helping Hands',['GHH'],[('hand/ghh-logo.png','logo'),('hand/ghh-logo-white.png','logo-white'),('hand/ghh-logo-black.png','logo-black'),('hand/ghh-logo-tile.png','logo-tile-full')])
M['matw']=('charities','MATW Project (Muslims Around The World)',['MATW'],[('hand/matw-logo.svg','logo'),('hand/matw-logo-white.svg','logo-white'),('hand/matw-logo-black.svg','logo-black'),('hand/matw-logo-tile.svg','logo-tile-full')])
M['aegis'][3][:]=[('hand/aegis-logo.svg','logo'),('hand/aegis-logo-white.svg','logo-white'),('hand/aegis-logo-black.svg','logo-black'),('new/aegis-training.png','training')]
M['amanah']=('charities','Amanah Project',[],[('hand/amanah-logo.png','logo'),('hand/amanah-logo-white.png','logo-white'),('hand/amanah-logo-black.png','logo-black'),('hand/amanah-mark.svg','icon')])
M['luton-mela']=('campaigns','Luton Mela',[],[('hand/mela.png','logo')])
M['british-red-cross']=('charities','British Red Cross',['Red Cross'],[('hand/british-red-cross.svg','logo'),('hand/british-red-cross-white.svg','logo-white'),('hand/british-red-cross-black.svg','logo-black')])
# ---------- 15 Nov: NHS, DRC, Samaritans, St John, Beds Fire ----------
M['eechc']=('community','East of England Community Health and Care NHS Trust',['EEC','EECHC','NHS','Cambridgeshire Community Services','CCS'],[('hand/eechc.png','logo'),('hand/eechc-white.png','logo-white'),('hand/eechc-black.png','logo-black'),('hand/nhs.svg','nhs'),('hand/nhs-white.svg','nhs-white'),('hand/nhs-black.svg','nhs-black')])
M['elft']=('community','East London NHS Foundation Trust',['ELFT','NHS'],[('hand/elft.png','logo'),('hand/elft-white.png','logo-white'),('hand/elft-black.png','logo-black'),('hand/nhs.svg','nhs'),('hand/nhs-white.svg','nhs-white'),('hand/nhs-black.svg','nhs-black')])
M['beds-hospitals'][3].extend([('hand/nhs.svg','nhs'),('hand/nhs-white.svg','nhs-white'),('hand/nhs-black.svg','nhs-black')])
M['disability-resource-centre']=('charities','The Disability Resource Centre',['DRC','DRC Beds','Disability Resource Centre'],[('hand/drc.png','logo'),('hand/drc-white.png','logo-white'),('hand/drc-black.png','logo-black'),('hand/drc-icon.svg','icon'),('hand/drc-icon-white.svg','icon-white'),('hand/drc-icon-black.svg','icon-black')])
M['samaritans-luton']=('charities','Luton, South Beds & Harpenden Samaritans',['Samaritans','Luton Samaritans','Samaritans of Luton, South Beds and Harpenden'],[('hand/samaritans.svg','logo'),('hand/samaritans-white.svg','logo-white'),('hand/samaritans-black.svg','logo-black')])
M['st-john-ambulance']=('charities','St John Ambulance',['St John','SJA'],[('hand/st-john.svg','logo'),('hand/st-john-white.svg','logo-white'),('hand/st-john-tile.svg','logo-tile-full')])
M['beds-fire']=('community','Bedfordshire Fire & Rescue Service',['Beds Fire','BFRS','Bedfordshire Fire and Rescue'],[('new/beds-fire-crest.jpg','crest')])
M['ukcca']=('community','UK Centre for Carnival Arts',['UKCCA','Luton Carnival','Carnival Arts Centre'],[('new/ukcca.webp','logo')])
M['stepping-stones']=('charities','Stepping Stones',[],[('hand/stepping-stones.png','logo'),('hand/stepping-stones-white.png','logo-white'),('hand/stepping-stones-black.png','logo-black'),('hand/stepping-stones-foot.png','icon'),('hand/stepping-stones-foot-white.png','icon-white'),('hand/stepping-stones-foot-black.png','icon-black')])
M['fobe']=('charities','Friends of Bright Eyes',['FOBE','fobe','Bright Eyes'],[('new/fobe.webp','logo')])
M['lfpgs']=('community','Luton Friends of Parks and Green Spaces',['LFPGS','Friends of Parks'],[('hand/lfpgs.png','logo'),('hand/lfpgs-white.png','logo-white'),('hand/lfpgs-black.png','logo-black'),('hand/lfpgs-full.png','lockup'),('hand/lfpgs-full-white.png','lockup-white'),('hand/lfpgs-full-black.png','lockup-black'),('hand/lfpgs-name.png','name'),('hand/lfpgs-name-white.png','name-white'),('hand/lfpgs-name-black.png','name-black'),('hand/lfpgs-tree.svg','icon'),('hand/lfpgs-tree-white.svg','icon-white'),('hand/lfpgs-tree-black.svg','icon-black')])
M['guide-dogs']=('charities','Guide Dogs',['Guide Dogs for the Blind','Guide Dogs UK'],[('hand/guide-dogs.png','logo'),('hand/guide-dogs-white.png','logo-white'),('hand/guide-dogs-black.png','logo-black'),('hand/guide-dogs-paw.svg','icon'),('hand/guide-dogs-paw-white.svg','icon-white'),('hand/guide-dogs-paw-black.svg','icon-black')])
M['goodgym']=('charities','GoodGym Luton',['GoodGym','Good Gym'],[('hand/goodgym.svg','logo'),('hand/goodgym-white.svg','logo-white'),('hand/goodgym-black.svg','logo-black'),('hand/goodgym-luton.png','luton'),('hand/goodgym-luton-white.png','luton-white'),('hand/goodgym-luton-black.png','luton-black'),('hand/goodgym-luton-tile.png','luton-tile-full')])
M['cvs']=('charities','Community Voluntary Service',['CVS','CVS Luton','Community Voluntary Service Luton'],[('hand/cvs.png','logo'),('hand/cvs-white.png','logo-white'),('hand/cvs-black.png','logo-black'),('new/cvs-icon.png','icon')])
M['luton-literature']=('community','Luton Literature',['Luton Literature Festival'],[('hand/luton-literature.png','logo'),('hand/luton-literature-white.png','logo-white'),('hand/luton-literature-black.png','logo-black')])
M['flying-start']=('community','Flying Start',[],[('hand/flying-start.png','logo'),('hand/flying-start-white.png','logo-white'),('hand/flying-start-black.png','logo-black')])
M['scouts-st-josephs']=('community',"St Joseph's RC Scouts, Icknield (Luton)",['Scouts',"St Joseph's Scouts",'Icknield Scouts'],[('hand/scouts-st-josephs.png','logo'),('hand/scouts-st-josephs-white.png','logo-white'),('hand/scouts-st-josephs-black.png','logo-black'),('hand/scouts-fleur.svg','icon'),('hand/scouts-fleur-white.svg','icon-white'),('hand/scouts-fleur-black.svg','icon-black')])
M['signposts']=('charities','SignPosts Luton',['Signposts'],[('new/signposts-2.webp','logo')])
M['aldi']=('businesses','Aldi',[],[('hand/aldi.png','logo'),('hand/aldi-white.png','logo-white'),('hand/aldi-black.png','logo-black')])
M['lidl']=('businesses','Lidl',[],[('hand/lidl.png','logo'),('hand/lidl-white.png','logo-white'),('hand/lidl-black.png','logo-black')])
M['asda']=('businesses','Asda',[],[('new/asda.png','logo')])
M['tesco']=('businesses','Tesco',[],[('new/tesco.jpg','logo')])
M['abcd-luton']=('community','ABCD Luton',['ABCD','Asset Based Community Development Luton'],[('hand/abcd-luton-disc.png','logo'),('hand/abcd-luton.png','logo-clear'),('hand/abcd-luton-white.png','logo-white'),('hand/abcd-luton-black.png','logo-black')])
M['foodcycle']=('charities','FoodCycle',['FoodCycle Luton','Food Cycle'],[('hand/foodcycle.svg','logo'),('hand/foodcycle-white.svg','logo-white'),('hand/foodcycle-black.svg','logo-black'),('hand/foodcycle-tile.svg','logo-tile-full')])
M['wildlife-trust']=('charities','Wildlife Trust BCN',['The Wildlife Trust for Beds, Cambs & Northants','Wildlife Trust','BCN Wildlife Trust'],[('new/wildlife-trust-lockup.png','logo'),('new/wildlife-trust-roundel.jpg','roundel')])
M['mencap']=('charities','Mencap',['Royal Mencap Society','Luton Mencap'],[('hand/mencap-tile.png','logo-tile-full'),('hand/mencap.png','logo'),('hand/mencap-white.png','logo-white'),('hand/mencap-black.png','logo-black')])
M['edible-high-town']=('community','Edible High Town',['Edible Hightown','High Town community garden'],[('new/edible-high-town.png','logo')])
M['your-wellbeing-beds']=('community','Your Wellbeing Bedfordshire',['Your Wellbeing','YWB'],[('hand/your-wellbeing.png','logo'),('hand/your-wellbeing-white.png','logo-white'),('hand/your-wellbeing-black.png','logo-black'),('hand/ywb-icon.svg','icon'),('hand/ywb-icon-white.svg','icon-white'),('hand/ywb-icon-black.svg','icon-black')])
M['luton-council'][3].append(('hand/luton-council-green.svg','logo-green'))
M['lcc']=('community','Luton Creative Community CIC',['LCC','Luton Creative Community','Luton Library Theatre'],[('hand/lcc-logo.svg','logo'),('hand/lcc-logo-white.svg','logo-white'),('hand/lcc-logo-black.svg','logo-black'),('hand/lcc-logo-on-dark.svg','logo-on-dark')])
M['care-homes']=('community','Care homes (general)',['Care home','Nursing home','Residential care'],[('hand/care-homes.svg','logo'),('hand/care-homes-white.svg','logo-white'),('hand/care-homes-icon.svg','icon')])
M['st-marys-youth']=('community','St Marys Youth',["St Mary's Youth","St Mary's Church youth","Impact Youth Group"],[('hand/st-marys-youth-logo.svg','logo'),('hand/st-marys-youth-logo-white.svg','logo-white'),('hand/st-marys-youth-logo-black.svg','logo-black'),('hand/st-marys-youth-logo-on-dark.svg','logo-on-dark')])
M['the-feast']=('charities','The Feast',['Feast','The Feast youth charity'],[('hand/the-feast-logo.svg','logo'),('hand/the-feast-logo-white.svg','logo-white'),('hand/the-feast-logo-black.svg','logo-black'),('hand/the-feast-logo-on-dark.svg','logo-on-dark'),('hand/the-feast-icon.svg','icon')])
# ---------- name lockups (icon + full name), made by make_lockups.py ----------
for _s in json.load(open('lockups.json')):
    if _s in M: M[_s][3].extend([('lockups/'+_s+'-h.png','lockup'),('lockups/'+_s+'-v.png','lockup-stacked')])
# ---------- NGS activities & sports clubs (15 Nov 2026) ----------
M['luton-school-of-judo']=('community','Luton School of Judo',['Luton Judo'],[('new/ngs-luton-judo.png','logo')])
M['luton-grappling-club']=('community','Luton Grappling Club',['Luton Grappling Academy','Luton BJJ'],[('new/ngs-luton-grappling.png','logo')])
M['ultimate-athlete']=('community','Ultimate Athlete MMA',['Ultimate Athlete','UA MMA'],[('new/ngs-ultimate-athlete.png','logo')])
M['legends-mma']=('community','Legends MMA & Fitness Centre',['Legends MMA','Legends Gym Luton'],[('new/ngs-legends-mma.png','logo')])
M['storm-gym']=('community','Storm Gym',['Storm Gym Luton','Storm Gym Fitness & Martial Arts'],[('new/ngs-storm-gym.png','logo'),('new/ngs-storm-gym-icon.jpg','icon')])
M['stockwood-park-rfc']=('community','Stockwood Park RFC',['SPRFC','Stockwood Park Rugby Club'],[('new/ngs-stockwood-rfc.png','logo')])
M['luton-rfc']=('community','Luton RFC',['Luton Rugby','Luton Rugby Club'],[('new/ngs-luton-rugby.png','logo')])
M['luton-town-hc']=('community','Luton Town Hockey Club',['Luton Town HC','LTHC'],[('new/ngs-luton-town-hc.png','logo')])
M['luton-wicketz']=('community',"Wicketz (Lord's Taverners)",['Luton Wicketz','Wicketz cricket'],[('new/ngs-wicketz.png','logo')])
M['sunnah-archery-club']=('community','Sunnah Archery Club',['Sunnah Archery'],[('new/ngs-sunnah-archery.png','logo')])
M['golden-arrow-archery']=('community','Golden Arrow Archery',['Golden Arrow Archery CIC','Golden Arrow'],[('new/ngs-golden-arrow.png','logo')])
M['laser-swat']=('venues','Laser SWAT',['Laser SWAT Luton'],[('new/ngs-laser-swat.png','logo')])
M['delta-force-paintball']=('venues','Delta Force Paintball',['Delta Force'],[('new/ngs-delta-force.png','logo')])
M['voyager-flight-sim']=('venues','Voyager Flight Simulation',['Voyager','Voyager Flight Sim'],[('new/ngs-voyager.png','logo')])
M['im-puzzled']=('venues',"I'm Puzzled",['Im Puzzled','I am Puzzled'],[('new/ngs-im-puzzled.png','logo')])
M['luton-karate-academy']=('community','Luton Karate Academy',['LKA','Luton Karate'],[('hand/luton-karate-academy-logo.svg','logo')])
M['higashi-karate-luton']=('community','Luton Higashi Karate Kai',['Higashi Karate','Luton Higashi','Higashi Karate Luton'],[('hand/higashi-karate-badge.svg','logo'),('hand/higashi-karate-logo.svg','icon')])
M['hockwell-ring-abc']=('community','Hockwell Ring Amateur Boxing Club',['HRABC','Hockwell Ring ABC','Hockwell Ring Boxing'],[('new/ngs-hockwell-abc.png','logo')])
M['luton-gymnastics-club']=('community','Luton Gymnastics Club',['LGC','Luton Gym Club'],[('hand/luton-gymnastics-club-logo.svg','logo')])
M['gymfinity-kids']=('community','Gymfinity Kids Clubs',['Gymfinity','Gymfinity Kids'],[('new/ngs-gymfinity.png','logo'),('hand/gymfinity-kids-tile.svg','logo-tile-full')])
M['sunshine-riding-school']=('community','Sunshine Riding School',['Sunshine Riding','Sunshine Riding School Luton'],[('hand/sunshine-riding-school-logo.svg','logo'),('hand/sunshine-riding-school-logo-white.svg','logo-white'),('hand/sunshine-riding-school-logo-black.svg','logo-black'),('hand/sunshine-riding-school-logo-on-dark.svg','logo-on-dark'),('hand/sunshine-riding-school-icon.svg','icon')])
M['ngyt'][3].append(('hand/ngyt-logo-colour.svg','logo'))
M['baylands-equestrian-centre']=('community','Baylands Equestrian Centre',['Baylands','Baylands Riding'],[('hand/baylands-logo.svg','logo'),('hand/baylands-logo-on-dark.svg','logo-on-dark'),('hand/baylands-icon.svg','icon'),('hand/baylands-logo-white.svg','logo-white'),('hand/baylands-logo-black.svg','logo-black'),('hand/baylands-icon-white.svg','icon-white'),('hand/baylands-icon-black.svg','icon-black')])
M['anne-gale-school-of-dance']=('community','Anne Gale School of Dance',['Anne Gale','Anne Gale Dance'],[('hand/anne-gale-logo.svg','logo'),('hand/anne-gale-logo-on-dark.svg','logo-on-dark'),('hand/anne-gale-logo-white.svg','logo-white'),('hand/anne-gale-logo-black.svg','logo-black'),('hand/anne-gale-icon.svg','icon')])
M['pqa']=('community','Pauline Quirke Academy (PQA Luton)',['PQA','PQA Luton','Pauline Quirke Academy of Performing Arts'],[('hand/pqa-logo.svg','logo'),('hand/pqa-logo-on-dark.svg','logo-on-dark'),('hand/pqa-tile.svg','logo-tile-full')])
M['tgo']=('businesses','The Great Outdoor Gym Company',['TGO','tgo','Great Outdoor Gym'],[('hand/tgo-logo.svg','logo'),('hand/tgo-icon.svg','icon')])
M['air-cadets']=('community','RAF Air Cadets',['Air Cadets','RAF Air Cadets','10F Luton Airport Squadron','Air Training Corps'],[('hand/air-cadets-logo.svg','logo'),('hand/air-cadets-icon.svg','icon')])
M['army-cadets']=('community','Army Cadets (Beds & Herts ACF)',['Army Cadets','Army Cadet Force','Beds and Herts Army Cadets'],[('hand/army-cadets-logo.svg','logo'),('hand/army-cadets-icon.svg','icon')])
M['go-ape']=('businesses','Go Ape',['Go Ape Woburn','GoApe'],[('hand/go-ape-logo.svg','logo')])
M['gravity-active']=('businesses','Gravity Active Entertainment',['Gravity','Gravity Stevenage','Gravity trampoline park'],[('hand/gravity-logo.svg','logo')])
M['dont-get-locked-in']=('businesses',"Don't Get Locked In",['DGLI',"Don't Get Locked In Bedford"],[('hand/dont-get-locked-in-logo.svg','logo')])
M['mead-open-farm']=('businesses','Mead Open Farm',['Mead Farm'],[('hand/mead-open-farm-logo.svg','logo'),('hand/mead-open-farm-icon.svg','icon')])
M['ninja-warrior-uk']=('businesses','Ninja Warrior UK Adventure Park',['Ninja Warrior UK','Ninja Warrior Milton Keynes'],[('hand/ninja-warrior-uk-logo.svg','logo')])
M['blackout-escape-rooms']=('businesses','Blackout Escape Rooms',['Blackout Escape Room','Blackout Bletchley'],[('hand/blackout-escape-rooms-logo.svg','logo'),('hand/blackout-escape-rooms-tile.svg','logo-tile-full')])
M['hollywood-bowl']=('businesses','Hollywood Bowl',['Hollywood Bowl Stevenage'],[('hand/hollywood-bowl-logo.svg','logo'),('hand/hollywood-bowl-icon.svg','icon')])
M['fairlands-valley']=('venues','Fairlands Valley Outdoor Activities',['Fairlands Valley Park','Fairlands Valley'],[('hand/fairlands-valley-logo.svg','logo')])
M['snow-centre']=('venues','The Snow Centre',['Snow Centre Hemel','The Snow Centre Hemel Hempstead'],[('hand/snow-centre-logo.svg','logo'),('hand/snow-centre-icon.svg','icon')])
M['knebworth']=('venues','Knebworth House',['Knebworth','Knebworth Park'],[('hand/knebworth-logo.svg','logo'),('hand/knebworth-icon.svg','icon')])
M['mystics']=('community','Mystics Trampoline & Gymnastics Club',['Mystics','Mystics St Albans'],[('hand/mystics-logo.svg','logo')])
M['bletchley-park']=('venues','Bletchley Park',['Bletchley Park codebreakers'],[('hand/bletchley-park-logo.svg','logo'),('hand/bletchley-park-tile.svg','logo-tile-full')])
M['st-albans-museums']=('venues','St Albans Museums',['Verulamium Museum','St Albans Museum + Gallery'],[('hand/st-albans-museums-logo.svg','logo')])
M['leighton-buzzard-railway']=('venues','Leighton Buzzard Narrow Gauge Railway',['Leighton Buzzard Railway','LBNGR'],[('hand/leighton-buzzard-railway-logo.svg','logo')])
M['london-gliding-club']=('community','London Gliding Club',['LGC','London Gliding Club Dunstable'],[('hand/london-gliding-club-logo.svg','logo')])
M['spa-gymnastics']=('community','SPA Gymnastics Academy',['SPA Gymnastics','Spa Gymnastics Academy'],[('hand/spa-gymnastics-logo.svg','logo')])
M['willen-lake']=('venues','Willen Lake',['Willen Lake Milton Keynes','The Parks Trust Willen Lake'],[('hand/willen-lake-logo.svg','logo')])
M['tinas-school-of-dance']=('community',"Tina's School of Dance",['TSD',"Tina's Dance"],[('hand/tinas-school-of-dance-logo.svg','logo'),('hand/tinas-school-of-dance-tile.svg','logo-tile-full')])
M['the-xc']=('venues','The XC',['XC Hemel','The XC Hemel Hempstead'],[('hand/the-xc-logo.svg','logo')])
M['teamsport']=('venues','TeamSport Dunstable',['TeamSport'],[('hand/teamsport-logo.svg','logo'),('hand/teamsport-icon.svg','icon')])
M['gymfinity-kids']=('community','Gymfinity Kids Clubs',['Gymfinity','Gymfinity Kids'],[('hand/gymfinity-kids-logo.svg','logo'),('hand/gymfinity-kids-tile.svg','logo-tile-full')])
M['barnfield-college']=('schools','Barnfield College',[],[('hand/barnfield-logo.svg','logo'),('hand/barnfield-logo-white.svg','logo-white'),('hand/barnfield-icon.svg','icon')])
M['barnfield-college'][3].extend([('lockups/barnfield-college-h.png','lockup'),('lockups/barnfield-college-v.png','lockup-stacked')])

# Find help logos from the owner (16 Nov 2026): background removed, white swapped for brand colour where needed; Holy Cross remade from scratch
M['denbigh-primary']=('schools','Denbigh Primary School',['Denbigh Primary'],[('hand/denbigh-primary-logo.png','logo')])
M['ferrars-academy']=('schools','The Ferrars Academy',['Ferrars', 'Ferrars Academy'],[('hand/ferrars-academy-logo.png','logo')])
M['luton-adult-learning']=('schools','Luton Adult Learning',['Luton Adult & Community Learning', 'LACL', 'Luton ACL'],[('hand/luton-adult-learning-logo.png','logo')])
M['thrive-hub']=('charities','Thrive Hub',['Thrive', 'Thrive Hub Luton'],[('hand/thrive-hub-logo.png','logo')])
M['oasis-centre-luton']=('charities',"Oasis Women's Centre",['Oasis Centre', 'Oasis Centre Luton', 'Oasis drop-in'],[('hand/oasis-centre-luton-logo.png','logo')])
M['care4calais']=('charities','Care4Calais',['Care 4 Calais', 'Care4Calais Bedfordshire'],[('hand/care4calais-logo.png','logo')])
M['luton-rights']=('charities','Luton Rights',[],[('hand/luton-rights-logo.png','logo')])
M['nhs-healthy-start']=('community','NHS Healthy Start',['Healthy Start'],[('hand/nhs-healthy-start-logo.png','logo')])
M['luton-clothing-bank']=('charities','Luton Clothing Bank',['LCB'],[('hand/luton-clothing-bank-logo.png','logo')])
M['we-are-marsh-farm']=('community','We Are Marsh Farm',['Marsh Farm', 'WAMF'],[('hand/we-are-marsh-farm-logo.png','logo')])
M['marsh-farm-futures']=('community','Marsh Farm Futures',['MFF'],[('hand/marsh-farm-futures-logo.png','logo')])
M['hope-church-luton']=('community','Hope Church Luton',['Hope Church'],[('hand/hope-church-luton-logo.png','logo')])
M['luton-christian-fellowship']=('community','Luton Christian Fellowship',['LCF Church'],[('hand/luton-christian-fellowship-logo.png','logo')])
M['ameina-centre']=('charities','Ameina Centre',['Ameina'],[('hand/ameina-centre-logo.png','logo')])
M['ramridge-baptist']=('community','Ramridge Baptist Church',['Ramridge', 'Tin Town'],[('hand/ramridge-baptist-logo.png','logo')])
M['holy-cross-luton']=('community','The Parish Church of The Holy Cross, Marsh Farm',['Holy Cross Church', 'Holy Cross Marsh Farm'],[('hand/holy-cross-luton-logo.svg','logo')])
M['go-dharmic']=('charities','Go Dharmic',['GoDharmic'],[('hand/go-dharmic-logo.png','logo')])
M['cogic-calvary']=('community','Calvary Church of God in Christ (COGIC UK)',['COGIC UK', 'Calvary Church', 'BACCA'],[('hand/cogic-calvary-logo.png','logo')])
M['uckg-helpcentre']=('charities','UCKG HelpCentre',['UCKG', 'UCKG Luton'],[('hand/uckg-helpcentre-logo.png','logo')])
M['luton-sikh-soup-kitchen']=('charities','Luton Sikh Soup Kitchen',['Sikh Soup Kitchen'],[('hand/luton-sikh-soup-kitchen-logo.png','logo')])
M['someries-infant']=('schools','Someries Infant School',['Someries','Someries Infants'],[('hand/someries-infant-logo.png','logo')])
M['st-christophers-luton']=('community',"St Andrew & St Christopher's Church, Luton",["St Christopher's",'St A & C',"St Christopher's Community Lunch"],[('hand/st-christophers-luton-logo.png','logo')])
M['love-for-the-family']=('charities','Love for the Family',['Love Baby Essential','Love for the Family Luton'],[('hand/love-for-the-family-logo.svg','logo')])
M['brass']=('charities','BRASS (Bedfordshire Refugee and Asylum Seeker Support)',['BRASS','Bedfordshire Refugee and Asylum Seeker Support','BRASS Bedford'],[('hand/brass-logo.svg','logo')])
M['harpur-trust']=('charities','Harpur Trust',['The Harpur Trust'],[('hand/harpur-trust-logo.svg','logo')])

M['empowering'][3].extend([('hand/empowering-two-tone-on-dark.svg','two-tone-on-dark'),('hand/empowering-icon.svg','icon'),('hand/empowering-icon-white.svg','icon-white'),('hand/empowering-icon-pink.svg','icon-brand-colour'),('hand/empowering-icon-square.svg','icon-square')])  # HD vector redraws from the Empowering Education site remake
M['empowering'][3].extend([('hand/empowering-logo-on-pink.svg','logo-on-pink'),('hand/empowering-icon-on-pink.svg','icon-on-pink')])  # owner rule: on pink backgrounds the icon is a white circle with the pink graphic
# ---------- owner's hand-made one-colour versions (24 Nov) ----------
M['chantry'][3].extend([('hand/chantry-icon-white.png','icon-white'),('hand/chantry-icon-black.png','icon-black')])
M['downside'][3].extend([('hand/downside-lockup-stacked-white.png','lockup-stacked-white'),('hand/downside-lockup-stacked-black.png','lockup-stacked-black')])
M['someries-infant'][3].extend([('hand/someries-infant-logo-white.png','logo-white'),('hand/someries-infant-logo-black.png','logo-black')])
M['luton-council-of-faiths'][3][:]=[x for x in M['luton-council-of-faiths'][3] if x[1]!='logo-white']+[('hand/luton-council-of-faiths-logo-white.png','logo-white'),('hand/luton-council-of-faiths-logo-black.png','logo-black')]
M['luton-council-of-faiths'][3][:]=[x for x in M['luton-council-of-faiths'][3] if x[1]!='logo']+[('hand/luton-council-of-faiths-logo.png','logo')]  # colour = owner's white version in the tile's green (old one had filled letters, no dove)

# ---------- 24 Nov fixes approved by owner (redrawn/vector) ----------
M['al-falah'][3][:]=[x for x in M['al-falah'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/al-falah-logo.svg','logo'), ('hand/al-falah-logo-white.svg','logo-white'), ('hand/al-falah-logo-black.svg','logo-black')]
M['al-bilal'][3][:]=[x for x in M['al-bilal'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/al-bilal-logo.svg','logo'), ('hand/al-bilal-logo-white.svg','logo-white'), ('hand/al-bilal-logo-black.svg','logo-black')]
M['lcm'][3][:]=[x for x in M['lcm'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/lcm-logo.svg','logo'), ('hand/lcm-logo-white.svg','logo-white'), ('hand/lcm-logo-black.svg','logo-black')]
M['luton-islamic-centre'][3][:]=[x for x in M['luton-islamic-centre'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/luton-islamic-centre-logo.svg','logo'), ('hand/luton-islamic-centre-logo-white.svg','logo-white'), ('hand/luton-islamic-centre-logo-black.svg','logo-black')]
M['madinah'][3][:]=[x for x in M['madinah'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/madinah-logo.svg','logo'), ('hand/madinah-logo-white.svg','logo-white'), ('hand/madinah-logo-black.svg','logo-black')]
M['al-khair'][3][:]=[x for x in M['al-khair'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/al-khair-logo.svg','logo'), ('hand/al-khair-logo-white.svg','logo-white'), ('hand/al-khair-logo-black.svg','logo-black')]
M['ctp'][3][:]=[x for x in M['ctp'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/ctp-logo.svg','logo'), ('hand/ctp-logo-white.svg','logo-white'), ('hand/ctp-logo-black.svg','logo-black')]
M['ethar-relief'][3][:]=[x for x in M['ethar-relief'][3] if x[1] not in ['logo', 'logo-white', 'logo-black', 'logo-tile']]+[('hand/ethar-relief-logo.svg','logo'), ('hand/ethar-relief-logo-white.svg','logo-white'), ('hand/ethar-relief-logo-black.svg','logo-black'), ('hand/ethar-relief-logo-tile.svg','logo-tile')]
M['grassroots'][3][:]=[x for x in M['grassroots'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/grassroots-logo.svg','logo'), ('hand/grassroots-logo-white.svg','logo-white'), ('hand/grassroots-logo-black.svg','logo-black')]
M['islamic-help'][3][:]=[x for x in M['islamic-help'][3] if x[1] not in ['logo', 'logo-white', 'logo-black', 'icon']]+[('hand/islamic-help-logo.svg','logo'), ('hand/islamic-help-logo-white.svg','logo-white'), ('hand/islamic-help-logo-black.svg','logo-black'), ('hand/islamic-help-icon.svg','icon')]
M['lantern'][3][:]=[x for x in M['lantern'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/lantern-logo.svg','logo'), ('hand/lantern-logo-white.svg','logo-white'), ('hand/lantern-logo-black.svg','logo-black')]
M['luton-foodbank'][3][:]=[x for x in M['luton-foodbank'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/luton-foodbank-logo.svg','logo'), ('hand/luton-foodbank-logo-white.svg','logo-white'), ('hand/luton-foodbank-logo-black.svg','logo-black')]
M['one-ummah'][3][:]=[x for x in M['one-ummah'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/one-ummah-logo.svg','logo'), ('hand/one-ummah-logo-white.svg','logo-white'), ('hand/one-ummah-logo-black.svg','logo-black')]
M['orphans-in-need'][3][:]=[x for x in M['orphans-in-need'][3] if x[1] not in ['logo', 'logo-white', 'logo-black', 'logo-tile']]+[('hand/orphans-in-need-logo.svg','logo'), ('hand/orphans-in-need-logo-white.svg','logo-white'), ('hand/orphans-in-need-logo-black.svg','logo-black'), ('hand/orphans-in-need-logo-tile.svg','logo-tile')]
M['luton-rights'][3][:]=[x for x in M['luton-rights'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/luton-rights-logo.svg','logo'), ('hand/luton-rights-logo-white.svg','logo-white'), ('hand/luton-rights-logo-black.svg','logo-black')]
M['suez'][3][:]=[x for x in M['suez'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/suez-logo.svg','logo'), ('hand/suez-logo-white.svg','logo-white'), ('hand/suez-logo-black.svg','logo-black')]
M['tops-pizza'][3][:]=[x for x in M['tops-pizza'][3] if x[1] not in ['logo', 'logo-white', 'logo-black']]+[('hand/tops-pizza-logo.svg','logo'), ('hand/tops-pizza-logo-white.svg','logo-white'), ('hand/tops-pizza-logo-black.svg','logo-black')]

M['the-education-centre']=('schools','The Education Centre by EAE',['EAE','EAE Centre','The Education Centre','Education Centre'],[('hand/the-education-centre-logo.svg','logo'),('hand/the-education-centre-icon.svg','icon')])  # Claude's clean redraw, 24 Nov 2026 (owner approved)

# ---------- Catholic churches, owner 25 Nov 2026 (hand-made vectors / cleaned HD) ----------
M['holy-family-st-john-luton']=('community','The Catholic Parish of The Holy Family and St John the Apostle, Luton',['Holy Family Catholic Church', 'Holy Family and St John', 'Holy Family & St John the Apostle', 'St John the Apostle', 'St John the Apostle (with Holy Family parish)', 'Holy Family Catholic Church Luton'],[('hand/holy-family-st-john-luton-logo.svg', 'logo'), ('hand/holy-family-st-john-luton-logo-on-dark.svg', 'logo-on-dark'), ('hand/holy-family-st-john-luton-logo-black.svg', 'logo-black'), ('hand/holy-family-st-john-luton-logo-white.svg', 'logo-white'), ('hand/holy-family-st-john-luton-icon.svg', 'icon'), ('hand/holy-family-st-john-luton-icon-white.svg', 'icon-white')])
M['our-lady-help-of-christians-luton']=('community','Our Lady Help of Christians, Luton',['Our Lady Help of Christians', 'OLHC', 'olhc.uk', 'Our Lady Help of Christians Luton', 'Sub Tuum Praesidium'],[('hand/our-lady-help-of-christians-luton-logo.png', 'logo')])
M['sacred-heart-stopsley']=('community','Sacred Heart of Jesus Parish, Stopsley, Luton',['Sacred Heart Catholic Church', 'Sacred Heart Catholic Church, Stopsley', 'Sacred Heart Stopsley', 'Sacred Heart of Jesus Parish'],[('hand/sacred-heart-stopsley-logo.svg', 'logo'), ('hand/sacred-heart-stopsley-logo-black.svg', 'logo-black'), ('hand/sacred-heart-stopsley-logo-white.svg', 'logo-white')])
M['st-martin-de-porres-luton']=('community','St Martin de Porres Catholic Church, Luton',['St Martin de Porres', 'St Martin de Porres Catholic Church'],[('hand/st-martin-de-porres-luton-logo.svg', 'logo'), ('hand/st-martin-de-porres-luton-logo-black.svg', 'logo-black'), ('hand/st-martin-de-porres-luton-logo-white.svg', 'logo-white'), ('hand/st-martin-de-porres-luton-icon.svg', 'icon')])
M['holy-ghost-luton']=('community','Holy Ghost Parish Luton',['Holy Ghost Catholic Church', 'Holy Ghost Parish', 'Holy Ghost Church Luton'],[('hand/holy-ghost-luton-logo.svg', 'logo'), ('hand/holy-ghost-luton-logo-on-dark.svg', 'logo-on-dark'), ('hand/holy-ghost-luton-logo-black.svg', 'logo-black'), ('hand/holy-ghost-luton-logo-white.svg', 'logo-white'), ('hand/holy-ghost-luton-icon.svg', 'icon')])
M['learning-with-jesus-badge']=('community','Catholic school badge: "Learning with Jesus in faith, hope and love" (school not confirmed yet)',[],[('hand/learning-with-jesus-badge-logo.svg', 'logo'), ('hand/learning-with-jesus-badge-logo-black.svg', 'logo-black'), ('hand/learning-with-jesus-badge-logo-white.svg', 'logo-white')])
M['st-pauls-luton']=('community',"St Paul's Luton",["St Paul's, Luton", "St Paul's Church Luton", "St Paul's"],[('hand/st-pauls-luton-logo.svg', 'logo'), ('hand/st-pauls-luton-logo-black.svg', 'logo-black'), ('hand/st-pauls-luton-logo-white.svg', 'logo-white'), ('hand/st-pauls-luton-icon.svg', 'icon')])
M['all-saints-luton']=('community','All Saints Church (Parish of All Saints with St Peter), Luton',['All Saints Church', 'All Saints Church (Bury Park)', 'All Saints (Parish of All Saints with St Peter)', 'Parish of All Saints with St Peter', "St Peter's (with All Saints)", "St Peter's Luton"],[('hand/all-saints-luton-logo.svg', 'logo'), ('hand/all-saints-luton-logo-black.svg', 'logo-black'), ('hand/all-saints-luton-logo-white.svg', 'logo-white')])
M['holy-trinity-biscot']=('community','The Parish Church of Holy Trinity, Biscot',['Holy Trinity, Biscot', 'Holy Trinity Biscot', 'Holy Trinity Luton'],[('hand/holy-trinity-biscot-logo.svg', 'logo'), ('hand/holy-trinity-biscot-logo-black.svg', 'logo-black'), ('hand/holy-trinity-biscot-logo-white.svg', 'logo-white')])
M['st-francis-luton']=('community',"St Francis' Church, Luton",["St Francis' Church", 'St Francis Luton', 'St Francis'],[('hand/st-francis-luton-logo.svg', 'logo'), ('hand/st-francis-luton-logo-white.svg', 'logo-white'), ('hand/st-francis-luton-icon.svg', 'icon'), ('hand/st-francis-luton-icon-white.svg', 'icon-white')])
M['st-hughs-lewsey']=('community',"St Hugh's, Lewsey",["St Hugh's, Lewsey", "St Hugh's Church", 'St Hughs Lewsey'],[('hand/st-hughs-lewsey-logo.svg', 'logo'), ('hand/st-hughs-lewsey-logo-white.svg', 'logo-white'), ('hand/st-hughs-lewsey-icon.svg', 'icon'), ('hand/st-hughs-lewsey-icon-white.svg', 'icon-white')])
M['st-augustine-limbury']=('community',"St Augustine's Church with Holy Trinity, Limbury",['St Augustine of Canterbury, Limbury', "St Augustine's Church", "St Augustine's Limbury", 'St Augustine with Holy Trinity'],[('hand/st-augustine-limbury-logo.svg', 'logo'), ('hand/st-augustine-limbury-logo-white.svg', 'logo-white'), ('hand/st-augustine-limbury-icon.svg', 'icon'), ('hand/st-augustine-limbury-icon-white.svg', 'icon-white')])
M['st-saviours-luton']=('community',"St Saviour's Church, Luton (SMR-made text logo)",["St Saviour's", "St Saviour's Church", "St Saviour's Luton"],[('hand/st-saviours-luton-logo.svg', 'logo'), ('hand/st-saviours-luton-logo-black.svg', 'logo-black'), ('hand/st-saviours-luton-logo-white.svg', 'logo-white'), ('hand/st-saviours-luton-icon.svg', 'icon'), ('hand/st-saviours-luton-icon-white.svg', 'icon-white')])
M['st-thomas-stopsley']=('community',"St Thomas' Church, Stopsley (SMR-made text logo)",["St Thomas', Stopsley", "St Thomas' Church", 'St Thomas Stopsley'],[('hand/st-thomas-stopsley-logo.svg', 'logo'), ('hand/st-thomas-stopsley-logo-black.svg', 'logo-black'), ('hand/st-thomas-stopsley-logo-white.svg', 'logo-white'), ('hand/st-thomas-stopsley-icon.svg', 'icon'), ('hand/st-thomas-stopsley-icon-white.svg', 'icon-white')])
M['st-johns-farley-hill']=('community','St Johns Farley Hill (St John the Baptist)',['St John the Baptist, Farley Hill', 'St Johns Farley Hill', "St John's Farley Hill"],[('hand/st-johns-farley-hill-logo.svg', 'logo'), ('hand/st-johns-farley-hill-logo-black.svg', 'logo-black'), ('hand/st-johns-farley-hill-logo-white.svg', 'logo-white')])
M['christchurch-bushmead']=('community','Christchurch Bushmead',['Christchurch Bushmead', 'Christ Church Bushmead'],[('hand/christchurch-bushmead-logo.svg', 'logo'), ('hand/christchurch-bushmead-logo-on-dark.svg', 'logo-on-dark'), ('hand/christchurch-bushmead-logo-black.svg', 'logo-black'), ('hand/christchurch-bushmead-logo-white.svg', 'logo-white'), ('hand/christchurch-bushmead-icon.svg', 'icon')])
M['high-town-methodist']=('community','High Town Methodist Church',['High Town Methodist', 'High Town Methodist Church Luton'],[('hand/high-town-methodist-logo.svg', 'logo'), ('hand/high-town-methodist-logo-on-dark.svg', 'logo-on-dark'), ('hand/high-town-methodist-logo-black.svg', 'logo-black'), ('hand/high-town-methodist-logo-white.svg', 'logo-white'), ('hand/high-town-methodist-icon.svg', 'icon')])
M['newland-church']=('community','Newland Church (URC / Methodist, Luton & Dunstable)',['Newland Church', 'Newland Church (Wigmore site)', 'Newland Church (Dunstable site)', 'Wigmore Church'],[('hand/newland-church-logo.svg', 'logo'), ('hand/newland-church-logo-on-dark.svg', 'logo-on-dark'), ('hand/newland-church-logo-black.svg', 'logo-black'), ('hand/newland-church-logo-white.svg', 'logo-white')])
M['st-johns-methodist-luton']=('community',"St John's Methodist Church, Luton (SMR-made lockup)",["St John's Methodist Church", "St John's Methodist"],[('hand/st-johns-methodist-luton-logo.svg', 'logo'), ('hand/st-johns-methodist-luton-logo-on-dark.svg', 'logo-on-dark'), ('hand/st-johns-methodist-luton-logo-black.svg', 'logo-black'), ('hand/st-johns-methodist-luton-logo-white.svg', 'logo-white'), ('hand/st-johns-methodist-luton-icon.svg', 'icon'), ('hand/st-johns-methodist-luton-icon-white.svg', 'icon-white')])
M['strathmore-avenue-methodist']=('community','Strathmore Avenue Methodist Church (SMR-made lockup)',['Strathmore Avenue Methodist', 'Strathmore Avenue Methodist Church'],[('hand/strathmore-avenue-methodist-logo.svg', 'logo'), ('hand/strathmore-avenue-methodist-logo-on-dark.svg', 'logo-on-dark'), ('hand/strathmore-avenue-methodist-logo-black.svg', 'logo-black'), ('hand/strathmore-avenue-methodist-logo-white.svg', 'logo-white'), ('hand/strathmore-avenue-methodist-icon.svg', 'icon'), ('hand/strathmore-avenue-methodist-icon-white.svg', 'icon-white')])
M['farley-hill-methodist']=('community','Farley Hill Methodist Church (SMR-made lockup)',['Farley Hill Methodist', 'Farley Hill Methodist Church'],[('hand/farley-hill-methodist-logo.svg', 'logo'), ('hand/farley-hill-methodist-logo-on-dark.svg', 'logo-on-dark'), ('hand/farley-hill-methodist-logo-black.svg', 'logo-black'), ('hand/farley-hill-methodist-logo-white.svg', 'logo-white'), ('hand/farley-hill-methodist-icon.svg', 'icon'), ('hand/farley-hill-methodist-icon-white.svg', 'icon-white')])
M['st-christophers-luton']=('community','St Anne with St Christopher, Luton',['St Anne with St Christopher','Parish of St Anne with St Christopher',"St Anne's Luton",'St Christopher, Round Green',"St Christopher's",'St A & C',"St Christopher's Community Lunch"],M['st-christophers-luton'][3])  # owner 25 Nov: St A & C = St Anne, not St Andrew

# ---------- owner 25 Nov 2026 (later): St Joseph's, St Luke's, St Margaret of Scotland ----------
M['st-josephs-limbury']=('community',"St Joseph's Catholic Church, Limbury (St Josephs Parish Centre)",["St Joseph's Catholic Church", 'St Josephs Parish Centre', "St Joseph's Parish Centre", "St Joseph's Luton", "St Joseph's RC Church Luton"],[('hand/st-josephs-limbury-logo.svg', 'logo'), ('hand/st-josephs-limbury-logo-white.svg', 'logo-white'), ('hand/st-josephs-limbury-logo-black.svg', 'logo-black'), ('hand/st-josephs-limbury-icon.svg', 'icon'), ('hand/st-josephs-limbury-icon-white.svg', 'icon-white')])
M['st-lukes-leagrave']=('community',"St Luke's Leagrave",["St Luke's, Leagrave", "St Luke's Church Leagrave", 'St Lukes Leagrave'],[('hand/st-lukes-leagrave-logo.svg', 'logo'), ('hand/st-lukes-leagrave-logo-white.svg', 'logo-white'), ('hand/st-lukes-leagrave-logo-black.svg', 'logo-black'), ('hand/st-lukes-leagrave-logo-short.svg', 'logo-short'), ('hand/st-lukes-leagrave-logo-short-white.svg', 'logo-short-white'), ('hand/st-lukes-leagrave-icon.svg', 'icon')])
M['st-margaret-of-scotland-luton']=('community','St Margaret of Scotland Catholic Church, Luton (SMR-made from their website header)',['St Margaret of Scotland', 'St Margaret of Scotland Catholic Church', "St Margaret's Luton"],[('hand/st-margaret-of-scotland-luton-logo.svg', 'logo'), ('hand/st-margaret-of-scotland-luton-logo-white.svg', 'logo-white'), ('hand/st-margaret-of-scotland-luton-logo-black.svg', 'logo-black'), ('hand/st-margaret-of-scotland-luton-logo-stacked.svg', 'logo-stacked'), ('hand/st-margaret-of-scotland-luton-logo-stacked-white.svg', 'logo-stacked-white'), ('hand/st-margaret-of-scotland-luton-icon.svg', 'icon')])

# ---------- owner 25 Nov 2026 (later): CVS, Chaul End, ABCD, Bury Park ----------
M['cvs-bedfordshire']=('community','CVS Bedfordshire',['CVS Bedfordshire', 'CVS Beds', 'CVS Luton', 'Community & Voluntary Service Bedfordshire'],[('hand/cvs-bedfordshire-logo.svg', 'logo'), ('hand/cvs-bedfordshire-logo-on-dark.svg', 'logo-on-dark')])
M['chaul-end-centre']=('community','Chaul End Centre (SMR-made from their sign)',['Chaul End Community Centre', 'Chaul End Centre', 'Chaul End'],[('hand/chaul-end-centre-logo.svg', 'logo'), ('hand/chaul-end-centre-logo-white.svg', 'logo-white'), ('hand/chaul-end-centre-icon.svg', 'icon')])
M['abcd-in-luton']=('community','ABCD Luton (ABCD-in-Luton)',['ABCD-in-Luton', 'ABCD Luton', 'ABCD in Luton'],[('hand/abcd-in-luton-logo.svg', 'logo'), ('hand/abcd-in-luton-logo-white.svg', 'logo-white'), ('hand/abcd-in-luton-icon.svg', 'icon')])
M['bury-park-community-centre']=('community','Bury Park Community Centre (SMR-made text logo from the sign)',['Bury Park Community Centre', 'Bury Park Centre'],[('hand/bury-park-community-centre-logo.svg', 'logo'), ('hand/bury-park-community-centre-logo-white.svg', 'logo-white'), ('hand/bury-park-community-centre-logo-black.svg', 'logo-black'), ('hand/bury-park-community-centre-icon.svg', 'icon')])

# ---------- schools, owner 25 Nov 2026 (cleaned / remade from his uploads) ----------
M['beech-hill-primary']=('schools','Beech Hill Primary School',['Beech Hill', 'Beech Hill Primary'],[('hand/beech-hill-primary-logo.png', 'logo')])
M['beechwood-primary']=('schools','Beechwood Primary School',['Beechwood', 'Beechwood Primary'],[('hand/beechwood-primary-logo.png', 'logo')])
M['bramingham-primary']=('schools','Bramingham Primary School',['Bramingham', 'Bramingham Primary'],[('hand/bramingham-primary-logo.svg', 'logo'), ('hand/bramingham-primary-logo-white.svg', 'logo-white'), ('hand/bramingham-primary-logo-black.svg', 'logo-black')])
M['bushmead-primary']=('schools','Bushmead Primary & Nursery School',['Bushmead Primary School', 'Bushmead Primary', 'Bushmead Primary and Nursery School'],[('hand/bushmead-primary-logo.png', 'logo')])
M['crawley-green-infant']=('schools','Crawley Green Infant School',['Crawley Green', 'Crawley Green Infants'],[('hand/crawley-green-infant-logo.png', 'logo')])
M['cutenhoe-hill-primary']=('schools','Cutenhoe Hill Primary School',['Cutenhoe Hill', 'Cutenhoe Hill Primary'],[('hand/cutenhoe-hill-primary-logo.png', 'logo')])
M['foxdell-primary']=('schools','Foxdell Primary School',['Foxdell', 'Foxdell Primary'],[('hand/foxdell-primary-logo.png', 'logo')])
M['icknield-primary']=('schools','Icknield Primary School',['Icknield Primary', 'Icknield Primary School Luton'],[('hand/icknield-primary-logo.png', 'logo')])
M['leagrave-primary']=('schools','Leagrave Primary School',['Leagrave Primary'],[('hand/leagrave-primary-logo.png', 'logo')])
M['lime-academy-hartwell']=('schools','Lime Academy Hartwell',['Hartwell', 'Lime Hartwell'],[('hand/lime-academy-hartwell-logo.png', 'logo')])
M['maidenhall-primary']=('schools','Maidenhall Primary School',['Maidenhall', 'Maidenhall Primary'],[('hand/maidenhall-primary-logo.png', 'logo'), ('hand/maidenhall-primary-logo-white.png', 'logo-white')])
M['parklea-primary']=('schools','Parklea Primary School',['Parklea', 'Parklea Primary'],[('hand/parklea-primary-logo.png', 'logo')])
M['pirton-hill-primary']=('schools','Pirton Hill Primary School',['Pirton Hill', 'Pirton Hill Primary'],[('hand/pirton-hill-primary-logo.png', 'logo')])
M['putteridge-primary']=('schools','Putteridge Primary School',['Putteridge Primary'],[('hand/putteridge-primary-logo.svg', 'logo'),('hand/putteridge-primary-logo-on-dark.svg','logo-on-dark')])  # HD redraw 29 Nov 2026, banner removed
M['ramridge-primary']=('schools','Ramridge Primary School',['Ramridge Primary', 'Ramridge'],[('hand/ramridge-primary-logo.png', 'logo'), ('hand/ramridge-primary-logo-on-dark.png', 'logo-on-dark')])
M['river-bank-primary']=('schools','River Bank Primary School',['River Bank', 'River Bank Primary'],[('hand/river-bank-primary-logo.png', 'logo')])
M['sacred-heart-primary']=('schools','Sacred Heart Primary School',['Sacred Heart Primary'],[('hand/sacred-heart-primary-logo.png', 'logo')])
M['southfield-primary']=('schools','Southfield Primary Academy',['Southfield', 'Southfield Primary'],[('hand/southfield-primary-logo.png', 'logo')])
M['st-josephs-primary']=('schools',"St Joseph's Catholic Primary School",["St Joseph's Primary", 'St Josephs Catholic Primary School'],[('hand/st-josephs-primary-logo.svg', 'logo')])
M['st-martin-de-porres-primary']=('schools','St Martin de Porres Primary School',['St Martin de Porres Catholic Primary', 'Working together in the light of the Lord'],[('hand/st-martin-de-porres-primary-logo.png', 'logo')])
_b=M.pop('learning-with-jesus-badge')
M['st-margaret-of-scotland-primary']=('schools','St Margaret of Scotland Catholic Primary School',['St Margaret of Scotland Primary','St Margaret of Scotland Catholic Primary','Learning with Jesus in faith, hope and love'],_b[3])
M['warden-hill-infant']=('schools',"Warden Hill Infant School (SMR-made lockup with the school's shield)",['Warden Hill Infant School', 'Warden Hill Infants'],[('hand/warden-hill-infant-logo.png', 'logo'), ('hand/warden-hill-infant-logo-white.png', 'logo-white'), ('hand/warden-hill-infant-icon.png', 'icon')])
M['warden-hill-junior']=('schools',"Warden Hill Junior School (SMR-made lockup with the school's shield)",['Warden Hill Junior School', 'Warden Hill Juniors'],[('hand/warden-hill-junior-logo.png', 'logo'), ('hand/warden-hill-junior-logo-white.png', 'logo-white'), ('hand/warden-hill-junior-icon.png', 'icon')])
M['the-meads-primary']=('schools','The Meads Primary School',['The Meads', 'The Meads Primary'],[('hand/the-meads-primary-logo.png', 'logo'), ('hand/the-meads-primary-logo-on-dark.png', 'logo-on-dark')])
M['the-linden-academy']=('schools','The Linden Academy',['The Linden Academy', 'Linden Academy'],[('hand/the-linden-academy-logo.png', 'logo'), ('hand/the-linden-academy-logo-on-dark.png', 'logo-on-dark')])
M['tennyson-road-primary']=('schools','Tennyson Road Primary School',['Tennyson Road', 'Tennyson Road Primary'],[('hand/tennyson-road-primary-logo.png', 'logo'), ('hand/tennyson-road-primary-logo-on-dark.png', 'logo-on-dark')])
M['stopsley-community-primary']=('schools','Stopsley Community Primary School',['Stopsley Community Primary', 'Stopsley Primary'],[('hand/stopsley-community-primary-logo.png', 'logo'), ('hand/stopsley-community-primary-logo-white.png', 'logo-white'), ('hand/stopsley-community-primary-icon.png', 'icon'), ('hand/stopsley-community-primary-icon-white.png', 'icon-white')])
M['whitefield-primary']=('schools','Whitefield Primary Academy',['Whitefield', 'Whitefield Primary'],[('hand/whitefield-primary-logo.png', 'logo')])
M['whipperley-academy-trust']=('schools','Whipperley Academy Trust (Whipperley Infant Academy)',['Whipperley Infant Academy', 'Whipperley Academy Trust', 'Whipperley'],[('hand/whipperley-academy-trust-logo.png', 'logo'), ('hand/whipperley-academy-trust-logo-on-dark.png', 'logo-on-dark')])
M['wenlock-ce-academy']=('schools','Wenlock CE Academy',['Wenlock', 'Wenlock CE Academy', 'Wenlock Academy'],[('hand/wenlock-ce-academy-logo.png', 'logo')])
M['waulud-primary']=('schools','Waulud Primary School and Nursery',['Waulud Primary School', 'Waulud', 'Waulud Primary'],[('hand/waulud-primary-logo.png', 'logo')])
M['st-matthews-primary']=('schools',"St Matthew's Primary School",["St Matthew's Primary", 'St Matthews Primary School'],[('hand/st-matthews-primary-logo.png','logo')])
M['richmond-hill-school']=('schools','Richmond Hill School',['Richmond Hill School East', 'Richmond Hill School West', 'Richmond Hill'],[('hand/richmond-hill-school-logo.png','logo')])
# ---------- owner 25 Nov 2026 (late): nursery schools ----------
M['pastures-way-nursery']=('schools','Pastures Way Nursery School',['Pastures Way Nursery School','Pastures Way Nursery','Pastures Way'],[('hand/pastures-way-nursery-logo.png', 'logo')])
M['rothesay-nursery']=('schools','Rothesay Nursery School',['Rothesay Nursery School','Rothesay Nursery'],[('hand/rothesay-nursery-logo.png', 'logo'), ('hand/rothesay-nursery-logo-white.png', 'logo-white')])
M['hart-hill-nursery']=('schools','Hart Hill Nursery School',['Hart Hill Nursery School','Hart Hill Nursery'],[('hand/hart-hill-nursery-logo.png', 'logo')])
M['grasmere-nursery']=('schools','Grasmere Nursery School',['Grasmere Nursery School','Grasmere Nursery'],[('hand/grasmere-nursery-logo.png', 'logo')])
M['chapel-street-nursery']=('schools','Chapel Street Nursery School',['Chapel Street Nursery School','Chapel Street Nursery'],[('hand/chapel-street-nursery-logo.png', 'logo')])
M['gill-blowers-nursery']=('schools','Gill Blowers Nursery School',['Gill Blowers Nursery School','Gill Blowers Nursery','Gill Blowers Nursery (Leabank)','Gill Blowers Nursery (Mossdale)'],[('hand/gill-blowers-nursery-logo.png', 'logo')])

# ---------- owner 25 Nov 2026 (later): CVS, Chaul End, ABCD, Bury Park ----------
M['hockwell-ring-community-centre']=('community','Hockwell Ring Community Centre (SMR-made text logo)',['Hockwell Ring Community Centre', 'Hockwell Ring Centre', 'Hockwell Ring'],[('hand/hockwell-ring-community-centre-logo.svg', 'logo'), ('hand/hockwell-ring-community-centre-logo-white.svg', 'logo-white'), ('hand/hockwell-ring-community-centre-logo-black.svg', 'logo-black'), ('hand/hockwell-ring-community-centre-icon.svg', 'icon')])

# ---------- owner 25 Nov 2026 (night): faith logos (St Andrews, Central Baptist, BAPS, Ravidass, Hindu Mandir, Guru Nanak) ----------
M['st-andrews-luton']=('community',"St Andrew's Church, Luton (SMR-made lockup with the church's shield)",["St Andrew's, Luton", "St Andrew's Church Luton", 'St Andrew’s Church Luton', 'St Andrews Luton'],[('hand/st-andrews-luton-logo.svg', 'logo'), ('hand/st-andrews-luton-logo-white.svg', 'logo-white'), ('hand/st-andrews-luton-icon.svg', 'icon')])
M['luton-central-baptist']=('community','Luton Central Baptist Church',['Luton Central Baptist Church', 'Central Baptist Church', 'Central Baptist Luton'],[('hand/luton-central-baptist-logo.svg', 'logo'), ('hand/luton-central-baptist-logo-no-box.svg', 'logo-no-box')])
M['baps-luton']=('community','BAPS Shri Swaminarayan Mandir Luton',['BAPS Shri Swaminarayan Mandir Luton', 'BAPS Luton', 'BAPS Mandir', 'BAPS'],[('hand/baps-luton-logo.png', 'logo'), ('hand/baps-luton-logo-on-dark.png', 'logo-on-dark')])
M['shri-guru-ravidass-sabha-luton']=('community','Shri Guru Ravidass Sabha Luton (Shri Guru Ravidass Bhawan)',['Shri Guru Ravidass Bhawan', 'Shri Guru Ravidass Sabha', 'SGRS Luton', 'Ravidass Bhawan'],[('hand/shri-guru-ravidass-sabha-luton-logo.svg', 'logo'), ('hand/shri-guru-ravidass-sabha-luton-logo-white.svg', 'logo-white')])
M['shree-sanatan-seva-samaj']=('community','Shree Sanatan Seva Samaj (Hindu Mandir Luton)',['Shree Sanatan Seva Samaj (Hindu Mandir)', 'Hindu Mandir Luton', 'Shree Sanatan Seva Samaj', 'SSS Hindu Mandir'],[('hand/shree-sanatan-seva-samaj-logo.svg', 'logo'), ('hand/shree-sanatan-seva-samaj-logo-white.svg', 'logo-white')])
M['guru-nanak-gurdwara-luton']=('community','Guru Nanak Gurdwara Luton',['Guru Nanak Gurdwara', 'Guru Nanak Gurdwara Luton', 'GNG Luton'],[('hand/guru-nanak-gurdwara-luton-logo.svg', 'logo'), ('hand/guru-nanak-gurdwara-luton-logo-on-dark.svg', 'logo-on-dark')])

# ---------- owner 25 Nov 2026 (night): Luton United Synagogue, Salvation Army, Airport Chapel ----------
M['luton-united-synagogue']=('community','Luton United Synagogue',['Luton United Synagogue', 'Luton Synagogue', 'LUS'],[('hand/luton-united-synagogue-logo.svg', 'logo'), ('hand/luton-united-synagogue-logo-on-dark.svg', 'logo-on-dark'), ('hand/luton-united-synagogue-icon.svg', 'icon')])
M['salvation-army']=('community','The Salvation Army',['The Salvation Army Luton', 'The Salvation Army, Dunstable', 'The Salvation Army, Eaton Bray', 'Salvation Army'],[('hand/salvation-army-logo.svg', 'logo'), ('hand/salvation-army-logo-white.svg', 'logo-white')])
M['luton-airport-chapel']=('community','London Luton Airport Chapel (SMR-made text logo)',['London Luton Airport Chapel', 'Airport Chapel', 'Luton Airport Chapel'],[('hand/luton-airport-chapel-logo.svg', 'logo'), ('hand/luton-airport-chapel-logo-white.svg', 'logo-white'), ('hand/luton-airport-chapel-logo-black.svg', 'logo-black'), ('hand/luton-airport-chapel-icon.svg', 'icon')])

# ---------- owner 25 Nov 2026 (night): Luton Central SDA, Romanian Orthodox Parish ----------
M['luton-central-sda']=('community','Luton Central Seventh-day Adventist Church',['Luton Central Seventh-day Adventist Church', 'Luton Central SDA', 'Luton Central Adventist'],[('hand/luton-central-sda-logo.svg', 'logo'), ('hand/luton-central-sda-logo-white.svg', 'logo-white'), ('hand/luton-central-sda-icon.svg', 'icon')])
M['romanian-orthodox-luton']=('community','Romanian Orthodox Parish, Luton (SMR-made text logo)',['Romanian Orthodox Parish of St John the Baptist and St Alban', 'Romanian Orthodox Parish Luton', 'Parohia Luton'],[('hand/romanian-orthodox-luton-logo.svg', 'logo'), ('hand/romanian-orthodox-luton-logo-white.svg', 'logo-white'), ('hand/romanian-orthodox-luton-logo-black.svg', 'logo-black'), ('hand/romanian-orthodox-luton-icon.svg', 'icon')])
M['community-church-luton']=('community','Community Church Luton (SMR-made text logo)',['Community Church Luton', 'Community Church', 'CC Luton'],[('hand/community-church-luton-logo.svg', 'logo'), ('hand/community-church-luton-logo-white.svg', 'logo-white'), ('hand/community-church-luton-logo-black.svg', 'logo-black'), ('hand/community-church-luton-icon.svg', 'icon')])

# ---------- owner 25 Nov 2026 (night, later): Pentecostal & independent churches ----------
M['haven-of-glory']=('community','Haven of Glory Church (Haven of Glory International Ministries)',['Haven of Glory International Ministries','Haven of Glory Church','Haven of Glory'],[('new/haven-of-glory-logo.png','logo')])
M['luton-international-church']=('community','Luton International Church',['Luton International Church','LIC Luton','LIC'],[('new/luton-international-church-logo.png','logo'),('new/luton-international-church-logo-no-tagline.png','logo-no-tagline'),('new/luton-international-church-icon.png','icon')])
M['luton-chinese-christian-church']=('community','Luton Chinese Christian Church',['Luton Chinese Christian Church','LCCC','盧敦華人基督教會'],[('hand/luton-chinese-christian-church-logo.svg','logo'),('hand/luton-chinese-christian-church-logo-white.svg','logo-white'),('hand/luton-chinese-christian-church-logo-black.svg','logo-black'),('hand/luton-chinese-christian-church-icon.svg','icon')])
M['lewsey-pentecostal']=('community','Lewsey Pentecostal Church',['Lewsey Pentecostal Church (Lewsey Christian Centre)','Lewsey Pentecostal Church','Lewsey Christian Centre','Lewsey Pentecostal'],[('hand/lewsey-pentecostal-logo.svg','logo'),('hand/lewsey-pentecostal-logo-white.svg','logo-white'),('hand/lewsey-pentecostal-logo-black.svg','logo-black'),('hand/lewsey-pentecostal-icon.svg','icon')])
M['olive-tree-church']=('community','The Olive Tree Church',['The Olive Tree Church','Olive Tree Church'],[('hand/olive-tree-church-logo.svg','logo'),('hand/olive-tree-church-logo-on-dark.svg','logo-on-dark'),('hand/olive-tree-church-icon.svg','icon')])
M['rccg']=('community','The Redeemed Christian Church of God (RCCG)',['RCCG Victory Centre for All Nations','RCCG New Life Assembly Luton',"RCCG My Father's House Dunstable",'RCCG','Redeemed Christian Church of God'],[('hand/rccg-logo.png','logo'),('hand/rccg-icon.png','icon')])
M['foursquare-gospel-luton']=('community','Foursquare Gospel Church Luton (SMR-made lockup with the Foursquare emblem)',['Foursquare Gospel Church Luton','Foursquare Gospel Church','Foursquare Luton'],[('hand/foursquare-gospel-luton-logo.svg','logo'),('hand/foursquare-gospel-luton-logo-white.svg','logo-white'),('hand/foursquare-gospel-luton-icon.svg','icon')])
M['potters-house-luton']=('community',"The Potter's House Luton",["Potter's House Christian Fellowship Luton","The Potters House Luton","Potter's House Luton"],[('hand/potters-house-luton-logo.png','logo'),('hand/potters-house-luton-logo-on-dark.png','logo-on-dark')])
M['community-church-luton']=M.pop('community-church-luton')

# ---------- owner 25 Nov 2026 (night, last batch): Baptist + Pentecostal ----------
M['sundon-park-baptist']=('community','Sundon Park Baptist Church (SMR lockup with the church emblem)',['Sundon Park Baptist Church','Sundon Park Baptist'],[('hand/sundon-park-baptist-logo.svg','logo'),('hand/sundon-park-baptist-logo-white.svg','logo-white'),('hand/sundon-park-baptist-icon.svg','icon')])
M['fellowship-baptist-luton']=('community','Fellowship Baptist Church',['Fellowship Baptist Church','Fellowship Baptist Luton'],[('new/fellowship-baptist-luton-logo.png','logo')])
M['bethel-strict-baptist']=('community','Bethel Strict Baptist Chapel',['Bethel Strict Baptist Chapel','Bethel Chapel Luton'],[('new/bethel-strict-baptist-logo.png','logo'),('new/bethel-strict-baptist-icon.png','icon')])
M['christ-apostolic-church-luton']=('community','Christ Apostolic Church (East of Luton)',['Christ Apostolic Church - East of Luton','Christ Apostolic Church Luton','CAC Luton'],[('hand/christ-apostolic-church-luton-logo.png','logo')])
M['apostolic-faith-mission-luton']=('community','Apostolic Faith Mission, Luton',['Apostolic Faith Mission - Luton','Apostolic Faith Mission Luton','AFM Luton'],[('new/apostolic-faith-mission-luton-emblem.png','icon'),('hand/apostolic-faith-mission-luton-lockup.png','logo'),('hand/apostolic-faith-mission-luton-lockup-white.png','logo-white')])
M['restoration-revival-fellowship']=('community','Restoration Revival Fellowship',['Restoration Revival Fellowship','RRF Luton'],[('hand/restoration-revival-fellowship-logo.png','logo'),('hand/restoration-revival-fellowship-logo-on-dark.png','logo-on-dark')])

# ---------- owner 25 Nov 2026 (night, final): last Luton Baptist churches ----------
M['limbury-baptist']=('community','Limbury Baptist Church (emblem redrawn as vector + SMR lockup)',['Limbury Baptist Church','Limbury Baptist'],[('hand/limbury-baptist-logo.svg','logo'),('hand/limbury-baptist-logo-white.svg','logo-white'),('hand/limbury-baptist-logo-black.svg','logo-black'),('hand/limbury-baptist-icon.svg','icon')])
M['stopsley-baptist']=('community','Stopsley Baptist Church (sbc mark + SMR lockup)',['Stopsley Baptist Church','Stopsley Baptist','SBC Luton'],[('hand/stopsley-baptist-logo.svg','logo'),('hand/stopsley-baptist-logo-white.svg','logo-white'),('hand/stopsley-baptist-logo-black.svg','logo-black'),('hand/stopsley-baptist-icon.svg','icon')])
M['bramingham-park-church']=('community','Bramingham Park Church',['Bramingham Park Church','Bramingham Park Baptist Church'],[('hand/bramingham-park-church-logo.svg','logo'),('hand/bramingham-park-church-logo-white.svg','logo-white'),('hand/bramingham-park-church-logo-black.svg','logo-black'),('hand/bramingham-park-church-icon.svg','icon')])
M['stanton-road-baptist']=('community','Stanton Road Baptist Church (SMR-made text logo)',['Stanton Road Baptist Church','Stanton Road Baptist'],[('hand/stanton-road-baptist-logo.svg','logo'),('hand/stanton-road-baptist-logo-white.svg','logo-white'),('hand/stanton-road-baptist-logo-black.svg','logo-black'),('hand/stanton-road-baptist-icon.svg','icon')])

# ---------- owner 29 Nov 2026 ----------
M['streets']=('community','STREETS (International Sports Management Consultancy Ltd)',['Streets','Streets Pro','STREETS'],[('hand/streets-logo.svg','logo'),('hand/streets-logo-short.svg','logo-short'),('hand/streets-icon.svg','icon')])

# ---------- owner 29 Nov 2026: remade logos (top-12 additions + sport & youth CICs) ----------
M['ramda']=('charities','RAMDA (Refugee and Migrant Development Association)',['RAMDA', 'Refugee and Migrant Development Association'],[('hand/ramda-logo.svg', 'logo')])
M['al-hikmah']=('schools','Al-Hikmah (Bury Park Educational Institute)',['Al Hikmah', 'Bury Park Educational Institute', 'Al-Hikmah Secondary School'],[('hand/al-hikmah-logo.svg', 'logo')])
M['mehria']=('schools','Mehria Primary School',['Mehria', 'Mehria School'],[('hand/mehria-logo.svg', 'logo')])
M['william-austin-junior']=('schools','William Austin Junior School',['William Austin', 'William Austin Juniors'],[('hand/william-austin-junior-logo.svg', 'logo')])
M['william-austin-infant']=('schools','William Austin Infant School',['WAIS', 'William Austin Infants'],[('hand/william-austin-infant-logo.svg', 'logo')])
M['luton-shopmobility']=('charities','Luton Shopmobility',['Shopmobility Luton'],[('hand/luton-shopmobility-logo.svg', 'logo')])
M['luton-street-pastors']=('charities','Luton Street Pastors',['Street Pastors Luton', 'LSP'],[('hand/luton-street-pastors-logo.svg', 'logo')])
M['ltfc-trust']=('charities','Luton Town FC Community Trust',['LTFC Community Trust', 'Luton Town Community Trust', 'Hatters Community Trust'],[('hand/ltfc-trust-logo.svg', 'logo'), ('hand/ltfc-trust-logo-stacked.svg', 'logo-stacked')])
M['epic-luton']=('charities','EPIC Luton Parent Carer Forum',['EPIC', 'Luton Parent Carer Forum', 'EPIC Luton'],[('hand/epic-luton-logo.svg', 'logo')])
M['headway-luton']=('charities','Headway Luton',['Headway Luton Ltd'],[('hand/headway-luton-logo.svg', 'logo')])
M['luton-law-centre']=('charities','Luton Law Centre',['Law Centre Luton'],[('hand/luton-law-centre-logo.svg', 'logo')])
M['womens-aid-luton']=('charities',"Women's Aid in Luton",["Women's Aid Luton", 'Womens Aid Luton'],[('hand/womens-aid-luton-logo.svg', 'logo')])
M['healthwatch-luton']=('charities','Healthwatch Luton',['Healthwatch'],[('hand/healthwatch-luton-logo.svg', 'logo')])
M['steel-charitable-trust']=('charities','The Steel Charitable Trust',['Steel Charitable Trust', 'Steel Trust'],[('hand/steel-charitable-trust-logo.svg', 'logo')])
M['ua-mma']=('community','UA MMA (Ultimate Athlete MMA)',['UA MMA CIC', 'Ultimate Athlete MMA', 'Ultimate Athlete MMA Combat Facility'],[('hand/ua-mma-logo.svg', 'logo')])
M['muslim-golf-association']=('community','The Muslim Golf Association',['MGA', 'Muslim Golf Association', 'The Muslim Golf Association CIC'],[('hand/muslim-golf-association-logo.svg', 'logo')])
M['strong-soul-fitness']=('community','Strong Soul Fitness',['Strong Soul Fitness CIC'],[('hand/strong-soul-fitness-logo.svg', 'logo')])
M['luton-jets']=('community','Luton Jets',['Luton Jets Sports CIC', 'Luton Jets Basketball'],[('hand/luton-jets-logo.png', 'logo')])
M['luton-grappling-club']=('community','Luton Grappling Club',['Luton Grappling CIC','Luton Grappling Academy','Luton BJJ'],[('hand/luton-grappling-club-logo.svg','logo')])
M['luton-fitness-park']=('community','Luton Fitness Park',['Luton Fitness Park CIC'],[('hand/luton-fitness-park-logo.svg', 'logo'), ('hand/luton-fitness-park-logo-on-dark.svg', 'logo-on-dark')])
M['golden-arrow-archery']=('community','Golden Arrow Archery',['Golden Arrow Archery CIC'],[('hand/golden-arrow-archery-logo.svg', 'logo')])
M['boxing-saves-lives']=('community','Boxing Saves Lives',['Boxing Saves Lives CIC', 'BSL'],[('hand/boxing-saves-lives-logo.svg', 'logo')])
M['big-health-fitness']=('community','BIG Health & Fitness',['BIG Health and Fitness CIC', 'Big Health & Fitness CIC'],[('hand/big-health-fitness-logo.svg', 'logo')])

# ---------- owner 29 Nov 2026: remade logos (arts & culture CICs) ----------
M['luton-comic-con']=('community','Luton Comic Con',['Luton Comic Con CIC', 'Luton Comic Convention'],[('hand/luton-comic-con-logo.png', 'logo')])
M['lugus-ceramics']=('community','Lugus Ceramics',['Lugus Ceramics CIC', 'Lugus Ceramics C.I.C.'],[('hand/lugus-ceramics-logo.svg', 'logo')])
M['jamrock-media']=('community','Jamrock Media',['Jamrock Media CIC', 'Jamrock Studios'],[('hand/jamrock-media-logo.svg', 'logo'), ('hand/jamrock-media-logo-on-dark.svg', 'logo-on-dark')])
M['insaan-arts']=('community','Insaan Arts',['Insaan Arts CIC', 'Insaan Jummaraat Jam'],[('hand/insaan-arts-logo.svg', 'logo')])
M['lu-bhangra']=('community','LU Bhangra (Luton Bhangra Classes)',['LU Bhangra CIC', 'Luton Bhangra', 'Luton Bhangra Classes', 'LUB'],[('hand/lu-bhangra-logo.svg', 'logo')])
M['history-knights']=('community','History Knights Initiative',['History Knights', 'History Knights Initiative CIC'],[('hand/history-knights-logo.svg', 'logo')])
M['creative-beginnings']=('community','Creative Beginnings',['Creative Beginnings CIC'],[('hand/creative-beginnings-logo.svg', 'logo')])
M['desi-arts']=('community','Desi Arts Development Group',['Desi Arts Development Group CIC', 'Desi Arts'],[('hand/desi-arts-logo.svg', 'logo'), ('hand/desi-arts-logo-on-dark.svg', 'logo-on-dark')])
M['dance-minds-collective']=('community','DanceMinds Collective',['DanceMinds Collective CIC', 'Dance Minds Collective'],[('hand/dance-minds-collective-logo.svg', 'logo')])

# ---------- owner 29 Nov 2026 (batch 3): remade logos + LTFC official crest ----------
M['link-community-centre']=('community','Link Community Centre',['Link Community Centre CIC', 'Link Centre Luton'],[('hand/link-community-centre-logo.svg', 'logo')])
M['lews-little-soft-play']=('community',"Lew's Little Soft Play Café and Community Hub",["Lew's Little", "Lew's Little Soft Play Cafe", "Lew's Little Soft Play Café and Community Hub CIC"],[('hand/lews-little-soft-play-logo.svg', 'logo'), ('hand/lews-little-soft-play-logo-on-dark.svg', 'logo-on-dark')])
M['st-josephs-parish-centre']=('community',"St Joe's Parish Centre",["St Joseph's Parish Centre", "St Joseph's Parish Centre 2026 CIC", "St Joe's Luton"],[('hand/st-josephs-parish-centre-logo.svg', 'logo'), ('hand/st-josephs-parish-centre-logo-on-dark.svg', 'logo-on-dark')])
M['albani-islamic-society']=('mosques','Albani Islamic Society',['Albani Islamic Society of the UK CIC', 'Albani'],[('hand/albani-islamic-society-logo.svg', 'logo')])
M['crescent-light-cic']=('mosques','Crescent Light CIC',['Crescent Light'],[('hand/crescent-light-cic-logo.svg', 'logo'), ('hand/crescent-light-cic-logo-on-dark.svg', 'logo-on-dark')])
M['cycd']=('community','CYCD (Centre for Youth & Community Development)',['Centre for Youth and Community Development', 'Centre for Youth & Community Development', 'CYCD Luton'],[('hand/cycd-logo.svg', 'logo')])
M['thrive-community-hub']=('community','Thrive Community Hub CIC',['Thrive Community Hub', 'Thrive Hub Luton'],[('hand/thrive-community-hub-logo.svg', 'logo')])
M['moving-image-luton']=('community','Moving Image Luton',['Moving Image Luton CIC', 'Moving Image'],[('hand/moving-image-luton-logo.svg', 'logo'), ('hand/moving-image-luton-logo-on-dark.svg', 'logo-on-dark')])
M['orange-picture-club']=('community','The Orange Picture Club',['The Orange Picture Club CIC', 'Orange Picture Club'],[('hand/orange-picture-club-logo.svg', 'logo'), ('hand/orange-picture-club-logo-on-dark.svg', 'logo-on-dark')])
M['cultural-history-cic']=('community','The Cultural History CIC',['Cultural History CIC', 'Luton Cultural Histories'],[('hand/cultural-history-cic-logo.svg', 'logo')])
M['spring-bleau-dementia-cafe']=('charities','Spring Bleau Dementia Café',['Spring Bleau Dementia Cafe CIC', 'Spring Bleau', 'Spring Bleaú'],[('hand/spring-bleau-dementia-cafe-logo.svg', 'logo'), ('hand/spring-bleau-dementia-cafe-logo-on-dark.svg', 'logo-on-dark')])
M['ltfc-trust']=('charities','Luton Town FC Community Trust',['LTFC Community Trust', 'Luton Town Community Trust', 'Hatters Community Trust'],[('hand/ltfc-trust-logo.svg', 'logo'), ('hand/ltfc-trust-logo-stacked.svg', 'logo-stacked')])

# ---------- owner 29 Nov 2026: remade logos (community CICs, batch 4) ----------
M['marsh-farm-outreach']=('community','Marsh Farm Outreach',['Marsh Farm Outreach CIC', 'MFO'],[('hand/marsh-farm-outreach-logo.svg', 'logo')])
M['rising-stars-youth-club']=('community','Rising Stars Youth Club',['Rising Hatters Youth Club CIC', 'Rising Hatters Youth Club', 'Rising Stars Youth Club CIC'],[('hand/rising-stars-youth-club-logo.svg', 'logo'), ('hand/rising-stars-youth-club-logo-on-dark.svg', 'logo-on-dark')])
M['street-fathers-luton']=('community','Street Fathers Luton',['Street Fathers Luton CIC', 'StreetFathers Luton', 'Streetfathers'],[('hand/street-fathers-luton-logo.svg', 'logo'), ('hand/street-fathers-luton-logo-on-dark.svg', 'logo-on-dark')])
M['somali-voices-enabled']=('community','Somali Voices Enabled',['Somali Voices Enabled CIC'],[('hand/somali-voices-enabled-logo.svg', 'logo')])
M['fatherhood-community-solutions']=('community','Fatherhood Community Solutions',['Fatherhood Community Solutions CIC'],[('hand/fatherhood-community-solutions-logo.svg', 'logo'), ('hand/fatherhood-community-solutions-logo-on-dark.svg', 'logo-on-dark')])
M['royal-elderly-care-wellbeing']=('community','Royal Elderly Care & Wellbeing',['Royal Elderly Care & Wellbeing CIC', 'Elderly Care and Wellbeing CIC', 'Elderly Care and Wellbeing'],[('hand/royal-elderly-care-wellbeing-logo.svg', 'logo'), ('hand/royal-elderly-care-wellbeing-logo-on-dark.svg', 'logo-on-dark')])
M['romanian-contact-point-uk']=('community','Romanian Contact Point UK',['Romanian Contact Point UK CIC', 'Punctul de Contact al Romanilor din UK'],[('hand/romanian-contact-point-uk-logo.png', 'logo')])
M['living-with-hearing-loss']=('community','Living with Hearing Loss',['Living with Hearing Loss CIC'],[('hand/living-with-hearing-loss-logo.svg', 'logo')])

# batch 29 Nov evening (owner-supplied logos, remade by SMR Digital)
M['luton-scouts']=('community','Scouts in Luton',['Luton Scouts', 'Falkes District Scouts', 'Icknield District Scouts', 'The Scouts'],[('hand/luton-scouts-logo.svg', 'logo'), ('hand/luton-scouts-logo-on-dark.svg', 'logo-on-dark')])
M['u3a-luton']=('community','u3a Luton',['Luton u3a', 'University of the Third Age (Luton)', 'U3A Luton'],[('hand/u3a-luton-logo.svg', 'logo'), ('hand/u3a-luton-logo-on-dark.svg', 'logo-on-dark')])
M['penrose-roots']=('charities','Penrose Roots',['SIG Penrose Roots', 'Roots to Recovery', 'Penrose Roots to Recovery'],[('hand/penrose-roots-logo.svg', 'logo'), ('hand/penrose-roots-logo-on-dark.svg', 'logo-on-dark')])
M['sundon-park-mens-shed']=('community',"Sundon Park Men's Shed",["Sundon Park Mens Shed"],[('hand/sundon-park-mens-shed-logo.svg', 'logo'), ('hand/sundon-park-mens-shed-logo-on-dark.svg', 'logo-on-dark')])
M['autism-bedfordshire']=('charities','Autism Bedfordshire',['Autism Beds'],[('hand/autism-bedfordshire-logo.png', 'logo')])
M['carers-in-bedfordshire']=('charities','Carers in Bedfordshire',['Carers in Beds'],[('hand/carers-in-bedfordshire-logo.svg', 'logo')])
M['pbic']=('charities','PBIC',['Polish British Integration Centre', 'PBIC Ltd'],[('hand/pbic-logo.svg', 'logo'), ('hand/pbic-logo-on-dark.svg', 'logo-on-dark')])
M['luton-and-beyond']=('community','Luton & Beyond',['Luton & Beyond CIC', 'Luton and Beyond'],[('hand/luton-and-beyond-logo.svg', 'logo'), ('hand/luton-and-beyond-logo-on-dark.svg', 'logo-on-dark')])
M['ulcac']=('community','United Luton Caribbean & African Committee',['ULCAC', 'United Luton Caribbean and African Committee'],[('hand/ulcac-logo.svg', 'logo')])
M['luton-irish-forum']=('charities','Luton Irish Forum',['LIF', 'Irish in Luton'],[('hand/luton-irish-forum-logo.png', 'logo'), ('hand/luton-irish-forum-logo-on-dark.png', 'logo-on-dark')])

# schools outside Luton used by Luton families (owner 29 Nov)
M['central-bedfordshire-college']=('schools','Central Bedfordshire College',['Central Bedfordshire College & University Centre', 'CBC'],[('hand/central-bedfordshire-college-logo.svg', 'logo'), ('hand/central-bedfordshire-college-logo-on-dark.svg', 'logo-on-dark')])
M['manshead-cofe-academy']=('schools','Manshead CofE Academy',['Manshead CE Academy', 'Manshead School', 'Manshead Church of England Academy'],[('hand/manshead-cofe-academy-logo.svg', 'logo'), ('hand/manshead-cofe-academy-logo-on-dark.svg', 'logo-on-dark'), ('hand/manshead-cofe-academy-icon.svg', 'icon')])
M['katherine-warington-school']=('schools','Katherine Warington School',['KWS'],[('hand/katherine-warington-school-logo.png', 'logo')])
M['sir-john-lawes-school']=('schools','Sir John Lawes School',['SJL'],[('hand/sir-john-lawes-school-logo.svg', 'logo'), ('hand/sir-john-lawes-school-logo-on-dark.svg', 'logo-on-dark'), ('hand/sir-john-lawes-school-icon.png', 'icon')])
M['st-georges-school-harpenden']=('schools',"St George's School, Harpenden",["St George's School Harpenden"],[('hand/st-georges-school-harpenden-logo.png', 'logo'), ('hand/st-georges-school-harpenden-logo-on-dark.png', 'logo-on-dark')])
M['roundwood-park-school']=('schools','Roundwood Park School',['Roundwood Park'],[('hand/roundwood-park-school-logo.png', 'logo'), ('hand/roundwood-park-school-logo-on-dark.png', 'logo-on-dark')])
M['harlington-upper-school']=('schools','Harlington Upper School',['Harlington'],[('hand/harlington-upper-school-logo.svg', 'logo'), ('hand/harlington-upper-school-logo-on-dark.svg', 'logo-on-dark')])
M['houstone-school']=('schools','Houstone School',['Houstone'],[('hand/houstone-school-logo.svg', 'logo')])
M['all-saints-academy-dunstable']=('schools','All Saints Academy Dunstable',['All Saints Academy'],[('hand/all-saints-academy-dunstable-logo.svg', 'logo')])
M['queensbury-academy']=('schools','Queensbury Academy',['Queensbury Academy Dunstable'],[('hand/queensbury-academy-logo.svg', 'logo'), ('hand/queensbury-academy-logo-on-dark.svg', 'logo-on-dark')])
# Dunstable community (owner 29 Nov)
M['beds-rcc']=('charities','Bedfordshire Rural Communities Charity',['Beds RCC','BRCC'],[('hand/beds-rcc-logo.png','logo')])
M['hospice-at-home-volunteers']=('charities','Hospice at Home Volunteers',['Hospice at Home Volunteers Dunstable','Hospice at Home Dunstable'],[('hand/hospice-at-home-volunteers-logo.svg','logo')])
M['sorted-counselling']=('charities','SORTED Counselling Services',['Sorted Counselling','SORTED'],[('hand/sorted-counselling-logo.svg','logo')])
M['dunstable-foodbank']=('charities','Dunstable Foodbank',['Dunstable Food Bank'],[('hand/dunstable-foodbank-logo.webp','logo')])
M['dunstable-men-in-sheds']=('community','Dunstable Men in Sheds',['Dunstable Mens Shed'],[('hand/dunstable-men-in-sheds-logo.webp','logo')])
M['relate']=('charities','Relate',['Dunstable Relate','Relate Bedfordshire'],[('hand/relate-logo.svg','logo')])
M['grove-corner']=('community','Grove Corner',['Grove Corner Youth','GC Dunstable'],[('hand/grove-corner-logo.svg','logo')])
M['childrens-society']=('charities',"The Children's Society",["Children's Society","Houghton Regis Youth Club (The Children's Society)"],[('hand/childrens-society-logo.svg','logo')])
M['houghton-regis-tc']=('community','Houghton Regis Town Council',['HRTC','Houghton Regis Town Council youth groups'],[('hand/houghton-regis-tc-logo.png','logo')])
M['augb-luton']=('community','Association of Ukrainians in Great Britain (Luton branch)',['AUGB Luton','Association of Ukrainians in Great Britain','Luton Ukrainian community'],[('hand/augb-luton-logo.svg','logo')])
M['hockwell-ring'][3][:]=[('hand/hockwell-ring-logo.png','logo'), ('hand/hockwell-ring-logo-on-dark.png','logo-on-dark')]  # owner's new HRM logo, 30 Nov 2026
M['ghosia-trust'][3][:]=[('hand/ghosia-trust-logo.svg','logo'), ('hand/ghosia-trust-logo-on-dark.svg','logo-on-dark')]  # owner's new logo, 30 Nov 2026 (web address removed)
M['terrence-higgins-trust']=('charities','Terrence Higgins Trust',['THT','Terrence Higgins','THT Direct'],[('hand/terrence-higgins-trust.svg','logo'),('hand/terrence-higgins-trust-white.svg','logo-white'),('hand/terrence-higgins-trust-black.svg','logo-black'),('hand/terrence-higgins-trust-blue.svg','logo-blue')])
M['stannard-school']=('schools','Stannard School',['Stannard School Dunstable'],[('hand/stannard-logo.png', 'logo'), ('hand/stannard-logo-on-dark.png', 'logo-on-dark')])
M['claystone-school']=('schools','Claystone School',['Claystone'],[('hand/claystone-logo.png', 'logo'), ('hand/claystone-logo-on-dark.svg', 'logo-on-dark')])
M['luton-islamic-community-forum']=('charities','Luton Islamic Community Forum',['LICF'],[('hand/luton-islamic-community-forum-logo.svg', 'logo'), ('hand/luton-islamic-community-forum-logo-on-dark.svg', 'logo-on-dark')])
M['mitalee-youth-association']=('charities','Mitalee Youth Association',['Mitalee','MYA'],[('hand/mitalee-youth-association-logo.svg', 'logo'), ('hand/mitalee-youth-association-logo-on-dark.svg', 'logo-on-dark')])
M['luton-sendias']=('charities','Luton SENDIAS',['SENDIAS', 'Luton SENDIAS', 'SENDIASS Luton', 'Luton SEND Information Advice and Support Service'],[('hand/luton-sendias-logo.svg', 'logo'), ('hand/luton-sendias-logo-on-dark.svg', 'logo-on-dark')])  # owner 1 Dec 2026: keep the hand-drawn look (original drawing traced to vector, wordmark in Montserrat); the tidy redraw is kept as hand/luton-sendias-logo-tidy-redraw.svg, not used
M['nazmin-life-coaching']=('businesses','Nazmin Life Coaching',['Nazmin', 'Nazmin Life Coach'],[('hand/nazmin-life-coaching-logo.svg', 'logo')])  # redrawn 1 Dec 2026 close to her original (traced), see hand/nazmin-life-coaching-redraw.py

M['cats-protection-luton']=('charities','Cats Protection Luton, Dunstable & District',['Cats Protection Luton', 'Cats Protection'],[('hand/cats-protection-luton-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['chrysalis-centre']=('charities','The Chrysalis Centre',['Chrysalis Centre', 'Chrysalis'],[('hand/chrysalis-centre-logo.svg', 'logo')])  # from their website, 1 Dec 2026
M['counselling-foundation']=('charities','The Counselling Foundation',['Counselling Foundation'],[('hand/counselling-foundation-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['families-united-network']=('charities','Families United Network',['FUN', 'Families United Network (FUN)'],[('hand/families-united-network-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['impact-mental-health']=('charities','Impact Mental Health Peer Support',['Impact Mental Health', 'Impact MH'],[('hand/impact-mental-health-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['luton-athletic-club']=('community','Luton Athletic Club',['Luton AC', 'Luton Athletics Club'],[('hand/luton-athletic-club-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['change-grow-live']=('charities','Change Grow Live',['CGL', 'Luton Recovery Alliance'],[('hand/change-grow-live-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['luton-roma-trust']=('charities','Luton Roma Trust',['Roma Trust'],[('hand/luton-roma-trust-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['luton-town-indians-cricket-club']=('community','Luton Town & Indians Cricket Club',['LTICC', 'Luton Town and Indians Cricket Club'],[('hand/luton-town-indians-cricket-club-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['music24']=('charities','Music24',['Music 24'],[('hand/music24-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['one-stop-advice-centre']=('charities','One Stop Advice Centre',['OSAC', 'One Stop Advice Centre (OSAC)'],[('hand/one-stop-advice-centre-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['pepperstock-archers']=('community','Pepperstock Archers',['Pepperstock'],[('hand/pepperstock-archers-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['salto-gymnastics']=('community','SALTO Gymnastics',['SALTO', 'Salto Gym'],[('hand/salto-gymnastics-logo.svg', 'logo')])  # from their website, 1 Dec 2026
M['sense']=('charities','Sense',['Sense Streatley', 'Sense Luton'],[('hand/sense-logo.svg', 'logo')])  # from their website, 1 Dec 2026
M['south-beds-dyslexia-association']=('charities','South Bedfordshire Dyslexia Association',['SBDA', 'South Beds Dyslexia Association'],[('hand/south-beds-dyslexia-association-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['victim-support']=('charities','Victim Support',['Victim Support Bedfordshire'],[('hand/victim-support-logo.png', 'logo')])  # from their website, 1 Dec 2026
M['kinship']=('charities','Kinship',['Kinship charity', 'Grandparents Plus'],[('hand/kinship-logo.png', 'logo')])  # from their website, 1 Dec 2026

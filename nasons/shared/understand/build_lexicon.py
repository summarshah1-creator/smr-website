# Builds lexicon.json (kept as Python so variants are easy to edit). Run: python3 build_lexicon.py
import json
def L(s): return [w.strip() for w in s.split('|') if w.strip()]
T = {}  # canonical concept -> variants (any script; multiword allowed)
def t(c, s, kind='cut'): T[c] = {'kind': kind, 'v': L(s)}
# --- meat heads
t('chicken', 'chicken|chiken|chikn|chickn|chicen|chiccen|chikken|chickin|chikan|chicken|chix|chooks|murgi|murghi|murgh|murg|murga|murgha|murgir|murgee|kukkar|kukar|kukkad|dajaj|djaj|dejaj|farooj|frooj|digaag|kurczak|kurczaka|pui|tavuk|morgh|morq|chirg|مرغی|مرغ|مرغا|ککڑ|ککڑی|চিকেন|মুরগি|মুরগী|মুরগির|দেশি মুরগি|دجاج|فروج|مرغ', 'head')
t('lamb', 'lamb|lam|lambs|lamd|lmb|chota gosht|chhota gosht|chota gosh|bakra|bakre|bakray|bakri|bakray ka gosht|bakre ka gosht|kharoof|5aroof|kharuf|ghanam|lahm ghanam|ari|hilib ari|jagniecina|jagnięcina|miel|kuzu|بکرا|بکرے|چھوٹا گوشت|ভেড়া|خروف|غنم|لحم غنم|گوسفند', 'head')
t('beef', 'beef|beaf|bef|beeef|bief|bara gosht|bada gosht|barra gosht|bare ka gosht|gaye ka gosht|gay ka gosht|gai ka gosht|gorur|gorur mangsho|gorur gosht|gorur mangso|bakar|ba2ar|ba2r|lahm bakar|hilib loaad|hilib lo aad|wolowina|wołowina|vita|vită|dana eti|gusht gav|گائے|گائے کا گوشت|بڑا گوشت|بیف|গরু|গরুর মাংস|গরুর|بقر|لحم بقر|گوشت گاو', 'head')
t('mutton', 'khashi|khasi|khashir|khasir|khashir mangsho|khasir mangsho|খাসি|খাসির|খাসির মাংস|mutton|muton|mutten|mattan|matan|muttan|mutn|goat|bakri ka gosht|sheep|baranina|oaie|koyun|keçi|keci|ماٹن|مٹن|بکری|মাটন|ছাগল|ছাগলের মাংস|ماعز', 'head')
t('meat', 'meat|meet|gosht|ghosht|gost|maas|mangsho|mangso|mangsu|lahm|la7m|hilib|mieso|mięso|carne|gusht|goosht|گوشت|মাংস|লাহম|لحم|ماس', 'generic')
# --- cuts / products
t('breast', 'breast|brest|breats|breat|breest|breasts|brst|bresst|fillet|fillets|filet|filets|fillit|filit|fillay|sina|seena|seenay ka gosht|buker mangsho|bukker|sadr|sudoor|sdoor|piers|pierś|piersi|piept|gogus|göğüs|سینہ|سینے|ফিলে|বুকের মাংস|ব্রেস্ট|صدر|صدور', 'cut')
t('thigh', 'thigh|thighs|thy|thie|thigs|thighz|thai|thaigh|thig|ran ka boneless|fakhd|fakhad|fa5ed|udko|udka|pulpe|pulpa|thai boneless|ران کی بوٹی|থাই|فخذ', 'cut')
t('drumstick', 'drumstick|drumsticks|drumstik|drumstiks|drum stick|drum sticks|drums|drum|dramstick|leg|legs|chicken leg|chicken legs|tangri|tangdi|tangri|ran|raan|rann|rana|thang|ঠ্যাং|রান|ٹانگ|ٹانگیں|ران|ساق|افخاذ', 'cut')
t('wings', 'wings|wing|wingz|wingss|wngs|wigs|wins|winngs|wnigs|wingd|pankh|danar mangsho|ajniha|ajni7a|jawaneh|jawane7|skrzydelka|skrzydełka|skrzydla|aripi|aripioare|kanat|kanatlar|baal|ونگز|پر|উইংস|ডানা|أجنحة|اجنحة|جوانح', 'cut')
t('mince', 'mince|minced|mins|mince meat|mincemeat|mice|minse|mincee|mnce|keema|qeema|kima|qima|kheema|keemah|qeemah|kemma|keemma|kemaa|qeima|kiima|keyma|kiyma|kıyma|mafrum|mafroom|mafroum|mielone|mielona|tocata|tocată|carne tocata|charkh kardeh|charkh|قیمہ|قیمے|قیما|কিমা|কিমার|মাংসের কিমা|مفروم|لحم مفروم|چرخ کرده', 'cut')
t('boneless', 'boneless|bonless|boneles|bonelss|bonelees|bone less|no bone|no bones|without bone|bina haddi|be haddi|bay haddi|boti|bootie|booti|botti|boty|bottie|boneless boti|diced|dice|dices|cubes|cubed|chunks|pieces boti|kushbu|haddi ke bagair|haddi ke bagher|হাড় ছাড়া|বোনলেস|বোটি|بوٹی|بغیر ہڈی|بون لیس|بلا عظم|مكعبات', 'cut')
t('bonein', 'bone in|bone-in|haddi|with bone|haddi wala|haddi wali|haddi ke sath|curry cut|curry pieces|curry piece|kari cut|karahi cut|হাড়সহ|ہڈی والا|ہڈی والی|بالعظم', 'cut')
t('whole', 'whole|hole|full|poora|pura|poori|puri|sabut|sabit|saboot|sabot|entire|whole bird|full bird|goto|গোটা|আস্ত|ثابت|پورا|پوری|کامل|كامل', 'cut')
t('chops', 'chops|chop|chopz|chopps|chopes|cutlets|cutlet|chaap|chanp|champ|champs|champen|chaampan|kotlet|kotlety|pirzola|kostilite|ribs|rib|chap|چانپ|چانپیں|চাপ|চপ|কাটলেট|ريش|كستليتة', 'cut')
t('lambleg', 'leg of lamb|legs of lamb|lamb leg|lamb legs|lamb ki ran|bakre ki raan|whole leg|ran|raan|rann|bakre ki ran|lamb raan|ران|ভেড়ার রান|খাসির রান|فخذ خروف', 'cut')
t('shin', 'shin|shank|shanks|nalli|nali|nalli gosht|nihari meat|nehari meat|shin beef|beef shin|marrow bone|marrow|نلی|নলি|موزة', 'cut')
t('ribeye', 'ribeye|rib eye|rib-eye|ribeye steak|steak|steaks|stake|stakes|steek|stek|ستیک|স্টেক|ستيك', 'cut')
t('paya', 'paya|paye|payay|paaye|paey|siri paye|siri paya|trotters|trotter|feet|khuray|khurray|kharoo|kaware|پائے|پایہ|সিরি পায়া|পায়া|كوارع|مقادم', 'cut')
t('seekh', 'seekh kebab|seekh kabab|seekh|sheekh kebab|sheek kebab|seek kebab|seeekh|seekh kebabs|sikh kebab|kebab|kebabs|kabab|kababs|kebob|kofta|kofte|köfte|سیخ کباب|کباب|শিক কাবাব|কাবাব|كباب|كفتة', 'cut')
t('burger', 'burger|burgers|burgr|burgar|bugers|patty|patties|pattie|patys|smash|smash patty|smash patties|برگر|বার্গার|برجر', 'cut')
t('doner', 'doner|donner|döner|donar|doner kebab|donner kebab|cone|doner cone|gyro|gyros|shawarma|shawerma|shwarma|شاورما|ڈونر|ডোনার', 'cut')
t('peri', 'peri peri|peri-peri|periperi|peri|piri piri|piri-piri|piri|perri|peeri|peri peri chicken|nandos style|پیری پیری|পেরি পেরি|بيري بيري', 'style')
t('tikka', 'tikka|tika|tikkah|teeka|tikka boti|chicken tikka|tikkas|ٹکہ|تکہ|টিক্কা|تكا', 'style')
t('tandoori', 'tandoori|tandori|tandoor|tanduri|tandoory|تندوری|তন্দুরি', 'style')
t('marinated', 'marinated|marinate|marinade|marinaded|marrinated|marinted|masala laga|masala lagi|masala wala|mazala|tayar|ready to cook|readymade|মশলা মাখানো|مصالحہ لگا|متبل', 'style')
t('butterfly', 'butterfly|butterflied|butter fly|flattened|spatchcock|spatchcocked|بٹر فلائی', 'cut')
t('nuggets', 'nuggets|nugget|nugets|nuggs|nugs|nagets|نگٹس|নাগেট', 'cut')
t('hotwings', 'hot wings|hotwings|spicy wings|crispy wings|coated wings', 'cut')
t('fries', 'fries|chips|frys|fryes|french fries|chipz|آلو چپس|فرائز|ফ্রাইজ|بطاطس', 'cut')
t('rice', 'rice|rise|ryce|chawal|chawl|chaval|chaawal|basmati|basmathi|basmti|bhat|chaal|roz|ruz|aruz|bariis|ryz|orez|pirinc|pirinç|چاول|চাল|ভাত|أرز|رز', 'cut')
t('naan', 'naan|nan|naans|naan bread|nanbread|tandoori naan|نان|নান', 'cut')
t('dates', 'dates|date|khajoor|khajur|khajor|khejur|tamr|tamar|tamur|timir|kurma|hurma|کھجور|খেজুর|تمر', 'cut')
t('yoghurt', 'yoghurt|yogurt|yougurt|yoghurt|yogourt|yogert|dahi|dahee|doi|laban|zabadi|jogurt|iaurt|yoğurt|yogurt|دہی|দই|لبن|زبادي', 'cut')
t('onion', 'onion|onions|onyon|oinion|onin|pyaz|piyaz|payaz|piaz|pyaaz|peyaj|piyaj|basal|basl|cebula|ceapa|sogan|soğan|پیاز|পেঁয়াজ|بصل', 'cut')
t('ginger', 'ginger|ginjer|gingar|adrak|adrakh|ada|ginger garlic|zanjabil|imbir|ghimbir|zencefil|ادرک|আদা|زنجبيل', 'cut')
t('masala', 'masala|masalah|masalla|spice|spices|spice mix|mix|seasoning|mazala|مصالحہ|মশলা|بهارات', 'cut')
t('cola', 'cola|coke|pepsi|fizzy|soft drink|drinks|cans|کولا|কোলা', 'cut')
t('breading', 'breading|breadcrumb|breadcrumbs|coating|crumb|crumbs|batter|flour mix|بریڈنگ', 'cut')
t('sauce', 'sauce|sauces|sause|sos|dip|dips|mayo|garlic mayo|chilli sauce|chili sauce|ketchup|چٹنی|সস|صلصة', 'cut')
t('frozen', 'frozen|frozn|frozan|frozen food|freezer|jama hua|জমানো|فروزن|مجمد', 'style')
t('fresh', 'fresh|frsh|tazaa|taza|taaza|fresh cut|তাজা|تازہ|طازج', 'style')
# --- dishes (recipe intent)
t('biryani', 'biryani|biriyani|briyani|biriani|beryani|biryaani|buriani|biriyani|briani|biryane|biryani masala|বিরিয়ানি|بریانی|برياني', 'dish')
t('karahi', 'karahi|karhai|kadai|karai|kadhai|karahee|kerahi|karahi gosht|کڑاہی|কড়াই|كراهي', 'dish')
t('nihari', 'nihari|nehari|nihaari|nahari|nehaari|نہاری|নিহারি|نهاري', 'dish')
t('curry', 'curry|currys|kari|salan|saalan|torkari|tarkari|jhol|bhuna|سالن|তরকারি|ঝোল|كاري', 'dish')
t('bbq', 'grill|grilled|tikka night|braai', 'dish')
t('iftar', 'iftar|iftari|aftari|iftaar|ifter|افطار|افطاری|ইফতার|إفطار', 'dish')
t('eid', 'eid|eed|eid ul adha|eid ul fitr|qurbani|qurbaani|kurbani|udhiya|عید|ঈদ|عيد|قربانی|কুরবানি', 'dish')
del T['bbq']  # owner rule: no BBQ wording
# --- intents
def i(c, s): T[c] = {'kind': 'intent', 'v': L(s)}
i('price', 'mehnga|mehenga|mahanga|mehanga|mahnga|expensive|expencive|pricey|too much|dear|cheaper|cheap|sasta|saste|discount|deal|offer|offers|daam beshi|beshi dam|price|prices|prise|pryce|prize|pricing|cost|costs|cst|how much|hw much|how mch|howmuch|how much is|hw mch|wats the price|rate|rates|rait|kitna|kitne|kitnay|kitny|ktna|kitni|kitna ka|kitne ka|kitnay ka|kitne ki|kinna|kinne|kitna hai|qeemat|keemat|kimat|qimat|qeemath|keemath|daam|dam|dhaam|bhaav|bhav|koto|kot|kotto|koto taka|daam koto|bikam|b kam|bkam|kam si3r|si3r|sier|seer|imisa|qiime|ile|ile kosztuje|cena|cat costa|cât costă|pret|preț|ne kadar|fiyat|cheghadr|چند|کتنا|کتنے|کتنی|قیمت|ریٹ|দাম|কত|কতো|بكم|كم|سعر|چقدر')
i('order', 'order|ordr|odr|oder|orderr|ordering|want|wan|wnt|need|ned|nid|i need|i want|can i get|can i have|give me|gimme|chahiye|chahye|chaiye|chahiyay|chaheye|chahiey|chaiyay|chaye|chaiy|dedo|de do|dy do|bhej do|bhejo|bhejdo|bejdo|lagbe|lagbo|dao|diben|deben|abi|abgha|bidi|ureed|waxaan rabaa|rabaa|chce|chcę|vreau|istiyorum|mikham|میکھام|چاہیے|چاہئے|دے دو|লাগবে|লাগবো|চাই|দেন|أبغى|أريد|بدي')
i('delivery', 'bhej do|bhejo|bhejdo|bejdo|bhej dena|bhejna|send me|deliver it|delivery|delivry|dilivery|delevery|delivary|delievery|deliver|delivering|deliva|delivr|delivered|deliveries|dlvry|dlivery|delivery charge|drop off|drop|bring|send|ghar|ghar pe|ghar par|ghar tak|bhejna|bhej|pahuncha|basay|basa|basai|bashay|tawseel|tawsil|tawsel|towsil|keen|dostawa|livrare|teslimat|paket servis|ersal|ڈیلیوری|گھر|ডেলিভারি|বাসায়|توصيل')
i('collect', 'collect|colect|collet|colection|collection|collecting|pick up|pickup|pik up|picup|pick-up|pickin up|come get|come and get|lene aana|lene aaon|le lunga|le jaunga|uthana|nite ashbo|niye jabo|niya jabo|astalam|aakhud|odbior|odbiór|ridicare|gel al|kalekshan|لینے|کلیکشن|নিতে আসব|কালেকশন|استلام')
i('when', 'when|wen|whn|what time|wat time|wot time|kab|kb|kab tak|kab milega|kokhon|kokhn|kobe|kakhon|kawn|mata|emta|imta|goorma|kiedy|cand|când|ne zaman|kei|کب|কখন|কবে|متى')
i('open', 'open|opn|opne|opened|opening|hours|timings|timing|times|close|closing|closed|clse|shut|what time u close|what time do you close|khula|khuli|khule|khulay|band|bandh|bund|kab band|dokan|dukan|dokan khola|khola|bondho|bondo|maftuh|maftoo7|maftoh|furan|otwarte|deschis|acik|açık|baz|کھلا|کھلی|بند|খোলা|বন্ধ|مفتوح|سکر|باز')
i('halal', 'halal|hallal|halaal|halall|halaal|hala|7alal|7lal|halal?|zabiha|zabeeha|zabihah|zabeha|zabeha|hand slaughtered|hand-slaughtered|hms|hand cut|halal certified|hmc|hfa|xalaal|helal|حلال|হালাল|ذبیحہ|ذبيحة')
i('stock', 'available|availble|avaliable|avalable|availabe|in stock|stock|stok|got any|have you got|u got|do you have|do u have|hai kya|hain kya|milega|milegi|milay ga|mil jaye ga|mil jayega|milta|ase|ache|achhe|ase ki|paoa jabe|paben|fi|3andkom|3ndkom|andkom|ma3kom|ma3ak|ma3k|jira|jiraa|jest|aveti|var mi|darid|ہے|ہیں|ملے گا|আছে|পাওয়া যাবে|عندكم|موجود|دارید')
i('help', 'help|hlp|halp|problem|issue|complaint|wrong|missing|late|refund|cancel|cancell|cancle|human|real person|staff|call me|speak to someone|madad|masla|shikayat|somossa|sahajjo|musaada|musa3ada|mushkila|caawin|pomoc|ajutor|yardim|yardım|مدد|مسئلہ|শিকায়েত|সাহায্য|سمسیا|مساعدة|مشكلة')
i('greet', 'hi|hello|hey|hiya|helo|salam|salaam|slm|slam|aoa|asalam|assalam|assalamualaikum|asalamualaikum|salam alaikum|wa alaikum|as salamu alaykum|asc|salamz|marhaba|ahlan|haye|nomoshkar|adaab|السلام علیکم|سلام|সালাম|আসসালামু আলাইকুম|مرحبا')
i('thanks', 'thanks|thank you|thx|thnx|ty|tnx|cheers|ta|shukriya|shukria|shukriyah|jazakallah|jzk|jazakallah khair|jazak allah|dhonnobad|shukran|mahadsanid|dziekuje|dziękuję|multumesc|mulțumesc|tesekkurler|teşekkürler|merci|mersi|شکریہ|ধন্যবাদ|شكرا|جزاک اللہ')
i('recipe', 'recipe|recepie|recipie|resipe|how to make|how do i make|how to cook|make|making|cook|cooking|banana|banani|banana hai|bananay|banane|pakana|ranna|rannar|rannabanna|tabkh|tabakh|tabkha|karin|przepis|reteta|rețetă|tarif|ترکیب|ریسیپی|রেসিপি|রান্না|وصفة|طبخ')
i('reorder', 'same again|same as last time|same as before|usual|the usual|my usual|repeat|repeat order|reorder|re order|again|wohi|wahi|wohi wala|pichla|pichli baar|aager moto|abar|abaro|nafs|nafs altalab|isti|ہی|وہی|পুনরায়|আগের মতো|نفس')
# --- time words
def w(c, s): T[c] = {'kind': 'time', 'v': L(s)}
w('today', 'today|tday|2day|tdy|todai|aaj|aj|aajj|ajke|aaj ke|aajke|alyom|al yom|al yawm|alyoum|elyoum|maanta|dzis|dzisiaj|azi|astazi|bugun|bugün|emruz|آج|আজ|আজকে|اليوم|امروز')
w('tomorrow', 'tomorrow|tomoro|tomorow|tommorow|tommorrow|tomorrw|tomorro|tomrw|tmrw|tmr|tmrrw|2moro|2morrow|2mrw|2mro|tmoz|tomoz|kal|kaal|kl|kalke|kal ke|aagami kal|bukra|bokra|bukrah|ghadan|berri|jutro|maine|mâine|yarin|yarın|farda|کل|আগামীকাল|কাল|কালকে|بكرة|غدا|فردا')
w('tonight', 'tonight|tonite|2nite|2night|aaj raat|aj raat|ajke raat|ajke rate|alleila|al layla|caawa|dzis wieczorem|diseara|bu aksam|emshab|آج رات|আজ রাতে|الليلة|امشب')
w('friday', 'friday|fri|fryday|firday|jummah|jumma|jumah|juma|jumuah|jumu3a|jumaa|shukrobar|jummabar|jimce|piatek|piątek|vineri|cuma|jome|جمعہ|জুমা|শুক্রবার|الجمعة|جمعه')
w('weekend', 'weekend|wknd|wkend|saturday|sat|sunday|sun|hafta|itwar|shanivar|shonibar|robibar|sabt|ahad|سنیچر|اتوار|শনিবার|রবিবার|السبت|الأحد')
w('morning', 'morning|mrng|morn|am|subah|subha|subh|sobah|shokal|sokal|sabah|saba7|subax|rano|dimineata|sabah|صبح|সকাল|صباح')
w('evening', 'evening|eve|pm|after work|shaam|sham|sharm|bikel|bikal|shondha|sandhya|masa|masaa|fiidkii|wieczor|seara|aksam|akşam|شام|বিকেল|সন্ধ্যা|مساء')
# --- units and numbers
U = {
 'kg': 'kg|kgs|kilo|kilos|killo|killos|kilogram|kilograms|kilogramme|kelo|keelo|k.g|kilogr|kilu|kilo gram|کلو|কেজি|كيلو',
 'g': 'g|gm|gms|gr|gram|grams|gramme|grammes|گرام|গ্রাম|غرام',
 'lb': 'lb|lbs|pound|pounds|pond',
 'piece': 'pc|pcs|piece|pieces|peice|peices|pices|psc|nos|daane|ta|ti|piece wala|عدد|টা|টি|پیس',
 'box': 'box|boxes|bx|case|cases|carton|cartons|peti|petti|dabba|dabbe|pack|packs|packet|packets|pkt|bag|bags|sack|کارٹن|ڈبہ|پیٹی|বক্স|كرتون',
 'dozen': 'dozen|dozens|dzn|doz|darjan|darzan|dorjon|درجن|ডজন',
}
NUM = {
 0.5: 'half|haf|hlf|aadha|adha|aada|adhaa|addha|ardha|aadhaa|nisf|nus|pol|pół|jumatate|yarim|yarım|nim|آدھا|آدھی|আধা|নিস্ফ|نصف|نیم',
 0.25: 'quarter|qtr|pao|pau|paav|powa|rub3|ربع|پاؤ|পোয়া',
 0.75: 'pona|paune|pauna|تین پاؤ',
 1.5: 'one and a half|1 and a half|derh|dedh|deedh|deyrh|dher|dedh kilo|dairh|der kg|দেড়|ڈیڑھ',
 2.5: 'two and a half|dhai|dhaai|arai|adhai|adai|arhai|aarai|aarhai|আড়াই|اڑھائی|ڈھائی',
 1: 'one|a|an|ek|aik|ik|ekta|wahid|wa7ed|kow|jeden|jedna|unu|bir|yek|ایک|এক|একটা|واحد',
 2: 'two|to|do|dou|dui|duita|ithnain|itnain|tnain|ithnen|laba|dwa|dwie|doi|iki|دو|দুই|দুইটা|اثنين',
 3: 'three|teen|tin|tinta|thalatha|talata|tlata|saddex|trzy|trei|uc|üç|تین|তিন|ثلاثة',
 4: 'four|char|chaar|charta|arba3a|arbaa|afar|cztery|patru|dort|dört|chahar|چار|চার|أربعة',
 5: 'five|panch|paanch|pach|pacht|khamsa|5amsa|shan|piec|pięć|cinci|bes|beş|panj|پانچ|পাঁচ|خمسة',
 6: 'six|che|chay|chhe|chhay|choy|sitta|sita|lix|szesc|sase|alti|altı|shesh|چھ|ছয়|ستة',
 8: 'eight|aath|ath|aat|thamania|siddeed|osiem|opt|sekiz|hasht|آٹھ|আট|ثمانية',
 10: 'ten|das|dus|dosh|ashara|3ashara|toban|dziesiec|zece|dah|دس|দশ|عشرة',
 12: 'twelve|barah|bara|baro|ithna3ash|درجن',
 20: 'twenty|bees|bis|bish|ishreen|3ishreen|labaatan|بیس|বিশ|عشرين',
}
slang = {
 'pls':'please','plz':'please','plss':'please','pleez':'please','u':'you','bht':'very','bohut':'very','bohot':'very','bahut':'very','boht':'very','bhot':'very','bohat':'very','very':'','ur':'your','r':'are','yh':'yes','ye':'yes','ya':'yes','yeh':'yes','k':'ok','kk':'ok','okk':'ok','wat':'what','wot':'what','wht':'what','hw':'how','thnks':'thanks','b4':'before','gr8':'great','asap':'asap','w':'with','w/':'with','abt':'about','bc':'because','cuz':'because','coz':'because','tho':'though','bruv':'','bro':'','innit':'','mate':'','bhai':'','bhaiya':'','bhaijaan':'','bhaijan':'','yaar':'','yar':'','ji':'','jee':'','sir':'','boss':'','akhi':'','brother':'','sis':'','apa':'','baji':'','vai':'','bhai saab':'','dada':'',
}
adj = {
 'q':'wa','w':'qeas','e':'wrsd','r':'etdf','t':'ryfg','y':'tugh','u':'yihj','i':'uojk','o':'ipkl','p':'ol',
 'a':'qwsz','s':'awedxz','d':'serfcx','f':'drtgvc','g':'ftyhbv','h':'gyujnb','j':'huikmn','k':'jiolm','l':'kop',
 'z':'asx','x':'zsdc','c':'xdfv','v':'cfgb','b':'vghn','n':'bhjm','m':'njk'}
# sounds people swap when spelling by ear (any language romanised into English letters)
sound_pairs = ['v w','z s','z j','c k','q k','k g','i e','i y','e y','a e','o u','u a','f p','d t','b p','x z','x s','j g','ee i','oo u','ph f','kh k','gh g','sh s','th t','dh d','bh b','ch c']
cat = [
 ('whole-chicken','Whole chicken','chicken',[['whole']]),
 ('breast','Chicken breast fillets','chicken',[['breast','boneless']]),
 ('thigh','Boneless chicken thigh','chicken',[['thigh','boneless']]),
 ('wings','Chicken wings','chicken',[['wings']]),
 ('drums','Chicken drumsticks','chicken',[['drumstick']]),
 ('chicken-mince','Chicken mince','chicken',[['mince']]),
 ('lamb-chops','Lamb chops','lamb',[['chops']]),
 ('lamb-leg','Leg of lamb','lamb',[['lambleg']]),
 ('lamb-boti','Lamb boti (boneless diced)','lamb',[['boneless']]),
 ('mutton','Mutton, bone-in curry cut','mutton',[['bonein','mutton','curry']]),
 ('lamb-mince','Lamb mince (qeema)','lamb',[['mince']]),
 ('seekh','Seekh kebabs','lamb',[['seekh']]),
 ('paya','Lamb paya (trotters)','lamb',[['paya']]),
 ('beef-mince','Beef mince','beef',[['mince']]),
 ('beef-boti','Beef boti (diced)','beef',[['boneless']]),
 ('beef-shin','Beef shin (nalli)','beef',[['shin']]),
 ('ribeye','Ribeye steak','beef',[['ribeye']]),
 ('burgers','Beef burgers','beef',[['burger']]),
 ('peri-wings','Peri-peri wings','chicken',[['peri'],['wings']]),
 ('tikka','Chicken tikka','chicken',[['tikka']]),
 ('peri-butterfly','Peri butterfly breast','chicken',[['butterfly']]),
 ('tandoori-legs','Tandoori chicken legs','chicken',[['tandoori']]),
 ('fries','Fries','',[['fries']]),
 ('nuggets','Chicken nuggets','chicken',[['nuggets']]),
 ('hot-wings','Hot & crispy wings','chicken',[['hotwings']]),
 ('rice-5','Basmati rice 5kg','',[['rice']]),
 ('biryani-masala','Biryani masala','',[['biryani'],['masala']]),
 ('karahi-masala','Karahi masala','',[['karahi'],['masala']]),
 ('nihari-masala','Nihari masala','',[['nihari'],['masala']]),
 ('onions','Onions','',[['onion']]),
 ('ginger','Ginger & garlic paste','',[['ginger']]),
 ('yoghurt','Yoghurt','',[['yoghurt']]),
 ('naan','Naan breads','',[['naan']]),
 ('dates','Dates','',[['dates']]),
 ('cola','Cola cans','',[['cola']]),
 ('breading','Breading mix','',[['breading']]),
 ('doner','Doner cone','',[['doner']]),
 ('sauces','Sauces','',[['sauce']]),
]
# small tie-breakers: what a Luton customer usually means by a bare word (qeema, boti, wings)
PRIOR = {'lamb-mince': 0.02, 'lamb-boti': 0.02, 'beef-mince': 0.01, 'wings': 0.01}
dishes = {
 'biryani': ['lamb-boti','rice-5','biryani-masala','onions','yoghurt','ginger'],
 'karahi': ['mutton','karahi-masala','ginger','onions'],
 'nihari': ['beef-shin','nihari-masala','ginger','naan'],
 'iftar': ['seekh','tikka','dates','cola','naan'],
 'curry': ['mutton','onions','ginger'],
}
out = {
 'version': 1,
 'note': 'Nasons understanding lexicon. Concepts with spelling variants across English, Roman Urdu/Pothwari/Punjabi, Banglish/Sylheti, Arabizi, Somali, Polish, Romanian, Turkish, Farsi and native scripts. Edit build_lexicon.py, then re-run it.',
 'terms': T,
 'units': {k: L(v) for k, v in U.items()},
 'numbers': {str(k): L(v) for k, v in NUM.items()},
 'slang': slang,
 'keyboard': {'layout': 'qwerty', 'adjacent': adj},
 'soundPairs': [p.split() for p in sound_pairs],
 'catalogue': [dict({'id': a, 'name': b, 'head': c, 'slots': d}, **({'prior': PRIOR[a]} if a in PRIOR else {})) for a, b, c, d in cat],
 'dishes': dishes,
}
json.dump(out, open('lexicon.json', 'w'), ensure_ascii=False, indent=1)
n = sum(len(v['v']) for v in T.values())
print('concepts', len(T), 'variants', n, 'products', len(cat))

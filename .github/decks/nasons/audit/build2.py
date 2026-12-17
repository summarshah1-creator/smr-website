import json
exec(open('head.py').read())
B.update({'fb':'a735fb07e21c91876bb8f50e36d8718d','gmaps':'cc8c08f6db42988ea99aeaf03ec06062','tkp':'cb7c7ed0a3da7d337daecd4ddccb3fd4','igp':'468ff2a4b8aad6f412670b87e8f1ca15'})
css=open('project/deck.css').read()
css+='''
.iss{padding:16px 0}
.iss .n{width:48px;height:48px;font-size:28px}
.iss p{font-size:29px;line-height:1.32}
.fband{position:absolute;left:0;right:0;bottom:0;height:200px;background:#0B3F1C;display:flex;align-items:center;gap:28px;padding:0 128px;box-sizing:border-box}
.fband .lab{display:flex;align-items:center;gap:14px;flex:none}
.fband .lab x-icon{width:56px;height:56px;color:#F4B9A9}
.fband .lab p{font-family:'Big Shoulders',sans-serif;font-weight:900;font-size:44px;text-transform:uppercase;color:#F4B9A9;line-height:1;width:150px}
.fband .ft2{font-size:31px;line-height:1.3;color:#F2EDE3;width:1000px}
.phone{position:absolute;right:150px;top:792px;width:270px;height:auto;filter:none}
.rise{animation:rise .9s cubic-bezier(.2,.8,.2,1) both .45s}
@keyframes rise{from{opacity:0;transform:translateY(260px)}to{opacity:1;transform:translateY(0)}}
.sc{padding:24px 28px}
.sc .hd{display:flex;align-items:center;gap:14px}
.sc .hd x-icon{width:44px;height:44px;color:#C2361C}
.sc.amb .hd x-icon{color:#8A5A12}
.sc .k{font-size:22px}
.sc h3{font-size:50px;margin:10px 0 6px}
.sc .v{font-size:34px}
.sc p{font-size:25px}
.stack{display:flex;flex-direction:column;gap:10px;margin-top:22px;width:1050px}
.srow{display:flex;gap:30px;align-items:baseline;border-top:3px solid #17150F;padding-top:14px}
.srow .big{font-size:72px;width:400px;flex:none}
.srow .t{font-size:27px}
.ph3{display:grid;grid-template-columns:repeat(3,1fr);gap:40px;margin-top:44px;width:1664px}
.pc{background:#FBF8F1;border-top:10px solid #0B3F1C;padding:26px 30px 30px}
.pc x-icon{width:64px;height:64px;color:#C2361C}
.pc h3{font-size:56px;margin:14px 0 10px}
.pc p{font-size:28px;line-height:1.38;color:#4A463E}
.need{display:flex;flex-wrap:wrap;gap:14px;margin-top:36px;width:1664px}
.need p{background:#0B3F1C;color:#F2EDE3;font-size:26px;font-weight:700;padding:10px 22px;border-radius:30px}
.chips{display:flex;flex-wrap:wrap;gap:14px;margin-top:14px}
.chips p{font-size:28px;font-weight:700;padding:10px 22px;border-radius:34px}
.pss{position:absolute;width:300px;height:auto;border-radius:40px;border:7px solid #17150F;box-shadow:0 24px 60px rgba(23,21,15,.3)}
.prow{position:absolute;left:0;right:0;top:905px;display:flex;justify-content:center;gap:40px}
.prow img{width:250px;height:auto}
'''
css=css.replace('table.vs td{font-size:22px','table.vs td{font-size:26px').replace("table.vs th{font-family:'DM Mono',monospace;font-weight:500;font-size:21px","table.vs th{font-family:'DM Mono',monospace;font-weight:500;font-size:24px")
open('project/deck.css','w').write(css)

S=[]
def add(id,h): S.append((id,h))
TOT={'A':3,'B':7,'C':2,'D':3}; cnt={k:0 for k in TOT}
def bar(L,n,t):
    cnt[L]+=1
    return f'<div class="sbar"><span class="sn" style="padding:0 14px 0 56px">{n}</span><span class="st" style="padding:0 30px 0 4px">{t}</span><span class="spg" style="padding:0 0 0 22px">{cnt[L]} / {TOT[L]}</span></div><img class="nwm" src="{u("word")}" alt="Nasons">'
def shot(k,url,alt,style,cls='pop'):
    return f'<div class="shot {cls}" style="position:absolute;{style}"><div class="bbar"><i></i><i></i><i></i><span>{url}</span></div><img src="{u(k)}" alt="{alt}"></div>'
def issues(items): return ''.join(f'<div class="iss"><span class="n">{i}</span><p>{t}</p></div>' for i,t in enumerate(items,1))
def band(t,phone=None,alt=''):
    h=f'<div class="fband"><div class="lab"><x-icon name="CheckCircle"></x-icon><p>Our fix</p></div><p class="ft2">{t}</p></div>'
    return h
def page(id,L,n,t,cls,eb,h2,items,fix,shots,phone,palt,hw=1664):
    b=band(fix,phone,palt) if fix else ''
    add(id,f'''<section id="{id}" class="{cls} pg">{bar(L,n,t)}
<p class="eb fadeup">{eb}</p>
<h2 class="fadeup d1" style="width:{hw}px">{h2}</h2>
<div class="fadeup d2" style="width:{760 if 'right:300px' in shots else 820}px;margin-top:20px">{issues(items)}</div>
{shots}{b}</section>''')
ONE=lambda k,url,alt:shot(k,url,alt,'right:128px;top:330px;width:800px;transform:rotate(1deg)')
TWO=lambda a,ua,aa,b,ub,ab:shot(a,ua,aa,'right:128px;top:310px;width:720px;transform:rotate(1.2deg)')+shot(b,ub,ab,'right:300px;top:510px;width:640px;transform:rotate(-1.5deg)')

add('cover',f'''<section id="cover" class="g" style="background:#0B3F1C">
<div class="lock fadeup"><img src="{u('logo')}" alt="Nasons Farm Fresh" style="height:150px;width:auto"><span class="x">×</span><img src="{u('smr')}" alt="SMR Digital" style="width:330px;height:65px;object-fit:contain"></div>
<p class="eb fadeup d1" style="margin-top:40px">Online presence audit · December 2026</p>
<h1 class="fadeup d2" style="font-size:116px;width:1664px">How Nasons looks online today.<br><span class="red">And what it’s costing.</span></h1>
<p class="lead fadeup d3" style="width:1100px">We searched for Nasons the way a new customer would, then used the website as a logged-in trade customer, from the home page to the final checkout step. This is what we found, with a screenshot of each problem and how we fix it.</p>
<p class="fadeup d3" style="font-family:'DM Mono',monospace;font-size:24px;color:#9FB59A;margin-top:30px;width:1100px">Checked 17 December 2026 on desktop, in Luton. A test basket was made; no order was placed.</p>
</section>''')

cards=[('Search','Google search','Hard to find','Not on page one','Missing from every “halal butcher / wholesaler Luton” search we ran.',''),
('Users','Name &amp; details','Mixed messages','3 names, 2 sets of hours','Google, Facebook, Instagram and the site all disagree.',''),
('Warning','Website','Template left in','Broken links, empty pages','Empty policies, a missing FAQ, Shopify’s own social links.',''),
('Lock','Ordering','Surprises at checkout','Blocked at the last step','A hidden minimum order and no card payment.',''),
('Chat','Social media','Switched off','0 Instagram posts','Instagram links to an expired website. No TikTok.',''),
('Lightbulb','AI assistants','Nothing to read','No words for AI to quote','The site barely says what Nasons sells, where or when.',' amb')]
add('summary',f'''<section id="summary" class="pg">
<p class="eb fadeup">The short version</p>
<h2 class="fadeup d1" style="width:1664px">Strong business, weak shop window.</h2>
<div class="score fadeup d2">{''.join(f'<div class="sc{c}"><div class="hd"><x-icon name="{i}"></x-icon><p class="k">{k}</p></div><h3>{h}</h3><p class="v">{v}</p><p>{p}</p></div>' for i,k,h,v,p,c in cards)}</div>
</section>''')

def div(id,num,title,lead,items,bg,pics=''):
    add(id,f'''<section id="{id}" class="g" style="background:{bg};padding-top:150px">
<p style="position:absolute;right:90px;top:10px;font-family:'Big Shoulders',sans-serif;font-weight:900;font-size:620px;line-height:1;color:rgba(242,237,227,.07)">{num}</p>
<p class="eb fadeup" style="position:relative">Part {num} of 04</p>
<h1 class="fadeup d1" style="position:relative;font-size:140px;width:900px">{title}</h1>
<p class="lead fadeup d2" style="position:relative;width:820px;font-size:34px">{lead}</p>
<div class="fadeup d3" style="position:relative;margin-top:36px;width:760px">{''.join(f'<p style="font-size:30px;line-height:1.3;padding:12px 0;border-top:1px solid rgba(242,237,227,.25)">{x}</p>' for x in items)}</div>
{pics}</section>''')
DSHOT=lambda k,url,alt:shot(k,url,alt,'right:110px;top:330px;width:860px;transform:rotate(-2deg)')
div('div-a','01','Found online?','When someone in Luton searches for halal meat or a supplier, does Nasons show up, and does it look like one business?',['Google search','Google profile and the three names','AI assistants like ChatGPT'],'#1F7A3A',DSHOT('google','google.com','Google results for halal butcher Luton'))

page('search','A','01','Found online','sa','Google search','Searching Luton, Nasons isn’t there.',[
'<b>Not on page one</b> for “halal butcher luton”, “halal chicken wholesaler luton”, “halal meat wholesale luton” or “halal chicken supplier takeaways luton”.',
'Competitors are: <b>Al Halal 4U, Al Halal Meats, MS Foods, A&amp;S Halal Poultry, Medina, Luton Halal Meat Centre, Tayyab</b>.',
'Nasons only appears when someone types its name.'],
'One name everywhere and a page for every product and every town we deliver to, written in the words people actually search.',
ONE('google','google.com/search?q=halal+butcher+luton','Google results for halal butcher Luton, with no Nasons'),'p_home','The new Nasons site home screen')

page('names','A','01','Found online','sa','Google profile and reviews','Few reviews, mixed details, one dead link.',[
'Online as <b>“Nasons Farm Fresh”</b> and <b>“Nasons Poultry Suppliers”</b>, with two different logos.',
'Only <b>10 Google reviews at 4.2 stars</b>. The top halal butcher in Luton has 113 at 4.7. Google also says <b>“Closes 16:30”</b> while the website says 10pm.',
'Instagram, Facebook and the contact email use <b>nasonsonline.com</b>, which shows “Website Expired”.'],
'One name, address and set of hours on Google, Facebook, Instagram, Apple Maps and the site, and every review answered within a day.',
shot('expired','nasonsonline.com','nasonsonline.com showing Website Expired','right:470px;top:470px;width:480px;transform:rotate(-2deg)')+f'<img class="pss rise" src="{u("gmaps")}" alt="Google Maps listing for Nasons Farm Fresh: 4.2 stars from 10 reviews, food products supplier, closes 16:30" style="right:128px;top:200px;transform:rotate(2deg)">',None,'',hw=1000)

add('ai',f'''<section id="ai" class="sa pg">{bar('A','01','Found online')}
<p class="eb fadeup">AI assistants</p>
<h2 class="fadeup d1" style="width:1150px">ChatGPT can only recommend what’s written.</h2>
<div class="stack fadeup d2">
<div class="srow"><p class="big">0</p><p class="t">words in the home page’s main heading, the first thing search engines and AI read.</p></div>
<div class="srow"><p class="big">“Nasons”</p><p class="t">is the whole description Google and apps get. Nothing about halal, chicken, Luton or wholesale.</p></div>
<div class="srow"><p class="big">None</p><p class="t">of the basics on the site: halal certifier, delivery areas, minimum order, trade sign-up.</p></div>
</div>
<img class="rise" src="{u('aichat')}" alt="Mock-up of an AI assistant recommending Nasons" style="position:absolute;right:170px;top:180px;width:420px;height:auto">
{band('Every page says, in plain words, what Nasons sells, where it delivers, when it’s open and who certifies it, plus a summary written for AI tools.')}</section>''')

div('div-b','02','The website','We used nasonsfarmfresh.com as a logged-in trade customer: browsing, a product, the basket, checkout, help and contact.',['First impression','Products and the shop','Basket and checkout','Policies, help and contact'],'#C2361C',DSHOT('home','nasonsfarmfresh.com','The current Nasons home page'))
W=('sb','The website')
page('first','B','02',W[1],W[0],'First impression','The first screen sells rice, not chicken.',[
'The big banner is a <b>basmati rice offer</b>. Fresh halal chicken, the core business, isn’t mentioned on the first screen.',
'<b>No hours, delivery, minimum order or halal certificate</b> anywhere on the home page.'],
'The first screen says who Nasons is and what to do next: shop the counter, or order for your kitchen.',
ONE('home','nasonsfarmfresh.com','Home page with a rice banner and two logos'),'p_home','The new Nasons home screen')
page('blank','B','02',W[1],W[0],'Loading','Products appear as empty grey boxes.',[
'The “Featured” row loads as <b>faded, empty cards</b> while you scroll.',
'On product pages, <b>“Related Products” is four blank boxes</b> until pictures arrive.',
'To a new customer, the site <b>looks broken</b> before they’ve seen a single price.'],
'Pages that load instantly on a phone, with pictures sized for the screen and nothing loaded twice.',
TWO('feat','nasonsfarmfresh.com','Featured products loading as one faded empty card','related','nasonsfarmfresh.com/products/chicken-strips','Related products showing four blank boxes'),'p_shop','The new Nasons shop screen')
page('shop','B','02',W[1],W[0],'The shop','You can’t tell what you’re buying.',[
'Photos are often <b>plain boxes and tubs</b>: 10kg and 18kg doner look the same.',
'Insider names: <b>“McCain 3/8”, “AJ Mild”, “SFC Breading”</b>. Descriptions repeat the name.',
'Prices only show <b>after logging in</b>, with no clear way to apply for a trade account.'],
'We check every product photo and replace the ones that are wrong or unclear with accurate, real photos, plus clear names, pack sizes and price per kg.',
TWO('coll','nasonsfarmfresh.com/collections/all','Product list with identical box photos','coll2','nasonsfarmfresh.com/collections/all','More products with box photos'),'p_product','The new Nasons product page')
page('fake','B','02',W[1],W[0],'Product pages','The “sold” counters aren’t real.',[
'Chicken Strips said <b>“7 sold in last 17 hours”</b>, then <b>12 in 25 hours</b> on a reload.',
'McCain fries said <b>8 in 17 hours</b>. A template widget is making the numbers up.',
'Fake urgency can break <b>UK consumer protection rules</b>, and trade buyers notice.'],
'',
TWO('strips','nasonsfarmfresh.com/products/chicken-strips','Chicken Strips page showing 7 sold in last 17 hours','mccain','nasonsfarmfresh.com/products/mccain-3-8','McCain page showing 8 sold in last 17 hours'),'p_offers','The new Nasons offers screen')
page('checkout','B','02',W[1],W[0],'Basket and checkout','Blocked at the very last step.',[
'The basket panel opens saying <b>“0 items”</b> with a spinner.',
'A £13.50 basket is refused at checkout: <b>“do not meet price or weight requirements”</b>. The minimum isn’t shown before.',
'The only way to pay is <b>“Pay on account”</b>. No card, Apple Pay or Google Pay.'],
'The minimum shown as you shop, and every way to pay: trade account, card, Apple Pay, Google Pay, PayPal, Klarna and Clearpay (pay in 3, interest-free).',
TWO('cart','nasonsfarmfresh.com','Basket panel showing 0 items while loading','cerr','nasonsfarmfresh.com/checkouts','Checkout refusing the order'),'p_checkout','The new Nasons checkout')
page('policies','B','02',W[1],W[0],'Policies and help','The help pages are empty.',[
'<b>Privacy, Terms, Shipping and Refund</b> pages are blank. A privacy notice is a UK GDPR requirement.',
'<b>FAQ</b> opens a 404 page. <b>Track Order</b> goes nowhere.',
'<b>No delivery information</b> anywhere, so customers can’t tell if Nasons delivers to them.'],
'Real policies, a FAQ for the questions customers ring about, live chat and order updates by text.',
TWO('ship','nasonsfarmfresh.com/pages/shipping-policy','Blank shipping policy page','faq','nasonsfarmfresh.com/pages/faq','FAQ link opening a 404 page'),'p_chat','The new Nasons live chat')
page('contact','B','02',W[1],W[0],'Contact','Hard to reach, with the wrong details.',[
'Template text left in: <b>“pop in for a cup of fresh tea and a cookie”</b>.',
'The email is on <b>nasonsonline.com</b>, the expired domain. Hours don’t match Google.',
'Facebook and Instagram icons link to <b>Shopify’s own pages</b>, not Nasons’.'],
'WhatsApp, call and directions one tap away on every page, with details that match Google exactly.',
ONE('contact','nasonsfarmfresh.com/pages/contact','Contact page with template text and the old email'),'p_chat','The new Nasons live chat')

div('div-c','03','Social media','Where customers look before they visit or call.',['Instagram and TikTok','Facebook'],'#17150F',
 f'<img class="pss rise" src="{u("igp")}" alt="Nasons Farm Fresh Instagram with 0 posts" style="right:420px;top:250px;transform:rotate(-4deg)"><img class="pss rise" src="{u("fb")}" alt="Nasons Poultry Suppliers Facebook page" style="right:130px;top:200px;transform:rotate(3deg)">')
SOCP=lambda a,aa,b,ba: f'<img class="pss rise" src="{u(a)}" alt="{aa}" style="right:470px;top:230px;transform:rotate(-3deg)"><img class="pss rise" src="{u(b)}" alt="{ba}" style="right:140px;top:200px;transform:rotate(3deg)">'
add('social',f'''<section id="social" class="ssoc pg">{bar('C','03','Social media')}
<p class="eb fadeup">Instagram and TikTok</p>
<h2 class="fadeup d1" style="width:1000px">40 years of trust, and no posts to show for it.</h2>
<div class="fadeup d2" style="width:900px;margin-top:20px">{issues([
'Instagram <b>@nasonsfarmfresh</b> has <b>0 posts and 59 followers</b>, and its link goes to the expired website.',
'With nothing to show, Instagram fills the page with <b>other Luton businesses</b> to follow instead.',
'<b>No TikTok</b>. Searching “Nasons farm fresh” shows SONS Farm Fresh, FreshX and other brands.'])}</div>
{SOCP('igp','Nasons Farm Fresh Instagram with 0 posts and No posts yet','tkp','TikTok search for Nasons farm fresh showing other brands')}
{band('One handle on every app, a monthly plan of posts, reels and stories, and a shoot at the counter and cutting room to fill it.')}</section>''')
add('facebook',f'''<section id="facebook" class="ssoc pg">{bar('C','03','Social media')}
<p class="eb fadeup">Facebook</p>
<h2 class="fadeup d1" style="width:1000px">Old name, old logo, old address.</h2>
<div class="fadeup d2" style="width:900px;margin-top:20px">{issues([
'Runs as <b>“Nasons Poultry Suppliers”</b> with the <b>old NPS Poultry logo</b>. It looks like a different company.',
'Old address <b>3 Cosgrove Way, LU1 1XL</b> and a link to a dead website. Customers could think <b>Nasons has closed down</b> or go to the wrong place.',
'The good news: <b>846 followers</b> and <b>100% recommend from 15 reviews</b>, but only 13 posts.'])}</div>
{SOCP('fb','Nasons Poultry Suppliers Facebook page with the old logo and Cosgrove Way address','igp','Nasons Farm Fresh Instagram with a different logo')}
{band('Bring the Facebook page into the new brand: same name, logo, address and link, and post to it with Instagram so those 846 followers see Nasons every week.')}</section>''')

div('div-d','04','How we fix it','Every problem in this audit has an answer in the new site, app and marketing plan.',['Problem by problem','Found for every search, in every town','The first 30 days'],'#0B3F1C',
 f'<img class="rise" src="{u("laptop")}" alt="The new Nasons trade portal on a laptop" style="position:absolute;right:120px;top:300px;width:820px;height:auto"><img class="rise" src="{u("p_home")}" alt="The new Nasons home screen" style="position:absolute;right:780px;top:560px;width:250px;height:auto">')

rows=[('Search','Not on page one','A page for every product and every town the vans reach'),
('Name &amp; details','3 names, 2 sets of hours','One name and matching details everywhere'),
('First screen','Rice banner, two logos','Retail and trade choices up front'),
('Products','Box photos, insider names','Accurate photos where needed, clear names and pack sizes'),
('“Sold” counters','Made-up numbers','Real stock and real reviews only'),
('Checkout','Hidden minimum, account-only','Minimum shown; account, card, Apple Pay, Google Pay, PayPal, Klarna, Clearpay'),
('Help','Empty policies, FAQ 404','Real policies, FAQ, live chat'),
('Social','0 posts, no TikTok','A posting plan and a content shoot'),
('AI assistants','Nothing to read','Plain-English pages and an AI summary')]
add('vs',f'''<section id="vs" class="sd pg">{bar('D','04','How we fix it')}
<p class="eb fadeup">Problem by problem</p>
<h2 class="fadeup d1" style="width:1664px">Every issue, covered.</h2>
<table class="vs fadeup d2"><tr><th>Area</th><th>Today</th><th>With SMR Digital</th></tr>
{''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>' for a,b,c in rows)}</table></section>''')

terms=['halal butcher','halal meat','halal chicken','meat wholesale','chicken wholesale','halal meat wholesaler','halal chicken supplier','takeaway supplier','marinated chicken wholesale']
local=['Luton','Dunstable','Houghton Regis','Harpenden','St Albans','Hitchin','Stevenage','Bedford','Milton Keynes']
uk=['Manchester','Bradford','Plymouth','+ every town on the van routes']
chip=lambda t,bg,c:f'<p style="background:{bg};color:{c}">{t}</p>'
add('everywhere',f'''<section id="everywhere" class="sd pg">{bar('D','04','How we fix it')}
<p class="eb fadeup">Found for every search</p>
<h2 class="fadeup d1" style="width:1664px">Every search, wherever the vans go.</h2>
<p class="lead fadeup d2" style="width:1150px;margin-top:16px">The counter wins Luton. Wholesale gets found by kitchens searching for a supplier anywhere Nasons delivers, across the country.</p>
<div style="width:1180px">
<p class="tl fadeup d2" style="margin-top:22px;width:auto">What people type</p>
<div class="chips fadeup d3">{''.join(chip(t,'#0B3F1C','#F2EDE3') for t in terms)}</div>
<p class="tl fadeup d3" style="margin-top:18px;width:auto">Luton and nearby</p>
<div class="chips fadeup d4">{''.join(chip(t,'#F4B9A9','#17150F') for t in local)}</div>
<p class="tl fadeup d4" style="margin-top:18px;width:auto">Across the UK, wherever the vans go</p>
<div class="chips fadeup d4">{''.join(chip(t,'#C2361C','#F2EDE3') for t in uk)}</div>
<p class="t fadeup d4" style="margin-top:18px;font-size:27px">“Chicken wholesale Bradford” lands on a real Nasons page with Bradford delivery days, minimum order and trade sign-up.</p></div>
<img class="rise" src="{u('maps')}" alt="Mock-up of Nasons showing in Google Maps" style="position:absolute;right:150px;top:330px;width:360px;height:auto">
<aside>The national list follows Nasons’ real van routes; Manchester, Bradford and Plymouth are examples.</aside></section>''')

add('next',f'''<section id="next" class="sd pg">{bar('D','04','How we fix it')}
<p class="eb fadeup">The first 30 days</p>
<h2 class="fadeup d1" style="width:1664px">Quick wins first, then the new site.</h2>
<div class="ph3 fadeup d2">
<div class="pc"><x-icon name="Wrench"></x-icon><h3>Week 1</h3><p>Fix the Google profile: one name, real hours, the right category, photos, every review answered. Point Instagram at the right site.</p></div>
<div class="pc"><x-icon name="Globe"></x-icon><h3>Weeks 2–3</h3><p>Launch the new site and app: real policies, clear products, minimum order shown, card payments. Redirect every old link.</p></div>
<div class="pc"><x-icon name="Star"></x-icon><h3>Week 4</h3><p>Content shoot, first posts on Instagram, TikTok and Facebook, town pages live, and a review drive with trade customers.</p></div>
</div>
<p class="tl fadeup d3" style="margin-top:40px;width:auto">What we need from Nasons</p>
<div class="need fadeup d3"><p>Opening hours</p><p>Delivery areas and days</p><p>Minimum order</p><p>Halal certificate</p><p>Google, Facebook and Instagram logins</p></div>
</section>''')

add('close',f'''<section id="close" class="g" style="background:#0B3F1C">
<div class="lock fadeup"><img src="{u('logo')}" alt="Nasons Farm Fresh" style="height:130px;width:auto"><span class="x">×</span><img src="{u('smr')}" alt="SMR Digital" style="width:330px;height:65px;object-fit:contain"></div>
<h1 class="fadeup d1" style="margin-top:60px;font-size:118px;width:1664px">The business is already great.<br><span class="red">Let’s make sure Luton sees it.</span></h1>
<p class="lead fadeup d2" style="width:1100px">Summar Shah · SMR Digital · 07931 814538 · summar@smrgraphics.co.uk</p>
<img class="rise" src="{u('laptop')}" alt="The new Nasons trade portal" style="position:absolute;right:120px;top:600px;width:760px;height:auto"><img class="rise" src="{u('p_home')}" alt="The new Nasons home screen" style="position:absolute;right:760px;top:700px;width:230px;height:auto">
</section>''')

import re
WG='35c16cb6e095a3755f64b74f7eeabc4e'; WW='766c92c9a8c69b94f08228b04eb85581'
def wm(i,h):
    dark=' class="g"' in h.split('>')[0]
    if dark: st,src='left:-220px;bottom:-260px;width:820px;opacity:.07',WW
    elif 'fband' in h: st,src='left:-170px;top:520px;width:560px;opacity:.06',WG
    else: st,src='right:-170px;bottom:-190px;width:760px;opacity:.07',WG
    img=f'<img src="/_blob/{src}" alt="" style="position:absolute;{st};height:auto">'
    return re.sub(r'(<section[^>]*>)',lambda m:m.group(1)+img,h,count=1)
S=[(i,wm(i,h)) for i,h in S]
order=[i for i,_ in S]
for i,h in S: open(f'project/slides/{i}.html','w').write(h.strip()+'\n')
idx=json.load(open('project/deck.json')); assert idx['order']==order, (idx['order'],order)
print(cnt)

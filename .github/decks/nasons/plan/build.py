import re, json, os, html
SRC='/home/claude/deck2/slides/'; OUT='/home/claude/deck3/project/'
B=lambda i:'/_blob/'+i
A=dict(
 cut_boti='f8ad2b37f9f4fd9ededcd63f1d066a65',cut_mince='fcd7a6a453d2426a866afa409c07b942',cut_dates='88794bbb58cccfb7efc06769f4e5a644',cut_drums='4505d54bad373c5780f459233e87fd15',cut_naan='e6d74541f425abff626f6459f6205f77',cut_ribeye='bc9e9138a93dfdf1ad1ff2d4973037e9',cut_tandoori='eccf497d92d6c7ba87882d82f91118e1',cut_thigh='2d8d02867ca05a9ed5186c6d8f2b1c95',cut_whole='ee55ff39acd8a42adacdd5cbd32d2024',
 L01='1a1f00690eccad7d824502bcedbb74de',L02='5b52e7ec92432145cb35131cec4b7e5c',L03='a548eeb12ba817bf530787f2f0511c82',L04='f93a2d20076782b32c4dc872356248a2',L05='19b63ba7e5a86144b25126c6210ed773',L06='398695abdb11bc8d06eee9a2375ae6fb',L07='e6633c0cf5fb2c0a9a8796529abf816a',L08='f6b5783c09ac79553eea885ea78ce81f',P3='123dea466c68f520f68802a958297260',
 grid_ongoing='17e3573dce11f30e81ac6b190a170d91',grid_pain='2f10444916641e82235736b57b5bab4f',laptop='336007423e20800eb9677e88543a576c',aichat='163fd66762ac545611db51b2638b506c',audit='41c631a1eb001cbaa91956b5788899b0',casestudy='e69f1394b0340b21c46f5cbc0f2fc0ca',
 mapscard='3567e6625c5851154ec2c51d44bb0373',phones='5b2546490a6a8674e7ea190adb5e21db',stories='c7bd8a1ade6255835aca29a862742858',testimonial='43ac42318f889bd9e87c33a5e32fa1f9',
 logo_dark='937a33b03deecb11008430ea7cabaf06',logo_light='b13514f8e0959d6c8cbf4d09dcaaed6e',word_dark='5c1a8f3d1f2511b5d473d35fbfbe9245',word_light='848476f06245a2b9e20bab45f8a952b7',
 ph_basket='29f012cacb053cfb1d72dde76aca02d4',ph_chat='2b09d19f643155e0fdcbdde1d96677f5',ph_checkout='dc71ee1cbe7c98de415a71bbe01133a4',ph_cook='7fdf08959122cfca5feb1fedcee52d46',ph_home='eade4b3dec9e5234b7581c731af7f5a8',ph_offers='790bfd7706ea2fd69ecb784ba3ff99a9',ph_product='aa0d2925dcbfebeb2ae6d4614afaf3e3',ph_shop='e9a6b8543295d9459f95af141491fb06',ph_signin='389e6eb878c085a29c6b622e70fb9144',ph_urdu_home='5a2e9a2bff252cda27f29f65ccf0d28e',ph_urdu_product='46d0f4c205cd43d2c2d8e92f5d7258d9',ph_trade='a3e3de98a22679395bc12563070dfbde',
 old_home='28ca282ba07996aad6adbfd910d645c6',old_google='4569a64bfabe32e0c3cb6abd2bd1ddf4',
 smr_dark='9bb1bb342dc88d033647f48ca034e22e',smr_light='8ba119f9f33a9d1e0e2496f7fff6bdc6',smr_photo='4ae357fbe03126222747040eef578aba',
)

def rd(n): return open(SRC+n+'.html').read()
SW={'23a31d6c':'L01','8fd53658':'L02','369be0ee':'L05','0ec6f209':'L06','7964c2c2':'L07','3663ea38':'L08','b8397119':'grid_ongoing','217e85ba':'grid_pain','c776f933':'stories','381bd81e':'phones','0863a465':'testimonial','8d06ec8f':'casestudy','862b3c06':'mapscard','bc843078':'aichat','5ebd25f8':'P3','ad6c291e':'audit'}
def swap(h):
    for p,k in SW.items(): h=re.sub(r'/_blob/'+p+r'[0-9a-f]+','/_blob/'+A[k],h)
    return h
OLD=('672d033c1830529eb9462ada6a6640c1','72e44238addb6bed3c11e0343ac6e2c5')

SECS=[
 dict(k='s1',n='01',t='Why now',bg='#F2EDE3',ac='#0B3F1C',af='#F2EDE3',dark=False,slides=['vision','goal','market','today','trade-reality','ramadan'],
  line='Luton shops, orders and searches differently now. Nasons has 40 years of trust, but it is hard to find online. That gap is the opportunity.'),
 dict(k='s2',n='02',t='The launch',bg='#F7E6DE',ac='#C2361C',af='#F2EDE3',dark=False,slides=['strategy','timeline','launch','partners','media','stunts'],
  line='One loud opening weekend for families, then a steady push that wins over Luton’s kitchens.'),
 dict(k='s3',n='03',t='The new brand',bg='#FBF8F1',ac='#14592A',af='#F2EDE3',dark=False,slides=['logo','logo-options','logo-ideas','creative'],
  line='Same rooster, sharper look. One logo, used the same way on every sign, post, pack and van.'),
 dict(k='s4',n='04',t='Always-on marketing',bg='#E9E1D2',ac='#17150F',af='#F2EDE3',dark=False,slides=['ongoing','social','posting','automated','content','testimonials','casestudies','paid'],
  line='After launch, Nasons stays in front of Luton every day: posts, stories, video, partners and a little paid push.'),
 dict(k='s5',n='05',t='Found on Google & AI',bg='#E4EEE1',ac='#1F7A3A',af='#F2EDE3',dark=False,slides=['google','found','reviews-why','reviews-market','reviews-plan','ai'],
  line='Whoever searches for halal meat, a butcher or a wholesaler, in Luton or a nearby town, sees Nasons first.'),
 dict(k='s6',n='06',t='Winning kitchens',bg='#F3EAD3',ac='#8A5A12',af='#F8F1E2',dark=False,slides=['trade-engine','price','painposts','kitchencheck','promise','franchise'],
  line='How a takeaway goes from a leaflet to a loyal account, and why it stays for more than price.'),
 dict(k='s7',n='07',t='The Nasons app',bg='#0B3F1C',ac='#F2EDE3',af='#0B3F1C',dark=True,slides=['platform-live','future-retail','future-trade','languages','livechat','signpay','oneofakind','benefits'],
  line='Built and live to preview: a shop for families and a trade portal for kitchens, in one app.'),
 dict(k='s8',n='08',t='A future idea',bg='#ECE8DF',ac='#4A463E',af='#F2EDE3',dark=False,slides=['future-emergency'],
  line='An idea for later, once the launch has settled: emergency stock after hours, for trade members only.'),
 dict(k='s9',n='09',t='Measure & next steps',bg='#F2EDE3',ac='#C2361C',af='#F2EDE3',dark=False,slides=['measure','next','together'],
  line='What we track every month, what we need from Nasons, and how we start.'),
]
DIVBG={'s1':'#0B3F1C','s2':'#C2361C','s3':'#FBF8F1','s4':'#17150F','s5':'#1F7A3A','s6':'#8A5A12','s7':'#062A12','s8':'#4A463E','s9':'#C2361C'}
def img(k,style,alt=''): return f'<img src="{B(A[k])}" alt="{alt}" style="position:absolute;{style}">'
SH='filter:drop-shadow(0 26px 40px rgba(0,0,0,.35))'
DIVG={
 's1':img('cut_whole',f'right:150px;bottom:-40px;width:620px;{SH}','Whole fresh chicken')+img('cut_drums',f'right:700px;bottom:-60px;width:420px;transform:rotate(-8deg);{SH}','Chicken drumsticks'),
 's2':img('L05',f'right:470px;bottom:-300px;width:420px;transform:rotate(-7deg);box-shadow:0 30px 60px rgba(0,0,0,.35)','Free chicken post')+img('L03',f'right:130px;bottom:-420px;width:330px;transform:rotate(6deg);box-shadow:0 30px 60px rgba(0,0,0,.35)','Countdown story'),
 's3':img('logo_light','right:150px;top:250px;width:640px','The new Nasons logo'),
 's4':img('L04','right:560px;bottom:-330px;width:360px;transform:rotate(-9deg);box-shadow:0 30px 60px rgba(0,0,0,.45)','Post')+img('L08','right:320px;bottom:-420px;width:330px;transform:rotate(2deg);box-shadow:0 30px 60px rgba(0,0,0,.45)','Reel cover')+img('L06','right:70px;bottom:-300px;width:340px;transform:rotate(10deg);box-shadow:0 30px 60px rgba(0,0,0,.45)','Post'),
 's5':img('mapscard','right:120px;bottom:-330px;width:560px','Google profile mock-up'),
 's6':img('grid_pain','right:40px;bottom:-300px;width:900px;transform:rotate(-3deg)','Trade posts')+img('cut_thigh',f'right:760px;bottom:-40px;width:360px;{SH}','Chicken thighs'),
 's7':img('ph_chat','right:880px;bottom:-420px;width:360px;transform:rotate(-6deg)','App chat')+img('ph_home','right:500px;bottom:-300px;width:380px','App home')+img('ph_product','right:120px;bottom:-400px;width:360px;transform:rotate(6deg)','App product page'),
 's8':img('cut_tandoori',f'right:160px;bottom:-30px;width:560px;{SH}','Tandoori legs')+img('cut_whole',f'right:680px;bottom:-70px;width:440px;transform:rotate(8deg);{SH}','Whole chicken'),
 's9':img('cut_whole',f'right:170px;bottom:-40px;width:560px;{SH}','Whole chicken')+img('cut_naan',f'right:690px;bottom:-60px;width:400px;transform:rotate(-7deg);{SH}','Naan'),
}

NEW={}
NEW['today']=f'''<section id="today">
<p class="eb fadeup">Where Nasons is today</p>
<h2 class="fadeup d1" style="width:820px">Luton is searching. Nasons isn’t showing up.</h2>
<div class="fadeup d2" style="width:800px;margin-top:30px">
<div class="trow"><p class="tl" style="width:190px">Search</p><p class="tt">Not on page one for “halal butcher Luton”, “halal chicken wholesaler Luton” or “halal meat wholesale Luton”. Only people who already know the name find it.</p></div>
<div class="trow"><p class="tl" style="width:190px">Google</p><p class="tt">4.2 stars from 10 reviews, listed as a “Food products supplier”, with hours that clash with the website.</p></div>
<div class="trow"><p class="tl" style="width:190px">Website</p><p class="tt">Social icons go to Shopify, the phone link dials a template number and every price needs a login.</p></div>
<div class="trow"><p class="tl" style="width:190px">Name</p><p class="tt">Three names online: Nasons Farm Fresh, Nasons Poultry Suppliers and “nasons”.</p></div>
</div>
{img("old_google","right:110px;top:120px;width:860px;transform:rotate(-1.5deg)","Google results for halal butcher Luton, with no Nasons on the page")}
{img("old_home","right:70px;top:560px;width:820px;transform:rotate(2deg)","The current nasonsfarmfresh.com home page")}
<p class="src" style="width:800px">Checked 17 Dec 2026 from Luton. Full findings: the Online Presence Audit.</p>
</section>'''
chips=lambda L,bg,fg:'<div style="display:flex;flex-wrap:wrap;gap:12px">'+''.join(f'<span style="display:block;background:{bg};color:{fg};border-radius:999px;padding:8px 18px;font-size:24px;font-weight:700;line-height:1.2;white-space:nowrap">{x}</span>' for x in L)+'</div>'
NEW['found']=f'''<section id="found" class="wide">
<p class="eb fadeup">The search plan</p>
<h2 class="fadeup d1">Found for every search, in every nearby town.</h2>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:56px;margin-top:36px;width:1664px">
<div class="fadeup d2"><p class="tl" style="width:auto;margin-bottom:14px">What people type</p>{chips(["halal butcher","halal meat","halal chicken","halal meat supplier","halal chicken wholesaler","chicken for takeaways","marinated chicken wholesale","peri-peri chicken supplier","meat wholesale","butcher near me"],"#1F7A3A","#F2EDE3")}</div>
<div class="fadeup d3"><p class="tl" style="width:auto;margin-bottom:14px">Where they are</p>{chips(["Luton","Dunstable","Houghton Regis","Leighton Buzzard","Harpenden","St Albans","Hitchin","Stevenage","Hemel Hempstead","Bedford","Milton Keynes","Aylesbury"],"#FBF8F1","#17150F")}</div>
</div>
<div class="ticket"><div class="trow"><p class="tl">On the website</p><p class="tt">A page for each service and each town Nasons serves, written for people, with real prices, halal details and delivery areas.</p></div><div class="trow"><p class="tl">On Google</p><p class="tt">The right categories (halal butcher, meat and poultry wholesaler), service areas, weekly posts and photos.</p></div><div class="trow"><p class="tl">Everywhere else</p><p class="tt">One name, address and phone on Apple Maps, Bing, Yell, Facebook and AI tools, so they all agree.</p></div></div>
<p class="src" style="bottom:20px">Towns shown are examples: the final list follows where Nasons delivers.</p>
</section>'''
CHAT_ME='background:#14592A;color:#F2EDE3;align-self:flex-end;border-radius:22px 22px 6px 22px'
CHAT_BOT='background:#fff;color:#17150F;align-self:flex-start;border-radius:22px 22px 22px 6px;box-shadow:0 2px 8px rgba(0,0,0,.06)'
def bub(st,t): return f'<div style="{st};max-width:560px;padding:16px 22px;font-size:24px;line-height:1.38">{t}</div>'
CHAT=f'''<div class="fadeup d2" style="position:absolute;right:100px;top:120px;width:740px;background:#F2EDE3;border-radius:30px;overflow:hidden;box-shadow:0 34px 70px rgba(0,0,0,.4);color:#17150F">
<div style="background:#FBF8F1;border-bottom:1px solid #D9D1C1;padding:20px 26px;display:flex;align-items:center;gap:16px"><img src="{B(A["word_light"])}" alt="Nasons" style="height:46px"><div><p style="font-weight:700;font-size:24px">Nasons Assistant</p><p style="font-family:'DM Mono',monospace;font-size:17px;color:#6B665C;letter-spacing:.06em">AI · REPLIES IN SECONDS · ANY LANGUAGE</p></div></div>
<div style="display:flex;flex-direction:column;gap:14px;padding:24px 26px">
{bub(CHAT_ME,"salam, kal 2kg qeema aur 1kg boneless chahiye, 5 baje collect karunga")}
{bub(CHAT_BOT,"Wa alaikum salam! Added to your basket: <b>Beef qeema, 2kg</b> and <b>Boneless chicken thigh, 1kg</b>. Collect tomorrow at <b>17:00</b>, Wingate Road. Want it cut small for karahi?")}
{bub(CHAT_ME,"haan karahi cut. naan bhi?")}
{bub(CHAT_BOT,"Done. Karahi cut, plus <b>fresh naan, pack of 5</b>. Total <b>£23.47</b>. Tap the basket to pay.")}
</div>
<div style="padding:0 26px 24px">{chips(["English","Urdu","Pothwari","Bengali","Punjabi","Polish","Somali","Arabic","+ 18 more"],"#FBF8F1","#14592A")}</div>
</div>'''

PH=lambda k,st,alt='App screen':f'<img class="fadeup d2" src="{B(A[k])}" alt="{alt}" style="position:absolute;{st}">'
def fix_app(sid,h):
    if sid=='future-retail':
        h=re.sub(r'<img class="fadeup d2" src="/_blob/6a9c19[^>]*>','',h)
        h=re.sub(r'<p class="src"[^>]*>(.*?)</p>',lambda m:'<p class="lead fadeup d2" style="width:1500px;margin-top:16px;font-size:28px">Tell it what you’re cooking and it builds the basket. Cut to order, pay in the app, collect at a time slot or have it delivered.</p>',h,1)
        h=h.replace('<img class="smr"',PH('ph_home','left:120px;top:400px;width:400px','Home screen')+PH('ph_cook','left:540px;top:360px;width:400px','Recipe for white chicken karahi')+PH('ph_product','left:960px;top:400px;width:400px','Whole chicken with cut options')+PH('ph_checkout','left:1380px;top:360px;width:400px','Checkout with collection slot')+'<img class="smr"',1)
    if sid=='future-trade':
        h=re.sub(r'<img class="fadeup d2" src="/_blob/a8f405[^>]*>',PH('laptop','right:30px;top:170px;width:1180px','The Nasons trade portal on a laptop'),h)
        h=h.replace('Mock-up · example names and prices · one sign-in for trade and retail','Real screen from the live preview · example names and prices')
        h=h.replace('<p class="src" style="left:770px;width:820px">','<p class="src" style="left:780px;width:900px">')
    if sid=='languages':
        h=re.sub(r'<img class="fadeup d2" src="/_blob/db3b1c[^>]*>',PH('ph_urdu_home','right:470px;top:250px;width:400px','The app home screen in Urdu')+PH('ph_urdu_product','right:70px;top:330px;width:400px;transform:rotate(3deg)','Whole chicken page in Urdu'),h)
    if sid=='signpay':
        h=re.sub(r'<img class="fadeup d2" src="/_blob/e198f3[^>]*>',PH('ph_signin','right:470px;top:250px;width:400px','Sign in screen')+PH('ph_checkout','right:70px;top:330px;width:400px;transform:rotate(3deg)','Checkout screen'),h)
    if sid=='livechat':
        h=re.sub(r'<img class="fadeup d2" src="/_blob/79ffb4[^>]*>',CHAT,h)
    if sid=='platform-live':
        h=h.replace('<div class="feat">','<div class="feat pl" style="grid-template-columns:repeat(2,1fr);width:900px;gap:18px;margin-top:30px">')
        h=h.replace('<p class="src">','<p class="src" style="width:900px">')
        h=h.replace('<img class="smr"',PH('ph_home','right:430px;top:310px;width:380px','Home screen')+PH('ph_cook','right:50px;top:400px;width:380px;transform:rotate(3deg)','Recipe screen')+'<img class="smr"',1)
    if sid in ('platform-live','future-retail','languages','signpay'):
        h=re.sub(r'<img class="smr"[^>]*>','',h)
    if sid=='benefits':
        h=h.replace('border-top:2px solid #141414','border-top:2px solid rgba(242,237,227,.35)')
    return h

def set_class(h,add,remove):
    m=re.search(r'<section([^>]*)>',h); attrs=m.group(1)
    cm=re.search(r'class="([^"]*)"',attrs); cls=cm.group(1).split() if cm else []
    cls=[c for c in cls if c not in remove]+[a for a in add if a not in cls]
    na=re.sub(r'\s*class="[^"]*"','',attrs)+(f' class="{" ".join(cls)}"' if cls else '')
    return h[:m.start()]+f'<section{na}>'+h[m.end():]
def add_attr(h,a): return re.sub(r'<section',f'<section {a}',h,1)
def title_of(h):
    m=re.search(r'<h[12][^>]*>(.*?)</h[12]>',h,re.S); t=re.sub('<[^>]+>',' ',m.group(1)) if m else ''
    return html.unescape(re.sub(r'\s+',' ',t)).strip()
PHOTO_SLIDES={'vision','trade-reality','ramadan','content','partners','promise','cover','launch'}
order=['cover','inside']; files={}; pages={}
for S in SECS: order.append('div-'+S['k']); order+=S['slides']
for i,sid in enumerate(order): pages[sid]=i+1
for S in SECS:
    n=len(S['slides'])
    for j,sid in enumerate(S['slides']):
        h=NEW.get(sid) or rd(sid)
        h=swap(h)
        if sid!='logo':
            for o in OLD: h=re.sub(r'<img[^>]*/_blob/'+o+r'[^>]*>','',h)
        h=re.sub(r'<img class="mark"[^>]*>','',h)
        keep_dark = sid=='together'
        if S['dark'] or keep_dark:
            h=set_class(h,['g'],['r','p2'])
            smr=A['smr_light']
        else:
            was_dark=bool(re.search(r'<section[^>]*class="[^"]*\b(g|r)\b',h))
            h=set_class(h,[],['g','r','p2'])
            smr=A['smr_dark']
            if was_dark: h=h.replace('color:#C9D9C4','color:var(--body)').replace('color:#F2EDE3;','').replace('color:#9FB59A','color:#6E685C')
        h=re.sub(r'<img class="smr"( src="/_blob/[0-9a-f]+")',lambda m:f'<img class="smr" src="{B(smr)}"',h)
        h=fix_app(sid,h)
        if sid=='together':
            h=re.sub(r'<div class="lock[^"]*"[^>]*>',lambda m:m.group(0),h)
            h=h.replace('<span class="x" style="font-size:72px">×</span>','<img src="'+B(A['logo_dark'])+'" alt="Nasons Farm Fresh" style="height:150px;width:auto"><span class="x" style="font-size:72px">×</span>',1)
        h=set_class(h,['sec-'+S['k']],[])
        bar=f'<div class="sbar"><span class="sn" style="padding:0 14px 0 56px">{S["n"]}</span><span class="st" style="padding:0 30px 0 4px">{S["t"]}</span><span class="spg" style="margin-left:22px">{j+1} / {n}</span></div>'
        wm=''
        if sid not in PHOTO_SLIDES and sid not in ('together','today','future-trade','languages','signpay','livechat','platform-live','future-retail','reviews-market','reviews-plan','google','ai','kitchencheck','testimonials','social','price','painposts','automated'):
            wm=f'<img class="nwm" src="{B(A["word_dark" if (S["dark"] or keep_dark) else "word_light"])}" alt="Nasons">'
        h=re.sub(r'(<section[^>]*>)',lambda m:m.group(1)+bar+wm,h,1)
        files[sid]=h
    # divider
    titles=''.join(f'<li><span>{pages[s]:02d}</span>{html.escape(title_of(files[s]))}</li>' for s in S['slides'])
    light_div = S['k']=='s3'
    files['div-'+S['k']]=f'''<section id="div-{S["k"]}" class="div sec-{S["k"]}{'' if light_div else ' g'}" style="background:{DIVBG[S["k"]]}">
<p class="dnum">{S["n"]}</p>
<p class="eb fadeup" style="position:relative">Part {S["n"]} of 09</p>
<h1 class="fadeup d1" style="position:relative;font-size:150px;width:1000px">{S["t"]}</h1>
<p class="lead fadeup d2" style="position:relative;width:860px;font-size:34px">{S["line"]}</p>
<ol class="dlist fadeup d3">{titles}</ol>
{DIVG[S["k"]]}
</section>'''
# cover
c=rd('cover')
c=re.sub(r'<img src="/_blob/72e44238[^>]*>',f'<img src="{B(A["logo_dark"])}" alt="Nasons Farm Fresh" style="height:150px;width:auto">',c)
c=c.replace('Nasons Butchers launch &amp; wholesale relaunch · 2027','A new chapter for Nasons · 2027')
c=c.replace('<span class="red">Now open to all.</span>','<span class="red">Ready for what’s next.</span>')
c=re.sub(r'<p class="lead fadeup d3"[^>]*>.*?</p>','<p class="lead fadeup d3" style="width:760px">How people shop, order and find a business is changing fast. This plan gets Nasons ahead: a butcher’s counter open to every family, a wholesale relaunch for Luton’s kitchens, and the brand, app and marketing that keep it growing.</p>',c,flags=re.S)
c=re.sub(r'<p class="src"[^>]*>.*?</p>','',c,flags=re.S)
files['cover']=c
# inside
cards=''
for S in SECS:
    a,b=pages['div-'+S['k']],pages[S['slides'][-1]]
    cards+=f'<div class="ic" style="border-top:10px solid {DIVBG[S["k"]] if S["k"]!="s3" else "#14592A"};background:{S["bg"]};color:{"#F2EDE3" if S["dark"] else "#17150F"}"><p class="icn">{S["n"]}</p><p class="ict">{S["t"]}</p><p class="icl">{S["line"]}</p><p class="icp">Pages {a}–{b}</p></div>'
files['inside']=f'''<section id="inside">
<p class="eb fadeup">What’s inside</p>
<h2 class="fadeup d1">One plan, nine parts.</h2>
<div class="igrid fadeup d2">{cards}</div>
<img class="nwm" src="{B(A["word_light"])}" alt="Nasons">
<img class="smr" src="{B(A["smr_dark"])}" alt="SMR Digital"></section>'''
os.makedirs(OUT+'slides',exist_ok=True)
for f in os.listdir(OUT+'slides'): os.remove(OUT+'slides/'+f)
for sid in order: open(OUT+'slides/'+sid+'.html','w').write(files[sid])
# css
css=open(OUT+'deck.css').read().split('/*SECTIONS*/')[0]
css+='/*SECTIONS*/\n'
for S in SECS:
    k=S['k']
    css+=f'section.sec-{k}:not(.div){{background:{S["bg"]}}}\n'
    css+=f'section.sec-{k} .sbar .sn,section.sec-{k} .sbar .st{{background:{S["ac"]};color:{S["af"]}}}\n'
css+='''section#together{background:var(--green)!important}
.sbar{position:absolute;left:0;top:0;height:64px;display:flex;align-items:center;z-index:30;font-family:'Big Shoulders',Arial Narrow,sans-serif}
.sbar .sn{height:64px;display:flex;align-items:center;padding:0 14px 0 56px;font-weight:900;font-size:32px;opacity:1}
.sbar .st{height:64px;display:flex;align-items:center;padding:0 30px 0 6px;font-weight:900;font-size:32px;text-transform:uppercase;letter-spacing:.5px}
.sbar .spg{padding-left:20px;font-family:'DM Mono',monospace;font-size:22px;letter-spacing:.06em;opacity:.7}
.g .sbar .spg{color:#F2EDE3}
.nwm{position:absolute;right:56px;top:24px;height:52px;width:auto;z-index:30}
section.div{padding-top:150px}
.dnum{position:absolute;right:90px;top:10px;font-family:'Big Shoulders',Arial Narrow,sans-serif;font-weight:900;font-size:620px;line-height:1;color:rgba(242,237,227,.07);pointer-events:none}
section#div-s3 .dnum{display:none}
section#div-s3 .eb{color:#C2361C} section#div-s3 h1{color:#0B3F1C}
.dlist{position:relative;list-style:none;margin-top:44px;width:760px;columns:1}
.dlist li{font-size:26px;line-height:1.3;padding:9px 0;border-top:1px solid rgba(242,237,227,.25);display:flex;gap:18px}
.dlist li span{font-family:'DM Mono',monospace;font-size:20px;opacity:.6;padding-top:4px}
section#div-s3 .dlist li{border-color:rgba(23,21,15,.15)}
.g .ft h3{color:#17150F} .g .ft p{color:#4A463E}
.feat.pl .ft{padding:16px 20px 18px} .feat.pl .ft h3{font-size:30px;margin-bottom:6px} .feat.pl .ft p{font-size:21px}
.igrid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:34px;width:1664px}
.ic{padding:20px 24px 18px;min-height:206px;display:flex;flex-direction:column}
.icn{font-family:'DM Mono',monospace;font-size:22px;opacity:.6}
.ict{font-family:'Big Shoulders',Arial Narrow,sans-serif;font-weight:900;text-transform:uppercase;font-size:40px;line-height:1;margin-top:4px}
.icl{font-size:20px;line-height:1.35;margin-top:8px;opacity:.85}
.icp{font-family:'DM Mono',monospace;font-size:18px;margin-top:auto;padding-top:10px;opacity:.7}
'''
open(OUT+'deck.css','w').write(css)
dj=json.load(open('/home/claude/deck2/deck.json'))
dj['order']=order
dj['sections']={'s0':{'description':'Cover and what’s inside','start':'cover'}}
for S in SECS: dj['sections'][S['k']]={'description':f'{S["n"]} · {S["t"]}','start':'div-'+S['k']}
json.dump(dj,open(OUT+'deck.json','w'),indent=1,ensure_ascii=False)
print(len(order),'slides')

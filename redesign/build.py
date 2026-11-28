"""Builds the SMR Studios redesign preview: index (home), digital, graphics, marketing.
Shared header/footer/dialog markup lives here so every page stays identical."""
import re, html, pathlib
R = pathlib.Path(__file__).parent
MARK_D = re.search(r' d="([^"]+)"', open(R/'assets/smr-mark.svg').read()).group(1)
MARK = f'<svg viewBox="0 0 1000 256.4" role="img" aria-label="SMR"><path fill-rule="evenodd" d="{MARK_D}"/></svg>'
# the R's arrow: a shaft and the R's own arrowhead, pointing up-right
ARW = '<svg class="arw" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.2 14.6 10.4 6.4" stroke="currentColor" stroke-width="2.3" fill="none"/><path d="M5.6 1.9 14.6 1.2 13.9 10.3Z" fill="currentColor"/></svg>'
IC = {
 'wa':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>',
 'phone':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
 'mail':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>',
 'insta':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>',
 'x':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 'play':'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
 'prev':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
 'next':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
 'flip':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/></svg>',
 'plate':'<svg viewBox="0 0 24 24" fill="none" stroke="#0b0b0d" stroke-width="1.6" aria-hidden="true"><rect x="2" y="7" width="20" height="10" rx="2" fill="#ffd23f"/><path d="M6 12h3M11 12h7"/></svg>',
 'mock':'<svg viewBox="0 0 24 24" fill="none" stroke="#e8e8ee" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 15l5-5 4 4 3-3 4 4"/><circle cx="15" cy="8" r="1.5"/></svg>',
}
WA = 'Hi SMR Studios! 👋 '

def esc(s): return html.escape(s, quote=True)

def img(src, alt, w, h, cls='', lazy=True, extra=''):
    return f'<img class="fi {cls}" src="{src}" alt="{esc(alt)}" width="{w}" height="{h}"{" loading=\"lazy\" decoding=\"async\"" if lazy else " fetchpriority=\"high\""}{extra}>'

SPLASH = open(R/'parts/splash.html').read()
LANG = open(R/'parts/lang.html').read()
A11Y = open(R/'parts/a11y.html').read()
AXICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.2" r="1.9" fill="currentColor" stroke="none"/><path d="M4.5 8.2c2.4.8 4.9 1.2 7.5 1.2s5.1-.4 7.5-1.2M12 9.4v4.8M12 14.2l-3.4 7M12 14.2l3.4 7"/></svg>'

def header(cur):
    def a(k, href, label):
        c = ' aria-current="page"' if k == cur else ''
        return f'<a class="n{k[0]}" href="{href}" data-g="var(--g{k[0]})"{c}>{label}</a>'
    ctx = '<a class="ctx" href="plates.html"><i aria-hidden="true"></i><span class="t-p">SMR Plates</span></a>' if cur == 'plates' else ''
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="hdr-in">
  <a class="mark" href="index.html" aria-label="SMR Studios home">{MARK}</a>
  <nav class="sw{'' if cur in ('digital','graphics','marketing') else ' none'}" aria-label="Switch between Digital, Graphics &amp; Print and Marketing">
    <span class="gh" aria-hidden="true"></span><span class="ind" aria-hidden="true"><i class="a"></i><i class="b"></i></span>
    {a('digital','digital.html','Digital')}
    {a('graphics','graphics.html','Graphics &amp; Print')}
    {a('marketing','marketing.html','Marketing')}
  </nav>{ctx}
</div></header>'''

def footer():
    return f'''<footer class="ftr"><div class="wrap">
  <a class="mark" href="index.html" aria-label="SMR Studios home">{MARK}</a>
  <div class="div-row"><span class="l"><a href="digital.html" class="t-d" style="text-decoration:none">Digital</a><i class="dot"></i></span><a href="graphics.html" class="t-g" style="text-decoration:none">Graphics &amp; Print</a><span class="r"><i class="dot"></i><a href="marketing.html" class="t-m" style="text-decoration:none">Marketing</a></span></div>
  <p>High-end apps and websites, marketing (adverts, social media and automation), design and print. Professional quality at a price that makes sense.</p>
  <div class="contact"><a href="tel:+447931814538">07931 814538</a><a href="mailto:summar@smrgraphics.co.uk">summar@smrgraphics.co.uk</a></div>
  <div class="ig">
    <a href="https://www.instagram.com/smr.graphics/" target="_blank" rel="noopener">{IC['insta']}@smr.graphics</a>
    <a href="https://www.instagram.com/smrdigitaluk/" target="_blank" rel="noopener">{IC['insta']}@smrdigitaluk</a>
    <a href="https://www.instagram.com/smr.plates/" target="_blank" rel="noopener">{IC['insta']}@smr.plates</a>
  </div>
  <nav class="links" aria-label="More">
    <a href="digital.html">Ordering apps &amp; websites</a>
    <a href="graphics.html#events">Event printing</a>
    <a href="plates.html">Number plates</a>
    <a href="calculator/" target="_blank" rel="noopener">Commission calculator</a>
    <a href="https://smrgraphics.co.uk/flappykabootar?s=site">Flappy Kabootar</a>
    <a href="https://smrgraphics.co.uk/jummahdash?s=site">Jummah Dash</a>
    <a href="https://smrgraphics.co.uk/demo-admin/">🔒 SMR Admin</a>
  </nav>
  <div class="ftr-tools">
    {LANG}
    <button class="tool-btn ax-open" id="axBtn" type="button" aria-expanded="false" aria-controls="axPanel">{AXICON}Accessibility</button>
  </div>
  <p class="small">© <span data-y>2026</span> SMR Studios. All rights reserved.<br>smrstudios.co.uk</p>
</div></footer>
{A11Y}
<div id="gt_el" hidden></div>'''

SVC = {
 'all':[('Website','Digital'),('Ordering app','Digital'),('Booking system','Digital'),('Loyalty app','Digital'),('Website + app + back end','Digital'),('Shop tablet & admin','Digital'),
        ('Logo / branding','Graphics & Print'),('Leaflets / business cards / menus','Graphics & Print'),('Banners / sign boards / flags','Graphics & Print'),('Stickers / car vinyl','Graphics & Print'),('Clothing / uniforms / embroidery','Graphics & Print'),
        ('Social media: Starter','Marketing'),('Social media: Growth','Marketing'),('Social media: Pro','Marketing'),('Photo / video shoot','Marketing'),('Content creation','Marketing'),('Strategy','Marketing'),('Adverts','Marketing'),('Automation','Marketing'),
        ('Number plates','Plates'),('Something else','')],
 'digital':['Website','Ordering app','Booking system','Loyalty app','Website + app + back end','Shop tablet & admin','Something else'],
 'graphics':['Logo / branding','Leaflets / business cards / menus','Banners / sign boards / flags','Stickers / car vinyl','Clothing / uniforms / embroidery','Something else'],
 'marketing':['Social media: Starter','Social media: Growth','Social media: Pro','Photo / video shoot','Content creation','Strategy','Adverts','Automation','Something else'],
 'plates':['Number plates','Show plates','Private registration','Something else'],
}
BRAND = {'all':'SMR Studios','digital':'SMR Digital','graphics':'SMR Graphics','marketing':'SMR Marketing','plates':'SMR Plates'}
IG = {'all':'smr.graphics','digital':'smrdigitaluk','graphics':'smr.graphics','marketing':'smrdigitaluk','plates':'smr.plates'}
HEAD = {'all':('Tell us what you need.',''),'digital':("Let's build your app.",'t-d'),'graphics':("Let's make something great together.",'t-g'),'marketing':("Let's grow your business.",'t-m'),'plates':('Get your plates sorted today.','t-p')}

def enquiry(kind):
    if kind == 'all':
        groups = {}
        for o, g in SVC['all']: groups.setdefault(g, []).append(o)
        opts = ''.join((f'<optgroup label="{esc(g)}">' if g else '') + ''.join(f'<option>{esc(o)}</option>' for o in os) + ('</optgroup>' if g else '') for g, os in groups.items())
    else:
        opts = ''.join(f'<option>{esc(o)}</option>' for o in SVC[kind])
    h, tc = HEAD[kind]
    return f'''<section class="enq" id="ask" aria-labelledby="ask-h"><div class="col c">
  <h2 id="ask-h"{f' class="{tc}"' if tc else ''}>{h}</h2>
  <p class="lede">Tell us what you need and we'll get straight back to you, usually the same day.</p>
  <div class="btns"><a class="btn wa" href="#" data-wa="{esc(WA)}">{IC['wa']}Message on WhatsApp</a></div>
  <div class="direct">
    <a href="tel:+447931814538">{IC['phone']}07931 814538</a>
    <a href="mailto:summar@smrgraphics.co.uk">{IC['mail']}summar@smrgraphics.co.uk</a>
    <a href="https://www.instagram.com/{IG[kind]}/" target="_blank" rel="noopener">{IC['insta']}@{IG[kind]}</a>
  </div>
  <form class="ask" data-brand="{BRAND[kind]}" novalidate>
    <div class="two">
      <div class="fld"><label for="f-n">Your name</label><input id="f-n" name="n" autocomplete="name" required aria-describedby="f-ne"><span class="err" id="f-ne" role="alert">Please add your name so we know who we're talking to.</span></div>
      <div class="fld"><label for="f-b">Business name <span class="opt">(optional)</span></label><input id="f-b" name="biz" autocomplete="organization"></div>
    </div>
    <div class="fld"><label for="f-s">What do you need?</label><select id="f-s" name="s">{opts}</select></div>
    <div class="fld"><label for="f-m">Details <span class="opt">(optional)</span></label><textarea id="f-m" name="m" placeholder="Sizes, quantities, deadlines, ideas…"></textarea></div>
    <button class="btn ink" type="submit">Send via WhatsApp {ARW}</button>
  </form>
  <div class="sent" aria-live="polite"><p>Opening WhatsApp with your message. Just press send.</p></div>
</div></section>'''

WAPG={'index.html': 'the SMR Studios website', 'digital.html': 'Digital (apps & websites)', 'graphics.html': 'Graphics & Print', 'marketing.html': 'Marketing', 'plates.html': 'SMR Plates'}
def page(name, cur, title, desc, body, extra_js='', extra_head='', body_cls=''):
    doc = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="https://smrstudios.co.uk/{'' if name=='index.html' else name.replace('.html','')}">
<meta property="og:image" content="https://smrgraphics.co.uk/assets/og-share.jpg?v=3">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0b0d">
<link rel="icon" href="assets/icon-512.png">
<link rel="apple-touch-icon" href="assets/icon-512.png">
<link rel="preload" href="fonts/Poppins-Light.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/manrope-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">{extra_head}
{"".join(f'<link rel="prefetch" href="{p}">' for p in ("index.html","digital.html","graphics.html","marketing.html","plates.html") if p!=name)}
<script>/* old links keep working: /#digital, /#graphics, /#marketing, /#plates, /?mockup=… */(function(){{var p=location.pathname,isHome=/(index\\.html|\\/)$/.test(p),m={{'#digital':'digital.html','#graphics':'graphics.html','#marketing':'marketing.html','#plates':'plates.html'}};if(!isHome)return;if(m[location.hash]){{location.replace(m[location.hash]);return}}if(/[?&]mockup=/.test(location.search))location.replace('graphics.html'+location.search)}})()</script>
<script>/* no zoom (owner rule) */document.addEventListener('gesturestart',function(e){{e.preventDefault()}});</script>
</head>
<body{f' class="{body_cls}"' if body_cls else ''}>
{SPLASH}
{header(cur)}
<main id="main">
{body}
</main>
{footer()}
<a class="wafab" href="https://wa.me/447931814538" data-wafab="{esc(WAPG.get(name,'your website'))}" aria-label="Message us on WhatsApp" tabindex="-1">{IC['wa']}</a>
<script src="js/site.js" defer></script>
<script src="js/lang.js" defer></script>
<script src="js/a11y.js" defer></script>{extra_js}
</body>
</html>'''
    doc = doc.replace('{ARW}', ARW)
    (R/name).write_text(doc)

def dialog(id_, inner):
    return f'''<dialog class="pj" id="pj-{id_}" aria-labelledby="pj-{id_}-h"><div class="pj-in">
  <button class="pj-x" type="button" aria-label="Close">{IC['x']}</button>
  <div class="pj-box">{inner}</div></div></dialog>'''

SNW_COMP = f'''<div class="devs">{img('assets/snw-laptop.webp','Smash N Wings ordering website on a laptop',1600,1007,'lap',lazy=False)}{img('assets/snw-phone.webp','Smash N Wings app on a phone',640,1267,'ph',lazy=False)}</div>'''

SNW_DIALOG = dialog('smash-n-wings', f'''
  <h2 id="pj-smash-n-wings-h"><span style="white-space:nowrap">Smash N Wings,</span> Bedford.</h2>
  <p class="lede">A full ordering website and app for a smash burger and wings takeaway: deals, rewards, collection and delivery, all under their own brand.</p>
  {SNW_COMP}
  <div class="pj-tags"><span>Ordering website</span><span>Branded app</span><span>Collection &amp; delivery</span><span>Deals carousel</span><span>Stamp rewards</span><span>Live opening hours</span></div>
  <div class="pj-gal">
    <div class="phones cut sm" style="--pb:#1b0a38">{img('assets/apps/snw-home.webp','Smash N Wings app home screen',540,1169)}{img('assets/apps/snw-menu.webp','Smash N Wings app menu',540,1169)}{img('assets/apps/snw-spin.webp','Smash N Wings spin to win',540,1169)}</div>
    <div class="row3" style="grid-template-columns:repeat(2,1fr);max-width:720px;margin:0 auto">{img('assets/work/snw-front.webp','Smash N Wings A5 leaflet, front',800,1131)}{img('assets/work/snw-back.webp','Smash N Wings A5 leaflet, back',800,1131)}</div>
  </div>
  <div class="btns"><a class="btn wa" href="#" data-wa="{esc(WA+"I'd like an ordering app like Smash N Wings.")}">{IC['wa']}Get one for your business</a></div>''')

KAYA_DIALOG = dialog('kaya-lounge', f'''
  <h2 id="pj-kaya-lounge-h">Kaya Lounge.</h2>
  <p class="lede">A shisha lounge &amp; live sport app: every big match and fight night with kick-off times, the full menu, reviews and directions.</p>
  <div class="phones cut" style="--pb:#14110b">{img('assets/apps/kaya-sports.webp','Kaya Lounge app, live sport',540,1169)}{img('assets/apps/kaya-home.webp','Kaya Lounge app home screen',540,1169)}{img('assets/apps/kaya-menu.webp','Kaya Lounge app menu',540,1169)}</div>
  <div class="pj-gal"><div class="row3" style="grid-template-columns:repeat(2,1fr);max-width:720px;margin:0 auto">{img('assets/work/kaya-front.webp','Kaya Lounge A3 menu, front',900,1264)}{img('assets/work/kaya-back.webp','Kaya Lounge A3 menu, back',900,1264)}</div></div>
  <div class="btns"><a class="btn line" href="digital.html#apps">See the app in action {ARW}</a></div>''')

STAND_SCENE = '<div class="stand">'+img('assets/event/backdrop.webp','Printed event backdrop, 2.5m tall',1200,1092,'bd')+img('assets/event/table.webp','Custom printed table cover, 6ft',1000,487,'tb')+img('assets/event/roller.webp','Roller banner, 2m tall',420,907,'rl')+'</div>'
FONTS='\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Oswald:wght@600&display=swap">'
# ------------------------------------------------------------------ HOME
CLIENTS = [["smash-n-wings","Smash N Wings",0],["kaya-lounge","Kaya Lounge",1],["inspire-fm","Inspire FM",0],["toros","Toro’s Steakhouse",1],["grand-royale","Grand Royale",0],["beef-king","Beef King",1],["krispy","Krispy",0],["round-green-chippy","Round Green Chippy",1],["chai-express","Chai Express",1],["one-ummah","One Ummah",1],["mane-men","Mane Men",1],["chaiikhana","Chaiikhana",1],["the-engine","The Engine",0],["alloy-engineers","Alloy Engineers",0],["frp","FRP Security & Printing",0],["tutorbook","TutorBook",1],["amee-jee","Amee Jee",1]]
def clients():
    from PIL import Image
    out = []
    for f, n, sq in CLIENTS:
        w, h = Image.open(R/f'assets/clients/{f}.webp').size
        out.append(img(f'assets/clients/{f}.webp', n, w, h, 'sq' if sq else ''))
    return f'''<section aria-labelledby="cl-h"><div class="wrap c"><h2 id="cl-h" style="font-size:clamp(24px,3vw,34px)">Trusted by businesses &amp; charities.</h2><div class="logos">{''.join(out)}</div></div></section>'''

home = f'''
<section class="hero"><div class="wrap c">
  <h1>High-end apps and websites, marketing, design and print. <span style="color:var(--mut)">Made in Luton.</span></h1>
  <a class="shot hov feat" href="#smash-n-wings" data-pj="pj-smash-n-wings">
    {SNW_COMP}
    <span class="cap"><b>Smash N Wings, Bedford</b><span>Ordering website &amp; branded app</span><span class="go">See the project {ARW}</span></span>
  </a>
</div></section>

<section aria-labelledby="w-h"><div class="wrap c">
  <h2 id="w-h">Real work, for real businesses.</h2>
  <p class="lede">Everything here was designed and built for our customers, in their own brand.</p>
  <div class="work">
    <a class="shot proj" href="#kaya-lounge" data-pj="pj-kaya-lounge">
      <div class="phones cut" style="--pb:#14110b">{img('assets/apps/kaya-sports.webp','Kaya Lounge app, live sport',540,1169)}{img('assets/apps/kaya-home.webp','Kaya Lounge app home screen',540,1169)}{img('assets/apps/kaya-menu.webp','Kaya Lounge app menu',540,1169)}</div>
      <span class="cap"><b>Kaya Lounge</b><span>Shisha lounge &amp; live sport app</span><span class="go">See the project {ARW}</span></span>
    </a>
    <a class="shot proj" href="graphics.html#menus">
      <div class="crop" style="aspect-ratio:1800/1271">{img('assets/work/krispy-leaflet.webp','Folded takeaway menu, inside',1800,1271)}</div>
      <span class="cap"><b>Folded takeaway menu</b><span>Designed &amp; printed</span><span class="go">More menus {ARW}</span></span>
    </a>
    <a class="shot proj" href="graphics.html#signs">
      <div class="crop cut" style="--op:50% 40%">{img('assets/work/mrchkn-shop.webp','Mr. CHKN shop front sign',1600,1200)}</div>
      <span class="cap"><b>Mr. CHKN</b><span>Built-up shop front sign</span><span class="go">More signs {ARW}</span></span>
    </a>
    <a class="shot proj" href="graphics.html#posters">
      <div class="row3">{img('assets/work/fuegos-poster.webp','Fuegos Luton grand opening poster',900,1273)}{img('assets/work/snw-front.webp','Smash N Wings Hello Luton leaflet',800,1131)}{img('assets/work/meeran-poster.webp','Meeran Tours Al-Aqsa tour poster',900,1125)}</div>
      <span class="cap"><b>Posters &amp; leaflets</b><span>Fuegos · Smash N Wings · Meeran Tours</span><span class="go">More print {ARW}</span></span>
    </a>
    <a class="shot proj" href="digital.html#apps">
      <div class="phones cut" style="--pb:#2b2416">{img('assets/apps/allure-home.webp','Allure Club app home screen',540,1169)}{img('assets/apps/allure-menu.webp','Allure Club app menu',540,1169)}{img('assets/apps/allure-spin.webp','Allure Club spin to win',540,1169)}</div>
      <span class="cap"><b>Allure Club</b><span>Café loyalty app</span><span class="go">Watch it in action {ARW}</span></span>
    </a>
  </div>
</div></section>


<section aria-labelledby="ev-h"><div class="wrap c">
  <h2 id="ev-h">Got an event? <span class="t-g">Your whole stand, printed.</span></h2>
  <div class="ev-items"><span>Backdrop</span><span>Roller banner</span><span>Custom table cover</span><span>Lanyards / Uniform</span><span>Tabletop displays</span></div>
  <a class="shot" href="graphics.html#events" style="display:block">
    {STAND_SCENE}
    <span class="cap"><b>Event printing</b><span>Everything for your stall, in one order</span><span class="go">See the full stand {ARW}</span></span>
  </a>
</div></section>

<section aria-labelledby="d-h"><div class="wrap c">
  <h2 id="d-h">Everything your business needs, under one roof.</h2>
  <div class="div-list">
    <a class="div-item" href="digital.html"><span class="nm t-d">Digital</span><p>High-end apps, websites &amp; back-end systems.</p><i class="bar g-d"></i></a>
    <a class="div-item" href="graphics.html"><span class="nm t-g">Graphics &amp; Print</span><p>Graphic design &amp; printing: logos, print, signage &amp; clothing.</p><i class="bar g-g"></i></a>
    <a class="div-item" href="marketing.html"><span class="nm t-m">Marketing</span><p>Adverts, social media &amp; automation.</p><i class="bar g-m"></i></a>
  </div>
</div></section>

{clients()}

<section aria-labelledby="a-h"><div class="wrap c">
  <h2 id="a-h" style="font-size:clamp(24px,3vw,34px)">Also from SMR.</h2>
  <div class="also">
    <a class="pl" href="plates.html"><span><img class="wm" src="assets/smr-plates.svg" alt="SMR Plates" width="131" height="22"><small>Number plates &amp; private regs, same day</small></span></a>
    <a href="graphics.html#mockup"><img src="assets/ic-mockup.svg" alt="" width="44" height="44"><span><b>Mock-up Studio</b><small>See your design before you print</small></span></a>
    <a href="https://smrgraphics.co.uk/flappykabootar?s=site">{img('assets/flappy-icon.png','',44,44)}<span><b>Flappy Kabootar</b><small>Free game · around Luton town</small></span></a>
    <a href="https://smrgraphics.co.uk/jummahdash?s=site">{img('assets/jummah-icon.png','',44,44)}<span><b>Jummah Dash</b><small>Free game · late for Jummah again</small></span></a>
  </div>
</div></section>

{enquiry('all')}
{SNW_DIALOG}
{KAYA_DIALOG}
'''
page('index.html', 'home', 'SMR Studios | Digital · Graphics & Print · Marketing',
     'SMR Studios, Luton: apps and websites, design and print, and marketing: adverts, social media and automation. High quality, quick turnaround, great value.', home)

# ------------------------------------------------------------------ DIGITAL
digital = f'''
<section class="hero intro"><div class="wrap c">
  <h1>High-end apps &amp; websites. <span class="t-d">Insanely affordable.</span></h1>
  <p class="lede">Custom-built in your brand, with the back end to run it: orders, bookings, loyalty and your own admin dashboard.</p>
  <a class="shot hov feat" href="#smash-n-wings" data-pj="pj-smash-n-wings">
    {SNW_COMP}
    <span class="cap"><b>Smash N Wings, Bedford</b><span>Ordering website &amp; branded app</span><span class="go">See the project {ARW}</span></span>
  </a>
  <div class="btns"><a class="btn ink" href="#ask" data-ask="Website + app + back end">Book a free chat {ARW}</a></div>
  <div class="tick" style="--acc:var(--gd)"><span>Your own brand</span><span>Back end built in</span><span>No commission</span></div>
</div></section>

<section id="apps" aria-labelledby="ap-h"><div class="wrap c">
  <h2 id="ap-h">See them in action.</h2>
  <p class="lede">Real apps we've built for local businesses, each in the client's own brand. Pick one and watch its best features.</p>
  <div class="sc" id="sc">
    <div class="sc-pick" role="tablist" aria-label="Apps"></div>
    <div class="sc-cap" aria-live="polite"></div>
    <div class="phone poster" id="scPhone">
      <div class="scr"><div class="bars" aria-hidden="true"></div>
        <img class="pst" alt="" width="540" height="1168"><video muted playsinline preload="metadata" aria-label="App feature clip"></video>
        <button class="play" type="button" aria-label="Play the clip" tabindex="-1">{IC['play']}</button><span class="play-lbl">Tap to play</span>
      </div>
    </div>
    <div class="sc-nav"><button type="button" data-sc="prev" aria-label="Previous feature">{IC['prev']}</button><button type="button" data-sc="next" aria-label="Next feature">{IC['next']}</button></div>
  </div>
</div></section>

<section aria-labelledby="own-h"><div class="col c">
  <h2 id="own-h">Your own app. <span class="t-d">Your customers.</span></h2>
  <p class="lede">Websites and custom ordering apps with your branding, built for takeaways, restaurants, cafés and shops. Big-brand features at small-business prices.</p>
  <table class="vs">
    <thead><tr><th scope="col"><span class="sr" style="position:absolute;left:-9999px">Feature</span></th><th scope="col" class="us">Your SMR app</th><th scope="col">Delivery platforms</th></tr></thead>
    <tbody>
      <tr><td>Commission per order</td><td class="y">None</td><td class="n">Yes</td></tr>
      <tr><td>Own your customer data</td><td class="y">✓</td><td class="n">✕</td></tr>
      <tr><td>Push offers to customers</td><td class="y">✓</td><td class="n">✕</td></tr>
      <tr><td>Your branding, your loyalty</td><td class="y">✓</td><td class="n">✕</td></tr>
      <tr><td>Brings in new customers</td><td style="color:#d7d7de">With promotion</td><td class="y">✓</td></tr>
    </tbody>
  </table>
  <p class="note">Good to know: an app works best alongside your social media, so customers find it and download it. We help you promote it so it pays for itself.</p>
  <div class="btns"><a class="btn ink" href="#ask" data-ask="Ordering app">Talk about an app {ARW}</a><a class="btn line" href="#ask" data-ask="Website">I need a website</a></div>
</div></section>

<section aria-labelledby="calc-h"><div class="col c">
  <h2 id="calc-h">Busy every night. <span class="t-d">So where's the money?</span></h2>
  <p class="lede">The apps take a cut of every order, even collection orders where you do all the work. Pick the apps you use and see what they really cost you. Not including setup costs.</p>
  <iframe id="calcFrame" class="calc" src="calculator/?embed=1" title="Platform commission calculator" loading="lazy"></iframe>
  <div class="btns"><a class="btn line" href="calculator/" target="_blank" rel="noopener">Open the calculator full screen {ARW}</a></div>
</div></section>

<section aria-labelledby="gm-h"><div class="wrap c">
  <h2 id="gm-h" style="font-size:clamp(24px,3vw,34px)">New · Free games, <span class="t-d">designed &amp; built by us.</span></h2>
  <div class="games">
    <a class="game cut" style="--gb:linear-gradient(180deg,#2f8fd8 0%,#5fb3ea 70%,#f3c46a 100%)" href="https://smrgraphics.co.uk/flappykabootar?s=site" aria-label="Play Flappy Kabootar, our new game">
      <img src="assets/flappy-icon.png" alt="" width="84" height="84"><small>New · Free game</small><h3>Try Flappy Kabootar</h3><p>Flap your pigeon around Luton town and spot the places you know.</p><span class="by">Designed &amp; built by SMR Digital</span><span class="btn ink">Play now <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>
    <a class="game cut" style="--gb:linear-gradient(180deg,#3b2a7a 0%,#8b3fa0 55%,#f08a4b 100%)" href="https://smrgraphics.co.uk/jummahdash?s=site" aria-label="Play Jummah Dash, our new game">
      <img src="assets/jummah-icon.png" alt="" width="84" height="84"><small>New · Free game</small><h3>Play Jummah Dash</h3><p>Late for Jummah again. Blast through Luton on a pressure-cooker jetpack, dodge the zappers and grab the coins.</p><span class="by">Designed &amp; built by SMR Digital</span><span class="btn ink">Play now <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>
  </div>
</div></section>

<section aria-labelledby="off-h"><div class="col c">
  <h2 id="off-h">Your own ordering app. <span class="t-d">Get started free.</span></h2>
  <p class="lede">A bespoke app &amp; website built around your brand, for collection, takeaway and eat-in orders. No setup fee, zero risk.</p>
  <ol class="steps" style="padding:0">
    <li><span class="n">First</span><h3>Your app, built free</h3><p>No setup fee. Custom-made for your brand, built and maintained by us.</p></li>
    <li><span class="n">Then</span><h3>Launch Month</h3><p>We market your app hard, online and in your shop. Only 10% on app orders, to cover setup costs, and never more than FoodHub would charge.</p></li>
    <li><span class="n">Next</span><h3>We size your plan</h3><p>We work out what FoodHub would charge for the same orders, then offer you a fixed price 10% lower.</p></li>
    <li><span class="n">After that</span><h3>Price Lock</h3><p>Your price is fixed for 12 months. 0% commission however busy you get, so the more you earn, the more you keep.</p></li>
  </ol>
  <div class="btns"><a class="btn ink" href="#ask" data-ask="Ordering app">Get started free {ARW}</a></div>
  <p class="small-print">Launch Month: 10% on orders through your app, capped at what FoodHub would charge. From month 2 your fixed price is set 10% below what FoodHub would charge for the same orders, plus standard card fees (1.5% + 20p), which apply wherever you take cards. Comparison based on each platform's published fees for collection orders. Delivery: use your own drivers with our bespoke driver app. External delivery drivers coming soon.</p>
</div></section>

<section aria-labelledby="wy-h"><div class="wrap c" style="max-width:980px">
  <h2 id="wy-h">Everything to run it, <span class="t-d">not just an app.</span></h2>
  <p class="lede">Every build comes with the back end behind it, set up for how your business works.</p>
  <p class="catch t-d">Less stress, more money.</p>
  <div class="list2" style="--acc:var(--gd)">
    <div><h3>Your own admin dashboard</h3><p>Change your menu, prices, photos, opening times and offers yourself, any time.</p></div>
    <div><h3>Booking system</h3><p>Tables, appointments or slots, booked straight into your system.</p></div>
    <div><h3>A tablet for your shop</h3><p>We can supply a tablet for your counter to take orders and run the admin side.</p></div>
    <div><h3>Loyalty that brings them back</h3><p>Stamp cards, rewards, spin-to-win and birthday treats, all built in.</p></div>
    <div><h3>Push offers &amp; text messages</h3><p>Send an offer to every customer's phone. Text messages available as an add-on.</p></div>
    <div><h3>No commission, ever</h3><p>One affordable monthly plan with updates and support included. Every order is yours.</p></div>
  </div>
  <div class="btns"><a class="btn ink" href="#ask" data-ask="Website + app + back end">Get a price for your business {ARW}</a></div>
</div></section>

<section aria-labelledby="sx-h"><div class="col c">
  <h2 id="sx-h">For schools &amp; charities.</h2>
  <p class="lede">The same custom builds, shaped around the people you look after.</p>
  <div class="tabs" role="tablist" aria-label="Who it's for"><span class="pill" aria-hidden="true"></span>
    <button role="tab" id="t-sch" aria-controls="p-sch" aria-selected="true">For schools</button>
    <button role="tab" id="t-cha" aria-controls="p-cha" aria-selected="false" tabindex="-1">For charities</button>
  </div>
  <div class="tstage" style="margin-top:30px">
    <div class="tpanel" id="p-sch" role="tabpanel" aria-labelledby="t-sch">
      <h3>A school website that does the work for you.</h3>
      <p class="lede">A fully custom website that takes work off your staff and gives parents, pupils and families everything they need in one place. Easy for staff to update, our bespoke tools built in, and built around your town, starting with Luton.</p>
      <div class="btns"><a class="btn line" href="#" data-wa="{esc(WA+"I'd like to talk about a website for our school.")}">Talk to us about your school {ARW}</a></div>
    </div>
    <div class="tpanel" id="p-cha" role="tabpanel" aria-labelledby="t-cha" hidden>
      <h3>Big-charity tools, at a charity rate.</h3>
      <p class="lede">Websites, apps and campaign projects that save your team time, effort and money, so they can spend more of it on the good work you do. Heavily reduced charity rates: our way of giving back. Recent project: Let's Eat Together, Luton Foodbank × Inspire FM.</p>
      <div class="btns"><a class="btn line" href="#" data-wa="{esc(WA+"I'd like to talk about a project for our charity.")}">Talk to us about your charity {ARW}</a></div>
    </div>
  </div>
</div></section>

<section aria-labelledby="rf-h"><div class="col c">
  <h2 id="rf-h">Know a business that needs an app? <span class="t-m">£50 cash.</span></h2>
  <p class="lede">Refer a business to us. Once they sign up and their setup is done, you get £50.</p>
  <div class="btns"><a class="btn line" href="#" data-wa="{esc(WA+"I'd like to refer a business.")}">Refer a business {ARW}</a></div>
</div></section>

{enquiry('digital')}
{SNW_DIALOG}
'''
page('digital.html', 'digital', 'SMR Digital — High-end Apps & Websites, Affordable Prices',
     'High-end apps and websites, custom-built in your brand, with the back end to run it. No commission.', digital, '\n<script src="js/showcase.js" defer></script>')

# ------------------------------------------------------------------ GRAPHICS
def flip(front, back, alt_f, alt_b, w, h, width):
    return f'''<figure><button class="flip" type="button" aria-pressed="false" aria-label="Turn over: {esc(alt_f)}" style="width:{width}"><span class="fc">{img(front,alt_f,w,h)}<img class="bk" src="{back}" alt="{esc(alt_b)}" width="{w}" height="{h}" loading="lazy"></span></button><span class="fl-hint">{IC['flip']}Tap to turn over</span></figure>'''

graphics = f'''
<section class="hero intro"><div class="wrap c">
  <h1>Your brand, <span class="t-g">designed &amp; printed right.</span></h1>
  <p class="lede">Logos, print, signage and custom clothing for businesses that want to look the part. Professional quality and quick turnaround, at prices that make sense.</p>
  <a class="shot hov feat" href="#menus">
    <div class="crop" style="aspect-ratio:1800/1271">{img('assets/work/krispy-leaflet.webp','Folded takeaway menu, inside',1800,1271,lazy=False)}</div>
    <span class="cap"><b>Folded takeaway menu</b><span>Designed &amp; printed</span><span class="go">More menus {ARW}</span></span>
  </a>
  <div class="tick" style="--acc:var(--gg)"><span>High quality</span><span>Fast turnaround</span><span>Great value</span><span>Proof approved</span></div>
</div></section>

<section id="mockup" class="mkf" aria-labelledby="mk-h"><div class="wrap">
  <div class="mkf-box">
    <div class="mkf-t">
      <span class="eyebrow t-g">New · free to use</span>
      <h2 id="mk-h">Mock-up Studio.<br><span class="t-g">See it before you print.</span></h2>
      <p class="lede">Upload your logo or design and see it on a roller banner, poster, leaflet, business card and more, at true size. It all happens on your device, so nothing is uploaded.</p>
      <div class="btns"><a class="btn" href="#" data-mockup="roller">Open Mock-up Studio {ARW}</a></div>
    </div>
    <ul class="mkf-p" aria-label="Try it on">
      <li><a href="#" data-mockup="roller">Roller banner</a></li><li><a href="#" data-mockup="poster">Poster</a></li><li><a href="#" data-mockup="flyer">Leaflet</a></li>
      <li><a href="#" data-mockup="card">Business card</a></li><li><a href="#" data-mockup="menu">Menu</a></li><li><a href="#" data-mockup="sticker">Sticker</a></li>
      <li><a href="#" data-mockup="vinyl">Vinyl banner</a></li><li><a href="#" data-mockup="sign">Sign board</a></li><li><a href="#" data-mockup="aboard">A-board</a></li>
    </ul>
  </div>
</div></section>

<section aria-labelledby="ow-h"><div class="wrap c">
  <h2 id="ow-h">Real designs, for <span class="t-g">real businesses.</span></h2>
  <p class="lede">Everything below is genuine work we've designed and printed for our customers, shown at true proportions.</p>

  <div class="cat" id="cards"><h3>Business &amp; loyalty cards</h3><p>Crisp, double-sided cards that people actually keep.</p>
    <div class="gal">
      {flip('assets/work/hamzah-front.webp','assets/work/hamzah-back.webp','Hamzah Khan business card, front','Hamzah Khan business card, back',900,583,'min(400px,86vw)')}
      {flip('assets/work/chai-front.webp','assets/work/chai-back.webp','Chai Express card, front','Chai Express loyalty card, back',900,514,'min(400px,86vw)')}
      {flip('assets/work/crochet-front.webp','assets/work/crochet-back.webp','Crochet by Si business card, front','Crochet by Si business card, back',900,605,'min(400px,86vw)')}
    </div></div>

  <div class="cat" id="flyers"><h3>Leaflets &amp; flyers</h3><p>Double-sided A5 flyers that grab attention, and folded leaflets that tell the full story.</p>
    <div class="gal">
      {flip('assets/work/beefking-front.webp','assets/work/beefking-back.webp','Beef King A5 leaflet, front','Beef King A5 leaflet, back',800,1131,'min(300px,42vw)')}
      {flip('assets/work/snw-front.webp','assets/work/snw-back.webp','Smash N Wings A5 leaflet, front','Smash N Wings A5 leaflet, back',800,1131,'min(300px,42vw)')}
      <figure>{img('assets/work/medflow-1.webp','Medflow Dynamics leaflet, cover',760,1075,extra=' style="width:min(300px,42vw)"')}<figcaption>Medflow Dynamics leaflet</figcaption></figure>
    </div></div>

  <div class="cat" id="menus"><h3>Menus</h3><p>Table menus, folded takeaway menus and big wall menu boards, designed to sell.</p>
    <div class="gal" style="align-items:center">
      <figure style="width:min(900px,100%)">{img('assets/work/krispy-leaflet.webp','Folded takeaway menu, inside',1800,1271,extra=' style="width:100%"')}<figcaption>Takeaway menu, inside</figcaption></figure>
    </div>
    <div class="gal">
      {flip('assets/work/kaya-front.webp','assets/work/kaya-back.webp','Kaya Lounge A3 menu, front','Kaya Lounge A3 menu, back',900,1264,'min(300px,42vw)')}
      {flip('assets/work/timed-nye-front.webp','assets/work/timed-nye-back.webp',"Tim & Ed Cafe New Year's Eve menu, front","Tim & Ed Cafe New Year's Eve dinner menu, back",900,1277,'min(300px,42vw)')}
      <figure>{img('assets/work/chaiikhana-board.webp','Chaiikhana menu board',1000,1418,extra=' style="width:min(300px,42vw)"')}<figcaption>Chaiikhana menu board</figcaption></figure>
    </div></div>

  <div class="cat" id="banners"><h3>Banners &amp; roller banners</h3><p>Heavy-duty vinyl banners with corner eyelets, and pull-up roller banners for events and shops.</p>
    <div class="gal" style="flex-direction:column;align-items:center">
      <figure>{img('assets/work/halal-expo-banner.webp','Luton Halal Shopping Expo vinyl banner',1600,533,extra=' style="width:min(1000px,92vw)"')}<figcaption>Luton Halal Shopping Expo</figcaption></figure>
      <figure>{img('assets/work/toros-banner.webp',"Toro's Steakhouse Luton vinyl banner",1600,533,extra=' style="width:min(1000px,92vw)"')}<figcaption>Toro's Steakhouse</figcaption></figure>
    </div>
    <div class="gal">
      <figure>{img('assets/work/tutorbook-roller.webp','TutorBook roller banner',600,1411,extra=' style="width:min(190px,27vw)"')}<figcaption>TutorBook</figcaption></figure>
      <figure>{img('assets/work/raiseup-roller.webp','The Raise Up Foundation roller banner',595,1400,extra=' style="width:min(190px,27vw)"')}<figcaption>Raise Up</figcaption></figure>
      <figure>{img('assets/work/alpha360-roller.webp','Alpha 360 roller banner',595,1400,extra=' style="width:min(190px,27vw)"')}<figcaption>Alpha 360</figcaption></figure>
    </div>
    <div class="gal">
      <figure>{img('assets/work/alloy-roller.webp','Alloy Engineers banner',700,993,extra=' style="width:min(300px,62vw)"')}<figcaption>Alloy Engineers</figcaption></figure>
    </div></div>

  <div class="cat" id="posters"><h3>Posters</h3><p>Event posters, launch posters and promotional posters of any kind, designed to stop people in their tracks.</p>
    <div class="gal">
      <figure>{img('assets/work/fuegos-poster.webp','Fuegos Luton grand opening poster',900,1273,extra=' style="width:min(360px,44vw)"')}<figcaption>Fuegos, Luton</figcaption></figure>
      <figure>{img('assets/work/meeran-poster.webp','Meeran Tours Al-Aqsa tour poster',900,1125,extra=' style="width:min(380px,44vw)"')}<figcaption>Meeran Tours</figcaption></figure>
    </div></div>

  <div class="cat" id="clothing"><h3>Uniforms &amp; clothing</h3><p>Embroidered and printed workwear that makes your team look the part.</p>
    <div class="gal">{flip('assets/work/snw-polo-front.webp','assets/work/snw-polo-back.webp','Smash N Wings embroidered staff polo, front','Smash N Wings embroidered staff polo, back',700,875,'min(300px,62vw)')}
      <figure>{img('assets/work/snw-cap.webp','Smash N Wings embroidered cap',900,685,extra=' style="width:min(320px,62vw)"')}<figcaption>Smash N Wings cap</figcaption></figure></div></div>

  <div class="cat" id="stickers"><h3>Stickers</h3><p>Round, square and die-cut stickers for packaging, bags and windows, supplied on easy-peel sheets.</p>
    <div class="gal"><figure>{img('assets/work/sweetlife-sheet.webp','A sheet of round The Sweet Life stickers, four in a row, one peeled off',1619,1953,extra=' style="width:min(440px,84vw)"')}<figcaption>The Sweet Life · round stickers on a sheet</figcaption></figure></div></div>

  <div class="cat" id="signs"><h3>Shop signs</h3><p>Built-up 3D lettering and full shop fronts, designed and fitted.</p>
    <div class="gal"><figure style="width:min(1000px,100%)"><div class="crop cut" style="aspect-ratio:4/3">{img('assets/work/mrchkn-shop.webp','Mr. CHKN shop front sign',1600,1200)}</div><figcaption>Mr. CHKN</figcaption></figure></div></div>
</div></section>

<section id="services" aria-labelledby="sv-h"><div class="wrap c">
  <h2 id="sv-h">What we do.</h2>
  <div class="chips" data-filter="svcList" role="group" aria-label="Filter services"><button class="chip" type="button" data-cat="all" aria-pressed="true">All</button><button class="chip" type="button" data-cat="design" aria-pressed="false">Design</button><button class="chip" type="button" data-cat="print" aria-pressed="false">Print</button><button class="chip" type="button" data-cat="sign" aria-pressed="false">Signage</button><button class="chip" type="button" data-cat="wear" aria-pressed="false">Clothing &amp; merch</button></div>
  <ul class="svc" id="svcList" style="padding:0"><li data-cat="design"><b>Logo design</b><span>Memorable logos that work everywhere.</span></li><li data-cat="design"><b>Logo animation</b><span>Bring your logo to life for reels &amp; intros.</span></li><li data-cat="design"><b>Branding</b><span>Colours, fonts and a look that sticks.</span></li><li data-cat="design"><b>Social media graphics</b><span>Posts, stories, offers and menus.</span></li><li data-cat="print"><b>Leaflets</b><span>Flyers and leaflets that get noticed.</span></li><li data-cat="print"><b>Business cards</b><span>Premium cards that leave an impression.</span></li><li data-cat="print"><b>Menus</b><span>Takeaway, table and board menus.</span></li><li data-cat="print"><b>Posters</b><span>Any size, sharp and vibrant.</span></li><li data-cat="print"><b>Stickers</b><span>Logo, packaging and window stickers.</span></li><li data-cat="sign"><b>Banners</b><span>Indoor and outdoor, any size.</span></li><li data-cat="sign"><b>Sign boards</b><span>Shop signs that stand out on the street.</span></li><li data-cat="sign"><b>Flags</b><span>Feather flags and branded flags.</span></li><li data-cat="sign"><b>Car vinyl</b><span>Vehicle graphics and lettering.</span></li><li data-cat="sign"><b>Backdrops</b><span>Event, stage and photo backdrops.</span></li><li data-cat="sign"><b>Table cloths</b><span>Branded cloths for stalls and events.</span></li><li data-cat="wear"><b>Embroidery</b><span>Stitched logos on clothing and caps.</span></li><li data-cat="wear"><b>Uniforms &amp; custom clothing</b><span>Workwear, tees and hoodies printed or embroidered.</span></li><li data-cat="wear"><b>Tote bags</b><span>Branded bags for shops and events.</span></li><li data-cat="wear"><b>Lanyards</b><span>Printed lanyards for staff and events.</span></li><li data-cat="wear"><b>Custom air fresheners</b><span>Your logo, hanging in every car.</span></li></ul>
</div></section>

<section id="events" aria-labelledby="ev2-h"><div class="wrap c">
  <h2 id="ev2-h">Your whole stand, <span class="t-g">printed.</span></h2>
  <div class="ev-items"><span>Backdrop</span><span>Roller banner</span><span>Custom table cover</span><span>Lanyards / Uniform</span><span>Tabletop displays</span></div>
  {STAND_SCENE}
  <div class="stand-row">{img('assets/event/lanyards.webp','Printed lanyards',800,547,'ly')}{img('assets/event/stands.webp','Tabletop displays',700,551,'st')}</div>
  <div class="polas"><figure class="pola">{img('assets/event/photo1.webp','A printed stand set up at an expo',1000,808)}<figcaption>Set up and ready</figcaption></figure><figure class="pola">{img('assets/event/photo2.webp','A printed stand in use at an expo',1000,808)}<figcaption>In action at the expo</figcaption></figure></div>
  <div class="btns"><a class="btn ink" href="#ask" data-ask="Banners / sign boards / flags">Print my stand {ARW}</a></div>
</div></section>

<section aria-labelledby="hw-h"><div class="col c">
  <h2 id="hw-h">Simple. Fast. <span class="t-g">Done properly.</span></h2>
  <ol class="steps" style="padding:0">
    <li><span class="n">First</span><h3>Tell us what you need</h3><p>Send a message with your idea, sizes and quantities, or just a rough sketch. We'll come back with a quote quickly.</p></li>
    <li><span class="n">Then</span><h3>We design, you approve</h3><p>You get a digital proof to check. We tweak it until it's exactly right, and nothing prints until you're happy.</p></li>
    <li><span class="n">Done</span><h3>Printed &amp; ready</h3><p>Produced to a high standard and ready to collect or delivered, on time.</p></li>
  </ol>
  <div class="btns"><a class="btn ink" href="#ask">Get a free quote {ARW}</a></div>
</div></section>

<section id="tools" aria-labelledby="tl-h"><div class="wrap c">
  <h2 id="tl-h" style="font-size:clamp(24px,3vw,34px)">Try it before you print.</h2>
  <div class="also">
    <a href="#" data-mockup="roller"><img src="assets/ic-mockup.svg" alt="" width="44" height="44"><span><b>Mock-up Studio</b><small>Upload your design, try it on banners, cards &amp; more</small></span></a>
    <a class="pl" href="plates.html"><span><img class="wm" src="assets/smr-plates.svg" alt="SMR Plates" width="131" height="22"><small>Design your number plate online</small></span></a>
  </div>
</div></section>

{clients()}
{enquiry('graphics')}
'''
page('graphics.html', 'graphics', 'SMR Graphics — Design, Print, Signage & Clothing',
     'Logos, print, signage and custom clothing for businesses that want to look the part. Professional quality and quick turnaround.', graphics,
     extra_js='\n<script src="js/mockup.js" defer></script>', extra_head=FONTS)

# ------------------------------------------------------------------ MARKETING
Y = '<td class="y" aria-label="Included">✓</td>'; X = '<td class="x" aria-label="Not included">–</td>'
marketing = f'''
<section class="hero intro"><div class="wrap c">
  <h1>Get seen. Get followed. <span class="t-m">Grow online.</span></h1>
  <p class="lede">Adverts, social media management, content creation, automation and strategy for local businesses. We set it up, make the content and keep it posting.</p>
  <p class="catch t-m">Less stress, more money.</p>
  <a class="shot hov feat" href="#content">
    <div class="row3" style="background:#16120a;padding:clamp(18px,4vw,48px) clamp(14px,4vw,48px) 0;align-items:end">{img('assets/work/fuegos-poster.webp','Fuegos grand opening announcement',900,1273,lazy=False)}{img('assets/work/snw-front.webp','Smash N Wings Hello Luton launch artwork',800,1131,lazy=False)}{img('assets/work/timed-nye-front.webp',"Tim & Ed Cafe New Year's Eve menu",900,1277,lazy=False)}</div>
    <span class="cap"><b>Launches, offers &amp; event menus</b><span>Fuegos · Smash N Wings · Tim &amp; Ed Cafe</span><span class="go">What we make {ARW}</span></span>
  </a>
  <div class="btns"><a class="btn ink" href="#ask">Book a free chat {ARW}</a><a class="btn line" href="#plans">See the plans</a></div>
</div></section>

<section id="plans" aria-labelledby="pl-h"><div class="col c" style="width:min(820px,100% - 40px)">
  <h2 id="pl-h">Pick how much <span class="t-m">we take off your hands.</span></h2>
  <p class="lede">We set up and optimise your accounts, create the content, and keep things posting, so you can focus on running the business. TikTok, Instagram, Facebook and Google Business.</p>
  <table class="plans">
    <thead><tr><th scope="col"><span style="position:absolute;left:-9999px">What's included</span></th>
      <th scope="col"><b>Starter</b><small>Get set up</small></th>
      <th scope="col"><span class="pop">Most popular</span><b>Growth</b><small>We keep it going</small></th>
      <th scope="col"><b>Pro</b><small>Full creative</small></th></tr></thead>
    <tbody>
      <tr><td>TikTok, Instagram, Facebook &amp; Google set up</td>{Y}{Y}{Y}</tr>
      <tr><td>Branded profiles, bios &amp; highlights</td>{Y}{Y}{Y}</tr>
      <tr><td>Starter pack of posts ready to go</td>{Y}{Y}{Y}</tr>
      <tr><td>Google Business listing optimised</td>{Y}{Y}{Y}</tr>
      <tr><td>Posts &amp; stories designed for you</td>{X}{Y}{Y}</tr>
      <tr><td>Scheduled and posted for you</td>{X}{Y}{Y}</tr>
      <tr><td>Offers, menus &amp; event graphics</td>{X}{Y}{Y}</tr>
      <tr><td>Monthly check-in</td>{X}{Y}{Y}</tr>
      <tr><td>Photo shoots at your business</td>{X}{X}{Y}</tr>
      <tr><td>Creative, engaging short-form video</td>{X}{X}{Y}</tr>
      <tr><td>Social media strategy &amp; planning</td>{X}{X}{Y}</tr>
      <tr><td>Fully run accounts</td>{X}{X}{Y}</tr>
    </tbody>
    <tfoot><tr><td></td>
      <td><a class="btn line" href="#ask" data-ask="Social media: Starter">Ask</a></td>
      <td><a class="btn ink" href="#ask" data-ask="Social media: Growth">Ask</a></td>
      <td><a class="btn line" href="#ask" data-ask="Social media: Pro">Ask</a></td></tr></tfoot>
  </table>
</div></section>

<section id="content" aria-labelledby="ct-h"><div class="wrap c" style="max-width:980px">
  <h2 id="ct-h">Scroll-stopping <span class="t-m">photo &amp; video.</span></h2>
  <div class="list2" style="--acc:var(--gm)">
    <div><h3>Photo shoots</h3><p>Food, products, premises and team.</p></div>
    <div><h3>Reels &amp; TikToks</h3><p>Short, punchy videos made to perform.</p></div>
    <div><h3>Graphics &amp; stories</h3><p>Offers, menus and announcements.</p></div>
    <div><h3>Strategy</h3><p>What to post, when, and why it works.</p></div>
  </div>
  <div class="list2" style="margin-top:56px">
    <div><h3>Professional results</h3><p>Content and builds that look like a big brand, made for local businesses.</p></div>
    <div><h3>Up and running fast</h3><p>We set everything up and get you posting quickly, with no long wait.</p></div>
  </div>
</div></section>

{clients()}
{enquiry('marketing')}
'''
page('marketing.html', 'marketing', 'SMR Marketing — Adverts, Social Media & Automation',
     'Adverts, social media management, content creation, automation and strategy for local businesses. We set it up, make the content and keep it posting.', marketing)

PL_B,PL_IG,PL_USP,PL_T=__import__('ast').literal_eval(open(''+str(R/'parts/plates_parts.txt')+'').read())
plates = f'''
<section class="hero intro"><div class="wrap pl-hero">
  <div>
    <a class="back" href="graphics.html">← Back to Graphics &amp; Print</a><br>
    <h1>Plates that turn heads. <span class="t-p">Same day.</span></h1>
    <p class="lede">Show plates, standard number plates and custom registrations. Top quality at the best prices, with same-day turnaround.</p>
  </div>
  {PL_B}
</div></section>

<section aria-label="Why SMR Plates" style="padding-top:0">{PL_USP}</section>

<section id="p-insta" aria-labelledby="pi-h"><div class="wrap c">
  <h2 id="pi-h">Recent plates on <span class="t-p">Instagram.</span></h2>
  <div style="margin-top:30px;text-align:left">{PL_IG}</div>
</div></section>

<section id="p-types" aria-labelledby="pt-h"><div class="wrap c">
  <h2 id="pt-h">We do them <span class="t-p">all.</span></h2>
  <p class="lede">Mix any letters with any plate shape, then add a tint or border. Tap one to see it on your reg.</p>
  <div style="text-align:left">{PL_T}</div>
</div></section>

<section aria-labelledby="pr-h"><div class="wrap">
  <div class="regs">
    <div><h2 id="pr-h">Find your <span class="t-p">perfect reg.</span></h2><p class="lede" style="margin-left:0">Your name, your business, your initials. Tell us what you're after and we'll find the best options at the best price.</p></div>
    <form id="regSearch">
      <div class="fld"><label for="rs">What would you like your reg to say?</label><input id="rs" placeholder="e.g. SAM 1, AL1 or BIG BOSS" style="font-family:Oswald,Impact,'Arial Narrow',sans-serif;letter-spacing:.08em;text-transform:uppercase;font-size:1.25rem"></div>
      <div class="fld"><label for="rb">Budget <span class="opt">(optional)</span></label><select id="rb"><option>Not sure yet</option><option>Up to £500</option><option>£500 – £1,500</option><option>£1,500 – £5,000</option><option>£5,000+</option></select></div>
      <button class="btn ink" type="submit">Search via WhatsApp {{ARW}}</button>
    </form>
  </div>
</div></section>

{enquiry('plates')}
'''
page('plates.html', 'plates', 'SMR Plates — Show Plates, Number Plates & Private Registrations',
     'Show plates, standard number plates and custom registrations. Top quality at the best prices, with same-day turnaround.', plates,
     extra_js='\n<script src="js/plate.js" defer></script>\n<script src="js/plates.js" defer></script>',
     extra_head=FONTS+'\n<link rel="stylesheet" href="css/plates.css">', body_cls='pl')
print('built')

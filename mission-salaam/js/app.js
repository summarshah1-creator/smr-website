/* Mission Salaam site app: hash router, page templates and interactions. Reads everything from window.MS. */
(function(){
'use strict';
const D=window.MS;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gbp=(n,dp)=>'£'+(dp?(+n).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}):Math.round(+n).toLocaleString('en-GB'));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const view=$('#view'), shell=$('#events-shell');
const SIZES={};
const ph=(name,{tall,cls='',alt='',rv=true,badge}={})=>{const f='media/photos/'+name+(tall?'-tall':'')+'.webp';return `<figure class="ph ${tall?'tall':''} ${rv?'rv':''} ${cls}">${badge?`<span class="badge">${esc(badge)}</span>`:''}<img src="${f}" alt="${esc(alt)}" loading="lazy" decoding="async"></figure>`};
const appeal=s=>D.appeals.find(a=>a.slug===s);
const typeName={zakat:'Zakat',sadaqah:'Sadaqah',jariyah:'Sadaqah Jariyah',monthly:'Monthly',weekly:'Weekly',emergency:'Emergency'};
const tagList=a=>`<ul class="tags" aria-label="Ways to give">${(a.emergency?['emergency']:[]).concat(a.tags).map(t=>`<li class="t-${t}">${typeName[t]}</li>`).join('')}</ul>`;
const appealHref=a=>a.route||('#/appeal/'+a.slug);

/* icons: drawn for this site, line weight matched */
const I={
 arrowL:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>',
 share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/></svg>',
 copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/></svg>',
 play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l15 8-15 8z"/></svg>',
 speak:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
 globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/></svg>',
 heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>',
 walk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6-2-3 1-4 3 2 3 1M12 15l3 6M11 8l-3 3-2 0"/></svg>',
 cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="5" width="17" height="15"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
 ig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".9" fill="currentColor"/></svg>',
 fb:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21z"/></svg>',
 wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20l1.2-3.6A8 8 0 1 1 8 19z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8c-1-.4-2.3-1.7-2.7-2.7l.8-1-1-2z" fill="currentColor" stroke="none"/></svg>',
 yt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/></svg>',
 foot:'<svg viewBox="0 0 52 22" fill="currentColor" aria-hidden="true"><ellipse cx="8" cy="15" rx="4" ry="6" transform="rotate(-80 8 15)"/><circle cx="14.5" cy="11.8" r="1.4"/><circle cx="14.8" cy="15" r="1.2"/><ellipse cx="30" cy="7" rx="4" ry="6" transform="rotate(-100 30 7)"/><circle cx="36.5" cy="9.8" r="1.4"/><circle cx="36.8" cy="6.6" r="1.2"/><circle cx="47" cy="14" r="1.6"/></svg>'
};
const socIcon={instagram:I.ig,facebook:I.fb,whatsapp:I.wa,youtube:I.yt};

/* ---------- toast / copy / share ---------- */
let tt;function toast(t){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.append(el)}el.textContent=t;el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,2600)}
async function copy(t,msg='Copied'){try{await navigator.clipboard.writeText(t);toast(msg)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{document.execCommand('copy');toast(msg)}catch(_){toast('Select the text and copy it')}a.remove()}}
function shareUrl(path){return D.org.web+'/'+(path||'')}
async function share(title,hash){const url=location.href.split('#')[0]+(hash||location.hash);if(navigator.share){try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}}copy(url,'Link copied')}

/* ---------- shared fragments ---------- */
function backbar(crumbs){return `<div class="backbar"><div class="wrap"><button type="button" data-back>${I.arrowL}Back</button><ol class="crumbs"><li><a href="#/">Home</a></li>${crumbs.map((c,i)=>i===crumbs.length-1?`<li aria-current="page">${esc(c[0])}</li>`:`<li><a href="${c[1]}">${esc(c[0])}</a></li>`).join('')}</ol></div></div>`}
const EXPLORE=[
 ['Appeals','#/appeals','eid-gifts-gaza','Every appeal, by country and by the way you want to give.'],
 ['Zakat calculator','#/zakat','food-pack-family-sindh','Work out your Zakat and see where it can go.'],
 ['Hijrah Walk','#/hijrah-walk','jordan-imam-girl','500km on foot for widows and orphans.'],
 ['Build a Masjid','#/appeal/build-a-masjid','masjid-abdul-hannan-uganda','Over 30 masjids, each with a name plate.'],
 ['Events','#events','meal-crowd-sindh','Light of the Qur’an, 30 January in Luton.'],
 ['Volunteer','#/volunteer','pakistan-meal-boxes','In Luton or on the ground in Jordan, Pakistan and Uganda.'],
 ['About us','#/about','imam-warehouse','Who we are, our trustees and our accounts.'],
 ['Safe Water','#/appeal/safe-water-projects','solar-well-girls','Hand pumps from £120 with your name on them.']];
function explore(skip){const list=EXPLORE.filter(e=>e[1]!==skip).slice(0,3);return `<section class="sec tight explore"><div class="wrap"><h2 style="font-size:clamp(28px,3vw,40px);margin:22px 0 26px">Keep exploring</h2><div class="grid">${list.map(e=>`<a href="${e[1]}">${ph(e[2])}<h3>${esc(e[0])}</h3><p class="mute small" style="margin-top:6px">${esc(e[3])}</p></a>`).join('')}</div></div></section>`}
function hadithBand(h=D.hadithBand,pre='The Prophet ﷺ said:'){return `<section class="sec hadith"><div class="wrap"><p class="hpre">${esc(pre)}</p><q>${esc(h.text)}</q><p>${esc(h.ref)}</p></div></section>`}
function quote(q){return q?`<blockquote class="qt">“${esc(q.text)}”<cite>${esc(q.ref)}</cite></blockquote>`:''}
function appealItem(a,ex){const exb=ex?exampleBar(a):'';return `<article class="ap" data-tags="${a.tags.join(' ')}${a.emergency?' emergency':''}"><a href="${appealHref(a)}" tabindex="-1" aria-hidden="true">${ph(a.img,{badge:a.emergency?'Emergency':''})}</a>${tagList(a)}<h3><a href="${appealHref(a)}">${esc(a.title)}</a></h3><p>${esc(a.short)}</p>${exb}<div class="unit"><b>${gbp(a.unit.amt)}</b><span>${esc(a.unit.text)}</span></div><div class="row"><a class="btn sm" href="${a.external?a.route:'#/donate?a='+a.slug+'&amt='+a.unit.amt}">Give</a><button class="textbtn" data-share="${esc(a.title)}" data-hash="${appealHref(a)}">${I.share}Share</button></div></article>`}
function exampleBar(a){let h=0;for(const c of a.slug)h=(h*31+c.charCodeAt(0))%997;const pct=25+h%60, tgt=[5000,10000,15000,25000][h%4];return `<div><span class="example">Example figures</span><div class="bar" role="img" aria-label="Example progress ${pct}%"><i style="width:${pct}%"></i></div><span class="small mute">Example: ${gbp(tgt*pct/100)} of ${gbp(tgt)}</span></div>`}

/* ---------- pages ---------- */
const P={};
P.home=()=>{
 const H=D.hijrah, lead=appeal('gaza-emergency');
 const list=['emergency-winter-aid-for-gaza-refugees','pakistan-floods','build-a-masjid','safe-water-projects','food-packs','orphan-care'].map(appeal);
 const ev=(window.__events||[]).find(e=>e.id==='light-of-the-quran-2027');
 return `
<section class="hero on-dark" aria-labelledby="h1">
 <div class="ar-mark" aria-hidden="true">سلام</div>
 <canvas id="mark" aria-hidden="true"></canvas>
 <div class="wrap"><div>
  <h1 id="h1">Salaam means peace. <span class="l2">We carry yours to <span class="rot" id="rot"><span>${esc(D.places[0])}</span></span></span></h1>
  <p class="sub">A Luton charity founded by Imam Ehsan. Your Zakat and Sadaqah become flour in Gaza, hand pumps in Sindh, homes for widows in Azad Kashmir and masjids in Uganda, handled as an Amanah from the moment you give.</p>
  <div class="acts"><a class="btn" href="#/donate">Donate</a><a class="btn line" href="#/zakat">Calculate Zakat</a></div>
 </div><div></div></div>
 <div class="stats"><div class="wrap">${D.impact.map(s=>`<div class="s"><b data-count="${s.n}" data-suffix="${s.suffix}">${s.n.toLocaleString('en-GB')}${s.suffix}</b><span>${esc(s.label)}</span></div>`).join('')}<p class="note">Registered charity ${D.org.charityNo}.</p></div></div>
</section>

${walkBand()}

<section class="sec" aria-labelledby="ways-h"><div class="wrap">
 <div class="shead"><h2 id="ways-h">Give the way your faith asks</h2><p>Every gift can be marked as Zakat, Sadaqah, Lillah or Kaffarah when you give. Not sure what you owe? Start with the calculator.</p></div>
 <ul class="ways">${D.types.map(t=>`<li><a href="${t.route}"><span class="n">${esc(t.name)}</span><span class="d">${esc(t.line)}</span><span class="ar" lang="ar">${t.ar}</span><span class="go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span></a></li>`).join('')}</ul>
</div></section>

<section class="sec" style="padding-top:0" aria-labelledby="ap-h"><div class="wrap">
 <div class="shead"><h2 id="ap-h">Where your money is going this winter</h2><p>${D.appeals.length} appeals. Each one says what a single gift does, in pounds and in plates, pumps and bricks.</p></div>
 <article class="lead-appeal"><a href="${appealHref(lead)}" tabindex="-1" aria-hidden="true">${ph(lead.img,{badge:'Emergency'})}</a><div class="tx">${tagList(lead)}<h3><a href="${appealHref(lead)}" style="text-decoration:none">${esc(lead.title)}</a></h3><p style="color:#e3d8ea">${esc(lead.body[1])}</p><div class="unit"><b>${gbp(lead.unit.amt)}</b><span>${esc(lead.unit.text)}</span></div><div class="row" style="display:flex;gap:16px;margin-top:18px;align-items:center"><a class="btn" href="#/donate?a=${lead.slug}&amt=${lead.unit.amt}">Give to Gaza</a><a class="lnk" href="${appealHref(lead)}">Read the appeal</a></div></div></article>
 <div class="agrid">${list.map(a=>appealItem(a)).join('')}</div>
 <p style="margin-top:44px"><a class="btn purple" href="#/appeals">See all ${D.appeals.length} appeals</a></p>
</div></section>

<section class="sec founder" aria-labelledby="f-h"><div class="ar-bg ar" aria-hidden="true">محبة</div><div class="wrap">
 ${ph('imam-warehouse',{tall:true,alt:'Imam Ehsan in a Gaza aid warehouse beside a Mission Salaam banner'})}
 <div><h2 id="f-h" class="sr">A letter from our founder</h2><blockquote>${D.founderLetter.map(p=>`<p>${esc(p)}</p>`).join('')}</blockquote><p class="sig">Imam Ehsan, founder of Mission Salaam</p><p style="margin-top:20px"><a class="lnk" href="#/about">Our story and trustees</a></p></div>
</div></section>

<section class="sec on-dark" aria-labelledby="m-h" style="padding-bottom:clamp(48px,6vw,90px)">
 <div class="wrap"><div class="shead"><h2 id="m-h">Over 30 masjids, each with a name above the door</h2><p>Donors choose the name on the plaque and receive a video of the finished masjid with its first worshippers. Drag or scroll to see them.</p></div></div>
 <div class="plaques" id="plaques" tabindex="0" aria-label="Masjids built by Mission Salaam donors">${D.masjids.map(m=>`<figure>${ph(m[0],{alt:m[1]+', '+m[2],rv:false})}<figcaption><b>${esc(m[1])}</b><span>${esc(m[2])}</span></figcaption></figure>`).join('')}</div>
 <div class="wrap" style="margin-top:26px"><a class="btn" href="#/appeal/build-a-masjid">Build a masjid</a></div>
</section>

<section class="sec" aria-labelledby="j-h"><div class="wrap">
 <div class="shead"><h2 id="j-h">See it reach them</h2><p>What happens to your donation, from your phone in Luton to a family in Sindh.</p></div>
 <ol class="journey">${D.journey.map((s,i)=>`<li><div class="no">${String(i+1).padStart(2,'0')}${I.foot}</div><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p></li>`).join('')}</ol>
</div></section>

<section class="sec" style="background:var(--paper-2)" aria-labelledby="e-h"><div class="wrap split">
 <div class="poster"><a href="#event-light-of-the-quran-2027"><img src="media/campaign/light-of-the-quran-poster.webp" alt="Light of the Qur'an poster: Sheikh Qari Mohammad Ayyub Asif, Saturday 30 January 2027, 6pm, Crescent Hall, Luton, tickets £8" loading="lazy" width="1000" height="1500"></a></div>
 <div>
  <h2 id="e-h">Light of the Qur’an</h2>
  <div class="evdate"><b>30</b><span>January 2027</span><span>Saturday, 6pm</span></div>
  <p class="lead">An evening of Qur’anic recitation for peace and guidance with world-renowned reciter Sheikh Qari Mohammad Ayyub Asif, in aid of the widows and orphans of Gaza and Pakistan.</p>
  <dl class="kv"><dt>Where</dt><dd>Crescent Hall, 50 Dunstable Road, Luton LU1 1EF</dd><dt>Tickets</dt><dd>£8 per person</dd></dl>
  <p style="display:flex;gap:16px;flex-wrap:wrap;align-items:center"><a class="btn purple" href="#event-light-of-the-quran-2027">Book tickets</a><a class="lnk" href="#events">All events</a></p>
  <h3 style="margin:44px 0 6px">Come with us</h3>
  <p class="mute">We take volunteers on our aid deployments. Ask for the information pack on costs, dates and requirements.</p>
  <ul class="deps">${D.deployments.map(d=>`<li>${ph(d.img,{rv:false})}<div><h4>${esc(d.place)}</h4><p>${esc(d.text)}</p></div><a class="btn sm line" href="#/volunteer?d=${d.id}">Express interest</a></li>`).join('')}</ul>
 </div>
</div></section>

<section class="sec" aria-labelledby="d-h"><div class="wrap doc">
 ${video()}
 <div><h2 id="d-h" style="font-size:clamp(30px,3.4vw,48px)">On Islam Channel Urdu</h2><p class="lead" style="margin-top:16px">${esc(D.documentary.text)}</p><p class="mute">Watch the stories behind the work, and see where your Sadaqah and Zakat really go.</p></div>
</div></section>

<section class="sec" style="padding-top:0" aria-labelledby="s-h"><div class="wrap">
 <div class="shead"><h2 id="s-h">From the field</h2><p>Updates from Imam Ehsan and the teams on the ground.</p></div>
 ${storiesBlock()}
</div></section>

${hadithBand()}

<section class="sec cream-band" style="background:var(--cream)" aria-labelledby="v-h"><div class="wrap">
 <div class="shead one"><h2 id="v-h">In donors’ own words</h2></div>
 <div class="voices">${D.voices.map(v=>`<blockquote>${esc(v.text)}<cite>${esc(v.who)}<small>Shared on ${esc(v.src)}</small></cite></blockquote>`).join('')}</div>
</div></section>

<section class="sec tight pband" aria-labelledby="p-h"><div class="wrap"><div class="shead"><h2 id="p-h" style="font-size:clamp(26px,2.6vw,36px)">Partners</h2><p class="small">Select a partner to read about the work we do together.</p></div></div>${partnersStrip()}</section>`};

function walkBand(){const H=D.hijrah,st=walkState(),pct=Math.min(100,H.raised/H.target*100);
 return `<section class="sec walk" aria-labelledby="w-h"><div class="wrap">
 <div><h2 id="w-h">Every step is for widows and orphans</h2><p class="meta">Imam Ehsan walks the 500km Hijrah route from Makkah to Madinah, 23 December 2026 to 3 January 2027, for the widows, orphans and refugees of Gaza and the needy of Pakistan. ${esc(H.zakat)}.</p>
 <div class="acts"><a class="btn" href="${H.url}" target="_blank" rel="noopener">Sponsor the walk</a><a class="btn line" href="#/hijrah-walk">Follow the route</a></div></div>
 <div>${routeSvg(st)}
  <div class="money"><b data-count="${H.raised}" data-prefix="£">${gbp(H.raised)}</b><span class="of">raised of ${gbp(H.target)} target</span><div class="bar" role="img" aria-label="${Math.round(H.raised/H.target*100)}% of target"><i data-w="${pct}"></i></div><div class="facts"><span>${H.donors} donors</span><span>${H.fundraisers} fundraisers</span><span>${esc(st.label)}</span></div></div>
  <p class="src">Figures from the walk’s fundraising page on ${esc(D.asOf)}.</p></div>
</div></section>`}
function walkState(){const H=D.hijrah,s=new Date(H.start),e=new Date(H.end),n=new Date();const days=Math.round((e-s)/864e5);
 if(n<s){const d=Math.ceil((s-n)/864e5);return {p:0,label:d===1?'Starts tomorrow':'Starts in '+d+' days',day:0,days}}
 if(n>e)return {p:1,label:'Arrived in Madinah',day:days,days};
 const p=(n-s)/(e-s);return {p,label:'Day '+(Math.floor((n-s)/864e5)+1)+' of '+days+', about '+Math.round(p*H.km)+'km in (estimated)',day:Math.floor((n-s)/864e5)+1,days}}
function routeSvg(st,dark){const x=40+st.p*520;const c=dark?'#FFCC08':'#380D4C';
 return `<div class="route"><svg viewBox="0 0 600 80" role="img" aria-label="Route from Makkah through Al-Abwa to Madinah. ${esc(st.label)}"><path d="M40 52 C150 20, 230 70, 300 44 S470 18, 560 40" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
 <path d="M40 52 C150 20, 230 70, 300 44 S470 18, 560 40" fill="none" stroke="${c}" stroke-width="5" pathLength="1" stroke-dasharray="${st.p} 1" />
 ${[[40,52],[300,44],[560,40]].map(p=>`<rect x="${p[0]-7}" y="${p[1]-7}" width="14" height="14" fill="${dark?'#22072F':'#FFCC08'}" stroke="${c}" stroke-width="3"/>`).join('')}
 <g transform="translate(${x-12} ${st.p?18:12})" fill="${c}"><path d="M12 0l9 9h-6v12H9V9H3z"/></g></svg><div class="nodes"><span>Makkah</span><span>Al-Abwa</span><span>Madinah</span></div></div>`}
function storiesBlock(){const n=D.news;const b=n[0];return `<div class="stories"><a class="big" href="#/news/${b.slug}">${ph(b.img)}<span class="date" style="margin-top:14px">${fmtDate(b.date)}, ${esc(b.kind)}</span><h3>${esc(b.title)}</h3><p class="mute">${esc(b.body[0])}</p></a><div class="list">${n.slice(1,4).map(s=>`<a class="sm" href="${s.live?s.live:'#/news/'+s.slug}" ${s.live?'target="_blank" rel="noopener"':''}>${ph(s.img,{rv:false})}<div><span class="date">${fmtDate(s.date)}</span><h3>${esc(s.title)}</h3></div></a>`).join('')}<p><a class="lnk" href="#/news">All news and articles</a></p></div></div>`}
function fmtDate(s){return new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}
function video(){const d=D.documentary;const live=/missionsalaam\.org\.uk$/.test(location.hostname);return `<div><div class="vid" data-yt="${d.id}">${ph('masjid-interior-africa',{rv:false,alt:''})}${live?`<button type="button" data-play aria-label="Play: ${esc(d.title)}"><span class="pl">${I.play}</span></button>`:`<a class="play" href="https://www.youtube.com/watch?v=${d.id}" target="_blank" rel="noopener" aria-label="Watch on YouTube: ${esc(d.title)}"><span class="pl">${I.play}</span></a>`}</div><p class="cap">${live?'':'The film plays here on the live site. In this preview it opens on YouTube.'}</p></div>`}
function partnersStrip(){const items=D.partners.map(p=>`<button type="button" data-partner="${p.id}" aria-label="${esc(p.name)}: about this partner">${p.logo?`<img src="${p.logo}" alt="${esc(p.name)}" class="${p.id==='luton-quran-academy'?'wide':''}" draggable="false">`:`<span class="wordmark">${esc(p.name)}<small>${esc(p.role)}</small></span>`}</button>`).join('');return `<div class="partners" id="partners"><div class="ptrack">${items}${items}${items}${items}</div></div>`}

P.appeals=(q)=>{const f=q.get('type')||'all';const ex=sessionStorage.getItem('ms-ex')==='1';
 const F=[['all','All'],['emergency','Emergency'],['zakat','Zakat'],['sadaqah','Sadaqah'],['jariyah','Sadaqah Jariyah'],['monthly','Monthly']];
 return backbar([['Appeals']])+`<section class="phead"><div class="wrap"><h1>Appeals</h1><p class="lead">Choose where your money goes. Every appeal shows what one gift buys, and every donation can be marked as Zakat, Sadaqah, Lillah or Kaffarah.</p></div></section>
 <section class="sec" style="padding-top:0"><div class="wrap">
 <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-end"><div class="filters" role="group" aria-label="Filter appeals" style="flex:1">${F.map(x=>`<button type="button" data-f="${x[0]}" aria-pressed="${f===x[0]}">${x[1]}</button>`).join('')}</div>
 <div style="margin-bottom:36px"><span class="small mute" style="margin-right:8px">Figures</span><span class="viewtog" role="group" aria-label="Figures view"><button type="button" data-ex="0" aria-pressed="${!ex}">As it is now</button><button type="button" data-ex="1" aria-pressed="${ex}">Example</button></span></div></div>
 ${ex?'<p class="notice">Example view: the progress bars below are made-up figures to show how appeal targets would look once Mission Salaam publishes them. They are not real totals.</p>':''}
 <div class="agrid" id="agrid">${D.appeals.map(a=>appealItem(a,ex)).join('')}</div><p id="noap" class="mute" hidden>No appeals match this filter.</p>
 </div></section>`+explore('#/appeals')};

P.appeal=(q,slug)=>{const a=appeal(slug);if(!a)return P.notfound();if(a.route&&a.slug!=='jummah-giving')return P.hijrah(q);if(a.slug==='jummah-giving')return P.jummah(q);
 const opts=(a.options||[]).map((o,i)=>`<li><button type="button" data-opt="${i}" aria-pressed="false"><b>${o[0]?gbp(o[0]):'Any'}</b><span>${esc(o[1])}${o[3]==='monthly'?'<em>Monthly</em>':''}</span><small>${esc(o[2])}</small></button></li>`).join('');
 return backbar([['Appeals','#/appeals'],[a.title]])+`<section class="ahero">${ph(a.img,{rv:false,alt:a.title})}<div class="box"><div>${tagList(a).replace('class="tags"','class="tags" style="color:#d9cfe0"')}<h1>${esc(a.title)}</h1><p class="lead">${esc(a.short)}</p></div></div></section>
 <section class="sec"><div class="wrap alayout"><div>
  ${a.imgNote?`<p class="small mute">Photo note: ${esc(a.imgNote)}.</p>`:''}
  <h2 style="font-size:clamp(26px,2.6vw,36px);margin-bottom:16px">Choose a gift</h2><ul class="menu" id="opts">${opts}</ul>
  <div class="prose">${(a.body||[]).map(p=>`<p>${esc(p)}</p>`).join('')}${quote(a.quote)}</div>
  ${a.gallery?`<h2 style="font-size:clamp(26px,2.6vw,36px);margin:40px 0 16px">From this appeal</h2><div class="gal">${a.gallery.map(g=>`<button type="button" data-lb="${g}" style="all:unset;display:block;cursor:zoom-in" aria-label="Enlarge photo">${ph(g)}</button>`).join('')}</div>`:''}
  <p style="margin-top:30px;display:flex;gap:18px;flex-wrap:wrap"><button class="textbtn" data-share="${esc(a.title)}" data-hash="#/appeal/${a.slug}">${I.share}Share this appeal</button><a class="textbtn" href="https://wa.me/?text=${encodeURIComponent(a.title+': '+shareUrl('#/appeal/'+a.slug))}" target="_blank" rel="noopener">${I.wa}Send on WhatsApp</a></p>
 </div><aside>${donateBox(a)}</aside></div></section>`+explore('#/appeal/'+a.slug)};

function donateBox(a){const o=a.options||[];return `<div class="dbox" id="dbox" data-slug="${a.slug}"><div class="hd">Give to ${esc(a.title)}</div><div class="bd">
 <div class="seg" role="group" aria-label="How often"><button type="button" data-freq="once" aria-pressed="true">One-off</button><button type="button" data-freq="monthly" aria-pressed="false">Monthly</button></div>
 <div class="fld money-in"><label for="db-amt">Amount</label><span style="top:calc(50% + 14px)">£</span><input id="db-amt" inputmode="decimal" value="${a.unit.amt}" autocomplete="off"></div>
 <p class="small" id="db-unit" style="min-height:2.6em">${esc(a.unit.text)}</p>
 <div class="fld"><label for="db-type">Give it as</label><select id="db-type"><option>Sadaqah</option><option>Zakat</option><option>Lillah</option><option>Kaffarah</option><option>General donation</option></select></div>
 <a class="btn" style="width:100%" id="db-go" href="#/donate">Continue</a>
 <p class="hint">Gift Aid and your details come next. Nothing is charged in this preview.</p></div></div>`}

/* ---------- donate flow ---------- */
const DS={step:1,slug:'',opt:-1,amt:'',freq:'once',type:'Sadaqah',ga:false,name:'',house:'',post:'',email:'',phone:'',note:''};
P.donate=(q)=>{DS.step=1;if(q.get('a')){DS.slug=q.get('a')}if(q.get('amt'))DS.amt=q.get('amt');if(q.get('f'))DS.freq=q.get('f');if(q.get('t'))DS.type=q.get('t');if(!DS.slug)DS.slug='gaza-emergency';
 return backbar([['Donate']])+`<section class="phead" style="padding-bottom:24px"><div class="wrap"><h1>Donate</h1><p class="lead">Three short steps. Gift Aid adds 25% if you pay UK tax.</p></div></section><section class="sec" style="padding-top:0"><div class="wrap alayout"><div id="dflow"></div><aside><div class="dbox"><div class="hd">Your gift</div><div class="bd" id="dsum"></div></div></aside></div></section>`};
function appealOpts(sel){const g=[['Emergencies',D.appeals.filter(a=>a.emergency)],['Appeals',D.appeals.filter(a=>!a.emergency)]];return `<option value="where-most-needed" ${sel==='where-most-needed'?'selected':''}>Where Most Needed</option>`+g.map(x=>`<optgroup label="${x[0]}">${x[1].filter(a=>!a.external).map(a=>`<option value="${a.slug}" ${a.slug===sel?'selected':''}>${esc(a.title)}</option>`).join('')}</optgroup>`).join('')}
function dAppeal(){return appeal(DS.slug)||{title:'Where Most Needed',slug:'where-most-needed',options:[[25,'Where Most Needed',''],[50,'Where Most Needed',''],[100,'Where Most Needed','']],unit:{amt:50,text:'Sent to the most pressing need this month'}}}
function dAmt(){const v=parseFloat(String(DS.amt).replace(/[^0-9.]/g,''));return isFinite(v)?v:0}
function renderDonate(){const el=$('#dflow');if(!el)return;const a=dAppeal();const amt=dAmt();
 const steps=`<ol class="steps">${['Your gift','Your details','Check and pay'].map((s,i)=>`<li ${DS.step===i+1?'aria-current="step"':''}>${s}</li>`).join('')}</ol>`;
 if(DS.step===1){const amts=[...new Set((a.options||[]).map(o=>o[0]).filter(Boolean))].slice(0,6);if(amts.length<3)amts.push(25,50,100);
  el.innerHTML=steps+`<div class="fld"><label for="d-ap">Appeal</label><select id="d-ap">${appealOpts(DS.slug)}</select><p class="hint">The Hijrah Walk is sponsored on its own fundraising page. <a class="lnk" href="#/hijrah-walk">Go to the walk</a></p></div>
  <div class="seg" role="group" aria-label="How often"><button type="button" data-freq="once" aria-pressed="${DS.freq==='once'}">One-off</button><button type="button" data-freq="monthly" aria-pressed="${DS.freq==='monthly'}">Monthly</button></div>
  <p class="lbl">Amount</p><div class="amts">${[...new Set(amts)].slice(0,6).map(v=>`<button type="button" data-amt="${v}" aria-pressed="${dAmt()===v}">${gbp(v)}</button>`).join('')}</div>
  <div class="fld money-in"><label for="d-amt" class="sr">Other amount</label><span>£</span><input id="d-amt" inputmode="decimal" placeholder="Other amount" value="${esc(DS.amt)}"></div><p class="small" id="d-unit">${esc(unitFor(a,amt))}</p>
  <div class="fld"><label for="d-type">Give it as</label><select id="d-type">${['Sadaqah','Zakat','Lillah','Kaffarah','General donation'].map(t=>`<option ${t===DS.type?'selected':''}>${t}</option>`).join('')}</select><p class="hint">Zakat you mark here is passed on as Zakat.</p></div>
  <p class="err" id="d-err" hidden></p><button class="btn" id="d-next">Continue to your details</button>`}
 if(DS.step===2){el.innerHTML=steps+`<div class="cols2" style="gap:0 16px"><div class="fld"><label for="d-name">Full name</label><input id="d-name" autocomplete="name" value="${esc(DS.name)}"></div><div class="fld"><label for="d-email">Email</label><input id="d-email" type="email" autocomplete="email" value="${esc(DS.email)}"><p class="hint">For your receipt.</p></div></div>
  ${gaBlock(amt)}
  <p class="err" id="d-err" hidden></p><p style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button class="btn" id="d-next">Check your gift</button><button class="textbtn" id="d-prev">Back</button></p>`}
 if(DS.step===3){const msg=summaryText();el.innerHTML=steps+`<div class="notice"><b>This is a preview.</b> On the live site, this step opens secure card payment and sets up any monthly gift. Nothing has been charged and nothing has been sent.</div>
  <p>You can copy your pledge, or email it to Mission Salaam so the team can contact you.</p><div class="pre" id="d-pre">${esc(msg)}</div>
  <p style="display:flex;gap:12px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="d-copy">${I.copy}Copy pledge</button><a class="btn line" href="mailto:${D.org.email}?subject=${encodeURIComponent('Donation pledge: '+a.title)}&body=${encodeURIComponent(msg)}">Open in email</a><button class="textbtn" id="d-prev">Change details</button></p>`}
 dSum();wireDonate()}
function gaBlock(amt,prefix='d'){const up=amt*0.25;return `<div class="ga" id="${prefix}-ga"><label class="chk"><input type="checkbox" id="${prefix}-gaon" ${DS.ga?'checked':''}><span>${esc(D.giftAid.short)}</span><span class="up" id="${prefix}-gaup">+${gbp(up,1)}</span></label>
 <details><summary>Read the Gift Aid declaration</summary><p class="decl">${esc(D.giftAid.decl.replace('{amt}',gbp(amt,1)))}</p><p class="decl">${esc(D.giftAid.notes)}</p></details>
 <div class="gaf" id="${prefix}-gaf" ${DS.ga?'':'hidden'}><div class="fld"><label for="${prefix}-gname">Full name</label><input id="${prefix}-gname" autocomplete="name" value="${esc(DS.name)}"></div><div class="fld"><label for="${prefix}-house">House name or number</label><input id="${prefix}-house" autocomplete="address-line1" value="${esc(DS.house)}"></div><div class="fld"><label for="${prefix}-post">Postcode</label><input id="${prefix}-post" autocomplete="postal-code" value="${esc(DS.post)}" style="text-transform:uppercase"></div></div></div>`}
function unitFor(a,amt){const o=(a.options||[]).find(o=>o[0]===amt);if(o)return o[1]+': '+o[2];if(a.unit&&amt>=a.unit.amt&&a.unit.amt>0){const k=Math.floor(amt/a.unit.amt);return k>1?k+' × '+a.unit.text.charAt(0).toLowerCase()+a.unit.text.slice(1):a.unit.text}return amt?'Every pound goes towards '+a.title+'.':''}
function summaryText(){const a=dAppeal(),amt=dAmt();return ['Mission Salaam donation pledge','Appeal: '+a.title,'Amount: '+gbp(amt,1)+(DS.freq==='monthly'?' every month':' one-off'),'Given as: '+DS.type,'Gift Aid: '+(DS.ga?'Yes, +'+gbp(amt*.25,1)+' (declaration agreed)':'No'),'Name: '+DS.name,'Email: '+DS.email,DS.ga?'Home: '+DS.house+', '+DS.post.toUpperCase():''].filter(Boolean).join('\n')}
function dSum(){const s=$('#dsum');if(!s)return;const a=dAppeal(),amt=dAmt();s.innerHTML=`<p style="font:600 20px/1.1 var(--display);text-transform:uppercase;margin-bottom:6px">${esc(a.title)}</p><p class="small mute">${esc(unitFor(a,amt))}</p><div class="sumline"><span>${DS.freq==='monthly'?'Monthly':'One-off'} ${esc(DS.type)}</span><span>${gbp(amt,1)}</span></div>${DS.ga&&amt?`<div class="sumline"><span>Gift Aid on ${gbp(amt,1)} donation</span><span>+${gbp(amt*.25,1)}</span></div>`:''}<div class="sumline tot"><span>Mission Salaam receives</span><span>${gbp(amt*(DS.ga?1.25:1),1)}</span></div>`}
function wireDonate(){const el=$('#dflow');
 $$('[data-freq]',el).forEach(b=>b.onclick=()=>{DS.freq=b.dataset.freq;renderDonate()});
 $$('[data-amt]',el).forEach(b=>b.onclick=()=>{DS.amt=b.dataset.amt;renderDonate()});
 const ap=$('#d-ap',el);if(ap)ap.onchange=()=>{DS.slug=ap.value;renderDonate()};
 const am=$('#d-amt',el);if(am)am.oninput=()=>{DS.amt=am.value;$$('[data-amt]',el).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.amt===dAmt()));$('#d-unit').textContent=unitFor(dAppeal(),dAmt());dSum()};
 const ty=$('#d-type',el);if(ty)ty.onchange=()=>{DS.type=ty.value;dSum()};
 const bind=(id,k)=>{const i=$('#'+id,el);if(i)i.oninput=()=>{DS[k]=i.value;if(k==='name'){const o=$('#'+(id==='d-name'?'d-gname':'d-name'),el);if(o&&o!==i)o.value=i.value}dSum()}};bind('d-name','name');bind('d-email','email');bind('d-gname','name');bind('d-house','house');bind('d-post','post');
 const ga=$('#d-gaon',el);if(ga)ga.onchange=()=>{DS.ga=ga.checked;$('#d-gaf').hidden=!DS.ga;dSum()};
 const nx=$('#d-next',el);if(nx)nx.onclick=()=>{const er=$('#d-err');let m='';
  if(DS.step===1){if(dAmt()<1)m='Enter an amount of £1 or more.'}
  if(DS.step===2){if(!DS.name.trim())m='Enter your full name.';else if(!/^\S+@\S+\.\S+$/.test(DS.email))m='Enter an email address so we can send your receipt.';else if(DS.ga&&(!DS.house.trim()||!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(DS.post.trim())))m='For Gift Aid, add your house name or number and a UK postcode, or untick Gift Aid.'}
  if(m){er.textContent=m;er.hidden=false;return}DS.step++;renderDonate();$('#dflow').scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'})};
 const pv=$('#d-prev',el);if(pv)pv.onclick=()=>{DS.step--;renderDonate()};
 const cp=$('#d-copy',el);if(cp)cp.onclick=()=>copy(summaryText(),'Pledge copied')}

/* ---------- zakat ---------- */
P.zakat=()=>{const Z=D.zakat,N=Z.nisab;const ra=D.rates;
 const row=(id,l)=>`<div class="zrow"><label for="z-${id}">${l}</label><div class="fld money-in" style="margin:0"><span>£</span><input id="z-${id}" data-z="${id}" inputmode="decimal" placeholder="0"></div></div>`;
 return backbar([['Zakat']])+`<section class="phead"><div class="wrap"><h1>Zakat</h1><p class="lead">Zakat is an obligatory charity that eligible Muslims give once a year: 2.5% of wealth held above the Nisab for a lunar year. It purifies wealth, and it is one of the five pillars of Islam.</p>
 <div class="nisab"><div><span class="small">Silver Nisab (${N.silverG}g)</span><b>${gbp(N.silver,1)}</b></div><div><span class="small">Gold Nisab (${N.goldG}g)</span><b>${gbp(N.gold,1)}</b></div></div><p class="small mute">Values published by Mission Salaam from live metal prices on ${esc(N.date)}. Many scholars recommend the silver Nisab.</p></div></section>
 <section class="sec" style="padding-top:0"><div class="wrap zgrid"><form id="zform" onsubmit="return false">
  <fieldset class="zset"><legend>What you own</legend>${row('cash','Cash at home and in bank accounts')}${row('saved','Savings, including money put aside for Hajj')}${row('gold','Gold (value)')}${row('silver','Silver (value)')}${row('invest','Shares, investments and pensions you can access')}${row('stock','Business stock')}${row('owed','Money owed to you that you expect back')}</fieldset>
  <fieldset class="zset"><legend>What you owe now</legend>${row('debt','Debts and credit due now')}${row('bills','Rent, bills and taxes due now')}${row('wages','Wages due to employees')}</fieldset>
  <div class="fld"><label for="z-std">Nisab standard</label><select id="z-std"><option value="silver">Silver: ${gbp(N.silver,1)}</option><option value="gold">Gold: ${gbp(N.gold,1)}</option></select></div>
  <p class="small mute">Gold or silver by weight? Today’s rates work out at about ${gbp(N.gold/N.goldG,1)} per gram of gold and ${gbp(N.silver/N.silverG,1)} per gram of silver.</p>
 </form><aside><div class="zout" aria-live="polite"><span class="small">Zakat to pay (2.5%)</span><div class="big" id="z-due">£0.00</div><div class="sumline"><span>Total assets</span><span id="z-a">£0</span></div><div class="sumline"><span>Less what you owe</span><span id="z-l">£0</span></div><div class="sumline"><span>Net zakatable wealth</span><span id="z-n">£0</span></div><p class="small" id="z-msg" style="margin:12px 0 18px">Fill in what you own to see if Zakat is due.</p><a class="btn" id="z-give" href="#/donate?t=Zakat" style="width:100%">Pay this as Zakat</a><button class="textbtn" type="button" id="z-reset" style="margin-top:14px;color:#fff">Clear the calculator</button></div></aside></div></section>
 <section class="sec" style="padding-top:0" id="z-eligible"><div class="wrap"><div class="shead"><h2>Where your Zakat can go</h2><p>Appeals where Mission Salaam accepts Zakat. Your calculated amount is carried into the donation form.</p></div><div class="agrid">${D.appeals.filter(a=>a.tags.includes('zakat')).map(a=>appealItem(a)).join('')}</div></div></section>
 <section class="sec" style="background:var(--paper-2)"><div class="wrap"><div class="shead"><h2>Fitrana, Fidya and Kaffarah</h2><p>Quick sums at Mission Salaam’s published UK rates.</p></div><div class="mini">
  <div><h3>Zakat al-Fitr</h3><div class="zrow"><label for="c-ppl">People in your household</label><div class="fld" style="margin:0"><input id="c-ppl" inputmode="numeric" value="1"></div></div>${ra.fitranaPerPerson?'':`<div class="zrow"><label for="c-fr">Rate per person</label><div class="fld money-in" style="margin:0"><span>£</span><input id="c-fr" inputmode="decimal" placeholder="—"></div></div><p class="hint">Mission Salaam publishes the Fitrana rate before Ramadan. Ask the team for this year’s figure.</p>`}<div class="res" id="c-fit">—</div><a class="lnk" href="#/give/zakat-al-fitr">About Zakat al-Fitr</a></div>
  <div><h3>Fidya</h3><div class="zrow"><label for="c-fd">Fasts missed for good</label><div class="fld" style="margin:0"><input id="c-fd" inputmode="numeric" value="0"></div></div><p class="hint">£${ra.fidyaPerFast} per missed fast.</p><div class="res" id="c-fid">£0</div><a class="lnk" href="#/give/fidya">About Fidya</a></div>
  <div><h3>Kaffarah</h3><div class="zrow"><label for="c-kf">Fasts broken on purpose</label><div class="fld" style="margin:0"><input id="c-kf" inputmode="numeric" value="0"></div></div><div class="zrow"><label for="c-ko">Oaths broken</label><div class="fld" style="margin:0"><input id="c-ko" inputmode="numeric" value="0"></div></div><p class="hint">£${ra.kaffarahPerFast} per fast (60 meals), £${ra.kaffarahPerOath} per oath.</p><div class="res" id="c-kaf">£0</div><a class="lnk" href="#/give/kaffarah">About Kaffarah</a></div>
 </div></div></section>
 <section class="sec"><div class="wrap cols2"><div><h2>Zakat questions answered</h2>${quote(Z.hadith)}</div><div class="faq">${Z.faq.map(f=>`<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('')}</div></div></section>`+explore('#/zakat')};
function wireZakat(){const f=$('#zform');if(!f)return;const N=D.zakat.nisab;const v=id=>{const x=parseFloat(($('#z-'+id)||{}).value);return isFinite(x)&&x>0?x:0};
 const calc=()=>{const A=['cash','saved','gold','silver','invest','stock','owed'].reduce((s,k)=>s+v(k),0),L=['debt','bills','wages'].reduce((s,k)=>s+v(k),0),net=Math.max(0,A-L),nis=$('#z-std').value==='gold'?N.gold:N.silver,due=net>=nis?net*.025:0;
  $('#z-a').textContent=gbp(A,1);$('#z-l').textContent='−'+gbp(L,1);$('#z-n').textContent=gbp(net,1);$('#z-due').textContent=gbp(due,1);
  $('#z-msg').textContent=!A?'Fill in what you own to see if Zakat is due.':due?'Your wealth is above the Nisab, so Zakat is due if you have held it for a lunar year.':'Your wealth is below the Nisab of '+gbp(nis,1)+', so no Zakat is due.';
  const g=$('#z-give');g.href='#/donate?t=Zakat'+(due?'&amt='+due.toFixed(2):'');g.textContent=due?'Pay '+gbp(due,1)+' as Zakat':'Pay Zakat';
  $$('#z-eligible .ap .btn').forEach(b=>{const s=new URLSearchParams(b.getAttribute('href').split('?')[1]||'').get('a');if(s)b.href='#/donate?a='+s+'&t=Zakat'+(due?'&amt='+due.toFixed(2):'')})};
 f.oninput=calc;$('#z-std').onchange=calc;$('#z-reset').onclick=()=>{f.reset();calc()};
 const mini=()=>{const n=x=>Math.max(0,parseFloat(($('#'+x)||{}).value)||0);const fr=D.rates.fitranaPerPerson||n('c-fr');$('#c-fit').textContent=fr?gbp(n('c-ppl')*fr,1):'Rate to be confirmed';$('#c-fid').textContent=gbp(n('c-fd')*D.rates.fidyaPerFast);$('#c-kaf').textContent=gbp(n('c-kf')*D.rates.kaffarahPerFast+n('c-ko')*D.rates.kaffarahPerOath)};
 $$('.mini input').forEach(i=>i.oninput=mini);mini()}

/* ---------- give/* pages ---------- */
P.give=(q,type)=>{const g=D.give[type];if(!g)return P.notfound();const calc=g.calc?`<div class="mini" style="grid-template-columns:1fr;margin:30px 0">${calcFor(g.calc)}</div>`:'';
 return backbar([['Ways to give','#/zakat'],[g.title]])+`<section class="phead on-dark" style="position:relative;overflow:hidden"><div class="ar-mark" aria-hidden="true" style="left:auto;right:2vw;bottom:-.25em">${g.ar}</div><div class="wrap" style="position:relative"><h1>${esc(g.title)}</h1><p class="lead">${esc(g.lead)}</p></div></section>
 <section class="sec"><div class="wrap cols2"><div class="prose">${g.sections.map(s=>`<h2>${esc(s[0])}</h2><p>${esc(s[1])}</p>`).join('')}${quote(g.hadith)}</div><div>${calc}${g.contact?`<div class="notice"><p><b>Talk to us.</b> Call ${esc(D.org.phone)} or email <a class="lnk" href="mailto:${D.org.email}">${D.org.email}</a> and the team will arrange it with you.</p></div>`:''}${g.appeals?`<h2 style="font-size:28px;margin:10px 0 20px">Give your ${esc(g.title)}</h2><div style="display:grid;gap:36px">${g.appeals.map(s=>appealItem(appeal(s))).join('')}</div>`:''}${!g.appeals&&!g.contact?`<p><a class="btn" href="#/donate?t=${encodeURIComponent(g.title==='Kaffarah'?'Kaffarah':'Sadaqah')}">Give now</a></p>`:''}</div></div></section>`+explore()};
function calcFor(k){const r=D.rates;if(k==='fidya')return `<div><h3>Fidya calculator</h3><div class="zrow"><label for="c-fd">Fasts missed for good</label><div class="fld" style="margin:0"><input id="c-fd" inputmode="numeric" value="1"></div></div><div class="res" id="c-fid">£${r.fidyaPerFast}</div><a class="btn sm" data-paycalc="c-fid" data-type="Sadaqah" href="#/donate">Pay my Fidya</a></div>`;
 if(k==='kaffarah')return `<div><h3>Kaffarah calculator</h3><div class="zrow"><label for="c-kf">Fasts broken on purpose</label><div class="fld" style="margin:0"><input id="c-kf" inputmode="numeric" value="1"></div></div><div class="zrow"><label for="c-ko">Oaths broken</label><div class="fld" style="margin:0"><input id="c-ko" inputmode="numeric" value="0"></div></div><div class="res" id="c-kaf">£${r.kaffarahPerFast}</div><a class="btn sm" data-paycalc="c-kaf" data-type="Kaffarah" href="#/donate">Pay my Kaffarah</a></div>`;
 return `<div><h3>Fitrana calculator</h3><div class="zrow"><label for="c-ppl">People in your household</label><div class="fld" style="margin:0"><input id="c-ppl" inputmode="numeric" value="1"></div></div><div class="zrow"><label for="c-fr">Rate per person</label><div class="fld money-in" style="margin:0"><span>£</span><input id="c-fr" inputmode="decimal" placeholder="—"></div></div><p class="hint">Mission Salaam publishes this year’s Fitrana rate before Ramadan.</p><div class="res" id="c-fit">Rate to be confirmed</div></div>`}
function wireCalcs(){const n=x=>Math.max(0,parseFloat(($('#'+x)||{}).value)||0);const r=D.rates;const up=()=>{if($('#c-fid'))$('#c-fid').textContent=gbp(n('c-fd')*r.fidyaPerFast);if($('#c-kaf'))$('#c-kaf').textContent=gbp(n('c-kf')*r.kaffarahPerFast+n('c-ko')*r.kaffarahPerOath);if($('#c-fit')){const fr=r.fitranaPerPerson||n('c-fr');$('#c-fit').textContent=fr?gbp(n('c-ppl')*fr,1):'Rate to be confirmed'}
  $$('[data-paycalc]').forEach(b=>{const v=parseFloat($('#'+b.dataset.paycalc).textContent.replace(/[^0-9.]/g,''))||0;b.href='#/donate?a=food-packs&t='+b.dataset.type+'&amt='+v})};$$('.mini input').forEach(i=>i.addEventListener('input',up));up()}

/* ---------- hijrah ---------- */
P.hijrah=()=>{const H=D.hijrah,st=walkState(),pct=Math.min(100,H.raised/H.target*100);
 return backbar([['Hijrah Walk']])+`<section class="hhero on-dark"><div class="wrap"><h1>Hijrah <span>Walk</span></h1><p class="who">Imam Ehsan is walking from Makkah to Madinah. Every step is for widows and orphans.</p><span class="dates">23 Dec 2026 – 3 Jan 2027</span><p style="margin-top:28px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn" href="${H.url}" target="_blank" rel="noopener">Sponsor the walk</a><button class="btn line" data-share="Imam Ehsan's Hijrah Walk" data-hash="#/hijrah-walk">${I.share}Share</button></p></div><div class="imam"><img src="media/campaign/imam-ehsan-cutout.webp" alt="Imam Ehsan" width="900" height="840"></div></section>
 <section class="tracker" aria-labelledby="tr-h"><div class="wrap"><h2 id="tr-h" style="font-size:clamp(26px,3vw,40px)">The route, ${H.km}km</h2>${routeSvg(st,true)}<p class="small">${esc(st.label)}. Position is estimated from the walk dates, not live GPS. Updates come from Imam Ehsan on the route.</p>
  <div class="stage">${[['Makkah','Sets off 23 December',st.p>0],['Al-Abwa','Around the halfway point',st.p>=.5],['Madinah','Arrives by 3 January',st.p>=1]].map(s=>`<div class="${s[2]?'done':''}"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div></div></section>
 <section class="sec walk" style="padding:clamp(40px,5vw,70px) 0"><div class="wrap"><div><h2 style="font-size:clamp(40px,5vw,72px)">${gbp(H.raised)} raised</h2><p class="meta">The first target of ${gbp(H.target)} has been passed, before the walk has even begun. Every extra pound reaches more families this winter.</p></div><div class="money"><b>${Math.round(H.raised/H.target*100)}%</b><span class="of">of the ${gbp(H.target)} target</span><div class="bar"><i data-w="${pct}"></i></div><div class="facts"><span>${H.donors} donors</span><span>${H.fundraisers} people fundraising</span><span>${gbp(H.online)} online, ${gbp(H.offline)} offline</span></div><p class="src" style="grid-column:1/-1">From ${esc(H.figuresSource)}.</p></div></div></section>
 <section class="sec"><div class="wrap cols2"><div><h2>Why I am walking</h2><div class="prose" style="margin-top:18px">${H.why.map(p=>`<p>${esc(p)}</p>`).join('')}<h3>Why the children of Gaza and Pakistan?</h3><p>${esc(H.gaza)}</p><p>${esc(H.pakistan)}</p>${quote(H.hadith)}</div></div>
  <div><h2>Choose a package</h2><p class="mute" style="margin:12px 0 18px">All donations to the walk are 100% Zakat eligible. You give on the walk’s fundraising page.</p><ul class="handles">${H.handles.map(h=>`<li><b>${gbp(h.amt)}${h.plus?'+':''}</b><span>${esc(h.text)}</span><a class="btn sm" href="${H.url}" target="_blank" rel="noopener">Give</a></li>`).join('')}</ul>
  <div class="notice" style="margin-top:28px"><b>Your name, my dua.</b> ${esc(H.promise)} <span class="mute">${esc(H.promiseNote)}</span></div>
  <p style="margin-top:20px">Want to raise money alongside the Imam? ${H.fundraisers} people already are. <a class="lnk" href="${H.createUrl}" target="_blank" rel="noopener">Start your own fundraising page</a></p></div></div></section>
 <section class="sec" style="background:var(--paper-2)"><div class="wrap split"><div class="poster"><img src="media/campaign/hijrah-walk-poster.webp" alt="Hijrah Walk campaign poster: Imam Ehsan, 23 December 2026 to 3 January 2027, food pack £50, winter kit £40" loading="lazy" width="1080" height="1350"></div><div><h2>Share the poster</h2><p class="lead" style="margin:16px 0 22px">Print it for your masjid noticeboard or post it on WhatsApp. The more people who see it, the further the walk goes.</p><p style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn purple" href="media/campaign/hijrah-walk-poster.webp" download="Hijrah-Walk-poster.webp">Download poster</a><a class="btn line" href="https://wa.me/?text=${encodeURIComponent("Imam Ehsan's Hijrah Walk: Makkah to Madinah for widows and orphans. "+H.url)}" target="_blank" rel="noopener">${I.wa}WhatsApp</a></p><h3 style="margin:40px 0 18px">Walk partners</h3><div class="pband" style="padding:16px 0">${partnersStrip()}</div></div></div></section>`+explore('#/hijrah-walk')};

/* ---------- jummah ---------- */
P.jummah=()=>{const J=D.jummah;return backbar([['Appeals','#/appeals'],['Jummah Giving']])+`<section class="phead on-dark"><div class="wrap"><h1>Jummah Giving</h1><p class="lead">${esc(J.intro)}</p></div></section>
 <section class="sec"><div class="wrap alayout"><div><h2>Turn the intention into a habit</h2><p class="lead" style="margin:16px 0 30px">Choose an amount once. Every Friday around Jummah time your Sadaqah is given, whether you’re at the masjid, at work or at home with the children. It supports our Where Most Needed fund: emergency relief, food, water and education, week after week.</p>
 <ol class="journey" style="grid-template-columns:repeat(3,1fr)">${J.how.map((s,i)=>`<li><div class="no">${i+1}${I.foot}</div><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p></li>`).join('')}</ol>
 <ul class="handles" style="margin-top:44px">${J.impact.map(x=>`<li><b>${gbp(x[0])}</b><span>${esc(x[1])}, every Friday</span><a class="btn sm" href="#/donate?a=where-most-needed&amt=${x[0]}&f=monthly">Choose</a></li>`).join('')}</ul>${quote(J.hadith)}</div>
 <aside><div class="dbox"><div class="hd">Set up Jummah Giving</div><div class="bd"><p class="small">${esc(J.time)}. Cancel any time through our team.</p><div class="amts">${J.amounts.map(a=>`<a class="btn line sm" style="min-height:50px" href="mailto:${D.org.email}?subject=${encodeURIComponent('Jummah Giving: £'+a+' every Friday')}">£${a}</a>`).join('')}</div><p class="hint">Weekly payments are set up on the live site’s checkout. In this preview each amount opens an email to the team.</p></div></div></aside></div></section>`+explore()};

/* ---------- about ---------- */
P.about=()=>{const A=D.about,mx=Math.max(...A.finances.map(f=>f[1]));
 return backbar([['About us']])+`<section class="phead"><div class="wrap"><h1>Mission Salaam is your charity</h1><p class="lead">${esc(A.lead)}</p></div></section>
 <section class="sec founder" style="padding-top:clamp(48px,6vw,90px)"><div class="ar-bg ar" aria-hidden="true">سلام</div><div class="wrap">${ph('jordan-imam-girl',{tall:true,alt:'Imam Ehsan with a girl holding a new blanket in a refugee camp in Jordan'})}<div><blockquote>${D.founderLetter.map(p=>`<p>${esc(p)}</p>`).join('')}</blockquote><p class="sig">${esc(D.org.founder)}, founder and chair</p></div></div></section>
 <section class="sec"><div class="wrap"><div class="cols2"><div><h2>Mission</h2><p class="lead" style="margin-top:14px">${esc(A.mission)}</p></div><div><h2>Vision</h2><p class="lead" style="margin-top:14px">${esc(A.vision)}</p></div></div>
 <ul class="ways" style="margin-top:56px">${A.approach.map(x=>`<li><a href="#/appeals" style="grid-template-columns:minmax(0,5fr) minmax(0,8fr)"><span class="n">${esc(x[0])}</span><span class="d">${esc(x[1])}</span></a></li>`).join('')}</ul></div></section>
 <section class="sec" style="background:var(--paper-2)"><div class="wrap cols2"><div><h2>Trustees</h2><p class="mute" style="margin:12px 0 24px">From the Charity Commission register.</p><ul class="trustees" style="grid-template-columns:1fr">${A.trustees.map(t=>`<li><b>${esc(t[0])}</b><span class="small">${esc(t[1])}. ${esc(t[2])}.</span></li>`).join('')}</ul><p class="small mute" style="margin-top:18px">${esc(D.org.regType)}. Registered ${esc(D.org.registered)}, charity number ${D.org.charityNo}.</p></div>
 <div><h2>Our accounts</h2><p class="mute" style="margin:12px 0 10px">Income and spending each year, as filed with the Charity Commission.</p><div class="legend"><span><i></i>Income</span><span><i class="ex"></i>Spending</span></div><div class="fin">${A.finances.map(f=>`<div class="yr"><b>${f[0]}</b><div class="bars"><div style="width:${f[1]/mx*78}%"><span>${gbp(f[1])}</span></div><div class="ex" style="width:${f[2]/mx*78}%"><span>${gbp(f[2])}</span></div></div></div>`).join('')}</div><p class="small mute">${esc(A.financeNote)}</p></div></div></section>
 <section class="sec"><div class="wrap cols2"><div><h2>What we are registered to do</h2><ol class="prose" style="margin-top:18px;padding-left:1.2em">${A.objects.map(o=>`<li style="margin-bottom:10px">${esc(o)}</li>`).join('')}</ol></div><div><h2>Where we work</h2><p class="lead" style="margin-top:18px">${esc(A.areas)}</p>${ph('masjid-abdul-hannan-uganda',{alt:'Masjid Abdul Hannan, Uganda'})}</div></div></section>
 <section class="sec" style="padding-top:0"><div class="wrap doc">${video()}<div><h2 style="font-size:clamp(30px,3.4vw,48px)">See the work on film</h2><p class="lead" style="margin-top:16px">${esc(D.documentary.text)}</p></div></div></section>
 <section class="sec tight pband"><div class="wrap"><h2 style="font-size:clamp(26px,2.6vw,36px);margin-bottom:20px">Partners</h2></div>${partnersStrip()}</section>`+explore('#/about')};

/* ---------- news ---------- */
P.news=()=>backbar([['News']])+`<section class="phead"><div class="wrap"><h1>News and articles</h1><p class="lead">Updates from the field, and guides to giving.</p></div></section><section class="sec" style="padding-top:0"><div class="wrap"><div class="agrid">${D.news.map(n=>`<article class="ap"><a href="${n.live||'#/news/'+n.slug}" ${n.live?'target="_blank" rel="noopener"':''} tabindex="-1" aria-hidden="true">${ph(n.img)}</a><span class="date">${fmtDate(n.date)}, ${esc(n.kind)}</span><h3><a href="${n.live||'#/news/'+n.slug}" ${n.live?'target="_blank" rel="noopener"':''}>${esc(n.title)}</a></h3>${n.body?`<p>${esc(n.body[0].slice(0,150))}…</p>`:'<p>Read on the current site.</p>'}</article>`).join('')}</div>
 <div class="cols2" style="margin-top:80px"><div><h2>Guides to giving</h2><p class="mute" style="margin-top:12px">Mission Salaam has published ${D.blogCount}+ short guides. A few of them:</p></div><ul class="ways" style="margin:0">${D.blogs.map(b=>`<li><a href="${D.blogUrl}" target="_blank" rel="noopener" style="grid-template-columns:1fr"><span class="d" style="color:var(--ink);font-size:18px">${esc(b)}</span></a></li>`).join('')}</ul></div></div></section>`+explore();
P.article=(q,slug)=>{const n=D.news.find(x=>x.slug===slug);if(!n||n.live)return P.notfound();return backbar([['News','#/news'],[n.title]])+`<article><section class="phead"><div class="wrap"><span class="date">${fmtDate(n.date)}, ${esc(n.kind)}</span><h1 style="font-size:clamp(38px,5.6vw,80px);max-width:16em">${esc(n.title)}</h1></div></section><div class="wrap">${ph(n.img,{rv:false})}</div><section class="sec"><div class="wrap"><div class="prose">${n.body.map(p=>`<p>${esc(p)}</p>`).join('')}</div>${n.gallery?`<div class="gal" style="margin-top:36px">${n.gallery.map(g=>`<button type="button" data-lb="${g}" style="all:unset;display:block;cursor:zoom-in" aria-label="Enlarge photo">${ph(g)}</button>`).join('')}</div>`:''}<p style="margin-top:30px"><button class="textbtn" data-share="${esc(n.title)}" data-hash="#/news/${n.slug}">${I.share}Share</button></p></div></section></article>`+explore()};

/* ---------- volunteer / contact / privacy ---------- */
P.volunteer=(q)=>{const V=D.volunteer,d=q.get('d')||'';return backbar([['Get involved']])+`<section class="phead"><div class="wrap"><h1>Get involved</h1><p class="lead">${esc(V.lead)}</p></div></section>
 <section class="sec" style="padding-top:0"><div class="wrap"><ul class="ways">${V.roles.map(r=>`<li><a href="#vform" style="grid-template-columns:minmax(0,5fr) minmax(0,8fr)"><span class="n">${esc(r[0])}</span><span class="d">${esc(r[1])}</span></a></li>`).join('')}</ul></div></section>
 <section class="sec on-dark"><div class="wrap"><div class="shead"><h2>Join us on the ground</h2><p>${esc(V.expect)}</p></div><div class="agrid">${D.deployments.map(x=>`<article class="ap">${ph(x.img)}<h3>${esc(x.place)}</h3><p style="color:#dcd0e3">${esc(x.text)}</p><p><a class="btn sm" href="#/volunteer?d=${x.id}" data-dep="${x.id}">Express interest</a></p></article>`).join('')}</div></div></section>
 <section class="sec" id="vform"><div class="wrap alayout"><div><h2>Register your interest</h2><p class="mute" style="margin:12px 0 26px">Fill this in and we’ll put it into an email for you to send. A volunteer coordinator replies to every message.</p>
 <form id="vf" novalidate><div class="cols2" style="gap:0 16px"><div class="fld"><label for="v-name">Full name</label><input id="v-name" autocomplete="name" required></div><div class="fld"><label for="v-email">Email</label><input id="v-email" type="email" autocomplete="email" required></div><div class="fld"><label for="v-phone">Phone</label><input id="v-phone" type="tel" autocomplete="tel" required></div><div class="fld"><label for="v-city">Where are you based?</label><input id="v-city" placeholder="City, country" required></div></div>
 <fieldset class="zset" style="margin:6px 0 16px"><legend style="font-size:18px">How would you like to help?</legend>${['Local fundraising and events','Digital and social media','Admin and logistics','International deployments'].map(x=>`<label style="display:flex;gap:10px;align-items:center;margin:8px 0"><input type="checkbox" name="v-how" value="${x}" style="width:22px;height:22px;accent-color:var(--purple)" ${d&&x==='International deployments'?'checked':''}> ${x}</label>`).join('')}</fieldset>
 <div class="fld"><label for="v-dep">Deployment preference</label><select id="v-dep"><option value="">Not applicable</option>${D.deployments.map(x=>`<option value="${x.place}" ${d===x.id?'selected':''}>${x.place}</option>`).join('')}<option value="Open to any">Open to any</option></select></div>
 <div class="fld"><label for="v-about">Tell us about yourself</label><textarea id="v-about" placeholder="Skills, interests, or why you want to join"></textarea></div><p class="err" id="v-err" hidden></p><button class="btn" type="submit">Prepare my email</button></form>
 <div id="v-out" hidden></div></div><aside><div class="notice"><p><b>Rather talk?</b> Call ${esc(D.org.phone)} or email <a class="lnk" href="mailto:${D.org.email}">${D.org.email}</a> for the deployments information pack on costs, dates and requirements.</p></div></aside></div></section>`+explore('#/volunteer')};
P.contact=()=>backbar([['Contact']])+`<section class="phead"><div class="wrap"><h1>Contact us</h1><p class="lead">Questions about a donation, a masjid or a house project, Zakat, or a visit to a project you funded: we’re here.</p></div></section>
 <section class="sec" style="padding-top:0"><div class="wrap alayout"><div><form id="cf" novalidate><div class="cols2" style="gap:0 16px"><div class="fld"><label for="c-name">Full name</label><input id="c-name" autocomplete="name"></div><div class="fld"><label for="c-email">Email</label><input id="c-email" type="email" autocomplete="email"></div></div><div class="fld"><label for="c-sub">Subject</label><input id="c-sub"></div><div class="fld"><label for="c-msg">Message</label><textarea id="c-msg"></textarea></div><p class="err" id="c-err" hidden></p><button class="btn" type="submit">Prepare my email</button></form><div id="c-out" hidden></div></div>
 <aside><dl class="kv" style="grid-template-columns:90px 1fr;font-size:17px"><dt>Phone</dt><dd><a class="lnk" href="${D.org.phoneHref}">${esc(D.org.phone)}</a></dd><dt>Email</dt><dd><a class="lnk" href="mailto:${D.org.email}">${D.org.email}</a></dd><dt>Charity</dt><dd>Registered in England and Wales, ${D.org.charityNo}</dd></dl>
 <h3 style="margin:28px 0 12px">Pay by bank transfer</h3>${D.org.bank?`<dl class="kv"><dt>Account</dt><dd>${esc(D.org.bank.name)}</dd><dt>Sort code</dt><dd>${esc(D.org.bank.sort)}</dd><dt>Account no.</dt><dd>${esc(D.org.bank.acc)}</dd></dl><button class="btn sm" data-copybank>${I.copy}Copy bank details</button>`:`<p class="mute">Bank details aren’t published on the website yet. Call or email and the team will send them to you.</p>`}
 <h3 style="margin:28px 0 12px">Follow us</h3><div class="soc" style="margin:0">${D.social.map(s=>`<a href="${s.url}" target="_blank" rel="noopener" aria-label="${esc(s.label)}" style="border-color:var(--rule)">${socIcon[s.id]}</a>`).join('')}</div></aside></div></section>`+explore();
P.privacy=()=>backbar([['Privacy notice']])+`<section class="phead"><div class="wrap"><h1>Privacy notice</h1><p class="lead">How Mission Salaam (registered charity ${D.org.charityNo}) uses your personal information.</p><p class="small mute">Draft for Mission Salaam’s trustees to review and approve before publishing.</p></div></section>
 <section class="sec" style="padding-top:0"><div class="wrap"><div class="prose"><h2>What we collect</h2><p>Your name, contact details and home address when you donate, claim Gift Aid, book an event, volunteer or contact us; the details of your donations; and, for Gift Aid, your declaration.</p><h2>Why we use it and our lawful basis</h2></div>
 <div class="tblwrap"><table class="tbl"><thead><tr><th>What we do</th><th>Information</th><th>Lawful basis (UK GDPR)</th><th>How long we keep it</th></tr></thead><tbody>
 <tr><td>Process your donation and send a receipt</td><td>Name, email, payment reference, amount</td><td>Contract</td><td>6 years after the financial year</td></tr>
 <tr><td>Claim Gift Aid from HMRC</td><td>Name, house name or number, postcode, declaration, donations</td><td>Legal obligation</td><td>6 years after the last donation claimed</td></tr>
 <tr><td>Event bookings and tickets</td><td>Name, email, phone, booking details</td><td>Contract</td><td>2 years after the event</td></tr>
 <tr><td>Volunteer applications and deployments</td><td>Contact details, skills, travel preferences</td><td>Legitimate interests (running our volunteer programme)</td><td>2 years after your last contact</td></tr>
 <tr><td>News about our appeals by email, phone, SMS or WhatsApp</td><td>Contact details, preferences</td><td>Consent (you can withdraw it at any time)</td><td>Until you unsubscribe</td></tr>
 <tr><td>Name plates on hand pumps, wells, homes and masjids</td><td>The name you ask us to display</td><td>Consent</td><td>For the life of the project</td></tr>
 <tr><td>Keep the website secure and working</td><td>Technical data such as IP address</td><td>Legitimate interests</td><td>Up to 12 months</td></tr></tbody></table></div>
 <div class="prose"><h2>Who we share it with</h2><p>Payment processors, HMRC for Gift Aid, and our ground partners only where needed to deliver a named project. We never sell your data.</p><h2>Your rights</h2><p>You can ask to see, correct or delete your information, object to its use, or withdraw consent. Email <a class="lnk" href="mailto:${D.org.email}">${D.org.email}</a>. You can also complain to the Information Commissioner’s Office (ico.org.uk).</p><h2>Cookies and translation</h2><p>This site stores your dark-mode and language choices on your device. If you choose a language, Google Translate is loaded on the live site and Google’s own privacy policy applies.</p></div></div></section>`;
P.admin=()=>'<div id="adm-root"></div>';
P.notfound=()=>backbar([['Page not found']])+`<section class="phead"><div class="wrap"><h1>We can’t find that page</h1><p class="lead">It may have moved. Try the appeals, or go back to the home page.</p><p style="margin-top:24px;display:flex;gap:12px"><a class="btn" href="#/appeals">See appeals</a><a class="btn line" href="#/">Home</a></p></div></section>`;

/* ---------- router ---------- */
const ROUTES=[[/^$/,'home'],[/^appeals$/,'appeals'],[/^appeal\/([\w-]+)$/,'appeal'],[/^donate$/,'donate'],[/^zakat$/,'zakat'],[/^give\/([\w-]+)$/,'give'],[/^hijrah-walk$/,'hijrah'],[/^jummah$/,'jummah'],[/^about$/,'about'],[/^news$/,'news'],[/^news\/([\w-]+)$/,'article'],[/^volunteer$/,'volunteer'],[/^contact$/,'contact'],[/^privacy$/,'privacy'],[/^admin(?:\/([\w-]+))?$/,'admin']];
const isEventHash=h=>/^#(events|event-|admin|paid-|tickets-)/.test(h);
let lastPath='';
function route(){const h=location.hash||'#/';document.body.classList.toggle('adm-on',/^#\/admin(\/|\?|$)/.test(h));
 if(isEventHash(h)){view.hidden=true;shell.hidden=false;const id=h.startsWith('#event-')?h.slice(7):'';const ev=(window.__events||[]).find(e=>e.id===id);
  $('#ev-crumbs').innerHTML=`<li><a href="#/">Home</a></li>${id?`<li><a href="#events">Events</a></li><li aria-current="page">${esc(ev?ev.title:'Event')}</li>`:h.startsWith('#admin')?'<li><a href="#events">Events</a></li><li aria-current="page">Organiser dashboard</li>':'<li aria-current="page">Events</li>'}`;
  $('#ev-explore').innerHTML=explore('#events');document.title=(ev?ev.title+' | ':'')+'Events | Mission Salaam';setNav('#events');afterRender();return}
 shell.hidden=true;view.hidden=false;
 const [path,qs]=h.replace(/^#\/?/,'').split('?');const q=new URLSearchParams(qs||'');
 let name='notfound',arg;for(const [re,n] of ROUTES){const m=path.match(re);if(m){name=n;arg=m[1];break}}
 const samePage=path===lastPath&&(name==='appeals'||name==='admin');lastPath=path;
 view.innerHTML=P[name](q,arg);
 const t=$('h1',view);document.title=(name==='home'?'Mission Salaam | Luton Muslim charity for Zakat, Sadaqah and emergency appeals':(t?t.textContent.trim():'Mission Salaam')+' | Mission Salaam');
 setNav('#/'+path.split('/')[0]);
 if(!samePage)window.scrollTo(0,0);
 if(name==='donate')renderDonate();if(name==='zakat')wireZakat();if(name==='give')wireCalcs();if(name==='appeal')wireAppeal(arg);if(name==='appeals')wireFilters(q);if(name==='volunteer')wireVol(q);if(name==='contact')wireContact();if(name==='home')wireHome();if(name==='admin'&&window.MSAdmin)window.MSAdmin.mount($('#adm-root'),arg,q);
 afterRender()}
function setNav(h){$$('nav.main a, .dnav a').forEach(a=>{const on=a.getAttribute('href')===h||(h==='#/appeal'&&a.getAttribute('href')==='#/appeals');a.toggleAttribute('aria-current',false);if(on)a.setAttribute('aria-current','page')})}
window.addEventListener('hashchange',route);

/* ---------- page wiring ---------- */
function wireFilters(q){const f=q.get('type')||'all';const apply=v=>{let n=0;$$('#agrid .ap').forEach(a=>{const on=v==='all'||a.dataset.tags.split(' ').includes(v);a.hidden=!on;if(on)n++});$('#noap').hidden=n>0;$$('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===v))};
 $$('[data-f]').forEach(b=>b.onclick=()=>apply(b.dataset.f));apply(f);
 $$('[data-ex]').forEach(b=>b.onclick=()=>{sessionStorage.setItem('ms-ex',b.dataset.ex);route()})}
function wireAppeal(slug){const a=appeal(slug),box=$('#dbox');if(!box)return;let freq='once';
 const amt=$('#db-amt'),go=$('#db-go'),ty=$('#db-type'),un=$('#db-unit');
 const upd=()=>{const v=parseFloat(amt.value)||0;go.href=`#/donate?a=${slug}&amt=${v}&f=${freq}&t=${encodeURIComponent(ty.value)}`;go.textContent=v?`Give ${gbp(v,1)}${freq==='monthly'?' a month':''}`:'Continue';un.textContent=unitFor(a,v)};
 $$('[data-freq]',box).forEach(b=>b.onclick=()=>{freq=b.dataset.freq;$$('[data-freq]',box).forEach(x=>x.setAttribute('aria-pressed',x===b));upd()});
 amt.oninput=upd;ty.onchange=upd;
 $$('[data-opt]').forEach(b=>b.onclick=()=>{const o=a.options[+b.dataset.opt];$$('[data-opt]').forEach(x=>x.setAttribute('aria-pressed',x===b));amt.value=o[0]||'';freq=o[3]==='monthly'?'monthly':'once';$$('[data-freq]',box).forEach(x=>x.setAttribute('aria-pressed',x.dataset.freq===freq));upd();if(innerWidth<960)box.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});if(!o[0])amt.focus()});
 if(a.tags.includes('zakat')===false&&a.tags.includes('jariyah')){ty.value='Sadaqah'}upd()}
function prepMail(out,subject,lines){const body=lines.join('\n');out.hidden=false;out.innerHTML=`<div class="notice"><b>Your message is ready.</b> It hasn’t been sent. Copy it, or open it in your email app and press send.</div><div class="pre">${esc('To: '+D.org.email+'\nSubject: '+subject+'\n\n'+body)}</div><p style="display:flex;gap:12px;flex-wrap:wrap;margin-top:14px"><button class="btn" type="button" data-cp>${I.copy}Copy message</button><a class="btn line" href="mailto:${D.org.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}">Open in email</a></p>`;$('[data-cp]',out).onclick=()=>copy('To: '+D.org.email+'\nSubject: '+subject+'\n\n'+body,'Message copied');out.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})}
function wireVol(q){const f=$('#vf');if(!f)return;if(q.get('d'))setTimeout(()=>$('#vform').scrollIntoView({behavior:reduce?'auto':'smooth'}),60);
 f.onsubmit=e=>{e.preventDefault();const g=id=>$('#'+id).value.trim();const how=$$('[name=v-how]:checked').map(x=>x.value);const er=$('#v-err');let m='';if(!g('v-name'))m='Enter your full name.';else if(!/^\S+@\S+\.\S+$/.test(g('v-email')))m='Enter a valid email address.';else if(!g('v-phone'))m='Enter a phone number.';else if(!g('v-city'))m='Tell us where you are based.';else if(!how.length)m='Choose at least one way to help.';if(m){er.textContent=m;er.hidden=false;return}er.hidden=true;
  prepMail($('#v-out'),'Volunteer interest: '+g('v-name'),['Name: '+g('v-name'),'Email: '+g('v-email'),'Phone: '+g('v-phone'),'Based in: '+g('v-city'),'How I’d like to help: '+how.join(', '),'Deployment preference: '+(g('v-dep')||'Not applicable'),'','About me:',g('v-about')||'-'])}}
function wireContact(){const f=$('#cf');f.onsubmit=e=>{e.preventDefault();const g=id=>$('#'+id).value.trim();const er=$('#c-err');let m='';if(!g('c-name'))m='Enter your name.';else if(!/^\S+@\S+\.\S+$/.test(g('c-email')))m='Enter a valid email address.';else if(!g('c-msg'))m='Write your message.';if(m){er.textContent=m;er.hidden=false;return}er.hidden=true;prepMail($('#c-out'),g('c-sub')||'Message from the website',['From: '+g('c-name')+' <'+g('c-email')+'>','',g('c-msg')])};
 const cb=$('[data-copybank]');if(cb)cb.onclick=()=>copy(`${D.org.bank.name}\nSort code: ${D.org.bank.sort}\nAccount: ${D.org.bank.acc}`,'Bank details copied')}

/* home: rotating word, canvas mark, plaques drag */
let rotT;function wireHome(){clearInterval(rotT);const r=$('#rot');if(r&&!reduce)later(()=>{if(!document.body.contains(r))return;let i=0;clearInterval(rotT);rotT=setInterval(()=>{if(!document.body.contains(r))return clearInterval(rotT);const s=r.firstElementChild;s.classList.add('out');setTimeout(()=>{i=(i+1)%D.places.length;s.textContent=D.places[i];s.classList.remove('out');s.classList.add('in');requestAnimationFrame(()=>requestAnimationFrame(()=>s.classList.remove('in')))},420)},2600)})
 startMark($('#mark'));dragScroll($('#plaques'))}
function dragScroll(el){if(!el)return;let x0,s0,down=false,moved=false;el.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;down=true;moved=false;x0=e.clientX;s0=el.scrollLeft;el.classList.add('drag')});addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-x0;if(Math.abs(dx)>4)moved=true;el.scrollLeft=s0-dx});addEventListener('pointerup',()=>{if(!down)return;down=false;el.classList.remove('drag')});el.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation()}},true)}

/* canvas: the hands-and-globe mark, drawn as a field of points that gathers, breathes and parts around the pointer */
let markRAF;let PTS=null;
async function startMark(c){cancelAnimationFrame(markRAF);if(!c)return;if(gate){gate.then(()=>startMark(c));return}if(!PTS)PTS=window.__MARKPTS||[];
 if(!PTS.length)return;const ctx=c.getContext('2d');let W,H,S,dpr,mx=-1e4,my=-1e4,vis=true;
 const P=PTS.map(p=>({tx:p[0],ty:p[1],x:(Math.random()-.5)*2600,y:(Math.random()-.5)*2600,ph:Math.random()*6.28,r:Math.random()<.14?4:2.6}));
 const size=()=>{const b=c.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);W=b.width;H=b.height;c.width=W*dpr;c.height=H*dpr;S=Math.min(W,H)/1150};size();addEventListener('resize',size);
 c.parentElement.addEventListener('pointermove',e=>{const b=c.getBoundingClientRect();mx=(e.clientX-b.left-W/2)/S;my=(e.clientY-b.top-H/2)/S});c.parentElement.addEventListener('pointerleave',()=>{mx=my=-1e4});
 new IntersectionObserver(es=>{vis=es[0].isIntersecting},{}).observe(c);
 const t0=performance.now();
 const frame=now=>{if(!document.body.contains(c))return;markRAF=requestAnimationFrame(frame);if(!vis||document.hidden)return;const t=(now-t0)/1000;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.translate(W/2,H/2);
  const k=reduce?1:Math.min(1,t/2.4),e=1-Math.pow(1-k,3);
  for(const p of P){let gx=p.tx+Math.sin(t*.8+p.ph)*6,gy=p.ty+Math.cos(t*.7+p.ph)*6;const dx=gx-mx,dy=gy-my,d2=dx*dx+dy*dy;if(d2<26000){const f=(26000-d2)/26000*70;const d=Math.sqrt(d2)||1;gx+=dx/d*f;gy+=dy/d*f}
   p.x+=(gx-p.x)*(reduce?1:(.04+e*.08));p.y+=(gy-p.y)*(reduce?1:(.04+e*.08));
   ctx.fillStyle=p.r>3?'#FFCC08':'rgba(255,204,8,.85)';ctx.fillRect(p.x*S-p.r/2,p.y*S-p.r/2,p.r,p.r)}
  if(reduce)cancelAnimationFrame(markRAF)};
 markRAF=requestAnimationFrame(frame)}

/* ---------- global after-render: reveal, counters, bars, share, partners, lightbox, video ---------- */
let io;function afterRender(){const root=document;
 if(!io)io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target;io.unobserve(el);if(el.classList.contains('ph'))el.classList.add('seen');if(el.dataset.count)countUp(el);if(el.dataset.w)el.style.width=el.dataset.w+'%'}),{rootMargin:'0px 0px -8% 0px',threshold:.15});
 later(()=>$$('.ph.rv:not(.seen),[data-count],[data-w]').forEach(el=>{if(reduce){el.classList.add('seen');if(el.dataset.w)el.style.width=el.dataset.w+'%';return}io.observe(el)}));
 $$('[data-share]').forEach(b=>b.onclick=()=>share(b.dataset.share,b.dataset.hash));
 $$('.partners').forEach(initPartners);
 $$('[data-lb]').forEach(b=>b.onclick=()=>lightbox(b.dataset.lb));
 $$('[data-play]').forEach(b=>b.onclick=()=>{const v=b.closest('.vid');v.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1&rel=0" title="${esc(D.documentary.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`});
 $$('[data-back]').forEach(b=>b.onclick=()=>{if(history.length>1&&document.referrer!==location.href)history.back();else location.hash='#/'})}
function countUp(el){const n=+el.dataset.count,pre=el.dataset.prefix||'',suf=el.dataset.suffix||'';const t0=performance.now(),dur=1400;const f=now=>{const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=pre+Math.round(n*e).toLocaleString('en-GB')+suf;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function lightbox(name){const d=document.createElement('dialog');d.className='pop lb';d.innerHTML=`<button class="x" aria-label="Close">×</button><img src="media/photos/${name}.webp" alt="">`;document.body.append(d);d.showModal();const close=()=>{d.close();d.remove()};$('.x',d).onclick=close;d.onclick=e=>{if(e.target===d)close()};d.addEventListener('cancel',()=>setTimeout(()=>d.remove()))}
function partnerPop(id){const p=D.partners.find(x=>x.id===id);if(!p)return;const d=document.createElement('dialog');d.className='pop';d.setAttribute('aria-label',p.name);d.innerHTML=`<button class="x" aria-label="Close">×</button><div class="in">${p.logo?`<img src="${p.logo}" alt="">`:''}<h3>${esc(p.name)}</h3><p class="small mute" style="margin:4px 0 12px">${esc(p.role)}</p><p>${esc(p.text)}</p>${p.url?`<p><a class="lnk" href="${p.url}" target="_blank" rel="noopener">Visit</a></p>`:''}</div>`;document.body.append(d);d.showModal();const close=()=>{d.close();d.remove()};$('.x',d).onclick=close;d.onclick=e=>{if(e.target===d)close()};d.addEventListener('cancel',()=>setTimeout(()=>d.remove()))}
function initPartners(w){if(w.dataset.on)return;w.dataset.on=1;const tr=$('.ptrack',w);let x=0,v=reduce?0:.35,hover=false,down=false,x0=0,xs=0,moved=false,last=performance.now();
 const half=()=>tr.scrollWidth/2;
 const step=now=>{if(!document.body.contains(w))return;const dt=Math.min(50,now-last);last=now;if(!hover&&!down)x-=v*dt/16;const h=half();if(h>0){if(x<=-h)x+=h;if(x>0)x-=h}tr.style.transform=`translateX(${x}px)`;requestAnimationFrame(step)};later(()=>{last=performance.now();requestAnimationFrame(step)});
 w.addEventListener('pointerenter',()=>hover=true);w.addEventListener('pointerleave',()=>{hover=false;down=false;w.classList.remove('drag')});
 w.addEventListener('pointerdown',e=>{down=true;moved=false;x0=e.clientX;xs=x;w.classList.add('drag')});
 w.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-x0;if(Math.abs(dx)>5)moved=true;x=xs+dx});
 w.addEventListener('pointerup',()=>{down=false;w.classList.remove('drag')});
 w.addEventListener('focusin',()=>hover=true);w.addEventListener('focusout',()=>hover=false);
 $$('[data-partner]',w).forEach(b=>b.onclick=e=>{if(moved){e.preventDefault();return}partnerPop(b.dataset.partner)})}

/* ---------- chrome: drawer, header, footer, tools ---------- */
const NAV=[['Home','#/'],['Appeals','#/appeals'],['Zakat','#/zakat'],['Hijrah Walk','#/hijrah-walk'],['Events','#events'],['Get involved','#/volunteer'],['News','#/news'],['About us','#/about'],['Contact','#/contact']];
function chrome(){
 $('#tiles').innerHTML=[['#/donate','Donate','Choose an appeal',I.heart],['#/zakat','Zakat','Calculate what you owe',I.calc],['#/hijrah-walk','Hijrah Walk','Follow Imam Ehsan',I.walk],['#events','Events','Light of the Qur’an',I.cal]].map(t=>`<a href="${t[0]}">${t[3]}<span>${t[1]}<br><small>${t[2]}</small></span></a>`).join('');
 $('#dnav').innerHTML=NAV.map(n=>`<a href="${n[1]}">${n[0]}</a>`).join('');
 $('#dcontact').innerHTML=`<a href="${D.org.phoneHref}">${esc(D.org.phone)}</a><br><a href="mailto:${D.org.email}">${D.org.email}</a><div class="soc">${D.social.map(s=>`<a href="${s.url}" target="_blank" rel="noopener" aria-label="${esc(s.label)}">${socIcon[s.id]}</a>`).join('')}</div>`;
 const ap=D.appeals.filter(a=>!a.external).slice(0,8);
 $('#footer').innerHTML=`<div class="wrap"><div class="giv"><h2>Your Zakat delivers hope.</h2><div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn" href="#/donate">Donate</a><a class="btn line" href="#/zakat">Zakat calculator</a></div></div>
 <div class="cols"><div><img src="media/logos/ms-logo-yellow.webp" alt="Mission Salaam" width="84" height="84" style="margin-bottom:16px"><p class="addr"><a href="${D.org.phoneHref}">${esc(D.org.phone)}</a><br><a href="mailto:${D.org.email}">${D.org.email}</a></p><div class="soc">${D.social.map(s=>`<a href="${s.url}" target="_blank" rel="noopener" aria-label="${esc(s.label)}">${socIcon[s.id]}</a>`).join('')}</div></div>
 <div><h4>Site</h4><ul>${NAV.slice(1).map(n=>`<li><a href="${n[1]}">${n[0]}</a></li>`).join('')}<li><a href="#/jummah">Jummah Giving</a></li><li><a href="#/privacy">Privacy notice</a></li></ul></div>
 <div><h4>Appeals</h4><ul>${ap.map(a=>`<li><a href="${appealHref(a)}">${esc(a.title)}</a></li>`).join('')}<li><a href="#/appeals">All appeals</a></li></ul></div>
 <div><h4>This page</h4><div class="tools"><button type="button" id="t-dark">${I.moon}<span>Dark mode</span></button><button type="button" id="t-listen">${I.speak}<span>Listen to this page</span></button><label class="sr" for="t-lang">Language</label><select id="t-lang"><option value="en">English</option><option value="ur">اردو Urdu</option><option value="ar">العربية Arabic</option><option value="bn">বাংলা Bengali</option><option value="pa">ਪੰਜਾਬੀ Punjabi</option><option value="pl">Polski</option><option value="ro">Română</option><option value="so">Soomaali</option></select><p class="note" id="t-note">Translation uses Google Translate on missionsalaam.org.uk.</p></div></div></div>
 <div class="base"><span>© ${new Date().getFullYear()} Mission Salaam. Registered charity in England and Wales, no. ${D.org.charityNo}. <a class="staff" href="#/admin">Staff login</a></span><a class="smr" href="https://www.instagram.com/smrdigitaluk" target="_blank" rel="noopener"><span>Designed and built by</span><img src="media/logos/smr-digital-logo-white.svg" alt="SMR Digital" width="136" height="22"></a></div></div>`;
 // drawer
 const dr=$('#drawer'),mb=$('#menubtn');const open=o=>{dr.classList.toggle('open',o);dr.setAttribute('aria-hidden',!o);mb.setAttribute('aria-expanded',o);document.body.classList.toggle('locked',o);if(o)setTimeout(()=>$('.x',dr).focus(),50);else mb.focus({preventScroll:true})};
 mb.onclick=()=>open(true);$$('[data-close]',dr).forEach(b=>b.onclick=()=>open(false));dr.addEventListener('click',e=>{if(e.target.closest('a'))open(false)});addEventListener('keydown',e=>{if(e.key==='Escape'&&dr.classList.contains('open'))open(false);if(e.key==='Tab'&&dr.classList.contains('open')){const f=$$('a,button',$('.panel',dr));if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}}});
 // scroll: progress, header shrink, back to top
 const hdr=$('#hdr'),pr=$('#progress'),tt=$('#totop');let tick=false;addEventListener('scroll',()=>{if(tick)return;tick=true;requestAnimationFrame(()=>{const y=scrollY,m=document.documentElement.scrollHeight-innerHeight;pr.style.transform=`scaleX(${m>0?y/m:0})`;hdr.classList.toggle('small',y>40);tt.classList.toggle('show',y>900);tick=false})},{passive:true});tt.onclick=()=>scrollTo({top:0,behavior:reduce?'auto':'smooth'});
 // dark mode
 const dk=$('#t-dark');const setDk=()=>{const on=document.documentElement.dataset.theme==='dark';dk.querySelector('span').textContent=on?'Light mode':'Dark mode';dk.setAttribute('aria-pressed',on)};setDk();dk.onclick=()=>{const on=document.documentElement.dataset.theme==='dark';if(on)delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme='dark';try{localStorage.setItem('ms-theme',on?'':'dark')}catch(e){}setDk()};
 // listen
 const ls=$('#t-listen');if(!('speechSynthesis' in window))ls.hidden=true;else ls.onclick=()=>{const s=speechSynthesis;if(s.speaking){s.cancel();ls.querySelector('span').textContent='Listen to this page';return}const root=shell.hidden?view:shell;const txt=[...root.querySelectorAll('h1,h2,h3,p,li,blockquote,dd')].filter(e=>e.offsetParent!==null&&!e.closest('.backbar')).map(e=>e.innerText.trim()).filter(Boolean).join('. ').slice(0,12000);const u=new SpeechSynthesisUtterance(txt);u.lang=document.documentElement.lang||'en-GB';u.rate=1;u.onend=()=>ls.querySelector('span').textContent='Listen to this page';s.speak(u);ls.querySelector('span').textContent='Stop reading'};
 // language
 const lg=$('#t-lang');let saved='en';try{saved=localStorage.getItem('ms-lang')||'en'}catch(e){}lg.value=saved;applyLang(saved,false);lg.onchange=()=>{try{localStorage.setItem('ms-lang',lg.value)}catch(e){}applyLang(lg.value,true)};
 // hijrah strip text
 const st=walkState();$('#strip-txt').innerHTML=`${gbp(D.hijrah.raised)} raised<span class="w2"> for widows and orphans</span>. ${esc(st.label)}.`}
function applyLang(l,user){const rtl=l==='ur'||l==='ar';document.documentElement.dir=rtl?'rtl':'ltr';document.documentElement.lang=l==='en'?'en-GB':l;const live=/missionsalaam\.org\.uk$/.test(location.hostname);const note=$('#t-note');
 if(l==='en'){document.cookie='googtrans=;path=/;max-age=0';if(user&&live)location.reload();note.textContent='Translation uses Google Translate on missionsalaam.org.uk.';return}
 if(live){document.cookie=`googtrans=/en/${l};path=/`;if(!window.__gt){window.__gt=1;window.googleTranslateElementInit=()=>new google.translate.TranslateElement({pageLanguage:'en',autoDisplay:false},'gt');const d=document.createElement('div');d.id='gt';d.hidden=true;document.body.append(d);const s=document.createElement('script');s.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';document.head.append(s)}}
 else note.textContent=(rtl?'Right-to-left layout is on. ':'')+'The page text is translated on the live site; this preview stays in English.'}

/* ---------- brand intro: once per visit. The logo builds itself live from crisp layers: every move is a
   transform/opacity animation on the compositor (Web Animations); only the small vector globe canvas is drawn per frame. ---------- */
const INTRO=(()=>{let seen=false;try{seen=sessionStorage.getItem('ms-intro')}catch(e){}return !seen&&!reduce&&location.hash.length<3})();
let gate=null,gateOpen=null;if(INTRO)gate=new Promise(r=>{gateOpen=()=>{gate=null;gateOpen=null;r()}});
const later=fn=>gate?gate.then(fn):fn();   // page motion (hero canvas, counters, marquee) waits until the intro hands over
function intro(){const H=document.documentElement;if(!INTRO){H.classList.remove('pre-intro');return}try{sessionStorage.setItem('ms-intro','1')}catch(e){}
 const A='media/intro/',YEL='#FFCC06',PUR='#361148';
 const o=document.createElement('div');o.id='intro';o.setAttribute('role','presentation');
 o.innerHTML=`<div class="im"><div class="ist"></div><img class="fin" src="${A}logo-final.webp" alt="" width="840" height="840"></div><button type="button">Skip</button>`;
 document.body.append(o);H.classList.add('intro-on','intro-hide');requestAnimationFrame(()=>H.classList.remove('pre-intro'));
 const box=$('.im',o),stage=$('.ist',o),fin=$('.fin',o);let done=false,started=false,anims=[],raf=0;
 const end=()=>{if(done)return;done=true;clearTimeout(safety);cancelAnimationFrame(raf);o.classList.add('still');anims.forEach(a=>a.cancel());anims=[];
  H.classList.remove('intro-hide');
  const to=$('.brand img').getBoundingClientRect(),from=fin.getBoundingClientRect();
  const dx=to.left+to.width/2-(from.left+from.width/2),dy=to.top+to.height/2-(from.top+from.height/2),sc=to.width/from.width;
  requestAnimationFrame(()=>{stage.remove();fin.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${sc})`;o.classList.add('fly')});
  setTimeout(()=>{o.classList.add('out');gateOpen&&gateOpen()},520);setTimeout(()=>{o.remove();H.classList.remove('intro-on')},1100)};
 const bail=()=>{if(started||done)return;o.classList.add('still');setTimeout(end,700)};
 const safety=setTimeout(bail,4500);$('button',o).onclick=end;
 // ---- load + decode everything first
 const plus=!!(window.CSS&&CSS.supports&&CSS.supports('mix-blend-mode','plus-lighter'));
 const names=['hand-l','hand-r','disc','ring','ribbon','logo-final'].concat(plus?['top-letters','bottom-letters']:['top-full','bot-full']);
 const img={},ld=n=>new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.alt='';i.onload=()=>(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>{img[n]=i;res()});i.onerror=rej;i.src=A+n+'.webp'});
 const data=window.__MSINTRO?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src=A+'intro-data.js';s.onload=res;s.onerror=rej;document.head.append(s)});
 Promise.all([data,...names.map(ld),document.fonts?document.fonts.ready:0]).then(()=>{if(done)return;build()}).catch(bail);
 // ---- easing + motion (ported 1:1 from logo-anim/render.py; logo space is 1080 units)
 const cl=x=>x<0?0:x>1?1:x,oc=x=>1-Math.pow(1-cl(x),3),oexpo=x=>(x=cl(x))>=1?1:1-Math.pow(2,-10*x),
  ioc=x=>(x=cl(x))<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,oback=(x,s)=>{x=cl(x)-1;return 1+(s+1)*x*x*x+s*x*x},span=(t,a,b)=>(t-a)/(b-a);
 const TEND=179/60,RAD=Math.PI/180,omega=t=>{if(t<.55)return 0;let w=30+65*Math.pow(1-Math.min(1,(t-.55)/1.1),2);const s=(t-(TEND-.35))/.35;if(s>0)w*=Math.pow(1-Math.min(1,s),2);return w*RAD};
 const NS=3000,cum=new Float64Array(NS+1);for(let i=1;i<=NS;i++){const a=TEND*(i-1)/NS,b=TEND*i/NS;cum[i]=cum[i-1]+(omega(a)+omega(b))/2*(b-a)}
 const phase=t=>{if(t>=TEND)return 0;if(t<=0)return -cum[NS];const x=t/TEND*NS,i=Math.floor(x);return cum[i]+(cum[i+1]-cum[i])*(x-i)-cum[NS]};
 function build(){
  const M=window.__MSINTRO.m,L=M.layers,dpr=Math.min(3,window.devicePixelRatio||1);
  // pin the logo box to whole device pixels, and every layer below to whole device pixels inside it, so the
  // separately composited layers register exactly (no half-pixel snapping between neighbouring pieces)
  {const r=box.getBoundingClientRect(),fx=r.left*dpr%1,fy=r.top*dpr%1;box.style.left=(-fx/dpr)+'px';box.style.top=(-fy/dpr)+'px'}
  const U=box.clientWidth/1080,dn=v=>Math.floor(v*dpr+1e-6)/dpr,up=v=>Math.ceil(v*dpr-1e-6)/dpr,q=v=>v.toFixed(4)+'px';
  const O={x:0,y:0};
  // lay: a composited wrapper on whole device pixels (absolute logo coords x,y,w,h) with its content painted at the exact sub-pixel spot
  const lay=(par,po,x,y,w,h,content,cls='')=>{const X=x*U,Y=y*U,l=dn(X),t=dn(Y),e=document.createElement('div');e.className='ly '+cls;
   Object.assign(e.style,{left:q(l-po.x),top:q(t-po.y),width:q(up(X+w*U)-l),height:q(up(Y+h*U)-t)});e.o={x:l,y:t};
   if(content){content.className='in';Object.assign(content.style,{left:q(X-l),top:q(Y-t),width:q(w*U),height:q(h*U)});e.append(content)}
   par.append(e);return e};
  const origin=(e,x,y)=>e.style.transformOrigin=q(x*U-e.o.x)+' '+q(y*U-e.o.y),warm=e=>(e.style.opacity='.002',e);
  const K={};
  // yellow disc, opened from behind the hands/globe by a growing circular window (wrapper scale + counter-scale)
  {const [cx,cy]=M.disc.centre,R=M.disc.r1,p=L.disc;K.dw=warm(lay(stage,O,cx-R,cy-R,2*R,2*R,null,'dw'));origin(K.dw,cx,cy);
   K.di=lay(K.dw,K.dw.o,p.x,p.y,p.w,p.h,img.disc);origin(K.di,cx,cy)}
  // outer ring, drawn clockwise from 12 o'clock: two half-windows rotate about the ring centre, content counter-rotated (net still)
  {const [cx,cy]=M.ring.centre,p=L.ring,H2=560;
   K.rr=warm(lay(stage,O,cx,0,1080-cx,1080,null,'clip'));K.ra=lay(K.rr,K.rr.o,cx-H2,cy-H2,H2,2*H2,null,'clip');origin(K.ra,cx,cy);
   K.rai=lay(K.ra,K.ra.o,p.x,p.y,p.w,p.h,img.ring.cloneNode());origin(K.rai,cx,cy);
   K.rl=warm(lay(stage,O,0,0,cx,1080,null,'clip'));K.rb=lay(K.rl,K.rl.o,cx,cy-H2,H2,2*H2,null,'clip');origin(K.rb,cx,cy);
   K.rbi=lay(K.rb,K.rb.o,p.x,p.y,p.w,p.h,img.ring.cloneNode());origin(K.rbi,cx,cy);
   K.rf=warm(lay(stage,O,p.x,p.y,p.w,p.h,img.ring))}
  {const p=L.ribbon;K.rib=warm(lay(stage,O,p.x,p.y,p.w,p.h,img.ribbon))}
  // lettering: both arcs wipe along their length together (1.90-2.50 s) = overlapping hat-weighted sectors, each fading in
  // turn and added together (plus-lighter) - the per-pixel soft wipe of render.py. Every sector layer shares the same
  // full-box geometry so they register exactly; each shows its own crop of the atlas through a plain (non-composited) clip.
  {const g=document.createElement('div');g.className='lt';stage.append(g);K.tl=[];
   if(!plus)for(const n of ['bot-full','top-full']){const p=L[n];K.tl.push([warm(lay(g,O,p.x,p.y,p.w,p.h,img[n])),-1])}
   else for(const [key,at] of [['top','top-letters'],['bot','bottom-letters']])for(const t of M[key].tiles){const e=warm(lay(g,O,0,0,1080,1080,null,'pl')),cd=document.createElement('div'),i=img[at].cloneNode();
    cd.className='cut';Object.assign(cd.style,{left:q(t.x*U-e.o.x),top:q(t.y*U-e.o.y),width:q(t.w*U),height:q(t.h*U)});
    i.className='in';Object.assign(i.style,{left:q(-t.ax*U),top:q(-t.ay*U),width:q(M[key].atlas[0]*U),height:q(M[key].atlas[1]*U)});
    cd.append(i);e.append(cd);K.tl.push([e,t.u])}}
  for(const n of ['hand-l','hand-r']){const p=L[n];K[n]=warm(lay(stage,O,p.x,p.y,p.w,p.h,img[n]));origin(K[n],p.pivot[0],p.pivot[1])}
  // globe: vector poses (from globe.py) for half a meridian period; mirrored and cross-faded for sub-pixel smooth spin
  const G=M.globe,side=2*(G.R*G.scale+3),gx=G.centre[0]-side/2,gy=G.centre[1]-side/2;
  const cv=document.createElement('canvas'),gw=lay(stage,O,gx,gy,side,side,null);K.globe=warm(gw);origin(gw,G.pivot[0],G.pivot[1]);
  const W=cv.width=cv.height=Math.round(parseFloat(gw.style.width)*dpr);cv.className='in';Object.assign(cv.style,{left:0,top:0,width:q(W/dpr),height:q(W/dpr)});gw.append(cv);
  const ctx=cv.getContext('2d'),k=U*G.scale*dpr,ox=(G.centre[0]*U-gw.o.x)*dpr,oy=(G.centre[1]*U-gw.o.y)*dpr;
  const bin=Uint8Array.from(atob(window.__MSINTRO.g),c=>c.charCodeAt(0));let bi=0;
  const u16=()=>{const v=bin[bi]|bin[bi+1]<<8;bi+=2;return v},vi=()=>{let v=0,sh=0,b;do{b=bin[bi++];v|=(b&127)<<sh;sh+=7}while(b&128);return(v>>>1)^-(v&1)};
  const NM=u16(),P=[];
  for(let j=0;j<=NM;j++){const path=new Path2D(),n=bin[bi++];for(let h=0;h<n;h++){const np=u16(),qq=new Float32Array(np*2);let x=0,y=0;for(let m=0;m<np;m++){x+=vi();y+=vi();qq[2*m]=x/G.Q;qq[2*m+1]=y/G.Q}
    for(const sg of [1,-1]){path.moveTo(qq[0],sg*qq[1]);for(let m=1;m<np;m++)path.lineTo(qq[2*m],sg*qq[2*m+1]);path.closePath()}}P.push(path)}
  let last='';const DL=G.DLON,HALF=DL/2;
  K.draw=t=>{const p=phase(t),pm=((p%DL)+DL)%DL,mir=pm>HALF,x=(mir?DL-pm:pm)/HALF*NM;let j=Math.floor(x),f=x-j;if(j>=NM){j=NM;f=0}if(f<.002)f=0;
   const key=mir+':'+j+':'+f.toFixed(3);if(key===last)return;last=key;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,W);ctx.setTransform(mir?-k:k,0,0,k,ox,oy);
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-f;ctx.fillStyle=YEL;ctx.fill(P[j]);
   if(f>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=f;ctx.fill(P[j+1])}
   ctx.globalCompositeOperation='destination-over';ctx.globalAlpha=1;ctx.fillStyle=PUR;ctx.beginPath();ctx.arc(0,0,G.R,0,7);ctx.fill();ctx.globalCompositeOperation='source-over'};
  K.draw(0);
  // two frames for layers to raster at their final resolution, then go
  requestAnimationFrame(()=>requestAnimationFrame(()=>start(K,U)))}
 function start(K,U){if(done)return;started=true;
  const seq=f=>{const a=[],k=[];for(let i=0;i<=180;i++){const v=f(i/60);v.offset=i/180;a.push(v);k.push(JSON.stringify(Object.assign({},v,{offset:0})))}return a.filter((v,i)=>i===0||i===180||k[i]!==k[i-1]||k[i]!==k[i+1])};   // 60 fps samples, flat runs collapsed
  const run=(e,frames,opt)=>{const a=e.animate(frames,Object.assign({duration:3000,fill:'both',easing:'linear'},opt));anims.push(a);return a};
  const first=f=>{for(let ms=0;ms<=3000;ms++)if(f(ms/1000))return ms/3000;return 1};   // exact switch points for steps
  const stepK=(off,a,b,prop='opacity')=>[{[prop]:a},{[prop]:a,offset:off},{[prop]:b,offset:off},{[prop]:b}];
  // hands rise with stagger + rotation
  for(const [n,t0,sg] of [['hand-l',.10,1],['hand-r',.18,-1]])run(K[n],seq(t=>{const u=span(t,t0,t0+.9);
   return{transform:`translate3d(0,${((1-oexpo(u))*330*U).toFixed(2)}px,0) rotate(${(-sg*(1-oc(u))*13).toFixed(3)}deg) scale(${(.94+.06*oc(u)).toFixed(4)})`,opacity:oc(u/.35)}}));
  // globe drops in spinning, soft bounce
  const gA=run(K.globe,seq(t=>{const u=span(t,.55,1.45);return{transform:`translate3d(0,${(-(1-oback(u,1.1))*300*U).toFixed(2)}px,0) scale(${(.92+.08*oc(u)).toFixed(4)})`,opacity:u>0?oc(u/.3):0}}));
  // disc grows from behind
  {const r0=200.5,r1=353.672,s=t=>(r0+(r1-r0)*oc(span(t,1.15,1.8)))/r1;
   run(K.dw,seq(t=>{const ud=span(t,1.15,1.8);return{transform:`scale(${s(t).toFixed(5)})`,opacity:ud>0?oc(ud/.45):0}}));
   run(K.di,seq(t=>({transform:`scale(${(1/s(t)).toFixed(5)})`})))}
  for(const [e,u] of K.tl)run(e,[{opacity:0},{opacity:1}],u<0?{delay:1900,duration:600}:{delay:(1.9+.4*u)*1000,duration:200});
  // ring sweep
  {const sw=t=>Math.min(1,ioc(span(t,1.10,1.95))*1.002),th=t=>360*sw(t);
   run(K.ra,seq(t=>({transform:`rotate(${Math.min(180,th(t)).toFixed(3)}deg)`})));run(K.rai,seq(t=>({transform:`rotate(${(-Math.min(180,th(t))).toFixed(3)}deg)`})));
   run(K.rb,seq(t=>({transform:`rotate(${Math.max(0,th(t)-180).toFixed(3)}deg)`})));run(K.rbi,seq(t=>({transform:`rotate(${(-Math.max(0,th(t)-180)).toFixed(3)}deg)`})));
   const half=first(t=>th(t)>180),full=first(t=>sw(t)>=1);
   const s0=first(t=>th(t)>0.6);run(K.rr,[{opacity:0},{opacity:0,offset:s0},{opacity:1,offset:s0},{opacity:1,offset:full},{opacity:0,offset:full},{opacity:0}]);run(K.rf,stepK(full,0,1));
   run(K.rl,[{opacity:0},{opacity:0,offset:half},{opacity:1,offset:half},{opacity:1,offset:full},{opacity:0,offset:full},{opacity:0}])}
  // lower band fades, then both lines of lettering wipe along their arcs together
  run(K.rib,seq(t=>({opacity:oc(span(t,1.70,2.10))})));
  const loop=()=>{if(done)return;const ct=gA.currentTime;K.draw(ct==null?0:ct/1000);raf=requestAnimationFrame(loop)};loop();
  gA.finished.then(()=>{if(done)return;K.draw(3);end()},()=>{})}
}

/* ---------- boot ---------- */
fetch(window.MSE_DATA_URL||'events/seed.json').then(r=>r.json()).then(e=>{window.__events=e}).catch(()=>{});
chrome();route();intro();
})();

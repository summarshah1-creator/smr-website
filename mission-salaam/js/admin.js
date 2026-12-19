/* Mission Salaam staff dashboard preview (#/admin). Everything except the Hijrah Walk figures is example data. */
(function(){
'use strict';
const D=window.MS;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gbp=n=>'£'+Math.round(+n).toLocaleString('en-GB');
let tt;function toast(t){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.append(el)}el.textContent=t;el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,2800)}
const PREVIEW='Preview only. Nothing was sent or saved.';

/* icons, drawn to match the site's 2px line */
const I={
 overview:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/></svg>',
 vol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 21c.6-4.4 3.6-7 7.5-7s6.9 2.6 7.5 7"/></svg>',
 fund:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21V3.5M5 4h12l-2.5 4L17 12H5"/></svg>',
 appeals:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 events:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="5" width="17" height="15"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
 inbox:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3.5 13.5 6 5h12l2.5 8.5V20h-17z"/><path d="M3.5 13.5H9a3 3 0 0 0 6 0h5.5"/></svg>',
 settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><path d="M14 4.5h4v5h-4zM6 14.5h4v5H6z"/></svg>',
 more:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
 go:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
 back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>',
 ext:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
 wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20l1.2-3.6A8 8 0 1 1 8 19z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8c-1-.4-2.3-1.7-2.7-2.7l.8-1-1-2z" fill="currentColor" stroke="none"/></svg>',
 mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3.5 5.5h17v13h-17z"/><path d="M3.5 6l8.5 7 8.5-7"/></svg>',
 dl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
 plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
 tick:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M4.5 12.5l5 5 10-11"/></svg>'
};

/* ---------- example data ---------- */
const TYPES={jordan:'Jordan deployment',pakistan:'Pakistan deployment',uganda:'Uganda deployment',events:'Event helper'};
const depQ=(why,pass,dates,before,heard,med)=>[['Why do you want to go?',why],['Passport valid until',pass],['Dates you could travel',dates],['Volunteered before?',before],['Medical or dietary needs',med||'None'],['How did you hear about us?',heard]];
const evQ=(roles,avail,before,heard)=>[['Event',"Light of the Qur’an, Sat 30 January, Crescent Hall"],['Roles they’d like',roles],['Available from',avail],['Volunteered before?',before],['How did you hear about us?',heard]];
const VOL=[
 {id:'v1',name:'Hamza T.',type:'pakistan',status:'New',when:'19 Dec, 10:14',city:'Luton',a:depQ('I’ve given to the water appeal for three years and want to see the hand pumps go in myself.','March 2031','Any two weeks between February and April','Yes, food bank in Luton every Saturday','Instagram')},
 {id:'v2',name:'Safiya M.',type:'jordan',status:'New',when:'19 Dec, 08:52',city:'Dunstable',a:depQ('I’m a nurse and would like to help where families have been displaced.','August 2029','Easter holidays','Yes, two hospital charity events','A friend who went last year','Vegetarian')},
 {id:'v3',name:'Kareem J.',type:'events',status:'New',when:'18 Dec, 21:30',city:'Luton',a:evQ('Door and tickets, setting up','4pm on the day','No, first time','The events page')},
 {id:'v4',name:'Noor A.',type:'uganda',status:'New',when:'17 Dec, 13:05',city:'Bedford',a:depQ('My family supported the masjid there and I want to be at the next opening.','June 2030','Summer, July or August','Yes, school fundraising','Jummah announcement')},
 {id:'v5',name:'Rayan P.',type:'events',status:'Contacted',when:'16 Dec, 19:40',city:'Luton',a:evQ('Stewarding','5pm on the day','Yes, Eid fair helper','WhatsApp group')},
 {id:'v6',name:'Leila S.',type:'jordan',status:'Contacted',when:'15 Dec, 11:22',city:'Watford',a:depQ('Studying Arabic and would love to use it to help.','January 2032','Any time after June','No','Islam Channel')},
 {id:'v7',name:'Tariq W.',type:'uganda',status:'Contacted',when:'9 Dec, 16:10',city:'Luton',a:depQ('I run a building firm and can help on the masjid builds.','October 2028','November','Yes, built a classroom abroad before','Instagram')},
 {id:'v8',name:'Musa K.',type:'pakistan',status:'Approved',when:'12 Dec, 09:45',city:'Leagrave',a:depQ('My parents are from Kotli and I want to give back.','May 2033','February half term','Yes, flood appeal packing in 2022','Facebook')},
 {id:'v9',name:'Hafsa D.',type:'events',status:'Approved',when:'10 Dec, 20:02',city:'Luton',a:evQ('Sisters’ entrance, refreshments','3pm on the day','Yes, every Mission Salaam dinner','Last event')},
 {id:'v10',name:'Sumayyah L.',type:'events',status:'Approved',when:'6 Dec, 14:18',city:'Houghton Regis',a:evQ('Photography','4pm on the day','Yes, photography for her masjid','Instagram')}
];
VOL.forEach((v,i)=>{v.phone='07700 900'+String(311+i*37).slice(-3);v.email=v.name.split(' ')[0].toLowerCase()+'@example.com'});

const INBOX=[
 {id:'m1',kind:'Contact form',from:'Bushra H.',status:'Unread',when:'19 Dec, 11:48',subject:'Zakat on gold jewellery',body:'Assalamu alaikum. I have some gold jewellery I wear every day. Do I need to pay Zakat on it, and can I give it to the Gaza appeal?'},
 {id:'m2',kind:'Pledge form',from:'Adnan F.',status:'Unread',when:'19 Dec, 09:15',subject:'Pledge: £250 to Build a Masjid',body:'I pledged £250 at the dinner towards a masjid in Azad Kashmir. I will pay by the end of January. Please send me the bank details again.'},
 {id:'m3',kind:'Masjid enquiry',from:'Rukhsana B.',status:'Unread',when:'18 Dec, 17:02',subject:'Name plate for my late father',body:'We want to build a masjid in my father’s name. How long does it take and can we see the land before it starts?'},
 {id:'m4',kind:'Gift Aid change',from:'Imran Q.',status:'Replied',when:'17 Dec, 12:30',subject:'New home address',body:'I have moved house. Please update my Gift Aid declaration with my new address.'},
 {id:'m5',kind:'Contact form',from:'Halima O.',status:'Replied',when:'16 Dec, 08:41',subject:'Receipt for my donation',body:'Could you email me a receipt for my October donations for my records?'},
 {id:'m6',kind:'Pledge form',from:'Zubair N.',status:'Done',when:'14 Dec, 22:10',subject:'Pledge: £30 a month, Orphan Care',body:'Pledged at the Jummah talk to sponsor an orphan. Set up online now, thank you.'}
];
INBOX.forEach((m,i)=>{m.phone='07700 900'+String(512+i*41).slice(-3);m.email=m.from.split(' ')[0].toLowerCase()+'@example.com'});

const PAGES=[
 {name:'Amina K.',title:'Sponsored 10k round Wardown Park',hw:true,target:500,raised:620,last:'2h ago',status:'Live'},
 {name:'Omar S.',title:'Our family Hijrah Walk team',hw:true,target:2000,raised:1410,last:'5h ago',status:'Live'},
 {name:'Bilal H.',title:'Cycling Luton to London for Gaza',hw:false,target:1500,raised:1085,last:'Yesterday',status:'Live'},
 {name:'Zainab R.',title:'Year 5 bake sale for orphans',hw:false,target:300,raised:285,last:'Yesterday',status:'Live'},
 {name:'Fatima N.',title:'Birthday fundraiser for clean water',hw:false,target:250,raised:250,last:'3 days ago',status:'Live'},
 {name:'Yusuf A.',title:'Climbing Snowdon for widows’ homes',hw:false,target:1000,raised:340,last:'4 days ago',status:'Live'},
 {name:'Maryam T.',title:'Sponsored silence, Hijrah Walk',hw:true,target:200,raised:0,last:'',status:'Waiting'},
 {name:'Ibrahim D.',title:'Masjid Jummah collection',hw:false,target:750,raised:0,last:'',status:'Waiting'}
];

const WEEKS=[['27 Oct',4180],['3 Nov',4520],['10 Nov',3960],['17 Nov',4410],['24 Nov',4890],['1 Dec',6940],['8 Dec',7310],['15 Dec',4210]];
const FEED=[
 ['12:41','<b>Amina K.</b> gave £50 a month to Orphan Care, with Gift Aid','#/admin/appeals'],
 ['11:52','4 tickets sold for <b>Light of the Qur’an</b>','#/admin/events'],
 ['11:48','New contact form from <b>Bushra H.</b>: Zakat on gold jewellery','#/admin/inbox?open=m1'],
 ['11:20','<b>Omar S.</b> raised £120 on his Hijrah Walk team page','#/admin/fundraising'],
 ['10:14','New volunteer: <b>Hamza T.</b>, Pakistan deployment','#/admin/volunteers?open=v1'],
 ['09:15','Pledge form from <b>Adnan F.</b>: £250 to Build a Masjid','#/admin/inbox?open=m2'],
 ['08:52','New volunteer: <b>Safiya M.</b>, Jordan deployment','#/admin/volunteers?open=v2'],
 ['Yesterday','23 new Gift Aid declarations added to the next claim','#/admin/overview']
];
const appealOn={};const appealAmt=a=>{let h=0;for(const c of a.slug)h=(h*31+c.charCodeAt(0))%9973;return 180+h%2400};
(D.appeals||[]).forEach(a=>appealOn[a.slug]=!['dawah','new-muslims'].includes(a.slug));

const S={volF:'all',volT:'all',inF:'all'};

/* ---------- shared bits ---------- */
const TABS=[['overview','Overview',I.overview],['volunteers','Volunteers',I.vol],['fundraising','Fundraising',I.fund],['appeals','Appeals',I.appeals],['events','Events',I.events],['inbox','Forms and enquiries',I.inbox],['settings','Settings',I.settings]];
const BOTTOM=[['overview','Overview',I.overview],['volunteers','Volunteers',I.vol],['fundraising','Fundraising',I.fund],['inbox','Inbox',I.inbox],['more','More',I.more]];
const countNew=()=>VOL.filter(v=>v.status==='New').length, countUnread=()=>INBOX.filter(m=>m.status==='Unread').length;
const badge=id=>{const n=id==='volunteers'?countNew():id==='inbox'?countUnread():0;return n?`<i class="a-n" aria-label="${n} new">${n}</i>`:''};
const mark=s=>`<span class="a-st s-${s.toLowerCase()}">${esc(s==='Waiting'?'Waiting for approval':s)}</span>`;
const head=(h,p,act='')=>`<div class="a-hd"><div><h1>${esc(h)}</h1>${p?`<p>${p}</p>`:''}</div>${act?`<div class="a-acts">${act}</div>`:''}</div>`;
const H=D.hijrah;

/* ---------- tabs ---------- */
const T={};
T.overview=()=>{
 const max=Math.max(...WEEKS.map(w=>w[1]));const bw=100/WEEKS.length;
 const bars=WEEKS.map((w,i)=>{const h=Math.round(w[1]/max*150);const last=i===WEEKS.length-1;return `<g class="${last?'part':''}"><rect x="${i*bw+bw*.14}%" y="${170-h}" width="${bw*.72}%" height="${h}"><title>Week of ${w[0]}: ${gbp(w[1])}${last?' so far':''}</title></rect></g>`}).join('');
 const lbl=WEEKS.map((w,i)=>`<span>${w[0]}</span>`).join('');
 return head('Overview','Gifts, Gift Aid, volunteers, fundraisers and forms from the website, in one place.')+`
 <div class="a-figs">
  <div class="a-fig"><b>£18,460</b><span>Donations this month</span><small>612 gifts, £2,140 ahead of the same point in November</small></div>
  <div class="a-fig"><b>384</b><span>Monthly donors</span><small>11 joined this month, 2 stopped</small></div>
  <div class="a-fig a-gift"><b>£3,215</b><span>Gift Aid to claim from HMRC</span><small>236 gifts since the 1 December claim</small><button class="btn sm purple" type="button" data-toast="HMRC claim file ready. ${PREVIEW}">${I.dl}Export HMRC claim</button></div>
  <div class="a-fig"><b>186<em> of 300</em></b><span>Event tickets sold</span><small>Light of the Qur’an, Saturday 30 January</small></div>
  <a class="a-fig" href="#/admin/volunteers"><b>${countNew()}</b><span>New volunteer applications</span><small>Jordan, Pakistan, Uganda and event helpers</small></a>
  <a class="a-fig" href="#/admin/fundraising"><b>${H.fundraisers}</b><span>Active fundraisers</span><small>On the Hijrah Walk, from its fundraising page</small></a>
 </div>
 <div class="a-two">
  <section aria-labelledby="ch-h">
   <div class="a-sh"><h2 id="ch-h">Donations by week</h2><span class="small mute">Week of 15 Dec is so far</span></div>
   <figure class="a-chart" role="img" aria-label="Donations by week, last 8 weeks: ${WEEKS.map(w=>w[0]+' '+gbp(w[1])).join(', ')}">
    <svg width="100%" height="180" aria-hidden="true">
     <line x1="0" x2="100%" y1="170" y2="170" class="base"/>${bars}</svg>
    <div class="a-xl">${lbl}</div>
    <p class="a-cap"><b>${gbp(WEEKS[6][1])}</b> best week, 8 December</p>
   </figure>
   <div class="a-sh" style="margin-top:38px"><h2>Needs you today</h2></div>
   <ul class="a-todo">
    <li><a href="#/admin/volunteers"><b>${countNew()}</b><span>new volunteer applications to reply to</span>${I.go}</a></li>
    <li><a href="#/admin/inbox"><b>${countUnread()}</b><span>enquiries and pledge forms unanswered</span>${I.go}</a></li>
    <li><a href="#/admin/fundraising"><b>2</b><span>fundraising pages waiting for approval</span>${I.go}</a></li>
    <li><button type="button" data-toast="HMRC claim file ready. ${PREVIEW}"><b>£3,215</b><span>Gift Aid claim ready to export</span>${I.go}</button></li>
   </ul>
  </section>
  <section aria-labelledby="fd-h">
   <div class="a-sh"><h2 id="fd-h">Latest</h2><span class="small mute">Today</span></div>
   <ol class="a-feed">${FEED.map(f=>`<li><a href="${f[2]}"><time>${f[0]}</time><span>${f[1]}</span></a></li>`).join('')}</ol>
  </section>
 </div>`};

function listDetail(items,open,rowFn,detFn,empty){
 const sel=items.find(x=>x.id===open);const show=sel||items[0];
 return `<div class="a-split ${sel?'has-open':''}"><div class="a-list">${items.length?`<ul class="a-rows">${items.map(x=>`<li>${rowFn(x,show&&x.id===show.id)}</li>`).join('')}</ul>`:`<p class="mute" style="padding:24px 0">${empty}</p>`}</div>
 <aside class="a-detail" aria-live="polite">${show?detFn(show):''}</aside></div>`}

T.volunteers=(q)=>{
 const items=VOL.filter(v=>(S.volF==='all'||v.status===S.volF)&&(S.volT==='all'||v.type===S.volT));
 const F=['all','New','Contacted','Approved'];
 return head('Volunteers','Applications from the Get involved page and the deployment interest forms arrive here, with every answer.',`<button class="btn sm line" type="button" data-toast="Spreadsheet of volunteers ready. ${PREVIEW}">${I.dl}Export</button>`)+`
 <div class="a-filter"><div class="a-seg" role="group" aria-label="Filter by status">${F.map(f=>`<button type="button" data-volf="${f}" aria-pressed="${S.volF===f}">${f==='all'?'All':f}<small>${f==='all'?VOL.length:VOL.filter(v=>v.status===f).length}</small></button>`).join('')}</div>
 <label class="a-sel"><span class="sr">Type</span><select data-volt><option value="all">All types</option>${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${S.volT===k?'selected':''}>${v}</option>`).join('')}</select></label></div>`+
 listDetail(items,q.get('open'),(v,on)=>`<a class="a-row" href="#/admin/volunteers?open=${v.id}" ${on?'aria-current="true"':''}><span class="nm">${esc(v.name)}</span><span class="ty">${TYPES[v.type]}</span><span class="wh">${esc(v.when)}</span>${mark(v.status)}</a>`,
 v=>`<a class="a-backl" href="#/admin/volunteers">${I.back}All applications</a>
  <div class="a-dh"><h2>${esc(v.name)}</h2>${mark(v.status)}</div>
  <p class="a-meta">${TYPES[v.type]}. Applied ${esc(v.when)}. ${esc(v.city)}.</p>
  <dl class="a-kv"><dt>Phone</dt><dd>${v.phone}</dd><dt>Email</dt><dd>${v.email}</dd>${v.a.map(x=>`<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
  <div class="a-btns">${v.status!=='Approved'?`<button class="btn sm purple" type="button" data-approve="${v.id}">${I.tick}Approve</button>`:''}<button class="btn sm line" type="button" data-toast="Opens WhatsApp with ${esc(v.name)}. ${PREVIEW}">${I.wa}WhatsApp</button><button class="btn sm line" type="button" data-toast="Opens an email to ${esc(v.name)} with the ${v.type==='events'?'helper briefing':'information pack'} attached. ${PREVIEW}">${I.mail}Email</button></div>
  ${v.status==='New'?`<p><button class="textbtn" type="button" data-contacted="${v.id}">Mark as contacted</button></p>`:''}`,'No applications match this filter.')};

T.inbox=(q)=>{
 const items=INBOX.filter(m=>S.inF==='all'||m.status===S.inF);const F=['all','Unread','Replied','Done'];
 return head('Forms and enquiries','Contact forms, pledge forms, masjid enquiries and Gift Aid changes. No more digging through the inbox.')+`
 <div class="a-filter"><div class="a-seg" role="group" aria-label="Filter by status">${F.map(f=>`<button type="button" data-inf="${f}" aria-pressed="${S.inF===f}">${f==='all'?'All':f}<small>${f==='all'?INBOX.length:INBOX.filter(m=>m.status===f).length}</small></button>`).join('')}</div></div>`+
 listDetail(items,q.get('open'),(m,on)=>`<a class="a-row ${m.status==='Unread'?'unread':''}" href="#/admin/inbox?open=${m.id}" ${on?'aria-current="true"':''}><span class="nm">${esc(m.from)}</span><span class="ty">${esc(m.kind)}: ${esc(m.subject)}</span><span class="wh">${esc(m.when)}</span>${mark(m.status)}</a>`,
 m=>`<a class="a-backl" href="#/admin/inbox">${I.back}All forms</a>
  <div class="a-dh"><h2>${esc(m.subject)}</h2>${mark(m.status)}</div>
  <p class="a-meta">${esc(m.kind)} from ${esc(m.from)}. ${esc(m.when)}.</p>
  <blockquote class="a-msg">${esc(m.body)}</blockquote>
  <dl class="a-kv"><dt>Phone</dt><dd>${m.phone}</dd><dt>Email</dt><dd>${m.email}</dd></dl>
  <div class="a-btns"><button class="btn sm purple" type="button" data-toast="Opens a reply to ${esc(m.from)}. ${PREVIEW}">${I.mail}Reply by email</button><button class="btn sm line" type="button" data-toast="Opens WhatsApp with ${esc(m.from)}. ${PREVIEW}">${I.wa}WhatsApp</button></div>
  ${m.status!=='Done'?`<p><button class="textbtn" type="button" data-done="${m.id}">Mark as done</button></p>`:''}`,'Nothing here.')};

T.fundraising=()=>{const pct=Math.round(H.raised/H.target*100);
 return head('Fundraising','The Hijrah Walk, and the pages supporters set up to raise for you.',`<button class="btn sm purple" type="button" data-toast="Opens the page builder: title, target, photo and appeal. ${PREVIEW}">${I.plus}Create fundraising page</button>`)+`
 <section class="a-camp" aria-labelledby="hw-h">
  <div class="a-cl"><h2 id="hw-h">Imam Ehsan’s Hijrah Walk</h2><p>Makkah to Madinah, 500km, 23 December to 3 January. ${esc(H.zakat)}.</p><p class="src">These figures are real, from the walk’s fundraising page on ${esc(D.asOf)}.</p></div>
  <div class="a-cr"><div class="money"><b>${gbp(H.raised)}</b><span class="of">raised of ${gbp(H.target)}, ${pct}%</span><div class="bar"><i style="width:${Math.min(100,pct)}%"></i></div></div>
   <dl class="a-cf"><div><dt>Donors</dt><dd>${H.donors}</dd></div><div><dt>Fundraisers</dt><dd>${H.fundraisers}</dd></div><div><dt>Online</dt><dd>${gbp(H.online)}</dd></div><div><dt>Offline</dt><dd>${gbp(H.offline)}</dd></div></dl>
   <p class="a-btns"><a class="btn sm purple" href="${H.url}" target="_blank" rel="noopener">${I.ext}Open walk page</a><button class="btn sm line" type="button" data-toast="Update posted to the walk page and the website. ${PREVIEW}">Post an update</button></p></div>
 </section>
 <div class="a-sh"><h2>Supporter pages</h2><span class="small mute">Example pages. The walk’s ${H.fundraisers} real fundraisers appear here.</span></div>
 <ul class="a-pages">${PAGES.map((p,i)=>{const pc=p.target?Math.min(100,Math.round(p.raised/p.target*100)):0;return `<li>
  <div class="pn"><b>${esc(p.name)}</b><span>${esc(p.title)}${p.hw?' <em>Hijrah Walk</em>':''}</span></div>
  <div class="pm"><span class="r">${gbp(p.raised)}</span><span class="t">of ${gbp(p.target)}</span></div>
  <div class="pb"><div class="rule"><i style="width:${pc}%"></i></div><span>${p.status==='Waiting'?mark('Waiting'):p.raised>=p.target?'Target reached':'Last gift '+esc(p.last)}</span></div>
  <div class="pa">${p.status==='Waiting'?`<button class="btn sm purple" type="button" data-page="${i}">Approve</button>`:`<button class="textbtn" type="button" data-toast="Opens ${esc(p.name)}’s page. ${PREVIEW}">View</button>`}</div></li>`}).join('')}</ul>`};

T.appeals=()=>{const list=D.appeals||[];const live=list.filter(a=>appealOn[a.slug]).length;const tot=list.reduce((s,a)=>s+appealAmt(a),0);
 return head('Appeals',`${live} of ${list.length} appeals are live on the website. Switch one off and it disappears from every page at once.`,`<button class="btn sm purple" type="button" data-toast="Opens a new appeal: photo, story, gift amounts and Zakat eligibility. ${PREVIEW}">${I.plus}New appeal</button>`)+`
 <div class="a-tot"><div><b>${gbp(tot)}</b><span>given to appeals this month</span></div><div><b>${live}</b><span>live appeals</span></div><div><b>${list.filter(a=>a.emergency).length}</b><span>emergencies</span></div></div>
 <ul class="a-apps">${list.map(a=>`<li><div class="an"><b>${esc(a.title)}</b><span>${(a.emergency?['Emergency']:[]).concat((a.tags||[]).map(t=>({zakat:'Zakat',sadaqah:'Sadaqah',jariyah:'Sadaqah Jariyah',monthly:'Monthly',weekly:'Weekly'})[t]||t)).join(', ')}</span></div>
  <span class="am">${gbp(appealAmt(a))}<small>this month</small></span>
  <button type="button" class="a-sw" role="switch" aria-checked="${appealOn[a.slug]}" data-sw="${a.slug}"><span class="sr">Show ${esc(a.title)} on the website</span><i></i><em>${appealOn[a.slug]?'Live':'Off'}</em></button>
  <button type="button" class="textbtn" data-toast="Opens ${esc(a.title)} to edit. ${PREVIEW}">Edit</button></li>`).join('')}</ul>`};

T.events=()=>{const ev=window.__events||[];const ex={'light-of-the-quran-2027':['186 of 300 tickets','£1,488 tickets, £612 added donations'],'hijrah-walk-2026':['Campaign page','Sponsorship goes to the walk page'],'deploy-jordan':['14 registered interest',''],'deploy-pakistan':['22 registered interest',''],'deploy-uganda':['9 registered interest','']};
 const when=e=>{const s=(e.sessions||[])[0];if(!s||!s.start)return e.mode==='interest'?'Interest list':'';return new Date(s.start).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})};
 return head('Events','Tickets, check-in at the door and interest lists run from the organiser dashboard.',`<a class="btn sm purple" href="#admin">${I.go}Open organiser dashboard</a>`)+`
 <ul class="a-evs">${ev.length?ev.map(e=>`<li><a href="#admin"><div class="en"><b>${esc(e.title)}</b><span>${esc(when(e))}${e.mode==='tickets'&&e.venue&&e.venue.name?', '+esc(e.venue.name):''}</span></div><div class="es"><b>${esc((ex[e.id]||['',''])[0])}</b><span>${esc((ex[e.id]||['',''])[1])}</span></div>${I.go}</a></li>`).join(''):'<li><p class="mute" style="padding:20px 0">Loading events…</p></li>'}</ul>
 <div class="a-note"><p>In the organiser dashboard you can create an event, sell tickets with Gift Aid on added donations, scan tickets at the door from a phone, and message everyone who booked.</p><a class="lnk" href="#admin">Go to the organiser dashboard</a></div>`};

T.settings=()=>`${head('Settings','Payments, Gift Aid and who can get in.')}
 <section class="a-set"><h2>Payments</h2><div>
  <div class="a-line"><span class="a-st s-approved">Stripe connected</span><span class="mute small">Card, Apple Pay, Google Pay and Direct Debit</span></div>
  <dl class="a-kv"><dt>Payouts</dt><dd>Every weekday, to the charity bank account</dd><dt>Monthly gifts</dt><dd>Taken on the day each donor chose, failed payments retried for 7 days</dd><dt>Receipts</dt><dd>Emailed automatically, with Zakat or Sadaqah shown</dd></dl>
  <p class="a-btns"><button class="btn sm line" type="button" data-toast="Opens Stripe. ${PREVIEW}">${I.ext}Open Stripe</button></p></div></section>
 <section class="a-set"><h2>Gift Aid</h2><div>
  <div class="fld"><label for="a-ga">Declaration donors see at checkout</label><textarea id="a-ga" rows="5">${esc((D.giftAid&&D.giftAid.decl||'').replace('{amt}','[amount]'))}</textarea></div>
  <p class="hint">${esc(D.giftAid&&D.giftAid.notes||'')}</p>
  <dl class="a-kv"><dt>Last claim</dt><dd>1 December, exported as the HMRC Charities Online file</dd><dt>Next claim</dt><dd>£3,215 ready from 236 gifts</dd></dl>
  <p class="a-btns"><button class="btn sm purple" type="button" data-toast="${PREVIEW}">Save wording</button><button class="btn sm line" type="button" data-toast="HMRC claim file ready. ${PREVIEW}">${I.dl}Export HMRC claim</button></p></div></section>
 <section class="a-set"><h2>Team and access</h2><div>
  <ul class="a-team">${[['Example A.','You','Owner','Everything'],['Yusuf R.','Second admin','Admin','Everything, and can restore access'],['Hana M.','Trustee','View only','Figures and reports'],['Idris B.','Volunteer lead','Limited','Volunteers and forms only']].map(t=>`<li><b>${t[0]}</b><span>${t[1]}</span><span class="rl">${t[2]}</span><span class="mute small">${t[3]}</span></li>`).join('')}</ul>
  <p class="a-btns"><button class="btn sm line" type="button" data-toast="Invite sent by email. ${PREVIEW}">${I.plus}Invite someone</button></p></div></section>
 <section class="a-set"><h2>Sign-in and recovery</h2><div>
  <dl class="a-kv"><dt>Two-step sign-in</dt><dd>On for every admin</dd><dt>Recovery email</dt><dd>Set, for the charity’s main inbox</dd><dt>Second admin</dt><dd>Yusuf R. can reset access if a phone is lost, so the charity is never locked out</dd><dt>Recovery codes</dt><dd>10 unused, kept with the trustees</dd></dl>
  <p class="a-btns"><button class="btn sm line" type="button" data-toast="Recovery codes downloaded. ${PREVIEW}">${I.dl}Download recovery codes</button></p></div></section>`;

T.more=()=>head('More')+`<ul class="a-more">${TABS.filter(t=>!BOTTOM.some(b=>b[0]===t[0])).map(t=>`<li><a href="#/admin/${t[0]}">${t[2]}<span>${t[1]}</span>${I.go}</a></li>`).join('')}<li><a href="#admin">${I.events}<span>Organiser dashboard</span>${I.go}</a></li><li><a href="#/">${I.ext}<span>View the website</span>${I.go}</a></li></ul>`;

/* ---------- shell ---------- */
function shell(tab,body){
 const cur=TABS.find(t=>t[0]===tab);const bcur=BOTTOM.some(b=>b[0]===tab)?tab:'more';
 return `<div class="adm" data-tab="${tab}">
 <div class="adm-top">
  <p class="adm-ex" role="note"><b>Example data</b> <span>— your real figures appear here.</span> <span class="w2">The Hijrah Walk figures are real.</span></p>
  <div class="adm-bar"><a class="adm-brand" href="#/admin"><img src="media/logos/ms-logo-yellow.webp" alt="" width="36" height="36"><span>Mission Salaam</span><small>Staff</small></a>
   <a class="adm-site" href="#/">View site</a><span class="adm-me" title="Signed in as Example A.">EA</span></div>
 </div>
 <div class="adm-body">
  <div class="adm-sidecol"><nav class="adm-side" aria-label="Dashboard">${TABS.map(t=>`<a href="#/admin/${t[0]}" ${t[0]===tab?'aria-current="page"':''}>${t[2]}<span>${t[1]}</span>${badge(t[0])}</a>`).join('')}
   <div class="adm-sfoot"><a href="#admin">Events organiser dashboard</a><button type="button" data-toast="${PREVIEW}">Sign out</button></div></nav></div>
  <div class="adm-main" id="adm-main">${body}</div>
 </div>
 <nav class="adm-tabs" aria-label="Dashboard">${BOTTOM.map(b=>`<a href="#/admin/${b[0]}" ${b[0]===bcur?'aria-current="page"':''}>${b[2]}<span>${b[1]}</span>${badge(b[0])}</a>`).join('')}</nav>
 </div>`}

let root,tab,q;
function draw(){const fn=T[tab]||T.overview;root.innerHTML=shell(T[tab]?tab:'overview',fn(q));
 const cur=TABS.find(t=>t[0]===tab);document.title=(cur?cur[1]:tab==='more'?'More':'Overview')+' | Staff | Mission Salaam'}
function mount(el,t,qs){root=el;tab=t||'overview';q=qs||new URLSearchParams();draw();
 if(q.get('open')&&innerWidth<1100)scrollTo(0,0);
 if(tab==='events'&&!window.__events)fetch(window.MSE_DATA_URL||'events/seed.json').then(r=>r.json()).then(e=>{window.__events=e;if(root.isConnected&&tab==='events')draw()}).catch(()=>{});
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.toast){toast(d.toast);return}
  if(d.volf){S.volF=d.volf;draw();return}
  if(d.inf){S.inF=d.inf;draw();return}
  if(d.approve){const v=VOL.find(x=>x.id===d.approve);v.status='Approved';draw();toast(v.name+' approved. In the live dashboard they get the information pack by email.');return}
  if(d.contacted){VOL.find(x=>x.id===d.contacted).status='Contacted';draw();return}
  if(d.done){INBOX.find(x=>x.id===d.done).status='Done';draw();return}
  if(d.page){const p=PAGES[+d.page];p.status='Live';p.last='just now';draw();toast(p.name+'’s page is live. '+PREVIEW);return}
  if(d.sw){appealOn[d.sw]=!appealOn[d.sw];draw();toast((appealOn[d.sw]?'Shown on':'Hidden from')+' the website. '+PREVIEW);return}};
 root.onchange=e=>{if(e.target.matches('[data-volt]')){S.volT=e.target.value;draw()}};
}
window.MSAdmin={mount};
})();

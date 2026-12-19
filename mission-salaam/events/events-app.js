{
const $=s=>document.querySelector(s);
const app=$('#mse-app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const pd=s=>s?new Date(s):null;
const two=n=>String(n).padStart(2,'0');
const fmtT=d=>{const h=d.getHours(),m=d.getMinutes();return (h%12||12)+':'+two(m)+(h<12?' am':' pm')};
const fmtD=d=>DOW[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();
const money=v=>'£'+(Math.round(v*100)/100).toFixed(2).replace(/\.00$/,'');
const money2=v=>'£'+(Math.round(v*100)/100).toFixed(2);
const uid6=()=>Math.random().toString(36).slice(2,8);
const pageBase=()=>WP_BASE()||'https://missionsalaam.org.uk/events/';
const WP_BASE=()=>(window.MSE_WP&&window.MSE_WP.pageUrl)||'';
const safeUrl=u=>/^https:\/\//.test(u||'')?u:'';
const img=id=>!id?'':(/^(img\/|https?:\/\/|\/)/.test(id)?id:('/_blob/'+encodeURIComponent(id)));
const modeOf=e=>e.mode||'tickets';
const appealsOf=e=>String(e.donationAppeals||'Where Most Needed').split(',').map(x=>x.trim()).filter(Boolean);
const now=()=>new Date();

const DEMO_MSG='Demo version: bookings are not saved and no payment is taken.';
let canWrite=null;
let db=null, user=null, assets=null, downloads=null, myId=null, isEditor=false, live=false, preview=false;
let events=[], sales=[], myOrders=[], allOrders=[], waitlist=[];
let sel=null; // checkout state

/* ---------- derived ---------- */
const firstStart=e=>(e.sessions||[]).map(s=>pd(s.start)).filter(Boolean).sort((a,b)=>a-b)[0];
const lastEnd=e=>(e.sessions||[]).map(s=>pd(s.end||s.start)).filter(Boolean).sort((a,b)=>b-a)[0];
const isPast=e=>{const l=lastEnd(e);return l?l<now():false};
const whenLine=e=>{const d=firstStart(e);if(!d)return 'Dates to be confirmed';const l=lastEnd(e);if(modeOf(e)==='campaign'&&l&&l.toDateString()!==d.toDateString())return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+' – '+l.getDate()+' '+MON[l.getMonth()]+' '+l.getFullYear();return fmtD(d)+', '+fmtT(d)};
const upcomingSessions=e=>(e.sessions||[]).filter(s=>pd(s.end||s.start)>=now());
const visible=e=>e.status!=='draft'&&e.visibility!=='private'&&e.visibility!=='unlisted';
const soldFor=(eid,sid)=>{const o={};let people=0;for(const r of sales){if(r.eventId!==eid||(sid&&r.sessionId!==sid))continue;for(const [k,v] of Object.entries(r.tickets||{}))o[k]=(o[k]||0)+v;for(const [k,v] of Object.entries(r.addons||{}))o['a:'+k]=(o['a:'+k]||0)+v;people+=r.people||0}o._people=people;return o};
const codeUses=(eid,code)=>sales.filter(r=>r.eventId===eid&&r.code&&r.code.toUpperCase()===code.toUpperCase()).length;
const unitPrice=t=>{if(t.kind==='free')return 0;const eb=pd(t.earlyUntil);if(t.earlyPrice>0&&eb&&now()<=eb)return +t.earlyPrice;return +t.price||0};
const inWindow=(a,b)=>{const s=pd(a),e=pd(b),n=now();return (!s||n>=s)&&(!e||n<=e)};
function avail(e,t,sid){const s=soldFor(e.id,sid);const byType=Math.max(0,(+t.qty||0)-(s[t.id]||0));const seats=Math.max(1,+t.seats||1);const byCap=e.capacity?Math.floor(Math.max(0,e.capacity-s._people)/seats):Infinity;return Math.min(byType,byCap)}
const allIn=(e,u)=>{if(!(u>0)||!e.fee||e.fee.mode!=='pass')return u;return Math.round((u*(1+(+e.fee.pct||0)/100)+(+e.fee.fixed||0))*100)/100};
function priceFrom(e){if(modeOf(e)==='interest')return 'Register interest';if(modeOf(e)==='campaign')return 'Sponsor / donate';const ts=(e.tickets||[]).filter(t=>!t.hidden);if(!ts.length)return '';const ps=ts.map(t=>allIn(e,t.kind==='donation'?+t.minPrice||0:unitPrice(t)));const nz=ps.filter(p=>p>0);const pwyw=ts.some(t=>t.kind==='donation');if(!nz.length)return pwyw?'Pay what you can':'Free';const m=Math.min(...nz);if(ps.some(p=>p===0))return 'Free or from '+money(m);return (pwyw?'Pay what you can, from ':'From ')+money(m)}
function eventState(e){if(e.status==='cancelled')return {tag:'Cancelled',cls:'red'};if(isPast(e))return {tag:'Event ended',cls:'grey'};if(modeOf(e)==='interest')return null;if(modeOf(e)==='campaign'){const d=firstStart(e);return d&&d<=now()?{tag:'Live now',cls:''}:null}const sid=(upcomingSessions(e)[0]||{}).id;const ts=(e.tickets||[]).filter(t=>!t.hidden);if(ts.length&&ts.every(t=>avail(e,t,sid)<=0))return {tag:'Sold out',cls:'red'};if(!inWindow(e.salesStart,e.salesEnd))return {tag:pd(e.salesStart)>now()?'Sales open soon':'Sales closed',cls:'grey'};const left=ts.reduce((a,t)=>a+avail(e,t,sid),0);if(left>0&&left<=20)return {tag:'Few left',cls:''};return null}
const venueLine=e=>{const v=e.venue||{};if(v.type==='online')return 'Online event';if(v.type==='abroad')return v.name||'';return [v.name,v.address,v.postcode].filter(Boolean).join(', ')+(v.type==='hybrid'?' · and online':'')};

/* ---------- data layer ---------- */
/* ---------- WordPress data adapter (active only when the plugin sets window.MSE_WP) ---------- */
const WP=window.MSE_WP||null;
async function wpFetch(path,opt={}){const isForm=opt.body instanceof FormData;const r=await fetch(WP.root+path,{credentials:'same-origin',...opt,headers:{...(isForm?{}:{'Content-Type':'application/json'}),'X-WP-Nonce':WP.nonce,...(opt.headers||{})}});let j=null;try{j=await r.json()}catch(e){}if(!r.ok)throw new Error((j&&j.message)||'Something went wrong. Please try again.');return j}
async function wpLoad(){const [ev,av]=await Promise.all([wpFetch('events'),wpFetch('availability')]);events=ev;sales=av;if(isEditor){const [o,w]=await Promise.all([wpFetch('admin/orders'),wpFetch('admin/waitlist')]);allOrders=o;waitlist=w}}
async function wpBoot(){
  live=true;isEditor=!!WP.canManage;{const n=$('#nav-admin');if(n)n.hidden=!isEditor}
  assets={upload:async f=>{const fd=new FormData();fd.append('file',f);const j=await wpFetch('admin/upload',{method:'POST',body:fd});return {id:j.url}}};
  try{await wpLoad();setBanner(WP.mode==='test'&&isEditor?'Stripe test mode: no real payments are taken.':'')}catch(e){events=[];setBanner('Events could not be loaded. Please refresh the page.')}
  render();
  setInterval(async()=>{if(document.hidden)return;try{await wpLoad();renderSoft()}catch(e){}},60000);
}
async function renderPaid(h){
  const m=h.match(/^(?:paid|tickets)-([A-Z0-9]+-[A-Z0-9]+)-([a-f0-9]+)$/i);if(!m||!WP)return renderList();
  app.innerHTML='<section class="band"><div class="wrap"><p class="empty" role="status">Confirming your payment…</p></div></section>';
  for(let i=0;i<15;i++){try{const o=await wpFetch('orders/'+m[1]+'?token='+m[2]);if(o&&(o.status==='paid'||o.status==='confirmed')){if(h.startsWith('paid-')&&window.gtag)try{gtag('event','purchase',{transaction_id:o.ref,value:o.total,currency:'GBP'})}catch(x){}const e=events.find(x=>x.id===o.eventId);if(!e)break;sel=null;renderEvent(e);sel.order=o;sel.step=4;renderPanel(e);return}}catch(x){break}await new Promise(r=>setTimeout(r,2000))}
  app.innerHTML='<section class="band"><div class="wrap"><h2>Thank you</h2><p>Your payment is being confirmed. Your tickets will arrive by email within a few minutes. If they do not, contact info@missionsalaam.uk quoting '+esc(m[1])+'.</p><a class="btn dark" href="#events">Back to events</a></div></section>';
}

function setBanner(t){$('#mse-banner').innerHTML=t?'<div class="banner">'+esc(t)+'</div>':''}
async function boot(){
  if(WP)return wpBoot();
  const fallback=setTimeout(()=>{if(!live)startPreview(DEMO_MSG)},7000);
  try{
    db=await claude.use('db');
    [user,assets,downloads]=await Promise.all([claude.use('user'),claude.use('assets'),claude.use('downloads')]);
  }catch(e){db=null}
  if(!db){clearTimeout(fallback);if(!live)startPreview(DEMO_MSG);return}
  try{myId=user?await user.id():null;isEditor=user?!!(await user.canEdit()):false;canWrite=user?await user.can('data.write'):null}catch(e){}
  {const n=$('#nav-admin');if(n)n.hidden=!isEditor}
  let gotEvents=false;
  db.collection('events').onSnapshot(s=>{clearTimeout(fallback);gotEvents=true;live=true;preview=false;setBanner('');events=s.docs.map(d=>({...structuredClone(d.data()),id:d.id}));render()},err=>{clearTimeout(fallback);if(!live)startPreview('Events could not be loaded right now. Showing the latest saved list.')});
  db.collection('sales').onSnapshot(s=>{sales=s.docs.map(d=>d.data());if(gotEvents)renderSoft()},()=>{});
  if(myId)db.doc('orders/'+myId).onSnapshot(s=>{myOrders=s.exists?(s.data().list||[]):[]},()=>{});
  if(isEditor){
    db.collection('orders').onSnapshot(s=>{allOrders=s.docs.flatMap(d=>(d.data().list||[]).map(o=>({...o,_owner:d.id})));if(location.hash.startsWith('#admin'))render()},()=>{});
    db.collection('waitlist').onSnapshot(s=>{waitlist=s.docs.flatMap(d=>(d.data().list||[]).map(w=>({...w,_owner:d.id})));if(location.hash.startsWith('#admin'))render()},()=>{});
  }
}
async function startPreview(msg){
  if(live||preview)return;preview=true;isEditor=true;{const n=$('#nav-admin');if(n)n.hidden=false}
  try{const r=await fetch(window.MSE_DATA_URL||'seed.json');events=await r.json()}catch(e){events=[]}
  sales=[];setBanner(msg);render();
}
async function saveEvent(ev){
  if(WP){const r=await wpFetch('admin/events/'+encodeURIComponent(ev.id),{method:'POST',body:JSON.stringify(ev)});const i=events.findIndex(x=>x.id===ev.id);if(i>=0)events[i]=r;else events.push(r);return}
  if(preview||!db){const i=events.findIndex(x=>x.id===ev.id);if(i>=0)events[i]=ev;else events.push(ev);return}
  const body=structuredClone(ev);delete body.id;await db.doc('events/'+ev.id).set(body);
}
async function deleteEvent(id){if(WP){await wpFetch('admin/events/'+encodeURIComponent(id),{method:'DELETE'});events=events.filter(e=>e.id!==id);return}if(preview||!db){events=events.filter(e=>e.id!==id);return}await db.doc('events/'+id).delete()}
async function placeOrder(order,res){
  if(WP){const r=await wpFetch('checkout',{method:'POST',body:JSON.stringify({termsAccepted:!!sel.terms,order,res,claim:new URLSearchParams(location.search).get('mse_claim')||'',access:sel&&sel.accessOk?sel.access:'',pwyw:sel?sel.pwyw:{},pageUrl:location.href.split('#')[0]})});if(r.checkout_url){location.assign(r.checkout_url);await new Promise(()=>{})}Object.assign(order,r.order||{});sales.push(res);return}
  if(preview||!db){sales.push(res);myOrders.push(order);allOrders.push(order);return}
  if(!myId)throw new Error('Please sign in to book.');
  if(canWrite===false)throw new Error('Bookings cannot be saved from this view. Please sign in with booking access.');
  await db.doc('sales/'+order.id).set(res);
  const ref=db.doc('orders/'+myId);const cur=await ref.get();const list=cur.exists?[...(cur.data().list||[])]:[];list.push(order);await ref.set({list});
}
async function joinWaitlist(entry){
  if(WP){await wpFetch('waitlist',{method:'POST',body:JSON.stringify(entry)});return}
  if(preview||!db){waitlist.push(entry);return}
  if(!myId)throw new Error('Please sign in to join the waitlist.');
  const ref=db.doc('waitlist/'+myId);const cur=await ref.get();const list=cur.exists?[...(cur.data().list||[])]:[];list.push(entry);await ref.set({list});
}
async function updateOrder(o){
  if(WP){await wpFetch('admin/orders/'+encodeURIComponent(o.id),{method:'POST',body:JSON.stringify(o)});const i=allOrders.findIndex(x=>x.id===o.id);if(i>=0)allOrders[i]=o;return}
  if(preview||!db){const i=allOrders.findIndex(x=>x.id===o.id);if(i>=0)allOrders[i]=o;return}
  const ref=db.doc('orders/'+o._owner);const cur=await ref.get();if(!cur.exists)return;const list=(cur.data().list||[]).map(x=>x.id===o.id?(({_owner,...r})=>r)(o):x);await ref.set({list});
}
async function saveFile(filename,data,mime){
  if(downloads){try{await downloads.save({filename,data:new Blob([data],{type:mime})});return true}catch(e){}}
  try{const u=URL.createObjectURL(new Blob([data],{type:mime}));const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);return true}catch(e){}
  try{await navigator.clipboard.writeText(data);alertMsg('Copied to clipboard');}catch(e){alertMsg('Download is not available here')}
  return false;
}
let toastT;function alertMsg(t){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');el.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#2a0a3a;color:#fff;padding:12px 18px;border-radius:6px;font:600 14px Mozilla Text,system-ui,sans-serif;z-index:50';document.body.append(el)}el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,2600)}

/* ---------- routing ---------- */
window.addEventListener('hashchange',()=>{sel=null;render();window.scrollTo(0,0)});
let cdTimer=null;
function render(){
  clearInterval(cdTimer);
  const h=location.hash.slice(1)||'events';
  if(h.startsWith('paid-')||h.startsWith('tickets-'))return renderPaid(h);
  if(h.startsWith('event-')){const e=events.find(x=>x.id===h.slice(6));return e?renderEvent(e):renderList()}
  if(h.startsWith('admin'))return renderAdmin(h);
  renderList();
}
function renderSoft(){const h=location.hash.slice(1);if(h.startsWith('event-')&&sel&&sel.step>1)return;render()}

/* ---------- listing ---------- */
let F={q:'',cat:'',mon:'',price:''};
function cover(e,cls){return e.coverId?`<img class="${cls}" src="${img(e.coverId)}" alt="">`:''}
function renderList(){
  const pub=events.filter(visible);
  const deps=pub.filter(e=>modeOf(e)==='interest'&&!isPast(e));
  const up=pub.filter(e=>!isPast(e)&&modeOf(e)!=='interest').sort((a,b)=>(firstStart(a)||0)-(firstStart(b)||0));
  const past=pub.filter(isPast).sort((a,b)=>firstStart(b)-firstStart(a));
  const next=up.find(e=>e.status!=='cancelled'&&modeOf(e)==='tickets'&&firstStart(e));
  const cats=[...new Set(pub.map(e=>e.category).filter(Boolean))].sort();
  const months=[...new Set(up.filter(firstStart).map(e=>{const d=firstStart(e);return d?d.getFullYear()+'-'+two(d.getMonth()+1):''}).filter(Boolean))];
  const hero=next?posterHead(next,{list:true}):`<section class="mx mx-flat"><div class="wrap mx-in"><div class="mx-txt"><h1 class="mx-title">Events</h1><p class="mx-cause">New Mission Salaam events will be announced here. Follow us on Instagram or WhatsApp to hear first.</p></div></div></section>`;
  const fil=list=>list.filter(e=>{const d=firstStart(e);if(F.q&&!(e.title+' '+e.summary+' '+venueLine(e)).toLowerCase().includes(F.q.toLowerCase()))return false;if(F.cat&&e.category!==F.cat)return false;if(F.mon&&!(d&&d.getFullYear()+'-'+two(d.getMonth()+1)===F.mon))return false;const pf=priceFrom(e);if(F.price==='free'&&!pf.startsWith('Free'))return false;if(F.price==='paid'&&pf==='Free')return false;return true});
  const row=(e,isPastRow)=>{const d=firstStart(e),st=eventState(e),n=(e.sessions||[]).length,camp=modeOf(e)==='campaign';const l=lastEnd(e);
    const meta=[d?(camp&&l&&l.toDateString()!==d.toDateString()?'Until '+DOWL[l.getDay()]+' '+l.getDate()+' '+MON[l.getMonth()]:DOWL[d.getDay()]+', '+fmtT(d)):'',n>1&&!camp?n+' dates':'',venueLine(e)].filter(Boolean).join('. ');
    const pf=priceFrom(e);const pm=pf.match(/^(From |Pay what you can, from )?(£[\d.]+)$/);
    return `<a class="er" href="#event-${esc(e.id)}">
    <div class="er-d">${d?`<b>${d.getDate()}</b><span class="er-m">${MON[d.getMonth()]} ${d.getFullYear()}</span>`:'<b class="tbc">TBC</b>'}</div>
    <div class="er-b"><div class="er-tags">${st?`<span class="tag ${st.cls}">${esc(st.tag)}</span>`:''}</div>
      <div class="er-t">${esc(e.title)}</div>
      <div class="er-s">${esc(meta)}</div></div>
    ${isPastRow?'':`<div class="er-p">${pm?`${esc(pm[2])}<small>${/Pay what/.test(pf)?'or pay what you can':'per ticket'}</small>`:esc(pf)}</div>`}
    <span class="er-go">${isPastRow?'See photos':camp?'Support':pf==='Register interest'?'Register':'Book'}</span></a>`};
  const drow=e=>{const v=e.venue||{};const place=(v.name||'Abroad').replace(/^.*?\b(Jordan|Pakistan|Uganda)\b.*$/i,'$1');return `<a class="dp" href="#event-${esc(e.id)}"><h3><span>${esc(place)}</span></h3><p>${esc(e.summary)}</p><span class="dp-go">Register your interest</span></a>`};
  const upF=fil(up.filter(e=>e!==next||F.q||F.cat||F.mon||F.price));
  const pastF=fil(past);
  const showFil=up.length>3;
  let n=0;const num=()=>String(++n).padStart(2,'0');
  app.innerHTML=hero+`<section class="band sec"><div class="wrap">
    <header class="sh"><span class="sh-n">${num()}</span><h2>${next?'Also coming up':'Coming up'}</h2></header>
    ${showFil?`<div class="filters" role="search">
      <div class="q"><label for="f-q">Search</label><input id="f-q" type="search" placeholder="Event name or place" value="${esc(F.q)}"></div>
      <div><label for="f-cat">Category</label><select id="f-cat"><option value="">All</option>${cats.map(c=>`<option ${F.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
      <div><label for="f-mon">Month</label><select id="f-mon"><option value="">Any</option>${months.map(m=>{const [y,mm]=m.split('-');return `<option value="${m}" ${F.mon===m?'selected':''}>${MON[+mm-1]} ${y}</option>`}).join('')}</select></div>
      <div><label for="f-price">Price</label><select id="f-price"><option value="">Any</option><option value="free" ${F.price==='free'?'selected':''}>Free</option><option value="paid" ${F.price==='paid'?'selected':''}>Paid</option></select></div>
    </div>`:''}
    <div class="erl" id="up">${upF.length?upF.map(e=>row(e,false)).join(''):`<p class="empty">${up.length&&(F.q||F.cat||F.mon||F.price)?'No events match your filters. Clear a filter to see more.':'More events will be added soon.'}</p>`}</div>
  </div></section>
  ${deps.length?`<section class="band sec dps"><div class="wrap">
    <header class="sh"><span class="sh-n">${num()}</span><h2>Travel with the team</h2><p class="sh-l">Volunteer on a Mission Salaam deployment and hand-deliver aid yourself. Register your interest and we will send the information pack on dates, costs and what is involved.</p></header>
    <div class="dpl">${deps.map(drow).join('')}</div></div></section>`:''}
  <section class="band sec"><div class="wrap">
    <header class="sh"><span class="sh-n">${num()}</span><h2>Previous events</h2></header>
    ${pastF.length?`<div class="erl past">${pastF.map(e=>row(e,true)).join('')}</div>`:`<div class="pe"><p>Photos and write-ups from past events will be kept here.</p></div>`}
    <p class="orglink"><a id="nav-admin" href="#admin" hidden>Organiser dashboard</a></p>
  </div></section>`;
  if(isEditor){const n=$('#nav-admin');if(n)n.hidden=false}
  if(showFil)for(const [id,k] of [['f-q','q'],['f-cat','cat'],['f-mon','mon'],['f-price','price']]){const el=$('#'+id);el.addEventListener(id==='f-q'?'input':'change',()=>{F[k]=el.value;const pos=el.selectionStart;renderList();const n=$('#'+id);n.focus();if(id==='f-q')try{n.setSelectionRange(pos,pos)}catch(e){}})}
  if(next)startCountdown(next);
}
/* The poster head used on the listing (next event) and on every event page. */
function posterHead(e,o={}){
  const d=firstStart(e),st=eventState(e),v=e.venue||{},camp=modeOf(e)==='campaign',intr=modeOf(e)==='interest';
  const sessions=(e.sessions||[]);
  const l=lastEnd(e);
  const when=!d?'Dates to be confirmed':camp&&l&&l.toDateString()!==d.toDateString()?`${d.getDate()} ${MON[d.getMonth()]} to ${l.getDate()} ${MON[l.getMonth()]} ${l.getFullYear()}`:`${DOWL[d.getDay()]} ${d.getDate()} ${MONL[d.getMonth()]} ${d.getFullYear()}`;
  const whenSmall=d&&!camp?fmtT(d)+(sessions.length>1?`, plus ${sessions.length-1} more date${sessions.length>2?'s':''}`:''):'';
  const where=v.type==='online'?'Online':v.name||venueLine(e);
  const whereSmall=v.type==='abroad'||v.type==='online'?'':[v.address,v.postcode].filter(Boolean).join(', ');
  const art=e.coverId?(o.list?`<a class="mx-art" href="#event-${esc(e.id)}" aria-label="${esc(e.title)}: event details"><img src="${img(e.coverId)}" alt="${esc(e.title)} event poster" width="1600" height="800"></a>`:`<figure class="mx-art"><img src="${img(e.coverId)}" alt="${esc(e.title)} event poster" width="1600" height="800"></figure>`):'';
  const cta=o.list?`<a class="btn" href="#event-${esc(e.id)}">${intr?'Register interest':camp?'Support the walk':'Book tickets'}</a>`:(!isPast(e)&&e.status!=='cancelled'?`<button class="btn" type="button" data-topanel>${intr?'Register interest':camp?'Support':'Book tickets'}</button>`:'');
  return `<section class="mx${art?'':' mx-flat'}${o.list?'':' mx-page'}"><div class="wrap mx-in">
    ${o.list?'':'<a class="back" href="#events">Back to all events</a>'}
    ${art}
    <div class="mx-txt">
      <div class="mx-top">${d&&!camp?`<div class="mx-date"><div><b>${d.getDate()}</b><span>${MON[d.getMonth()]}</span></div><small>${DOWL[d.getDay()]}<br>${fmtT(d)}</small></div>`:''}<h1 class="mx-title">${esc(e.title)}</h1></div>
      ${st?`<p style="margin:18px 0 0"><span class="tag ${st.cls}">${esc(st.tag)}</span></p>`:''}
      ${(e.speakers||[]).length?`<p class="mx-feat">Featuring <b>${esc(e.speakers.map(s=>s.name).join(' and '))}</b></p>`:''}
      <dl class="mx-facts">
        <div><dt>When</dt><dd>${esc(when)}${whenSmall?`<small>${esc(whenSmall)}</small>`:''}</dd></div>
        ${where?`<div><dt>Where</dt><dd>${esc(where)}${whereSmall?`<small>${esc(whereSmall)}</small>`:''}</dd></div>`:''}
        <div><dt>${intr?'Places':camp?'Support':'Tickets'}</dt><dd>${esc(priceFrom(e))}${!intr&&!camp&&(e.tickets||[]).some(t=>t.kind!=='free')?'<small>No booking fees added later</small>':''}</dd></div>
      </dl>
      ${cta?`<div class="mx-act">${cta}${o.list&&d?'<p class="mx-cd" id="cd" aria-live="off"></p>':''}</div>`:''}
      ${o.list&&e.summary?`<p class="mx-cause">${esc(e.summary)}</p>`:''}
    </div></div></section>`;
}
function startCountdown(e){const d=firstStart(e);const tick=()=>{const el=$('#cd');if(!el)return clearInterval(cdTimer);const s=Math.max(0,(d-now())/1000);const D=Math.floor(s/86400),H=Math.floor(s%86400/3600);el.innerHTML=D>1?`<b>${D}</b> days to go`:D===1?`<b>1</b> day to go`:H>0?`<b>${H}</b> hours to go`:'Starting soon'};tick();cdTimer=setInterval(tick,60000)}

/* ---------- event page ---------- */
function icsFor(e,s){const f=d=>{const x=pd(d);return x.getFullYear()+two(x.getMonth()+1)+two(x.getDate())+'T'+two(x.getHours())+two(x.getMinutes())+'00'};const clean=t=>String(t||'').replace(/[\\,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mission Salaam//Events//EN','BEGIN:VEVENT','UID:'+e.id+'-'+s.id+'@missionsalaam.org.uk','DTSTART;TZID=Europe/London:'+f(s.start),'DTEND;TZID=Europe/London:'+f(s.end||s.start),'SUMMARY:'+clean(e.title+(s.label?' – '+s.label:'')),'LOCATION:'+clean(venueLine(e)),'DESCRIPTION:'+clean(e.summary),'END:VEVENT','END:VCALENDAR'].join('\r\n')}
function renderEvent(e){
  const d=firstStart(e),st=eventState(e),past=isPast(e);
  const v=e.venue||{};const map=safeUrl(v.mapUrl)||(v.type!=='online'&&v.type!=='abroad'&&(v.address||v.postcode)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([v.name,v.address,v.postcode].filter(Boolean).join(', ')):'');
  const pageUrl=pageBase()+'#event-'+e.id;
  const sessions=(e.sessions||[]).slice().sort((a,b)=>pd(a.start)-pd(b.start));
  const camp=modeOf(e)==='campaign',intr=modeOf(e)==='interest';
  app.innerHTML=posterHead(e)+`
  <section class="band"><div class="wrap evgrid">
    <article>
      <div class="prose">${String(e.description||e.summary||'').split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join('')}</div>
      ${past&&e.recap?`<div class="blk"><h3>How it went</h3><p>${esc(e.recap)}</p></div>`:''}
      ${(e.gallery||[]).length?`<div class="blk"><h3>${past?'Photos':'Poster and photos'}</h3><div class="gallery${e.gallery.length<3?' posters':''}">${e.gallery.map(g=>`<img src="${img(g)}" alt="${past?'Photo from':'Poster for'} ${esc(e.title)}" loading="lazy">`).join('')}</div></div>`:''}
      <div class="blk"><h3>When and where</h3><dl class="kv">
        ${camp?`<dt>Dates</dt><dd>${esc(whenLine(e))}</dd>`:sessions.length?sessions.map(s=>`<dt>${esc(s.label||'Date')}</dt><dd>${esc(fmtD(pd(s.start)))}, ${fmtT(pd(s.start))}${s.end?' – '+fmtT(pd(s.end)):''}</dd>`).join(''):`<dt>Dates</dt><dd>To be confirmed. Register your interest for the information pack.</dd>`}
        ${v.type==='abroad'?`<dt>Where</dt><dd>${esc(v.name)}${v.address?', '+esc(v.address):''}</dd>`:v.type!=='online'?`<dt>Venue</dt><dd>${esc([v.name,v.address,v.postcode].filter(Boolean).join(', '))}${map?`<br><a href="${esc(map)}" target="_blank" rel="noopener">Open in Google Maps</a>`:''}</dd>`:''}
        ${v.type==='online'||v.type==='hybrid'?`<dt>Online</dt><dd>The joining link is sent with your booking confirmation.</dd>`:''}
        ${e.organiser?`<dt>Organiser</dt><dd>${esc(e.organiser)}</dd>`:''}
        ${e.ageInfo?`<dt>Age</dt><dd>${esc(e.ageInfo)}</dd>`:''}
        ${e.accessibility?`<dt>Access</dt><dd>${esc(e.accessibility)}</dd>`:''}
      </dl></div>
      ${(e.agenda||[]).length?`<div class="blk"><h3>Programme</h3><ul class="agenda">${e.agenda.map(a=>`<li><b>${esc(a.time)}</b><span>${esc(a.item)}</span></li>`).join('')}</ul></div>`:''}
      ${(e.speakers||[]).length?`<div class="blk"><h3>Speakers</h3><dl class="kv">${e.speakers.map(s=>`<dt>${esc(s.name)}</dt><dd>${esc(s.role)}</dd>`).join('')}</dl></div>`:''}
      ${e.refundPolicy?`<div class="blk"><h3>Refunds</h3><p>${esc(e.refundPolicy)}</p></div>`:''}
      <div class="blk"><h3>Share and save</h3><div class="share">
        <a class="lnk" href="https://wa.me/?text=${encodeURIComponent(e.title+' '+pageUrl)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="lnk" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}" target="_blank" rel="noopener">Facebook</a>
        <a class="lnk" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(e.title)}&url=${encodeURIComponent(pageUrl)}" target="_blank" rel="noopener">X</a>
        <button class="lnk" id="copylink">Copy link</button>
        ${sessions.length&&!camp?`<button class="lnk" id="addcal">Add to calendar</button>
        <a class="lnk" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&location=${encodeURIComponent(venueLine(e))}&dates=${encodeURIComponent(gcal(sessions[0]))}">Google Calendar</a>`:''}
      </div></div>
    </article>
    <aside><div class="panel" id="panel"></div></aside>
  </div></section>`;
  {const tp=app.querySelector('[data-topanel]');if(tp)tp.onclick=()=>{const p=$('#panel');p.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});setTimeout(()=>{const f=p.querySelector('.qty button[data-d="1"],input,button.btn');if(f)f.focus({preventScroll:true})},450)}}
  $('#copylink').onclick=async()=>{try{await navigator.clipboard.writeText(pageUrl);alertMsg('Link copied')}catch(x){alertMsg(pageUrl)}};
  const ac=$('#addcal');if(ac)ac.onclick=()=>saveFile(e.id+'.ics',icsFor(e,sessions[0]),'text/calendar');
  if(!sel||sel.eventId!==e.id||sel.step===4)sel={eventId:e.id,step:1,sessionId:(upcomingSessions(e)[0]||sessions[0]||{}).id,qty:{},pwyw:{},addons:{},code:'',codeMsg:'',access:'',unlocked:[],donation:0,donAppeal:'',donFreq:'one-off',giftAid:false,coverFees:false,buyer:{name:'',email:'',phone:''},answers:{},att:{},terms:false,holdUntil:0};
  renderPanel(e);
}
function gcal(s){if(!s)return '';const f=x=>{const d=pd(x);return d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'T'+two(d.getHours())+two(d.getMinutes())+'00'};return f(s.start)+'/'+f(s.end||s.start)}

function calc(e){
  const lines=[];let sub=0,people=0,paidCount=0,elig=0;
  for(const t of e.tickets||[]){const q=sel.qty[t.id]||0;if(!q)continue;const u=t.kind==='donation'?Math.max(+t.minPrice||0,+(sel.pwyw[t.id]??t.price)||0):unitPrice(t);lines.push({t,q,u,tot:u*q});sub+=u*q;people+=q*Math.max(1,+t.seats||1);if(u>0)paidCount+=q}
  const al=[];for(const a of e.addons||[]){const q=sel.addons[a.id]||0;if(q){al.push({a,q,tot:q*a.price});sub+=q*a.price}}
  let disc=0;const dc=sel.dcObj||(e.discounts||[]).find(x=>x.code.toUpperCase()===sel.code.toUpperCase());
  if(dc&&sel.codeOk){const ids=String(dc.tickets||'').split(',').map(s=>s.trim()).filter(Boolean);for(const l of lines){if(ids.length&&!ids.includes(l.t.id))continue;elig+=l.tot}disc=dc.type==='percent'?elig*dc.value/100:Math.min(elig,+dc.value);}
  const gift=+sel.donation||0,cover=+sel.cover||0,don=gift+cover;
  let fee=e.fee&&e.fee.mode==='pass'&&paidCount?((sub-disc)*(+e.fee.pct||0)/100+(+e.fee.fixed||0)*paidCount):0;
  if(e.fee&&e.fee.mode==='optional'&&sel.coverFees&&(sub-disc+don)>0)fee=Math.round(((sub-disc+don)*(+e.fee.pct||0)/100+(+e.fee.fixed||0))*100)/100;
  const total=Math.max(0,sub-disc)+fee+don;
  return {lines,al,sub,disc,fee,don,gift,cover,total,people,count:lines.reduce((a,l)=>a+l.q,0)};
}
function stepper(id,val,min,max,kind){return `<div class="qty"><button type="button" data-k="${kind}" data-id="${esc(id)}" data-d="-1" aria-label="Fewer" ${val<=0?'disabled':''}>−</button><output aria-live="polite">${val}</output><button type="button" data-k="${kind}" data-id="${esc(id)}" data-d="1" aria-label="More" ${val>=max?'disabled':''}>+</button></div>`}
function renderPanel(e){
  const P=$('#panel');if(!P)return;
  const st=eventState(e);
  if(e.status==='cancelled'){P.innerHTML=`<div class="ph"><h3>Cancelled</h3></div><div class="pb"><p>This event has been cancelled. Anyone who booked will be contacted about a refund.</p></div>`;return}
  if(modeOf(e)==='campaign'&&!isPast(e)){const u=safeUrl(e.campaignUrl)||'https://missionsalaam.org.uk/';P.innerHTML=`<div class="ph"><h3>Support the walk</h3></div><div class="pb"><p>${esc(e.campaignNote||'Every step is for widows and orphans. Sponsor the walk or give a donation on our appeal page.')}</p><a class="btn" style="width:100%" href="${esc(u)}" target="_blank" rel="noopener">Donate / Sponsor →</a><p class="note">Donations are taken on the Mission Salaam appeal page.</p></div>`;return}
  if(modeOf(e)==='interest'){P.innerHTML=`<div class="ph"><h3>Register interest</h3></div><div class="pb" id="intr">${sel.interestDone?`<h3 style="font-size:24px;margin-bottom:8px">Thank you</h3><p>We have your details and will send the information pack on costs, dates and requirements for ${esc((e.venue||{}).name||'this deployment')}.</p><p class="small muted">Questions? Email info@missionsalaam.uk</p>`:`<p class="small" style="margin-top:0">Tell us a little about you and we will send the information pack on costs, dates and requirements.</p>
    <div class="field"><label for="i-n">Full name *</label><input id="i-n" autocomplete="name"></div>
    <div class="field"><label for="i-e">Email *</label><input id="i-e" type="email" autocomplete="email"></div>
    <div class="field"><label for="i-p">Mobile</label><input id="i-p" type="tel" autocomplete="tel"></div>
    <div class="field"><label for="i-w">When could you travel?</label><select id="i-w"><option value="">Not sure yet</option><option>In the next 3 months</option><option>In 3 to 6 months</option><option>Later in the year</option></select></div>
    <div class="field"><label for="i-m">Anything we should know? (skills, questions)</label><textarea id="i-m"></textarea></div>
    <div class="msg bad" id="i-err"></div><button class="btn" id="i-go" style="width:100%">Register my interest</button>
    <p class="note">Or email info@missionsalaam.uk for the information pack.</p>`}</div>`;
    const go=$('#i-go');if(go)go.onclick=async()=>{const n=$('#i-n').value.trim(),em=$('#i-e').value.trim();if(!n||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){$('#i-err').textContent='Please enter your name and a valid email.';return}go.disabled=true;go.textContent='Sending…';
      try{await joinWaitlist({id:'i'+Date.now().toString(36),type:'interest',eventId:e.id,ticketId:'interest',ticket:'Interest · '+((e.venue||{}).name||e.title),name:n,email:em,phone:$('#i-p').value.trim(),when:$('#i-w').value,message:$('#i-m').value.trim(),qty:1,at:new Date().toISOString()});sel.interestDone=true;renderPanel(e)}
      catch(x){$('#i-err').textContent=x.message||'Could not send. Please email info@missionsalaam.uk';go.disabled=false;go.textContent='Try again'}};
    return}
  if(isPast(e)){P.innerHTML=`<div class="ph"><h3>Event ended</h3></div><div class="pb"><p>Thank you to everyone who joined us. See our upcoming events for the next one.</p><a class="btn dark" href="#events">Upcoming events</a></div>`;return}
  const steps=['Tickets','Details','Pay'];
  const stepsH=`<ol class="steps" aria-label="Booking steps">${steps.map((s,i)=>`<li class="${i+1===sel.step?'now':i<sel.step?'on':''}"${i+1===sel.step?' aria-current="step"':''}>${s}</li>`).join('')}</ol>`;
  const holdLeft=sel.holdUntil?Math.max(0,sel.holdUntil-Date.now()):0;
  const timer=sel.step>1&&sel.step<4?`<span class="timer${holdLeft<120000?' warn':''}" id="timer" role="timer" aria-label="Time left to complete your booking">Reserved ${Math.floor(holdLeft/60000)}:${two(Math.floor(holdLeft%60000/1000))}</span>`:'';
  const c=calc(e);
  const pass=!!(e.fee&&e.fee.mode==='pass');const fx=pass?1+(+e.fee.pct||0)/100:1;
  const summary=`<div class="sum">${c.lines.map(l=>`<div><span>${l.q} × ${esc(l.t.name)}</span><span>${money2(pass&&l.u>0?allIn(e,l.u)*l.q:l.tot)}</span></div>`).join('')}${c.al.map(l=>`<div><span>${l.q} × ${esc(l.a.name)}</span><span>${money2(l.tot)}</span></div>`).join('')}
    ${c.disc?`<div><span>Discount (${esc(sel.code.toUpperCase())})</span><span>−${money2(c.disc*fx)}</span></div>`:''}${c.cover?`<div><span>Towards event costs</span><span>${money2(c.cover)}</span></div>`:''}${c.gift?`<div><span>Donation to ${esc(sel.donAppeal)}${sel.donFreq==='monthly'?', monthly':''}</span><span>${money2(c.gift)}</span></div>`:''}${c.fee&&!pass?`<div><span>Card fees covered</span><span>${money2(c.fee)}</span></div>`:''}
    <div class="tot"><span>Total</span><span>${money2(c.total)}</span></div>${c.don&&sel.giftAid&&e.giftAid?`<div class="gainfo"><span>Gift Aid on ${money2(c.don)} donation</span><span>+${money2(c.don*.25)}</span></div>`:''}${pass&&c.fee?`<p class="note" style="margin:4px 0 0">Ticket prices include a ${money2(c.fee)} booking fee.</p>`:''}</div>`;
  let body='';
  if(sel.step===1){
    const ups=upcomingSessions(e);
    const sess=ups.length>1?`<div class="sess" role="group" aria-label="Choose a date">${ups.map(s=>`<button type="button" class="${s.id===sel.sessionId?'on':''}" data-sess="${esc(s.id)}"><b>${esc(s.label||fmtD(pd(s.start)))}</b><span class="small">${esc(fmtD(pd(s.start)))}, ${fmtT(pd(s.start))}</span></button>`).join('')}</div>`:'';
    const open=inWindow(e.salesStart,e.salesEnd);
    const tks=(e.tickets||[]).filter(t=>!t.hidden||sel.unlocked.includes(t.id));
    const tkH=tks.map(t=>{const a=avail(e,t,sel.sessionId);const q=sel.qty[t.id]||0;const tOpen=open&&inWindow(t.salesStart,t.salesEnd);const max=Math.min(+t.max||10,a);const u=unitPrice(t);
      let right='';if(!tOpen)right=`<span class="small muted">${pd(t.salesStart||e.salesStart)>now()?'On sale '+esc(fmtD(pd(t.salesStart||e.salesStart))):'Sales closed'}</span>`;else if(a<=0)right=e.waitlist?`<button class="lnk" data-wait="${esc(t.id)}">Join waitlist</button>`:'<span class="left">Sold out</span>';else right=stepper(t.id,q,0,max,'t');
      const price=t.kind==='free'?'Free':t.kind==='donation'?'Pay what you can':money(allIn(e,u))+(u<(+t.price)?`<s>${money(allIn(e,+t.price))}</s>`:'');
      return `<div class="tk"><div><div class="n">${esc(t.name)}</div><div class="p">${price}${t.kind==='table'||t.kind==='bundle'?` <span class="small muted">· admits ${+t.seats||1}</span>`:''}${u<(+t.price)&&t.earlyUntil?` <span class="tag">Early bird until ${esc(fmtD(pd(t.earlyUntil)))}</span>`:''}</div></div>${right}
        ${t.desc?`<div class="d">${esc(t.desc)}</div>`:''}${tOpen&&a>0&&a<=10?`<div class="d left">Only ${a} left</div>`:''}
        ${t.kind==='donation'&&q?`<div class="d"><label for="pw-${esc(t.id)}">Your amount per ticket (min ${money(+t.minPrice||0)})</label><input id="pw-${esc(t.id)}" data-pw="${esc(t.id)}" type="number" inputmode="decimal" min="${+t.minPrice||0}" step="1" value="${esc(sel.pwyw[t.id]??t.price)}"></div>`:''}
        ${q&&+t.min>1&&q<+t.min?`<div class="d left">Minimum ${+t.min} per order</div>`:''}</div>`}).join('');
    const hasHidden=(e.tickets||[]).some(t=>t.hidden&&!sel.unlocked.includes(t.id));
    const adds=(e.addons||[]).length?`<div class="blk"><h4 style="margin:0 0 4px;font:700 16px Mozilla Text,system-ui,sans-serif">Add-ons</h4>${e.addons.map(a=>{const s=soldFor(e.id)['a:'+a.id]||0;const left=Math.max(0,(+a.qty||0)-s);return `<div class="tk"><div><div class="n">${esc(a.name)}</div><div class="p">${money(a.price)}</div></div>${left>0?stepper(a.id,sel.addons[a.id]||0,0,Math.min(10,left),'a'):'<span class="left">Sold out</span>'}${a.desc?`<div class="d">${esc(a.desc)}</div>`:''}</div>`}).join('')}</div>`:'';
    const aps=appealsOf(e);if(!sel.donAppeal||!aps.includes(sel.donAppeal))sel.donAppeal=aps.includes(e.donationDefault)?e.donationDefault:aps[0];
    const amts=String(e.donationAmounts||'5,10,25,50').split(',').map(x=>+x.trim()).filter(x=>x>0);
    const coverOn=e.coverOn!==false,appealOn=e.appealOn!==false;
    const camts=String(e.coverAmounts||'2,5,10').split(',').map(x=>+x.trim()).filter(x=>x>0);
    const giftTot=(+sel.donation||0)+(+sel.cover||0);
    const testNote=WP&&WP.mode==='live'?'':' Test mode: no money is taken.';
    const don=e.donation&&(coverOn||appealOn)?`<div class="donbox">
      <h4>${esc(e.donationTitle||'Make your ticket go further')}</h4><p class="dsub">${esc(e.donationText||'Your ticket already supports widows & orphans in Gaza and Pakistan. Add a little extra and more of it reaches them.')}</p>
      ${coverOn?`<div class="dopt" role="group" aria-labelledby="cov-h"><b id="cov-h">${esc(e.coverLabel||'Cover the event costs')}</b><span class="dhelp">${esc(e.coverHelp||'Helps cover the hall and running costs so more of every ticket goes straight to the appeal.')}</span>
        <div class="chips"><button type="button" data-cov="0" class="quiet ${!+sel.cover&&!sel.coverOther?'on':''}" aria-pressed="${!+sel.cover&&!sel.coverOther}">No thanks</button>${camts.map(v=>`<button type="button" data-cov="${v}" class="${+sel.cover===v&&!sel.coverOther?'on':''}" aria-pressed="${+sel.cover===v&&!sel.coverOther}">${money(v)}</button>`).join('')}<button type="button" data-cov="other" class="${sel.coverOther?'on':''}" aria-pressed="${!!sel.coverOther}">Other</button></div>
        ${sel.coverOther?`<div class="field amt"><label for="cov-other">Amount (£)</label><input id="cov-other" type="number" inputmode="decimal" min="0" step="1" value="${+sel.cover||''}"></div>`:''}</div>`:''}
      ${appealOn?`<details class="dmore" id="dmore" ${sel.donOpen||+sel.donation>0?'open':''}><summary><span>Give to another appeal</span>${+sel.donation>0?`<em>${money2(+sel.donation)}${sel.donFreq==='monthly'?'/mo':''}</em>`:''}</summary><div class="dmore-b">
        ${aps.length>1?`<div class="field"><label for="don-ap">Appeal</label><select id="don-ap">${aps.map(a=>`<option ${a===sel.donAppeal?'selected':''}>${esc(a)}</option>`).join('')}</select></div>`:`<p class="small" style="margin:0 0 8px"><b>Appeal:</b> ${esc(aps[0])}</p>`}
        ${e.monthly?`<div class="freq" role="group" aria-label="How often"><button type="button" data-freq="one-off" class="${sel.donFreq!=='monthly'?'on':''}" aria-pressed="${sel.donFreq!=='monthly'}">One-off</button><button type="button" data-freq="monthly" class="${sel.donFreq==='monthly'?'on':''}" aria-pressed="${sel.donFreq==='monthly'}">Monthly</button></div>`:''}
        <div class="chips"><button type="button" data-don="0" class="quiet ${!+sel.donation?'on':''}">No thanks</button>${amts.map(v=>`<button type="button" data-don="${v}" class="${+sel.donation===v?'on':''}">${money(v)+(sel.donFreq==='monthly'?'/mo':'')}</button>`).join('')}</div>
        <div class="field amt"><label for="don-other">Other amount (£)</label><input id="don-other" type="number" inputmode="decimal" min="0" step="1" value="${[0,...amts].includes(+sel.donation)?'':esc(sel.donation)}"></div>
        ${sel.donFreq==='monthly'&&+sel.donation>0?`<p class="note" style="margin-top:0">Your first ${money2(+sel.donation)} is taken today, then monthly until you cancel.${testNote}</p>`:''}
      </div></details>`:''}
      ${e.giftAid&&giftTot>0?`<div class="ga"><label class="ga-row"><input type="checkbox" role="switch" id="giftaid" ${sel.giftAid?'checked':''} aria-describedby="ga-x"><span><b>Add 25% at no cost to you</b> — I'm a UK taxpayer <span class="ga-up" id="ga-x">+${money2(giftTot*.25)}</span></span></label>
        <details class="ga-decl" id="gadecl" ${sel.gaOpen?'open':''}><summary>Read the declaration</summary><p class="decl">${esc(gaDeclaration(sel,giftTot))}</p><p>Gift Aid is claimed on your donation only (${money2(giftTot)}), never on the ticket price. HMRC needs your full name, house name or number and postcode, so we will ask for these in the next step. Tell us if you want to cancel this declaration, change your name or address, or no longer pay enough tax.</p></details></div>`:''}
    </div>`:'';
    const hasPromo=(e.discounts||[]).length||e.promo;const codes=(hasPromo||hasHidden)?`<div class="codes">${hasPromo?`<div class="field"><label for="promo">Promo code</label><div class="inline"><input id="promo" autocomplete="off" value="${esc(sel.code)}"><button class="btn sec" id="apply">Apply</button></div>${sel.codeMsg?`<div class="msg ${sel.codeOk?'ok':'bad'}">${esc(sel.codeMsg)}</div>`:''}</div>`:''}
      ${hasHidden?`<div class="field"><label for="access">Access code</label><div class="inline"><input id="access" autocomplete="off" value="${esc(sel.access)}"><button class="btn sec" id="unlock">Unlock</button></div>${sel.accessMsg?`<div class="msg ${sel.accessOk?'ok':'bad'}">${esc(sel.accessMsg)}</div>`:''}</div>`:''}</div>`:'';
    const ok=c.count>0&&!(e.tickets||[]).some(t=>{const q=sel.qty[t.id]||0;return q&&+t.min>1&&q<+t.min})&&(e.tickets||[]).every(t=>!(sel.qty[t.id]&&t.kind==='donation'&&(+(sel.pwyw[t.id]??t.price)||0)<(+t.minPrice||0)));
    const covEst=e.fee&&e.fee.mode==='optional'&&c.count&&(c.sub-c.disc+c.don)>0?Math.round(((c.sub-c.disc+c.don)*(+e.fee.pct||0)/100+(+e.fee.fixed||0))*100)/100:0;
    const cov=covEst?`<label class="check"><input type="checkbox" id="covfee" ${sel.coverFees?'checked':''}><span>Also cover the ${money2(covEst)} card fee</span></label>`:'';
    body=sess+(tkH||'<p class="muted">Tickets will be released soon.</p>')+codes+adds+don+cov+(c.count?summary:'')+`<button class="btn" id="next1" style="width:100%;margin-top:14px" ${ok?'':'disabled'}>${c.count?'Continue':'Choose tickets'}</button>`+(e.fee&&e.fee.mode==='pass'?`<p class="note">All prices shown include the booking fee. No extra charges at checkout.</p>`:'');
  }
  else if(sel.step===2){
    const oq=(e.questions||[]).filter(q=>q.scope==='order'),aq=(e.questions||[]).filter(q=>q.scope==='attendee');
    const qf=(q,key,val)=>{const id='q-'+key;const req=q.required?' *':'';if(q.type==='select')return `<div class="field"><label for="${id}">${esc(q.label)}${req}</label><select id="${id}" data-ans="${esc(key)}"><option value="">Choose…</option>${String(q.options||'').split(',').map(o=>o.trim()).filter(Boolean).map(o=>`<option ${val===o?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
      if(q.type==='checkbox')return `<label class="check"><input type="checkbox" id="${id}" data-ans="${esc(key)}" ${val?'checked':''}><span>${esc(q.label)}${req}</span></label>`;
      if(q.type==='textarea')return `<div class="field"><label for="${id}">${esc(q.label)}${req}</label><textarea id="${id}" data-ans="${esc(key)}">${esc(val||'')}</textarea></div>`;
      return `<div class="field"><label for="${id}">${esc(q.label)}${req}</label><input id="${id}" data-ans="${esc(key)}" value="${esc(val||'')}"></div>`};
    let atts='';let n=0;
    for(const l of c.lines){const seats=Math.max(1,+l.t.seats||1);for(let i=0;i<l.q*seats;i++){n++;const k=l.t.id+'_'+i;const a=sel.att[k]||{};atts+=`<div class="att"><h4>Guest ${n}: ${esc(l.t.name)}</h4><div class="field"><label for="an-${k}">Full name *</label><input id="an-${k}" data-att="${k}" data-f="name" value="${esc(a.name||'')}" autocomplete="name"></div>${aq.map(q=>qf(q,k+'|'+q.id,(a.ans||{})[q.id])).join('')}</div>`}}
    body=`<div class="field"><label for="b-name">Your full name *</label><input id="b-name" data-b="name" autocomplete="name" value="${esc(sel.buyer.name)}"></div>
      <div class="field"><label for="b-email">Email *</label><input id="b-email" data-b="email" type="email" autocomplete="email" value="${esc(sel.buyer.email)}"></div>
      <div class="field"><label for="b-phone">Mobile</label><input id="b-phone" data-b="phone" type="tel" autocomplete="tel" value="${esc(sel.buyer.phone)}"></div>
      ${oq.map(q=>qf(q,'o|'+q.id,sel.answers[q.id])).join('')}
      ${atts?`<div class="gh"><p class="small muted" style="margin:0">Name each guest so we can check them in.</p><button type="button" class="lnk" id="copyb">Guest 1 is me</button></div>${atts}`:''}
      ${sel.giftAid&&c.don>0&&e.giftAid?`<fieldset class="gaf"><legend>For your Gift Aid claim</legend><p class="small muted" style="margin:0 0 4px">HMRC needs your full name (above) and home address to claim the extra ${money2(c.don*.25)}.</p><div class="grid2"><div class="field"><label for="ga-house">House name or number *</label><input id="ga-house" data-ga="gaAddr" autocomplete="address-line1" value="${esc(sel.gaAddr||'')}"></div><div class="field"><label for="ga-pc">Postcode *</label><input id="ga-pc" data-ga="gaPc" autocomplete="postal-code" value="${esc(sel.gaPc||'')}"></div></div></fieldset>`:''}
      ${e.terms?`<label class="check"><input type="checkbox" id="terms" ${sel.terms?'checked':''}><span>${esc(e.terms)} *</span></label>`:''}
      <div class="msg bad" id="err2"></div>
      ${summary}<div class="inline" style="margin-top:14px"><button class="btn sec" id="back2">Back</button><button class="btn" id="next2" style="flex:1">${c.total>0?'Continue to payment':'Confirm booking'}</button></div>`;
  }
  else if(sel.step===3){
    body=`<div class="paybox"><h4>Pay securely with Stripe</h4><p class="small" style="margin:0">${WP?`You will go to Stripe's secure checkout page, then come straight back here for your tickets.${WP.mode==='test'?' Test mode: no money is taken.':''}`:'In the live version you go to Stripe\'s secure checkout page. This demo is in test mode, so no money is taken.'}</p><ul aria-label="Ways to pay"><li>Apple Pay</li><li>Google Pay</li><li>Card</li><li>PayPal</li><li>Link</li></ul></div>${summary}
      <div class="msg bad" id="err3"></div>
      <div class="inline" style="margin-top:16px"><button class="btn sec" id="back3">Back</button><button class="btn" id="pay" style="flex:1">${WP?'Pay':'Place test order'} ${money2(c.total)}</button></div>`;
  }
  else if(sel.step===4){
    const o=sel.order;
    const sess4=(e.sessions||[]).find(s=>s.id===o.sessionId)||(e.sessions||[])[0];
    body=`<div class="conf"><svg class="tick" viewBox="0 0 56 56" aria-hidden="true"><rect width="56" height="56"/><path d="M15 29l9 9 17-19"/></svg><h3>You're booked</h3><p class="ref">Order ${esc(o.ref)}</p><p class="small muted" style="margin:0">${WP?'Your tickets have been emailed to '+esc(o.buyer.email)+'.':'In the live version your tickets are emailed to '+esc(o.buyer.email)+'.'}</p>${o.donation||o.coverDonation?`<p class="small" style="margin:10px 0 0">Thank you for giving ${[o.coverDonation?money2(o.coverDonation)+' towards the event costs':'',o.donation?(o.donationFreq==='monthly'?money2(o.donation)+' a month':money2(o.donation))+' to '+esc(o.donationAppeal):''].filter(Boolean).join(' and ')}${o.giftAid?', plus Gift Aid':''}.</p>`:''}</div>
      <div class="tix">${o.attendees.map((a,i)=>`<div class="one"><div><canvas width="25" height="25" data-qr="${esc(a.code||o.ref+'-'+(i+1))}" aria-label="Ticket QR code ${esc(a.code||o.ref+'-'+(i+1))}"></canvas></div><div><b>${esc(a.name)}</b><br><span class="small">${esc(a.ticket)}</span><br><span class="small muted">${esc(a.code||o.ref+'-'+(i+1))}</span></div></div>`).join('')}</div>
      <p class="note">Show these codes at the door, on your phone or printed.</p>
      <div class="conf-acts"><button class="btn dark" id="cal4">Add to calendar</button><button class="btn sec" id="again">Book more</button></div>
      <div class="share" style="margin-top:8px"><a class="lnk" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&location=${encodeURIComponent(venueLine(e))}&dates=${encodeURIComponent(gcal(sess4))}">Google Calendar</a><a class="lnk" target="_blank" rel="noopener" href="https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(e.title)}&location=${encodeURIComponent(venueLine(e))}">Outlook</a><a class="lnk" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('I\'m going to '+e.title+' '+pageBase()+'#event-'+e.id)}">Tell a friend on WhatsApp</a></div>`;
  }
  P.innerHTML=`<div class="ph"><h3>${sel.step===4?'Confirmed':sel.step===1?'Tickets':sel.step===2?'Your details':'Payment'}</h3>${timer}</div><div class="pb">${sel.step<4?stepsH:''}${body}</div>`;
  if(sel.step===4)P.querySelectorAll('canvas[data-qr]').forEach(drawCode);
  wirePanel(e);
  {const cb=$('#copyb');if(cb)cb.onclick=()=>{const k=c.lines[0].t.id+'_0';sel.att[k]={...(sel.att[k]||{}),name:sel.buyer.name||$('#b-name').value};const y=scrollY;renderPanel(e);scrollTo(0,y)}}
}
/* HMRC model Gift Aid declaration (single donation / with a monthly gift). Kept short; full wording shown on request. */
function gaDeclaration(sel,amt){const monthly=sel.donFreq==='monthly'&&+sel.donation>0;return `I want to Gift Aid my donation of ${money2(amt)}${monthly?` today, and my monthly donations of ${money2(+sel.donation)} that follow,`:''} to Mission Salaam (registered charity 1199236). I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax than the amount of Gift Aid claimed on all my donations in that tax year it is my responsibility to pay any difference.`}
function hash(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function drawCode(cv){const c=cv.getContext('2d');try{const q=qrcode(0,'M');q.addData(String(cv.dataset.qr));q.make();const n=q.getModuleCount(),pad=2;cv.width=cv.height=n+pad*2;c.fillStyle='#fff';c.fillRect(0,0,n+pad*2,n+pad*2);c.fillStyle='#1d1424';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))c.fillRect(x+pad,y+pad,1,1)}catch(e){}}
let holdT=null;
function wirePanel(e){
  const P=$('#panel');
  P.querySelectorAll('.qty button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,id=b.dataset.id,d=+b.dataset.d;const o=k==='t'?sel.qty:sel.addons;let v=(o[id]||0)+d;if(k==='t'){const t=e.tickets.find(x=>x.id===id);if(d>0&&v<(+t.min||0))v=+t.min||1;if(d<0&&v<(+t.min||0))v=0}o[id]=Math.max(0,v);renderPanel(e);P.querySelector(`[data-id="${CSS.escape(id)}"][data-d="${d}"]`)?.focus()});
  P.querySelectorAll('[data-sess]').forEach(b=>b.onclick=()=>{sel.sessionId=b.dataset.sess;sel.qty={};renderPanel(e)});
  P.querySelectorAll('[data-pw]').forEach(i=>i.onchange=()=>{sel.pwyw[i.dataset.pw]=+i.value;renderPanel(e)});
  P.querySelectorAll('[data-don]').forEach(b=>b.onclick=()=>{sel.donation=+b.dataset.don;renderPanel(e)});
  const dO=$('#don-other');if(dO)dO.onchange=()=>{sel.donation=Math.max(0,+dO.value||0);renderPanel(e)};
  const ga=$('#giftaid');if(ga)ga.onchange=()=>{sel.giftAid=ga.checked;renderPanel(e)};

  P.querySelectorAll('[data-cov]').forEach(b=>b.onclick=()=>{const v=b.dataset.cov;if(v==='other'){sel.coverOther=true}else{sel.coverOther=false;sel.cover=+v}renderPanel(e);if(v==='other')$('#cov-other')?.focus()});
  const cO=$('#cov-other');if(cO)cO.onchange=()=>{sel.cover=Math.max(0,Math.min(10000,+cO.value||0));renderPanel(e)};
  const dm=$('#dmore');if(dm)dm.ontoggle=()=>{sel.donOpen=dm.open};const gd=$('#gadecl');if(gd)gd.ontoggle=()=>{sel.gaOpen=gd.open};
  P.querySelectorAll('[data-ga]').forEach(i=>i.oninput=()=>{sel[i.dataset.ga]=i.value});
  const da=$('#don-ap');if(da)da.onchange=()=>{sel.donAppeal=da.value;renderPanel(e)};
  P.querySelectorAll('[data-freq]').forEach(b=>b.onclick=()=>{sel.donFreq=b.dataset.freq;renderPanel(e)});
  const cf=$('#covfee');if(cf)cf.onchange=()=>{sel.coverFees=cf.checked;renderPanel(e)};
  const ap=$('#apply');if(ap&&WP)ap.onclick=async()=>{const code=$('#promo').value.trim();sel.code=code;sel.dcObj=null;try{const d=await wpFetch('promo',{method:'POST',body:JSON.stringify({eventId:e.id,code})});sel.dcObj=d;sel.codeOk=true;sel.codeMsg=d.type==='percent'?d.value+'% off applied':money(d.value)+' off applied'}catch(x){sel.codeOk=false;sel.codeMsg=x.message}renderPanel(e)};
  else if(ap)ap.onclick=()=>{const code=$('#promo').value.trim();sel.code=code;const dc=(e.discounts||[]).find(x=>x.code.toUpperCase()===code.toUpperCase());
    if(!dc){sel.codeOk=false;sel.codeMsg='That code is not valid for this event.'}else if(dc.expires&&pd(dc.expires)<now()){sel.codeOk=false;sel.codeMsg='That code has expired.'}else if(+dc.maxUses&&codeUses(e.id,dc.code)>=+dc.maxUses){sel.codeOk=false;sel.codeMsg='That code has been used up.'}else{sel.codeOk=true;sel.codeMsg=dc.type==='percent'?dc.value+'% off applied':money(dc.value)+' off applied'}renderPanel(e)};
  const un=$('#unlock');if(un&&WP)un.onclick=async()=>{const code=$('#access').value.trim();sel.access=code;try{const d=await wpFetch('access',{method:'POST',body:JSON.stringify({eventId:e.id,code})});if(d.tickets.length){sel.unlocked.push(...d.tickets);sel.accessOk=true;sel.accessMsg='Unlocked: '+e.tickets.filter(t=>d.tickets.includes(t.id)).map(t=>t.name).join(', ')}else{sel.accessOk=false;sel.accessMsg='No tickets match that code.'}}catch(x){sel.accessOk=false;sel.accessMsg=x.message}renderPanel(e)};
  else if(un)un.onclick=()=>{const code=$('#access').value.trim();sel.access=code;const ts=(e.tickets||[]).filter(t=>t.hidden&&t.code&&t.code.toUpperCase()===code.toUpperCase());if(ts.length){sel.unlocked.push(...ts.map(t=>t.id));sel.accessOk=true;sel.accessMsg='Unlocked: '+ts.map(t=>t.name).join(', ')}else{sel.accessOk=false;sel.accessMsg='No tickets match that code.'}renderPanel(e)};
  P.querySelectorAll('[data-wait]').forEach(b=>b.onclick=()=>waitDialog(e,e.tickets.find(t=>t.id===b.dataset.wait)));
  const n1=$('#next1');if(n1)n1.onclick=()=>{sel.step=2;sel.holdUntil=Date.now()+(+e.holdMinutes||15)*60000;startHold(e);renderPanel(e);$('#b-name')?.focus()};
  P.querySelectorAll('[data-b]').forEach(i=>i.oninput=()=>{sel.buyer[i.dataset.b]=i.value;const er=$('#err2');if(er)er.textContent=''});
  P.querySelectorAll('[data-att]').forEach(i=>i.oninput=()=>{const k=i.dataset.att;sel.att[k]=sel.att[k]||{ans:{}};sel.att[k].name=i.value});
  P.querySelectorAll('[data-ans]').forEach(i=>{const f=()=>{const [k,q]=i.dataset.ans.split('|');const v=i.type==='checkbox'?i.checked:i.value;if(k==='o')sel.answers[q]=v;else{sel.att[k]=sel.att[k]||{ans:{}};sel.att[k].ans=sel.att[k].ans||{};sel.att[k].ans[q]=v}};i.oninput=f;i.onchange=f});
  const tm=$('#terms');if(tm)tm.onchange=()=>sel.terms=tm.checked;
  const b2=$('#back2');if(b2)b2.onclick=()=>{sel.step=1;stopHold();renderPanel(e)};
  const n2=$('#next2');if(n2)n2.onclick=()=>{const err=validate(e);if(err){$('#err2').textContent=err;return}const c=calc(e);if(c.total>0){sel.step=3;renderPanel(e)}else finish(e)};
  const b3=$('#back3');if(b3)b3.onclick=()=>{sel.step=2;renderPanel(e)};
  const py=$('#pay');if(py)py.onclick=()=>finish(e);
  const c4=$('#cal4');if(c4)c4.onclick=()=>saveFile(e.id+'.ics',icsFor(e,(e.sessions||[]).find(s=>s.id===sel.order.sessionId)||e.sessions[0]),'text/calendar');
  const ag=$('#again');if(ag)ag.onclick=()=>{sel=null;renderEvent(e)};
}
function startHold(e){stopHold();holdT=setInterval(()=>{const el=$('#timer');const left=sel?sel.holdUntil-Date.now():0;if(!sel||sel.step===1||sel.step===4)return stopHold();if(left<=0){stopHold();sel.step=1;sel.holdUntil=0;renderPanel(e);alertMsg('Your hold ran out. Your tickets are back on sale, so please check and continue again.');return}if(el){el.textContent='Reserved '+Math.floor(left/60000)+':'+two(Math.floor(left%60000/1000));if(left<120000&&!el.classList.contains('warn')){el.classList.add('warn');alertMsg('Less than 2 minutes left to complete your booking.')}}},1000)}
function stopHold(){clearInterval(holdT)}
function validate(e){
  if(!sel.buyer.name.trim())return 'Please enter your name.';
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(sel.buyer.email))return 'Please enter a valid email.';
  for(const q of (e.questions||[]).filter(q=>q.scope==='order'&&q.required))if(!sel.answers[q.id])return 'Please answer: '+q.label;
  const c=calc(e);
  if(sel.giftAid&&c.don>0&&e.giftAid){if(sel.buyer.name.trim().split(/\s+/).length<2)return 'For Gift Aid, please give your full name (first and last).';if(!(sel.gaAddr||'').trim())return 'For Gift Aid, please enter your house name or number.';if(!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test((sel.gaPc||'').trim()))return 'For Gift Aid, please enter a valid UK postcode.'}
  for(const l of c.lines){const seats=Math.max(1,+l.t.seats||1);for(let i=0;i<l.q*seats;i++){const a=sel.att[l.t.id+'_'+i]||{};if(!(a.name||'').trim())return 'Please give a name for every guest.';for(const q of (e.questions||[]).filter(q=>q.scope==='attendee'&&q.required))if(!(a.ans||{})[q.id])return 'Please answer "'+q.label+'" for every guest.'}}
  if(e.terms&&!sel.terms)return 'Please accept the terms to continue.';
  for(const l of c.lines)if(avail(e,l.t,sel.sessionId)<l.q)return 'Sorry, '+l.t.name+' has just sold out or has fewer places left.';
  return '';
}
async function finish(e){
  const c=calc(e);const err=validate(e);if(err){const el=$('#err3')||$('#err2');if(el)el.textContent=err;return}
  const id='o'+Date.now().toString(36)+uid6();const ref='MS-'+id.slice(-6).toUpperCase();
  const attendees=[];for(const l of c.lines){const seats=Math.max(1,+l.t.seats||1);for(let i=0;i<l.q*seats;i++){const a=sel.att[l.t.id+'_'+i]||{};attendees.push({ticketId:l.t.id,ticket:l.t.name,name:a.name.trim(),answers:a.ans||{},checkedIn:false})}}
  const order={id,ref,eventId:e.id,eventTitle:e.title,sessionId:sel.sessionId,createdAt:new Date().toISOString(),status:c.total>0?'test-paid':'confirmed',
    buyer:{...sel.buyer},answers:{...sel.answers},items:c.lines.map(l=>({ticketId:l.t.id,name:l.t.name,qty:l.q,unit:l.u})),addons:c.al.map(l=>({id:l.a.id,name:l.a.name,qty:l.q,unit:l.a.price})),
    code:sel.codeOk?sel.code.toUpperCase():'',discount:+c.disc.toFixed(2),fee:+c.fee.toFixed(2),donation:c.gift,coverDonation:c.cover,donationAppeal:c.gift?sel.donAppeal:'',donationFreq:c.gift?sel.donFreq:'',giftAid:!!(c.don&&sel.giftAid&&e.giftAid),giftAidAddress:c.don&&sel.giftAid?(sel.gaAddr||'').trim():'',giftAidPostcode:c.don&&sel.giftAid?(sel.gaPc||'').trim().toUpperCase():'',coverFees:!!sel.coverFees,total:+c.total.toFixed(2),attendees};
  const res={eventId:e.id,sessionId:sel.sessionId,tickets:Object.fromEntries(c.lines.map(l=>[l.t.id,l.q])),addons:Object.fromEntries(c.al.map(l=>[l.a.id,l.q])),people:c.people,code:order.code,at:order.createdAt};
  const btn=$('#pay')||$('#next2');if(btn){btn.disabled=true;btn.textContent='Booking…'}
  try{await placeOrder(order,res);stopHold();sel.order=order;sel.step=4;renderPanel(e);window.scrollTo({top:0})}
  catch(x){const el=$('#err3')||$('#err2');if(el)el.textContent=(x&&x.message&&/sign in/i.test(x.message))?x.message:'Sorry, the booking could not be saved. Please try again.';if(btn){btn.disabled=false;btn.textContent='Try again'}}
}
function waitDialog(e,t){
  const P=$('#panel .pb');const box=document.createElement('div');box.className='att';
  box.innerHTML=`<h4>Join the waitlist for ${esc(t.name)}</h4><p class="small muted">We'll email you if a place becomes available.</p><div class="field"><label for="w-n">Name</label><input id="w-n" autocomplete="name"></div><div class="field"><label for="w-e">Email</label><input id="w-e" type="email" autocomplete="email"></div><div class="field"><label for="w-q">Places needed</label><input id="w-q" type="number" min="1" value="1"></div><div class="msg" id="w-m"></div><button class="btn dark" id="w-go">Join waitlist</button>`;
  P.prepend(box);$('#w-n').focus();
  $('#w-go').onclick=async()=>{const n=$('#w-n').value.trim(),em=$('#w-e').value.trim();if(!n||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){$('#w-m').className='msg bad';$('#w-m').textContent='Please enter your name and email.';return}
    try{await joinWaitlist({id:'w'+Date.now().toString(36),eventId:e.id,ticketId:t.id,ticket:t.name,sessionId:sel.sessionId,name:n,email:em,qty:+$('#w-q').value||1,at:new Date().toISOString()});box.innerHTML='<h4>You are on the waitlist</h4><p class="small">We will be in touch if places open up.</p>'}catch(x){$('#w-m').className='msg bad';$('#w-m').textContent=x.message||'Could not join the waitlist.'}};
}

/* ---------- admin ---------- */
const blankEvent=()=>({id:'ev-'+Date.now().toString(36),mode:'tickets',campaignUrl:'',campaignNote:'',donationAppeals:'Where Most Needed',donationDefault:'Where Most Needed',coverOn:true,appealOn:true,coverLabel:'Cover the event costs',coverAmounts:'2,5,10',coverHelp:'Helps cover the hall and running costs so more of every ticket goes straight to the appeal.',donationTitle:'Make your ticket go further',donationAmounts:'5,10,25,50',donationText:'Your ticket already supports widows & orphans in Gaza and Pakistan. Add a little extra and more of it reaches them.',monthly:true,title:'',category:'',status:'draft',visibility:'public',summary:'',description:'',sessions:[{id:'s1',label:'',start:'',end:''}],venue:{type:'in-person',name:'',address:'',postcode:'',mapUrl:'',onlineUrl:''},organiser:'Mission Salaam',speakers:[],agenda:[],ageInfo:'',accessibility:'',refundPolicy:'',terms:'',coverId:'',gallery:[],recap:'',capacity:100,salesStart:'',salesEnd:'',holdMinutes:10,fee:{mode:'none',pct:0,fixed:0},donation:true,giftAid:true,waitlist:true,tickets:[{id:'t1',name:'General admission',kind:'free',price:0,minPrice:0,earlyPrice:0,earlyUntil:'',qty:100,min:1,max:6,seats:1,hidden:false,code:'',salesStart:'',salesEnd:'',desc:''}],discounts:[],addons:[],questions:[]});
let draft=null,dirty=false;
function statsFor(e){const os=allOrders.filter(o=>o.eventId===e.id);const sold=soldFor(e.id);const tickets=os.reduce((a,o)=>a+o.items.reduce((b,i)=>b+i.qty,0),0)||Object.entries(sold).filter(([k])=>!k.startsWith('_')&&!k.startsWith('a:')).reduce((a,[,v])=>a+v,0);const revenue=os.reduce((a,o)=>a+(+o.total||0),0);const cap=(+e.capacity||0)*Math.max(1,(e.sessions||[]).length);return {orders:os.length,tickets,people:sold._people,revenue,cap}}
function renderAdmin(h){
  if(!isEditor){app.innerHTML=`<section class="band adm"><div class="wrap"><div class="secthead"><h2>Organisers only</h2></div><p>Sign in with your Mission Salaam organiser account to manage events.</p><p style="display:flex;gap:12px;flex-wrap:wrap">${WP&&WP.loginUrl?`<a class="btn dark" href="${esc(WP.loginUrl)}">Sign in</a><a class="btn sec" href="${esc(WP.lostUrl)}">Forgot your password?</a>`:''}<a class="btn sec" href="#events">Back to events</a></p></div></section>`;return}
  const parts=h.split('/');
  if(parts[1]==='edit'){const id=parts[2];if(!draft||draft.id!==id){const e=events.find(x=>x.id===id);draft=e?structuredClone(e):blankEvent();if(!e)draft.id=id||draft.id;dirty=false}return renderEditor()}
  if(parts[1]==='orders'){const e=events.find(x=>x.id===parts[2]);if(e)return renderOrders(e)}
  draft=null;
  const list=events.slice().sort((a,b)=>(firstStart(b)||0)-(firstStart(a)||0));
  const tot=list.reduce((a,e)=>{const s=statsFor(e);a.t+=s.tickets;a.r+=s.revenue;a.o+=s.orders;return a},{t:0,r:0,o:0});
  app.innerHTML=`<section class="band adm"><div class="wrap">
    <div class="secthead"><h2>Organiser dashboard</h2><a class="btn dark" href="#admin/edit/${'ev-'+Date.now().toString(36)}">Create event</a></div>
    ${preview?'<p class="msg">Demo version: changes here are not saved.</p>':''}
    <div class="stats"><div><b>${list.filter(e=>!isPast(e)&&e.status==='published').length}</b>Live events</div><div><b>${tot.t}</b>Tickets sold</div><div><b>${tot.o}</b>Orders</div><div><b>${money(tot.r)}</b>Takings (test)</div></div>
    <div class="tbl"><table class="stack"><thead><tr><th>Event</th><th>Date</th><th>Status</th><th>Sold</th><th>Takings</th><th>Actions</th></tr></thead><tbody>
    ${list.length?list.map(e=>{const s=statsFor(e),d=firstStart(e);const pct=s.cap?Math.min(100,Math.round(s.people/s.cap*100)):0;return `<tr><td><b>${esc(e.title||'Untitled')}</b><br><span class="small muted">${esc(e.category)}</span></td><td>${d?esc(fmtD(d)):'No date'}</td><td>${esc(isPast(e)?'Ended':e.status)}${e.visibility==='private'?' · hidden':''}${modeOf(e)!=='tickets'?'<br><span class="small muted">'+(modeOf(e)==='interest'?'Interest only':'Campaign')+'</span>':''}</td>
      <td>${s.people||0} / ${s.cap||'∞'}<div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div></td><td class="n">${money(s.revenue)}</td>
      <td><div class="acts"><a class="lnk" href="#admin/edit/${esc(e.id)}">Edit</a><a class="lnk" href="#admin/orders/${esc(e.id)}">Orders</a><a class="lnk" href="#event-${esc(e.id)}">View</a><button class="lnk" data-dup="${esc(e.id)}">Duplicate</button><button class="lnk" data-del="${esc(e.id)}">Delete</button></div></td></tr>`}).join(''):'<tr><td colspan="6"><p class="empty">No events yet. Create your first event.</p></td></tr>'}
    </tbody></table></div></div></section>`;
  app.querySelectorAll('[data-dup]').forEach(b=>b.onclick=async()=>{const e=structuredClone(events.find(x=>x.id===b.dataset.dup));e.id='ev-'+Date.now().toString(36);e.title+=' (copy)';e.status='draft';e.gallery=[];e.recap='';try{await saveEvent(e);if(preview)render();alertMsg('Duplicated as a draft')}catch(x){alertMsg('Could not duplicate')}});
  app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{const e=events.find(x=>x.id===b.dataset.del);if(!confirmBox(b,'Delete "'+(e.title||'Untitled')+'"? Orders are kept.'))return;try{await deleteEvent(e.id);if(preview)render();alertMsg('Event deleted')}catch(x){alertMsg('Could not delete')}});
}
function confirmBox(btn,text){if(btn.dataset.armed){return true}btn.dataset.armed='1';btn.textContent='Tap again to delete';alertMsg(text);setTimeout(()=>{delete btn.dataset.armed;btn.textContent='Delete'},4000);return false}

/* editor: schema-driven */
const KINDS=[['paid','Paid'],['free','Free'],['donation','Pay what you want'],['bundle','Bundle / family'],['table','Table / group'],['concession','Concession / child']];
const S={
 basics:[['title','Event title','text','wide'],['mode','Event type','select',[['tickets','Ticketed event (bookings)'],['interest','Interest only, no tickets (e.g. volunteer deployment)'],['campaign','Campaign / appeal (donate button, no tickets)']]],['category','Category','text'],['status','Status','select',[['draft','Draft'],['published','Published'],['cancelled','Cancelled']]],['visibility','Visibility','select',[['public','Listed'],['unlisted','Unlisted (link only)'],['private','Hidden']]],['summary','Short summary (shown in lists)','textarea','wide'],['description','Full description (blank line = new paragraph)','textarea','wide']],
 venue:[['type','Format','select',[['in-person','In person'],['online','Online'],['hybrid','In person and online'],['abroad','Overseas / location only']]],['name','Venue name','text'],['address','Address','text'],['postcode','Postcode','text'],['mapUrl','Map link (https://)','url'],['onlineUrl','Online joining link (sent to bookers)','url']],
 details:[['organiser','Organiser','text'],['ageInfo','Age guidance','text'],['accessibility','Accessibility','textarea'],['refundPolicy','Refund policy','textarea'],['terms','Terms buyers must accept (blank = none)','textarea'],['recap','Recap after the event','textarea','wide'],['campaignUrl','Campaign donate link (https://, campaign type only)','url','wide'],['campaignNote','Campaign panel text (campaign type only)','textarea','wide']],
 settings:[['capacity','Overall capacity per date (people)','number'],['salesStart','Sales open','datetime-local'],['salesEnd','Sales close','datetime-local'],['holdMinutes','Checkout hold (minutes)','number'],['donation','Offer donation upsell at checkout','checkbox'],['giftAid','Offer Gift Aid on donations','checkbox'],['monthly','Let buyers make it monthly','checkbox'],['waitlist','Waitlist when sold out','checkbox']],
 fee:[['mode','Booking fee','select',[['none','No fee'],['absorb','Absorb fees (buyer pays ticket price)'],['optional','Let buyers choose to cover the fees'],['pass','Pass fee to buyer']]],['pct','Fee %','number'],['fixed','Fee per paid ticket (£)','number']]
};
const APPEALS=['Gaza Emergency','Pakistan Emergency Floods','Orphan Care','Hijrah Walk','Winter Warmers','Food Packs','Safe Water','Where Most Needed'];
S.donate=[['donationTitle','Heading','text','wide'],['donationText','Sub-heading','text','wide'],['coverOn','Offer "cover the event costs"','checkbox'],['coverLabel','Cost-cover label','text'],['coverAmounts','Cost-cover buttons £ (comma separated)','text'],['coverHelp','Cost-cover helper text','text','wide'],['appealOn','Offer "give to another appeal"','checkbox'],['donationAmounts','Appeal buttons £ (comma separated)','text']];
const R={
 sessions:{title:'Date',fields:[['label','Label (optional, e.g. Part 1)','text'],['start','Starts','datetime-local'],['end','Ends','datetime-local']],make:()=>({id:'s'+uid6(),label:'',start:'',end:''})},
 tickets:{title:'Ticket type',fields:[['name','Name','text'],['kind','Type','select',KINDS],['price','Price (£) / suggested amount','number'],['minPrice','Minimum (pay what you want)','number'],['earlyPrice','Early-bird price (£)','number'],['earlyUntil','Early bird ends','datetime-local'],['qty','Quantity available','number'],['seats','People per ticket (tables, bundles)','number'],['min','Min per order','number'],['max','Max per order','number'],['salesStart','On sale from','datetime-local'],['salesEnd','Off sale at','datetime-local'],['hidden','Hidden (needs access code)','checkbox'],['code','Access code','text'],['desc','Description','textarea','wide']],make:()=>({id:'t'+uid6(),name:'',kind:'paid',price:0,minPrice:0,earlyPrice:0,earlyUntil:'',qty:50,min:1,max:10,seats:1,hidden:false,code:'',salesStart:'',salesEnd:'',desc:''})},
 discounts:{title:'Promo code',fields:[['code','Code','text'],['type','Type','select',[['percent','% off'],['amount','£ off order']]],['value','Value','number'],['tickets','Only for ticket ids (comma separated, blank = all)','text'],['maxUses','Max uses (0 = unlimited)','number'],['expires','Expires','datetime-local']],make:()=>({code:'',type:'percent',value:10,tickets:'',maxUses:0,expires:''})},
 addons:{title:'Add-on',fields:[['name','Name','text'],['price','Price (£)','number'],['qty','Quantity available','number'],['desc','Description','text','wide']],make:()=>({id:'a'+uid6(),name:'',price:0,qty:50,desc:''})},
 questions:{title:'Checkout question',fields:[['label','Question','text','wide'],['type','Answer type','select',[['text','Short text'],['textarea','Long text'],['select','Dropdown'],['checkbox','Tick box']]],['options','Dropdown options (comma separated)','text'],['scope','Ask','select',[['order','Once per order'],['attendee','For every guest']]],['required','Required','checkbox']],make:()=>({id:'q'+uid6(),label:'',type:'text',options:'',required:false,scope:'order'})},
 agenda:{title:'Programme item',fields:[['time','Time','text'],['item','What happens','text','wide']],make:()=>({time:'',item:''})},
 speakers:{title:'Speaker',fields:[['name','Name','text'],['role','Role / topic','text']],make:()=>({name:'',role:''})}
};
function fieldH(path,[k,label,type,opt],obj){const id='e-'+path.replace(/\W/g,'_')+'_'+k;const v=obj[k];const wide=(opt==='wide'||(Array.isArray(opt)?false:opt==='wide'))?' wide':'';
  if(type==='checkbox')return `<label class="check${wide}"><input type="checkbox" id="${id}" data-p="${esc(path)}" data-k="${k}" ${v?'checked':''}><span>${esc(label)}</span></label>`;
  if(type==='select')return `<div class="${wide}"><label for="${id}">${esc(label)}</label><select id="${id}" data-p="${esc(path)}" data-k="${k}">${opt.map(([a,b])=>`<option value="${a}" ${v===a?'selected':''}>${esc(b)}</option>`).join('')}</select></div>`;
  if(type==='textarea')return `<div class="${wide}"><label for="${id}">${esc(label)}</label><textarea id="${id}" data-p="${esc(path)}" data-k="${k}">${esc(v)}</textarea></div>`;
  return `<div class="${wide}"><label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" ${type==='number'?'step="any" inputmode="decimal"':''} data-p="${esc(path)}" data-k="${k}" value="${esc(v)}"></div>`}
const getP=p=>p.split('.').reduce((o,k)=>o==null?o:o[k],draft);
function repH(name){const r=R[name];const list=draft[name]||[];return `${list.map((it,i)=>`<div class="rep"><div class="rh"><span>${esc(r.title)} ${i+1}${it.id?` <span class="small muted">· id ${esc(it.id)}</span>`:''}</span><span class="acts">${i>0?`<button class="lnk" data-up="${name}" data-i="${i}">Move up</button>`:''}<button class="lnk" data-rm="${name}" data-i="${i}">Remove</button></span></div><div class="grid2">${r.fields.map(f=>fieldH(name+'.'+i,f,it)).join('')}</div></div>`).join('')}<button class="btn sec" data-add="${name}">Add ${esc(r.title.toLowerCase())}</button>`}
function renderEditor(){
  const e=draft;const known=events.some(x=>x.id===e.id);
  app.innerHTML=`<section class="band adm"><div class="wrap">
    <a class="back" href="#admin" style="color:var(--p)">← Dashboard</a>
    <div class="secthead"><h2>${known?'Edit event':'New event'}</h2>${known?`<a class="lnk" href="#event-${esc(e.id)}">View event page</a>`:''}</div>
    <form id="ed" novalidate>
    <fieldset><legend>Basics</legend><div class="grid2">${S.basics.map(f=>fieldH('',f,e)).join('')}</div></fieldset>
    <fieldset><legend>Dates</legend><p class="small muted">Add more than one date for repeat or multi-part events. Ticket capacity applies to each date.</p>${repH('sessions')}</fieldset>
    <fieldset><legend>Venue</legend><div class="grid2">${S.venue.map(f=>fieldH('venue',f,e.venue)).join('')}</div></fieldset>
    <fieldset><legend>Photos</legend><p class="small muted">Optional. Events without a cover show the Mission Salaam header. A 2:1 banner (e.g. 1600 × 800) is shown in full, never cropped. For past events, add photos to the gallery and write a recap under Details.</p>
      <div class="grid2"><div><label for="up-cover">Cover photo</label><input id="up-cover" type="file" accept="image/*" ${assets||preview?'':'disabled'}><div class="thumbs" id="th-cover">${e.coverId?`<div><img src="${img(e.coverId)}" alt="Cover"><button type="button" data-rmc aria-label="Remove cover">×</button></div>`:''}</div></div>
      <div><label for="up-gal">Gallery (past events)</label><input id="up-gal" type="file" accept="image/*" multiple ${assets||preview?'':'disabled'}><div class="thumbs">${(e.gallery||[]).map((g,i)=>`<div><img src="${img(g)}" alt=""><button type="button" data-rmg="${i}" aria-label="Remove photo">×</button></div>`).join('')}</div></div></div>
      ${assets?'':'<p class="msg">Photo uploads are available to organisers on the live page.</p>'}<div class="msg" id="upmsg"></div></fieldset>
    <fieldset><legend>Tickets</legend><p class="small muted">Types: paid, free, pay what you want (with a minimum), bundles and tables (set people per ticket), concessions. Hidden tickets show only after the buyer enters the access code.</p>${repH('tickets')}</fieldset>
    <fieldset><legend>Promo codes</legend>${repH('discounts')}</fieldset>
    <fieldset><legend>Add-ons and merch</legend>${repH('addons')}</fieldset>
    <fieldset><legend>Checkout questions</legend><p class="small muted">Buyer name, email and mobile are always asked. Guest names are asked for every ticket.</p>${repH('questions')}</fieldset>
    <fieldset><legend>Donation upsell</legend><p class="small muted">Shown at checkout when "Offer donation upsell" is ticked below. Buyers pick the appeal and amount; monthly gifts are set up as Stripe subscriptions once payments are connected. Gift Aid applies to the donation only.</p><div class="wide"><label>Appeals to offer at checkout</label><div class="apck" id="apck">${[...new Set([...APPEALS,...appealsOf(e)])].map(a=>`<label class="check"><input type="checkbox" data-ap="${esc(a)}" ${appealsOf(e).includes(a)?'checked':''}><span>${esc(a)}</span></label>`).join('')}</div></div><div class="grid2"><div><label for="e-apdef">Pre-selected appeal</label><select id="e-apdef">${appealsOf(e).map(a=>`<option ${a===e.donationDefault?'selected':''}>${esc(a)}</option>`).join('')}</select></div>${S.donate.map(f=>fieldH('',f,e)).join('')}</div></fieldset>
    <fieldset><legend>Sales settings</legend><div class="grid2">${S.settings.map(f=>fieldH('',f,e)).join('')}${S.fee.map(f=>fieldH('fee',f,e.fee)).join('')}</div></fieldset>
    <fieldset><legend>Details</legend><div class="grid2">${S.details.map(f=>fieldH('',f,e)).join('')}</div><h3 style="font-size:22px;margin:18px 0 0">Programme</h3>${repH('agenda')}<h3 style="font-size:22px;margin:18px 0 0">Speakers</h3>${repH('speakers')}</fieldset>
    <div class="savebar"><button class="btn" type="submit" id="save">Save event</button><button class="btn sec" type="button" id="pubsave">${e.status==='published'?'Save and view':'Save and publish'}</button><span class="msg" id="savemsg">${dirty?'Unsaved changes':''}</span></div>
    </form></div></section>`;
  const form=$('#ed');
  form.addEventListener('input',ev=>{const t=ev.target;if(!t.dataset.k)return;const o=t.dataset.p?getP(t.dataset.p):draft;if(!o)return;const k=t.dataset.k;o[k]=t.type==='checkbox'?t.checked:t.type==='number'?(t.value===''?0:+t.value):t.value;dirty=true;$('#savemsg').textContent='Unsaved changes'});
  form.addEventListener('change',ev=>{const t=ev.target;if(t.tagName==='SELECT'||t.type==='checkbox'){form.dispatchEvent(new Event('input'));}});
  form.querySelectorAll('select[data-k],input[type=checkbox][data-k]').forEach(el=>el.addEventListener('change',()=>{const o=el.dataset.p?getP(el.dataset.p):draft;o[el.dataset.k]=el.type==='checkbox'?el.checked:el.value;dirty=true;$('#savemsg').textContent='Unsaved changes'}));
  {const syncAp=()=>{const on=[...form.querySelectorAll('[data-ap]')].filter(i=>i.checked).map(i=>i.dataset.ap);draft.donationAppeals=on.join(', ');const sd=$('#e-apdef');const cur=draft.donationDefault;sd.innerHTML=on.map(a=>`<option ${a===cur?'selected':''}>${esc(a)}</option>`).join('');if(!on.includes(cur))draft.donationDefault=on[0]||'';dirty=true;$('#savemsg').textContent='Unsaved changes'};
   form.querySelectorAll('[data-ap]').forEach(i=>i.addEventListener('change',syncAp));const sd=$('#e-apdef');if(sd)sd.addEventListener('change',()=>{draft.donationDefault=sd.value;dirty=true;$('#savemsg').textContent='Unsaved changes'});}
  form.querySelectorAll('[data-add]').forEach(b=>b.onclick=ev=>{ev.preventDefault();const n=b.dataset.add;draft[n]=draft[n]||[];draft[n].push(R[n].make());dirty=true;const y=window.scrollY;renderEditor();window.scrollTo(0,y)});
  form.querySelectorAll('[data-rm]').forEach(b=>b.onclick=ev=>{ev.preventDefault();draft[b.dataset.rm].splice(+b.dataset.i,1);dirty=true;const y=window.scrollY;renderEditor();window.scrollTo(0,y)});
  form.querySelectorAll('[data-up]').forEach(b=>b.onclick=ev=>{ev.preventDefault();const a=draft[b.dataset.up],i=+b.dataset.i;[a[i-1],a[i]]=[a[i],a[i-1]];dirty=true;const y=window.scrollY;renderEditor();window.scrollTo(0,y)});
  const rc=form.querySelector('[data-rmc]');if(rc)rc.onclick=()=>{draft.coverId='';dirty=true;renderEditor()};
  form.querySelectorAll('[data-rmg]').forEach(b=>b.onclick=()=>{draft.gallery.splice(+b.dataset.rmg,1);dirty=true;renderEditor()});
  const upl=async(files,cb)=>{if(!assets){$('#upmsg').textContent='Uploads need the live page.';return}$('#upmsg').textContent='Uploading…';try{for(const f of files){const r=await assets.upload(f);cb(r.id)}dirty=true;renderEditor();$('#upmsg').textContent='Uploaded. Remember to save.'}catch(x){$('#upmsg').textContent=(x&&x.message)||'Upload failed.'}};
  $('#up-cover').onchange=ev=>upl([...ev.target.files].slice(0,1),id=>draft.coverId=id);
  $('#up-gal').onchange=ev=>upl([...ev.target.files],id=>{draft.gallery=draft.gallery||[];draft.gallery.push(id)});
  const doSave=async pub=>{const e=draft;const m=$('#savemsg');m.className='msg';if(!e.title.trim()){m.className='msg bad';m.textContent='Add a title first.';return}if((e.mode||'tickets')!=='interest'&&!(e.sessions||[]).some(s=>s.start)){m.className='msg bad';m.textContent='Add at least one date (interest-only events can be left without dates).';return}
    for(const t of e.tickets||[])if(!t.name.trim()){m.className='msg bad';m.textContent='Every ticket type needs a name.';return}
    if(pub)e.status='published';e.sessions=e.sessions.filter(s=>s.start);e.discounts=(e.discounts||[]).filter(d=>d.code.trim()).map(d=>({...d,code:d.code.trim().toUpperCase()}));
    m.textContent='Saving…';try{await saveEvent(structuredClone(e));dirty=false;m.className='msg ok';m.textContent='Saved';if(pub){draft=null;location.hash='#event-'+e.id}}catch(x){m.className='msg bad';m.textContent='Could not save: '+((x&&x.message)||'try again')}};
  form.onsubmit=ev=>{ev.preventDefault();doSave(false)};
  $('#pubsave').onclick=()=>doSave(true);
}
let oq='';
function renderOrders(e){
  const os=allOrders.filter(o=>o.eventId===e.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const f=os.filter(o=>!oq||(o.ref+' '+o.buyer.name+' '+o.buyer.email+' '+o.attendees.map(a=>a.name).join(' ')).toLowerCase().includes(oq.toLowerCase()));
  const s=statsFor(e);const att=os.flatMap(o=>o.attendees.map((a,i)=>({o,a,i})));const inN=att.filter(x=>x.a.checkedIn).length;
  const wl=waitlist.filter(w=>w.eventId===e.id);
  const sess=id=>{const x=(e.sessions||[]).find(s=>s.id===id);return x?(x.label||fmtD(pd(x.start))):''};
  app.innerHTML=`<section class="band adm"><div class="wrap">
    <a class="back" href="#admin" style="color:var(--p)">← Dashboard</a>
    <div class="secthead"><h2>${esc(e.title)}</h2><div class="acts"><a class="lnk" href="#admin/edit/${esc(e.id)}">Edit event</a><button class="lnk" id="csv">Export orders (CSV)</button><button class="lnk" id="csva">Export guest list (CSV)</button><button class="lnk" id="csvga">Gift Aid donations (CSV)</button></div></div>
    <div class="stats"><div><b>${s.orders}</b>Orders</div><div><b>${s.people||0}</b>Guests</div><div><b>${inN}</b>Checked in</div><div><b>${money(s.revenue)}</b>Takings (test)</div></div>
    <div class="field" style="max-width:420px"><label for="oq">Search orders and guests</label><input id="oq" type="search" value="${esc(oq)}"></div>
    <h3 style="font-size:26px;margin:20px 0 8px">Orders</h3>
    <div class="tbl"><table class="stack"><thead><tr><th>Ref</th><th>Buyer</th><th>Tickets</th><th>Date booked</th><th>Total</th></tr></thead><tbody>
    ${f.length?f.map(o=>`<tr><td><b>${esc(o.ref)}</b><br><span class="small muted">${esc(sess(o.sessionId))}</span></td><td>${esc(o.buyer.name)}<br><span class="small">${esc(o.buyer.email)}</span></td><td>${o.items.map(i=>esc(i.qty+' × '+i.name)).join('<br>')}${o.addons.map(i=>'<br>'+esc(i.qty+' × '+i.name)).join('')}${o.code?'<br><span class="small muted">Code '+esc(o.code)+'</span>':''}</td><td>${esc(fmtD(new Date(o.createdAt)))}</td><td class="n">${money2(o.total)}${o.donation?'<br><span class="small muted">incl. '+money2(o.donation)+' '+esc(o.donationFreq==='monthly'?'monthly ':'')+'donation to '+esc(o.donationAppeal||'appeal')+(o.giftAid?' · Gift Aid':'')+'</span>':''}</td></tr>`).join(''):'<tr><td colspan="5"><p class="empty">No orders yet.</p></td></tr>'}
    </tbody></table></div>
    <h3 style="font-size:26px;margin:28px 0 8px">Guest list and check-in</h3>
    <div class="tbl"><table class="stack"><thead><tr><th>Guest</th><th>Ticket</th><th>Answers</th><th>Order</th><th>Check-in</th></tr></thead><tbody>
    ${att.filter(x=>f.includes(x.o)).map(x=>`<tr><td>${esc(x.a.name)}</td><td>${esc(x.a.ticket)}</td><td class="small">${Object.entries(x.a.answers||{}).map(([k,v])=>{const q=(e.questions||[]).find(q=>q.id===k);return esc((q?q.label:k)+': '+(v===true?'Yes':v))}).join('<br>')}</td><td>${esc(x.o.ref)}</td><td><label class="check" style="margin:0"><input type="checkbox" data-ci="${esc(x.o.id)}" data-i="${x.i}" ${x.a.checkedIn?'checked':''}><span>${x.a.checkedIn?'In':'Not yet'}</span></label></td></tr>`).join('')||'<tr><td colspan="5"><p class="empty">Guests appear here once people book.</p></td></tr>'}
    </tbody></table></div>
    ${wl.length?`<h3 style="font-size:26px;margin:28px 0 8px">${modeOf(e)==='interest'?'Interest registrations':'Waitlist'}</h3><div class="tbl"><table class="stack"><thead><tr><th>Name</th><th>Email</th><th>${modeOf(e)==='interest'?'Phone':'Ticket'}</th><th>${modeOf(e)==='interest'?'Travel / notes':'Places'}</th><th>Joined</th></tr></thead><tbody>${wl.map(w=>`<tr><td>${esc(w.name)}</td><td>${esc(w.email)}</td><td>${esc(w.type==='interest'?(w.phone||''):w.ticket)}</td><td>${w.type==='interest'?esc([w.when,w.message].filter(Boolean).join(' · ')):(+w.qty||1)}</td><td>${esc(fmtD(new Date(w.at)))}</td></tr>`).join('')}</tbody></table></div>`:''}
  </div></section>`;
  const q=$('#oq');q.oninput=()=>{oq=q.value;const p=q.selectionStart;renderOrders(e);const n=$('#oq');n.focus();try{n.setSelectionRange(p,p)}catch(x){}};
  app.querySelectorAll('[data-ci]').forEach(c=>c.onchange=async()=>{const o=structuredClone(allOrders.find(x=>x.id===c.dataset.ci));o.attendees[+c.dataset.i].checkedIn=c.checked;try{await updateOrder(o);if(preview)renderOrders(e)}catch(x){alertMsg('Could not update check-in');c.checked=!c.checked}});
  const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  {const b=$('#csvga');if(b)b.onclick=()=>{const rows=allOrders.filter(o=>o.eventId===e.id&&o.giftAid&&((+o.donation||0)+(+o.coverDonation||0))>0&&o.status!=='refunded');const nm=s=>{const p=String(s||'').trim().split(/\s+/);return [p[0]||'',p.slice(1).join(' ')]};saveFile(e.id+'-gift-aid.csv',[['Ref','Donation date','First name','Last name','Home address','Postcode','Appeal','One-off or monthly','Donation £','Gift Aid £'].map(cell).join(','),...rows.map(o=>{const [f,l]=nm(o.buyer.name);return [o.ref,o.createdAt.slice(0,10),f,l,o.giftAidAddress||'',o.giftAidPostcode||'',o.donationAppeal||'Event costs',o.donationFreq||'one-off',((+o.donation||0)+(+o.coverDonation||0)).toFixed(2),(((+o.donation||0)+(+o.coverDonation||0))*.25).toFixed(2)].map(cell).join(',')})].join('\n'),'text/csv')}}
  $('#csv').onclick=()=>saveFile(e.id+'-orders.csv',[['Ref','Date','Session','Buyer','Email','Phone','Items','Add-ons','Code','Discount','Fee','Towards event costs','Donation','Donation appeal','One-off or monthly','Gift Aid','Total','Status'].map(cell).join(','),...os.map(o=>[o.ref,o.createdAt,sess(o.sessionId),o.buyer.name,o.buyer.email,o.buyer.phone,o.items.map(i=>i.qty+'x '+i.name).join('; '),o.addons.map(i=>i.qty+'x '+i.name).join('; '),o.code,o.discount,o.fee,o.coverDonation||0,o.donation,o.donationAppeal||'',o.donationFreq||'',o.giftAid?'Yes':'No',o.total,o.status].map(cell).join(','))].join('\n'),'text/csv');
  $('#csva').onclick=()=>saveFile(e.id+'-guests.csv',[['Guest','Ticket','Order','Buyer email','Checked in',...(e.questions||[]).map(q=>q.label)].map(cell).join(','),...att.map(x=>[x.a.name,x.a.ticket,x.o.ref,x.o.buyer.email,x.a.checkedIn?'Yes':'No',...(e.questions||[]).map(q=>q.scope==='attendee'?(x.a.answers||{})[q.id]:(x.o.answers||{})[q.id])].map(cell).join(','))].join('\n'),'text/csv');
}

addEventListener('claude:export',ev=>{try{ev.detail.setRows('#mse-app',events.filter(visible).map(e=>({Event:e.title,Date:firstStart(e)?fmtD(firstStart(e)):'',Venue:venueLine(e),Price:priceFrom(e),Status:isPast(e)?'Ended':e.status})))}catch(x){}});
/* motion: one entrance for the poster head, then only motion that answers the visitor's actions */
let _firstList=true,_lastStep=null,_lastTotal=null,_lastQty={};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
{const _rl=renderList;renderList=function(){_rl.apply(this,arguments);const mx=document.querySelector('#mse-app .mx');if(mx&&_firstList&&!calm())mx.classList.add('anim');_firstList=false}}
{const _re=renderEvent;renderEvent=function(){_lastStep=null;_lastTotal=null;_lastQty={};_re.apply(this,arguments);const mx=document.querySelector('#mse-app .mx');if(mx&&!calm())mx.classList.add('anim')}}
{const _rp=renderPanel;renderPanel=function(e){_rp(e);if(!sel)return;const pb=document.querySelector('#panel .pb');if(pb&&_lastStep!==null&&sel.step!==_lastStep)pb.classList.add('stepin');
  const tot=document.querySelector('#panel .sum .tot');const t=sel.step<4?calc(e).total:null;if(tot&&_lastTotal!==null&&t!==_lastTotal&&sel.step===_lastStep)tot.classList.add('bump');_lastTotal=t;
  document.querySelectorAll('#panel .qty').forEach(q=>{const b=q.querySelector('button');const id=b&&b.dataset.k+b.dataset.id;const v=q.querySelector('output').textContent;if(id&&_lastQty[id]!==undefined&&_lastQty[id]!==v)q.querySelector('output').classList.add('tick');if(id)_lastQty[id]=v});
  _lastStep=sel.step}}
/* small-screen tables: label each cell with its column heading */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.mse-root .stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document.documentElement,{childList:true,subtree:true});
function mbarUpdate(e){let m=$('#mbar');const tk=e&&modeOf(e)!=='campaign'&&!isPast(e)&&e.status!=='cancelled'&&location.hash.startsWith('#event-')&&!(sel&&sel.step>1)&&!(sel&&sel.interestDone);
  if(!tk){if(m)m.remove();return}
  if(!m){m=document.createElement('div');m.id='mbar';m.className='mbar';m.setAttribute('role','region');m.setAttribute('aria-label','Booking');(document.querySelector('.mse-root')||document.body).appendChild(m);
    const io=new IntersectionObserver(es=>es.forEach(x=>m.classList.toggle('show',!x.isIntersecting&&x.boundingClientRect.top>0)),{threshold:0});const p=$('#panel');if(p)io.observe(p)}
  const intr=modeOf(e)==='interest';const c=intr||!sel?null:calc(e);
  m.innerHTML=`<div><b>${c&&c.count?esc(c.count+' ticket'+(c.count>1?'s':'')+', '+money2(c.total)):esc(priceFrom(e))}</b><small>${esc(e.title)}</small></div><button class="btn" type="button">${intr?'Express interest':c&&c.count?'Continue':'Book tickets'}</button>`;
  m.querySelector('button').onclick=()=>{$('#panel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}}
{const _rp2=renderPanel;renderPanel=function(e){_rp2(e);mbarUpdate(e)}}
{const _r2=render;render=function(){_r2.apply(this,arguments);if(!location.hash.startsWith('#event-')){const m=$('#mbar');if(m)m.remove()}}}
boot();
}

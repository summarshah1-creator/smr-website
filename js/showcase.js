/* App showcase: one phone, one clip at a time. If the phone refuses to autoplay
   (Low Power Mode, reduced motion, data saver) a play button appears so it never looks stuck. */
(()=>{
const SHOW=[
 {id:'snw',name:'Smash N Wings',type:'Takeaway ordering app',ac:'#ffc21a',bg:'#1b0a38',clips:[
  ['Build your box','Customers pick a box and fill it their way. Bigger orders, less hassle at the counter.'],
  ['Watch it fill up','Burger, wings, flavour and fries drop into the box as they choose. Ordering feels like a game.'],
  ['Spin to win','A weekly spin with real prizes gives customers a reason to open the app every week.'],
  ['Feedback that pays','A one-minute survey with 10% off as a thank-you. You hear the truth, and they come back.']]},
 {id:'chunk',name:'Chunk',type:'Cookie shop app',ac:'#c8843a',bg:'#442814',clips:[
  ['3D cookie carousel','Swipe to spin the cookies. Products look as good on screen as they do in the shop.'],
  ['Build a box, or Surprise me','Tap cookies straight into the box, or let the app fill it. Quick for regulars, fun for new customers.'],
  ['Gift wrap with a tag','The lid closes, the ribbon goes on and their message goes on the tag. An easy £2 extra on every gift.'],
  ['Gift cards','Sell gift cards by email, collection or delivery. Money in now, new customers later.']]},
 {id:'allure',name:'Allure Club',type:'Café loyalty app',ac:'#b8862f',bg:'#2b2416',clips:[
  ['New item alerts','Launch a new drink and every member sees it first, right on the home screen.'],
  ['Join the club','Customers sign up in seconds and get their own Allure card with their name on it.'],
  ['Stamp card & member QR','They show their QR at the till, stamps go on automatically and rewards are ready to use.']]},
 {id:'kaya',name:'Kaya Lounge',type:'Shisha lounge & live sport',ac:'#d4af37',bg:'#0f0d09',clips:[
  ['Live sport on the big screens','Every fight night and big match, with the club badges and kick-off times, so fans know exactly when to come down.'],
  ['The full menu','Food, drinks and shisha laid out beautifully, so guests know what they want before they arrive.'],
  ['Reviews & finding you','Google reviews build trust, and directions and opening hours get people through the door.']]}
];
const root=document.getElementById('sc');if(!root)return;
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const pick=root.querySelector('.sc-pick'),ph=root.querySelector('.phone'),V=ph.querySelector('video'),P=ph.querySelector('.pst'),bars=ph.querySelector('.bars'),cap=root.querySelector('.sc-cap'),play=ph.querySelector('.play');
let a=0,c=0,visible=false,started=false,tapToPlay=RM.matches,stallT=0;
const src=(i,ext,pre='')=>`assets/apps/vid/${pre}${SHOW[a].id}${i+1}.${ext}`;
pick.innerHTML=SHOW.map((s,i)=>`<button role="tab" aria-selected="${i===0}" aria-controls="scPhone" style="--ac:${s.ac}" data-i="${i}"><img src="assets/apps/icons/${s.id}.webp" alt="" width="40" height="40"><span><b>${s.name}</b><small>${s.type}</small></span></button>`).join('');
function renderBars(){bars.innerHTML=SHOW[a].clips.map((_,i)=>`<i style="--p:${i<c?1:0}"></i>`).join('')}
function setCap(){const k=SHOW[a].clips[c];cap.classList.add('swap');setTimeout(()=>{cap.innerHTML=`<h3>${k[0]}</h3><p>${k[1]}</p>`;cap.classList.remove('swap')},RM.matches?0:220)}
function needsTap(on){ph.classList.toggle('needs-tap',on);ph.classList.toggle('poster',on);play.tabIndex=on?0:-1}
function load(){clearTimeout(stallT);const s=SHOW[a];root.style.setProperty('--ac',s.ac);ph.style.setProperty('--sbg',s.bg);
  renderBars();setCap();P.src=src(c,'webp','p-');ph.classList.add('poster');
  V.src=src(c,'mp4');V.load();if(visible&&!tapToPlay)tryPlay();else if(tapToPlay)needsTap(true)}
function tryPlay(){const pr=V.play();
  if(pr&&pr.catch)pr.then(()=>{started=true;needsTap(false);ph.classList.remove('poster')}).catch(()=>{tapToPlay=true;needsTap(true)});
  clearTimeout(stallT);stallT=setTimeout(()=>{if(V.paused||V.currentTime===0){tapToPlay=true;needsTap(true)}},2600)}
V.addEventListener('playing',()=>{clearTimeout(stallT);ph.classList.remove('poster');needsTap(false)});
V.addEventListener('timeupdate',()=>{const i=bars.children[c];if(i&&V.duration)i.style.setProperty('--p',V.currentTime/V.duration)});
V.addEventListener('ended',()=>next(1));
function next(d){c+=d;if(c>=SHOW[a].clips.length){sel((a+1)%SHOW.length);return}if(c<0){c=0}load()}
function sel(i){a=i;c=0;pick.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-selected',j===i));load()}
pick.addEventListener('click',e=>{const b=e.target.closest('button');if(b){tapToPlay=RM.matches&&!started?true:tapToPlay;sel(+b.dataset.i)}});
play.addEventListener('click',()=>{tapToPlay=false;needsTap(false);V.play().then(()=>{started=true}).catch(()=>needsTap(true))});
root.querySelector('[data-sc=prev]').addEventListener('click',()=>next(-1));
root.querySelector('[data-sc=next]').addEventListener('click',()=>next(1));
/* swipe on the phone */
let sx=0;ph.addEventListener('pointerdown',e=>{sx=e.clientX});ph.addEventListener('pointerup',e=>{const dx=e.clientX-sx;if(Math.abs(dx)>40)next(dx<0?1:-1)});
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){if(!tapToPlay)tryPlay()}else V.pause()},{threshold:.35}).observe(ph);
document.addEventListener('visibilitychange',()=>{if(document.hidden)V.pause();else if(visible&&!tapToPlay)tryPlay()});
load();
})();

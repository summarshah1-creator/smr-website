/* SMR Studios redesign preview: shared behaviour */
(()=>{
const CONTACT={whatsapp:'447931814538',phoneDisplay:'07931 814538',phoneTel:'+447931814538',email:'summar@smrgraphics.co.uk'};
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

/* no zoom (owner rule for the main site) */
document.addEventListener('gesturestart',e=>e.preventDefault());
let lastT=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lastT<300&&!e.target.closest('input,textarea,select'))e.preventDefault();lastT=n},{passive:false});
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['+','-','=','0'].includes(e.key))e.preventDefault()});

/* page transitions: native cross-document view transitions where supported, a quick fade otherwise */
const hasVT='onpagereveal' in window||!!document.startViewTransition&&CSS.supports('view-transition-name: a');
if(!hasVT)document.body.classList.add('no-vt');
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||hasVT||RM.matches)return;
  const u=new URL(a.href,location.href);
  if(a.target==='_blank'||u.origin!==location.origin||u.pathname===location.pathname||e.metaKey||e.ctrlKey||e.shiftKey)return;
  e.preventDefault();document.body.classList.add('leaving');setTimeout(()=>location.href=a.href,200);
});
addEventListener('pageshow',e=>{if(e.persisted)document.body.classList.remove('leaving')});

/* header border once scrolled */
const hdr=$('.hdr');const onS=()=>hdr&&hdr.classList.toggle('stuck',scrollY>8);addEventListener('scroll',onS,{passive:true});onS();

/* images ease in once loaded (they're never hidden behind scroll) */
$$('img.fi').forEach(i=>{const d=()=>i.classList.add('ld');if(i.complete&&i.naturalWidth)d();else{i.addEventListener('load',d);i.addEventListener('error',d)}});

/* WhatsApp */
function openWA(text){const u='https://wa.me/'+CONTACT.whatsapp+(text?'?text='+encodeURIComponent(text):'');const w=window.open(u,'_blank','noopener');if(!w)location.href=u}
window.SMR={openWA};
document.querySelectorAll('[data-y]').forEach(e=>e.textContent=new Date().getFullYear());
document.addEventListener('click',e=>{
  const w=e.target.closest('[data-wa]');if(w){e.preventDefault();openWA(w.dataset.wa||'Hi SMR Studios! 👋 ')}
  const q=e.target.closest('[data-ask]');if(q){e.preventDefault();const f=$('form.ask');if(!f)return;
    if(q.dataset.ask){const s=f.querySelector('select');[...s.options].forEach(o=>{if(o.text===q.dataset.ask)s.value=o.value})}
    $('#ask').scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'start'});setTimeout(()=>f.querySelector('input').focus({preventScroll:true}),RM.matches?0:650)}
});

/* enquiry form: validates, then opens WhatsApp with the details filled in */
$$('form.ask').forEach(f=>{
  const sent=f.parentElement.querySelector('.sent');
  f.addEventListener('submit',e=>{e.preventDefault();
    const n=f.elements.n,fld=n.closest('.fld');
    if(!n.value.trim()){fld.classList.remove('bad');void fld.offsetWidth;fld.classList.add('bad');n.focus();return}
    fld.classList.remove('bad');
    const d=new FormData(f);
    openWA(`Hi ${f.dataset.brand||'SMR Studios'}! I'm ${d.get('n').trim()}${d.get('biz')?' from '+d.get('biz').trim():''}.\nI'm interested in: ${d.get('s')}\n${(d.get('m')||'').trim()}`);
    sent&&sent.classList.add('on');
  });
  f.elements.n.addEventListener('input',()=>f.elements.n.closest('.fld').classList.remove('bad'));
});

/* tabs with a sliding pill and cross-faded panels */
$$('.tabs').forEach(t=>{
  const bs=$$('button',t),pill=$('.pill',t);
  function sel(b,focus){bs.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;const p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on});
    pill.style.width=b.offsetWidth+'px';pill.style.transform=`translateX(${b.offsetLeft}px)`;if(focus)b.focus();
    const st=document.getElementById(b.getAttribute('aria-controls'))?.parentElement;if(st&&st.classList.contains('tstage')){const p=document.getElementById(b.getAttribute('aria-controls'));st.style.minHeight=p.offsetHeight+'px'}}
  bs.forEach((b,i)=>{b.addEventListener('click',()=>sel(b));b.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();sel(bs[(i+d+bs.length)%bs.length],true)}})});
  const init=()=>sel(bs.find(b=>b.getAttribute('aria-selected')==='true')||bs[0]);
  document.fonts?.ready.then(init);init();addEventListener('resize',init);
});

/* front/back flip */
$$('.flip').forEach(b=>b.addEventListener('click',()=>{const on=b.classList.toggle('on');b.setAttribute('aria-pressed',on)}));

/* project dialogs: the S-cut opens as the project comes in */
let lastOpener=null;
function openPJ(id,opener,push=true){const d=document.getElementById(id);if(!d)return;lastOpener=opener||document.activeElement;
  d.showModal();document.documentElement.style.overflow='hidden';
  $$('.cut',d).forEach(c=>c.classList.remove('open'));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{d.classList.add('shown');$$('.cut',d).forEach(c=>c.classList.add('open'))}));
  if(push)history.pushState({pj:id},'','#'+id.replace(/^pj-/,''));else history.replaceState({pj:id,base:1},'');
}
function closePJ(d,fromPop){if(!d.open||d.classList.contains('closing'))return;
  d.classList.add('closing');d.classList.remove('shown');
  setTimeout(()=>{d.close();d.classList.remove('closing');document.documentElement.style.overflow='';lastOpener&&lastOpener.focus({preventScroll:true})},RM.matches?0:320);
  if(!fromPop&&history.state&&history.state.pj){if(history.state.base)history.replaceState(null,'',location.pathname);else history.back()}
}
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-pj]');if(o){e.preventDefault();openPJ(o.dataset.pj,o);return}
  const x=e.target.closest('.pj-x');if(x){closePJ(x.closest('dialog'));return}
  if(e.target.matches('dialog.pj')||e.target.matches('.pj-in'))closePJ(e.target.closest('dialog'));
});
$$('dialog.pj').forEach(d=>d.addEventListener('cancel',e=>{e.preventDefault();closePJ(d)}));
addEventListener('popstate',()=>{const d=$('dialog.pj[open]');if(d)closePJ(d,true)});
const h=location.hash.slice(1);if(h&&document.getElementById('pj-'+h))openPJ('pj-'+h,null,false);

/* touch: first tap on a featured shot opens its cut, like hover does on desktop */
/* (the whole shot is a link/button, so no tap is ever wasted) */

window.SMRui={openPJ,RM,$,$$};
})();

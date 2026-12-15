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
let hasVT='onpagereveal' in window||!!document.startViewTransition&&CSS.supports('view-transition-name: a');
try{if(sessionStorage.getItem('smr-novt')){hasVT=false;document.documentElement.classList.add('novt-test')}}catch(e){}
if(!hasVT)document.body.classList.add('no-vt');
document.addEventListener('click',e=>{
  if(e.defaultPrevented)return;const a=e.target.closest('a[href]');if(!a||hasVT||RM.matches)return;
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
/* header switcher: the slanted box slides to the page you pick, then the page changes.
   Hover, press or keyboard focus shows the outline of the box where it will go. */
const sw=$('.sw');
if(sw){const ind=$('.ind',sw),gh=$('.gh',sw),ga=$('i.a',ind),gb=$('i.b',ind);
  const box=a=>{const l=Math.max(5,a.offsetLeft-6),r=Math.min(sw.clientWidth-5,a.offsetLeft+a.offsetWidth+6);return [l,r-l]};
  const place=(el,a)=>{const [l,w]=box(a);el.style.width=w+'px';el.style.transform=`translateX(${l}px)`};
  const cur=()=>$('a[aria-current=page]',sw);
  const snap=()=>{const a=cur();sw.classList.add('noanim');if(a){ga.style.background=a.dataset.g;place(ind,a);ind.classList.add('on');sw.classList.remove('none')}else{ind.classList.remove('on');sw.classList.add('none')}
    void ind.offsetWidth;sw.classList.remove('noanim')};
  snap();document.fonts&&document.fonts.ready.then(snap);addEventListener('resize',snap);addEventListener('pageshow',snap);
  let busy=false;
  const ghost=a=>{if(!a||a===cur()||busy){gh.classList.remove('on');return}
    const was=gh.classList.contains('on');if(!was)sw.classList.add('noanim');gh.style.setProperty('--g',a.dataset.g);place(gh,a);void gh.offsetWidth;sw.classList.remove('noanim');gh.classList.add('on')};
  $$('a',sw).forEach(a=>{
    a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')ghost(a)});
    a.addEventListener('pointerdown',()=>ghost(a));
    a.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!busy)gh.classList.remove('on')});
    a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))ghost(a)});
    a.addEventListener('blur',()=>{if(!busy)gh.classList.remove('on')});
    a.addEventListener('click',e=>{if(a===cur()||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault();if(busy)return;busy=true;
      const from=cur();sw.classList.add('mv');$$('a',sw).forEach(x=>x.removeAttribute('aria-current'));a.setAttribute('aria-current','page');
      const go=()=>{if(hasVT||RM.matches){location.href=a.href;return}document.body.classList.add('leaving');setTimeout(()=>location.href=a.href,150)};
      if(RM.matches){go();return}
      if(!from){sw.classList.add('noanim');ga.style.background=a.dataset.g;place(ind,a);void ind.offsetWidth;sw.classList.remove('noanim','none');ind.classList.add('on');gh.classList.remove('on');setTimeout(go,280);return}
      gb.style.background=a.dataset.g;ind.classList.add('x');place(ind,a);gh.classList.remove('on');
      let done=false;const fin=ev=>{if(done||(ev&&ev.target!==ind))return;if(ev&&ev.propertyName!=='transform')return;done=true;go()};
      ind.addEventListener('transitionend',fin);setTimeout(()=>fin(),480)});
  });
}

/* commission calculator iframe grows to fit (the calculator posts its height) */
addEventListener('message',e=>{const f=document.getElementById('calcFrame');if(!f||e.source!==f.contentWindow||!e.data||!e.data.smrCalcHeight)return;const h=Math.ceil(e.data.smrCalcHeight)+4;if(Math.abs(f.offsetHeight-h)>2)f.style.height=h+'px'});

/* "What we do" filter: items fade out, the list closes up, the new ones fade in */
$$('[data-filter]').forEach(f=>{const list=document.getElementById(f.dataset.filter);if(!list)return;
  f.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;
    $$('.chip',f).forEach(x=>x.setAttribute('aria-pressed',x===b));const cat=b.dataset.cat,items=$$('li',list);
    items.forEach(li=>li.classList.add('out'));
    setTimeout(()=>{items.forEach(li=>{const show=cat==='all'||li.dataset.cat===cat;li.classList.toggle('gone',!show)});
      requestAnimationFrame(()=>items.forEach((li,i)=>{if(!li.classList.contains('gone')){li.style.transitionDelay=Math.min(i,12)*25+'ms';li.classList.remove('out')}}));
      setTimeout(()=>items.forEach(li=>li.style.transitionDelay=''),700)},RM.matches?0:260)});
});

/* Share a mock-up: uploads a JPEG, returns a view-only link (kept 30 days). Used by Mock-up Studio and "See it on your car". */
window.SMRShare={upload(canvas,kind,title){return new Promise((res,rej)=>{const m=1800,k=Math.min(1,m/Math.max(canvas.width,canvas.height));let c=canvas;
  if(k<1){c=document.createElement('canvas');c.width=Math.round(canvas.width*k);c.height=Math.round(canvas.height*k);c.getContext('2d').drawImage(canvas,0,0,c.width,c.height)}
  c.toBlob(b=>{if(!b)return rej();fetch('/share/api.php',{method:'POST',body:b,headers:{'Content-Type':'image/jpeg','X-Kind':kind,'X-Title':encodeURIComponent(title||'')}}).then(r=>r.json()).then(j=>j.ok?res(j.url):rej(j.error)).catch(()=>rej())},'image/jpeg',.87)})}};
window.openWA=openWA;window.CONTACT={whatsapp:CONTACT.whatsapp};

})();
/* in-page links land just under the sticky header */
(function(){const h=document.querySelector('.hdr');if(!h)return;const set=()=>document.documentElement.style.setProperty('--hdrh',(h.offsetHeight+12)+'px');set();addEventListener('resize',set)})();

/* floating WhatsApp: slides in after the first screen, away near the enquiry form and footer */
(function(){const f=document.querySelector('.wafab');if(!f)return;
  const hide=new Set();let past=false;
  const upd=()=>{const on=past&&hide.size===0&&!document.querySelector('dialog[open]');f.classList.toggle('on',on);f.tabIndex=on?0:-1};
  const io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?hide.add(e.target):hide.delete(e.target));upd()},{rootMargin:'0px 0px -10% 0px'});
  document.querySelectorAll('#ask,.ftr').forEach(el=>io.observe(el));
  const sc=()=>{const p=scrollY>innerHeight*.85;if(p!==past){past=p;upd()}};addEventListener('scroll',sc,{passive:true});sc();
  new MutationObserver(upd).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  f.addEventListener('click',e=>{e.preventDefault();const pg=f.dataset.wafab;(window.SMR&&SMR.openWA||(t=>open('https://wa.me/447931814538?text='+encodeURIComponent(t),'_blank')))('Hi SMR Studios! 👋 I was looking at '+pg+' on your website and wanted to ask about…')});
})();

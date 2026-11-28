/* ---------- Language picker (Google Translate) ----------
   Translates whatever is on the page, so new content is translated automatically.
   Needs the site to be live on its own web address; the preview sandbox blocks Google's script. */
(function(){
  const RTL=['ar','iw','ur','fa','ps','ckb','yi'];
  const box=document.querySelector('.lang'),btn=box.querySelector('.lang-btn'),menu=box.querySelector('.lang-menu'),note=box.querySelector('.lang-note');
  let gtState='idle',want=null,cur='en';
  const save=v=>{try{localStorage.setItem('smrLang',v);}catch(e){}};
  const saved=()=>{try{return localStorage.getItem('smrLang')||'en';}catch(e){return 'en';}};
  function mark(code){const b=menu.querySelector('[data-l="'+code+'"]')||menu.querySelector('[data-l="en"]');menu.querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',x===b));btn.querySelector('b').textContent=b.dataset.s;btn.querySelector('img').src='assets/flags/'+b.dataset.f+'.svg';}
  function setDir(code){document.documentElement.setAttribute('dir',RTL.includes(code)?'rtl':'ltr');document.documentElement.lang=code==='iw'?'he':code;}
  function open(o){btn.setAttribute('aria-expanded',o);note.hidden=true;if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'));const s=menu.querySelector('[aria-selected="true"]');if(s)s.scrollIntoView({block:'nearest'});}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},360)}}
  btn.addEventListener('click',e=>{e.stopPropagation();open(menu.hidden);});
  document.addEventListener('click',e=>{if(!box.contains(e.target)){open(false);note.hidden=true;}});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&btn.getAttribute('aria-expanded')==='true'){open(false);btn.focus();}});
  menu.addEventListener('keydown',e=>{const bs=[...menu.querySelectorAll('button')],i=bs.indexOf(document.activeElement);if(e.key==='ArrowDown'){e.preventDefault();(bs[i+1]||bs[0]).focus()}else if(e.key==='ArrowUp'){e.preventDefault();(bs[i-1]||bs[bs.length-1]).focus()}});
  function cookie(v){const c='googtrans='+v+';path=/';document.cookie=c;try{document.cookie=c+';domain=.'+location.hostname.replace(/^www\./,'');}catch(e){}}
  function combo(){return document.querySelector('#gt_el select.goog-te-combo');}
  function apply(code){const c=combo(); if(!c) return false; c.value=code==='en'?'':code; c.dispatchEvent(new Event('change')); return true;}
  function fail(){gtState='failed';note.textContent='Translation will switch on once the website is live on smrstudios.co.uk.';note.hidden=false;mark('en');setDir('en');cur='en';}
  function load(){
    if(gtState!=='idle') return; gtState='loading';
    window.__smrGT=function(){try{new google.translate.TranslateElement({pageLanguage:'en',autoDisplay:false,includedLanguages:[...menu.querySelectorAll('button')].map(b=>b.dataset.l).filter(x=>x!=='en').join(',')},'gt_el');}catch(e){return fail();}
      let n=0;(function wait(){if(combo()){gtState='ready';if(want)apply(want);}else if(++n<60)setTimeout(wait,100);else fail();})();};
    const sc=document.createElement('script');sc.src='https://translate.google.com/translate_a/element.js?cb=__smrGT';sc.async=true;sc.onerror=fail;document.head.appendChild(sc);
    setTimeout(()=>{if(gtState==='loading')fail();},8000);
  }
  function choose(code,quiet){
    open(false); if(code===cur&&!quiet) return; cur=code; mark(code); setDir(code); save(code);
    if(code==='en'){cookie('/en/en'); if(gtState==='ready'||document.documentElement.className.includes('translated')) location.reload(); return;}
    cookie('/en/'+code); want=code;
    if(gtState==='ready') apply(code); else if(gtState==='failed') fail(); else load();
  }
  menu.addEventListener('click',e=>{const b=e.target.closest('button[data-l]');if(b)choose(b.dataset.l);});
  window.SMRLang=choose;
  const s=saved(); if(s&&s!=='en') choose(s,true); else mark('en');
})();

(function(){
  var KEY='smrA11y',H=document.documentElement,P=document.getElementById('axPanel'),B=document.getElementById('axBtn');
  var S={}; try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(_){S={};}
  var SIZES=[90,100,112,125,140,160],tint=null,ruler=null,mT=null,mB=null,y=innerHeight/2;
  function msg(t){var m=document.getElementById('axMsg');if(!m)return;m.querySelector('span').textContent=t;m.classList.add('on');clearTimeout(msg.t);msg.t=setTimeout(function(){m.classList.remove('on')},5000);}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}}
  function apply(){
    ['dys','space','links','hc','grey','still','cursor','read','ruler','mask'].forEach(function(k){H.classList.toggle('ax-'+(k==='read'?'read-on':k),!!S[k]);var b=P.querySelector('[data-ax="'+k+'"]');if(b)b.setAttribute('aria-pressed',S[k]?'true':'false');});
    var sz=SIZES.indexOf(S.size||100);if(sz<0)sz=1;H.style.fontSize=(S.size&&S.size!==100)?(S.size+'%'):'';document.getElementById('axSizeOut').textContent=(S.size||100)+'%';
    if(S.tint){if(!tint){tint=document.createElement('div');tint.className='ax-tint';document.body.appendChild(tint);}tint.style.background=S.tint;}else if(tint){tint.remove();tint=null;}
    P.querySelectorAll('[data-axtint]').forEach(function(b){b.setAttribute('aria-pressed',(b.dataset.axtint||'')===(S.tint||'')?'true':'false');});
    if(S.ruler&&!ruler){ruler=document.createElement('div');ruler.className='ax-rl';document.body.appendChild(ruler);}else if(!S.ruler&&ruler){ruler.remove();ruler=null;}
    if(S.mask&&!mT){mT=document.createElement('div');mB=document.createElement('div');mT.className=mB.className='ax-mk';document.body.append(mT,mB);}else if(!S.mask&&mT){mT.remove();mB.remove();mT=mB=null;}
    place();
    document.querySelectorAll('video').forEach(function(v){if(S.still){v.pause();}});
    if(!S.read)stopSpeak();
  }
  function place(){if(ruler)ruler.style.top=y+'px';if(mT){mT.style.top='0';mT.style.height=Math.max(0,y-40)+'px';mB.style.top=(y+40)+'px';mB.style.bottom='0';}}
  addEventListener('pointermove',function(e){if(ruler||mT){y=e.clientY;place();}},{passive:true});
  addEventListener('touchmove',function(e){if((ruler||mT)&&e.touches[0]){y=e.touches[0].clientY;place();}},{passive:true});
  /* reading aloud (built into the browser, nothing is sent anywhere) */
  var cur=null;
  function stopSpeak(){try{speechSynthesis.cancel();}catch(_){} if(cur){cur.classList.remove('ax-speaking');cur=null;}}
  function voice(){var v=(speechSynthesis.getVoices()||[]);return v.find(function(x){return /en-GB/i.test(x.lang);})||v.find(function(x){return /^en/i.test(x.lang);})||null;}
  function speak(texts,els){
    if(!('speechSynthesis' in window)){msg('Reading aloud is not supported in this browser.');return;}
    stopSpeak();var i=0;
    (function next(){if(i>=texts.length){stopSpeak();return;}
      var u=new SpeechSynthesisUtterance(texts[i]);var v=voice();if(v)u.voice=v;u.lang=(v&&v.lang)||'en-GB';u.rate=.95;
      if(cur)cur.classList.remove('ax-speaking');cur=els[i]||null;if(cur){cur.classList.add('ax-speaking');cur.scrollIntoView({block:'center',behavior:S.still?'auto':'smooth'});}
      u.onend=function(){i++;next();};u.onerror=function(){stopSpeak();};speechSynthesis.speak(u);})();
  }
  document.addEventListener('click',function(e){
    if(!S.read||e.target.closest('.ax-p,.ax-open,a,button,input,select,textarea,label'))return;
    var el=e.target.closest('p,li,h1,h2,h3,h4,blockquote,figcaption,.lead');if(!el)return;
    var t=(el.innerText||'').trim();if(t){speak([t],[el]);}
  });
  document.getElementById('axReadPage').addEventListener('click',function(){
    var pg=document.querySelector('main')||document.body;
    var els=[].slice.call(pg.querySelectorAll('h1,h2,h3,h4,p,li,blockquote')).filter(function(el){return el.offsetParent!==null&&!el.closest('.ax-p,nav,footer,[aria-hidden=true]')&&(el.innerText||'').trim().length>2&&!el.querySelector('p,li');});
    if(!els.length){msg('Nothing to read on this page.');return;}speak(els.map(function(e){return e.innerText.trim();}),els);close();
  });
  /* panel */
  var tmr=null;
  function open(){clearTimeout(tmr);P.hidden=false;B.setAttribute('aria-expanded','true');requestAnimationFrame(function(){requestAnimationFrame(function(){P.classList.add('open');});});setTimeout(function(){var f=P.querySelector('button');if(f)f.focus({preventScroll:true});},60);}
  function close(){P.classList.remove('open');B.setAttribute('aria-expanded','false');clearTimeout(tmr);tmr=setTimeout(function(){if(!P.classList.contains('open'))P.hidden=true;},S.still?0:260);}
  B.addEventListener('click',function(){P.classList.contains('open')?close():open();});
  P.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.dataset.axclose!==undefined){close();B.focus();return;}
    if(b.dataset.ax){var k=b.dataset.ax;S[k]=!S[k];if(k==='ruler'&&S.ruler)S.mask=false;if(k==='mask'&&S.mask)S.ruler=false;}
    else if(b.dataset.axsize){var i=SIZES.indexOf(S.size||100);i=Math.max(0,Math.min(SIZES.length-1,(i<0?1:i)+(+b.dataset.axsize)));S.size=SIZES[i];}
    else if(b.dataset.axtint!==undefined){S.tint=b.dataset.axtint||'';}
    else if(b.id==='axReset'){S={};stopSpeak();}
    else return;
    save();apply();
  });
  addEventListener('keydown',function(e){if(e.key==='Escape'){if(P.classList.contains('open')){close();B.focus();}stopSpeak();}});
  document.addEventListener('click',function(e){if(P.classList.contains('open')&&!e.target.closest('.ax-p,.ax-open,[data-a11y-open]'))close();});
  document.querySelectorAll('[data-a11y-open]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();open();});});
  if(S.still)H.classList.add('ax-still');
  apply();
  if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=function(){};
})();

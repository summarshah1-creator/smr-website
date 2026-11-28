/* SMR Plates: plate builder, styles grid, reg search (same logic as the live site) */
(()=>{
const openWA=window.openWA;
const ICONS={"arrow": "<path d=\"M5 12h14M13 6l6 6-6 6\"/>", "bolt": "<path d=\"M13 2L4 14h7l-1 8 9-12h-7z\"/>", "insta": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><circle cx=\"17.5\" cy=\"6.5\" r=\".8\" fill=\"currentColor\"/>", "pound": "<path d=\"M17 20H7c2-1.5 2.5-3.5 2.5-6V8.5A4 4 0 0 1 17 7M6.5 13H14\"/>", "star": "<path d=\"M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z\"/>", "wa": "<path fill=\"currentColor\" stroke=\"none\" d=\"M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z\"/>"};
document.querySelectorAll("svg[data-i]").forEach(s=>{const k=s.dataset.i;if(!ICONS[k])return;s.setAttribute("viewBox","0 0 24 24");s.setAttribute("fill","none");s.setAttribute("stroke","currentColor");s.setAttribute("stroke-width","2");s.setAttribute("stroke-linecap","round");s.setAttribute("stroke-linejoin","round");s.innerHTML=ICONS[k]});
/* ---- Plates ---- */
document.body.insertAdjacentHTML('afterbegin',PLATE.DEFS);
const OPTS={
  letters:[['standard','Standard','Flat printed letters, the classic finish.'],['gel3d','3D Gel','Slightly raised, rounded letters with a glossy gel finish.'],['4d','4D','Laser-cut acrylic letters, raised with a flat face and crisp edges.'],['4dgel','4D Gel','Raised even higher, with rounded edges and a deep gloss.'],['bevel','Bevelled','Raised letters with a diamond-cut, faceted face.']],
  shape:[['standard','Standard','Regular full-size plate.'],['short','Short','Cut down to fit your reg.'],['hex','Hex','Six-sided plate with pointed ends.'],['oversize','Oversized','Same width, taller plate.'],['moto','Motorcycle','Two-line rear plate for bikes.']],
  extras:[['tint','Tint','Smoked tint on the base plate.'],['border','Border','Thin black border inside the edge.']],
  need:[['set','Full set'],['front','Front only'],['rear','Rear only']],
  use:[['road','Road legal'],['show','Show plate']]
};
/* Road legal vs show plates. Anything in SHOW_ONLY can only be sold as a show plate
   (tinted plates are illegal on the road; hex and bevelled-face letters are sold as show plates).
   3D gel, 4D and 4D gel are made road legal to BS AU 145e. Change these lists if the rules change. */
const SHOW_ONLY={extras:['tint'],shape:['hex'],letters:['bevel']};
function forcedShow(o){o=o||P;
  if(SHOW_ONLY.extras.some(x=>o[x]))return 'Tint';
  if(SHOW_ONLY.shape.includes(o.shape))return 'A hex plate';
  if(SHOW_ONLY.letters.includes(o.letters))return 'Bevelled lettering';
  return ''}
function isShow(o){return (P.use==='show')||!!forcedShow(o)}
const MOTO_LETTERS=['standard','gel3d'];
const P={text:'SMR 1',letters:'4d',shape:'standard',side:'rear',tint:false,border:false,need:'set',use:'road'};
const regIn=document.getElementById('regIn'),wrapEl=document.getElementById('plateWrap'),sideSeg=document.getElementById('sideSeg'),ruleNote=document.getElementById('ruleNote');
const lbl=(k,v)=>OPTS[k].find(o=>o[0]===v)[1];
/* What we can make: hex = no border; motorcycle = Standard or 3D Gel letters only, no tint, rear only */
function allowed(k,v){
  if(k==='letters'&&P.shape==='moto') return MOTO_LETTERS.includes(v);
  if(k==='extras'&&v==='tint'&&P.shape==='moto') return false;
  if(k==='extras'&&v==='border'&&P.shape==='hex') return false;
  if(k==='need'&&P.shape==='moto') return v==='rear';
  if(k==='use'&&v==='road') return !forcedShow();
  return true;
}
function choose(k,v){
  if(k==='extras'){ if(allowed(k,v)) P[v]=!P[v]; }
  else {
    P[k]=v;
    if(k==='letters'&&P.shape==='moto'&&!MOTO_LETTERS.includes(v)) P.shape='standard';
    if(k==='need'&&v!=='set') P.side=v;
  }
  if(P.shape==='moto'){ if(!MOTO_LETTERS.includes(P.letters)) P.letters='gel3d'; P.tint=false; P.need='rear'; P.side='rear'; }
  if(P.shape==='hex') P.border=false;
  if(P.shape!=='moto'&&k==='shape'&&P.need==='rear'&&P._wasMoto) P.need='set';
  P._wasMoto=P.shape==='moto';
  drawPlate();
}
var drawPlate=function(){
  P.text=regIn.value||'SMR 1';
  wrapEl.className='plate-wrap'+(P.shape==='moto'?' moto':P.shape==='oversize'?' over':P.shape==='short'?' short':'');
  wrapEl.innerHTML=PLATE.render(P);
  if(P.shape==='short'){const vb=wrapEl.querySelector('svg').viewBox.baseVal;wrapEl.style.setProperty('--sw',Math.min(100,vb.width/548*100)+'%')}
  sideSeg.style.visibility=P.shape==='moto'?'hidden':'visible';
  sideSeg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.side===P.side));
  document.querySelectorAll('[data-opt] button').forEach(b=>{const k=b.parentNode.dataset.opt,v=b.dataset.v;b.classList.toggle('on',k==='extras'?!!P[v]:P[k]===v);b.disabled=!allowed(k,v)});
  document.querySelectorAll('.type[data-k]').forEach(t=>{const k=t.dataset.k;t.classList.toggle('sel',k==='extras'?!!P[t.dataset.v]:P[k]===t.dataset.v)});
  const fs=forcedShow(),sh=isShow(),ub=document.getElementById('useBadge');
  ub.className='use-badge '+(sh?'show':'road');
  ub.innerHTML='<i></i><span>'+(sh?'<b>Show plates</b>: for display and off-road use only, not for UK roads.'+(fs?' '+fs+' is only available as a show plate.':''):'<b>Road-legal plates</b> (BS AU 145e).')+'</span>';
  document.querySelectorAll('[data-opt="use"] button').forEach(b=>b.classList.toggle('on',b.dataset.v===(sh?'show':'road')));
  ruleNote.textContent=P.shape==='moto'?'Motorcycle plates come in Standard or 3D Gel letters, rear only, with no tint.':P.shape==='hex'?'Hex plates come without a border.':'';
}
document.querySelectorAll('[data-opt]').forEach(row=>{const k=row.dataset.opt;row.innerHTML=OPTS[k].map(([v,t])=>`<button data-v="${v}">${k==='extras'?'<span class="tick"></span>':''}${t}</button>`).join('');
  row.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;choose(k,b.dataset.v);b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})})});
['letters','shape','extras'].forEach(k=>{
  document.getElementById('tg-'+k).innerHTML=OPTS[k].map(([v,t,d],n)=>{
    const o={text:k==='shape'&&v==='moto'?'SM12 RAB':'SMR 1',letters:k==='letters'?v:(v==='moto'?'gel3d':'4dgel'),shape:k==='shape'?v:'standard',side:'rear',tint:v==='tint',border:v==='border'};
    return `<div class="type rv ${n%3?'d'+(n%3):''}" data-k="${k}" data-v="${v}"><div class="mini">${PLATE.render(o)}</div><h3>${t}</h3><p>${d}</p></div>`}).join('');
  document.getElementById('tg-'+k).addEventListener('click',e=>{const t=e.target.closest('.type');if(!t)return;
    if(k==='extras'&&!allowed(k,t.dataset.v)){P.shape='standard'}
    choose(k,t.dataset.v);document.querySelector('.builder').scrollIntoView({behavior:'smooth',block:'center'})});
});
document.querySelectorAll('.type .mini .plate-svg').forEach(s=>{if(s.viewBox.baseVal.width<300)s.style.maxHeight='86px'});
sideSeg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;P.side=b.dataset.side;drawPlate()});
let regT;regIn.addEventListener('input',()=>{regIn.value=regIn.value.toUpperCase().replace(/[^A-Z0-9 ]/g,'');clearTimeout(regT);regT=setTimeout(drawPlate,120)});
document.getElementById('orderPlate').addEventListener('click',e=>{e.preventDefault();
  const ex=['tint','border'].filter(x=>P[x]).map(x=>lbl('extras',x));
  const need=P.shape==='moto'?'Rear plate (motorcycle)':P.need==='set'?'Full set (front + rear)':P.need==='front'?'Front plate only':'Rear plate only';
  openWA(`Hi SMR Plates! I'm interested in getting these plates made:\n\nReg: ${(regIn.value||'').toUpperCase()}\nType: ${isShow()?'SHOW PLATES (not road legal)':'Road-legal plates'}\nLetters: ${lbl('letters',P.letters)}\nPlate: ${lbl('shape',P.shape)}\nExtras: ${ex.join(', ')||'None'}\nI need: ${need}`)});
/* move your phone and the plate tilts with it (and the letters' shine moves) */
;(function(){const st=document.querySelector('.plate-stage');if(!st||!window.DeviceOrientationEvent||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  if(!matchMedia('(pointer:coarse)').matches)return;
  let base=null,cur=[0,0],tgt=[0,0],raf=0,vis=true,lastAz=null,on=false;
  const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(st);
  const frame=()=>{raf=0;cur[0]+=(tgt[0]-cur[0])*.25;cur[1]+=(tgt[1]-cur[1])*.25;
    st.style.setProperty('--tx',(12+cur[0]).toFixed(2)+'deg');st.style.setProperty('--ty',(-9+cur[1]).toFixed(2)+'deg');st.style.setProperty('--sx',(cur[1]*3.2).toFixed(1)+'%');
    const az=Math.round(235+cur[1]*2.6);if(lastAz===null||Math.abs(az-lastAz)>=3){lastAz=az;document.querySelectorAll('filter[id^=pf-] feDistantLight').forEach(l=>l.setAttribute('azimuth',az))}
    if(Math.abs(tgt[0]-cur[0])>.05||Math.abs(tgt[1]-cur[1])>.05)raf=requestAnimationFrame(frame)};
  const onOri=e=>{if(e.beta==null||!vis)return;if(!on){on=true;st.classList.add('tilt')}
    const o=(screen.orientation&&screen.orientation.angle)||window.orientation||0;let b=e.beta,g=e.gamma;if(o===90){[b,g]=[-g,b]}else if(o===-90||o===270){[b,g]=[g,-b]}
    if(!base)base=[b,g];base[0]+=(b-base[0])*.02;base[1]+=(g-base[1])*.02; // slowly re-centres to how you hold the phone
    const cl=(v,m)=>Math.max(-m,Math.min(m,v));tgt=[cl(-(b-base[0])*.55,14),cl((g-base[1])*.7,20)];if(!raf)raf=requestAnimationFrame(frame)};
  const start=()=>window.addEventListener('deviceorientation',onOri);
  start();
  if(typeof DeviceOrientationEvent.requestPermission==='function'){ // iPhone: needs a tap to allow motion (button goes once motion arrives)
    const btn=document.createElement('button');btn.type='button';btn.className='tilt-ask';btn.textContent='📱 Tilt to look';st.appendChild(btn);
    btn.onclick=()=>DeviceOrientationEvent.requestPermission().then(()=>btn.remove()).catch(()=>btn.remove());
    window.addEventListener('deviceorientation',function f(e){if(e.beta!=null){btn.remove();window.removeEventListener('deviceorientation',f)}})}
  const _d=drawPlate;drawPlate=function(){_d.apply(this,arguments);lastAz=null;if(on&&!raf)raf=requestAnimationFrame(frame)};
})();
window.PB={P,OPTS,regIn,drawPlate,choose,allowed,lbl,isShow,forcedShow,setUse:v=>{if(v==='road'&&forcedShow())return;P.use=v;drawPlate()}};
document.getElementById('regSearch').addEventListener('submit',e=>{e.preventDefault();openWA(`Hi SMR Plates! I'm looking for a private registration like: ${document.getElementById('rs').value.toUpperCase()||'(not sure yet)'}. Budget: ${document.getElementById('rb').value}`)});



drawPlate();
})();

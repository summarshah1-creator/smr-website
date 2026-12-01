<?php
/* SMR Admin → Shop (iframe): print orders, what to place with which supplier, the supplier inbox and shop settings. Owner only. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/shop.php';
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex, nofollow'); header('X-Frame-Options: SAMEORIGIN'); header('Cache-Control: no-store');
$tok = admin_token();
if (!$tok) { header('Location: /demo-admin/'); exit; }
?><!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="robots" content="noindex,nofollow"><title>Shop orders</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}body{background:#08080f;color:#f2f2fa;font:15px/1.45 Manrope,system-ui,-apple-system,sans-serif;padding:12px 2px 60px}
a{color:#b9a8ff}button{font:inherit;cursor:pointer}h2{font:700 17px Sora,Manrope,sans-serif;margin:4px 0 10px}h3{font:700 14px Sora,Manrope,sans-serif;margin:16px 0 8px;color:#c9c9e0}
.seg{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}.seg button{flex:1 1 0;background:#12121e;color:#a3a3bd;border:1px solid rgba(255,255,255,.09);border-radius:10px;padding:9px 6px;font-weight:700;font-size:13px}
.seg button.on{background:linear-gradient(110deg,#5b5bff,#d63bff);color:#fff;border-color:transparent}
.chips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}.chip{background:#12121e;border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:9px 10px}.chip b{display:block;font:800 20px Sora,Manrope,sans-serif}.chip span{font-size:11px;color:#a3a3bd}
.chip.hot{border-color:#ff5a7a;background:rgba(255,90,122,.1)}
.card{background:#12121e;border:1px solid rgba(255,255,255,.09);border-radius:14px;padding:12px 14px;margin-bottom:10px}.card.tap{cursor:pointer}.card.tap:active{transform:scale(.99)}
.row{display:flex;gap:8px;align-items:center;justify-content:space-between}.mut{color:#a3a3bd;font-size:13px}.sm{font-size:12px}
.b{display:inline-block;font-size:11px;font-weight:800;border-radius:99px;padding:2px 8px;background:#262638;color:#d9d9ef;margin:2px 4px 2px 0}
.b.red{background:#ff5a7a;color:#fff}.b.amb{background:#ffb648;color:#1a1300}.b.grn{background:#2fcf8a;color:#00170c}.b.blu{background:#5b8bff;color:#fff}
.btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.btn{background:#1b1b2b;color:#f2f2fa;border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.btn.pri{background:linear-gradient(110deg,#5b5bff,#d63bff);border:0}.btn.grn{background:#1f9d62;border:0}.btn.red{background:#5a1a26;border-color:#ff5a7a}
.place{background:linear-gradient(135deg,rgba(91,91,255,.18),rgba(214,59,255,.14));border:1px solid rgba(185,168,255,.35);border-radius:12px;padding:10px 12px;margin:8px 0}
.place b{font-size:15px}.sup{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:8px 0 4px;font-size:13px}.sup dt{color:#a9a6c8}.sup dd{margin:0;min-width:0;overflow-wrap:anywhere}.sup-u{color:#cfc6ff}.spec{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;background:#0c0c16;border-radius:8px;padding:8px;margin:6px 0;white-space:pre-wrap;word-break:break-word}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fld label{display:block;font-weight:700;font-size:12px;margin:8px 0 4px;color:#c9c9e0}
input,select,textarea{width:100%;background:#0c0c16;color:#f2f2fa;border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:9px 10px;font:inherit;font-size:14px}textarea{min-height:80px}
.tl{border-left:2px solid #262638;margin-left:6px;padding-left:12px}.tl div{margin:0 0 8px;font-size:13px}.tl time{color:#7d7d99;font-size:11px;display:block}
.money{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.money div{background:#0c0c16;border-radius:10px;padding:8px}.money b{display:block;font-size:16px}.money span{font-size:11px;color:#a3a3bd}
.ok{color:#2fcf8a}.warn{color:#ffb648}.bad{color:#ff5a7a}.empty{color:#a3a3bd;text-align:center;padding:30px 10px}
.sheet{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:flex-end;justify-content:center;z-index:9}.sheet.on{display:flex}
.sheet .in{background:#14141f;border-radius:18px 18px 0 0;padding:16px;width:100%;max-width:560px;max-height:88vh;overflow:auto}
.toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#2fcf8a;color:#00170c;font-weight:800;border-radius:99px;padding:9px 16px;display:none;z-index:10}.toast.bad{background:#ff5a7a;color:#fff}
.lock{background:rgba(255,182,72,.12);border:1px solid #ffb648;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:13px}
.ph{width:72px;height:72px;object-fit:cover;border-radius:8px;margin:4px 4px 0 0}
@media (max-width:420px){.chips{grid-template-columns:repeat(2,1fr)}.money{grid-template-columns:repeat(2,1fr)}.grid{grid-template-columns:1fr}}
</style><link rel="stylesheet" href="admin-light.css?v=<?= @filemtime(__DIR__ . '/admin-light.css') ?>"><script>(function(){var d=document.documentElement,t;try{t=localStorage.getItem('smr_theme')}catch(e){}if(t!=='dark')d.classList.add('lt');addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&e.data.smrTheme)d.classList.toggle('lt',e.data.smrTheme!=='dark')})})();</script></head><body>
<div id="app"><div class="empty">Loading…</div></div>
<div class="sheet" id="sheet"><div class="in" id="sheetIn"></div></div>
<div class="toast" id="toast"></div>
<script>
(function(){
'use strict';
var CSRF=<?= json_encode($tok['csrf']) ?>;
var $=function(s,e){return (e||document).querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var gbp=function(p){p=+p||0;return (p<0?'−':'')+'£'+(Math.abs(p)/100).toLocaleString('en-GB',{minimumFractionDigits:p%100?2:0,maximumFractionDigits:2})};
var dt=function(t){return t?new Date(t*1000).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'}):''};
var dd=function(s){if(!s)return '';var d=new Date(s+'T12:00:00');return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})};
var S={view:'orders',f:'open',orders:[],sum:{},cfg:null,st:<?= json_encode(SHOP_LINE_ST) ?>,cur:null,mail:[]};
function toast(t,bad){var e=$('#toast');e.textContent=t;e.className='toast'+(bad?' bad':'');e.style.display='block';clearTimeout(e._t);e._t=setTimeout(function(){e.style.display='none'},2600)}
function api(a,d){return fetch('/shop/api.php?a='+a,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF':CSRF},body:JSON.stringify(d||{})}).then(function(r){return r.json()}).then(function(j){if(j.error&&j.ok!==true){toast(j.error,1);throw new Error(j.error)}return j})}
function sheet(h){$('#sheetIn').innerHTML=h;$('#sheet').classList.add('on')}
function shut(){$('#sheet').classList.remove('on')}
$('#sheet').addEventListener('click',function(e){if(e.target.id==='sheet')shut()});
function copy(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('Copied')},function(){var x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove();toast('Copied')})}
function wa(phone,text){var p=String(phone||'').replace(/\D/g,'');if(p.indexOf('0')===0)p='44'+p.slice(1);return 'https://wa.me/'+p+'?text='+encodeURIComponent(text)}
function badge(){try{parent.postMessage({shopCount:(S.sum.to_place||0)+(S.sum.issues||0)+(S.sum.mail||0)},'*')}catch(e){}}

function head(){
  var s=S.sum,c=S.cfg||{};
  var lock=c.payable&&c.payable.length?'<div class="lock"><b>Checkout is closed.</b> '+(c.payable.indexOf('markup')>=0?'Check your pricing in Settings. ':'')+(c.payable.indexOf('stripe')>=0?'Add a Stripe key. ':'')+(c.payable.indexOf('off')>=0&&c.payable.indexOf('markup')<0?'Switch checkout on in Settings.':'')+'</div>':'';
  return lock+'<div class="chips"><div class="chip'+(s.to_place?' hot':'')+'"><b>'+(s.to_place||0)+'</b><span>To place</span></div><div class="chip"><b>'+(s.waiting||0)+'</b><span>Waiting for customer</span></div><div class="chip'+(s.issues?' hot':'')+'"><b>'+(s.issues||0)+'</b><span>Problems</span></div><div class="chip'+(s.mail?' hot':'')+'"><b>'+(s.mail||0)+'</b><span>Supplier delays</span></div></div>'
   +'<div class="seg" id="views"><button data-v="orders" class="'+(S.view==='orders'?'on':'')+'">Orders</button><button data-v="probs" class="'+(S.view==='probs'?'on':'')+'">Problems</button><button data-v="mail" class="'+(S.view==='mail'?'on':'')+'">Supplier inbox</button><button data-v="cfg" class="'+(S.view==='cfg'?'on':'')+'">Settings</button></div>';
}
function wireHead(){document.querySelectorAll('#views button').forEach(function(b){b.onclick=function(){S.view=b.dataset.v;S.cur=null;go()}})}
function go(){if(S.cur)return detail(S.cur);if(S.view==='mail')return mail();if(S.view==='probs')return probs();if(S.view==='cfg')return cfg();return list()}

/* ---------- orders list ---------- */
function list(check){
  return api('adm_list',{f:S.f,check:check?1:0}).then(function(j){S.orders=j.orders;S.sum=j.sum;S.cfg=j.cfg;S.st=j.line_st;badge();
    var h=head()+'<div class="seg" id="flt">'+[['open','Paid · in progress'],['pending','Waiting for payment'],['done','Finished'],['all','All']].map(function(f){return '<button data-f="'+f[0]+'" class="'+(S.f===f[0]?'on':'')+'">'+f[1]+'</button>'}).join('')+'</div>'
      +'<div class="row" style="margin-bottom:8px"><span class="mut">'+j.orders.length+' order'+(j.orders.length===1?'':'s')+'</span><button class="btn" id="chk">Check card payments</button></div>';
    h+=j.orders.length?j.orders.map(function(o){
      var b=[];if(o.to_place)b.push('<span class="b red">'+o.to_place+' to place</span>');if(o.issues)b.push('<span class="b amb">problem</span>');
      o.lines.forEach(function(l){if(['art','proof','design'].indexOf(l.status)>=0)b.push('<span class="b">'+esc(l.status_label)+'</span>')});
      return '<div class="card tap" data-o="'+o.id+'"><div class="row"><b>'+esc(o.no)+' · '+esc(o.company||o.name)+'</b><b>'+gbp(o.total)+'</b></div><div class="row mut sm"><span>'+dt(o.paid_at||o.created)+' · '+o.lines.length+' item'+(o.lines.length>1?'s':'')+'</span><span>margin <span class="'+(o.margin>0?'ok':'bad')+'">'+gbp(o.margin)+'</span></span></div><div>'+b.join('')+'<span class="b">'+esc(o.status_label)+'</span></div></div>'}).join(''):'<div class="empty">No orders here yet.</div>';
    $('#app').innerHTML=h;wireHead();
    document.querySelectorAll('#flt button').forEach(function(b){b.onclick=function(){S.f=b.dataset.f;list()}});
    $('#chk').onclick=function(){list(1).then(function(){toast('Checked')})};
    document.querySelectorAll('[data-o]').forEach(function(c){c.onclick=function(){S.cur=+c.dataset.o;detail(S.cur)}});
  });
}

/* ---------- one order ---------- */
/* the spec as the supplier names it (from their price list), quantity, speed, price ID and our ref: ready to paste or follow on their page */
function supSpec(l,o){return (l.supplier_name+(l.supplier_spec?'':' (our wording)')+'\n'+(l.supplier_spec||l.spec).split('; ').join('\n')+'\nQuantity: '+l.qty+'\nSpeed: '+(l.supplier_turn||(l.days+' working days'))+'\nPrice ID: '+l.price_id+'\nOur ref: '+o.no+(l.supplier_url?'\nLink: '+l.supplier_url:''))}
function detail(id,pre){
  var p=pre?Promise.resolve(pre):api('adm_get',{id:id});
  return p.then(function(j){var o=j.order;S.sum=j.sum;badge();S.o=o;
    var d=o.deliver||{},addr=[d.name,d.line1,d.line2,d.town,d.postcode].filter(Boolean).map(esc).join(', ');
    var h='<div class="row" style="margin-bottom:8px"><a href="#" id="back">‹ Orders</a><span class="b">'+esc(o.status_label)+'</span></div>'
      +'<div class="card"><h2>'+esc(o.no)+' · '+esc(o.name)+(o.company?' · '+esc(o.company):'')+'</h2><div class="mut">'+esc(o.email)+' · '+esc(o.phone)+'</div><div class="mut">Deliver to: '+addr+(o.dnotes?' · <i>'+esc(o.dnotes)+'</i>':'')+'</div>'+(o.po?'<div class="mut">PO / ref: '+esc(o.po)+'</div>':'')
      +'<div class="btns"><a class="btn grn" target="_blank" href="'+wa(o.phone,'Hi '+(o.name.split(' ')[0]||'')+', ')+'">WhatsApp</a><a class="btn" href="tel:'+esc(o.phone)+'">Call</a><a class="btn" href="mailto:'+esc(o.email)+'?subject='+encodeURIComponent('Your SMR print order '+o.no)+'">Email</a><a class="btn" target="_blank" href="'+esc(o.url)+'">Their order page</a>'+(o.invoice?'<a class="btn" target="_blank" href="'+esc(o.invoice)+'">Invoice</a>':'')+'</div></div>'
      +'<div class="money"><div><b>'+gbp(o.total)+'</b><span>Paid'+(o.disc_code?' (code '+esc(o.disc_code)+')':'')+'</span></div><div><b>'+gbp(o.cost)+'</b><span>Supplier cost</span></div><div><b class="'+(o.margin>0?'ok':'bad')+'">'+gbp(o.margin)+'</b><span>Margin</span></div><div><b>'+gbp(o.refunded)+'</b><span>Refunded</span></div></div>';
    if(o.status==='pending')h+='<div class="lock" style="margin-top:10px">Not paid yet. <button class="btn" id="pchk">Check Stripe</button></div>';
    if(o.status==='check')h+='<div class="lock" style="margin-top:10px"><b>Payment needs checking.</b> Stripe\'s amount or currency doesn\'t match this order, so it hasn\'t been marked paid (no invoice, no emails). Look at it in Stripe, then: <button class="btn" id="mpaid">It\'s right: mark paid</button> <button class="btn" id="mcan">Cancel order</button></div>';
    // what to upload to the supplier: only ever artwork (cut marked in the PDF boxes), never a proof with guide lines
    function printFileHtml(l,o,pr,files){
      if(l.art_mode==='none')return '<span class="mut">none needed: a ready-made item, order it as it comes (no artwork or proof)</span>';
      var p=l.print_file,res=function(p){return p.vector?'<b>resolution:</b> text and shapes (sharp at any size)':p.dpi?'<b>resolution:</b> '+p.dpi+' dpi at the printed size'+(p.dpi<(p.large?100:240)?' <span class="warn">(may print soft: the customer approved it knowing)</span>':''):''};
      if(p&&p.kind==='original'||p&&p.kind==='made')return '<a class="btn pri" style="padding:4px 10px" href="/shop/api.php?a=file&o='+o.id+'&f='+encodeURIComponent(p.file)+'&dl=1">Download print file</a> <span class="sm">'+esc(p.label)+'.</span><br><span class="sm mut">'+res(p)+' · Upload this one to '+esc(l.supplier_name)+'.</span>';
      if(p&&p.kind==='manual')return '<span class="warn">'+esc(p.label)+'</span>'+(p.why?' <span class="sm mut">('+esc(p.why)+')</span>':'')+'<div class="sm">Placement: '+(p.how||[]).map(esc).join('<br>')+'</div><span class="sm mut">'+res(p)+'</span>';
      return pr.status==='approved'&&files.length?'<span class="warn">none: use the customer\'s file and check it against the proof</span>':'<span class="mut">ready when the customer approves the proof</span>';
    }
    h+='<h3>Items</h3>'+o.lines.map(function(l){
      var late=l.sup_cut&&l.sup_cut*1000<Date.now()&&l.status==='to_place',wait=['art','proof','design'].indexOf(l.status)>=0;
      var pr=l.proof||{},files=l.files||[];
      return '<div class="card" id="ln'+l.id+'"><div class="row"><b>'+esc(l.name)+' × '+l.qty.toLocaleString('en-GB')+'</b><span class="b '+(l.status==='to_place'?'red':l.status==='dispatched'||l.status==='delivered'?'grn':l.status==='issue'?'amb':'')+'">'+esc(l.status_label)+'</span></div>'
        +'<div class="place"><b>Place with '+esc(l.supplier_name)+'</b> · '+esc(l.days)+' working day'+(l.days===1?'':'s')+(l.sup_cut?'<div class="sm" style="margin-top:4px">'+(l.next?'<span class="warn">Approval time for '+dd(l.arrive)+' has passed.</span> If they approve by <b>'+dt(l.next.deadline)+'</b> it arrives '+dd(l.next.arrive)+' · place it before '+esc(l.supplier_name)+'\'s cut-off <b>'+dt(l.next.sup_cut)+'</b>':(wait?'Customer must approve by <b>'+dt(l.deadline)+'</b> to keep '+dd(l.arrive)+' · ':'Customer deadline was '+dt(l.deadline)+' · ')+'<span class="'+(late?'bad':'')+'">place it before '+esc(l.supplier_name)+'\'s cut-off <b>'+dt(l.sup_cut)+'</b></span>')+(l.buffer?' <span class="mut">('+l.buffer+'h buffer)</span>':'')+'</div>':'')
        +(l.held?'<div class="sm warn" style="margin-top:4px">⏸ On hold since '+dt(l.held)+': no '+(l.status==='art'?'artwork':'approval')+' yet. Nothing has been cancelled or refunded; message them or decide what to do.</div>':'')
        +'<dl class="sup"><dt>Supplier</dt><dd>'+esc(l.supplier_name)+'</dd><dt>Product page</dt><dd>'+(l.supplier_url?'<a class="sup-u" target="_blank" rel="noopener noreferrer" href="'+esc(l.supplier_url)+'">'+esc(l.supplier_url.replace(/^https:\/\/(www\.)?/,''))+'</a>'+(l.supplier_deep?' <span class="b grn">options, quantity &amp; speed filled in</span>':' <span class="sm mut">choose the options below on their page</span>'):'<span class="warn">no link for this price ID</span>')+'</dd>'
        +'<dt>Print file</dt><dd>'+printFileHtml(l,o,pr,files)+'</dd>'
        +'<dt>Price ID</dt><dd>'+esc(l.price_id)+'</dd><dt>Quantity</dt><dd>'+l.qty.toLocaleString('en-GB')+'</dd><dt>Speed</dt><dd>'+esc(l.supplier_turn||(l.days+' working days'))+'</dd><dt>Our cost</dt><dd>'+gbp(l.cost)+(l.sup_del?' incl. '+gbp(l.sup_del)+' their delivery':'')+' <span class="sm mut">(sells '+gbp(l.sell)+') · arrives '+dd(l.new_arrive||l.arrive)+(l.new_arrive?' <span class="warn">(was '+dd(l.arrive)+')</span>':'')+'</span></dd></dl>'
        +'<div class="spec">'+esc(supSpec(l,o))+'</div><div class="btns" style="margin-top:4px">'+(l.supplier_url?'<a class="btn pri" target="_blank" rel="noopener noreferrer" href="'+esc(l.supplier_url)+'">Open at supplier ↗</a>':(l.supplier_site?'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(l.supplier_site)+'">Open '+esc(l.supplier_name)+'</a>':''))+'<button class="btn" data-cp="'+l.id+'">Copy spec</button></div></div>'
        +(files.length?'<div class="sm">Artwork: '+files.map(function(f){return '<a target="_blank" href="/shop/api.php?a=file&o='+o.id+'&f='+encodeURIComponent(f.file)+'&dl=1">'+esc(f.name)+'</a> ('+Math.round(f.size/1024)+' KB)'}).join(', ')+'</div>':'<div class="sm mut">'+(l.art_mode==='design'?'Design service':'No artwork yet')+'</div>')
        +(pr.status?'<div class="sm">Proof: '+(pr.status==='approved'?'<span class="ok">approved by '+esc(pr.by)+'</span> '+esc((pr.at||'').replace('T',' ').slice(0,16))+' · ref '+esc(((pr.files_sha256||[])[0]||pr.hash||'').slice(0,12)):'<span class="warn">'+esc(pr.status==='fix'?'they asked us to fix things':pr.status==='proofFirst'?'send them a proof first':pr.status)+'</span>')+((pr.fixes||[]).length?'<br>Fix: '+pr.fixes.map(esc).join('; '):'')+((pr.fixed||[]).length?'<br>We fixed: '+pr.fixed.map(esc).join('; '):'')+((pr.accepted||[]).length?'<br><span class="warn">Approved as it is, knowing: '+pr.accepted.map(esc).join('; ')+'</span>':'')+'</div>':'')
        +(l.brief&&Object.keys(l.brief).length?'<div class="spec">'+Object.keys(l.brief).map(function(k){var v=l.brief[k];return esc(k)+': '+esc(Array.isArray(v)?v.join('; '):typeof v==='object'?JSON.stringify(v):v)}).join('\n')+'</div>':'')
        +'<div class="grid"><div class="fld"><label>Status</label><select data-f="status">'+Object.keys(S.st).map(function(k){return '<option value="'+k+'"'+(k===l.status?' selected':'')+'>'+esc(S.st[k])+'</option>'}).join('')+'</select></div>'
        +'<div class="fld"><label>Supplier order number</label><input data-f="sup_no" value="'+esc(l.sup_no)+'" placeholder="From their confirmation"></div>'
        +'<div class="fld"><label>Paid supplier (£)</label><input data-f="sup_paid" inputmode="decimal" value="'+(l.sup_paid?(l.sup_paid/100).toFixed(2):'')+'" placeholder="'+(l.cost/100).toFixed(2)+'"></div>'
        +'<div class="fld"><label>Tracking</label><input data-f="tracking" value="'+esc(l.tracking)+'"></div></div>'
        +'<div class="fld"><label>Notes</label><input data-f="notes" value="'+esc(l.notes)+'"></div>'
        +(['art','proof','design'].indexOf(l.status)>=0&&pr.status!=='approved'?'<div class="sm warn" style="margin:6px 0">Not signed off yet: it can\'t go to print until they approve a proof. <button class="btn" data-mkproof="'+l.id+'">Make a proof in Proofs</button></div>':'')
        +'<div class="btns"><button class="btn pri" data-save="'+l.id+'">Save</button><button class="btn" data-delay="'+l.id+'">Delayed…</button><button class="btn" data-issue="'+l.id+'">Problem…</button><button class="btn" data-sent="'+l.id+'">Tell them it\'s on its way</button></div></div>'}).join('');
    h+=(o.issue_list.length?'<h3>Problems</h3>'+o.issue_list.map(function(i){return '<div class="card"><div class="row"><b>'+esc(i.kind)+'</b><span class="b '+(i.status==='open'?'amb':'grn')+'">'+esc(i.status)+'</span></div><div class="sm mut">'+dt(i.at)+'</div><div>'+esc(i.note)+'</div><div>'+(i.photos||[]).map(function(f){var u='/shop/api.php?a=file&o='+o.id+'&f='+encodeURIComponent(f);return '<a target="_blank" href="'+u+'"><img class="ph" src="'+u+'" alt=""></a>'}).join('')+'</div>'+(i.outcome?'<div class="sm">Outcome: '+esc(i.outcome)+'</div>':'')+(i.status==='open'?'<div class="btns"><button class="btn" data-close="'+i.id+'">Close it…</button></div>':'')+'</div>'}).join(''):'');
    h+='<h3>Messages ready to send</h3><div class="card">'+[['received','Order confirmation'],['proof','Proof ready'],['remind','Reminder: still waiting for them'],['dispatched','On its way'],['delayed','Delay']].map(function(m){var x=o.msgs[m[0]];return '<div class="row" style="margin:4px 0"><span>'+m[1]+'</span><span><a class="btn" target="_blank" href="'+wa(o.phone,x[1])+'">WhatsApp</a> <button class="btn" data-mail="'+m[0]+'">Email</button> <button class="btn" data-cpm="'+m[0]+'">Copy</button></span></div>'}).join('')+'</div>';
    if(o.mail.length)h+='<h3>Supplier emails</h3>'+o.mail.map(function(m){return '<div class="card"><div class="row"><b>'+esc(m.subject)+'</b><span class="b '+(m.kind==='delay'||m.kind==='problem'?'amb':'')+'">'+esc(m.kind)+'</span></div><div class="sm mut">'+dt(m.at)+' · '+esc(m.from_addr)+'</div><div class="sm">'+esc(m.snippet)+'</div></div>'}).join('');
    h+='<h3>Money</h3><div class="card"><div class="btns" style="margin-top:0">'+(o.stripe_pi&&o.refunded<o.total?'<button class="btn red" id="refund">Refund…</button>':'')+(o.status==='paid'?'<button class="btn" id="done">Mark order finished</button>':'')+(o.status!=='cancelled'&&o.status!=='pending'?'':'')+'</div><div class="fld"><label>Private notes</label><textarea id="onotes">'+esc(o.notes)+'</textarea></div><div class="btns"><button class="btn" id="savenotes">Save notes</button></div></div>';
    h+='<h3>Timeline</h3><div class="tl">'+o.events.map(function(e){return '<div>'+esc(e.what)+'<time>'+dt(+e.at)+' · '+esc(e.who)+'</time></div>'}).join('')+'</div>';
    $('#app').innerHTML=h;
    $('#back').onclick=function(e){e.preventDefault();S.cur=null;list()};
    if($('#pchk'))$('#pchk').onclick=function(){api('adm_paid_check',{id:o.id}).then(function(j){detail(o.id,j)})};
    document.querySelectorAll('[data-cp]').forEach(function(b){b.onclick=function(){var l=o.lines.filter(function(x){return x.id==b.dataset.cp})[0];copy(supSpec(l,o))}});
    document.querySelectorAll('[data-save]').forEach(function(b){b.onclick=function(){var c=$('#ln'+b.dataset.save),d={line:+b.dataset.save};c.querySelectorAll('[data-f]').forEach(function(i){d[i.dataset.f]=i.value});if(d.sup_paid==='')delete d.sup_paid;api('adm_line',d).then(function(j){toast('Saved');detail(o.id,j)})}});
    document.querySelectorAll('[data-mkproof]').forEach(function(b){b.onclick=function(){api('adm_line_proof',{line:+b.dataset.mkproof}).then(function(j){toast('Proof ready to fill in: add the pages in Proofs');try{(window.top||window).location.href=j.open}catch(e){location.href=j.open}})}});
    document.querySelectorAll('[data-delay]').forEach(function(b){b.onclick=function(){var l=o.lines.filter(function(x){return x.id==b.dataset.delay})[0];
      sheet('<h2>'+esc(l.name)+' is delayed</h2><div class="fld"><label>New arrival date</label><input type="date" id="dd" value="'+(l.new_arrive||l.arrive)+'"></div><div class="fld"><label>What happened (goes in the message, optional)</label><input id="dw" placeholder="e.g. the printer had a machine fault"></div><label class="mut" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="de" checked style="width:auto"> Email them now</label><div class="btns"><button class="btn pri" id="dgo">Save</button><button class="btn" id="dx">Cancel</button></div>');
      $('#dx').onclick=shut;$('#dgo').onclick=function(){api('adm_delay',{line:l.id,date:$('#dd').value,why:$('#dw').value,email:$('#de').checked?1:0}).then(function(j){
        sheet('<h2>Saved</h2><p class="mut">'+(j.emailed?'Emailed. ':'')+'Send it on WhatsApp too:</p><div class="spec">'+esc(j.msg)+'</div><div class="btns"><a class="btn grn" target="_blank" href="'+esc(j.wa)+'">WhatsApp</a><button class="btn" id="dc">Done</button></div>');$('#dc').onclick=shut;detail(o.id,j)})}}});
    document.querySelectorAll('[data-issue]').forEach(function(b){b.onclick=function(){var l=o.lines.filter(function(x){return x.id==b.dataset.issue})[0];
      sheet('<h2>Problem with '+esc(l.name)+'</h2><div class="fld"><label>What happened</label><select id="ik"><option value="damaged">Arrived damaged</option><option value="wrong">Wrong item / spec</option><option value="quality">Print quality</option><option value="missing">Part missing</option><option value="late">Late</option><option value="reprint">Needs a reprint</option><option value="other">Something else</option></select></div><div class="fld"><label>Details</label><textarea id="in"></textarea></div><div class="fld"><label>Photos</label><input type="file" id="ip" accept="image/*" multiple></div><div class="btns"><button class="btn pri" id="igo">Log it</button><button class="btn" id="ix">Cancel</button></div>');
      $('#ix').onclick=shut;$('#igo').onclick=function(){var fs=[].slice.call($('#ip').files||[],0,8);Promise.all(fs.map(shrink)).then(function(ph){return api('adm_issue',{id:o.id,line:l.id,kind:$('#ik').value,note:$('#in').value,photos:ph})}).then(function(j){
        sheet('<h2>Logged</h2><p class="mut">Ready to send to '+esc(l.supplier_name)+' (attach the photos):</p><div class="spec">'+esc(j.supplier_msg)+'</div><div class="btns"><button class="btn pri" id="sc">Copy for the supplier</button><button class="btn" id="sd">Done</button></div>');$('#sc').onclick=function(){copy(j.supplier_msg)};$('#sd').onclick=shut;detail(o.id,j)})}}});
    document.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(){sheet('<h2>Close this problem</h2><div class="fld"><label>Outcome</label><input id="co" placeholder="e.g. reprinted free by the supplier, delivered Fri"></div><div class="btns"><button class="btn pri" id="cgo">Close it</button><button class="btn" id="cx">Cancel</button></div>');$('#cx').onclick=shut;$('#cgo').onclick=function(){api('adm_issue',{id:o.id,issue:+b.dataset.close,status:'closed',outcome:$('#co').value}).then(function(j){shut();detail(o.id,j)})}}});
    document.querySelectorAll('[data-sent]').forEach(function(b){b.onclick=function(){var l=o.lines.filter(function(x){return x.id==b.dataset.sent})[0];api('adm_line',{line:l.id,status:'dispatched'}).then(function(j){var x=j.order.msgs.dispatched;
      sheet('<h2>Marked as dispatched</h2><div class="spec">'+esc(x[1])+'</div><div class="btns"><a class="btn grn" target="_blank" href="'+wa(o.phone,x[1])+'">WhatsApp</a><button class="btn" id="se">Email</button><button class="btn" id="sx">Done</button></div>');
      $('#sx').onclick=shut;$('#se').onclick=function(){api('adm_notify',{id:o.id,kind:'dispatched',line:l.id}).then(function(){toast('Emailed');shut()})};detail(o.id,j)})}});
    document.querySelectorAll('[data-mail]').forEach(function(b){b.onclick=function(){if(!confirm('Email this to '+o.email+'?'))return;api('adm_notify',{id:o.id,kind:b.dataset.mail}).then(function(j){toast('Emailed');detail(o.id,j)})}});
    document.querySelectorAll('[data-cpm]').forEach(function(b){b.onclick=function(){copy(o.msgs[b.dataset.cpm][1])}});
    if($('#refund'))$('#refund').onclick=function(){sheet('<h2>Refund by card</h2><p class="mut">Up to '+gbp(o.total-o.refunded)+'. The money goes back to their card through Stripe.</p><div class="fld"><label>Amount (£)</label><input id="ra" inputmode="decimal" value="'+((o.total-o.refunded)/100).toFixed(2)+'"></div><div class="fld"><label>Reason (for your records)</label><input id="rw"></div><div class="btns"><button class="btn red" id="rgo">Refund now</button><button class="btn" id="rx">Cancel</button></div>');$('#rx').onclick=shut;$('#rgo').onclick=function(){if(!confirm('Refund £'+$('#ra').value+' to their card? This can\'t be undone.'))return;api('adm_refund',{id:o.id,amount:$('#ra').value,why:$('#rw').value}).then(function(j){shut();toast('Refunded');detail(o.id,j)})}};
    if($('#done'))$('#done').onclick=function(){api('adm_order',{id:o.id,status:'done'}).then(function(j){detail(o.id,j)})};
    if($('#mpaid'))$('#mpaid').onclick=function(){if(confirm('Checked in Stripe: the customer paid the full '+gbp(o.total)+'?'))api('adm_order',{id:o.id,status:'paid'}).then(function(j){detail(o.id,j)})};
    if($('#mcan'))$('#mcan').onclick=function(){if(confirm('Cancel this order? Refund any payment in Stripe yourself.'))api('adm_order',{id:o.id,status:'cancelled'}).then(function(j){detail(o.id,j)})};
    $('#savenotes').onclick=function(){api('adm_order',{id:o.id,notes:$('#onotes').value}).then(function(){toast('Saved')})};
  });
}
function shrink(f){return new Promise(function(ok){var r=new FileReader();r.onload=function(){var i=new Image();i.onload=function(){var k=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85))};i.onerror=function(){ok('')};i.src=r.result};r.readAsDataURL(f)})}

/* ---------- supplier inbox ---------- */
function mail(sync){
  return api('adm_mail',{sync:sync?1:0}).then(function(j){S.sum=j.sum;badge();
    var h=head()+(j.box&&j.box.set?'<div class="row" style="margin-bottom:8px"><span class="mut">'+esc(j.box.email)+(j.sync&&j.sync.new!=null?' · '+j.sync.new+' new':'')+'</span><button class="btn" id="sync">Check now</button></div>':'<div class="lock">Set up the mailbox you use for supplier orders in Settings. Use our order number (e.g. SMR-P1001) as the reference on every supplier order, so their emails match up.</div>');
    h+=j.mail.length?j.mail.map(function(m){var hot=(m.kind==='delay'||m.kind==='problem')&&!+m.handled;
      return '<div class="card" style="'+(+m.handled?'opacity:.55':'')+'"><div class="row"><b>'+esc(m.subject)+'</b><span class="b '+(hot?'red':m.kind==='dispatch'?'grn':'')+'">'+esc(m.kind)+'</span></div><div class="sm mut">'+dt(+m.at)+' · '+esc(m.supplier)+' · '+esc(m.from_addr)+'</div><div class="sm">'+esc(m.snippet)+'</div>'
       +(m.order_no?'<div class="sm">Order <a href="#" data-go="'+m.order_id+'">'+esc(m.order_no)+'</a>'+(m.line_name?' · '+esc(m.line_name):'')+(m.tracking?' · '+esc(m.tracking):'')+'</div>':'<div class="sm warn">Not matched to an order</div>')
       +'<div class="btns">'+(m.wa?'<a class="btn grn" target="_blank" href="'+esc(m.wa)+'">Tell the customer</a>':'')+(+m.handled?'':'<button class="btn" data-done="'+m.id+'">Done</button>')+'</div></div>'}).join(''):'<div class="empty">No supplier emails yet.</div>';
    $('#app').innerHTML=h;wireHead();
    if($('#sync'))$('#sync').onclick=function(){$('#sync').textContent='Checking…';mail(1)};
    document.querySelectorAll('[data-go]').forEach(function(a){a.onclick=function(e){e.preventDefault();S.cur=+a.dataset.go;detail(S.cur)}});
    document.querySelectorAll('[data-done]').forEach(function(b){b.onclick=function(){api('adm_mail_done',{mid:+b.dataset.done}).then(function(){mail()})}});
  });
}

/* ---------- settings ---------- */
function cfg(){
  return api('adm_list',{f:'open'}).then(function(j){S.cfg=j.cfg;S.sum=j.sum;var c=j.cfg,m=c.markup||{};
    var sup=c.suppliers,del=c.delivery;
    var P=m.type==='model'?m:c.pricing_default,b1=(P.bands[0]||[100,25]),b2=(P.bands[1]||[1e9,10]);
    var h=head()+'<div class="card"><h2>Pricing</h2><p class="mut">Each item\'s price = what it costs you (supplier price inc VAT + its delivery + the card fee) + your profit, rounded to a price ending in '+esc(P.ends.join(' or '))+'. Profit is worked out per item; the cheapest supplier is still picked by cost.</p>'
      +'<div class="grid"><div class="fld"><label>Minimum profit (£)</label><input data-pm="min" inputmode="decimal" value="'+P.min+'"></div><div class="fld"><label>Base profit (£)</label><input data-pm="base" inputmode="decimal" value="'+P.base+'"></div>'
      +'<div class="fld"><label>% of cost up to £</label><div class="row"><input data-pm="b1p" inputmode="decimal" value="'+b1[1]+'" style="width:40%"><span class="mut">% up to £</span><input data-pm="b1h" inputmode="decimal" value="'+b1[0]+'" style="width:40%"></div></div><div class="fld"><label>% of cost above that</label><input data-pm="b2p" inputmode="decimal" value="'+b2[1]+'"></div>'
      +'<div class="fld"><label>Prices end in</label><input data-pm="ends" value="'+esc(P.ends.join(', '))+'"></div><input type="hidden" data-pm="maxDown" value="'+P.maxDown+'"><p class="mut sm" style="margin:6px 0 0">Prices are never rounded down below your minimum profit (the minimum, or the band %), after the card fee. The same floor applies to the whole basket and to discount codes.</p>'
      +'<div class="fld"><label>Card fee %</label><input data-pm="cardPct" inputmode="decimal" value="'+P.cardPct+'"></div><div class="fld"><label>Card fee fixed (£)</label><input data-pm="cardFixed" inputmode="decimal" value="'+P.cardFixed+'"></div></div>'
      +'<h3>Examples</h3><div id="pex"></div><div class="btns"><button class="btn pri" id="msave">Save pricing</button><button class="btn" id="mdef">Back to the standard figures</button></div>'
      +'<div class="fld"><label>Customers can report a problem for (days after delivery)</label><input id="idays" inputmode="numeric" value="'+c.issue_days+'"></div><div class="btns"><button class="btn" id="isave">Save</button></div></div>'
      +'<div class="card"><h2>Checkout</h2><label class="row"><span>Take payments on the shop</span><input type="checkbox" id="co" style="width:auto" '+(c.checkout?'checked':'')+'></label><p class="mut sm">'+(c.payable.length?'Still needed: '+c.payable.map(function(x){return {markup:'markup',off:'switch on',stripe:'Stripe key'}[x]}).join(', '):'<span class="ok">Open: customers can pay.</span>')+'</p>'
      +'<div class="fld"><label>Delivery</label><p class="mut" style="margin:4px 0 0">Customers always see free UK mainland delivery: each price carries its supplier\'s charge. Banana Print charges once per order, so items from it get a bundle price; every other supplier\'s charge is counted per item until confirmed.</p></div>'
      +'<label class="row" style="margin-top:8px"><span>Email customers (confirmations, delays)</span><input type="checkbox" id="ec" style="width:auto" '+(c.email_customers?'checked':'')+'></label><label class="row" style="margin-top:8px"><span>Phone notifications for orders</span><input type="checkbox" id="pu" style="width:auto" '+(c.push?'checked':'')+'></label>'
      +'<div class="btns"><button class="btn pri" id="csave">Save</button></div></div>'
      +'<div class="card" id="ctcard"><h2>Contact</h2><p class="mut sm">What customers see in the shop, its emails and messages. Leave WhatsApp and phone blank to hide them: every WhatsApp button then becomes an email to the address below.</p>'
      +'<div class="grid"><div class="fld"><label>WhatsApp number</label><input id="ctw" inputmode="tel" placeholder="Blank = hidden" value="'+esc((c.contact||{}).whatsapp||'')+'"></div><div class="fld"><label>Phone number</label><input id="ctp" inputmode="tel" placeholder="Blank = hidden" value="'+esc((c.contact||{}).phone||'')+'"></div><div class="fld"><label>Email</label><input id="cte" inputmode="email" value="'+esc((c.contact||{}).email||'summar@smrgraphics.co.uk')+'"></div></div>'
      +'<div class="btns"><button class="btn pri" id="ctsave">Save contact</button></div></div>'
      +'<div class="card" id="dlcard"><h2>Deadlines</h2><p class="mut sm">Customers must order and approve this many hours before each supplier\'s advertised cut-off, so you have time to check the file and place the order. Shown to customers as "Approve by … to keep this date".</p>'
      +'<div class="grid"><div class="fld"><label>Hours before the supplier cut-off</label><input id="bf" inputmode="decimal" value="'+c.buffer+'"></div><div class="fld"><label>Extra safety days on delivery dates</label><input id="xd" inputmode="numeric" value="'+c.extra_day+'"></div></div>'
      +'<h3>Different for one supplier (leave blank to use the hours above)</h3><div class="grid">'+Object.keys(sup).map(function(k){var v=(c.buffer_sup||{})[k];return '<div class="fld"><label>'+esc(sup[k].name)+'</label><input data-bsup="'+k+'" inputmode="decimal" value="'+(v==null?'':v)+'" placeholder="'+c.buffer+'"></div>'}).join('')+'</div>'
      +'<h3>Paid orders still waiting for artwork or approval</h3><div class="grid"><div class="fld"><label>Remind the customer after (days)</label><input id="rdays" value="'+esc((c.remind_days||[]).join(', '))+'" placeholder="1, 3"></div><div class="fld"><label>Hold the order after (days)</label><input id="hdays" inputmode="numeric" value="'+c.hold_days+'"></div></div>'
      +'<p class="mut sm">After the hold period the order is put on hold and you get a notification. Nothing is cancelled or refunded automatically: you decide what happens next.</p>'
      +'<div class="btns"><button class="btn pri" id="dlsave">Save deadlines</button></div></div>'
      +'<div class="card"><h2>Card payments (Stripe)</h2><p class="mut sm">'+(c.stripe?'Connected '+esc(c.stripe_hint)+(c.stripe_test?' (test mode)':'')+(c.stripe_own?'':' · using the Jobs & payments key'):'Not connected.')+'</p><label class="row"><span>Use the same key as Jobs & payments</span><input type="checkbox" id="uj" style="width:auto" '+(c.use_jobs_stripe?'checked':'')+'></label><div class="fld"><label>Or paste a separate secret key</label><input id="sk" placeholder="sk_live_…" autocomplete="off"></div><div class="btns"><button class="btn pri" id="ssave">Save</button>'+(c.stripe_own?'<button class="btn" id="sclr">Remove the shop key</button>':'')+'</div></div>'
      +'<div class="card"><h2>Supplier delivery charges</h2><p class="mut sm">What each supplier charges you (£ inc VAT). Free-over amounts: instantprint is ex VAT, Elegant Event Essentials and Vistaprint inc VAT. We Print Lanyards: its delivery by quantity is already inside every price, so keep its fee at 0.</p>'+Object.keys(sup).map(function(k){var r=del[k]||{};return '<div class="grid" style="align-items:end"><div class="fld"><label>'+esc(sup[k].name)+' fee</label><input data-del="'+k+'" data-k="fee" inputmode="decimal" value="'+(r.fee||0)+'"></div><div class="fld"><label>Free over (£)</label><input data-del="'+k+'" data-k="'+(k==='EE'||k==='VP'?'freeOverIncVat':'freeOverExVat')+'" inputmode="decimal" value="'+(r.freeOverExVat||r.freeOverIncVat||'')+'"></div></div>'}).join('')+'<div class="btns"><button class="btn pri" id="dsave">Save</button></div></div>'
      +'<div class="card"><h2>Discount codes</h2>'+(Object.keys(c.discounts).length?Object.keys(c.discounts).map(function(k){var d=c.discounts[k];return '<div class="row" style="margin:6px 0"><span><b>'+esc(k)+'</b> · '+(d.type==='percent'?d.value+'%':'£'+d.value)+' off'+((d.cats||[]).length||(d.products||[]).length?' · only '+esc([].concat(d.cats||[],(d.products||[]).map(function(id){var p=(c.disc_products||[]).filter(function(x){return x[0]===id})[0];return p?p[1]:id})).join(', ')):'')+(d.min?' · min £'+d.min+' on those items':'')+(d.from?' · from '+new Date(d.from*1000).toLocaleDateString('en-GB'):'')+(d.until?' · until '+new Date(d.until*1000).toLocaleDateString('en-GB'):'')+' · used '+(d.uses||0)+(d.max?'/'+d.max:'')+(d.on?'':' · off')+'</span><button class="btn" data-dd="'+esc(k)+'">Delete</button></div>'}).join(''):'<p class="mut">No codes yet.</p>')
      +'<div class="grid"><div class="fld"><label>Code</label><input id="dc" placeholder="WELCOME10"></div><div class="fld"><label>Type</label><select id="dt"><option value="percent">% off</option><option value="fixed">£ off</option></select></div><div class="fld"><label>Amount</label><input id="dv" inputmode="decimal"></div><div class="fld"><label>Minimum spend £ on the items it covers (optional)</label><input id="dmin" inputmode="decimal"></div><div class="fld"><label>Starts on (optional)</label><input id="df" type="date"></div><div class="fld"><label>Ends on (optional)</label><input id="du" type="date"></div><div class="fld"><label>Max uses (optional)</label><input id="dx2" inputmode="numeric"></div></div>'
      +'<p class="mut sm" style="margin:8px 0 4px">Only for these categories or products (leave all empty for everything). A code never takes an item or the order below your minimum profit: the customer is told what it gives.</p><div class="grid">'+(c.disc_cats||[]).map(function(k){return '<label class="row" style="justify-content:flex-start;gap:6px"><input type="checkbox" data-dcat="'+esc(k)+'" style="width:auto"><span>'+esc(k)+'</span></label>'}).join('')+'</div>'
      +'<div class="fld"><label>Products (optional)</label><select id="dprod" multiple size="6">'+(c.disc_products||[]).map(function(p){return '<option value="'+esc(p[0])+'">'+esc(p[1])+' ('+esc(p[2])+')</option>'}).join('')+'</select></div><div class="btns"><button class="btn pri" id="dadd">Add code</button></div></div>'
      +'<div class="card"><h2>Free spelling & grammar check</h2><p class="mut sm">Runs on every upload (Claude Sonnet, your key in Proofs ⚙). This month: '+c.proof_checks+' pages, $'+c.proof_spent.toFixed(2)+'.</p><div class="fld"><label>Monthly limit ($)</label><input id="pc" inputmode="decimal" value="'+c.proof_cap+'"></div><div class="btns"><button class="btn pri" id="psave">Save</button></div></div>'
      +'<div class="card"><h2>Supplier order mailbox</h2><p class="mut sm">The email address you use to order from suppliers. SMR Admin reads it and matches their emails (confirmations, delays, tracking) to orders. Put our order number (SMR-P…) in each supplier order\'s reference.</p><div class="fld"><label>Email address</label><input id="be" value="'+esc(c.box.email)+'"></div><div class="fld"><label>Mail server (IMAP)</label><input id="bh" value="'+esc(c.box.host||'')+'" placeholder="e.g. the SiteGround server name"></div><div class="fld"><label>Password '+(c.box.set?'(saved; leave empty to keep)':'')+'</label><input id="bp" type="password" autocomplete="new-password"></div><div class="btns"><button class="btn pri" id="bsave">Save</button>'+(c.box.set?'<button class="btn" id="btest">Test</button>':'')+'</div></div>';
    $('#app').innerHTML=h;wireHead();
    var pm=function(){var v=function(k){return $('[data-pm="'+k+'"]').value};return {type:'model',min:+v('min'),base:+v('base'),bands:[[+v('b1h'),+v('b1p')],[0,+v('b2p')]],ends:v('ends').split(/[^0-9]+/).filter(Boolean).map(Number),maxDown:+v('maxDown'),cardPct:+v('cardPct'),cardFixed:+v('cardFixed')}};
    var showEx=function(ex){$('#pex').innerHTML=ex&&ex.length?'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr class="mut"><td>Your cost</td><td>Target profit</td><td>Customer pays</td><td>You make</td></tr>'+ex.map(function(e){return '<tr><td>£'+e.cost+'</td><td>£'+e.target.toFixed(2)+'</td><td><b>£'+e.price+'</b></td><td class="ok">£'+e.profit.toFixed(2)+'</td></tr>'}).join('')+'</table><p class="mut sm">Your cost here already includes the card fee.</p>':'<p class="bad sm">Check the figures.</p>'};
    showEx(c.examples);var pt;document.querySelectorAll('[data-pm]').forEach(function(i){i.oninput=function(){clearTimeout(pt);pt=setTimeout(function(){api('adm_price_try',{markup:pm()}).then(function(j){showEx(j.ok?j.examples:null)}).catch(function(){})},300)}});
    $('#msave').onclick=function(){api('adm_cfg',{markup:pm()}).then(function(){toast('Pricing saved');cfg()})};
    $('#mdef').onclick=function(){if(confirm('Put the standard pricing figures back?'))api('adm_cfg',{markup:'default'}).then(function(){toast('Saved');cfg()})};
    $('#ctsave').onclick=function(){api('adm_cfg',{contact:{whatsapp:$('#ctw').value,phone:$('#ctp').value,email:$('#cte').value}}).then(function(j){if(j&&j.ok===false)return;toast('Contact saved');cfg()})};
    $('#isave').onclick=function(){api('adm_cfg',{issue_days:$('#idays').value}).then(function(){toast('Saved')})};
    $('#csave').onclick=function(){api('adm_cfg',{checkout:$('#co').checked?1:0,email_customers:$('#ec').checked?1:0,push:$('#pu').checked?1:0}).then(function(){toast('Saved');cfg()})};
    $('#dlsave').onclick=function(){var bs={};document.querySelectorAll('[data-bsup]').forEach(function(i){bs[i.dataset.bsup]=i.value.trim()});api('adm_cfg',{buffer:$('#bf').value,extra_day:$('#xd').value,buffer_sup:bs,remind_days:$('#rdays').value,hold_days:$('#hdays').value}).then(function(){toast('Deadlines saved');cfg()})};
    $('#ssave').onclick=function(){var d={use_jobs_stripe:$('#uj').checked?1:0};if($('#sk').value.trim())d.stripe=$('#sk').value.trim();api('adm_cfg',d).then(function(){toast('Saved');cfg()})};
    if($('#sclr'))$('#sclr').onclick=function(){api('adm_cfg',{stripe:''}).then(function(){cfg()})};
    $('#dsave').onclick=function(){var d={};document.querySelectorAll('[data-del]').forEach(function(i){d[i.dataset.del]=d[i.dataset.del]||{};d[i.dataset.del][i.dataset.k]=i.value});api('adm_cfg',{delivery:d}).then(function(){toast('Saved')})};
    $('#dadd').onclick=function(){var cats=[].map.call(document.querySelectorAll('[data-dcat]:checked'),function(i){return i.dataset.dcat}),prods=[].map.call($('#dprod').selectedOptions,function(o){return o.value});api('adm_cfg',{discount:{code:$('#dc').value,type:$('#dt').value,value:$('#dv').value,min:$('#dmin').value,from:$('#df').value,until:$('#du').value,max:$('#dx2').value,cats:cats,products:prods}}).then(function(){toast('Code added');cfg()})};
    document.querySelectorAll('[data-dd]').forEach(function(b){b.onclick=function(){if(confirm('Delete '+b.dataset.dd+'?'))api('adm_cfg',{discount:{code:b.dataset.dd,delete:1}}).then(function(){cfg()})}});
    $('#psave').onclick=function(){api('adm_cfg',{proof_cap:$('#pc').value}).then(function(){toast('Saved')})};
    $('#bsave').onclick=function(){api('adm_cfg',{box:{email:$('#be').value,host:$('#bh').value,pass:$('#bp').value}}).then(function(){toast('Saved');cfg()})};
    if($('#btest'))$('#btest').onclick=function(){api('adm_box_test',{}).then(function(j){toast('Connected: '+j.count+' emails in the inbox')})};
  });
}
/* ---------- problems reported by customers ---------- */
function probs(){
  return api('adm_issues',{}).then(function(j){
    var L=j.issues;
    $('#app').innerHTML=head()+(L.length?L.map(function(i){return '<div class="card tap" data-pi="'+i.id+'"><div class="row"><b>'+esc(i.no)+' · '+esc(i.line?i.line.name:'Order')+'</b><span class="b '+(i.status==='open'?'red':'grn')+'">'+esc(i.sup_status_label)+'</span></div><div class="mut sm">'+esc(i.kind_label)+(i.qty?' · '+i.qty+' items':'')+' · '+esc(i.customer)+' · '+dt(i.at)+(i.files.length?' · '+i.files.length+' photos':'')+'</div></div>'}).join(''):'<div class="empty">No problems reported. 🎉</div>');
    wireHead();document.querySelectorAll('[data-pi]').forEach(function(c){c.onclick=function(){prob(+c.dataset.pi)}});
  });
}
function prob(id,set){
  return api('adm_issues',Object.assign({id:id},set||{})).then(function(j){var i=j.issue,l=i.line||{},p=i.proof;
    var ph=i.files.map(function(f){var u='/shop/api.php?a=file&o='+i.order_id+'&f='+encodeURIComponent(f.f);return '<a href="'+u+'" target="_blank"><img class="ph" src="'+u+'" alt=""></a>'}).join('');
    var meta=i.files.map(function(f){return '<div class="mut sm">'+esc(f.slot)+' · '+esc(f.taken||'no camera time')+' · sha256 '+esc(String(f.sha256||'').slice(0,16))+'…</div>'}).join('');
    var cm=i.customer_msgs[i.sup_status]||'';
    sheet('<h2>'+esc(i.no)+' · '+esc(i.kind_label)+'</h2><p class="mut sm">'+dt(i.at)+' · '+esc(i.customer)+(i.by_customer?' (sent by the customer)':' (logged by you)')+'</p>'
      +'<div class="spec">'+esc(l.name||'')+' × '+(l.qty||'')+'\n'+esc(l.spec||'')+'\n'+esc(l.supplier||'')+' order '+esc(l.sup_no||'not placed')+' · due '+esc(l.arrive||'')+'</div>'
      +'<p><b>'+(i.qty?i.qty+' items affected. ':'')+'</b>'+esc(i.note)+'</p><p class="mut sm">'+(i.still_have?'✓ Still has the items':'Hasn\'t said they still have the items')+'</p>'
      +(ph?'<h3>Photos</h3>'+ph+meta:'<p class="mut">No photos.</p>')
      +'<h3>Signed proof</h3>'+(p?'<p class="mut sm">'+esc(p.status)+' by '+esc(p.by)+' · '+esc(p.at)+'</p>':'<p class="mut sm">No signed proof on this item.</p>')
      +'<div class="btns"><a class="btn" href="/shop/api.php?a=adm_pack&id='+i.id+'">Download evidence pack (ZIP)</a></div>'
      +'<h3>Message to the supplier</h3><div class="spec">'+esc(i.supplier_msg)+'</div><div class="btns"><button class="btn" id="cpS">Copy</button></div>'
      +'<h3>Where it\'s up to</h3><select id="ss">'+Object.keys(j.labels||{new:'New',sent:'Sent to supplier',reprint:'Reprint agreed',refund:'Refund agreed',rejected:'Supplier rejected it',closed:'Closed'}).map(function(k){return '<option value="'+k+'"'+(k===i.sup_status?' selected':'')+'>'+esc((j.labels||{})[k]||k)+'</option>'}).join('')+'</select>'
      +'<div class="fld"><label>Supplier\'s answer (optional, goes in the customer message)</label><textarea id="sdec">'+esc(i.decision)+'</textarea></div><div class="btns"><button class="btn pri" id="sst">Save</button></div>'
      +(cm?'<h3>Message to the customer</h3><div class="spec">'+esc(cm)+'</div><div class="btns"><button class="btn" id="cpC">Copy</button>'+(i.phone?'<a class="btn grn" target="_blank" href="'+wa(i.phone,cm)+'">WhatsApp</a>':'')+(i.email?'<a class="btn" href="mailto:'+esc(i.email)+'?subject='+encodeURIComponent('Your order '+i.no)+'&body='+encodeURIComponent(cm)+'">Email</a>':'')+'</div>':'')
      +'<div class="btns"><button class="btn" id="pOpen">Open the order</button><button class="btn" id="pX">Close</button></div>');
    $('#cpS').onclick=function(){copy(i.supplier_msg)};if($('#cpC'))$('#cpC').onclick=function(){copy(cm)};
    $('#sst').onclick=function(){prob(id,{sup_status:$('#ss').value,decision:$('#sdec').value}).then(function(){toast('Saved');if(S.view==='probs'&&!S.cur)probs()})};
    $('#pOpen').onclick=function(){shut();S.cur=i.order_id;go()};$('#pX').onclick=shut;
  });
}
var h=location.hash.match(/^#o(\d+)$/);if(h)S.cur=+h[1];
go();
setInterval(function(){if(!document.hidden&&!S.cur&&S.view==='orders'&&!$('#sheet').classList.contains('on'))list()},60000);
})();
</script></body></html>

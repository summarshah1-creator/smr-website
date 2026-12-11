/* Stands in for the artifact's claude.use('sample') on smrgraphics.co.uk: the AI runs on our server (api.php). */
(function(){
 if(window.claude)return;
 function shrink(blob){return new Promise(function(res){var u=URL.createObjectURL(blob),im=new Image();im.onload=function(){var k=Math.min(1,1568/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.85))};im.onerror=function(){URL.revokeObjectURL(u);res(null)};im.src=u})}
 async function call(input,opts){opts=opts||{};var imgs=[];for(var b of (opts.images||[]).slice(0,2)){var d=await shrink(b);if(d)imgs.push(d)}
  var r=await fetch('api.php?a=ai',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({prompt:String(input),images:imgs,max:opts.max||2500})});
  var j=await r.json().catch(function(){return{}});if(!r.ok||j.error){var e=new Error(j.msg||j.error||'unavailable');e.code=r.status===429?'rate_limited':'unavailable';console.warn('AI:',j.msg||j.error);throw e}return{text:j.text||''}}
 function parse(t){t=String(t).replace(/```(?:json)?/g,'');var a=t.indexOf('['),o=t.indexOf('{');var s=(a>=0&&(o<0||a<o))?a:o;if(s<0)throw new Error('no json');var e=t.lastIndexOf(t[s]==='['?']':'}');try{return JSON.parse(t.slice(s,e+1))}catch(x){if(t[s]!=='[')throw x;var c=t.lastIndexOf('}');if(c<0)throw x;return JSON.parse(t.slice(s,c+1)+']')}}
 var sample=function(i,o){return call(i,o)};
 sample.json=async function(i,o){var r=await call(i+'\n\nReply with JSON only, no other words.',o);return parse(r.text)};
 sample.limits=async function(){return{images:true}};
 window.claude={use:async function(n){return n==='sample'?sample:null}};
})();

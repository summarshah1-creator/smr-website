/* Scene photos (offers, deals, rewards, Ramadan, empty states). Hotlinked from Unsplash (Unsplash licence: free to use, credit appreciated).
 One map for every choice; list mirrored in /home/claude/nasons/photos/USED-polish.md. Product pictures stay the Nasons Shopify CDN ones.
 Never pork or alcohol: every id here is the MAIN pick from unsplash-picks.txt (checked visually 17 Dec 2026).
 NFPhoto.img(key, {w, credit, cls}) → <figure> with a lazy <img>, a soft fallback colour and (when credit) a tiny "Photo: Unsplash" line. */
(function () {
  var P = {
    'offer-wings': { id: '1567620832903-9fc6debc209f', c: '#c8743a', alt: 'Chicken wings', name: 'chicken wings' },
    'offer-multibuy': { id: '1652545296821-09a023a9fd08', c: '#b8562e', alt: 'Peri peri chicken', name: 'peri peri chicken' },
    'offer-delivery': { id: '1601972602288-3be527b4f18a', c: '#3d5a4a', alt: 'Ordering on a phone', name: 'ordering food on phone' },
    'offer-bundle': { id: '1547573854-74d2a71d0826', c: '#7a5a3c', alt: 'A family dinner table', name: 'family dinner table' },
    'offer-first': { id: '1604719312566-8912e9227c6a', c: '#6b7d4f', alt: 'Grocery shopping', name: 'grocery shopping' },
    'offer-jummah': { id: '1589302168068-964664d93dc0', c: '#b07a2e', alt: 'Chicken biryani', name: 'chicken biryani' },
    'offer-ramadan': { id: '1773958731767-6429d39d9efb', c: '#5b3d2a', alt: 'An iftar table', name: 'iftar table' },
    'offer-trade': { id: '1622021142947-da7dedc7c39a', c: '#3a3a3a', alt: 'A takeaway kitchen', name: 'restaurant kitchen chef' },
    'rewards': { id: '1597417321971-45e034f7a993', c: '#6e2f22', alt: 'A butcher counter', name: 'butcher shop counter' },
    'ramadan': { id: '1536305030588-45dc07a2a372', c: '#4a3220', alt: 'Iftar food', name: 'iftar food' },
    'ramadan-dates': { id: '1691657917109-c6e027eac44a', c: '#6b3b1f', alt: 'Dates', name: 'dates fruit' },
    'eid': { id: '1719056230215-27bed3f19095', c: '#2f4a3a', alt: 'Eid', name: 'eid feast' },
    'empty-basket': { id: '1628102490959-a5b3c905fb9b', c: '#7c8a5a', alt: 'A basket of groceries', name: 'shopping basket groceries' },
    'empty-orders': { id: '1691256676376-357c3aa66c89', c: '#55606b', alt: 'Ordering on a phone', name: 'hands holding phone app' },
    'trade-bundle': { id: '1652862730784-bb2a6e862514', c: '#7a4a2a', alt: 'Takeaway food', name: 'takeaway food' },
    'trade-volume': { id: '1624364543842-b0472614eb68', c: '#c79a86', alt: 'Chicken wings', name: 'raw chicken wings' },
    'bundle-recipe': { id: '1589302168068-964664d93dc0', c: '#b07a2e', alt: 'Chicken biryani', name: 'chicken biryani' },
    'bundle-basics': { id: '1605908580297-f3e1c02e64ff', c: '#9c5a32', alt: 'Grilled chicken', name: 'grilled chicken thighs' },
    'bundle-party': { id: '1532636875304-0c89119d9b4d', c: '#8a4a2a', alt: 'A kebab platter', name: 'kebab platter' }
  };
  function url(id, w, fp) { return 'https://images.unsplash.com/photo-' + id + '?w=' + (w || 800) + '&q=80&auto=format&fit=crop' + (fp ? '&crop=focalpoint&fp-x=' + fp[0] + '&fp-y=' + fp[1] : '&crop=entropy'); }
  function srcset(id, fp) { return [600, 1200, 1800].map(function (w) { return url(id, w, fp) + ' ' + w + 'w'; }).join(', '); }
  /* Offer banners made for Nasons (owner approved, 17 Dec 2026): local files, each one different */
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/photos\.js.*$/, '');
  var LOCAL = { 'offer-wings': ['wings', 'Peri peri chicken wings in a butcher\u2019s tray'], 'offer-multibuy': ['marinated', 'Three tubs of marinated chicken'],
    'offer-bundle': ['family', 'Two whole chickens, mince, naan and a drink'], 'offer-jummah': ['jummah', 'Chicken, sella rice and biryani spices'],
    'offer-ramadan': ['iftar', 'Iftar tray with seekh kebabs, wings, dates and naan'] };
  function local(key, o) {
    var L = LOCAL[key]; var f = document.createElement('figure'); f.className = 'nfph' + (o.cls ? ' ' + o.cls : ''); f.style.backgroundColor = '#F2EDE3';
    var i = document.createElement('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = o.alt != null ? o.alt : L[1];
    i.src = BASE + 'img/offers/' + L[0] + '.webp'; i.srcset = BASE + 'img/offers/' + L[0] + '-800.webp 800w, ' + BASE + 'img/offers/' + L[0] + '.webp 1600w';
    i.sizes = o.sizes || '(min-width: 960px) 600px, 100vw'; i.style.objectPosition = '72% 50%';
    i.onload = function () { f.classList.add('ld'); }; i.onerror = function () { i.remove(); };
    f.appendChild(i); return f;
  }
  function img(key, o) {
    o = o || {};
    if (LOCAL[key]) return local(key, o);
    if (window.NFArt && NFArt.has(key) && !(o && o.photo)) return NFArt.fig(key, o.cls);   // drawn graphic: photos only where they add something (owner 17 Dec)
    var p = P[key]; var f = document.createElement('figure'); f.className = 'nfph' + (o.cls ? ' ' + o.cls : ''); f.style.backgroundColor = p ? p.c : '#d9d1c1';
    if (!p) return f;
    var i = document.createElement('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = o.alt != null ? o.alt : ''; i.src = url(p.id, 1200, p.fp); i.srcset = srcset(p.id, p.fp); i.sizes = o.sizes || '(min-width: 960px) 50vw, 100vw'; if (p.pos) i.style.objectPosition = p.pos; i.referrerPolicy = 'no-referrer';
    i.onload = function () { f.classList.add('ld'); }; i.onerror = function () { i.remove(); f.classList.add('nf-noimg'); };
    f.appendChild(i);
    if (o.credit) { var c = document.createElement('figcaption'); c.textContent = 'Photo: Unsplash'; f.appendChild(c); }
    return f;
  }
  var css = '.nfph{position:relative;margin:0;overflow:hidden;background:#d9d1c1}.nfph img{display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .45s ease}.nfph.ld img{opacity:1}' +
    '.nfph figcaption{position:absolute;right:6px;bottom:4px;font:600 9px/1.2 system-ui,sans-serif;color:rgba(255,255,255,.85);text-shadow:0 1px 2px rgba(0,0,0,.6);letter-spacing:.02em;pointer-events:none}' +
    '[dir=rtl] .nfph figcaption{right:auto;left:6px}@media (prefers-reduced-motion:reduce){.nfph img{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  window.NFPhoto = { map: P, url: url, srcset: srcset, img: img };
})();

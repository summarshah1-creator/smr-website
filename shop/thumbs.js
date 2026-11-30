/* Product pictures for products without a photo scene: drawn on a canvas in the SMR sample style
   (black / white / green rotation, real SMR Graphics & Print logo), at the product's real shape.
   Thumb.get(p, size) -> Promise<dataURL>. p needs id, name, kind (and mm for flat items). */
(function () {
  const cache = new Map();
  const ld = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const LOGO = { w: ld('img/smr-graphics-print.svg'), k: ld('img/smr-graphics-print-dark.svg'), m: ld('img/smr-graphics-print-mono.svg') };
  const fontsReady = (document.fonts && document.fonts.ready) || Promise.resolve();
  function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  const SCHEMES = ['dark', 'light', 'green'];
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function shadow(g, on, blur = 18, y = 8) { g.shadowColor = on ? 'rgba(20,30,20,.28)' : 'transparent'; g.shadowBlur = on ? blur : 0; g.shadowOffsetY = on ? y : 0; }
  // The SMR sample artwork in 12 fixed layouts (3 colour schemes x 4), fitted to any w x h without stretching.
  // 0-3 black with green: stripe middle / stripe bottom / stripe top / black top + white strip
  // 4-7 white with green: circle + logo top / logo centre + circle low / side band / green frame
  // 8-11 all green, framed, one-colour logo: logo top / logo centre / white band / double frame
  function art(g, x, y, w, h, v, logos, label, small) {
    v = ((v | 0) % 12 + 12) % 12;
    const u = Math.min(w, h) / 100, long = w / h > 2.6 || h / w > 2.6, land = w > h;
    const G = () => { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#7bdc3c'); gr.addColorStop(1, '#10b981'); return gr; };
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const scheme = v < 4 ? 'dark' : v < 8 ? 'light' : 'green';
    g.fillStyle = scheme === 'dark' ? '#111114' : scheme === 'light' ? '#fbfbf8' : G(); g.fillRect(x, y, w, h);
    let logo = scheme === 'dark' ? logos.w : scheme === 'light' ? logos.k : logos.m;
    let ink = scheme === 'dark' ? '#f4f4f2' : '#0d1f14', sub = scheme === 'dark' ? '#9a9aa3' : scheme === 'light' ? '#6b716a' : 'rgba(13,31,20,.75)';
    let lx, ly, lw, lc = false, tx, ty, talign = 'left', tw, logoBottom = -1e9;   // logo box, text anchor
    const frame = (inset, lwid) => { g.strokeStyle = scheme === 'green' ? 'rgba(255,255,255,.9)' : '#2fae4f'; g.lineWidth = Math.max(1.5, u * lwid); g.strokeRect(x + u * inset, y + u * inset, w - u * inset * 2, h - u * inset * 2); };
    if (long) {   // banners: logo at one end, name along the rest
      if (scheme === 'dark') { g.fillStyle = G(); const b0 = v % 2 ? .62 : .4; g.fillRect(x + w * b0, y, w * (1 - b0), h); if (v % 2) { ink = '#f4f4f2'; } }
      if (scheme === 'light') { g.fillStyle = '#5fc33b'; g.beginPath(); g.arc(x + w * .96, y + h * .1, h * .9, 0, 7); g.fill(); }
      if (scheme === 'green') frame(6, 1.2);
      const vert = h > w;
      if (!vert) { lw = Math.min(w * .3, h * 3.2); lx = x + w * .05; ly = y + h / 2; lc = 'midleft'; tx = x + w * .44; ty = y + h * .55; tw = w * .5; if (scheme === 'dark' && v % 2 === 0) ink = '#0d1f14'; }
      else { lw = w * .8; lx = x + w * .1; ly = y + h * .1; tx = x + w / 2; ty = y + h * .5; tw = w * .84; talign = 'center'; }
    } else if (scheme === 'dark') {
      const band = (t0, t1) => { const sk = h * .04; g.fillStyle = G(); g.beginPath(); g.moveTo(x, y + h * t0 + sk); g.lineTo(x + w, y + h * t0); g.lineTo(x + w, y + h * t1 - sk); g.lineTo(x, y + h * t1); g.fill(); };
      if (v === 0) { band(.3, .72); lw = w * .58; lx = x + w * .08; ly = y + h * .07; tx = x + w * .08; ty = y + h * .54; tw = w * .84; ink = '#0d1f14'; }
      if (v === 1) { band(.74, .9); lw = w * .6; lx = x + w * .08; ly = y + h * .08; tx = x + w * .08; ty = y + h * .5; tw = w * .84; }
      if (v === 2) { g.fillStyle = G(); g.fillRect(x, y, w, h * .2); logo = logos.m; lw = w * .5; lx = x + w * .08; ly = y + h * .045; tx = x + w * .08; ty = y + h * .58; tw = w * .84; }
      if (v === 3) { g.fillStyle = '#fbfbf8'; g.fillRect(x, y + h * .7, w, h * .3); g.fillStyle = G(); g.fillRect(x, y + h * .7, w, Math.max(2, h * .012)); lw = w * .62; lx = x + (w - w * .62) / 2; ly = y + h * .12; tx = x + w / 2; ty = y + h * .5; tw = w * .84; talign = 'center'; sub = '#6b716a'; }
    } else if (scheme === 'light') {
      if (v === 4) { g.fillStyle = '#5fc33b'; g.beginPath(); g.arc(x + w * .92, y + h * .08, Math.min(w, h) * .42, 0, 7); g.fill(); lw = w * .56; lx = x + w * .08; ly = y + h * .08; tx = x + w * .08; ty = y + h * .58; tw = w * .84; }
      if (v === 5) { g.fillStyle = '#5fc33b'; g.beginPath(); g.arc(x + w * .05, y + h * .98, Math.min(w, h) * .5, 0, 7); g.fill(); lw = w * .64; lx = x + w * .18; ly = y + h * .34; tx = x + w / 2; ty = y + h * .58; tw = w * .84; talign = 'center'; }
      if (v === 6) { g.fillStyle = G(); if (land) g.fillRect(x, y, w, h * .16); else g.fillRect(x, y, w * .14, h); lw = w * (land ? .44 : .58); lx = x + w * (land ? .08 : .22); ly = y + h * (land ? .24 : .08); tx = x + w * (land ? .08 : .22); ty = y + h * .62; tw = w * (land ? .84 : .7); }
      if (v === 7) { frame(5, 1.6); lw = w * .58; lx = x + w * .21; ly = y + h * .26; tx = x + w / 2; ty = y + h * .62; tw = w * .76; talign = 'center'; }
    } else {
      if (v === 8) { frame(5, 1.2); lw = w * .6; lx = x + w * .2; ly = y + h * .12; tx = x + w / 2; ty = y + h * .58; tw = w * .76; talign = 'center'; }
      if (v === 9) { frame(5, 1.2); lw = w * .66; lx = x + w * .17; ly = y + h * .36; tx = x + w / 2; ty = y + h * .66; tw = w * .76; talign = 'center'; }
      if (v === 10) { g.fillStyle = '#fbfbf8'; g.fillRect(x, y + h * .66, w, h * .22); lw = w * .6; lx = x + w * .08; ly = y + h * .1; tx = x + w * .08; ty = y + h * .78; tw = w * .84; }
      if (v === 11) { frame(4, 1); frame(7, .5); lw = w * .5; lx = x + w * .1; ly = y + h * .1; tx = x + w * .1; ty = y + h * .8; tw = w * .8; }
    }
    if (logo && lw > 8) {
      let lh = lw * logo.height / logo.width;
      if (!long && lh > h * .18) { lh = h * .18; lw = lh * logo.width / logo.height; if (talign === 'center' || v === 5 || v === 7 || v === 9 || v === 3) lx = x + (w - lw) / 2; }
      g.drawImage(logo, lx, lc === 'midleft' ? ly - lh / 2 : ly, lw, lh);
      if (lc !== 'midleft' && !(long && h > w)) logoBottom = ly + lh;
      if (long && h > w) logoBottom = ly + lh;
    }
    if (label) {
      g.fillStyle = ink; g.textAlign = talign; g.textBaseline = 'alphabetic';
      let fs = Math.min(u * (long ? 34 : 14), (tw || w * .8) / 5); g.font = `700 ${fs}px Poppins, sans-serif`;
      const words = label.split(' '); let lines;
      const wrap = () => { lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > tw && cur) { lines.push(cur); cur = wd; } else cur = t; } lines.push(cur); };
      wrap(); while ((lines.length > 3 || lines.some(l => g.measureText(l).width > tw)) && fs > 6) { fs *= .9; g.font = `700 ${fs}px Poppins, sans-serif`; wrap(); }
      const lh_ = fs * 1.12; let first = ty - (lines.length - 1) / 2 * lh_;
      if (first - fs * .85 < logoBottom + fs * .35) first = logoBottom + fs * 1.2;
      if (first + (lines.length - 1) * lh_ > y + h * .93) { const k = (y + h * .93 - logoBottom - fs * 1.2) / ((lines.length - 1) * lh_ + fs); if (k < 1) { fs *= Math.max(.5, k); g.font = `700 ${fs}px Poppins, sans-serif`; first = logoBottom + fs * 1.2; } }
      lines.forEach((l, i) => g.fillText(l, tx, first + i * fs * 1.12));
      if (!small && !long && h > 120) {
        const f2 = Math.max(7, u * 2.4); g.font = `600 ${f2}px Manrope, sans-serif`; g.fillStyle = v === 3 ? '#6b716a' : sub;
        g.textAlign = 'left'; g.fillText('Your artwork goes here.', x + w * .08, y + h - h * .05);
        g.textAlign = 'right'; g.fillText('smrstudios.co.uk', x + w * .92, y + h - h * .05);
        g.fillText('SAMPLE MOCK-UP', x + w * .92, y + h * .045 + f2);
      }
    }
    g.restore();
  }
  window.SMRArt = { draw: art, logos: () => Promise.all([LOGO.w, LOGO.k, LOGO.m]).then(([w, k, m]) => ({ w, k, m })) };
  function fitRect(mm, maxW, maxH) { const a = mm ? mm[0] / mm[1] : .7071; let w = maxW, h = w / a; if (h > maxH) { h = maxH; w = h * a; } return [w, h]; }
  const shortName = n => n.replace(/\s*\(.*?\)\s*/g, ' ').replace(/[:–].*$/, '').replace(/ & Leaflets$/, '').trim();
  const BGC = v => (v % 12) < 4 ? '#111114' : (v % 12) < 8 ? '#fbfbf8' : '#2fb856';

  function draw(g, S, p, logos) {
    const sc = p.v != null ? p.v : hash(p.id) % 12, k = p.kind || 'sheet', L = shortName(p.name), c = S / 2;
    const bg = g.createLinearGradient(0, 0, 0, S); bg.addColorStop(0, '#f3f4ef'); bg.addColorStop(1, '#e4e7df'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
    const mm = p.fixedMM || (Array.isArray(p.mm) ? p.mm : p.mm && Object.values(p.mm)[0]) || null;
    const A = (x, y, w, h, lab = L) => art(g, x, y, w, h, sc, logos, lab, true);
    const box = (x, y, w, h, col, r = 6) => { g.fillStyle = col; rr(g, x, y, w, h, r); g.fill(); };
    g.save(); g.lineJoin = 'round';
    switch (k) {
      case 'sheet': case 'event': case 'menu': case 'pad': case 'promo': default: {
        const [w, h] = fitRect(mm, S * .56, S * .7);
        g.save(); g.translate(c + S * .05, c); g.rotate(.06); shadow(g, 1); box(-w / 2, -h / 2, w, h, '#fff', 3); g.restore();
        g.save(); g.translate(c - S * .03, c); g.rotate(-.04); shadow(g, 1); box(-w / 2, -h / 2, w, h, '#fff', 3); shadow(g, 0); A(-w / 2, -h / 2, w, h); g.restore();
        if (k === 'pad') { g.save(); g.translate(c - S * .03, c); g.rotate(-.04); g.fillStyle = '#2a2d2b'; g.fillRect(-w / 2, -h / 2 - 6, w, 10); g.restore(); }
        break; }
      case 'poster': case 'sign': {
        const [w, h] = fitRect(mm, S * .62, S * .74);
        if (k === 'poster') { g.fillStyle = '#ecebe4'; g.fillRect(0, 0, S, S); }
        shadow(g, 1, 22, 10); box(c - w / 2, c - h / 2, w, h, '#fff', k === 'sign' ? 8 : 2); shadow(g, 0); A(c - w / 2, c - h / 2, w, h);
        if (k === 'poster') { g.fillStyle = 'rgba(235,225,190,.8)'; [[-1, -1], [1, -1]].forEach(([sx]) => { g.save(); g.translate(c + sx * (w / 2 - 6), c - h / 2); g.rotate(sx * .5); g.fillRect(-16, -6, 32, 12); g.restore(); }); }
        else { g.fillStyle = '#9aa0a6'; g.fillRect(c - w / 2 + 6, c + h / 2, 4, S * .1); g.fillRect(c + w / 2 - 10, c + h / 2, 4, S * .1); }
        break; }
      case 'folded': {
        const [w, h] = fitRect(mm ? [mm[0] / 2, mm[1]] : [99, 210], S * .26, S * .66), x0 = c - w * 1.5;
        shadow(g, 1);
        for (let i = 0; i < 3; i++) { g.save(); g.translate(x0 + i * w, c - h / 2 + (i % 2 ? 10 : 0)); g.transform(1, (i % 2 ? -1 : 1) * .06, 0, 1, 0, 0); box(0, 0, w, h, i % 2 ? '#f0f0ec' : '#fff', 2); shadow(g, 0); if (i === 0) A(0, 0, w, h); else { g.fillStyle = 'rgba(0,0,0,' + (i % 2 ? .07 : .02) + ')'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9cdc4'; for (let l = 0; l < 6; l++) g.fillRect(w * .15, h * (.25 + l * .09), w * .7, 3); } g.restore(); }
        break; }
      case 'booklet': {
        const [w, h] = fitRect(mm, S * .5, S * .66);
        shadow(g, 1); for (let i = 4; i > 0; i--) box(c - w / 2 + i * 3, c - h / 2 + i * 2, w, h, i % 2 ? '#f2f2ee' : '#fff', 2);
        shadow(g, 0); A(c - w / 2, c - h / 2, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(c - w / 2, c - h / 2, 4, h);
        break; }
      case 'bizcard': {
        const [w, h] = fitRect(mm ? [Math.max(...mm), Math.min(...mm)] : [85, 55], S * .6, S * .4);
        g.save(); g.translate(c + 18, c + 30); g.rotate(.12); shadow(g, 1); box(-w / 2, -h / 2, w, h, sc === 'light' ? '#121513' : '#fff', 4); g.restore();
        g.save(); g.translate(c - 10, c - 14); g.rotate(-.08); shadow(g, 1); box(-w / 2, -h / 2, w, h, '#fff', 4); shadow(g, 0); A(-w / 2, -h / 2, w, h); g.restore();
        break; }
      case 'card': case 'calendar': {
        const [w, h] = fitRect(mm, S * .42, S * .56);
        g.save(); g.translate(c + 40, c + 30); g.rotate(.1); shadow(g, 1); box(-w / 2 - 8, -h / 2 + 30, w + 16, h * .72, '#efe8da', 3); g.restore();
        shadow(g, 1); g.fillStyle = '#e9e9e4'; g.beginPath(); g.moveTo(c - w / 2 + 14, c - h / 2 + 10); g.lineTo(c + w / 2 + 14, c - h / 2 + 10); g.lineTo(c + w / 2 + 4, c + h / 2); g.lineTo(c - w / 2 + 4, c + h / 2); g.fill();
        box(c - w / 2 - 10, c - h / 2, w, h, '#fff', 2); shadow(g, 0); A(c - w / 2 - 10, c - h / 2, w, h);
        if (k === 'calendar') { g.strokeStyle = '#555'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(c - w / 2 - 4 + i * (w - 12) / 11, c - h / 2, 4, Math.PI, 0); g.stroke(); } }
        break; }
      case 'sticker': {
        const R = S * .19;
        [[c - 70, c - 50, 1], [c + 75, c - 20, 0], [c - 10, c + 85, 2]].forEach(([x, y, t], i) => {
          shadow(g, 1, 10, 4); g.fillStyle = '#fff'; g.beginPath(); if (t === 0) rr(g, x - R, y - R * .7, R * 2, R * 1.4, 14); else g.arc(x, y, R, 0, 7); g.fill(); shadow(g, 0);
          if (t === 0) { A(x - R + 5, y - R * .7 + 5, R * 2 - 10, R * 1.4 - 10, i === 0 ? L : ''); } else { g.fillStyle = BGC(sc); g.beginPath(); g.arc(x, y, R - 5, 0, 7); g.fill(); const q = (R - 5) * 1.38; A(x - q / 2, y - q / 2, q, q, i === 0 ? L : ''); } });
        break; }
      case 'box': {
        const w = S * .42, h = S * .32, d = S * .16, x = c - w / 2 - d / 3, y = c - h / 2 + d / 3;
        shadow(g, 1); g.fillStyle = '#d9d5cb'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - d * .6); g.lineTo(x + w + d, y - d * .6); g.lineTo(x + w, y); g.fill();
        g.fillStyle = '#bdb8ac'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w + d, y - d * .6); g.lineTo(x + w + d, y + h - d * .6); g.lineTo(x + w, y + h); g.fill();
        box(x, y, w, h, '#fff', 0); shadow(g, 0); A(x, y, w, h);
        break; }
      case 'roller': case 'flag': case 'banner': case 'gazebo': case 'aboard': case 'cloth': case 'stand': {
        if (k === 'roller' || k === 'stand') { const w = S * .34, h = S * .74; shadow(g, 1); box(c - w / 2, c - h / 2 - 10, w, h, '#fff', 2); shadow(g, 0); A(c - w / 2, c - h / 2 - 10, w, h); g.fillStyle = '#7c8186'; rr(g, c - w / 2 - 10, c + h / 2 - 12, w + 20, 18, 6); g.fill(); }
        else if (k === 'flag') { g.fillStyle = '#6d7277'; g.fillRect(c - S * .2, S * .08, 5, S * .84); g.save(); g.beginPath(); g.moveTo(c - S * .19, S * .1); g.quadraticCurveTo(c + S * .28, S * .08, c + S * .22, S * .5); g.lineTo(c + S * .1, S * .78); g.lineTo(c - S * .19, S * .78); g.closePath(); shadow(g, 1); g.fillStyle = '#fff'; g.fill(); shadow(g, 0); g.clip(); A(c - S * .2, S * .08, S * .44, S * .72); g.restore(); }
        else if (k === 'banner') { const w = S * .8, h = S * .36; shadow(g, 1); box(c - w / 2, c - h / 2, w, h, '#fff', 2); shadow(g, 0); A(c - w / 2, c - h / 2, w, h); g.fillStyle = '#9aa0a6'; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { g.beginPath(); g.arc(c - w / 2 + 8 + a * (w - 16), c - h / 2 + 8 + b * (h - 16), 4, 0, 7); g.fill(); }); }
        else if (k === 'gazebo') { const w = S * .7; g.fillStyle = '#7c8186'; g.fillRect(c - w / 2 + 6, c - 20, 6, S * .36); g.fillRect(c + w / 2 - 12, c - 20, 6, S * .36); shadow(g, 1); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c - w / 2, c - 20); g.lineTo(c, c - S * .32); g.lineTo(c + w / 2, c - 20); g.fill(); shadow(g, 0); g.fillStyle = BGC(sc); g.beginPath(); g.moveTo(c - w / 2 + 4, c - 22); g.lineTo(c, c - S * .32 + 6); g.lineTo(c + w / 2 - 4, c - 22); g.fill(); shadow(g, 1); box(c - w / 2, c - 26, w, S * .14, '#fff', 0); shadow(g, 0); A(c - w / 2, c - 26, w, S * .14); }
        else if (k === 'aboard') { const w = S * .46, h = S * .62; g.fillStyle = '#5b6066'; g.beginPath(); g.moveTo(c - w / 2, c + h / 2 + 6); g.lineTo(c - w / 2 + 14, c - h / 2 - 6); g.lineTo(c + w / 2 - 14, c - h / 2 - 6); g.lineTo(c + w / 2, c + h / 2 + 6); g.fill(); shadow(g, 1); box(c - w / 2 + 18, c - h / 2 + 6, w - 36, h - 18, '#fff', 0); shadow(g, 0); A(c - w / 2 + 18, c - h / 2 + 6, w - 36, h - 18); }
        else { const w = S * .74, h = S * .36; g.fillStyle = '#c8bfae'; g.fillRect(c - w / 2 - 10, c - h / 2 - 12, w + 20, 14); shadow(g, 1); box(c - w / 2, c - h / 2, w, h, '#fff', 0); shadow(g, 0); A(c - w / 2, c - h / 2, w, h); }
        break; }
      case 'mug': case 'bottle': case 'gadget': case 'usb': case 'pen': case 'scraper': case 'mat': case 'badge': case 'cushion': case 'bookmark': case 'hanger': case 'lanyard': {
        if (k === 'mug') { const w = S * .4, h = S * .44; g.strokeStyle = '#e8e8e4'; g.lineWidth = 18; g.beginPath(); g.arc(c + w / 2, c, h * .24, -1.2, 1.2); g.stroke(); shadow(g, 1); box(c - w / 2, c - h / 2, w, h, '#fafaf7', 10); shadow(g, 0); A(c - w / 2 + 10, c - h * .3, w - 20, h * .6); }
        else if (k === 'bottle') { const w = S * .24, h = S * .64; g.fillStyle = '#3c4043'; rr(g, c - w * .3, c - h / 2 - 22, w * .6, 30, 6); g.fill(); shadow(g, 1); box(c - w / 2, c - h / 2, w, h, '#f4f5f3', 18); shadow(g, 0); A(c - w / 2 + 6, c - h * .2, w - 12, h * .45); }
        else if (k === 'pen') { g.save(); g.translate(c, c); g.rotate(-.7); shadow(g, 1); box(-S * .36, -11, S * .72, 22, '#fff', 11); shadow(g, 0); g.fillStyle = '#20241f'; g.fillRect(S * .2, -11, S * .12, 22); A(-S * .2, -8, S * .36, 16, ''); g.restore(); }
        else if (k === 'lanyard') { g.strokeStyle = '#2e7d32'; g.lineWidth = 14; g.beginPath(); g.moveTo(c - S * .2, S * .06); g.lineTo(c - 14, c); g.moveTo(c + S * .2, S * .06); g.lineTo(c + 14, c); g.stroke(); shadow(g, 1); box(c - S * .17, c, S * .34, S * .22, '#fff', 6); shadow(g, 0); A(c - S * .17, c, S * .34, S * .22); }
        else if (k === 'badge') { shadow(g, 1); g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, S * .3, 0, 7); g.fill(); shadow(g, 0); g.fillStyle = BGC(sc); g.beginPath(); g.arc(c, c, S * .28, 0, 7); g.fill(); const q = S * .28 * 1.38; A(c - q / 2, c - q / 2, q, q); }
        else if (k === 'bookmark' || k === 'hanger') { const w = k === 'hanger' ? S * .3 : S * .16, h = S * .7; shadow(g, 1); box(c - w / 2, c - h / 2, w, h, '#fff', 4); shadow(g, 0); A(c - w / 2, c - h / 2 + (k === 'hanger' ? h * .26 : 0), w, h * (k === 'hanger' ? .74 : 1)); if (k === 'hanger') { g.fillStyle = '#e4e7df'; g.beginPath(); g.arc(c, c - h / 2 + h * .12, w * .22, 0, 7); g.fill(); } }
        else { const w = k === 'usb' ? S * .22 : k === 'gadget' ? S * .32 : S * .62, h = k === 'usb' ? S * .5 : k === 'gadget' ? S * .56 : k === 'mat' ? S * .5 : S * .4; shadow(g, 1); box(c - w / 2, c - h / 2, w, h, k === 'gadget' || k === 'usb' ? '#2a2d2b' : '#fff', 14); shadow(g, 0); A(c - w / 2 + 8, c - h / 2 + 8, w - 16, h - 16); }
        break; }
      case 'bag': case 'tee': case 'cap': case 'umbrella': case 'glasses': case 'chair': {
        const fill = '#f7f7f3';
        if (k === 'bag') { g.strokeStyle = '#d8cfb8'; g.lineWidth = 9; g.beginPath(); g.arc(c, c - S * .16, S * .14, Math.PI, 0); g.stroke(); shadow(g, 1); box(c - S * .27, c - S * .16, S * .54, S * .56, '#efe6d2', 4); shadow(g, 0); A(c - S * .18, c - S * .06, S * .36, S * .36); }
        else if (k === 'tee') { shadow(g, 1); g.fillStyle = fill; g.beginPath(); g.moveTo(c - 60, c - 120); g.lineTo(c - 140, c - 70); g.lineTo(c - 110, c - 20); g.lineTo(c - 80, c - 40); g.lineTo(c - 80, c + 140); g.lineTo(c + 80, c + 140); g.lineTo(c + 80, c - 40); g.lineTo(c + 110, c - 20); g.lineTo(c + 140, c - 70); g.lineTo(c + 60, c - 120); g.quadraticCurveTo(c, c - 80, c - 60, c - 120); g.fill(); shadow(g, 0); A(c - 50, c - 50, 100, 100); }
        else if (k === 'cap') { shadow(g, 1); g.fillStyle = '#2a2d2b'; g.beginPath(); g.arc(c, c + 20, S * .26, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(c + S * .18, c + 22, S * .2, 18, 0, 0, 7); g.fill(); shadow(g, 0); A(c - S * .12, c - S * .14, S * .24, S * .14, ''); }
        else if (k === 'umbrella') { g.fillStyle = '#555'; g.fillRect(c - 3, c - 20, 6, S * .36); shadow(g, 1); g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, S * .36, Math.PI, 0); g.fill(); shadow(g, 0); g.fillStyle = BGC(sc); g.beginPath(); g.arc(c, c, S * .35, Math.PI, 0); g.fill(); A(c - S * .25, c - S * .25, S * .5, S * .22); }
        else if (k === 'glasses') { g.fillStyle = '#1f2321'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(c + s * 62, c, 52, 40, 0, 0, 7); g.fill(); }); g.fillRect(c - 14, c - 16, 28, 8); A(c - 70, c + 60, 140, 40, ''); }
        else { g.strokeStyle = '#8a6b4a'; g.lineWidth = 10; g.beginPath(); g.moveTo(c - 90, c + 130); g.lineTo(c - 50, c - 110); g.moveTo(c + 90, c + 130); g.lineTo(c + 50, c - 110); g.stroke(); shadow(g, 1); box(c - 60, c - 100, 120, 170, '#fff', 2); shadow(g, 0); A(c - 60, c - 100, 120, 170); }
        break; }
    }
    g.restore();
  }
  window.Thumb = {
    get(p, size = 400) {
      const key = p.id + ':' + size;
      if (!cache.has(key)) cache.set(key, Promise.all([LOGO.w, LOGO.k, LOGO.m, fontsReady]).then(([w, k, m]) => {
        const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
        g.scale(size / 400, size / 400); draw(g, 400, p, { w, k, m });
        return cv.toDataURL('image/webp', .85);
      }));
      return cache.get(key);
    },
    // fill every <img data-thumb="id"> on the page
    fill(root, byId) { (root || document).querySelectorAll('img[data-thumb]').forEach(im => { const p = byId(im.dataset.thumb); im.removeAttribute('data-thumb'); if (p) Thumb.get(p, +(im.dataset.size || 400)).then(u => { im.src = u; }); }); }
  };
})();

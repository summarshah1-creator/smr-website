// Live mock-up: puts the customer's artwork onto a real product photo.
// Each scene = photo + quad (print area corners) + shade map (multiply) + occluder layer (fingers, eyelets).
(function () {
  // Solve the 3x3 homography taking the unit rectangle (0,0)-(w,h) to quad q[0..3] (TL,TR,BR,BL).
  function homography(w, h, q) {
    const src = [[0, 0], [w, 0], [w, h], [0, h]];
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = q[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    // Gaussian elimination
    for (let c = 0; c < 8; c++) {
      let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
      for (let r = 0; r < 8; r++) if (r !== c) {
        const f = A[r][c] / A[c][c];
        for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    const s = b.map((v, i) => v / A[i][i]);
    return [s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], 1];
  }
  function matrix3d(H) {
    const [a, b, c, d, e, f, g, h, i] = H;
    // column-major 4x4 for CSS
    return `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,${i})`;
  }
  // scene pictures carry the build number so a new occluder (fingers) reaches phones straight away
  const SV = () => window.SHOP_BUILD ? '?v=' + window.SHOP_BUILD : '';
  let SCENES = null;
  async function scenes() {
    if (!SCENES) SCENES = await fetch('scenes/scenes.json' + (window.SHOP_BUILD ? '?v=' + window.SHOP_BUILD : '')).then(r => r.json());
    return SCENES;
  }
  // Build the stage element for a scene. art = object URL / data URL of the customer's design (or null for the photo only)
  async function stage(key, art, aspect) {
    const S = (await scenes())[key];
    const el = document.createElement('div');
    el.className = 'mk-stage';
    el.style.aspectRatio = S.w + '/' + S.h;
    el.innerHTML = `<img class="mk-base" src="scenes/${key}.webp${SV()}" alt="${S.name}" draggable="false">`;
    if (art) {
      const cx=S.quad.reduce((a,p)=>a+p[0],0)/4, cy=S.quad.reduce((a,p)=>a+p[1],0)/4;
      const q = S.quad.map(([x,y])=>{const d=Math.hypot(x-cx,y-cy)||1;return [x+(x-cx)/d*2.5,y+(y-cy)/d*2.5];});
      // size the art box to the real product shape so the design is not stretched
      const w = 1000, h = Math.round(1000 / (aspect || 1));
      const box = document.createElement('div');
      box.className = 'mk-art' + (S.shape === 'circle' ? ' circle' : '');
      box.style.width = w + 'px'; box.style.height = h + 'px';
      box.style.transform = matrix3d(homography(w, h, q));
      box.innerHTML = `<img src="${art}" alt="">`;
      const wrap = document.createElement('div'); wrap.className = 'mk-scale';
      wrap.style.width = S.w + 'px'; wrap.style.height = S.h + 'px';
      wrap.appendChild(box);
      wrap.insertAdjacentHTML('beforeend', `<img class="mk-shade" src="scenes/${key}-shade.webp${SV()}" alt=""><img class="mk-occ" src="scenes/${key}-occ.webp${SV()}" alt="">`);
      el.appendChild(wrap);
      const fit = () => { wrap.style.transform = `scale(${el.clientWidth / S.w})`; };
      new ResizeObserver(fit).observe(el); requestAnimationFrame(fit);
    }
    return el;
  }
  // Flatten to a downloadable JPEG (canvas). Art is drawn through the same homography with a fine mesh.
  async function download(key, artImg, aspect, filename) {
    const S = (await scenes())[key];
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const [base, shade, occ] = await Promise.all([load(`scenes/${key}.webp${SV()}`), load(`scenes/${key}-shade.webp${SV()}`), load(`scenes/${key}-occ.webp${SV()}`)]);
    const c = document.createElement('canvas'); c.width = S.w; c.height = S.h;
    const g = c.getContext('2d'); g.drawImage(base, 0, 0);
    // art layer on its own canvas, warped with triangle mesh
    const a = document.createElement('canvas'); a.width = S.w; a.height = S.h; const ag = a.getContext('2d');
    const w = 1000, h = Math.round(1000 / (aspect || 1));
    const src = document.createElement('canvas'); src.width = w; src.height = h; const sg = src.getContext('2d');
    // cover-fit the artwork into the product shape
    const r = Math.max(w / artImg.naturalWidth, h / artImg.naturalHeight);
    sg.drawImage(artImg, (w - artImg.naturalWidth * r) / 2, (h - artImg.naturalHeight * r) / 2, artImg.naturalWidth * r, artImg.naturalHeight * r);
    const H = homography(w, h, S.quad);
    const P = (x, y) => { const d = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / d, (H[3] * x + H[4] * y + H[5]) / d]; };
    const N = 24;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x0 = w * i / N, x1 = w * (i + 1) / N, y0 = h * j / N, y1 = h * (j + 1) / N;
      tri(ag, src, [x0, y0], [x1, y0], [x1, y1], P); tri(ag, src, [x0, y0], [x1, y1], [x0, y1], P);
    }
    if (S.shape === 'circle') { ag.globalCompositeOperation = 'destination-in'; ag.drawImage(shade, 0, 0); ag.globalCompositeOperation = 'source-over'; }
    ag.globalCompositeOperation = 'multiply'; ag.drawImage(shade, 0, 0); ag.globalCompositeOperation = 'destination-in'; ag.drawImage(shade, 0, 0);
    g.drawImage(a, 0, 0); g.drawImage(occ, 0, 0);
    g.font = '600 15px Manrope, sans-serif'; g.fillStyle = 'rgba(0,0,0,.55)';
    const tag = 'Mock-up by SMR Graphics & Print'; const tw = g.measureText(tag).width;
    g.fillRect(S.w - tw - 34, S.h - 44, tw + 22, 30); g.fillStyle = '#fff'; g.fillText(tag, S.w - tw - 23, S.h - 24);
    const url = c.toDataURL('image/jpeg', .9); const l = document.createElement('a'); l.href = url; l.download = filename || 'mock-up.jpg'; l.click();
  }
  function tri(g, img, a, b, c, P) {
    const [A, B, C] = [P(...a), P(...b), P(...c)];
    // expand the destination triangle slightly to hide seams
    const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
    const ex = p => [p[0] + (p[0] - cx) * .015, p[1] + (p[1] - cy) * .015];
    const [A2, B2, C2] = [ex(A), ex(B), ex(C)];
    g.save(); g.beginPath(); g.moveTo(...A2); g.lineTo(...B2); g.lineTo(...C2); g.closePath(); g.clip();
    const [x0, y0] = a, [x1, y1] = b, [x2, y2] = c;
    const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1);
    const m11 = (A[0] * (y1 - y2) + B[0] * (y2 - y0) + C[0] * (y0 - y1)) / den;
    const m12 = (A[0] * (x2 - x1) + B[0] * (x0 - x2) + C[0] * (x1 - x0)) / den;
    const m13 = (A[0] * (x1 * y2 - x2 * y1) + B[0] * (x2 * y0 - x0 * y2) + C[0] * (x0 * y1 - x1 * y0)) / den;
    const m21 = (A[1] * (y1 - y2) + B[1] * (y2 - y0) + C[1] * (y0 - y1)) / den;
    const m22 = (A[1] * (x2 - x1) + B[1] * (x0 - x2) + C[1] * (x1 - x0)) / den;
    const m23 = (A[1] * (x1 * y2 - x2 * y1) + B[1] * (x2 * y0 - x0 * y2) + C[1] * (x0 * y1 - x1 * y0)) / den;
    g.setTransform(m11, m21, m12, m22, m13, m23); g.drawImage(img, 0, 0); g.restore();
  }
  // Flat scenes: the print is drawn to real scale on a wall or a desk (no fixed print area in the photo).
  const FLAT = {
    wall:  { bg: 'scenes/wall.webp', mmPerPx: 1.254, cx: 470, cy: 420, maxH: 820, tape: true, shadow: 10, name: 'On the wall' },
    table: { bg: 'scenes/table.webp', mmPerPx: 0.42, cx: 500, cy: 500, maxH: 860, tape: false, shadow: 16, name: 'On the desk' }
  };
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function flat(key, artSrc, mmW, mmH) {
    const F = FLAT[key]; const bg = await loadImg(F.bg); const art = await loadImg(artSrc);
    const c = document.createElement('canvas'); c.width = 1000; c.height = 1000; const g = c.getContext('2d');
    g.drawImage(bg, 0, 0, 1000, 1000);
    let w = mmW / F.mmPerPx, h = mmH / F.mmPerPx; let k = Math.min(1, F.maxH / h, 900 / w); if (key === 'table') k = Math.max(k, 560 / Math.max(w, h)); w *= k; h *= k;
    const x = F.cx - w / 2, y = Math.max(30, Math.min(F.cy - h / 2, 960 - h));
    g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = F.shadow * 1.6; g.shadowOffsetY = F.shadow * .45; g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.restore();
    const r = Math.max(w / art.naturalWidth, h / art.naturalHeight);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(art, x + (w - art.naturalWidth * r) / 2, y + (h - art.naturalHeight * r) / 2, art.naturalWidth * r, art.naturalHeight * r);
    // soft light falloff so it sits in the room light
    const lg = g.createLinearGradient(x, y, x + w, y + h); lg.addColorStop(0, 'rgba(255,255,255,.06)'); lg.addColorStop(1, 'rgba(0,0,0,.07)'); g.fillStyle = lg; g.fillRect(x, y, w, h);
    g.restore();
    if (F.tape) [[x + 6, y - 2, -0.55], [x + w - 6, y - 2, 0.55]].forEach(([tx, ty, a]) => {
      g.save(); g.translate(tx, ty); g.rotate(a); g.fillStyle = 'rgba(236,228,205,.72)'; g.shadowColor = 'rgba(0,0,0,.12)'; g.shadowBlur = 3;
      const tw = Math.max(46, w * .16), th = tw * .32; g.fillRect(-tw / 2, -th / 2, tw, th); g.restore();
    });
    return c;
  }
  async function flatStage(key, artSrc, mmW, mmH) {
    const el = document.createElement('div'); el.className = 'mk-stage'; el.style.aspectRatio = '1/1';
    const c = await flat(key, artSrc, mmW, mmH); c.style.width = '100%'; c.style.display = 'block'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', FLAT[key].name);
    el.appendChild(c); el._canvas = c; return el;
  }
  function flatDownload(el, filename) {
    const c = el._canvas, g = c.getContext('2d'); const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; const o = out.getContext('2d'); o.drawImage(c, 0, 0);
    o.font = '600 15px Manrope, sans-serif'; const tag = 'Mock-up by SMR Graphics & Print', tw = o.measureText(tag).width;
    o.fillStyle = 'rgba(0,0,0,.55)'; o.fillRect(1000 - tw - 34, 956, tw + 22, 30); o.fillStyle = '#fff'; o.fillText(tag, 1000 - tw - 23, 976);
    const l = document.createElement('a'); l.href = out.toDataURL('image/jpeg', .9); l.download = filename || 'mock-up.jpg'; l.click();
  }
  window.Mockup = { stage, download, scenes, flatStage, flatDownload, FLAT };
})();

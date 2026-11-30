/* Instant proof: reads the customer's PDF / JPG / PNG, checks it against the product, and shows
   a proof with cut and safe lines, marked problems, the free spelling & grammar check and the
   sign-off. Nothing is ever blocked: every problem can be sent to us to fix or printed as it is. */
window.Proof = (() => {
const C = window.SHOP_CONFIG || {};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHECKS = ['Spelling and grammar, every word', 'Names, phone numbers, emails, website and social handles', 'Prices, dates, times and addresses', 'Logo, colours and photos', 'Size, shape and layout (what goes where)'];
const STATEMENT = 'I have checked this proof carefully, including spelling, grammar, names, numbers, contact details, prices, dates, colours, size and layout. I approve it exactly as shown for printing. I understand that once I approve it, SMR is not responsible for any mistakes in it, and any changes after this point may be charged as extra work.';
const DISPLAY = 1600;      // long side of the proof pictures
const STOCK = /shutterstock|stock\.adobe|adobe ?stock|istockphoto|\bistock\b|gettyimages|getty images|dreamstime|123rf|depositphotos|alamy|freepik|vecteezy|bigstock/i;

/* ---------- pdf.js, loaded only when a PDF arrives ---------- */
let pdfP;
function pdfjs() {
  // our own copy first (live site), then the same version from cdnjs (the preview)
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const load = (src, worker) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = worker; ok(window.pdfjsLib); }; s.onerror = () => { s.remove(); no(new Error('pdf.js did not load')); }; document.head.appendChild(s); });
  if (!pdfP) pdfP = load('vendor/pdf.min.js', 'vendor/pdf.worker.min.js').catch(() => load(CDN + 'pdf.min.js', CDN + 'pdf.worker.min.js')).catch(e => { pdfP = null; throw e; });
  return pdfP;
}

/* ---------- product rules ---------- */
// spec: { mm:[W,H], bleed, safe, pages (expected), large, template, label }
function spec(pid, sel, mm, name, tpl) {
  // a checked template (tpl/index.json, verified against the supplier's own file) sets trim, bleed and safe area
  if (tpl === undefined && typeof window !== 'undefined' && window.tplFor) tpl = window.tplFor(pid, sel);
  const T = tpl && tpl.verified && tpl.trim_mm ? tpl : null;
  if (T) mm = T.trim_mm.slice();
  const large = !!mm && Math.max(mm[0], mm[1]) > 600;
  const sides = /double/i.test(sel['Printed sides'] || sel.Type || '') ? 2 : 1;
  let pages = sides;
  if (pid === 'booklets') pages = parseInt(sel.Pages) || null;
  if ((pid === 'folded-leaflets' || pid === 'menus') && !/no fold/i.test(sel.Fold || 'x')) pages = 2;
  let safe = pid === 'pvc-banners' ? 30 : pid === 'roller-banners' ? 25 : large ? 15 : 3;
  let bleed = 3;
  if (T) { if (T.bleed_mm != null) bleed = T.bleed_mm; if (T.safe_mm != null) safe = Math.max(T.safe_mm, pid === 'pvc-banners' || pid === 'roller-banners' ? safe : 0); }
  return { mm, bleed, safe, pages, tpl: T ? { folds: T.folds || [], shape: T.shape, corner: T.corner_radius_mm || 0 } : null, large, template: pid === 'presentation-folders' || pid === 'ncr-pads', label: (sel.Size || sel['Flat size'] || '') + ' ' + name, sides };
}

/* ---------- small helpers ---------- */
const hsv = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255]; };
const lumOf = (d, i) => .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
function canvasOf(src, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h); return c; }
async function sha(files) {
  const parts = await Promise.all(files.map(f => f.arrayBuffer()));
  const all = new Uint8Array(parts.reduce((a, b) => a + b.byteLength, 0)); let o = 0; parts.forEach(p => { all.set(new Uint8Array(p), o); o += p.byteLength; });
  try { const h = await crypto.subtle.digest('SHA-256', all); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'n/a'; }
}
async function textOfBytes(file) { // for watermark words and PDF colour operators
  const buf = new Uint8Array(await file.slice(0, 60 * 1024 * 1024).arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 65536) s += String.fromCharCode.apply(null, buf.subarray(i, i + 65536));
  return { s, buf };
}
function a85(bytes) { // ASCII85Decode, used by some PDF makers before Flate
  let t = ''; for (let i = 0; i < bytes.length; i++) t += String.fromCharCode(bytes[i]); t = t.replace(/\s/g, ''); if (t.startsWith('<~')) t = t.slice(2); const e = t.indexOf('~>'); if (e >= 0) t = t.slice(0, e);
  const out = []; let g = [];
  for (const ch of t) { if (ch === 'z' && !g.length) { out.push(0, 0, 0, 0); continue; } g.push(ch.charCodeAt(0) - 33); if (g.length === 5) { let v = 0; for (const d of g) v = v * 85 + d; out.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255); g = []; } }
  if (g.length) { const n = g.length; while (g.length < 5) g.push(84); let v = 0; for (const d of g) v = v * 85 + d; out.push(...[v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255].slice(0, n - 1)); }
  return new Uint8Array(out);
}
async function inflate(bytes) {
  try { const ds = new DecompressionStream('deflate'); const r = new Response(new Blob([bytes]).stream().pipeThrough(ds)); return new Uint8Array(await r.arrayBuffer()); } catch (e) { return null; }
}
// Small text set in four-colour black (rich black) prints slightly blurry. Look at the PDF's own colour operators.
async function richBlack(raw) {
  const { s, buf } = raw; const re = /\/FlateDecode[^>]{0,400}?>>\s*stream\r?\n/g; let m, n = 0, found = false;
  const look = t => { if (!/\bBT\b/.test(t)) return false; const k = /([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+k\b([\s\S]{0,300})/g; let q; while ((q = k.exec(t))) { const [c, mg, y, kk] = [+q[1], +q[2], +q[3], +q[4]]; if (kk >= .8 && c + mg + y >= .6 && /T[jJ']|BT/.test(q[5])) return true; } return false; };
  if (look(s.slice(0, 4e6))) return true; // uncompressed files
  while ((m = re.exec(s)) && n < 300 && !found) {
    n++; const st = m.index + m[0].length, en = s.indexOf('endstream', st); if (en < 0 || en - st > 3e6) continue;
    let bytes = buf.subarray(st, en); if (/ASCII85Decode/.test(s.slice(Math.max(0, m.index - 200), m.index + 30))) bytes = a85(bytes);
    const out = await inflate(bytes); if (!out || out.length > 8e6) continue;
    let t = ''; for (let i = 0; i < out.length; i += 65536) t += String.fromCharCode.apply(null, out.subarray(i, i + 65536));
    if (look(t)) found = true;
  }
  return found;
}

/* ---------- geometry: where the cut and safe lines sit on a page picture ---------- */
function frame(w, h, sp, pageMM) {
  let [W, H] = sp.mm; const rotated = W !== H && (w > h) !== (W > H); if (rotated) [W, H] = [H, W];
  const b = sp.bleed, bW = W + 2 * b, bH = H + 2 * b, r = w / h, rb = bW / bH, rt = W / H;
  const tol = sp.large ? .025 : .015; let kind, crop = [0, 0, 1, 1];
  let dB = Math.abs(r - rb) / rb, dT = Math.abs(r - rt) / rt;
  if (pageMM) { // a PDF knows its real size, which tells bleed from no bleed far better than the shape alone
    const [pw, ph] = pageMM;
    const near = (a, b) => Math.abs(a - b) / b;
    if (near(pw, bW) < .012 && near(ph, bH) < .012) dB = 0; else if (near(pw, W) < .012 && near(ph, H) < .012) dT = 0;
  }
  if (Math.min(dB, dT) < tol) kind = dB <= dT ? 'bleed' : 'trim';
  else { kind = 'other'; if (r > rb) { const cw = rb / r; crop = [(1 - cw) / 2, 0, cw, 1]; } else { const ch = r / rb; crop = [0, (1 - ch) / 2, 1, ch]; } }
  const area = kind === 'trim' ? [0, 0, 1, 1] : crop; // picture area that maps onto the bleed size (or trim size when no bleed)
  const mmW = kind === 'trim' ? W : bW, mmH = kind === 'trim' ? H : bH;
  const fx = v => area[0] + area[2] * v / mmW, fy = v => area[1] + area[3] * v / mmH;
  const off = kind === 'trim' ? 0 : b;
  const trim = [fx(off), fy(off), fx(off + W) - fx(off), fy(off + H) - fy(off)];
  const s = Math.min(sp.safe, W / 4, H / 4);
  const safe = [fx(off + s), fy(off + s), fx(off + W - s) - fx(off + s), fy(off + H - s) - fy(off + s)];
  return { kind, rotated, trim, safe, crop, W, H, pxPerMM: w * area[2] / mmW, pageMM };
}

/* ---------- pixel checks on a small copy of the page ---------- */
function pixelChecks(c, fr, sp, isPdfWithText) {
  const A = 720, k = A / Math.max(c.width, c.height), w = Math.max(1, Math.round(c.width * k)), h = Math.max(1, Math.round(c.height * k));
  const d = canvasOf(c, w, h).getContext('2d').getImageData(0, 0, w, h).data;
  const out = { blank: false, white: [], near: [], bright: null };
  // blank page
  let mn = 255, mx = 0; for (let i = 0; i < d.length; i += 16) { const L = lumOf(d, i); if (L < mn) mn = L; if (L > mx) mx = L; }
  if (mx - mn < 10) { out.blank = true; return out; }
  const inked = i => { const L = lumOf(d, i); return L < 232 || (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])) > 22; };
  const frac = (x0, y0, x1, y1) => { let n = 0, t = 0; x0 = Math.max(0, Math.round(x0 * w)); x1 = Math.min(w, Math.round(x1 * w)); y0 = Math.max(0, Math.round(y0 * h)); y1 = Math.min(h, Math.round(y1 * h)); for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { t++; if (inked((y * w + x) * 4)) n++; } return t ? n / t : 0; };
  const [tx, ty, tw, th] = fr.trim;
  // background stops at the cut line (white edge after trimming)
  if (fr.kind === 'bleed') {
    const bx = tx * .8, by = ty * .8;
    const edges = [['top', [tx, ty, tx + tw, ty + by], [tx, ty - by, tx + tw, ty - by * .15]], ['bottom', [tx, ty + th - by, tx + tw, ty + th], [tx, ty + th + by * .15, tx + tw, ty + th + by]],
      ['left', [tx, ty, tx + bx, ty + th], [tx - bx, ty, tx - bx * .15, ty + th]], ['right', [tx + tw - bx, ty, tx + tw, ty + th], [tx + tw + bx * .15, ty, tx + tw + bx, ty + th]]];
    for (const [nm, inside, outside] of edges) if (frac(...inside) > .55 && frac(...outside) < .15) out.white.push({ edge: nm, box: [outside[0], outside[1], outside[2] - outside[0], outside[3] - outside[1]] });
  }
  // strong detail (text, logos) between the cut line and the safe line
  if (!isPdfWithText) {
    const cs = Math.max(5, Math.round(Math.min(fr.safe[0] - tx, fr.safe[1] - ty) * w * .9)) || 6;
    const strong = (x, y) => { const i = (y * w + x) * 4; return Math.abs(lumOf(d, i) - lumOf(d, i + 4)) + Math.abs(lumOf(d, i) - lumOf(d, i + w * 4)) > 110; };
    const dens = (x0, y0) => { let n = 0, t = 0; for (let y = y0; y < Math.min(h - 1, y0 + cs); y++) for (let x = x0; x < Math.min(w - 1, x0 + cs); x++) { t++; if (strong(x, y)) n++; } return t ? n / t : 0; };
    const X0 = Math.round(tx * w), Y0 = Math.round(ty * h), X1 = Math.round((tx + tw) * w), Y1 = Math.round((ty + th) * h);
    const SX0 = Math.round(fr.safe[0] * w), SY0 = Math.round(fr.safe[1] * h), SX1 = Math.round((fr.safe[0] + fr.safe[2]) * w), SY1 = Math.round((fr.safe[1] + fr.safe[3]) * h);
    const inner = []; for (let y = SY0; y < SY1 - cs; y += cs * 2) for (let x = SX0; x < SX1 - cs; x += cs * 2) inner.push(dens(x, y));
    inner.sort((a, b) => a - b); const base = inner.length ? inner[Math.floor(inner.length * .6)] : 0;
    const lim = Math.max(.06, base * 2.5); const hits = [];
    for (let y = Y0; y < Y1 - 1; y += cs) for (let x = X0; x < X1 - 1; x += cs) {
      const inBand = x < SX0 || x + cs > SX1 || y < SY0 || y + cs > SY1; if (!inBand) continue;
      if (dens(x, y) > lim) hits.push([x / w, y / h, cs / w, cs / h]);
    }
    out.near = merge(hits);
  }
  // very bright colours that four-colour print can't quite reach
  let br = 0, tot = 0; const g = 24, grid = new Float32Array(g * g);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; tot++; const [hu, s, v] = hsv(d[i], d[i + 1], d[i + 2]); if (s > .82 && v > .82 && hu > 70 && hu < 330) { br++; grid[Math.min(g - 1, Math.floor(y / h * g)) * g + Math.min(g - 1, Math.floor(x / w * g))]++; } }
  if (br / tot > .004) { let x0 = 1, y0 = 1, x1 = 0, y1 = 0; const cell = tot / (g * g); for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) if (grid[j * g + i] > cell * .25) { x0 = Math.min(x0, i / g); y0 = Math.min(y0, j / g); x1 = Math.max(x1, (i + 1) / g); y1 = Math.max(y1, (j + 1) / g); } out.bright = x1 > x0 ? [x0, y0, x1 - x0, y1 - y0] : null; out.brightShare = br / tot; }
  return out;
}
function merge(boxes) { // join touching boxes so one word near the edge gets one mark
  const b = boxes.map(x => x.slice()); let changed = true;
  while (changed) { changed = false; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const p = b[i], q = b[j]; if (p[0] <= q[0] + q[2] + .002 && q[0] <= p[0] + p[2] + .002 && p[1] <= q[1] + q[3] + .002 && q[1] <= p[1] + p[3] + .002) { const x0 = Math.min(p[0], q[0]), y0 = Math.min(p[1], q[1]); b[i] = [x0, y0, Math.max(p[0] + p[2], q[0] + q[2]) - x0, Math.max(p[1] + p[3], q[1] + q[3]) - y0]; b.splice(j, 1); changed = true; j--; } } }
  return b.filter(x => x[2] * x[3] > 0).slice(0, 8);
}

/* ---------- read the files into pages ---------- */
async function readImage(file) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('bad image')); i.src = url; });
  const k = Math.min(1, DISPLAY / Math.max(img.naturalWidth, img.naturalHeight));
  const c = canvasOf(img, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
  return { canvas: c, srcW: img.naturalWidth, srcH: img.naturalHeight, img, url, file };
}
async function readPdf(file, onPage) {
  const lib = await pdfjs(); const data = new Uint8Array(await file.arrayBuffer());
  const doc = await lib.getDocument({ data, isEvalSupported: false }).promise; const pages = [];
  const n = Math.min(doc.numPages, 48);
  for (let i = 1; i <= n; i++) {
    onPage && onPage(i, doc.numPages);
    const pg = await doc.getPage(i); const v1 = pg.getViewport({ scale: 1 });
    const sc = Math.min(4, DISPLAY / Math.max(v1.width, v1.height)); const vp = pg.getViewport({ scale: sc });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: g, viewport: vp }).promise;
    const tc = await pg.getTextContent();
    const text = [], fonts = new Set();
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = lib.Util.transform(vp.transform, it.transform); const fh = Math.hypot(t[2], t[3]);
      const pt = Math.hypot(it.transform[2], it.transform[3]);
      text.push({ str: it.str, pt, flip: t[0] < 0 && t[3] > 0, box: [t[4] / c.width, (t[5] - fh) / c.height, (it.width * sc) / c.width, fh / c.height] });
      if (it.fontName) fonts.add(it.fontName);
    }
    const missing = []; for (const f of fonts) { try { const o = pg.commonObjs.get(f); if (o && o.missingFile) missing.push(o.name || f); } catch (e) { } }
    // embedded pictures and line widths from the drawing instructions
    const imgs = [], OPS = lib.OPS; let thin = 0;
    try {
      const ol = await pg.getOperatorList(); let m = [1, 0, 0, 1, 0, 0]; const stack = []; let lw = 1;
      const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
      const STROKE = new Set([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
      for (let j = 0; j < ol.fnArray.length; j++) {
        const fn = ol.fnArray[j], a = ol.argsArray[j];
        if (fn === OPS.save) stack.push([m, lw]); else if (fn === OPS.restore) { const s = stack.pop(); if (s) [m, lw] = s; }
        else if (fn === OPS.transform) m = mul(m, a);
        else if (fn === OPS.setLineWidth) lw = a[0];
        else if (STROKE.has(fn)) { const eff = lw * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); if (eff < .25) thin++; }
        else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
          const pw = fn === OPS.paintImageXObject ? a[1] : a[0] && a[0].width, ph = fn === OPS.paintImageXObject ? a[2] : a[0] && a[0].height;
          if (!pw || !ph) continue;
          const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
          const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
          const box = [(Math.min(...xs) - v1.viewBox[0]) / v1.width, 1 - (Math.max(...ys) - v1.viewBox[1]) / v1.height, (Math.max(...xs) - Math.min(...xs)) / v1.width, (Math.max(...ys) - Math.min(...ys)) / v1.height];
          if (box[2] * box[3] < .002) continue; // tiny icons don't matter
          imgs.push({ pw, ph, wPt: Math.hypot(m[0], m[1]), hPt: Math.hypot(m[2], m[3]), box });
        }
      }
    } catch (e) { }
    pages.push({ canvas: c, srcW: c.width, srcH: c.height, pdf: { page: pg, v1, text, missing, imgs, thin, mmW: v1.width / 72 * 25.4, mmH: v1.height / 72 * 25.4 } });
  }
  return { pages, total: doc.numPages };
}

/* ---------- the checks ---------- */
async function analyse(files, sp, onProgress) {
  files = [...files];
  const job = { id: 'J' + Date.now().toString(36), files: files.map(f => ({ name: f.name, type: f.type, size: f.size })), sp, pages: [], issues: [], passed: [], spell: { status: 'waiting', issues: [], unclear: [] }, decisions: {} };
  const GROUP = /^(dpi|near|tiny|fonts|thin|bright|white|blank|flip|shape)$/;
  const add = (lvl, key, title, detail, page, boxes, design) => {
    const g = GROUP.test(key) && job.issues.find(x => x.key === key && x.lvl === lvl);
    if (g) { if (page != null) g.where.push({ page, boxes: boxes || [] }); return; }
    job.issues.push({ id: key + '-' + lvl, key, lvl, title, detail, where: page != null ? [{ page, boxes: boxes || [] }] : [], design });
  };
  const pass = t => job.passed.push(t);
  job.hash = await sha(files);
  let total = 0, pdfRaw = [];
  for (const f of files) {
    const isPdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
    const raw = await textOfBytes(f);
    if (STOCK.test(raw.s)) add('warn', 'stock', 'This may include a stock photo watermark or a photo that needs a licence', `We found a stock photo name (${esc((raw.s.match(STOCK) || [''])[0])}) inside ${esc(f.name)}. If a picture still has its preview watermark it will print with it. Please make sure you have the licence for any photos and logos you use.`, null, [], 'Use licensed, full-quality photos');
    if (isPdf) {
      pdfRaw.push(raw);
      const r = await readPdf(f, (i, n) => onProgress && onProgress(`Reading page ${i} of ${n}…`));
      total += r.total; r.pages.forEach(p => job.pages.push(p));
      if (r.total > r.pages.length) add('warn', 'many', `Your PDF has ${r.total} pages`, `We’ve shown the first ${r.pages.length}. Please check you uploaded the right file.`, null);
    } else { onProgress && onProgress('Reading your picture…'); job.pages.push(await readImage(f)); total++; }
  }
  if (!job.pages.length) throw new Error('No pages');
  onProgress && onProgress('Checking your artwork…');
  const pc = job.pages.length;
  // page count
  if (sp.pages && pc < sp.pages) {
    if (sp.sides === 2 && pc === 1) add('warn', 'pages', 'We only have the front', 'This is printed on both sides. Add the back too, or go ahead and the back will be left blank.', null, [], null);
    else add('warn', 'pages', `We expected ${sp.pages} pages and found ${pc}`, `Please check the file. If you go ahead, we’ll only print the pages you’ve sent and the rest will be blank.`, null);
  } else if (sp.pages && pc > sp.pages) add('warn', 'pages', `We expected ${sp.pages} pages and found ${pc}`, `Only the first ${sp.pages} will be printed. If you need more pages, change the page count above.`, null);
  else if (sp.pages) pass(sp.pages === 1 ? 'One page, as expected' : `${sp.pages} pages, as expected`);
  if (sp.template) add('warn', 'template', 'This product is printed on a special template', 'We’ll place your design on the template and check it fits the folds and cuts. If anything needs moving we’ll do it and show you.', null, [], null);

  let lowest = Infinity, okSize = 0, noBleed = 0, otherShape = 0, scaled = null;
  for (let i = 0; i < pc; i++) {
    const p = job.pages[i], n = i + 1, pdf = p.pdf;
    const fr = p.fr = sp.mm ? frame(p.canvas.width, p.canvas.height, sp, pdf ? [pdf.mmW, pdf.mmH] : null) : { kind: 'bleed', trim: [0, 0, 1, 1], safe: [.03, .03, .94, .94], crop: [0, 0, 1, 1], pxPerMM: 0 };
    if (!sp.mm || sp.template) { p.checks = pixelChecks(p.canvas, fr, sp, true); if (p.checks.blank && pc > 1) add('warn', 'blank', `A page looks blank`, 'Is that right? If not, please upload the right file.', i); continue; }
    if (fr.kind === 'bleed') okSize++; else if (fr.kind === 'trim') noBleed++; else otherShape++;
    if (fr.rotated && i === 0) pass('Landscape design: we’ll print it the right way round');
    // scale: printed size compared with the PDF's own size
    let printScale = 1; // printed mm per PDF mm
    if (pdf) { const pageTrimMM = fr.kind === 'trim' ? pdf.mmW : pdf.mmW * fr.trim[2]; printScale = fr.W / pageTrimMM; if (Math.abs(printScale - 1) > .04 && scaled == null) scaled = [Math.round(pdf.mmW), Math.round(pdf.mmH), printScale]; }
    if (fr.kind === 'other') {
      const box = []; const c = fr.crop; if (c[0] > 0) { box.push([0, 0, c[0], 1], [c[0] + c[2], 0, 1 - c[0] - c[2], 1]); } if (c[1] > 0) { box.push([0, 0, 1, c[1]], [0, c[1] + c[3], 1, 1 - c[1] - c[3]]); }
      add('warn', 'shape', `Your design is a different shape from ${esc(sp.label.trim())}`, `Your page is ${pdf ? Math.round(pdf.mmW) + ' × ' + Math.round(pdf.mmH) + ' mm' : p.srcW + ' × ' + p.srcH + ' px'}; it needs to be ${fr.W} × ${fr.H} mm (${fr.W + 2 * sp.bleed} × ${fr.H + 2 * sp.bleed} mm with bleed). To print it we’d trim off the shaded parts. We can resize the design properly for you instead.`, i, box, 'Set the design up at the right size');
    }
    // resolution
    if (!pdf) {
      const usableW = p.srcW * (fr.kind === 'other' ? fr.crop[2] : 1), usableH = p.srcH * (fr.kind === 'other' ? fr.crop[3] : 1);
      const mmW = fr.kind === 'trim' ? fr.W : fr.W + 2 * sp.bleed, mmH = fr.kind === 'trim' ? fr.H : fr.H + 2 * sp.bleed;
      const dpi = Math.round(Math.min(usableW / (mmW / 25.4), usableH / (mmH / 25.4))); p.dpi = dpi; lowest = Math.min(lowest, dpi);
    } else for (const im of pdf.imgs) {
      const dpi = Math.round(Math.min(im.pw / (im.wPt / 72 * printScale), im.ph / (im.hPt / 72 * printScale)));
      im.dpi = dpi; lowest = Math.min(lowest, dpi);
    }
    const good = sp.large ? 100 : 250, poor = sp.large ? 60 : 150;
    const lowBoxes = pdf ? pdf.imgs.filter(m => m.dpi < good).map(m => m.box) : [];
    const pdpi = pdf ? Math.min(...pdf.imgs.map(m => m.dpi), Infinity) : p.dpi;
    if (pdpi < poor) add('bad', 'dpi', pdf ? `A picture is too low quality to print sharply` : `Your picture is too low quality to print sharply`, `It works out at about ${pdpi} dpi at the printed size, so it will look blurry or blocky. We need at least ${good} dpi. Please send a larger original, or let us rebuild it for you.`, i, pdf ? lowBoxes : [], 'Use sharper, higher-resolution images');
    else if (pdpi < good) add('warn', 'dpi', pdf ? `A picture may look slightly soft` : `Your picture may look slightly soft`, `It works out at about ${pdpi} dpi at the printed size. It will print, but a larger file would be sharper.`, i, pdf ? lowBoxes : []);
    // pixel checks
    const textBoxes = pdf ? pdf.text : [];
    const px = p.checks = pixelChecks(p.canvas, fr, sp, pdf && textBoxes.length > 0);
    if (px.blank) { add('warn', 'blank', `A page looks blank`, 'Is that right? If not, please upload the right file.', i); continue; }
    if (px.white.length) add('warn', 'white', `The background stops at the cut line`, `On the ${px.white.map(x => x.edge).join(' and ')} edge${px.white.length > 1 ? 's' : ''} your colour stops exactly where we cut, so a thin white line can show after trimming. The background should carry on ${sp.bleed} mm past the cut line.`, i, px.white.map(x => x.box), 'Extend the background into the bleed');
    let near = px.near;
    if (pdf && textBoxes.length) {
      const [sx, sy, sw, sh] = fr.safe; near = merge(textBoxes.filter(t => t.box[0] < sx || t.box[1] < sy || t.box[0] + t.box[2] > sx + sw || t.box[1] + t.box[3] > sy + sh).filter(t => t.box[0] + t.box[2] > fr.crop[0] && t.box[0] < fr.crop[0] + fr.crop[2]).map(t => t.box));
    }
    if (near.length) add('warn', 'near', `${pdf && textBoxes.length ? 'Text' : 'Text or a logo'} is close to the edge`, `Anything outside the green dashed line could be trimmed or look cramped. Keep words and logos at least ${sp.safe} mm inside the cut.`, i, near, 'Give the text more room from the edges');
    if (pdf) {
      const tiny = textBoxes.filter(t => t.pt * printScale < 6 && t.str.trim().length > 1);
      if (tiny.length) add('warn', 'tiny', `Some text is very small`, `Some text prints smaller than 6 pt, which is hard to read and can break up. 7 pt or bigger is safer.`, i, merge(tiny.map(t => t.box)), 'Make small text easier to read');
      const flips = textBoxes.filter(t => t.flip).length; if (textBoxes.length > 3 && flips > textBoxes.length / 2) add('warn', 'flip', `A page looks upside down`, 'Most of the text on this page is upside down. If that’s not on purpose, we can turn it round.', i);
      if (pdf.missing.length) add('warn', 'fonts', `A font isn’t included in the PDF`, `${esc([...new Set(pdf.missing)].slice(0, 3).join(', '))} ${new Set(pdf.missing).size > 1 ? 'aren’t' : 'isn’t'} embedded, so the printer would use a similar font instead and the text could move. Export the PDF with fonts embedded, or we can fix it.`, i);
      if (pdf.thin) add('warn', 'thin', `Some lines are very thin`, 'Lines thinner than 0.25 pt may not show up when printed. 0.5 pt or thicker is safer.', i);
    }
    if (px.bright) add('warn', 'bright', `Some colours are very bright`, 'Very bright screen colours (like neon greens, blues and pinks) can print a little duller, because print mixes colours from four inks. If an exact colour matters, tell us and we’ll match it as closely as we can.', i, [px.bright]);
  }
  if (sp.mm && !sp.template) {
    if (okSize === pc) pass(`Right size: ${sp.mm[0]} × ${sp.mm[1]} mm with ${sp.bleed} mm bleed`);
    if (noBleed) add('warn', 'bleed', noBleed === pc ? 'Your design has no bleed' : `${noBleed} page${noBleed > 1 ? 's have' : ' has'} no bleed`, 'It’s the right shape, but there’s no extra ${sp.bleed} mm around the edge. If colour or a photo runs to the edge, a thin white line can show after trimming. We can extend the edges for you, or print it as it is.', null, [], `Add ${sp.bleed} mm bleed`);
    if (scaled) pass(`Your file is ${scaled[0]} × ${scaled[1]} mm: we’ll scale it to fit ${sp.mm[0]} × ${sp.mm[1]} mm`);
    if (lowest !== Infinity && lowest >= (sp.large ? 100 : 250)) pass(`Pictures are sharp enough to print (about ${lowest} dpi)`);
  }
  if (pdfRaw.length && job.pages.some(p => p.pdf && p.pdf.text.length)) {
    let rb = false; for (const r of pdfRaw) if (await richBlack(r)) { rb = true; break; }
    if (rb) add('warn', 'richblack', 'Some text uses four-colour black', 'Text set in a mix of all four inks (rich black) can look slightly blurry when it’s small. For body text, plain black (K 100) prints crisper. We can change it for you.', null);
  }
  if (!job.issues.some(x => x.id.startsWith('fonts')) && job.pages.some(p => p.pdf && p.pdf.text.length)) pass('Fonts are included in the PDF');
  if (!job.issues.some(x => /^(near|tiny)/.test(x.id)) && sp.mm) pass('Text sits safely inside the edges');
  if (!sp.mm) pass('This product has no standard print size, so our team checks your file against it by hand before anything is made');
  // say which pages each grouped problem is on
  if (job.pages.length > 1) job.issues.forEach(x => { const ps = [...new Set(x.where.map(w => w.page + 1))]; if (ps.length) x.title += ps.length === job.pages.length ? (ps.length === 2 && sp.pages === 2 ? ' (both sides)' : ps.length === 2 ? ' (pages 1 and 2)' : ' (every page)') : ps.length === 1 ? ` (page ${ps[0]})` : ` (pages ${ps.slice(0, -1).join(', ')} and ${ps[ps.length - 1]})`; });
  job.pages.forEach(p => { p.src = p.canvas.toDataURL('image/jpeg', .88); });
  // picture of page 1 cut to the finished size, for the mock-up
  const p0 = job.pages[0], t = p0.fr ? p0.fr.trim : [0, 0, 1, 1];
  const cw = Math.round(p0.canvas.width * t[2]), ch = Math.round(p0.canvas.height * t[3]);
  const tc = document.createElement('canvas'); tc.width = cw; tc.height = ch; tc.getContext('2d').drawImage(p0.canvas, p0.canvas.width * t[0], p0.canvas.height * t[1], cw, ch, 0, 0, cw, ch);
  job.mock = tc.toDataURL('image/jpeg', .9); job.mockW = cw; job.mockH = ch;
  job.lowestDpi = lowest === Infinity ? null : lowest;
  return job;
}
function score(job) { return job.issues.reduce((a, x) => a + (x.lvl === 'bad' ? 2 : x.design ? 1 : 0), 0) + job.spell.issues.length * .5; }
const needsDecision = job => [...job.issues.filter(x => x.lvl !== 'ok'), ...job.spell.issues];

/* ---------- free spelling & grammar check ---------- */
async function tilesFor(p) {
  // full page plus four overlapping quarters at a higher resolution, so small print can be read
  let hi;
  if (p.pdf) { const v = p.pdf.page.getViewport({ scale: Math.min(6, 3000 / Math.max(p.pdf.v1.width, p.pdf.v1.height)) }); hi = document.createElement('canvas'); hi.width = Math.round(v.width); hi.height = Math.round(v.height); const g = hi.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, hi.width, hi.height); await p.pdf.page.render({ canvasContext: g, viewport: v }).promise; }
  else hi = p.img;
  const W = hi.width || hi.naturalWidth, H = hi.height || hi.naturalHeight;
  const shot = (x, y, w, h, max) => { const k = Math.min(1, max / Math.max(w * W, h * H)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * W * k)); c.height = Math.max(1, Math.round(h * H * k)); c.getContext('2d').drawImage(hi, x * W, y * H, w * W, h * H, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85); };
  const tiles = [];
  if (Math.max(W, H) > 1700) for (const [x, y] of [[0, 0], [.45, 0], [0, .45], [.45, .45]]) tiles.push({ x, y, w: .55, h: .55, img: shot(x, y, .55, .55, 1568) });
  return { full: shot(0, 0, 1, 1, 1568), tiles };
}
async function spell(job, meta, onUpdate) {
  const S = job.spell;
  if (!C.spellCheckLive) { S.status = 'preview'; onUpdate && onUpdate(); return; }
  S.status = 'running'; onUpdate && onUpdate();
  try {
    for (let i = 0; i < job.pages.length; i++) {
      const t = await tilesFor(job.pages[i]);
      const r = await fetch(C.proofApi || '/shop/api.php?a=proofread', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ job: job.id, hash: job.hash, page: i + 1, pages: job.pages.length, product: meta.product, size: meta.size, full: t.full, tiles: t.tiles }) });
      const j = await r.json(); if (!j.ok) throw new Error(j.error || 'failed');
      (j.issues || []).forEach((x, k) => S.issues.push({ id: `sp-${i}-${k}`, lvl: 'spell', where: [{ page: i, boxes: x.box ? [x.box] : [] }], found: x.found, fix: x.fix, why: x.why || 'Spelling' }));
      (j.unclear || []).forEach(x => S.unclear.push({ page: i, box: x.box, note: x.note }));
      onUpdate && onUpdate();
    }
    S.status = 'done';
  } catch (e) { S.status = 'error'; }
  onUpdate && onUpdate();
}

/* ---------- keep the customer's files on their device so the proof survives a refresh ---------- */
const DB = () => new Promise((ok, no) => { const r = indexedDB.open('smr-shop', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function saveFiles(key, files) { try { const db = await DB(); await new Promise((ok, no) => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').put([...files], key); t.oncomplete = ok; t.onerror = () => no(t.error); }); return true; } catch (e) { return false; } }
async function loadFiles(key) { try { const db = await DB(); return await new Promise((ok, no) => { const r = db.transaction('files').objectStore('files').get(key); r.onsuccess = () => ok(r.result || null); r.onerror = () => no(r.error); }); } catch (e) { return null; } }
async function dropFiles(key) { try { const db = await DB(); db.transaction('files', 'readwrite').objectStore('files').delete(key); } catch (e) { } }

/* ---------- the proof screen ---------- */
function marks(job, i, guides) {
  const p = job.pages[i], fr = p.fr; let h = '';
  const pct = b => `left:${b[0] * 100}%;top:${b[1] * 100}%;width:${b[2] * 100}%;height:${b[3] * 100}%`;
  if (guides && fr && job.sp.mm && !job.sp.template) {
    const t = fr.trim;
    h += `<div class="pf-shade" style="${pct([0, 0, 1, t[1]])}"></div><div class="pf-shade" style="${pct([0, t[1] + t[3], 1, 1 - t[1] - t[3]])}"></div><div class="pf-shade" style="${pct([0, t[1], t[0], t[3]])}"></div><div class="pf-shade" style="${pct([t[0] + t[2], t[1], 1 - t[0] - t[2], t[3]])}"></div>`;
    h += `<div class="pf-trim" style="${pct(t)}"></div><div class="pf-safe" style="${pct(fr.safe)}"></div>`;
  }
  let n = 0;
  const list = [...job.issues, ...job.spell.issues];
  const used = [];
  list.forEach((x, k) => x.where.filter(w => w.page === i).forEach(w => w.boxes.forEach(b => {
    const clash = used.filter(u => Math.abs(u[0] - b[0]) < .05 && Math.abs(u[1] - b[1]) < .04).length; used.push(b); // numbers on the same corner sit side by side
    h += `<div class="pf-box ${x.lvl}" style="${pct(b)}"><span style="margin-left:${clash * 30}px">${k + 1}</span></div>`;
  })));
  job.spell.unclear.filter(u => u.page === i && u.box).forEach(u => { const clash = used.filter(q => Math.abs(q[0] - u.box[0]) < .05 && Math.abs(q[1] - u.box[1]) < .04).length; used.push(u.box); h += `<div class="pf-box unclear" style="${pct(u.box)}"><span style="margin-left:${clash * 30}px">?</span></div>`; });

  return h;
}
function open(job, opt) {
  // opt: { title, product, size, onDone(result), onRedesign(), onSpell }
  const prev = document.activeElement;
  const el = document.createElement('div'); el.className = 'pf-wrap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Your proof');
  document.body.appendChild(el); document.body.classList.add('pf-open');
  const st = { guides: true, ticks: {}, name: '', proofFirst: false };
  const close = () => { el.remove(); document.body.classList.remove('pf-open'); document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  function issueHTML(x, k) {
    const d = job.decisions[x.id];
    const w0 = x.where.find(w => w.boxes.length) || x.where[0];
    const where = w0 && job.pages.length > 1 ? ` <a href="#pf-p${w0.page}" class="pf-go">See it on ${job.sp.pages === 2 && job.pages.length === 2 ? (w0.page ? 'the back' : 'the front') : 'page ' + (w0.page + 1)}</a>` : '';
    const body = x.lvl === 'spell' ? `<b>${esc(x.why)}: “${esc(x.found)}”</b><span>Should it be “${esc(x.fix)}”?</span>` : `<b>${x.title}</b><span>${x.detail}</span>`;
    return `<li class="pf-i ${x.lvl}" id="pf-i-${esc(x.id)}"><i>${k + 1}</i><div>${body}${where}
      <div class="pf-dec" role="group" aria-label="What should we do?"><button type="button" data-dec="fix" data-id="${esc(x.id)}" aria-pressed="${d === 'fix'}" class="${d === 'fix' ? 'on' : ''}">Fix it for me</button><button type="button" data-dec="keep" data-id="${esc(x.id)}" aria-pressed="${d === 'keep'}" class="${d === 'keep' ? 'on' : ''}">${x.lvl === 'spell' ? 'It’s correct' : 'Print as it is'}</button></div></div></li>`;
  }
  function render() {
    const list = [...job.issues, ...job.spell.issues];
    const undecided = needsDecision(job).filter(x => !job.decisions[x.id]).length;
    const fixes = needsDecision(job).filter(x => job.decisions[x.id] === 'fix');
    const S = job.spell;
    const spellLine = { waiting: 'Starting…', running: 'Reading every word on your design…', done: S.issues.length ? `${S.issues.length} thing${S.issues.length > 1 ? 's' : ''} to look at` : 'We didn’t spot any spelling or grammar mistakes.', preview: 'The free spelling & grammar check runs on the live site. It isn’t switched on in this preview.', error: 'The spelling & grammar check couldn’t run just now. You can still approve, but please read every word carefully.' }[S.status];
    const allTicked = CHECKS.every((c, i) => st.ticks[i]);
    const nameOK = st.name.trim().split(/\s+/).length >= 2;
    const redesign = score(job) >= 3;
    const ideas = [...new Set(job.issues.map(x => x.design).filter(Boolean))];
    el.innerHTML = `<div class="pf">
      <header class="pf-h"><div><b>Your proof</b><span>${esc(opt.title || '')}</span></div><button type="button" class="pf-x" aria-label="Close">×</button></header>
      <div class="pf-body">
        <div class="pf-sum ${list.length ? 'warn' : 'ok'}">${list.length ? `<b>${list.length} thing${list.length > 1 ? 's' : ''} to look at.</b> None of them stop your order: choose what you’d like us to do with each one.` : '<b>Your artwork looks good.</b> Please still read it carefully before you approve it.'}</div>
        <div class="pf-cols"><div class="pf-pages">
          <div class="pf-leg">${job.sp.mm && !job.sp.template ? `<label><input type="checkbox" id="pf-guides" ${st.guides ? 'checked' : ''}> Show cut lines</label><span class="t">Cut line</span><span class="s">Keep text inside</span><span class="b">Trimmed off</span>` : ''}</div>
          ${job.pages.map((p, i) => `<figure class="pf-pg" id="pf-p${i}"><div class="pf-img"><img src="${p.src}" alt="Page ${i + 1} of your design" width="${p.canvas.width}" height="${p.canvas.height}">${marks(job, i, st.guides)}</div><figcaption>${job.pages.length > 1 ? (job.sp.pages === 2 && job.pages.length === 2 ? (i ? 'Back' : 'Front') : 'Page ' + (i + 1)) : ''}${p.fr && p.fr.kind === 'bleed' && job.sp.mm ? '' : ''}</figcaption></figure>`).join('')}
        </div>
        <div class="pf-side">
          ${list.length ? `<h3>Things to look at</h3><ol class="pf-list">${list.map(issueHTML).join('')}</ol>` : ''}
          <section class="pf-spell"><h3>Free spelling &amp; grammar check</h3><p class="${S.status}">${spellLine}</p>${S.unclear.length ? `<p class="pf-small">We couldn’t read ${S.unclear.length === 1 ? 'one part' : S.unclear.length + ' parts'} clearly (marked “?”), so please check those yourself.</p>` : ''}<p class="pf-small">This check is done automatically. It’s very good, but not perfect, so please read every word yourself.</p></section>
          ${job.passed.length ? `<details class="pf-pass"><summary>What passed (${job.passed.length})</summary><ul>${job.passed.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
          ${redesign ? `<section class="pf-design"><h3>Want it to look its best?</h3><p>Your design will print, but a few changes would make it work much harder for you:</p><ul>${ideas.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join('')}</ul><button type="button" class="btn small" id="pf-redesign">Ask our designers to improve it</button><p class="pf-small">We’ll use your file as the starting point and agree the price with you before any work starts.</p></section>` : ''}
          <section class="pf-ok"><h3>${fixes.length ? 'Send it to us to fix' : 'Approve your proof'}</h3>
          ${undecided ? `<p class="pf-small warn">Choose what you’d like us to do for ${undecided === 1 ? 'the one thing' : 'all ' + undecided + ' things'} above first.</p>` : ''}
          ${fixes.length ? `<p>We’ll fix ${fixes.length === 1 ? 'that' : 'those ' + fixes.length + ' things'} and send you a new proof to approve. Nothing is printed until you approve it, and your delivery date starts from then.</p><button class="btn green" type="button" id="pf-send" ${undecided ? 'disabled' : ''}>Send it to us to fix</button>` : `
            <p class="pf-small">Please tick each one once you’ve checked it:</p>
            ${CHECKS.map((c, i) => `<label class="pf-tick"><input type="checkbox" data-tick="${i}" ${st.ticks[i] ? 'checked' : ''}> ${esc(c)}</label>`).join('')}
            <div class="field"><label for="pf-name">Your full name</label><input id="pf-name" autocomplete="name" value="${esc(st.name)}" placeholder="First and last name"></div>
            <p class="pf-stmt">${esc(STATEMENT)}</p>
            <button class="btn green" type="button" id="pf-approve" ${undecided || !allTicked || !nameOK ? 'disabled' : ''}>Approve and print it</button>
            ${!allTicked || !nameOK ? `<p class="pf-small">${!allTicked ? 'Tick all five checks' : ''}${!allTicked && !nameOK ? ' and type' : !nameOK ? 'Type' : ''}${!nameOK ? ' your full name' : ''} to approve.</p>` : ''}`}
          <button type="button" class="pf-alt" id="pf-first">I’d rather you check it and send me a proof first</button>
          <p class="pf-small">If you choose that, we check your file and send you a proof link. Your delivery date starts once you approve it.</p></section>
        </div></div>
      </div></div>`;
    el.querySelector('.pf-x').onclick = close;
    const g = el.querySelector('#pf-guides'); if (g) g.onchange = () => { st.guides = g.checked; render(); };
    el.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => { const y = el.querySelector('.pf-body').scrollTop; job.decisions[b.dataset.id] = b.dataset.dec; render(); el.querySelector('.pf-body').scrollTop = y; });
    el.querySelectorAll('[data-tick]').forEach(c => c.onchange = () => { const y = el.querySelector('.pf-body').scrollTop; st.ticks[c.dataset.tick] = c.checked; render(); el.querySelector('.pf-body').scrollTop = y; });
    const nm = el.querySelector('#pf-name'); if (nm) nm.oninput = () => { st.name = nm.value; const ok = st.name.trim().split(/\s+/).length >= 2; const b = el.querySelector('#pf-approve'); const und = needsDecision(job).some(x => !job.decisions[x.id]); b.disabled = und || !CHECKS.every((c, i) => st.ticks[i]) || !ok; if (ok !== nameOK) { const y = el.querySelector('.pf-body').scrollTop; render(); el.querySelector('.pf-body').scrollTop = y; const n2 = el.querySelector('#pf-name'); n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); } };
    el.querySelectorAll('.pf-go').forEach(a => a.onclick = e => { e.preventDefault(); const t = el.querySelector(a.getAttribute('href')); t && t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const rd = el.querySelector('#pf-redesign'); if (rd) rd.onclick = () => { close(); opt.onRedesign && opt.onRedesign(ideas); };
    const result = status => ({ status, at: new Date().toISOString(), by: st.name.trim(), hash: job.hash, version: job.files.map(f => f.name).join(', '), checks: status === 'approved' ? CHECKS.slice() : [], statement: status === 'approved' ? STATEMENT : '', decisions: { ...job.decisions }, fixes: needsDecision(job).filter(x => job.decisions[x.id] === 'fix').map(x => x.lvl === 'spell' ? `${x.why}: “${x.found}” → “${x.fix}”` : x.title.replace(/<[^>]+>/g, '')), spell: job.spell.status });
    const ap = el.querySelector('#pf-approve'); if (ap) ap.onclick = () => { close(); opt.onDone && opt.onDone(result('approved')); };
    const sd = el.querySelector('#pf-send'); if (sd) sd.onclick = () => { close(); opt.onDone && opt.onDone(result('fix')); };
    el.querySelector('#pf-first').onclick = () => { close(); opt.onDone && opt.onDone(result('proofFirst')); };
  }
  job._rerender = () => { if (document.body.contains(el)) { const b = el.querySelector('.pf-body'); const y = b ? b.scrollTop : 0; render(); const b2 = el.querySelector('.pf-body'); if (b2) b2.scrollTop = y; } };
  render(); el.querySelector('.pf-x').focus();
  return { close };
}
return { spec, analyse, spell, open, saveFiles, loadFiles, dropFiles, CHECKS, STATEMENT, needsDecision, score };
})();

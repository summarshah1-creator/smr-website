/* Instant proof: reads the customer's PDF / JPG / PNG, checks it against the product, and shows
   a proof with cut and safe lines, marked problems, the free spelling & grammar check and the
   sign-off. Nothing is ever blocked: every problem can be sent to us to fix or printed as it is. */
window.Proof = (() => {
const C = window.SHOP_CONFIG || {};
/* Contact link from the shop's contact setting (app.js window.SHOP_ASK): WhatsApp when a number is set, else email. */
const ASK = { href: (s, t) => window.SHOP_ASK ? window.SHOP_ASK.href(s, t) : 'mailto:summar@smrgraphics.co.uk?subject=' + encodeURIComponent(s) + '&body=' + encodeURIComponent(t), via: () => window.SHOP_ASK ? window.SHOP_ASK.via() : 'by email' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHECKS = ['Spelling and grammar, every word', 'Names, phone numbers, emails, website and social handles', 'Prices, dates, times and addresses', 'Logo, colours and photos', 'Size, shape and layout (what goes where)'];
// same words as SMR Admin → Proofs (demo-lib/proofs.php PROOF_CHECKS / PROOF_STATEMENT): keep them identical
const STATEMENT = 'I have checked this proof carefully, including spelling, grammar, names, numbers, contact details, prices, dates, colours, size and layout. I approve it exactly as shown for printing / production / publishing. I understand that once I sign it off, SMR is not responsible for any mistakes in it, and any changes after this point may be charged as extra work.';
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
// One standard for paper (owner, 30 Nov; CUTLINE-REPORT.md): 3 mm bleed, keep words and logos 5 mm inside the cut, and only
// warn when they sit within 3 mm of it (every supplier's own risk zone). Products with figures of their own (banners, big
// posters, barrier covers, round stickers, folds) take them from the templates index (tpl/index.json), so proof and templates agree.
const PAPER = { bleed: 3, safe: 5, warn: 3 };
const OWN_FIGURES = ['pvc-banners', 'roller-banners', 'crowd-barrier-covers', 'caf-barrier-banners'];
function spec(pid, sel, mm, name, tpl) {
  if (tpl === undefined && typeof window !== 'undefined' && window.tplFor) tpl = window.tplFor(pid, sel);
  const A = tpl && tpl.trim_mm ? tpl : null;          // any template for this size (checked or not)
  const T = A && A.verified ? A : null;               // checked against the supplier's own file: sets the trim size
  if (T) mm = T.trim_mm.slice();
  const large = !!mm && Math.max(mm[0], mm[1]) > 600;
  const sides = /double/i.test(sel['Printed sides'] || sel.Type || '') ? 2 : 1;
  let pages = sides;
  if (pid === 'booklets') pages = parseInt(sel.Pages) || null;
  if ((pid === 'folded-leaflets' || pid === 'menus') && !/no fold/i.test(sel.Fold || 'x')) pages = 2;
  let { bleed, safe, warn } = PAPER, own = false;
  if (T && T.bleed_mm != null) bleed = +T.bleed_mm;                      // e.g. 1 mm on the 51 mm square sticker (supplier's file)
  if (OWN_FIGURES.includes(pid) || large) {
    own = true;
    if (A && A.bleed_mm != null) bleed = +A.bleed_mm;
    safe = A && A.safe_mm != null ? +A.safe_mm : pid === 'pvc-banners' ? 30 : pid === 'roller-banners' ? 10 : 15;
    warn = safe;                                                         // hems, eyelets and frames: keep the whole margin clear
  }
  const shape = A && A.shape === 'circle' ? 'circle' : 'rect';
  if (shape === 'circle' && A.safe_mm != null) safe = Math.max(+A.safe_mm, PAPER.safe);
  const corner = (T && +T.corner_radius_mm) || 0;
  return { mm, bleed, safe, warn, own, unchecked: own && !!A && !A.verified, shape, corner, pages,
    tpl: T ? { folds: T.folds || [], shape, corner } : null, folds: (T && T.folds) || [], large, bind: /perfect|wire/.test(pid) ? pid : '',
    template: pid === 'presentation-folders' || pid === 'ncr-pads', label: (sel.Size || sel['Flat size'] || '') + ' ' + name, sides };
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
// Colours in a PDF: which colour model the artwork uses (screen RGB or print CMYK), and whether small text is set in
// four-colour "rich" black (prints slightly blurry). Reads the PDF's own drawing instructions.
async function pdfColours(raw) {
  const { s, buf } = raw; const re = /\/FlateDecode[^>]{0,400}?>>\s*stream\r?\n/g; let m, n = 0;
  const out = { rich: false, rgb: /\/DeviceRGB\b|\/CalRGB\b|\/sRGB/.test(s), cmyk: /\/DeviceCMYK\b/.test(s) };
  const look = t => {
    if (/(^|\s)[\d.]+\s+[\d.]+\s+[\d.]+\s+(rg|RG)\b/.test(t)) out.rgb = true;
    if (/(^|\s)[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+(k|K)\b/.test(t)) out.cmyk = true;
    if (!out.rich && /\bBT\b/.test(t)) { const k = /([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+k\b([\s\S]{0,300})/g; let q; while ((q = k.exec(t))) { const [c, mg, y, kk] = [+q[1], +q[2], +q[3], +q[4]]; if (kk >= .8 && c + mg + y >= .6 && /T[jJ']|BT/.test(q[5])) { out.rich = true; break; } } }
  };
  look(s.slice(0, 4e6)); // uncompressed files
  while ((m = re.exec(s)) && n < 300) {
    n++; const st = m.index + m[0].length, en = s.indexOf('endstream', st); if (en < 0 || en - st > 3e6) continue;
    let bytes = buf.subarray(st, en); if (/ASCII85Decode/.test(s.slice(Math.max(0, m.index - 200), m.index + 30))) bytes = a85(bytes);
    const o = await inflate(bytes); if (!o || o.length > 8e6) continue;
    let t = ''; for (let i = 0; i < o.length; i += 65536) t += String.fromCharCode.apply(null, o.subarray(i, i + 65536));
    look(t); if (out.rich && out.rgb && out.cmyk) break;
  }
  return out;
}
// Where a designer's PDF says the cut is: the TrimBox and BleedBox in each page dictionary (InDesign, Illustrator,
// Affinity, Canva "PDF Print" all write them). pdf.js 3.11 doesn't expose them, so read them from the file itself:
// plain page objects first, then compressed object streams (PDF 1.5+). Returns [{ media, trim, bleed }] in points.
async function pdfBoxes(raw) {
  const { s, buf } = raw, out = [];
  const num = t => t.trim().split(/\s+/).map(Number);
  const look = t => {
    const re = /\/TrimBox\s*\[([^\]]+)\]/g; let m;
    while ((m = re.exec(t)) && out.length < 200) {
      // the page dictionary around it: from the nearest "/Type /Page" (or "<<") before, to the next "endobj" / ">>" run
      const a = Math.max(0, m.index - 1500), win = t.slice(a, m.index + 1500), at = m.index - a;
      const near = k => { const r = new RegExp('\\/' + k + '\\s*\\[([^\\]]+)\\]', 'g'); let q, best = null, bd = 1e9; while ((q = r.exec(win))) { const d = Math.abs(q.index - at); if (d < bd) { bd = d; best = q[1]; } } return best && bd < 900 ? num(best) : null; };
      const trim = num(m[1]); if (trim.length !== 4 || trim.some(isNaN)) continue;
      out.push({ trim, bleed: near('BleedBox'), media: near('MediaBox'), crop: near('CropBox') });
    }
  };
  look(s.slice(0, 8e6));
  if (!out.length) {   // compressed object streams
    const re = /\/ObjStm[^>]{0,400}?>>\s*stream\r?\n|\/FlateDecode[^>]{0,400}?\/ObjStm[^>]{0,200}?>>\s*stream\r?\n/g; let m, n = 0;
    while ((m = re.exec(s)) && n < 120 && out.length < 200) {
      n++; const st = m.index + m[0].length, en = s.indexOf('endstream', st); if (en < 0 || en - st > 4e6) continue;
      if (!/FlateDecode/.test(s.slice(Math.max(0, m.index - 300), m.index + m[0].length))) continue;
      const o = await inflate(buf.subarray(st, en)); if (!o || o.length > 8e6) continue;
      let t = ''; for (let i = 0; i < o.length; i += 65536) t += String.fromCharCode.apply(null, o.subarray(i, i + 65536));
      if (/TrimBox/.test(t)) look(t);
    }
  }
  return out;
}
// The boxes for one page, as shares of the rendered page picture (top-left origin), or null
function boxesFor(all, view, rotate) {
  if (!all || !all.length || rotate) return null;
  const vw = view[2] - view[0], vh = view[3] - view[1];
  const fits = b => b && Math.abs((b[2] - b[0]) - vw) < 1.5 && Math.abs((b[3] - b[1]) - vh) < 1.5;
  const inside = t => t[0] >= view[0] - .5 && t[1] >= view[1] - .5 && t[2] <= view[2] + .5 && t[3] <= view[3] + .5 && t[2] - t[0] > 10 && t[3] - t[1] > 10;
  let e = all.find(x => (fits(x.crop) || fits(x.media)) && inside(x.trim));
  if (!e && new Set(all.map(x => x.trim.join(' '))).size === 1 && inside(all[0].trim)) e = all[0];
  if (!e) return null;
  const n = b => [(b[0] - view[0]) / vw, (view[3] - b[3]) / vh, (b[2] - b[0]) / vw, (b[3] - b[1]) / vh];
  const t = n(e.trim);
  if (t[2] > .999 && t[3] > .999) return null;   // trim box = whole page: says nothing
  return { trim: t, bleed: e.bleed && inside(e.bleed) ? n(e.bleed) : null };
}
// A JPEG says how many colour channels it has in its frame header: 4 = CMYK, 3 = RGB, 1 = greyscale. PNGs are always RGB/grey.
function imageColours(raw, file) {
  const b = raw.buf;
  if (b[0] === 0xFF && b[1] === 0xD8) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xFF) { i++; continue; } const mk = b[i + 1];
      if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) { const nc = b[i + 9]; return nc === 4 ? 'cmyk' : nc === 1 ? 'grey' : 'rgb'; }
      i += 2 + (b[i + 2] << 8 | b[i + 3]);
    }
    return 'rgb';
  }
  if (b[0] === 0x89 && b[1] === 0x50) return b[25] === 0 || b[25] === 4 ? 'grey' : 'rgb';
  return /png|jpe?g/i.test(file.type + file.name) ? 'rgb' : null;
}

/* ---------- geometry: where the cut and safe lines sit on a page picture ---------- */
/* kinds:  bleed = the file has bleed (any amount; read from the PDF's boxes or real size, or the picture's shape)
           trim  = exactly the finished size with plain/white edges: cut at the edge, nothing lost
           grow  = exactly the finished size with colour to the edges: we enlarge it very slightly so colour reaches the bleed
           fit   = up to 5% the wrong shape: fitted to cover the bleed size, the overspill trimmed off
           other = more than 5% the wrong shape: blocked
   trim = the cut, area = what goes on the print file (cut + bleed), both as shares of the page picture (area can reach past
   the picture: that part is filled from the picture's edge). One uniform scale everywhere: nothing is ever stretched. */
function frame(w, h, sp, pg, inkAtEdge, src) {
  let [W, H] = sp.mm; const r = w / h;
  const rotated = W !== H && (r > 1) !== (W > H); if (rotated) [W, H] = [H, W];
  const b = sp.bleed, bW = W + 2 * b, bH = H + 2 * b, rb = bW / bH, rt = W / H;
  const tol = sp.large ? .025 : .015; let kind = null, T = null, via = '';
  const centred = (mw, mh, p) => [(1 - mw * p / w) / 2, (1 - mh * p / h) / 2, mw * p / w, mh * p / h];
  // 1. a PDF that says where its cut is (TrimBox): that IS the cut, whatever is round it (bleed, crop marks, slug)
  if (pg && pg.boxes) { const t = pg.boxes.trim, tw = t[2] * pg.mmW, th = t[3] * pg.mmH; if (Math.abs(tw / th - rt) / rt < tol) { kind = 'bleed'; T = t.slice(); via = 'box'; } }
  // 2. a PDF at its real size: the cut is centred and the rest is bleed (2 mm, 5 mm…) or crop marks. Absolute sizes, so
  //    big items and square items are never mistaken for "has bleed" (a ±0.6 mm allowance, not a percentage)
  if (!kind && pg) {
    const x = (pg.mmW - W) / 2, y = (pg.mmH - H) / 2;
    if (Math.abs(x - y) < 1 && x > -.6 && x <= 25 && y > -.6) { if (x < .6 && y < .6) kind = 'trim'; else { kind = 'bleed'; T = [x / pg.mmW, y / pg.mmH, W / pg.mmW, H / pg.mmH]; via = 'size'; } }
  }
  // 3. by shape: pictures, and PDFs made at another scale. "No bleed" or our standard bleed, whichever shape is closer;
  //    other amounts (2 mm, 5 mm…) only when the picture's pixel size proves it (made at a usual resolution, e.g. 300 dpi).
  //    When the shape can't tell them apart (square items, very big items) the pixel size decides, otherwise "no bleed"
  //    (the safe reading: the cut is never drawn inside the design by mistake)
  const DPI = [25, 40, 50, 72, 75, 96, 100, 120, 150, 200, 240, 300, 350, 400, 450, 600, 720, 1200];
  const [sw, sh] = src || [w, h];   // the picture's own pixel size (the proof copy may be smaller)
  const dpiOK = x => !pg && DPI.some(d => Math.abs(sw / ((W + 2 * x) / 25.4) - d) / d < .004 && Math.abs(sh / ((H + 2 * x) / 25.4) - d) / d < .004);
  const cands = [...new Set([0, b, 1, 1.5, 2, 2.5, 4, 5, 6, 8, 10])].filter(x => x === 0 || x === b || dpiOK(x)).map(x => [x, Math.abs(r - (W + 2 * x) / (H + 2 * x)) / r]).sort((p, q) => p[1] - q[1]);
  const best = cands[0];
  if (!kind && best[1] < tol) {
    const tied = cands.filter(c => c[1] - best[1] < .0015);
    const x = tied.length < 2 ? best[0] : (tied.find(c => dpiOK(c[0])) || tied.find(c => c[0] === 0) || best)[0];
    if (x === 0) kind = 'trim'; else { kind = 'bleed'; T = centred(W, H, Math.min(w / (W + 2 * x), h / (H + 2 * x))); via = 'shape'; }
  }
  const dB = Math.abs(r - rb) / rb, dT = Math.abs(r - rt) / rt;
  if (kind === 'trim' && inkAtEdge && inkAtEdge()) kind = 'grow';
  if (!kind) kind = Math.min(dB, dT) <= .05 ? 'fit' : 'other';
  let A;
  if (kind === 'trim') { T = centred(W, H, Math.min(w / W, h / H)); }
  else if (kind === 'grow' || kind === 'fit' || kind === 'other') { const p = Math.min(w / bW, h / bH); A = centred(bW, bH, p); T = centred(W, H, p); }
  const kx = T[2] / W, ky = T[3] / H;                 // share of the picture per mm
  if (!A) A = [T[0] - b * kx, T[1] - b * ky, T[2] + 2 * b * kx, T[3] + 2 * b * ky];
  const inset = m => { m = Math.min(m, W / 4, H / 4); return [T[0] + m * kx, T[1] + m * ky, T[2] - 2 * m * kx, T[3] - 2 * m * ky]; };
  const clip = [Math.max(0, A[0]), Math.max(0, A[1]), 0, 0]; clip[2] = Math.min(1, A[0] + A[2]) - clip[0]; clip[3] = Math.min(1, A[1] + A[3]) - clip[1];
  return { kind, via, rotated, trim: T, area: A, crop: clip, safe: inset(sp.safe), warn: inset(sp.warn), W, H, bleed: b, pxPerMM: w * kx, pageMM: pg ? [pg.mmW, pg.mmH] : null,
    realBleed: kind === 'bleed' ? Math.round(Math.min(T[0] / kx, T[1] / ky) * 10) / 10 : 0, cutSides: kind === 'fit' ? (A[2] < .999 ? 'sides' : 'top and bottom') : '' };
}
// does colour or a photo run right to the edge of the picture? (decides "grow" from "trim")
function inkAtEdge(c) {
  const A = 360, k = A / Math.max(c.width, c.height), w = Math.max(8, Math.round(c.width * k)), h = Math.max(8, Math.round(c.height * k));
  const d = canvasOf(c, w, h).getContext('2d').getImageData(0, 0, w, h).data;
  const inked = i => { const L = lumOf(d, i); return L < 232 || (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])) > 22; };
  const side = (x0, y0, x1, y1) => { let n = 0, t = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { t++; if (inked((y * w + x) * 4)) n++; } return t ? n / t : 0; };
  const s = 2;
  return Math.max(side(0, 0, w, s), side(0, h - s, w, h), side(0, 0, s, h), side(w - s, 0, w, h)) > .2;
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
  const round = sp.shape === 'circle';
  // background stops at the cut line (white edge after trimming): only when the file really has bleed round it
  if (fr.kind === 'bleed' && !round && fr.realBleed >= 1) {
    const bx = tx * .8, by = ty * .8;
    const edges = [['top', [tx, ty, tx + tw, ty + by], [tx, ty - by, tx + tw, ty - by * .15]], ['bottom', [tx, ty + th - by, tx + tw, ty + th], [tx, ty + th + by * .15, tx + tw, ty + th + by]],
      ['left', [tx, ty, tx + bx, ty + th], [tx - bx, ty, tx - bx * .15, ty + th]], ['right', [tx + tw - bx, ty, tx + tw, ty + th], [tx + tw + bx * .15, ty, tx + tw + bx, ty + th]]];
    for (const [nm, inside, outside] of edges) if (frac(...inside) > .55 && frac(...outside) < .15) out.white.push({ edge: nm, box: [outside[0], outside[1], outside[2] - outside[0], outside[3] - outside[1]] });
  }
  // strong detail (text, logos) within sp.warn mm of the cut (3 mm on paper). Between that and the 5 mm guide: no warning
  if (!isPdfWithText) {
    const G = fr.warn;   // the warning line
    const cs = Math.max(4, Math.round(Math.min((G[0] - tx) * w, (G[1] - ty) * h) * .9)) || 5;
    const strong = (x, y) => { const i = (y * w + x) * 4; return Math.abs(lumOf(d, i) - lumOf(d, i + 4)) + Math.abs(lumOf(d, i) - lumOf(d, i + w * 4)) > 110; };
    const dens = (x0, y0, ww = cs, hh = cs) => { let n = 0, t = 0; if (x0 < 0) { ww += x0; x0 = 0; } if (y0 < 0) { hh += y0; y0 = 0; } for (let y = y0; y < Math.min(h - 1, y0 + hh); y++) for (let x = x0; x < Math.min(w - 1, x0 + ww); x++) { t++; if (strong(x, y)) n++; } return t ? n / t : 0; };
    const X0 = Math.round(tx * w), Y0 = Math.round(ty * h), X1 = Math.round((tx + tw) * w), Y1 = Math.round((ty + th) * h);
    const SX0 = Math.round(G[0] * w), SY0 = Math.round(G[1] * h), SX1 = Math.round((G[0] + G[2]) * w), SY1 = Math.round((G[1] + G[3]) * h);
    // a round sticker: the cut is a circle, so the corners of the square are cut off too
    const cxp = (X0 + X1) / 2, cyp = (Y0 + Y1) / 2, R = (X1 - X0) / 2, Rw = (SX1 - SX0) / 2;
    const rOf = (x, y) => Math.hypot((x + cs / 2 - cxp) / R, (y + cs / 2 - cyp) / ((Y1 - Y0) / 2)) * R;
    const inner = []; for (let y = SY0; y < SY1 - cs; y += cs * 2) for (let x = SX0; x < SX1 - cs; x += cs * 2) if (!round || rOf(x, y) < Rw - cs) inner.push(dens(x, y));
    inner.sort((a, b) => a - b); const base = inner.length ? inner[Math.floor(inner.length * .6)] : 0;
    const lim = Math.max(.06, base * 2.5); const hits = [];
    for (let y = Y0; y < Y1 - 1; y += cs) for (let x = X0; x < X1 - 1; x += cs) {
      if (round) {
        const rr = rOf(x, y); if (rr < Rw - cs * .5 || rr > R * 1.42) continue;
        if (dens(x, y) <= lim) continue;
        // carries on outwards (a photo or background running off)? then it's meant to be cut
        const ux = (x + cs / 2 - cxp) / (rr || 1), uy = (y + cs / 2 - cyp) / (rr || 1), at = k => [Math.round(x + ux * cs * k), Math.round(y + uy * cs * k)];
        const ok = ([px, py]) => px >= 0 && py >= 0 && px < w - cs && py < h - cs, [ox, oy] = at(1.6), [ix, iy] = at(-1.6);
        if (ok([ox, oy]) ? dens(ox, oy) > lim * .45 : dens(ix, iy) > lim * .45) continue;
        hits.push([x / w, y / h, cs / w, cs / h]); continue;
      }
      // only the part of the cell between the cut and the warning line counts (so words just inside the line never trip it)
      const bl = SX0 - x, br = x + cs - SX1, bt = SY0 - y, bb = y + cs - SY1;
      if (Math.max(bl, br, bt, bb) < cs * .35) continue;
      const k2 = Math.max(bl, br, bt, bb), part = k2 === bl ? dens(x, y, bl, cs) : k2 === br ? dens(SX1, y, br, cs) : k2 === bt ? dens(x, y, cs, bt) : dens(x, SY1, cs, bb);
      if (part <= lim) continue;
      // a shape that carries on over the cut line (a photo, a pattern, a background) is meant to run off the edge: only
      // detail that stops short of the cut (words, a logo) counts as "too close". Look at the strip between it and the cut.
      const dl = x - X0, dr = X1 - (x + cs), dt = y - Y0, db = Y1 - (y + cs), m = Math.min(dl, dr, dt, db), ext = cs;
      const strip = m === dl ? dens(X0 - ext, y, dl + ext, cs) : m === dr ? dens(x + cs, y, dr + ext, cs) : m === dt ? dens(x, Y0 - ext, cs, dt + ext) : dens(x, y + cs, cs, db + ext);
      if (strip > lim * .45) continue;
      hits.push([x / w, y / h, cs / w, cs / h]);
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
async function readPdf(file, onPage, raw) {
  const lib = await pdfjs(); const data = new Uint8Array(await file.arrayBuffer());
  let allBoxes = []; try { if (raw) allBoxes = await pdfBoxes(raw); } catch (e) { }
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
    pages.push({ canvas: c, srcW: c.width, srcH: c.height, pdf: { page: pg, v1, text, missing, imgs, thin, mmW: v1.width / 72 * 25.4, mmH: v1.height / 72 * 25.4, boxes: boxesFor(allBoxes, pg.view, pg.rotate) } });
  }
  return { pages, total: doc.numPages };
}

/* ---------- the checks ----------
   They run in stages, one after another, so the customer can watch each one happen (STEPS). Every stage does real work on
   the file; MIN_STEP only stops a fast stage flashing past too quickly to read. */
const STEPS = [['open', 'Opening your file'], ['size', 'Size and bleed'], ['quality', 'Image quality'], ['colour', 'Colours'], ['edge', 'Text near the edge'], ['proof', 'Making your proof']];
const MIN_STEP = 480;
const wait = ms => new Promise(r => setTimeout(r, ms));
const plural = (n, one, many) => n === 1 ? one : many;
// levels, after the established printers (PROOF-FLOW-RESEARCH.md: Helloprint's Auto-applied / Check this, MOO's red / yellow):
//   'bad' = Can't print yet (blocks approval), 'warn' = Please check (never blocks), 'fixed' = Fixed for you (we do it, no action), 'note' = full check only
// rank: lower comes first in the result card
async function analyse(files, sp, onProgress) {
  files = [...files];
  const job = { id: 'J' + Date.now().toString(36), files: files.map(f => ({ name: f.name, type: f.type, size: f.size })), sp, pages: [], issues: [], passed: [], log: {}, spell: { status: 'waiting', issues: [], unclear: [] }, decisions: {} };
  const GROUP = /^(dpi|near|tiny|fonts|thin|bright|white|blank|flip|shape)$/;
  const add = (lvl, key, rank, title, detail, todo, page, boxes, design) => {
    const g = GROUP.test(key) && job.issues.find(x => x.key === key && x.lvl === lvl);
    if (g) { if (page != null) g.where.push({ page, boxes: boxes || [] }); return; }
    job.issues.push({ id: key + '-' + lvl, key, lvl, rank, title, detail, todo: todo || '', where: page != null ? [{ page, boxes: boxes || [] }] : [], design });
  };
  const pass = (step, t) => { job.passed.push(t); (job.log[step] = job.log[step] || []).push(t); };
  // one stage: tell the screen it started, do the work, keep it on screen for at least MIN_STEP, tell the screen it finished
  const stage = async (key, fn) => { const t0 = Date.now(); onProgress && onProgress(key, 'run'); await fn(); const left = MIN_STEP - (Date.now() - t0); if (left > 0) await wait(left); onProgress && onProgress(key, 'done'); };
  const prodName = (sp.label || '').trim();
  const sizeText = fr => `${fr.W} × ${fr.H} mm`;
  let total = 0; const raws = [];

  /* 1. open every file and draw each page at full proof quality */
  await stage('open', async () => {
    job.hash = await sha(files);
    for (const [fi, f] of files.entries()) {
      const isPdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
      const raw = await textOfBytes(f); raws.push({ raw, isPdf, f });
      if (STOCK.test(raw.s)) add('warn', 'stock', 40, 'A photo may still have a stock-photo watermark', `We found a stock-photo site’s name (${esc((raw.s.match(STOCK) || [''])[0])}) inside ${esc(f.name)}. A preview watermark prints exactly as it looks.`, 'Make sure every photo is the full, licensed version.', null, [], 'Use licensed, full-quality photos');
      if (isPdf) {
        const r = await readPdf(f, (i, n) => onProgress && onProgress('open', 'run', n > 1 ? `Page ${i} of ${n}` : ''), raw);
        total += r.total; r.pages.forEach((p, pi) => { p.fi = fi; p.pi = pi; job.pages.push(p); });
        if (r.total > r.pages.length) add('note', 'many', 60, `Your PDF has ${r.total} pages`, `We’ve shown the first ${r.pages.length}.`, 'Check you’ve uploaded the right file.', null);
      } else { const p = await readImage(f); p.fi = fi; p.pi = 0; job.pages.push(p); total++; }
    }
    if (!job.pages.length) throw new Error('No pages');
    pass('open', job.pages.length === 1 ? 'Your file opened and was read in full' : `All ${job.pages.length} pages opened and were read in full`);
  });
  const pc = job.pages.length;
  const pageName = i => pc === 2 && sp.sides === 2 ? (i ? 'the back' : 'the front') : 'page ' + (i + 1);
  let okSize = 0, noBleed = 0, otherShape = 0, scaled = null;

  /* 2. size, shape, bleed and page count */
  await stage('size', async () => {
    if (sp.pages && pc < sp.pages) {
      if (sp.sides === 2 && pc === 1) add('warn', 'pages', 20, 'We only have the front', 'This is printed on both sides, but your file has one page.', 'Add the back as a second page (or a second file). If you go ahead, the back will be left blank.');
      else add(sp.pages > 2 ? 'bad' : 'warn', 'pages', sp.pages > 2 ? 3 : 20, `Your file has ${pc} ${plural(pc, 'page', 'pages')}; we need ${sp.pages}`, sp.pages > 2 ? 'A booklet needs every page in the right order.' : 'Anything missing would be printed blank.', `Upload all ${sp.pages} pages, or change the page count above.`);
    } else if (sp.pages && pc > sp.pages && sp.pages > 2) {
      add('bad', 'pages', 3, `Your file has ${pc} pages; this booklet has ${sp.pages}`, 'A booklet needs exactly the pages you’ve ordered.', `Upload a ${sp.pages}-page file, or change the page count above.`);
    } else if (sp.pages && pc > sp.pages) {
      add('warn', 'pages', 20, `Your file has ${pc} pages; we only print ${sp.pages === 1 ? 'one' : sp.pages}`, sp.pages === 1 ? 'This is printed on one side, so only page 1 will be printed.' : sp.sides === 2 && sp.pages === 2 ? 'This is printed on both sides, so only pages 1 and 2 will be printed (front and back).' : `Only the first ${sp.pages} pages will be printed.`, sp.pages <= 2 ? 'If the other pages matter, upload the right file or choose double-sided / more pages above.' : 'If you need more pages, change the page count above.');
    } else if (sp.pages) pass('size', sp.pages === 1 ? 'One page, as expected' : sp.sides === 2 && sp.pages === 2 ? 'Front and back, as expected' : `${sp.pages} pages, as expected`);
    if (sp.template) add('note', 'template', 70, 'This product is printed on a shaped template', 'We place your design on the template and check it fits the folds and cuts.', 'Nothing to do: if anything needs moving we’ll do it and show you first.');
    // where the cut goes on every page; one placement for the whole job (a front that needs enlarging takes the back with it)
    const pgOf = pdf => pdf ? { mmW: pdf.mmW, mmH: pdf.mmH, boxes: pdf.boxes } : null;
    job.pages.forEach(p => { p.fr = sp.mm ? frame(p.canvas.width, p.canvas.height, sp, pgOf(p.pdf), () => inkAtEdge(p.canvas), [p.srcW, p.srcH]) : { kind: 'bleed', trim: [0, 0, 1, 1], area: [0, 0, 1, 1], safe: [.03, .03, .94, .94], warn: [.03, .03, .94, .94], crop: [0, 0, 1, 1], pxPerMM: 0 }; });
    if (sp.mm && job.pages.some(p => p.fr.kind === 'grow')) job.pages.forEach(p => { if (p.fr.kind === 'trim') p.fr = frame(p.canvas.width, p.canvas.height, sp, pgOf(p.pdf), () => true, [p.srcW, p.srcH]); });
    let grow = 0, fit = '', boxRead = 0, otherBleed = null;
    for (let i = 0; i < pc; i++) {
      const p = job.pages[i], pdf = p.pdf, fr = p.fr;
      p.printScale = 1;
      if (!sp.mm || sp.template) continue;
      if (fr.kind === 'bleed') okSize++; else if (fr.kind === 'trim') noBleed++; else if (fr.kind === 'grow') grow++; else if (fr.kind === 'fit') fit = fr.cutSides; else otherShape++;
      if (fr.via === 'box') boxRead++;
      if (fr.kind === 'bleed' && Math.abs(fr.realBleed - sp.bleed) >= .5 && otherBleed == null) otherBleed = fr.realBleed;
      if (pdf) { p.printScale = fr.W / (pdf.mmW * fr.trim[2]); if (['bleed', 'trim'].includes(fr.kind) && Math.abs(p.printScale - 1) > .04 && scaled == null) scaled = [Math.round(pdf.mmW * fr.trim[2]), Math.round(pdf.mmH * fr.trim[3])]; }
      if (fr.kind === 'other') {
        const box = []; const c = fr.area; if (c[0] > 0) box.push([0, 0, c[0], 1], [c[0] + c[2], 0, 1 - c[0] - c[2], 1]); if (c[1] > 0) box.push([0, 0, 1, c[1]], [0, c[1] + c[3], 1, 1 - c[1] - c[3]]);
        const yours = pdf ? `${Math.round(pdf.mmW)} × ${Math.round(pdf.mmH)} mm` : `${p.srcW} × ${p.srcH} pixels`;
        add('bad', 'shape', 1, 'Your design is the wrong shape', `Your file is ${yours}, but it needs to be ${sizeText(fr)}. Printed as it is, the shaded parts would be cut off.`, `Upload a file set up at ${fr.W + 2 * sp.bleed} × ${fr.H + 2 * sp.bleed} mm (${sizeText(fr)} plus ${sp.bleed} mm bleed on each edge), or ask us to resize it for you.`, i, box, 'Set the design up at the right size');
      }
      if (fr.rotated && i === 0 && fr.kind !== 'other') add('fixed', 'rotate', 80, 'Landscape design turned the right way round', '', '');
      const px = p.checks = pixelChecks(p.canvas, fr, sp, !!(pdf && pdf.text.length));
      if (px.blank) { if (pc > 1) add('warn', 'blank', 15, 'A page looks blank', 'Is that right?', 'If not, upload the right file.', i); continue; }
      if (fr.kind === 'bleed' && px.white.length) add('warn', 'white', 12, 'The background stops at the cut line', `On the ${px.white.map(x => x.edge).join(' and ')} edge${px.white.length > 1 ? 's' : ''} your colour stops exactly where we cut, so a thin white line can show after trimming.`, `Stretch the background ${sp.bleed} mm past the cut line, or ask us to do it.`, i, px.white.map(x => x.box), 'Extend the background into the bleed');
    }
    if (sp.mm && !sp.template) {
      const tb = sp.bleed;
      if (okSize === pc) pass('size', `Right size: ${sp.mm[0]} × ${sp.mm[1]} mm${otherBleed == null ? ` with ${tb} mm bleed` : ''}`);
      if (boxRead) pass('size', 'Cut line read from your PDF’s trim box (crop marks and anything outside it aren’t printed)');
      else if (otherBleed != null) pass('size', `Your file has ${otherBleed} mm bleed: the cut line is drawn where it really is`);
      if (noBleed === pc) pass('size', 'Plain edges, so no bleed is needed: nothing is lost when it’s cut');
      if (grow && !otherShape) add('fixed', 'grow', 79, `We’ll enlarge it very slightly so colour reaches the edge; about ${tb} mm round the outside is trimmed`, `Your file is the finished size with no bleed. Printers need colour to run ${tb} mm past the cut, so we fit it like this. The proof shows exactly what’s trimmed.`, '');
      if (fit && !otherShape) add('fixed', 'fit', 79, `Trimmed slightly at the ${fit} to fit`, `Your file is a little off the ${sp.mm[0]} × ${sp.mm[1]} mm shape, so we fit it to the size without stretching it. The shaded part is trimmed off.`, '');
      if (scaled) add('fixed', 'scaled', 81, `Scaled from ${scaled[0]} × ${scaled[1]} mm to ${sp.mm[0]} × ${sp.mm[1]} mm`, `It’s the right shape, so everything gets ${scaled[0] > sp.mm[0] && scaled[0] > sp.mm[1] ? 'smaller' : 'bigger'} in proportion. Check small text is still easy to read on the proof.`, '');
      if (sp.unchecked) add('note', 'confirm', 66, 'We confirm the set-up for this product by hand', `This product has its own margins (hems, frames or fixings). One of our team checks your file against the maker’s set-up before it’s printed and tells you if anything needs moving.`, '');
      if (sp.bind) add('note', 'spine', 67, sp.bind === 'perfect-bound-booklets' ? 'Inside pages lose a little at the spine' : 'Inside pages have holes along the binding edge', sp.bind === 'perfect-bound-booklets' ? 'A glued spine hides a strip of each inside page next to it. Keep words and logos well away from that edge.' : 'The wire binding punches holes along that edge. Keep words and logos well away from it.', 'Our team checks this by hand before it’s printed.');
    }
    if (!sp.mm) pass('size', 'This product has no standard print size, so our team checks your file against it by hand before anything is made');
  });

  /* 3. image quality: effective resolution of every picture at its printed size, and hairlines */
  let lowest = Infinity;
  await stage('quality', async () => {
    const good = sp.large ? 100 : 240, poor = sp.large ? 60 : 150, want = sp.large ? 150 : 300;
    for (let i = 0; i < pc; i++) {
      const p = job.pages[i], pdf = p.pdf, fr = p.fr; if (!sp.mm || sp.template || (p.checks && p.checks.blank)) continue;
      let pdpi;
      if (!pdf) {
        pdpi = p.dpi = Math.round(p.srcW * fr.trim[2] / fr.W * 25.4);   // picture pixels per inch at the printed size
      } else {
        for (const im of pdf.imgs) im.dpi = Math.round(Math.min(im.pw / (im.wPt / 72 * p.printScale), im.ph / (im.hPt / 72 * p.printScale)));
        pdpi = pdf.imgs.length ? Math.min(...pdf.imgs.map(m => m.dpi)) : Infinity;
        if (pdf.thin) add('warn', 'thin', 35, 'Some lines are very thin', 'Lines thinner than 0.25 pt may not show up in print.', 'Make fine lines at least 0.5 pt.', i);
      }
      p.effDpi = pdpi === Infinity ? null : pdpi;   // what the print file will carry (null = text and shapes only: sharp at any size)
      if (pdpi === Infinity) continue;
      lowest = Math.min(lowest, pdpi);
      const boxes = pdf ? pdf.imgs.filter(m => m.dpi < good).map(m => m.box) : [];
      const what = pdf ? 'A picture in your file' : 'Your image';
      // never blocks (owner, 30 Nov): say it may print soft and offer our redesign service; approving anyway is their choice and is recorded
      const redraw = ' <button type="button" class="pf-redraw" data-redraw>Want us to redraw it? Ask about our redesign service</button>';
      if (pdpi < good) add('warn', 'dpi', pdpi < poor ? 2 : 25, pdf ? 'A picture may print soft' : 'Your image may print soft', `${what} is about ${pdpi} dpi at this size (${want} dpi prints sharp), so it may look ${pdpi < poor ? 'blurry or blocky' : 'a little soft'} when printed. It will still print.`, `If you have a larger original, upload that instead.${redraw}`, i, boxes, 'Redraw low-resolution pictures sharply');
    }
    if (lowest !== Infinity && lowest >= good) pass('quality', `Pictures are sharp enough to print (${lowest >= want ? want + ' dpi or more' : 'about ' + lowest + ' dpi'})`);
    else if (lowest === Infinity && job.pages.some(p => p.pdf)) pass('quality', 'No photos to check: text and shapes print sharp at any size');
  });

  /* 4. colours: colour model of the file, very bright colours four-colour print can’t reach, rich-black text */
  await stage('colour', async () => {
    const model = new Set(); let rich = false;
    for (const { raw, isPdf, f } of raws) {
      if (isPdf) { const c = await pdfColours(raw); if (c.rgb) model.add('rgb'); if (c.cmyk) model.add('cmyk'); if (c.rich && job.pages.some(p => p.pdf && p.pdf.text.length)) rich = true; }
      else { const c = imageColours(raw, f); if (c) model.add(c); }
    }
    job.colour = model.has('rgb') && model.has('cmyk') ? 'mixed' : model.has('rgb') ? 'rgb' : model.has('cmyk') ? 'cmyk' : model.has('grey') ? 'grey' : null;
    let bright = 0;
    for (let i = 0; i < pc; i++) { const px = job.pages[i].checks || pixelChecks(job.pages[i].canvas, job.pages[i].fr, sp, true); job.pages[i].checks = px; if (px.bright && !px.blank) { bright++; } }
    if (job.colour === 'cmyk') pass('colour', 'Colours are set up for print (CMYK)');
    else if (job.colour === 'rgb' || job.colour === 'mixed') add('fixed', 'colour', 82, bright ? 'Screen colours (RGB) converted to print colours (CMYK): very bright ones will print a little duller' : 'Screen colours (RGB) converted to print colours (CMYK)', bright ? 'Very bright colours (neon greens, pinks and blues) will print a little duller, because print mixes colours from four inks. If an exact colour matters, tell us.' : 'Nothing in your file is too bright for print to match.', '');
    if (bright && job.colour !== 'rgb' && job.colour !== 'mixed') add('note', 'bright', 30, 'Some colours are brighter than print can match', 'Very bright colours (neon greens, pinks and blues) print a little duller, because print mixes colours from four inks.', 'If an exact colour matters, tell us and we’ll match it as closely as we can.');
    else if (job.colour === 'grey') pass('colour', 'Black and grey only: prints true');
    if (rich) add('note', 'richblack', 45, 'Some text uses four-colour black', 'Small text made from all four inks (rich black) can look slightly blurry.', 'For body text, plain black (K 100) prints crisper. We can change it for you.', null);
  });

  /* 5. text near the edge, tiny text, fonts, upside-down pages */
  await stage('edge', async () => {
    for (let i = 0; i < pc; i++) {
      const p = job.pages[i], pdf = p.pdf, fr = p.fr, px = p.checks; if (!sp.mm || sp.template || !px || px.blank || fr.kind === 'other') continue;
      const textBoxes = pdf ? pdf.text : [];
      let near = px.near;
      if (pdf && textBoxes.length) {
        const [sx, sy, sw, sh] = fr.warn, [tx, ty, tw, th] = fr.trim, rx = sw / 2, ry = sh / 2, cx = sx + rx, cy = sy + ry;
        const outCircle = b => [[b[0], b[1]], [b[0] + b[2], b[1]], [b[0], b[1] + b[3]], [b[0] + b[2], b[1] + b[3]]].some(([x, y]) => Math.hypot((x - cx) / rx, (y - cy) / ry) > 1);
        const onPage = b => b[0] + b[2] > tx - .2 * tw && b[0] < tx + 1.2 * tw;   // ignore slug / crop-mark text far outside the cut
        near = merge(textBoxes.filter(t => onPage(t.box) && (sp.shape === 'circle' ? outCircle(t.box) : t.box[0] < sx || t.box[1] < sy || t.box[0] + t.box[2] > sx + sw || t.box[1] + t.box[3] > sy + sh)).map(t => t.box));
      }
      else if (pdf) near = [];
      if (near.length) add('warn', 'near', 11, pdf ? 'Some words are very close to the cut' : 'Words or a logo look very close to the cut', `${sp.own ? `This product needs ${sp.safe} mm clear round the edge` : `They’re within ${sp.warn} mm of the cut line`}, so they could be trimmed off or look cramped.`, `Keep words and logos inside the green line, or ask us to move them in.`, i, near, 'Give the text more room from the edges');
      if (pdf) {
        const tiny = textBoxes.filter(t => t.pt * p.printScale < 6 && t.str.trim().length > 1);
        if (tiny.length) add('warn', 'tiny', 32, 'Some text is very small', 'Text under 6 pt is hard to read and can break up in print.', 'Make it 7 pt or bigger.', i, merge(tiny.map(t => t.box)), 'Make small text easier to read');
        const flips = textBoxes.filter(t => t.flip).length; if (textBoxes.length > 3 && flips > textBoxes.length / 2) add('warn', 'flip', 14, `${pageName(i)[0].toUpperCase() + pageName(i).slice(1)} looks upside down`, 'Most of the text on it is upside down.', 'If that’s not on purpose, ask us to turn it round.', i);
        if (pdf.missing.length) add('warn', 'fonts', 13, 'A font isn’t included in your PDF', `${esc([...new Set(pdf.missing)].slice(0, 3).join(', '))} ${new Set(pdf.missing).size > 1 ? 'aren’t' : 'isn’t'} embedded, so the text could print in a different font.`, 'Export the PDF with fonts embedded (or outlined), or ask us to fix it.', i);
      }
    }
    const anyText = job.pages.some(p => p.pdf && p.pdf.text.length);
    if (anyText && !job.issues.some(x => x.key === 'fonts')) pass('edge', 'Fonts are included in your PDF');
    if (sp.mm && !sp.template && !otherShape && !job.issues.some(x => x.key === 'near')) pass('edge', 'Text sits safely inside the edges');
    if (otherShape) (job.log.edge = job.log.edge || []).push({ t: 'We’ll check this once the file is the right shape', note: true });
    if (anyText && !job.issues.some(x => x.key === 'tiny')) pass('edge', 'Text is big enough to read');
  });

  /* 6. the proof pictures (and page 1 cut to the finished size, for the basket thumbnail) */
  await stage('proof', async () => {
    if (pc > 1) job.issues.forEach(x => { const ps = [...new Set(x.where.map(w => w.page + 1))]; if (ps.length && pc > 1) x.title += ps.length === pc ? (pc === 2 && sp.sides === 2 ? ' (both sides)' : pc === 2 ? ' (both pages)' : ' (every page)') : ps.length === 1 ? ` (${pageName(ps[0] - 1)})` : ` (pages ${ps.slice(0, -1).join(', ')} and ${ps[ps.length - 1]})`; });
    job.pages.forEach(p => { p.src = p.canvas.toDataURL('image/jpeg', .88); });
    const p0 = job.pages[0], t = p0.fr ? p0.fr.trim : [0, 0, 1, 1];
    const cw = Math.round(p0.canvas.width * t[2]), ch = Math.round(p0.canvas.height * t[3]);
    const tc = document.createElement('canvas'); tc.width = cw; tc.height = ch; tc.getContext('2d').drawImage(p0.canvas, p0.canvas.width * t[0], p0.canvas.height * t[1], cw, ch, 0, 0, cw, ch);
    job.mock = tc.toDataURL('image/jpeg', .9); job.mockW = cw; job.mockH = ch;
    // the print file plan: exactly what the customer approves, at the finished size plus bleed (printFile() makes it)
    if (sp.mm && !sp.template && !otherShape) {
      const r5 = v => Math.round(v * 1e5) / 1e5, n = Math.min(pc, sp.pages || pc), b = sp.bleed;
      // The customer's own PDF goes to the supplier untouched when it already matches: one PDF, every page printed, cut read
      // from its boxes or real size, full bleed, same scale, nothing refitted. Otherwise printFile() makes one from the proof.
      const isPdf = files.length === 1 && (/pdf/i.test(files[0].type) || /\.pdf$/i.test(files[0].name));
      // a page with more round the cut than the bleed (crop marks, a white margin) is never sent as it is (verification 1 Dec): with a
      // trim/bleed box printFile() crops it to trim + bleed (vectors kept); without boxes it's made by hand, never sent with its marks
      const extra = p => p.fr.kind === 'bleed' && p.fr.realBleed > b + .6;
      const orig = isPdf && n === pc && total === pc && job.pages.every(p => p.fr.kind === 'bleed' && (p.fr.via === 'box' || p.fr.via === 'size') && p.fr.realBleed >= b - .05 && !extra(p) && Math.abs(p.printScale - 1) < .01)
        && !job.issues.some(x => ['grow', 'fit', 'scaled'].includes(x.key));
      const manual = job.pages.slice(0, n).some(p => extra(p) && p.fr.via !== 'box') ? 'The file has a margin or crop marks round the artwork and no trim box: make the print file by hand at trim + ' + b + ' mm bleed, with no marks' : '';
      // where the print area sits in the customer's file, in words, for making it by hand if the browser can't
      const how = (p, i) => {
        const [W, H] = p.fr.rotated ? [sp.mm[1], sp.mm[0]] : sp.mm, A = p.fr.area, f1 = v => (Math.round(v * 10) / 10).toLocaleString('en-GB');
        const src = p.pdf ? [p.pdf.mmW, p.pdf.mmH, 'mm'] : [p.srcW, p.srcH, 'px'], u = src[2] === 'mm' ? ' mm' : ' px';
        const sc = p.pdf ? (W + 2 * b) / (A[2] * src[0]) : null;
        return `Page ${i + 1}: from the file take ${f1(A[2] * src[0])} × ${f1(A[3] * src[1])}${u} starting ${f1(A[0] * src[0])}${u} from the left and ${f1(A[1] * src[1])}${u} from the top` +
          `${sc ? `, scale ${f1(sc * 100)}%` : ''}, onto a ${f1(W + 2 * b)} × ${f1(H + 2 * b)} mm page (cut ${W} × ${H} mm, ${b} mm bleed)${A[0] < 0 || A[1] < 0 || A[0] + A[2] > 1 || A[1] + A[3] > 1 ? '; extend the edge colour where it runs short' : ''}.`;
      };
      const effs = job.pages.slice(0, n).map(p => p.effDpi).filter(v => v != null);
      job.print = { v: 1, mm: sp.mm.slice(), bleed: b, shape: sp.shape, large: !!sp.large, hash: job.hash, orig, manual, eff: effs.length ? Math.min(...effs) : null,
        pages: job.pages.slice(0, n).map((p, i) => ({ f: p.fi, p: p.pi, k: p.fr.kind, r: p.fr.rotated ? 1 : 0, a: p.fr.area.map(r5), t: p.fr.trim.map(r5), d: p.effDpi == null ? null : p.effDpi, how: how(p, i) })) };
    }
  });
  job.issues.sort((a, b) => a.rank - b.rank);
  job.lowestDpi = lowest === Infinity ? null : lowest;
  return job;
}
function score(job) { return job.issues.reduce((a, x) => a + (x.lvl === 'bad' ? 2 : x.design ? 1 : 0), 0) + job.spell.issues.length * .5; }
const needsDecision = job => [...job.issues.filter(x => x.lvl === 'bad' || x.lvl === 'warn'), ...job.spell.issues];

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
  if (job.logo) return;                // a logo for a promo item: no page or spelling checks, we send a proof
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

/* ---------- the checking screen ----------
   Shown while analyse() runs: the six stages tick through one after another as each one really finishes.
   When the proof opens straight afterwards it takes over the same window, so nothing flashes. */
const STEP_OF = { stock: 'open', many: 'open', pages: 'size', template: 'size', grow: 'size', fit: 'size', confirm: 'size', spine: 'size', shape: 'size', blank: 'size', white: 'size', bleed: 'size', scaled: 'size', rotate: 'size', colour: 'colour', dpi: 'quality', thin: 'quality', bright: 'colour', richblack: 'colour', near: 'edge', tiny: 'edge', flip: 'edge', fonts: 'edge' };
let pending = null;   // a checking window waiting to be turned into the proof
function wrapEl(label) {
  const el = document.createElement('div'); el.className = 'pf-wrap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  document.body.appendChild(el); document.body.classList.add('pf-open'); return el;
}
function checker(title, files) {
  const el = wrapEl('Checking your file'); const st = {}; let sub = '', fresh = '';
  const name = files && files.length ? files.map(f => f.name).join(', ') : '';
  el.innerHTML = `<div class="pf pf-chk"><div class="pfc-in">
      <div class="pfc-h"><b>Checking your file</b>${name ? `<span>${esc(name)}</span>` : ''}</div>
      <ol class="pfc-steps"></ol>
      <p class="pfc-f">${esc(title || '')}${title ? ' · ' : ''}Usually takes a few seconds</p></div></div>`;
  const ol = el.querySelector('.pfc-steps');
  const draw = () => {   // only the list changes, so the window itself stays still
    ol.innerHTML = STEPS.map(([k, t]) => { const s = st[k] || 'wait'; return `<li class="${s}${k === fresh ? ' pop' : ''}"><i aria-hidden="true"></i><span>${esc(t)}${s === 'run' && sub && k === 'open' ? `<small>${esc(sub)}</small>` : ''}</span><em class="sr">${/done/.test(s) ? 'done' : s === 'run' ? 'checking' : 'waiting'}</em></li>`; }).join('');
  };
  draw();
  return {
    progress(step, state, text) { if (typeof step !== 'string' || !STEPS.some(x => x[0] === step)) return; st[step] = state; sub = text || ''; fresh = state === 'done' ? step : ''; draw(); },
    // all done: mark each stage with what it found, then hand the window to open() (or close it if nobody wants it)
    done(job) {
      STEPS.forEach(([k]) => { const f = job.issues.filter(x => STEP_OF[x.key] === k); st[k] = f.some(x => x.lvl === 'bad') ? 'done bad' : f.some(x => x.lvl === 'warn') ? 'done warn' : 'done'; }); fresh = ''; draw();
      pending = { el, at: Date.now() };
      setTimeout(() => { if (pending && pending.el === el) { pending = null; el.classList.add('out'); setTimeout(() => { el.remove(); if (!document.querySelector('.pf-wrap')) document.body.classList.remove('pf-open'); }, 200); } }, 700);
    },
    fail() { el.remove(); if (!document.querySelector('.pf-wrap')) document.body.classList.remove('pf-open'); }
  };
}

/* ---------- the proof screen ---------- */
function marks(job, i, guides, list) {
  const p = job.pages[i], fr = p.fr; let h = '';
  const pct = b => `left:${b[0] * 100}%;top:${b[1] * 100}%;width:${b[2] * 100}%;height:${b[3] * 100}%`;
  if (guides && fr && job.sp.mm && !job.sp.template) {
    const sp = job.sp, t = fr.trim;
    // the cut's shape: a circle for round stickers, rounded corners where the template has them; everything outside it is shaded
    const rad = sp.shape === 'circle' ? 'border-radius:50%;' : sp.corner ? `border-radius:${sp.corner / fr.W * 100}% / ${sp.corner / fr.H * 100}%;` : '';
    const radS = sp.shape === 'circle' ? 'border-radius:50%;' : sp.corner > sp.safe ? `border-radius:${(sp.corner - sp.safe) / (fr.W - 2 * sp.safe) * 100}% / ${(sp.corner - sp.safe) / (fr.H - 2 * sp.safe) * 100}%;` : '';
    h += `<div class="pf-trim${sp.shape === 'circle' ? ' round' : ''}" style="${pct(t)};${rad}"><em>Cut around here</em></div><div class="pf-safe" style="${pct(fr.safe)};${radS}"></div>`;
    // folds (from the checked per-fold template): measured on the outside; the inside (page 2) is the sheet turned over
    const folds = (sp.folds || []).filter(f => f && f.at_mm > 0);
    if (folds.length) {
      const [TW, TH] = sp.mm, inside = i % 2 === 1;
      folds.forEach(f => {
        let ax = f.axis === 'y' ? 'y' : 'x', at = f.at_mm;
        if (inside && ax === 'x') at = TW - at;            // turned over left to right
        if (fr.rotated) ax = ax === 'x' ? 'y' : 'x';
        const k = ax === 'x' ? t[2] / fr.W : t[3] / fr.H, kp = 3 * k;   // 3 mm keep-clear each side of a fold
        h += ax === 'x' ? `<div class="pf-fold" style="${pct([t[0] + at * k - kp, t[1], kp * 2, t[3]])}"><i></i></div>` : `<div class="pf-fold y" style="${pct([t[0], t[1] + at * k - kp, t[2], kp * 2])}"><i></i></div>`;
      });
    }
  }
  const used = [];
  list.forEach((x, k) => x.where.filter(w => w.page === i).forEach(w => w.boxes.forEach(b => {
    const clash = used.filter(u => Math.abs(u[0] - b[0]) < .05 && Math.abs(u[1] - b[1]) < .04).length; used.push(b); // numbers on the same corner sit side by side
    h += `<div class="pf-box ${x.lvl}" style="${pct(b)}"><span style="margin-left:${clash * 30}px">${k + 1}</span></div>`;
  })));
  job.spell.unclear.filter(u => u.page === i && u.box).forEach(u => { const clash = used.filter(q => Math.abs(q[0] - u.box[0]) < .05 && Math.abs(q[1] - u.box[1]) < .04).length; used.push(u.box); h += `<div class="pf-box unclear" style="${pct(u.box)}"><span style="margin-left:${clash * 30}px">?</span></div>`; });
  return h;
}
const BAD_BLOCKS = true;   // "Needs fixing" problems can't be approved as they are: upload a new file or let us fix it
function open(job, opt) {
  // opt: { title, onDone(result), onRedesign(ideas), onReplace(), when: text or () => text (approve-by / new date), team: person-check line }
  const prev = document.activeElement;
  let el;
  if (pending && document.body.contains(pending.el)) { el = pending.el; pending = null; el.setAttribute('aria-label', 'Your proof'); }
  else el = wrapEl('Your proof');
  const st = { guides: true, ticks: {}, name: '', mode: null, full: false };
  const close = () => { el.remove(); if (!document.querySelector('.pf-wrap')) document.body.classList.remove('pf-open'); document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  const where = (x) => { const w0 = x.where.find(w => w.boxes.length) || x.where[0]; return w0 && job.pages.length > 1 ? ` <a href="#pf-p${w0.page}" class="pf-go">See it on ${job.sp.sides === 2 && job.pages.length === 2 ? (w0.page ? 'the back' : 'the front') : 'page ' + (w0.page + 1)}</a>` : ''; };
  const pointHTML = (x, k) => x.lvl === 'spell'
    ? `<li class="pf-pt spell"><i>${k + 1}</i><div><b>Check the spelling: “${esc(x.found)}”</b><span>${esc(x.why)}. Should it be “${esc(x.fix)}”?</span>${where(x)}</div></li>`
    : `<li class="pf-pt ${x.lvl}"><i>${k < 0 ? 'i' : k + 1}</i><div><b>${x.title}</b><span>${x.detail}</span>${x.todo ? `<span class="pf-todo">${x.todo}</span>` : ''}${where(x)}</div></li>`;
  function render() {
    const S = job.spell;
    const list = needsDecision(job);                                       // bad + warn + spelling, most important first
    const bad = job.issues.filter(x => x.lvl === 'bad');
    const notes = job.issues.filter(x => x.lvl === 'note'), fixed = job.issues.filter(x => x.lvl === 'fixed');
    const verdict = bad.length ? 'bad' : list.length ? 'warn' : 'ok';
    const head = { ok: 'Ready to print', warn: `Ready, with ${list.length === 1 ? '1 thing' : list.length + ' things'} to check`, bad: 'Can’t print yet' }[verdict];
    const sub = { ok: 'We checked the size, bleed, image quality, colours and text. We print your text exactly as it is in your file, so please read it carefully before you approve it.', warn: `It will print. Please check ${list.length === 1 ? 'the point' : 'the points'} below before you approve it.`, bad: `Don’t approve it yet. ${bad.length === 1 ? 'One thing needs' : bad.length + ' things need'} fixing first: upload a new file, or ask us to fix it.` }[verdict];
    const top = list.slice(0, 3), tips = notes.slice(0, Math.max(0, 3 - top.length));   // good-to-know notes fill any space left
    const spellLine = { waiting: 'Checking spelling and grammar…', running: 'Checking spelling and grammar…', done: S.issues.length ? `Spelling and grammar: ${S.issues.length === 1 ? '1 word' : S.issues.length + ' words'} to check (shown above)` : 'Spelling and grammar: no mistakes spotted', preview: 'Spelling and grammar check: runs on the live site', error: 'The spelling check couldn’t run just now. Please read every word carefully.' }[S.status];
    const allTicked = CHECKS.every((c, i) => st.ticks[i]);
    const nameOK = st.name.trim().split(/\s+/).length >= 2;
    const ideas = [...new Set(job.issues.map(x => x.design).filter(Boolean))];
    const mode = st.mode || (verdict === 'bad' && BAD_BLOCKS ? null : 'approve');
    const whenTxt = typeof opt.when === 'function' ? opt.when() : (opt.when || '');
    const full = STEPS.slice(0, 5).map(([k, t]) => {
      const iss = job.issues.filter(x => STEP_OF[x.key] === k), ok = job.log[k] || [];
      const tag = { bad: 'Can’t print yet', warn: 'Please check', fixed: 'Fixed for you', note: 'Good to know' };
      const rows = [...iss.map(x => { const n = list.indexOf(x); return `<li class="${x.lvl}"><b>${n >= 0 ? `<i>${n + 1}</i>` : ''}${x.title}</b><small>${tag[x.lvl]}</small>${x.detail || x.todo ? `<span>${x.detail}${x.todo ? ' ' + x.todo : ''}</span>` : ''}</li>`; }), ...ok.map(t => typeof t === 'string' ? `<li class="ok"><b>${esc(t)}</b></li>` : `<li class="note"><b>${esc(t.t)}</b></li>`)];
      return `<section><h4>${esc(t)}</h4><ul>${rows.join('') || '<li class="ok"><b>Nothing to report</b></li>'}</ul></section>`;
    }).join('') + `<section><h4>Spelling and grammar</h4><ul><li class="${S.status === 'done' && !S.issues.length ? 'ok' : S.issues.length ? 'warn' : 'note'}"><b>${esc(spellLine)}</b>${S.unclear.length ? `<span>We couldn’t read ${S.unclear.length === 1 ? 'one part' : S.unclear.length + ' parts'} clearly (marked “?”), so please check those yourself.</span>` : ''}<span>This check is automatic. It’s very good, but not perfect, so please read every word yourself.</span></li></ul></section>`;
    el.innerHTML = `<div class="pf">
      <header class="pf-h"><div><b>Your proof</b><span>${esc(opt.title || '')}</span></div><button type="button" class="pf-x" aria-label="Close">×</button></header>
      <div class="pf-body"><div class="pf-cols">
        <div class="pf-pages">
          <div class="pf-verdict ${verdict}" role="status"><i aria-hidden="true"></i><div><b>${head}</b><span>${sub}</span>${opt.team ? `<span class="pf-team">${esc(opt.team)}</span>` : ''}</div></div>
          ${job.sp.mm && !job.sp.template ? `<div class="pf-leg"><label><input type="checkbox" id="pf-guides" ${st.guides ? 'checked' : ''}> Show cut lines</label>${st.guides ? `<span class="t">Cut around here</span><span class="s">Keep words and logos inside</span><span class="b">Trimmed off (about ${job.sp.bleed} mm)</span>${(job.sp.folds || []).length ? '<span class="f">Fold</span>' : ''}` : ''}</div>${st.guides ? `<p class="pf-calm">Keep words and logos inside the green line. Colours and photos can run off the edge.</p>` : ''}` : ''}
          ${job.pages.map((p, i) => `<figure class="pf-pg" id="pf-p${i}"><div class="pf-img"><img src="${p.src}" alt="${job.pages.length > 1 ? 'Page ' + (i + 1) + ' of your' : 'Your'} design" width="${p.canvas.width}" height="${p.canvas.height}">${marks(job, i, st.guides, list)}</div>${job.pages.length > 1 ? `<figcaption>${job.sp.sides === 2 && job.pages.length === 2 ? (i ? 'Back' : 'Front') : 'Page ' + (i + 1)}</figcaption>` : ''}</figure>`).join('')}
        </div>
        <div class="pf-side">
          ${top.length || tips.length ? `<ol class="pf-pts">${top.map((x, k) => (k === 0 || (top[k - 1].lvl === 'bad') !== (x.lvl === 'bad') ? `<li class="pf-grp ${x.lvl === 'bad' ? 'bad' : 'warn'}">${x.lvl === 'bad' ? 'Can’t print yet' : 'Please check'}</li>` : '') + pointHTML(x, k)).join('')}${tips.length ? '<li class="pf-grp note">Good to know</li>' + tips.map(x => pointHTML(x, -1)).join('') : ''}</ol>` : ''}
          ${list.length > 3 ? `<p class="pf-more">And ${list.length - 3} more in the full check below.</p>` : ''}
          ${fixed.length ? `<div class="pf-fixed"><b>Fixed for you</b><ul>${fixed.map(x => `<li>${x.title}</li>`).join('')}</ul></div>` : ''}
          <p class="pf-spl ${S.status}">${esc(spellLine)}</p>
          <details class="pf-full" ${st.full ? 'open' : ''}><summary>See the full check</summary><div class="pf-full-in">${full}
            ${score(job) >= 3 && opt.onRedesign ? `<div class="pf-design"><b>Want it to look its best?</b><p>Our designers can use your file as the starting point. We agree the price with you before any work starts.</p><button type="button" class="btn small ghost" id="pf-redesign">Ask our designers to improve it</button></div>` : ''}
          </div></details>
          <section class="pf-ok">
          ${mode === 'approve' ? `
            <h3>Approve your proof</h3>
            ${whenTxt ? `<p class="pf-when${/has passed/.test(whenTxt) ? ' moved' : ''}">${esc(whenTxt)}</p>` : ''}
            <p class="pf-small">Nothing is printed until you approve it. We print your text exactly as it is in your file. Please tick each one once you’ve checked it:</p>
            ${CHECKS.map((c, i) => `<label class="pf-tick"><input type="checkbox" data-tick="${i}" ${st.ticks[i] ? 'checked' : ''}> ${esc(c)}</label>`).join('')}
            <div class="field"><label for="pf-name">Your full name</label><input id="pf-name" autocomplete="name" value="${esc(st.name)}" placeholder="First and last name"></div>
            <p class="pf-stmt">${esc(STATEMENT)}</p>
            <button class="btn green" type="button" id="pf-approve" ${!allTicked || !nameOK ? 'disabled' : ''}>${esc(opt.approveLabel || 'Approve my proof')}</button>
            <p class="pf-small">Once approved, this exact file and these options are what we print. Changing either means a new proof to approve.</p>
            ${!allTicked || !nameOK ? `<p class="pf-small">${!allTicked ? 'Tick all five checks' : ''}${!allTicked && !nameOK ? ' and type' : !nameOK ? 'Type' : ''}${!nameOK ? ' your full name' : ''} to approve.</p>` : ''}
            ${list.length ? `<button type="button" class="pf-alt" data-mode="fix">Ask us to fix ${list.length === 1 ? 'it' : 'these'} first instead</button>` : ''}`
          : mode === 'fix' ? `
            <h3>We’ll fix it for you</h3>
            <p>We’ll sort out ${list.length === 1 ? 'the point above' : 'the points above'} and send you a new proof to approve. Nothing is printed until you approve it, and your delivery date starts from then.</p>
            <button class="btn green" type="button" id="pf-send">Send it to us to fix</button>
            ${verdict !== 'bad' || !BAD_BLOCKS ? '<button type="button" class="pf-alt" data-mode="approve">No thanks, I’ll approve it as it is</button>' : ''}`
          : `
            <h3>Don’t approve it yet</h3>
            ${opt.onReplace ? '<button class="btn green" type="button" id="pf-replace">Upload a new file</button>' : ''}
            <button class="btn ${opt.onReplace ? 'ghost' : 'green'}" type="button" data-mode="fix">Ask us to fix it</button>
            <a class="pf-alt" href="${ASK.href('Question about my artwork', 'Hi SMR, I’ve a question about my artwork for ' + (opt.title || 'my order') + '.')}" target="_blank" rel="noopener">Ask us ${ASK.via()}</a>`}
          ${opt.onReplace && mode !== null ? '<button type="button" class="pf-alt" id="pf-replace2">Upload a different file</button>' : ''}
          <button type="button" class="pf-alt" id="pf-first">I’d rather you check it and send me a proof first</button>
          </section>
        </div></div>
      </div></div>`;
    const keep = fn => () => { const b = el.querySelector('.pf-body'), y = b ? b.scrollTop : 0; fn(); render(); const b2 = el.querySelector('.pf-body'); if (b2) b2.scrollTop = y; };
    el.querySelector('.pf-x').onclick = close;
    const g = el.querySelector('#pf-guides'); if (g) g.onchange = keep(() => { st.guides = g.checked; });
    const fd = el.querySelector('.pf-full'); fd.ontoggle = () => { st.full = fd.open; };
    el.querySelectorAll('[data-mode]').forEach(b => b.onclick = keep(() => { st.mode = b.dataset.mode; }));
    el.querySelectorAll('[data-tick]').forEach(c => c.onchange = keep(() => { st.ticks[c.dataset.tick] = c.checked; }));
    const nm = el.querySelector('#pf-name'); if (nm) nm.oninput = () => { st.name = nm.value; const ok = st.name.trim().split(/\s+/).length >= 2; const b = el.querySelector('#pf-approve'); b.disabled = !CHECKS.every((c, i) => st.ticks[i]) || !ok; if (ok !== nameOK) { keep(() => {})(); const n2 = el.querySelector('#pf-name'); n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); } };
    el.querySelectorAll('.pf-go').forEach(a => a.onclick = e => { e.preventDefault(); const t = el.querySelector(a.getAttribute('href')); t && t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const rd = el.querySelector('#pf-redesign'); if (rd) rd.onclick = () => { close(); opt.onRedesign && opt.onRedesign(ideas); };
    el.querySelectorAll('[data-redraw]').forEach(b => b.onclick = () => { if (opt.onRedesign) { close(); opt.onRedesign(ideas.length ? ideas : ['Redraw low-resolution pictures sharply']); } else window.open(ASK.href('Redraw my picture', 'Hi SMR, my picture for ' + (opt.title || 'my order') + ' may print soft. Could you redraw it? What would it cost?'), '_blank', 'noopener'); });
    el.querySelectorAll('#pf-replace, #pf-replace2').forEach(b => b.onclick = () => { close(); opt.onReplace && opt.onReplace(); });
    const result = status => {
      list.forEach(x => { job.decisions[x.id] = status === 'fix' ? 'fix' : 'keep'; });
      return { status, at: new Date().toISOString(), by: st.name.trim(), hash: job.hash, options: opt.options || null, version: job.files.map(f => f.name).join(', '), checks: status === 'approved' ? CHECKS.slice() : [], statement: status === 'approved' ? STATEMENT : '', decisions: { ...job.decisions }, fixes: status === 'fix' ? list.map(x => x.lvl === 'spell' ? `${x.why}: “${x.found}” → “${x.fix}”` : x.title.replace(/<[^>]+>/g, '')) : [], spell: job.spell.status,
        // approved with points still showing (e.g. a soft picture): their choice, recorded with the approval
        accepted: status === 'approved' ? list.filter(x => x.lvl !== 'spell').map(x => x.title.replace(/<[^>]+>/g, '').replace(/\s+\(.*\)$/, '')) : [],
        lowres: status === 'approved' && job.issues.some(x => x.key === 'dpi') ? { dpi: job.lowestDpi, accepted: true } : null,
        fixed: job.issues.filter(x => x.lvl === 'fixed').map(x => x.title.replace(/<[^>]+>/g, '')), print: status === 'approved' && job.print ? job.print : null };
    };
    const ap = el.querySelector('#pf-approve'); if (ap) ap.onclick = () => { close(); opt.onDone && opt.onDone(result('approved')); };
    const sd = el.querySelector('#pf-send'); if (sd) sd.onclick = () => { close(); opt.onDone && opt.onDone(result('fix')); };
    el.querySelector('#pf-first').onclick = () => { close(); opt.onDone && opt.onDone(result('proofFirst')); };
  }
  job._rerender = () => { if (document.body.contains(el)) { const b = el.querySelector('.pf-body'); const y = b ? b.scrollTop : 0; render(); const b2 = el.querySelector('.pf-body'); if (b2) b2.scrollTop = y; } };
  render(); el.querySelector('.pf-x').focus();
  return { close };
}
/* ---------- the print file (owner rules, 30 Nov) ----------
   Only the artwork: never a proof line, cut line, safe line, label, note or watermark. The cut is marked only in the PDF's
   own TrimBox / BleedBox. plan = approval.print (job.print):
   - plan.orig: the customer's PDF already matches, so it IS the print file, untouched (this function isn't called).
   - otherwise each page is placed exactly as the customer approved it (enlarged / fitted / scaled) on a page of the finished
     size plus bleed. PDF pages are embedded as they are (vectors and pictures kept at full quality); pictures are embedded
     from the original file (their own pixels, never re-drawn). Where the placement reaches past the file's edge, a stretched
     copy underneath carries the edge colour out. If this can't be done here, it throws {manual:true}: the owner makes it by
     hand from the placement written in the plan, so a soft file never goes to the supplier. */
let plP;
function pdflib() {
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => window.PDFLib ? ok(window.PDFLib) : no(new Error('pdf-lib')); s.onerror = () => { s.remove(); no(new Error('pdf-lib did not load')); }; document.head.appendChild(s); });
  if (!plP) plP = (window.PDFLib ? Promise.resolve(window.PDFLib) : load('vendor/pdf-lib.min.js')).catch(e => { plP = null; throw e; });
  return plP;
}
async function printFile(files, plan, onProgress) {
  if (!plan || !plan.pages || !plan.pages.length) throw new Error('No print plan');
  const manual = why => Object.assign(new Error(why), { manual: true });
  let L; try { L = await pdflib(); } catch (e) { throw manual('The PDF tool didn’t load'); }
  files = [...files];
  const out = await L.PDFDocument.create(); const src = {}, ims = {};
  const PT = 72 / 25.4;
  for (const [n, pl] of plan.pages.entries()) {
    onProgress && onProgress(n, plan.pages.length);
    const f = files[pl.f]; if (!f) throw manual('A file is missing');
    let [W, H] = plan.mm; if (pl.r) [W, H] = [H, W];
    const b = plan.bleed, pw = (W + 2 * b) * PT, ph = (H + 2 * b) * PT, A = pl.a;
    const page = out.addPage([pw, ph]);
    let obj, draw;
    try {
      if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) {
        if (!src[pl.f]) src[pl.f] = await L.PDFDocument.load(new Uint8Array(await f.arrayBuffer()), { ignoreEncryption: true, updateMetadata: false });
        const sp = src[pl.f].getPage(pl.p);
        if (sp.getRotation().angle % 360) throw manual('The page is turned in the file');
        const cb = sp.getCropBox();   // pdf.js measured everything on the crop box
        obj = await out.embedPage(sp, { left: cb.x, bottom: cb.y, right: cb.x + cb.width, top: cb.y + cb.height });
        draw = (o) => page.drawPage(obj, o);
      } else {
        if (!ims[pl.f]) { const by = new Uint8Array(await f.arrayBuffer()); ims[pl.f] = by[0] === 0x89 ? await out.embedPng(by) : await out.embedJpg(by); }
        obj = ims[pl.f]; draw = (o) => page.drawImage(obj, o);
      }
    } catch (e) { throw e.manual ? e : manual('This file couldn’t be placed here: ' + (e.message || e)); }
    // the whole file at the approved scale: its width/height on the page, and where its bottom-left corner lands
    const fw = pw / A[2], fh = ph / A[3], x = -A[0] * fw, y = ph + A[1] * fh - fh;
    const short = A[0] < -1e-4 || A[1] < -1e-4 || A[0] + A[2] > 1 + 1e-4 || A[1] + A[3] > 1 + 1e-4;
    if (short) {   // carry the edge colour out: a copy stretched over the whole page underneath, white where the real one sits
      draw({ x: 0, y: 0, width: pw, height: ph });
      const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(pw, x + fw), y1 = Math.min(ph, y + fh);
      page.drawRectangle({ x: x0, y: y0, width: x1 - x0, height: y1 - y0, color: L.rgb(1, 1, 1) });
    }
    draw({ x, y, width: fw, height: fh });
    page.setMediaBox(0, 0, pw, ph); page.setBleedBox(0, 0, pw, ph); page.setTrimBox(b * PT, b * PT, W * PT, H * PT); page.setCropBox(0, 0, pw, ph);
  }
  out.setTitle('Print file ' + String(plan.hash || '').slice(0, 12)); out.setProducer('SMR print shop'); out.setCreator('SMR print shop');
  const bytes = await out.save();
  return { blob: new Blob([bytes], { type: 'application/pdf' }), dpi: plan.eff == null ? null : plan.eff, pages: plan.pages.length };
}
return { spec, analyse, checker, spell, open, saveFiles, loadFiles, dropFiles, printFile, CHECKS, STATEMENT, needsDecision, score };
})();

/* TutorBook shared whiteboard. Vector strokes on pages, synced through the classroom's data channel.
   Tools: pen, highlighter, line, arrow, rectangle, circle, text, eraser, graph paper, images, pages, undo/redo, export. */
(function () {
  'use strict';
  const { icon, esc, uid, toast } = TB;
  const COLOURS = ['#1D1328', '#6A03B4', '#F5217F', '#1E7F5C', '#1565C0', '#E07B00', '#ffffff'];
  const W = 1600, H = 1000; // logical board size; scaled to fit

  function create(host, { send = () => {}, me = { id: 'me', name: 'You' }, canClear = true, bg = 'plain', onChange } = {}) {
    const state = { pages: [{ id: uid('pg'), strokes: [], bg, image: null }], page: 0, tool: 'pen', colour: COLOURS[1], size: 4, undo: [], redo: [] };
    const el = document.createElement('div'); el.className = 'wb';
    el.innerHTML = `<div class="wb-tools" role="toolbar" aria-label="Whiteboard tools">
      ${[['pen', 'pen', 'Pen'], ['hl', 'hl', 'Highlighter'], ['line', 'line', 'Line'], ['arrow', 'arrowTool', 'Arrow'], ['rect', 'square', 'Rectangle'], ['circle', 'circle', 'Circle'], ['text', 'text', 'Text'], ['eraser', 'eraser', 'Eraser']].map(([k, ic, l]) => `<button data-tool="${k}" aria-pressed="${k === 'pen'}" title="${l}" aria-label="${l}">${icon(ic)}</button>`).join('')}
      <span class="sep"></span>${COLOURS.map((c, i) => `<button data-col="${c}" aria-pressed="${i === 1}" aria-label="Colour ${c}"><span class="sw" style="background:${c}"></span></button>`).join('')}
      <span class="sep"></span><button data-size aria-label="Line thickness" title="Thickness"><span style="font:700 13px var(--f-m)" data-sz>M</span></button>
      <button data-act="undo" aria-label="Undo" title="Undo">${icon('undo')}</button><button data-act="redo" aria-label="Redo" title="Redo">${icon('redo')}</button>
      <button data-act="grid" aria-label="Graph paper" title="Graph paper">${icon('grid')}</button><label title="Add an image" style="display:inline-grid"><span class="sr">Add an image</span><input type="file" accept="image/*" class="sr" data-img><span style="width:38px;height:38px;display:grid;place-items:center;border-radius:10px;cursor:pointer">${icon('image')}</span></label>
      <span class="sep"></span><button data-act="prev" aria-label="Previous page">${icon('back')}</button><span class="pg" data-pg>1/1</span><button data-act="next" aria-label="Next page">${icon('arrow')}</button><button data-act="add" aria-label="New page" title="New page">${icon('plus')}</button>
      <span class="sep"></span><button data-act="png" aria-label="Download as image" title="Download">${icon('download')}</button>${canClear ? `<button data-act="clear" aria-label="Clear page" title="Clear page">${icon('trash')}</button>` : ''}
    </div><div class="wb-canvas"><canvas></canvas></div>`;
    host.appendChild(el);
    const box = el.querySelector('.wb-canvas'), cv = el.querySelector('canvas'); let ctx = cv.getContext('2d');
    const imgs = {};
    let scale = 1, ox = 0, oy = 0, cur = null, cursors = {};
    const pg = () => state.pages[state.page];

    function fit() {
      const r = box.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
      scale = Math.min(r.width / W, r.height / H); ox = (r.width - W * scale) / 2; oy = (r.height - H * scale) / 2;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy); draw();
    }
    const ro = new ResizeObserver(fit); ro.observe(box);
    function bgDraw(p) {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      if (p.image) { const im = imgOf(p.image); if (im.complete && im.naturalWidth) { const s = Math.min(W / im.naturalWidth, H / im.naturalHeight); ctx.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); } }
      if (p.bg === 'grid') { ctx.strokeStyle = '#E9E1F2'; ctx.lineWidth = 1; for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } ctx.strokeStyle = '#C9B6DE'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); }
    }
    function imgOf(src) { if (!imgs[src]) { const im = new Image(); im.onload = draw; im.src = src; imgs[src] = im; } return imgs[src]; }
    function stroke(s) {
      ctx.save(); ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = s.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (s.k === 'hl') { ctx.globalAlpha = .32; ctx.lineWidth = s.w * 4; }
      const p = s.p;
      if (s.k === 'pen' || s.k === 'hl') { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length - 2; i += 2) { const mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2; ctx.quadraticCurveTo(p[i], p[i + 1], mx, my); } if (p.length > 2) ctx.lineTo(p[p.length - 2], p[p.length - 1]); else ctx.lineTo(p[0] + .1, p[1]); ctx.stroke(); }
      else if (s.k === 'line' || s.k === 'arrow') { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.stroke(); if (s.k === 'arrow') { const a = Math.atan2(p[3] - p[1], p[2] - p[0]), l = 14 + s.w * 3; ctx.beginPath(); ctx.moveTo(p[2], p[3]); ctx.lineTo(p[2] - l * Math.cos(a - .45), p[3] - l * Math.sin(a - .45)); ctx.lineTo(p[2] - l * Math.cos(a + .45), p[3] - l * Math.sin(a + .45)); ctx.closePath(); ctx.fill(); } }
      else if (s.k === 'rect') { ctx.strokeRect(Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.abs(p[2] - p[0]), Math.abs(p[3] - p[1])); }
      else if (s.k === 'circle') { ctx.beginPath(); ctx.ellipse((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, Math.abs(p[2] - p[0]) / 2, Math.abs(p[3] - p[1]) / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
      else if (s.k === 'text') { ctx.font = `${12 + s.w * 5}px "Albert Sans", sans-serif`; ctx.textBaseline = 'top'; String(s.t).split('\n').forEach((ln, i) => ctx.fillText(ln, p[0], p[1] + i * (16 + s.w * 6))); }
      else if (s.k === 'img') { const im = imgOf(s.src); if (im.complete) ctx.drawImage(im, p[0], p[1], p[2], p[3]); }
      ctx.restore();
    }
    function draw() {
      const r = box.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#EEE8F4'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
      const p = pg(); bgDraw(p); p.strokes.forEach(stroke); if (cur) stroke(cur);
      el.querySelector('[data-pg]').textContent = `${state.page + 1}/${state.pages.length}`;
    }
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) - ox) / scale), Math.round(((e.clientY - r.top) - oy) / scale)]; };
    function hit(s, x, y) {
      const d = 14 + s.w; const p = s.p;
      if (s.k === 'pen' || s.k === 'hl') { for (let i = 0; i < p.length; i += 2) if (Math.hypot(p[i] - x, p[i + 1] - y) < d) return true; return false; }
      if (s.k === 'text') return x >= p[0] - 6 && y >= p[1] - 6 && x <= p[0] + 30 * String(s.t).length && y <= p[1] + 40;
      const [a, b, c2, dd] = s.k === 'img' ? [p[0], p[1], p[0] + p[2], p[1] + p[3]] : p;
      return x >= Math.min(a, c2) - d && x <= Math.max(a, c2) + d && y >= Math.min(b, dd) - d && y <= Math.max(b, dd) + d;
    }
    let lastCursor = 0;
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e);
      if (state.tool === 'text') { addText(x, y); return; }
      if (state.tool === 'eraser') { erase(x, y); cur = { k: 'eraser' }; return; }
      cur = { id: uid('s'), k: state.tool, c: state.colour, w: state.size, p: state.tool === 'pen' || state.tool === 'hl' ? [x, y] : [x, y, x, y], by: me.id };
      draw();
    });
    cv.addEventListener('pointermove', (e) => {
      const [x, y] = pt(e);
      if (Date.now() - lastCursor > 70) { lastCursor = Date.now(); send({ t: 'wb', op: 'cur', x, y, n: me.name }); }
      if (!cur) return;
      if (cur.k === 'eraser') { erase(x, y); return; }
      if (cur.k === 'pen' || cur.k === 'hl') { const l = cur.p.length; if (Math.hypot(cur.p[l - 2] - x, cur.p[l - 1] - y) > 1.5) cur.p.push(x, y); } else { cur.p[2] = x; cur.p[3] = y; }
      draw();
    });
    const end = () => { if (!cur) return; if (cur.k !== 'eraser') commit(cur); cur = null; draw(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    function commit(s) { pg().strokes.push(s); state.undo.push({ op: 'add', page: state.page, s }); state.redo = []; send({ t: 'wb', op: 'add', page: state.page, s }); onChange && onChange(); }
    function erase(x, y) { const p = pg(); const h = p.strokes.filter((s) => hit(s, x, y)); if (!h.length) return; h.forEach((s) => { p.strokes = p.strokes.filter((z) => z.id !== s.id); state.undo.push({ op: 'del', page: state.page, s }); send({ t: 'wb', op: 'del', page: state.page, id: s.id }); }); draw(); onChange && onChange(); }
    function addText(x, y) {
      const r = cv.getBoundingClientRect(); const ta = document.createElement('textarea'); ta.className = 'wb-text'; ta.style.left = (x * scale + ox) + 'px'; ta.style.top = (y * scale + oy) + 'px'; ta.style.color = state.colour; ta.rows = 1; box.appendChild(ta); setTimeout(() => ta.focus(), 20);
      const done = () => { const t = ta.value.trim(); ta.remove(); if (t) { commit({ id: uid('s'), k: 'text', c: state.colour, w: state.size, p: [x, y], t, by: me.id }); draw(); } };
      ta.addEventListener('blur', done); ta.addEventListener('keydown', (e) => { if (e.key === 'Escape') { ta.value = ''; ta.blur(); } if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); } });
    }
    function undo() { const a = state.undo.pop(); if (!a) return; const p = state.pages[a.page]; if (!p) return; if (a.op === 'add') { p.strokes = p.strokes.filter((s) => s.id !== a.s.id); send({ t: 'wb', op: 'del', page: a.page, id: a.s.id }); } else { p.strokes.push(a.s); send({ t: 'wb', op: 'add', page: a.page, s: a.s }); } state.redo.push(a); draw(); }
    function redo() { const a = state.redo.pop(); if (!a) return; const p = state.pages[a.page]; if (a.op === 'add') { p.strokes.push(a.s); send({ t: 'wb', op: 'add', page: a.page, s: a.s }); } else { p.strokes = p.strokes.filter((s) => s.id !== a.s.id); send({ t: 'wb', op: 'del', page: a.page, id: a.s.id }); } state.undo.push(a); draw(); }
    const SIZES = [[2, 'S'], [4, 'M'], [8, 'L'], [14, 'XL']];
    el.querySelector('.wb-tools').addEventListener('click', async (e) => {
      const t = e.target.closest('[data-tool]'); if (t) { state.tool = t.dataset.tool; el.querySelectorAll('[data-tool]').forEach((x) => x.setAttribute('aria-pressed', x === t)); cv.style.cursor = state.tool === 'text' ? 'text' : 'crosshair'; }
      const c = e.target.closest('[data-col]'); if (c) { state.colour = c.dataset.col; el.querySelectorAll('[data-col]').forEach((x) => x.setAttribute('aria-pressed', x === c)); if (state.tool === 'eraser') el.querySelector('[data-tool=pen]').click(); }
      if (e.target.closest('[data-size]')) { const i = (SIZES.findIndex((s) => s[0] === state.size) + 1) % SIZES.length; state.size = SIZES[i][0]; el.querySelector('[data-sz]').textContent = SIZES[i][1]; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const k = a.dataset.act;
      if (k === 'undo') undo(); if (k === 'redo') redo();
      if (k === 'grid') { pg().bg = pg().bg === 'grid' ? 'plain' : 'grid'; send({ t: 'wb', op: 'bg', page: state.page, bg: pg().bg }); draw(); }
      if (k === 'prev' && state.page > 0) goPage(state.page - 1, true);
      if (k === 'next' && state.page < state.pages.length - 1) goPage(state.page + 1, true);
      if (k === 'add') { state.pages.push({ id: uid('pg'), strokes: [], bg: pg().bg, image: null }); send({ t: 'wb', op: 'newpage', bg: pg().bg }); goPage(state.pages.length - 1, true); }
      if (k === 'clear') { if (!(await TB.confirmBox('Clear everything on this page for everyone?'))) return; pg().strokes = []; pg().image = null; send({ t: 'wb', op: 'clear', page: state.page }); draw(); }
      if (k === 'png') { const out = document.createElement('canvas'); out.width = W; out.height = H; const keep = ctx; ctx = out.getContext('2d'); try { const p = pg(); bgDraw(p); p.strokes.forEach(stroke); } finally { ctx = keep; } out.toBlob((b) => TB.download('whiteboard-page-' + (state.page + 1) + '.png', b)); }
    });
    el.querySelector('[data-img]').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return; if (f.size > 3e6) return toast('Images up to 3 MB.', 'err');
      const src = await (window.Classroom ? Classroom.shareFile(f) : new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }));
      const im = imgOf(src); im.onload = () => { const s = Math.min(700 / im.naturalWidth, 500 / im.naturalHeight, 1); commit({ id: uid('s'), k: 'img', src, p: [80, 80, im.naturalWidth * s, im.naturalHeight * s], w: 0, by: me.id }); draw(); };
      e.target.value = '';
    });
    function goPage(i, broadcast) { state.page = i; if (broadcast) send({ t: 'wb', op: 'page', page: i }); draw(); }
    function apply(m) {
      if (m.op === 'cur') { let c = cursors[m.from]; if (!c) { c = document.createElement('span'); c.className = 'cursor-tag'; c.style.background = ['#C2185B', '#1565C0', '#1E7F5C', '#E07B00'][Object.keys(cursors).length % 4]; box.appendChild(c); cursors[m.from] = c; } c.textContent = m.n; c.style.left = (m.x * scale + ox) + 'px'; c.style.top = (m.y * scale + oy) + 'px'; clearTimeout(c._t); c.style.opacity = 1; c._t = setTimeout(() => (c.style.opacity = 0), 2500); return; }
      if (m.op === 'add') { const p = state.pages[m.page] || (state.pages[m.page] = { id: uid('pg'), strokes: [], bg: 'plain' }); if (!p.strokes.some((s) => s.id === m.s.id)) p.strokes.push(m.s); }
      if (m.op === 'del') { const p = state.pages[m.page]; if (p) p.strokes = p.strokes.filter((s) => s.id !== m.id); }
      if (m.op === 'clear') { const p = state.pages[m.page]; if (p) { p.strokes = []; p.image = null; } }
      if (m.op === 'bg') { const p = state.pages[m.page]; if (p) p.bg = m.bg; }
      if (m.op === 'newpage') state.pages.push({ id: uid('pg'), strokes: [], bg: m.bg || 'plain' });
      if (m.op === 'page') state.page = Math.min(m.page, state.pages.length - 1);
      if (m.op === 'load') { state.pages = m.data.pages; state.page = m.data.page || 0; }
      if (m.op === 'image') { const p = state.pages[m.page] || state.pages[state.page]; p.image = m.src; }
      draw(); onChange && onChange();
    }
    function setImage(src, newPage) { if (newPage) { state.pages.push({ id: uid('pg'), strokes: [], bg: 'plain', image: null }); state.page = state.pages.length - 1; send({ t: 'wb', op: 'newpage', bg: 'plain' }); send({ t: 'wb', op: 'page', page: state.page }); } pg().image = src; send({ t: 'wb', op: 'image', page: state.page, src }); draw(); }
    function snapshot() { return { pages: state.pages, page: state.page }; }
    function load(data) { if (data && data.pages && data.pages.length) { state.pages = data.pages; state.page = data.page || 0; draw(); } }
    function isEmpty() { return state.pages.every((p) => !p.strokes.length && !p.image); }
    function destroy() { ro.disconnect(); el.remove(); }
    setTimeout(fit);
    return { el, apply, snapshot, load, setImage, isEmpty, destroy, fit };
  }
  window.Whiteboard = { create };
})();

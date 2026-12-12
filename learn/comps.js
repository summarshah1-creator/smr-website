/* SMR AI Edge: Learning Lab · scene components (the "comp/<name>" entries in assets/manifest.json).
   Each component: mount(el, props, ctx) → state, update(state, t, dur). Pure functions of t (seconds into the beat),
   so the live player and the frame-by-frame renderer always show the same picture.
   Stage is 1080×1920. Keep content between y≈330 (under the top bar) and y≈1480 (above the captions). */
(function () {
  'use strict';
  var LL = window.LL = window.LL || {};
  LL.comp = LL.comp || {};
  var P = function (t, a, b) { return LL.prog(t, a, b); }, E = LL.ease, el = LL.el, esc = LL.esc;
  var TOP = 330, BOT = 1480;
  function money(v, opts) { opts = opts || {}; return opts.gbpOnly ? LL.gbp(v) : LL.usd(v); }
  function count(v, x) { return v * E.out(x); }
  function pop(e, x, from) { var k = E.back(x); e.style.opacity = Math.min(1, x * 2.2).toFixed(3); e.style.transform = 'scale(' + ((from || .6) + (1 - (from || .6)) * k).toFixed(4) + ')'; }
  function rise(e, x, dy) { var k = E.out(x); e.style.opacity = k.toFixed(3); e.style.transform = 'translateY(' + ((1 - k) * (dy || 60)).toFixed(1) + 'px)'; }
  function card(css, html, parent) { return el('div', 'position:absolute;background:#171a21;border:2px solid rgba(255,255,255,.09);border-radius:34px;box-shadow:0 30px 80px rgba(0,0,0,.35);' + css, html, parent); }

  /* ---------- kinetic text: big words slam in one by one ---------- */
  LL.comp['kinetic-text'] = {
    mount: function (root, p) {
      var box = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px;bottom:' + (1920 - BOT) + 'px;display:flex;flex-direction:column;justify-content:center;gap:10px', null, root);
      var st = { words: [], icon: null, sub: null, kicker: null };
      if (p.kicker) st.kicker = el('div', 'font:700 34px Manrope,sans-serif;color:var(--a1);letter-spacing:.06em;text-transform:uppercase;margin-bottom:18px', esc(p.kicker), box);
      if (p.icon) st.icon = el('div', 'width:150px;height:150px;border-radius:40px;background:#171a21;border:2px solid rgba(255,255,255,.1);display:grid;place-items:center;margin-bottom:30px;color:var(--a1)', LL.icon(p.icon, 92, 'currentColor', 1.6), box);
      (p.lines || [p.text || '']).forEach(function (line, li) {
        var row = el('div', 'display:flex;flex-wrap:wrap;gap:0 26px;font:800 ' + (p.size || (line.length > 22 ? 104 : 132)) + 'px/1.02 Poppins,sans-serif;letter-spacing:-.025em', null, box);
        String(line).split(' ').forEach(function (w) {
          var hot = (p.hot || []).indexOf(w.replace(/[.,!?]$/, '')) >= 0 || /^[£$]|\d/.test(w);
          var s = el('span', 'display:inline-block;transform-origin:50% 80%;' + (hot ? 'color:var(--a1)' : ''), esc(w), row);
          st.words.push(s);
        });
      });
      if (p.sub) st.sub = el('div', 'font:600 44px/1.3 Manrope,sans-serif;color:#c9cad1;margin-top:34px;max-width:880px', esc(p.sub), box);
      return st;
    },
    update: function (st, t, d) {
      var n = st.words.length, span = Math.min(d * .55, n * .17);
      if (st.kicker) rise(st.kicker, P(t, 0, .35));
      if (st.icon) pop(st.icon, P(t, 0, .45), .3);
      st.words.forEach(function (w, i) {
        var a = .12 + i * span / Math.max(1, n), x = P(t, a, a + .32), k = E.back(x);
        w.style.opacity = Math.min(1, x * 3).toFixed(3);
        w.style.transform = 'translateY(' + ((1 - k) * 70).toFixed(1) + 'px) scale(' + (1.35 - .35 * k).toFixed(4) + ') rotate(' + ((1 - k) * (i % 2 ? 4 : -4)).toFixed(2) + 'deg)';
      });
      if (st.sub) rise(st.sub, P(t, .3 + span, .8 + span));
    }
  };

  /* ---------- price-tag battle: two swinging tags, numbers count up, the winner glows ---------- */
  function tag(parent, s, x) {
    var w = el('div', 'position:absolute;top:' + (TOP + 230) + 'px;left:' + x + 'px;width:440px;transform-origin:50% -60px', null, parent);
    el('div', 'position:absolute;left:50%;top:-80px;width:4px;height:84px;margin-left:-2px;background:rgba(255,255,255,.35)', null, w);
    var body = el('div', 'position:relative;background:' + (s.win ? 'var(--a1)' : '#f4f1ea') + ';color:#14161b;border-radius:30px 30px 34px 34px;padding:70px 34px 40px;text-align:center;clip-path:polygon(50% 0,100% 13%,100% 100%,0 100%,0 13%)', null, w);
    el('div', 'position:absolute;left:50%;top:26px;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:#0d0f13', null, body);
    el('div', 'display:grid;place-items:center;margin:0 auto 16px;color:#14161b', LL.icon(s.icon || 'price-tag', 96, '#14161b', 1.7), body);
    el('div', 'font:800 40px/1.15 Poppins,sans-serif;letter-spacing:-.01em', esc(s.label || ''), body);
    var num = el('div', 'font:800 88px/1.1 Poppins,sans-serif;letter-spacing:-.03em;margin-top:18px', '', body);
    var gbp = el('div', 'font:700 32px Manrope,sans-serif;opacity:.7', '', body);
    if (s.sub) el('div', 'font:600 28px/1.3 Manrope,sans-serif;margin-top:14px;opacity:.75', esc(s.sub), body);
    var cross = el('div', 'position:absolute;left:-20px;right:-20px;top:50%;height:14px;background:#ef5a4c;border-radius:8px;transform-origin:0 50%;transform:rotate(-14deg) scaleX(0)', null, w);
    return { w: w, num: num, gbp: gbp, cross: cross, s: s };
  }
  LL.comp['price-tag-battle'] = {
    mount: function (root, p) {
      var st = {};
      if (p.title) st.title = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px;font:800 58px/1.1 Poppins,sans-serif;letter-spacing:-.02em;text-align:center', esc(p.title), root);
      st.L = tag(root, p.left || {}, 70); st.R = tag(root, p.right || {}, 570);
      st.vs = el('div', 'position:absolute;left:490px;top:' + (TOP + 550) + 'px;width:100px;height:100px;border-radius:50%;background:#0d0f13;border:3px solid rgba(255,255,255,.2);display:grid;place-items:center;font:800 36px Poppins,sans-serif', 'VS', root);
      st.stamp = el('div', 'position:absolute;left:120px;right:120px;top:' + (TOP + 1010) + 'px;text-align:center;font:800 58px/1.15 Poppins,sans-serif;color:#0d0f13;background:var(--a1);border-radius:24px;padding:22px 30px;box-shadow:0 20px 60px rgba(0,0,0,.4)', esc(p.verdict || ''), root);
      if (!p.verdict) st.stamp.style.display = 'none';
      return st;
    },
    update: function (st, t, d) {
      if (st.title) rise(st.title, P(t, 0, .4));
      [st.L, st.R].forEach(function (g, i) {
        var a = .15 + i * .35, x = P(t, a, a + .5);
        var sw = Math.sin((t - a) * 5) * 9 * Math.exp(-Math.max(0, t - a) * 2.2);
        g.w.style.opacity = Math.min(1, x * 2).toFixed(3);
        g.w.style.transform = 'translateY(' + ((1 - E.out(x)) * -500).toFixed(1) + 'px) rotate(' + (x < 1 ? sw : sw).toFixed(2) + 'deg)';
        var c = P(t, a + .3, a + 1.3), v = count(+g.s.usd || 0, c);
        g.num.textContent = g.s.text || (g.s.gbpOnly ? LL.gbp(v) : LL.usd(v));
        g.gbp.textContent = g.s.text || g.s.gbpOnly ? (g.s.note || '') : 'about ' + LL.gbp(v);
        var lose = !g.s.win && st.L.s.win !== st.R.s.win;
        g.cross.style.transform = 'rotate(-14deg) scaleX(' + (lose ? E.out(P(t, d * .55, d * .55 + .35)) : 0).toFixed(4) + ')';
        if (g.s.win) { var gl = P(t, d * .55, d * .55 + .4); g.w.style.filter = 'drop-shadow(0 0 ' + (gl * 50).toFixed(0) + 'px var(--a1))'; }
        else g.w.style.filter = lose ? 'saturate(' + (1 - .7 * P(t, d * .55, d * .55 + .4)).toFixed(3) + ')' : '';
      });
      pop(st.vs, P(t, .7, 1.1), .2);
      pop(st.stamp, P(t, d * .6, d * .6 + .4), .5);
      st.stamp.style.transform += ' rotate(' + (-2 * E.out(P(t, d * .6, d * .6 + .4))).toFixed(2) + 'deg)';
    }
  };

  /* ---------- price-bar race: bars grow, cheapest highlighted ---------- */
  LL.comp['price-bar'] = {
    mount: function (root, p) {
      var st = { rows: [] };
      st.title = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px;font:800 62px/1.1 Poppins,sans-serif;letter-spacing:-.02em', esc(p.title || ''), root);
      if (p.unit) el('div', 'font:600 32px Manrope,sans-serif;color:#a6a8b0;margin-top:14px', esc(p.unit), st.title);
      var max = 0; (p.bars || []).forEach(function (b) { max = Math.max(max, +b.usd || 0); });
      st.max = max || 1;
      var list = el('div', 'position:absolute;left:80px;right:80px;top:' + (TOP + 230) + 'px;display:flex;flex-direction:column;gap:40px', null, root);
      (p.bars || []).forEach(function (b) {
        var row = el('div', '', null, list);
        el('div', 'display:flex;justify-content:space-between;align-items:baseline;font:700 40px Manrope,sans-serif;margin-bottom:14px', '<span>' + esc(b.label) + '</span>' + (b.note ? '<span style="font:600 28px Manrope,sans-serif;color:#a6a8b0">' + esc(b.note) + '</span>' : ''), row);
        var track = el('div', 'height:92px;border-radius:22px;background:rgba(255,255,255,.06);position:relative;overflow:hidden', null, row);
        var fill = el('div', 'position:absolute;left:0;top:0;bottom:0;border-radius:22px;background:' + (b.win ? 'linear-gradient(90deg,var(--a2),var(--a1))' : 'rgba(255,255,255,.22)') + ';width:0', null, track);
        var val = el('div', 'position:absolute;right:24px;top:0;bottom:0;display:flex;align-items:center;font:800 46px Poppins,sans-serif;' + (b.win ? 'color:var(--a1)' : ''), '', track);
        st.rows.push({ row: row, fill: fill, val: val, b: b });
      });
      return st;
    },
    update: function (st, t, d) {
      rise(st.title, P(t, 0, .4));
      st.rows.forEach(function (r, i) {
        var a = .3 + i * .25; rise(r.row, P(t, a, a + .35), 40);
        var x = E.out(P(t, a + .2, a + 1.6)), v = (+r.b.usd || 0) * x;
        r.fill.style.width = Math.max(4, (v / st.max) * 100).toFixed(2) + '%';
        r.val.textContent = r.b.text || (LL.usd(v) + (r.b.per ? ' ' + r.b.per : ''));
        if (r.b.win) r.fill.style.boxShadow = '0 0 ' + (40 * P(t, d * .6, d * .6 + .4)).toFixed(0) + 'px var(--a1)';
      });
    }
  };

  /* ---------- Luton takeaway story / corner shop vs warehouse metaphor scene ---------- */
  LL.comp['takeaway-story'] = {
    mount: function (root, p, ctx) {
      var st = {};
      el('div', 'position:absolute;left:0;right:0;top:' + (TOP + 945) + 'px;height:6px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.35) 0 40px,transparent 40px 80px)', null, root);
      st.bg = el('div', 'position:absolute;inset:0;background:url(' + ctx.base + 'assets/bg/luton-street.svg) center/cover', null, root);
      LL.used['bg/luton-street'] = 1;
      st.shade = el('div', 'position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,15,19,.75) 0%,rgba(13,15,19,.2) 40%,rgba(13,15,19,.85) 100%)', null, root);
      st.title = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px;font:800 62px/1.1 Poppins,sans-serif;letter-spacing:-.02em', esc(p.title || ''), root);
      function shop(s, x) {
        var w = el('div', 'position:absolute;left:' + x + 'px;top:' + (TOP + 300) + 'px;width:420px;text-align:center', null, root);
        var front = el('div', 'height:420px;border-radius:30px 30px 10px 10px;background:' + (s.win ? '#1d2a22' : '#2a1d22') + ';border:3px solid rgba(255,255,255,.12);position:relative;overflow:hidden', null, w);
        el('div', 'position:absolute;left:0;right:0;top:0;height:84px;background:repeating-linear-gradient(90deg,' + (s.win ? 'var(--a1)' : '#ef5a4c') + ' 0 42px,#f4f1ea 42px 84px)', null, front);
        el('div', 'position:absolute;left:0;right:0;top:110px;display:grid;place-items:center;color:#f4f1ea', LL.icon(s.icon || 'corner-shop', 150, '#f4f1ea', 1.4), front);
        el('div', 'position:absolute;left:0;right:0;bottom:62px;font:800 36px Poppins,sans-serif', esc(s.label || ''), front);
        var price = el('div', 'margin:-40px auto 0;position:relative;display:inline-block;background:' + (s.win ? 'var(--a1)' : '#f4f1ea') + ';color:#14161b;font:800 72px Poppins,sans-serif;border-radius:22px;padding:10px 34px;box-shadow:0 18px 40px rgba(0,0,0,.45)', esc(s.price || ''), w);
        var note = el('div', 'font:600 30px/1.3 Manrope,sans-serif;color:#d9dae0;margin-top:22px', esc(s.note || ''), w);
        return { w: w, price: price, note: note, s: s };
      }
      st.L = shop(p.left || {}, 80); st.R = shop(p.right || {}, 580);
      st.walker = el('div', 'position:absolute;top:' + (TOP + 900) + 'px;left:0;width:90px;height:90px;border-radius:50%;background:#f4f1ea;color:#14161b;display:grid;place-items:center', LL.icon('car', 56, '#14161b', 1.8), root);
      st.moral = el('div', 'position:absolute;left:90px;right:90px;top:' + (TOP + 1010) + 'px;text-align:center;font:700 46px/1.25 Manrope,sans-serif', esc(p.moral || ''), root);
      return st;
    },
    update: function (st, t, d) {
      st.bg.style.transform = 'scale(' + (1.08 - .08 * E.out(P(t, 0, d))).toFixed(4) + ')';
      rise(st.title, P(t, 0, .4));
      [st.L, st.R].forEach(function (s, i) {
        var a = .25 + i * .3; rise(s.w, P(t, a, a + .5), 120);
        pop(s.price, P(t, a + .4, a + .8), .4);
        rise(s.note, P(t, a + .6, a + 1));
      });
      var wx = E.inOut(P(t, 1.2, Math.max(2.4, d * .6)));
      st.walker.style.left = (250 + wx * 500).toFixed(1) + 'px';
      st.walker.style.opacity = Math.min(1, P(t, 1, 1.3)).toFixed(3);
      if (st.R.s.win) st.R.w.style.filter = 'drop-shadow(0 0 ' + (36 * P(t, d * .6, d * .6 + .5)).toFixed(0) + 'px var(--a1))';
      rise(st.moral, P(t, d * .62, d * .62 + .5));
    }
  };

  /* ---------- before / after split ---------- */
  LL.comp['before-after'] = {
    mount: function (root, p) {
      var st = {};
      st.title = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px;font:800 62px/1.1 Poppins,sans-serif;letter-spacing:-.02em;text-align:center', esc(p.title || ''), root);
      function side(s, x, good) {
        var c = card('left:' + x + 'px;top:' + (TOP + 200) + 'px;width:440px;height:700px;padding:44px 36px;' + (good ? 'border-color:var(--a1)' : ''), null, root);
        el('div', 'font:800 30px Manrope,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:' + (good ? 'var(--a1)' : '#ef5a4c'), esc(s.label || (good ? 'After' : 'Before')), c);
        el('div', 'margin:30px 0;color:' + (good ? 'var(--a1)' : '#a6a8b0'), LL.icon(s.icon || (good ? 'check' : 'cross'), 110, 'currentColor', 1.6), c);
        var big = el('div', 'font:800 78px/1.05 Poppins,sans-serif;letter-spacing:-.03em', esc(s.big || ''), c);
        var lines = el('div', 'margin-top:26px;font:600 34px/1.35 Manrope,sans-serif;color:#d9dae0', (s.lines || []).map(function (l) { return '<div style="margin-bottom:14px">' + esc(l) + '</div>'; }).join(''), c);
        return { c: c, big: big, lines: lines };
      }
      st.A = side(p.before || {}, 70, false); st.B = side(p.after || {}, 570, true);
      st.div = el('div', 'position:absolute;left:538px;top:' + (TOP + 180) + 'px;width:4px;height:740px;background:var(--a1);border-radius:3px;box-shadow:0 0 30px var(--a1)', null, root);
      return st;
    },
    update: function (st, t, d) {
      rise(st.title, P(t, 0, .4));
      rise(st.A.c, P(t, .2, .7), 80);
      var x = E.inOut(P(t, .9, 1.6));
      st.B.c.style.clipPath = 'inset(0 0 0 ' + ((1 - x) * 100).toFixed(2) + '%)';
      st.B.c.style.opacity = x > 0 ? 1 : 0;
      st.div.style.transform = 'translateX(' + ((1 - x) * 460).toFixed(1) + 'px)';
      st.div.style.opacity = (x > 0 && x < 1 ? 1 : .5 * x).toFixed(3);
      st.A.c.style.filter = 'saturate(' + (1 - .6 * x).toFixed(3) + ')';
      pop(st.B.big, P(t, 1.5, 1.9), .7);
    }
  };

  /* ---------- breaking-news desk ---------- */
  LL.comp['news-desk'] = {
    mount: function (root, p, ctx) {
      var st = {};
      el('div', 'position:absolute;inset:0;background:url(' + ctx.base + 'assets/bg/news-desk.svg) center/cover', null, root);
      LL.used['bg/news-desk'] = 1;
      st.flag = el('div', 'position:absolute;left:70px;top:' + (TOP + 40) + 'px;background:#ef5a4c;color:#fff;font:800 44px Poppins,sans-serif;letter-spacing:.08em;padding:14px 30px;border-radius:12px', esc(p.flag || 'BREAKING'), root);
      st.icon = el('div', 'position:absolute;left:50%;top:' + (TOP + 230) + 'px;width:420px;height:420px;margin-left:-210px;border-radius:50%;background:radial-gradient(circle,var(--a2) 0%,transparent 70%);display:grid;place-items:center;color:#fff', LL.icon(p.icon || 'chip', 220, '#fff', 1.2), root);
      st.lower = el('div', 'position:absolute;left:50px;right:50px;top:' + (TOP + 760) + 'px;background:#f4f1ea;color:#14161b;border-radius:22px;padding:30px 36px;box-shadow:0 30px 70px rgba(0,0,0,.5)', '<div style="font:800 62px/1.08 Poppins,sans-serif;letter-spacing:-.02em">' + esc(p.headline || '') + '</div>' + (p.strap ? '<div style="font:600 34px/1.3 Manrope,sans-serif;margin-top:14px;color:#3b3d45">' + esc(p.strap) + '</div>' : ''), root);
      var tk = el('div', 'position:absolute;left:0;right:0;top:' + (TOP + 1080) + 'px;height:74px;background:#ef5a4c;overflow:hidden;white-space:nowrap', null, root);
      st.tick = el('div', 'position:absolute;left:0;top:0;line-height:74px;font:700 34px Manrope,sans-serif;color:#fff', esc(((p.ticker || []).join('   ·   ') + '   ·   ').repeat(4)), tk);
      st.tk = tk;
      return st;
    },
    update: function (st, t) {
      var x = P(t, 0, .3); st.flag.style.opacity = x; st.flag.style.transform = 'translateX(' + ((1 - E.out(x)) * -300).toFixed(1) + 'px)';
      st.flag.style.background = Math.floor(t * 2.5) % 2 && t < 2 ? '#c8382c' : '#ef5a4c';
      pop(st.icon, P(t, .2, .7), .5);
      st.icon.style.transform += ' rotate(' + (Math.sin(t * 1.2) * 3).toFixed(2) + 'deg)';
      var y = E.out(P(t, .5, 1)); st.lower.style.opacity = y; st.lower.style.transform = 'translateY(' + ((1 - y) * 120).toFixed(1) + 'px)';
      st.tk.style.opacity = P(t, .8, 1.1);
      st.tick.style.transform = 'translateX(' + (-(t * 160) % 4000).toFixed(1) + 'px)';
    }
  };

  /* ---------- whiteboard doodle: handwriting reveals, arrows draw themselves ---------- */
  LL.comp['whiteboard'] = {
    mount: function (root, p, ctx) {
      var st = { items: [] };
      el('div', 'position:absolute;inset:0;background:url(' + ctx.base + 'assets/bg/paper.svg) center/cover', null, root);
      LL.used['bg/paper'] = 1;
      st.title = el('div', 'position:absolute;left:90px;right:90px;top:' + (TOP + 20) + 'px;font:700 96px/1.05 Caveat,cursive;color:#14161b', esc(p.title || ''), root);
      var y = TOP + 200;
      (p.steps || []).forEach(function (s, i) {
        var row = el('div', 'position:absolute;left:90px;right:90px;top:' + y + 'px;display:flex;align-items:center;gap:30px;color:#14161b', null, root);
        var ic = el('div', 'flex:0 0 140px;height:140px;border:5px solid #14161b;border-radius:' + (i % 2 ? '50%' : '30px') + ';display:grid;place-items:center', LL.icon(s.icon || 'bulb', 84, '#14161b', 1.7), row);
        var tx = el('div', 'font:700 66px/1.08 Caveat,cursive', esc(s.text || ''), row);
        st.items.push({ row: row, ic: ic, tx: tx });
        if (i < (p.steps.length - 1)) {
          var ar = el('div', 'position:absolute;left:150px;top:' + (y + 150) + 'px', '<svg width="60" height="90" viewBox="0 0 60 90" fill="none" stroke="#14161b" stroke-width="6" stroke-linecap="round"><path d="M30 4 C 18 30, 42 50, 30 84 M14 66 L30 86 L46 66" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>', root);
          st.items[i].ar = ar.querySelector('path');
        }
        y += 250;
      });
      st.hand = el('div', 'position:absolute;width:120px;height:120px;color:#14161b', LL.icon('hand', 120, '#14161b', 1.6), root);
      return st;
    },
    update: function (st, t, d) {
      var w = P(t, 0, .6); st.title.style.clipPath = 'inset(0 ' + ((1 - w) * 100).toFixed(2) + '% 0 0)';
      var n = st.items.length, seg = (d * .8 - .6) / Math.max(1, n), hx = 860, hy = 330 + 200 + n * 250 - 60;
      st.items.forEach(function (it, i) {
        var a = .6 + i * seg;
        pop(it.ic, P(t, a, a + .3), .4);
        var x = P(t, a + .2, a + seg * .7); it.tx.style.clipPath = 'inset(-10px ' + ((1 - x) * 100).toFixed(2) + '% -10px 0)';
        if (x > 0 && x < 1) { hx = 260 + x * 640; hy = 330 + 200 + i * 250 + 40; }
        if (it.ar) it.ar.setAttribute('stroke-dashoffset', (1 - E.out(P(t, a + seg * .7, a + seg))).toFixed(3));
      });
      st.hand.style.transform = 'translate(' + hx.toFixed(0) + 'px,' + (hy + Math.sin(t * 14) * 6).toFixed(0) + 'px) rotate(-18deg)';
      st.hand.style.opacity = t < d * .85 ? 1 : Math.max(0, 1 - (t - d * .85) * 4);
    }
  };

  /* ---------- comic strip: three panels with speech bubbles ---------- */
  LL.comp['comic-panel'] = {
    mount: function (root, p, ctx) {
      var st = { panels: [] };
      el('div', 'position:absolute;inset:0;background:url(' + ctx.base + 'assets/bg/paper.svg) center/cover', null, root);
      LL.used['bg/paper'] = 1;
      var y = TOP;
      (p.panels || []).slice(0, 3).forEach(function (pn, i) {
        var h = 360;
        var c = el('div', 'position:absolute;left:70px;right:70px;top:' + y + 'px;height:' + h + 'px;background:' + (['#ffe9a8', '#cfe6ff', '#d9f5c8'][i % 3]) + ';border:6px solid #14161b;border-radius:10px;overflow:hidden;color:#14161b', null, root);
        el('div', 'position:absolute;left:30px;bottom:24px;width:200px;height:200px;display:grid;place-items:center', LL.icon(pn.icon || 'takeaway', 170, '#14161b', 1.5), c);
        var bub = el('div', 'position:absolute;left:260px;right:30px;top:36px;background:#fff;border:5px solid #14161b;border-radius:40px;padding:22px 30px;font:700 46px/1.15 Caveat,cursive', esc(pn.say || ''), c);
        el('div', 'position:absolute;left:-28px;top:60%;width:40px;height:40px;background:#fff;border-left:5px solid #14161b;border-bottom:5px solid #14161b;transform:rotate(45deg)', null, bub);
        if (pn.cap) el('div', 'position:absolute;left:0;top:0;background:#14161b;color:#ffe9a8;font:800 26px Manrope,sans-serif;letter-spacing:.06em;padding:8px 18px;text-transform:uppercase', esc(pn.cap), c);
        st.panels.push({ c: c, bub: bub });
        y += h + 30;
      });
      return st;
    },
    update: function (st, t, d) {
      var n = st.panels.length, seg = (d * .85) / Math.max(1, n);
      st.panels.forEach(function (pn, i) {
        var a = i * seg; var x = P(t, a, a + .35);
        pn.c.style.opacity = x > 0 ? 1 : 0; pn.c.style.transform = 'rotate(' + ((1 - E.back(x)) * (i % 2 ? 6 : -6)).toFixed(2) + 'deg) scale(' + (.8 + .2 * E.back(x)).toFixed(4) + ')';
        pop(pn.bub, P(t, a + .3, a + .6), .3);
      });
    }
  };

  /* ---------- phone-screen demo: a phone with steps typing in ---------- */
  LL.comp['phone-frame'] = {
    mount: function (root, p) {
      var st = { rows: [] };
      st.title = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px;font:800 58px/1.1 Poppins,sans-serif;letter-spacing:-.02em;text-align:center', esc(p.title || ''), root);
      var ph = el('div', 'position:absolute;left:250px;top:' + (TOP + 160) + 'px;width:580px;height:1000px;border-radius:80px;background:#0b0c10;border:14px solid #2a2d36;box-shadow:0 40px 100px rgba(0,0,0,.6);overflow:hidden', null, root);
      st.ph = ph;
      el('div', 'position:absolute;left:50%;top:18px;width:150px;height:38px;margin-left:-75px;border-radius:20px;background:#000', null, ph);
      el('div', 'position:absolute;left:34px;right:34px;top:84px;font:700 30px Manrope,sans-serif;color:#a6a8b0', esc(p.app || 'Playground'), ph);
      var y = 150;
      (p.steps || []).forEach(function (s) {
        var r = el('div', 'position:absolute;left:30px;right:30px;top:' + y + 'px;background:' + (s.me ? 'var(--a1)' : '#1c1f27') + ';color:' + (s.me ? '#14161b' : '#f6f4ef') + ';border-radius:26px;padding:20px 24px;font:600 30px/1.3 Manrope,sans-serif', '', ph);
        st.rows.push({ r: r, s: s }); y += s.h || 160;
      });
      st.tap = el('div', 'position:absolute;width:70px;height:70px;border-radius:50%;border:5px solid #fff;opacity:0', null, ph);
      return st;
    },
    update: function (st, t, d) {
      rise(st.title, P(t, 0, .4));
      rise(st.ph, P(t, .1, .6), 160);
      var n = st.rows.length, seg = (d * .8 - .6) / Math.max(1, n);
      st.rows.forEach(function (r, i) {
        var a = .6 + i * seg; rise(r.r, P(t, a, a + .25), 30);
        var txt = r.s.text || '', k = Math.round(txt.length * P(t, a + .1, a + seg * .7));
        r.r.innerHTML = esc(txt.slice(0, k)) + (k < txt.length && k > 0 ? '<span style="opacity:' + (Math.floor(t * 4) % 2) + '">|</span>' : '');
        if (r.s.tap && P(t, a + seg * .7, a + seg) > 0 && P(t, a + seg * .7, a + seg) < 1) {
          var q = P(t, a + seg * .7, a + seg); st.tap.style.opacity = (1 - q).toFixed(3); st.tap.style.transform = 'scale(' + (.6 + q).toFixed(3) + ')';
          st.tap.style.left = '420px'; st.tap.style.top = (parseFloat(r.r.style.top) + 20) + 'px';
        }
      });
    }
  };

  /* ---------- end card: What this means for SMR + one thing to try ---------- */
  LL.comp['end-card'] = {
    mount: function (root, p) {
      var st = {};
      st.k = el('div', 'position:absolute;left:80px;right:80px;top:' + (TOP + 20) + 'px;font:800 34px Manrope,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--a1)', 'What this means for SMR', root);
      st.h = el('div', 'position:absolute;left:80px;right:80px;top:' + (TOP + 90) + 'px;font:800 76px/1.05 Poppins,sans-serif;letter-spacing:-.025em', esc(p.sowhat || ''), root);
      st.try = card('left:70px;right:70px;top:' + (TOP + 560) + 'px;padding:40px 44px;border-color:var(--a1)',
        '<div style="display:flex;align-items:center;gap:18px;font:800 32px Manrope,sans-serif;color:var(--a1);letter-spacing:.06em;text-transform:uppercase">' + LL.icon('bulb', 44, 'currentColor', 2) + 'Try this</div>' +
        '<div style="font:700 48px/1.22 Manrope,sans-serif;margin-top:18px">' + esc(p.tryThis || '') + '</div>', root);
      st.biz = el('div', 'position:absolute;left:80px;right:80px;top:' + (TOP + 960) + 'px;display:flex;flex-wrap:wrap;gap:14px', (p.biz || []).map(function (b) { return '<span style="font:700 30px Manrope,sans-serif;background:#171a21;border:2px solid rgba(255,255,255,.12);border-radius:999px;padding:12px 24px">' + esc(b) + '</span>'; }).join(''), root);
      st.src = el('div', 'position:absolute;left:80px;right:80px;top:' + (TOP + 1110) + 'px;font:600 28px/1.35 Manrope,sans-serif;color:#a6a8b0', esc(p.source || ''), root);
      return st;
    },
    update: function (st, t) {
      rise(st.k, P(t, 0, .35)); rise(st.h, P(t, .15, .6), 80);
      pop(st.try, P(t, .7, 1.1), .85); rise(st.biz, P(t, 1.1, 1.5)); rise(st.src, P(t, 1.3, 1.7));
    }
  };
  /* ---------- compare: "Then vs now" / "This vs that" / "Old vs new" / "Yours vs new" ----------
     One reusable comparison scene with four views (props.view):
       bars  side-by-side bars of one measure   {rows:[{label,value,fmt:'usd'|'min'|'sec'|'num',note,win,when}]}
       tag   before/after price tag (then → now) {then:{label,usd,when,src}, now:{label,usd,when,src}}
       race  time race, lanes finish in proportion to their time {lanes:[{label,secs,icon,win}]}
       table this vs that on several measures   {cols:[name…], rows:[{k:'Price',v:[…],win:i}]}
     Every figure must be a checked, dated fact (historical prices come from learn_prices). props.source shows under it. */
  var CMP_KICK = { 'then-now': 'Then vs now', 'this-that': 'This vs that', 'old-new': 'Old version vs new', 'yours-new': 'What you use vs the new option' };
  function cfmt(v, f) {
    v = +v;
    if (f === 'min') return (v < 1 ? Math.round(v * 60) + ' s' : (v % 1 ? v.toFixed(1) : v) + ' min');
    if (f === 'sec') return (v >= 60 ? (v / 60).toFixed(1).replace(/\.0$/, '') + ' min' : Math.round(v) + ' s');
    if (f === 'num') return String(Math.round(v * 100) / 100);
    return LL.usd(v);
  }
  LL.comp['compare'] = {
    mount: function (root, p) {
      var st = { p: p, view: p.view || (p.then ? 'tag' : p.lanes ? 'race' : p.cols ? 'table' : 'bars') };
      st.head = el('div', 'position:absolute;left:80px;right:80px;top:' + TOP + 'px', null, root);
      el('div', 'display:inline-block;font:800 30px Manrope,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#0d0f13;background:var(--a1);border-radius:999px;padding:10px 26px;margin-bottom:22px', esc(p.kicker || CMP_KICK[p.kind] || 'This vs that'), st.head);
      el('div', 'font:800 60px/1.1 Poppins,sans-serif;letter-spacing:-.02em', esc(p.title || ''), st.head);
      var body = el('div', 'position:absolute;left:80px;right:80px;top:' + (TOP + (p.title && p.title.length > 26 ? 330 : 270)) + 'px', null, root);
      if (st.view === 'tag') {
        var mk = function (s, x, now) {
          var w = card('top:0;left:' + x + 'px;width:400px;padding:50px 28px 44px;text-align:center;' + (now ? 'background:var(--a1);color:#0d0f13;border-color:transparent' : ''), '', body);
          el('div', 'font:700 30px Manrope,sans-serif;opacity:.75;text-transform:uppercase;letter-spacing:.05em', esc(s.when || (now ? 'Now' : 'Then')), w);
          el('div', 'font:800 40px/1.15 Poppins,sans-serif;margin-top:14px', esc(s.label || ''), w);
          var nb = el('div', 'position:relative;display:inline-block;margin-top:26px', null, w);
          var num = el('div', 'font:800 96px/1.1 Poppins,sans-serif;letter-spacing:-.03em', '', nb);
          var gbp = el('div', 'font:700 32px Manrope,sans-serif;opacity:.7;margin-top:6px', '', w);
          var cross = now ? null : el('div', 'position:absolute;left:-14px;right:-14px;top:48%;height:12px;background:#ef5a4c;border-radius:8px;transform-origin:0 50%;transform:rotate(-10deg) scaleX(0)', null, nb);
          return { w: w, num: num, gbp: gbp, cross: cross, s: s };
        };
        st.a = mk(p.then || {}, 0, false); st.b = mk(p.now || {}, 520, true);
        st.arrow = el('div', 'position:absolute;left:418px;top:190px;width:84px;height:84px;display:grid;place-items:center;color:var(--a1)', LL.icon('arrow-right', 76, 'currentColor', 2.4), body);
        var a = +((p.then || {}).usd) || 0, b = +((p.now || {}).usd) || 0;
        var pct = a > 0 ? Math.round((b - a) / a * 100) : 0;
        st.chg = el('div', 'margin-top:600px;text-align:center;font:800 76px Poppins,sans-serif;color:var(--a1)', esc(p.change || (pct === 0 ? 'Same price' : (pct < 0 ? pct + '%' : '+' + pct + '%'))), body);
      } else if (st.view === 'race') {
        st.lanes = []; var mx = 0; (p.lanes || []).forEach(function (l) { mx = Math.max(mx, +l.secs || 0); }); st.mx = mx || 1;
        (p.lanes || []).forEach(function (l, i) {
          var row = el('div', 'margin-bottom:46px', null, body);
          var hd = el('div', 'display:flex;justify-content:space-between;align-items:baseline;font:700 44px Manrope,sans-serif;margin-bottom:16px', '<span>' + esc(l.label) + '</span>', row);
          var track = el('div', 'height:96px;border-radius:24px;background:rgba(255,255,255,.06);position:relative;border-right:6px dashed rgba(255,255,255,.25)', null, row);
          var run = el('div', 'position:absolute;top:8px;left:0;width:80px;height:80px;border-radius:22px;display:grid;place-items:center;background:' + (l.win ? 'var(--a1)' : '#f4f1ea') + ';color:#0d0f13', LL.icon(l.icon || 'clock', 52, '#0d0f13', 2), track);
          var t = el('span', 'font:800 54px Poppins,sans-serif;opacity:0;' + (l.win ? 'color:var(--a1)' : ''), esc(cfmt(l.secs, 'sec')), hd);
          st.lanes.push({ row: row, run: run, t: t, l: l });
        });
      } else if (st.view === 'table') {
        var cols = p.cols || [];
        var grid = card('left:0;right:0;top:0;padding:16px 0', '', body);
        var hr = el('div', 'display:grid;grid-template-columns:260px repeat(' + cols.length + ',1fr);padding:26px 30px;font:800 42px Poppins,sans-serif', '<span></span>' + cols.map(function (c) { return '<span style="text-align:center">' + esc(c) + '</span>'; }).join(''), grid);
        st.rows = [hr];
        (p.rows || []).forEach(function (r) {
          st.rows.push(el('div', 'display:grid;grid-template-columns:260px repeat(' + cols.length + ',1fr);padding:34px 30px;border-top:2px solid rgba(255,255,255,.07);font:700 42px/1.25 Manrope,sans-serif;align-items:center',
            '<span style="color:#a6a8b0;font-weight:600">' + esc(r.k) + '</span>' + (r.v || []).map(function (v, i) { return '<span style="text-align:center;' + (r.win === i ? 'color:var(--a1);font-weight:800' : '') + '">' + esc(v) + '</span>'; }).join(''), grid));
        });
      } else {
        st.bars = []; var m = 0; (p.rows || []).forEach(function (r) { m = Math.max(m, +r.value || 0); }); st.m = m || 1;
        (p.rows || []).forEach(function (r) {
          var row = el('div', 'margin-bottom:60px', null, body);
          el('div', 'display:flex;justify-content:space-between;align-items:baseline;font:700 44px Manrope,sans-serif;margin-bottom:16px', '<span>' + esc(r.label) + '</span><span style="font:600 28px Manrope,sans-serif;color:#a6a8b0">' + esc(r.when || r.note || '') + '</span>', row);
          var track = el('div', 'height:112px;border-radius:26px;background:rgba(255,255,255,.06);position:relative;overflow:hidden', null, row);
          var fill = el('div', 'position:absolute;left:0;top:0;bottom:0;border-radius:26px;width:0;background:' + (r.win ? 'linear-gradient(90deg,var(--a2),var(--a1))' : 'rgba(255,255,255,.22)'), null, track);
          var val = el('div', 'position:absolute;right:28px;top:0;bottom:0;display:flex;align-items:center;font:800 54px Poppins,sans-serif;' + (r.win ? 'color:var(--a1)' : ''), '', track);
          st.bars.push({ row: row, fill: fill, val: val, r: r });
        });
      }
      if (p.source) st.src = el('div', 'position:absolute;left:80px;right:80px;top:1400px;font:600 26px Manrope,sans-serif;color:#8d8f98;text-align:center', esc(p.source), root);
      return st;
    },
    update: function (st, t, d) {
      rise(st.head, P(t, 0, .4));
      if (st.src) rise(st.src, P(t, 1, 1.4), 20);
      if (st.view === 'tag') {
        var a = st.a, b = st.b;
        pop(a.w, P(t, .25, .7), .7); a.num.textContent = LL.usd(count(+a.s.usd || 0, P(t, .3, 1.2))); a.gbp.textContent = 'about ' + LL.gbp(+a.s.usd || 0);
        rise(st.arrow, P(t, 1.1, 1.4), 0);
        pop(b.w, P(t, 1.3, 1.8), .7); b.num.textContent = LL.usd(count(+b.s.usd || 0, P(t, 1.4, 2.3))); b.gbp.textContent = 'about ' + LL.gbp(+b.s.usd || 0);
        if (a.cross) a.cross.style.transform = 'rotate(-12deg) scaleX(' + E.out(P(t, 2.3, 2.6)).toFixed(4) + ')';
        pop(st.chg, P(t, 2.6, 3.1), .5);
      } else if (st.view === 'race') {
        var race = Math.min(4, d * .6);   // the slowest lane takes this long; others finish in proportion
        st.lanes.forEach(function (L, i) {
          rise(L.row, P(t, .2 + i * .15, .5 + i * .15), 30);
          var len = race * (+L.l.secs || 0) / st.mx, x = E.inOut(P(t, .7, .7 + len));
          L.run.style.left = 'calc(' + (x * 100).toFixed(2) + '% - ' + (x * 86).toFixed(1) + 'px)';
          L.t.style.opacity = P(t, .7 + len, 1 + len).toFixed(3);
          if (L.l.win) L.run.style.boxShadow = '0 0 ' + (36 * P(t, .7 + len, 1.1 + len)).toFixed(0) + 'px var(--a1)';
        });
      } else if (st.view === 'table') {
        st.rows.forEach(function (r, i) { rise(r, P(t, .3 + i * .3, .7 + i * .3), 30); });
      } else {
        st.bars.forEach(function (B, i) {
          var a0 = .3 + i * .3; rise(B.row, P(t, a0, a0 + .35), 40);
          var x = E.out(P(t, a0 + .2, a0 + 1.5)), v = (+B.r.value || 0) * x;
          B.fill.style.width = Math.max(4, v / st.m * 100).toFixed(2) + '%';
          B.val.textContent = B.r.text || cfmt(v, B.r.fmt || 'usd');
        });
      }
    }
  };
  LL.comp.metaphor = LL.comp['takeaway-story'];
})();

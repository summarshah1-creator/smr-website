/* SMR AI Edge: Learning Lab · explainer scene engine.
   One explainer = a script (JSON) of beats. Each beat names a reusable component from the asset
   library (learn/assets/manifest.json, ids "comp/<name>") plus its props and the narration line.
   The same engine plays live in the app (requestAnimationFrame) and is filmed frame by frame by
   .github/tools/learn/render.py (window.LLP.seek(t) on a virtual clock), so preview = final video.
   Everything is a pure function of time t: no CSS transitions, no timers. */
(function () {
  'use strict';
  var W = 1080, H = 1920;
  var LL = window.LL = window.LL || {};
  LL.comp = LL.comp || {};
  LL.rate = 0.79;   // US$ to £, shown as "about"; Settings can change it (script.rate)

  /* ---------- helpers every component uses ---------- */
  LL.clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  LL.prog = function (t, a, b) { return LL.clamp((t - a) / (b - a), 0, 1); };
  LL.ease = {
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    inOut: function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    back: function (x) { var c = 1.70158, d = c + 1; return 1 + d * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
    elastic: function (x) { return x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * (2 * Math.PI / 3)) + 1; }
  };
  LL.lerp = function (a, b, x) { return a + (b - a) * x; };
  LL.el = function (tag, css, html, parent) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  LL.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* icon from the library by id ("pound" or "icon/pound"); colour = currentColor */
  LL.used = {};
  LL.icon = function (id, size, color, sw) {
    id = String(id || '').replace(/^icon\//, '');
    LL.used['icon/' + id] = 1;
    var body = (window.LL_ICONS || {})[id] || (window.LL_ICONS || {}).chip || '';
    return '<svg viewBox="0 0 24 24" width="' + (size || 48) + '" height="' + (size || 48) + '" fill="none" stroke="' + (color || 'currentColor') +
      '" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  };
  /* money in $ and £ ("$0.034 · about 2.7p") */
  LL.usd = function (v) {
    v = +v;
    if (v >= 1000) return '$' + Math.round(v).toLocaleString('en-GB');
    var s = v.toFixed(v < 1 ? 3 : 2);
    if (v < 1) s = s.replace(/0$/, '');            // $0.034, $0.05, $0.113 (never cut a real third decimal)
    return '$' + s.replace(/\.00$/, '');
  };
  LL.gbp = function (v) {
    var p = +v * LL.rate;
    if (p < 1) { var pence = p * 100; return (pence < 10 ? pence.toFixed(1) : Math.round(pence)) + 'p'; }
    return '£' + (p >= 100 ? Math.round(p).toLocaleString('en-GB') : p.toFixed(2));
  };
  LL.both = function (v) { return LL.usd(v) + ' · about ' + LL.gbp(v); };
  LL.pal = function (tag) {
    var P = { model: ['#8fb8ff', '#3f6fd6'], price: ['#c9f25a', '#43b36b'], capability: ['#b9a2ff', '#7a55e0'], method: ['#ffd166', '#f08c2e'], money: ['#5ee0a0', '#15905a'], opportunity: ['#7fe3d4', '#1f9e8c'], warning: ['#ff8a6b', '#d9432a'] };
    return P[tag] || P.price;
  };
  LL.conf = { official: ['#3ccf7d', 'Official source'], leaderboard: ['#f2b233', 'Leaderboard'], rumour: ['#ef5a4c', 'Rumour: not confirmed'] };

  /* words of a narration line → caption chunks of at most ~7 words (two lines) */
  function chunks(say) {
    var w = String(say || '').split(/\s+/).filter(Boolean), out = [], cur = [];
    w.forEach(function (x) { cur.push(x); if (cur.length >= 7 || /[.!?]$/.test(x) && cur.length >= 3) { out.push(cur.join(' ')); cur = []; } });
    if (cur.length) out.push(cur.join(' '));
    return out.length ? out : [''];
  }
  /* narration speed: about 165 words a minute (ElevenLabs/Gemini voices), plus a breath */
  LL.beatDur = function (b) {
    if (b.dur) return +b.dur;
    var n = String(b.say || '').split(/\s+/).filter(Boolean).length;
    return Math.max(2.8, n * 0.37 + 0.9);
  };

  /* ---------- the player ---------- */
  LL.play = function (root, script, opts) {
    opts = opts || {};
    if (script.rate) LL.rate = +script.rate;
    LL.used = {};
    root.innerHTML = '';
    var stage = LL.el('div', 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;background:#0d0f13;color:#f6f4ef;font-family:Manrope,system-ui,sans-serif;transform-origin:0 0', null, root);
    var pal = LL.pal(script.tag);
    stage.style.setProperty('--a1', pal[0]); stage.style.setProperty('--a2', pal[1]);
    var bg = LL.el('div', 'position:absolute;inset:0;background:url(' + (opts.base || '') + 'assets/bg/grid-dark.svg) center/cover', null, stage);
    LL.used['bg/grid-dark'] = 1;
    var glow = LL.el('div', 'position:absolute;width:1400px;height:1400px;left:-160px;top:200px;border-radius:50%;background:radial-gradient(circle,var(--a2) 0%,transparent 62%);opacity:.16', null, stage);
    var layerA = LL.el('div', 'position:absolute;inset:0', null, stage);
    var layerB = LL.el('div', 'position:absolute;inset:0', null, stage);
    /* top: story progress bars + brand + source badge */
    var top = LL.el('div', 'position:absolute;left:54px;right:54px;top:56px', null, stage);
    if (opts.chrome === false) top.style.visibility = 'hidden';   // the app shows its own source line and buttons; exports keep the full chrome
    var bars = LL.el('div', 'display:flex;gap:8px;height:7px', null, top);
    var brand = LL.el('div', 'display:inline-flex;align-items:center;gap:14px;margin-top:26px;font:700 30px Poppins,sans-serif;letter-spacing:.01em;background:rgba(13,15,19,.86);border-radius:18px;padding:8px 22px 8px 8px;color:#f6f4ef',
      '<span style="display:inline-grid;place-items:center;width:52px;height:52px;border-radius:14px;background:#171a21;border:2px solid rgba(255,255,255,.12)">' + LL.icon('bulb', 30, 'var(--a1)', 2) + '</span>' +
      '<span>SMR AI Edge<span style="color:#a6a8b0;font-weight:500"> · Learning Lab</span></span>', top);
    LL.el('br', '', null, top);
    var c = LL.conf[script.conf] || LL.conf.rumour;
    LL.used['comp/source-badge'] = 1;
    var badge = LL.el('div', 'display:inline-flex;align-items:center;gap:12px;margin-top:18px;background:rgba(23,26,33,.86);border:2px solid rgba(255,255,255,.1);border-radius:999px;padding:10px 22px 10px 16px;font:600 25px Manrope,sans-serif;color:#d9dae0',
      '<span style="width:18px;height:18px;border-radius:50%;background:' + c[0] + ';box-shadow:0 0 0 6px ' + c[0] + '33"></span>' + LL.esc(c[1]) + ' · ' + LL.esc(script.source || '') + (script.checked ? ' · checked ' + LL.esc(script.checked) : ''), top);
    /* captions: always on (comp/captions) */
    LL.used['comp/captions'] = 1;
    var capWrap = LL.el('div', 'position:absolute;left:60px;right:60px;bottom:170px;display:flex;justify-content:center', null, stage);
    var cap = LL.el('div', 'max-width:960px;background:rgba(10,11,14,.88);border-radius:26px;padding:20px 34px 24px;font:800 50px/1.32 Manrope,sans-serif;text-align:center;color:#fff;letter-spacing:-.005em;box-shadow:0 18px 50px rgba(0,0,0,.35)', '', capWrap);
    var flash = LL.el('div', 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none', null, stage);
    /* plain signpost ("Here's the cost") shown as a small chip when the value part starts (beat 2); no re-hooks or bait */
    var rehook = script.signpost ? LL.el('div', 'position:absolute;left:50%;top:1500px;transform:translateX(-50%);white-space:nowrap;background:var(--a1);color:#0d0f13;font:800 38px Manrope,sans-serif;border-radius:999px;padding:16px 34px;box-shadow:0 18px 50px rgba(0,0,0,.4);opacity:0', LL.esc(script.signpost), stage) : null;
    LL.used['comp/transitions'] = 1;

    /* beats: script beats + the end card */
    var beats = (script.beats || []).slice();
    if (script.end) beats.push({ comp: 'end-card', say: script.end.say || ('What this means for SMR. ' + (script.end.sowhat || '')), props: script.end, dur: script.end.dur || Math.max(7, LL.beatDur({ say: script.end.say || script.end.sowhat }) + 2.5) });
    var T = 0;
    beats.forEach(function (b) { b._t = T; b._d = LL.beatDur(b); b._cap = chunks(b.cap || b.say); T += b._d; });
    var total = T;
    beats.forEach(function (b) { LL.el('i', 'flex:1;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden;position:relative', '<b style="position:absolute;inset:0;background:#fff;transform-origin:0 0;transform:scaleX(0)"></b>', bars); });
    var barEls = bars.querySelectorAll('b');

    var mounted = {};   // beat index → {el, st}
    function mount(i) {
      if (mounted[i]) return mounted[i];
      var b = beats[i], name = String(b.comp || 'kinetic-text').replace(/^comp\//, '');
      var C = LL.comp[name] || LL.comp['kinetic-text'];
      LL.used['comp/' + name] = 1;
      var el = LL.el('div', 'position:absolute;inset:0;will-change:transform,opacity', null, (i % 2 ? layerB : layerA));
      var st = C.mount(el, b.props || {}, { W: W, H: H, script: script, base: opts.base || '', beat: b });
      return (mounted[i] = { el: el, st: st, C: C });
    }
    function unmountExcept(keep) {
      Object.keys(mounted).forEach(function (k) { if (keep.indexOf(+k) < 0) { mounted[k].el.remove(); delete mounted[k]; } });
    }
    var TR = 0.42;   // transition length
    function seek(t) {
      t = LL.clamp(t, 0, total - 1e-4);
      var i = 0; while (i < beats.length - 1 && t >= beats[i + 1]._t) i++;
      var b = beats[i], lt = t - b._t, keep = [i];
      var m = mount(i);
      /* transition in: push up + fade (beats alternate a slide and a wipe) */
      var x = LL.ease.out(LL.prog(lt, 0, TR));
      var kind = (b.tr || (i % 3 === 2 ? 'wipe' : 'push'));
      if (i === 0) x = 1;
      if (kind === 'wipe') { m.el.style.clipPath = 'inset(0 ' + ((1 - x) * 100).toFixed(2) + '% 0 0)'; m.el.style.transform = ''; m.el.style.opacity = 1; }
      else { m.el.style.clipPath = ''; m.el.style.transform = 'translateY(' + ((1 - x) * 140).toFixed(1) + 'px)'; m.el.style.opacity = x.toFixed(3); }
      if (i > 0 && lt < TR) {   // previous beat leaves
        var pm = mount(i - 1); keep.push(i - 1);
        pm.C.update(pm.st, beats[i - 1]._d, beats[i - 1]._d);
        pm.el.style.opacity = (1 - x).toFixed(3); pm.el.style.transform = kind === 'wipe' ? '' : 'translateY(' + (-x * 90).toFixed(1) + 'px) scale(' + (1 - x * .04).toFixed(4) + ')';
        pm.el.style.clipPath = '';
      }
      unmountExcept(keep);
      m.C.update(m.st, lt, b._d);
      flash.style.opacity = (b.flash && lt < .25) ? (0.55 * (1 - lt / .25)).toFixed(3) : 0;
      /* captions: the chunk for this moment, popping in */
      var n = b._cap.length, k = Math.min(n - 1, Math.floor(lt / b._d * n)), kt = lt - k * b._d / n;
      var txt = b._cap[k];
      if (cap._t !== txt) { cap._t = txt; cap.innerHTML = hiCap(txt, b.hi); }
      var cp = LL.ease.back(LL.prog(kt, 0, .22));
      cap.style.transform = 'scale(' + (0.92 + 0.08 * cp).toFixed(4) + ')'; cap.style.opacity = txt ? Math.min(1, cp * 1.4).toFixed(3) : 0;
      capWrap.style.display = b.comp === 'end-card' ? 'none' : 'flex';
      for (var j = 0; j < barEls.length; j++) barEls[j].style.transform = 'scaleX(' + (j < i ? 1 : j > i ? 0 : LL.clamp(lt / b._d, 0, 1)).toFixed(4) + ')';
      if (rehook) { var rh = beats[1] ? beats[1]._t + .2 : 9, rx = LL.prog(t, rh, rh + .3) * (1 - LL.prog(t, rh + 2.6, rh + 2.9)); rehook.style.opacity = rx.toFixed(3); rehook.style.transform = 'translateX(-50%) scale(' + (.8 + .2 * LL.ease.back(LL.prog(t, rh, rh + .35))).toFixed(4) + ')'; }
      glow.style.transform = 'translate(' + (Math.sin(t * .35) * 120).toFixed(1) + 'px,' + (Math.cos(t * .27) * 160).toFixed(1) + 'px)';
      return i;
    }
    function hiCap(txt, hi) {
      var s = LL.esc(txt);
      (hi || []).forEach(function (w) { s = s.split(LL.esc(w)).join('<span style="color:var(--a1)">' + LL.esc(w) + '</span>'); });
      return s.replace(/(£[\d.,]+[kmp]?|\$[\d.,]+|[\d.,]+p\b|\d+%|\d+K\b)/g, '<span style="color:var(--a1)">$1</span>');
    }
    /* sound cues (stings + narration timing) for the renderer */
    var cues = [{ t: 0, sfx: 'sting-open' }];
    beats.forEach(function (b) { if (b.sfx) cues.push({ t: b._t, sfx: b.sfx }); });
    cues.push({ t: beats[beats.length - 1]._t, sfx: 'sting-end' });
    function fit() {
      var r = root.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H) || 1;
      stage.style.transform = 'translate(' + ((r.width - W * k) / 2).toFixed(1) + 'px,' + ((r.height - H * k) / 2).toFixed(1) + 'px) scale(' + k + ')';
    }
    if (!opts.capture) { fit(); window.addEventListener('resize', fit); }
    var raf = 0, t0 = 0, cur = 0, playing = false;
    function loop(now) {
      if (!playing) return;
      cur = (now - t0) / 1000;
      if (cur >= total) { cur = total; seek(total); playing = false; if (opts.onEnd) opts.onEnd(); return; }
      seek(cur); if (opts.onTime) opts.onTime(cur, total);
      raf = requestAnimationFrame(loop);
    }
    var api = {
      total: total, beats: beats, cues: cues, stage: stage,
      seek: function (t) { cur = t; return seek(t); },
      play: function () { if (playing) return; playing = true; t0 = performance.now() - cur * 1000; raf = requestAnimationFrame(loop); },
      pause: function () { playing = false; cancelAnimationFrame(raf); },
      time: function () { return cur; },
      used: function () { return Object.keys(LL.used); },
      narration: function () { return beats.map(function (b) { return b.say || ''; }); },
      destroy: function () { playing = false; cancelAnimationFrame(raf); window.removeEventListener('resize', fit); root.innerHTML = ''; }
    };
    seek(0);
    return api;
  };
})();

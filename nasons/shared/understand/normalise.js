/* Nasons understanding layer (no dependencies, browser + node).
   Works out what a customer means from messy messages: typos, keys next to each other, spelling by sound,
   Roman Urdu / Pothwari / Punjabi, Banglish, Arabizi (3 = ع, 7 = ح), Somali, Polish/Romanian without accents,
   native scripts, and two languages mixed in one message. Answers simple things for free; flags what needs the AI.

   const U = NasUnderstand.create(lexicon);      // lexicon = lexicon.json
   U.understand('2 kilo qeema kal chahiye')        // → { products, quantities, times, intents, didYouMean, needsAI, … }
   U.search('chiken brest')                        // → ranked products for a search box
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NasUnderstand = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LATIN = /^[a-z]+$/;
  var VOWEL = /[aeiouy]/;
  var STOP = ('the a an and or is are was be i me my mine you your we our us it its of for to in on at do does did can could would will '
    + 'should have has had any some please ok okay yes no not this that these those there here what which who how with from by as '
    + 'just also too very really so but if then than get got give am im i\'m its it\'s thanks ok '
    + 'hai hain ka ki ke ko se mein me main mai aur ya nahi nai nhi kya bhi toh tu tum aap ap hum ham ye yeh wo woh is us ek '
    + 'ami amar apni apnar ar er ki na ta e je o kore korte hobe ache ase ekta '
    + 'wa ya fi min ala ana enta inta ma la '
    + 'iyo ka oo waa '
    + 'van driver late time day week shop store place thing things one ones yeah yep nope good great nice lovely well done mate '
    + 'today tonight now later soon need want like know think said told sent paid card cash bank '
    + 'budget cheap cheaper cheapest affordable people persons person portions portion guests party event best good better recommend suggest suggestion idea ideas menu make making cook cooking').split(/\s+/);
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });

  var ARABIZI = { '2': '', '3': 'a', '5': 'kh', '6': 't', '7': 'h', '8': 'gh', '9': 's' };
  var DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9,
    '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9,
    '০': 0, '১': 1, '২': 2, '৩': 3, '৪': 4, '৫': 5, '৬': 6, '৭': 7, '৮': 8, '৯': 9 };

  /* Same folding for the lexicon and for what the customer types, so every spelling meets in the middle. */
  function fold(text) {
    var s = String(text == null ? '' : text).normalize('NFKC').toLowerCase();
    s = s.replace(/[٠-٩۰-۹০-৯]/g, function (d) { return String(DIGITS[d]); });
    s = s.replace(/[ً-ٰٟـ]/g, '')            // Arabic short vowels, tatweel
      .replace(/[كك]/g, 'ک').replace(/[يى]/g, 'ی').replace(/[ةۀہھ]/g, 'ه')
      .replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ی')
      .replace(/[‌‍‎‏]/g, '');
    s = s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');   // café → cafe, wołowina stays below
    s = s.replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae');
    s = s.replace(/[’‘`´]/g, "'").replace(/£\s*/g, ' £');
    s = s.replace(/[,،;+&\n]|\s-\s/g, ' , ');
    s = s.replace(/[^\p{L}\p{N}\p{M}\s.'£\/,]/gu, ' ').replace(/(\D)\.|\.(\D)|\.$/g, '$1 $2');
    s = s.replace(/\/(?!\s)/g, ' / ').replace(/'/g, ' ');
    s = s.replace(/(\p{L})\1{2,}/gu, '$1$1');                     // chickennnnn → chickenn
    return s.replace(/\s+/g, ' ').trim();
  }

  /* Rough sound key for words typed in English letters (after UrduPhone / Soundex ideas):
     keema = qeema = kima → "km"; chicken = chiken = chikn → "kn". */
  function phon(w) {
    if (!LATIN.test(w) || w.length < 3) return null;
    var s = w.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/([kgtdbcsjr])h/g, '$1')
      .replace(/q/g, 'k').replace(/x/g, 's').replace(/w/g, 'v').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/z/g, 's');
    var first = VOWEL.test(s[0]) ? 'a' : s[0];
    var rest = s.slice(1).replace(/[aeiouyh]/g, '');
    var k = (first + rest).replace(/(.)\1+/g, '$1');
    return k.length >= 2 ? k : null;
  }

  function create(lex, opts) {
    opts = opts || {};
    var adj = (lex.keyboard && lex.keyboard.adjacent) || {};
    var sound = {};
    (lex.soundPairs || []).forEach(function (p) { if (p[0].length === 1 && p[1].length === 1) { sound[p[0] + p[1]] = 1; sound[p[1] + p[0]] = 1; } });

    /* Weighted Damerau–Levenshtein (optimal string alignment). Keys next to each other, sound swaps,
       dropped vowels and dropped h cost less than random mistakes. */
    function subCost(a, b) {
      if (a === b) return 0;
      if (adj[a] && adj[a].indexOf(b) >= 0) return 0.5;
      if (sound[a + b]) return 0.6;
      return 1;
    }
    function indelCost(ch, prev, next) {
      if (ch === prev || ch === next) return 0.35;            // doubled letter: chikken, bonelesss
      if (VOWEL.test(ch) || ch === 'h') return 0.6;           // bht = bohut, chkn = chicken
      return 1;
    }
    function dist(a, b, limit) {
      var n = a.length, m = b.length, i, j;
      if (Math.abs(n - m) > (limit || 99) + 1) return 99;
      var d = [];
      for (i = 0; i <= n; i++) { d[i] = [i === 0 ? 0 : d[i - 1][0] + indelCost(a[i - 1], a[i - 2], a[i])]; }
      for (j = 1; j <= m; j++) d[0][j] = d[0][j - 1] + indelCost(b[j - 1], b[j - 2], b[j]);
      for (i = 1; i <= n; i++) {
        var rowMin = 99;
        for (j = 1; j <= m; j++) {
          var v = Math.min(
            d[i - 1][j] + indelCost(a[i - 1], a[i - 2], a[i]),
            d[i][j - 1] + indelCost(b[j - 1], b[j - 2], b[j]),
            d[i - 1][j - 1] + subCost(a[i - 1], b[j - 1]));
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 0.6);
          d[i][j] = v; if (v < rowMin) rowMin = v;
        }
        if (limit && rowMin > limit) return 99;
      }
      return d[n][m];
    }

    /* ---------- index every variant ---------- */
    var phrase = {};   // folded phrase → [{c, kind}]
    var byLen = {};    // single latin words by length, for fuzzy search
    var byPhon = {};   // sound key → [{c, kind, v}]
    var maxN = 1;
    function addPhrase(p, entry) {
      (phrase[p] = phrase[p] || []).some(function (e) { return e.c === entry.c; }) || phrase[p].push(entry);
    }
    Object.keys(lex.terms).forEach(function (c) {
      var kind = lex.terms[c].kind;
      lex.terms[c].v.forEach(function (v) {
        var f = fold(v); if (!f) return;
        var parts = f.split(' ');
        maxN = Math.max(maxN, parts.length);
        addPhrase(f, { c: c, kind: kind });
        if (parts.length > 1) addPhrase(parts.join(''), { c: c, kind: kind });
        if (parts.length === 1 && f.length >= 3) {
          (byLen[f.length] = byLen[f.length] || []).push({ v: f, c: c, kind: kind });
          var k = phon(f); if (k) (byPhon[k] = byPhon[k] || []).push({ v: f, c: c, kind: kind });
        }
      });
    });
    var unit = {}, num = {};
    Object.keys(lex.units).forEach(function (u) { lex.units[u].forEach(function (v) { unit[fold(v)] = u; }); });
    Object.keys(lex.numbers).forEach(function (n) { lex.numbers[n].forEach(function (v) { num[fold(v)] = parseFloat(n); }); });
    var slang = {}; Object.keys(lex.slang || {}).forEach(function (k) { slang[fold(k)] = lex.slang[k]; });
    var cat = lex.catalogue || [];
    if (opts.catalogue) cat = opts.catalogue;
    var byId = {}; cat.forEach(function (p) { byId[p.id] = p; });
    var SLOTC = {}; cat.forEach(function (p) { p.slots.forEach(function (a) { a.forEach(function (c) { SLOTC[c] = 1; }); }); });

    /* ---------- tokens ---------- */
    function tokens(text) {
      var out = [];
      fold(text).split(' ').forEach(function (t) {
        if (!t) return;
        if (slang.hasOwnProperty(t)) { if (slang[t]) out.push.apply(out, fold(slang[t]).split(' ')); return; }
        var m = t.match(/^(\d+(?:\.\d+)?)(\p{L}+)$/u);          // 2kg, 500g, 3x
        if (m && (unit[m[2]] || m[2] === 'x')) { out.push(m[1], m[2]); return; }
        m = t.match(/^x(\d+)$/); if (m) { out.push('x', m[1]); return; }
        if (/^[a-z]{1,2}\d{1,2}[a-z]?$/.test(t) || /^\d[a-z]{2}$/.test(t)) { out.push(t); return; }   // postcode parts: lu4, 8pz
        if (/\d/.test(t) && /[a-z]/.test(t) && !/^\d+(\.\d+)?$/.test(t)) {   // Arabizi: 7alal, 3ndkom
          if (/^2(moro|morrow|mrw|mro|day|nite|night)$/.test(t) || t === 'b4' || t === 'gr8') { out.push(slang[t] ? slang[t] : t); return; }
          t = t.replace(/[235-9]/g, function (d) { return ARABIZI[d]; });
        }
        out.push(t);
      });
      return out;
    }

    function fuzzyWord(t) {
      if (!LATIN.test(t) || t.length < 4 || STOPSET[t]) return null;
      var best = null, L = t.length;
      var limit = L <= 3 ? 0 : L <= 5 ? 1.2 : L <= 7 ? 1.7 : 2.2;
      for (var l = Math.max(3, L - 2); l <= L + 2; l++) {
        (byLen[l] || []).forEach(function (e) {
          var d = dist(t, e.v, limit);
          if (d <= limit && (!best || d < best.d)) best = { c: e.c, kind: e.kind, v: e.v, d: d };
        });
      }
      if (best) {
        best.conf = Math.max(0, Math.min(0.95, 1 - (best.d / Math.max(3, L)) * 1.25));
        best.via = 'typo';
      }
      var k = phon(t);
      if (k && t.length >= 4 && byPhon[k]) {
        var p = byPhon[k][0];
        if (!best || best.conf < 0.72) best = { c: p.c, kind: p.kind, v: p.v, conf: 0.72, via: 'sound' };
      }
      return best && best.conf >= 0.5 ? best : null;
    }

    /* ---------- understand ---------- */
    function understand(text) {
      var toks = tokens(text);
      var found = [], qty = [], used = {}, unknown = [], corrections = [];
      var i = 0;
      var SEP = { ',': 1, 'and': 1, 'aur': 1, 'or': 1, 'plus': 1, 'also': 1, 'ar': 1, 'ebong': 1, 'w': 1, 'i': 0 };
      var seps = [];
      while (i < toks.length) {
        if (toks[i] === ',' || toks[i] === '/') { seps.push(i); i++; continue; }
        if (SEP[toks[i]] && !(toks[i] === 'and' && (toks[i + 1] === 'half' || toks[i + 1] === 'a'))) seps.push(i);
        var hit = null, n;
        for (n = Math.min(maxN, toks.length - i); n >= 1 && !hit; n--) {
          var p = toks.slice(i, i + n).join(' ');
          if (phrase[p]) hit = { list: phrase[p], n: n, text: p };
          else if (n === 2 && phrase[toks[i] + toks[i + 1]]) hit = { list: phrase[toks[i] + toks[i + 1]], n: 2, text: p };
        }
        // numbers and units come first when they really are quantities
        var t = toks[i], nx = toks[i + 1];
        var isNum = /^\d+(\.\d+)?$/.test(t) || (num.hasOwnProperty(t) && (unit[nx] || (nx && num[nx] === 0.5 && unit[toks[i + 2]])));
        if (!isNum && (num[t] === 0.5 || num[t] === 1.5 || num[t] === 2.5 || num[t] === 0.25 || num[t] === 0.75) && unit[nx]) isNum = true;
        if (isNum && !(hit && hit.n > 1 && !unit[nx])) {
          var val = /^\d/.test(t) ? parseFloat(t) : num[t], j = i + 1;
          if ((toks[j] === 'and' || toks[j] === 'n' || toks[j] === '&' || toks[j] === 'aur') && (toks[j + 1] === 'half' || toks[j + 1] === 'a' && toks[j + 2] === 'half')) { val += 0.5; j += toks[j + 1] === 'a' ? 3 : 2; }
          else if (num[toks[j]] === 0.5 && unit[toks[j + 1]]) { val += 0.5; j++; }
          var u = unit[toks[j]];
          if (u) { qty.push({ value: val, unit: u, at: i }); used[i] = used[j] = 1; i = j + 1; continue; }
          if (toks[j] === 'x') { qty.push({ value: val, unit: 'piece', at: i }); i = j + 1; continue; }
          if (/^\d/.test(t)) { qty.push({ value: val, unit: null, at: i }); i++; continue; }
        }
        if (t === 'x' && /^\d+$/.test(nx || '')) { qty.push({ value: parseFloat(nx), unit: 'piece', at: i }); i += 2; continue; }
        if (hit) {
          hit.list.forEach(function (e) { found.push({ c: e.c, kind: e.kind, conf: 1, via: 'exact', word: hit.text, at: i }); });
          i += hit.n; continue;
        }
        if (unit[t] && !STOPSET[t]) { i++; continue; }
        if (!STOPSET[t] && !/^\d/.test(t) && t !== '£') {
          var f = fuzzyWord(t);
          if (f) { found.push({ c: f.c, kind: f.kind, conf: f.conf, via: f.via, word: t, at: i }); corrections.push({ from: t, to: f.v, conf: +f.conf.toFixed(2) }); }
          else if (t.length > 1) unknown.push(t);
        }
        i++;
      }

      function conceptsOf(kind) { var o = []; found.forEach(function (f) { if (f.kind === kind && o.indexOf(f.c) < 0) o.push(f.c); }); return o; }
      var intents = conceptsOf('intent'), times = conceptsOf('time'), dishesNamed = conceptsOf('dish');
      var heads = conceptsOf('head');
      var conf = {}; found.forEach(function (f) { conf[f.c] = Math.max(conf[f.c] || 0, f.conf); });
      var styles = found.filter(function (f) { return f.kind === 'style'; }).map(function (f) { return f.c; });

      /* ---------- score products ---------- */
      function scoreWith(conf, heads, styles) {
        var scored = [];
        cat.forEach(function (p) {
          var got = 0, sum = 0, extra = 0;
          p.slots.forEach(function (alts) {
            var best = 0, n = 0;
            alts.forEach(function (a, k) { if (conf[a]) { n++; best = Math.max(best, conf[a] * (k ? 0.9 : 1)); } });
            if (best) got++; sum += best; if (n > 1) extra += n - 1;
          });
          if (!got) return;
          var slotScore = sum / p.slots.length;
          var hs;
          if (!p.head) hs = heads.length ? 0.8 : 1;
          else if (!heads.length) hs = 0.7;
          else if (heads.indexOf(p.head) >= 0) hs = 1;
          else if ((p.head === 'mutton' && heads.indexOf('lamb') >= 0) || (p.head === 'lamb' && heads.indexOf('mutton') >= 0)) hs = 0.85;
          else hs = 0.15;
          var s = slotScore * 0.75 + hs * 0.25 + 0.04 * (got - 1) + 0.05 * extra + (p.prior || 0);
          styles.forEach(function (st) { if (!p.slots.some(function (a) { return a.indexOf(st) >= 0; })) s -= 0.08; });
          scored.push({ id: p.id, name: p.name, score: +Math.min(1, s).toFixed(3), raw: +s.toFixed(3) });
        });
        scored.sort(function (a, b) { return b.raw - a.raw; });
        return scored;
      }
      var scored = scoreWith(conf, heads, styles);
      // a product whose main word (chicken, lamb, beef…) differs from the one the customer used is never offered
      function headOk(id) { var h = (byId[id] || {}).head; if (!h || !heads.length) return true; if (heads.indexOf(h) >= 0) return true; return (h === 'mutton' && heads.indexOf('lamb') >= 0) || (h === 'lamb' && heads.indexOf('mutton') >= 0); }
      if (heads.length) scored = scored.filter(function (s) { return headOk(s.id); });
      // a dish ("biryani") with recipe/order words means the kit, not the masala jar alone
      var kit = null;
      if (dishesNamed.length && lex.dishes) {
        var d = dishesNamed.filter(function (x) { return lex.dishes[x]; })[0];
        if (d && (intents.indexOf('recipe') >= 0 || !scored.length || scored[0].score < 0.9)) kit = { dish: d, items: lex.dishes[d].map(function (id) { return byId[id] ? { id: id, name: byId[id].name } : { id: id }; }) };
      }
      var top = scored[0], second = scored[1];

      // one line per item: split at "and", "aur", commas…; quantities stay with their item
      var bounds = [-1].concat(seps, [toks.length]);
      var lines = [];
      for (var b = 0; b < bounds.length - 1; b++) {
        var lo = bounds[b], hi = bounds[b + 1];
        var seg = found.filter(function (f) { return f.at > lo && f.at < hi; });
        var segQ = qty.filter(function (q) { return q.at > lo && q.at < hi; });
        if (!seg.some(function (f) { return SLOTC[f.c]; })) {
          if (segQ.length && lines.length && lines[lines.length - 1].qty == null) { lines[lines.length - 1].qty = segQ[0].value; lines[lines.length - 1].unit = segQ[0].unit; }
          continue;
        }
        var c2 = {}; seg.forEach(function (f) { c2[f.c] = Math.max(c2[f.c] || 0, f.conf); });
        var h2 = []; seg.forEach(function (f) { if (f.kind === 'head' && h2.indexOf(f.c) < 0) h2.push(f.c); });
        if (!h2.length && heads.length === 1) h2 = heads.slice();
        var st2 = seg.filter(function (f) { return f.kind === 'style'; }).map(function (f) { return f.c; });
        var sc = scoreWith(c2, h2, st2);
        if (h2.length) sc = sc.filter(function (x) { var h = (byId[x.id] || {}).head; return !h || h2.indexOf(h) >= 0 || (h === 'mutton' && h2.indexOf('lamb') >= 0) || (h === 'lamb' && h2.indexOf('mutton') >= 0); });
        if (!sc.length) continue;
        var alt = sc.filter(function (x) { return x.raw >= sc[0].raw - 0.1 && x.score >= 0.5; }).slice(0, 3);
        lines.push({ id: sc[0].id, name: sc[0].name, score: sc[0].score, qty: segQ[0] ? segQ[0].value : null, unit: segQ[0] ? segQ[0].unit : null,
          sure: alt.length === 1 && sc[0].score >= 0.85, options: alt.length > 1 ? alt.map(function (x) { return { id: x.id, name: x.name }; }) : [] });
      }
      if (lines.length === 1 && lines[0].qty == null && qty.length) { lines[0].qty = qty[0].value; lines[0].unit = qty[0].unit; }
      var lowCorr = corrections.filter(function (c) { return c.conf < 0.8; });
      var level = 'low';
      if (lines.length > 1) level = lines.every(function (l) { return l.sure; }) && !lowCorr.length ? 'high' : 'medium';
      else if (top && top.score >= 0.85 && (!second || top.raw - second.raw >= 0.08) && !lowCorr.length) level = 'high';
      else if (top && top.score >= 0.6) level = 'medium';
      else if (!top && (intents.length || times.length || kit || heads.length)) level = 'medium';
      if (!top && !intents.length && !kit && !heads.length) level = 'low';

      var didYouMean = [];
      if (lines.length > 1) {
        lines.forEach(function (l) { if (l.options.length) didYouMean.push({ for: l.name, options: l.options }); });
      } else if (top && level !== 'high') {
        didYouMean = scored.filter(function (s) { return s.raw >= top.raw - 0.1 && s.score >= 0.5; }).slice(0, 3)
          .map(function (s) { return { id: s.id, name: s.name }; });
      }
      var category = !top && heads.length ? heads[0] : (top ? (byId[top.id] || {}).head || null : null);

      var meaningful = toks.filter(function (t) { return !STOPSET[t] && !/^\d/.test(t) && t !== ',' && t !== '/'; }).length;
      var social = intents.length && intents.every(function (x) { return x === 'greet' || x === 'thanks'; }) && !unknown.length;
      var rawLow = String(text).toLowerCase();
      var advice = /\b(what|which|how|why|best|good for|recommend|suggest|budget|cheap|cheapest|afford|for \d+ (people|persons|guests|portions)|kya (lun|loon|lena|achha)|kaunsa|konsa|kon sa|ki bhalo|kon ta)\b|\?/.test(rawLow) && !qty.some(function (q) { return q.unit; });
      var needsAI = advice || !social && (!top && !kit && !intents.filter(function (x) { return x !== 'greet' && x !== 'thanks'; }).length && !heads.length)
        || (meaningful >= 4 && unknown.length / meaningful > 0.5)
        || toks.length > 28
        || intents.indexOf('help') >= 0
        || (intents.indexOf('recipe') >= 0 && !kit);

      return {
        text: text, clean: toks.join(' '), lang: guessLang(text, toks),
        concepts: found.map(function (f) { return { c: f.c, kind: f.kind, conf: +f.conf.toFixed(2), via: f.via, word: f.word }; }),
        intents: intents, times: times, quantities: qty.map(function (q) { return { value: q.value, unit: q.unit }; }),
        products: scored.slice(0, 6), lines: lines, kit: kit, category: category,
        corrections: corrections, didYouMean: didYouMean, unknown: unknown,
        confidence: level, needsAI: !!needsAI, advice: !!advice
      };
    }

    /* Search box: ranked products; a bare "lamb" lists the lamb range. */
    function search(q) {
      var u = understand(q);
      var res = u.products.filter(function (p) { return p.score >= 0.45; });
      if (!res.length && u.category) res = cat.filter(function (p) { return p.head === u.category || (u.category === 'lamb' && p.head === 'mutton'); }).map(function (p) { return { id: p.id, name: p.name, score: 0.5 }; });
      if (u.kit) u.kit.items.forEach(function (it) { if (!res.some(function (r) { return r.id === it.id; })) res.push({ id: it.id, name: it.name, score: 0.55 }); });
      return { results: res, lines: u.lines, didYouMean: u.didYouMean, corrections: u.corrections };
    }

    var MARK = {
      'ur-Latn': 'hai hain kya kitna kitne kitnay chahiye chahye chaiye mein main aur nahi nhi bhai yaar kal aaj milega milay ghar ka ki ke ko wala wali dedo bhejo qeema keema boti gosht murgi theek',
      'bn-Latn': 'ami amar apni koto lagbe ase ache aj ajke kal kalke dokan taka ki na kore diben deben murgi mangsho gorur khashi bhai vai basay ekta duita kintu',
      'ar-Latn': 'ana enta inta bukra bokra shukran habibi wallah yalla 3ndkom andkom bikam kam fi la7m 7alal djaj dajaj',
      'so': 'waxaan maxaa imisa hilib digaag ari berri maanta mahadsanid xalaal',
      'pl': 'ile jutro dzisiaj prosze proszę kurczak mielone wolowina dziekuje',
      'ro': 'cat costa maine azi va rog pui carne tocata multumesc',
      'tr': 'ne kadar yarin bugun tavuk kiyma kuzu tesekkurler'
    };
    var MARKSET = {}; Object.keys(MARK).forEach(function (l) { MARK[l].split(' ').forEach(function (w) { (MARKSET[w] = MARKSET[w] || []).push(l); }); });
    function guessLang(raw, toks) {
      var s = String(raw || '');
      var scripts = [];
      if (/[ঀ-৿]/.test(s)) scripts.push('bn');
      if (/[؀-ۿ]/.test(s)) scripts.push(/[ٹڈڑںےگچپژ]/.test(s) ? (/[ٹڈڑںے]/.test(s) ? 'ur' : 'fa-or-ur') : 'ar');
      if (/[਀-੿]/.test(s)) scripts.push('pa-Guru');
      if (/[ऀ-ॿ]/.test(s)) scripts.push('hi');
      if (/[஀-௿]/.test(s)) scripts.push('ta');
      var votes = {}; toks.forEach(function (t) { (MARKSET[t] || []).forEach(function (l) { votes[l] = (votes[l] || 0) + 1; }); });
      if (fold(s).split(' ').some(function (t) { return /[a-z][35679]|[35679][a-z]/.test(t) && !/^\d+(\.\d+)?[a-z]+$/.test(t) && !/^x\d+$/.test(t) && !/^[a-z]{1,2}\d/.test(t); })) votes['ar-Latn'] = (votes['ar-Latn'] || 0) + 1;
      var latin = Object.keys(votes).sort(function (a, b) { return votes[b] - votes[a]; })[0] || null;
      var mixed = (scripts.length > 0 && /[a-z]{3,}/i.test(s)) || (latin && toks.some(function (t) { return /^(chicken|price|delivery|order|tomorrow|wings|mince|please|kg)$/.test(t); }));
      return { scripts: scripts, latin: latin, mixed: !!mixed, primary: scripts[0] || latin || 'en' };
    }

    return { understand: understand, search: search, tokens: tokens, fold: fold, phon: phon, dist: dist };
  }

  return { create: create, fold: fold, phon: phon };
});

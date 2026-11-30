/* Page price = server price, for every cell the margin check priced.
   Run after shop_margin_check.php: node .github/tools/shop_margin_preview.js <out.json> [app.js] [config.js]
   Takes the real pricing code out of the shop's app.js (priceFor, ladder, capSell, lineFee) and the preview settings
   from config.js, works out the price the product page shows for each quantity × arrival date (cheapest cost +
   delivery that arrives by that date, as cell() in app.js), and the price the live page shows (lowest server-sent price
   that arrives in time), and compares both with the server's shop_quote(). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const repo = path.resolve(__dirname, '../..');
const [outF, appF = repo + '/shop/app.js', cfgF = repo + '/shop/config.js'] = process.argv.slice(2);
if (!outF) { console.error('Give the path to the margin check JSON'); process.exit(2); }
const J = JSON.parse(fs.readFileSync(outF, 'utf8'));
const app = fs.readFileSync(appF, 'utf8');
const cut = (a, b) => { const i = app.indexOf(a), k = app.indexOf(b, i); if (i < 0 || k < 0) throw new Error('not found in app.js: ' + a); return app.slice(i, k); };
let code = cut('function targetProfit', 'const wholePounds');
code = code.replace(/window\.SHOP_PRICE = [^\n]*\n/, '').replace(/\(function pvBar\(\)[\s\S]*?\}\)\(\);\n/, '');
code += cut('function lineFee', 'const groupFee');
const ctx = { window: {}, Math, Number, Object, Set, WeakSet, Infinity };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(cfgF, 'utf8'), ctx);
vm.runInContext('const C = window.SHOP_CONFIG; const SHOWCOST = false;\n' + code + '\nthis.API = { ladder, capSell, lineFee, sell };', ctx);
const { ladder, capSell, lineFee } = ctx.API;
let n = 0, bad = 0, liveBad = 0; const out = [];
for (const c of J.cells) {
  const t = {};
  for (const q in c.byQ) t[q] = c.byQ[q].map(e => { const x = [e[0], e[1], e[2], e[3], e[4]]; x.key = e[5]; x.dl = e[6]; return x; });
  ladder(t);
  for (const Q of c.quotes) {
    if (Q.err) continue; n++;
    // preview page: cell() in app.js (cheapest item + delivery, tie = lower price, then later deadline)
    let b = null; const eff = e => e[1] + lineFee(e[2], e[1]);
    for (const e of t[Q.q] || []) { if (e.key > Q.d) continue; if (!b) { b = e; continue; } const x = eff(e), y = eff(b);
      if (Math.abs(x - y) > 1e-9) { if (x < y) b = e; continue; } const pe = capSell(e, x), pb = capSell(b, y); if (pe < pb || (pe === pb && e.dl > b.dl)) b = e; }
    const page = b ? capSell(b, eff(b)) : null;
    // live page: the server sends each option's customer price, so the page shows the lowest price that arrives in time
    const live = Math.min(...(t[Q.q] || []).filter(e => e.key <= Q.d).map(e => e[6]));
    if (live !== Q.sell) liveBad++;
    if (page !== Q.sell || live !== Q.sell) { if (page !== Q.sell) bad++; out.push({ pid: c.pid, spec: c.spec, q: Q.q, d: Q.d, page, live, server: Q.sell, page_sup: b && b[2], server_sup: Q.sup }); }
  }
}
fs.writeFileSync(outF.replace(/\.json$/, '') + '.preview.json', JSON.stringify(out, null, 1));
console.log(`page vs server: ${n} cells checked; preview page differs in ${bad}, live page (server-sent prices) differs in ${liveBad}`);
out.slice(0, 15).forEach(x => console.log(`  ${x.pid} ${x.spec} ×${x.q} by ${x.d}: preview £${x.page} (${x.page_sup}), live page £${x.live} vs server £${x.server} (${x.server_sup})`));
process.exit(bad || liveBad ? 1 : 0);

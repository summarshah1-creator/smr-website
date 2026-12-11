// Live end-to-end test of smrgraphics.co.uk/frpacking (run by the manual workflow "Test FR savings checker").
import { chromium } from 'playwright';
const URL = 'https://smrgraphics.co.uk/frpacking/';
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() !== 'log') errs.push(m.type() + ': ' + m.text()); });
const ping = await (await pg.request.get(URL + 'api.php?a=ping')).text(); console.log('PING', ping);
await pg.goto(URL, { waitUntil: 'networkidle' }); await pg.waitForTimeout(4000);
await pg.evaluate(() => document.getElementById('intro')?.remove());
console.log('TITLE', await pg.title(), 'AI ready', await pg.evaluate(() => !!window.SV_AI || typeof SV_AI !== 'undefined' && !!SV_AI));
await pg.click('[data-shop="5"]'); await pg.waitForTimeout(800);
console.log('LISTBOX', await pg.evaluate(() => !!document.querySelector('#svList')));
const tests = [
  '3 box fp10 £34\nktc oil x2 73.98 total\nnapkins 1p each, 5000\nTHREE sos pots 2oz\nteen dabba pizza box 12 inch\nblue rol 6 pack 9.99\nglovs large x10000 £45\ncoke cans 24 x4 £14 each case',
  'chips bag 10x10 x2\nhp6 x 1 case £32.50\nforks white 1000 x1 £8\nbin bags heavy duty 2 box\nchicken breading 2.5kg x2 14.99',
];
for (const t of tests) {
  await pg.evaluate(() => { ST.sv.rows = []; VIEWS.save(); });
  await pg.fill('#svList', t); const t0 = Date.now(); await pg.click('#svParse');
  await pg.waitForFunction(() => !ST.sv.busy, null, { timeout: 90000 });
  console.log('LIST', (Date.now() - t0) + 'ms', 'err=', await pg.evaluate(() => ST.sv.err));
  console.log(JSON.stringify(await pg.evaluate(() => ST.sv.rows.map(r => ({ typed: r.text, product: r.id != null ? P[r.id].name : null, cases: r.q, pricePerCase: r.price, frPrice: r.id != null ? +unit(P[r.id], 1).toFixed(2) : null, ask: r.ask || '', alts: r.alts.map(a => P[a].name) }))), null, 1));
}
// Receipt photo
await pg.evaluate(() => { ST.sv.rows = []; VIEWS.save(); });
await pg.setInputFiles('#svFile', process.env.RECEIPT); const t1 = Date.now();
await pg.waitForTimeout(1500); await pg.waitForFunction(() => !ST.sv.busy, null, { timeout: 120000 });
console.log('RECEIPT', (Date.now() - t1) + 'ms', 'err=', await pg.evaluate(() => ST.sv.err));
console.log(JSON.stringify(await pg.evaluate(() => ST.sv.rows.map(r => ({ typed: r.text, product: r.id != null ? P[r.id].name : null, cases: r.q, pricePerCase: r.price, ask: r.ask || '' }))), null, 1));
await pg.click('[data-st="3"]'); await pg.waitForTimeout(2500);
console.log('SAVING', await pg.evaluate(() => document.querySelector('#svYr')?.textContent), 'WA', (await pg.evaluate(() => document.querySelector('#svWa')?.href || '')).slice(0, 300));
await pg.screenshot({ path: 'frtest-result.png', fullPage: true });
console.log('ERRORS', JSON.stringify(errs.slice(0, 20)));
await b.close();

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
console.log('SAVING', await pg.evaluate(() => document.querySelector('#svYr')?.textContent));
await pg.evaluate(() => { window.__u = ''; window.open = u => { window.__u = u; }; });
await pg.click('#svWa'); await pg.waitForTimeout(300);
console.log('NAME REQUIRED', await pg.evaluate(() => document.querySelector('#svBiz').classList.contains('need')), 'opened?', !!(await pg.evaluate(() => window.__u)));
await pg.fill('#svBiz', 'Test Chicken Shop'); await pg.fill('#svAddr', '1 Test Rd, LU1 1AA');
await pg.click('#svWa'); await pg.waitForTimeout(300);
console.log('WA', decodeURIComponent(await pg.evaluate(() => window.__u || '')).slice(0, 900));
await pg.evaluate(() => { window.__u = ''; }); await pg.click('[data-sv="msg"]'); await pg.waitForTimeout(200);
console.log('MSG BUTTON opens WA', !!(await pg.evaluate(() => window.__u)));
await pg.click('[data-sv="order"]'); await pg.waitForTimeout(400); console.log('ORDER toast', await pg.evaluate(() => document.body.innerText.includes('Demo')));
await pg.click('[data-st="2"]'); await pg.waitForTimeout(600); console.log('BACK TO ITEMS rows', await pg.evaluate(() => ST.sv.rows.length));
for (const sh of [0,1,2,3,4]) { await pg.evaluate(() => { ST.sv = null; VIEWS.save(); }); await pg.click(`[data-shop="${sh}"]`); await pg.waitForTimeout(300); console.log('SHOP', sh, await pg.evaluate(() => ST.sv.rows.length + ' items, priced ' + ST.sv.rows.filter(r => r.price).length)); }
await pg.setViewportSize({ width: 1440, height: 900 }); await pg.waitForTimeout(500); await pg.screenshot({ path: 'frtest-desktop.png' });
await pg.screenshot({ path: 'frtest-result.png', fullPage: true });
console.log('ERRORS', JSON.stringify(errs.slice(0, 20)));
await b.close();

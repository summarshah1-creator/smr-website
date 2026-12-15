<?php
/* Printable one-page staff guide: smrgraphics.co.uk/snw/guide */
header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-cache');
$G = [
  ['⏱️', 'Clock in', 'Tap the big yellow button on the tablet. Type your PIN. Look at the camera. Done.'],
  ['☕', 'Breaks', 'Same button: <b>Start break</b>, then <b>End break</b> when you are back.'],
  ['■', 'Clock out', 'Same button: <b>Clock out</b>. Leave a note for the next shift if needed.'],
  ['🏠', 'Home screen', 'Shows only what needs doing now. <b>Red = do it now.</b>'],
  ['⏰', 'Alarms', 'If something is late the tablet beeps until it is done. Snooze = 10 minutes, with your PIN.'],
  ['💷', 'Sales log', 'Orders and £ from each tablet, plus a photo of each screen.'],
  ['📋', 'Daily stock check', 'At close: count the main items with + and −. About 3 minutes.'],
  ['🚚', 'Something arrived', 'Log every delivery, parcel or shop run. Photo of the invoice.'],
  ['🗑️', 'Waste / staff meal', 'Anything binned or eaten: item, how many, why.'],
  ['💸', 'Money out', 'Took cash from the till? Amount, what for, photo of the receipt.'],
  ['🌡️', 'Temperatures', 'Fridge 5°C or colder · Freezer −18°C or colder · Hot holding 63°C+ · Cooked food 75°C+ in the middle.'],
  ['🧽', 'Cleaning', 'Tap each job when it is done. Some need a photo.'],
  ['💰', 'Cash-up', 'At close: count notes and coins, photo of the bag.'],
  ['📦', 'Stock', 'Search anything (spelling doesn\'t matter). Report <b>Running low</b> or <b>Out</b>.'],
  ['🆘', 'Emergency', 'Fire, someone badly hurt, allergic reaction: <b>call 999</b>, then the owner.'],
];
?><!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>SnW Staff · How it works</title>
<style>@font-face{font-family:BC;font-weight:800;src:url(/snwstaff/fonts/bc-800.woff2)}@font-face{font-family:Jost;font-weight:500;src:url(/snwstaff/fonts/jost-500.woff2)}
*{box-sizing:border-box;margin:0}body{font:500 14px/1.4 Jost,sans-serif;color:#170834;padding:24px;max-width:900px;margin:auto}
header{display:flex;align-items:center;gap:14px;background:#170834;color:#fff;border-radius:16px;padding:14px 18px;margin-bottom:16px}header img{height:30px}header h1{font:800 28px BC;flex:1;text-align:right}
.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.c{display:flex;gap:10px;border:2px solid #eee;border-radius:12px;padding:10px}.c span{font-size:26px;width:38px;text-align:center}.c b{font-weight:700}.c b.t{font:800 18px BC;display:block}
footer{margin-top:14px;text-align:center;color:#666;font-size:12px}.p{position:fixed;right:20px;bottom:20px;background:#FFC61A;border:0;border-radius:12px;padding:12px 18px;font:700 15px Jost}
@media print{.p{display:none}body{padding:0}@page{size:A4;margin:10mm}.c{break-inside:avoid}}</style></head><body>
<header><img src="/snwstaff/img/logo.png" alt="Smash N Wings"><h1>Staff app · How it works</h1></header>
<div class="g"><?php foreach ($G as $i => $g) echo '<div class="c"><span>' . $g[0] . '</span><div><b class="t">' . ($i + 1) . '. ' . $g[1] . '</b>' . $g[2] . '</div></div>'; ?></div>
<footer>Open the app on the shop tablet · see your hours on your phone at smrgraphics.co.uk/snw</footer>
<button class="p" onclick="print()">🖨️ Print</button></body></html>

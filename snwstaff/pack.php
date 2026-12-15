<?php
/* Printable inspection pack (temperatures, cleaning, checks, deliveries, training, maintenance) or the allergen matrix. Owner only. */
define('SMR_DEMO', 1);
require dirname(__DIR__) . '/demo-lib/bootstrap.php';
require dirname(__DIR__) . '/demo-lib/snwstaff.php';
header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
if (!admin_token()) { header('Location: /demo-admin/'); exit; }
$p = sw_db();
$css = '<style>@font-face{font-family:BC;font-weight:800;src:url(/snwstaff/fonts/bc-800.woff2)}*{box-sizing:border-box}body{font:13px/1.4 Arial,sans-serif;color:#111;max-width:1000px;margin:auto;padding:20px}h1,h2{font-family:BC,Arial;margin:18px 0 8px}h1{font-size:30px}h2{font-size:22px;border-bottom:3px solid #FFC61A;padding-bottom:4px}table{width:100%;border-collapse:collapse;margin-bottom:10px}th,td{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f3f0fa}.bad{color:#c00;font-weight:700}.ok{color:#080}.top{display:flex;align-items:center;gap:14px;background:#170834;color:#fff;padding:12px 16px;border-radius:12px}.top img{height:28px}.btn{position:fixed;right:20px;bottom:20px;background:#FFC61A;border:0;border-radius:10px;padding:12px 18px;font-weight:700}@media print{.btn{display:none}body{padding:0}h2{break-after:avoid}tr{break-inside:avoid}}</style>';
$hd = fn($t) => '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>' . h($t) . '</title>' . $css . '</head><body><div class="top"><img src="/snwstaff/img/logo.png" alt=""><b style="font:800 22px BC,Arial">' . h($t) . '</b></div>';

if (!empty($_GET['allergens'])) {
    $L = sw_kv('allergens', []);
    echo $hd('Allergen information');
    echo '<p>● contains &nbsp; – does not contain &nbsp; ? not confirmed / may contain. Printed ' . date('d M Y H:i') . '. If in doubt, ask the manager — never guess.</p><table><tr><th>Item</th>';
    foreach (SW_ALLERGENS as $a) echo '<th style="font-size:10px;writing-mode:vertical-rl">' . h($a) . '</th>';
    echo '<th>Checked</th></tr>';
    foreach ($L as $x) { echo '<tr><td>' . h($x['name']) . '</td>'; foreach (SW_ALLERGENS as $a) { $v = $x['a'][$a] ?? '?'; echo '<td style="text-align:center" class="' . ($v === 'y' ? 'bad' : '') . '">' . ['y' => '●', 'n' => '–', 'm' => 'may', '?' => '?'][$v] . '</td>'; } echo '<td>' . (!empty($x['confirmed']) ? '<span class="ok">Yes</span>' : '<span class="bad">To confirm</span>') . '</td></tr>'; }
    echo '</table><button class="btn" onclick="print()">Print</button></body></html>'; exit;
}

$from = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['from'] ?? '') ? $_GET['from'] : date('Y-m-d', time() - 27 * 86400);
$to = preg_match('/^\d{4}-\d\d-\d\d$/', $_GET['to'] ?? '') ? $_GET['to'] : sw_day(time());
$a = strtotime($from . ' 06:00'); $b = strtotime($to . ' 06:00') + 86400;
echo $hd('Food safety records · ' . date('d M Y', strtotime($from)) . ' to ' . date('d M Y', strtotime($to)));
echo '<p>Smash N Wings, 35 Goldington Road, Bedford. Records kept in the SnW Staff app; each entry shows who did it and when.</p>';

echo '<h2>Temperature checks</h2><table><tr><th>Date / time</th><th>What</th><th>°C</th><th>OK?</th><th>Action taken</th><th>By</th></tr>';
foreach ($p->query("SELECT * FROM sw_temps WHERE at >= $a AND at < $b ORDER BY at") as $t)
    echo '<tr><td>' . date('D d M H:i', (int) $t['at']) . '</td><td>' . h($t['point'] . ($t['item'] ? ' · ' . $t['item'] : '')) . '</td><td>' . (float) $t['value'] . '</td><td class="' . ($t['ok'] ? 'ok' : 'bad') . '">' . ($t['ok'] ? 'Yes' : 'No') . '</td><td>' . h($t['action']) . '</td><td>' . h($t['by_name']) . '</td></tr>';
echo '</table>';

echo '<h2>Opening, closing and cleaning checks</h2>';
$tasks = $p->query("SELECT * FROM sw_tasks WHERE active = 1 AND freq IN ('open','close','daily') ORDER BY freq, sort")->fetchAll();
$done = []; foreach ($p->query("SELECT * FROM sw_done WHERE at >= $a AND at < $b") as $d) $done[$d['task_id'] . '|' . $d['pkey']] = $d;
echo '<table><tr><th>Day</th><th>Done</th><th>Missed</th></tr>';
$first = (int) $p->query('SELECT MIN(created_at) FROM sw_devices')->fetchColumn();
$d0 = $first ? max($from, sw_day($first)) : $from;
for ($d = $d0; $d <= $to; $d = date('Y-m-d', strtotime($d . ' 12:00') + 86400)) {
    $ok = []; $miss = [];
    foreach ($tasks as $t) { $x = $done[$t['id'] . '|d' . $d] ?? null; if ($x) $ok[] = h($t['title']) . ' <small>(' . h($x['by_name']) . ' ' . date('H:i', (int) $x['at']) . ')</small>'; else $miss[] = h($t['title']); }
    echo '<tr><td>' . date('D d M', strtotime($d)) . '</td><td style="font-size:11px">' . implode('<br>', $ok) . '</td><td class="bad" style="font-size:11px">' . implode('<br>', $miss) . '</td></tr>';
}
echo '</table>';
$wm = $p->query("SELECT d.*, t.title, t.freq FROM sw_done d JOIN sw_tasks t ON t.id = d.task_id WHERE t.freq IN ('weekly','monthly') AND d.at >= $a AND d.at < $b ORDER BY d.at")->fetchAll();
if ($wm) { echo '<h2>Weekly and monthly cleaning</h2><table><tr><th>Date</th><th>Job</th><th>By</th></tr>'; foreach ($wm as $x) echo '<tr><td>' . date('D d M H:i', (int) $x['at']) . '</td><td>' . h($x['title']) . '</td><td>' . h($x['by_name']) . '</td></tr>'; echo '</table>'; }

echo '<h2>Deliveries</h2><table><tr><th>Date</th><th>From</th><th>Items</th><th>Temp</th><th>Problem</th><th>By</th></tr>';
foreach (sw_recs('goodsin', $from, $to) as $g) { $d = $g['data']; echo '<tr><td>' . date('D d M H:i', (int) $g['at']) . '</td><td>' . h($d['from']) . '</td><td>' . h(implode(', ', array_map(fn($l) => $l['qty'] . ' × ' . $l['name'], $d['lines'] ?? []))) . '</td><td>' . ($d['temp'] !== null ? h($d['temp']) . '°C' : '') . '</td><td class="bad">' . h($d['problem'] ?? '') . '</td><td>' . h($g['by_name']) . '</td></tr>'; }
echo '</table>';

$certs = sw_recs('cert', '2000-01-01', '2999-12-31');
if ($certs) { echo '<h2>Staff training</h2><table><tr><th>Who</th><th>Certificate</th><th>Expires</th></tr>'; foreach ($certs as $c) echo '<tr><td>' . h($c['data']['who'] ?? '') . '</td><td>' . h($c['data']['title'] ?? '') . '</td><td>' . h($c['data']['expires'] ?? '') . '</td></tr>'; echo '</table>'; }
$m = sw_recs('maint', '2000-01-01', '2999-12-31');
if ($m) { echo '<h2>Pest control and maintenance</h2><table><tr><th>Date</th><th>What</th><th>Notes</th><th>Next due</th></tr>'; foreach ($m as $x) echo '<tr><td>' . h($x['data']['date'] ?? '') . '</td><td>' . h($x['data']['type'] ?? '') . '</td><td>' . h($x['data']['note'] ?? '') . '</td><td>' . h($x['data']['next'] ?? '') . '</td></tr>'; echo '</table>'; }
echo '<p style="color:#666;margin-top:20px">Printed ' . date('d M Y H:i') . '</p><button class="btn" onclick="print()">Print / save PDF</button></body></html>';

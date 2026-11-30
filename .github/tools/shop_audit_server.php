<?php
/* Server price = page price, for every product (one sample each, or all samples with --all).
   Run: php .github/tools/shop_audit_server.php <audit-data.json> [shop data folder] [--all]
   audit-data.json comes from the shop work folder's audit.py: each product's sampled spec, quantity and,
   for every delivery date, the price the page must show (cost + supplier delivery, no markup).
   The clock is fixed at Monday 30 Nov 2026 10:00 London, like the page audit. */
$repo = realpath(__DIR__ . '/../..');
$audit = json_decode((string) file_get_contents($argv[1] ?? ''), true);
if (!is_array($audit)) { fwrite(STDERR, "Give the path to audit-data.json\n"); exit(2); }
$data = (isset($argv[2]) && $argv[2] !== '--all') ? $argv[2] : $repo . '/shop/data';
$all = in_array('--all', $argv, true);
$tmp = sys_get_temp_dir() . '/shopaudit-' . getmypid();
@mkdir($tmp . '/site/shop', 0777, true);
exec('cp -r ' . escapeshellarg($repo . '/demo-lib') . ' ' . escapeshellarg($tmp . '/site/'));
exec('cp -r ' . escapeshellarg($data) . ' ' . escapeshellarg($tmp . '/site/shop/data'));
@mkdir($tmp . '/site/demo-data', 0777, true);
define('SMR_DEMO', 1);
require $tmp . '/site/demo-lib/shop.php';
date_default_timezone_set('Europe/London');
$now = strtotime('2026-11-30 10:00:00');
$res = []; $bad = 0; $n = 0;
foreach ($audit as $p) {
    $samples = $all ? $p['ui'] : array_slice($p['ui'], 0, 1);
    $r = ['id' => $p['id'], 'fails' => [], 'checked' => 0];
    foreach ($samples as $s) {
        foreach ($s['expect'] as $ex) {
            $n++; $r['checked']++;
            try {
                $Q = shop_quote([['pid' => $p['id'], 'sel' => $s['sel'], 'qty' => $s['q'], 'days' => $ex['date']]], '', $now);
                $L = $Q['lines'][0];
                $page = (int) round($ex['price'] * 100);
                $srv = (int) $L['cost'] + (int) $L['delivery_cost'];
                if ($srv !== $page || (int) $L['sell'] !== $page) $r['fails'][] = "{$s['key']} × {$s['q']} by {$ex['date']}: server cost+delivery {$srv}p / sell {$L['sell']}p vs page {$page}p";
                if ($L['price_id'] !== $ex['pid'] && $srv !== $page) $r['fails'][] = "supplier differs: server {$L['price_id']} vs page {$ex['pid']}";
                if ($L['arrive'] > $ex['date']) $r['fails'][] = "server arrival {$L['arrive']} later than {$ex['date']}";
            } catch (Throwable $e) { $r['fails'][] = 'error: ' . $e->getMessage(); }
        }
    }
    if ($r['fails']) $bad++;
    $res[] = $r;
}
exec('rm -rf ' . escapeshellarg($tmp));
file_put_contents($argv[1] . '.server.json', json_encode($res, JSON_PRETTY_PRINT));
echo "products " . count($res) . ", prices checked $n, products with a mismatch $bad\n";
foreach ($res as $r) if ($r['fails']) echo $r['id'] . ': ' . implode(' | ', array_slice($r['fails'], 0, 2)) . "\n";
exit($bad ? 1 : 0);

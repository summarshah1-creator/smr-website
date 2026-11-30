<?php
/* Margin check: every price the shop charges, with the supplier's delivery charge and the card fee taken off.
   Run: php .github/tools/shop_margin_check.php [shop data folder] [out.json]
   For every product (on-hold products and on-hold options skipped), every spec × quantity × supplier entry (= delivery speed):
     cost      = supplier price inc VAT (SMR is not VAT registered, so VAT is cost)
     delivery  = what that supplier charges SMR when the item ships on its own (shop_line_fee)
     price     = what the customer pays when that entry is bought on its own (shop_sell + quantity ladder, as shop_quote does)
     bundle    = for once-per-order suppliers, the price shown when it rides along with another item (delivery already paid)
     card      = 1.5% + 20p of the price
     profit    = price - cost - delivery - card
   It also runs the real shop_quote() for every spec × quantity × arrival date the page can show (clock fixed at
   Mon 30 Nov 2026 10:00 London, or SHOP_MC_NOW) and writes the cells for the page-maths check (.github/tools/shop_margin_preview.js).
   Rule minimums: normal price = max(£5, 20% of cost to £300, 15% above) less the £2 rounding-down allowance;
   a price the quantity ladder lowered = max(£3, min(£6, 30% of cost)). */
$repo = realpath(__DIR__ . '/../..');
$data = $argv[1] ?? $repo . '/shop/data';
$outF = $argv[2] ?? sys_get_temp_dir() . '/shop-margin.json';
if (!is_dir($data)) { fwrite(STDERR, "No shop data folder at $data\n"); exit(2); }
$tmp = sys_get_temp_dir() . '/shopmargin-' . getmypid();
@mkdir($tmp . '/site/shop', 0777, true);
exec('cp -r ' . escapeshellarg($repo . '/demo-lib') . ' ' . escapeshellarg($tmp . '/site/'));
exec('cp -r ' . escapeshellarg($data) . ' ' . escapeshellarg($tmp . '/site/shop/data'));
@mkdir($tmp . '/site/demo-data', 0777, true);
// speed only (temp copy): settings and data files don't change during the check, so read them once
$f = $tmp . '/site/demo-lib/shop.php'; $src = (string) file_get_contents($f);
$src = str_replace("function shop_cfg(): array {\n", "function shop_cfg(): array {\n    static \$memo = null; if (\$memo !== null) return \$memo; return \$memo = shop_cfg_real();\n}\nfunction shop_cfg_real(): array {\n", $src, $n1);
file_put_contents($f, $src);
$f = $tmp . '/site/demo-lib/shop_more.php'; $src = (string) file_get_contents($f);
$src = str_replace("function shop_read_json(string \$name): ?array {\n", "function shop_read_json(string \$name): ?array {\n    static \$memo = []; if (array_key_exists(\$name, \$memo)) return \$memo[\$name]; return \$memo[\$name] = shop_read_json_real(\$name);\n}\nfunction shop_read_json_real(string \$name): ?array {\n", $src, $n2);
file_put_contents($f, $src);
if (!$n1 || !$n2) { fwrite(STDERR, "could not add the read-once cache\n"); exit(2); }
define('SMR_DEMO', 1);
require $tmp . '/site/demo-lib/shop.php';
date_default_timezone_set('Europe/London');
$now = strtotime(getenv('SHOP_MC_NOW') ?: '2026-11-30 10:00:00');   // SHOP_MC_NOW='2026-11-30 13:00' etc. to check other times of day (cut-offs move arrival dates)
$cfg = shop_cfg(); $M = $cfg['markup']; $rules = $cfg['delivery'];
$card = function (float $p) use ($M) { return (float) $M['cardFixed'] + (float) $M['cardPct'] / 100 * $p; };
$ix = shop_read_json('index.json');
$rows = []; $cells = []; $stat = ['products' => 0, 'specs' => 0, 'held_specs' => 0, 'entries' => 0, 'quotes' => 0, 'skipped_products' => [], 'no_options' => [], 'hidden_lines' => 0];
$unknownSup = [];
foreach ($ix['products'] as $P) {
    $id = $P['id'];
    if (!empty($P['hold']) || !empty($P['soon'])) { $stat['skipped_products'][] = $id . ' (on hold)'; continue; }
    if (!empty($P['base']) && $P['base'] !== $id) continue;   // listings (A5 Flyers…) = their base product with options fixed: checked through the base
    $p = shop_product($id); $noQuote = false;
    if (!$p && !empty($P['f'])) { $raw = (shop_read_json($P['f']) ?: [])[$id] ?? null; if (is_array($raw) && isset($raw['opts']) && !$raw['opts'] && !empty($raw['prices'])) { $p = $raw; $noQuote = true; $stat['no_options'][] = $id; } }
    if (!$p) { $stat['skipped_products'][] = $id . ' (no data)'; continue; }
    $stat['products']++; if (getenv('SHOP_MC_VERBOSE')) fwrite(STDERR, $id . ' ' . round(microtime(true) - $_SERVER['REQUEST_TIME_FLOAT']) . "s\n");
    $prices = $p['prices'];
    foreach ((array) ($p['chunks']['files'] ?? []) as $f) { $part = shop_read_json($f) ?: []; if (isset($part['prices']) && is_array($part['prices'])) $part = $part['prices']; $prices = $part + $prices; }
    foreach ($prices as $key => $byQ) {
        if (!is_array($byQ)) continue;
        $vals = $p['opts'] ? explode('|', (string) $key) : []; if (count($vals) !== count($p['opts'])) continue;
        $sel = $p['opts'] ? array_combine($p['opts'], $vals) : [];
        if (function_exists('shop_strip_hidden')) { $n0 = 0; foreach ($byQ as $es) $n0 += is_array($es) ? count($es) : 0; $byQ = shop_strip_hidden($byQ); $n1 = 0; foreach ($byQ as $es) $n1 += count($es); $stat['hidden_lines'] += $n0 - $n1; if (!$byQ) continue; }
        if (shop_opt_held([$id], $sel)) { $stat['held_specs']++; continue; }
        $stat['specs']++;
        $lad = shop_ladder($byQ, $cfg);
        $dates = [];
        foreach ($byQ as $q => $es) foreach ($es as $i => $e) {
            $stat['entries']++;
            $s = (string) $e[2]; if (!isset($rules[$s])) $unknownSup[$s] = 1;
            $c = (float) $e[1]; $del = shop_line_fee($s, $c, $rules);
            [$p6, $p7] = $lad[$q][$i] ?? [intdiv(shop_sell($c + $del, $M), 100), intdiv(shop_sell($c + $del, $M), 100)];
            $price = (float) $p6;
            $profit = $price - $c - $del - $card($price);
            $tc = $c + $del + $card($price);
            $ruleMin = $p6 < $p7 ? max(3.0, min(6.0, 0.3 * ($c + $del))) : shop_target_profit($tc, $M) - (float) $M['maxDown'];
            $w = shop_when($e, $now); $dates[$w['key']] = 1;
            $r = ['pid' => $id, 'spec' => $key, 'qty' => (int) $q, 'sup' => $s, 'price_id' => (string) $e[3], 'days' => (int) $e[0], 'arrive' => $w['key'],
                'cost' => round($c, 2), 'delivery' => $del, 'price' => $price, 'normal' => (float) $p7, 'card' => round($card($price), 2),
                'profit' => round($profit, 2), 'pct' => round(100 * $profit / max(0.01, $c + $del), 1), 'rule_min' => round($ruleMin, 2), 'laddered' => $p6 < $p7, 'flags' => []];
            if ($profit < 0) $r['flags'][] = 'LOSS';
            if ($profit < $ruleMin - 0.01) $r['flags'][] = 'BELOW_RULE';
            if ($profit < 5 - 0.005) $r['flags'][] = 'UNDER_5';
            if ((float) ($rules[$s]['fee'] ?? 0) > 0 && $del == 0.0 && !(!empty($rules[$s]['freeOverExVat']) || !empty($rules[$s]['freeOverIncVat']))) $r['flags'][] = 'NO_DELIVERY';
            // bundle price (rides with another item from the same once-per-order supplier: no delivery of its own)
            if (!empty($rules[$s]['bundle'])) {
                $pub = shop_pub_entry($e, $cfg, $lad[$q][$i] ?? null);
                $bp = (float) $pub[5]; $bprof = $bp - $c - $card($bp);
                $r['bundle_price'] = $bp; $r['bundle_profit'] = round($bprof, 2);
                if ($bprof < 0) $r['flags'][] = 'BUNDLE_LOSS';
                elseif ($bprof < max(3.0, min(6.0, 0.3 * $c)) - 0.01) $r['flags'][] = 'BUNDLE_BELOW_RULE';
            }
            $rows[] = $r;
        }
        // the real server quote for every quantity × arrival date the page can show, plus the cells for the page check
        $ent = ['pid' => $id, 'spec' => $key, 'byQ' => [], 'quotes' => []];
        foreach ($byQ as $q => $es) foreach ($es as $i => $e) { $w = shop_when($e, $now); $ent['byQ'][$q][] = [$e[0], $e[1], $e[2], $e[3], $e[4], $w['key'], $w['deadline']]; }
        $dk = array_keys($dates); sort($dk);
        if ($noQuote) { $cells[] = $ent; continue; }   // shop_product() refuses products with no options: the server can't quote them at all
        foreach ($byQ as $q => $es) foreach ($dk as $d) {
            $has = false; foreach ($es as $e) if (shop_when($e, $now)['key'] <= $d) $has = true;
            if (!$has) continue;
            try {
                $Q = shop_quote([['pid' => $id, 'sel' => $sel, 'qty' => (int) $q, 'days' => $d]], '', $now); $L = $Q['lines'][0];
                $stat['quotes']++;
                $sell = $L['sell'] / 100; $cc = $L['cost'] / 100; $dd = $L['delivery_cost'] / 100; $prof = $sell - $cc - $dd - $card($sell);
                $exp = shop_line_fee($L['supplier'], $cc, $rules);
                $ent['quotes'][] = ['q' => (int) $q, 'd' => $d, 'sell' => $sell, 'sup' => $L['supplier'], 'cost' => $cc, 'del' => $dd, 'profit' => round($prof, 2), 'del_ok' => abs($dd - $exp) < 0.005];
            } catch (Throwable $x) { $ent['quotes'][] = ['q' => (int) $q, 'd' => $d, 'err' => $x->getMessage()]; }
        }
        $cells[] = $ent;
    }
}
/* basket checks: two items from a once-per-order supplier / threshold crossing (one per product that has such a supplier) */
$baskets = [];
foreach (['BP', 'EE'] as $S) {
    $seen = [];
    foreach ($rows as $r) {
        if ($r['sup'] !== $S || isset($seen[$r['pid']])) continue; $seen[$r['pid']] = 1;
        $sp = shop_product($r['pid']); if (!$sp) continue; $sel = array_combine($sp['opts'], explode('|', $r['spec']));
        {
            try {
                $Q = shop_quote([['pid' => $r['pid'], 'sel' => $sel, 'qty' => $r['qty'], 'days' => $r['arrive']], ['pid' => $r['pid'], 'sel' => $sel, 'qty' => $r['qty'], 'days' => $r['arrive']]], '', $now);
                $prof = $Q['items'] / 100 - $Q['cost'] / 100 - $Q['sup_delivery'] / 100; foreach ($Q['lines'] as $L) $prof -= $card($L['sell'] / 100);
                $baskets[] = ['sup' => $S, 'pid' => $r['pid'], 'spec' => $r['spec'], 'qty' => $r['qty'], 'items' => $Q['items'] / 100, 'cost' => $Q['cost'] / 100, 'del' => $Q['sup_delivery'] / 100,
                    'profit' => round($prof, 2), 'lines' => array_map(function ($L) { return [$L['supplier'], $L['sell'] / 100, $L['cost'] / 100, $L['delivery_cost'] / 100]; }, $Q['lines'])];
            } catch (Throwable $x) {}
        }
        if (count($seen) >= 40) break;
    }
}
exec('rm -rf ' . escapeshellarg($tmp));
$flagged = array_values(array_filter($rows, function ($r) { return $r['flags']; }));
$qerr = 0; $qdel = 0; $qneg = 0; foreach ($cells as $c) foreach ($c['quotes'] as $q) { if (isset($q['err'])) $qerr++; elseif (!$q['del_ok']) $qdel++; elseif ($q['profit'] < 0) $qneg++; }
$cnt = []; foreach ($flagged as $r) foreach ($r['flags'] as $f) $cnt[$f] = ($cnt[$f] ?? 0) + 1;
file_put_contents($outF, json_encode(['stat' => $stat, 'unknown_suppliers' => array_keys($unknownSup), 'rules' => $rules, 'markup' => $M, 'rows' => $rows, 'cells' => $cells, 'baskets' => $baskets], JSON_UNESCAPED_SLASHES));
echo "products {$stat['products']}, specs {$stat['specs']} (on-hold specs skipped {$stat['held_specs']}), entries {$stat['entries']}, server quotes {$stat['quotes']}\n";
echo "products with no options (the server can't quote them): " . implode(', ', $stat['no_options']) . "\n";
echo "price lines hidden (hidePid) skipped: {$stat['hidden_lines']}\n";
echo "skipped: " . implode(', ', $stat['skipped_products']) . "\n";
echo "unknown supplier codes: " . (implode(', ', array_keys($unknownSup)) ?: 'none') . "\n";
echo "entries flagged " . count($flagged) . ": " . json_encode($cnt) . "\n";
echo "server quotes: errors $qerr, delivery not as expected $qdel, loss $qneg\n";
$bneg = array_filter($baskets, function ($b) { return $b['profit'] < 0; });
echo "two-item baskets (BP/EE) checked " . count($baskets) . ", at a loss " . count($bneg) . "\n";
echo "written $outF\n";
exit(count(array_filter($rows, function ($r) { return array_intersect($r['flags'], ['LOSS', 'BELOW_RULE', 'NO_DELIVERY', 'BUNDLE_LOSS']); })) || $qerr || $qdel ? 1 : 0);

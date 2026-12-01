<?php
/* Print shop, part 2: pricing model, protected price data, saved quotes, customer problem reports.
   Loaded at the end of demo-lib/shop.php. */
if (!defined('SMR_DEMO')) { http_response_code(404); exit; }

/* ---------------- pricing model (owner, 30 Nov 2026; project doc claude/print-shop-pricing-model.md) ----------------
   cost = what SMR pays for one basket line (supplier price inc VAT + the delivery it carries).
   Profit per line = max(min, base + banded % of cost). The card fee (cardPct % + cardFixed) is covered.
   Price = nearest whole pound ending in one of `ends`; rounded down only if the profit after the card fee stays at or above the
   floor (owner, 1 Dec: max(min, 20% of cost; 15% where cost is over £300) = shop_floor_profit()), else up. maxDown is no longer used.
   Same maths as priceFor() in shop/app.js (checked by .github/tools/shop_test.php). */
const SHOP_PRICING = ['type' => 'model', 'min' => 5, 'base' => 0, 'bands' => [[300, 20], [1000000000, 15]], 'ends' => [5, 9], 'maxDown' => 2, 'cardPct' => 1.5, 'cardFixed' => 0.2];

function shop_model_ok($m): bool {
    if (!is_array($m) || ($m['type'] ?? '') !== 'model') return false;
    foreach (['min', 'base', 'maxDown', 'cardPct', 'cardFixed'] as $k) if (!isset($m[$k]) || !is_numeric($m[$k]) || $m[$k] < 0) return false;
    if ((float) $m['cardPct'] >= 20 || empty($m['bands']) || !is_array($m['bands']) || empty($m['ends']) || !is_array($m['ends'])) return false;
    $lo = 0;
    foreach ($m['bands'] as $b) { if (!is_array($b) || count($b) !== 2 || (float) $b[0] <= $lo || (float) $b[1] < 0 || (float) $b[1] > 300) return false; $lo = (float) $b[0]; }
    foreach ($m['ends'] as $e) if (!is_numeric($e) || $e < 0 || $e > 9) return false;
    return (float) $m['min'] > 0 || (float) $m['base'] > 0;
}
/* clean up a model coming from the settings form */
function shop_model_clean(array $in): ?array {
    $bands = [];
    foreach ((array) ($in['bands'] ?? []) as $b) { if (!is_array($b) || count($b) < 2) continue; $hi = (float) $b[0]; if ($hi <= 0) $hi = 1000000000; $bands[] = [$hi >= 1e8 ? 1000000000 : round($hi, 2), round((float) $b[1], 3)]; }
    usort($bands, function ($a, $b) { return $a[0] <=> $b[0]; });
    $ends = array_values(array_unique(array_map('intval', array_filter((array) ($in['ends'] ?? []), 'is_numeric')))); sort($ends);
    $m = ['type' => 'model', 'min' => round((float) ($in['min'] ?? 0), 2), 'base' => round((float) ($in['base'] ?? 0), 2), 'bands' => $bands, 'ends' => $ends,
        'maxDown' => round((float) ($in['maxDown'] ?? 0), 2), 'cardPct' => round((float) ($in['cardPct'] ?? 0), 3), 'cardFixed' => round((float) ($in['cardFixed'] ?? 0), 2)];
    if ($bands) $m['bands'][count($bands) - 1][0] = 1000000000;   // the last band always runs on
    return shop_model_ok($m) ? $m : null;
}
function shop_r2(float $x): float { return floor($x * 100 + 0.5) / 100; }   // same as Math.round(x * 100) / 100
function shop_target_profit(float $c, array $M): float {
    $t = (float) $M['base']; $lo = 0.0;
    foreach ($M['bands'] as [$hi, $pct]) { $hi = (float) $hi; if ($c > $lo) $t += (min($c, $hi) - $lo) * (float) $pct / 100; $lo = $hi; }
    return max((float) $M['min'], $t);
}
/* the minimum profit after the card fee (owner, 1 Dec): max(£min, cost × the band rate the cost falls in: 20%, or 15% over £300) */
function shop_floor_profit(float $cost, array $M): float {
    $pct = 0.0; foreach ((array) ($M['bands'] ?? []) as [$hi, $p]) { $pct = (float) $p; if ($cost <= (float) $hi) break; }
    return max((float) ($M['min'] ?? 0), $cost * $pct / 100);   // (a non-model markup has no floor)
}
function shop_after_fee(float $price, float $cost, array $M): float { return $price - $cost - (float) ($M['cardFixed'] ?? 0) - (float) ($M['cardPct'] ?? 0) / 100 * $price; }
function shop_round_price(float $R, array $M, ?callable $downOk = null): int {
    $ends = array_map('intval', $M['ends'] ?: [5, 9]);
    $ok = function (int $n) use ($ends) { return in_array((($n % 10) + 10) % 10, $ends, true); };
    $r = shop_r2($R);
    $up = (int) ceil($r - 1e-9); while (!$ok($up)) $up++;
    $dn = (int) floor($r + 1e-9); while (!$ok($dn)) $dn--;
    if ($up - $r < 1e-9) return $up;
    return ($r - $dn) <= ($up - $r) + 1e-9 && $downOk && $downOk($dn) ? $dn : $up;   // down only when the floor still holds
}
// $c already includes the card fee (the project doc's examples): down only if the profit over $c stays at the floor
function shop_price_total(float $c, array $M): int { return shop_round_price($c + shop_target_profit($c, $M), $M, function ($dn) use ($c, $M) { return $dn - $c >= shop_floor_profit($c, $M) - 1e-9; }); }
function shop_price_for(float $cost, array $M): int {   // whole pounds
    $fee = (float) $M['cardFixed'];
    for ($k = 0; $k < 5; $k++) { $c = $cost + $fee; $fee = (float) $M['cardFixed'] + (float) $M['cardPct'] / 100 * ($c + shop_target_profit($c, $M)); }
    $c = shop_r2($cost + $fee);
    return shop_round_price($c + shop_target_profit($c, $M), $M, function ($dn) use ($cost, $M) { return shop_after_fee($dn, $cost, $M) >= shop_floor_profit($cost, $M) - 1e-9; });
}
/* the examples table for SMR Admin (cost here = SMR's total cost, card fee included, as in the project doc) */
function shop_price_examples(array $M): array {
    $o = [];
    foreach ([20, 40, 60, 80, 100, 150, 200, 300, 500, 1000] as $c) { $p = shop_price_total($c, $M); $o[] = ['cost' => $c, 'target' => round(shop_target_profit($c, $M), 2), 'price' => $p, 'profit' => round($p - $c, 2)]; }
    return $o;
}

/* ---------------- price data files ----------------
   On the live site the data files are stored as <name>.php that start with "<?php exit; ?>": PHP refuses to show them and the
   web server never hands out the raw JSON (SiteGround's nginx serves .json files directly, ignoring .htaccess). Only this file reads them. */
function shop_data_file(string $name): string {
    if (!preg_match('/^[a-z0-9][a-z0-9._-]*\.json$/', $name)) return '';
    if (is_file(SHOP_DATA . '/' . $name . '.php')) return SHOP_DATA . '/' . $name . '.php';
    return is_file(SHOP_DATA . '/' . $name) ? SHOP_DATA . '/' . $name : '';
}
function shop_read_json(string $name): ?array {
    $f = shop_data_file($name); if ($f === '') return null;
    $s = (string) file_get_contents($f);
    if (substr($f, -4) === '.php') { $nl = strpos($s, "\n"); $s = $nl === false ? '' : substr($s, $nl + 1); }
    $j = json_decode($s, true);
    return is_array($j) ? $j : null;
}

/* Where to place an order line (SMR Admin only, never sent to customers): the supplier's product page for that price ID,
   deep-linked with the options, quantity and turnaround where the supplier's URL takes them (instantprint), the spec in
   the supplier's own words and its turnaround name. Built by the shop work folder's sup_links.py into shop/data/sup/
   (<n>.json.php = base64 of gzipped JSON chunks of sorted price IDs; index.json.php lists each chunk's first ID). */
function shop_sup_link(string $priceId, int $qty = 0): array {
    static $ix = null, $ch = [];
    $none = ['supplier_url' => '', 'supplier_spec' => '', 'supplier_turn' => '', 'supplier_deep' => false];
    if ($ix === null) { $s = is_file(SHOP_DATA . '/sup/index.json.php') ? (string) file_get_contents(SHOP_DATA . '/sup/index.json.php') : ''; $nl = strpos($s, "\n"); $j = $nl === false ? null : json_decode(substr($s, $nl + 1), true); $ix = (array) ($j['first'] ?? []); }
    if ($priceId === '' || !$ix) return $none;
    $lo = 0; $hi = count($ix) - 1; $n = -1;
    while ($lo <= $hi) { $m = ($lo + $hi) >> 1; if (strcmp($ix[$m], $priceId) <= 0) { $n = $m; $lo = $m + 1; } else $hi = $m - 1; }
    if ($n < 0) return $none;
    if (!isset($ch[$n])) {
        $f = SHOP_DATA . '/sup/' . $n . '.json.php'; $c = null;
        if (is_file($f)) { $s = (string) file_get_contents($f); $nl = strpos($s, "\n"); $z = $nl === false ? false : base64_decode(substr($s, $nl + 1), true); $g = $z === false ? false : @gzdecode($z); $c = $g === false ? null : json_decode($g, true); }
        $ch[$n] = is_array($c) ? $c : [];
    }
    $c = $ch[$n]; $e = $c['m'][$priceId] ?? null;
    if (!is_array($e)) return $none;
    $u = (string) ($c['u'][$e[0]] ?? ''); $deep = isset($e[3]);
    if ($deep) $u .= (strpos($u, '?') === false ? '?' : '&') . (string) ($c['q'][$e[3]] ?? '');
    return ['supplier_url' => preg_match('~^https://~', $u) ? $u : '', 'supplier_spec' => (string) ($c['s'][$e[1]] ?? ''), 'supplier_turn' => (string) ($c['t'][$e[2]] ?? ''), 'supplier_deep' => $deep];
}
/* Supplier codes are never shown to customers: each supplier gets an anonymous tag. */
function shop_pub_tag(string $s): string { $i = array_search($s, array_keys(SHOP_SUPPLIERS), true); return 's' . ($i === false ? 0 : $i + 1); }
/* What the page is told about delivery: tags only, no names or fees (prices already carry them). */
function shop_pub_rules(array $rules): array {
    $o = [];
    foreach (array_keys(SHOP_SUPPLIERS) as $s) { $r = $rules[$s] ?? []; $o[shop_pub_tag($s)] = ['fee' => 0, 'bundle' => !empty($r['bundle']), 'together' => !empty($r['together']), 'sameTurn' => false]; }
    return $o;
}
/* Quantity ladder (owner, 30 Nov 2026): within each delivery speed, each bigger quantity costs clearly more than the one below,
   so every quantity is a real choice and the bigger ones still earn. Step = about 40% of the price below for double the quantity
   (scaled to the jump: 25→50 = +40%, 100→110 = +4%), never under £3 or over £10, then up to the next price ending in 5/9.
   A quantity is never raised more than max(£5, 15%) above its normal price. The smallest quantity alone may be LOWERED so the
   second one can stay at its normal price (down to 30% of cost profit after the card fee, at most £6, at least £3).
   Same as ladder() in shop/app.js. Returns [qty][index] => [ladder price, normal price] in whole pounds. */
function shop_ends_ok(int $n, array $m): bool { return in_array((($n % 10) + 10) % 10, array_map('intval', $m['ends'] ?? [5, 9]), true); }
function shop_floor_price(float $cost, array $m): int {   // the lowest price ending in 5/9 that still makes the floor (owner, 1 Dec)
    $min = shop_model_ok($m) ? shop_floor_profit($cost, $m) : max(3.0, min(6.0, 0.3 * $cost));
    for ($n = max(1, (int) floor($cost)); $n < $cost + 100000; $n++)
        if (shop_ends_ok($n, $m) && $n - (float) ($m['cardFixed'] ?? 0) - (float) ($m['cardPct'] ?? 0) / 100 * $n - $cost >= $min - 1e-9) return $n;
    return PHP_INT_MAX;
}
function shop_up59(int $n, array $m): int { while (!shop_ends_ok($n, $m)) $n++; return $n; }
function shop_dn59(int $n, array $m): int { while ($n > 0 && !shop_ends_ok($n, $m)) $n--; return $n; }
function shop_lstep(int $below, float $qa, float $qb): float { return max(3.0, min(10.0, 0.4 * $below * ($qb / max(1.0, $qa) - 1))); }
function shop_ladder(array $byQ, array $c, array $ov = []): array {
    $m = $c['markup']; if (!shop_markup_ok($m) || ($m['type'] ?? '') !== 'model') return [];
    $rules = $c['delivery']; $info = []; $days = [];
    foreach ($byQ as $q => $es) { if (!is_array($es)) continue; foreach ($es as $i => $e) {
        $cost = (float) $e[1] + shop_line_fee((string) $e[2], (float) $e[1], $rules);
        $info[$q][$i] = [(int) $e[0], $cost, intdiv(shop_sell($cost, $m), 100)]; $days[(int) $e[0]] = 1; } }
    $qs = array_keys($info); usort($qs, function ($a, $b) { return (int) $a - (int) $b; });
    $out = [];
    foreach ($info as $q => $l) foreach ($l as $i => $x) $out[$q][$i] = [$x[2], $x[2]];
    foreach (array_keys($days) as $d) {
        $base = []; $bc = [];
        foreach ($qs as $q) foreach ($info[$q] as $x) if ($x[0] === $d && (!isset($base[$q]) || $x[2] < $base[$q])) { $base[$q] = $x[2]; $bc[$q] = $x[1]; }
        $lq = array_keys($base); if (!$lq) continue;
        $L = [$lq[0] => $base[$lq[0]]];
        if (isset($lq[1])) { $want = shop_dn59((int) floor($base[$lq[1]] - shop_lstep($base[$lq[0]], (float) $lq[0], (float) $lq[1])), $m); if ($want < $base[$lq[0]]) $L[$lq[0]] = max($want, min($base[$lq[0]], shop_floor_price($bc[$lq[0]], $m))); }
        for ($k = 1; $k < count($lq); $k++) {
            $q = $lq[$k]; $pq = $lq[$k - 1]; $nb = $base[$q];
            $t = shop_up59((int) ceil($L[$pq] + shop_lstep($L[$pq], (float) $pq, (float) $q) - 1e-9), $m);
            $cap = shop_dn59((int) floor($nb + max(5.0, 0.15 * $nb)), $m);
            $L[$q] = max($nb, min($t, $cap));
        }
        foreach ($L as $q => $lp) foreach ($info[$q] as $i => $x) if ($x[0] === $d)
            $out[$q][$i] = [$lp < $x[2] ? max($lp, shop_floor_price($x[1], $m)) : max($lp, $x[2]), $x[2]];
    }
    // speed premium (owner 1 Dec, lanyards): a faster We Print Lanyards speed always costs the customer more than a slower one at the
    // same quantity; where rounding makes them equal, the faster one goes up to the next price ending in 5 or 9. Same as ladder() in app.js.
    foreach ($info as $q => $l) {
        uasort($l, function ($a, $b) { return $b[0] - $a[0]; });   // slowest first
        $top = null;
        foreach ($l as $i => $x) { if ((string) ($byQ[$q][$i][2] ?? '') !== 'WPL') continue;
            if ($top !== null && $x[0] < $top[0] && $out[$q][$i][0] <= $top[1]) $out[$q][$i][0] = shop_up59($top[1] + 1, $m);
            if ($top === null || $x[0] < $top[0]) $top = [$x[0], max($top[1] ?? 0, $out[$q][$i][0])]; else $top[1] = max($top[1], $out[$q][$i][0]); }
    }
    return $ov ? shop_owner_apply($info, $out, $ov, $m) : $out;
}
/* ---------------- owner-set prices (owner, 1 Dec) ----------------
   A table of {pid, sel (options that must match; a missing option = any), qty, price, ok_below}: SMR Admin → Print shop → Your own prices
   (shop settings 'owner_prices'; until he saves one, index.json "ownerPrices"). On the standard speed for that spec and quantity (the one
   with the lowest price) the price IS the owner's; faster speeds keep their normal price but never go under it. An owner price under the
   profit floor only applies once he has confirmed it (ok_below). Then the ladder is checked again so a bigger quantity is never cheaper
   in total than a smaller one on the same speed (raised to the next 5/9 above; listed in $GLOBALS['SHOP_OWNER_ADJ']).
   Each changed entry carries a third value 1 (owner price: no ladder-floor clamp). Same as ownerApply() in shop/app.js. */
function shop_owner_prices(): array {
    $c = shop_cfg();
    if (isset($c['owner_prices']) && is_array($c['owner_prices'])) return $c['owner_prices'];
    return (array) (shop_read_json('index.json')['ownerPrices'] ?? []);
}
function shop_owner_for(array $ids, array $sel): array {
    $o = [];
    foreach (shop_owner_prices() as $e) {
        if (!in_array((string) ($e['pid'] ?? ''), array_filter($ids), true)) continue;
        foreach ((array) ($e['sel'] ?? []) as $k => $v) if (($sel[$k] ?? null) !== $v) continue 2;
        $o[(int) $e['qty']] = ['p' => (int) $e['price'], 'ok' => !empty($e['ok_below'])];
    }
    return $o;
}
function shop_owner_apply(array $info, array $out, array $ov, array $m): array {
    $hit = false;
    foreach ($ov as $q => $o) {
        if (!isset($info[$q])) continue;
        $best = []; foreach ($info[$q] as $i => $x) if (!isset($best[$x[0]]) || $out[$q][$i][0] < $best[$x[0]]) $best[$x[0]] = $out[$q][$i][0];
        $std = null; foreach ($best as $d => $pr) if ($std === null || $pr < $best[$std] || ($pr === $best[$std] && $d > $std)) $std = $d;
        foreach ($info[$q] as $i => $x) {
            if (!$o['ok'] && shop_after_fee($o['p'], $x[1], $m) < shop_floor_profit($x[1], $m) - 1e-9) continue;   // below the floor: only once confirmed
            $out[$q][$i] = [$x[0] === $std ? $o['p'] : max($out[$q][$i][0], $o['p']), $out[$q][$i][1], 1]; $hit = true;
        }
    }
    if (!$hit) return $out;
    // the ladder again: on each speed, each bigger quantity costs more than the one below it
    $qs = array_keys($info); usort($qs, function ($a, $b) { return (int) $a - (int) $b; });
    $ds = []; foreach ($info as $l) foreach ($l as $x) $ds[$x[0]] = 1;
    foreach (array_keys($ds) as $d) { $prev = null; $pq = null;
        foreach ($qs as $q) { $mn = null; foreach ($info[$q] as $i => $x) if ($x[0] === $d) $mn = $mn === null ? $out[$q][$i][0] : min($mn, $out[$q][$i][0]);
            if ($mn === null) continue;
            if ($prev !== null && $mn <= $prev) { $to = shop_up59($prev + 1, $m);
                foreach ($info[$q] as $i => $x) if ($x[0] === $d && $out[$q][$i][0] < $to) { $out[$q][$i][0] = $to; $out[$q][$i][2] = 1; }
                $GLOBALS['SHOP_OWNER_ADJ'][] = "qty $q, $d working days: £$mn → £$to (above qty $pq at £$prev)"; $mn = $to; }
            $prev = $mn; $pq = $q; } }
    return $out;
}
/* One price entry, customer view: [days, price on its own, tag, '', cut-off, price when it rides with another line from the same supplier]. */
function shop_pub_entry(array $e, array $c, ?array $lad = null): array {
    $rules = $c['delivery']; $s = (string) $e[2]; $cost = (float) $e[1];
    $p1 = shop_sell($cost + shop_line_fee($s, $cost, $rules), $c['markup']) / 100;
    $p2 = !empty($rules[$s]['bundle']) ? shop_sell($cost, $c['markup']) / 100 : $p1;
    if ($lad) { $p2 += $lad[0] - $lad[1]; $p1 = $lad[0]; if ($lad[0] < $lad[1] && empty($lad[2])) $p2 = max($p2, (float) shop_floor_price($cost, $c['markup'])); }   // owner prices ([2]) aren't clamped   // quantity ladder: same change on the bundle price, never under the ladder floor on the item's own cost
    return [(int) $e[0], $p1, shop_pub_tag($s), '', (float) $e[4], $p2];
}
function shop_pub_prices(array $pr, array $c, array $ids = [], array $opts = []): array {
    $o = [];
    foreach ($pr as $key => $byQ) { if (!is_array($byQ)) continue; $byQ = shop_strip_hidden($byQ); if (!$byQ) continue;
        $lad = shop_ladder($byQ, $c, $ids && $opts ? shop_owner_for($ids, array_combine($opts, explode('|', (string) $key)) ?: []) : []);
        foreach ($byQ as $q => $es) { if (!is_array($es)) continue; $o[$key][$q] = []; foreach ($es as $i => $e) $o[$key][$q][] = shop_pub_entry($e, $c, $lad[$q][$i] ?? null); } }
    return $o;
}
function shop_pub_product(array $p, array $c): array {
    unset($p['src']);
    $p['prices'] = shop_pub_prices((array) ($p['prices'] ?? []), $c, [(string) ($p['id'] ?? ''), (string) ($p['base'] ?? '')], (array) ($p['opts'] ?? []));
    return $p;
}
/* The customer copy of one data file, cached until the file or the pricing changes. */
function shop_pub_json(string $name): ?string {
    $f = shop_data_file($name); if ($f === '') return null;
    $c = shop_cfg();
    $key = sha1($name . '|' . filemtime($f) . '|' . filesize($f) . '|' . json_encode($c['markup']) . '|' . json_encode($c['delivery']) . '|' . json_encode(shop_owner_prices()) . '|v6');
    $dir = private_dir() . '/shop/pub'; if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $cf = $dir . '/' . $key . '.json';
    if (is_file($cf)) return (string) file_get_contents($cf);
    $j = shop_read_json($name); if ($j === null) return null;
    if ($name === 'desc.json') {
        // product descriptions: plain text only, no prices or suppliers, served as written
    } elseif ($name === 'index.json') {
        // owner-only things never leave the server (verification 1 Dec): products on hold, the internal "why" notes and the
        // hidden supplier price IDs (the served prices are already stripped of them, and carry no price IDs at all)
        $j['products'] = array_values(array_filter($j['products'], function ($e) { return empty($e['hold']); }));
        foreach ($j['products'] as &$e) { if (isset($e['from'])) $e['from'] = shop_sell((float) $e['from'], $c['markup']) / 100; unset($e['src'], $e['why']); }
        unset($e, $j['hidePid'], $j['optHoldWhy'], $j['reviewNotes']);
    } elseif (strpos($name, 'c-') === 0) {
        foreach ($j as $id => $p) if (is_array($p)) $j[$id] = shop_pub_product($p, $c);
    } elseif (strpos($name, '--p') !== false) {
        $bp = shop_product((string) strstr($name, '--p', true)); $ids = [(string) strstr($name, '--p', true)]; $op = (array) ($bp['opts'] ?? []);
        $j = isset($j['prices']) ? ['prices' => shop_pub_prices($j['prices'], $c, $ids, $op)] : shop_pub_prices($j, $c, $ids, $op);
    } else $j = shop_pub_product($j, $c);
    $out = json_encode($j, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    foreach (glob($dir . '/*.json') ?: [] as $old) if (filemtime($old) < time() - 7 * 86400) @unlink($old);
    @file_put_contents($cf, $out);
    return $out;
}

/* ---------------- saved quotes (prices held for 7 days) ---------------- */
function shop_quotes_db(): PDO {
    static $done = false; $pdo = shop_db();
    if (!$done) { $done = true;
        $pdo->exec("CREATE TABLE IF NOT EXISTS shop_quotes (id INTEGER PRIMARY KEY, token TEXT UNIQUE, created INTEGER, until INTEGER, name TEXT DEFAULT '', email TEXT DEFAULT '', phone TEXT DEFAULT '',
            lines TEXT DEFAULT '[]', total INTEGER DEFAULT 0, cost INTEGER DEFAULT 0, lead_id INTEGER DEFAULT 0, order_id INTEGER DEFAULT 0, ip TEXT DEFAULT '')"); }
    return $pdo;
}
function shop_quote_save(array $in, int $now = 0): array {
    $now = $now ?: now();
    $name = mb_substr(trim((string) ($in['name'] ?? '')), 0, 80); $email = strtolower(mb_substr(trim((string) ($in['email'] ?? '')), 0, 160)); $phone = mb_substr(trim((string) ($in['phone'] ?? '')), 0, 30);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new RuntimeException('Please check your email address.');
    $lines = array_values(array_filter((array) ($in['lines'] ?? []), 'is_array'));
    $Q = shop_quote($lines, '', $now);
    $keep = array_map(function ($l) { return ['pid' => $l['pid'], 'name' => $l['name'], 'sel' => $l['sel'], 'qty' => $l['qty'], 'days' => $l['arrive'], 'price' => $l['sell'] / 100, 'sell' => $l['sell']]; }, $Q['lines']);
    $pdo = shop_quotes_db(); do { $tok = rand_token(12); } while ((int) $pdo->query('SELECT COUNT(*) FROM shop_quotes WHERE token = ' . $pdo->quote($tok))->fetchColumn());
    $pdo->prepare('INSERT INTO shop_quotes (token, created, until, name, email, phone, lines, total, cost, ip) VALUES (?,?,?,?,?,?,?,?,?,?)')
        ->execute([$tok, $now, $now + 7 * 86400, $name, $email, $phone, json_encode($keep), $Q['total'], $Q['cost'] + $Q['sup_delivery'], client_ip()]);
    $qid = (int) $pdo->lastInsertId();
    $url = shop_host() . '/shop/#/quote/' . $tok;
    $what = 'Saved quote ' . shop_money($Q['total']) . ': ' . implode(', ', array_map(function ($l) { return $l['name'] . ' × ' . number_format((int) $l['qty']); }, $Q['lines']));
    try { $lid = shop_lead(['name' => $name, 'email' => $email, 'phone' => $phone, 'what' => $what, 'push' => '🧾 Saved quote: ', 'next' => 'Follow up their saved quote', 'notes' => $what . "\nQuote link: " . $url . "\nPrices held until " . date('j M Y', $now + 7 * 86400) . '.']);
        $pdo->prepare('UPDATE shop_quotes SET lead_id = ? WHERE id = ?')->execute([$lid, $qid]); } catch (Throwable $e) {}
    $text = 'Hi' . ($name !== '' ? ' ' . explode(' ', $name)[0] : '') . ",\n\nHere's your print quote from SMR Graphics & Print. We'll hold these prices until " . date('l j F', $now + 7 * 86400) . ".\n\n"
        . implode("\n", array_map(function ($l) { return '• ' . $l['name'] . ' × ' . number_format((int) $l['qty']) . ': ' . shop_money($l['sell']); }, $Q['lines']))
        . "\n\nTotal: " . shop_money($Q['total']) . " with free UK delivery.\n\nOrder when you're ready: " . $url . "\n\nAny questions, just reply to this email.\n\nSummar\nSMR Graphics & Print\n" . shop_contact_line();
    $emailed = false;
    try { $emailed = shop_email(['email' => $email, 'first' => $name, 'id' => 0, 'no' => ''], 'Your print quote (prices held for 7 days)', $text); } catch (Throwable $e) {}
    return ['token' => $tok, 'url' => $url, 'total' => $Q['total'], 'emailed' => $emailed];
}
function shop_quote_get(string $tok): ?array {
    if (!preg_match('/^[A-Za-z0-9_-]{8,40}$/', $tok)) return null;
    $st = shop_quotes_db()->prepare('SELECT * FROM shop_quotes WHERE token = ?'); $st->execute([$tok]); $q = $st->fetch();
    return $q ?: null;
}
function shop_quote_public_row(array $q): array {
    return ['until' => (int) $q['until'] * 1000, 'total' => (int) $q['total'], 'lines' => json_decode($q['lines'], true) ?: [], 'live' => (int) $q['until'] > now()];
}
/* Held prices: a line that matches a live saved quote (same product, options and quantity) never costs more than quoted. */
function shop_quote_hold(array &$Q, string $tok): void {
    $q = $tok !== '' ? shop_quote_get($tok) : null;
    if (!$q || (int) $q['until'] < now()) return;
    $held = json_decode($q['lines'], true) ?: [];
    $items = 0;
    foreach ($Q['lines'] as &$l) {
        foreach ($held as $h) if ($h['pid'] === $l['pid'] && (int) $h['qty'] === (int) $l['qty'] && json_encode($h['sel']) === json_encode($l['sel']) && (int) $h['sell'] < (int) $l['sell']) { $l['sell'] = (int) $h['sell']; $l['held'] = true; break; }
        $items += $l['sell'];
    }
    unset($l);
    $Q['total'] += $items - $Q['items']; $Q['margin'] += $items - $Q['items']; $Q['items'] = $items; $Q['quote_token'] = $tok;
}

/* ---------------- customer problem reports ---------------- */
const SHOP_ISSUE_KINDS = ['damaged' => 'Damaged in delivery', 'print' => 'Print fault', 'wrong' => 'Wrong item or quantity', 'missing' => 'Items missing', 'late' => 'Late delivery', 'other' => 'Something else'];
/* photos each kind needs: [key, label, required] */
function shop_issue_slots(string $kind): array {
    if ($kind === 'late') return [];
    if ($kind === 'missing') return [['parcel', 'The parcel and its label', true], ['arrived', 'Everything that did arrive', true]];
    $s = [['whole', 'The whole item', true], ['close', 'A close-up of the problem', true]];
    if ($kind === 'damaged') $s[] = ['parcel', 'The parcel and its label', true];
    return $s;
}
function shop_issues_db(): PDO {
    static $done = false; $pdo = shop_db();
    if (!$done) { $done = true;
        $cols = array_column($pdo->query('PRAGMA table_info(shop_issues)')->fetchAll(), 'name');
        foreach (['by_customer' => 'INTEGER DEFAULT 0', 'qty' => 'INTEGER DEFAULT 0', 'still_have' => 'INTEGER DEFAULT 0', 'files' => "TEXT DEFAULT '[]'", 'sup_status' => "TEXT DEFAULT 'new'",
            'decision' => "TEXT DEFAULT ''", 'ip' => "TEXT DEFAULT ''", 'updated' => 'INTEGER DEFAULT 0'] as $k => $t) if (!in_array($k, $cols, true)) $pdo->exec("ALTER TABLE shop_issues ADD COLUMN $k $t");
        $pdo->exec("CREATE TABLE IF NOT EXISTS shop_issue_up (id TEXT PRIMARY KEY, created INTEGER, ip TEXT, path TEXT, name TEXT, mime TEXT, size INTEGER, sha TEXT, taken TEXT DEFAULT '', used INTEGER DEFAULT 0)"); }
    return $pdo;
}
function shop_issue_days(): int { return max(1, min(60, (int) (shop_cfg()['issue_days'] ?? 7))); }
/* can this line still be reported? returns '' or the reason it can't */
function shop_issue_open_why(array $o, array $l, int $now = 0): string {
    $now = $now ?: now();
    if (!in_array($o['status'], ['paid', 'done'], true)) return 'You can report a problem once your order is paid.';
    $arr = strtotime(($l['new_arrive'] ?: $l['arrive']) . ' 23:59:59') ?: 0;
    if ($arr && $now > $arr + shop_issue_days() * 86400) return 'Problems need reporting within ' . shop_issue_days() . ' days of delivery. Please message us and we\'ll still help where we can.';
    return '';
}
/* one photo for a report, sent raw (max 15 MB); kept exactly as sent, with its sha256 and the time the camera recorded */
function shop_issue_photo(string $data, string $name, string $taken = ''): array {
    if (strlen($data) < 2000) throw new RuntimeException('That photo didn’t come through. Please try again.');
    if (strlen($data) > 15 * 1048576) throw new RuntimeException('Each photo must be under 15 MB.');
    $tmp = tempnam(sys_get_temp_dir(), 'iss'); file_put_contents($tmp, $data);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmp) ?: '';
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/heic' => 'heic', 'image/heif' => 'heic'][$mime] ?? '';
    if ($ext === '') { @unlink($tmp); throw new RuntimeException('Please send photos as JPG, PNG, WEBP or HEIC.'); }
    $exif = '';
    if ($ext === 'jpg' && function_exists('exif_read_data')) { $x = @exif_read_data($tmp); $exif = (string) ($x['DateTimeOriginal'] ?? $x['DateTime'] ?? ''); }
    $id = rand_token(20); $dir = private_dir() . '/shop/iss-tmp'; if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $path = $dir . '/' . $id . '.' . $ext; rename($tmp, $path);
    $sha = hash_file('sha256', $path);
    shop_issues_db()->prepare('INSERT INTO shop_issue_up (id, created, ip, path, name, mime, size, sha, taken) VALUES (?,?,?,?,?,?,?,?,?)')
        ->execute([$id, now(), client_ip(), $path, mb_substr($name, 0, 120), $mime, strlen($data), $sha, mb_substr($exif !== '' ? 'camera: ' . $exif : ($taken !== '' ? 'file date: ' . $taken : ''), 0, 60)]);
    foreach (glob($dir . '/*') ?: [] as $f) if (filemtime($f) < time() - 2 * 86400) @unlink($f);
    return ['id' => $id, 'sha' => $sha];
}
function shop_issue_report(array $o, array $in, int $now = 0): int {
    $now = $now ?: now();
    $l = shop_line((int) ($in['line'] ?? 0));
    if (!$l || (int) $l['order_id'] !== (int) $o['id']) throw new RuntimeException('Please choose the item with the problem.');
    if (($why = shop_issue_open_why($o, $l, $now)) !== '') throw new RuntimeException($why);
    $kind = array_key_exists($in['kind'] ?? '', SHOP_ISSUE_KINDS) ? $in['kind'] : '';
    if ($kind === '') throw new RuntimeException('Please choose what went wrong.');
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 3000);
    if (mb_strlen($note) < 15) throw new RuntimeException('Please describe the problem in a sentence or two.');
    $qty = max(0, min((int) $l['qty'], (int) ($in['qty'] ?? 0)));
    if ($kind !== 'late' && $qty < 1) throw new RuntimeException('Please say how many items are affected.');
    if ($kind !== 'late' && empty($in['still_have'])) throw new RuntimeException('Please keep the items until this is sorted, and tick the box to say you have them.');
    $slots = shop_issue_slots($kind); $photos = (array) ($in['photos'] ?? []);
    $pdo = shop_issues_db(); $got = [];
    foreach ($photos as $p) {
        $st = $pdo->prepare('SELECT * FROM shop_issue_up WHERE id = ? AND used = 0'); $st->execute([(string) ($p['id'] ?? '')]); $u = $st->fetch();
        if ($u && is_file($u['path'])) $got[] = $u + ['slot' => preg_replace('/[^a-z]/', '', (string) ($p['slot'] ?? 'other'))];
    }
    foreach ($slots as [$k, $label, $req]) if ($req && !array_filter($got, function ($g) use ($k) { return $g['slot'] === $k; })) throw new RuntimeException('Please add a photo of ' . lcfirst($label) . '.');
    if ($slots && count($got) < 2) throw new RuntimeException('Please add at least 2 photos.');
    if (count($got) > 10) throw new RuntimeException('Please send no more than 10 photos.');
    $dir = private_dir() . '/shop/' . (int) $o['id']; if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $pdo->prepare('INSERT INTO shop_issues (order_id, line_id, at, kind, note, photos, by_customer, qty, still_have, files, sup_status, ip, updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([(int) $o['id'], (int) $l['id'], $now, $kind, $note, '[]', 1, $qty, (int) !empty($in['still_have']), '[]', 'new', client_ip(), $now]);
    $iid = (int) $pdo->lastInsertId(); $files = []; $names = [];
    foreach ($got as $n => $g) {
        $fn = 'report-' . $iid . '-' . ($n + 1) . '-' . $g['slot'] . '.' . pathinfo($g['path'], PATHINFO_EXTENSION);
        rename($g['path'], $dir . '/' . $fn);
        $pdo->prepare('UPDATE shop_issue_up SET used = 1, path = ? WHERE id = ?')->execute([$dir . '/' . $fn, $g['id']]);
        $files[] = ['f' => $fn, 'slot' => $g['slot'], 'name' => $g['name'], 'size' => (int) $g['size'], 'sha256' => $g['sha'], 'taken' => $g['taken'], 'mime' => $g['mime']]; $names[] = $fn;
    }
    $pdo->prepare('UPDATE shop_issues SET files = ?, photos = ? WHERE id = ?')->execute([json_encode($files), json_encode($names), $iid]);
    $pdo->prepare("UPDATE shop_lines SET status = 'issue', updated = ? WHERE id = ?")->execute([$now, (int) $l['id']]);
    shop_ev((int) $o['id'], 'Customer reported a problem (' . SHOP_ISSUE_KINDS[$kind] . ', ' . $qty . ' items, ' . count($files) . ' photos): ' . mb_substr($note, 0, 160), (int) $l['id'], 'customer');
    shop_push('⚠️ Problem reported: ' . $o['no'], SHOP_ISSUE_KINDS[$kind] . ' · ' . $l['name'] . ' · ' . count($files) . ' photos', 'shop-issue-' . $iid);
    return $iid;
}
const SHOP_ISSUE_ST = ['new' => 'New', 'sent' => 'Sent to supplier', 'reprint' => 'Reprint agreed', 'refund' => 'Refund agreed', 'rejected' => 'Supplier rejected it', 'closed' => 'Closed'];
function shop_issue_row(array $i): array {
    $o = shop_order((int) $i['order_id']); $l = $i['line_id'] ? shop_line((int) $i['line_id']) : null;
    $p = $l ? (json_decode($l['proof'], true) ?: []) : [];
    $sup = $l ? (SHOP_SUPPLIERS[$l['supplier']]['name'] ?? $l['supplier']) : '';
    $kind = SHOP_ISSUE_KINDS[$i['kind']] ?? ucfirst((string) $i['kind']);
    $first = $o ? $o['first'] : '';
    $supMsg = 'Hi,' . "\n\n" . 'We have a problem with our order ' . ($l && $l['sup_no'] !== '' ? $l['sup_no'] : '[your order number]') . ' (our ref ' . ($o['no'] ?? '') . ')' . ($l ? ': ' . $l['name'] . ' × ' . number_format((int) $l['qty']) . ' (' . $l['spec'] . ')' : '') . ".\n\n"
        . $kind . ($i['qty'] ? ', ' . (int) $i['qty'] . ' items affected' : '') . '. ' . trim((string) $i['note']) . "\n\n"
        . ((int) $i['still_have'] ? "The customer still has the items and can return them if you need them.\n\n" : '')
        . (json_decode($i['files'] ?: '[]', true) ? "Photos attached.\n\n" : '')
        . "Please let us know whether you can reprint or refund, and the new dispatch date.\n\nThanks,\nSummar\nSMR Graphics & Print\n" . shop_contact_line();
    $dec = (string) $i['decision'];
    $custMsg = ['reprint' => 'Hi ' . $first . ', thanks for your patience. Our printer has agreed to reprint your ' . ($l['name'] ?? 'order') . ' free of charge. We\'ll send you the new delivery date as soon as we have it.' . ($dec !== '' ? ' ' . $dec : '') . ' Summar, SMR Graphics & Print',
        'refund' => 'Hi ' . $first . ', thanks for your patience. Our printer has agreed a refund for your ' . ($l['name'] ?? 'order') . '. We\'ll process it to your card now; it usually shows within 5–10 working days.' . ($dec !== '' ? ' ' . $dec : '') . ' Summar, SMR Graphics & Print',
        'rejected' => 'Hi ' . $first . ', thanks for sending the photos. Our printer has checked them' . ($dec !== '' ? ': ' . $dec : '') . '. Under our terms, claims follow the printer\'s checks, so we can\'t offer a reprint or refund this time. If you\'d like to talk it through, just reply. Summar, SMR Graphics & Print',
        'sent' => 'Hi ' . $first . ', thanks for reporting this and for the photos. We\'ve sent everything to our printer to check, and we\'ll come back to you as soon as we hear (usually 1–2 working days). Summar, SMR Graphics & Print'];
    return ['id' => (int) $i['id'], 'order_id' => (int) $i['order_id'], 'no' => $o['no'] ?? '', 'customer' => $o ? trim($o['first'] . ' ' . $o['last']) : '', 'email' => $o['email'] ?? '', 'phone' => $o['phone'] ?? '',
        'line' => $l ? ['id' => (int) $l['id'], 'name' => $l['name'], 'qty' => (int) $l['qty'], 'spec' => $l['spec'], 'supplier' => $sup, 'sup_no' => $l['sup_no'], 'arrive' => $l['new_arrive'] ?: $l['arrive']] : null,
        'proof' => $p ? ['status' => $p['status'] ?? '', 'by' => $p['by'] ?? '', 'at' => $p['at'] ?? '', 'statement' => $p['statement'] ?? '', 'files_sha256' => $p['files_sha256'] ?? [], 'checks' => $p['checks'] ?? []] : null,
        'at' => (int) $i['at'], 'kind' => $i['kind'], 'kind_label' => $kind, 'note' => $i['note'], 'qty' => (int) $i['qty'], 'still_have' => (int) $i['still_have'], 'by_customer' => (int) $i['by_customer'],
        'files' => json_decode($i['files'] ?: '[]', true) ?: array_map(function ($f) { return ['f' => $f, 'slot' => 'photo']; }, json_decode($i['photos'] ?: '[]', true) ?: []),
        'status' => $i['status'], 'sup_status' => $i['sup_status'] ?: 'new', 'sup_status_label' => SHOP_ISSUE_ST[$i['sup_status'] ?: 'new'] ?? '', 'decision' => $dec, 'outcome' => $i['outcome'],
        'supplier_msg' => $supMsg, 'customer_msgs' => $custMsg];
}
/* ZIP of every photo + a summary page, to send to the supplier */
function shop_issue_pack(int $iid): string {
    $st = shop_issues_db()->prepare('SELECT * FROM shop_issues WHERE id = ?'); $st->execute([$iid]); $i = $st->fetch();
    if (!$i) throw new RuntimeException('Not found');
    $r = shop_issue_row($i); $dir = private_dir() . '/shop/' . (int) $i['order_id'];
    $zf = tempnam(sys_get_temp_dir(), 'pack'); $z = new ZipArchive(); $z->open($zf, ZipArchive::OVERWRITE);
    $e = function ($s) { return htmlspecialchars((string) $s, ENT_QUOTES); };
    $rows = '';
    foreach ($r['files'] as $f) { $p = $dir . '/' . basename($f['f']); if (!is_file($p)) continue; $z->addFile($p, 'photos/' . basename($f['f']));
        $rows .= '<tr><td>' . $e($f['f']) . '</td><td>' . $e($f['slot']) . '</td><td>' . $e($f['taken'] ?? '') . '</td><td style="font:11px monospace">' . $e($f['sha256'] ?? hash_file('sha256', $p)) . '</td></tr>'; }
    $l = $r['line'] ?: []; $pr = $r['proof'] ?: [];
    $html = '<!doctype html><meta charset="utf-8"><title>Problem report ' . $e($r['no']) . '</title><style>body{font:14px/1.5 Arial;margin:30px;color:#111}td,th{border:1px solid #ccc;padding:5px 8px;text-align:left;vertical-align:top}table{border-collapse:collapse;margin:8px 0 18px}h1{font-size:20px}</style>'
        . '<h1>Problem report · ' . $e($r['no']) . '</h1><table><tr><th>Reported</th><td>' . date('j M Y H:i', $r['at']) . '</td></tr><tr><th>Item</th><td>' . $e(($l['name'] ?? '') . ' × ' . ($l['qty'] ?? '')) . '<br>' . $e($l['spec'] ?? '') . '</td></tr>'
        . '<tr><th>Supplier order</th><td>' . $e($l['supplier'] ?? '') . ' ' . $e($l['sup_no'] ?? '') . '</td></tr><tr><th>Due</th><td>' . $e($l['arrive'] ?? '') . '</td></tr><tr><th>Problem</th><td>' . $e($r['kind_label']) . ($r['qty'] ? ' · ' . $r['qty'] . ' items affected' : '') . '</td></tr>'
        . '<tr><th>Customer says</th><td>' . nl2br($e($r['note'])) . '</td></tr><tr><th>Still has the items</th><td>' . ($r['still_have'] ? 'Yes' : 'No') . '</td></tr></table>'
        . '<h2 style="font-size:16px">Proof the customer approved</h2><table><tr><th>Status</th><td>' . $e($pr['status'] ?? 'none') . '</td></tr><tr><th>Signed by</th><td>' . $e($pr['by'] ?? '') . ' · ' . $e($pr['at'] ?? '') . '</td></tr><tr><th>Artwork sha256</th><td style="font:11px monospace">' . $e(implode(', ', (array) ($pr['files_sha256'] ?? []))) . '</td></tr><tr><th>Statement</th><td>' . $e($pr['statement'] ?? '') . '</td></tr></table>'
        . '<h2 style="font-size:16px">Photos</h2><table><tr><th>File</th><th>Shows</th><th>Taken</th><th>sha256</th></tr>' . $rows . '</table>';
    $z->addFromString('summary.html', $html);
    $z->close();
    return $zf;
}

/* ---------------- line names (owner 30 Nov) ----------------
   Saved quotes and order lines name the category and the listing, e.g. "Flyers & leaflets: A5 Flyers", not the base product
   ("Flyers & Leaflets"). The basket sends the base product id + options; the listing is the one whose fixed options match. */
function shop_line_label(string $pid, array $sel): string {
    static $ix = null;
    if ($ix === null) { $ix = []; foreach ((shop_read_json('index.json')['products'] ?? []) as $e) $ix[] = $e; }
    $own = null; $best = null; $bn = -1;
    foreach ($ix as $e) {
        if (($e['id'] ?? '') === $pid) $own = $e;
        if (($e['base'] ?? '') !== $pid || !is_array($e['fix'] ?? null) || ($e['id'] ?? '') === $pid) continue;
        $okk = true; foreach ($e['fix'] as $o => $a) if (!in_array((string) ($sel[$o] ?? ''), (array) $a, true)) { $okk = false; break; }
        if ($okk && count($e['fix']) > $bn) { $best = $e; $bn = count($e['fix']); }
    }
    $e = $best ?: $own; if (!$e) { $p = shop_product($pid); return (string) ($p['name'] ?? $pid); }
    $name = (string) $e['name']; $cat = (string) ($e['cat'] ?? '');
    $n = function ($s) { return preg_replace('/[^a-z0-9]+/', ' ', strtolower(str_replace('&', 'and', $s))); };
    return $cat !== '' && trim($n($cat)) !== trim($n($name)) ? $cat . ': ' . $name : $name;
}
/* The customer's order page: the proof to approve for a line (a /p/<token> proof sent from SMR Admin → Proofs), if any. */
function shop_line_proof_url(array $l): string {
    if (($l['status'] ?? '') !== 'proof' || !is_file(__DIR__ . '/proofs.php')) return '';
    try { require_once __DIR__ . '/proofs.php';
        $st = proofs_db()->prepare("SELECT s.token FROM proof_sets s JOIN proof_items i ON i.set_id = s.id WHERE s.shop_line = ? AND s.archived = 0 AND i.status = 'waiting' ORDER BY s.id DESC LIMIT 1");
        $st->execute([(int) $l['id']]); $t = (string) $st->fetchColumn();
        return $t !== '' ? shop_host() . '/p/' . $t : '';
    } catch (Throwable $e) { return ''; }
}

/* SMR Admin → Your own prices: what an owner price makes on each spec it covers (the standard, cheapest speed), so a price under the
   floor can be shown to him with the cost and profit before he confirms it. Returns the worst case. */
function shop_owner_check(string $pid, array $sel, int $qty, int $price): ?array {
    $p = shop_product($pid); if (!$p || $qty < 1 || $price < 1) return null;
    foreach ($sel as $o => $v) { $i = array_search($o, $p['opts'], true); if ($i === false || !in_array($v, $p['values'][$i], true)) return null; }
    $c = shop_cfg(); $M = $c['markup']; $rules = $c['delivery']; $worst = null; $n = 0;
    foreach (($p['keys'] ?? array_keys($p['prices'])) as $k) {
        $m = array_combine($p['opts'], explode('|', $k)); foreach ($sel as $o => $v) if ($m[$o] !== $v) continue 2;
        if (shop_opt_held([$pid, (string) ($p['base'] ?? '')], $m)) continue;
        $t = shop_entries($pid, $m, $qty); if (!$t) continue; $n++;
        $best = null; foreach ($t as $e) { $cost = (float) $e[1] + shop_line_fee((string) $e[2], (float) $e[1], $rules); if (!$best || $cost < $best) $best = $cost; }
        $r = ['cost' => round($best, 2), 'profit' => round(shop_after_fee($price, $best, $M), 2), 'floor' => round(shop_floor_profit($best, $M), 2)];
        if (!$worst || $r['profit'] - $r['floor'] < $worst['profit'] - $worst['floor']) $worst = $r;
    }
    return $worst ? $worst + ['specs' => $n, 'below' => $worst['profit'] < $worst['floor'] - 0.005] : null;
}

